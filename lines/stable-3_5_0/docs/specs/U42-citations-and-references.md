---
name: citations-and-references
status: draft
---

# Citations & references

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A scholarly work cites other works. This feature records them: the
**references** are the work's reference list, one entry per cited work,
typed or pasted as plain text, one reference per line, for each
publication version. Authors can be asked, or required, to give them while
submitting. The editorial team maintains the list on the workflow's
"References" page. Readers see it on the published item's page, and it
travels outward with the item's metadata (Side effects). The free-text
*Data Availability Statement* belongs to
*[Publication metadata](U40-publication-metadata.md)*.

## Actors & permissions

**Editing follows the publication, not these screens.** The list can be
changed by exactly the people who may edit the publication's metadata at
that moment: the gate, and its rules for published versions, belong to
*[Publication metadata](U40-publication-metadata.md#edit-gate)*. Everyone
else who reaches the page sees it read-only (Rule 7). Which roles reach the
Publication area's pages at all, and on which stages, is the workflow
screen's rule
([→ the Publication tabs](U24-workflow-screen-and-stage-access.md#publication-tabs)).
During submission, that gate does not hold the submitting author back: on
their own draft the wizard's References box is always editable.
<sup>a</sup>

| Action | Who may, and when |
|--------|--------------------|
| **See the "References" page (workflow)** | • every role that sees the Publication area's pages, the Author included, while the journal's References setting is not switched off (Rule 2) <sup>a</sup> <sup>td5</sup> |
| **Change the references (workflow)** | • whoever may currently edit the publication's metadata ([→ edit gate](U40-publication-metadata.md#edit-gate)). Everyone else gets the read-only page (Rule 7) <sup>a</sup> <sup>td5</sup> |
| **Type references while submitting (wizard)** | On the wizard's "Details" step, while the journal asks for or requires references (Rule 8), whoever may open the draft's wizard (*[Submission wizard](U21-submission-wizard.md)*, its row "Open a draft's wizard"):<br>• the submitting author<br>• Journal Manager and Site Administrator; on a journal or press also an Editor and a Production Editor<br>• a Section Editor assigned to the draft <sup>b</sup> <sup>td7</sup> |
| **See references on the published page** | • any reader, on a published item's landing page, when the version has references (Rule 10) <sup>p</sup> <sup>td12</sup> |
| **See references as a Reviewer** {OJS OMP} | • nobody: the review screen shows none (Rule 11) <sup>n</sup> <sup>td15</sup> |
| **Configure references** | On Settings › Workflow › Submission › "Metadata" (Settings that modify behavior), whoever may open the Settings pages ([→ who opens Settings](U07-journal-identity-and-about-pages.md#settings-access)):<br>• Journal Manager; on a journal or press also an Editor and a Production Editor<br>• {OJS} a Site Administrator, with or without a role in the journal<br>• {OMP OPS} a Site Administrator only while they hold a manager-level role there; any other gets the access-denied page ⚠ ([→ Journal identity & about pages, A1](U07-journal-identity-and-about-pages.md#a1))<br>• a Section Editor or an Author who types the page's address gets the access-denied page <sup>c</sup> <sup>td17</sup> |

<a id="fields"></a>
## Fields & validation

One box, in two places: the wizard's "Details" step, and the workflow's
"References" page, where a **Save** button stands under it. <sup>b</sup>
<sup>d</sup> <sup>td1</sup> <sup>td7</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **References** | In the wizard, only while the journal requires references; on the workflow page, never | One multi-line box with the help text "Enter each reference on a new line so that they can be extracted and recorded separately." Any text is accepted, and nothing checks what a line holds (Rule 4). In the wizard, an empty box the journal requires stops the submission at "Review" (Rule 8). On the workflow page the box carries no required mark whatever the setting, and an empty box is saved as an empty list (Rule 5). <sup>b</sup> <sup>d</sup> <sup>td1</sup> <sup>td3</sup> |

**Typing that is not saved is dropped without a question.** Text typed on
the "References" page and not saved is gone after a move to another page of
the workflow's side menu, after another version is chosen under "All
Versions", and after the workflow screen is closed or left in any other
way. It is gone, too, once the version is published with the text still in
the box: the publish window does not mention it, and the published list
lacks it. In the wizard, text typed since the last save is lost on leaving
the page (Rule 8). <sup>q27</sup> <sup>td6</sup>

## Rules & state

### References

1. **One reference list per version.** Each publication version carries its
   own ordered list of references, each reference one entry with its own
   text. The wizard and the workflow's "References" page show the list of
   the version being edited, the landing page that of the version being
   read. Choosing another version under "All Versions" on the "References"
   page shows that version's list. <sup>o</sup> <sup>td11</sup>
2. **Availability follows the References setting.** The setting on
   Settings › Workflow › Submission › "Metadata" has four levels (Settings
   that modify behavior). Switched off: no "References" page in the
   workflow and no References box in the wizard, but references stored
   earlier stay on the published page (Rule 10), and are on the workflow
   page again once the setting is switched back on. Enabled without asking
   authors ("Do not request…"): the workflow page only. Ask or require: the
   wizard's box as well (Rule 8). A new journal starts at "ask".
   <sup>c</sup> <sup>td16</sup>
3. **The References page.** The Publication area's **"References"** entry
   opens a page headed "Publication: References" ("Preprint: References" on
   a preprint server). Under the page's version and publishing controls
   ([→ the publication page frame](U24-workflow-screen-and-stage-access.md),
   its Rule 17) it holds the "References" box
   ([Fields & validation](#fields)), with the version's whole list in it,
   one reference per line, and the **Save** button. On a published version
   a line above the box reads "Warning: This version has been published.
   Editing it may impact the published content.", on a preprint server too,
   and also where **Save** is grayed out (Rule 7). The Author reads another
   line there
   ([→ Publish, schedule & versions](U49-publish-schedule-and-versions.md),
   its Rule 8a). <sup>d</sup> <sup>td1</sup> <sup>td5</sup>
4. **What "Save" stores.** "Save" replaces the version's list with what the
   box holds: each line becomes one reference, in line order. "Saving" and
   then "Saved" show beside the button, and the box then shows the list as
   it was stored: <sup>e</sup> <sup>td2</sup>
   - blank lines are skipped, a line of only spaces or tabs included;
   - spaces and tabs at a line's ends are dropped, and runs of them inside
     it shrink to one space;
   - a backslash is dropped: "C:\data" is stored as "C:data";
   - a line that repeats another is kept, as a reference of its own.
5. **Adding, changing, moving and removing.** All four are edits of the
   text in the box, followed by "Save": a new line adds a reference, a
   changed line changes it, a line moved up or down moves it, and a deleted
   line removes it. Emptying the box and saving removes every reference of
   this version. Nothing asks for a confirmation, and nothing brings the
   earlier list back. <sup>e</sup> <sup>td3</sup>
6. **A reference is its text alone.** No screen splits a reference into
   title, authors or identifiers, and none looks it up in an outside
   registry; a DOI in the text stays part of the text. There is no separate
   list for the datasets a work relies on: a dataset is cited as a line
   among the references. <sup>e</sup> <sup>td4</sup>
7. **Read-only presentation.** For a viewer who may not edit the
   publication (Actors & permissions), the page shows the same box and list
   with **Save** grayed out. The box can still be typed in, but nothing can
   be saved. <sup>a</sup> <sup>td5</sup>

### References while submitting

8. **The wizard's References box.** While the journal asks for or requires
   references, the "Details" step shows the References box
   ([Fields & validation](#fields)) after the title, keywords and abstract.
   The box holds the whole list as text, and each save of the step stores
   it as "Save" does on the workflow page (Rule 4). <sup>b</sup>
   <sup>td7</sup>
   - **When the step saves.** Moving to another step, by "Continue" or the
     step rail, saves the step at once, so a change carried to "Review" is
     listed there, and "Submit" › "Submit" completes the submission with
     it. "Save for Later" also saves the step before the "Saved for Later"
     screen shows. "Details" is the wizard's first step, so it has no
     "Back".
   - **Staying on the step, or leaving it.** While the author stays on the
     step, the wizard saves on its timer, about a minute after the "Last
     saved" time in the footer
     ([→ autosave](U21-submission-wizard.md#autosave)). When that minute is
     already over as the author starts typing, the wizard saves about a
     second later and stores the line cut off after its first letters; the
     box shows the whole line, and the rest is saved a minute later
     ⚠ ([→ Submission wizard, A18](U21-submission-wizard.md#a18)). Leaving
     the page before a save (another address, the dashboard) drops the
     typed text without a question. <sup>td7</sup>
   - **On "Review".** The "Review" step's "Details" section lists the
     references one per line under "References", or "None provided". It
     lists them as stored, while the box on "Details" keeps the text as it
     was typed until the wizard is opened again. With several submission
     languages, "Review" has one "Details" section per language, and the
     references stand in the submission language's alone. <sup>td8</sup>
     <sup>td10</sup>
   - **Required and empty.** When the journal requires references and the
     box is empty, "Review" lists "References / None provided". When the
     step's check has finished ("Checking your submission" shows while it
     runs, [→ the Review step](U21-submission-wizard.md#review-step)),
     "This field is required." shows above "References" and "Submit" is
     grayed out. The submission cannot be completed until the box is
     filled. <sup>td9</sup>
   - **Back on "Details" after that check.** The box carries "This field is
     required." under it, a message a screen reader that lands on the box
     does not get ⚠ [A24](#a24). <sup>td9</sup>

### Across versions and to readers

9. **New versions start with a copy.** Creating a new version (see
   *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*)
   copies the newest version's references, in their order, into the new
   version. From then on each version's list changes independently.
   <sup>o</sup> <sup>td11</sup>
10. **What readers see.** On a published item's landing page, a
    **"References"** block lists the version's references, one paragraph
    each, in list order, with each web address in a reference's text turned
    into a link (Rule 10a). The block appears whenever the version has
    references, even after the journal switched the References setting off.
    The page of a version with no references has no "References" block: no
    heading and no empty section. A list saved on a published version is on
    its page at the next load. The page itself belongs to
    *[Article landing page & reading](U13-article-landing-page-and-reading.md#references)*
    (on a press, *Monograph landing page*). <sup>p</sup> <sup>td12</sup>
    - 10a. **Where an address's link leads.** An address that begins
      "http://", "https://" or "ftp://" shows as written and is a link that
      opens in the same tab. "www.example.org/page" and "doi:10.1234/abc"
      stay plain text, and so does an address typed with "HTTPS://" in
      capitals or with an accented letter in its site name
      ("https://exämple.org/x"). The link runs to the next space or square
      or angle bracket, less a full stop or comma at its end. So: <sup>p</sup>
      <sup>q26</sup> <sup>q27</sup> <sup>td13</sup>
      - an apostrophe in an address is part of its link:
        "https://example.org/kilo's-page" opens whole;
      - a double quote mark in an address cuts what its link opens:
        "https://example.org/a"b" shows whole but opens
        "https://example.org/a". A web address cannot hold a double quote
        unless it is written "%22";
      - a semicolon, colon or question mark right after an address goes
        into its link;
      - "(https://doi.org/10.1234/f8)." links to
        "https://doi.org/10.1234/f8)", the bracket included
        ⚠ [A30](#a30).
    - 10b. **HTML in a reference.** HTML typed in a reference's text works
      on the landing page when the site allows the tag in its texts:
      `<em>Nature</em>` shows "Nature" in italics, and `H<sub>2</sub>O` a
      lowered 2. Any other tag is left out and its content kept:
      `<span>x</span>` shows "x". A `script` tag goes with what it holds.
      A reference that already holds a link starting `<a href="…">` keeps
      that link, and no other address in it becomes one. With anything
      between `<a` and `href`, the link comes out broken ⚠ [A32](#a32).
      The workflow page's box and the wizard's "Review" show the tags
      as typed. <sup>p</sup> <sup>td14</sup>
11. **What a Reviewer sees** {OJS OMP}. The review screen shows no
    references: its "View All Submission Details" window (see
    *[Reviewer's review](U28-reviewers-review.md#step-1)*) leaves them out
    under every review type. <sup>n</sup> <sup>td15</sup>

## Side effects

- Each "Save" on the "References" page, one that changes nothing included,
  adds one "Submission metadata updated" line to the submission's Activity
  Log (*[Submission activity log & notes](U38-submission-activity-log-and-notes.md#what-is-logged)*).
  In the wizard, each save of a changed References box adds one too, and
  leaving "Details" with nothing changed adds none. The title, keywords and
  abstract are saved apart from the box and add a line of their own, so a
  step with both changed adds two. No line says what changed. <sup>r</sup>
  <sup>td18</sup>
- A saved reference list sends no email and raises no notification.
  <sup>r</sup> <sup>td18</sup>
- References travel outward as their text, one entry each: <sup>r</sup>
  <sup>td19</sup>
  - in the Native XML export (Tools › "Native XML Plugin"), and back in
    through its import (*[Import & export](U63-import-export.md)*);
  - {OJS} in the generated JATS XML (the "JATS XML" page,
    *[JATS & Body Text](U48-jats-and-body-text.md)*) and in the PubMed
    export (Tools › "PubMed XML Export Plugin");
  - in the landing page's hidden tags for Google Scholar, one
    "citation_reference" each
    (*[Search-engine metadata & analytics](U20-search-engine-metadata-and-analytics.md)*).
- DOI registrations carry no references {OJS OPS}: neither a journal's or
  preprint server's Crossref registration nor a journal's DataCite one
  holds them (*[DOIs](U45-dois.md)*). <sup>r</sup> <sup>td19</sup>

## Settings that modify behavior

One setting, on Settings › Workflow › Submission › "Metadata", among the
other metadata items that *[Publication metadata](U40-publication-metadata.md)*
describes in general terms (the box that enables an item and the
submission-time choice under it). <sup>c</sup> <sup>td16</sup>

- **"References"** ("Collect a submission's references in a separate field.
  This may be required to comply with citation-tracking services such as
  Crossref."): the box "Enable references metadata", then "Do not request
  references from the author during submission." / "Ask the author to
  provide references during submission." / "Require the author to provide
  references before accepting their submission." Install default: enabled
  at "Ask the author…". Unticked: no References page, no wizard box, stored
  references still shown to readers (Rules 2, 10). "Do not request…": the
  page without the wizard box. "Require…": the wizard's box is marked
  required and an empty one stops the submission (Rule 8); the workflow's
  page can still be saved empty (Rule 5). <sup>c</sup> <sup>td16</sup>

Who may edit the list follows the Roles setting "Permit submission metadata
edit." and each participant's assignment, described by
*[Publication metadata](U40-publication-metadata.md#edit-gate)*.

## Cross-feature interactions

- *[Publication metadata](U40-publication-metadata.md)*: owns the edit gate
  the list follows ([→ edit gate](U40-publication-metadata.md#edit-gate)),
  the general mechanics of the "Metadata" settings screen, and the Data
  Availability Statement.
- *[Workflow screen & stage access](U24-workflow-screen-and-stage-access.md)*:
  which roles see the "References" entry, and where it sits in the
  Publication area
  ([→ the Publication tabs](U24-workflow-screen-and-stage-access.md#publication-tabs)).
- *[Submission wizard](U21-submission-wizard.md)*: the "Details" and
  "Review" steps, their autosave and the submit check that Rule 8's
  required references take part in.
- *[Reviewer's review](U28-reviewers-review.md)*: the "View All Submission
  Details" window that shows no references (Rule 11).
- *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*:
  creating the version that receives the copies of Rule 9.
- [Article landing page & reading](U13-article-landing-page-and-reading.md) and
  [Monograph landing page](U69-monograph-landing-page.md): the published page whose
  "References" block Rule 10 describes.
- *[Submission activity log & notes](U38-submission-activity-log-and-notes.md)*:
  the line each save writes (Side effects).
- [DOIs](U45-dois.md), [Import & export](U63-import-export.md),
  [JATS & Body Text](U48-jats-and-body-text.md) and
  [Search-engine metadata & analytics](U20-search-engine-metadata-and-analytics.md):
  the registrations, exports, generated JATS XML and page tags named under
  Side effects.

## Canonical scenarios

Scenarios 1–3 run on the seeded journal with ready accounts and scratch
submissions; scenarios 4–9 run on scratch journals with throwaway
accounts, because each needs a setting at its other end or changes one.
The accounts, passwords and tooling recipe are in the footnote. <sup>s</sup>

1. **Maintain the reference list**

   Given: Journal Manager, on the seeded journal, with an Author's
   submitted scratch submission that has no references.

   - **"References"**: open the submission's workflow, then its
     Publication area, then "References": the page is headed
     "Publication: References" ("Preprint: References" on a preprint
     server) and shows, top to bottom, the "Add" box labelled
     "References" with its **Add** button, a "Delete all references"
     link, and a table titled "Structured References" with the line "The
     above references have been organised here in a structured format."
     and the search box "Search references here" above it (Rule 3).
   - **An empty Add**: press **Add** with the box empty: "This field is
     required." appears, nothing is added, and **Add** stays grayed out
     until something is typed in the box ([Fields & validation](#fields)).
   - **Several lines at once**: type four lines into the box: "Alpha
     study 2020" with two spaces between each pair of words, an empty
     line, "Beta trial 2021" with two spaces before and after it, and
     "Gamma report 2022"; press **Add**: the box empties, "Saved" shows
     beside **Add**, and the table lists "Alpha study 2020", "Beta trial
     2021" and "Gamma report 2022", in that order and with single spaces
     (Rule 5).
   - **Edit**: open the "More Actions" ("…") menu of "Alpha study 2020":
     it offers "Edit" and "Delete"; press "Edit": the "Edit citation"
     panel holds one box, "Edit Raw Citation", with the reference's text.
     Clear the box and press "Save": "This is not a valid string." and
     "This field is required." show under the box and "Please correct one
     error." at the foot, the panel stays open and the row keeps its
     text. Type "Alpha study 2020, revised" and press "Save": the panel
     closes and the row reads "Alpha study 2020, revised" (Rules 4, 6;
     [Fields & validation](#fields)).
   - **Search**: type "BETA" in "Search references here": the table does
     not change until you press Enter; then it lists "Beta trial 2021"
     alone. Press the box's "Clear search phrase" (×): all three rows are
     back (Rule 8).
   - **The Author's read-only page** (journal, press): the submission's
     Author: open the same page of their own submission: the three rows
     are listed, **Add** and "Delete all references" are grayed out, and
     the rows carry no "…" menu; type
     "Delta paper 2023" in the "Add" box: the box takes it, but **Add**
     stays grayed out; type "gamma" in the search box and press Enter:
     the table lists "Gamma report 2022" alone (Rule 9).
   - **Delete**: Journal Manager: choose "…" › "Delete" on "Gamma report
     2022": a confirmation headed "Delete" asks "Are you sure you wish to
     delete this item? This action cannot be undone."; press "Cancel":
     the row stays; delete it again and press "OK": the row is gone
     (Rule 7).
   - **Delete all references**: press "Delete all references": a
     confirmation headed "Delete all references" reads "This will remove
     all references currently listed. You'll need to re-enter and process
     your citations again if you continue."; press "OK": the table reads
     "The citations list is empty, please add citations above." (Rules 3,
     7).
   - **Nothing else happens**: the submission's Activity Log gained no
     line from these adds, edits and deletes, and no email about them
     reached the mail catcher (Side effects).
   - **Control**: before the first add, the table read "The citations
     list is empty, please add citations above." (Rule 3). <sup>s</sup>

2. **Type references while submitting**

   Given: Author, on the seeded journal, which asks for references
   during submission, with the Author's own unfinished submission
   carrying its file.

   - **The "Details" step**: open the unfinished submission and go on to
     its "Details" step: after the title, keywords and abstract comes the
     "References" box, with the help text "Enter each reference on a new
     line so that they can be extracted and recorded separately." and no
     required mark (Rule 16; [Fields & validation](#fields)).
   - **An empty box on "Review"**: leave the box empty and press
     "Continue" on each step until "Review": its "Details" section shows
     "None provided" under "References" (Rule 16).
   - **A repeated line**: open "Details" again from the step rail, type
     "Beta trial 2021", "Alpha study 2020" and "Beta trial 2021" on three
     lines and press "Continue", which saves the step at once (Rule 16).
   - **On "Review"**: press "Continue" on each following step until
     "Review": its "Details" section lists under "References" "Beta trial
     2021", "Alpha study 2020" and "Beta trial 2021", one per line, the
     repeated line kept (Rule 16).
   - **"Save for Later"**: open "Details" from the step rail, add a
     fourth line, "Delta paper 2023", and press the footer's "Save for
     Later": the "Saved for Later" screen shows. Open the unfinished
     submission again and press "Continue" on each step until "Review":
     its "Details" section lists the four lines under "References",
     "Delta paper 2023" last (Rule 16).
   - **The footer's "Back"**: open "Details" from the step rail, replace
     "Delta paper 2023" with "Epsilon note 2024" and press the footer's
     "Back": "Upload Files" shows. Press "Review" in the step rail: its
     "Details" section lists "Epsilon note 2024" last under "References"
     (Rule 16).
   - **The step rail to "Review"**: open "Details" from the step rail,
     replace "Epsilon note 2024" with a line of three spaces and press
     "Review" in the step rail: its "Details" section lists "Beta trial
     2021", "Alpha study 2020" and "Beta trial 2021" under "References"
     and nothing for the line of spaces; complete the submission with
     "Submit" › "Submit" (Rule 16).
   - **The Journal Manager's list**: Journal Manager: open the new
     submission's workflow, then its Publication area, then
     "References": the rows read "Beta trial 2021", "Alpha study 2020"
     and "Beta trial 2021", in that order (Rules 1, 16).
   - **Control**: the Journal Manager's table holds those three rows and
     no other: the empty box saved on the way to the first "Review"
     added no reference (Rule 16). <sup>s</sup>

3. **Read a published item's references**

   Given: Reader, on the seeded journal, with a published scratch
   submission whose references are "Zulu report 2019" and "Alpha study
   2020 https://example.org/alpha", in that order, a second published
   scratch submission with no references, and a third whose references
   are "Kappa survey 2018 https://example.org/kappa." and "Quote study
   2013 https://example.org/a"b".

   - **The "References" block**: open the first item's landing page (an
     article's page; on a press the catalog's book page, on a preprint
     server the preprint's page): a "References" block lists "Zulu report
     2019" and then "Alpha study 2020 https://example.org/alpha", one
     paragraph each, in list order (Rule 27).
   - **The linked address**: "https://example.org/alpha" is a link, and
     it opens in a new tab (Rule 27).
   - **An address followed by a full stop**: open the third item's
     landing page: "Kappa survey 2018 https://example.org/kappa." shows
     as written, and its link covers "https://example.org/kappa" without
     the full stop and opens "https://example.org/kappa" (Rule 27a).
   - **An address with a double quote**: on the same page, "Quote study
     2013 https://example.org/a"b" shows whole, and its link opens
     "https://example.org/a" in a new tab (Rule 27a).
   - **Control**: the second item's page has no "References" block at
     all: no "References" heading and no reference text (Rule 27).
     <sup>s</sup>

4. **The journal's References setting**

   Given: Journal Manager and an Author, on a scratch journal at the
   install defaults, with a published scratch submission whose one
   reference is "Alpha study 2020", the Author's own unfinished
   submission carrying its file, and a submitted scratch submission whose
   one reference, typed in the wizard's References box, is "Alpha study
   2020. https://doi.org/10.1234/abcd".

   - **"Do not request…"**: open Settings › Workflow › Submission ›
     "Metadata"; under "References" the box "Enable references metadata"
     is ticked with "Ask the author to provide references during
     submission." chosen; choose "Do not request references from the
     author during submission." and save. Author: open the unfinished
     submission and go on to its "Details" step: it has no References
     box. Journal Manager: the published submission's Publication area
     still lists "References" (Rule 2; Settings bullet 1).
   - **Switched off**: on the same screen untick "Enable references
     metadata": the "References Metadata Lookup" box disappears; save.
     The published submission's Publication area lists no "References"
     entry. Author: the unfinished submission's "Details" step still has
     no References box. Open the published item's landing page (an
     article's page; on a press the catalog's book page, on a preprint
     server the preprint's page): its "References" block still lists
     "Alpha study 2020" (Rules 2, 27; Settings bullets 1, 2).
   - **"Require…"**: tick "Enable references metadata" again, choose
     "Require the author to provide references before accepting their
     submission." and save. Author: open the unfinished submission again
     and go on to its "Details" step: the References box is marked
     required. Leave it empty and press "Continue" on each step until
     "Review": once "Checking your submission" has gone, its "Details"
     section shows "None provided" under "References", "This field is
     required." stands above "References", and "Submit" is grayed out
     (Rule 16; Settings bullet 1).
   - **The box filled**: open "Details" from the step rail, type "Gamma
     report 2022" in the References box, press "Continue" on each step
     until "Review", then "Submit" › "Submit": the submission completes.
     Journal Manager: the new submission's "References" page lists "Gamma
     report 2022" (Rule 16).
   - **References added with lookup off**: Journal Manager: open the
     workflow of the submission whose reference is "Alpha study 2020.
     https://doi.org/10.1234/abcd", then its Publication area, then
     "References"; type these twelve lines (Bravo to Lima, with Quote
     after Hotel) in the "Add" box and press
     **Add**: "Bravo letter 2019 (doi:10.1234/bravo).", "Charlie note
     2018, doi:10.1234/charlie, p. 4", "Delta paper 2017
     https://dx.doi.org/10.1234/delta", "Echo report 2016
     hdl:10419/12345. Accessed 2020-01-01.", "Foxtrot thesis 2015
     urn:nbn:de:1234-5678, 2015.", "Golf data 2014
     http://example.org/set/", "Hotel preprint 2021 arxiv:2101.12345v2",
     `Quote study 2013 https://example.org/a"b`,
     "India letter 2010 [doi:10.1234/india].", "Juliet study 2009
     https://doi.org/10.1002/%28SICI%291097-0258", "Kilo trial 2008
     https://doi.org/10.1002%2Fsim.4780" and "Lima article 1963
     https://doi.org/10.1175/1520-0469(1963)020%3C0130:DNF%3E2.0.CO;2".
     The table lists "Alpha study 2020. https://doi.org/10.1234/abcd" and
     the twelve new references after it, in the order typed, each row
     showing its text (Rules 4, 5).
   - **Lookup switched on**: on Settings › Workflow › Submission ›
     "Metadata" tick "Enable references structuring and metadata lookup"
     and save. Open that submission's "References" page again:
     no "Processing references" box stands under the "Add" box, since no
     lookup was asked for any of its references (Rule 13). The row of
     "Alpha study 2020. https://doi.org/10.1234/abcd" shows the DOI
     "10.1234/abcd" as a link opening doi.org, and its "Edit" shows
     "10.1234/abcd" in "DOI" (Rule 17).
   - **Identifiers read from the text**: open the "Edit" of each of the
     twelve rows added in turn and close it with "Close": Bravo's "DOI"
     holds "10.1234/bravo",
     Charlie's "DOI" "10.1234/charlie", Delta's "DOI" "10.1234/delta",
     Echo's "Handle" "10419/12345", Foxtrot's "URN"
     "urn:nbn:de:1234-5678" with no comma, Golf's "URL"
     "http://example.org/set/" as written, Hotel's "Arxiv"
     "2101.12345v2", Quote's "URL" "https://example.org/a", India's
     "DOI" "10.1234/india" with no bracket, Juliet's "DOI"
     "10.1002/(SICI)1097-0258" and Kilo's "DOI" "10.1002/sim.4780",
     each with "URL" empty, and Lima's "DOI"
     "10.1175/1520-0469(1963)020<0130:DNF>2.0.CO;2", its "%3C" and
     "%3E" read as "<" and ">". The
     rows link those DOIs, the handle, the arXiv ID and Golf's and
     Quote's web addresses, Quote's link opening "https://example.org/a",
     Juliet's and Kilo's rows link no web address, and Foxtrot's row shows
     "urn: urn:nbn:de:1234-5678" as plain text (Rules 11 step 1, 12,
     17).
   - **"Add" with lookup on**: type "Mike memo 2011" and "November
     review 2012" on two lines in the "Add" box and press **Add**: a box
     under the "Add" box reads "Processing references - 0/2", counting
     the two references just added and none of the thirteen before them
     (Rule 13).
   - **Control**: before the first change, the Author's "Details" step
     showed the References box with no required mark, and the published
     submission's Publication area listed "References" (Rules 2, 16).
     <sup>s</sup>

5. **Metadata lookup switched on**

   Given: Journal Manager, on a scratch journal with "References Metadata
   Lookup" switched on, with a scratch submission whose one reference is
   "Alpha study 2020" and a second whose one reference, "Delta paper
   2023", has had its lookup fail for good.

   - **The page with lookup on**: open the submission's workflow, then
     its Publication area, then "References": above the "Add" box stand
     the heading "Structured References" and the text "Structuring and
     Metadata Lookup is enabled for this Journal. The system will process
     your references and retrieve DOIs and other metadata from external
     sources. This may take some time, but you can continue working on
     your submission and return to this page later to view the updated
     structured citations." (on a press or a preprint server, check only
     that it opens "Structuring and Metadata Lookup is enabled";
     [A4](#a4) records the rest); "Reprocess all references" stands
     beside "Delete all references", and "Expand All" heads the table's
     second column (Rule 10). A box under the "Add" box reads "Processing
     references - 0/1": the reference came in with lookup on, so its
     lookup is under way, and on a test install no lookup service answers
     and the retries outlast the scenario by hours (Rules 11, 13).
   - **"Expand All" with nothing structured**: press "Expand All": it
     reads "Collapse All"; press it again: "Expand All"; nothing else on
     the page changes (Rule 10).
   - **A plain row**: the row shows "Alpha study 2020", and its "…" menu
     offers "Edit", "Delete" and "Reprocess" (Rules 4, 12, 15).
   - **An empty "Edit Raw Citation"**: press "Edit": the "Edit citation"
     panel shows the structured form, its "Edit Raw Citation" box marked
     "* Required"; clear that box and press "Save": "This field is
     required." shows under it and the panel stays open; press the
     panel's "Close": the row still reads "Alpha study 2020"
     ([Fields & validation](#fields)).
   - **Structured by hand**: press "Edit" again; type "10.1234/abcd" in
     "DOI", "Alpha study" in "Title", "Journal of Tests" in "Source Name"
     and "12" in "Volume"; under "Author Information" press "Add" and
     type "Ada" as Given Name and "Lovelace" as Family Name; press "Save":
     the panel closes, the row shows the DOI "10.1234/abcd" as a link
     opening doi.org, then the title "Alpha study" with an expander, and
     its "…" menu no longer offers "Reprocess". A box under the "Add" box
     reads "Processing references - 0/1" (no lookup finishes on a test
     install) (Rules 11–15).
   - **The details**: click the row's expander: the details show
     "Lovelace Ada", "Journal of Tests", "Volume: 12" and the reference's
     own text "Alpha study 2020" in small print (Rule 12).
   - **Only the text edited**: press "Edit", change "Edit Raw Citation"
     to "Alpha study 2020, revised" and press "Save": the row still shows
     the DOI link and the title "Alpha study", and its details now show
     "Alpha study 2020, revised" in small print (Rule 14).
   - **"Arxiv" in its three forms**: press "Edit", type "2101.12345v2"
     in "Arxiv" and press "Save": the row shows the arXiv ID
     "2101.12345v2" as a link; press "Edit" again: "Arxiv" holds
     "2101.12345v2". Replace it with "arxiv:2101.12345v2" and save, then
     with "https://arxiv.org/abs/2101.12345v2" and save: each time the
     reopened "Edit" holds "2101.12345v2" (Rule 12;
     [Fields & validation](#fields)).
   - **An author's ORCID iD**: press "Edit"; in the "Lovelace" row under
     "Author Information" type "https://example.com/0000-0002-1825-0097"
     in "ORCID iD" and press "Save": "The ORCID iD you specified is
     invalid. Please include the full URI (e.g.
     "https://orcid.org/0000-0002-1825-0097")." shows under that box and
     the panel stays open. Replace it with "javascript:alert(1)" and
     press "Save": the same message. Press "Close": the row's details
     list "Lovelace Ada" with no ORCID link. Press "Edit" again, type
     "https://orcid.org/0000-0002-1825-0097" in Ada's "ORCID iD", press
     "Add" under "Author Information" twice, and type "Charles",
     "Babbage" and "https://sandbox.orcid.org/0000-0002-1825-0097" in the
     first new row and "Mary" and "Somerville" in the second, leaving its
     "ORCID iD" empty; press "Save": the panel closes, and the row's
     details list "Lovelace Ada" and "Babbage Charles", each with an
     ORCID link to the address typed, and "Somerville Mary" with none
     (Rule 12; [Fields & validation](#fields)).
   - **"Add" with lookup on**: type "Beta trial 2021
     https://doi.org/10.1234/efgh" and "Gamma report 2022" on two lines
     in the "Add" box and press **Add**: both are listed after the
     "Alpha study" row, and the box under the "Add" box reads
     "Processing references - 0/3" (Rules 5, 13).
   - **The lookup's first step**: let the site's background jobs run
     once (Rule 14a) and reload the page: the "Beta trial 2021" row shows
     the DOI "10.1234/efgh" as a link opening doi.org (Rules 11, 12).
   - **DOIs typed by hand**: press "Edit" on the "Beta trial 2021" row,
     replace its "DOI" with "10.5678/hand" and press "Save": the row
     links "10.5678/hand". Press "Edit" on "Gamma report 2022", type
     "10.5678/gamma" in "DOI" and press "Save": the row links
     "10.5678/gamma" (Rule 14). Both are typed after the first step has
     run; [A25](#a25) records a DOI typed before it.
   - **"Reprocess all references"**: press it: a confirmation headed
     "Reprocess all references" reads "This will reprocess all references
     currently listed. You'll need to re-enter your manual changes again
     if you continue."; press "OK". Let the site's background jobs run
     once and reload the page: the "Beta trial 2021" row links
     "10.1234/efgh" again and its "Edit" shows "10.1234/efgh" in "DOI";
     the "Gamma report 2022" row still links "10.5678/gamma"; the "Alpha
     study" row still shows the DOI link "10.1234/abcd" and the title
     "Alpha study" (Rules 14a, 15).
   - **A lookup failed for good**: open the second submission's
     "References" page: the "Delta paper 2023" row carries the badge
     "Metadata lookup failed" under its text, and its "…" menu offers
     "Reprocess"; the box under the "Add" box reads "0 of 1 references
     processed, 1 failed" with "The metadata lookup could not be
     completed for some references, usually because an external service
     was temporarily unavailable. They are marked below - you can edit
     them by hand, or use Reprocess to try again." (Rules 12, 13).
   - **Control**: on Settings › Workflow › Submission › "Metadata"
     untick "Enable references structuring and metadata lookup" and
     save: the first submission's "References" page shows no lookup
     heading or text, no "Reprocess all references", no "Expand All" and
     no progress box; the first row shows only "Alpha study 2020,
     revised", and its "Edit" offers the "Edit Raw Citation" box alone.
     Tick the box again and save: that row shows its DOI link and title
     again (Settings bullet 2; Rules 3, 6).
     <sup>s</sup>

6. **Maintain data citations**

   Given: Journal Manager, on a scratch journal whose "Data Citations"
   setting is at "Ask the author for data citation metadata during
   submission.", with an Author's submitted scratch submission that has
   no data citations.

   - **"Data"**: open the submission's workflow, then its Publication
     area, then "Data": the page is headed "Publication: Data"
     ("Preprint: Data" on a preprint server) and opens with the table
     "Data Citations", the line "Add formal data citations, ensuring
     datasets are properly credited and appear alongside other
     references in the publication." and, above the table, "Order" and
     "Add Data Citation" (Rules 18, 19).
   - **An empty save**: press "Add Data Citation": the "Add Data
     Citation" panel opens; press "Save" with nothing filled: the panel
     stays open with "This field is required." under "Title" and an error
     under "Relationship type" ([Fields & validation](#fields)).
   - **The foot after a refused save**: the panel's foot reads "Please
     correct 2 errors." with a "Jump to next error" button beside it, and
     holds, for a screen reader only, a "Go to Title: This field is
     required." button and a "Go to Relationship type: …" button; no
     notice shows at the page's top right
     ([Fields & validation](#fields)).
   - **Refused values**: type "Ocean temperature records" in "Title",
     choose "Supporting data that were generated for the study
     (generated)." as "Relationship type" and "DOI" as "Identifier type",
     type "not-a-doi" in "Identifier" and press "Save": the save is
     refused with ""not-a-doi" is not a valid DOI identifier.". Replace
     the identifier with "https://doi.org/10.1234/abcd", type "202" in
     "Year" and press "Save": "This must be 4 digits long.". Replace the
     year with "2024"; under "Creators" press "Add", type "Ada" as Given
     Name, "Lovelace" as Family Name and "0000-0002-1825-0097" as ORCID
     iD, and press "Save": "The ORCID iD you specified is invalid. Please
     include the full URI (e.g. "https://orcid.org/0000-0002-1825-0097")."
     ([Fields & validation](#fields)).
   - **The page notice**: type "20a4" in "Year" and "example" in "URL":
     "Save" stays grayed out, because Ada's refused ORCID iD box has not
     changed. Type "0000-0002-1825-0097" again in Ada's ORCID iD box and
     press "Save": "This is not a valid integer." and "This must be 4
     digits long." show under "Year", "This is not a valid URL." under
     "URL", and the ORCID iD message again under Ada's row; the foot
     reads "Please correct 3 errors.", and at the page's top right the
     notice reads "The form was not saved because 3 error(s) were
     encountered. Please correct these errors and try again.". Replace
     the year with "2024" and empty "URL"
     ([Fields & validation](#fields)).
   - **Two creators refused**: under "Creators" press "Add" and type
     "Charles" as Given Name, "Babbage" as Family Name and
     "0000-0002-1825-0097" as ORCID iD; press "Save": the ORCID iD
     message shows under both rows' ORCID iD boxes, the foot reads
     "Please correct one error." and the notice "The form was not saved
     because 1 error(s) were encountered. Please correct these errors
     and try again.". Replace Babbage's ORCID iD with
     "https://orcid.org/0000-0002-1825-0097": the message is gone from
     both rows; press "Save": it shows again under Ada's row alone
     ([Fields & validation](#fields), "Creators").
   - **The saved data citation**: replace Ada's ORCID iD with
     "https://orcid.org/0000-0002-1825-0097" and press "Save": the panel
     closes and the table's row shows "10.1234/abcd" above "Ocean
     temperature records" (Rules 19, 21).
   - **View and Edit**: the row's "…" menu offers "View", "Edit" and
     "Delete". "View" opens "View Data Citation" with the fields as text
     and the panel's "Close" as its only button; close it. "Edit" opens
     "Edit Data Citation" with "Identifier" holding "10.1234/abcd";
     change "Title" to "Ocean temperature records, revised" and press
     "Save": the row shows the new title (Rules 20, 21;
     [Fields & validation](#fields)).
   - **Identifier types "ARXIV", "URI" and "PURL"**: press "Edit" on the
     row, choose "ARXIV" as "Identifier type", replace "Identifier" with
     "https://arxiv.org/abs/1234.12345v2" and press "Save": the row shows
     "1234.12345v2" above the title. Edit it again with "3456.34567v4" as
     "Identifier": the row shows "3456.34567v4". Again with "URI" and
     "http://example.org/data": the row shows "http://example.org/data".
     Again with "PURL" and "http://purl.org/dc/elements/1.1/": the row
     shows "http://purl.org/dc/elements/1.1/", as typed (Rule 19;
     [Fields & validation](#fields), "Identifier").
   - **Ordering**: add two more data citations the same way, "Dataset B"
     and then "Dataset C", each with "Supporting data without specifying
     whether they were generated or analyzed (supporting)." as
     "Relationship type" and nothing else: the table lists "Ocean
     temperature records, revised", "Dataset B" and "Dataset C", in that
     order. Press "Order": each row's "…" menu gives way to up and down
     arrows ([A19](#a19)), and the button reads "Save Order"; press the
     up arrow on "Dataset C" until it is the first row and press "Save
     Order": the menus come back and the table lists "Dataset C" first,
     then the other two in the order they stood before; reload the page:
     the same order (Rule 23).
   - **One added after "Save Order"**: add "Dataset D" the same way as
     "Dataset B": the table lists "Dataset C", "Ocean temperature
     records, revised", "Dataset B" and "Dataset D", in that order;
     reload the page: "Dataset D" is still last (Rule 23).
   - **Delete**: choose "…" › "Delete" on "Dataset B": a confirmation
     headed "Delete" asks "Are you sure you wish to delete this item?
     This action cannot be undone."; press "Cancel": the row stays;
     delete it again and press "OK": it is gone (Rule 22).
   - **The Author's view** (journal, press): the submission's Author:
     open the same "Data" page of their own submission: the table lists
     "Dataset C", "Ocean temperature records, revised" and "Dataset D"
     with no line under its heading, no "Order" and no "Add Data
     Citation", and each row's "…" menu offers "View" alone (Rule 20).
   - **Nothing else happens**: the submission's Activity Log gained no
     line from these adds, edits, moves and deletes, and no email about
     them reached the mail catcher (Side effects).
   - **Control**: before the first add, the table read "No data
     citations have been added." (Rule 19). <sup>s</sup>

7. **Declare data citations while submitting**

   Given: Author, on a scratch journal whose "Data Citations" setting is
   at "Ask the author for data citation metadata during submission.",
   with the Author's own unfinished submission carrying its file.

   - **The "Data" section**: open the unfinished submission and go on to
     its "Details" step: a section headed "Data", with the line
     "Information about the research data associated with your
     submission.", holds the Data Citations table with "Order" and "Add
     Data Citation" (Rule 24).
   - **An added data citation**: press "Add Data Citation", type "Ocean
     temperature records" in "Title", choose "Supporting data without
     specifying whether they were generated or analyzed (supporting)." as
     "Relationship type" and press "Save": on a journal the table shows
     the row at once; on a press or a preprint server reload the page
     first ([A10](#a10)), and the row is there (Rule 24).
   - **On "Review"**: press "Continue" on each step until "Review": its
     "Details" section lists "Ocean temperature records" under "Data
     Citations"; complete the submission with "Submit" › "Submit"
     (Rule 24).
   - **The Journal Manager's list**: Journal Manager: open the new
     submission's workflow, then its Publication area, then "Data": the
     Data Citations table lists "Ocean temperature records" (Rules 18,
     19).
   - **Control**: before the add, the section's table read "No data
     citations have been added." (Rules 19, 24). <sup>s</sup>

8. **A new version copies both lists**

   Given: Journal Manager, on a scratch journal with data citations and
   "References Metadata Lookup" switched on, with a published scratch
   submission whose references are "Alpha study 2020" and "Beta trial
   2021" and whose one data citation is "Ocean temperature records".

   - **Lookups under way**: open the submission's workflow, then its
     Publication area, then "References": a box under the "Add" box
     reads "Processing references - 0/2", both references' lookups being
     under way (Rule 13).
   - **The new version**: create a new version of the submission (see
     *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*):
     the new version's "References" page lists "Alpha study 2020" and
     "Beta trial 2021", and its "Data" page lists "Ocean temperature
     records" (Rule 26).
   - **The copies' lookups**: the new version's "References" page reads
     "Processing references - 0/2" under the "Add" box, counting the
     lookups the two copies got of their own (Rules 13, 26).
   - **Changes on the new version**: on the new version, delete "Beta
     trial 2021" with "…" › "Delete" › "OK", add "Gamma report 2022"
     through the "Add" box, and delete "Ocean temperature records" the
     same way: its "References" page lists "Alpha study 2020" and "Gamma
     report 2022", and its Data Citations table reads "No data citations
     have been added." (Rules 5, 7, 22, 26).
   - **Control**: switch the Publication area back to the published
     version: its "References" page still lists "Alpha study 2020" and
     "Beta trial 2021", and its "Data" page "Ocean temperature records"
     (Rules 1, 26). <sup>s</sup>

9. **What a Reviewer sees** {OJS OMP}

   Given: Reviewer, on a scratch journal with data citations switched on
   and the review type "Anonymous Reviewer/Disclosed Author", with an
   accepted review request on a submission whose one data citation is
   "Ocean temperature records" and whose one reference is "Alpha study
   2020"; and a second scratch journal set up the same way with the
   review type "Anonymous Reviewer/Anonymous Author".

   - **The disclosed-author review**: open the review from the Reviewer's
     dashboard and press "View All Submission Details": the window holds
     the Data Citations table with "Ocean temperature records", no line
     under its heading, no "Order" and no "Add Data Citation"; the row's
     "…" menu offers "View" alone, and "View" opens "View Data Citation".
     "Alpha study 2020" appears nowhere in the window (Rule 25; Actors
     row 7).
   - **The anonymous review**: the same walk on the second journal: the
     window shows no Data Citations table (Rule 25).
   - **Control**: Journal Manager: on the second journal, the
     submission's "Data" page lists "Ocean temperature records"
     (Rule 19). A preprint server has no review stage. <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Planned**:
  - a Section Editor assigned to a draft, and the Journal Manager through
    "Complete submission", typing in the wizard's References box and having
    it saved (Actors row 3) [other 2026-12-30]
  - an Editor and a Production Editor {OJS OMP} saving the "References"
    setting (Actors row 6) [other 2026-12-30]
  - a line typed on the "References" page and not saved, gone after another
    page of the side menu, another version, closing the screen, and
    publishing the version ([Fields & validation](#fields), last paragraph)
    [other 2026-12-30]
  - the "Warning: This version has been published…" line above the box of a
    published version (Rule 3) [other 2026-12-30]
  - a refused References box showing "This field is required." under it on
    "Details" (Rule 8, "Back on "Details" after that check")
    [other 2026-12-30]
  - on the published page, a question mark right after an address in its
    link, and an address with "HTTPS://" in capitals or an accented letter
    in its site name as plain text (Rule 10a) [other 2026-12-30]
  - a reference's own link starting `<a href="…">` kept on the published
    page, and a `script` tag left out with what it holds (Rule 10b)
    [other 2026-12-30]
  - the wizard's lines in the Activity Log: two for a step left with the
    abstract and the references both changed, none for one left unchanged
    (Side effects bullet 1) [other 2026-12-30]
- **Rarely met**:
  - a DOI written with its angle-bracket part as it is, as in
    "doi:10.1175/1520-0469(1963)020<0130:DNF>2.0.CO;2" (Rule 11 step 1):
    only references to articles from before about 2000 carry it, and
    scenario 4 reads the same DOI from Lima's encoded address
  - markup typed right after a DOI, as in `doi:10.1234/abc<o:p></o:p>`
    (Rule 11 step 1): it comes only with text pasted from a word
    processor's HTML
  - "Data Citations" at "Do not request data citation metadata from the
    author during submission.": the "Data" page without the wizard's
    "Data" section (Settings bullet 3; Rules 18, 24)
  - "Data Citations" switched off with data citations stored: the list
    hidden on the "Data" page, in the wizard and in the Reviewer's
    window, and listed again once switched back on (Rule 18)
- **Nothing new to test**:
  - a row's "Reprocess", its confirmation, and "Cancel" on either
    confirmation (Rule 15): "Reprocess" sends the reference through the
    same chain as "Reprocess all references" › "OK" in scenario 5
  - a wizard box saved again unchanged keeping its references rather
    than deleting them and adding them again (Rule 16): "Review" and the
    References page read the same either way, as scenario 2 reads them
  - a reference structured by hand keeping its DOI link, title and
    expander in a new version (Rule 26)
  - typing dropped without a question on "Close" or on leaving the page
    ([Fields & validation](#fields), last paragraph)
  - "Source Type" and "Type" in "Edit citation", which arrive with
    nothing chosen and have no empty entry ([Fields & validation](#fields))
  - an assigned Section Editor whose assignment may edit the
    publication (Actors row 2): the page scenario 1's Journal Manager
    edits
  - a Site Administrator whose only role in the journal is an
    unassigned assistant role (Actors rows 2 and 5): the read-only pages
    the Author opens in scenarios 1 and 6
  - the Journal Manager configuring the three settings (Actors row 9):
    the settings screen scenarios 4 and 5 save
- **Register carries it**:
  - A2 (a pasted line already in the list dropped while "Saved" shows;
    Rule 5)
  - A3 (the search keeping rows whose text lacks the typed word; Rule 8)
  - A4 (the lookup text saying "this Journal" on a press or a preprint
    server; Rule 10; scenario 5 passes it)
  - A9 (data citations at "Require…" warning on "Review" without
    stopping the submission; Rule 24)
  - A10 (the wizard's Data Citations table unchanged after a save on a
    press or a preprint server; Rule 24; scenario 7 passes it)
  - A11 (no data citations on the landing page; Rule 27)
  - A13 (a blank author row saved and making a reference structured;
    Rule 11)
  - A14 (the author boxes with no names for a screen reader;
    [Fields & validation](#fields))
  - A15 (a data citation's identifier that cannot be removed;
    [Fields & validation](#fields))
  - A16 (the expander's name and keyboard, and the invisible "Collapse"
    buttons; Rules 4, 12)
  - A17 ("Edit" saving the text of another reference; Rule 6)
  - A19 (the ordering arrows with no names for a screen reader; Rule 23;
    scenario 6 passes them)
  - A24 (a refused box's message not tied to the box for a screen
    reader; Rule 8)
  - A25 (a DOI typed before the lookup's first step replaced by the
    text's DOI; Rule 14a)
  - A26 (whether the services' answers replace details typed while the
    lookup was under way; Rule 14a)
  - A29 (an address with an apostrophe linked, and picked out, only up
    to the apostrophe, and opening in the same tab when "target='…'"
    follows it; Rules 11, 27a)
  - A30 (a closing bracket taken into an address's link on the published
    page; Rule 10a)
  - A32 (a reference's HTML link broken on the published page when
    anything stands between `<a` and `href`; Rule 10b)
- **No seed**:
  - a reference structured by the services: its identifier links,
    title, details and the "Wikidata" and "OpenAlex" badges (Rules 11,
    12); no service answers on a test install
  - "No structured information found" on a row whose lookup finished
    (Rule 12)
  - "All {total} references successfully processed" (Rule 13)
  - the services' answers overwriting details edited by hand, after
    "Reprocess all references" (Rule 15) or typed while the lookup was
    under way (Rule 14a; A26)
  - the lookup's requests to Crossref, OpenAlex and ORCID, their
    retries and the failed mark (Side effects bullet 2)
- **Owned by another feature**:
  - a line typed in the wizard after a quiet minute, stored cut off (Rule 8,
    "Staying on the step, or leaving it"; *Submission wizard*, its A18)
  - a Site Administrator without a manager-level role opening the
    "Metadata" settings {OJS} or getting the access-denied page {OMP OPS}
    (Actors row 6; *Journal identity & about pages*)
  - the wizard's autosave while the author stays on the step (Rule 16;
    *Submission wizard*, scenario 3)
  - the Author of an unposted preprint, who gets every control on both
    pages (Actors row 2; *Publication metadata*'s edit gate, scenario 3)
  - a Section Editor or an Author typing the settings page's address
    and getting the access-denied page (Actors row 9; *Publication
    metadata*)
  - "Permit submission metadata edit." and the assignment's metadata
    permission (Settings, last paragraph; *Publication metadata*,
    scenario 3)
  - the lists in the Native XML export, the JATS XML and the DOI
    registrations (Side effects bullet 3; *DOIs*, *Import & export*,
    *JATS & Body Text*)
  - the Crossref plugin's hourly DOI fetch (Side effects bullet 4;
    *DOIs*)
  - the references offered in the "Body Text" editor (Side effects
    bullet 5; *JATS & Body Text*)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-24), unreviewed unless an
entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A24](#a24) | Screen reader users hear a form field called invalid, but not the error message shown under it | 🐞 | low | — |
| [A30](#a30) | On the published page, a web address in brackets in a reference links with the closing bracket included | 🐞 | minor | — |
| [A32](#a32) | On the published page, a link written in HTML in a reference breaks unless "href" comes first in it | 🐞 | minor | — |

### All apps

<a id="a24"></a>
**A24 — Screen reader users hear a form field called invalid, but not the error message shown under it** · 🐞 · low.
When a journal requires references and the wizard's "Review" has found the
box empty, "Details" shows "This field is required." under the References
box. A screen reader user who moves into the box hears it called invalid,
but not the message: the message is not tied to the box. The user finds it
only by reading on past the box, or above "References" on "Review". Every
field of the editorial screens' forms is built on the same part and has the
same fault. Some forms, such as "Make a Submission", also list each failed
field with its message at their foot for a screen reader; the wizard's
steps have no such list.
Basis: probe, 2026-12-30. <sup>f-a24</sup>
Report: refresh owed — the 3.5 drive of 2026-12-30 found the submission wizard's steps with no list at their foot, so the Summary's list of the forms without one, and the "Way round", lack the wizard, where authors meet the fault; the foot is hidden by the style of `SubmissionWizardPage.vue`, on `main` too (code), and `DecisionPage.vue` hides it the same way (code); the Cause, `describedByIds()` in `FieldBase.vue`, is not touched (2026-12-30)

<a id="a30"></a>
**A30 — On the published page, a web address in brackets in a reference links with the closing bracket included** · 🐞 · minor.
A reference that gives its address in brackets, such as "In brackets
(https://doi.org/10.1234/f8).", shows on the published page as written,
but the link covers the closing bracket and opens
"https://doi.org/10.1234/f8)", an address with a bracket at its end
that is not the one meant. The full stop after the bracket stays out of
the link. The same fault is
*[Article landing page & reading](U13-article-landing-page-and-reading.md#a10)*'s
A10.
Basis: probe, 2026-12-30. <sup>f-a30</sup>

<a id="a32"></a>
**A32 — On the published page, a link written in HTML in a reference breaks unless "href" comes first in it** · 🐞 · minor.
A link that starts `<a href="…">` works in a reference (Rule 10b). One
whose tag names anything else first, such as
`<a class="ref" href="https://example.org/six">six</a>`, does not. The
reader expects the word "six" as a link and sees
`https://example.org/six">six`, and pressing it opens the item's own page
again. Written with `target="_blank"` first, it opens that page in a new
tab. The reference as stored keeps the link as typed.
Basis: probe, 2026-12-30. <sup>f-a32</sup>

### Retired

<a id="a1"></a>
**A1 — A Site Administrator with no journal role cannot change references** · ✅ · retired. Withdrawn: the state cannot be reached.

<a id="a2"></a>
**A2 — Pasting a reference already in the list drops it silently, and the References page still says "Saved"** · ✅ · retired. Not on this version.

<a id="a3"></a>
**A3 — "Search references here" keeps references whose text does not contain the typed word** · ✅ · retired. Not on this version.

<a id="a4"></a>
**A4 — On a press or a preprint server, the References page says metadata lookup "is enabled for this Journal"** · ✅ · retired. Not on this version.

<a id="a5"></a>
**A5 — A reference whose lookup failed for good looks like one still waiting** · ✅ · retired. Not on this version.

<a id="a6"></a>
**A6 — References page: the lookup's progress box counts only structured references and says "All 2 done" over five** · ✅ · retired. Not on this version.

<a id="a7"></a>
**A7 — A DOI in a reference typed while submitting is not recorded as its DOI when metadata lookup is off** · ✅ · retired. Not on this version.

<a id="a8"></a>
**A8 — A data citation added after the Data Citations table was ordered appears first, not last** · ✅ · retired. Not on this version.

<a id="a9"></a>
**A9 — An author can submit with no data citations when the journal requires them** · ✅ · retired. Not on this version.

<a id="a10"></a>
**A10 — On a press or preprint server, the submission wizard's data citations and funders still read empty after a save** · ✅ · retired. Not on this version.

<a id="a11"></a>
**A11 — Readers never see data citations** · ✅ · retired. Not on this version.

<a id="a12"></a>
**A12 — An arXiv ID entered for a reference or a data citation loses its version, or is refused with it** · ✅ · retired. Not on this version.

<a id="a13"></a>
**A13 — "Edit citation" keeps an author row added or deleted before "Close", and the next "Save" stores it** · ✅ · retired. Not on this version.

<a id="a14"></a>
**A14 — A screen reader hears no name for the author boxes in "Edit citation" and the data citation panel** · ✅ · retired. Not on this version.

<a id="a15"></a>
**A15 — Editing a data citation, its identifier cannot be removed and a cleared Repository, Year or URL is kept** · ✅ · retired. Not on this version.

<a id="a16"></a>
**A16 — The row expander is always named "Collapse" and ignores the keyboard** · ✅ · retired. Not on this version.

<a id="a17"></a>
**A17 — "Edit" accepts a repeated reference that "Add" drops** · ✅ · retired. Not on this version.

<a id="a18"></a>
**A18 — A References change carried to "Review" by the step rail is lost on "Submit"** · ✅ · retired. Overturned: not a bug.

<a id="a19"></a>
**A19 — The ordering arrows have no names** · ✅ · retired. Not on this version.

<a id="omp1"></a>
**OMP1 — A book with no references shows an empty "References" heading** · ✅ · retired. Duplicate of A20.

<a id="a20"></a>
**A20 — On a press or a preprint server, a book or preprint with no references shows an empty "References" heading** · ✅ · retired. Not on this version.

<a id="a21"></a>
**A21 — In French the References page shows raw codes** · ✅ · retired. Overturned: a missing translation is no finding.

<a id="a22"></a>
**A22 — A reference author's "ORCID iD" takes any web address, and editors' ORCID icon links to it** · ✅ · retired. Not on this version.

<a id="a23"></a>
**A23 — A new version taken while its references are being looked up shows "Processing references - 0/n" for good** · ✅ · retired. Not on this version.

<a id="a25"></a>
**A25 — A DOI an editor corrects in "Edit citation" before the lookup starts is replaced by the reference text's DOI** · ✅ · retired. Not on this version.

<a id="a26"></a>
**A26 — Whether a lookup that finishes after a hand edit replaces what the editor typed** · ✅ · retired. Not on this version.

<a id="a27"></a>
**A27 — With the wizard's References box refused, "Jump to next error" and the screen reader's "Go to {field}" button leave the cursor on the button** · ✅ · retired. Not on this version.

<a id="a28"></a>
**A28 — A reference whose text holds an arXiv ID with a subject class cannot be saved in "Edit citation" once the ID is picked out** · ✅ · retired. Not on this version.

<a id="a29"></a>
**A29 — A web address with an apostrophe in a reference links to the address cut at the apostrophe, on the published page and on the References page** · ✅ · retired. Not on this version.

<a id="a31"></a>
**A31 — A DOI link written with its slash encoded gives the reference no DOI and becomes its web address** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code read 2026-12-30 at the version's checkouts: ojs `1838d13871`, omp
`079b6c4f8`, ops `807f78b9f5`, each on lib/pkp `8b5600c3fc`; ui-library
`0f33b2fc` (OJS, OMP) and `71c96fb7` (OPS), with the same `src/`. The three
apps share every class, component and locale string this spec relies on (no
app overrides a key named here), save the landing-page templates, which
are each app's own.

The `td` notes are the drive of 2026-12-30 on this version at these
commits, all three apps unless a note says otherwise, on scratch journals,
presses and preprint servers with throwaway accounts, each part at least
twice per app with the same answer. The scripts are kept as `k1.js` and
`k2.js` in
`lines/stable-3_5_0/shared/playwright/checks/U42-stable-3_5_0/K1/` and
`K2/`.

<a id="fn-a"></a>
**a** — Actors. The page: `workflowConfigEditorialOJS.js` and
`workflowConfigAuthorOJS.js` `PublicationConfig.citations` (component
`WorkflowPublicationForm`, `formName: 'reference'`, `canEdit:
permissions.canEditPublication`); `useWorkflowConfigOMP.js` and
`useWorkflowConfigOPS.js` deep-merge the OJS configs, and the OMP and OPS
files define no `citations` key. Menu entries:
`useWorkflowNavigationConfig{OJS,OMP,OPS}.js` push `citations`
(`submission.citations` "References") in both the author's and the
editorial list when `publicationSettings.supportsCitations`, which
`PKPDashboardHandler` sets to `!!$context->getData('citations')`.
`useWorkflowPermissions.js`: `canEditPublication` is the submission's
`canCurrentUserChangeMetadata` (`submission/maps/Schema::canChangeMetadata()`),
false for an Author while any version is published or scheduled. Read-only
rendering: `WorkflowPublicationForm.vue` sets `canSubmit` from `canEdit`,
`FormPage.vue` disables "Save" when `!canSubmit`, and `FieldTextarea.vue`
takes no disabled state. API: `PKPSubmissionController::editPublication()`
answers 403 unless `Repo::submission()->canEditPublication()` or the Site
Administrator. The wizard's form has no such gate of its own.

<a id="fn-b"></a>
**b** — Wizard. `PKPSubmissionHandler::getDetailsStep()`: after the
`Details` form (title, keywords, abstract), `PKPCitationsForm` as a section
with no heading when `citations` is `request` or `require`: one
`FieldTextarea` `citationsRaw`, label `submission.citations` "References",
description `submission.citations.description`, `isRequired` when the
setting is `METADATA_REQUIRE`; `removeButtonFromForm()` takes its "Save"
away. The steps' save PUTs `citationsRaw` to the publication (note e).
`SubmissionWizardPage.vue`: "Back" only when `!isOnFirstStep`;
`autosaveSucceeded()` replaces the page's `publication` with the answer,
which "Review" reads, and leaves the form's field as typed. Review:
`templates/submission/review-details.tpl`, in the submission language's
section only: `errors.citationsRaw` as warning notices, the header
`submission.citations`, `citationsRaw` split on line breaks or
`common.noneProvided` "None provided". Submit check:
`submission/Repository::validateSubmit()` walks
`Context::getRequiredMetadata()`; `citations` is checked as `citationsRaw`,
an empty text giving `validator.required`. The `errors` watcher of
`SubmissionWizardPage.vue` also writes the message onto the References
form; `FormPage.vue` then draws a foot with `form.errorOne` and
`form.errorGoTo`, which the wizard hides
(`.submissionWizard__stepForm .pkpFormPage__footer`, `display: none`, in
`SubmissionWizardPage.vue`). The `Details` form and the citations form
save apart, a PUT each. Who opens the wizard: *Submission wizard*, note f.
The wizard at
"Require…" was driven on this version 2026-12-23 for the
*Submission wizard* (its note v11): "This field is required." read on
"Review" for empty references, gone as the box was filled.

<a id="fn-c"></a>
**c** — Settings. `PKPMetadataSettingsForm`: `FieldMetadataSetting`
`citations` (label `submission.citations` "References", description
`manager.setup.metadata.citations.description`, box
`manager.setup.metadata.citations.enable` "Enable references metadata",
`submissionOptions` `…citations.noRequest` / `.request` / `.require`).
Default: `schemas/context.json` `citations` `"request"`, identical in the
three apps. The form has no other field about references. Reach:
`SettingsHandler::__construct()` gives a Site Administrator `settings` on
OJS and `access` alone on OMP and OPS, where only a manager-level role opens
the page.

<a id="fn-d"></a>
**d** — The References page. `WorkflowPublicationForm.vue` fetches
`submissions/{id}/publications/{id}/_components/reference`
(`PKPSubmissionController::getPublicationReferenceForm()`), which builds
`PKPCitationsForm` without `isRequired`, whatever the setting; value: the
publication's `citationsRaw`, the stored lines joined with line breaks
(`publication/DAO::fromRow()`). `FormComponent::getConfig()` adds the one
page button `common.save` "Save". The form is fetched again when the
publication's id changes. Page heading and controls:
*Workflow screen & stage access*, Rules 9 and 17.

<a id="fn-e"></a>
**e** — Save. PUT `submissions/{id}/publications/{id}` with `citationsRaw`
(`editPublication()`); `publication/DAO::update()` calls
`CitationDAO::importCitations()` when the text differs from the stored one:
it deletes the version's citations, splits the text with
`CitationListTokenizerFilter` (line breaks collapsed, each line trimmed),
skips empty lines and inserts one `Citation` per line, sequence = line
position, with no test for a repeat. `Citation::_cleanCitationString()`
trims, runs `stripslashes()` and shrinks white space to one space. It runs
again each time a stored citation is loaded as an object, so of a doubled
backslash one is stored and none shows on the landing page, while the box,
read from the database column, shows one. A save that changes nothing leaves
the second backslash; the next one that changes the list strips it
(live-probed 2026-12-30: `x\\y 2020` read `x\y 2020` in the box and "xy 2020"
on the landing page, and "xy 2020" in the box once a line was added). The
same drive, two lines no reference reads like: a line holding only "0" was
dropped at "Save", and one holding only a backslash was stored as an empty
reference, a blank line in the box. `Form.vue` `success()` writes the
answer's `citationsRaw` back into the box; `FormPage.vue` shows
`common.saving` "Saving" and `form.saved` "Saved". `lib/pkp/classes/citation/`
holds `Citation.php`, `CitationDAO.php` and `CitationListTokenizerFilter.php`
alone: a stored citation has a text and a sequence, and no job, API route
or schema of its own.

<a id="fn-n"></a>
**n** — Reviewer. `ReviewerViewMetadataLinkAction` opens
`ViewSubmissionMetadataHandler::display()`
(`viewSubmissionMetadata.tpl`): title, authors unless
`SUBMISSION_REVIEW_METHOD_DOUBLEANONYMOUS`, abstract, keywords, subjects,
disciplines, supporting agencies and the data availability statement; it
reads no `citations`. A preprint server has no reviewers.

<a id="fn-o"></a>
**o** — Versions. `publication/Repository::version()` clones the
publication, whose `citationsRaw` still reads the source version's rows, so
`DAO::insert()` stores them on the new version through
`importCitations()`; `version()` then runs `importCitations()` once more on
the new version's own text. Each row carries its version's
`publication_id`. A copy of the references in a new version was seen on
this version in *Publish, schedule & versions*' build.

<a id="fn-p"></a>
**p** — Reader. OJS `templates/frontend/objects/article_details.tpl`, OPS
`preprint_details.tpl` (`$parsedCitations`) and OMP `monograph_full.tpl`
(`$citations`) all open the block with `{if count(…) || (string)
$publication->getData('citationsRaw')}`, heading `submission.citations`
"References", each citation as `getCitationWithLinks()` printed through
`strip_unsafe_html` in a paragraph (OJS and OPS then call
`Templates::Article|Preprint::Details::Reference`). `getCitationWithLinks()`
returns the text untouched when it holds `<a href=`; otherwise each match of
`#(http|https|ftp)://[\d\w\.-]+\.[\w\.]{2,6}[^\s\]\[\<\>]*/?#`, less a
trailing "." or ",", becomes `<a href="{$url}">{$url}</a>`, with no
`target`: a `"` in the address ends the `href`, an apostrophe does not, and
the match runs on through ")", ";" and ":". `strip_unsafe_html` is the
bundled HTMLPurifier with the configuration's `allowed_html` (by default
`a`, `em`, `strong`, `cite`, `code`, lists, `b`, `i`, `u`, `img`, `sup`,
`sub`, `br`, `p`). `ArticleHandler`, `PreprintHandler` and
`CatalogBookHandler` assign the publication's `citations` without reading
the context's `citations` setting. The pattern matches lower-case schemes
and a site name of unaccented letters with a dot in it. All trailing "." and "," are trimmed and the last one is
put back, so an address ending in several of them loses the others on the
page (note td13). Offline, "020<0130:DNF>2.0.CO;2" came out whole. The
block was driven on this version
2026-12-27, all three apps, for *Article landing page & reading* (its note
q24): references in order, "<" and "&" as typed, a link opening in the same
tab, "www." and "doi:" as text, the block kept with the setting off, no
heading with no references.

<a id="fn-r"></a>
**r** — Side effects. `publication/Repository::edit()` writes
`submission.event.general.metadataUpdated` "Submission metadata updated" on
every call, changed or not; the wizard sends a call only for a form that
changed. `editPublication()` sends no mail and creates no notification.
Outward: `PKPPublicationNativeXmlFilter::createCitationsNode()`
and `NativeXmlPKPPublicationFilter::parseCitations()`; OJS `jatsTemplate`
`ArticleBack` (`<ref-list>`, a `<mixed-citation>` each) and
`ArticlePubMedXmlFilter` (`<ReferenceList>`); `GoogleScholarPlugin`
(`citation_reference`, the three apps). The Crossref filters (OJS, OPS) and
the DataCite filters (OJS) hold no mention of citations (grep 2026-12-30);
the OMP checkout carries no DOI-registration plugin.

<a id="fn-q26"></a>
**q26** — Live-probed 2026-10-21 (Rule 10a; A30), OJS, OMP and OPS on this
version (ojs `1e78ca0c2b`, omp `cce424e5e`, ops `5eca7fd603`, lib/pkp
`68512b5fda`; `classes/citation/` unchanged from there to `8b5600c3fc`),
two runs per app, each from a freshly reset copy of PKP's default test
dataset (PostgreSQL), as `dbarnes`, on the dataset's published item (OJS
article 17, OMP book 5, OPS preprint 2): unpublished (OPS: unposted) on
screen, three references added in the "References" box and saved, "Kilo, K.
(2011). A link with an apostrophe. https://example.org/kilo's-page", "Lima,
L. (2012). In brackets (https://doi.org/10.1234/f8)." and "Alpha, A.
(2020). A plain link. https://example.org/alpha"; published again on screen
and read signed out. The block read each text as typed; the Kilo link led
to `https://example.org/kilo's-page`, the Lima link to
`https://doi.org/10.1234/f8)`, the full stop outside it, and the Alpha link
to its address, none with a `target` (the same tab). No response of 500 or
more, no page error, no dialog. Kept check
`shared/playwright/checks/U42/H21/h21.js` (the repo root's).

<a id="fn-q27"></a>
**q27** — Live-probed 2026-10-23 (Rule 10a; the unsaved box), OJS, OMP and
OPS on this version (ojs `0b1ae35f04`, omp `a150eee76`, ops `18506a5b4d`,
lib/pkp `5b54f59ed7`), two runs per app, walked as in note q26: the block
read six texts as typed, in list order. "https://example.org/a"b" linked
`https://example.org/a` and "…/w"target="_self" `https://example.org/w`;
"…/z'target='_self" and "…/x?target=_self" linked the whole address; no link
had a `target` (the same tab). An entry left unsaved in the "References" box
for "Title & Abstract" asked nothing and was gone on return. No response of
400 or more (example.org answered by a stub), no page error, no notice, no
dialog. Kept check `shared/playwright/checks/U42/I23D/i23d.js` (the repo
root's).

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-30 (Rules 3, 6; Fields): headed "Publication: References" ("Preprint: References" on OPS); under the version and publishing controls the box "References", its help text word for word as quoted, and "Save": no table, no search box, no second button. No required mark at any of the setting's levels, "Require…" included. On a published version the red "Warning: This version has been published. Editing it may impact the published content." stood above the box, in the same words on OPS (*Publish, schedule & versions*, its OPS5), as it did on "Title & Abstract" and "Metadata". Code: note d.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-30 (Rule 4), as the Journal Manager: seven typed lines (doubled spaces, an empty line, spaces at both ends, a line of three spaces, a repeat, "C:\data set", a tab) were in the box as "Alpha study 2020", "Beta trial 2021", "Beta trial 2021", "C:data set" and "Gamma report" when "Saved" showed, and read the same after another page and after a reload. "Saving", then "Saved" stood beside the button at every save. A 5,000-character line, HTML tags, an emoji and 250 lines were all stored. Code and the odd lines: note e.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-30 (Rule 5; Fields): with references saved, one line changed, one moved, one deleted and "Save": the box read so after "Saved" and after a reload; emptied and saved, "Saved" showed and the box was empty after a reload, at "Require…" too. No window, no notice, and no control that brings the list back. Code: notes d, e.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-30 (Rule 6): "Alpha study 2020. https://doi.org/10.1234/abcd" stayed text in the box after a reload. The items on the "Metadata" settings: Keywords, Subjects, Disciplines, Supporting Agencies, Coverage, Rights, Source, Type, Competing Interests, References, Data Availability Statement, Categories, Publisher ID; none about looking references up, none for data citations. With "Enable data availability statement metadata" ticked neither the workflow's menu nor the wizard's "Details" gained a list of datasets. Code: notes c, e.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-12-30 (Actors rows 1, 2; Rules 2, 3, 7), on an unpublished and a published item, a line typed each time; "Save" on "References" and on "Metadata" always stood enabled or grayed out together. Saved, and there after a reload: Site Administrator with a manager role, Journal Manager, Editor and Production Editor (OJS, OMP), an assigned Section Editor, also one limited to recommendations; on OPS the Author of an unposted preprint. Box typed in, "Save" grayed out, the line gone after a reload: a Section Editor assigned without the permission, Guest Editor (OJS), Layout Editor, Proofreader, Designer, Indexer, Copyeditor, Marketing and Funding coordinators (OJS, OMP; each while the item stood at a stage of the role), Translator (OJS, OMP), Volume editor and Chapter Author (OMP), the Author on OJS and OMP, the Author of a posted preprint. An Editorial Board Member (all three) saw the same read-only page once the role had been given a stage, Production on OPS; as installed the role has none and reaches no workflow. The Author read "This version has been published and can not be edited." ("…posted…" on OPS), the others the red "Warning…". Controls: an unassigned Section Editor and another Author got the "Error" window, a Reviewer (OJS, OMP) and a Reader the access-denied page. With the setting off neither the Journal Manager nor the Author had the entry. "Permit submission metadata edit." turned round: the Author of an unpublished item could save on OJS and OMP and not on OPS, and the Section Editor could not. Code: note a.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-30 (Fields, last paragraph), with the caret in the box and out of it: after "Title & Abstract", a stage's entry, the other version under "All Versions", "Close", a typed address, a reload and the browser's Back, the typed line was gone, with no question, notice or save. "Publish" pressed with the line still in the box: the window ("All publication requirements have been met…") said nothing of it, and the box and the stored list lacked it afterwards. Left out of the wizard by the browser's Back, its Forward showed the unsaved text again, the browser's own copy of the page, though a fresh open showed the stored list. Seen before on this version: note q27.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-30 (Rule 8, first two points; Actors row 3), as the Author at the install defaults: "Details" listed Title, Keywords, Abstract, References, the box with its help text and no required mark; its foot had "Cancel", "Save for Later" and "Continue", no "Back". References typed and left by "Continue", by the step rail and by "Save for Later" were each saved at once (by the rail the new line was on "Review" about half a second later), "Submit" › "Submit" completed with them, and the Journal Manager's "References" page showed every line. A line typed and left by a typed address, a reload, the journal's name in the header or the side menu's "Active submissions" was gone on return, nothing asked or saved. Timer: a line typed 30 seconds after opening was saved 61 to 63 seconds after opening; "Quiet line typed slowly 2020", begun once that minute was over, was sent 1.1 to 1.7 seconds in and stored as "Quie" or "Qui" while the box kept the whole line (*Submission wizard*, its A18). Who else: a Journal Manager (from "Complete submission" on the draft's row), the Site Administrator and a Section Editor (Series Editor, Moderator) assigned to the draft opened the wizard, typed a line and had it saved; an unassigned Section Editor, another Author and a Reader got the access-denied page; an Editor and a Production Editor are *Submission wizard*'s reading. An Author whose role may not change the publication (OJS, OMP) typed and saved on a draft. With the setting off and at "Do not request…" there was no box on "Details" and no "References" on "Review". Code: note b.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-30 (Rule 8, "On "Review""): with the box empty "Review" read "None provided"; with untidy text it listed the tidied lines, a repeat kept and HTML tags as typed. Back on "Details" by the rail or "Back" the box still held the text as typed, spaces and empty lines included, and after a reload the tidied list. Code: note b.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-30 (Rule 8, last two points; A24), at "Require the author to provide references…": the box read "References * Required"; left empty, "Review" showed "References / None provided", "Submit" enabled for the half second "Checking your submission" showed, then "This field is required." above "References" and "Submit" grayed out. A box of spaces and blank lines was refused the same way. Back on "Details" the message stood under the box and nothing at the form's foot: the foot, with "Please correct one error." and "Jump to next error", was in the page but hidden, and absent from the accessibility tree. A typed reference took the message away at once, "Review" listed it, and "Submit" completed. Code: note b.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-12-30 (Rule 8, "On "Review""), on contexts taking submissions in English and French: a draft in English listed its references under "Details (English)" alone, one in French under "Details (French (Canada))" alone. Code: note b.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-12-30 (Rules 1, 9): "Create New Version" › "Yes" on an item with twelve references opened version 2 with all twelve in order, a repeated one included. Changes saved on version 2 left version 1 as it was, and the reverse; version 3 copied version 2. Under "All Versions" each version showed its own list, to the Journal Manager and the Author, the box going away for a moment first. With version 1 chosen the page had no "Create New Version". The landing page showed the published version's list, and an older version's page its own. Code: note o.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-12-30 (Actors row 4; Rules 2, 10), signed out, as the Author and as the Journal Manager: the heading "References" and the two references, a paragraph each, in list order; an item with none had no heading and no mention. A reference added on the published version was there at the next load; with "Enable references metadata" unticked the block stayed while the workflow's entry went, and ticked again the list was back; emptied and saved, the block went. Code and an earlier drive: note p.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-12-30 (Rule 10a; A30), signed out, links pressed too: every example of the rule led where it says, in the same tab, and "http://", a port, a query with a fragment, "%22", a square and an angle bracket behaved as it says. "https://example.org/why? yes" linked "https://example.org/why?". Plain text: "HTTPS://example.org/up", "https://exämple.org/x", "http://localhost/page" (no dot in the site name), "www.example.org/page" and "doi:10.1234/abc". "https://example.org/dots..." showed as "https://example.org/dots." and "https://example.org/mixed., 2021" as "https://example.org/mixed, 2021", while the stored text kept them. "(https://doi.org/10.1234/f8)." linked "https://doi.org/10.1234/f8)", the full stop outside. Code: note p; earlier: notes q26, q27.

<a id="fn-td14"></a>
**td14** — Live-probed 2026-12-30 (Rule 10b; A32): on the landing page `<em>`, `<sub>` and `<strong>` worked, `<span>` and `<div>` went with their content kept, `<script>var k2=1;</script>Script report 2018` showed "Script report 2018", "<Smith> 2020" showed "2020" and "Less a < b & c 2016" showed as typed. `See <a href="https://example.org/one">one</a> and https://example.org/two` kept its link and left the second address as text; `<a href="…" target="_blank">` worked too. The workflow page's box after "Save" and after a reload, and the wizard's "Review", showed the tags as typed. Code: note p.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-12-30 (Actors row 5; Rule 11), OJS and OMP: no "References" and no reference text on steps 1 to 3, on the completion page or in "View All Submission Details", before and after accepting, under "Anonymous Reviewer/Disclosed Author", "Anonymous Reviewer/Anonymous Author" and "Open", and for an Internal Reviewer (OMP). Control: the window showed the title, the abstract and, except with an anonymous author, the author with their role. Code: note n.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-12-30 (Rule 2; Settings), each level saved on screen: the item's text word for word, ticked at "Ask the author…" on a scratch context and on one made with "Create Journal" ("Create Press", "Create Server"). "Do not request…": the workflow page stayed, the wizard's box went. Unticked: page and box both gone, the published block kept. Ticked again: the stored list was back. "Require…": the wizard's side is note td9. Code: note c.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-12-30 (Actors row 6): the "Metadata" settings opened and saved for the Journal Manager, an Editor and a Production Editor (OJS, OMP) and a Site Administrator holding a manager role. A Site Administrator whose manager role had been ended, left with another role or with none, opened them on OJS too, saved "Do not request…" and read it back after a reload; on OMP and OPS they got the access-denied page, "The current role does not have access to this operation.". So did a Section Editor, an Author, a Reader, a Reviewer, a Copyeditor and a Guest Editor where the app has them, an Editorial Board Member, and a Subscription Manager (OJS). Code: note c.

<a id="fn-td18"></a>
**td18** — Live-probed 2026-12-30 (Side effects bullets 1, 2): on the "References" page a new reference, an unchanged list and an emptied one each added one "Submission metadata updated" line under the name of the person who saved, for the Journal Manager and a Section Editor, on a published item too. In the wizard the lines were as many as the publication saves: leaving "Details" with the abstract and the references both changed added two, leaving it unchanged none; "User" was the author. No line said what changed. No mail reached the Journal Manager, the Section Editor, the Author or the principal contact, the count of notifications did not move, and "Tasks" held only "A new article has been submitted to which an editor needs to be assigned." (OJS) and its like. Code: note r.

<a id="fn-td19"></a>
**td19** — Live-probed 2026-12-30 (Side effects bullets 3, 4): the Native XML export held one entry per reference, and the imported copy's "References" page the same list; "citation_reference" stood once per reference, text as typed. OJS: the "JATS XML" page and file and the PubMed export held one entry each, and no list for an item without references. "DOIs" › "Bulk Actions" › "Export DOIs" was offered but ended in "An XML validation error occurred and the XML could not be exported.", since a test install cannot fetch the agency's schema; the registration XML printed by the kept `doi-xml.php` (Crossref on OJS and OPS, DataCite on OJS) named the item and held neither reference nor any citation element. Code: note r.

<a id="fn-s"></a>
**s** — Scenario seeding, as this version's scenario API takes it. The
seeded journal (`publicknowledge`) keeps the install default (fn c):
references asked for. Accounts and passwords: `docs/process/users.md`;
scratch journals come from `POST scenarios/context`, whose `metadata` key
sets `citations`. A scratch submission's `citationsRaw` (a string, or a list
of lines) seeds its references through the wizard's save, a draft's too. The
keys `metadata.dataCitations`, `citationsMetadataLookup`, `dataCitations[]`
and `citationsLookup` belong to screens this version does not have; the
first two answer 400. The default Author role has "Permit submission metadata
edit." unticked on a journal and a press and ticked on a preprint server
(`registry/userGroups.xml`), so an Author's read-only page is a journal's
and a press's. Mail is read in the mail catcher (Mailpit), scoped by the
scenario's own addresses. Accounts: `manager.maya`, `author.alex` on the
seeded journal; throwaway ones on scratch journals. "Submit" needs the
draft's main file (a preprint server: a galley). An article seeded
`published: true` goes into the journal's current issue.

<a id="fn-f-a24"></a>
**f-a24 — A24 evidence.** Live-probed 2026-12-30, all three apps, three runs
each: in the accessibility tree the refused References box was invalid, with
the help text alone as its description; "This field is required." followed it
as text. On "Make a Submission" sent empty, the checklist box had the same
fault, and the form's foot listed "Go to Title: This field is required." and
the other failed fields. Other fields: code. ui-library
`components/Form/fields/FieldBase.vue` `describedByIds()` adds the
message's id to the box's `aria-describedby` only when `this.error` is set,
a prop no caller passes, while `FieldTextarea.vue` draws the message from
`errors` (code read 2026-12-30). Each message is an `aria-live="polite"`
region, so a screen reader may read it once when it appears; it is not
offered again with the box.
Issue report: [pkp-e2e#1025](https://github.com/pkp/e2e/issues/1025) ([docs/issues/U42-A24-refused-box-message-not-announced.md](../../../../docs/issues/U42-A24-refused-box-message-not-announced.md)).

<a id="fn-f-a30"></a>
**f-a30 — A30 evidence.** `Citation::getCitationWithLinks()`'s pattern
(note p) ends in `[^\s\]\[\<\>]*/?`, which takes a ")", and only a trailing
"." or "," is trimmed, so "(https://doi.org/10.1234/f8)." links
`https://doi.org/10.1234/f8)`. Live-probed on this version 2026-10-21, all
three apps: note q26; 2026-12-27, all three apps, in *Article landing
page & reading*'s build (its note f-a10); and 2026-12-30, all three apps:
note td13.
Issue report: [pkp-e2e#243](https://github.com/pkp/e2e/issues/243) ([docs/issues/U13-A10-reference-link-takes-closing-parenthesis.md](../../../../docs/issues/U13-A10-reference-link-takes-closing-parenthesis.md)).

<a id="fn-f-a32"></a>
**f-a32 — A32 evidence.** Live-probed 2026-12-30, all three apps, two runs
each: `<a target="_blank" href="https://example.org/three">three</a>` and
`<a class="ref" href="https://example.org/six">six</a>` showed
`https://example.org/three">three` and `https://example.org/six">six`, the
address and its quote mark as a link with an empty `href`; pressed, the first
opened the item's own page in a new tab, the second in the same tab. A second
address in the first reference became a link. The box kept both as typed.
`Citation::getCitationWithLinks()` looks for the exact text `<a href=`; when
it is missing, the address inside the tag is wrapped in a link of its own,
which `strip_unsafe_html` then takes apart.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| "References" page (box and "Save") | workflow › Publication › "References" | AFFW-398 |
| Wizard References box and Review item | wizard "Details" and "Review" steps | (the wizard's own; *Submission wizard*) |
| Landing-page "References" block | article, preprint and book pages (*Article landing page & reading*, *Monograph landing page*) | AFFR-057 |
| Setting "References" | Settings › Workflow › Submission › "Metadata" (*Publication metadata* owns the screen) | — |
| Reading the page's form | `submissions/{id}/publications/{id}/_components/reference` | — |
| Saving the list | PUT `submissions/{id}/publications/{id}` with `citationsRaw` | — |
| `lib/pkp/tools/parseCitations.php` ("Parse and save submission(s) citations.") | command line, no screen: stores each version's list again from its own text | waived: not a screen (*System administration & jobs*) |
| Unreached piece: the legacy author dashboard's references form | none | recorded in `docs/tracking/UNASSIGNED.md` item 25 |

## Reference — code anchors

- `lib/ui-library/src/pages/workflow/components/publication/WorkflowPublicationForm.vue` · `composables/useWorkflowConfig/workflowConfig{Editorial,Author}OJS.js` · `useWorkflowConfig{OMP,OPS}.js` · `useWorkflowNavigationConfig/useWorkflowNavigationConfig{OJS,OMP,OPS}.js` · `composables/useWorkflowPermissions.js`
- `lib/ui-library/src/components/Form/` — `Form.vue`, `FormPage.vue`, `FormErrors.vue`, `fields/FieldTextarea.vue`, `fields/FieldBase.vue`
- `lib/ui-library/src/components/Container/SubmissionWizardPage.vue` · `lib/pkp/templates/submission/wizard.tpl` · `review-details.tpl` · `lib/pkp/pages/submission/PKPSubmissionHandler.php::getDetailsStep()`
- `lib/pkp/classes/components/forms/publication/PKPCitationsForm.php` · `forms/context/PKPMetadataSettingsForm.php` · `lib/pkp/pages/dashboard/PKPDashboardHandler.php` (`publicationSettings`)
- `lib/pkp/api/v1/submissions/PKPSubmissionController.php` (`getPublicationReferenceForm()`, `editPublication()`)
- `lib/pkp/classes/citation/` — `Citation.php`, `CitationDAO.php`, `CitationListTokenizerFilter.php`
- `lib/pkp/classes/publication/DAO.php` (`citationsRaw`, `insert()`, `update()`) · `publication/Repository.php` (`edit()`, `version()`) · `publication/maps/Schema.php` · `lib/pkp/classes/submission/Repository.php` (`validateSubmit()`, `canEditPublication()`) · `lib/pkp/classes/context/Context.php::getRequiredMetadata()`
- `lib/pkp/schemas/publication.json` (`citations`, `citationsRaw`) · `context.json` (`citations`)
- `lib/pkp/controllers/modals/submission/ViewSubmissionMetadataHandler.php` · `lib/pkp/templates/controllers/modals/submission/viewSubmissionMetadata.tpl`
- `ojs/templates/frontend/objects/article_details.tpl` · `ops/templates/frontend/objects/preprint_details.tpl` · `omp/templates/frontend/objects/monograph_full.tpl` · `ojs/pages/article/ArticleHandler.php` · `ops/pages/preprint/PreprintHandler.php` · `omp/pages/catalog/CatalogBookHandler.php`
- `lib/pkp/plugins/importexport/native/filter/PKPPublicationNativeXmlFilter.php` · `NativeXmlPKPPublicationFilter.php` · `ojs/plugins/generic/jatsTemplate/classes/ArticleBack.php` · `ojs/plugins/importexport/pubmed/filter/ArticlePubMedXmlFilter.php` · `plugins/generic/googleScholar/GoogleScholarPlugin.php`
- `lib/pkp/pages/authorDashboard/PKPAuthorDashboardHandler.php::setupTemplate()` (the unreached references form) · `lib/pkp/tools/parseCitations.php`
