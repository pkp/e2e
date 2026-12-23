---
name: navigation-menus-and-site-chrome
status: verified
---

# Navigation menus & site chrome

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Every page of a journal sits inside a frame that lets people find their
way: on the public pages, the header with the journal's name, the primary
navigation menu, "Search" and the user menu, and below the content the
footer, with breadcrumbs, page links and skip links in between; on the
editorial screens, the editorial header and the side menu (GLOSSARY
"Header, editorial header, side menu"). A Journal Manager decides what the
two header menus hold on Settings › Website › "Setup" › "Navigation":
which menus exist, which area of the header each fills, and which items,
in what order and nesting, each carries; the Site Administrator has the
same tab for the site's own pages. Every visitor, signed in or not, then
moves around the journal through that frame. This spec owns the menus,
their items and the frame; the pages the entries open belong to their
own features. <sup>a</sup>

## Actors & permissions

"Whoever opens the Settings pages" means the manager-level roles with
"Permit changes to Settings", as
[→ settings access](U07-journal-identity-and-about-pages.md#settings-access)
defines them, together with *manager-level roles* (on a journal the
Journal Manager, the Editor and the Production Editor). Readers need no
account.
<sup>b</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Open Settings › Website › "Setup" › "Navigation" and add, edit or delete the journal's menus and items** (Rules 1, 3–14) | • whoever opens the Settings pages; nobody else: every other role has no "Settings" in the side menu and gets the access-denied page at the Settings address<br>• a manager-level role without "Permit changes to Settings" is refused the tab the same way <sup>b</sup> <sup>v1</sup> |
| **Add, edit or delete the site's menus and items** (Administration › "Site Settings" › "Site Setup" › "Navigation", Rule 1b) | • the Site Administrator, except while the site hosts exactly one journal: the side tab is then not offered<br>• there, menus and items are added and removed as on a journal, and a menu's "Edit" opens its window (Rule 1b) <sup>c</sup> |
| **See the public header, the footer, breadcrumbs, page links and skip links** (Rules 15–24) | • any visitor, signed in or not, on any public page of a journal or of the site but those of Rule 15d; a journal closed to signed-out visitors sends them to Login first ([Journal identity & about pages](U07-journal-identity-and-about-pages.md), Rule 22) <sup>d</sup> |
| **Use the public user menu** (Rules 18–19) | • signed out: "Login", and "Register" while the journal accepts registrations<br>• signed in: the username, "Dashboard", "View Profile", "Logout"<br>• "Administration": the Site Administrator only<br>• where "Dashboard" leads depends on the role, Rule 19; a Section Editor is sent to the Profile page [A2](#a2) <sup>e</sup> |
| **See and follow the "Edit" shortcut on a public page** (Rule 25) | • a signed-in user holding a manager-level role in that journal<br>• nobody else, a Site Administrator without a manager-level role in the journal included <sup>f</sup> |
| **Use the editorial header** (Rules 27–28) | • any signed-in user on an editorial screen, whatever their roles, including a user with no role in that journal <sup>g</sup> |
| **Switch journals from the editorial header** (Rule 29) | • the Site Administrator: every other journal on the site, enabled publicly or not<br>• any other user: the other journals where they hold a role; one that is not enabled publicly (its "Enable this journal to appear publicly on the site" unticked, [Hosted journals](U59-hosted-journals.md)) only while they hold a manager-level role there<br>• in both cases a journal with the current journal's name is left out ([A21](#a21))<br>• with no other journal to offer, the control is absent <sup>g</sup> |
| **See the side menu** (Rule 30) | • a signed-in user holding at least one role in the journal; each entry's own condition is in Rule 30's table; a user none of whose entries shows ({OJS} the Subscription Manager while payments are off) sees no side menu<br>• the Site Administrator holding Reader alone in the journal: the manager's side menu, with an "Error" window on the editorial pages that open for them (Rule 30a; [A22](#a22))<br>• a user with no role in the journal (on a preprint server, until they open "Make a Submission", Rule 30c), and every user on the site's own editorial screens (Administration): no side menu <sup>h</sup> <sup>v13</sup> |

## Fields & validation

**The "Navigation" tab** (Settings › Website › "Setup" › "Navigation"; the
site's: Administration › "Site Settings" › "Site Setup" › "Navigation")
holds two tables, one under the other. Each row has a "Settings" arrow at
its left that reveals "Edit" and "Remove" under the row. <sup>i</sup>

| Table | Columns | Above the table | Empty |
|-------|---------|-----------------|-------|
| "Navigation" (the menus) | "Title" (the menu's title, itself a link that opens the menu's "Edit" window), "Navigation Menu Items" (the titles of the items the menu holds, separated by commas) | "Add Menu" | "No Navigation Menus" |
| "Navigation Menu Items" (every item of the journal, whether a menu holds it or not) | "Title" | "Add item" | "No Navigation Menu Items" |

**The menu window**, opened from the right by "Add Menu" (headed "Add
Menu") or by a menu's "Edit" or title (headed "Edit"), with "Cancel" and
"Save" at its foot: <sup>j</sup> <sup>v2</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Title" | yes | One line of plain text, the same in every language; the box stops accepting characters after 255. Empty: "This field is required." under the box. Spaces alone: not saved, with "The title is required" at the top right. The title of another menu of the same journal: not saved, with "This title already exists for another navigation menu." at the top right (below the table). The same title in other letter case ("primary navigation menu") is saved as a second menu ⚠ [A10](#a10) <sup>j</sup> <sup>v2</sup> |
| "Active Theme Navigation Areas" | no | A list with "Select a navigation area" under it: "None", then the areas of the active theme ("primary" and "user" on the default theme). Default "None" for a new menu. An area another menu of the journal already fills: not saved, with "A navigation menu is already assigned to this area." at the top right (below the table). What the area does: Rule 8 <sup>j</sup> <sup>v2</sup> |
| "Assigned Menu Items" and "Unassigned Menu Items" | no | Two panels side by side; the first is the menu, top to bottom, the second every item of the journal the menu does not hold. Arranging: Rules 5–7 <sup>k</sup> |

An empty "Title" is refused in the window before anything is sent. A
title of spaces alone, or a title or an area already in use, leaves the
window open and stores nothing, and shows its reason at the top right,
over the window, as a notice that goes after about five seconds; nothing
shows inside the window, no box is marked, and "Save" can be pressed
again at once. With both the title and the area in use, one notice
carries both sentences: "This title already exists for another
navigation menu. A navigation menu is already assigned to this area.".
<sup>j</sup> <sup>v2</sup>

**The item window**, opened by "Add item" (headed "Add item") or by an
item's "Edit" (headed "Edit"), with "Save" at its foot and no "Cancel":
it is left by the back arrow at its top (Rule 11). The boxes after
"Navigation Menu Type" depend on the type chosen. <sup>l</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Title" | yes, in the journal's primary language | Plain text, one box per form language; the box stops accepting characters after 255. Empty in the primary language: "This field is required." under the box. Spaces alone: not saved, with "The menu item title is required. (English)", naming the primary language, at the top right. How titles follow languages: Rule 12 <sup>l</sup> |
| "Navigation Menu Type" | yes | A list starting with "Choose a type..." and then the types of the table below. The line under the list reads "Select a Navigation Menu Type or Custom to make your own" and, once a type is chosen, that type's one-line description ("Link to the page displaying your announcements." for "Announcements"). Set back to "Choose a type...", the line keeps the last type's description ⚠ [A12](#a12). Left at "Choose a type...": not saved, with "Please select a navigation menu type." at the top right (below the table) <sup>l</sup> <sup>td2</sup> |
| "Path" (type "Custom Page") | yes | Letters, digits and ".", "/", "-", "_" only. A path with other characters ("my page"): not saved, with "The path field must contain only alphanumeric characters plus '.', '/', '-', and '_'." at the top right; the path of another item of the journal: not saved, with "This path already exists for another navigation menu item." at the top right (below the table). Under it: "This page will be accessible at: {address}… where %PATH% is the path entered above. Note: No two pages can have the same path. Using paths that are built into the system may cause you to lose access to important functions." <sup>l</sup> |
| "Content" and "Preview" (type "Custom Page") | no | The page's formatted text, per language, and a button that opens the unsaved page in a new browser tab. The page itself is *Custom pages & blocks*'s <sup>l</sup> |
| "URL" (type "Remote URL") | yes, in the primary language | One box per form language, up to 255 characters. A box that does not hold a full web address ("https://…"; "pkp.sfu.ca" is not one): not saved, with "A URL must be provided" at the top right (below the table). A full address with an accented letter ("https://bücher.example/"), or with a space before or after it, is refused the same way, and so is an address inside the journal ("/about"). A box of another language may stay empty <sup>l</sup> <sup>td2</sup> |
| "Select Series" / "Select Category" {OMP} (types "Series" and "Category") | yes | A list of the press's series, or of its top-level categories, under "Please select the series to which you would like this menu item to link." ("…the category…") <sup>l</sup> |

An empty "Title", "Path" or "URL" is refused in the window before anything
is sent, with "This field is required." under the box. Every other refusal
above (a "Title" of spaces alone, no type, a "Path" with other characters or
already used, a "URL" that is not accepted) leaves the window open and
stores nothing, and shows its reason at once at the top right, over the
window, as a notice that goes after about five seconds. Nothing shows inside
the window and no box is marked. <sup>l</sup> <sup>td2</sup>

**The item types**, as "Navigation Menu Type" lists them; the last column
is the text the menu window's eye icon opens (Rule 7), "—" where the
window shows no eye. No type leads to the home page. On a press or preprint server the page names follow
GLOSSARY Part II, but the notices, the "About" type's description ("Link
to a page displaying the About the Journal content in Settings >
Journal") and the warning of Rule 7b read as on a journal, "About the
Journal" and "Settings > Journal" included, and a preprint server's
"Archives" type is described as "Link to your issue archive."
⚠ [A13](#a13). <sup>m</sup> <sup>v7</sup>

| Type | The item opens | The item shows | Notice in the menu window |
|------|----------------|----------------|---------------------------|
| "Custom Page" | the item's own page, at the journal's address followed by the "Path" | always | — |
| "Remote URL" | the typed "URL", in the same browser tab | always | — |
| "About" | the "About the Journal" page | always, even with the "About the Journal" text empty | "This link will only be displayed if you have filled out the About the Journal section under Settings > Journal." ⚠ [A5](#a5) |
| "Editorial Masthead" | the "Editorial Masthead" page | always | — |
| "Submissions" | the "Submissions" page | always | — |
| "Announcements" | the Announcements page | while announcements are on (Settings bullet 1) | "This link will only be displayed if you have enabled announcements under Settings > Website." |
| "Login" | the Login page | signed out | "This link will only be displayed when the visitor is not logged in." |
| "Register" | the Register page | signed out, while the journal accepts registrations (Settings bullet 5) | "This link will only be displayed when the visitor is not logged in." |
| "Dashboard" | Rule 19 | signed in | "This link will only be displayed when the visitor is logged in." |
| "View Profile" | the Profile page | signed in | "This link will only be displayed when the visitor is logged in." |
| "Administration" | the Administration page | signed in as the Site Administrator | "This link will only be displayed when the visitor is logged in." |
| "Logout" | signs the visitor out ([Login & sessions](U01-login-and-sessions.md)) | signed in | "This link will only be displayed when the visitor is logged in." |
| "Contact" | the "Contact" page | while the principal contact's "Name" or the "Mailing Address" is filled; the "Contact" tab refuses an empty "Name" ("This field is required."), so the item always shows (Settings bullet 3) | "This link will only be displayed if you have filled out the Contact information under Settings > Contact." ⚠ [A6](#a6) |
| "Search" | the Search page | always | — |
| "Privacy Statement" | the "Privacy Statement" page | while the journal has a privacy statement (Settings bullet 4) | "This link will only be displayed if you have entered a privacy statement under Settings > Workflow > Submissions." [A6](#a6) |
| "Current Issue" {OJS} | the current issue | unless "Publishing Mode" is set to not publish online (Settings bullet 2) | — |
| "Archives" {OJS OPS} | the issue archive; on a preprint server the list of preprints | on a journal, unless "Publishing Mode" is set to not publish online (Settings bullet 2); on a preprint server always ⚠ [OPS2](#ops2) | — |
| "Subscriptions" {OJS} | the page describing the journal's subscriptions | while payments are enabled and set up (Settings bullet 6) | "This link will only be displayed if payments are enabled under Settings > Distribution > Payments." <sup>v6</sup> |
| "My Subscriptions" {OJS} | the visitor's own subscriptions; the journal's home page while the journal has no subscription type | signed in, while payments are enabled and set up and the journal requires subscriptions | "This link will only be displayed when a visitor is logged in." <sup>v6</sup> |
| "Catalog", "New Releases" {OMP} | the catalog; its new releases | always | — |
| "Series", "Category" {OMP} | the chosen series' or category's page | while that series or category exists (once it is deleted: Rule 14c); the types are offered only while the press has one | — |

## Rules & state

**Where menus are managed**

1. **The Navigation tab.** A journal's menus and items live on Settings ›
   Website › "Setup" › "Navigation" (Fields). Each journal has its own
   set; changing one journal's leaves every other journal's as it was.
   <sup>i</sup>
   - 1b. **The site's own.** The site has a separate set for its own
     pages (the site's home page and its site-level Login and Register
     pages), on Administration › "Site Settings" › "Site Setup" ›
     "Navigation", with the same tables. The side tab is not offered
     while the site hosts exactly one journal (a test install gains it
     with its first scratch journal). A site with no journal offers it
     too (not seen on the test installs: each always hosts the seeded
     journal). <sup>c</sup>
     - There, "Add Menu" opens the window headed "Add Menu", as on a
       journal (Fields): "Title" (required), "Active Theme Navigation
       Areas" with "None", "primary" and "user", a blank "Assigned Menu
       Items", "Unassigned Menu Items" listing the site's items, then
       "Cancel" and "Save". "Save" with a title closes the window, shows
       "Navigation menu was successfully added" and lists the new menu. A
       site menu's "Edit" opens the window headed "Edit" with its title
       filled in and its items under "Assigned Menu Items"; for the
       installed "User Navigation Menu", which holds every site item,
       "Unassigned Menu Items" is blank. <sup>v15</sup>
     - The item window works as on a journal (Fields), "Navigation Menu
       Type" listing types with no site page too ⚠ [A14](#a14).
       <sup>td9</sup>
2. **What a new journal has.** Two menus and the items below (seventeen
   on a journal, sixteen on a press or preprint server), each under its
   installed title in the visitor's language while that language is one
   of the journal's "Forms" languages (Rule 12): <sup>n</sup>
   <sup>td4</sup> <sup>v3</sup>
   - "Primary Navigation Menu", in the area "primary": on a journal
     "Current", "Archives", "Announcements", "About"; on a press
     "Catalog", "Announcements", "About"; on a preprint server
     "Announcements", "Archives", "About". Under "About": "About the
     Journal", "Submissions", "Editorial Masthead", "Privacy Statement",
     "Contact".
   - "User Navigation Menu", in the area "user": "Register", "Login" and
     an item titled with the signed-in user's username, with "Dashboard",
     "View Profile", "Administration" and "Logout" under it.
   - "Search", held by no menu.

   The site starts with the "User Navigation Menu" and its seven items
   alone: no primary menu and no "Search" item.

**Menus**

3. **The "Navigation" table.** It lists the journal's menus as Fields
   describes, in no fixed order. <sup>i</sup> <sup>td5</sup>
   - 3a. **The items cell.** The "Navigation Menu Items" column names
     every item the menu holds, nested ones included, in no fixed order
     and with nothing to show which item sits under which; the username
     item reads as the viewing manager's own username. On a new journal
     the cells name these items, separated by commas: <sup>v3</sup>
     - "Primary Navigation Menu": "Current", "About the Journal",
       "Submissions", "Archives", "Announcements", "Editorial Masthead",
       "Privacy Statement", "About", "Contact" (press: "Catalog", "About
       the Press", "Submissions", "Announcements", "About", "Editorial
       Masthead", "Privacy Statement", "Contact"; server:
       "Announcements", "About the Server", "Submissions", "Archives",
       "About", "Editorial Masthead", "Privacy Statement", "Contact").
     - "User Navigation Menu": "Dashboard", "Register", "View Profile",
       "Login", {username}, "Administration", "Logout".

     Once a manager has rearranged a menu in its window (Rule 5), its
     cell reads in the menu's order, each item followed by the items
     under it. <sup>v3</sup>
   - 3b. **Stale until reloaded.** After an item is saved with a new
     title, or removed (Rules 11, 13), each menu's cell keeps the old
     titles, a removed item and its former sub-items included, until the
     page is reloaded ⚠ [A15](#a15).
4. **The menu window.** "Add Menu" opens the window with every item of
   the journal in "Unassigned Menu Items" and "Assigned Menu Items"
   blank; "Edit" opens it with the menu's items, in their order and
   nesting, on the left and the rest on the right. A panel that holds no
   item is blank, with no text in it. An item may sit in several menus:
   an item one menu holds is still offered on the right in every other
   menu. <sup>j</sup> <sup>k</sup> <sup>v4</sup>
   - 4a. **The number after a title.** In "Assigned Menu Items" the username
     item and "Dashboard" show the viewing manager's number of unread tasks
     after their title ("{username} 0", "Dashboard 0"); in "Unassigned Menu
     Items" they show the title alone. An item just dropped on the left
     shows its title alone until the menu is saved and opened again. On a
     journal with more than one language under "Forms" the username shows no
     number ([Notifications center & email
     preferences](U05-notifications-center-and-email-preferences.md#a15)
     A15), nor does it in the site's own window on a site with two
     languages; "Dashboard" shows it in both. <sup>v4</sup>
5. **Arranging.** Items move by dragging them, held anywhere on the item
   but its icons: from one panel to the other, up and down, and under an
   item of "Assigned Menu Items". While an item is dragged, each
   top-level item of "Assigned Menu Items" that has nothing under it
   shows an empty dashed slot below it; an item dropped in the slot sits
   under that item, but for the move of Rule 5d. <sup>k</sup>
   <sup>v5</sup>
   - 5a. **Two levels.** An item can sit under a top-level item, and
     nothing under an item that is itself under another: a nested item
     shows no slot. An item that has items under it can be dropped under
     another item, and its items then move up beside it, at the end of
     that item's list: "About" put under "Announcements" leaves
     "About", "About the Journal", "Submissions", "Editorial Masthead",
     "Privacy Statement" and "Contact" one below the other under
     "Announcements".
   - 5b. **Taking a branch out.** Dragging an item that has items under
     it to "Unassigned Menu Items" moves its items there too, each as an
     entry of its own at the end of the list.
   - 5c. **Mouse only.** The items cannot be reached or moved with the
     keyboard; a manager who does not use a mouse cannot arrange a menu
     ⚠ [A8](#a8).
   - 5d. **The slot right above.** An item moved straight up into the slot
     of the item right above it is not taken: the slot shows under the
     pointer, but the item goes back to its place. On a new journal or
     press "About" and the slot of "Announcements" are such a pair. The
     slot takes the item once it has been moved, still held, past another
     item and back. Items from "Unassigned Menu Items", and moves that
     pass another item on the way, are taken at once. <sup>v5</sup>
6. **Saving and leaving.** Nothing is kept until "Save". "Save" stores
   the title, the area and the arrangement, closes the window, shows
   "Navigation menu was successfully added" (or "Navigation menu was
   successfully updated") at the top right, and the table shows the
   change; the public header shows it from the next page load.
   <sup>j</sup> <sup>v2</sup> <sup>v8</sup>
   - 6a. **Leaving without saving.** What the window asks depends on how
     it is left and on what changed; whatever closes it stores nothing:
     <sup>v8</sup>
     - "Cancel" closes the window at once, changed or not, with no
       question.
     - The back arrow at the window's top ("Close"), the Escape key or a
       press beside the window closes it at once when nothing changed.
       After a chosen area, or a typed title whose box has been left, the
       browser's own box asks "The data on this form has changed. Do you
       wish to continue without saving?": "Cancel" keeps the window as it
       was, "OK" closes it.
     - With the caret still in "Title", only the back arrow asks. Escape
       or a press beside the window closes it at once and the typed title
       is lost; the browser's leave question then comes up when the page
       is left, though the window is closed.
     - An item dragged does not count as a change: when nothing else
       changed, the same three close the window at once, with no
       question, and the new arrangement is lost.
     - Right after a refused "Save" (a title or an area already in use)
       they close it at once too, as in the item window [A18](#a18),
       until the title is changed again and its box left.
     - Leaving the page while the window holds a chosen area, or a typed
       title whose box has been left, raises the browser's own leave
       question; with the caret still in "Title" it raises none. Once the
       window is closed, the page is left quietly, but for the lost title
       above.
   - 6b. **Enter does not save.** Enter in "Title" opens the notice of the
     first icon in the two panels (Rule 7) in place of saving; "OK" there
     returns to the window, the title still typed and nothing stored. With
     no icon in either panel, Enter saves the menu. <sup>v8</sup>
7. **The two icons on items.** Both panels mark items with icons, and
   pressing an icon opens a window headed "Notice" with an "OK" button.
   <sup>k</sup> <sup>v6</sup>
   - 7a. **The eye.** An item of a type that shows only under a condition
     carries a crossed-out eye; its notice is the type's text in the last
     column of the item types table (Fields).
   - 7b. **The warning.** In "Assigned Menu Items", an item that has
     items under it carries a red warning icon. The icon follows the
     arrangement on screen, saved or not: an item gains it as soon as
     another is dropped under it, and "About" dragged to "Unassigned Menu
     Items" loses it there. Its notice reads "When a menu item opens a
     submenu, it's link can not be followed on all devices. For example,
     if you have an "About" item which opens a submenu with "Contact" and
     "Editorial Masthead", the "About" link may not be reachable on all
     devices. In the default menu, this is handled by creating a second
     menu item, "About the Journal", which appears in the submenu." On a
     new journal "About" carries both icons in the "Primary Navigation
     Menu" window and the username item in the "User Navigation Menu"
     window; in the other menu's window, where it waits under "Unassigned
     Menu Items", each carries the eye alone.
8. **The area decides where a menu shows.** A menu shows only while it
   fills an area of the header: "primary" is the row of links across the
   top of every page, "user" the links at the top right (Rules 15 and 18).
   A menu left at "None" shows nowhere. An area no menu fills stays empty
   on every page: no links, and nothing put in their place. The areas
   offered are the active theme's (*Appearance & theming* owns the
   theme). <sup>j</sup> <sup>o</sup>
9. **Deleting a menu.** "Remove" opens a window headed "Remove": "Are you
   sure you wish to delete this item? This action cannot be undone." with
   "OK" and "Cancel". "OK" deletes the menu, shows "Navigation menu was
   successfully removed" and takes its row away. Its items stay in
   "Navigation Menu Items" and in any other menu that holds them; the
   area it filled is left empty (Rule 8). <sup>i</sup> <sup>td10</sup>

**Items**

10. **The "Navigation Menu Items" table.** It lists every item of the
    journal, each under the title the header would show the viewing
    manager (the username item under the manager's own username), in no
    fixed order. An item saved from its "Edit" window can move to a later
    place in the table. <sup>i</sup> <sup>td5</sup>
11. **Adding and editing an item.** "Save" in the item window, or Enter in
    its "Title", "Path" or "URL", stores the item, closes the window, shows
    "Navigation menu item was successfully added" (or "Navigation menu item
    was successfully updated") and the table shows the change. A new item
    belongs to no menu: it waits in every menu's "Unassigned Menu Items"
    until a manager drags it into one (Rule 5). A changed title or address
    shows in every menu that holds the item from the next page load.
    <sup>l</sup> <sup>td10</sup>
    - 11a. **Leaving the item window.** Closing the window asks whether
      or not anything was changed ⚠ [A18](#a18); the menu window asks only
      after a change (Rule 6a). <sup>l</sup>
      - The back arrow at the window's top ("Close"), the Escape key or a
        press beside the window opens the browser's own box "The data on
        this form has changed. Do you wish to continue without saving?":
        "Cancel" keeps the window, "OK" closes it and stores nothing.
      - Right after a "Save" refused with a notice at the top right, the
        same three close the window at once, with no box and nothing
        stored. A "Save" refused for an empty "Title" does not do this:
        closing still asks.
      - After such a notice the question comes back once a changed box has
        been left. With the caret still in the box, the back arrow asks,
        but Escape or a press beside the window closes the window at once
        and the text is lost.
      - Leaving Settings › Website while the window is open, even
        untouched (a typed address, a reload), raises the browser's leave
        question; it raises none right after such a notice, nor while the
        caret is still in the first box changed after it. With the window
        closed first, the page is left quietly.
12. **Titles and languages.** An installed item shows its installed
    title in the visitor's language when that language is ticked under
    "Forms" (Settings › Website › "Setup" › "Languages"). A language
    ticked under "UI" alone (French on the seeded journal) shows the
    primary language's titles, and the item window has no box for it;
    ticking it under "Forms" brings the installed titles at once. A
    menu's title is one text in every language. <sup>l</sup> <sup>td11</sup>
    - 12a. **Typed titles.** A typed title replaces the installed one in
      that language only: after the English title is changed, a visitor
      reading in French still sees the installed French title. Emptying a
      typed title in a language other than the primary one gives that
      language the installed title back. An item a manager created shows,
      in a language it has no title for, the primary language's title.
13. **Deleting an item.** "Remove" asks as for a menu (Rule 9); "OK"
    deletes the item, shows "Navigation menu item was successfully
    removed", and takes it out of every menu that held it. Items that
    sat under it in a menu leave that menu too and are offered again in
    its "Unassigned Menu Items". <sup>l</sup> <sup>p</sup> <sup>td10</sup>
14. **Where an item leads and when it shows.** Each type's destination and
    condition are in the item types table (Fields). <sup>m</sup>
    - 14a. **A hidden item hides its branch.** An item whose condition
      fails is left out of the header together with the items under it.
      An item whose sub-items are all hidden shows as a plain link, with
      no list under it.
    - 14b. **The item window never mentions the condition.** Its line
      under "Navigation Menu Type" gives the type's description only
      ("Link to the page displaying your announcements."); the condition
      is shown in the menu window alone (Rule 7a). With announcements off,
      the "Announcements" item is simply absent from the header.
      <sup>td12</sup>
    - 14c. **A deleted series or category** {OMP}. Its item is gone from
      the header from the next page load, and stays in "Navigation Menu
      Items". A "Series" item's "Edit" then shows another series as
      chosen, or "Choose a type..." when no series is left
      ([Catalog browse](U68-catalog-browse.md#a12)). <sup>m</sup>

**The public header**

15. **Layout.** Every public page of a journal but those of Rule 15d opens
    with the header: the skip links (Rule 22), the journal's logo or name,
    the primary menu, "Search" (Rule 17) and, at the top right, the user
    menu (Rule 18). <sup>d</sup> <sup>q</sup>
    - 15a. **Logo or name.** The header logo when one is set (*Appearance
      & theming*), otherwise the journal's name as text; either is a link
      to the journal's home page. The site's pages show the site's logo
      or name the same way, and the application's logo while the site has
      neither.
    - 15b. **Narrow windows.** In a narrow browser window the menus fold
      behind a button labelled "Open Menu", which shows and hides them.
      The label reads "Open Menu" in every language ⚠ [A7](#a7).
    - 15c. **The current page is not marked.** Neither menu marks the
      link that leads to the page shown, for screen readers or on
      screen. <sup>v9</sup>
    - 15d. **Pages without the frame.** Two kinds of public page have no
      header, skip links, menus, "Search", sidebar or footer: <sup>d</sup>
      - the bare "404 Not Found" page (Rule 26b);
      - the page a published item's file opens on, a PDF or an HTML file
        {OJS OMP}, a PDF {OPS}: it has only a bar with a return arrow, a
        title and, for a PDF, "Download". The title is the item's own;
        over a book's PDF {OMP} it is the file's name. The page an
        article's XML file opens on {OJS} has no bar either.
16. **Submenus.** A top-level item with shown items under it opens their
    list when pointed at, pressed or given Enter; focus alone does not
    open it, and Tab moves past a closed list. A screen reader announces
    the item as a link with a list. The item itself opens no page.
    <sup>q</sup> <sup>v9</sup>
    - Pointed at, the list shows only while the pointer stays on the item
      or the list.
    - Pressed, it opens and stays open after the pointer leaves, until the
      visitor presses the item again, presses elsewhere or presses Escape;
      while the pointer is still on the item, the list goes on showing. A
      list opened with Enter also closes when Tab moves past its last
      entry.
    - In a narrow window ("Open Menu" shown, Rule 15b) every list is shown
      open and the item still opens no page: pressing "About" or the
      username leaves the page as it was.
    - In a right-to-left language the list still opens rightwards from the
      item's left edge, so the first item's list runs past the right edge
      of the window ⚠ [A29](#a29). <sup>v16</sup>
17. **"Search".** On a journal's pages the header carries a "Search" link
    after the primary menu, except on the Search page itself; the site's
    pages have none. It opens the Search page
    ([Search](U15-search.md)). The "Search" item of Rule 2 is a separate
    thing: placed in a menu, it adds a second link. <sup>q</sup>
18. **The user menu.** It is the menu in the area "user" (Rule 8). On a
    new journal it shows, signed out, "Register" (while the journal
    accepts registrations, [Registration & account validation](U02-registration-and-account-validation.md),
    Rule 2) and "Login"; signed in, the user's username with a list
    under it: "Dashboard", "View Profile" (the Profile page,
    [User profile](U03-user-profile.md)), "Administration" (the Site
    Administrator only) and "Logout".
    While impersonating, "Logout" reads "Logout as {username}" ([Login &
    sessions](U01-login-and-sessions.md), Rule 15). Pressing the username
    opens that list; it leads nowhere itself, at any width (Rule 16).
    <sup>e</sup> <sup>v9</sup>
    - 18a. **"Administration".** It opens the
      [Administration page](U61-system-administration.md#administration-page)
      in the language of the page it was pressed on. From a journal with
      one interface language its address carries none, so
      [Languages & locales](U57-languages-and-locales.md) Rules 17a and
      18 pick the language: French after the site's pages were opened at
      a French address, though the journal's page is in English.
      <sup>e</sup>
19. **Where "Dashboard" leads.** <sup>e</sup> <sup>td13</sup>
    - 19a. **On a journal's pages.** For a user holding there a
      manager-level role, an assistant-level role, Reviewer or Author, or
      for the Site Administrator: the page that user lands on after
      signing in, the Dashboard, the reviewer dashboard or My Submissions
      ([→ landing](U22-my-submissions.md#landing)); a Site Administrator
      holding no role there but Reader is taken to its home page. For
      everyone else, the Profile page, and no number (Rule 19b): a Reader,
      {OJS} the Subscription Manager, and a Section Editor, who is sent
      there although the Dashboard is where they work ⚠ [A2](#a2).
    - 19b. **The count.** For the first group of 19a, the number of unread
      tasks follows only the username in a wide window, and only "Dashboard"
      in a narrow window's "Open Menu" list, as [Notifications center &
      email preferences](U05-notifications-center-and-email-preferences.md)
      (Rule 4) describes. A "Dashboard" item placed in the primary menu
      shows it in a wide window too. On a journal with more than one
      language under "Forms" the username carries none (Rule 4a).
      <sup>v9</sup>
    - 19c. **On the site's pages.** Every user's "Dashboard", the Site
      Administrator's included, opens the Profile page, the same page as
      "View Profile". Whether that is a journal's Profile page or the
      site's own follows [User profile](U03-user-profile.md) Rule 3.
      On the site's pages, in a narrow window's "Open Menu" list, the
      Site Administrator's "Dashboard" reads "Dashboard" followed by
      their number of unread tasks ("Dashboard 2", "Dashboard 0" with none), as on a
      journal's pages (Rule 19b); no other user's "Dashboard" does. In
      a wide window their number shows only on a "Dashboard" item placed
      in a site menu in the area "primary"; the user menu's item shows
      none there, as on a journal's pages, and no username on the site's
      pages carries one ⚠ [A27](#a27).

**Footer and page furniture**

20. **The footer.** Every public page but those of Rule 15d ends with the
    footer: the "Page Footer" text when the journal (or, on the site's
    pages, the site) has one (*Appearance & theming*), then the
    application's logo, a link to the page about the publishing software
    ([Journal identity & about
    pages](U07-journal-identity-and-about-pages.md), Rule 20). The logo is
    read to a screen reader as "More information about the publishing
    system, Platform and Workflow by OJS/PKP." ("…by OMP/PKP.", on a
    preprint server "More information about this system, Platform and
    Workflow by OPS/PKP."). Sidebar blocks sit beside the content on the
    same pages, message and access-denied pages included; which blocks, and
    where, is *Appearance & theming*'s. <sup>r</sup>
21. **The "Developed By" block.** Once a manager enables the plugin
    "\"Developed By\" Block" and places it in the sidebar (Settings bullet
    13), the sidebar of every public page (none on the pages of Rule 15d)
    holds a link "Open Journal Systems" ("Open Monograph Press", "Open
    Preprint Systems") to PKP's page about the application. Its heading,
    "Developed By", is read to screen readers only. <sup>s</sup>
22. **Skip links.** The first press of the Tab key on a public page with the
    header (Rule 15d) shows "Skip to main content"; each further press shows
    the next, in this order: <sup>t</sup>
    - "Skip to main navigation menu";
    - on the home page, "Skip to about the journal" ("Skip to about the
      press", "Skip to about the server") while "Show the journal summary
      on the homepage." ("Show the press summary on the homepage.", "Show
      the server summary on the homepage.") is ticked on Settings ›
      Website › "Appearance" › "Theme";
    - on the home page, "Skip to announcements" while it lists
      announcements ([Announcements](U12-announcements.md), Rule 11);
    - on the home page, "Skip to the current issue" {OJS} while the
      journal has a current issue;
    - "Skip to site footer".

    Following one moves the next Tab into that part of the page.
23. **Breadcrumbs.** Most pages under the header open with a trail:
    "Home", then "/" and the page's name. "Home" leads to the journal's
    home page (the site's, on the site's pages); the last step is the
    page itself and is not a link. Home pages have no trail, nor has a
    book's page {OMP} or a section's page {OPS}. Some pages add a step
    in between; each page's own feature says which. <sup>u</sup>
    - "Announcements" before an announcement.
    - On an article {OJS} and a preprint {OPS} the last step is its
      section's name ("Articles", "Preprints"), not its title; an article
      adds "Archives" and, when it is in an issue, that issue before it.
    - A subcategory's page shows its parent category before it.
24. **Page links.** A list longer than one page (the issue archive {OJS},
    the catalog and a series' page {OMP}, the list of preprints and a
    section's page {OPS}, a category's page) ends with "Previous", "{start}-{end} of
    {total}" and "Next"; "Previous" is left out on the first page and
    "Next" on the last, and a list that fits one page shows none of the
    three. How many entries make a page is the journal's "Items per page"
    (Settings bullet 14). <sup>v</sup> <sup>v10</sup>
25. **The "Edit" shortcut.** For the users of Actors row 5, pages whose
    text a manager writes in Settings carry a link "Edit", under the
    heading (on "Editorial History", under its first sentence; on
    "Submissions", beside each part's heading), which opens its target in
    the same window: <sup>f</sup>
    - on "About the Journal", "Editorial History", "Contact", the
      Information pages {OJS OMP}
      ([Journal identity & about pages](U07-journal-identity-and-about-pages.md),
      Rule 21) and each part of the "Submissions" page (*Submission
      intake configuration*): the Settings tab holding that text;
    - on the Announcements page ([Announcements](U12-announcements.md),
      Rule 9): the journal's "Announcements" page, with the tabs
      "Announcements" and "Announcement Types", which a manager-level role
      without the Settings pages opens too.

    The "Privacy Statement" and "Editorial Masthead" pages carry none. A
    screen reader hears "Edit" and then "Edit {part}" ("Open a new page
    to edit this information" on a press). The shortcut shows to a
    manager-level role even when that role cannot open the Settings pages
    ([Journal identity & about pages](U07-journal-identity-and-about-pages.md#a2)).
26. **Message pages and the access-denied page.** Pages that only tell
    the visitor something (a password reset sent, the refusal of a
    journal closed to registration) share one frame: the breadcrumb
    "Home" / {title}, the title as heading, the message, and a link back
    when there is somewhere to go back to ("Login", for example); what
    each says is its feature's. A completed registration shows
    "Registration complete" as heading and last trail step, "Thanks for
    registering! What would you like to do next?" and the links "Make a
    New Submission", "Edit My Profile" and "Continue Browsing". <sup>w</sup>
    - 26a. **The access-denied page** (GLOSSARY) uses the same frame
      with an empty heading and an empty last breadcrumb step ("Home /"),
      and its browser tab shows only the journal's name after a "|", or
      nothing on the site's pages. Below the heading it reads "The
      current role does not have access to this operation." and has no
      link back ⚠ [A3](#a3). <sup>w</sup> <sup>td14</sup> <sup>v11</sup>
    - 26b. **An address with no page.** An address the journal has no
      page for answers a bare page headed "404 Not Found", with an empty
      browser tab title and no header, sidebar or footer, so nothing on
      it leads back into the journal. A visitor gets it, signed in or
      not, for: <sup>td20</sup>
      - a path the journal does not have, including one under its About
        pages;
      - the Announcements page and an announcement's address while
        announcements are off;
      - a category that does not exist;
      - an article that does not exist {OJS};
      - a preprint or a section that does not exist {OPS}.

      A missing issue {OJS} or book {OMP} is answered otherwise: a
      signed-out visitor gets the Login page, and a signed-in user the
      access-denied page (Rule 26a) reading "Invalid issue requested!"
      ("An invalid published submission was specified.") in place of
      "The current role does not have access to this operation.". A series that does not exist {OMP} opens the
      "Catalog" page. Each of these pages has the full header, sidebar
      and footer.
    - 26c. **A journal's settings address at the site's level.** The
      address of a journal's Settings › Journal, Settings › Website or
      Institutions page with "index" in place of the journal's path (its
      "Path" under Hosted Journals) points at the site, not at any journal.
      Every signed-in user who opens it, the Site Administrator
      included, gets the access-denied page (Rule 26a) reading "No
      journal was found that matched your request." ("No press was
      found that matched your request."; on a preprint server "No server
      in context!" ⚠ [OPS4](#ops4)) in place of "The current role does
      not have access to this operation.". A signed-out visitor gets the
      site's Login page, and signing in there leads to the same page.
      <sup>td21</sup>

**The editorial header and side menu**

27. **The editorial header.** Every editorial screen opens with a dark bar,
    and every window that opens from the right repeats its right-hand
    part as a strip at its top. <sup>g</sup> <sup>td15</sup>
    - 27a. **Left.** The journals switcher (Rule 29), then the journal's
      name, a link to the journal's public home page. On the site's own
      editorial screens (Administration) the site's name stands there,
      a link to the site's home page; while the site has no name, "Open
      Journal Systems" ("Open Monograph Press", "Open Preprint Systems")
      stands in its place, as plain text, not a link.
    - 27b. **Right.** An "i" icon that opens the application's
      documentation (PKP's "Learning OJS" guide, "Learning OMP", "Learning
      OPS") in a new browser tab, the Tasks bell
      ([Notifications center & email preferences](U05-notifications-center-and-email-preferences.md),
      Rule 2) and the user's initials, which open the menu of Rule 28.
      The "i" icon shows no text and has no tooltip; a screen reader
      names it "Help" ("Aide" with the interface in French), in the dark
      bar and in the strip atop the Tasks window alike. <sup>v12</sup>
    - 27c. **Skip links.** The first press of the Tab key reveals "Skip to
      main content" and "Skip to main navigation menu". On a screen with
      no side menu (Administration, or the Profile page of a user with no
      role in the journal) the second does nothing: the focus stays on it.
28. **The initials menu.** Pressing the initials opens, top to bottom:
    <sup>g</sup>
    - "Change Language" with the journal's interface languages, the
      current one ticked, while it has more than one (*Languages &
      locales*);
    - while impersonating (the button then shows both users' initials),
      "You are currently logged in as {username}" with "Logout as
      {username}" ([Login & sessions](U01-login-and-sessions.md), Rule
      13);
    - "Edit Profile" ([User profile](U03-user-profile.md));
    - "Logout", which reads "Logout as {username}" while impersonating.

    Pressing the initials again closes the menu. The Escape key leaves
    it open ⚠ [A25](#a25). <sup>td19</sup>
29. **The journals switcher.** A sitemap icon, named "Journals" ("Presses",
    "Servers") to screen readers, opens the list of journals the user may
    switch to (Actors row 7), in the site's order, the one set on
    Administration › "Hosted Journals" › "Order"
    ([→ site order](U59-hosted-journals.md#site-order)). A journal that
    carries the current journal's name is left out of the list
    ⚠ [A21](#a21). <sup>g</sup> <sup>td16</sup>
    - 29a. **Where it lands.** <sup>v14</sup>
      - A user holding a manager-level role, an assistant-level role,
        Section Editor, Reviewer or Author in the chosen journal: that
        journal's landing page for them ([→
        landing](U22-my-submissions.md#landing)).
      - A user holding there Reader alone, or {OJS} Subscription Manager
        alone: the access-denied page, "The current role does not have
        access to this operation.", though the list offered them the
        journal.
      - The Site Administrator, when on the Dashboard, a Settings page,
        "Announcements", "Institutions", "Tools", "Statistics" or
        "Issues" {OJS}: the same page in the chosen journal, the Dashboard
        at its first list, "Assigned to me", whichever list was open. From
        any other page ("DOIs", "Payments" {OJS}, "Catalog" {OMP}, the
        submission wizard, the Profile page, Administration): the chosen
        journal's landing page.
30. **The side menu.** Down the left of the editorial screens, for the
    users of Actors row 8. Its entries, top to bottom, each shown only to
    the roles and under the condition its row names: <sup>h</sup>
    <sup>td17</sup> <sup>v13</sup>

    | Entry | Shown to | Only while | What it opens is described in |
    |-------|----------|------------|--------------------------------|
    | "Editor Dashboard" (a group: the dashboard's lists, then "Start A New Submission" while the journal accepts submissions) <sup>v13</sup> | Journal Manager and the other manager-level roles, Section Editor, assistant-level roles, Site Administrator | — | [Submissions dashboard](U23-submissions-dashboard.md#views-sidebar), [Submission wizard](U21-submission-wizard.md#ways-in) |
    | "My Assignments as Reviewer" (a group) <sup>v13</sup> | Reviewer | — | [Reviewer's review](U28-reviewers-review.md#reviewer-dashboard) |
    | "My Submissions as Author" (a group; its last line is "Start A New Submission" while the journal accepts submissions, unless "Editor Dashboard" already holds that line) <sup>v13</sup> | Author | — | [My Submissions](U22-my-submissions.md), [Submission wizard](U21-submission-wizard.md#ways-in) |
    | "New Submission" <sup>v13</sup> | a user whose only role in the journal is Reader (on a preprint server, until they open "Make a Submission", Rule 30c) | —; it stays while the journal accepts no submissions | [Submission wizard](U21-submission-wizard.md#ways-in) |
    | "Issues" {OJS}; "Catalog" {OMP} <sup>v13</sup> | manager-level roles, Site Administrator | — | *Issues*; *Catalog management* |
    | "Announcements" | manager-level roles, Site Administrator | announcements are on | [Announcements](U12-announcements.md) |
    | "DOIs" | manager-level roles, Site Administrator | DOIs are enabled with at least one kind of item | *DOIs* |
    | "Institutions" | manager-level roles, Site Administrator; {OJS} the Subscription Manager while payments are enabled | the site's and the journal's "Enable institutional statistics" are both ticked (Settings bullet 9), or {OJS} payments are enabled | [Institutions](U66-institutions.md) |
    | "Payments" {OJS} | manager-level roles, Site Administrator, Subscription Manager | payments are enabled | *Payments & APCs* |
    | "Settings" (a group: "Journal", "Website", "Workflow", "Distribution", "Users & Roles") | manager-level roles with "Permit changes to Settings", Site Administrator | — | [Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access) |
    | "Statistics" (a group: "Articles" ("Monographs", "Preprints"), "Issues" {OJS}, "Journal" ("Press", "Server"), "Editorial Activity", "Users", "Counter R5", and "Reports" for manager-level roles and the Site Administrator) | manager-level roles, Section Editor, Site Administrator | — | *Statistics — usage*, *Statistics — editorial activity & reports* |
    | "Tools" | manager-level roles, Site Administrator | — | *Import & export* |
    | "Administration" | Site Administrator | — | [System administration](U61-system-administration.md#administration-page) |

    A user holding Reviewer without an editorial role or Author has no
    entry for starting a submission. With payments enabled {OJS}, a
    manager-level role without "Permit changes to Settings" finds
    "Institutions" and "Payments" last, after "Tools". <sup>v13</sup>

    The entry that opens the screen on show is highlighted, and the group
    holding it is open. On a page no entry opens, nothing is highlighted
    and no group is open: the Profile page, a user's edit page and "Invite
    user to take a role" (both reached from "Users & Roles"), a decision
    page, a reviewer's review page {OJS OMP}. While "Make a Submission"
    is open, only a Reader's "New Submission" is highlighted; "Start A New
    Submission" in a group is not. In the steps after "Begin Submission"
    the Reader's side menu holds "My Submissions as Author" in place of
    "New Submission", and nothing is highlighted. <sup>v13</sup>
    - 30a. **A Site Administrator with Reader alone.** Once the Site
      Administrator's manager role in a journal has ended and they hold
      Reader alone there, each editorial page of that journal that opens for
      them opens with a window "Error", "The current role does not have
      access to this operation.", while the side menu still offers "Editor
      Dashboard" (holding "Start A New Submission" alone), "Issues" {OJS} or
      "Catalog" {OMP}, "DOIs", "Settings", "Statistics", "Tools" and
      "Administration" ⚠ [A22](#a22). A journal's Settings pages open with
      the window too; a press's and a preprint server's give the
      access-denied page, with no window ([→ settings
      access](U07-journal-identity-and-about-pages.md#settings-access)). A
      preprint server's "Make a Submission" opens with no window and makes
      them an Author (Rule 30c); no page of that server shows the window
      from then on. <sup>v17</sup>
    - 30b. **On the page where a setting was saved.** Saving
      announcements, payments {OJS} or institutional statistics changes
      the side menu at once. Until the next page it can differ from the
      table: "Announcements" stands below "DOIs", "DOIs" stays after DOIs
      are switched off, and {OJS} "Institutions" stays after payments are.
      <sup>h</sup>
    - 30c. **Opening "Make a Submission"** {OPS}. It makes the user an
      Author ([Submission wizard](U21-submission-wizard.md#ops2) OPS2), so
      the side menu changes from the next page on. A Reader has "My
      Submissions as Author" in place of "New Submission". A user with no
      role in the server gets a side menu, holding that group. A Section
      Editor, and a Site Administrator holding Reader alone, gain the
      group beside their own entries. On a journal and a press nothing
      changes until "Begin Submission" is pressed. <sup>v13</sup>
31. **Notices while a page is left.** The top-right area where notices
    appear ([Notifications center & email preferences](U05-notifications-center-and-email-preferences.md))
    shows nothing while an editorial page is being left for another.
    <sup>td18</sup>

## Side effects

- **Saving or deleting a menu or an item** sends no email and no
  notification and leaves no line in any log a user can read; the one
  trace is the notice at the top right of the manager's screen (Rules 6,
  9, 11, 13). <sup>x</sup>
- **The public header** of the journal (or of the site, for the site's
  menus) changes from the next page load for every visitor, signed in or
  not. <sup>x</sup>

## Settings that modify behavior

1. **"Enable announcements"** (Settings › Website › "Setup" ›
   "Announcements"; unticked). Ticked: the "Announcements" item shows in
   the header (item types table) and the side menu gains "Announcements"
   (Rule 30). [Announcements](U12-announcements.md) owns the tab.
   <sup>m</sup>
2. **"Publishing Mode"** {OJS} / **"Posting Mode"** {OPS} (Settings ›
   Distribution › "Access"; a new journal or server arrives with no choice
   ticked and publishes as open access). Set to "OJS will not be used to
   publish the journal's contents online.": the items of type "Current
   Issue" (installed as "Current") and "Archives" leave the header (item
   types table). On a preprint server "OPS will not be used to post the
   server's contents online." shows "Saved" but is not kept, and "Archives"
   stays [OPS2](#ops2). *Subscriptions & open access control* owns the tab.
   <sup>m</sup>
3. **The principal contact's "Name" and the "Mailing Address"**
   (Settings › Journal › "Contact"; a new journal arrives with a contact
   name). With both empty the "Contact" item leaves the header; "Name" is
   required on that tab, so a saved journal always has one
   ([Journal identity & about pages](U07-journal-identity-and-about-pages.md),
   Fields). <sup>m</sup>
4. **"Privacy Statement"** (Settings › Website › "Setup" › "Privacy
   Statement"; a default text). Emptied: the "Privacy Statement" item
   leaves the header ([Journal identity & about pages](U07-journal-identity-and-about-pages.md),
   Rule 18). <sup>m</sup>
5. **"User Registration"** (Settings › Users & Roles › "Site Access
   Options"; "Visitors can register a user account with the journal.").
   The other choice: the "Register" item leaves the header
   ([Registration & account validation](U02-registration-and-account-validation.md),
   Rule 2). <sup>m</sup>
6. **Payments** {OJS} (Settings › Distribution › "Payments"; off). On:
   the side menu gains "Payments" and "Institutions" (Rule 30) as soon as
   "Enable" is saved. Once a currency and a payment method with its own
   details are set too ("Manual Payment Instructions" for "Manual Fee
   Payment"; the account name, client ID and secret for "Paypal Fee
   Payment"), the "Subscriptions" item shows, and "My Subscriptions" for a
   signed-in visitor while "Publishing Mode" requires subscriptions. A
   method saved without its details says "Saved", and neither item shows.
   *Payments & APCs* owns the tab. <sup>m</sup> <sup>h</sup>
7. **"Disable Submissions"** (Settings › Workflow › "Submission"; off).
   On: "Start A New Submission" leaves the side menu's groups, while a
   Reader's "New Submission" stays (Rule 30).
   *Submission intake configuration* owns it. <sup>h</sup> <sup>v13</sup>
8. **DOIs** (Settings › Distribution › "DOIs"; on, with "Articles"
   ("Monographs", "Preprints") ticked and no prefix). Off, or on with no
   kind ticked: the side menu has no "DOIs". *DOIs* owns the tab.
   <sup>h</sup>
9. **"Enable institutional statistics"** (Administration › Site Settings
    › "Statistics", then the journal's Settings › Distribution ›
    "Statistics"; both unticked). The journal's box appears once the
    site's is ticked; with both ticked the side menu gains "Institutions"
    ([Journal identity & about pages](U07-journal-identity-and-about-pages.md),
    Rule 3). <sup>h</sup>
10. **"Permit changes to Settings"** (Settings › Users & Roles › Roles, a
    role's "Edit"; ticked on the manager, Editor and Production Editor
    roles). Unticked: the role loses the "Settings" group and the Navigation
    tab (Actors row 1) and keeps the "Edit" shortcut (Rule 25), which opens
    the access-denied page ([Journal identity & about
    pages](U07-journal-identity-and-about-pages.md#a2)). A preprint server's
    only installed manager-level role is the manager role, but a
    manager-level role created there with "Create New Role" and the box
    unticked is refused the Settings pages too. <sup>b</sup>
    - The box is greyed out in the window of the one role that gives the
      viewer the Settings pages, and free to untick for a viewer who holds
      another such role.
    - "OK" in the manager role's window with the box greyed out, even with
      nothing changed, stores it as unticked: the browser shows "Access
      denied." and every Journal Manager of the journal who holds no other
      such role loses "Settings" ([Roles
      configuration](U54-roles-configuration.md#a11) A11). They cannot undo
      it; the Site Administrator can, by ticking the box in the same window.
11. **"UI"** languages (Settings › Website › "Setup" › "Languages"; the
    primary language alone on a scratch journal, English and French on
    the seeded one). More than one: "Change Language" in the initials menu
    (Rule 28). *Languages & locales* owns the column. <sup>g</sup>
12. **"Forms"** languages (the same tab; the primary language alone). Each
    language ticked adds a box to the item window's "Title", "URL" and
    "Content" (Fields; Rule 12). <sup>l</sup> <sup>v7</sup>
13. **"\"Developed By\" Block"** (Settings › Website › "Plugins" ›
    "Installed Plugins"; disabled) with **"Sidebar"** (Settings › Website ›
    "Appearance" › "Setup"; no block). Enabled and placed: the block of
    Rule 21. *Plugins management* and *Appearance & theming* own the two
    lists. <sup>s</sup>
14. **"Items per page"** (Settings › Website › "Setup" › "Lists"; 25),
    beside "Page links" (10), which these lists do not use. The number of
    entries each listing page shows before the page links of Rule 24
    appear. <sup>v</sup>
15. **"Page Footer"** and the header logo (Settings › Website ›
    "Appearance" › "Setup"; empty). Set: the footer text of Rule 20 and
    the logo of Rule 15a. *Appearance & theming* owns them. <sup>r</sup>
16. **The active theme** (Settings › Website › "Appearance" › "Theme";
    the default theme, the only one installed). It names the areas a menu
    can fill (Rule 8). <sup>o</sup>

## Cross-feature interactions

- [Journal identity & about pages](U07-journal-identity-and-about-pages.md)
  owns who opens the Settings pages, the About pages the "About" items
  open, where each page's "Edit" link leads and the page about the
  publishing software the footer links to; this spec owns the menus,
  their conditions and the shortcut's look and audience.
- [Announcements](U12-announcements.md) owns the switch that shows the
  "Announcements" item and the pages it opens; this spec owns the item's
  place and removal.
- [Registration & account validation](U02-registration-and-account-validation.md)
  owns when a journal accepts registrations; [Login & sessions](U01-login-and-sessions.md)
  owns "Login", "Logout" and impersonation; [User profile](U03-user-profile.md)
  owns the Profile page.
- [Notifications center & email preferences](U05-notifications-center-and-email-preferences.md)
  owns the Tasks bell, the unread count shown beside the username and the
  notices at the top right; this spec owns the headers they sit in.
- [My Submissions](U22-my-submissions.md#landing) owns the landing rule
  "Dashboard" follows; [Submissions dashboard](U23-submissions-dashboard.md),
  [Reviewer's review](U28-reviewers-review.md) and
  [Submission wizard](U21-submission-wizard.md) own the side-menu groups
  and entries named in Rule 30's table, each with the other features
  that table names.
- [Search](U15-search.md) owns the Search page the header's "Search"
  opens.
- [Hosted journals](U59-hosted-journals.md#site-order) owns the site's
  order of journals, which the journals switcher follows (Rule 29);
  [System administration](U61-system-administration.md#administration-page)
  owns the Administration page that the user menu's and the side menu's
  "Administration" open (Rules 18a, 30).
- [Tasks & discussions](U37-tasks-and-discussions.md) owns the French
  discussions panel's untranslated texts.
- *Custom pages & blocks* owns the page a "Custom Page" item creates and
  its "Preview".
- *Appearance & theming* owns the header logo, the "Page Footer", the
  theme and its areas, and the sidebar with its blocks.
- [Languages & locales](U57-languages-and-locales.md) owns the "UI" and
  "Forms" languages and which language a page opens in, the
  Administration page's from a journal with one interface language
  included (Rule 18a).

## Canonical scenarios

Scenarios 1 to 3 only read, and run on the seeded journal with ready
accounts; every other scenario changes a menu, an item, a setting or an
account's roles, or needs a second journal, and runs on scratch journals
with throwaway accounts, except scenario 8, which changes the site's own
menus and items as the Site Administrator. The accounts, their passwords
and the tooling recipe are in the footnote. <sup>y</sup>

1. **A visitor moves around the seeded journal**

   Given: a visitor, signed out, on the seeded journal's home page, with
   the journal's announcements off.

   - **The header**: across the top, left to right: the journal's name
     as text, a link to this home page; the primary menu, on a journal
     "Current", "Archives" and "About", on a press "Catalog" and "About",
     on a preprint server "Archives" and "About", with no
     "Announcements", announcements being off; "Search"; and at the top
     right "Register" and "Login" (Rules 2, 15, 15a, 17, 18; item types
     table).
   - **The "About" list, with the mouse**: point at "About": a list opens
     under it with "About the Journal" ("About the Press", "About the
     Server"), "Submissions", "Editorial Masthead", "Privacy Statement"
     and "Contact"; move the pointer off the header: the list closes.
     Press "About" and move the pointer off the header: the list stays
     open and the page stays as it was; press Escape: it closes. Press
     "About" twice: the list goes on showing while the pointer is on
     "About"; move the pointer off the header: it closes (Rules 2, 16).
   - **The "About" list, with the keyboard**: press Tab until "About" has
     the focus: no list opens; press Enter: the list opens; press Tab
     until the focus is past "Contact", its last entry: the list closes
     (Rule 16).
   - **A page and its trail**: point at "About" and choose "About the
     Journal" in its list: under the header the trail reads "Home / About
     the Journal", and "About the Journal" in it is not a link; no link
     of the header is marked as the page shown, on screen or for a screen
     reader (Rule 15c). Press "Home" in the trail: the home page opens,
     with no trail (Rule 23).
   - **A narrow window**: in a window 375 px wide, open the home page: a
     button "Open Menu" stands in the header and no menu shows; press it:
     the menus show, "About" with its list open under it; press "About":
     the page stays as it was; press "Open Menu" again: the menus are
     hidden (Rules 15b, 16).
   - **The skip links**: in a wide window again, open "About the Journal"
     and press Tab: "Skip to main content" shows; press Tab again: "Skip
     to main navigation menu"; again: "Skip to site footer"; press Enter
     on it, then Tab: the focus is in the footer (Rule 22).
   - **The footer**: at the foot of the page sits the application's logo,
     which a screen reader reads as "More information about the
     publishing system, Platform and Workflow by OJS/PKP." ("…by OMP/PKP.";
     on a preprint server "More information about this system, Platform
     and Workflow by OPS/PKP."); press it: the page about the publishing
     software opens (Rule 20).
   - **"Search"**: press "Search" in the header: the Search page opens,
     and its header carries no "Search" link (Rule 17).
   - **An address with no page**: in the browser's address bar, replace
     what follows the journal's own address with "/no-such-page": a bare
     page headed "404 Not Found" opens, with an empty browser tab title
     and no header, sidebar or footer. The address of the Announcements
     page ("/announcement" in the same place) opens the same bare page,
     announcements being off (Rule 26b).
   - **Control**: "About the Journal" and the Search page carry the same
     name, primary menu and user menu as the home page (Rule 15).

2. **Each role's user menu, "Dashboard" and side menu**

   Given: Journal Manager, an assistant (a Funding Coordinator; on a
   preprint server an Editorial Board Member), Section Editor, Author,
   Reviewer (none on a preprint server) and Reader, each with a ready
   account on the seeded journal, which has English and French as
   interface languages and English alone under "Forms", announcements,
   payments and institutional statistics off, DOIs on, and submissions
   accepted.

   - **The Journal Manager's user menu**: sign in, then press the
     journal's name in the editorial header: the journal's home page opens
     (Rule 27a); at the top right the header shows their username, then
     the Tasks bell's number ("{username} 0" with none); press the
     username: a list opens with "Dashboard", "View Profile" and
     "Logout", and the page stays as it was (Rules 18, 19b). Press
     "Dashboard": the Dashboard opens (Rule 19a).
   - **The Journal Manager's narrow window**: in a window 375 px wide,
     open the home page and press "Open Menu": the username carries no
     number, and "Dashboard", in the list open under it, carries the
     Tasks bell's ("Dashboard 0" with none); press the username: the page
     stays as it was; press "Dashboard": the Dashboard opens (Rules 16,
     19a, 19b). Go back to a wide window.
   - **The Journal Manager's editorial header**: on the Dashboard, before
     pressing anything, press Tab: "Skip to main content" and "Skip to
     main navigation menu" show; the dark bar shows the journal's name at
     the left and, at the right, an "i" icon, the Tasks bell and their
     initials; press the "i" icon: PKP's "Learning OJS" guide ("Learning
     OMP", "Learning OPS") opens in a new tab; press the
     initials: a menu opens with "Change Language" and the journal's two
     interface languages under it, the current one ticked, then "Edit
     Profile" and "Logout"; press the initials again: the menu closes
     (Rules 27, 27a–27c, 28; Settings bullet 11).
   - **The Journal Manager's side menu**: it reads, top to bottom,
     "Editor Dashboard", "Issues" {OJS} or "Catalog" {OMP}, "DOIs",
     "Settings", "Statistics" and "Tools", with no "Announcements",
     "Institutions", "Payments" or "Administration"; "Editor Dashboard"
     ends with "Start A New Submission"; "Settings" holds "Journal"
     ("Press", "Server"), "Website", "Workflow", "Distribution" and
     "Users & Roles"; "Statistics" holds "Articles" ("Monographs",
     "Preprints"), "Issues" {OJS}, "Journal" ("Press", "Server"),
     "Editorial Activity", "Users", "Counter R5" and "Reports" (Rule 30).
   - **What the side menu highlights**: choose "Settings" › "Website":
     the "Settings" group is open and "Website" is highlighted; press the
     initials and choose "Edit Profile": on the Profile page no entry of
     the side menu is highlighted and no group is open (Rule 30).
   - **The "i" icon's name, in English and in French**: on Settings ›
     "Website", the dark bar's "i" icon shows no text, and a screen
     reader names it "Help"; press the Tasks bell: the Tasks window
     opens, and the "i" icon in the strip at its top is named "Help"
     too. Reload the page, press the initials and choose French under
     "Change Language": with the interface in French, a screen reader
     names the dark bar's "i" icon "Aide"; press the Tasks bell: the
     icon in the Tasks window's strip is named "Aide" too. Reload the
     page, press the initials and choose English in the same list
     (Rule 27b).
   - **The assistant**: sign in, open the journal's home page and press
     the username: the same three entries; press "Dashboard": the
     Dashboard opens; its side menu holds "Editor Dashboard" alone, which
     ends with "Start A New Submission" (Rules 18, 19a, 30).
   - **The Section Editor**: sign in: the Dashboard opens; its side menu
     holds "Editor Dashboard", which ends with "Start A New Submission",
     and "Statistics", whose list has no "Reports" (Rule 30).
   - **The Author**: sign in, open the journal's home page and press the
     username, then "Dashboard": My Submissions opens; its side menu holds
     "My Submissions as Author" alone, which ends with "Start A New
     Submission" (Rules 19a, 30).
   - **The Reviewer** {OJS OMP}: the same way, "Dashboard" opens the
     reviewer dashboard; its side menu holds "My Assignments as Reviewer"
     alone, with no "Start A New Submission" in it (Rules 19a, 30).
   - **The Reader**: the same way, "Dashboard" opens the Profile page; its
     side menu holds "New Submission" alone (Rules 19a, 30).
   - **Control**: no role's username list held "Administration", and only
     the Journal Manager's side menu held "Settings", "DOIs" and "Tools"
     (Rules 18, 30).

3. **The seeded journal's Navigation tab**

   Given: Journal Manager, on the seeded journal, whose menus are the
   installed ones and whose one language under "Forms" is English;
   nothing is saved.

   - **The menus table**: open Settings › Website › "Setup" ›
     "Navigation": two tables, "Navigation" above "Navigation Menu Items".
     "Navigation", with "Add Menu" above it, lists "Primary Navigation
     Menu" and "User Navigation Menu", in either order. The primary menu's
     "Navigation Menu Items" cell names, in any order, "Current", "About
     the Journal", "Submissions", "Archives", "Announcements", "Editorial
     Masthead", "Privacy Statement", "About" and "Contact" (on a press
     "Catalog", "About the Press", "Submissions", "Announcements",
     "About", "Editorial Masthead", "Privacy Statement" and "Contact"; on
     a preprint server "Announcements", "About the Server",
     "Submissions", "Archives", "About", "Editorial Masthead", "Privacy
     Statement" and "Contact"); the user menu's names, in any order,
     "Dashboard", "Register", "View Profile", "Login", the Journal
     Manager's own username, "Administration" and "Logout" (Rules 2, 3,
     3a).
   - **The items table**: "Navigation Menu Items", with "Add item" above
     it, lists seventeen items (sixteen on a press or a preprint server):
     every item the two menus hold, the username item under the Journal
     Manager's username, and "Search" (Rules 2, 10).
   - **A row's arrow**: press the "Settings" arrow at the left of the
     "Primary Navigation Menu" row: "Edit" and "Remove" show under the
     row (Fields).
   - **The menu window**: press the title "Primary Navigation Menu": a
     window headed "Edit" opens from the right, with the "i" icon, the
     Tasks bell and the initials in a strip at its top (Rule 27). "Title"
     reads "Primary Navigation Menu" and "Active Theme Navigation Areas"
     "primary". "Assigned Menu Items" holds "Current", "Archives",
     "Announcements" and "About" (on a press "Catalog", "Announcements"
     and "About"; on a preprint server "Announcements", "Archives" and
     "About"), with "About the Journal", "Submissions", "Editorial
     Masthead", "Privacy Statement" and "Contact" under "About";
     "Unassigned Menu Items" holds "Register", "Login", the username
     item, "Dashboard", "View Profile", "Administration", "Logout" and
     "Search" (Rules 2, 4).
   - **The eye**: a crossed-out eye marks "Announcements", "About", "About
     the Journal" ("About the Press", "About the Server"), "Privacy
     Statement", "Contact", "Register", "Login", the username item,
     "Dashboard", "View Profile", "Administration" and
     "Logout"; "Current", "Archives", "Catalog", "Submissions",
     "Editorial Masthead" and "Search" carry none. Press the eye on
     "Announcements": a window headed "Notice" reads "This link will only
     be displayed if you have enabled announcements under Settings >
     Website." with an "OK" button, which closes it (Rules 7, 7a; item
     types table).
   - **The warning**: "About" also carries a red warning icon; the
     username item, which this menu does not hold, carries the eye alone.
     Press the warning on "About": "Notice" reads "When a menu item
     opens a submenu, it's link can not be followed on all devices. For
     example, if you have an "About" item which opens a submenu with
     "Contact" and "Editorial Masthead", the "About" link may not be
     reachable on all devices. In the default menu, this is handled by
     creating a second menu item, "About the Journal", which appears in
     the submenu.", on a press and a preprint server too [A13](#a13)
     (Rule 7b). Press "OK".
   - **The user menu's window**: press "Cancel", then the title "User
     Navigation Menu": "Assigned Menu Items" holds "Register", "Login"
     and the username item, with "Dashboard", "View Profile",
     "Administration" and "Logout" under it. The username and "Dashboard"
     are each followed by the Journal Manager's number of unread tasks
     ("{username} 0", "Dashboard 0" with none), which "Unassigned Menu
     Items" of the first window did not show; the username item carries
     the red warning icon beside its eye (Rules 2, 4, 4a, 7b).
   - **Control**: press "Cancel": the window closes at once, with no
     question, and both tables read as before (Rule 6a).

4. **Put a new link in the primary menu**

   Given: Journal Manager, on a scratch journal with the installed menus,
   and a visitor, signed out, on its home page in a second browser.

   - **The item**: on Settings › Website › "Setup" › "Navigation" press
     "Add item": a window headed "Add item" opens, with "Save" at its foot
     and no "Cancel". Type "Our news" in "Title", choose "Remote URL" in
     "Navigation Menu Type", type "https://pkp.sfu.ca" in "URL" and press
     "Save": the window closes, "Navigation menu item was successfully
     added" shows at the top right, and "Navigation Menu Items" lists "Our
     news" (Fields; Rule 11).
   - **Outside every menu**: press the title "Primary Navigation Menu":
     "Our news" is in "Unassigned Menu Items" (Rule 11).
   - **Under another item**: drag "Our news", held by its title, over
     "Assigned Menu Items": an empty dashed slot shows below "Archives"
     (on a press "Catalog", here and below); drop it in that slot: "Our
     news" sits under "Archives", and "Archives" gains a red warning icon
     at once (Rules 5, 7b).
   - **Two levels at most**: drag "Search" from "Unassigned Menu Items"
     over "Assigned Menu Items": no slot shows below "Our news"; drop
     "Search" above the first item: it is the menu's first item, under no
     other. Drag "About" up past the items between them and drop it in
     the slot below "Search": "Search" now holds "About", "About the
     Journal", "Submissions", "Editorial Masthead", "Privacy Statement"
     and "Contact", one below the other, and nothing is under "About"
     (Rules 5, 5a).
   - **Discarded with "Cancel"**: press "Cancel": the window closes at
     once, with no question; press Settings › "Workflow" in the side
     menu: it opens with no leave question. Open Settings › Website ›
     "Setup" › "Navigation" again and press the title "Primary
     Navigation Menu": "Our news" and "Search" are back in "Unassigned
     Menu Items" and the menu reads as before the drags (Rules 6, 6a).
   - **Asked, then kept**: drag "Our news" into the slot below "Archives"
     again and choose "None" in "Active Theme Navigation Areas"; press
     the back arrow at the window's top: the browser's own box asks "The
     data on this form has changed. Do you wish to continue without
     saving?"; press "Cancel" in it: the window is as it was, "Our news"
     still under "Archives" (Rule 6a). Choose "primary" again.
   - **Saved**: press "Save": the window closes, "Navigation menu was
     successfully updated" shows at the top right, and the "Navigation"
     table's primary menu cell names "Our news" (Rule 6). Press the title
     again: "Our news" is under "Archives", which carries the red warning
     icon (Rules 4, 7b); press "Cancel".
   - **The visitor's header**: the visitor reloads the home page: pointing
     at "Archives" opens a list holding "Our news"; pressing "Archives"
     opens no page; pressing "Our news" leaves, in the same browser tab,
     for https://pkp.sfu.ca (Rules 11, 16; item types table).
   - **Edited**: Journal Manager: press the "Settings" arrow of "Our news"
     in "Navigation Menu Items" and then "Edit": a window headed "Edit"
     opens; replace "Our news" with "PKP news" and press "Save":
     "Navigation menu item was successfully updated" shows, and
     "Navigation Menu Items" lists "PKP news" once and no longer "Our
     news" (Rules 10, 11); the
     "Navigation" table's cell still names "Our news" until the page is
     reloaded [A15](#a15). The visitor reloads: the "Archives" list holds
     "PKP news" (Rule 11).
   - **Control**: before "Save" in the menu window, the visitor's reloaded
     home page showed "Archives" with no list and no "Our news" (Rule 6).

5. **The item window refuses a save**

   Given: Journal Manager, on a scratch journal, on Settings › Website ›
   "Setup" › "Navigation".

   - **No title**: press "Add item", choose "Remote URL" in "Navigation
     Menu Type", type "https://pkp.sfu.ca" in "URL" and press "Save" with
     "Title" empty: "This field is required." shows under "Title" and the
     window stays open (Fields). Press the back arrow at the window's
     top: the browser's own box asks "The data on this form has changed.
     Do you wish to continue without saving?"; press "Cancel" in it: the
     window stays, "https://pkp.sfu.ca" still in "URL" (Rule 11a).
   - **A title of spaces**: type three spaces in "Title" and press
     "Save": the window stays open and "The menu item title is required.
     (English)" shows at the top right (Fields).
   - **No type**: replace the spaces with "Our page", set "Navigation
     Menu Type" back to "Choose a type..." and press "Save": the window
     stays open and "Please select a navigation menu type." shows at the
     top right; the line under the list still describes "Remote URL"
     [A12](#a12) (Fields).
   - **No address**: choose "Remote URL" again, empty "URL" and press
     "Save": "This field is required." shows under "URL" and the window
     stays open (Fields).
   - **Not a web address**: type "pkp.sfu.ca" in "URL" and press "Save":
     the window stays open and "A URL must be provided" shows at the top
     right (Fields).
   - **No path**: choose "Custom Page" and press "Save" with "Path"
     empty: "This field is required." shows under "Path" and the window
     stays open (Fields).
   - **A path with other characters**: type "my page" in "Path" and press
     "Save": the window stays open and "The path field must contain only
     alphanumeric characters plus '.', '/', '-', and '_'." shows at the
     top right (Fields).
   - **A path accepted, saved with Enter**: replace the path with
     "our-page" and press Enter in "Path": the window closes, "Navigation
     menu item was successfully added" shows at the top right, and
     "Navigation Menu Items" lists "Our page" (Fields; Rule 11).
   - **A path already used**: press "Add item", type "Second page" in
     "Title", choose "Custom Page", type "our-page" in "Path" and press
     "Save": the window stays open and "This path already exists for
     another navigation menu item." shows at the top right (Fields).
     Press the back arrow at the window's top: the window closes at
     once, with no question [A18](#a18) (Rule 11a).
   - **Control**: "Navigation Menu Items" lists "Our page" once, and no
     "Second page": no refused save stored anything (Fields).

6. **Add a menu, remove the primary one, and fill its area**

   Given: Journal Manager with no unread tasks, on a scratch journal with
   the installed menus, on Settings › Website › "Setup" › "Navigation",
   and a visitor, signed out, on its home page in a second browser.

   - **The new window**: press "Add Menu": a window headed "Add Menu"
     opens; "Active Theme Navigation Areas" reads "None", "Unassigned Menu
     Items" holds every item of the journal, those the two installed menus
     hold included, and "Assigned Menu Items" is blank, with no text in it
     (Fields; Rule 4).
   - **No title**: press "Save": "This field is required." shows under
     "Title" and the window stays open; type three spaces in "Title" and
     press "Save": the window stays open and "The title is required"
     shows at the top right (Fields).
   - **A title in use**: type "Primary Navigation Menu" in "Title" and
     press "Save": the window stays open and "This title already exists
     for another navigation menu." shows at the top right (Fields).
   - **A title and an area in use**: choose "primary" in "Active Theme
     Navigation Areas" and press "Save": one notice at the top right
     reads "This title already exists for another navigation menu. A
     navigation menu is already assigned to this area." (Fields).
   - **Asked again before closing**: replace the title with "Footer
     links", press Tab, then press the back arrow at the window's top:
     the browser's own box asks "The data on this form has changed. Do
     you wish to continue without saving?"; press "Cancel" in it: the
     window stays, "Footer links" still in "Title" (Rule 6a).
   - **An area in use**: press "Save": the window stays open and "A
     navigation menu is already assigned to this area." shows at the top
     right (Fields).
   - **Saved at "None"**: choose "None" again, drag "Search" into
     "Assigned Menu Items", then "Dashboard" below it, not under it:
     "Dashboard" shows its title with no number (Rule 4a). Press "Save":
     the window closes, "Navigation menu was successfully added" shows at
     the top right, and "Navigation" gains the row "Footer links", its
     cell reading "Search, Dashboard" (Rules 3a, 6). The visitor reloads:
     the header shows the primary menu as before and one "Search" link
     (Rules 8, 17).
   - **"Remove", then "Cancel"**: press the "Settings" arrow of "Primary
     Navigation Menu", then "Remove": a window headed "Remove" reads "Are
     you sure you wish to delete this item? This action cannot be
     undone." with "OK" and "Cancel"; press "Cancel": the row stays (Rule
     9).
   - **Removed**: press "Remove" again, then "OK": "Navigation menu was
     successfully removed" shows at the top right and the row goes;
     "Navigation Menu Items" still lists "Current", "Archives" and "About"
     ("Catalog" and "About" on a press, "Archives" and "About" on a
     preprint server) (Rule 9). The visitor reloads: the header has no
     primary menu links and nothing in their place, and keeps its own
     "Search" and the user menu (Rules 8, 15).
   - **The area filled again**: press the title "Footer links": the
     window, opened again, shows "Dashboard 0" (Rule 4a); choose
     "primary" and press "Save": "Navigation menu was successfully
     updated". The visitor reloads: where the primary menu was, the
     header shows the menu's "Search" link and then its own "Search", and
     no "Dashboard", which shows to signed-in users only (Rules 8, 17;
     item types table).
   - **The Journal Manager's header**: press the journal's name in the
     dark bar: on the home page, in a wide window, the primary menu reads
     "Search" and "Dashboard 0" (Rules 8, 19b).
   - **Control**: the seeded journal's home page, opened now, still shows
     its primary menu (Rule 1).

7. **Remove an item that has items under it**

   Given: Journal Manager, on a scratch journal with the installed menus,
   on Settings › Website › "Setup" › "Navigation", and a visitor, signed
   out, on its home page in a second browser, where pointing at "About"
   opens its list of five.

   - **Removed**: press the "Settings" arrow of "About" in "Navigation
     Menu Items", then "Remove": the window "Remove" asks "Are you sure
     you wish to delete this item? This action cannot be undone."; press
     "OK": "Navigation menu item was successfully removed" shows at the
     top right and "About" leaves the table (Rule 13); the "Navigation"
     table's cell still names it until the page is reloaded [A15](#a15).
   - **The menu window**: press the title "Primary Navigation Menu":
     "Assigned Menu Items" holds "Current", "Archives" and
     "Announcements" (on a press "Catalog" and "Announcements"; on a
     preprint server "Announcements" and "Archives"), and "About
     the Journal", "Submissions", "Editorial Masthead", "Privacy
     Statement" and "Contact" are among "Unassigned Menu Items" (Rule 13);
     press "Cancel".
   - **The visitor's header**: the visitor reloads: the primary menu reads
     "Current" and "Archives" ("Catalog" alone on a press, "Archives"
     alone on a preprint server), with no "About" and no list (Rule 13).
   - **Control**: the other items stay in "Navigation Menu Items", "About
     the Journal" and "Contact" among them (Rule 13).

8. **The site's own Navigation tab**

   Given: Site Administrator, on a site with no name hosting the seeded
   journal and scratch journals, whose own menus are the installed ones,
   and a visitor, signed out, on the site's home page in a second
   browser.

   - **The tab**: open Administration › "Site Settings" › "Site Setup" ›
     "Navigation": the same two tables as a journal's; "Navigation" lists
     "User Navigation Menu" alone, and "Navigation Menu Items" its seven
     items, "Register", "Login", the Site Administrator's username,
     "Dashboard", "View Profile", "Administration" and "Logout", with no
     "Search" (Rules 1b, 2, 10).
   - **The dark bar of a site with no name**: at the left of the dark
     bar, where a named site's name would stand, "Open Journal Systems"
     ("Open Monograph Press", "Open Preprint Systems") stands as plain
     text, not a link (Rule 27a).
   - **The menu kept**: press the "Settings" arrow of "User Navigation
     Menu", then "Remove": the window "Remove" asks "Are you sure you wish
     to delete this item? This action cannot be undone."; press "Cancel":
     the row stays (Rules 1b, 9).
   - **The "Add Menu" window**: press "Add Menu": a window headed "Add
     Menu" opens, with a "Title" box, "Active Theme Navigation Areas"
     reading "None" and offering "primary" and "user", "Assigned Menu
     Items" blank, "Unassigned Menu Items" listing the site's seven
     items, and "Cancel" and "Save" at its foot (Rule 1b; Fields).
   - **A site menu added**: type "Site links" in "Title" and press
     "Save": the window closes, "Navigation menu was successfully added"
     shows at the top right, and "Navigation" lists "Site links" and
     "User Navigation Menu" (Rule 1b).
   - **The installed menu's "Edit"**: press the "Settings" arrow of "User
     Navigation Menu", then "Edit": a window headed "Edit" opens, "Title"
     reading "User Navigation Menu", the seven items under "Assigned Menu
     Items" and "Unassigned Menu Items" blank; press "Cancel": the window
     closes at once (Rules 1b, 6a).
   - **The site menu removed**: press the "Settings" arrow of "Site
     links", then "Remove" and "OK": "Navigation menu was successfully
     removed" shows at the top right, and "Navigation" lists "User
     Navigation Menu" alone again (Rules 1b, 9).
   - **An item added**: press "Add item": "Navigation Menu Type" lists a
     journal's types (Fields), those with no site page included
     [A14](#a14); type "PKP" in "Title", choose "Remote URL" there, type
     "https://pkp.sfu.ca" in "URL" and press "Save": "Navigation menu item
     was successfully added" shows at the top right and "Navigation Menu
     Items" lists "PKP" (Rules 1b, 11).
   - **An item renamed**: press the "Settings" arrow of "Login", then
     "Edit"; replace "Login" with "Sign in" and press "Save": "Navigation
     menu item was successfully updated". The visitor reloads the site's
     home page: "Sign in" stands at the top right where "Login" was (Rules
     11, 18). Put "Login" back the same way.
   - **An item removed**: press the "Settings" arrow of "PKP", then
     "Remove" and "OK": "Navigation menu item was successfully removed"
     shows and "PKP" leaves the table (Rule 13).
   - **The Site Administrator on the site's home page**: in a wide
     window, the username at the top right carries no count of unread
     tasks, shown on a journal's pages even at "0" (Rule 19b); press it:
     "Dashboard" in its list is bare too (Rule 19c).
   - **Control**: while "PKP" existed, the visitor's site home page showed
     no "PKP" link and no primary menu (Rules 2, 11).

9. **The journals switcher, and a journal where the user holds no role**

   Given: three scratch journals beside the seeded one, a first and a
   second enabled publicly and a third not (its "Enable this journal to
   appear publicly on the site" unticked), each with the Site
   Administrator as a Journal Manager and English as its one interface
   language; two throwaway accounts, an Author of the first and the third
   journal, and a Journal Manager of the third who is an Author of the
   first; and a visitor, signed out, in a second browser.

   - **No role in the journal**: Author: sign in, open the second
     journal's home page, press the username and choose "View Profile":
     the Profile page opens with the editorial header and no side menu
     (Actors rows 6, 8). The dark bar shows, at the left, a sitemap icon
     and the second journal's name, a link to its home page, and at the
     right the "i" icon, the Tasks bell and the Author's initials, which
     open "Edit Profile" and "Logout" alone, with no "Change Language"
     (Rules 27, 27a, 27b, 28).
   - **The Author's switcher**: press the sitemap icon: the list holds the
     first journal alone, by its name, and not the third, where the Author
     is no manager (Actors row 7; Rule 29); choose it: the first journal's
     My Submissions opens (Rule 29a).
   - **Nothing to switch to**: on the first journal's My Submissions the
     dark bar has no sitemap icon, the Author's one other journal being
     the third (Actors row 7).
   - **The third journal's own manager**: the Journal Manager of the
     third: sign in, open the first journal's home page, press the
     username and then "Dashboard": the first journal's My Submissions
     opens; press the sitemap icon: the list holds the third journal
     alone; choose it: the third journal's Dashboard opens (Actors row 7;
     Rules 19a, 29a).
   - **The Site Administrator's switcher**: sign in as the Site
     Administrator and open the first journal's Settings › Website: the
     sitemap icon's list holds the second, the third and the seeded
     journal, among the site's other journals, and not the first (Actors
     row 7; Rule 29); choose the second journal: Settings › Website of the
     second journal opens (Rule 29a). Choose "Edit Profile" in the
     initials menu, then the first journal in the sitemap list: the first
     journal's Dashboard opens (Rule 29a).
   - **The switcher from "Tools"**: Site Administrator: in the first
     journal's side menu choose "Tools", then the second journal in the
     sitemap list: the second journal's "Tools" page opens (Rule 29a).
   - **The switcher from another list of the Dashboard**: in the second
     journal's side menu choose "Editor Dashboard" › "Active
     submissions", then the first journal in the sitemap list: the first
     journal's Dashboard opens at "Assigned to me" (Rule 29a).
   - **"Administration"**: open the first journal's home page and press
     the username: the list holds "Dashboard", "View Profile",
     "Administration" and "Logout"; press "Administration": the
     Administration page opens (Rule 18).
   - **A journal's settings address at the site's level** {OJS OMP}:
     Site Administrator: open the first journal's Settings › Website
     again and, in the browser's address bar, replace the journal's path
     (its "Path" under Hosted Journals) with "index": the access-denied
     page opens, reading "No journal was found that matched your
     request." ("No press was found that matched your request.") in
     place of "The current role does not have access to this
     operation." (Rules 26a, 26c); know the page by that sentence, not
     by its heading [A3](#a3). The visitor opens the same
     address: the site's Login page opens; the visitor signs in there as
     the Author: the same access-denied page opens, with the same
     sentence (Rule 26c). A preprint server answers otherwise
     [OPS4](#ops4).
   - **Control**: on the first journal's My Submissions the Author has a
     side menu, "My Submissions as Author", which ends with "Start A New
     Submission" (Rule 30).

10. **Page links on a list longer than a page**

    Given: Journal Manager, on a scratch journal with three published
    issues, one holding a published article with a PDF (a press with three
    published books, one with a PDF file named "article.pdf"; a preprint
    server with three posted preprints, one with a PDF), and a visitor,
    signed out, on its home page in a second browser.

    - **"Items per page"**: Journal Manager: open Settings › Website ›
      "Setup" › "Lists": "Items per page" reads 25 and "Page links" 10;
      replace 25 with 1 and press "Save" (Settings bullet 14).
    - **Page by page**: the visitor presses "Archives" in the header
      ("Catalog" on a press): the list shows one entry, then "1-1 of 3"
      and "Next", with no "Previous"; press "Next": "Previous", "2-2 of
      3" and "Next"; press "Next": "Previous" and "3-3 of 3", with no
      "Next"; press "Previous": "2-2 of 3" again (Rule 24).
    - **The published item's trail**: the visitor opens the page of the
      article that has the PDF, from its issue: its trail reads "Home",
      "Archives", the issue and "Articles", the section's name, not the
      article's title; on a preprint server the preprint's trail reads
      "Home / Preprints"; on a press the book's page has no trail (Rule
      23).
    - **The PDF's page**: on the page of the item with the PDF press the
      link to the PDF: the page it opens has a bar with a return arrow,
      the item's title (on a press the file's name, "article.pdf") and
      "Download", and no header, skip links, menus, "Search", sidebar or
      footer (Rule 15d).
    - **Control**: before the change, at 25, the same list showed the
      three entries on one page, with no "Previous", no "Next" and no
      count (Rule 24).

11. **The "Developed By" block**

    Given: Journal Manager, on a scratch journal whose "\"Developed By\"
    Block" plugin is enabled and not placed in the sidebar, and a
    visitor, signed out, on its home page in a second browser.

    - **Placed**: open Settings › Website › "Appearance" › "Setup", tick
      "\"Developed By\" Block" in the "Sidebar" list and press "Save"
      (Settings bullet 13).
    - **Every page**: the visitor reloads the home page: the sidebar holds
      a link "Open Journal Systems" ("Open Monograph Press", "Open Preprint
      Systems") that leads to PKP's page about the application, and a
      screen reader hears the heading "Developed By" before it, a heading
      not shown on screen; "About the Journal" and the Search page carry
      the same link (Rule 21).
    - **Control**: before the save, the visitor's home page had no "Open
      Journal Systems" link in its sidebar (Rule 21).

12. **A Reader's first submission changes the side menu**

    Given: a throwaway account whose only role is Reader, on a scratch
    journal that accepts submissions.

    - **Before**: sign in, open the journal's home page and press the
      username, then "Dashboard": the Profile page opens; its side menu
      holds "New Submission" alone, not highlighted (Rules 19a, 30).
    - **"Make a Submission"**: press "New Submission": "Make a Submission"
      opens and "New Submission" is highlighted (Rule 30).
    - **After "Begin Submission"**: type "First draft" as the title,
      answer what else the page asks ([Submission
      wizard](U21-submission-wizard.md#ways-in)) and press "Begin
      Submission": in the step that opens, the side menu holds "My
      Submissions as Author", which ends with "Start A New Submission", in
      place of "New Submission", and nothing in it is highlighted (Rule
      30).
    - **"Dashboard" from now on**: open the journal's home page and press
      the username, then "Dashboard": My Submissions opens (Rule 19a).
    - **Control**: before "Begin Submission" the same "Dashboard" opened
      the Profile page (Rule 19a).

13. **A menu item that leads to a series** {OMP}

    Given: Press Manager, on a scratch press with the installed menus and
    two series, "Field Guides" and "Lab Manuals", on Settings › Website ›
    "Setup" › "Navigation"; a visitor, signed out, on its home page in a
    second browser; and a second scratch press with no series and no
    category, where the Press Manager holds the same role.

    - **The item**: press "Add item", type "Our manuals" in "Title" and
      choose "Series" in "Navigation Menu Type": "Select Series" shows,
      with "Please select the series to which you would like this menu item
      to link." and a list of "Field Guides" and "Lab Manuals"; choose "Lab
      Manuals" and press "Save": "Navigation menu item was successfully
      added" shows at the top right (Fields; Rule 11).
    - **In the menu**: press the title "Primary Navigation Menu", drag "Our
      manuals" from "Unassigned Menu Items" to between "Catalog" and
      "Announcements", under neither, and press "Save": "Navigation menu
      was successfully updated" (Rules 5, 6).
    - **The visitor's header**: the visitor reloads: the primary menu reads
      "Catalog", "Our manuals" and "About"; press "Our manuals": the page
      of the series "Lab Manuals" opens (item types table).
    - **The series deleted**: Press Manager: delete the series "Lab
      Manuals" ([Sections](U17-sections.md#delete)). The visitor reloads
      the home page: the primary menu reads "Catalog" and "About", with no
      "Our manuals"; "Navigation Menu Items" on the "Navigation" tab still
      lists "Our manuals" (Rule 14c).
    - **Control**: Press Manager: on the second press's "Navigation" tab
      press "Add item": "Navigation Menu Type" offers neither "Series" nor
      "Category" (item types table).

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - an item dragged straight up into the slot of the item right above it, not taken (Rule 5d): a fault of the dragging, not a rule to hold in place; scenario 4 moves "About" past other items
  - in the menu window, Enter in "Title" opening an item's notice in place of saving, and Escape or a press beside the window losing a title while the caret is still in the box (Rules 6a, 6b): faults too, which a test would hold in place
  - a full web address with an accented letter, or with a space before or after it, refused in "URL" (Fields): a fault too
  - a Reader, or {OJS} a Subscription Manager, who chooses a journal in the switcher and gets the access-denied page (Rule 29a): a fault too; few Readers open an editorial screen
  - "Skip to main navigation menu" doing nothing on a screen with no side menu (Rule 27c): a fault too
  - an address whose object is missing: an article {OJS}, a preprint or a section {OPS} and a category giving the bare "404 Not Found" page scenario 1 reads; a missing issue {OJS} or book {OMP} giving a visitor the Login page and a signed-in user the access-denied page; a missing series {OMP} opening the "Catalog" page (Rule 26b)
  - "Publishing Mode" set to "OJS will not be used to publish the journal's contents online." {OJS}: "Current Issue" and "Archives" leaving the header (Settings bullet 2; item types table)
  - the side menu on the page where a setting was just saved, in another order than on the next page or with an entry that is about to go (Rule 30b): such a setting is saved once, and the next page is right
  - a payment method saved without its details, with no "Subscriptions" in the header {OJS} (Settings bullet 6): payments are set up once
  - "My Subscriptions" opening the journal's home page while the journal has no subscription type {OJS} (item types table): a state of the set-up alone
  - "Institutions" and "Payments" last in the side menu of a manager-level role without the Settings pages {OJS} (Rule 30)
  - the menu window of a journal with no item at all, both panels blank, where Enter in "Title" saves (Rules 4, 6b): nobody empties the whole table
- **Nothing new to test**:
  - item titles per "Forms" language: a "UI"-only language showing the primary language's titles, a typed title replacing the installed one in its language only, and the installed title given back when a typed one is emptied (Rules 12, 12a)
  - a second "Forms" language adding a box per language to "Title", "URL" and a Custom Page's "Content" (Settings bullet 12)
  - a hidden item hiding the items under it, and a top-level item whose sub-items are all hidden shown as a plain link (Rule 14a)
  - the eye and its notice on "Subscriptions" and "My Subscriptions" items {OJS} (Rule 7a; item types table): the eye of scenario 3 with another text
  - an item of type "Category" {OMP} (Fields; Rule 14c): the "Series" item of scenario 13 with another list
  - the home page's own skip links: about the journal, announcements and {OJS} the current issue (Rule 22)
  - the page a published HTML file opens on {OJS OMP}, and an article's XML file {OJS} (Rule 15d): without the frame like the PDF's page of scenario 10
  - the header's "About" list closed by a press elsewhere (Rule 16): scenario 1 closes it with Escape and a second press
  - a branch dragged back to "Unassigned Menu Items", its items arriving as entries of their own (Rule 5b)
  - the question the Escape key or a press beside the menu window or the item window raises, and "OK" in it (Rules 6a, 11a): the box scenarios 4, 5 and 6 raise with the back arrow
  - the Subscription Manager's "Dashboard" opening the Profile page {OJS} (Rule 19a): the Reader's in scenario 2
  - the Site Administrator holding Reader alone: "Dashboard" opening the journal's home page (Rule 19a)
  - "Dashboard" on the site's pages, which opens the same page as "View Profile" for every user (Rule 19c)
  - "Administration" pressed on a journal with one interface language after the site's pages opened in French, opening in French too (Rule 18a)
  - the initials menu read with the interface in French, every entry in French (Rule 28; scenario 2 reads it in English)
  - the other pages no side-menu entry opens, with nothing highlighted: a user's edit page, "Invite user to take a role", a decision page and a reviewer's review page {OJS OMP} (Rule 30): the Profile page of scenario 2
  - the notice area while an editorial page is left (Rule 31)
  - the site's only menu removed with "OK": the same removal as a journal's (Rules 1b, 9; scenario 6), and "Add Menu" gives the site a menu back
  - the Editor and the Production Editor on the Navigation tab: the same tab and the same offer as the Journal Manager in scenarios 3 to 7 (Actors row 1)
- **Register carries it**:
  - A2 (a Section Editor's "Dashboard" opening the Profile page; Rule 19a)
  - A3 (the access-denied page's empty heading and unnamed browser tab; Rule 26a; scenario 9 marks it)
  - A5 (the "About" notice's condition never applied; item types table)
  - A6 (the "Privacy Statement" and "Contact" notices naming the wrong tab; item types table)
  - A7 ("Open Menu" in English in every language; Rule 15b)
  - A8 (a menu arranged only with a mouse; Rule 5c)
  - A10 (a menu title in other letter case saved as a second menu; Fields)
  - A12 (the type's description kept after "Choose a type..."; Fields; scenario 5 marks it)
  - A13 (a press's and a preprint server's notices speaking of a journal; item types table; Rule 7b; scenario 3 marks it)
  - A14 (the site's item window offering types with no site page, whose items in the site's header lead to Login or a refusal; Rule 1b; scenario 8 marks it)
  - A15 (the "Navigation" cells kept stale until a reload; Rule 3b; scenarios 4 and 7 mark it)
  - A18 (the item window asking on a close with nothing typed, holding the page while open, and closing without asking after a "Save" refused at the top right, with the caret still in a corrected box too; Rule 11a; scenario 5 marks it)
  - A21 (two journals of the same name hiding each other in the switcher; Rule 29)
  - A22 (the Site Administrator holding Reader alone: the manager's side menu and an "Error" window on the editorial pages that open; Rule 30a)
  - A25 (the initials menu left open by the Escape key; Rule 28)
  - A27 (the Site Administrator's "Dashboard" on the site's pages showing a task count in a narrow window's "Open Menu" list, and in a wide window from a site menu in the area "primary"; Rule 19c)
  - A29 (the header's lists opening rightwards in a right-to-left language, the first item's past the window's edge; Rule 16)
  - OPS2 ("Posting Mode" not kept, so "Archives" stays {OPS}; Settings bullet 2)
  - OPS4 ("No server in context!" on a settings address opened at the site's level {OPS}; Rule 26c; scenario 9 marks it)
- **No seed**:
  - a site with no journal offering the site's "Navigation" tab (Rule 1b; Actors row 2): every test install hosts the seeded journal
  - the principal contact's "Name" and "Mailing Address" both empty: the "Contact" tab refuses an empty "Name" (Settings bullet 3)
  - another theme with other areas: the default theme is the only one installed (Settings bullet 16; Rule 8)
- **Owned by another feature**:
  - every role without the Settings pages refused the Navigation tab (Actors row 1; [Journal identity & about pages](U07-journal-identity-and-about-pages.md) scenario 2)
  - the "Edit" shortcut shown to manager-level roles only (Actors row 5; Rule 25; [Journal identity & about pages](U07-journal-identity-and-about-pages.md) scenarios 1, 2 and 11)
  - "Edit" beside the headings of the "Submissions" page (Rule 25; *Submission intake configuration* scenarios 1 and 2), and the Announcements page's "Edit" (Rule 25; [Announcements](U12-announcements.md) scenario 1)
  - "Permit changes to Settings" unticked: no "Settings" group, the "Edit" shortcut kept (Settings bullet 10; [Journal identity & about pages](U07-journal-identity-and-about-pages.md) scenario 11)
  - "Permit changes to Settings" greyed out in the window of the viewer's only such role, and "OK" there taking the Settings pages away (Settings bullet 10; [Roles configuration](U54-roles-configuration.md#a11) A11 and scenario 5)
  - the journals switcher following the site's order once it is changed with "Order" (Rule 29; [Hosted journals](U59-hosted-journals.md) scenario 5)
  - "Logout as {username}" while impersonating (Rules 18, 28; [Login & sessions](U01-login-and-sessions.md) scenario 7)
  - message pages: a password reset sent, registration closed, "Registration complete" (Rule 26; [Login & sessions](U01-login-and-sessions.md) scenario 4, [Registration & account validation](U02-registration-and-account-validation.md) scenarios 1 and 5)
  - "Enable announcements" ticked: the "Announcements" item and side-menu entry (Settings bullet 1; [Announcements](U12-announcements.md) scenario 1)
  - "Privacy Statement" emptied: its item leaving the header (Settings bullet 4; [Journal identity & about pages](U07-journal-identity-and-about-pages.md) scenario 5)
  - registration closed: "Register" leaving the header (Settings bullet 5; [Registration & account validation](U02-registration-and-account-validation.md) scenario 5)
  - payments on {OJS}: the "Payments" and "Institutions" entries, then the "Subscriptions" and "My Subscriptions" items (Settings bullet 6; *Payments & APCs*)
  - "Disable Submissions" on: "Start A New Submission" leaving the side menu's groups, a Reader's "New Submission" staying (Settings bullet 7; *Submission intake configuration*)
  - the Author role a preprint server gives whoever opens "Make a Submission", and the side menu that follows {OPS} (Rule 30c; [Submission wizard](U21-submission-wizard.md#ops2) OPS2)
  - DOIs off, or on with no kind ticked: no "DOIs" entry (Settings bullet 8; *DOIs*)
  - institutional statistics ticked on the site and the journal: the "Institutions" entry (Settings bullet 9; [Institutions](U66-institutions.md))
  - a deleted series' item showing another series as chosen in its "Edit" window {OMP} (Rule 14c; [Catalog browse](U68-catalog-browse.md#a12) A12)
  - a "Custom Page" item's page and its "Preview" (Fields; *Custom pages & blocks*)
  - a "Page Footer" and a header logo set (Settings bullet 15; Rules 15a, 20; *Appearance & theming*)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-23), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|------------------------------|------|--------|--------|
| [A2](#a2) | A Section or Guest Editor's "Dashboard" on the journal's public pages opens the Profile page, with no task count | 🐞 | low | issues (claude), 2026-10-29 — re-verified |
| [A3](#a3) | The access-denied page a signed-in user gets has an empty heading and an unnamed browser tab | 🐞 | low | issues (claude), 2026-12-15 — re-verified |
| [A6](#a6) | The "Privacy Statement" and "Contact" notices send the manager to the wrong Settings tab | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A7](#a7) | In a narrow window the public header's menu button is named "Open Menu" in every language | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A12](#a12) | In the menu item window, a chosen type's description replaces the "Navigation Menu Type" heading and stays after "Choose a type..." | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A13](#a13) | On a press and a preprint server the notices still say "About the Journal" and "Settings > Journal" | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A14](#a14) | The site's "Add item" offers types the site has no page for, and such an item in the site's header leads to Login or a refusal | 🐞 | minor | probe (claude), 2026-12-23 — ❓ to 🐞 |
| [A15](#a15) | Website › "Navigation": after an item is renamed or removed, each menu's item list keeps the old items until a reload | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A18](#a18) | The item window asks before closing even when nothing was typed, and so does leaving the page; right after a "Save" refused at the top right it closes without asking | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A21](#a21) | The journals switcher in the editorial header leaves out every journal with exactly the current journal's name | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A22](#a22) | A Site Administrator holding only Reader in a journal gets an "Error" window on the editorial pages | 🐞 | low · crash: script | issues (claude), 2026-10-03 — re-verified |
| [A29](#a29) | In a right-to-left language the header menu's lists open rightwards, and the first item's list runs off the window | 🐞 | low | issues (claude), 2026-12-17 — re-verified |
| [OPS2](#ops2) | A preprint server's "Posting Mode" says "Saved" but keeps nothing, so the server goes on posting {OPS} | 🐞 | medium | issues (claude), 2026-10-01 — re-verified |
| [OPS4](#ops4) | {OPS} A server's settings address typed with the site's path refuses with "No server in context!", which says nothing a user understands | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A5](#a5) | The "About" item's notice promises a condition the header never applies | ❓ | minor | — |
| [A8](#a8) | A menu can only be arranged with a mouse | ❓ | user-visible | — |
| [A10](#a10) | A menu titled like another in other letter case is saved as a second menu | ❓ | minor | — |
| [A25](#a25) | The editorial header's initials menu stays open when Escape is pressed | ❓ | minor | — |
| [A27](#a27) | On the site's pages the Site Administrator's "Dashboard" shows a task count but opens the Profile page | ❓ | minor | — |

### All apps

<a id="a2"></a>
**A2 — A Section or Guest Editor's "Dashboard" on the journal's public pages opens the Profile page, with no task count** · 🐞 · low.
On a journal's public pages, "Dashboard" in the menu under the signed-in
user's name takes a Journal Manager or Editor, an assistant, a Reviewer
or an Author to the page they work from (Rule 19a). A Section Editor
(Series Editor on a press, Moderator on a preprint server), or on OJS a
Guest Editor, who holds none of those roles is taken to their Profile page
instead, although signing in put them on the Dashboard.
They never see their number of unread tasks on the public pages either.
It is missing beside their name in the header. In a narrow window or on a
phone, the header collapses into an "Open Menu" list, and its "Dashboard"
entry has no number either. The other roles see the number in both places
([Notifications center & email preferences](U05-notifications-center-and-email-preferences.md#a3)).
A separate fault hides every role's number beside the name when a journal
has more than one language under "Forms"
([Notifications center & email preferences](U05-notifications-center-and-email-preferences.md#a15) A15).
On such a journal the other roles still see it after "Dashboard" in the
narrow menu, and these editors do not.
Their "Dashboard" has led to the Profile page since 3.1 (2017); 3.0
took them to their submissions.
Basis: probe, 2026-10-28; issue report refresh walk, 2026-10-29. <sup>f-a2</sup>

<a id="a3"></a>
**A3 — The access-denied page a signed-in user gets has an empty heading and an unnamed browser tab** · 🐞 · low.
A signed-in user who opens a page their role may not see gets the
access-denied page. Its heading is empty, its breadcrumb ends "Home /"
with nothing after it, and the browser tab shows only the journal's
name, or nothing at all on the site's own pages. Below that, the page
reads "The current role does not have access to this operation.".

The page has no name anywhere, so a screen reader announces a heading
with no text and a list of tabs shows a tab without a name.

A page refuses a signed-in user this way whenever their role may not
open it: a settings or administration address opened by a role without
access, an old bookmark, a link a colleague sent, a role that has since
been removed. A signed-out visitor who opens such a page is sent to
Login.

A refused file download answers otherwise, and the same to a signed-in
user and a signed-out visitor, whom it does not send to Login. A
Publisher Library file without "Public Access" reads "403 Forbidden". The
address of a submission's file, copied from the workflow, shows a line of
raw data holding "The current role does not have access to this
operation.".
Basis: probe, 2026-12-23. <sup>f-a3</sup>
Report: refresh owed — the 3.5 drive of 2026-12-23 saw two answers to a refused file download, not "403 Forbidden" alone: a Publisher Library file without "Public Access" reads "403 Forbidden", while a submission file's address shows a line of raw data holding the refusal sentence, and neither sends a signed-out visitor to Login; the last paragraph of the report's Summary says "403 Forbidden" for every file; its Cause (`authorizationDenied()`) is not touched (2026-12-23)

<a id="a5"></a>
**A5 — The "About" notice describes a condition that never applies** · ❓ · minor.
The eye icon on an "About" item says "This link will only be displayed if
you have filled out the About the Journal section under Settings >
Journal." The header shows the item whatever that text holds; with the
text empty it opens a page with a heading alone.
Question: should an empty "About the Journal" hide the item, or should the
notice go? Lean: drop the notice (the page still carries the masthead
links under "About"); the item is useful either way.
Basis: probe. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — Two notices name the wrong Settings tab** · 🐞 · low.
The eye icon of a "Privacy Statement" item points the manager to
"Settings > Workflow > Submissions", and that of a "Contact" item to
"Settings > Contact". Neither place exists: the privacy statement is on
Settings › Website › "Setup" › "Privacy Statement", and the contact on
Settings › Journal › "Contact" (Settings › Press › "Contact" on a press,
Settings › Server › "Contact" on a preprint server). A manager following
the notice looks in the wrong place first. The texts went wrong in
several changes since 2017. Shared with [A13](#a13) in one report.
Basis: probe, 2026-10-03. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — In a narrow window the public header's menu button is named "Open Menu" in every language** · 🐞 · low.
In a narrow browser window, as on a phone, the public header's menus
fold behind a button drawn as three lines. That button's name, the
words a screen reader speaks for it, is "Open Menu" in every interface
language, French included. On the same French page the search link
reads "Rechercher", and the skip links are in French too. On a journal's
pages the menu entries are in French only while French is also ticked
under "Forms" (Rule 12); the site's own are.

The button still opens and closes the menus. A screen-reader user
reading the site in another language hears one English button among
translated controls, at the top of the page.

It shows on the journal's, press's, server's and site's pages in the
default theme and in any theme that keeps the default header, whenever the
window is narrow enough to fold the menus.
Basis: probe, 2026-12-23. <sup>f-a7</sup>
Report: refresh owed — the 3.5 drive of 2026-12-23 saw the menu entries of a French page in English ("Current", "Archives", "About", "Register", "Login"; "Catalog" on a press) while French is ticked under "UI" alone, and in French only with French under "Forms" too or on the site's pages; the report's Summary says they are in French, and its Observed lists French entries on the default dataset; the button and its Cause (`header.tpl`) are not touched (2026-12-23)

<a id="a8"></a>
**A8 — Menus can only be arranged with a mouse** · ❓ · user-visible.
In the menu window, items move only by dragging; they cannot be focused
or moved with the keyboard, so a manager who works without a mouse
cannot add an item to a menu, reorder it or nest it.
Question: must the menu window offer a keyboard way to move items?
Lean: yes, a defect; the gap is old, but every other settings screen
works from the keyboard.
Basis: probe. <sup>f-a8</sup>

<a id="a10"></a>
**A10 — A title in other letter case passes as a new menu** · ❓ · minor.
"Add Menu" refuses the title of another menu of the same journal with
"This title already exists for another navigation menu.", but the same
title in other letter case ("primary navigation menu" beside "Primary
Navigation Menu") is saved, and the "Navigation" table then lists two
menus that differ only in case.
Question: should the duplicate-title check ignore letter case? Lean:
yes; the refusal exists so that two menus cannot be mistaken for each
other, and letter case alone does not tell them apart.
Basis: probe. <sup>f-a10</sup>

<a id="a12"></a>
**A12 — In the menu item window, a chosen type's description replaces the "Navigation Menu Type" heading and stays after "Choose a type..."** · 🐞 · low.
In the "Add item" or "Edit" window of Settings › Website › "Navigation",
choosing a type in "Navigation Menu Type" shows that type's description
twice. It appears in the line under the list, as expected, and also in
place of the heading "Navigation Menu Type" above the list. An item's
"Edit" window opens with the heading already replaced.

Setting the list back to "Choose a type..." changes neither text. The
heading should read "Navigation Menu Type" again, and the line "Select a
Navigation Menu Type or Custom to make your own". Instead both go on
describing the type chosen before.

The name a screen reader gives the list is built from both texts, so
once a type is chosen the list is named by the description twice, never
"Navigation Menu Type". Nothing
is saved wrong: the list shows the chosen type, and "Save" with "Choose
a type..." is refused.
Basis: probe, 2026-10-03. <sup>f-a12</sup>

<a id="a13"></a>
**A13 — A press's and a preprint server's notices speak of a journal** · 🐞 · low.
On a press and a preprint server, three texts of the Navigation tab read
as on a journal: the "About" item's notice ("…the About the Journal
section under Settings > Journal."), the "About" type's description in
"Add item" ("Link to a page displaying the About the Journal content in
Settings > Journal"), and the red warning on a menu item that has items
under it, on the installed menus "About" and the item named after the
manager's username (Rule 7b: "…a second menu item, "About the
Journal", …"). There the screens read "About the Press" and "Press"
("About the Server", "Server"), so the manager is sent to names the
screen does not use. The "Contact" notice names no journal there; only
its place is wrong ([A6](#a6), the same report).

On a preprint server a fourth text is out of place: the "Archives" type
opens the list of preprints, but "Add item" describes it as "Link to
your issue archive.".
Basis: probe, 2026-12-23. <sup>f-a13</sup>
Report: refresh owed — the 3.5 drive of 2026-12-23 adds a fourth text on a preprint server, the "Archives" type's description in "Add item", "Link to your issue archive.", for a type that opens the list of preprints; the report's title, Summary and Steps name three texts, and its Proposed fix would have to cover the description the preprint server's `NavigationMenuService` gives `NMI_TYPE_ARCHIVES` (2026-12-23)

<a id="a14"></a>
**A14 — The site's item window offers types with no site page** · 🐞 · minor.
On the site's Navigation tab, "Navigation Menu Type" lists the journal's
types: "About", "Submissions", "Editorial Masthead", "Contact",
"Privacy Statement", and "Current Issue", "Archives", "Subscriptions",
"My Subscriptions" {OJS}, "Catalog", "New Releases" {OMP}, "Archives"
{OPS}. None of these has a page on the site, and the window does not say
so.

Placed in a menu of the site, "About", "Editorial Masthead" and
"Submissions" items show to everyone, and so do "Subscriptions" {OJS},
"Catalog" and "New Releases" {OMP}. Pressed, they take a signed-out
visitor to Login, and a signed-in user to a page reading "You cannot call
this operation without a context (press, journal, conference, etc).". A
"My Subscriptions" item {OJS} leads back to the site's home page. "Contact",
"Privacy Statement", "Current Issue" {OJS} and "Archives" {OJS OPS} never
show, though the menu holds them.
Basis: probe, 2026-12-23. <sup>f-a14</sup>
Re-checked: probe (claude), 2026-12-23 — ❓ to 🐞: the items were placed in
the site's header and pressed.

<a id="a15"></a>
**A15 — Website › "Navigation": after an item is renamed or removed, each menu's item list keeps the old items until a reload** · 🐞 · low.
On Settings › Website › "Setup" › "Navigation", a Journal Manager
renames a navigation item, or removes one, and the "Navigation Menu
Items" table changes at once. The "Navigation" table above it does not
change until the page is reloaded. After a rename, each menu's
"Navigation Menu Items" cell still shows the old title. After a
removal, it still shows the removed item and the items that sat under
it.

The menus themselves are stored and shown to readers as changed. Adding
an item, and arranging items in a menu's window, leave the table
current. The Site Administrator's own "Navigation" tab behaves the same.
Basis: probe, 2026-10-03. <sup>f-a15</sup>

<a id="a18"></a>
**A18 — The item window's question on closing does not follow what changed** · 🐞 · low.
A manager opens "Add item" or an item's "Edit" on Settings › Website ›
"Navigation", types nothing, and closes the window with its back arrow.
The browser asks "The data on this form has changed. Do you wish to
continue without saving?", though nothing changed. Escape and a click
beside the window close it the same way, so they ask too; the window
has no "Cancel". While the window is open it covers the page, so the
manager can leave only through the browser (typing an address,
reloading, going back), and each raises the browser's "Leave site?"
question. The menu window asks only after a typed title or a chosen
area (Rule 6a).

Right after a refused "Save" it is the other way round: the window
stays open with the entries and a notice at the top right says why,
but the back arrow, Escape or a click beside the window then closes it
at once, with no question, and the entries are gone; leaving the page
does not ask either. Every refusal shown at the top right does it, in
the menu window too (a title or an area already in use): a missing type,
an address that is not a full web address, a path with characters other
than letters, digits, ".", "/", "-" and "_", or a path another item
already uses. A "Save" refused for an empty "Title", under the box, does
not: closing still asks.

After such a notice the question comes back only once the manager has
left the box they corrected. With the caret still in it, the back arrow
asks, but Escape or a click beside the window closes the window at once
and the new text is lost, and a typed address or a reload does not ask
(Rule 11a). The two halves have different causes, in two reports.
Basis: probe, 2026-12-23. <sup>f-a18</sup>
Report: refresh owed — the 3.5 drive of 2026-12-23 narrows and widens the refused-save report (pkp-e2e#651): a "Save" refused for an empty "Title" does not drop the question; after any other refusal, text typed with the caret still in the box is lost unasked on Escape or a click beside the window, and a typed address or a reload does not ask, so its Way round ("Changing any box after the refusal also brings the question back") holds only once the box is left; it rests on `FormHandler.js` `submitHandler_()`, `formChange()` and `containerCloseHandler()`; the report of the other half (pkp-e2e#650) is not touched (2026-12-23)

<a id="a21"></a>
**A21 — The journals switcher in the editorial header leaves out every journal with exactly the current journal's name** · 🐞 · low.
The journals switcher leaves out every journal with the current
journal's name. An Author enrolled in two journals of the same name sees
the sitemap icon on either, and it opens an empty list; the Site
Administrator on one of them is offered every journal but its namesake,
while from a third journal both are listed.
Basis: probe, 2026-10-03. <sup>f-a21</sup>

<a id="a22"></a>
**A22 — A Site Administrator holding only Reader in a journal gets an "Error" window on the editorial pages** · 🐞 · low · crash: script.
A Site Administrator whose manager role in a journal has been removed
keeps the manager's side menu there. Every editorial page of that journal
that opens for them then opens with a window "Error", "The current role
does not have access to this operation.".

A journal's Settings pages open with the window too; a press's and a
preprint server's give the access-denied page, with no window. A preprint
server's "Make a Submission" opens with no window and makes the
administrator an Author, after which no page of that server shows it
(Rule 30c).

"Editor Dashboard" offers none of its usual lists ("Assigned to me",
"Active submissions" and the rest); it holds "Start A New Submission"
alone. The dashboard behind the window shows the journal's submissions
in one list headed "undefined (…)". On a journal and a press the page's
script fails for each submission with a reviewer assigned: its row shows
no editorial activity and no "View" button, so the administrator cannot
open the submission from there, where a Journal Manager reads "Ongoing
review - request accepted" and "View". Other rows show both, and so does
every row on a preprint server. The window closes with "OK" and the page
behind it works (Tools, Statistics, a journal's Settings).

The manager role can only be removed while the administrator holds
another role there, so in practice this is an administrator left with
Reader alone.
Basis: probe, 2026-12-23. <sup>f-a22</sup>
Report: refresh owed — the 3.5 drive of 2026-12-23 changed the reach and one symptom: a press's and a preprint server's Settings pages give the access-denied page with no window, a preprint server's "Make a Submission" opens with none and ends the fault there by making the administrator an Author; and the page script's `TypeError` (`currentUserAssignedRoles.forEach`) comes from each submission with a reviewer assigned, whose row loses its editorial activity and "View" (OJS, OMP), so the administrator cannot open it from the list (2026-12-23)

<a id="a25"></a>
**A25 — The initials menu does not close on Escape** · ❓ · minor.
In the editorial header, the menu the initials open (Rule 28) stays
open when the Escape key is pressed; it closes only when the initials
are pressed again or the focus leaves the menu (a Tab past its last
entry, a press elsewhere on the page). The public header's
"About" list (Rule 16) and the menu window (Rule 6) both close on
Escape.
Question: should the initials menu close on Escape too? Lean: yes;
Escape is the key a keyboard or screen-reader user reaches for to close
a menu, and the other menus here answer it.
Basis: probe, 2026-10-28. <sup>f-a25</sup>

<a id="a27"></a>
**A27 — On the site's pages the Site Administrator's "Dashboard" shows a task count but opens the Profile page** · ❓ · minor.
On the site's home page, in a narrow window's "Open Menu" list, the
Site Administrator's "Dashboard" reads "Dashboard" followed by their
number of unread tasks ("Dashboard 2" with two unread, "Dashboard 0"
with none), as on a journal's pages (Rule 19b); in a wide window the
item shows no number. Pressed, at either width, it opens the Profile
page, the same page as "View Profile", not the Dashboard the number
belongs to (Rule 19c). No other user's "Dashboard" on the site's pages
carries a number, and no username there does, the Site
Administrator's included.
Question: should the number go now that the item opens the Profile
page? Lean: yes, unintended; the change that sent the item to the
Profile page left the number in place, and every other user's item that
opens the Profile page has none.
Since: 2026-10-22 · Basis: probe, 2026-10-29. <sup>f-a27</sup>

<a id="a29"></a>
**A29 — In a right-to-left language the header menu's lists open rightwards, and the first item's list runs off the window** · 🐞 · low.
On a journal, press or preprint server read in a right-to-left
language such as Arabic, the default theme's header menu runs from the
right of the screen, but an item's list still opens from the item's
left edge and runs rightwards.

When a manager has moved "About", the only item with a list, to the
top of the menu order, it is drawn rightmost, and pointing at it shows
its list running past the window's right edge. The list's box runs off
the screen and its entries' text sits at that box's right side, so
every entry is cut short and "Contact", the list's last entry, does not
show at all. The page cannot be scrolled sideways to bring them back.
Opened from the keyboard, the list lands in the same place.

Nothing is lost: a click on "About" opens the list inside the window,
and Tab reaches each entry. In the menu as installed, with "About" last
in the order and so drawn leftmost, the list opens on the wrong side.
On a journal it lies over the neighbouring items and stays readable; on
a press and a preprint server it already runs a few pixels past the
window's edge.
Since: 2018-02-13 · Basis: probe, 2026-12-17. <sup>f-a29</sup>

### OPS

<a id="ops2"></a>
**OPS2 — A preprint server's "Posting Mode" says "Saved" but keeps nothing, so the server goes on posting** · 🐞 · medium.
On a preprint server's Settings › Distribution › "Access", choosing
either "Posting Mode" choice and pressing "Save" shows "Saved". The next
load of the tab shows neither choice selected. When "OPS will not be
used to post the server's contents online." is chosen and "Save" shows
"Saved", the server goes on posting: "Archives" stays in the header, and
visitors and Readers still open the list of preprints, each preprint and
its PDF. Losing the other choice, "The server will provide open access
to its contents.", changes nothing, since the server posts openly by
default. If the choice were kept, the server's existing code would hide
"Archives" and refuse visitors and Readers the list, each preprint and
its PDF; the sentence a refused Reader should see exists in no language.
Basis: probe, 2026-10-01. <sup>f-ops2</sup>

<a id="ops4"></a>
**OPS4 — A server's settings address typed with the site's path refuses with "No server in context!", which says nothing a user understands** · 🐞 · low.
A preprint server's settings page has a **site-level address** when the
server's path in it is replaced by `index`, the site's own path: for
Settings › Website, `/index.php/index/en/management/settings/website`
instead of `/index.php/publicknowledge/en/management/settings/website`.
The Site Administrator and the server's manager who open it get the
access-denied page reading "No server in context!". A signed-out
visitor gets the Login page first, and the same page after signing in.

"In context" is a developer's word: the sentence does not tell the user
that the address names no server. A journal and a press say so on the
same page: "No journal was found that matched your request." ("No
press was found that matched your request."). OJS and OMP reworded
their sentence in 2022; OPS was left out.

The user reaches a site-level address by typing or editing it, and the
server's own address opens the page.
Basis: probe, 2026-10-03. <sup>f-ops4</sup>

### Retired

<a id="a1"></a>
**A1 — Screen readers announced the "i" (help) icon as a raw code** · ✅ · retired. Fixed upstream (`pkp/ui-library#1050`, for `pkp/pkp-lib#12719`).

<a id="a4"></a>
**A4 — Site Settings › "Navigation": "Add Menu" and a menu's "Edit" opened nothing** · ✅ · retired. Not on this version.

<a id="a9"></a>
**A9 — A third level is saved but never shown** · ✅ · retired. Not on this version.

<a id="a11"></a>
**A11 — The item window refuses most saves without saying why** · ✅ · retired. Overturned: not a bug.

<a id="a16"></a>
**A16 — With every navigation menu item removed, "Add Menu" says to drag items and that all items are assigned** · ✅ · retired. Not on this version.

<a id="a17"></a>
**A17 — Discarded changes still hold the page** · ✅ · retired. Overturned: not a bug.

<a id="a19"></a>
**A19 — The French "Editorial Masthead" item reads a raw code** · ✅ · retired. Fixed upstream.

<a id="a20"></a>
**A20 — The French initials menu's language heading reads a raw code** · ✅ · retired. Fixed upstream.

<a id="a23"></a>
**A23 — In French the side menu shows raw codes** · ✅ · retired. Overturned: a missing translation is no finding.

<a id="a24"></a>
**A24 — In French the Navigation tab's windows show raw codes** · ✅ · retired. Overturned: a missing translation is no finding.

<a id="a26"></a>
**A26 — A role kept out of Settings can still add, rename and rearrange the journal's navigation menus** · ✅ · retired. Not on this version.

<a id="a28"></a>
**A28 — In a narrow window "About" and the username open a page instead of only their list** · ✅ · retired. Not on this version.

<a id="ojs1"></a>
**OJS1 — Menu window marks "Subscriptions" and "My Subscriptions" items with no eye, so their notices never show** · ✅ · retired. Not on this version.

<a id="ops1"></a>
**OPS1 — No "Content" group while public comments are off** · ✅ · retired. Not on this version.

<a id="ops3"></a>
**OPS3 — On a preprint server's French (Canada) pages, screen readers hear the "Developed By" heading as a text key** · ✅ · retired. Overturned: a missing translation is no finding.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-23: OJS
`b1c1313f99`, OMP `b75351846` and OPS `16a531add7`, all three with lib/pkp
`eb51e78f65`; lib/ui-library `0f33b2fc` on OJS and OMP, `71c96fb7` on OPS
(the two differ in nothing under `src`). Labels are resolved app locale
first, then lib/pkp, then the plugin's own. Every probe dated 2026-12-23 was
driven on this version, on fresh scratch contexts and read-only on
`publicknowledge`; its scripts are kept in
`lines/stable-3_5_0/shared/playwright/checks/U08-stable-3_5_0/`. That drive
read the body and the register line by line, the claims whose note gives an
older date included, all but the few no screen shows. The older probes and
test runs were driven on the apps' development line, unless a note names
this version; they stay as the history of a claim.

<a id="fn-v1"></a>
**v1** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Actors row 1): a user holding only a role made with "Create New Role" at
the manager level, "Permit changes to Settings" unticked, had no "Settings"
in the side menu and got the access-denied page at the address of Settings ›
Website › "Setup" › "Navigation"; so did a Production Editor whose box was
unticked (OJS, OMP). After a reload the Journal Manager's two tables read as
before.

<a id="fn-v2"></a>
**v2** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Fields, the menu window; Rule 6; A10), as Journal Manager of a scratch
journal: the windows' headings, boxes and buttons as Fields gives them, one
"Title" box on a journal with two form languages too; 260 characters typed,
255 kept. "Save" with "Title" empty: "This field is required." under the
box, nothing sent. Spaces alone, the title of another menu and an area in
use were each refused by a notice at the top right, 0.2 to 0.6 s after the
press and gone about 5 s later, with no text in the window, no box marked
and "Save" free to press again; the title and the area together gave one
notice with both sentences. No refusal added a menu after a reload or
changed the public header. "primary navigation menu" at "None" was saved
beside "Primary Navigation Menu".

<a id="fn-v3"></a>
**v3** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Rules 2, 3a), as Journal Manager of a new scratch journal: the cells word
for word as Rule 3a lists them, 17 items (16 on a press and a server), none
titled "Home". "About" dragged to the top and saved: the cell read "About",
its five sub-items, then the rest, at once and after a reload. Code: each
app's `registry/navigationMenus.xml` and note i.

<a id="fn-v4"></a>
**v4** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Rules 4, 4a), as Journal Manager with one unread task: both panels blank
with no text once every item was removed; "{username} 1" and "Dashboard 1"
on the left, the titles alone on the right. "Dashboard" dropped on the left
of a second menu read "Dashboard", and "Dashboard 1" once the menu was saved
and opened again. With French ticked under "Forms" beside English the
username read bare and "Dashboard 1" kept its number; the site's own window,
on a site with two languages, read "admin" and "Dashboard" with its number.

<a id="fn-v5"></a>
**v5** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Rules 5–5d; A8), as Journal Manager in the "Primary Navigation Menu"
window: an item moved when held by its title, the arrows icon or the blank
of its row, not by its eye or warning icon; the slots showed under the
top-level items with nothing under them, none under a nested item. "About"
under "Announcements" gave Rule 5a's list, kept after "Save" and shown
signed out; "Announcements" dragged to the right arrived as single entries
at the end. Rule 5d: held two seconds over the slot right above and
released, "Archives" (slot of "Current") and "About" (slot of
"Announcements") on a journal, "Announcements" (slot of "Catalog") and
"About" (slot of "Announcements") on a press, "Archives" (slot of
"Announcements") and "About" (slot of "Archives") on a server went back to
their places; moved past another item and back first, each was taken.
Keyboard: Tab stops only at the eye and warning buttons, "Cancel", "Save"
and the window's top; the arrow keys, alone or with Alt or Control, Enter
and Space move nothing.

<a id="fn-v6"></a>
**v6** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Rules 7–7b; the item types table), as Journal Manager: the icons and
notices of every item of both windows as the rules and the table give them;
the red icon came as soon as "Search" was dropped under another item, went
when it was dragged out, and "About" lost it under "Unassigned Menu Items".
"OK" and Escape each closed the notice alone. {OJS} Items of type
"Subscriptions" and "My Subscriptions" carried the eye with the table's
notices, and neither showed in the header with payments off.

<a id="fn-v7"></a>
**v7** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Fields, the item window and the item types table), as Journal Manager: the
types of the table, no "Home"; no box but "Path", "Content" and "Preview"
for "Custom Page", "URL" for "Remote URL" and {OMP} the list of series or
categories. With French ticked under "Forms", "Title", "URL" and a "Custom
Page"'s "Content" each had an English and a French box.

<a id="fn-v8"></a>
**v8** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Rules 6–6b), as Journal Manager in the "Primary Navigation Menu" window,
each state crossed with each way out. "Cancel" never asked. The back arrow,
Escape and a press beside the window asked after a title typed and its box
left, or a changed area; not with nothing changed, after a drag alone, or
right after a refused "Save"; after a refusal and a title typed again they
asked. With the caret still in "Title" the back arrow asked, while Escape
and a press beside closed at once, and the browser's leave question came
when the page was left 2.5 s later; the page left with the window open and
the caret in the box raised none. A reopened window showed what was stored
before. Enter in "Title" opened the notice of the first icon ("This link
will only be displayed if you have enabled announcements under Settings >
Website." in this window) and sent nothing; with every item removed it saved
the menu.

<a id="fn-v9"></a>
**v9** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Rules 15b–19c), at 1280 and 375 px, signed out and signed in at each level:
no menu link carried `aria-current` or was drawn otherwise on its own page;
"About" and the username opened their lists pointed at, pressed or given
Enter, spoken as a link with a menu, collapsed or expanded, the address
unchanged. A second press or Escape with the pointer still on the item left
the list showing; with the pointer off it, the list closed. A list opened
with Enter closed when Tab passed its last entry. At 375 px every list
showed open and pressing "About" or the username left the page. "Dashboard"
and its number were pressed and read for every level at both widths: {OJS}
the Subscription Manager's opened the Profile page with no number; an item
of type "Dashboard" placed in the primary menu read "Dashboard 0" for the
Journal Manager and "Dashboard 63" for `admin`, on the site's header too, at
1280 px, and showed no number to a Reader or a Section Editor. With French
under "Forms" beside English no username carried a number in the public
header.

<a id="fn-v10"></a>
**v10** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Rule 24; Settings bullet 14): at 1 per page "1-1 of 3 Next", "Previous 2-2
of 3 Next", "Previous 3-3 of 3"; at 2 "1-2 of 3 Next", "Previous 3-3 of 3";
at 25 none. Read on the issue archive {OJS}, the catalog and a series' page
{OMP}, the preprint list and a section's page {OPS}, and a category's and a
subcategory's page on all three.

<a id="fn-v11"></a>
**v11** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Rules 26a, 26b), as Author, Reader, Section Editor, an assistant, Reviewer,
Guest Editor {OJS}, the Subscription Manager {OJS} and a manager-level role
without the Settings pages: an empty heading, "Home /" with nothing after
it, the tab "| {journal's name}" and an empty one on the site's page, Rule
26a's sentence and no link but "Home"; a missing issue {OJS} and book {OMP}
gave Rule 26b's sentences.

<a id="fn-v12"></a>
**v12** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Rule 27b), as Journal Manager and as Author: the "i" icon named "Help" in
the dark bar and in the strip atop the Tasks window, "Aide" in both with the
interface in French; no visible text and no tooltip. Code:
`TopNavActions.vue` reads `t('help.help')`, and that key is in each app's
`uiLocaleKeysBackend.json` and lib/pkp locale at this version's commits.

<a id="fn-v13"></a>
**v13** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Rule 30, 30c; Actors row 8; Settings bullet 7), one account per level and
several holding two roles: the entries, groups and their order as the table
gives them; "Start A New Submission" last in its group and never twice; none
for a Reviewer; no side menu for the Subscription Manager while payments are
off. With "Disable Submissions" ticked, "Start A New Submission" went and
the Reader's "New Submission" stayed, opening "Make a Submission" with "This
journal is not accepting submissions at this time. …" ("This press …", "This
server …"). {OJS} With payments on, a manager-level role without "Permit
changes to Settings" read "Tools", "Institutions", "Payments" at the end.
"New Submission" was highlighted on "Make a Submission" for the Reader
alone; after "Begin Submission" nothing was, and nothing was on the pages
Rule 30 names. OPS: opening "Make a Submission" gave a Reader, a user with
no role, a Section Editor and `admin` holding Reader alone "My Submissions
as Author" from the next page; on OJS and OMP nothing changed before "Begin
Submission". Settings › Website had the tabs "Appearance", "Setup" and
"Plugins".

<a id="fn-v14"></a>
**v14** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Actors row 7; Rules 29, 29a). `admin` kept the page from the Dashboard, the
five Settings pages, "Announcements", "Institutions", "Tools", every
Statistics page and "Issues" {OJS}, and landed on the Dashboard from "DOIs",
"Payments" {OJS}, "Catalog" {OMP}, the submission wizard, the Profile page
and Administration; from another list of the Dashboard the chosen journal
opened at "Assigned to me". An Author, a Journal Manager, a Section Editor
and a Reviewer landed on their own list; an assistant was not switched, the
link being the same `{journal}/submissions` address ([→
landing](U22-my-submissions.md#landing)). A Reader and {OJS} the
Subscription Manager got the access-denied page there. A journal not enabled
publicly was offered to `admin` and to its Journal Manager, not to a Section
Editor or an Author holding a role in it.

<a id="fn-v15"></a>
**v15** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Rule 1b), as `admin` on a site with scratch journals: "Add Menu" with
"Title", the areas "None", "primary" and "user", a blank left panel and the
site's items on the right; "Save" gave "Navigation menu was successfully
added" and the row; "User Navigation Menu" › "Edit" had its title, its items
on the left and a blank right panel; a site title already in use was refused
as on a journal; the added menu was removed. The site's home page signed out
was unchanged.

<a id="fn-v16"></a>
**v16** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Rule 16; A29), 1280 px wide, on a page set right to left: with "About" on
top, its list, pointed at or opened with Enter, ended 74 px past the
window's edge on OJS and OPS, 81 px on OMP, every entry cut and "Contact"
wholly outside, with no sideways scroll; opened by a mouse press it ended 5
px inside. In the installed order it was inside on OJS, over the
neighbouring items, 5 px past the edge on OMP and 13 px on OPS.

<a id="fn-v17"></a>
**v17** — Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(Rule 30a; A22), as `admin` with the manager role ended on a scratch journal
and Reader left: the "Error" window on the Dashboard, Tools, Statistics,
DOIs and the Profile page of all three, on "Make a Submission" of a journal
and a press, and on a journal's Settings pages; a press's and a server's
Settings pages gave the access-denied page with no window; a server's "Make
a Submission" opened with none, and Tools after it with none. The side menu
held Rule 30a's entries, "Issues" on a journal, "Catalog" on a press,
neither on a server. The list's heading and rows are note f-a22's.

<a id="fn-a"></a>
**a** — Surfaces: `lib/pkp/templates/management/website.tpl` tab
`setup` › side tab `navigationMenus` (label `manager.navigationMenus`
"Navigation") loads `grid.navigationMenus.NavigationMenusGridHandler` and
`NavigationMenuItemsGridHandler`; `lib/pkp/templates/admin/settings.tpl`
side tab `nav` loads the same two grids at site level. Public frame:
`lib/pkp/templates/frontend/components/header.tpl` (`{load_menu
name="primary"}`, `{load_menu name="user"}`), `footer.tpl`,
`breadcrumbs.tpl`, `pagination.tpl`, `editLink.tpl`, each app's
`templates/frontend/components/skipLinks.tpl`. Editorial frame:
`lib/pkp/templates/layouts/backend.tpl` with ui-library `TopNavActions`,
`SideNav`, `SkipLink`. No theme in the three checkouts overrides these
templates (only `plugins/themes/default`, which has no template folder).

<a id="fn-b"></a>
**b** — The tab sits on the Settings › Website page, gated as [→ settings
access](U07-journal-identity-and-about-pages.md#settings-access) describes
(`ManagementHandler::authorize()`). On Users & Roles › Roles every role's
row, the manager role's included ("Journal manager", "Press manager",
"Preprint Server manager"), has the "Settings" arrow with "Edit" and
"Remove" (`UserGroupGridRow::initialize()`). Live-probed 2026-09-23 (Actors
row 1; Settings bullet 10; all three apps): Section Editor, assistant (OPS:
Editorial Board Member), Reviewer, Author, Reader, the Subscription Manager
{OJS} and an Editor or Production Editor whose box was unticked (OJS, OMP)
had no "Settings" group and got "The current role does not have access to
this operation." at `…/management/settings/website#setup/navigationMenus`;
signed out, the Login page. The unticked Editor's About page still offered
"Edit" ("Edit About the Journal"; OMP "Open a new page to edit this
information"), which landed on that access-denied page. Live-probed
2026-09-30 (Settings bullet 10; all three apps, OPS included), as a user
holding only a custom manager-level role with the box unticked: Settings ›
Website answered with the access-denied page. Both grids add
`CanAccessSettingsPolicy` (`NavigationMenusGridHandler::authorize()`,
`NavigationMenuItemsGridHandler::authorize()`), so the menu window's and the
item window's own requests are refused with the tab; there is no other way
in to a journal's menus. Live-probed 2026-12-23 on `stable-3_5_0`, all three
apps, two runs (Settings bullet 10): the manager role's window opened with
"Permit changes to Settings" ticked, greyed out for a Journal Manager
holding that role alone, free for one who also held the Editor role (OJS,
OMP). "OK" with nothing changed gave "Your changes have been saved." and the
browser's "Access denied."; "Settings" was gone from the side menu of that
manager and of a second Journal Manager, and the Settings address gave the
access-denied page. `admin` ticked the box in the same window and it came
back. `UserGroupFormHandler.js` `updatePermitSettings()` disables the box, a
disabled box is not posted, and `UserGroupForm::execute()` stores it as off.
A preprint server installs no other role with the Settings pages.

<a id="fn-c"></a>
**c** — `AdminHandler::siteSettingsAvailability()`: `'navigationMenus' =>
$isMultiContextSite`, where `$isMultiContextSite =
app()->get('context')->getCount() !== 1`: the tab is withheld at a count
of exactly one and offered at any other, zero included (the method's own
comment: "The multi context UI is also displayed when the journal has no
contexts"). The no-journal site is by the code, not seen (read
2026-10-03, with A4's issue report, all three apps sharing the handler):
the test installs always host the seeded journal, so the state cannot be
built there. Install defaults (seed-facts, 2026-09-16): the Site Settings
"Navigation" side tab appears once a second context exists. At site level
the grids load `context_id` 0 (`SITE_CONTEXT_ID`) menus and items, and
`load_menu` on a page without a context reads the same. Live-probed
2026-09-23 (Actors row 2; Rule 1b; all three apps): with one journal,
Site Settings offered "Site Setup", "Languages", "Bulk
Emails", "Statistics" and no "Navigation"; with scratch journals
present, "Site Setup" listed "Navigation" with the two tables; a Journal
Manager at `index/admin/settings` got the access-denied page. The site's
home, `index/login` and `index/user/register` carried the site's user
menu and no primary menu.

<a id="fn-d"></a>
**d** — `header.tpl` and `footer.tpl` are included by every frontend page
template; `message.tpl` and `error.tpl` too. Journals closed to signed-out
visitors: [Journal identity & about
pages](U07-journal-identity-and-about-pages.md) Rule 22
(`RestrictedSiteAccessPolicy`). Live-probed 2026-09-23 (Actors row 3; Rule
15; all three apps): the header in the order skip links, name, primary menu,
"Search", user menu on every page read, signed out and at every level; with
"Users must be registered and log in to view the journal site." saved, a
signed-out visitor's home, About and Search addresses landed on Login, which
kept the header, "Home / Login" and the footer. Live-probed 2026-12-23 on
`stable-3_5_0`, all three apps, two runs (Rule 15d): the page a published
PDF {OJS OMP OPS}, HTML {OJS OMP} or XML {OJS} file opens on held no public
header, skip link, menu, "Search", sidebar or footer, the item's own page
beside it holding them all; the bar held a return arrow, a title and, for
a PDF, "Download"; the XML reader had no bar. The title was the item's own,
a link, over a PDF {OJS OPS} and an HTML file {OJS OMP}; over a book's PDF
{OMP} it was the file's name, "article.pdf", as plain text (`span.title` in
the `display.tpl` of OMP's `pdfJsViewer` plugin). Test run 2026-12-23
(scenario 10): the bar read "article.pdf" on the press, and the article's
and the preprint's title on the journal and the preprint server.

<a id="fn-e"></a>
**e** — `PKPNavigationMenuService::getDisplayStatus()`:
`NMI_TYPE_USER_LOGIN` shown when `!Validation::isLoggedIn()`;
`USER_REGISTER` when not logged in and `!disableUserReg`; `USER_LOGOUT`,
`USER_PROFILE`, `USER_DASHBOARD` when logged in; `ADMINISTRATION` when
logged in with `ROLE_ID_SITE_ADMIN` at `SITE_CONTEXT_ID`. Logout while
logged in as another user: title `user.logOutAs` with the current (worn)
user's username, URL `login/signOutAsUser`. Dashboard: when the user
`hasRole([MANAGER, ASSISTANT, REVIEWER, AUTHOR], contextId)` or is site
admin, the title is replaced by
`frontend/components/navigationMenus/dashboardMenuItem.tpl` (title plus
`<span class="task_count">{$unreadNotificationCount}</span>`), with no
context check, so the site administrator's item keeps the count on the
site's pages, where the theme shows it in the narrow list only (A27).
`head.less` shows `.task_count` on a top-level link in the wide layout and
on a link in a list in the narrow one, so an item of this type placed at the
top level of the primary menu carries the number in a wide window. The URL
is `PageRouter::getHomeUrl()` when there is a context and the same role test
passes; otherwise, and with no context for everyone, the site administrator
included, it is `user/profile` (the `$context &&` guard of pkp-lib
`6accf87c49`, pkp/pkp-lib#13596 for #13553). `ROLE_ID_SUB_EDITOR` is absent
from that list (A2). `getHomeUrl()`: no context → site `index` (no longer
reached from the menu); no user group in the context, or Reader alone → the
context's `index`; manager, site admin, sub editor or assistant →
`dashboard/editorial`; reviewer → `dashboard/reviewAssignments`; author →
`dashboard/mySubmissions`. The installed user menu's top item carries the
title key `{$loggedInUsername}` and type `NMI_TYPE_USER_DASHBOARD` (each
app's `registry/navigationMenus.xml`), so it follows the same rules. Seen on
screen 2026-09-04 (a claim check of the notifications spec), all three apps:
Section Editor and Reader landed on the profile, Author on My Submissions,
Reviewer on the review assignments, Journal Manager and assistants on the
editorial dashboard; seen 2026-09-04 (a reviewer's-review probe): the item
carries a count for an editor. Every new context enrols its creator, the
Site Administrator on the test installs, as its manager, and a user's last
role cannot be removed, so an administrator with no role at all in a journal
cannot be made on screen; the branch was driven with the administrator's
manager role ended and Reader left (Rule 19a). Live-probed 2026-09-28, two
runs (Rule 18a; Actors row 4; all three apps): "Administration" opened "Site
Administration" (heading "Administration") for `admin` from a bilingual
scratch journal, from `publicknowledge` and from the site's pages, its link
carrying the page's language (`index/en/admin/index`,
`index/fr_CA/admin/index`). On a scratch journal with English alone the link
reads `index/admin/index` and forwards to `index/<language>/admin/index`,
the language this browser last chose: after any French page it opened
"Administration du site" although the journal's page read `lang="en"`, after
an English page in English ([Languages &
locales](U57-languages-and-locales.md) Rules 17a, 18). Live-probed
2026-12-23 on `stable-3_5_0`, all three apps, two runs: the site
administrator's "Dashboard" on the site's pages opened the site's Profile
page; the rest of this note's landings are note v9's.

<a id="fn-f"></a>
**f** — `lib/pkp/templates/frontend/components/editLink.tpl`: rendered only
`{if in_array(ROLE_ID_MANAGER, (array) $userRoles)}`; link text
`common.edit` "Edit", screen-reader span `help.goToEditPage` "Edit
{$sectionTitle}" (OJS, OPS app locale), "Open a new page to edit this
information" (OMP app locale). Included by `about.tpl`,
`editorialHistory.tpl`, `contact.tpl`, `information.tpl`,
`announcements.tpl` and `submissions.tpl` (four places: the submission
instructions ×3 and the privacy statement), always
`page="management" op="settings"` with a tab anchor; the Announcements
page's link opens `management/settings/announcements`. The shortcut's
visibility for a manager-level role without "Permit changes to Settings" is
[Journal identity & about
pages](U07-journal-identity-and-about-pages.md#a2). Live-probed 2026-09-23
(Actors row 5; Rule 25; all three apps): "Edit" shown to the Journal
Manager, the Editor, the Production Editor (with and without "Permit changes
to Settings") and `admin` holding a manager role; not to Section Editor,
assistant, Reviewer, Author, Reader, Subscription Manager {OJS}, signed-out
visitors or `admin` holding Reader alone. Pressed as the manager: About and
Editorial History → Settings › Journal › "Masthead"; Contact → "Contact";
Information → Website › Setup › "Information"; the "Submissions" page's
guidelines and checklist → Workflow › Submission › "Author Guidance", its
privacy part → Website › Setup › "Privacy Statement"; Announcements → the
"Announcements" page. The role without Settings access landed on the
access-denied page from every link but Announcements. "Privacy Statement"
and "Editorial Masthead" pages: no link. A preprint server has no
Information pages (the address answers 404). Live-probed 2026-12-23 on
`stable-3_5_0`, all three apps, two runs (Rule 25): the same targets; the
Announcements page's link opened the page with the tabs "Announcements" and
"Announcement Types", for a manager-level role without the Settings pages
too; on "Submissions" the link stood on the line of each part's heading
("Author Guidelines", "Submission Preparation Checklist", "Privacy
Statement").

<a id="fn-g"></a>
**g** — `backend.tpl`: `{if $availableContexts}` renders the `dropdown` with
icon `Sitemap` and screen-reader `context.contexts` ("Journals", "Presses",
"Servers"), listing each context whose name differs from the current one's;
then `app__contextTitle`: `{url page="index"}` with the context name, else
`{$siteTitle}` linking `{$baseUrl}`, else a plain `common.software`; then
`{if $currentUser}` `<top-nav-actions>`. `TopNavActions.vue`: help link
`v-if="helpUrl"`, `target="_blank"`, screen-reader `t('help.help')` ("Help",
"Aide" in French); `helpUrl` = `Application::getHelpUrl()` (OJS
`https://docs.pkp.sfu.ca/learning-ojs/`, OMP `…/learning-omp/en/`, OPS
`…/learning-ops/en/`); the Tasks button (the notifications spec); the
`Dropdown` with `InitialsAvatar`, `common.changeLanguage` "Change Language"
listing `getSupportedLocales()` while more than one, the
`manager.people.signedInAs` block while logged in as,
`user.profile.editProfile` "Edit Profile" (`user/profile`), and
`user.logOut` "Logout" / `user.logOutAs`. `Modal/SideModalBody.vue` puts
`<TopNavActions />` in the strip atop every side window. `SkipLink.vue`:
buttons `navigation.skip.main` and `navigation.skip.nav`, targets `app-main`
and `app-nav`. Context switcher: `PKPTemplateManager::setupBackendPage()` —
site admins get `getManySummary([])` (every context), others
`['userId' => …]` (`PKPContextQueryBuilder::getQuery()`: the contexts where
the user holds a group, one not enabled only while the group is
manager-level), both in the site's order
(`PKPContextQueryBuilder::getManySummary()` orders by `seq`, the order
Hosted Journals' "Order" saves); the current context is filtered out; for a
site admin on page `dashboard`, `manageIssues`, `management`, `payment` or
`stats` the link keeps page, op and args, otherwise it points at the other
context's `submissions` page. The filter compares names, so every context
whose name equals the current one's is dropped (A21). Seen on screen
2026-09-04 (the notifications spec, Actors row 1): the bell for every
signed-in user on an editorial page, including one with no role in the
journal. Live-probed 2026-09-23 (Actors rows 6–7; Rules 27–29; all three
apps): the dark bar on the Dashboard, Settings, the Profile page,
Statistics, Tools, the wizard and Administration; the strip (the "i" icon,
"Tasks", the initials, then "Close") atop the "Tasks" window, the menu
window and the "Add item" window. A user with no role in a scratch journal
got the full header on its Profile page and no side menu. Help opened
`https://docs.pkp.sfu.ca/learning-ojs/` (`…/learning-omp/en/`,
`…/learning-ops/en/`) in a new tab. The initials menu: "Change Language",
"English" ticked, "français", "Edit Profile", "Logout" with two UI
languages; "Edit Profile" and "Logout" alone with one; while impersonating,
"You are currently logged in as {username}", "Logout as {username}", "Edit
Profile", "Logout as {username}", the button showing both users' initials.
First Tab: "Skip to main content", then "Skip to main navigation menu".
Switcher: `admin` on the seeded journal listed every other journal, a user
in one journal had no icon, an Author in two scratch journals was offered
the other and landed on its My Submissions; two journals given the same
name: that Author's list was empty, `admin` on one was offered every journal
but the other, and from the seeded journal both. `admin` kept the page from
the Dashboard, a Settings page, Announcements, Institutions, Tools,
Statistics and Issues; from DOIs, Payments, Catalog and the wizard the link
opened the other journal's `submissions` page, and from the Profile page its
Dashboard. Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two
runs (Rules 27–29): as above; who is offered which journal and where the
switch lands is note v14's. On Administration and on the Profile page of a
user with no role in the journal, "Skip to main navigation menu" was
offered, and pressed left the focus where it was: its target `app-nav` is
not on the page.

<a id="fn-h"></a>
**h** — `PKPTemplateManager::setupBackendPage()` builds `menu`: `dashboards`
(`navigation.dashboards` "Editor Dashboard") for MANAGER, SITE_ADMIN,
SUB_EDITOR, ASSISTANT, its submenu the views of
`Repo::submission()->getDashboardViews()` and then `newSubmission`
(`dashboard.startNewSubmission` "Start A New Submission") unless
`disableSubmissions`; `reviewAssignments` (`navigation.reviewAssignments`
"My Assignments as Reviewer") for REVIEWER, the views alone; `mySubmissions`
(`navigation.mySubmissions` "My Submissions as Author") for AUTHOR, the
views and then `newSubmission` unless `disableSubmissions` or `dashboards`
holds it. A user with none of those six roles whose one role is READER gets
`submit` (`author.submit` "New Submission") instead, with no
`disableSubmissions` check. `isCurrent` is set on each view and on `submit`,
not on `newSubmission`. For MANAGER or SITE_ADMIN: `announcements` while
`enableAnnouncements`, `dois` while `enableDois` with enabled DOI types,
`institutions` while `isInstitutionStatsEnabled()`, `settings`
(`navigation.settings`, submenu `context.context`, `manager.website`,
`manager.workflow`, `manager.distribution`, `navigation.access`) while any
of the user's groups has `permitSettings`; `statistics`
(`navigation.tools.statistics`: `common.publications`, `context.context`,
`stats.editorialActivity`, `manager.users`, `manager.statistics.counterR5`,
plus `manager.statistics.reports` for MANAGER/SITE_ADMIN) for MANAGER,
SITE_ADMIN, SUB_EDITOR; `tools` (`navigation.tools`) for MANAGER,
SITE_ADMIN; `admin` (`navigation.admin`) for SITE_ADMIN. App subclasses
(`classes/template/TemplateManager.php::setupBackendPage()`), for MANAGER or
SITE_ADMIN: OJS `issues` (`editor.navigation.issues` "Issues"), OMP
`catalog` (`navigation.catalog` "Catalog"), each a top-level entry right
after `mySubmissions`, else `reviewAssignments`, else `dashboards`; OPS adds
none. OJS adds the statistics "Issues" line and, while `paymentsEnabled`,
`payments` (`common.payments`) before `settings` for SITE_ADMIN, MANAGER,
SUBSCRIPTION_MANAGER plus `institutions` before it. `backend.tpl` renders
`<pkp-side-nav>` only for a signed-in user with at least one role in the
current context (`getRoles()`), and `SideNav.vue` draws nothing for an empty
`links`. `isInstitutionStatsEnabled()` needs the site's and the context's
`enableInstitutionUsageStats`; the context's box shows on Settings ›
Distribution › "Statistics" only while the site's is on. A new context
arrives with `enableDois` on, the first DOI kind ticked and no prefix.
Live-probed 2026-09-23 (Actors row 8; Rule 30; Settings bullets 6, 8 and 9;
all three apps), for the entries whose code reads the same here:
"Announcements", "DOIs", "Institutions", "Payments" {OJS}, "Settings",
"Statistics", "Tools" and "Administration" per role as the table gives them.
Payments {OJS}: "Enable" saved alone added "Payments" and "Institutions" for
the manager, `admin` and the Subscription Manager; OMP's "Payments" tab
saved and added nothing. DOIs unticked, or ticked with every kind unticked:
no "DOIs". The site's institutional-statistics box alone added nothing; the
journal's box, then shown and unticked, added "Institutions" once ticked.
The entries that start a submission, the groups' contents and "Issues" /
"Catalog" are note v13's. Live-probed 2026-12-23 on `stable-3_5_0`, all
three apps, two runs (Rule 30b; Settings bullets 1, 6, 8 and 9): on the
settings page where they were saved, announcements, payments {OJS} and
institutional statistics changed the side menu before any reload
(`SettingsPage.vue`); "Announcements" came in below "DOIs" and stood above
it on the next page, "DOIs" stayed after DOIs were switched off, and {OJS}
"Institutions" stayed after payments were, each gone on the next page. With
both statistics boxes ticked "Institutions" showed; with the site's alone it
did not.

<a id="fn-i"></a>
**i** — `NavigationMenusGridHandler::initialize()`: title
`manager.navigationMenus` "Navigation", empty row
`grid.navigationMenus.navigationMenu.noneExist` "No Navigation Menus",
columns `common.title` "Title" and `manager.navigationMenuItems` "Navigation
Menu Items", action `grid.action.addNavigationMenu` "Add Menu" (`AjaxModal`
on `addNavigationMenu`). `NavigationMenusGridCellProvider`: the title cell
is a `LinkAction` to `editNavigationMenu`; the items cell joins the titles
of `NavigationMenuItemDAO::getByMenuId()` (every assignment of the menu,
`ORDER BY seq`, parents and children together) after
`transformNavMenuItemTitle()`. The install counts `seq` from 0 under each
parent, so a top-level item and a sub-item at the same place tie and come in
the order the database holds the rows, which is why Rule 3a gives no order;
a drag in the menu window numbers every item in one run down the menu (note
k), so the cell then follows the menu. `NavigationMenusGridRow`: `edit`
(`grid.action.edit` "Edit", `AjaxModal`) and `remove` (`grid.action.remove`
"Remove", `RemoteActionConfirmationModal` with `common.confirmDelete`, title
`common.remove`, style negative, OK/Cancel from `ConfirmationModal`) →
`deleteNavigationMenu` → `notification.removedNavigationMenu`.
`NavigationMenuItemsGridHandler`: title `manager.navigationMenuItems`, empty
`grid.navigationMenus.navigationMenuItems.noneExist` "No Navigation Menu
Items", column "Title", action `grid.action.addNavigationMenuItem` "Add
item" (`AjaxModal` titled the same); lists
`NavigationMenuItemDAO::getByContextId()` (no ORDER BY). Rows `edit`
(`AjaxModal` titled "Edit") and `remove` as above →
`deleteNavigationMenuItem` → `notification.removedNavigationMenuItem`. The
row toggle's screen-reader text is `grid.settings` "Settings"
(`templates/controllers/grid/gridRow.tpl`). The ops list also names
`saveSequence`, but the grid adds no ordering feature, so nothing on the
screen reorders items there. The menus grid's own list has no ORDER BY
either. Live-probed 2026-09-23 (Rules 1, 3, 10; all three apps): both tables
at both addresses, each row's "Settings" arrow revealing "Edit" and
"Remove"; after every change on the scratch journals the seeded journal's
tables read as before; an item saved from "Edit" moved down the items table
(the query having no order, the saved row is written wherever the table has
room; of 36 saves on 2026-12-23, twelve per app, 28 moved the item to a
later row, 8 left it where it was, none moved it up, and 10 left it in the
last row), and after menus were added the menus table read "primary
navigation menu, Primary Navigation Menu, Footer links, User Navigation
Menu". After "Contact" was renamed "Reach us", or "About" removed, the
"Primary Navigation Menu" cell still read "Contact", or "About" and its
former sub-items, until a reload (A15). Live-probed 2026-12-23 on
`stable-3_5_0`, all three apps, two runs (Rules 1, 3, 3b, 10; A15): as
above, on the journal's and the site's tables.

<a id="fn-j"></a>
**j** — `NavigationMenusGridHandler::addNavigationMenu()` and
`editNavigationMenu()` open `NavigationMenuForm`
(`lib/pkp/controllers/grid/navigationMenus/form/NavigationMenuForm.php`,
`navigationMenuForm.tpl`) in an `AjaxModal` titled
`grid.action.addNavigationMenu` or `grid.action.edit`: `title`
(`manager.navigationMenus.form.title`, required, `maxlength="255"`, one
language), `areaName` (`manager.navigationMenus.form.navigationMenuArea`
"Active Theme Navigation Areas", label `…navigationMenuAreaMessage`
"Select a navigation area", options `common.none` and the active theme's
`getMenuAreas()`), the two panels (note k), `common.requiredField` and
`fbvFormButtons` ("Cancel", "Save"). `updateNavigationMenu()`: on a valid
form `execute()`, a success notification
(`notification.addedNavigationMenu` / `…editedNavigationMenu`) and
`DAO::getDataChangedEvent()`; otherwise `new JSONMessage(false)` with no
form, so the window is left as it was. `validate()` adds
`…form.duplicateTitles` when `NavigationMenuDAO::getByTitle()`
(`title = ?`) finds another menu of the context, and `…form.menuAssigned` when
another menu fills the area; `Form::validate()` records the errors as a
form-error notification (`NOTIFICATION_TYPE_FORM_ERROR`), which the page
shows at the top right, as for the item window (note l). An empty title
is caught by the page's required check before any request.
Leaving: `AjaxModalHandler` and `FormHandler.js`; `cancelForm()`
unregisters the form before closing, every other close goes through
`containerCloseHandler()`, which asks `form.dataHasChanged` only while a
`change` event has marked the form, and a drag fires none. The menu a
manager sets to "None" and the areas' effect on the header were
live-probed 2026-09-23 (Rule 8; all three apps): a menu at "None" appeared
nowhere; "Primary Navigation Menu" set to "None" left the top row with
the header's own "Search" alone; "User Navigation Menu" set to "None"
emptied the top right, signed in and out; "Footer links" set to
"primary" filled the top row on the next load.

<a id="fn-k"></a>
**k** — `navigationMenuForm.tpl`: `#pkpNavAssigned` headed
`manager.navigationMenus.assignedMenuItems` "Assigned Menu Items" and
`#pkpNavUnassigned` headed `…unassignedMenuItems` "Unassigned Menu
Items", with no text for an empty list; the right panel is every item of
the context less `NavigationMenuItemDAO::getByMenuId()`. Titles on the
left come from `PKPNavigationMenuService::getMenuTree()`, which runs
`getDisplayStatus()` and so puts `dashboardMenuItem.tpl` (the title and
the unread count) on every `NMI_TYPE_USER_DASHBOARD` item of a manager;
on the right from `transformNavMenuItemTitle()`, the title alone.
`NavigationMenuFormHandler.js`: jQuery UI `sortable()` on every list
(`delay: 250`, `connectWith` each other); `initSorting()`, run when the
window opens and after every drop, gives each top-level item of the left
panel an empty `ul` (the slot, shown while `pkp_is_sorting` is set),
appends any grandchildren to their top-level item's list, moves the
children of an item dropped on the right to the end of the right panel,
and takes off and puts back the `btnSubmenuWarning` button on each
top-level item that has children; `updateSorting()` then writes one
running `seq`. The eye (`btnConditionalDisplay`) is on every type with a
`conditionalWarning` in `getMenuItemTypes()`, OJS's `NMI_TYPE_SUBSCRIPTIONS`
and `NMI_TYPE_MY_SUBSCRIPTIONS` included; both buttons open a
`ConfirmationModalHandler` titled `common.notice` with `common.ok` alone.
Nothing gives the items a tabindex or a key handler (A8).

<a id="fn-l"></a>
**l** — `PKPNavigationMenuItemsForm` (each app's `NavigationMenuItemsForm`
is empty on OJS and OPS; OMP adds the series and category lists) with
`templates/controllers/grid/navigationMenus/form/navigationMenuItemsForm.tpl`:
`title` multilingual, `maxlength="255"`, `FormValidatorLocale` required in
the primary locale (`manager.navigationMenus.items.form.title.required`);
`menuItemType` select from `getMenuItemTypes()` prefixed with
`grid.navigationMenus.navigationMenu.selectType` "Choose a type...", label
`…form.navigationMenuItemTypeMessage`, replaced on change by the type's
`description` (`NavigationMenuItemsFormHandler.js::setType()`); the per-type
parts `customNMIType.tpl` (`path`, `…form.viewInstructions`, `content` rich
text, `common.preview` posting to `navigationMenu/preview` into a new
window) and `remoteUrlNMIType.tpl` (`remoteUrl` multilingual,
`maxlength="255"`); OMP's `seriesNMIType.tpl` and `categoriesNMIType.tpl`.
`validate()`: no type → `…form.typeMissing` (attached to `path`); Custom →
path regex `^[a-zA-Z0-9/._-]+$` (`…form.pathRegEx`) and uniqueness in the
context (`…form.duplicatePath`); Remote URL → `FILTER_VALIDATE_URL` on every
locale's value, empty allowed outside the primary locale
(`…form.customUrlError`). `execute()` on an existing item stores a title per
locale only when it was already stored or differs from the displayed
default, and stores null for an emptied box. Save →
`notification.addedNavigationMenuItem` / `…editedNavigationMenuItem`.
`NavigationMenuItemDAO::updateObject()` / `deleteById()` call
`unCacheRelatedNavigationMenus()`, which forgets every cached menu tree
holding the item.
`NavigationMenuItemsGridHandler::updateNavigationMenuItem()` answers a
failed `validate()` with `new JSONMessage(false)` and no form, so the save
answers 200 `{"status":false,"content":""}` and the window is left as it
was; `Form::validate()` has recorded the errors as a form-error notification
(`NOTIFICATION_TYPE_FORM_ERROR`), which the page shows at the top right. An
empty title is caught by the page's own required check before any request,
with "This field is required.". Live-probed 2026-09-23 (Fields, the item
window; Rules 11–13; A18; all three apps): "Add item" and "Edit" headings,
"Save" at the foot and no "Cancel"; a Remote URL item saved with "Navigation
menu item was successfully added", waiting in both menus' "Unassigned Menu
Items"; "Contact" renamed "Reach us", "Navigation menu item was successfully
updated", shown from the next load under "About" and in the user menu,
signed out, as the manager and as a Reader. The back arrow opened the
browser's box "The data on this form has changed. Do you wish to continue
without saving?" changed or not (four closes per app, "Cancel" and "OK");
with the window open and untouched, a side-menu entry or a typed address
raised the browser's leave prompt, with it closed first none. Test run
2026-09-24 (Rule 11a; scenario 5; OJS and OPS): "Second page", "Custom
Page", "our-page", "Save" answered `status: false` and the window stayed;
the back arrow then closed it with no browser box (questions seen `[]`), the
table behind it listing "Our page" and no "Second page"; by hand on OPS the
same day, a refused "Save" (no type; a "URL" "pkp.sfu.ca") then the back
arrow closed at once, while a refused "Save", a changed "Title", then the
back arrow asked. OMP's run accepted a box if one came and did not read it;
the cause is shared code (note f-a18). Removing "About" (also placed in the
user menu): "Navigation menu item was successfully removed", the header lost
it and its list in both menus, and its five sub-items waited in the primary
menu's "Unassigned Menu Items". Live-probed 2026-12-23 on `stable-3_5_0`,
all three apps, two runs (Fields, the item window; Rules 10–13; A18): as
above. Enter in "Title", "Path" and "URL" saved the item. An empty "Path" or
"URL" was refused under the box like an empty "Title", with nothing sent.
Leaving, "Add item" and "Edit", Escape and a press beside the window
answering as the back arrow does: changed or not, the box; right after a
refusal at the top right, none, and none on a typed address or a reload;
after a "Save" refused for an empty "Title", the box; after a refusal at the
top right and a title typed again and its box left, the box; with the caret
still in it, the box on the back arrow alone, none on Escape, a press beside
the window, a typed address or a reload.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-09-23 (Fields, the item window; A11, A12; all
three apps): as Journal Manager on a scratch journal, "Add item" with "Test"
and no type, then "Remote URL" with "pkp.sfu.ca", then "Custom Page" with
"my page", then a path another item held: each "Save" left the window open
and stored nothing. Re-driven 2026-10-07 (Fields, the item window; scenario
5; all three apps, twice, "Add item" and an item's "Edit", as Journal
Manager on scratch contexts): each refusal showed its notice at the top
right as Fields quotes, over the open window, 0.12–0.44 s after "Save" and
gone about 5 s later, with nothing inside the window, no box marked, and
nothing stored after a fresh load; the 2026-09-23 read missed the notices,
its notice pattern matching none of the texts. "Title" emptied in English
(French filled): "This field is required." under it, before any request;
"The menu item title is required." never showed for the empty box. A type
chosen and "Choose a type..." chosen again: the line kept the type's
description. Typing 260 characters in "Title" kept 255. Live-probed
2026-12-23 on `stable-3_5_0`, all three apps, two runs: the same refusals,
from "Add item" and from "Edit", 0.2 to 1.2 s after the press and gone about
5 s later. A "Title" of spaces alone passed the box's own check and was
refused at the top right with "The menu item title is required. (English)",
on a journal with one language too. "https://bücher.example/",
"https://pkp.sfu.ca/página", " https://pkp.sfu.ca/ " and "/about" were each
refused with "A URL must be provided" (`FILTER_VALIDATE_URL`, on the value
as typed).

<a id="fn-m"></a>
**m** — Types: `PKPNavigationMenuService::getMenuItemTypes()` (Custom Page,
Remote URL, About, Editorial Masthead, Submissions, Announcements, Login,
Register, Dashboard, View Profile, Administration, Logout, Contact, Search,
Privacy Statement; titles `manager.navigationMenus.customPage`,
`…remoteUrl`, `navigation.about`, `common.editorialMasthead`,
`about.submissions`, `announcement.announcements`, `navigation.login`,
`navigation.register`, `navigation.dashboard`, `common.viewProfile`,
`navigation.admin`, `user.logOut`, `about.contact`, `common.search`,
`manager.setup.privacyStatement`), extended through the
`NavigationMenus::itemTypes` hook by each app's
`classes/services/NavigationMenuService.php`: OJS `NMI_TYPE_CURRENT`
(`editor.issues.currentIssue` "Current Issue"), `NMI_TYPE_ARCHIVES`,
`NMI_TYPE_SUBSCRIPTIONS`, `NMI_TYPE_MY_SUBSCRIPTIONS`; OMP
`NMI_TYPE_CATALOG`, `NMI_TYPE_NEW_RELEASE`, and `NMI_TYPE_SERIES` /
`NMI_TYPE_CATEGORY` only while the press has a series / a top-level
category; OPS `NMI_TYPE_ARCHIVES` (description "Link to your issue archive."
there too). Conditions and URLs: `getDisplayStatus()` and each app's
`getDisplayStatusCallback()` — Announcements `enableAnnouncements` (the
site's at site level), Contact `mailingAddress || contactName`, Privacy
`getLocalizedData('privacyStatement')`, Current/Archives
`publishingMode != PUBLISHING_MODE_NONE` (OPS Archives → `preprints`),
Subscriptions `paymentsEnabled && isConfigured()` (→ `about/subscriptions`),
My Subscriptions also logged in and `PUBLISHING_MODE_SUBSCRIPTION` (→
`user/subscriptions`), OMP Series/Category hidden when the object is gone or
of another press. `NMI_TYPE_ABOUT` has no condition although its type
carries `conditionalWarning` (A5). Notices:
`manager.navigationMenus.{about,announcements,loggedIn,loggedOut,contact,privacyStatement,subscriptions}.conditionalWarning`
(lib/pkp `manager.po`) and OJS `mySubscriptions.conditionalWarning` (app
`manager.po`; the lib/pkp text of that key, naming payments and access, is
shadowed on OJS). Descriptions `manager.navigationMenus.*.description` and
OMP `navigation.navigationMenus.*.description`. OPS's context schema has no
`publishingMode`, while its `NavigationMenuService` still reads it (OPS2).
Seen 2026-09-17 (an announcements claim check), all three apps: the
"Announcements" item's window reads "Link to the page displaying your
announcements." with announcements off. Live-probed 2026-09-23 (the item
types table; Settings bullets 1–6; all three apps unless named): every type
placed in the primary menu of a scratch journal and the header read signed
out, as the manager, a Reader and `admin`, then each condition flipped on
screen and the header read again. The addresses as the table gives them
("Custom Page" at `…/u08-page`, "Remote URL" in the same tab, OPS "Archives"
at `…/preprints`). Announcements, Register, Privacy Statement, Current Issue
and OJS Archives hid and returned with their settings; "About" showed with
the "About the Journal" text empty (the page the heading alone); the
"Contact" tab refused an empty "Name", so "Contact" stayed. Subscriptions
{OJS} showed only once payments had a currency and "Manual Fee Payment" with
its instructions, My Subscriptions only for a signed-in visitor once the
journal required subscriptions (their eyes: note v6). OPS: "OPS will not be
used to post the server's contents online." showed "Saved", the save sent
`publishingMode=2` and answered 200, and the next load had no choice marked
and "Archives" still opening the preprints list (OPS2). OMP: "Series" and
"Category" offered on the seeded press (lists "Applied Science", "Social
Sciences", no empty choice) and not on a scratch press, which has neither.
On a press and a preprint server the notices and the "About" description
read word for word as on a journal (A13). OPS "Archives" description: "Link
to your issue archive.". Live-probed 2026-12-23 on `stable-3_5_0`, all three
apps, two runs (the item types table; Rule 14c; Settings bullets 1–6): the
table as written, each type placed in the header and pressed. {OMP} On a
scratch press with series and categories of its own, a deleted series' and a
deleted category's item left the header on the next load and stayed in the
items table; the "Series" item's "Edit" showed another series as chosen, and
"Choose a type..." with no series left. {OJS} "My Subscriptions", pressed as
a Reader, opened the journal's home page while the journal had no
subscription type, and the subscriptions page once it had one. Payments
{OJS}: with a currency and "Manual Fee Payment" but no "Manual Payment
Instructions", or "Paypal Fee Payment" with no account details, the tab said
"Saved" and no "Subscriptions" showed to manager, Reader or visitor; with
the instructions, or with all three PayPal details, it showed
(`ManualPaymentPlugin::isConfigured()` reads the instructions,
`PaypalPaymentPlugin::isConfigured()` the account name; PayPal's details
were tried all empty and all filled, not one by one). {OJS} "Publishing
Mode" has three choices, {OPS} "Posting Mode" two, none ticked on a new
context. The "Contact" item left the header once both values were emptied in
the database, the tab refusing it.

<a id="fn-n"></a>
**n** — Each app's `registry/navigationMenus.xml`, installed by
`NavigationMenuDAO::installSettings()` for every new context
(`PKPContextService::add()`) and at install for the site
(`Installer`, only nodes with `site="1"`): the "User Navigation Menu"
(area `user`, `site="1"`; `navigation.register`, `navigation.login`,
`{$loggedInUsername}` with `navigation.dashboard`, `common.viewProfile`,
`navigation.admin`, `user.logOut`), the "Primary Navigation Menu" (area
`primary`; OJS `navigation.current`, `navigation.archives`,
`manager.announcements`, `navigation.about` › `about.aboutContext`,
`about.submissions`, `common.editorialMasthead`,
`manager.setup.privacyStatement`, `about.contact`; OMP
`navigation.catalog` in place of the first two; OPS
`manager.announcements` then `navigation.archives`), and a lone
`common.search` item. `NavigationMenuItemDAO::installNodeSettings()`
creates one item per type-and-title-key, so "About" and "About the
Journal" (both `NMI_TYPE_ABOUT`), and the username item and "Dashboard"
(both `NMI_TYPE_USER_DASHBOARD`), are separate items. Titles come from
the stored `titleLocaleKey` through `setAllNMILocalizedTitles()` until a
title is typed.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-09-23 (Rule 2; all three apps): the seeded
and scratch journals held 17 items (presses and servers 16), the two
menus in their areas with the items Rule 2 lists, "About the Journal"
("About the Press", "About the Server") first under "About", and
"Search" in no menu. The site held "User Navigation Menu" in "user" with
its seven items and nothing else. French pages of the seeded journal
(French under "UI" alone) showed every item in English; a scratch
journal with French under "Forms" showed the installed French titles,
"Editorial Masthead" then as "##common.editorialMasthead##" (A19), and
as "Entête" once lib/pkp `25182919bf` arrived (live-probed 2026-09-24,
all three apps).

<a id="fn-td5"></a>
**td5** — Live-probed 2026-09-23 (Rules 3, 10; all three apps): the cells
named the items of each menu on the seeded journal and on a new one (this
version's own: note v3), "About the Journal" among the top-level titles; the
username item read as the viewing manager's username for the Journal
Manager, the Editor and the Production Editor. The items table listed the
user menu's items, then the primary menu's, "Search" last on the seeded
journal; on a new press "Contact" and "Search" came first. Live-probed
2026-12-23 on `stable-3_5_0`, all three apps, two runs: the same, the rows'
order changing after edits and, on OPS, between two new servers.

<a id="fn-o"></a>
**o** — `PKPTemplateManager::smartyLoadNavigationMenuArea()`: returns
nothing for an area the active theme does not register; loads
`NavigationMenuDAO::getByArea(contextId, area)` (cached an hour for
signed-out visitors, the cache forgotten on insert, update and delete of a
menu) and renders `navigationMenu.tpl` with the first menu found, or with
none. `DefaultThemePlugin::init()`: `addMenuArea(['primary', 'user'])`.
Each app's `templates/frontend/components/primaryNavMenu.tpl` (a
hand-written fallback list) is included by no template in any checkout,
so an empty area shows nothing. The menu window reads the areas from the
active theme on the site's pages too (note j).
`NavigationMenuDAO::updateObject()` forgets the menu's cached tree and
its old and new area caches before the tree is saved.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-09-23 (Rule 1b; A14; all three apps): as the Site
Administrator with scratch journals present, on Administration › "Site
Settings" › "Site Setup" › "Navigation", "Remove" was offered on the menu.
The site's "Add item" opened and listed the types A14 names; the site item
"Login" renamed showed its new title on the next signed-out load of the
site's home page. The site's menu window is note v15's. Live-probed
2026-12-23 on `stable-3_5_0`, all three apps, two runs: the same types; what
the site's items do in the header is note f-a14's.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-09-23 (Rules 9, 11, 13; all three apps): as
Journal Manager on scratch journals, "Contact" renamed "Reach us" showed
under "About" from the next load; "Remove" › "Cancel" kept an item or a
menu; "Remove" › "OK" on "About" gave "Navigation menu item was
successfully removed", the header lost "About" and its list, and the
primary menu's window then held "Current, Archives, Announcements" with
"About the Journal", "Submissions", "Editorial Masthead", "Privacy
Statement" and "Contact" in "Unassigned Menu Items"; "Remove" › "OK" on
"Primary Navigation Menu" gave "Navigation menu was successfully
removed", its row went, every item stayed in the items table and in
"Footer links", and the header's top row was empty, signed in and out.
Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs: the same.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-09-23 (Rule 12; all three apps): on a scratch
journal with English and French under "UI" and "Forms", "Archives"
("Catalog") typed "Back issues" in English read "Back issues" in English and
the installed French title in French; "Our news" (Remote URL, English only)
read "Our news" in French; a French title typed on "Submissions" showed on
French pages only; the French box emptied and saved held the installed title
again when reopened. On a journal with French under "UI" alone, French pages
showed every item in English and the item window had no French box; ticking
French under "Forms" brought the French titles at once. Live-probed
2026-12-23 on `stable-3_5_0`, all three apps, two runs: the same.

<a id="fn-p"></a>
**p** — `NavigationMenusMigration`: `navigation_menu_item_assignments`
has `navigation_menu_id` → `navigation_menus` ON DELETE CASCADE,
`navigation_menu_item_id` → `navigation_menu_items` ON DELETE CASCADE and
`parent_id` → `navigation_menu_items` ON DELETE CASCADE. Deleting a menu
drops its assignments and keeps the items; deleting an item drops every
assignment of it and every assignment whose parent it was, so its former
sub-items fall back to unassigned in that menu.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-09-23 (Rules 14a, 14b; all three apps): with
announcements off, the "Announcements" item's window read "Link to the page
displaying your announcements.", its eye opened "This link will only be
displayed if you have enabled announcements under Settings > Website.", and
the header had no "Announcements"; "Search" placed under it was hidden too.
A new top-level item whose one sub-item ("Login") was hidden showed signed
in as a plain link with no list. Announcements on: "Announcements" with
"Search" under it, signed in and out. Live-probed 2026-12-23 on
`stable-3_5_0`, all three apps, two runs: the same, the item window's line
read with announcements on and off.

<a id="fn-q"></a>
**q** — `header.tpl`: `pkp_site_nav_toggle` button with the literal
`<span>Open Menu</span>` (A7); the logo branch `{if
$displayPageHeaderLogo}` image link, `{elseif $displayPageHeaderTitle}`
text link, else `templates/images/structure/logo.png` with alt
`$applicationName`, each to `{url page="index"}`; `displayPageHeaderTitle`
is the context name, or the site title on site pages
(`PKPTemplateManager::initialize()`); the search wrapper `{if
$currentContext && $requestedPage !== 'search'}` with `common.search`
"Search". `navigationMenu.tpl` renders the top level and one level of
children (`getIsChildVisible()`, set when any child is displayed) and
skips an item whose `getIsDisplayed()` is false together with its
children; it writes no `aria-current`. The default theme's `js/main.js`
`toggleDropdowns()` sets `href="#"` on each top-level link that has a
list, at every width, and above 992 px `data-toggle="dropdown"`,
`aria-haspopup` and `aria-expanded`. The runs below were made while the
development line's script read the same.
Live-probed 2026-09-23 (Rule 16; all three apps): pointing at "About"
opened its list; focusing it did not, and Tab from it went to "Search";
a click or Enter opened the list without leaving the page (the theme's
script turns the item's address, served as `…/about`, into `#`); the
list stayed open after the pointer left until a click elsewhere, and
Escape closed it. Test run 2026-09-24 (Rule 16; scenario 1; all three
apps): after the pointer on "About" showed the list, one press left it
open (`ul.dropdown-menu.show`, visible) with the pointer moved
off the header, for the whole 10 s wait, and the address unchanged;
Escape hid it, a second press showed it, Escape hid it again. By hand
the same day on OPS: pointed at, the list hid once the pointer left
(`aria-expanded` "false"); a second press on "About" closed a pressed
list, and a click elsewhere closed it too. At 375 px every list showed open and "About" and the
username led to `#`. The username, pressed in a wide or narrow window at
every level, opened its list and left the page unchanged.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-09-23 (Rules 18–19c; A2; all three apps):
on the seeded journal's home page, "Dashboard" led the Journal Manager,
the Editor, the Copyeditor, the Funding Coordinator (OPS: the Editorial
Board Member) and `admin` to the Dashboard, the Reviewer to the review
assignments, the Author to My Submissions, the Section Editor and the
Reader to the Profile page; a number followed the name and "Dashboard"
for the first group ("0"; 2 then 4 for a scratch journal's managers, 1
for its Author, each equal to the editorial header's "Tasks"), none for
the Section Editor, even with an unread task, or the Reader. `admin`
holding Reader alone in a scratch journal was taken to its home page.
"Administration" showed to `admin` alone and opened "Site
Administration"; impersonating, "Logout as {username}" returned the
administrator to their Dashboard. Live-probed 2026-10-28, two runs
(Rule 19b; all three apps), on a scratch journal's home page, its
Journal Manager with one unread task and its Author with none: the page
carries the number after both the username and "Dashboard"; in a window
1280 px wide the username read "{username} 1" and the list under it
"Dashboard" with no number shown, and in a 375 px window the "Open
Menu" list read the username bare and "Dashboard 1" (the Author:
"{username} 0", then "Dashboard 0"). On the site's home page every user's
"Dashboard", `admin`'s included, opened a Profile page (live-probed
2026-10-23, two runs, all three apps, pkp-lib `00ce12be77`,
pkp/pkp-lib#13553; until then `admin`'s opened the site's home page):
for the seeded users, whose roles are in `publicknowledge` alone, that
journal's, and the site's own for `admin` and for a scratch manager
holding roles in two journals. Signed out with registration closed: "Login" alone.

<a id="fn-r"></a>
**r** — `footer.tpl`: the sidebar `{if empty($isFullWidth)}` from the
`Templates::Common::Sidebar` hook; `{if $pageFooter}` the footer text;
`pkp_brand_footer` link `{url page="about" op="aboutThisPublishingSystem"}`
with alt `about.aboutThisPublishingSystem` (app locales: OJS "More
information about the publishing system, Platform and Workflow by
OJS/PKP.", OMP "…by OMP/PKP.", OPS "More information about this system,
Platform and Workflow by OPS/PKP.") and image `brandImage` (each app's
`TemplateManager`: `templates/images/{ojs,omp,ops}_brand.png`).
`pageFooter` comes from the context's, or on site pages the site's,
"Page Footer" (`PKPAppearanceSetupForm`, `PKPSiteAppearanceForm`,
`manager.setup.pageFooter`). Live-probed 2026-09-23 (Rules 15a, 20;
Settings bullet 15; all three apps): a scratch journal's "Page Footer"
on its pages and the site's on the site's pages only; the logo link and
its screen-reader text as quoted; a header logo uploaded in place of the
name, the application's logo on the site while it had neither, the
site's name as a text link once set. The sidebar sat beside the content
on every page read (home, About, Search, Login, Register, lost password,
Announcements, an item's page, the access-denied page, French pages).

<a id="fn-s"></a>
**s** — Each app's `plugins/blocks/developedBy`: `settings.xml` `enabled`
false; `DevelopedByBlockPlugin` display name
`plugins.block.developedBy.displayName` "\"Developed By\" Block";
`templates/block.tpl`: an `h2.pkp_screen_reader`
`plugins.block.developedBy.blockTitle` "Developed By" and a link
`common.software` to `https://pkp.sfu.ca/ojs/` (`/omp/`, `/ops/`). Placing
it: the "Sidebar" list (`scenarios.md` `sidebar`, name
`developedbyblockplugin`, with `plugins: {developedbyblockplugin:
{enabled: true}}`). OPS's `fr_CA` lacks
`plugins.block.developedBy.blockTitle` (OPS3). Live-probed 2026-09-23
(Rule 21; Settings bullet 13; all three apps): enabled alone, no block;
ticked under "Sidebar" and saved, the link on every page read; the
hidden heading "Développé par" on a journal's and a press's French
pages, "##plugins.block.developedBy.blockTitle##" on a preprint
server's.

<a id="fn-t"></a>
**t** — Each app's `templates/frontend/components/skipLinks.tpl`:
`navigation.skip.main`, `navigation.skip.nav`, on the index page
`navigation.skip.about` while the theme option
`showDescriptionInJournalIndex` (`…PressIndex`, `…ServerIndex`) is on,
`navigation.skip.announcements` while `$numAnnouncementsHomepage &&
$announcements|@count`, OJS `navigation.skip.issue` while `$issue`, then
`navigation.skip.footer`; anchors `#pkp_content_main`, `#siteNav`,
`#homepageAbout`, `#homepageAnnouncements`, `#homepageIssue`,
`#pkp_content_footer`. The default theme hides the links until focused.
Live-probed 2026-09-23 (Rule 22; all three apps): the first Tab showed
"Skip to main content" alone, each further Tab the next; the summary
link after "Show the journal summary on the homepage." was ticked, the
announcements link on a home page with two announcements, the current
issue's on the seeded journal; after Enter on a link the next Tab landed
in that part of the page.

<a id="fn-u"></a>
**u** — `breadcrumbs.tpl` ("Home" `common.homepageNavigationLabel`,
separator `navigation.breadcrumbSeparator` "/", the current step an
`aria-current` span); variants OJS `breadcrumbs_issue.tpl` and
`breadcrumbs_article.tpl` (Archives, then the issue), OPS
`breadcrumbs_preprint.tpl`, lib/pkp `breadcrumbs_catalog.tpl` (the parent)
and `breadcrumbs_announcement.tpl` ("Announcements"). The base template and
the catalog and announcement variants carry no `aria-label`; the OJS
variants carry `navigation.breadcrumbLabel` "You are here:". Live-probed
2026-09-23 (Rule 23): "Home / {name}" with "Home" leading home (the site's,
on its pages) and the last step not a link; home pages, an OMP book's page
and an OPS section's page without a trail; an article "Home / Archives /
Articles", in an issue "Home / Archives / Vol. 7 No. 1 (2020): K3 issue 1 /
Articles"; a preprint "Home / Preprints"; "Announcements" before an
announcement; a subcategory's parent on a journal and a preprint server.
Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs: the
same, and on a press "Home / {category}" on a category's page and the parent
category in between on its subcategory's; an article in no issue, previewed
by the Journal Manager, "Home / Archives / Articles".

<a id="fn-v"></a>
**v** — `pagination.tpl`: `{if $prevUrl || $nextUrl}`, `help.previous`
"Previous", `common.pagination` "{$start}-{$end} of {$total}", `help.next`
"Next", container label `common.pagination.label` "View additional pages".
Included by OJS `issueArchive.tpl`, OMP `catalog.tpl`,
`catalogCategory.tpl`, `catalogSeries.tpl`, OPS `preprints.tpl`,
`sections.tpl`, and OJS's and OPS's `catalogCategory.tpl` (and OJS's
recommend-by-similarity plugin). Page size: the context's `itemsPerPage`,
set on Settings › Website › "Setup" › "Lists" (default 25); the listing
handlers fall back to the configuration file's `[interface] items_per_page`
only when it is empty (OJS `IssueHandler::archive()`). Live-probed
2026-09-23 (Rule 24; Settings bullet 14; all three apps): "Lists" held
"Items per page" 25 and "Page links" 10, both required; at 1 on a scratch
context with three items, the OJS archive, the OMP catalog and the OPS
preprint list and section page read "1-1 of 3 Next", "Previous 2-2 of 3
Next", "Previous 3-3 of 3", and "Next" and "Previous" moved a page; at 25 no
page links. The series' and category pages: note v10.

<a id="fn-w"></a>
**w** — `lib/pkp/templates/frontend/pages/message.tpl` and `error.tpl`: `breadcrumbs.tpl` with
`currentTitleKey=$pageTitle`, `<h1>{translate key=$pageTitle}</h1>`, the
message (`$messageTranslated` or `$message` / `$errorMsg`),
`{if $backLink}` a link labelled `$backLinkLabel`. Callers set `pageTitle` and
`backLink` (`LoginHandler`, `RegistrationHandler`, `ResetPasswordForm`,
payment plugins…). `PKPPageRouter::handleAuthorizationFailure()`
redirects a signed-in user to `user/authorizationDenied?message=…`;
`PKPUserHandler::authorizationDenied()` assigns `message` only, never
`pageTitle`, so `translate key=""` prints an empty string for the
heading, the breadcrumb and the title (A3). Seen on screen 2026-09-04 on
OPS (a reviewer's-review probe): the page's level-1 heading is empty.
Live-probed 2026-09-23 (Rule 26; all three apps): "Home / Reset
Password", its heading, "A confirmation has been sent to your email
address if a matching account was found. …" and "Login"; a journal
closed to registration: "Register", "This journal is currently not
accepting user registrations." ("…press…", "…server…") and "Login"; a
completed registration: "Registration complete", "Thanks for
registering! What would you like to do next?" and its three links.

<a id="fn-td14"></a>
**td14** — Live-probed 2026-09-23 (Rule 26a; A3; all three apps): the
Author at `{journal}/management/settings/context` of the seeded journal
got an empty level-1 heading, the breadcrumb "Home / " with an empty
last step, "The current role does not have access to this operation."
and no link but the breadcrumb's "Home"; the same for the Reader,
Section Editor, Reviewer and an assistant, and at the site's
Administration address. Signed out: the Login page. Walked on
`stable-3_5_0` 2026-12-15 (A3's issue report), all three apps, as a
Section Editor: the same.

<a id="fn-td20"></a>
**td20** — `PKPApplication` answers a `NotFoundHttpException` (a page or
operation with no handler, `PKPHandler::index()`, a handler's missing
object) with status 404 and the body `<h1>404 Not Found</h1>` alone, no
template. A missing issue {OJS} or published book {OMP} fails
`OjsIssueRequiredPolicy` / `OmpPublishedSubmissionRequiredPolicy`
(`user.authorization.invalidIssue`,
`user.authorization.invalidPublishedSubmission`), and
`PKPPageRouter::handleAuthorizationFailure()` sends a signed-out visitor to
Login and a signed-in user to `user/authorizationDenied` with that message;
OMP `CatalogHandler::series()` redirects an unknown series path to
`catalog`. Live-probed 2026-09-28, two runs (Rules 15, 20, 26b; all three
apps), on a bilingual scratch journal with the Language block in its sidebar
and on `publicknowledge`: signed out, `/en/nosuchpageu08`,
`/en/about/nosuchop`, `announcement/view/999999` with announcements off,
{OJS} `article/view/999999` and {OPS} `preprint/view/999999` and
`preprints/category/nosuchu08` answered 404, an empty `<title>`, the heading
"404 Not Found" and no header, sidebar or footer; the item addresses the
same as the scratch journal's manager. `issue/view/999999` {OJS} and
`catalog/book/999999` {OMP}: signed out, Login with the full frame; signed
in, the access-denied page (empty heading, "Home / ") with "Invalid issue
requested!" or "An invalid published submission was specified." and the
Language block. {OMP} `catalog/series/<unknown>`: the "Catalog" page with
the full frame, signed in or out. The control: the scratch journal's home
and About pages carried the Language block. `PKPPageRouter::route()` throws
the exception for an unknown page or operation before any authorization.
Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs (Rule
26b), signed out and as Reader, Author, Journal Manager and `admin`: the
same bare page at every address above, and at the Announcements page while
announcements are off, at a category that does not exist and {OPS} at a
section that does not exist.

<a id="fn-td21"></a>
**td21** — `ContextPolicy` adds `ContextRequiredPolicy` with
`user.authorization.noContext`; at the site's level (`index`) there is
no context, so `PKPPageRouter::handleAuthorizationFailure()` sends a
signed-in user to `user/authorizationDenied?message=user.authorization.noContext`
and a signed-out visitor to the site's Login page with `source`. The
English sentence is each app's `locale/en/locale.po`
`user.authorization.noContext` (OJS "No journal was found that matched
your request.", OMP "No press was found…", OPS "No server in
context!"). Live-probed 2026-09-29, two runs (Rule 26c; OPS4; all
three apps): `index/management/settings/institutions`, `…/context` and
`…/website`, with and without `/en`, as `admin` and as `reader.rosa`
(an account without the Site Administrator role): 302 to `index/en/…`,
then 302 to the access-denied page with the site header, "Home /" with an empty last
step, an empty heading and browser tab title (the test site has no
name), the app's sentence and no link but the breadcrumb's "Home".
Signed out: the site's Login page with
`source=…/management/settings/…`; `admin` signing in there landed on
the same access-denied page. The control: the same paths under a
scratch journal's address opened "Institutions" and "Journal Settings"
("Setup", "Server Settings") for `admin`, gave `reader.rosa` the
access-denied page with "The current role does not have access to this
operation." and a signed-out visitor that journal's Login page.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-09-23 (Rule 27; A1; all three apps): the
header's left part, the "i" icon's documentation link in a new tab, its
screen-reader name "##common.help##" (no link named "Help"), in English
and French, and the strip atop side windows, as note g records; the
journal's name led to its home page, and on Administration the site's
name to the site's home page. With the site unnamed, Administration's
header read "Journals | Open Journal Systems" (seen once, on OJS, before
the site was named). Live-probed 2026-10-28, two runs (Rule 27a; all
three apps), on freshly reset test sites, which have no "Site Name": on
Administration, "Site Settings", "Hosted Journals" and "System
Information" the sitemap icon (named "Journals", "Presses", "Servers")
was followed by "Open Journal Systems" ("Open Monograph Press", "Open
Preprint Systems") as plain text, no link.
The raw name was fixed on this version by `pkp/ui-library#1050` (for
`pkp/pkp-lib#12719`; A1); what the "i" icon is named here is note v12's.

<a id="fn-td19"></a>
**td19** — The initials menu is ui-library `Dropdown.vue` (inside
`TopNavActions.vue`), byte-identical in the three checkouts: its button
toggles the menu on click and closes it on `blur` (`closeOnBlur()`, after
100 ms, once the focus is outside the component); it has no key handler,
so Escape does nothing (A25). Test run 2026-09-26 (Rule 28; OJS,
`manager.maya` on the Dashboard of `publicknowledge`, three repeats): the
initials pressed, Escape pressed, the menu still shown 1 s later every
time; the initials pressed again, the menu hidden every time. The same
day scenarios 2 and 9, closing the menu by a second press on the
initials, passed five times on each of OJS, OMP and OPS. Live-probed
2026-10-28, two runs, all three apps (`manager.maya` on the Dashboard):
the initials pressed, the menu opened; Escape, then 1 s later, and
Escape again: still open; the initials pressed again: closed; reopened,
Tab through "English", "français", "Edit Profile" and "Logout" on to
"Editor Dashboard": closed; reopened, a press on the page: closed.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-09-23 (Rule 29; A21; all three apps): the
switcher as note g records. Live-probed 2026-09-28, two runs (Rule 29;
all three apps): with a scratch journal "Zeta" created before "Alpha",
Hosted Journals listed Zeta then Alpha, and `admin`'s switcher on a
third journal's Settings page listed every other journal in exactly
that table's order (628 entries on OJS, 507 on OMP, 501 on OPS), not
alphabetically; an Author enrolled in all three was offered Zeta then
Alpha. "Order", a drag and "Done" (`context-grid/save-sequence`, 200)
put Alpha first in run 1 and Zeta first again in run 2, and the table,
`admin`'s list and the Author's list followed each time. The
screen-reader names read "Journals", "Presses", "Servers".

<a id="fn-td17"></a>
**td17** — Live-probed 2026-09-23 (Rule 30; all three apps), for the
entries whose code reads the same here: "Statistics" without "Reports"
for the Section Editor; the highlighted entry and the open group on
Tools, Statistics, Settings › Website, Users & Roles and Announcements;
nothing highlighted on the Profile page; no side menu on Administration.
The groups of the submission lists, "New Submission", "Issues" and
"Catalog" are note v13's. Live-probed 2026-09-28, two runs (Rule 30, the
"Administration" row; all three apps): on a bilingual scratch journal's
Settings › Journal, `admin`'s "Administration" (`index/<lang>/admin`)
opened "Site Administration", headed "Administration", whose panels lead
to "Hosted Journals", "Site Settings", "System Information", "Expire User
Sessions" and the rest, in English and in French; the manager, Section
Editor, Author, Reader and (OJS, OMP) Reviewer had no such entry.

<a id="fn-td18"></a>
**td18** — Seen 2026-09-23 (a submission-files claim check, OJS and
OMP): a script watching the page's text caught the raw text "{{
notification.message }}" in the notice region while a workflow page
unloaded, never on a screenshot. Live-probed 2026-09-23 (Rule 31; all
three apps): pages left five ways with the processor slowed six times
and the notice area read every 50 ms never showed text; read from the
start of the arriving page, the raw text sat in the area only before the
page's script started, hidden and of no size. A side-menu entry could
not be pressed with a workflow open, which covers the side menu.

<a id="fn-x"></a>
**x** — The grid actions create only a trivial `NOTIFICATION_TYPE_SUCCESS`
for the acting user (the top-right notice) and write no event-log or audit
row; no mailable is sent. Menu trees are cached a day per menu and area
lists an hour for signed-out visitors; every write path forgets the caches
it touches (notes l and o). Live-probed 2026-09-23 (Side effects; all three
apps): adding, editing and removing items and saving and removing menus left
the mail catcher and the editorial header's "Tasks" unchanged; each change
showed on the next signed-out load after a signed-out read had filled the
cache, and a site item renamed on Administration showed on the site's next
signed-out load. Live-probed 2026-12-23 on `stable-3_5_0`, all three apps,
two runs: the same, on the journal and on the site; Administration offers
only to clear or delete task logs, none to read.

<a id="fn-y"></a>
**y** — Where each scenario runs: scenarios 1 to 3 on the seeded journal,
press or server `publicknowledge`, read-only, with roster accounts
(`docs/process/users.md`; passwords by `getPassword()`, `admin` `admin`):
Journal Manager `manager.maya`, assistant `assistant.rita` (Funding
Coordinator on OJS and OMP, Editorial Board Member on OPS), Section Editor
`sectioneditor.ana`, Author `author.alex`, Reviewer `reviewer.julia` (OJS,
OMP), Reader `reader.rosa`. Its settings are the install defaults
(seed-facts; Settings bullets 11 and 12): English and French under "UI",
English alone under "Forms"; announcements, payments and institutional
statistics off; DOIs on; registration and submissions open; no "Publishing
Mode" choice ticked; OJS Vol 1 No 2 (2014) published. The visitor is a
second browser context, signed out. No test opens "Make a Submission" as
`reader.rosa`: on OPS that makes the account an Author (Rule 30c). Scenarios
4 to 7 and 10 to 13 on a scratch context from `POST scenarios/context` with
a throwaway `manager` in `users[]` (password the username twice); a scratch
context arrives with the installed menus of Rule 2, English alone under "UI"
and "Forms", announcements off, DOIs on, and no block in its sidebar.
Recipes: 1 — the two addresses are `{journal}/no-such-page` and
`{journal}/announcement`. 2 — French is chosen in the initials menu on
screen and English chosen back before the next role signs in. 4 — "Search"
is put first and "About" dragged under it because a straight move into the
slot of the item right above is not taken (Rule 5d): "About" under
"Announcements" is such a pair on OJS and OMP, "About" under "Archives" on
OPS. 8 — as `admin`, on a site where any scratch context exists (the side
tab needs a second context, seed-facts) and with no "Site Name", as every
fresh fleet has it (seed-facts); it changes the site's own menus and items,
which every test on the install shares, so it runs alone, removes the menu
it adds and puts "Login" back. 9 — three scratch contexts, the third with
`context: {enabled: false}`, each enrolling `admin` as manager (every
`createContext` does); a throwaway `author` in the first's and the third's
`users[]`; a second throwaway account with `author` in the first's and
`manager` in the third's; the visitor is a second browser context, signed
out, that signs in as the first throwaway on the site's Login page; the
address of the settings bullet {OJS OMP} is
`index.php/index/management/settings/website`. 10 — on OMP and OPS three
submissions from `POST scenarios/submission` with `published: true`, their
submitter a throwaway `author` in `users[]` (on OJS too), one with a PDF
(OMP `publicationFormats: [{name: 'PDF', file: 'article.pdf'}]`,
OPS `galleys: [{label: 'PDF', locale: 'en', file: 'preprint.pdf'}]`); on OJS
three published issues in the context's `issues[]` (each
`{volume, number, year, published: true}`; each is made current as it is
published, so the last one is "Current") and one submission with
`published: true`, `issue` naming one of them and
`galleys: [{label: 'PDF', locale: 'en', file: 'article.pdf'}]`; "Lists" is
saved on screen. 11 — `plugins: {developedbyblockplugin: {enabled: true}}`,
the "Sidebar" ticked on screen. 12 — a throwaway `reader` in `users[]`;
"Make a Submission" is filled as the claim check's script does
(`checks/U08-stable-3_5_0/K4/k4.js`, phase `begin`: the title, the first
choice of each group, every box ticked). 13 — OMP:
`series: [{path: 'field-guides', title: 'Field Guides'}, {path: 'lab-manuals', title: 'Lab Manuals'}]`,
a second context with neither `series` nor `categories`, the same `manager`
in its `users[]`; the series is deleted on Settings › Press › "Series", the
row's arrow › "Delete" › "OK" (phase `series` of
`checks/U08-stable-3_5_0/K2/k2.js`).

<a id="fn-f-a2"></a>
**f-a2** — `PKPNavigationMenuService::getDisplayStatus()`,
`NMI_TYPE_USER_DASHBOARD`: the role list `[ROLE_ID_MANAGER,
ROLE_ID_ASSISTANT, ROLE_ID_REVIEWER, ROLE_ID_AUTHOR]` has had no
`ROLE_ID_SUB_EDITOR` through every rewrite of the method (PSR-12 reformat
2021-04-20 and later), while `PKPPageRouter::getHomeUrl()` sends a sub
editor to `dashboard/editorial`. Seen on screen 2026-09-04 (note e).
Live-probed 2026-10-28, two runs, all three apps (and the OJS Guest
Editor), a scratch journal's Section Editor on the Profile page, also on
a journal with French under "Forms": the side menu showed "Editor
Dashboard" with its lists hidden; pressing it left the page as it was
and showed the lists ("Search submissions", "Assigned to me", "Active
submissions", …); "Assigned to me" opened
`dashboard/editorial?currentViewId=assigned-to-me`. The name carried no
number in a wide window, and "Dashboard" none in the narrow "Open Menu"
list, where the Journal Manager and the Author showed theirs (Rule 19b).
Issue report: [docs/issues/U08-A2-section-editor-dashboard-opens-profile.md](../../../../docs/issues/U08-A2-section-editor-dashboard-opens-profile.md), filed as [pkp-e2e#634](https://github.com/pkp/e2e/issues/634).

<a id="fn-f-a3"></a>
**f-a3** — Note w. The heading is `{translate key=$pageTitle}` with no
`pageTitle` assigned by `authorizationDenied()`. Live-probed 2026-09-23
(td14): the browser tab read "| Journal of Public Knowledge" ("| Public
Knowledge Press", "| Public Knowledge Preprint Server"), and was empty at
the site's address; the page body's only link was the breadcrumb's "Home".
Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs: the
same, for every level of note v11. Refused downloads, as a Reader and signed
out: the address of a submission's file, copied from the workflow, answered
a line of JSON holding "The current role does not have access to this
operation."; a Publisher Library file without "Public Access" answered "403
Forbidden"; neither led to Login.
Issue report: [docs/issues/U08-A3-access-denied-page-no-heading.md](../../../../docs/issues/U08-A3-access-denied-page-no-heading.md), filed as [pkp-e2e#631](https://github.com/pkp/e2e/issues/631).

<a id="fn-f-a5"></a>
**f-a5** — `getMenuItemTypes()` gives `NMI_TYPE_ABOUT` a
`conditionalWarning`; `getDisplayStatus()` has no case for it, so the item
is always displayed; the "About the Journal" page with an empty text shows
its heading alone ([Journal identity & about
pages](U07-journal-identity-and-about-pages.md), Rule 13). The notice was
written in 2017 (pkp-lib#2178, `7f8282b139`) with the same missing
condition. Live-probed 2026-09-23 (all three apps): the notice as quoted,
word for word on a press and a server; with "About the Journal" empty the
header kept "About" and the page read "Home / About the Journal" and the
heading alone; with text saved the item still showed. Live-probed 2026-12-23
on `stable-3_5_0`, all three apps, two runs: the same.

<a id="fn-f-a6"></a>
**f-a6** — `manager.navigationMenus.privacyStatement.conditionalWarning` and
`…contact.conditionalWarning` (lib/pkp `manager.po`); the privacy
statement's tab is `website.tpl` side tab `privacy`, the contact's is the
Settings › Journal page's "Contact" tab ([Journal identity & about
pages](U07-journal-identity-and-about-pages.md), Rule 2). Live-probed
2026-09-23 (all three apps): both notices as quoted; Settings › Workflow ›
"Submission" holds "Disable Submissions", "Author Guidance", "Metadata" and
"Components" and no privacy statement, and the side menu's "Settings" has no
"Contact" (read again 2026-12-23 on `stable-3_5_0`, all three apps, two
runs).
Issue report: [docs/issues/U08-A6-A13-menu-notices-wrong-settings-places.md](../../../../docs/issues/U08-A6-A13-menu-notices-wrong-settings-places.md), filed as [pkp-e2e#637](https://github.com/pkp/e2e/issues/637).

<a id="fn-f-a7"></a>
**f-a7** — `header.tpl`
`<button class="pkp_site_nav_toggle"><span>Open Menu</span></button>`: a
literal, not a `{translate}`; it has been so since the template's current
layout. Live-probed 2026-09-23 (all three apps): "Open Menu" on the French
pages of the seeded journal and of two scratch journals, one given French on
the Languages tab on screen; "Search", the skip links and the footer logo's
text in French there; the site's French home page read "S'inscrire", "Se
connecter". Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two
runs, at 375 px: "Open Menu" on the French pages of a journal, a press, a
server and the site, "Rechercher" and the skip links in French. With French
under "UI" alone the menu entries read "Current", "Archives", "About",
"Register", "Login" ("Catalog" on a press); with French under "Forms" too,
and on the site, they were in French.
Issue report: [docs/issues/U08-A7-open-menu-button-always-english.md](../../../../docs/issues/U08-A7-open-menu-button-always-english.md), filed as [pkp-e2e#642](https://github.com/pkp/e2e/issues/642).

<a id="fn-f-a8"></a>
**f-a8** — Note k: jQuery UI `sortable()` alone. Live-probed 2026-12-23
on `stable-3_5_0`, all three apps, two runs: Tab stops only at the icon
buttons, "Cancel", "Save" and the window's top, no item takes focus and no
key moves one (note v5).

<a id="fn-f-a10"></a>
**f-a10** — `NavigationMenuForm::validate()` through
`NavigationMenuDAO::getByTitle()`, `title = ?` (note j): letter case counts
on PostgreSQL, while MySQL's and MariaDB's usual collations ignore it.
Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs, on
PostgreSQL alone: "primary navigation menu" saved beside "Primary Navigation
Menu" (note v2).

<a id="fn-f-a12"></a>
**f-a12** — `NavigationMenuItemsFormHandler.js::setType()` replaces the line
only when the chosen value has a description, and "Choose a type..." has
none, so the last text stays. Live-probed 2026-09-23 (td2), all three apps.
Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs: the
heading replaced, both texts kept after "Choose a type...", the list named
by the description twice.
Issue report: [docs/issues/U08-A12-item-type-description-kept.md](../../../../docs/issues/U08-A12-item-type-description-kept.md), filed as [pkp-e2e#643](https://github.com/pkp/e2e/issues/643).

<a id="fn-f-a13"></a>
**f-a13** — Note m. Live-probed 2026-09-23 (the menu window's icons and the
item types drive), OMP and OPS, OJS the control. Live-probed 2026-12-23 on
`stable-3_5_0`, all three apps, two runs: the three texts the same; {OPS}
the "Archives" type's description "Link to your issue archive.", the item
opening the list of preprints.
Issue report: [docs/issues/U08-A6-A13-menu-notices-wrong-settings-places.md](../../../../docs/issues/U08-A6-A13-menu-notices-wrong-settings-places.md), filed as [pkp-e2e#637](https://github.com/pkp/e2e/issues/637).

<a id="fn-f-a14"></a>
**f-a14** — Live-probed 2026-09-23 (td9), all three apps: the site's "Add
item" type list, the same as a journal's (note m). Live-probed 2026-12-23 on
`stable-3_5_0`, all three apps, two runs, as `admin`, a Reader and signed
out: one item of each type placed in a site menu in the area "primary" and
pressed. "About", "Editorial Masthead", "Submissions", "Subscriptions"
{OJS}, "Catalog" and "New Releases" {OMP}: signed out the site's Login page
with `source`, signed in
`user/authorizationDenied?message=user.authorization.contextRequired`. "My
Subscriptions" {OJS}: the site's index. "Contact", "Privacy Statement",
"Current Issue" and "Archives" were in the menu and not in the header.
"Search", "Custom Page", "Remote URL", "Login" and "Register" worked. The
site was left with its installed menu and items.

<a id="fn-f-a15"></a>
**f-a15** — Live-probed 2026-09-23 (note i), all three apps; a reload
brought the cells in line.
Issue report: [docs/issues/U08-A15-navigation-table-keeps-old-item-titles.md](../../../../docs/issues/U08-A15-navigation-table-keeps-old-item-titles.md), filed as [pkp-e2e#644](https://github.com/pkp/e2e/issues/644).

<a id="fn-f-a18"></a>
**f-a18** — The item window is the legacy form in a legacy side window (note
l). Live-probed 2026-09-23 (note l), all three apps: four closes per app,
each answered "Cancel" and "OK"; the leave prompt with the window open and
untouched, none with it closed. The refused-save half: lib/pkp's
`FormHandler.js`, shared by the three apps, `submitHandler_()` sets
`formChangesTracked = false` and triggers `unregisterChangedForm` on every
submit, before the answer comes back, and `containerCloseHandler()` confirms
`form.dataHasChanged` only while `formChangesTracked` is set, which the next
`formChange()` sets again. The menu window's form extends the same handler
(note j; note v8). Test run 2026-09-24 on OJS and OPS, and by hand on OPS
(note l): no box after a refused "Save", the box again after a changed
"Title". Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two runs
(note l): both halves the same; the refusal for an empty "Title" is the
page's own required check, before `submitHandler_()`, so the question stays;
`formChange()` is bound to the boxes' `change` event, which a browser sends
once the box is left.
Issue report: [docs/issues/U08-A18-item-window-asks-with-nothing-typed.md](../../../../docs/issues/U08-A18-item-window-asks-with-nothing-typed.md), filed as [pkp-e2e#650](https://github.com/pkp/e2e/issues/650).
Issue report: [docs/issues/U08-A18-item-window-refused-save-closes-unasked.md](../../../../docs/issues/U08-A18-item-window-refused-save-closes-unasked.md), filed as [pkp-e2e#651](https://github.com/pkp/e2e/issues/651).

<a id="fn-f-a21"></a>
**f-a21** — Note g (the switcher drops every context whose name equals
the current one's). Live-probed 2026-09-23 (td16), all three apps, with
two scratch journals given the same name.
Issue report: [docs/issues/U08-A21-switcher-hides-same-name-journal.md](../../../../docs/issues/U08-A21-switcher-hides-same-name-journal.md), filed as [pkp-e2e#652](https://github.com/pkp/e2e/issues/652).

<a id="fn-f-a22"></a>
**f-a22** — Note h. Live-probed 2026-09-23, all three apps: the
administrator's manager row removed on a scratch journal's Users & Roles
("Remove Role"), leaving Reader; the side menu's calls for the submission
views answered 401. The journal's Navigation tab opened behind the window; a
press's and a server's gave the access-denied page ([Journal identity &
about pages](U07-journal-identity-and-about-pages.md#a1)). Walked on
`stable-3_5_0` 2026-12-09 (the issue report), all three apps: the same
window, "Editor Dashboard" with no search box and no lists, the heading
"undefined (20)" over the list, and on OJS and OMP the page script's
`TypeError`. Live-probed 2026-12-23 on `stable-3_5_0`, all three apps, two
runs (note v17): "undefined (2)" over the list of a journal with two
submissions. {OJS OMP} A submission in review with a reviewer assigned
showed no editorial activity and no "View", two script errors
`TypeError: ….currentUserAssignedRoles.forEach is not a function` for each
such row; one not yet in review, in review with nobody assigned, or
published without a review showed both, with no error; the Journal Manager
read "Ongoing review - request accepted" and "View" on the same row. {OPS}
Every row kept "View".
Issue report: [docs/issues/U08-A22-admin-without-role-dashboard-error.md](../../../../docs/issues/U08-A22-admin-without-role-dashboard-error.md), filed as [pkp-e2e#639](https://github.com/pkp/e2e/issues/639).

<a id="fn-f-a25"></a>
**f-a25** — Note td19: `Dropdown.vue` has no Escape handler and closes
on `closeOnBlur()`. The header's "About" list closes on Escape (note
q), the menu window too (Rule 6a; note v8). Test run 2026-09-26, OJS: Escape
left the menu shown three times out of three. Live-probed 2026-10-28,
two runs, all three apps: Escape, twice, left the menu open; a second
press on the initials, Tab out of the menu and a press on the page each
closed it (td19).

<a id="fn-f-a27"></a>
**f-a27** — Note e: in `PKPNavigationMenuService::getDisplayStatus()` the
title check for `NMI_TYPE_USER_DASHBOARD` ("Adjust some titles") still
passes a site administrator with no context and fetches
`frontend/components/navigationMenus/dashboardMenuItem.tpl` with
`{$unreadNotificationCount}`, while the URL check gained `$context &&` in
pkp-lib `00ce12be77` (pkp/pkp-lib#13597 for #13553, 2026-10-22;
`stable-3_5_0` `6accf87c49`, #13596). Live-probed 2026-10-23, two runs, all
three apps (lib/pkp `00ce12be77`; the apps' pointers at `1f415a07ca`), on
the site's home page of a site with two or more enabled journals: `admin`'s
item read "Dashboard 2" on OJS, the same number as the seeded journal's
"Dashboard", and "Dashboard 0" on OMP and OPS, linked to
`index/en/user/profile`, as "View Profile"; the Journal Manager, the Editor,
the Section Editor, the Copyeditor, the Funding Coordinator, the Reviewer,
the Author and the Reader (OPS: the Journal Manager, the Moderator, the
Editorial Board Member, the Author and the Reader) and two scratch users
read "Dashboard" with no number; every username, `admin`'s included, linked
to `#` and carried no number. That read took the item's text, which holds
the number at both widths. Live-probed 2026-10-29, two runs per line, all
three apps, `main` (lib/pkp `df42984b46`) and `stable-3_5_0` (lib/pkp
`a6ed3df00a`), on PKP's default dataset with one enabled scratch context
added: in a 1280 px window `admin`'s item rendered "Dashboard", its
`.task_count` present with the number but `display: none` with the list
closed and hovered open; at 375 px with "Open Menu" pressed it rendered
"Dashboard 1", "Dashboard 2", "Dashboard 13", "Dashboard 14" and "Dashboard
0" (tasks marked read), visible; pressed at either width it opened
`index/en/user/profile`; `dbarnes` read "Dashboard" with no number at both
widths; the username carried none at either width. Live-probed 2026-12-23 on
`stable-3_5_0`, all three apps, two runs, with that change in the code:
`admin`'s "Dashboard" on the site's pages opened the Profile page at both
widths, with the number in the narrow list alone.

<a id="fn-f-a29"></a>
**f-a29** — Seen while reviewing pkp/pkp-lib#13008 (its fix, ojs#6268–6271,
omp#2668–2671, ops#1595–1598, merged 2026-12-17, keeps the left
anchoring): `shared/playwright/checks/sync/ojs-5658/nav-dropdown.js`,
modes `hover-rtl` and `keyboard-rtl`, on the dataset fleets of OJS, OMP
and OPS on 3.3, 3.5 and `main`, 1280 wide, with `dir="rtl"` set on
`<html>` and `<body>` after the page loaded (no right-to-left language
installed). The hovered list follows the default theme's `head.less`
`.pkp_navigation_primary > li:hover ul` (`left`, and since
pkp/pkp-lib#7077 `translate3d(7px, 40px, 0px)`); the keyboard-opened
one Popper.js places from the toggle's left edge (Bootstrap 4, whose
`dropdown-menu-right` the theme's `main.js` never sets). The first
item's list ran from x 1143 to 1353 on 3.5 and `main` and to 1262 on
3.3, past the 1280 window. Walked on `stable-3_5_0` with the issue
report's steps, 2026-12-17: the same positions; on OMP and OPS, whose
menu shows two items, the installed order's list already ran 5 and 13
pixels past the window; `rtl.less` mirrors the first item's
`margin-left: -0.5em` only in OMP.
Issue report: [pkp-e2e#1258](https://github.com/pkp/e2e/issues/1258) ([docs/issues/U08-A29-rtl-header-dropdown-runs-off-window.md](../../../../docs/issues/U08-A29-rtl-header-dropdown-runs-off-window.md)).

<a id="fn-f-ops2"></a>
**f-ops2** — Note m. Live-probed 2026-09-23, OPS, twice: the save posted
`publishingMode=2` to the context and answered 200, the returned context
carried no `publishingMode`, nothing was stored, the radios were
unmarked on the next load and the header read "Announcements Archives
About".
Issue report: [pkp-e2e#380](https://github.com/pkp/e2e/issues/380) ([docs/issues/U51-OPS1-posting-mode-says-saved-keeps-nothing.md](../../../../docs/issues/U51-OPS1-posting-mode-says-saved-keeps-nothing.md)).

<a id="fn-f-ops4"></a>
**f-ops4** — Note td21. OPS `locale/en/locale.po`
`user.authorization.noContext` reads "No server in context!"; it is the
locale's own text, not a missing key. Live-probed 2026-09-29, two runs,
OPS, with OJS and OMP the control.
Issue report: [docs/issues/U08-OPS4-server-site-level-refusal-wording.md](../../../../docs/issues/U08-OPS4-server-site-level-refusal-wording.md), filed as [pkp-e2e#661](https://github.com/pkp/e2e/issues/661).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Navigation tab: "Navigation" table, "Add Menu", row "Edit" / "Remove", title link | `{journal}/management/settings/website#setup/navigationMenus`; grid `grid.navigationMenus.NavigationMenusGridHandler` (`fetchGrid`, `fetchRow`, `deleteNavigationMenu`) | AFFM-028 · AFFM-029 · AFFM-030 · GRID-038 |
| The menu window (title, area, the two panels) | the same grid (`addNavigationMenu`, `editNavigationMenu`, `updateNavigationMenu`), in an `AjaxModal` | AFFM-031 |
| Navigation tab: "Navigation Menu Items" table, "Add item", row "Edit" / "Remove", the item window | grid `grid.navigationMenus.NavigationMenuItemsGridHandler` (`addNavigationMenuItem`, `editNavigationMenuItem`, `updateNavigationMenuItem`, `deleteNavigationMenuItem`) | AFFM-032 · AFFM-033 · AFFM-034 · GRID-037 |
| Site's Navigation tab | `index/admin/settings#setup/nav` | AFFM-218 |
| "Preview" of a Custom Page item (rider) | `navigationMenu/preview` | ROUTE-019 (owned by *Custom pages & blocks*) |
| Menu and item records | `navigation_menus`, `navigation_menu_items`, `navigation_menu_item_assignments` (+ settings tables) | SET-017 · SET-018 |
| Header: logo or name | every public page | AFFR-001 |
| Header: "Open Menu" | every public page, narrow window | AFFR-002 |
| Header: primary menu | area `primary` | AFFR-003 |
| Header: fallback primary menus (unrendered; each app's `primaryNavMenu.tpl`) | none | AFFR-004 · AFFR-005 · AFFR-006 (dead, UNASSIGNED) |
| Header: "Search" | every journal page but Search | AFFR-007 |
| Header: user menu | area `user` | AFFR-008 |
| Header: the count beside the username (rider) | user menu | AFFR-009 (state owned by *Notifications center & email preferences*) |
| Skip links | every public page | AFFR-010 |
| Sidebar region | every public page not full width | AFFR-011 |
| Footer text | every public page | AFFR-012 |
| Footer application logo | every public page → `about/aboutThisPublishingSystem` | AFFR-013 |
| Breadcrumbs | pages under the header | AFFR-014 |
| Page links | listing pages | AFFR-015 |
| "Edit" shortcut | About, Editorial History, Contact, Information, Announcements, Submissions pages | AFFR-016 |
| Inline notice box (the Search page's "no results", the issue pages' notices) | delegated to *Search* and *Issues*, which own the messages; the box has no control | AFFR-018 |
| "Developed By" block | sidebar | AFFR-091 · PLUG-002 |
| Message, error and access-denied pages | `user/authorizationDenied` and each caller | AFFR-098 |
| Editorial header frame, `tasks` and `css` ops (rider) | `PKP\controllers\page\PageHandler` | GRID-064 (owned by *Appearance & theming*) |
| Unmounted menu manager (parked) | none: `NavigationMenuManager.vue` is not in any app's ui-library | VUE-042 (UNASSIGNED) |

## Reference — code anchors

- Grids: `lib/pkp/controllers/grid/navigationMenus/NavigationMenusGridHandler.php`,
  `NavigationMenusGridRow.php`, `NavigationMenusGridCellProvider.php`,
  `NavigationMenuItemsGridHandler.php`, `NavigationMenuItemsGridRow.php`,
  `NavigationMenuItemsGridCellProvider.php`;
  `lib/pkp/classes/security/authorization/CanAccessSettingsPolicy.php`.
- Item form: `lib/pkp/controllers/grid/navigationMenus/form/PKPNavigationMenuItemsForm.php`;
  each app's `controllers/grid/navigationMenus/form/NavigationMenuItemsForm.php`;
  `lib/pkp/templates/controllers/grid/navigationMenus/form/navigationMenuItemsForm.tpl`,
  `customNMIType.tpl`, `remoteUrlNMIType.tpl`; OMP
  `templates/controllers/grid/navigationMenus/seriesNMIType.tpl`,
  `categoriesNMIType.tpl`;
  `lib/pkp/js/controllers/grid/navigationMenus/form/NavigationMenuItemsFormHandler.js`.
- Menu window: `lib/pkp/controllers/grid/navigationMenus/form/NavigationMenuForm.php`;
  `lib/pkp/templates/controllers/grid/navigationMenus/form/navigationMenuForm.tpl`;
  `lib/pkp/js/controllers/grid/navigationMenus/form/NavigationMenuFormHandler.js`;
  `lib/pkp/js/controllers/form/FormHandler.js`, `AjaxFormHandler.js`.
- Model and service: `lib/pkp/classes/navigationMenu/NavigationMenu.php`,
  `NavigationMenuDAO.php`, `NavigationMenuItem.php`,
  `NavigationMenuItemDAO.php`, `NavigationMenuItemAssignment.php`,
  `NavigationMenuItemAssignmentDAO.php`;
  `lib/pkp/classes/services/PKPNavigationMenuService.php`
  (`getMenuItemTypes`, `getDisplayStatus`, `getMenuTree`,
  `transformNavMenuItemTitle`, `setAllNMILocalizedTitles`); each app's `classes/services/NavigationMenuService.php`;
  `lib/pkp/classes/migration/install/NavigationMenusMigration.php`; each
  app's `registry/navigationMenus.xml`.
- Public frame: `lib/pkp/classes/template/PKPTemplateManager.php`
  (`initialize`, `smartyLoadNavigationMenuArea`);
  `lib/pkp/templates/frontend/components/header.tpl`, `navigationMenu.tpl`,
  `navigationMenus/dashboardMenuItem.tpl`, `footer.tpl`,
  `breadcrumbs.tpl`, `breadcrumbs_catalog.tpl`,
  `breadcrumbs_announcement.tpl`, `pagination.tpl`, `editLink.tpl`;
  OJS `breadcrumbs_issue.tpl`, `breadcrumbs_article.tpl`; OPS
  `breadcrumbs_preprint.tpl`; each app's `skipLinks.tpl`,
  `primaryNavMenu.tpl` (unrendered); OJS and OPS `notification.tpl`;
  `lib/pkp/templates/frontend/pages/message.tpl`, `error.tpl`;
  `lib/pkp/classes/core/PKPPageRouter.php` (`getHomeUrl`,
  `handleAuthorizationFailure`); `lib/pkp/pages/user/PKPUserHandler.php`
  (`authorizationDenied`); `plugins/themes/default/DefaultThemePlugin.php`,
  `js/main.js`, `styles/head.less`; each app's `plugins/blocks/developedBy/`.
- Editorial frame: `lib/pkp/templates/layouts/backend.tpl`;
  `PKPTemplateManager::setupBackendPage()` and each app's
  `classes/template/TemplateManager.php::setupBackendPage()`; ui-library
  `components/TopNavActions/TopNavActions.vue`, `SideNav/SideNav.vue`,
  `SideMenu/SideMenu.vue`, `SkipLink/SkipLink.vue`,
  `Modal/SideModalBody.vue`, `composables/useApp.js` (`getHelpUrl`); each app's `classes/core/Application.php`
  (`getHelpUrl`).
- Settings pages: `lib/pkp/templates/management/website.tpl`,
  `lib/pkp/templates/admin/settings.tpl`,
  `lib/pkp/pages/admin/AdminHandler.php` (`siteSettingsAvailability`).
- Configuration: each app's `config.TEMPLATE.inc.php`
  (`[interface] items_per_page`).
- Locale: lib/pkp `manager.po` (`manager.navigationMenus.*`,
  `notification.*NavigationMenu*`), `common.po` (`navigation.*`,
  `common.navigation.*`, `common.pagination*`), `grid.po`, `user.po`,
  `submission.po`; each app's `locale/en/locale.po`, `manager.po`; OMP's
  `navigation.navigationMenus.*`; the developedBy plugin's `locale.po`.
