---
name: dois
status: draft
---

# DOIs

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A DOI (Digital Object Identifier, such as `10.1234/a7kx3m52`) is the
persistent address a journal gives what it publishes, so that citations
keep resolving through `https://doi.org/` wherever the work moves. The
Journal Manager decides which kinds of item carry a DOI, gives the
journal's DOI prefix (the "10.…" part a registration agency such as
Crossref or DataCite hands out), and chooses when DOIs are made and in
what format. The DOIs page then lists the journal's items with their
DOIs and their registration status: a manager assigns missing DOIs,
types or corrects one by hand, marks what was registered elsewhere, and,
with a registration agency configured, exports or deposits the DOIs'
metadata with that agency and follows each deposit to "Registered" or
"Error". Readers see an item's DOI as a link on its page. An **item**
below is anything that can carry a DOI: on a journal an article, a
galley and an issue; on a press a monograph, a chapter, a publication
format and a file of a publication format; on a preprint server a
preprint version and a galley. A **kind** is one of the boxes under "Items with DOIs"
(Fields). <sup>a</sup>

Issue DOIs exist on a journal only, chapter and publication-format DOIs
on a press only (Rules 45–54). Reviews carry no DOI (Rule 7). The
registration agencies come as plugins: a journal installs the "Crossref
Manager Plugin" and the "DataCite Manager Plugin", a preprint server the
"Crossref Manager Plugin", and a press none. Every agency plugin is
disabled on a new journal and preprint server, the seeded ones included,
so the "Registration" tab reads "No Registration Agency Enabled" until a
manager enables one on Settings › Website › "Plugins" (Rule 34). On a
press DOIs are made and tracked but never exported or deposited from the
install. <sup>a</sup> <sup>q1</sup>

## Actors & permissions

**Manager-level roles** are those that open the Settings pages when
their row allows it, as
[→ settings access](U07-journal-identity-and-about-pages.md#settings-access)
defines them (on a journal the Journal Manager, the Editor and the
Production Editor; on a preprint server the Preprint Server Manager).
The Site Administrator holds a manager role in every journal of the test
installs. **DOIs are on** below means the "DOIs" box of Settings ›
Distribution › "DOIs" › "Setup" is ticked with at least one kind ticked
(Rule 1). <sup>b</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Change the DOI settings** (Settings › Distribution › "DOIs", side tabs "Setup" and "Registration") | • whoever opens the Settings pages ([→ settings access](U07-journal-identity-and-about-pages.md#settings-access)); nobody else <sup>b</sup> |
| **Open the DOIs page** (side menu "DOIs") | • manager-level roles of the journal, while DOIs are on; one whose "Permit changes to Settings" is unticked opens it too<br>• the Site Administrator, while DOIs are on and they hold any role in the journal; without one the page opens under an "Error" window, "The current role does not have access to this operation.", over "No items found.", whatever the journal has published<br>• Section Editor, assistant-level roles, Author, Reviewer, Reader: no "DOIs" entry; the page's address answers the access-denied page<br>• while DOIs are off, every signed-in user who types the address gets the access-denied page reading "You cannot call this operation without DOIs enabled."<br>• signed out: the Login page <sup>b</sup> <sup>q2</sup> <sup>v1</sup> |
| **Assign, type, clear, mark, export and deposit DOIs** | • whoever opens the DOIs page: every control on it is theirs; which controls show depends on the settings (Rules 14–30) <sup>b</sup> |
| **See an item's DOI** | • any visitor who may open the item's public page (Rule 43) <sup>w</sup> |

## Fields & validation

**Settings › Distribution › "DOIs" › "Setup"** (the tab "DOIs", side tab
"Setup"). One form with "Save" at its foot. A refused save shows its
messages under the boxes and in the form's footer, and a successful one
"Saved" beside the button, as every Settings form does
([Journal identity & about pages](U07-journal-identity-and-about-pages.md),
Fields). While the "DOIs" box is unticked, every field below it is
hidden, except the "Custom DOI Suffix Pattern" group while "Custom
pattern" is the chosen format: its help and boxes stay on screen, before
and after a save and a reload. An unsaved change (a box ticked, a value
typed) is kept while moving to the "Registration" side tab or another
top tab and back, and is lost without a warning when the page is left,
as on every Settings form
([Journal identity & about pages](U07-journal-identity-and-about-pages.md),
Rule 5). <sup>c</sup> <sup>v1</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **DOIs** | No | One box: "Allow Digital Object Identifiers (DOIs) to be assigned to work published in this journal." (a press "…to work published by this press.", a preprint server "…to assigned to works published on this server." ⚠ [OPS1](#ops1)). Ticked on a new journal (Rule 2). <sup>c</sup> <sup>y</sup> |
| **Items with DOIs** | No | Help: "Select which items will be assigned a DOI. Most journals assign DOIs to articles, but you may wish to assign DOIs to all of the published items." (a press and a preprint server word it for their own items). Boxes: journal "Articles", "Issues", "Article galleys, such as a published PDF"; press "Monographs", "Chapters", "Publication Formats", "Files"; preprint server "Preprints", "Preprint galleys, such as a published PDF". The first box is ticked on a new journal, the others not. While a registration agency is chosen, only the kinds that agency accepts are listed (Rule 35). Effect: Rule 4. <sup>c</sup> <sup>v1</sup> |
| **DOI Prefix** | Yes, while "DOIs" is ticked | Help: "The DOI Prefix is assigned by a registration agency, such as Crossref or DataCite. Example: 10.xxxx" (both names are links). Empty on a new journal. "10." followed by four to seven digits and nothing else ("10.1234", "10.1234567"); anything else ("10.123", "11.1234", "10.1234/") is refused under the box with "This is not formatted correctly.". Empty while "DOIs" is ticked, it is refused with "A DOI prefix is required" (Rule 3). On a journal upgraded from 3.3 the box can show an old leftover prefix instead of the one the journal used there ⚠ [A29](#a29). <sup>c</sup> <sup>q3</sup> |
| **Automatic DOI Assignment** | Yes, one choice | Help: "When should a submission be assigned a DOI?". A list: "Upon reaching the copyediting stage" (a preprint server "Upon reaching the production stage"), "Upon publication", "Never". The first is selected on a new journal. Each saves with any "DOI Format". Effect: Rule 5. <sup>c</sup> <sup>v1</sup> |
| **DOI Format** | Yes, one choice | Help: "Select the format to use when the application generates a DOI." Radios: "Default - Automatically generates a unique eight-character suffix" (selected on a new journal), "None - Suffixes must be entered manually on the DOI management page and will not be generated automatically" (the words "DOI management page" link to the DOIs page), "Custom pattern - (not recommended)". Effect: Rule 6. <sup>c</sup> |
| **Custom DOI Suffix Pattern** | Only with "Custom pattern" | A group shown only while "Custom pattern - (not recommended)" is selected. Its help opens "Enter a custom suffix pattern for each publication type. The custom suffix pattern may use the following symbols to generate a suffix:" (a press "…to generate the suffix:"), lists the symbols the app offers (Rule 6c), and ends "Beware that custom suffix patterns often lead to problems generating and depositing DOIs. When using a custom suffix pattern, carefully test that editors can generate DOIs and deposit them to a registration agency like Crossref." One box per kind: journal "Submissions", "Article Galleys", "Issues"; press "Submissions", "Chapters", "Publication Formats", "Files"; preprint server "Submissions", "Preprint Galleys". The box of a ticked kind left empty is refused with "A DOI suffix pattern is required." under that box; the box of an unticked kind may stay empty. After that refusal "Save" stays greyed out until something is typed in each flagged box (typing and then emptying it is enough); filling the other boxes or unticking the kind does not make it pressable, and the message stays under the box. Once the box is typed in and its kind unticked, the save passes with the box empty. A box takes any character: "&", "<", '"', "'" and spaces are saved with "Saved" and no message and are still there after a reload, though a DOI typed on the DOIs page may not hold them (a DOI box, below) ⚠ [A32](#a32). <sup>c</sup> <sup>q4</sup> |
| **DOI Versioning** {OPS} | Yes, one choice | Help: "Assign a new DOI to each publication version? Most preprint servers will want to use the default option (yes) to ensure preprint versions are correctly assigned DOIs." Radios: "Yes, assign a unique DOI to every version of a preprint." and "No, all versions of a preprint should have the same DOI." "Yes" on a new preprint server. A journal's and a press's tab has no such field. Effect: Rules 11, 12. <sup>c</sup> <sup>v1</sup> |

**Settings › Distribution › "DOIs" › "Registration"** (side tab
"Registration"). One form with "Save", saved and refused as the Setup
tab; an unsaved change (an agency picked, a box ticked, a value typed)
is kept across a move to "Setup" or another top tab and lost on leaving
the page, the same way. <sup>d</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Registration Agency** | No | Help: "Please select the registration agency you would like to use when depositing DOIs." A list offering "None", then each enabled agency plugin's agency ("Crossref", "DataCite"). On a new journal, after "None" is saved, and after the chosen agency's plugin is disabled, the list shows "None". Shown only while at least one agency plugin is enabled; otherwise the tab reads "No Registration Agency Enabled" and "DOIs can be automatically minted and deposited with a registration agency. To use this feature, locate and install a plugin from the appropriate registration agency." and holds no field but "Save", which answers "Saved" and changes nothing ⚠ [A21](#a21) (a press always, Purpose). Choosing an agency shows its block below (the next tables) without saving (Rule 35). <sup>d</sup> <sup>e</sup> |
| **Automatic Deposit** | No | Shown once an agency is chosen. One box, "Enable automatic depositing", under the help "The DOI registration and metadata can be automatically deposited with the selected registration agency whenever an item with a DOI is published. Automatic deposit will happen at scheduled intervals and each DOI's registration status can be monitored from the DOI management page." Unticked on a new journal (Rule 41). <sup>d</sup> <sup>e</sup> |

**The Crossref block** (Registration Agency "Crossref"), headed
"Crossref Settings". On a journal missing a publisher or an ISSN it
opens with the notice of Rule 37; then "The following items are
required for a successful Crossref deposit.". The block holds the
fields below and no others: it offers no participation in Crossmark, no
"Cited by" and no update policy DOI. <sup>e</sup> <sup>v2</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Depositor name** | Yes (starred) | Help: "Name of the organization registering the DOIs. It is included with deposited metadata and used to record who submitted the deposit." Empty, refused with "This field is required."; longer than 60 characters, refused with "This may not be greater than 60 characters." <sup>e</sup> <sup>q5</sup> |
| **Depositor email** | Yes (starred) | Help: "Email address of the individual responsible for registering content with Crossref. It is included with the deposited metadata and used when sending the deposit confirmation email." Empty, refused with "This field is required."; not an email address, refused with "This is not a valid email address."; longer than 90 characters, refused. <sup>e</sup> |
| **Username**, **Password** | No | Under a paragraph beginning "If you would like to use this plugin to register Digital Object Identifiers (DOIs) directly with Crossref, you will need to add your Crossref account credentials…" and ending "…but you cannot register your DOIs with Crossref from OJS." ("…from OPS." on a preprint server). "Username" help: "The Crossref username that will be used to authenticate your deposits. If you are using a personal account, please see the advice above." (a preprint server "…If you are using a personal account, see the advise above." ⚠ [OPS3](#ops3)). "Password" is a hidden-text box, under the help "Please note that the password will be saved as plain text, i.e. not encrypted.". Up to 120 and 50 characters. <sup>e</sup> <sup>v2</sup> |
| **Testing** | No | One box: "Use the Crossref test API (testing environment) for the DOI deposit. Please do not forget to remove this option in production." Unticked on a new journal. <sup>e</sup> |

**The DataCite block** {OJS} (Registration Agency "DataCite"), headed
"DataCite Settings", opening with "Please configure the DataCite export
plugin before using it for the first time." and a paragraph on obtaining
DataCite access. <sup>f</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Username (symbol)**, **Password** | No | Plain and hidden-text boxes, up to 50 characters each. The password's help reads as Crossref's (above). <sup>f</sup> <sup>v2</sup> |
| **Testing** | No | One box: "Use the DataCite test system for DOI registration. Please do not forget to disable this for production." <sup>f</sup> |
| **Test Username**, **Test Password** | No | Up to 50 characters each, the password's help the same. <sup>f</sup> <sup>v2</sup> |
| **Test DOI Prefix** | Only with "Testing" ticked | Empty while "Testing" is ticked, refused with "A test DOI prefix is required when using the test system for DOI registration." Up to 50 characters, its form not checked: "not a prefix" is saved with "Saved" ⚠ [OJS18](#ojs18). <sup>f</sup> <sup>q7</sup> |

<a id="dois-page"></a>
**The DOIs page** (side menu "DOIs"; heading "DOIs"). Tabs by kind
(Rule 14), each holding one list whose header carries the list's title,
a "Search" box, a "Bulk Actions" menu and, with an agency configured,
"Deposit All"; a "Filters" column beside the list; the items; and page
links under the list. <sup>g</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| **Search** | — | Narrows the list to the phrase once Enter is pressed; typing alone changes nothing (Rule 21). A "Clear search phrase" button, shown once a phrase is set, empties it. <sup>o</sup> |
| **Bulk Actions** | — | A menu: "Select All" / "Select None", "Expand all" / "Collapse all", then "Take action on {count} selected item(s)." over the actions of Rule 24. <sup>p</sup> |
| **Deposit All** | — | A button, shown only with an agency configured (Rule 36). Rules 29, 29a. <sup>p</sup> |
| **Filters** | — | Headed "Filters", with a round button showing only a "?" icon beside the heading that opens the "DOI Statuses" window (Rule 22); a screen reader announces it as "button" with no name ⚠ [A8](#a8). Groups: "Status" ("Needs DOI", "DOI Assigned"); "Registration" ("Unregistered", "Submitted", "Registered", "Has Error", "Needs Sync"); "Publication Status", on a press ("Published", "Unpublished") and on a preprint server ("Posted", "Unpublished"); on a journal's "Articles" tab an "Issues" box that suggests an issue once its year ("2025") or its full name from the start ("Vol. 1 No. 1") is typed ("Vol" or "1" suggests nothing); choosing one keeps that issue's articles. <sup>o</sup> <sup>q8</sup> <sup>v7</sup> |
| **An item's row** | — | A tick box with no name for a screen reader [A8](#a8), the item's name as a link that opens its public page in a new tab (Rule 16), its number, a status badge (Rule 31) and an expand button. <sup>m</sup> |
| **An item's expanded view** | — | A table "Type", "DOIs" with one row per DOI the item can carry (Rule 17), "Edit" / "Save" (Rule 18), and with an agency configured the agency panel (Rule 30). On a press, under the table, the note of Rule 47 while a chapter cannot carry a DOI. <sup>m</sup> <sup>v5</sup> <sup>q29</sup> |
| **A DOI box** | No | Greyed text until "Edit" is pressed. A DOI must begin with digits, then one character of any kind (meant to be a dot, as in "10.1234") and more digits, then "/" (for example "10.1234/abc"): "abc" and "10/x" are refused, while "10-1234/abc", "10a1234/abc" and "10.1234/" with nothing after the "/" are stored [A7](#a7). It may hold only the letters a–z and A–Z (an accented letter such as "é" is refused), digits and `-._;()/`; it must be unused, in the same capitals, by any other item on the install (Rule 9). <sup>n</sup> <sup>q9</sup> |

## Rules & state

**Switching DOIs on**

1. **DOIs on or off.** While the "DOIs" box is ticked and at least one
   kind is ticked, managers' side menus carry "DOIs"
   ([Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md),
   its Rule 30 and Settings bullet 8) and the DOIs page opens. After the
   box, or every kind, is unticked and saved, the page's address answers
   the access-denied page at once, with "You cannot call this operation
   without DOIs enabled." (Actors), and the entry goes with the next page
   load. Switched on again, the entry comes with the next page load too.
   DOIs already given are kept (Rule 43). <sup>b</sup> <sup>c</sup>
   <sup>v1</sup>
2. **A new journal arrives on, without a prefix.** Every new journal,
   press and preprint server, the seeded ones included, starts with the
   "DOIs" box ticked, the first kind ticked and no prefix. Its DOIs page
   opens under the warning "DOIs cannot be assigned unless you provide
   your assigned DOI prefix. Add DOI prefix."; the link opens Settings ›
   Distribution › "DOIs". The warning shows to everyone who opens the
   page; whoever may not open Settings lands on "The current role does
   not have access to this operation." ⚠ [A35](#a35). Without a prefix no
   DOI is made, automatically or by "Assign DOIs", which the page does
   not offer (Rule 25); a DOI typed by hand is still accepted (Rule 18).
   <sup>y</sup> <sup>g</sup> <sup>h</sup> <sup>v1</sup>
3. **The Setup tab cannot be saved on without a prefix.** Every "Save"
   with the "DOIs" box ticked and "DOI Prefix" empty is refused with "A
   DOI prefix is required" under the box, whatever else changed. So a new
   journal cannot save a Setup change with "DOIs" ticked before a prefix
   is typed, and a journal that unticked "DOIs" cannot tick it again
   without one, although it was created in that state ⚠ [A1](#a1).
   Unticking "DOIs" and saving stores the other fields as they stand: an
   "Automatic DOI Assignment" change refused a moment before is kept and shows when the box is ticked again. Unticking the
   box clears a shown prefix message at once. <sup>c</sup> <sup>q10</sup>
4. **What each kind gives a DOI.** Ticking a kind makes its items
   eligible (Rules 5–8) and adds their rows to the DOIs page (Rule 17);
   unticking it keeps the DOIs its items already have, but the page stops
   showing their rows and the page's actions leave them alone. <sup>c</sup> <sup>m</sup> <sup>q11</sup>

   | Box | Items | Listed on |
   |-----|-------|-----------|
   | "Articles" ("Monographs", "Preprints") | the work; on a preprint server under "DOI Versioning" "Yes" each version of it (Rule 12) | the "Articles" tab ("Monographs", "Preprints") |
   | "Article galleys, such as a published PDF" ("Preprint galleys…") {OJS OPS} | each galley | the same tab, as rows of the work |
   | "Issues" {OJS} | each issue | the "Issues" tab |
   | "Files" {OMP} | each file of each publication format | the "Monographs" tab ⚠ [OMP1](#omp1) |
   | "Chapters" {OMP} | each chapter that has its own page (Rule 47) | the "Monographs" tab, as rows of the book (Rule 45) <sup>q28</sup> |
   | "Publication Formats" {OMP} | each publication format | the "Monographs" tab, as rows of the book (Rule 45) <sup>q28</sup> |

<a id="doi-creation"></a>
**Making DOIs**

5. **When DOIs are made by themselves.** A DOI is made only for a
   ticked kind, only while a prefix is set, and only for an item that has
   none yet. "Automatic DOI Assignment" decides the moment:
   <sup>h</sup> <sup>q12</sup>
   - **"Upon reaching the copyediting stage"** (journal, press): when a
     decision moves the submission into Copyediting or Production, its
     current version and that version's galleys get their DOIs (on a
     press, with their kinds ticked, the files, the publication formats
     and the chapters, Rule 48 <sup>q30</sup>). On a preprint server the
     choice reads "Upon reaching the production stage" and acts at the
     preprint's final "Submit". <sup>v8</sup>
   - **"Upon publication"**: when the version is published (posted) or
     scheduled: into a future issue on a journal, for a future date on a
     press and a preprint server. A journal's new version of an article
     that already has a published version is the exception: scheduled into
     a future issue, it gets its missing DOIs only when that issue is
     published. <sup>v8</sup>
   - Under either of these two, publishing a version also makes any DOI
     still missing, so a galley added after the stage move gets its DOI
     when the version is published
     ([Galleys](U46-galleys.md), Side effects).
   - **"Never"**: nothing is made by itself; "Assign DOIs" (Rule 25) or a
     DOI typed by hand (Rule 18) gives one.

   No other moment makes or removes one. Starting a submission, adding a
   galley, a publication format, a file or a chapter, creating an issue
   and "Create New Version" make none; "Decline Submission" and "Cancel
   Copyediting" delete none, and "Revert Decline" gives none.
   <sup>v8</sup>
6. **What a made DOI looks like.** The prefix, "/", then a suffix chosen
   by "DOI Format": <sup>h</sup>
   - **a. "Default"**: eight characters, lower-case letters and digits,
     the last two always digits ("10.1234/a7kx3m52"); a different one
     for every item.
   - **b. "None"**: nothing is meant to be made; DOIs are typed by hand
     on the DOIs page (Rule 18). Yet every automatic moment and "Assign
     DOIs" still gives the item the prefix and a bare "/"
     ("10.1234/") ⚠ [A2](#a2). <sup>q13</sup>
   - **c. "Custom pattern"**: the box of the item's kind, with its
     symbols replaced. Anything else typed in the box stays in the DOI
     as typed, characters a typed DOI may not hold included [A32](#a32).
     The symbols each app offers:
     - a journal: "%j" journal initials (Settings › Journal › "Masthead"
       "Journal initials", put in lower case, with every character but
       letters, digits and `-._;()/` left out: "J&K q" gives "jkq"),
       "%v" issue volume, "%i" issue number, "%Y" issue year, "%a"
       article ID (the number the Dashboard lists it under), "%g" galley
       ID, "%f" file ID (listed by the help, but filled in no box of a
       journal: it stays as typed [A9](#a9)), "%p" page numbers and "%x"
       custom identifier (the item's Publisher ID,
       [Identifiers](U44-identifiers.md));
     - a press: "%p" press initials ("Press Initials", treated as a
       journal's "%j"), "%m" monograph ID, "%c" chapter ID, "%f"
       publication format ID, "%s" file ID and "%x";
     - a preprint server: its help shows only the two examples "%j.%a"
       (preprints) and "%j.%a.g%g" (galleys), "%j" being the "Server
       initials" treated as a journal's. Unlisted, "%b" gives the
       version's own ID number (not the preprint's "%a"), and "%f",
       filled in no box, stays as typed [A9](#a9).

     An article whose pattern uses "%v", "%i" or "%Y" gets no DOI until
     it is assigned to an issue (Rule 25 for the message). Any other
     symbol with nothing to fill it stays in the DOI as typed, and
     "Assign DOIs" reports success: "%j.%p" on an article without
     "Pages" gives "10.1234/jpk.%p", "k2.%x" on an item without a
     Publisher ID gives "10.1234/k2.%x" ⚠ [A9](#a9). Two symbols are left
     out instead, with the same report: the initials ("%j", on a press
     "%p") when none of their characters may stand in a DOI ("ЖПК" with
     "%j.%a" gives "10.1234/.192"), and "%v" when the article's issue has
     no volume ("%j.v%vi%i.%a" in "No. 3 (2027)" gives
     "10.1234/jpk.vi3.206"). <sup>q14</sup> <sup>v1</sup>
7. **Reviews have no DOI** {OJS}. "Items with DOIs" offers no box for
   reviews, an article's expanded view has no row for one, however many
   reviews were submitted or read, and no export or deposit carries one.
   <sup>v1</sup> <sup>v5</sup>
8. **Issue DOIs** {OJS}. With "Issues" ticked, publishing an issue
   ("Publish Issue", [→ publishing an issue](U50-issues.md#publish-issue))
   gives it a DOI when it has none, whatever "Automatic DOI Assignment"
   says ⚠ [OJS1](#ojs1). Its scheduled articles are published at the
   same moment; they already carry their DOIs from an earlier moment of
   Rule 5 (the move to Copyediting, or the scheduling under "Upon
   publication"), a new version's missing ones excepted (Rule 5), and
   under "Never" they get none. The issue's DOI is
   otherwise given by "Assign DOIs" or by hand on the "Issues" tab.
   <sup>i</sup> <sup>v8</sup>
9. **A DOI is unique on the install.** A DOI typed by hand is refused
   when any item of any journal on the install already carries it in the
   same capitals (Rule 18); typed with other capitals it is stored
   ⚠ [A34](#a34). Made DOIs are not checked at all. <sup>n</sup>
   <sup>q9</sup>
10. **A version's DOI travels with it.** Making, typing or clearing a DOI
    changes it on every page that shows it (Rule 43), and in the records
    other features publish ([Search-engine metadata & analytics](U20-search-engine-metadata-and-analytics.md),
    [OAI-PMH](U19-oai-pmh.md)). <sup>w</sup>

<a id="version-dois"></a>
**Versions**

11. **One DOI for every version** (a journal and a press always; a
    preprint server under "DOI Versioning" "No"). A new version ("Create
    New Version",
    [Publish, schedule & versions](U49-publish-schedule-and-versions.md))
    starts with its source version's DOI, and its galleys with theirs.
    Changing the DOI on the DOIs page changes it for every version that
    shares it. A DOI given by "Assign DOIs" while a newer version is
    still unpublished goes to the published version only (the one the
    DOIs page shows, Rule 17). The newer version, created without one,
    then gets a different DOI of its own when it is published (none
    under "Never"), and the work ends with two DOIs ⚠ [A10](#a10). With
    two published versions that both lack a DOI, "Assign DOIs" gives one
    to the current version only: on a journal and a press either version's
    page then shows it, on a preprint server the older version's page has
    no "DOI:" line. <sup>k</sup> <sup>v9</sup>
12. **"DOI Versioning" "Yes": a DOI per version** {OPS}. A new version
    does not take its source's DOI, nor its galleys theirs. It gets its
    own when it is posted (unless "Never"), or before that by a DOI typed
    in "View all" (Rule 20); "Assign DOIs" fills the current version
    alone (Rule 25). Changing a DOI on the DOIs page changes that
    version's only; the others keep theirs. <sup>k</sup> <sup>v9</sup>
13. **Switching versioning later** {OPS}. A change of "DOI Versioning"
    affects versions made afterwards; versions made before keep what they
    have, so two versions made under "No" go on sharing one DOI after
    "Yes" is saved. <sup>k</sup> <sup>v9</sup>

<a id="doi-list"></a>
**The DOIs page**

14. **Tabs.** A journal's page has an "Articles" tab while "Articles" or
    galleys is ticked, and an "Issues" tab while "Issues" is ticked; each opens with its own heading ("Articles", "Issues") and
    a list titled "Article DOIs" / "Issue DOIs". A press has one tab,
    "Monographs" ("Monograph DOIs"), and a preprint server one,
    "Preprints" ("Preprint DOIs"), while any kind is ticked. <sup>g</sup>
15. **Which works are listed.** On the "Articles" tab (journal) and
    "Monographs" tab (press): the submissions that stand at Copyediting or
    Production, published ones among them. A submission at the Submission
    or Review stage is never listed, not even one that carries a DOI,
    such as one that got its DOI at Copyediting and was sent back by
    "Cancel Copyediting"; its DOI is kept, and the row is back once the
    submission reaches Copyediting again. So no declined submission is
    listed, since a decline is offered at those two stages alone. An
    unfinished draft nobody has submitted is not listed either.
    <sup>l</sup> <sup>v4</sup>

    On a preprint server every preprint is listed: a declined one too
    (badge "Unpublished", its DOI kept), and an unfinished draft nobody
    has submitted (badge "Unpublished", its box empty) ⚠ [OPS5](#ops5).
    The "Issues" tab lists every issue, published or not. Which kinds are
    ticked does not change which works a tab lists. The works stand with
    the most recently submitted first; the issues stand in no fixed
    order, and one can move when its DOI is made or it is published or
    unpublished. <sup>l</sup> <sup>v4</sup>
16. **An item's row.** A work's name reads "{contributors} — {title}" of
    its current version, with the formatting of the title and the
    subtitle printed as codes: a title with an italic word or an "&",
    such as "Okapi *forest* census & tapir", reads `Lovelace — Okapi <i>forest</i> census &amp; tapir`
    ⚠ [A24](#a24). An issue's name is its own ("Vol. 1 No. 2 (2014)").
    The link opens the public page in a new tab. The number is the
    submission's ID (the issue's). The badge reads "Unpublished" while the
    work's current version (the issue) is not published, and otherwise the
    status of Rule 31. <sup>m</sup>
17. **An item's expanded view.** A table with the columns "Type" and
    "DOIs", showing the current version or, while a newer version is
    unpublished, the published one, whose DOIs "Assign DOIs" fills
    [A10](#a10). It has one row per DOI that version can carry for the
    ticked kinds, in this order: the work ("Article", "Monograph",
    "Preprint"), then each galley under its label; an issue has one row,
    "Issue"; a press's file rows read "{format name} / {file name}", and
    its chapter and format rows come between the work's and the files'
    (Rule 45) <sup>q27</sup>. Each row shows its DOI in a box, empty while
    it has none. No row shows a status of its own: the one badge is the
    item's, on its row in the list (Rules 16, 31). The view does not name
    the version it shows. A work with nothing of the ticked kinds, such as
    a book without chapters while "Chapters" alone is ticked, is listed
    too: its table reads "No Items" over an "Edit" button. <sup>m</sup>
    <sup>v5</sup>
18. **Typing, changing and clearing a DOI by hand.** "Edit" makes the
    boxes of the expanded view editable and turns into "Save". On "Save",
    each changed box is stored on its own: a typed DOI on an item without
    one becomes its DOI; a changed one replaces it (Rules 11, 12 for
    versions); an emptied box removes the DOI, and a published item left with none
    reads "Needs DOI" again (an unpublished one's badge stays
    "Unpublished"). Success shows "DOI(s) successfully updated" at the
    top right. A DOI need not begin with the journal's own prefix
    ⚠ [A7](#a7). A value refused by the rules of the DOI box (Fields) or
    by Rule 9 is not stored: the notice "Some DOI(s) could not be
    updated" appears and the box returns to its old value, with no word
    of the reason ⚠ [A3](#a3). A "Save" with some boxes refused and
    others stored shows both "Some DOI(s) could not be updated" and
    "DOI(s) successfully updated". Unchanged boxes send nothing, and
    "Save" with no change just closes the editing. A box typed in and not
    saved stays in editing across a tab switch or a collapse of the row,
    and is lost without a question when the page is left. The typed DOI is
    also lost, the item still in editing, when another item is saved, a
    filter is chosen or a bulk action runs ⚠ [A36](#a36). <sup>n</sup>
    <sup>q9</sup> <sup>v6</sup>
19. **A deposited item cannot be edited.** While the item's status is
    "Submitted" or "Registered", "Edit" is greyed out; "Mark DOIs
    Unregistered" (Rule 27) makes it editable again. <sup>m</sup>
20. **Other versions' DOIs** {OPS}. With "DOI Versioning" "Yes" and more
    than one version, the expanded view reads "There are {count}
    versions." with a "View all" button; a journal, a press and a preprint
    server under "No" show neither. The button opens the side window "DOIs
    for all versions", one block per version, headed, as a link to that
    version's page, "Version {number} ({date published})", or "Version
    {number} Unpublished" for a version that was never posted; one posted
    and then unposted keeps its date. Each block holds the table of
    Rule 17, which a screen reader names by the first version's heading in
    every block ⚠ [OPS9](#ops9). The window shows
    no version's status. One "Edit" at its foot makes every block's boxes
    editable, and one "Save" stores them; it is greyed out as the item's
    own is (Rule 19). <sup>m</sup> <sup>v5</sup>
21. **Search.** The phrase applies once Enter is pressed. Words match
    the works' titles and contributors' names. A phrase beginning with
    digits and a dot ("10.1234/a7k") is read as the start of a DOI: it
    lists the works that carry a DOI beginning with it, counting only
    the kinds ticked under "Items with DOIs": the work's own, its
    galleys' on a journal and a preprint server, its chapters', formats'
    and files' on a press <sup>q33</sup>. "10.1234/" lists every work
    with such a DOI, and a DOI of a kind left unticked finds nothing. A
    suffix without its prefix finds nothing. The editorial dashboard's
    "Search submissions" finds the same. On the "Issues" tab the search
    finds an issue by its year ("2022"), by its full name from the start
    ("Vol. 1 No. 2") or by the start of its DOI ("10.1234/"); "Vol" or
    "2" finds nothing. <sup>o</sup> <sup>q18</sup>
    <sup>v7</sup>
22. **Filters.** Choosing a filter narrows the list and marks it chosen;
    choosing it again, or its "Clear filter: {name}", lifts it. Within
    "Status", within "Registration" and within "Publication Status" one
    filter at a time applies.
    "Needs DOI" keeps items missing a DOI for at least one ticked kind
    (on a press the file DOIs never count, so a book missing only its
    file DOI is not listed [OMP1](#omp1); chapters and formats: Rule 51), "DOI Assigned" items
    carrying at least one. "Unregistered" keeps published items with a DOI
    in that status, whatever the badge reads: a work "Registered" whose
    galley got its DOI later is under both. The other "Registration"
    filters keep items with a DOI in their status. On a press and a
    preprint server, choosing "Unregistered" lifts a "Publication Status"
    filter chosen before it; "Unpublished" chosen after it stays on beside
    it, and the list then holds the unpublished works whose DOI is
    unregistered. After "Unregistered" and then another
    "Registration" filter, that filter's "Clear filter: {name}" leaves no
    filter chosen, yet every unpublished work stays out of the list until
    the page is reloaded ⚠ [A12](#a12). The filters look at the version
    the expanded view shows (Rule 17). The info button beside
    "Filters" opens the side window "DOI Statuses", a table "Status" /
    "Description" with one line per status (Rule 31) and "DOI Assigned:
    All items assigned a DOI.". <sup>o</sup> <sup>q8</sup> <sup>v7</sup>
23. **Paging.** Thirty items per page; page links appear under the list
    once there are more. <sup>g</sup>
24. **"Bulk Actions".** "Select All" ticks every item of the page shown
    ("Select None" unticks them); "Expand all" / "Collapse all" opens or
    closes them. Its actions, in this order: "Export DOIs" (agency
    configured, Rule 36), "Mark DOIs Registered", "Mark DOIs Unregistered",
    "Mark DOIs Needs Sync", "Assign DOIs" (prefix set, Rule 25), "Deposit
    DOIs" (agency configured, Rule 36). Each opens a window titled with
    its own name, holding its question ("You are about to …{count} item(s)… Are you
    sure…?"), a button of the same name and "Cancel". The action applies
    to the ticked items; afterwards the list reloads and nothing stays
    ticked. Ticks stay while the list is searched, filtered or paged: the
    menu and the window count them, and the action applies to them all,
    shown or not ⚠ [A37](#a37). "Select All" on another page replaces
    them. With nothing ticked, the window still
    opens ("…for 0 item(s)…"); its button gives way to an "Error" window
    with the server's reason ("No valid publication objects were
    included with the request."; for "Assign DOIs" "The requested
    resource was not found.", on the "Issues" tab "The issues you
    requested were not found") and "OK", and nothing else happens.
    <sup>v10</sup> The menu closes when its item opens the window. It stays open over the list when the mouse button is held
    on the item (such as "Assign DOIs") for more than a tenth of a
    second and the window is answered and gone within 1.1 seconds of
    that press ⚠ [A22](#a22).
    <sup>p</sup> <sup>q19</sup>
25. **"Assign DOIs".** Offered only while a prefix is set. For each
    ticked item it makes every missing DOI of the current version for the
    ticked kinds (an issue's own DOI on the "Issues" tab), in the format of
    Rule 6, published or not; items that already carry them are left
    alone. Success: "Items successfully assigned new DOIs". An item that
    cannot get one leaves a window "DOI Updates Failed", reading "Some
    DOI(s) could not be updated" over one line per failure, such as
    "Could not create a DOI for the following submission: {title}. The
    submission must be assigned to an issue before a DOI can be
    generated."; the others still get theirs. <sup>p</sup> <sup>h</sup>
26. **"Mark DOIs Registered".** Records the DOIs of each ticked
    published item as registered by hand ("Registered", with no agency):
    on a journal and a preprint server those of all the work's versions,
    a version not yet published included (on a press, Rule 52). Such a
    version's DOIs turn "Needs Sync" once it is published (Rule 32).
    When any ticked item is not published, nothing at all is marked and
    the window "DOI Updates Failed" lists, per unpublished item, "Failed
    to mark the DOI registered for {title}. The submission must be
    published before the status can be updated." ("…The issue must be
    published…" on the "Issues" tab). Success: "Items successfully marked
    registered". <sup>p</sup> <sup>v10</sup>
27. **"Mark DOIs Unregistered".** Sets every DOI of each ticked item,
    those of all its versions, published or not, back to
    "Unregistered" (on a press, Rule 52). Success: "Items
    successfully marked unregistered". <sup>p</sup> <sup>v10</sup>
28. **"Mark DOIs Needs Sync".** Its window reads "You are about to mark
    DOI metadata records for {count} item(s) as needing to be synced. The
    Needs Sync status can only be applied to previously submitted DOIs.
    Are you sure you want to mark these records as stale?" ("stale"
    appears nowhere else on the page ⚠ [A14](#a14)). On each ticked
    published item whose version shown in the expanded view (Rule 17)
    has a DOI reading "Submitted" or "Registered", it sets
    those of its DOIs that read "Submitted" or "Registered", in all its
    versions, to "Needs Sync", and the others keep their status (on a
    press, Rule 52); when any ticked item is not such, nothing is marked and
    "DOI Updates Failed" lists "Failed to mark the DOI needs sync for
    {title}. The DOI cannot be marked needs sync because they have not
    yet been registered or submitted." Success: "Items successfully
    marked needs sync". <sup>p</sup> <sup>v10</sup>
29. **Export and deposit** (agency configured, Rule 36).
    <sup>p</sup> <sup>r</sup>
    - **"Export DOIs"** asks "You are about to export DOI metadata
      records for {count} item(s) for {agency}. Are you sure you want to
      export these records?". Confirmed, it downloads the ticked items'
      metadata in the agency's format, shows "Items successfully
      exported" and unticks them; an issue on the "Issues" tab is
      exported the same way. <sup>v11</sup>

      With Crossref the ticked items come as one file, a work's named
      `crossrefplugin-{date}-{time}-articles-{journal id}.xml`
      (`…-preprints-{journal id}.xml` on a preprint server), where
      {journal id} is the journal's internal number, not a count of the
      items. With DataCite a single record is an `.xml` named
      `dataciteplugin-{date}-{time}-articles-{article id}-{journal id}.xml`
      (`…-issues-{issue id}-{journal id}.xml` for an issue). Two or more
      records, such as two articles, an article with a galley's DOI or two
      issues, come as one `.tar.gz`, named after its last record, holding
      one `.xml` for each. <sup>v11</sup>

      Before the download the install checks the file against the agency's
      published format, which it fetches from the agency's site (Crossref's
      format 5.4.0 from crossref.org, DataCite's from datacite.org). A file
      that fails the check downloads nothing: an "Error" window reads "An
      XML validation error occurred and the XML could not be exported.",
      with no word of what the check found, over "OK". An install that
      cannot reach the agency's site gets the same window for every file.
      <sup>q56</sup> <sup>v11</sup>

      Any ticked item that is not published makes the whole action fail,
      nothing exported, with an "Error" window: "One or more invalid
      publication objects were included with the request.". A ticked
      published work without a DOI is not refused so. On a journal its
      record goes to the format check with an empty DOI, and the check
      refuses the whole export, also when the work keeps a galley's DOI on
      a DataCite journal [OJS5](#ojs5). On a preprint server the file
      leaves such a preprint out without a word ⚠ [OPS10](#ops10). With
      DataCite, a published issue's record is built as a work's is and names
      the DOIs of the issue's articles as its parts. <sup>q51</sup>
      <sup>v11</sup>

      On a DataCite journal whose install names no tar program (Settings
      bullet 16), no export reaches the format check: "Items successfully
      exported" shows for a moment, then the browser leaves the DOIs page
      for a page that holds only
      `{"error":"The route …/dois/exports/null could not be found."}`, and
      nothing downloads ⚠ [OJS16](#ojs16). <sup>v11</sup>
    - **"Deposit DOIs"** asks "You are about to send DOI metadata records
      for {count} item(s) to {agency}. Are you sure you want to deposit
      these records?". Confirmed, it sends the ticked published items to
      the agency in the background and shows "Items successfully
      submitted for deposit". Every DOI of a ticked work for the ticked
      kinds then reads "Submitted" at once, those of a version not yet
      published included; on the "Issues" tab the issues are sent too, but
      their DOIs keep their status ⚠ [OJS4](#ojs4). A ticked published work
      that has no DOI gets the same notice, yet stays "Needs DOI": a
      journal sends its record with an empty DOI, a preprint server a file
      with no record of it. Neither registers anything, and the DOIs page
      says nothing of it ⚠ [A15](#a15). On a DataCite journal with
      "Articles" ticked, a ticked article with no DOI whose galley has one
      gets the same notice and the galley's DOI turns "Submitted", but the
      galley's DOI is never sent ⚠ [OJS5](#ojs5); with "Articles" unticked
      it is sent. A ticked unpublished item makes the whole action fail:
      nothing is marked, and an "Error" window says "One or more invalid
      publication objects were included with the request.".
      <sup>v12</sup>
    - **"Deposit All"** opens "Deposit all DOIs": "You are about to
      schedule all outstanding DOI metadata records to be deposited with
      {agency}. Only published items with a DOI will be deposited…",
      with "Deposit all DOIs" and "Cancel". Confirmed, it sets the DOIs
      Rule 29a names to "Submitted", sends the works whose own DOI is among
      them to the agency in the background (on a journal the published
      issues too) and shows the same success notice. With nothing left to
      deposit it still shows "Items successfully submitted for deposit" and
      changes nothing. <sup>v12</sup>

29a. **What "Deposit All" takes.** The DOIs of the ticked kinds that
    read "Unregistered", "Error" or "Needs Sync" on each work's current
    published version, whatever "DOI Versioning" says; a DOI reading
    "Submitted" or "Registered" keeps its status. <sup>v12</sup>
    - **A newer version not yet published** that shares those DOIs
      (Rule 11) does not hold them back; publishing it later turns them
      "Needs Sync" (Rule 32).
    - **An earlier posted version** {OPS} with a DOI of its own (Rule 12)
      is not looked at: "Deposit All" leaves its DOI's status, and a
      preprint whose current version's DOI is already "Registered" is not
      sent for it. When the preprint is sent for its current version's
      DOI, the file holds the earlier versions' records too (Rule 29b),
      and Crossref's answer then sets the status of all the preprint's
      DOIs, an unposted version's own included, though the file does not
      name it; posting that version turns it "Needs Sync" (Rule 32).
    - **A galley's DOI** {OJS}, on a DataCite journal (the agency that
      takes them, Rule 35), turns "Submitted" with the others, but is sent
      only when its article's own DOI is taken in the same act. It is
      marked and never sent when the article has no DOI, when the
      article's DOI already reads "Submitted" or "Registered", as after
      galley DOIs are turned on for articles registered earlier, and when
      "Articles" is unticked [OJS5](#ojs5).

    "Automatic Deposit" (Rule 41) takes the same DOIs.

29b. **What a Crossref file holds** {OJS OPS}. The files "Export DOIs"
    downloads are the ones a deposit sends (Rule 33), except for the
    addresses a preprint server's deposit may give (Rule 33b).
    <sup>f-ops8</sup> A work's file holds: <sup>q52</sup> <sup>v13</sup>
    - **Its versions**: on a journal one record, the current published
      version's. On a preprint server under "DOI Versioning" "No" one
      record too, the current version's; under "Yes" one record per posted
      version that carries a DOI, the newest first, so a DOI that two
      posted versions share (both made under "No", then "Yes" saved,
      Rule 13) is listed twice ⚠ [OPS6](#ops6); a posted version without a
      DOI is left out.
    - **Its title and subtitle**, each in its own element, with the
      formatting the "Title" and "Subtitle" boxes allow written as
      Crossref's own markup elements (bold `<b>`, italic `<i>`,
      underline `<u>`, superscript `<sup>`, subscript `<sub>`) and
      every other character as typed, an "&" written once as `&amp;`
      as XML requires: "hkrb forest trees & *shrubs*" with the subtitle
      "rocks & sand" is written
      `<title>hkrb forest trees &amp; <i>shrubs</i></title>` and
      `<subtitle>rocks &amp; sand</subtitle>`. The file never holds
      `&amp;amp;` or `&lt;i&gt;` for a typed "&" or a word in italics.
      A title stored with emphasis `<em>` or strong `<strong>` keeps
      them under those names. A "Prefix" leads the title as typed (`L'`);
      angle brackets typed as text are written `&lt;` and `&gt;`
      (`a <b> c` as `a &lt;b&gt; c`); a work without a subtitle gets no
      `<subtitle>`. A journal's file gives title and subtitle once for
      each language the title is stored in, a language without a subtitle
      taking the article's main language's; a preprint server's gives them
      in the preprint's own language alone. <sup>q54</sup> <sup>v13</sup>
    - **Its abstract**, one `<jats:abstract>` per language the abstract is
      stored in, naming the language as `xml:lang="en"` or
      `xml:lang="fr-CA"`. Each holds a single paragraph `<jats:p>` of plain
      text: paragraphs, line breaks, lists, italics, bold, links and every
      other formatting are dropped with their text kept. The words on
      either side of a line break (Shift+Enter) are joined: "Second one,
      line one" over "line two" reads "Second one, line oneline two". A
      new paragraph typed in place of the line break keeps them apart. A
      work without an abstract gets none. <sup>v13</sup>
    - **Its issue** {OJS}: volume, number, online publication date and,
      when the issue has a DOI, that DOI and the issue's address, also
      while "Issues" is unticked. <sup>v13</sup>

    An issue's file, exported from the "Issues" tab, holds the issue's
    own record alone (its volume, number, online publication date, DOI
    and address) and none of its articles' records. A work's file carries
    none of its references and no Crossmark data. <sup>v13</sup>
30. **The agency panel.** With an agency configured, an item's expanded
    view ends with a box naming the agency, a sentence and buttons:
    <sup>m</sup> <sup>q20</sup>

    | The item | Sentence | Buttons |
    |----------|----------|---------|
    | not published | "This item cannot be deposited until it has been published." | none |
    | published, "Unregistered", "Needs Sync" or "Error" | "The metadata for this item has not been submitted to {agency}.", for a "Needs Sync" item too, although it was deposited or registered before ⚠ [A16](#a16) | "Deposit DOI(s)", which opens "Deposit DOIs" for this item alone; "View Error" too while "Error", when a message came with it (Rule 33) |
    | "Registered" through the agency | "The metadata for this item has been submitted to {agency}." | "View Record", with Crossref only. It opens the window "Successful Registration Message", which reads "The following message was returned by Crossref and contains details about the registration:" over "The metadata for this item has been deposited with Crossref. To view further details, see the submission in the `<a href="https://doi.crossref.org/servlet/submissionAdmin?sf=detail&submissionID={number}">Crossref admin panel</a>`.": the link is printed as code, and the only thing to press is "OK". To follow it, copy the address out of the text |
    | "Registered" by "Mark DOIs Registered" | "This item has been manually registered with a registration agency." | none |

    A "Submitted" item reads "This item has been manually registered with
    a registration agency." at once after its deposit and after a reload,
    for as long as it reads "Submitted" ⚠ [A4](#a4). While the item is
    being edited the buttons are greyed out. <sup>q20</sup> <sup>v14</sup>

**Statuses and deposits**

31. **The statuses.** Each DOI has one, and the page shows it only as
    the item's badge: the status of the first row's DOI (Rule 17), and
    "Needs DOI" while the item carries none at all. An item whose first
    row has no DOI while another row or another version has one reads
    "Unregistered", whatever that DOI's status. The "DOI Statuses" window
    words them:

    | Badge | Meaning ("DOI Statuses") |
    |-------|---------------------------|
    | "Needs DOI" | "All items missing a DOI." |
    | "Unregistered" | "All items with a DOI that have been published but not yet deposited with a registration agency." |
    | "Submitted" | "All items that have been submitted to a registration agency." |
    | "Registered" | "All items that have been registered with a registration agency or manually marked as registered." |
    | "Error" (the filter "Has Error") | "All items that have encountered an error in the registration process." |
    | "Needs Sync" | "All items that have been republished since they were last deposited with a registration agency. They need to be resubmitted to the registration agency to update their metadata records." |

    <sup>r</sup> <sup>v5</sup>
32. **Statuses that change by themselves.** A DOI starts "Unregistered".
    A deposit sets "Submitted" at once, except "Deposit DOIs" on the
    "Issues" tab [OJS4](#ojs4) (Rule 29); the agency's answer to the
    background deposit then sets "Registered" or "Error" (Rule 33). A DOI
    that DataCite's test system accepted stays "Submitted" (Settings
    bullet 10).
    Publishing a version turns to "Needs Sync" every DOI of the work, on a
    journal and a preprint server those of all its versions, that reads
    "Submitted" or "Registered": with "DOI Versioning" "Yes", posting
    version 2 does so to version 1's DOI too. Scheduling a version changes
    none. Unpublishing a version turns them to "Needs Sync" when it leaves
    the work with no published version; unpublished and published again,
    they stay "Needs Sync". Unpublishing an issue whose DOI reads
    "Submitted" or "Registered" turns it to "Needs Sync", and it stays so
    when the issue is published again {OJS}.
    <sup>r</sup> <sup>q21</sup> <sup>v15</sup>
33. **A deposit that fails.** When the agency answers a deposit with an
    error, or the install cannot reach the agency, the DOI reads "Error"
    once the background deposit has run. "Has Error" lists the item, and
    Administration › "Failed Jobs" gains no entry for an item that has a
    DOI (for one that has none, [A15](#a15)). The agency panel's "View
    Error" (Rule 30) opens the window "Registration Error Message": "The
    following error was returned by {agency} and contains details about
    the cause of the error:" over the message: <sup>r</sup> <sup>q22</sup>
    <sup>q53</sup> <sup>v14</sup>
    - **Crossref refuses the login**: "Please check that your Crossref
      credentials are correct and try again. (401 Unauthorized)"; with
      "Testing" ticked, "Test mode is enabled. Please check that your
      Crossref test API credentials are correct or disable test mode and
      try again. (401 Unauthorized)".
    - **Any other refusal**: the agency's answer as plain text, its tags
      included, DataCite's ending such as "(422 Unprocessable Entity)".
    - **No connection**: from Crossref "cURL error 7: Failed to connect to
      api.crossref.org port 443 …", from DataCite "cURL error 7: Failed to
      connect to mds.datacite.org port 443 …"; with a proxy whose name
      does not resolve, from Crossref "cURL error 5: …".
    - **Crossref takes the file and counts a failure in it**: no message
      is kept. The item reads "Error" without "View Error", and nothing on
      screen says why.

    A deposit is sent whatever the format check of Rule 29 would say of
    its file: one the agency refuses gives "Error". <sup>q56</sup>
    <sup>v14</sup> The test installs reach no agency and run no background
    deposit by themselves: a deposit there reads "Submitted" until its
    background deposit is run, and "Error" after it. <sup>q53</sup>
    <sup>v14</sup>

33a. **Deposits run by the job tool.** An install runs its background
    jobs, deposits included, at the end of page loads by default, or with
    its command-line job tool, as a worker or a cron job its host sets up
    (Settings bullet 15); the test installs use the tool. Run by the tool,
    a deposit that cannot reach the agency reads "Error", "Has Error"
    lists it, and every agency keeps its message: Crossref on a journal
    and on a preprint server, and DataCite. The agency panel's "View
    Error" shows the connection error as Rule 33 says. A deposit run at
    the end of a site administration page keeps its message the same way.
    <sup>q53</sup> <sup>v14</sup>

33b. **Addresses in a deposit** {OJS OPS}. Each record of a Crossref file
    gives the address its DOI leads to: on a preprint server that of the
    version's page, on a journal that of the article's page, with no
    version in it. A journal's deposit always gives the journal's own
    address, as its "Export DOIs" file does. A preprint server's, run by
    the job tool, gives the site's in place of the server's,
    `…/index.php/index/preprint/view/…` instead of
    `…/index.php/{server path}/preprint/view/…`, though its "Export
    DOIs" file has the server's. That address leads a reader who is not
    signed in to the site's "Login" page, not to the preprint
    ⚠ [OPS8](#ops8). Run at the end of one of the server's own pages, the
    deposit gives the server's address; at the end of a site
    administration page, the site's, as with the job tool.
    <sup>f-ops8</sup> <sup>v14</sup>

<a id="agencies"></a>
**Registration agencies**

34. **Which agencies an install offers.** The Registration Agency list
    offers an agency while its plugin is enabled on Settings › Website ›
    "Plugins" › "Generic Plugins": "Crossref Manager Plugin" (journal,
    preprint server), "DataCite Manager Plugin" (journal). Disabling the
    chosen agency's plugin ("Are you sure you want to disable this
    plugin?") drops the choice: the list shows "None" (with no
    agency plugin left, the tab reads "No Registration Agency Enabled"),
    and enabling the plugin again does not bring the choice back. The
    agency's saved fields and "Enable automatic depositing" stay stored
    and show filled when the agency is chosen again; the Setup tab lists
    every kind again, the ones the agency dropped (Rule 35) still
    unticked. <sup>d</sup> <sup>a</sup> <sup>q1</sup>
35. **Choosing an agency.** Picking an agency in the list shows its block
    at once; "Save" stores the choice, "Automatic Deposit" and the block's
    fields.

    Until the page is reloaded, each further agency picked adds its block
    under the blocks already drawn, whether or not one is saved: Crossref,
    DataCite and Crossref again leave three, "Crossref Settings" twice.
    "None" hides them all. A box two blocks share takes in one what is
    typed in the other. "Save" stores one value for each field, the one in
    the chosen agency's block, for that agency. Crossref's boxes stay
    required: with "Crossref" and then "DataCite" picked and no depositor
    saved {OJS}, "Save" is refused with "This field is required." under
    "Depositor name" and "Depositor email" until the page is reloaded and
    "DataCite" is picked first. <sup>v3</sup>

    Saving a new agency also unticks, without a word, any kind that
    agency does not accept ⚠ [A6](#a6), and from then on the Setup tab
    lists only the accepted kinds. With the galleys the only kind ticked,
    choosing Crossref leaves none, which switches DOIs off (Rule 1).
    <sup>d</sup> <sup>v3</sup>

    | Agency | Accepts |
    |--------|---------|
    | Crossref, journal | "Articles", "Issues" |
    | DataCite, journal | "Articles", "Issues", "Article galleys, such as a published PDF" |
    | Crossref, preprint server | "Preprints" |

    When a kind the agency keeps was ticked after the one it drops (on a
    journal choosing Crossref, "Issues" or "Articles" ticked after the
    galleys; on a preprint server, "Preprints" unticked and ticked again
    after the galleys), every kind ends up unticked and the
    DOIs page fails to show its list ⚠ [A19](#a19). <sup>d</sup>
    <sup>v3</sup>

    A block field the server refuses after "Save" (too long, not an email
    address, no "Test DOI Prefix") leaves the agency choice saved all the
    same ⚠ [A5](#a5). An empty "Depositor name" or "Depositor email" is
    refused before anything is sent, and nothing is saved. <sup>d</sup>
    <sup>q5</sup> <sup>v3</sup>
36. **When an agency counts as configured.** The DOIs page offers
    "Export DOIs", "Deposit DOIs", "Deposit All" and the agency panel only
    while the chosen agency is configured: <sup>s</sup>
    - **Crossref, journal**: "Depositor name" and "Depositor email" saved,
      a prefix set, and the journal's "Publisher" and an ISSN ("Online
      ISSN" or "Print ISSN") saved on Settings › Journal › "Masthead"
      ([Journal identity & about pages](U07-journal-identity-and-about-pages.md), Fields).
    - **Crossref, preprint server**: the two depositor fields and a
      prefix. "Preprints" is then the only kind the Setup tab lists, and
      unticking it turns DOIs off (Rule 1).
    - **DataCite**: chosen and saved, with a prefix set (a new journal has
      DOIs on and no prefix); with "Testing" ticked, a "Test DOI Prefix"
      as well, which the block asks for.
37. **Crossref's requirements notice** {OJS}. While the journal lacks a
    publisher or an ISSN, the Crossref block opens with a warning headed
    "Plugin requirements not met", listing "A journal publisher has not
    been configured! You must add a publisher institution on the Journal
    Settings Page." and "A journal ISSN has not been configured! You must
    add an ISSN on the Journal Settings Page." (each "Journal Settings
    Page" links to Settings › Journal). The notice does not stop "Save".
    <sup>e</sup>
38. **No Crossmark policy asked for** {OJS}. The Crossref block has no
    "Update Policy DOI" and no "Crossmark" box, whatever the other DOI
    settings (Fields), and a Crossref file carries neither (Rule 29b).
    <sup>e</sup> <sup>v2</sup>
39. **Crossref adds nothing to the publish window** {OJS}. With Crossref
    chosen and the journal's publisher, ISSN or the version's DOI missing,
    the publish window
    ([Publish, schedule & versions](U49-publish-schedule-and-versions.md),
    Rule 4) says nothing of it, and publishing goes ahead. What is missing
    shows on the "Registration" tab (Rule 37) and the DOIs page.
    <sup>v16</sup>
40. **References are not matched to DOIs** {OJS}. Enabling the Crossref
    plugin does nothing to a submission's references
    ([Citations & references](U42-citations-and-references.md), Side
    effects). <sup>d</sup> <sup>v16</sup>
41. **"Automatic Deposit".** Ticked, the box promises deposits "at
    scheduled intervals". A journal's install runs that deposit once a
    day, through the background jobs (Rule 33a), on the DOIs "Deposit All"
    takes (Rule 29a); a DOI goes on reading "Unregistered" until those
    jobs run, where "Deposit All" shows "Submitted" at once. The test
    installs run no scheduled task, so there the daily deposit never
    happens and no scenario waits for it. A preprint server offers the
    box, but its install schedules no deposit ⚠ [OPS2](#ops2).
    <sup>v</sup> <sup>v16</sup>

<a id="crossmark"></a>
42. **No Crossmark button and no "Cited by"** {OJS}. An article's page
    shows neither, whatever the Crossref settings; the DOI it shows is the
    "DOI:" line's (Rule 43). <sup>v16</sup>

<a id="doi-line"></a>
**What readers see**

43. **The "DOI:" line.** The page of an article, a preprint or a book
    shows a DOI as "https://doi.org/{DOI}", a link
    ([Article landing page & reading](U13-article-landing-page-and-reading.md),
    Fields). An article's and a book's page show the current version's
    DOI, whichever version is open; a preprint's page shows the DOI of the
    version open, and no line when that version has none. The line follows
    the stored DOI: it stays, on the page and in its head tags, after
    "DOIs" is unticked or the kind unticked. The journal's OAI records
    ([OAI-PMH](U19-oai-pmh.md)) carry no DOI while "DOIs" is unticked,
    and carry it again once it is ticked, whatever the kinds. A book's
    page also shows each publication format's DOI in that format's
    details ("DOI:" and the link) {OMP}; which chapter and format DOIs
    readers see is Rule 54. An issue's page shows its DOI
    the same way ([Issues](U50-issues.md), Fields). <sup>w</sup>
    <sup>q25</sup> <sup>v17</sup>
43a. **Characters a link cannot carry.** The "DOI:" line, text and
    link, shows the DOI inside the resolver address: a "%", "<" or '"'
    reads "%25", "%3c" or "%22" (`10.99999/jpk.a25.b30.x%x<x"q'` reads
    "https://doi.org/10.99999/jpk.a25.b30.x%25x%3cx%22q'"). An "&" and an
    "'" read as stored on a work's own line, and an "&" on a press's
    chapter and format lines, and the link opens the DOI as made. On an
    issue's page the text is right too, but an "&" or an "'" sends the
    link elsewhere ([A32](#a32)). Head tags carry the DOI as stored. Only
    made DOIs hold such characters ([A9](#a9), [A32](#a32)). <sup>w</sup>
    <sup>v17</sup>

**Older entry points**

44. **The plugins' own pages.** Tools › "Import/Export" lists "Crossref
    XML Export Plugin" and, on a journal, "DataCite Export/Registration
    Plugin", whether or not the agency's manager plugin is enabled; their
    pages (also reached through "Import/Export Data" on the plugin's own
    row on Settings › Website › "Plugins") hold only the warning "DOI
    management has moved. Please see the DOI management and DOI settings
    pages.", whose two links open the DOIs page and Settings ›
    Distribution › "DOIs" › "Setup". The page's heading is empty and the
    browser tab reads only the journal's name ⚠ [A20](#a20). The DOIs
    page is where DOIs are exported and deposited. <sup>x</sup> <sup>q26</sup>

<a id="press-dois"></a>
**A press's chapters and publication formats** {OMP}

The chapters are those of the version's "Chapters" page
([Chapters & work type](U72-chapters-work-type.md)), the formats those
of its "Publication Formats" page
([Publication formats & proof terms](U73-publication-formats-proof-terms.md)).
The rules above hold for their DOIs as for any item; these add what
differs. <sup>z1</sup>

45. **Chapter and format rows.** In a book's expanded view (Rule 17)
    the rows come in this order: "Monograph"; with "Chapters" ticked,
    one row per chapter, named by the chapter's title, in the order of
    the version's chapter list; with "Publication Formats" ticked, one
    row per format, named "Format / {format name}" ("Format / PDF"), in
    the order of the "Publication Formats" page; then the file rows. That
    page keeps no fixed order: saving a format, changing its approval or
    availability, or giving or clearing its DOI can put it first or last,
    on both pages and for the file rows too
    ([Publication formats & proof terms](U73-publication-formats-proof-terms.md)).
    Each row has its DOI box, and "Edit" / "Save" treat it as any row
    (Rule 18): a DOI typed into an empty chapter or
    format box becomes that chapter's or format's DOI. A DOI typed into
    an empty file row is stored too, but the save reports "Some DOI(s)
    could not be updated" and the box shows empty until the page is
    reloaded ⚠ [OMP2](#omp2). <sup>z2</sup> <sup>q27</sup> <sup>v18</sup>
46. **Any kind alone lists the books.** With "Chapters", "Publication
    Formats" or "Files" ticked and "Monographs" not, the "Monographs"
    tab lists the same books as Rule 15, each with only the ticked
    kinds' rows. The book's badge then reads its first row's status
    (Rule 31). With "Files" alone the "Needs DOI" and "DOI Assigned"
    filters narrow nothing [OMP1](#omp1). <sup>z3</sup> <sup>q28</sup>
    <sup>v18</sup>
47. **A chapter needs its own page.** Only a chapter whose "Chapter
    Page" box is ticked, or that already has a DOI, can carry one
    ([Chapters & work type](U72-chapters-work-type.md), its Rule 10). A
    chapter without either keeps its row, but greyed, its box empty: after
    "Edit" the box cannot be typed in, and under the table the view reads
    "Chapters without a landing page cannot have a DOI.". No automatic
    moment and no "Assign DOIs" gives it a DOI, and "Assign DOIs" still
    reports "Items successfully assigned new DOIs" when that chapter is
    all the book lacks. <sup>z4</sup> <sup>q29</sup>
48. **When chapter and format DOIs are made.** At Rule 5's moments,
    with the kind ticked: <sup>z5</sup>
    - **"Upon reaching the copyediting stage"**: the decision that moves
      the book into Copyediting or Production gives its current
      version's formats, and its chapters that have their page, their
      DOIs. Publishing the version then gives a DOI to a chapter whose
      page was ticked after that decision, and to a format added after
      it. <sup>q30</sup>
    - **"Upon publication"**: publishing or scheduling the version gives
      them. A chapter that has its page only after the version is
      published gets no DOI by itself, unless the version is unpublished
      and published again. <sup>z12</sup> <sup>v18</sup>
    - Under any setting, "Assign DOIs" gives a DOI to every format and
      every chapter with its page still missing one in the version the
      DOIs page shows (Rule 17), published or not (Rule 25). Files get
      theirs in every version, one not yet published included.
      <sup>q30</sup> <sup>v18</sup>
49. **Custom suffix patterns.** Under "Custom pattern" a chapter's DOI
    follows the "Chapters" box and a format's the "Publication Formats"
    box, with Rule 6c's symbols: "%c" the chapter ID, "%f" the
    publication format ID, "%x" the chapter's or format's own Publisher
    ID. A symbol with nothing to fill it, such as "%c" in the
    "Publication Formats" box, stays in the DOI as typed [A9](#a9).
    Under "None" a chapter and a format get the prefix and a bare "/",
    as every item does [A2](#a2). <sup>z6</sup> <sup>q31</sup>
50. **Versions.** Chapters, formats and files follow Rule 11 as galleys
    do: a new version's start with their source's DOIs, and a DOI changed
    on the DOIs page changes for every version that shares it. A chapter
    first added in a later version gets a DOI of its own. "Assign DOIs"
    pressed while a newer version is unpublished can leave a chapter, a
    format or a file with two DOIs [A10](#a10). <sup>z7</sup>
    <sup>v18</sup>
51. **Filters on a press.** <sup>z8</sup> <sup>q33</sup>
    - "Needs DOI" keeps a book missing the DOI of a ticked kind: its own,
      a chapter that has its page, or a format. A chapter without its
      page never counts, nor does a file while another kind is ticked
      [OMP1](#omp1).
    - "DOI Assigned" keeps a book whose own, chapter or format DOI is
      set, for the ticked kinds.
    - The "Registration" filters keep a book whose own, chapter or format
      DOI reads that status, whether or not that kind is ticked; a file
      DOI never counts.
52. **Marks and statuses.** The Mark actions (Rules 26–28) and the status
    changes of Rule 32 set, for the ticked kinds, the DOIs of the book's
    current version: its own, its chapters' and its formats'. A newer
    version not yet published that shares them shows the same status; a
    DOI only it carries, such as one of a chapter added in it, keeps its
    own. With "Files" ticked they also set the DOIs of the files of every
    format of the book, those of a version not yet published included
    ⚠ [OMP5](#omp5). <sup>z9</sup> <sup>v18</sup>

    Unpublishing a book's only published version whose chapter and format
    DOIs read "Registered" turns them "Needs Sync" with the book's, and
    they stay "Needs Sync" when it is published again; publishing a newer
    version that shares them does the same (Rule 32). <sup>z9</sup>
    <sup>q34</sup> <sup>v18</sup>
53. **Formats readers cannot get.** A format that is not available to
    readers, or not approved, gets its DOI at the same moments and keeps
    its row on the DOIs page; the book's page shows no DOI for it
    (Rule 54). <sup>z10</sup> <sup>q35</sup>
54. **What readers see of them.** <sup>z11</sup>
    - In the book's table of contents each chapter that has a DOI of its
      own shows a DOI line
      ([Monograph landing page](U69-monograph-landing-page.md#book-page),
      its Rule 10); one without shows none. <sup>q36</sup> <sup>v19</sup>
    - A chapter's own page shows its "DOI:" line
      ([Monograph landing page](U69-monograph-landing-page.md#chapter-page))
      with the DOI of the chapter it shows, an older version's chapter
      page included; a chapter without a DOI has no line. Which DOIs the
      page's head tags carry:
      [Search-engine metadata & analytics](U20-search-engine-metadata-and-analytics.md),
      its Rule 16. <sup>q36</sup> <sup>v19</sup>
    - A format's DOI shows in its details on the book's page (Rule 43)
      while the format is approved and available to readers. An
      available format that is not approved is still a download link
      there, but has no details and no DOI. A format's DOI has no
      fallback to another version's. <sup>q35</sup> <sup>q36</sup>
    - As Rule 43 says for a book, these lines follow the stored DOI:
      they stay after the kind is unticked. <sup>q36</sup>

## Side effects

- **Deposits leave the install.** "Deposit DOIs" and "Deposit All" send
  the items' metadata to the chosen agency's deposit service from
  background jobs, to its test service while "Testing" is ticked
  (Settings bullet 10); "Automatic Deposit" is Rule 41. A deposit carries
  none of the references
  ([Citations & references](U42-citations-and-references.md), Side
  effects). <sup>r</sup> <sup>v13</sup>
- **Downloads.** "Export DOIs" saves the metadata file to the manager's
  computer (Rule 29). <sup>p</sup>
- **Statuses change on other features' actions**: publishing and
  unpublishing versions and issues (Rule 32). <sup>r</sup>
- **Activity Log, no mail.** No DOI action sends an email or a
  notification. <sup>r</sup> <sup>v20</sup> A DOI given to a work that
  had none adds one "Submission metadata updated" to the work's Activity
  Log, under the name of whoever acted: <sup>r</sup>
  - **"Assign DOIs", or a DOI typed by hand**: under the manager's
    name. For a press's file the line reads "The metadata for file
    "{file}" was edited by {username}." <sup>r</sup>
  - **A publish under "Upon publication"**: under the user who
    publishes, beside "The submission was published." ("…posted." on a
    preprint server). On a press a file's DOI made by the same publish
    adds the file's line as well, also when the book already has its DOI.
    <sup>z13</sup> <sup>v20</sup>
  - **A decision under "Upon reaching the copyediting stage"** (journal,
    press): under the user who records the decision moving the work
    into Copyediting, beside the decision's line ("{name} skipped the
    review stage and sent this submission to the copyediting stage."
    for "Accept and Skip Review"). On a press a file's DOI made by the
    same decision adds the file's line as well. <sup>q37</sup>

  No line is added:
  - by a publish under "Never", with "DOIs" unticked, or of a work that
    already has its DOI (on a press a file's DOI still adds the file's
    line); <sup>r</sup> <sup>v20</sup>
  - on a press, for a chapter's or a format's DOI, whether it is made,
    assigned, typed or cleared: a publish that makes them together with
    the book's own DOI adds only the book's line, and "Assign DOIs" on a
    book whose own DOI is already set adds none (a file's DOI adds the
    file's line); <sup>q37</sup> <sup>v20</sup>
  - on a journal and a preprint server, for a galley's DOI, whether made
    at a publish, assigned, typed, changed or cleared; <sup>q37</sup>
    <sup>v20</sup>
  - on a journal and a press, for changing or clearing a DOI, and in
    every app for the three Mark actions. On a preprint server with "DOI
    Versioning" "Yes", every saved change or clearing of the preprint's
    own DOI adds the line; under "No" none does. <sup>r</sup>
    <sup>v20</sup>

## Settings that modify behavior

1. **"DOIs"** (Settings › Distribution › "DOIs" › "Setup"; ticked). Off:
   the DOIs page refused, nothing made and, from the next page load, no
   "DOIs" side-menu entry (Rule 1). <sup>c</sup>

2. **"Items with DOIs"** (same tab; the first box ticked). Each box adds
   its items (Rule 4); none ticked works as off (Rule 1). "Issues"
   adds the "Issues" tab {OJS}; "Chapters" and "Publication Formats" the book's chapter and format
   rows {OMP} (Rules 45, 46). <sup>c</sup> <sup>q28</sup>

3. **"DOI Prefix"** (same tab; empty). Set: DOIs are made (Rules 5, 25)
   and "Assign DOIs" is offered; empty: the page's warning (Rule 2) and
   the Setup tab refuses to save (Rule 3). <sup>c</sup>

4. **"Automatic DOI Assignment"** (same tab; "Upon reaching the
   copyediting stage", "…production stage" on a preprint server). "Upon
   publication" and "Never" move or stop the automatic moment (Rule 5).
   <sup>h</sup>

5. **"DOI Format"** (same tab; "Default"). "None" and "Custom pattern"
   change what a made DOI looks like (Rule 6); "Custom pattern" shows the
   pattern boxes (Fields). <sup>h</sup>

6. **"DOI Versioning"** {OPS} (same tab; "Yes"). Its value decides what a
   new version starts with (Rules 11, 12) and how many versions a Crossref
   file holds (Rule 29b); "Yes" adds "View all" to a preprint with more
   than one version (Rule 20). <sup>k</sup>

7. **"Registration Agency"** (Settings › Distribution › "DOIs" ›
   "Registration"; no choice, the list showing "None"). An agency: its block, the kinds it accepts
   (Rule 35), and once configured the export and deposit controls
   (Rules 29, 30, 36). <sup>d</sup>

8. **"Automatic Deposit"** (same tab; unticked). Ticked: scheduled
   deposits (Rule 41). <sup>v</sup>

9. **The connection to the agency** {OJS OPS} (the server's own; a proxy
   can be named in the install's configuration file, no screen). Without
   a working one a deposit reads "Error" (Rule 33) and "Export DOIs"
   downloads nothing (Rule 29). <sup>v11</sup> <sup>v14</sup>

10. **"Testing"** (the agency block; unticked). Ticked: deposits go to the
    agency's test service; for DataCite a "Test DOI Prefix" is required
    (Fields). A deposit Crossref's test system accepts turns the DOI
    "Registered"; one DataCite's accepts leaves it "Submitted"
    ⚠ [OJS19](#ojs19). <sup>e</sup> <sup>f</sup> <sup>v14</sup>

11. **"Crossref Manager Plugin"**, **"DataCite Manager Plugin"**
    (Settings › Website › "Plugins" › "Generic Plugins"; all disabled on
    a new journal and preprint server, the seeded ones included).
    Enabled: the agency is offered (Rule 34). *Plugins management* owns
    the list. <sup>a</sup>

12. **"Journal initials"** (Settings › Journal › "Masthead"; "Press
    Initials", "Server initials"). They fill "%j", on a press "%p", in a
    custom suffix pattern (Rule 6c). <sup>q14</sup>

13. **Journal "Publisher" and ISSNs** {OJS} (Settings › Journal ›
    "Masthead"; empty). "Publisher" and either ISSN set: Crossref counts
    as configured (Rule 36) and its notice goes (Rule 37). <sup>s</sup>

14. **"Chapter Page"** {OMP} (a chapter's box in its "Add Chapter" /
    "Edit Chapter" window, "Show this chapter on its own page and link to
    that page from the book's table of contents.";
    [Chapters & work type](U72-chapters-work-type.md) owns it;
    unticked for a new chapter). Ticked: the chapter can carry a DOI;
    unticked, with no DOI yet, its row on the DOIs page is greyed and
    nothing gives it one (Rule 47). <sup>z4</sup>

15. **How background jobs run** (the configuration file, no screen; at
    the end of page loads). Run by the command-line job tool instead, as
    a worker or a cron job: a deposit is sent at the tool's next run, and
    a deposit that fails keeps its message as on a page load (Rule 33a);
    and on a preprint server a Crossref deposit gives each preprint the
    site's address (Rule 33b [OPS8](#ops8)). <sup>q53</sup>
    <sup>f-ops8</sup>

16. **The tar program** {OJS} (the configuration file, no screen; the
    shipped file names one). A DataCite journal's exports need it, a
    single record's too: with a program the server can run, they go on to
    the format check (Rule 29); with none named, or one the server cannot
    run, no export reaches the check and none downloads (Rule 29
    [OJS16](#ojs16)). Crossref's exports do not use it. <sup>v11</sup>

## Cross-feature interactions

- **[Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)**:
  the side menu's "DOIs" entry and its condition (Rule 1).
- **[Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)**:
  who opens Settings; the Distribution "DOIs" tab's place; the Masthead
  "Publisher" and ISSN that Crossref needs (Rule 36).
- **[Article landing page & reading](U13-article-landing-page-and-reading.md)**:
  the page that shows the "DOI:" line (Rule 43); this spec owns which DOI
  shows.
- **[Issues](U50-issues.md#publish-issue)**: publishing an issue makes its
  DOI (Rule 8), and unpublishing it marks one already submitted or
  registered "Needs Sync" (Rule 32); the issue page's "DOI:" line.
- **[Publish, schedule & versions](U49-publish-schedule-and-versions.md)**:
  publishing makes DOIs (Rule 5) and changes statuses (Rule 32); new
  versions start with their source's DOI or without one (Rules 11, 12);
  the publish window says nothing of Crossref (Rule 39).
- **[Galleys](U46-galleys.md)**: galley DOIs made at publication (Rule 5).
- **[Editorial decision recording](U34-editorial-decision-recording.md)**:
  the decision into Copyediting makes DOIs (Rule 5); "Cancel
  Copyediting" takes the work off the DOIs page and leaves its DOI
  (Rule 15).
- **[Identifiers](U44-identifiers.md)**: publisher IDs and URNs, a
  separate feature; the "%x" pattern symbol reads the Publisher ID
  (Rule 6c).
- **[OAI-PMH](U19-oai-pmh.md)** and **[Search-engine metadata &
  analytics](U20-search-engine-metadata-and-analytics.md)**: carry the
  DOI in their records and head tags (the OAI records drop it while
  "DOIs" is off, Rule 43).
- **[Citations & references](U42-citations-and-references.md)**: the
  references, which no deposit carries and the Crossref plugin does not
  match to DOIs (Rule 40).
- **[Submission activity log & notes](U38-submission-activity-log-and-notes.md)**:
  the Activity Log lines that "Assign DOIs", a typed DOI and a DOI made
  by itself add (Side effects).
- **[Chapters & work type](U72-chapters-work-type.md)**: the chapters
  and their "Chapter Page" box, which decides whether a chapter can carry
  a DOI (Rule 47); that spec keeps the box ticked once the chapter has a
  DOI.
- **[Publication formats & proof terms](U73-publication-formats-proof-terms.md)**:
  the formats whose DOIs Rules 45–53 describe, and their approval and
  availability to readers (Rules 53, 54).
- **[Monograph landing page](U69-monograph-landing-page.md)**: the book's
  table of contents, chapter pages and format details that show the
  chapter and format DOIs; this spec owns which DOI shows (Rule 54).
- [Plugins management](U62-plugins-management.md),
  [Import & export](U63-import-export.md): the plugin
  list that enables the agencies (Rule 34) and the Tools pages of
  Rule 44.

## Canonical scenarios

Scenario 1 only reads, on the seeded journal with ready accounts; every
other scenario runs on a scratch journal, press or preprint server with
throwaway accounts, scenario 13 also with the Site Administrator.
<sup>sc</sup>

1. **Who opens the DOIs page, on a journal without a prefix**

   Given: the Journal Manager, the Editor, a Section Editor, an Author
   and a Reader, on the seeded journal as installed, with DOIs on, the
   first kind ticked and no prefix.

   - **The Journal Manager's DOIs page**: sign in as the Journal Manager
     and open the side menu's "DOIs": the page is headed "DOIs" and opens
     under the warning "DOIs cannot be assigned unless you provide your
     assigned DOI prefix. Add DOI prefix."; its "Bulk Actions" menu
     offers no "Assign DOIs" (Rules 2, 24).
   - **"Add DOI prefix"**: press the warning's link: it opens Settings ›
     Distribution › "DOIs", where the "DOIs" box is ticked, the first box
     under "Items with DOIs" ("Articles", "Monographs", "Preprints") is
     ticked and "DOI Prefix" is empty (Rule 2). Leave the tab without
     saving.
   - **The Editor** (journal, press): sign in as the Editor: the side
     menu carries "DOIs", and the page opens with its "Bulk Actions" menu
     and its "Filters" column (Actors row 2).
   - **Section Editor, Author, Reader**: sign in as each in turn: the
     side menu has no "DOIs", and the address the Journal Manager's
     "DOIs" opened answers the access-denied page, "The current role does
     not have access to this operation." (Actors row 2).
   - **Signed out**: the same address shows the Login page (Actors
     row 2).
   - **Control**: signed in as the Journal Manager again, the same
     address opens the DOIs page (Actors row 2). <sup>sc</sup>

2. **Save a DOI prefix**

   Given: a Journal Manager and an Editor whose role has "Permit changes
   to Settings" unticked (journal, press), on a scratch journal at the
   install defaults.

   - **The "Setup" tab as it arrives**: open Settings › Distribution ›
     "DOIs" (side tab "Setup"): the "DOIs" box is ticked and reads "Allow
     Digital Object Identifiers (DOIs) to be assigned to work published
     in this journal." ("…to work published by this press."; a preprint
     server's reads otherwise [OPS1](#ops1)); "Items with DOIs" lists
     "Articles", "Issues", "Article galleys, such as a published PDF" and
     "Peer Review" (press: "Monographs", "Chapters", "Publication
     Formats", "Files"; preprint server: "Preprints", "Preprint galleys,
     such as a published PDF"), the first ticked and the others not; "DOI
     Prefix" is empty; "Automatic DOI Assignment" shows "Upon reaching
     the copyediting stage" ("Upon reaching the production stage" on a
     preprint server) and offers, in this order, "Immediately, when an
     item is created (only with the default DOI suffix)", that one,
     "Upon publication" and "Never";
     "DOI Format" has "Default - Automatically generates a unique
     eight-character suffix" selected; "DOI Versioning" has its "No"
     radio selected ("Yes" on a preprint server) (Fields).
   - **No prefix**: choose "Upon publication" in "Automatic DOI
     Assignment" and press "Save": "A DOI prefix is required" shows under
     "DOI Prefix" and nothing is saved (Rule 3; [A1](#a1)).
   - **A malformed prefix**: type "10.123" in "DOI Prefix" and press
     "Save": "This is not formatted correctly." shows under the box;
     replace it with "10.1234/" and press "Save": the same message
     (Fields).
   - **Saved**: replace it with "10.1234" and press "Save": "Saved"
     shows beside the button; reload: "DOI Prefix" holds "10.1234" and
     "Automatic DOI Assignment" "Upon publication" (Fields; Rule 3).
   - **A kind no box offers** {OJS}: the journal settings request that
     "Save" sends, sent again with author responses (`authorResponse`)
     added to "Items with DOIs", answers "The selected
     enabledDoiTypes.1 is invalid."; reload: "Articles" alone is ticked
     (Fields).
   - **The DOIs page**: open the side menu's "DOIs": the prefix warning
     is gone, and "Bulk Actions" offers "Assign DOIs" (Rules 2, 25).
   - **The Editor without Settings** (journal, press): sign in as the
     Editor: the side menu carries "DOIs", and the page opens with "Bulk
     Actions" and "Filters" (Actors row 2). A preprint server has no
     manager-level role but the Preprint Server Manager.
   - **Control**: before the prefix was saved, the DOIs page opened
     under the prefix warning and "Bulk Actions" offered no "Assign DOIs"
     (Rule 2). <sup>sc</sup>

3. **The list: rows, search and filters**

   Given: a Journal Manager, on a scratch journal with the prefix
   "10.1234" and "Automatic DOI Assignment" "Upon publication", holding
   "Axolotl limb memory" by Ada Lovelace, published (on a journal in the
   published issue Vol. 1 No. 1 (2025)), and "Tardigrade desiccation" and
   "Coral spawning" by Mary Anning, the first at Copyediting and the
   second at the Submission stage (on a preprint server both submitted
   and not posted).

   - **The page**: open the side menu's "DOIs": the page is headed
     "DOIs" and has one tab, "Articles" ("Monographs", "Preprints"), with
     no "Issues" tab; its list is titled "Article DOIs" ("Monograph DOIs",
     "Preprint DOIs"), its header carries "Search" and "Bulk Actions" and
     no "Deposit All", and a "Filters" column stands beside it (Fields,
     the DOIs page; Rule 14).
   - **Which works are listed**: the list holds "Axolotl limb memory",
     "Tardigrade desiccation" and "Coral spawning" (Rule 15).
   - **A published work's row**: "Axolotl limb memory"'s row shows a tick
     box, "{contributors} — Axolotl limb memory" as a link that opens the
     article's public page in a new tab, the submission's number and the
     badge "Unregistered". Expand it: the version's name over a table
     "Type", "DOIs", "Status", "Actions", with one row, "Article"
     ("Monograph", "Preprint"), holding a DOI that begins "10.1234/" and
     reading "Unregistered", and "Edit" (Fields, an item's row and
     expanded view; Rules 16, 17, 31).
   - **An unpublished work's row**: "Tardigrade desiccation" reads
     "Unpublished"; expanded, its "Article" row is empty and reads "Needs
     DOI" (Rules 16, 17, 31).
   - **Search**: type "Axolotl" in "Search": the list does not change;
     press Enter: only "Axolotl limb memory" is listed, and a "Clear
     search phrase" button shows. Press it: the box empties and the other
     works are back. Type "Anning" and press Enter: "Tardigrade
     desiccation" and "Coral spawning" are listed, and "Axolotl limb
     memory" is not. Clear it, type the DOI its "Article" ("Monograph",
     "Preprint") row shows and press Enter: only "Axolotl limb memory"
     is listed (Fields, "Search"; Rule 21).
   - **"Status" filters**: press "Needs DOI": "Axolotl limb memory" leaves
     the list and the filter is marked chosen; press "DOI Assigned": it
     takes the place of "Needs DOI", and only "Axolotl limb memory" is
     listed; press "Clear filter: DOI Assigned": every work is back
     (Rule 22).
   - **"Registration" filters**: press "Unregistered": only "Axolotl limb
     memory" is listed; press "Unregistered" again: the other works are
     back (Rule 22).
   - **"Publication Status"** (press, preprint server): press
     "Unpublished": "Axolotl limb memory" leaves the list; press it again
     and press "Published" ("Posted"): only "Axolotl limb memory" is
     listed; press it again: all three are back (Fields, "Filters").
   - **"Workflow"** (journal, press): the "Filters" column has the group
     "Workflow" with "In Copyediting, Production, Published or with
     DOIs"; press it: "Axolotl limb memory" and "Tardigrade desiccation"
     are listed and "Coral spawning" is not, and "Clear filter: In
     Copyediting, Production, Published or with DOIs" shows; press the
     filter again: all three are back (Fields, "Filters"; Rule 22).
   - **The "Issues" box** {OJS}: type "2025" in "Issues": it suggests
     "Vol. 1 No. 1 (2025)"; choose it: only "Axolotl limb memory" is
     listed (Fields, "Filters").
   - **Control**: "Coral spawning", at the Submission stage, reads
     "Unpublished"; expanded, its "Article" row is empty and reads
     "Needs DOI" (Rules 15, 16, 31). <sup>sc</sup>

4. **DOIs made at the move to Copyediting**

   Given: a Journal Manager, on a scratch journal with the prefix
   "10.1234" and the other DOI settings at the install defaults, holding
   "Tardigrade desiccation" at the Submission stage; on a press
   "Chapters", "Publication Formats" and "Files" are ticked too and the
   book carries two chapters, "Tides" with its "Chapter Page" ticked and
   "Harbours" without, and a publication format "PDF" with a file; on a
   preprint server "Tardigrade desiccation" is an Author's unfinished
   draft instead; on a journal and a press also "Moss regrowth" at
   Copyediting with its DOI, and "Coral spawning", declined at the
   Submission stage without a DOI.

   - **The decision**: open "Tardigrade desiccation"'s workflow and
     record "Accept and Skip Review"
     ([Editorial decision recording](U34-editorial-decision-recording.md)):
     the submission moves to Copyediting. On a preprint server the Author
     finishes the draft with the wizard's final "Submit"
     ([Submission wizard](U21-submission-wizard.md)) (Rule 5).
   - **The made DOI**: open "DOIs": "Tardigrade desiccation" is listed
     with the badge "Unpublished"; expanded, its "Article" row
     ("Monograph", "Preprint") holds "10.1234/" followed by eight
     characters, lower-case letters and digits, the last two of them
     digits, and reads "Unregistered" (Rules 5, 6a, 15, 16, 32).
   - **A press's file** {OMP}: the book's expanded view also has a row
     "PDF / {file name}" holding a DOI of the same shape, different from
     the monograph's (Rules 4, 5, 6a, 17).
   - **The Activity Log** (journal, press): the work's Activity Log has
     gained "Submission metadata updated" under the name of the Journal
     Manager, who recorded the decision (Side effects).
   - **A press's chapters and format** {OMP}: the book's expanded view
     lists, in this order, "Monograph", "Tides", "Harbours", "Format /
     PDF" and "PDF / {file name}". "Tides" and "Format / PDF" each hold a
     DOI of the same shape and read "Unregistered". "Harbours" is greyed,
     has no DOI and reads "Needs DOI" [OMP3](#omp3), and under the table
     the view reads "Chapters without a landing page cannot have a
     DOI.". Press "Edit": "Harbours"' box cannot be typed in; press
     "Save": the editing closes (Rules 18, 45, 47, 48).
   - **A page ticked and a format added after the move** {OMP}: tick
     "Harbours"' "Chapter Page" in its "Edit Chapter" window on the
     book's "Chapters" page
     ([Chapters & work type](U72-chapters-work-type.md)) and save it, and
     add a publication format named "EPUB" on the book's "Publication
     Formats" page
     ([Publication formats & proof terms](U73-publication-formats-proof-terms.md)).
     On "DOIs" "Harbours" is no longer greyed, the note is gone, and
     "Harbours" and "Format / EPUB" have no DOI and read "Needs DOI".
     Publish the book from Copyediting
     ([Publish, schedule & versions](U49-publish-schedule-and-versions.md)):
     both now hold a DOI (Rules 47, 48).
   - **Sent back to Review, then declined** (journal, press): on "Moss
     regrowth"'s workflow record "Move to Review"
     ([Editorial decision recording](U34-editorial-decision-recording.md)):
     on "DOIs" the filter "In Copyediting, Production, Published or with
     DOIs" lists it, its "Article" row ("Monograph") holding its DOI.
     Press the filter again to lift it, and on the workflow record
     "Decline Submission": the list still holds it with the same DOI, and
     the filter still lists it (Rules 15, 22).
   - **Declined without a DOI** (journal, press): neither the list nor
     the filter "In Copyediting, Production, Published or with DOIs"
     holds "Coral spawning" (Rules 15, 22).
   - **Control**: before the decision (on a preprint server, before the
     final "Submit"), "DOI Assigned" did not list "Tardigrade
     desiccation"; on a journal and a press the list without a filter
     held it, its "Article" row ("Monograph") empty and reading "Needs
     DOI" (Rules 5, 15, 22). <sup>sc</sup>

5. **DOIs made at publication, a galley's included**

   Given: a Journal Manager, on a scratch journal with the prefix
   "10.1234", "Automatic DOI Assignment" "Upon publication" and the
   galley box ticked ("Article galleys, such as a published PDF",
   "Preprint galleys, such as a published PDF"; a press ticks "Chapters"
   and "Publication Formats" instead), holding "Axolotl limb memory" and
   "Tardigrade desiccation" unpublished in Production, each with a galley
   "PDF" (journal, preprint server), on a press "Axolotl limb memory"
   carrying two chapters, "Tides" with its "Chapter Page" ticked and
   "Harbours" without, and two publication formats with a file each,
   "PDF" approved and available to readers and "EPUB" available but not
   approved, and on a journal a published issue Vol. 1 No. 1 (2025).

   - **Before publishing**: open "DOIs": both works read "Unpublished";
     expanded, "Axolotl limb memory"'s "Article" row is empty and reads
     "Needs DOI" (Rules 5, 17, 31).
   - **Published**: publish "Axolotl limb memory", on a journal into
     Vol. 1 No. 1 (2025), on a preprint server with "Post the preprint"
     ([Publish, schedule & versions](U49-publish-schedule-and-versions.md)).
   - **The made DOIs**: back on "DOIs", its badge reads "Unregistered";
     expanded, the "Article" row and a "PDF" row (journal, preprint
     server) each hold "10.1234/" followed by eight characters, the two
     different, both "Unregistered" (Rules 5, 6a, 17, 31).
   - **The reader's page**: signed out, open the published article's
     page: it shows "DOI:" with "https://doi.org/{the "Article" row's
     DOI}" as a link (Rule 43; Actors row 4).
   - **The Activity Log**: "Axolotl limb memory"'s Activity Log has
     gained "Submission metadata updated" under the name of the Journal
     Manager, who published it; on a press it is the only such line, the
     chapters' and formats' DOIs adding none (Side effects).
   - **A galley's DOI by hand** {OJS}: expand "Axolotl limb memory",
     press "Edit", empty the "PDF" row's box and press "Save": the row
     reads "Needs DOI". Press "Edit", type "10.1234/e2e-g1" in the same
     box and press "Save": "DOI(s) successfully updated", and the row
     holds "10.1234/e2e-g1". Neither save adds a line to the Activity Log
     (Rule 18; Side effects).
   - **A press's chapters and formats** {OMP}: the book's expanded view
     has "Tides", "Harbours", "Format / PDF" and "Format / EPUB" rows.
     "Tides" and both format rows each hold "10.1234/" followed by eight
     characters and read "Unregistered"; "Harbours" is greyed and has no
     DOI (Rules 47, 48, 53).
   - **The book's page** {OMP}: signed out, open "Axolotl limb memory"'s
     page. In its table of contents "Tides" shows a DOI line with the
     DOI of its row on "DOIs". "PDF"'s details show "DOI:" with
     "https://doi.org/{the "Format / PDF" row's DOI}". "EPUB" is listed
     as a download link, with no details and no DOI. Press "Tides" in
     the table of contents: its own page shows its "DOI:" line with the
     same DOI (Rules 43, 53, 54).
   - **"Harbours" without its page** {OMP}: on "DOIs" press "Needs DOI":
     "Tardigrade desiccation" is listed and "Axolotl limb memory" is not;
     press "Needs DOI" again to lift it (Rule 51). Tick "Axolotl limb
     memory" and run "Assign DOIs": "Items successfully assigned new
     DOIs", and "Harbours" still has no DOI; the Activity Log gains no
     line (Rule 47; Side effects).
   - **"Harbours" given its page after the publish** {OMP}: tick its
     "Chapter Page" in its "Edit Chapter" window on the book's "Chapters"
     page ([Chapters & work type](U72-chapters-work-type.md)) and save
     it. Reload "DOIs": "Harbours" is no longer greyed and still has no
     DOI, and "Needs DOI" now lists "Axolotl limb memory" (Rules 48, 51).
     Run "Assign DOIs" on the book again: "Harbours" holds a DOI, and
     the Activity Log gains no line (Rule 48; Side effects).
   - **Search by the second kind's DOI**: on "DOIs" type the DOI the
     "PDF" row holds (on a press "Tides"' DOI, then "Format / PDF"'s)
     into "Search" and press Enter: only "Axolotl limb memory" is
     listed. Search "10.1234/": "Axolotl limb memory" is listed and
     "Tardigrade desiccation", which has no DOI, is not (Rule 21).
   - **The kind unticked**: on Settings › Distribution › "DOIs" ›
     "Setup" untick the galley box (on a press "Chapters" and
     "Publication Formats") and save. Search the same DOI again: "No
     items found." Search the "Article" ("Monograph", "Preprint") row's
     DOI: "Axolotl limb memory" is listed (Rule 21).
   - **Control**: "Tardigrade desiccation", not published, still reads
     "Needs DOI" in its "Article" row (Rule 5). <sup>sc</sup>

6. **"Never", then "Assign DOIs"; DOIs switched off**

   Given: a Journal Manager, on a scratch journal with the prefix
   "10.1234" and "Automatic DOI Assignment" "Never", holding "Axolotl limb
   memory" and "Tardigrade desiccation", both published.

   - **Published without a DOI**: open "DOIs": both read "Needs DOI";
     signed out, "Axolotl limb memory"'s page shows no "DOI:" line
     (Rules 5, 43).
   - **"Assign DOIs"**: tick "Axolotl limb memory" and open "Bulk
     Actions": it reads "Take action on 1 selected item(s)."; choose
     "Assign DOIs": a window titled "Assign DOIs" asks about "1 item(s)",
     with the buttons "Assign DOIs" and "Cancel"; press "Assign DOIs":
     "Items successfully assigned new DOIs" shows, the list reloads with
     nothing ticked, and the work's "Article" row holds "10.1234/"
     followed by eight characters, "Unregistered" (Rules 6a, 24, 25).
   - **One already carrying a DOI**: tick both works and run "Assign
     DOIs" again: "Axolotl limb memory" keeps the same DOI and "Tardigrade
     desiccation" gets one of its own (Rule 25).
   - **The Activity Log**: "Axolotl limb memory"'s Activity Log has
     gained "Submission metadata updated" under the Journal Manager's
     name, and no email about the DOIs has reached the mail catcher (Side
     effects).
   - **The reader's page**: "Axolotl limb memory"'s page now shows "DOI:"
     with "https://doi.org/{its DOI}" (Rules 10, 43).
   - **DOIs switched off**: on Settings › Distribution › "DOIs" untick
     "DOIs" and press "Save": the side menu no longer carries "DOIs", and
     the DOIs page's address answers the access-denied page with "You
     cannot call this operation without DOIs enabled."; "Axolotl limb
     memory"'s page still shows its "DOI:" line (Rules 1, 43; Actors
     row 2).
   - **Every kind unticked**: tick "DOIs" again, untick every box under
     "Items with DOIs" and press "Save": the side menu has no "DOIs", and
     the address answers the same message (Rule 1; Settings bullet 2).
   - **Control**: before "DOIs" was unticked, the side menu carried
     "DOIs" and the page opened (Rule 1). <sup>sc</sup>

7. **Type, change and clear a DOI by hand**

   Given: a Journal Manager, on a scratch journal with the prefix
   "10.1234", "Automatic DOI Assignment" "Never" and "DOI Format" "None",
   holding "Axolotl limb memory" and "Tardigrade desiccation", both
   published without a DOI; on a press "Chapters" and "Publication
   Formats" are ticked too and "Axolotl limb memory" carries the chapter
   "Tides", its "Chapter Page" ticked, and a publication format "PDF";
   on a journal "Article galleys, such as a published PDF" is ticked
   too and "Axolotl limb memory" carries a galley "PDF" without a DOI.

   - **The "None" format**: on Settings › Distribution › "DOIs" "DOI
     Format" has "None - Suffixes must be entered manually on the DOI
     management page and will not be generated automatically" selected;
     its words "DOI management page" open the DOIs page (Fields; Rule 6b).
   - **A typed DOI**: expand "Axolotl limb memory": the "Article" row's
     DOI box is greyed; press "Edit": the box can be typed in and "Edit"
     reads "Save". Type "10.1234/e2e-a1" and press "Save": "DOI(s)
     successfully updated" shows at the top right, and the row holds
     "10.1234/e2e-a1" and reads "Unregistered" (Fields, a DOI box;
     Rules 18, 32).
   - **The other side**: the work's page shows "DOI:" with
     "https://doi.org/10.1234/e2e-a1", and its Activity Log gained
     "Submission metadata updated" (Rules 10, 43; Side effects).
   - **Refused values**: expand "Tardigrade desiccation", press "Edit",
     type "abc" and press "Save": "Some DOI(s) could not be updated"
     shows and the box is empty again [A3](#a3); do the same with
     "10.1234/a b", then with "10.1234/e2e-a1", the DOI "Axolotl limb
     memory" carries: each is refused the same way; the row still
     reads "Needs DOI" (Fields, a DOI box; Rules 9, 18).
   - **Changed**: on "Axolotl limb memory" press "Edit", replace the DOI
     with "10.1234/e2e-a2" and press "Save": "DOI(s) successfully
     updated"; the work's page now shows "https://doi.org/10.1234/e2e-a2"
     (Rules 10, 18). A preprint server's Activity Log gains another
     "Submission metadata updated"; a journal's and a press's gain none
     (Side effects).
   - **A chapter's and a format's DOI** {OMP}: on "Axolotl limb memory"
     press "Edit", type "10.1234/e2e-c1" in the "Tides" row and
     "10.1234/e2e-f1" in the "Format / PDF" row and press "Save": "DOI(s)
     successfully updated", and both rows hold their DOIs and read
     "Unregistered" (Rules 18, 32, 45). Press "Edit", replace "Tides"'
     DOI with "10.1234/e2e-c2", empty the "Format / PDF" box and press
     "Save": "Tides" holds "10.1234/e2e-c2" and "Format / PDF" reads
     "Needs DOI" (Rule 18). Press "Needs DOI": the list holds "Axolotl
     limb memory", its own and chapter DOIs set; press it again to
     lift it (Rule 51). The book's Activity Log gains no line from
     these saves (Side effects).
   - **Cleared**: press "Edit", empty "Axolotl limb memory"'s "Article"
     box and press "Save": the row reads "Needs DOI"; the work's own
     "DOI:" line goes, a chapter's stays (Rules 10, 18, 43, 54).
   - **Only a galley's DOI left** {OJS}: "Axolotl limb memory"'s badge
     reads "Needs DOI". Press "Edit", type "10.1234/e2e-g2" in the "PDF"
     row's box and press "Save": the badge reads "Unregistered", while
     the "Article" row stays empty and reads "Needs DOI" (Rules 18, 31).
   - **Control**: on "Tardigrade desiccation" press "Edit", then "Save"
     with nothing changed: the editing closes (Rule 18). <sup>sc</sup>

8. **A custom suffix pattern**

   Given: a Journal Manager, on a scratch journal whose "Journal Initials"
   are "J&K q", with the prefix "10.1234" and "Automatic DOI Assignment"
   "Never", holding "Axolotl limb memory", published; on a journal also a
   published issue Vol. 1 No. 1 (2025), "Tardigrade desiccation"
   published in it, and "Coral spawning" in Production, assigned to no
   issue.

   - **The pattern group**: open Settings › Distribution › "DOIs" and
     choose "Custom pattern - (not recommended)": the group "Custom DOI
     Suffix Pattern" appears, its help opening "Enter a custom suffix
     pattern for each publication type.", with the boxes "Submissions",
     "Article Galleys" and "Issues" and, under "Peer Review", the words
     "Custom pattern not supported" (press: "Submissions", "Chapters",
     "Publication Formats", "Files"; preprint server: "Submissions",
     "Preprint Galleys") (Fields).
   - **The help's warning**: the same help ends "Beware that custom
     suffix patterns often lead to problems generating and depositing
     DOIs. When using a custom suffix pattern, carefully test that
     editors can generate DOIs and deposit them to a registration agency
     like Crossref." (Fields).
   - **An empty box refused**: press "Save" with the boxes empty: "A DOI
     suffix pattern is required." shows under "Submissions" (Fields).
   - **Saved**: type "%j.%a" in "Submissions" (a press "%p.%m") and press
     "Save": "Saved" (Fields).
   - **The made DOI, the initials cleaned**: on "DOIs" tick "Axolotl
     limb memory" and run "Assign DOIs": its "Article" row holds
     "10.1234/jkq.{its number}", its number being the one its row shows,
     and "jkq" the initials "J&K q" in lower case with the "&" and the
     space left out (Rules 6c, 16, 25).
   - **A pattern that needs an issue** {OJS}: replace the pattern with
     "%j.v%vi%i.%a" and press "Save"; tick "Tardigrade desiccation" and
     "Coral spawning" and run "Assign DOIs": a window "DOI Updates Failed"
     reads "Some DOI(s) could not be updated" over "Could not create a
     DOI for the following submission: Coral spawning. The submission must
     be assigned to an issue before a DOI can be generated.", and
     "Tardigrade desiccation" gets "10.1234/jkq.v1i1.{its number}"
     (Rules 6c, 25).
   - **"Immediately…" refused with a pattern**: on Settings ›
     Distribution › "DOIs" choose "Immediately, when an item is created
     (only with the default DOI suffix)" in "Automatic DOI Assignment"
     and press "Save": "Immediate DOI assignment is only possible with
     the default DOI suffix. Please choose the default suffix or a
     different time for automatic DOI assignment." shows under the list
     and "Save" is greyed out. Choose "Default - Automatically generates
     a unique eight-character suffix": "Save" stays greyed. Choose
     "Never", then "Immediately…" again, and press "Save": "Saved"
     (Fields).
   - **Control**: before "Custom pattern" was chosen, the tab showed no
     "Custom DOI Suffix Pattern" group (Fields). <sup>sc</sup>

9. **Mark statuses by hand; "Needs Sync" after unpublishing**

   Given: a Journal Manager, on a scratch journal with the prefix
   "10.1234", holding "Axolotl limb memory", published with its DOI
   ("Unregistered"), and "Tardigrade desiccation" in Production,
   unpublished; on a press "Chapters" and "Publication Formats" are
   ticked too and "Axolotl limb memory" carries the chapter "Tides", its
   "Chapter Page" ticked, and a publication format "PDF", both with
   their DOIs.

   - **"Mark DOIs Registered" refused**: tick both, choose "Bulk Actions"
     › "Mark DOIs Registered" and press the window's "Mark DOIs
     Registered": a window "DOI Updates Failed" lists "Failed to mark the
     DOI registered for Tardigrade desiccation. The submission must be
     published before the status can be updated.", and "Axolotl limb
     memory" still reads "Unregistered" (Rule 26).
   - **Marked registered**: tick "Axolotl limb memory" alone and run
     "Mark DOIs Registered": "Items successfully marked registered"; its
     badge and its "Article" row read "Registered", and its "Edit" is
     greyed out (Rules 19, 26).
   - **Unpublished**: unpublish it
     ([Publish, schedule & versions](U49-publish-schedule-and-versions.md),
     Rule 9): on "DOIs" its badge reads "Unpublished" and its "Article"
     row "Needs Sync", and "Edit" can be pressed again (Rules 16, 19, 32).
   - **Published again**: publish it again: the row still reads "Needs
     Sync" (Rule 32).
   - **"Mark DOIs Unregistered"**: tick it and run "Mark DOIs
     Unregistered": "Items successfully marked unregistered"; the row
     reads "Unregistered" (Rule 27).
   - **"Mark DOIs Needs Sync" refused**: tick it and choose "Mark DOIs
     Needs Sync": the window reads "You are about to mark DOI metadata
     records for 1 item(s) as needing to be synced. The Needs Sync status
     can only be applied to previously submitted DOIs." [A14](#a14); press
     its "Mark DOIs Needs Sync": "DOI Updates Failed" lists "Failed to
     mark the DOI needs sync for Axolotl limb memory. The DOI cannot be
     marked needs sync because they have not yet been registered or
     submitted." (Rule 28).
   - **Marked "Needs Sync"**: run "Mark DOIs Registered" on it, then
     "Mark DOIs Needs Sync": "Items successfully marked needs sync"; the
     row reads "Needs Sync" (Rule 28).
   - **A press's chapter and format rows** {OMP}: after each step above,
     the book's "Tides" and "Format / PDF" rows read what its "Monograph"
     row reads: "Registered" after the first "Mark DOIs Registered",
     "Needs Sync" after the unpublish and after the publish again,
     "Unregistered" after "Mark DOIs Unregistered", and "Needs Sync" at
     the end (Rule 52).
   - **A newer version** {OMP}: run "Mark DOIs Registered" on "Axolotl
     limb memory" again, then on its workflow press "Create New Version"
     ([Publish, schedule & versions](U49-publish-schedule-and-versions.md),
     Rule 11; "DOI Versioning" is "No", as on every new press): on "DOIs" the
     book's "Monograph", "Tides" and "Format / PDF" rows still read
     "Registered". Publish the new version: all three read "Needs Sync"
     (Rules 32, 52).
   - **Control**: "Tardigrade desiccation" read "Unpublished" throughout
     (Rule 16). <sup>sc</sup>

10. **One DOI for every version ("DOI Versioning" "No")**

    Given: a Journal Manager, on a scratch journal with the prefix
    "10.1234" and "DOI Versioning" "No" (a preprint server set to "No"),
    holding "Axolotl limb memory", published with its DOI; on a press
    "Chapters" and "Publication Formats" are ticked too and the book
    carries the chapter "Tides", its "Chapter Page" ticked, and a
    publication format "PDF", both with their DOIs.

    - **A new version**: on the work's workflow press "Create New
      Version"
      ([Publish, schedule & versions](U49-publish-schedule-and-versions.md),
      Rule 11): on "DOIs" the work's expanded view still shows the
      published version and its DOI (Rule 17).
    - **The new version published**: publish the new version: the
      article's page shows the same "DOI:" line as before (Rules 11, 43).
    - **Changed for every version**: on "DOIs" press "Edit", replace the
      DOI with "10.1234/e2e-v1" and press "Save": the article's page and
      the older version's page both show "https://doi.org/10.1234/e2e-v1"
      (Rules 11, 43).
    - **A press's chapter and format** {OMP}: the expanded view, now
      showing the new version, holds in its "Tides" and "Format / PDF"
      rows the same DOIs as before the new version (Rule 50). Press
      "Edit", replace "Tides"' DOI with "10.1234/e2e-c3" and press
      "Save": the table of contents on the book's page and on the older
      version's page both show "10.1234/e2e-c3" in "Tides"' DOI line
      (Rules 50, 54).
    - **Control**: before the change, the older version's page showed
      the first DOI (Rules 11, 43). <sup>sc</sup>

11. **A DOI per major version ("DOI Versioning" "Yes")**

    Given: a Journal Manager, on a scratch journal with the prefix
    "10.1234", "Automatic DOI Assignment" as installed ("Upon reaching
    the copyediting stage", "…production stage") and "DOI Versioning"
    "Yes" (a preprint server's default), holding "Axolotl limb memory",
    published with its DOI as version 1.0, which puts it at Done;
    on a press "Chapters", "Publication Formats" and "Files" are ticked
    too and the book carries the chapter "Tides", its "Chapter Page"
    ticked, and a publication format "PDF" with a file, each with its
    DOI; on a preprint server "Preprint galleys, such as a published
    PDF" is ticked too and the preprint carries a galley "PDF" with its
    DOI.

    - **A major version**: on the work's workflow press "Create New
      Version" and choose "Major Revision"
      ([Publish, schedule & versions](U49-publish-schedule-and-versions.md),
      Rule 11): on "DOIs" the expanded view reads "There are 2 versions."
      with a "View all" button; press it: a side window "DOIs for all
      versions" holds a block headed "{version} ({date published})" for
      1.0, with its DOI, and one headed "{version} Unpublished" for the
      new version, 2.0, whose "Article" row already holds a DOI of its
      own, different from 1.0's (Rules 5, 12, 20).
    - **Marked registered before its publication**: close the window,
      tick the work and run "Mark DOIs Registered": "Items successfully
      marked registered"; in "View all" 1.0's "Article" row reads
      "Registered" and 2.0's keeps "Unregistered"; on a press every row
      of each block does the same (Rules 26, 52).
    - **The major version published**: close the window and publish
      2.0: in "View all" its "Article" row keeps the DOI it got at its
      creation, still "Unregistered"; the article's page shows it, and
      1.0's page keeps 1.0's DOI (Rules 12, 26, 43).
    - **A press's file row** {OMP}: at the step "Marked registered
      before its publication" 2.0's "PDF / {file name}" row kept
      "Unregistered" while 1.0's read "Registered"; after "The major
      version published" it still reads "Unregistered" (Rules 26, 52).
    - **Unmarked, every version** {OMP}: 1.0's block, after the
      publish, is not read [A17](#a17); close the window, tick the
      book and run "Mark DOIs Unregistered": "Items successfully marked
      unregistered"; in "View all" every row of 1.0's block and of 2.0's
      reads "Unregistered" (Rules 27, 52).
    - **Marks on two published major versions**: close the window, tick
      the work and run "Mark DOIs Registered": "Items successfully
      marked registered", and in "View all" every row of 1.0's block and
      of 2.0's reads "Registered". Run "Mark DOIs Needs Sync" on it:
      "Items successfully marked needs sync", and every row of both
      blocks reads "Needs Sync". Run "Mark DOIs Unregistered": "Items
      successfully marked unregistered", and every row of both blocks
      reads "Unregistered" (Rules 20, 26–28, 52).
    - **A minor version**: press "Create New Version" and choose "Minor
      Revision": the expanded view still reads "There are 2 versions.";
      "View all" holds 1.0's block and the new minor version's, 2.1,
      "Unpublished", whose "Article" row holds 2.0's DOI (Rules 12, 20).
    - **One "Edit" for the window**: press "Edit" at the foot of the
      window, replace the DOI in 2.1's block with "10.1234/e2e-v2" and
      press "Save": 2.0's page shows "https://doi.org/10.1234/e2e-v2", and
      1.0's page keeps its own DOI (Rules 12, 20, 43).
    - **A press's chapter and format** {OMP}: at the steps "A major
      version" and "The major version published", note that 2.0's block
      in "View all" held "Tides" and "Format / PDF" rows with DOIs of
      their own, different from those rows in 1.0's block, and the same
      ones both times; now 2.1's block holds the DOIs 2.0's block
      showed. Press "Edit" at the foot of the window, replace "Tides"'
      DOI in 2.1's block with "10.1234/e2e-c4" and press "Save": the
      table of contents on 2.0's page shows "10.1234/e2e-c4" in "Tides"'
      DOI line, and on 1.0's page "Tides" keeps 1.0's DOI (Rules 50, 54).
    - **A minor version's galley** {OPS}: at the step "The major version
      published" note the DOI in the "PDF" row of 2.0's block; at "A
      minor version" 2.1's block held that DOI in its "PDF" row. Post 2.1
      ("Post the preprint",
      [Publish, schedule & versions](U49-publish-schedule-and-versions.md)):
      in "View all" 2.1's "PDF" row still holds it (Rules 12, 20).
    - **Control**: before the major version, the expanded view had no
      "There are … versions." line and no "View all" (Rule 20).
      <sup>sc</sup>

12. **Choose a registration agency** {OJS OPS}

    Given: a Journal Manager, on a scratch journal with the prefix
    "10.1234", "Articles" and "Article galleys, such as a published PDF"
    ticked ("Preprints" and "Preprint galleys, such as a published PDF"),
    no agency plugin enabled, on a journal its "Publisher" and "Online
    ISSN" saved on Settings › Journal › "Masthead", and "Axolotl limb
    memory" published with a galley "PDF", both carrying DOIs.

    - **No agency plugin**: open Settings › Distribution › "DOIs" ›
      "Registration": it reads "No Registration Agency Enabled" and "DOIs
      can be automatically minted and deposited with a registration
      agency. To use this feature, locate and install a plugin from the
      appropriate registration agency.", with no field but "Save"; press
      it: "Saved" [A21](#a21) (Fields; Settings bullet 11).
    - **The plugin enabled**: on Settings › Website › "Plugins" ›
      "Generic Plugins" tick "Crossref Manager Plugin" (*Plugins
      management*): the "Registration" tab now shows "Registration
      Agency" with "None" chosen, its list offering "None" and "Crossref"
      (Fields; Rule 34).
    - **Crossref chosen**: choose "Crossref": the block "Crossref
      Settings" shows at once, before any save, with "Depositor name" and
      "Depositor email", and "Enable automatic depositing" shows unticked.
      Type "Public Knowledge Project" in "Depositor name" and
      "doi@mail.test" in "Depositor email" and press "Save": "Saved"
      (Fields; Rule 35).
    - **The "Setup" tab**: "Items with DOIs" now lists only "Articles",
      "Issues" and "Peer Review" (a preprint server "Preprints"), with
      "Articles" ("Preprints") ticked; the galley box is gone [A6](#a6)
      (Rule 35).
    - **The DOIs page**: "Axolotl limb memory"'s expanded view no longer
      has the "PDF" row, and the list header carries "Deposit All"
      (Rules 4, 36).
    - **The plugin disabled**: on "Plugins" untick "Crossref Manager
      Plugin" and confirm "Are you sure you want to disable this
      plugin?": the "Registration" tab reads "No Registration Agency
      Enabled", and the DOIs page has no "Deposit All" (Rules 34, 36).
    - **The plugin enabled again**: tick it again: "Registration Agency"
      shows "None"; choose "Crossref": "Depositor name" and
      "Depositor email" hold "Public Knowledge Project" and
      "doi@mail.test". The "Setup" tab lists every kind again, the galley
      box unticked (Rule 34).
    - **Control**: before Crossref was saved, the "Setup" tab listed the
      galley box ticked and the expanded view had the "PDF" row
      (Rules 4, 35). <sup>sc</sup>

13. **Deposit DOIs with Crossref** {OJS OPS}

    Given: a Journal Manager and the Site Administrator, on a scratch
    journal with the prefix "10.1234" and Crossref chosen and configured
    (its depositor fields saved; on a journal its "Publisher" and "Online
    ISSN" saved), holding three published works carrying DOIs, "Axolotl
    limb memory", "Tardigrade desiccation" and "Coral spawning", all
    "Unregistered", and "Moss regrowth" in Production, unpublished.

    - **What the page offers**: open "DOIs": the list header carries
      "Deposit All", and "Bulk Actions" lists "Export DOIs", "Mark DOIs
      Registered", "Mark DOIs Unregistered", "Mark DOIs Needs Sync",
      "Assign DOIs" and "Deposit DOIs", in that order (Rules 24, 36).
    - **The agency panel**: expand "Moss regrowth": its view ends with a
      box naming "Crossref" and reading "This item cannot be deposited
      until it has been published.", with no button; expand "Axolotl limb
      memory": "The metadata for this item has not been submitted to
      Crossref.", with "Deposit DOI(s)" (Rule 30).
    - **Registered by hand**: run "Mark DOIs Registered" on "Tardigrade
      desiccation": its box reads "This item has been manually registered
      with a registration agency.", with no button (Rule 30).
    - **"Export DOIs" with an unpublished work**: tick "Axolotl limb
      memory" and "Moss regrowth" and choose "Export DOIs": the window
      asks "You are about to export DOI metadata records for 2 item(s)
      for Crossref. Are you sure you want to export these records?";
      press "Export DOIs": an "Error" window says "One or more invalid
      publication objects were included with the request."; "OK" closes
      it, and nothing downloads (Rule 29).
    - **"Deposit DOIs" with an unpublished work**: tick the same two and
      choose "Deposit DOIs": the window asks "You are about to send DOI
      metadata records for 2 item(s) to Crossref. Are you sure you want to
      deposit these records?"; press "Deposit DOIs": the same "Error"
      window; "OK" closes it, nothing is marked, and "Axolotl limb memory"
      still reads "Unregistered" (Rule 29).
    - **"Export DOIs"**: tick "Axolotl limb memory" alone and choose
      "Export DOIs": the window asks "You are about to export DOI
      metadata records for 1 item(s) for Crossref. Are you sure you want
      to export these records?"; press "Export DOIs": the window closes,
      "Items successfully exported" shows, no "Error" window opens, and
      the browser downloads one file (no "Peer Review" kind is ticked),
      `crossrefplugin-{date}-{time}-articles-{n}.xml`
      (`…-preprints-{n}.xml` on a preprint server), {n} a number (Rule 29).
    - **"Deposit DOIs"**: tick "Axolotl limb memory" alone and run
      "Deposit DOIs": "Items successfully submitted for deposit"; its
      badge and its "Article" row read "Submitted" at once, and its
      "Edit" is greyed out [A4](#a4) (Rules 19, 29, 32).
    - **"Deposit All"**: press "Deposit All": the window "Deposit all
      DOIs" reads "You are about to schedule all outstanding DOI metadata
      records to be deposited with Crossref. Only published items with a
      DOI will be deposited…", with "Deposit all DOIs" and "Cancel";
      press "Deposit all DOIs": "Items successfully submitted for
      deposit", and "Coral spawning" reads "Submitted" (Rules 29, 29a).
    - **No mail**: no email about the deposits has reached the mail
      catcher (Side effects).
    - **The background deposits run**: as the Site Administrator open
      Administration › "Failed Jobs" and note the jobs it lists. Then run
      the site's background jobs, which the test installs never run by
      themselves (the footnote says how) (Rule 33).
    - **"Error" after the run**: as the Journal Manager reload "DOIs":
      "Axolotl limb memory" and "Coral spawning" read "Error", and each
      one's "Article" ("Preprint") row reads "Error" with a "View Error"
      link (Rules 17, 31, 33). Expand "Axolotl limb memory": its Crossref
      box reads "The metadata for this item has not been submitted to
      Crossref.", with "Deposit DOI(s)" and "View Error" (Rule 30). Press
      the row's "View Error": the window "Registration Error Message"
      reads "The deposit to Crossref failed. The details below explain
      the cause of the error:" over "cURL error 7: Failed to connect to
      api.crossref.org port 443 …". Close it and press the box's "View
      Error": the same window (Rule 33). On a preprint server too
      (Rule 33a).
    - **"Has Error"**: press "Has Error": "Axolotl limb memory" and "Coral
      spawning" are listed, and "Tardigrade desiccation" and "Moss
      regrowth" are not; press "Has Error" again to lift it (Rules 22,
      33).
    - **The Site Administrator's "Failed Jobs"**: reload "Failed Jobs":
      it lists no job it did not list before the run (Rule 33).
    - **Control**: after "Deposit All", "Tardigrade desiccation"'s badge
      reads "Registered" and "Moss regrowth"'s "Unpublished" (Rules 16,
      29a). <sup>sc</sup>

14. **Crossref's requirements on a journal** {OJS}

    Given: a Journal Manager, on a scratch journal with the prefix
    "10.1234", "Automatic DOI Assignment" "Never", Crossref chosen with
    its depositor fields saved, no "Publisher" and no ISSN, a published
    issue Vol. 1 No. 1 (2025), and "Axolotl limb memory" in Production
    without a DOI.

    - **The notice**: open the "Registration" tab: the Crossref block
      opens with a warning headed "Plugin requirements not met", listing
      "A journal publisher has not been configured! You must add a
      publisher institution on the Journal Settings Page." and "A journal
      ISSN has not been configured! You must add an ISSN on the Journal
      Settings Page."; press "Save": "Saved" (Rule 37).
    - **Not configured**: on "DOIs" the header has no "Deposit All",
      "Bulk Actions" offers neither "Export DOIs" nor "Deposit DOIs", and
      the work's expanded view has no agency box (Rule 36).
    - **The publish warnings**: on the work's workflow press "Schedule
      For Publication" and go on to its confirmation window
      ([Publish, schedule & versions](U49-publish-schedule-and-versions.md),
      Rule 4): under "The following issues were found, but will not
      prevent publishing" it lists "Journal publisher must be provided
      before submissions can be deposited with Crossref.", "Either an
      online ISSN or print ISSN must be provided before submissions can be
      deposited with Crossref." [OJS3](#ojs3) and 'The submission "Axolotl
      limb memory" is not associated with a DOI and cannot be deposited
      with Crossref.'. Close it without publishing (Rule 39).
    - **"Publisher" and an ISSN saved**: on Settings › Journal ›
      "Masthead" type "Public Knowledge Project" in "Publisher" and
      "1234-5679" in "Online ISSN" and press "Save": the Crossref block
      opens without the notice, and "DOIs" offers "Deposit All", "Export
      DOIs" and "Deposit DOIs" (Rules 36, 37; Settings bullet 13).
    - **With a DOI**: run "Assign DOIs" on the work and go on to the
      confirmation window again: the line 'The submission "Axolotl limb
      memory" is not associated with a DOI…' is gone; publish it into
      Vol. 1 No. 1 (2025): the work reads "Unregistered" on "DOIs"
      (Rules 16, 31, 39).
    - **Control**: before "Publisher" and "Online ISSN" were saved, the
      DOIs page offered no "Deposit All" (Rule 36). <sup>sc</sup>

15. **Crossmark and "Update Policy DOI"** {OJS}

    Given: a Journal Manager, on a scratch journal with the prefix
    "10.1234", "DOI Versioning" "No" and Crossref chosen with its
    depositor fields saved, holding "Axolotl limb memory", published with
    its DOI.

    - **As it arrives**: on the "Registration" tab the Crossref block has
      "Crossmark" unticked, reading "Enable participation in Crossmark to
      allow readers to check the publication status of articles. Learn
      more.", and no "Update Policy DOI" (Fields; Rule 38).
    - **Versioning "Yes"**: on "Setup" choose "Yes, assign a unique DOI
      to every version of an article." and press "Save": the Crossref
      block now shows "Update Policy DOI", starred, with "Crossmark"
      unticked. Choose "No, all versions of an article should have the
      same DOI." and press "Save": the box is hidden again (Rule 38).
    - **Crossmark ticked**: tick "Crossmark": "Update Policy DOI" shows,
      starred. Type "policy" and press "Save": "This is not formatted
      correctly." shows under the box; replace it with "10.1234/policy"
      and press "Save": "Saved" (Fields; Rule 38).
    - **The article's page**: signed out, open "Axolotl limb memory": its
      side column ends with the Crossmark button, the Crossmark logo with
      the alt text "Crossmark" (Rule 42).
    - **"None" saved**: choose "None" as the Registration Agency and
      press "Save": the article's page still shows the button (Rule 42).
    - **The plugin disabled**: on Settings › Website › "Plugins" untick
      "Crossref Manager Plugin" and confirm: the article's page no longer
      shows the button (Rule 42).
    - **Control**: before "Crossmark" was saved ticked, the article's page
      had no Crossmark button (Rule 42). <sup>sc</sup>

16. **DataCite** {OJS}

    Given: a Journal Manager, on a scratch journal with the prefix
    "10.1234" and "Articles" ticked, the "DataCite Manager Plugin" enabled
    and no agency chosen, holding "Axolotl limb memory", published with
    its DOI, and "Tardigrade desiccation", published with its DOI and a
    galley "PDF".

    - **DataCite chosen**: on the "Registration" tab choose "DataCite" in
      "Registration Agency": the block "DataCite Settings" opens with
      "Please configure the DataCite export plugin before using it for the
      first time." and holds "Username (symbol)", "Password", "Testing",
      "Test Username", "Test Password" and "Test DOI Prefix" (Fields, the
      DataCite block).
    - **"Testing" without a test prefix**: tick "Testing" and press
      "Save": "A test DOI prefix is required when using the test system
      for DOI registration." [A5](#a5); type "10.5072" in "Test DOI
      Prefix" and press "Save": "Saved" (Fields).
    - **The "Setup" tab**: "Items with DOIs" lists "Articles", "Issues"
      and "Article galleys, such as a published PDF", and no "Peer Review"
      (Rule 35).
    - **The DOIs page**: the header carries "Deposit All", "Bulk Actions"
      offers "Export DOIs" and "Deposit DOIs", and "Axolotl limb memory"'s
      expanded view ends with a box naming "DataCite" and reading "The
      metadata for this item has not been submitted to DataCite.", with
      "Deposit DOI(s)" (Rules 30, 36).
    - **"Deposit DOI(s)"**: press it: the window "Deposit DOIs" asks "You
      are about to send DOI metadata records for 1 item(s) to DataCite.
      Are you sure you want to deposit these records?"; press "Deposit
      DOIs": "Items successfully submitted for deposit", and the row reads
      "Submitted" (Rules 29, 30).
    - **The background deposit run**: run the site's background jobs,
      which the test installs never run by themselves (the footnote says
      how), and reload "DOIs": "Axolotl limb memory"'s "Article" row reads
      "Error" with a "View Error" link, and its DataCite box reads "The
      metadata for this item has not been submitted to DataCite.", with
      "Deposit DOI(s)" and "View Error" (Rules 17, 30, 33a). Press the
      row's "View Error": the window "Registration Error Message" opens
      with "The deposit to DataCite failed. The details below explain the
      cause of the error:" over "cURL error 7: Failed to connect to
      mds.test.datacite.org port 443 …" (the journal deposits with
      "Testing" ticked). Close it and press the box's "View Error": the
      same window (Rule 33).
    - **An article registered before galley DOIs**: tick "Tardigrade
      desiccation" and run "Mark DOIs Registered": "Items successfully
      marked registered", and its "Article" row reads "Registered"
      (Rule 26). On "Setup" tick "Article galleys, such as a published
      PDF" and press "Save"; on "DOIs" tick "Tardigrade desiccation" and
      run "Assign DOIs": its "PDF" row holds a DOI beginning "10.1234/",
      reading "Unregistered" (Rules 4, 25).
    - **"Deposit All" takes the galley's DOI**: press "Deposit All" and
      press "Deposit all DOIs": "Items successfully submitted for
      deposit"; "Tardigrade desiccation"'s "PDF" row reads "Submitted"
      and its "Article" row keeps "Registered" (Rule 29a).
    - **Galleys without "Articles"**: on "Setup" untick "Articles" and
      press "Save"; on "DOIs" tick "Tardigrade desiccation" and run "Mark
      DOIs Unregistered": its "PDF" row reads "Unregistered". Press
      "Deposit All" and "Deposit all DOIs": the "PDF" row reads
      "Submitted" (Rules 27, 29a).
    - **Control**: opened before "DataCite" is chosen, "DOIs" has no
      "Deposit All" (Rule 36). <sup>sc</sup>

17. **Peer-review DOIs** {OJS}

    Given: a Journal Manager, on a scratch journal with the prefix
    "10.1234", "Articles" and "Peer Review" ticked, the other DOI
    settings at the install defaults, and "Publicly Show Reviewer
    Comments" ticked as the default on Settings › Workflow › Review,
    holding a published issue Vol. 1 No. 1 (2025), and "Axolotl limb
    memory" and "Tardigrade desiccation" in Review, each with one review
    the reviewer has submitted.

    - **Accept with the reviewers notified**: on "Axolotl limb memory"
      record "Accept Submission", sending its "Notify Reviewers" email
      ([Editorial decision recording](U34-editorial-decision-recording.md)):
      the reviewer's row reads "Reviewer Thanked". On "DOIs" the work's
      expanded view has an "Article" row and, under the current version, a
      "Peer Review {number}" row, each with a DOI of its own beginning
      "10.1234/" and reading "Unregistered" (Rules 7, 7a).
    - **Accept without the email**: on "Tardigrade desiccation" record
      "Accept Submission" and skip its "Notify Reviewers" email: the
      work's expanded view has the "Article" row only (Rule 7).
    - **"Mark as Complete"**: open that review's "Read Review" and press
      "Mark as Complete"
      ([Reviewer assignment & management](U27-reviewer-assignment-and-management.md)):
      the expanded view now has a "Peer Review {number}" row, empty and
      reading "Needs DOI", since the work moved into Copyediting before
      the review counted as read (Rules 7, 7a). <sup>q47</sup>
    - **"Assign DOIs"**: tick "Tardigrade desiccation", choose "Bulk
      Actions" › "Assign DOIs" and confirm: the "Peer Review {number}"
      row holds a DOI of its own beginning "10.1234/", reading
      "Unregistered" (Rules 7a, 25).
    - **"Public Visibility" unticked**: on the work's "Review Round 1",
      choose "Edit" in the reviewer row's "More Actions" menu, untick
      "Publicly Show Reviewer Comments" and press "OK":
      the work's expanded view has the "Article" row only, its DOI
      unchanged (Rule 7b).
    - **Shown publicly again**: in the same "Edit" window tick "Publicly
      Show Reviewer Comments" again and press "OK": the "Peer Review
      {number}" row is back, empty and reading "Needs DOI" (Rules 7a, 7b;
      [OJS7](#ojs7)).
    - **Published**: publish "Tardigrade desiccation" from Copyediting
      into Vol. 1 No. 1
      ([Publish, schedule & versions](U49-publish-schedule-and-versions.md)):
      its "Peer Review {number}" row holds a DOI beginning "10.1234/",
      "Unregistered" (Rules 5, 7a).
    - **"Revert Decision" on a "Complete" review**: on "Tardigrade
      desiccation"'s "Review Round 1", where the reviewer row reads
      "Complete", press its "Revert Decision" and confirm
      "Unconsider this Review"
      ([Reviewer assignment & management](U27-reviewer-assignment-and-management.md)):
      on "DOIs" the work's expanded view has the "Article" row only
      (Rule 7b).
    - **"Revert Decision" on "Reviewer Thanked"**: do the same on
      "Axolotl limb memory"'s reviewer row, which reads "Reviewer
      Thanked": on "DOIs" the work's expanded view has the "Article" row
      only (Rule 7b).
    - **"Immediately…"**: on Settings › Distribution › "DOIs" choose
      "Immediately, when an item is created (only with the default DOI
      suffix)" in "Automatic DOI Assignment" and press "Save": "Saved".
      On "Axolotl limb memory"'s "Review Round 1" open the review's "Read
      Review" and press "Mark as Complete": the work's expanded view has
      its "Peer Review {number}" row again at once, holding a DOI
      beginning "10.1234/" and reading "Unregistered" (Rules 5a, 7).
      Untick "Publicly Show Reviewer Comments" in the reviewer row's
      "Edit" window and press "OK": the row leaves the expanded view.
      Tick the box again the same way: the row is back at once, holding
      a different DOI beginning "10.1234/" and reading "Unregistered"
      (Rules 5a, 7b; [OJS7](#ojs7)).
    - **"Mark as Complete" under "Immediately…"**: on "Tardigrade
      desiccation" open the review's "Read Review" and press "Mark as
      Complete": the work's expanded view has a "Peer Review {number}"
      row at once, holding a DOI beginning "10.1234/" and reading
      "Unregistered" (Rules 5a, 7).
    - **Control**: before either decision, the DOIs page listed both
      works, "Unpublished", each expanded view holding the "Article" row
      only, empty and reading "Needs DOI" (Rules 7, 15). <sup>sc</sup>

18. **Issue DOIs, and an article scheduled under "Upon publication"** {OJS}

    Given: a Journal Manager, on a scratch journal with the prefix
    "10.1234", "Articles" and "Issues" ticked and "Automatic DOI
    Assignment" "Upon publication", holding an unpublished issue Vol. 1
    No. 2 (2026) and "Axolotl limb memory" in Production, assigned to no
    issue.

    - **The "Issues" tab**: open "DOIs": it has the tabs "Articles" and
      "Issues"; "Issues", headed "Issues" with the list "Issue DOIs",
      lists "Vol. 1 No. 2 (2026)" with the badge "Unpublished"; expanded,
      it has one row, "Issue", without a DOI (Rules 14, 15, 16, 17).
    - **"Assign DOIs" with no issue ticked**: with nothing ticked, open
      "Bulk Actions" and choose "Assign DOIs": a window titled "Assign
      DOIs" asks about "0 item(s)"; press its "Assign DOIs": an "Error"
      window reads "The issues you requested were not found", with "OK".
      Press "OK": "Vol. 1 No. 2 (2026)" still has no DOI in its "Issue"
      row (Rule 24).
    - **Scheduled into the issue**: schedule "Axolotl limb memory" into
      Vol. 1 No. 2 (2026) without publishing it
      ([Publish, schedule & versions](U49-publish-schedule-and-versions.md)):
      on "Articles" its "Article" row now holds a DOI, "Unregistered"
      (Rule 5).
    - **"Publish Issue"**: publish the issue
      ([→ publishing an issue](U50-issues.md#publish-issue)): on "Issues"
      its "Issue" row holds "10.1234/" followed by eight characters,
      "Unregistered"; on "Articles" the article keeps the DOI it had
      (Rules 6a, 8).
    - **The issue's page**: signed out, the issue's page shows "DOI:" with
      "https://doi.org/{the issue's DOI}" (Rule 43).
    - **"Immediately…": an issue at its creation**: on Settings ›
      Distribution › "DOIs" choose "Immediately, when an item is created
      (only with the default DOI suffix)" in "Automatic DOI Assignment"
      and press "Save": "Saved". On the side menu's "Issues", under
      "Future Issues", press "Create Issue", type 1 in "Volume", 3 in
      "Number" and 2026 in "Year", untick "Title" and press "Save"
      ([Issues](U50-issues.md)): on "DOIs" the "Issues" tab lists "Vol. 1
      No. 3 (2026)" with the badge "Unpublished"; expanded, its "Issue"
      row holds "10.1234/" followed by eight characters, "Unregistered"
      (Rules 5a, 6a, 8, 16).
    - **Control**: before "Publish Issue", the issue's "Issue" row had no
      DOI (Rule 8). <sup>sc</sup>

19. **A press offers no registration agency** {OMP}

    Given: a Press Manager, on a scratch press with the prefix "10.1234",
    holding "Axolotl limb memory", published with its DOI.

    - **The Plugins list**: Settings › Website › "Plugins" › "Generic
      Plugins" lists neither "Crossref Manager Plugin" nor "DataCite
      Manager Plugin" (Purpose; Rule 34).
    - **The "Registration" tab**: it reads "No Registration Agency
      Enabled", with no field but "Save"; press it: "Saved" [A21](#a21)
      (Fields).
    - **The DOIs page**: the list header has no "Deposit All"; "Bulk
      Actions" offers "Mark DOIs Registered", "Mark DOIs Unregistered",
      "Mark DOIs Needs Sync" and "Assign DOIs", and neither "Export DOIs"
      nor "Deposit DOIs"; the book's expanded view ends without an agency
      box (Purpose; Rules 24, 36).
    - **Control**: run "Mark DOIs Registered" on the book: "Items
      successfully marked registered", and its row reads "Registered"
      (Rule 26). <sup>sc</sup>

20. **DOIs made when an item is created ("Immediately…")**

    Given: a Journal Manager and an Author, on a scratch journal with
    the prefix "10.1234", "Automatic DOI Assignment" "Immediately, when
    an item is created (only with the default DOI suffix)" and the
    galley box ticked ("Article galleys, such as a published PDF",
    "Preprint galleys, such as a published PDF"; a press ticks
    "Chapters", "Publication Formats" and "Files" instead), holding the
    Author's unfinished draft "Coral spawning" (on a preprint server
    with a galley "PDF"; on a press with the chapter "Tides", its
    "Chapter Page" ticked),
    and "Axolotl limb memory" in Production (on a press with the chapter
    "Harbours", its "Chapter Page" unticked).

    - **The final "Submit"**: as the Author, open "Coral spawning" and
      finish it with the wizard's final "Submit"
      ([Submission wizard](U21-submission-wizard.md)) (Rule 5a).
    - **The submitted work's DOIs**: as the Journal Manager open "DOIs":
      "Coral spawning" is listed with the badge "Unpublished"; expanded,
      its "Article" row ("Monograph", "Preprint") holds "10.1234/"
      followed by eight characters and reads "Unregistered"; on a
      preprint server its "PDF" row holds a DOI of the same shape,
      different from the preprint's (Rules 5a, 6a, 16, 17).
    - **A press's chapter** {OMP}: the book's "Tides" row holds a DOI
      of the same shape, different from the monograph's, and reads
      "Unregistered" (Rules 5a, 45).
    - **A galley added** (journal, preprint server): on "Axolotl limb
      memory" add a galley "PDF" ([Galleys](U46-galleys.md)): on "DOIs"
      its expanded view has a "PDF" row holding "10.1234/" followed by
      eight characters, "Unregistered", at once (Rule 5a).
    - **A chapter's page and a format added** {OMP}: on "Axolotl limb
      memory" tick "Harbours"' "Chapter Page" in its "Edit Chapter"
      window on the book's "Chapters" page
      ([Chapters & work type](U72-chapters-work-type.md)) and save it,
      then add a publication format named "EPUB" on the book's
      "Publication Formats" page and give it a file
      ([Publication formats & proof terms](U73-publication-formats-proof-terms.md)):
      on "DOIs" the "Harbours", "Format / EPUB" and "EPUB / {file name}"
      rows each hold a DOI of the same shape, "Unregistered", with no
      publish and no "Assign DOIs" (Rules 5a, 48).
    - **Control**: before the final "Submit", "DOI Assigned" did not
      list "Coral spawning" (Rules 5a, 22). <sup>sc</sup>

21. **A declined submission's DOIs ("Immediately…")**

    Given: a Journal Manager, on a scratch journal with the prefix
    "10.1234" and "Automatic DOI Assignment" "Immediately, when an item
    is created (only with the default DOI suffix)", holding "Axolotl limb
    memory", submitted after that choice was saved and not published
    (on a journal and a press at the Submission stage); on a journal and
    a press also "Tardigrade desiccation" at Review, a version of it
    published as "Published Manuscript Under Review" 1.0 with its DOI.

    - **Before the decline**: open "DOIs": "Axolotl limb memory" is
      listed, its "Article" row ("Monograph", "Preprint") holding a DOI
      that reads "Unregistered" (Rules 5a, 15).
    - **"Decline Submission"**: on its workflow record "Decline
      Submission"
      ([Editorial decision recording](U34-editorial-decision-recording.md)):
      on a journal and a press "DOIs" no longer lists it; on a preprint
      server it is still listed, its "Preprint" row empty and reading
      "Needs DOI" (Rules 5b, 15).
    - **"Revert Decline"**: record "Revert Decline": "DOIs" lists it,
      its "Article" row holding "10.1234/" followed by eight characters,
      "Unregistered". Press "Needs DOI": it is not listed; press "Needs
      DOI" again to lift it (Rules 5b, 6a, 22).
    - **A published "Published Manuscript Under Review"** (journal,
      press): on a journal, signed out, "Tardigrade desiccation"'s page
      shows "DOI:" with "https://doi.org/{its DOI}" (a press shows no
      page for the book, Rule 5b). On its review round record
      "Decline Submission": on "DOIs" it is still listed, its "Article"
      row ("Monograph") holding the same DOI, and on a journal its page
      still shows the same "DOI:" line (Rules 5b, 15, 43).
    - **Control**: before the decline, "DOI Assigned" listed "Axolotl
      limb memory" (Rules 5a, 22). <sup>sc</sup>

22. **Deposits under "DOI Versioning" "Yes"** {OJS OPS}

    Given: a Journal Manager, on a scratch journal with the prefix
    "10.1234", "Automatic DOI Assignment" as installed ("Upon reaching
    the copyediting stage", "…production stage"), "DOI Versioning" "Yes"
    (a preprint server's default), Crossref chosen and configured
    (its depositor fields saved; on a journal its "Publisher" and
    "Online ISSN" saved) and "Français (Canada)" a submission language
    beside English, holding four works, each published as version 1.0 with its
    DOI, "Unregistered": "Axolotl limb memory", "Tardigrade desiccation"
    and "Coral spawning", each submitted with a one-line abstract, and
    "Rotifer dormancy and revival"; "Tardigrade desiccation" saved with
    "desiccation" in italics and the subtitle "rocks & sand"; "Rotifer
    dormancy and revival" stored with "dormancy" as emphasis `<em>` and
    "revival" as strong `<strong>` in its title and saved with the
    subtitle "a life on hold" wholly in italics, its French abstract
    only an empty paragraph and its English abstract, as typed in the
    "Abstract" box, the paragraph "Rotifers dry out slowly and keep
    their DNA whole." with "slowly" in italics and "DNA" in bold, a line
    break and "They need 103 times less O2, dormant for years." with
    the "3" in superscript, the "2" in subscript and "dormant"
    underlined, then a bulleted list of "drying", which holds a numbered
    list of "in hours", and "rehydration", then a numbered list of
    "first stage", then the paragraph "abc" with "a" in italics, "b" in
    bold italics and "c" in bold.

    - **A major version not yet published**: on "Axolotl limb memory"'s
      workflow press "Create New Version" and choose "Major Revision"
      ([Publish, schedule & versions](U49-publish-schedule-and-versions.md)):
      on "DOIs" its "View all" window holds 1.0's block and 2.0's,
      "Unpublished", each "Article" ("Preprint") row with a DOI of its
      own reading "Unregistered" (Rules 5, 12, 20).
    - **"Deposit DOIs" with the new version unpublished**: close the
      window, tick "Axolotl limb memory" and run "Deposit DOIs": "Items
      successfully submitted for deposit"; in "View all" 1.0's row reads
      "Submitted" and 2.0's keeps "Unregistered" (Rule 29).
    - **Two published major versions**: on "Tardigrade desiccation"
      press "Create New Version", choose "Major Revision" and publish
      2.0 (on a preprint server "Post the preprint"): in its "View all"
      2.0's block holds a DOI of its own, "Unregistered" (Rules 12, 32).
    - **A published minor version**: on "Coral spawning" press "Create
      New Version", choose "Minor Revision" and publish 1.1: its
      expanded view has no "There are … versions." line and no "View
      all" (Rule 20).
    - **"Deposit All" after the publications**: publish "Axolotl limb
      memory"'s 2.0, then press "Deposit All" and "Deposit all DOIs":
      "Items successfully submitted for deposit". In "Axolotl limb
      memory"'s "View all" 2.0's row reads "Submitted"; in "Tardigrade
      desiccation"'s both blocks read "Submitted"; "Coral spawning"'s
      "Article" ("Preprint") row, the DOI 1.0 and 1.1 share, reads
      "Submitted" (Rule 29a).
    - **What the Crossref file holds**: tick "Tardigrade desiccation"
      alone and run "Export DOIs": "Items successfully exported", and the
      downloaded file holds two records, one with 1.0's DOI and one with
      2.0's ("View all" shows both), on a journal 1.0's first, on a
      preprint server 2.0's first; each record reads
      `<title>Tardigrade <i>desiccation</i></title>` and
      `<subtitle>rocks &amp; sand</subtitle>`, and the file holds no
      `&amp;amp;` and no `&lt;i&gt;` (Rule 29b). On a journal, tick
      "Coral spawning" alone and run "Export DOIs": its file holds one
      record, with the DOI 1.0 and 1.1 share and the address of 1.1's
      page, not 1.0's (Rules 29b, 33b).
    - **The abstract in the Crossref file**: in "Tardigrade
      desiccation"'s file each record holds one
      `<jats:abstract xml:lang="en">`, and in it one `<jats:p>` reading
      the work's abstract as submitted (Rule 29b).
    - **An abstract's lists and formatting in the Crossref file**: tick
      "Rotifer dormancy and revival" alone and run "Export DOIs": "Items
      successfully exported", and the downloaded file's record holds one
      `<jats:abstract xml:lang="en">`, in it, in this order,
      `<jats:p>Rotifers dry out <jats:italic>slowly</jats:italic> and keep their <jats:bold>DNA</jats:bold> whole.</jats:p>`,
      then, the line break starting a new paragraph,
      `<jats:p>They need 10<jats:sup>3</jats:sup> times less O<jats:sub>2</jats:sub>, <jats:underline>dormant</jats:underline> for years.</jats:p>`,
      then a `<jats:p>` holding a `<jats:list list-type="bullet">`
      whose first `<jats:list-item>` holds `<jats:p>drying</jats:p>`
      followed by a `<jats:list list-type="order">` with the one item
      `<jats:p>in hours</jats:p>`, and whose second holds
      `<jats:p>rehydration</jats:p>`, then a `<jats:p>` holding a
      `<jats:list list-type="order">` with the one item
      `<jats:p>first stage</jats:p>` (Rule 29b).
    - **A second language's abstract with no text**: the same record
      holds no `<jats:abstract xml:lang="fr-CA">` (Rule 29b).
    - **A title stored with emphasis and strong**: the same record reads
      `<title>Rotifer <em>dormancy</em> and <strong>revival</strong></title>`,
      the two kept under their own names, not written as `<i>` and
      `<b>` (Rule 29b).
    - **A paragraph and a subtitle made only of formatted words**: in
      the same record the English abstract ends, after the numbered
      list, with
      `<jats:p><jats:italic>a<jats:bold>b</jats:bold></jats:italic><jats:bold>c</jats:bold></jats:p>`
      on one line, its text the one word "abc", and the subtitle reads
      `<subtitle><i>a life on hold</i></subtitle>` on one line
      (Rule 29b).
    - **Control**: right after its publication, before "Deposit All",
      "Axolotl limb memory"'s 2.0 row still read "Unregistered"
      (Rule 26). <sup>sc</sup>

23. **Peer-review DOIs after publication, with Crossref** {OJS}

    Given: a Journal Manager, on a scratch journal with the prefix
    "10.1234", "Articles" and "Peer Review" ticked, "Automatic DOI
    Assignment" as installed ("Upon reaching the copyediting stage"),
    Crossref chosen and configured (its depositor fields, "Publisher"
    and "Online ISSN" saved), "Publicly Show Reviewer Comments" ticked
    as the default on Settings › Workflow › Review and a "Competing
    Interests" policy saved there under "Reviewer Guidance", holding
    "Axolotl limb memory" and "Tardigrade desiccation", each published
    as a version of record with its DOI ("Unregistered") and one review
    whose "Review Type" is "Open", which the reviewer has submitted and
    no editor has marked complete.

    - **Reviews not yet read**: open "DOIs" and expand both works: each
      has the "Article" row alone, reading "Unregistered" (Rule 7).
    - **An article registered by hand**: tick "Tardigrade desiccation"
      and run "Mark DOIs Registered": "Items successfully marked
      registered", and its "Article" row reads "Registered" (Rule 26).
    - **"Deposit All" before the reviews are read**: press "Deposit All"
      and "Deposit all DOIs": "Items successfully submitted for
      deposit"; "Axolotl limb memory"'s "Article" row reads "Submitted",
      "Tardigrade desiccation"'s keeps "Registered", and neither work has
      a "Peer Review {number}" row (Rules 7, 29a).
    - **"Mark as Complete" after publication**: on each work's "Review
      Round 1" open the review's "Read Review" and press "Mark as
      Complete"
      ([Reviewer assignment & management](U27-reviewer-assignment-and-management.md)):
      each work's expanded view now has a "Peer Review {number}" row,
      empty and reading "Needs DOI" (Rules 7, 7a).
    - **"Assign DOIs"**: tick both works and run "Assign DOIs": "Items
      successfully assigned new DOIs"; each "Peer Review {number}" row
      holds a DOI beginning "10.1234/", reading "Unregistered", and each
      "Article" row keeps its DOI and status (Rules 7a, 25).
    - **A review's DOI marked with its work**: tick "Axolotl limb memory"
      alone and run "Mark DOIs Registered": its "Article" and "Peer
      Review {number}" rows read "Registered" (Rule 26).
    - **"Deposit All" takes a review's DOI**: press "Deposit All" and
      "Deposit all DOIs": "Tardigrade desiccation"'s "Peer Review
      {number}" row reads "Submitted" and its "Article" row keeps
      "Registered"; "Axolotl limb memory"'s two rows keep "Registered"
      (Rule 29a).
    - **A registered review taken out of public view**: on "Axolotl limb
      memory"'s "Review Round 1" choose "Edit" in the reviewer row's
      "More Actions" menu, untick "Publicly Show Reviewer Comments" and
      press "OK": its expanded view has the "Article" row alone, reading
      "Registered" (Rule 7b). Tick the work and run "Deposit DOIs":
      "Items successfully submitted for deposit", and the "Article" row
      reads "Submitted" (Rule 29). Tick "Publicly Show Reviewer Comments"
      again in the same window: the "Peer Review {number}" row is back
      with the DOI it had, reading "Registered" (Rules 7b, 29).
    - **A "Needs Sync" review taken out of public view**: tick
      "Tardigrade desiccation" and run "Mark DOIs Needs Sync": "Items
      successfully marked needs sync", and its "Article" and "Peer Review
      {number}" rows read "Needs Sync" (Rule 28). Untick its review's
      "Publicly Show Reviewer Comments" the same way: the review's row
      leaves. Press "Deposit All" and "Deposit all DOIs": its "Article"
      row reads "Submitted" (Rule 29a). Tick the box again: the review's
      row is back, reading "Needs Sync" (Rules 7b, 29a).
    - **A competing-interests statement in the reviews file**: on
      "Axolotl limb memory"'s "Review Round 1" choose "Review Details" in
      the reviewer row's "More Actions" menu, press "Modify Review" and
      "Modify Review" again in the "Modify this review?" dialog; under
      "Declaration" choose "I may have competing interests (Specify
      below)", type "I am not aware of any." in the "Competing
      Interests" box with "not" in bold and "aware" in italics, press
      "Save Changes", and "Save Changes" again in the "Save changes to
      this review?" dialog
      ([Reviewer assignment & management](U27-reviewer-assignment-and-management.md),
      Rule 14b). On "DOIs" tick "Axolotl limb memory" alone and run
      "Export DOIs": "Items successfully exported", and two files
      download; the second, the reviews file, holds
      `<competing_interest_statement>I am <strong>not</strong> <em>aware</em> of any.</competing_interest_statement>`
      on one line (Rules 29, 29b).
    - **Control**: before "Mark as Complete", neither work's expanded
      view had a "Peer Review {number}" row, after "Deposit All" too
      (Rule 7). <sup>sc</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Planned**:
  - a journal's article given a second version with a new galley, version 2 scheduled into a future issue: the galley's row empty until "Publish Issue" gives it a DOI {OJS} (Rule 5) [other 2026-12-30]
  - a version published ("Post") with a future date under "Upon publication": its DOIs there at once while the status reads "Scheduled" {OMP OPS} (Rules 5, 48) [other 2026-12-30]
  - a press with "Files" unticked and the other kinds ticked: the file without a DOI after the move to Copyediting and after the publish {OMP} (Rule 5) [other 2026-12-30]
  - a completed review on a journal with every kind ticked: no box for reviews on "Setup", and no row for the review in the article's expanded view {OJS} (Rule 7) [other 2026-12-30]
  - two published versions without a DOI, then "Assign DOIs": one DOI, the current version's, which either version's page shows on a journal and a press, and only version 2's on a preprint server under "No" (Rule 11) [other 2026-12-30]
  - the galleys alone ticked and a work without one, on a press "Chapters" alone and a book without chapters: the work listed, its expanded view reading "No Items" over "Edit" (Rule 17) [other 2026-12-30]
  - under "Yes", a version posted and then unposted: its heading in "DOIs for all versions" keeping its date, beside "Version {number} Unpublished" for one never posted {OPS} (Rule 20) [other 2026-12-30]
  - the "Issues" tab's search by the year, the full name and the start of the DOI finding the issue, and "Vol" finding nothing {OJS} (Rule 21) [other 2026-12-30]
  - a "Registered" work whose galley got its DOI later: under both "Registered" and "Unregistered" (Rule 22) [other 2026-12-30]
  - "Unregistered" lifting a "Publication Status" filter chosen before it, and "Unpublished" chosen after it staying on beside it {OMP OPS} (Rule 22) [other 2026-12-30]
  - an empty "Depositor name" and "Depositor email" refused with "This field is required.", and after a reload the "Registration Agency" list still on "None" {OJS OPS} (Rule 35) [other 2026-12-30]
  - a Crossref file's title and subtitle: once per language of the title on a journal, a language without a subtitle taking the main language's, and in the preprint's language alone on a preprint server {OJS OPS} (Rule 29b) [other 2026-12-30]
  - an article's Crossref file carrying its issue's volume, number, date, DOI and address, with "Issues" unticked too {OJS} (Rule 29b) [other 2026-12-30]
  - a "Registered" issue turned "Needs Sync" by "Unpublish Issue", and still so when published again {OJS} (Rule 32) [other 2026-12-30]
  - DataCite chosen on a journal with no "DOI Prefix": no "Export DOIs", "Deposit DOIs" or "Deposit All" until the prefix is saved {OJS} (Rule 36) [other 2026-12-30]
  - a DOI holding "&" on a work's page, and on a press's chapter and format lines: the text as stored and the link opening the DOI as made (Rule 43a) [other 2026-12-30]
  - a chapter added with its page to a published book: no DOI until the book is unpublished and published again {OMP} (Rule 48) [other 2026-12-30]
  - "Assign DOIs" on a book whose version 2 is unpublished: nothing for the chapter and format only version 2 has, and a DOI for its file {OMP} (Rule 48) [other 2026-12-30]
  - with "Files" ticked, a publish that gives a file its DOI: the file's own Activity Log line, also when the book already has its DOI {OMP} (Side effects) [other 2026-12-30]
  - a galley given its DOI alone at a publish, assigned, typed, changed or cleared: no "Submission metadata updated" {OJS OPS} (Side effects; the retired [A23](#a23)) [other 2026-12-30]
  - a preprint's own DOI changed and cleared: one "Submission metadata updated" each under "Yes", none under "No" {OPS} (Side effects) [other 2026-12-30]
  - a chapter that has its page and no DOI: no DOI line in the book's table of contents nor on its own page, whatever another version's has {OMP} (Rule 54) [other 2026-12-30]
  - the words on either side of a line break in an abstract kept apart in a Crossref file {OJS OPS} (Rule 29b): a fault of this version, which the rule records itself, with no entry here; waits for its fix [other 2026-12-30]
  - one agency's block on the "Registration" tab after a second pick, and DataCite saved after Crossref was picked first {OJS OPS} (Rule 35): a fault of this version, which the rule records itself, with no entry here; waits for its fix [other 2026-12-30]
- **Rarely met**:
  - a Site Administrator whose role in the journal was ended, on its DOIs page: the "Error" window over an empty list (Actors row 2)
  - a press with "Chapters" or "Publication Formats" ticked and "Monographs" not: the same books listed, each with only those kinds' rows, the badge read from the first row {OMP} (Rule 46)
  - a preprint server switched from "DOI Versioning" "Yes" to "No" with versions 1 and 2 posted on DOIs of their own: "Deposit All" turning version 2's DOI "Submitted" and leaving version 1's "Unregistered", as "View all" shows once "Yes" is saved again {OPS} (Rule 29a)
- **Nothing new to test**:
  - the Site Administrator on the DOIs page: the Journal Manager's page of scenarios 1 and 3 (Actors row 2)
  - another manager-level press role or the Site Administrator on a book's chapter and format rows: the Press Manager's rows of scenarios 4, 5 and 7 (Actors rows 2–3)
  - "DOI Assigned" on a press counting a book's chapter and format DOIs of the ticked kinds: the same filter scenario 3 presses (Rule 51)
  - a chapter's and a format's DOI lines on the book's page kept after their kind is unticked: the same stored-DOI rule as the "DOI:" line scenario 6 reads after "DOIs" is unticked (Rules 43, 54)
  - a preprint server with Crossref chosen, "Preprints" unticked: DOIs off as in scenario 6 (Rules 1, 36)
  - "Automatic Deposit" ticked: the scheduled deposit changes nothing a screen offers (Rule 41; Settings bullet 8)
  - "Testing" ticked: deposits go to the agency's test service through the same screens; DataCite's "Test DOI Prefix" rides in scenario 16 (Fields; Settings bullet 10)
  - unticking "DOIs" and saving to store the other "Setup" changes, and the prefix message cleared by the untick (Rule 3; A1)
  - a "Save" with one DOI box refused and another stored showing both notices, and a typed DOI kept across a tab switch and lost on leaving the page (Rule 18)
  - the "Custom DOI Suffix Pattern" group left on screen with "DOIs" unticked, and "Save" greyed after a pattern refusal until each flagged box is typed in, its kind unticked or not (Fields, "Setup")
  - an accented letter ("é") refused in a DOI box, as the space of scenario 7 is (Fields, a DOI box)
  - "Deposit All" with nothing left to deposit (Rule 29)
  - paging past thirty items (Rule 23)
  - the "DOI Statuses" window (Rules 22, 31)
  - the agency plugins' Tools pages and their two links (Rule 44; A20)
  - the "Registration" filters on a press counting chapter and format DOIs whether or not their kind is ticked, and never a file's (Rule 51)
  - the "Custom pattern" "Chapters" and "Publication Formats" boxes and their "%c", "%f" and "%x" symbols {OMP} (Rule 49)
  - a publish under "Never" adding no "Submission metadata updated": no DOI is made, as in the saves of scenarios 5 and 7 that add no line (Side effects)
- **Register carries it**:
  - A2 (a made DOI under "None" reading the prefix and a bare "/", a press's chapters and formats included; Rules 6b, 49)
  - A9 (a pattern symbol with nothing to fill it, such as "%c" in a press's "Publication Formats" box, or "%f" on a journal and a preprint server, and the initials and "%v" that vanish instead; Rules 6c, 49)
  - A32 (a pattern box saving "&", "<", '"', "'" and spaces, the DOIs made with them, and how the "DOI:" line shows them; Fields, "Custom DOI Suffix Pattern"; Rules 6c, 43a)
  - A7 (a typed DOI outside the journal's prefix, or of a loose form such as "10a1234/abc" or "10.1234/"; Fields, a DOI box; Rule 18)
  - A10 ("Assign DOIs" while a newer version is unpublished, a press's chapters, formats and files included; Rules 11, 50)
  - OPS5 (a preprint server listing unfinished drafts; Rule 15)
  - A12 (clearing a "Registration" filter after "Unregistered"; Rule 22)
  - A8 (the unnamed "DOI Statuses" button and row tick boxes; Fields, the DOIs page)
  - A22 (the "Bulk Actions" menu left open over the list after "Assign DOIs"; Rule 24)
  - A14 (the "Mark DOIs Needs Sync" question's "stale"; Rule 28; scenario 9 passes it)
  - A19 (choosing an agency unticking every kind; Rule 35)
  - A5 (a block field the server refuses keeping the agency; Rule 35; scenario 16 passes it)
  - OJS1 ("Never" not stopping an issue's DOI at "Publish Issue"; Rule 8)
  - A15 ("Deposit DOIs" on a published work with no DOI, and on a DataCite journal its line under "Failed Jobs"; Rules 29, 33)
  - OJS5 ("Deposit All" on a DataCite journal marking a galley's DOI "Submitted" and never sending it unless the article's goes out with it, "Deposit DOIs" the same with "Articles" ticked and no article DOI, and "Export DOIs" not refusing that article; Rules 29, 29a, 41)
  - A24 (a formatted title's or subtitle's codes in a row's name; Rule 16)
  - OPS6 (a DOI listed once per posted version that shares it in a preprint server's Crossref file; Rule 29b)
  - OJS4 ("Deposit DOIs" on the "Issues" tab leaving the issues' status; Rules 29, 32)
  - OJS16 (a DataCite journal's export with no usable tar program leaving the DOIs page for an error text; Rule 29; Settings bullet 16)
  - A4 (a deposited item's agency panel; Rule 30; scenario 13 passes it)
  - OPS8 (a preprint server's Crossref deposit run by the job tool giving each preprint the site's address; Rule 33b)
  - A16 (a "Needs Sync" item's agency panel; Rule 30)
  - OPS2 ("Automatic Deposit" on a preprint server; Rule 41)
  - OMP1 ("Files" alone leaving "Needs DOI" and "DOI Assigned" without effect, and "Needs DOI" and "Mark DOIs Needs Sync" ignoring a file's DOI; Rules 22, 28, 46, 51)
  - OMP2 (a DOI typed into a book's empty file row reported as not updated, yet stored; Rule 45)
  - OPS3 (a preprint server's "Username" help; Fields, the Crossref block)
  - A21 (the server log's warning on a "Registration" tab "Save" without an agency; Fields, the Registration tab; scenarios 12 and 19 pass it)
  - A34 (a DOI another work has, typed with other capitals; Fields, a DOI box; Rule 9)
  - A35 ("Add DOI prefix" for a manager who may not open Settings; Rule 2)
  - A36 (a DOI typed and lost when another item is saved, a filter chosen or a bulk action run; Rule 18)
  - A37 (ticked items out of view taken by a bulk action; Rule 24)
  - OJS18 (any text saved as DataCite's "Test DOI Prefix"; Fields, the DataCite block)
  - OJS19 (an accepted deposit under DataCite's "Testing" left "Submitted"; Rule 32; Settings bullet 10)
  - OMP5 ("Mark DOIs Registered" marking the files of a version not yet published; Rule 52)
  - OPS9 (every version's table named by the first version's heading; Rule 20)
  - OPS10 (a preprint without a DOI left out of the export; Rule 29)
  - A29 (an install upgraded from 3.3 keeping an old leftover prefix, an upgrade no test runs; Fields, "DOI Prefix")
- **No seed**:
  - a DataCite journal's "Export DOIs" download, one `.xml` or a `.tar.gz`, and its "Items successfully exported": the test installs cannot reach DataCite's site (Rule 29; Side effects)
  - a deposit the agency itself answers with an error, the agency's message or refused login in the "Registration Error Message" window, and the "Error" without "View Error" after an answer that counts a failure (Rule 33)
  - a deposit the agency accepted: the panel's "Registered" through the agency, and Crossref's "View Record" with its link printed as code (Rules 30, 32)
  - the journal's daily deposit, whose DOIs read "Unregistered" until the background jobs run: the test installs run no scheduled task {OJS} (Rule 41)
  - a deposit run at the end of a page load, the install default: the test installs run their background jobs with the job tool alone (Rule 33a; Settings bullet 15)
- **Owned by another feature**:
  - an unsaved change on the "Setup" or "Registration" tab lost on leaving the page (Fields; *Journal identity & about pages*, Rule 5)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-26), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A2](#a2) | "DOI Format" "None" gives every item a DOI that is the prefix and a bare "/" | 🐞 | high | issues (claude), 2026-12-21 — re-verified |
| [A3](#a3) | A DOI refused on the DOIs page gets only "Some DOI(s) could not be updated", never the reason | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A4](#a4) | After "Deposit DOIs", the item's agency box says it "has been manually registered", though nobody marked it | 🐞 | low | issues (claude), 2026-11-30 — re-verified |
| [A8](#a8) | On the DOIs page, a screen reader announces the "DOI Statuses" button and every row's tick box without a name | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A9](#a9) | A pattern symbol with nothing to fill it stays in the DOI | 🐞 | high | issues (claude), 2026-12-21 — re-verified |
| [A12](#a12) | On the DOIs page, clearing a "Registration" filter chosen after "Unregistered" leaves only published works listed | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A14](#a14) | The "Mark DOIs Needs Sync" window on the DOIs page asks to mark the records "as stale" | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A15](#a15) | "Deposit DOIs" on a published work with no DOI reports success, and nothing is registered | 🐞 | medium · crash: server | issues (claude), 2026-10-12 — re-verified |
| [A19](#a19) | Saving a DOI registration agency can untick every DOI kind and leave the DOIs page blank | 🐞 | medium · crash: script | issues (claude), 2026-12-22 — re-verified |
| [A20](#a20) | The Crossref and DataCite pages under Tools open with an empty heading and an unnamed browser tab | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A21](#a21) | "Save" on the DOI "Registration" tab with no agency plugin enabled logs a PHP "Undefined array key" warning | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A22](#a22) | The DOIs page's "Bulk Actions" menu stays open over the list when an action is confirmed at once | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A24](#a24) | The DOIs page's rows show a title's italic word as `<i>…</i>` and "&" as `&amp;` | 🐞 | low | issues (claude), 2026-10-09 — re-verified |
| [A29](#a29) | An upgrade from 3.3 can replace a journal's DOI prefix with an old leftover value, silently | 🐞 | medium | issues (claude), 2026-12-09 — re-verified |
| [A32](#a32) | The custom DOI pattern boxes accept spaces and "&", and every DOI made from them is invalid | 🐞 | medium | issues (claude), 2026-12-22 — re-verified |
| [A34](#a34) | A DOI another work already has is accepted when it is typed with other capitals | 🐞 | minor | — |
| [A35](#a35) | "Add DOI prefix" on the DOIs page leads a manager who may not open Settings to an access-denied page | 🐞 | minor | — |
| [A36](#a36) | A DOI typed on the DOIs page is lost when another item is saved, a filter chosen or a bulk action run | 🐞 | minor | — |
| [OJS4](#ojs4) | "Deposit DOIs" on the "Issues" tab queues the issues' deposits but they still read "Unregistered" | 🐞 | low | issues (claude), 2026-11-23 — re-verified |
| [OJS5](#ojs5) | DataCite deposits leave a galley DOI "Submitted" and unsent unless its article's DOI goes out with it | 🐞 | medium · crash: server | issues (claude), 2026-11-30 — re-verified |
| [OJS16](#ojs16) | A DataCite journal's "Export DOIs" replaces the DOIs page with an error text and downloads nothing when no tar program is configured | 🐞 | medium · crash: server | — |
| [OMP1](#omp1) | On a press's DOIs page the "Needs DOI" filter and "Mark DOIs Needs Sync" ignore the DOIs of files | 🐞 | medium | issues (claude), 2026-10-12 — re-verified |
| [OMP2](#omp2) | A DOI typed into a book's file row on a press's DOIs page is saved, but "Save" reports a failure | 🐞 | medium · crash: server | issues (claude), 2026-10-01 — re-verified |
| [OPS1](#ops1) | A preprint server's "DOIs" settings box is labelled "Allow … (DOIs) to assigned to works …" | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [OPS3](#ops3) | A preprint server's Crossref "Username" help reads "see the advise above" | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [OPS6](#ops6) | A preprint server's Crossref deposit names a DOI once per posted version that shares it | 🐞 | medium | issues (claude), 2026-10-20 — re-verified |
| [OPS8](#ops8) | A preprint server's Crossref deposit run by the job tool sends the site's address, so DOIs lead to "Login" | 🐞 | high | issues (claude), 2026-11-23 — re-verified |
| [OPS9](#ops9) | In "DOIs for all versions" a screen reader names every version's table by the first version's heading | 🐞 | minor | — |
| [OPS10](#ops10) | A preprint server's "Export DOIs" leaves out a preprint that has no DOI and says nothing | 🐞 | minor | — |
| [A1](#a1) | A new journal arrives in a DOI state its own Setup tab refuses to save | ❓ | minor | — |
| [A5](#a5) | The Registration tab keeps a new agency even when its fields are refused | ❓ | minor | — |
| [A6](#a6) | Choosing an agency silently unticks the kinds it does not accept | ❓ | minor | — |
| [A7](#a7) | A DOI typed by hand need not begin with the journal's prefix, nor with a well-formed one | ❓ | minor | — |
| [A10](#a10) | "Assign DOIs" while a newer version is unpublished leaves the work with two DOIs | ❓ | user-visible | — |
| [A16](#a16) | A "Needs Sync" item's agency panel says its metadata "has not been submitted" | ❓ | minor | — |
| [A37](#a37) | Ticked items that a search, a filter or another page hides are still taken by the next bulk action | ❓ | minor | — |
| [OJS1](#ojs1) | "Never" does not stop an issue's DOI at "Publish Issue" | ❓ | minor | — |
| [OJS18](#ojs18) | DataCite's "Test DOI Prefix" takes any text | ❓ | minor | — |
| [OJS19](#ojs19) | With DataCite's "Testing" ticked, an accepted deposit leaves the DOI "Submitted" for good | ❓ | minor | — |
| [OMP5](#omp5) | "Mark DOIs Registered" on a press marks the file DOIs of a version not yet published | ❓ | minor | — |
| [OPS2](#ops2) | A preprint server offers "Automatic Deposit" but nothing runs it | ❓ | user-visible | — |
| [OPS5](#ops5) | A preprint server's DOIs page lists drafts nobody has submitted | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — A new journal arrives in a DOI state its own Setup tab refuses to save** · ❓ · minor.
Every new journal, press and preprint server starts with "DOIs" ticked
and no "DOI Prefix", but the Setup tab refuses every save in that state
with "A DOI prefix is required". A manager cannot save a change to any
other Setup field with "DOIs" ticked before typing a prefix (only by unticking "DOIs" and saving, Rule 3), and one who
unticks "DOIs" cannot tick it again without one.
Question: should a context without a prefix be allowed to keep DOIs on?
Lean: yes; the DOIs page's own "Add DOI prefix" warning is written for
exactly that state, so the save should accept it rather than the default
avoid it.
Basis: probe, 2026-09-26. <sup>f-a1</sup>

<a id="a2"></a>
**A2 — "DOI Format" "None" gives every item a DOI that is the prefix and a bare "/"** · 🐞 · high.
With "DOI Format" "None - Suffixes must be entered manually … and will
not be generated automatically", a manager expects no DOI until one is
typed. Instead "Assign DOIs" and the automatic assignment give every
work "{prefix}/" with nothing after the slash, the same value for every
work; the DOIs page reports "Items successfully assigned new DOIs", and
the work's public page, its citation tags, "How to cite" and OAI-PMH
carry that DOI. A journal's issue gets the same bare value when it is
published, even with "Automatic DOI Assignment" on "Never" (Rule 8), and
from "Assign DOIs" on the "Issues" tab. One cause with [A9](#a9).
Basis: probe, 2026-10-12; issue report walk, 2026-12-21. <sup>f-a2</sup>

<a id="a3"></a>
**A3 — A DOI refused on the DOIs page gets only "Some DOI(s) could not be updated", never the reason** · 🐞 · low.
A manager types a DOI into a box on the DOIs page and presses "Save".
When the server refuses the DOI, the notice reads only "Some DOI(s)
could not be updated" and the box returns to its old value. The server
sends its reason with the refusal: "This is not formatted correctly.",
"The DOI contains invalid characters." or "The given DOI suffix is
already in use for another published item. Please enter a unique DOI
suffix for each item.". The page never shows it, so a mistyped DOI
cannot be told from one that another work already has. The way round is
to try other values until one is accepted.
Basis: probe, 2026-10-01. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — After "Deposit DOIs", the item's agency box says it "has been manually registered", though nobody marked it** · 🐞 · low.
On the DOIs page, an item whose DOI was sent for deposit reads
"Submitted", and the agency box in its expanded view says "This item has
been manually registered with a registration agency." Expected: "The
metadata for this item has been submitted to {agency}.", since nobody
marked it registered.

Where a worker or a cron job runs the queue with the command-line job
tool, the wrong sentence lasts until that tool's next run: a minute or a
night, as the administrator scheduled it. On a default install, where
queued jobs run at the end of page loads, the deposit has run before the
list is drawn again, and one case is left: a DOI that DataCite's test
system accepted stays "Submitted" ([OJS19](#ojs19)), under the wrong
sentence for good. The badge, the deposit and the stored status are
right; the box picks the wrong one of two sentences.

It needs Crossref or DataCite configured, which a press cannot have. It
hits every deposit of an item until an agency has registered its DOI
once: the first, and any made again after an "Error". An item deposited
again after an agency registered it reads the right sentence.
Basis: probe + walk, 2026-11-30; test system, probe, 2026-12-30. <sup>f-a4</sup>
Report: refresh owed — the fold of 2026-12-30 (OJS `stable-3_5_0`, two runs) saw a second way in: with DataCite's "Testing" ticked, an accepted deposit leaves the DOI "Submitted" under the wrong sentence for good, however the queue runs, since `DataciteExportPlugin::depositXML()` stores "Registered" only outside test mode; the Summary, Who and Way round say the default install never shows it and that it goes once the job has run (2026-12-30)

<a id="a5"></a>
**A5 — The Registration tab keeps a new agency even when its fields are refused** · ❓ · minor.
A manager chooses an agency, fills its block with a value the server
refuses (too long, not an email address, "Testing" without a "Test DOI
Prefix"), and presses "Save". The message appears under the field, yet
the agency choice and "Automatic Deposit" are already saved, and any
kind the agency does not accept already unticked. DataCite then counts
as configured (Rule 36). An empty "Depositor name" or "Depositor email"
is refused before anything is sent, and nothing is saved.
Question: should a refused block leave the tab's other fields unsaved?
Lean: yes; one "Save" should store all or nothing.
Basis: probe, 2026-12-30. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — Choosing an agency silently unticks the kinds it does not accept** · ❓ · minor.
A journal with "Articles" and "Article galleys, such as a published
PDF" ticked chooses Crossref and saves; the galley kind is unticked and
disappears from the Setup tab with no message, and the galley rows
leave the DOIs page. When the dropped kind is not the last one ticked,
every kind goes instead ([A19](#a19)).

With the galleys the only kind ticked, choosing Crossref answers "Saved"
and leaves no kind ticked. From the next page load the side menu has no
"DOIs", and the DOIs page answers "You cannot call this operation
without DOIs enabled.", until "Articles" ("Preprints" on a preprint
server) is ticked and saved.
Question: should the tab warn before dropping a kind?
Lean: keep the rule (the agency cannot register those items) but say so
on "Save".
Basis: probe, 2026-09-26; galleys alone, 2026-12-30. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — A DOI typed by hand need not begin with the journal's prefix, nor with a well-formed one** · ❓ · minor.
The DOIs page accepts "10.9999/x" on a journal whose prefix is
"10.1234"; the journal's own prefix is never checked. The check of a
DOI's form is loose too: "10-1234/abc" and "10a1234/abc", with another
character where the dot belongs, and "10.1234/" with nothing after the
"/" are stored with "DOI(s) successfully updated".
Question: should a typed DOI have to start with the journal's prefix,
and have the form "10.{digits}/{suffix}"?
Lean: not the journal's prefix: journals carry DOIs registered under
earlier prefixes or by other publishers, so accepting any prefix is
intended. Yes to the form: the box's own check is written to ask for
the dot, and "10.1234/" is the empty DOI that [A2](#a2) calls broken.
Basis: probe, 2026-09-26; the form, 2026-12-04. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — On the DOIs page, a screen reader announces the "DOI Statuses" button and every row's tick box without a name** · 🐞 · low.
The round button beside "Filters" on the DOIs page shows only a "?"
icon, and no row's tick box has a label, so a screen reader announces
"button" and "checkbox" with nothing more. A manager who cannot see the
screen cannot tell that the button opens the "DOI Statuses" legend, or
which item a box ticks, except by reading on to the item's name, which
comes right after its box. Both controls work from the keyboard, and the
other controls of the page have names. The DOIs page is there once DOIs
are turned on for the journal, press or preprint server.
Basis: probe, 2026-10-01. <sup>f-a8</sup>

<a id="a9"></a>
**A9 — A pattern symbol with nothing to fill it stays in the DOI** · 🐞 · high.
Under "Custom pattern" a manager expects a DOI built from the item's
values, or a refusal when one is missing. Instead "Assign DOIs" on an
item that lacks the symbol's value keeps the symbol and reports success:
"%j.%p" on an article without "Pages" gives "10.1234/jpk.%p", and
"k2.%x" on an item without a Publisher ID gives "10.1234/k2.%x" (filled,
they give "10.1234/jpk.12-34" and "10.1234/k2.{Publisher ID}"). The row
reads "Unregistered", and readers see that DOI on the work's page, in
its citation tags and in OAI-PMH; Crossref's export would send it. A
symbol no box fills stays in every DOI made with it: a journal's
"%f", which the help lists, and a preprint server's "%f", seen in the
"Article Galleys" and "Preprint Galleys" boxes (Rule 6c). One cause with [A2](#a2).

Two symbols vanish instead, with the same report of success, and leave a
DOI that lacks a part: the initials when none of their characters may
stand in a DOI ("ЖПК" with "%j.%a" gives "10.1234/.192"), and a
journal's "%v" when the article's issue has no volume ("%j.v%vi%i.%a" in
"No. 3 (2027)" gives "10.1234/jpk.vi3.206").
Basis: probe, 2026-10-12; issue report walk, 2026-12-21; the vanishing symbols, probe, 2026-12-30. <sup>f-a9</sup>
Report: refresh owed — the fold of 2026-12-30 (`stable-3_5_0`, two runs) saw a second form the Summary and the Cause's "Holding a symbol" do not name: `PubIdPlugin::generateCustomPattern()` puts nothing in place of the initials when none of their characters may stand in a DOI (all three apps) and of "%v" when the issue has no volume (OJS), so no symbol is left for a check of leftover symbols to find (2026-12-30)

<a id="a10"></a>
**A10 — "Assign DOIs" while a newer version is unpublished leaves the work with two DOIs** · ❓ · user-visible.
On a journal, a press or a preprint server with "DOI Versioning" "No", a
work is published without a DOI. A manager presses "Create New Version",
then "Assign DOIs" for the work on the DOIs page, which gives the
published version its DOI and the new version none. When the new version
is published it gets another DOI of its own, though every version of a
work is meant to share one (Rule 11). From then on the DOIs page and,
on a journal and a press, the reader's page of either version show the
new DOI. On a preprint server version 1's page goes on showing the first
one. No row of the DOIs page shows the first DOI, by then perhaps
registered, though a search for it still finds the work. Under "Never"
the new version gets none, and the work's row and page lose the DOI; on
a preprint server version 1's page keeps it.

On a press a chapter and a format end with two DOIs the same way, and
the older version's pages go on showing the first. The file of each
version gets a DOI of its own already at "Assign DOIs".
Question: should a DOI assigned while a newer version is unpublished
reach that version too?
Lean: yes; a journal and a press have no way to ask for a DOI per
version, and on a preprint server the manager chose "No, all versions of
a preprint should have the same DOI.".
Basis: probe, 2026-12-30. <sup>f-a10</sup> <sup>v9</sup>

<a id="a12"></a>
**A12 — On the DOIs page, clearing a "Registration" filter chosen after "Unregistered" leaves only published works listed** · 🐞 · low.
A manager presses "Unregistered", then "Registered", then "Clear filter:
Registered". No filter reads chosen, yet every unpublished work stays
out of the list until the page is reloaded, so the manager takes a
partial list for the whole one. Reloading the page brings the whole list
back, and nothing is saved wrong. It is met in ordinary browsing: a
manager looks at "Unregistered", switches to any other filter of the
"Registration" group ("Submitted", "Registered", "Has Error", "Needs
Sync") and then clears that filter.
Basis: probe, 2026-10-01. <sup>f-a12</sup>

<a id="a14"></a>
**A14 — The "Mark DOIs Needs Sync" window on the DOIs page asks to mark the records "as stale"** · 🐞 · low.
A manager chooses "Mark DOIs Needs Sync" in the DOIs page's "Bulk
Actions" menu. The confirmation window ends "Are you sure you want to
mark these records as stale?", while the action, the filter, the badge
and the rest of the same window all call the status "Needs Sync". The
action still sets "Needs Sync"; only the question's last word is wrong.
It is one English sentence left over from 2023, when the status was
renamed from "Stale" to "Needs Sync". The window shows on every journal,
press and preprint server that has DOIs turned on.
Basis: probe, 2026-10-01. <sup>f-a14</sup>

<a id="a15"></a>
**A15 — "Deposit DOIs" on a published work with no DOI reports success, and nothing is registered** · 🐞 · medium · crash: server.
A manager ticks a published work that has no DOI on the DOIs page and
presses "Deposit DOIs". The page reports "Items successfully submitted for
deposit", but the work stays "Needs DOI" and nothing is registered: a
journal sends the agency the work's record with an empty DOI, a preprint
server a file with no record in it.

With DataCite the background deposit then fails on the server, and only
Administration › "Failed Jobs" lists the failure. With Crossref no
screen shows that anything went wrong.

The way round is to give the work a DOI first ("Assign DOIs") and deposit
again.
It needs a registration agency and a published work with no DOI, its own
or a galley's: every work published before the journal or server set its
DOI prefix, until "Assign DOIs" is pressed.
"Deposit All" and the automatic deposit leave such a work alone. A press
has no registration agency to deposit with.
Basis: probe, 2026-12-30. <sup>f-a15</sup> <sup>v12</sup>
Report: refresh owed — the fold of 2026-12-30 (`stable-3_5_0`, two runs) changed what the report says of 3.5. With DataCite the job always fails after sending the empty record, with a connection or without: `DataciteExportPlugin::updateDepositStatus()` hands `PKP\doi\Repository::edit()` no DOI, and "Failed Jobs" lists it. With Crossref it never fails, without a connection either, so the Crash line's "fails only where the install cannot reach the agency" is wrong for both. On OPS the file sent holds no record of the preprint (`PreprintCrossrefXmlFilter::process()` skips it), not a record with an empty DOI (2026-12-30)

<a id="a16"></a>
**A16 — A "Needs Sync" item's agency panel says its metadata "has not been submitted"** · ❓ · minor.
A DOI reads "Needs Sync" only after it was deposited or registered, yet
its panel reads "The metadata for this item has not been submitted to
{agency}." with "Deposit DOI(s)", the same as for an item never
deposited.
Question: should a "Needs Sync" item's panel say that its record needs
sending again rather than that nothing was submitted?
Lean: yes, in the words of the "DOI Statuses" window ("They need to be
resubmitted…").
Basis: probe, 2026-09-26. <sup>f-a16</sup>

<a id="a19"></a>
**A19 — Saving a DOI registration agency can untick every DOI kind and leave the DOIs page blank** · 🐞 · medium · crash: script.
A manager ticks kinds of DOI under "Items with DOIs", then chooses
Crossref or DataCite as the registration agency and presses "Save". The
save drops the kinds the agency does not register, as it should. But when
a dropped kind was ticked earlier than one that stays, the save also
damages the setting. From the next page load every kind reads unticked,
and the DOIs page shows no list, because its script fails. The save said
"Saved".

DOIs can then no longer be assigned, deposited or edited by hand, and the
kinds cannot be ticked again: "Save" refuses them. Only a journal with
"Automatic Deposit" on still registers DOIs; on a preprint server that
setting has no effect
([pkp-e2e#1272](https://github.com/pkp/e2e/issues/1272)). There is no way
back on screen once the page has been reloaded; choosing DataCite and
then Crossref again does not repair it.

Which setups meet it depends on the order the boxes were ticked in, over
all saves, not on their order on screen:

- **Crossref, on a journal:** when "Issues" or "Articles" was ticked
  after the galleys, for example added later.
- **Crossref, on a preprint server:** when "Preprints" was unticked and
  ticked again after the galleys.

DataCite takes every kind a journal offers, so choosing it drops none.
Basis: probe, 2026-12-22. <sup>f-a19</sup>

<a id="a20"></a>
**A20 — The Crossref and DataCite pages under Tools open with an empty heading and an unnamed browser tab** · 🐞 · low.
On a journal or preprint server, Tools › "Import/Export" › "Crossref XML
Export Plugin" opens a page whose heading is empty and whose browser tab
reads only the journal's name. The page also lacks the "Tools" / page
name breadcrumb the other tool pages show above their heading. A journal
has a second such page, "DataCite Export/Registration Plugin". The page
is a signpost that was kept on purpose: its only content is the notice
"DOI management has moved.", whose two links work. So no task fails, but
the page has no name anywhere. That fails WCAG 2.4.2 Page Titled (level
A), and the empty level-one heading fails 2.4.6 Headings and Labels
(level AA). Only these two pages are affected: a journal's and a
preprint server's other Import/Export tool pages have their heading, tab
title and breadcrumb. The links are listed with or without a
registration agency chosen. A press has no such tools. The pages already
print a heading and only the name is missing from it, so the report
proposes to name them rather than to remove them.
Basis: probe, 2026-10-01. <sup>f-a20</sup>

<a id="a21"></a>
**A21 — "Save" on the DOI "Registration" tab with no agency plugin enabled logs a PHP "Undefined array key" warning** · 🐞 · low.
Under Settings › Distribution › "DOIs", the "Registration" tab reads "No
Registration Agency Enabled" and shows only a "Save" button when no
registration agency plugin is enabled. That is the case on a journal or
preprint server until its manager enables one, and on a press (OMP)
always. Each time "Save" is pressed, the page shows "Saved" and stores
nothing, as expected, but the server's error log gains a PHP warning
that a value the save expects, the "Registration Agency" choice, is
missing from the request. Nothing is lost and nothing on screen shows
it, on an install that only logs PHP warnings, which is the shipped
setting.
Basis: test run, 2026-10-01. <sup>f-a21</sup>

<a id="a22"></a>
**A22 — The DOIs page's "Bulk Actions" menu stays open over the list when an action is confirmed at once** · 🐞 · low.
On the DOIs page a manager chooses an action from "Bulk Actions", such
as "Assign DOIs", and presses the button of the confirmation window as
soon as it opens. The action is done and its notice shows, but the menu
is still open over the first rows of the list. The manager expects it to
have closed, as it has when the confirmation window stays open longer.
Where no agency is configured, it covers the expand buttons of the first
rows, which cannot be pressed until the menu is closed. Pressing any other part of the page, or "Bulk Actions" again,
closes it. It happens only when two things come together. The mouse
button is held on the menu item for more than a tenth of a second, and
the confirmation window has opened and gone again within 1.1 seconds of
the mouse button going down, the server's answer included. With a mouse
that leaves about half a second to press the window's button. From the
keyboard no held press is needed.
Basis: probe, 2026-10-01; the covered buttons, 2026-12-30. <sup>f-a22</sup>
Report: refresh owed — the fold of 2026-12-30 (`stable-3_5_0`, two runs, window 1280 pixels wide) found buttons covered only where no agency is configured, a press always; with one configured on OJS and OPS the menu lies over the list but over no button, so the Summary's "The buttons of the covered rows cannot be pressed" and the Impact's "every covered button" hold for the first case only (2026-12-30)

<a id="a24"></a>
**A24 — The DOIs page's rows show a title's italic word as `<i>…</i>` and "&" as `&amp;`** · 🐞 · low.
A manager who opens the DOIs page finds some works listed with their
title's HTML tags and entities printed as text. A title saved as
"hkrb forest trees & *shrubs*" reads
`Diouf — hkrb forest trees &amp; <i>shrubs</i>`, where the manager
expects the title as the heading of the work's workflow page shows it.

A row shows it when the work's "Title" holds a formatted word, an "&",
a "<" or a ">", when its "Subtitle" holds a formatted word or an "&", or
when its "Prefix" holds an apostrophe. "Lynx tracks" with the subtitle
"snow & **ice**" reads
`Lovelace — Lynx tracks: snow &amp; <b>ice</b>`, and the prefix "L'"
reads `L&#039;`. An apostrophe or a quotation mark in the "Title" itself
reads right.

Nothing is lost: the row is only harder to read, and the workflow page
shows the title right.
Basis: probe, 2026-10-09; the subtitle's formatted word, 2026-12-30. <sup>f-a24</sup>
Report: refresh owed — the fold of 2026-12-30 (`stable-3_5_0`, three runs, all apps) saw a formatted word in the "Subtitle" print its tags too, which the Summary's list of what brings the codes and the Steps leave out (2026-12-30)

<a id="a29"></a>
**A29 — An upgrade from 3.3 can replace a journal's DOI prefix with an old leftover value, silently** · 🐞 · medium.
A journal, press or preprint server upgraded from 3.3 can come out
with a DOI prefix that is not the one set in its DOI plugin. It happens
when the journal's settings table already holds an old "doiPrefix"
entry with another value: the upgrade keeps that entry and drops the
plugin's prefix. The upgrade reports success, Settings › Distribution ›
"DOIs" shows the old prefix, and every DOI assigned from then on is
made with it. A journal that deposited automatically on 3.3 sends
those DOIs to its agency once a manager chooses the agency again.
<sup>f-a29</sup>

What writes such an entry is not known, so neither is how many installs
hold one with a different value.
Since: 2025-11-28 (pkp/pkp-lib#12082) · Basis: probe, 2026-12-09. <sup>f-a29</sup>

<a id="a32"></a>
**A32 — The custom DOI pattern boxes accept spaces and "&", and every DOI made from them is invalid** · 🐞 · medium.
A manager who chooses "Custom pattern" as the "DOI Format" can type any
character in the pattern boxes, and "Save" accepts it. "Assign DOIs"
then reports success and gives every work a DOI holding those
characters, such as `10.1234/jpkjpk no. 17`. The DOIs page refuses the
same DOI when it is typed by hand, because a DOI may hold only letters,
digits and `-._;()/`.

Nobody is told, and the work's public page shows the DOI to readers.
Those letters, digits and signs are also the only ones Crossref lists
for new DOIs. The manager can correct the pattern, but must then type
over each DOI already made.

The same happens under a correct pattern when a value it fills in holds
such a character, for example page numbers typed with a long dash
("12–34").
On a journal's issue page a DOI holding "&" or "'" links to another address
([→ Issues, A24](U50-issues.md#a24)).
Basis: issue report walk, 2026-12-22. <sup>f-a32</sup>

<a id="a34"></a>
**A34 — A DOI another work already has is accepted when it is typed with other capitals** · 🐞 · minor.
One work has "10.1234/…abc". A manager types "10.1234/…ABC" into another
work's DOI box and presses "Save": the page answers "DOI(s) successfully
updated", and both works keep their DOI. Capitals make no difference in
a DOI, so the two works now name the same one, and the page's own search
treats the two as one. The manager expects the refusal that the same DOI in
the same capitals gets (Rule 18). Seen on PostgreSQL; MySQL and MariaDB
were not tried.
Basis: probe, 2026-12-30. <sup>f-a34</sup>

<a id="a35"></a>
**A35 — "Add DOI prefix" on the DOIs page leads a manager who may not open Settings to an access-denied page** · 🐞 · minor.
While no prefix is set, the DOIs page warns "DOIs cannot be assigned
unless you provide your assigned DOI prefix. Add DOI prefix." to everyone
who opens it. For a manager-level role without "Permit changes to
Settings" the link opens "The current role does not have access to this
operation.". That manager expects no link, or word of who can set the
prefix. The way round is to ask someone who may open Settings.
Basis: probe, 2026-12-30. <sup>f-a35</sup>

<a id="a36"></a>
**A36 — A DOI typed on the DOIs page is lost when another item is saved, a filter chosen or a bulk action run** · 🐞 · minor.
A manager presses "Edit" on one item, types a DOI and, before pressing
its "Save", saves another item, chooses a filter or runs a bulk action.
The box goes back to its old DOI without a word, while the item's button
still reads "Save". Pressing it sends nothing and says nothing, so the
manager may believe the DOI saved. It has to be typed again. The way
round is to save each item before touching anything else on the page.
Basis: probe, 2026-12-30. <sup>f-a36</sup>

<a id="a37"></a>
**A37 — Ticked items that a search, a filter or another page hides are still taken by the next bulk action** · ❓ · minor.
A manager ticks an item, then searches, filters or turns the page so that
it leaves the list. It stays ticked, and the next bulk action works on it
too: with one work shown, "Mark DOIs Registered" marked two. Only the
count in the menu and in the confirmation window tells. When as many
items are ticked out of view as the list shows, the menu offers "Select
None" though no box on the page is ticked.
Question: should an action touch items the list no longer shows?
Lean: yes across pages, the only way to act on more than thirty items at
once, but the page should say how many ticked items are hidden.
Basis: probe, 2026-12-30. <sup>f-a37</sup>

### OJS

<a id="ojs1"></a>
**OJS1 — "Never" does not stop an issue's DOI at "Publish Issue"** · ❓ · minor.
With "Automatic DOI Assignment" "Never" and "Issues" ticked, publishing
an issue still gives it a DOI, while the articles scheduled in it get
none.
Question: should "Never" cover issues too?
Lean: yes; the setting's help asks only about submissions, but a manager
who chose "Never" expects no DOI to appear by itself.
Basis: probe, 2026-09-26. <sup>f-ojs1</sup>

<a id="ojs4"></a>
**OJS4 — "Deposit DOIs" on the "Issues" tab queues the issues' deposits but they still read "Unregistered"** · 🐞 · low.
On a journal with Crossref or DataCite configured and "Issues" ticked
under "Items with DOIs", a Journal Manager ticks a published issue on
the DOIs page's "Issues" tab and confirms "Deposit DOIs". The page shows
"Items successfully submitted for deposit" and the issue's deposit is
queued, but the issue still reads "Unregistered". Expanded, it still
reads "The metadata for this item has not been submitted to {agency}."
over a "Deposit DOI(s)" button. The manager expects "Submitted", which
an article gets from the same action and an issue gets from "Deposit
All".

The deposit is not lost: it runs from the queue, and the issue then
reads "Registered" or "Error". Until it has run, the page says the
issue was not sent. A second "Deposit DOIs", the issue's own "Deposit
DOI(s)" or "Deposit All" each queues one more deposit of the same issue,
which sends the agency the same record again.

The wrong "Unregistered" shows on a journal whose queue a worker or a
cron job runs, until the queue is next run. On the default setting,
where queued jobs run at the end of page loads, the deposit runs within
the same page load, and the issue shows the deposit's result as soon as
the list is shown again.
Basis: probe + walk, 2026-11-23. <sup>f-ojs4</sup>

<a id="ojs5"></a>
**OJS5 — DataCite deposits leave a galley DOI "Submitted" and unsent unless its article's DOI goes out with it** · 🐞 · medium · crash: server.
On a journal that deposits article and galley DOIs with DataCite, a
galley's DOI can turn "Submitted" and never be sent. The page reports
"Items successfully submitted for deposit" each time, "Submitted" reads
as a deposit on its way, and later presses of "Deposit All" skip the DOI.

"Deposit All" marks the galley's DOI and starts no deposit at all unless
the article's own DOI is taken in the same act. So it leaves galley DOIs
unsent when the article has no DOI, when the article's DOI is already
"Registered" (galley DOIs turned on after the articles were registered)
and when "Articles" is unticked. Nothing lists a failure.

With "Articles" ticked, "Deposit DOIs" on an article with no DOI whose
galley has one sends the article's record without a DOI first; the
background deposit then fails on the server before it reaches the
galley. Only Administration › "Failed Jobs" lists the failure. The way
round is "Assign DOIs" on the article, then "Deposit DOIs" on it. With
"Articles" unticked "Deposit DOIs" does send the galley's DOI, which is
the way round there.

"Export DOIs" accepts such an article too, and builds a record with an
empty DOI beside the galley's, which DataCite's format check refuses.
Basis: probe + walk, 2026-11-30; "Articles" unticked, probe, 2026-12-30. <sup>f-ojs5</sup> <sup>v12</sup>
Report: refresh owed — the fold of 2026-12-30 (OJS `stable-3_5_0`, two runs) saw "Deposit DOIs" send a galley's DOI while "Articles" is unticked and the DOI then read "Registered"; the report gives 3.5 no way round for that case, where only "Deposit All" leaves it unsent (2026-12-30)

<a id="ojs16"></a>
**OJS16 — A DataCite journal's "Export DOIs" replaces the DOIs page with an error text and downloads nothing when no tar program is configured** · 🐞 · medium · crash: server.
On a journal that registers DOIs with DataCite, "Export DOIs" downloads
nothing when the install's configuration file names no tar program, or
one the server cannot run. "Items successfully exported" shows for a
moment, then the browser leaves the DOIs page for a page that holds only
`{"error":"The route publicknowledge\/api\/v1\/dois\/exports\/null could not be found."}`
(with the journal's own path). A Journal Manager expects the DataCite
file of the ticked articles, for one article as for several. The text
does not name the missing program, and only the browser's Back button
returns to the DOIs page. The "Issues" tab's export ends the same way.
The shipped configuration file names a tar program.
Since: 2022-02-15 (pkp/pkp-lib#7014) · Basis: issue report walk, 2026-12-09; probe, 2026-12-30. <sup>f-ojs16</sup> <sup>v11</sup>
Report: refresh owed — the fold of 2026-12-30 (OJS `stable-3_5_0`, two runs) saw "Items successfully exported" show for a moment before the browser leaves the page, where the report's 3.5 lines say no success message shows; an issue's export, walked on `main` only, ends on the same page there (2026-12-30)

<a id="ojs18"></a>
**OJS18 — DataCite's "Test DOI Prefix" takes any text** · ❓ · minor.
With DataCite chosen and "Testing" ticked, "not a prefix" typed into
"Test DOI Prefix" is saved with "Saved", and the DOIs page offers the
deposits. The Setup tab's "DOI Prefix" refuses such a value (Fields).
Question: should "Test DOI Prefix" be checked as "DOI Prefix" is?
Lean: yes; the journal's test deposits are made under it.
Basis: probe, 2026-12-30. <sup>f-ojs18</sup>

<a id="ojs19"></a>
**OJS19 — With DataCite's "Testing" ticked, an accepted deposit leaves the DOI "Submitted" for good** · ❓ · minor.
A journal tries out its DataCite account with "Testing" ticked. A
deposit the test system accepts leaves the DOI "Submitted", also after
the background deposit has run, and the panel says "This item has been
manually registered with a registration agency.". With Crossref's
"Testing" an accepted deposit reads "Registered".
Question: should a DOI the test system accepted read "Submitted" until
someone marks it?
Lean: yes, nothing was registered; the panel's sentence is the fault of
[A4](#a4).
Basis: probe, 2026-12-30. <sup>f-ojs19</sup>

### OMP

<a id="omp1"></a>
**OMP1 — On a press's DOIs page the "Needs DOI" filter and "Mark DOIs Needs Sync" ignore the DOIs of files** · 🐞 · medium.
A press ticks "Files" under "Items with DOIs". Its DOIs page lists the
books with their file rows, but the filters and one action do not count
the files' DOIs. With another kind ticked too, "Needs DOI" leaves out a
book that has its own DOI but whose file has none. With "Files" alone,
"Needs DOI" and "DOI Assigned" each list every book, so neither tells a
manager which files lack a DOI. "Mark DOIs Needs Sync" refuses a book
whose only registered DOI is a file's. "Assign DOIs" still fills a
missing file DOI on any book that is ticked.
Basis: probe, 2026-10-12. <sup>f-omp1</sup> <sup>v18</sup>

<a id="omp2"></a>
**OMP2 — A DOI typed into a book's file row on a press's DOIs page is saved, but "Save" reports a failure** · 🐞 · medium · crash: server.
On a press's DOIs page, a manager expands a book whose file row ("PDF /
epilogue.pdf") has no DOI, presses "Edit", types a DOI into that row's
DOI box and presses "Save". The server stores the DOI, then answers the
save with an error. The notice reads "Some DOI(s) could not be updated",
and the box is empty again. Only after a reload does the row show the
DOI. A manager who believes
the notice and tries again is refused the same DOI, with the same
notice, because it is already taken. A different DOI is stored and
linked to the file in its place, with the same notice. The first DOI
then belongs to nothing, yet stays taken: it can no longer be given to
this file or any other item on the install, and no screen shows or
removes it. It needs a press with "Files" ticked under "Items with
DOIs", which is off by default. A DOI typed into the book's own row
saves without the error.
Since: 2025-08-20 · Basis: probe, 2026-10-01. <sup>f-omp2</sup>

<a id="omp5"></a>
**OMP5 — "Mark DOIs Registered" on a press marks the file DOIs of a version not yet published** · ❓ · minor.
With "Files" ticked, a press adds a format with a file to a new version
of a published book and gives the file its DOI with "Assign DOIs". "Mark
DOIs Registered" on the book then records that file's DOI as registered
too, though the version it belongs to is not published. Once the version
is published the DOI reads "Needs Sync", though it was never registered.
Until then the page shows neither the file's row nor its status. The
action also reaches the files of an earlier published version, whose
chapter and format DOIs it leaves alone.
Question: should the action leave the files of an unpublished version
alone?
Lean: yes, a low 🐞; the action asks for published items.
Basis: probe, 2026-12-30. <sup>v18</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A preprint server's "DOIs" settings box is labelled "Allow … (DOIs) to assigned to works …"** · 🐞 · low.
A manager of a preprint server opens Settings › Distribution › "DOIs".
The box under "DOIs" is labelled "Allow Digital Object Identifiers
(DOIs) to assigned to works published on this server."; "to be assigned"
is meant. Only the English label of a preprint server has the slip. A
journal's and a press's labels read correctly.
Basis: probe, 2026-10-01. <sup>f-ops1</sup>

<a id="ops2"></a>
**OPS2 — A preprint server offers "Automatic Deposit" but nothing runs it** · ❓ · user-visible.
With Crossref chosen, the Registration tab offers "Enable automatic
depositing" and promises deposits "at scheduled intervals", but a
preprint server's install schedules no deposit, so a ticked box has
nothing to act on and the preprints wait for a manual deposit.
Question: should preprint servers deposit on a schedule, or not offer
the box?
Lean: deposit on a schedule, as a journal does.
Basis: probe, 2026-09-26. <sup>f-ops2</sup>

<a id="ops3"></a>
**OPS3 — A preprint server's Crossref "Username" help reads "see the advise above"** · 🐞 · low.
A manager of a preprint server chooses Crossref as the registration
agency under Settings › Distribution › "DOIs" › "Registration". The help
under "Username" reads "The Crossref username that will be used to
authenticate your deposits. If you are using a personal account, see the
advise above.": "advise" stands where "advice" is meant. A journal's
help has "advice", and also says "please see". Only the English help of
a preprint server's Crossref plugin has the slip.
Basis: probe, 2026-10-01. <sup>f-ops3</sup>

<a id="ops5"></a>
**OPS5 — A preprint server's DOIs page lists drafts nobody has submitted** · ❓ · minor.
On a preprint server an unfinished draft, one an Author started and
never submitted, is listed on the DOIs page with the badge
"Unpublished" and an empty DOI box. A journal and a press list no
such draft.
Question: should the DOIs page list a draft nobody has submitted?
Lean: no; a manager has nothing to register for it, and the other apps
leave drafts out.
Basis: probe, 2026-09-26. <sup>f-ops5</sup>

<a id="ops6"></a>
**OPS6 — A preprint server's Crossref deposit names a DOI once per posted version that shares it** · 🐞 · medium.
On a preprint server that registers DOIs with Crossref, the posted
versions of a preprint made while "DOI Versioning" was "No" share one
DOI. Once the server saves "Yes", the Crossref file for such a preprint,
the one "Export DOIs" downloads and a deposit sends, holds one record
for each version that shares the DOI, newest version first, each
pointing to that version's page. It should hold one record, the newest
version's.

Crossref takes the first record of a DOI in a file, so the DOI is
registered with the newest version and its page, and it refuses each
repeat. The server then counts the deposit as failed and shows the DOI
as "Error" with no "View Error" to say why (Rule 33), on every deposit
of that preprint. Other preprints in the
same "Deposit All" are not affected: each preprint goes to Crossref in a
file of its own. "Mark DOIs Registered" clears the "Error" until the
next deposit. While the server is set to "No", the file names the DOI
once.
Basis: probe, 2026-10-20; the "Error", 2026-12-30. <sup>f-ops6</sup> <sup>v13</sup>
Report: refresh owed — the fold of 2026-12-30 (OPS `stable-3_5_0`, two runs, Crossref's answer from a local stand-in) saw an answer that takes the file and counts a failure leave "Error" with no message and no "View Error" (`CrossrefExportPlugin::depositXML()` stores none on that path), where the report's Impact says "The "Error" carries Crossref's refusal" (2026-12-30)

<a id="ops8"></a>
**OPS8 — A preprint server's Crossref deposit run by the job tool sends the site's address, so DOIs lead to "Login"** · 🐞 · high.
A preprint server registers its DOIs with Crossref and runs its
background jobs with the command-line job tool, as a worker or a cron
job. A manager deposits a posted preprint and expects Crossref to be
given the preprint's page.

Instead, the deposit gives the preprint's address under the site,
`…/index.php/index/preprint/view/…`, where the server's own path
belongs. A reader who follows the DOI lands on the site's "Login" page.
No screen shows the address a deposit sends, so nobody notices, and the
manager cannot correct it.

Where jobs run at the end of page loads (`job_runner = On`, as an
install ships), a deposit run at the end of one of the server's own
pages sends the right address. One run at the end of a site
administration page sends the site's.
Basis: probe + walk, 2026-11-23. <sup>f-ops8</sup>

<a id="ops9"></a>
**OPS9 — In "DOIs for all versions" a screen reader names every version's table by the first version's heading** · 🐞 · minor.
On a preprint server, "View all" opens a window with one table of DOI
boxes for each version (Rule 20). On screen each table stands under its
own version's heading. A screen reader announces every table by the
first heading, so version 2's is read as "Version 1 (2026-12-30)", and a
manager who cannot see the screen cannot tell which version's DOI a box
holds.
Basis: probe, 2026-12-30. <sup>f-ops9</sup>

<a id="ops10"></a>
**OPS10 — A preprint server's "Export DOIs" leaves out a preprint that has no DOI and says nothing** · 🐞 · minor.
A manager ticks two posted preprints, one of them without a DOI, and
confirms "Export DOIs". The page says "Items successfully exported", but
the file holds only the preprint with a DOI. Ticked alone, the preprint
without one brings the "An XML validation error occurred…" window, which
does not say that a DOI is missing. The manager expects to be told which
preprint was left out. The way round is "Assign DOIs" first; the row's
"Needs DOI" badge is the hint.
Basis: probe, 2026-12-30. <sup>f-ops10</sup>


### Retired

<a id="a11"></a>
**A11 — Searching the DOIs page by a DOI misses some DOIs on each app, and fails on a preprint server** · ✅ · retired. Fixed upstream (pkp/ojs#6049, pkp/omp#2565, pkp/ops#1496, for pkp/pkp-lib#13744).

<a id="a13"></a>
**A13 — A bulk action the server refuses on the DOIs page closes its window and shows no message** · ✅ · retired. Fixed upstream (pkp/ui-library#1098, for pkp/pkp-lib#14039).

<a id="a18"></a>
**A18 — A DOI deposit that cannot connect to Crossref or DataCite reads "Submitted" for good, with no error** · ✅ · retired. Fixed upstream (pkp/crossref-ojs#118, pkp/crossref-ops#75, pkp/ojs#5978, for pkp/pkp-lib#13591).

<a id="a23"></a>
**A23 — A journal's or a preprint server's galley given its DOI alone at a publish: its Activity Log line untried** · ✅ · retired. Overturned: not a bug.

<a id="a25"></a>
**A25 — Under "Immediately", declining a submission deletes the DOI its published version shows** · ✅ · retired. Not on this version.

<a id="a26"></a>
**A26 — Under "Immediately", "Revert Decline" does not give the work its DOIs back** · ✅ · retired. Not on this version.

<a id="a27"></a>
**A27 — The DOIs page no longer lists a declined submission that carries a DOI** · ✅ · retired. Not on this version.

<a id="a28"></a>
**A28 — On a journal and a preprint server, "Mark DOIs Registered" also marks an unpublished new version's DOIs, which then never reach the agency** · ✅ · retired. Not on this version.

<a id="a30"></a>
**A30 — Crossref receives a title or subtitle typed with "&" or an italic word as the codes `&amp;` and `<i>…</i>`** · ✅ · retired. Fixed upstream (pkp/crossref-ojs#122, pkp/crossref-ops#79, for pkp/pkp-lib#13807).

<a id="a31"></a>
**A31 — A failed DOI deposit run by the job tool or at a site page's end reads "Error" with no message, for a preprint server's Crossref and a journal's DataCite** · ✅ · retired. Fixed upstream (pkp/ojs#6106, pkp/crossref-ops#81, for pkp/pkp-lib#13860).

<a id="a33"></a>
**A33 — Crossref DOI files split a word typed across two formats and wrap an all-italic title in line breaks** · ✅ · retired. Fixed upstream (pkp/crossref-ojs#133, pkp/crossref-ops#90, for pkp/pkp-lib#14052).

<a id="ojs2"></a>
**OJS2 — On a DataCite journal, "Export DOIs" on an issue downloads nothing and "Deposit All" never sends it** · ✅ · retired. Not on this version.

<a id="ojs6"></a>
**OJS6 — "Deposit DOIs" marks the kept DOI of a review taken out of public view "Submitted", though nothing sends it and the DOIs page no longer lists it** · ✅ · retired. Not on this version.

<a id="omp4"></a>
**OMP4 — With "DOI Versioning" "Yes", "Mark DOIs Unregistered" on a press cannot undo what "Mark DOIs Registered" set on an earlier version** · ✅ · retired. Not on this version.

<a id="ojs9"></a>
**OJS9 — With "Author Response" DOIs turned on, every DOI assignment gives each author response a new DOI** · ✅ · retired. Not on this version.

<a id="ojs17"></a>
**OJS17 — On a journal, the command-line tools fail to load the Crossref plugin, so its hourly reference-DOI match never runs from a cron job** · ✅ · retired. Not on this version.

<a id="ops4"></a>
**OPS4 — On a preprint server, a minor version's galleys get new DOIs instead of keeping their source's** · ✅ · retired. Not on this version.

<a id="ops7"></a>
**OPS7 — A preprint server's Crossref file repeats the preprint's title where its subtitle belongs** · ✅ · retired. Fixed upstream (pkp/crossref-ops#79, for pkp/pkp-lib#13807).

<a id="a17"></a>
**A17 — With "DOI Versioning" "Yes", publishing a new major version leaves the earlier version's DOI "Registered" instead of "Needs Sync"** · ✅ · retired. Not on this version.

<a id="ojs3"></a>
**OJS3 — A journal's publish window lists the missing-ISSN warning for Crossref twice** · ✅ · retired. Not on this version.

<a id="ojs7"></a>
**OJS7 — A review that loses its "Unregistered" DOI and qualifies again gets a new DOI under "Immediately…" and none under the other settings** · ✅ · retired. Not on this version.

<a id="ojs8"></a>
**OJS8 — With DataCite and "DOI Versioning" "Yes", a deposit is given only the current version, yet every published major version's DOIs are marked "Submitted"** · ✅ · retired. Not on this version.

<a id="ojs10"></a>
**OJS10 — A cancelled reviewer's review stays on the DOIs page and is still deposited with Crossref** · ✅ · retired. Not on this version.

<a id="ojs11"></a>
**OJS11 — A journal's Crossref deposit names a DOI twice, older version first, after "DOI Versioning" is switched on** · ✅ · retired. Not on this version.

<a id="ojs12"></a>
**OJS12 — Saving "DOI Versioning" "Yes" leaves Crossref's required "Update Policy DOI" empty** · ✅ · retired. Not on this version.

<a id="ojs13"></a>
**OJS13 — On a DataCite journal, a work whose supplementary galley file has a "Subject" can be neither exported nor deposited** · ✅ · retired. Fixed upstream (pkp/ojs#6196, for pkp/pkp-lib#13680).

<a id="ojs14"></a>
**OJS14 — Every save of the DOIs "Setup" tab is refused on a journal that once turned on DOIs for author responses** · ✅ · retired. Not on this version.

<a id="ojs15"></a>
**OJS15 — "Export DOIs" on a journal issue downloads nothing and leaves its window open with no message** · ✅ · retired. Not on this version.

<a id="omp3"></a>
**OMP3 — A chapter that cannot have a DOI reads "Needs DOI"** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2026-12-30: OJS
`1838d13871` and OMP `079b6c4f89` (both lib/ui-library `0f33b2fca9`), OPS
`807f78b9f5` (lib/ui-library `71c96fb7a6`), all three with lib/pkp
`8b5600c3fc`; the Crossref plugin `a291742972` on OJS and `ec3d24828f` on
OPS, the DataCite plugin inside OJS. Paths without an app are the same
file in the three. A probe dated 2026-12-30 was driven on this version at
these commits, on PHP 8.3 and PostgreSQL, every fact in two runs per app,
on journals, presses and preprint servers made for it; the kept checks
are under
`lines/stable-3_5_0/shared/playwright/checks/U45-stable-3_5_0/`:
`K1/k1.js` (access, the "Setup" tab, the kinds, the patterns), `K2/k2.js`
(when DOIs are made, issues, versions, what readers see, the Activity
Log), `K3/k3.js` (the DOIs page), `K4/k4.js` (the "Registration" tab, the
agencies' settings, the tools pages, the daily task), `K5/k5.js` (export,
deposit, the agency panel) and `K6/k6.js` (a press's chapters, formats
and files). In K5 the agencies were a stand-in on the same machine, which
served their published formats, kept each file sent and answered as told:
no request reached an agency. Notes v1 to v20 hold what the checks found,
by subject. Unless a note names this version, the older probes it dates
were driven on the apps' development line; they stay as the history of
the claim.

<a id="fn-a"></a>
**a** — Scope: every row type of a press's DOI list
(`DoiListPanelOMP.vue` `publication`, `chapter`, `representation`,
`file`) and the `omp/api/v1/_dois/BackendDoiController` chapter and
format ops are this spec's (Rules 45–54, notes z1–z13, added
2026-09-29); the chapters and formats themselves are
*Chapters & work type*'s and *Publication formats & proof terms*'s.
Agency plugins in the checkouts: `ojs/plugins/generic/crossref`, `ojs/plugins/generic/datacite`,
`ops/plugins/generic/crossref`; `omp/plugins/generic/` holds none (no class
implementing `IDoiRegistrationAgency`). Live-probed 2026-09-26 (Purpose;
Settings bullet 11), all three apps: on `publicknowledge` and on new
scratch contexts the Plugins list shows "Crossref Manager Plugin" (and on
a journal "DataCite Manager Plugin") unticked and the "Registration" tab
reads "No Registration Agency Enabled"; a press lists no agency plugin
and its DOIs page offers no export or deposit. An earlier read on
2026-09-25 had found Crossref ticked on a scratch journal; it did not
hold on this fleet. Every opening of the Plugins tab fires the Plugin
Gallery's `plugin-gallery-grid/fetch-grid`, which answers 500 on the test
installs (a known failure of the plugins screen, not of this feature).
Live-probed 2026-12-30 on this version: holds (v1).

<a id="fn-q1"></a>
**q1** — Live-probed 2026-09-26 (Purpose; Rule 34), OJS and OPS, the
press as control: ticking "DataCite Manager Plugin" on a journal ("The
plugin "DataCite Manager Plugin" has been enabled.") adds "DataCite" to
the list; with both plugins on it offers "None", "DataCite", "Crossref".
Choosing an agency and "Save" answered 200. Unticking the chosen agency's
plugin asks "Are you sure you want to disable this plugin?"; after "OK"
("The plugin "Crossref Manager Plugin" has been disabled.") the list no
longer names the agency while the other one is still enabled, or the tab
reads "No Registration Agency Enabled" with none; ticking the plugin
again does not bring the choice back. The agency's saved fields and "Enable automatic
depositing" stayed stored and showed filled when it was chosen again.
Live-probed 2026-12-30 on this version: holds (v1).

<a id="fn-b"></a>
**b** — `lib/pkp/pages/dois/PKPDoisHandler.php`: role assignment
`ROLE_ID_MANAGER`, `ROLE_ID_SITE_ADMIN` for `index` (and a `management`
op with no method); policies `ContextRequiredPolicy`, `DoisEnabledPolicy`
(`enableDois` and a non-empty `enabledDoiTypes`, message
`doi.authorization.enabledRequired`), then the role policy; no
`permitSettings` check. Failure: `PKPPageRouter::handleAuthorizationFailure()`
→ `user/authorizationDenied?message=…` (signed out: Login). App
subclasses `ojs|omp|ops/pages/dois/DoisHandler.php` add no ops. The API
routes behind the page (`api/v1/dois`, `api/v1/_dois`) take the same
roles and `DoisEnabledPolicy`. The settings forms save through
`PUT api/v1/contexts/{id}` and `PUT api/v1/contexts/{id}/registrationAgency`
(`PKPContextController::editDoiRegistrationAgencyPlugin()`, manager or
admin). Live-probed 2026-09-26 (Actors rows 1–5), all three apps: the
Editor and the Production Editor open Settings › Distribution and the
DOIs page (OPS: the manager only); `admin` sees "DOIs" and opens the page
on scratch contexts and on `publicknowledge`; Section Editor, Copyeditor,
Reviewer, Author and Reader (OPS: Moderator, Editorial Board Member,
Author, Reader) get "The current role does not have access to this
operation." at Settings › Distribution.
Live-probed 2026-12-30 on this version: holds (v1).

<a id="fn-q2"></a>
**q2** — Live-probed 2026-09-26 (Actors row 2), all three apps: (1) the
Editor and the Production Editor with "Permit changes to Settings"
unticked see "DOIs" in the side menu and get the full page ("Bulk
Actions", filters); (2) Section Editor, assistant-level roles, Reviewer,
Author and Reader have no "DOIs" entry, and the address lands on
`user/authorizationDenied` with "The current role does not have access
to this operation."; (3) with "DOIs" unticked and saved, the manager, the
Editor, the Section Editor, the Copyeditor, the Reviewer, the Author, the
Reader and `admin` all get "You cannot call this operation without DOIs
enabled."; (4) signed out, the Login page.
Live-probed 2026-12-30 on this version: holds (v1).

<a id="fn-c"></a>
**c** — Forms: `lib/pkp/classes/components/forms/context/PKPDoiSetupSettingsForm.php`
(groups `doiDefaultGroup`, `doiSettingsGroup` `showWhen enableDois`,
`doiCustomSuffixGroup` `showWhen [doiSuffixType, customPattern]`, which
does not test `enableDois`; fields `enableDois`, `doiPrefix`,
`doiCreationTime`, `doiSuffixType`,
`doiPublicationSuffixPattern` (label `manager.language.submissions`),
`doiRepresentationSuffixPattern`; `doiCreationTime` offers
`CREATION_TIME_COPYEDIT`, `CREATION_TIME_PUBLICATION`,
`CREATION_TIME_NEVER`); app subclasses
`classes/components/forms/context/DoiSetupSettingsForm.php` add
`enabledDoiTypes` (OJS `publication`, `issue`, `representation`; OMP
`publication`, `chapter`, `representation`, `file`; OPS `publication`,
`representation`), filtered by the configured agency's `allowedBy`, and
the pattern boxes (OJS `doiIssueSuffixPattern`; OMP
`doiChapterSuffixPattern`, `doiSubmissionFileSuffixPattern`); OPS alone
adds the `doiVersioning` radios, `null` read as true. Vue: `DoiSetupSettingsForm.vue`
(clears the `doiPrefix` error when `enableDois` changes). Validation:
`lib/pkp/schemas/context.json` (`doiPrefix` `regex:/^10\.[0-9]{4,7}$/`,
message `validator.regex` "This is not formatted correctly.");
`PKPContextService::validate()` (`enableDois` and empty `doiPrefix` →
`doi.manager.settings.doiPrefix.required`; empty publication /
representation pattern under `customPattern` →
`doi.manager.settings.doiSuffixPattern.required`); OJS and OMP
`ContextService::validateContext()` for the issue, chapter and file
patterns. Defaults (app `schemas/context.json`): `enableDois` true,
`enabledDoiTypes` `["publication"]`, `doiCreationTime`
`copyEditCreationTime`, `doiSuffixType` `default`; `doiVersioning` is
false where no form offers it (OJS, OMP) and true on OPS. Labels: app `locale/en/manager.po` over lib/pkp's
(`manager.setup.enableDois.description`, `doi.manager.settings.*`); OPS
`manager.setup.enableDois.description` "…to assigned to works…";
`doi.manager.settings.doiCreationTime.copyedit` OPS "Upon reaching the
production stage". The whole form posts every field (`Form.vue`
`submitValues`). Live-probed 2026-09-26 (Fields, the Setup tab; Rules 1,
4; Settings bullets 1–5), all three apps: labels, help texts, boxes and
radios as quoted, each option saved and read back after a reload; a
refused save shows the message under the box, the footer "Please correct
one error. Go to DOI Prefix: … Jump to next error" and the page notice
"The form was not saved because 1 error(s) were encountered. Please
correct these errors and try again."; with "Custom pattern" selected,
unticking "DOIs" (unsaved, and saved and reloaded) left the pattern
group on screen with the typed pattern in its box; an unsaved change
survived a move to "Registration" and to another top tab, and was gone
after leaving the page, with no question asked. Unticking "DOIs", or
every kind, and saving removed the side-menu entry (from the next page
load: v1); the reader page
kept the DOI, and ticking "DOIs" again brought back the same DOIs.
Live-probed 2026-12-30 on this version: holds (v1).

<a id="fn-y"></a>
**y** — Live-probed 2026-09-24 (U08 claim check, all three apps): DOIs on
by default on `publicknowledge` and every scratch context, the first kind
ticked, no prefix; managers' side menus show "DOIs". Live-probed
2026-09-23 (U08 claim check K4): after "DOIs" was unticked and saved,
ticking it again and pressing "Save" answered 400 with "A DOI prefix is
required" under the box and "The form was not saved because 1 error(s)
were encountered…". The prefix warning: `templates/management/dois.tpl`
(each app) `manager.dois.settings.prefixRequired`, shown when
`enableDois` and no `doiPrefix`, link `management/settings/distribution#dois`.
Live-probed 2026-09-26 (Rules 1, 2), all three apps: the arrival state
again; the warning verbatim; "Add DOI prefix" lands on Settings ›
Distribution with "DOIs" › "Setup" selected; an item published without a
prefix reads "Needs DOI" and "Bulk Actions" offers no "Assign DOIs"; a
DOI typed by hand without a prefix answered 200, reads "Unregistered"
after a reload and shows on the reader page.
Live-probed 2026-12-30 on this version: holds (v1).

<a id="fn-q3"></a>
**q3** — Live-probed 2026-09-26 (Fields, "DOI Prefix"), all three apps:
"10.123", "10.12345678", "11.1234" and "10.1234/" refused with "This is
not formatted correctly." under the box; "10.1234" and "10.1234567"
saved and read back after a reload; the help's "Crossref" and "DataCite"
link to their sites. A prefix typed with surrounding spaces is saved
without them.
Live-probed 2026-12-30 on this version: holds (v1).

<a id="fn-q4"></a>
**q4** — Live-probed 2026-09-26 (Fields, "Custom DOI Suffix Pattern"),
all three apps: the group appears on selecting "Custom pattern"; the
journal's help lists "%j Journal Initials … %x Custom Identifier", the
press's "%p Press Initials … %x Custom Identifier", the server's "%j.%a
Preprints", "%j.%a.g%g Galleys". "Submissions" empty with the first kind
ticked: "A DOI suffix pattern is required." under "Submissions"; "Issues"
(journal), "Files" (press), "Preprint galleys…" (server) ticked with
their box empty: the same message under that box; the kind unticked with
its box empty: saved. After the refusal, unticking the flagged kind left
"Save" disabled until a character was typed in the flagged box and
removed again; the save then passed. Live-probed again 2026-12-04, all
three apps on `main` (OJS `d030dc544a`, lib/pkp `14be02ceee`), two runs
each on scratch contexts: the group absent under "Default" and "None"
and present under "Custom pattern"; the help's lead-in "…may use the
following symbols to generate a suffix:" (journal, server) and "…to
generate the suffix:" (press), its closing "Beware that custom suffix
patterns often lead to problems…" paragraph as quoted in Fields. Every
kind ticked and every box empty: "Save" answered 400, "A DOI suffix
pattern is required." under each ticked kind's box (journal 3, press 4,
server 2). "Save" was
disabled at once after the refusal, stayed disabled once the other
flagged boxes were filled with the kind still ticked, and after the
kind was unticked, the message staying under that kind's box; typing
"x" in the box and emptying it made "Save" pressable, and the save
answered "Saved". Every box then saved, with "Saved" and no message, a
set ending "&x" and then the set of [note f-a32](#fn-f-a32), each read back on the page
and after a reload (A32). With "Submissions" typed over and unsaved, the
side menu's "DOIs" opened the DOIs page with no question; back on the
tab, the box read its saved value.
Live-probed 2026-12-30 on this version: holds (v1).

<a id="fn-d"></a>
**d** — `lib/pkp/classes/components/forms/context/PKPDoiRegistrationSettingsForm.php`:
agencies from the hook `DoiSettingsForm::setEnabledRegistrationAgencies`
(registered only by enabled agency plugins); with more than the "None"
option, the `registrationAgency` select and `automaticDoiDeposit`
(`showWhen registrationAgency`), else the `noPluginsEnabled` HTML field;
agency fields in the group `agencySpecificSettings`
(`DoiRegistrationSettingsForm.vue` swaps them when the select changes).
Save: `PKPContextController::editDoiRegistrationAgencyPlugin()` validates
and saves the context fields first, then, for a newly chosen agency,
`array_intersect()`s `enabledDoiTypes` with `getAllowedDoiTypes()` and
saves that, then validates the agency fields
(`RegistrationAgencySettings::validate()`) and answers 400 on errors. OMP
`DoiSetupSettingsForm` calls `removeField(automaticDoiDeposit)` on a form
that has none. Plugin disable: `CrossrefPlugin::setEnabled(false)` (and
DataCite's) resets `registrationAgency`; the stored agency settings and
`automaticDoiDeposit` are kept. Neither plugin registers a scheduled task
or hooks into a submission's references. Live-probed 2026-09-26
(Fields, the Registration tab; Rules 34, 35), OJS and OPS, the press as
control: the list shows no agency on a new context; choosing
an agency sends no request and shows its block; "Save" answered "Saved"
and the agency, "Enable automatic depositing" and the block's fields
read back after a reload; the tab without a plugin (all three apps) still has
"Save", which answered 200 with nothing stored; an unsaved choice
survived a move to "Setup" and back and was gone after leaving the
page. With no agency stored the form passes `null`, the value of "None"
(`Context::SETTING_NO_REGISTRATION_AGENCY`), and `Field::getConfig()`
hands it on as it is, so the list shows "None".
Live-probed 2026-12-30 on this version: holds (v3).

<a id="fn-e"></a>
**e** — `ojs/plugins/generic/crossref/classes/CrossrefSettings.php`:
schema `required: depositorName, depositorEmail`; `depositorName` max 60,
`depositorEmail` email max 90, `username` max 120, `password` max 50,
`testMode`; fields in order: preamble (`_getPreambleText()`: the
`plugins.importexport.common.missingRequirements` notice with
`…error.publisherNotConfigured` / `…error.issnNotConfigured` when
`publisherInstitution` / both ISSNs are empty, then
`…settings.depositorIntro`), `depositorName`, `depositorEmail`,
`credentialsExplanation`, `username`, `password` (description
`plugins.importexport.common.settings.form.password.description`, the
plain-text sentence), `testMode`. OPS `CrossrefSettings.php`: no
requirements notice. Live-probed 2026-09-26 (Fields, the Crossref
block; Rules 37, 38), OJS and OPS: "Crossref Settings", the notice on a
journal without publisher or ISSN (publisher only: only the ISSN line;
an ISSN only: only the publisher line; both: none; each "Journal
Settings Page" link opens Settings › Journal in a new tab; "Save" with
the notice shown answered "Saved"); "Depositor name" empty: "This field
is required.", 61 characters: "This may not be greater than 60
characters."; "Depositor email" "not-an-email": "This is not a valid
email address.", 91 characters refused; "Username" 121 and "Password"
51 characters refused; "Testing" unticked on arrival. An empty required box is
refused in the browser, a server refusal also shows the page notice.
Live-probed 2026-12-30 on this version: holds (v2).

<a id="fn-q5"></a>
**q5** — Live-probed 2026-09-26 (Rule 35; A5, A6), OJS and OPS, and
DataCite on a journal: a 61-character "Depositor name", a valid email,
"Enable automatic depositing" ticked and "Save" showed the message under
the box and in the footer; after a reload the list read "Crossref",
"Enable automatic depositing" was ticked, the depositor boxes were empty,
and the Setup tab no longer listed the galley box. A refused DataCite
save kept "DataCite" the same way.
Live-probed 2026-12-30 on this version: holds (v3).

<a id="fn-f"></a>
**f** — `ojs/plugins/generic/datacite/classes/DataciteSettings.php`: no
required fields; `username`, `password`, `testUsername`, `testPassword`,
`testDOIPrefix` max 50; `addValidationChecks()` requires `testDOIPrefix`
with `testMode` (`plugins.importexport.datacite.settings.form.testDOIPrefixRequired`);
both password boxes carry the plain-text sentence of note e; preamble
`…datacite.settings.description` and `…datacite.intro`.
`DatacitePlugin::isPluginConfigured()`: required props, then the prefix
(or the test prefix under test mode). Live-probed 2026-09-26 (Fields,
the DataCite block), OJS; no DataCite row on a press's or a preprint
server's Plugins list: the heading, the two opening texts, "Username
(symbol)" plain and "Password" hidden, "Test Username" plain and "Test
Password" hidden, 51 characters in each refused with "This may not be
greater than 50 characters." and 50 accepted; "Testing" with its text,
unticked. The "Test DOI Prefix" box shows whether or not "Testing" is
ticked.
Live-probed 2026-12-30 on this version: holds (v2).

<a id="fn-q7"></a>
**q7** — Live-probed 2026-09-26 (Fields, "Test DOI Prefix"; Settings
bullet 10), OJS: "Testing" ticked with "Test DOI Prefix" empty: "A test
DOI prefix is required when using the test system for DOI
registration." and "Please correct one error."; "10.5072": "Saved", read
back after a reload.
Live-probed 2026-12-30 on this version: holds (v2).

<a id="fn-g"></a>
**g** — `ojs|omp|ops/templates/management/dois.tpl` (heading
`doi.manager.displayName`, tabs `submission-doi-management` label
`article.articles` / `submission.list.monographs` / `common.publications`,
OJS `issue-doi-management` `issue.issues`); `DoisHandler::getTemplateVariables()`
(OJS: Articles tab when `publication` or `representation` is enabled; Issues tab on `issue`; OMP and OPS: any
kind). List panels: `lib/pkp/classes/components/listPanels/PKPDoiListPanel.php`
(`count` 30, the "Status" and "Registration" filters), app
`classes/components/listPanels/DoiListPanel.php` (OJS issue autosuggest
`FieldSelectIssues` on the submissions list; OMP/OPS "Publication
Status"), titles `doi.manager.submissionDois` ("Article DOIs", "Monograph
DOIs", "Preprint DOIs") and `doi.manager.issueDois`. Vue:
`components/Container/DoiPage{OJS,OMP,OPS}.vue`,
`components/ListPanel/doi/DoiListPanel.vue` (+ `DoiListPanel{OJS,OMP,OPS}.vue`).
Live-probed 2026-09-26 (Fields, the DOIs page; Rules 14, 23), all three
apps: heading "DOIs"; tabs and list titles as stated ("Issues" alone
gives only an "Issues" tab; galleys alone an "Articles" tab; a press with "Files" alone still shows "Monographs"); the header's
"Search", "Bulk Actions" and, with an agency configured only, "Deposit
All"; 30 items on the first page, "Previous 1 2 Next", the 31st on page 2.
Live-probed 2026-12-30 on this version: holds (v4).

<a id="fn-o"></a>
**o** — `DoiListPanel.vue` `<Search>` (`common.search`,
`common.clearSearch`; the phrase is sent on Enter), filters sidebar
(`common.filter` "Filters", `addFilter()`: `unregistered` also sets
`doiStatus` unregistered and the published status; one value per
param), `openStatusInfoModal()` →
`DoiStatusInfoModal.vue` (`manager.dois.help.statuses.title`, rows
needsDoi, doiAssigned, unregistered, submitted, registered, error, stale
with their `.description`); the button holds only an icon. Search:
`PKPSubmissionController` `searchPhrase` → `Collector::searchPhrase()`;
`Doi::beginsWithDoiPrefixPattern()` (`/^\d+\./`) switches to
`addFilterByAssociatedDoiIdsToQuery()` (`LIKE '{phrase}%'` over the
enabled kinds' DOIs). Filters: `Collector::addHasDoisFilterToQuery()`,
`addDoiStatusFilterToQuery()` (app copies). Live-probed 2026-09-26
(Fields, "Search"; Rule 21), all three apps, two runs each: typing a
phrase left the list as it was, Enter narrowed it; title words (first
or middle) and a contributor's given or family name find the work;
"Clear search phrase" appears once a phrase is set and empties the box
and the list's filter.
Live-probed 2026-12-30 on this version: holds (v7).

<a id="fn-q8"></a>
**q8** — Live-probed 2026-09-26 (Fields, "Filters"; Rule 22), all three
apps: each filter narrows the list, reads chosen and gains "Clear
filter: {name}"; pressing it again lifts it; "Needs DOI" then "DOI
Assigned" leaves only the second; "Unregistered" then "Registered" only
the second; "DOI Assigned" with "Registered" combine. "Unregistered"
keeps published works with an "Unregistered" DOI and drops unpublished
ones. On a journal and a preprint server a work with its own DOI set and
its galley's empty is under both "Needs DOI" and "DOI Assigned"; on a
press a book with its own DOI and no file DOI is not under "Needs DOI"
(two runs). The journal's "Issues" box suggested nothing for "Vol" or
"1", "Vol. 1 No. 1 (2025)" for "2025" and "Vol. 1 No. 1", and choosing
it kept that issue's articles; the box is absent on the "Issues" tab.
The info button opens "DOI Statuses", a "Status" / "Description" table
of seven lines ("DOI Assigned — All items assigned a DOI." after "Needs
DOI"); the button has no label, `aria-label` or title.
Live-probed 2026-12-30 on this version: holds (v7).

<a id="fn-p"></a>
**p** — `DoiListPanel.vue`: `openBulkExport()`, `openBulkMarkRegistered()`,
`openBulkMarkUnregistered()`, `openBulkMarkStale()`, `openBulkAssign()`
(`canAssignDois`: prefix and a kind), `openBulkDeposit()`,
`openBulkDepositAll()`; `openBulkActionDialog()` (title = label, the
`…prompt` message, buttons label + `common.cancel`); `onBulkActionComplete()`
reloads and clears `selected`; `failedDoiActions` → dialog
`manager.dois.update.failedCreation` with `DoiFailedActionDialogBody.vue`;
other errors → `ajaxErrorCallback()`, an "Error" window with the server's
sentence and "OK" (pkp/ui-library#1098). "Export DOIs" follows
`dois/exports/{temporaryFileId}` by a link in the page, so an answer
without a file opens as a page (OJS16). API:
`lib/pkp/api/v1/dois/PKPDoiController.php` `assignSubmissionDois()`
(no ids → `api.404.resourceNotFound`; no prefix → 403
`api.dois.403.prefixRequired`), `markSubmissionsRegistered()` (valid =
current publication published; else `DoiException::SUBMISSION_NOT_PUBLISHED`
per item, nothing marked), `markSubmissionsUnregistered()` (any of the
context's submissions), `markSubmissionsStale()` (published and
`doiStatus` submitted/registered, read on the current publication's own
or galley DOI by the app `Collector::addDoiStatusFilterToQuery()`, else `INCORRECT_STALE_STATUS`),
`exportSubmissions()` (every id a published submission, else
`api.dois.400.invalidPubObjectIncluded`; no DOI asked for; one
`temporaryFileId`; any format error → 400 `api.dois.400.xmlExportFailed`
alone),
`depositSubmissions()` (published only; dispatches `DepositSubmission`,
`markSubmitted()`), `depositAllDois()` → `Repository::depositAll()`
(`DAO::getAllDepositableSubmissionIds()`: statuses unregistered, error,
stale, on the current published publication); `getDoisForSubmission()`
walks every publication of the work on OJS and OPS, the current one and
every proof file on OMP; OJS `api/v1/dois/DoiController.php` the issue twins
(`ISSUE_NOT_PUBLISHED`). Empty selection: the ids array is empty →
`api.dois.404.noPubObjectIncluded`. Live-probed 2026-09-26 (Rules 24–29),
all three apps (export and deposit OJS Crossref and DataCite, OPS
Crossref; the manager, the Editor and the Site Administrator alike):
"Bulk Actions" and "Take action on {count} selected item(s)." as
stated, the count following the ticks; every action's window with its
question, its button and "Cancel"; "Cancel" sends nothing and keeps the
ticks; after any confirmed action the list reloads with nothing ticked.
"Assign DOIs" is missing from a context without a prefix; it gave the
missing DOIs in the "Default" shape and left carried ones alone
("Items successfully assigned new DOIs"), the unpublished issue's own
DOI on the "Issues" tab included; a pattern needing an issue gave the
"DOI Updates Failed" window while the other ticked work got its DOI.
"Mark DOIs Registered", "Unregistered" and "Needs Sync" gave the success
notices and the "DOI Updates Failed" lines as quoted, on the "Issues"
tab too. "Deposit DOIs" set "Submitted" at once and after a reload;
"Deposit All" set every published "Unregistered" and "Needs Sync" work,
and the published issue, to "Submitted", leaving the rest. Every
confirmed "Export DOIs" answered 400 "An XML validation error occurred
and the XML could not be exported." with nothing downloaded: the
install fetches the agency's schema
(`https://www.crossref.org/schemas/crossref5.4.0.xsd`,
`http://schema.datacite.org/meta/kernel-4/metadata.xsd`) through the
test installs' dead proxy.
Live-probed 2026-12-30 on this version: holds (v10).

<a id="fn-q19"></a>
**q19** — Live-probed 2026-09-26 (Rules 24, 26, 29; A13), all three
apps: with nothing ticked each action's window opened reading "0
item(s)"; its button sent the request, which answered 404 ("No valid
publication objects were included with the request.", for "Assign DOIs"
"The requested resource was not found."), and the window closed with no
other window or notice (a watcher on the page saw none; OJS twice): the
retired A13, whose fix pkp/ui-library#1098 shows the reason in an "Error"
window on this version. One
published and one unpublished item ticked: "Mark DOIs Registered"
marked nothing and listed the unpublished one in "DOI Updates Failed";
"Export DOIs" and "Deposit DOIs" answered 400 "One or more invalid
publication objects were included with the request." and closed with
no message, both items keeping their badges.
Live-probed 2026-12-30 on this version: holds (v10).

<a id="fn-q51"></a>
**q51** — Live-probed 2026-10-15 (Rule 29; OJS5), two runs, files built
read-only with validation off.
DataCite (phase `datacite`): OJS work 17, both DOIs given by
"Assign DOIs", its "Article" DOI emptied with "Edit" › "Save" ("DOI(s)
successfully updated"; the row "Article: Needs DOI", "PDF:
Unregistered"): "Export DOIs" asked "You are about to export DOI
metadata records for 1 item(s) for DataCite…" and answered the
standing schema window ("Failed to locate the main schema resource at
'http://schema.datacite.org/meta/kernel-4/metadata.xsd'."), as with both
DOIs kept; the file held the article's record with an empty
`<identifier identifierType="DOI"/>` and a `relatedIdentifier` "HasPart"
naming the galley's DOI, then the galley's record. On this version a
work with no DOI at all is not refused either (note p), and DataCite's
own format refuses the empty identifier (v11).
Live-probed 2026-12-30 on this version: holds (v11).

<a id="fn-q52"></a>
**q52** — Live-probed 2026-10-19 (Rules 11, 29b, 38), OJS
`stable-3_5_0` (3.5.0.5), PKP's default test dataset, signed in as
`dbarnes` (Journal editor, a manager-level role), twice on a freshly
reset install. "Setup" has no "DOI Versioning", the Crossref block no
"Crossmark" or "Update Policy DOI"; "Create New Version" ("Are you sure
you want to create a new version?", "Yes") kept the DOI, and every file
(built read-only, validation off, by
`shared/playwright/checks/U45/H15/xml-read.php --raw`) held one
`journal_article`, the current version's, valid against Crossref's 5.4.0
schema; the row read "Unregistered" with no "View all". Code: OJS
`ArticleCrossrefXmlFilter::process()` (the current publication); OPS
`PreprintCrossrefXmlFilter::process()` (the current publication with
`doiVersioning` off, else every published publication with a DOI, newest
first). Abstract: one `jats:abstract` per stored locale, a single
`jats:p` of the text with its tags stripped.
Live-probed 2026-12-30 on this version: holds (v13).

<a id="fn-q54"></a>
**q54** — Walked 2026-11-18 and 2026-11-19 (Rule 29b; the retired A30
and OPS7) at the heads of pkp/crossref-ojs#122 (`622a14df8d` with
ojs#6098) and pkp/crossref-ops#79 (`e72c479a64` with ops#1519) on
`stable-3_5_0`, before their merge.
`checks/sync/pkp-lib-13807/walk.js` on PKP's default test dataset,
freshly loaded per run, signed in as `dbarnes`: OJS article 5 and OPS
preprint 1, "Title" retyped `hkrb forest trees & shrubs` with "shrubs" in
italics (Ctrl+I), "Subtitle" `rocks & sand`, each "Save" answering
"Saved"; published into Vol. 1 No. 2 (2014) (OPS: posted); "Assign DOIs";
"Export DOIs" answered the standing "Error" window, so the file was built
on the server with the plugin's own export, format check off, then
checked against Crossref's 5.4.0 schema: valid on every run. Both apps'
files read `<title>hkrb forest trees &amp; <i>shrubs</i></title>` and
`<subtitle>rocks &amp; sand</subtitle>`, the preprint's subtitle its own.
The "Prefix" and the angle brackets were walked on `main` alone: the
"Title" `hkrb a <b> c plain` ("plain" in italics) with the "Prefix" `L'`
is written `<title>L' hkrb a &lt;b&gt; c <i>plain</i></title>`. The stored
HTML goes through the site's HTML filter first (`stripUnsafeHtml()`,
`allowed_html`). Code-read and the PRs' unit tests
(`TitleFaceMarkupTest`): `<strong>` and `<em>` are written as themselves,
a line break as a space, a script's content is dropped, and any other tag
a site's `allowed_title_html` lets through is dropped with its text kept.
Since pkp/crossref-ojs#133 and pkp/crossref-ops#90 (pkp/pkp-lib#14052) a
title made only of formatted words is written on one line.
Live-probed 2026-12-30 on this version: holds (v13).

<a id="fn-q56"></a>
**q56** — The Crossref file's namespace and `schemaLocation` are 5.4.0
(`https://www.crossref.org/schemas/crossref5.4.0.xsd`,
`CrossrefExportDeployment`). `exportXML()` validates it and a DataCite
file (`http://schema.datacite.org/meta/kernel-4/metadata.xsd`); a libxml
error, "Failed to locate the main schema resource" included, reaches the
page as the one sentence of `api.dois.400.xmlExportFailed`, the list
dropped. `exportAndDeposit()` runs the same check, collects the errors
and posts the file all the same. The file name is
`ImportExportPlugin::getExportFileName()`: the plugin's prefix, the date
and time, the objects part (`articles`, `preprints`, `issues`) and
`$context->getId()`; DataCite's adds the record's ID before it.
Live-probed 2026-12-30 on this version: holds (v11).

<a id="fn-m"></a>
**m** — `components/ListPanel/doi/DoiListItem.vue`: tick box, title link
(`target="_blank"`), `{{ item.id }}`, the badge (`publicationStatusLabel`
when unpublished, else `depositStatusString`: the status of
`currentVersionDoiObjects[0]`, "Needs DOI" when no `doiObjects` entry of
any version has a `doiId`), `Expander` ("Show more details about {id}");
expanded: `PkpTable` with the two `doiListColumns` `common.type` and
`manager.dois.title`, rows `currentVersionDoiObjects`; the versions bar
(`doi.manager.versions.countStatement`, `doi.manager.versions.view`) when
`item.versions.length > 1` and `versionDois`; Edit/Save
`:is-disabled="isDeposited || isSaving"`; the depositor panel
(`manager.dois.registration.*`: `notPublishedDescription`,
`notSubmittedDescription`, `submittedDescription`,
`manuallyMarkedRegistered` when the first DOI's `registrationAgency` is
null; buttons `viewRecord` when deposited with a registered message,
`depositDois` when published and not deposited, `viewError` on error with
a message). `isDeposited`: submitted, registered. Row building:
`DoiListPanelOJS.vue` (`article.article`, galley label, `issue.issue`),
`DoiListPanelOMP.vue` (`submission.monograph`, chapters,
`manager.dois.formatIdentifier.file`, "{format} / {file}"),
`DoiListPanelOPS.vue` (`submission.publication` "Preprint", galleys).
`DoiItemVersionModal.vue` (`doi.manager.versions.modalTitle`; one block
per entry of `DoiListPanel.getVersions()`, which returns every
publication; header `publication.version` with "({datePublished})" or
`publication.status.unpublished`; one Edit/Save for the whole window).
Live-probed 2026-09-26 (Fields, an item's row and expanded view; Rules
16, 17, 19, 20, 30), all three apps: the row's tick box, "Lovelace —
Axolotl limb memory" as a link opening the version's public page in a
new tab (for an unpublished work too, the manager seeing its preview),
the submission ID, the badge, the expander "Show more details about
{id}"; the expanded view with the rows "Article", "PDF", a press's "PDF / article.pdf", an issue's "Issue"; "Edit" greyed
while "Registered" (three apps) and "Submitted" (journal), enabled again
after "Mark DOIs Unregistered", and enabled while "Needs Sync". With a
newer version created and unpublished the expanded view kept showing
the published version.
Live-probed 2026-10-05 (Rule 16; A24), all three apps, three runs: the
link carries `target="_blank"` to the version's page (OJS
`article/view/{id}/version/{pub}`, OMP `catalog/book/…`, OPS
`preprint/view/…`); the number is the submission ID; the badge
"Unpublished" for an unpublished work or issue, the status otherwise;
issue rows "Vol. 1 No. 1 (2025)"; a plain title reads as typed.
Live-probed 2026-12-30 on this version: holds (v5).

<a id="fn-n"></a>
**n** — `DoiListItem.saveDois()`: only changed boxes; no DOI yet →
`POST api/v1/dois` then a `PUT` to the item's own `api/v1/_dois` address
with `doiId`; emptied → `DELETE api/v1/dois/{id}`;
changed → `PUT api/v1/dois/{id}` (with `pubObjectType`/`pubObjectId` when
versioning); any failure → `manager.dois.update.partialFailure` warning
and `updateMutableDois()` (the old values); success →
`manager.dois.update.success`. Validation: `lib/pkp/schemas/doi.json`
(`doi` `regex:/^\d+(.\d+)+\//`: its dot is unescaped, so any one
character stands for it, and nothing after the "/" is asked for),
`Repository::validate()`
(`isDuplicate()` across all contexts →
`doi.editor.doiSuffixCustomIdentifierNotUnique`; characters outside
`[-._;()/A-Za-z0-9]` → `doi.editor.doiSuffixInvalidCharacters`); no check
against the context's `doiPrefix`. Made DOIs (`mintAndStoreDoi()`) skip
`validate()`. Live-probed 2026-09-26 (Rule 9), all three apps: a typed
DOI carried by another journal's work, or by another work of the same
journal, is refused; two published works of one context both carry the
same made DOI under a pattern of fixed text.
Live-probed 2026-12-30 on this version: holds (v6).

<a id="fn-q9"></a>
**q9** — Live-probed 2026-09-26 (Fields, a DOI box; Rule 18; A3, A7),
all three apps, the journal twice: "abc" and "10/x…" refused ("This is
not formatted correctly." in the answer), "10.1234/a b" and "…<x>"
refused ("The DOI contains invalid characters."), another journal's DOI
and another work's DOI of the same journal refused ("The given DOI
suffix is already in use for another published item. Please enter a
unique DOI suffix for each item."); the screen showed only "Some DOI(s)
could not be updated" and the old value, on the page and after a reload.
"10.1234/…abc" and "10.9999/…abc" accepted with "DOI(s) successfully
updated" top right. Emptying the box removed the DOI, the badge reading
"Needs DOI" (an unpublished work's staying "Unpublished"). One
"Save" with one box refused and one accepted showed both notices. A box
typed in and not saved stayed in editing across a tab switch (journal)
and a collapse of the row, and the old value was back after leaving the
page, with no question asked. Live-probed again 2026-12-04 (Fields, a
DOI box; Rules 9, 18; A7), all three apps on `main`, the journal four
runs and the press and the server two, on a work with no DOI: before
"Edit" the box was grey and read-only, and typing changed nothing.
"abc" and "10/x" refused ("This is not formatted correctly." in the
answer); `…a&b`, `…a<x"q'`, `…a b` and `…é` refused ("The DOI contains
invalid characters."), the screen showing only "Some DOI(s) could not be
updated" and the box empty again; `10.99999/…ok-._;()/1`,
`10-99999/…dash`, `10a99999/…letter` and `10.{digits}/` with nothing
after the "/" stored with "DOI(s) successfully updated", each read back
after a reload. The value just stored, typed into another work's box,
refused as already in use.
"Edit" › "Save" with no change on a work whose made DOIs hold refused
characters sent nothing and left them as they were.
Live-probed 2026-12-30 on this version: holds (v6).

<a id="fn-q10"></a>
**q10** — Live-probed 2026-09-26 (Rule 3; A1), all three apps, twice:
with no prefix, a changed field and "Save" answered "A DOI
prefix is required" under the box; unticking "DOIs" and "Save" then
answered "Saved", and on ticking the box again the changed field
("Never", on one context) showed after a reload; ticking "DOIs" and
"Save" was refused again; unticking the box with the message shown
cleared it at once.
Live-probed 2026-12-30 on this version: holds (v1).

<a id="fn-q11"></a>
**q11** — Live-probed 2026-09-26 (Rule 4), all three apps: galleys
(journal, server) or "Files" (press) unticked and saved: the item's
second row leaves the page, and the reader page keeps the work's DOI;
"Mark DOIs Registered" marked the work's row "Registered"; the kind
ticked again: its row returns with its old DOI, "Unregistered".
Live-probed 2026-12-30 on this version: holds (v1).

<a id="fn-h"></a>
**h** — Moments: `lib/pkp/classes/observers/listeners/AssignDOIs.php`
(`DecisionAdded`, `copyEditCreationTime` and a new stage of Copyediting
or Production → `Repo::submission()->createDois()`, the current
publication), `VersionDois.php` (`PublicationPublished`, DOIs on and not
`neverCreationTime` → `Repo::publication()->createDois()`), OPS
`classes/observers/listeners/AssignDOIsOnSubmission.php`
(`SubmissionSubmitted`, `copyEditCreationTime`). Nothing listens to a new
version, a decline or a reverted decline, and no controller that adds a
galley, a format, a file, a chapter or an issue makes a DOI.
`createDois()` (each app's `classes/publication/Repository.php`): each
enabled kind with an empty `doiId`; exceptions collected, never shown by
the listeners. Minting: `lib/pkp/classes/doi/Repository.php`
`mintAndStoreDoi()` (no prefix → `DoiException` "missingPrefix"),
`generateDefaultSuffix()` → `DoiGenerator::encodeSuffix()` (Crockford
base32 of a random number, lower case, plus a two-digit ISO 7064
checksum, left-padded with "0" to eight characters); app `mint*Doi()`:
`default` → that suffix, otherwise `generateSuffixPattern()`
(`customPattern` → `PubIdPlugin::generateCustomPattern()`; `customId`
("None") → the empty string, so the stored DOI is "{prefix}/").
Issue-pattern check `PubIdPlugin::suffixHasIssuePattern()` (`%v`, `%i`,
`%Y`) → `DoiException::PUBLICATION_MISSING_ISSUE` /
`REPRESENTATION_MISSING_ISSUE`. Live-probed 2026-09-26 (Rules 5, 6a;
Settings bullets 3–5), all three apps: every "Default" suffix seen
(fifteen, e.g. `1v7kz926`, `m2g80720`, `texzf150`) was eight lower-case
letters and digits ending in two digits, one per item; a kind left
unticked got nothing at publish; without a prefix an Accept or a publish
made nothing ("Needs DOI"); a DOI typed before the publish survived it.
Live-probed 2026-12-30 on this version: holds (v8).

<a id="fn-q12"></a>
**q12** — Live-probed 2026-09-26 (Rule 5), all three apps. "Upon
reaching the copyediting stage": the Accept gave the article and its
galley their DOIs (journal), the monograph, its publication format and
the format's file theirs (press); a work whose DOI was cleared at
Copyediting got a new one at "Send To Production"; a preprint and its
galley got theirs at the Author's final "Submit". A work sent on before
its galley existed got the galley's DOI at publication. "Upon
publication": after the Accept the work read "Needs DOI", and the
publish (a preprint's "Post") gave the work and its galleys, formats and
files their DOIs; on a journal an article scheduled into a future issue
("This will be published when Vol. 2 No. 1 (2026) is published…") had
its DOI before "Publish Issue", seeded or scheduled on screen. "Never":
the Accept and the publish left "Needs DOI" until "Assign DOIs".
Live-probed 2026-12-30 on this version: holds (v8).

<a id="fn-q13"></a>
**q13** — Live-probed 2026-09-26 (Rule 6b; A2), all three apps: under
"None", "Assign DOIs" on two items gave both "10.1234/", publishing under
"Upon publication" gave "10.1234/", and the reader page shows "DOI:
https://doi.org/10.1234/".
Live-probed 2026-12-30 on this version: holds (v1).

<a id="fn-q14"></a>
**q14** — Live-probed 2026-09-26 (Rule 6c; A9), all three apps: on a
scratch journal with "Journal initials" "JPK" and no abbreviation,
"%j.v%vi%i.%a" on an accepted article with no issue: "Assign DOIs"
showed "DOI Updates Failed" with the issue line; after "Assign To Future
Issue and Schedule Only" › "Vol. 1 No. 2 (2014)", "Assign DOIs" gave
`10.1234/jpk.v1i2.799`. "%j.%p" gave `jpk.12-34` with "Pages" "12-34"
and `10.1234/jpk.%p` without, listed "Unregistered" (two runs). A press's
"%p.%m" gave `jpk.619`, a server's "%j.%a" `jpk.491`. "k2.%x" gave
`10.1234/k2.{Publisher ID}` with a Publisher ID typed on the Metadata page
and `10.1234/k2.%x` without, with "Items successfully assigned new DOIs"
(three apps). The Masthead labels are `manager.setup.contextInitials`:
"Journal initials", "Press Initials", "Server initials".
Live-probed again 2026-12-04 (Rule 6c; A9, A32), all three apps on
`main` (OJS `d030dc544a`, lib/pkp `14be02ceee`), two runs each, prefix
"10.99999": with "J&K q" as the initials, "%j.%a" (a press
"%p.%m") gave `10.99999/jkq.{id}`, with "JPK" `jpk`. Each kind's DOI
came from its own box: OJS article
`10.99999/jpk.v1i1.2025.a176.p%p.x%x<x"q'`, galley
`10.99999/jpk.a176.g93.f%f&g z`, issue (by "Publish Issue" › "OK")
`10.99999/jpk.v1i2.2026.%a&i`; OMP monograph `10.99999/jpk.m21.x%x<x"q'`,
chapter `…jpk.m21.c11&c`, format `…jpk.m21.f37&f`, file
`…jpk.m21.s53.c%c z`; OPS preprint `10.99999/jpk.a25.b30.x%x<x"q'`
(`b30`: the version stored as publication 30), galley
`…jpk.a25.g24.f%f&g z`; each "Unregistered" after "Items successfully
assigned new DOIs". "%v"/"%i"/"%Y" gave `v1i1.2025` and `v1i2.2026`;
"%a" the number the row shows; "%p" `12-34` with "Pages" typed and
`%p` without; "%x" the Publisher ID typed on "Metadata" and `%x`
without. "Assign DOIs" on an article at Copyediting with no issue
under an issue-symbol pattern opened "DOI Updates Failed" with the
issue line, the row staying "Needs DOI"; given Vol. 1 No. 2 on
"Publication Settings" ("Assign To Future Issue and Schedule Only"
saved, not scheduled) it got `…jpk.v1i2.2026.a178.p12-34.xpidr1<x"q'`.
Code: each app's
`PubIdPlugin::generateCustomPattern()` lower-cases the initials and
strips every character outside `[-._;()/A-Za-z0-9]` from them, and only
from them; OJS `Repository::generateSuffixPattern()` passes no
submission file, so "%f" is never filled; OPS fills "%b" with the
publication's ID and, given no file, leaves "%f".
Live-probed 2026-12-30 on this version (`K1/k1.js`, part
`patterns`): holds, but two symbols leave nothing behind: the initials
"ЖПК" ("%j.%a" gave `10.1234/.192`; "%p" on a press the same) and "%v"
in an issue without a volume ("%j.v%vi%i.%a" in "No. 3 (2027)" gave
`10.1234/jpk.vi3.206`).

<a id="fn-q47"></a>
**q47** — The scenario step that names this note is about a review's DOI,
which this version does not have (Rule 7; `DoiSetupSettingsForm.php` and
`ojs/classes/doi/Repository.php` know no such kind).

<a id="fn-i"></a>
**i** — `ojs/classes/controllers/grid/issues/IssueGridHandler.php`
`publishIssue()`: on the confirmed first publish
`Repo::issue()->createDoi()` (enabled `issue` kind and no `doiId`; no
`doiCreationTime` check), then `Repo::doi()->issueUpdated()` (stale) and
each scheduled publication's `publish()`; `unpublishIssue()` →
`issueUpdated()`. `ojs/classes/doi/Repository.php` `mintIssueDoi()`.
Live-probed 2026-09-26 (Rule 8; OJS1), OJS: under "Never" and "Upon
publication", "Publish Issue" › "OK" gave the issue a DOI
(`10.1234/r7wqr642`), "Unregistered"; an issue DOI typed on the "Issues"
tab before the publish was kept; a cleared issue DOI came back through
"Assign DOIs"; under "Never" the article scheduled in the issue stayed
"Needs DOI".
Live-probed 2026-12-30 on this version: holds (v8).

<a id="fn-k"></a>
**k** — `lib/pkp/classes/publication/Repository.php` `version()`: with
`doiVersioning` the new publication's `doiId` is cleared, else copied;
the app `version()` overrides do the same for the galleys (OJS, OPS) and
the formats, files and chapters (OMP). OPS alone can turn the setting on
(note c). Editing: `PKPDoiController::edit()` / `delete()` change the
shared DOI record, or with versioning, by `pubObjectType` and
`pubObjectId`, a record of that version's own. Live-probed 2026-09-26
(Rules 11, 13), all three apps: under "No", a new version started with
its source's DOI, its galleys, formats and files with theirs, and a
change on the DOIs page changed both versions; "No" → "Yes" kept the
earlier versions' shared DOI and the next version of its own started
without; "Yes" → "No" gave the next version its source's DOI. A preprint
server arrives on "Yes".
Live-probed 2026-12-30 on this version: holds (v9).

<a id="fn-l"></a>
**l** — The list request: `DoiListPanel` with `stageIds` Copyediting and
Production on OJS and OMP, Production on OPS, where every preprint stands,
drafts included (`DoisHandler`), and no status: a declined preprint
stays, and a work at Submission or Review, where the other apps offer the
decline, does not show whatever DOI it carries. The kinds decide only whether a tab shows, not
the query. Order: `Collector::$orderBy` default date submitted,
descending. The issue list reads `api/v1/issues` with no filter.
Live-probed 2026-12-30 on this version: holds (v4).

<a id="fn-q18"></a>
**q18** — `Doi::beginsWithDoiPrefixPattern()` and each app's
`Collector::addFilterByAssociatedDoiIdsToQuery()` as fixed by
pkp/ojs#6049, pkp/omp#2565 and pkp/ops#1496 (the retired A11): the search
unions the enabled kinds' branches, over every version of a work. Before
the fix, driven 2026-09-26 on all three apps, the first enabled kind's
branch never matched (a journal's own article DOI, a press's monograph
DOI, every DOI on a preprint server). A suffix without its prefix found
nothing.
Live-probed 2026-12-30 on this version: holds (v7).

<a id="fn-q20"></a>
**q20** — Live-probed 2026-09-26 (Rule 30; A4, A16), OJS Crossref and
DataCite, OPS Crossref; the press and a context without an agency show
no panel: the box is headed "Crossref" / "DataCite"; an unpublished work
reads "This item cannot be deposited until it has been published." with
no button; a published "Unregistered" work "The metadata for this item
has not been submitted to Crossref." ("…DataCite.") with "Deposit
DOI(s)", which opens "Deposit DOIs" for that item alone; after "Mark
DOIs Registered", "This item has been manually registered with a
registration agency." with no button; a "Needs Sync" work (marked
"Registered", then "Needs Sync") "…has not been submitted…" with
"Deposit DOI(s)". After "Deposit DOI(s)" or "Deposit DOIs" the panel read
"manually registered" at once, after a reload and after the background
jobs had run and failed. "Deposit DOI(s)" is greyed while the row is
being edited. The "Registered through the agency" row and "View Record"
were first reached on this version, with a stand-in for the agency (v14).
Live-probed 2026-12-30 on this version: holds (v14).

<a id="fn-r"></a>
**r** — Statuses: `lib/pkp/classes/doi/Doi.php` (1 unregistered, 2
submitted, 3 registered, 4 error, 5 stale; `getResolvingUrl()`
`https://doi.org/` + the DOI); `DAO::markStale()` (only from submitted or
registered), `markSubmitted()` (status only; `registrationAgency` left
as it was); `Repository::markRegistered()` (`registrationAgency` null),
`markUnregistered()`. Automatic "Needs Sync":
`lib/pkp/classes/publication/Repository.php` `publish()` (the new
publication's status published → every DOI of `getDoisForSubmission()`,
the note p walk) and `unpublish()` (only when the submission is no longer
published); OJS `Repository::issueUpdated()`. Deposit jobs:
`lib/pkp/jobs/doi/DepositSubmission.php`, `DepositContext.php`, OJS
`jobs/doi/DepositIssue.php`; the agencies'
`updateDepositStatus()` set registered or error with the stored message
(`CrossrefExportPlugin`, `DataciteExportPlugin::depositXML()`). No mail
or notification in `lib/pkp/classes/doi`, `api/v1/dois`, `api/v1/_dois`,
`jobs/doi` or the agency plugins. The test installs' proxy is a
dead port (seed facts), so every deposit request fails at connection.
Live-probed 2026-09-26 (Rule 31; Side effects), all three apps: the
"DOI Statuses" window's six status lines match the table verbatim, plus
"DOI Assigned"; badges seen "Needs DOI", "Unregistered", "Submitted",
"Registered", "Needs Sync", "Unpublished"; on one DataCite work whose
"Article" DOI was emptied while its galley's was "Submitted", the badge
read "Unregistered" and "Deposit All" skipped it. No email reached the
context's users (the mail catcher held none for the manager, the editor
or the authors) and no notification was created. The work's Activity
Log gained "Submission metadata updated" under the manager for "Assign
DOIs" and a DOI typed on a work without one (a press's file: "The
metadata for file "article.pdf" was edited by {username}."); on a
preprint server under "Yes" every saved change or clearing of the
preprint's own DOI logged it; on a journal
and a press changing or clearing a DOI and the Mark actions logged
nothing. "Deposit DOIs" and "Deposit All" queued a job per work (and per
issue) whose attempts went to `https://api.crossref.org/v2/deposits`
and `https://mds.datacite.org/metadata`.
Live-probed 2026-09-29 (Side effects, "Activity Log, no mail"), two runs,
the Journal Manager "Mia Manager" on scratch contexts with the prefix
"10.1234", an item in Production (a preprint submitted) published from
its workflow, History read right after and after a fresh load. "Upon
publication", no DOI yet, all three apps: the publish made the DOI
(`10.1234/…` in `dois` after, none before) and History gained "The
submission was published." ("The submission was posted.") and one
"Submission metadata updated" under "Mia Manager"; on a press the same publish made the
book's, one chapter's ("Chapter Page" ticked; the unticked chapter got
none) and the format's DOI with that single line and no file or format
line. The History grid lists same-day rows in no fixed order. A DOI already made
under "Upon reaching the copyediting stage" ("…production stage"),
"Never", and "DOIs" unticked: no DOI line at publish, all three apps.
OJS and OMP, "Upon reaching the copyediting stage": the
manager recorded "Accept and Skip Review" (Notify Authors, Select Files,
"Record Decision"); the DOI was made and History gained "Mia Manager
skipped the review stage and sent this submission to the copyediting
stage.", the decision email and one "Submission metadata updated" under
"Mia Manager".
Live-probed 2026-10-05 (Rule 31), OJS with DataCite and "Article
galleys" ticked, three runs: a published article whose "Article" DOI
was emptied on screen while its galley kept a DOI read "Unregistered" in
the list, and still did once "Deposit All" had turned the galley's DOI
"Submitted" (at once, after a reload, after the queue ran). On OJS and OPS without a galley kind
the same emptied work read "Needs DOI".
Live-probed 2026-12-30 on this version: holds (v20).

<a id="fn-q21"></a>
**q21** — Live-probed 2026-09-26 (Rule 32), all three apps: a
"Registered" work unpublished (a preprint "Unpost") carries "Needs Sync"
(the badge "Unpublished") and keeps it when published again; a
"Registered" work under "No" read "Registered" after "Create New
Version" and "Needs Sync" once the new version was published; a
"Submitted" work unpublished reads "Needs Sync"; an "Unregistered" work
stays "Unregistered" through both. OJS issue: "Registered", "Unpublish
Issue" ("Are you sure you want to unpublish this published issue?") →
"Needs Sync", published again → "Needs Sync"; the untouched issue stayed
"Unregistered".
Live-probed 2026-12-30 on this version: holds (v15).

<a id="fn-q22"></a>
**q22** — Live-probed 2026-09-26 (Rule 33; the retired A18), OJS Crossref
and DataCite, both with and without "Testing", OPS Crossref, deposits
from "Deposit DOI(s)", "Deposit DOIs" and "Deposit All": every job failed
at connection ("cURL error 7: Failed to connect to …"). Since the fix of
pkp/pkp-lib#13591 (on this version pkp/crossref-ojs#118,
pkp/crossref-ops#75 and pkp/ojs#5978) such a deposit reads "Error" and
the window shows (note q53).
Live-probed 2026-12-30 on this version: holds (v14).

<a id="fn-q53"></a>
**q53** — `CrossrefExportPlugin::depositXML()` and
`DataciteExportPlugin::depositXML()` catch the `TransferException` and
call `updateDepositStatus()` with error, the message in
`crossrefplugin_failedMsg` / `dataciteplugin_failedMsg`; since
pkp/crossref-ojs#124, pkp/crossref-ops#81 and pkp/ojs#6106
(pkp/pkp-lib#13860, the retired A31) the message is kept in a run by the
job tool too. An answer with `failure_count` above 0 sets error with no
message. Walked 2026-11-05 and 2026-11-20 on `main`
(`checks/issues/deposit-unreachable-agency-stays-submitted/walk.js`),
Crossref on OJS and OPS, DataCite on OJS, `[proxy]` at a dead port, and
Crossref behind a proxy whose name does not resolve: "Deposit DOIs"
answered "Items successfully submitted for deposit", the badge read
"Error" once the job had run, the panel "The metadata for this item has
not been submitted to Crossref." ("… to DataCite.") with "Deposit DOI(s)"
and "View Error"; the window held "cURL error 7: Failed to connect to
api.crossref.org port 443 …" (DataCite: `mds.datacite.org`; the
unresolved proxy: "cURL error 5"); "Has Error" listed the item, no failed
job was recorded, and the untouched item stayed "Unregistered". The
window's sentence on this version is `manager.dois.registration.viewError`'s
preamble, "The following error was returned by {agency} and contains
details about the cause of the error:" (v14). The dataset fleets
run `[queues] job_runner = On`, so a deposit runs on the reload; the test
installs run `job_runner = Off`, so there it runs only when the queue is
run by hand (the suites' `runJobs()`).
Live-probed 2026-12-30 on this version: holds (v14).

<a id="fn-s"></a>
**s** — `isPluginConfigured()`: OJS `CrossrefPlugin` (the schema's
required props, `doiPrefix`, `publisherInstitution` and `onlineIssn` or
`printIssn`), OPS `CrossrefPlugin` (required props, prefix, `publication`
enabled), `DatacitePlugin` (required props, then the prefix or, in test
mode, `testDOIPrefix`). `PKPDoisHandler::_getRegistrationAgencyInfo()`
passes `isConfigured` to the list, which gates export, deposit, "Deposit
All" and the panel (`isRegistrationPluginConfigured`). Live-probed
2026-09-26 (Rule 36; Settings bullet 13), OJS and OPS, the press as
control: Crossref on a journal offered nothing without publisher and
ISSN, with the publisher only, or with "Online ISSN" only, and
everything with the publisher and either ISSN; nothing while the
depositor fields were unsaved. Crossref on a preprint server: nothing
before the save, everything after; unticking "Preprints" there removed
the side menu's "DOIs" and the page answered "You cannot call this
operation without DOIs enabled.". DataCite: everything once it was chosen and saved on a
journal with a prefix (without one, nothing: v2), and with "Testing" and
a "Test DOI Prefix".
Live-probed 2026-12-30 on this version: holds (v16).

<a id="fn-v"></a>
**v** — `lib/pkp/classes/task/DepositDois.php` (dispatches
`DepositContext` per enabled context; `DepositContext` returns unless
`automaticDoiDeposit`, then `Repo::doi()->depositAll()`, the items
"Deposit All" sends); registered daily only in
`ojs/classes/scheduler/Scheduler.php`; `omp` and `ops`
`classes/scheduler/Scheduler.php` do not register it. Read 2026-09-26
(Rule 41; OPS2) from each install's own task list
(`lib/pkp/tools/scheduler.php list`, read only): the journal install
lists `PKP\task\DepositDois` daily (`0 0 * * *`), the press and
preprint-server installs none. The box saved ticked and read back after
a reload (OJS, OPS). The test installs run no scheduled task
(`task_runner = Off`), so what the task deposits was not seen.
Live-probed 2026-09-26 (Rule 41): "Enable automatic depositing" with its
help, saved ticked and read back after a reload on OJS and OPS.
Live-probed 2026-12-30 on this version: holds (v16).

<a id="fn-w"></a>
**w** — `ojs/templates/frontend/objects/article_details.tpl` and
`omp/templates/frontend/objects/monograph_full.tpl` read the `doiObject`
of `getCurrentPublication()`; `ops/…/preprint_details.tpl` that of the
version shown. `{if $doiObject}` → `doi.readerDisplayName` "DOI" + ":",
the `resolvingUrl` as text and link; no check of `enableDois` or the kind.
The OAI records test `enableDois`. The issue page: `issue_toc.tpl` (the
issues spec). Live-probed 2026-09-26 (Actors row 4; Rule 10), all three
apps: signed out and signed in, the page shows "DOI:
https://doi.org/{DOI}" as a link; making, changing, clearing and
retyping the work's DOI on the DOIs page changed, at the next read, the
page's line, the head tags and the OAI records (the line and tags gone
while empty). Live-probed 2026-12-04 (Rule 43a), all three apps on
`main`, two runs, signed out: the work's page read "DOI:
https://doi.org/10.99999/jpk.v1i1.2025.a176.p%25p.x%25x%3cx%22q'"
(OJS), "…jpk.m21.x%25x%3cx%22q'" (OMP), "…jpk.a25.b30.x%25x%3cx%22q'"
(OPS), the link the same address with the "'" escaped once in the
markup; a press's chapter and format lines read "…jpk.m21.c11&c" and
"…jpk.m21.f37&f", the "&" escaped once, so the link opens the DOI as
made; the head tags (`citation_doi`, and `DC.Identifier.DOI` on OJS and
OMP) carried the DOI as stored, escaped once; no page printed `<`, `"`
or `'` unescaped. `PKP\doi\Doi::_doiURLEncode()` also writes ">", "#",
"{" and a space as percent codes (code, not driven). A chapter's page
carried the chapter's DOI as `DC.Identifier.DOI` and the book's as
`citation_doi` (the search-engine metadata spec's Rule 16).
Live-probed 2026-12-30 on this version: holds (v17).

<a id="fn-q25"></a>
**q25** — Live-probed 2026-09-26 (Rule 43), all three apps: under "No"
an older version's page shows the DOI the versions share, and before any
DOI no line shows anywhere. With
"DOIs" unticked the page and its head tags keep the DOI while the OAI
ListRecords carry none; with only the work's kind unticked the OAI
records carry it again. A book's page also shows each format's DOI in
that format's details ("DOI:", then the link). The issue page shows
"DOI: https://doi.org/{issue DOI}" (OJS).
Live-probed 2026-12-30 on this version: holds (v17).

<a id="fn-x"></a>
**x** — `ojs/classes/plugins/DOIPubIdExportPlugin.php` `display()` for
the index renders the plugin's `templates/index.tpl`:
`manager.dois.settings.relocated` with `url page="dois"` and
`management/settings/distribution#dois`; the same template in
`ops/plugins/generic/crossref/templates/index.tpl` and
`ojs/plugins/generic/datacite/templates/index.tpl`.
`ImportExportPlugin::getActions()` gives the Plugins row a link to
`management/importexport/plugin/{name}`. The export plugins'
`getSettingsFormClassName()` throw ("DOI settings no longer managed via
plugin settings form."), which no link on the Plugins list opens.
Live-probed 2026-09-26 (Rule 44): see q26. Checked 2026-11-23 on
`main`, both apps (Rule 44, "where DOIs are exported"):
`php tools/importExport.php list` names no Crossref plugin (a
journal: DOAJ, Native, Users, PubMed; a preprint server: Native), and
`tools/importExport.php CrossrefExportPlugin export <file> <context> articles <id>`
prints the tool's usage and writes nothing. Corrected 2026-12-14: the
cause is not the context. `DOIPubIdExportPlugin::supportsCLI()`, which
the Crossref and DataCite export plugins inherit, returns `false` in
both apps (pkp/pkp-lib#8962, ojs `2de6418b5a`, 2023-05-04), and the
tool lists only plugins that support it and prints the usage for one
that does not. Seen 2026-12-14 on `main` (`PKP_CONFIG_FILE=config.test.ds1.inc.php php tools/importExport.php list`):
the same lists.
Live-probed 2026-12-30 on this version: holds (v16).

<a id="fn-q26"></a>
**q26** — Live-probed 2026-09-26 (Rule 44; A20), all three apps: Tools ›
"Import/Export" lists "Crossref XML Export Plugin" (journal, preprint
server) and "DataCite Export/Registration Plugin" (journal) on
`publicknowledge`, on a context without an agency, and with DataCite's
manager plugin off; a press lists neither. Each page
(`management/importexport/plugin/CrossrefExportPlugin`,
`…/DataciteExportPlugin`) holds only the notice; "DOI management" opens
the DOIs page, "DOI settings" Settings › Distribution › "DOIs" ›
"Setup"; the page's level-one heading is empty and the browser title is
the journal's name. The Plugins list has "Crossref XML Export Plugin"
and "DataCite Export/Registration Plugin" rows of their own, each with
"Import/Export Data" to the same page. The Editor reaches the page; the
Section Editor and the Author get "The current role does not have access
to this operation.".
Live-probed 2026-12-30 on this version: holds (v16).

<a id="fn-z1"></a>
**z1** — Rows: `components/ListPanel/doi/DoiListPanelOMP.vue` walks
each publication of the book and pushes, each under its
`enabledDoiTypes` guard, the `publication` row
(`submission.monograph` "Monograph"), one `chapter` row per
`publication.chapters` (label the chapter's localized title, `disabled`
while `!chapter.isPageEnabled && !doiObject`), one `representation` row
per `publication.publicationFormats`
(`manager.dois.formatIdentifier.file` "Format / {$format}", OMP
`locale/en/manager.po`) and the `file` rows. The data:
`omp/classes/publication/maps/Schema.php` (each chapter's `_data` with
its `doiObject`; each format's with its `doiObject` and its files);
chapters from `ChapterDAO::getByPublicationId()` (`ORDER BY spc.seq`),
formats from the publication's `publicationFormats`.
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-z2"></a>
**z2** — `DoiListItem.saveDois()`: a box on a row without a DOI sends
`POST api/v1/dois`, then the row's `updateWithNewDoiEndpoint`,
`PUT api/v1/_dois/chapters/{chapterId}` or
`PUT api/v1/_dois/publicationFormats/{publicationFormatId}` with the new
`doiId`; a change or an emptied box goes to `PUT` /
`DELETE api/v1/dois/{id}` as for any row (note n). OMP
`api/v1/_dois/BackendDoiController`: `editChapter()` answers 404
(`api.404.resourceNotFound`) for an unknown chapter, 403
`api.dois.403.editItemDoiCantBeAssigned` ("A DOI cannot be assigned to
this item.") for a chapter with neither its page nor a DOI, 403
`api.dois.403.editItemOutOfContext` for another press's chapter, 404
`api.dois.404.doiNotFound` for an unknown DOI record; then stores the
`doiId` through `ChapterDAO::updateObject()`. `editPublicationFormat()`
does the same for a format, without the not-found check for the format
and without a page condition; it answers an empty 200. Both sit behind
`PKPBackendDoiController`'s roles (manager, Site Administrator) and
`DoisEnabledPolicy` (note b). OMP `api/v1/dois/DoiController`
`getPubObjectHandler()` maps `chapter` to `ChapterDAO` and
`representation` to `PublicationFormatDAO` for the versioned edit and
delete.
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-q27"></a>
**q27** — Live-probed 2026-09-29 (Rules 17, 45), OMP, two runs, the
Press Manager on scratch presses with the four kinds ticked, a
published book with "Tides" ("Chapter Page" ticked), "Harbours"
(unticked), "PDF" (with a file) and "EPUB" (no file): the rows read
"Monograph", "Tides", "Harbours", "Format / PDF", "Format / EPUB",
"PDF / article.pdf", each with its DOI ("Harbours" empty). "Format /
PDF" emptied and saved: "DOI(s) successfully updated", the box empty at
once and after a reload (`DELETE api/v1/dois/{id}`);
"10.1234/fmt-pdf-…" typed and saved: the same notice, the DOI in the box
(`POST api/v1/dois`, then `PUT api/v1/_dois/publicationFormats/{id}`);
the same on "Tides" (`PUT …/_dois/chapters/{id}`); the book's badge
stayed "Unregistered". At every read the format rows stood in the
order the "Publication Formats" page showed at that moment, also after
a change had moved a format there. Chapters reordered on the "Chapters"
page ("Order", a drag, "Done"): "Shoals", dragged first, stood first on
both pages (v18). Control, OJS and OPS: the view holds "Article" or "Preprint"
and "PDF" only.
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-z3"></a>
**z3** — OMP `pages/dois/DoisHandler.php` asks for the books at Copyediting
and Production whatever kinds are ticked (note l), so any kind alone lists
them; the badge is the first row's of the current version (note m).
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-q28"></a>
**q28** — Live-probed 2026-09-29 (Rules 4, 46; Settings bullet 2), OMP,
two runs, OJS and OPS as controls. Setup kinds: OMP "Monographs",
"Chapters", "Publication Formats", "Files"; OJS "Articles", "Issues",
"Article galleys, such as a published PDF"; OPS "Preprints", "Preprint
galleys, such as a published PDF"; neither OJS nor OPS offers a chapter
or format box, OMP no "Issues". On OJS "Issues" ticked adds the "Issues"
tab; unticked, it goes. A press with a published book ("Tides"
with its page, "PDF"), a book at Copyediting and one at Submission, the
published book's own DOI marked "Registered": "Chapters" alone lists
the published and the Copyediting book, not the Submission one, each
view holding only "Tides"; the published book's badge reads
"Unregistered" (its "Tides" row; "Registered" with "Monographs" alone),
the Copyediting book's "Unpublished". "Publication Formats" alone: the
same books with only "Format / PDF". "Files" alone, walked on
`stable-3_5_0` in 2026-10 for the issue report of OMP1: the same books,
each with its file rows.
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-z4"></a>
**z4** — OMP `classes/monograph/Chapter.php` `isPageEnabled()` (the
stored box, or a DOI); `createDois()` (OMP
`classes/submission/Repository.php` and `classes/publication/Repository.php`)
mints a chapter's DOI only when `isPageEnabled()` and skips the others
without an exception, so "Assign DOIs" reports success
(`manager.dois.notification.assignDoisSuccess`). The list:
`DoiListItem.vue` and `DoiItemVersionModal.vue` give a `disabled` row
the label class `labelDisabled` and disable its input while editing;
`DoiListPanelOMP.containsDisabled()` sets `hasDisabled` with
`manager.dois.disabledChaptersDescription` ("Chapters without a landing
page cannot have a DOI.", OMP `locale/en/manager.po`), shown under the
table while any chapter row of any version of the book is disabled.
The box: `publication.chapter.landingPage` "Chapter Page" (OMP
`locale/en/submission.po`); its behavior once a DOI exists is the
chapters spec's.
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-q29"></a>
**q29** — Live-probed 2026-09-29 (Rule 47; Fields, an item's expanded
view; Settings bullet 14), OMP, two runs in each of two checks.
"Harbours" (page unticked, no DOI): its label greyed (class
`labelDisabled`), its box disabled after "Edit", and "Chapters without a landing page cannot have a DOI." after
the table, before "Edit". Its "Chapter Page" ticked in "Edit Chapter"
and saved: on the reloaded DOIs page the label plain, the note gone,
the box editable. Unticked again, then "Assign DOIs" for the book, every
other row filled: "Items successfully assigned new DOIs", "Harbours"
still without a DOI and greyed, the note back. A DOI typed into
"Harbours" while its page was ticked, then the box unticked and saved
in "Edit Chapter": the window reopens ticked with "(This chapter will
always be shown on its own page because it has a DOI.)" and the row
stays plain with its DOI. "Add Chapter" and "Edit Chapter" ("Edit
Metadata") both carry "Chapter Page", unticked in "Add Chapter".
Control, OJS and OPS: no greyed row and no such note.
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-z5"></a>
**z5** — The moments (note h): `AssignDOIs` (a decision into
Copyediting or Production) → OMP `submission\Repository::createDois()`
on the current publication; `VersionDois` (a publish) → OMP
`publication\Repository::createDois()`; "Assign DOIs" →
`PKPDoiController::assignSubmissionDois()` →
`submission\Repository::createDois()`. Each mints a DOI for every format
of the version without one (no approval or availability check) and for
every chapter with `isPageEnabled()` and none. Live-probed 2026-09-26
(q12): the Accept gave the press's publication format its DOI.
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-q30"></a>
**q30** — Live-probed 2026-09-29 (Rules 5, 48), OMP, two runs.
"Upon reaching the copyediting stage": "Accept and Skip Review",
recorded by the Press Manager and by a Series Editor, gave "Monograph",
"Tides" (page ticked) and every format, "Proof" (neither approved nor
available) included, their DOIs, and "Harbours" (no page) none. With
only "Monographs" and "Files" ticked the Accept gave the monograph and
"PDF / article.pdf" theirs; "Chapters" and "Publication Formats" ticked
afterwards showed the rows of "Tides" and "Format / PDF" empty. A format
"Print" added in Copyediting got its DOI from "Send To Production".
"Harbours"' page ticked and a format "EPUB" added after that decision:
both rows empty until the publish gave them theirs. "Assign DOIs": a
chapter "Coda" added to a published book with its page got its DOI only
from it; under "Never", on an unpublished book, it gave "Monograph",
"Tides", "Format / PDF" and "Format / Proof" theirs and "Harbours" none;
on the book whose kinds were ticked late it filled "Tides" and "Format /
PDF".
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-z12"></a>
**z12** — Live-probed 2026-09-28 (U72 claim check, its note td14), on
two presses and a seeded publish: with "Chapters" ticked and "Upon
publication", publishing gave a DOI only to "Tides", whose "Chapter
Page" was ticked; "Harbours", unticked, got none, and ticking its box
after the publish gave it none. Live-probed again 2026-09-29 (Rule 48),
OMP, two runs: publishing gave "Monograph", "Tides" and "Format / PDF"
their DOIs and "Harbours" none; "Harbours"' page ticked after the
publish: still none after a reload, until "Assign DOIs" gave it one
("Items successfully assigned new DOIs").
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-z6"></a>
**z6** — OMP `classes/doi/Repository.php` `mintChapterDoi()`,
`mintPublicationFormatDoi()`: `default` → the eight-character suffix;
otherwise `generateSuffixPattern()` → `getPubIdSuffixPattern()`
(`doiChapterSuffixPattern` for a `Chapter`,
`doiRepresentationSuffixPattern` for a `Representation`) → OMP
`classes/plugins/PubIdPlugin::generateCustomPattern()`: `%p` the press
acronym lower-cased, `%x` the object's stored `publisher-id` (left as
typed when it has none), `%m` the submission ID, `%c` only with a
chapter, `%f` only with a representation, `%s` only with a file; `none`
→ the empty suffix. An empty "Chapters" box with "Chapters" ticked is
refused by OMP `ContextService::validateContext()`, an empty
"Publication Formats" box with that kind ticked by
`PKPContextService::validate()` ("A DOI suffix pattern is required.",
Fields).
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-q31"></a>
**q31** — Live-probed 2026-09-29 (Rule 49), OMP, two runs, press
acronym "JPK". "Submissions" "%p.%m", "Chapters" "%p.%m.c%c",
"Publication Formats" "%p.%m.f%f.%c", a book published: "Monograph"
"10.1234/jpk.156", "Tides" "10.1234/jpk.156.c50", "Format / PDF"
"10.1234/jpk.156.f109.%c"; the book page's "Tides" link ends
"/chapter/50" and its PDF link "/catalog/view/156/109/107". "%x":
"Chapters" "%p.c%c.%x", "Publication Formats" "%p.f%f.%x", a Publisher
ID typed on "Tides" (Edit Chapter › "Identifiers"), "Assign DOIs" on an
unpublished book: "Tides" "10.1234/jpk.c51.tpidb", "Shoals" (no
Publisher ID) "10.1234/jpk.c52.%x", the two formats "…f110.%x" and
"…f111.%x", with "Items successfully assigned new DOIs". The "Chapters"
box emptied with the kind ticked: "A DOI suffix pattern is required."
under it and "Please correct one error." in the footer. "None", a book
published: "Monograph", "Tides" and "Format / PDF" all "10.1234/";
control, OJS and OPS under "None": the work and its galley "10.1234/".
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-z7"></a>
**z7** — OMP `classes/publication/Repository.php` `version()` clones
each format, its files and each chapter onto the new version with their
`doiId`; the branch that clears it needs `doiVersioning`, which a press's
settings do not offer (note c). Live-probed 2026-09-26 (note k): a new
version's formats and files started with their source's DOIs; no chapter
was in that probe.
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-z8"></a>
**z8** — OMP `classes/submission/Collector.php`:
`addHasDoisFilterToQuery()` (`hasDois` false: the current publication's
DOI missing while `publication` is ticked, or a chapter with the
`isPageEnabled` setting 1 and no DOI while `chapter` is, or a format
with no DOI while `representation` is; true: any of those set for its
ticked kind); `addDoiStatusFilterToQuery()` joins the current
publication's, its chapters' and its formats' DOIs with no check of the
ticked kinds, and no file DOIs; `addFilterByAssociatedDoiIdsToQuery()`
unions the book's, chapter, format and file DOIs (note q18).
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-q33"></a>
**q33** — Live-probed 2026-09-29 (Rules 21, 22, 51), OMP, two
runs, OJS and OPS as controls. Six published books, each with "Tides"
(page), "Harbours" (no page) and "PDF" with a file: A every DOI; B its
own and "PDF"'s; C its own and "Tides"'; D its own, "Tides"' and
"PDF"'s, no file DOI; E "Tides"' only; F its file's only. The four
kinds ticked: "Needs DOI" B, C, E, F (not A, missing only "Harbours",
nor D, missing only its file DOI); "DOI Assigned" A–E. "Chapters"
unticked: "Needs DOI" C, E, F; "DOI Assigned" A–D. "Publication
Formats" unticked: "Needs DOI" B, E, F; "DOI Assigned" A–E.
"Registration": A's "Tides" alone marked "Registered" while "Chapters"
was the only kind ticked; with the four kinds, A's own DOI
"Unregistered", "Registered" lists A, still A only with "Chapters" or
"Publication Formats" unticked; F, whose only DOI (its file's) was
marked "Registered", is never listed; "Unregistered" lists A–E.
Search, the four kinds ticked: the start of A's "Tides", "Format / PDF"
or file DOI finds A only; "Chapters" unticked: the start of A's "Tides"
DOI finds "No items found.". A book's own DOI is found since the fix of
note q18.
Control for Rule 22: on OJS and
OPS a work with its own DOI and its galley DOI cleared is under "Needs
DOI".
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-z9"></a>
**z9** — OMP `doi\Repository::getDoisForSubmission()` reads the current
publication's own, chapter and format DOIs for the ticked kinds and,
while "Files" is ticked, the DOIs of every proof file of the submission,
whichever version's format it hangs on (OMP5). The Mark actions, a
publish and an unpublish all use it (notes p and r). `createDois()` in
OMP's `publication` and `submission` repositories likewise gives file
DOIs to every proof file of the submission.
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-q34"></a>
**q34** — Live-probed 2026-09-29 (Rules 32, 52), OMP, two runs, the four
kinds ticked; a kind's status was read as the book's badge with that kind
ticked alone, since no row shows one: "Mark DOIs Registered", "Mark DOIs
Needs Sync" and "Mark DOIs Unregistered" each set the book's own, "Tides", "Format / PDF" and
file rows together ("Items successfully marked registered", "…needs
sync", "…unregistered"). A second book with "Chapters" unticked, "Mark
DOIs Registered", "Chapters" ticked again: its own, format and file rows
"Registered", "Tides" "Unregistered". Marked "Registered", then
"Unpublish": every kind "Needs Sync", the badge "Unpublished";
"Publish" again: every kind still "Needs Sync". A "Registered" book's new
version: every kind still "Registered" while it was unpublished, "Needs
Sync" once it was published. No kind read "Submitted": a press has no agency, and an unpublished book cannot be
marked "Registered" (Rule 26).
Live-probed 2026-12-30 on this version: holds (v18).

<a id="fn-z10"></a>
**z10** — The DOI list and `createDois()` read
`$publication->getData('publicationFormats')`, every format of the
version; OMP `pages/catalog/CatalogBookHandler.php` passes the book page
only the formats with `getIsAvailable()`.
Live-probed 2026-12-30 on this version: holds (v19).

<a id="fn-q35"></a>
**q35** — Live-probed 2026-09-29 (Rules 43, 53, 54), OMP, two runs,
the book pages read signed out. An approved, available format's details
end "DOI: https://doi.org/{DOI}" as a link (headed "Details about this
monograph" while the book has only one available format; a second one,
even unapproved, makes it "Details about the available publication
format: PDF"). "EPUB" made "Not
Available" after the publish ("Format Availability" › "OK"): its row
keeps its DOI; the book's page drops its details and
its download. "PDF"'s approval revoked ("Approved" › "Format Approval"
› "OK") and "EPUB" not available, then published: both got DOIs and
keep their rows; the page shows no format details and no format DOI,
and "PDF", still available, stays a download link. A format neither
approved nor available got its DOI at the Accept and from "Assign
DOIs" (q30).
Live-probed 2026-12-30 on this version: holds (v19).

<a id="fn-z11"></a>
**z11** — A chapter's line and its page read the chapter's own
`doiObject`; nothing looks at another version's. Templates:
`templates/frontend/objects/monograph_full.tpl` (a chapter's `div.doi`,
"DOI" and the resolving link; a format's `sub_item pubid` block, the
"DOI" heading and the link, available formats only),
`templates/frontend/objects/chapter.tpl` (`item doi`); none tests
`enableDois` or the kind.
Live-probed 2026-12-30 on this version: holds (v19).

<a id="fn-q36"></a>
**q36** — Live-probed 2026-09-29 (Rule 54), OMP, two runs, signed out: a
chapter that holds a DOI shows it in the table of contents and on its own
page, an older version's chapter page included; a version's format without
a DOI shows no details and does not borrow another version's. "Chapters"
and "Publication Formats" unticked and saved: every table of contents
line, chapter-page line and format DOI stays. Chapters without a DOI:
v19.
Live-probed 2026-12-30 on this version: holds (v19).

<a id="fn-z13"></a>
**z13** — Live-probed 2026-09-28 (U70 claim check I28, all three apps):
a publish that assigned a DOI (DOIs on, "Upon publication", none yet)
wrote "Submission metadata updated" in the publisher's name, from the
workflow and from a press's "Add Entry" alike (seed-facts). Mechanism:
`lib/pkp/classes/publication/Repository.php` `edit()` logs
`submission.event.general.metadataUpdated` on every edit, and
`createDois()` stores the work's own DOI through it; chapters and
formats are stored through `ChapterDAO::updateObject()` and
`PublicationFormatDAO::updateObject()`, which log nothing, as do the
`_dois` chapter and format ops.
Live-probed 2026-12-30 on this version: holds (v20).

<a id="fn-q37"></a>
**q37** — Live-probed 2026-09-29 (Side effects, "Activity Log, no
mail"), OMP, OJS as control, two runs. "Upon publication", a book
without its DOI: its publish added one "Submission metadata updated"
under the Press Manager, and under the Press Editor for his publish of
a second book; a publish on a book whose DOI came earlier added none.
"Upon reaching the copyediting stage": "Accept and Skip Review" logged
it under whoever recorded it (the Press Manager, a Series Editor), with
"The metadata for file "article.pdf" was edited by {username}." for the
file DOI; the journal's Accept logged it under the manager; a preprint
server offers no such decision ("Upon reaching the production stage",
"Upon publication", "Never"). No new line after "Send To Production"
and a publish that gave chapters and formats their DOIs, "Assign DOIs"
on books whose own DOI was set, "Format / PDF" cleared then typed, or
"Tides" cleared, typed and changed; "Assign DOIs" on a book without its
own DOI logged one line. On a journal a galley's DOI cleared, then
typed, logged nothing.
Live-probed 2026-12-30 on this version: holds (v20).

<a id="fn-sc"></a>
**sc** — Scenario seeding. Scenario 1 reads `publicknowledge` as
installed (DOIs on, the first kind ticked, no prefix, every agency
plugin off: seed-facts), signed in as `manager.maya` (Journal Manager),
`editor.diana` (Editor; OJS and OMP, OPS enrols no editor),
`sectioneditor.ana` (Section Editor, Series Editor, Moderator),
`author.alex` and `reader.rosa` (`docs/process/users.md`; passwords the
username twice); no test changes a setting there. Every other scenario
seeds its own scratch journal, press or preprint server through `POST
scenarios/context` with throwaway `users[]` (password: the username
twice): `manager` as the Journal Manager everywhere, `editor` with
`roles: {editor: {permitSettings: false}}` in scenario 2 (OJS, OMP),
`author` submitters named "Ada Lovelace" and "Mary Anning"
(`givenName`, `familyName`) in scenario 3, an `author` for scenario 4's
draft on OPS and scenario 20's draft, and an `externalReviewer` in
scenarios 17 and 23. The DOI
settings are the context keys of scenarios.md: `doiPrefix: '10.1234'`
everywhere but scenario 2; `doiCreationTime` `publication` (scenarios
3, 5, 18) or `never` (6, 7, 8, 14); "Immediately, when an item is
created" has no key yet (scenarios.md, "Field shapes not built yet"),
so scenarios 20 and 21 choose it on the "Setup" tab before their works
are seeded, and 17 and 18 choose it on screen as one of their steps;
`doiSuffixType: 'none'` (7); `enabledDoiTypes` with `representation`
(5, 12, 20; OJS 7; OPS 11; on OMP also 4, 7, 9, 10, 11), `chapter`
(OMP: 4, 5, 7, 9, 10, 11, 20), `file` (OMP: 4, 11, 20), `peerReview`
(17, 23) or `issue` (18); scenario 16 ticks the galley kind on screen;
`doiVersioning` `false` on OPS in scenario 10 and `true` in 11 and 22;
scenario 22's `context.supportedLocales` and
`context.supportedSubmissionLocales` `['en', 'fr_CA']`;
`context.acronym: 'J&K q'` in scenario 8. Scenarios 11, 15 and 22 put a
journal on "DOI Versioning" "Yes". On an
OJS checkout older than `pkp/ojs#5947` (ojs `2815f33e65`, merged
2026-10-16) that makes every OJS OAI request of the install fail while
it lasts ([OAI-PMH, A22](U19-oai-pmh.md#a22), retired), and most open
pkp/ojs PRs, whose checks run this suite at their own heads, predate
that fix (99 of 100 on 2026-10-19). So the OJS tests of scenarios 11,
15 and 22 run in the `ojs-serial` project, after the parallel suite, and
each sets "No" back on screen before it ends. The agency: `plugins: {crossrefplugin |
dataciteplugin: {enabled: true, settings: {depositorName,
depositorEmail}}}` with `registrationAgency` (scenarios 13, 14, 15,
22, 23), the DataCite plugin enabled alone in scenario 16, none in 12
and 19; `publisherInstitution` and `onlineIssn` in scenarios 12, 13, 22
and 23 (OJS).
Works through `POST scenarios/submission`: `decisions[]` for the
Copyediting, Production and Review stages (scenario 4's "Moss
regrowth" `sendExternalReview` then `accept`, its DOI made by that move;
its "Coral spawning" `initialDecline`), `published: true`, scenario
22's "Tardigrade desiccation" with `title` `Tardigrade <i>desiccation</i>`
and `subtitle` `rocks &amp; sand` (what the "Title" and "Subtitle" boxes
store, note q51), scenario 22's "Rotifer dormancy and revival" with
`title` `Rotifer <em>dormancy</em> and <strong>revival</strong>`,
`subtitle` `<i>a life on hold</i>` and
`abstract` the locale map `{en: …, fr_CA: '<p>&nbsp;</p>'}`, its `en`
the HTML the "Abstract" box stores for the text the scenario names
(note q57): one `<p>` with `<i>`, `<b>`, a `<br>`, then the
superscript, subscript and underline tags, followed by
`<ul><li>drying<ol><li>in hours</li></ol></li><li>rehydration</li></ul><ol><li>first stage</li></ol>`,
each of these paragraphs and list items with plain text at its ends,
then `<p><em>a<strong>b</strong></em><strong>c</strong></p>`, what the
box stored when the walk of note q58
(`checks/sync/pkp-lib-14052/walk.js`) typed "abc" through its
toolbar; that last paragraph and the subtitle, wholly in formatting,
are the guard of the retired A33, read from the file's text as written,
whitespace included; every other
work's `abstract` left to the tooling's default,
`Seeded abstract for {tag}.` stored without tags (scenario 22's one-line
abstract, one `<jats:p>` in the file, note q57),
`galleys[]` "PDF" (`article.pdf`, `preprint.pdf`), OMP's
`publicationFormats[]` "PDF" (with `file` in scenarios 4, 5 and 11)
and in scenario 5 "EPUB" with `file` and `approved: false`, OMP's
`chapters[]` "Tides" with `page: true` (4, 5, 7, 9, 10, 11, 20) and
"Harbours" without (4, 5, 20), `submitted: false` for scenario 4's
draft on OPS and scenario 20's draft in every app, `issue` into
`issues[]` entries (published or not), and in scenarios 17 and 23
`reviewRounds[].reviewers[]` `completed` with the context's
`review.defaultReviewPublicVisibility` (23's works `published: true`
besides, and its context's `review` also with `defaultReviewMode:
'open'` and `competingInterests`, a policy text, so each review is
"Open" and its completed review records "I do not have any competing
interests"). No key writes a declared statement (scenarios.md,
`reviewRounds[]`), so scenario 23's is typed on screen in "Modify
Review", its bold and italic words from the box's toolbar. The scenario tooling refuses `publicationFormats` with
`submitted: false` (400, "The \"Publication Formats\" page is on the
workflow, which a draft does not have"), so scenario 20's draft on a
press has the chapter alone. No key makes a second version or sets a
version's stage, so scenarios 9–11 and 22 press "Create New Version" on
screen, and scenario 21's "Published Manuscript Under Review" is chosen
on screen before the decline: on a journal in the publish panel's
"Publication Stage"; on a press, whose "Publish" window ("Schedule For
Publication") names no stage and reads "The stage version that will be
assigned to the publication is \"Version of Record 1.0\"", in "Create
New Version"'s "Publication Stage" ("Author's Original (AO)",
"Published Manuscript Under Review (PMUR)", "Version of Record (VoR)",
empty as it arrives) with "Major Revision", and that new version is
published (seen 2026-11-12). Scenario 4's "Move to
Review", the declines and "Revert Decline" of scenario 21, and the
publishes, "Mark as Complete" and "Revert Decision" of scenarios 17 and
23 are recorded on screen.
The Activity Log and the mail catcher are read after each action; on a
journal a publish through "Review Publishing Details" › "Confirm" adds
one more "Submission metadata updated" whatever the DOI setting
(seed-facts), so scenario 5 counts the line on a press only. A press's
formats can change order after any save (seed-facts), so the row order
is read in scenario 4 only, before "EPUB" is added. "Harbours"'
"Chapter Page" (scenarios 4, 5) and scenario 4's "EPUB" are set on
screen.
Scenarios 13 and 16 run the site's background jobs once, after their
deposits, with `runJobs()` (`shared/playwright/support/jobs.js`, which
runs `php lib/pkp/tools/jobs.php run` and waits for the queue to empty;
the serial project only), and read "Error" after it (Rule 33, note
q53), each with its message (Rule 33a, note f-a31); every other
deposit in the scenarios is read before any run, "Submitted". Scenario 13's Site Administrator is the installer's
`admin` (`docs/process/users.md`); "Failed Jobs" lists every job of the
fleet, other tests' included. Scenario 13's "Export DOIs" of "Axolotl limb
memory" alone answers 200 (`api/v1/dois/submissions/export`), and the
download's name ends in the scratch journal's ID, not a fixed number
(`…-articles-2.xml` seen 2026-12-14; note q56). Scenario 22's files are
read from the download: the `journal_article` (`posted_content`)
records' `<doi>`, `<title>`, `<subtitle>`, `<jats:abstract>` and `<resource>`, a version's
page `…/article/view/{id}/version/{publication id}`
(`…/preprint/view/…`), 1.1's the version page of the publication
"Create New Version" made (notes q51, q52); scenario 23's reviews
file, the second download, is read for its `<competing_interest_statement>`
(note q57). Scenarios 1–11 run on all three apps,
12 and 13 on OJS and OPS, 14–18 on OJS, 19 on OMP, 20 and 21 on all three, 22 on OJS and OPS and
23 on OJS. In the scenarios {its number} is the number
the item's row shows, the submission's. Live-probed 2026-09-26: these
keys seeded every scratch journal, press and preprint server of the
check on all three apps; the chapter and format keys are the U72 and
U45 harness passes' (scenarios.md, 2026-09-28 and 2026-09-29).

<a id="fn-f-a1"></a>
**f-a1** — Live-probed 2026-09-23 (U08 claim check K4): the refusal after
unticking and re-ticking; the created default from the context schema
(`enableDois` default true, no `doiPrefix`) versus
`PKPContextService::validate()`. Live-probed 2026-09-26, all three
apps: the same, and the untick-and-save way round it (q10).
Live-probed 2026-12-30 on this version: holds (v1).

<a id="fn-f-a2"></a>
**f-a2** — `ojs|omp|ops/classes/doi/Repository.php` `generateSuffixPattern()`
returns '' for `SUFFIX_MANUAL`; `mintAndStoreDoi()` stores
"{prefix}/" without `validate()` (no duplicate check). Neither
`AssignDOIs`, `VersionDois` nor `assignSubmissionDois()` checks the
suffix type. Live-probed 2026-09-26 (q13, q14), all three apps.
Upstream: `pkp/pkp-lib#12941` (open) reports the Crossref deposit refused
for an issue's unfinished DOI under "None" (2026-12-08, the pkp-lib triage).
Live-probed 2026-12-30 on this version: holds (v1).
Issue report: [pkp-e2e#213](https://github.com/pkp/e2e/issues/213) ([docs/issues/U45-A2-A9-unfinished-doi-assigned.md](../../../../docs/issues/U45-A2-A9-unfinished-doi-assigned.md)).

<a id="fn-f-a3"></a>
**f-a3** — `DoiListItem.postUpdatedDoiError()` records only a failure
flag; `postUpdatedDoiComplete()` emits `manager.dois.update.partialFailure`
and restores the old values; the 400 body's messages are dropped.
Live-probed 2026-09-26 (q9), all three apps.
Live-probed 2026-12-30 on this version: holds (v6).
Issue report: [pkp-e2e#233](https://github.com/pkp/e2e/issues/233) ([docs/issues/U45-A3-doi-edit-refusal-no-reason.md](../../../../docs/issues/U45-A3-doi-edit-refusal-no-reason.md)).

<a id="fn-f-a4"></a>
**f-a4** — `DAO::markSubmitted()` sets only the status;
`DoiListItem.vue` reads `itemRegistrationAgency === null` on a deposited
(submitted or registered) item as "manually registered". Live-probed
2026-09-26 (q20), OJS Crossref and DataCite, OPS Crossref: at once,
after a reload, ten minutes later, and after the jobs had run and failed.
Live-probed 2026-12-30 on this version: holds (v14).
Issue report: [pkp-e2e#232](https://github.com/pkp/e2e/issues/232) ([docs/issues/U45-A4-deposited-item-reads-manually-registered.md](../../../../docs/issues/U45-A4-deposited-item-reads-manually-registered.md)).

<a id="fn-f-a5"></a>
**f-a5** — `PKPContextController::editDoiRegistrationAgencyPlugin()`
saves `registrationAgency` and `automaticDoiDeposit`, then prunes
`enabledDoiTypes`, before validating the agency fields. Live-probed
2026-09-26 (q5), OJS and OPS, and DataCite.
Live-probed 2026-12-30 on this version (`K4/k4.js`, parts
`refused`, `block`), OJS (both agencies) and OPS: the same; a refused
DataCite save left the DOIs page offering the export and the deposits;
an empty required box sent no request and stored nothing.

<a id="fn-f-a6"></a>
**f-a6** — The same method's `array_intersect()` of the enabled kinds
with `getAllowedDoiTypes()` (OJS Crossref: publication, issue; DataCite:
publication, representation, issue; OPS Crossref: publication). Live-probed 2026-09-26 (q5), OJS and OPS: the galley kind
unticked and gone from the Setup tab, the galley rows gone from the DOIs
page ("Article" and "PDF" before, "Article" alone after), no message.
Live-probed 2026-12-30 on this version (`K4/k4.js`, part
`kinds`), OJS and OPS: the same, and with the galleys alone ticked the
save left no kind ticked.

<a id="fn-f-a7"></a>
**f-a7** — `Repository::validate()` and `doi.json` check only the
general DOI shape; the old key `doi.editor.missingPrefix` ("The DOI must
begin with {$doiPrefix}.") is displayed nowhere. Live-probed 2026-09-26
(q9), all three apps: "10.9999/…" accepted where the prefix is "10.1234".
Live-probed 2026-12-04 (q9), all three apps, two runs each:
`10-99999/…`, `10a99999/…` and `10.{digits}/` stored; `doi.json`'s
`regex:/^\d+(.\d+)+\//` leaves its dot unescaped and asks for nothing
after the "/" (note n).
Live-probed 2026-12-30 on this version: holds (v6).

<a id="fn-f-a8"></a>
**f-a8** — `DoiListPanel.vue` `.doiListPanel__statusInfoButton` holds
only an icon, with no label, `aria-label` or title; the rows' tick boxes
have no label. Live-probed 2026-09-26 (q8), all three apps: the page's
accessibility tree reads `button` with only an image beside "Filters"
and `checkbox` with no name on every row; the journal's "Issues" box is
named "Issues".
Live-probed 2026-12-30 on this version: holds (v7).
Issue report: [pkp-e2e#237](https://github.com/pkp/e2e/issues/237) ([docs/issues/U45-A8-doi-page-controls-unnamed.md](../../../../docs/issues/U45-A8-doi-page-controls-unnamed.md)).

<a id="fn-f-a9"></a>
**f-a9** — Live-probed 2026-09-26 (q14): "%p" on a journal (two runs),
"%x" on all three apps; the "Assign DOIs" answer listed no failure
(`{"failedDoiActions":[]}`), and a pattern of "%x" alone gave
`10.1234/%x`. Seen again 2026-12-04 (q14), all three apps, two runs:
OJS `p%p`, `x%x`, `f%f` (in "Article Galleys") and `%a` (in "Issues");
OMP `x%x` and `c%c` (in "Files"); OPS `x%x` and `f%f` (in "Preprint
Galleys"); each listed "Unregistered" after "Items successfully assigned
new DOIs".
Live-probed 2026-12-30 on this version (`K1/k1.js`, part
`patterns`): holds, but two symbols leave nothing behind: the initials
"ЖПК" ("%j.%a" gave `10.1234/.192`; "%p" on a press the same) and "%v"
in an issue without a volume ("%j.v%vi%i.%a" in "No. 3 (2027)" gave
`10.1234/jpk.vi3.206`).
Issue report: [pkp-e2e#213](https://github.com/pkp/e2e/issues/213) ([docs/issues/U45-A2-A9-unfinished-doi-assigned.md](../../../../docs/issues/U45-A2-A9-unfinished-doi-assigned.md)).

<a id="fn-f-a10"></a>
**f-a10** — "Assign DOIs" → `submission\Repository::createDois()`, the
current publication alone; `VersionDois` → `publication\Repository::createDois()`
mints for the published version whatever kind has no `doiId`, and no
version looks at another's. Live-probed 2026-09-26, OJS, two journals:
after "Create New Version" the DOIs page still showed the published
version, and "Assign DOIs" gave the DOI to it alone; Rule 17's half (the
published version shown while a newer one is unpublished) was seen on all
three apps.
Live-probed 2026-12-30 on this version (v9; the chapters, formats and files v18).

<a id="fn-f-a12"></a>
**f-a12** — `addFilter()` sets the published status with `unregistered`
and does not take it away when the "Registration" filter changes.
Live-probed 2026-09-26 (q8), all three apps (the journal twice): after
"Unregistered" then "Registered", the list request carried
`doiStatus=3&status[]=3`; after "Clear filter: Registered" no filter
read chosen and the request still carried `status[]=3` (the journal
showed 4 of its 6 works) until a reload.
Live-probed 2026-12-30 on this version: holds (v7).
Issue report: [pkp-e2e#231](https://github.com/pkp/e2e/issues/231) ([docs/issues/U45-A12-doi-filter-clear-hides-unpublished.md](../../../../docs/issues/U45-A12-doi-filter-clear-hides-unpublished.md)).

<a id="fn-f-a14"></a>
**f-a14** — Live-probed 2026-09-26 (Rule 28), all three apps: the
window text as quoted, with nothing ticked and with one item ticked.
Live-probed 2026-12-30 on this version: holds (v10).
Issue report: [pkp-e2e#250](https://github.com/pkp/e2e/issues/250) ([docs/issues/U45-A14-needs-sync-question-says-stale.md](../../../../docs/issues/U45-A14-needs-sync-question-says-stale.md)).

<a id="fn-f-a15"></a>
**f-a15** — Live-probed 2026-09-26 and 2026-10-05, OJS and OPS Crossref
(DataCite the same notice for a work whose article DOI was emptied):
"Deposit DOIs" answered 200 with the notice and the row stayed "Needs
DOI". Code on this version: `depositSubmissions()` asks only for a
published submission; `DepositSubmission` hands the work to the agency
plugin with no DOI check, `exportAndDeposit()` posts the file with an
empty DOI on OJS (a preprint's file then has no record for the version,
OPS `PreprintCrossrefXmlFilter`), and `updateDepositStatus()` walks the
work's DOIs, of which there are none, so nothing is stored. DataCite's
`DataciteExportPlugin::updateDepositStatus()` hands the missing DOI on:
`PKP\doi\Repository::edit(): Argument #1 ($doi) must be of type PKP\doi\Doi, null given`
(`DataciteExportPlugin.php` line 354). Live-probed 2026-12-30 on this
version (`K5/k5.js`, parts `deposit`, `agency`), with a connection and
without: that failure listed under "Failed Jobs" on a DataCite journal
after the empty record had been sent three times; nothing listed with
Crossref on OJS and OPS; the preprint server's file without a record.
Issue report: [pkp-e2e#223](https://github.com/pkp/e2e/issues/223) ([docs/issues/U45-A15-deposit-without-doi-reports-success.md](../../../../docs/issues/U45-A15-deposit-without-doi-reports-success.md)).

<a id="fn-f-a16"></a>
**f-a16** — `DoiListItem.vue` shows `notSubmittedDescription` and
"Deposit DOI(s)" for any published item that is not submitted or
registered, "Needs Sync" included. Live-probed 2026-09-26 (q20).
Live-probed 2026-12-30 on this version: holds (v14).

<a id="fn-f-a19"></a>
**f-a19** — `editDoiRegistrationAgencyPlugin()`'s `array_intersect()`
keeps the kept kinds' positions in the stored list of kinds, so publication,
representation, issue is stored as `{"0":"publication","2":"issue"}`
instead of a list; the Setup form then ticks nothing and
`DoiListPanel` fails with
`TypeError: this.enabledDoiTypes.includes is not a function`. Live-probed
2026-12-22, `main` and `stable-3_5_0`, OJS and OPS, PKP's default data
reset before each case
(`shared/playwright/checks/issues/agency-choice-unticks-every-doi-kind/`,
`walk.js` and `wayback.js`): on this version the fault came with "Issues"
ticked after the galleys on a journal and "Preprints" re-ticked after the
galleys on a preprint server, Crossref chosen; DataCite then Crossref
again, and "None" then the agency again, repaired nothing. "Save" on Setup
before the first reload stored a list again.
Live-probed 2026-12-30 on this version: holds (v3).
Issue report: [pkp-e2e#206](https://github.com/pkp/e2e/issues/206) ([docs/issues/U45-A19-agency-choice-unticks-every-doi-kind.md](../../../../docs/issues/U45-A19-agency-choice-unticks-every-doi-kind.md)).

<a id="fn-f-a20"></a>
**f-a20** — Live-probed 2026-09-26 (q26), OJS (both plugins) and OPS
(Crossref): the page's `h1` is empty (the accessibility tree reads
`heading [level=1]` with no name).
Live-probed 2026-12-30 on this version: holds (v16).
Issue report: [pkp-e2e#238](https://github.com/pkp/e2e/issues/238) ([docs/issues/U45-A20-doi-agency-tool-page-empty-heading.md](../../../../docs/issues/U45-A20-doi-agency-tool-page-empty-heading.md)).

<a id="fn-f-a21"></a>
**f-a21** — `PKPContextController::editDoiRegistrationAgencyPlugin()`
reads `registrationAgency` from the request without checking it is
there; the form without an agency plugin (the `noPluginsEnabled` field,
footnote d) posts no such key, so PHP logs
`Undefined array key "registrationAgency"`, the value reads as null and the request answers
200 with nothing stored. Test run 2026-09-26, all three apps (scenario
12's "No agency plugin" on OJS and OPS, scenario 19's "Registration"
tab on OMP, in each app's green run): the screen showed "Saved" and the
server log held the warning for that save. Live-probed 2026-09-26
(Fields, the Registration tab, OJS): the same line at the tab's "Save".
Where the warning is read: the test install's PHP server output,
`apps/<app>/playwright/.server-logs/server-<port>.log` (harness.md
"Server output"; a probe server's is `server-<port>-probe.log`, which
the probe kit's `serverLog(app)` reads from a mark).
Live-probed 2026-12-30 on this version: holds (v16).
Issue report: [pkp-e2e#245](https://github.com/pkp/e2e/issues/245) ([docs/issues/U45-A21-registration-save-without-agency-logs-warning.md](../../../../docs/issues/U45-A21-registration-save-without-agency-logs-warning.md)).

<a id="fn-f-a22"></a>
**f-a22** — ui-library `Dropdown.vue` `closeOnBlur()` (the "Bulk
Actions" menu of `DoiListPanel.vue`): 100 ms after the "Bulk Actions"
button loses the focus it closes the menu if the focus has left it,
otherwise it looks again once a second. The window
(`openBulkActionDialog()` → `useModal().openDialog()`, reka-ui
`DialogContent`) hands the focus back to the item that opened it when it
closes; if that happens before the first once-a-second look, the focus
is inside the menu again and every later look keeps it open (from the
code, until the focus leaves the menu; a press elsewhere was not
driven). Live-probed 2026-09-28, all three apps (scratch journal,
prefix 10.1234, "Never", two published works, the journal's Journal
Manager; four rounds on OJS and OMP, two on OPS): with the press on
"Assign DOIs" held 200 ms and the window's button pressed at once (the
window gone 320–450 ms after the press), the menu was open 2.5 s later
in every round, the focus on its "Assign DOIs" item, and the point at
the first row's "Show more details about {id}" belonged to the menu;
with an instant press (window gone 130–390 ms after it) or the window
answered after 1.5 s (1.8–2.0 s), the menu was closed in every round
and the point was the row's own button. No server or script error.
Only "Assign DOIs" was driven; the other actions open their windows
through the same code. Live-probed 2026-12-30 on this version
(`K3/k3.js`, parts `menu`, `bulk`), window 1280 pixels wide: open after
every held press answered at once and after every press from the keyboard;
it lay over the first rows' expand buttons on a press, and on a journal
and a preprint server without an agency, and over no button of a row on a
journal and a preprint server with one. The suites wait, once the window is open, for the
menu to close before answering it (`docs/tracking/app-changes.md` row
21; app code unchanged).
Issue report: [pkp-e2e#251](https://github.com/pkp/e2e/issues/251) ([docs/issues/U45-A22-bulk-actions-menu-stays-open.md](../../../../docs/issues/U45-A22-bulk-actions-menu-stays-open.md)).

<a id="fn-f-a24"></a>
**f-a24** — ui-library `DoiListPanel.vue` `getItemTitleBase()` builds the
name from `localize(currentPublication.fullTitle)`, which the publication
map sends as HTML, and `DoiListItem.vue` prints it with
`{{ item.title }}`, which escapes it. Live-probed 2026-10-05, all three apps,
three runs, scratch contexts as the Journal Manager, Press Manager and
Preprint Server Manager: titles stored as
`Okapi <i>forest</i> census &amp; tapir`, `Heron &amp; egret wading` and, unpublished,
`Narwhal <i>tusk</i> acoustics &amp; echoes` read with their codes in the row's
link (`.listPanel__itemTitle a`, its HTML
`Okapi &lt;i&gt;forest&lt;/i&gt; census &amp;amp; tapir`); a plain title read as typed. The work's
page's `h1` rendered the italic word and the "&"; the "DOI Updates
Failed" line printed the unpublished title plain. Live-probed 2026-12-30
on this version (`K3/k3.js`, part `titles`), all three apps: the same,
and "Lynx tracks" with the subtitle "snow & **ice**" read
`Lovelace — Lynx tracks: snow &amp; <b>ice</b>`; "<" and ">" in a subtitle
were not driven.
Issue report: [pkp-e2e#942](https://github.com/pkp/e2e/issues/942) ([docs/issues/U45-A24-doi-row-title-formatting-codes.md](../../../../docs/issues/U45-A24-doi-row-title-formatting-codes.md)).

<a id="fn-f-a29"></a>
**f-a29** — `PKPI7014_DoiMigration::_migrateDoiSettingsToContext()`
(`lib/pkp/classes/migration/upgrade/v3_4_0/`, run only on an upgrade
from before 3.4) copies the DOI plugin's `plugin_settings` rows
(`doiPrefix`, the suffix settings, the enabled kinds) into the context's
settings table with `insertOrIgnore()` and then deletes the plugin's
rows; a context row of the same name already there (`doiPrefix` in
`journal_settings`, `press_settings`) is kept, and the plugin's value,
the only prefix 3.3 read (`DOIPubIdPlugin::getSetting()`), is gone.
`pkp/pkp-lib#12082` (2025-11-28, released in 3.5.0-2) turned the plain
`insert()`, which stopped the upgrade on that row with a unique-key
error (`pkp/pkp-lib#11663`), into `insertOrIgnore()`; its port to
`main`, `pkp/pkp-lib#13481`, merged 2026-10-09 (`0513e22cf4`).
`stable-3_4_0` still calls `insert()`. Live-probed 2026-10-09 with the
kept check `shared/playwright/checks/sync/pkp-lib-13481/upgrade-from-3_3.js`
on PKP's 3.3 default datasets (PostgreSQL), the plugin's prefix
10.1234 and a context-level leftover: OJS, OMP and OPS at the PR's
head, and OPS again at its final commit (`03b9a78d8f`, the tree merged
as `0513e22cf4`), case `leftover-different`
(leftover 10.9999): "Successfully upgraded to version 3.6.0.0",
"DOI Prefix" 10.9999 and the DOI "Assign DOIs" made `10.9999/…`; with
the leftover equal to the plugin's prefix or absent, 10.1234 both
times; a DOI stored before the upgrade (`10.1234/existing.1`)
unchanged in every case. A fix tried on all three apps (`upsert()`,
as `_transferDefaultPatterns()` in the same class does) kept 10.1234:
`fix.diff` beside the check. MySQL and MariaDB not run. Where a
leftover context-level `doiPrefix` comes from was not found (3.3's
code neither reads nor writes one). The upgrader is outside the
suites' reach (an install is never upgraded in a test run). Read from
the code on this version (lib/pkp `3604626745`, `insertOrIgnore()` in the
same method); no upgrade to it was run.
Issue report: [pkp-e2e#1163](https://github.com/pkp/e2e/issues/1163) ([docs/issues/2026-10-09-pkp-lib-13481.md](../../../../docs/issues/2026-10-09-pkp-lib-13481.md)).

<a id="fn-f-a32"></a>
**f-a32** — Live-probed 2026-12-04 (Fields, "Custom DOI Suffix
Pattern"; Rules 6c, 43a), all three apps on `main` (OJS `d030dc544a`,
lib/pkp `14be02ceee`), two runs each on scratch contexts, prefix
"10.99999": every pattern box of each app saved, with "Saved" (200), no
field message and no notice, first a set with "&" in every box and then
OJS `%j.v%vi%i.%Y.a%a.p%p.x%x<x"q'`, `%j.a%a.g%g.f%f&g z`,
`%j.v%vi%i.%Y.%a&i`; OMP `%p.m%m.x%x<x"q'`, `%p.m%m.c%c&c`,
`%p.m%m.f%f&f`, `%p.m%m.s%s.c%c z`; OPS `%j.a%a.b%b.x%x<x"q'`,
`%j.a%a.g%g.f%f&g z`; each read back on the page and after a reload.
"Assign DOIs" (and "Publish Issue" › "OK" for the issue) then made the
DOIs of note q14, each "Unregistered" after "Items successfully
assigned new DOIs". The same characters typed in a DOI box were refused
with "The DOI contains invalid characters." in the answer (q9). The
reader pages escaped `<`, `"` and `'` in the markup or percent-encoded
them in the link (w). Not driven: the automatic moments, which read the
same boxes. Code: the pattern keys in each app's `schemas/context.json`
are only `nullable`, with no character rule; `generateCustomPattern()`
cleans only the initials (q14); `Repository::mintAndStoreDoi()` stores
through `add()` and skips `Repository::validate()`, whose character rule
runs only for the DOIs page's edit (n). First seen 2026-12-02 on a
journal's "Issues" box by the issues spec's drive
([Issues](U50-issues.md), its note f-a24).
Live-probed 2026-12-30 on this version (`K1/k1.js`, parts
`patterns`, `issues`): holds.
Issue report: [pkp-e2e#1279](https://github.com/pkp/e2e/issues/1279) ([docs/issues/U45-A32-custom-doi-pattern-saves-any-character.md](../../../../docs/issues/U45-A32-custom-doi-pattern-saves-any-character.md)).

<a id="fn-f-a34"></a>
**f-a34** — Live-probed 2026-12-30 on this version (Fields, a DOI box; Rules
9, 18; `K3/k3.js`, parts `edit`, `search`), all three apps on PostgreSQL:
the DOI in the same capitals refused, in other capitals stored; the page's
search found the work in either. `Repository::isDuplicate()` asks the
database for the text as typed. MySQL and MariaDB were not driven; the
report `docs/issues/pkp-lib-13421-own-doi-refused-as-duplicate.md` says
they ignore letter case.

<a id="fn-f-a35"></a>
**f-a35** — Live-probed 2026-12-30 on this version (Rule 2; `K1/k1.js`, part
`roles`), all three apps. `templates/management/dois.tpl` prints the
warning and its link with no look at the role's right to open Settings
(notes b and y).

<a id="fn-f-a36"></a>
**f-a36** — Live-probed 2026-12-30 on this version (Rule 18; `K3/k3.js`, part
`edit`), all three apps: two items in editing and one saved, a filter
pressed, and a bulk action run on another item; the box read its old DOI
each time and "Save" sent no request. A collapse of the row kept the typed
text. `DoiListItem.vue` watches `item` and refills its boxes when the list
is read again, and leaves `isEditingDois` on.

<a id="fn-f-a37"></a>
**f-a37** — Live-probed 2026-12-30 on this version (Rules 23, 24; `K3/k3.js`,
parts `bulk`, `pages`), all three apps: one item ticked, the list searched
down to another, that one ticked: two marked; a filter hiding the one
ticked item: that item marked; 31 marked from two pages. "Select All" on another page replaced the ticks. With one
item ticked out of view and one shown unticked the menu read "Select
None".

<a id="fn-f-ojs1"></a>
**f-ojs1** — `IssueGridHandler::publishIssue()` calls
`Repo::issue()->createDoi()` with no `doiCreationTime` check;
`doi.manager.settings.doiCreationTime.description` "When should a
submission be assigned a DOI?". Live-probed 2026-09-26 (see i): "Never",
"Issues" ticked, "Publish Issue" › "OK" gave the issue a DOI; the article
scheduled in it got none.
Live-probed 2026-12-30 on this version: holds (v8).

<a id="fn-f-ojs4"></a>
**f-ojs4** — OJS `api/v1/dois/DoiController::depositIssues()` dispatches
a `DepositIssue` job per issue, then calls
`array_merge($doisToUpdate, …getDoisForIssue($issueId))` without keeping its result, so
`markSubmitted()` receives an empty list. The articles' twin in `PKPDoiController` and
`Repository::depositAll()` mark the DOIs. Live-probed 2026-10-05, OJS,
three runs, Crossref and DataCite: two published issues with DOIs
ticked, "Deposit DOIs" confirmed; the request answered 200 with the
notice, two `DepositIssue` jobs were queued, and the issues' DOIs stayed
1 (unregistered) at once, after a reload and after the queue ran; a
"Deposit All" then set them "Submitted".
Live-probed 2026-12-30 on this version: holds (v12).
Issue report: [pkp-e2e#943](https://github.com/pkp/e2e/issues/943) ([docs/issues/U45-OJS4-issue-deposit-dois-stays-unregistered.md](../../../../docs/issues/U45-OJS4-issue-deposit-dois-stays-unregistered.md)).

<a id="fn-f-ojs5"></a>
**f-ojs5** — lib/pkp `Repository::depositAll()` marks every DOI its query
lists "Submitted", and OJS `DAO::getAllDepositableSubmissionIds()` names a
work only for an article DOI, so a galley DOI is marked and no
`DepositSubmission` is queued for it. Walked 2026-10-06 on `stable-3_5_0`,
DataCite, on the default dataset: a work without an article DOI, and
galley DOIs turned on after the articles were marked registered; both read
"Submitted" with nothing queued, and a second "Deposit All" changed
nothing. Kept script:
`shared/playwright/checks/issues/deposit-without-doi-reports-success/walk.js`
(`WALK=galleyall`, `WALK=galleylater`). "Deposit DOIs", walked on `stable-3_5_0` for the issue report:
`DatacitePlugin::depositSubmissions()` puts the work itself first whenever
"Articles" is ticked; its record is posted without a DOI, and
`updateDepositStatus()` then fails with "PKP\doi\Repository::edit():
Argument #1 ($doi) must be of type PKP\doi\Doi, null given", which
"Failed Jobs" lists, before the galley's turn. The export: note q51.
Live-probed 2026-12-30 on this version (`K5/k5.js`, parts `all`, `extra`,
`agency`): the same, and with "Articles" unticked "Deposit All" marked the
galley's DOI and queued nothing, while "Deposit DOIs" sent it and it read
"Registered".
Issue report:
[pkp-e2e#931](https://github.com/pkp/e2e/issues/931) ([docs/issues/U45-OJS5-deposit-all-marks-galley-doi-submitted-unsent.md](../../../../docs/issues/U45-OJS5-deposit-all-marks-galley-doi-submitted-unsent.md)).

<a id="fn-f-ojs16"></a>
**f-ojs16** — Walked 2026-12-09 on PKP's default test dataset,
`stable-3_5_0`, DataCite with `[cli] tar` empty (`tar =`), one article and
two: "Export DOIs" confirmed, and the browser left the DOIs page for `api/v1/dois/exports/null`, whose text is the error quoted
in the entry. With `tar = /bin/tar` the export goes on to the format
check. Live-probed 2026-12-30 on this version (`K5/k5.js`, part `export`),
`tar` empty and naming a program that cannot run: "Items successfully
exported" showed before the page went, for one article, two and an issue;
`GET api/v1/dois/exports/null` answered 500.
Cause: `DataciteExportPlugin::exportAsDownload()` returns `null` when
`_checkForTar()` finds no runnable `[cli] tar`, though only an export
of several files packs them, and drops the refusal it built; lib/pkp
`PKPDoiController::exportSubmissions()` answers the `null` as a file id
and ui-library `DoiListPanel.vue::openBulkExport()` follows the link to it.
Since ojs `81664e1421` (pkp/pkp-lib#7014, 2022-02-15); 3.3's
export plugin refused with an error notification. Upstream:
pkp/pkp-lib#13170 (open).
Issue report: [pkp-e2e#1221](https://github.com/pkp/e2e/issues/1221) ([docs/issues/pkp-lib-13170-datacite-export-without-tar-downloads-nothing.md](../../../../docs/issues/pkp-lib-13170-datacite-export-without-tar-downloads-nothing.md)).

<a id="fn-f-ojs18"></a>
**f-ojs18** — Live-probed 2026-12-30 on this version (Fields, "Test DOI
Prefix"; `K4/k4.js`, part `datacite`), OJS. `DataciteSettings` asks only
that `testDOIPrefix` is filled under `testMode` and at most 50 characters
long (note f); `DataciteExportPlugin::depositXML()` puts it in place of the
DOI's own prefix.

<a id="fn-f-ojs19"></a>
**f-ojs19** — Live-probed 2026-12-30 on this version (Rule 32; Settings bullet
10; `K5/k5.js`, part `agency`), OJS, the acceptance a local stand-in's:
"Submitted" after the job had run and after a reload; Crossref's under
"Testing", on OJS and OPS, "Registered".
`DataciteExportPlugin::depositXML()` stores "Registered" only outside test
mode, and an error in both.

<a id="fn-f-omp1"></a>
**f-omp1** — The kinds do not narrow the list (note z3). OMP
`classes/submission/Collector.php` `addHasDoisFilterToQuery()` and
`addDoiStatusFilterToQuery()` read the book's, chapters' and formats' DOIs
and no file's (note z8), and with "Files" alone the first adds no
condition; "Mark DOIs Needs Sync" validates by the second. Walked on
`stable-3_5_0` in 2026-10 for the issue report: with "Files" alone both
"Status" filters listed every book; with "Monographs" ticked too a book
with its own DOI and an empty file DOI was not under "Needs DOI"; "Assign
DOIs" filled the file rows.
Live-probed 2026-12-30 on this version: holds (v18).
Issue report: [pkp-e2e#214](https://github.com/pkp/e2e/issues/214) ([docs/issues/U45-OMP1-file-dois-ignored-on-dois-page.md](../../../../docs/issues/U45-OMP1-file-dois-ignored-on-dois-page.md)).

<a id="fn-f-omp2"></a>
**f-omp2** — Live-probed 2026-09-29 (Rule 45), OMP, two runs: on a
published book whose "PDF / article.pdf" row had no DOI, a DOI typed
into that row and "Save" showed "Some DOI(s) could not be updated" and
an empty box; after a reload the row held the typed DOI,
and "Mark DOIs Registered" then marked it "Registered". A chapter or
format box typed the same way saved normally. The request,
`POST api/v1/_dois/submissionFiles/{id}` with a `PUT` override, answered 500
in both runs: OMP `api/v1/_dois/BackendDoiController::editSubmissionFile()`
stores the `doiId`, then calls
`GenreDAO::getByContextId()->toArrayAssociative()`, a method lib/pkp's
`DAOResultFactory` does not have (it has `toArray()` and
`toAssociativeArray()`): "Call to undefined method
PKP\db\DAOResultFactory::toArrayAssociative()". The call read
`toArray()` until OMP commit `4f3ca0fd1` ("pkp/pkp-lib#11682 Optimize
the software", 2025-08-20). "Assign DOIs" fills file rows without that
request.
Live-probed 2026-12-30 on this version: holds (v18).
Issue report: [pkp-e2e#224](https://github.com/pkp/e2e/issues/224) ([docs/issues/U45-OMP2-file-row-doi-save-error.md](../../../../docs/issues/U45-OMP2-file-row-doi-save-error.md)).

<a id="fn-f-ops1"></a>
**f-ops1** — `ops/locale/en/manager.po`
`manager.setup.enableDois.description`. Live-probed 2026-09-26, OPS.
Live-probed 2026-12-30 on this version: holds (v1).
Issue report: [pkp-e2e#248](https://github.com/pkp/e2e/issues/248) ([docs/issues/U45-OPS1-preprint-server-dois-box-label-wording.md](../../../../docs/issues/U45-OPS1-preprint-server-dois-box-label-wording.md)).

<a id="fn-f-ops2"></a>
**f-ops2** — `ops/classes/scheduler/Scheduler.php` registers only the
usage-statistics loader beside the lib/pkp tasks; `DepositDois` is
registered by OJS's scheduler alone; the OPS Registration form still
offers `automaticDoiDeposit` (`PKPDoiRegistrationSettingsForm`).
Live-probed 2026-09-26 (see v): the box and its help on OPS, saved and
read back ticked; the preprint-server install's task list holds no
deposit task.
Live-probed 2026-12-30 on this version: holds (v16).
Issue report: [pkp-e2e#1272](https://github.com/pkp/e2e/issues/1272) ([docs/issues/pkp-lib-14036-press-server-automatic-doi-deposit-never-runs.md](../../../../docs/issues/pkp-lib-14036-press-server-automatic-doi-deposit-never-runs.md)).

<a id="fn-f-ops3"></a>
**f-ops3** — Live-probed 2026-09-26, OPS (both reads of the tab),
against the journal's help.
Live-probed 2026-12-30 on this version: holds (v2).
Issue report: [pkp-e2e#249](https://github.com/pkp/e2e/issues/249) ([docs/issues/U45-OPS3-preprint-server-crossref-username-help-wording.md](../../../../docs/issues/U45-OPS3-preprint-server-crossref-username-help-wording.md)).

<a id="fn-f-ops5"></a>
**f-ops5** — See l for the listing rule. Live-probed 2026-09-26: a
preprint server listed an unfinished draft, a journal and a press none.
Live-probed 2026-12-30 on this version: holds (v4).

<a id="fn-f-ops6"></a>
**f-ops6** — `PreprintCrossrefXmlFilter::process()`: under "Yes" every
posted version with a DOI, with no look at whether two share it (note
q52). Walked 2026-10-20 on `stable-3_5_0` for the issue report: versions
made under "No", then "Yes" saved, gave one record per version with the
same DOI. What Crossref answers to one file
naming a DOI twice was not tried: the test installs reach no agency.
Live-probed 2026-12-30 on this version (`K5/k5.js`, part `files`): the DOI
twice in the file, newest version first; a stand-in's answer that took
the file and counted a failure left "Error" with no "View Error" (v14).
Issue report: [pkp-e2e#980](https://github.com/pkp/e2e/issues/980) ([docs/issues/U45-OPS6-preprint-crossref-file-doi-twice.md](../../../../docs/issues/U45-OPS6-preprint-crossref-file-doi-twice.md)).

<a id="fn-f-ops8"></a>
**f-ops8** — Live-probed 2026-11-23 (Rules 29b, 33b; OPS8), two runs, each
on a scratch preprint server and a scratch journal with Crossref
chosen and configured (prefix `10.1234`; the journal's publisher and
ISSN saved): OPS `main` `69d3cf6bad` (crossref-ops `0bcf460`), OJS
`main` `1e1d3fc49b` (crossref-ojs `08da83b`), lib/pkp `3ea73a1a7e`.
One posted preprint (one published article) ticked, "Deposit DOIs"
confirmed (answered 200), then the queue run with the job tool
(`php lib/pkp/tools/jobs.php run`, the `DepositSubmission` job), the
file the job sent copied from the install's files `temp/` folder while
it ran. Both preprint-server runs' files held
`<resource>http://127.0.0.1:8800/index.php/index/preprint/view/{id}/version/{id}</resource>`;
fetched without a session, that address redirected to
`…/index/en/preprint/…` and then to `…/index/en/login?source=…`. The
file the DOIs page's "Export DOIs" built on the same server
(`crossrefplugin-<date>-<time>-preprints-<userId>.xml`) read
`/index.php/{server path}/preprint/view/51/version/51`. The journal's
job-run deposit read `/index.php/{journal path}/article/view/77` and
its galley's `…/article/download/77/3`. Cause, code-read: crossref-ops
`PreprintCrossrefXmlFilter::createPostedContentNode()` passes `null`
as the context path to `Dispatcher::url()`, which then takes the
current request's context (`PKPRouter::_urlGetBaseAndContext()`),
falling back to the site's path `index` when the job tool runs
`DepositSubmission` with no request context; crossref-ojs
`ArticleCrossrefXmlFilter::createJournalArticleNode()` passes
`$context->getPath()`. A job run at the end of a page load
(`job_runner = On`) takes that page's context, so the server's own
pages give the right path and a site administration page the site's
(live-probed 2026-12-30 on this version, `K5/k5.js`, part `runner`; a
journal's gave the journal's address in every case). This version's filter passes the same `null` (since
pkp/pkp-lib#6091, 2022); walked on `stable-3_5_0` for the issue report.
Issue report: [pkp-e2e#1110](https://github.com/pkp/e2e/issues/1110) ([docs/issues/U45-OPS8-preprint-deposit-job-tool-site-address.md](../../../../docs/issues/U45-OPS8-preprint-deposit-job-tool-site-address.md)).

<a id="fn-f-ops9"></a>
**f-ops9** — Live-probed 2026-12-30 on this version (Rule 20; `K3/k3.js`, part
`versions`), OPS, read in the page's accessibility tree.
`DoiItemVersionModal.vue` gives every version's heading the same id
(`versionHeaderId`) and labels each table by it.

<a id="fn-f-ops10"></a>
**f-ops10** — Live-probed 2026-12-30 on this version (Rule 29; `K5/k5.js`, part
`export`), OPS, Crossref's format served by a local stand-in: a preprint
without a DOI beside one with a DOI, and alone.
`PreprintCrossrefXmlFilter::process()` skips a version without a DOI, so
the lone preprint's file holds no record and fails the format check.

<a id="fn-v1"></a>
**v1** — Live-probed 2026-12-30 on this version (Purpose; Actors; Fields "Setup"; Rules 1 to 7; OJS, OMP, OPS; `K1/k1.js`, parts `arrive`, `form`, `rule3`, `roles`, `admin`, `noprefix`, `kinds`, `shape`, `patterns`, `reviews`, `agency`): the boxes of "Items with DOIs", the three choices of "Automatic DOI Assignment" and the three of "DOI Format" as in Fields, all nine pairs saved; "DOI Versioning" on the preprint server alone, on "Yes"; the pattern group under "Custom pattern" with "DOIs" ticked and unticked. After "DOIs" or every kind was unticked and saved, the side menu kept "DOIs" until the next page load while the address already answered the refusal. An administrator whose role in the journal was ended got the "Error" window over "No items found."; a manager-level role without "Permit changes to Settings" landed from "Add DOI prefix" on the access-denied page. Two completed reviews, one confirmed in "Read Review": no row, and nothing of a review in either agency's file. Code: notes b and c.

<a id="fn-v2"></a>
**v2** — Live-probed 2026-12-30 on this version (Fields, the Crossref and DataCite blocks; Rules 36, 38; OJS, OPS; `K4/k4.js`, parts `block`, `notice`, `config`, `datacite`): Crossref's boxes are "Depositor name", "Depositor email", "Username", "Password" and "Testing", and no other, on a preprint server under "Yes" and "No" alike; the plain-text sentence stands under Crossref's "Password" and both DataCite passwords. "not a prefix" in "Test DOI Prefix" was saved with "Saved". DataCite chosen on a journal without a "DOI Prefix" brought no export and no deposit to the DOIs page; with one, all of them. Code: notes e and f.

<a id="fn-v3"></a>
**v3** — Live-probed 2026-12-30 on this version (Rule 35; A5, A6, A19; OJS, OPS; `K4/k4.js`, parts `switch`, `pick`, `refused`, `kinds`, `wayout`), in Chromium and Firefox: Crossref, DataCite and Crossref picked in turn left three blocks, on a preprint server Crossref, "None" and Crossref two; "None" hid them; "Username" typed in one block showed in the other; "Save" stored the chosen agency's values and left the other's saved ones alone. On a new journal Crossref and then DataCite: "This field is required." under both depositor boxes, no request sent, "Save" greyed; a reload and DataCite at once saved. "Issues" (or "Articles", "Preprints" ticked again) after the galleys, then Crossref: every kind unticked and no list, from the next page load, and no choice on screen repaired it; with the galleys ticked last the kinds and the list stayed. Code: note d.

<a id="fn-v4"></a>
**v4** — Live-probed 2026-12-30 on this version (Rules 14, 15; OPS5; OJS, OMP, OPS; `K3/k3.js`, parts `stages`, `base`, `pages`): on a journal and a press the works at Copyediting and Production and the published ones listed, the ones at Submission and Review, both kinds of declined submission and the draft not; after "Cancel Copyediting" the row was gone and neither its DOI nor "DOI Assigned" found it, and after "Accept Submission" it was back with the same DOI. On a preprint server the draft, the submitted and the declined preprint were all listed, "Unpublished". "Issues" alone left only the "Issues" tab, the galleys alone the "Articles" tab. The works stood newest submission first; the issues in no fixed order, one moving after its DOI was made or it was published. Code: note l.

<a id="fn-v5"></a>
**v5** — Live-probed 2026-12-30 on this version (Rules 16, 17, 20, 31; OPS9; OJS, OMP, OPS; `K3/k3.js`, parts `versions`, `edit`, `stages`): "Type" and "DOIs" the only columns, no status, action or version named; a work with nothing of the ticked kind read "No Items" over "Edit". The work's own DOI cleared and its galley's kept: "Unregistered"; both cleared: "Needs DOI". Under "Yes", "There are 2 versions." with "View all" while version 2 was unpublished and once posted, one "Edit" and no status in the window, its headings "Version 1 (2026-12-30)" and "Version 2 Unpublished", a version posted and then unposted keeping its date; neither line nor link under "No", nor on a journal or a press. Every version's table was named by the first heading. Code: note m.

<a id="fn-v6"></a>
**v6** — Live-probed 2026-12-30 on this version (Fields, a DOI box; Rules 9, 11, 12, 18; A3, A7; OJS, OMP, OPS; `K3/k3.js`, parts `edit`, `versions`; `K2/k2.js`, parts `unique`, `versions`): a DOI changed or cleared changed on both versions' pages on a journal, a press and under "No"; under "Yes" in "View all" for version 1 alone. A published item's only DOI cleared: "Needs DOI". The characters and forms of Fields refused and stored as said there. The way another item's save, a filter or a bulk action empties an open box is f-a36, the other capitals f-a34. Code: notes k and n.

<a id="fn-v7"></a>
**v7** — Live-probed 2026-12-30 on this version (Fields, "Search", "Filters"; Rules 21, 22; A8, A12; OJS, OMP, OPS; `K3/k3.js`, parts `search`, `base`, `issues`, `bulk`): the groups of Fields and no other. The start of a work's own, a galley's, a chapter's, a format's and a file's DOI, and of one only an older version carries, found the work with that kind ticked and nothing without; the editorial dashboard's search found the same. On the "Issues" tab "2022", "Vol. 1 No. 2" and "10.1234/" found the issue, "Vol" and "2" nothing. A "Registered" work whose galley got its DOI later was under both "Registered" and "Unregistered". On a press and a preprint server "Unregistered" lifted a "Publication Status" filter chosen before it, and "Unpublished" chosen after it stayed on beside it. Code: notes o and q18.

<a id="fn-v8"></a>
**v8** — Live-probed 2026-12-30 on this version (Rules 5, 8; OJS, OMP, OPS; `K2/k2.js`, parts `stage`, `back`, `moments`, `issues`): the moments of Rule 5 and no other; "Create Issue", an added galley, format or file, "Create New Version", "Cancel Copyediting", "Decline Submission" and "Revert Decline" made, changed and took away nothing. A press's files got DOIs only with "Files" ticked. With a future date a press and a preprint server made the DOIs at once, the status "Scheduled". A galley added to version 2 of a published article got none when version 2 was scheduled into a future issue and got it at "Publish Issue". An issue got its DOI at "Publish Issue" under "Never" too. Code: notes h and i.

<a id="fn-v9"></a>
**v9** — Live-probed 2026-12-30 on this version (Rules 11 to 13, 50; A10; OJS, OMP, OPS under "Yes" and "No"; `K2/k2.js`, parts `versions`, `switch`): version 2 started with version 1's DOIs on a journal, a press and under "No", and empty under "Yes" until it was posted. Version 1 published without a DOI, version 2 made, "Assign DOIs": version 1 got one alone; published, version 2 got another, and none under "Never"; the DOIs page then showed version 2's, a search for the first DOI still found the work, and a preprint server's version 1 page went on showing the first. Two published versions without a DOI: "Assign DOIs" gave one to the current version only. Versions 1 and 2 made under "No" kept their shared DOI after "Yes" was saved, and version 3 got its own. Code: notes k and f-a10.

<a id="fn-v10"></a>
**v10** — Live-probed 2026-12-30 on this version (Rules 24 to 28; A13, A14, A28; OJS, OMP, OPS; `K3/k3.js`, parts `bulk`, `versions`, `issues`, `submitted`, `pages`): "Mark DOIs Registered" with version 2 unpublished marked its DOIs too, which read "Needs Sync" once it was published. With nothing ticked each of the six actions opened the "Error" window with the server's sentence until "OK", on every tab, as did "Export DOIs" and "Deposit DOIs" with an unpublished item ticked. After an accepted action nothing was left ticked; what a search, a filter or another page hides stays ticked (f-a37). Code: note p.

<a id="fn-v11"></a>
**v11** — Live-probed 2026-12-30 on this version (Rule 29, "Export DOIs"; Settings bullets 9, 16; OJS with both agencies, OPS; `K5/k5.js`, part `export`), with the agencies' formats served and not: Crossref gave one file for one item or several; DataCite one `.xml` for a single record and a `.tar.gz` for two articles, an article with its galley's DOI and two issues. Without a connection, and for a file the format refuses, the one sentence with "OK". A published work without a DOI: on a journal the format check refused the whole export; on a preprint server the file left it out (f-ops10). With no usable tar program: f-ojs16. Code: notes p and q56.

<a id="fn-v12"></a>
**v12** — Live-probed 2026-12-30 on this version (Rules 29, 29a; A15, OJS4, OJS5; OJS with both agencies, OPS; `K5/k5.js`, parts `deposit`, `all`, `extra`, `agency`): "Deposit All" took "Unregistered", "Error" and "Needs Sync" and left "Submitted" and "Registered". Under "Yes", with both versions' DOIs "Unregistered", version 1's stayed so until the agency's answer, which set both; with version 2 "Registered" and version 1 "Unregistered" nothing was queued; a version 2 not yet posted had its own DOI marked with version 1's, though the file did not name it, and read "Needs Sync" once posted. Works without a DOI, and a galley's alone: f-a15, f-ojs5. Code: notes p, r and f-ojs5.

<a id="fn-v13"></a>
**v13** — Live-probed 2026-12-30 on this version (Rule 29b; OPS6; OJS, OPS; `K5/k5.js`, parts `files`, `abstract`): a journal's article with two published versions gave one record, version 2's; a preprint one under "No" and one per posted version under "Yes", a version without a DOI left out. The title and subtitle stood once per stored language on a journal, French without a subtitle taking the English one, and in the preprint's language alone on a preprint server. An abstract typed as "Second one, line one", Shift+Enter, "line two" read "Second one, line oneline two" in the file, while two typed paragraphs stayed apart: `strip_tags()` in `ArticleCrossrefXmlFilter` and `PreprintCrossrefXmlFilter` drops the `<br>` and puts nothing in its place. The article's file carried its issue, its DOI included, with "Issues" unticked too. No reference list, no Crossmark data. Code: notes q52 and q54.

<a id="fn-v14"></a>
**v14** — Live-probed 2026-12-30 on this version (Rules 30, 32, 33 to 33b; Settings bullets 9, 10, 15; A4, A16, OJS19, OPS8; OJS with both agencies, OPS; `K5/k5.js`, parts `agency`, `deposit`, `runner`): the panel's sentences and buttons as in Rule 30, no "View Error" outside it. A stand-in's acceptance turned the DOI "Registered"; "View Record" then stood with Crossref and not with DataCite, and its window printed the link as code, with only "OK" to press. An answer that took the file and counted a failure (`failure_count` 1, status 200) gave "Error" without "View Error": `CrossrefExportPlugin::depositXML()` stores no message on that path; that Crossref answers so was not seen. The refused logins, the other refusals and the failed connections as in Rule 33. A deposit run by the job tool, at the end of one of the journal's or server's own pages and at the end of a site administration page kept its message each time. Code: notes m and q53.

<a id="fn-v15"></a>
**v15** — Live-probed 2026-12-30 on this version (Rules 31, 32; OJS, OMP, OPS; `K3/k3.js`, parts `versions`, `submitted`, `issues`): a "Registered" work whose new version was scheduled into a future issue stayed "Registered"; the new version published, "Needs Sync"; the newer of two published versions unpublished, still "Registered"; the last one unpublished and published again, "Needs Sync" both times. Under "Yes", version 2 posted over a "Registered" version 1: "Unregistered", and "Needs Sync" did not list the preprint. A "Registered" and a "Submitted" issue turned "Needs Sync" when unpublished and stayed so when published again. Code: note r.

<a id="fn-v16"></a>
**v16** — Live-probed 2026-12-30 on this version (Rules 34, 36, 37, 39 to 42, 44; A20, A21, OPS2; OJS, OMP, OPS; `K4/k4.js`, parts `arrive`, `off`, `notice`, `config`, `window`, `sched`, `tools`): with Crossref chosen and no publisher, ISSN or DOI the publish window listed no warning and the publish went through. An article with a registered DOI showed no Crossmark and no "Cited by", and its references stayed as typed after the tasks were run by hand. The journal's daily `DepositDois`, run by its name on a copy of the install, only queued the deposits: the DOI read "Unregistered" until the queue ran. A preprint server has no such task. Code: notes d, v and w.

<a id="fn-v17"></a>
**v17** — Live-probed 2026-12-30 on this version (Actors, readers; Rules 10, 43, 43a; OJS, OMP, OPS; `K2/k2.js`, parts `readers`, `chars`, `versions`): both versions' pages of an article and a book showed the current version's DOI, a preprint's each version its own, or no line. "DOIs" unticked, and the kind alone: the line stayed, and the DOI left the OAI record in the first case only. A DOI with "&" and "'" read as stored on a work's own line, one with "&" on a press's chapter and format lines, and each link opened the DOI as made; on an issue's page the link held `&amp;amp;` and `&amp;#039;`. Code: note w.

<a id="fn-v18"></a>
**v18** — Live-probed 2026-12-30 on this version (Rules 45 to 53; Settings bullet 14; OMP1, OMP2, OMP5, A10; OMP, OJS and OPS as controls; `K6/k6.js`, parts `rows`, `filerow`, `accept`, `publish`, `kinds`, `filters`, `pattern`, `versions`, `marks`): the rows in the order of Rule 45, none with a status; after "OK" in a format's "Edit", a change of its approval or availability, or its DOI given or cleared, the format stood first or last on both pages. A chapter added with its page after the publish got its DOI when the book was unpublished and published again. "Assign DOIs" with version 2 unpublished gave version 2's added chapter and format nothing and its file a DOI. A book without DOIs whose version 2 was made before "Assign DOIs" ended with two DOIs on the chapter, the format and the file, version 1's pages showing the first. With "Files" alone the book read "Unregistered" over "No Items" before and after "Mark DOIs Registered" marked version 2's file, and "Needs Sync" once version 2 was published. Code: notes z2, z3, z7, z8 and z9.

<a id="fn-v19"></a>
**v19** — Live-probed 2026-12-30 on this version (Rules 53, 54; OMP; `K6/k6.js`, part `readers`), signed out: version 1 with DOIs on "Tides" and "Reefs", version 2 with DOIs on "Tides" and "Shoals", all three with their page. Version 1's table of contents had a line for "Tides" and "Reefs", version 2's for "Tides" and "Shoals"; each chapter's own page opened on both versions with that version's DOI or no line. A format without a DOI showed none on either version. Code: note z11.

<a id="fn-v20"></a>
**v20** — Live-probed 2026-12-30 on this version (Side effects; the retired A23; OJS, OMP, OPS under "Yes" and "No"; `K2/k2.js`, part `log`): the lines as listed there, each under the name of whoever acted; no mail and no notification from any DOI action. On a press a publish or "Assign DOIs" that gave a file its DOI added the file's line, also when the book had its DOI. A galley given its DOI alone at a publish added none on a journal and a preprint server. Under "Yes" a change and a clearing of the preprint's own DOI each added one, a galley's none; under "No" neither did. Code: note r.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| DOIs "Setup" side tab | Settings › Distribution › "DOIs" › "Setup" (`management/settings/distribution#dois`) | AFFM-091 · SET-010 |
| DOIs "Registration" side tab, agency blocks | Settings › Distribution › "DOIs" › "Registration" | AFFM-092 · PLUG-009 · PLUG-011 |
| DOIs page | side menu "DOIs" (`{context}/dois`) | ROUTE-010 · ROUTE-036 · ROUTE-058 · ROUTE-075 · VUE-018 |
| DOIs page tabs | "Articles" / "Issues" {OJS}, "Monographs", "Preprints" | AFFM-148 · AFFU-211 · AFFU-212 |
| Prefix warning | top of the DOIs page | AFFU-210 |
| Search, bulk menu, select and expand all | the list's header | AFFM-149 · AFFM-150 · AFFU-213 · AFFU-214 · AFFU-215 · AFFU-216 |
| Export, mark, assign, deposit, "Deposit All" | "Bulk Actions", header button | AFFM-151 · AFFM-152 · AFFM-153 · AFFM-154 · AFFU-217 · AFFU-218 · AFFU-219 · AFFU-220 · AFFU-221 · AFFU-222 · AFFU-223 |
| Filters and the "DOI Statuses" window | the "Filters" column | AFFM-155 · AFFM-156 · AFFU-224 · AFFU-225 · AFFU-226 · AFFU-227 · AFFU-228 · VUE-096 |
| Paging | under the list | AFFU-229 |
| Item row, expanded view, edit and save | an item | AFFM-157 · AFFM-158 · AFFU-230 · AFFU-231 · AFFU-232 · AFFU-233 · AFFU-234 · AFFU-236 |
| "View all" versions window | an item's expanded view | AFFM-159 · AFFU-235 · AFFU-241 · AFFU-242 · VUE-095 |
| Agency panel, "View Record", "Deposit DOI(s)", "View Error" | an item's expanded view | AFFM-160 · AFFU-237 · AFFU-238 · AFFU-239 · AFFU-240 · AFFU-243 |
| Row kinds per app | the expanded table | AFFU-244 (OJS) · AFFU-245 (OMP: the monograph, chapter, format and file rows) · AFFU-246 (OPS) |
| DOI management API | `api/v1/dois` (list, one, add, edit, delete, assign, export, deposit, mark, `depositAll`, export download) | API-016 · API-052 (OJS issues) |
| DOI attach API | `api/v1/_dois/publications/{id}`, OJS `galleys`, `issues`, OPS `galleys`, OMP `chapters`, `publicationFormats`, `submissionFiles` | API-001 · API-050 · API-058 · API-063 |
| Registration save | `PUT api/v1/contexts/{id}/registrationAgency` | (the contexts API, cited) |
| Background deposits | queued jobs | JOB-008 · JOB-010 · JOB-030 (OJS) |
| Scheduled automatic deposit | daily task, OJS | JOB-045 |
| Tools pages of the agency plugins | Tools › "Import/Export" › "Crossref XML Export Plugin" / "DataCite Export/Registration Plugin" | PLUG-009 · PLUG-011 |

## Reference — code anchors

- Settings forms: `lib/pkp/classes/components/forms/context/PKPDoiSetupSettingsForm.php`, `PKPDoiRegistrationSettingsForm.php`; `ojs|omp|ops/classes/components/forms/context/DoiSetupSettingsForm.php`; `lib/ui-library/src/components/Form/context/DoiSetupSettingsForm.vue`, `DoiRegistrationSettingsForm.vue`; `lib/pkp/templates/management/distribution.tpl` (OPS `templates/management/distribution.tpl`)
- Validation and save: `lib/pkp/classes/services/PKPContextService.php` (`validate()`), `ojs|omp/classes/services/ContextService.php` (`validateContext()`), `lib/pkp/api/v1/contexts/PKPContextController.php` (`editDoiRegistrationAgencyPlugin()`), `lib/pkp/schemas/context.json`, app `schemas/context.json`, `lib/pkp/classes/context/Context.php` (`SETTING_*`, `isDoiTypeEnabled()`, `getConfiguredDoiAgency()`)
- DOIs page: `lib/pkp/pages/dois/PKPDoisHandler.php`, `ojs|omp|ops/pages/dois/DoisHandler.php`, `ojs|omp|ops/templates/management/dois.tpl`, `lib/pkp/classes/security/authorization/DoisEnabledPolicy.php`, `lib/pkp/classes/components/listPanels/PKPDoiListPanel.php`, app `classes/components/listPanels/DoiListPanel.php`
- Vue: `lib/ui-library/src/components/Container/DoiPage{OJS,OMP,OPS}.vue`; `components/ListPanel/doi/` (`DoiListPanel.vue`, `DoiListPanel{OJS,OMP,OPS}.vue`, `DoiListItem.vue`, `DoiItemVersionModal.vue`, `DoiStatusInfoModal.vue`, `DoiFailedActionDialogBody.vue`, `DoiItemViewErrorDialogBody.vue`, `DoiItemViewRegisteredMessageDialogBody.vue`); app `registry/uiLocaleKeysBackend.json`
- API: `lib/pkp/api/v1/dois/PKPDoiController.php`, `ojs|omp/api/v1/dois/DoiController.php`, `lib/pkp/api/v1/_dois/PKPBackendDoiController.php`, `ojs|omp|ops/api/v1/_dois/BackendDoiController.php`; `lib/pkp/api/v1/submissions/PKPSubmissionController.php` (`stageIds`, `hasDois`, `doiStatus`)
- Model: `lib/pkp/classes/doi/` (`Doi.php`, `Repository.php`, `DAO.php`, `Collector.php`, `DoiGenerator.php`, `RegistrationAgencySettings.php`, `exceptions/DoiException.php`), `ojs|omp|ops/classes/doi/Repository.php` (`getDoisForSubmission()`), `DAO.php` (`getAllDepositableSubmissionIds()`); `lib/pkp/schemas/doi.json`; `lib/pkp/classes/submission/Collector.php` and app copies (`addHasDoisFilterToQuery()`, `addDoiStatusFilterToQuery()`, `addFilterByAssociatedDoiIdsToQuery()`)
- Creation and versions: `lib/pkp/classes/observers/listeners/AssignDOIs.php`, `VersionDois.php`, `ops/classes/observers/listeners/AssignDOIsOnSubmission.php`; `lib/pkp/classes/publication/Repository.php` (`version()`, `publish()`, `unpublish()`), app `classes/publication/Repository.php` (`createDois()`, `version()`), `ojs/classes/issue/Repository.php` (`createDoi()`), `ojs/classes/controllers/grid/issues/IssueGridHandler.php` (`publishIssue()`, `unpublishIssue()`), `ojs/classes/plugins/PubIdPlugin.php` (`generateCustomPattern()`, `suffixHasIssuePattern()`)
- Jobs and tasks: `lib/pkp/jobs/doi/DepositSubmission.php`, `DepositContext.php`, `ojs/jobs/doi/DepositIssue.php`, `lib/pkp/classes/task/DepositDois.php`, `ojs/classes/scheduler/Scheduler.php`
- Agencies: `ojs/plugins/generic/crossref/` (`CrossrefPlugin.php`, `CrossrefExportPlugin.php`, `classes/CrossrefSettings.php`, `filter/ArticleCrossrefXmlFilter.php`, `templates/index.tpl`), `ops/plugins/generic/crossref/` (same names, `filter/PreprintCrossrefXmlFilter.php`), `ojs/plugins/generic/datacite/` (`DatacitePlugin.php`, `DataciteExportPlugin.php`, `classes/DataciteSettings.php`, `filter/DataciteXmlFilter.php`, `templates/index.tpl`); `ojs/classes/plugins/DOIPubIdExportPlugin.php`, `PubObjectsExportPlugin.php`; `lib/pkp/classes/plugins/IPKPDoiRegistrationAgency.php`
- Reader: `ojs/pages/article/ArticleHandler.php`, `ops/pages/preprint/PreprintHandler.php`, `omp/pages/catalog/CatalogBookHandler.php`; `templates/frontend/objects/article_details.tpl` and the OPS and OMP counterparts; OMP `templates/frontend/objects/monograph_full.tpl`, `chapter.tpl`
- A press's chapters and formats: OMP `classes/doi/Repository.php` (`mintChapterDoi()`, `mintPublicationFormatDoi()`, `getDoisForSubmission()`), `classes/submission/Repository.php` and `classes/publication/Repository.php` (`createDois()`, `version()`), `classes/submission/Collector.php`, `classes/plugins/PubIdPlugin.php` (`generateCustomPattern()`), `classes/monograph/Chapter.php` (`isPageEnabled()`), `classes/monograph/ChapterDAO.php` and `classes/publicationFormat/PublicationFormatDAO.php`, `classes/publication/maps/Schema.php`, `api/v1/_dois/BackendDoiController.php` (`editChapter()`, `editPublicationFormat()`), `api/v1/dois/DoiController.php`, `classes/services/ContextService.php` (`validateContext()`); ui-library `components/ListPanel/doi/DoiListPanelOMP.vue`
