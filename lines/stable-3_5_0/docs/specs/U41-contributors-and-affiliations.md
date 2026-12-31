---
name: contributors-and-affiliations
status: verified
---

# Contributors & affiliations

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Every publication carries a list of **contributors**: the people credited
as its authors. This feature is how that list is maintained and shown. The
submitting author builds the list while submitting. The editorial team
maintains it in the workflow's Publication area. Readers see it on the
published item's pages. Each contributor has a name, contact details, one
**contributor role**, and any number of **affiliations**. The contributor
role is a label such as "Author" or "Translator". The roles on offer are
the journal's own Author-level roles, kept with its other roles under
Settings › Users & Roles
(*[Roles configuration](U54-roles-configuration.md)*). An affiliation is an
institution, either picked from the ROR registry (the public Research
Organization Registry) or typed by hand. An entry picked from the registry
carries the **ROR mark**, the registry's logo. One contributor per
publication is its **primary contact**. <sup>a</sup> <sup>e</sup>

## Actors & permissions

**Editing rights follow the publication, not this screen.** The
contributors list is editable by exactly the people who may edit the
submission's publication metadata at that moment. That gate, and the locks
it applies once a version is published, belong to *Publication metadata*
([→ edit gate](U40-publication-metadata.md#edit-gate)). A published
version's Contributors page shows the same line above the list as the
other publication pages. For everyone but the submission's Author, those
who may not edit included, it reads "Warning: This version has been
published. Editing it may impact the published content."; for the Author,
"This version has been published and can not be edited." ("This version
has been posted and can not be edited." on a preprint server). A scheduled
version shows neither line, and its Author cannot edit it either. When the
viewer may not edit, the list is read-only. The rows and the "Preview"
button remain. Every other control is absent entirely: "Order", "Add
Contributor" and all row actions (Rule 9). On an unfinished draft the
wizard's Contributors step is always editable, for the author and for the
others who may open it (the table below). <sup>a</sup> <sup>b</sup>
<sup>v1</sup>

| Action | Who may — and when |
|--------|--------------------|
| **See the Contributors list (workflow)** | • Journal Manager, Editor, Production Editor, Site Administrator, assigned Section Editors, Guest Editors and Assistants, and the submission's Author: while the Publication area shows for them ([→ the Publication tabs](U24-workflow-screen-and-stage-access.md#publication-tabs)). An assigned Copyeditor, for one, has it at Copyediting, and not at Submission or in Production. Whoever has the Publication area has the "Contributors" entry (Rule 2). Which roles reach the workflow screen at all is the workflow screen's own rule ([→ stage access](U24-workflow-screen-and-stage-access.md#stage-access)). <sup>a</sup> <sup>v1</sup> |
| **Add / edit / delete / reorder contributors, set the primary contact** | • Journal Manager, Editor, Production Editor and Site Administrator: always, unless they are on the submission in another role ([→ stage access](U24-workflow-screen-and-stage-access.md#stage-access)). As its Copyeditor the list is read-only until the "Permissions" box of that assignment is ticked, as only its Author it is the Author's list, and as its reviewer there is no Publication area<br>• a Section Editor, Guest Editor or Assistant: while their assignment to the submission has the "Permissions" box ([Stage participants](U35-stage-participants.md#boxes)), on a published version too. At the install defaults a Section Editor's has it; a Guest Editor's and an Assistant's have not<br>• the submitting author on a preprint server: until the preprint is posted, since an Author's assignment there has the box by default [OPS1](#ops1)<br>• the submitting author on a journal or press: not at the defaults; the list is read-only for them until someone ticks the "Permissions" box on their assignment<br>• publishing takes the right from the Author in every application: it unticks that box, and after "Unpublish" ("Unpost" on a preprint server) the list stays read-only until someone ticks it again. While any version is published or scheduled, a tick changes nothing for the Author (*[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*, its Rule 8a)<br>• everyone else sees the read-only list (Rule 9). The gate itself: [→ edit gate](U40-publication-metadata.md#edit-gate). <sup>b</sup> <sup>v1</sup> |
| **Edit contributors while submitting (wizard)** | • the submitting author<br>• a Journal Manager, Editor or Site Administrator who opens the author's unfinished draft, in the wizard or in the workflow<br>• a Section Editor or another Author who opens the draft's wizard gets the access-denied page.<br>The Contributors step is always present, and always editable for whoever may open it. The step's place in the flow and its submit gates belong to the *[Submission wizard](U21-submission-wizard.md)*. <sup>i</sup> <sup>v1</sup> |
| **Manage the journal's contributor roles** | • whoever may open Settings › Users & Roles › "Roles": Journal Manager, Editor, Production Editor and Site Administrator (Rule 12). The screen and its access belong to *[Roles configuration](U54-roles-configuration.md)*.<br>• an assigned Section Editor who opens that screen gets the access-denied page. <sup>e</sup> <sup>v9</sup> |
| **See contributors on reader pages** | • any reader, on a published item's landing page and in the listing pages' author lines (Rules 14–15). <sup>h</sup> |
| **Require competing-interest statements** | • Journal Manager, Editor, Production Editor, and a Site Administrator working in the journal, on the workflow settings' Metadata screen (Settings that modify behavior). <sup>j</sup> |

## Fields & validation

"Add Contributor" and a row's "Edit" open the same side panel with the
fields below, in this order. A contributor is always a person: the form has
no other kind. Fields marked *multilingual* follow the language-bar
behavior of the other publication forms (see
*[Publication metadata](U40-publication-metadata.md)*). Only the submission
language's copy is ever required. A save with a required field missing
never leaves the form. **"This field is required."** appears in red under
the field. The form's foot shows **"Please correct one error."**, or
**"Please correct {n} errors."** when there are several, with a **"Jump to
next error"** link until every error is fixed: an "Add Contributor" saved
with nothing filled flags three fields, Given Name, Email and Country.
Pressed with the Enter key, "Jump to next error" does not go to the error
⚠ [A37](#a37). The foot also holds a list of the errors that a screen
reader reads and the screen does not show, naming each as "Go to {Field}:
{message}" ("Go to Given Name: This field is required."). After a refused
save, Save stays disabled until no flagged field carries its error;
editing a flagged field clears that field's message alone. The server can
also refuse a save the form itself let through, such as a Given Name of
spaces alone or an Email that is not an address. The same foot then counts
the server's reasons, its screen-reader list names them the same way, and
the page shows "The form was not saved because {n} error(s) were
encountered. Please correct these errors and try again." <sup>c</sup>
<sup>v2</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Given Name** | Yes | Text, multilingual. <sup>v2</sup> |
| **Family Name** | No | Text, multilingual. |
| **Preferred Public Name** | No | Text, multilingual. Guidance: "Please provide the full name as the author should be identified on the published work. Example: Dr. Alan P. Mwandenga". Once saved, it replaces the given and family names on the contributor's row (Rule 3), in the Delete confirmation (Rule 5), in the names assistive technology reads for the ordering arrows (Rule 6), in Preview's "Publication Lists" and "Full" formats (Rule 7) and in the reader pages' credits and author lines (Rules 14–15): a contributor saved as Given Name "Quilla", Family Name "Brandt" and Preferred Public Name "Dr. Ilse Moravec" is listed as "Dr. Ilse Moravec", and the Delete confirmation asks "Are you sure you want to remove Dr. Ilse Moravec as a contributor? …". Preview's "Abbreviated" does not use it ("Brandt et al.", Rule 7). Each language's name counts for that language alone: a page, the workflow's included, shows the Preferred Public Name saved in the language the page is read in, and never one saved in another language, not even the submission's. Without one in that language, the page shows the given and family names saved in it, or the submission language's when it has no given name either. So for Quilla Brandt, whose given and family names and "Dr. Ilse Moravec" are saved in English alone, the English pages read "Dr. Ilse Moravec" and the French ones "Quilla Brandt"; with "Dr. Ilse Moravec" saved in French alone, it is the other way round. On the Contributors page read in a language that has a Preferred Public Name, the given and family names then show only in the "Edit" window. Emptying a language's box and saving brings the given and family names back in that language. <sup>a</sup> <sup>h</sup> <sup>v3</sup> |
| **Email** | Yes | Text; must be an email address. An address longer than 90 characters is not refused: the save fails instead ⚠ [A38](#a38). The label reads "Email" on some installs and "Email address" on others ⚠ [A19](#a19). <sup>c</sup> <sup>v2</sup> |
| **Country** | Yes | Drop-down of countries. The submitting author's auto-created contributor can arrive with no country. Every later edit of that contributor is then refused until one is chosen ⚠ [A16](#a16). <sup>c</sup> <sup>v2</sup> |
| **Homepage URL** | No | Must be a full address: "https://", "http://" and "ftp://" addresses save; "www.example.org" and "example" are refused with "This is not a valid URL." <sup>v2</sup> |
| **ORCID iD** | No | Present only while the journal has ORCID enabled. The field's states, its "Request verification" flow and iD removal are owned by *[ORCID integration](U04-orcid-integration.md)*. |
| **Competing Interests** | Yes, when shown | Rich text, multilingual. Present only when the journal requires competing-interest statements (Settings that modify behavior). Guidance: "Please disclose any competing interests this author may have with the research subject." Saving it empty is stopped as a missing required field (the refusal described above this table). <sup>j</sup> |
| **Bio Statement (e.g., department and rank)** | No | Rich text, multilingual. |
| **Affiliations** | No | The contributor's institution list, any number of entries. Guidance: 'Enter the full name of the institution below, avoiding any acronyms. Select the name from the dropdown and click "Add" to include the affiliation in your profile (e.g. "Simon Fraser University")'. The search box stands under the words "Type the institution name in {language}", but a screen reader announces it without a name ⚠ [A42](#a42). From the first letter the box offers your typed text itself, as a bare label, to record a hand-typed institution. From the fourth letter it adds, below that, suggestions from the public ROR registry, queried as you type, straight from your own browser. Each suggestion shows the institution's name, country, the ROR mark and a link to its registry record.<br>**Picking and adding.** A picked entry shows inside the search box as its name with a cross, named "Remove {text}", and the box takes no typing until the entry is added or removed. "Add" appears only once an entry is picked. Typed text also becomes a picked entry as soon as you leave the box, by Tab or by a click elsewhere, even with suggestions open. An entry picked but not added is dropped when the form is saved, with no message ⚠ [A8](#a8). With two or more metadata languages, "Save" pressed while the cursor is still in the box does nothing the first time ⚠ [A39](#a39). "Add" puts the institution at the end of the list, which has no control to change the order. A later save of the contributor, or a new version, can change the order by itself, on the reader's page too ⚠ [A40](#a40).<br>**A registry-backed entry.** Its identity is fixed. Its row links to the registry record, its name comes from the registry, and its only action is "Remove institution".<br>**A typed entry.** It carries one name box, "Type the institution name in {language}", per language ticked under "Metadata" on the journal's "Languages" tab, and per unticked language that the submission is written in or already holds text in. A screen reader announces those boxes wrongly ⚠ [A10](#a10). It also shows a completeness status: "{count} of {total} languages completed" while incomplete, "All translations available" once every language is filled. The total counts the same languages as the boxes: on a submission with English text alone, a fresh entry reads "1 of 2 languages completed" where the journal takes English and French, and "All translations available" where it takes English alone. The row offers both "Edit institution name" and "Remove institution", behind its expander button, named "Click to edit or delete". While the name boxes are open that button is gone ⚠ [A41](#a41).<br>**A missing name.** A save without the submission language's name is refused with "Please provide affiliation name in the submission primary locale." under the field and "Please correct one error." at the form's foot. The foot's error list, which only a screen reader reads, names that refusal "Go to Affiliations: [object Object]" ⚠ [A7](#a7). A refused "Edit" saves nothing. A refused "Add Contributor" has already added the contributor, without the institution, so the corrected save adds the same contributor a second time ⚠ [A24](#a24). A program's edit that leaves the list out keeps every entry (Rule 4a).<br>**A language no longer taken.** On a submission with no other text in a language that is later unticked under "Metadata" (Settings that modify behavior), a typed entry's name in it loses its box. "Save" in that contributor's "Edit" is then refused, even with nothing changed, and no field shows a reason ⚠ [A28](#a28).<br>**Removing.** "Remove institution" asks "Are you sure?" with "The affiliation {name} will be deleted." (Yes/No).<br>**A failed registry search.** Three failures open an "ROR API Error" dialog, each with its own message: "Too many requests have been sent to the ROR API. Please wait a moment before continuing to search.", "The ROR API service is currently unavailable. Please refresh the page or try again later." or "The ROR API service in this installation is deprecated. Please contact your system administrator." Any other failure, no connection among them, shows a dialog titled "Error": "An unexpected error has occurred. Please reload the page and try again." Each is dismissed with "OK". The text just searched is then left picked in the box as a typed entry, and the box takes no typing until that entry's "Remove {text}" is pressed. Registry suggestions do not come back after the dialog. They stay off until the Edit panel is closed and reopened, whatever the dialog's own advice says ⚠ [A11](#a11). Hand-typed entry keeps working throughout. <sup>d</sup> <sup>v4</sup> |
| **Contributor's role** | Yes, when shown | One radio button per Author-level role of the journal (Rule 11), so a contributor holds exactly one role. The first role is already chosen on "Add Contributor", so the field is never empty. Which role stands first can change after a manager saves a role's window ⚠ [A43](#a43). When the journal has a single Author-level role, as a new preprint server does, the field is absent and every contributor gets that role. <sup>c</sup> <sup>v5</sup> |
| **Publication Lists** | No | One checkbox, ticked by default: "Include this contributor when identifying authors in lists of publications." (Rule 8, and its limits in practice, ⚠ [A3](#a3)). |
| **Volume Editor** {OMP} | No | One checkbox, last in the form: "Identify this contributor as the editor of this volume." It is there only on an Edited Volume, and only in the submission wizard. After submission it is nowhere: the workflow's form does not offer it, to the Press Manager or on a new version either, and a save there keeps what the wizard stored. So the box has to be ticked before submitting. An Edited Volume submitted without a tick credits every contributor (Rule 14), and a contributor added in the workflow can never be credited as a volume editor. The Author's own entry, whose box has never been ticked, cannot be saved in the wizard until it is ([Submission wizard](U21-submission-wizard.md#edited-volume-contributor)). What the tick does on the book's page is Rule 14. <sup>c</sup> <sup>v6</sup> |
| **CRediT Roles** {OJS OPS} | No | Fourteen checkboxes, last in the form: "Please select the contributor's roles according to the NISO CRediT list." Present only while the "CRediT Plugin" is ticked, which it is not on a new journal (Settings that modify behavior). <sup>q</sup> |

## Rules & state

1. **One list per publication version.** Each version carries its own
   copy of the contributors list. Creating a new version copies every
   contributor onto the new version, including order, role, affiliations
   and the primary-contact choice. Only the order of one contributor's own
   institutions can change on the way ([A40](#a40)). The copy can then be
   edited independently. Creating versions belongs to
   *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*. <sup>g</sup>
   <sup>v7</sup>
2. **Where it lives.** The workflow screen's Publication area is titled
   "Preprint" on a preprint server. It carries a **"Contributors"** entry,
   second in the list right after "Title & Abstract". Whoever sees the
   Publication area has the entry, and no setting removes it. It opens the
   contributors list: the heading "Contributors", with **"Order"**,
   **"Preview"** and **"Add Contributor"** above the rows. <sup>a</sup>
   <sup>v1</sup>
3. **The row.** Each contributor's row shows their Preferred Public Name
   or their given and family names (Fields "Preferred Public Name" says
   which), and one badge naming their contributor role ("Author",
   "Translator", …). The badge shows whatever the role's "Show role title
   in contributor list" says (Rule 11). The primary contact's row adds a
   **"Primary Contact"** badge; other rows offer
   **"Set Primary Contact"** instead. Each row ends with **"Edit"** and
   **"Delete"**. The row never shows the contributor's affiliations,
   although the list reserves a line under the name for exactly that
   ⚠ [A1](#a1). <sup>a</sup> <sup>v8</sup>
4. **Add and edit.** "Add Contributor" opens the side panel described in
   Fields & validation. "Edit" opens the same panel prefilled. Saving
   closes the panel, updates the row in place, and refreshes the preview
   formats (Rule 7). <sup>c</sup> <sup>v2</sup>

   "Close" at the panel's top shuts the panel at once, with no question
   and no notice, and saves nothing: after a reload the list shows the
   contributors as they were before the panel opened. A click on the
   darkened page beside the panel, a reload and the browser's Back lose
   what was typed the same way. So does the Escape key, with two
   exceptions. With the cursor in "Bio Statement" or another rich-text box
   it does nothing. With text typed in the institution search box the
   first press empties the box and the second shuts the panel. When "Add
   Contributor" was refused for an institution entered by hand with no
   name in the submission's language, the new contributor is already saved
   ([A24](#a24)). <sup>c</sup> <sup>v2</sup> <sup>v4</sup>

   "Save" on a contributor whom someone else has removed since the panel
   opened saves nothing: the notice "The requested resource was not
   found." shows, and the panel stays open with what was typed. After
   "Close" the list still shows that contributor until the page is
   reloaded. Meanwhile that row's own buttons, and "Save Order", fail with
   an "Error" window ⚠ [A45](#a45). When two people have the same
   contributor's "Edit" open, the later "Save" puts back what the other
   changed ⚠ [A44](#a44). <sup>c</sup> <sup>v8</sup>

4a. **Saving through the programming interface.** A program can also
   read and edit a contributor through the install's programming
   interface, with the API key (*[User profile](U03-user-profile.md)*)
   of an account that may edit the list (Actors); the requests are in
   the footnote. The form's "Save" sends the same edit, always with every
   field it shows and the whole list of affiliations, empty when none is
   left; no screen sends the other edits below. <sup>o</sup>
   <sup>v10</sup>
   - **Fields left out.** An edit changes what it sends and keeps what
     it leaves out: one sending only a new given name keeps the family
     name, email, country, role and every affiliation. Affiliations sent
     as an empty list are all removed; resent as read, each is kept.
     Where the journal requires competing-interest statements, an edit
     that leaves the statement out is refused with "A competing interest
     statement is required.", and nothing changes.
   - **An email sent empty.** The edit is refused for the email with "This
     is not a valid string.", "This is not a valid email address." and
     "This field is required.", and nothing changes.
   - **A role that is not Author-level.** An edit naming another of the
     journal's roles, such as "Copyeditor", or a role that does not exist
     is refused with "Missing or invalid user group!", and nothing
     changes.
   - **The record sent back as read.** A contributor read and sent back
     unchanged is refused, and nothing changes ⚠ [A32](#a32). The one
     exception, on a journal and a preprint server, is a contributor
     without an ORCID iD whose verification has been requested. Sent
     without the fields that entry names, the record saves and loses
     nothing.
5. **Delete.** "Delete" opens a confirmation titled "Delete Contributor":
   "Are you sure you want to remove {name} as a contributor? This action
   can not be undone." Its "Delete Contributor" button removes the
   contributor, with their affiliations, permanently. "Cancel" leaves
   everything untouched. The last contributor deletes the same way, with
   no extra warning. The emptied list then shows "No items found." beneath
   the unchanged "Order", "Preview" and "Add Contributor" buttons, and
   Preview's three formats simply show nothing. Deleting the primary
   contact leaves the publication with no primary contact at all, without
   any warning or replacement ⚠ [A2](#a2). A contributor added after that
   does not become the primary contact either, even as the only one on the
   list, until someone presses "Set Primary Contact". <sup>f</sup>
   <sup>v8</sup>
6. **Ordering.** "Order" puts the list in ordering mode. "Preview" and
   "Add Contributor" give way to a **"Cancel"** button, "Order" itself is
   relabeled **"Save Order"**, and each row shows up/down arrows in
   place of its buttons and its "Primary Contact" badge. For
   assistive technology the arrows are named "Increase position of
   {name}" and "Decrease position of {name}". "Save Order" saves the
   sequence everywhere the list appears. "Cancel" restores the order from
   before. A newly added contributor joins at the end of the list, after
   the auto-created submitting author, and that order is the same in the
   panel, the three Preview formats and the reader pages, and stable
   across loads, whether or not "Save Order" has ever been used. Once an
   order has been saved, every list and author string follows it, and
   later additions still join at the end. Pressing "Save" in a
   contributor's "Edit" window, even with nothing changed, leaves that
   contributor in its place: in the list, after a reload, and on the
   published item's page. Two things go wrong here. Rows moved and then
   left without "Save Order" or "Cancel" can stay on screen in the moved
   order, as if it were saved ⚠ [A46](#a46). On a long list "Save Order"
   stores only part of the order ⚠ [A47](#a47). <sup>f</sup> <sup>v7</sup>
7. **Preview: the three display formats.** "Preview" opens "List of
   Contributors" ("Contributors to this publication will be identified in
   the following formats."). It is a two-column table (Format / Display)
   of the strings the rest of the system uses:
   - **"Abbreviated"**: a short author line built from the first
     contributor alone, plus "et al." when there are several. It uses the
     family name, even when the contributor has a Preferred Public Name,
     or the given name when there is no family name. The string is
     therefore never empty while any contributor exists. "First" is the
     first row of the list: the auto-created submitting author until an
     order is saved, then whoever the saved order puts first.
   - **"Publication Lists"**: the Full format below, restricted to
     contributors ticked for publication lists (Rule 8).
   - **"Full"**: every contributor's name (Fields "Preferred Public
     Name" says which) in list order, with the role in parentheses.
     Neighbors who share a role are grouped: their names are joined by
     commas and the role stands once, after the last of them. A
     semicolon separates one group from the next. For example "Daniel
     Barnes, Carlo Corino (Author); Alan Mwandenga (Translator)". Two
     contributors who share a role but have someone of another role
     between them are two groups: "Daniel Barnes (Author); Alan Mwandenga
     (Translator); Carlo Corino (Author)". A role whose "Show role title
     in contributor list" is unticked (Rule 11) prints its names with no
     parentheses. <sup>a</sup> <sup>v8</sup>
8. **The publication-lists tick.** Unticking "Publication Lists" on a
   contributor is meant to keep them out of the author lines on listing
   pages, while the landing page still credits them. In practice the tick
   governs the Preview's "Publication Lists" format everywhere, but among
   the reader-facing listings only a press's honor it: its catalog, home
   page, new releases, series, category and search results. A journal's
   and a preprint server's listings show the unticked contributor anyway
   ([A3](#a3)). "Abbreviated" ignores the tick either way. It is built
   from the first contributor of the full list, even one unticked from
   publication lists, so the two formats can disagree about who leads the
   author line. <sup>a</sup> <sup>h</sup>
9. **Read-only presentation.** Some viewers may not edit the publication
   (Actors & permissions). On a journal or press the submission's own
   Author is such a viewer, and on a preprint server the Author is one
   once the preprint is posted. So is, at the install defaults, an
   assigned Guest Editor on a journal, and an assigned Copyeditor, or any
   other Assistant, on a journal or press, before publication and after
   it. For them the same list shows only the rows, with names and role
   badges, and the "Preview" button. "Order", "Add Contributor" and every
   row action are absent. The "Primary Contact" badge disappears with
   them, so a read-only viewer cannot tell which contributor is the
   primary contact ⚠ [A6](#a6). <sup>b</sup> <sup>v1</sup>
10. **The primary contact.** Exactly one contributor at a time can be the
    version's primary contact. "Set Primary Contact" moves the badge
    immediately, with no confirmation. The submitting author's own
    contributor record arrives as the primary contact, holding the role
    the author submitted in. It is created at "Begin Submission"; a
    submission begun in an editorial role starts with no contributor and
    no primary contact (*[Submission wizard](U21-submission-wizard.md)*,
    its Rule 5). Readers never see the choice: no reader page marks any
    author as a contact. A publication can be left with no primary contact
    ([A2](#a2)). <sup>b</sup> <sup>g</sup>
11. **Contributor roles are the journal's Author-level roles.** The
    contributor form offers every role of the journal whose "Permission
    level" is "Author" on Settings › Users & Roles › "Roles". A new
    journal has two, "Author" and "Translator". A new press has four:
    "Author", "Volume editor", "Chapter Author" and "Translator". A new
    preprint server has "Author" alone. Each arrives named in every
    language installed on the site, in French "Auteur-e",
    "Traducteur-trice", "Auteur du chapitre" and "Rédacteur/Rédactrice en
    chef du volume". The role's window there has the option **"Show role
    title in contributor list"**: ticked, the role's name is printed
    beside the contributor in the author lines (Rules 7, 15) and on a
    journal's article page (Rule 14); unticked, it is left out of both.
    It is ticked on the roles a new journal starts with and unticked in
    the window that creates a new role. <sup>e</sup> <sup>v9</sup>
12. **Where the roles are kept.** The journal has no separate screen for
    contributor roles. A manager adds one with "Create New Role" on
    Settings › Users & Roles › "Roles", choosing "Author" as its
    "Permission level", and renames one with the row's "Edit". The new
    role is then one more choice under "Contributor's role", and a new
    name shows on the contributor rows, in the form and on the reader
    pages at once, for contributors who already hold the role too. That
    screen, its window and its rules belong to
    *[Roles configuration](U54-roles-configuration.md)*. <sup>e</sup>
    <sup>v9</sup>
13. **Removing a role that contributors hold.** The "Roles" tab refuses to
    remove a role that a user holds, a default one too ("Can't remove
    {name} role. Currently {n} user(s) is/are assigned to it."), and a
    role the journal started with that no user holds ("The role {name} is
    a default one and can't be removed."). It does not look at
    contributors. An Author-level role the journal added itself, held by
    contributors but by no user, is removed after a question that names
    users only: "You are about to remove this role from this context. This
    operation will also delete related settings and all the users
    assignments to this role. Do you want to continue?" After "OK" the
    notice reads "{name} role removed.", and every contributor who held
    the role is deleted with it, from every version and from published
    items' pages and listings. An item whose only contributor held the
    role is left with an empty list, no primary contact, and an "Authors"
    section with no name on its published page. To keep the contributors,
    give each of them another role in their "Edit" first. <sup>e</sup>
    <sup>v11</sup>
14. **What readers see on the landing page.** A published item's landing
    page is the article page on a journal, the catalog's book page on a
    press, and the preprint's page on a server. It credits every
    contributor in list order: name (Fields "Preferred Public Name" says
    which), affiliation names and ORCID iD. A journal's article page also
    prints the contributor's role (in the reader's language, Rule 15a)
    while the role's "Show role title in contributor list" is ticked (Rule
    11); a book page and a preprint page print no role. A contributor's
    several affiliations are joined by commas, each printed with a space
    before it ("First Univ , Second Univ") ⚠ [A27](#a27). A
    registry-backed affiliation's ROR mark links to its registry record,
    but assistive technology cannot name that link ⚠ [A9](#a9). The ORCID
    iD shows a verified or unauthenticated icon; see *[ORCID
    integration](U04-orcid-integration.md)*. On a journal and a preprint
    server the "CRediT Plugin" can add each contributor's CRediT roles
    (Settings that modify behavior). Contributors with a Bio Statement get
    an **"Author Biographies"** section ("Author Biography" for one).
    Above each statement it shows "{name}, {affiliations}", or the name
    with no comma for a contributor without an affiliation. On a
    preprint's page every biography after the first falls out of that
    section ⚠ [OPS3](#ops3). On a press, a book with five or more
    contributors compacts the credits to a single flowed line joined by
    semicolons, each entry "{name}, {affiliations}" or the name alone for
    a contributor without one, with no ROR marks or ORCID icons
    [OMP1](#omp1). An Edited Volume's book page credits, in place of the
    contributor list, the contributors whose "Volume Editor" box is ticked
    (Fields), each name suffixed "(ed)"; with five or more ticked, only
    those with an affiliation carry it [OMP1](#omp1). Holding the role
    "Volume editor" does not count. With no box ticked, the page credits
    every contributor as a monograph's does [OMP2](#omp2). <sup>h</sup>
    <sup>v12</sup> <sup>v13</sup>

14a. **A press's book page in French (Canada).** {OMP} OMP's French
    (Canada) translation lacks two of the texts Rule 14 describes, so each
    shows as a raw code ([Languages &
    locales](U57-languages-and-locales.md), its Rule 21a). An Edited
    Volume's book page reads "##submission.editorName##" where the volume
    editor's name and "(ed)" belong, so it does not say who edited the
    volume; with five or more ticked, only the editors with an affiliation
    lose their names to the code. The catalog's line for the volume still
    names them all. A book with five or more contributors has
    "##submission.authorListSeparator##" between the names in place of the
    semicolon. The wizard's "Volume Editor" field and its box read as raw
    codes the same way. <sup>f-omp1</sup> <sup>f-omp2</sup> <sup>v13</sup>

15. **What readers see in listings.** Issue tables of contents, search
    results, a press's catalog, a preprint server's archive and other
    listing pages show each item's author line in the "Full" format of
    Rule 7: names with their roles in parentheses, neighbors who share a
    role grouped. Whether a listing omits unticked contributors is Rule
    8's exception ([A3](#a3)). Whether a section hides author lines
    entirely is the section configuration's rule, not this feature's.
    <sup>h</sup> <sup>v12</sup>
15a. **Role names in the reader's language.** On a journal's article page
    and in the listings' author lines (an issue's table of contents, a
    press's catalog, a preprint server's archive), the contributor role
    is named in the language the reader is browsing in. A role whose name
    is empty in that language is named in the journal's primary language
    instead. The roles a journal starts with have their French names from
    the start (Rule 11), so a reader browsing in French sees "Auteur-e"
    beside a contributor on the article page and "{name} (Auteur-e)" in
    the author lines, while the English pages read "Author". A role a
    manager added with an English name alone reads in English on the
    French pages too. <sup>h</sup> <sup>v9</sup>
16. **Affiliation identities and the registry copy.** An affiliation is
    either registry-backed or typed by hand. A typed one has per-language
    names (Fields & validation). A registry-backed one is identified by
    its ROR record. Its name, in every registry language, is read from
    the install's own copy of the registry.
    No screen shows that copy, which is downloaded when the application is installed and refreshed monthly from the public registry data set.
    Registry search runs from the user's own browser against the public
    registry.
    Pressing "Add" on an institution the copy lacks has the journal's
    server fetch its record into the copy. When the server cannot reach
    the registry, "Add" raises an error dialog and the entry is added
    anyway ⚠ [A5](#a5). Picked in "Edit", it is saved with its registry
    link and no name. Picked in "Add Contributor", it is saved with the
    name the suggestion showed, and the published page prints it, until
    the next "Save" in that contributor's "Edit", even with nothing
    changed, removes the name. The name returns once the copy gains the
    institution; a server without outside internet access never gets it.
    An institution just added shows the registry's own display name, and
    its name in the submission's language once the contributor is saved
    and reopened: on an English submission "Université de Montréal" turns
    into "University of Montreal". In a submission language the registry
    has no name for, the entry keeps the registry's own display name. That
    holds for a language with no two-letter code too (Central Kurdish,
    Kabyle, Dari), so a contributor holding a registry-backed affiliation
    saves from "Edit" unchanged whatever languages the journal takes.
    <sup>d</sup> <sup>k</sup> <sup>[p](#fn-p)</sup>
17. **Reviewers and anonymity.** Where the review type keeps the authors'
    identity from the reviewer ("Anonymous Reviewer/Anonymous Author"),
    nothing the reviewer's browser receives names a contributor. The
    window "View All Submission Details" shows the difference: under
    "Anonymous Reviewer/Disclosed Author" and "Open" the authors stand
    under the title with their roles, and under "Anonymous
    Reviewer/Anonymous Author" that line is missing (*[Reviewer's
    review](U28-reviewers-review.md#step-1)*). An editor who also reviews
    the submission as "Anonymous Reviewer/Anonymous Author" finds the
    workflow's own "Contributors" list empty ⚠ [A48](#a48). What a
    reviewer's screens show of authorship belongs to the review features
    (*[Review stage & rounds](U26-review-stage-and-rounds.md)*).
    <sup>l</sup> <sup>v14</sup>

## Side effects

- Adding, editing, deleting or reordering contributors sends no email,
  raises no notification, and writes no activity-log entry. The list
  simply changes. Changing the primary contact is the one exception. It
  writes a single activity-log entry, "Submission metadata updated"
  (Activity Log & Notes → History), because the choice is saved on the
  publication itself. It too sends no email and raises no notification.
  <sup>f</sup> <sup>v8</sup>
- The one email in the flow: requesting a contributor's ORCID
  verification from the form sends that contributor the verification
  email. That email is owned by *[ORCID integration](U04-orcid-integration.md)*.
- Adding a registry-backed affiliation the install's registry copy lacks stores that institution's record in the copy, which no screen shows;
  the record, on no screen either, carries its names in all registry languages (Rule 16). <sup>k</sup>
- Contributor data travels outward with the publication's metadata: DOI
  registration, metadata exports and the search-engine tags of the
  item's page draw on the list. What each carries belongs to its own
  feature (*[Identifiers](U44-identifiers.md)*,
  *[Import & export](U63-import-export.md)*,
  *[Search-engine metadata & analytics](U20-search-engine-metadata-and-analytics.md)*).
  The Native XML Plugin's file does not carry the Preferred Public Name,
  so an item exported and imported again names its contributors by their
  given and family names, and every contributor's "Publication Lists" is
  ticked again ⚠ [A49](#a49). <sup>h</sup> <sup>v15</sup>
- Changing the submission language copies contributor names, and typed
  affiliation names, into the new language. The change-language flow
  belongs to *[Publication metadata](U40-publication-metadata.md)*.

## Settings that modify behavior

- **Competing interests.** On the workflow settings' Metadata screen,
  section "Competing Interests", the checkbox "Require submitting Authors
  to file a Competing Interest (CI) statement with their submission."
  When it is on, the contributor form gains the required "Competing
  Interests" field (Fields & validation) on every add and edit. Turning
  the setting off removes the field but keeps any saved statements. They
  reappear intact when it is turned back on. <sup>j</sup>
- **The journal's Author-level roles** (Rules 11–13) are the form's
  "Contributor's role" choices; with a single one the field is absent.
  Each role's "Show role title in contributor list" decides whether its
  name is printed beside its contributors in the author lines and on a
  journal's article page. <sup>v5</sup> <sup>v9</sup>
- **A "Forms" language not ticked under "Metadata".** On the journal's
  "Languages" tab (Settings › Website › "Setup"), a language can be
  ticked under "Forms" in "Website Languages" without being ticked under
  "Metadata" in "Submission Languages"
  ([Languages & locales](U57-languages-and-locales.md#form-languages);
  install default: the primary language alone in both). Such a language
  adds no box to the contributor form, and the workflow's "Add
  Contributor" saves as on any other journal. <sup>c</sup> <sup>v2</sup>
- **A language unticked under "Metadata" after institutions were named
  in it.** A language ticked under "Metadata" in the same "Submission
  Languages" table can be unticked there later
  ([Languages & locales](U57-languages-and-locales.md#submission-languages)).
  On a submission with no other text in that language, a hand-entered
  institution named in it then shows boxes for the remaining languages
  only, and its contributor can no longer be saved from "Edit" (Fields
  "Affiliations"; [A28](#a28)). A submission that is written in the
  language, or whose title or a contributor's name holds it, keeps the
  box and saves. <sup>f-a28</sup>
- **The "CRediT Plugin"** {OJS OPS}. Settings › Website › "Plugins" lists
  it under "Generic Plugins", unticked on a new journal. Ticked, it adds
  "CRediT Roles" to the contributor form (Fields), in the workflow and in
  the wizard. The landing page prints the ticked roles under the
  contributor's name, in the reader's language, only once the plugin's own
  "Settings" has "Show CRediT roles by author names on article landing
  pages." ticked. Unticking the plugin removes the field and keeps the
  contributors' ticks for when it is ticked again. <sup>q</sup>
- **ORCID enablement** decides whether the form carries the ORCID iD
  field. The setting belongs to *[ORCID integration](U04-orcid-integration.md)*.
- Nothing gates the rest. The Contributors entry, the affiliations field
  and the registry lookup are always on, with no journal or site setting
  to disable them. <sup>a</sup>

## Cross-feature interactions

- *[Publication metadata](U40-publication-metadata.md)* owns the "may
  edit the publication" gate ([→ edit gate](U40-publication-metadata.md#edit-gate))
  and the published-state banners this feature's editing depends on. It
  also owns the Publication area's shared page furniture around each
  publication page (header, status line, banners), and the
  change-language flow whose name-copying is noted in Side effects.
- *[Submission wizard](U21-submission-wizard.md)* owns the wizard shell:
  the Contributors step's place, its Review-step presentation and submit
  gates, and the auto-creation of the submitting author's contributor
  record. This spec owns the panel the step shows: the same list, form
  and rules as the workflow, always editable there. There the list is
  headed "List of Contributors".
- *[ORCID integration](U04-orcid-integration.md)* owns the contributor
  form's ORCID iD field states, the verification request and iD removal,
  and the publish-time checks on contributor iDs.
- *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#stage-access)*
  owns which roles reach the workflow screen and its Publication area
  ([→ the Publication tabs](U24-workflow-screen-and-stage-access.md#publication-tabs)).
  This spec's Actors rows start from that access.
- *[Stage participants](U35-stage-participants.md#boxes)* owns the
  "Permissions" box of an assignment, which the editing right follows.
- *[Roles configuration](U54-roles-configuration.md)* owns the "Roles"
  tab where the contributor roles are kept (Rules 11–13).
- *[Languages & locales](U57-languages-and-locales.md)* owns the
  journal's "Languages" tab. The two combinations of its ticks that
  change this feature are under Settings that modify behavior.
- *[Institutions](U66-institutions.md)*: the manager-maintained institution list
  for subscriptions and statistics is a separate record set. Nothing on the
  contributor form reads it.
- [Article landing page & reading](U13-article-landing-page-and-reading.md)
  (the press counterpart is the OMP catalog's book page) owns the landing
  screen. The contributor block on it is described here (Rule 14) as this
  feature's reader surface. A press's chapter-level author lists belong to
  *Chapters & work type* {OMP}.
- **User profiles and the masthead** use a separate, plain-text
  affiliation field, not this feature's institution records. The two meet
  only when a new submission copies the submitting author's profile into
  their contributor record. The profile's affiliation arrives as a typed
  institution name, never as a registry record. Names and affiliation are
  copied in every language the profile has them in. A submission in a
  language the profile has no affiliation for also receives the profile's
  text of its other language under that one. A name missing in the
  submission's language is filled the same way, but for the given name
  alone: an author named in English only arrives in a French submission
  with the given name alone under French, so the row reads "Quilla" with
  the screens in French and "Quilla Brandt" with them in English. The
  profile's ORCID iD is copied too, and an unverified one shows
  "(unauthenticated)" in the contributor's "Edit". <sup>d</sup>
  <sup>v16</sup>

## Canonical scenarios

Scenarios 1–3, 6, 7, 9, 10 and 12 run on the seeded journal with ready
accounts and scratch submissions; on a press, scenarios 3, 6 and 7 run on
a scratch press. Scenarios 4, 5, 8, 11 and 13–15, and scenario 9's Guest
Editor, Copyeditor and Journal Manager in another role, run on a scratch
journal with throwaway accounts, because each needs the journal set up
differently (a second submission language, an added role, the
competing-interests requirement, a review type, French as a form
language, the "CRediT Plugin", a Guest Editor account). Each scenario's
footnote holds its accounts, seeding, requests and the mail catcher's
address.

1. **Maintain the contributor list**

   Given: Journal Manager, on the seeded journal, with a submitted
   scratch submission; a Section Editor assigned to that submission,
   signed in in a second browser.

   - **"Contributors"**: open the submission's workflow, then the
     Publication area, then "Contributors": the entry sits second, right
     after "Title & Abstract", and the page is headed "Contributors" with
     "Order", "Preview" and "Add Contributor" above the rows; the
     submitting author is already listed with an "Author" badge, the
     "Primary Contact" badge, "Edit" and "Delete" (Rules 2, 3, 10).
   - **An empty save**: press "Add Contributor", then Save with nothing
     filled: "This field is required." appears in red under Given Name,
     Email and Country, the foot reads "Please correct 3 errors." with
     "Jump to next error", and Save stays disabled while any of them is
     still empty; a screen reader also reads at the foot a list the
     screen does not show, naming each of the three errors as "Go to
     {Field}: This field is required.", Given Name's as "Go to Given
     Name: This field is required."; type "Alan" as Given Name and only
     its message goes, with Save still disabled (Fields).
   - **What the server refuses**: replace Given Name with three spaces,
     type "not-an-address" as Email and "www.example.org" as Homepage
     URL, pick "Canada" as Country, choose "Author" under "Contributor's
     role" (a preprint server has no such field) and press Save: the save
     is refused and the panel stays open, with "This field is required."
     under Given Name, an error under Email and "This is not a valid
     URL." under Homepage URL; the foot reads "Please correct 3 errors."
     and the page shows "The form was not saved because 3 error(s) were
     encountered. Please correct these errors and try again." (Fields).
   - **The person**: replace Given Name with "Alan", Email with
     "alan@example.test" and Homepage URL with "http://www.example.org",
     and press Save: the panel closes and the new row shows "Alan" with an
     "Author" badge (Rule 4; Fields "Homepage URL").
   - **Two more people**: press "Add Contributor", type "Casey" as Given
     Name, "Probe" as Family Name and "casey@example.test" as Email, pick
     "Canada", choose "Author" and press Save; add "Robin", "Vale",
     "robin@example.test" the same way: the rows show "Casey Probe" and
     "Robin Vale" at the end of the list, each with an "Author" badge
     (Rules 3, 4, 6).
   - **Edit**: open Alan's "Edit": Homepage URL reads
     "http://www.example.org"; type "Mwandenga" as Family Name and press
     Save: the row updates to "Alan Mwandenga" (Rule 4).
   - **"Close" and the Escape key**: open Alan's "Edit" again, type
     "Closed" as Family Name and press "Close" at the panel's top: the
     panel shuts at once, with no question and no notice; open "Edit"
     again, type "Escaped" as Family Name and press the Escape key: the
     panel shuts the same way; reload the page: the row still reads "Alan
     Mwandenga" (Rule 4).
   - **Escape inside two boxes**: open Alan's "Edit", put the cursor in
     "Bio Statement" and press the Escape key: the panel stays open; type
     "Probe" in the institution search box under "Affiliations" and press
     the Escape key: the box empties and the panel stays open; press it
     again: the panel shuts (Rule 4).
   - **A click beside the panel, a reload and "Back"**: open Alan's
     "Edit", type "Beside" as Family Name and click the darkened page
     beside the panel: it shuts with no question; open "Edit", type
     "Reloaded" and reload the page; open "Edit", type "Gone" and press
     the browser's Back: neither asks anything; open the submission's
     "Contributors" again: the row still reads "Alan Mwandenga" (Rule 4).
   - **Delete**: press "Delete" on "Casey Probe": the dialog "Delete
     Contributor" asks "Are you sure you want to remove Casey Probe as a
     contributor? This action can not be undone."; "Cancel" keeps the
     row; press "Delete" again and confirm with "Delete Contributor":
     the row is removed (Rule 5).
   - **The Section Editor removes a contributor being edited**: as the
     Journal Manager, open the "Edit" of "Robin Vale", type "Renamed" as
     Family Name and leave the panel open; in the second browser, as the
     Section Editor, open the same submission's "Contributors", press
     "Delete" on "Robin Vale" and confirm with "Delete Contributor": the
     row is removed there (Rule 5).
   - **"Save" on the removed contributor**: back in the Journal
     Manager's browser, press Save in the open panel: the notice "The
     requested resource was not found." shows, and the panel stays open
     with "Renamed" as Family Name; press "Close": the list still shows
     "Robin Vale", whose own buttons now fail (⚠ [A45](#a45)), so press
     none of them; reload the page: the row is gone (Rule 4).
   - **Nothing else happens**: no email arrived in the mail catcher from
     these saves, and the submission's Activity Log & Notes → History
     has no new entry (Side effects).
   - **Control**: press "Set Primary Contact" on the "Alan Mwandenga"
     row: History now shows one new entry, "Submission metadata
     updated" (Side effects). <sup>s1</sup>

2. **Reorder and preview the display formats**

   Given: Journal Manager, on the seeded journal, with a published
   scratch submission whose two contributors, the submitting author and
   one added since, both hold "Author" and have distinct family names.

   - **Preview**: with no "Save Order" pressed yet on the submission,
     the list shows the submitting author first and the added
     contributor second; press "Preview": "List of Contributors"
     shows "Abbreviated" as the first contributor's family name plus
     "et al.", and "Full" as both names joined by a comma, with "(Author)"
     once, after the second (Rules 6, 7).
   - **Save Order**: close it and press "Order": up/down arrows replace
     the row buttons and the "Primary Contact" badge; move the second
     contributor up and press "Save Order"; reload the page: the order
     holds, and "Abbreviated" in Preview now names the other family name
     (Rule 6).
   - **Cancel**: press "Order" again, move a row and press "Cancel": the
     saved order is back (Rule 6).
   - **A Preferred Public Name**: open the "Edit" of the added
     contributor, whose row the saved order put first, type "Dr. Ilse
     Moravec" as Preferred Public Name and press Save: the row reads
     "Dr. Ilse Moravec" in place of its given and family names; press
     "Preview": "Full" and "Publication Lists" each read "Dr. Ilse
     Moravec, {submitting author} (Author)", while "Abbreviated" still
     reads the added contributor's family name plus "et al."; close it
     and press "Order": for assistive technology the row's arrows are
     named "Increase position of Dr. Ilse Moravec" and "Decrease position
     of Dr. Ilse Moravec"; press "Cancel"; press "Delete" on the row: the
     dialog asks "Are you sure you want to remove Dr. Ilse Moravec as a
     contributor? This action can not be undone."; press "Cancel": the
     row stays; open its "Edit": Given Name and Family Name still hold
     the contributor's names; empty Preferred Public Name and press Save:
     the row reads the given and family names again (Fields "Preferred
     Public Name"; Rules 3, 5, 6, 7).
   - **A new version**: open the first contributor's "Edit", under
     "Affiliations" type "Probe Institute", pick the typed text and press
     "Add", then Save; press "Create New Version", beside "Unpublish"
     ("Unpost" on a preprint server;
     *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*),
     and answer "Are you sure you want to create a new version?" with
     "Yes"; choose "Contributors" on the new version: it lists the same
     rows in the saved order, each with its "Author" badge, the "Primary
     Contact" badge on the submitting author's row, and "Probe Institute"
     under "Affiliations" in the first contributor's "Edit" (the row
     never shows it, ⚠ [A1](#a1)) (Rule 1; Fields).
   - **The last institution removed**: in that "Edit" on the new version,
     press "Remove institution" on "Probe Institute", behind its "Click to
     edit or delete" button, and "Yes"; press Save, reload the page and
     open "Edit" again: no institution is listed (Fields; Rule 4a).
   - **Control**: before "Save Order", the list showed the submitting
     author first and the added contributor second on every reload, and
     "Abbreviated" named their family name (Rule 6). <sup>s2</sup>

3. **Move the primary contact**

   Given: Journal Manager, on the seeded journal, with a submission in
   Production, not published, with two contributors; on a journal it has
   no issue yet and the journal has a published one.

   - **"Set Primary Contact"**: the submitting author's row carries
     "Primary Contact" and the other row offers "Set Primary Contact";
     press "Set Primary Contact" on the other row: the badge moves at
     once, with no confirmation (Rule 10).
   - **The log and the mailbox**: the submission's Activity Log & Notes
     → History shows one new entry, "Submission metadata updated", and
     no email has arrived (Side effects).
   - **Deleting the primary contact**: delete that new primary contact:
     the remaining row still shows only "Set Primary Contact": the
     submission now has no primary contact, and nothing warned about it
     (⚠ [A2](#a2)) (Rules 5, 10).
   - **The publish window**: on a journal, press "Schedule For
     Publication" in the Publication area, choose the published issue in
     "Select an issue to schedule for publication" and press "Save"; on a
     press, press "Publish": the window "Schedule For Publication" reads
     "All publication requirements have been met." (on a press followed by
     "Are you sure you want to make this catalog entry public?"). On a
     preprint server, press "Post": "Post the preprint" reads "All
     requirements have been met." The missing contact is never mentioned
     (⚠ [A2](#a2)). Close the window with its "Close": nothing is
     published. The windows' own mechanics belong to
     *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*.
   - **The last contributor**: press "Delete" on the remaining row and
     confirm with "Delete Contributor": the emptied list shows "No items
     found." beneath the unchanged "Order", "Preview" and "Add
     Contributor" buttons, and "Preview"'s three formats show nothing
     (Rule 5).
   - **Control**: the deletes wrote nothing: History counted as many
     "Submission metadata updated" entries right after each delete as
     right before it (Side effects). <sup>s3</sup>

4. **Record affiliations, typed and registry-backed**

   Given: Journal Manager, on a scratch journal with a second submission
   language (ticked under "Submissions", and so under "Metadata", on its
   "Languages" tab), editing a contributor of a scratch submission in
   English, whose Country is filled; a registry search for "Simon Fraser
   University" or for "Université de Montréal" finds that one
   institution, in Canada, and the install's own copy of the registry
   holds the second; the scenario's footnote says how to make a registry
   search fail in four ways: too many requests, the service unavailable,
   the service deprecated, no connection.

   - **A typed institution**: under "Affiliations", type "P": the box
     already offers "P" itself, as a bare label; go on to "Probe
     Institute", pick the typed text and press "Add": the institution
     joins the list, with "Edit institution name" and "Remove
     institution" behind its row-expander button ("Click to edit or
     delete") (Fields).
   - **Text left in the box**: type "Tabbed Institute" and press the Tab
     key: the text now stands in the box as a picked entry with a cross
     named "Remove Tabbed Institute", the box takes no typing, and "Add"
     shows; press "Remove Tabbed Institute": the box takes text again.
     Saved without "Add", the entry would be dropped (⚠ [A8](#a8))
     (Fields).
   - **The per-language names**: "Edit institution name" on "Probe
     Institute" opens one name box per language, "Type the institution
     name in {language}", with a "{count} of {total} languages completed"
     status; on this fresh entry it reads "1 of 2 languages completed",
     the total counting the journal's two languages ticked under
     "Metadata" (Fields).
   - **An empty primary-language name**: clear the submission language's
     box and press Save: the save is refused with "Please provide
     affiliation name in the submission primary locale." under the
     field and "Please correct one error." at the foot, whose error list
     a screen reader reads wrongly (⚠ [A7](#a7)); type "Probe Institute"
     back into the box (Fields). Refused in "Add Contributor", Save would
     still add the contributor (⚠ [A24](#a24)).
   - **A registry-backed institution**: type "Simon Fraser University":
     its suggestion shows the name, "Canada", the ROR mark and a link to
     its registry record; pick it and press "Add": the entry joins the
     list, its row linking to the registry record, and its "Click to edit
     or delete" button offers only "Remove institution" (Fields). Where
     the journal's server cannot fetch the record (Rule 16), "Add" also
     raises an "Error" dialog; close it with "OK" (⚠ [A5](#a5)).
   - **A registry-backed institution the copy holds**: type "Université
     de Montréal", pick its suggestion and press "Add": the entry joins
     the list as "Université de Montréal" (Rule 16).
   - **All saved**: Save the contributor and reopen "Edit": the three
     institutions are there, in whatever order (⚠ [A40](#a40)): "Probe
     Institute"; "Simon Fraser University" by its link to the registry
     record, with no name where the server could not fetch the record
     (⚠ [A5](#a5)); and the third, now under its name in the submission's
     language, "University of Montreal" (Rules 4, 16; Fields).
   - **A refused "Edit" saves nothing**: in the reopened "Edit", open
     "Edit institution name" on "Probe Institute", clear the submission
     language's box and press Save: the save is refused with
     "Please provide affiliation name in the submission primary locale."
     under the field; press "Close" and reload the page: the
     contributor's "Edit" lists "Probe Institute" as before, its
     submission-language box reading "Probe Institute" (Fields; Rule 4).
   - **Removing one**: close "Edit" and open it again; press "Remove
     institution" on "Probe Institute": "Are you sure?" asks "The
     affiliation Probe Institute will be deleted."; "Yes" removes it
     (Fields).
   - **A failed registry search**: in the same "Edit", with the registry
     failing for too many requests, paste "Busy Institute" into the
     search box under "Affiliations": an "ROR API Error" dialog reads
     "Too many requests have been sent to the ROR API. Please wait a
     moment before continuing to search."; press "OK": "Busy Institute"
     is left picked in the box, which takes no typing; press "Remove Busy
     Institute": the box takes text again. Registry suggestions stay off
     until the panel is closed and reopened (⚠ [A11](#a11)), so press
     "Close" and reopen the contributor's "Edit" before each of the other
     failures: with the service unavailable, "Down Institute" brings "The
     ROR API service is currently unavailable. Please refresh the page or
     try again later."; with the service deprecated, "Gone Institute"
     brings "The ROR API service in this installation is deprecated.
     Please contact your system administrator."; each is dismissed with
     "OK", leaves its text picked in the box, and is removed with its own
     "Remove {text}" (Fields).
   - **No connection to the registry**: "Close" and reopen "Edit" once
     more and, with no connection, paste "Lost Institute": a dialog titled
     "Error" reads "An unexpected error has occurred. Please reload the
     page and try again."; "OK" leaves "Lost Institute" picked in the box,
     and "Remove Lost Institute" frees it (Fields). Press "Close".
   - **Control**: the second language's name box of "Probe Institute"
     stayed empty throughout and no save was refused for it: only the
     submission language's copy is ever required (Fields). <sup>s4</sup>

5. **Manage the journal's contributor roles**

   Given: Journal Manager, on a scratch journal with the roles it was
   created with and a scratch submission to which a Section Editor is
   assigned; the submission's one contributor, its submitting author,
   holds the "Author" role, and is the journal's only user with it; no
   user holds "Translator" ("Reader" on a preprint server).

   - **The roles on offer**: open the contributor's "Edit":
     "Contributor's role" has one radio button per role whose "Permission
     level" is "Author" on Settings › Users & Roles › "Roles": "Author"
     and "Translator" on a journal; "Author", "Volume editor", "Chapter
     Author" and "Translator" on a press. "Author" is chosen. On a
     preprint server, whose one such role is "Author", the form has no
     "Contributor's role" (Rule 11; Fields). Press "Close".
   - **The assigned Section Editor**: open Settings › Users & Roles ›
     "Roles", copy its address from the browser's address bar, sign in as
     the Section Editor and open that address: the access-denied page
     shows, not the roles (Actors row 4); sign in as the Journal Manager
     again.
   - **"Create New Role"**: on "Roles", press "Create New Role", choose
     "Author" as "Permission level", type "Guest author" as "Role Name"
     and "GA" as "Abbreviation", leave "Show role title in contributor
     list" unticked, as it opens, and press "OK"; open the contributor's
     "Edit": "Contributor's role" now has "Guest author" as one more
     choice, and a preprint server's form now has the field, with "Author"
     and "Guest author" (Rules 11, 12; Fields).
   - **The role on a contributor**: choose "Guest author", pick "Canada"
     as Country if that box is empty (⚠ [A16](#a16)) and press Save: the
     row's badge reads "Guest author"; press "Preview": "Full" reads the
     contributor's name with no parentheses (Rules 3, 7, 11).
   - **Renamed, with its title shown**: on "Roles", press the "Settings"
     arrow at the start of the "Guest author" row, then "Edit"; type
     "Invited author" as "Role Name", tick "Show role title in contributor
     list" and press "OK"; open the submission's "Contributors" again: the
     badge reads "Invited author", and "Preview"'s "Full" reads the name
     followed by "(Invited author)" (Rules 7, 11, 12).
   - **Two roles that cannot be removed**: on "Roles", press the
     "Settings" arrow of the "Author" row, "Remove", then "OK": the notice
     reads "Can't remove Author role. Currently 1 user(s) is/are assigned
     to it."; do the same on "Translator": the notice reads "The role
     Translator is a default one and can't be removed." (on a preprint
     server use "Reader", whose notice names it); both rows are still
     listed (Rule 13).
   - **The contributor moved off the role**: in the contributor's "Edit",
     choose "Author" and press Save: the badge reads "Author" (Rules 3,
     13).
   - **"Remove"**: on "Roles", press "Remove" on "Invited author": the
     question reads "You are about to remove this role from this context.
     This operation will also delete related settings and all the users
     assignments to this role. Do you want to continue?"; press "OK": the
     notice reads "Invited author role removed." and the row is gone; open
     the submission's "Contributors" again: the contributor is still
     listed, with the "Author" badge, and "Edit" no longer offers "Invited
     author" (on a preprint server the field is absent again) (Rules 11,
     13; Fields).
   - **Control**: the role the journal had added itself, held by no user,
     went through the same "Remove" and "OK" that refused "Author" and
     "Translator" (Rule 13). <sup>s5</sup>

6. **Readers see the contributors**

   Given: Reader, on the seeded journal, with a published item with two
   contributors: the first, its submitting author, an "Author" with the
   typed affiliation "Probe Institute" and a Bio Statement; the second a
   "Translator" on a journal or press and an "Author" on a preprint
   server, with the registry-backed affiliation "University of Montreal";
   on a press, also a second published book with five contributors, one
   with an affiliation.

   - **The landing page**: open the landing page: the authors block
     credits both in list order, each by name and affiliation name; on a
     journal each also has the role name, "Author" and "Translator",
     while a book page and a preprint page print no role; the ROR mark
     beside "University of Montreal" links to its registry record (⚠
     [A9](#a9)) (Rules 14, 16).
   - **"Author Biography"**: an "Author Biography" section shows
     "{name}, Probe Institute" above the first contributor's statement,
     headed in the singular because only one contributor has a Bio
     Statement (Rule 14).
   - **A listing**: a listing page naming the item (an issue's table of
     contents, a press's catalog list, the preprint server's archive)
     shows the author line with roles in parentheses: "{first} (Author);
     {second} (Translator)", and on a preprint server "{first}, {second}
     (Author)" (Rules 7, 15).
   - **No contact mark**: neither the landing page nor the listing marks
     either contributor as the primary contact (Rule 10).
   - **A book with five contributors**: on a press, open the second
     book's page: with five or more contributors the credits compact to
     a single flowed line joined by semicolons, the affiliated
     contributor as "{name}, {affiliation}" and the others by name
     alone, with no ROR marks or ORCID icons ([OMP1](#omp1)) (Rule 14).
   - **Control**: in the workflow, the item's "Contributors" list shows
     the "Primary Contact" badge on the submitting author's row, the
     choice readers never see (Rules 3, 10). <sup>s6</sup>

7. **Keep a contributor out of publication lists**

   Given: Journal Manager, then Reader, on the seeded journal, with
   scenario 6's published item and its two contributors; on a press the
   book is also in a series and a category and marked as a new release,
   and the home page shows new releases.

   - **"Save" with nothing changed**: open the first contributor's
     "Edit" and press Save without changing anything: after a reload
     the list still shows that contributor first, and the landing page
     still credits it first (Rule 6).
   - **The untick**: edit the second of the two contributors, untick
     "Include this contributor when identifying authors in lists of
     publications." and Save: "Preview" now omits them from the
     "Publication Lists" row, which reads "{first} (Author)", while
     "Full" keeps them (Rule 8; Fields).
   - **The reader pages**: on the published item, the landing page still
     credits both; a press's catalog list drops the unticked
     contributor, while a journal's and a preprint server's listings
     still show them (⚠ [A3](#a3)) (Rules 8, 14, 15).
   - **A press's other listings** {OMP}: the home page, the new releases
     page, the series page and the category page name the first
     contributor and not the unticked one (Rule 8).
   - **"Abbreviated" ignores the tick**: re-tick the second contributor,
     untick the first the same way and Save: "Publication Lists" now
     omits the first, while "Abbreviated" still reads the first
     contributor's family name plus "et al.", so the two formats
     disagree about who leads the author line (Rule 8).
   - **Control**: before any untick, "Publication Lists" and "Full" read
     the same names and roles (Rule 7). <sup>s7</sup>

8. **Require competing interests**

   Given: Journal Manager, on a scratch journal with a scratch submission
   and its contributor.

   - **The setting**: on the workflow settings' Metadata screen, tick
     "Require submitting Authors to file a Competing Interest (CI)
     statement with their submission." and save: editing any contributor
     now shows a required "Competing Interests" field (Settings;
     Fields).
   - **The field's label, on a preprint server**: the label of that field
     reads "Competing Interests", as on a journal or press (Fields).
   - **An empty statement**: pick "Canada" as Country if that box is
     empty (⚠ [A16](#a16)) and press Save with the statement empty: the
     save is refused on the form: "This field is required." in red under
     the field, and "Please correct one error." at the foot (Fields).
   - **A statement**: type "No competing interests." and press Save: the
     panel closes (Rule 4; Fields).
   - **The setting off**: untick the setting: the field is gone from the
     form (Settings).
   - **The setting on again**: tick the setting again and reopen the
     contributor's "Edit": the "Competing Interests" field is back with
     "No competing interests." intact (Settings).
   - **Control**: before the tick, the same contributor's form had no
     "Competing Interests" field (Settings; Fields). <sup>s8</sup>

9. **The read-only list**

   Given: Author, on the seeded journal, with the Author's own submitted
   scratch submission carrying a second contributor, a second, not yet
   submitted draft of the same Author and, on a preprint server, a posted
   preprint of theirs; a Section Editor not assigned to the draft; then,
   on a scratch journal at the install defaults, a Guest Editor {OJS}, a
   Copyeditor and a second Journal Manager, the last assigned as
   Copyeditor too, on a scratch submission published from Copyediting,
   and a third Journal Manager with a submission of their own, on which
   they are the Author alone {OJS OMP}.

   - **The Author's list**: open your own submission's Publication area,
     then "Contributors": on a journal or press the rows show names and
     role badges, and the "Preview" button is there; "Order", "Add
     Contributor", "Set Primary Contact", "Edit" and "Delete" are absent,
     and no row carries the "Primary Contact" badge, so the primary
     contact cannot be told apart (⚠ [A6](#a6)) (Rule 9; Actors row 2).
   - **Preview**: press "Preview": "List of Contributors" opens with its
     "Abbreviated", "Publication Lists" and "Full" rows (Rule 7).
   - **A preprint server**: on a preprint server the submitting author's
     list on their own not-yet-posted preprint carries the full controls
     instead: "Order", "Preview" and "Add Contributor" above the rows,
     and "Primary Contact" or "Set Primary Contact", "Edit" and "Delete"
     on each row ([OPS1](#ops1)); on their posted preprint the list reads
     "This version has been posted and can not be edited." above the rows,
     which have "Preview" alone (Actors row 2; Rule 9).
   - **The wizard's Contributors step**: open the draft in the submission
     wizard and go to its Contributors step: the list, headed "List of
     Contributors", has "Order", "Preview" and "Add Contributor" above
     the rows and "Edit" and "Delete" on the row, editable as always
     there (Actors row 3; Cross-feature interactions).
   - **A Journal Manager on the draft**: copy the draft's address from the
     Author's browser, open it as the Journal Manager and go to the
     Contributors step: it has the same controls (Actors row 3).
   - **A Section Editor on the draft**: open the same address as the
     Section Editor: the access-denied page shows (Actors row 3).
   - **An assigned Guest Editor, on a journal**: signed in as the Guest
     Editor, open the published submission's workflow, then the
     Publication area, then "Contributors": the rows show names and
     role badges, and the "Preview" button is there; "Order", "Add
     Contributor", "Set Primary Contact", "Edit" and "Delete" are
     absent, and no row carries the "Primary Contact" badge (⚠ [A6](#a6))
     (Rule 9).
   - **An assigned Copyeditor, on a journal or press**: signed in as the
     Copyeditor, the same published submission's "Contributors" shows
     the same: the rows with their role badges and "Preview" alone, no
     "Primary Contact" badge (Rule 9).
   - **A Journal Manager who is its Copyeditor** {OJS OMP}: signed in as
     the second Journal Manager, the same page shows the same, "Preview"
     alone (Actors row 2).
   - **A Journal Manager who is only its Author** {OJS OMP}: signed in as
     the third Journal Manager, open your own submission from
     *[My Submissions](U22-my-submissions.md)*, then "Contributors": the
     Author's list, "Preview" alone (Actors row 2).
   - **Control**: the Journal Manager's "Contributors" on the Author's
     submission shows "Order", "Preview" and "Add Contributor" above the
     rows, and each row's "Primary Contact" or "Set Primary Contact",
     "Edit" and "Delete" (Rules 2, 3). <sup>s9</sup>

App-specific:

10. **An Edited Volume credits its volume editors** {OMP}

    Given: Reader, on the seeded press, with a published Edited Volume
    with three contributors: the submitting author, holding "Author"; a
    second, holding "Author", whose "Volume Editor" box was ticked in the
    submission wizard; and a third, holding the role "Volume editor",
    whose box was not.

    - **The book page**: open the catalog's book page: in place of the
      contributor list it credits the second contributor alone, the name
      suffixed "(ed)", with no role name; the submitting author and the
      third contributor are not credited there, holding the role "Volume
      editor" not counting (Rule 14; [OMP2](#omp2)).
    - **The catalog list**: the catalog list's line for the volume keeps
      the full contributor list: "{first}, {second} (Author); {third}
      (Volume editor)" (Rules 7, 15; [OMP2](#omp2)).
    - **Control**: scenario 6's two-contributor monograph's book page
      credits every contributor in list order (Rule 14). <sup>s10</sup>

11. **An anonymous reviewer is shown no authors** {OJS OMP}

    Given: Reviewer, on a scratch journal at the install defaults, whose
    review type keeps the authors' identity from the reviewer ("Anonymous
    Reviewer/Anonymous Author"), with a submission in review and the
    Reviewer's accepted request on it; a second scratch journal whose
    default review type is "Anonymous Reviewer/Disclosed Author", seeded
    the same way.

    - **The anonymous assignment**: open the request from the reviewer
      dashboard, go to its "1. Request" step and press "View All
      Submission Details": the window shows the title with no authors
      under it (Rule 17).
    - **What the browser received**: read the data the page and that
      window fetched (the browser's own network view): nothing in it
      names a contributor (Rule 17).
    - **Control**: on the second journal's assignment, "View All
      Submission Details" shows the authors under the title, with their
      roles (Rule 17). A preprint server installs no review stage, so
      the scenario has no end there. <sup>s11</sup>

Common to every application:

12. **A contributor edited by a program**

    Given: Journal Manager, on the seeded journal, with a scratch
    submission whose second contributor, "Robin Okafor", has the email
    "robin@example.test", the country "Canada", the role "Author" and the
    typed institution "Probe Institute".

    - **An edit that resends the affiliations**: a program using the
      Journal Manager's API key (*[User profile](U03-user-profile.md)*)
      sends, as the footnote shows, an edit of "Robin Okafor" that
      carries "Dana" as the given name and the affiliations as it read
      them; reload the "Contributors" page: the row reads "Dana Okafor",
      and its "Edit" still shows "robin@example.test", "Canada" and
      "Probe Institute" under "Affiliations" (Rule 4a).
    - **An edit of the given name alone**: the program sends an edit
      that carries only "Kim" as the given name: after a reload the row
      reads "Kim Okafor", and its "Edit" still shows
      "robin@example.test", "Canada" and "Probe Institute" (Rule 4a
      "Fields left out").
    - **The email sent empty**: the program sends an edit that carries
      an empty email: its answer refuses it for the email with "This is
      not a valid string.", "This is not a valid email address." and
      "This field is required."; after a reload the row still reads "Kim
      Okafor" and its "Edit" still shows "robin@example.test" and
      "Canada" (Rule 4a "An email sent empty").
    - **A role that is not Author-level**: the program sends an edit that
      names the journal's role "Copyeditor" ("Moderator" on a preprint
      server) and carries "kim@example.test" as the email: its answer
      refuses it with "Missing or invalid user group!"; after a reload
      the row still has the "Author" badge and its "Edit" still shows
      "robin@example.test" (Rule 4a "A role that is not Author-level").
    - **The affiliations sent as an empty list**: the program sends an
      edit that carries only an empty list of affiliations: after a
      reload the contributor's "Edit" lists no institution, and still
      shows "robin@example.test" and "Canada" (Rule 4a "Fields left
      out").
    - **Control**: the refused role edit goes through once it names the
      role "Author": after a reload the contributor's "Edit" shows
      "kim@example.test", and the row still reads "Kim Okafor" (Rule
      4a). <sup>s12</sup>

13. **Role names in the reader's language**

    Given: a Reader and the Journal Manager, on a scratch journal whose
    primary language is English, with French ticked under "UI" and
    "Forms" on its "Languages" tab but not under "Metadata", holding a
    published scratch submission whose one contributor, its submitting
    author, holds the "Author" role, and a second scratch submission,
    submitted and not published.

    - **The French pages before**: browse in French (the address with
      "fr_CA" after the journal's path,
      [Languages & locales](U57-languages-and-locales.md#language-addresses))
      and open the item's listing (an issue's table of contents, a
      press's catalog, a preprint server's archive): it reads the
      contributor's name followed by "(Auteur-e)"; on a journal the
      item's landing page credits the contributor with the role name
      "Auteur-e", while a book page and a preprint page print no role; in
      English the role reads "Author" in the same places (Rules 11, 14,
      15a).
    - **"Add Contributor" with French under "Forms" alone**: as the
      Journal Manager, open the second submission's workflow, then the
      Publication area, then "Contributors", and press "Add
      Contributor": type "Claire" as Given Name and "claire@example.test"
      as Email, pick "Canada" as Country, choose "Author" (a preprint
      server has no such field) and press Save: the panel closes and the
      row shows "Claire" with an "Author" badge; reload the page: the
      list reads the submitting author first, then "Claire" (Settings "A
      'Forms' language not ticked under 'Metadata'"; Rules 3, 4, 6).
    - **The role's French name changed**: on Settings › Users & Roles ›
      "Roles", press the "Settings" arrow at the start of the "Author"
      row, then "Edit": "Role Name" reads "Author" in English and
      "Auteur-e" in French; type "Autrice" in the French box and press
      "OK" (Rules 11, 12).
    - **A role named in English alone**: press "Create New Role", choose
      "Author" as "Permission level", type "Guest author" as "Role Name"
      and "GA" as "Abbreviation" in English alone, tick "Show role title
      in contributor list" and press "OK"; on the published submission's
      "Contributors", press "Add Contributor", type "Noor" as Given Name,
      "Haddad" as Family Name and "noor@example.test" as Email, pick
      "Canada", choose "Guest author" by its name, whichever role stands
      chosen (⚠ [A43](#a43)), and press Save: the row "Noor Haddad" has
      the badge "Guest author" (Rules 3, 12).
    - **A Preferred Public Name saved in English alone**: open the
      submitting author's "Edit" in the same list: type "Dr. Ilse
      Moravec" as Preferred Public Name, pick "Canada" as Country if that
      box is empty (⚠ [A16](#a16)) and press Save: the row reads "Dr.
      Ilse Moravec" in place of the given and family names; open the same
      page in French (its address with "fr_CA" in place of "en" after the
      journal's path): the row reads the given and family names (Fields
      "Preferred Public Name"; Rule 3).
    - **The French pages after**: browsing in French, reload the listing:
      it reads the submitting author's given and family names followed by
      "(Autrice)", then "Noor Haddad (Guest author)", the role with no
      French name read in English; on a journal the landing page credits
      the two the same way, with "Autrice" and "Guest author" (Fields
      "Preferred Public Name"; Rules 12, 14, 15, 15a).
    - **Control**: in English, reload the listing: it reads "Dr. Ilse
      Moravec (Author); Noor Haddad (Guest author)", and on a journal the
      landing page credits "Dr. Ilse Moravec" with the role name still
      "Author" (Fields "Preferred Public Name"; Rules 14, 15, 15a).
      <sup>s13</sup>

14. **A submission in a language the author's profile lacks**

    Given: Author, "Quilla Brandt", whose profile has the name and the
    affiliation "Quayside Harbour Institute" in English alone, on a
    scratch journal that takes submissions in English and French and
    shows its screens in both; a Journal Manager; and a submitted scratch
    submission in English, with no text in French.

    - **The contributor in English screens**: as the Author, open "Make a
      Submission", choose "French (Canada)" as the submission language,
      type "Essai" as the title, on a press choose "Monograph", tick any
      confirmation box offered and press "Begin Submission"; go to the
      Contributors step: the row reads "Quilla Brandt" (Cross-feature
      interactions).
    - **The same row in French screens**: open the same address with
      "fr_CA" in place of "en" after the journal's path and go to the
      Contributors step, the third: the row reads "Quilla" (Cross-feature
      interactions).
    - **The copied institution**: open the address with "en" again, go to
      the Contributors step and open the row's "Edit": "Quayside
      Harbour Institute" is listed under "Affiliations" with "All
      translations available", and "Edit institution name" opens a box
      for French and one for English, both reading "Quayside Harbour
      Institute"; press "Close" (Cross-feature interactions; Fields
      "Affiliations").
    - **French unticked under "Metadata"**: as the Journal Manager, on
      Settings › Website › "Setup" › "Languages", untick French under
      "Metadata" in "Submission Languages"; open the Author's draft in
      the submission wizard, go to its Contributors step and open the
      row's "Edit": pick "Canada" as Country if that box is empty
      (⚠ [A16](#a16)), type "Fresh Institute" under "Affiliations", pick
      the typed text and press "Add": it reads "1 of 2 languages
      completed", and "Edit institution name" opens a box for French, the
      language the submission is written in, and one for English; press
      Save: the panel closes (Fields "Affiliations"; Actors row 3).
    - **Control**: in the workflow of the submission in English, open its
      contributor's "Edit", type "Fresh Institute" under "Affiliations",
      pick it and press "Add": it reads "All translations available", and
      "Edit institution name" opens the English box alone (Fields
      "Affiliations"). <sup>s14</sup>

App-specific:

15. **The "CRediT Plugin"'s roles** {OJS OPS}

    Given: Journal Manager, then Reader, on a scratch journal with a
    published scratch submission and its contributor, the "CRediT Plugin"
    unticked, as on every new journal.

    - **The plugin ticked**: on Settings › Website › "Plugins", tick
      "CRediT Plugin" under "Generic Plugins"; open the contributor's
      "Edit": "CRediT Roles" is last in the form, with fourteen
      checkboxes under "Please select the contributor's roles according to
      the NISO CRediT list." (Fields "CRediT Roles"; Settings).
    - **A role ticked**: tick "Conceptualization", pick "Canada" as
      Country if that box is empty (⚠ [A16](#a16)) and press Save; as the
      Reader, open the landing page: the contributor is credited without
      "Conceptualization" (Settings).
    - **The plugin's own setting**: as the Journal Manager, open the
      plugin's "Settings", tick "Show CRediT roles by author names on
      article landing pages." and press "Save"; as the Reader, reload the
      landing page: "Conceptualization" stands under the contributor's
      name (Settings; Rule 14).
    - **The plugin unticked**: untick "CRediT Plugin": the contributor's
      "Edit" has no "CRediT Roles" (Settings).
    - **The plugin ticked again**: tick it: "CRediT Roles" is back, with
      "Conceptualization" still ticked (Settings).
    - **Control**: before the plugin was first ticked, the same
      contributor's "Edit" had no "CRediT Roles" (Settings; Fields). A
      press has no such plugin, so the scenario has no end there.
      <sup>s15</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - {OMP} five ticked volume editors, those without an affiliation
    printed without "(ed)" (Rule 14; [OMP1](#omp1)): few volumes have
    that many
  - a contributor with a registry-backed affiliation, on a journal that
    takes a language with no two-letter code (Central Kurdish), saved
    from "Edit" unchanged (Rule 16): few journals take one
  - a program's edit that leaves out the statement where the journal
    requires competing-interest statements (Rule 4a): no screen sends it
  - {OJS OPS} a contributor whose verification has been requested, sent
    back by a program as read and saved (Rule 4a): no screen sends it
- **Nothing new to test**:
  - the Editor, the Production Editor and a Site Administrator working
    in the journal, on the "Roles" tab and the competing-interests
    checkbox (Actors rows 4 and 6), and the Editor and a Site
    Administrator on an Author's draft (Actors row 3): the same offer as
    the Journal Manager's, which scenarios 5, 8 and 9 drive
  - another Author refused at the draft's address (Actors row 3): the
    access-denied page scenario 9 reads as the Section Editor
  - an "ftp://" Homepage URL saved, and "example" refused (Fields): the
    "http://" address and "www.example.org" of scenario 1
  - a contributor added after a saved order still joining at the end
    (Rule 6): scenario 2's read of a new contributor joining last
  - "Abbreviated" built from a given name (Rule 7): the family-name form
    scenario 2 reads
  - two contributors who share a role with someone of another role
    between them (Rule 7): the grouping scenarios 2 and 6 read
  - "Author Biographies" in the plural with two statements (Rule 14):
    the singular heading scenario 6 reads
  - {OJS OPS} "CRediT Roles" in the submission wizard, and the roles'
    French names on the landing page (Settings): the field and the names
    scenario 15 reads
  - the Contributors entry, the affiliations field and the registry
    lookup with no setting to remove them (Settings): every scenario's
    given
  - a press's book page in French (Canada), its volume editor and its
    line of five or more names (Rule 14a): the layouts scenarios 10 and
    6 read in English; the translation lacks both texts, so there is no
    French text to read
- **Register carries it**:
  - A2 (a contributor added to an emptied list without the "Primary
    Contact" badge; Rule 5)
  - A3 (the unticked contributor on a journal's home and category pages,
    and on a preprint server's home, section and category pages; Rule 8)
  - A5 (the name kept by a pick in "Add Contributor" until the next
    "Save" in "Edit"; Rule 16)
  - A7 (the screen-reader error list's "Go to Affiliations: [object
    Object]"; Fields; scenario 4 marks it)
  - A8 (institution text typed or picked but never added dropped on
    save; Fields; scenario 4 names it)
  - A9 (the landing page's ROR link without an accessible name; Rule 14;
    scenario 6 marks it)
  - A10 (the typed affiliation's name boxes announced wrongly; Fields)
  - A11 (registry suggestions staying off after a failed search; Fields)
  - A16 (the auto-created contributor without a Country, every edit
    refused until one is chosen; Fields)
  - A19 (the email field labeled "Email" or "Email address" by the
    install; Fields)
  - A24 (a refused "Add Contributor" still adding the contributor, and
    the corrected save adding a second one; Fields; scenario 4 names it)
  - A27 (several affiliations printed with a space before each comma;
    Rule 14)
  - A28 (a contributor's "Edit" refused, with no reason shown, once a
    language an institution is named in is unticked under "Metadata", in
    the workflow and in the wizard; Fields; Settings)
  - A32 (a contributor sent back by a program as it was read refused,
    over an empty field or the ORCID iD; Rule 4a)
  - A37 ("Jump to next error" pressed with the Enter key; Fields)
  - A38 (an email address longer than 90 characters; Fields)
  - A39 (the first "Save" with the cursor in the institution box doing
    nothing; Fields)
  - A40 (a contributor's institutions changing order, so no test reads
    the order of two; Fields; Rule 1)
  - A41 (no row menu while an institution's name boxes are open; Fields)
  - A42 (the institution search box without a name for a screen reader;
    Fields)
  - A43 (another role chosen at the start after a role's window is
    saved, so a test picks the role by name; Fields)
  - A44 (the later of two open "Edit" windows putting back the other's
    changes; Rule 4)
  - A45 (the buttons of a row whose contributor someone else has just
    deleted, and "Save Order" over it; Rule 4)
  - A46 (an order left unsaved staying on screen; Rule 6)
  - A47 ("Save Order" on a long list; Rule 6)
  - {OJS OMP} A48 (the empty list of an editor who reviews the
    submission anonymously; Rule 17)
  - A49 ("Publication Lists" ticked again by the Native XML Plugin; Side
    effects)
  - {OPS} OPS3 (the second author biography outside its section; Rule
    14)
  - a contributor role removed and its contributors deleted with it
    (Rule 13): a fault of this version, which the rule records itself,
    with no entry here; scenario 5 removes a role no contributor holds
  - {OMP} an Edited Volume's "Volume Editor" out of reach after
    submission (Fields "Volume Editor"): a fault of this version, which
    the table records itself, with no entry here; scenario 10 has the box
    ticked before submitting
- **No seed**:
  - the install storing a picked institution's registry record, and the
    monthly self-update (Rule 16; Side effects)
- **Owned by another feature**:
  - {OJS OMP} "Contributors" there for an assigned Copyeditor at
    Copyediting and not at Submission (Rule 2; Actors row 1; *Workflow
    screen & stage access*, its scenario 3); scenario 9 reads the list at
    Copyediting
  - the Author's list still read-only after "Unpublish" ("Unpost"), and
    editable again once "Permissions" is ticked (Actors row 2; *Publish,
    schedule & versions*, its scenario 7)
  - {OJS OMP} a submission begun in an editorial role starting with no
    contributor (Rule 10; *Submission wizard*, its scenario 9)
  - the ORCID iD field while ORCID is enabled (Fields; Settings; *ORCID
    integration*)
  - the ORCID iD icon on the landing page (Rule 14; *ORCID integration*)
  - the ORCID verification email (Side effects; *ORCID integration*)
  - a section hiding author lines (Rule 15; *Sections*)
  - contributor data travelling outward: DOI registration, exports and
    the item page's search-engine tags, and the Preferred Public Name
    lost by a Native XML export (Side effects; *Identifiers*, *Import &
    export*, *Search-engine metadata & analytics*)
  - changing the submission language copying names and typed
    affiliation names (Side effects; *Publication metadata*, its
    scenario 6)
  - the wizard shell and the auto-created submitting author's record
    (Cross-feature interactions; *Submission wizard*)
  - the edit gate and the published-version banners, the Author's own
    sentence and a scheduled version without one among them (Actors;
    Cross-feature interactions; *Publication metadata*, its scenarios 3,
    4 and 12)
  - a new submission copying the submitting author's profile affiliation
    into their contributor record as a typed institution name
    (Cross-feature interactions; *Submission wizard*); scenario 14 reads
    the copy in a language the profile lacks

## Findings register

Verdicts are the author's judgment (claude, 2026-12-30), unreviewed
unless an entry notes otherwise; the team settles them on spec review.
The summary is sorted 🐞 → ❓ → ✅ and the entries below are the source;
badges, Impact and Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|------------------------------|------|--------|--------|
| [A1](#a1) | Contributor rows never show affiliations, though the list reserves a line for them | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A3](#a3) | Journal and preprint server listings still name contributors unticked from "Publication Lists" | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A5](#a5) | A registry pick the server cannot fetch raises an error dialog, then ends up saved and published with no name until the install's registry copy gains it | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A24](#a24) | A refused "Add Contributor" still saves the contributor, so correcting it lists the person twice | 🐞 | medium | issues (claude), 2026-10-13 — re-verified |
| [A28](#a28) | Once a journal stops taking a language for metadata, a contributor whose institution is named in it cannot be saved, and the form shows no reason | 🐞 | medium | issues (claude), 2026-10-13 — re-verified |
| [A7](#a7) | A refused affiliation reads "Go to Affiliations: [object Object]" to screen-reader users of the contributor form | 🐞 | low | issues (claude), 2026-10-08 — re-verified |
| [A9](#a9) | On an article, book or preprint page, screen readers announce the ROR logo beside an affiliation as an unnamed link | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A10](#a10) | The typed affiliation's per-language name boxes are announced wrongly by a screen reader | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A27](#a27) | A contributor's affiliations on an article, book or preprint page read "First Univ , Second Univ" | 🐞 | low | issues (claude), 2026-10-13 — re-verified |
| [A32](#a32) | A program that sends back a contributor exactly as it read it is refused over an empty field it never set, or over the ORCID iD | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [A40](#a40) | A contributor's institutions change order by themselves on a later "Save" or a new version, on the published page too | 🐞 | user-visible | — |
| [A43](#a43) | After a manager saves a role's window, "Add Contributor" can open with a role other than "Author" chosen | 🐞 | user-visible | — |
| [A46](#a46) | An order of contributors that was never saved stays on screen and looks saved | 🐞 | user-visible | — |
| [A47](#a47) | "Save Order" on a long contributors list stores only part of the order | 🐞 | user-visible · crash: server | — |
| [A48](#a48) | An editor who also reviews the submission anonymously sees an empty Contributors list, and a contributor they add does not appear | 🐞 | user-visible | — |
| [A37](#a37) | "Jump to next error" pressed with the Enter key does not go to the error | 🐞 | minor | — |
| [A38](#a38) | An email address longer than 90 characters makes "Save" fail with an unexpected error instead of being refused | 🐞 | minor · crash: server | — |
| [A39](#a39) | With two metadata languages, "Save" pressed with the cursor still in the institution box does nothing the first time | 🐞 | minor | — |
| [A42](#a42) | The institution search box has no name for a screen reader | 🐞 | minor | — |
| [A45](#a45) | When someone else has just deleted a contributor, that row's buttons fail, and "Save Order" stores only part of the order | 🐞 | minor · crash: server | — |
| [A49](#a49) | An item exported and imported with the Native XML Plugin has every contributor ticked for "Publication Lists" again | 🐞 | minor | — |
| [OPS3](#ops3) | On a preprint's page, every author biography after the first falls out of the "Author Biographies" section | 🐞 | minor | — |
| [A2](#a2) | Deleting the primary contact silently leaves the publication with none | ❓ | user-visible | — |
| [A16](#a16) | The auto-created contributor can arrive without a Country, and every later edit is then refused until one is supplied | ❓ | user-visible | — |
| [A6](#a6) | The read-only list hides the "Primary Contact" badge, so viewers without edit rights cannot see who it is | ❓ | minor | — |
| [A8](#a8) | An institution typed or picked but never added is silently dropped on save | ❓ | minor | — |
| [A11](#a11) | After any failed registry search the institution search stays dead until the Edit panel is reopened | ❓ | minor | — |
| [A19](#a19) | The contributor form's email field is labeled "Email" on one install and "Email address" on another, and the error summary's "Go to …:" link follows the label | ❓ | minor | — |
| [A41](#a41) | While an institution's name boxes are open its row has no menu, and only a mouse press on the status text brings it back | ❓ | minor | — |
| [A44](#a44) | Two people with the same contributor's "Edit" open: the later "Save" puts back the other's changes without a word | ❓ | minor | — |
| [OMP1](#omp1) | A book with five or more contributors compacts to bare name-and-affiliation lines | ✅ | user-visible | — |
| [OMP2](#omp2) | An Edited Volume's book page credits its ticked volume editors instead of the contributor list | ✅ | user-visible | — |
| [OPS1](#ops1) | The submitting author edits their own unposted preprint's contributors | ✅ | user-visible | — |

### All apps

<a id="a1"></a>
**A1 — Contributor rows never show affiliations** · 🐞 · medium.
A submission's "Contributors" list, in the workflow and in the
submission wizard, keeps a line under each contributor's name for their
affiliation. That line is always empty, even when the contributor's
"Edit" window lists an affiliation, typed or chosen from the registry.
The wizard's "Review" step lists each contributor by name with its role
badge, and the primary contact with "Primary Contact", but never with
the affiliation. An editor or author checking the contributors must
open each "Edit" window to see an affiliation.
The affiliations are stored and reach the reader pages.
Basis: code reading + probe, 2026-12-30. <sup>f-a1</sup>

<a id="a2"></a>
**A2 — Deleting the primary contact leaves none** · ❓ · user-visible.
Deleting the contributor who is the primary contact removes the badge
from the list entirely. No other contributor inherits it, and no warning
or prompt appears. The publication simply has no primary contact until
someone notices and sets one, and a contributor added to an emptied list
does not become it either. The publish flow does not catch it: the
confirmation window ("All publication requirements have been met.", on a
preprint server "All requirements have been met.") passes with no mention
of the missing contact, and the item is published without one.
Question: should deletion be blocked, warn, or hand the badge to another
contributor? Lean: at least a warning. The deletion is offered without
any hint that the contact point is being lost.
Basis: code reading + probe, 2026-12-30. <sup>f-a2</sup> <sup>v8</sup>

<a id="a3"></a>
**A3 — Journal and preprint server listings still name contributors unticked from "Publication Lists"** · 🐞 · medium.
An editor who unticks "Include this contributor when identifying authors
in lists of publications." on a contributor expects that contributor to
be left out of the author line wherever the item is listed. The
contributor list's "Preview" shows the contributor left out of its
"Publication Lists" row. On a journal and a preprint server, though, every
listing still names the contributor: a journal's issue table of contents,
home page, category pages and search results; a preprint server's archive,
home page, section and category pages and search results. Only a press
leaves them out, in every listing it has.

The box saves, the Preview agrees with it, and only the public lists
ignore it. The item's own page credits every contributor whatever the
box says, as intended.
Basis: code reading + probe, 2026-12-30. <sup>f-a3</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 (OJS, OMP, OPS) saw on screen the listings the report's Reach has as "code": a journal's home and category pages, a preprint server's home, section and category pages, all naming the contributor; and a press leaving them out of its home page, new releases, series and category pages too, where the report's Summary says "Only a press's catalog and search results leave them out"; its Cause (`PKPPublication::getAuthorString()`, `article_summary.tpl`, `preprint_summary.tpl`, `monograph_summary.tpl`) is not touched (2026-12-30)

<a id="a5"></a>
**A5 — A registry pick the server cannot fetch errors, then saves — and publishes — nameless** · 🐞 · medium.
When the journal's server cannot reach the registry, the user's own
browser search still works, and a picked suggestion becomes an entry with
its registry link and ROR mark. Pressing "Add" then raises a generic
"Error" dialog: "An unexpected error has occurred. Please reload the page
and try again." Yet the entry is added anyway, and "Save" goes through.

Picked in "Edit", the institution is stored with its ROR ID and no name.
Picked in "Add Contributor", it keeps the name the suggestion showed, on
the published page too, until the next "Save" in that contributor's
"Edit", even with nothing changed, removes it.

A nameless entry is flagged in red in the form: "The primary language
English is required". That message misleads twice: the missing name never
blocks any later save, and a registry-backed row offers no name box, only
"Remove institution". Removing it asks "The affiliation will be deleted.",
without saying which. On the published page the reader sees a bare,
unlabeled ROR-logo link where the institution name should be.

The name is missing, not destroyed: it is read from the install's own copy
of the registry, and shows on every screen once that copy gains the
institution. On a server without outside internet access the copy stays
empty, so every pick ends this way for good. On a connected server only an
institution missing from the copy is hit, while the registry cannot be
reached or answers "too many requests", or once the user has made more
than twenty such lookups within a minute. The way round is to remove the
entry and add the name as typed text, with no ROR link.
Basis: probe, 2026-12-30. <sup>f-a5</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 (OJS, OMP, OPS) saw that an institution picked in "Add Contributor" is stored and published with the name the suggestion showed, and loses it at the next "Save" in that contributor's "Edit"; the report's title, Summary and Cause have every such pick stored nameless at once, which holds for "Edit" (`Affiliation\Repository::saveAffiliations()`, `setName(null)`), while `PKPSubmissionController::addContributor()` stores each entry with `Repo::affiliation()->add()`; the removal question of a nameless entry names no institution; and the limit of twenty lookups a minute, "read in the code" there, was met on screen (2026-12-30)

<a id="a6"></a>
**A6 — Read-only viewers cannot see who the primary contact is** · ❓ · minor.
For a viewer without edit rights, the contributor rows show names and
role badges only. The "Primary Contact" badge disappears along with the
editing controls. An assigned participant who may not edit the metadata
therefore has no way to see which contributor editorial correspondence
goes to.
Question: should the badge stay in the read-only view, since it is
information rather than an action? Lean: yes. It states a fact about the
publication, and hiding it reads as a side effect of stripping the action
buttons rather than a choice.
Basis: probe, 2026-12-30. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — A refused affiliation reads "Go to Affiliations: [object Object]" to screen-reader users of the contributor form** · 🐞 · low.
When a contributor's "Save" is refused because an institution entered
by hand has no name in the submission's language, the error list a
screen reader reads at the form's foot says "Go to Affiliations:
[object Object]" instead of the reason. Every other field's entry reads
its message ("Go to Given Name: This field is required.").

Sighted users are not affected: the list is not drawn on screen, the
foot shows "Please correct one error." and the reason is printed under
the institution's name box.

Any journal can meet this, with one language or several: the name box
only has to be emptied. The list says the same when the institution
holds a name in a language the journal has since stopped taking for
submission metadata. That save is refused with no reason shown to
anyone ([A28](#a28)), so "[object Object]" is all a screen reader is told.
Basis: probe, 2026-12-30. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — An institution typed or picked but never added is dropped without a word** · ❓ · minor.
Typing an institution into the Affiliations search box, or picking a
suggestion, and saving the form without pressing "Add" saves the
contributor without that institution. It vanishes with no message. Leaving
the box turns typed text into a picked entry, shown as its name with a
cross, so it can look recorded already. A user who missed "Add" can
believe they recorded an affiliation they did not.
Question: should the save warn about an entry left in the search box, or
add it? Lean: warn. The "Add" step is easy to miss.
Basis: probe, 2026-12-30. <sup>f-a8</sup>

<a id="a9"></a>
**A9 — On an article, book or preprint page, screen readers announce the ROR logo beside an affiliation as an unnamed link** · 🐞 · low.
On a published article's, book's or preprint's page, each affiliation
picked from the Research Organization Registry has a small ROR logo
beside its name. The logo is a link to the organisation's registry record,
but the link has no text and no label. A screen reader announces it as
a link with no name, with nothing to say what it leads to.

Usually the organisation's name is printed beside the logo, so only the
link's purpose is hidden. When the organisation was saved without a name
(pkp-e2e [#754](https://github.com/pkp/e2e/issues/754)),
the logo stands alone, and a screen-reader user meets only this unnamed
link.

The link is in the three apps' own page templates, which the default
theme uses. On a press, it shows only on books with fewer than five
contributors. With five or more, the book page lists names and
affiliation names only, with no logos.
Basis: probe, 2026-10-03 and 2026-12-30. <sup>f-a9</sup>

<a id="a10"></a>
**A10 — The typed affiliation's name boxes are announced wrongly** · 🐞 · low.
In the Affiliations field's editor for an institution entered by hand,
a screen reader reads the primary language's box out with both
languages' labels run together, and the second language's box has no
label at all. A click on the second label puts the cursor in the first
box, for a sighted mouse user too. The names save correctly. It shows
wherever a contributor is edited, in the workflow and the submission
wizard, once two or more metadata languages give the entry a box each.
Basis: probe, 2026-12-30. <sup>f-a10</sup>

<a id="a11"></a>
**A11 — A failed registry search kills the institution search for the rest of the panel** · ❓ · minor.
After any failed registry search, with an "ROR API Error" dialog or the
plain "Error" one, dismissing the dialog does not bring the search back.
New queries fire no registry lookup and offer only the typed text itself,
until the Edit panel is closed and reopened. The rate-limited dialog's own
advice, "Please wait a moment before continuing to search.", cannot work
in place. Only the advice to reload the page does. The text just searched
is left picked as a typed entry, so hand-typed entry keeps working.
Question: should dismissing the dialog, or a short wait, re-enable the
registry search, as the dialogs' wording implies? Lean: yes. Two of the
three "ROR API Error" messages advise retrying, and no retry is possible
without reopening the panel.
Basis: probe, 2026-12-30. <sup>f-a11</sup>

<a id="a16"></a>
**A16 — The auto-created contributor can lack a Country, then every edit demands one** · ❓ · user-visible.
The submitting author's auto-created contributor copies the country from
their user profile, and some accounts have none. Accepting an invitation
and self-registration both require a country. The installation's own
administrator, invited as Author, is asked for none, and the Users XML
Plugin {OJS OMP} accepts a person whose entry in the file has none.
Country is required on the contributor form, so any later edit of that
contributor, such as changing the role or adding an affiliation, is
refused until a Country is picked, in the wizard and in the workflow.
Question: should the form accept a Country that was already missing, or
should accepting an invitation and the import ask for one? Lean: real
friction, leaning bug. The editor who meets the refusal has to supply a
fact the author never entered.
Basis: probe + code reading, 2026-12-30. <sup>f-a16</sup>

<a id="a19"></a>
**A19 — The email field's label differs between installs** · ❓ · minor.
A journal, a press and a preprint server each show the contributor form's
email field under either of two labels: the same release reads "Email" on
one server and "Email address" on another, with no setting behind the
difference. The refused form's error list follows suit: "Go to Email: This
is not a valid email address." on the one, "Go to Email address: This is
not a valid email address." on the other. This spec names the field
"Email", the reading both labels contain. Question: which label should the
form carry, "Email" or "Email address"? Lean: a wording call either way;
the defect is that the server, not the product, decides.
Since: 2023-02-16 (3 years 10 months) · Basis: probe + code reading, 2026-12-30. <sup>f-a19</sup> <sup>v2</sup>

<a id="a24"></a>
**A24 — A refused "Add Contributor" still saves the contributor, so correcting it lists the person twice** · 🐞 · medium.
"Add Contributor" is refused when an institution entered by hand has no
name in the submission's language. The panel stays open with "Please
provide affiliation name in the submission primary locale." under the
field. Yet the server has already saved the new contributor, without the
institution, and the list behind the panel does not show that
contributor.

Typing the name back and pressing "Save" adds the contributor a second
time: the list then shows the same person on two rows, and only the
second row's "Edit" lists the institution. Pressing "Close" instead does
not undo the first save: after a reload, the contributor appears in the
list without the institution.

The refusal needs a deliberate edit. A typed institution always fills
the submission's language first, whatever the interface language, and
"Add" appears only once an entry is picked. The name in that language must
then be cleared under "Edit institution name", for example to keep only a
translation.
Basis: probe, 2026-12-30. <sup>f-a24</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 (OJS, OMP, OPS) corrects one sentence of the Summary: "Add" is not there at all until an entry is picked, where the report has it "disabled"; the reach, the Steps and the Cause (`PKPSubmissionController::addContributor()`) stand (2026-12-30)

<a id="a27"></a>
**A27 — A contributor's affiliations on an article, book or preprint page read "First Univ , Second Univ"** · 🐞 · low.
On a published article's, book's or preprint's page, a contributor with
two or more affiliations has them joined with a space before each comma:
"University of Tehran , Second Institute" where "University of Tehran,
Second Institute" is expected.

Every affiliation is shown; only the punctuation of the public byline is
wrong, on every item where a contributor has more than one affiliation.
Nothing outside the page carries the space: the citation tags and the
exports list each affiliation on its own.
Basis: probe, 2026-12-30. <sup>f-a27</sup>

<a id="a28"></a>
**A28 — Once a journal stops taking a language for metadata, a contributor whose institution is named in it cannot be saved, and the form shows no reason** · 🐞 · medium.
A hand-entered institution (one typed in, not picked from the ROR
registry) can be named in each of the journal's metadata languages. A
manager can later stop taking one of those languages: on the "Languages"
tab of Settings › Website › "Setup", in the "Submission Languages"
table, they untick its "Metadata" box. The contributor's "Edit" window
then shows the institution with name boxes for the remaining languages
only, and "Save" in that window is refused, even with nothing changed.
The page says "The form was not saved because 1 error(s) were
encountered. Please correct these errors and try again.", no message
appears under any field, and "Save" stays disabled.

The server refuses the institution's name in the unticked language,
which the window no longer shows, so there is nothing on the form to
correct. No change to that contributor can be saved while the
institution holds that name. The author of an unfinished draft is stopped
the same way in the submission wizard. Two ways get past it, and nothing
on screen points to either: remove the institution and add it again by its
name, or have a manager tick "Metadata" for the language again.

It happens only on a submission with no other text in the unticked
language. When the submission's title or a contributor's name is written
in that language, the form keeps offering it and the save goes through.
Basis: probe + code reading, 2026-12-30. <sup>f-a28</sup>

<a id="a32"></a>
**A32 — A program that sends back a contributor exactly as it read it is refused over an empty field it never set** · 🐞 · low.
A program that reads a contributor through the install's programming
interface and sends the record back, unchanged or with one field changed,
expects it saved. The edit is refused with "This field must be true or
false.": the read gives the field that says whether ORCID verification was
requested as empty for every contributor whose ORCID iD was never
requested, and the edit does not take an empty value there. On a press the
volume-editor field is refused the same way while it is empty, as it is
for every contributor not saved in an Edited Volume's wizard.

With an ORCID iD stored, even unchanged, the edit is also refused for the
iD: "Assigning an author's ORCiD ID via the Edit/Add Author endpoints is
not permitted. To request that an author update their ORCID iD, please use
the "orcid/requestAuthorVerification/{authorId}" endpoint."

The refusal names the field, and nothing is changed. Sent without the
empty fields and without the iD, the record saves, the iD is kept and
nothing is lost. A contributor without an iD whose verification has been
requested saves as read on a journal and a preprint server.
Basis: probe, 2026-12-30. <sup>f-a32</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 (OJS, OMP, OPS) widened the refusal: a contributor with an ORCID iD is refused for `orcid` as well, even unchanged and with the empty fields left out, so the report's Way round ("leave out of the record the fields whose value is `null`") and its Proposed fix (accept `null` for the flags) are not enough for that contributor; the iD has to be left out too, and is then kept (2026-12-30)

<a id="a37"></a>
**A37 — "Jump to next error" pressed with the Enter key does not go to the error** · 🐞 · minor.
On a refused contributor form a click on "Jump to next error", or the
space bar, brings the refused field into view. Pressed with the Enter key,
it leaves the form where it is, so a person who works with the keyboard
has to look for the field themselves. The screen reader's "Go to {Field}:
…" buttons behave the same.

The form is a shared one, so the other panels that use it are expected to
do the same.
Basis: probe + code reading, 2026-12-30. <sup>f-a37</sup>

<a id="a38"></a>
**A38 — An email address longer than 90 characters makes "Save" fail instead of being refused** · 🐞 · minor · crash: server.
In "Add Contributor", a well-formed email address of 94 characters should
be saved, or refused with a message under Email. Instead the save fails on
the server with "An unexpected error has occurred. Please reload the page
and try again." Nothing is saved, no field is marked, and the panel stays
open. The message does not say that the address is the reason.
Basis: probe, 2026-12-30. <sup>f-a38</sup>

<a id="a39"></a>
**A39 — With two metadata languages, "Save" pressed with the cursor still in the institution box does nothing the first time** · 🐞 · minor.
A user types an institution's name under "Affiliations" and, with the
cursor still in the box, presses "Save" in "Edit" or "Add Contributor".
The text turns into a picked entry and the form stays open, saying
nothing: the name box for the other language appears and pushes "Save"
down from under the pointer. A second press saves, without the
institution, since it was never added ([A8](#a8)).

On a journal with one metadata language no box appears, and the first
press saves, again without the institution.
Basis: probe, 2026-12-30. <sup>f-a39</sup>

<a id="a40"></a>
**A40 — A contributor's institutions change order by themselves** · 🐞 · user-visible.
The first save keeps a contributor's institutions in the order they were
added. A later "Save" in that contributor's "Edit", even with nothing
changed, can put them in another order, and "Create New Version" can too.
"Edit" and the published page then show the new order. Nobody is told, and
the form has no control to put it back. Every institution is kept.

It does not happen on every save.
Basis: probe + code reading, 2026-12-30. <sup>f-a40</sup>

<a id="a41"></a>
**A41 — While an institution's name boxes are open its row has no menu** · ❓ · minor.
"Edit institution name" opens the name boxes of a hand-entered institution
and takes away the row's "Click to edit or delete" button, and "Remove
institution" with it. Pressing the status text beside the name, "1 of 2
languages completed", closes the boxes and brings the button back. Nothing
marks that text as a control, and the keyboard cannot reach it.
Question: should the row keep its menu, or the status text become a
visible control? Lean: a defect; the text should be a button.
Basis: probe, 2026-12-30. <sup>f-a41</sup>

<a id="a42"></a>
**A42 — The institution search box has no name for a screen reader** · 🐞 · minor.
The words "Type the institution name in {language}" stand above the
Affiliations search box, but they are not tied to it. A screen reader
announces the box as a combo box with no name, so its user is not told
what to type there.
Basis: probe, 2026-12-30. <sup>f-a42</sup>

<a id="a43"></a>
**A43 — After a manager saves a role's window, "Add Contributor" can open with another role chosen** · 🐞 · user-visible.
"Add Contributor" opens with the first of the journal's Author-level roles
chosen, which is "Author" on a new journal. After a manager presses "OK"
in the "Author" role's window on Settings › Users & Roles › "Roles", that
role can move to the end of the choices. "Add Contributor" then opens with
another one chosen: "Translator" on a journal, "Volume editor" on a press,
the role the manager had added on a preprint server. A contributor added
without a look at the field is credited with the wrong role.

It does not happen on every save. *[Submission
wizard](U21-submission-wizard.md#a23)* A23 has the same cause.
Basis: probe + code reading, 2026-12-30. <sup>f-a43</sup>

<a id="a44"></a>
**A44 — Two people with the same contributor's "Edit" open: the later "Save" puts back the other's changes** · ❓ · minor.
The later "Save" sends every field as its own window held it when it
opened. One person changes the family name and adds a Homepage URL; the
other, whose window was already open, then changes the given name. The old
family name is back and the address is gone, and neither person gets a
notice.
Question: should the later save warn that the contributor has changed
since the window opened? Lean: yes, a warning is owed; the first person's
work is lost unseen.
Basis: probe, 2026-12-30. <sup>f-a44</sup>

<a id="a45"></a>
**A45 — When someone else has just deleted a contributor, that row's buttons fail, and "Save Order" stores only part of the order** · 🐞 · minor · crash: server.
A list that is open while someone else deletes one of its contributors
keeps that row until a reload. "Delete" and "Edit" on it open an "Error"
window: "The requested resource was not found."

"Set Primary Contact" on that row, and "Save Order", fail on the server
and open an "Error" window too. After the failed "Save Order" the list
shows the order just made, but only the rows above the deleted one were
stored, so a reload shows neither the old order nor the new one.
Basis: probe, 2026-12-30. <sup>f-a45</sup>

<a id="a46"></a>
**A46 — An order that was never saved stays on screen and looks saved** · 🐞 · user-visible.
In ordering mode, with a row moved, choosing another entry of the
workflow's menu asks nothing. Back on "Contributors", the rows stand in
the moved order under the normal buttons, as after "Save Order", while
"Preview" shows the stored order. A reload drops the moves. In the
submission wizard "Continue" does the same, and "Review" lists the
contributors in the order that was not saved.

"Close", the Escape key, a reload and the browser's Back in ordering mode
drop the moves with no question.
Basis: probe, 2026-12-30. <sup>f-a46</sup>

<a id="a47"></a>
**A47 — "Save Order" on a long contributors list stores only part of the order** · 🐞 · user-visible · crash: server.
On a list of 70 contributors, "Save Order" stores the moves made near the
top and loses those made near the end. No message shows, and the list
jumps back to the old order there.

On a list of 45 contributors with two affiliations each, a press does the
same. A journal and a preprint server fail on the server instead: an
"Error" window opens, the list keeps showing the order just made, and a
reload shows that only the moves near the top were stored. A list of 45
contributors without affiliations is stored in full.
Basis: probe + code reading, 2026-12-30. <sup>f-a47</sup>

<a id="a48"></a>
**A48 — An editor who also reviews the submission anonymously sees an empty Contributors list** · 🐞 · user-visible.
An assigned Section Editor who also has a review of the submission of the
type "Anonymous Reviewer/Anonymous Author" opens the workflow's
"Contributors" and reads "No items found." under "Order", "Preview" and
"Add Contributor". The three "Preview" formats are empty, and the
workflow's header names no contributor. "Add Contributor" saves with no
message, and the list still reads "No items found.", after a reload too,
so the editor can add the same person again and again. A Journal Manager
sees the earlier contributors and the new one.

With a review of either other type the same editor sees and edits the full
list. *[Stage participants](U35-stage-participants.md#a11)* A11 says how
an editor comes to be such a reviewer.
Basis: probe, 2026-12-30. <sup>f-a48</sup>

<a id="a49"></a>
**A49 — The Native XML Plugin ticks "Publication Lists" again on every contributor** · 🐞 · minor.
A contributor unticked under "Publication Lists" before the item is
exported with the Native XML Plugin is ticked on the imported item, and
its "Preview" names them under "Publication Lists" again. Neither the
export nor the import says so.
Basis: probe + code reading, 2026-12-30. <sup>f-a49</sup>

<a id="omp1"></a>
**OMP1 — Five or more contributors compact the book page's credits** · ✅ · user-visible.
On a press, a catalog book page with five or more contributors switches
from the full per-contributor blocks to a single flowed line of names
joined by semicolons (in French (Canada), by a raw code, Rule 14a), with
no ROR marks and no ORCID icons. This is a deliberate layout for long
author lists.
A contributor with an affiliation reads "{name}, {affiliations}" (several
joined by ", ", with no space before the comma), one without reads as
the name alone. The same line serves a chapter page's authors and an
edited volume's volume editors when they number five or more; a volume
editor's entry carries the "(ed)" suffix only when it has an affiliation,
"{name} (ed), {affiliations}", and is the bare name otherwise.
Basis: code reading + probe, 2026-12-30. <sup>f-omp1</sup> <sup>v13</sup>

<a id="omp2"></a>
**OMP2 — An Edited Volume credits volume editors** · ✅ · user-visible.
On a press, an Edited Volume's book page shows the volume's editors where
a monograph shows its contributor list: the contributors whose "Volume
Editor" box is ticked in the submission wizard (Fields), whatever their
contributor role. Each name is suffixed "(ed)", with the exception OMP1
gives for five or more (in French (Canada), a raw code replaces the name,
Rule 14a). With no box ticked, the page lists every
contributor. The catalog's listing line keeps the full contributor list,
and chapter pages carry their own author lines. The swap is the catalog's
presentation choice.
Basis: code reading + probe, 2026-12-30. <sup>f-omp2</sup> <sup>v6</sup>

### OPS

<a id="ops1"></a>
**OPS1 — The submitting author edits their own preprint's contributors** · ✅ · user-visible.
On a preprint server the author's workflow Contributors list is fully
editable on their not-yet-posted preprint. On a journal or press the
author's workflow list is read-only. This matches the preprint model, in
which authors prepare their own preprint for posting. Once the preprint is
posted, the author's list is read-only too, and it stays so after "Unpost"
until someone ticks the author's "Permissions" box again.
Basis: probe + code reading, 2026-12-30. <sup>f-ops1</sup> <sup>v1</sup>

<a id="ops3"></a>
**OPS3 — On a preprint's page, every author biography after the first falls out of the "Author Biographies" section** · 🐞 · minor.
When two or more contributors of a posted preprint have a Bio Statement,
the first biography stands under the heading "Author Biographies" with the
name in bold. The next one is a bulleted item outside the page's text
column, its name in plain type. All the text is there. A journal's article
page and a press's book page lay every biography out alike.
Basis: probe + code reading, 2026-12-30. <sup>f-ops3</sup>

### Retired

<a id="a4"></a>
**A4 — The organization "ROR ID" box takes anything** · ✅ · retired. Not on this version.

<a id="a12"></a>
**A12 — The button that deletes a contributor role is labelled with a warning question, not the action** · ✅ · retired. Not on this version.

<a id="a13"></a>
**A13 — A role name saves with a language left empty** · ✅ · retired. Not on this version.

<a id="a14"></a>
**A14 — With a single contributor role, as on an upgraded preprint server, saving any contributor fails with an error** · ✅ · retired. Not on this version.

<a id="a15"></a>
**A15 — A new contributor can land at the top of the list, varying between loads** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13821).

<a id="a17"></a>
**A17 — The affiliation completeness total may follow the publication's languages** · ✅ · retired. Overturned: not a bug.

<a id="a18"></a>
**A18 — Anonymous's required markers on Email and Country do not bind** · ✅ · retired. Not on this version.

<a id="a20"></a>
**A20 — "Add Contributor" never saves when a "Forms" language is not a metadata language** · ✅ · retired. Not on this version.

<a id="a21"></a>
**A21 — A new journal's contributor roles arrive named in the primary language only** · ✅ · retired. Not on this version.

<a id="a22"></a>
**A22 — A role name closed without saving stays on the row, and the next "Save" stores it** · ✅ · retired. Not on this version.

<a id="a23"></a>
**A23 — A CRediT role's degree prints as a raw code on a French landing page** · ✅ · retired. Not on this version.

<a id="a25"></a>
**A25 — A contributor's later CRediT rows have unnamed drop-downs, and a click on their labels edits the first row** · ✅ · retired. Not on this version.

<a id="a26"></a>
**A26 — On an article, book or preprint page with several contributors, a contributor's affiliations print in reverse order** · ✅ · retired. Not on this version.

<a id="a29"></a>
**A29 — A program saving a contributor with an unknown CRediT degree gets a server error, and part of the change is kept** · ✅ · retired. Not on this version.

<a id="a30"></a>
**A30 — A program that changes one field of a contributor through the REST API silently removes all their affiliations** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13877).

<a id="a31"></a>
**A31 — A program that edits a contributor through the REST API without the contributor type empties it** · ✅ · retired. Not on this version.

<a id="a33"></a>
**A33 — A program that names a contributor type the install does not have gets a server error, and the contributor's affiliations are deleted** · ✅ · retired. Not on this version.

<a id="a34"></a>
**A34 — Changing Contributor Type after a refused save keeps "This field is required." on optional fields** · ✅ · retired. Not on this version.

<a id="a35"></a>
**A35 — Saving a contributor with a contributor role fails, so no author can start a submission** · ✅ · retired. Not on this version.

<a id="a36"></a>
**A36 — On MySQL and MariaDB, "Add Contributor" fails while a long Native XML import runs** · ✅ · retired. Not on this version.

<a id="ops2"></a>
**OPS2 — On a preprint server, the contributor form labels "Competing Interests" with raw link markup** · ✅ · retired. Fixed upstream (pkp/pkp-lib#14083).

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-30: OJS
`1838d13871` and OMP `079b6c4f89` (both lib/ui-library `0f33b2fca9`), OPS
`807f78b9f5` (lib/ui-library `71c96fb7a6`), all three with lib/pkp
`8b5600c3fc`; the `src` trees of the two ui-library commits are identical.
Paths without an app are the same file in the three. A probe dated
2026-12-30 was driven on this version at these commits, on PHP 8.3 and
PostgreSQL, every fact in two runs per app, on journals, presses and
preprint servers made for it; the kept checks are under
`lines/stable-3_5_0/shared/playwright/checks/U41-stable-3_5_0/`:
`K1/k1.js` (access, the primary contact, the auto-created contributor, the
reviewer's data), `K2/k2.js` (the form, the names, the ways out, a
program's edits), `K3/k3.js` (affiliations and the registry), `K4/k4.js`
(order, "Preview", deletion, versions, side effects) and `K5/k5.js`
(roles, the reader pages, a press's books). Notes v1 to v16 hold what they
found, by subject. Unless a note names this version, the older probes it
dates were driven on the apps' development line; they stay as the history
of the claim.

<a id="fn-a"></a>
**a — the panel and its mount.** UI: `ContributorsListPanel.vue`
(ui-library `src/components/ListPanel/contributors/`), wrapped by
`ContributorManager.vue` (`src/managers/ContributorManager/`), mounted by
the workflow page's publication config (the `contributors` block in
`workflowConfigEditorialOJS.js` and `workflowConfigAuthorOJS.js`, both
with `canEdit: permissions.canEditPublication`); OMP and OPS inherit the
block whole (`useWorkflowConfigOMP.js`, `useWorkflowConfigOPS.js`: no app
override touches `contributors`). The "Contributors" nav entry is pushed
unconditionally by all six navigation builders, right after
`titleAbstract`, label `publication.contributors`. Panel strings:
`common.order` ("Order"), `grid.action.saveOrdering` ("Save Order"),
`common.cancel`, `contributor.listPanel.preview` ("Preview"),
`grid.action.addContributor` ("Add Contributor"). The row prints
`item.fullName` and one `Badge` with `localize(item.userGroupName)`.
Preview modal (`ContributorsPreviewModal.vue`): title
`submission.contributors` ("List of Contributors"), description
`contributor.listPanel.preview.description`, rows
`…preview.abbreviated`/`…publicationLists`/`…full` bound to the
publication payload's `authorsStringShort` /
`authorsStringIncludeInBrowse` / `authorsString`
(`PKP\publication\maps\Schema::mapByProperties()`). Preview re-fetches
the publication on open. `PKPPublication::getShortAuthorString()` takes
the first author's `familyName`, or `givenName` when empty, wrapped in
`submission.shortAuthor` ("{$author} et al.") when there are several, and
applies no publication-lists filter. `getAuthorString($userGroups,
$includeInBrowseOnly)` walks the authors in order: while the next one has
the same `userGroupId` the names are joined with
`common.commaListSeparator`; when it changes, the closed group gets
" ({role name})" if that user group's `showTitle` is on, then
`common.semicolonListSeparator`; the last group gets its role the same
way. Live-probed 2026-12-30: the entry's place, the header, the buttons and the
rows are v1 and v8, the three formats v8.
The Preferred Public Name, live-probed 2026-12-20 (Fields "Preferred
Public Name"; Rules 3, 5, 6, 7) on `stable-3_5_0` (OJS `e674e90135`, OMP
`1cd9cfbb7e`, OPS `174984c98e`, lib/pkp `9d0bd86381`), two runs each;
scratch contexts, the
Journal (Press, Server) Manager in a submitted item's workflow; kept
script `shared/playwright/checks/U41/I1220/i1220.js`, part `ppn`. The
"Edit" window's box (`preferredPublicName-en`) carried the guidance
verbatim. Quilla Brandt saved with "Dr. Ilse Moravec" (200): the row
read "Dr. Ilse Moravec" with "Author" and "Primary Contact" on the same
page and after a reload, the reopened "Edit" kept Given Name "Quilla",
Family Name "Brandt" and the box's "Dr. Ilse Moravec"; the Delete
dialog read "Are you sure you want to remove Dr. Ilse Moravec as a
contributor? This action can not be undone." ("Cancel" left the list
as it was); "Order" named the arrows "Increase position of Dr. Ilse
Moravec" and "Decrease position of Dr. Ilse Moravec"; Preview read
"Abbreviated" "Brandt et al." and "Publication Lists" and "Full" "Dr.
Ilse Moravec, Tomas Varga (Author)", with the same "Brandt et al." in the
workflow page's header. Tomas Varga saved with
"Prof. Tomas Xavier" read so on his row; the box emptied and saved
(200), the row read "Tomas Varga" again, on the same page and after a
reload. The submitter's own list (read-only on OJS and OMP, editable
on OPS) showed the same names. "Close" on an "Edit" with a name typed
and not saved shut the panel with no dialog or notice, the row
unchanged and the box empty on reopening (Rule 4).
Which language's name shows is v3.
Mechanism: `Identity::getFullName()` reads
`getPreferredPublicName()` for the current locale alone, then the given
name of that locale, then both names of `getDefaultLocale()` (the
submission's locale) when that given name is empty.

<a id="fn-b"></a>
**b — the edit gate, read-only rendering, API roles.** The panel's
`canEditPublication` comes from the same permission as the sibling
publication features ([→ edit
gate](U40-publication-metadata.md#edit-gate)): `useWorkflowPermissions.js`
takes the submission's `canCurrentUserChangeMetadata` and turns it off for
someone in an Author role at the active stage while any version is
published or scheduled. `PKP\submission\maps\Schema::canChangeMetadata()`
is true when one of the user's own assignments has `canChangeMetadata`,
the "Permissions" box; a manager or administrator has it without the box
only while they hold no assignment on the submission, so a manager
assigned as Copyeditor follows that assignment's box. The server's own
check for the writes, `Repo::submission()->canEditPublication()`, is true
for every manager-level account. The box starts from the role's
`permitMetadataEdit` (`registry/userGroups.xml`): on in OJS and OMP for
the manager, the editor, the production editor and the section editor, in
OPS for the manager, the moderator and the Author; off for the Guest
Editor, every assistant role and the OJS and OMP Author.
In the panel, `canEditPublication: false` hides "Order", "Add Contributor"
and the whole `#item-actions` slot (Set Primary Contact, badge, Edit,
Delete); nothing is rendered disabled, and "Preview" is not gated. API
(`PKPSubmissionController`): GET contributors allows Manager, Sub-editor,
Assistant, Reviewer, Author; the four writes (add/edit/delete/saveOrder)
allow Manager, Sub-editor, Assistant, Author behind
`PublicationWritePolicy`, and the edit re-runs `canEditPublication()`;
what the edit reads and takes is fn o. Primary contact: the panel PUTs
`{primaryContactId}` to the publication itself, not to a contributor
endpoint.
Live-probed 2026-12-30: v1.

<a id="fn-c"></a>
**c — the contributor form.** `PKP\components\forms\publication\ContributorForm`
(OPS carries an empty subclass, OJS none). Fields in order: `givenName`
(required, multilingual), `familyName`, `preferredPublicName`, `email`
(required, `user.email`), `country` (required, FieldSelect), `url`
("Homepage URL"), `orcid` (FieldOrcid, only when `OrcidManager::isEnabled()`,
placed after `url`), `competingInterests` (required multilingual
FieldRichTextarea, only when the context's
`requireAuthorCompetingInterests` is on), `biography` ("Bio Statement
(e.g., department and rank)"), `affiliations` (FieldAffiliations),
`userGroupId` (`submission.submit.contributorRole` "Contributor's role",
FieldOptions of type `radio`, value the first of the context's
`UserGroup::withRoleIds([Role::ROLE_ID_AUTHOR])`; with one such group a
hidden field holding it), `includeInBrowse` (FieldOptions, default true,
"Publication Lists"). OMP's subclass adds `isVolumeEditor`
(`author.volumeEditor` "Volume Editor", `author.isVolumeEditor`) for a
submission whose `workType` is an edited volume. Only the wizard builds
that subclass (`APP\components\listPanels\ContributorsListPanel` via
`APP\pages\submission\SubmissionHandler`); the workflow's form comes from
`PKPDashboardHandler::index()`, `new
\PKP\components\forms\publication\ContributorForm('emit', [], null,
$context)`, the shared class, so its save sends no `isVolumeEditor` and the
stored value stays.
The form's languages in the workflow are the submission's metadata
languages (`setLocalesForSubmission`), so a "Forms" language outside
"Metadata" adds no box. A missing required field is caught in the browser
(`Form.vue` `validateRequired()`), with no request sent; the footer
disables Save while the form holds any error (`FormFooter.vue`). A refusal
by the server (400) goes to the same foot with the page notice; a value of
spaces alone passes the browser's check and is refused there. The form's
fields, messages and ways out, live-probed 2026-12-30, are v2; the CRediT
Plugin's added field is note q. "Volume Editor" missing after submission
is reported as [pkp-e2e#1214](https://github.com/pkp/e2e/issues/1214)
([docs/issues/pkp-lib-13316-volume-editor-box-missing-after-submission.md](../../../../docs/issues/pkp-lib-13316-volume-editor-box-missing-after-submission.md)),
seen on this version 2026-12-30 (v6).
A contributor removed elsewhere (Rule 4), seen on `stable-3_5_0` on
2026-12-24 in *ORCID integration*'s build (kept script
`lines/stable-3_5_0/shared/playwright/checks/U04-stable-3_5_0/K3/k3.js`):
"Save" answered "The requested resource was not found." and the form
stayed; a form closed with unsaved changes asked nothing. On 2026-12-30
the row was still in the list after "Close" and gone after a reload, in
the workflow and in the wizard (v8).

<a id="fn-d"></a>
**d — affiliations.** Model `PKP\affiliation\*` + `author_affiliations`
tables; `affiliation.json`: `ror` (regex
`0[a-hj-km-np-tv-z0-9]{6}` and two digits after `https://ror.org/`,
pkp-lib#13752 for issue pkp-lib#12899, `03d5890f72`) XOR
multilingual `name` —
`Repository::saveAffiliations()` nulls the manual name whenever a ROR is
set; validation strings `author.affiliationRorAndNameEmpty` ("Please
provide a ROR affiliation or at least one affiliation name.") and
`author.affiliationNamePrimaryLocaleMissing`. The first is an API-side
guard with no observed screen path: every empty-name path from the form
returns the primary-locale message instead, since "Add" is never there
without a pick and both kinds of pick carry a name.
No count limit exists anywhere (schema, validation, UI). UI `FieldAffiliations.vue` +
`FieldAffiliationsRorAutoSuggest.vue`: browser queries
`https://api.ror.org/v2/organizations` directly (fires from 4 typed
characters, 400 ms debounce); suggestion rows show `ror_display` name,
country, ROR icon and a registry link ("Open link in a new tab.");
`allowCustom: true` offers the typed text as the manual path, from the
first letter on (primary locale name only, then per-locale boxes:
`user.affiliations.typeTranslationNameInLanguageLabel`,
`translationsSomeAvailable` "{$count} of {$total} languages completed";
the complete state has its own string, "All translations available").
Row actions: `user.affiliations.translationEditActionLabel` ("Edit
institution name", absent on ROR-backed rows) /
`translationDeleteActionLabel` ("Remove institution"), both behind the
typed row's expander button, accessible name "Click to edit or delete".
The word "Selected" beside a picked entry is there for screen readers
only. Delete modal
`user.affiliations.deleteModal.title/message`. Registry-error modals:
`user.affiliations.error.rorApi*`, one per errored search, titled "ROR API
Error" with a single "OK": 429 "Too many requests have been sent to the
ROR API. Please wait a moment before continuing to search.", 5xx "The ROR
API service is currently unavailable. Please refresh the page or try again
later.", 410 "The ROR API service in this installation is deprecated.
Please contact your system administrator."; any other failure opens the
general "Error" window. After any of them the typed text becomes a
pre-picked typed entry and the query watcher stays blocked for the panel's
life —
`hasError` is cleared only by a successful fetch, which nothing
in-panel can trigger (A11); a reopened panel searches normally. A registry pick POSTs
to the install's own `rors/` API — `PKPRorController::addOrEdit()`
returns the cached record without any registry call when one exists,
otherwise re-fetches `https://api.ror.org/v2/organizations/{id}`
server-side (10 s timeout; per-user 20/60 s and global 40/300 s rate
limits with their own 429 strings; failure → 404, basis of A5).
Display: `Affiliation::getAffiliationName()` prefers the cached registry
record's names, falling back to the stored manual name. User-profile
bridge: `Repository::migrateUserAffiliation()` copies the profile's
plain-text `affiliation` per locale into the contributor's `name` and
never sets `ror` (pkp/pkp-lib#13274, `5840f7d737`), and fills the submission
locale from whichever language the profile has (`getLocalizedData()`)
when it has none there. `Repo::author()->newAuthorFromUser()` copies the
given name, family name and biography in the languages the submission
takes, and with no given name in the submission's language puts the
default language's given name there, not the family name; country, email,
URL and the ORCID iD, verified or not, are copied as they are. A language change inside the wizard asks for the
copied name in the new language like any typed institution, by design:
[Submission wizard](U21-submission-wizard.md) A13. The profile/masthead field itself is `user.json`'s plain multilingual
`affiliation` string, separate machinery. The list's order:
`PKP\affiliation\Collector::getQueryBuilder()` sets none, so the rows come
as the database holds them, which a later save can change (A40, f-a40).
The boxes and the total follow `$submission->getPublicationLanguages()`,
the languages ticked under "Metadata" together with those the submission
is written in or holds text in; a total that differs between two
submissions of one journal (A17, retired) is that rule at work. The field,
live-probed 2026-12-30, is v4; the profile's copy is v16.

<a id="fn-e"></a>
**e — contributor roles.** A contributor's role is a user group:
`authors.user_group_id`. The form offers the context's groups with
`Role::ROLE_ID_AUTHOR` (fn c). Defaults from each app's
`registry/userGroups.xml`: OJS Author, Translator; OMP Author, Volume
editor, Chapter Author, Translator; OPS Author.
`PKP\userGroup\Repository::installSettings()` creates them with
`showTitle` true and fills the name in each of the site's installed
languages from the group's locale key (`default.groups.name.author`
"Auteur-e", `.translator` "Traducteur-trice" in lib/pkp's
`locale/fr_CA/default.po`; `.chapterAuthor` "Auteur du chapitre",
`.volumeEditor` "Rédacteur/Rédactrice en chef du volume" in OMP's). The
role window is `UserGroupForm` with `userGroupForm.tpl`:
`settings.roles.from` ("Permission level"), `settings.roles.showTitles`
("Show role title in contributor list"); for a new group the form sets no
`showTitle`, so its box starts unticked. Removal is
`UserGroupGridHandler::removeUserGroup()`: it refuses while
`userUserGroups()` counts anyone (`grid.userGroup.cantRemoveUserGroup`)
and a default group (`grid.userGroup.cantRemoveDefaultUserGroup`), else
deletes the group (`grid.userGroup.removed`). It does not look at
`authors`, whose foreign key `user_group_id` is declared
`onDelete('cascade')` (`SubmissionsMigration.php`, the `authors` table). Live-probed 2026-12-30:
the French names in the role windows, the box ticked on every default role
and unticked in "Create New Role" are v9; both refusals and a removal with
contributors left are v11.

<a id="fn-f"></a>
**f — delete, order, silence.** Delete dialog: title + confirm
`grid.action.deleteContributor` ("Delete Contributor"), message
`grid.action.deleteContributor.confirmationMessage`. Server:
`PKP\author\Repository::delete()` → `DAO::delete()` nulls
`publications.primary_contact_id` when it pointed at the deleted author (no
replacement: A2) and re-numbers the remaining sequence. Ordering:
`Orderer.vue` up/down (`common.orderUp/orderDown` carry the row title);
save PUTs `contributors/saveOrder` (`Repo::author()->setAuthorsOrder()`,
0..n); "Cancel" restores the order from before and re-fetches. A new
contributor takes the highest sequence plus one (`DAO::getNextSeq()`,
which tests `$seq !== null`) and the author collector breaks ties by
`author_id` (pkp/pkp-lib#13821, `a636ee3eaa`, 2026-11-16), so the
auto-created author's 0 is followed by 1 and an "Edit" saved with nothing
changed keeps its place, on contributors stored with tied sequences too.
Silence: no mail, notification or event-log call in `classes/author/` or
`classes/affiliation/`; the publication's own save logs
`submission.event.general.metadataUpdated` ("Submission metadata
updated"), which is what "Set Primary Contact" writes (fn b).
Live-probed 2026-12-30: v7 (order) and v8 (deletion, silence).

<a id="fn-g"></a>
**g — versioning.** `PKP\publication\Repository::version()` clones every
author onto the new publication (id nulled, `publicationId` re-keyed;
affiliations, `userGroupId` and `seq` kept) and re-points
`primaryContactId` at the clone of the old primary contact. OMP's override
also re-links chapter authors (*Chapters & work type*); OJS's and OPS's
touch no author code. Live-probed 2026-12-30: v7.

<a id="fn-h"></a>
**h — reader surfaces.** OJS `templates/frontend/objects/article_details.tpl`
(authors section: `getFullName()`, the affiliations loop with
`getLocalizedName()` and the ROR-icon link to `$affiliation->getRor()`, the
user group's `getLocalizedData('name')` only `{if
$authorUserGroup->showTitle}`, ORCID icons; biographies section
`submission.authorBiographies` / `submission.authorBiography` with
`submission.authorWithAffiliation`). OPS `preprint_details.tpl` and OMP
`templates/frontend/components/authors.tpl` (book page and chapter pages)
have the same loop without a role name; OMP's has the <5 / ≥5 branch (OMP1)
and the edited-volume `$editors` swap (OMP2). Listings: OJS
`article_summary.tpl` and OPS `preprint_summary.tpl` print
`getAuthorString($authorUserGroups)` with no publication-lists filter; OMP
`monograph_summary.tpl` passes `true` (A3). No frontend template reads
`primaryContactId`. Role names go through `getLocalizedData()`, which
passes over an empty value of the reader's language to the next language
holding one. The Native XML Plugin has no `preferredPublicName` in any of
its filters or in `pkp-native.xsd` (searched in the three apps' shared
plugin).
A3's listings, seen on `stable-3_5_0` on 2026-12-24 in *Search*'s build
(kept script
`lines/stable-3_5_0/shared/playwright/checks/U15-stable-3_5_0/K1/k1.js`):
an unticked contributor is named in the search results of a journal and a
preprint server, not of a press. Live-probed 2026-12-30: the pages and
listings are v12, a press's books v13, the names by the reader's language
v3, the Native XML Plugin v15.

<a id="fn-i"></a>
**i — the wizard mount.** `PKPSubmissionHandler::getSteps()` pushes the
Contributors step unconditionally (`SECTION_TYPE_CONTRIBUTORS`;
`getContributorsStep()`); the panel is built with `canEditPublication:
true` hard-coded — always editable inside the wizard. Review step
`review-contributors.tpl`: per-author name + "Primary Contact" badge +
one role badge; empty-list warning `submission.wizard.noContributors` ("No
contributors have been added for this submission."). Live-probed
2026-12-30 (v1, v8, v16): every control for the draft's author, and for a
manager, Editor or administrator who opens the draft; the list emptied by
its author, and "Review" with the warning. OMP's handler builds its own
panel, with the form that has "Volume Editor" (fn c); OJS and OPS have no
override. Step order, gates and the auto-created contributor: U21's
territory (its Rule 5 and probes).

<a id="fn-j"></a>
**j — competing interests.** Context setting
`requireAuthorCompetingInterests` (`context.json`), checkbox in
`PKPMetadataSettingsForm` — `manager.setup.competingInterests`
("Competing Interests") /
`manager.setup.competingInterests.requireAuthors` ("Require submitting
Authors to file a Competing Interest (CI) statement with their
submission.") — rendered on Settings → Workflow → Metadata in all three
apps (no app touches the field). Author-side enforcement:
`PKP\author\Repository::validate()` requires the primary-locale
`competingInterests` when the setting is on
(`author.competingInterests.required` — API-side; from the form the
client-side required check refuses first, see fn c). Form field:
required multilingual `FieldRichTextarea` (`author.competingInterests`
+ `.description`, one copy for the three apps). Live-probed 2026-12-30 on
this version (Actors row 6; Settings; OJS, OMP, OPS; `K1/k1.js`, part
`gates`; `K2/k2.js`, part `ci`): the checkbox there and saving for the
Journal Manager, Editor, Production Editor and Site Administrator (on OPS
the manager and the administrator), the access-denied page for a Section
Editor (Moderator), a Copyeditor and an Author; the setting off by
default; on, the required field in "Add Contributor" and "Edit", workflow
and wizard; off, the field gone and the statements kept, through an edit
saved meanwhile too; on again, the statements back in both languages.

<a id="fn-k"></a>
**k — the registry cache.** Table `rors` + `ror_settings`
(`ror.json`: "this table is a cache of the data dump"). Scheduled task
`PKP\task\UpdateRorRegistryDataset`: downloads the ROR data dump (via
its Zenodo record), verifies the checksum, upserts every record's names
and display locale, never deletes records absent from a new dump;
registered monthly (`PKPScheduler`, `withoutOverlapping`) and run once
at install/upgrade; failures land in the scheduled-task log
("Update ROR registry dataset cache"), invisible on screen. No config
or context setting gates any of it; no app subclasses any ROR class
(empty chains). The install's `rors/` API (Manager, Sub-editor,
Assistant, Author; POST-only in practice — the two GET routes have no
caller in any app's UI). Live-probed 2026-12-30 on this version (Side
effects; Rule 16; OJS, OMP, OPS on a server that reaches the registry;
`K3/k3.js`, part `connected`), the record read in the database beside the
screens: nothing stored for the institution before "Add", its record after
it, University of Padua with its six names (ca, de, en, fr, it, sl) and
Université de Montréal with its two. Acronyms and aliases are not stored.

<a id="fn-l"></a>
**l — anonymized review.** `AnonymizeData::submissionsToAnonymizeByAuthor()`
lists the submissions the reviewer has an assignment on whose method does
not show the authors; `PKP\publication\maps\Schema::mapByProperties()`
then empties `authors` and the three author strings, `getContributors`
answers an empty list and `getContributor` refuses. No review page asks
for the contributor list, in any review type; the names come in the answer
of the "View All Submission Details" window alone. Live-probed 2026-12-30:
v14.

<a id="fn-m"></a>
**m — the legacy contributor grid (unreachable).** The older grid
(`PKP\controllers\grid\users\author\AuthorGridHandler`, with
`authorForm.tpl` and its cell templates) has no mount site in any of the
three apps: every template, page, script, plugin and class was searched
for its route, and only its own class files and templates name it. The
QuickSubmit plugin, which used it, is not among the plugins the apps ship.
OPS lacks the app-side `AuthorForm` the handler instantiates. No screen
reaches it, so it is recorded here and left out of rules, scenarios and
probes.

<a id="fn-o"></a>
**o — the contributor edit through the API (Rule 4a).** The edit is
`PUT /index.php/{journal}/api/v1/submissions/{id}/publications/{id}/contributors/{id}`
(`PKPSubmissionController::editContributor()`), and a `GET` of the same
address is the read. A program outside the browser sends the account's
API key as `Authorization: Bearer <key>`
(*[User profile](U03-user-profile.md)*), for one `curl -X PUT -H
"Authorization: Bearer <key>" -H "Content-Type: application/json" -d
'{"givenName":{"en":"Dana"}}' <address>`. The panel's "Save" sends it as a
`POST` with `X-Http-Method-Override: PUT`. What the edit takes, by the
code: `userGroupId`, when sent, must be a group with
`Role::ROLE_ID_AUTHOR`, else 400 `submission.upload.invalidUserGroup`
("Missing or invalid user group!"), and the add checks it the same way;
`Repo::author()->validate()` refuses an empty value for a required
property that is sent (`email`, `givenName`, `userGroupId`,
`publicationId`: "This field is required.") and lets a missing one pass;
with `requireAuthorCompetingInterests` on it refuses any edit without the
statement in the submission's language
(`author.competingInterests.required`); it refuses any `orcid` that is
sent other than an empty one (`api.orcid.403.cannotUpdateAuthorOrcid`,
quoted in Rule 4a); a request carrying `affiliations` has the list
replaced by the one sent, and one without the key leaves it
(`array_key_exists('affiliations', $params)`, pkp/pkp-lib#13877,
`ca850b44be`, 2026-11-25). The record read has `userGroupId` and
`userGroupName`, `orcidVerificationRequested: null` for a contributor whose
iD was never requested, and on OMP `isVolumeEditor: null`.
Live-probed on `stable-3_5_0`, 2026-10-19: OJS `007c2cd0d6`, OMP
`2d575f2506`, OPS `e737a9e465`, PKP's default dataset (pkp/datasets
`eaf024c5`), `dbarnes` on `publicknowledge` with the signed-in page's CSRF
token, two runs per app, each on a fresh reset: an edit sending
`{givenName}` answered 200 and kept the family name, email and country;
the form's own "Save" with the given name changed answered 200 and kept
the affiliation; the record as read is f-a32 (kept script
`shared/playwright/checks/U41/H19/h19.js`). Again on 2026-10-29 (lib/pkp
`a6ed3df00a`; OJS `851416bc2d`, OMP `50b83d1e67`, OPS `bd0ef09fd6`; kept
script `shared/playwright/checks/U41/H29/h29.js`): the form's "Save" kept
the rest, and "Close" asked nothing. An edit without the affiliations
removed them on this version until #13877; on 2026-12-30 it kept them. The
refusals and the kept fields, live-probed 2026-12-30, are v10.

<a id="fn-p"></a>
**p — registry names in a language with no two-letter code (Rule 16).**
The registry copy keys its names by two-letter language code
(`ror_settings.locale`: `en`, `de`, …). `Ror::getNameForLocale()` maps
a submission language to that code through
`LocaleConversion::getIso1FromLocale()` and falls back to the record's
display locale when the code is missing or the registry has no name in
it; `Affiliation::getAffiliationName()` and `getLocalizedName()` go
through it (pkp/pkp-lib#12520, pkp-lib#13745, `5bd26ee348`). Driven on
`stable-3_5_0` on PKP's default test dataset, OJS, OMP and OPS, with `ckb`
added to the site's installed languages and the journal's submission and
metadata languages (SQL), University of Padua
(`https://ror.org/00240q980`) added to the first unpublished submission's
first author: the API gives `"ckb": "University of Padua"`, and "Save"
answers `200` and closes the panel, the registry entry kept with no names
of its own; at the PR head `7df8c6abac` on 2026-11-06 and again after its
merge on 2026-11-10. Before the fix (`40990d1523`) "Save" was refused with
`400` and the panel stayed open. Kept walk
`shared/playwright/checks/sync/pkp-lib-12520/walk.js`. Live-probed
2026-12-30 on this version (Rule 16; OJS, OMP, OPS; `K3/k3.js`, part
`nolang`): on a submission in Central Kurdish, in Kabyle and in Dari, the
first save and an unchanged second one went through.

<a id="fn-q"></a>
**q — the CRediT Plugin.** `plugins/generic/credit/CreditPlugin.php`,
shipped with OJS and OPS, not with OMP: `addCreditRoles()` adds the
`creditRoles` field to the contributor form (`Form::config::before`); with
the plugin's own setting `showCreditRoles` on, `submissionDisplayFilter()`
writes the ticked roles into the landing page. Live-probed 2026-12-30 on
this version (Fields "CRediT Roles"; Settings; Rule 14; OJS, OPS;
`K2/k2.js`, parts `credit`, `gates`): "CRediT Plugin" on Settings ›
Website › "Plugins", unticked on a new journal and preprint server;
ticked, the 14 checkboxes last in the form, none required, in the workflow
and the wizard; the landing page without them until "Show CRediT roles by
author names on article landing pages." was ticked, then
"Conceptualization" and "Software" under the name, in French
"Conceptualisation" and "Logiciel(s)"; the plugin unticked, the field gone
and the ticks kept, through an edit saved meanwhile too, and back when it
was ticked again. A press's "Plugins" lists none (part `gates`).

<a id="fn-s1"></a>
**s1 — scenario 1 seeding.** One scratch submission (any stage before
publication) in the seeded journal, submitted by an author account so
the auto-created contributor exists; Journal Manager account. Every
other contributor is added through the panel: a submission's
`contributors[]` key answers 400 on this version, as it does in every
scenario below. Mail is read in the mail catcher (Mailpit,
`http://127.0.0.1:8025`), scoped by the submitter's address, so the
submitter is a throwaway account (created on a scratch context, the only
place users are created, and submitting to the seeded journal); the
absence is read against a positive control the test itself sends the same
way (scenarios.md "Mailpit"). The log is the submission's Activity Log &
Notes → History. The screen-reader list is the foot's "Go to …" buttons
in the accessibility tree, none drawn on screen (v2; the email field's own
label is A19's, so the suites match "Email" and "Email address"). The
server's three refusals are the panel's `POST`, answered 400 (v2). The
"Back" read opens the submission's workflow from the dashboard first, so
the browser has a page to go back to. The Section Editor (a Moderator on
OPS) is seeded in the submission's `participants[]` with the role key
`sectionEditor`, whose default assignment may edit the list: a roster
account on the seeded journal, a throwaway one where a suite runs the
scenario on a scratch context. "Robin Vale" is the one removed because no
later step needs it; no button of its stale row is pressed (A45). Kept
walk: `K2/k2.js`, parts `form` and `ways`. All three apps.

<a id="fn-s2"></a>
**s2 — scenario 2 seeding.** A scratch submission of its own (the
roster author as submitter), `published: true`, because "Create New
Version" is offered on a published version alone; plus one contributor
added through the panel, the two with distinct family names; scenario 1's
submission is not reused, its Control having moved the primary contact.
The format strings refresh because Preview re-fetches the publication.
The Preview read and the Control are taken before any "Save Order" on the
submission, in all three apps: the order a new contributor takes with no
saved order is what they read. The version copy: the typed affiliation is
added through the contributor form before the copy, no seed key existing
for it. An item published from Copyediting lands on that stage's page
after "Yes", so "Contributors" is chosen again. The Preferred Public Name
runs on the added contributor through its "Edit" (the box
`preferredPublicName-en`), after the saved order has put it first, so
"Abbreviated" reads its own family name; the arrows' names are their
accessible names, and the box is emptied before the version copy. The new
version holds one institution, so A40 does not touch the read. Kept walk:
`K4/k4.js`, parts `order` and `version`. All three apps.

<a id="fn-s3"></a>
**s3 — scenario 3 seeding.** A scratch submission of its own, taken to
Production with `decisions: ['skipExternalReview', 'sendToProduction']`
(a preprint server has the one stage and needs none), with no `issue`;
its submitter is a throwaway account for the mailbox read's scoping (as
s1), plus a second contributor added through the panel; the OMP suite
runs it on a scratch press. The journal's published issue is the seeded
journal's current one. The submitting author's contributor is the seeded
primary contact (created at submission). The log read is Activity Log &
Notes → History; the mailbox read and its positive control as in s1. On a
journal the "Save" of "Select an issue to schedule for publication" may
add a "Submission metadata updated" line of its own (*Publish, schedule &
versions*, Side effects), so the Control counts right before and right
after each delete and never reads a total. Kept walk: `K4/k4.js`, parts
`remove` and `silence`. All three apps.

<a id="fn-s4"></a>
**s4 — scenario 4 seeding.** A scratch journal with a second submission
language through `supportedLocales` and `supportedSubmissionLocales`
(scenarios.md "`context`"), which keeps the metadata languages in step,
so the fresh entry's total is 2; the contributor edited is one added
through the panel, with "Canada". The registry search runs in the browser
against the public registry; the suites answer it themselves (`page.route`
on `https://api.ror.org/**`), so the public registry is never reached:
one v2 record for Simon Fraser University (`https://ror.org/0213rcc28`,
country "Canada"), one for Université de Montréal
(`https://ror.org/0161xgx34`, country "Canada", its display name French,
its English label "University of Montreal"), and an empty list for every
other text. The second record is put into the install's copy of the
registry with the same fixture, `POST site` with `rors` (scenarios.md
"`rors`"); the first is never seeded, on any suite. The campaign's test
installs block the server's own internet access, so "Add" on the first
sends `POST …/api/v1/rors`, answered 404, after which A5's "Error" dialog
shows over the panel. A5 is a 🐞, so no suite asserts it (PRINCIPLES M3):
each closes the dialog with "OK" whenever it shows, without reading it,
and asserts the suggestion (name, "Canada", the ROR mark, the record
link), the row's record link, its menu of "Remove institution" alone, and
the row kept after Save and reopen. No suite reads the order of the
entries (A40), and none asserts the lost "Tabbed Institute" (A8) or that
suggestions stay off (A11). While an institution's name boxes are open its
row has no menu (A41), so "Edit" is reopened before "Remove institution".
Before each "Save" the cursor is out of the institution box (A39). The
failure legs answer the browser's registry queries themselves: 429, 503
and 410 for the three messages, and an aborted request for no connection;
the suites fill the box in one step, as a paste does, so the text searched
is the whole name. Kept walk: `K3/k3.js`, parts `typed`, `leave`,
`registry`, `rorerr`. All three apps.

<a id="fn-s5"></a>
**s5 — scenario 5 seeding.** Scratch journal (roles are mutated) with
throwaway accounts: a manager, one author, the submission's `submitter`
and the only holder of "Author", and a `sectionEditor` (a Series Editor on
a press, a Moderator on a preprint server), assigned to the submission
through `participants[]`; no account holds "Translator", nor "Reader" on
OPS. The roles are made and changed on the screen, not with
`customRoles[]`, since the window is what the scenario reads. The role is
chosen by its name, never by its place (A43). The role is off the
contributor before "Remove", so nobody is deleted with it (Rule 13). The
seeded contributor has no Country (A16), so one is picked at its first
save. Kept walk: `K5/k5.js`, parts `roles`, `titles` and `remove`. All
three apps.

<a id="fn-s6"></a>
**s6 — scenario 6 seeding.** One published scratch submission per app with
the contributor set described; on OMP the listing is the catalog list, on
OPS the archive. The submitter's Bio Statement, "Probe Institute" and a
Country (A16) are filled in its "Edit", and the second contributor is
added through the panel, no seed key existing for them. "University of
Montreal" is picked from the suites' own answer to the browser's registry
search, its record put into the copy first with `POST site` `rors` (s4).
On OMP both books are on a scratch press, which scenario 7 also uses: the
second has five contributors, added the same way. The ROR mark is found by
its address, not by a name (A9). Kept walk: `K5/k5.js`, parts `reader` and
`books`. All three apps.

<a id="fn-s7"></a>
**s7 — scenario 7 seeding.** The scenario-6 publications, edited while
published. On OMP the scratch press is made with `series[]`,
`categories[]` and `displayNewReleases: true`, and the book with
`series`, `categories` and `newRelease: [{in: 'catalog'}]` (scenarios.md
"OMP:"). The unchanged "Save" runs first, on the first contributor of the
published version, and is read in the list after a reload and on the
landing page, signed out. The cross-app assertion pair is the point: OMP
omits; what OJS and OPS show is A3's, a 🐞, so no suite asserts it. The
"Abbreviated" read re-ticks the second contributor and unticks the first
through the same form, then reads Preview. Kept walk: `K4/k4.js`, part
`tick`. All three apps.

<a id="fn-s8"></a>
**s8 — scenario 8 seeding.** Scratch journal (the setting is mutated);
any submission with a contributor. The setting is ticked on the screen,
which is what the scenario reads, though a context key
`requireAuthorCompetingInterests` exists (scenarios.md). The label read
is the preprint server suite's: the field's label in the contributor's
"Edit", read whole apart from its required marker (note j). The seeded
contributor has no Country (A16), so one is picked before the empty save,
whose foot then counts the statement alone. Kept walk: `K2/k2.js`, part
`ci`. All three apps.

<a id="fn-s9"></a>
**s9 — scenario 9 seeding.** Seeded journal. The Author is the roster
author who submitted the scratch submission (`submitter`); the second
contributor is added through the panel by the Journal Manager (ready
account), who is also the control and opens the draft. The draft is a
second submission of the same Author with `submitted: false`
(scenarios.md: a wizard-resumable draft); its address is the wizard's,
`…/submission?id={id}#contributors` once the Contributors step is open.
Opened at that address by the Journal Manager, the wizard showed
"Details", and "Continue" pressed twice led to the Contributors step
(test run, 2026-12-30, OJS, OMP, OPS; *Submission wizard*, Rule 6a and
A24). The Section Editor is a ready account with no assignment to it. On
the seeded preprint server the first submission has `published: false`
(the OPS1 test; note b) and a third is `published: true`. The other legs
run on a scratch context from `POST scenarios/context` at the install
defaults, with throwaway accounts: a manager, an author as `submitter`, a
`guestEditor` on OJS (users.md: a press installs none), a `copyeditor` on
OJS and OMP, one account with the roles manager and copyeditor, and one
with manager and author; one
submission seeded `published: true` with no decision, so it is published
from Copyediting, where the Copyeditor has the Publication area, and the
first three in `participants[]` (`role: 'guestEditor'`, `role:
'copyeditor'` twice); and one submitted by the manager who is an author,
opened from My Submissions, since the editorial dashboard's view of it has
no Publication area. A preprint server has none of these legs. Kept walk:
`K1/k1.js`, parts `access` and `start`.

<a id="fn-s10"></a>
**s10 — scenario 10 seeding.** Seeded press. The box exists in the
wizard alone, and no seed key exists for it, so the volume is seeded
`workType: editedVolume`, `submitted: false`, with its files; the two
contributors are added on the wizard's Contributors step, where "Volume
Editor" is ticked for the second, and the wizard is submitted on the
screen. The submitting author's own entry is left unopened, since the
wizard refuses its "Save" until its box has been ticked
(*Submission wizard*). The Press Manager then takes it to Copyediting and
publishes it on the screen. The book page is the catalog's book page, the
listing the catalog list. Kept walk: `K5/k5.js`, part `edited`. OMP alone.

<a id="fn-s11"></a>
**s11 — scenario 11 seeding.** Two scratch journals from `POST
scenarios/context`, each with throwaway accounts (a manager, an author
as `submitter`, an `externalReviewer`): one at the install defaults
("Default Review Mode" "Anonymous Reviewer/Anonymous Author", seed-facts
"Settings › Workflow › Review"), one with `review.defaultReviewMode:
'anonymous'`, which is "Anonymous Reviewer/Disclosed Author"; each with
one submission seeded `decisions: ['sendExternalReview']` and
`reviewRounds: [{reviewers: [{username, status: 'accepted'}]}]` (OMP: the
external round), the builder stamping the assignment's review type from
the context's default. The traffic read is every answer to the reviewer's
page from the dashboard to the closed window, searched for the
contributor's name, captured in the browser's network view or by the
suite's response listener; the page asks for no contributor list in any
review type, so the window is what differs (notes l, v14). OPS answers 400
on `review` and `reviewRounds` (scenarios.md "OPS:"), so the suite there
carries nothing for this scenario. Kept walk: `K1/k1.js`, part `review`.

<a id="fn-s12"></a>
**s12 — scenario 12 seeding.** Seeded journal, Journal Manager (ready
account). One scratch submission; "Robin Okafor" is added through the
panel with "Canada", "Author" and the typed institution, and the edits go
to the submission's current, unpublished version. The requests are note
o's (the address, the `PUT` and its `curl` form): a by-hand tester sends
them with `curl` and the Journal Manager's API key, the fields named
`givenName`, `email`, `userGroupId` and `affiliations`, and reads a
refusal in the answer's 400 body; the suites send them in the Journal
Manager's signed-in session with `apiAs(page, 'PUT', …)` (patterns.md, "A
request replayed in a role's session"), the affiliations resent as the
`GET` of the same address gave them. The bodies: `{givenName: {en:
"Dana"}, affiliations: […]}`, `{givenName: {en: "Kim"}}`, `{email: ""}`,
`{userGroupId: <Copyeditor>, email: "kim@example.test"}`, `{affiliations:
[]}`, and the fourth with the number of "Author". "Author"'s number is the
`userGroupId` the `GET` gave; the other role's is read from the journal's
"Roles" tab. Every read is the "Contributors" page and the contributor's
"Edit" after a reload. Kept walk: `K2/k2.js`, part `api`. All three apps.

<a id="fn-s13"></a>
**s13 — scenario 13 seeding.** A scratch context from `POST
scenarios/context` with `primaryLocale: 'en'`, `supportedLocales: ['en',
'fr_CA']` and `supportedFormLocales: ['en', 'fr_CA']` (scenarios.md
"`context`"), throwaway accounts (a manager, an author as `submitter`);
one submission seeded `published: true`, on a journal in a published
issue from `issues[]` through the submission's `issue` key, and a
second from `POST scenarios/submission` with the same `submitter`,
submitted and unpublished (`published` left at its default). With no
`supportedSubmissionLocales` the context has English alone under
"Submissions" and "Metadata" (scenarios.md "`context`"), so French is
a "Forms" language outside "Metadata". "Claire" is added in the Journal
Manager's English session, before any role window is saved; "Noor Haddad"
after it, the role chosen by name (A43). The new role is made on the
screen, its French boxes left empty. The Preferred Public Name is typed
through "Edit" on the published submission's submitting author (the box
`preferredPublicName-en`; no seed key exists for it); the seeded
contributor has no Country (A16), so one is picked. Its row is then read
at `/fr_CA/`, the manager's last read, because that address switches the
session's language. The French pages are the listing at `/fr_CA/` (an
issue's table of contents, the catalog, the archive) and on OJS the
article page, read signed out; the English pages at `/en/`. Kept walk:
`K5/k5.js`, part `titles`. All three apps.

<a id="fn-s14"></a>
**s14 — scenario 14 seeding.** A scratch context from `POST
scenarios/context` with `supportedLocales`, `supportedFormLocales` and
`supportedSubmissionLocales` all `['en', 'fr_CA']` (scenarios.md
"`context`"), throwaway accounts: a manager, and an author whose
`users[]` entry has the name "Quilla Brandt" and `affiliation: {en:
"Quayside Harbour Institute"}`. The English submission is seeded with that
`submitter` and `locale: 'en'`, submitted; the French one is begun on the
screen, since the copy of the profile is what the scenario reads. The
manager's and the Author's reads in English use `/en/` addresses, the one
French read `/fr_CA/`, after which the session is put back to English.
The draft is never saved for later, so its address opens on "Details"
each time, with "#contributors" at its end too (test run, 2026-12-30: that
ending read on OMP; note s9), and each read goes on to the Contributors
step.
The suites answer the browser's registry search with an empty list, as in
s4. Before "Save" the cursor is out of the institution box (A39). Kept
walks: `K1/k1.js`, part `start`; `K3/k3.js`, part `kept`. All three apps.

<a id="fn-s15"></a>
**s15 — scenario 15 seeding.** Scratch journal or preprint server (the
plugin is journal-wide) with throwaway accounts (a manager, an author as
`submitter`) and one submission seeded `published: true`. The plugin and
its own setting are ticked on the screen: the scenario reads both ends.
The seeded contributor has no Country (A16), so one is picked at the
first save. The landing page is read signed out. Kept walk: `K2/k2.js`,
part `credit`. OJS and OPS; a press's "Plugins" lists none (note q).

<a id="fn-f-a1"></a>
**f-a1 — A1 evidence.** `ContributorsListPanel.vue` binds the row
subtitle to `localize(item.affiliation)` and
`SubmissionWizardPage.vue::getAuthorName()` appends `author.affiliation`
— but `author.json` carries only the `affiliations` array (no singular
`affiliation` prop), and the ui-library `localize()` of a missing value
returns the empty string. Verified schema + map + helper on this version.
Walked on `stable-3_5_0` for the issue report, 2026-11-23, OJS
`7f23f05a93`, OMP `272333e34` and OPS `5a7aec98df`: the workflow list and the wizard's
"Review" step both without the affiliation. Live-probed 2026-12-30 on this
version (A1; Rule 3; OJS, OMP, OPS; `K4/k4.js`, parts `order`, `wizard`):
the line there and empty on every row of the workflow's and the wizard's
list, with typed and with registry affiliations stored; "Review" with name
and badges alone.
Issue report: [pkp-e2e#756](https://github.com/pkp/e2e/issues/756) ([docs/issues/U41-A1-contributor-rows-no-affiliation.md](../../../../docs/issues/U41-A1-contributor-rows-no-affiliation.md)).

<a id="fn-f-a2"></a>
**f-a2 — A2 evidence.** `PKP\author\DAO::delete()` sets
`publications.primary_contact_id = null` where it referenced the deleted
author, before deleting; no repository or UI code path reassigns or
warns, and `Repo::publication()->validatePublish()` checks no contact.
Live-probed 2026-12-30 on this version (A2; Rules 5, 10; OJS, OMP, OPS;
`K1/k1.js`, part `primary`; `K4/k4.js`, part `remove`): the question names
the person, not that they are the primary contact; afterwards no row has
the badge, on the page or after a reload, with no notice; the publishing
window reads "All publication requirements have been met." (OJS, OMP) or
"All requirements have been met." (OPS) and the item is published with
none. In the wizard "Review" says nothing of it and "Submit" goes through.
A contributor added to an emptied list has "Set Primary Contact" and no
badge, on the page and after a reload.

<a id="fn-f-a3"></a>
**f-a3 — A3 evidence.** `includeInBrowse` filtering exists in exactly
two places: `PKPPublication::getAuthorString(true)` and the mapped
`authorsStringIncludeInBrowse` payload prop. Template survey on
this version: OMP `monograph_summary.tpl` passes `true` to it;
OJS `article_summary.tpl` and OPS `preprint_summary.tpl` call
it without the filter; landing pages loop the full author set;
`authorsStringIncludeInBrowse` has no `.tpl` consumer anywhere.
Walked on `stable-3_5_0` for the issue report, 2026-10-03 (OJS
`c1cee76b95`), and the search results on 2026-12-24 (fn h). Live-probed
2026-12-30 on this version (A3; Rule 8; OJS, OMP, OPS; `K4/k4.js`, part
`tick`): the unticked contributor named in a journal's current issue, home
page, category and search, and in a preprint server's archive, home page,
section, category and search; left out of a press's catalog, home page,
new releases, series, category and search; credited on every landing page,
with nobody ticked too.
Issue report: [pkp-e2e#753](https://github.com/pkp/e2e/issues/753) ([docs/issues/U41-A3-publication-lists-tick-ignored.md](../../../../docs/issues/U41-A3-publication-lists-tick-ignored.md)). The team's copy for OPS is `pkp/pkp-lib#13775` (2026-11-10).

<a id="fn-f-a5"></a>
**f-a5 — A5 evidence.** Mechanism chain: the pick POSTs to the local
registry cache; `PKPRorController::addOrEdit()` re-fetches from
`api.ror.org` server-side when the record is not yet cached and answers
404 on failure; `saveAffiliations()`, which the edit runs, nulls the
manual name whenever a ROR is set, while
`PKPSubmissionController::addContributor()` stores each entry with
`Repo::affiliation()->add()`, name and all; display resolves through the
cached record (`Affiliation::getAffiliationName()`), so no cached record
and no stored name show nothing. The name comes only from the install's
copy (`rors` / `ror_settings`), which the scheduled task fills at install
and monthly (fn k). Walked 2026-10-03 for the issue report on
`stable-3_5_0`, OJS, OMP and OPS (kept script
`shared/playwright/checks/issues/registry-pick-saves-nameless/walk.js`).
Live-probed 2026-12-30 on this version (A5; Rule 16; OJS, OMP, OPS;
`K3/k3.js`, parts `registry`, `limit`, on servers without outside access):
picked in "Edit", the "Error" dialog, the entry added, saved with its
registry address and no name, the red "The primary language English is
required", only "Remove institution", later saves going through, the bare
ROR mark on the published page in both languages. Picked in "Add
Contributor", the name kept in "Edit" and on the published page, and gone
after the next "Save" in "Edit" with nothing changed. The copy given the
record, every name back. "Remove institution" on a nameless entry: "The
affiliation will be deleted.". Removed and typed by hand: saved with its
name. The limit: twenty picks answered 404 and the 21st within the minute
429, "Too many ROR lookup requests. Please wait a moment and try again.",
of which the dialog shows nothing. That the limit holds on a server that
does reach the registry is read in `PKPRorController::addOrEdit()` (20 a
minute per user, 40 in five minutes for all), and so is the registry
itself refusing the server, which ends the same way.
Issue report: [pkp-e2e#754](https://github.com/pkp/e2e/issues/754) ([docs/issues/U41-A5-registry-pick-saves-nameless.md](../../../../docs/issues/U41-A5-registry-pick-saves-nameless.md)).

<a id="fn-f-a6"></a>
**f-a6 — A6 evidence.** The badge and "Set Primary Contact" render in
the same per-row actions area (`ContributorsListPanel.vue` `#item-actions`
slot) that read-only viewing removes wholesale (fn b). Live-probed
2026-12-30 on this version (A6; Rule 9; OJS, OMP, OPS; `K1/k1.js`, parts
`access`, `boxes`): no "Primary Contact" on any row for the Author, Guest
Editor, Copyeditor, Funding Coordinator, a Section Editor (Moderator) with
"Permissions" unticked and a manager assigned as Copyeditor, while the
manager's list of the same item has it; "Preview" does not say it either.

<a id="fn-f-a7"></a>
**f-a7 — A7 evidence.** Walked 2026-10-03 for the issue report on
`stable-3_5_0`, OJS, OMP and OPS (kept script
`shared/playwright/checks/issues/affiliation-error-list-object-object/walk.js`).
Live-probed 2026-12-30 on this version (A7; Fields "Affiliations"; OJS,
OMP, OPS; `K3/k3.js`, parts `refused`, `wizard`), in "Edit" and "Add
Contributor", with one and two languages, in the workflow and the wizard:
the accessibility tree held "Go to Affiliations: [object Object]" under
the visible "Please correct one error.", the list not drawn, and the field
showed its message; an empty Given Name read "Go to Given Name: This field
is required.". The second way to the same button, an institution named in
a language since unticked under "Metadata", is f-a28.
Issue report: [pkp-e2e#759](https://github.com/pkp/e2e/issues/759) ([docs/issues/U41-A7-affiliation-error-list-object-object.md](../../../../docs/issues/U41-A7-affiliation-error-list-object-object.md)).

<a id="fn-f-a8"></a>
**f-a8 — A8 evidence.** Live-probed 2026-12-30 on this version (A8; Fields
"Affiliations"; OJS, OMP, OPS; `K3/k3.js`, part `leave`): text typed and
left by Tab or by a click elsewhere, registry suggestions open or not,
stood as a picked entry with its cross and "Add" beside it; "Save" without
"Add", in "Edit" and in "Add Contributor", saved the contributor without
the institution and without a message, the same for a suggestion picked by
hand.

<a id="fn-f-a9"></a>
**f-a9 — A9 evidence.** The ROR mark is an `<a>` holding only the logo
image, with no text, title or ARIA name. Walked 2026-10-03 for the issue
report on `stable-3_5_0`, OJS, OMP and OPS (kept script
`shared/playwright/checks/issues/ror-logo-link-unnamed/walk.js`).
Live-probed 2026-12-30 on this version (A9; Rule 14; OJS, OMP, OPS;
`K5/k5.js`, parts `reader`, `books`): on the article, book and preprint
page the mark is in the accessibility tree as a link with an image and no
name; a book page with five contributors has none. The mark alone, for an
entry saved without a name, is f-a5's.
Issue report: [pkp-e2e#763](https://github.com/pkp/e2e/issues/763) ([docs/issues/U41-A9-ror-logo-link-unnamed.md](../../../../docs/issues/U41-A9-ror-logo-link-unnamed.md)).

<a id="fn-f-a10"></a>
**f-a10 — A10 evidence.** Walked on `stable-3_5_0` for the issue report,
2026-10-03 (OJS `c1cee76b95`, OMP `9c5e24246c`). Live-probed 2026-12-30 on
this version (A10; Fields "Affiliations"; OJS, OMP, OPS; `K3/k3.js`, parts
`typed`, `wizard`): the English box is named "Type the institution name in
English Type the institution name in French (Canada)", the French box has
no name, and a click on either label puts the cursor in the English box;
with one language the box is named rightly.
Issue report: [pkp-e2e#755](https://github.com/pkp/e2e/issues/755) ([docs/issues/U41-A10-name-boxes-labels-run-together.md](../../../../docs/issues/U41-A10-name-boxes-labels-run-together.md)).

<a id="fn-f-a11"></a>
**f-a11 — A11 evidence.** `FieldAffiliationsRorAutoSuggest.vue`'s
`hasError` blocks the query watcher and only a successful fetch clears it;
the dialog's "OK" merely closes. Live-probed 2026-12-30 on this version
(A11; Fields "Affiliations"; OJS, OMP, OPS; `K3/k3.js`, part `rorerr`),
the browser's own registry queries answered by the script: 429, 500, 503
and 410 gave the three "ROR API Error" messages, 400, 404 and no
connection the plain "Error" window. After each, the text sat picked; once
it was removed a new query sent no registry request, at once and after
five seconds, and offered the typed text alone; a reopened panel searched
again.

<a id="fn-f-a16"></a>
**f-a16 — A16 evidence.** `Repository::newAuthorFromUser()` copies the
profile's country as it is. This version has no "Add User":
`UserDetailsForm.php`, which asks for no country, is still in the tree and
nothing opens it. Live-probed 2026-12-30 on this version (A16; Fields
"Country"; OJS, OMP, OPS; `K2/k2.js`, part `country`): a new person's
"Accept" step has "Country of affiliation" required, and so has
self-registration; both kinds of author got a contributor whose unchanged
"Edit" saved. The installation's administrator, invited as Author and
asked for none, and a person imported with the Users XML Plugin (OJS, OMP;
OPS has no such plugin) from a file without a country got one whose
unchanged "Edit" was refused under Country until one was picked. A
submission's seeded submitter has no country either, so test installs meet
it on every seeded submission.

<a id="fn-f-a19"></a>
**f-a19 — A19 evidence.** pkp-lib defines the locale key `user.email`
twice, `locale/en/common.po` line 1972 "Email address" and
`locale/en/user.po` line 165 "Email", and `ContributorForm.php` labels the
field `__('user.email')`: the file read last supplies the text, and the
files are read in the order the server's disk lists them. The duplicate
dates from the .po merge of 2023-02-16 (pkp-lib `4ad3d52ba2`,
pkp/pkp-lib#8598). Live-probed 2026-12-30 on this version (A19; Fields
"Email"; OJS, OMP, OPS; `K2/k2.js`, part `label`): the same release served
twice, with the English language files listed in one order and in the
other, read "Email address" and "Go to Email address: …" where `common.po`
came last, and "Email" and "Go to Email: …" where `user.po` did. First
seen 2026-09-16 on two OMP installs at one commit, on the development
line.

<a id="fn-f-a24"></a>
**f-a24 — A24 evidence.** Live-probed 2026-10-07 (Fields "Affiliations";
Rule 4; scenario 4; OJS, OMP and OPS on the development line, two runs each, on
scratch contexts; kept script
`shared/playwright/checks/U41/I07b/i07b.js`, phase `l42`). As the
Journal Manager in the workflow, on a context with English and French
(Canada) as submission languages and on one with English alone: "Add
Contributor", a Person, a hand-entered institution added, "Edit
institution name", the English box emptied (the row then read "The
primary language English is required", "0 of 2 languages completed"),
"Save": `POST …/publications/{id}/contributors` answered 400
`{"affiliations":[{"name":{"en":["Please provide affiliation name in the
submission primary locale."]}}]}`; the panel stayed open with the
message under the field, the foot "Please correct one error." with
"Jump to next error" (and A7's button), "Save" disabled and the page
notice as quoted; the version's stored contributors went from 1 to 2,
the new one with no affiliation, while the list behind the panel still
showed one row. With the name typed back, "Save" answered 200, the panel
closed, the stored count read 3, and the list, on the same page and
after a reload, showed the new name on two rows, each with "Author",
"Set Primary Contact", "Edit" and "Delete"; "Edit" on the first showed
no institution, on the second the institution. As the Author on a
draft's wizard step "Contributors": the same refusal and the same
stored contributor; left by "Close" with no second "Save", the panel
shut at once with no question and no notice, the step's list showed one
row, and after a reload two, the second the refused contributor without
the institution. Control, the workflow's "Edit" on a saved contributor
with Given Name changed and the institution's English name emptied:
`PUT …/contributors/{id}` answered 400 with the same message and
notice, the stored count did not change, and after "Close" and a reload
the name read as before. No response of 500 or more and no page error
in any run. Mechanism (this version's code):
`PKPSubmissionController::addContributor()` calls
`Repo::author()->add($author)` and only then runs
`Repo::affiliation()->validate()` on each affiliation, answering 400 on
an error, with no transaction around the two; `editContributor()`
validates the affiliations before `Repo::author()->edit()`. Walked
on `stable-3_5_0` for the issue report, 2026-10-13, OJS `5fc74d6213`, OMP
`486cbf9eb0` and OPS `399c4ebca3`: the same two rows. Live-probed
2026-12-30 on this version (A24; Rule 4; OJS, OMP, OPS; `K3/k3.js`, parts
`refused`, `wizard`, `typed`, `french`): the same, with one and two
languages, on the page and after a reload; in the wizard the refusal and
"Close"; "Add" not there until an entry is picked; a French interface on
an English submission still asking for the English name first.
Issue report: [pkp-e2e#954](https://github.com/pkp/e2e/issues/954) ([docs/issues/U41-A24-refused-add-contributor-saved-twice.md](../../../../docs/issues/U41-A24-refused-add-contributor-saved-twice.md)).

<a id="fn-f-a27"></a>
**f-a27 — A27 evidence.** Walked on `stable-3_5_0` for the issue report,
2026-10-13, OJS `5fc74d6213`, OMP `486cbf9eb0` and OPS `399c4ebca3`: the
article, book and preprint pages printed the space before the comma.
Live-probed 2026-12-30 on this version (A27; Rule 14; OJS, OMP, OPS;
`K5/k5.js`, part `reader`): "Alpha Univ , Beta Univ , Gamma Univ", after a
ROR mark too. Mechanism: the affiliations loop in OJS
`article_details.tpl`, OPS `preprint_details.tpl` and OMP
`components/authors.tpl` prints `common.commaListSeparator` (", ") on a
template line of its own between the entries, outside any `{strip}`, so
the line break before it shows as a space.
Issue report: [pkp-e2e#957](https://github.com/pkp/e2e/issues/957) ([docs/issues/U41-A27-affiliations-space-before-comma.md](../../../../docs/issues/U41-A27-affiliations-space-before-comma.md)). The team's copy for OPS is `pkp/pkp-lib#13775` (2026-11-10).

<a id="fn-f-a28"></a>
**f-a28 — A28 evidence.** Live-probed 2026-10-08 (Fields
"Affiliations"; Settings that modify behavior), the walk of A7's issue
report (its second Steps), on `stable-3_5_0`, OJS, OMP and OPS, as
`dbarnes` on PKP's default test dataset, each on a fresh load (kept
script
`shared/playwright/checks/issues/affiliation-error-list-object-object/walk.js`,
mode `dropped`). "Edit" on a contributor holding one hand-entered
institution named in English alone (OJS submission 7, "University
College Cork"; OMP submission 1, "University of Calgary"; OPS
submission 1, "University of Bologna"), "Edit institution name",
"u41ir1 nom" typed into "Type the institution name in French (Canada)",
"Save": saved. Then, on Settings › Website › "Setup" › "Languages",
"Metadata" unticked on the "French (Canada)/français (Canada)" row of
"Submission Languages" ("Submissions" unticking with it). The
contributor's "Edit" again: the institution's row read "All translations
available" and "Edit institution name" showed the one box "Type the
institution name in English"; "Save" with nothing changed answered 400
`{"affiliations":[{"name":{"fr_CA":["This language is not accepted."]}}]}`.
The form stayed open with the page notice as quoted, the foot's "Please
correct one error." and "Jump to next error" (and A7's button), and no
message under any field; the stored names read `en` and `fr_CA` before
and after the refused save. Mechanism (code
read, the report's Cause): `FieldAffiliations.vue` draws a name box only
for the form's languages
(`v-if="supportedLocales.includes(affiliationNameLocale)"`) but sends
each row's `name` whole (`...affiliation.name`);
`affiliation/maps/Schema.php` hands it every stored name of an
institution without a ROR (`getAffiliationName(null, $locales)` returns
`getData('name', null)`); `Affiliation\Repository::validate()` allows
only
`$submission->getPublicationLanguages($context->getSupportedSubmissionMetadataLocales())`,
the journal's metadata languages and those the publications' and
authors' own fields hold, not those of affiliation names. Live-probed
2026-12-30 on this version (A28; Fields "Affiliations"; Settings; OJS,
OMP, OPS; `K3/k3.js`, part `untick`): the refusal as above, "Save"
disabled after it, in the workflow and, for the author of a draft, in the
wizard. Past it: the institution removed and added again by its name;
"Metadata" ticked again. Saved with no refusal: a submission with its
title in French, one with that contributor's given name in French, an
institution named in English alone, and a registry entry. A7's report
names this refusal as a fault of its own that its fix does not cover.
Issue report: [pkp-e2e#953](https://github.com/pkp/e2e/issues/953) ([docs/issues/U41-A28-affiliation-dropped-language-save-refused.md](../../../../docs/issues/U41-A28-affiliation-dropped-language-save-refused.md)).

<a id="fn-f-a32"></a>
**f-a32 — A32 evidence.** Live-probed on `stable-3_5_0`, 2026-10-19 (fn o
for the installs), two runs per app, each outcome read in the answer, a
GET, the stored rows and the "Edit" form: the body as read answered 400 at
once, `{"orcidVerificationRequested":["This field must be true or
false."]}` on OJS and OPS and also `"isVolumeEditor":["This field must be
true or false."]` on OMP; without those keys, 200 and nothing lost.
Mechanism: `author.json` types both as booleans without `nullable`.
Live-probed 2026-12-30 on this version (A32; Rule 4a; OJS, OMP, OPS;
`K2/k2.js`, part `api`), with an API key: the same, unchanged and with one
field changed; with an iD stored, refused for `orcid` with the message
quoted, the iD unchanged and the empty fields left out included; without
the iD and the empty fields, saved and the iD kept. Once verification had
been requested the record as read saved on OJS and OPS, and on OMP was
refused for `isVolumeEditor`; a contributor saved in an Edited Volume's
wizard, ticked or not, was not refused for that field.
Issue report: [pkp-e2e#1045](https://github.com/pkp/e2e/issues/1045) ([docs/issues/U41-A32-api-contributor-read-empty-flags-refused.md](../../../../docs/issues/U41-A32-api-contributor-read-empty-flags-refused.md)).

<a id="fn-f-omp1"></a>
**f-omp1 — OMP1 evidence.** OMP
`templates/frontend/components/authors.tpl`: `$authors|@count < 5` renders
the full blocks (ROR icon, ORCID); the else branch renders
`submission.authorWithAffiliation` entries joined by
`submission.authorListSeparator`, with no comma after a contributor who
has no affiliation (pkp/pkp-lib#14024, `pkp/omp#2658`, `b60228e57`,
2026-12-16). Walked on this version at that PR's head `a24270c8ae`, before
its merge ([pkp-e2e#758](https://github.com/pkp/e2e/issues/758), PKP's test
dataset): submission 7's "Preview" read "Dietmar Kennepohl, Athabasca
University; Terry Anderson, University of Calgary; Paul Gorsky, University
of Alberta; Gale Parchoma, Athabasca University; Stuart Palmer, University
of Alberta", and a sixth contributor added without an affiliation "Ana
u41a Person", no comma.
In French (Rule 14a): `submission.authorListSeparator`,
`submission.editorName`, `author.volumeEditor` and `author.isVolumeEditor`
have an empty `msgstr` in OMP's `locale/fr_CA/submission.po`. Live-probed
2026-12-30 on this version (OMP1; Rules 14, 14a; OMP; `K5/k5.js`, parts
`books`, `edited`): v13.

<a id="fn-f-omp2"></a>
**f-omp2 — OMP2 evidence.** OMP `CatalogBookHandler::book()` fills
`$editors` with the authors whose `getIsVolumeEditor()` is true when the
work type is an edited volume; `authors.tpl` swaps them in when there is at
least one, with `submission.editorName` ("{$editorName} (ed)") as the
label, and prints no role name. It reads no user group. Chapter pages pass
`$chapterAuthors`. Live-probed 2026-12-30 on this version (OMP2; Rules 14,
14a; OMP; `K5/k5.js`, part `edited`): v6 and v13.

<a id="fn-f-ops1"></a>
**f-ops1 — OPS1 evidence.** The panel's `canEdit` is
`permissions.canEditPublication` in both workflow configs on every app;
OPS's `registry/userGroups.xml` gives the Author `permitMetadataEdit`, so
the author's assignment has the box; the screen's gate turns off for them
while a version is posted, and posting unticks the box (fn b). Live-probed 2026-12-30 on
this version (OPS1; Actors row 2; OJS, OMP, OPS): v1.

<a id="fn-f-a37"></a>
**f-a37 — A37 evidence.** Live-probed 2026-12-30 on this version (A37;
Fields; OJS, OMP, OPS; `K2/k2.js`, part `form`, step `jump-by-key`): from
the bottom of a refused form a click or the space bar on "Jump to next
error" brought the field into view, a normal press of Enter did not, and
Enter held for about a second did; the "Go to {Field}: …" buttons the
same. The focus stayed on the button each time. Mechanism: `Form.vue`'s
`showField()` scrolls with `$scrollTo`, whose abort events include
`keyup`, so the scroll Enter starts stops when the key comes up.

<a id="fn-f-a38"></a>
**f-a38 — A38 evidence.** Live-probed 2026-12-30 on this version (A38;
Fields "Email"; OJS, OMP, OPS; `K2/k2.js`, part `form`, step `odd`):
`POST …/publications/{id}/contributors` answered 500 for an address of 94
characters. The column, `authors.email`, holds 90. Seen on PostgreSQL;
"Edit" was not tried.

<a id="fn-f-a39"></a>
**f-a39 — A39 evidence.** Live-probed 2026-12-30 on this version (A39;
Fields "Affiliations"; OJS, OMP, OPS; `K3/k3.js`, part `leave`): with
English and French under "Metadata" the first press sent no request, in
"Edit" and in "Add Contributor", and "Save" stood 45 pixels lower; the
second saved without the institution. With one metadata language, driven
in "Edit", the first press saved.

<a id="fn-f-a40"></a>
**f-a40 — A40 evidence.** Live-probed 2026-12-30 on this version (A40;
Fields "Affiliations"; Rules 1, 14; OJS, OMP, OPS; `K3/k3.js`, part
`order`; `K4/k4.js`, parts `affs`, `version`). Four institutions saved
unchanged sixteen times: the order changed 13 times in each run on OMP,
once in each on OPS, and once in one run of two on OJS. Three
institutions: changed at the 4th and 12th save in one run on OJS and at
the 12th in the other, and on OMP in one run; "Create New Version" changed
it on OMP in one run ("Alpha, Beta, Gamma" became "Gamma, Alpha, Beta").
"Edit" and the published page agreed on every read. Seen on PostgreSQL;
MySQL and MariaDB were not driven. Mechanism:
`PKP\affiliation\Collector::getQueryBuilder()` sets no order, so the rows
come as the database holds them, which a save rewrites.

<a id="fn-f-a41"></a>
**f-a41 — A41 evidence.** Live-probed 2026-12-30 on this version (A41;
Fields "Affiliations"; OJS, OMP, OPS; `K3/k3.js`, part `typed`): "Edit
institution name" opened the boxes and took "Click to edit or delete" off
the row; a mouse press on "1 of 2 languages completed" closed them and
brought it back, and a second opened them again. The status text takes no
keyboard focus and has no role of a control.

<a id="fn-f-a42"></a>
**f-a42 — A42 evidence.** Live-probed 2026-12-30 on this version (A42;
Fields "Affiliations"; OJS, OMP, OPS; `K3/k3.js`, part `typed`): the
accessibility tree holds the search box as a combo box with an empty name,
with one metadata language and with two.

<a id="fn-f-a43"></a>
**f-a43 — A43 evidence.** Live-probed 2026-12-30 on this version (A43;
Fields "Contributor's role"; Rule 11; OJS, OMP, OPS; `K5/k5.js`, part
`titles`): after two saves of the "Author" role's window the first choice
was another role in one of the two counted runs on each app: "Translator"
on OJS, "Volume editor" on OMP, the added role on OPS. Seen on PostgreSQL
alone. Mechanism: `ContributorForm` lists
`UserGroup::withRoleIds([Role::ROLE_ID_AUTHOR])` with no order and takes
the first as its value, so a row the database has moved changes both.

<a id="fn-f-a44"></a>
**f-a44 — A44 evidence.** Live-probed 2026-12-30 on this version (A44;
Rule 4; OJS, OMP, OPS; `K2/k2.js`, part `ways`, step `changed-meanwhile`):
with the manager's "Edit" open, the administrator changed the family name
and added a Homepage URL; the manager then changed the given name and
saved. The old family name was back, the address was gone, and neither
screen said so. The form's "Save" sends every field it shows (fn o).

<a id="fn-f-a45"></a>
**f-a45 — A45 evidence.** Live-probed 2026-12-30 on this version (A45;
Rules 5, 6; OJS, OMP, OPS; `K4/k4.js`, part `remove`), the contributor
deleted in a second browser: "Delete Contributor" and "Edit" answered 404;
"Set Primary Contact" was `PUT …/publications/{id}`, 500, and "Save Order"
`PUT …/contributors/saveOrder`, 500. Mechanism:
`PKPSubmissionController::saveContributorsOrder()` does not check that
each contributor still exists, and
`PKP\author\Repository::setAuthorsOrder()` stores them one at a time, so
those before the missing one are kept.

<a id="fn-f-a46"></a>
**f-a46 — A46 evidence.** Live-probed 2026-12-30 on this version (A46;
Rule 6; OJS, OMP, OPS; `K4/k4.js`, parts `order`, `wizard`): in the
workflow by another entry of the menu and back, in the wizard by
"Continue"; the moved rows stood under "Order", "Preview" and "Add
Contributor", "Preview" had the stored order, and "Order" then "Save
Order" with nothing moved stored the moved one. A reload gave the stored
order. Mechanism: the arrows write into the page's shared copy of the
publication at once, before "Save Order".

<a id="fn-f-a47"></a>
**f-a47 — A47 evidence.** Live-probed 2026-12-30 on this version (A47;
Rule 6; OJS, OMP, OPS; `K4/k4.js`, part `many`), on items imported with
the Native XML Plugin: 3 and 45 contributors without affiliations stored
in full; 70 answered 200 with the moves near the end lost; 45 with two
affiliations each the same on OMP, and on OJS and OPS
`PUT …/contributors/saveOrder` answered 500. Mechanism: "Save Order" sends
every contributor's whole record, 17 values each on OJS and OPS and 18 on
OMP, 27 and 28 with two affiliations, and PHP reads the first 1000 of a
request (`max_input_vars`). By that count the limit is near 58
contributors (OMP 55), or 37 (OMP 35) with two affiliations each, and
higher where the server sets the value higher.

<a id="fn-f-a48"></a>
**f-a48 — A48 evidence.** Live-probed 2026-12-30 on this version (A48;
Rule 17; OJS, OMP; `K1/k1.js`, part `review`): an assigned Section Editor
holding each review type in turn. Mechanism:
`AnonymizeData::submissionsToAnonymizeByAuthor()` goes by the review
assignment and does not look at an editorial one (fn l). The public report
[pkp/pkp-lib#14067](https://github.com/pkp/pkp-lib/issues/14067) describes
the same cause for the galleys.

<a id="fn-f-a49"></a>
**f-a49 — A49 evidence.** Live-probed 2026-12-30 on this version (A49;
Side effects; OJS, OMP, OPS; `K4/k4.js`, part `xml`): the second
contributor unticked, the item exported and the file imported: the box
ticked in the imported item's "Edit", and "Publication Lists" in its
"Preview" naming them. Mechanism: `PKPAuthorNativeXmlFilter` writes
`include_in_browse` only when it is true, and `pkp-native.xsd` gives a
missing one the default "true".

<a id="fn-f-ops3"></a>
**f-ops3 — OPS3 evidence.** Live-probed 2026-12-30 on this version (OPS3;
Rule 14; OPS; `K5/k5.js`, part `reader`), beside the article and book
pages, which lay both biographies out alike. Mechanism:
`preprint_details.tpl` line 254 closes `</section>` where the list item
should close (`32df4a3df65`).

<a id="fn-v1"></a>
**v1** — Live-probed 2026-12-30 on this version (Actors; Rules 2, 9; OPS1; OJS, OMP, OPS; `K1/k1.js`, parts `access`, `boxes`, `start`): "Contributors" second in the Publication area, right after "Title & Abstract", for every account that has the area. Every control, unpublished and published: the manager and administrator, the Editor and Production Editor (OJS, OMP), and the Section Editor (Moderator) at the defaults. Rows, role badges and "Preview" alone: a Section Editor with "Permissions" unticked, and at the defaults a Guest Editor (OJS), Copyeditor and Funding Coordinator (OJS, OMP) and the Author (OJS, OMP; on OPS once posted). Ticking the box gave the Guest Editor, the Copyeditor and the unpublished item's Author every control; add, edit, primary contact, order and delete each saved. Publishing unticked the Author's box and no other; after "Unpublish" ("Unpost") the list stayed read-only until it was ticked again, and a tick while a version was published or scheduled changed nothing for the Author. A manager assigned as Copyeditor was read-only until the box was ticked, one who is only the Author had the Author's list, and one asked to review had no Publication area. A Copyeditor and a Production Editor assigned as such had no Publication area at Submission. The lines above a published version's list as quoted, none on a scheduled one. An unfinished draft's list opened for the manager, Editor and administrator, in the wizard and the workflow; a Section Editor and another Author were refused both. Code: note b.

<a id="fn-v2"></a>
**v2** — Live-probed 2026-12-30 on this version (Fields; Rules 4, 9; Settings; A19; OJS, OMP, OPS; `K2/k2.js`, parts `form`, `levels`, `langs`, `forms`, `ways`): the fields in the table's order in "Add Contributor" and "Edit", workflow and wizard, "* Required" on Given Name, Email and Country alone, no choice of a contributor type. An empty save: the message under those three, "Please correct 3 errors.", "Save" disabled, no request; a Given Name typed cleared its message alone. A bad email and a bad Homepage URL refused by the server under both fields with the page notice; so were a Given Name of spaces, "www.example.org" and "example", while "https://", "http://" and "ftp://" addresses saved. 249 countries, none chosen at first. The form the same at every level that has it. With two languages the submission's name alone saved and the other's alone was refused. French ticked under "Forms" alone: no French box, and add and edit saved. "Close", a click beside the panel, a reload and the browser's Back asked nothing and saved nothing; the Escape key the same, but not from "Bio Statement". Code: note c.

<a id="fn-v3"></a>
**v3** — Live-probed 2026-12-30 on this version (Fields "Preferred Public Name"; Rules 3, 5, 6, 7, 14, 15; OJS, OMP, OPS; `K2/k2.js`, part `names`), read in English and in French: Quilla Brandt with "Dr. Ilse Moravec" in English alone read "Dr. Ilse Moravec" and "Quilla Brandt", and the other way round with it in French alone; Tomas Varga, "Thomas Vargas" in French, "Prof. Tomas Xavier" in English, read "Prof. Tomas Xavier" and "Thomas Vargas"; a name for each language read each; a French submission's Basile Fournier, "Dr Basile Roy" in French, read "Basile Fournier" and "Dr Basile Roy". The same on the row, in the Delete question, on the arrows, in "Publication Lists" and "Full", on the landing page and in the listings, and for the assigned Section Editor, the Copyeditor and the Author; "Abbreviated" read "Brandt et al." in both. Emptied, the box brought "Tomas Varga" back. A French given name with no French family name showed alone. Code: note a.

<a id="fn-v4"></a>
**v4** — Live-probed 2026-12-30 on this version (Fields "Affiliations"; Rules 4, 16; Side effects; OJS, OMP, OPS; `K3/k3.js`, parts `typed`, `kept`, `leave`, `roles`, `french`, `connected`, `lang`): the list from the first letter with the typed text alone, one registry query and suggestions from the fourth; "Add" once an entry is picked; the box taking no typing while one is; the statuses, the row's menu and the removal question as quoted; 44 entries in one form. With French unticked under "Metadata" a fresh entry had one box and "All translations available" on an English submission, and two boxes and "1 of 2 languages completed" on one titled in French too and on a French one. "Close" with something typed or added: nothing asked, sent or saved; the first Escape in the search box emptied it, the second closed the panel. Right after "Add" a registry entry showed "Northfield University" on a French submission and "Université de Montréal" on an English one; saved and reopened, "Université de Northfield" and "University of Montreal". After "Change Submission Language" to French, an institution named in English alone had that name in both boxes and the save went through. The refusals are f-a7 and f-a24, the failed searches f-a11. Code: note d.

<a id="fn-v5"></a>
**v5** — Live-probed 2026-12-30 on this version (Fields "Contributor's role"; Rule 11; Settings; OJS, OMP, OPS; `K2/k2.js`, part `role`; `K5/k5.js`, parts `roles`, `made`): radio buttons with "Author" chosen, "Author" and "Translator" on a journal, "Author", "Volume editor", "Chapter Author" and "Translator" on a press; no field on a preprint server, where the contributor saved with the "Author" badge; a second Author-level role brought the field there and its removal took it away. The same on a journal, press and server made on the "Create" form. The radios are the Author-level rows of the "Roles" tab. Code: notes c and e.

<a id="fn-v6"></a>
**v6** — Live-probed 2026-12-30 on this version (Fields "Volume Editor"; Rule 14; OMP2; OMP; `K5/k5.js`, part `edited`): the box last in the wizard's "Add Contributor" and "Edit" on an Edited Volume, in neither on a Monograph, and in no form of the workflow, for the Press Manager and on a new version either; the wizard's address after submission read "Submission complete". The Author's own entry, saved with the box never ticked, was refused with "This field must be true or false."; ticked, and unticked after that, it saved. A new Family Name saved in the workflow kept the tick, and the book page read "Vera Volumina (ed)". With no box ticked and one contributor in the role "Volume editor", the page listed everybody and no "(ed)". Code: notes c and f-omp2.

<a id="fn-v7"></a>
**v7** — Live-probed 2026-12-30 on this version (Rules 1, 6; OJS, OMP, OPS; `K4/k4.js`, parts `order`, `version`): never saved, the order is that of adding, in the list, "Preview" and the published page, over three reloads, and an unchanged "Edit" moves nobody; an addition joins last before and after a saved order. "Save Order" gave no notice, and the new order stood after a reload, in the three formats and in every listing. "Create New Version" on both kinds of item: the same people in the same order with role, Preferred Public Name, "Publication Lists" tick and "Primary Contact"; edits on either version left the other alone, the older one opened in "All Versions". The order of one contributor's affiliations is f-a40. Code: notes f and g.

<a id="fn-v8"></a>
**v8** — Live-probed 2026-12-30 on this version (Rules 3 to 7; Side effects; OJS, OMP, OPS; `K4/k4.js`, parts `order`, `remove`, `silence`, `wizard`; `K2/k2.js`, part `ways`): "Quilla Brandt (Author); Tomas Varga (Translator); Nadia Okoro (Author)" and "Quilla Brandt, Nadia Okoro (Author); Tomas Varga (Translator)"; "Show role title in contributor list" unticked took the brackets off "Full" and left the badge. Add, edit, "Save Order" and delete, on an unpublished and a published item, wrote no history line and sent no email or notification; "Set Primary Contact" wrote one "Submission metadata updated". The verification email left on "Yes", before the form's "Save". "Cancel" and Escape on the Delete question sent nothing. The last contributor deleted: "No items found." under the three buttons, and the wizard's "Review" with its warning. The publishing window named neither a missing contact nor an empty list. "Save" on a contributor deleted meanwhile: "The requested resource was not found.", the panel open, the row there until a reload. Code: notes a, c and f.

<a id="fn-v9"></a>
**v9** — Live-probed 2026-12-30 on this version (Actors row 4; Rules 11, 12, 14, 15a; OJS, OMP, OPS; `K5/k5.js`, parts `roles`, `titles`, `primary`; `K1/k1.js`, part `gates`): the "Roles" tab opened for the manager, Editor, Production Editor and administrator, and gave an assigned Section Editor, a Copyeditor and an Author the access-denied page. "Auteur-e" and "Traducteur-trice" in the French boxes of a new journal, "Show role title in contributor list" ticked on each, unticked in "Create New Role". A role named in English alone read in English on the French pages, one named in French alone in French on the English pages; a rename showed at once on the row, the form, "Preview" and the reader pages. The brackets and the article page's role came and went with the box. Code: note e.

<a id="fn-v10"></a>
**v10** — Live-probed 2026-12-30 on this version (Rule 4a; OJS, OMP, OPS; `K2/k2.js`, parts `api`, `ci`), with an API key, as the manager, the Section Editor (Moderator) and on OPS the Author: a given name alone kept everything else, both institutions included; an empty list removed them all; the email empty refused with the three messages; the Copyeditor's (Moderator's) number, a Reader's, an unknown one and 0 refused with "Missing or invalid user group!"; with competing interests required, a given name alone refused though a statement was stored. The form's "Save" with the last institution removed sent the empty list. The record as read is f-a32. Code: note o.

<a id="fn-v11"></a>
**v11** — Live-probed 2026-12-30 on this version (Rule 13; OJS, OMP, OPS; `K5/k5.js`, parts `remove`, `made`): a role a user holds and a default role were refused with the two messages quoted, "Author" held by a user with the first. A role held by contributors alone: the question quoted in Rule 13, then "{name} role removed.", and its contributors were gone from both versions of the published item, the unpublished one, the landing page, the listings and the database. The item whose only contributor held it kept an empty list, no primary contact and an "Authors" section with no name; one added afterwards did not become the primary contact. Part `remove` replays the loss. Code: note e.
Issue report: [pkp-e2e#1366](https://github.com/pkp/e2e/issues/1366) ([docs/issues/U41-removed-author-role-deletes-contributors-stable-3_5_0.md](../../../../docs/issues/U41-removed-author-role-deletes-contributors-stable-3_5_0.md)).

<a id="fn-v12"></a>
**v12** — Live-probed 2026-12-30 on this version (Rules 8, 14, 15; OJS, OMP, OPS; `K5/k5.js`, parts `reader`, `titles`; `K4/k4.js`, part `tick`), signed out: every contributor in list order, the unticked one included, with the role on the article page only; affiliations in the order of "Edit"; "Author Biographies" for two and "Author Biography" for one, "Tomas Varga, First Univ, Second Univ" and a bare name above the statements. Listings group neighbors of one role; a journal's "Archives" page lists issues with no author line, a preprint server's its preprints with theirs. The unticked contributor in listings is f-a3. Code: note h.

<a id="fn-v13"></a>
**v13** — Live-probed 2026-12-30 on this version (Rules 14, 14a; OMP1, OMP2; OMP; `K5/k5.js`, parts `books`, `edited`): four contributors in blocks with their marks; the fifth turned them into "Quilla Brandt, Alpha Univ, Beta Univ; Tomas Varga, Quayside Harbour Institute; Nadia Okoro; …" with none, and its deletion turned them back; the same on a chapter's page. Five ticked volume editors: "Quilla Brandt; Una Edits (ed), One Univ; Dov Edits; Tia Edits (ed), Three Univ, Four Univ; Kai Edits". In French (Canada): "##submission.authorListSeparator##" between names from the fifth, "##submission.editorName##" for each volume editor, with five or more only for those with an affiliation; the catalog line named the person; "##author.volumeEditor##" and "##author.isVolumeEditor##" in the wizard. Code: notes f-omp1 and f-omp2.

<a id="fn-v14"></a>
**v14** — Live-probed 2026-12-30 on this version (Rule 17; A48; OJS, OMP; `K1/k1.js`, part `review`), every answer to the reviewer's browser read on the dashboard and all steps, for an accepted and a completed review: under "Anonymous Reviewer/Anonymous Author" none named an author; under "Anonymous Reviewer/Disclosed Author" and "Open" the "View All Submission Details" window's alone, "Quilla Brandt (Author); Tomas Varga (Translator)" between title and abstract, without institutions or addresses. Code: note l.

<a id="fn-v15"></a>
**v15** — Live-probed 2026-12-30 on this version (Side effects; A49; OJS, OMP, OPS; `K4/k4.js`, part `xml`): the exported file held no Preferred Public Name; the imported item's row and landing page read "Quilla Brandt", the box in "Edit" was empty, and order, roles, affiliations and the primary contact had come over. The landing page's citation tags and, on OJS and OPS, the OAI record named the contributors in list order. Code: note h.

<a id="fn-v16"></a>
**v16** — Live-probed 2026-12-30 on this version (Rule 10; Cross-feature "User profiles and the masthead"; OJS, OMP, OPS; `K1/k1.js`, parts `start`, `profile`): the submitter's row, with "Primary Contact" and the role picked under "Submit As", in the draft just begun; an empty list for a submission begun in an editorial role. A profile affiliation in one language arrived in that language and in the submission's, as a typed entry; an author named in English only arrived in a French submission as "Quilla" on the French screens and "Quilla Brandt" on the English ones; no affiliation and no family name arrived empty. A profile changed after the draft was begun left the draft alone. An unverified iD showed with "(unauthenticated)", a verified one without. Code: note d.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Contributors list (workflow) | workflow screen → Publication → "Contributors" | AFFW-396 · AFFW-532 · VUE-033 |
| "Order" / "Save Order" button | above the contributors list | AFFW-146 |
| Cancel ordering | above the contributors list (ordering mode) | AFFW-147 |
| "Preview" button | above the contributors list | AFFW-148 |
| "Add Contributor" button | above the contributors list | AFFW-149 |
| Row move up / move down (ordering mode) | contributor rows | AFFW-150 |
| Row "Set Primary Contact" / badge | contributor rows | AFFW-151 |
| Row "Edit" | contributor rows | AFFW-152 |
| Row "Delete" (+ confirmation) | contributor rows | AFFW-153 |
| Panel API plumbing (add/edit/delete/order/primary contact) | — | AFFW-154 |
| Add/Edit Contributor side panel | side panel | AFFW-155 · VUE-093 |
| "List of Contributors" preview | modal | AFFW-156 · VUE-094 |
| Contributors step panel (wizard) | submission wizard, Contributors step | rider on the wizard shell (owned by *[Submission wizard](U21-submission-wizard.md)*) |
| Contributors API cluster | `submissions/{id}/publications/{id}/contributors` (list, get, add, edit, delete, saveOrder); what an edit keeps and loses is Rule 4a | rider on the submissions API (owned by *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)*) |
| ROR registry lookup API | `rors` (get, list, add-or-edit cache) — the two read routes have no UI caller | API-033 |
| ROR registry cache refresh | scheduled task, monthly + at install | JOB-057 |
| Author record shape | — | SET-003 |
| Affiliation record shape | — | SET-001 |
| Registry-record (ROR) shape | — | SET-022 |
| Legacy contributor grid + form | UNREACHABLE — no mount site in any app <sup>m</sup> | GRID-051 · AFFW-681 · AFFW-682 · AFFW-683 · AFFW-684 · AFFW-685 · AFFW-686 |

## Reference — code anchors

- `lib/pkp/classes/author/` — `Author.php`, `Repository.php` (validate,
  newAuthorFromUser, setAuthorsOrder, changePublicationLocale),
  `DAO.php` (primary-contact nulling, seq), `maps/Schema.php`;
  `lib/pkp/schemas/author.json`.
- `lib/pkp/classes/userGroup/` and each app's
  `registry/userGroups.xml` — the Author-level roles;
  `lib/pkp/controllers/grid/settings/roles/` — the "Roles" tab's list and
  window (*[Roles configuration](U54-roles-configuration.md)*).
- `lib/pkp/classes/affiliation/` — `Affiliation.php` (name resolution),
  `Repository.php` (validate, saveAffiliations,
  migrateUserAffiliation); `lib/pkp/schemas/affiliation.json`.
- `lib/pkp/api/v1/submissions/PKPSubmissionController.php` — the
  contributor endpoint cluster; `lib/pkp/classes/components/listPanels/
  ContributorsListPanel.php` + `lib/pkp/classes/components/forms/
  publication/ContributorForm.php`; OMP's
  `classes/components/forms/publication/ContributorForm.php` ("Volume
  Editor").
- `lib/ui-library/src/components/ListPanel/contributors/*` (panel, edit
  + preview modals), `src/managers/ContributorManager/*`,
  `src/components/Form/fields/FieldAffiliations.vue` /
  `FieldAffiliationsRorAutoSuggest.vue`.
- `lib/pkp/api/v1/rors/PKPRorController.php`, `lib/pkp/classes/ror/`,
  `lib/pkp/classes/task/UpdateRorRegistryDataset.php`,
  `lib/pkp/schemas/ror.json`.
- `lib/pkp/pages/submission/PKPSubmissionHandler.php`
  (`getContributorsStep()`, `getContributorsListPanel()`) +
  `lib/pkp/templates/submission/wizard.tpl` / `review-contributors.tpl`.
- Reader templates: `templates/frontend/objects/article_details.tpl` +
  `article_summary.tpl` (OJS), `templates/frontend/components/authors.tpl` +
  `objects/monograph_full.tpl` / `monograph_summary.tpl` (OMP),
  `objects/preprint_details.tpl` / `preprint_summary.tpl` (OPS).
- Legacy (unreachable, footnote m):
  `lib/pkp/controllers/grid/users/author/AuthorGridHandler.php` +
  `form/PKPAuthorForm.php` + `templates/controllers/grid/users/author/*`.
