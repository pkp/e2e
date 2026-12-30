---
name: contributors-and-affiliations
status: draft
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
version's Contributors page shows the same warning banner as the other
publication pages, and it stays editable for the editorial roles the gate
admits. When the viewer may not edit, the list is read-only. The rows and
the "Preview" button remain. Every other control is absent entirely:
"Order", "Add Contributor" and all row actions (Rule 9). During
submission, the wizard's Contributors step is the submitting author's own
draft, and it is always editable there. <sup>a</sup> <sup>b</sup>
<sup>v1</sup>

| Action | Who may — and when |
|--------|--------------------|
| **See the Contributors list (workflow)** | • any role whose workflow view includes the Publication area: Journal Manager, Editor, Site Administrator, and assigned Section Editors, Guest Editors, Assistants and the submission's Author. The "Contributors" entry is always present, and no setting removes it. Which roles reach the workflow screen at all is the workflow screen's own rule ([→ stage access](U24-workflow-screen-and-stage-access.md#stage-access)); whether the Publication area shows is [→ the Publication tabs](U24-workflow-screen-and-stage-access.md#publication-tabs). <sup>a</sup> |
| **Add / edit / delete / reorder contributors, set the primary contact** | • Journal Manager, Editor, Production Editor and Site Administrator: always<br>• a Section Editor, Guest Editor or Assistant: while their assignment to the submission has the "Permissions" box ([Stage participants](U35-stage-participants.md#boxes)), on a published version too. At the install defaults a Section Editor's has it; a Guest Editor's and an Assistant's have not<br>• the submitting author on a preprint server: until the preprint is posted, since an Author's assignment there has the box by default [OPS1](#ops1)<br>• the submitting author on a journal or press: not at the defaults; the list is read-only for them<br>• everyone else sees the read-only list (Rule 9). The gate itself: [→ edit gate](U40-publication-metadata.md#edit-gate). <sup>b</sup> <sup>v1</sup> |
| **Edit contributors while submitting (wizard)** | • the submitting author. The wizard's Contributors step is always present and always editable. The step's place in the flow and its submit gates belong to the *[Submission wizard](U21-submission-wizard.md)*. <sup>i</sup> |
| **Manage the journal's contributor roles** | • whoever may open Settings › Users & Roles › "Roles": Journal Manager, Editor, Production Editor and Site Administrator (Rule 12). The screen and its access belong to *[Roles configuration](U54-roles-configuration.md)*.<br>• an assigned Section Editor who opens that screen gets the access-denied page. <sup>e</sup> <sup>v9</sup> |
| **See contributors on reader pages** | • any reader, on a published item's landing page and in the listing pages' author lines (Rules 14–15). <sup>h</sup> |
| **Require competing-interest statements** | • Journal Manager, Editor, and a Site Administrator working in the journal, on the workflow settings' Metadata screen (Settings that modify behavior). <sup>j</sup> |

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
with nothing filled flags three fields, Given Name, Email and Country. The
foot also holds a list of the errors that a screen reader reads and the
screen does not show, naming each as "Go to {Field}: {message}" ("Go to
Given Name: This field is required."). After a refused save, Save stays
disabled until no flagged field carries its error; editing a flagged field
clears that field's message alone. The server can also refuse a save the
form itself let through. The same foot then counts the server's reasons,
its screen-reader list names them the same way, and the page shows "The
form was not saved because {n} error(s) were encountered. Please correct
these errors and try again." <sup>c</sup> <sup>v2</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Given Name** | Yes | Text, multilingual. <sup>v2</sup> |
| **Family Name** | No | Text, multilingual. |
| **Preferred Public Name** | No | Text, multilingual. Guidance: "Please provide the full name as the author should be identified on the published work. Example: Dr. Alan P. Mwandenga". Once saved, it replaces the given and family names on the contributor's row (Rule 3), in the Delete confirmation (Rule 5), in the names assistive technology reads for the ordering arrows (Rule 6), in Preview's "Publication Lists" and "Full" formats (Rule 7) and in the reader pages' credits and author lines (Rules 14–15): a contributor saved as Given Name "Quilla", Family Name "Brandt" and Preferred Public Name "Dr. Ilse Moravec" is listed as "Dr. Ilse Moravec", and the Delete confirmation asks "Are you sure you want to remove Dr. Ilse Moravec as a contributor? …". Preview's "Abbreviated" does not use it ("Brandt et al.", Rule 7). Each language's name counts for that language alone: a page, the workflow's included, shows the Preferred Public Name saved in the language the page is read in, and never one saved in another language, not even the submission's. Without one in that language, the page shows the given and family names saved in it, or the submission language's when it has no given name either. So for Quilla Brandt, whose given and family names and "Dr. Ilse Moravec" are saved in English alone, the English pages read "Dr. Ilse Moravec" and the French ones "Quilla Brandt"; with "Dr. Ilse Moravec" saved in French alone, it is the other way round. On the Contributors page read in a language that has a Preferred Public Name, the given and family names then show only in the "Edit" window. Emptying a language's box and saving brings the given and family names back in that language. <sup>a</sup> <sup>h</sup> <sup>v3</sup> |
| **Email** | Yes | Text; must be an email address. The label reads "Email" on some installs and "Email address" on others ⚠ [A19](#a19). <sup>c</sup> <sup>v2</sup> |
| **Country** | Yes | Drop-down of countries. The submitting author's auto-created contributor can arrive with no country. Every later edit of that contributor is then refused until one is chosen ⚠ [A16](#a16). <sup>c</sup> <sup>v2</sup> |
| **Homepage URL** | No | Must be a web address. |
| **ORCID iD** | No | Present only while the journal has ORCID enabled. The field's states, its "Request verification" flow and iD removal are owned by *[ORCID integration](U04-orcid-integration.md)*. |
| **Competing Interests** | Yes, when shown | Rich text, multilingual. Present only when the journal requires competing-interest statements (Settings that modify behavior). Guidance: "Please disclose any competing interests this author may have with the research subject." Saving it empty is stopped as a missing required field (the refusal described above this table). <sup>j</sup> |
| **Bio Statement (e.g., department and rank)** | No | Rich text, multilingual. |
| **Affiliations** | No | The contributor's institution list, any number of entries. Guidance: 'Enter the full name of the institution below, avoiding any acronyms. Select the name from the dropdown and click "Add" to include the affiliation in your profile (e.g. "Simon Fraser University")'. Typing under "Type the institution name in {language}" queries the public ROR registry as you type, from four characters on, straight from your own browser. Each suggestion shows the institution's name, country, the ROR mark and a link to its registry record. You can also pick your typed text itself, offered first as a bare label, to record a hand-typed institution. "Add" appears only once a suggestion is picked. There is no Add button before that, and text typed but never picked is silently dropped when the form is saved ⚠ [A8](#a8). "Add" puts the institution at the end of the list. The list keeps the order of adding and has no control to change it; the reader's page prints the entries in that order too. While a picked entry sits under "Selected", the search box is disabled: add or remove the entry before typing a new query. A registry-backed entry's identity is fixed. Its row links to the registry record, its name comes from the registry, and its only action is "Remove institution". A typed entry carries one name box, "Type the institution name in {language}", per language ticked under "Metadata" on the journal's "Languages" tab. A screen reader announces those boxes wrongly ⚠ [A10](#a10). It also shows a completeness status: "{count} of {total} languages completed" while incomplete, "All translations available" once every language is filled. The total counts those same languages, whatever languages the submission itself holds: a fresh entry reads "1 of 2 languages completed" on a journal with two, and "All translations available" on a journal with English alone. A typed entry offers both "Edit institution name" and "Remove institution"; the two actions sit behind the row's expander button, named "Click to edit or delete". A save without the submission language's name is refused with "Please provide affiliation name in the submission primary locale." under the field and "Please correct one error." at the form's foot. The foot's error list, which only a screen reader reads, names that refusal "Go to Affiliations: [object Object]" ⚠ [A7](#a7). A refused "Edit" saves nothing. A refused "Add Contributor" has already added the contributor, without the institution, so the corrected save adds the same contributor a second time ⚠ [A24](#a24). A program's edit that leaves the list out keeps every entry (Rule 4a). A typed entry's name saved in a language that is later unticked under "Metadata" (Settings that modify behavior) loses its box. On a submission with no other text in that language, "Save" in that contributor's "Edit" is then refused, even with nothing changed, and no field shows a reason ⚠ [A28](#a28). Removing asks "Are you sure?" with "The affiliation {name} will be deleted." (Yes/No). When a registry search fails, an "ROR API Error" dialog explains why, in one of three messages: "Too many requests have been sent to the ROR API. Please wait a moment before continuing to search.", "The ROR API service is currently unavailable. Please refresh the page or try again later." or "The ROR API service in this installation is deprecated. Please contact your system administrator." Each is dismissed with "OK". The text just searched is then left picked under "Selected" as a typed entry, and the search box stays disabled until that entry's "Remove {text}" is pressed. Registry suggestions do not come back after the dialog. They stay off until the Edit panel is closed and reopened, whatever the dialog's own advice says ⚠ [A11](#a11). Hand-typed entry keeps working throughout. <sup>d</sup> <sup>v4</sup> |
| **Contributor's role** | Yes, when shown | One radio button per Author-level role of the journal (Rule 11), so a contributor holds exactly one role. The first role is already chosen on "Add Contributor", so the field is never empty. When the journal has a single Author-level role, as a new preprint server does, the field is absent and every contributor gets that role. <sup>c</sup> <sup>v5</sup> |
| **Publication Lists** | No | One checkbox, ticked by default: "Include this contributor when identifying authors in lists of publications." (Rule 8, and its limits in practice, ⚠ [A3](#a3)). |
| **Volume Editor** {OMP} | No | One checkbox, last in the form: "Identify this contributor as the editor of this volume." It is there only on an Edited Volume, and only in the submission wizard; the workflow's form does not offer it, and a save there keeps what the wizard stored. The Author's own entry, whose box has never been ticked, cannot be saved in the wizard until it is ([Submission wizard](U21-submission-wizard.md#edited-volume-contributor)). What the tick does on the book's page is Rule 14. <sup>c</sup> <sup>v6</sup> |

## Rules & state

1. **One list per publication version.** Each version carries its own
   copy of the contributors list. Creating a new version copies every
   contributor onto the new version, including order, role, affiliations
   and the primary-contact choice. The copy can then be edited
   independently. Creating versions belongs to
   *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*. <sup>g</sup>
   <sup>v7</sup>
2. **Where it lives.** The workflow screen's Publication area is titled
   "Preprint" on a preprint server. It carries a **"Contributors"** entry,
   second in the list right after "Title & Abstract". The entry is there
   for every role, and no setting removes it. It opens the contributors
   list: the heading "Contributors", with **"Order"**, **"Preview"** and
   **"Add Contributor"** above the rows. <sup>a</sup>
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
   formats (Rule 7). "Close" at the panel's top, or the Escape key, shuts
   the panel at once, with no question and no notice, and saves nothing:
   after a reload the list shows the contributors as they were before
   the panel opened. The one exception: when "Add Contributor" is refused
   for an institution entered by hand with no name in the submission's
   language, the new contributor is already saved ([A24](#a24)).
   <sup>c</sup> <sup>v4</sup>

   "Save" on a contributor whom someone else has removed since the panel
   opened saves nothing: the notice "The requested resource was not
   found." shows, and the panel stays open with what was typed. After
   "Close" the list still shows that contributor until the page is
   reloaded. <sup>c</sup> <sup>v8</sup>

4a. **Saving through the programming interface.** A program can also
   read and edit a contributor through the install's programming
   interface, with the API key (*[User profile](U03-user-profile.md)*)
   of an account that may edit the list (Actors); the requests are in
   the footnote. The form's "Save" sends the same edit,
   always with every field it shows and every affiliation, so no screen
   sends the edits below. <sup>o</sup> <sup>v10</sup>
   - **Fields left out.** An edit changes what it sends and keeps what
     it leaves out: one sending only a new given name keeps the family
     name, email, country, role and every affiliation. Affiliations sent
     as an empty list are all removed; resent as read, each is kept.
     Where the journal requires competing-interest statements, an edit
     that leaves the statement out is refused with "A competing interest
     statement is required.", and nothing changes.
   - **An email sent empty.** The edit is refused with "This field is
     required." for the email, and nothing changes.
   - **A role that is not Author-level.** An edit naming another of the
     journal's roles, such as "Copyeditor", or a role that does not exist
     is refused with "Missing or invalid user group!", and nothing
     changes.
   - **The record sent back as read.** A contributor read and sent back
     unchanged is not saved, and nothing changes ⚠ [A32](#a32). Sent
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
   any warning or replacement ⚠ [A2](#a2). <sup>f</sup>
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
   published item's page.
   <sup>f</sup> <sup>v7</sup>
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
   the reader-facing listings only a press's catalog and search results
   honor it. A journal's and a preprint server's listings show the
   unticked contributor anyway ([A3](#a3)). "Abbreviated" ignores the tick
   either way. It is built from the first contributor of the full list,
   even one unticked from publication lists, so the two formats can
   disagree about who leads the author line. <sup>a</sup> <sup>h</sup>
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
    the author submitted in. It is created on submission; see
    *[Submission wizard](U21-submission-wizard.md)*. Readers never see the
    choice: no reader page marks any author as a contact. A publication
    can be left with no primary contact ([A2](#a2)). <sup>b</sup>
    <sup>g</sup>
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
13. **Removing a role that contributors hold.** The "Roles" tab refuses
    to remove a role the journal started with ("The role {name} is a
    default one and can't be removed.") and one that a user holds. It
    does not look at contributors: an Author-level role the journal added
    itself, held by contributors but by no user, is removed with "{name}
    role removed.", and those contributors go with it, from every version
    and from published items' pages, with no warning. <sup>e</sup>
    <sup>v11</sup>
14. **What readers see on the landing page.** A published item's landing
    page is the article page on a journal, the catalog's book page on a
    press, and the preprint's page on a server. It credits every
    contributor in list order: name (Fields "Preferred Public Name" says
    which), affiliation names and ORCID iD. A journal's article page also
    prints the contributor's role (in the reader's language, Rule 15a)
    while the role's "Show role title in contributor list" is ticked
    (Rule 11); a book page and a preprint page print no role. A
    contributor's several affiliations are joined by commas, each printed
    with a space before it ("First Univ , Second Univ") ⚠ [A27](#a27). A
    registry-backed affiliation's ROR mark links to its registry record,
    but assistive technology cannot name that link ⚠ [A9](#a9). The ORCID
    iD shows a verified or unauthenticated icon; see
    *[ORCID integration](U04-orcid-integration.md)*. Contributors with a
    Bio Statement get an **"Author Biographies"** section ("Author
    Biography" for one). Above each statement it shows "{name}, {affiliations}", or the name with no
    comma for a contributor without an affiliation. On a press, a book
    with five or more contributors compacts the credits to a single
    flowed line joined by semicolons, each entry "{name}, {affiliations}"
    or the name alone for a contributor without one, with no ROR marks or
    ORCID icons [OMP1](#omp1). An Edited Volume's book page credits, in
    place of the contributor list, the contributors whose "Volume Editor"
    box is ticked (Fields), each name suffixed "(ed)"; holding the role
    "Volume editor" does not count. With no box ticked, the page credits
    every contributor as a monograph's does [OMP2](#omp2).
    <sup>h</sup> <sup>v12</sup> <sup>v13</sup>

14a. **A press's book page in French (Canada).** {OMP} OMP's French
    (Canada) translation lacks two of the texts Rule 14 describes, so
    each shows as a raw code
    ([Languages & locales](U57-languages-and-locales.md), its Rule 21a).
    An Edited Volume's book page reads "##submission.editorName##" where
    the volume editor's name and "(ed)" belong, so it does not say who
    edited the volume; the catalog's line for the volume still names
    that person. A book with five or more contributors has
    "##submission.authorListSeparator##" between the names in place of
    the semicolon. The wizard's "Volume Editor" field and its box read as
    raw codes the same way. <sup>f-omp1</sup> <sup>f-omp2</sup>
    <sup>v13</sup>

15. **What readers see in listings.** Issue tables of contents, search
    results, the archive and other listing pages show each item's author
    line in the "Full" format of Rule 7: names with their roles in
    parentheses, neighbors who share a role grouped. Whether a listing
    omits unticked contributors is Rule 8's exception ([A3](#a3)).
    Whether a section hides author lines entirely is the section
    configuration's rule, not this feature's. <sup>h</sup> <sup>v12</sup>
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
    anyway. The affiliation then saves,
    and publishes, with no name until the copy gains the institution; a
    server without outside internet access never gets it ⚠ [A5](#a5).
    In a submission language the registry has no name for, the entry
    shows the registry's own display name. That holds for a language
    with no two-letter code too (Central Kurdish, Kabyle, Dari), so a
    contributor holding a registry-backed affiliation saves from "Edit"
    unchanged whatever languages the journal takes.
    <sup>d</sup> <sup>k</sup> <sup>[p](#fn-p)</sup>
17. **Reviewers and anonymity.** Where the review type keeps the authors'
    identity from the reviewer ("Anonymous Reviewer/Anonymous Author"),
    the contributor list is withheld from the data sent to the
    reviewer's browser. That safeguard is visible only by
    inspecting that data. What a reviewer's screens show of authorship
    belongs to the review features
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
  the record, as read from the code, carries its names in all registry languages (Rule 16).
- Contributor data travels outward with the publication's metadata: DOI
  registration, metadata exports and the search-engine tags of the
  item's page draw on the list. What each carries belongs to its own
  feature (*[Identifiers](U44-identifiers.md)*,
  *[Import & export](U63-import-export.md)*,
  *[Search-engine metadata & analytics](U20-search-engine-metadata-and-analytics.md)*).
  The Native XML Plugin's file does not carry the Preferred Public Name,
  so an item exported and imported again names its contributors by their
  given and family names. <sup>h</sup> <sup>v15</sup>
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
  A hand-entered institution already named in that language then shows
  name boxes for the remaining languages only, and on a submission with
  no other text in that language its contributor can no longer be saved
  from "Edit" (Fields "Affiliations"; [A28](#a28)). <sup>f-a28</sup>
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
  institution name, never as a registry record, and a submission started
  in a language the profile has no affiliation for receives the profile's
  default-language text under that language. A name missing in the
  submission's language is filled the same way, but for the given name
  alone: an author whose account is named in English only arrives in a
  French submission's list as the given name without the family name. The
  profile's ORCID iD is copied too, and an unverified one shows
  "(unauthenticated)" in the contributor's "Edit". <sup>d</sup>
  <sup>v16</sup>

## Canonical scenarios

Scenarios 1–3, 6, 7, 9, 10 and 12 run on the seeded journal with ready
accounts and scratch submissions; scenarios 4, 5, 8, 11 and 13, and
scenario 9's Guest Editor and Copyeditor, run on a scratch journal with
throwaway accounts, because each needs the journal set up differently
(a second submission language, added contributor roles, the
competing-interests requirement, a review type, French as a form
language, a Guest Editor account). Each
scenario's footnote holds its accounts, seeding, requests and the mail
catcher's address.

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
   - **An empty save**: press "Add Contributor": the panel opens with
     "Contributor Type" set to "Person"; press Save with nothing filled:
     "This field is required." appears in red under Given Name, Email,
     Country and Contributor Roles, the foot reads "Please correct 4
     errors." with "Jump to next error", and Save stays disabled while
     any of them is still empty; a screen reader also reads at the foot
     a list the screen does not show, naming each of the four errors as
     "Go to {Field}: This field is required.", Given Name's as "Go to
     Given Name: This field is required."; type "Alan" as Given Name
     and only its message goes, with Save still disabled (Fields).
   - **A bad Email and Homepage URL**: type "not-an-address" as Email
     and "not a web address" as Homepage URL, pick "Canada" as Country,
     tick "Author" and press Save: the save is refused and the panel
     stays open, with an error under Email and under Homepage URL
     (Fields).
   - **The person**: replace Email with "alan@example.test", clear
     Homepage URL and press Save: the panel closes and the new row shows
     "Alan" with an "Author" badge (Rule 4).
   - **The type switch**: press "Add Contributor", type "Casey" as Given
     Name, then choose "Organization or group": the name fields swap to
     "Organization Name"; type "Probe Org" there, "org@example.test" as
     Email, pick "Canada", tick "Author" and press Save: the row shows
     "Probe Org" with an "Author" badge; open its "Edit" and choose
     "Person": Given Name is empty, the other type's entry discarded on
     save as the guidance warns; choose "Organization or group" again
     and press Save (Fields; Rule 4).
   - **An organization without Email**: press "Add Contributor"
     and choose "Organization or group": Email shows without
     "* Required"; type "Mailless Org" as Organization Name, leave Email
     empty, pick "Canada", tick "Author" and press Save: the panel closes
     and the row shows "Mailless Org" with an "Author" badge (Fields
     "Email").
   - **Edit**: open the person's "Edit", type "Mwandenga" as Family Name
     and press Save: the row updates to "Alan Mwandenga" (Rule 4).
   - **"Close" and the Escape key**: open the person's "Edit" again,
     type "Closed" as Family Name and press "Close" at the panel's top:
     the panel shuts at once, with no question and no notice; open
     "Edit" again, type "Escaped" as Family Name and press the Escape
     key: the panel shuts the same way; reload the page: the row still
     reads "Alan Mwandenga" (Rule 4).
   - **The CRediT table**: open the person's "Edit": "CRediT roles and
     the degrees of contribution" reads "No Items"; press "Add Another
     Role": a row arrives on "Conceptualization" with "Degree" empty;
     press "Add Another Role" again: a second row arrives on
     "Conceptualization" too, and each row's "Select a new role
     (required)" list shows "Conceptualization" grayed out (open each
     list by its own drop-down: a click on the second row's label lands
     in the first row, [A25](#a25)); press "Remove Role" on the second
     row and press Save; reopen "Edit": the table holds the one row,
     "Conceptualization", with "Degree" still empty (Fields).
   - **Two rows on one role**: open the person's "Edit" again and press
     "Add Another Role": a second row arrives on "Conceptualization"
     beside the first; press Save without changing either row: the
     panel closes with no message; reopen "Edit": the table holds
     "Conceptualization" once (Fields).
   - **An Anonymous contributor**: press "Add Contributor" and choose
     "Anonymous": there are no name fields, ROR ID, Homepage URL, Bio
     Statement or Affiliations, only Email, Country, Contributor Roles,
     CRediT roles and Publication Lists; only Contributor Roles shows
     "* Required", Email and Country without it. Leave both empty, tick
     "Author" and press Save: the row is titled "Anonymous" with an
     "Author" badge, and "Preview"'s "Full" row ends "; Anonymous (Author)" (Fields
     "Contributor Type"; Rules 3, 7).
   - **Delete**: press "Delete" on "Probe Org": the dialog "Delete
     Contributor" asks "Are you sure you want to remove Probe Org as a
     contributor? This action can not be undone."; "Cancel" keeps the
     row; press "Delete" again and confirm with "Delete Contributor":
     the row is removed; delete the "Anonymous" row the same way, its
     dialog asking to remove "Anonymous" (Rules 3, 5).
   - **The Section Editor removes an organization being edited**: as the
     Journal Manager, open the "Edit" of "Mailless Org", type "Renamed
     Org" as Organization Name and leave the panel open; in the second
     browser, as the Section Editor, open the same submission's
     "Contributors", press "Delete" on "Mailless Org" and confirm with
     "Delete Contributor": the row is removed there (Rule 5).
   - **"Save" on the removed organization**: back in the Journal
     Manager's browser, press Save in the open panel: the notice "The
     requested resource was not found." shows, and the panel stays open
     with "Renamed Org" as Organization Name; press "Close": the list
     still shows "Mailless Org"; reload the page: the row is gone
     (Rule 4).
   - **Nothing else happens**: no email arrived in the mail catcher from
     these saves, and the submission's Activity Log & Notes → History
     has no new entry (Side effects).
   - **Control**: press "Set Primary Contact" on the "Alan Mwandenga"
     row: History now shows one new entry, "Submission metadata
     updated" (Side effects). <sup>s1</sup>

2. **Reorder and preview the display formats**

   Given: Journal Manager, on the seeded journal, with a submitted
   scratch submission and one added Person contributor, the two with
   distinct family names.

   - **Preview**: with no "Save Order" pressed yet on the submission,
     the list shows the submitting author first and the added
     contributor second; press "Preview": "List of Contributors"
     shows "Abbreviated" as the first contributor's family name plus
     "et al.", and "Full" as both names, each followed by "(Author)" and
     separated by a semicolon (Rules 6, 7).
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
     "Preview": "Full" and "Publication Lists" each open with "Dr. Ilse
     Moravec (Author)", while "Abbreviated" still reads the added
     contributor's family name plus "et al."; close it and press "Order": for assistive
     technology the row's arrows are named "Increase position of Dr.
     Ilse Moravec" and "Decrease position of Dr. Ilse Moravec"; press
     "Cancel"; press "Delete" on the row: the dialog asks "Are you sure
     you want to remove Dr. Ilse Moravec as a contributor? This action
     can not be undone."; press "Cancel": the row stays; open its
     "Edit": Given Name and Family Name still hold the contributor's
     names; empty Preferred Public Name and press Save: the row reads
     the given and family names again (Fields "Preferred Public Name";
     Rules 3, 5, 6, 7).
   - **A new version**: open the first contributor's "Edit", under
     "Affiliations" type "Probe Institute", pick the typed text and press
     "Add", then Save; press "Create New Version" in the Publication
     area's side menu, offered whatever the version's state
     (*[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*),
     and press "Confirm" in its dialog unchanged: the new version's
     "Contributors" lists the same rows in the saved order, each with its
     "Author" badge, the "Primary Contact" badge on the submitting
     author's row, and "Probe Institute" under "Affiliations" in the
     first contributor's "Edit" (the row never shows it, [A1](#a1))
     (Rule 1; Fields).
   - **Control**: before "Save Order", the list showed the submitting
     author first and the added contributor second on every reload, and
     "Abbreviated" named their family name (Rule 6). <sup>s2</sup>

3. **Move the primary contact**

   Given: Journal Manager, on the seeded journal, with a submission with
   two contributors.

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
     (Rules 5, 10).
   - **The publish dialog**: on a journal, press "Schedule For
     Publication", the button in the Publication area's header beside
     "Status: Unscheduled", and continue past "Review Publishing Details"
     (its "Confirm" button) to the final window; on a press the same
     button reads "Publish" and opens the "Schedule For Publication"
     window at once, with no "Review Publishing Details" step. The window
     reads "All publication requirements have been met." (on a press
     followed by "Are you sure you want to make this catalog entry
     public?"); the missing contact is never mentioned (⚠ [A2](#a2));
     back out with "Close": the window's only other button is "Publish",
     no Cancel. Nothing is published. On a journal the header's status
     then reads "Unpublished" and the Activity Log holds a second
     "Submission metadata updated" entry: the earlier "Confirm" recorded
     the version choice, a save on the publication itself, so both are
     expected, not a failure. On a preprint server the button reads
     "Post" and opens "Post the preprint", which reads "All requirements
     have been met." with no mention of the missing contact either; back
     out with "Close" and nothing is posted. That window's own mechanics,
     like the journal's and the press's, belong to
     *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*.
   - **The last contributor**: press "Delete" on the remaining row and
     confirm with "Delete Contributor": the emptied list shows "No items
     found." beneath the unchanged "Order", "Preview" and "Add
     Contributor" buttons, and "Preview"'s three formats show nothing
     (Rule 5).
   - **Control**: the deletes wrote nothing: after the first delete the
     Activity Log still held the move's one "Submission metadata updated"
     entry, and the last delete added none: the count stays at the
     publish step's two entries on a journal and at the move's one on a
     press (Side effects). <sup>s3</sup>

4. **Record affiliations, typed and registry-backed**

   Given: Journal Manager, on a scratch journal with a second submission
   language (ticked under "Submissions", and so under "Metadata", on its
   "Languages" tab), editing a contributor of a scratch submission; a
   registry search for "Simon Fraser University" finds that one
   institution, in Canada, and the scenario's footnote says how to make
   a registry search fail in three ways: too many requests, the service
   unavailable, the service deprecated.

   - **A typed institution**: under "Affiliations", type "Probe
     Institute" (four or more characters), pick the typed text from the
     suggestions and press "Add": the institution joins the list, with
     "Edit institution name" and "Remove institution" behind its
     row-expander button ("Click to edit or delete") (Fields).
   - **The per-language names**: "Edit institution name" opens one name
     box per language, "Type the institution name in {language}", with a
     "{count} of {total} languages completed" status; on this fresh
     entry it reads "1 of 2 languages completed", the total counting the
     journal's two languages ticked under "Metadata" (Fields).
   - **An empty primary-language name**: clear the submission language's
     box and press Save: the save is refused with "Please provide
     affiliation name in the submission primary locale." under the
     field and "Please correct one error." at the foot, whose error list
     a screen reader reads as "Go to Affiliations: [object Object]"
     ([A7](#a7)); type "Probe Institute" back into the box (Fields).
     Refused in "Add Contributor", Save would still add the contributor
     ([A24](#a24)).
   - **A registry-backed institution**: type "Simon Fraser University":
     its suggestion shows the name, "Canada", the ROR mark and a link to
     its registry record; pick it and press "Add": the entry joins the
     list, its row linking to the registry record, and its "Click to edit
     or delete" button offers only "Remove institution" (Fields). Where
     the journal's server cannot fetch the record (Rule 16), "Add" also
     raises an "Error" dialog; close it with "OK" (⚠ [A5](#a5)).
   - **Both saved**: Save the contributor and reopen "Edit": both
     institutions are there, the registry-backed one by its link to the
     registry record (Rule 4; Fields). Where the server could not fetch
     the record, that row shows no name (⚠ [A5](#a5)).
   - **A refused "Edit" saves nothing**: in the reopened "Edit", open
     "Edit institution name" on "Probe Institute", clear the submission
     language's box and press Save: the save is refused with
     "Please provide affiliation name in the submission primary locale."
     under the field; press "Close" and reload the page: the
     contributor's "Edit" lists "Probe Institute" as before, its
     submission-language box reading "Probe Institute" (Fields; Rule 4).
   - **Removing one**: press "Remove institution" on "Probe Institute":
     "Are you sure?" asks "The affiliation Probe Institute will be
     deleted."; "Yes" removes it (Fields).
   - **A failed registry search**: in the same "Edit", with the registry
     failing for too many requests, paste "Busy Institute" into the
     search box under "Affiliations": an "ROR API Error" dialog reads
     "Too many requests have been sent to the ROR API. Please wait a
     moment before continuing to search."; press "OK": "Busy Institute"
     is left picked under "Selected" and the search box is disabled;
     press "Remove Busy Institute": the search box takes text again.
     Registry suggestions stay off until the panel is closed and
     reopened (⚠ [A11](#a11)), so press "Close" and reopen the
     contributor's "Edit" before each of the other two failures: with
     the service unavailable, "Down Institute" brings "The ROR API
     service is currently unavailable. Please refresh the page or try
     again later."; with the service deprecated, "Gone Institute" brings
     "The ROR API service in this installation is deprecated. Please
     contact your system administrator."; each is dismissed with "OK",
     leaves its text under "Selected" with the search box disabled, and
     is removed with its own "Remove {text}" (Fields). Press "Close".
   - **Control**: the second language's name box stayed empty throughout
     and no save was refused for it: only the submission language's copy
     is ever required (Fields). <sup>s4</sup>

5. **Manage the journal's contributor roles**

   Given: Journal Manager, on a scratch journal with a scratch submission
   whose contributor holds the "Author" role and to which a Section
   Editor is assigned.

   - **The Contributor Roles screen**: Settings → Workflow → Submission →
     "Contributor Roles": the table lists "Author" (AUTHOR) and
     "Translator" (TRANSLATOR); on a press it also lists "Chapter Author"
     and "Volume editor" (Rule 11).
   - **The assigned Section Editor**: copy the screen's address from the
     browser's address bar, sign in as the Section Editor and open that
     address: the access-denied page shows, not the table (Actors row
     4); sign in as the Journal Manager again.
   - **Add Role**: press "Add Role", pick identifier EDITOR, type
     "Handling editor" as the Role Name in every language ("Fill name in
     all of the languages.") and Save: "Contributor role saved" appears
     and the row appears (Rule 12; Fields).
   - **"Edit Role"**: open "Edit" behind the new row's "…" menu: the Role
     Identifier drop-down offers only EDITOR, the role's own identifier
     (Rule 12; Fields).
   - **The role in use**: on the submission, edit the contributor and
     tick "Handling editor": its badge joins the row; back on the
     settings screen, "Delete Role" on the new role now refuses after the
     type-to-confirm, with a modal "Error" dialog: "One or more
     contributors are using this role. Change the role to another before
     delete."; "OK" returns to the list with the role still there
     (Rule 13).
   - **The deletion**: untick the role on the contributor, then delete
     the role again: type "EDITOR" into the confirm box; the confirm
     button, labeled with the warning question "Are you sure you wish to
     delete this item? This action cannot be undone." ([A12](#a12)),
     enables only on an exact match; the dialog "Role Deleted" confirms
     (Rule 13).
   - **The last AUTHOR role**: try "Delete Role" on "Author": while the
     submission's contributor still holds the "Author" role, the same
     in-use "Error" dialog refuses again; with both refusals applicable,
     the in-use one is shown (Rule 13); move the contributor off the
     role: tick "Translator", untick "Author", Save; on a press also
     delete "Chapter Author" the same way, leaving "Author" the last
     AUTHOR-identifier role: "Chapter Author" shares the identifier
     AUTHOR, so its dialog also asks for "AUTHOR", and the role deleted
     is the one whose row's "…" menu was opened; try once more: the
     "Error" dialog now reads "Last AUTHOR role cannot be deleted."
     (Rule 13).
   - **Control**: the new role, once no contributor held it, went through
     the same dialog to "Role Deleted": the refusals are the held role's
     and the last AUTHOR role's alone (Rule 13). <sup>s5</sup>

6. **Readers see the contributors**

   Given: Reader, on the seeded journal, with a published item with two
   contributors, the first with a typed affiliation, a Bio Statement,
   two roles and the CRediT role "Conceptualization" at the degree
   "Lead"; on a press, also a second published book with five
   contributors, one with an affiliation.

   - **The landing page**: open the landing page: the authors block
     credits both in list order: names, the affiliation name, each
     contributor's role names, and the first contributor's CRediT role
     with its degree (Rule 14; Fields).
   - **"Author Biography"**: an "Author Biography" section shows
     "{name}, {affiliation}" above the statement, headed in the singular
     because only one contributor has a Bio Statement (Rule 14).
   - **A listing**: a listing page naming the item (an issue's table of
     contents, a press's catalog list, the preprint server's archive)
     shows the author line as names with roles in parentheses (Rule 15).
   - **No contact mark**: neither the landing page nor the listing marks
     either contributor as the primary contact (Rule 10).
   - **A book with five contributors**: on a press, open the second
     book's page: with five or more contributors the credits compact to
     a single flowed line joined by semicolons, the affiliated
     contributor as "{name}, {affiliation}" and the others by name
     alone, with no ROR marks, ORCID icons or role names
     ([OMP1](#omp1)) (Rule 14).
   - **Control**: in the workflow, the item's "Contributors" list shows
     the "Primary Contact" badge on the submitting author's row, the
     choice readers never see (Rules 3, 10). <sup>s6</sup>

7. **Keep a contributor out of publication lists**

   Given: Journal Manager, then Reader, on the seeded journal, with
   scenario 6's published item and its two contributors.

   - **"Save" with nothing changed**: open the first contributor's
     "Edit" and press Save without changing anything: after a reload
     the list still shows that contributor first, and the landing page
     still credits it first (Rule 6).
   - **The untick**: edit the second of the two contributors, untick
     "Include this contributor when identifying authors in lists of
     publications." and Save: "Preview" now omits them from the
     "Publication Lists" row, while "Full" keeps them (Rule 8; Fields).
   - **The reader pages**: on the published item, the landing page still
     credits both; a press's catalog list drops the unticked
     contributor, while a journal's and a preprint server's listings
     still show them (⚠ [A3](#a3)) (Rules 8, 14, 15).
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
   scratch submission carrying a second contributor, and a second, not
   yet submitted draft of the same Author; then a Guest Editor and a
   Copyeditor, both assigned to a published scratch submission on a
   scratch journal at the install defaults.

   - **The Author's list**: open your own submission's Publication area,
     then "Contributors": the rows show names and role badges, and the
     "Preview" button is there; "Order", "Add Contributor", "Set Primary
     Contact", "Edit" and "Delete" are absent, and no row carries the
     "Primary Contact" badge, so the primary contact cannot be told
     apart (⚠ [A6](#a6)) (Rule 9; Actors row 2).
   - **Preview**: press "Preview": "List of Contributors" opens with its
     "Abbreviated", "Publication Lists" and "Full" rows (Rule 7).
   - **The wizard's Contributors step**: open the draft in the submission
     wizard and go to its Contributors step: the same list, with
     "Order", "Preview" and "Add Contributor" above the rows and "Edit"
     and "Delete" on the row, editable as always there (Actors row 3;
     Cross-feature interactions).
   - **A preprint server**: on a preprint server the submitting author's
     list on their own not-yet-posted preprint carries the full controls
     instead: "Order", "Preview" and "Add Contributor" above the rows,
     and "Primary Contact" or "Set Primary Contact", "Edit" and "Delete"
     on each row ([OPS1](#ops1)) (Actors row 2).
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
   - **Control**: the Journal Manager's "Contributors" on the Author's
     submission shows "Order", "Preview" and "Add Contributor" above the
     rows, and each row's "Primary Contact" or "Set Primary Contact",
     "Edit" and "Delete" (Rules 2, 3). <sup>s9</sup>

App-specific:

10. **An Edited Volume credits its volume editors** {OMP}

    Given: Reader, on the seeded press, with a published Edited Volume
    with two contributors, the second holding the "Volume editor" role
    alone.

    - **The book page**: open the catalog's book page: it credits the
      volume editor in place of the contributor list, the name suffixed
      "(ed)", with the role name "Volume editor"; the first contributor
      is not credited there (Rule 14; [OMP2](#omp2)).
    - **The catalog list**: the catalog list's line for the volume keeps
      the full contributor list: both names, each with its roles in
      parentheses (Rule 15; [OMP2](#omp2)).
    - **Control**: scenario 6's two-contributor monograph's book page
      credits every contributor in list order (Rule 14). <sup>s10</sup>

11. **The reviewer's browser never receives the contributor list** {OJS OMP}

    Given: Reviewer, on a scratch journal at the install defaults, whose
    review type keeps the authors' identity from the reviewer ("Anonymous
    Reviewer/Anonymous Author"), with a submission in review and the
    Reviewer's accepted request on it; a second scratch journal whose
    default review type is "Open", seeded the same way.

    - **The anonymous assignment**: open the request from the reviewer
      dashboard and read the data the page fetched (the browser's own
      network view): the contributor list is withheld, so the data
      carries no contributor; the reviewer's screens are not read here:
      what they show of authorship belongs to the review features
      (Rule 17).
    - **Control**: on the open assignment the same data carries the full
      contributor list (Rule 17). A preprint server installs no review
      stage, so the scenario has no end there. <sup>s11</sup>

Common to every application:

12. **A contributor edited by a program**

    Given: Journal Manager, on the seeded journal, with a scratch
    submission whose second contributor, "Robin Okafor", has the email
    "robin@example.test", the country "Canada" and the typed
    institution "Probe Institute".

    - **An edit that resends the affiliations**: a program using the
      Journal Manager's API key (*[User profile](U03-user-profile.md)*)
      sends, as the footnote shows, an edit of "Robin Okafor" that names
      the contributor type `PERSON` and carries "Dana" as the given name
      and the affiliations as it read them; reload the "Contributors"
      page: the row reads "Dana Okafor", and its "Edit" still shows
      "robin@example.test", "Canada" and "Probe Institute" under
      "Affiliations" (Rule 4a).
    - **An edit of the given name alone**: the program sends an edit
      that names the type `PERSON` and carries only "Kim" as the given
      name: after a reload the row reads "Kim Okafor", and its "Edit"
      still shows "robin@example.test", "Canada" and "Probe Institute"
      (Rule 4a "Fields left out").
    - **The type left out**: the program sends an edit that names no
      type and carries only "Lee" as the given name: its answer is a
      success; after a reload the row reads "Lee Okafor", and its
      "Edit" still has "Person" chosen under "Contributor Type" and
      shows "robin@example.test", "Canada" and "Probe Institute" (Rule 4a
      "The contributor type left out").
    - **The email sent empty**: the program sends an edit that
      names the type `PERSON` and carries an empty email: its answer
      refuses it with "This field is required." for the email; after a
      reload the row still reads "Lee Okafor" and its "Edit" still shows
      "robin@example.test" and "Canada" (Rule 4a "An email sent empty").
    - **The type sent empty**: the program sends an edit with the
      contributor type empty and "kim@example.test" as the email: its
      answer refuses it with "This field is required." for the
      contributor type; after a reload the row still reads "Lee Okafor"
      and its "Edit" still shows "robin@example.test" (Rule 4a).
    - **Control**: the same edit naming the type `PERSON` goes through:
      after a reload the contributor's "Edit" shows "kim@example.test",
      and the row still reads "Lee Okafor" (Rule 4a). <sup>s12</sup>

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
      and open the item's landing page: the contributor is credited with
      the role name "Author"; the item's listing (an issue's table of
      contents, a press's catalog, a preprint server's archive) reads the
      contributor's name followed by "(Author)"; in English the two pages
      read the same (Rule 15a; [A21](#a21)).
    - **"Add Contributor" with French under "Forms" alone**: as the
      Journal Manager, open the second submission's workflow, then the
      Publication area, then "Contributors", and press "Add
      Contributor": with "Person" chosen, type "Claire" as Given Name and
      "claire@example.test" as Email, pick "Canada" as Country, tick
      "Author" and press Save: the panel closes and the row shows
      "Claire" with an "Author" badge; press "Add Contributor" again,
      choose "Organization or group", type "Forms Org" as Organization
      Name and "org@example.test" as Email, pick "Canada", tick "Author"
      and press Save: the panel closes and the row shows "Forms Org"
      with an "Author" badge; press "Add Contributor" once more and
      choose "Anonymous", leave Email and Country empty, tick "Author"
      and press Save: the panel closes and the row is titled "Anonymous" with an "Author" badge;
      reload the page: the list reads the submitting author first, then
      "Claire", "Forms Org" and "Anonymous", each of the three with its
      "Author" badge (Settings "A 'Forms' language not ticked under
      'Metadata'"; Fields "Contributor Type"; Rules 3, 4, 6).
    - **"Edit Role"**: as the Journal Manager, on Settings → Workflow →
      Submission → "Contributor Roles", open "Edit" behind the "Author"
      row's "…" menu: the "Role Name" box shows "Author", with "1/2
      languages completed" under it; press "French" at the top of the
      window: the box "Role Name in French" shows, empty, with "1/2
      languages completed" under it (Fields "Role Name"; [A21](#a21)).
    - **"Close"**: type "Auteur-e" in "Role Name in French" and press
      "Close" at the top of the window: it shuts at once, with no
      question; reload the page, open the "Author" row's "Edit" again
      and press "French": "Role Name in French" is empty, nothing saved.
      Reopened before the reload, the window would still hold the typed
      name ([A22](#a22)) (Rule 12).
    - **The French name saved**: type "Auteur-e" in "Role Name in
      French" and press Save: "Contributor role saved" appears (Rule 12).
    - **A Preferred Public Name saved in English alone**: as the Journal
      Manager, open the published submission's workflow, then the
      Publication area, then "Contributors", and open the contributor's
      "Edit": type "Dr. Ilse Moravec" as Preferred Public Name, pick
      "Canada" as Country if that box is empty (⚠ [A16](#a16)) and press
      Save: the row reads "Dr. Ilse Moravec" in place of the given and
      family names; open the same page in French (its address with
      "fr_CA" in place of "en" after the journal's path): the row reads
      the given and family names (Fields "Preferred Public Name";
      Rule 3).
    - **The French pages after**: browsing in French, reload the landing
      page: the contributor is credited by the given and family names,
      with the role name "Auteur-e", and the listing reads the given and
      family names followed by "(Auteur-e)" (Fields "Preferred Public
      Name"; Rules 14, 15, 15a).
    - **Control**: in English, reload the two pages: the landing page
      credits "Dr. Ilse Moravec", with the role name still "Author", and
      the listing reads "Dr. Ilse Moravec (Author)" (Fields "Preferred
      Public Name"; Rules 14, 15, 15a). <sup>s13</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Nothing new to test**:
  - a fresh hand-entered institution's status on a journal with English
    alone under "Metadata", "All translations available" (Fields
    "Affiliations"): a wording variant of the status scenario 4 reads,
    "1 of 2 languages completed"
  - the Editor and a Site Administrator working in the journal, on the
    "Contributor Roles" screen and the competing-interests checkbox
    (Actors rows 4 and 6): the same offer as the Journal Manager's,
    which scenarios 5 and 8 drive
  - the search box disabled while a picked entry sits under "Selected"
    (Fields): the pick-then-"Add" flow scenario 4 runs
  - a contributor added after a saved order still joining at the end
    (Rule 6): scenario 2's read of a new contributor joining last
  - "Abbreviated" built from a given name, an Organization Name or
    "Anonymous" (Rule 7): the family-name form scenario 2 reads
  - "Author Biographies" in the plural with two statements (Rule 14):
    the singular heading scenario 6 reads
  - the Contributors entry, the affiliations field and the registry
    lookup with no setting to remove them (Settings): every scenario's
    given
  - a CRediT role's degree on a French landing page in French (Rule 14):
    a wording variant of the degree scenario 6 reads in English; the
    degree words exist only in English, so there is no French text to
    read
  - a press's book page in French (Canada), its volume editor and its
    line of five or more names (Rule 14a): the layouts scenarios 10 and
    6 read in English; the translation lacks both texts, so there is no
    French text to read
  - a program's edit that names no type on an organization or an
    anonymous contributor (Rule 4a "The contributor type left out"):
    the same keeping of the contributor's type that scenario 12's "The
    type left out" reads for a person
- **Register carries it**:
  - A4 (a typed ROR ID surviving the type switch; Fields)
  - A7 (the screen-reader error list's "Go to Affiliations: [object
    Object]"; Fields; scenario 4 marks it)
  - A8 (institution text typed but never picked dropped on save;
    Fields)
  - A9 (the landing page's ROR link without an accessible name;
    Rule 14)
  - A10 (the typed affiliation's name boxes announced wrongly; Fields)
  - A11 (registry suggestions staying off after the "ROR API Error"
    dialog; Fields)
  - A13 (a Role Name saved with another language's box empty; Fields)
  - A14 (a one-role journal, every preprint server upgraded from 3.5
    among them: no roles choice and every save failing; Fields; Rule 11;
    Settings)
  - A16 (the auto-created contributor without a Country, every edit
    refused until one is chosen; Fields)
  - A19 (the email field labeled "Email" or "Email address" by the
    install; Fields)
  - A21 (a new journal's contributor roles arriving named in the
    primary language only; Rule 11)
  - A22 (a role name closed without saving shown on the row and in the
    reopened "Edit Role", and stored by the role's next "Save"; Rule 12)
  - A24 (a refused "Add Contributor" still adding the contributor, and
    the corrected save adding a second one; Fields; scenario 4 names it)
  - A25 (a later CRediT row's labels tied to the first row's drop-downs;
    Fields)
  - A26 (a contributor's affiliations printed in another order than
    "Edit" lists them, so no test reads their order; Rule 14; Fields)
  - A27 (several affiliations printed with a space before each comma;
    Rule 14)
  - A28 (a contributor's "Edit" refused, with no reason shown, once a
    language an institution is named in is unticked under "Metadata";
    Fields; Settings)
  - A29 (a contributor saved through the programming interface with an
    unknown degree failing and keeping part of the change; Fields)
  - A32 (a contributor sent back by a program as it was read refused,
    on `main` with a server error; Rule 4a)
  - A33 (a program's edit on `main` naming a contributor type the
    install does not have failing and deleting the affiliations; Rule 4a)
  - A34 (after a refused save, another contributor type keeping "This
    field is required." under Email and Country, Save disabled until
    each is typed into; Fields)
  - A36 (on MySQL and MariaDB, "Save" in "Add Contributor" during a Native XML
    import longer than about 50 seconds failing and leaving the
    contributor without a role; Rule 4)
- **No seed**:
  - a journal or press upgraded from 3.5 offering its roles' French
    names ("Auteur-e", "Traducteur-trice", on a press also "Auteur du
    chapitre" and "Rédacteur/Rédactrice en chef du volume") (Rule 11):
    the harness builds no context upgraded from 3.5
  - the install storing a picked institution's registry record, and the
    monthly self-update (Rule 16; Side effects)
  - a registry-backed affiliation's ROR mark linking to its record on
    the landing page (Rule 14), which A9's guard needs: the test
    installs' server cannot reach the registry and their copy lacks
    scenario 4's institution, so no named registry-backed affiliation
    can be built there; an install whose copy holds it, as PKP's
    default test dataset's does, builds one
  - a contributor with a registry-backed affiliation, on a journal that
    takes a language with no two-letter code (Central Kurdish), saved
    from "Edit" unchanged, the save going through and the entry still
    the registry's after a reload (Rule 16): it needs a named
    registry-backed affiliation, which the test installs cannot build
    (the item above)
- **Owned by another feature**:
  - the ORCID iD field while ORCID is enabled (Fields; Settings; *ORCID
    integration*)
  - the ORCID iD icon on the landing page (Rule 14; *ORCID integration*)
  - the ORCID verification email (Side effects; *ORCID integration*)
  - a section hiding author lines (Rule 15; *Sections*)
  - contributor data travelling outward: DOI registration, exports and
    the item page's search-engine tags, an Anonymous contributor's
    "Anonymous" among them (Side effects; Rule 3; *Identifiers*,
    *Import & export*, *Search-engine metadata & analytics*)
  - changing the submission language copying names and typed
    affiliation names (Side effects; *Publication metadata*, its
    scenario 6)
  - the wizard shell and the auto-created submitting author's record
    (Cross-feature interactions; *Submission wizard*)
  - the edit gate and the published-version banners (Cross-feature
    interactions; *Publication metadata*, its scenarios 3, 4 and 12)
  - the Funder field's reuse of the registry lookup (Cross-feature
    interactions; *Funding*)
  - a new submission copying the submitting author's profile affiliation
    into their contributor record as a typed institution name
    (Cross-feature interactions; *Submission wizard*)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-30), unreviewed
unless an entry notes otherwise; the team settles them on spec review.
The summary is sorted 🐞 → ❓ → ✅ and the entries below are the source;
badges, Impact and Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|------------------------------|------|--------|--------|
| [A1](#a1) | Contributor rows never show affiliations, though the list reserves a line for them | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A3](#a3) | Journal and preprint server listings still name contributors unticked from "Publication Lists" | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A5](#a5) | A registry pick the server cannot cache raises an error dialog, then saves and publishes with no name until the install's registry copy gains it | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A24](#a24) | A refused "Add Contributor" still saves the contributor, so correcting it lists the person twice | 🐞 | medium | issues (claude), 2026-10-13 — re-verified |
| [A28](#a28) | Once a journal stops taking a language for metadata, a contributor whose institution is named in it cannot be saved, and the form shows no reason | 🐞 | medium | issues (claude), 2026-10-13 — re-verified |
| [A7](#a7) | A refused affiliation reads "Go to Affiliations: [object Object]" to screen-reader users of the contributor form | 🐞 | low | issues (claude), 2026-10-08 — re-verified |
| [A9](#a9) | On an article, book or preprint page, screen readers announce the ROR logo beside an affiliation as an unnamed link | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A10](#a10) | The typed affiliation's per-language name boxes are announced wrongly by a screen reader | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A27](#a27) | A contributor's affiliations on an article, book or preprint page read "First Univ , Second Univ" | 🐞 | low | issues (claude), 2026-10-13 — re-verified |
| [A32](#a32) | A program that sends back a contributor exactly as it read it is refused over an empty field it never set | 🐞 | low | issues (claude), 2026-10-21 — re-verified |
| [A2](#a2) | Deleting the primary contact silently leaves the publication with none | ❓ | user-visible | — |
| [A16](#a16) | The auto-created contributor can arrive without a Country — every later edit is then refused until one is supplied | ❓ | user-visible | — |
| [A6](#a6) | The read-only list hides the "Primary Contact" badge, so viewers without edit rights cannot see who it is | ❓ | minor | — |
| [A8](#a8) | Institution text typed but never picked is silently dropped on save | ❓ | minor | — |
| [A11](#a11) | After a registry-error dialog the institution search stays dead until the Edit panel is reopened | ❓ | minor | — |
| [A19](#a19) | The contributor form's email field is labeled "Email" on one install and "Email address" on another, and the error summary's "Go to …:" link follows the label | ❓ | minor | — |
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
Basis: code reading + probe, 2026-11-23. <sup>f-a1</sup>

<a id="a2"></a>
**A2 — Deleting the primary contact leaves none** · ❓ · user-visible.
Deleting the contributor who is the primary contact removes the badge
from the list entirely. No other contributor inherits it, and no warning
or prompt appears. The publication simply has no primary contact until
someone notices and sets one. The publish flow does not catch it either:
the confirmation window ("All publication requirements have been met.",
on a preprint server "All requirements have been met.") passes with no
mention of the missing contact.
Question: should deletion be blocked, warn, or hand the badge to another
contributor? Lean: at least a warning. The deletion is offered without
any hint that the contact point is being lost.
Basis: code reading + probe. <sup>f-a2</sup> <sup>v8</sup>

<a id="a3"></a>
**A3 — Journal and preprint server listings still name contributors unticked from "Publication Lists"** · 🐞 · medium.
An editor who unticks "Include this contributor when identifying authors
in lists of publications." on a contributor expects that contributor to
be left out of the author line wherever the item is listed. The
contributor list's "Preview" shows the contributor left out of its
"Publication Lists" row. On a journal and a preprint server, though, the
issue's table of contents, the preprint archive and the search results
still name the contributor. Only a press's catalog and search results
leave them out.

The box saves, the Preview agrees with it, and only the public lists
ignore it. The item's own page credits every contributor whatever the
box says, as intended.
Basis: code reading + probe, 2026-10-03. <sup>f-a3</sup>

<a id="a5"></a>
**A5 — A registry pick the server cannot cache errors, then saves — and publishes — nameless** · 🐞 · medium.
When the journal's server cannot reach the registry, the user's own
browser search still works. The picked suggestion still becomes the
selected entry, with its registry link and ROR mark. Pressing "Add" then
raises a generic "Error" dialog: "An unexpected error has occurred.
Please reload the page and try again." Yet the entry is added anyway,
and "Save" stores it with its ROR ID and no name. Reopening the form
shows the entry flagged in red "The primary language English is
required". That message misleads twice: the missing name never blocks
any later save, and a registry-backed row offers no name box, only
"Remove institution". On the published page the reader sees a bare,
unlabeled ROR-logo link where the institution name should be. The name
is missing, not destroyed: it is read from the install's own copy of
the registry, and shows on every screen once that copy gains the
institution. On a server without outside internet access the copy stays
empty, so every pick ends this way for good; on a connected server only
an institution missing from the copy is hit, while the registry cannot
be reached or answers "too many requests". The way round is to remove
the entry and add the name as typed text, with no ROR link.
Basis: probe, 2026-12-01 (issue report refresh walk). <sup>f-a5</sup>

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
Basis: probe. <sup>f-a6</sup>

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
Basis: probe, 2026-10-08. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — Institution text typed but never picked is dropped without a word** · ❓ · minor.
Typing an institution into the Affiliations search box and saving the
form without picking a suggestion saves the contributor with no
affiliation. The typed text vanishes with no message. A user who missed
that "Add" only appears after a pick can believe they recorded an
affiliation they did not.
Question: should the save warn about text left in the search box, or
keep it? Lean: warn. The pick-then-Add flow is easy to miss.
Basis: probe. <sup>f-a8</sup>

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
Basis: probe, 2026-10-03. <sup>f-a9</sup>

<a id="a10"></a>
**A10 — The typed affiliation's name boxes are announced wrongly** · 🐞 · low.
In the Affiliations field's editor for an institution entered by hand,
a screen reader reads the primary language's box out with both
languages' labels run together, and the second language's box has no
label at all. A click on the second label puts the cursor in the first
box, for a sighted mouse user too. The names save correctly. It shows
wherever a contributor is edited, in the workflow and the submission
wizard, once two or more metadata languages give the entry a box each.
Basis: probe, 2026-10-03. <sup>f-a10</sup>

<a id="a11"></a>
**A11 — A registry error kills the institution search for the rest of the panel** · ❓ · minor.
After any "ROR API Error" dialog, dismissing it does not bring the search
back. New queries fire no registry lookup and offer only the typed text
itself, until the Edit panel is closed and reopened. The rate-limited
dialog's own advice, "Please wait a moment before continuing to search.",
cannot work in place. Only the unavailable dialog's page-refresh advice
does. The text just searched is left pre-picked as a typed entry, so
hand-typed entry keeps working.
Question: should dismissing the dialog, or a short wait, re-enable the
registry search, as the dialogs' wording implies? Lean: yes. Two of the
three messages advise retrying, and no retry is possible without
reopening the panel.
Basis: probe. <sup>f-a11</sup>

<a id="a16"></a>
**A16 — The auto-created contributor can lack a Country, then every edit demands one** · ❓ · user-visible.
The submitting author's auto-created contributor copies the country from
their user profile. An account created by an administrator ("Add User")
never asks for a country, so the contributor can arrive without one.
Country is required on the contributor form, so any later edit of that
contributor, such as changing the role or adding an affiliation, is refused
until the editor supplies a Country the author never entered.
Question: should the form accept an edit that leaves an already-missing
Country empty, or should the administrator's account form require a
country as self-registration does? Lean: real friction, leaning bug. The
form's assumption is broken only by the administrator-created account
path.
Basis: probe + code reading. <sup>f-a16</sup>

<a id="a19"></a>
**A19 — The email field's label differs between installs** · ❓ · minor.
The contributor form's email field is labeled "Email" on one install and
"Email address" on another, with no setting behind the difference. The
refused form's error summary follows suit: "Go to Email: This is not a
valid email address." on the one, "Go to Email address: This is not a
valid email address." on the other. "Email" was seen on one press
install only; every other install read, a journal, a press and a
preprint server among them, shows "Email address". The form is shared,
so a journal and a preprint server are expected to split the same way.
This spec names the field "Email", the reading both labels contain.
Question: which label should the form carry, "Email" or "Email address"?
Lean: a wording call either way; the defect is that the install, not the
product, decides.
Since: 2023-02-16 (3 years 10 months) · Basis: test run + code reading. <sup>f-a19</sup> <sup>v2</sup>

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
"Add" stays disabled until it does. The name in that language must then
be cleared under "Edit institution name", for example to keep only a
translation.
Basis: probe, 2026-10-13. <sup>f-a24</sup>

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
Basis: probe, 2026-10-13. <sup>f-a27</sup>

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
institution holds that name.

It happens only on a submission with no other text in the unticked
language. When the submission's title or a contributor's name is written
in that language, the form keeps offering it and the save goes through.
Basis: probe + code reading, 2026-10-13. <sup>f-a28</sup>

<a id="a32"></a>
**A32 — A program that sends back a contributor exactly as it read it is refused over an empty field it never set** · 🐞 · low.
A program that reads a contributor through the install's programming
interface and sends the record back, unchanged or with one field changed,
expects it saved. The edit is refused with "This field must be true or
false.": the read gives the field that says whether ORCID verification was
requested as empty for every contributor whose ORCID iD was never
requested, and the edit does not take an empty value there. On a press the
volume-editor field is empty and refused the same way.

The refusal names the field, and nothing is changed. Sent without the
empty fields, the record saves and nothing is lost.
Basis: probe, 2026-10-21. <sup>f-a32</sup>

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
editor's entry carries the "(ed)" suffix only when it has an
affiliation, "{name} (ed), {affiliations}", and is the bare name
otherwise (code read).
Basis: code reading + probe. <sup>f-omp1</sup> <sup>v13</sup>

<a id="omp2"></a>
**OMP2 — An Edited Volume credits volume editors** · ✅ · user-visible.
On a press, an Edited Volume's book page shows the volume's editors where
a monograph shows its contributor list: the contributors whose "Volume
Editor" box is ticked in the submission wizard (Fields), whatever their
contributor role. Each name is suffixed "(ed)" (in French (Canada), a raw
code replaces the name, Rule 14a). With no box ticked, the page lists every
contributor. The catalog's listing line keeps the full contributor list,
and chapter pages carry their own author lines. The swap is the catalog's
presentation choice.
Basis: code reading + probe. <sup>f-omp2</sup> <sup>v6</sup>

### OPS

<a id="ops1"></a>
**OPS1 — The submitting author edits their own preprint's contributors** · ✅ · user-visible.
On a preprint server the author's workflow Contributors list is fully
editable on their not-yet-posted preprint. On a journal or press the
author's workflow list is read-only. This matches the preprint model, in
which authors prepare their own preprint for posting. Once the preprint is
posted, the author's list is read-only too.
Basis: probe + code reading. <sup>f-ops1</sup> <sup>v1</sup>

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
**A17 — The affiliation completeness total may follow the publication's languages** · ✅ · retired. Not reproduced.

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
Paths without an app are the same file in the three. The notes v1 to v16
open with a question still to drive on this version. Unless a note names
this version, the older probes it dates were driven on the apps'
development line; they stay as the history of the claim.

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
way. The panel's header, nav position, buttons and formats' titles were
live-confirmed 2026-08-28 on all three apps, on the development line.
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
Which language's name shows, live-probed 2026-12-22 (Fields "Preferred
Public Name"; Rules 3, 5, 6, 7, 14, 15): OJS `dee1cf2291` (lib/pkp
`5e06408cbf`), OMP `23029face` and OPS `17927c3c95` (lib/pkp
`9c2fa5dd11`), the development line, two runs each on scratch contexts with English
and French (`fr_CA`) as interface, form and submission languages; kept
script `shared/playwright/checks/U41/I1222/i1222.js`. On an English
item, read in English and in French: Quilla Brandt (names in English,
"Dr. Ilse Moravec" in English) "Dr. Ilse Moravec" and "Quilla Brandt";
Tomas Varga (French names "Thomas Vargas", "Prof. Tomas Xavier" in
English) "Prof. Tomas Xavier" and "Thomas Vargas"; Nadia Okoro (names in
English, "Mme Nadine Okoro-Lys" in French) "Nadia Okoro" and "Mme Nadine
Okoro-Lys"; Lior Halden (both saved) "Dr. Lior Hale" and "Docteur Lior
Halde". On a French item, Basile Fournier (names in French, "Dr Basile
Roy" in French) "Basile Fournier" and "Dr Basile Roy". The Contributors
rows, "Publication Lists" and "Full" read so for the manager, the
assigned Section Editor, the assigned Copyeditor (OJS, OMP) and the
submitter, and so did the manager's Delete confirmation and arrows;
"Abbreviated" read "Brandt et al." in both languages. Tomas's English
box emptied and saved, the row and the English landing page read "Tomas
Varga". Mechanism: `Identity::getFullName()` reads
`getPreferredPublicName()` for the current locale alone, then the given
name of that locale, then both names of `getDefaultLocale()` (the
submission's locale) when that given name is empty.

<a id="fn-b"></a>
**b — the edit gate, read-only rendering, API roles.** `canEditPublication`
comes from the same permission as the sibling publication features
([→ edit gate](U40-publication-metadata.md#edit-gate)):
`Repo::submission()->canEditPublication()` is true for a manager or
administrator who may reach unassigned submissions; with any version
published or scheduled it is false for a user whose only assignments to
the submission are in an Author role; otherwise it is true when one of
the user's assignments has `canChangeMetadata`, the "Permissions" box. The
box starts from the role's `permitMetadataEdit` (`registry/userGroups.xml`):
on in OJS and OMP for the manager, the editor, the production editor and
the section editor, in OPS for the manager, the moderator and the Author;
off for the Guest Editor, every assistant role and the OJS and OMP Author.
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
Older reads, on the development line: 2026-08-28, an OJS and an OMP
author's workflow list read-only as described, an Assistant's controls
appearing with the metadata-edit grant, "Preview" in every read-only view,
and a published version's list editable under the banner "Warning: This
version has been published. Editing it may impact the published content.";
2026-11-20 (kept script `shared/playwright/checks/U41/SW20/sw20.js`, part
`access`), the Journal Manager, the Editor, the assigned Section Editor
and the Site Administrator with every control on a submitted and on a
published item, and the submitter (OJS, OMP), an assigned Guest Editor
(OJS) and an assigned Copyeditor on the published item (OJS, OMP) with the
rows, their role badges and "Preview" alone, with no "Primary Contact"
badge.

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
by the server (400) goes to the same foot with the page notice. The shared
form's behavior, live-probed on the development line: the empty save, the
message cleared by typing while Save stays disabled, the re-enable
(2026-08-28, 2026-09-16); a bad Email and Homepage URL answered 400 with
"This is not a valid email address." and "This is not a valid URL."
under both fields, "Please correct 2 errors." and the notice (2026-11-20,
2026-11-24); the foot's "Go to {Field}: {message}" buttons in the
accessibility tree, none drawn on screen (2026-11-20, kept script
`shared/playwright/checks/U41/SW20/sw20.js`, part `form`); "Close" and the
Escape key shutting the panel with no dialog and no notice (2026-10-07).
A contributor removed elsewhere (Rule 4), seen on `stable-3_5_0` on
2026-12-24 in *ORCID integration*'s build (kept script
`lines/stable-3_5_0/shared/playwright/checks/U04-stable-3_5_0/K3/k3.js`):
"Save" answered "The requested resource was not found." and the form
stayed; a form closed with unsaved changes asked nothing. The list after
"Close" and after a reload was read on the development line, 2026-12-28.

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
guard with no observed screen path (live-probed 2026-08-28: every
empty-name path from the form — primary box cleared, all boxes
cleared — returns the primary-locale message instead, since the Add
button never exists without a pick and both pick types carry a name).
No count limit exists anywhere (schema, validation, UI). UI `FieldAffiliations.vue` +
`FieldAffiliationsRorAutoSuggest.vue`: browser queries
`https://api.ror.org/v2/organizations` directly (fires from 4 typed
characters, 400 ms debounce); suggestion rows show `ror_display` name,
country, ROR icon and a registry link ("Open link in a new tab.");
`allowCustom: true` offers the typed text as the manual path (primary
locale name only, then per-locale boxes:
`user.affiliations.typeTranslationNameInLanguageLabel`,
`translationsSomeAvailable` "{$count} of {$total} languages completed";
the complete state has its own string, "All translations available" —
live-probed 2026-08-28, as was the Add button appearing only after a
pick).
Row actions: `user.affiliations.translationEditActionLabel` ("Edit
institution name" — absent on ROR-backed rows) /
`translationDeleteActionLabel` ("Remove institution") — both behind the
typed row's expander button, accessible name "Click to edit or delete"
(live-probed 2026-08-28); the search input is disabled while a picked
entry sits in "Selected" (same probe). Delete modal
`user.affiliations.deleteModal.title/message`. Registry-error modals:
`user.affiliations.error.rorApi*` — probed 2026-08-28 (OJS) with
SIMULATED registry answers (the browser's own registry queries were
answered 429 / 500 / 410 by the test harness; the screen's requests
were untouched): each renders once per errored search as a modal
"ROR API Error" with a single "OK" — 429 "Too many requests have been
sent to the ROR API. Please wait a moment before continuing to
search.", 5xx "The ROR API service is currently unavailable. Please
refresh the page or try again later.", 410 "The ROR API service in
this installation is deprecated. Please contact your system
administrator." After any of them the typed text becomes a pre-picked
typed entry and the query watcher stays blocked for the panel's life —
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
never sets `ror` (pkp/pkp-lib#13274, `5840f7d737`), and fills the submission locale from
the user's default-locale value when the profile has none there. `Repo::author()->newAuthorFromUser()` copies the
given name, family name and biography in the languages the submission
takes, and with no given name in the submission's language puts the
default language's given name there, not the family name; country, email,
URL and the ORCID iD, verified or not, are copied as they are. A language change inside the wizard asks for the
copied name in the new language like any typed institution, by design:
[Submission wizard](U21-submission-wizard.md) A13. The profile/masthead field itself is `user.json`'s plain multilingual
`affiliation` string, separate machinery. The list's order, live-probed
2026-10-07 (OJS, OMP and OPS, two runs each): a second institution,
picked from the registry or entered by hand, joined at the end of the
form's list, the save sent the two in that order, and the table offers
no ordering control. On this version each contributor's affiliations are
loaded on their own, and the published pages of OMP and OPS printed them
in the order added on 2026-11-23.
Drift sweep, live-probed 2026-11-20 (Fields "Affiliations"; OJS, OMP
and OPS on the development line, two runs each, scratch contexts; kept script
`shared/playwright/checks/U41/SW20/sw20.js`, parts `affil` and `rorerr`).
The browser's own registry queries answered 429, 503 and 410 by the
script raised the three "ROR API Error" dialogs with the three messages
as quoted in fn d's 2026-08-28 probe, each with "OK"; after "OK" the
searched text sat under "Selected" with "Remove {text}" and the search
box disabled; once it was removed, a new query sent no registry request,
at once or after a 4-second wait, and offered the typed text alone; a
reopened panel sent one and showed the suggestion again (A11). The
completeness total: on a journal with English and French (Canada) as
metadata languages, a fresh typed entry read "1 of 2 languages
completed" on a submission titled in English alone and on one titled in
both; on a journal with English alone it read "All translations
available"; on PKP's default test dataset with Central Kurdish added to
the metadata languages, "University of Bologna 1 of 3 languages
completed". The 2026-08-28 observation of two totals on one journal
(A17, retired) was not reproduced.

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
`onDelete('cascade')` (`SubmissionsMigration.php`, the `authors` table).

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
Live-probed on the development line: the Delete dialog, the emptied list,
the arrows' names, cancel and the primary contact's move (2026-08-28, OJS);
add, edit, delete and reorder each leaving the log and the mailbox
untouched, and "Set Primary Contact" adding one history row (same date);
ordering mode's rows with the two arrows alone (2026-11-20, kept script
`shared/playwright/checks/U41/SW20/sw20.js`, part `order`).

<a id="fn-g"></a>
**g — versioning.** `PKP\publication\Repository::version()` clones every
author onto the new publication (id nulled, `publicationId` re-keyed;
affiliations, `userGroupId` and `seq` kept) and re-points
`primaryContactId` at the clone of the old primary contact. OMP's override
also re-links chapter authors (*Chapters & work type*); OJS's and OPS's
touch no author code. On the development line, 2026-08-28 (OJS), the new
version's copy was edited independently and the "Primary Contact" badge
rode onto the clone.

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
preprint server, not of a press. Older reads, on the development line: the
landing credits in list order, the biographies heading singular and plural
with no comma without an affiliation, nothing marking the primary contact
(2026-08-28); names by the reader's language on the landing pages, the
line above each biography, a chapter page, the listings and the search
results (2026-12-22, fn a's contributors and runs).

<a id="fn-i"></a>
**i — the wizard mount.** `PKPSubmissionHandler::getSteps()` pushes the
Contributors step unconditionally (`SECTION_TYPE_CONTRIBUTORS`;
`getContributorsStep()`); the panel is built with `canEditPublication:
true` hard-coded — always editable inside the wizard. Review step
`review-contributors.tpl`: per-author name + "Primary Contact" badge +
one role badge; empty-list warning `submission.wizard.noContributors` ("No
contributors have been added for this submission."). Live-confirmed on
the development line 2026-08-28 (OJS + OPS): the step is fully editable, the submitting
author can delete themselves down to an empty list, and the Review step
then shows the warning verbatim. OMP's handler
builds its own panel, with the form that has "Volume Editor" (fn c); OJS
and OPS have no override. Step order, gates and the auto-created contributor: U21's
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
+ `.description`, one copy for the three apps). Live-probed 2026-08-28 (OJS + OMP scratch contexts):
setting placement, field position and required marker as described; a
saved statement survived the setting's untick/re-tick round trip, the
field simply vanishing while the setting was off.
Live-probed 2026-11-20 (Actors row 6; OJS, OMP and OPS on the development line, two
runs each, a scratch context; kept script `shared/playwright/checks/U41/SW20/sw20.js`, part `ci`): the Site Administrator
reached the checkbox on Settings › Workflow › Metadata, and the Editor
(OJS, OMP) the same Settings › Workflow page; the setting's on, off and
on-again ends as described.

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
caller in any app's UI).

<a id="fn-l"></a>
**l — anonymized review.** `AnonymizeData::submissionsToAnonymizeByAuthor()`
lists the submissions the reviewer has an assignment on whose method does
not show the authors; `PKP\publication\maps\Schema::mapByProperties()`
then empties `authors` and the three author strings, `getContributors`
answers an empty list and `getContributor` refuses. Read on the
development line, 2026-08-28 (OJS): the author-anonymous reviewer's
browser traffic carried an empty contributor list and empty author
strings, and an open assignment (control) the full list.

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
(`author.competingInterests.required`); a request carrying `affiliations`
has the list replaced by the one sent, and one without the key leaves it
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
removed them on this version until #13877; not driven since.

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
`shared/playwright/checks/sync/pkp-lib-12520/walk.js`.

<a id="fn-s1"></a>
**s1 — scenario 1 seeding.** One scratch submission (any stage before
publication) in the seeded journal, submitted by an author account so
the auto-created contributor exists; Journal Manager account. The
organization contributor exercises the type switch and A4's ROR ID box
if desired. The empty Person save's four errors are Given Name, Email,
Country and Contributor Roles (fn c). Mail is read in the mail catcher
(Mailpit, `http://127.0.0.1:8025`), scoped by the submitter's address,
so the submitter is a throwaway account (created on a scratch context,
the only place users are created, and submitting to the seeded journal,
as U40's scenario 1 does); the absence is read against a positive
control the test itself sends the same way (scenarios.md "Mailpit").
The log is the submission's Activity Log & Notes → History. The
"Close" and Escape reads and the CRediT table run on the "Alan
Mwandenga" contributor, through the panel (no seed key exists for
CRediT roles, scenarios.md "Field shapes not built yet"); the reload
after "Close" and Escape is the page's own. The screen-reader list is
the foot's "Go to …" buttons in the accessibility tree, none drawn on
screen (fn c, 2026-11-20; the email field's own label is A19's). The
two-row save leaves both rows on "Conceptualization" and reads the
reopened "Edit" (fn c, 2026-11-20). The Section Editor (a Moderator on
OPS) is seeded in the submission's `participants[]` with the role key
`sectionEditor`, whose default assignment may edit the list: a roster
account on the seeded journal, a throwaway one where a suite runs the
scenario on a scratch context. "Mailless Org" is the one removed because
no later step needs it; the notice is fn c's, 2026-12-28. All three
apps.

<a id="fn-s2"></a>
**s2 — scenario 2 seeding.** A scratch submission of its own (the
roster author as submitter), plus one PERSON contributor added through
the panel, the two with distinct family names; scenario 1's submission
is not reused, its Control having moved the primary contact. "et al." from
`submission.shortAuthor`; the format strings refresh because Preview
re-fetches the publication. The Preview read and the Control are taken
before any "Save Order" on the submission, in all three apps: the order
a new contributor takes with no saved order is what they read. The
Save-Order pin the suites once opened with (submitter first) dates from
A15, retired 2026-09-03, and is dropped. The version copy: the typed
affiliation is added through the contributor form before the copy (no
seed key exists for contributors or affiliations, scenarios.md "Field
shapes not built yet"); "Create New Version" is the Publication area's
side-menu item (*Publish, schedule & versions*). The Preferred Public
Name runs on the added contributor through its "Edit" (the box
`preferredPublicName-en`), after the saved order has put it first, so
"Abbreviated" reads its own family name; the arrows' names are their
accessible names, and the box is emptied before the version copy (fn
a, live-probed 2026-12-20 on the submitting author, kept script
`shared/playwright/checks/U41/I1220/i1220.js`, part `ppn`). All three
apps.

<a id="fn-s3"></a>
**s3 — scenario 3 seeding.** A scratch submission of its own, its
submitter a throwaway account for the mailbox read's scoping (as s1),
plus a second PERSON contributor added through the panel; the OMP suite
runs it on a scratch press. The submitting author's contributor is the
seeded primary contact (created at submission). The
log read is Activity Log & Notes → History; the mailbox read and its
positive control as in s1. Suite runs of 2026-09-16: on OJS the
"Review Publishing Details" Confirm added a second "Submission metadata
updated" row by the Journal Manager (the run's count read 2 where the
move had left 1, and the deletes before and after added none), so the
journal's closing read is two rows; on OMP the header's "Publish"
opened the "Schedule For Publication" window at once, its text "All
publication requirements have been met. Are you sure you want to make
this catalog entry public?" with a "Publish" button and the header's
"Close", and the closing read stayed at the move's one row; the OPS
suite leaves the publish step to *Publish, schedule & versions*. Drift
sweep, live-probed 2026-11-20 (OJS, OMP and OPS on `main`, two runs
each, a scratch context; kept script
`shared/playwright/checks/U41/SW20/sw20.js`, part `primary`): on OPS
"Post" opened "Post the preprint" ("All requirements have been met. Are
you sure you want to post this? …"), with no mention of the missing
contact, and after "Close" nothing was posted; on OJS, after "Close",
the header read "Status: Unpublished"; OJS and OMP as above.

<a id="fn-s4"></a>
**s4 — scenario 4 seeding.** The multilingual leg needs a scratch
journal with a second submission language. The registry leg's search
runs in the browser against the public registry; the suites answer it
themselves (`page.route` on `https://api.ror.org/**`) with one v2
record, Simon Fraser University (`https://ror.org/0213rcc28`, country
"Canada"), so the public registry is never reached. The campaign's test
installs block the server's own internet access, so their registry copy
is empty and "Add" sends `POST …/api/v1/rors`, answered 404, after which
A5's "Error" dialog ("An unexpected error has occurred. Please reload
the page and try again.") shows over the panel; reopened after Save,
the registry row reads "The primary language English is required"
beside its link. A5 is a 🐞, so no suite asserts either (PRINCIPLES
M3): each closes the dialog with "OK" whenever it shows, without
reading it, and asserts the suggestion (name, "Canada", the ROR mark,
the record link), the row's record link, its menu of "Remove
institution" alone, and the row kept after Save and reopen. Suite runs
of 2026-11-12, S4 green in all three apps. The empty-name refusal: clear the submission language's "Type the
institution name in {language}" box under "Edit institution name"
before Save (fn d). The refused "Edit" is a second edit of the same
contributor after "Both saved", so "Probe Institute" is stored before
the refusal; the read after "Close" and the reload is that contributor's
"Edit" › "Edit institution name". The second submission language is
`supportedSubmissionLocales` (scenarios.md "`context`"), which keeps the
metadata languages in step, so the fresh entry's total is 2 (fn d,
2026-11-20). The failure leg answers the browser's registry queries
itself the same way, 429, 503 and 410 for the three messages (fn d,
2026-11-20); the suites fill the box in one step, as a paste does, so
the text searched is the whole name. Each failure is raised in a freshly opened "Edit" (A11 is a 🐞,
so no suite asserts that suggestions stay off, PRINCIPLES M3).

<a id="fn-s5"></a>
**s5 — scenario 5 seeding.** Scratch journal (roles are mutated); one
scratch submission with a contributor to hold the new role for the
in-use refusal. The "Edit Role" read opens "Edit" behind the new row's
"…" menu and reads the Role Identifier drop-down (fn e: the select
collapses to the role's own value). The Section Editor is a throwaway
`sectionEditor` in the context's `users[]` (a Series Editor on a press,
a Moderator on a preprint server), assigned to the submission through
`participants[]`; the address is the Contributor Roles screen's, as the
Journal Manager's browser showed it (fn e, 2026-11-20).

<a id="fn-s6"></a>
**s6 — scenario 6 seeding.** One published scratch submission per app
with the contributor set described; on OMP the listing is the catalog
list, on OPS the archive. The suites still run "Order" → "Save Order"
once before publishing, an A15-era workaround that is no longer needed
since its retirement (2026-09-03). The
≥5-contributor OMP leg needs a second
scratch monograph with five contributors. The CRediT role and its
degree are picked on the contributor form ("CRediT roles and the
degrees of contribution"); no seed key exists for contributors, CRediT
roles or the primary contact beyond the submitter's own record, so the
set is built through the panel.

<a id="fn-s7"></a>
**s7 — scenario 7 seeding.** The scenario-6 publications; re-publish or
edit as needed after the untick. The unchanged "Save" runs first, on
the first contributor of the published version, and is read in the
list after a reload and on the landing page, signed out. The cross-app
assertion pair is the point: OMP omits, OJS/OPS show (A3). The "Abbreviated" read re-ticks
the second contributor and unticks the first through the same form,
then reads Preview.

<a id="fn-s8"></a>
**s8 — scenario 8 seeding.** Scratch journal (the setting is mutated);
any submission with a contributor. The re-tick is made on the same
Metadata screen; no context passthrough exists for the setting
(scenarios.md "Configuring a scratch context"). The label read is the
preprint server suite's: the field's label in the contributor's "Edit",
read whole apart from its required marker, since OPS2 (retired) showed
link markup around the words (fn j). The seeded contributor has no
Country (A16), so one is picked before the empty save, whose foot then
counts the statement alone. All three apps.

<a id="fn-s9"></a>
**s9 — scenario 9 seeding.** Seeded journal. The Author is the roster
author who submitted the scratch submission (`submitter`); the second
contributor is added through the panel by the Journal Manager (ready
account), who is also the control; the OJS-A and OMP-A tests already
drive this leg. The wizard leg is a second submission of the same Author
with `submitted: false` (scenarios.md: a wizard-resumable draft, listed
under the author's Incomplete list). The preprint-server leg is the same
seed on the seeded preprint server with `published: false` (the OPS1
test; fn b, f-ops1). The Guest Editor and Copyeditor legs: the seeded
journal has no Guest Editor account, so a scratch context from
`POST scenarios/context` at the install defaults, with throwaway
accounts (a manager, an author as `submitter`, a `guestEditor` on OJS,
a `copyeditor` on OJS and OMP; users.md: a press installs no Guest
Editor, a preprint server neither role); one submission seeded
`published: true` (OMP: after
`decisions: ['skipExternalReview', 'sendToProduction']`) with both in
`participants[]` (`role: 'guestEditor'`, `role: 'copyeditor'`). The
preprint server's suite has no leg here (fn b, 2026-11-20).

<a id="fn-s10"></a>
**s10 — scenario 10 seeding.** Seeded press; `POST scenarios/submission`
with `workType: editedVolume` and `published: true` (scenarios.md
"OMP:"); the second contributor and its "Volume editor" role are set
through the panel (tick "Volume editor", untick "Author") before the
publish, no seed key existing for contributors. The book page is the
catalog's book page, the listing the catalog list. The OMP2 test already
drives it (f-omp2: "Vera Editorova (ed)" with role "Volume editor").

<a id="fn-s11"></a>
**s11 — scenario 11 seeding.** Two scratch journals from `POST
scenarios/context`, each with throwaway accounts (a manager, an author
as `submitter`, an `externalReviewer`): one at the install defaults
("Default Review Mode" "Anonymous Reviewer/Anonymous Author", seed-facts
"Settings › Workflow › Review"), one with `review.defaultReviewMode:
open`; each with one submission seeded `decisions:
['sendExternalReview']` and `reviewRounds: [{reviewers: [{username,
status: 'accepted'}]}]` (OMP: the external round), the builder stamping
the assignment's review type from the context's default (seed-facts,
2026-09-05). The read is the page's own traffic, the contributors
request the reviewer's submission page makes, captured in the browser's
network view or by the suite's response listener; fn l holds the probed
shape (empty contributor list and empty author strings on the anonymous
assignment; the full list, with an Authors row in the reviewer's
submission-details view, on the open one). OPS answers 400 on `review`
and `reviewRounds` (scenarios.md "OPS:"), so the suite there carries
nothing for this scenario.

<a id="fn-s12"></a>
**s12 — scenario 12 seeding.** Seeded journal, Journal Manager (ready
account). One scratch submission whose `contributors[]` entry is
`{givenName: "Robin", familyName: "Okafor", email: "robin@example.test"}`
(country `CA`, scenarios.md "`contributors[]`"); "Probe Institute" is
added through that contributor's "Edit" as a typed institution (no seed
key exists for affiliations), and the edits go to the submission's
current, unpublished version. The requests are fn o's (the address, the
`PUT` and its `curl` form): a by-hand tester sends them with `curl` and
the Journal Manager's API key, the fields named `givenName`, `email`,
`contributorType` and `affiliations`, and reads a refusal in the
answer's 400 body, `{"email":["This field is required."]}`; the suites
send them in the Journal Manager's signed-in session with
`apiAs(page, 'PUT', …)` (patterns.md, "A request replayed in a role's
session"), the affiliations resent as the `GET` of the same address gave
them. The empty type is `contributorType: null`; the type left out is
a body without the `contributorType` key, `{givenName: {en: "Lee"}}`
(fn o, 2026-11-25, at the PR head `ebbc7ea9b5`, before its merge;
kept script
`shared/playwright/checks/sync/pkp-lib-13879/edit-without-type.js`).
Every read is the
"Contributors" page and the contributor's "Edit" after a reload. The
email sent empty is `{contributorType: "PERSON", email: ""}`. All
three apps.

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
a "Forms" language outside "Metadata", the state A20 (retired) broke
(fn c). The three contributors of the "Add Contributor" bullet are
added through the panel, in the Journal Manager's English session,
before the "Edit Role" window is opened; the Anonymous contributor's
Email and Country are left empty. The Preferred Public Name is typed
through "Edit" on the published submission's one contributor (the box
`preferredPublicName-en`; no seed key exists for it), after the French
role name is saved; the seeded contributor has no Country (A16), so one
is picked. Its row is then read at `/fr_CA/`, the manager's last read,
because that address switches the session's language (fn a, live-probed
2026-12-22, kept script `shared/playwright/checks/U41/I1222/i1222.js`).
The French pages are the landing page and the listing at `/fr_CA/` (an
issue's table of contents, the catalog, the archive), read signed out;
the English pages at `/en/`. The "Edit Role" window is fn e's; the
reload after "Close" is the page's own, before the window is reopened
(A22).
All three apps.

<a id="fn-f-a1"></a>
**f-a1 — A1 evidence.** `ContributorsListPanel.vue` binds the row
subtitle to `localize(item.affiliation)` and
`SubmissionWizardPage.vue::getAuthorName()` appends `author.affiliation`
— but `author.json` carries only the `affiliations` array (no singular
`affiliation` prop), and the ui-library `localize()` of a missing value
returns the empty string. Verified schema + map + helper on this version.
Walked on `stable-3_5_0` for the issue report, 2026-11-23, OJS
`7f23f05a93`, OMP `272333e34` and OPS `5a7aec98df`: the workflow list and
the wizard's "Review" step both without the affiliation. On the
development line, 2026-08-28: the empty reserved line sits in the
DOM on OJS, OMP and OPS, workflow list and wizard Review list alike; a
contributor whose Edit panel held a saved affiliation (one migrated
from the submitter's profile) still showed no affiliation text on
either surface.
Issue report: [pkp-e2e#756](https://github.com/pkp/e2e/issues/756) ([docs/issues/U41-A1-contributor-rows-no-affiliation.md](../../../../docs/issues/U41-A1-contributor-rows-no-affiliation.md)).

<a id="fn-f-a2"></a>
**f-a2 — A2 evidence.** `PKP\author\DAO::delete()` sets
`publications.primary_contact_id = null` where it referenced the deleted
author, before deleting; no repository or UI code path reassigns or
warns, and `Repo::publication()->validatePublish()` checks no contact.
Live-probed on the development line, 2026-08-28 (OJS): after deleting the
primary contact no row carried the badge, no warning appeared, the stored
value was empty, and the confirmation window read "All publication
requirements have been met."; 2026-11-20 on OPS, "Post the preprint" read
"All requirements have been met." with no mention of the contact.

<a id="fn-f-a3"></a>
**f-a3 — A3 evidence.** `includeInBrowse` filtering exists in exactly
two places: `PKPPublication::getAuthorString(true)` and the mapped
`authorsStringIncludeInBrowse` payload prop. Template survey on
this version: OMP `monograph_summary.tpl` passes `true` to it;
OJS `article_summary.tpl` and OPS `preprint_summary.tpl` call
it without the filter; landing pages loop the full author set;
`authorsStringIncludeInBrowse` has no `.tpl` consumer anywhere.
Walked on `stable-3_5_0` for the issue report, 2026-10-03 (OJS
`c1cee76b95`), and the search results on 2026-12-24 (fn h). On the
development line, 2026-08-28, cross-app: the unticked contributor showed in
OJS's issue TOC and search and OPS's archive and search, was dropped
from OMP's catalog listing, and was credited on every landing page
(see fn h).
Issue report: [pkp-e2e#753](https://github.com/pkp/e2e/issues/753) ([docs/issues/U41-A3-publication-lists-tick-ignored.md](../../../../docs/issues/U41-A3-publication-lists-tick-ignored.md)). The team's copy for OPS is `pkp/pkp-lib#13775` (2026-11-10).

<a id="fn-f-a5"></a>
**f-a5 — A5 evidence.** Mechanism chain: the pick POSTs to the local
registry cache; `PKPRorController::addOrEdit()` re-fetches from
`api.ror.org` server-side when the record is not yet cached and answers
404 on failure; `saveAffiliations()` nulls the manual name whenever a
ROR is set; display resolves via the cached record
(`Affiliation::getAffiliationName()`), so no cache row → no name. 
Live-probed 2026-08-28 end-to-end on OJS and OPS (egress-blocked
installs; strings byte-identical): pick → selected chip with registry
URL and ROR mark → "Add" → the install's cache POST fails → "Error"
dialog, entry added regardless, saved with an empty
name and the registry id kept; the reopened row showed the red "The
primary language English is required" with only "Remove institution",
a later save with the nameless row present succeeded, and the
published article/preprint page rendered the affiliation as an
icon-only registry link. Walked 2026-10-03 for the issue report on
`main` and `stable-3_5_0`, OJS, OMP and OPS (kept script
`shared/playwright/checks/issues/registry-pick-saves-nameless/walk.js`,
on PKP's default test dataset with the two picked organizations taken
out of the install's registry copy and the server's outside access
cut): the same error dialog, nameless save and red message. Code read
the same day (Rule 16): the name comes only from the install's copy
(`rors` / `ror_settings`), which the scheduled task fills at install and
monthly (fn k), so a connected install shows the name once the copy
gains the institution; on a server that never reaches the registry the
copy stays empty.
Issue report: [pkp-e2e#754](https://github.com/pkp/e2e/issues/754) ([docs/issues/U41-A5-registry-pick-saves-nameless.md](../../../../docs/issues/U41-A5-registry-pick-saves-nameless.md)).

<a id="fn-f-a6"></a>
**f-a6 — A6 evidence.** The badge and "Set Primary Contact" render in
the same per-row actions area (`ContributorsListPanel.vue` `#item-actions`
slot) that read-only viewing removes wholesale (fn b). Live-probed
2026-08-28: an OJS and an OMP author's read-only workflow list showed
names and role badges only — no "Primary Contact" badge on any row.

<a id="fn-f-a7"></a>
**f-a7 — A7 evidence.** Live-probed 2026-08-28 (OJS scratch journal;
shared form): the 400 refusal "Please provide affiliation name in the
submission primary locale." rendered correctly inline under the field
while the foot's error-summary item printed the literal "Go to
Affiliations: [object Object]" — sibling fields print their message
text (e.g. "Go to Country: This field is required."). Walked
2026-10-03 for the issue report on `main` and `stable-3_5_0`, OJS, OMP
and OPS (kept script
`shared/playwright/checks/issues/affiliation-error-list-object-object/walk.js`,
PKP's default test dataset): the error list is not drawn on screen; the
accessibility tree held, under the visible "Please correct one error.",
one button "Go to Affiliations: [object Object]", beside "Jump to next
error", while the field showed the message. The second way to the same
button, an institution named in a language since unticked under
"Metadata" (walked 2026-10-08), is f-a28.
Issue report: [pkp-e2e#759](https://github.com/pkp/e2e/issues/759) ([docs/issues/U41-A7-affiliation-error-list-object-object.md](../../../../docs/issues/U41-A7-affiliation-error-list-object-object.md)).

<a id="fn-f-a8"></a>
**f-a8 — A8 evidence.** Live-probed 2026-08-28 (OJS; shared field):
with an institution name typed in the search box and nothing picked,
the contributor save returned 200 and both the response and a reload
showed an empty affiliations list — no message anywhere.

<a id="fn-f-a9"></a>
**f-a9 — A9 evidence.** Live-probed 2026-08-28 (OJS + OPS landing
pages, registry-backed affiliation): the ROR mark is an `<a>` holding
only the logo image, with no text, title or ARIA name — an accessibility
scan reads the link out as nothing. Walked 2026-10-03 for the issue
report on `main` and `stable-3_5_0`, OJS, OMP and OPS (kept script
`shared/playwright/checks/issues/ror-logo-link-unnamed/walk.js`, PKP's
default test dataset, whose copy of the registry holds the picked
organizations, so they saved with their names): on a new version, the
affiliation "University of Ljubljana" picked from the registry and
published; on the article page, OMP's book page (a three-contributor
book) and the preprint page, its logo link had an empty accessible name. OMP's book page
with five or more contributors prints names only, with no link (OMP1).
Issue report: [pkp-e2e#763](https://github.com/pkp/e2e/issues/763) ([docs/issues/U41-A9-ror-logo-link-unnamed.md](../../../../docs/issues/U41-A9-ror-logo-link-unnamed.md)).

<a id="fn-f-a10"></a>
**f-a10 — A10 evidence.** Live-probed 2026-08-28 (OJS; shared
ui-library field): in the typed-entry editor the EN box's accessible
name concatenates both languages' labels ("Type the institution name
in English Type the institution name in French (Canada)") and the FR
box has no accessible name. Walked on `stable-3_5_0` for the
issue report, 2026-10-03 (OJS `c1cee76b95`, OMP `9c5e24246c`): the same.
Issue report: [pkp-e2e#755](https://github.com/pkp/e2e/issues/755) ([docs/issues/U41-A10-name-boxes-labels-run-together.md](../../../../docs/issues/U41-A10-name-boxes-labels-run-together.md)).

<a id="fn-f-a11"></a>
**f-a11 — A11 evidence.** Probed 2026-08-28 (OJS) with SIMULATED
registry answers (fn d — route-fulfilled 429/500/410 on the browser's
own registry queries): after each dialog's "OK" the typed text sat as
a selected typed-entry chip with the search input disabled; removing
the chip re-enabled typing, but a fresh query with the registry healthy
again fired zero registry requests and offered only the literal typed
text, for all three statuses; a freshly reopened Edit panel searched
normally. Mechanism: `FieldAffiliationsRorAutoSuggest.vue`'s `hasError`
blocks the query watcher and only a successful fetch clears it — the
dialog's "OK" merely closes.

<a id="fn-f-a16"></a>
**f-a16 — A16 evidence.** `Repository::newAuthorFromUser()` copies the
profile's country verbatim; self-registration requires a country
(`RegistrationForm`), but the administrator's Add User form
(`UserDetailsForm`) has no country requirement (code-checked
2026-08-28) — an admin-created author account yields a countryless
contributor, and the submission wizard never forces the author to open
their own record, so the gap survives into the workflow. Live-observed
2026-08-28 (OMP + OPS, plus OJS scenario walks on seeded data): editing
such a contributor was refused with the Country requirement until a
country was picked. The campaign's seeded test accounts carry no
country, so test installs hit this on every seeded submission — the
observed frequency is fixture-inflated, but the administrator-created
path is real product surface.

<a id="fn-f-a19"></a>
**f-a19 — A19 evidence.** Seen 2026-09-16 on two OMP installs at the
same tip. CI's fresh box (pkp-e2e `main` run 35080349964, job "omp /
e2e (omp)"): scenario 1's test, then asserting the literal "Email
address", went red twice at the "Go to Email address:" read; the run's
aria snapshot shows the textbox "Email * Required" and the summary's
"Go to Email: This is not a valid email address." (`.reports/U41/
ci-omp-artifacts/…/error-context.md`, lines 57–60 and 372–378). The
VM's green runs of the same tip (`.reports/U41/test-omp-green.log`,
`final-run-omp.log`) passed that literal assertion, so its form read
"Email address" and "Go to Email address: …". Mechanism: pkp-lib
defines the locale key `user.email` twice — `locale/en/common.po` line
1972 "Email address" and `locale/en/user.po` line 165 "Email" on this
version — and `classes/components/forms/publication/ContributorForm.php`
labels the field `__('user.email')`, so whichever file the install
loads last supplies the string. The duplicate dates from the .po merge
of 2023-02-16 (pkp-lib `4ad3d52ba2`, pkp/pkp-lib#8598). Not read on
OJS or OPS. The test now reads the label as `/Email( address)?/`
(`.reports/U41/test-omp-fix-green.log`).
Drift sweep, live-probed 2026-11-20 (OJS, OMP and OPS on the development line, two
runs each, scratch contexts and PKP's default test dataset; kept script `shared/playwright/checks/U41/SW20/sw20.js`,
part `form`): the field read "Email address * Required" everywhere, and
"Go to Email address: …" in the error list; the "Email" label was not
met. Settled by the same form read on an install that shows "Email",
as CI's fresh box did.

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
`486cbf9eb0` and OPS `399c4ebca3`: the same two rows.
Issue report: [pkp-e2e#954](https://github.com/pkp/e2e/issues/954) ([docs/issues/U41-A24-refused-add-contributor-saved-twice.md](../../../../docs/issues/U41-A24-refused-add-contributor-saved-twice.md)).

<a id="fn-f-a27"></a>
**f-a27 — A27 evidence.** Walked on `stable-3_5_0` for the issue report,
2026-10-13, OJS `5fc74d6213`, OMP `486cbf9eb0` and OPS `399c4ebca3`: the
article, book and preprint pages printed the space before the comma.
Mechanism: the affiliations loop in OJS `article_details.tpl`, OPS
`preprint_details.tpl` and OMP `components/authors.tpl` prints
`common.commaListSeparator` (", ") on a template line of its own between
the entries, outside any `{strip}`, so the line break before it shows as a
space.
Issue report: [pkp-e2e#957](https://github.com/pkp/e2e/issues/957) ([docs/issues/U41-A27-affiliations-space-before-comma.md](../../../../docs/issues/U41-A27-affiliations-space-before-comma.md)). The team's copy for OPS is `pkp/pkp-lib#13775` (2026-11-10).

<a id="fn-f-a28"></a>
**f-a28 — A28 evidence.** Live-probed 2026-10-08 (Fields
"Affiliations"; Settings that modify behavior), the walk of A7's issue
report (its second Steps), on `main` and `stable-3_5_0`, OJS, OMP and OPS, as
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
authors' own fields hold, not those of affiliation names. So by the
code a submission holding a title or a contributor's name in the
unticked language keeps it allowed and saves: not walked. Not walked
either: any way round (removing the institution and adding it again,
ticking the language again), the submission wizard's step, a second
"Save", and whether "Save" is disabled after the refusal. A7's report
names this refusal as a fault of its own that its fix does not cover
(counted there it would rate medium); no issue report covers it yet.
Issue report: [pkp-e2e#953](https://github.com/pkp/e2e/issues/953) ([docs/issues/U41-A28-affiliation-dropped-language-save-refused.md](../../../../docs/issues/U41-A28-affiliation-dropped-language-save-refused.md)).

<a id="fn-f-a32"></a>
**f-a32 — A32 evidence.** Live-probed on `stable-3_5_0`, 2026-10-19 (fn o
for the installs), two runs per app, each outcome read in the answer, a
GET, the stored rows and the "Edit" form: the body as read answered 400 at
once, `{"orcidVerificationRequested":["This field must be true or
false."]}` on OJS and OPS and also `"isVolumeEditor":["This field must be
true or false."]` on OMP; without those keys, 200 and nothing lost.
Mechanism: `author.json` types both as booleans without `nullable`.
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
`submission.editorName`, `author.volumeEditor` and
`author.isVolumeEditor` have an empty `msgstr` in OMP's
`locale/fr_CA/submission.po`. On the development line, 2026-12-22 (kept
script `shared/playwright/checks/U41/I1222/i1222.js`), a five-contributor
book at `fr_CA` read "Quilla Brandt, Harbour
Institute##submission.authorListSeparator## Tomas Varga…".

<a id="fn-f-omp2"></a>
**f-omp2 — OMP2 evidence.** OMP `CatalogBookHandler::book()` fills
`$editors` with the authors whose `getIsVolumeEditor()` is true when the
work type is an edited volume; `authors.tpl` swaps them in when there is at
least one, with `submission.editorName` ("{$editorName} (ed)") as the
label, and prints no role name. It reads no user group. Chapter pages pass
`$chapterAuthors`. By the code, five or more volume editors in French
(Canada) lose only the names of those with an affiliation (OMP1). On the
development line, where the role decides, an Edited Volume's book page at
`fr_CA` read "##submission.editorName##" (2026-12-22, f-omp1's script).

<a id="fn-f-ops1"></a>
**f-ops1 — OPS1 evidence.** The panel's `canEdit` is
`permissions.canEditPublication` in both workflow configs on every app;
OPS's `registry/userGroups.xml` gives the Author `permitMetadataEdit`, so
the author's assignment has the box, and `canEditPublication()` turns
false for them once a version is posted (fn b). Seen on the development
line, 2026-08-28: the author's list with the full controls on an unposted
preprint, the OJS and OMP author lists read-only.

<a id="fn-v1"></a>
**v1** — to drive: on each app, open a submission's "Contributors" as the Journal Manager, the Editor, the Production Editor, the assigned Section Editor (Moderator), an assigned Guest Editor (journal), an assigned Copyeditor (journal, press) and the submitting Author, before publication and after it. Which of "Order", "Preview", "Add Contributor", "Set Primary Contact", "Edit", "Delete" and the "Primary Contact" badge does each see? Then tick the "Permissions" box on the Guest Editor's, the Copyeditor's and the Author's assignment in turn and read again, unpublished and published: does the Author with the box lose the controls at publication while the others keep them? Untick a Section Editor's box: read-only? Does the published version's page show the warning banner above the list? Code: note b.

<a id="fn-v2"></a>
**v2** — to drive: on each app, as the Journal Manager in the workflow and as the Author in the wizard, press "Add Contributor": record the fields in order, each one's "* Required" mark and that there is no choice of a contributor type. Press Save empty: "This field is required." under Given Name, the email field and Country alone, and "Please correct 3 errors."? Is the email field "Email" or "Email address", in the form and in the foot's "Go to …" list? Type a Given Name: does its message alone go, Save still disabled? Fill all three with a bad email and a bad Homepage URL: refused under both fields, with the page notice? On a journal with French ticked under "Forms" and not under "Metadata": is there no French box, and does the save go through? Code: note c.

<a id="fn-v3"></a>
**v3** — to drive: on each app with English and French for the interface and for submissions, give one contributor a Preferred Public Name in English alone and another one in French alone, then read in both languages: the Contributors row, the Delete question, the arrows' names under "Order", the three "Preview" formats, the landing page and a listing. Does each page use only its own language's Preferred Public Name, and "Abbreviated" never? The one-language half was driven on this version on 2026-12-20. Code: note a.

<a id="fn-v4"></a>
**v4** — to drive: on each app, in a contributor's "Edit" on a journal with one metadata language and on one with two: type three letters and then a fourth under "Affiliations" (when does the list open?), pick the typed text, press "Add", and read the row's status, its menu, its name boxes and where a second institution lands. Empty the submission language's name and press Save in "Edit" and in "Add Contributor": the message, the foot, the "Go to Affiliations: …" text, and after a reload is the refused new contributor in the list? Save with text typed and not picked: is it dropped? With the registry answering "too many requests", "unavailable" and "gone": the three dialogs, and does the search stay off until the panel is reopened? "Close" and Escape with something typed: nothing asked, nothing saved? Code: note d.

<a id="fn-v5"></a>
**v5** — to drive: on a new journal, press and preprint server, open "Add Contributor" and read "Contributor's role": are the choices radio buttons, "Author" and "Translator" on the journal, "Author", "Volume editor", "Chapter Author" and "Translator" on the press, and which is chosen at the start? On the preprint server is the field absent, and does a new contributor save with the "Author" badge? Add a second Author-level role on the preprint server's "Roles" tab: does the field appear? Code: notes c and e.

<a id="fn-v6"></a>
**v6** — to drive: on a press, on an Edited Volume and on a Monograph, open "Add Contributor" and "Edit" in the wizard and in the workflow: where is "Volume Editor" with its box shown? As the Author, tick it on one contributor in the wizard and submit; as the Press Manager, save that contributor in the workflow with a new Family Name, publish, and read the book page: is the contributor still "{name} (ed)"? On a second Edited Volume leave the box unticked and give a contributor the role "Volume editor": does the book page list every contributor, with no "(ed)"? Is there any screen after submission where the box can be set? Code: notes c and f-omp2.

<a id="fn-v7"></a>
**v7** — to drive: on each app, on a submission whose order was never saved, add two contributors, save an unchanged "Edit" of the first one and reload: is the order the order of adding, in the list, "Preview" and the published page, and the same after three reloads? Save an order, add a third: last? Then publish, press "Create New Version" and answer "Yes": does the new version list the same people in the saved order, with role, affiliations and the "Primary Contact" badge, and does an edit there leave the older version (chosen in "All Versions") as it was? Code: notes f and g.

<a id="fn-v8"></a>
**v8** — to drive: on each app, with three contributors in the order Author, Translator, Author and then Author, Author, Translator (a preprint server: a second Author-level role added first), read each row's badge and "Preview"'s three formats: "A (Author); B (Translator); C (Author)" and "A, C (Author); B (Translator)"? Untick "Show role title in contributor list" on one role: do the brackets go from "Full" while the row's badge stays? Press "Set Primary Contact": one new "Submission metadata updated" in the Activity Log, no email, and none for add, edit, delete and "Save Order"? Delete the primary contact and open the publishing window ("Schedule For Publication", "Publish", "Post"): any mention of the missing contact? Last, with a contributor's "Edit" open, delete that contributor in a second browser and press Save: the notice, the open panel, and the row until a reload? Code: notes a, c and f.

<a id="fn-v9"></a>
**v9** — to drive: on each app with French installed on the site, open Settings › Users & Roles › "Roles" as a manager and as an assigned Section Editor (access denied?). Read the French name and the "Show role title in contributor list" box of each Author-level role on a new journal. Press "Create New Role", choose "Author" as the level: is that box unticked? Save it with an English name alone, give it to a contributor and publish: what do the article page and the listing print in English and in French, with the box unticked and then ticked? Rename the role: do the row's badge, the form and the reader pages change at once? Do the French pages read "Auteur-e" for the default role? Code: note e.

<a id="fn-v10"></a>
**v10** — to drive: on each app, with an unpublished submission's contributor who has an email, a country and one typed institution, send these edits as the manager (note o has the request) and read the contributor's "Edit" after a reload each time: a new given name alone (is everything else kept, the institution included?); an empty list of affiliations; the email empty; the role set to the Copyeditor's number and to a number no role has; the record exactly as read, then without its empty fields. With "Competing Interests" required, a new given name alone: refused, and with what message? Code: note o.

<a id="fn-v11"></a>
**v11** — to drive: on each app, on a scratch journal, create a role with "Author" as its level, give it to a contributor of an unpublished submission and to one of a published item, and to no user. On the "Roles" tab press "Remove" on it: what does the question say, does the notice read "{name} role removed.", and are both contributors still in their "Contributors" lists and on the published page? Record what is left when one of them was the only contributor, or the primary contact. Control: the same with a user holding the role, and on "Translator". Code: note e.

<a id="fn-v12"></a>
**v12** — to drive: on each app, signed out, open a published item whose contributors have different roles, one with two affiliations, one with none, one with a Bio Statement and one unticked under "Publication Lists": is the role printed on the article page, and on neither the book page nor the preprint page? Are the two affiliations in the order of the "Edit" window, with the space before the comma? What stands above the biography? Then read the issue's table of contents, the archive or the catalog, and the search results: names of one role grouped, the role in brackets, and is the unticked contributor there? Code: note h.

<a id="fn-v13"></a>
**v13** — to drive: on a press, signed out, read a published book with four and one with five contributors, some with affiliations: the one line joined by "; ", with no role, ROR mark or ORCID icon? In French (Canada), read that page, an Edited Volume with a ticked volume editor, its line in the catalog, and "Add Contributor" in the wizard: which texts show as raw codes? Code: notes f-omp1 and f-omp2.

<a id="fn-v14"></a>
**v14** — to drive: on a journal and a press, assign a reviewer to a submission three times over, "Anonymous Reviewer/Anonymous Author", "Anonymous Reviewer/Disclosed Author" and "Open", accept each, and read what the review pages' requests carry in the browser's network view: is the contributor list empty for the first alone, or for the second too, and full for "Open"? Do the pages name an author in any of them? Code: note l.

<a id="fn-v15"></a>
**v15** — to drive: on each app, give a published item's contributor a Preferred Public Name, export the item with Tools › Import/Export › "Native XML Plugin", import the file, and read the imported item's "Contributors" row and "Edit": is the Preferred Public Name there? Code: note h.

<a id="fn-v16"></a>
**v16** — to drive: on each app with English and French for submissions, start a French submission as an author whose profile has a name and an affiliation in English only, and an English one: what do the Contributors row and "Edit" show in each language: is the family name missing on the French one, and is the affiliation a typed entry with the English text under French? With ORCID on and an unverified iD on the profile, does "Edit" show it with "(unauthenticated)"? The ORCID half was seen on this version on 2026-12-24 (`lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/K1/k1.js`, part `contrib`), and the given name alone in OAI records (`lines/stable-3_5_0/shared/playwright/checks/U19-stable-3_5_0/K4/k4.js`). Code: note d.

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
