---
name: publication-metadata
status: verified
---

# Publication metadata {OJS OMP OPS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Every submission carries a *publication*, the face readers eventually see.
This feature is where its descriptive metadata is kept: the title and
abstract, the journal's chosen metadata items (keywords, subjects,
disciplines, supporting agencies, coverage, rights, source, type, data
availability statement, publisher ID), the submission's language, and the
copyright and license that will travel with it. Authors give a first
version of most of this while submitting. From then on the editorial team
maintains it on the workflow screen's publication pages, per version,
until publication. The feature also decides who may still touch it
afterwards: editors are warned, authors are locked out. It owns the
journal's default license settings, the tool that re-stamps every
submission with those defaults, and what readers see of the license and
the data availability statement on the published item's page. A press's
readers see the same blocks on the catalog's book page, and a preprint
server's readers on the preprint's page.

## Actors & permissions

Three terms recur below. **Manager-level roles** are Journal Manager,
Editor and Production editor; a preprint server has the Preprint Server
Manager alone. **Editorial roles** are these, Section Editor, Guest
Editor (a journal's role) and the assistant roles (Copyeditor, Layout
Editor, Proofreader and the like). A preprint server has one assistant
role, Editorial Board Member, which "Assign Participant" does not offer
at install. The Site Administrator counts as a Journal Manager while
holding that role in the journal, as every journal enrols the
administrator who creates it. **May edit the publication** is one gate
(Rule 2) shared by every page in this feature and by the neighbouring
publication features (contributors, citations, galleys). A manager-level
role always may on a submission it is not assigned to. Everyone else may
while an assignment of theirs on the submission carries the
metadata-edit permission, and an Author only while no version of the
submission is published or scheduled (Rule 9). Which roles reach the
workflow screen and its stages at all is the workflow screen's own rule
([→ stage access](U24-workflow-screen-and-stage-access.md#stage-access))
and is not restated here. <sup>a</sup> <sup>b</sup> <sup>td1</sup>

| Action | Who may — and when |
|--------|--------------------|
| **See the Title & Abstract and Metadata pages** | • Journal Manager, Editor, Production editor, Site Administrator: on any submission; one assigned to it in another role sees what that role sees, and a Production editor assigned as such has the pages in Copyediting and Production only<br>• Section Editor, Guest Editor, assistant roles: while assigned to the submission and their role covers its current stage. An assistant whose role does not cover that stage finds no "Publication" group in the side menu (Rule 1)<br>• the submission's Author: on their own submission, in the author view <sup>a</sup> <sup>td1</sup> |
| **See the Permissions & Disclosure page** | • the editorial roles above, when their role covers the Production stage as well as the current one (a manager-level role has the page wherever it has the other two). The page is absent from the author view in every app (Rule 1) <sup>a</sup> <sup>td1</sup> |
| **Save changes on any of these pages** | • Journal Manager, Editor, Production editor: on any submission they are not assigned to, and on one they are assigned to in a manager-level role; published versions included (Rule 8). One assigned only in another role is judged by that assignment's permission: a Journal Manager assigned only as Layout Editor finds Save greyed out (Rule 10) <sup>td2</sup><br>• Site Administrator: as a Journal Manager. One whose manager role in the journal was ended opens at most the submissions they are assigned to, as the role left to them ([→ Workflow screen A8](U24-workflow-screen-and-stage-access.md#a8)) <sup>td3</sup><br>• Section Editor, Guest Editor, assistant roles: while their participant assignment carries the metadata-edit permission (Rule 2)<br>• Author: while their assignment carries the permission AND no version of the submission is published or scheduled (Rule 9). A journal or press does not grant the permission by default; a preprint server does [OPS1](#ops1) <sup>b</sup> <sup>td13</sup> |
| **Change the submission language** | • whoever may publish the submission (Journal Manager, Editor, Production editor, Site Administrator) and any editorial role assigned with the metadata-edit permission (by default an Editor, a Section Editor, a preprint server's Moderator), while the submission has exactly one version and is not published (Rule 13). A Guest Editor, an assistant and a Journal Manager assigned as Layout Editor, none holding the permission, read the language with no "Change" button beside it. An assistant whose assignment carries the permission gets the button, and Confirm fails ⚠ [A19](#a19). The Author is never offered it, in any app <sup>i</sup> <sup>td4</sup> |
| **Set the journal's default copyright and license** | • Journal Manager, Editor, Production editor: Settings › Distribution › License, while their role's "Permit changes to Settings" is ticked (as at install)<br>• Site Administrator: the same while holding such a role in the journal. Without one, the administrator still opens the page on a journal, and is refused on a press and a preprint server though the menu offers it ([→ Journal identity & about pages A1](U07-journal-identity-and-about-pages.md#a1)) <sup>m</sup> |
| **Reset every submission's permissions to the defaults** | • Journal Manager, Editor, Production editor: Tools › Permissions (Rule 14), whether or not their role may change Settings<br>• Site Administrator: the same, with or without a manager-level role in the journal <sup>k</sup> |
| **Read the license and data availability blocks** | • any reader: on a published item's landing page (Rule 15) <sup>l</sup> |

## Fields & validation

All fields are per version. Where a field is marked *multilingual*, it
is kept separately per submission language. A form opens in the
submission's language. A language bar at the top of the form offers each
other language as a button. Pressing one shows that language's column
beside the submission language's column on every multilingual field,
each box in it headed with the language's name alone (a screen reader
hears "{Field} in {language}"). Pressing it again closes the column, and
only one other language shows at a time. Only the submission language's
copy is ever required (Rule 3). <sup>c</sup>

The one-line editors (Title, Subtitle) keep Bold, Italic, Underline,
Superscript and Subscript behind a "Formatting" menu that appears once
the field has focus. After that menu has been opened, the next click in
the same box leaves it without the caret ⚠ [A28](#a28). The Abstract and
Data Availability Statement editors show a toolbar of Bold, Italic,
Superscript, Subscript and a link button, with no underline and no list
buttons. <sup>d</sup> <sup>td5</sup>

A save that fails shows "Please correct one error." (or "… {n} errors.")
under the form with a "Jump to next error" button, marks the failing
field, and greys out "Save" until the field is changed. A "Go to
{Field}: {message}" button for each failing field is there too, for the
keyboard and screen readers only: nothing of it shows on the page. Once
either button has been pressed, the box corrected last keeps only the
first letter typed into it ⚠ [A29](#a29). A save the server refuses
additionally shows the toast "The form was not saved because 1 error(s)
were encountered. Please correct these errors and try again."
<sup>c</sup> <sup>d</sup>

**Title & Abstract page**. The four fields below, and no others.
<sup>d</sup> <sup>td6</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Prefix** | No | Short text, multilingual. Guidance reads "Examples: A, The". Shown before the title wherever the full title is displayed. |
| **Title** | Yes | One-line rich text, multilingual. Required in the submission language once the submission has been submitted. Saving it empty is refused with "This field is required." |
| **Subtitle** | No | One-line rich text, multilingual. |
| **Abstract** | Journal/preprint server: yes unless the submission's section is set to "Do not require abstracts" [OMP2](#omp2) | Rich text, multilingual. When the section sets an abstract word count, the field shows "Word Count: {n}/{limit}". Over the limit, in any language, the counter gains a red error mark and Save is refused with "The abstract is too long. It should be {limit} words or less. It is currently {n} words long." (a line break lets one through: [A30](#a30)). <sup>td7</sup> An empty required abstract is refused with "This field is required." [A7](#a7). A press has no per-section abstract policy: the field is optional with no limit [OMP2](#omp2). |

**Metadata page**. Only the items the journal has enabled appear, in the
settings screen's order. With none enabled the page reads "No metadata
fields are currently enabled." Every item carries a hover tooltip with the
item's help text.
<sup>e</sup> <sup>td8</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Keywords**, **Subjects**, **Disciplines**, **Supporting Agencies** | No | Term lists, multilingual. Type a term and press Enter (or pick a suggestion) to add it as a chip with its own "Remove {term}" button. Suggestions are terms already on a published version in this journal for that item and language (Rule 7b). On a press with "Thema Subjects" on, Subjects also suggests Thema subject categories (Rule 7c). Any typed term is accepted, except in that Subjects field at "Only allow Thema subject categories." (Rule 7d); the keyword "0" makes the item's next save fail ⚠ [A33](#a33). <sup>n</sup> |
| **Coverage**, **Rights**, **Source**, **Type** | No | Plain text, multilingual. |
| **Data Availability Statement** | No | Rich text, multilingual, after Type. Its help text reads "A short statement describing whether or not the author(s) have made their research data available and, if so, where readers may access it." Shown to readers (Rule 15). <sup>f</sup> <sup>td8</sup> |
| **Publisher ID** | No | Plain text, single value, last on the page. Present when the journal enables publisher IDs for publications (see *Identifiers*). <sup>td8</sup> |

**Permissions & Disclosure page**. Each field arrives empty and locked
(License URL only when the journal has a default license), with a
sentence saying what the journal will fill in, and an **"Override"**
link that unlocks it for a per-item value (Rule 11). The sentence stays
once a value is saved, on a published version too ⚠ [A20](#a20). With
the interface in French, a preprint server shows the three sentences as
raw codes ⚠ [OPS3](#ops3). <sup>g</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Copyright Holder** | No | Text, multilingual. Its sentence: "Copyright will be assigned automatically to {holder} when this is published." ("… posted." on a preprint server), naming the journal's default holder (Rule 12). |
| **Copyright Year** | No | A whole number; anything else ("abcd", "20.5") is refused with "This is not a valid integer." Its sentence names the basis, not the year: "The copyright year will be set automatically based on the publication date." ("… based on the posted date." on a preprint server) or, on a journal set to issue-based copyright, "The copyright year will be set automatically when this is published in an issue." |
| **License URL** | No | Must be a web address. Anything else is refused with "This is not a valid URL." Its sentence: "The license will be set automatically to {license name} when this is published." ("… posted." on a preprint server). The name is the license's name for a Creative Commons choice, or the raw address for an "Other license URL". The sentence and the Override lock are present only when the journal has a default license. Otherwise the field is plain-editable with no sentence. Once the field holds a license, it is unlocked while the sentence still names the journal's default: after an editor's override and Save, on the same page and after a reload [A20](#a20), and on a preprint whose author chose a license while submitting ⚠ [OPS2](#ops2). |
| **Default Chapter License URL** {OMP} | No | On an Edited Volume only: the license chapters inherit unless a chapter sets its own [OMP4](#omp4). With no license on the press or the volume it is plain-editable with no description. Once the press has a default license or the volume's own License URL is saved, it arrives locked with "Override" and the sentence "The license will be set automatically to {license name} when this is published.", naming the volume's own License URL if one is saved, else the press's license (the license's name for a Creative Commons address, else the address itself). A change to the volume's License URL (set, changed or emptied) shows in this field only after the page is reloaded; until then the field keeps its lock and sentence as they were. After an override the sentence stays beside the saved address, as License URL's does [A20](#a20). Publishing fills the field when it is empty (Rule 12a). <sup>f-omp4</sup> |

## Rules & state

1. **Where the pages live.** The side menu's "Publication" group
   ("Preprint" on a preprint server) lists the pages this feature owns
   straight under its heading, in this order: **"Title & Abstract"**
   (first), **"Metadata"** and **"Permissions & Disclosure"**, which
   appears only for editorial roles with access to the Production stage
   ([→ the Publication
   tabs](U24-workflow-screen-and-stage-access.md#publication-tabs)).
   Each opens a page headed "Publication: {page}" ("Preprint: {page}" on
   a preprint server) carrying one form with a **Save** button. The
   neighbouring pages (Contributors, References, Galleys/Publication
   Formats, JATS XML, Issue/Catalog Entry/Preprint entry…) belong to
   their own features. The author view shows the same pages minus
   Permissions & Disclosure. On a preprint server the author view has no
   stage screens at all, only the Preprint pages and "Discussions".
   Someone assigned to the submission as an assistant or a Production
   editor, whose role there does not cover its current stage, finds no
   "Publication" group in the menu, and reads "You don't currently have
   access to that stage of the workflow." on the stages their role does
   not cover. <sup>a</sup> <sup>td1</sup>
   <a id="edit-gate"></a>
2. **May edit the publication: the one gate.** A person may save changes
   to a submission's metadata when one of these holds:
   - they hold a manager-level role (Journal Manager, Editor, on a
     journal or press Production editor) and are not assigned to the
     submission;
   - they are the Site Administrator, hold such a role in the journal,
     which an administrator does unless the role was ended, and are not
     assigned to the submission; <sup>td3</sup>
   - they are a participant on the submission and one of their
     assignments carries the metadata-edit permission. An assignment in
     a manager-level role always carries it. Any other new assignment
     starts from the role's setting "Permit submission metadata edit."
     (Settings › Users & Roles › Roles): on by default for Section
     Editor (Moderator), and off for a journal's Guest Editor, the
     assistant roles and, on a journal or press, for Author. The person
     adding a participant can tick or untick "Allow this person to make
     changes to the publication, such as the title, abstract, metadata
     and other publication details…" for that assignment (see *[Stage
     participants](U35-stage-participants.md)*).

   A manager-level person, or a Site Administrator, assigned to the
   submission only in another role counts as a participant: without the
   permission on that assignment, Save is greyed out for them.
   <sup>td2</sup>

   For the submission's Author one more condition applies: no version of
   the submission is published or scheduled (Rule 9).

   The gate is judged for the whole submission, not per version. An
   editorial role who may edit one version may edit them all, published
   ones included (Rule 8). An Author loses every version at once, a later
   unpublished one included. <sup>b</sup> <sup>td13</sup> The same goes
   for an Editor or Section Editor who is also the submission's Author:
   once a version is published or scheduled, Save is greyed out for them
   on every version, in the editorial view as well. <sup>td14</sup>
3. **Per version, per language.** Each publication version carries its
   own copy of every field on these pages. "All Versions", at the head
   of each page, chooses which one the pages show and save. Creating and
   choosing versions belongs to *Publish, schedule & versions*. Forms
   open in the submission language, which is the only language ever
   required. On a journal with several submission-metadata languages,
   each form carries one language bar: the submission language as a
   label, every other language as a button. A language taken off the
   journal's list stays in the bar of a version that already holds text
   in it. Pressing a button shows that language's column (Fields &
   validation), never marked required. Each multilingual box, in either
   column, carries a globe icon that says "{n}/{m} languages completed"
   when the pointer rests on it. A value typed in the other language
   saves with the form. After "Save" the column stays open on "Title &
   Abstract" and closes on "Metadata", when the page was opened from a
   stage screen, by its address or by a reload. Opened from the other of
   the two in the side menu, each does the opposite: "Metadata" keeps
   the column open and "Title & Abstract" closes it ⚠ [A40](#a40).
   Opened again, the form shows the submission language alone.
   <sup>c</sup>
4. **Saving.** Pressing **Save** writes the whole form. "Saving" and
   then "Saved" appear beside the button, and the values are the ones a
   reload shows. A failing save keeps the page open with the error
   summary (Fields & validation) and the offending fields marked. When
   the server refuses the save, "Saving" clears without "Saved"; when a
   required field is empty, the save is never sent and "Saving" does not
   show. Nothing is written either way. Every successful save adds the
   activity-log line "Submission metadata updated" (Side effects).
   <sup>c</sup>

   On an install whose database is MySQL or MariaDB, a Save on "Title &
   Abstract" pressed while a Native XML import runs waits for the import
   when it fills in a field for the first time on the newest submission of
   the install. Once that wait passes 50 seconds, the database's default
   limit on waiting, the save fails: the notice "An unexpected error has
   occurred. Please reload the page and try again." shows, with no error
   summary, and nothing is written ⚠ [A27](#a27). <sup>f-a27</sup>
5. **Title & Abstract.** The title is required in the submission
   language for any submitted submission. On a journal or preprint
   server, the abstract's requirement and word limit follow the
   submission's section ("Do not require abstracts", "Word Count"). A
   press applies neither [OMP2](#omp2). The counter "Word Count:
   {n}/{limit}" appears only when the section sets a limit. An empty
   required abstract is refused before the save is even sent (Fields &
   validation) [A7](#a7). <sup>d</sup>

   On a slow connection, when the browser has not kept the page's files
   yet, and now and then on a slow computer, the counter reads "Word
   Count: 0/{limit}" under a saved abstract until the text is changed
   ⚠ [A31](#a31). <sup>td9</sup>

   An over-limit abstract is refused on Save. One with a line break in
   it (Shift+Enter) can be a word over the limit and still be saved
   ⚠ [A30](#a30). When the text over the limit is in a language whose
   column is closed, the refusal does not say which language it means
   ⚠ [A32](#a32). <sup>td10</sup>

   {OPS} On a preprint server, "Title & Abstract" cannot be used for a
   preprint in a section that has no word limit stored. The page opens
   under an "Error" window and holds no form behind it, for the Preprint
   Server Manager, the Moderator and the Author alike; the Author, whose
   view opens on this page, meets it every time they open their preprint.
   A new server's own first section is such a section, and so is one
   edited on a 3.3 server with its "Word Count" left empty before the
   upgrade. Opening the section's "Edit" window (Settings › Server ›
   Sections) and pressing "Save", with nothing changed, stores 0, no
   limit, and the page works for every preprint of that section. A
   section made on that screen has its limit stored from the start.
   <sup>td11</sup>
6. **The Metadata page mirrors the journal's metadata setup.** Each item
   on Settings › Workflow › Submission › "Metadata" has an "Enable {item} metadata"
   switch. The Metadata page shows exactly the enabled items (Fields &
   validation), in the settings screen's order. The ask/require choice
   under each switch concerns the submission wizard only (see
   *[Submission wizard](U21-submission-wizard.md)*). {OMP} A press's
   "Thema Subjects", under Subjects on the same screen, adds no field to
   the page; it changes what Subjects suggests and accepts, on this page
   and in the wizard alike (Rules 7c, 7d). Switching an item
   off hides its field but keeps the stored values. Switching it back on
   shows them again. With nothing enabled the page reads "No metadata
   fields are currently enabled." and has no Save button. <sup>e</sup> <sup>n</sup>
   <sup>td8</sup>
7. **Term lists (keywords, subjects, disciplines, supporting agencies).**
   - **7a — adding and removing terms.** Type a term and press Enter, or
     click a suggestion: the term becomes a chip. The chip's × removes
     it. A term nobody has used before is accepted as typed, except in a
     press's Subjects limited to Thema categories (7d). A term that is
     already a chip on the field is still among its suggestions; adding
     it again shows a second identical chip until Save, and the reopened
     page shows the term once. The chips stay on the page when Save has
     gone through, except in three cases:
     - a term was added twice;
     - a Thema category was picked (7c);
     - the list holds terms in the other language and none in the
       submission language, whether they were typed just now or were
       there when the page was opened.

     Then "Saved" appears and the terms are stored, but a moment later
     the whole list is empty on the page, the terms that were there
     before included. Reloading the page brings them back. A second Save
     instead stores the empty list and deletes them all, on a published
     item too. With two submission languages the submission language's
     terms stay on the page, and it is the other language's terms of that
     list that go, even when its column was never opened. Nothing on the
     page says so. <sup>e</sup> <sup>n</sup> <sup>td12</sup>
   - **7b — suggestions.** Typing in the field shows suggestions: terms
     already recorded for the same item and language on a published
     version in this journal, and in a press's Subjects with "Thema
     Subjects" on, Thema categories as well (7c). The first entry of the
     list is the typed text itself, in every app, so a suggestion is an
     entry below it; a press's Subjects at "Only allow Thema subject
     categories." is the one exception (7d). A suggestion identical to
     the typed text is not listed again: a term typed in full shows
     once, as the typed text, whether or not it is offered. A term on a
     submission that is not published (still in the workflow, scheduled,
     declined, or unpublished again) is not offered, and neither is
     another journal's term. The Author is offered the same list in the
     submission wizard: for Keywords on its "Details" step, for the
     other term lists on "For the Editors" ("For Readers" on a preprint
     server). The list is fetched as you type, so a term is offered on
     other submissions as soon as the version carrying it is published,
     without reloading the page. Emptying the field closes the list
     ⚠ [A23](#a23). <sup>e</sup> <sup>n</sup>
   - **7c — Thema categories** {OMP}. Thema is a subject
     classification for books: each category has a code ("FJH") and a
     heading ("Historical adventure fiction"). With the press's "Thema
     Subjects" on (Settings), at either of its choices, Subjects
     changes: <sup>n</sup>
     - its help text reads "Select the Thema subject categories that
       best describe the subject and scope of the book. The first
       category listed is treated as the main subject. Do not assign a
       category together with one of its parent categories."; <sup>n</sup>
     - the list adds, after the press's own published terms, up to 30
       categories whose code or heading contains the typed text, upper
       or lower case ("FJH" and "fjh" list "Historical adventure
       fiction", then two categories whose codes end in FJH). Each
       category entry shows its heading, its code and the word "thema".
       Headings follow the column's language: the French column lists
       "Fictions et romans d’aventures historiques" for FJH; <sup>n</sup>
     - clicking a category makes a chip of its heading, and Save keeps
       its code with it. Reload the page before saving again: a second
       Save on the same page deletes the list (7a), unless the category
       was already on one of the press's published books. A category
       whose heading is typed in full is not listed ⚠ [OMP6](#omp6);
       <sup>n</sup>
     - Save on "Metadata" is refused, with the toast of Fields &
       validation, when a category sits beside one of its broader
       parents ("Adventure / action fiction" beside "Historical
       adventure fiction"). Subjects then shows "Do not assign a Thema
       category together with one of its broader parent categories (FJ
       and FJH). Keep only the more specific category.", and nothing is
       saved. <sup>n</sup>

     At "Allow free-text …" the typed text stays the first entry, so
     Enter keeps it as free text, a typed code included ("FJM" and Enter
     make a chip "FJM" saved with no code); a category is added by
     clicking it. Turned off again, "Thema Subjects" leaves the press's
     published categories offered as published terms, with code and
     "thema"; a click keeps the code (third bullet). <sup>n</sup>
   - **7d — Only Thema categories** {OMP}. At "Only allow Thema subject
     categories.": <sup>n</sup>
     - the help text adds "Only Thema subject categories can be
       selected. Free-text subjects are not allowed."; <sup>n</sup>
     - the list holds categories only: no typed-text entry, and none of
       the press's published free-text terms ("tidal" lists only
       "Coastal wetlands / tidal flats / mudflats"); <sup>n</sup>
     - Enter adds the list's first category, not the typed text
       ("adventure" adds "Performing arts genres: Action, adventure,
       crime and thrillers"; "FJM" adds "War, combat and military
       adventure fiction"). Text no category matches opens no list:
       Enter adds nothing and empties the box, and nothing on the page
       says why beyond the help text; <sup>n</sup>
     - a free-text chip saved earlier, while free text was allowed,
       shows with no mark until Save, which is refused as in 7c with
       "This press only accepts subjects from the Thema subject
       classification. Remove these free-text subjects or replace them
       with Thema subject categories: {term}." under Subjects. Removing
       the chip lets Save through. <sup>n</sup>

     In the wizard's "For the Editors" step the field lists and adds as
     on the Metadata page, but "Continue" refuses neither a category
     beside its parent nor a free-text chip. The "Review" step then
     shows the refusal's sentence above Subjects, with "There are one
     or more problems that need to be fixed before you can submit.
     Please review the information below and make the requested
     changes.", and Submit stays disabled until the offending chip is
     removed ([→ submit gates](U21-submission-wizard.md#submit-gates)).
     <sup>n</sup>
8. **A published version warns editors, and stays editable.** On every
   Publication page of a published version, an editorial role sees the
   banner "Warning: This version has been published. Editing it may
   impact the published content." The forms stay editable for whoever
   may edit the publication (Rule 2), and a save changes what readers
   see at once. <sup>j</sup>
9. **A published or scheduled version locks the Author out.** While any
   version of the submission is published or scheduled, every version is
   read-only for the Author (Rule 10), one that an editor has created
   since included. A published version shows the Author the banner "This
   version has been published and can not be edited." ("This version has
   been posted and can not be edited." on a preprint server, which shows
   a raw code in its place when the interface is in French
   [OPS3](#ops3)). <sup>td31</sup> A scheduled version and an unpublished one show no
   banner, just the disabled Save. <sup>j</sup> <sup>td13</sup>

   Publishing also unticks the Author's assignment permission (Rule 2),
   and so does scheduling. After "Unpublish" ("Unpost") or "Unschedule"
   the Author's pages therefore stay read-only, with nothing saying why,
   until the Journal Manager or an Editor ticks the permission again
   ⚠ [A4](#a4). On a journal or press this takes something away only
   where somebody had ticked the box; on a preprint server it is ticked
   to begin with ([→ Publish, schedule & versions, Rule
   8a](U49-publish-schedule-and-versions.md)). <sup>j</sup> <sup>td15</sup>
10. **Read-only presentation.** A viewer who may not edit the
    publication gets the same pages with the Save button present but
    disabled. The fields still look editable ⚠ [A8](#a8). Nothing they
    type is saved. Opening another Publication page or address drops an
    unsaved edit without any prompt, on an editable page too. So does
    opening a stage in the side menu, choosing another version in "All
    Versions", closing the workflow panel, reloading the page,
    publishing, "Unpublish" ("Unpost" on a preprint server), confirming
    a language change (Rule 13), and "Create New Version", whose new
    version does not have the text either. Closing the publish window,
    answering "No" to the new version, or pressing "Cancel" in the
    language panel leaves the text in its field. <sup>c</sup>
    <sup>td16</sup>
11. **Permissions & Disclosure: defaults and overrides.** Copyright
    Holder and Copyright Year arrive locked, each with a sentence saying
    what will be filled in and an **"Override"** link. License URL is
    locked the same way only when the journal has a default license.
    "Override" unlocks the field for a per-item value, which Save keeps.
    Once a field holds a value, it opens unlocked on later visits.
    Clearing it and saving returns it to automatic (Rule 12); the field
    shows the lock and "Override" again after a reload. <sup>g</sup>
12. **Publishing fills the empty permission fields from the defaults.**
    - **12a — when, and which fields.** When a version is published (not
      merely scheduled), each of the three fields still empty is filled
      once; a scheduled version is filled when it goes live. A field
      already holding a value is never overwritten, so an override
      entered before publishing is what readers see (Rule 15). A holder
      with text in any one language counts as filled ⚠ [A36](#a36). On a
      press's Edited Volume, an empty Default Chapter License URL is
      filled too, with the volume's License URL, and every chapter with
      no License URL of its own takes the Default Chapter License URL.
      The publish step itself belongs to *Publish, schedule & versions*.
      <sup>h</sup> <sup>f-omp7</sup>
    - **12b — Copyright Holder** comes from Settings › Distribution ›
      License: with "Author", the contributors' names as one string,
      with their contributor role in parentheses, "Alice Probe (Author)"
      ⚠ [A11](#a11); with "Journal", or no choice saved yet, the
      journal's name; with "Custom copyright statement", the custom
      text, even when it is empty ⚠ [A12](#a12). The sentence of the
      locked field announces the same beforehand (Fields & validation).

      Contributors who follow each other in the same role share one
      label, commas between their names, and a semicolon stands where
      the role changes: "Alice Probe, Ben Probe (Author); Cleo Probe
      (Translator)". A role whose "Show role title in contributor list"
      box is unticked (Settings › Users & Roles › Roles; ticked at
      install) gets no label. The role is written in the language the
      person who publishes or resets has the interface in, whatever the
      item's language ⚠ [A35](#a35); the sentence of the locked field
      has it in the language the page is read in. <sup>td17</sup>

      With "Author" the name is stored in the journal's primary language
      only. The page of an item submitted in another language still
      names the holder. But its metadata for search engines
      ([→ Search-engine
      metadata](U20-search-engine-metadata-and-analytics.md)) has no
      copyright line ("DC.Rights" gives the license alone; journal and
      press); the MARC21 record a journal gives harvesters
      ([→ OAI-PMH](U19-oai-pmh.md#marc)) reads "Copyright (c) 2026"
      with no name, and the PubMed file a journal exports
      ([→ Import & export](U63-import-export.md), Rule 31a) has no
      copyright line ⚠ [A42](#a42). After publishing, such an item's Copyright Holder
      ("Permissions & Disclosure") is empty and open in the item's
      language; the name stands in the primary language's column.
      <sup>td18</sup>
    - **12c — Copyright Year** comes from the item's publication date.
      On a journal set to "Use the issue's publication date" it comes
      from its issue's date instead (an issue published with no date
      typed takes that day's date). <sup>td19</sup>
    - **12d — License URL** comes from the journal's default license,
      and is left empty when the journal has none. <sup>h</sup>
13. **Change Submission Language.**
    - **13a — the readout and the button.** Every stage screen shows
      "Current Submission Language: {language}" and nothing after it.
      For editorial roles, every Publication page shows the same
      readout. While the submission has exactly one version and is not
      published, a **"Change"** button follows it, offered to those the
      Actors table names, on a journal with one submission language too.
      Once a second version exists or the item is published, the button
      AND the readout leave the Publication pages together, while the
      stage screens keep the readout ⚠ [A6](#a6). Both are back once the
      only version is unpublished. <sup>td20</sup> A scheduled item
      ("Status: Scheduled") keeps both, and a change is accepted
      ⚠ [A5](#a5). <sup>td21</sup> The Author's pages never show the
      button, and their Publication pages show no readout (their stage
      screens do). On a preprint server the Author has no stage screen
      and sees no readout anywhere. <sup>i</sup>
    - **13b — the panel.** Change opens the side panel "Change
      Submission Language For", subtitled with the item's title. It
      holds the required radio list **Submission Language** (the
      journal's submission languages plus the current one, described
      "This is the primary submission language. Changing this will have
      effects on the submission and the metadata entered") and the
      buttons **Cancel** / **Confirm**. With one submission language the
      panel lists that one alone. With the current language selected
      there is nothing else, and Confirm reloads the page and changes
      nothing. Picking a different language reveals, in bold, "Before
      changing the submission language, ensure you have filled out the
      following metadata fields to maintain system integrity. Also, note
      that contributor information and file names will be copied from
      previously entered information." This is followed by **Title**
      (required; "Enter submission title here in {language}. You can
      format your title as needed") and, where the section requires
      abstracts, **Abstract**. The Abstract is marked required and
      enforced ("This field is required.") although its description
      reads "Including the abstract in {language} is recommended. This
      helps ensure that the content is accessible" ⚠ [A14](#a14). A
      section's "Word Count" applies here too: the box counts ("Word
      Count: 9/5"), and Confirm refuses a longer abstract. The reason,
      "The abstract is too long. It should be 5 words or less. It is
      currently 9 words long.", does not show under Abstract or anywhere
      else on the panel: only the "Go to Abstract: …" button, there for
      the keyboard and screen readers (Fields & validation), carries it
      ⚠ [A41](#a41). A press asks for the title only. Each box
      is pre-filled with any text already stored in the chosen language,
      and Confirm refuses an empty required box. Both are dependable
      only once the freshly opened panel has finished its background
      loading ⚠ [A15](#a15), and a typed title is kept only once the
      Title box has loaded: clicked into, it shows a "Formatting" button
      ⚠ [A22](#a22). <sup>i</sup>
    - **13c — Confirm and Cancel.** **Confirm** stores the title (and
      abstract) in the new language and makes it the submission
      language. It copies each file's name and each affiliation's name
      into the new language where it had none. A contributor's given,
      family and preferred names are copied together, for each
      contributor without a given name in the new language
      ⚠ [A34](#a34). It then reloads the workflow screen on the same
      Publication page, now in the new language, with the old language's
      copy behind the language bar (Rule 3). **Cancel**, the panel's
      "Close" and Escape (with the caret outside Title and Abstract)
      close it without a question and change nothing. A change the
      journal refuses (the item gained a second version or was published
      meanwhile) shows the toast "You can not change language of this
      submission because it already has more than one publication
      version or a published publication." and leaves the panel open
      with its values. A Confirm from an assistant whose assignment
      carries the metadata-edit permission (Actors) fails instead: the
      toast "An unexpected error has occurred. Please reload the page
      and try again." appears, the panel stays open with its values, and
      the language is unchanged [A19](#a19). <sup>i</sup> <sup>td4</sup>
14. **Reset permissions (Tools › Permissions).**
    - **14a — the tab and its question.** The Tools page's "Permissions"
      tab shows "Reset Article Permissions" ("Reset Monograph
      Permissions" on a press, "Reset Preprint Permissions" on a
      preprint server) with a caution paragraph and a button of the same
      name. The button opens the browser's own OK/Cancel box asking "Are
      you sure you wish to reset permissions data for all articles? This
      action can not be undone." ("… for all preprints? …" on a preprint
      server; the press's wording is older and milder ⚠ [OMP3](#omp3)).
      Cancel sends nothing, but leaves the button greyed until the page
      is reloaded or the "Permissions" tab is opened again
      ("Import/Export", then "Permissions") ⚠ [A13](#a13). <sup>k</sup>
    - **14b — what OK writes.** OK overwrites Copyright Year, Copyright
      Holder and License URL on every version of every submission in the
      journal, unpublished, declined and not yet submitted ones included
      ⚠ [A3](#a3). The values are the defaults of Rule 12, worked out
      once per submission, from its latest published version (or, with
      none, its latest), and written on all its versions ⚠ [A37](#a37).
      Per-item overrides are lost, and there is no undo. An empty
      default empties the item: with no default license the reset
      removes a stored License URL, and with "Custom copyright
      statement" left empty it removes the holder ([A12](#a12)). On a
      press it does not touch Default Chapter License URL or the
      chapters' licenses ⚠ [OMP7](#omp7). It then shows "Article
      permissions were successfully reset." ("Monograph permissions were
      successfully reset." on a press, "Preprint permissions were
      successfully reset." on a preprint server). <sup>k</sup>
    - **14c — the year it writes.** On a journal set to the article's
      publication date, and on a preprint server, an item with no
      publication date, a scheduled article included, receives the year
      1970 ⚠ [A2](#a2); one that carries a date gets that date's year, a
      scheduled preprint the year it is scheduled for. On a journal set
      to the issue's publication date, an item in an issue published
      with a date receives that issue's year, also when the item was
      unpublished again; every other item receives the current year. A
      press gives the year of the item's publication date, a scheduled
      one included, or the current year when it has none.
      <sup>td22</sup>
    - **14d — a holder missing in one language.** A holder that has no
      text in one of the journal's languages leaves that language as it
      was: "Author", which is written in the journal's primary language
      only, and a "Custom copyright statement" typed in some of the
      languages. The item's page in the other language then goes on
      naming the old holder after the reset. <sup>td23</sup>
15. **What readers see.** On a published item's landing page:
    - **15a** — a **"License"** block appears when the item has a
      License URL or the journal has License Terms. What it holds
      depends on the License URL: <sup>l</sup>
      - a Creative Commons license: "Copyright (c) {year} {holder}"
        (when a holder is set; with no Copyright Year the line stands
        without one) and the Creative Commons badge with its sentence
        "This work is licensed under a Creative Commons … License." An
        address counts as one when it begins with one of the six 4.0
        licenses the License setting offers, or the same six in version
        3.0. "http://", "www." and anything after the version number
        make no difference, so a national 3.0 license is shown as the
        general one ⚠ [A39](#a39);
      - any other License URL, an older Creative Commons license (2.0,
        2.5) or CC0 included: a link to that address labelled with the
        same copyright line, or "License" when no holder is set;
      - no License URL: the heading and the License Terms alone.

      The journal's License Terms text follows in every case. The badge
      is loaded from outside websites at every view (Creative Commons'
      own at the first view in a browser, the one it passes on to at
      each), and shows as a broken image where they cannot be reached
      ⚠ [A24](#a24).

      On a press the copyright line stands by itself above the block,
      shown whenever year and holder are both set, even with no license.
      The block carries only the badge or link (always labelled
      "License") and the terms [OMP1](#omp1). With terms but no License
      URL, the press's block shows a "License" link that leads nowhere
      ⚠ [OMP5](#omp5).
    - **15b** — a **"Data Availability Statement"** block appears when
      that field is filled, and not otherwise, above the License block.
      <sup>td24</sup>
    - **15c — whose language.** License Terms and the statement follow
      the page's language. One stored in another language only is shown
      in that language, under a heading in the page's own. So a
      statement emptied in English while a French one stands keeps the
      block on the English page, with the French text. <sup>l</sup>
    - **15d — whose values.** License URL, holder and year are those of
      the version shown: an older version's page keeps its own, and a
      default license changed later changes no published item. License
      Terms are the journal's current text, so a change to them shows at
      once on every published item, older versions' pages included.
      <sup>l</sup>
    - **15e — a chapter's page** {OMP}. On the page of a chapter with
      "Chapter Page" ticked, the copyright line is the volume's and the
      "License" block shows the chapter's own license, badge or link. A
      chapter without one shows the volume's, and with neither there is
      no block, whatever the License Terms. License Terms and the data
      availability statement are on the book's page only. <sup>l</sup>

    The display of keywords and abstract on the same page belongs to *Article
    landing page & reading* (press: *Catalog book page*). <sup>l</sup>
16. **The data availability statement.** With "Enable data availability
    statement metadata" ticked (Settings), the **Data Availability
    Statement** field sits on the "Metadata" page, with the items of Rule
    6; it has no page of its own in the side menu. Disabling it removes
    the field but keeps the stored text, which readers continue to see
    (Rule 15). <sup>f</sup> <sup>td25</sup>

## Side effects

- Every successful save on any of these pages, and each version the
  reset tool touches, adds one activity-log line "Submission metadata
  updated", attributed to the saving user. "Create New Version" adds one
  as well, beside "A new version was created." When Login As is active,
  the line names the person signed in, and nothing on it tells whose
  account they were acting as ([Submission activity log &
  notes](U38-submission-activity-log-and-notes.md), its Rule 4b). No
  email or notification is sent. <sup>c</sup> <sup>td26</sup>
- Publishing a version fills its empty permission fields (Rule 12). The
  fill is part of the publish action and shows up on the Permissions &
  Disclosure page afterwards. <sup>h</sup>
- Publishing or scheduling a version unticks the Author's metadata-edit
  permission (Rule 9). <sup>j</sup> <sup>td15</sup>
- Changing the submission language writes the copied contributor names,
  file names and affiliation names into the new language (Rule 13c). The
  Activity Log gets "Submission metadata updated" and, for each file,
  "The metadata for file "{name}" was edited by {username}."
  <sup>i</sup>
- Reset permissions shows the success toast to the person who ran it and
  nothing to anyone else. <sup>k</sup>
- Publication metadata travels outward with the item (DOI registration,
  export, the published page) through the features that own those
  surfaces. This feature only edits it. The data availability statement
  is the exception: readers see it on the item's page, and neither that
  page's metadata for search engines nor the Native XML export carries
  it; on a journal and a preprint server, neither does the OAI-PMH
  record or the Crossref file. <sup>l</sup>

## Settings that modify behavior

- **Settings › Workflow › Submission › "Metadata"**: one section per
  item. This feature's items are Keywords, Subjects, Disciplines,
  Supporting Agencies, Coverage, Rights, Source, Type and Data
  Availability Statement. The screen also carries other features'
  sections (Competing Interests, References, Categories). The "Enable
  {item} metadata" box makes the field appear on the Metadata page
  (Rules 6, 16). Of these a new journal or preprint server has Keywords
  alone ticked, at "Ask the author…"; a new press has Type ticked as
  well, at "Do not request…". The radio under it ("Do not request… / Ask
  the author… / Require the author…") governs the wizard only. The same
  screen also holds "Publisher ID" in every app: one box per kind of
  object, "Enable for Publications" ("Enable for Monographs" on a press,
  "Enable for Preprints" on a preprint server) being the one that
  produces the Publisher ID field. How the tab itself handles its boxes,
  their choices and unsaved changes is [Submission intake
  configuration](U58-submission-intake-configuration.md)'s (its Rules 2
  and 10): an item unticked and ticked again starts at "Do not request
  …", whatever was saved. <sup>m</sup> <sup>td27</sup>
- **"Thema Subjects"** {OMP} (Settings › Workflow › Submission ›
  "Metadata", under a ticked "Enable subject metadata"; unticked on a new
  press): ticked, it offers "Allow free-text subjects alongside Thema
  subject categories." (selected at a fresh tick) and "Only allow Thema
  subject categories.". Either choice adds Thema categories to Subjects
  (Rule 7c); the second also refuses free text (Rule 7d), on the
  Metadata page and in the wizard alike. The option's own behavior on
  the tab is
  [Submission intake configuration](U58-submission-intake-configuration.md)'s
  (its Rules 10a and 11a). <sup>n</sup>
- **Settings › Distribution › License**: "Copyright Holder" (Author /
  Journal / Custom copyright statement, with the "Copyright statement"
  text for the last, accepted even when left empty [A12](#a12)),
  "License" (the six Creative Commons 4.0 licenses or "Other license
  URL" with an address, in a box a screen reader announces without a
  name ⚠ [A26](#a26), and which the Tab key alone switches the choice to
  ⚠ [A38](#a38)), "License Terms" (rich text shown to readers, Rule 15,
  in which Bold or Italic pressed after a typed space sends all but the
  first letter of the next word to the start of the box ⚠ [A25](#a25)),
  and, journal only, the "Copyright Year" basis ("Use the issue's
  publication date", the default / "Use the article's publication
  date"). A fresh journal has no holder chosen (Rule 12 then names the
  journal) and shows "Other license URL" selected with an empty address,
  which means "no default license". An address without its opening
  "https://" ("example.org/license") is refused on Save with "This is
  not a valid URL." and nothing is saved; an empty box is accepted.
  These feed Rules 11, 12 and 14. A change left unsaved on the tab is
  gone without a question once another page is opened from the side
  menu, as on every Settings page ([Journal identity & about
  pages](U07-journal-identity-and-about-pages.md), its Rule 5).
  <sup>m</sup>
- **Sections › Word Count / "Do not require abstracts"** (journal,
  preprint server): the abstract policy of Rule 5. On a preprint server a
  section whose "Word Count" was never saved stops the page from opening
  (Rule 5).
- **Roles › "Permit submission metadata edit."** per role, and the
  per-participant "Allow this person to make changes to the
  publication…" checkbox: the assignment side of Rule 2. Changing the
  role's box rewrites the permission on every existing assignment in that
  role ([Stage participants](U35-stage-participants.md), its Settings).
- **Roles › "Show role title in contributor list"** per role: whether an
  automatic "Author" copyright holder names the role (Rule 12).
  <sup>td17</sup>
- **Submission languages** (Settings › Website › Setup › "Languages"): a
  language ticked under "Metadata" is added to the language bar (Rule
  3); one ticked under "Submissions" is added to the choices in Change
  Submission Language (Rule 13). <sup>i</sup>

## Cross-feature interactions

- *[Submission wizard](U21-submission-wizard.md)*: the wizard owns its
  steps, which fields it asks for and which block submitting. This spec
  owns the fields' meaning, the journal settings that enable them, and
  every edit after the wizard. The wizard's Details step is a slice of the
  Title & Abstract page (no prefix or subtitle) plus keywords. Its "For
  the Editors" step ("For Readers" on a preprint server) is the Metadata
  page's other asked and required items, the data availability statement
  among them. On a preprint server its License
  section sets the License URL of Rule 11 before posting.
  <sup>td28</sup>
- *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md#stage-access)*:
  owns which roles reach the workflow screen, its stages and the Publication
  area ([→ the Publication tabs](U24-workflow-screen-and-stage-access.md#publication-tabs)).
  This spec's Actors rows start from that access.
- [Stage participants](U35-stage-participants.md): owns the participant
  assignment and its "Allow this person to make changes to the publication…"
  checkbox that Rule 2 reads and Rule 9 unticks.
- *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*:
  owns publishing, scheduling, unpublishing and versions. A journal's
  article is always published in an issue: one put in an issue not yet
  published is scheduled, and goes live with it. A book or a preprint is
  scheduled by a future "Date Published" or "Date Posted". This spec owns
  the edit locks those states impose (Rules 8–9), the permission-field
  fill that publishing performs (Rule 12) and the language-change
  restriction (Rule 13).
- [Issues](U50-issues.md): owns issues and their publication date, which
  Rule 12 reads on a journal set to the issue's date.
- [Contributors & affiliations](U41-contributors-and-affiliations.md),
  [Citations & references](U42-citations-and-references.md),
  [Galleys](U46-galleys.md), [Catalog management](U70-catalog-management.md):
  sibling Publication-area pages that reuse the edit gate of Rule 2
  ([→ edit gate](#edit-gate)) and the published-version banners of Rules 8–9.
- *Identifiers*: on a journal or press with an identifier plugin on, the
  "Publication" group lists an "Identifiers" page for that plugin's
  identifiers. The publisher ID is not on it but on this feature's
  Metadata page, and DOIs are managed on the dashboard's "DOIs" page.
  <sup>td29</sup>
- [ONIX metadata export](U74-onix-metadata-export.md) {OMP}: owns the
  press's ONIX export, which carries the Thema categories a book's
  Subjects hold, whether "Thema Subjects" is on or not (Rule 7c).
- [Import & export](U63-import-export.md): owns the Tools page and its tab bar.
  The Permissions tab's content is Rule 14. Its Native XML import can hold
  up a Save while it runs (Rule 4).
- [Article landing page & reading](U13-article-landing-page-and-reading.md)
  (press counterpart *Catalog book page*): owns the landing page. The License
  and Data Availability Statement blocks on it are described
  here (Rule 15) as this feature's reader surface.

## Canonical scenarios

Scenarios 1, 3, 4 and 12 run on the seeded journal or press with ready
accounts and scratch submissions; scenario 12's manager and administrator
assigned in another role, and every other scenario, run on a scratch journal
with throwaway accounts. On a preprint server every scenario runs on a
scratch one. Each scenario's accounts, seeding and the mail catcher's address
are in its footnote.

1. **Edit the title and abstract**

   Given: Journal Manager, on the seeded journal, with a submitted,
   unpublished scratch submission, on a preprint server in a section whose
   "Word Count" has been saved (Rule 5).

   - **"Title & Abstract"**: open the submission's workflow, then the
     Publication area, then "Title & Abstract": the page is headed
     "Publication: Title & Abstract" ("Preprint: Title & Abstract" on a
     preprint server) and shows Prefix (with "Examples: A, The"), Title,
     Subtitle and Abstract, filled with what the author entered (Rule 1;
     Fields).
   - **The save**: type "The" as Prefix and "A field note" as Subtitle,
     make one word of the Title italic (click into the Title, open
     "Formatting", pick Italic), replace the Abstract with "Revised
     abstract." and press Save: "Saved" appears beside the button
     (Rule 4).
   - **An empty Title**: clear the Title and press Save again: "This field
     is required." appears under Title and "Please correct one error."
     under the form, with a "Jump to next error" button, not to be pressed
     here (⚠ [A29](#a29)); "Save" is greyed out, and nothing is saved
     (Rules 4, 5; Fields).
   - **An empty Abstract**: type the title in again: "Save" can be pressed
     once more. Clear the Abstract and press Save: on a journal or preprint
     server "This field is required." appears under Abstract, the save not
     even sent; on a press "Saved" appears, the press applying no abstract
     requirement [OMP2](#omp2) (Rule 5; Fields).
   - **After a reload**: type "Revised abstract." as Abstract again, make
     the same word of the Title italic, press Save and reload the page:
     prefix, subtitle, italic title and abstract are as saved (Rule 4).
   - **The dashboard and the log**: the submission's title in the dashboard
     list reads with the new prefix, and the Activity Log shows a new
     "Submission metadata updated" line (Fields; Side effects).
   - **The mailbox**: no email has arrived for the submission's Author
     from the save (Side effects).
   - **Control**: the refused saves wrote nothing: the Activity Log gained
     one "Submission metadata updated" line per "Saved" and none for a
     refusal (Rule 4; Side effects). <sup>s1</sup>

2. **The Metadata page follows the journal's setup**

   Given: Journal Manager, on a scratch journal whose "Metadata" settings
   nobody has changed, with a scratch submission; on a journal or preprint
   server the submission's section sets a "Word Count" of 50, and a second
   scratch submission sits in a section set to "Do not require abstracts";
   the journal also holds a published submission with the keyword "tidal
   mixing", an unpublished one with "tidal pools" and a scheduled one with
   "tidal ebb" (on a journal, in an issue not yet published), and a second
   scratch journal holds a published submission with "tidal bores".

   - **Nothing enabled**: on Settings › Workflow › Submission › "Metadata" untick every
     "Enable … metadata" box and save: the submission's "Metadata" page
     now reads "No metadata fields are currently enabled." with no Save
     button (Rule 6).
   - **Two items enabled**: enable Keywords and Coverage: the page shows
     exactly Keywords and Coverage (Rule 6).
   - **Keywords**: type "ocean acidification" in Keywords and press Enter:
     a chip appears with a "Remove ocean acidification" button; press it
     and the chip goes; add it again, then "benthic flux", a term nobody
     has used before: both become chips; Save and reload: both chips are
     there (Rule 7a; Fields).
   - **Keyword suggestions**: type "tidal" in Keywords without pressing
     Enter: the list under the field opens with "tidal" and offers "tidal
     mixing" below it, the published submission's term, and none of "tidal
     pools" (the unpublished submission's), "tidal ebb" (the scheduled
     one's) and "tidal bores" (the other journal's); clear the field and
     type "tidal mixing" in full: the list holds "tidal mixing" once, as
     the typed text; clear the field (Rule 7b).
   - **The scheduled term goes live** {OJS}: leave the page open and, in a
     second window, publish the scheduled article's issue. Back on the
     page, not reloaded, type "tidal" again: the list now offers "tidal
     ebb" as well; clear the field (Rule 7b).
   - **Coverage off and on**: type "Pacific, 2020s" in Coverage and Save;
     disable Coverage on the settings screen, then re-enable it: the value
     is back (Rule 6).
   - **Publisher ID**: on the same screen tick the box under "Publisher
     ID" that enables it for publications ("Enable for Publications" on a
     journal, "Enable for Monographs" on a press, "Enable for Preprints"
     on a preprint server) and save: the "Metadata" page also shows
     "Publisher ID", last on the page (Fields; Settings).
   - **Over the word limit** {OJS OPS}: on the first submission's "Title &
     Abstract" the Abstract shows "Word Count: {n}/50"; replace it with
     the word "over" 51 times: the counter gains a red error mark; press
     Save: the save is refused with "The abstract is too long. It should
     be 50 words or less. It is currently 51 words long." and nothing is
     saved (Rule 5; Fields).
   - **No abstract required** {OJS OPS}: on the second submission's "Title
     & Abstract" clear the Abstract and press Save: "Saved" (Rule 5;
     Fields).
   - **Control**: before the first untick the settings screen had, of
     this feature's items, Keywords alone ticked, at "Ask the author…",
     and on a press Type as well, at "Do not request…" (Settings);
     "Enable references metadata", another feature's box, was ticked too.
     The "Metadata" page showed "Keywords" with a Save button (Rule 6).
     <sup>s2</sup>

3. **The Author before and after publication**

   Given: Author and Journal Manager, on the seeded journal, with the
   Author's own scratch submission in Production, on a preprint server in a
   section whose "Word Count" has been saved (Rule 5); on a journal, a
   published issue, a scratch issue not yet published, and a second scratch
   submission of the same Author in Production.

   - **The author view**: Author: open your own submission's Publication
     area: it lists "Title & Abstract" and "Metadata" and no "Permissions &
     Disclosure", in every app (Rule 1; Actors row 2); open "Title &
     Abstract": on a journal or press the fields are shown but Save is
     disabled, and nothing typed persists on reload; on a preprint server
     Save is offered, and pressed on the page as it stands it shows
     "Saved" beside the button [OPS1](#ops1) (Rules 2, 10).
   - **An unsaved edit**: type "The" as Prefix, open "Metadata" and come
     back to "Title & Abstract": no prompt appeared and Prefix is empty
     (Rule 10).
   - **Publishing**: Journal Manager: publish the submission, on a journal
     into the published issue; its header reads "Status: Published"
     ("Posted" on a preprint server) (Rule 9).
   - **The published version**: Author: the published version's Title &
     Abstract shows "This version has been published and can not be
     edited." ("… has been posted and can not be edited." on a preprint
     server) and Save is disabled, on a preprint server too (Rule 9).
   - **The permission**: Journal Manager: on a stage screen's Participants
     panel open the Author's "Edit Assignment", tick "Allow this person to
     make changes to the publication…", which publishing unticks (⚠
     [A4](#a4)), and press OK. Author: the published version is still
     read-only, with its banner (Rules 2, 9).
   - **A new version**: Journal Manager: on the Publication area press
     "Create New Version" and answer "Yes": the Activity Log gains "A new
     version was created." and "Submission metadata updated" (Side
     effects). Author: choose the new version in "All Versions": its Title
     & Abstract shows no banner, and Save is disabled here as well; type
     "The" as Prefix and reload: Prefix is empty (Rules 9, 10).
   - **Each version's own copy**: Journal Manager: on the new version type
     "The" as Prefix and press Save: "Saved"; choose the published version
     in "All Versions": its Prefix is still empty (Rule 3).
   - **After an unpublish**: Journal Manager: "Unpublish" ("Unpost" on a
     preprint server) the published version. Author: the new version's
     Title & Abstract now offers Save; type "A field note" as Subtitle and
     press Save: "Saved", and after a reload Subtitle reads "A field note"
     (Rules 2, 9).
   - **A scheduled article** {OJS}: Journal Manager: on the second
     submission press "Schedule For Publication", pick the issue not yet
     published, press "Save" and confirm: its header reads "Status:
     Scheduled"; then tick the Author's permission as before (⚠
     [A4](#a4)). Author: its Title & Abstract has Save disabled, with no
     banner at all (Rule 9).
   - **The scheduled article's permission fields** {OJS}: Journal Manager:
     its "Permissions & Disclosure" shows Copyright Holder and Copyright
     Year still locked and empty, each with its sentence, and License URL
     empty, the seeded journal having no default license: scheduling fills
     nothing (Rules 11, 12a).
   - **Control**: before the unpublish, the Journal Manager's Title &
     Abstract on the published version stays editable, with the banner
     "Warning: This version has been published. Editing it may impact the
     published content." (Rule 8). <sup>s3</sup>

4. **Editing a published version**

   Given: Journal Manager, on the seeded journal, with a published scratch
   submission that has no subtitle, on a preprint server in a section whose
   "Word Count" has been saved (Rule 5).

   - **The banner**: every Publication page shows "Warning: This version
     has been published. Editing it may impact the published content."
     (Rule 8).
   - **The save**: replace the Abstract on Title & Abstract with "Abstract
     after publication." and press Save: "Saved" (Rules 4, 8).
   - **The reader's page**: open the item's landing page as a reader: the
     new abstract is shown (Rule 8).
   - **"No" to a new version**: on Title & Abstract type "Unsaved" as
     Subtitle and do not save; press "Create New Version" and answer "No":
     Subtitle still reads "Unsaved" (Rule 10).
   - **Unpublishing over an unsaved edit**: press "Unpublish" ("Unpost" on
     a preprint server) and confirm: nothing asks about the unsaved text,
     and Subtitle is empty (Rule 10).
   - **The publish window closed**: type "Unsaved" as Subtitle again, open
     the publish window ("Schedule For Publication" on a journal, "Publish"
     on a press, "Post" on a preprint server) and close it without
     publishing: Subtitle still reads "Unsaved" (Rule 10).
   - **A stage opened**: open "Production" in the side menu, then "Title &
     Abstract" again: no prompt appeared and Subtitle is empty (Rule 10).
   - **Control**: before the save the landing page showed the abstract as
     submitted (Rule 8). <sup>s4</sup>

5. **Copyright and license: defaults, override, publish**

   Given: Journal Manager, on a scratch journal whose Settings ›
   Distribution › License holds Copyright Holder "Author", the "CC
   Attribution 4.0" license and the License Terms "Reuse with credit.", with
   an unpublished scratch submission in Production and, on a journal, an
   issue published this year; a second scratch journal with no default
   license and no terms, with a published scratch submission.

   - **The locked fields**: open the submission's "Permissions &
     Disclosure": Copyright Holder is locked with "Copyright will be
     assigned automatically to {contributor name} (Author) when this is
     published." ("… posted." on a preprint server; the role label is part
     of the string, [A11](#a11)) and an "Override" link; Copyright Year is
     locked with its sentence, "The copyright year will be set
     automatically when this is published in an issue." on a journal, "…
     based on the publication date." on a press, "… based on the posted
     date." on a preprint server; License URL is locked with "The license
     will be set automatically to CC Attribution 4.0 when this is
     published." ("… posted.") (Rule 11; Fields).
   - **The override**: press Override under Copyright Holder, type
     "Example Society", Save: "Saved" (Rule 11).
   - **A refused License URL**: press Override under License URL, type
     "licence" and press Save: "This is not a valid URL." appears under
     License URL and "Please correct one error." under the form, and
     nothing is saved; reload: License URL is locked again with its
     sentence (Rule 4; Fields).
   - **A refused Copyright Year**: press Override under Copyright Year,
     type "abcd" and press Save: "This is not a valid integer." appears
     under Copyright Year, and nothing is saved; reload: Copyright Year is
     locked again (Rule 4; Fields).
   - **Publishing**: publish the item, on a journal into the issue; reopen
     the page: Copyright Holder "Example Society" (unlocked), Copyright
     Year the current year, License URL the CC Attribution 4.0 address, all
     editable (Rules 11, 12a).
   - **The reader's page**: open the landing page: the "License" block
     shows "Copyright (c) {year} Example Society", the Creative Commons
     badge with "This work is licensed under a Creative Commons
     Attribution 4.0 International License." and "Reuse with credit."; on
     a press the copyright line is a separate line above the block
     [OMP1](#omp1) (Rule 15a).
   - **No statement block**: the same page shows no "Data Availability
     Statement" heading, the field being empty (Rule 15b).
   - **Another License URL**: on "Permissions & Disclosure" replace License
     URL with "https://example.org/license" and press Save: the landing
     page's "License" block now shows a link to that address labelled with
     the copyright line in place of the badge, the terms below it; on a
     press the link is labelled "License" [OMP1](#omp1) (Rule 15a).
   - **CC0**: replace License URL with
     "https://creativecommons.org/publicdomain/zero/1.0/" and press Save:
     the landing page shows a link to that address, labelled the same way,
     and no badge (Rule 15a).
   - **No Copyright Year**: clear Copyright Year and press Save: the
     landing page's copyright line reads "Copyright (c) Example Society",
     with no year; on a press the line is gone (Rule 15a).
   - **The override cleared**: clear Copyright Holder and press Save:
     "Saved"; reload: Copyright Holder is locked again with its sentence
     and "Override" (Rule 11); the landing page's link now reads "License"
     and no "Copyright (c)" line shows (Rule 15a).
   - **Terms without a license**: clear License URL and press Save: the
     landing page's "License" block is the heading and "Reuse with credit."
     alone; what a press shows between the two is left unjudged (⚠
     [OMP5](#omp5)) (Rule 15a).
   - **The journal without a default license**: on the second journal, the
     published item's "Permissions & Disclosure" reads Copyright Holder
     the journal's name, unlocked, no holder having been chosen (Rule
     12b), and License URL empty and plain-editable, with no sentence and
     no "Override" (Rule 11; Fields).
   - **A default license refused**: on the second journal's Settings ›
     Distribution › License, with "Other license URL" selected, type
     "example.org/license" as its address and press Save: "This is not a
     valid URL." appears; reload: the address is empty, nothing having
     been saved (Settings).
   - **Control**: that journal's published item has no "License" block on
     its landing page, the journal having no default license and no terms
     (Rule 15a). <sup>s5</sup>

6. **Change the submission language**

   Given: Journal Manager, on a scratch journal with English and French
   (Canada) as submission languages, English the primary one, Copyright
   Holder "Author" and the "CC Attribution 4.0" license; on a journal or
   preprint server its section requires abstracts and sets a "Word Count"
   of 5; on a journal, a published issue. It holds an unpublished,
   single-version scratch submission in English with the abstract "A short
   abstract.", on a journal or press with one file, and that submission's
   Author; a published submission; one with two versions; and one in
   French, in Production.

   - **The readout and the button**: any Publication page reads "Current
     Submission Language: English" with a "Change" button; every stage
     screen shows the readout without it (Rule 13a).
   - **Cancel**: on "Title & Abstract" type "Unsaved" as Subtitle and do
     not save; press Change: the panel "Change Submission Language For"
     names the item and offers both languages under Submission Language;
     Cancel closes it with nothing changed, and Subtitle still reads
     "Unsaved" (Rules 10, 13b, 13c).
   - **The panel's boxes**: press Change again and, once the panel has
     finished loading (⚠ [A15](#a15)), pick French: the warning about
     metadata and copied names appears with a Title box (required) in
     French and, on a journal or preprint server, an Abstract box; a press
     asks for the title only (Rule 13b).
   - **An empty Abstract refused** {OJS OPS}: click into Title and, once
     its "Formatting" button shows (⚠ [A22](#a22)), type "Second-language
     title"; leave the Abstract empty and press Confirm: "This field is
     required." appears under Abstract and nothing is sent
     ([A14](#a14)) (Rule 13b).
   - **A long Abstract refused** {OJS OPS}: type "One two three four five
     six seven eight nine" as Abstract: the box counts "Word Count: 9/5";
     press Confirm: it is refused, with "Please correct one error." at
     the foot of the panel. The reason, "The abstract is too long. It
     should be 5 words or less. It is currently 9 words long.", stands
     in the "Go to Abstract: …" button beside it, which only the keyboard
     and screen readers reach (⚠ [A41](#a41)) (Rule 13b).
   - **Confirm**: replace the Abstract with "Second-language abstract." (on
     a press type the title alone, waiting for "Formatting" as above) and
     press Confirm: the screen reloads on "Title & Abstract", now in French
     with the new title, and the readout names French; the English title is
     still there in the column the form's language bar reveals, and the
     English Subtitle is empty, the unsaved text gone (Rules 3, 10, 13c).
   - **The Activity Log**: it gained "Submission metadata updated" and, on
     a journal or press, "The metadata for file "{name}" was edited by
     {username}." for the submission's file (Side effects).
   - **The copied names**: the contributor's "Edit" form shows the given
     and family names and the affiliation in French, copied from the
     English ones (Rule 13c; Side effects).
   - **Back again, from "Metadata"**: on "Metadata" press Change and pick
     English: Title and, on a journal or preprint server, Abstract arrive
     filled with the stored English text; press Confirm: the screen
     reloads on "Metadata", and the readout names English (Rules 13b,
     13c).
   - **Without the button**: on the published item, and on the item with
     two versions, there is neither readout nor "Change" on any
     Publication page, while the stage screens keep the readout
     ([A6](#a6)) (Rule 13a).
   - **Unpublished again**: "Unpublish" ("Unpost" on a preprint server) the
     published item: the readout and "Change" are back on its Publication
     pages (Rule 13a).
   - **An item in French, published**: publish the French submission and
     open its landing page: the copyright line names the contributor
     ([A11](#a11)). On a journal or press the page's metadata for search
     engines gives the license alone as "DC.Rights", with no copyright
     line. On a journal, open
     `{journal address}/en/oai?verb=ListRecords&metadataPrefix=marcxml`:
     the article's MARC21 record reads "Copyright (c) {year}" with no
     name. On "Permissions & Disclosure" Copyright Holder is empty and
     open in French; the name stands in the English column (Rule 12b).
   - **Control**: the Author's Publication pages show no readout and never
     the button, while their stage screens show the readout; on a preprint
     server the Author sees no readout anywhere (Rule 13a).
     <sup>s6</sup>

7. **Reset every item's permissions**

   Given: Editor (Preprint Server Manager on a preprint server), on a
   scratch journal with no default license yet and no copyright holder
   chosen, on a journal with Copyright Year "Use the article's publication
   date". It holds a published item whose Copyright Holder was overridden to
   "Example Society"; an unpublished and a declined submission; an item
   published with the date 2024-03-15 and unpublished again; on a press or
   preprint server, one scheduled for 2031-03-04; and the unpublished
   submission's Author. A second scratch journal has no default license and
   a published item whose License URL is "https://example.org/license"; on
   a journal or press, "Permit changes to Settings" is unticked there for
   the Editor's role.

   - **The default license**: on Settings › Distribution › License choose
     "CC Attribution 4.0" and press Save: the unpublished submission's
     "Permissions & Disclosure" now has License URL locked with "The
     license will be set automatically to CC Attribution 4.0 when this is
     published." ("… posted." on a preprint server) (Actors row 5;
     Fields).
   - **The confirm box**: open Tools › Permissions and press "Reset Article
     Permissions" ("Reset Monograph Permissions" on a press, "Reset
     Preprint Permissions" on a preprint server): the browser's own confirm
     box reads "Are you sure you wish to reset permissions data for all
     articles? This action can not be undone." ("… for all preprints? …" on
     a preprint server; the press's sentence is structurally different
     [OMP3](#omp3)) (Actors row 6; Rule 14a).
   - **Cancel**: press Cancel: the published item still reads "Example
     Society" (Rule 14a). How the button looks after a Cancel is left
     unjudged (⚠ [A13](#a13)).
   - **OK**: reload the Tools page, press the button again and OK:
     "Article permissions were successfully reset." ("Monograph …" on a
     press, "Preprint …" on a preprint server) appears (Rule 14b).
   - **The published item**: its Permissions & Disclosure now shows the
     journal's name instead of "Example Society" and the CC Attribution
     4.0 address as License URL, and the landing page reads "Copyright (c)
     {year} {journal name}" with the Creative Commons badge (Rules 14b,
     15a).
   - **Every other submission**: the unpublished and the declined
     submission's pages also carry the journal's name and that address,
     unlocked, and each item's Activity Log gains one "Submission metadata
     updated" line attributed to you ([A3](#a3)) (Rule 14b; Side effects).
   - **The year**: the item unpublished again reads Copyright Year 2024; on
     a press or preprint server the scheduled one reads 2031; on a press
     the unpublished and the declined submission read the current year. On
     a journal or preprint server the year of those two is left unjudged
     (⚠ [A2](#a2)) (Rule 14c).
   - **Nobody else is told**: no email has arrived from the reset, and the
     Author's Tasks panel lists nothing about it (Side effects).
   - **Without a default license**: on the second journal the Editor is not
     offered Settings › Distribution › License (on a preprint server the
     manager still is); run the reset from Tools › Permissions: it reports
     success as before, and the published item's License URL is empty
     (Actors rows 5, 6; Rule 14b).
   - **Control**: before the first journal's OK the published item's
     Permissions & Disclosure read "Example Society" and the unpublished
     submission's Copyright Holder and Copyright Year were locked and empty
     (Rules 11, 12a). <sup>s7</sup>

8. **The data availability statement reaches the reader**

   Given: Journal Manager, on a scratch journal with the "CC Attribution
   4.0" license and the License Terms "Reuse with credit.", with a scratch
   submission in Production and, on a journal, a published issue.

   - **The setting**: on Settings › Workflow › Submission › "Metadata" tick
     "Enable data availability statement metadata" and save: the
     submission's "Metadata" page shows "Data Availability Statement", and
     the side menu's "Publication" group ("Preprint" on a preprint server)
     has no new page (Rule 16; Settings).
   - **The statement**: type "Data are held by the authors." in it and
     press Save: "Saved" (Rule 4; Fields).
   - **The reader's page**: publish, on a journal into the issue: the
     landing page shows a "Data Availability Statement" block with the
     text, above the "License" block (Rule 15b).
   - **The statement disabled**: untick the box in Settings and save: the
     field is gone from "Metadata", and the published page still shows the
     statement (Rules 15b, 16).
   - **An older version's page**: press "Create New Version" and answer
     "Yes"; on the new version's "Permissions & Disclosure" set Copyright
     Holder "Example Society" and License URL
     "https://creativecommons.org/licenses/by-nc/4.0", press Save and
     publish it: the landing page shows "Copyright (c) {year} Example
     Society" and the new license's badge, while the first version's page
     keeps the journal's name and "This work is licensed under a Creative
     Commons Attribution 4.0 International License." (Rule 15d).
   - **New License Terms**: on Settings › Distribution › License replace
     the License Terms with "Reuse with credit and notice." and save: both
     versions' pages show the new terms (Rule 15d).
   - **Control**: with the field empty, scenario 5's published page showed
     no such heading (Rule 15b). <sup>s8</sup>

App-specific:

9. **Copyright year from the issue** {OJS}

   Given: Journal Manager, on a scratch journal with the "CC Attribution
   4.0" license and Copyright Year set to "Use the issue's publication
   date", a back issue published last year, two issues not yet published and
   without a date, three unpublished scratch submissions in Production, and
   a fourth scheduled in the second of those issues.

   - **The dated issue**: publish the first submission into the back issue:
     Permissions & Disclosure shows Copyright Year = the issue's year, not
     this year; the landing page's "Copyright (c)" line agrees (Rules 12c,
     15a).
   - **The issue without a date**: schedule the second submission into the
     first unpublished issue: its header reads "Status: Scheduled" and its
     Copyright Year is still locked and empty; publish that issue with no
     date typed: Copyright Year reads the current year (Rules 12a, 12c).
   - **The reset on the issue basis**: open Tools › Permissions, press
     "Reset Article Permissions" and OK: the first article's Copyright
     Year still reads the issue's year, and those of the third submission,
     unpublished, and the fourth, still scheduled, read the current year
     (Rule 14c).
   - **Control**: before the publish, the first submission's Copyright
     Year was locked with "The copyright year will be set automatically
     when this is published in an issue." (Fields). <sup>s9</sup>

10. **A chapter license for an edited volume** {OMP}

    Given: Press Manager, on a scratch press whose default license is "CC
    Attribution 4.0", with the License Terms "Reuse with credit." and "Data
    Availability Statement" enabled. It holds a Monograph submission, an
    Edited Volume, and a second Edited Volume in Production with the Data
    Availability Statement "Data are held by the authors." and two chapters
    with "Chapter Page" ticked, the first without a license, the second with
    the License URL "https://example.org/own-chapter". A second scratch
    press, with no default license, holds an Edited Volume.

    - **The Edited Volume**: on the first volume's "Permissions &
      Disclosure" a fourth field, "Default Chapter License URL", appears
      locked with "Override" and "The license will be set automatically to
      CC Attribution 4.0 when this is published." [OMP4](#omp4) (Fields).
    - **The override**: press Override, type
      "https://example.org/chapter-license", Save, reload: the address is
      kept (Rule 11).
    - **Publishing fills it**: publish the second volume, whose "Default
      Chapter License URL" was left locked and empty: the field now holds
      the CC Attribution 4.0 address, as License URL does (Rule 12a).
    - **The chapters' pages**: the first chapter's page shows the volume's
      copyright line and, under "License", the Creative Commons badge; the
      second's shows the same copyright line and a "License" link to
      "https://example.org/own-chapter". Neither shows "Reuse with credit."
      nor a "Data Availability Statement" heading; the book's own page
      shows both (Rules 12a, 15b, 15e).
    - **A press with no license**: on the second press's Edited Volume,
      "Permissions & Disclosure" shows "Default Chapter License URL"
      plain-editable, with no description and no "Override"; type
      "https://example.org/volume-license" in License URL and press Save:
      "Saved", and "Default Chapter License URL" stays plain-editable with
      no sentence; reload: it is locked with "Override" and "The license
      will be set automatically to https://example.org/volume-license when
      this is published." (Fields).
    - **Control**: on the Monograph the field is absent [OMP4](#omp4)
      (Fields). <sup>s10</sup>

11. **The license the author chose is already there** {OPS}

    Given: Author, then Preprint Server Manager, on a scratch preprint
    server whose default license is "CC Attribution 4.0".

    - **The wizard**: Author: submit a preprint choosing "CC
      Attribution-ShareAlike 4.0" in the wizard's License section
      (Cross-feature interactions).
    - **"Permissions & Disclosure"**: Preprint Server Manager: open its
      "Permissions & Disclosure": License URL holds the chosen address,
      unlocked (no Override link), while the sentence beneath still names
      the server's default license, "CC Attribution 4.0"
      ([OPS2](#ops2)) (Fields).
    - **The reader's page**: post the preprint: the landing page's
      "License" block shows the chosen license's badge and sentence
      (Rules 12a, 15a).
    - **Control**: scenario 5's submission, seeded without a wizard choice,
      arrives with License URL locked under the same sentence (Rule 11).
      <sup>s11</sup>

12. **An assistant saves only with the permission**

    Given: Journal Manager and a Copyeditor (on a preprint server, a
    Moderator), on the seeded journal, with an unpublished, single-version
    scratch submission at the participant's stage, on a preprint server in a
    section whose "Word Count" has been saved (Rule 5). For the bullet before
    the control: a scratch journal with a Journal Manager and a Site
    Administrator holding that role there, both assigned to one submission
    in Production as Layout Editor only (on a preprint server as Moderator,
    the permission unticked), and a second submission neither is assigned
    to, both preprints in such a section.

    - **The assignment's box**: Journal Manager: on a stage screen's
      Participants panel open the participant's "Edit Assignment": "Allow
      this person to make changes to the publication…" arrives unticked
      for the Copyeditor; on a preprint server it arrives ticked for the
      Moderator: untick it and press OK (Rule 2).
    - **The pages without the permission**: Copyeditor: open the
      submission's "Title & Abstract": Save is present but disabled and
      the fields still look editable ([A8](#a8)); type "The" as Prefix and
      reload: Prefix is empty (Rule 10; Actors row 3). The page reads
      "Current Submission Language: {language}" with no "Change" after it
      (Actors row 4; Rule 13a).
    - **The permission granted**: Journal Manager: open the "Edit
      Assignment" again, tick the box and press OK (Rule 2).
    - **The pages with the permission**: Copyeditor: reload "Title &
      Abstract": Save is offered; type "The" as Prefix and press Save:
      "Saved" appears beside the button and after a reload Prefix reads
      "The" (Rule 4; Actors row 3); "Change" now follows the readout; do
      not go through with a change here (⚠ [A19](#a19)) (Actors row 4;
      Rule 13a).
    - **A manager assigned in another role**: on the scratch journal the
      Journal Manager opens "Title & Abstract" of the submission they are
      assigned to: Save is disabled; on the other submission they type
      "The" as Prefix and press Save: "Saved". The Site Administrator finds
      the same on both (Rule 2; Actors row 3).
    - **Control**: the seeded journal's Journal Manager, who holds no
      assignment on the first submission, saves on the same page with
      "Saved" and sees "Change" beside the readout throughout (Rule 2;
      Actors rows 3, 4). <sup>s12</sup>

13. **Thema subject categories in Subjects** {OMP}

    Given: Press Manager and Author, on a scratch press with English and
    French as submission languages, Keywords and Subjects asked for, and
    "Thema Subjects" ticked at "Allow free-text subjects alongside Thema
    subject categories.", holding a published book with the subject
    "tidal mixing", a submitted, unpublished book with no subjects, and
    the Author's draft, otherwise ready to submit, whose "For the
    Editors" Subjects holds the chip "coastal ecology", typed while free
    text was allowed.

    - **The help text**: Press Manager: open the unpublished book's
      "Metadata" page and hover Subjects' tooltip: it reads "Select the
      Thema subject categories that best describe the subject and scope
      of the book.
      The first category listed is treated as the main subject. Do not
      assign a category together with one of its parent categories."
      (Rule 7c; Fields).
    - **Categories after the press's terms**: type "tidal" in Subjects
      without pressing Enter: the list opens with "tidal", then "tidal
      mixing", the published book's term, then the category "Coastal
      wetlands / tidal flats / mudflats"; clear the field (Rules 7b, 7c).
    - **Categories by code, any case**: type "FJH": the list's first
      entry is "FJH", the typed text, and below it "Historical adventure
      fiction" with its code "FJH" and the word "thema", then two
      categories whose codes end in FJH; clear the field and type "fjh":
      the same three categories; clear the field (Rule 7c).
    - **The French column**: press the French button in the language
      bar and type "FJH" in the French column's Subjects: the list offers
      "Fictions et romans d’aventures historiques"; clear the field
      (Rules 3, 7c).
    - **A category clicked, a code entered**: in the English Subjects type
      "FJH" and click "Historical adventure fiction": a chip "Historical
      adventure fiction" appears; type "FJM" and press Enter: a chip
      "FJM" appears, the typed text kept as free text; press Save:
      "Saved"; reload: both chips are there (Rules 4, 7c).
    - **A category beside its parent**: type "adventure", click
      "Adventure / action fiction" in the list and press Save: the toast
      "The form was not saved because 1 error(s) were encountered. Please
      correct these errors and try again." appears and Subjects shows "Do
      not assign a Thema category together with one of its broader parent
      categories (FJ and FJH). Keep only the more specific category.";
      reload: Subjects holds "Historical adventure fiction" and "FJM"
      alone, nothing having been saved (Rules 4, 7c; Fields).
    - **Only Thema categories**: on Settings › Workflow › Submission ›
      "Metadata", under "Thema Subjects", choose "Only allow Thema
      subject categories." and save (Settings). Reopen the book's
      "Metadata" page: Subjects' tooltip ends with the added sentence
      "Only Thema subject categories can be selected. Free-text subjects
      are not allowed.", and the "FJM" chip shows with no mark (Rule 7d).
    - **The list at "Only …"**: type "tidal": the list holds only
      "Coastal wetlands / tidal flats / mudflats", with neither "tidal"
      nor "tidal mixing"; clear the field. Type "FJM" and press Enter: a
      chip "War, combat and military adventure fiction" appears, where
      the same Enter made "FJM" a chip before. Type "Nothing like a code":
      no list opens; press Enter: no chip is added, the box empties and
      nothing on the page but the tooltip says why (Rule 7d).
    - **A free-text chip saved earlier**: press Save: the toast "The form
      was not saved …" appears again and Subjects shows "This press only accepts
      subjects from the Thema subject classification. Remove these
      free-text subjects or replace them with Thema subject categories:
      FJM.", naming "FJM" and not "Historical adventure fiction", saved
      from the list with its code; press "Remove FJM" and Save: "Saved";
      reload: Subjects holds "Historical adventure fiction" and "War,
      combat and military adventure fiction" (Rules 4, 7c, 7d).
    - **The Author's wizard**: Author: open the draft's wizard: it opens
      on its first step, "Details", the only step the step rail lets you
      press ([Submission wizard](U21-submission-wizard.md), Rules 6a and
      8); press "Continue" through "Details", "Upload Files" and
      "Contributors" to "For the Editors": Subjects holds "coastal ecology"
      with no mark; type
      "tidal" and press Enter: a chip "Coastal wetlands / tidal flats /
      mudflats" appears; press "Continue": "Review" opens, nothing
      refused (Rule 7d).
    - **"Review"**: the step shows "There are one or more problems that
      need to be fixed before you can submit. Please review the
      information below and make the requested changes." and, above
      Subjects, "This press only accepts subjects from the Thema subject
      classification. Remove these free-text subjects or replace them
      with Thema subject categories: coastal ecology."; "Submit" is
      disabled. Open "For the Editors" again from the step rail, press
      "Remove coastal ecology" and "Continue": "Review" shows neither
      sentence and "Submit" is enabled (Rule 7d).
    - **Control**: Press Manager: on the book's "Metadata" page, at "Only
      …", type "FJM" in Keywords: the list holds "FJM" alone, the typed
      text, and no category; clear the field (Rule 7b). <sup>s13</sup>

14. **A journal that takes metadata in a second language**

    Given: Journal Manager, on a scratch journal readable in English and
    French (Canada) but taking submissions and metadata in English alone;
    with the "CC Attribution 4.0" license, License Terms "Reuse with
    credit." in English only, and Keywords and "Data Availability
    Statement" enabled; two scratch submissions in English, on a preprint
    server in a section whose "Word Count" has been saved (Rule 5), the
    first in Production; on a journal, a published issue.

    - **The language added**: on Settings › Website › Setup › "Languages"
      tick "Metadata", and not "Submissions", for French (Canada). On the
      first submission's "Title & Abstract" the language bar now has a
      "French (Canada)" button beside the English label (Rule 3; Settings).
    - **The second column**: press it: a column opens beside the English
      one, each box in it headed with the language's name; rest the pointer
      on the globe icon of Title, in either column: "1/2 languages
      completed"; press the button again: the column closes (Fields; Rule
      3).
    - **A French title**: open the column again, type "Un carnet de
      terrain" as its Title and press Save: "Saved", and the column stays
      open; reload and open it: the French Title is there (Rules 3, 4).
    - **"Metadata"**: open it and reload the page, without which the
      column would stay open after "Save" (⚠ [A40](#a40)): it shows
      English alone; press "French (Canada)", type "marées" in the French
      Keywords and press Enter, type "Données chez les auteurs." as the
      French Data Availability Statement and press Save: "Saved", and the
      column closes; reload and open the column again: both are there
      (Rules 3, 7a).
    - **Not a submission language**: press "Change" beside "Current
      Submission Language: English": the panel lists English alone; press
      Confirm: the page reloads and the readout still names English (Rule
      13b; Settings).
    - **The reader's page in each language**: publish the submission, on a
      journal into the issue: its page in English shows the "Data
      Availability Statement" heading over "Données chez les auteurs.", and
      its page in French shows "Reuse with credit." in the block that
      holds the license (Rule 15c).
    - **The language taken off**: untick "Metadata" for French (Canada)
      again: the first submission's "Title & Abstract" still has the
      "French (Canada)" button (Rule 3).
    - **Control**: the second submission, with no French text, has no
      "French (Canada)" button on its "Title & Abstract" then (Rule 3).
      <sup>s14</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - {OMP} a press that turned "Thema Subjects" off again, its published
    categories still offered and picked with their codes (Rule 7c)
- **Nothing new to test**:
  - a term added twice showing two chips until Save and one on the
    reopened page (Rule 7a)
  - a Section Editor or Guest Editor opening the pages while assigned to
    the current stage (Actors row 1): the pages scenario 12's Copyeditor
    opens and scenario 1's Journal Manager saves on
  - a Site Administrator whose manager role was ended, saving on a
    submission they are assigned to with the permission (Actors row 3):
    scenario 12's Copyeditor with it
  - an Editor or Section Editor who is also the submission's Author, Save
    greyed out once a version is published or scheduled (Rule 2): the lock
    scenario 3's Author meets
  - the log line under Login As naming the person signed in (Side
    effects): scenario 1's line, with another name
  - the language panel's "Close" and Escape (Rule 13c): scenario 6's
    "Cancel"
  - Copyright Holder "Journal" chosen on Settings › Distribution › License
    (Rule 12): the journal's name scenario 5 reads with no holder chosen
- **Register carries it**:
  - Rule 5, which records its fault itself, with no entry here ("Title &
    Abstract" not opening in a section with no word limit stored) {OPS}
  - Rules 7a and 7c, the same (the list empty on the page after "Save" and
    deleted by a second one)
  - Rule 14d, the same (the old holder left in the other language after a
    reset)
  - A2 (the reset's year 1970 on items with no publication date {OJS OPS};
    Rule 14c; scenario 7 marks it)
  - A4 (the Author's permission gone after publishing or scheduling, and
    not back with "Unpublish"; Rule 9; scenario 3 marks it)
  - A5 (a merely scheduled article still offering "Change" and accepting
    the change; Rule 13a)
  - A12 ("Custom copyright statement" accepted with an empty statement;
    Rule 12; Settings)
  - A13 (the reset button greyed after "Cancel"; Rule 14a; scenario 7
    marks it)
  - A15 (the freshly opened panel acting before its loading settles;
    Rule 13b; scenario 6 marks it)
  - A19 (an assistant holding the permission offered "Change", its
    Confirm failing; Actors row 4; Rule 13c; scenario 12 marks it)
  - A20 (the sentences beside saved values on "Permissions &
    Disclosure", published versions included; Fields)
  - A22 (a title typed into the language panel's Title box before the
    box has finished loading, lost on a slow link; Rule 13b; scenario 6
    marks it)
  - A23 (a term field emptied before its suggestions show, the list
    opening again under it; Rule 7b)
  - A24 (the Creative Commons badge loaded from outside websites, broken
    where they cannot be reached; Rule 15a)
  - A25 (Bold or Italic pressed after a typed space in a rich-text box,
    "License Terms", "Abstract" or a review's competing-interests
    statement among them, the rest of the word landing at the start of
    the box; Settings)
  - A26 (the "Other license URL" address box without a name for a screen
    reader; Settings)
  - A27 (on MySQL and MariaDB, a first title in a second language saved on
    the newest submission during a Native XML import, waiting or failing;
    Rule 4)
  - A28 (the click after the "Formatting" menu leaving Title or Subtitle
    without the caret; Fields)
  - A29 (only the first letter kept in a box corrected after "Jump to
    next error"; Fields; scenario 1 marks it)
  - A30 (an abstract a word over the limit saved with a line break in
    it; Rule 5)
  - A31 ("Word Count" at 0 under a saved abstract on a slow connection;
    Rule 5)
  - A32 (a refusal for a closed language column's abstract naming no
    language; Rule 5)
  - A33 (the keyword "0" and the failing save after it; Fields)
  - A34 (a contributor's family name overwritten by a language change;
    Rule 13c)
  - A35 (the holder's role in the interface language of the person
    publishing; Rule 12b)
  - A36 (a holder typed in the second language alone; Rule 12a)
  - A37 (one holder and one year written on all versions by the reset;
    Rule 14b)
  - A38 (the Tab key switching the chosen license to "Other license
    URL"; Settings)
  - A39 (a national Creative Commons 3.0 license shown as the general
    one; Rule 15a)
  - A40 (the second language's column staying open or closing at "Save"
    by the page opened before; Rule 3; scenario 14 marks it)
  - A41 (the language panel's refusal of a long abstract showing no
    reason; Rule 13b; scenario 6 marks it)
  - A42 (an item in a language other than the journal's primary one, its
    automatic copyright holder missing from the records other services
    read; Rule 12b)
  - OMP5 (the press's "License" link that leads nowhere with terms and no
    license; Rule 15; scenario 5 marks it)
  - OMP6 (a Thema category's heading typed in full, not listed: kept as
    free text or not reachable; Rule 7c)
  - OMP7 (the reset leaving the chapters' licenses as they were; Rule
    14b)
  - OPS3 (a preprint server in French: the Author's "posted" banner and
    the three sentences of "Permissions & Disclosure" as raw codes; Rule
    9; Fields)
- **Owned by another feature**:
  - an assistant assigned to another stage finding no "Publication"
    group (Actors row 1; Rule 1; *Workflow screen & stage access*,
    scenario 3)
  - {OJS OMP} a Production editor assigned as such finding no
    "Publication" group while the submission is in Submission or Review
    (Actors row 1; Rule 1; *Workflow screen & stage access*, scenario 12)
  - the preprint server's author view with the Preprint pages and
    "Discussions" only (Rule 1; *Workflow screen & stage access*,
    scenarios 7 and 10)
  - a file's name in the new language after a language change (Rule 13c;
    Side effects; *Submission files*)
  - the Author's Contributors page offering no editing while a version
    is published (Rule 9; *Contributors & affiliations*)
  - the ask/require radio's effect on the wizard (Rule 6; Settings;
    *Submission wizard*)
  - the Metadata tab's own boxes, choices and unsaved changes, an item
    unticked and ticked again included (Settings; *Submission intake
    configuration*, scenarios 3 and 5)
  - a change left unsaved on the License tab, gone without a question
    once another page is opened from the side menu (Settings; *Journal
    identity & about pages*, its Rule 5)
  - the sections' "Do not require abstracts" and "Word Count" settings
    screen (Settings; *Sections*)
  - the Roles' "Permit submission metadata edit." setting and the
    participant checkbox's own screens (Rule 2; Settings; *Roles
    configuration*, *Stage participants*)
  - the wizard's Details, "For the Editors" and License steps
    (Cross-feature interactions; *Submission wizard*)
  - the "Settings" pages other than License gone for a role without
    "Permit changes to Settings" (Actors row 5; *Roles configuration*)
  - the date an issue published with no date typed carries on its own
    screens (Rule 12c; *Issues*) {OJS}: scenario 9 reads its year on the
    article
  - publishing, scheduling, unpublishing and versions (Cross-feature
    interactions; *Publish, schedule & versions*)
  - metadata travelling outward with DOI registration and export, the
    data availability statement left out of it (Side effects;
    *Identifiers*, *Import & export*)

## Findings register

Verdicts are the author's judgment (claude, 2026-08-28; A16, A17 and the
retirement of A4 2026-09-09; the retirement of A16 2026-09-14; A10
settled 2026-09-18; OJS2 and the retirement of A10 2026-09-21; A18–A20
2026-09-28; OPS3 and the correction of A15's press face 2026-09-30; A22
and the rewriting of OJS1 and A5 2026-10-07; A23 2026-11-27; A24
2026-11-30; OMP6 2026-12-08; A25 and A26 2026-12-09; A25 widened to
every rich-text box tried 2026-12-20; A27 2026-12-22; every entry but
A27 driven on `stable-3_5_0`, A4 brought back, A28–A41 and OMP7
added, A17, A18, OJS1 and OJS2 retired 2026-12-30; A42 added
2027-01-02), unreviewed unless an
entry notes otherwise; the team settles them on spec review. The summary
is sorted 🐞 → ❓ → ✅ and the entries below are the source; badges, Impact
and Basis: [Reading a spec](GLOSSARY.md#reading-a-spec).

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|------------------------------|------|--------|--------|
| [A2](#a2) | Reset Permissions stamps Copyright Year 1970 on every unpublished article or preprint, and publishing keeps it | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A15](#a15) | Change Submission Language: a language picked while the panel loads saves the old title as the new one | 🐞 | medium | issues (claude), 2026-10-03 — re-verified |
| [A13](#a13) | After Cancel in the "Reset Article Permissions" confirm box, the button stays greyed until the page or the tab is opened again | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A19](#a19) | Assistants allowed to edit the publication's metadata get a language "Change" that fails | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A22](#a22) | Change Submission Language: on a slow link, a title typed the moment the Title box appears is wiped | 🐞 | low | issues (claude), 2026-10-19 — re-verified |
| [OMP5](#omp5) | Book page: with press License Terms and no book license, a "License" link reloads the page | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [OPS3](#ops3) | In French a preprint server shows the Author's "posted" banner and the three sentences of "Permissions & Disclosure" as raw codes | 🐞 | low | issues (claude), 2026-10-03 — re-verified |
| [A23](#a23) | Keywords: text erased before suggestions appear opens a list, and leaving the field adds a keyword nobody chose | 🐞 | medium | issues (claude), 2026-12-02 — re-verified |
| [OMP6](#omp6) | Subjects on a press with Thema: a category's heading typed in full is not listed, so it is kept as free text or cannot be added | 🐞 | minor | — |
| [A25](#a25) | A rich-text box (License Terms, Abstract, Page Footer …): Bold or Italic pressed after a typed space puts the word's first letter at the caret and the rest at the start of the box | 🐞 | user-visible | — |
| [A27](#a27) | On MySQL and MariaDB, "Save" on "Title & Abstract" waits or fails during a Native XML import when it fills in a field for the first time on the newest submission | 🐞 | medium · crash: server | issues (claude), 2026-12-23 — re-verified |
| [A4](#a4) | The Author's edit permission is gone for good after publishing or scheduling: "Unpublish" does not bring it back | 🐞 | user-visible | — |
| [A33](#a33) | After the keyword "0" is added, the item's next save fails and deletes all its keywords | 🐞 | medium · crash: server | — |
| [A28](#a28) | After the "Formatting" menu of Title or Subtitle has been opened, the next click in the box leaves it without the caret, and what is typed is lost | 🐞 | minor | — |
| [A29](#a29) | After "Jump to next error" is pressed, the box corrected last keeps only the first letter typed | 🐞 | minor | — |
| [A30](#a30) | An abstract a word over the section's limit is saved when it has a line break in it | 🐞 | minor | — |
| [A31](#a31) | On a slow connection "Word Count" stays at 0 under a saved abstract | 🐞 | minor | — |
| [A34](#a34) | Change Submission Language: a contributor's stored family name in the new language is overwritten | 🐞 | minor | — |
| [A35](#a35) | An item published or reset by someone working in French names the author's role in French on its English page | 🐞 | minor | — |
| [A38](#a38) | License setting: going through the choices with the Tab key switches to "Other license URL" with an empty address, and Save removes the default license | 🐞 | user-visible | — |
| [A41](#a41) | Change Submission Language: a refusal for an over-long abstract does not show its reason | 🐞 | minor | — |
| [A42](#a42) | An item in a language other than the journal's primary one is handed to harvesters and indexers without its copyright holder {OJS OMP} | 🐞 | low | — |
| [A3](#a3) | Reset permissions rewrites every submission, unpublished, declined and not yet submitted ones included, and logs one "metadata updated" line per version | ❓ | user-visible | — |
| [A5](#a5) | A scheduled item keeps "Change", and a language change on it is accepted | ❓ | minor | claim check (claude), 2026-12-30 — seen live |
| [A6](#a6) | The "Current Submission Language" readout leaves the Publication pages once a second version exists or the item is published | ❓ | minor | — |
| [A8](#a8) | Read-only pages keep their fields typeable with Save unavailable | ❓ | minor | — |
| [A11](#a11) | The automatic copyright holder carries the contributor's role: "Copyright (c) 2026 Alice Probe (Author)" on the reader's page | ❓ | minor | — |
| [A12](#a12) | "Custom copyright statement" saves with an empty statement; items then publish with no holder | ❓ | minor | — |
| [A14](#a14) | The language panel's Abstract is required but described as "recommended" | ❓ | minor | — |
| [A20](#a20) | The sentences on "Permissions & Disclosure" go on naming the defaults beside saved values, published versions included | ❓ | minor | — |
| [A24](#a24) | The Creative Commons badge on the reader's page is loaded from outside websites at every view, and shows broken where they cannot be reached | ❓ | minor | — |
| [A26](#a26) | The address box of "Other license URL" has no name for a screen reader | ❓ | minor | — |
| [A32](#a32) | A save refused for an over-long abstract in a language whose column is closed does not say which language it means | ❓ | minor | — |
| [A36](#a36) | A copyright holder typed only in the second language counts as filled, and publishing leaves the primary language empty | ❓ | minor | — |
| [A37](#a37) | The reset works out one holder and one year per submission and writes them on all its versions | ❓ | minor | — |
| [A39](#a39) | A national Creative Commons 3.0 license is shown to readers as the general one | ❓ | minor | — |
| [A40](#a40) | Whether the second language's column closes after "Save" depends on which page was opened before | ❓ | minor | — |
| [OMP7](#omp7) | The reset changes a volume's license and leaves its chapters' licenses as they were | ❓ | minor | — |
| [OMP3](#omp3) | The press's reset-permissions wording is the older text | ❓ | minor | — |
| [OPS2](#ops2) | A wizard-chosen license shows beside a sentence promising the server's default | ❓ | minor | — |
| [OMP1](#omp1) | The book page prints the copyright line outside the License block | ✅ | minor | — |
| [OMP2](#omp2) | A press applies no abstract requirement or word limit | ✅ | minor | — |
| [OMP4](#omp4) | Edited volumes carry a Default Chapter License URL | ✅ | user-visible | — |
| [OPS1](#ops1) | The submitting author edits their own preprint until it is posted | ✅ | user-visible | — |

### All apps

<a id="a2"></a>
**A2 — Reset Permissions stamps Copyright Year 1970 on every unpublished article or preprint, and publishing keeps it** · 🐞 · medium.
A manager runs Tools › Permissions › reset to apply a changed license or
copyright holder to the items already in the journal or server. On a
journal set to "Use the article's publication date", and on a preprint
server, the reset gives every unpublished item (in review, in production
or declined) the Copyright Year 1970. An article scheduled for an issue
not yet published gets 1970 too; a scheduled preprint gets the year it
is scheduled for. A press, and a journal on "Use the issue's publication
date", give unpublished items the current year. Publishing keeps a year
that is already filled in, so these items go out with "Copyright (c)
1970" in their public records unless an editor types the right year by
hand. Installs that ran the reset since 3.2.0 hold 1970 on the items it
stamped then, and repairing them takes an editor correcting each item,
or an upgrade step.
Since: live-probed 2026-08-28 · Basis: probe, 2026-12-30. <sup>f-a2</sup>
Report: refresh owed — the 3.5 claim check widened the reach: on a journal set to the article's publication date a scheduled article gets 1970 as well (2026-12-30)

<a id="a3"></a>
**A3 — Reset permissions reaches every submission** · ❓ · user-visible.
The tool's caution speaks of "every published article", but it rewrites
Copyright Year, Copyright Holder and License URL on every version of
every submission in the journal, unpublished, declined and not yet
submitted ones included. It leaves those fields filled and unlocked
where they were empty and locked, and adds one "Submission metadata
updated" activity-log line per version, attributed to the manager who
pressed the button.
Question: is the intended scope published items only? Lean: yes. The
text describes the intent and the tool overshoots. Publishing keeps the
stamped values (Rule 12), so an unpublished item that goes out in
another year keeps the year of the reset, and a contributor added after
the reset is missing from its holder.
Since: live-probed 2026-08-28 · Basis: probe, 2026-12-30. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — The Author's edit permission is gone for good after publishing** · 🐞 · user-visible.
Publishing or scheduling switches off the Author's "Allow this person to
make changes to the publication…" permission on every one of their
assignments. "Unpublish" ("Unpost") or "Unschedule" lifts the
published-state lock but not that switch. The Author's pages stay
read-only, with no banner and no notice, until the Journal Manager or an
Editor opens the Author's "Edit Assignment" on the Participants panel and
ticks the permission again, which restores saving at once. On a preprint
server, where authors edit their own preprint by default, every author
loses editing after a post and an unpost. On a journal or press it hits
an Author whose permission somebody had ticked. The lock is meant to
follow the published state; the permanent switch-off repeats it with an
effect nothing on screen explains.
Since: live-probed 2026-08-28 · Basis: probe, 2026-12-30. <sup>f-a4</sup> <sup>td15</sup>

<a id="a5"></a>
**A5 — A scheduled item can still change language** · ❓ · minor.
An article scheduled in an issue not yet published keeps its "Change"
button beside "Current Submission Language" and "Status: Scheduled", and
confirming the change is accepted: the screen reloads in the new
language, still scheduled. A book or preprint scheduled by a future date
does the same. Elsewhere, "scheduled" is treated like "published" (the
Author's lock, Rule 9) and the refusal text speaks of published items.
Question: should scheduling close the language change as publishing
does? Lean: yes. A scheduled item is already frozen for its issue or
date.
Re-checked: claim check (claude), 2026-12-30 — reached live on the three
apps; the change is accepted.
Basis: probe, 2026-12-30. <sup>f-a5</sup> <sup>td21</sup>

<a id="a6"></a>
**A6 — The language readout vanishes with the second version** · ❓ · minor.
The "Current Submission Language: {language}" line on the Publication
pages is shown together with its "Change" button. Once a second version
exists (or the item is published), both go from every Publication page,
while the stage screens keep the readout. Both come back when the only
version is unpublished.
Question: should the readout stay without the button? Lean: yes. The
information is still true, and the stage screens show it.
Since: live-probed 2026-08-28 · Basis: probe, 2026-12-30. <sup>f-a6</sup>

<a id="a8"></a>
**A8 — Read-only pages look editable** · ❓ · minor.
A viewer who may not edit (an Author on a journal, an assistant without
the permission) gets fields they can type into and a Save button that is
greyed out. Nothing tells them the page is read-only until they come
back to it, or reload, and find their edits gone. On a published version
an editorial viewer is even warned that editing "may impact the
published content", beside a Save that is greyed out.
Question: should the fields be disabled, or a notice shown? Lean: a
minor UX defect. The banner of Rule 9 is the Author's only, and only on
a published version.
Since: live-probed 2026-08-28 · Basis: probe, 2026-12-30. <sup>f-a8</sup>

<a id="a11"></a>
**A11 — The automatic copyright holder names the contributor's role** · ❓ · minor.
With Copyright Holder set to "Author", the holder the journal fills in
at publishing is the contributors' names with their contributor role in
parentheses, "Alice Probe (Author)", one label for contributors in a row
who share a role (Rule 12). That is the line readers get: "Copyright (c)
2026 Alice Probe (Author)". The locked field's sentence announces the
same string beforehand, and the reset tool writes it too. Which language
the role is written in is A35. Identical on a journal, a press and a
preprint server.
Question: is the role label meant to be part of the copyright line?
Lean: no. A copyright line names people, not their roles. The string
used here is the byline string that carries roles.
Since: live-probed 2026-08-28 · Basis: probe, 2026-12-30. <sup>f-a11</sup> <sup>td17</sup>

<a id="a12"></a>
**A12 — An empty custom copyright statement is accepted** · ❓ · minor.
Settings › Distribution › License saves "Custom copyright statement"
with the "Copyright statement" box empty. Permissions & Disclosure then
reads "Copyright will be assigned automatically to  when this is
published.", naming nothing. Publishing leaves Copyright Holder empty,
so the reader's page shows no copyright line and labels a
non-Creative-Commons license link just "License".
Question: should the statement be required once that option is chosen?
Lean: yes. The option has no meaning without a text.
Since: live-probed 2026-08-28 · Basis: probe, 2026-12-30. <sup>f-a12</sup>

<a id="a13"></a>
**A13 — After Cancel in the "Reset Article Permissions" confirm box, the button stays greyed until the page or the tab is opened again** · 🐞 · low.
Pressing "Reset Article Permissions" and answering Cancel in the
browser's confirm box sends no request to reset the permissions and
changes nothing. But the button stays disabled, so a second attempt
needs a page reload, or the "Permissions" tab opened again
("Import/Export", then "Permissions"). Same on a press ("Reset Monograph
Permissions") and a preprint server ("Reset Preprint Permissions").
Since: live-probed 2026-08-28 · Basis: probe, 2026-12-30. <sup>f-a13</sup>
Report: refresh owed — the 3.5 claim check found a second way round, opening the "Permissions" tab again from "Import/Export"; the title, Summary and "Way round" name the reload alone (2026-12-30)

<a id="a14"></a>
**A14 — The language panel's Abstract is required but described as recommended** · ❓ · minor.
In "Change Submission Language For", on a section that requires
abstracts, the Abstract box is marked required and Confirm is refused
without it ("This field is required."). Yet its description reads
"Including the abstract in {language} is recommended. This helps ensure
that the content is accessible". Journal and preprint server; a press
shows no Abstract box.
Question: which of the two is intended? Lean: required is right, because
it is the section's own policy. The description is the defect.
Since: live-probed 2026-08-28 · Basis: probe, 2026-12-30. <sup>f-a14</sup>

<a id="a15"></a>
**A15 — Change Submission Language: a language picked while the panel loads saves the old title as the new one** · 🐞 · medium.
An editor opens "Change Submission Language For" and picks the new
language before the panel has finished loading. The Title (and Abstract)
boxes then hold the current language's text under labels that still name
the current language, instead of what the submission holds in the new
language. Confirm saves that text as the new language's title and
abstract and changes the submission language. A title and abstract
already stored in the new language are overwritten. The current
language's own title and abstract are kept. It needs a pick before the
panel's loading ends, which is signalled by the submission's title
appearing under the panel heading. That moment comes a fraction of a
second after the choices appear, longer on a slow link or a slow server.
Picking the current language and then the new one again, once the title
is under the heading, brings the right text.
Since: live-observed 2026-08-28 · Basis: probe, 2026-12-30. <sup>f-a15</sup>
Report: refresh owed — the 3.5 claim check found a way round once the wrong text is in the boxes: pick the current language, then the new one again (2026-12-30)

<a id="a19"></a>
**A19 — Assistants allowed to edit the publication's metadata get a language "Change" that fails** · 🐞 · low.
A Copyeditor (or another assistant) whose assignment allows changes to
the publication's metadata sees "Change" beside "Current Submission
Language" on the Publication pages of a submission they are assigned to
in its current stage. They can open the panel, pick another
language and type the title and abstract, but "Confirm" only shows "An
unexpected error has occurred. Please reload the page and try again."
and the language stays as it was.
An editor or manager can make the change instead. It
needs the "Permissions" box ticked on the assistant's assignment, which
is off by default.
Basis: probe, 2026-12-30. <sup>f-a19</sup> <sup>td4</sup>
Report: refresh owed — the 3.5 claim check drove the failing Confirm on a preprint server too, as an Editorial Board Member whose role was given the Production stage; "Affects" marks OPS on 3.5 as "(code)" (2026-12-30)

<a id="a20"></a>
**A20 — The sentences on "Permissions & Disclosure" name the defaults beside saved values** · ❓ · minor.
After "Override" and a saved value, a field on Permissions & Disclosure
shows the value, unlocked, also after a reload. Yet its sentence goes on
naming the default. With "Example Society" saved as Copyright Holder it
still reads "Copyright will be assigned automatically to Alice Probe
(Author) when this is published."; Copyright Year's and License URL's
sentences stay in the same way ("… posted." on a preprint server), and
so does that of a press's Default Chapter License URL. On a published
version the sentences still speak of what will happen "when this is
published", over the values publishing filled in, and they follow later
changes of the defaults. The sentence is wrong, not the value. A
preprint whose author chose a license in the submission wizard shows the
same (OPS2).
Question: should the sentence follow the stored value, or disappear once
the field holds one? Lean: disappear, as for OPS2. It describes an
automatic fill that will not happen.
Basis: probe, 2026-12-30. <sup>f-a20</sup>

<a id="a22"></a>
**A22 — Change Submission Language: on a slow link, a title typed the moment the Title box appears is wiped** · 🐞 · low.
In "Change Submission Language For", the Title box (and on a journal or
preprint server the Abstract box) appears only once the new language is
picked, and then takes a moment to load. An editor who starts typing the
title within half a second of the box appearing sees the first letters
in the box. The box then turns pale and takes no more keys, and once it
has loaded it is empty. Confirm is then refused with "This field is
required." under Title, and nothing is stored. It needs a link on which
the box takes more than half a second to load, such as a mobile link
with half a second of delay, and typing that starts within that half
second. Keys typed later are not shown at all while the box is pale. On
an ordinary link the box has loaded before the first key.
Basis: probe, 2026-12-30. <sup>f-a22</sup>

<a id="a23"></a>
**A23 — Keywords: text erased before suggestions appear opens a list, and leaving the field adds a keyword nobody chose** · 🐞 · medium.
An editor or author types into Keywords (or another term list) and
erases the text before its suggestions appear. A moment later a
suggestion list opens under the empty field anyway, its first entry
highlighted. Text erased within a quarter second brings every keyword
on the journal's, press's or server's published items; text erased
while its suggestions load brings the suggestions for the erased text.

Leaving the field then adds the highlighted keyword as a chip that
nobody chose: Tab, a click elsewhere on the page and Enter all do it.
Save stores it, on a published version too. The chip's × removes it
before Save.

It needs published items that carry keywords. Text erased after its
suggestions have shown closes the list, as it should. The fix is a few
lines in one shared ui-library component.
Basis: probe, 2026-12-30. <sup>f-a23</sup>

<a id="a24"></a>
**A24 — The license badge is loaded from outside websites** · ❓ · minor.
On a published item whose "License" block shows the Creative Commons
badge (Rule 15a), the badge is an image the reader's browser fetches
from outside. On the first view the browser asks Creative Commons'
website, which passes it on to a second one. It remembers that, and at
each later view it asks the second website alone, whether the picture
has changed. On a reachable network the badge shows. A reader whose
browser cannot reach outside websites sees the browser's broken-image
icon with the text "Creative Commons License" in the badge's place; the
sentence and its link still show.
Question: should the apps carry the badge images themselves instead of
loading them from outside? Lean: yes. The page contacts a third party at
every view, and an offline or filtered install shows a broken image.
Basis: probe, 2026-12-30. <sup>f-a24</sup>

<a id="a25"></a>
**A25 — A rich-text box: Bold or Italic pressed after a typed space sends the rest of the word to the start of the box** · 🐞 · user-visible.
A manager types into a rich-text box (a text box with its own toolbar
of "Bold", "Italic" and other buttons), "License Terms" on Settings ›
Distribution › License for one, ends with a space, presses "Bold" or
"Italic" in the box's toolbar (or Ctrl+B) and types a word. The word
should appear, formatted, where the caret was. Only its first letter
does: the caret then jumps to the start of the box, and the rest of the
word lands there unformatted. "Existing text. " followed by Bold and
"word" reads "ordExisting text. **w**". Pressing Bold again after the
word does not end the bold: "I am ", Bold, "not", Bold, " ", Italic,
"aware", Italic, " of any." reads "**ot *aware* of any.I** am **n**".
Save keeps the text as it stands, and readers see it under "License"
on a published item's page (Rule 15). Without a space at the end of the
text before the press (a space typed in the middle of the text does not
count), or in an empty box, the word lands formatted where it is typed,
and typing fast or slowly makes no difference. Every other box of this
kind that was tried does the same: "Page Footer" (Settings › Website ›
Appearance › Setup), "Abstract" on the "Title & Abstract" page, and, on a
journal or press, "Competing Interests" under Settings › Workflow ›
Review › "Reviewer Guidance". The formatted-text boxes of *Announcements*
show the same family of fault
([its A25](U12-announcements.md#a25)).
Basis: probe, 2026-12-30. <sup>f-a25</sup> <sup>td30</sup>

<a id="a26"></a>
**A26 — The "Other license URL" address box has no name** · ❓ · minor.
On Settings › Distribution › License, the box for the address beside
the "Other license URL" choice has no name of its own: a screen reader
announces it as a bare text box, so a manager who cannot see the page
is not told that it takes the license's address. The choice before it
is announced as "Other license URL".
Question: should the box carry a name, such as the choice's own?
Lean: yes, a minor accessibility defect: every box needs a name, and
the words are already on the screen.
Basis: probe, 2026-12-30. <sup>f-a26</sup>

<a id="a27"></a>
**A27 — On MySQL and MariaDB, "Save" on "Title & Abstract" waits or fails during a Native XML import when it fills in a field for the first time on the newest submission** · 🐞 · medium · crash: server.
On a journal, press or preprint server whose database is MySQL or
MariaDB, someone else's Native XML import is running. An editor types a
first title in a second language on the submission made last before the
import and presses "Save". It should be saved at once; it is saved only when the
import ends. If the import goes on for another 50 seconds, the server
fails: "An unexpected error has occurred. Please reload the page and try
again." The page keeps the text, but nothing is stored, and after a reload
the box is empty.
Changing the title, or adding a subtitle to an older submission, saves at
once. A first "Subtitle" in the submission's own language on the newest
submission waits on some installs and not on others. On the newest
submission a first keyword ("Metadata") and, on a journal, a first
category ("Issue") are held up like the title. In the
submission wizard a first abstract is held up the same way, but the wizard sends it again by itself and nothing is lost
([→ Submission wizard, Rule 9a](U21-submission-wizard.md#autosave)).
The same fault holds up "Begin Submission"
([→ Submission wizard A32](U21-submission-wizard.md#a32),
[A33](U21-submission-wizard.md#a33)): until an import ends, the database
holds back what others store for the first time on the newest submission.
Basis: code on this version; walked on the apps' development line, 2026-12-23. <sup>f-a27</sup>

<a id="a28"></a>
**A28 — After the "Formatting" menu has been opened, the next click in Title or Subtitle leaves the box without the caret** · 🐞 · minor.
An editor opens the "Formatting" menu of Title or Subtitle, picks Bold
(or picks nothing), and clicks in the same box to go on typing. The
caret should be where the click was. Instead the click only closes the
menu, and the words typed then do not appear and are not saved. A second
click, a click in another box first, or typing on without a click works.
Basis: probe, 2026-12-30. <sup>f-a28</sup>

<a id="a29"></a>
**A29 — After "Jump to next error" is pressed, the corrected box keeps only the first letter typed** · 🐞 · minor.
An editor empties the title, presses "Save", presses "Jump to next
error", clicks in Title and types "Tidal pools". The box should read
"Tidal pools"; it reads "T". With the first letter the error line and
the pressed button go away, and the box loses the caret. A second click,
and the text goes in. The "Go to {Field}: {message}" buttons do the
same. Corrected without pressing either button, the box keeps every
letter.
Basis: probe, 2026-12-30. <sup>f-a29</sup>

<a id="a30"></a>
**A30 — An abstract a word over the limit is saved when it has a line break in it** · 🐞 · minor.
In a section with a "Word Count" of 10, an editor types eleven words
into Abstract with a line break (Shift+Enter) among them. The counter
shows "Word Count: 11/10" with the red mark, so "Save" should be
refused. It answers "Saved", and the text is there after a reload.
Eleven words in two paragraphs, or with double spaces, are refused.
Journal and preprint server; a press has no limit.
Basis: probe, 2026-12-30. <sup>f-a30</sup>

<a id="a31"></a>
**A31 — "Word Count" stays at 0 under a saved abstract on a slow connection** · 🐞 · minor.
An editor opens "Title & Abstract" of an item with a saved abstract, in
a section with a word limit. The counter should show the abstract's
words. On a slow connection, when the browser has not kept the page's
files yet, and now and then on a slow computer, it reads "Word Count:
0/{limit}" and stays so. One more word typed sets it right. Journal and
preprint server; a press has no counter.
Basis: probe, 2026-12-30. <sup>f-a31</sup>

<a id="a32"></a>
**A32 — A refusal for an over-long abstract in a closed language column names no language** · ❓ · minor.
An item's French abstract is over the section's limit, as after the
limit was lowered. An editor changes only the English subtitle and
presses "Save". The page answers "Please correct one error." and the
toast, and marks no box: the fault is in the French column, which is
closed. "Jump to next error" opens that column, where the message
stands. Journal and preprint server; a press has no limit.
Question: should the refusal name the language, or open its column by
itself? Lean: yes, a defect. The page shows an error and nothing that is
wrong.
Basis: probe, 2026-12-30. <sup>f-a32</sup>

<a id="a33"></a>
**A33 — After the keyword "0" is added, the item's next save fails and deletes all its keywords** · 🐞 · medium · crash: server.
An editor adds the keyword "0" to an article, book or preprint and
saves. When the item is opened again, the "0" has become a blank chip.
The next save fails on the server: "An unexpected error has occurred.
Please reload the page and try again." After a reload Keywords is empty,
the correct keywords included, and the error does not say so. Removing
the blank chip and saving first avoids it.
Basis: probe, 2026-12-30. <sup>f-a33</sup>

<a id="a34"></a>
**A34 — Change Submission Language: a contributor's stored family name in the new language is overwritten** · 🐞 · minor.
A contributor has a French family name and no French given name. An
editor changes the submission language from English to French. The
stored French family name should stay and the missing given name be
copied. Instead the English family name replaces the French one. A
contributor with only a French given name is left without a French
family name, where the English one should have been copied. With both
names there, both are kept.
Basis: probe, 2026-12-30. <sup>f-a34</sup>

<a id="a35"></a>
**A35 — An item published by someone working in French names the author's role in French on its English page** · 🐞 · minor.
On a journal in English and French with Copyright Holder "Author", a
manager with the interface in French publishes an English item. Its
English page should read "Copyright (c) 2026 Alice Probe (Author)". It
reads "Copyright (c) 2026 Alice Probe (Auteur-e)", and so does the
English Copyright Holder box, while the sentence of that box, read in
English, still says "Alice Probe (Author)". The reset tool run in French
writes it on every item. Whether the role belongs in the line at all is
A11.
Basis: probe, 2026-12-30. <sup>f-a35</sup>

<a id="a36"></a>
**A36 — A copyright holder typed only in the second language counts as filled** · ❓ · minor.
With "Société Exemple" saved in the French box alone, the English box is
empty but unlocked, over the sentence promising "Alice Probe (Author)".
Publishing fills the year and the license only. The English page reads
"Copyright (c) 2026 Société Exemple", and on a journal and a press the
copyright line is missing from the page's metadata for search engines
("DC.Rights").
Question: should publishing fill the primary language when only another
one is typed? Lean: yes. The sentence under the empty box promises it.
Basis: probe, 2026-12-30. <sup>f-a36</sup>

<a id="a37"></a>
**A37 — The reset writes one holder and one year on all versions of a submission** · ❓ · minor.
Version 1 of an item is Alice's; version 2 adds Ben and is published.
After the reset version 1 names "Alice Probe, Ben Probe (Author)",
though Ben is not among its contributors. On a press and a preprint
server version 1, dated 2024, also gets version 2's year, 2026.
Question: should each version get its own contributors and year? Lean:
yes. An older version stays public, and publishing gave it its own.
Basis: probe, 2026-12-30. <sup>f-a37</sup>

<a id="a38"></a>
**A38 — License setting: the Tab key switches the chosen license to "Other license URL" with an empty address** · 🐞 · user-visible.
On Settings › Distribution › License, a manager who works with the
keyboard comes to the chosen license, say "CC Attribution 4.0", and
presses Tab to go on. The choice should stay. Instead the address box
beside "Other license URL" takes the focus, and with that "Other license
URL" becomes the chosen license, with an empty address. Nothing says so
but the mark that moved. Going on with Tab to "Save" and pressing Enter
saves it ("Saved"), and after a reload the journal has no default
license. Shift+Tab from "License Terms" back into the choices does the
same. With an address already stored under "Other license URL" nothing
changes.
Basis: probe, 2026-12-30. <sup>f-a38</sup>

<a id="a39"></a>
**A39 — A national Creative Commons 3.0 license is shown as the general one** · ❓ · minor.
An item's License URL is
"https://creativecommons.org/licenses/by/3.0/us/", the United States
version of the license. Its page shows the badge and "This work is
licensed under a Creative Commons Attribution 3.0 Unported License.",
with a link to that license and not to the item's own.
Question: should a national version keep its own address and name? Lean:
yes. The page names a license the item does not carry.
Basis: probe, 2026-12-30. <sup>f-a39</sup>

<a id="a40"></a>
**A40 — Whether the second language's column closes after "Save" depends on the page opened before** · ❓ · minor.
An editor opens "Metadata" from a stage screen, opens the French column,
types a keyword and presses "Save": the column closes. Coming to
"Metadata" from "Title & Abstract" in the side menu, the same "Save"
leaves it open. "Title & Abstract" is the other way round: its column
stays open, and closes when the editor came from "Metadata". What was
typed is saved either way.
Question: should the column stay open after "Save" on both pages,
whatever was opened before? Lean: yes, a minor defect. A column that
closes hides what was just typed, and nothing on the page explains the
difference.
Basis: test run, 2026-12-30. <sup>f-a40</sup>

<a id="a41"></a>
**A41 — Change Submission Language: a refusal for an over-long abstract does not show its reason** · 🐞 · minor.
In a section with a "Word Count" of 5, an editor picks another language
in the panel "Change Submission Language For", types an abstract of nine
words and presses "Confirm". "The abstract is too long. It should be 5
words or less. It is currently 9 words long." should appear under
Abstract, as "This field is required." does there when the box is empty.
Nothing appears under it. The toast "The form was not saved because 1
error(s) were encountered. …" and "Please correct one error." say only
that something is wrong; the counter's "Word Count: 9/5" is the one hint.
The reason is in the "Go to Abstract: …" button alone, which the page
does not show. Journal and preprint server; a press asks for no abstract
here.
Basis: test run, 2026-12-30. <sup>f-a41</sup>

<a id="a42"></a>
**A42 — An item in a language other than the journal's primary one is handed to harvesters and indexers without its copyright holder** {OJS OMP} · 🐞 · low.
On a journal whose primary language is English, with "Copyright Holder"
set to "Author" on Settings › Distribution › License, an article
submitted in French is published. Its page names the author as holder in
both languages, and the records made from it should too. Instead the
page's "DC.Rights" tag
([Search engine metadata & analytics](U20-search-engine-metadata-and-analytics.md))
gives the license alone, the MARC21 record's rights field
([OAI-PMH](U19-oai-pmh.md)) reads "Copyright (c) 2026" with no name, and
the PubMed file ([Import & export](U63-import-export.md)) has no
copyright line. On a press the book's page lacks the "DC.Rights"
sentence the same way. The holder is stored in the primary language
only, and these outputs ask for the item's own. The article submitted in
English beside it is right in all of them.
Basis: probe, 2026-12-30 and 2027-01-02. <sup>f-a42</sup>

### OMP

<a id="omp1"></a>
**OMP1 — Copyright line outside the License block** · ✅ · minor.
The catalog's book page prints "Copyright (c) {year} {holder}" as its
own line whenever both are set. The "License" block below carries only
the badge (or link) and the press's License Terms. A journal and a
preprint server put the copyright line inside the block and show it
only with a license. Different page, same data: a presentation choice
of the press templates.
Basis: probe, 2026-12-30. <sup>f-omp1</sup>

<a id="omp2"></a>
**OMP2 — No abstract policy on a press** · ✅ · minor.
The press's Title & Abstract page never requires the abstract and shows
no word counter. A press has no abstract settings to apply: its series
window has neither "Word Count" nor "Do not require abstracts".
Basis: probe, 2026-12-30. <sup>f-omp2</sup>

<a id="omp3"></a>
**OMP3 — Older reset-permissions wording** · ❓ · minor.
The press's Permissions tab describes the tool as attaching permissions
"permanently" to published content and confirms with "Are you sure you
wish to reset permissions data already attached to monographs?". It
lacks the journal's and preprint server's warning that the action cannot
be undone and may re-license work. The tool does the same thing on all
three.
Question: align the press text with the others? Lean: yes. The caution
is the point of the paragraph.
Basis: probe, 2026-12-30. <sup>f-omp3</sup>

<a id="omp4"></a>
**OMP4 — Default Chapter License URL for edited volumes** · ✅ · user-visible.
On an Edited Volume, the Permissions & Disclosure page adds "Default
Chapter License URL", locked with an Override link and a sentence naming
the license it inherits (Fields & validation). A Monograph has no such
field. Chapters are a press-only
object.
Since: live-probed 2026-08-28 · Basis: probe, 2026-12-30. <sup>f-omp4</sup>

<a id="omp5"></a>
**OMP5 — Book page: with press License Terms and no book license, a "License" link reloads the page** · 🐞 · low.
When a press has set License Terms (Settings › Distribution ›
"License") and a book has no License URL of its own, the book page's
"License" block shows a link labelled "License" above the terms.
Clicking it reloads the book page. A journal and a preprint server show
the heading and the terms alone in that case.
A reader meets it on the page of every book without its own License
URL, once the press has terms.
Since: live-probed 2026-08-28 · Basis: probe, 2026-12-30. <sup>f-omp5</sup>

<a id="omp6"></a>
**OMP6 — A Thema category's heading typed in full is not listed** · 🐞 · minor.
On a press with "Thema Subjects" on, an editor or author who types a
category's whole heading into Subjects does not find that category in
the list, while its code or a part of its heading lists it (Rule 7c).
At "Allow free-text …" Enter then keeps the words as free text with no
code: "History" typed and entered makes a chip "History", the category
"History" (code NH) picked by its code makes a second, both are saved,
and the reopened page shows two identical chips, only one of them the
category. At "Only allow Thema subject categories." the category cannot be added
by its heading: "Historical adventure fiction" typed lists nothing and
Enter adds nothing; "History" typed lists 29 other categories and Enter
adds "History of art". The rule that drops a suggestion equal to the
typed text (Rule 7b) was made for free-text terms; for a category it
drops the code the user meant to pick.
Since: 2026-12-07 (pkp/pkp-lib#9906) · Basis: probe, 2026-12-30. <sup>f-omp6</sup>

<a id="omp7"></a>
**OMP7 — The reset leaves the chapters' licenses as they were** · ❓ · minor.
A press moves from CC Attribution 4.0 to CC Attribution-ShareAlike 4.0
and runs the reset. The License URL of a published Edited Volume
follows, while its Default Chapter License URL and its chapters keep CC
Attribution 4.0, which publishing had given them (Rule 12a).
Question: should the reset carry the new license to the chapters as
well? Lean: yes. The book's page and its chapters' pages otherwise show
readers different licenses.
Basis: probe, 2026-12-30. <sup>f-omp7</sup>

### OPS

<a id="ops1"></a>
**OPS1 — The submitting author edits their own preprint** · ✅ · user-visible.
On a preprint server the Author role grants the metadata-edit permission
by default, so the author's Title & Abstract and Metadata pages
save like an editor's until the preprint is posted or scheduled. On a journal or
press the Author role does not grant it, and the author's pages are
read-only from submission onward. This matches the preprint model:
authors prepare their own preprint for posting.
Since: live-probed 2026-08-28 · Basis: probe, 2026-12-30. <sup>f-ops1</sup>

<a id="ops2"></a>
**OPS2 — The license sentence names the server default beside the author's choice** · ❓ · minor.
On a preprint whose author picked a license in the submission wizard,
Permissions & Disclosure shows License URL filled with that choice and
unlocked (no Override). Yet the sentence beneath still reads "The
license will be set automatically to {server default} when this is
posted." Posting keeps the author's choice. The sentence is wrong, not
the value.
The same sentence stays beside an editor's override in every app (A20).
Question: should the sentence follow the stored value, or disappear once
the field is filled? Lean: disappear. It describes the automatic fill,
which will not happen.
Since: live-probed 2026-08-28 · Basis: probe, 2026-12-30. <sup>f-ops2</sup>

<a id="ops3"></a>
**OPS3 — In French the "posted" banner and the three sentences of "Permissions & Disclosure" are raw codes** · 🐞 · low.
With the interface in French (Canada), a preprint server shows raw codes
where French words belong:
- on every Preprint page of a posted version, the Author's banner reads
  "##publication.editDisabled##" (English "This version has been posted
  and can not be edited.");
- on Permissions & Disclosure, before and after posting, the sentence of
  "Titulaire du droit d'auteur" (Copyright Holder) reads
  "##submission.copyrightHolder.description##", that of "Année du
  copyright" (Copyright Year)
  "##publication.copyrightYearBasis.submissionDescription##", and, when
  the server has a default license, that of "URL de la licence" (License
  URL) "##submission.license.description##" (English "Copyright will be
  assigned automatically to {holder} when this is posted.", "The
  copyright year will be set automatically based on the posted date."
  and "The license will be set automatically to {license name} when this
  is posted.").

A French-speaking Author is not told why the pages are locked, and an
editor is not told which holder, year and license posting will fill in.
Expected: French words, as a journal and a press show on the same
screens (the Author's banner "Cette version a été publiée et ne peut pas
être modifiée.", the three sentences in French), and as the editors'
banner of Rule 8 reads in all three apps ("Attention: cette version a
été publiée. Tout modification pourrait se répercuter sur le contenu
publié."). The Preprint menu entries, page headings and status line
around these codes are [Workflow screen & stage
access](U24-workflow-screen-and-stage-access.md#a11)'s finding, and why
a missing French text shows as a code at all is [Languages &
locales](U57-languages-and-locales.md), its Rule 21a.
Basis: probe, 2026-12-30. <sup>f-ops3</sup> <sup>td31</sup>

### Retired

<a id="a7"></a>
**A7 — The abstract limit and requirement are enforced** · ✅ · retired. Overturned: not a bug.

<a id="a9"></a>
**A9 — The wizard does ask for the plain language summary** · ✅ · retired. Not on this version.

<a id="a16"></a>
**A16 — The Author's Save on a new version of a published item is offered and refused** · ✅ · retired. Not on this version.

<a id="a17"></a>
**A17 — The Author's Contributors page offers editing on a new version of a published item** · ✅ · retired. Not on this version.

<a id="a18"></a>
**A18 — A Site Administrator without a manager role cannot save** · ✅ · retired. Not on this version.

<a id="a1"></a>
**A1 — Requiring a plain language summary blocked every other save** · ✅ · retired. Not on this version.

<a id="ojs1"></a>
**OJS1 — Editors are offered a language "Change" on an article published as Author's Original, and every change is refused** · ✅ · retired. Not on this version.

<a id="ojs2"></a>
**OJS2 — A scheduled article's terms** · ✅ · retired. Overturned: not a bug.

<a id="a10"></a>
**A10 — Term suggestions did not follow the rule on the press and the preprint server** · ✅ · retired. Fixed upstream (pkp/pkp-lib#12163).

<a id="a21"></a>
**A21 — Withdrawn from this register** · ✅ · retired. Kept outside this repo.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-30: OJS
`1838d13871` and OMP `079b6c4f89` (both lib/ui-library `0f33b2fca9`),
OPS `807f78b9f5` (lib/ui-library `71c96fb7a6`), all three with lib/pkp
`8b5600c3fc`; `src` is identical in the two ui-library commits. Paths
without an app are the same file in the three. The body and the register
were driven line by line on those commits on 2026-12-30, in every app
that has the surface, twice, on scratch journals, presses and servers;
the two runs agree. Two things were not: the MySQL and MariaDB paragraph
of Rule 4 (f-a27), and a section carried over by an upgrade from 3.3
(td11). Every "Live-probed 2026-12-30" records that drive, by the kept
scripts `K1/k1.js` to `K6/k6.js` in
`lines/stable-3_5_0/shared/playwright/checks/U40-stable-3_5_0/`; a note
names its script by the folder (K2). Unless a note names this version, a
probe with an older date was driven on the apps' development line; it
stays as the history of the claim.

<a id="fn-a"></a>
**a — the pages and their navigation.** The side menu's entries are
pushed by the workflow navigation builders
(`useWorkflowNavigationConfigOJS.js` / `…OMP.js` / `…OPS.js`, editorial
and author variants): `titleAbstract` (`publication.titleAbstract`,
"Title & Abstract"), `metadata` (`article.metadata` /
`submission.metadata` [OMP override] / `submission.informationCenter.metadata`
[OPS] — all render "Metadata") and `license`
(`publication.publicationLicense`, "Permissions & Disclosure"), pushed
only in the editorial builders inside the
`permissions.canAccessProduction` block — the author builders never push
it, in any app. No builder has an entry for the data availability
statement. The entries stand straight under the group's heading, one
group per submission, no version named. The pages mount
`WorkflowPublicationForm` via
`PublicationConfig.{titleAbstract,metadata,license}` in
`workflowConfigEditorialOJS.js` / `workflowConfigAuthorOJS.js`; OMP and
OPS inherit those blocks through the config deep-merge
(`useWorkflowConfigOMP.js` / `useWorkflowConfigOPS.js`). The editorial
group is listed on `canAccessPublication` (`useWorkflowPermissions.js`:
an editorial role among the active stage's `currentUserAssignedRoles`);
`canAccessProduction` asks the same of the Production stage as well.
Rosters and headings driven on this version by
[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md),
its Rules 9 and 10. The OPS author view has no "Workflow" group; its menu
ends with "Discussions" (`submission.queries.production` in OPS's own
locale). Live-probed 2026-08-28 (scratch journal, press and server,
manager and author accounts): headings "Publication: Title & Abstract" /
"Publication: Metadata" / "Publication: Permissions & Disclosure" (OPS
"Preprint: …"); no "Permissions & Disclosure" for the Author on any app;
a Copyeditor assigned on a Submission-stage item read "You don't currently
have access to that stage of the workflow." on the other stage screens,
and reached the pages on a Copyediting-stage item (OJS, OMP).
Live-probed 2026-12-30 (Rule 1; Actors rows 1, 2; K1): note td1.

<a id="fn-b"></a>
**b — the edit gate.** Client: `useWorkflowPermissions.js` —
`canEditPublication = submission.canCurrentUserChangeMetadata`, then
forced to false when the active stage's `currentUserAssignedRoles` holds
the Author role and any of the submission's publications is
`STATUS_PUBLISHED` or `STATUS_SCHEDULED`, whichever version is shown. The
property is the submission's, from
`submission/maps/Schema.php::canChangeMetadata()`: true when one of the
user's stage assignments has `canChangeMetadata`; without any assignment,
true for the Site Administrator and Journal Manager role levels; an
assigned user without the flag gets false, whatever their other roles.
Server (`PKPSubmissionController::editPublication()`): the site admin
role passes outright; otherwise
`Repo::submission()->canEditPublication($submissionId, $userId)` — true
for any user holding a manager-level role in the context
(`_canUserAccessUnassignedSubmissions()`, roles in
`UserGroup\Repository::NOT_CHANGE_METADATA_EDIT_PERMISSION_ROLES` =
`[ROLE_ID_MANAGER]`; OJS "Editor" and "Production editor" are
manager-level groups), else false when any publication of the submission
is published or scheduled and the user has no assignment outside the
Author role, else true iff some assignment has `canChangeMetadata`. The
screen is therefore stricter than the server for a manager assigned in
another role. Assignment default: `stageAssignment\Repository::build()`
copies the group's `permitMetadataEdit`; `registry/userGroups.xml` sets it
true for manager, editor, productionEditor and sectionEditor on OJS/OMP,
for manager, sectionEditor AND author on OPS; the others have no attribute
(false). `AddParticipantForm` (`addParticipantForm.tpl` checkbox
`canChangeMetadata`, label `stageParticipants.canChangeMetadata`) sets it
per assignment and forces true for `ROLE_ID_MANAGER` groups. Role setting
label `settings.roles.permitMetadataEdit` ("Permit submission metadata
edit."); the box, its defaults and what changing the role does were driven
on this version by [Stage participants](U35-stage-participants.md), its
Rule 4b and Settings.
Live-probed 2026-08-28 on all three apps: the "Permissions" box labelled
"Allow this person to make changes to the publication, such as the title,
abstract, metadata and other publication details. You may wish to
revoke this privilege if the submission has received a final check and
is ready for publication.", unticked by default for a Copyeditor (OJS,
OMP); with it unticked the Copyeditor's (OPS: Moderator's) Title &
Abstract had Save disabled and nothing typed persisted, with it ticked
Save worked and persisted. A Section Editor on the default assignment
saved on all three apps. Roles settings › Author › "Permit submission
metadata edit.": unticked on the journal and press, ticked on the
preprint server. An unassigned manager, and `admin` holding the manager
role, saved on all three.
Live-probed 2026-12-30 (Rule 2; Actors row 3; Settings; K1): notes td2,
td3, td13, td14. The role's box arrived ticked and greyed for the
manager-level roles, ticked for Section Editor (Series Editor,
Moderator) and unticked for Guest Editor (OJS), every assistant role
read, Translator and, on OJS and OMP, Author; ticked for Author on OPS.
A manager-level assignment has no "Permissions" box in "Assign
Participant" or "Edit Assignment". Changing a role's box rewrote every
existing assignment in that role, both ways, and no other role's. OPS
lists five roles: Preprint Server manager, Moderator, Author, Reader,
Editorial Board Member; its "Assign Participant" offers the first three.

<a id="fn-c"></a>
**c — loading, saving, logging.** `WorkflowPublicationForm.vue` fetches
`submissions/{id}/publications/{pubId}/_components/{formName}`, sets
`form.canSubmit = props.canEdit` (→ `FormPage.vue` disables the submit
button when `!canSubmit`; fields are not disabled — A8), and shows
`noFieldsMessage` when the form has no fields. Route roles for
`_components/{metadata,titleAbstract,changeLanguageMetadata}`:
MANAGER, SUB_EDITOR, ASSISTANT, AUTHOR; for `identifier` and
`permissionDisclosure`: MANAGER, SUB_EDITOR, ASSISTANT (no author) —
`PKPSubmissionController::getGroupRoutes()`, OMP re-registers
`permissionDisclosure` with the same roles. Save: `PUT
submissions/{id}/publications/{pubId}` → `editPublication()`: policy
+ gate (fn-b), `Repo::publication()->validate()` (400 with per-field
errors), `Repo::publication()->edit()`, which writes the event-log entry
`SUBMISSION_LOG_METADATA_UPDATE` with message
`submission.event.general.metadataUpdated` ("Submission metadata
updated"), `userId` = the real signed-in user (`Validation::loggedInAs()`)
when Login As is active; the row names that user alone, as
[Submission activity log & notes](U38-submission-activity-log-and-notes.md)
drove it on this version (its Rule 4b). No mailable, no notification in `edit()`; `event(new
MetadataChanged($submission))` is fired but no listener exists. Form strings: `common.saving`/`form.saved`,
`form.errorOne`/`form.errorMany`, `validator.required`. Localized
loading: `getLocalizedForm()` puts the submission locale first and makes
it the only visible locale; the `locales` list is the context's
submission-metadata locales plus the publication's own languages.
Live-probed 2026-08-28 on all three apps (manager): a successful save
shows "Saving" then "Saved" in the form footer; clearing the Title and
pressing Save sent no request and showed "Please correct one error. Go
to Title: This field is required. Jump to next error" with "This field
is required." under Title; a server-refused save (an invalid License
URL override) showed the field message, the footer summary and the
toast "The form was not saved because 1 error(s) were encountered.
Please correct these errors and try again.", with "Saving" clearing and
no "Saved". Two-language journal (`en` + `fr_CA`): the form opened with
the English column only; the `.pkpFormLocales` bar showed a "French
(Canada)" button and an "English" primary label; pressing the button
showed both columns, French headings "Title in French (Canada)" etc.
with no required marker, English headings "1/2 languages completed" /
"0/2 languages completed"; a French title saved and the form reopened
on English. Same bar on the Metadata page ("Keywords in French
(Canada)"). Live-probed 2026-09-09 (Rule 10; all three apps): leaving a
Publication page with an unsaved edit, by opening "Metadata" or by another address, opened no
browser dialog and no app prompt, in the editable and the read-only
state alike (a dialog listener armed before each switch; the typed text
gone on return). Live-probed 2026-09-28 (Rule 10 on Permissions &
Disclosure; all three apps, scratch manager): Copyright Holder
overridden, "Unsaved Holder I28" typed, the side menu's "Title &
Abstract" opened: no browser dialog, no app prompt; back on Permissions
& Disclosure the field was locked and empty with "Override" again.
Live-probed 2026-12-30 (Fields; Rules 3, 4, 10; Side effects; K1, K2,
K3). The second language's boxes are headed "French (Canada)" on screen;
"Title in French (Canada)" is the accessible name. The bar shows one
other language at a time. With a third language ticked and French then
unticked under "Metadata", a submission holding a French title kept
"French (Canada)" in its bar and its neighbour without one had no bar.
The globe icon is in every multilingual box of both columns from the
moment the form opens. The column stayed open after Save on "Title &
Abstract" and closed on "Metadata", its text saved, each page opened from
a stage screen; from the other page: f-a40. After a refused save
the "Go to …" buttons measure 1 × 1 pixel; "Save" is greyed until the
field changes. With two errors "Jump to next error" goes to Title every
time, and pressed with the Enter key it stops short of the field
([Journal identity & about pages
A16](U07-journal-identity-and-about-pages.md#a16);
[docs/issues/U59-A6-jump-to-next-error-stays-on-first-field.md](../../../../docs/issues/U59-A6-jump-to-next-error-stays-on-first-field.md)).
An empty Title sent no request and showed no "Saving"; a refusal by the
server cleared "Saving" without "Saved". A save with nothing changed
adds a log line too, a refused one none; the reset adds one per version.
"Create New Version" adds "Submission metadata updated" beside "A new
version was created." No mail to any person of the submission and no new
notification.

<a id="fn-d"></a>
**d — Title & Abstract.** `PKP\components\forms\publication\TitleAbstractForm`:
`prefix` (`FieldText`, `common.prefix`, description
`common.prefixAndTitle.tip`), `title` (`FieldRichText`, required),
`subtitle` (`FieldRichText`), `abstract` (`FieldRichTextarea`, `isRequired`
+ `wordLimit` from the constructor), and nothing else. Constructor
callers: `SubmissionController::getPublicationTitleAbstractForm()` of OJS
and OPS passes the section's `wordCount`, cast to an integer on OJS and
as stored on OPS (note td11), and `!abstractsNotRequired`; OMP does
not override it, so the base defaults (limit 0, not required) apply
(OMP2). `FieldRichText.vue` valid elements `b,i,u,sup,sub` (one-line);
`FieldRichTextarea.vue` shows `publication.wordCount` ("Word Count:
{$count}/{$limit}") with an error icon when over. The abstract sets no
toolbar of its own and keeps the component's default, `FieldRichTextarea.php`
`bold italic superscript subscript | link`. Server-side:
`Repo::publication()->validate()` requires `title[primaryLocale]` when
`submissionProgress` is empty (falling back to the stored title); the OJS
and OPS overrides refuse an empty required abstract
(`author.submit.form.abstractRequired`) and, per language, one over the
section's limit (`publication.wordCountLong`, "The abstract is too
long. …").
Live-probed 2026-08-28 on all three apps (manager): field labels Prefix
("Examples: A, The"), Title (required), Subtitle, Abstract (required on
OJS/OPS, plain on OMP); the Title/Subtitle toolbar is hidden until the
editor has focus and consists of one "Formatting" drop-down opening
Bold, Italic, Underline, Superscript, Subscript; the Abstract's visible
toolbar is Bold, Italic, Superscript, Subscript, "Insert/edit link". On a
section with word count 20 (OJS, OPS) a 40-word abstract showed "Word
Count: 40/20" with a red inline icon and Save was refused by the server
(400) with "The abstract is too long. It should be 20 words or less. It
is currently 40 words long."; an emptied abstract sent no request and
showed "This field is required." (A7). On OMP: no counter, 40 words and
an empty abstract both saved (OMP2).
Live-probed 2026-12-30 (Fields; Rule 5; K2): notes td5 to td7, td9 to
td11.

<a id="fn-e"></a>
**e — Metadata page and term suggestions.** `PKPMetadataForm`: fields
added only when `enabled()` — `keywords`/`subjects`/`disciplines`/
`supportingAgencies` (`FieldControlledVocab`, symbolic
`CONTROLLED_VOCAB_SUBMISSION_{KEYWORD,SUBJECT,DISCIPLINE,AGENCY}`;
context key `agencies` for the last),
`coverage`/`rights`/`source`/`type` (`FieldText` with tooltips),
`dataAvailability` (`FieldRichTextarea`, note f), `pub-id::publisher-id`
(when `enablePublisherId` contains `publication`), in that order.
`noFieldsMessage` literal in the workflow config: "No metadata fields
are currently enabled.". Suggestions: `FieldControlledVocab.vue` GETs
`vocabs?vocab=…&submissionId=…&term=…&locale=…`
(`PKPVocabController::getMany()`, roles MANAGER/SITE_ADMIN/SUB_EDITOR/
ASSISTANT/AUTHOR): since pkp/pkp-lib#12163 (lib/pkp `a607062f75`)
entries of that vocabulary on published versions in the context
(`withContextIdAndPublishedPublications()`), in the requested locale,
filtered by the typed term (a partial, case-insensitive match; the
controller caps the list at 200, read not driven; a press's Thema
categories add at most 30, fn-n); `allowCustom: true` (`false` in a
press's Subjects at Thema `require`, fn-n).
`FieldControlledVocab.setSuggestions()` drops every answer whose name
equals the typed text (`this.inputValue !== suggestion.value.name`), so
a term typed in full is listed once (test run 2026-11-12, fn-s2), a
Thema category included (OMP6). Every typing sends a fresh request about
a quarter of a second after the typing stops, so nothing is cached
between reads. Live-probed 2026-08-28 on all three apps (manager,
scratch context): with every item disabled the page showed "No metadata
fields are currently enabled." with no form and no Save; with everything
enabled the labels ran Keywords, Subjects, Disciplines, Supporting
Agencies, Coverage, Rights, Source, Type, then Publisher ID; every item
carries a hover tooltip with its help text (Coverage: "Coverage will
typically indicate a work's spatial location (a place name or geographic
coordinates), temporal period (a period label, date, or date range) or
jurisdiction (such as a named administrative entity)."; Publisher ID:
"The publisher ID may be used to record the ID from an external
database. For example, items exported for deposit to PubMed may include
the publisher ID. This should not be used for DOIs."); Coverage disabled
→ hidden, re-enabled → "Pacific Ocean, 2020" back. A typed keyword
became a chip with a "Remove ocean acidification" button; an unknown
term was accepted; both persisted after Save and reload. Live-probed
2026-09-18 (Rules 7a, 7b; the Fields row), a scratch journal's manager
typing a shared stem on a queued submission, OJS at lib/pkp
`14473fe784`: offered were the terms of two published submissions of the
journal; not offered were the terms of a queued and of a declined
submission, the term of a published submission of a second scratch
journal (offered there, to that journal's manager), a French (Canada)
term while typing in the English field (offered in the French field
only, which offered no English one), and any keyword while typing in
Subjects. A queued submission's term was not offered until that
submission was published, then offered at the next typing with the
reading window not reloaded; a second term saved on an already published
version was offered at the next typing; after "Unpublish" on one source
its term was no longer offered. An Author typing the stem in the
wizard's "Details" Keywords got the same list as the manager. Mid-word
and upper-case typing matched. On all three apps: a click on an option
added the chip; a term already a chip on the field was still offered,
picking it or typing it again with Enter showed a second identical chip,
Save answered "Saved" and the reopened page showed the term once.
Live-probed 2026-12-30 (Fields; Rules 6, 7a, 7b; K3): notes td8, td12.
In every app the typed text stood first, part of a word and capitals
matched, and each list offered its own terms in its own language; a
queued, a declined, a scheduled and an unpublished-again source were not
offered, nor another context's terms. A scheduled article's term ("tidal
scheduled") was not listed until its issue was published, and then at
the next typing; a book and a preprint scheduled by date were not
offered either. Code:
`ControlledVocab::scopeWithContextIdAndPublishedPublications()` keeps
`STATUS_PUBLISHED` alone, and OJS `Repository::setStatusOnPublish()`
gives `STATUS_SCHEDULED` for an issue not yet published.

<a id="fn-f"></a>
**f — the data availability statement.** `PKPMetadataForm`: one
`FieldRichTextarea` `dataAvailability` (label
`submission.dataAvailability`, "Data Availability Statement"; tooltip
`manager.setup.metadata.dataAvailability.description`), after `type`,
added when the context's `dataAvailability` setting is truthy, never
required. No toolbar of its own, so the component's default (note d).
Reader templates render the stored statement without consulting the
setting (fn-l). Live-probed 2026-08-28 on all three apps: the
statement persisted, and stayed on the item's page after the setting was
unticked.
Live-probed 2026-12-30 (Fields; Rule 16; K3): notes td8, td25.

<a id="fn-g"></a>
**g — Permissions & Disclosure.** `PKPPublicationLicenseForm`:
`copyrightHolder` (`FieldText`, multilingual, description
`submission.copyrightHolder.description` with the context-derived
holder: author string / `copyrightHolderOther` / context name),
`copyrightYear` (description `publication.copyrightYearBasis.issueDescription`
when the context's `copyrightYearBasis` is `issue`, else
`…submissionDescription`), `licenseUrl` (description
`submission.license.description` naming the CC option label or the raw
URL). Each has `optIntoEdit` = "no stored value" (licenseUrl: also
"context has a default"), `optIntoEditLabel` `common.override`;
`FieldText.vue` renders the input disabled with the "Override" button
until pressed. OMP `PublicationLicenseForm` extends it and adds
`chapterLicenseUrl` (`publication.chapterDefaultLicenseURL`) when the
submission's `workType` is `WORK_TYPE_EDITED_VOLUME` (OMP4); OPS uses the
base form. Schema: `licenseUrl` validation `url`, `copyrightYear`
integer (`lib/pkp/schemas/publication.json`). OPS's
`LicenseUrlForm` (radio list of CC licenses + "Other license URL") is the
wizard's License section (`SubmissionHandler::getEditorsStep()`), owned
by *Submission wizard*; it writes the same `licenseUrl`. Live-probed
2026-08-28 on all three apps (scratch manager, holder "Author", CC
Attribution 4.0, terms set): the three inputs arrived disabled and empty
with an "Override" button each; descriptions verbatim — "Copyright will
be assigned automatically to Alice Probe (Author) when this is
published." (OPS "… posted."), year sentence OJS at issue basis "The
copyright year will be set automatically when this is published in an
issue.", OMP "The copyright year will be set automatically based on the
publication date.", OPS "… based on the posted date.", license "The
license will be set automatically to CC Attribution 4.0 when this is
published." (OPS "… posted."; with "Other license URL"
`https://example.org/license` the raw address, rendered as a link).
Override → "Example Society" → Save → reload: value kept, input
enabled, no Override; cleared and saved → disabled, empty, Override
back. `not a url` in License URL: refused with "This is not a valid
URL." under the field, the footer summary and the toast of fn-c. On the
control context (no holder chosen, no license, no terms): holder
sentence named the context's name; License URL enabled with no
description and no Override. OPS wizard-created preprint (license "CC
Attribution-ShareAlike 4.0" chosen): License URL filled and enabled, no
Override, description still "The license will be set automatically to
CC Attribution 4.0 when this is posted." (OPS2; the description is a
fixed sentence). Live-probed 2026-09-28 (Fields "License URL" and
"Default Chapter License URL", A20; OJS, OMP and OPS, scratch manager,
three runs, identical): before any context license the field was
editable with no description and no Override (OMP's chapter field the
same); after "Author" and "CC Attribution 4.0" were saved on Settings ›
Distribution › License (`PUT contexts/{id}` 200) the fields arrived
locked with "Override", the holder sentence naming "Ava Author (Author)"
and the license sentence "CC Attribution 4.0" (OPS "… posted."). License
URL overridden, `https://creativecommons.org/licenses/by-nc/4.0` typed,
Save (`PUT publications/{id}` 200, "Saved"): on the same page and after
a reload the value kept, the input enabled, no Override, and the
sentence still "The license will be set automatically to CC Attribution
4.0 when this is published." (OPS "… posted.") — the sentence stays
beside an editor's override in every app, not only beside the OPS
wizard's choice.
Live-probed 2026-12-30 (Fields; Rule 11; A20; K5), all three apps: the
boxes arrived empty and disabled, the value in the sentence alone.
Copyright Year kept -5 and 99999; "abcd" and "20.5" were refused with
"This is not a valid integer."; a stored 0 came back locked, showing
"0". License URL refused "not a url", "example.org/license" and
"www.example.org", took an https and an ftp address, and cut the spaces
around one. "Override" and "Save" with nothing typed stored nothing. A
cleared and saved field stayed open on the same page and was locked
again after a reload.

<a id="fn-h"></a>
**h — publish-time fill.** `PKP\publication\Repository::publish()`:
after `setStatusOnPublish()`, when the new status is `STATUS_PUBLISHED`
(not scheduled) and the field is empty, sets `copyrightHolder`,
`copyrightYear`, `licenseUrl` from
`Submission::_getContextLicenseFieldValue()`. Per app: holder —
`copyrightHolderType` author → `[$context->getPrimaryLocale() => $publication->getAuthorString($authorUserGroups)]`,
context/null → context name, other → `copyrightHolderOther`; license →
context `licenseUrl`; year — OJS: `date('Y')` then, per
`copyrightYearBasis`, `submission` → year of `datePublished`, `issue` →
the issue's `datePublished` year when the publication has an issue with
a date (else stays the current year); OMP: year of `datePublished` when
set; OPS: year of `datePublished` unconditionally (A2 when null).
`getAuthorString()`: f-a11. A scheduled article is filled when its issue is
published, which runs the same `publish()`. Live-probed 2026-08-28 on
all three apps (scratch manager; OJS "Schedule For Publication", OMP
"Publish", OPS "Post"): with the holder
overridden to "Example Society", the reopened page showed Copyright
Holder "Example Society", Copyright Year "2026", License URL
`https://creativecommons.org/licenses/by/4.0`, all enabled without
Override; without an override the holder became "Alice Probe (Author)";
on the control context (no license) the holder became the context's
name, the year 2026 and License URL stayed empty and editable; with an
empty custom statement the holder published as empty (A12). OJS issue
basis: an article published into a back issue dated 2025-06-15 got
"2025" (landing "Copyright (c) 2025 Alice Probe (Author)"). OJS
scheduled ("Status: Scheduled"): all three fields still empty, disabled,
with Override; the article page answered 404. The OPS "Post" flow is two-tiered: the Production stage
action reads "Post the preprint" and navigates to the publication
screen, whose "Post" control opens the legacy modal (title "Post the
preprint", confirmation "All requirements have been met. Are you sure
you want to post this?", submit "Post"); after posting the control is
"Unpost", asking "Are you sure you don't want this to be posted?".
Live-probed 2026-12-30 (Rule 12; K5): notes td17 to td19, f-a35, f-a36,
f-omp7. On all three apps a scheduled item's empty fields stayed empty
and locked and were filled when it went live; an override was kept and
shown on the item's page; values stayed through "Unpublish" and a second
publishing though the defaults had changed.

<a id="fn-i"></a>
**i — Change Submission Language.** Readout component
`WorkflowChangeSubmissionLanguage.vue`:
`submission.list.changeSubmissionLanguage.currentLanguage` ("Current
Submission Language:") + `submission.metadataLocales[submission.locale]` +
link `…buttonLabel` ("Change") `v-if="canChangeSubmissionLanguage"`.
Mounted: on every stage screen's primary items with
`canChangeSubmissionLanguage: false` (editorial AND author OJS configs,
inherited by OMP/OPS); on the Publication pages via
`PublicationConfig.common.getPrimaryControlsLeft` in the EDITORIAL
config only, guarded
`submission.status !== STATUS_PUBLISHED && submission.publications.length < 2`
(OJS block inherited by OMP; OPS re-states it in
`workflowConfigEditorialOPS.js` with the relation dropdown) with
`canChangeSubmissionLanguage` from `useWorkflowPermissions.js` (=
`canPublish || canEditPublication`). The author configs'
`getPrimaryControlsLeft` (OJS, and OPS's override) push only the version
control — no readout on the author's Publication pages. Modal
`WorkflowChangeSubmissionLanguageModal.vue` (title
`…changeSubmissionLanguage.title`, description = the publication's full
title) + `workflowChangeSubmissionLanguageModalStore.js`: fetches
`_components/changeLanguageMetadata`
(`ChangeSubmissionLanguageMetadataForm`: radio `locale` labelled
`submission.submit.submissionLocale` with `…languageDescription`; group
`metadata` shown when a different locale is picked, holding `FieldHTML`
`…metadataDescription` and the `TitleAbstractForm` fields that are
`isRequired` — title always, abstract when the section requires it —
de-multilingualized to the chosen locale, description
`…metadataDescription.{title,abstract}`; buttons
`common.confirm`/`common.cancel`), repopulates the boxes from the
publication's stored values on locale change (`setCustom`), PUTs to
`…/changeLocale`, `window.location.reload()` on success. Server
`PKPSubmissionController::changeLocale()` (roles MANAGER/SUB_EDITOR, the
route group it shares with decisions and versions; publication-write
policy): refuses with `api.submission.403.cantChangeSubmissionLanguage`
when no locale, more than one publication, or the publication's status
is `STATUS_PUBLISHED` — `STATUS_SCHEDULED` passes (A5); merges
multilingual props, runs `editPublication()`, then
`copyMultilingualData()` (submission-file `name`; author
`givenName`/`familyName`/`preferredPublicName`; affiliation `name` —
copied from the old locale only where the new locale is empty), then
`edit()` on the submission (`locale` validated against the context's
supported submission locales). Live-probed 2026-08-28 on all three apps
(two-language scratch contexts, `en` + `fr_CA`; manager, section editor
/ series editor / moderator, copyeditor, author): stage screens showed
"Current Submission Language: English" with nothing after it (OJS four
stages, OMP five, OPS Production); every Publication entry showed the
readout plus "Change" for the manager and the section editor; an
assistant assigned to the CURRENT stage with the permission off (OJS,
2026-08-28) reached the pages read-only — Save present but disabled
(Rule 10) — and had the readout with "Change" in place once an editor
ticked her assignment's permission (the permission-off readout state was
not separately captured; the `canPublish || canEditPublication` guard
hides the link, not the pages); the Author saw the readout on stage
screens only (OJS/OMP) and, on OPS, no stage screen and no readout on
any page. Panel: pre-title line with the submission id, h1 "Change
Submission Language For", subtitle the title, radio group "Submission
Language *" ("Required") with the description quoted in Rule 13b,
options "English" (checked) / "French (Canada)", buttons "Cancel" /
"Confirm"; Cancel closed it, no request. Picking French: the bold
warning quoted in 13b, "Title *" with "Enter submission title here in
French (Canada). You can format your title as needed" (TinyMCE box, no
toolbar), "Abstract *" with "Including the abstract in French (Canada)
is recommended. This helps ensure that the content is accessible" —
shown on OJS and OPS abstract-requiring sections, absent on their "Do
not require abstracts" sections and on OMP; the Title box opened
pre-filled with a French title stored earlier through Title & Abstract;
Confirm with an empty Abstract sent nothing and showed "This field is
required." / "Please correct one error." / "Go to Abstract: This field
is required." (A14). Confirm: `PUT …/changeLocale` 200, reload on Title
& Abstract (`workflowMenuKey` kept), readout "Current Submission
Language: French (Canada) Change", Title & Abstract open in French with
the language bar offering "English" and "2/2 languages completed", the
English title intact behind it; the contributor's Edit form showed
`givenName`/`familyName` in `fr_CA` filled ("Ada" / "Author") where an
untouched submission's were empty; the file's name is genuinely copied,
not merely displayed — the "Update File Details" form's per-locale name
inputs held `name-fr_CA=""` at upload and the uploaded file's name in
`fr_CA` with "2/2 languages completed" after the change (OJS, journal
manager, 2026-08-28); an affiliation saved in English only counted "1 of
2 languages completed" before the change and "All translations
available" after it (same drive). Controls: the published item (b) and
the two-version item (c) showed no readout on any Publication page and
the readout without button on every stage screen. Refusal: an item
published from a second tab, then Confirm in the first —
`PUT …/changeLocale` 403
`{"error":"You can not change language of this submission because it already has more than one publication version or a published publication."}`,
shown as a top-right toast with "Close", panel open, no reload —
identical on OJS, OMP, OPS. Who gets the button, on this version:
[Workflow screen & stage
access](U24-workflow-screen-and-stage-access.md), its Rule 17.
Live-probed 2026-12-30 (Rule 13; Side effects; Settings "Submission
languages"; K4, K2): notes td4, td20, td21, f-a34. A press's "Marketing"
pages show no readout. With one submission language "Change" was offered
and the panel listed that one alone; Confirm with the current language
kept reloaded the page and changed nothing. In a section with a limit of
5 a nine-word abstract read "Word Count: 9/5" and Confirm was refused
(OJS, OPS; where the reason stands: f-a41). "Close" and Escape left the
panel without a question; with
the caret in Title or Abstract, Escape did not. "Change" pressed on
"Metadata" came back to "Metadata". The Activity Log gained "Submission
metadata updated" and one "The metadata for file "…" was edited by …"
for each file; no mail went to the manager or the Author. A language
ticked under "Metadata" alone was in the language bar and not among the
panel's choices (K2 `lang`).

<a id="fn-j"></a>
**j — the published-state banners and the Author's lock.**
`PublicationConfig.common.getPrimaryItems`: editorial config pushes
`WorkflowPublicationEditWarning` (`publication.editorEditWarning`) when
`selectedPublication.status === STATUS_PUBLISHED`; author config pushes
`WorkflowPublicationEditDisabled` (`publication.editDisabled`) under the
same guard. Neither OMP nor OPS overrides `common.getPrimaryItems` in
either variant, so both banners are inherited in all three apps. The lock
itself is note b's, over all the submission's publications.
`PKPSubmissionController::publishPublication()` sets
`canChangeMetadata = 0` on every Author-role stage assignment of the
submission after `Repo::publication()->publish()`, whether that published
or scheduled; `unpublishPublication()` has no assignment code. An issue's
own "Publish Issue" does not pass through it. Driven on this version by
[Publish, schedule & versions](U49-publish-schedule-and-versions.md), its
Rule 8a.
Live-probed 2026-08-28: after publishing through the screens, the
manager saw "Warning: This version has been published. Editing it may
impact the published content." on Title & Abstract, Metadata and
Permissions & Disclosure, identical on OJS, OMP and OPS, Save enabled,
and an abstract edit visible on the public page at once; the Author on the
same item saw Save disabled and the banner "This version has been
published and can not be edited." (OJS, OMP) / "This version has been
posted and can not be edited." (OPS). OJS scheduled item (header "Status:
Scheduled"): the Author's page had Save disabled and no banner line at
all.
Live-probed 2026-12-30 (Rules 8, 9; K4): notes td13, td15. The editors'
banner stood on every Publication page of a published version (OJS 8,
OMP 8, OPS 7) and on no stage screen, no "Marketing" page, and no
unpublished or scheduled version.

<a id="fn-k"></a>
**k — reset permissions.** `PKPToolsHandler` (roles MANAGER, SITE_ADMIN;
ops `tools`, `permissions`, `resetPermissions`; dispatched by each app's
`pages/management/index.php`): `permissions()` renders
`management/tools/permissions.tpl` — heading and button
`manager.setup.resetPermissions`, paragraph `…description`, form
`#resetPermissionsForm` with `AjaxFormHandler` `confirmText`
`…resetPermissions.confirm`; `resetPermissions()` checks CSRF, calls
`Repo::submission()->resetPermissions($contextId)` — every submission in
the context, every publication: `Repo::publication()->edit()` with
`copyrightYear`/`copyrightHolder`/`licenseUrl` from
`_getContextLicenseFieldValue(null, …)` (fn-h; called WITHOUT the
publication argument, so the year comes from the submission's current
publication) — then a trivial success notification
`…resetPermissions.success`. Tab bar `management/tools/index.tpl`:
`navigation.tools.importExport` ("Import/Export"),
`settings.libraryFiles.category.permissions` ("Permissions"). Strings per
app: OJS "Reset Article Permissions" / "Article permissions were
successfully reset." / confirm and description as quoted in Rule 14;
OPS "Reset Preprint Permissions", confirm "Are you sure you wish to
reset permissions data for all preprints? This action can not be
undone."; OMP "Reset Monograph Permissions", confirm "Are you sure you
wish to reset permissions data already attached to monographs?",
description the older "Copyright statement and license information will
be permanently attached to published content…" text (OMP3). Live-probed
2026-08-28 on all three apps (scratch manager, `/management/tools`,
tabs "Import/Export" / "Permissions"): headings and buttons "Reset
Article Permissions" / "Reset Monograph Permissions" / "Reset Preprint
Permissions"; OJS description "Remove the copyright statement and
license information for every published article, reverting them to the
journal's current default settings. This will permanently remove all
prior copyright and licensing information attached to articles. In some
cases, you may not be legally permitted to re-license work that has
been published under a different license. Please take caution when
using this tool and consult legal expertise if you are unsure what
rights you hold over the articles published in your journal." (OPS the
same with preprint/posted/server wording); OMP "Copyright statement and
license information will be permanently attached to published content,
ensuring that this data will not change in the case of a press changing
policies for new submissions. To reset stored permissions information
already attached to published content, use the button below."; the
button opened a native `confirm()` (dialog type "confirm", no in-page
dialog) with the three texts quoted in Rule 14 / OMP3; Cancel sent no
request and left the button disabled (A13); OK → `POST
…/management/resetPermissions` 200, toast "Article permissions were
successfully reset." / "Monograph permissions were successfully reset."
/ "Preprint permissions were successfully reset."; outcomes per item
in f-a2 / f-a3.
Live-probed 2026-12-30 (Rule 14; Actors row 6; Side effects; K5): notes
td22, td23, f-a13, f-a37, f-omp7. The Journal Manager, the Editor and
the Production editor (OJS, OMP) and the administrator each ran the
reset; an Editor whose role had "Permit changes to Settings" unticked
had no "Settings" entry and was refused at its address, and the reset
ran; the administrator ran it with the manager role ended too. Every
other role has no "Tools" entry and is refused at the address. With no
default license the reset removed a stored License URL; with the custom
statement empty it removed the holder. A second manager with a page open
saw no notice, and no email went out.

<a id="fn-l"></a>
**l — reader blocks.** OJS `templates/frontend/objects/article_details.tpl`
and OPS `preprint_details.tpl` (forked copies, byte-similar): block
`.item.copyright` headed `submission.license` ("License") when
`$currentContext->getLocalizedData('licenseTerms') || $publication->getData('licenseUrl')`;
inside, with a `licenseUrl`: if `$ccLicenseBadge` (assigned by
`ArticleHandler` / `PreprintHandler` from
`Application::getCCLicenseBadge($licenseUrl)`, which matches the CC
4.0/3.0 URL patterns to the `submission.license.cc.*.footer` badge
markup) → optional `submission.copyrightStatement` ("Copyright (c)
{$copyrightYear} {$copyrightHolder}") paragraph + badge; else an
`<a href=licenseUrl>` labelled with the copyright statement or "License";
then the context's `licenseTerms`. OMP `monograph_full.tpl`: a separate
`.item.copyright` line when `copyrightYear && copyrightHolder`, then
`.item.license` headed "License" under the same `licenseTerms || licenseUrl`
guard holding badge-or-link (link text always "License") + terms
(OMP1; `CatalogBookHandler` computes the badge from the chapter's
license on a chapter request). Statement: all three templates render
`dataAvailability` under `submission.dataAvailability`, guarded by
the value only. Live-probed 2026-08-28 as an anonymous reader on all
three apps: with CC BY and terms, OJS/OPS `.item.copyright` = heading
"License", "Copyright (c) 2026 Example Society", the badge, "This work
is licensed under a Creative Commons Attribution 4.0 International
License.", the terms; OMP a separate `.item.copyright` "Copyright (c)
2026 Example Society" between "Versions" and the `.item.license` block
(heading, badge, sentence, terms). No license and no terms: OJS/OPS no
block and no copyright line; OMP the copyright line alone. Terms only:
OJS/OPS heading + terms; OMP heading + `<a href=""> License </a>` +
terms (OMP5). "Other license URL": OJS/OPS `<a href=… class="copyright">
Copyright (c) 2026 Alice Probe (Author) </a>`, OMP the copyright line
plus a link labelled "License"; with the holder empty (A12) OJS/OPS link
labelled "License". Statement: `.item.dataAvailability` "Data
Availability Statement / {text}" on all three, above the License
block; it survived disabling the setting.
Live-probed 2026-12-30 (Rule 15; Side effects; K6), all three apps,
signed out: the twelve Creative Commons 4.0 and 3.0 licenses each showed
their own badge and sentence; note f-a39 has the other addresses. An
address of one's own with a holder and no year read "Copyright (c)
Example Society" (OJS, OPS); the book page had no copyright line. On the
French page of an item with English texts alone, License Terms and the
statement stood in English under "Licence" and "Déclaration sur la
disponibilité des données"; with the English statement emptied, the
English page showed the French one. Version 2 with another license: each
version's page showed its own; a default license changed later changed
no published page; edited or emptied License Terms showed at once on
all, older versions included. Chapter pages {OMP}: as Rule 15e; the
chapter without a license of its own had been given the volume's at
publishing. The statement "Outward data." was in neither the page's
metadata tags, the OAI-PMH record (OJS, OPS), the Native XML file nor
the Crossref file (OJS, OPS), the license in each; the Crossref file was
read from a call that builds it, since "Export DOIs" cannot finish on a
test install.

<a id="fn-m"></a>
**m — settings.** `PKPMetadataSettingsForm` (`FieldMetadataSetting` per
item, options `…enable` / `…noRequest` / `…request` / `…require`; value
stored in the context as `0|enable|request|require` — schema
`context.json`); OJS `MetadataSettingsForm` adds `enablePublisherId`
(checkboxes for publications, galleys, issues, issue galleys), as do OMP
and OPS (OMP:
publications, chapters, publication formats, files; OPS: publications,
galleys). `PKPLicenseForm` (Distribution › License tab, `distribution.tpl`
tab id `license`, label `submission.license`): `copyrightHolderType`
(radio `user.role.author` / `context.context` [“Journal”/“Press”/…] /
`submission.copyrightHolder.other` "Custom copyright statement"),
`copyrightHolderOther` (`submission.copyrightOther` "Copyright
statement", shown for "other"), `licenseUrl` (radio: the six
`Application::getCCLicenseOptions()` 4.0 licenses + "Other license URL"
input), `licenseTerms` (rich text). OJS `LicenseForm` adds
`copyrightYearBasis` (label `submission.copyrightYear`, options
`manager.distribution.copyrightYearBasis.issue` "Use the issue's
publication date" / `…submission` "Use the article's publication date");
OMP and OPS `LicenseForm` are empty subclasses (chain check clean). The
OJS/OMP Distribution tab set comes from `lib/pkp/templates/management/distribution.tpl`,
OPS overrides the file with the same License tab. Live-probed
2026-08-28 on all three apps (scratch manager, Settings › Distribution ›
"License" tab): "Copyright Holder" radios "Author" / "Journal" ("Press"
/ "Server") / "Custom copyright statement" (the last reveals the
statement box; an empty box saved — A12), none selected on a fresh
context; "License" radios "CC Attribution-NonCommercial-NoDerivatives
4.0", "CC Attribution-NonCommercial 4.0", "CC
Attribution-NonCommercial-ShareAlike 4.0", "CC Attribution-NoDerivatives
4.0", "CC Attribution 4.0", "CC Attribution-ShareAlike 4.0", "Other
license URL" + box — a fresh context shows "Other license URL" selected
with an empty box; OJS only "Copyright Year" — "Choose how a default
copyright date is selected for an article. This default can be
overridden on a case-by-case basis. If you "publish as you go", don't
use the issue's publication date." with "Use the issue's publication
date" (selected on a fresh journal) / "Use the article's publication
date", absent on OMP and OPS; "License Terms" rich text with "Enter
public licensing terms you would like to display alongside published
work."; Save.
Live-probed 2026-09-28 (Settings bullet 1; OJS, OMP and OPS, scratch
manager, Keywords seeded off and Subjects at "Ask", three runs,
identical), matching *Submission intake configuration* Rules 2 and 10:
a first tick of "Enable keyword metadata" selected "Do not request
keywords from the author during submission."; an unticked item showed
no choices; unticking and re-ticking "Enable keyword metadata" (saved
at "Require…") and "Enable subject metadata" (at "Ask…") selected "Do
not request …" for both before any Save, and Save (`PUT contexts/{id}`
200) stored that, the reload reading it. An unsaved choice and two
unsaved "Publisher ID" boxes survived a switch to the side tab "Disable
Submissions" and back, with no question, and were dropped with no
browser or app question when the page was left by the side menu's
"Website", by a typed address (Settings › Distribution) or by a reload.
The "Publisher ID" boxes read "Enable for Publications", "Enable for
Galleys", "Enable for Issues", "Enable for Issue Galleys" (OJS);
"Enable for Monographs", "Enable for Chapters", "Enable for Publication
Formats", "Enable for Files" (OMP); "Enable for Preprints", "Enable for
Galleys" (OPS). Live-probed 2026-12-09 (Settings bullet 3; OJS `main` `a57f39a5c9`, OMP
`fd3bb1bfe`, OPS `309f8eef78`, two runs each, a scratch context's
manager): the License tab as quoted above, "License Terms" with the
toolbar "Bold", "Italic", "Superscript", "Subscript", "Insert/edit
link", "Blockquote", "Bullet list" and "Numbered list". " unsaved"
typed at the end of a saved "License Terms" and the side menu's
"Website" pressed: Settings › Website opened with no browser or app
question, and the License tab, opened again, held the saved text.
Live-probed 2026-12-30 (Settings; Actors row 5; K3, K5, K6): note td27.
Made on the Administration screens, a journal and a preprint server had
Keywords (at "Ask the author…") ticked of this feature's items, a press
Type too (at "Do not request…"). The License tab opened and saved for
the Journal Manager, the Editor and the Production editor (OJS, OMP) and
the administrator; with the manager role ended, the administrator still
opened it on OJS and was refused on OMP and OPS. "not a url" and
"example.org/license" under "Other license URL" were refused with "This
is not a valid URL."; an empty box saved. A change left by the side menu
or by a reload was gone without a question.

<a id="fn-n"></a>
**n — Thema subject categories (OMP).** pkp/pkp-lib#9906, merged
2026-12-07, on this version by pkp-lib#13301 (`8f0d518133`),
ui-library#1029 (`94d8dc8199`) and omp#2456 (`a8787f4f6`); OJS and OPS
only move their submodules. The press setting is the context's `thema` (`0` / `enable` /
`require`, OMP `MetadataSettingsForm`). `APP\codelist\Thema::configureSubjectsField()` gives the
subjects field the guidance (`manager.setup.metadata.subjects.thema.tooltip`,
plus `…freeTextNotAllowed` at `require`) as its tooltip in OMP
`MetadataForm` and as its description in `ForTheEditors`, and sets
`allowCustom = !Thema::isRequired()`. OMP `VocabController::getMany()`
(subjects only, while `Thema::isEnabled()`) keeps the published
entries (at `require` only those with a valid Thema code) and appends
`Thema::search($term, $locale)` (code or heading, case-insensitive,
limit 30) minus codes already listed; entries carry `identifier` and
`source: 'thema'`. Refusals: `Thema::getSubjectsErrorsByLocale()` from
OMP `publication\Repository::validate()` once the submission is
submitted, and from `submission\Repository::validateSubmit()` in the
wizard, whose autosaves are not checked.
Live-probed 2026-12-08 on scratch presses (Press Manager and Author),
both choices and off, twice (Rules 6, 7a–7d; the Fields row; Settings):
"FJH"/"fjh" listed FJH, VFJH, YFJH; "History" 30 categories; the French
column "Fictions et romans d’aventures historiques" for FJH; at
"Allow …" "tidal" listed "tidal", "tidal mixing", then RGBP1; a click
on "Historical adventure fiction" saved `FJH | thema`; "FJM" + Enter
made a chip "FJM" stored with no code. FJ beside FJH: toast and the
field sentence, nothing stored. At "Only …": "FJH" listed the three
categories with no typed-text entry; "tidal" only RGBP1; "Nothing like
a code" no list, Enter left the chips as they were and the box empty,
no notice; "adventure" + Enter added ATMB's heading and "FJM" + Enter
FJM's. A free-text chip saved at "Allow …" showed unmarked; Save was
refused with the sentence naming it, and passed once it was removed.
Wizard (Thema at "Only …", Subjects asked): "For the Editors" listed
and added the same, "Continue" kept a free-text chip; "Review" showed
the problems line and the sentence above Subjects, Submit disabled;
with the chip removed Submit completed. The same at "Allow …" with FJ
beside FJH. Thema off: "hist" listed "History | NH | thema" from a
published book and the pick stored `NH | thema`. OJS, OPS and the
press with Thema off: "FJH", "1KBC", "Nothing like a code" listed only
the typed text, the help text read "Subjects will be keywords, key
phrases or classification codes that describe a topic of the
submission." (Fields row). The Author's term lists: Keywords on
"Details", Subjects on "For the Editors" (OJS, OMP) and "For Readers"
(OPS, input `forTheEditors-subjects-control-en`), the list the same as
the manager's. No page error, no response of 500.
Live-probed 2026-12-30 (Rules 7c, 7d; Settings; K3), OMP: everything
above the same. A picked category's code was stored by the first Save,
and the list was empty on the page a moment later (note td12).

<a id="fn-s1"></a>
**s1 — scenario 1 seeding.** One scratch submission past the wizard (any
stage before publication) in the seeded journal or press; Journal Manager
account. On OPS a scratch server with one `sections[]` entry: the seeded
server's own section has no limit stored (td11), and an entry without
`wordCount` stores 0; scenarios 3, 4 and 12 seed OPS the same way. The
dashboard list renders `fullTitle` (prefix + title), so the prefix check
reads there or on the workflow header. The step that empties Title types it
back without pressing "Jump to next error" (A29), and Title is clicked into
only after another box had the caret (A28). Mail is read in the mail
catcher (Mailpit, `http://127.0.0.1:8025`), scoped by the submitter's
throwaway address; the absence read after "Saved" needs a positive control
the same way (scenarios.md "Mailpit").

<a id="fn-s2"></a>
**s2 — scenario 2 seeding.** Scratch journal (the metadata settings are
mutated) with one scratch submission, created without the `metadata` key so
the control reads a fresh context's ticks (td27), "Enable references
metadata" among them in all three apps. The word-limit and
no-abstract bullets (OJS, OPS) seed the journal's `sections[]` with
`wordCount: 50` on the first section and `abstractsNotRequired: true` on a
second, with one scratch submission in each; the Publisher ID box for
publications is `enablePublisherId`. The suggestion bullet's sources are
seeded through the submission scenario's `keywords` display value: one
submission `published: true` with "tidal mixing", one `submitted: true` only
with "tidal pools", and one scheduled with "tidal ebb" (OJS `published: true`
with an `issue` seeded `published: false`; OMP and OPS `published: true`
with `datePublished` `2031-03-04`) in the scenario's journal, and one
`published: true` with "tidal bores" in a second scratch journal. The issue
is published on Issues › "Future Issues" in a second tab. The list is
fetched a quarter of a second after typing stops (fn-e), so each read waits
for it. The bullet types the stem: a whole term's read cannot tell offered
from not offered (Rule 7b; fn-e).

<a id="fn-s3"></a>
**s3 — scenario 3 seeding.** A roster Author's own submission (the Author
must be the submitter — the stage assignment is theirs), brought to
Production on OJS and OMP with `decisions: ['skipExternalReview',
'sendToProduction']`; Journal Manager to publish, version and unpublish.
The publish is done on screen: a `published: true` seed leaves the Author's
permission as it was, while the screen's request unticks it (fn-j). The
seeded journal has a published issue; the scheduled leg needs an issue not
yet published there (the roster's future issue, or a scratch one) and a
second submission of the same Author. The tick is the Author's "Edit
Assignment", the row menu's "Edit" on any stage screen's Participants panel,
done as the manager (a Section Editor's "OK" on that window saves nothing,
td15); it is made while the version is published, and "Unpublish" has no
assignment code, so it still stands afterwards (fn-j, td13, td15). OPS:
section as in s1.

<a id="fn-s4"></a>
**s4 — scenario 4 seeding.** One published scratch submission seeded
without a subtitle, with the decisions of s3 on OJS and OMP; the landing
page is the article page (OJS), the catalog book page (OMP), the preprint
page (OPS). OPS: section as in s1. The unsaved-edit steps are td16's.

<a id="fn-s5"></a>
**s5 — scenario 5 seeding.** Scratch journal whose License settings are set
on screen as stated (the context scenario has no key for them), on OJS with
an `issues[]` entry published this year, the fresh journal's year basis
being the issue's; plus a second scratch journal with no default license and
empty License Terms for the absence control, its one scratch submission
published for the holder and License URL reads. The contributor-names string
in the holder's sentence is `Publication::getAuthorString()` (names joined
with commas/"and", each with its role names in parentheses — A11). On the
License tab the address box is reached with the pointer, not with Tab (A38).
Mechanism: fn-g, fn-h, fn-l, fn-m.

<a id="fn-s6"></a>
**s6 — scenario 6 seeding.** Scratch journal with `supportedLocales` and
`supportedSubmissionLocales` `['en', 'fr_CA']`; on OJS and OPS one
`sections[]` entry with `wordCount: 5`, on OJS a published issue. Holder and
license are set on screen (no key). One single-version unpublished scratch
submission with a one-item `files[]` on OJS and OMP; one `published: true`;
one published and given a second version on screen ("Create New Version" has
no key); one with `locale: 'fr_CA'`, `title` and `abstract` as locale maps,
in Production, published by the manager with the interface in English (A35).
Every seeded abstract stays within five words, or "Confirm" would refuse it
(the default one, "Seeded abstract for {tag}.", does). The Author of the
control is the submission's throwaway submitter. "DC.Rights" is read in the
item page's source (OJS, OMP; a preprint's page has no such lines) and the
MARC21 record in the journal's OAI-PMH answer for `marcxml` (OJS alone
offers the format): td18. The panel's loading and the "Formatting" button
are awaited as f-a15 and f-a22 say.

<a id="fn-s7"></a>
**s7 — scenario 7 seeding.** Scratch journal (every submission in it is
rewritten) with a throwaway Editor (OPS: Preprint Server Manager); one
published item with the scenario-5 override (`copyrightHolder`), one
unpublished submission, one declined (`decisions: ['initialDecline']`, OPS
`['decline']`), one `published: true` with `datePublished` `2024-03-15` and
unpublished on screen, and on OMP and OPS one `published: true` with
`datePublished` `2031-03-04`. OJS's year basis is set on screen to "Use the
article's publication date". The second journal's published item has its
License URL typed on "Permissions & Disclosure" (no key), and its Editor's
role is seeded with `roles: {editor: {permitSettings: false}}` (OJS, OMP);
the server's manager keeps the box there. The undated items' year is A2's.
The absence read after the reset: the unpublished submission's throwaway
submitter, in the mail catcher (Mailpit, `http://127.0.0.1:8025`, scoped by
that address, with a positive control; scenarios.md "Mailpit") and in the
header's Tasks panel after signing in, opened on My Submissions, with a
positive control (a discussion that does reach the Author, or another
participant's panel). Mechanism: fn-k, td22.

<a id="fn-s8"></a>
**s8 — scenario 8 seeding.** Scratch journal with the item left unticked, its
license and License Terms set on screen (no key), on OJS a published issue;
one scratch submission in Production. The second version is made and
published on screen; its "Permissions & Disclosure" opens with the first
version's values copied in. An older version's page is reached from the
item page's list of versions. The published page keeps rendering the stored
statement (fn-f, fn-l).

<a id="fn-s9"></a>
**s9 — scenario 9 seeding.** OJS scratch journal left at the fresh year
basis, the issue's; its license set on screen. `issues[]`: one published
with a `datePublished` of last year, two with `published: false` and no
date. Three scratch submissions in Production, and a fourth `published:
true` with the second unpublished `issue`, which seeds it scheduled. The
issue is published on Issues › "Future Issues" with its date box left as the
window opens it. Mechanism: fn-h, td19, td22.

<a id="fn-s10"></a>
**s10 — scenario 10 seeding.** OMP scratch press with `metadata:
{dataAvailability: …}`, its license and License Terms set on screen before
any publish; one Monograph and two `workType: 'editedVolume'` submissions,
the second with `chapters[]` of two entries, both `page: true`, one with
`licenseUrl` `https://example.org/own-chapter`. The statement is typed on
that volume's "Metadata" (no key). A second OMP scratch press left at the
install default ("Other license URL" with an empty address, no default
license) with one Edited Volume and its own throwaway manager. Mechanism:
f-omp4, f-omp7, fn-l.

<a id="fn-s11"></a>
**s11 — scenario 11 seeding.** OPS scratch server with its license set on
screen and a throwaway Author; the seeded server's section would not open
the Author's page (td11). The wizard's License section is the OPS
`LicenseUrlForm` (fn-g), six Creative Commons choices and "Other license
URL". The Permissions & Disclosure page is editorial-only, so the check runs
as the Preprint Server Manager (f-ops2 for the sentence).

<a id="fn-s12"></a>
**s12 — scenario 12 seeding.** Seeded journal with ready accounts:
`manager.maya` and `copyeditor.carla` (OJS, OMP; the Copyeditor's stage
is Copyediting, so the scratch submission is walked there with
`decisions: ['accept']` and seeded `participants: [{username:
'copyeditor.carla', role: 'copyeditor'}]`, whose row carries the role's
default, no permission); on OPS a scratch server (s1) with a throwaway
Moderator as `{role: 'sectionEditor'}`, whose default assignment carries the
permission, hence the untick first. The assignment is changed on the scratch
submission only, so the roster stays untouched and the scenario runs on the
seeded journal like scenario 3. The other-role bullet's scratch journal
enrols a throwaway manager and `admin` with `roles` of manager and Layout
Editor (OPS: manager and Moderator), both on one submission's
`participants[]` in the second role, on OPS with `canChangeMetadata: false`,
and on neither's a second submission. Seen on this version: td2, td3, td4.

<a id="fn-s13"></a>
**s13 — scenario 13 seeding.** OMP scratch press (its Metadata tab is
mutated) with its throwaway Press Manager and a throwaway Author,
`supportedLocales` and `supportedSubmissionLocales` `['en', 'fr_CA']`
(the language bar's button reads "French (Canada)"), and `metadata:
{subjects: 'request', thema: 'enable'}`, Keywords left at the fresh
press's `request` (scenarios.md `metadata`). Three submissions through
the submission scenario: one `published: true` with `subjects: ['tidal
mixing']`, one `submitted: true` with no subjects, and the Author's
`submitted: false` draft with its files. The draft's chip cannot be
seeded (term keys need `submitted: true`, seed-facts): the Author types
"coastal ecology" and Enter on the wizard's "For the Editors" and
presses "Continue" while the press is at `enable`, before the Press
Manager's bullets. That "Continue" does not record the step reached (only
"Save for Later" writes `submissionProgress`), so the wizard opened again by
its address starts on "Details" with the later steps plain text in the rail
(*Submission wizard*, Rules 6a and 8). Each "Save" that follows a clicked
category is followed by a reload before the next one (td12); the wizard
keeps its chips. The switch to "Only allow …" is the tab's own save (or its
`PUT contexts/{id}` with `thema=require`, scenarios.md, the submission
scenario's OMP passage); the tab itself is *Submission intake
configuration*'s. Each list read waits for the lookup a quarter of a second
after typing stops (fn-e). No step types a category's heading in full
(OMP6). Live-probed 2026-12-08 on scratch presses, both choices (fn-n: the
lists, the chips, both refusals, the wizard's "Continue" and "Review").

<a id="fn-s14"></a>
**s14 — scenario 14 seeding.** Scratch journal with `supportedLocales` and
`supportedSubmissionLocales` `['en', 'fr_CA']`, French (Canada) then
unticked under "Submissions" and "Metadata" in the "Languages" table before
the scenario starts, so its row is there; `metadata: {keywords:
'enable', dataAvailability: 'enable'}`; `supportedFormLocales` left out, so
the License tab has English boxes alone; license and terms set on screen (no
key); on OJS a published issue. Two submissions seeded in English alone, on
OPS in a `sections[]` entry (s1). The French page is the item's address with
`/fr_CA/` in it. The box ticks save by themselves; the workflow page is
opened afresh after each, and "Metadata" by its address (f-a40).

<a id="fn-f-a2"></a>
**f-a2 — A2 evidence.** `Repo::submission()->resetPermissions()` calls
`_getContextLicenseFieldValue(null, PERMISSIONS_FIELD_COPYRIGHT_YEAR)`
with no publication → the submission's current publication. OJS
(`copyrightYearBasis === 'submission'`): `date('Y', strtotime(null))`
→ `strtotime(null)` is `false` → epoch → "1970". OPS: same expression
under `if ($publication)`. OMP guards with `if ($publication->getData('datePublished'))`
and keeps `date('Y')`. Code-read 2026-08-28. Live-probed 2026-08-28
(scratch manager; OJS switched to "Use the article's publication date"
first): after the reset the unpublished item and the declined item each
showed Copyright Year "1970" on OJS and OPS, "2026" on OMP, with holder
"Alice Probe (Author)" and the CC BY address, all fields enabled without
Override. OJS reset again at "Use the issue's publication date": the
unpublished item and the scheduled item "2026", the article published
in the 2025 issue "2025".
Live-probed 2026-12-30 (K5 `reset`), OJS at "Use the article's
publication date" and OPS: in review, declined and in production with
overrides, 1970; a scheduled article 1970, a scheduled preprint its
scheduled year (2031); an item published and unpublished again, its
date's year. Publishing kept it: "Copyright (c) 1970 Alice Probe
(Author)" on the page. OMP gave the current year.
Issue report: [pkp-e2e#807](https://github.com/pkp/e2e/issues/807) ([docs/issues/U40-A2-reset-permissions-copyright-year-1970.md](../../../../docs/issues/U40-A2-reset-permissions-copyright-year-1970.md)).

<a id="fn-f-a3"></a>
**f-a3 — A3 evidence.** `resetPermissions()` iterates
`Repo::submission()->getCollector()->filterByContextIds([$contextId])->getMany()`
— no status filter — and every entry of `$submission->getData('publications')`,
each through `Repo::publication()->edit()` (fn-c's log line per call).
Description string `manager.setup.resetPermissions.description`
("…for every published article…"). Code-read 2026-08-28. Live-probed
2026-08-28 on all three apps: the published item lost its "Example
Society" override (holder back to "Alice Probe (Author)", landing line
following); the unpublished and the declined item were rewritten as in
f-a2; the unpublished item's Activity Log gained one new first row
"2026-08-28 {manager's name} Submission metadata updated" (one version,
one line) above the author's own earlier "Submission metadata updated"
rows.
Live-probed 2026-12-30 (K5 `reset`), all three apps: the same, and a
draft still in the wizard was stamped too (read in the database). That
an item published in a later year keeps the reset's year, and misses a
contributor added after it, follows from Rule 12 as driven; the pair
itself was not driven.

<a id="fn-f-a4"></a>
**f-a4 — A4 evidence.** fn-j: `publishPublication()` zeroes
`canChangeMetadata` on Author-role assignments; `unpublishPublication()`
contains no assignment code; `canEditPublication()` then denies the
author (no published version, but no `canChangeMetadata` assignment
either) and `Schema::canChangeMetadata()` returns false for an assigned
user without the flag. Code read on this version 2026-12-30. Live-probed
2026-08-28 on all three apps: after "Unpublish" ("Unpost" on OPS) the
Author's Title & Abstract had Save disabled and no banner (the OPS author
had saved before the post); the manager's "Edit Assignment" for that
Author showed the "Permissions" box unticked; ticking it and pressing OK
made the Author's Save enabled and a title edit persisted. The change that
ended it, pkp/pkp-lib#13109, is not on this version.
Live-probed 2026-12-30 (K4 `lock`), all three apps: note td15.

<a id="fn-f-a5"></a>
**f-a5 — A5 evidence.** Client guard `submission.status !==
STATUS_PUBLISHED` (a scheduled OJS submission carries
`STATUS_SCHEDULED`); server `changeLocale()` refuses only
`$publication->getData('status') === PKPPublication::STATUS_PUBLISHED`.
The same two conditions stand in OMP and OPS, where a future date
schedules (code read on this version 2026-12-30). Live-probed 2026-10-07,
two runs (OJS, scratch journal with English and French (Canada), Journal
Manager), on an article scheduled in an unpublished issue: the header read
"Status: Scheduled" with "Current Submission Language: English" and
"Change"; Change › French (Canada) › Title and Abstract › Confirm → `PUT
…/changeLocale` 200, the screen reloaded reading "Current Submission
Language: French (Canada) Change" and "Status: Scheduled"; stored
publication status 5 (`STATUS_SCHEDULED`), locale `fr_CA`, `title.fr_CA`
the typed title.
Live-probed 2026-12-30 (K4 `states`), two runs on each of the three
apps: the same for an article in an issue not yet published, a book with
a future "Date Published" and a preprint with a future "Date Posted".

<a id="fn-f-a6"></a>
**f-a6 — A6 evidence.** fn-i: the readout and the link are one component
pushed under one guard (`publications.length < 2 && status !==
STATUS_PUBLISHED`) in `getPrimaryControlsLeft`; the stage screens push
it unconditionally with the link off. Code-read 2026-08-28. Live-probed
2026-08-28 on all three apps (fn-i): the seeded published item and the
item given a second version through "Create New Version" showed no
readout on any Publication page (OJS 11/11, OMP 10/10, OPS 9/9) and
"Current Submission Language: English" without a button on every stage
screen.
Live-probed 2026-12-30 (K4 `states`), all three apps: the same, with
version 1 unpublished beside a version 2 as well; note td20.

<a id="fn-f-a8"></a>
**f-a8 — A8 evidence.** fn-c: `canSubmit=false` disables the submit
button in `FormPage.vue`; no `isDisabled` reaches the fields. Code-read
2026-08-28. Live-probed 2026-08-28 (Author on the journal and press;
Copyeditor without the permission on OJS/OMP; Moderator on OPS): the
only read-only signal was the present-but-disabled "Save"; the Prefix
input and the Title editor accepted typing; no notice or banner text
anywhere on the page; a forced click sent nothing; a reload showed the
stored title.
Live-probed 2026-12-30 (K1 `leave`, `gate`), all three apps: Title,
Prefix, Abstract, Coverage and a keyword took typing for a Section
Editor and an assistant without the permission and for the Author; a
press on "Save" sent nothing; the text was gone on opening another page
and coming back, and after a reload. The editors' banner stood over the
greyed "Save" for a Layout Editor (OJS, OMP), a Section Editor and, on
OPS, a Moderator without the permission.

<a id="fn-f-a11"></a>
**f-a11 — A11 evidence.** `PKPPublication::getAuthorString($userGroups)`
walks the contributors in order: `common.commaListSeparator` between two
of the same role, the role's localized name in parentheses and
`common.semicolonListSeparator` where the role changes, and the last
role's name at the end, each only when the role's `showTitle` is on
(`settings.roles.showTitles` "Show role title in contributor list", set
true for every role at install);
`Submission::_getContextLicenseFieldValue()` (holder type
`author`) and the `copyrightHolder` description of
`PKPPublicationLicenseForm` both use it. Live-probed 2026-08-28 on all
three apps (one contributor "Alice Probe", role Author): description
"Copyright will be assigned automatically to Alice Probe (Author) when
this is published." before publishing; `copyrightHolder` "Alice Probe
(Author)" after publishing without an override and after the reset
tool; reader line "Copyright (c) 2026 Alice Probe (Author)" on the
article page, the book page's copyright line and the preprint page.
Live-probed 2026-12-30 (K5 `fill`), all three apps: the same; notes
td17, f-a35.

<a id="fn-f-a12"></a>
**f-a12 — A12 evidence.** `PKPLicenseForm` has no required rule on
`copyrightHolderOther` for `copyrightHolderType = other`;
`_getContextLicenseFieldValue()` then returns the empty
`copyrightHolderOther`. Live-probed 2026-08-28 on all three apps: the
settings save answered 200 with `copyrightHolderType: "other"`,
`copyrightHolderOther: {en: ""}`; a fresh item's page read "Copyright
will be assigned automatically to when this is published." (two spaces);
with an "Other license URL" the article/preprint page's link read
"License" and the book page showed no copyright line.
Live-probed 2026-12-30 (K6 `nohold`), all three apps: publishing left
the version with a year and a license and no `copyrightHolder` row;
Copyright Holder stayed empty and locked, with the same sentence. A
statement typed in Settings later did not reach the item already
published.

<a id="fn-f-a13"></a>
**f-a13 — A13 evidence.** `permissions.tpl` binds the form through
`AjaxFormHandler` with `confirmText`; the submit button is disabled on
click and only re-enabled by the form's response, which a dismissed
`confirm()` never produces. Live-probed 2026-08-28 on all three apps:
after Cancel (dialog dismissed) no request went to `resetPermissions`,
no toast appeared, the item's Permissions & Disclosure was unchanged,
and the button was still greyed two seconds later; a reload restored it.
Live-probed 2026-12-30 (K5 `reset`), all three apps: greyed still when
read later; usable again after "Import/Export" and back to
"Permissions", and after a reload.
Issue report: [pkp-e2e#808](https://github.com/pkp/e2e/issues/808) ([docs/issues/U40-A13-reset-permissions-button-greyed-after-cancel.md](../../../../docs/issues/U40-A13-reset-permissions-button-greyed-after-cancel.md)).

<a id="fn-f-a14"></a>
**f-a14 — A14 evidence.** `ChangeSubmissionLanguageMetadataForm` takes
the `TitleAbstractForm` fields that are `isRequired` — the abstract when
the section requires abstracts — and sets their descriptions to
`…metadataDescription.title` / `…metadataDescription.abstract`
("Including the abstract in {$language} is recommended. …"). Live-probed
2026-08-28 (OJS "Articles" section and the OPS "Preprints" section, both
requiring abstracts): "Abstract *" with "Required" and that description;
Confirm with it empty was refused in the browser with "This field is
required." and no request; "Do not require abstracts" sections (OJS,
OPS) and OMP showed no Abstract box.
Live-probed 2026-12-30 (K4 `panel`): the same on OJS and OPS; a press
asks for the title alone.

<a id="fn-f-a15"></a>
**f-a15 — A15 evidence.** Mechanism: the modal store
(`workflowChangeSubmissionLanguageModalStore.js`) repopulates the
metadata boxes (`setCustom`) only once its publication fetch fills
`publicationProps`; until that, the `changeLanguageMetadata` form fetch
and the TinyMCE editors' init settle, the panel renders and accepts
input against stale or empty state. Observed live 2026-08-28 (pinned
apps) while building the suites — Journal/Press/Preprint Server Manager,
a Publication page › "Change": OJS — the boxes revealed by picking the
new language kept the OLD language's guidance and prefill until a
language is picked again. OMP — Confirm pressed on a freshly (re)opened
panel, the Title box looking empty, was accepted and the submission
language changed (reproduced ~3 of 5 attempts under test timing); the
box was not empty (test run 2026-09-30 below). OPS — the new language's
boxes opened nondeterministically empty or holding the CURRENT
language's text, and confirming the pre-filled state stored the old
language's text as the new language's title. Settled-state control: with
the panel left to finish loading, the same OMP Confirm was refused with
"This field is required." / "Please correct one error.", and prefill
matched the stored values on all three apps (fn-i) — Rule 13b's
settled-state claims stand and the suites assert them. The suites'
timing workarounds are the campaign ledger's record
(`docs/tracking/app-changes.md`, row 6; app code unchanged). Test run
2026-09-30 (OMP, Press Manager, Publication › Title & Abstract ›
"Change" opened a second time, "French (Canada)" picked at once; CI run
36529998661 and local runs with the publication fetch and the editor's
style sheets held back): the form fetch
(`_components/changeLanguageMetadata`) answers first and the publication
fetch (`GET submissions/{id}/publications/{pid}`, which also renders the
subtitle) later; a pick before it lands finds `publicationProps` empty,
so `setCustom` sets nothing and the Title keeps the form's initial
value, the current language's title
(`ChangeSubmissionLanguageMetadataForm`). In 5 of 5 unheld runs the pick
came 50–110 ms before the publication fetch landed, and the Title held
the English title in 4 of them. Keys typed into the Title before its
TinyMCE editor is initialized are lost too, a separate cause (A22,
f-a22). The accepted Confirm's `changeLocale` request carried
`locale=fr_CA&title=Submission …` (the English title), the publication
read afterwards held it as `title.fr_CA`, and the page behind read
"Current Submission Language: French (Canada)". With the panel settled
(subtitle shown, editor initialized), the same pick left the Title empty
and Confirm was refused with "This field is required." (5 of 5, the same
fetches held back). Title & Abstract's "0/2 languages completed" on
Title after the accepted Confirm showed while the publication held a
title in both languages, so that counter is not a sign of an empty
title.
Live-probed 2026-12-30 (K4 `early`), all three apps: with the
publication request held back 4 seconds the wrong text was kept every
time, over a stored French title and abstract too; unheld, a pick as
fast as the script can make it kept it in 11 of 18 tries, the title
standing under the heading 0.1 to 0.2 s after the choices. English and
then French picked again, once the title was there, brought the right
text. At 8 kbit/s the choices led the title by 1 to 2.6 s; on a link
with half a second of delay but ordinary speed the title was there
first.
Issue report: [pkp-e2e#810](https://github.com/pkp/e2e/issues/810) ([docs/issues/U40-A15-language-panel-early-pick-keeps-old-title.md](../../../../docs/issues/U40-A15-language-panel-early-pick-keeps-old-title.md)).

<a id="fn-f-a19"></a>
**f-a19 — A19 evidence.** The readout's "Change" follows
`canPublish || canEditPublication` (fn-i); the route
`PUT submissions/{id}/publications/{id}/changeLocale` admits
`ROLE_ID_MANAGER` and `ROLE_ID_SUB_EDITOR` only (fn-i), so the request
is refused before any rule of Rule 13c is read. The issue report's walk
drove a permitted Copyeditor's Confirm on this version on OJS and OMP.
Live-probed 2026-12-30 (K4 `who`): the same as a Copyeditor and a Layout
Editor on OJS and OMP, and on OPS as an Editorial Board Member whose
role had been given the Production stage.
Issue report: [pkp-e2e#814](https://github.com/pkp/e2e/issues/814) ([docs/issues/U40-A19-change-language-offered-then-refused.md](../../../../docs/issues/U40-A19-change-language-offered-then-refused.md)).

<a id="fn-f-a20"></a>
**f-a20 — A20 evidence.** fn-g: `PKPPublicationLicenseForm` builds the
`licenseUrl` description from the context's `licenseUrl` whatever the
publication stores (f-ops2); OMP's `chapterLicenseUrl` description
reads the publication's own `licenseUrl`, else the context's, when the
form is built, hence the change only after a reload (f-omp4).
Live-probed 2026-09-28 on OJS, OMP and OPS (fn-g, f-omp4; three runs,
identical).
Live-probed 2026-12-30 (K5 `form`, `fill`), all three apps: Copyright
Holder's and Copyright Year's sentences stay beside an override as well,
on the same page and after a reload; on a published version all three
stand over the filled values and follow later changes of the License
tab.

<a id="fn-f-a22"></a>
**f-a22 — A22 evidence.** The Title's TinyMCE editor, mounted by the
pick, loads its content style sheets before it is initialized; keys
pressed before that reach the plain box under it and are dropped when
the editor takes over. Live 2026-10-07 on OJS, OMP and OPS `main`, two
runs each (scratch context with English and French (Canada), Journal,
Press or Preprint Server Manager, Publication › Title & Abstract ›
"Change"): with the network throttled to 8 kbit/s down from the press
of "Change", "French (Canada)" picked only once the subtitle showed the
title, and the title typed at once with the keyboard while the editor
was not yet initialized (at the start and the end of the typing), the
typed text showed in the box, then the box held nothing once the
editor had started; Confirm sent no request and the panel showed "This
field is required." under Title and "Please correct one error."; the
stored titles stayed English only. Unthrottled, typing that started
before the editor was initialized kept the text every time (OJS three
runs, OPS two, OMP one), and with the editor started first the typed
title was sent as the new language's title and stored. A pick before
the panel's loading ends loses the keys the same way, the box then
holding the English title (A15). First seen in a test run 2026-09-30
(OMP, the publication fetch and the editor's style sheets held back):
keys pressed before the editor was initialized were lost. Kept script
`shared/playwright/checks/U40/I07/i07.js` (`PHASES=type`).
Live-probed 2026-12-30 (K4 `slow`), all three apps, on a link with half
a second of delay and at 8 kbit/s: five to seven letters showed, then
the box paled at about half a second and ended empty; Confirm was
refused under Title and nothing was sent. On an ordinary link the text
was kept.
Issue report: [pkp-e2e#1023](https://github.com/pkp/e2e/issues/1023) ([docs/issues/U40-A22-language-panel-title-typed-early-lost.md](../../../../docs/issues/U40-A22-language-panel-title-typed-early-lost.md)).

<a id="fn-f-a23"></a>
**f-a23 — A23 evidence.** lib/ui-library `FieldControlledVocab.vue`
(fn-e; the same file in OJS, OMP and OPS): `getSuggestions()` on an empty field sets
`suggestions = []` and returns, cancelling neither the debounced
`loadSuggestions()` (250 ms; it reads `this.inputValue` when it runs,
so a lookup due after the erase asks `vocabs?term=` with nothing
typed, and the answer is every entry of that vocabulary in the
context) nor the debounced `setSuggestions()` (250 ms after the
answer; its filter `!this.inputValue || …` passes every entry when the
field is empty). The combobox stays open after the emptying input
(headlessui `onInput`), so the list shows as soon as `suggestions` is
not empty, and nothing empties it again until the next typing. The
fix the issue report proposes, tried on `main` in OJS, OMP and OPS, is
an empty-field check at the top of both debounced calls: when the
field is empty by the time they run, `loadSuggestions()` sends no
lookup and `setSuggestions()` empties the list and returns, its
filter losing the `!this.inputValue ||` pass. Cancelling the pending
calls with `.clear()` cannot work: Vue 3 binds each method, so
`.clear()` is not reachable on it, and one debounced function serves
every term field on the page. Live-probed 2026-11-27 on OJS `main` (a scratch
journal with two published submissions carrying the keywords "tidal
mixing" and "benthic flux", the Journal Manager on a third
submission's Metadata page, the page loaded afresh for each run):
"tidal mixing" filled in at once and the field emptied the moment its
answer arrived left one option, "tidal mixing", under the empty field
(3/3); emptied 600 ms after the answer, the list closed (3/3); "t" and
Backspace at once sent one lookup with an empty term and opened the
list with "benthic flux" and "tidal mixing", the first one
highlighted, in either order across runs (3/3); "tidal" typed key by
key, then Ctrl+A and Delete as its answer arrived, left "tidal mixing"
(3/3); "t", Backspace, then Enter added a "tidal mixing" chip (2/2).
No server error and no script error in any run. OMP and OPS, and
Subjects, Disciplines and Supporting Agencies, rest on the shared
component (not driven); 3.4 and 3.3 carry the same debounced filter
with its empty-field pass (read, not driven). First seen as OJS
scenario 2 failing on CI three times with one option left under the
field after its first "clear the field"; the suites now wait for the
list to take the answer before they empty the field.
Live-probed 2026-12-30 (K3 `erase`), all three apps, in Keywords and
Subjects, on a published item and in the Author's wizard: the same;
Escape closes the list and adds nothing. For this version the fix is the
`setSuggestions()` part alone: here the check at the top of
`loadSuggestions()` would also stop the lookup that rebuilds the chips
after a Save (note td12).
Issue report: [pkp-e2e#1138](https://github.com/pkp/e2e/issues/1138) ([docs/issues/U40-A23-term-field-emptied-reopens-suggestions.md](../../../../docs/issues/U40-A23-term-field-emptied-reopens-suggestions.md)).

<a id="fn-f-a24"></a>
**f-a24 — A24 evidence.** The badge markup is the locale string
`PKPApplication::getCCLicenseBadge()` picks for the License URL (fn-l):
the twelve `submission.license.cc.{by,by-sa,by-nd,by-nc,by-nc-sa,by-nc-nd}{4,3}.footer`
strings of lib/pkp `locale/en/submission.po` (six 4.0, six 3.0), each
an `<a rel="license">` around
`<img alt="Creative Commons License" src="//i.creativecommons.org/l/<license>/<version>/88x31.png">`
followed by the sentence, a protocol-relative address that takes the
page's own scheme. The apps' own `locale/en/` adds none. Live-probed 2026-11-30 on OJS, OMP and OPS `main`, two runs
each (a scratch context, Distribution › License saved before each
publish, the landing page read signed out and as a signed-in Reader):
CC BY 4.0 sent `GET http://i.creativecommons.org/l/by/4.0/88x31.png`,
answered 301 to `https://licensebuttons.net/l/by/4.0/88x31.png`, 200;
CC BY-NC-ND 3.0 the same under `/l/by-nc-nd/3.0/`. With outside hosts
refused by the script (`net::ERR_INTERNET_DISCONNECTED`, a console
error naming the address) the `img` had natural width 0 and showed the
broken-image icon with "Creative Commons License" as the link's text
(177×20 on OJS and OPS, 196×20 on OMP); the sentence and its link
stayed. First sighted on a plugin-sandbox drive whose guard refused
the host.
Live-probed 2026-12-30 (K6 `cc`), all three apps, two runs with the
browser's cache working: at the first view 301 from
`i.creativecommons.org` and 200 from `licensebuttons.net`; at the second
and third the 301 came from the cache and `licensebuttons.net` answered 304.

<a id="fn-f-a25"></a>
**f-a25 — A25 evidence.** Live-probed 2026-12-09 on OJS `main`
`a57f39a5c9`, OMP `fd3bb1bfe`, OPS `309f8eef78` (lib/pkp `ec9b4fe8c2`,
ui-library `33d2f897`), two runs each, a scratch context's manager,
keys typed 60 ms apart (one leg 250 ms): "Existing text. " typed into
"License Terms" (stored with a no-break space at the end), then the
toolbar's "Bold", "Italic" or Ctrl+B, then "word". After "w" the box
read "Existing text. w" with the caret at the start; "o", "r", "d"
went in before "Existing"; the box ended as
`<p>ordExisting text. <strong>w</strong></p>` (`<em>` for Italic).
The same runs: "Existing text." typed without the space, or put in
whole by the editor, then Bold and "word", gave
`<p>Existing text.<strong>word</strong></p>`; "Existing text. " then
"word" with no press gave "Existing text. word"; an empty box with
Bold or Italic and "Hello" gave `<p><strong>Hello</strong></p>`, which
Save (`PUT contexts/{id}`, 200) kept on the page and after a reload.
"Page Footer" (Settings › Website › Appearance › Setup) gave the same
`<p>ordExisting text. <strong>w</strong></p>` on all three apps, two
runs each. No page error; the one server error, on Settings › Website,
is the Plugin Gallery list of fn-m. A lead from the code, not traced:
`FieldRichTextarea.vue` binds TinyMCE 7 through `@tinymce/tinymce-vue`
6 with `v-model`, and the editor's `setContent()` from the model value
puts the caret at the start, which fits a value handed back that no
longer matches the editor's own content (the no-break space and the
empty character the format press leaves at the caret). Kept check
`shared/playwright/checks/U40/I1/i1.js`. Re-probed 2026-12-20 on OJS
`main` `01cb9bcfc1`, OMP `085e01ca76`, OPS `58e50592eb` (lib/pkp
`9c2fa5dd11`, ui-library `f8f56a67`; the page's editor now reports
TinyMCE 8.12.0, so the TinyMCE 7 of the lead above is dated, and the
fault is unchanged), two runs each, a scratch context's manager, keys
150 ms apart: "Existing text. " with Bold, Italic or Ctrl+B and "word"
gave `<p>ordExisting text. <strong>w</strong></p>` (`<em>` for Italic)
in "License Terms", "Page Footer", Reviewer Guidance "Competing
Interests" (journal, press; `reviewerGuidance-competingInterests-control-en`),
"Abstract" (all three; `titleAbstract-abstract-control-en`) and "Modify
Review" › "Competing Interests" (journal, press;
`reviewDetailsForm-competingInterests-control`); "I am" with no space,
then Bold and "not", gave `I am<strong>not</strong>`; an empty box with
Bold and "Hello" gave `<p><strong>Hello</strong></p>`; 0 ms and 600 ms
between keys gave the same as 150 ms. Typed key by key, the space at
the end of the box is held as `&nbsp;`, the first key after the press
lands formatted with the caret then at offset 0, and the second Bold
press after the jump leaves the rest inside `<strong>`. The in-order
statement ("I am ", Bold, "not", Bold, " ", Italic, "aware", Italic,
" of any.") was saved as
`<p><strong>ot <em>aware</em> of any.I</strong> am <strong>n</strong></p>`
by License Terms' Save (`PUT contexts/{id}`, 200; shown so under
"License" on the published item's page, OJS `/article/view/{id}`, OMP
`/catalog/book/{id}`, OPS `/preprint/view/{id}`), by Abstract's Save
(`PUT publications/{id}`, 200; kept after a reload and in
`publication_settings`) and by "Modify Review" › "Save Changes"
(`POST reviewAssignments/{id}/review`, 200; stored in
`review_assignments.competing_interests`, shown as "Competing
Interests: ot aware of any.I am n" in "Review Details" on the same page
and after a reload). No page error and no response of 400 or more.
Kept check `shared/playwright/checks/U40/I1220/i1220.js`.
Live-probed 2026-12-30 (K2 `bold`): note td30.

<a id="fn-f-a26"></a>
**f-a26 — A26 evidence.** Live-probed 2026-12-09 (the runs of fn-f-a25,
OJS, OMP and OPS, two each): the License tab's accessibility tree read
`radio "Other license URL" [checked]` followed by a bare `textbox`.
Code: `FieldRadioInput.vue` puts an `isInput` option's radio, its label
text and its text box inside one `<label>`, which names only the first
control in it, the radio; the box carries only `aria-describedby`.
`PKPLicenseForm` builds "License" (`licenseUrl`) as such a field, its
"Other license URL" option `isInput: true`. Other forms with an
`isInput` option were not driven.
Live-probed 2026-12-30 (K6 `tab`), all three apps: the radio "Other
license URL", then a bare text box; no box is found by a name holding
"license".

<a id="fn-f-a27"></a>
**f-a27 — A27 evidence.** On this version read in the code, on the three
apps (the issue report's "Affects"), not driven: the test installs of
this version run PostgreSQL. The walks named here, the report's of
2026-12-23 included, were on the apps' development line. Live-probed
2026-12-22 (Rule 4), two runs of each case, OJS `main` `dee1cf2291`
(lib/pkp `5e06408cbf`) on the `mariadb` line (MariaDB 10.11,
`innodb_lock_wait_timeout` 50), scratch journals, kept script
`shared/playwright/checks/U21/I1222/i1222.js`, "Save" pressed about 1 s
after another user's "Import" in the same journal. A first "Subtitle" on
the newest submission: 200 after 23.9 and 24.1 s during imports of 25.0
and 25.2 s; during imports of 73.6 and 80.3 s `PUT …/publications/{id}`
answered 500 after 50.1 s, with the notice, the text still in the box,
and the box empty after a reload. With no import, 0.2 s. The title
changed on the newest submission: 0.1 to 0.2 s in short and long
imports. On an older submission, title or first "Subtitle": 0.2 s. The
waiting statement was the `INSERT` into `publication_settings`, in the
gap before the import's first rows; a stored value that only changes
needs no `INSERT`. Mechanism, and the other branches: the submission
wizard spec's note fn-a32 (the `DELETE` in
`EntityUpdate::updateSettings()`, held by the import's one transaction;
a reading of the code). By the code, any publication setting stored for
the first time waits; of this feature's pages only "Title & Abstract"
was driven. The report's walk, 2026-12-23: a first French title answered
500 after 50 s on OJS, OMP and OPS with MariaDB and with MySQL; a first
English "Subtitle" answered 500 on OJS with MariaDB and was saved at
once on OJS with MySQL and on OMP with MariaDB (which index the import's
`DELETE` uses decides it). A first keyword and a first category answered
500 after 50 s on OJS with MySQL, and before the report's whole fix on
OJS with MariaDB.
Issue report: [pkp-e2e#1293](https://github.com/pkp/e2e/issues/1293) ([docs/issues/U21-A32-A33-begin-submission-fails-during-native-import.md](../../../../docs/issues/U21-A32-A33-begin-submission-fails-during-native-import.md)).

<a id="fn-f-a28"></a>
**f-a28 — A28 evidence.** Live-probed 2026-12-30 (K2 `menu`), all three
apps, in Title and in Subtitle: with the menu only opened, or Bold
picked, the next click in the same box left the focus on the
"Formatting" button and the typed words were neither shown nor saved;
with no menu opened, with Bold and no click, with two clicks, or with a
click in another box first, they were kept. The menu also stays over the
page after a click on the page's heading; a click in another box closes
it.

<a id="fn-f-a29"></a>
**f-a29 — A29 evidence.** Live-probed 2026-12-30 (K2 `form`), all three
apps: "Jump to next error" pressed by a click, the Enter key or the
space bar, and "Go to …" by the Enter key or the space bar, left "T" of
"Tidal pools"; with neither pressed the whole text stood. While a second
field is still flagged, the first corrected one keeps its text.

<a id="fn-f-a30"></a>
**f-a30 — A30 evidence.** Live-probed 2026-12-30 (K2 `count`), OJS and
OPS, limit 10: eleven words with one line break showed "Word Count:
11/10" and were saved, also after a reload; in two paragraphs or with
double spaces they were refused. The refusal counts the words on either
side of the break as one. OMP has no limit.

<a id="fn-f-a31"></a>
**f-a31 — A31 evidence.** Live-probed 2026-12-30 (K2 `slow`), OJS and
OPS, a six-word abstract at limit 50, read 30 seconds after opening.
Requests held back 600 and 2000 ms with nothing cached: 0/50 in 28 of 28
openings. Processor slowed 20 times: 20 of 20; eight times: OJS 2 of 6
and 1 of 6, OPS 0 of 6 and 1 of 6; four times: 1 of 24; full speed: 0 of 8.
Code: `FieldRichTextarea.vue` counts once, a second after it is mounted,
and gives 0 while its editor is not there.

<a id="fn-f-a32"></a>
**f-a32 — A32 evidence.** Live-probed 2026-12-30 (K2 `lang`), OJS and
OPS: the over-long French abstract was seeded; a limit lowered after the
text was written leaves the same state. OMP has no limit.

<a id="fn-f-a33"></a>
**f-a33 — A33 evidence.** Live-probed 2026-12-30 (K3 `zero`), all three
apps: the keyword "0" added and saved, one more keyword added and saved:
`POST submissions/{id}/publications/{id}` answered 500, with the notice,
and Keywords was empty after a reload.
Issue report: [pkp-e2e#1320](https://github.com/pkp/e2e/issues/1320) ([docs/issues/pkp-lib-14130-keyword-zero-save-deletes-keywords.md](../../../../docs/issues/pkp-lib-14130-keyword-zero-save-deletes-keywords.md)), whose walk covers this version.

<a id="fn-f-a34"></a>
**f-a34 — A34 evidence.** Live-probed 2026-12-30 (K4 `names`), all three
apps, contributors with a French family name only, a French given name
only, and both. The copy goes by the given name alone
(`copyMultilingualData()`): empty in the new language, the names are
copied over whatever is there; filled, none is. The preferred name's
half is read in the code only.

<a id="fn-f-a35"></a>
**f-a35 — A35 evidence.** Live-probed 2026-12-30 (K5 `frui`), all three
apps: published in French, the holder was stored as "Alice Probe
(Auteur-e)" under English; published in English in the same context,
"Alice Probe (Author)"; the reset run in French wrote "(Auteur-e)" on
every item. Code: `PKPPublication::getAuthorString()` takes the role's
name in the interface language (`getLocalizedData('name')`), and the
result is stored under the context's primary language.

<a id="fn-f-a36"></a>
**f-a36 — A36 evidence.** Live-probed 2026-12-30 (K5 `form`, `fill`),
all three apps: as the entry has it, after a reload. A preprint's page
has no "DC.Rights" lines at all.

<a id="fn-f-a37"></a>
**f-a37 — A37 evidence.** Live-probed 2026-12-30 (K5 `reset`), all three
apps: before version 2 was published both versions got version 1's
values. `resetPermissions()` asks for the values without naming a
publication (note k), so all versions get one answer.

<a id="fn-f-a38"></a>
**f-a38 — A38 evidence.** Live-probed 2026-12-30 (K6 `tab`), all three
apps, two runs: Tab from the chosen license, Tab from "Author" on to
"Save" with Enter, and Shift+Tab from "License Terms". An item published
afterwards was not driven in this order. Code: `FieldRadioInput.vue`
selects its option on the text box's focus (`@focus="selectInput"`).

<a id="fn-f-a39"></a>
**f-a39 — A39 evidence.** Live-probed 2026-12-30 (K6 `cc`), all three
apps: BY 3.0 US showed the badge, sentence and link of BY 3.0 Unported;
the French deed of BY 4.0 and BY 4.0 with "http://" and "www." showed BY
4.0's; BY 2.0, BY-SA 2.5 and CC0 a link labelled with the copyright
line. The page's own "DC.Rights" (OJS, OMP) names the item's address.
Code: `PKPApplication::getCCLicenseBadge()` (note l).

<a id="fn-f-a40"></a>
**f-a40 — A40 evidence.** Test run 2026-12-30 (scenario 14), OJS:
"Metadata" opened from "Title & Abstract" in the side menu still showed
both French boxes after "Saved"; opened by its address, none, on all
three apps. Live-probed the same day (`K3/route.js`), all three apps,
`en` + `fr_CA`: "Metadata" from a stage screen closed the column, from
"Title & Abstract" kept it, on a published item too; "Title & Abstract"
from a stage screen kept it, from "Metadata" closed it. The French
keyword typed was stored each time. Code: `WorkflowPublicationForm.vue` picks once,
when it is first drawn, whether a save fetches the form again
(`customFns[props.formName]`, for `metadata` alone), and the fetched form
opens in the submission language; going from one form page to the next
keeps the component and its first choice.

<a id="fn-f-a41"></a>
**f-a41 — A41 evidence.** Test run 2026-12-30 (scenario 6), OJS and OPS:
the panel stayed open with "Please correct one error.", no message came
under Abstract within 30 seconds (OJS), and the sentence was read in the
"Go to Abstract: …" button. Live-probed the same day (K4 `panel`), OJS
and OPS: `PUT …/changeLocale` answered 400 with the sentence under
`abstract.fr_CA`, and the toast showed. Code: the panel's boxes hold one
language, so `FieldBase.vue` hands the field the whole answer, keyed by
language, and `FieldRichTextarea.vue` shows a message only for a list;
`FormErrors.vue` takes the first language's.

<a id="fn-f-a42"></a>
**f-a42 — A42 evidence.** The page, "DC.Rights" and the MARC21 record:
note td18. The PubMed file: live-probed 2027-01-02 on `stable-3_5_0`
alone, OJS, two runs (kept script
`lines/stable-3_5_0/shared/playwright/checks/U63-stable-3_5_0/K1/k1.js`,
part `pubmeta`), a scratch journal in English (primary) and French with
Copyright Holder "Author", one article in each language. Both stored
`copyrightHolder` in `en` alone ("Ada Lovelace (Author)"); the English
article's file read "Copyright (c) 2027 Ada Lovelace (Author)", the
French one's had no `CopyrightInformation`. `ArticlePubMedXmlFilter` asks
for the holder in the publication's own language, with no other to fall
back to. Only "Author" was driven.

<a id="fn-f-omp1"></a>
**f-omp1 — OMP1 evidence.** fn-l template comparison (OMP
`monograph_full.tpl` vs OJS `article_details.tpl` / OPS
`preprint_details.tpl`). Code-read 2026-08-28. Live-probed 2026-08-28
(fn-l): the book page's separate "Copyright (c) 2026 Example Society"
row between "Versions" and "License", and the copyright line shown even
with no license and no terms, where the article and preprint pages
showed nothing.
Live-probed 2026-12-30 (K6 `cc`, `terms`): the same.

<a id="fn-f-omp2"></a>
**f-omp2 — OMP2 evidence.** fn-d: OMP's `SubmissionController` does not
override `getPublicationTitleAbstractForm()`; `TitleAbstractForm`
defaults `$abstractWordLimit = 0`, `$isAbstractRequired = false`.
Code-read 2026-08-28.
Live-probed 2026-12-30 (K2 `section`, `count`): the series window has
neither "Word Count" nor "Do not require abstracts", the section window
of OJS and OPS has both; on the press no counter, and 12 words, 40 words
and an empty box all saved.

<a id="fn-f-omp3"></a>
**f-omp3 — OMP3 evidence.** fn-k string comparison (`omp/locale/en/manager.po`
vs `ojs/locale/en/manager.po` / `ops/locale/en/manager.po`). Code-read
2026-08-28. Live-probed 2026-08-28: the press's description and confirm
text as quoted in fn-k; the tool's effect identical to the journal's
and the server's (f-a2, f-a3).
Live-probed 2026-12-30 (K5 `reset`): the tab's text and the question
read as quoted.

<a id="fn-f-omp4"></a>
**f-omp4 — OMP4 evidence.** fn-g: `APP\components\forms\publication\PublicationLicenseForm`
(OMP) adds `chapterLicenseUrl` for `Submission::WORK_TYPE_EDITED_VOLUME`;
schema `omp/schemas/publication.json` `chapterLicenseUrl` (`url`).
Code-read 2026-08-28. Live-probed 2026-08-28 (scratch press manager):
the Monograph's page had no such input; the Edited Volume's showed
"Default Chapter License URL", disabled, empty, with "Override" and
"The license will be set automatically to CC Attribution 4.0 when this
is published."; an override to the CC BY-SA address survived Save and
reload (enabled, no Override); after the volume's own License URL was
overridden to CC BY-NC the chapter field's sentence read "The license
will be set automatically to CC Attribution-NonCommercial 4.0 when this
is published." Live-probed 2026-09-28 (Fields "Default Chapter License
URL", A20; scratch press, Edited Volume seeded, "Author" and "CC
Attribution 4.0" saved on Settings › Distribution › License, three
runs, identical): before the press license the field was editable with
no description and no Override; after it, locked with "Override" and
"The license will be set automatically to CC Attribution 4.0 when this
is published."; "Override" unlocked it with the sentence unchanged;
`https://example.org/chapter-license` typed and saved (`PUT
publications/{id}` 200, "Saved"): on the same page and after a reload
the value kept, the input enabled, no Override, the sentence still
naming CC Attribution 4.0. With the volume's own License URL then saved
as CC BY-NC, the chapter sentence still named "CC Attribution 4.0" on
the same page and read "… CC Attribution-NonCommercial 4.0 when this is
published." only after a reload, beside the stored chapter address.
Live-probed 2026-09-29 (Fields "Default Chapter License URL"; scratch
press with no license, Edited Volume, manager, two runs, identical;
`shared/playwright/checks/U40/I29/i29.js`): the volume's License URL
saved as CC BY-NC 4.0 (`PUT publications/{id}` 200, "Saved") left the
chapter field editable with no description on the same page; after a
reload it was disabled with "Override" and "The license will be set
automatically to CC Attribution-NonCommercial 4.0 when this is
published."; with `https://example.org/volume-license` saved instead,
the same page still named CC Attribution-NonCommercial 4.0 and after a
reload "… to https://example.org/volume-license when this is
published."; with the press's "CC Attribution 4.0" then saved (`PUT
contexts/{id}` 200) and the volume back on CC BY-NC, it kept naming
the volume's license; with the volume's License URL emptied it named
"CC Attribution 4.0" after a reload, the same page still naming the
volume's. No response of 400 or more, no page error.
Live-probed 2026-12-30 (K5 `chapter`): the same; an address without
"https://" is refused as in License URL.

<a id="fn-f-omp5"></a>
**f-omp5 — OMP5 evidence.** `monograph_full.tpl` prints
`<a href="{$publication->getData('licenseUrl')}">{translate key="submission.license"}</a>`
whenever there is no CC badge, without checking that `licenseUrl` is
set; the OJS/OPS templates print the link only inside the `licenseUrl`
branch (fn-l). Live-probed 2026-08-28 (control press, License Terms
"Terms-only paragraph omp." and no license): block `<h2 class="label">
License </h2> <a href=""> License </a> <p>Terms-only paragraph omp.</p>`;
the journal and the server rendered heading + paragraph only.
Live-probed 2026-12-30 (K6 `terms`): the link pressed sent one GET of
the same address and the page loaded anew; OJS and OPS have no link
there.
Issue report: [pkp-e2e#798](https://github.com/pkp/e2e/issues/798) ([docs/issues/U40-OMP5-book-page-license-link-no-address.md](../../../../docs/issues/U40-OMP5-book-page-license-link-no-address.md)). The team's copy is `pkp/pkp-lib#13774` (2026-11-10).

<a id="fn-f-omp6"></a>
**f-omp6 — OMP6 evidence.** OMP `VocabController::getMany()` answers the
category whose heading equals the typed text (fn-n), and
`FieldControlledVocab.setSuggestions()` drops it
(`this.inputValue !== suggestion.value.name`, fn-e); at `require`
`allowCustom: false` leaves no typed-text entry in its place. Since
pkp/pkp-lib#9906 (merged 2026-12-07; omp `a8787f4f6`, ui-library
`94d8dc8199`). Live-probed 2026-12-08, twice, scratch press: at
"Allow …" "History" typed: the lookup answered 30 with NH "History"
first, the list showed "History" (typed) and 29 categories; Enter made
a chip "History"; "NH" typed and its "History" entry clicked made a
second;
Save, reload: two "History" chips, rows `en:History` and
`en:History | NH | thema`. At "Only …" "Historical adventure fiction":
the lookup answered FJH alone, no list, Enter added nothing; "History":
29 categories, Enter added "History of art" (AGA).
Live-probed 2026-12-30 (K3 `thema`): the same at both choices.

<a id="fn-f-omp7"></a>
**f-omp7 — OMP7 evidence.** Live-probed 2026-12-30 (Rules 12a, 14b; K5
`chapter`), OMP, press at CC BY: publishing an Edited Volume filled its
License URL, Default Chapter License URL and the License URL of each
chapter that had none; a chapter's own license stayed. With the press
then at CC BY-SA the reset gave the volume CC BY-SA, while Default
Chapter License URL and the chapters still held CC BY. The chapters'
licenses before and after were read in the database; readers' chapter
pages before the reset only.

<a id="fn-f-ops1"></a>
**f-ops1 — OPS1 evidence.** fn-b: `ops/registry/userGroups.xml` author
group `permitMetadataEdit="true"`; OJS/OMP author groups carry no such
attribute. Live-probed
2026-08-28 (fn-b, fn-j): the preprint author's Title & Abstract saved
before the post and was locked after it; the journal and press authors
were read-only from the start.
Live-probed 2026-12-30 (K1 `levels`, `own`): the same.

<a id="fn-f-ops2"></a>
**f-ops2 — OPS2 evidence.** `PKPPublicationLicenseForm` sets the
`licenseUrl` description from the CONTEXT's `licenseUrl` regardless of
the publication's stored value, and `optIntoEdit` only decides the
lock. Live-probed 2026-08-28 (scratch server; preprint created through
the wizard with "CC Attribution-ShareAlike 4.0" on the "For Readers"
step, where the server default "CC Attribution 4.0" arrived
pre-selected — the wizard's matter): before posting, "Preprint:
Permissions & Disclosure" showed License URL
`https://creativecommons.org/licenses/by-sa/4.0`, enabled, no Override,
description "The license will be set automatically to CC Attribution
4.0 when this is posted."; posting kept the BY-SA address (badge and
sentence on the preprint page).
Live-probed 2026-12-30 (K5 `wizard`): CC BY-SA picked by the author on a
server with CC BY arrived filled and open over the sentence naming CC
BY, and posting kept it. With the choice left as it arrives nothing is
stored and the field is locked.

<a id="fn-f-ops3"></a>
**f-ops3 — OPS3 evidence.** OPS's own `locale/fr_CA/submission.po`
carries `publication.editDisabled`,
`submission.copyrightHolder.description`,
`publication.copyrightYearBasis.submissionDescription` and
`submission.license.description` with an empty `msgstr`, overriding the
French texts a journal and a press read, and the client prints the key
in place of the text (U57 Rule 21a). Live-probed 2026-09-30 (Rules 8, 9;
Fields "Permissions & Disclosure"; OJS, OMP, OPS, two runs; scratch
contexts with UI languages English and French (Canada); the context's
manager and the Author; a submission in production, and the same content
posted): the Author's "Titre et résumé", and "Références" pages of the
posted preprint under the `##publication.editDisabled##` banner, where
English reads "This version has been posted and can not be edited." and
a journal and a press "Cette version a été publiée et ne peut pas être
modifiée."; "Autorisations et divulgation" before and after posting with
the two description codes (English control "Copyright will be assigned
automatically to {context} when this is posted." and "The copyright year
will be set automatically based on the posted date."), no code on the
same page of a journal or a press; the editors' banner "Attention: cette
version a été publiée. Tout modification pourrait se répercuter sur le
contenu publié." on all three apps. In French, leaving the page with an
unsaved License URL asked nothing and the change was gone on return and
after reload, on all three apps (Rule 10). No request failed and no
script error was logged.
Live-probed 2026-12-30 (K5 `frui`): note td31.
Issue report: [pkp-e2e#548](https://github.com/pkp/e2e/issues/548) ([docs/issues/U49-A10-ops-french-date-posted-raw-key.md](../../../../docs/issues/U49-A10-ops-french-date-posted-raw-key.md)), shared with U49 A10 and U24 A11: the same empty texts in OPS's French file.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-30 (Rule 1; Actors rows 1, 2; K1
`levels`), all three apps. The pages in order: OJS Title & Abstract,
Contributors, Metadata, References, JATS XML, Galleys, Permissions &
Disclosure, Issue; OMP Title & Abstract, Contributors, Chapters,
Metadata, Publication Formats, References, Catalog Entry, Permissions &
Disclosure; OPS Title & Abstract, Contributors, Metadata, References,
Galleys, Permissions & Disclosure, Preprint entry; none named "Data" or
"Funding". An unassigned manager-level role and the administrator had
them in every stage, a Section Editor and Guest Editor (OJS) assigned
too; a Copyeditor in Copyediting only, a Funding Coordinator in
Submission and Review only, a Layout Editor and a Proofreader in
Production only; a Production editor assigned as such in Copyediting and
Production only (OJS, OMP). "Permissions & Disclosure" was absent for
the Copyeditor, the Funding Coordinator and the Author. The OPS author's
menu is the Preprint pages and "Discussions".

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-30 (Rule 2; Actors row 3; K1 `gate`): a
Journal Manager and an Editor assigned only as Layout Editor, or only in
another role (OPS: a manager assigned as Moderator with the box
unticked), had "Save" greyed on an unpublished and on a published item;
with the box ticked, or with an Editor's assignment beside it, they
saved.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-30 (Rule 2; Actors row 3; K1 `admin`), all
three apps: the administrator holding the manager role saved on a
submission not assigned to them; assigned as Copyeditor (OPS: Editorial
Board Member or Moderator) they were greyed out without the permission
and saved with it. With the manager role ended and Section Editor left,
they saved on a submission they are assigned to. A journal, press and
server made on the Administration screens list the administrator as
manager. The unassigned case is the workflow screen's A8.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-30 (Actors row 4; Rule 13c; K4 `who`), all
three apps, a one-version unpublished submission. With "Change", the
change going through: Journal Manager, Editor, Production editor (OJS,
OMP), administrator, Section Editor (Series Editor, Moderator), Guest
Editor with the box ticked (OJS), a manager assigned as Layout Editor
with the box ticked (OJS, OMP). Without it: the same without the box,
Guest Editor, Copyeditor, Layout Editor, and an Editorial Board Member
(OPS). "Change" and a failing Confirm: f-a19. The Author: no "Change",
box ticked or not.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-12-30 (Fields; K2 `form`), all three apps:
Abstract and Data Availability Statement show Bold, Italic, Superscript,
Subscript and "Insert/edit link", in that order, always, for the
manager, Section Editor, Copyeditor and Author. "Formatting" appears
once Title or Subtitle has the caret, by a click or by Tab.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-30 (Fields; K2 `form`, `draft`), all three
apps: Prefix, Title, Subtitle, Abstract; no plain language summary
there, on the "Metadata" settings tab or in any wizard step.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-30 (Fields; Rule 5; K2 `count`), OJS and
OPS, limit 10: 12 and 11 words refused and 10 saved, in English and in
the French column; the message stood under the column at fault with the
number it names, and the red mark in that column alone. In a section set
to "Do not require abstracts" an empty abstract saved and 12 words were
refused. The exception: f-a30.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-30 (Fields; Rule 6; K3 `fields`,
`settings`), all three apps: Keywords, Subjects, Disciplines, Supporting
Agencies, Coverage, Rights, Source, Type, Data Availability Statement,
Publisher ID, in that order, each with its help text on hover, none
marked required, no Article Number, Funding Statement or Plain Language
Summary; the statement has no description under its label. With nothing
enabled the sentence stood alone, without "Save".

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-30 (Rule 5; K2 `slow`): f-a31.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-12-30 (Rule 5; K2 `count`, `lang`), OJS and
OPS, limit 10: an over-limit abstract with "P<0.05" as its third word or
near its end, or with "P < 0.05", was refused with the number the
counter shows. Only an abstract stored with a bare "<", which the page
never writes, is undercounted: a seeded one at 12/10 let a change of the
subtitle save, and was refused in full once a word was typed in it. A
line break: f-a30. A closed column: f-a32.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-12-30 (Rule 5; K2 `nolimit`), OPS, a scratch
server and one made on "Create Server": the manager and the Moderator
met the "Error" window on pressing "Title & Abstract", the Author on
opening the preprint; after "OK" the page is a heading over an empty
column.
`GET submissions/{id}/publications/{id}/_components/titleAbstract`
answered 500, twice an opening, with the script error "Cannot set
properties of null (setting 'canSubmit')". "Edit" and "Save" unchanged
on the section stored 0 and the page opened for all three; a section
made with "Create Section" and an empty "Word Count" worked at once. OJS
opens the page in the same case. The server upgraded from 3.3 was walked
on this version 2026-12-29 (OPS `807f78b9f5`) for the issue report
([pkp-e2e#1341](https://github.com/pkp/e2e/issues/1341),
[docs/issues/2026-08-26-pkp-lib-13227-stable-3_5_0.md](../../../../docs/issues/2026-08-26-pkp-lib-13227-stable-3_5_0.md)).
Code: OPS
`api/v1/submissions/SubmissionController.php::getPublicationTitleAbstractForm()`
passes `$section->getData('wordCount')` uncast into
`TitleAbstractForm`'s `int` parameter; a missing setting is null. The
fix, pkp/ops#1380, is on `main` alone, so the register has no entry.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-12-30 (Rules 7a, 7c; K3 `aftersave`,
`wipe`), all three apps, read five seconds after "Save", after a second
"Save" and after a reload. New terms and picked suggestions, once each,
stayed as chips in every list and in both languages. With a term added
twice, or on OMP a Thema category picked, the terms were stored and the
list was then empty on the page; the second "Save" stored the empty
list, on a published item too. In a context with English and French the
English terms stayed and the French ones of the same list went, the
French column never opened. A category already on a published book of
the press stayed, and the submission wizard keeps its chips. With every
item enabled and the later lists empty, a term added twice only
collapsed to one chip. Code: `FieldControlledVocab.vue`'s `value`
watcher takes a dropped duplicate, or a category whose keys come back in
another order, for a change; it fetches the suggestions with an empty
term and keeps those that are the same objects as the value's, which
none are. The fetch is one debounced call shared by every term field, so
only the last field and language to ask is emptied.
Terms in the second language alone (live-probed 2026-12-30,
`K3/route.js`, all three apps, Keywords, unpublished items): "marées"
saved in French with no English keyword was stored and gone from the page
four seconds later; on the reopened page it showed, a "Save" with nothing
typed emptied the list again, and the next "Save" deleted it. With an
English keyword beside it both stood after two saves. The empty English
list is sent as an empty text and comes back from "Save" as an empty
list, which the same watcher takes for a change. Subjects, Disciplines
and Supporting Agencies share the field (code).
The fix, ui-library `7611b0b8` (2026-09-01, pkp/pkp-lib#324), is on
`main` alone, so the register has no entry; that it covers the second
language's terms is read in its code, where the watcher sets the list
from the saved value.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-12-30 (Rules 2, 9; K4 `lock`, K1 `own`), all
three apps: with the box ticked again after publishing on screen, the
Author's "Save" was greyed on version 1 and on the version 2 an editor
made, on "Title & Abstract" and "Metadata"; the published banner stood
on version 1 alone; "Contributors" offered no button but the header's
"Preview"; nothing typed survived a reload.

<a id="fn-td14"></a>
**td14** — Live-probed 2026-12-30 (Rule 2; K1 `own`), all three apps: an
Editor and a Section Editor (OPS: manager, Moderator) who are also the
submission's Author saved in both views before publishing, and were
greyed out in both, on version 1 and version 2, after it; on a scheduled
version too (Section Editor and Author).

<a id="fn-td15"></a>
**td15** — Live-probed 2026-12-30 (Rule 9; A4; K4 `lock`), all three
apps: publishing and scheduling (OJS an issue not yet published, OMP and
OPS a future date) unticked the box on every Author assignment of the
submission; after "Unpublish" ("Unpost") and "Unschedule" the Author's
"Save" was greyed with no banner and no notice; ticked again by the
manager or an Editor, it saved and the text was there after a reload. A
Section Editor's "OK" on that window saves nothing ([Stage
participants](U35-stage-participants.md) A1).

<a id="fn-td16"></a>
**td16** — Live-probed 2026-12-30 (Rule 10; K1 `leave`, K4 `panel`), all
three apps: another version, "Close", a reload, "Metadata",
"Contributors", a stage of the side menu, publishing, "Unpublish"
("Unpost"), "Create New Version" and Confirm in the language panel each
dropped the text with no question, notice or browser dialog; the publish
window closed, "No" to the new version, and the language panel's
"Cancel" kept it.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-12-30 (Rule 12b; Settings; K5 `fill`,
`made`), all three apps: "Alice Probe, Ben Probe (Author); Cleo Probe
(Translator)" in the sentence, stored and on the page; in the order
Alice, Cleo, Ben "Alice Probe (Author); Cleo Probe (Translator); Ben
Probe (Author)"; with Author unticked "Alice Probe, Ben Probe; Cleo
Probe (Translator)"; items already published kept theirs. The box is
ticked for every role of a journal, press and server made on the
Administration screens. OPS has one author role at install, so a second
was seeded.

<a id="fn-td18"></a>
**td18** — Live-probed 2026-12-30 (Rule 12b; K5 `lang`): a French item
in an English-first context, "Author": the holder stored in English
alone; both language versions of the page read "Alice Probe (Author)";
"DC.Rights" held the license alone (OJS, OMP; a preprint's page has no
such lines) and the MARC21 record "Copyright (c) 2026" (OJS; a press and
a preprint server do not offer the format). Controls: "Journal" with a
French item, and "Author" with an English one: the name in all places.

<a id="fn-td19"></a>
**td19** — Live-probed 2026-12-30 (Rule 12c; K5 `year`), OJS: in the
2025 issue 2025, whatever the article's own date; scheduled in the
unpublished 2022 issue, then published with it, 2022; an issue with no
date, published with an article scheduled in it, took the day's date.
Emptying "Date Published" of a published issue is refused with "Date
Published is required when the issue is published." On the article
basis: the article's own year.

<a id="fn-td20"></a>
**td20** — Live-probed 2026-12-30 (Rule 13a; K4 `states`), all three
apps: readout and "Change" there while unpublished, gone when published,
back when unpublished, gone again with a second version, on both
versions, and still gone with version 1 unpublished beside version 2;
the stage screens kept the readout throughout.

<a id="fn-td21"></a>
**td21** — Live-probed 2026-12-30 (Rule 13a; A5; K4 `states`), all three
apps: f-a5.

<a id="fn-td22"></a>
**td22** — Live-probed 2026-12-30 (Rule 14c; K5 `reset`): in review,
declined and in production 1970 on OJS at the article basis and on OPS,
the current year on OMP; an item published and unpublished again: OJS
2025 (its issue, at the issue basis) or 2024 (its own date), OMP and OPS
2024; scheduled: OJS 1970 at the article basis and the current year at
the issue basis (its issue had no date), OMP and OPS 2031, the scheduled
year.

<a id="fn-td23"></a>
**td23** — Live-probed 2026-12-30 (Rule 14d; K5 `resetfr`), all three
apps: as the rule has it, for "Author" after "Journal", for a custom
statement typed in English alone, and for one whose French text was
emptied in Settings. Issue report:
[docs/issues/pkp-lib-10475-reset-permissions-keeps-other-language-holder.md](../../../../docs/issues/pkp-lib-10475-reset-permissions-keeps-other-language-holder.md).

<a id="fn-td24"></a>
**td24** — Live-probed 2026-12-30 (Rule 15b; Actors row 7; K6 `terms`),
all three apps, signed out and as every role read: the block above
"License" when the statement is filled, none when it is not, and no
funding statement block. On OJS the "Issue" block stands between the
two, on OMP the copyright line.

<a id="fn-td25"></a>
**td25** — Live-probed 2026-12-30 (Rule 16; K3 `data`), all three apps:
ticked, the field joined "Metadata" and the side menu's pages stayed the
same; unticked, the field went and readers still saw the block, also
after another save of the page; ticked again, the text was back; emptied
and saved, the block went from the item's page.

<a id="fn-td26"></a>
**td26** — Live-probed 2026-12-30 (Side effects; K1 `log`), all three
apps: under "Login As" the line read "admin admin", and nothing named
the account acted as.

<a id="fn-td27"></a>
**td27** — Live-probed 2026-12-30 (Settings; K3 `settings`), all three
apps, the headings in order: Keywords, Subjects, Thema Subjects (OMP),
Disciplines, Supporting Agencies, Coverage, Rights, Source, Type,
Competing Interests, References, Data Availability Statement,
Categories, Publisher ID; no Plain Language Summary, Funding Statement,
Funders, Data Citations or Article Number. Of the "Publisher ID" boxes
only the publication's brought the field. A re-ticked item started at
"Do not request …".

<a id="fn-td28"></a>
**td28** — Live-probed 2026-12-30 (Cross-feature; K3 `cross`), all three
apps: "Details" is Title, Keywords, Abstract and References; the other
step has the asked and required items, the statement last of them. On
OPS the License section's choice became License URL before posting.

<a id="fn-td29"></a>
**td29** — Live-probed 2026-12-30 (Cross-feature; K3 `cross`), OJS and
OMP with the URN plugin on: "Identifiers" had the URN field alone,
Publisher ID stood on "Metadata", and "DOIs" in the side menu.

<a id="fn-td30"></a>
**td30** — Live-probed 2026-12-30 (A25; K2 `bold`), all three apps, in
Abstract, "License Terms", "Page Footer" and, on OJS and OMP, "Competing
Interests": "Existing text. " with Bold, Italic or Ctrl+B and "word"
gave "ordExisting text. **w**", typed fast or slowly. With no space at
the end, a space only in the middle, an empty box or a new paragraph the
word landed in place. The space matters in a box opened with saved text
as well.

<a id="fn-td31"></a>
**td31** — Live-probed 2026-12-30 (Rule 9; OPS3; K5 `frui`, K4 `lock`):
OPS in French showed "##publication.editDisabled##" to the Author on
every page of the posted version, and before and after posting the three
codes of OPS3 to the manager, the License URL's when the server has a
default license. OJS and OMP showed French words in all these places.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| "Title & Abstract" page | workflow screen → Publication → Title & Abstract | AFFW-395 |
| "Metadata" page (+ empty message) | workflow screen → Publication → Metadata | AFFW-397 · AFFW-430 |
| Data availability statement | workflow screen → Publication → Metadata; it has no page of its own | AFFW-400 (the page: absent) |
| "Permissions & Disclosure" page | workflow screen → Publication → Permissions & Disclosure (editorial roles) | AFFW-421 |
| Published-version banner (editorial) | any Publication page of a published version | AFFW-379 |
| Published-version banner (author) | any Publication page of a published version, author view | AFFW-380 |
| "Current Submission Language" readout | every stage screen (link suppressed) | AFFW-281 |
| "Change" button → Change Submission Language panel | Publication pages (editorial) → Change | AFFW-285 · AFFW-381 · AFFW-382 · AFFW-457 · AFFW-458 · AFFW-459 · VUE-085 |
| Settings › Distribution › License form | Settings → Distribution → License | AFFM-090 |
| Tools › Permissions › Reset permissions | Tools → Permissions → "Reset Article Permissions" | AFFM-163 (tab bar AFFM-161 and page ops ROUTE-018 belong to *Import & export*) |
| License block on the landing page | published item's page | AFFR-065 (the data-availability block rides AFFR-063) |
| Term suggestions API | `vocabs?vocab=…&locale=…&submissionId=…` | API-049 |
| Publication forms API | `submissions/{id}/publications/{id}/_components/{titleAbstract,metadata,permissionDisclosure,changeLanguageMetadata}` + `PUT …/publications/{id}` + `PUT …/changeLocale` (the omnibus controller is *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)*'s) | API-061 (OMP's `permissionDisclosure` re-registration; its `catalogEntry` component is *Catalog management*'s) |
| Publication record shape | — | SET-019 (shared), SET-032 (OJS), SET-037 (OMP), SET-043 (OPS) |
| Vocabulary browser modal | no such window: the term fields offer their list only | VUE-090 (waived: absent) |
| "View All Submission Details" window | the reviewer's page, step 1 (*[Reviewer's review](U28-reviewers-review.md)*, its Rule 7, which owns it) | AFFW-711 (delegated to that spec) |

## Reference — code anchors

- `lib/pkp/api/v1/submissions/PKPSubmissionController.php` —
  `editPublication()`, `changeLocale()`, `copyMultilingualData()`,
  `getPublication{TitleAbstract,Metadata,License}Form()`,
  `getChangeLanguageMetadata()`, `publishPublication()` (clears the
  Author's flag, A4); OJS/OPS
  `api/v1/submissions/SubmissionController.php`
  (title/abstract section policy), OMP's (`permissionDisclosure`).
- `lib/pkp/classes/components/forms/publication/{TitleAbstractForm,PKPMetadataForm,PKPPublicationLicenseForm}.php`,
  OMP `classes/components/forms/publication/PublicationLicenseForm.php`,
  `lib/pkp/classes/components/forms/submission/ChangeSubmissionLanguageMetadataForm.php`.
- `lib/pkp/classes/publication/Repository.php` (`validate()`, `edit()`,
  `publish()`), `lib/pkp/classes/submission/Repository.php`
  (`canEditPublication()`, `resetPermissions()`), each app's
  `classes/submission/Submission.php` (`_getContextLicenseFieldValue()`),
  `lib/pkp/classes/submission/maps/Schema.php`
  (`canChangeMetadata()`, behind the submission's
  `canCurrentUserChangeMetadata`).
- `lib/pkp/schemas/publication.json` + app overlays; `lib/pkp/schemas/context.json`
  (metadata and license settings).
- `lib/ui-library/src/pages/workflow/composables/useWorkflowPermissions.js`,
  `useWorkflowConfig/workflowConfig{Editorial,Author}{OJS,OMP,OPS}.js`,
  `useWorkflowNavigationConfig/*.js`;
  `components/publication/{WorkflowPublicationForm,WorkflowPublicationEditWarning,WorkflowPublicationEditDisabled,WorkflowChangeSubmissionLanguage}.vue`;
  `modals/WorkflowChangeSubmissionLanguageModal.vue` + store;
  `components/Form/fields/{FieldControlledVocab,FieldText,FieldRichText,FieldRichTextarea}.vue`.
- `lib/pkp/api/v1/vocabs/PKPVocabController.php` — term suggestions.
- `lib/pkp/pages/management/PKPToolsHandler.php` +
  `lib/pkp/templates/management/tools/{index,permissions}.tpl`.
- `lib/pkp/classes/components/forms/context/{PKPLicenseForm,PKPMetadataSettingsForm}.php`
  + each app's `LicenseForm.php` / `MetadataSettingsForm.php`.
- `templates/frontend/objects/article_details.tpl` (OJS) /
  `monograph_full.tpl` (OMP) / `preprint_details.tpl` (OPS) — reader
  blocks (forked copies); `PKPApplication::getCCLicenseBadge()`.
