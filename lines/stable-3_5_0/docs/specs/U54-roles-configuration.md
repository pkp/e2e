---
name: roles-configuration
status: verified
---

# Roles configuration

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A journal works with a fixed set of roles, and its managers decide what
each role may do. On Settings › Users & Roles › "Roles" they see every role
of the journal with its permission level and the workflow stages it works
in, tick or untick a role's stages, create a new role, change a role's name
and options (its title beside contributors' names, self-registration,
recommend-only, metadata editing, the masthead, access to Settings) and
remove a role the journal created. On the
"Site Access Options" tab of the same page they decide whether visitors
must sign in to see the journal or its open access content, and whether
visitors may register. This spec covers those two tabs and what each of
their controls stores; what a stored setting then changes on another
feature's screen is described in that feature's spec, which the Rules
below name.

## Actors & permissions

Who opens Settings › Users & Roles is the Settings gate of
[Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access):
the journal's **manager-level roles** (the roles whose "Permission level"
on the "Roles" tab reads "Journal Manager", "Press Manager" on a press,
"Manager" on a preprint server: on a journal or press the Journal
Manager, the Editor and the Production Editor; on a preprint server the
Preprint Server Manager) while their role has "Permit changes to
Settings" ticked, and the Site Administrator. Below, "a manager" is any
of them. Every other role gets the access-denied page there.

A Site Administrator needs no manager-level role on a journal. On a press
or a preprint server the side menu's "Users & Roles" opens for one who
holds a manager-level role there, its "Permit changes to Settings" ticked
or not. One whose roles there are all below that level, Reader alone
excepted, is offered "Users & Roles" but gets the access-denied page
([Journal identity & about pages](U07-journal-identity-and-about-pages.md#a1));
the shorter address (below) opens the page. On a journal the side menu
opens it for them too. One who holds no role at all in the journal, press
or preprint server, or Reader alone, must type the page's address, having
no side menu.
[Users management](U53-users-management.md) gives the addresses: a press
and a preprint server answer these administrators only at the shorter
one. With Reader alone the page opens with its side menu, under an "Error"
dialog, "The current role does not have access to this operation."; "OK"
closes it. Both tabs then work for these administrators as for any
manager. <sup>td1</sup>

The two tabs offer every manager the same controls; only the last row of
the table depends on which manager-level role is signed in. <sup>a</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Open the "Roles" and "Site Access Options" tabs** | • every manager (above) <sup>a</sup> |
| **Tick or untick a stage in the list** | • every manager, on every box that is not greyed out (Rule 7) <sup>g</sup> |
| **"Create New Role"** | • every manager (Rules 12–15) <sup>k</sup> |
| **"Edit" a role** | • every manager, on every row (Rule 5) <sup>f</sup> <sup>td2</sup> |
| **"Remove" a role** | • offered to every manager on every row; it takes effect only for a role the journal created that no user holds or has held (Rules 20–21) <sup>q</sup> |
| **Save "Site Access Options"** | • every manager (Rule 23) <sup>t</sup> |
| **Change "Permit changes to Settings" on a role** | • every manager, in the window of any manager-level role, the one the journal was created with for its managers included, except on the one role that alone gives the signed-in manager the Settings pages: there the box is ticked and greyed out, yet "OK" in that window unticks it (Rule 18) ⚠ [A11](#a11) <sup>o</sup> <sup>td9</sup> |

## Fields & validation

**The "Roles" tab.** A list headed "Current Roles" with "Search" and
"Create New Role" at its top right, and one row per role:

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Role Name" | — | The role's name in the language the page is shown in. In French a preprint server's "Preprint Server manager" and "Moderator" rows show as codes, as the "Users" list does ([Users management OPS1](U53-users-management.md#ops1)) <sup>b</sup> <sup>w</sup> |
| "Permission level" | — | "Journal Manager", "Section Editor", "Assistant", "Author", "Reviewer", "Reader", and on a journal "Subscription Manager"; a press reads "Press Manager" and "Series Editor" for the first two, a preprint server "Manager" and "Moderator". In the French interface a preprint server's Moderator row reads "Éditeur-trice de série" (Series Editor) ⚠ [OPS3](#ops3) <sup>b</sup> <sup>w</sup> |
| One column per stage | — | A journal: "Submission", "Review", "Copyediting", "Production". A press: "Submission", "Internal Review", "External Review", "Copyediting", "Production". A preprint server: "Production" alone. One box per row: ticked when the role works in that stage (Rules 6–8). A screen reader announces each box only as "checkbox" ⚠ [A8](#a8). <sup>b</sup> <sup>g</sup> <sup>w</sup> |
| The "Settings" arrow at the start of the row | — | On every row. Opens a line under the row with "Edit" and "Remove" (Rule 5) <sup>f</sup> <sup>td2</sup> |

Under the rows the list reads "{from} - {to} of {total} items" with page
links, and "Items per page:" beside it once there are more roles than
the smallest number it offers (Rule 4). <sup>e</sup>

<a id="default-roles"></a>
**The roles of a new journal**, in the order the list usually shows them,
though it keeps no fixed order ([A13](#a13)), with the stages ticked in
the list and the options ticked in each role's window ("SR" "Allow user
self-registration", "MH" "Consider role in masthead list", "ME" "Permit
submission metadata edit.", "PS" "Permit changes to Settings"). On every
role "Show role title in contributor list" is ticked and "This role is
only allowed to recommend…" is unticked: <sup>c</sup> <sup>td3</sup>

| Role (journal) | Permission level | Stages ticked | Options ticked |
|----------------|------------------|---------------|----------------|
| "Journal manager" | Journal Manager | none, all greyed ([A2](#a2)) | ME, PS |
| "Journal editor" | Journal Manager | all four, greyed | MH, ME, PS |
| "Production editor" | Journal Manager | Copyediting, Production, greyed | ME, PS |
| "Section editor" | Section Editor | all four | MH, ME |
| "Guest editor" | Section Editor | all four | none |
| "Copyeditor" | Assistant | Copyediting | none |
| "Designer" | Assistant | Production | none |
| "Funding coordinator" | Assistant | Submission, Review | none |
| "Indexer" | Assistant | Production | none |
| "Layout Editor" | Assistant | Production | none |
| "Marketing and sales coordinator" | Assistant | Copyediting | none |
| "Proofreader" | Assistant | Production | none |
| "Author" | Author | all four | SR |
| "Translator" | Author | all four | none |
| "Reviewer" | Reviewer | Review | SR, MH |
| "Reader" | Reader | none, all greyed | SR |
| "Subscription Manager" | Subscription Manager | none | none |
| "Editorial Board Member" | Assistant | none | MH |

A press lists nineteen roles: "Press manager", "Press editor",
"Production editor" and "Series editor" as the journal's first four
(levels "Press Manager" and "Series Editor"), the seven assistant roles
as on a journal, then "Author", "Volume editor" (Author; every stage;
nothing ticked), "Chapter Author" (Author; Copyediting, Production; SR),
"Translator" (as "Volume editor"), "Internal Reviewer" (Reviewer;
Internal Review; nothing ticked), "External Reviewer" (Reviewer; External
Review; SR, MH), "Reader" and "Editorial Board Member", without "Guest
editor" or "Subscription Manager". A role that works in Submission and
Review on a journal works in "Internal Review" too on a press.
A preprint server lists five: "Preprint Server manager" (Manager;
Production, ticked and greyed; ME, PS), "Moderator" (Moderator;
Production; MH, ME), "Author" (Author; Production; SR, ME), "Reader"
(Reader; greyed; SR) and "Editorial Board Member" (Assistant; none; MH).
"Press manager" has every box greyed and unticked, with ME and PS, as
"Journal manager" has. <sup>c</sup> <sup>td3</sup>

**The role window** ("Create New Role", or a row's "Edit"), top to bottom
under the heading "Role details":

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Permission level" | yes | A list of the levels of the "Roles" tab's column. "Create New Role" opens on "Journal Manager" ("Press Manager", "Manager"). On "Edit" it is greyed out and cannot change (Rule 14). A preprint server also offers "Reviewer" ⚠ [OPS2](#ops2) <sup>k</sup> <sup>p</sup> |
| "Role Name" | yes | One box per form language (Settings bullet 2). Empty: refused (Rule 15) <sup>l</sup> |
| "Abbreviation" | yes | As "Role Name". Only the role's own window shows it ⚠ [A7](#a7) <sup>l</sup> |
| "Stage Assignment" | no | One box per stage of the app, named as the list's columns; shown only for the levels of the table below. A role may be saved with no stage ticked (Rule 15) <sup>k</sup> |
| "Role Options": "Show role title in contributor list", "Allow user self-registration", "This role is only allowed to recommend a review decision and will require an authorised editor to record a final decision.", "Permit submission metadata edit.", "Consider role in masthead list", "Permit changes to Settings" | no | Which boxes can be changed depends on the level (table below); "Consider role in masthead list" shows only while the masthead is based on enrollments (Settings bullet 3); what each stores: Rule 22 <sup>k</sup> <sup>td4</sup> |

Under the fields: "Required fields are marked with an asterisk: *", then
"Cancel" and "OK". <sup>k</sup>

<a id="level-boxes"></a>
**What the "Permission level" leaves open.** Choosing a level redraws the
window at once: a box the level does not allow is greyed out, keeping
any tick it had (Rule 13), and "Stage Assignment" is hidden where the
level allows no stage. "Show role title" below is "Show role title in
contributor list", greyed out wherever "Stage Assignment" is hidden.
<sup>k</sup> <sup>td4</sup> <sup>td21</sup>

| Permission level | "Stage Assignment" | Show role title | Self-registration | Recommend-only | Metadata edit | Settings |
|------------------|--------------------|-----------------|-------------------|----------------|---------------|----------|
| Journal Manager | hidden | greyed | greyed | open | ticked and greyed | open (Rule 18) |
| Section Editor | every stage open | open | greyed | open | open | greyed |
| Assistant | every stage open | open | greyed | greyed | open | greyed |
| Author | every stage open | open | open | greyed | open | greyed |
| Reviewer | only the review stage open (a press: "Internal Review" and "External Review"); the section is hidden on a preprint server | open; greyed on a preprint server | open | greyed | open | greyed |
| Reader | hidden | greyed | open | greyed | open | greyed |
| Subscription Manager {OJS} | every stage open | open | greyed | greyed | open | greyed |

"Consider role in masthead list", where it shows, is open on every level.
<sup>k</sup>

**The "Site Access Options" tab.** One form with "Save" at its foot: <sup>t</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Site Access": "Users must be registered and log in to view the journal site." ("…the press site.", "…the server site.") | no | Unticked on a new journal (Rule 24) <sup>t</sup> |
| "View Article Content" ("View Monograph Content", "View Preprint Content"): "Users must be registered and log in to view open access content." | no | Unticked on a new journal (Rules 23–24 [OPS1](#ops1)) <sup>t</sup> |
| "User Registration": "Visitors can register a user account with the journal." or "The Journal Manager will register all user accounts. Editors or Section Editors may register user accounts for reviewers." | one of the two | The first is chosen on a new journal. A press reads "…with the press." and "The Press Manager will register all user accounts. Editors or Section Editors may register user accounts for reviewers."; a preprint server "…with the server." and "The Server Manager will register all user accounts." (Rule 24) <sup>t</sup> |

## Rules & state

**The "Roles" list**

1. **Where it lives.** Settings › Users & Roles opens the page headed
   "Users & Roles"; its "Roles" tab holds the list of Fields. The page's
   other tabs are described in
   [Users management](U53-users-management.md) (Rule 1). A change typed
   on the "Site Access Options" tab and not saved stays while the manager
   switches to "Roles" and back, and is gone without a warning once the
   page is reloaded, or left and opened again from the side menu, as on
   every Settings page. The browser's Back button brings the page back
   with the unsaved change on it, and "Save" then does not store it ⚠
   [A16](#a16). <sup>a</sup> <sup>td17</sup>
2. **What is listed.** Every role of this journal, whatever its level,
   and nothing from other journals, in no fixed order ⚠ [A13](#a13). A
   new journal usually lists its roles in the order of [the roles
   table](#default-roles), but its rows can come in another order. A role
   made with "Create New Role" is usually listed at the end, but it can
   be listed first; how often depends on the installation, from rarely to
   every time, and nothing the manager does changes it. A role
   whose options are changed in its window and saved with "OK" can move
   to the end of the list; how often depends on the installation. It then
   moves in the same way in the lists of roles other screens offer
   ([Contributors & affiliations A43](U41-contributors-and-affiliations.md#a43),
   [Submission wizard A21](U21-submission-wizard.md#a21)). <sup>b</sup>
   <sup>td18</sup>
3. **Filters.**
   - 3a. "Search" at the top of the list shows two lists above the rows,
     and a second press hides them. "List roles assigned to" offers "All
     Workflow Stages" and each stage of the app; "With permission level
     set to" offers "All Permission Levels" and every level but "Reader".
     On a preprint server the level list also offers "Reviewer", which
     leaves the list empty ("No Items", "0 - 0 of 0 items")
     [OPS2](#ops2). Choosing an entry in either redraws the list at once, with no button: a stage keeps the
     roles whose box in that stage's column is ticked, a level the roles
     of that level. <sup>d</sup>
   - 3b. Once an entry is chosen, the two lists hide again behind
     "Search". The list stays filtered, and only its count line shows it
     ("1 - 8 of 8 items" for "Assistant" on a new journal), also after
     switching to another tab and back ⚠ [A9](#a9). A reload of the page
     clears the filter. With a stage chosen, a role whose ticked box in
     that stage's column is pressed leaves the list at once, and the count
     line goes down with it. <sup>d</sup> <sup>td7</sup>
   - 3c. A choice made while the list stands on its second or a later page
     (Rule 4) keeps that page, so the list can read "No Items" though
     roles match ⚠ [A17](#a17).
4. **Paging.** The list starts with as many rows as the journal's "Items
   per page" (Settings bullet 1), 25 on a new journal, so a new journal's
   roles fit on one page. "Items per page:" offers "10", "25", "50", "75"
   and "100", plus the journal's own "Items per page" when it is none of
   these (with the journal's set to 5: "5", "10", "25", "50", "75",
   "100"). It shows once the
   list holds more roles than the smallest of those numbers, so a new
   preprint server's five roles show no "Items per page:". Choosing "10"
   shows ten rows, with page links to the others; a reload of the page
   returns the list to the journal's "Items per page". Since the list
   keeps no fixed order, the second page need not hold the roles the first
   left out: a role can show on both pages and another on neither
   ([A13](#a13)). <sup>e</sup>
5. **Row actions.** Every row has a "Settings" arrow that opens a line
   under it with "Edit" and "Remove": the manager role's row, the first
   row of each page and the rows of a filtered list included. <sup>f</sup>
   <sup>td2</sup>

**Stages in the list**

6. **A box per stage.** A ticked box means the role works in that stage.
   Which stages a role works in decides, on the other features' screens,
   which stages its members open and which stages offer the role (Rule
   22). <sup>g</sup>
7. **Greyed boxes.** Every box of a row whose level is Journal Manager
   and of the "Reader" row is greyed out; on the reviewer rows only the
   review column (a press: "Internal Review" and "External Review") can
   be pressed. A preprint server has no review column, so a role given
   the "Reviewer" level there ([OPS2](#ops2)) has its one box greyed out
   and unticked. Every other box can be pressed, the "Subscription
   Manager" row's included. <sup>g</sup>
8. **Pressing a box saves at once.** A notice at the top right reads
   "{role} role assigned to {stage} stage." ("Copyeditor role assigned to
   Production stage.") for an unticked box, or "{role} role unassigned
   from {stage} stage." for a ticked one. The box shows its new state at
   once, with no reload of the page. Nothing else asks or confirms. A
   press on a box that another manager has ticked since the list was
   opened, or on the row of a role they have removed, fails with no
   notice ⚠ [A18](#a18). <sup>g</sup> <sup>td6</sup>
9. **A role's last stage.** In the list, the one ticked box of a role can
   be unticked like any other, leaving the role with no stage. In the
   role's window the same change answers "Your changes have been saved."
   and leaves the stage ticked, which the *Copyediting stage* spec records
   as its [A10](U32-copyediting-stage.md#a10). <sup>h</sup>
10. **A box pressed twice.** A second press on the same box, with no
    reload between, reverses the first, and each press shows its own
    notice (Rule 8). <sup>i</sup> <sup>td6</sup>
11. **The manager-level rows.** The boxes of a Journal Manager-level
    row cannot be pressed (Rule 7); only a save of the role's window
    changes its stages (Rule 16). The manager role's members open every
    stage, yet its row shows every box empty on a journal and a press and
    its one box ticked on a preprint server. On a journal and a press a
    stage chosen under "List roles assigned to" leaves it out, and no
    stage's "Assign" offers it
    ([Stage participants](U35-stage-participants.md)) ⚠ [A2](#a2). "OK" in
    that role's window ticks every box of its row (Rule 16), but it can
    also take the Settings pages from the role's members (Rule 18). The
    other manager-level rows ("Journal editor", "Production editor", a
    role created at that level) show their stages ticked. <sup>j</sup>
    <sup>td10</sup>

**The role window**

12. **"Create New Role".** It opens the window of Fields with "Permission
    level" on its first entry, the name boxes empty and every box
    unticked but "Permit submission metadata edit.", ticked and greyed
    out as the first level requires. "Show role title in contributor list"
    is unticked and greyed out until a level with an open stage box is
    chosen ([what the level leaves open](#level-boxes)). <sup>k</sup>
    <sup>td4</sup>
13. **The level decides the boxes.** Choosing another level redraws the
    boxes as [the table](#level-boxes) says, at once and before anything
    is saved. A box the new level greys out keeps the tick it had, but
    "OK" stores it unticked. "Permit submission metadata edit." keeps its
    state through every change of level except a change to "Journal
    Manager", which ticks it. A new role therefore reaches any other
    level with that box ticked, and is saved with it unless it is
    unticked. The manager-level roles and the Reader role a journal is
    created with show "Show role title in contributor list" ticked and
    greyed out, so any "OK" in their window leaves it unticked; no other
    screen changes, since only an Author-level role's title is printed
    (Rule 22). <sup>k</sup> <sup>td5</sup>
14. **"Edit".** A row's "Edit" opens the same window headed "Edit", filled
    with the role's name, abbreviation, stages and options, the
    "Permission level" greyed out: a role keeps its level for good.
    <sup>p</sup>
15. **Saving.**
    - 15a. "OK" with "Role Name" and "Abbreviation" filled closes the
      window; the list is redrawn with the new or changed row and a
      notice at the top right reads "Your changes have been saved.". An
      empty "Role Name" or "Abbreviation" in the journal's primary
      language keeps the window open with "This field is required." under
      the box. No stage needs to be ticked: a new role saved with none
      shows every box of its row unticked. Two roles may have the same
      name and abbreviation; nothing warns. <sup>l</sup>
    - 15b. A "Role Name" or "Abbreviation" of spaces only, in the
      journal's primary language, gets no "This field is required.". "OK"
      then keeps the window open with a notice at its top reading "Errors
      occurred processing this form" and, for each box of spaces, "You
      need to define a role name. (English)" or "You need to define a role
      abbreviature. (English)"; the brackets name the primary language,
      "(French)" where that is French. The window comes back broken ⚠
      [A10](#a10). The heading "Stage Assignment" stands with nothing under
      it, and every box under "Role Options" can be ticked, also those the
      role's level greys out. In a role's "Edit" window "Permission level"
      now reads "Journal Manager" ("Press Manager", "Manager") whatever the
      role's level. The manager corrects the box and presses "OK" again,
      and the browser leaves Settings for a bare page holding only a line of code
      text that starts `{"status":true`. From "Create New Role" the role
      is saved all the same: back on the "Roles" list (the browser's Back
      button, then a reload) its row shows every stage box unticked,
      whatever was ticked before the first "OK" (a Journal Manager-level
      role gets every stage, Rule 16). From "Edit" nothing is saved and
      no role is added. <sup>l</sup>
16. **Saving a manager-level role ticks every stage.** "OK" in the
    window of a role of the Journal Manager level stores every stage for
    it, whatever it worked in before, although the window offers no
    stage box to tick: after any save of the "Production editor" window
    (a changed name, a ticked option, or nothing changed), its row reads
    every stage ticked instead of Copyediting and Production alone ⚠
    [A3](#a3). From then on every stage's "Assign" offers the role, the
    manager role included once its own window is saved
    ([Stage participants](U35-stage-participants.md)). <sup>m</sup>
    <sup>td10</sup>
17. **Closing the window.** "Cancel" closes the window and discards what
    was typed, without asking, even after a change. The arrow at the
    window's top ("Close") after a change asks "The data on this form has
    changed. Do you wish to continue without saving?", and leaving the
    page with the window changed brings the browser's "Leave site?"
    question. The Escape key and a press on the shaded page beside the
    window ask what the arrow asks. A typed name counts as a change for
    them, and for leaving the page, only once the caret has left its box;
    until then they close the window, or leave, without a question. After
    the Escape key or the shaded page has closed it that way, the browser
    asks "Leave site?" when the manager later leaves the page ⚠
    [A20](#a20). <sup>n</sup> <sup>td11</sup>
18. **The Settings box of a manager's only Settings role.** In the window
    of a role that is the only role giving the signed-in manager the
    Settings pages (the only role they hold with "Permit changes to
    Settings" ticked), that box is ticked and greyed out: an Editor whose
    only manager-level role is "Journal editor" cannot untick it there,
    nor can a Journal Manager with no other such role in the window of
    "Journal manager" ("Press manager", "Preprint Server manager"). The
    box stays open for every other manager-level role, the manager role
    included, and for a manager who holds a second such role. Yet "OK" in
    that window stores the box unticked ⚠ [A11](#a11). <sup>o</sup>
    <sup>td9</sup>
19. **Metadata permission reaches existing assignments.** Changing
    "Permit submission metadata edit." on a role changes the permission of
    every assignment already made in that role, on every submission of the
    journal (the assignments are *Stage participants*'). A permission a
    manager had set by hand on one assignment is overwritten too, on
    published submissions as well. "OK" with this box unchanged, a new
    name included, changes no assignment. <sup>v</sup>

**Removing a role**

20. **The confirmation.** "Remove" opens a window headed "Confirm" reading
    "You are about to remove this role from this context. This operation
    will also delete related settings and all the users assignments to
    this role. Do you want to continue?", with "OK" and "Cancel". "Cancel"
    closes it and nothing changes ⚠ [A4](#a4). <sup>q</sup>
21. **What "OK" does.** The outcome is a notice at the top right, in this
    order of precedence: <sup>q</sup>
    - a role held by any user, now or in the past, one the journal was
      created with included: "Can't remove {role} role. Currently {n}
      user(s) is/are assigned to it.", where {n} counts every time the
      role was given to someone: a person whose role ended and who was
      given it again counts twice; the role stays ⚠ [A6](#a6);
      <sup>td12</sup>
    - a role the journal was created with (every role of [the roles
      table](#default-roles)): "The role {role} is a default one and
      can't be removed."; the role stays;
    - a role created with "Create New Role" that no user has held: "{role}
      role removed."; its row leaves the list at once, the count line goes
      down with it, and the role is gone from every screen that offered
      it. The only role of the list's last page leaves that page empty
      ([A17](#a17)). <sup>td8</sup>

    Contributors are not counted. An Author-level role the journal created
    that contributors hold, and no user does, is removed like any other,
    and those contributors are deleted with it, published items' included;
    neither the "Confirm" window nor the notice says so
    ([Contributors & affiliations](U41-contributors-and-affiliations.md),
    Rule 13). <sup>td12</sup>

**What the role settings change elsewhere**

22. **Each control's effect lives with its screen.** The list and the
    window store the settings below; the screen where each takes effect
    is its feature's: <sup>r</sup>

    | Control | Where it takes effect |
    |---------|-----------------------|
    | The stage boxes ("Stage Assignment" and the list's columns) | Which stages the role's members open ([stage gate](U24-workflow-screen-and-stage-access.md#stage-gate)); which stages offer the role in "Assign" and list its assignments ([Stage participants](U35-stage-participants.md)); which roles a section's "Editorial Assignments" offers ([Sections](U17-sections.md)); on a journal and a press, which roles "Submit As" offers ([Submission wizard](U21-submission-wizard.md), Rules 3 and 4a), and whether a submission can be started in the role (the last paragraphs of this rule); which files and library files the members see ([Submission files](U36-submission-files.md), [Submission & publisher libraries](U39-submission-and-publisher-libraries.md)) |
    | "Permission level" "Author" | The role is one of the choices of "Contributor's role" ([Contributors & affiliations](U41-contributors-and-affiliations.md), Rules 11 and 12) <sup>td13</sup> |
    | "Show role title in contributor list" | On an Author-level role alone: whether its name stands beside its contributors' names in the author lines and on a journal's article page ([Contributors & affiliations](U41-contributors-and-affiliations.md), Rules 7, 11, 14), in the RSS 2.0 feed ([Web feeds](U18-web-feeds.md)) and in a copyright holder made of the contributors ([Publication metadata](U40-publication-metadata.md), Rule 12) <sup>td13</sup> |
    | "Allow user self-registration" | Which roles a profile's Roles tab offers ([User profile](U03-user-profile.md)); on a journal's or press's own Register page, the Reviewer-level roles with the box ticked: a single one as "Yes, I would like to be contacted with requests to review submissions to this journal." ("…to this press."), two or more each as "Yes, request the {role} role." under "Would you be willing to review submissions to this journal?" ("…to this press?") (a preprint server: [OPS2](#ops2)), while an Author-level role is not offered ([Registration & account validation](U02-registration-and-account-validation.md)); whether a user with no "Submission" ticked on any role (a preprint server: no Manager- or Author-level role) may start a submission ([Submission wizard](U21-submission-wizard.md), Rules 3 and 3a) <sup>td15</sup> |
    | "This role is only allowed to recommend a review decision and will require an authorised editor to record a final decision." | Whether "Assign" starts with "Assignment privileges" ticked for the role ([Stage participants](U35-stage-participants.md)) |
    | "Permit submission metadata edit." | Whether "Assign" starts with "Permissions" ticked for the role, and every existing assignment's permission (Rule 19; [Stage participants](U35-stage-participants.md)) |
    | "Consider role in masthead list" | Whether the role and its members appear on "Editorial Masthead" and "Editorial History" ([Journal identity & about pages](U07-journal-identity-and-about-pages.md)), and in the "Editorial Masthead" order list ([Appearance & theming](U10-appearance-and-theming.md)), while the masthead is based on enrollments (Settings bullet 3) |
    | "Permit changes to Settings" | Whether the role's members open the Settings pages ([who opens Settings](U07-journal-identity-and-about-pages.md#settings-access)) |
    | "Role Name" | The name every screen gives the role: the "Users" list's "Roles" column ([Users management](U53-users-management.md)), the role list of "Invite to a role" ([User invitations](U06-user-invitations.md)), the masthead headings, the Register pages, and for an Author-level role the contributors who hold it (Side effects) |

    On a preprint server a role's stages do not decide who may start a
    submission. An Author-level role created there with no "Stage
    Assignment" ticked is offered under "Submit As", but "Begin
    Submission" with it chosen ends on the access-denied page and leaves
    an untitled draft behind. Once a second Author-level role exists there
    and "Author" has been saved again, a user with no Manager- or
    Author-level role who opens "Make a Submission" can be given the
    second role instead of "Author"
    ([Submission wizard A23](U21-submission-wizard.md#a23)).
    <sup>td14</sup>

    On a journal and a press "Submit As" leaves out an Author-level role
    without "Submission" ticked. While an Author-level role allows
    self-registration ([Submission wizard](U21-submission-wizard.md),
    Rule 3), a user whose only role, Reader aside, is such a role with no
    stage ticked still gets the form, without "Submit As", and "Begin
    Submission" ends the same way: the access-denied page, and an untitled
    draft left under My Submissions with "Complete submission".
    <sup>td14</sup>

**Site Access Options**

23. **Saving the tab.** "Save" stores the three fields of the tab together
    and shows "Saved" beside the button; the stored values are what the
    tab shows when it is opened again, and each takes effect from the next
    page a visitor opens. After the browser's Back button "Saved" can show
    though nothing was stored ([A16](#a16)). A preprint server does not
    keep "Users must be registered and log in to view open access
    content.": ticked and saved, it reads "Saved", and the tab opened again
    shows it unticked ⚠ [OPS1](#ops1). <sup>t</sup>
24. **What each option changes.** <sup>t</sup>
    - "Users must be registered and log in to view the journal site."
      ticked: a signed-out visitor who opens the journal's home page, an
      About page or an article's page is sent to the Login page; Login,
      Register and "Reset Password" stay open ([Journal identity & about pages](U07-journal-identity-and-about-pages.md),
      Rule 22; [Registration & account validation](U02-registration-and-account-validation.md),
      Rule 3).
    - "Users must be registered and log in to view open access content."
      ticked: on a journal, a signed-out visitor who opens a galley is sent
      to the Login page, while article pages stay open (*Subscriptions &
      open access control*); on a press, a signed-out visitor who opens a
      free publication format's file from the book page is sent to the
      Login page; on a preprint server nothing changes ([OPS1](#ops1)).
    - "The Journal Manager will register all user accounts…" chosen: the
      "Register" links leave the journal's header and its Login page
      ([Login & sessions](U01-login-and-sessions.md)), and the Register
      page, opened by its address, shows no form and reads "This journal
      is currently not accepting user registrations." ("This press is
      currently not accepting user registrations.", "This server is
      currently not accepting user registrations.") with a "Login" link
      ([Registration & account validation](U02-registration-and-account-validation.md),
      Rule 2). "Visitors can register a user account with the journal."
      brings the links and the form back.

## Side effects

- **A created role is offered at once** wherever the journal's roles are
  listed: the role list of "Invite to a role" ([User invitations](U06-user-invitations.md))
  and, for the stages ticked, the stage screens of Rule 22; an
  Author-level one also under "Contributor's role". A removed role leaves
  them, and an Author-level one takes its contributors with it (Rule 21).
  <sup>u</sup> <sup>td13</sup>
- **A renamed role** carries its new name on every screen that names it,
  the "Users" list's "Roles" column included. On the "Users" tab of the
  same page the new name shows once the page is reloaded or the list is
  searched ⚠ [A14](#a14). <sup>u</sup>
- **A stage change applies to the role's existing members** at once, on
  every submission, from the next time they open a stage; nothing is sent
  to them. A member assigned to a submission in a role left with no stage
  still has it on their dashboard, but it opens as an empty window under
  an "Error" dialog, and "Participants" does not list them on a stage the
  role is off ([Copyediting stage](U32-copyediting-stage.md), Settings
  bullet 1). <sup>g</sup> <sup>td16</sup>
- **"Permit submission metadata edit."** rewrites every existing
  assignment in the role (Rule 19). <sup>v</sup>
- **No email, notification or log line** a user can read follows any
  control of the two tabs; the notices of Rules 8, 15 and 21 and "Saved"
  are the only answer. <sup>u</sup>

## Settings that modify behavior

1. **"Items per page"** (Settings › Website › "Setup" › "Lists"; 25). The
   number of rows the "Roles" list starts with before it pages (Rule 4).
   *Appearance & theming* owns the field. <sup>e</sup>
2. **"Forms"** (Settings › Website › "Setup" › "Languages"; the primary
   language alone). Each language ticked there gives "Role Name" and
   "Abbreviation" a box in that language; only the primary language's
   boxes are required (Rule 15). Another language's box accepts spaces
   alone ⚠ [A19](#a19). *Languages & locales* owns the column.
   <sup>l</sup>
3. **"Present a masthead based on user enrollments"** (Settings › Website ›
   "Appearance" › "Editorial Masthead"; ticked on a new journal). Unticked:
   the role window has no "Consider role in masthead list"; "OK" in an
   existing role's window keeps the choice the role had, and a role
   created meanwhile has the box unticked once it shows again. [Journal
   identity & about pages](U07-journal-identity-and-about-pages.md) says
   what the masthead shows then. <sup>td19</sup>

## Cross-feature interactions

- **[Users management](U53-users-management.md)**: the Users & Roles page
  and its "Users" tab; the "Roles" column that names each member's roles.
- **[Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)**:
  who opens the Settings pages; what "Permit changes to Settings",
  "Consider role in masthead list" and "Users must be registered and log
  in to view the journal site." change on the Settings and About pages.
- **[Registration & account validation](U02-registration-and-account-validation.md)**,
  **[User profile](U03-user-profile.md)**, **[Submission wizard](U21-submission-wizard.md)**:
  what "User Registration" and "Allow user self-registration" change; in
  the wizard, also what a role's stages change.
- **[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#stage-gate)**,
  **[Stage participants](U35-stage-participants.md)**,
  **[Sections](U17-sections.md)**,
  **[Submission files](U36-submission-files.md)**,
  **[Submission & publisher libraries](U39-submission-and-publisher-libraries.md)**:
  what a role's stages and its recommend-only and metadata options change
  (Rule 22).
- **[Contributors & affiliations](U41-contributors-and-affiliations.md)**,
  **[Web feeds](U18-web-feeds.md)**,
  **[Publication metadata](U40-publication-metadata.md)**: the Author-level
  roles contributors hold, what "Show role title in contributor list"
  prints, and the contributors a removed role takes with it (Rules 21,
  22).
- **[Copyediting stage](U32-copyediting-stage.md#a10)**: the finding on a
  role's last stage in the window (Rule 9).
- **[User invitations](U06-user-invitations.md)**: the roles offered in
  "Invite to a role" and the per-member masthead choice.
- **[Appearance & theming](U10-appearance-and-theming.md)**: the
  "Editorial Masthead" order list of the masthead roles, and "Items per
  page".
- **[Article landing page & reading](U13-article-landing-page-and-reading.md)**,
  **[Custom pages & blocks](U09-custom-pages-and-blocks.md)**,
  **[JATS & body text](U48-jats-and-body-text.md)**,
  **[Issues](U50-issues.md)**, **[Subscriptions & open access control](U51-subscriptions.md)**,
  and [Monograph landing page](U69-monograph-landing-page.md): what the two sign-in boxes
  of "Site Access Options" change on the reader's pages.
- **[ORCID integration](U04-orcid-integration.md)** and
  **[Notify users (bulk email)](U55-notify-users.md)**: the page's "ORCID" tab and, while the Site
  Administrator allows the journal bulk email (Administration › Site
  Settings › "Bulk Emails"), its "Notify" tab.

## Canonical scenarios

Every scenario runs on a scratch journal of its own with throwaway
accounts, signed in as a throwaway Journal Manager unless it names
another role, with any other account or a signed-out visitor in a second
browser; the accounts, the passwords and the tooling recipe are in the
footnote. <sup>s</sup>

1. **The "Roles" list of a new journal**

   Given: Journal Manager, on a scratch journal with the roles it was
   created with.

   - **The list**: open Settings › Users & Roles: the page is headed
     "Users & Roles". Open its "Roles" tab: a list headed "Current Roles"
     with "Search" and "Create New Role" at its top right, and the columns
     "Role Name", "Permission level", "Submission", "Review",
     "Copyediting" and "Production" (a press: "Submission", "Internal
     Review", "External Review", "Copyediting", "Production"; a preprint
     server: "Production" alone) (Rule 1; Fields, the "Roles" tab).
   - **The rows**: the rows are the roles of [the roles
     table](#default-roles), each with its permission level and, but for
     the manager role's row [A2](#a2), its stages ticked as the table
     gives them; a press lists its nineteen roles and a preprint server its
     five, as the paragraph under the table gives them. The rows may come
     in any order [A13](#a13). Under the rows the line
     reads "1 - 18 of 18 items" (a press "1 - 19 of 19 items", a preprint
     server "1 - 5 of 5 items") (Rules 2, 4).
   - **The first row's actions**: press the "Settings" arrow at the start
     of the first row, whichever role stands there: a line under the row
     offers "Edit" and "Remove" (Rule 5).
   - **Greyed boxes**: every box of the "Journal manager", "Journal
     editor", "Production editor" and "Reader" rows is greyed out (a
     press: "Press manager", "Press editor", "Production editor" and
     "Reader"; a preprint server: "Preprint Server manager" and "Reader").
     On the "Reviewer" row only the "Review" box is open (a press: on
     "Internal Reviewer" and "External Reviewer" only the "Internal
     Review" and "External Review" boxes). Every other box is open, all
     four of the "Subscription Manager" row's included {OJS} (Rule 7).
   - **A level filter**: press "Search": the lists "List roles assigned
     to" and "With permission level set to" show above the rows. Choose
     "Author" under "With permission level set to": at once, with no
     button, the list holds only "Author" and "Translator" and its line
     reads "1 - 2 of 2 items" (a press: "Author", "Volume editor",
     "Chapter Author" and "Translator", "1 - 4 of 4 items"; a preprint
     server: "Author" alone, "1 - 1 of 1 items") ⚠ [A9](#a9). The arrow of
     the first of these rows offers "Edit" and "Remove" too (Rules 3a, 3b,
     5).
   - **The filter cleared**: reload the page and open the "Roles" tab: all
     the roles are listed again, "1 - 18 of 18 items" (a press "1 - 19 of
     19 items", a preprint server "1 - 5 of 5 items") (Rule 3b).
   - **Ten per page** {OJS OMP}: beside the line, "Items per page:" offers
     "10", "25", "50", "75" and "100". Choose "10": the list shows ten
     rows, "1 - 10 of 18 items" (a press "1 - 10 of 19 items"), with page
     links. Press the link to the second page: it shows eight rows, "11 -
     18 of 18 items" (a press nine rows, "11 - 19 of 19 items"); which
     roles each page holds is not fixed [A13](#a13). The arrow of this
     page's first row offers "Edit" and "Remove" too. Reload the page: the
     list is back to every row on one page, "1 - 18 of 18 items" (a press
     "1 - 19 of 19 items") (Rules 4, 5).
   - **No "Items per page:"** {OPS}: a preprint server's five roles show
     no "Items per page:" beside the line (Rule 4).
   - **Control**: press the greyed "Production" box of the "Reader" row:
     it does not tick, and after a reload it is still unticked (Rule 7).
     <sup>s</sup>

2. **Give a role a stage, then take it away**

   Given: Journal Manager, on a scratch journal with the roles it was
   created with, "Editorial Board Member" working in no stage, and the
   submission "Tidal Patterns" in Production.

   - **The box ticked**: on Settings › Users & Roles › "Roles" press the
     "Production" box of the "Editorial Board Member" row: a notice at the
     top right reads "Editorial Board Member role assigned to Production
     stage.", the box is ticked with no reload of the page, and nothing
     asks or confirms (Rule 8).
   - **The same box pressed twice more**: with no reload, press it again:
     the notice reads "Editorial Board Member role unassigned from
     Production stage." and the box is unticked. Press it once more: the
     notice reads "Editorial Board Member role assigned to Production
     stage." and the box is ticked (Rules 8, 10).
   - **"Assign" on the stage**: open the "Production" stage of "Tidal
     Patterns" and press "Assign" on its "Participants" panel: the role
     list under "Locate a User" offers "Editorial Board Member" (Rules 6,
     22; [Stage participants](U35-stage-participants.md), Rule 3). Press
     "Cancel".
   - **The stage filter**: on the "Roles" tab again, press "Search" and
     choose "Production" under "List roles assigned to": "Editorial Board
     Member" is among the rows, its "Production" box ticked ⚠ [A9](#a9)
     (Rule 3a).
   - **The box unticked, the role's last stage**: in this filtered list
     press the ticked "Production" box of "Editorial Board Member": the
     notice reads "Editorial Board Member role unassigned from Production
     stage.", the row leaves the list at once, and the line under the rows
     counts one role fewer (Rules 3b, 8, 9).
   - **After a reload**: reload the page and open the "Roles" tab: every
     box of the "Editorial Board Member" row is unticked, the role working
     in no stage (Rules 8, 9).
   - **The stage filter again**: press "Search" and choose "Production"
     under "List roles assigned to": "Editorial Board Member" is not among
     the rows (Rule 3a).
   - **Control**: on the "Production" stage of "Tidal Patterns", "Assign"
     still offers "Layout Editor" ("Moderator" on a preprint server), which
     works in Production, and no longer "Editorial Board Member" (Rules 6,
     22; [the roles table](#default-roles)). <sup>s</sup>

3. **Create a role**

   Given: Journal Manager, on a scratch journal with the roles it was
   created with.

   - **The window as it opens**: on Settings › Users & Roles › "Roles"
     press "Create New Role": a window opens under the heading "Role
     details", with "Permission level" on "Journal Manager" ("Press
     Manager" on a press, "Manager" on a preprint server), "Role Name" and
     "Abbreviation" empty, and under "Role Options" every box unticked but
     "Permit submission metadata edit.", which is ticked and greyed out.
     "Show role title in contributor list" and "Allow user
     self-registration" are greyed out, "This role is only allowed to
     recommend a review decision and will require an authorised editor to
     record a final decision." and "Permit changes to Settings" are open.
     Once the window has come to rest it shows no "Stage Assignment".
     Under the fields: "Required fields are marked with an asterisk: *",
     then "Cancel" and "OK" (Rule 12; Fields, the role window; [what the
     level leaves open](#level-boxes)).
   - **"Section Editor"**: choose it in "Permission level" ("Series
     Editor" on a press, "Moderator" on a preprint server): at once, with
     nothing saved, "Stage Assignment" shows one open box per stage, named
     as the list's columns; "Show role title in contributor list" (below,
     the title box) is open; "Allow user self-registration" and "Permit
     changes to Settings" are greyed out; the recommend-only box is open;
     "Permit submission metadata edit." is open and still ticked (Rule 13;
     [what the level leaves open](#level-boxes)).
   - **"Assistant"**: choose it: every stage box and the title box open;
     the self-registration, recommend-only and Settings boxes greyed out;
     the metadata box open (Rule 13).
   - **"Author"**: choose it: every stage box and the title box open;
     "Allow user self-registration" open; the recommend-only and Settings
     boxes greyed out; the metadata box open (Rule 13).
   - **"Reader"**: choose it: "Stage Assignment" is hidden and the title
     box greyed out; "Allow user self-registration" open; the
     recommend-only and Settings boxes greyed out; the metadata box open
     (Rule 13).
   - **"Reviewer"** {OJS OMP}: choose it: under "Stage Assignment" only
     the "Review" box is open ("Internal Review" and "External Review" on
     a press); the title box and "Allow user self-registration" open; the
     recommend-only and Settings boxes greyed out; the metadata box open
     (Rule 13).
   - **"Subscription Manager"** {OJS}: choose it: every stage box and the
     title box open; the self-registration, recommend-only and Settings
     boxes greyed out; the metadata box open (Rule 13).
   - **"Consider role in masthead list"**: it was open at every level
     chosen (Fields, the role window).
   - **A tick the level greys out**: choose "Author", tick "Allow user
     self-registration", then choose "Assistant": the box is greyed out
     and keeps its tick (Rule 13).
   - **The name refused**: type DE in "Abbreviation", leave "Role Name"
     empty and press "OK": the window stays open with "This field is
     required." under "Role Name" (Rule 15a).
   - **The abbreviation refused**: type Data editor in "Role Name", empty
     "Abbreviation" and press "OK": "This field is required." under
     "Abbreviation" (Rule 15a).
   - **Saved**: type DE in "Abbreviation", tick "Copyediting" under "Stage
     Assignment" ("Production" on a preprint server) and press "OK": the
     window closes, a notice at the top right reads "Your changes have
     been saved.", and the list holds a "Data editor" row reading
     "Assistant" with only its "Copyediting" box ticked ("Production" on a
     preprint server) (Rule 15a).
   - **"Invite to a role"**: open the "Users" tab, press "Invite to a
     role" and walk to "Enter details" with an address no account uses,
     as [User invitations](U06-user-invitations.md) scenario 1 does: a
     role row's list offers "Data editor" (Side effects).
   - **Its "Edit"**: back on the "Roles" tab, press the "Settings" arrow
     at the start of the "Data editor" row, then "Edit": the window headed
     "Edit" holds "Data editor", DE and "Copyediting" ticked ("Production"
     on a preprint server); "Permit submission metadata edit." is ticked
     and "Allow user self-registration" unticked, "OK" having stored the
     greyed box unticked; "Permission level" reads "Assistant" and is
     greyed out, so it cannot change (Rules 13, 14). Press "Cancel": the
     window closes (Rule 17).
   - **The same name again, with no stage**: press "Create New Role",
     choose "Author" in "Permission level", type Data editor in "Role
     Name" and DE in "Abbreviation", leave every stage box unticked and
     press "OK": the window closes with "Your changes have been saved.",
     and nothing warns of the name. The list holds two "Data editor" rows:
     the one reading "Assistant" as before, and one reading "Author" with
     every box unticked (Rule 15a).
   - **Control**: press "Create New Role" again: the window opens on
     "Journal Manager" with "Role Name" and "Abbreviation" empty, keeping
     nothing of "Data editor" (Rule 12). Press "Cancel". <sup>s</sup>

4. **Rename a role**

   Given: Journal Manager, on a scratch journal with Quinn Ashdown, who
   holds the "Editorial Board Member" role.

   - **Its "Edit"**: on Settings › Users & Roles › "Roles" press the
     "Settings" arrow of the "Editorial Board Member" row, then "Edit":
     the window headed "Edit" holds "Editorial Board Member" in "Role
     Name", no stage ticked and "Consider role in masthead list" ticked,
     with "Permission level" reading "Assistant" and greyed out (Rule 14;
     [the roles table](#default-roles)).
   - **Renamed**: replace "Role Name" with Advisory Board and press "OK":
     the window closes, the notice "Your changes have been saved." shows,
     and the list holds an "Advisory Board" row and no "Editorial Board
     Member" row (Rule 15a).
   - **The "Users" list after a search**: with no reload, open the
     "Users" tab, type Ashdown in the search box over the list and wait a
     moment: Quinn Ashdown's row reads "Advisory Board" under "Roles".
     Before the search the row can still show the old name ⚠ [A14](#a14)
     (Side effects).
   - **The "Users" list after a reload**: reload the page and open the
     "Users" tab: Quinn Ashdown's row reads "Advisory Board" under "Roles"
     (Side effects; Rule 22).
   - **A masthead not based on enrollments**: open Settings › Website ›
     "Appearance" › "Editorial Masthead", untick "Present a masthead based
     on user enrollments" and press "Save": "Saved" shows. On Settings ›
     Users & Roles › "Roles" open the "Advisory Board" row's "Edit": the
     window has no "Consider role in masthead list". Press "OK": "Your
     changes have been saved." (Settings bullet 3; Rule 15a).
   - **The masthead based on enrollments again**: tick "Present a masthead
     based on user enrollments" on the same Settings › Website tab and
     press "Save": "Saved". The "Advisory Board" row's "Edit" shows
     "Consider role in masthead list" again, still ticked. Press "Cancel"
     (Settings bullet 3).
   - **Control**: on the "Users" tab press "Invite to a role" and walk to
     "Enter details" as in scenario 3: a role row's list offers "Advisory
     Board" and no "Editorial Board Member" (Rule 22). <sup>s</sup>

5. **The Settings box of a manager's only Settings role**

   Given: Journal Manager, on a scratch journal with a role "Managing
   editor" made with "Create New Role" at the "Journal Manager" level and
   its "Role Options" left as the window opens, whose only member is Kai
   Moreno, and, on a journal or a press, Lena Ortiz, whose only role is
   "Journal editor" ("Press editor").

   - **"Managing editor" for the Journal Manager**: on Settings › Users &
     Roles › "Roles" press the "Settings" arrow of the "Managing editor"
     row, then "Edit": the window headed "Edit" reads "Journal Manager"
     ("Press Manager", "Manager") in "Permission level", greyed out, and
     "Permit changes to Settings" is unticked and open, the role not
     being the Journal Manager's own. Once the window has come to rest it
     shows no "Stage Assignment" ([what the level leaves
     open](#level-boxes)). Tick "Permit changes to Settings" and press
     "OK": the notice "Your changes have been saved." shows (Rules 12, 14,
     15a, 18).
   - **Kai, in the second browser**: Kai signs in and opens Settings ›
     Users & Roles: the page opens (Actors paragraph). On its "Roles" tab
     Kai opens "Managing editor"'s "Edit": "Permit changes to Settings" is
     ticked and greyed out (Rule 18). Kai presses "Cancel", since "OK"
     there would store the box unticked ⚠ [A11](#a11).
   - **Lena, the Editor** {OJS OMP}: Lena signs in and opens Settings ›
     Users & Roles › "Roles". In "Journal editor"'s ("Press editor"'s)
     "Edit", "Permit changes to Settings" is ticked and greyed out; she
     presses "Cancel". In "Production editor"'s "Edit" the box is ticked
     and open, that role not being hers; she presses "Cancel" (Rule 18;
     [the roles table](#default-roles)).
   - **Control**: the Journal Manager opens "Managing editor"'s "Edit"
     again: "Permit changes to Settings" is ticked and open (Rule 18).
     Press "Cancel". <sup>s</sup>

6. **Remove a role**

   Given: Journal Manager, on a scratch journal with three roles made with
   "Create New Role" at the "Assistant" level: "Spare desk", which nobody
   has held; "Data curator", which Quinn Ashdown holds; and "Archive
   desk", whose only member, Nova Reyes, no longer holds it.

   - **The confirmation**: on Settings › Users & Roles › "Roles" press the
     "Settings" arrow of the "Spare desk" row, then "Remove": a window
     headed "Confirm" reads "You are about to remove this role from this
     context. This operation will also delete related settings and all the
     users assignments to this role. Do you want to continue?", with "OK"
     and "Cancel" ⚠ [A4](#a4) (Rule 20).
   - **Removed**: press "OK": a notice at the top right reads "Spare desk
     role removed.". With no reload, the "Spare desk" row leaves the list
     and the line under the rows goes from "1 - 21 of 21 items" to "1 - 20
     of 20 items" (a press from "1 - 22 of 22 items" to "1 - 21 of 21
     items", a preprint server from "1 - 8 of 8 items" to "1 - 7 of 7
     items") (Rules 4, 21).
   - **"Invite to a role"**: open the "Users" tab, press "Invite to a
     role" and walk to "Enter details" with an address no account uses, as
     [User invitations](U06-user-invitations.md) scenario 1 does: a role
     row's list offers "Data curator" and no "Spare desk" (Side effects).
   - **A role someone holds**: on the "Roles" tab, "Remove" on the "Data
     curator" row, then "OK": the notice reads "Can't remove Data curator
     role. Currently 1 user(s) is/are assigned to it." (Rule 21).
   - **A role whose member has left it**: "Remove" on "Archive desk", then
     "OK": the notice reads "Can't remove Archive desk role. Currently 1
     user(s) is/are assigned to it.", counting Nova ⚠ [A6](#a6) (Rule 21).
   - **A role the journal was created with**: "Remove" on "Editorial Board
     Member", which nobody holds, then "OK": the notice reads "The role
     Editorial Board Member is a default one and can't be removed." (Rule
     21).
   - **Control**: reload the page and open the "Roles" tab: "Data
     curator", "Archive desk" and "Editorial Board Member" are still
     listed, and "Spare desk" is not (Rule 21). <sup>s</sup>

7. **Require sign-in, then close registration**

   Given: Journal Manager, on a scratch journal, and a signed-out visitor
   on the journal's home page.

   - **The tab**: open Settings › Users & Roles, its "Site Access Options"
     tab: under "Site Access", "Users must be registered and log in to
     view the journal site." ("…the press site.", "…the server site.") is
     unticked; under "View Article Content" ("View Monograph Content",
     "View Preprint Content"), "Users must be registered and log in to
     view open access content." is unticked; under "User Registration",
     "Visitors can register a user account with the journal." ("…with the
     press.", "…with the server.") is chosen; "Save" is at the foot
     (Fields, the "Site Access Options" tab).
   - **Sign-in required**: tick "Users must be registered and log in to
     view the journal site." and press "Save": "Saved" shows beside the
     button (Rule 23).
   - **The visitor**: reloads the home page: the Login page shows. On it,
     "Register" opens the Register page with its form; the visitor notes
     its address (Rule 24).
   - **Registration closed**: untick "Users must be registered and log in
     to view the journal site.", choose "The Journal Manager
     will register all user accounts. Editors or Section Editors may
     register user accounts for reviewers." ("The Press Manager will
     register all user accounts. Editors or Section Editors may register
     user accounts for reviewers.", "The Server Manager will register all
     user accounts.") and press "Save": "Saved" (Rule 23).
   - **The visitor**: reloads the home page: it opens, its header with no
     "Register" link; the Login page, opened from the header, has none
     either. The Register page,
     opened at the noted address, shows no form and reads "This journal is
     currently not accepting user registrations." ("This press is
     currently not accepting user registrations.", "This server is
     currently not accepting user registrations.") with a "Login" link
     (Rule 24).
   - **Registration reopened**: the Journal Manager chooses "Visitors can
     register a user account with the journal." and presses "Save". The
     visitor reloads the home page: the header's "Register" link is back,
     and it opens the Register page with its form (Rule 24).
   - **Control**: the Journal Manager reloads the page and opens "Site
     Access Options": both boxes are unticked and "Visitors can register a
     user account with the journal." is chosen, the values saved last
     (Rule 23). <sup>s</sup>

App-specific:

8. **{OMP} Sign-in for a press's open access files**

   Given: Press Manager, on a scratch press with the published monograph
   "Tidal Patterns", whose publication format "PDF" carries a free file,
   and a signed-out visitor on its book page.

   - **The box ticked**: open Settings › Users & Roles, its "Site Access
     Options" tab, tick "Users must be registered and log in to view open
     access content." under "View Monograph Content" and press "Save":
     "Saved" shows beside the button (Rule 23).
   - **The visitor**: reloads the book page and presses "PDF": the Login
     page shows (Rule 24).
   - **Control**: the book page itself opened for the visitor with the
     box ticked; only the format's file asks for a sign-in (Rule 24).
     <sup>s</sup>

Common to every application:

9. **"Permit submission metadata edit." and the assignments already made**

   Given: Journal Manager, on a scratch journal with Quinn Ashdown, a
   Section Editor ("Series editor" on a press, "Moderator" on a preprint
   server) assigned to two submissions: the published "Tidal Patterns",
   with "Permissions" ticked on the assignment, and the unpublished
   "Harbour Notes", with "Permissions" unticked by hand.

   - **The two assignments**: open the "Production" stage of "Tidal
     Patterns", press the "…" button of Quinn Ashdown's row on the
     "Participants" panel and choose "Edit": in "Edit Assignment"
     "Permissions" is ticked. Press "Cancel". Do the same on the
     "Submission" stage ("Production" on a preprint server) of "Harbour
     Notes": "Permissions" is unticked ([Stage
     participants](U35-stage-participants.md), Rule 8).
   - **The role's window saved unchanged**: on Settings › Users & Roles ›
     "Roles" open the "Section editor" row's "Edit": "Permit submission
     metadata edit." is ticked. Change nothing and press "OK": "Your
     changes have been saved.". Read both assignments again: "Tidal
     Patterns" still has "Permissions" ticked and "Harbour Notes" still
     has it unticked (Rules 15a, 19).
   - **Quinn, on the published submission**: in the second browser Quinn
     signs in, opens "Title & Abstract" of "Tidal Patterns", types The in
     "Prefix" and presses "Save": "Saved" shows, and after a reload
     "Prefix" reads "The", the assignment still carrying the permission
     (Rule 19; [Publication metadata](U40-publication-metadata.md), Rules
     2, 8).
   - **The box unticked on the role**: the Journal Manager opens the
     role's "Edit" again, unticks "Permit submission metadata edit." and
     presses "OK": "Your changes have been saved.". "Permissions" is now
     unticked on "Tidal Patterns" too, published as it is (Rule 19).
   - **The box ticked again**: the Journal Manager ticks it in the role's
     "Edit" and presses "OK". "Permissions" is ticked on both assignments,
     the one unticked by hand on "Harbour Notes" included (Rule 19).
   - **Control**: the "OK" with the role's box unchanged had left the two
     assignments as they were, one ticked and one unticked, read in the
     same window (Rule 19). <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - an Author-level role with no stage ticked: offered under "Submit As"
    on a preprint server and left out of it on a journal and a press, and
    "Begin Submission" in it ending on the access-denied page with an
    untitled draft left (Rule 22)
- **Nothing new to test**:
  - "Cancel" in the role window after a change, and the questions asked by
    the arrow at its top ("Close"), the Escape key, a press beside the
    window and leaving the page (Rule 17)
  - "Cancel" in the "Confirm" window of "Remove" (Rule 20)
  - a second language ticked under "Forms", giving "Role Name" and
    "Abbreviation" a box per language (Settings bullet 2)
  - the Editor, the Production Editor and a Site Administrator holding a
    manager role, on both tabs, offered what the Journal Manager of
    scenarios 1 to 7 is (Actors paragraph)
  - an "Items per page" other than 25, which changes only the number of
    rows the "Roles" list starts with, as scenario 1's "10" does
    (Settings bullet 1; Rule 4)
- **Register carries it**:
  - A2 (the manager role's row with no stage ticked, left out by the
    stage filter, and whom "Assign" lists in its place; Rule 11;
    scenarios 1 and 2 pass it)
  - A3 (a manager-level role's window saved, every stage ticked; Rule 16;
    scenario 5 passes it)
  - A8 (the stage boxes to a screen reader; Fields, the "Roles" tab)
  - A6 (the refusal's {n} counting a person twice who was given the role
    again after it had ended; Rule 21; scenario 6 passes it)
  - A9 (the filters hidden again after a choice, the count line the only
    sign; Rule 3b; scenarios 1 and 2 pass it)
  - A7 (the abbreviation in the file of "Export Users" alone; Fields, the
    role window)
  - A10 (a "Role Name" or "Abbreviation" of spaces, the window drawn
    again without its stage boxes and not closed by "Cancel", and the
    second "OK" leaving Settings; Rule 15b)
  - A11 ("OK" in the window of a manager's only Settings role storing the
    box unticked, a Site Administrator's own included, and who can tick it
    again; Rule 18; scenario 5 passes it)
  - A13 (a saved role moving to the end of the list, a new journal's rows
    out of the table's order, a role just made listed first, and a second
    page repeating or skipping a role; Rules 2, 4; scenario 1 passes it)
  - A14 (the "Users" tab opened without a reload after a rename; Side
    effects; scenario 4 passes it)
  - A16 (unsaved "Site Access Options" shown again by the browser's Back
    button and not stored by "Save"; Rules 1, 23)
  - A17 (a filter chosen on the list's second page, and the last page's
    only role removed or filtered away; Rules 3c, 21)
  - A18 (a stage box, "Edit" and "Remove" on a role another manager has
    changed or removed; Rule 8)
  - A19 (a second language's "Role Name" of spaces; Settings bullet 2)
  - A20 ("Leave site?" asked with no window open; Rule 17)
  - OPS3 (the French level name; Fields, the "Roles" tab)
  - OPS1 (the open access sign-in box not kept on a preprint server;
    Rule 23)
  - OPS2 (the "Reviewer" level on a preprint server: in the window and
    the filter, its greyed box, its Register page box; Rules 3a, 7, 22)
- **No seed**:
  - a Site Administrator whose only role in the journal is Reader,
    reaching the page by its address under the "Error" dialog (Actors
    paragraph; ending the administrator's manager role is a screen
    action no key makes)
  - a Site Administrator whose roles on a press or a preprint server are
    all below the manager level, let in at the shorter address, both tabs
    working (Actors paragraph; the same screen action)
- **Owned by another feature**:
  - the Section Editor and every other role refused Users & Roles
    (Actors paragraph; *[Journal identity & about
    pages](U07-journal-identity-and-about-pages.md)*, scenario 2)
  - a Site Administrator whose roles on a press or a preprint server are
    all below the manager level, refused from the side menu (Actors
    paragraph; *[Journal identity & about
    pages](U07-journal-identity-and-about-pages.md#a1)*, its A1)
  - an unsaved "Site Access Options" change kept while switching tabs and
    lost on leaving the page (Rule 1; *Journal identity & about pages*, its
    Rule 5)
  - a member's stage opened and closed by the role's stage box (Rule 22;
    Side effects; *[Workflow screen & stage
    access](U24-workflow-screen-and-stage-access.md)*, scenarios 3 and 21)
  - a created Author-level role offered under "Contributor's role", and
    "Show role title in contributor list" ticked on it (Rule 22; Side
    effects; *[Contributors &
    affiliations](U41-contributors-and-affiliations.md)*, scenario 5)
  - the contributors deleted with a removed Author-level role (Rule 21;
    *Contributors & affiliations*, its Rule 13)
  - a role's last stage unticked in its window (Rule 9; *[Copyediting
    stage](U32-copyediting-stage.md#a10)*, its A10)
  - "Allow user self-registration" changed on a role, read on a
    profile's Roles tab and the Register pages (Rule 22; *[User
    profile](U03-user-profile.md)*, its Rule 8a; *[Registration & account
    validation](U02-registration-and-account-validation.md)*, its Rule 7)
  - the recommend-only box ticked and "Permit submission metadata edit."
    unticked on "Section editor", read in "Assign" and on the existing
    assignments (Rules 19, 22; *[Stage
    participants](U35-stage-participants.md)*, scenario 7)
  - "Consider role in masthead list" changed (Rule 22; *Journal identity
    & about pages*, scenario 8)
  - "Permit changes to Settings" unticked on "Journal editor" (Rule 22;
    *Journal identity & about pages*, scenario 11)
  - "Users must be registered and log in to view open access content."
    ticked on a journal (Rule 24; *[Subscriptions & open access
    control](U51-subscriptions.md)*, scenario 15)
  - the dashboard of an account holding a role made at the "Reviewer"
    level on a preprint server (OPS2; *[Reviewer's
    review](U28-reviewers-review.md)*, scenario 17)
  - the second Author-level role a preprint server can give a user who
    starts a submission (Rule 22; *[Submission
    wizard](U21-submission-wizard.md#a23)*, its A23)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-26 and 2026-12-31),
unreviewed unless an entry notes otherwise; the team settles them on spec
review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A2](#a2) | The Roles list shows "Journal manager" in no stage, and "Assign" never offers it | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A3](#a3) | Saving the "Production editor" role, even unchanged, opens Submission and Review to its assigned members | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A4](#a4) | Removing a role warns that its members' assignments will be deleted, but a held role is never removed | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A8](#a8) | In the Roles list, a screen reader cannot tell which role and stage each stage tick box sets | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A9](#a9) | On the Roles list, the two filter lists fold away after a choice, so a filtered list looks complete | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A10](#a10) | A role name of spaces breaks the role window, and the second "OK" leaves Settings for a page of code | 🐞 | medium · crash: script | issues (claude), 2026-10-02 — re-verified |
| [A11](#a11) | "OK" in a manager's own role window takes the Settings pages away from every holder of the role | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A13](#a13) | Roles list: a saved role can jump to the end, and its pages can repeat one role and skip another | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A14](#a14) | Users & Roles: after a role is renamed, the "Users" tab shows its old name until a reload | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A16](#a16) | "Site Access Options": after the browser's Back button, "Save" says "Saved" but keeps the old choices | 🐞 | low | — |
| [A17](#a17) | On the second page of the Roles list, a filter choice shows "No Items" though roles match | 🐞 | low | — |
| [A18](#a18) | A stage box, "Edit" and "Remove" fail on a role another manager has changed or removed, and only "Edit" says so | 🐞 | low · crash: server | — |
| [A19](#a19) | A French role name of spaces is saved, and the role has no name on the French Roles list | 🐞 | low | — |
| [A20](#a20) | After Escape closes a role's window, the browser asks "Leave site?" with no window open | 🐞 | low | — |
| [OPS1](#ops1) | A preprint server's "View Preprint Content" sign-in box says "Saved" but keeps nothing, so files stay open | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [OPS3](#ops3) | A preprint server in French names its Moderator permission level "Éditeur-trice de série" (Series Editor) | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A6](#a6) | A role anyone has ever held can never be removed | ❓ | minor | — |
| [A7](#a7) | "Abbreviation" is required, and no screen but the role's own window shows it | ❓ | minor | — |
| [OPS2](#ops2) | A preprint server offers the "Reviewer" level for a new role | ❓ | minor | — |

### All apps

<a id="a2"></a>
**A2 — The Roles list shows "Journal manager" in no stage, and "Assign" never offers it** · 🐞 · low.
On Settings › Users & Roles › "Roles", the "Journal manager" row
("Press manager" on a press) has every stage box empty. The "Journal
editor" row, at the same permission level, has every stage ticked. Yet
the journal's managers open every stage of every submission.

Choosing a stage under "List roles assigned to" leaves the manager role
out, and a submission's "Assign" never offers it. Nobody loses access,
but a manager can be assigned only through another role they hold:
"Assign" with "Journal editor" ("Press editor") chosen lists the holders
of that role, and a person who is only a Journal Manager (Press Manager)
is not among them. The row's boxes are greyed out. "OK" in the role's
"Edit" window ticks them all, but a Journal Manager with no other role
that opens the Settings pages takes those pages from every such manager
with it ([A11](#a11)).

The fix needs the install data for new journals and presses, and an
upgrade for existing ones. A preprint server's manager row is right.
The "Assign" lists belong to [Stage participants](U35-stage-participants.md).
Basis: probe, 2026-10-02 and 2026-12-31. <sup>f-a2</sup> <sup>td10</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 saw that "Assign" with "Journal editor" ("Press editor") chosen lists the holders of that role alone, so a person who is only a Journal Manager (Press Manager) cannot be assigned that way; the Summary ("a person can be assigned as "Journal editor" instead") and the Way round ("assign the person as "Journal editor"") hold only for a manager who also holds that role; the cause, `registry/userGroups.xml` and the `user_group_stage` rows that `AddParticipantForm::fetch()` reads, is not touched (2026-12-31)

<a id="a3"></a>
**A3 — Saving the "Production editor" role, even unchanged, opens Submission and Review to its assigned members** · 🐞 · medium.
When a manager presses "OK" in the window of a role whose permission
level is Journal Manager (Press Manager), the role is given every
workflow stage, even when nothing in the window was changed. As
installed this hits "Production editor", which works in Copyediting and
Production only. After the save, its row on the "Roles" list reads every
stage ticked.

A person assigned to a submission as Production editor was refused that
submission's Submission and Review stages until then. After the save
they open both: the submission's files, the review files, the
reviewers' names in a double-anonymous round, and "Add Reviewer".

The only message is "Your changes have been saved.". The row's stage
boxes are greyed out for this level, so no screen can give the role its
two stages back.
Basis: probe, 2026-10-02 and 2026-12-31. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — Removing a role warns that its members' assignments will be deleted, but a held role is never removed** · 🐞 · low.
On Settings › Users & Roles › "Roles", a role's "Remove" opens a
"Confirm" window. The window says the removal "will also delete related
settings and all the users assignments to this role", but no user ever
loses a role that way. "OK" refuses every role that has ever been given
to anyone, even when nobody holds it any more: "Can't remove {role} role.
Currently {n} user(s) is/are assigned to it.". It also refuses every role
the journal was created with, even one nobody holds. The only role it
removes is one made with "Create New Role" that was never given to a
user.

After a refusal the role and its members stay as they were. But the
manager is warned that the members will lose the role, and may cancel
for fear of that, or press "OK" expecting it. What the window leaves out
is what the one removal it allows can delete: the contributors who hold an
Author-level role (Rule 21). The proposed fix is the narrow one beside
`pkp/pkp-lib#11513`: it rewords the window and stops offering "Remove" on
the roles the journal was created with.
Basis: probe, 2026-10-02 and 2026-12-31. <sup>f-a4</sup> <sup>td12</sup>

<a id="a6"></a>
**A6 — A role ever held can never be removed** · ❓ · minor.
"Remove" refuses a created role once anyone has been given it, also when
nobody holds it any more: a role tried once and then emptied can never be
removed. The notice's "Currently {n} user(s)" counts roles that have
ended, so {n} can be higher than the number of people who ever held the
role.
Question: should a role whose members have all ended be removable, or
the notice say that past members block it? Lean: keep the block, since
ended roles carry the journal's history (the "Editorial History" page),
but word the notice to say so.
Basis: probe, 2026-12-31. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — A required abbreviation that only the role's own window shows** · ❓ · minor.
"Abbreviation" must be filled to save a role, but no screen other than
the role's own "Edit" window shows a role's abbreviation. On a journal
and a press the file made with Tools › "Users XML Plugin" › "Export
Users" carries it.
Question: is the abbreviation still meant to appear somewhere, or should
the field become optional or go? Lean: optional, since the only thing
that carries it is that file.
Basis: probe, 2026-12-31. <sup>f-a7</sup> <sup>td20</sup>

<a id="a8"></a>
**A8 — In the Roles list, a screen reader cannot tell which role and stage each stage tick box sets** · 🐞 · low.
The stage tick boxes of the "Roles" list (Settings › Users & Roles) have
no name, neither the role nor the stage. A screen reader has nothing to
announce for a box but "checkbox" and whether it is ticked, so a manager
who uses one cannot tell which role and stage a box sets.

The boxes work from the keyboard, and there is a way round. The list is
a table with marked column headings, so a screen reader's table mode can
give the stage. The role's name sits in the row's first cell, which is
not marked as the row's heading, so the user has to move back to it for
each row.

One fix names them all, and with them the "Enabled" boxes of the plugins
list and the language boxes and the "Primary locale" and "Default"
buttons of Settings › Website › "Languages". All of them have no name and
the same way round.
Basis: probe, 2026-10-02 and 2026-12-31. <sup>f-a8</sup>

<a id="a9"></a>
**A9 — On the Roles list, the two filter lists fold away after a choice, so a filtered list looks complete** · 🐞 · low.
A manager on Settings › Users & Roles › "Roles" presses "Search" and
chooses an entry under "List roles assigned to" or "With permission
level set to". The roles list redraws with the matching roles, and at
once the two filter lists fold away again behind "Search".

Nothing then says the roles list is filtered except its count line ("1
- 2 of 2 items" for "Author" on a journal). The filter stays in place,
still folded away, after a switch to another tab and back. A manager who
comes back to the tab can take the shorter list for all the journal's
roles. "Search" shows the entry still chosen, and a reload of the page
clears it.

Changing "Items per page:" while the two filter lists are shown folds
them away the same way.
Basis: probe, 2026-10-02 and 2026-12-31. <sup>f-a9</sup>

<a id="a10"></a>
**A10 — A role name of spaces breaks the role window, and the second "OK" leaves Settings for a page of code** · 🐞 · medium · crash: script.
A manager types only spaces as a role's "Role Name" or "Abbreviation"
in Settings › Users & Roles › "Roles" and presses "OK". There is no
"This field is required." under the box. The window stays open with
"Errors occurred processing this form" at its top, and a script error
the manager does not see breaks it. The window has lost its "Stage
Assignment" boxes. When it was opened with "Edit", it also no longer
knows which role it belongs to. "Cancel" no longer closes the window; the
arrow at its top or the Escape key does, and drops what was typed without
a question.

The manager corrects the box and presses "OK" a second time, and the
browser leaves Settings for a page of raw code. On "Create New Role" the
role is saved anyway, but without the stages ticked before the refusal,
and nothing says so. On "Edit" nothing is saved.

Only a name or abbreviation that is empty once its spaces are removed
leads there. The form has no other check a person can fail by typing.
Basis: probe, 2026-10-02 and 2026-12-31. <sup>f-a10</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 saw nothing left under the heading "Stage Assignment", where the report's Observed has "You need to define a stage to assign to." there too; and it adds what the report does not have: every "Role Options" box can be ticked whatever the level, and "Cancel" does nothing in the broken window, which the arrow at its top or the Escape key closes without a question; the Cause (`UserGroupForm::initData()` not run for the refused form, `UserGroupFormHandler` never attached) is not touched (2026-12-31)

<a id="a11"></a>
**A11 — "OK" in a manager's own role window takes the Settings pages away from every holder of the role** · 🐞 · medium.
A manager opens the window of their own role in Settings › Users & Roles
› "Roles". When that role is the only one that gives them the Settings
pages, "Permit changes to Settings" is ticked and greyed out, so the
manager expects it to stay on. Yet "OK" in that window, even with nothing
changed, saves the role with the box unticked. The window closes with
"Your changes have been saved.", the browser shows the alert "Access
denied.", and the manager's next Settings page is the access-denied
page. Every other holder of the role who has no second role with Settings
access loses the pages as well, without being told.

It reaches every journal, press and preprint server as installed: a
Journal Manager in the window of "Journal manager" ("Press manager",
"Preprint Server manager"), and on a journal and a press an Editor in
"Journal editor" ("Press editor") and a Production Editor in "Production
editor". It also reaches the only holder of a role created at the manager
level with the box ticked.

It reaches a Site Administrator whose only manager-level role there is
that one, too: the box is ticked and greyed out, and "OK" unticks it. No
"Access denied." alert shows and their own Settings pages still open, so
nothing tells them that the managers have lost theirs. They can tick the
box again. To an administrator with no role there the box is open.

After an Editor's or a created role's "OK" a Journal Manager can tick the
box again. After a Journal Manager's own, the managers who lost the pages
cannot: the Site Administrator does, or anyone who holds a different
manager-level role with the box still ticked, such as an Editor on a
journal or press, or the holder of a created role. A preprint server as installed has only
the Site Administrator to do it. On a press or a preprint server an
administrator with no manager-level role there opens the page by its
shorter address (Actors paragraph).
Basis: probe, 2026-12-29 and 2026-12-31. <sup>f-a11</sup> <sup>td9</sup>
Report: refresh owed — the 3.5 drives of 2026-12-29 and 2026-12-31 widened who meets it and who can mend it: the installed manager role's own window, which the report says cannot be opened, takes the pages from every Journal Manager, on a preprint server too; a Site Administrator enrolled as a manager does the same with "OK", with no alert and their own pages still open, a case the Proposed fix calls "harmless, since nothing is lost"; and the box is ticked back by the Site Administrator or by the holder of any other manager-level role with it ticked, where the Way round names a Journal Manager alone; the Cause (`UserGroupFormHandler.updatePermitSettings()` greys the box, `UserGroupForm::execute()` stores what is posted) is not touched (2026-12-31)

<a id="a13"></a>
**A13 — Roles list: a saved role can jump to the end, and its pages can repeat one role and skip another** · 🐞 · low.
On an install that runs on PostgreSQL, the "Roles" tab of Settings ›
Users & Roles has no order of its own. When a Journal Manager changes a
role's options in its "Edit" window and presses "OK", that role can leave
its place and be listed last, also after a reload.

When the list runs to more than one page and someone saves a role
between the reading of page 1 and page 2 (a second manager, or the same
manager in another tab), page 2 shows a role that page 1 already showed
and leaves another role off both pages. A reload shows every role once.

A journal, press or preprint server shows 25 roles per page unless the
manager chooses fewer, and a new one has 5 to 19 roles, so the repeated
and missing roles need a smaller "Items per page" or a context with more
than 25 roles.
Re-checked: test run (claude), 2026-09-29 — was ❓ (whether the list
should keep a fixed order); a defect, since a saved role can change place
and a page can leave a role out.
Basis: probe, 2026-10-02 and 2026-12-31; test run. <sup>f-a13</sup> <sup>td18</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 makes the move a chance, not a rule: a changed and saved role went to the end in 5 of 25 saves on OJS, 1 of 38 on OMP and 1 of 43 on OPS, and kept its place in the others, where the report's title, Summary and steps 3 and 4 promise it every time; the Cause (`UserGroupGridHandler::loadData()` sets no `orderBy`) is not touched (2026-12-31)

<a id="a14"></a>
**A14 — Users & Roles: after a role is renamed, the "Users" tab shows its old name until a reload** · 🐞 · low.
After a Journal Manager renames a role in its "Edit" window on the
"Roles" tab of Settings › Users & Roles, the "Roles" tab reads "Your
changes have been saved." and lists the new name. The "Users" tab,
opened without a reload, still shows the old name in its members' rows
under "Roles": David Buskins' row reads "Section editor" after the role
became "Handling editor".

The "Invitations" table on the same tab keeps the old name in the same
way for a pending invitation to that role, and so does the "Current
Roles" line of a member's "Disable User" window.

A search in "Users" brings the new name into that list; "Invitations"
keeps the old one until a reload. A reload shows the new name.
Basis: test run; probe, 2026-10-02 and 2026-12-31. <sup>f-a14</sup>
Report: refresh owed — the 3.5 drive of 2026-12-31 saw a second way round, for the users list alone: a search typed in "Users" loads its rows again with the new name, while "Invitations" keeps the old one; the report's Way round and Summary name the reload alone; the Cause (`UserAccessManagerStore.js` and `UserInvitationManagerStore.js` do not listen for `userGroupUpdated`) is not touched (2026-12-31)

<a id="a16"></a>
**A16 — "Site Access Options": after the browser's Back button, "Save" says "Saved" but keeps the old choices** · 🐞 · low.
A manager changes "Site Access Options", leaves by the side menu without
"Save" and comes back with the browser's Back button. The tab shows the
new choices. "Save" reads "Saved" and the choices stay on the screen, but
the site keeps the old ones, as the next visit to the tab shows. A
manager can take a journal for closed to visitors that is open.
Basis: probe, 2026-12-31. <sup>f-a16</sup>

<a id="a17"></a>
**A17 — On the second page of the Roles list, a filter choice shows "No Items" though roles match** · 🐞 · low.
With ten rows per page a manager goes to page 2 of the "Roles" list,
presses "Search" and chooses "Author" under "With permission level set
to". The roles of that level should be listed, as they are when the
choice is made on page 1. Instead the list stays on page 2 of the
shorter result and reads "No Items" over "11 - 2 of 2 items" (a press
"11 - 4 of 4 items", a preprint server with one such role "11 - 1 of 1
items"), with no page links and no "Items per page:". It stays so after a
switch to another tab and back. When more than ten roles match, only the
later ones show.

The empty page also shows when the last page's only role is removed, or
leaves a list filtered by stage because its box is unticked ("11 - 10 of
10 items"). While more than one page is left, the page links lead back.

"All Permission Levels" or "All Workflow Stages" chosen again brings rows
back, and a reload shows the whole list. Until then the manager can take
it that no such role exists.
Basis: probe, 2026-12-31. <sup>f-a17</sup>

<a id="a18"></a>
**A18 — A stage box, "Edit" and "Remove" fail on a role another manager has changed or removed, and only "Edit" says so** · 🐞 · low · crash: server.
Two managers have the "Roles" list open. One ticks a role's stage box;
the other, whose list still shows it unticked, presses the same box. The
request fails on the server and nothing says so: no notice shows, and the
box turns grey and unticked although the stage is ticked. Pressing a box
the other manager has just unticked does no harm.

When one manager has removed a role the other still sees, a press on its
stage box fails in the same silent way. "Edit" opens an "Error" window,
"An unexpected error has occurred. Please reload the page and try
again.", and its "OK" leaves an empty window headed "Edit". "Remove" ›
"OK" leaves the "Confirm" window open with no message, and a second "OK"
does nothing; "Cancel" closes it. A reload puts the list right.
Basis: probe, 2026-12-31. <sup>f-a18</sup>

<a id="a19"></a>
**A19 — A French role name of spaces is saved, and the role has no name on the French Roles list** · 🐞 · low.
With French ticked under "Forms" (Settings bullet 2) on a journal whose
primary language is English, spaces typed in a role's French "Role Name"
are saved with "Your changes have been saved.". On the French "Roles"
list the role's row then shows no name, while a role whose French box was
left empty shows its English name.
Basis: probe, 2026-12-31. <sup>f-a19</sup>

<a id="a20"></a>
**A20 — After Escape closes a role's window, the browser asks "Leave site?" with no window open** · 🐞 · low.
A manager types a role's name and, with the caret still in its box,
presses the Escape key or the shaded page beside the window. The window
closes without a question (Rule 17). When the manager then leaves the
page, the browser asks "Leave site?" although no window is open. After
"Cancel", or after a question answered with "OK", leaving asks nothing.
Basis: probe, 2026-12-31. <sup>f-a20</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A preprint server's "View Preprint Content" sign-in box says "Saved" but keeps nothing, so files stay open** · 🐞 · medium.
A preprint server's Settings › Users & Roles › "Site Access Options" tab
offers "Users must be registered and log in to view open access
content." under "View Preprint Content". Ticked and saved, the tab says
"Saved", but opened again the box is unticked.

Signed-out visitors still open and download the files of every posted
preprint (its PDF and any other galley), which is what the manager meant
to stop. A journal and a press have the same box, store it and send
signed-out visitors to the Login page.

The fix proposed here removes the box rather than making it work.
Basis: probe, 2026-10-02 and 2026-12-31. <sup>f-ops1</sup>

<a id="ops2"></a>
**OPS2 — The "Reviewer" level on a preprint server** · ❓ · minor.
"Create New Role" and the list's level filter offer "Reviewer" on a
preprint server, which has no review stage. The filter's "Reviewer"
lists no role, and a role created at that level has its one stage box
greyed out and nothing a reviewer does. With "Allow user
self-registration" ticked, such a role adds a box to the server's
Register page labelled "##user.reviewerPrompt.optin##", with "Reviewing
interests" under it, where a journal and a press print a sentence (Rule
22). An account holding such a role and no editorial one, even beside
"Author", lands after signing in on the server's own Login page on a
reviewer page headed "undefined (0)" under an "Error" window, "The current
role does not have access to this operation."
([Reviewer's review OPS1](U28-reviewers-review.md#ops1)).
Question: should a preprint server offer the reviewer level at all?
Lean: no, as its installed roles carry none and the server has no working
page for the role's holders.
Basis: probe, 2026-12-31. <sup>f-ops2</sup> <sup>td15</sup>

<a id="ops3"></a>
**OPS3 — A preprint server in French names its Moderator permission level "Éditeur-trice de série" (Series Editor)** · 🐞 · low.
In French (Canada), a preprint server names its Moderator permission
level "Éditeur-trice de série" (Series Editor) wherever the level
shows: the "Niveau d'autorisation" column of Users & Roles › "Rôles",
that list's search filter, the role window's "Niveau d'autorisation"
list, and Statistics › Users. The English pages read "Moderator", and
the server's other French texts call the role "modérateur-trice". The
name was right until 2020, when OPS renamed the role in English and the
French text was never updated.

Every task still works, but a manager who sets up roles in French is
shown a press's title for the Moderator level, and the server cannot
change it from its settings.

The Spanish interface reads "Editor de series" for the same reason.
These are the only two languages affected. The fix is a translation
fix, with no code change.
Basis: probe, 2026-10-02 and 2026-12-31. <sup>f-ops3</sup>

### Retired

<a id="a1"></a>
**A1 — The first row of each page has no "Edit" or "Remove"** · ✅ · retired. Not on this version.

<a id="a5"></a>
**A5 — The list does not show a change it has saved** · ✅ · retired. Not on this version.

<a id="a12"></a>
**A12 — "Stage Assignment" hidden, or shown with every box greyed** · ✅ · retired. Not reproduced.

<a id="a15"></a>
**A15 — Saving a role's window, even unchanged, stops its members saving a published submission's metadata** · ✅ · retired. Not on this version.

<a id="omp1"></a>
**OMP1 — A code heads the External Review column in French** · ✅ · retired. Overturned: a missing translation is no finding.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-31: OJS
`1838d13871`, OMP `079b6c4f8` and OPS `807f78b9f5`, each with lib/pkp
`8b5600c3fc`; lib/ui-library `0f33b2fc` (OJS, OMP) and `71c96fb7` (OPS). On
that day every row, rule and register entry was driven on this version at
those commits, on OJS, OMP and OPS, each part in two runs on scratch
contexts; what was seen once or not driven says so in its note. The kept
scripts are
`lines/stable-3_5_0/shared/playwright/checks/U54-stable-3_5_0/K1/k1.js`
to `K4/k4.js`. A probe or test run dated before 2026-12-31 was made on the
apps' development line, unless its note names `stable-3_5_0`; it is kept
where the code it passed through reads the same here. The walks of 2026-10-02
for the issue reports cited under the findings were made on
`stable-3_5_0` too, at the commits each report names. The roles list, its
window and its handler are lib/pkp's alone: no app subclasses or overrides
`UserGroupGridHandler`, `UserGroupGridRow`, `UserGroupGridCellProvider`,
`UserGroupForm`, their templates or `UserGroupFormHandler.js`, so every
shared claim rests on one code path; the apps differ only in their
installed roles (`registry/userGroups.xml`), their stages
(`Application::getApplicationStages()`), their locale strings and their
`UserAccessForm` subclass. The other features' checks cited below were
made on the same screens.

<a id="fn-a"></a>
**a** — Page: `ManagementHandler::settings()` with `access` → `access()` →
`templates/management/access.tpl` (`AccessPage.vue`): tab `roles`
(`manager.roles` "Roles") holds `load_url_in_div` of
`grid.settings.roles.UserGroupGridHandler` `fetchGrid`; tab `access`
(`manager.siteAccessOptions.siteAccessOptions` "Site Access Options")
holds the `FORM_USER_ACCESS` form. The grid handler grants every op to
`ROLE_ID_MANAGER` and `ROLE_ID_SITE_ADMIN` behind `ContextAccessPolicy`
and `CanAccessSettingsPolicy` (the "Permit changes to Settings" gate), the
same gate as the page. Unsaved change kept across tabs and dropped on
leaving: live-probed 2026-09-25 on the "Site Access Options" tab (Rule 1;
Users management's claim check, all three apps). Live-probed 2026-09-26
(Actors paragraph; rows 1, 6; all three apps, the page's address typed):
the page opened, with the tabs "Users", "Roles", "Site Access Options" and
"ORCID", for the manager role, "Journal editor" ("Press editor") and
"Production editor" (OJS, OMP), a created manager-level role once its
"Permit changes to Settings" was ticked, and `admin`; every one of them
saw the same rows, live boxes and "Save". The access-denied page
answered that created role while its box was unticked, "Journal editor"
with its box unticked, and the Section editor (Moderator), Copyeditor,
Editorial Board Member, Author, Reviewer, Reader, Subscription Manager
(OJS), a created Assistant-level role's member and a member whose role had
ended. `admin` holding only Reader, its manager role ended: on OJS
`{journal}/management/settings/access` opened under the "Error" dialog; on
OMP and OPS that address answered the access-denied page and
`{journal}/management/access` opened the page the same way (the Users
management spec's Actors row 1). Live-probed 2026-12-29 on the
development line, whose gate reads the same here (Actors paragraph; all
three apps, two runs): `admin` with a Section editor
(Series editor, Moderator) role alone was offered "Users & Roles" in the
side menu; pressed, or typed as `management/settings/access`, it opened on
OJS and answered the access-denied page on OMP and OPS, whose
`SettingsHandler` gives `ROLE_ID_SITE_ADMIN` the `access` operation and
not `settings`; with a manager-level role, its box ticked or not, it
opened. Live-probed 2026-12-31 on `stable-3_5_0` (Rule 1; Actors rows 1, 2,
6): the page, its rows, live boxes and "Save" the same for every
manager-level role and for `admin`, and refused to every other role; the
administrator's cases are note [td1](#fn-td1), the unsaved change
[td17](#fn-td17).

<a id="fn-b"></a>
**b** — `UserGroupGridHandler::initialize()`: title
`grid.roles.currentRoles` "Current Roles", action `grid.roles.add` "Create
New Role", columns `settings.roles.roleName` "Role Name",
`settings.roles.from` "Permission level" (the cell prints
`Application::getRoleNames(false, [roleId])`: `user.role.manager` OJS
"Journal Manager", OMP "Press Manager", OPS "Manager";
`user.role.subEditor` "Section Editor", "Series Editor", "Moderator";
`user.role.assistant` "Assistant", `.author`, `.reviewer`, `.reader`; OJS
`user.role.subscriptionManager` "Subscription Manager"), then one
`selectStatusCell.tpl` column per
`WorkflowStageDAO::getWorkflowStageTranslationKeys()` (filtered to the
app's stages): OJS `submission.submission`,
`workflow.review.externalReview` (OJS locale "Review"),
`submission.editorial` "Copyediting", `submission.production`; OMP adds
`workflow.review.internalReview` "Internal Review" and reads "External
Review"; OPS Production alone. `loadData()` queries
`UserGroup::withContextIds([$contextId])` with no `orderBy`, so the order
is the database's (`SettingsBuilder::getModelWithSettings()` keys the rows
by the role's id and keeps their order; Postgres returns rows in the order they are stored:
insertion order, the registry's, unless a new row took the space of an
earlier deleted one or a saved row was rewritten elsewhere,
[f-a13](#fn-f-a13)). Live-probed 2026-09-26 (Fields, the "Roles" tab; Rule 2; all
three apps, new scratch contexts): "Search" and "Create New Role" at the
list's top right; the rows in the order of the roles table and nothing
from another context; a created role at the end, on the same page and
after a reload. Live-probed 2026-12-31 on `stable-3_5_0`: the same columns,
levels and roles; where a saved role goes is note [td18](#fn-td18), and
where created roles land [f-a13](#fn-f-a13). The French names: [w](#fn-w).

<a id="fn-c"></a>
**c** — `registry/userGroups.xml` of each app: `stages`,
`permitSelfRegistration`, `masthead`, `permitMetadataEdit`,
`permitSettings` per group (recommendOnly unset everywhere); names from
each app's `default.groups.name.*`;
`Repo::userGroup()->installSettings()` stores `showTitle` on for every
group. OJS groups in file order: manager (no `stages`), editor `1,3,4,5`,
productionEditor `4,5`, sectionEditor and guestEditor `1,3,4,5`,
copyeditor `4`, designer `5`, funding `1,3`, indexer, layoutEditor `5`,
marketing `4`, proofreader `5`, author and translator `1,3,4,5`,
externalReviewer `3`, reader, subscriptionManager (`0x00200000`),
editorialBoardMember. OMP: the same with `2` added (editor, sectionEditor
`1,2,3,4,5`, funding `1,2,3`, author, translator), no guestEditor or
subscriptionManager, and volumeEditor `1,2,3,4,5`, chapterAuthor `4,5`
(self-registering), internalReviewer `2`, externalReviewer `3`. OPS:
manager, sectionEditor, author (with `permitMetadataEdit`) `5`; reader;
editorialBoardMember. Earlier drives: the stage boxes of every row on all
three apps, live-probed 2026-09-19 (the Production stage's claim check);
"Consider role in masthead list" per role on fresh scratch contexts,
live-probed 2026-09-23 (the About pages' claim check: Internal Reviewer
and Production editor unticked); the self-registration flags through the
Register pages, live-probed 2026-09-02; "Permit submission metadata edit."
on the Layout Editor unticked, live-probed 2026-09-25. Live-probed
2026-09-26 (the roles table and the press and server paragraphs; all three
apps, new scratch contexts): every "Edit" window opened, which was not the
manager role's, and the list's boxes as tabled, "This role is only allowed
to recommend…" unticked everywhere, OJS "Subscription Manager" with no
stage, no option and open boxes; the manager role's options read in the
database: `permit_metadata_edit` and `permit_settings` on, `masthead` and
`permit_self_registration` off, on all three apps. Live-probed 2026-12-31 on
`stable-3_5_0`, the manager role's window included: note [td3](#fn-td3).

<a id="fn-d"></a>
**d** — `userGroupsGridFilter.tpl`: two `fbvFormSection` descriptions
`grid.userGroup.filter.listRoles` "List roles assigned to" (select
`selectedStageId`: `grid.userGroup.allStages` "All Workflow Stages" + the
app's stages) and `grid.userGroup.filter.permissionLevel` "With permission
level set to" (select `selectedRoleId`: `grid.user.allPermissionLevels`
"All Permission Levels" + `getRoleNames(true)` minus `ROLE_ID_READER`);
the form's `ToggleFormHandler` submits on every change. `loadData()`:
`withRoleIds()`, `withStageIds()` (the role's `user_group_stage` rows).
Live-probed 2026-09-26 (Rule 3; all three apps): the filter form
(`#userGroupSearchForm`) hidden on landing and shown and hidden by each
press of "Search"; the entries as listed, OPS's level list with
"Reviewer", which left no row; each choice reloading the
list at once (`fetch-grid`); "Copyediting" with "Assistant" leaving
"Copyeditor" and "Marketing and sales coordinator"; a second after a
choice the form hidden again with the list filtered, the same after a
switch to "Site Access Options" and back; after a reload every row back and
the form hidden. Live-probed 2026-12-31 on `stable-3_5_0` (Rule 3): every
level and every stage left exactly the roles that match, and the two lists
combine; a new journal's "Assistant" read "1 - 8 of 8 items"; "Reviewer" on
a preprint server read "No Items" over "0 - 0 of 0 items". "OK" in a role's
window and "Create New Role" keep the filter, so a role created at another
level is saved and not in the list. A choice made on a later page:
[f-a17](#fn-f-a17).

<a id="fn-e"></a>
**e** — `PagingFeature` (`GeneralPagingFeature::setOptions()`, the
context's `itemsPerPage` via `getRangeInfo()`), `gridPaging.tpl`
(`common.itemsPerPage` "Items per page", `navigation.items` "{$from} -
{$to} of {$total} items"); `js/classes/features/PagingFeature.js` offers
`[10, 25, 50, 75, 100]` plus the default, and hides the select when the
total is at most the smallest. "Items per page" of Settings › Website: the
*Appearance & theming* spec's Rule 29. Live-probed 2026-09-26 (Rule 4;
Fields; Settings bullet 1; all three apps): a new context reads "1 - 18 of
18 items" (OMP 19, OPS 5; in French "1 - 19 de 19 élément(s)"); no "Items
per page:" on a preprint server with 5 or 10 roles, "Items per page: 10 25
50 75 100" at 11 roles and at once on OJS and OMP; "10" on OJS gives "1 -
10 of 18 items" with the links "2", ">" and ">>", and page 2 "11 - 18 of
18 items" with eight rows (OMP alike); with Settings › Website "Items per
page" at 5 the list starts at five rows ("1 - 5 of 18 items") and offers
"5 10 25 50 75 100", shown on a preprint server with 8 roles; after a
reload the list is back at the journal's number. Live-probed 2026-12-31 on
`stable-3_5_0`: the same, "Items per page" at 1, 3 and 5 tried.

<a id="fn-f"></a>
**f** — `UserGroupGridRow::initialize()` adds "Edit" (`grid.action.edit`,
`AjaxModal` to `editUserGroup`) and "Remove" (`grid.action.remove`,
`RemoteActionConfirmationModal`) only `if (!empty($rowId) &&
is_numeric($rowId))`; the arrow is `gridRow.tpl`'s `show_extras` link,
screen-reader text `grid.settings` "Settings". `loadData()` hands the grid
the query's rows, which `SettingsBuilder::getModelWithSettings()` keys by
the role's id (`keyBy($primaryKey)`), and
`GridHandler::setGridDataElements()` keeps the keys as row ids, so no row
has an empty id. Walked 2026-10-02 on `stable-3_5_0` for
[pkp-e2e#432](https://github.com/pkp/e2e/issues/432) (all three apps): the
manager role's row, first on the list, had its arrow. Live-probed
2026-12-31 on `stable-3_5_0`: note [td2](#fn-td2).

<a id="fn-g"></a>
**g** — `UserGroupGridCellProvider`: `selected` = the stage is among
`getAssignedStagesByUserGroupId()`; `disabled` and no cell action when the
column is in `RoleDAO::getForbiddenStages($roleId)` (manager: every stage;
reviewer: Submission, Copyediting, Production; reader: every stage; any
other level, the Subscription Manager's `0x00200000` included, none). The
action is `assignStage` / `unassignStage` (`AjaxAction`), handled by
`_toggleAssignment()`: CSRF check, `UserGroupStage::create()` or delete,
trivial notification `grid.userGroup.assignedStage` "{$userGroupName} role
assigned to {$stageName} stage." / `grid.userGroup.unassignedStage`
"{$userGroupName} role unassigned from {$stageName} stage.". Live-probed
2026-09-19 (the Production stage's claim check; Rules 6–8, all three
apps): one live box per stage and row, greyed on the manager-level rows,
on the Reviewer row outside its review column and on the Reader row; a
click saves at once with the Copyeditor's two notices; with the
Copyeditor's Production box ticked its assigned member reached the
Production panels and "Copyeditor" was offered by "Assign", unticked both
reverted. Live-probed 2026-09-26 (Rules 6–8; Actors row 2; all three apps,
two runs): OJS "Subscription Manager" and a created Subscription
Manager-level role with four live boxes, each press stored; on a press
"Internal Reviewer", "External Reviewer" and a created Reviewer-level role
each with both review boxes live; a created Reviewer-level role on a
preprint server with its one box greyed and unticked; a click on a greyed
box sending nothing; a box pressed as each manager-level account and as
`admin`, stored. Each press answered `assign-stage` / `unassign-stage`
with the notice at the top right and no dialog. How the row is drawn
again: [i](#fn-i). The assigned member's access to Production and the role's offer in
"Assign" followed the box both ways (OJS, OMP: Copyeditor; OPS: Editorial
Board Member). Live-probed 2026-12-31 on `stable-3_5_0` (Rules 6–8; Side
effects): the same, the greyed boxes read as a Journal Manager, an Editor, a
Production Editor, a created manager-level role and `admin`; notes
[td6](#fn-td6) and [td16](#fn-td16).

<a id="fn-h"></a>
**h** — `_toggleAssignment()` deletes the stage row with no check for a
last stage, while `UserGroupForm::execute()` updates stages only `if
($assignedStages)` (an empty list keeps the stored ones: the Copyediting
stage spec's A10, live-probed 2026-09-19). Live-probed 2026-09-26 (Rule 9;
all three apps): "Copyeditor"'s only box unticked in the list read
"Copyeditor role unassigned from Copyediting stage." (OPS: a created
role's "Production"), and after a reload the row and its window's "Stage
Assignment" were empty; with the stage ticked again, unticking it in the
window and "OK" answered "Your changes have been saved." and left it
ticked in the row and in the reopened window. Live-probed 2026-12-31 on
`stable-3_5_0`: the same; "OK" in the window of a role already without a
stage leaves it without one.

<a id="fn-i"></a>
**i** — `_toggleAssignment()` answers
`DAO::getDataChangedEvent($userGroup->id)`, and `GridHandler.js` asks
`fetchRow` for that row, sending the paging and, through
`GeneralPagingFeature.js`, the filter; the rows are keyed by the role's id
([f](#fn-f)), so the pressed row comes back redrawn, its box holding the
opposite action (`assignStage` / `unassignStage`). A row the filter no
longer lists is not found, the answer is `elementNotFound` and the grid
drops the row. `removeUserGroup()` answers the same event with the removed
role's id, with the same end. The issue report
[pkp-e2e#432](https://github.com/pkp/e2e/issues/432) (stale rows) finds
nothing on `stable-3_5_0`, walked 2026-10-02. Live-probed 2026-12-31 on
`stable-3_5_0` (Rule 10): note [td6](#fn-td6).

<a id="fn-j"></a>
**j** — The manager group has no `stages` in the OJS and OMP registries
and `5` in OPS's; its boxes are all forbidden (`getForbiddenStages()`),
so nothing on screen can change them; `RoleDAO::getAlwaysActiveStages()`
(`ROLE_ID_MANAGER`) makes `UserGroupForm::execute()` store every stage on
a save. The workflow's own access for manager-level roles is the *Workflow
screen & stage access* spec's. Live-probed 2026-09-19 (all three apps):
the manager row's boxes empty and greyed on OJS and OMP, ticked and greyed
on OPS. Live-probed 2026-09-26 (Rule 11; all three apps, two runs): the
manager row's boxes empty and greyed on OJS and OMP, ticked and greyed on
OPS; each stage under "List roles assigned to" leaving "Journal manager" /
"Press manager" out (OJS 4 of 4, OMP 5 of 5), OPS's "Production" listing
"Preprint Server manager"; the manager's member opening every stage with
no access notice; no stage's "Assign" offering "Journal manager" / "Press
manager", while "Journal editor", "Production editor" and a created
manager-level role were offered, and OPS offered "Preprint Server
manager"; those other manager-level rows showing their stages ticked and
kept by the stage filter. Live-probed 2026-12-31 on `stable-3_5_0`: the
same; what "OK" in the manager role's window does is note [td10](#fn-td10).

<a id="fn-k"></a>
**k** — `userGroupForm.tpl`: heading `settings.roles.roleDetails` "Role
details"; `settings.roles.from` "Permission level" (select from
`Application::getRoleNames(true)`: the six shared levels plus OJS's
Subscription Manager, no site admin), `settings.roles.roleName` "Role
Name", `settings.roles.roleAbbrev` "Abbreviation" (both
`multilingual="true"`, `required`); `grid.roles.stageAssignment` "Stage
Assignment" (a checkbox group over the app's stages);
`settings.roles.roleOptions` "Role Options": `settings.roles.showTitles`,
`.permitSelfRegistration`, `.recommendOnly`, `.permitMetadataEdit`,
`.masthead` (only `{if $enableEnrollmentMasthead}`), `.permitSettings`;
`common.requiredField`; `fbvFormButtons` (on screen "Cancel", a link, and
"OK"). Window titles: `grid.roles.add` "Create New Role",
`grid.action.edit` "Edit". `UserGroupFormHandler.js` on load and on every
level change: `updatePermitSelfRegistration()` (open for
`ROLE_ID_REVIEWER, AUTHOR, READER`, else disabled and unchecked),
`updatePermitMetadataEdit()` (disabled and checked for
`NOT_CHANGE_METADATA_EDIT_PERMISSION_ROLES` = manager; otherwise enabled,
keeping its state), `updatePermitSettings()` (open for manager,
else disabled and unchecked), `updateStageOptions()` (disables the
forbidden stages, does not uncheck; when none is left enabled hides the
stage container and disables `#showTitle`, otherwise shows it and enables
the box), `updateRecommendOnly()` (open for manager and
sub-editor). The server repeats each restriction in `execute()`. The
handlers' `removeAttr('checked')` clears only a box's starting state, not
a tick set in the window, so a greyed box keeps its tick; a disabled box
is not posted, so "OK" stores it unticked. Live-probed 2026-09-26 (Fields,
the role window and the level table; Rules 12–14; Actors row 3; all three
apps): the window titled "Create New Role" or "Edit" over the heading
"Role details", the buttons "Cancel" and "OK"; "Create New Role" opening
for every manager-level account and `admin` on the first level, the name
boxes empty, every box unticked but the metadata box, ticked and greyed;
each level's boxes as tabled, read on a fresh window per level and in
sequence once the section's animation had ended; a box greyed by a level
change keeping its tick and stored unticked by "OK" (self-registration
after "Assistant", a Submission stage after "Reviewer"); the metadata box
keeping its state through the level changes and ticked by a change to the
manager level. Live-probed 2026-11-11 (Rule 13; all three apps, two
runs): a role made from "Create New Role", taken from the first level
through "Author" and "Assistant" to "Reviewer" without touching
"Permit submission metadata edit.", was stored with
`permit_metadata_edit` 1, the box's ticked start. Live-probed 2026-12-31 on
`stable-3_5_0` (Fields, the role window; Rules 12–14): notes
[td4](#fn-td4) and [td5](#fn-td5). `updateStageOptions()` hides the stage
section with `hide('slow')`: it folds away for up to 0.7 seconds, its boxes
greyed, so a read waits for it to go ([td21](#fn-td21)).

<a id="fn-l"></a>
**l** — `UserGroupForm::__construct()`: `FormValidatorLocale` on `name`
(`settings.roles.nameRequired` "You need to define a role name.") and
`abbrev` (`settings.roles.abbrevRequired` "You need to define a role
abbreviature."), primary locale only; `roleId` required on create (the
select always carries a value, so `settings.roles.roleIdRequired` is not
reached); no stage validator (`settings.roles.stageIdRequired` is a hidden
label in the template). The fields are `required` for the page's
client-side validation, whose message is `validator.required` "This field
is required.". Success: `updateUserGroup()` creates the trivial
notification (the default success text "Your changes have been saved.")
and returns a whole-grid data-changed event. Form languages:
`Form::fetch()` gives the multilingual boxes the context's form locales;
`_setUserGroupLocaleFields()` stores the posted locales among the
context's UI locales. Live-probed 2026-09-26 (Rule 15a; Settings bullet 2;
all three apps): an empty "Role Name" (abbreviation "TR") or an empty
"Abbreviation" kept the window open with "This field is required." under
the box and sent nothing; a new Assistant-level role with no stage saved,
its row empty on the same page and after a reload; a renamed row shown at
once. With French under "Forms" both fields gained a French box (shown
while the English box has focus); French alone was refused under the
English boxes, English alone and both saved. Live-probed 2026-12-31 on
`stable-3_5_0` (Rule 15a; Settings bullet 2): the same; with French as the
primary language the French boxes are the required ones; a second role with
the name and abbreviation of an existing one saved with "Your changes have
been saved." and stood beside it in the list. Spaces only:
[f-a10](#fn-f-a10), and in a second language [f-a19](#fn-f-a19).

<a id="fn-m"></a>
**m** — `UserGroupForm::execute()`: `if (in_array($userGroup->roleId,
$roleDao->getAlwaysActiveStages())) $assignedStages =
array_keys(getWorkflowStageTranslationKeys())`, then
`_assignStagesToUserGroup()` deletes and rewrites the role's stages. The
window hides "Stage Assignment" for the manager level
(`updateStageOptions()`). A section's "Editorial Assignments" offers roles
working on the first stage (the *Sections* spec's Fields). Seen once
2026-09-25 (the Sections spec's claim check, OJS): after the Production
editor's window had been saved on this tab, "Editorial Assignments"
offered the Production editor. Live-probed 2026-12-31 on `stable-3_5_0`
(Rule 16), and before that 2026-09-26: [f-a3](#fn-f-a3), note
[td10](#fn-td10).

<a id="fn-n"></a>
**n** — `fbvFormButtons` "Cancel" closes the `AjaxModal`. Live-probed
2026-09-22 (Rule 17; the Stage participants claim check, all three apps):
"Cancel" closed a role's "Edit" window holding an unsaved change with no
prompt. Live-probed 2026-09-26 (Rule 17; all three apps): "Cancel" in
"Create New Role" and in "Edit" after typed changes closed with no
question and saved nothing; "Close" after a change raised the browser
question "The data on this form has changed. Do you wish to continue
without saving?" (`FormHandler.js::containerCloseHandler()`), and leaving
the page raised the browser's leave-page question (`beforeunload`); the
typed name was not saved either way. Seen 2026-12-29 on `stable-3_5_0`
(the Production stage check, `K3/k3.js`): a role's window with
a changed stage box closed with "Close" asked the same question. Live-probed
2026-12-31 on `stable-3_5_0`: note [td11](#fn-td11).

<a id="fn-o"></a>
**o** — `UserGroupForm::initData()` sets `mySettingsAccessUserGroupIds`:
the groups of this context the signed-in user holds actively whose
`permitSettings` is on; `UserGroupFormHandler::updatePermitSettings()`
disables the box when that list has one entry and it is the role being
edited (`willLockOut`). The guard is the window's alone; `execute()` saves
whatever is posted. Live-probed 2026-09-26 (Rule 18; Actors row 7; all
three apps): ticked and greyed for the Editor holding only "Journal
editor" ("Press editor") on that role, and for the only holder of a
created manager-level role on it; open for the same Editor on "Production
editor", for an Editor also holding "Production editor", and for the
Journal Manager. Live-probed 2026-12-31 on `stable-3_5_0`: note
[td9](#fn-td9). What "OK" then does: [f-a11](#fn-f-a11).

<a id="fn-p"></a>
**p** — `UserGroupForm::fetch()`: `disableRoleSelect` when the role
exists; `execute()` never changes `roleId` on an existing role.
Live-probed 2026-09-26 (Rule 14; all three apps): the window titled
"Edit", filled with the name, the abbreviation ("CE", "SecE", "AcqE",
"MOD", "EBM"), the stages and the options, "Permission level" disabled, on
Copyeditor, Section editor (Series editor, Moderator), Editorial Board
Member and a created role. Live-probed 2026-12-31 on `stable-3_5_0`: the same
on every installed role and a created one.

<a id="fn-q"></a>
**q** — `UserGroupGridRow`: `RemoteActionConfirmationModal` with
`settings.roles.removeText` and no title (the modal's default
`common.confirm` "Confirm"; buttons "OK" and "Cancel").
`removeUserGroup()`: CSRF check; `$userGroup->userUserGroups()->count()`
(every assignment row, ended ones included) > 0 → warning
`grid.userGroup.cantRemoveUserGroup`; else `isDefault` (every installed
group) → warning `grid.userGroup.cantRemoveDefaultUserGroup`; else
`$userGroup->delete()` and success `grid.userGroup.removed`. It looks at
no contributor; `authors.user_group_id` is a foreign key with
`onDelete('cascade')` (`SubmissionsMigration.php`). Live-probed 2026-09-26 (Rules 20–21; Actors row 5; all three apps): the
"Confirm" window as quoted, its "Cancel" sending nothing; the refusals as
warnings at the top right for an installed role nobody holds ("The role
Copyeditor is a default one and can't be removed."), an installed role one
person holds (the held notice wins), and a created role with one current,
one past, or one current and one past member ("Currently 2 user(s)"); a
created role nobody held removed ("{role} role removed.") and gone from
"Invite to a role" at once. Live-probed 2026-12-31 on `stable-3_5_0` (Rules
20, 21): the same; the Escape key and a press on the shaded page close
"Confirm" as "Cancel" does; one person whose role had ended and who was
given it again counted twice ("Currently 2 user(s) is/are assigned to it.");
notes [td8](#fn-td8) and [td12](#fn-td12).

<a id="fn-r"></a>
**r** — What stores each control: `UserGroupStage` rows (the stage boxes),
`user_groups.permit_self_registration`, `permit_metadata_edit`,
`masthead`, `permit_settings`, and the `user_group_settings` rows
`showTitle`, `recommendOnly`, `name` and `abbrev`. The readers named in the table are the features'
own: `WorkflowStageAccessPolicy` and the participants'
`getAssignedStagesByUserGroupId()` (stage gate, "Assign"), `SectionForm`'s
editorial assignment list, `PKPSubmissionHandler::getSubmitUserGroups()`
(starting a submission; OPS overrides it and reads no stage),
`ContributorForm` and `PKPPublication::getAuthorString()` (Author-level
roles, `showTitle`; OJS `article_details.tpl` too), `UserFormHelper` and `RegistrationForm` (self-registration),
`AddParticipantForm` (recommend-only, metadata), `AboutContextHandler` and
`Repo::userGroup()->getSortedMastheadUserGroups()` (masthead),
`CanAccessSettingsPolicy` (settings). Each effect is driven in the spec
the table names. Live-probed 2026-09-26 (Rule 22; all three apps), each
control saved on this tab and read on the screen the table names: a
created role's ticked stage offering it in that stage's "Assign", and the
first stage ticked for a role offering its
members in a section's (series') "Editorial Assignments";
self-registration on a profile's Roles tab and on the Register pages;
recommend-only and metadata edit in "Assign"; the masthead pages and order
list; Settings access both ways; a renamed role on every screen named.
Live-probed 2026-12-31 on `stable-3_5_0` (Rule 22): the same, and the files:
a Copyeditor (OJS, OMP) whose role had "Submission" ticked opened that
stage, saw "Submission Files" and downloaded the library file; unticked, the
stage was closed and the library file answered "403 Forbidden". On OPS a
Moderator whose role lost "Production" got an "Error" window; the library
file answered 403 in either state (the *Submission & publisher libraries*
spec's A1). Notes
[td13](#fn-td13), [td14](#fn-td14) and [td15](#fn-td15).

<a id="fn-s"></a>
**s** — Scenario seeding. Scenarios 1 to 7 and 9 run on OJS, OMP and OPS
and scenario 8 on OMP, each on its own scratch journal (press, preprint
server) from `POST scenarios/context` with throwaway `users[]` (names from
`givenName` and `familyName`; password the username twice; email
`<username>@mail.test`). The first entry, `roles: ['manager']`, is the
Journal Manager (Press Manager, Preprint Server Manager) every scenario
signs in as. The context factory enrols `admin` as a manager of every
scratch context; `admin` does not sign in here. `publicknowledge` is never
changed. Scenarios 1, 3 and 7 add nothing else: the roles and "Site
Access Options" are the install's. "Stage Assignment" folds away over up
to 0.7 seconds, so scenarios 3 and 5 read it once it has gone
([td21](#fn-td21)). Scenario 2: a throwaway `author` and "Tidal Patterns"
from `POST scenarios/submission` with that `submitter`, `submitted: true`
and, on OJS and OMP, `decisions: ['skipExternalReview',
'sendToProduction']` (a submitted preprint stands in Production as it is);
"Editorial Board Member" needs no member to be offered by "Assign". The
"Invite to a role" address of scenarios 3, 4 and 6 is
`invitee-<tag>@mail.test`, used by no account. Scenario 4: Quinn Ashdown
`editorialBoardMember`; "Present a masthead based on user enrollments" is
ticked on a new context, and both changes to it are made on screen.
Scenario 5: `customRoles: [{key: 'managingEditor', level: 'manager',
name: 'Managing editor', abbrev: 'MGE'}]` (no `stages`, which a
manager-level entry refuses; the role arrives with "Permit changes to
Settings" unticked, as "Create New Role" leaves it), Kai Moreno
`managingEditor`, and on OJS and OMP Lena Ortiz `editor` ("Journal
editor", "Press editor"); Kai and Lena sign in in the second browser, one
after the other. Scenario 6: `customRoles` `spareDesk` ("Spare desk",
abbreviation "SD"), `dataCurator` ("Data curator", "DC", `stages:
['copyediting']`, OPS `['production']`) and `archiveDesk` ("Archive
desk", "AD"), each `level: 'assistant'`; Quinn Ashdown `dataCurator`;
Nova Reyes `roles: []` with `pastRoles: [{role: 'archiveDesk'}]` (the role
ended today). Scenarios 7 and 8: the visitor is a browser with no
session. Scenario 8: "Tidal Patterns" from `POST scenarios/submission`
with `submitted: true`, `decisions: ['skipExternalReview',
'sendToProduction']`, `publicationFormats: [{name: 'PDF', file:
'article.pdf'}]` and `published: true` (the format "Approved" and
"Available", its file "Open Access"); the visitor starts on its book page,
`catalog/book/{id}`. Scenario 9: Quinn Ashdown `sectionEditor` and a
throwaway `author` as `submitter`; "Tidal Patterns" with `submitted: true`,
on OJS and OMP the same `decisions` as in scenario 2, `published: true` (on
OJS with no `issue`: it goes into the "Vol. 1 No. 1" the harness publishes)
and `participants: [{username, role: 'sectionEditor'}]`, whose permission is
the role's own; "Harbour Notes" with `submitted: true` and the same
participant with `canChangeMetadata: false`. On OPS the context gets a
`sections[]` entry, without which "Title & Abstract" does not open.
Live-probed 2026-09-26 (the preamble; all three apps): a scratch context's
throwaway manager signing in with the username twice; a context seeded with
`restrictSiteAccess` sending a signed-out visitor from home and an item's page to Login, its
tab showing the box ticked.

<a id="fn-t"></a>
**t** — `PKPUserAccessForm` (`FORM_USER_ACCESS`, `PUT` to the context
API): `restrictSiteAccess` (`manager.setup.siteAccess.view` "Site Access",
option `manager.setup.restrictSiteAccess`), `disableUserReg` (radio
`manager.setup.userRegistration` "User Registration", options
`manager.setup.enableUserRegistration` / `.disableUserRegistration`); each
app's `APP\components\forms\context\UserAccessForm` adds after the first
field OJS `restrictArticleAccess` (`manager.setup.siteAccess.viewContent`
"View Article Content"), OMP `restrictMonographAccess` ("View Monograph
Content"), OPS `restrictPreprintAccess` ("View Preprint Content"), each
labelled "Users must be registered and log in to view open access
content.". Labels from each app's `locale/en/manager.po`. Readers: every
page through `RestrictedSiteAccessPolicy` (`restrictSiteAccess`; `user`,
`login` and a few other pages exempt), OJS `ArticleHandler` (a galley
without a subscribed domain → `Validation::redirectLogin()`), OMP
`CatalogBookHandler::download()` (a free or paid-for file, signed out →
login), `RegistrationHandler::validate()` and the navigation menu
(`disableUserReg`). Defaults: all three unticked and registration open on
new contexts, live 2026-09-24 and 2026-09-25 (three apps; the Custom pages
and JATS claim checks), and every scratch context open for registration,
live-probed 2026-09-02. Live-probed 2026-09-26 (Fields, the tab; Rules
23–24; Actors row 6; all three apps): the labels above per app, both boxes
unticked and the first choice chosen on a new context, no field marked
required; each manager-level account and `admin` saving a changed "User
Registration" with "Saved" (one request carrying all three fields), the
choice kept after a reload. With the site box ticked, a signed-out visitor
was sent to Login from home, About, "Editorial Masthead", an item's page
and file, Search and the archive (catalog, preprint list), while Login,
Register and the lost-password page stayed open; unticked, all opened
again. The content box: on a journal the article page stayed open and its
"PDF" galley sent a signed-out visitor to Login; on a press the book page
stayed open and its "PDF" format's file view sent one to Login, the view
opening again once unticked; on a preprint server nothing changed. With registration
closed, the header's and the Login page's "Register" links were gone and
the Register page answered with the sentence of Rule 24 and no form;
reopened, both came back. Live-probed 2026-12-31 on `stable-3_5_0` (Fields,
the tab; Rules 23–24; Actors row 6): the same, HTML galleys and formats and
the viewer's own download address included; with the content box unticked a
press's view page showed the PDF and "Download" delivered it, though the
page's script logged "PDFJS is not defined" (the *Monograph landing page*
spec's, [pkp-e2e#283](https://github.com/pkp/e2e/issues/283)).

<a id="fn-u"></a>
**u** — `SendInvitationStep` lists `getAllUserGroups($context)` for
"Invite to a role"; the "Users" list reads each group's localized name. No
mailable, notification or event-log entry is raised by
`UserGroupGridHandler` or `UserGroupForm`. Live-probed 2026-09-26 (Side
effects; all three apps): "Probe Role" at level "Author" with Production ticked was offered
at once in "Invite to a role", in Production's "Assign" and, with
self-registration ticked, on a Reader's Profile › Roles, and was gone from
all of them after its removal; "Editorial Board Member" renamed "K4 Board"
read so in the "Users" list's "Roles" cell (the same page's "Users" tab
opened without a reload keeps the old name: [f-a14](#fn-f-a14)), "Invite to a role", "Editorial
Masthead" and the Appearance order list; a stage change reached a member's
two submissions from their next opening; after every control of both tabs
the mail catcher held nothing for the members (a password reset delivered,
as a control), and no notification or activity-log line appeared.
Live-probed 2026-12-31 on `stable-3_5_0` (Side effects): the same.

<a id="fn-v"></a>
**v** — `UserGroupForm::execute()`: when `permitMetadataEdit` changes,
every `StageAssignment` of the group in the context gets
`canChangeMetadata` set to it. Live-probed 2026-09-22 (Rule 19; the Stage
participants claim check, all three apps): unticking it on the Section
Editor role unticked "Permissions" on that role's assignments on two
submissions. Live-probed 2026-09-26 (Rule 19; all three apps): the Section
editor (Series editor, Moderator) assignment's "Allow this person to make
changes to the publication…" box, ticked before, unticked after the role's
box was unticked and "OK" pressed, ticked again after it was ticked back.
Live-probed 2026-12-31 on `stable-3_5_0` (Rule 19): the same on a queued and
on a published submission; an assignment whose box the manager had unticked by
hand came back ticked once the role's box was ticked again. "OK" with nothing
changed, and with a new name alone, left every assignment as it was.

<a id="fn-w"></a>
**w** — The Users management spec's OPS1: OPS's `locale/fr_CA` lacks
`default.groups.name.manager` and `.sectionEditor`, and the "Users" list
prints the codes. The "Roles" list prints the same group names
(`getLocalizedData('name')`). Live-probed 2026-09-26 (Fields "Role Name";
all three apps, French as a UI language): OPS printed
"##default.groups.name.manager##" and
"##default.groups.name.sectionEditor##" in the first two rows; OJS and OMP
printed French names on every row. Live-probed 2026-12-31 on
`stable-3_5_0`: the same. The same page's column and level
strings: [f-omp1](#fn-f-omp1), [f-ops3](#fn-f-ops3).

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(Actors, the Site Administrator paragraph), `admin` on scratch contexts.
With a Section editor (Series editor, Moderator), an Assistant-level or an
Author role alone: "Users & Roles" in the side menu; pressed, or typed as
`{journal}/management/settings/access`, it opened on OJS and answered the
access-denied page on OMP and OPS, where `{journal}/management/access`
opened it. With no role: no side menu, the page opening by address, on OMP
and OPS at the short one only. With Reader alone: `{journal}/submissions`
led to the reader's pages, with no side menu; the page opened by address,
with the side menu, under the "Error" dialog, which came back on every
visit; "OK" closed it. With a manager-level role, its "Permit changes to
Settings" unticked: opened from the side menu. On each page that opened,
the list was drawn, a stage box pressed and stored, a role created, edited
and removed, and "Site Access Options" saved and read back.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(Rule 5; Actors rows 3–5): every row had the arrow with "Edit" and "Remove",
the manager role's, the first row of page 2 at ten per page and the first
row of every list filtered by level or stage included; "Edit" opened the
window of the row pressed each time. The same for the Journal Manager, the
Editor, the Production Editor (OJS, OMP) and `admin`.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(the roles table; the press and server paragraphs): every role's window
opened and every row's boxes read, the manager role's included, on contexts
seeded through the harness and on ones made with "Create Journal", "Create
Press" and "Create Server": all as tabled. "Show role title in contributor
list" ticked and the recommend-only box unticked on every role; ME and PS on
the manager role. The order was the table's.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(Fields, the role window and the level table; Rules 12, 13): the six "Role
Options" boxes in the order of the Fields row, "Consider role in masthead
list" fifth; "Show role title in contributor list" unticked and greyed as
the window opened. Every cell of the level table read in sequence and on a
fresh window per level, with no request to the server.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(Rule 13): "Reader", "Production editor" (OJS, OMP) and the manager role
showed "Show role title in contributor list" ticked and greyed; after "OK"
with nothing changed it was unticked, on the same page and after a reload.
"Author" and "Section editor" ("Series editor", "Moderator") kept theirs.
"Editorial Masthead" and the "Users" list read the same before and after. In
"Create New Role" a tick greyed out by a later level was stored unticked:
the title (Author, then Reader), self-registration (Author, then Assistant),
a stage (Author, then Reviewer), recommend-only and Settings (Journal
Manager, then Assistant).

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(Rules 8, 10): a first, second and third press on one box alternated, each
with its own notice, on page 2 and with a filter chosen too; a double press
sent one request, and the space bar worked like a press. The box stood
greyed in its old state for up to about 0.3 seconds before it was drawn
again. No dialog. The state held after a reload.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(Rule 3b): the row left at once and the count went down, the notice reading
"{role} role unassigned from Production stage."; at ten rows per page the
next page's first role moved up; after a reload the box was unticked.
Ticking another column kept the row. The last page's only row:
[f-a17](#fn-f-a17).

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(Rule 21): the row left with no reload and the count went down ("1 - 34 of
34 items" to "1 - 33 of 33 items"), also with a level or a stage chosen and
on a later page at ten per page. The role was gone from "Assign", "Invite to
a role", "Contributor's role", the masthead order list and Profile ›
"Roles". The last page's only row: [f-a17](#fn-f-a17).

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(Rule 18; Actors row 7). Ticked and greyed: the manager role for a Journal
Manager with no other such role, "Journal editor" ("Press editor") for an
Editor, "Production editor" for a Production Editor, a created manager-level
role for its holder. Open: every other manager-level role for each of them,
and the own role for a holder of two. What "OK" does, and who mends it:
[f-a11](#fn-f-a11).

<a id="fn-td10"></a>
**td10** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (Rules 11, 16; A2, A3): "OK" with nothing changed in the manager role's
window ticked its whole row on a journal and a press, still greyed; every
stage's "Assign" then offered it. "Production editor" saved unchanged, with
a new name and with one option ticked: every stage ticked, at once and after
a reload, and offered by every stage's "Assign". A manager with no other
such role got the alert "Access denied." with that "OK"; saved by a holder
of a second one, only the managers without it lost Settings.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (Rule 17), on "Edit" and "Create New Role". The caret still in the name
box: the arrow asked, Escape, the shaded page, a reload and another address
did not. The caret moved on, or a stage, option or level changed: all of
them asked. "Cancel" in the window never asked. On the question "Cancel"
kept the window and the text, "OK" closed it. Nothing was saved by any of
them. What is asked later: [f-a20](#fn-f-a20).

<a id="fn-td12"></a>
**td12** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (Rule 21; A4, A6). (a) "Author" held by a user: "Can't remove Author
role. Currently {n} user(s) is/are assigned to it."; the same for a role
held in the past, by a person since removed from the journal, and by a
disabled user. (b) A created Author-level role that contributors alone held:
removed like any other, the contributors gone from "Contributors" on an
unpublished and on a published item and from the published page, the
"Confirm" window and the notice saying nothing of them; held by a user as
well, refused. (c) One nobody held: removed. After every refusal the role
and its members were as before. The issue report on the contributors:
[pkp-e2e#1366](https://github.com/pkp/e2e/issues/1366).

<a id="fn-td13"></a>
**td13** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (Rule 22; Side effects): a created Author-level role was offered under
"Contributor's role" at once, one of the level "Assistant" with the title
box ticked never. Title box unticked: the contributor's name alone in the
lists, the RSS 2.0 feed and the copyright holder's sentence; ticked:
"(Fieldworker)" in all three and on the article page (OJS), a book's and a
preprint's page printing no role. Renamed, the new name in the same places;
removed, gone from the list.

<a id="fn-td14"></a>
**td14** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (Rule 22, last paragraphs). OPS: a created Author-level role with no
stage was offered under "Submit As"; "Begin Submission" ended on the
access-denied page (`POST …/submissions` 200, then `PUT …/publications/{id}`
401) and left an untitled draft; with "Production" ticked it worked. OJS,
OMP: "Submit As" left the role out, and one with the last stage alone. A
user holding Reader and the role with no stage, on all three: the form
without "Submit As", the same two answers, the draft under My Submissions
with "Complete submission". Pressed on OPS, that button opened the
access-denied page again; it was not pressed on OJS and OMP. The second
Author-level role given in place of "Author": OPS, 2 of 10 servers, both
after "Author" had been saved again; the created role had no stage, and
"Begin Submission" ended the same way.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (Rule 22, "Allow user self-registration"; OPS2). OJS, OMP: one
Reviewer-level role with the box ticked, whichever it was: the single
sentence; two: the heading and one "Yes, request the {role} role." each;
none: no offer. An Author-level role with the box ticked stood on the
profile's "Roles" and not on the Register page. OPS:
"##user.reviewerPrompt.optin##" for one such role, and
"##user.reviewerPrompt##" over two "##user.reviewerPrompt.userGroup##" for
two; nothing with the box unticked.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (Side effects). The member's role left with no stage: both submissions
stayed on their dashboard; "View" opened a window with nothing under its
header, below an "Error" dialog, "The current role does not have access to
this operation.", and "OK" left the empty window. "Participants" did not
list the member on a stage the role was off. With another stage kept, the
stage that was off read "You don't currently have access to that stage of
the workflow.". A stage already open stayed until it was opened again.
Ticked back, all returned.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (Rule 1): the unsaved change stayed over a switch to "Roles" and to
"Users"; an entry of the side menu and a reload both dropped it with no
dialog. The same on one field each of Settings › Journal (Press, Server),
Website, Workflow and Distribution. The browser's Back: [f-a16](#fn-f-a16).

<a id="fn-td18"></a>
**td18** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (Rule 2; A13; OPS three runs): a role saved with one option changed
went to the very end of the list in 5 of 25 saves on OJS, 1 of 38 on OMP and
1 of 43 on OPS, there below six created roles, and kept its place in the
others. "OK" with nothing changed and a stage box pressed in the list moved
nothing. When "Author" moved (OJS), "Contributor's role", "Submit As" and
"Invite to a role" listed it last as well, and the first two opened with
"Translator" chosen. A role on two pages: [f-a13](#fn-f-a13).

<a id="fn-td19"></a>
**td19** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (Settings bullet 3): the setting ticked on a new context made on
screen. Unticked, the box was absent from "Edit" and from "Create New Role"
at every level. After "OK" in "Section editor" ("Series editor",
"Moderator") and in "Author" and the setting ticked again, the first was
ticked still and "Author" was not; a role made meanwhile was unticked.

<a id="fn-td20"></a>
**td20** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (Fields, the role window; A7): "ZZQ" stood on none of the "Roles" list,
"Assign", "Participants", the "Users" list, a user's edit page, "Invite to a
role", "Notify", Statistics › Users, the dashboard, "Editorial Masthead",
the contributors list and form, a member's Profile › "Roles", dashboard and
workflow. The file of Tools › "Users XML Plugin" › "Export Users" (OJS, OMP)
carried it; a preprint server has no such plugin.

<a id="fn-td21"></a>
**td21** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs
(Fields, the level table). "Create New Role" as it opens, and "Reader" chosen
right after "Reviewer" (OJS, OMP): "Stage Assignment" on screen with its boxes
greyed, shrinking, at 50 to 400 ms, gone at 700 ms and at two seconds.
"Reviewer" on a preprint server and a manager-level role's "Edit", the manager
role's included: hidden once settled, so "Reader" chosen after "Reviewer" on
OPS found it hidden already.

<a id="fn-f-a2"></a>
**f-a2** — Live-probed 2026-09-19 (the Production stage's claim check, all
three apps). Cause: the registries (manager group without `stages` on OJS
and OMP, `5` on OPS); the stage filter's `withStageIds()` reads the same
rows. Filter half: [j](#fn-j). Live-probed 2026-09-26: [j](#fn-j).
Live-probed 2026-12-31 on `stable-3_5_0`, two runs: the same (OPS's row and
filter as [j](#fn-j) has them); "Assign" with "Journal editor" ("Press
editor") chosen listed that role's holders, and nobody who was a Journal
Manager (Press Manager) alone.
Issue report: [pkp-e2e#439](https://github.com/pkp/e2e/issues/439) ([docs/issues/U54-A2-manager-role-row-shows-no-stage.md](../../../../docs/issues/U54-A2-manager-role-row-shows-no-stage.md)).

<a id="fn-f-a3"></a>
**f-a3** — `UserGroupForm::execute()` with `getAlwaysActiveStages()`
([m](#fn-m)); the Production editor is a manager-level group with stages
`4,5`; an assigned Production editor opens only Copyediting and
Production (live-probed 2026-09-22, the Stage participants claim check,
OJS and OMP); after a save the group holds every stage. Seen once
2026-09-25 as the Production editor offered in "Editorial Assignments"
after its window was saved (OJS). Live-probed 2026-09-26 (Rule 16; OJS and
OMP): the Production editor's row read Copyediting and Production; after
its "Edit" with only "Consider role in masthead list" ticked and "OK" (the
post carrying no stage) it read every stage, on the same page and after a
reload; a section's (OMP: a series') "Editorial Assignments" offered its
members only after the save; its assigned member got "You don't currently
have access to that stage of the workflow." on Submission and Review (OMP:
Internal Review) before and opened them after. "OK" with nothing changed
did the same, and a role created at the manager level arrived with every
stage ticked (all three apps; OPS its one box). The only notice was "Your
changes have been saved.". Live-probed 2026-12-31 on `stable-3_5_0`, OJS and
OMP, two runs: the same; the assigned Production editor, refused Submission
and Review (OMP: both review stages) before the save, opened them after it,
with the submission files, the files for review, the reviewer's name in a
double-anonymous round and "Add Reviewer". "Editorial Assignments" offered
the role after the save in one run each.
Issue report: [pkp-e2e#433](https://github.com/pkp/e2e/issues/433) ([docs/issues/U54-A3-manager-level-role-save-ticks-every-stage.md](../../../../docs/issues/U54-A3-manager-level-role-save-ticks-every-stage.md)).

<a id="fn-f-a4"></a>
**f-a4** — `settings.roles.removeText` against `removeUserGroup()`
([q](#fn-q)): no path deletes a group that has assignments, and
`isDefault` groups are never deleted. Live-probed 2026-09-26, and
2026-12-31 on `stable-3_5_0`: [q](#fn-q).
Issue report: [pkp-e2e#440](https://github.com/pkp/e2e/issues/440) ([docs/issues/U54-A4-role-remove-warning-promises-deletion.md](../../../../docs/issues/U54-A4-role-remove-warning-promises-deletion.md)).

<a id="fn-f-a6"></a>
**f-a6** — `$userGroup->userUserGroups()->count()` counts every
`user_user_groups` row of the group, ended ones included ([q](#fn-q));
ended assignments feed "Editorial History" (the *Journal identity & about
pages* spec's Rule 16). Live-probed 2026-09-26 (all three apps): a created
role whose only member had ended was refused with "Currently 1 user(s)",
one with a current and a past member with "Currently 2 user(s)". Live-probed
2026-12-31 on `stable-3_5_0`, all three apps, two runs: the same, and
"Currently 2 user(s)" for one person whose role had ended and who had been
given it again.

<a id="fn-f-a7"></a>
**f-a7** — `abbrev` is required by `UserGroupForm` and stored; no
template or page component of the three apps or the ui-library prints a
group's abbreviation, though the lists of users the pages fetch carry it
(`PKP\user\Repository`). Live-probed 2026-09-26 (all three apps): the
"Edit" windows filled the box ("CE", "SecE", "AcqE", "MOD", "EBM"); the
seeded created roles' abbreviations appeared in no text of the "Users"
list, "Editorial Masthead", a member's Profile › Roles, the Participants
panels or any other page visited. Live-probed 2026-12-31 on `stable-3_5_0`,
the "Export Users" file included: note [td20](#fn-td20).

<a id="fn-f-a8"></a>
**f-a8** — `selectStatusCell.tpl` renders each box as a bare `<input
type="checkbox" id="select-cell-…">` with no `<label>`, `aria-label` or
`title`. Live-probed 2026-09-26 (Fields; all three apps): every box of the
list's fourth row had none of the three. Live-probed 2026-12-31 on
`stable-3_5_0`, all three apps, two runs: every stage box a checkbox with an
empty name, the headings `th scope=col`, the role's cell a plain `td`; Tab and
the space bar reached a box and set it; the plugins list's boxes and, on
"Languages", the boxes and the round "Primary locale" and "Default" buttons
nameless too. Code: the plugins list's "Enabled" boxes and the language boxes
come from the same `selectStatusCell.tpl`, the two round buttons from a
sibling template.
Issue report: [pkp-e2e#441](https://github.com/pkp/e2e/issues/441) ([docs/issues/U54-A8-role-stage-boxes-unnamed.md](../../../../docs/issues/U54-A8-role-stage-boxes-unnamed.md)).

<a id="fn-f-a9"></a>
**f-a9** — The two lists sit in `userGroupsGridFilter.tpl`'s form
(`#userGroupSearchForm`), which the header's "Search" link shows and hides
and which is hidden again after each choice submits it. The page is written to
keep them open, and did until pkp-lib moved to jQuery 3 in 2018 (code).
Live-probed 2026-09-26, and 2026-12-31 on `stable-3_5_0`: [d](#fn-d); changing
"Items per page:" with the lists open hid them too.
Issue report: [pkp-e2e#442](https://github.com/pkp/e2e/issues/442) ([docs/issues/U54-A9-roles-filter-lists-hide-after-choice.md](../../../../docs/issues/U54-A9-roles-filter-lists-hide-after-choice.md)).

<a id="fn-f-a10"></a>
**f-a10** — The window's own check refuses only an empty box; the server's
check ([l](#fn-l)) refuses the spaces and answers with the form again,
shown under "Errors occurred processing this form" with the language name.
Live-probed 2026-09-26 (Rule 15b; all three apps): `update-user-group`
answered 200 with the refused form, the window stayed open with the notice
quoted in Rule 15b and no message under the boxes, and the page logged the
script error "Failed to execute 'appendChild' on 'Node': Unexpected token
','" on `management/settings/access`.
Walked 2026-10-02 (Rule 15b; all three apps, on `stable-3_5_0` too; the
issue report below): the refused form is drawn after
`readInputData()`, not `UserGroupForm::initData()`, which alone sets
`stages`, `roleForbiddenStagesJSON`, `userGroupId` and an existing role's
`roleId`. The template prints `roleForbiddenStagesJSON: ,`, the inline
script fails, `UserGroupFormHandler` is never attached, and the second
"OK" is a plain form post to `update-user-group`, whose JSON answer the
browser shows as the page. "Create New Role" at "Assistant" with
"Copyediting" ("Production" on OPS) ticked and "Role Name" of three
spaces, then "u54g role": the second post carried no `assignedStages[]`,
the page read
`{"status":true,"content":"","elementId":"0","events":[…]}`, and the
role was stored with no stage (all three apps; on `stable-3_5_0` read on
OJS).
"Copyeditor" ("Author" on OPS) "Edit" with "Abbreviation" of three
spaces: the refused window's level read "Journal Manager" ("Press
Manager", "Manager"); the second "OK" showed the window's markup as text
(`{"status":true,"content":"<script …`), refused as a new role without a
level, and "Copyeditor" stayed unchanged with no role added.
Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two runs (Rule
15b): the same notice, script error and page of code. Under the heading
"Stage Assignment" stood neither a box nor "You need to define a stage to
assign to."; every "Role Options" box was open, and choosing another
"Permission level" changed none. "Cancel" did nothing; the arrow and the
Escape key closed the window with no question. With French as the primary
language the notice read "(French)".
Issue report: [pkp-e2e#435](https://github.com/pkp/e2e/issues/435) ([docs/issues/U54-A10-role-name-of-spaces-breaks-window.md](../../../../docs/issues/U54-A10-role-name-of-spaces-breaks-window.md)).

<a id="fn-f-a11"></a>
**f-a11** — The greyed box is the window's guard alone ([o](#fn-o)): a
disabled box is not posted, and `UserGroupForm::execute()` stores what is
posted, so the role is saved with `permitSettings` off. Live-probed
2026-09-26 (Rule 18; Actors row 7): the only holder of "Journal editor"
("Press editor"; OJS, OMP) and the only holder of a created manager-level
role (all three apps) opened the role's "Edit", saw the box ticked and
greyed and pressed "OK" with nothing changed ("Your changes have been
saved."; the post carried no `permitSettings`); Users & Roles then
answered "The current role does not have access to this operation." on a
reload and in a fresh sign-in, and the Journal Manager's "Edit" of the
role showed the box unticked and open. Live-probed 2026-12-25 and, two
runs, 2026-12-29 on `stable-3_5_0` (all three apps; the About pages spec's
note [f-a15](U07-journal-identity-and-about-pages.md#fn-f-a15);
`shared/playwright/checks/U54/I1229/i1229.js`): "Edit" on the installed
manager role's row, nothing changed, "OK": "Your changes have been
saved.", the alert "Access denied.", and every manager with no second such
role without "Settings"; on OJS and OMP an Editor and a manager who is
also an Editor still opened the pages, and the Editor found the box
unticked and open, ticked it, pressed "OK" and the managers had the pages
back; `admin`, holding the manager role there, gave them back the same
way, on OPS too. Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs: the same, a second holder getting no notice, dialog or email. `admin`
enrolled as a manager saw the box ticked and greyed on the manager role;
"OK" stored it unticked with no alert, `admin`'s Settings pages opened and the
managers' did not, and `admin` ticked it back. With no role there `admin`
found the box open and ticked it back, on OMP and OPS from the page at
`{journal}/management/access`. The holder of a created manager-level role
gave the pages back on OPS, an Editor on OJS and OMP; a Production Editor was
seen with the box open, "OK" not pressed.
Issue report: [pkp-e2e#434](https://github.com/pkp/e2e/issues/434) ([docs/issues/U54-A11-own-role-ok-removes-settings-access.md](../../../../docs/issues/U54-A11-own-role-ok-removes-settings-access.md)).

<a id="fn-f-a13"></a>
**f-a13** — `loadData()` sets no order ([b](#fn-b)), on OJS, OMP and
OPS alike (one lib/pkp handler), and each page is its own query,
`UserGroup::withContextIds()` with `offset()->limit()` and no `orderBy`,
so two page reads follow the rows' storage order at their own moment;
PostgreSQL rewrites an updated row wherever it has room. Live-probed
2026-12-31 on `stable-3_5_0` (Rule 2): 5 of 25 saves moved the role on OJS, 1
of 38 on OMP, 1 of 43 on OPS, to the very end each time (note
[td18](#fn-td18)). The same day (Rule 4), with a second manager saving a role
between the reading of page 1 and page 2, one role stood on both pages and
another on neither, on OJS in both runs ("Guest editor", "Copyeditor" saved)
and on OPS in one ("Author"); a reload listed each once. Live-probed
2026-09-26 (Rule 2; all three apps): in the first OJS run of the role
window's check, two created roles were listed above "Journal manager"; in
every later run on the three apps created roles were listed at the end. Test run 2026-09-26 (Rule 2; OPS,
scenario 1): a new server with nothing saved on it listed "Author",
"Reader", "Editorial Board Member", "Preprint Server manager", "Moderator"
("1 - 5 of 5 items"); the next run's new server listed the table's order,
as the OJS and OMP runs of the same day did. Where a new row is stored:
each save is a new database connection, whose INSERT goes to a page
PostgreSQL's free space map offers, and once contexts and roles have been
removed and saved role windows rewritten, that is often an earlier page
than the context's own rows. Test runs 2026-09-28 (Rule 2; OJS scenario 3,
six CI runs, each on a fresh database): the first attempt, at the same
position in the run each time, listed the "Data editor" just made as the
first row, above the 18 installed roles; the retry on a new journal listed
it last. Test run 2026-09-29 (OJS scenario 3): with the journal's other
rows rewritten after the new role's, it came first in 10 of 10 runs;
without that, one new journal in about eighty listed its created role
first on the local fleet.
Issue report: [pkp-e2e#437](https://github.com/pkp/e2e/issues/437) ([docs/issues/U54-A13-roles-list-order-moves-and-pages-repeat.md](../../../../docs/issues/U54-A13-roles-list-order-moves-and-pages-repeat.md)).

<a id="fn-f-a14"></a>
**f-a14** — Test run 2026-09-26 (Side effects; scenario 4; all three
apps): after "Editorial Board Member"'s "Edit", "Role Name" replaced with
Advisory Board and "OK", the "Roles" tab read "Your changes have been
saved.", an "Advisory Board" row and no "Editorial Board Member" row; the
"Users" tab of the same page, opened without a reload, read "Editorial
Board Member" in Quinn Ashdown's "Roles" cell throughout ten seconds of
reads; after a reload the cell read "Advisory Board". The suites read the
tab after a reload. Live-probed 2026-12-31 on `stable-3_5_0`, all three apps,
two runs: the same, "Invitations" and the "Current Roles" line of "Disable
User" keeping the old name too, read at once and after ten seconds; a search
in "Users" then listed the member with the new name, "Invitations" still with
the old; a reload corrected all three.
Issue report: [pkp-e2e#438](https://github.com/pkp/e2e/issues/438) ([docs/issues/U54-A14-users-tab-keeps-renamed-role-old-name.md](../../../../docs/issues/U54-A14-users-tab-keeps-renamed-role-old-name.md)).

<a id="fn-f-a16"></a>
**f-a16** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs, in Chromium only (Rules 1, 23): "Users must be registered and log in to
view the journal site." ("…the press site.", "…the server site.") ticked and
"The Journal Manager will register all user accounts. …" chosen, another
entry of the side menu pressed, then the browser's Back. The tab showed both
changes; "Save" answered 200 with "Saved", its request carrying the stored
values (`restrictSiteAccess=false`, `disableUserReg=false`) and not those on
the screen, which stayed; the tab opened afresh showed the old ones. Driven on
this version alone.

<a id="fn-f-a17"></a>
**f-a17** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (Rules 3c, 4, 21), ten rows per page, OPS with created roles added. The
"Author" level and a stage chosen on page 2: "No Items", the count lines as
quoted, no page links and no "Items per page:"; a switch of tab and back the
same; the "All …" entry brought back page 2 of the whole list; a reload, page
1. The same choices from page 1 listed the roles. On OMP "Production" showed
its eleventh role alone, "11 - 11 of 11 items". "Remove" of the last page's
only role, and the filtered stage's box unticked on it: "No Items" over "21 -
20 of 20 items" with page links, or "11 - 10 of 10 items" with none. Code:
`PagingFeature.js` sends the page the list stands on with each fetch, and goes
back to page 1 only when "Items per page:" changes. Driven on this version
alone.

<a id="fn-f-a18"></a>
**f-a18** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (Rules 8, 14, 20, 21), two Journal Managers in two browsers on one list.
A box the other had ticked: 500 on
`POST …/user-group-grid/assign-stage`, no notice, the box greyed and unticked
and sending nothing more; ticked after a reload. A box the other had
unticked: "{role} role unassigned from {stage} stage." and the box cleared. A
role the other had removed: 500 on `POST …/unassign-stage`; 500 on
`GET …/edit-user-group`, sent twice; 500 on `POST …/remove-user-group`, a
second "OK" sending nothing, the row still listed after "Cancel" and gone
after a reload. Code: `_toggleAssignment()` creates the stage row with no
check for one already there, against the unique index
`user_group_stage_unique`. Control: on a list opened afresh all three work.
Driven on this version alone.

<a id="fn-f-a19"></a>
**f-a19** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (Settings bullet 2), French ticked under "Forms" and English the primary
language: a new Assistant-level role with an English name and spaces in the
French "Role Name" and "Abbreviation" answered "Your changes have been
saved.". The English list showed its English name, the French list an empty
name cell; a role with the French boxes left empty showed its English name
there. Code: `FormValidatorLocale` checks the primary language alone
([l](#fn-l)). Driven on this version alone.

<a id="fn-f-a20"></a>
**f-a20** — Live-probed 2026-12-31 on `stable-3_5_0`, all three apps, two
runs (Rule 17): a name typed and, the caret still in its box, Escape or a
press on the shaded page: no question, the window closed; the next entry of
the side menu raised the browser's leave-page question (`beforeunload`), also
after a wait. After "Cancel" with the caret in the box or out of it, after the
arrow's or Escape's question answered with "OK", and after Escape with nothing
typed, none came. Driven on this version alone.

<a id="fn-f-omp1"></a>
**f-omp1** — OMP's `locale/fr_CA/submission.po` leaves
`workflow.review.externalReview` empty, so the column heading prints the
key ([b](#fn-b)). Live-probed 2026-09-26 (Fields; all three apps, French
as a UI language): the press's columns read "Soumission", "Évaluation
interne", "##workflow.review.externalReview##", "Révision", "Production";
OJS printed French headings throughout. Live-probed 2026-12-31 on
`stable-3_5_0`: the same.

<a id="fn-f-ops1"></a>
**f-ops1** — OPS `UserAccessForm` posts `restrictPreprintAccess`, but
`ops/schemas/context.json` has no such property:
`PKPBaseController::convertStringsToSchema()` skips it and
`SchemaDAO::updateObject()` stores only schema properties, so the value is
dropped while the save answers success; no OPS code reads it. OJS and OMP
declare `restrictArticleAccess` / `restrictMonographAccess` in their
schemas and read them ([t](#fn-t)). OPS has no check that would send
signed-out visitors to the Login page even if the box were stored (code).
Live-probed 2026-09-26 (OPS1; Rule 23;
all three apps): on OPS the box ticked and saved read "Saved" and was
unticked after a reload, the context held no `restrictPreprintAccess`
value, and a signed-out visitor opened and downloaded a posted preprint's
"PDF" galley; on OJS and OMP the box was kept and applied ([t](#fn-t)).
Live-probed 2026-12-31 on `stable-3_5_0`, two runs: the same, for a PDF and an
HTML galley; the box stayed ticked beside "Saved" until the reload.
Issue report: [pkp-e2e#436](https://github.com/pkp/e2e/issues/436) ([docs/issues/U54-OPS1-ops-open-access-sign-in-box-not-kept.md](../../../../docs/issues/U54-OPS1-ops-open-access-sign-in-box-not-kept.md)).

<a id="fn-f-ops2"></a>
**f-ops2** — `Application::getRoleNames(true)` is lib/pkp's, not
overridden in OPS, so `ROLE_ID_REVIEWER` "Reviewer" is offered;
`getForbiddenStages(ROLE_ID_REVIEWER)` forbids Production, OPS's only
stage. OPS's locale has none of `user.reviewerPrompt`,
`user.reviewerPrompt.optin` and `user.reviewerPrompt.userGroup`, which OJS
and OMP define; the shared `userRegister.tpl` prints the second for a
single self-registering Reviewer-level role, the first and the third for
two or more. Live-probed 2026-09-26 (OPS2; Rules 3, 7; all three apps): on
OPS "Create New Role" and the level filter ("All Permission Levels,
Manager, Moderator, Assistant, Author, Reviewer") offered "Reviewer"; the
filter's "Reviewer" left no row; choosing it in the window hid "Stage
Assignment", and the saved role's one "Production" box was greyed and
unticked; with self-registration ticked, the server's Register page showed
a box labelled "##user.reviewerPrompt.optin##" below the privacy and
notification boxes, with "Reviewing interests" under it; on OJS and OMP
"Reviewer" opened only the review column(s). Where such a role's holder
lands was driven 2026-12-29 on `stable-3_5_0`:
[Reviewer's review](U28-reviewers-review.md#ops1), its OPS1. Live-probed
2026-12-31 on `stable-3_5_0`, two runs: the same; the filter read "No Items"
over "0 - 0 of 0 items"; the holder alone, with "Author" and with "Reader"
landed on "undefined (0)" under "Error", and with "Moderator" too on the
editorial dashboard. Two such roles on the Register page: note
[td15](#fn-td15).

<a id="fn-f-ops3"></a>
**f-ops3** — OPS's `locale/fr_CA/locale.po` translates
`user.role.subEditor` (English "Moderator") as "Éditeur-trice de série", a
press's word ([b](#fn-b)). Live-probed 2026-09-26 (Fields; all three apps,
French as a UI language): the "Permission level" cells read
"Administrateur-trice du serveur" and "Éditeur-trice de série" on the
manager and Moderator rows. Live-probed 2026-12-31 on `stable-3_5_0`, two
runs: "Éditeur-trice de série" in the column, the filter, the window's list
and Statistics › Users, "Editor de series" in the same places in Spanish. That
no other language is affected rests on the language files: the other
translations name the Moderator (read 2026-10-02; Brazilian Portuguese
"Moderator da Série" on 2026-12-31).
Issue report: [pkp-e2e#443](https://github.com/pkp/e2e/issues/443) ([docs/issues/U54-OPS3-ops-french-moderator-reads-series-editor.md](../../../../docs/issues/U54-OPS3-ops-french-moderator-reads-series-editor.md)).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Users & Roles page, the "Roles" and "Site Access Options" tabs (hosted in the page the *Users management* spec owns) | Settings › Users & Roles (`{journal}/management/settings/access`) | VUE-013 |
| Settings dispatchers (riders; homed with *Journal identity & about pages*) | `ManagementHandler` `settings` / `access`, each app's `SettingsHandler`, `SettingsPage.vue` | ROUTE-017, ROUTE-042, ROUTE-063, ROUTE-078, VUE-022 |
| The roles list | "Roles" tab (`$$$call$$$/grid/settings/roles/user-group-grid/fetch-grid`) | GRID-048 |
| "Create New Role" | the list's top right (`add-user-group`, saved by `update-user-group`) | AFFM-109 |
| A row's "Edit" | the row's "Settings" arrow (`edit-user-group`) | AFFM-110 |
| A row's "Remove" | the row's "Settings" arrow (`remove-user-group`) | AFFM-111 |
| The stage boxes | each stage column (`assign-stage`, `unassign-stage`) | AFFM-112 |
| Filters and paging | above and under the list | AFFM-113 |
| "Site Access Options" form | the tab (`PUT {journal}/api/v1/contexts/{id}`) | AFFM-116 |
| The role record | `lib/pkp/schemas/userGroup.json` | SET-028 |

Dead pieces recorded in `docs/tracking/UNASSIGNED.md` (item 35): the
grid's `fetchCategory` operation, the form's unreachable role-level and
stage validators.

## Reference — code anchors

- **Page**: `lib/pkp/pages/management/ManagementHandler.php` (`access()`);
  `lib/pkp/templates/management/access.tpl`;
  `lib/ui-library/src/components/Container/AccessPage.vue`; each app's
  `pages/management/SettingsHandler.php`.
- **Roles list**: `lib/pkp/controllers/grid/settings/roles/UserGroupGridHandler.php`,
  `UserGroupGridRow.php`, `UserGroupGridCellProvider.php`;
  `lib/pkp/templates/controllers/grid/settings/roles/userGroupsGridFilter.tpl`;
  `lib/pkp/templates/controllers/grid/common/cell/selectStatusCell.tpl`;
  `lib/pkp/classes/controllers/grid/GridHandler.php`,
  `feature/PagingFeature.php`, `feature/GeneralPagingFeature.php`;
  `lib/pkp/classes/core/SettingsBuilder.php` (the rows' keys);
  `lib/pkp/js/controllers/grid/GridHandler.js`,
  `lib/pkp/js/classes/features/PagingFeature.js`.
- **Role window**: `lib/pkp/controllers/grid/settings/roles/form/UserGroupForm.php`;
  `lib/pkp/templates/controllers/grid/settings/roles/form/userGroupForm.tpl`;
  `lib/pkp/js/controllers/grid/settings/roles/form/UserGroupFormHandler.js`.
- **Roles data**: `lib/pkp/classes/userGroup/UserGroup.php`,
  `Repository.php`, `relationships/UserGroupStage.php`;
  `lib/pkp/classes/security/RoleDAO.php` (`getForbiddenStages()`,
  `getAlwaysActiveStages()`); `lib/pkp/classes/workflow/WorkflowStageDAO.php`;
  each app's `registry/userGroups.xml` and `classes/core/Application.php`
  (`getApplicationStages()`, OJS `getRoleNames()`);
  `lib/pkp/schemas/userGroup.json`.
- **What the roles change elsewhere**: `lib/pkp/classes/publication/PKPPublication.php`
  (`getAuthorString()`); `lib/pkp/pages/submission/PKPSubmissionHandler.php`
  and OPS `pages/submission/SubmissionHandler.php`
  (`getSubmitUserGroups()`);
  `lib/pkp/templates/frontend/pages/userRegister.tpl`.
- **Site Access Options**: `lib/pkp/classes/components/forms/context/PKPUserAccessForm.php`;
  each app's `classes/components/forms/context/UserAccessForm.php` and
  `schemas/context.json`; `lib/pkp/classes/security/authorization/RestrictedSiteAccessPolicy.php`;
  OJS `pages/article/ArticleHandler.php`; OMP `pages/catalog/CatalogBookHandler.php`.
