---
name: announcements
status: verified
---

# Announcements {OJS OMP OPS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Announcements are a journal's news posts: a call for papers, a conference,
a closing date. A Journal Manager switches them on in the journal's
Website settings, writes them on the journal's Announcements page (a side
panel with a title, a short description, the full text, a picture and an
optional expiry date) and can have every user with a role in the journal
emailed about a new one. Readers meet them on the public Announcements
page, on each announcement's own page and, if the manager chooses, at the
top of the home page; an announcement disappears from the public site on
its expiry date. When the install hosts several journals, the Site
Administrator has a separate set for the site's own home page. On a
journal the announcements can also be read as a web feed ⚠ [A7](#a7).
<sup>a</sup>

## Actors & permissions

An announcement belongs either to one journal or to the site (Rule 1).
"Manager-level roles" below are the roles whose row on the journal's
Roles settings reads "Journal Manager" ("Press Manager" on a press,
"Manager" on a preprint server) for its permission level: Journal
Manager, Editor and Production Editor on a journal or press; on a
preprint server the manager alone. The journal's settings are open to a
manager-level role only while the role has "Permit changes to Settings"
ticked on the Roles settings
([→ who opens the Settings pages](U07-journal-identity-and-about-pages.md#settings-access)).
Each of these roles has it ticked at first, and the "Edit" of its row can
untick it; in the manager role's own row the box is ticked and grayed
out, and "OK" there, with nothing changed, unticks it
([→ the manager role's own window](U07-journal-identity-and-about-pages.md#a15)). The
announcements page itself does not ask for it (Rule 3). Readers need no
account. <sup>b</sup> <sup>td1</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Switch announcements on and configure them** (Settings › Website › Setup › Announcements) | • manager-level roles of that journal with "Permit changes to Settings"<br>• Site Administrator: on a journal, with or without a manager-level role there; on a press or preprint server only through a manager-level role held there ([Journal identity & about pages A1](U07-journal-identity-and-about-pages.md#a1))<br>• Section Editor, Assistant, Author, Reviewer, Reader: no Website settings at all; the settings address answers the access-denied page <sup>b</sup> <sup>td2</sup> |
| **Open the journal's Announcements page; add, edit and delete announcements; add, edit and remove announcement types** | • manager-level roles of that journal, with or without "Permit changes to Settings" (Rule 3)<br>• Site Administrator, as in the row above; on a press or preprint server an administrator whose only role there is below manager level is still shown the "Announcements" entry, and the page answers the access-denied page ([Journal identity & about pages A1](U07-journal-identity-and-about-pages.md#a1)); one with no role there has no side menu, and is refused at the address too<br>• Site Administrator with no role on a journal: no side menu either, but the page opens by its address<br>• the page opens by its address even while announcements are switched off (Rule 2) ⚠ [A8](#a8)<br>• Section Editor, Assistant, Author, Reviewer, Reader: the access-denied page, and no "Announcements" entry in their side menu <sup>b</sup> <sup>c</sup> <sup>td2</sup> |
| **Open the site's Announcements tab; configure, add, edit, delete site announcements and their types** | • Site Administrator, on the Site Settings, only while the site hosts two or more journals (Rule 16)<br>• Journal Manager: never; the Site Settings are the administrator's alone <sup>d</sup> |
| **Read the Announcements page, an announcement's page and the home page list** | • any visitor, signed in or not, while the journal's "Enable announcements" is ticked (Rule 2)<br>• a journal closed to visitors sends a signed-out one to the Login page first ([Journal identity & about pages](U07-journal-identity-and-about-pages.md) Rule 22) <sup>e</sup> |
| **Follow the "Edit" link on the public Announcements page** | • manager-level roles of that journal, signed in, a Site Administrator holding one there included: the link "Edit" (read to a screen reader as "Edit" followed by "Edit Announcements"; by "Open a new page to edit this information" on a press) opens the journal's Announcements page on its "Announcements" tab (Rule 9); nobody else sees it, a Site Administrator with no manager-level role in the journal included, and neither the announcement's page nor the home page carries one <sup>e</sup> <sup>td3</sup> |
| **Be told about a new announcement** | • every user holding a role in that journal, the person who posted it included, unless the "A new announcement has been created." row ("New announcement." on a press) of their profile's Notifications tab says otherwise, in this journal, in another journal of the site or on the site-level profile (Side effects; [→ choices that reach every journal](U05-notifications-center-and-email-preferences.md#a23)); a Site Administrator with no role in the journal is not told<br>• nobody for a site announcement (Rule 16) <sup>f</sup> <sup>td4</sup> |
| **Read the announcement feed** {OJS} | • any visitor, through the feed links, while announcements are on and a manager has enabled the "Announcement Feed Plugin", which a fresh journal has off (Rule 18)<br>• on a journal closed to visitors, signed-in users only: a feed address sends a signed-out visitor to the Login page <sup>g</sup> |

## Fields & validation

The "Add Announcement" and "Edit Announcement" side panels carry the same
fields and one "Save" button. A save that fails validation is refused in
place: the panel stays open, "Please correct one error." (or "Please
correct {n} errors.") appears at the foot of the panel, to the left of
"Save", with a "Jump to next error" button, the message sits under the
field, the notice "The form was not saved because {n} error(s) were
encountered. Please correct these errors and try again." shows at the top
right of the screen, and "Save" is grayed out until every flagged box is
changed. A click on "Jump to next error" brings the first flagged box
into view; the Enter key does not
([→ the button and the Enter key](U07-journal-identity-and-about-pages.md#a16)).
A screen reader also meets one button per fault, "Go to {field}:
{message}", which the screen does not show. <sup>td5</sup>

"Title", "Short Description" and "Announcement" are entered per language
when the form has more than one (Rule 14). A language button at the top
of the panel shows the second language's boxes beside the first's,
labelled with the language alone, "French" (a screen reader reads "Title
in French"). With two form languages each of these boxes carries a globe
icon whose tooltip reads "{n}/2 languages completed"; the settings tab's
"Introduction" carries the same icon. <sup>h</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Title" | yes, in the primary language | One line of plain text, the widest box on the panel; no asterisk marks it as required. Empty on save: "This field is required." (with two or more form languages, on an edit: "You must complete this field in {language}.", naming the primary language). Shown as the row's name in the list, as the heading of the announcement's page and of its summary, as the browser title of its page and as the subject of the email <sup>h</sup> <sup>i</sup> |
| "Short Description" | no | Formatted text under the hint "A brief description to appear along with the announcement title.", with bold, italic, superscript, subscript, a link, a block quote, bulleted and numbered lists, a picture and a source-code view. A block quote reaches readers as an ordinary paragraph ⚠ [A26](#a26). In a box that already holds text, words typed straight after a press on "Bold", "Italic" or "Superscript" land in the wrong place ⚠ [A25](#a25). The picture button, "Insert/edit image", uploads and inserts a picture as every formatted text box with one does, the files it takes and refuses included ([→ pictures](U09-custom-pages-and-blocks.md#image-upload)). Shown under the title in every summary (the Announcements page, the home page's first item) and in the email; on the announcement's own page only when "Announcement" is empty (Rule 10) <sup>h</sup> <sup>i</sup> |
| "Announcement" | no | Formatted text under the hint "The full text of the announcement.", the same controls as "Short Description", with the same two faults ([A25](#a25), [A26](#a26)), in a taller box. Shown on the announcement's own page alone (Rule 10) <sup>h</sup> |
| "Image" | no | An upload box ("Upload File"; "Drop files here to upload") that judges a file by its name and lets in any file named as a picture of any format (".bmp", ".svg" and ".tif" as much as ".png"), with no message. Any other file is refused in the box, with "You can't upload files of this type." under its name and a "REMOVE FILE" link that clears it; until it is cleared the panel counts it as a form error ("Please correct one error.", "Save" and "Upload File" grayed out); a file over the server's upload limit is refused the same way with "File is too big ({size}MiB). Max filesize: {limit}MiB.". A chosen image shows a preview with an "Alternate text" box and "Remove", and hides the upload box: to replace a picture, press "Remove" first; the new picture's "Alternate text" starts empty. On an edit, "Remove" clears the preview and offers "Restore Original", which brings the saved picture and its alternate text back. "Save" keeps a GIF (".gif"), a JPEG (".jpg" or ".jpeg"), a PNG (".png") or a WebP (".webp") picture, or an icon (".ico"), whose content is the type its name says, the extension in any letter case. Every other file the box let in is refused on "Save": a picture of another format, such as a BMP, an SVG or a TIFF, and a file whose content does not match its name, such as a PNG named ".jpg" or a text file named ".png" (listed under its name with "Alternate text", "Remove" and an empty preview: the broken preview *[Categories](U16-categories.md#a17)* A17 records for every image upload box). The refusal shows "There was an error uploading this image." under "Image", "Please correct one error." and the notice "The form was not saved because 1 error(s) were encountered. Please correct these errors and try again."; an "Add Announcement" so refused stores nothing, and an edit so refused stores nothing either: the announcement keeps its text and its earlier picture, and a later "Save" (the panel closed, "Edit" pressed again and only "Title" changed), by the same manager or another, goes through. A saved image shows above the text on the announcement's page and beside the title in its summaries, with the alternate text as its description (Rule 15) <sup>j</sup> |
| "Expiry Date" | no | A small plain-text box under the hint "The announcement will be displayed to readers until this date. Leave blank if the announcement should be displayed indefinitely.", typed as YYYY-MM-DD; any other shape is refused with "The date format is not valid. Enter each date in the format YYYY-MM-DD.". A past date is accepted. On "Edit Announcement" the box shows the saved date in the journal's short date format, which the save refuses unless that format is YYYY-MM-DD ⚠ [A3](#a3). What the date does: Rule 8 <sup>k</sup> |
| "Announcement Type" | no | A list of round buttons, one per type of the journal, shown only while at least one type exists; a type just added is offered from the next load of the page (Rule 13). Nothing is chosen for a new announcement, and a chosen type cannot be cleared, only changed ⚠ [A6](#a6). The type shows nowhere to readers ⚠ [A5](#a5) <sup>l</sup> |
| "Send Email" · "Send an email about this to all registered users." | no | A box, unticked by default. On "Add Announcement", ticked, it sends the email of Side effects to every user the journal notifies; on "Edit Announcement" the box is offered again, unticked, and does nothing ⚠ [A9](#a9) <sup>f</sup> |

**The Announcements settings tab** (Settings › Website › Setup ›
Announcements; the same form on the site's tab, Rule 16) has three fields
and "Save": <sup>m</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Announcements" · "Enable announcements" | no | A box under the sentence "Announcements may be published to inform readers of journal news and events. Published announcements will appear on the Announcements page." ("…of news and events." on a press, "…of server news and events." on a preprint server), unticked on a fresh journal. What it switches: Rule 2. The two fields below appear only while it is ticked <sup>m</sup> |
| "Introduction" ("Additional Information" on a press [OMP1](#omp1)) | no | Formatted text per language, empty by default; words typed straight after a press on "Bold", "Italic" or "Superscript" can land in the wrong place here too ([A25](#a25)). Its help icon reads "Enter any information you would like to appear on your announcements page." ("Enter any additional information that should be displayed to readers on the Announcements page." on a press). Shown on the public Announcements page between the heading and the list (Rule 9) <sup>m</sup> |
| "Display on Homepage" | no | A small box under "How many announcements to display on the homepage. Leave this empty to display none.", empty by default. A whole number of zero or more; text or a decimal is refused with "This is not a valid integer." and a negative number with "This must be at least 0."; the tab then reads "Please correct one error." with a "Jump to next error" button (and, for a screen reader alone, "Go to Display on Homepage: {message}"), the notice "The form was not saved because 1 error(s) were encountered. Please correct these errors and try again." shows, and "Save" is grayed out until the value changes. What the number does: Rule 11 <sup>m</sup> <sup>td5</sup> |

Nothing on the tab is saved before "Save": an unsaved tick stays on
screen while another tab of the Website settings is opened, and leaving
the page loses it without a warning. <sup>m</sup>

**The "Add Announcement Type" and "Edit" windows** (the "Announcement
Types" tab, Rule 13) carry one field, "Name*", with the line "Required
fields are marked with an asterisk: *", "Save" and "Cancel". "Name" is
entered per language: with a second form language, that language's box
shows under the first box once the first box has focus, with the
language's name in gray inside it ("French"; read to a screen reader as
"(French)"). It is required in the primary language: left empty, or
filled in the second language only, it is refused with "This field is
required." under "Name". <sup>l</sup>

The window blocks the page behind it until "Save", "Cancel", its close
control, Escape or a click outside it. With a name typed and the box
left, the close control, Escape and a click outside ask "The data on this
form has changed. Do you wish to continue without saving?"; "OK" drops
the name. "Cancel" drops it without asking. Leaving by another address
drops it too: with a question from the browser once the box has been
left, without one while the caret is still in the box. <sup>l</sup>

**The "Announcement Feed Plugin" settings window** {OJS} (Rule 18)
carries three round buttons, "Display feed links on all journal pages.",
"Display feed links only on homepage and announcement page." and "Display
feed links only on announcement page.", none chosen on a fresh journal;
a small box "Limit feed to [ ] most recent announcements."; "OK" and
"Cancel". The small box empties itself on "OK" for zero, a negative number and
text that does not begin with a number, and otherwise keeps what was
typed: "2.5" and "3 calls" stay, and the feeds then carry 2 and 3. "OK"
closes the window with no notice. "Cancel" discards the changes without
asking; "Close" asks "The data on this form has changed. Do you wish to
continue without saving?", and leaving the page raises the browser's own
question. <sup>g</sup>

## Rules & state

1. **Scope.** Every announcement belongs to exactly one journal, or to
   the site. A journal's Announcements page lists only its own, its public
   pages show only its own (a press's home page can show the site's,
   [OMP2](#omp2)), and its types are its own; nothing is shared between
   journals. The site's set is kept on the Site Settings and is meant for
   the site's own home page (Rule 16). <sup>a</sup>
2. **The switch.** With "Enable announcements" unticked (the state of
   every fresh journal and of the site): the public Announcements page and
   every announcement's page answer "404 Not Found"; the header's
   "Announcements" item is hidden; the home page lists none (a press's can
   then show the site's, [OMP2](#omp2)); the editorial
   side menu has no "Announcements" entry; on a journal a feed address
   lands on the home page, or answers "404 Not Found" while the feed
   plugin is off (Rule 18). Ticking it and pressing "Save" reverses all
   of that: the side menu gains its entry the moment the save succeeds,
   the public pages, the header item and the feeds from their next load;
   announcements already saved while it was off become visible at once.
   The journal's Announcements page itself stays reachable by its address
   either way, and accepts new announcements that nobody can read until
   the box is ticked ⚠ [A8](#a8). <sup>c</sup> <sup>e</sup> <sup>m</sup>
3. **Reaching the Announcements page.** While announcements are on, the
   editorial side menu of every manager-level role shows an
   "Announcements" entry with its own icon, above "Settings" (right after
   the save that switched announcements on it sits between "DOIs" and
   "Settings"; a reload moves it above "DOIs"); it opens the
   Announcements page, headed "Announcements", with the tabs
   "Announcements" and "Announcement Types". The page does not ask for
   "Permit changes to Settings": a manager-level role whose Roles row has
   it unticked, and so has no "Settings" in its side menu, still has
   "Announcements" and reaches the page. <sup>c</sup> <sup>td1</sup>
4. **The list.** The "Announcements" tab lists the journal's announcements
   newest first, expired ones included, one row per announcement showing
   its title and the buttons "View", "Edit" and "Delete"; above the list a
   "Search" box and "Add Announcement". With no announcements the list
   reads "No items found.". Typing a phrase in "Search" filters the list a
   moment after the last key, with no need for Enter, to the
   announcements whose title, short description or full text contains
   every word typed, in any case, all the words in the same one of those
   three texts ("june call" finds nothing when "june" is in the short
   description and "call" in the title). While the box holds a phrase a
   "Clear search phrase" button stands beside it; pressing it, or
   emptying the box with the keyboard, brings the whole list back. A
   phrase no announcement holds leaves "No items found.". Text that arrives
   without a key, as a paste from the mouse's menu does, stays in the box
   while the list keeps all its rows and no "Clear search phrase" button
   shows; the next key pressed in the box filters. "View" opens the
   announcement's public page in the same window (an expired one: the
   Announcements page instead, Rule 8; with announcements off: "404 Not
   Found", Rule 2). <sup>c</sup> <sup>n</sup> <sup>td6</sup>
4a. **A list longer than thirty rows.** Thirty rows fill a page; a longer
   list gets page controls under it ("Previous 1 2 Next"), but only page 1
   shows them. Opening any other page takes them away, and only a reload,
   or a search emptied again, brings page 1 and its controls back ⚠
   [A27](#a27). <sup>n</sup> <sup>td6</sup>
5. **Adding.** "Add Announcement" opens the "Add Announcement" panel
   (Fields & validation). "Save" closes the panel and the new announcement
   appears as the first row of the list with no reload; the row shows its
   title and the three buttons alone, and its posted date, today, prints
   under the title on the Announcements page and the home page. It is
   public from that moment (Rule 17), on the Announcements page and,
   within the "Display on Homepage" count, on the home page. Closing the
   panel with its close control, or
   leaving the page by typing another address, drops what was typed with
   no warning, and "Add Announcement" opens an empty panel again; a
   picture already inserted into a box stays stored at its address
   (*[Custom pages & blocks](U09-custom-pages-and-blocks.md#image-upload)*
   Rules 29a, 29b). <sup>c</sup> <sup>o</sup>
6. **Editing.** "Edit" on a row opens the "Edit Announcement" panel with
   the row's values filled in, the image previewed and the expiry date
   printed (Fields "Expiry Date"). "Save" closes the panel and the row
   shows the new title in place; the public pages show the change on
   their next load. The posted date never changes: an edited announcement
   keeps its place in every list. Closing the panel with its close control,
   Escape on a plain box or a click outside it saves nothing and gives no
   warning, but the row shows the unsaved title, "Edit" reopens the panel
   with the unsaved title and texts in their boxes, and the next "Save"
   there stores them, whatever else it changes, so readers see them; only
   a reload of the page before editing again puts the saved ones back ⚠
   [A11](#a11). <sup>c</sup> <sup>o</sup>
   <sup>f-a11</sup>
7. **Deleting.** "Delete" on a row opens the "Delete Announcement"
   dialog: "Are you sure you want to permanently delete the announcement
   {title}?" with "Yes" and "No". "Yes" removes the row and the
   announcement's pages; its image file stays in the journal's public
   files, and every delete, with a picture or without, leaves a warning
   in the server's error log (Side effects) ⚠ [A12](#a12). "No"
   closes the dialog and keeps everything.
   <sup>c</sup> <sup>j</sup> <sup>f-a12</sup>
8. **Expiry.** An announcement with an "Expiry Date" is public until the
   day before that date: from the start of that day on the install's
   clock it is gone from the Announcements page, the home page and the feed, and its
   own page sends the visitor to the Announcements page instead. A past
   date on a new announcement makes it invisible from the start. An
   expired announcement stays in the manager's list, and clearing the date
   brings it back. The email of Side effects is sent whatever the date.
   <sup>k</sup>
9. **The Announcements page.** The header's "Announcements" item (Rule 12)
   opens the journal's Announcements page: the breadcrumb "Home" ›
   "Announcements", the heading "Announcements", the "Introduction" text
   when one is set, then every unexpired announcement newest first, each
   as a summary: the image when there is one, the title as a link, the
   posted date, the "Short Description" and a "Read More" link (read to a
   screen reader as "Read more about {title}"). With no unexpired
   announcement the page shows the heading and the introduction alone, no
   "no announcements" sentence ⚠ [A10](#a10). A signed-in manager-level
   role also sees an "Edit" link under the heading (Actors row 5).
   <sup>e</sup> <sup>p</sup>
10. **An announcement's page.** The title link and "Read More" open the
    announcement's own page: the breadcrumb "Home" › "Announcements" ›
    {title}, where an "&", "<", ">" or quotation mark of the title shows
    as its HTML code (`Call for papers &amp; reviewers`) ⚠ [A24](#a24);
    below it the title as heading, the posted date, the image above the
    text when there is one, and the "Announcement" text, or the "Short
    Description" when the full text is empty. The browser title is the
    announcement's title followed by the journal's name, as on the
    journal's other pages. The page has no other control. The address of
    an expired announcement, of an unknown one or of another journal's
    announcement opens the Announcements page instead, with no message.
    <sup>e</sup> <sup>p</sup> <sup>f-a24</sup>
11. **The home page list.** With "Display on Homepage" holding a number
    above zero and at least one unexpired announcement, the home page
    carries an announcements block, its heading "Announcements" read by a
    screen reader only: the newest announcement as a full summary (as on
    the Announcements page, Rule 9) and up to the rest of the number as
    title links with their posted date, newest first, beside it in a wide
    window and below it in a narrow one. On
    a journal the block sits below the carousel of highlights, the
    homepage image and the "About the Journal" text, and above "Current
    Issue"; on a press, below the carousel, the homepage image, "About the
    Press" and the "Featured" and "New Releases" lists; on a preprint
    server, below the carousel and the homepage image and above the
    search box, the preprint list ("Latest preprints") and the "About the
    Server" text ([Appearance & theming](U10-appearance-and-theming.md) Rule 12). <sup>td7</sup>
    The page's skip links gain "Skip to
    announcements". A number larger than the count lists them all; an
    empty box, zero or no unexpired announcement leaves no block. The
    site's home page has the same block for the site's announcements,
    governed by the site's own two fields (Rule 16). On a press with
    announcements off, or with "Display on Homepage" empty or zero, while
    the site's announcements are on with a number, the press's home page
    carries the site's block, where a journal and a preprint server show
    none {OMP} ⚠ [OMP2](#omp2). <sup>q</sup>
12. **The header item.** A fresh journal's primary navigation menu carries
    an "Announcements" item (after "Archives" on a journal, after
    "Catalog" on a press, first on a preprint server), shown only while
    announcements are on; it opens the Announcements page. In the menu's
    own window (Settings › Website › Setup › Navigation, the menu's
    "Edit") the item carries a crossed-out eye, whose notice reads "This
    link will only be displayed if you have enabled announcements under
    Settings > Website.". The item's place and removal are
    *[Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)*'s.
    <sup>e</sup> <sup>td8</sup>
13. **Types.** The "Announcement Types" tab shows a table headed
    "Announcement Types" with a "Name" column and "Add Announcement Type"
    above it; empty, it reads "No announcement types have been created.".
    "Add Announcement Type" opens a window of that name with "Name",
    "Save" and "Cancel" (Fields); a save adds the row and shows
    "Announcement type added." at the top right of the screen. A row's
    arrow opens "Edit" (a window headed "Edit" with the same field, the
    name filled in; "Announcement type edited." on save, but the table
    shows the old name until the page is reloaded ⚠
    [A13](#a13)) and "Remove", which asks "Are you sure you wish to delete
    this item? This action cannot be undone." with "OK" and "Cancel";
    "OK" removes the type, shows "Announcement type removed." and deletes
    every announcement of that type with it, which the dialog never says
    ⚠ [A1](#a1). Once a type exists the announcement panel offers
    "Announcement Type" (Fields); with none, the field is absent. The panel
    follows the table only from the next load of the page: until then a type just
    added is not offered. A type just removed still is, the
    "Announcements" tab's list still shows its deleted announcements, and
    using either fails ⚠ [A28](#a28). The
    type's name is printed nowhere: not on the Announcements page, the
    announcement's page, the home page, in the email or, on a journal, in
    the feeds (Rule 18). <sup>l</sup>
14. **Languages.** The panel's text fields are entered per language for
    each language ticked under "Forms" on the journal's Languages
    settings; the site's panel offers every language the site has. Only
    the primary language's "Title" is required. The list and every public
    page show each text in the language the page is viewed in when the
    announcement has one, otherwise in the primary language; a text the
    primary language lacks too prints in the language it was entered in:
    on a journal whose primary language is English, a short description
    entered in French alone prints in French on the English
    Announcements page, and a full text entered in French alone on the
    announcement's English page ⚠ [A17](#a17). The posted date prints in
    the "Date (Short)" format saved for the page's language, but a month
    written in letters is English on a French page too ("1st Nov 2026"), on
    the home page, the Announcements page and the announcement's own page
    ([Appearance & theming](U10-appearance-and-theming.md) Rule 33b); none of the formats the tab
    offers ready writes the month in letters. <sup>td9</sup> The email is
    written in the journal's primary language (on a press or a preprint
    server one sentence of it stays English ⚠ [A14](#a14)); on a journal
    with more than one language its links can open the pages in another
    one ⚠ [A29](#a29). <sup>h</sup>
    <sup>r</sup>
15. **The image.** A saved image is kept as a file of the journal's (or
    the site's) public files, one per announcement, and shown on the
    announcement's page and in its summaries with the "Alternate text" as
    its description; a site announcement's picture is not shown
    ([A22](#a22); Rule 16). <sup>f-a22</sup> <a id="kept-file"></a>A tester sees whether a
    picture's file is kept at the picture's own address, as the page
    printed it before the change (the browser's "Copy image address"):
    while the file is kept, that address still opens the picture, even
    when the page shows another picture or none; once the file is
    deleted, it no longer does. On an edit of a journal's announcement,
    "Remove" then "Save" deletes the file and leaves the pages text-only;
    a site announcement's file stays, and on a press or preprint server
    that save fails ([A12](#a12)). A new upload of the same
    type overwrites the file, and one of another type is written beside
    the old file, which stays. Deleting the announcement (Rule 7), or its
    type (Rule 13), leaves its file behind too ([A12](#a12)). An edit whose new picture was
    refused (Fields "Image") leaves the picture, its file and the pages
    as they were. <sup>j</sup>
16. **The site's announcements.** On a site with two or more journals the
    Site Settings show an "Announcements" tab with three side tabs:
    "Settings" (the same three fields as the journal's tab, Fields),
    "Announcements" and "Announcement Types". While the site's "Enable
    announcements" is unticked the last two read "You must enable
    announcements." with the two last words linking to "Settings"; ticked
    and saved, they show the site's list panel and types table at once.
    The site's panel adds, edits, deletes and searches as the journal's
    does (Rules 4–7), and the site's types table behaves as the journal's
    (Rule 13). The site's announcements are the site's home page's (Rule
    11) and the site's own Announcements page's (`index/announcement`),
    open while the site's box is ticked. The site's header has no
    "Announcements" item and the home page has no link to that page: it is
    reached by its address, or by "Announcements" in the breadcrumb of an
    announcement's page, which the block's titles and "Read More" open.
    "Skip to announcements" moves to the block on the home page.
    A site announcement with a picture breaks those pages ⚠ [A22](#a22):
    on a press or a preprint server, the site's home page while that
    announcement is the newest, the site's Announcements page while it is
    listed there, and the announcement's own page fail with a server
    error and show the browser's own error page; on a site that hosts
    journals they open, but the picture never shows. <sup>f-a22</sup>
    The site's "Add Announcement" and "Edit Announcement" offer "Send an
    email about this to all registered users." as the journal's do, but
    a site announcement never sends the email of Side effects, ticked or
    not ⚠ [A18](#a18).
    Its notification is not recorded either, which no screen shows (Actors row 6).
    A site with one journal has no site-level announcements screen:
    Administration › Site Settings shows no "Announcements" tab there; the
    rule that hides the tab is Rule 2 of
    *[Site settings](U60-site-settings.md)*. <sup>d</sup>
17. **Live at once, for everyone.** An unexpired announcement is public
    from the moment it is saved, to every visitor alike: no draft, no
    approval, no per-role visibility. <sup>o</sup>
18. **The feed** {OJS}. A journal's announcements can be read as an Atom,
    an RSS 2.0 or an RSS 1.0 feed while announcements are on and the
    "Announcement Feed Plugin" (Settings › Website › Plugins › Installed
    Plugins › Generic; off on a fresh journal) is enabled. With the
    plugin enabled and announcements off, a feed address lands on the
    journal's home page; with the plugin disabled it answers "404 Not
    Found". Each feed is titled "{journal name}: Announcements" and lists
    the unexpired announcements in no fixed order (usually the order they
    were added), each with the announcement's title, its posted date, its
    page's address and its "Announcement" text, and no text when that is
    empty: unlike the announcement's page (Rule 10), the feeds never
    print the "Short Description" in its place. Only the RSS 2.0 feed's
    dates are readable ⚠ [A15](#a15). With "Limit feed to" set the feeds
    carry only the first that many they list without it, not the most
    recent ones the label promises ⚠ [A7](#a7). The plugin's block, "Announcement Feed Plugin", placed in
    the sidebar (*Appearance & theming*, Settings › Website › Appearance ›
    Setup › Sidebar), shows a box headed "Announcements" with three logo
    links ("Atom logo", "RSS2 logo", "RSS1 logo") to the feeds. The
    "Display feed links…" choice says where the box appears: "…only on
    announcement page." on the Announcements page and on each
    announcement's page, "…only on homepage and announcement page." on
    those and the home page, "…on all journal pages." everywhere. On a
    fresh journal, with no choice saved, the box appears on the home page
    alone, and only at the journal's plain address: a visitor who gets
    there by pressing the journal's name, whose address ends in "/index",
    sees no box. The hidden feed links a browser's feed reader looks for
    sit on every page meanwhile ⚠ [A16](#a16) <sup>td10</sup>. A press and a preprint server install no
    announcement feed plugin. <sup>g</sup>
19. **The programming interface.** The Announcements panel searches,
    adds, edits and deletes announcements through the install's
    programming interface, which programs outside the apps can also call.
    With each announcement it lists, the interface gives, as its `_href`,
    the interface's own address for
    reading that announcement back on its own (not its public page). For a journal's announcement that address points at
    the site instead of the journal, and the site refuses it; the
    journal's own address for the same announcement gives it ⚠
    [A19](#a19) <sup>td11</sup>. The panel never reads one announcement on its own, so no
    screen meets this. The panel's add always says whether to send the
    email; an add by program without that choice saves the announcement
    as if "Send an email about this to all registered users." were
    unticked, and leaves a warning in the server's error log (Side
    effects) ⚠ [A20](#a20). <sup>f-a19</sup>
    <sup>f-a20</sup>

## Side effects

- **A notification for every user with a role in the journal**, the
  poster included, is recorded when an announcement is added (never on an
  edit); it appears nowhere in the application (the "no task" of
  *[Notifications center & email preferences](U05-notifications-center-and-email-preferences.md)*
  Rule 6) and is withheld from a user whose "Enable these types of
  notifications." is unticked on the "A new announcement has been
  created." row ("New announcement." on a press) of their Notifications
  tab. A choice against the row made in another journal of the site, or on
  the site-level profile, withholds this journal's too, while this
  journal's tab still shows it on
  ([→ choices that reach every journal](U05-notifications-center-and-email-preferences.md#a23);
  [→ the site-level tab](U05-notifications-center-and-email-preferences.md#a4)). <sup>f</sup> <sup>td4</sup>
- **The "New Announcement" email**, only when "Send an email about this to
  all registered users." was ticked on "Add Announcement": one email per
  user notified above whose "Do not send me an email for these types of
  notifications." on that row is unticked, in this journal and in every
  other journal of the site; subject the announcement's
  title; body the title in bold, the "Short Description", then "Visit our
  website to read the full announcement." with "full announcement" a link
  to the announcement's page, and the Unsubscribe footer; the From line
  names the person who posted it. The mail is in the journal's primary
  language, with one English sentence left on a press or a preprint
  server ([A14](#a14); Rule 14), and its links can lead to the pages in
  another language ([A29](#a29)). Both the notification and the email are
  queued, as one job for the users notified alone and one for those
  emailed too: they arrive when the site's background jobs run; a test
  install never runs them by itself. The template is edited
  under Settings › Workflow › Emails as "New Announcement" (*Emails
  management*). <sup>f</sup>
- **An announcement deleted before its jobs run** mails nobody. Each of
  its jobs fails at the next run of the site's background jobs and is
  tried again at a later run, once five seconds have passed since its
  last try. Only after its third failed try does the Site
  Administrator's Administration › "View Failed Jobs" list the job: one row
  per job (two for an announcement queued as two jobs), "Failed At" the
  time of that third try, and no row names the announcement. <sup>f</sup>
- **The image** is stored as a file in the journal's (or the site's)
  public files directory. "Remove" then "Save" deletes a journal
  announcement's file, not a site announcement's; deleting the
  announcement, or its type, deletes neither ([A12](#a12)). How a tester sees a kept file:
  [Rule 15](#kept-file). <sup>j</sup>
- **Deleting an announcement type** deletes every announcement of that
  type (Rule 13) ⚠ [A1](#a1). <sup>l</sup>
- **Deleting a journal** deletes its announcements, their images and its
  types with it (*Hosted journals* owns the deletion). <sup>a</sup>
- No history entry is kept of an add, edit or delete, so no screen
  shows one. Only the server's error log (the install's PHP error log,
  the file the web server writes; no screen shows it) gains a warning
  line each time: `Attempt to read property "image" on null` on a
  delete ([A12](#a12); Rule 7), `Undefined array key "sendEmail"` on an
  add by program without the email choice ([A20](#a20); Rule 19). No
  task is raised: after the jobs have run, the manager's Tasks panel
  reads "No Items". <sup>f</sup>

## Settings that modify behavior

- **"Enable announcements"** (Settings › Website › Setup › Announcements;
  default unticked). Unticked, the public pages, header item, home page
  block and side menu entry are gone; ticked, they show (Rule 2).
  <sup>m</sup>
- **"Introduction"** (the same tab; default empty). Filled: the text
  prints under the heading of the Announcements page (Rule 9). Empty in
  every language: nothing between the heading and the list. Filled in
  another language only: that text prints (Rule 14). <sup>m</sup>
- **"Display on Homepage"** (the same tab; default empty). A number above
  zero: the home page block with that many announcements (Rule 11). Empty
  or zero: no block (on a press, the site's when the site has one,
  [OMP2](#omp2)). <sup>m</sup>
- **The site's "Enable announcements", "Introduction" and "Display on
  Homepage"** (Site Settings › Announcements › Settings; defaults as the
  journal's). The same effects for the site's Announcements page and home
  page (Rule 16). <sup>d</sup>
- **"Permit changes to Settings"** (Settings › Users & Roles › Roles, a
  role's edit form; ticked on every default manager-level role, each of
  which can lose it, the manager role itself by "OK" in its own window:
  Actors). Unticked: the role loses the journal's settings and
  the Announcements settings tab with them, and keeps the Announcements
  page (Rule 3). *Roles configuration* owns the role form. <sup>b</sup>
  <sup>td1</sup>
- **"Forms"** column (Settings › Website › Setup › Languages; default the
  primary language only). Each language ticked adds that language to the
  panel's "Title", "Short Description" and "Announcement" (Rule 14).
  *Languages & locales* owns it. <sup>h</sup>
- **"Date (Short)"** (Settings › Website › Setup › Date & Time; default
  YYYY-MM-DD). Another format changes how the posted dates print on every
  page of this feature and how "Edit Announcement" prints the expiry
  date, which the save then refuses ⚠ [A3](#a3); a month in letters
  prints in English whatever the page's language (Rule 14).
  *[Appearance & theming](U10-appearance-and-theming.md)* owns the tab. <sup>k</sup>
  <sup>td9</sup>
- **The "A new announcement has been created." row** ("New
  announcement." on a press) of each user's Notifications tab (Profile ›
  Notifications; "Enable these types of notifications." ticked and "Do
  not send me an email for these types of notifications." unticked by
  default; a person who registered with "Yes, I would like to be
  notified of new publications and announcements." unticked starts with
  the email box ticked, so gets the notification and no email). Its two
  boxes decide whether that user gets the notification and the email, from
  this journal and from the site's others (Side effects). *Notifications center & email preferences* owns the
  tab. <sup>f</sup>
- **"Announcement Feed Plugin"** {OJS} (Settings › Website › Plugins ›
  Installed Plugins › Generic; default disabled). Enabled: the feeds
  answer and the block can be placed. Disabled: the feeds
  answer "404 Not Found" and the block is gone from the sidebar choices;
  if it was ticked there, "Save" on Appearance › Setup is refused
  (*[Appearance & theming](U10-appearance-and-theming.md)* Rule 25).
  Its "Display feed links…" choice (default none saved: the block on the
  home page alone, at its plain address) and "Limit feed to" (default empty: every unexpired
  announcement) are Rule 18's. *Plugins management* owns enabling a
  plugin. <sup>g</sup>
- **"Sidebar"** {OJS} (Settings › Website › Appearance › Setup; default
  no block). "Announcement Feed Plugin" ticked places the feed box (Rule
  18). *Appearance & theming* owns the sidebar. <sup>g</sup>

## Cross-feature interactions

- *[Notifications center & email preferences](U05-notifications-center-and-email-preferences.md)*
  owns the Notifications tab, the meaning of its two boxes and the
  Unsubscribe footer; this spec owns the event, its recipients and the
  email's text (Side effects).
- *[Registration & account validation](U02-registration-and-account-validation.md)*
  owns the "Yes, I would like to be notified of new publications and
  announcements." box that presets the email choice.
- *[Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)* owns the primary navigation menu the
  "Announcements" item sits in (Rule 12) and the skip links.
- *[Appearance & theming](U10-appearance-and-theming.md)* owns the home page's other blocks around the
  announcements block (Rule 11), the "Date & Time" formats and the
  sidebar (Rule 18).
- *Languages & locales* owns the "Forms" languages (Rule 14).
- *[Site settings](U60-site-settings.md)* owns the Site Settings page
  and the rule that shows its tabs only on a multi-journal site (Rule
  16); this spec owns what the site's "Announcements" tab does.
- *Hosted journals* owns creating and deleting journals (Side effects).
- *Roles configuration* owns the Roles form with "Permit changes to
  Settings" (Rule 3); *[Journal identity & about pages](U07-journal-identity-and-about-pages.md)* owns who
  opens the Settings pages (Actors).
- *Emails management* owns editing the "New Announcement" template; the
  email's default text is Side effects'.
- *Plugins management* owns enabling and disabling the "Announcement
  Feed Plugin" (Rule 18).
- *[Custom pages & blocks](U09-custom-pages-and-blocks.md#image-upload)*
  owns the picture button of "Short Description" and "Announcement"
  (Fields; Rule 5).
- *[Highlights](U11-highlights.md)* is the neighbouring tab under Setup;
  nothing is shared: a highlight is not an announcement and appears in no
  announcement list or feed.

## Canonical scenarios

Every scenario runs on a scratch journal with throwaway accounts, because
the seeded journal keeps announcements off, and switching them on there
would change its header and, with a home page count, its home page for
every other suite. Each scenario's accounts, seeding, the mail
catcher's address and how the site's background jobs are run are in its
footnote.

1. **Switch announcements on**

   Given: Journal Manager, on a scratch journal with announcements off,
   with a throwaway Section Editor, Author and Reader and a user whose
   only role there is a manager-level one (Actors) with "Permit changes
   to Settings" unticked; and a second scratch journal, closed to visitors
   ([Journal identity & about pages](U07-journal-identity-and-about-pages.md)
   Rule 22), with announcements on, "Display on Homepage" at 1, one
   announcement, "Members only", and a Reader of its own.

   - **The public side while off**: in a second browser, signed out, open
     the journal's Announcements page by its address: it reads "404 Not
     Found"; the home page's header carries no "Announcements" item (Rule
     2).
   - **The side menu while off**: signed in as the Journal Manager, the
     editorial side menu has no "Announcements" entry (Rule 2).
   - **The tab**: open Settings › Website › Setup › Announcements: the box
     "Enable announcements" is unticked under the sentence "Announcements
     may be published to inform readers of journal news and events.
     Published announcements will appear on the Announcements page." ("…of
     news and events." on a press, "…of server news and events." on a
     preprint server) and no other field shows; tick it: "Introduction"
     ("Additional Information" on a press, [OMP1](#omp1)) and "Display on
     Homepage" appear under it (Fields).
   - **A refused count**: type "abc" in "Display on Homepage" and press
     "Save": "This is not a valid integer." sits under the box, the tab
     reads "Please correct one error." with a "Jump to next error" button,
     the notice "The form was not saved because 1 error(s) were
     encountered. Please correct these errors and try again." shows at
     the top right of the screen, and "Save" is grayed out; replace the
     value with "-1": "Save" is live again and, pressed, is refused with
     "This must be at least 0." and the same notice (Fields).
   - **Saved**: type "News from the editors." in "Introduction" and "2" in
     "Display on Homepage" and press "Save": the side menu gains an
     "Announcements" entry with its own icon between "DOIs" and
     "Settings", with no reload; reload the page: the entry sits above
     "DOIs" (Rules 2, 3).
   - **The public side on**: signed out, the home page's header now
     carries "Announcements" (after "Archives" on a journal, after
     "Catalog" on a press, first on a preprint server); press it: the
     Announcements page opens with the breadcrumb "Home" › "Announcements",
     the heading "Announcements" and "News from the editors." under it,
     then nothing: no announcement and no sentence saying so
     ([A10](#a10)); the home page carries no announcements block (Rules 2,
     9, 11, 12).
   - **The "Edit" link**: as the Journal Manager, open the public
     Announcements page: an "Edit" link sits under the heading (read to a
     screen reader as "Edit" followed by "Edit Announcements"; by "Open a
     new page to edit this information" on a press); press it: the
     journal's Announcements page opens on its "Announcements" tab, headed
     "Announcements" with the tabs "Announcements" and "Announcement
     Types", the list reading "No items found." (Actors row 5; Rules 3,
     4).
   - **A manager-level role without the Settings**: signed in as the user
     whose role has "Permit changes to Settings" unticked: the side menu
     shows "Announcements" and no "Settings"; press "Announcements": the
     journal's Announcements page opens, the list reading "No items
     found." with "Add Announcement" above it; the Website settings,
     opened at the address the Journal Manager used, answer the
     access-denied page (Rules 3, 4; Settings;
     [→ who opens the Settings pages](U07-journal-identity-and-about-pages.md#settings-access)).
   - **A journal closed to visitors**: signed out, open the second
     journal's Announcements page, the page of "Members only" and the home
     page, each by its address: each time the Login page shows instead;
     signed in as that journal's Reader, open the same three addresses:
     the Announcements page lists "Members only", its own page is headed
     "Members only" and the home page's announcements block shows it
     (Actors row 4; Rules 9–11).
   - **Control**: the Section Editor, the Author and the Reader each sign
     in and open the Website settings and the Announcements page at the
     addresses the Journal Manager used: each gets the access-denied page
     both times, and none has "Announcements" in their side menu (Actors
     rows 1–2). <sup>s1</sup>

2. **Add, edit and delete an announcement**

   Given: Journal Manager, on a scratch journal with announcements on and
   "Display on Homepage" at 2, with no announcements and no announcement
   types; "today" and "tomorrow" are the install's (UTC by default), the
   browser at or east of its time zone ([A3](#a3) when west).

   - **The empty list**: press "Announcements" in the side menu: the
     "Announcements" tab reads "No items found." with a "Search" box and
     "Add Announcement" above it (Rules 3, 4).
   - **An empty save**: press "Add Announcement": the "Add Announcement"
     panel opens with "Title", "Short Description" under "A brief
     description to appear along with the announcement title.",
     "Announcement" under "The full text of the announcement.", the
     upload box "Image", "Expiry Date" under "The announcement will be
     displayed to readers until this date. Leave blank if the
     announcement should be displayed indefinitely.", the box "Send an
     email about this to all registered users." unticked, and no
     "Announcement Type"; press "Save": the panel stays open, "Please
     correct one error." appears at the foot of the panel, to the left of
     "Save", with a "Jump to next error" button (a screen reader also
     meets a button "Go to Title: This field is required."), "This field
     is required." sits under "Title", the notice "The form was not
     saved because 1 error(s) were encountered. Please correct these
     errors and try again." shows at the top right of the screen, and
     "Save" is grayed out (Fields; Rule 13).
   - **A refused date and a refused file**: type "Call for papers" in
     "Title" and "tomorrow" in "Expiry Date" and press "Save": "The date
     format is not valid. Enter each date in the format YYYY-MM-DD." sits
     under "Expiry Date" with "Please correct one error." and the same
     notice at the top right of the screen; clear "Expiry
     Date"; drop a text file (notes.txt) in "Image": "notes.txt" is listed
     in the box with "You can't upload files of this type." under its name
     and a "REMOVE FILE" link, "Please correct one error." shows, and
     "Save" and "Upload File" are grayed out; press "REMOVE FILE": the file
     is gone from the box and "Save" is live (Fields).
   - **The first announcement, with a picture**: type "Deadline 1 June."
     in "Short Description" and "Submissions are open until 1 June." in
     "Announcement", drop a PNG picture (photo.png) in "Image": a preview
     appears with an "Alternate text" box and "Remove", and the upload
     box is hidden; type "Journal logo" in "Alternate text", leave the
     email box unticked and press "Save": the panel closes and "Call for
     papers" is the list's only row, showing its title and the buttons
     "View", "Edit" and "Delete" alone (Rule 5).
   - **The public pages, signed out**: the Announcements page lists "Call
     for papers" as a summary: the picture described "Journal logo", the
     title as a link, today's date as its posted date, "Deadline 1 June."
     and a "Read More" link (read to a screen reader as "Read more about
     Call for papers"); the home page carries the announcements block
     with the same summary, its heading "Announcements" read by a screen
     reader only, and its skip links "Skip to announcements"; press "Read
     More": the announcement's page shows the breadcrumb "Home" ›
     "Announcements" › "Call for papers", the heading "Call for papers",
     the posted date, the picture above the text and "Submissions are
     open until 1 June.", the browser title "Call for papers" followed by
     the journal's name, and no other control (Rules 5, 9, 10, 11).
   - **"View"**: press "View" on the row: the announcement's page opens in
     the same window (Rule 4).
   - **The second announcement, short description only**: press "Add
     Announcement", type "Workshop" in "Title" and "Registration open." in
     "Short Description", leave "Announcement" empty, type tomorrow's
     date as YYYY-MM-DD in "Expiry Date" and press "Save": "Workshop" is
     now the first row, above "Call for papers"; signed out, the
     Announcements page lists "Workshop" first, its page shows
     "Registration open." as its text, and the home page block shows
     "Workshop" as a full summary and "Call for papers" as a title link
     with its posted date, beside it in a wide window and below it in a
     narrow one (Rules 4, 5, 10, 11).
   - **Edit**: press "Edit" on "Workshop": the "Edit Announcement" panel
     opens with the row's values filled in and tomorrow's date printed in
     "Expiry Date"; change "Title" to "Workshop 2027" and press "Save":
     the panel closes and the row reads "Workshop 2027" in place, still
     first; signed out, the Announcements page lists "Workshop 2027" first
     (Rule 6).
   - **Expired**: press "Edit" on "Workshop 2027", type today's date as
     YYYY-MM-DD in "Expiry Date" and press "Save": the row stays in the
     list; signed out, the Announcements page lists "Call for papers"
     alone, the home page block shows "Call for papers" alone as a full
     summary, and the address of the page of "Workshop 2027" opens the
     Announcements page instead with no message, as does the same address
     with 999999 in place of the announcement's number; press "View" on
     "Workshop 2027": the Announcements page opens (Rules 4, 8, 10, 11).
   - **Back from expiry**: press "Edit" on "Workshop 2027", clear "Expiry
     Date" and press "Save": signed out, "Workshop 2027" is listed first
     again (Rule 8).
   - **The picture removed**: press "Edit" on "Call for papers": the
     picture is previewed with "Alternate text" reading "Journal logo" and
     "Remove", with no upload box and no "Restore Original"; press
     "Remove": the preview is gone and "Restore Original" is offered;
     press it: the preview and "Journal logo" are back; press "Remove"
     again, then "Save": signed out, the announcement's page and its
     summaries are text-only, with no picture (Fields "Image"; Rule 15).
   - **Delete**: press "Delete" on "Workshop 2027": the "Delete
     Announcement" dialog asks "Are you sure you want to permanently
     delete the announcement Workshop 2027?" with "Yes" and "No"; press
     "No": the dialog closes and the row is still there; press "Delete"
     again, then "Yes": the row is gone, the address of its page opens the
     Announcements page, and, signed out, the Announcements page lists
     "Call for papers" alone (Rule 7).
   - **Control**: signed out, the seeded journal's Announcements page on
     the same install still reads "404 Not Found": nothing of the scratch
     journal's reaches it (Rules 1, 2). <sup>s2</sup>

3. **Search the list; add, edit and remove announcement types**

   Given: Journal Manager, on a scratch journal with announcements on and
   "Display on Homepage" at 2, with three announcements, "Call for papers"
   (short description "Deadline 1 June."), "Workshop" (short description
   "Registration open.") and "Reading group" (announcement text "Meets
   monthly."), and no announcement types.

   - **"Search"**: on the Announcements page's "Announcements" tab type
     "call" in "Search", without pressing Enter: a moment after the last
     key the list shows "Call for papers" alone; type "june" in its place:
     "Call for papers" alone again, found by its short description; type
     "june call" in its place: "No items found.", one word being in the
     title and the other in the short description; empty the box with the
     keyboard: all three rows are back; type "workshop": "Workshop" alone,
     with a "Clear search phrase" button beside the box; press it: the box
     is empty and all three rows are back (Rule 4).
   - **The empty types table**: open the "Announcement Types" tab: the
     table headed "Announcement Types", with its "Name" column, reads "No
     announcement types have been created.", with "Add Announcement Type"
     above it (Rule 13).
   - **A refused name**: press "Add Announcement Type": the window "Add
     Announcement Type" opens with "Name", "Save" and "Cancel"; press
     "Save" with "Name" empty: "This field is required." sits under "Name"
     and the window stays open (Fields).
   - **Two types added**: type "Conference" in "Name" and press "Save":
     "Announcement type added." shows at the top right of the screen and
     "Conference" is a row of the table; add "Event" the same way (Rule
     13).
   - **A type edited**: press the arrow on the "Conference" row, then
     "Edit": a window headed "Edit" opens with "Conference" in "Name";
     change "Name" to "Conference 2027" and press "Save": "Announcement
     type edited." shows; reload the page, since the table needs it to
     show the new name ([A13](#a13)): the row reads "Conference 2027"
     (Rule 13).
   - **A typed announcement**: on the "Announcements" tab, the page
     having been reloaded since the two types were added, press "Edit" on
     "Workshop": the panel now offers "Announcement Type" as round
     buttons "Conference 2027" and "Event", none chosen; choose "Event"
     and press "Save"; press "Edit" on "Workshop" again: "Event" is
     chosen and the buttons offer no way back to none ([A6](#a6)); close
     the panel; signed out, the Announcements page, the page of
     "Workshop" and the home page block print "Event" nowhere ([A5](#a5))
     (Fields "Announcement Type"; Rule 13).
   - **A type removed**: on the "Announcement Types" tab press the arrow
     on "Event", then "Remove": the dialog asks "Are you sure you wish to
     delete this item? This action cannot be undone." with "OK" and
     "Cancel"; press "OK": "Announcement type removed." shows and the row
     is gone. What becomes of "Workshop", which had that type, is
     [A1](#a1)'s (Rule 13; Side effects).
   - **Control**: reload the page and open the "Announcements" tab: "Call
     for papers" and "Reading group", which have no type, are still listed
     and, signed out, still on the Announcements page after the removal
     (Rule 13; [A28](#a28) before the reload). <sup>s3</sup>

4. **The email and who gets it**

   Given: Journal Manager and the Site Administrator, on a scratch
   journal with announcements on, with a throwaway Reader whose
   Notifications tab keeps its defaults, an Author whose "Enable these
   types of notifications." is unticked on the "A new announcement has
   been created." row ("New announcement." on a press) of that tab, and a
   Section Editor whose "Do not send me an email for these types of
   notifications." is ticked on that row.

   - **The row's defaults**: open Profile › Notifications as the Journal
     Manager: the row "A new announcement has been created." ("New
     announcement." on a press) has "Enable these types of notifications."
     ticked and "Do not send me an email for these types of
     notifications." unticked (Settings).
   - **An announcement without the email**: on the Announcements page
     press "Add Announcement", type "Board meeting" in "Title" and "Agenda
     to follow." in "Short Description", leave "Send an email about this
     to all registered users." unticked and press "Save": "Board meeting"
     is the first row (Rule 5; Fields "Send Email").
   - **An announcement with the email**: press "Add Announcement", type
     "Call for papers" in "Title" and "Deadline 1 June." in "Short
     Description", tick the email box and press "Save": "Call for papers"
     is the first row; signed out, it is already on the Announcements
     page, while nothing has reached the mail catcher: the email waits
     for the site's background jobs (Rule 17; Side effects).
   - **Deleted before the jobs run**: press "Add Announcement", type
     "Cancelled meeting" in "Title", tick the email box and press "Save":
     "Cancelled meeting" is the first row; press "Delete" on it, then
     "Yes": the row is gone (Rule 7; Side effects).
   - **The email**: run the site's background jobs: the mail catcher holds one
     "New Announcement" email for the Journal Manager, who posted it, and
     one for the Reader: the subject "Call for papers", the From line
     naming the Journal Manager, the body "Call for papers" in bold,
     "Deadline 1 June.", then "Visit our website to read the full
     announcement." with "full announcement" a link, and the Unsubscribe
     footer; press "full announcement": the announcement's page opens,
     headed "Call for papers" (Side effects; Rule 10).
   - **Who gets nothing**: the mail catcher holds no email for the Author
     or the Section Editor, and none titled "Board meeting" for anyone
     (Side effects).
   - **The deleted announcement's jobs**: the mail catcher holds no
     email titled "Cancelled meeting" for anyone; wait at least five
     seconds and run the site's background jobs again, then once more
     after another five seconds; signed in as the Site Administrator, open
     Administration › "View Failed Jobs": it lists the deleted
     announcement's two jobs, the one for the Section Editor, notified
     alone, and the one for the users emailed, each in a row naming no
     announcement, "Failed At" the time of the last run (Side effects).
   - **Nothing else**: the Journal Manager's Tasks panel reads "No Items"
     (Side effects).
   - **Control**: a Reader of the seeded journal, who holds no role in the
     scratch journal, gets no email either, read after the Reader's
     arrived (Actors row 6; Rule 1). <sup>s4</sup>

5. **Announcements in a second language**

   Given: Journal Manager, on a scratch journal that offers its visitors
   French beside English and has French ticked under "Forms" on Settings
   › Website › Setup › Languages, with announcements on and "Display on
   Homepage" at 2, and one announcement "Call for papers" (short
   description "Deadline 1 June.") entered in English only.

   - **The two-language panel**: on the Announcements page press "Add
     Announcement" and press the language button at the top of the panel:
     "Title", "Short Description" and "Announcement" each show a second
     box beside the first, labelled "French" (read to a screen reader as
     "Title in French", "Short Description in French" and "Announcement in
     French") (Fields; Rule 14).
   - **A French-only save refused**: type "Appel à contributions" in the
     "French" box of "Title", leave the English one empty and press
     "Save": the panel stays open with "Please correct one error." and
     "This field is required." under "Title" (Fields "Title"; Rule 14).
   - **Saved in both languages**: type "Second call" in the English box
     of "Title" and "Date limite le 1er juin." in the "French" box of
     "Short Description" and press "Save": the panel closes and "Second
     call" is the first row (Rules 5, 14).
   - **The list and the pages in French**: open the Announcements page
     with "/fr_CA" in place of "/en" in its address: the rows read "Appel
     à contributions" and "Call for papers", the second in its
     primary-language title because it has no French one; signed out, the
     public Announcements page with "/fr_CA" in the address prints "Appel
     à contributions" with "Date limite le 1er juin." and "Call for
     papers" with "Deadline 1 June."; the home page with "/fr_CA" in its
     address prints in its announcements block "Appel à contributions"
     with "Date limite le 1er juin." and "Call for papers" as a title link
     with its posted date (Rules 11, 14).
   - **An edit emptying the primary language**: with "/en" back in the
     address, press "Edit" on "Second call", clear the English "Title" and
     press "Save": the panel stays open with "You must complete this field
     in English." under "Title"; close the panel and reload the page
     ([A11](#a11)): the row reads "Second call" (Fields "Title"; Rule 6).
   - **A type in two languages**: on the "Announcement Types" tab press
     "Add Announcement Type": "Name" is offered in English; click into
     it: a second box, with "French" in gray inside it, shows under the
     first; type "Conférence" in the French one alone and press "Save":
     "This field is required." sits under "Name"; type "Conference" in
     the English one and press "Save": "Announcement type added." shows
     (Fields; Rule 13).
   - **Control**: signed out, the public Announcements page in English
     lists "Second call" and "Call for papers" with "Deadline 1 June."
     under the latter, its English text; under "Second call", whose short
     description is French only, "Date limite le 1er juin." prints
     ([A17](#a17)) (Rule 14). <sup>s5</sup>

6. **The site's announcements**

   Given: Site Administrator, on an install hosting the seeded journal
   and a scratch journal with announcements on and "Display on Homepage"
   empty, the site's announcements off.

   - **The site's pages while off**: signed out, the site's Announcements
     page (Rule 16 gives its address) reads "404 Not Found", and the
     site's home page has no announcements block (Rules 2, 16).
   - **The site's tab**: open Administration › Site Settings ›
     Announcements: the side tabs "Settings", "Announcements" and
     "Announcement Types"; the last two read "You must enable
     announcements." with "enable announcements" a link to "Settings"
     (Rule 16).
   - **Switched on**: on "Settings" tick "Enable announcements", type
     "News from the site." in "Introduction" and "1" in "Display on
     Homepage" and press "Save": with no reload, the "Announcements" side
     tab shows the list panel, "No items found." with "Search" and "Add
     Announcement", and "Announcement Types" the table reading "No
     announcement types have been created." (Rule 16; Fields).
   - **A site announcement**: on "Announcements" press "Add
     Announcement", type "Site maintenance" in "Title" and "Sunday
     morning." in "Short Description", tick "Send an email about this to
     all registered users." and press "Save": "Site maintenance" is the
     list's only row; type "workshop" in "Search": "No items found.";
     type "maintenance" in its place: the row is back; press "Edit",
     change "Title" to "Site maintenance on Sunday" and press "Save": the
     row reads "Site maintenance on Sunday" (Rules 4–6, 16).
   - **The site's pages on**: signed out, the site's Announcements page
     shows the heading "Announcements", "News from the site." and the
     summary "Site maintenance on Sunday" with "Sunday morning." and "Read
     More"; the site's home page carries the announcements block with that
     summary and the skip link "Skip to announcements", and no link to the
     site's Announcements page; "Read More" there opens the announcement's
     page, headed "Site maintenance on Sunday"; press "Announcements" in
     its breadcrumb: the site's Announcements page opens; the scratch
     journal's Announcements page and home page show none of it (a press's
     home page is not read here, [OMP2](#omp2)) (Rules 1, 9–11, 16).
   - **A journal's announcement beside it**: on the scratch journal's
     Announcements page press "Add Announcement", type "Journal notice" in
     "Title", tick "Send an email about this to all registered users." and
     press "Save": "Journal notice" is the first row (Rule 5).
   - **No email**: run the site's background jobs: the mail catcher holds
     no email titled "Site maintenance" for the Site Administrator
     ([A18](#a18)) (Actors row 6; Rule 16).
   - **A site type**: back on Administration › Site Settings ›
     Announcements, on "Announcement Types" press "Add Announcement
     Type", type "Site news" in "Name" and press "Save": "Announcement
     type added." shows and "Site news" is a row of the table (Rule 16).
   - **Deleted and switched off**: on "Announcements" press "Delete" on
     "Site maintenance on Sunday", then "Yes": the row is gone; on
     "Settings" untick "Enable announcements" and press "Save": signed
     out, the site's Announcements page reads "404 Not Found" again and
     the site's home page has no block (Rules 2, 7, 16).
   - **Control**: the same run of the background jobs did email "Journal
     notice" to the Site Administrator, who holds a role in the scratch
     journal: the mail catcher holds it (Actors row 6). <sup>s6</sup>

7. **The announcement feed** {OJS}

   Given: Journal Manager, on a scratch journal with announcements on,
   the "Announcement Feed Plugin" enabled and its block placed in the
   sidebar with no "Display feed links…" choice saved, with one
   announcement "Older notice" (announcement text "Posted first."), one
   announcement "Brief notice" (short description "Summary only." and no
   announcement text) and one expired announcement "Old news"; a second
   scratch journal with announcements on and the plugin at its default,
   disabled; and a third, closed to visitors
   ([Journal identity & about pages](U07-journal-identity-and-about-pages.md)
   Rule 22), with announcements on, the plugin enabled, one announcement,
   "Members only", and a Reader.

   - **The newest by hand**: on the Announcements page press "Add
     Announcement", type "Newer notice" in "Title" and "Posted second." in
     "Announcement" and press "Save": "Newer notice" is the first row
     (Rule 5).
   - **The box**: signed out, open the home page by typing the journal's
     address, with no "/index" at its end: its sidebar carries a box headed
     "Announcements" with the links "Atom logo", "RSS2 logo" and "RSS1
     logo"; the Announcements page carries no box, no "Display feed
     links…" choice being saved ([A16](#a16)) (Rule 18).
   - **The feeds**: each link leads to a feed titled "{journal name}:
     Announcements" listing "Older notice" and "Newer notice", in any
     order, each with its title, its posted date, its page's address and
     its "Announcement" text; "Old news" is in none; the RSS 2.0 feed's
     dates are readable (the dates of the other two are not judged here,
     [A15](#a15)) (Rules 8, 18).
   - **An announcement with no text**: each feed also lists "Brief
     notice" with its title, its posted date and its page's address and
     no text; "Summary only." is in none (Rule 18).
   - **Announcements switched off**: as the Journal Manager untick
     "Enable announcements" on Settings › Website › Setup › Announcements
     and press "Save": signed out, each feed's address now lands on the
     journal's home page (Rules 2, 18).
   - **A journal closed to visitors**: signed out, open the three feed
     addresses of the third journal: each time the Login page shows
     instead; signed in as its Reader, open them again: each gives the
     feed, listing "Members only" (Actors row 7).
   - **Control**: on the second journal, whose plugin is disabled, the
     three feed addresses read "404 Not Found" and the "Sidebar" list on
     Settings › Website › Appearance › Setup offers no "Announcement Feed
     Plugin" (Rule 18; Settings). <sup>s7</sup>

   A press and a preprint server install no announcement feed plugin:
   Settings › Website › Plugins › Installed Plugins › Generic lists no
   "Announcement Feed Plugin" there, so the scenario has no analogue on
   OMP or OPS beyond that absence (Rule 18).

8. **Pictures an announcement takes**

   Given: Journal Manager and the Site Administrator, on a scratch
   journal with announcements on and "Display on Homepage" at 1, with no
   announcements.

   - **A text file named ".png"**: on the Announcements page press "Add
     Announcement", type "Not a picture" in "Title" and drop a text file
     named "notapicture.png" in "Image": the box lets it in with no
     message and lists it under its name with "Alternate text" and
     "Remove" (its empty preview is
     *[Categories](U16-categories.md#a17)* A17's); press "Save": "There
     was an error uploading this image." sits under "Image", "Please
     correct one error." shows, and the notice "The form was not saved
     because 1 error(s) were encountered. Please correct these errors and
     try again." shows at the top right of the screen; close the panel
     and reload the page: the list reads "No items found." (Fields
     "Image").
   - **Four pictures added**: add four announcements, each by pressing
     "Add Announcement", typing its title, dropping its picture in
     "Image", typing its text in "Alternate text" and pressing "Save":
     "Notice 1", with "First notice." in "Short Description", the JPEG
     picture "photo.jpeg" and "Picture 1"; "Notice 2", with the JPEG
     picture "IMG_0001.JPG" (an upper-case name) and "Picture 2"; "Notice
     3", with the WebP picture "photo.webp" and "Picture 3"; "Notice 4",
     with the icon "photo.ico" and "Picture 4". Each "Save" closes the
     panel and puts the new row first; signed out, the Announcements page
     lists the four summaries, each with its picture described by its
     alternate text, each announcement's page shows its picture so
     described, and the home page block's summary of "Notice 4", the
     newest, shows "Picture 4" (Fields "Image"; Rules 9–11, 15).
   - **New pictures on an edit**: press "Edit" on "Notice 1": its picture
     is previewed and there is no upload box; press "Remove", drop the
     JPEG picture "IMG_0001.JPG" in "Image": "Alternate text" is empty;
     type "New picture 1" in it and press "Save"; do the same on
     "Notice 2" with "photo.jpeg" and "New picture 2", on "Notice 3" with
     "photo.webp" and "New picture 3", and on "Notice 4" with "photo.ico"
     and "New picture 4": each "Save" closes the panel; signed out, each
     announcement's page and its summary on the Announcements page show
     its picture described by its new alternate text (Fields "Image";
     Rules 6, 15).
   - **Two refused edits**: press "Edit" on "Notice 1", press "Remove",
     drop "renamed.jpg", a PNG picture under a JPEG's name, in "Image"
     and press "Save": "There was an error uploading this image." sits
     under "Image", with "Please correct one error." and the same notice;
     close the panel; do the same on "Notice 2": refused the same way;
     signed out, the page of "Notice 1" still shows "First notice." and
     its picture described "New picture 1", the page of "Notice 2" its
     picture described "New picture 2", and their summaries on the
     Announcements page the same (Fields "Image"; Rule 15).
   - **The same manager's save**: press "Edit" on "Notice 1", change only
     "Title" to "Notice 1 revised" and press "Save": the panel closes and
     the row reads "Notice 1 revised"; signed out, its page shows the
     heading "Notice 1 revised", "First notice." and its picture
     described "New picture 1" (Fields "Image").
   - **The picture removed after a refusal**: signed out, copy the
     address of the picture on the page of "Notice 1 revised" (the
     browser's "Copy image address"); as the Journal Manager press "Edit"
     on it, press "Remove", then "Save": signed out, its page and its
     summary on the Announcements page show "First notice." and no
     picture, and the copied address no longer opens the picture
     ([Rule 15](#kept-file); Fields "Image").
   - **Another manager's save**: sign in as the Site Administrator, open
     the journal's Announcements page from the side menu, press "Edit" on
     "Notice 2", change only "Title" to "Notice 2 revised" and press
     "Save": the panel closes and the row reads "Notice 2 revised";
     signed out, its page shows the heading "Notice 2 revised" and its
     picture described "New picture 2" (Fields "Image").
   - **Control**: signed out, the Announcements page lists "Notice 1
     revised" with no picture, "Notice 2 revised", "Notice 3" and "Notice
     4" each with its picture described "New picture 2", "New picture 3"
     and "New picture 4", and no "Not a picture": the refused add stored
     nothing (Fields "Image"; Rule 9). <sup>s8</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - a type just added not yet offered in the announcement panel before the
    page is reloaded (Rule 13): a fault of the page rather than a rule to
    hold in place; scenario 3 reloads first and finds the types offered
  - text put into "Search" by the mouse alone leaving the list as it was
    until a key is pressed (Rule 4): a fault too, and a search phrase is
    usually typed, as in scenario 3
- **Nothing new to test**:
  - an unsaved tick on the settings tab kept across a tab switch and
    lost on leaving the page (Fields)
  - the ways out of a type window: its close control, Escape, a click
    outside and another address, each asking about a typed name, and
    "Cancel", which does not ask (Fields)
  - "{n}/2 languages completed", the tooltip of the globe icon on each
    per-language box (Fields): a line of wording on the panel scenario 5
    opens
  - the "Display feed links…" choices, what "Limit feed to" keeps of a
    typed text, and the ways out of that window {OJS} (Fields; Rule 18)
  - another journal's announcement address landing on the Announcements
    page (Rule 10): scenario 2 opens an expired and an unknown one
  - a file over the server's upload limit refused in the "Image" box
    (Fields): scenario 2 meets the same box's refusal with a text file
  - "Add Announcement" closed, or left by address, with a title typed
    and a picture inserted, and opening empty again (Rule 5)
  - Editor and Production Editor on the settings tab and the
    Announcements page {OJS OMP} (Actors rows 1–2): the same tab, page
    and panel scenarios 1 and 2's Journal Manager uses
  - the Site Administrator working in the journal (Actors rows 1–2): the
    same tab, page and panel
  - Assistant and Reviewer refused the settings and the page (Actors
    rows 1–2): the same access-denied page scenario 1's Section Editor,
    Author and Reader get
  - a journal closed to visitors because the Site Administrator has not
    enabled it (Actors row 4): the same Login page as scenario 1's journal
    closed by its own setting
  - the two queued jobs behind the notification and the email (Side
    effects): no screen shows the jobs; scenario 4 reads what it
    delivers
  - no history entry for an add, edit or delete (Side effects): no
    screen shows one; scenario 4 reads the Tasks panel
- **Register carries it**:
  - A1 (a removed type's announcements deleted with it, and listed
    until a reload; Rule 13; scenario 3 marks it)
  - A8 (the Announcements page open by address, accepting announcements
    and sending the email while announcements are off; Rule 2)
  - A14 (the English sentence in the email of a French-primary press or
    preprint server; Rule 14)
  - A13 (an edited type's old name shown until a reload; Rule 13;
    scenario 3 marks it)
  - A12 (the picture's file kept after a delete, after the removal of the
    announcement's type, after a replacement of another type and, for a
    site announcement, after "Remove" then "Save", and every delete's
    error-log warning; Rules 7, 15)
  - A11 (an unsaved title or text kept after "Edit Announcement" is
    closed, and stored by the next "Save"; Rule 6; scenario 5 reloads
    the page around it)
  - A9 (the email box ticked on an edit; Fields "Send Email")
  - A3 ("Date (Short)" set to another format; Settings)
  - A7 ("Limit feed to" set {OJS}; Rule 18)
  - A15 and A16 (the Atom and RSS 1.0 feeds' dates; with no choice saved,
    the browser's feed links on every page and no box on the home page
    opened by the journal's name {OJS}; Rule 18; scenario 7 marks them)
  - A5 and A6 (a type printed nowhere; a chosen type that cannot be
    cleared; Fields "Announcement Type"; scenario 3 marks them)
  - A10 (the empty Announcements page with no sentence; Rule 9;
    scenario 1 marks it)
  - A17 (a short description, full text or "Introduction" entered in
    French alone printed on the English pages; Rule 14; Settings;
    scenario 5 marks it)
  - A18 (the email box offered on the site's panel, sending nothing;
    Rule 16; scenario 6 marks it)
  - A19 (a journal's announcement read alone by program at the address
    its list gives; Rule 19)
  - A20 (the warning an add by program without the email choice
    leaves; Rule 19)
  - A22 (a site announcement with a picture breaking the site's pages,
    and the home page of a press that shows the site's announcements;
    Rules 15, 16)
  - A24 (an "&", "<", ">" or quotation mark of a title shown as an HTML
    code in the announcement page's breadcrumb; Rule 10)
  - A25 (words typed after a press on "Bold", "Italic" or "Superscript"
    landing at the start of the text; Fields "Short Description")
  - A26 (a block quote shown to readers as an ordinary paragraph; Fields
    "Short Description")
  - A27 (a list longer than thirty rows losing its page controls from
    page 2 on; Rule 4a)
  - A28 (a removed type still offered, and its deleted announcements
    still listed, until a reload, and what fails on them; Rule 13;
    scenario 3 reloads the page around it)
  - A29 (the links in the email of a French-primary journal opening
    English pages; Rule 14)
  - OMP2 (a press's home page carrying the site's announcements while its
    own are off, or on with "Display on Homepage" empty or zero; Rules 2,
    11; scenario 6 marks it)
- **No seed**:
  - a Site Administrator with no role in the journal, or only one below
    manager level, neither told of a new announcement nor, on a press or
    preprint server, let into the Announcements page (Actors rows 2, 6):
    the test install's administrator holds a manager-level role in every
    journal
  - a site with one journal and no site "Announcements" tab (Rule 16):
    the install stops being one once its first scratch journal exists
- **Owned by another feature**:
  - "Jump to next error" pressed with the Enter key (Fields; *Journal
    identity & about pages*)
  - "OK" in the manager role's own window unticking "Permit changes to
    Settings" (Actors; *Journal identity & about pages*)
  - "Save" on Appearance › Setup refused after the feed plugin is
    disabled with its block ticked {OJS} (Settings; *Appearance &
    theming*)
  - a person registered with "Yes, I would like to be notified of new
    publications and announcements." unticked getting the notification
    and no email (Settings; *Registration & account validation*)
  - an email or a notification withheld by a choice the user made in
    another journal or on the site-level profile (Actors row 6; Side
    effects; *Notifications center & email preferences*)
  - the posted date's month in English letters on a French page (Rule 14;
    Settings; *Appearance & theming*)
  - the Journal Manager refused the Site Settings (Actors row 3; *Site
    settings*)
  - the "Announcements" item removed from the navigation menu (Rule 12;
    *Navigation menus & site chrome*)
  - a deleted journal's announcements, images and types going with it
    (Side effects; *Hosted journals*)
  - the picture button of "Short Description" and "Announcement": its
    window, the files it takes and refuses, and the stored picture
    (Fields; Rule 5; *[Custom pages & blocks](U09-custom-pages-and-blocks.md)*
    scenario 5)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-25), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|------------------------------|------|--------|--------|
| [A1](#a1) | Removing an announcement type deletes every announcement of that type, behind a dialog that names neither the type nor its announcements | 🐞 | high | issues (claude), 2026-10-03 — re-verified |
| [A3](#a3) | "Edit Announcement" shows the expiry date in a format "Save" refuses, or one day early, which "Save" then stores | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A7](#a7) | A journal's announcement feeds with "Limit feed to" set carry the oldest announcements, never the newest {OJS} | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A9](#a9) | Ticking "Send an email about this to all registered users." when editing an announcement sends nothing | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A11](#a11) | "Edit Announcement" closed without "Save" keeps the unsaved title and texts, and the next "Save" stores them | 🐞 | medium | issues (claude), 2026-09-30 — re-verified |
| [A12](#a12) | A deleted announcement's picture, and a picture replaced by one of another type, stay on the server and online | 🐞 | medium · crash: server | issues (claude), 2026-10-29 — re-verified |
| [A13](#a13) | An edited announcement type keeps its old name in the Announcement Types table until a reload | 🐞 | low · crash: server | issues (claude), 2026-10-03 — re-verified |
| [A14](#a14) | On a French press or preprint server, the new-announcement email's last sentence arrives in English {OMP OPS} | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A15](#a15) | A journal's Atom and RSS 1.0 announcement feeds write every date with "%" signs ("%2026-%10-%03UTC%UTC%275") {OJS} | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A19](#a19) | Through the programming interface, an announcement's own address points at the site, which refuses it | 🐞 | low | issues (claude), 2026-10-15 — re-verified |
| [A20](#a20) | REST API: an announcement added without the email choice writes a warning to the server's error log | 🐞 | low | issues (claude), 2026-10-23 — re-verified |
| [A22](#a22) | A site announcement with a picture takes down the site's home and Announcements pages and a press's home page | 🐞 | high · crash: server | issues (claude), 2026-10-29 — re-verified |
| [A24](#a24) | Visitors see an announcement title's "&", "<", ">" and quotes as HTML codes in its page's breadcrumb | 🐞 | low | issues (claude), 2026-12-02 — re-verified |
| [A25](#a25) | In a formatted-text box that holds text, words typed after a press on "Bold", "Italic" or "Superscript" land at the start of the text | 🐞 | user-visible | — |
| [A27](#a27) | From page 2 on, a long Announcements list loses its page controls | 🐞 | user-visible | — |
| [A28](#a28) | Until a reload the page still offers a removed announcement type and lists its deleted announcements, and using them fails | 🐞 | minor · crash: server | — |
| [OMP2](#omp2) | A press's home page shows the site's announcements, with links that lead nowhere {OMP} | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A5](#a5) | An announcement's type is printed nowhere a reader looks | ❓ | minor | — |
| [A6](#a6) | A chosen "Announcement Type" cannot be cleared, only changed | ❓ | minor | — |
| [A8](#a8) | The Announcements page opens, accepts announcements and sends the email while "Enable announcements" is unticked | ❓ | minor | — |
| [A10](#a10) | The public Announcements page with nothing to list shows the heading alone, no "No announcements have been published." | ❓ | minor | — |
| [A16](#a16) | With no "Display feed links…" choice saved, the box shows only at the home page's plain address, while the browser is told about the feeds on every page {OJS} | ❓ | minor | — |
| [A17](#a17) | A short description entered in French alone prints under its English title on the English Announcements page | ❓ | minor | drift sweep (claude), 2026-11-09 — seen on every app |
| [A18](#a18) | The site's "Add Announcement" and "Edit Announcement" offer "Send an email about this to all registered users.", which never sends anything there | ❓ | minor | — |
| [A26](#a26) | A block quote made with "Blockquote" shows to readers as an ordinary paragraph | ❓ | minor | — |
| [A29](#a29) | The announcement email of a French journal can link to its English pages | ❓ | minor | — |
| [OMP1](#omp1) | The settings tab labels the introduction "Additional Information" on a press, "Introduction" elsewhere | ✅ | minor | — |

### All apps

<a id="a1"></a>
**A1 — Removing an announcement type deletes every announcement of that type, behind a dialog that names neither the type nor its announcements** · 🐞 · high.
A manager who presses "Remove" on an announcement type reads "Are you
sure you wish to delete this item? This action cannot be undone." and
expects the type alone to go. "OK" also deletes every announcement of
that type, from the list and the public site, and the only message is
"Announcement type removed."; the "Announcements" tab's list still shows
the deleted announcements until the page is reloaded.
The application carries the warning "Warning! All announcements with this announcement type will also be deleted…", but no screen shows it.
A code reading shows the deletion is not what the code base intends today: since 3.4 the database is set up to keep the announcements and clear their type, and 3.4 did keep them; deleting them was once meant only with that warning.
The deleted announcements cannot be brought back. It reaches only
journals, presses, preprint servers and sites that give their
announcements a type.
Basis: probe, 2026-10-03; 2026-12-25. <sup>f-a1</sup>
Report: refresh owed — the 3.5 drive of 2026-12-25 (OJS, OMP, OPS) removed one of the site's own types (Administration › Site Settings › "Announcements" › "Announcement Types") and lost the site's announcements of that type behind the same dialog; the report's Summary and Impact name journals, presses and preprint servers alone; its Cause (`AnnouncementTypeDAO::deleteById()`, `AnnouncementTypeGridRow::initialize()`) is the same (2026-12-25)

<a id="a3"></a>
**A3 — "Edit Announcement" shows the expiry date in a format "Save" refuses, or one day early, which "Save" then stores** · 🐞 · medium.
A manager opens "Edit Announcement" on an announcement with an expiry
date and expects "Expiry Date" to show the date as it was entered, YYYY-
MM-DD, the only shape the box accepts. Instead the box shows the date as
the journal prints dates elsewhere, and in the browser's own time zone.
On a journal whose "Date (Short)" is anything but YYYY-MM-DD (the
default), the box shows that format ("31-03-2027"), and "Save", even
with nothing changed, is refused with "The date format is not valid.
Enter each date in the format YYYY-MM-DD." until the manager retypes the
date. In a browser west of the install's time zone (an install on UTC,
the default, edited from the Americas), the box shows the day before,
and "Save" stores it without a word: every save of the panel moves the
expiry one day earlier, and the announcement leaves the public site
early. On a journal with the default "Date (Short)", edited from a
browser at or east of the install's time zone, the fault does not
appear. The site's own Announcements panel behaves the same.
Basis: probe, 2026-10-03; 2026-12-25. <sup>f-a3</sup>

<a id="a5"></a>
**A5 — A type is printed nowhere** · ❓ · minor.
A manager who creates announcement types and assigns them expects readers
to see them: a label on the summary, a grouping, a filter. The type is
kept, but no public page, no list, no email and, on a journal, no feed
prints it. Question: what is a type for? Lean: either print it before
the title on the summaries and the page, or drop the "Announcement Types"
tab. Basis: probe, 2026-12-25. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — A chosen type cannot be cleared** · ❓ · minor.
"Announcement Type" is a set of round buttons with no "None": a new
announcement starts with none chosen, and once one is chosen and saved
the panel offers no way back to none, only another type. Question: should
the field offer "None"? Lean: yes; a type is optional on the way in and
should be on the way out. Basis: probe, 2026-12-25. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — A journal's announcement feeds with "Limit feed to" set carry the oldest announcements, never the newest** {OJS} · 🐞 · medium.
A journal manager who sets the announcement feed plugin's "Limit feed to
2 most recent announcements." expects the feeds to carry the two newest
announcements. The Atom, RSS 2.0 and RSS 1.0 feeds carry the two oldest
current announcements instead, and the RSS 2.0 feed gives the oldest
one's time as its own date. An announcement with no expiry date stays
current for ever, and the expiry date is optional and empty unless the
manager fills it. So once the journal has as many announcements without
one as the limit, the feeds are frozen: no new announcement reaches them
again, and nobody is told. Emptying the limit brings every current
announcement back, the newest last. It needs the "Announcement Feed
Plugin", which is off on a new journal, and a number saved in "Limit
feed to", which is empty until a manager sets it.
Basis: probe, 2026-10-03; 2026-12-25. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — The Announcements page works while announcements are off** · ❓ · minor.
With "Enable announcements" unticked the side menu hides "Announcements",
but the page's address still opens the page, lists, adds, edits and
deletes, and sends the email if asked, while readers can reach none of
it: the reader's inbox holds the announcement's title with "Visit our
website to read the full announcement." while every announcement address
answers "404 Not Found" to that reader. Question: is the page meant to
work as a drafting space while the switch is off? Lean: yes, keep it;
the menu entry is the guide and the switch governs the public side only,
but the email box should be refused while the box is off. Basis: probe, 2026-12-25.
<sup>f-a8</sup>

<a id="a9"></a>
**A9 — Ticking "Send an email about this to all registered users." when editing an announcement sends nothing** · 🐞 · medium.
"Edit Announcement" offers "Send an email about this to all registered
users." exactly as "Add Announcement" does; ticking it and saving sends
no email and records no notification and no queued job. A manager who
forgot to tick the box when adding an announcement, or who corrected the
announcement and wants its readers told, sees "Save" succeed and
believes the users were emailed. Nobody is, and only deleting the
announcement and adding it again sends it.
Basis: probe, 2026-10-03; 2026-12-25. <sup>f-a9</sup>

<a id="a10"></a>
**A10 — An empty Announcements page says nothing** · ❓ · minor.
A visitor who opens the Announcements page of a journal with no unexpired
announcement sees the heading "Announcements" and the introduction, then
nothing: no "No announcements have been published.".
Read from the code, the application carries that sentence and no page uses it.
Question: should the empty page say
so? Lean: yes; an empty page reads as broken. Basis: probe, 2026-12-25. <sup>f-a10</sup>

<a id="a11"></a>
**A11 — "Edit Announcement" closed without "Save" keeps the unsaved title and texts, and the next "Save" stores them** · 🐞 · medium.
A manager who changes "Title", "Short Description" or "Announcement" on
"Edit Announcement" and closes the panel by its close control, by Escape
or by a click outside it expects the change dropped, as a changed expiry
date, type, alternate text or email box is. Instead "Edit" reopens the
panel with the unsaved title and texts (a title in a second form language
comes back too), and the next "Save" of the announcement, made to change
another box, stores the title and both texts for readers to see. The row shows the unsaved title, but
nothing on it tells that a text was kept. Only a reload before editing
again puts the saved ones back.
A title emptied in the panel does the same: "Save" is refused, and once
the panel is closed the row stands with no title until a reload.
The same as [Institutions A2](U66-institutions.md#a2) and
*[Highlights](U11-highlights.md#a4)* A4.
Basis: probe, 2026-09-30; 2026-12-25. <sup>f-a11</sup>
Report: refresh owed — the 3.5 drive of 2026-12-25 (OJS, OMP, OPS) widens the Announcements part: "Short Description" and "Announcement" keep the unsaved text too and the next "Save" stores it with nothing on the row to show it, where the report's Summary and Impact name the "Title" alone (its Cause already lists `descriptionShort`); and an emptied "Title" refused at "Save" leaves the row with no title after the panel is closed (2026-12-25)

<a id="a12"></a>
**A12 — A deleted announcement's picture, and a picture replaced by one of another type, stay on the server and online** · 🐞 · medium · crash: server.
"Delete Announcement" › "Yes" removes an announcement and its pages,
but its picture file stays on the server and is still served at its
old address. That address is named after the announcement's number, so
anyone can guess it. Every delete, of an announcement with a picture or
without, also writes a PHP warning to the server log.
When a manager replaces a picture with one of another type, for
example a GIF in place of a PNG, the old file stays beside the new one
in the same way. A new picture of the same type overwrites the old file,
as it should.
Removing an announcement type leaves the pictures of the announcements
deleted with it on the server too, still served at their address.
Nothing on screen shows these files, so the manager is not told. The
site's announcements leave their pictures the same way. There "Remove"
then "Save" leaves the file too, and on a press or preprint server that
save fails with a server error and the picture stays on the
announcement. The same cause breaks a site announcement's picture on
the site's public pages: [A22](#a22).
Basis: probe, 2026-10-27; 2026-12-25; issue report refresh walk, 2026-10-29. <sup>f-a12</sup>
Report: refresh owed — the 3.5 drive of 2026-12-25 (OJS, OMP, OPS) saw what the report has from the code alone: after an announcement type is removed (`AnnouncementTypeDAO::deleteById()`, a query delete that never calls `Announcement::delete()`) the deleted announcement's picture still opens at its address, and the removal writes no PHP warning; the Summary and Impact name "Delete Announcement" alone (2026-12-25)

<a id="a13"></a>
**A13 — An edited announcement type keeps its old name in the Announcement Types table until a reload** · 🐞 · low · crash: server.
A manager who edits an announcement type reads "Announcement type
edited." and expects the table to show the new name. The table still
shows the old name, on the journal's tab and the site's alike; the new
name appears on the next load of the page. The browser's own traffic
shows the table's row refresh failing with a server error after every
edit. The name is saved, only the table is stale until a reload. The
site's tab (Administration › Site Settings › Announcements) is the Site
Administrator's, on a site with two or more journals, presses or
servers.
Basis: probe, 2026-10-03; 2026-12-25. <sup>f-a13</sup>

<a id="a14"></a>
**A14 — On a French press or preprint server, the new-announcement email's last sentence arrives in English** {OMP OPS} · 🐞 · low.
On a press or a preprint server whose primary language is French
(Canada), the announcement email arrives with the French title as its
subject and "Se désabonner … des courriels envoyés par …" as its footer.
Between them, "Visit our website to read the full announcement." is in
English. A journal sends the whole mail in French. The press's primary
language decides, not the reader's: every recipient gets this mix.
Nothing is lost: only that one sentence is English. A manager can fix it
for good by typing the French text into the "New Announcement" email
template, whose French fields are empty.
A code reading shows the same happens with any primary language whose translation lacks this email's text: on OMP Greek, Galician, Slovenian, Swedish and Vietnamese; on OPS Catalan, Spanish, French (France), Norwegian Bokmål, Portuguese and every language with no OPS email translation; on OJS 12 of the 65 languages that have an email translation.
Basis: probe, 2026-10-03; 2026-12-25. <sup>f-a14</sup>

<a id="a15"></a>
**A15 — A journal's Atom and RSS 1.0 announcement feeds write every date with "%" signs ("%2026-%10-%03UTC%UTC%275")** {OJS} · 🐞 · medium.
A visitor who subscribes to a journal's announcements in the Atom or the
RSS 1.0 feed gets dates that are not dates. For an announcement posted
on 3 October 2026 at 16:27:47 UTC, the Atom feed's "updated" date and
each entry's "updated" and "published" dates read
"%2026-%10-%03UTC%UTC%275", where "2026-10-03T16:27:47+00:00" is
expected; each RSS 1.0 item's date reads "%2026-%10-%03" for
"2026-10-03". In the Atom value "UTC" is the time zone's name standing
where the time should be, and "275" the day of the year: the time of day
is gone.
Outside the apps, where no screen of theirs shows it, Python's feedparser (6.0.14), a common feed reader library, keeps the feed but drops every one of these dates, and the W3C feed validator rejects the Atom feed.
The RSS 2.0 feed of the same journal carries the dates correctly. It
needs the "Announcement Feed Plugin", which is off on a new journal.
Basis: probe, 2026-10-03; 2026-12-25. <sup>f-a15</sup>

<a id="a16"></a>
**A16 — The feed box and the browser's feed links go their own ways until a choice is saved** {OJS} · ❓ · minor.
On a journal where no "Display feed links…" choice has been saved, the
sidebar box shows on the home page alone, and only at the journal's plain
address: a visitor who presses the journal's name lands on the same home
page at an address ending in "/index" and sees no box. The hidden feed
links a browser's feed reader looks for (its "subscribe" button) sit on
every page, About included. Once a choice is saved the two agree, and
both addresses of the home page show the same.
Question: where should the box and the browser links show before a choice
is saved? Lean: together, and on the home page whichever way it is
opened; today a visitor's feed reader offers a subscription on pages that
show no box. Basis: probe, 2026-12-25. <sup>f-a16</sup>

<a id="a17"></a>
**A17 — A French-only short description printed on the English page** · ❓ · minor.
A visitor reading the English Announcements page expects each text in
English, or in the journal's primary language when the announcement has
no English one (Rule 14). On a journal, press or preprint server whose
primary language is English, an announcement with an English title and
a short description entered in French alone ("Date limite le 1er juin.")
prints that French short description under its English title on the
English Announcements page; a full text entered in French alone prints
in French on the announcement's English page the same way. Question:
when a text is empty in the page's language and in the primary language,
should the page print it in whichever language holds one, or leave it
out? Lean: intended; the page falls back to whichever language holds a
text rather than leaving a gap. Basis: probe, 2026-11-09;
2026-12-25.
<sup>f-a17</sup>

<a id="a18"></a>
**A18 — The site's announcement panel offers an email box that sends nothing** · ❓ · minor.
A Site Administrator adding or editing a site announcement
(Administration › Site Settings › Announcements) is offered "Send an
email about this to all registered users." as a journal's manager is,
unticked. Ticked and saved, it sends no email to anyone, on an add as
on an edit (Rule 16). The administrator sees "Save" succeed and
believes the users were emailed. Question: should the site's panel
offer the box at all? Lean: no, hide it there; a box that can never do
anything misleads. Basis: probe, 2026-09-17; 2026-11-09;
2026-12-25. <sup>f-a18</sup>

<a id="a19"></a>
**A19 — Through the programming interface, an announcement's own address points at the site, which refuses it** · 🐞 · low.
The apps' own screens never read one announcement on its own, so no user
of them meets this. A program listing a journal's announcements through
the install's programming interface (Rule 19) gets, with each
announcement, the interface's own address to read that announcement
back from (its `_href`, not its public page), and
expects it to give the announcement. The address points at the site
instead of the journal. There the journal's Journal Manager is refused
with "The current role does not have access to this operation.", the
Site Administrator with "The announcement you requested is not part of
this journal." ("…of this server." on a preprint server; on a press the
raw "##api.announcements.400.contextsNotMatched##", as OMP has no
English text for it), and a visitor who is not signed in with "You are
not authorized to access the requested resource.". The journal's own
address for the same announcement gives it to the Journal Manager and
the Site Administrator. The same wrong address as
*[Highlights](U11-highlights.md#a10)* A10, where the Site Administrator
gets a server error at it. <sup>td11</sup>
Since: 2021-06-03 (the commit, read from the code) · Basis: probe, 2026-10-15; 2026-12-25. <sup>f-a19</sup>

<a id="a20"></a>
**A20 — REST API: an announcement added without the email choice writes a warning to the server's error log** · 🐞 · low.
A program that adds an announcement through the REST API without
`sendEmail` gets what it asked for: the announcement is saved and
nobody is emailed. But each such add writes
`PHP Warning:  Undefined array key "sendEmail"` to the server's PHP
error log.
This holds for a journal's, a press's and a preprint server's
announcements, and for the site's announcements too.
The apps' own "Add Announcement" form always sends `sendEmail`, so only
programs meet it. Read from the code, the fix is a one-line default.
Basis: probe, 2026-10-23; 2026-12-25. <sup>f-a20</sup>
Report: refresh owed — the 3.5 drive of 2026-12-25 (OJS, OMP, OPS) added a site announcement by program without `sendEmail` and saw the same warning, which the report's Summary has "by the code" alone (2026-12-25)

<a id="a22"></a>
**A22 — A site announcement with a picture takes down the site's home and Announcements pages and a press's home page** · 🐞 · high · crash: server.
On a site that hosts two or more presses or preprint servers, a site
announcement with a picture makes the site's home page, the site's
Announcements page and the announcement's own page fail with a server
error, and the visitor gets the browser's own error page ("This page
isn't working", "HTTP ERROR 500" in Chrome). The home page fails while
that announcement is the newest. Visitors meet it, and so does the Site
Administrator, who lands on the site's home page after signing in. A
press that shows the site's announcements on its home page (its own
switched off, as on a new press, or on with no number under "Display on
Homepage", [OMP2](#omp2)) loses that page too, while that announcement is
the newest.
On a site that hosts journals the pages open, but the picture's address
answers "not found", so no picture shows.
Deleting the announcement, or adding it again without a picture, brings
the pages back. The announcement list in Site Settings shows no
pictures, so nothing there points to the cause.
Read from the code, the cause is the one behind the site's failed "Remove" in [A12](#a12), a different loss: there files stay on the server, here the site's public pages go down.
Since: 2024-09-30 (the commit, read from the code) · Basis: probe, 2026-10-29; 2026-12-25; issue report walk, 2026-10-29. <sup>f-a22</sup>
Report: refresh owed — the 3.5 drive of 2026-12-25 adds a press the report leaves out: one with its own announcements on and "Display on Homepage" empty loses its home page too, where the Summary names a press with announcements off alone; and an ordinary Chrome shows its own error page ("This page isn't working … HTTP ERROR 500") where the report says "a blank page", which only a headless browser draws; its Cause (`Announcement::imageUrl()`) is not touched (2026-12-25)

<a id="a24"></a>
**A24 — Visitors see an announcement title's "&", "<", ">" and quotes as HTML codes in its page's breadcrumb** · 🐞 · low.
A visitor who opens the page of an announcement titled "Call for papers
& reviewers" expects the breadcrumb's last item to read the title as
typed, as the page's heading does. It reads
`Call for papers &amp; reviewers` instead: each "&", "<", ">", double
and single quotation mark of the title shows there as `&amp;`, `&lt;`,
`&gt;`, `&quot;` and `&#039;`.
Read from the code, the page escapes the title twice for the breadcrumb, and the fix takes one escape out and keeps the other.

Every visitor meets it, signed in or not, on every announcement whose
title holds one of those characters, a journal's and the site's own
alike, with the default theme. The title is right everywhere else on
the site, and nothing is lost.
Since: 2023-09-15 (the commit, read from the code) · Basis: probe, 2026-12-02; 2026-12-25. <sup>f-a24</sup>

<a id="a25"></a>
**A25 — In a formatted-text box that holds text, words typed after a press on "Bold", "Italic" or "Superscript" land at the start of the text** · 🐞 · user-visible.
A manager writes in "Short Description", "Announcement" or the settings
tab's "Introduction", presses "Bold", "Italic" or "Superscript" with
nothing selected and types on, expecting the new words where the caret
stands, in that format. Only the first letter lands there; the rest goes
to the start of the text. In a box holding "Plain ", a press on "Bold" and
"more words" typed after it leave "ore wordsPlain m", the "m" in bold.
Ctrl+B does the same as "Bold". The box shows the jumbled text before
"Save". It does not happen in an empty box, when the text is typed first and
then selected, or with "Bullet list".
Basis: probe, 2026-12-25. <sup>f-a25</sup>

<a id="a26"></a>
**A26 — A block quote reaches readers as an ordinary paragraph** · ❓ · minor.
A manager who presses "Blockquote" in "Short Description" or
"Announcement" sees the text indented in the box and expects readers to
see a quote. The Announcements page and the announcement's own page print
it as an ordinary paragraph, while every other format of the toolbar
reaches both. Question: should readers get the quote, or should the button
go? Lean: a small bug, to be fixed either way. Basis: probe, 2026-12-25.
<sup>f-a26</sup>

<a id="a27"></a>
**A27 — From page 2 on, a long Announcements list loses its page controls** · 🐞 · user-visible.
A manager with more than thirty announcements presses "2" or "Next" under
the list and expects to go on or back from there. Page 2 opens with no
"Previous", "Next" or numbers under it, and neither an edit on that page nor a
visit to the "Announcement Types" tab brings them back. Only a reload, or
a search emptied again, returns to page 1 and its controls, and page 3 is
reached only by its number there. When the one announcement of page 3 is
deleted, the list reads "No items found." with sixty announcements still
there. A search with more than thirty hits does the same, and so does the
site's own list. Basis: probe, 2026-12-25. <sup>f-a27</sup>

<a id="a28"></a>
**A28 — After an announcement type is removed, the page still offers it and still lists its deleted announcements until a reload, and using them fails** · 🐞 · minor · crash: server.
A manager who removes a type and carries on without a reload meets three
failures:

- "Add Announcement" still offers the removed type. With it chosen, "Save"
  makes the application fail on the server: the notice reads "An
  unexpected error has occurred. Please reload the page and try again.",
  the panel stays open and nothing is stored.
- "Edit", then "Save", on the row of an announcement deleted with the type
  gives the notice "The announcement you requested was not found.", and
  the panel stays open.
- "Delete", then "Yes", on such a row opens a window headed "Error" with
  the same sentence and "OK", and the row stays.

A reload puts all of it right. The announcements lost with the type are
[A1](#a1)'s. Basis: probe, 2026-12-25. <sup>f-a28</sup>

<a id="a29"></a>
**A29 — The announcement email of a French journal can link to its English pages** · ❓ · minor.
On a journal whose primary language is French, with English also on, the
announcement email is written in French, so its reader expects French
pages behind it. "l'annonce complète" ("full announcement" on a press or
preprint server), the Unsubscribe link and the journal's name can lead to
the English pages instead, and the announcement opens in English. When the
site's background jobs run from the server's command line it is always so.
When the site runs them itself as people use it, the shipped setting, the
links follow the language of the screens the manager posted from. On a
journal with one language the links name none. Question: should they open
in the journal's primary language, as the email is written? Lean: yes.
Basis: probe, 2026-12-25. <sup>f-a29</sup>

### OMP

<a id="omp1"></a>
**OMP1 — "Additional Information" for the introduction** · ✅ · minor.
The press's settings tab labels the introduction field "Additional
Information" with the help text "Enter any additional information that
should be displayed to readers on the Announcements page."; a journal and
a preprint server say "Introduction" and "Enter any information you would
like to appear on your announcements page.". The field and its effect are
the same. Basis: probe, 2026-12-25. <sup>f-omp1</sup>

<a id="omp2"></a>
**OMP2 — A press's home page shows the site's announcements, with links that lead nowhere** · 🐞 · medium.
On a site with two or more presses, the administrator can turn the
site's announcements on and set a number under "Display on Homepage", to
show them on the site's home page. A press that shows no announcements
block of its own then carries the site's block on its home page: the
site's newest announcement in full and, up to the site's own number, the
next ones as title links. "Read More" and the titles link to addresses
under the press. Such an address answers "404
Not Found" while the press's announcements are off; while they are on,
it sends the visitor to the press's own Announcements list, which does
not hold the site's announcement. The press cannot remove the site's
block by switching its own announcements off. The site's block goes away
only when the press's manager turns the press's announcements on and
sets a number of its own under "Display on Homepage"; the press's home
page then shows the press's own announcements, or no block when it has
none. Every press with announcements off, the state a new press starts
in, carries the block, and so does a press with announcements on and
"Display on Homepage" empty or zero.
Basis: test run, 2026-10-03; probe, 2026-12-25. <sup>f-omp2</sup>
Report: refresh owed — the 3.5 drive of 2026-12-25 (OMP) saw the block list the site's announcements up to the site's own number, not the newest alone, saw it on a press with announcements on and zero under "Display on Homepage" as on one with the box empty, and saw its heading "Announcements" read by a screen reader only, where the Summary has the block "headed "Announcements""; its Cause (`IndexHandler::index()`) is not touched (2026-12-25)

### Retired

<a id="a2"></a>
**A2 — Editing an announcement with a picture the upload check refuses deletes the announcement** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13512).

<a id="a4"></a>
**A4 — The site's panel cannot save** · ✅ · retired. Not reproduced.

<a id="a21"></a>
**A21 — An announcement edit whose new picture is refused breaks the announcement's picture, and every later "Save" fails** · ✅ · retired. Fixed upstream.

<a id="a23"></a>
**A23 — A deleted announcement's two jobs: one failed row or two** · ✅ · retired. Answered: each job leaves its own row.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-25: OJS
`f773b2bdae`, OMP `2b54ca034` and OPS `a01504111a`, each with lib/pkp
`f8d3de8bd3`; lib/ui-library `0f33b2fc`. "Live-probed 2026-12-25" in a
note is the drive of that code on `stable-3_5_0`, on OJS, OMP and OPS,
each step at least twice per app, unless the note says otherwise. The
older probes, walks and test runs were driven on the apps' development
line unless a note names `stable-3_5_0`; they stay as the history of a
claim, and where one differs from the drive of 2026-12-25 that drive
counts.

<a id="fn-a"></a>
**a — one feature, shared code, two scopes.** The whole feature is lib/pkp
code with no app override: `PKP\pages\announcement\AnnouncementHandler`
(`index`, `view`), `PKP\API\v1\announcements\PKPAnnouncementController`
(mounted by each app's `api/v1/announcements/index.php`),
`PKP\announcement\Announcement` (an Eloquent model, `announcements` +
`announcement_settings`, `CREATED_AT = date_posted`, no `UPDATED_AT`),
`PKP\announcement\AnnouncementTypeDAO`, the forms
`PKPAnnouncementForm` and `PKPAnnouncementSettingsForm`, the
ui-library `AnnouncementsListPanel.vue` / `AnnouncementsEditModal.vue`,
and the templates under `lib/pkp/templates/frontend/{pages,objects,components}/announcement*`.
Scope is `assoc_type` (the app's context assoc type) plus `assoc_id`
(the context id, null for the site): `Announcement::scopeWithContextIds()`
keeps `assoc_id IN (…)` and, for `PKPApplication::SITE_CONTEXT_ID`,
`assoc_id IS NULL`; every list (`AnnouncementHandler::index()`,
`PKPIndexHandler::_setupAnnouncements()`, `getMany`) filters by the request's
context or the site. `PKPContextService::delete()` deletes the context's
announcement types (`deleteByContextId`) and announcements
(`Announcement::withContextIds([$id])->delete()`, which deletes each image).
The three apps carry the same lib/pkp commit, so these files are one.
Code read 2026-12-25, lib/pkp f8d3de8bd3 (ojs f773b2bdae, omp
2b54ca034, ops a01504111a).
Live-probed 2026-09-17 (Purpose; Rule 1; Side effects, the journal's
deletion), OJS, OMP and OPS: with 31 announcements on a scratch journal the
seeded journal's Announcements page read "No items found." and the site's
list was empty; a scratch journal removed under Administration › Hosted
Journals ("Are you sure you want to permanently delete {name} and all of its
contents?") took its two announcements, their settings, its type and its
image file with it (checked in the database and the public files) and its
pages answered 404 after, the other scratch journal's announcement
untouched.
Live-probed 2026-12-25 (Purpose; Rule 1; Side effects, a journal's
deletion): written in the side panel and read on the Announcements page, its
own page and the home page; another context's page and types tab listed
none of it, and its number under the other context's address opened the
Announcements page; a context removed under Hosted Journals took its
announcements, type and pictures with it, and another's stayed.

<a id="fn-b"></a>
**b — who reaches which screen.** `ManagementHandler::authorize()` adds
`ContextAccessPolicy` for every op and `CanAccessSettingsPolicy` for the
`settings` op *except* when the requested args are `['announcements']`
(comment in the code: "moved out of settings without changing its URL").
Each app's `SettingsHandler` gives the `settings` op to `ROLE_ID_MANAGER`;
OJS's gives it to `ROLE_ID_SITE_ADMIN` too, OMP's and OPS's give that role
`access` alone. The side menu adds the "Announcements" entry for either
role (note c), so on a press or server an administrator with no
manager-level group is offered a page that refuses them. The Website
settings also need a manager-level group with `permitSettings`, or the
administrator's own group (`registry/userGroups.xml`: the
manager, editor and productionEditor groups carry `permitSettings="true"` on
OJS and OMP; OPS installs the manager group alone), while
`management/settings/announcements` needs only the manager role level.
`settings.roles.permitSettings` "Permit changes to Settings" is the Roles
form's box. Sub-editors, assistants, authors, reviewers and readers have no
`settings` op: the shared `Handler` refusal, the access-denied page.
`UserGroupGridRow::initialize()` adds "Edit" and "Remove" to every row of
the Roles grid, the manager's included. Code read 2026-12-25, lib/pkp f8d3de8bd3.
Live-probed 2026-09-17 (Actors rows 1–3; Rule 3; Settings bullet 5), OJS,
OMP and OPS, on a scratch journal with one throwaway account per permission
level: the manager, and on OJS and OMP the editor and production editor,
reach `management/settings/website` with the Setup side tab "Announcements";
the section editor, assistant (editorial board member on OPS), author,
reviewer and reader get the access-denied page at both
`management/settings/website` and `management/settings/announcements` (`user
/authorizationDenied?message=user.authorization.roleBasedAccessDenied`, "The
current role does not have access to this operation.", inside the public
site's frame) and their side menu has no "Announcements"; the manager gets
the same page at `index/admin/settings`. The Roles grid's "Permission level"
column reads "Journal Manager" / "Press Manager" / "Manager"; with "Permit changes to Settings" unticked on
the editor role (OJS, OMP) the editor's side menu lost "Settings", kept
"Announcements" and the page opened; re-ticked after.
Live-probed 2026-12-25 (Actors rows 1–3): notes td1 and td2; the Section
Editor, Assistant, Author, Reviewer and Reader refused at both addresses and at
the Site Settings, the Reader with no side menu at all.

<a id="fn-c"></a>
**c — the Announcements page and its list.**
`PKPTemplateManager::setupBackendPage()` adds `$menu['announcements']`
(label `announcement.announcements`, icon `Announcements`, url
`management/settings/announcements`) for users whose roles intersect
`[ROLE_ID_MANAGER, ROLE_ID_SITE_ADMIN]` and only when the context's
`enableAnnouncements` is set; it is added before `dois`, `institutions` and
the `settings` block. `ManagementHandler::announcements()` builds a
`PKPAnnouncementsListPanel` (id `announcements`, title
`manager.setup.announcements`, `count` 30, `getParams.contextIds`) with a
`PKPAnnouncementForm` and renders `templates/management/announcements.tpl`:
heading `manager.setup.announcements`, tabs `announcements`
(`manager.setup.announcements`) and `announcementTypes`
(`manager.announcementTypes`, the grid loaded by `load_url_in_div`). The
op checks nothing about `enableAnnouncements`. The panel:
`AnnouncementsListPanel.vue` with `Search`, `addAnnouncementLabel`
(`grid.action.addAnnouncement` "Add Announcement"), row buttons
`common.view` (an `<a>` to `item.url`, the public `announcement/view/{id}`),
`common.edit`, `common.delete`; `Pagination` when `lastPage > 1`;
`ListPanel` prints `common.noItemsFound` "No items found." for an empty
list; `formSuccess` re-fetches the list after a POST and replaces the item
after a PUT. Code read 2026-12-25, lib/pkp f8d3de8bd3, ui-library
0f33b2fc.
Live-probed 2026-09-17 (Rules 2–7; Actors row 2; A8), OJS, OMP and OPS, on a
scratch journal: the side menu entry "Announcements" with its icon appears
the moment the settings tab's "Save" succeeds (between "DOIs" and
"Settings"; above "DOIs" after a reload) and goes the moment the box is
unticked and saved; with the box unticked
`management/settings/announcements` still opens with "Add Announcement",
lists, and accepts a new announcement, and "View" on a row answers the bare
"404 Not Found"; 30 rows fill a page and 31 add "Previous 1 2 Next"; "View" is a plain link opening the
public page in the same window, the expired one landing on the Announcements
page.
Live-probed 2026-12-25 (Rules 2–5; Actors row 2; A8): the same, the entry
there about half a second after "Save"; page controls on page 1 alone (note
f-a27).

<a id="fn-d"></a>
**d — the site's tab.** `AdminHandler::settings()` builds the same
`PKPAnnouncementSettingsForm` on the site (`PUT site`), a
`PKPAnnouncementForm` on `index/api/v1/announcements` with the site's
`getSupportedLocaleNames()` as its locales, and
`getAnnouncementsListPanel()` over `withContextIds([SITE_CONTEXT_ID])`;
`templates/admin/settings.tpl` mounts them as the tab `announcements`
(`announcement.announcements`) with the side tabs `announcement-settings`
(`admin.settings` "Settings"), `announcement-items`
(`announcement.announcements`) and `announcement-types`
(`manager.announcementTypes`), the last two behind
`v-if="announcementsEnabled"` (a page-load state,
`(bool) $site->getData('enableAnnouncements')`, not updated by the form's
save) with the else text `manager.announcements.notEnabled` "You must
<a href="#announcements/announcement-settings">enable announcements</a>.".
The tab is shown while `siteSettingsAvailability()['announcements']`, that
is `app()->get('context')->getCount() !== 1`. `AnnouncementHandler::index()`
and `PKPIndexHandler::_setupAnnouncements()` read the site's
`enableAnnouncements`, `announcementsIntroduction` and
`numAnnouncementsHomepage` when the request has no context. Site
announcements never notify: `PKPAnnouncementController::add()` calls
`notifyUsers()` only `if ($context)` (the code's own comment: "There is no
way to determine users who have subscribed to site-level announcements").
Code read 2026-12-25, lib/pkp f8d3de8bd3.
Live-probed 2026-09-17 (Rule 16; Actors row 3; Settings bullet 4; A4), OJS,
OMP and OPS, as the Site Administrator with scratch journals present:
Administration › Site Settings › Announcements shows the side tabs
"Settings", "Announcements" and "Announcement Types"; the last two read "You
must enable announcements." with "enable announcements" linking to the
"Settings" side tab; a tick left unsaved changes nothing; after "Save" they
show the list panel and the types table without a reload; "Add Announcement"
› "Site news" › "Save" added the row, "Edit", "Search" and "Delete" worked,
and "Site type" was added, edited (the stale row of A13) and removed; with
an introduction and "Display on Homepage" 2, `index/announcement` printed
the introduction and both summaries, the site's home page carried the block
above the journals list with "Skip to announcements", and
`index/announcement/view/{id}` opened; the site's header carried "Register"
and "Login" alone; the scratch journal's pages showed none of it; a site
announcement added with the email box ticked mailed nobody; the site was
restored to off after (`index/announcement` 404 again).
Live-probed 2026-11-09 (Rule 16, a site with one journal), OJS, OMP and
OPS `stable-3_5_0`, two runs each on PKP's default dataset,
whose only context is `publicknowledge`, as `admin`: Administration ›
Site Settings showed the tabs "Site Setup", "Languages", "Bulk Emails",
"Statistics" and "ORCID" and no "Announcements"; the suites' install holds scratch journals beside
`publicknowledge`, so it shows the tab (seed-facts).
Live-probed 2026-12-25 (Rule 16; Actors row 3; Settings bullet 4), on a
copy of each app's install: the same, but for the way to
`index/announcement`. No link on the site's home page leads there: "Skip to
announcements" moved to the block, and the block's titles and "Read More"
opened `index/announcement/view/{id}`, whose breadcrumb's "Announcements" is
the link to it. With one journal the Site Settings showed "Site Setup" alone,
with "Languages", "Bulk Emails", "Statistics" and "ORCID", and
`index/announcement` answered 404. The count of notification rows was the same
before a site announcement was added, after it and after the jobs ran.

<a id="fn-e"></a>
**e — the public pages and the switch.** `AnnouncementHandler::index()` and
`view()` throw `NotFoundHttpException` unless the context's (or, with no
context, the site's) `enableAnnouncements` is true; the app renders that
as the bare "404 Not Found" page other specs record. `view()` also
redirects to `announcement` (the list) when the id is unknown, belongs to
another context or has a `dateExpire` before now. The header item is the
default primary menu's `NMI_TYPE_ANNOUNCEMENTS` item
(`registry/navigationMenus.xml`, title `manager.announcements`
"Announcements", after Current and Archives on OJS, after Catalog on OMP,
first on OPS, before Archives), which
`PKPNavigationMenuService::getDisplayStatus()` shows only while
`enableAnnouncements` is set on the context, or on the site for a
site-level menu; its url is `announcement`. The menu's window
(`#navigationMenuForm`, `NavigationMenuFormHandler.js`) shows
`manager.navigationMenus.announcements.conditionalWarning` from the item's
crossed-out eye.
`frontend/pages/announcements.tpl` includes `editLink.tpl` (`if
in_array(ROLE_ID_MANAGER, $userRoles)`: the text `common.edit` "Edit" plus
the screen-reader `help.goToEditPage`, linking to
`management/settings/announcements#announcements`; an administrator without
a manager-level role in the journal has no `ROLE_ID_MANAGER` there).
Code read 2026-12-25, lib/pkp f8d3de8bd3.
Live-probed 2026-09-17 (Actors rows 4–5; Rules 2, 9, 10, 12), OJS, OMP and
OPS, on scratch journals: with the box unticked, signed out, `/announcement`
and `/announcement/view/{id}` answer HTTP 404 with the bare "404 Not Found"
page (no header, an empty browser title) and the home page's menu reads
"Current | Archives | About" / "Catalog | About" / "Archives | About";
ticked, the item "Announcements" sits third / second / first and lands on
the list; the "Edit" link under the heading (`a.cmp_edit_link`, its screen-
reader span "Edit Announcements" on OJS and OPS, "Open a new page to edit
this information" on OMP) shows for `admin`, the manager and, on OJS and
OMP, the editor, and lands on
`management/settings/announcements#announcements`; it is absent for the
section editor, assistant, reviewer, author and reader, and the
announcement's page and the home page carry none. An expired announcement's
id, an unknown id (999999) and another journal's id all answer 200 with the
Announcements page and no message.
Live-probed 2026-12-25 (Actors rows 4, 5; Rules 2, 9, 10, 12): the same.
On a journal with "Users must be registered and log in to view the journal
site." ticked, and on one the administrator had not enabled, the
Announcements page, an announcement's page and the home page each sent a
signed-out visitor to Login and opened for a signed-in Reader.

<a id="fn-f"></a>
**f — who is told, and how.** `PKPAnnouncementController::add()` →
`notifyUsers()`: recipients are
`NotificationSubscriptionSettingsDAO::getSubscribedUserIds()` over the
context, i.e. every user with an active `user_user_groups` row in a group
of that context (start date passed, end date not reached; the site
administrator's site-level group has `context_id` null and does not count)
minus those with `blocked_notification` for
`NOTIFICATION_TYPE_NEW_ANNOUNCEMENT` in any context, the site's included
(the query does not compare the blocked row's `context_id`; pkp/pkp-lib#12769,
open); with `sendEmail` true the subset
without `blocked_emailed_notification` gets the email too. Jobs
`PKP\jobs\notifications\NewAnnouncementNotifyUsers` are batched
(`Bus::batch`), chunked by `Notification::NOTIFICATION_CHUNK_SIZE_LIMIT`
and `Mailer::BULK_EMAIL_SIZE_LIMIT`; on the fleets nothing runs until a
test drains the queue (seed-facts, `job_runner = Off`). Each job creates a
`NOTIFICATION_LEVEL_NORMAL` notification per recipient
(`AnnouncementNotificationManager::notify()`, contents the title) and,
when a sender was passed, sends `PKP\mail\mailables\AnnouncementNotify`
(template key `ANNOUNCEMENT`, name `mailable.announcementNotify.name` "New
Announcement", group Other) with `sender($poster)` (the `Sender` trait sets
From to the poster's email and full name), the recipient's locale forced to
`Locale::getPrimaryLocale()`, subject `emails.announcement.subject`
"{$announcementTitle}", body `emails.announcement.body` (the title in
`<b>`, `{$announcementSummary}` = the short description, "Visit our website
to read the <a href="{$announcementUrl}">full announcement</a>."), plus
`allowUnsubscribe($notification)` and the `Unsubscribe` footer. `edit()`
never calls `notifyUsers()`; the form still carries the `sendEmail`
`FieldOptions` (group label `common.sendEmail` "Send Email", box
`notification.sendNotificationConfirmation`). The Notifications tab's row
key is `notification.type.newAnnouncement` ("A new announcement has been
created." on OJS and OPS by their own locale files, "New announcement." on
OMP); U05 Rule 6 records "no task" for it. Code read 2026-12-25, lib/pkp f8d3de8bd3.
Live-probed 2026-09-17 (Actors row 6; Side effects; Settings bullet 8; A8,
A9), OJS, OMP and OPS, on a scratch journal with a throwaway manager,
section editor, author and reader plus two visitors registered by hand:
after "Call for papers" (short description "Deadline 1 June.") was added
with the email box ticked and `php lib/pkp/tools/jobs.php run` drained the
queue, the mail catcher held one mail each for the manager who posted it,
the reader, the registrant with the consent box ticked and `admin` (enrolled
as a manager by the seed), none for `reader.rosa` (no role in the journal),
none for the author whose "Enable these types of notifications." was
unticked, the section editor whose "Do not send me an email…" was ticked or
the registrant whose consent box was unticked; subject "Call for papers",
From "Mira Manager <…@mail.test>", body the title in bold, the short
description, "Visit our website to read the full announcement." linking
`announcement/view/{id}`, then "Unsubscribe from emails sent by {journal}.";
the ticked add queued two jobs, an unticked add one and an edit with the box
ticked none, every mailbox unchanged after the edit; no toast anywhere and
the manager's and author's Tasks panel "No Items" after the drain; a reader
has no editorial page to read. The Notifications row reads "New
announcement." on OMP; its boxes default ticked / unticked; a registration
with the consent box unticked ticks the email box; unticking "Enable…" grays
the email box out. The Site Administrator with no role in the journal has no
screen: every scratch journal enrols `admin` as a manager and a journal
manager cannot remove that role. Settings › Workflow › Emails lists "New
Announcement" with the subject `{$announcementTitle}` and the body above, no
footer in the template.
Live-probed 2026-10-23 (Side effects, the server's error log; A12, A20),
OJS, OMP and OPS `main` and OJS `stable-3_5_0`, two runs each, the log
read from a mark before each request: the screen's "Add Announcement"
and the public announcement page, signed out and as the manager, logged
nothing; every delete and an add by program without `sendEmail` logged
one PHP warning each (notes f-a12, f-a20).
Live-probed 2026-11-09 (Side effects, a deletion before the jobs run),
OJS, OMP and OPS `main`, two runs each, on a scratch journal: "Add
Announcement" with the email box ticked queued one job for it (every
recipient emailed), "Delete" › "Yes" removed it, and the drain then
logged its `PKP\jobs\notifications\NewAnnouncementNotifyUsers` as
"Failed" (exception `invalid.job.payload`), leaving no job queued and no
mail for the Reader; `admin`'s Administration › "View Failed Jobs" (the
page headed "Failed Jobs") listed the job, its row reading "ID", "Job"
`PKP\jobs\notifications\NewAnnouncementNotifyUsers`, "Queue" `queue`,
"Connection" `database`, "Failed At" and the row actions, nothing naming
the announcement; every other failed announcement job's row read the
same but for "ID" and "Failed At". Drains after the other kept checks'
deletions failed such jobs the same way. That probe's drain was the
probe kit's, which runs the worker again after six-second pauses until
nothing is left, so it covered the job's three tries.
Code read 2026-11-12 (Side effects, a deletion before the jobs run):
`notifyUsers()` queues one `NewAnnouncementNotifyUsers` per chunk of the
users notified alone and one per chunk of those emailed too, in one
`Bus::batch` (no `allowFailures`); `NewAnnouncementNotifyUsers::handle()`
throws `JobException::INVALID_PAYLOAD` when the announcement is gone and
does not check the batch's cancelled state, so each job fails on its
own; `PKP\jobs\BaseJob` (`lib/pkp/jobs/BaseJob.php`) sets `$tries` 3
and `$backoff` 5, so a failed try releases the job back to the queue
until the third, which writes its `failed_jobs` row.
Test runs 2026-11-12 (Side effects; scenario 4), OJS, OMP and OPS
`main`, scenario 4's "Cancelled meeting" (two jobs: the Section Editor
notified alone, the users emailed): after one
`php lib/pkp/tools/jobs.php run` both jobs were back in `jobs` with
`attempts` 1 (2 on OMP, where another test's drain had tried them
first) and `available_at` five seconds later, none in `failed_jobs`,
and "View Failed Jobs" listed no row for them; once the worker had been
run again past each pause, the page listed the announcement's failed
jobs, on OJS and OPS two rows, both "Job"
`PKP\jobs\notifications\NewAnnouncementNotifyUsers`, their "Failed At"
the same second on OPS and at most one second apart on OJS, neither
naming the announcement (the OMP run did not count its rows).
Live-probed 2026-12-25 (Actors row 6; Side effects; Settings bullet 8): one
mail and one notification each for every role of the context, a person with
two roles included once; none for a person whose role had ended, a disabled
account or a member of another journal only. With `admin`'s roles in a scratch
journal removed in the database, the next announcement notified and mailed
everyone else and not `admin`. An announcement deleted before its jobs ran:
its two jobs were back in the queue after the first and the second try, due
five seconds later, with "Failed Jobs" reading "No Items", and after the third
the page listed two rows. After four page loads with the job runner off the
job was still queued. The links of the email: note f-a29.

<a id="fn-g"></a>
**g — the feed (OJS).** `plugins/generic/announcementFeed/` (OJS only;
OMP and OPS ship `webFeed` but no announcement feed):
`AnnouncementFeedPlugin` (`settings.xml`: `enabled` true) registers, when
enabled, `AnnouncementFeedBlockPlugin` (`getHideManagement()` true, so it
is offered only as a sidebar block, display name
`plugins.generic.announcementfeed.displayName` "Announcement Feed Plugin")
and `AnnouncementFeedGatewayPlugin` (`gateway/plugin/AnnouncementFeedGatewayPlugin/{atom|rss|rss2}`),
and adds `<link rel="alternate">` headers per `displayPage`.
`AnnouncementFeedGatewayPlugin::fetch()` returns false with no context,
with `enableAnnouncements` off or with an unknown type, and
`GatewayHandler::plugin()` then redirects to the journal's `index`; the
404 is the disabled plugin's alone. Otherwise
`Announcement::withContextIds([$journal])->withActiveByDate()`, no
`orderBy`, `limit($recentItems)` when the setting is above zero, rendered
by `atom.tpl` / `rss.tpl` / `rss2.tpl` (feed title "{journal}:
Announcements"; entry title `getLocalizedData('fullTitle')`, summary the
`description`). The block (`templates/block.tpl`: heading
`announcement.announcements`, three image links with alt
`plugins.generic.announcementfeed.{atom,rss2,rss1}.altText`) renders when
`displayPage == 'all'`, or `'homepage'` on the index and announcement
pages, or `$displayPage == $requestedPage`; with no setting saved
`$displayPage` is null, which PHP 8 equates to the empty requested page of
the home page and to nothing else. `AnnouncementFeedSettingsForm`:
`displayPage` radios (`plugins.generic.announcementfeed.settings.{all,homepage,announcement}`),
`recentItems` (`readInputData()` empties the box when the value cast to a
whole number, `(int)`, is zero or less, so "2.5" and "3 calls" stay). Code read 2026-12-25, ojs f773b2bdae
(`AnnouncementFeedGatewayPlugin.php`, `fetch()`): with no `orderBy` the
database hands the rows back in the order they sit in storage, usually
the order added, which an edit or a concurrent write can change; hence
Rule 18's "no fixed order". No feed has been seen out of that order.
Live-probed 2026-09-17 (Actors row 7; Fields, the feed window; Rules 2, 8,
13, 18; Settings bullets 9–10; A5, A7, A15, A16), OJS, with OMP and OPS as
the control: a scratch journal created with no plugin key lists
"Announcement Feed Plugin" unticked under Generic Plugins with no "Settings"
action, its three feed addresses answer "404 Not Found" and the Sidebar list
offers no feed block (the plugin's `settings.xml` is never installed: no
`getContextSpecificPluginSettingsFile()` override, no `plugin_settings` row
on `publicknowledge` either); ticked by hand ("The plugin "Announcement Feed
Plugin" has been enabled.") the row gains "Settings", the feeds answer and
the block appears; disabled again ("Disable — Are you sure you want to
disable this plugin?"), the 404 returns. On a journal seeded with the plugin
on and the block placed (`plugins` + `sidebar`, scenarios.md) the box
"Announcements" carries "Atom logo", "RSS2 logo", "RSS1 logo" linking
`gateway/plugin/AnnouncementFeedGatewayPlugin/{atom,rss2,rss}` (content
types `application/atom+xml`, `application/rss+xml`, `application/rdf+xml`);
each feed is titled "{journal}: Announcements" and listed the unexpired
announcements oldest first on that run, with the title, `announcement/view/{id}` and the
"Announcement" text; the typed announcement's entry title is the plain
title; the expired one is in none. Atom's `<updated>` and `<published>` read
"%2026-%09-%17UTC%UTC%259" and RSS 1.0's `<dc:date>` "%2026-%09-%17"; RSS
2.0's "Thu, 17 Sep 2026 10:28:01 +0000" is right. The window: "OK" (a
button) and "Cancel" (a link, discarding a chosen button and a typed
number); "abc", "0" and "-3" reopen empty, "2.5" reopens as "2.5"; "Limit
feed to 2" kept the two oldest of four and RSS 2.0's channel `pubDate` the
older's; cleared, all four came back. The box per choice as Rule 18; with
none saved the `<link rel="alternate">` discovery headers were on every
page, `/about` included, while the box was on the home page alone; with a
choice saved they followed the box. With announcements off and the plugin
on, a feed address answered 200 with the journal's home page after a
redirect; an unknown feed type the same. OMP and OPS: no "Announcement Feed
Plugin" row, no block in the Sidebar list, the feed addresses 404, only the
Web Feed plugin's discovery headers.
Live-probed 2026-11-09 (Rule 18, an empty "Announcement"), OJS `main`,
two runs: "Typed notice" and "Quiet notice", seeded with a short
description and no full text, were Atom entries with their title, date
and link and no `summary`; the entries with a full text carried it.
Live-probed 2026-12-25 (Actors row 7; Fields, the feed window; Rule 18;
Settings bullets 9, 10), OJS, two runs, with OMP and OPS as the control: "abc", "0"
and "-3" reopened empty; "2.5", "3 calls" and "1e1" stayed, and the feeds
carried two entries for "2.5" and three for "3 calls". "Close" raised the
page's own question, another address the browser's, "Cancel" none; "OK" showed
no notice. With "Users must be registered and log in to view the journal
site." ticked, the three addresses sent a signed-out visitor to Login and gave
a signed-in Reader the feed. In Chromium "Atom logo" and "RSS2 logo" opened the
feed as a page and "RSS1 logo" downloaded a file, `rss.rdf`; no other browser
was tried. The plugin disabled with its block still ticked: "Save" on
Appearance › Setup was refused with "The AnnouncementFeedBlockPlugin block can
not be found. Please make sure the plugin is installed and enabled.". The box
and the links per choice: note td10.

<a id="fn-h"></a>
**h — the panel's form.** `PKPAnnouncementForm`: `FieldText` `title`
(`common.title`, size large, multilingual), `FieldRichTextarea`
`descriptionShort` (`manager.announcements.form.descriptionShort` "Short
Description", description `…descriptionShortInstructions`, toolbar `bold
italic superscript subscript | link | blockquote bullist numlist | image |
code`, multilingual), `FieldRichTextarea` `description`
(`manager.announcements.form.description` "Announcement",
`…descriptionInstructions`, the same toolbar, size large, multilingual),
`FieldUploadImage` `image` (`manager.image` "Image"), `FieldText`
`dateExpire` (`manager.announcements.form.dateExpire` "Expiry Date",
`…dateExpireInstructions`, size small), `FieldOptions` `typeId` (radio,
label `manager.announcementTypes.typeName` "Announcement Type", only when
`AnnouncementTypeDAO::getByContextId()` returns a type), `FieldOptions`
`sendEmail`. Locales: `ManagementHandler::getSupportedFormLocales()` on a
journal, the site's supported locales on the site. Required props
(`schemas/announcement.json`): `assocType` and `title`;
`Repository::validate()` runs `ValidatorFactory::required()` with the
multilingual set, so the primary-locale title is what "This field is
required." / `form.requirePrimaryLocale` guard, as on the Highlights
panel. Errors: `form.errorOne` / `form.errorMany`, the `form.errorA11y`
"Go to {$fieldLabel}: {$errorMessage}" buttons; the submit button is
`common.save`. `FormErrors.vue` puts the "Go to" buttons in a
`ul.-screenReader`, clipped on screen, and "Jump to next error"
(`form.errorGoTo`) beside the message. Code read 2026-12-25, lib/pkp f8d3de8bd3,
ui-library 0f33b2fc.
Live-probed 2026-09-17 (Fields, the panel; Rule 14; Settings bullet 6), OJS,
OMP and OPS: "Save" on the empty panel reads "Please correct one error."
with "Go to Title: This field is required." and "Jump to next error", "This
field is required." under "Title" and "Save" disabled; with a malformed
"Expiry Date" too, "Please correct 2 errors." with one "Go to …" button per
fault; the toolbar of "Short Description" and "Announcement" reads Bold,
Italic, Superscript, Subscript, Insert/edit link, Blockquote, Bullet list,
Numbered list, Insert/edit image, Source code; on a journal with French
under "Forms" (the `supportedFormLocales` passthrough) the panel shows
"French" and "English" at its top, the French boxes "Title in French",
"Short Description in French" and "Announcement in French" hidden until
"French" is pressed, a French-only title refused with "This field is
required." and a primary title emptied on an edit with "You must complete
this field in English."; the site's window offers "French" and "English",
the site's two languages.
Live-probed 2026-09-28 (Fields "Short Description", "Announcement"), OJS,
OMP and OPS, two runs each, as the manager and as `admin` working in a
scratch journal: the same toolbar in both boxes; "Insert/edit image"
opened "Insert/Edit Image" with the tabs "General" and "Upload"; a `.png`,
a `.webp` and an upper-case `.PNG` were inserted and, once saved, showed
on the public list (the short description's) and on the announcement's
page (the full text's); a `.bmp` and a `.jpeg` were refused with "You can
only upload the following types of files: gif, jpg, png, webp.", a text
file named `.png` with "The image you uploaded is not valid." and a PNG
named `.jpg` with the extension-mismatch message, each in a window with
"OK" and nothing inserted (`POST …/api/v1/_uploadPublicFile` 400); the
files were stored lower-cased under `public/site/images/{username}/`, a
name `admin` had already used with a 32-character suffix, and a pasted
picture as `mceclip0.png`; "Edit" read both boxes back with their pictures
after a reload. *Custom pages & blocks* Rule 29, 29b and 29c hold here as
stated there. The site's panel was not driven (switching the site's
announcements on is shared state); it builds the same form.
Live-probed 2026-11-09 (Fields, the panel; Rule 14), OJS, OMP and OPS
`main`, two runs each: every "Save" the server refused (the empty panel,
a malformed "Expiry Date", a French-only title, an emptied primary
title) raised, beside the panel's own messages, the notice "The form was
not saved because 1 error(s) were encountered. Please correct these
errors and try again." at the top right of the screen; a fault the panel
had flagged before ("Save" grayed until the box changes) sends nothing
and raises none. With French under "Forms" each per-language field of
the journal's panel, the site's window and both settings tabs showed
"0/2 languages completed" under its label, "1/2" and "2/2" as its boxes
filled.
Live-probed 2026-12-25 (Fields, the panel; Rule 14; Settings bullet 6): the
same, with these corrections. The second language's boxes stand beside the
first's and show the language's name alone, "French", as their label, "Title
in French" being what a screen reader reads; "{n}/2 languages completed" is
the tooltip of the globe icon in each box and is under the label for a screen
reader only. The settings tab's "Introduction" shows the globe in both its
boxes; its tooltip was not opened. The error count is at the panel's foot (note
td5). "Title" shows no asterisk: `PKPAnnouncementForm` gives it no
`isRequired`, which prints one. French ticked under "UI" alone added nothing
to the panel; the site's panel offered French and English.

<a id="fn-i"></a>
**i — where the texts print.** `frontend/objects/announcement_summary.tpl`:
the image (`imageUrl`, `imageAltText`), the title as a link to
`announcement/view/{id}`, `datePosted` in `$dateFormatShort`,
`descriptionShort` through `strip_unsafe_html`, "Read More"
(`common.readMore`, screen reader `common.readMoreWithTitle` "Read more
about {$title}"). `announcement_full.tpl`: title, date, image,
`description` or, when empty, `descriptionShort`. `frontend/pages/announcement.tpl`
sets the page title to the localized `title`. The email's subject and body
are note f's. Code read 2026-12-25, lib/pkp f8d3de8bd3.
Live-probed 2026-09-17 (Fields "Title", "Short Description"; Rules 9, 10),
OJS, OMP and OPS: the title is the row's name, the summary's heading, the
page's heading and browser title ("{title} | {journal}") and the mail's
subject; the short description prints under the title on the Announcements
page, in the home block's first item and in the email, and on the
announcement's page only when "Announcement" is empty.
Live-probed 2026-12-25 (Fields "Title", "Short Description"; Rules 9, 10):
the same; an announcement with a title alone still has "Read More", and its
page shows the title and the date.

<a id="fn-j"></a>
**j — the image.** `FieldUploadImage` (`acceptedFiles: 'image/*'`,
`maxFilesize` = PHP's `upload_max_filesize`; the Dropzone default
messages print, as *Highlights* note g records) uploads to the
`temporaryFiles` API; on save `Announcement::save()` runs `parent::save()`
(which stores the request's `image` value, the temporary file reference)
and then `handleImageUpload()` → `FileManager::isValidImage()`:
`getimagesize()` must succeed and `FileManager::getImageExtension(mime)`
(`.gif`, `.jpg`, `.png`, `.webp`, `.ico`…) must equal `'.'` plus the
original name's extension lower-cased, with `jpeg` taken for `.jpg`;
otherwise it throws `StoreTemporaryFileException`.
`PKPAnnouncementController::add()` then destroys the just-created row and
answers 400 `api.400.errorUploadingImage` under `image`; `edit()` catches
the same exception and only answers the 400. Since pkp-lib
`c31cbe60f8`, 2026-10-27 (A21's fix), `PKP\announcement\Repository::validate()` runs the same check first, as a
`$validator->after()` rule: `TemporaryFileManager::getFile()` for the
current user, then `isValidImage()`; a failure adds
`api.400.errorUploadingImage` under `image`, so `add()` and `edit()`
answer the 400 before `Announcement::save()` writes anything, and the
exception path stays behind it. A stored image is `public/…/announcements/{id}.{ext}`
(`Announcement::IMAGE_SUBDIRECTORY`), replaced in place by a new upload
(`deleteImage()` then `handleImageUpload()`), removed with its settings row
when the field is emptied, and meant to be deleted by `delete()` (A12).
Code read 2026-12-25, lib/pkp f8d3de8bd3, which carries
pkp/pkp-lib#13512 (`092ec34b0f`, 2026-10-16); that change made the extension
compare case-blind, accepted `.jpeg`, and removed `edit()`'s
`$announcement->delete()` (A2). `announcement_summary.tpl` and
`announcement_full.tpl` escape the picture's address and alternate text
since `eb51e78f65` (pkp/pkp-lib#14099, 2026-12-21).
Live-probed 2026-10-27 (Fields "Image"; Rule 15; A2, A21), OJS, OMP and
OPS `main` and `stable-3_5_0`, two runs each on PKP's default dataset, as
`rvaca` (Journal Manager; `admin` for one refused edit): on an edit `photo.jpeg`,
`PHOTO.PNG` and `IMG_0001.JPG` saved (PUT 200) as `{id}.jpg` / `{id}.png`,
and "Add Announcement" with `photo.jpeg` or `PHOTO.PNG` saved (POST 200);
each picture loaded on the announcement's page and the public
Announcements page; a WebP saved as `{id}.webp` and loaded
(`image/webp`), the earlier `{id}.png` left beside it. A PNG named
`renamed.jpg` and a text file named `notapicture.png` uploaded (200), the
text file listed with "Alternate text", "Remove" and a preview that did
not load, and "Save" answered 400 `{"image":["There was an error
uploading this image."]}` with "Please correct one error." and the page
notice; a refused add stored nothing and was absent from the list after
a reload. A PNG over `{id}.png` overwrote it.
The box's file input carries `accept="image/*"` (`FieldUploadImage`
`acceptedFiles`), which the browser and Dropzone match against the type
the browser reads from the name; `PKPTemporaryFilesController::uploadFile()`
checks no type. `getImageExtension()` knows, among image types, only GIF,
JPEG (`image/jpeg`, `image/pjpeg`), PNG (`image/png`, `image/x-png`),
the icon types (`.ico`) and WebP; BMP and TIFF have no entry, and
`getimagesize()` cannot read an SVG. Live-probed 2026-10-27 (Fields
"Image"; A21), OJS, OMP and OPS `main` and OJS `stable-3_5_0`, one run
each on freshly reset dataset fleets as `rvaca`, identical on all four:
`photo.bmp` (a 24-bit BMP), `photo.svg` and `photo.tif` (an RGB TIFF)
were each let into the box with no refusal words ("photo.bmp REMOVE
FILE", "Save" enabled), the temporary upload answered 200 with
`image/bmp`, `image/svg+xml`, `image/tiff`; "Save" on "Add
Announcement" answered POST 400 with the refusal, messages and notice
above, nothing stored (no row after a reload, no database row, no file);
"Save" on an edit answered PUT 400 the same and left A21's state (before
its fix). Live-probed 2026-11-09 (Fields "Image"), OJS, OMP and OPS
`main`, two runs each on a scratch journal: `photo.ico` was let into the
box, "Save" answered POST 200 and stored `{id}.ico`, and the
announcement's page loaded the picture (200
`image/vnd.microsoft.icon`); a 3 MiB `big.png` was refused in the box
("big.png REMOVE FILE File is too big (3MiB). Max filesize: 2MiB.",
"Please correct one error. Go to Image: File is too big (3MiB). Max
filesize: 2MiB.", "Save" and "Upload File" grayed, no upload sent) and
"REMOVE FILE" brought "Save" back; about three seconds after that file
was dropped, once per full run on each app, the browser asked for
`…/management/settings/[object%20Event]` (404), the request of
*Categories* A17.
Live-probed 2026-09-17 (Fields "Image"; Rules 7, 15; A2, A12), before
pkp/pkp-lib#13512, OJS, OMP and
OPS: a `.txt` is listed in the box as "notes.txt REMOVE FILE" with "You
can't upload files of this type.", "Save" and "Upload File" disabled, and
"REMOVE FILE" clears it and re-enables both; `photo.gif`, `photo.jpg` and
`photo.png` save as `{id}.gif` / `.jpg` / `.png` under
`public/journals|presses|contexts/{contextId}/announcements/`; `photo.jpeg`
and `PHOTO.PNG` preview, then "Save" answers "There was an error uploading
this image." (an add adds nothing; an edit's row is gone after a reload and
its page lands on the Announcements page, the file left on disk); the saved
image prints on the page and in the summaries with its "Alternate text" (its
address is the file's absolute disk path on the test installs and never
loads, seed-facts, so a test asserts the `alt` and the file); "Remove" then
"Save" deletes the file and the pages are text-only; a GIF replacing a PNG
left both files, a PNG replacing the GIF overwrote `{id}.png`; "Delete
Announcement" › "Yes" left `{id}.gif` in the folder.
"Restore Original" is `FieldUploadImage`'s restore button, rendered only
while the field's value differs from the saved one
(`v-if="initialValue && !isInitialValue"`). Suite runs 2026-09-17 (Fields
"Image"; scenario 2), OJS, OMP and OPS: "Edit Announcement" on an
announcement with a saved picture opened with the preview ("Preview of the
currently selected image."), "Alternate text" holding the saved text,
"Remove", "Drop files here to upload" and "Upload File" and no "Restore
Original"; after "Remove" the preview was gone and "Restore Original"
showed; pressed, the preview and the alternate text were back; "Remove"
then "Save" left the pages text-only and the file deleted.
Live-probed 2026-12-25 (Fields "Image"; Rule 15; Side effects): .png, .PNG,
.gif, .jpeg, .JPG, .webp and .ico were kept; .bmp, .svg, .tif, a PNG named
.jpg and a text file named .png were let into the box and refused on "Save",
with nothing stored and, on an edit, text, picture and file as they were; a
.txt, a .pdf and a 3 MiB picture were refused in the box. While a picture was
in the box the drop area and "Upload File" were not shown, and a picture chosen
after "Remove" had an empty "Alternate text". Read at the picture's own
address: a PNG over a PNG changed the file, a GIF and then a WebP left the PNG
open, "Remove" then "Save" gave 404, and a deleted announcement's address
still opened. For a site announcement "Remove" then "Save" left the file (note
f-a12).

<a id="fn-k"></a>
**k — the expiry date.** The schema rule is `date_format:Y-m-d` with the
message `stats.dateRange.invalidDate`; the column `date_expire` is a
datetime, so "2026-09-17" is stored as midnight. `Announcement::scopeWithActiveByDate()`
keeps `date_expire > now() OR date_expire IS NULL` and
`AnnouncementHandler::view()` allows `now() <= dateExpire`: an announcement
is gone from the first second of its expiry date. No rule refuses a past
date. `AnnouncementsListPanel.vue::openEditModal()` prints `dateExpire`
through `formatShortDate()` (`dateUtils.js`), which reads
`pkp.context.dateFormatShort`, the context's localized short date format
(`PKPTemplateManager`: `$currentContext->getLocalizedDateFormatShort()`),
`Y-m-d` on a fresh install (`config.TEMPLATE.inc.php`
`date_format_short`); with another format under Settings › Website ›
Setup › Date & Time › "Date (Short)" the printed value fails
`date_format:Y-m-d` on save (A3). Code read 2026-12-25, lib/pkp f8d3de8bd3,
ui-library 0f33b2fc.
Live-probed 2026-09-17 (Fields "Expiry Date"; Rule 8; Settings bullet 7;
A3), OJS, OMP and OPS: "17/09/2026", "2026-9-7", "2026-13-01" and "tomorrow"
each refused with the date message; an announcement expiring today is absent
from the public list and the home block and its "View" lands on the
Announcements page, one expiring tomorrow is listed and its page opens; a
past date saves, is never public, and its mail still goes out; both expired
ones stay in the manager's list and clearing the date brings one back. With
"Date (Short)" set to `d-m-Y` every posted date prints "17-09-2026", "Edit
Announcement" prints "17-10-2026" and "Save" unchanged is refused with "The
date format is not valid. Enter each date in the format YYYY-MM-DD.";
retyped as YYYY-MM-DD it saves; at the default the printed "2026-09-16"
saves unchanged; restored to `Y-m-d` after.
Live-probed 2026-12-25 (Fields "Expiry Date"; Rule 8; Settings bullet 7;
A3): announcements dated in the past, yesterday, today, tomorrow and later,
read before midnight on the install's clock: the first three were off the
public pages and, on OJS, the feeds, the last two on them. The change at
midnight itself was not waited for.

<a id="fn-l"></a>
**l — types.** `AnnouncementTypeGridHandler` (roles manager and site
admin; `ContextAccessPolicy` or `PKPSiteAccessPolicy`): title
`manager.announcementTypes`, empty text `manager.announcementTypes.noneCreated`,
column `common.name`, action `addAnnouncementType` (`grid.action.addAnnouncementType`
"Add Announcement Type", an `AjaxModal` of that title) showing
`AnnouncementTypeForm` (`announcementTypeForm.tpl`: one multilingual
`name`, `maxlength` 255, `FormValidatorLocale` required with
`manager.announcementTypes.form.typeNameRequired`, buttons `common.save`
and the form's cancel); on success a trivial notification
`notification.addedAnnouncementType` / `…editedAnnouncementType`. Row
actions: `edit` (`AjaxModal` titled `grid.action.edit` "Edit") and
`remove` (`RemoteActionConfirmationModal` with `common.confirmDelete` and
the title `common.remove` "Remove"; buttons `common.ok` "OK" and
`common.cancel`), then `notification.removedAnnouncementType`.
`AnnouncementTypeDAO::deleteById()` runs
`Announcement::withTypeIds([$typeId])->delete()` before deleting the type
(A1; the unused warning is `manager.announcementTypes.confirmDelete`).
The `typeId` radio has no empty option; `edit()` sets `typeId` to null only
when the request omits it, which the panel never does once a value is set
(A6). No template prints the type: `announcement_summary.tpl`,
`announcement_full.tpl`, `announcements_list.tpl` and the mail use
`title`; `AnnouncementHandler::view()` assigns `announcementTitle` from
`fullTitle` but no template reads it; the OJS feed templates read
`fullTitle`, whose accessor concatenates the type's whole multilingual
`name` array with `': '` (an "Array to string conversion") (A5, note g's
question). Code read 2026-12-25, lib/pkp f8d3de8bd3.
Live-probed 2026-09-17 (Fields, the type windows; Rule 13; Side effects; A1,
A5, A6, A13), OJS, OMP and OPS: the empty table reads "No announcement types
have been created."; "Add Announcement Type" is a window with "Name" (the
French box under the English one on a two-language journal), "Save" and
"Cancel" (a link); an empty or French-only name is refused with "This field
is required." and nothing is sent; "Workshop" saved shows "Announcement type
added." at the top right; the row's arrow reveals "Edit" and "Remove";
"Workshop 2" saved shows "Announcement type edited." but the row reads
"Workshop" three seconds later and "Workshop 2" after a reload (the grid's
`announcement-type-grid/fetch-row?rowId={id}` answered 500 after every edit,
on the journal's tab and the site's); "Remove" asks the dialog's sentence
with "OK" and "Cancel"; "OK" shows "Announcement type removed." and the two
announcements of that type are gone from the public page, the home block and
their own pages, and from the list after a reload (four rows still shown
before one); the untyped announcement survived every removal; "Conference"
and "Event" printed nowhere public and not in the list rows; with types
present the panel offers them as round buttons, with none it has no
"Announcement Type" field; a saved type offers no way back to none (the PUT
carries the new `typeId`); a window left with an unsaved name blocks the
page's tabs and leaving by address drops it with no dialog.
Live-probed 2026-11-09 (Fields, the type windows; Rule 13), OJS, OMP and
OPS `main`, two runs each, the journal's windows and the site's: on a
two-language journal the "Add Announcement Type" window hid the French
box (`name[fr_CA]`) until the English one had focus, then read "Name*
(French) Required fields are marked with an asterisk: *"; the row's
"Edit" opened a window headed "Edit" (`grid.action.edit`) with the name
filled in, and after its "Save" `announcement-type-grid/fetch-row`
answered 500 (A13).
Live-probed 2026-12-25 (Fields, the type windows; Rule 13; Side effects;
A1, A5, A6, A13), the journal's tab and the site's: the same, with these
corrections. The second language's box shows "French" in gray inside it and is
read as "(French)". Untouched, the window closed by "Cancel", its close
control, Escape or a click outside without a question; with a name typed and
the box left, all but "Cancel" asked. Another address raised the browser's
question once the box had been left and none while the caret was in it (on OPS
that last one in one run). After the first type was added the panel had no
"Announcement Type" until a reload.

<a id="fn-m"></a>
**m — the settings tab.** `PKPAnnouncementSettingsForm` (`PUT contexts/{id}`
on a journal, `PUT site` on the site): `FieldOptions` `enableAnnouncements`
(label `manager.setup.announcements`, description
`manager.setup.enableAnnouncements.description`, one box
`manager.setup.enableAnnouncements.enable`), `FieldRichTextarea`
`announcementsIntroduction` (`manager.setup.announcementsIntroduction`,
tooltip `….description`, multilingual, `showWhen: enableAnnouncements`),
`FieldText` `numAnnouncementsHomepage` (`manager.setup.numAnnouncementsHomepage`,
description `….description`, size small, `showWhen`). The labels come from
each app's `locale/en/manager.po`, which is why the press differs (OMP1)
and the description names "journal", nothing, or "server". Schema:
`enableAnnouncements` boolean nullable, no default (so unset on a fresh
context and on the site: seed-facts "Announcements are off on a scratch
context and on the site"); `numAnnouncementsHomepage` integer, `nullable`,
`min:0` (`validator.integer`, `validator.min.numeric`). `website.tpl`
mounts the form as the Setup side tab `announcements`
(`manager.setup.announcements`), before "Highlights". Code read 2026-12-25, lib/pkp f8d3de8bd3.
Live-probed 2026-09-17 (Fields, the settings tab; Rules 2–3; Settings
bullets 1–3; OMP1), OJS, OMP and OPS, on a scratch journal: before the tick
the tab shows the "Announcements" group alone with the box unticked and the
app's sentence; "Introduction" ("Additional Information" on OMP, its tooltip
per app) and "Display on Homepage" appear the moment the box is ticked;
"abc" and "2.5" are refused with "This is not a valid integer.", "-1" with
"This must be at least 0.", "0" and "2" saved with "Saved"; a refusal reads
"Please correct one error." with "Jump to next error" and "Save" grayed
until the value changes; "Save" with nothing changed reads "Saved"; an
unsaved tick survives a side-tab and a top-tab switch with no dialog and is
gone after the page is left; the side menu gains "Announcements" without a
reload (note c). `publicknowledge` has the box unticked on all three apps.
Live-probed 2026-11-09 (Fields "Display on Homepage"), OJS, OMP and OPS
`main`, two runs each: "abc", "2.5" and "-1" saved read "Please correct
one error." with "Go to Display on Homepage: {message}" and "Jump to
next error", and raised the notice "The form was not saved because 1
error(s) were encountered. Please correct these errors and try again.".
Live-probed 2026-12-25 (Fields, the settings tab; Settings bullets 1–3;
OMP1): the same, "Jump to next error" being a button (note td5). With the
English "Introduction" emptied and "Bienvenue." left in the French one, the
English Announcements page printed "Bienvenue.". Empty and zero in "Display on
Homepage": no block on OJS and OPS, the site's on OMP (note f-omp2).

<a id="fn-n"></a>
**n — search and paging.** `Announcement::scopeWithSearchPhrase()` splits
the phrase on spaces and, for every word, requires a `LIKE %word%` match
(lower-cased, `%` and `_` escaped) on `title`, `descriptionShort` or
`description` in `announcement_settings`, so all words must match; on screen they must
sit in the same text. `Search.vue` listens to `keyup` on the box and emits
the phrase 250 ms after the last key (`debounce`), whichever key it was;
the panel's `fetch` mixin then sends `searchPhrase`. "Clear search phrase"
emits an empty phrase. `getMany`
caps `count` at `MAX_COUNT` 100 and the panel asks for 30. Code read 2026-12-25, lib/pkp f8d3de8bd3, ui-library 0f33b2fc.
Live-probed 2026-09-17 (Rule 4), OJS, OMP and OPS: "call", "CALL", "june"
(in the short description) and "call papers" each found "Call for papers"
alone; "june deadline" (both words in the short description) found it; "june
call" and "call june" (one word in the title, one in the short description)
found nothing, "No items found."; 30 rows
without page controls, 31 with "Previous 1 2 Next" and the oldest on
page 2. Live-probed 2026-11-09 (Rule 4), OJS, OMP and OPS `main`, two
runs each, and the site's panel: while the box held a phrase a button
"Clear search phrase" stood beside it, gone once the box was empty;
pressed, it emptied the box and every row came back.
Live-probed 2026-12-25 (Rules 4, 4a): "june call" and "manuscript june",
one word in each of two texts, found nothing; the rest in notes td6 and
f-a27.

<a id="fn-o"></a>
**o — posted date, immediacy, closing.** `date_posted` is the Eloquent
`CREATED_AT`, set on insert and never touched again (`UPDATED_AT` null);
every list orders by it descending. Nothing in the schema is a state:
`announcement.json` has `assocId`, `assocType`, `dateExpire`, `datePosted`,
`description`, `descriptionShort`, `id`, `image`, `title`, `typeId`, `url`
and `_href`. The side modal is `SideModalBody`, closed by its close button,
Escape or the backdrop as on the Highlights panel. Code read 2026-12-25, lib/pkp f8d3de8bd3, ui-library 0f33b2fc.
Live-probed 2026-09-17 (Rules 5, 6, 17; A11), OJS, OMP and OPS: the new row
reads "{title} View Edit Delete" with no date, first in the list with no
navigation during the save; editing the oldest of three kept its row third
and its posted date on the public page; "Edit Announcement" closed by
"Close", by Escape on "Title" or by a click on the backdrop raised no dialog
and the reload showed the saved title, the row showing the unsaved one until
then; "Call for papers" was public to a signed-out visitor and to the reader
while its notification jobs still sat in the queue.
Live-probed 2026-09-28 (Rule 5, closing "Add Announcement"), OJS, OMP and
OPS, two runs each, on a scratch journal: with a title typed and a picture
inserted into "Short Description", "Close" shut the panel with no browser
or in-app dialog and the list unchanged, and "Add Announcement" reopened
empty; with a title typed again, leaving by another address
(`management/settings/website`, or a reload of the Announcements page)
raised no "Leave site?" question; the picture's file stayed under
`public/site/images/{username}/` (read in five of the six runs, the first
OJS run recording no file list). The one server error of the drive, the
Plugin Gallery's list on landing on Settings › Website, is
*[Plugins management](U62-plugins-management.md#a1)* A1, not this
feature's.
Live-probed 2026-12-25 (Rules 5, 6, 17): the same; what a closed "Edit
Announcement" keeps is in note f-a11. With its jobs still queued the
announcement was on the list, the home page and its own page, signed out and
as a reader.

<a id="fn-p"></a>
**p — the Announcements page.** `AnnouncementHandler::index()` assigns
`announcementsIntroduction` (the context's or site's localized value,
printed raw by `frontend/pages/announcements.tpl` between the `<h1>` and
`frontend/components/announcements.tpl`, a `<ul class="cmp_announcements">`
of `announcement_summary.tpl` items) and `Announcement::withActiveByDate()->orderBy(date_posted desc)->withContextIds(...)`,
with a `TODO` that the list should paginate: it does not. The template has
no empty-state branch; `announcement.noneExist` "No announcements have
been published." exists in `common.po` and is unused (A10). Breadcrumbs:
`breadcrumbs.tpl` with `currentTitleKey="announcement.announcements"`;
`breadcrumbs_announcement.tpl` on the detail page adds the Announcements
link (`common.homepageNavigationLabel` "Home"). Code read 2026-12-25, lib/pkp f8d3de8bd3.
Live-probed 2026-09-17 (Rules 9, 10; A10), OJS, OMP and OPS: the breadcrumb
"Home / Announcements", the heading, the introduction as its own paragraph
between the heading and the list (after the "Edit" link when one shows), the
browser title "Announcements | {journal}"; the three live announcements
newest first (the by-hand add first; two seeded in the same second in
arbitrary order), each an image, an h2 title link, the date, the short
description and "Read More" read as "Read more about {title}"; the expired
one absent; with only an expired announcement the page printed the
breadcrumb, the heading and the introduction and nothing else; the
announcement's page read heading › date › image › text, the short
description as the text when "Announcement" was empty, its only links the
two crumbs.
Live-probed 2026-12-25 (Rules 9, 10; A10): the same; 35 announcements stood
on one page.

<a id="fn-q"></a>
**q — the home page block.** `PKPIndexHandler::_setupAnnouncements()`
assigns `announcements` (`withActiveByDate()`, `limit(numAnnouncementsHomepage)`,
newest first, the context's or the site's) and `numAnnouncementsHomepage`,
only when both `enableAnnouncements` and the number are truthy;
`frontend/objects/announcements_list.tpl` renders `<section
class="cmp_announcements">` with `<a id="homepageAnnouncements">`, the
heading `announcement.announcements`, the first item through
`announcement_summary.tpl` (heading level h3) and the rest as h4 title
links with the date, breaking after `numAnnouncements`. Included by OJS
`indexJournal.tpl` (after `homepage_about`, before `current_issue`), OMP
`index.tpl` (after the about text, "Featured" and "New Releases", before
the additional content), OPS `indexServer.tpl` (before `archiveHeader.tpl`),
and each app's `indexSite.tpl` (before the journals list). `skipLinks.tpl`
adds `navigation.skip.announcements` "Skip to announcements" when
`$numAnnouncementsHomepage && $announcements|@count`. Code read 2026-12-25, lib/pkp f8d3de8bd3, ojs f773b2bdae, omp 2b54ca034, ops a01504111a.
Live-probed 2026-09-17 (Rule 11; Settings bullet 3), OJS, OMP and OPS: at
"Display on Homepage" 2 with three live announcements the block
"Announcements" carried the newest as a full summary and the second as a
title link with its date, the third absent; at 5 all three; at 0 and empty
no block, no heading and no "Skip to announcements"; with a count but no
live announcement no block; on OPS the block sat above the archive header
and "Latest preprints"; on a fresh scratch journal and press only the
announcements block renders (no highlight, no homepage image, no summary
text); the site's home page
carried the block above the journals list with the skip link once the site's
box, a count of 1 and one site announcement were set (note d).
Live-probed 2026-11-09 (Rule 11, the block's place), OJS, OMP and OPS
`main`, two runs each, on a scratch journal with a highlight (Setup ›
Highlights), a homepage image (Appearance › Setup) and the theme's about
box ticked: OJS read the highlights, the homepage image, "About the
Journal", then "Announcements"; OMP the highlights, the image, "About
the Press", then "Announcements"; OPS the highlights, the image,
"Announcements", the archive header, "Latest preprints", then "About the
Server". The Announcements page and the OJS feeds carried no highlight.
Live-probed 2026-12-25 (Rule 11; Settings bullet 3): with three
announcements the numbers 5, 3, 2 and 1 listed 3, 3, 2 and 1; empty, zero or
none unexpired left no block and no skip link. The block's heading
"Announcements" is clipped to one pixel and is in the accessibility tree; the
title links stood beside the first summary in a window 1280 pixels wide and
below it in one of 400. The site's home page the same, by the site's own
number. The block's place: note td7; a press's: note f-omp2.

<a id="fn-r"></a>
**r — languages.** `getLocalizedData()` (`ModelWithSettings`) falls back
to the primary locale when the requested locale has no value; the panel's
locales are the context's form locales (note h); the job passes
`Locale::getPrimaryLocale()` to the mailable. On the fleets `publicknowledge`
and every scratch context have `en` alone under "Forms" unless the
`supportedFormLocales` passthrough lists `fr_CA` (scenarios.md). The
templates print the posted date with `datePosted->format($dateFormatShort)`,
which writes month names in English, not with `translatedFormat()`.
Code read 2026-12-25, lib/pkp f8d3de8bd3.
Live-probed 2026-09-17 (Rule 14; A14), OJS, OMP and OPS, on a scratch
journal with French under "Forms": the manager's list under `/fr_CA/` read
"Appel à contributions" and "English only" under the heading "Annonces"; the
public list, page and home block under `/fr_CA/` printed the French title
and short text where they existed and the English ones otherwise, under
`/en/` the English ones. On a scratch journal, press and server whose
primary language is French, the manager working under `/en/`: the mail's
subject was the French title and its footer "Se désabonner … des courriels
envoyés par …" on the three apps; the body sentence was "Visiter notre site
Web pour consulter l'annonce complète" on OJS and "Visit our website to read
the full announcement." on OMP and OPS.
Live-probed 2026-12-25 (Rule 14; A17): the list and the public pages in both
languages the same; the dates in note td9, the email's language in note
f-a14, its links in note f-a29.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-25 (Actors, the paragraph above the table; Rule 3;
Settings bullet 5): every manager-level row of the Roles grid has "Edit" and
"Remove". "Permission level" reads "Journal Manager" on the journal manager,
journal editor and production editor (OJS), "Press Manager" on the press
manager, press editor and production editor (OMP), "Manager" on the preprint
server manager alone (OPS). In the window of an editor or production editor
"Permit changes to Settings" is ticked and can be unticked; in the manager
role's own it is ticked and grayed out, and "OK" with nothing changed stored
it unticked ("Your changes have been saved." and the browser alert "Access
denied."). Unticked, for each of these roles: no "Settings" in the side menu,
"Announcements" still there, the page opened and saved an announcement and a
type, and Settings › Website answered the access-denied page. Ticked again,
all was back. *Journal identity & about pages* A15 owns the manager role's
window.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-25 (Actors rows 1, 2), as `admin` on scratch contexts
with announcements on and off. With a Section Editor (Series Editor,
Moderator) role alone: on a journal both the settings tab and the
Announcements page opened, and announcements and types were added, edited and
removed; on a press and a preprint server the side menu showed
"Announcements" and "Settings", and both answered the access-denied page. With
a manager-level role both opened on every app. With no role at all: no side menu on any app; by address both
opened on the journal and were refused on the press and the server. With
announcements off the menu entry was gone and the page's address answered the
same in each state.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-25 (Actors row 5): "Edit" showed on the public
Announcements page to the manager, the editor and production editor (OJS,
OMP), an editor whose role had "Permit changes to Settings" unticked (OJS,
OMP) and `admin` holding a manager-level role; not to a section editor,
assistant, author, reviewer (OJS, OMP), reader, subscription manager (OJS),
`admin` with no role or as section editor alone, a manager of another journal
or a signed-out visitor. A screen reader reads "Edit" and "Edit
Announcements" (OJS, OPS) or "Open a new page to edit this information"
(OMP). Pressed, it opened the Announcements page on its "Announcements" tab.
The announcement's page and the home page carried none.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-25 (Actors row 6; Side effects), a user with a role in
two journals, A and B, both with announcements on. "Do not send me an email
for these types of notifications." ticked on the row in A, or on the
site-level profile: B's next announcement notified the user and did not mail
them. "Enable these types of notifications." unticked in A, or on the
site-level profile: neither. B's own tab showed the row at its default all
the while. The row put back: B's next announcement notified and mailed them.
A user with nothing changed got every mail.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-12-25 (Fields, the first paragraph and "Display on
Homepage"): an empty "Add Announcement" saved, and the settings tab saved with
"abc" in "Display on Homepage", each showed at the foot, to the left of
"Save", "Please correct one error." and the button "Jump to next error". The
"Go to {field}: {message}" buttons are in the page at 1 by 1 pixel, for a
screen reader only. With the flagged box out of view, a click or the space
bar on "Jump to next error" scrolled it into view and left the focus on the
button; Enter did not bring it into view (on OPS, for the settings tab, one
run). With the box already in view nothing moved.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-25 (Rules 4, 4a; the journal's list and the site's):
"call" typed key by key filtered the list with one request about 0.2 seconds
after the last key; Enter after it changed nothing and sent nothing. Emptied
with Backspace, or with "Clear search phrase", every row came back and the
button went. Text put into the box as a mouse paste puts it, by the
browser's text-input event with no key event, left all the rows and showed no
button, and the next key filtered; the browser's own menu and Ctrl+V were not
driven. `Search.vue` listens to `keyup` alone. From page 2 a typed phrase
searched the whole list, and clearing it landed on page 1. Page controls: note
f-a27.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-25 (Rule 11), signed out, two announcements and
"Display on Homepage" 2, every other block on: OJS the carousel, the homepage
image, "About the Journal", the announcements, "Current Issue"; OMP the
carousel, the image, "About the Press", "Featured", "New Releases", the
announcements; OPS the carousel, the image, the announcements, the search box,
"Latest preprints", "About the Server". "Skip to announcements" moved to the
block, and the next Tab landed on its first title.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-25 (Rule 12), on new scratch contexts: with
announcements off the header had no "Announcements" item; on, it stood after
"Archives" (OJS), after "Catalog" (OMP) and first (OPS) and opened the
Announcements page. In the menu's window the item carried the crossed-out eye
with announcements off and on alike, and its notice, headed "Notice", read as
Rule 12 quotes it.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-25 (Rule 14; Settings bullet 7), on scratch contexts
with French beside English, two announcements' posted dates moved to
2026-11-01 in the database so that the month's name could be told apart:
`d.m.Y` for English and `jS M Y` for French printed "01.11.2026" and "1st Nov
2026"; `l j F Y` for French printed "Sunday 1 November 2026"; the same on the
home page, the Announcements page and the announcement's own page. The ready
choices of "Date (Short)" are 2026-12-25, 25-12-2026, 12/25/2026 and
25.12.2026, all in figures, and "Custom".

<a id="fn-td10"></a>
**td10** — Live-probed 2026-12-25 (Rule 18; Settings bullet 9; A16), OJS, two runs: no choice
saved, the box showed on the home page at `{journal}` alone and not at
`{journal}/index`, where the journal's name leads, nor on the Announcements
page, an announcement's page, "About the Journal" or "Archives"; the three
`rel="alternate"` links were in every one of these pages. Each choice saved in
turn placed box and links as Rule 18 says, the same on both addresses of the
home page. Code: note f-a16.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-12-25 (Rule 19; A19): at `_href`
(`index/api/v1/announcements/{id}`) the manager, an author and a reader got 401
"The current role does not have access to this operation.", the administrator
400 "The announcement you requested is not part of this journal." (OJS), "…of
this server." (OPS), `##api.announcements.400.contextsNotMatched##` (OMP), and
a signed-out request 401 "You are not authorized to access the requested
resource.". At the journal's own address the manager and the administrator
got the announcement (200), the author, the reader and a signed-out request
401, and an unknown number 404. A highlight's `_href` answered the
administrator 500 (*Highlights* A10).

<a id="fn-s1"></a>
**s1 — scenario 1 seeding.** `POST scenarios/context` with no
announcement key (a fresh context has announcements off, seed-facts) and
`users[]` `manager`, `sectionEditor`, `author`, `reader` and one whose
role is a `customRoles[]` entry of `level: 'manager'`, which arrives with
"Permit changes to Settings" unticked (passwords: the username twice).
The closed journal is a second scratch context with
`restrictSiteAccess: true` ("Users must be registered and log in to view
the journal site."), `enableAnnouncements: true`,
`numAnnouncementsHomepage: 1`, `announcements[]` "Members only" and its
own `reader`; "Members only" is opened at `announcement/view/{id}`, the
id from the seed's response. The addresses: the Website settings
`management/settings/website` (the "Announcements" side tab under Setup),
the journal's Announcements page `management/settings/announcements`, the
public page `{path}/announcement` (note e), the access-denied page note
b's. Signed-out reads run in a second browser context. The side menu's
order is read from its entries (note c); the "Edit" link is
`a.cmp_edit_link` with its screen-reader span (note e).

<a id="fn-s2"></a>
**s2 — scenario 2 seeding.** `POST scenarios/context` with
`enableAnnouncements: true`, `numAnnouncementsHomepage: 2` and the
`manager`. The picture is
`apps/ojs/playwright/fixtures/files/profile-image-400.png` dropped as
`photo.png`, the refused file any `.txt` (the suites write `notes.txt`).
The suite asserts the summary's and the page's `<img>` with its alternate
text and the stored file `public/…/announcements/{id}.png` (note j), and
after "Remove" the file's absence. The upload box behind a previewed
picture stays in the page, clipped for a screen reader, and "Go to Title:
…" and the home page block's heading are for a screen reader only too, so
a plain visibility check passes on them (notes td5, q). Today's and
tomorrow's dates are computed in the install's time zone (an expiry
today is gone from the first second of the day, note k). The unknown
address is `announcement/view/999999` (note e). The control reads the
seeded journal `publicknowledge`'s `announcement` page signed out
(announcements off there, seed-facts).

<a id="fn-s3"></a>
**s3 — scenario 3 seeding.** As s2 with `announcements[]` the three of
the given (`title`, `descriptionShort` or `description` as `<p>…</p>`);
seeded in one request they share a posted second, so the suite finds rows
by title and asserts no position (scenarios.md). "Search" filters on the
key's release, about 0.2 seconds after the last one, so the phrase is
typed key by key; text filled in without keys leaves the list as it was
(notes n, td6). The types are added through the window. The edited type's
row is read after the reload alone ([A13](#a13); note l), and so is the
control's list ([A28](#a28)); the panel's types are the page's own data,
read when it loads (note f-a28). What the type's removal does to "Workshop"
is [A1](#a1)'s and no suite asserts it (PRINCIPLES M3); the
announcements' pages are `announcement/view/{id}` from the seed's
response.

<a id="fn-s4"></a>
**s4 — scenario 4 seeding.** `POST scenarios/context` with
`enableAnnouncements: true` and `users[]` `manager`, `reader`, `author`
and `sectionEditor`; the Author's and the Section Editor's Notifications
rows are set through Profile › Notifications before the adds (the tab is
*Notifications center & email preferences*'; there is no seed key for
it). The queue is drained with `runJobs()`
(`shared/playwright/support/jobs.js`, `php lib/pkp/tools/jobs.php run`;
serial project only), after which the mail is read in the mail catcher
(Mailpit, `http://127.0.0.1:8025`) scoped by each throwaway's address
(`<username>@mail.test`) with the title as the content marker; the
absences are read with `expectNone` against the Reader's mail
(scenarios.md "Mailpit"). A job-sent email's links carry the install's
configured base address (seed-facts), so the suite opens the link's path
on its own origin. The Tasks panel is the header's. The control reads
`reader.rosa`'s inbox, the roster reader with no role in the scratch
journal (note f). The deleted announcement's jobs are read as `admin`
(the Site Administrator, enrolled as a manager in every scratch
context, seed-facts) on Administration › "View Failed Jobs", the page
headed "Failed Jobs" (note f); drains after other tests' deletions fail
such jobs too (note f). One `runJobs()` leaves a job that failed a try
released back to the queue for five seconds (`BaseJob` `$tries` 3,
`$backoff` 5, note f), and the `_test/jobs` count it waits on leaves
out jobs not yet available, so the suite runs `runJobs()` again after
each pause until the page lists the announcement's rows; each row is
found by its payload's announcement number in the page's own list
data, and the suite reads exactly two rows, one per job.

<a id="fn-s5"></a>
**s5 — scenario 5 seeding.** `POST scenarios/context` with
`context.supportedLocales: ['en', 'fr_CA']`,
`context.supportedFormLocales: ['en', 'fr_CA']` (scenarios.md "POST
scenarios/context"), `enableAnnouncements: true`,
`numAnnouncementsHomepage: 2`, `announcements[]` the English-only "Call
for papers" and the `manager`. The French pages are the `/fr_CA/`
addresses (note r). The panel's second boxes show "French" and carry
"Title in French" and the like for a screen reader (note h); the type
window's French box sits under the English one and is read as "(French)"
(note l). The refused edit's row stands with no title once the panel is
closed, hence the reload (note f-a11).

<a id="fn-s6"></a>
**s6 — scenario 6 seeding.** The scratch journal: `POST scenarios/context`
with `enableAnnouncements: true` and the `manager`; its presence beside
`publicknowledge` is what shows the site's tab (note d). The Site
Administrator is `admin`, enrolled as a manager in every scratch context
(seed-facts). The site's tab is `index/admin/settings#announcements`, the
site's Announcements page `index/announcement`, its home page `index/`,
the site announcement's page `index/announcement/view/{id}` (note d). The
site's settings are shared by every test on the install, so the scenario
leaves the box unticked in its last bullet and the suite runs it apart
from tests that read the site's home page. On OMP the suite reads the
scratch press's Announcements page alone, its home page carrying the
site's block (OMP2; PRINCIPLES M3). The site announcement's
silence is read at `admin`'s address against "Journal notice", added
through the scratch journal's panel with the box ticked; both are drained
as s4. "Search" is typed key by key, as in s3.

<a id="fn-s7"></a>
**s7 — scenario 7 seeding (OJS).** `POST scenarios/context` with
`enableAnnouncements: true`, `plugins: {announcementfeedplugin: {enabled:
true}}`, `sidebar: ['AnnouncementFeedBlockPlugin']` (no `settings`, so no
"Display feed links…" choice is saved), `announcements[]` "Older notice"
(`description` "Posted first."), "Brief notice" (`descriptionShort`
"Summary only.", no `description`) and "Old news" (`dateExpire`
`2020-01-01`) and the `manager`; the newest is added by hand because seeded
announcements share a posted second (scenarios.md). The feed addresses
are `gateway/plugin/AnnouncementFeedGatewayPlugin/{atom,rss2,rss}` (note
g); the dates of [A15](#a15) are the `<updated>`, `<published>`,
`<dc:date>` and `<pubDate>` elements. The control's second scratch
journal is seeded with `enableAnnouncements: true` and no `plugins` key
(the plugin disabled by default, seed-facts); the closed one with
`restrictSiteAccess: true`, `enableAnnouncements: true`, the plugin
enabled the same way, `announcements[]` "Members only" and a `reader`.
The box is read at `{journal}`, not at `{journal}/index`, where the
journal's name leads (note td10). In Chromium "RSS1 logo" downloads a
file where the other two open as pages (note g), so the suite reads the
feeds by request. On OMP and OPS the absence
test reads Settings › Website › Plugins for no "Announcement Feed Plugin"
row, with the "Web Feed Plugin" row those apps ship as its positive
control, and the three feed addresses for "404 Not Found" (note g).

<a id="fn-s8"></a>
**s8 — scenario 8 seeding.** `POST scenarios/context` with
`enableAnnouncements: true`, `numAnnouncementsHomepage: 1` and the
`manager`. The Site Administrator is `admin`, enrolled as a manager in
every scratch context (seed-facts). The files are the kept check's
fixtures in `shared/playwright/checks/U12/I27A/` (`photo.jpeg`,
`IMG_0001.JPG`, `photo.webp`, the PNG `renamed.jpg`, the text file
`notapicture.png`) and the 16×16 icon `photo.ico` that
`shared/playwright/checks/U12/SWA/swa.js` builds, both under the
repository's root. As in s2, the suite asserts the summary's and the
page's `<img>` with its alternate text and the stored file
`public/…/announcements/{id}.{ext}` (`.jpg` for both JPEGs, `.webp`,
`.ico`; note j), and after "Remove" the file's absence in place of the
copied address. The refused add's
absence is read after a reload. Signed-out reads run in a second
browser context, and the Site Administrator signs in in a third.

<a id="fn-f-a1"></a>
**f-a1 — A1 evidence.** `AnnouncementTypeGridRow::initialize()` builds the
`remove` action with `common.confirmDelete`; `AnnouncementTypeDAO::deleteById()`
deletes the announcements first. `manager.announcementTypes.confirmDelete`
("Warning! All announcements with this announcement type will also be
deleted…") is referenced by no template or handler.
Code read 2026-12-25, lib/pkp f8d3de8bd3. Live-probed 2026-09-17 (A1), OJS, OMP and OPS: the
dialog's text and buttons as the entry says, "Announcement type removed."
the only message, the two typed announcements gone from the public site at
once and from the list after a reload.
Live-probed 2026-12-25 (A1): the same on the journal's tab; on the site's,
"Site typed", an announcement of the removed type, was gone after a reload,
behind the same dialog.
Issue report: [pkp-e2e#762](https://github.com/pkp/e2e/issues/762) ([docs/issues/U12-A1-remove-announcement-type-deletes-announcements.md](../../../../docs/issues/U12-A1-remove-announcement-type-deletes-announcements.md)).

<a id="fn-f-a3"></a>
**f-a3 — A3 evidence.** Note k: the edit modal prints through
`formatShortDate()` and the API validates `date_format:Y-m-d`. Code read 2026-12-25, lib/pkp f8d3de8bd3, ui-library 0f33b2fc. Live-probed 2026-09-17 (A3), OJS, OMP and OPS: with
"Date (Short)" `d-m-Y` the panel printed "17-10-2026" and the unchanged save
was refused; retyped as YYYY-MM-DD it saved.
Live-probed 2026-11-09 (A3, the site's panel), OJS, OMP and OPS `main`,
two runs each, from a browser in America/New_York: a site announcement
expiring 2027-03-31 opened on "Edit Announcement" with "2027-03-30",
"Save" stored 2027-03-30 and the next "Edit" showed "2027-03-29"; the
site has no "Date (Short)" of its own.
Live-probed 2026-12-25 (A3): `d-m-Y`, `m/d/Y`, `d.m.Y` and `j F Y` each
printed in the box and refused unchanged; from a browser in America/New_York
2027-03-31 showed as 2027-03-30 and was stored so, in the journal's panel and
the site's; from UTC and Asia/Tokyo it stayed.
Issue report: [pkp-e2e#769](https://github.com/pkp/e2e/issues/769) ([docs/issues/U12-A3-announcement-expiry-date-refused-on-edit.md](../../../../docs/issues/U12-A3-announcement-expiry-date-refused-on-edit.md)).

<a id="fn-f-a5"></a>
**f-a5 — A5 evidence.** Note l: no template prints `typeId` or the type's
name; `fullTitle` is read by the OJS feed templates alone. Code read 2026-12-25, lib/pkp f8d3de8bd3, ojs f773b2bdae. Live-probed 2026-09-17 (A5), OJS, OMP and OPS, the
feed on OJS: "Conference" and "Event" printed on no public page, in no list
row, not in the mail and not in the feed entries, whose title is the plain
title.
Live-probed 2026-12-25 (A5): the type's name was in the source of none of
the public pages, nor in the email or, on OJS, the three feeds.

<a id="fn-f-a6"></a>
**f-a6 — A6 evidence.** `PKPAnnouncementForm` builds `typeId` as a
`FieldOptions` of type `radio` from the context's types with no empty
option; `edit()` applies `$params['typeId'] ??= null` only to an absent
key. Code read 2026-12-25, lib/pkp f8d3de8bd3. Live-probed 2026-09-17 (A6), OJS, OMP and OPS: no
control back to none once "Call" was saved, only "Event"; the PUT carried
the new `typeId`.
Live-probed 2026-12-25 (A6): a second press on the chosen button, Space and
Backspace left it chosen.

<a id="fn-f-a7"></a>
**f-a7 — A7 evidence.** `AnnouncementFeedGatewayPlugin::fetch()` applies
`limit($recentItems)` to a query with no `orderBy` and takes
`$announcements->first()->datePosted` as the feed's updated stamp. Code read 2026-12-25, ojs f773b2bdae. Live-probed 2026-09-17 (A7), OJS: "Limit feed to 2"
kept "Oldest call (edited)" and "Typed notice", the two oldest of four, in
all three feeds; RSS 2.0's channel `pubDate` was the older's. Re-read
2026-09-26: the two kept are the first two in storage order, not the
two oldest by date; on the probe the two coincided.
Live-probed 2026-12-25 (A7), OJS, two runs: with 2, the two added first in
all three feeds; a new announcement did not enter; emptied, all were back.
Issue report: [pkp-e2e#767](https://github.com/pkp/e2e/issues/767) ([docs/issues/U12-A7-announcement-feed-limit-keeps-oldest.md](../../../../docs/issues/U12-A7-announcement-feed-limit-keeps-oldest.md)).

<a id="fn-f-a8"></a>
**f-a8 — A8 evidence.** `ManagementHandler::announcements()` and
`PKPAnnouncementController` check nothing about `enableAnnouncements`;
only the side menu entry (note c) and the public side (note e) do. Code read 2026-12-25, lib/pkp f8d3de8bd3. Live-probed 2026-09-17 (A8), OJS, OMP and OPS: with
the box unticked the page opened by address with its rows; an add with the
email box ticked listed the row and, once the queue ran, mailed the reader,
while `/announcement` answered the bare 404 to the signed-out reader.
Live-probed 2026-12-25 (A8): the same, the mail to the reader and the 404 at
its link included.

<a id="fn-f-a9"></a>
**f-a9 — A9 evidence.** Note f: `notifyUsers()` is called from `add()` and
nowhere else; `edit()` reads `sendEmail` into `$params` and discards it.
Code read 2026-12-25, lib/pkp f8d3de8bd3. Live-probed 2026-09-17 (A9), OJS, OMP and OPS: the
edit's PUT carried `sendEmail=true`, answered 200 and queued nothing; every
mailbox unchanged while the control add after it mailed.
Live-probed 2026-12-25 (A9): the edit sent `sendEmail=true`, queued no job,
recorded no notification and mailed nobody; an add beside it mailed.
Issue report: [pkp-e2e#760](https://github.com/pkp/e2e/issues/760) ([docs/issues/U12-A9-edit-announcement-email-box-sends-nothing.md](../../../../docs/issues/U12-A9-edit-announcement-email-box-sends-nothing.md)).

<a id="fn-f-a10"></a>
**f-a10 — A10 evidence.** Note p: `announcements.tpl` and
`components/announcements.tpl` have no empty branch; `announcement.noneExist`
is unreferenced. Code read 2026-12-25, lib/pkp f8d3de8bd3. Live-probed 2026-09-17 (A10), OJS, OMP and OPS: the
page of a journal with one expired announcement printed the breadcrumb, the
heading and the introduction alone.
Live-probed 2026-12-25 (A10): the same; without an introduction, the
heading alone.

<a id="fn-f-omp1"></a>
**f-omp1 — OMP1 evidence.** `omp/locale/en/manager.po`:
`manager.setup.announcementsIntroduction` "Additional Information",
`….description` "Enter any additional information that should be displayed
to readers on the Announcements page."; `ojs/locale/en/manager.po` and
`ops/locale/en/manager.po`: "Introduction", "Enter any information you
would like to appear on your announcements page.". Code read 2026-12-25,
ojs f773b2bdae, omp 2b54ca034, ops a01504111a.
Live-probed 2026-09-17 (OMP1), OJS, OMP and OPS: the label and the tooltip
per app as the entry says; the text printed between the heading and the list
on all three.
Live-probed 2026-12-25 (OMP1): the same labels and help texts.

<a id="fn-f-a11"></a>
**f-a11 — A11 evidence.** The side panel is the same `SideModalBody` as the
Highlights panel, whose close paths leave the list item's edited copy in
place (*Highlights* A4). Live-probed 2026-09-17 (A11), OJS, OMP and OPS: the
rows read "Call for papers UNSAVED", "… ESC" and "… OUTSIDE" after the three
closes, no browser or in-app dialog, "Call for papers" after the reload and
on the public page.
Walked 2026-09-30 (Rule 6, A11), OJS, OMP and OPS on `main` and
`stable-3_5_0`, kept script
`shared/playwright/checks/issues/unsaved-name-kept-after-closing-edit-panel/walk.js`:
" Draft" added to "Title" and the panel closed by its close control left
the row reading "Call for papers Draft"; "Edit" reopened with that title,
and a "Save" made to add "Deadline in May." to "Short Description" stored
it, the row after a reload and the public Announcements page reading
"Call for papers Draft". Read into Rule 6 2026-10-01.
Live-probed 2026-12-25 (Rule 6; A11): every box of "Edit Announcement"
changed and the panel closed: reopened, "Title", "Short Description" and
"Announcement" held the unsaved text, and the expiry date, the type, the
alternate text and the email box the saved state; "Save" stored the unsaved
title and both texts. On a context with French under "Forms" the unsaved
French title came back in the panel too; no French text was saved. "Title"
emptied, "Save" refused and the panel closed: the row had no title until a
reload.
Issue report: [pkp-e2e#4](https://github.com/pkp/e2e/issues/4) ([docs/issues/U66-A2-unsaved-name-kept-after-closing-edit-panel.md](../../../../docs/issues/U66-A2-unsaved-name-kept-after-closing-edit-panel.md)).

<a id="fn-f-a12"></a>
**f-a12 — A12 evidence.** Note j's code read (`Announcement::delete()`
removing the image) did not hold on screen. Live-probed 2026-09-17 (A12),
OJS, OMP and OPS: `{id}.gif` still under `public/…/announcements/` after
"Delete Announcement" › "Yes" (DELETE 200); the announcements A2 deleted
left their `{id}.png`; a GIF replacing a PNG left `{id}.png` beside
`{id}.gif`, a PNG replacing the GIF overwrote `{id}.png`; "Remove" then
"Save" removed the file. Nothing on a screen shows the folder.
Live-probed 2026-10-23 (Rule 7; A12, the error log), OJS, OMP and OPS
`main` and OJS `stable-3_5_0`, two runs each on PKP's default dataset
with announcements switched on, two announcements without a picture
(one added by program, one by the screen): each delete, the list's
"Delete" › "Yes" (a POST with `X-Http-Method-Override: DELETE`, 200) and
the same request for the other, logged `PHP Warning: Attempt to read
property "image" on null in …/lib/pkp/classes/announcement/Announcement.php`
from `Announcement::deleteImage()`, which `delete()` calls after
`parent::delete()`, reading `$this->fresh()->image` of a row already gone
(`fresh()` returns null): the cause of the file left behind, picture or
not. Code read 2026-12-25, lib/pkp f8d3de8bd3.
Live-probed 2026-12-25 (A12; Rules 7, 13, 15): a journal's picture kept
after a delete and after a replacement of another type, the PHP warning on
every "Delete" › "Yes". A picture whose announcement went with its type
answered 200 at its address before and after, and that removal logged no
warning: `AnnouncementTypeDAO::deleteById()` deletes the announcements by a
query (`Announcement::withTypeIds()->delete()`), which calls neither
`Announcement::delete()` nor `deleteImage()`. A site announcement's file was
kept after a delete, a replacement of another type and "Remove" then "Save";
on OMP and OPS that save answered 500 to
`POST /index.php/index/api/v1/announcements/{id}`
(`getContextFilesPath(): Argument #1 ($contextId) must be of type int, null given`),
with the notice "An
unexpected error has occurred. Please reload the page and try again.".
Issue report: [pkp-e2e#771](https://github.com/pkp/e2e/issues/771) ([docs/issues/U12-A12-announcement-image-files-left-behind.md](../../../../docs/issues/U12-A12-announcement-image-files-left-behind.md)).

<a id="fn-f-a13"></a>
**f-a13 — A13 evidence.** After the edit form's success the grid requests
its row again (`announcement-type-grid/fetch-row?rowId={id}`), and that
request answered 500 on every edit. Live-probed 2026-09-17 (A13), OJS, OMP
and OPS, the journal's tab and the site's: the row read the old name after
the notice and three seconds later, the new one after a reload.
Live-probed 2026-12-25 (A13): the same on the journal's tab and the site's,
`fetch-row` answering 500 ("Cannot use object of type Generator as array",
`GridHandler.php`).
Issue report: [pkp-e2e#757](https://github.com/pkp/e2e/issues/757) ([docs/issues/U12-A13-edited-announcement-type-keeps-old-name.md](../../../../docs/issues/U12-A13-edited-announcement-type-keeps-old-name.md)).

<a id="fn-f-a14"></a>
**f-a14 — A14 evidence.** The job forces the recipient's locale to the
primary language (note f), so the whole mail should be French. Live-probed
2026-09-17 (A14) on a scratch press and preprint server whose primary
language is French, the manager working under `/en/`: subject "Appel à
contributions", footer "Se désabonner … des courriels envoyés par …", body
"Visit our website to read the full announcement."; on the journal the body
read "Visiter notre site Web pour consulter l'annonce complète". The
`fr_CA` `emails.po` of OMP and OPS leaves `emails.announcement.subject` and
`emails.announcement.body` empty, OJS's has both, and lib/pkp defines
neither, so the text falls back to English. The entry's other languages are
those whose `emails.po` lacks the body. Code read 2026-12-25, ojs
f773b2bdae, omp 2b54ca034, ops a01504111a.
Live-probed 2026-12-25 (A14): the same; French text typed into the template on
OMP and OPS and saved was what the next mail carried.
Issue report: [pkp-e2e#766](https://github.com/pkp/e2e/issues/766) ([docs/issues/U12-A14-french-announcement-email-english-sentence.md](../../../../docs/issues/U12-A14-french-announcement-email-english-sentence.md)).

<a id="fn-f-a15"></a>
**f-a15 — A15 evidence.** The feeds are rendered by
`plugins/generic/announcementFeed/templates/{atom,rss,rss2}.tpl`.
Live-probed 2026-09-17 (A15), OJS: Atom's `<updated>` and `<published>` read
"%2026-%09-%17UTC%UTC%259" for the feed and every entry, RSS 1.0's
`<dc:date>` "%2026-%09-%17", RSS 2.0's `<pubDate>` "Thu, 17 Sep 2026
10:28:01 +0000"; the same under "Limit feed to 2". `atom.tpl` passes
`"%Y-%m-%dT%T%z"`, `strftime()` codes, to `format()`, which prints the "%"
signs. Code read 2026-12-25, ojs f773b2bdae.
Live-probed 2026-12-25 (A15), OJS, two runs: Atom
"%2026-%12-%25UTC%UTC%358", RSS 1.0 "%2026-%12-%25", RSS 2.0 "Fri, 25 Dec 2026
23:06:27 +0000".
Issue report: [pkp-e2e#768](https://github.com/pkp/e2e/issues/768) ([docs/issues/U12-A15-announcement-feed-dates-percent-signs.md](../../../../docs/issues/U12-A15-announcement-feed-dates-percent-signs.md)).

<a id="fn-f-a16"></a>
**f-a16 — A16 evidence.** `AnnouncementFeedPlugin` adds the `<link
rel="alternate">` headers per `displayPage` (note g); with no setting saved
they are added to every page. Live-probed 2026-09-17 (A16), OJS: `/about`
carried the three announcement-feed discovery links and no box; after "…only
on announcement page." was saved the home page carried neither and the
Announcements page both.
Live-probed 2026-12-25 (A16), OJS, two runs: note td10. Code read
2026-12-25, ojs f773b2bdae: with nothing saved `displayPage` is null, and
`AnnouncementFeedBlockPlugin::getContents()` compares it with the requested
page, which is empty at the plain address and "index" at the other
(`null == ''` holds, `null == 'index'` does not); its "homepage" branch names
both.

<a id="fn-f-a17"></a>
**f-a17 — A17 evidence.** First seen in the OJS suite's run of 2026-09-17
(scenario 5), on a scratch journal with `en` primary and `fr_CA` under
"Forms": the English public Announcements page (`/en/announcement`) printed
"Date limite le 1er juin. Read More Read more about Second call" under
"Second call", whose `descriptionShort` was entered in `fr_CA` alone. The
likely mechanism is `getLocalizedData()`'s fallback past the primary locale
to any locale holding a value (note r), not read in the code. The suites
assert neither way: their English control reads "Call for papers" alone.
Live-probed 2026-11-09 (Rule 14; A17), OJS, OMP and OPS `main`, two runs
each, on scratch contexts with `en` primary and `fr_CA` under "Forms":
scenario 5's English page printed "Date limite le 1er juin. Read More
Read more about Second call" under "Second call" on every app; an
announcement with the English title "Fallback probe" and a short
description and full text entered in `fr_CA` alone printed "Seulement en
français." under its title on `/en/announcement` and "Texte complet en
français." on `/en/announcement/view/{id}`.
Live-probed 2026-12-25 (A17): the same; an "Introduction" left in French
alone too (note m).

<a id="fn-f-a18"></a>
**f-a18 — A18 evidence.** Note d: the site's tab builds the same
`PKPAnnouncementForm`, whose `sendEmail` field (`common.sendEmail` "Send
Email", option `notification.sendNotificationConfirmation`) is added for
every use of the form with no value, so the box starts unticked; ui-library's
`AnnouncementsListPanel::openEditModal()` opens "Edit Announcement" from a
copy of that form. `PKPAnnouncementController::add()` calls
`notifyUsers()` only `if ($context)` ("There is no way to determine users
who have subscribed to site-level announcements."), and `edit()` never
calls it (A9). Code read 2026-12-25, lib/pkp f8d3de8bd3. Live-probed
2026-09-17 (A18), OJS, OMP and OPS: a site announcement added with the
box ticked mailed nobody (note d).
Live-probed 2026-11-09 (A18; Rule 16), OJS, OMP and OPS `main`, two
runs each for the add and two more for the add and the edit: the site's
"Add Announcement" and "Edit Announcement" offered the box unticked;
ticked, the save sent `sendEmail=true`, the count of queued jobs did not
change, and after the jobs were run the mail catcher held nothing with
the announcement's title at `admin@mail.test`, while journal
announcements reached that address the same day.
Live-probed 2026-12-25 (A18): offered unticked on both panels; ticked,
`sendEmail=true` went out, no job was queued, and no mail reached `admin`, the
manager or the reader, while a journal's announcement added after it reached
the reader and `admin`.

<a id="fn-f-a19"></a>
**f-a19 — Rule 19 and A19 evidence.** `PKP\announcement\maps\Schema::mapByProperties()`
builds `_href` with `getApiUrl('announcements/' . $item->getKey())` and
no context path, so `core/maps/Schema::getApiUrl()` uses its default,
`PKPApplication::SITE_CONTEXT_PATH` (`index`). At that address the
controller's own `authorize()`, which runs before the `has.roles`
middleware, keeps the Site Administrator's role alone; for the
Site Administrator `PKPAnnouncementController::get()` compares the
announcement's `assocId` with the request's context (none) and answers
400 `api.announcements.400.contextsNotMatched`. Same cause as
*Highlights* A10, whose site address fails in `has.roles`
(`HasRoles.php` calls `getId()` on no context when the first role it tries
is not the administrator's). The default was the all-contexts path `_` until
4ebcf37eb4 (2024-06-10), not the journal's either; 3.4 read in the code
only, not driven. The panel (`AnnouncementsListPanel.vue`) builds each
item's address as `apiUrl + '/' + id` and sends the list (a search, the
re-fetch after an add), add, edit and delete to
`{journal}/api/v1/announcements` (`index/api/v1/announcements` on the
site's tab); it never reads `_href` nor sends the single-item `get`, and
the first list is the panel's own page data (note c). Code read 2026-12-25, lib/pkp f8d3de8bd3. Live-probed 2026-10-15 (Rule 19; A19), OJS, OMP and
OPS on `stable-3_5_0` (lib/pkp 4045d9241e), two runs each on a scratch journal holding one
announcement seeded the way the panel saves: the journal's list gives
`_href` `/index.php/index/api/v1/announcements/{id}`. That address
answers the journal's manager and its author 401
`user.authorization.roleBasedAccessDenied`, the administrator 400 "The
announcement you requested is not part of this journal." (OJS; OPS
"…this server."; OMP `##api.announcements.400.contextsNotMatched##`,
the key missing from OMP's `locale/en/api.po`, where OJS
and OPS carry it; `edit()` and `delete()` answer the same key for an
announcement of another context, code only) and a
signed-out visitor 401 "You are not authorized to access the requested
resource."; opened in the browser as the manager it shows that error
text. `{journal}/api/v1/announcements/{id}` answers the manager and the
administrator 200 with the record (whose own `_href` again names
`index`) and an unknown id 404 "The announcement you requested was not
found."; the author and a signed-out visitor 401 there too. Settings ›
Announcements sent no request to the announcements API on landing. No
server error in any run.
Live-probed 2026-12-25: note td11.
Issue report: [pkp-e2e#974](https://github.com/pkp/e2e/issues/974) ([docs/issues/U11-A10-highlight-read-on-its-own-fails.md](../../../../docs/issues/U11-A10-highlight-read-on-its-own-fails.md)).

<a id="fn-f-a20"></a>
**f-a20 — Rule 19 and A20 evidence.** `PKPAnnouncementController::add()`
reads `$params['sendEmail']` with no default
(`(bool) filter_var($params['sendEmail'], FILTER_VALIDATE_BOOLEAN)`), so
a request without the key raises PHP's "Undefined array key" warning;
the null then reads as false and `notifyUsers()` runs without the email.
The line is older than
b0be24e79b (2023-11-08), which moved it. The panel's form always posts
the key, `sendEmail=` while the box is unticked.
Code read 2026-12-25, lib/pkp f8d3de8bd3. Live-probed 2026-10-23 (Rule 19; A20), OJS, OMP and
OPS `main` and OJS `stable-3_5_0`, two runs each on PKP's default
dataset with "Enable announcements" ticked by `rvaca`: `POST
{journal}/api/v1/announcements` as `rvaca` with a title, short
description and text and no `sendEmail` answered 200 with the record,
and the server log gained `PHP Warning: Undefined array key "sendEmail"
in …/lib/pkp/api/v1/announcements/PKPAnnouncementController.php`; the
screen's own "Add Announcement" beside it logged nothing; the
announcement's page, signed out and as `rvaca`, showed its title, date
and text and logged nothing.
Live-probed 2026-12-25 (Rule 19; A20): an add without `sendEmail` queued one
job, everyone was notified and nobody mailed, and the log gained the warning;
the next add, with `sendEmail` true, mailed everyone; with `false` or `true`
no warning. The same add to `index/api/v1/announcements` as the Site
Administrator: 200, the warning, no job.
Issue report: [pkp-e2e#1070](https://github.com/pkp/e2e/issues/1070) ([docs/issues/U12-A20-api-announcement-add-logs-warning.md](../../../../docs/issues/U12-A20-api-announcement-add-logs-warning.md)).

<a id="fn-f-a22"></a>
**f-a22 — A22 evidence.** `Announcement::imageUrl()`, which
`announcement_summary.tpl` and `announcement_full.tpl` print, picks the
folder with `$this->hasAttribute('assocId')`, true for a site
announcement too (the schema casts declare `assocId`), and passes its
`null` to `PublicFileManager::getContextFilesPath()`: typed `int` on OMP
and OPS, so PHP throws a `TypeError`; untyped with an `(int)` cast on
OJS, so the address points at `public/journals/0/announcements/`. The
save stores the file where it belongs, `public/site/announcements/{id}.png`
(`storeTemporaryFile()` tests `$this->assocId`), and no `journals/0`
folder exists. 3.4's `getImageUrl()` tested `getAssocId()` and used
`getSiteFilesPath()` for the site (code). Since commit c9cda06979
(Vitalii Bezsheiko, committed 2024-09-30) in pkp/pkp-lib#10382 for
#10328, the Eloquent rewrite of announcements; the same folder test as
`deleteImage()` in A12. A one-line fix:
`$this->assocId ? getContextFilesPath($this->assocId) : getSiteFilesPath()`.
Code read 2026-12-25, lib/pkp f8d3de8bd3.
Live-probed 2026-10-29 (Rules 15, 16; A22), OJS, OMP and OPS
`stable-3_5_0` (lib/pkp a6ed3df00a), two full
runs and two runs of the home page's order each, on PKP's default
dataset with a second journal, press or server made on screen, as
`admin` and signed out: Site Settings › Announcements with "Enable
announcements" ticked and "Display on Homepage" 3; two site
announcements added (POST 200), one without a picture and one with a
PNG, stored as `{uploadName: "{id}.png"}`. On OMP and OPS GET
`/index.php/index/en` (the picture announcement newest),
`/index.php/index/en/announcement`, `…/announcement/view/{id}` of the
picture announcement, and `/index.php/index/en/index` after signing in
as `admin`, each answered 500 with an empty page, logging
`PHP Fatal error: Uncaught TypeError: APP\file\PublicFileManager::getContextFilesPath(): Argument #1 ($contextId) must be of type int, null given, called in …/lib/pkp/classes/announcement/Announcement.php on line 278`;
the plain announcement's page answered 200. On OJS the same pages
answered 200 and printed the picture as
`/public/journals/0/announcements/{id}.png?…` with an empty `alt`,
which answered 404. With a newer announcement without a picture added,
the home page answered 200 on all three apps, listing the older ones as
titles, and the Announcements page still answered 500 on OMP and OPS.
The site's list panel showed only titles with "View", "Edit" and
"Delete".
Live-probed 2026-12-25 (Rule 16; A22): the same pages answered 500 on OMP
and OPS and opened on OJS without the picture; the site's home page answered
again once a newer announcement had none, and every page once the announcement
was deleted. An ordinary Chrome drew its own error page for the empty answer
("This page isn't working", "HTTP ERROR 500"); a headless one draws an empty
tab. On OMP `GET /index.php/{press}` answered 500 for a press with
announcements off (three runs) and for one with them on and no number (two
runs), and 200 for one with its own number. The announcement's "Edit" panel
shows the picture.
Issue report: [pkp-e2e#1077](https://github.com/pkp/e2e/issues/1077) ([docs/issues/U12-A22-site-announcement-picture-breaks-site-pages.md](../../../../docs/issues/U12-A22-site-announcement-picture-breaks-site-pages.md)).

<a id="fn-f-a24"></a>
**f-a24 — Rule 10 and A24 evidence.** `frontend/pages/announcement.tpl`
includes `frontend/components/breadcrumbs_announcement.tpl` with
`currentTitle=$announcement->getLocalizedData('title')|escape`, and
the component prints `{$currentTitle|escape}`, so the title is escaped
twice there; the heading, the summaries and the home page block escape
it once. The first escape came with "Escape announcement titles"
(2023-09-15; lib/pkp 909d50fe14) and stayed through the announcements
rewrite c9cda06979 (pkp/pkp-lib#10328). Code read 2026-12-25, lib/pkp f8d3de8bd3. First seen 2026-12-01 on OJS `stable-3_5_0` (39e61ecc49),
PKP's default dataset, with the Default theme. Live-probed 2026-12-02
(Rule 10; A24), OJS, OMP and OPS `main` (ojs 1ecda99591, omp 66cea36c7,
ops aa1971d626, lib/pkp 371581be02), two runs each, on scratch
contexts, signed out, as a Reader and as the manager: an announcement
added on screen as "Call for papers & reviewers", with a picture, and
one seeded as `Deadline <June> "final" & 'firm'` (both stored as
typed) showed the crumbs
`Home / Announcements / Call for papers &amp; reviewers` and
`Deadline &lt;June&gt; &quot;final&quot; &amp; &#039;firm&#039;` on
screen, the page source holding
`<span aria-current="page">Call for papers &amp;amp; reviewers</span>`;
"Plain notice" read as typed. The heading, the browser title ("Call for
papers & reviewers | {journal}"), the Announcements page's title links
and "Read more about {title}", and the home page block's links printed
both titles as typed. No server error, page error or browser dialog.
Live-probed 2026-12-25 (A24): the same, signed out, as a Reader and as the
manager, and on the site's own announcement.
Issue report: [pkp-e2e#1137](https://github.com/pkp/e2e/issues/1137) ([docs/issues/U12-A24-announcement-breadcrumb-title-html-codes.md](../../../../docs/issues/U12-A24-announcement-breadcrumb-title-html-codes.md)).

<a id="fn-f-a25"></a>
**f-a25 — A25 evidence.** Live-probed 2026-12-25 (Fields "Short
Description", "Introduction"; A25), typed at 120 ms a key: "Plain " in the
box, "Bold" pressed, "more words" typed: the box's source read
`<p>ore wordsPlain <strong>m</strong></p>`; "Italic", "Superscript" and Ctrl+B the
same, in the settings tab's "Introduction" too. Right: typing with no button
pressed, an empty box, a text selected first, "Bullet list". The jumbled text
was read in the box and not saved. The cause is not proven; a lead from the
code is the editor's Vue wrapper (`bindModelHandlers` in
`@tinymce/tinymce-vue`), which writes the value back into the editor while a
person types. The box is shared with other forms, none of which was driven.

<a id="fn-f-a26"></a>
**f-a26 — A26 evidence.** Live-probed 2026-12-25 (Fields "Short
Description", "Announcement"; A26): the panel indented the quote and stored
`<blockquote>`; the Announcements page and the announcement's own page
printed `<p>` alone, with every other format of the toolbar in place. Code
read 2026-12-25: `strip_unsafe_html` keeps what `allowed_html` in the
configuration file lists, and `config.TEMPLATE.inc.php` lists no
`blockquote`.

<a id="fn-f-a27"></a>
**f-a27 — A27 evidence.** Live-probed 2026-12-25 (Rule 4a; A27), with 61
announcements on a journal and 31 on the site: "2" pressed under the list, page
2 showed thirty rows and no controls, and none after an edit or a visit to
"Announcement Types"; after a reload page 1 had them again; "3" showed one row,
and once it was deleted "No items found."; a search with sixty hits lost them
on its own page 2. The list's request with `offset=30` answered `itemsMax` 0
beside thirty items. Code read 2026-12-25, lib/pkp f8d3de8bd3:
`PKPAnnouncementController::getMany()` calls `count()` on the query that
already carries the limit and the offset, and `AnnouncementsListPanel.vue`
shows `Pagination` only while there is more than one page.

<a id="fn-f-a28"></a>
**f-a28 — A28 evidence.** Live-probed 2026-12-25 (Rule 13; A28): the save with
the removed type answered 500 to `POST {journal}/api/v1/announcements` (the
foreign key on `announcements.type_id`), and nothing was stored; the edit and
the delete of an announcement deleted with the type were answered "The
announcement you requested was not found.". The panel's types and the list's
rows are the page's own data, read when it loads (note c).

<a id="fn-f-a29"></a>
**f-a29 — A29 evidence.** Live-probed 2026-12-25 (Rule 14; Side effects; A29),
on contexts with French primary and English beside it. Jobs run with
`php lib/pkp/tools/jobs.php run`: the three links went to `/en/…` addresses,
whether the manager had posted from English screens or French ones; the
install's own language is English, and whether that decides was not separated.
With `job_runner = On`, as `config.TEMPLATE.inc.php` ships it (the test
installs have it off): `/fr_CA/…` when posted from French screens, `/en/…` from
English ones. The mail was in French each time, but for A14's sentence on OMP
and OPS. On a context with one language the links carry no language.

<a id="fn-f-omp2"></a>
**f-omp2 — OMP2 evidence.** OMP's `pages/index/IndexHandler.php` calls
`_setupAnnouncements($journal ?? $request->getSite(), …)` with `$journal`
undefined on a press, so the site's announcements are assigned first, and
the later `_setupAnnouncements($press, …)` replaces them only when the
press has both `enableAnnouncements` and `numAnnouncementsHomepage`; OJS
and OPS pass their own defined `$journal` / `$server`. Code read 2026-12-25, lib/pkp f8d3de8bd3, omp 2b54ca034. Seen in the OMP suite's serial run of 2026-09-17 (scenario 6):
the scratch press's home page (announcements on, no count; the site on
with a count of 1) carried one `section.cmp_announcements` headed
"Announcements" with "Site maintenance on Sunday", its date, "Sunday
morning." and "Read More", the links to `{press}/announcement/view/{id}`,
plus "Skip to announcements". Confirmed 2026-09-17 on two fresh presses:
the press with no count carried one block, the site's "Site-only notice",
linked at `{press}/announcement/view/{id}`; the press with a count of 2
carried its own "Press with count" alone; the site's home page the site's;
the site restored to off after (`index/announcement` 404 again).
Live-probed 2026-12-25 (Rules 2, 11; Settings bullet 3; OMP2), on copies of
the install with the site's number at 1, 2 and 3: a press with announcements
never ticked, off with a number and an announcement of its own, on with no
number and on with 0 each carried the site's block, listing as many as the
site's number; one with its own number did not. The links answered 404 with the
press's announcements off and its own list with them on. OJS and OPS carried
none in any of these states.
Issue report: [pkp-e2e#764](https://github.com/pkp/e2e/issues/764) ([docs/issues/U12-OMP2-press-home-shows-site-announcements.md](../../../../docs/issues/U12-OMP2-press-home-shows-site-announcements.md)).


## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Announcements settings tab (journal) | `management/settings/website#setup/announcements` | AFFM-036 |
| Announcements page (journal): list, search, add, view, edit, delete | `management/settings/announcements#announcements` | AFFM-129, AFFM-130, AFFM-131, AFFM-132, AFFM-133 |
| Announcement Types tab (journal) | `management/settings/announcements#announcementTypes` | AFFM-134, AFFM-135, AFFM-136 · GRID-007 |
| Site Settings › Announcements (settings, list, types) | `index/admin/settings#announcements` | AFFM-225, AFFM-226, AFFM-227 |
| Add / edit side panel | the panel of the two pages above | VUE-092 |
| Public Announcements page | `{journal}/announcement` (site: `index/announcement`) | AFFR-028 · ROUTE-004 |
| Announcement summary and "Read More" | on the page above and the home page | AFFR-029 |
| Home page block | `{journal}/` (site: `index/`) | AFFR-030 |
| Announcement page | `{journal}/announcement/view/{id}` | AFFR-031 · ROUTE-004 |
| Header item, skip link, breadcrumb, "Edit" link | every public page | AFFR-004, AFFR-005, AFFR-006, AFFR-010, AFFR-014, AFFR-016 |
| Announcements API | `api/v1/announcements` at journal or site scope (list, get, add, edit, delete). A journal announcement's `_href` points at the site's address, which refuses it; the journal's own address for it answers ([A19](#a19)). The panel reads neither. | API-008 |
| Announcement record | — | SET-002 |
| "New Announcement" email | the mail catcher | MAIL-001 |
| New-announcement notification and its job | — | NOTIF-008 · JOB-014 |
| Announcement feed block and feeds {OJS} | the sidebar; `gateway/plugin/AnnouncementFeedGatewayPlugin/{atom,rss,rss2}` | AFFR-095 · PLUG-007 |

## Reference — code anchors

- Public pages: `lib/pkp/pages/announcement/AnnouncementHandler.php`;
  `lib/pkp/pages/index/PKPIndexHandler.php` (`_setupAnnouncements`);
  `lib/pkp/templates/frontend/pages/announcements.tpl`, `announcement.tpl`;
  `lib/pkp/templates/frontend/objects/announcement_summary.tpl`,
  `announcement_full.tpl`, `announcements_list.tpl`;
  `lib/pkp/templates/frontend/components/announcements.tpl`,
  `breadcrumbs_announcement.tpl`, `editLink.tpl`; each app's
  `templates/frontend/pages/index*.tpl`, `components/skipLinks.tpl`.
- Management: `lib/pkp/pages/management/ManagementHandler.php`
  (`announcements`, `authorize`, `website`);
  `lib/pkp/templates/management/announcements.tpl`, `website.tpl`;
  `lib/pkp/pages/admin/AdminHandler.php` (`settings`,
  `getAnnouncementsListPanel`, `siteSettingsAvailability`);
  `lib/pkp/templates/admin/settings.tpl`;
  `lib/pkp/classes/template/PKPTemplateManager.php` (the side menu).
- Forms and panel: `lib/pkp/classes/components/forms/announcement/PKPAnnouncementForm.php`;
  `lib/pkp/classes/components/forms/context/PKPAnnouncementSettingsForm.php`;
  `lib/pkp/classes/components/listPanels/PKPAnnouncementsListPanel.php`;
  `lib/ui-library/src/components/ListPanel/announcements/AnnouncementsListPanel.vue`,
  `AnnouncementsEditModal.vue`; `lib/ui-library/src/utils/dateUtils.js`.
- Model and API: `lib/pkp/classes/announcement/Announcement.php`,
  `Repository.php`, `AnnouncementType.php`, `AnnouncementTypeDAO.php`;
  `lib/pkp/schemas/announcement.json`; `lib/pkp/api/v1/announcements/PKPAnnouncementController.php`;
  `lib/pkp/classes/middleware/HasRoles.php`.
- Types grid: `lib/pkp/controllers/grid/announcements/AnnouncementTypeGridHandler.php`,
  `AnnouncementTypeGridRow.php`, `form/AnnouncementTypeForm.php`;
  `lib/pkp/templates/controllers/grid/announcements/form/announcementTypeForm.tpl`.
- Notification and mail: `lib/pkp/jobs/notifications/NewAnnouncementNotifyUsers.php`;
  `lib/pkp/classes/notification/managerDelegate/AnnouncementNotificationManager.php`;
  `lib/pkp/classes/notification/NotificationSubscriptionSettingsDAO.php`;
  `lib/pkp/classes/mail/mailables/AnnouncementNotify.php`;
  `lib/pkp/registry/emailTemplates.xml` (`ANNOUNCEMENT`); each app's
  `locale/en/emails.po`, `locale/en/manager.po`, `locale/en/locale.po`.
- Navigation: `lib/pkp/classes/services/PKPNavigationMenuService.php`
  (`NMI_TYPE_ANNOUNCEMENTS`); each app's `registry/navigationMenus.xml`.
- Feed (OJS): `plugins/generic/announcementFeed/AnnouncementFeedPlugin.php`,
  `AnnouncementFeedBlockPlugin.php`, `AnnouncementFeedGatewayPlugin.php`,
  `AnnouncementFeedSettingsForm.php`, `templates/{atom,rss,rss2,block,settingsForm}.tpl`,
  `settings.xml`; `pages/gateway/GatewayHandler.php`.
- Context deletion: `lib/pkp/classes/services/PKPContextService.php` (`delete`).
