---
name: submission-intake-configuration
status: verified
---

# Submission intake configuration

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A Journal Manager decides how new work comes in before any author starts
a submission. Everything for that sits on one screen, Settings › Workflow
› "Submission", in side tabs: "Disable Submissions" (whether the journal
accepts new submissions at all), "Author Guidance" (the texts an author
reads before and during the submission wizard, and the copyright notice
they must accept), "Metadata" (which descriptive fields the journal uses
and which of them the wizard asks for) and "Components" (the kinds of file
an author labels each upload with, and which kind every submission must
include). The reader-facing side of the same setup is the About ›
"Submissions" page, where visitors read the author guidelines, the
checklist, the copyright notice and the privacy statement, and are told
whether and how they can submit. "Submission intake
configuration" is the specs' name for all of this; no screen uses it
(see the [glossary](GLOSSARY.md)). Most settings here take effect on
screens other features describe (the submission wizard, the file lists,
the publication pages); this spec says where each one lands and owns the
settings tabs and the "Submissions" page themselves. <sup>a</sup>
<sup>v1</sup>

A preprint server has the same tabs, with two differences: its "Author
Guidance" tab names one box "For Readers" and has no "For Reviewer
Suggestion" box [OPS1](#ops1), and it can show a fifth side tab, "Author
Screening", only when an installed screening plugin supplies rules; none
is installed with the application, so a standard preprint server shows
four side tabs [OPS2](#ops2). A press has the same tabs with its own
component list and defaults [OMP3](#omp3), and one more "Metadata" item,
"Thema Subjects" [OMP4](#omp4). <sup>a</sup> <sup>i</sup>

## Actors & permissions

**Terms used below.** The **manager-level roles** and the rule for who
opens the Settings pages ("Permit changes to Settings") are defined once,
in [Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access);
on the seeded journal they are the Journal Manager, the Editor and the
Production Editor. Readers need no account. <sup>b</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Change and save "Disable Submissions", "Author Guidance" and "Metadata"** (Settings › Workflow › "Submission"; Rules 1–12) | • whoever opens the Settings pages ([→ settings access](U07-journal-identity-and-about-pages.md#settings-access)); nobody else<br>• every other role, and a manager-level role without "Permit changes to Settings", has no "Settings" group in the side menu, and the typed address answers the access-denied page ("The current role does not have access to this operation.")<br>• a Site Administrator whose roles in the journal are all below the manager level, such as Reader, is offered "Settings" all the same: a journal's pages open for them, a press's and a preprint server's are refused ([Journal identity & about pages A1](U07-journal-identity-and-about-pages.md#a1)) <sup>b</sup> |
| **Keep the "Components" list** ("Add a Component", "Restore Defaults", "Order", a row's "Edit" and "Delete"; Rules 13–20) | • whoever opens the Settings pages; nobody else <sup>b</sup> |
| **Keep a list of contributor roles on this screen** | • nobody: "Submission" has no such tab. The roles an author can give a contributor are the journal's Author-level roles ([Contributors & affiliations](U41-contributors-and-affiliations.md), Rule 12) <sup>v1</sup> |
| **See the "Author Screening" tab** {OPS} (Rule 21) | • whoever opens the Settings pages, and only while an installed screening plugin supplies rules <sup>i</sup> |
| **Read About › "Submissions"** (Rules 22–27) | • any visitor, signed in or not, except on a journal closed to visitors, where a signed-out visitor gets the Login page ([Journal identity & about pages](U07-journal-identity-and-about-pages.md), Rule 22) <sup>j</sup> |
| **Follow the page's "Make a new submission" and "view your pending submissions" links** (Rule 23b) | • any signed-in user; where each link leads depends on the user's roles (Rule 23b) ⚠ [A5](#a5) <sup>k</sup> <sup>td9</sup> |
| **See the page's "Edit" links** (Rule 25) | • users holding a manager-level role in the journal, signed in, whether or not the role may open the Settings pages; nobody else ([Journal identity & about pages](U07-journal-identity-and-about-pages.md), Actors row 5) <sup>k</sup> |
| **Read the journal's components through the install's programming interface** (Rule 28) | • nobody: the interface has no list of components <sup>l</sup> <sup>v14</sup> |

## Fields & validation

The "Submission" tab of Settings › Workflow (page heading "Workflow
Settings") holds its side tabs in this order: "Disable Submissions",
"Author Guidance", "Metadata", "Components", and on a preprint server
"Author Screening" when a plugin supplies rules (Rule 21).
The first three are each one form with "Save" at its foot (Rule 2). <sup>a</sup>
<sup>v1</sup>

**"Disable Submissions" tab.** <sup>c</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Disable Submissions": a heading and one box with the same label. Help: "Prevent users from submitting new articles to the journal. Submissions can be disabled for individual journal sections on the journal sections settings page." ("…new monographs to the press. … for individual press series on the press series settings page."; "…new preprints to the server. … for individual server sections on the server sections settings page."), the words "journal sections" ("press series", "server sections") a link | no | Unticked on a new journal. Effect: Rules 4–6 |

**"Author Guidance" tab.** Every box is a formatted-text box with no
length limit, empty allowed. "Where it shows" names the screen that
displays the saved text; only the "Submissions" page is this spec's
(Rule 7). With more than one form language, each box takes one text per
language (Rule 3). <sup>d</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Author Guidelines" (help "The following appears on the submissions page where authors will learn about what they must do to prepare their work for submission. …", "submissions" a link to the "Submissions" page) | no | Default: three paragraphs opening "Authors are invited to make a submission to this journal." ("…to this press."; on a preprint server "Researchers are invited to submit a preprint to be posted on this server.") and ending "…please follow the checklist below to prepare your submission.". Where it shows: the "Submissions" page, under "Author Guidelines" (Rule 24) |
| "Before you begin" (help "The following is shown to authors before they begin their submission. …") | no | Default opening "Thank you for submitting to the {journal name}." (a preprint server: "Thank you for posting your preprint at {server name}."), with a "Submission Guidelines" link to the "Submissions" page. Where it shows: the "Make a Submission" start form ([Submission wizard](U21-submission-wizard.md), Fields) |
| "Submission Checklist" (help "The following is shown to authors when they begin their submission. Authors are asked to confirm that their submission complies with any requirements specified here before beginning their submission.") | no | Default: "All submissions must meet the following requirements." and five items, the first "This submission meets the requirements outlined in the Author Guidelines." with "Author Guidelines" a link to the "Submissions" page. Where it shows: the start form's confirmation ([Submission wizard](U21-submission-wizard.md), Fields) and the "Submissions" page, under "Submission Preparation Checklist" (Rule 24) |
| "Upload Files" (help "The following is shown to authors during the upload files step. …") | no | Default: see [Submission files](U36-submission-files.md), Settings. Where it shows: the wizard's "Upload Files" step |
| "Contributors" (help "The following is shown to authors during the contributors step. …") | no | Default opening "Add details for all of the contributors to this submission.". Where it shows: the wizard's "Contributors" step |
| "Details" (help "The following is shown to authors during the details step, …") | no | Default "Please provide the following details to help us manage your submission in our system.". Where it shows: the wizard's "Details" step |
| "For the Editors" ("For Readers" on a preprint server [OPS1](#ops1); help "The following is shown to authors during the For the Editors step, …") | no | Default opening "Please provide the following details in order to help our editorial team manage your submission." (a preprint server: "…in order to help readers discover your preprint."). Where it shows: the wizard's "For the Editors" ("For Readers") step |
| "Review and Submit" (help "The following is shown to authors during the final step of the submission wizard, …") | no | Default opening "Review the information you have entered before you complete your submission.". Where it shows: the wizard's "Review" step |
| "Copyright Notice" (help "The following appears on the submissions page where authors will learn about the requirements for submission. Authors will be required to confirm that they agree with the copyright notice before their submission is complete.", "submissions" a link to the "Submissions" page) | no | Empty on a new journal. Where it shows: the wizard's "Review" step, with the box "Yes, I agree to the copyright statement." ([Submission wizard](U21-submission-wizard.md), Rules 12, 14), and the "Submissions" page, under "Copyright Notice" (Rule 24) |
| "For Reviewer Suggestion" {OJS OMP} (help "The following is shown to authors during the reviewer suggestions step. Provide a brief explanation of what information the author should provide about themselves, co-authors, and any other contributors." ⚠ [A7](#a7)) | no | Default opening "When submitting, you have the option to suggest several potential reviewers.". Where it shows: the wizard's "Reviewer Suggestions" step, when the journal asks for suggestions ([Reviewer suggestions](U31-reviewer-suggestions.md#step)) |

**"Metadata" tab.** One section per item, in this order. An item is
either a heading with a box "Enable {item} metadata" and, once ticked,
three choices under it (Rule 10), or a heading with its own boxes or
choices, such as a press's "Thema Subjects", whose box shows two choices
of its own. The three choices follow one pattern, shown here for "Keywords":
"Do not request keywords from the author during submission.", "Ask the
author to suggest keywords during submission.", "Require the author to
suggest keywords before accepting their submission.". "Where it takes
effect" names the feature that describes the item's field (Rule 12). <sup>e</sup>
<sup>v2</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Keywords": box "Enable keyword metadata" | no | Ticked on a new journal, with "Ask the author to suggest keywords during submission.". Where it takes effect: [Publication metadata](U40-publication-metadata.md) |
| "Subjects": box "Enable subject metadata" | no | Unticked on a new journal. Publication metadata |
| "Thema Subjects" {OMP} (help "Thema is a subject classification scheme for books maintained by EDItEUR. When enabled, Thema subject categories can be selected in the Subjects field and included in exported metadata."): box "Enable Thema subject categories"; once ticked, the choices "Allow free-text subjects alongside Thema subject categories." and "Only allow Thema subject categories." [OMP4](#omp4) | no | Shown only while "Enable subject metadata" is ticked (Rule 11a), but for the time between a "Save" and a reload (Rule 11b). Unticked on a new press. Where it takes effect: the Subjects field of [Publication metadata](U40-publication-metadata.md) (Rule 12a); the [ONIX metadata export](U74-onix-metadata-export.md) carries a book's Thema categories ticked or not <sup>td16</sup> |
| "Disciplines", "Supporting Agencies", "Coverage", "Rights", "Source": boxes "Enable disciplines metadata", "Enable supporting agencies metadata", "Enable coverage metadata", "Enable rights metadata", "Enable source metadata" | no | Unticked on a new journal. Publication metadata |
| "Type": box "Enable type metadata" | no | Unticked on a new journal or preprint server; ticked on a new press, with "Do not request the type from the author during submission." [OMP3](#omp3). Publication metadata <sup>td3</sup> |
| "Competing Interests": box "Require submitting Authors to file a Competing Interest (CI) statement with their submission." | no | Unticked on a new journal. Where it takes effect: [Contributors & affiliations](U41-contributors-and-affiliations.md), Settings <sup>v3</sup> |
| "References": box "Enable references metadata" | no | Ticked on a new journal, with "Ask the author to provide references during submission.". [Citations & references](U42-citations-and-references.md), Settings |
| "Data Availability Statement": box "Enable data availability statement metadata" | no | Unticked on a new journal. Publication metadata |
| "Categories" (help "Should the submitting author be asked to select a category when they make a new submission?"): choices "Yes, add a categories field to the submission wizard." and "No, do not show authors this field." | yes (one is always chosen) | "No" on a new journal. Where it takes effect: [Categories](U16-categories.md), Settings bullet 1 |
| "Publisher ID" (help "The publisher ID may be used to record the ID from an external database. …"): one box per kind of item, "Enable for Publications", "Enable for Galleys", "Enable for Issues", "Enable for Issue Galleys" (a press: "Enable for Monographs", "Enable for Chapters", "Enable for Publication Formats", "Enable for Files"; a preprint server: "Enable for Preprints", "Enable for Galleys") | no | None ticked on a new journal. Where it takes effect: [Identifiers](U44-identifiers.md), Settings bullet 1 |

**"Components" tab.** A list titled "Article Components" ("Monograph
Components" on a press, "Preprint Components" on a preprint server) with
one column of names (its heading, "Name", is read out by screen readers
only) and above it, left to right, the buttons "Order", "Add a Component"
and "Restore Defaults". With the interface in French, the list of a
preprint server created with French among its languages shows raw text
keys in place of seven of its names ⚠ [A9](#a9). Each row opens, from the arrow at its start (a screen reader
hears "Settings"), the links "Edit" and "Delete". A new
journal's list, in order: "Article Text", "Research Instrument", "Research
Materials", "Research Results", "Transcripts", "Data Analysis", "Data Set",
"Source Texts", "Multimedia", "Image", "HTML Stylesheet", "Other"; a
preprint server's is the same with "Preprint Text" first; a press has its
own fifteen, from "Appendix" to "Other" [OMP3](#omp3). <sup>f</sup>

"Add a Component" and a row's "Edit" open a window ("Add a Component",
"Edit") with these fields, "Cancel" and "Save", and the note "Required
fields are marked with an asterisk: *". At the window's top a back arrow,
"Close", leaves it too (Rule 15). <sup>f</sup> <sup>v4</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Name" | yes | Text, one box per form language, at most 80 characters (the box takes no more). Saved empty, the window stays open with "This field is required." under the box. A name of only spaces is refused with a raw text key ⚠ [A10](#a10). That check reads the box of the journal's primary language alone: spaces typed in another language's box are saved ⚠ [A17](#a17) <sup>td4</sup> |
| "File Type": box "These are dependent files, such as images displayed by a HTML file, and will not be displayed with published content." | no | Ticked at install on "Multimedia", "Image" and "HTML Stylesheet" ("Image" and "HTML Stylesheet" on a press). Unticked in a new component's window |
| "File Type": box "These are supplementary files, such as data sets and research materials, and will be displayed separately from the main publication files." | no | Ticked at install on "Research Instrument" through "Source Texts", "Multimedia" and "Other" on a journal or preprint server, "Multimedia" thus arriving with both "File Type" boxes ticked ⚠ [A4](#a4); on a press on "Appendix", "Bibliography", "Glossary", "Index", "Preface", "Prospectus", "Table", "Figure", "Photo", "Illustration" and "Other". Unticked in a new component's window |
| "File Metadata" (help "Select the type of metadata that these files may receive. …"): list "Document", "Artwork", "Supplementary Content" | yes (one is always chosen) | "Document" in a new component's window. The install values are listed in [Submission files](U36-submission-files.md), Settings |
| "Require with Submissions" (help "Should at least one of these files be required with every new submission? If you select yes, authors will not be allowed to submit until they have uploaded at least one file of this type."): choices "Yes, require submitting authors to upload one or more of these files." and "No, allow new submissions without these files." | yes (one is always chosen) | "Yes" at install on "Article Text" ("Book Manuscript", "Preprint Text") alone; "No" in a new component's window |
| "Key" (help "An optional short symbolic identifer for this genre." ⚠ [A8](#a8)) | no | At most 30 characters (the box takes no more). Letters, digits, hyphens and underscores, starting and ending with a letter or digit, never two hyphens or underscores side by side ⚠ [A18](#a18); anything else is refused with "The key can contain only alphanumeric characters, underscores, and hyphens, and must begin and end with an alphanumeric character.". A key another component of the journal already carries is refused with "The key already exists." (Rule 16). A key that differs only in capitals is another key: "submission" is accepted beside "SUBMISSION" ("manuscript" beside "MANUSCRIPT" on a press). Spaces before and after a key are dropped. Any number of components may have no key, and another journal's keys do not count. Shown but not editable on the components a new journal arrives with, which carry fixed keys <sup>td18</sup> |

**About › "Submissions" page**, top to bottom. Each part after the notice
shows only while its text is not empty. <sup>j</sup>

| Part | Shown when | Content |
|------|------------|---------|
| Breadcrumb "Home" › "Submissions", heading "Submissions" | always | — |
| Notice line | always | One of three sentences (Rule 23) |
| "Author Guidelines" | the "Author Guidelines" text is set | The text; "Edit" for managers (Rule 25) |
| "Submission Preparation Checklist" | the "Submission Checklist" text is set | The text; "Edit" for managers |
| One block per section with a policy {OJS OPS} | [Sections](U17-sections.md#about-submissions), Rule 12 | The section's title and policy; signed in, also "Make a new submission to the {section} section.", the section name a link to the start screen ([Sections](U17-sections.md#a1)) |
| "Copyright Notice" | the "Copyright Notice" text is set | The text; "Edit" for managers |
| "Privacy Statement" | the journal's privacy statement is set (Settings › Website › "Setup" › "Privacy Statement") | The text; "Edit" for managers |

## Rules & state

**The screen**

1. **Where it is.** The side menu's "Settings" › "Workflow" opens
   "Workflow Settings" on its first tab, "Submission", with the
   "Disable Submissions" side tab open; for the "Submissions" page's
   "Edit" links, see Rule 25. The page address follows what was last
   pressed, and a reload opens what it names:
   <sup>a</sup>
   - 1a. Pressing a side tab shows it and puts its name in the address.
     A reload keeps that side tab ("Disable Submissions", "Author
     Guidance", "Metadata" and "Components" alike). An address naming a
     side tab, typed or bookmarked, opens it too. <sup>v1</sup>
   - 1b. After pressing another tab of the page ("Review"; on a preprint
     server "Preprint Server Library") and then "Submission" again, the
     side tab that was open shows again, but the address names only
     "Submission": a reload then opens "Disable Submissions". Pressing a
     side tab again makes the reload keep it (1a).
   - 1c. A reload on a side tab of the page's "Review" tab lands on
     "Submission" › "Disable Submissions" instead
     ([Review setup & review forms](U29-review-setup-and-review-forms.md#a4)).
   - 1d. The browser's Back goes back through the side tabs pressed here,
     each step opening the side tab the address names. The last step, to
     the address that names no side tab, leaves the open one as it is,
     and a reload there opens "Disable Submissions". Back over the page's
     other tabs is described in
     [Review setup & review forms](U29-review-setup-and-review-forms.md#a27),
     Rule 1c. <sup>v1</sup>
2. **Saving a tab.** "Save" on "Disable Submissions", "Author Guidance"
   or "Metadata" stores that tab's fields alone; "Saving" and then "Saved"
   show beside the button, with no page notice. <sup>c</sup> <sup>d</sup>
   - 2a. A change not saved stays while the user moves to another side
     tab, or to another tab of the page, and back: text typed, a box
     ticked or unticked, a choice made (the "Publisher ID" boxes
     included).
   - 2b. Reloading the page, or leaving it and opening it again from the
     side menu, drops every unsaved change without any warning: the tabs
     show the saved values again, as on every Settings page
     ([Journal identity & about pages](U07-journal-identity-and-about-pages.md),
     Rule 5). The browser's Back can show the unsaved ticks and choices
     of "Disable Submissions" and "Metadata" again; "Save" then reads
     "Saved" but keeps the old ones ⚠ [A19](#a19).
     <sup>c</sup>
3. **Languages.** While the journal uses more than one language for its
   forms, each "Author Guidance" box and a component's "Name" take one
   text per language. The "Author Guidance" form has one language button
   (for example "French") at its top; pressing it shows every box's
   second-language text, and each box carries a line such as "2/2
   languages completed". A component's "Name" shows its second-language
   box while the first box is focused. Ticking a further language under
   "Forms" later fills in its default "Author Guidance" texts but not the
   components' names, which stay in the journal's first language
   ⚠ [A20](#a20). The "Submissions" page shows the
   text of the language the visitor reads the site in
   ([Languages & locales](U57-languages-and-locales.md#form-languages);
   the fallback to the primary language is
   [Journal identity & about pages](U07-journal-identity-and-about-pages.md),
   Rule 11). <sup>d</sup>

**Open or closed**

4. **Not accepting submissions.** Once "Disable Submissions" is ticked
   and saved, the journal is not accepting submissions: <sup>c</sup>
   - 4a. "Start A New Submission", the last line of the side menu's
     "Editor Dashboard" (of "My Submissions as Author" for a user without
     that group), is gone from the next page load; the settings page that
     was saved keeps it until it is loaded again. A user whose only role
     is Reader has "New Submission" in the side menu instead, and that
     one stays, on a preprint server until they press it: opening "Make a
     Submission" makes them an Author, whose entry is gone
     ([Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md),
     Rules 30, 30c). <sup>td1</sup> <sup>v5</sup>
   - 4b. The "Make a Submission" start screen, opened by its address,
     shows only a notice and refuses to start a submission
     ([Submission wizard](U21-submission-wizard.md), Rule 2).
   - 4c. Settings › Journal, Website, Workflow and Distribution show the
     notice "This journal is not accepting submissions at this time.
     Visit the workflow settings to allow submissions." above their tabs
     ([Journal identity & about pages](U07-journal-identity-and-about-pages.md),
     Rule 4a).
   - 4d. The "Submissions" page's notice line reads the not-accepting
     sentence for everyone (Rule 23c).
   - 4e. A submission already started can still be finished and
     submitted ([Submission wizard](U21-submission-wizard.md#a1)).
   - 4f. Nothing else changes: sections keep their own settings, and the
     reader site's "Make a Submission" block {OJS OMP}, where a manager
     has switched it on and placed it (it is off on a new journal or
     press), still links to the "Submissions" page.
5. **Accepting again.** Unticking the box and saving brings back the side
   menu entry, the start form and the "Submissions" page's invitation from
   the next page load. <sup>c</sup>
6. **Closing one section instead.** The help's "journal sections" link
   ("press series", "server sections") opens Settings › Journal ›
   "Sections" ("Series" on a press), where a single section can be
   deactivated or kept for editors ([Sections](U17-sections.md)). <sup>c</sup>

**Author guidance**

7. **Where the texts show.** Each "Author Guidance" box feeds the screen
   named in its Fields row from the next time that screen is loaded. A
   start form or wizard already open keeps the earlier texts, on every
   step reached with "Continue", until it is reloaded; the reload opens
   the wizard on "Details", its first step, whichever step was open
   ([Submission wizard](U21-submission-wizard.md), Rule 8). The "Submissions"
   page is this spec's (Rule 24); the start form and the
   wizard steps are the [Submission wizard](U21-submission-wizard.md)'s,
   and the reviewer suggestions step is
   [Reviewer suggestions](U31-reviewer-suggestions.md#step)'. <sup>d</sup>
   <sup>v6</sup>
8. **An emptied box.** A box saved empty removes its text from where it
   shows: its part leaves the "Submissions" page, and the start form or
   step shows no text. An empty "Submission Checklist" also removes the
   start form's confirmation, and an empty "Copyright Notice" the Review
   step's ([Submission wizard](U21-submission-wizard.md), Fields). <sup>d</sup>
9. **Defaults.** A new journal arrives with a text in every box but
   "Copyright Notice" (Fields). The default "Before you begin" and
   "Submission Checklist" link to the journal's "Submissions" page by its
   full address as it was when the journal was created ⚠ [A11](#a11).
   On the start
   form, the "Submission Guidelines" link opens that page in a new tab and
   the checklist's "Author Guidelines" link in the same tab. The default
   "Author Guidelines" closes by pointing at the checklist under it.
   After "Reload defaults" (Settings › Website › "Setup" › "Languages", on
   a row of "Website Languages"), and in the texts of a language added
   later, these links open "404 Not Found" ⚠ [A21](#a21).
   <sup>d</sup>

**Metadata**

10. **Box and choices.** Ticking an item's "Enable … metadata" box shows
    its three choices with "Do not request …" selected; unticking hides
    them. An item unticked and ticked again starts at "Do not request …",
    whatever was chosen before. After "Save" and a reload the tab shows
    the saved boxes and choices; on a press it can show others until that
    reload (Rule 11b). <sup>e</sup> <sup>td2</sup> <sup>v7</sup>
    - 10a. On a press, ticking "Enable Thema subject categories" shows
      its two choices with "Allow free-text subjects alongside Thema
      subject categories." selected. Unticked and ticked again, the box
      starts at "Allow free-text …" again, whatever was chosen before.
      Hiding the item under an unticked "Enable subject metadata" does
      not reset its choice (Rule 11a).
      <sup>td16</sup> <sup>v8</sup>
11. **Boxes that depend on another.** On a journal and a preprint server
    every item of the tab shows whatever the other boxes say. A press has
    one item that depends on another (11a). <sup>e</sup> <sup>v7</sup>
    - 11a. On a press, "Thema Subjects" shows only while "Enable subject
      metadata" is ticked. Hidden, it keeps its box and choice: ticking
      "Enable subject metadata" again shows them as they were, whether
      or not a "Save" and a reload came between.
      <sup>td16</sup> <sup>v8</sup>
    - 11b. On a press, a "Save" with "Enable subject metadata" unticked
      stores the right settings, but until the page is reloaded the tab
      shows others ⚠ [OMP5](#omp5). "Thema Subjects" shows again under the
      unticked box: with its saved choice if its own box was ticked, as
      ticked with no choice selected if it was not. Every other unticked
      item below it that has an "Enable … metadata" box turns to ticked,
      with no choice selected. <sup>v8</sup>
12. **Where an item takes effect.** Ticked, an item's field appears on
    the submission's publication pages (the feature named in its Fields
    row). Its choice decides the wizard alone: "Ask …" adds the field to
    the wizard, "Require …" also makes it a submit blocker
    ([Submission wizard](U21-submission-wizard.md#submit-gates), Rules 7
    and 13). Once the work is submitted, an item at "Require …" can be
    saved empty on the publication pages
    ([Publication metadata](U40-publication-metadata.md), Rule 6). This
    spec owns only the tab. <sup>e</sup> <sup>v9</sup>
    - 12a. On a press, "Thema Subjects" adds no field and no wizard
      choice of its own. It changes what the Subjects field suggests and
      accepts, on the publication pages and in the wizard alike
      ([Publication metadata](U40-publication-metadata.md)). The ONIX
      export carries the Thema subjects a book holds whether it is
      ticked or not
      ([ONIX metadata export](U74-onix-metadata-export.md)). <sup>td17</sup>
      <sup>v8</sup>

**Components**

13. **The list.** Rows stand in the journal's component order (Rule 19).
    The list ends at the number of rows "Items per page" allows, with no
    page links and no word about the rest ⚠ [A16](#a16).
    A component's "Name" is the word authors and editors see wherever a
    file's component is chosen or shown. <sup>f</sup> <sup>td18</sup>
14. **Adding.** "Add a Component" opens an empty window (Fields); "Save"
    closes it and adds the row. Pressing Enter in "Name" does what "Save"
    does. A name already in the list is accepted; the two rows then read
    alike. The new component lands at the top of the
    list, sharing first place with the first component, in no fixed order
    between the two ⚠ [A1](#a1). <sup>f</sup> <sup>td18</sup>
15. **Editing.** A row's "Edit" opens the window filled with the
    component's saved values; "Save" replaces them and closes it, with no
    notice. "Cancel" closes the window and drops any change without
    asking. The back arrow at the window's top ("Close"), the Escape key
    and a press on the dimmed page beside the window close it at once
    when nothing has changed. After a change they ask "The data on this
    form has changed. Do you wish to continue without saving?" ("OK"
    closes the window with nothing saved, "Cancel" keeps it), and leaving
    the page asks the browser's leave-page question.
    <sup>f</sup> <sup>td13</sup> <sup>v10</sup>
    - 15a. While the cursor is still in a "Name" or "Key" just typed, and
      nothing else has changed, only the back arrow asks. Escape and a
      press on the dimmed page close the window at once, in "Add a
      Component" and in "Edit": what was typed is lost, and the list is as
      before. The next time the page is reloaded or left, the browser asks
      its leave-page question, though no window is open ⚠ [A15](#a15).
      Reloading or leaving the page with the window still open asks
      nothing. With another change made before, such as a ticked box,
      Escape and the dimmed page ask. <sup>td15</sup> <sup>v10</sup>
16. **Refused saves.** An empty "Name", a malformed "Key" and a "Key"
    already taken are refused with the messages in Fields, the window
    staying open. Only the empty "Name" is flagged under its box; the two
    "Key" refusals show as a notice with a "×" at the top right of the
    window. A press on the "×" removes the notice and leaves the window
    open; left alone, the notice leaves by itself after about five seconds,
    or once the mouse is moved off it.
    A key counts as taken while any component of the journal carries it,
    a deleted one included [A3](#a3). <sup>f</sup> <sup>td5</sup>
    <sup>v11</sup>
    - 16a. After a refusal shown as a notice (a "Key", or a "Name" of
      only spaces, [A10](#a10)), the back arrow, Escape and a press on
      the dimmed page close the window without asking, and the entries
      are lost. Later changes make them ask again; text whose box still
      holds the cursor makes only the back arrow ask (Rule 15a).
      After "This field is required." they ask as in Rule 15.
      <sup>v11</sup>
17. **Deleting.** A row's "Delete" asks, in a window titled "Delete",
    "Are you sure you wish to delete this item? This action cannot be
    undone." with "OK" and "Cancel". Every component that no file carries
    (Rule 17a) can be deleted, the required one and the last one included, with
    no further warning ⚠ [A22](#a22). With the required component deleted, a submission no
    longer needs that file. With every component deleted the tab reads "No
    Items" and keeps "Add a Component" and "Restore Defaults", which
    brings the install's components back. <sup>h</sup> <sup>td18</sup>
    - 17a. While any file of any submission carries the component, "OK"
      is answered by a browser pop-up reading "Before this component can
      be deleted, you must associate all related submission files with a
      different component." and the row stays, though an editor or
      manager is offered no way to change a file's component
      ⚠ [A23](#a23). Once the pop-up is closed,
      the confirmation stays open with a spinning indicator, "OK" and
      "Cancel" both grayed out, until Escape is pressed or the page beside
      the window is clicked ⚠ [A12](#a12). <sup>td6</sup> <sup>v12</sup>
    - 17b. Otherwise the row leaves the list, and the component is no
      longer offered when a file is uploaded, nor in the author's window
      "Edit {file name}" for a draft's file {OJS OMP}
      ([Submission files](U36-submission-files.md), Settings). A window
      that stood open before the delete still offers it and saves it
      ⚠ [A24](#a24). <sup>td8</sup> <sup>v13</sup>
    - 17c. A deleted component of the install's list comes back with
      "Restore Defaults" (Rule 18), and its key stays taken ⚠ [A3](#a3).
18. **Restore Defaults.** The button asks "Are you sure you wish to
    restore the defaults?". Confirmed, every component the journal arrived
    with is back in the list, deleted ones included, with its install name
    in each form language, its install boxes and choices, and its install
    place. Components the journal added stay, with their own settings. One
    never placed with "Order" shares first place with the first install
    component [A1](#a1). One placed with "Order" and "Done" keeps its
    number in the list and stands just before or just after the install
    component of that number. <sup>g</sup> <sup>td7</sup>
19. **Order.** "Order" works as on the Sections tab
    ([Sections](U17-sections.md#order), Rule 4a): the rows become drag
    handles, and "Done" keeps the new order while "Cancel ordering" puts
    the rows back. The order is the order in which the upload lists and
    the author's buttons offer the components
    ([Submission files](U36-submission-files.md)); the author's window
    "Edit {file name}" {OJS OMP} keeps its own
    ([Submission files A34](U36-submission-files.md#a34)). <sup>f</sup>
    - 19a. While the rows are handles, "Order", "Add a Component" and
      "Restore Defaults" do nothing. Another side tab and back keeps the
      dragged order and the handles; a reload or another page drops it,
      with no question. With fewer than two components there is no "Order"
      button. <sup>td18</sup>
20. **What a component's settings decide.** Its "File Type" boxes, "File
    Metadata" and "Require with Submissions" take effect in the upload
    wizard and file lists
    ([Submission files](U36-submission-files.md), Settings),
    in the galley upload ([Galleys](U46-galleys.md)), on the article page
    ([Article landing page & reading](U13-article-landing-page-and-reading.md),
    Settings bullet 11) and at submit
    ([Submission wizard](U21-submission-wizard.md#submit-gates)). <sup>f</sup>

**Author screening** {OPS}

21. **The "Author Screening" tab.** A preprint server shows this side tab
    only while an installed plugin supplies screening rules.
    The tab is a table listing each rule, with nothing to change (no screen on a standard install shows it).
    No such plugin is installed with the application, so the tab does not
    appear on a standard preprint server [OPS2](#ops2). <sup>i</sup>

**The "Submissions" page**

22. **Ways in.** The page opens from the header's "About" › "Submissions"
    ([Journal identity & about pages](U07-journal-identity-and-about-pages.md),
    Rule 12), from the reader site's "Make a Submission" block {OJS OMP}
    where it is switched on and placed
    ([Submission wizard](U21-submission-wizard.md#ways-in)), and at
    the journal's address followed by `/about/submissions`. <sup>j</sup>
23. **The notice line.** Under the heading sits one sentence: <sup>j</sup>
    <sup>k</sup> <sup>td19</sup>
    - 23a. Signed out: "Login or Register to make a submission.", where
      "Login" opens the Login page and "Register" the journal's Register
      page. A journal closed to registration (Settings › Users & Roles ›
      "Site Access Options", "The Journal Manager will register all user
      accounts…") still shows the sentence with its "Register" link, and
      the link opens the page reading
      "This journal is currently not accepting user registrations."
      ("This press…", "This server…")
      ([Registration & account validation](U02-registration-and-account-validation.md#a8)).
      On a press read in French (Canada) the sentence has neither link
      ⚠ [OMP6](#omp6).
    - 23b. Signed in: "Make a new submission or view your pending
      submissions.". "Make a new submission" opens the "Make a
      Submission" start screen with "Begin Submission" for every
      signed-in user, a Reviewer and a user holding only the Reader role
      included ([Submission wizard](U21-submission-wizard.md#ways-in)).
      "view your pending submissions" opens the user's own landing
      screen: <sup>td9</sup>
      - the Dashboard's "Assigned to me" for the manager-level roles, a
        Site Administrator holding one of them included, a Section Editor
        and an assistant role;
      - the reviewer dashboard's "Action Required by me" for a Reviewer
        {OJS OMP}, also one who is an Author too;
      - "My Submissions" ("Active submissions") for an Author;
      - the access-denied page for a user with no role in the journal, or
        with none but Reader or, on a journal, Subscription Manager
        [A5](#a5). On a preprint server, opening the start screen makes
        such a user an Author, and the link then opens "My Submissions"
        ([Submission wizard](U21-submission-wizard.md#ops2));
      - the journal's home page for a Site Administrator whose only role
        there is Reader.
    - 23c. While the journal is not accepting submissions (Rule 4):
      "This journal is not accepting submissions at this time." ("This
      press …", "This server …"), for everyone, managers included. The
      sentence itself has no link; the line under each section stays for a
      signed-in user ([Sections](U17-sections.md), Rule 12d). A journal or preprint server shows the same sentence to a
      reader no section is open to
      ([Sections](U17-sections.md#not-accepting), Rule 13).
24. **The parts.** Under the notice the page shows, in order, "Author
    Guidelines", "Submission Preparation Checklist", the section policies
    {OJS OPS}, "Copyright Notice" and "Privacy Statement", each only while
    its text is set (Fields). On the seeded journal that is every part but
    "Copyright Notice". On a press or a preprint server read in French
    (Canada), the guidelines and the checklist it arrived with, and on a
    preprint server the privacy statement too, show raw codes under their
    headings [OPS1](#ops1). <sup>j</sup> <sup>v16</sup>
25. **"Edit" links.** The users of Actors row 7 see "Edit" beside the
    heading of every part but the section policies. Under "Author
    Guidelines", "Submission Preparation Checklist" and "Copyright
    Notice" it opens Settings › Workflow › "Submission" › "Author
    Guidance". Under "Privacy Statement" it opens Settings › Website ›
    "Setup" › "Privacy Statement". A manager-level role without "Permit
    changes to Settings" lands on the access-denied page. <sup>k</sup>
    <sup>td10</sup>
26. **Opened on a closed journal.** On a journal that requires visitors
    to sign in, a signed-out visitor gets the Login page instead
    ([Journal identity & about pages](U07-journal-identity-and-about-pages.md),
    Rule 22), and after signing in there lands back on the "Submissions"
    page. <sup>j</sup>
27. **Whose privacy statement.** The "Privacy Statement" part is always
    the journal's own, also on an installation configured for one
    site-wide statement, where the journal's "Privacy Statement" page
    shows the site's ⚠ [A6](#a6). <sup>j</sup>

**The programming interface**

28. **Reading the components.** The install's programming interface has
    no list of a journal's components: the address one would expect it at,
    the journal's address followed by `/api/v1/genres`, answers "The
    requested URL was not recognized." to everyone, a Journal Manager
    included. The list is on the "Components" tab alone.
    <sup>l</sup> <sup>v14</sup>

## Side effects

- **None beyond the screens.** No save on these tabs and no change to the
  "Components" list sends an email, raises a notification or task, or
  writes an Activity Log line. <sup>m</sup>
- **Deleting a component keeps it on file.** The component is hidden, not
  erased: its key stays taken and "Restore Defaults" can bring an
  install component back (Rules 16–18). <sup>h</sup>

## Settings that modify behavior

The tabs are themselves the settings other features read (Fields, Rules
7, 12, 20); the list below is what changes these screens and the
"Submissions" page, and a press's "Thema Subjects", the one "Metadata"
item that changes a field instead of adding one (bullet 8).

1. **"Permit changes to Settings"** (Settings › Users & Roles › "Roles", a
   manager-level role's "Edit", the Journal Manager's included; ticked on
   every manager-level role a new journal has, unticked on one created
   later). Unticked, the role loses these tabs and its "Edit" links on
   the "Submissions" page lead to the access-denied page (Actors rows 1,
   7; Rule 25). In the window of the only role that gives the signed-in
   manager the Settings pages the box is ticked and grayed out, and "OK"
   there saves it unticked
   ([Journal identity & about pages](U07-journal-identity-and-about-pages.md#a15)).
   <sup>b</sup> <sup>v15</sup>
2. **Form languages** (Settings › Website › "Setup" › "Languages", the
   "Forms" column; the primary language alone on a new journal). More
   than one: each "Author Guidance" box and a component's "Name" take one
   text per language (Rule 3). <sup>d</sup>
3. **"Privacy Statement"** (Settings › Website › "Setup" › "Privacy
   Statement"; a default text on a new journal). Emptied, the
   "Submissions" page has no "Privacy Statement" part (Rule 24). <sup>j</sup>
4. **Sections open to authors** {OJS OPS} (Settings › Journal ›
   "Sections"; every section open on a new journal). With none open to a
   reader, the notice line reads the not-accepting sentence for that
   reader (Rule 23c). <sup>j</sup>
5. **One site-wide privacy statement** (an installation configuration
   option; off). On, the journal's "Privacy Statement" page shows the
   site's statement while the "Submissions" page keeps the journal's
   (Rule 27). <sup>j</sup> <sup>f-a6</sup>
6. **A screening plugin** {OPS} (none installed with the application).
   Installed and supplying rules, it adds the "Author Screening" tab
   (Rule 21). <sup>i</sup> <sup>n</sup>
7. **"Users must be registered and log in to view the journal site."**
   ("… the press site.", "… the server site.") (Settings › Users & Roles
   › "Site Access Options"; unticked). Ticked, a signed-out visitor who
   opens the "Submissions" page gets the Login page (Rule 26). <sup>j</sup>
8. **"Thema Subjects"** {OMP} (Settings › Workflow › "Submission" ›
   "Metadata", under a ticked "Enable subject metadata"; unticked on a
   new press). Ticked, the Subjects field also suggests Thema categories
   (the ONIX export carries the ones a book has, ticked or not); at
   "Only allow Thema subject categories." the field accepts nothing
   else (Rule 12a).
   <sup>td17</sup>
9. **"Items per page"** (Settings › Website › "Setup" › "Lists"; 25 on a
   new journal). The "Components" list shows no more rows than this
   number (Rule 13). <sup>f-a16</sup>

## Cross-feature interactions

- **[Submission wizard](U21-submission-wizard.md)**: the start form and
  the steps that show the "Author Guidance" texts, the closed-journal
  start screen and the drafts it lets finish (Rule 4), the submit gate on
  required components and required metadata. This spec owns the settings;
  the wizard owns what the author sees.
- **[Submission files](U36-submission-files.md)**: the upload wizard and
  file lists that offer the components and apply their boxes (Rule 20).
  **[Galleys](U46-galleys.md)** and
  **[Article landing page & reading](U13-article-landing-page-and-reading.md)**:
  the dependent and supplementary boxes.
- **[Publication metadata](U40-publication-metadata.md)**,
  **[Citations & references](U42-citations-and-references.md)**,
  **[Identifiers](U44-identifiers.md)**,
  **[Categories](U16-categories.md)** and
  **[Contributors & affiliations](U41-contributors-and-affiliations.md)**:
  each "Metadata" item's field (Fields).
- **[Reviewer suggestions](U31-reviewer-suggestions.md#step)**: the step
  that shows "For Reviewer Suggestion".
- **[Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)**:
  who opens the Settings pages, how their tabs save, the notice above the
  Settings pages while submissions are disabled, the header's "About"
  menu and the "Privacy Statement" tab and page.
- **[Sections](U17-sections.md#about-submissions)** {OJS OPS}: the section
  policies on the "Submissions" page and its notice when no section is
  open.
- **[Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)**:
  the side menu's "Start A New Submission" and the look of the "Edit"
  links.
- **[Review setup & review forms](U29-review-setup-and-review-forms.md)**
  {OJS OMP}: the "Review" tab of the same Workflow Settings page (a
  preprint server has none).
- **[Languages & locales](U57-languages-and-locales.md#form-languages)**:
  the form languages, the default texts added with a language and "Reload
  defaults".
- **[Login & sessions](U01-login-and-sessions.md)** and
  **[Registration & account validation](U02-registration-and-account-validation.md)**:
  the pages the signed-out notice links to.
- **[Archiving & preservation](U67-archiving-preservation.md)** {OJS}: the journal's LOCKSS and CLOCKSS
  permission pages show a "Copyright" row while a copyright notice is
  set, filled with the License Terms rather than the notice ⚠ [OJS1](#ojs1).

## Canonical scenarios

Scenario 1 reads the seeded journal as it stands, signed out; every other
scenario runs on a scratch journal with throwaway accounts, because it
changes a setting or needs an account holding two roles, a draft or a
submission with a file. The accounts, their passwords and the tooling
recipe are in the footnote. <sup>s</sup>

1. **A visitor reads the "Submissions" page**

   Given: a visitor, signed out, on the seeded journal, which has no
   copyright notice.

   - **The page**: open the journal's home page and choose "Submissions"
     in the header's "About" menu: the page shows the breadcrumb "Home" ›
     "Submissions" and the heading "Submissions", and under it the line
     "Login or Register to make a submission." (Fields; Rules 22, 23a).
   - **The parts**: under that line, in this order, "Author Guidelines",
     opening "Authors are invited to make a submission to this journal."
     ("…to this press."; on a preprint server "Researchers are invited to
     submit a preprint to be posted on this server."); "Submission
     Preparation Checklist", opening "All submissions must meet the
     following requirements."; "Articles" ("Preprints"), reading "Section
     default policy" {OJS OPS}; and "Privacy Statement" (Fields; Rule 24).
   - **"Login"**: press "Login" in the line under the heading: the Login
     page opens. Go back (Rule 23a).
   - **"Register"**: press "Register" in the same line: the journal's
     Register page opens (Rule 23a).
   - **Control**: the page has no "Copyright Notice" part and no "Edit"
     link beside any heading (Actors row 7; Rules 24, 25). <sup>s</sup>

2. **Each role's links on the "Submissions" page**

   Given: a scratch journal with the texts a new journal arrives with and
   no copyright notice, and one throwaway account per role: a Journal
   Manager, a Section Editor, an assistant, an Author, a Reviewer
   {OJS OMP}, an account holding both the Author and the Reviewer role
   {OJS OMP}, and a Reader.

   - **The Journal Manager's page**: sign in as the Journal Manager and
     open the header's "About" › "Submissions": the line under the
     heading reads "Make a new submission or view your pending
     submissions.", and "Edit" sits beside the headings "Author
     Guidelines", "Submission Preparation Checklist" and "Privacy
     Statement", and not beside "Articles" ("Preprints") {OJS OPS} (Rules
     23b, 25).
   - **The Journal Manager's "Edit" links**: press "Edit" beside "Author
     Guidelines": Settings › Workflow › "Submission" opens on its side tab
     "Author Guidance". Go back and press "Edit" beside "Submission
     Preparation Checklist": "Author Guidance" again. Go back and press
     "Edit" beside "Privacy Statement": Settings › Website › "Setup" ›
     "Privacy Statement" opens (Rule 25).
   - **The Journal Manager's pending submissions**: on the "Submissions"
     page press "view your pending submissions": the Dashboard opens on
     "Assigned to me" (Rule 23b).
   - **The Journal Manager at the components' address**: open the
     journal's address followed by `/api/v1/genres`: it answers "The
     requested URL was not recognized.", listing no component. Open
     Settings › Workflow › "Submission" › "Components": the list there
     holds "Article Text" ("Book Manuscript" on a press, "Preprint Text"
     on a preprint server) (Actors row 8; Rule 28).
   - **The Section Editor and the assistant**: each signs in in turn and
     opens the "Submissions" page: the same line under the heading, and no
     "Edit" beside any heading. "view your pending submissions" opens the
     Dashboard on "Assigned to me" (Actors row 7; Rules 23b, 25).
   - **The Author's page**: sign in as the Author and open the
     "Submissions" page: the same line under the heading, and no "Edit"
     beside any heading. Press "view your pending submissions": "My
     Submissions" opens on "Active submissions". Go back and press "Make a
     new submission": the "Make a Submission" start screen opens with
     "Begin Submission" (Actors rows 6, 7; Rules 23b, 25).
   - **The Author at the components' address**: still as the Author, open
     the journal's address followed by `/api/v1/genres`: the same answer,
     "The requested URL was not recognized.", listing no component (Actors
     row 8; Rule 28).
   - **The Reviewer** {OJS OMP}: sign in as the Reviewer and open the
     "Submissions" page: the same line under the heading, and no "Edit"
     beside any heading. Press "view your pending submissions": the
     reviewer dashboard opens on "Action Required by me". Go back and
     press "Make a new submission": the start screen opens with "Begin
     Submission". Open the components' address: the same answer as the
     Author's (Actors rows 6, 7, 8; Rules 23b, 25, 28).
   - **The Author who is also a Reviewer** {OJS OMP}: sign in with that
     account, open the "Submissions" page and press "view your pending
     submissions": the reviewer dashboard opens on "Action Required by me"
     (Rule 23b).
   - **Control**: sign in as the Reader and open the "Submissions" page:
     the line under the heading reads "Make a new submission or view your
     pending submissions.", no "Edit" sits beside any heading, and the
     components' address gives the same answer as the Author's (Actors
     rows 7, 8; Rules 23b, 25, 28). <sup>s</sup>

3. **Author guidance on the "Submissions" page and in the wizard**

   Given: Journal Manager, on a scratch journal with the texts a new
   journal arrives with and no copyright notice, a visitor, signed out,
   on its "Submissions" page in a second browser, and a throwaway Author,
   signed in in a third, with a draft open at its "Upload Files" step.

   - **"Workflow Settings"**: in the side menu choose "Settings" ›
     "Workflow": the page "Workflow Settings" opens on its tab
     "Submission" with the side tab "Disable Submissions" open. The side
     tabs read "Disable Submissions", "Author Guidance", "Metadata" and
     "Components"; a preprint server shows no "Author Screening"
     [OPS2](#ops2) (Fields; Rules 1, 21).
   - **"Author Guidance"**: press it: "Author Guidelines" opens "Authors
     are invited to make a submission to this journal." ("…to this
     press."; on a preprint server "Researchers are invited to submit a
     preprint to be posted on this server."), and "Copyright Notice"
     is empty. A journal and a press show a "For Reviewer
     Suggestion" box; a preprint server shows "For Readers" where a
     journal shows "For the Editors", and no "For Reviewer Suggestion"
     [OPS1](#ops1) (Fields).
   - **The copyright box's label**: on the same tab the copyright box's
     label reads exactly "Copyright Notice", capital "N" included, on a
     journal, a press and a preprint server alike (Fields).
   - **The browser's Back**: press the side tab "Metadata", then the
     browser's Back: "Author Guidance" is open again. Press Back once
     more: "Author Guidance" stays open. Reload the page: "Disable
     Submissions" is the open side tab. Press "Author Guidance" (Rule 1d).
   - **A reload**: reload the page: "Author Guidance" is still the open
     side tab (Rule 1a).
   - **Typed, not saved**: replace the text of "Author Guidelines" with
     Unsaved guidance, press the page's tab "Review" ("Preprint Server
     Library" on a preprint server) and then "Submission": "Author
     Guidance" is the open side tab again, and the box still holds Unsaved
     guidance. Press the side tab "Metadata" and then "Author Guidance"
     again: the box still holds Unsaved guidance. The visitor reloads:
     "Author Guidelines" still opens "Authors are invited to make a
     submission to this journal." ("…to this press."; on a preprint server
     "Researchers are invited to submit a preprint to be posted on this
     server."). Reload the settings page: nothing asks first, "Author
     Guidance" is still the open side tab, and "Author Guidelines" opens
     with that same sentence again (Rules 1a, 1b, 2a, 2b, 7).
   - **Another tab of the page and back**: press the side tab "Metadata":
     "Enable subject metadata" is unticked. Tick it, without saving, and
     press the page's tab "Review" ("Preprint Server Library" on a
     preprint server) and then "Submission": "Metadata" is the open side
     tab again, with "Enable subject metadata" still ticked. Reload the
     page: nothing asks first, and the page opens on the side tab
     "Disable Submissions". Press "Metadata": "Enable subject metadata"
     is unticked. Press "Author Guidance" (Rules 1b, 2a, 2b).
   - **Texts saved**: replace the text of "Author Guidelines" with Send
     your manuscript as a Word file, of "Before you begin" with Read the
     guidelines first, of "Submission Checklist" with The manuscript is
     anonymised, and of "Upload Files" with Upload the manuscript and its
     figures; type Authors keep the copyright of their work in "Copyright
     Notice" and press "Save": "Saving" and then "Saved" show beside the
     button, with no notice on the page (Rule 2).
   - **The visitor's page**: the visitor reloads the "Submissions" page:
     "Author Guidelines" reads Send your manuscript as a Word file,
     "Submission Preparation Checklist" reads The manuscript is
     anonymised, and a "Copyright Notice" part reading Authors keep the
     copyright of their work now stands between "Articles" ("Preprints")
     {OJS OPS} and "Privacy Statement" (Rules 7, 24).
   - **The Author's open draft**: the Author's "Upload Files" step, open
     since before the save, does not show Upload the manuscript and its
     figures. The Author reloads it: the wizard opens on "Details". Press
     "Continue": "Upload Files" shows Upload the manuscript and its figures
     (Rule 7).
   - **The Author's start screen**: the Author opens the "Submissions"
     page and presses "Make a new submission": the "Make a Submission"
     start screen shows Read the guidelines first and, in its
     confirmation, The manuscript is anonymised (Fields; Rule 7).
   - **"Edit" beside "Copyright Notice"**: open the "Submissions" page
     and press "Edit" beside "Copyright Notice": Settings › Workflow ›
     "Submission" opens on "Author Guidance" (Rule 25).
   - **"Author Guidelines" emptied**: on "Author Guidance", delete the
     whole text of "Author Guidelines" and press "Save": "Saved". The
     visitor reloads: the page has no "Author Guidelines" part, and
     "Submission Preparation Checklist" is the first part on it (Rules 8,
     24).
   - **"Privacy Statement" emptied**: open Settings › Website › "Setup" ›
     "Privacy Statement", delete its whole text and press "Save". The
     visitor reloads: the page has no "Privacy Statement" part (Rule 24;
     Settings bullet 3).
   - **Control**: the same reload still shows "Submission Preparation
     Checklist" and "Copyright Notice", whose texts are set (Rule 24).
     <sup>s</sup>

4. **Not accepting submissions**

   Given: Journal Manager, on a scratch journal accepting submissions,
   with the "Make a Submission" block switched on and placed in its
   sidebar {OJS OMP}, a visitor, signed out, in a second browser, a
   throwaway Author, signed in in a third, and a throwaway Reader, signed
   in in a fourth {OPS}.

   - **Accepting**: the visitor opens the journal's "Submissions" page:
     the line under the heading reads "Login or Register to make a
     submission.". The Author opens it: "Make a new submission or view
     your pending submissions." (Rules 23a, 23b).
   - **"Disable Submissions"**: open Settings › Workflow: the side tab
     "Disable Submissions" shows a heading and a box of that name,
     unticked. Tick the box and press "Save": "Saving" and then "Saved"
     (Fields; Rules 2, 4).
   - **The tab's help**: the help on the side tab reads "Prevent users
     from submitting new articles to the journal. Submissions can be
     disabled for individual journal sections on the journal sections
     settings page.", with "journal sections" a link. On a press it reads
     "Prevent users from submitting new monographs to the press.
     Submissions can be disabled for individual press series on the
     press series settings page.", "press series" the link; on a preprint
     server "Prevent users from submitting new preprints to the server.
     Submissions can be disabled for individual server sections on the
     server sections settings page.", "server sections" the link (Fields).
   - **The visitor's page**: the visitor reloads the "Submissions" page:
     the line under the heading reads "This journal is not accepting
     submissions at this time." ("This press …", "This server …"), with
     no link (Rules 4d, 23c).
   - **The Author's page**: the Author reloads it: the same sentence, with
     no link (Rule 23c).
   - **The Journal Manager's page**: open the header's "About" ›
     "Submissions": the same sentence (Rule 23c).
   - **The block** {OJS OMP}: the visitor opens the journal's home page
     and follows the link in the sidebar's "Make a Submission" block: the
     "Submissions" page opens, with the same sentence (Rules 4f, 22).
   - **The Reader's "New Submission"** {OPS}: the Reader opens their
     Profile page ("View Profile" in the user menu): the side menu holds
     "New Submission". Press it: "Make a Submission" opens with only a
     notice that the server is not accepting submissions. Open the Profile
     page again: the side menu holds neither "New Submission" nor "Start A
     New Submission" (Rules 4a, 4b).
   - **Accepting again**: on Settings › Workflow › "Disable Submissions",
     untick the box and press "Save": "Saved". The visitor reloads the
     "Submissions" page: "Login or Register to make a submission.". The
     Author reloads it: "Make a new submission or view your pending
     submissions." (Rule 5).
   - **Control**: at "The visitor's page", before "Accepting again",
     "Author Guidelines", "Submission Preparation Checklist" and "Privacy
     Statement" still show under the sentence (Rules 4f, 24).
     <sup>s</sup>

5. **The "Metadata" tab**

   Given: Journal Manager, on a scratch journal at the install's
   "Metadata" settings.

   - **The tab**: open Settings › Workflow › "Submission" and press the
     side tab "Metadata": under "Keywords", "Enable keyword metadata" is
     ticked with "Ask the author to suggest keywords during submission."
     selected; under "Subjects", "Enable subject metadata" is unticked,
     with no choices under it. On a press, "Enable type metadata" is
     ticked with "Do not request the type from the author during
     submission." selected [OMP3](#omp3) (Fields).
   - **An item ticked**: tick "Enable subject metadata": three choices
     show under it, "Do not request …" selected (Rule 10).
   - **"Thema Subjects"**: on a press, the heading "Thema Subjects" now
     shows under the choices of "Subjects", with its box "Enable Thema
     subject categories" unticked [OMP4](#omp4); a journal and a preprint
     server show no "Thema Subjects" (Fields; Rule 11a).
   - **"Thema Subjects" ticked** {OMP}: tick "Enable Thema subject
     categories": two choices show under it, "Allow free-text subjects
     alongside Thema subject categories." selected and "Only allow Thema
     subject categories." not (Fields; Rule 10a).
   - **"Thema Subjects" unticked and ticked again** {OMP}: choose "Only
     allow Thema subject categories.", then untick "Enable Thema subject
     categories": its two choices are gone. Tick it again: the choices are
     back with "Allow free-text subjects alongside Thema subject
     categories." selected. Choose "Only allow Thema subject categories."
     again (Fields; Rule 10a).
   - **"Thema Subjects" hidden, not saved** {OMP}: untick "Enable subject
     metadata": "Thema Subjects" is gone. Tick it again: "Thema Subjects"
     is back, its box ticked with "Only allow Thema subject categories."
     selected (Rule 11a).
   - **Unticked and ticked again**: under "Keywords" choose "Require the
     author to suggest keywords before accepting their submission.", then
     untick "Enable keyword metadata": its three choices are gone. Tick it
     again: the choices are back with "Do not request keywords from the
     author during submission." selected (Rule 10).
   - **Saved**: choose "Require the author to suggest keywords before
     accepting their submission." again and press "Save": "Saving" and
     then "Saved" (Rule 2).
   - **After a reload**: reload the page: "Metadata" is still the open
     side tab; "Enable subject metadata" is ticked with "Do not request …"
     selected, and "Enable keyword metadata" with "Require the author to
     suggest keywords before accepting their submission." (Rules 1a, 10).
   - **"Thema Subjects" after the reload** {OMP}: under "Subjects",
     "Enable Thema subject categories" is ticked with "Only allow Thema
     subject categories." selected (Rules 10, 10a).
   - **No item depends on another** {OJS OPS}: untick "Enable subject
     metadata" and "Enable references metadata": their choices are gone,
     and every heading of the tab, from "Keywords" to "Publisher ID", still
     shows. Tick both again (Rules 10, 11).
   - **"Thema Subjects" hidden and saved** {OMP}: untick "Enable subject
     metadata", press "Save" and, once "Saved" shows, reload the page;
     the tab is read only after the reload [OMP5](#omp5). "Enable subject
     metadata" is unticked, and no "Thema Subjects" shows. Tick "Enable
     subject metadata": "Thema Subjects" shows with its box ticked and
     "Only allow Thema subject categories." selected (Rules 10, 11a).
   - **"Thema Subjects" unticked and saved** {OMP}: untick "Enable Thema
     subject categories", press "Save" and, once "Saved" shows, reload
     the page: "Enable subject metadata" is ticked, and "Enable Thema
     subject categories" under it is unticked, with no choices under it
     (Rule 10; Settings bullet 8).
   - **Control**: "Enable coverage metadata", never touched, is still
     unticked after the reload (Fields). <sup>s</sup>

6. **Add and edit a component**

   Given: Journal Manager, signed in in two browsers, on a scratch journal
   with the install's components.

   - **The list**: open Settings › Workflow › "Submission" and press the
     side tab "Components": a list titled "Article Components"
     ("Monograph Components" on a press, "Preprint Components" on a
     preprint server), with the buttons "Order", "Add a Component" and
     "Restore Defaults" above it, left to right. Its rows run from
     "Article Text" to "Other" ("Preprint Text" first on a preprint
     server; on a press from "Appendix" to "Other" [OMP3](#omp3)) (Fields).
   - **"Add a Component"**: press it: a window titled "Add a Component"
     with an empty "Name", both "File Type" boxes unticked, "File
     Metadata" at "Document", "Require with Submissions" at "No, allow new
     submissions without these files.", the note "Required fields are
     marked with an asterisk: *", and "Cancel" and "Save" (Fields).
   - **An empty "Name"**: press "Save": "This field is required." shows
     under "Name", and the window stays open (Rule 16).
   - **A malformed "Key"**: type Survey Forms in "Name" and -survey in
     "Key", and press "Save": a notice at the window's top right reads
     "The key can contain only alphanumeric characters, underscores, and
     hyphens, and must begin and end with an alphanumeric character.",
     and the window stays open. Press the notice's "×": the notice goes,
     and the window stays open (Rule 16).
   - **Added**: replace the "Key" with SURVEY and press "Save": the window
     closes, and the list gains the row "Survey Forms" [A1](#a1) (Rule
     14).
   - **A taken "Key"**: press "Add a Component", type Survey Data in
     "Name" and SURVEY in "Key", and press "Save": a notice at the
     window's top right reads "The key already exists.", and the window
     stays open. Rest the mouse on the notice for eight seconds: it is
     still there. Move the mouse off it: the notice goes, and the window
     stays open. Replace the "Key" with SURVEY-DATA and press "Save": the
     window closes, and the list gains "Survey Data" (Rule 16).
   - **The same "Key" in small letters, saved with Enter**: press "Add a
     Component", type survey in "Key", with a space before and after it,
     then Survey Notes in "Name", and press Enter with the cursor still in
     "Name": the window closes, and the list gains "Survey Notes". Open its
     "Edit" window: "Key" holds survey, without the spaces. Press "Cancel"
     (Fields; Rule 14).
   - **A name already in the list**: press "Add a Component", type Survey
     Notes in "Name", leave "Key" empty and press "Save": the window
     closes, and two rows read "Survey Notes" (Rule 14).
   - **Edited**: open the arrow at the start of the "Survey Forms" row
     and press "Edit": a window titled "Edit" shows "Survey Forms" in
     "Name" and SURVEY in "Key". Replace the name with Survey Instruments
     and press "Save": the window closes with no notice, and the row reads
     "Survey Instruments" (Rule 15).
   - **An install component**: open the "Edit" window of "Article Text"
     ("Book Manuscript", "Preprint Text"): its "Key" is shown but cannot
     be changed, and "Require with Submissions" is at "Yes, require
     submitting authors to upload one or more of these files." (Fields).
   - **"Cancel" after a change**: in the same window replace the name with
     Main Text and press "Cancel": the window closes without asking, and
     the row still reads "Article Text" (Rule 15).
   - **"Close" after a change**: open the "Edit" window of "Survey
     Instruments", replace the name with Surveys and press the window's
     "Close": it asks "The data on this form has changed. Do you wish to
     continue without saving?". Press "OK": the window closes, and the row
     still reads "Survey Instruments" (Rule 15).
   - **Control**: in the second browser, open the same list: "Survey
     Instruments" and "Survey Data" each stand once, "Survey Notes" stands
     twice, and no row reads "Survey Forms" or "Main Text" (Rules 14, 15,
     16). <sup>s</sup>

7. **Delete a component, restore the defaults and order the list**

   Given: Journal Manager, on a scratch journal with an added component
   "Field Notes" and a submission whose one file carries "Data Set"
   ("Index" on a press; on a preprint server, a galley carrying "Data
   Set"), and a throwaway Author, signed in in a second browser, with a
   draft open at its "Upload Files" step, complete but for its files,
   none uploaded yet.

   - **A delete refused**: on Settings › Workflow › "Submission" ›
     "Components", open the arrow at the start of the "Data Set" row and
     press "Delete": a window titled "Delete" asks "Are you sure you wish
     to delete this item? This action cannot be undone." with "OK" and
     "Cancel". Press "OK": a browser pop-up reads "Before this component
     can be deleted, you must associate all related submission files with
     a different component." [A23](#a23). Close the pop-up and press Escape
     [A12](#a12): the "Delete" window closes, and "Data Set" is still
     listed (Rules 17, 17a).
   - **Refused again, closed by a press beside the window**: press "Delete"
     on the "Data Set" row and "OK" once more, close the pop-up and click
     the page beside the "Delete" window [A12](#a12): the window closes,
     and "Data Set" is still listed (Rule 17a).
   - **Deleted**: open the arrow at the start of the "Transcripts" row
     ("Prospectus" on a press), press "Delete" and, in the window, "OK":
     the row leaves the list (Rule 17b).
   - **The Author's upload**: the Author reloads the draft, which opens
     on "Details", presses "Continue" and uploads a file on "Upload
     Files". On a journal and a press the file's row asks "What kind of
     file is this?": press "Other": the window "Edit {file name}" does not
     offer "Transcripts" ("Prospectus"); close it without "Save". On a
     preprint server the upload window's list of components does not offer
     "Transcripts"; choose "Data Set" there and finish the upload (Rules
     7, 17b).
   - **The Author's "Review"**: the Author presses "Continue" until
     "Review": it reads "You must upload at least one Article Text file."
     ("…one Book Manuscript file.", "…one Preprint Text file."), and
     "Submit" is disabled (Fields, "Require with Submissions"; Rule 20).
   - **The required component deleted**: the Journal Manager presses
     "Delete" on the "Article Text" row ("Book Manuscript", "Preprint
     Text") and "OK" in the window: the row leaves the list with no further
     warning [A22](#a22). The Author reloads the draft and presses
     "Continue" until "Review": the sentence about the missing file is
     gone, and "Submit" can be pressed. Leave it unpressed (Rule 17).
   - **An install component renamed**: open the "Edit" window of "Other",
     replace the name with Other Files and press "Save": the row reads
     "Other Files" (Rule 15).
   - **"Restore Defaults"**: press it: it asks "Are you sure you wish to
     restore the defaults?"; confirm it. "Transcripts" is back between
     "Research Results" and "Data Analysis" ("Prospectus" between
     "Preface" and "Table" on a press), "Article Text" ("Book Manuscript",
     "Preprint Text") is listed again, "Other Files" reads "Other" again,
     and "Field Notes" is still listed [A1](#a1) (Rules 17c, 18).
   - **Ordering cancelled**: press "Order": the rows become drag handles.
     Drag "Other" to the top of the list and press "Cancel ordering": the
     rows are back as they were, "Other" last (Rule 19).
   - **Ordering left unfinished**: press "Order" and drag "Other" to the
     top of the list. Press "Order", "Add a Component" and "Restore
     Defaults" in turn: nothing happens, and no window opens. Press the
     side tab "Metadata" and then "Components": "Other" is still the first
     row, and the rows are still drag handles. Reload the page: nothing
     asks first, and "Other" is the last row again (Rule 19a).
   - **Ordering done**: press "Order" again, drag "Other" to the top and
     press "Done": "Other" is the first row. Reload the page: "Other" is
     still first (Rule 19).
   - **"Restore Defaults" after ordering**: press "Order", drag "Field
     Notes" to the fifth place in the list and press "Done". Press "Restore
     Defaults" and confirm it: "Article Text" ("Appendix" on a press,
     "Preprint Text" on a preprint server) is the first row and "Other" the
     last, and "Field Notes" stands just before or just after "Transcripts"
     ("Glossary" on a press), the install's fifth component (Rule 18).
   - **Control**: at "The Author's upload", "Data Set" ("Index"), whose
     delete was refused, is among the components offered, and it is still
     listed at the end (Rules 17a, 17b). <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - "view your pending submissions" for a Site Administrator whose only
    role in the journal is Reader (Rule 23b)
  - a component's window left by the back arrow, Escape or a press on the
    dimmed page after a refusal shown as a notice, with no question (Rule
    16a)
  - a list of fewer than two components, with no "Order" button (Rule 19a)
- **Nothing new to test**:
  - the Editor and the Production Editor while their role keeps "Permit
    changes to Settings" (Actors row 1): the same tabs as the Journal
    Manager's in scenarios 3 to 7
  - "view your pending submissions" for a Site Administrator who holds a
    manager-level role (Rule 23b): the Dashboard's "Assigned to me", as
    for the Journal Manager in scenario 2
  - the "Contributors", "Details", "For the Editors" and "Review and
    Submit" texts on their wizard steps (Fields; Rule 7): the same path
    from box to step as "Upload Files" in scenario 3
  - {OMP} the "Thema Subjects" box ticked and kept through another tab
    of the page and back (Rule 2a): the same path as "Enable subject
    metadata" in scenario 3
  - Escape and a press on the dimmed page beside a component's window
    after a change (Rule 15): the same question as "Close" in scenario 6
- **Register carries it**:
  - A5 ("view your pending submissions" for a user with no role in the
    journal, or with none but Reader or, on a journal, Subscription
    Manager; Rule 23b)
  - A11 (the default texts' links to the address the journal was created
    at; Rule 9)
  - A1 (a new component sharing first place with the first one; Rules
    14, 18; scenarios 6 and 7 pass it)
  - A10 (a component "Name" of only spaces; Fields, "Name")
  - A15 (Escape, or a press on the dimmed page beside a component's
    window, with a "Name" or "Key" just typed; Rule 15a)
  - A12 (the "Delete" window left spinning after a refused delete; Rule
    17a; scenario 7 passes it)
  - A3 (a deleted component's key still taken; Rules 16, 17c)
  - A4 ("Multimedia" arriving with both "File Type" boxes ticked;
    Fields)
  - A7 (the "For Reviewer Suggestion" help; Fields)
  - A8 (the "Key" help; Fields)
  - A9 (a preprint server's component names in French; Fields)
  - A16 (the "Components" list ending at "Items per page"; Rule 13;
    Settings bullet 9)
  - A17 (spaces saved as a component's "Name" in another language;
    Fields, "Name")
  - A18 (a "Key" with two hyphens or underscores side by side; Fields,
    "Key")
  - A19 ("Save" after the browser's Back has shown unsaved ticks again;
    Rule 2b)
  - A20 (the components' names in a language added later; Rule 3)
  - A21 (the default texts' links after "Reload defaults" or in a language
    added later; Rule 9)
  - A22 (every component deletable, the last one included; Rule 17;
    scenario 7 passes it)
  - A23 (the refused delete asking for a change no screen offers; Rule
    17a; scenario 7 passes it)
  - A24 (a deleted component still saved from a window opened before the
    delete; Rule 17b)
  - OMP5 (a press's unticked items showing as ticked right after a save
    with "Enable subject metadata" unticked; Rule 11b)
  - OMP6 (a press's French notice line without its links; Rule 23a)
  - OJS1 (the LOCKSS and CLOCKSS pages' "Copyright" row; Cross-feature
    interactions)
- **No seed**:
  - {OPS} the "Author Screening" tab with a screening plugin's rules
    (Rule 21; Settings bullet 6): the application installs no such plugin
  - one site-wide privacy statement (Rule 27; Settings bullet 5; A6): the
    installation option is off on the installs the suites run on, and no
    scenario can switch it on
- **Owned by another feature**:
  - a manager-level role without "Permit changes to Settings", a Section
    Editor, an Author and a Reader refused the tabs (Actors row 1;
    *[Journal identity & about pages](U07-journal-identity-and-about-pages.md)*,
    scenarios 2 and 11)
  - a Site Administrator holding no manager-level role in the journal
    (Actors row 1;
    *[Journal identity & about pages](U07-journal-identity-and-about-pages.md#a1)*,
    whose register carries it as A1)
  - a manager-level role without "Permit changes to Settings" following
    an "Edit" link to the access-denied page (Rule 25;
    *[Journal identity & about pages](U07-journal-identity-and-about-pages.md)*,
    scenario 11)
  - {OPS} a Reader made an Author by opening the start screen, the link
    then opening "My Submissions" (Rule 23b;
    *[Submission wizard](U21-submission-wizard.md)*, scenario 9)
  - "Disable Submissions" ticked: "Start A New Submission" leaving the
    side menu and the start screen refusing (Rules 4a, 4b;
    *[Submission wizard](U21-submission-wizard.md)*, scenario 7)
  - "Disable Submissions" ticked: the notice above the Settings pages
    (Rule 4c;
    *[Journal identity & about pages](U07-journal-identity-and-about-pages.md)*,
    scenario 10)
  - "Disable Submissions" ticked: a draft started before still submitted
    (Rule 4e; *[Submission wizard](U21-submission-wizard.md)*, scenario 8)
  - the "For Reviewer Suggestion" text on the "Reviewer Suggestions" step
    {OJS OMP} (Rule 7;
    *[Reviewer suggestions](U31-reviewer-suggestions.md)*, scenario 1)
  - a "Metadata" item's field in the wizard and on the publication pages
    (Rule 12; *[Submission wizard](U21-submission-wizard.md)*, scenario
    17; *[Publication metadata](U40-publication-metadata.md)*, scenario 2)
  - {OMP} "Thema Subjects" ticked: what the Subjects field suggests and
    accepts on the publication pages and in the wizard (the ONIX export
    carries a book's Thema subjects either way) (Rule 12a; Settings bullet 8;
    *[Publication metadata](U40-publication-metadata.md)*, scenario 13;
    *[ONIX metadata export](U74-onix-metadata-export.md)*)
  - a component's boxes in the upload lists, in the galley upload and on
    the article page (Rule 20;
    *[Submission files](U36-submission-files.md)*, scenario 10;
    *[Galleys](U46-galleys.md)*;
    *[Article landing page & reading](U13-article-landing-page-and-reading.md)*)
  - more than one form language, one text per language (Rule 3;
    Settings bullet 2;
    *[Languages & locales](U57-languages-and-locales.md)*, scenario 5)
  - no section open to the reader (Rule 23c; Settings bullet 4;
    *[Sections](U17-sections.md)*, scenario 5)
  - a journal closed to visitors sending a signed-out visitor to the
    Login page, and back after signing in (Rule 26; Settings bullet 7;
    *[Roles configuration](U54-roles-configuration.md)*, scenario 7)
  - a journal closed to registration still offering "Register" in the
    signed-out sentence (Rule 23a;
    *[Registration & account validation](U02-registration-and-account-validation.md#a8)*,
    whose register carries it as A8)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-27 and 2027-01-01),
unreviewed unless an entry notes otherwise; the team settles them on spec
review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A7](#a7) | The help under "For Reviewer Suggestion" in Author Guidance asks about contributors, not suggested reviewers | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A8](#a8) | The "Key" help in the "Add a Component" window misspells "identifier" and calls the component a "genre" | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [A9](#a9) | In French (Canada) a preprint server's "Components" list names seven components by internal text codes | 🐞 | medium | issues (claude), 2026-10-04 — re-verified |
| [A10](#a10) | A component name of only spaces is refused with a raw text key | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A12](#a12) | A refused component delete leaves its confirmation window spinning | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A15](#a15) | A click beside the "Add a Component" window, or Escape, closes it without asking while the cursor is still in "Name" or "Key" | 🐞 | low | issues (claude), 2026-11-16 — re-verified |
| [A16](#a16) | The "Components" list stops at "Items per page" rows, with no page links and no word about the rest | 🐞 | medium | — |
| [A17](#a17) | Spaces typed as a component's French "Name" are saved, and the French list shows a row with no name | 🐞 | low | — |
| [A19](#a19) | "Disable Submissions" and "Metadata": after the browser's Back button, "Save" says "Saved" but keeps the old choices | 🐞 | low | — |
| [A21](#a21) | After "Reload defaults", or with a language added later, links in the default guidance texts open "404 Not Found" | 🐞 | low | — |
| [A23](#a23) | The refused delete asks the manager to give the files another component, which they are offered no way to do | 🐞 | low | — |
| [OJS1](#ojs1) | LOCKSS and CLOCKSS pages show the "Copyright" row only when an unrelated Copyright Notice is set | 🐞 | low | issues (claude), 2026-10-04 — re-verified |
| [OMP5](#omp5) | On a press, "Save" on "Metadata" with "Enable subject metadata" unticked shows items the press does not use as ticked until a reload | 🐞 | medium | — |
| [OMP6](#omp6) | A signed-out visitor who reads a press in French (Canada) gets the notice line without its "Login" and "Register" links | 🐞 | low | — |
| [A1](#a1) | A new component lands at the top of the list, sharing first place with the first component | ❓ | minor | — |
| [A3](#a3) | A deleted component keeps its key and can come back, though the confirmation says the delete cannot be undone | ❓ | minor | — |
| [A4](#a4) | "Multimedia" arrives with both "File Type" boxes ticked, whose sentences contradict each other | ❓ | minor | — |
| [A5](#a5) | "view your pending submissions" sends a user with no role in the journal, or none but Reader, to the access-denied page | ❓ | minor | — |
| [A6](#a6) | The "Submissions" page shows the journal's own privacy statement where the site's is configured to apply | ❓ | latent | — |
| [A11](#a11) | The default texts link to the "Submissions" page by the address the journal was created at | ❓ | latent | — |
| [A18](#a18) | A "Key" with two hyphens or underscores in a row is refused, and the message names no condition it breaks | ❓ | minor | — |
| [A20](#a20) | French added to a journal later leaves its components' names in English, though the application has French names for them | ❓ | minor | — |
| [A22](#a22) | Every component can be deleted, the last one included, and files can then be given none | ❓ | minor | — |
| [A24](#a24) | A component deleted while an upload window or the author's "Edit {file name}" stands open can still be chosen and saved there | ❓ | minor | — |
| [OMP3](#omp3) | A press has its own component list and ships "Type" metadata switched on | ✅ | — | — |
| [OMP4](#omp4) | A press can offer or require Thema subject categories ("Thema Subjects"); a journal and a preprint server cannot | ✅ | — | — |
| [OPS1](#ops1) | A preprint server's guidance has a "For Readers" box and no "For Reviewer Suggestion" box | ✅ | — | — |
| [OPS2](#ops2) | "Author Screening" appears only with a screening plugin, and none is installed | ✅ | — | — |

### All apps

<a id="a1"></a>
**A1 — A new component shares first place** · ❓ · minor.
A manager who adds a component expects it at the end of the list, as a
new section lands. It is placed at the top instead, in the same place as
the first component ("Article Text"; "Preprint Text" on a preprint
server, "Appendix" on a press), so the two show in no fixed order: the
settings list and the upload lists of one journal have been seen to put
them differently. A manager fixes it with "Order"; a component added
after that shares first place again.
Question: should a new component go last? Lean: yes; a place shared with
another component is an accident, not a choice.
Basis: probe. <sup>f-a1</sup>

<a id="a3"></a>
**A3 — A deleted component is hidden, not removed** · ❓ · minor.
"Delete" asks to confirm with "This action cannot be undone.". Yet a
deleted component of the install's list comes back with "Restore
Defaults", and any deleted component's key stays taken: a new component
given that key is refused with "The key already exists.", though no row
of the list carries it.
Question: should the confirmation say the component is hidden, and should
a deleted component's key be free again? Lean: reword the confirmation
and free the key; the hiding itself protects old files and is sound.
Basis: probe. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — "Multimedia" is both dependent and supplementary** · ❓ · minor.
On a new journal or preprint server, "Multimedia" arrives with both "File
Type" boxes ticked: its files "will not be displayed with published
content" and "will be displayed separately from the main publication
files". Only the first takes effect: a dependent component is not offered
for galleys, so no galley shows under the supplementary files for it.
Question: should "Multimedia" arrive with only the dependent box ticked?
Lean: yes; the second tick has no effect and makes the window contradict
itself.
Basis: probe. <sup>f-a4</sup>

<a id="a5"></a>
**A5 — "view your pending submissions" refuses a user with no role in the journal, or none but Reader** · ❓ · minor.
A signed-in user with no role in the journal, or with none but Reader or,
on a journal, Subscription Manager, reads "Make a new submission or view
your pending submissions." on the "Submissions" page. "view your pending
submissions" sends them to the access-denied page ("The current role does
not have access to this operation."). On a preprint server this lasts
only until they open the "Make a Submission" start screen, which makes
them an Author
([Submission wizard](U21-submission-wizard.md#ops2)).
Question: should the link be left out, or lead somewhere useful, for a
user with no submissions to view? Lean: leave it out for a user it would
refuse.
Basis: probe, 2027-01-01. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — The "Submissions" page ignores the site-wide privacy statement** · ❓ · latent.
On an installation configured for one site-wide privacy statement, a
journal's "Privacy Statement" page, which its start form links to, shows
the site's statement. The "Submissions" page shows the journal's own
statement instead, or none when the journal has none.
Question: should the "Submissions" page follow the site-wide statement
too? Lean: yes; one installation, one statement.
Basis: probe, 2027-01-01. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — The help under "For Reviewer Suggestion" in Author Guidance asks about contributors, not suggested reviewers** · 🐞 · low.
In Settings › Workflow › "Submission" › "Author Guidance", the help
under "For Reviewer Suggestion" reads "The following is shown to authors
during the reviewer suggestions step. Provide a brief explanation of
what information the author should provide about themselves, co-authors,
and any other contributors." The second sentence is copied from the
"Contributors" box. A manager expects guidance about suggesting
reviewers.
A manager who follows the help may write guidance about contributors
into the box. Authors then read that guidance on the submission form's
"Reviewer Suggestions" step, where they are asked to suggest reviewers.
Basis: probe, 2026-10-04. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — The "Key" help in the "Add a Component" window misspells "identifier" and calls the component a "genre"** · 🐞 · low.
The component window's "Key" help reads "An optional short symbolic
identifer for this genre.": "identifier" is misspelled, and "genre" is a
word the screen uses nowhere else; the screen says "component".
The fault is in the English text alone: the French, Spanish and German
helps are spelled right, though the Spanish and German ones keep the
word "genre". The translations follow the English on pkp's translation
platform.
Basis: probe, 2026-10-04. <sup>f-a8</sup>

<a id="a9"></a>
**A9 — In French (Canada) a preprint server's "Components" list names seven components by internal text codes** · 🐞 · medium.
A preprint server manager working in French (Canada) opens Settings ›
Workflow › "Soumission" and its list of file components. Seven of the
components are named by internal text codes
("##default.genres.researchInstrument##" and six more), and so is each
one in its "Modifier" (Edit) window. The codes are saved as the
components' French names when the server is created with French, and
"Restaurer les valeurs par défaut" (Restore Defaults) saves them on any
server with French among its form languages. French ticked later on
Settings › Website › "Setup" › "Languages" saves none
([A20](#a20)). A manager can replace each one on screen.
It is one symptom of the default texts stored as codes, recorded with
the others under
[Languages & locales](U57-languages-and-locales.md#a8).
Basis: probe, 2026-10-04 and 2027-01-01. <sup>f-a9</sup>
Report: refresh owed — the 3.5 drive of 2027-01-01 corrects one sentence of the Summary for the component names: "The codes are saved … when it is created with French or French is added" does not hold for them; French ticked later under "Forms" leaves their French boxes empty, and the codes come with "Restore Defaults" alone (`GenreDAO::installDefaults()` runs when the server is created and from `GenreGridHandler::restoreGenres()`; `restoreLocaleDefaults()` does not call it) (2027-01-01)

<a id="a10"></a>
**A10 — A name of only spaces is refused with a raw text key** · 🐞 · low.
A manager who saves a component whose "Name" holds only spaces expects
the empty-name message under the box. The browser's own required check
counts the spaces as filled in, and the window shows a notice at its top
right reading "##manager.setup.form.genre.nameRequired## (English)", in
French the same code with "(anglais)"; the window stays open and nothing
is saved. Shares its cause with *[Sections](U17-sections.md)* A6.
Basis: probe, 2026-10-02 and 2027-01-01. <sup>f-a10</sup>

<a id="a11"></a>
**A11 — The default texts link by the address the journal was created at** · ❓ · latent.
The default "Before you begin" and "Submission Checklist" texts link to
the "Submissions" page by its full address as it was when the journal
was created. When the installation is opened through another address,
"Submission Guidelines" on the start form and "Author Guidelines" in the
checklist still lead to the creating address.
Question: should the default texts link by an address that follows the
installation? Lean: yes; an installation that moves, or is reached by a
second address, would keep working links.
Basis: probe. <sup>f-a11</sup>

<a id="a12"></a>
**A12 — A refused delete leaves its confirmation spinning** · 🐞 · low.
A manager who deletes a component that a submission's file carries
presses "OK" in the "Delete" window. The refusal comes as a browser
pop-up; once it is closed, the "Delete" window stays open with a
spinner that never stops, as if the delete were still running, and with
"OK" and "Cancel" both grayed out, so neither can be pressed. Escape or
a press beside the window closes it. The row stays, as it should.
Basis: probe, 2026-10-02 and 2027-01-01. <sup>f-a12</sup> <sup>v12</sup>
Report: refresh owed — the 3.5 drive of 2027-01-01 found, on OJS, OMP and OPS, a second way to close the spinning window: a press on the page beside it, where "Observed" has "only Escape closes it" and the Summary and "Way round" name Escape alone; its Cause (`RemoteActionConfirmationModalHandler.remoteResponse()`, `Dialog.vue`) is not touched (2027-01-01)

<a id="a15"></a>
**A15 — A click beside the "Add a Component" window, or Escape, closes it without asking while the cursor is still in "Name" or "Key"** · 🐞 · low.
A manager types a name or a key in the "Add a Component" window (Settings
› Workflow › "Submission" › "Components") and, with the cursor still in
"Name" or "Key", clicks the dimmed page beside the window or presses
Escape. The window closes at once, without the question its back arrow
("Close") asks ("The data on this form has changed. Do you wish to
continue without saving?"). What was typed is lost, and the list has no
new row.
The next reload of the page then raises the browser's leave-page
question, though no window is open and nothing is left to lose.
Before 3.5.0-2 the click beside the window asked, as "Close" does, so
only the click is a regression. Escape with the cursor in the box has
closed such windows without asking on every version.
The same happens in every window drawn by the server's older forms,
whenever the box being typed in is the only change: among them "Create
New Role" and a role's "Edit" on Users & Roles › "Roles", the "Edit
User" and "Disable User" windows, a component's "Edit", the file windows of
Settings › Workflow › "Library", the custom block window ("Add
Block" in Settings › Website › "Plugins" › "Custom Block Manager"), and
a section's "Edit" on Settings › Journal › "Sections" (a series' on a
press), in all three apps; and, which a preprint server does not have,
"Create Review Form" and, for the click alone, a saved review form's
"Edit" ([Review setup & review forms](U29-review-setup-and-review-forms.md),
Rules 13c, 14a). All of them close through the older forms' one shared
closing step, so one change there fixes every window, for the click and
for Escape.
Basis: probe, 2026-11-16 and 2027-01-01; probe, 2026-12-29 (the section and series windows). <sup>f-a15</sup> <sup>v10</sup>
Report: refresh owed — the drive of 2026-12-29 (OJS, OMP, OPS `main`, two runs) adds a place the report's list of windows does not name, the "Edit" window of a section and of a press's series: Escape and a press beside it, the cursor still in "Section title" ("Title"), close it without the question, and the next page change raises the browser's; its Cause (`FormHandler.containerCloseHandler()`) is not touched, no class or method changed (2026-12-29); the drive of 2026-12-30 adds the static page window's "Path" and "Title" (OJS, OMP) and "Edit" of a saved custom block (OJS, OMP, OPS) ([Custom pages & blocks](U09-custom-pages-and-blocks.md) Rule 30) (2026-12-30); the 3.5 drive of 2027-01-01 (OJS, OMP, OPS) adds the component window's "Key", which the title and the Summary do not name, and takes the review forms' items out of the Summary's list (their text never counts as a change, so "Close" drops it unasked too), with a saved review form's "Edit" left in it for the click alone, Escape leaving that window open; no class or method of its Cause is touched (2027-01-01)

<a id="a16"></a>
**A16 — The "Components" list stops at "Items per page" rows, with no page links and no word about the rest** · 🐞 · medium.
A journal with more components than "Items per page" allows (Settings ›
Website › "Setup" › "Lists"; 25 on a new journal) sees only the first ones
on the "Components" tab. Nothing says that more exist, and there are no
page links. With 27 components, "HTML Stylesheet" and "Other" are missing,
though "Other" is still offered at upload. With "Items per page" at 5, a
new journal lists 5 of its 12 components (a press 5 of its 15).
A missing component cannot be edited, deleted or ordered, and after
"Order" and "Done" other rows can be the missing ones. Raising "Items per
page" brings them all back.
Basis: probe, 2027-01-01. <sup>f-a16</sup>

<a id="a17"></a>
**A17 — Spaces typed as a component's French "Name" are saved, and the French list shows a row with no name** · 🐞 · low.
On a journal with English and French among its form languages, a manager
types three spaces in the French "Name" and presses "Save". The window
closes as after any save. On the French "Components" list the row has no
name, where a French box left empty shows the English one. Only the box of
the journal's primary language is checked for spaces ([A10](#a10)).
Basis: probe, 2027-01-01. <sup>f-a17</sup>

<a id="a18"></a>
**A18 — A "Key" with two hyphens or underscores in a row is refused, and the message names no condition it breaks** · ❓ · minor.
"A--B" and "A__B" hold only letters, hyphens and underscores, and begin
and end with a letter. Yet they are refused with "The key can contain only
alphanumeric characters, underscores, and hyphens, and must begin and end
with an alphanumeric character.", every condition of which they keep.
Question: should such a key be accepted, or the message name the
condition? Lean: either; as it is, the manager cannot tell what to change.
Basis: probe, 2027-01-01. <sup>f-a18</sup>

<a id="a19"></a>
**A19 — "Disable Submissions" and "Metadata": after the browser's Back button, "Save" says "Saved" but keeps the old choices** · 🐞 · low.
A manager ticks "Disable Submissions", leaves by the side menu without
"Save" and comes back with the browser's Back button. The box shows
ticked. "Save" reads "Saved" and the box stays ticked, but the journal
goes on accepting submissions, as a reload shows: the box is unticked. The
ticks and choices on "Metadata" behave the same. In Firefox the box comes
back unticked, as it was saved. The same fault on "Site
Access Options" is
[Roles configuration A16](U54-roles-configuration.md#a16).
Basis: probe, 2027-01-01. <sup>f-a19</sup>

<a id="a20"></a>
**A20 — French added to a journal later leaves its components' names in English** · ❓ · minor.
On Settings › Website › "Setup" › "Languages", a manager ticks French under
"UI" and "Forms" on a journal that had English alone. The French
"Components" list still shows the English names, and the French "Name"
boxes are empty, though the application has French names for the
components it installs. "Restaurer les valeurs par défaut" (Restore
Defaults) brings them ("Texte de l'article", "Annexe"; on a preprint server
seven codes, [A9](#a9)), and undoes the manager's own changes to those
components too.
Question: should adding the language fill the names in? Lean: yes; it
fills in the "Author Guidance" texts.
Basis: probe, 2027-01-01. <sup>f-a20</sup>

<a id="a21"></a>
**A21 — After "Reload defaults", or with a language added later, links in the default guidance texts open "404 Not Found"** · 🐞 · low.
A Site Administrator presses "Reload defaults" on the English row of
"Website Languages" (Settings › Website › "Setup" › "Languages"). From then
on "Author Guidelines" in the checklist, on the "Submissions" page and on
the start form, and "Submission Guidelines" in the start form's "Before
you begin" text open "404 Not Found". The window that asks first, "This
will replace any locale-specific journal settings you had for this
locale", says nothing of links.
French ticked under "Forms" on a journal made in English arrives with dead
links too: both on a journal, the "Before you begin" one on a press and a
preprint server, whose French checklist is a code. A journal created with
both languages has working French links.
Basis: probe, 2027-01-01. <sup>f-a21</sup>

<a id="a22"></a>
**A22 — Every component can be deleted, the last one included, and files can then be given none** · ❓ · minor.
With no component left, an editor's upload window offers only "Select
article component" ("Select component" on a press, "Select preprint
component" on a preprint server), and no upload can start. An author's
uploaded file {OJS OMP} asks "What kind of file is this?" with the one
button "Other", whose window has nothing to choose. The submission can
still be submitted.
Question: should the last component be kept? Lean: yes.
Basis: probe, 2027-01-01. <sup>f-a22</sup>

<a id="a23"></a>
**A23 — The refused delete asks the manager to give the files another component, which they are offered no way to do** · 🐞 · low.
A manager who deletes a component that a file carries reads "Before this
component can be deleted, you must associate all related submission files
with a different component.". The component is chosen once, at upload: a
file's "Edit" window has no such box, a revision's upload shows the list
fixed at the old choice, and a galley's "Edit" and "Change File" have
none. The pop-up does not say which files they are.
Only deleting those files frees the component or, for a draft, its author
choosing another one {OJS OMP}.
Basis: probe, 2027-01-01. <sup>f-a23</sup>

<a id="a24"></a>
**A24 — A component deleted while a window stands open can still be chosen and saved there** · ❓ · minor.
An editor has the upload window (on a preprint server, a galley's) open
while a manager deletes the component "Transcripts" ("Prospectus" on a
press). The editor chooses it, and the file is saved with it, without a
word. An author {OJS OMP} who picks a deleted
component in an open "Edit {file name}" window sees it on the file's row,
but when the draft is opened again the file asks "What kind of file is
this?" anew.
Question: should the save be refused? Lean: yes.
Basis: probe, 2027-01-01. <sup>f-a24</sup>

### OJS

<a id="ojs1"></a>
**OJS1 — LOCKSS and CLOCKSS pages show the "Copyright" row only when an unrelated Copyright Notice is set** · 🐞 · low.
On a journal with LOCKSS or CLOCKSS switched on, the journal's LOCKSS
and CLOCKSS pages have a "Copyright" row that prints the journal's
License Terms (Settings › Distribution › "License"). The row appears
only while a "Copyright Notice" is saved on Settings › Workflow ›
Submission › "Author Guidance", a separate text that submitting authors
agree to.
So a journal with License Terms and no Copyright Notice gets no
"Copyright" row on either page. A journal with a Copyright Notice and no
License Terms gets a "Copyright" row with nothing in it. The Copyright
Notice's own text appears on neither page.
Preservation goes on either way. The archiving software both networks
use crawls from the page's links to the issues and reads nothing in its
table, and LOCKSS accepts the journal by the permission sentence at the
foot of the page, which is always there.
The same fault: [Archiving & preservation](U67-archiving-preservation.md#a1).
Basis: probe, 2026-10-04. <sup>f-ojs1</sup>

### OMP

<a id="omp3"></a>
**OMP3 — A press's components and "Type" default** · ✅ · intended divergence.
A press lists "Monograph Components": "Appendix", "Bibliography", "Book
Manuscript", "Chapter Manuscript", "Glossary", "Index", "Preface",
"Prospectus", "Table", "Figure", "Photo", "Illustration", "Image", "HTML
Stylesheet", "Other", with "Book Manuscript" required. A new press also
arrives with "Enable type metadata" ticked and "Do not request the type
from the author during submission." chosen. Its "Submissions" page shows
the not-accepting sentence only while "Disable Submissions" is ticked,
never for its series ([Sections](U17-sections.md#not-accepting), Rule 13c).
Basis: probe, 2027-01-01. <sup>f-omp3</sup>

<a id="omp4"></a>
**OMP4 — A press can limit subjects to Thema categories** · ✅ · intended divergence.
A press's "Metadata" tab has a "Thema Subjects" item under "Subjects"
(Fields), unticked on a new press; a journal and a preprint server have
no such item. Thema is a subject scheme for books, so only a press
offers it.
Since: 2026-12-07 (pkp/pkp-lib#9906) · Basis: probe, 2027-01-01. <sup>f-omp4</sup> <sup>v8</sup>

<a id="omp5"></a>
**OMP5 — On a press, "Save" on "Metadata" with "Enable subject metadata" unticked shows items the press does not use as ticked until a reload** · 🐞 · medium.
A new press arrives with "Enable subject metadata" unticked. A manager who
presses "Save" on "Metadata" sees "Saved", and "Disciplines", "Supporting
Agencies", "Coverage", "Rights", "Source" and "Data Availability
Statement" turn to ticked with none of their choices selected; so do
"Type" and "References" when they are unticked. "Thema Subjects" shows
under the unticked box: as saved if its own box was ticked, otherwise
ticked with no choice.
This lasts until a reload, also through another side tab and a second
"Save". The tab names fields the press does not use, and a press on such a
box unticks it where the manager meant to tick it. The saved settings are
right.
Since: 2026-12-07 · Basis: probe, 2027-01-01. <sup>f-omp5</sup> <sup>v8</sup>

<a id="omp6"></a>
**OMP6 — A signed-out visitor who reads a press in French (Canada) gets the notice line without its "Login" and "Register" links** · 🐞 · low.
On a press's French "Submissions" page a signed-out visitor reads "Vous
devez vous inscrire et ouvrir une session pour soumettre des articles en
ligne et pour vérifier le statut des soumissions courantes." with no link
in it. The English line links "Login" and "Register", as the French line
of a journal and of a preprint server does.
Basis: probe, 2027-01-01. <sup>f-omp6</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A preprint server's guidance boxes** · ✅ · intended divergence.
A preprint server's "Author Guidance" tab names its fourth step's box "For
Readers", matching its wizard, and has no "For Reviewer Suggestion" box,
since a preprint server has no reviewer suggestions. Its English
default texts speak of posting preprints and of readers rather than
editors. The French texts it gets when French is added as a form
language are written for a journal ("Merci de votre soumission à la
revue …", "l'équipe éditoriale"), as a press's are, and its French
guidelines, checklist and privacy statement are raw codes, in their
settings boxes and on the French "Submissions" page
([Languages & locales](U57-languages-and-locales.md#a8)).
Basis: probe, 2027-01-01. <sup>f-ops1</sup> <sup>v16</sup>

<a id="ops2"></a>
**OPS2 — "Author Screening" needs a plugin** · ✅ · intended divergence.
A preprint server can list screening rules on an "Author Screening" side
tab, but only rules an installed screening plugin supplies. The
application installs no such plugin, so a standard preprint server never
shows the tab; the default that authors cannot post their own preprints
([Submission wizard](U21-submission-wizard.md#ops1)) is not listed
anywhere.
Basis: probe, 2027-01-01. <sup>f-ops2</sup>

### Retired

<a id="a2"></a>
**A2 — A component the manager deleted is still offered as a media type on the "Media" page** · ✅ · retired. Not on this version.

<a id="a13"></a>
**A13 — Over an open window, a notice's "×" does nothing, or closes the submission's workflow along with the notice** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13188).

<a id="a14"></a>
**A14 — In French (Canada), a press's "Disable Submissions" help reads a raw code** · ✅ · retired. Overturned: a missing translation is no finding.

<a id="omp2"></a>
**OMP2 — On a press's public "Submissions" page, "Edit" beside "Copyright Notice" opens "Disable Submissions", not "Author Guidance"** · ✅ · retired. Fixed upstream (pkp/omp#2510, for pkp/pkp-lib#13516).

<a id="omp1"></a>
**OMP1 — A press's "Disable Submissions" help speaks of "new articles", and its "Author Guidance" labels the copyright box "Copyright notice"** · ✅ · retired. Fixed upstream (pkp/omp#2529, for pkp/pkp-lib#13646).

---

<a id="footnotes"></a>

## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2027-01-01: OJS
`1838d13871` and OMP `079b6c4f89` (both lib/ui-library `0f33b2fca9`), OPS
`807f78b9f5` (lib/ui-library `71c96fb7a6`), all three with lib/pkp
`8b5600c3fc`; `src` is identical in the two ui-library commits. Paths
without an app are the same file in the three. On that day every row,
rule and register entry was driven on this version at those commits, on
OJS, OMP and OPS, each part in two runs or more on scratch contexts, on
PostgreSQL; what was not driven, or on one app alone, says so in its
note. The kept scripts are
`lines/stable-3_5_0/shared/playwright/checks/U58-stable-3_5_0/K1/k1.js`
(the screen, "Disable Submissions", "Author Guidance"), `K2/k2.js`
("Metadata"), `K3/k3.js` (the component list and its window), `K4/k4.js`
(the "Submissions" page) and `K5/k5.js` (deleting, restoring and ordering
components) beside it. Unless a note names this version, a probe with an
earlier date was driven on the apps' development line; it stays as the
history of the claim.

<a id="fn-v1"></a>
**v1** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs
(Purpose; Rules 1 to 1d; Actors row 3), on a seeded context and on ones
made with "Create Journal", "Create Press" and "Create Server": the page's
tabs are "Submission", "Review", "Publisher Library" and "Emails" on a
journal, "Submission", "Review", "Press Library" and "Emails" on a press,
"Submission", "Preprint Server Library" and "Emails" on a preprint server.
"Submission" holds four side tabs, "Disable Submissions", "Author
Guidance", "Metadata", "Components". Each was kept by a reload and opened
by its typed address, `#submission/<tab>` and `#<tab>` alike; typed
`#submission/contributorRoles` and `#authorScreening` opened "Disable
Submissions". A reload on each side tab of "Review" (OJS, OMP) landed on
"Disable Submissions". The browser's Back went through the side tabs
pressed, each step opening the one its address names; at the last step,
the address without a fragment, "Author Guidance" stayed open, and a
reload there opened "Disable Submissions".

<a id="fn-v2"></a>
**v2** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs
(Fields, "Metadata"), on a seeded context, a scratch one and one made on
screen: the headings in the order of the Fields table and no other; ticked
on a new context only "Keywords" and "References" (both at "Ask …") and,
on a press, "Type" (at "Do not request …"); "Categories" at "No, …"; the
"Publisher ID" boxes as the Fields row names them, none ticked. The verb in
the three choices differs by item ("suggest", "provide", "disclose").

<a id="fn-v3"></a>
**v3** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs:
the one box under "Competing Interests", ticked and saved, is ticked on the
same page and after a reload, and unticked the same way; ticked, the
contributor window has a required "Competing Interests" in the wizard and
in the workflow, unticked it has none. The stored value is the word "true"
(`PKPMetadataSettingsForm`, `requireAuthorCompetingInterests`).

<a id="fn-v4"></a>
**v4** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs
(Fields, the component window): "Name", the two "File Type" boxes, "File
Metadata", "Require with Submissions", "Key", "Cancel", "Save" and the back
arrow "Close", and no "File Variants"; the window of every install
component opened and read, its "Key" filled and not changed by typing.

<a id="fn-v5"></a>
**v5** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs
(Rules 4a, 5): open, "Start A New Submission" is the last line of "Editor
Dashboard" for the manager-level roles, a Section Editor and the assistant
roles, and of "My Submissions as Author" for an Author; a user holding
Reader alone has "New Submission"; a Reviewer alone has neither. Closed,
the line is gone at the next page load and the page that saved keeps it;
the Reader's entry stays. Pressed on a journal and a press it shows the
not-accepting notice and changes no role; on a preprint server it shows
the notice and makes the Reader an Author, and the next page's side menu
has neither entry. Opened again, every entry was back.

<a id="fn-v6"></a>
**v6** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs
(Rule 7): with the author's wizard open on "Upload Files" and the start
form open, the texts a manager then saved showed on neither, nor on
"Contributors" reached with "Continue", nor back on "Upload Files" or
"Details". A reload, from "Upload Files" and from "Contributors", opened
"Details", and every step then showed the new text. Every box saved empty
took its text, its part or its confirmation away (Rule 8).

<a id="fn-v7"></a>
**v7** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs
(Rules 10, 11): every item, ticked, chosen at its last choice, unticked and
ticked again, stood at "Do not request …"; no item came or went with
another's box but a press's "Thema Subjects" with "Enable subject
metadata". Saved with every item at "Require …", at "Ask …", at "Do not
request …", in a mixed set and unticked, the tab showed after a reload what
was saved. On a press the same page after the "Save" did not: note
f-omp5.

<a id="fn-v8"></a>
**v8** — Live-probed 2027-01-01 on `stable-3_5_0`, a press, two runs, a
journal and a preprint server as controls. (1) "Enable Thema subject
categories" ticked stood at "Allow free-text …"; "Only allow …" chosen,
unticked and ticked, at "Allow free-text …" again. (2) With "Only allow …",
"Allow free-text …" or the box unticked saved, unticking "Enable subject
metadata" hid the item and ticking it showed it as it was, before a "Save"
and after a "Save" and a reload; right after the "Save" it showed under the
unticked box: note f-omp5. (3) In the wizard's and the publication's
Subjects field, box unticked: "history" and "FJH" offered no category;
"Allow free-text …": the typed text first, then categories, both kept;
"Only allow …": categories alone, and free text made no subject. (4) The
ONIX file of the same book carried its Thema subject in all three states
and never its free-text subjects. The controls, "Enable subject metadata"
ticked, show no "Thema Subjects".

<a id="fn-v9"></a>
**v9** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs
(Rule 12), every item at "Require …", "Ask …", "Do not request …" and
unticked: at "Ask …" the field is in the wizard and, left empty, the draft
submits; at "Require …" each empty field is flagged on "Review" with "This
field is required." and "Submit" cannot be pressed; at "Do not request …"
the field is on the publication pages alone; unticked, in neither place. On
the submitted work, keywords, subjects and the data availability statement
at "Require …" were each emptied and saved, and empty after a reload.

<a id="fn-v10"></a>
**v10** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs
(Rules 15, 15a), in "Add a Component" and in "Edit". Nothing changed: every
way out closes at once. "Name" changed and left with Tab, a "File Type" box
ticked, another "File Metadata" chosen: the back arrow, Escape and a press
on the dimmed page ask, "OK" closes with nothing saved, "Cancel" keeps the
window and what was typed; the window's "Cancel" never asks; a reload or
another address with the window open raises the browser's question. "Name"
or "Key" typed with the cursor still in it: the back arrow asks; Escape
and the dimmed page close with no question, the list as before, and the
next reload raises the browser's question; a reload with the window still
open raises none. A box ticked first and "Name" typed after it, the cursor
in it: Escape and the dimmed page ask.

<a id="fn-v11"></a>
**v11** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs
(Rules 16, 16a), in "Add a Component" and in "Edit": the empty "Name"
flagged under its box, nothing sent; "-bad", a taken key and a "Name" of
three spaces each as a notice at the window's top right, gone by itself
after 5.0 to 5.2 seconds, still up after 8 seconds with the mouse resting
on it and gone once the mouse left; the "×" removes the notice and the
window stays. After the notice the back arrow, Escape and the dimmed page
close with no question; with a box ticked after the refusal they ask; with
"Name" typed after it and the cursor still in it ("Add a Component"
alone), the back arrow asks, Escape and the dimmed page do not, and the
browser asks at the next reload after those two. A corrected key saved with
no old message, then or on the next page.

<a id="fn-v12"></a>
**v12** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs
(Rule 17a), a file carrying "Data Set" (a press "Index"; a preprint server a
galley): after the pop-up was closed the spinner was still turning 15
seconds later; "OK" and "Cancel" are disabled, and a press on either, or
Enter, does nothing; Escape closes the window, and so does a press beside
it; a reload ends it too and asks nothing. The row was there each time. The
refusal is the same for a file of a draft, of a declined submission and for
the main component. `Dialog.vue` disables every button while it loads, and
nothing ends the loading after the refusal.

<a id="fn-v13"></a>
**v13** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs
(Rule 17b): after "Transcripts" and "Multimedia" (a press "Prospectus" and
"HTML Stylesheet") and an added component were deleted, none was offered in
an editor's upload window, in the author's "Edit {file name}" window for a
draft's file (OJS, OMP), in the galley upload (OJS, OPS) or in "Upload a
Dependent File"; all the install's were back after "Restore Defaults". An
editor's "Edit" window of a stored file has no component box at all. The
workflow's publication menu has no entry "Media".

<a id="fn-v14"></a>
**v14** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs:
the context's address followed by `/api/v1/genres` answered 404, "The
requested URL was not recognized.", signed out, to every role of the roster
and to the Site Administrator with and without a role in the context.
Control: `/api/v1/contexts/0` answered in other words.

<a id="fn-v15"></a>
**v15** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs
(Settings bullet 1): "Permit changes to Settings" ticked on every
manager-level role, on a seeded context and on one made on screen, and
unticked on a role created at that level. Unticked: no "Settings" in the
side menu, and the access-denied page at the typed address and from each
"Edit" link of the "Submissions" page; ticked again, all back. In the
window of the signed-in manager's only such role the box is ticked and
grayed out, and "OK" saved it unticked; with two such roles both can be
changed, and the second grays out once the first is unticked.

<a id="fn-v16"></a>
**v16** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs
(Rule 24), the "Submissions" page in French (Canada), signed out, on
contexts made with both languages, on ones made in English with French
ticked under "Forms" later, and on a seeded one: a preprint server shows
`##default.contextSettings.authorGuidelines##`, `…checklist##` and
`…privacyStatement##` under the three headings, a press the first two and
a French privacy statement, a journal French texts throughout. The same
codes stand in the settings boxes. With French ticked under "UI" alone the
French page shows the English texts under French headings. The missing
translations themselves are no finding.

<a id="fn-a"></a>
**a** — The screen: `lib/pkp/templates/management/workflow.tpl`, which no
app overrides. Outer tab `submission` (`manager.publication.submissionStage`
"Submission"); side tabs, in order, `disableSubmissions`
(`manager.setup.disableSubmissions`), `instructions`
(`manager.setup.workflow.guidance` "Author Guidance"), `metadata`
(`submission.informationCenter.metadata` "Metadata"), `components`
(`grid.genres.title.short` "Components", in each app's `manager.po`), then
the hook
`Template::Settings::workflow::submission` (OPS: note i). Page heading
`manager.workflow.title` "Workflow Settings". Handler
`PKP\pages\management\ManagementHandler::workflow()` builds
`PKPDisableSubmissionsForm`, `APP\components\forms\context\MetadataSettingsForm`
and `SubmissionGuidanceSettings`. Subclass chain (multi-app rule 8): OJS
`APP\pages\management\SettingsHandler::workflow()` calls the parent, adds
review-form support, registers the two form classes for the template and
displays; OMP's does the same without the registrations; OPS's adds the
screening hook (note i) and displays. The page is mounted in the Vue
settings container `SettingsPage.vue`. Live-probed 2026-09-27 (Rule 1), two runs on OJS and
one each on OMP and OPS, read 2.5 s after the reload: a reload on
`…/workflow#submission/<tab>` kept the pressed side tab open; a
reload on a side tab of "Review" (`#reviewerGuidance`, OJS and OMP) landed
on "Submission" › "Disable Submissions". Live-probed 2026-09-29 (Rules 1a,
1b), two runs on each app, the Journal Manager on all three and the
Editor on a journal and a press: a pressed side tab writes the one-part
`…/workflow#<tab>` (for example `#metadata`), which a reload keeps; a typed
`#submission/<tab>` or `#<tab>` opens that side tab and is rewritten to
`#<tab>` on landing; pressing "Review" (a preprint server's "Preprint
Server Library") writes `#review` (`#library`), and pressing "Submission"
writes `#submission`, which shows the side tab last open but reopens on
"Disable Submissions" after a reload; a side tab pressed after that round
trip (`#components`) survived the reload.

<a id="fn-b"></a>
**b** — Access: `ManagementHandler` assigns the settings ops to
`ROLE_ID_MANAGER` and `ROLE_ID_SITE_ADMIN` behind `CanAccessSettingsPolicy`
(the "Permit changes to Settings" flag of the role); the three forms save
through the context API (`PUT contexts/{id}`), which checks the same.
`GenreGridHandler` extends `PKP\controllers\grid\settings\SetupGridHandler`,
whose `authorize()` adds `ContextAccessPolicy` and `CanAccessSettingsPolicy`;
its role assignment gives `fetchGrid`, `fetchRow`, `addGenre`, `editGenre`,
`updateGenre`, `deleteGenre`, `restoreGenres` and `saveSequence` to
`ROLE_ID_MANAGER` and `ROLE_ID_SITE_ADMIN`. The base's own op `uploadImage`
serves the series window's cover upload (the Sections spec) and no
component window. Who opens the Settings pages, and the access-denied
page, are the Journal identity spec's (its settings-access passage, probed
there). Live-probed 2027-01-01, all three apps (Actors rows 1, 2): each
manager-level role, and `admin` enrolled as manager, saved the three forms
and added, deleted, ordered and restored components; Section Editor,
assistant, Reviewer, Author, Reader and, on OJS, Subscription Manager got
the access-denied page, and a signed-out visitor the Login page. `admin`
holding Reader alone was offered "Settings": on OJS the page opened under a
window "Error" with the access-denied sentence, and each tab saved after
its "OK"; on OMP and OPS the access-denied page. Settings bullet 1: each app's `registry/userGroups.xml` gives
every manager-level group `permitSettings="true"` (OJS and OMP three, OPS
the Preprint Server Manager alone); the role window is the Roles
configuration spec's.

<a id="fn-c"></a>
**c** — "Disable Submissions": `PKPDisableSubmissionsForm`
(`FieldOptions('disableSubmissions')`, label and single option
`manager.setup.disableSubmissions`, description
`manager.setup.disableSubmissions.description` with `url` =
`management/settings/context#sections`; each app's `manager.po` words the
description). Context schema
`disableSubmissions`, boolean, default false. Consumers:
`PKPTemplateManager` adds `dashboard.startNewSubmission` "Start A New
Submission" as the last line of the `dashboards` group, or of
`mySubmissions` when the first has none, only when `!disableSubmissions`,
computed at page load; the "New Submission" entry of a user whose one role
is Reader does not test the setting (Rule 4a; td1; v5);
`templates/submission/start.tpl` and `PKPSubmissionController::add()`
(Rule 4b; the wizard spec's note b); the notice
`manager.setup.disableSubmissions.notAccepting` in OJS `context.tpl` and in
`website.tpl`, `workflow.tpl`, `distribution.tpl` (Rule 4c);
`frontend/pages/submissions.tpl` (note j); the legacy
`PKPSubmissionsListPanel`'s `allowSubmissions`, which no page of the
application uses with an add button (the wizard spec, note a). The "Make a Submission"
block's template links to `about/submissions` whatever the setting
(Rule 4f). Live-probed 2026-09-27 (Rules 4f, 22): on a new journal or
press the block plugin is off and Settings › Website › "Appearance" ›
"Sidebar" does not offer it until it is switched on; switched on and
placed, it read "Make a Submission" and landed on "Submissions", with
submissions open and disabled; a preprint server's "Sidebar" offers only
"Web Feed Plugin" and "Language Toggle Block", and its plugin list has no
such block. Each landing on Settings › Website met the Plugin Gallery's
known server error ([Plugins management](U62-plugins-management.md#a1)). Each app's `context.tpl` carries the tab id `sections` (OMP
labelled `series.series` "Series"), the help link's anchor (Rule 6).
Save: the form component posts its own fields and shows "Saving" /
"Saved"; the Settings pages have no leave-page guard (the Journal identity
spec, note m). Seen live: 2026-08-25, all three apps, the side menu entry
gone and the start screen's notice with the box ticked, both back once
unticked (the wizard spec's note b); 2026-09-23, the side menu entry gone
while submissions are disabled (the Journal identity spec's claim check);
2026-09-23, text typed on "Author Guidance" and on the press's and
server's settings forms dropped on leaving the page with nothing asking
(the Submission files claim check), as the Journal identity spec's note
td7 records for every Settings page. Live-probed 2026-09-29 (Rules 2a,
2b), two runs on each app, the Journal Manager on all three and the
Editor on a journal and a press (the Editor unticking and choosing back
on values the manager had saved): on "Metadata", the Keywords and
"Categories" choices changed, two "Publisher ID" boxes and "Enable
coverage metadata" ticked, and on "Disable Submissions" its box ticked,
nothing saved. Every change stayed through "Components" and back and
through the page's second tab ("Review", "Preprint Server Library") and
back; leaving by "Settings" › "Distribution" and returning, and a
reload, showed the stored values, with no `beforeunload`, confirm or
alert in any of the four ways out. "Save" then sent `PUT contexts/{id}`
(200) and the values showed on the page and after a reload. On this
version the Submission files spec's drive of 2026-12-30 left "Author
Guidance" with a changed text: nothing asked and the text was dropped (kept
script `lines/stable-3_5_0/shared/playwright/checks/U36-stable-3_5_0/K5/k5.js`).
Live-probed 2027-01-01 on this version, all three apps, two runs (Rules 2
to 6): each "Save" sent its own tab's fields alone; text typed in "Author
Guidance", the cursor still in the box and out of it, and every box and
choice stayed through the side tabs and through the page's other tabs and
back; the side menu and a reload dropped them with nothing asked. The
browser's Back: note f-a19. Rules 4b to 4f and 6 as written.

<a id="fn-d"></a>
**d** — "Author Guidance":
`PKP\components\forms\submission\SubmissionGuidanceSettings` (id
`submissionGuidanceSettings`), `FieldRichTextarea`s, all `isMultilingual`,
in order: `authorGuidelines` (`manager.setup.authorGuidelines`, help
`manager.setup.authorGuidelines.description` with the about/submissions
url), `beginSubmissionHelp` (`submission.wizard.beforeStart`),
`submissionChecklist` (`manager.setup.submissionPreparationChecklist`),
`uploadFilesHelp` (`submission.upload.uploadFiles`), `contributorsHelp`
(`publication.contributors`), `detailsHelp` (`common.details`),
`forTheEditorsHelp` (`submission.forTheEditors`, OPS "For Readers"),
`reviewHelp` (`submission.reviewAndSubmit`), `copyrightNotice`
(`manager.setup.copyrightNotice` "Copyright Notice"),
and `reviewerSuggestionsHelp` (`submission.forReviewerSuggestion`) added by
`addReviewSuggestionGuidanceDetail()` only when the context schema has
`reviewerSuggestionEnabled` (OJS and OMP `schemas/context.json`; OPS
lacks it). Defaults: each prop's `defaultLocaleKey` in the context schema
(`default.contextSettings.authorGuidelines`,
`default.submission.step.beforeYouBegin`,
`default.contextSettings.checklist`, `default.submission.step.uploadFiles`,
`…contributors`, `…details`, `…forTheEditors`, `…review`,
`…reviewerSuggestions`), none for `copyrightNotice`; filled at context
creation by `PKPContextService::add()` with `submissionGuidelinesUrl` (the
context's about/submissions address) and `contextName`; OMP's and OPS's
`default.po` word their own guidelines and checklist, and OPS its
before-you-begin, upload, contributors, for-readers and review texts.
Consumers: `StartSubmission` adds "Before you begin" and the checklist
confirmation only when their text is not empty;
`PKPSubmissionHandler::getSteps()` reads the step texts; `ConfirmSubmission`
adds the copyright confirmation only when `copyrightNotice` is not empty;
the Submissions page, note j. A language added under "Forms" gets its
default texts through `PKPContextService::restoreLocaleDefaults()` (the
Languages spec). Seen live: 2026-09-06, OJS and OMP, "For Reviewer
Suggestion" the last box with its default text, and a custom text shown
on the next wizard visit (the Reviewer suggestions spec, note t15);
2026-09-23, all three apps, the "Upload Files" default verbatim and a
custom text in the author's step (the Submission files spec, note z).
Live-probed 2026-09-27, all three apps, scratch contexts: the "Copyright
Notice" help's "submissions" links to `about/submissions`; with French
ticked under "Forms" the form showed one "French" button under its tab
and each box a line "2/2 languages completed" ("0/2" under the empty
"Copyright Notice"), and the component window's `name[fr_CA]` box showed
while `name[en]` was focused (Rule 3); texts saved while the author's
start form or wizard was open did not show on that page nor on the steps
reached with "Continue", and showed after a reload (Rule 7, two runs);
the defaults' "Submission Guidelines" link carries `target="_blank"` and
opened a new tab, the checklist's "Author Guidelines" link opened in the
same tab (Rule 9). A11: the seeded contexts' default links read
`http://127.0.0.1:<port>/index.php/publicknowledge/about/submissions`,
the address the install was built through, also when the journal was
opened through a second address of the same installation; a scratch
context created through that second address links to it.

<a id="fn-e"></a>
**e** — "Metadata": `PKP\components\forms\context\PKPMetadataSettingsForm`,
fields in the order of Fields; every "Enable … metadata" item is a
`FieldMetadataSetting` with `options` (the box, value `enable`) and
`submissionOptions` (`enable` "Do not request…", `request` "Ask…",
`require` "Require…"). ui-library `FieldMetadataSetting.vue`: the choices
render `v-if="isEnabled"`, and the `isEnabled` watcher sets the value to
`enabledOnlyValue` (the "Do not request" choice) on a tick and to the
disabled value on an untick, so a re-tick starts at "Do not request"
(td2). No field of the shared form has a `showWhen`.
`requireAuthorCompetingInterests` (v3)
and `submitWithCategories` are plain options. App subclasses (rule 8):
OJS `MetadataSettingsForm` adds `enablePublisherId` (publication, galley,
issue, issueGalley); OMP adds `enablePublisherId`
(publication, chapter, representation, file) and, after `subjects`,
`thema` (`FieldMetadataSetting(Thema::SETTING)`, `showWhen: 'subjects'`;
box `enable` "Enable Thema subject categories"; `submissionOptions`
`enable` "Allow free-text…" and `require` "Only allow…"; value
`$context->getData('thema') ?: METADATA_DISABLE`); OPS `enablePublisherId`
(publication, galley). OMP `schemas/context.json` `thema` is nullable
`in:0,enable,require` with no default, so a new press has no row and
reads as off. ui-library `Form.submitValues` posts every field, shown
or not, so a hidden Thema choice is saved again as it stands (Rule
11a); the `isEnabled` watcher runs only on a tick of the Thema box
itself, so hiding the item under an unticked "Enable subject metadata"
leaves its value alone. Defaults: the context schema gives `keywords`
and `citations` the default `request`, OMP's schema gives `type`
the default `enable` (td3); the other items have none and read as
unticked; `submitWithCategories` defaults to false. Seen live: keywords
and references asked at install on the seeded contexts of the
three apps (2026-09-07; seed facts). Each item's
effect is described in the Settings section of the spec its Fields row
names. On this version: notes v2, v3, v7 to v9.

<a id="fn-f"></a>
**f** — "Components": `PKP\controllers\grid\settings\genre\GenreGridHandler`
(no app subclass): title `grid.genres.title` ("Article Components",
"Monograph Components", "Preprint Components" in each app's `manager.po`);
one column `name` (`common.name`, the localized name with the primary
language as fallback); grid actions `addGenre` (`grid.action.addGenre`
"Add a Component", a window of the same title) and `restoreGenres` (note
g); `initFeatures()` → `OrderGridItemsFeature` ("Order",
`grid.action.order`, shown with two rows or more; finish controls "Done"
`common.done` and "Cancel ordering" `grid.action.cancelOrdering`;
`saveSequence`); `loadData()` → `GenreDAO::getEnabledByContextId()` ordered
by `seq`. `GenreGridRow`: `editGenre` (`grid.action.edit`, window titled
"Edit") and `deleteGenre` (note h); the row toggle's screen-reader text
`grid.settings` "Settings" (`gridRow.tpl`). `GenreForm` with
`genreForm.tpl`: `name` multilingual, `maxlength="80"`, `required` (the
client check shows `validator.required` "This field is required."; the
server's `FormValidatorLocale` names the key
`manager.setup.form.genre.nameRequired`, which no locale file of this
version defines, td4); `dependent` and `supplementary` under
`manager.setup.genres.label` "File Type"; `category` select under
`manager.setup.genres.metatadata` (Document 1, Artwork 2, Supplementary
Content 3); `required` radios; `key` `maxlength="30"`, `readonly` when
`Genre::isDefault()` (the key is one of the app's `registry/genres.xml`
keys). Key checks: `manager.setup.genres.key.exists` through
`GenreDAO::keyExists()`, which counts every row of the context, enabled or
not (A3); `manager.setup.genres.key.alphaNumeric`,
`/^[a-z0-9]+([\-_][a-z0-9]+)*$/i`. `execute()` inserts a new row through
`GenreDAO::insertObject()`, which stores an unset sequence as 0, the first
install component's sequence (A1). The window's close asks
`form.dataHasChanged`; its "Cancel" was seen to close without asking
(td13). Defaults: `registry/genres.xml` per app,
installed in file order; OMP's lists `OTHER` twice, so its one "Other"
ends last. Seen live: 2026-09-23, all three apps, the list titles, the
install components in the order given, their boxes and "File Metadata",
and each other end on a scratch journal (the Submission files spec, note
z); 2026-09-24, "Multimedia" with the supplementary box ticked on a
scratch context of each app; 2026-09-25,
OJS and OPS, the supplementary box ticked on the nine components listed,
the dependent box on "Multimedia", "Image" and "HTML Stylesheet", "Close"
after a change asking "The data on this form has changed. Do you wish to
continue without saving?", and "Save" closing the window with no notice
(the Article landing page spec's claim check). Live-probed 2026-09-27,
all three apps (Fields): the buttons stand, in page order, "Order", "Add a
Component", "Restore Defaults"; the "Name" column heading exists for
screen readers only (no header row is drawn); the "Key" refusals show as
a floating notice at the window's top right with a "×" (Rule 16), and a
31st character typed in "Key" is not taken. Where each setting takes
effect: the specs named in Rule 20, each with its own evidence.

<a id="fn-g"></a>
**g** — "Restore Defaults": `GenreGridHandler::restoreGenres()` (CSRF
checked) → `GenreDAO::installDefaults($contextId,
$context->getSupportedFormLocales())`. For each entry of
`registry/genres.xml` the row with that key, enabled or not, is updated
and re-enabled with the entry's category, boxes, `required`,
names in every form language and sequence 0, 1, 2… in file order; an entry
without a row is inserted. Rows whose key the registry does not list are
not touched and keep their sequence; one added from the list holds 0,
the first install component's, and so shares first place (A1, td7).
Confirmation `grid.action.restoreDefaults.confirm` through
`RemoteActionConfirmationModal`.

<a id="fn-h"></a>
**h** — Delete: `GenreGridHandler::deleteGenre()`: CSRF; a count of
submission files carrying the component
(`Repo::submissionFile()->getCollector()->filterByGenreIds()`) above zero
answers `manager.genres.alertDelete` and deletes nothing (td6); otherwise
`GenreDAO::deleteObject()` → `deleteById()`, which sets `enabled = 0` and
keeps the row. Confirmation `common.confirmDelete`, in a window titled
"Delete" whose buttons read "OK" and "Cancel" (live-probed 2026-09-27,
all three apps: "Cancel" left the row, "OK" removed it at once with no
notice); the refusal `manager.genres.alertDelete` shows as a browser
alert (A12). The upload lists read enabled components
only (`getEnabledByContextId()` and the dependence and supplementary
getters filter `enabled = 1`). Seen live 2026-09-23, all three apps: a deleted
component gone from the upload lists (the Submission files spec, note z).

<a id="fn-i"></a>
**i** — OPS: `APP\pages\management\SettingsHandler::workflow()` adds a
callback on `Template::Settings::workflow::submission` that calls
`Settings::Workflow::listScreeningPlugins` and, when no rule comes back,
adds nothing; otherwise it appends `<tab id="authorScreening">` labelled
`manager.setup.authorScreening` "Author Screening" with a `pkpTable` of one
row per rule. No plugin, class or template in the OPS checkout registers
`Settings::Workflow::listScreeningPlugins` (grep of the whole tree,
2027-01-01), so the tab renders on no standard install; recorded as a
dead-on-standard-install candidate in the campaign's unassigned list. The
posting default is `Publication::canAuthorPublish` in OPS
`APP\publication\Repository`.

<a id="fn-j"></a>
**j** — The "Submissions" page: `PKP\pages\about\AboutContextHandler::submissions()`
assigns `submissionChecklist` (the context's localized checklist) and
`sections` (the section collector with `excludeEditorOnly(!$canSubmitAll)`);
OJS `APP\pages\about\AboutHandler` extends it (adding only
`subscriptions`), OMP and OPS use it directly. Template
`lib/pkp/templates/frontend/pages/submissions.tpl`: breadcrumb and heading
`about.submissions`; `.cmp_notification` printing `author.submit.notAccepting`
when `$sections|@count == 0` or `disableSubmissions`, otherwise, signed in,
`about.onlineSubmissions.submissionActions` ("{$newSubmission} or
{$viewSubmissions}.", links to page `submission` and page `submissions`),
signed out `about.onlineSubmissions.registrationRequired` (links to
`login` and `user/register`); then `authorGuidelines`
(`about.authorGuidelines`), `submissionChecklist`
(`about.submissionPreparationChecklist`), `$submissionChecklistAfterContent`
(the section policies: the OJS and OPS overrides capture them and include
the core template), `copyrightNotice` (`about.copyrightNotice`) and
`privacyStatement` (`about.privacyStatement`), each behind a non-empty
`getLocalizedData()`. OMP overrides the whole template: the notice checks
`disableSubmissions` alone. The page reads the context's
`privacyStatement` only; the
installation option `sitewide_privacy_statement` (`config.inc.php`,
`[general]`) is read by `AboutSiteHandler` (the privacy page),
`StartSubmission` and `RegistrationForm` and not here (A6). Seen live:
2026-09-25, OJS and OPS, with "Disable Submissions" ticked a visitor, an
Author and the manager read the not-accepting sentence, and a press whose
only series was closed to authors still invited (the Sections spec, note
td12). Live-probed 2026-09-27, all three apps: the header's "About" ›
"Submissions", the typed address and (OJS, OMP) the switched-on "Make a
Submission" block opened the page (Rule 22); signed in, each section
block ends in "Make a new submission to the Articles section." ("…
Preprints section."), the name a link to `…/submission?sectionId={id}`;
on a journal with "Users must be registered and log in to view the
journal site." ticked, the typed address signed out landed on
`login?source=…/about/submissions`, and signing in there returned to the
"Submissions" page (Rule 26, one run per app); the box reads "… the press
site." on a press and "… the server site." on a preprint server (Settings
bullet 7). The signed-out sentence does not consult `disableUserReg`
(Rule 23a): live-probed 2026-10-12, all three apps, two runs each (the
registration spec's drift sweep, its note f-a8), on a scratch journal set
to "The Journal Manager will register all user accounts…" the header read
"Login" alone while the page, signed out, read "Login or Register to make
a submission.", and its "Register" opened `{context}/user/register`
reading "This journal is currently not accepting user registrations."
("This press…" / "This server…") with no form. On this version: note
td19.

<a id="fn-k"></a>
**k** — Links: "view your pending submissions" opens page `submissions`
(`lib/pkp/pages/submissions/index.php`) → `DashboardHandler::index()` →
`PKPPageRouter::redirectHome()`: manager, site administrator, sub-editor or
assistant → `dashboard/editorial`; reviewer → `dashboard/reviewAssignments`;
author → `dashboard/mySubmissions`. `DashboardHandler` assigns `index` to
site administrator, manager, sub-editor, author, reviewer and assistant
only, so a Reader-only user is refused before the redirect (A5, td9).
"Edit": `frontend/components/editLink.tpl`, printed only when
`ROLE_ID_MANAGER` is among the user's roles in the journal; screen-reader
text `help.goToEditPage`. Anchors: `management/settings/workflow#submission/instructions`
under the guidelines, the checklist and the copyright notice, on a press
too (td10);
`management/settings/website#setup/privacy` under the
privacy statement. Seen live 2026-09-23 as the manager, all three apps:
the guidelines and checklist links opened "Author Guidance", the privacy
link "Privacy Statement"; a manager-level role without Settings access
landed on the access-denied page (the navigation-menus claim check).
Live-probed 2026-09-27 (Rule 25), all three apps, three runs: the section blocks
carried no "Edit" for any account, the manager's included.

<a id="fn-l"></a>
**l** — No app of this version has an `api/v1/genres` directory, and
lib/pkp `api/v1` has no `genres` controller; an address without an
`index.php` under `api/v1` is answered by `APIRouter` with 404
`api.404.endpointNotFound`. The component lists of the screens are built on
the server (`GenreDAO::getEnabledByContextId()`), not read through the
interface.

<a id="fn-m"></a>
**m** — No mail, notification, task or event-log call in
`ManagementHandler`, the three form classes, `PKPContextService::edit()`
(hooks only), `GenreGridHandler`, `GenreForm` or `GenreDAO` (read
2027-01-01).

<a id="fn-n"></a>
**n** — No screen on a standard install shows the tab: the application
installs no screening plugin (note i), so the installed end is read from
the code.

<a id="fn-s"></a>
**s** — Where each scenario runs: scenario 1 on the seeded context
`publicknowledge`, signed out, with no account; scenarios 2 to 7 each on
a scratch context from `POST scenarios/context`, with throwaway `users[]`
(passwords per the users reference): scenario 2 one account per role key,
`manager`, `sectionEditor` (Section editor; Series editor, Moderator),
`funding` (Funding Coordinator; OPS `editorialBoardMember`), `author`,
`externalReviewer` (OJS, OMP), one account with both `author` and
`externalReviewer` (OJS, OMP), and `reader`; scenarios 3 to 7 a
`manager`, plus an `author` in scenarios 3, 4 and 7 and, on OPS, a
`reader` in scenario 4. The settings are
changed on the tabs themselves, the feature under test; the context is
created with none of them set but scenario 7's added component.
Scenario 5's bullets badged {OMP} run in the OMP suite alone, on a
scratch press made without `metadata.thema` (a new press has no `thema`
setting, which reads as unticked, note e); its "Thema Subjects" bullet
runs in all three, asserting the item's absence on OJS and OPS. Each
saved Thema state is read after a reload, never right after a "Save"
with "Enable subject metadata" unticked (OMP5). Drafts at "Upload Files"
(scenarios 3, 7): `POST scenarios/submission` with `submitted: false` and
no files; the wizard opens it on "Details", after a reload too, and the
step rail or "Continue" leads to "Upload Files". Scenario 6's small-letter
"Key" beside "SURVEY" rests on the database telling capitals apart, which
PostgreSQL does (note td18). Scenario 7: the file carrying the component
from the submission scenario's `files[]` with `genre` "Data Set" (OJS) or
"Index" (OMP), or `galleys[]` with `genre` "Data Set" (OPS), and no other
file on that submission: one carrying "Article Text" ("Book Manuscript",
"Preprint Text") would have that component's delete refused too (Rule
17a). "Field Notes" comes from the context's `components` key; the last
"Restore Defaults" reads the install's fifth component, "Transcripts" ("Glossary" on
a press), whose number "Field Notes" then shares (note td7). Scenario 4's block
{OJS OMP}: `plugins: {makesubmissionblockplugin: {enabled: true}}` with
`sidebar: ['makesubmissionblockplugin']`. The components' address in the
programming interface (scenario 2), `{journal}/api/v1/genres`, answers 404
to everyone (notes l, v14). On a preprint server opening the start screen
makes the visitor an Author (Rule 23b), so scenario 2 opens it only as the
Author and the Reviewer, scenario 4 as its throwaway Reader, whose side
menu is the reading, and no scenario opens it with a roster account there.
No scenario needs the mail catcher (Side effects). The section block of
scenarios 1 to 3 {OJS OPS} is the install's first section, "Articles"
("Preprints"), whose policy reads "Section default policy", on
`publicknowledge` (seed facts; OJS `REV` has none) and on a scratch
context made without `sections[]` (the Sections spec's note n, live-probed
2026-09-25); seen on `publicknowledge` live 2026-09-27, all three apps
(a press shows no section block).

<a id="fn-td1"></a>
**td1** — Live-probed 2026-09-27 (Rules 4a, 5), all three apps, scratch
contexts: after "Save" with the box ticked, the page that saved still
listed "Start A New Submission" and the Dashboard, the next page load,
did not; after unticking and saving, the saving page still lacked it and
still showed the notice until a new load, and the Dashboard listed it
again.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-09-27 (Rule 10), all three apps, scratch
contexts: ticking "Enable subject metadata" showed the three choices with
"Do not request subjects from the author during submission." selected;
after "Require the author to provide subjects before accepting their
submission.", an untick (the choices gone) and a re-tick, "Do not
request…" was selected again; "Save" ("Saving", "Saved") and a reload
showed the box ticked at "Do not request…", and "Ask…" saved read "Ask…"
after a reload.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-09-27 (Fields, "Type"): on a new scratch
press and on the seeded press "Enable type metadata" was ticked with "Do
not request the type from the author during submission." selected; on a
new scratch journal and preprint server, and on the seeded ones, it was
unticked.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-09-27 (Fields, "Name"), all three apps: an
empty "Name" saved kept the window open with "This field is required."
directly under the box; 81 characters typed left 80 in the box. A name
of only spaces: A10.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-09-27 (Rule 16; A3), all three apps, scratch
contexts: "Probe Component" with "Key" "PROBE-1" saved, was deleted, and
a new component with "PROBE-1" was then refused with "The key already
exists." though no row carried it; "-bad" was refused with the
alphanumeric message, and the main component's key ("SUBMISSION", on a
press "MANUSCRIPT") with "The key already exists.".

<a id="fn-td6"></a>
**td6** — Live-probed 2026-09-27 (Rule 17a; A12), on the development line, two runs per app, on
a scratch context whose submission carried "Data Set" (a press "Index";
a preprint server a "Data Set" galley): "OK" in the "Delete" window
brought a browser alert with the refusal; after it was closed the window
stayed open with a spinner beside "OK" and "Cancel", still there 6 s
later. The row stayed, on the same page and after a reload. The two
buttons differ on this version: v12.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-09-27 (Rule 18; A1), all three apps: after
"Other" was renamed "Other Files", "Article Text" (a press "Book
Manuscript", a server "Preprint Text") set to "No", "Transcripts" (a
press "Prospectus") deleted and "Probe Component" added, "Restore
Defaults" asked in a window titled "Confirm" with "OK" and "Cancel";
confirmed, with no notice, "Other" was back with its French name
"Autre", the main component back at "Yes", the deleted one back in its
install place, and "Probe Component" kept its own box and key and stood
first, above the main component, on the same page and after a reload.
Live-probed 2027-01-01 on this version, all three apps, two runs, every
install component's window read before and after: the same; "Cancel",
Escape and a press beside the question change nothing. An added component
placed with "Order" and "Done" before the restore kept its stored number
and stood just before or just after the install component of that number
("Multimedia"; on a press "Prospectus" or "Table"); one never ordered shared
first place.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-09-27 (Rule 17b), all three apps, one run
each: "Multimedia" (a press "HTML Stylesheet") and "Transcripts" (a press
"Prospectus"), deleted, left the list and the upload wizard's list.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-09-27 (Rule 23b; Actors row 6; A5), all three
apps, the seeded roster and a scratch journal per level (two runs on OJS
and OMP): "view your pending submissions" opened "Assigned to me (0)"
for the Site Administrator, the manager-level roles, the Section Editor
and an assistant; "Action Required by me (0)" for a Reviewer and for a
user holding both Author and Reviewer (OJS, OMP); "Active submissions
(0)" under "My Submissions as Author" for an Author; the access-denied
page for a Reader-only user. "Make a new submission" opened "Make a
Submission" with "Begin Submission" for every level. On a preprint
server a Moderator, an Editorial Board Member and a Reader who opened
the start page were listed on Users & Roles as "Moderator / Author",
"Editorial Board Member / Author", "Reader / Author", on the seeded and
a scratch server; the Reader's link then opened "My Submissions" (the
Submission wizard spec's OPS2).

<a id="fn-td10"></a>
**td10** — Rule 25; OMP2. Live-probed 2026-09-27: "Edit" beside "Author
Guidelines" on a press, and beside "Copyright Notice" on a journal and a
preprint server, opened "Author Guidance". Driven on this version
2026-10-15, OJS, OMP and OPS, after the press's own link was fixed (note
f-omp2): "Edit" beside "Copyright Notice" opens "Author Guidance" on all
three.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-09-27 (Rule 15), two runs on OJS and one
each on OMP and OPS: after "Name" was changed, "Cancel" closed the window
at once with no question, also after the box was left with Tab, and the
list kept the old name on the same page and after a reload; the window's
"Close" asked "The data on this form has changed. Do you wish to
continue without saving?" and, accepted, closed with the old name kept;
leaving the page with the changed window open raised the browser's
leave-page question.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-10-06 (Rule 15a; A15), OJS, OMP and OPS
`main` after pkp/pkp-lib#13188 merged (ui-library `a36dc7fe78`), PKP's
default test dataset, the manager `rvaca`, one run per app, each press a
real mouse press at the left edge of a 1280 px wide page (kept script
`shared/playwright/checks/U58/I07b/i07b.js`, restored 2026-10-07 from
the walk that ran, and run that day on the three apps at ojs
`3265fdc673`, omp `0c6a3ebed1`, ops `8ae6c68e04`, ui-library `7503fab4`,
with the same reads): "Add a Component" with
nothing typed closed at the press; opened again, with "u58b neighbour"
filled into "Name" and the cursor left there, it closed at the same
press with no `confirm` raised, and the list read 12 rows before and
after (a press 15); the settings page, opened again by its address
straight after, raised one `beforeunload` question on each app, and no
later page load raised another. Control: the first row's "Delete" window
closed at the same press, the row kept. First seen 2026-10-04 on OJS
`main`, with and without the fix that retired A13. The press once "Name" has been left
with Tab, Escape, "Key" and a row's "Edit" window were driven on this
version: note v10.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-12-08 (Fields, "Thema Subjects"; Rules 10a,
11a; scenario 5; OMP4), OMP `main` at omp `8ce492d9b` (pkp/omp#2637),
pkp-lib `33a47e07db`, ui-library `45fea10b`, two runs, each on new
scratch presses, the Press Manager: with "Enable subject metadata"
unticked the tab showed no "Thema Subjects"; ticked, the item showed
between "Subjects" and "Disciplines" with its box unticked, and no
`thema` setting was stored. Ticked, the two choices showed with
"Allow free-text…" selected; after "Only allow…", an untick (the
choices gone) and a re-tick, "Allow free-text…" again. "Save" of "Only
allow…", of "Allow free-text…" and of the box unticked each showed
"Saving" and "Saved" with no notice, and the same page and a reload
showed what was saved (`thema` `require`, `enable` and `0` in turn).
With "Only allow…" saved, unticking "Enable subject metadata" hid the
item and a re-tick, unsaved, showed it at "Only allow…"; "Save" with
subjects unticked posted `subjects=0` and `thema=require` and stored
`require`, the reload showed no item, and a re-tick showed "Only
allow…". Scenario 5's path on a press stored `thema` `0` at its save,
the box still unticked after the reload. The item ticked unsaved was
kept through "Review" and back and gone after a reload, nothing stored
(Rules 2a, 2b); leaving the page with it unticked unsaved asked nothing
and kept the saved choice. The Editor and the Production Editor saved
it the same way; a Series editor and an Author typing the settings
address got the access-denied page. Controls, OJS and OPS, two runs
each: with "Enable subject metadata" ticked the tab had no "Thema"
text. In French (Canada) the item's heading, box and choices show raw
codes, on this version too (OMP `locale/fr_CA/manager.po` has none of the
texts): a missing translation, no finding.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-12-08 (Rule 12a; Settings bullet 8) by the
sync's walk of pkp/pkp-lib#9906 (kept script
`shared/playwright/checks/sync/pkp-lib-9906/walk.js`), on
OMP `main` (omp `8ce492d9b`, pkp-lib `33a47e07db`), PKP's default test
dataset, press `publicknowledge`, with the facts of its 2026-12-07 run.
With `thema` off: the subjects suggestions offered no Thema category,
free text and Thema-shaped entries saved unchecked, and the ONIX export
carried the keywords alone. At `enable`: the suggestions offered Thema
categories for a code ("FJH") or a word ("history", "adventure"), in
French for `fr_CA`; the workflow's "Metadata" form kept a picked
category beside typed free text; the ONIX export carried the book's
Thema subjects (scheme 93, version 1.6, the first as main subject). At
`require`: the field offered nothing for typed free text, and the
publication save and the wizard's submit (from "For the Editors") refused
free text with "This press only accepts subjects from the Thema subject
classification. Remove these free-text subjects or replace them with
Thema subject categories: …". The ONIX export was not run at
`require` in that walk; on this version it was, 2027-01-01, and carried the
same Thema subject (note v8). `MonographONIX30XmlFilter` wrote Thema subjects whenever
`Thema::isEnabled()`, true at `enable` and `require`; on this version it
writes the stored ones whatever the setting, since pkp/omp#2645 (merge
`f9910f58e`, 2026-12-09). Walk step 1 (the
tab) found no Thema box in that run, because it looked before ticking
"Enable subject metadata"; the tab is td16's.

<a id="fn-td18"></a>
**td18** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs
(Fields, "Key"; Rules 13, 14, 17, 19a, 20). Keys: "A--B", "A_-B" and
"A__B" refused, "A-B_9" saved; "submission" ("manuscript") saved beside the
install's key in capitals, "LOWER" after "lower", and "lower" again
refused; " PAD " stored as "PAD"; a second component with no key, and the
same key in another journal, saved. The comparison is the database's
(`GenreDAO::keyExists()`), driven on PostgreSQL alone, so whether another
server's database tells capitals apart is open. Adding: the same "Name"
twice, and Enter in "Name", saved. A renamed component showed its new name
at once in the list, the editor's files (OJS, OMP), the upload lists and
the author's buttons. Deleting: the required component gone, a submission
without its file could be submitted; with none left the tab read "No
Items", and "Restore Defaults" brought the install's list back. Ordering:
with the rows as handles the three buttons did nothing; another side tab
and back kept the dragged order; a reload and another page dropped it, no
question; with one component there was no "Order". After "Done" the
editor's upload list, the galley upload, "Upload a Dependent File" and the
preprint author's list followed the order. Side effects: notifications,
Activity Log lines, emails and jobs, counted around eleven actions on these
tabs, did not move; a new submission, the control, moved them.

<a id="fn-td19"></a>
**td19** — Live-probed 2027-01-01 on `stable-3_5_0`, all three apps, two runs
or more (Rules 22 to 27; Actors rows 5 to 7). "view your pending
submissions" opened "Assigned to me" for the Journal Manager, Editor,
Production Editor, a manager-level role made for the check, `admin` enrolled
as manager, a Section Editor and an assistant; the access-denied page for a
user with no role, for a Reader and, on OJS, for a Subscription Manager; the
journal's home page for `admin` holding Reader alone. On OPS the start
screen made the user with no role, the Reader and that `admin` Authors, and
the link then opened "My Submissions". With "Disable Submissions" ticked the
sentence stood for every level and a visitor, and under each section a
signed-in user still read "Make a new submission to the {section} section."
(OJS, OPS), whose link opened the start screen with its notice alone. With
the only section kept to editors the sentence stood for a visitor, Author,
Reader, Reviewer and assistant; a press whose only series was inactive still
invited a visitor and an Author. Registration closed, "Register" opened the
page without a form; the site-access box ticked, the Login page led back to
"Submissions".

<a id="fn-f-a1"></a>
**f-a1** — `GenreDAO::insertObject()` stores `(float) $genre->getSequence()`,
0 for a new component, the sequence `installDefaults()` gives the first
registry entry; the list and the upload lists order by sequence alone.
Recorded by the harness on 2026-09-23 (three apps, the scenario API's
components key and the screen alike): the list and the wizard's list of
one journal put the two components in different orders. Live-probed
2027-01-01 on this version, all three apps, two runs: right after the
"Save" the install component stood first and the new one second; later
other orders were seen, and a component added after "Order" and "Done"
shared first place again.

<a id="fn-f-a3"></a>
**f-a3** — Notes f, g and h: `deleteById()` keeps the row, `keyExists()`
counts it, `installDefaults()` re-enables a registry row. Live-probed
2026-09-27, all three apps: the key taken after a delete (note td5) and
the deleted install component back after "Restore Defaults" (note
td7). On this version the same, 2027-01-01, all three apps; an added
component that was deleted does not come back.

<a id="fn-f-a4"></a>
**f-a4** — `registry/genres.xml` (OJS, OPS): `MULTIMEDIA` `category="1"
dependent="1" supplementary="1"`. Seen live 2026-09-24 (three apps; a
press has no "Multimedia") and 2026-09-25 (OJS, OPS), note f; the galley
upload offers no dependent component (the Article landing page spec,
Rule 10). On this version, 2027-01-01, OJS and OPS: "Multimedia" absent
from the galley upload as it arrives, offered once the dependent box is
unticked.

<a id="fn-f-a5"></a>
**f-a5** — Note k. Live-probed 2026-09-27, all three apps, the preprint
server's enrolment included (note td9); on this version 2027-01-01, the
user with no role and the Subscription Manager too (note td19).

<a id="fn-f-a6"></a>
**f-a6** — Note j. Live-probed 2027-01-01 on `stable-3_5_0`, all three apps,
on a server of its own with `sitewide_privacy_statement = On` and a site
statement saved on Administration › Site Settings: the "Submissions" page
showed the journal's text, and with the journal's emptied no such part;
the journal's "Privacy Statement" page showed the site's both times; the
start form showed no statement but the box "Yes, I agree to have my data
collected and stored according to the privacy statement.", whose link opens
that page. With the option on and no site statement saved, the privacy page
answered "404 Not Found" and the start form asked for no consent, while
"Submissions" still showed the journal's text. Control, the option off: the
"Submissions" page's text equals the journal's own "Privacy Statement"
page, as on 2026-09-27.

<a id="fn-f-a7"></a>
**f-a7** — `manager.setup.workflow.reviewerSuggestionsHelp.description`
(lib/pkp `manager.po`): its second sentence repeats
`manager.setup.workflow.contributorsHelp.description` word for word.
Issue report: [pkp-e2e#827](https://github.com/pkp/e2e/issues/827) ([docs/issues/U58-A7-reviewer-suggestion-help-describes-contributors.md](../../../../docs/issues/U58-A7-reviewer-suggestion-help-describes-contributors.md)).

<a id="fn-f-a8"></a>
**f-a8** — `manager.setup.genres.key.description` (lib/pkp `manager.po`),
"An optional short symbolic identifer for this genre.", in the three apps.
Issue report: [pkp-e2e#830](https://github.com/pkp/e2e/issues/830) ([docs/issues/U58-A8-component-key-help-misspelled-genre.md](../../../../docs/issues/U58-A8-component-key-help-misspelled-genre.md)).

<a id="fn-f-a9"></a>
**f-a9** — OPS `locale/fr_CA/default.po` leaves `default.genres.` with
`dataAnalysis`, `dataSet`, `researchInstrument`, `researchMaterials`,
`researchResults`, `sourceTexts` and `transcripts` empty, and `GenreDAO::installDefaults()` writes the
untranslated key as the French name. Live-probed 2026-09-27, two runs
per app, OJS the control: the list in French, and on a preprint server
with English and French form languages the seven names in the list, in
each "Edit" window and after "Restore Defaults". Live-probed 2027-01-01
on this version, OPS: a server made in English, French ticked under "UI" and
then under "Forms", had no code and empty French boxes; "Restore Defaults"
then brought the seven codes. At the tick of "Forms" the page's script
logged "Cannot read properties of undefined (reading 'filter')", nothing
showing on screen (the Languages spec's A5).
Issue report: [pkp-e2e#360](https://github.com/pkp/e2e/issues/360) ([docs/issues/U57-A8-french-default-texts-stored-as-codes.md](../../../../docs/issues/U57-A8-french-default-texts-stored-as-codes.md)).

<a id="fn-f-a10"></a>
**f-a10** — Note f: the box's own check accepts spaces, and the server's
`FormValidatorLocale` answers with `manager.setup.form.genre.nameRequired`,
which no locale file defines. Live-probed 2026-09-27, two runs per app;
on this version 2027-01-01, in "Add a Component" and in "Edit", in English
and in French.
Issue report: [pkp-e2e#480](https://github.com/pkp/e2e/issues/480) ([docs/issues/U17-A6-section-or-component-name-of-spaces-raw-code.md](../../../../docs/issues/U17-A6-section-or-component-name-of-spaces-raw-code.md)).

<a id="fn-f-a11"></a>
**f-a11** — Note d: the default texts carry `submissionGuidelinesUrl`,
filled once at context creation with the absolute address. Live-probed
2026-09-27, all three apps (note d).

<a id="fn-f-a12"></a>
**f-a12** — Note h: the refusal is the JSON message
`manager.genres.alertDelete`, shown as a browser alert; the confirmation
window does not close on it. ui-library `Dialog.vue` sets `isLoading` when
an action is pressed, shows the spinner by it and passes it to every
button as `is-disabled`, and never resets it while the window stays; the
issue report walked this version ("OK" and "Cancel" disabled, Escape
closing it). Live-probed 2026-09-27, two runs per
app (note td6); on this version 2027-01-01, the press beside the window
closing it too (note v12).
Issue report: [pkp-e2e#511](https://github.com/pkp/e2e/issues/511) ([docs/issues/U62-A9-refused-confirmation-window-keeps-spinning.md](../../../../docs/issues/U62-A9-refused-confirmation-window-keeps-spinning.md)).

<a id="fn-f-a15"></a>
**f-a15** — Live-probed 2026-10-06, all three apps, one run each (note
td15). Every window named shares
`FormHandler.containerCloseHandler()`. The window is the legacy `GenreForm` drawn in ui-library's side
window (`AjaxModalWrapper.vue` inside `SideModal.vue`):
"Close", Escape and a press outside all run `SideModal`'s
`handleClose()`, whose close callback sends `containerClose` to the
form. `FormHandler.containerCloseHandler()` (lib/pkp
`js/controllers/form/FormHandler.js`) asks `form.dataHasChanged` only
once `formChangesTracked` is set, and `formChange()` sets it on a
field's `change` event, which a text box sends when it loses focus, and
then registers the form for the page's leave-page question
(`formChanged`). A press on "Close" takes the focus out of "Name" before
the window closes. The record fits a press on the dimmed page that
closes the window before "Name" loses focus, the `change` arriving after
the close with nothing left to clear it: no question at the press, one
`beforeunload` at the next page load. `FormHandler.js` reads the same on
this version, and the issue report walked it here on the three apps; the
order of the two events was
read, not traced in the browser, and the same read says the press asks
once the box has been left. Live-probed 2026-12-29 (OJS, OMP, OPS on
`main`, two runs each), the "Edit" window of a section and of a series:
with the cursor still in "Section title" ("Title"), Escape and a press on
the shaded page closed it with no question, and the next address raised
one `beforeunload`; with the cursor out of the box both asked. Kept
script: `shared/playwright/checks/U17/I1229/i1229.js` (`PART=exits`).
Live-probed 2027-01-01 on this version, two runs on each app: "Key" as
"Name", in "Add a Component" and in "Edit" (note v10), and the other
windows of the entry. "Create Review Form" (OJS, OMP) behaved the same; a
saved review form's "Edit" closed unasked at the press beside it, and
Escape left it open; in "Create New Item" the text typed in "Item" never
counted as a change, "Close" dropping it unasked too. What earlier
releases did is the issue report's reading.
Issue report: [pkp-e2e#1056](https://github.com/pkp/e2e/issues/1056) ([docs/issues/U58-A15-component-window-outside-press-loses-name.md](../../../../docs/issues/U58-A15-component-window-outside-press-loses-name.md)).

<a id="fn-f-a16"></a>
**f-a16** — `GenreGridHandler::loadData()` hands `getRangeInfo()`, one page of
the context's `itemsPerPage`, to `GenreDAO::getEnabledByContextId()`, and
`initFeatures()` adds ordering and no paging. Live-probed 2027-01-01 on
`stable-3_5_0` only, all three apps, two runs: 27 components with 25 a page
listed 25, "HTML Stylesheet" and "Other" missing, "Other" still in the
upload list; after one row was dragged and "Done" pressed the two missing
ones took the places their old numbers gave them and others fell off the
end; the install's list with 5 a page showed 5 of 12 (a press 5 of 15);
with "Items per page" raised to 30 every component was listed.

<a id="fn-f-a17"></a>
**f-a17** — `GenreForm` checks `name` with `FormValidatorLocale`, which reads
the context's primary language alone. Live-probed 2027-01-01 on
`stable-3_5_0` only, all three apps, two runs: three spaces in
`name[fr_CA]` saved, the French list's row blank; control, the English
name alone, the French list showing it.

<a id="fn-f-a18"></a>
**f-a18** — `GenreForm`, `/^[a-z0-9]+([\-_][a-z0-9]+)*$/i`; the message
`manager.setup.genres.key.alphaNumeric` names the characters and the two
ends. Live-probed 2027-01-01 on `stable-3_5_0` only, all three apps, two
runs (note td18).

<a id="fn-f-a19"></a>
**f-a19** — Live-probed 2027-01-01 on `stable-3_5_0` only, all three apps, two
runs, Chromium 151 and Firefox 153. In Chromium the page reached with Back
showed the "Disable Submissions" box ticked and the changed boxes and
choices of "Metadata", and the saved texts of "Author Guidance"; "Save"
sent the old values (`disableSubmissions` `false`; `keywords` `request`),
answered 200, and the box stayed ticked until a reload showed it unticked;
the "Submissions" page went on inviting. In Firefox the boxes came back at
their saved values, and the save matched what was shown. The browser
restores the boxes' ticks on a page loaded anew, and the form keeps the
values it was loaded with.

<a id="fn-f-a20"></a>
**f-a20** — `GenreDAO::installDefaults()` runs when a context is created
(`PKPContextService::add()`) and at "Restore Defaults"
(`GenreGridHandler::restoreGenres()`) only;
`PKPContextService::restoreLocaleDefaults()`, run at the tick of "Forms",
fills the context's own texts. Live-probed 2027-01-01 on `stable-3_5_0`
only, all three apps, two runs: the French list and windows before the
tick, after "UI", after "Forms" and after "Restore Defaults"; the script
error at the tick is note f-a9's.

<a id="fn-f-a21"></a>
**f-a21** — `PKPContextService::restoreLocaleDefaults()` passes no
`submissionGuidelinesUrl`, which `add()` passes, so the saved link's address
is the code `{$submissionGuidelinesUrl}`. Live-probed 2027-01-01 on
`stable-3_5_0` only, all three apps, two runs: before, both links opened
the "Submissions" page; after "Reload defaults" for English the three
links opened "404 Not Found". French ticked under "Forms" later: on a
journal "directives aux auteur.e.s" in the checklist and "Recommandations
pour la soumission" in the start form's text, on a press and a preprint
server the latter. Control, both languages from the start: the journal's
French links open the page.

<a id="fn-f-a22"></a>
**f-a22** — `GenreGridHandler::deleteGenre()` tests only whether files carry
the component (note h). Live-probed 2027-01-01 on `stable-3_5_0` only, all
three apps, two runs (note td18); on a preprint server the author's own
upload list is empty too.

<a id="fn-f-a23"></a>
**f-a23** — Live-probed 2027-01-01 on `stable-3_5_0` only, all three apps, two
runs: no component box in the editor's "Edit" window of a submission file
(OJS, OMP), in a galley's "Edit" and "Change File" (OPS); the list
disabled at the old choice while a revision was uploaded. With the draft's
file given another component by its author (OJS, OMP), or the submitted
file deleted by the manager, the same delete went through.

<a id="fn-f-a24"></a>
**f-a24** — Live-probed 2027-01-01 on `stable-3_5_0` only, two runs: the
editor's upload window on OJS and OMP, the galley upload on OPS, and the
author's "Edit {file name}" window on OJS ("Data Set") and OMP ("Index").
`SubmissionFilesUploadForm` asks only that the component exists in the
context (`GenreDAO::getById()`), which a deleted one still does (note h).

<a id="fn-f-ojs1"></a>
**f-ojs1** — OJS `templates/gateway/lockss.tpl` and `clockss.tpl` test
`copyrightNotice` and print `licenseTerms` in the "Copyright" row. A new
journal has LOCKSS and CLOCKSS unticked on Settings › Distribution ›
"Archiving", and `gateway/lockss` and `gateway/clockss` then land on the
home page; a press and a preprint server answer "404 Not Found" there.
Live-probed 2026-09-27, OJS, two journals: no "Copyright" row without a
copyright notice; an empty row once one was saved; the License Terms in
it once those were saved on Settings › Distribution › "License". On this
version the same, 2027-01-01, two runs, the four combinations of notice and
terms on both pages, the permission sentence at the foot in each. What the
archiving software crawls and reads, and how LOCKSS accepts a journal, is
the issue report's reading of that software (`lockss/lockss-daemon`).
Issue report: [pkp-e2e#822](https://github.com/pkp/e2e/issues/822) ([docs/issues/U58-OJS1-archiving-pages-copyright-row-license-terms.md](../../../../docs/issues/U58-OJS1-archiving-pages-copyright-row-license-terms.md)).

<a id="fn-f-omp2"></a>
**f-omp2** — OMP `templates/frontend/pages/submissions.tpl`: the
copyright notice's `editLink.tpl` include passed
`anchor="submission/authorGuidelines"`, where the core template passes
`submission/instructions`; `workflow.tpl` has no side tab `authorGuidelines`.
Live-probed 2026-09-27, OMP with journal and server controls (note
td10). Fixed on this version by `pkp/omp#2510` (merge `df7be0313d`),
2026-10-15, walked on the default dataset that day: signed in as `rvaca`,
with a copyright notice saved, "Edit" beside "Copyright Notice" linked to
`…/management/settings/workflow#submission/instructions` and opened
"Author Guidance" on OJS, OMP and OPS.
Issue report: [pkp-e2e#823](https://github.com/pkp/e2e/issues/823), closed 2026-10-15 at the fix; the team's copy is `pkp/pkp-lib#13516`.

<a id="fn-f-omp3"></a>
**f-omp3** — OMP `registry/genres.xml` (note f); OMP `schemas/context.json`
`type` default `enable` (td3); OMP `submissions.tpl` notice condition
(note j). Live-probed 2027-01-01 on this version, two runs: the fifteen
components, "Book Manuscript" the one required; "Type" as written on a
seeded, a scratch and a made press; the sentence only with "Disable
Submissions" ticked, a journal and a preprint server the controls.

<a id="fn-f-omp4"></a>
**f-omp4** — OMP `MetadataSettingsForm` adds the `thema` field (note e),
read by OMP `APP\codelist\Thema`; OJS and OPS have neither. Merged
2026-12-07 for pkp/pkp-lib#9906: on this version pkp/omp#2456 (merge
`a8787f4f6`) and pkp/ui-library#1029 (merge `94d8dc81`). Live-probed
2026-12-08 on the development line, OMP with OJS and OPS as controls
(td16), and on this version 2027-01-01 (v8).

<a id="fn-f-omp5"></a>
**f-omp5** — Live-probed 2027-01-01 on `stable-3_5_0`, OMP, two runs, OJS and
OPS the controls, where the same saves leave the tab as it was. On a new
press, on one made on screen and on the untouched tab, "Save" with "Enable
subject metadata" unticked: "Saved", and the unticked items below
"Subjects" ticked with no choice, "Thema Subjects" under the unticked box;
with "Only allow …" or "Allow free-text …" saved it showed that choice,
with its box unticked it showed ticked with none. "Keywords", "Competing
Interests", "Categories" and "Publisher ID" showed right. It lasted through
another side tab, a second "Save" and a tick and untick of "Enable subject
metadata"; a reload showed what was saved. One press on such a box
unticked it; a choice made under it and saved switched the item on. Cause:
ui-library `Form.vue` `success()` copies the save answer's values into the
fields, and the answer carries an unticked item as the string `"0"`.
`formHelpers.js` shows a `showWhen: 'subjects'` field while
`!!whenField.value`, true for `"0"`; the loop over the fields in
`FormGroup.vue` carries no `:key` of its own, so every field after the inserted one is built anew, and
`FieldMetadataSetting.vue` reads `"0" !== 0` as ticked. A page load gives
the integer 0 (`?: METADATA_DISABLE`, note e). First seen 2026-12-08 on the
development line, for "Thema Subjects" alone, its item read after the save.
Since: the `thema` field (note f-omp4).

<a id="fn-f-omp6"></a>
**f-omp6** — Live-probed 2027-01-01 on `stable-3_5_0` only, two runs, OMP with
OJS and OPS the controls: the French
`about.onlineSubmissions.registrationRequired` of OMP is a sentence without
the two links. Signed in, a press's French line is the raw code
`##about.onlineSubmissions.submissionActions##`: a missing translation, no
finding.

<a id="fn-f-ops1"></a>
**f-ops1** — Note d: OPS `submission.po` "For Readers", OPS `manager.po`
help "The following is shown to authors during the For Readers step, when
they are asked to provide metadata such as keywords, licensing
information, and other details to assist in discovery and moderation.";
OPS's context schema has no `reviewerSuggestionEnabled`; OPS `default.po`
texts. Driven on this version 2026-12-29, a preprint server's "Author
Guidance" has no "For Reviewer Suggestion" box (kept script
`lines/stable-3_5_0/shared/playwright/checks/U31-stable-3_5_0/K1/k1.js`,
part `ops`). fr_CA: OPS `default.po` leaves
`default.contextSettings.authorGuidelines`, `.checklist` and
`.privacyStatement` empty, OMP's the first two, OJS's none. Live-probed 2026-09-27, OMP and OPS with OJS the control, French
added under "Forms" on screen and at creation: the French "Before you
begin" read "Merci de votre soumission à la revue …", "l'équipe
éditoriale" appeared among the French texts, and the guidelines and checklist
were the `##default.contextSettings.…##` placeholders, on the form and on
the French start form. On this version the same, 2027-01-01 (note v16);
in French the "Disable Submissions" help is a raw code on a press and a
preprint server, a missing translation.

<a id="fn-f-ops2"></a>
**f-ops2** — Note i. Live-probed 2027-01-01 on this version, OPS, two runs:
four side tabs for every role that opens the page, on a seeded server, a
scratch one and one made on screen; no installed plugin names screening.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| "Disable Submissions" side tab | Settings › Workflow › "Submission" (`management/settings/workflow#submission/disableSubmissions`) | AFFM-053 |
| "Author Guidance" side tab | `…#submission/instructions` | AFFM-054 |
| "Metadata" side tab | `…#submission/metadata` | AFFM-055 |
| "Components" list | `…#submission/components` | GRID-042 |
| "Add a Component" | the list's button | AFFM-056 |
| "Restore Defaults" | the list's button | AFFM-057 |
| A row's "Edit" | the row's arrow | AFFM-058 |
| A row's "Delete" | the row's arrow | AFFM-059 |
| "Order" | the list's button | AFFM-060 |
| Settings grids' base (access, image upload) | every settings grid; its upload serves the series window (*Sections*) | GRID-049 |
| {OPS} "Author Screening" side tab | `…#submission/authorScreening`, only with a screening plugin's rules | AFFM-064 |
| "Submissions" page notice line | `{journal}/about/submissions` | AFFR-035 |
| "Submissions" page parts and "Edit" links | `{journal}/about/submissions` | AFFR-036 |
| Settings page dispatchers (rider) | `management/settings/{context,website,workflow,distribution}` | ROUTE-017 · ROUTE-042 · ROUTE-063 · ROUTE-078 · VUE-022 (bookkeeping owner *Journal identity & about pages*) |
| About pages handler (cited) | `{journal}/about/…` | ROUTE-001 (*Journal identity & about pages*) |

## Reference — code anchors

- Page and handlers: `lib/pkp/templates/management/workflow.tpl`;
  `lib/pkp/pages/management/ManagementHandler.php` (`workflow()`); each
  app's `pages/management/SettingsHandler.php` (OPS: the screening hook);
  ui-library `components/Container/SettingsPage.vue`.
- Forms: `lib/pkp/classes/components/forms/context/PKPDisableSubmissionsForm.php`,
  `lib/pkp/classes/components/forms/submission/SubmissionGuidanceSettings.php`,
  `lib/pkp/classes/components/forms/context/PKPMetadataSettingsForm.php`,
  each app's `classes/components/forms/context/MetadataSettingsForm.php`
  (OMP: `classes/codelist/Thema.php`);
  ui-library `components/Form/fields/FieldMetadataSetting.vue`,
  `components/Form/Form.vue`, `components/Form/formHelpers.js`.
- Components: `lib/pkp/controllers/grid/settings/SetupGridHandler.php`,
  `lib/pkp/controllers/grid/settings/genre/GenreGridHandler.php`,
  `GenreGridRow.php`, `form/GenreForm.php`;
  `lib/pkp/templates/controllers/grid/settings/genre/form/genreForm.tpl`;
  `lib/pkp/classes/submission/GenreDAO.php`, `Genre.php`; each app's
  `registry/genres.xml`;
  `lib/pkp/classes/controllers/grid/feature/OrderGridItemsFeature.php`.
- Programming interface (Rule 28, an absence): `lib/pkp/api/v1/` and each
  app's `api/v1/`, none with `genres`;
  `lib/pkp/classes/core/APIRouter.php`.
- Windows: ui-library `components/Modal/SideModalBody.vue`,
  `components/Modal/Dialog.vue`;
  `lib/pkp/js/controllers/form/FormHandler.js`.
- "Submissions" page: `lib/pkp/pages/about/AboutContextHandler.php`
  (`submissions()`), `lib/pkp/templates/frontend/pages/submissions.tpl`,
  the OJS, OMP and OPS `templates/frontend/pages/submissions.tpl`,
  `lib/pkp/templates/frontend/components/editLink.tpl`,
  `lib/pkp/pages/submissions/index.php`,
  `lib/pkp/pages/dashboard/DashboardHandler.php`,
  `lib/pkp/classes/core/PKPPageRouter.php` (`getHomeUrl()`).
- Defaults and schema: `lib/pkp/schemas/context.json`, each app's
  `schemas/context.json`, `lib/pkp/classes/services/PKPContextService.php`
  (`add()`, `restoreLocaleDefaults()`), `lib/pkp/locale/en/default.po` and
  each app's `locale/en/default.po`, `manager.po`.
- Consumers read for Rule 4: `lib/pkp/classes/template/PKPTemplateManager.php`
  (side menu), `lib/pkp/templates/submission/start.tpl`,
  `lib/pkp/api/v1/submissions/PKPSubmissionController.php` (`add()`); OPS
  `classes/publication/Repository.php` (`canAuthorPublish`).
