---
name: citations-and-references
status: verified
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
   On a press the book's "Chapters" list follows it
   ([Chapters & work type](U72-chapters-work-type.md)).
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
submissions, save that on a preprint server scenario 1 runs on a scratch
server with throwaway accounts; scenarios 4–9 run on scratch journals with
throwaway accounts. The accounts, passwords and tooling recipe are in the footnote.
<sup>s</sup>

1. **Maintain the reference list**

   Given: Journal Manager, on the seeded journal, with an Author's
   submitted scratch submission that has no references.

   - **"References"**: open the submission's workflow, then its
     Publication area, then "References": the page is headed
     "Publication: References" ("Preprint: References" on a preprint
     server) and holds the "References" box, empty and with no required
     mark, with the help text "Enter each reference on a new line so that
     they can be extracted and recorded separately.", and the **Save**
     button (Rule 3; [Fields & validation](#fields)).
   - **Several lines at once**: type six lines into the box: "Alpha study
     2020" with two spaces between each pair of words, an empty line,
     "Beta trial 2021" with two spaces before and after it, "Gamma report
     2022", "Beta trial 2021" and `Delta notes C:\data`; press **Save**:
     "Saving" and then "Saved" show beside the button, and the box reads
     "Alpha study 2020", "Beta trial 2021", "Gamma report 2022", "Beta
     trial 2021" and "Delta notes C:data", one per line in that order,
     with single spaces, no empty line and no backslash (Rule 4).
   - **Change, move, remove and add**: in the box, change "Alpha study
     2020" to "Alpha study 2020, revised", move "Gamma report 2022" up to
     the first line, delete the second "Beta trial 2021" and the "Delta
     notes C:data" line, and type "Epsilon note 2024" on a new last line;
     press **Save**: once "Saved" shows, open "Title & Abstract" in the
     side menu and then "References" again: the box reads "Gamma report
     2022", "Alpha study 2020, revised", "Beta trial 2021" and "Epsilon
     note 2024", in that order (Rule 5).
   - **A "Save" with nothing changed**: press **Save** once more: "Saved"
     shows and the box still reads the same four lines (Rule 4).
   - **Text typed and not saved**: type "Zeta draft 2025" on a new last
     line and, without pressing **Save**, open "Title & Abstract" in the
     side menu: nothing is asked; open "References" again: the box holds
     the four lines and no "Zeta draft 2025". Type it again, close the
     workflow screen and open the submission's "References" page again:
     the same four lines ([Fields & validation](#fields), last
     paragraph).
   - **The Author's read-only page** {OJS OMP}: the submission's Author:
     open the same page of their own submission: the box holds the four
     lines and **Save** is grayed out; type "Zeta draft 2025" on a new
     line: the box takes it, but **Save** stays grayed out (Rule 7).
   - **Emptying the box**: Journal Manager: open the page again, delete
     all the text in the box and press **Save**: no confirmation is
     asked, and "Saved" shows; open "Title & Abstract" and then
     "References" again: the box is empty (Rule 5).
   - **The Activity Log**: press "Activity Log" in the workflow's header:
     "History" holds four "Submission metadata updated" lines under the
     Journal Manager's name, one for each press of **Save**, the one that
     changed nothing included, and none of them says what changed (Side
     effects bullet 1;
     [→ the "User" column](U38-submission-activity-log-and-notes.md#user-column)).
     No email about the references reached the mail catcher (Side effects
     bullet 2).
   - **Control**: before the first **Save** the box was empty, and
     "Zeta draft 2025", typed but never saved, was in it at no later
     opening of the page (Rule 3; [Fields & validation](#fields)).
     <sup>s</sup>

2. **Type references while submitting**

   Given: Author, on the seeded journal, which asks for references
   during submission, with two unfinished submissions of the Author's own,
   each carrying its file; a Section Editor is assigned to the second.

   - **The "Details" step**: open the first unfinished submission: its
     "Details" step shows, after the title, keywords and abstract, the
     "References" box, with the help text "Enter each reference on a new
     line so that they can be extracted and recorded separately." and no
     required mark; "Details" is the wizard's first step and has no "Back"
     (Rule 8; [Fields & validation](#fields)).
   - **An empty box on "Review"**: leave the box empty and press
     "Continue" on each step until "Review": its "Details" section shows
     "None provided" under "References" (Rule 8).
   - **A repeated line**: open "Details" again from the step rail, type
     "Beta trial 2021", "Alpha study 2020" and "Beta trial 2021" on three
     lines and press "Continue", which saves the step at once (Rule 8).
   - **On "Review"**: press "Continue" on each following step until
     "Review": its "Details" section lists under "References" "Beta trial
     2021", "Alpha study 2020" and "Beta trial 2021", one per line, the
     repeated line kept (Rules 4, 8).
   - **"Save for Later"**: open "Details" from the step rail, add a
     fourth line, "Delta paper 2023", and press the footer's "Save for
     Later": the "Saved for Later" screen shows. Open the unfinished
     submission again: the wizard opens on "Review", the furthest step it
     had reached ([→ Submission wizard](U21-submission-wizard.md), its
     Rule 6a), whose "Details" section lists the four lines under
     "References", "Delta paper 2023" last (Rule 8).
   - **The step rail to "Review"**: open "Details" from the step rail,
     replace "Delta paper 2023" with "Epsilon note 2024", typed with three
     spaces between each pair of words, and press "Review" in the step
     rail: its "Details" section lists "Epsilon note 2024" last under
     "References", with single spaces. Open "Details" from the step rail:
     the box still shows the line with its three spaces, as typed. Press
     "Review" in the step rail again and complete the submission with
     "Submit" › "Submit" (Rule 8).
   - **The Journal Manager's list**: Journal Manager: open the new
     submission's workflow, then its Publication area, then
     "References": the box reads "Beta trial 2021", "Alpha study 2020",
     "Beta trial 2021" and "Epsilon note 2024", one per line in that
     order (Rules 1, 8).
   - **The Journal Manager in the wizard**: Journal Manager: press
     "Complete submission" in the second unfinished submission's row on
     the dashboard: the wizard opens; on "Details", within a minute of its
     opening, before the wizard saves by itself, replace the abstract with
     "A study of tides.", type "Gamma report 2022" in the References box
     and press "Continue". Open "Details" from the step rail and,
     changing nothing, press "Continue" (Actors row 3; Rule 8).
   - **The Section Editor in the wizard**: the assigned Section Editor:
     open the same unfinished submission's wizard: the References box on
     "Details" holds "Gamma report 2022"; within a minute again, add "Delta
     paper 2023" on a second line and press "Continue" (Actors row 3; Rule 8).
   - **The second submission's Activity Log**: Author: open the second
     unfinished submission, go on to "Review", whose "Details" section
     lists "Gamma report 2022" and "Delta paper 2023" under "References",
     and complete it with "Submit" › "Submit". Journal Manager: open its
     workflow and press "Activity Log": "History" holds two "Submission
     metadata updated" lines under the Journal Manager's name, for the
     abstract and the references changed together, with none added for
     leaving "Details" unchanged, and one under the Section Editor's name
     (Side effects bullet 1;
     [→ the "User" column](U38-submission-activity-log-and-notes.md#user-column)).
   - **Control**: the Journal Manager's "References" page of the first
     submission holds the four lines above and no other: the empty box on the
     way to the first "Review" added no reference, and "Delta paper 2023"
     went when it was replaced (Rules 4, 5). <sup>s</sup>

3. **Read a published item's references**

   Given: Reader, on the seeded journal, with four published scratch
   submissions: the first has the references "Zulu report 2019" and
   "Alpha study 2020 https://example.org/alpha", in that order; the second
   has none; the third and the fourth have the references that the bullets
   below quote as they were typed; and the Journal Manager.

   - **The "References" block**: open the first item's landing page (an
     article's page; on a press the catalog's book page, on a preprint
     server the preprint's page): a "References" block lists "Zulu report
     2019" and then "Alpha study 2020 https://example.org/alpha", one
     paragraph each, in list order (Rule 10).
   - **The linked address**: "https://example.org/alpha" is a link, and
     it opens in the same tab (Rule 10a).
   - **An address followed by a full stop**: open the third item's
     landing page: "Kappa survey 2018 https://example.org/kappa." shows
     as written, and its link covers "https://example.org/kappa" without
     the full stop and opens "https://example.org/kappa" (Rule 10a).
   - **An address followed by a question mark**: on the same page, "Mu
     letter 2012 https://example.org/why? yes" shows as written, and its
     link opens "https://example.org/why?", the question mark included
     (Rule 10a).
   - **An address with a double quote, and one with an apostrophe**: on
     the same page, `Quote study 2013 https://example.org/a"b` shows
     whole, and its link opens "https://example.org/a"; "Lambda note 2011
     https://example.org/kilo's-page" shows as written, and its link opens
     "https://example.org/kilo's-page" whole (Rule 10a).
   - **Addresses that stay plain text**: on the same page, "Nu report 2014
     HTTPS://example.org/up" and "Xi report 2015 https://exämple.org/x"
     show as written, with no link (Rule 10a).
   - **HTML in a reference**: open the fourth item's landing page:
     `Omicron review 2016, <em>Nature</em>` shows "Nature" in italics and
     no tag; `Rho <span>study</span> of H<sub>2</sub>O 2017` shows "Rho
     study of H2O 2017", its 2 lowered; and
     `<script>var k2=1;</script>Script report 2018` shows "Script report
     2018" alone (Rule 10b).
   - **A reference's own link**: on the same page,
     `See <a href="https://example.org/one">one</a> and https://example.org/two`
     shows "See one and https://example.org/two": "one" is a link that
     opens "https://example.org/one", and "https://example.org/two" is
     plain text (Rule 10b).
   - **The tags in the workflow**: Journal Manager: open the fourth item's
     workflow, then its Publication area, then "References": the box shows
     the four references with their tags as typed (Rule 10b).
   - **A reference added after publication**: Journal Manager: open the
     first item's "References" page: above the box a line reads "Warning:
     This version has been published. Editing it may impact the published
     content."; type "Beta trial 2021" on a new last line and press
     **Save**: "Saved" shows. Reader: load the first item's landing page
     again: its "References" block lists "Beta trial 2021" third (Rules 3,
     10).
   - **Control**: the second item's page has no "References" block at
     all: no "References" heading and no reference text (Rule 10).
     <sup>s</sup>

4. **The journal's References setting**

   Given: Journal Manager and an Author, on a scratch journal at the
   install defaults, with a published scratch submission whose one
   reference is "Alpha study 2020" and the Author's own unfinished
   submission carrying its file; {OJS OMP} an Editor and a Production
   Editor of the journal.

   - **"Do not request…"**: open Settings › Workflow › Submission ›
     "Metadata"; under "References" the box "Enable references metadata"
     is ticked with "Ask the author to provide references during
     submission." chosen; choose "Do not request references from the
     author during submission." and save. Author: open the unfinished
     submission: its "Details" step has no References box. Journal
     Manager: the published submission's Publication area still lists
     "References" (Rule 2; Settings bullet 1).
   - **Switched off**: on the same screen untick "Enable references
     metadata" and save. The published submission's Publication area
     lists no "References" entry. Author: the unfinished submission's
     "Details" step still has no References box. Open the published
     item's landing page (an article's page; on a press the catalog's
     book page, on a preprint server the preprint's page): its
     "References" block still lists "Alpha study 2020" (Rules 2, 10;
     Settings bullet 1).
   - **"Require…"**: tick "Enable references metadata" again, choose
     "Require the author to provide references before accepting their
     submission." and save. The published submission's Publication area
     lists "References" again, and its box holds "Alpha study 2020" (Rule
     2). Author: open the unfinished submission again: on its "Details"
     step the References box is marked required. Leave it empty and press
     "Continue" on each step until "Review": once "Checking your
     submission" has gone, its "Details" section shows "None provided"
     under "References", "This field is required." stands above
     "References", and "Submit" is grayed out (Rule 8; Settings bullet 1).
   - **The refused box**: open "Details" from the step rail: "This field
     is required." shows under the References box [A24](#a24) (Rule 8).
   - **The box filled**: type "Gamma report 2022" in the References box,
     press "Continue" on each step until "Review", then "Submit" ›
     "Submit": the submission completes. Journal Manager: the new
     submission's "References" page holds "Gamma report 2022" (Rule 8).
   - **The workflow's page at "Require…"**: on that page the box has no
     required mark; delete its text and press **Save**: "Saved" shows and
     the box is empty (Rule 5; [Fields & validation](#fields); Settings
     bullet 1).
   - **An Editor and a Production Editor save the setting** {OJS OMP}:
     Editor: open Settings › Workflow › Submission › "Metadata", choose
     "Do not request references from the author during submission." under
     "References" and save; reload the page: it is still chosen.
     Production Editor: open the same screen, choose "Ask the author to
     provide references during submission." and save; reload the page: it
     is still chosen (Actors row 6).
   - **Control**: before the first change, the Author's "Details" step
     showed the References box with no required mark, and the published
     submission's Publication area listed "References" (Rules 2, 8).
     <sup>s</sup>

5. **No metadata lookup: a reference is its text alone**

   Given: Journal Manager, on a scratch journal at the install defaults,
   with a submitted scratch submission whose one reference, typed in the
   wizard's References box, is "Alpha study 2020.
   https://doi.org/10.1234/abcd".

   - **The "Metadata" settings**: open Settings › Workflow › Submission ›
     "Metadata": under "References" stand the box "Enable references
     metadata" and its three choices, and nothing about looking
     references up (Rule 6; Settings bullet 1).
   - **The "References" page**: open the submission's workflow, then its
     Publication area, then "References": under the version and publishing
     controls stand the "References" box with its help text, holding
     "Alpha study 2020. https://doi.org/10.1234/abcd" whole, and **Save**,
     and nothing else: no title, authors or identifier set apart from the text, and no
     control that looks the reference up (Rules 3, 6).
   - **Another reference with a DOI**: type "Beta trial 2021
     doi:10.1234/efgh" on a second line and press **Save**: "Saved" shows;
     reload the page: the box holds the two lines as typed, each with its
     DOI in the text, and nothing has been added to either (Rules 4, 6).
   - **Control**: on the "Metadata" settings "Enable references metadata"
     was ticked, with "Ask the author to provide references during
     submission." chosen, and the workflow listed "References": references
     were switched on, and the lookup was still offered nowhere (Rules 2,
     6). <sup>s</sup>

6. **No list of datasets in the workflow: a dataset is a reference**

   Given: Journal Manager and a Reader, on a scratch journal at the
   install defaults, with a published scratch submission that has no
   references.

   - **The "Metadata" settings**: open Settings › Workflow › Submission ›
     "Metadata": it holds the item "References" and none for data
     citations (Rule 6; Settings bullet 1).
   - **The Publication area**: open the submission's workflow, then its
     Publication area: it lists "References" and no page for datasets
     (Rule 6;
     [→ the Publication tabs](U24-workflow-screen-and-stage-access.md#publication-tabs)).
   - **A dataset among the references**: open "References", type "Alpha
     study 2020" and "Ocean temperature records 2024
     https://doi.org/10.1234/data" on two lines and press **Save**:
     "Saved" shows, and the box holds the two lines, the dataset's like
     the other (Rules 4, 6).
   - **The Reader's page**: Reader: open the item's landing page: its
     "References" block lists "Alpha study 2020" and "Ocean temperature
     records 2024 https://doi.org/10.1234/data", and the dataset's address
     is a link (Rules 6, 10).
   - **Control**: before that **Save**, the landing page had no
     "References" block (Rule 10). <sup>s</sup>

7. **No list of datasets while submitting**

   Given: Author, on a scratch journal that takes submissions in English
   and French, with the Author's own unfinished submission in English
   carrying its file; and the Journal Manager.

   - **The "Details" step**: open the unfinished submission: its "Details"
     step holds the title, the keywords, the abstract and the References
     box (on a press, the "Chapters" list after it), and no list for
     datasets (Rules 6, 8).
   - **A dataset typed as a reference**: type "Alpha study 2020" and
     "Ocean temperature records 2024 https://doi.org/10.1234/data" on two
     lines in the References box and press "Continue" on each step until
     "Review" (Rules 6, 8).
   - **On "Review", one "Details" section per language**: the English
     "Details" section lists the two lines under "References" and no
     dataset apart from them; the French one has no "References" (Rules 6,
     8). Complete the submission with "Submit" › "Submit".
   - **The Journal Manager's list**: Journal Manager: open the new
     submission's workflow, then its Publication area, then "References":
     the box holds "Alpha study 2020" and "Ocean temperature records 2024
     https://doi.org/10.1234/data" (Rules 1, 8).
   - **Control**: the References box, which the journal asks for, did
     stand on the same "Details" step, with the help text "Enter each
     reference on a new line so that they can be extracted and recorded
     separately." (Rule 8; [Fields & validation](#fields)). <sup>s</sup>

8. **A new version copies the references**

   Given: Journal Manager and a Reader, on a scratch journal, with a
   published scratch submission whose references are "Alpha study 2020"
   and "Beta trial 2021".

   - **The new version**: create a new version of the submission (see
     *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*):
     the new version's "References" page holds "Alpha study 2020" and
     "Beta trial 2021", in that order (Rule 9).
   - **Another version chosen with text not saved**: type "Zeta draft
     2025" on a new last line and, without pressing **Save**, choose
     version 1 under "All Versions": nothing is asked, and the box holds
     version 1's "Alpha study 2020" and "Beta trial 2021"; choose version
     2: the box holds the same two lines and no "Zeta draft 2025" (Rule 1;
     [Fields & validation](#fields), last paragraph).
   - **Changes on the new version**: on version 2, replace "Beta trial
     2021" with "Gamma report 2022" and press **Save**: once "Saved"
     shows, the box holds "Alpha study 2020" and "Gamma report 2022"
     (Rules 5, 9).
   - **What readers see meanwhile**: Reader: open the item's landing page:
     its "References" block still lists "Alpha study 2020" and "Beta trial
     2021" (Rules 1, 10).
   - **Version 2 published with text not saved**: Journal Manager: type
     "Zeta draft 2025" on a new last line of version 2's box and, without
     pressing **Save**, publish the version ("Post" on a preprint server;
     see *[Publish, schedule & versions](U49-publish-schedule-and-versions.md)*,
     scenario 5): the publish window does not mention the line. Reader:
     load the landing page again: its "References" block lists "Alpha
     study 2020" and "Gamma report 2022", and no "Zeta draft 2025" (Rule
     10; [Fields & validation](#fields), last paragraph).
   - **Control**: Journal Manager: choose version 1 under "All Versions":
     its "References" page still holds "Alpha study 2020" and "Beta trial
     2021". Reader: open version 1 from the landing page's "Versions"
     list: its "References" block lists the same two (Rules 1, 9).
     <sup>s</sup>

9. **What a Reviewer sees** {OJS OMP}

   Given: Reviewer, on a scratch journal with an accepted review request
   of the type "Anonymous Reviewer/Disclosed Author" on a submission whose
   one reference is "Alpha study 2020"; a second scratch journal set up
   the same way with the review type "Anonymous Reviewer/Anonymous
   Author"; and each journal's Journal Manager.

   - **The disclosed-author review**: open the review from the Reviewer's
     dashboard and, on its first step
     ([→ step 1](U28-reviewers-review.md#step-1)), press "View All
     Submission Details": the window shows the submission's title and
     abstract, with no "References" and no "Alpha study 2020" anywhere in
     it; close the window: the review's first step shows no "References"
     and no "Alpha study 2020" either (Rule 11; Actors row 5).
   - **The anonymous review**: the same walk on the second journal: the
     window shows the title and the abstract, and no reference there
     either (Rule 11).
   - **Control**: Journal Manager: on each journal, the submission's
     "References" page holds "Alpha study 2020" (Rules 1, 3).
     <sup>s</sup>

   A preprint server has no review stage.

## Coverage

Left out of the scenarios above, by reason:

- **Nothing new to test**:
  - the "References" page saved by an Editor and a Production Editor {OJS
    OMP}, a Site Administrator, and a Section Editor whose assignment may
    edit the publication (Actors row 2): the page scenario 1's Journal
    Manager saves
  - the "References" page of any other viewer who may not edit the
    publication (Actors rows 1 and 2; Rule 7): the read-only page scenario
    1's Author opens; on a published version it carries the "Warning: This
    version has been published…" line of scenario 3 too (Rule 3)
  - a Site Administrator, an Editor and a Production Editor typing in the
    wizard's References box (Actors row 3): the Journal Manager's visit in
    scenario 2
  - tabs at a line's ends, inside it or alone on it (Rule 4): dropped or
    shrunk as the spaces and the empty line of scenario 1 are
  - text typed and not saved, gone after leaving the workflow screen in
    any other way ([Fields & validation](#fields), last paragraph): as
    after the other page and the closed screen of scenario 1
  - a semicolon or colon right after an address, taken into its link, and
    a square or angle bracket that ends one (Rule 10a): where scenario 3
    reads the link's end after a question mark and a full stop
  - an address written with "%22" (Rule 10a): a link like any other
  - an "Open" review's window (Rule 11): the window of scenario 9
- **Register carries it**:
  - A24 (a refused box's message not tied to the box for a screen
    reader; Rule 8; scenario 4 passes it)
  - A30 (a closing bracket taken into an address's link on the published
    page; Rule 10a)
  - A32 (a reference's HTML link broken on the published page when
    anything stands between `<a` and `href`; Rule 10b)
- **Owned by another feature**:
  - the wizard's autosave while the author stays on the step (Rule 8;
    *Submission wizard*, scenario 3)
  - a line typed in the wizard after a quiet minute, stored cut off (Rule 8,
    "Staying on the step, or leaving it"; *Submission wizard*, its A18)
  - text typed in the wizard and lost on leaving the page before a save
    (Rule 8, "Staying on the step, or leaving it"; *Submission wizard*,
    its A15)
  - a Site Administrator without a manager-level role opening the
    "Metadata" settings {OJS} or getting the access-denied page {OMP OPS}
    (Actors row 6; *Journal identity & about pages*)
  - a Section Editor or an Author typing the settings page's address
    and getting the access-denied page (Actors row 6; *Journal identity &
    about pages*, scenario 2)
  - the Author of an unposted preprint, who may save the page (Actors
    row 2; *Publication metadata*'s edit gate, scenario 3)
  - "Permit submission metadata edit." and the assignment's metadata
    permission (Settings, last paragraph; *Publication metadata*,
    scenario 3)
  - the line the Author reads above the box of a published version (Rule
    3; *Publish, schedule & versions*, scenario 7)
  - "www.example.org/page" and "doi:10.1234/abc" as plain text, and an
    "ftp://" address as a link (Rule 10a; *Article landing page & reading*,
    scenario 1)
  - the page's "citation_reference" tags (Side effects bullet 3;
    *Search-engine metadata & analytics*, scenario 6)
  - the references in the Native XML and PubMed exports and in the JATS
    XML, and none in the DOI registrations (Side effects bullets 3, 4;
    *Import & export*, *JATS & Body Text*, *DOIs*)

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
**td7** — Live-probed 2026-12-30 (Rule 8, first two points; Actors row 3), as the Author at the install defaults: "Details" listed Title, Keywords, Abstract, References, the box with its help text and no required mark; its foot had "Cancel", "Save for Later" and "Continue", no "Back". Test run 2026-12-30: on OMP the section "Chapters" stood under the References box, with "Add Chapter" and a list with the columns "Name", "Email" and "Role" reading "No Items", the step's only list. References typed and left by "Continue", by the step rail and by "Save for Later" were each saved at once (by the rail the new line was on "Review" about half a second later), "Submit" › "Submit" completed with them, and the Journal Manager's "References" page showed every line. A line typed and left by a typed address, a reload, the journal's name in the header or the side menu's "Active submissions" was gone on return, nothing asked or saved. Timer: a line typed 30 seconds after opening was saved 61 to 63 seconds after opening; "Quiet line typed slowly 2020", begun once that minute was over, was sent 1.1 to 1.7 seconds in and stored as "Quie" or "Qui" while the box kept the whole line (*Submission wizard*, its A18). Who else: a Journal Manager (from "Complete submission" on the draft's row), the Site Administrator and a Section Editor (Series Editor, Moderator) assigned to the draft opened the wizard, typed a line and had it saved; an unassigned Section Editor, another Author and a Reader got the access-denied page; an Editor and a Production Editor are *Submission wizard*'s reading. An Author whose role may not change the publication (OJS, OMP) typed and saved on a draft. With the setting off and at "Do not request…" there was no box on "Details" and no "References" on "Review". Code: note b.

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
scratch journals come from `POST scenarios/context`. Scenarios 1 to 3:
`manager.maya`, `author.alex` and, in scenario 2, `sectioneditor.ana` on the
seeded journal. On a preprint server scenario 1 takes a scratch server,
seeded with `sections[]`, and throwaway accounts instead: the seeded server's section stores no abstract
word limit, so its "Title & Abstract" page, which the scenario opens, answers
with an "Error" window (a fault of *Publication metadata*'s page). Scenarios
4 to 9: throwaway accounts on scratch journals,
in scenario 4 also one with the role `editor` and one with `productionEditor`
(a journal and a press alone have the two). A scratch submission's
`citationsRaw` (a string, or a list of lines) seeds its references through the
wizard's save, a draft's too; `submitted: false` makes a draft, and
`participants[]` puts the Section Editor of scenario 2 on it. Scenario 4
changes the setting on screen (the context key `metadata` sets `citations`
where a test needs a level from the start). Scenario 7's journal takes
`supportedLocales`, `supportedSubmissionLocales` and `supportedFormLocales` of
`en` and `fr_CA`, as note td10's did. Scenario 9 seeds an accepted reviewer
on each journal, whose request takes the review type of the context key
`review.defaultReviewMode` (`anonymous`, and `doubleAnonymous` for the
second journal). The keys `metadata.dataCitations`, `citationsMetadataLookup`, `dataCitations[]`
and `citationsLookup` belong to screens this version does not have; the
first two answer 400. The default Author role has "Permit submission metadata
edit." unticked on a journal and a press and ticked on a preprint server
(`registry/userGroups.xml`), so an Author's read-only page is a journal's
and a press's. Mail is read in the mail catcher (Mailpit), scoped by the
scenario's own addresses. "Submit" needs the
draft's main file (a preprint server: a galley). An article seeded
`published: true` goes into the journal's current issue. A seed saves the draft as
its submitter, so the "Submission metadata updated" lines it leaves stand
under the Author's name. A test answers the addresses at example.org with a
stub.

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
