---
name: languages-and-locales
status: verified
---

# Languages & locales

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

One installation can run its journals in many languages. The Site
Administrator decides which languages the installation carries at all
(installing them, and enabling or disabling each) and which one is the
site's primary language. Each journal's managers then choose, from the
languages the site has enabled, the ones the journal's pages can be read
in, the ones the journal's own texts are typed in and the journal's
primary language; and, from every language of the world, the ones authors
may write their submissions in and describe them in. Visitors and
signed-in users pick the language they read in, and the application
remembers the choice. This spec owns the two "Languages" screens (the
site's and the journal's), the ways of switching language, and what the
language of a page decides. What a second language
adds to one particular form, list or page belongs to the feature that owns
that screen; the pointers are under *Cross-feature interactions*. <sup>a</sup>

## Actors & permissions

Four words recur, each the name of a column on the journal's "Languages"
tab (Rule 7). An **interface language** ("UI") is a language the
journal's pages, public and editorial, can be read in. A **form language**
("Forms") is a language the journal's own texts are typed in: every field
marked per language takes a text in each. A **submission language**
("Submissions") is a language an author may write a submission in, and a
**metadata language** ("Metadata") is a language a submission's title,
abstract and other metadata can be entered in. The **primary language**
("Primary locale") is the journal's main language, and the site has one of
its own. On the test installs the site carries English and French
(Canada), both enabled, English primary. <sup>a</sup> <sup>f</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Install a language on the site** ("Install Locale" on Administration › "Site Settings" › "Site Setup" › "Languages"; Rule 2) | • Site Administrator alone; every other account never reaches Site Settings ([Site settings](U60-site-settings.md)) <sup>a</sup> <sup>b</sup> |
| **Enable or disable a site language; choose the site's primary language** ("Enable", "Primary locale" on the same list; Rules 3, 4) | • Site Administrator alone <sup>c</sup> <sup>d</sup> |
| **Remove a language from the site** (a row's "Remove"; Rule 5) | • Site Administrator, on every row but the site's primary language <sup>e</sup> |
| **Change a journal's "Website Languages" and "Submission Languages"** (Settings › Website › "Setup" › "Languages"; Rules 7–16) | • whoever opens the journal's Settings pages ([→ settings access](U07-journal-identity-and-about-pages.md#settings-access)): the Journal Manager, and the Editor and Production Editor while their role keeps "Permit changes to Settings"<br>• Site Administrator: on a journal, always; on a press's or a preprint server's Settings pages, only through a manager-level role held there, as the same link says<br>• Site Administrator, for any journal, press or preprint server: also from Administration › "Hosted Journals" › its "Settings wizard" (Rule 7)<br>• every other role: no Settings pages, as the same link says <sup>f</sup> <sup>td1</sup> |
| **"Reload defaults"** (a "Website Languages" row's arrow; Rule 13) | • Site Administrator alone, on a journal's own "Languages" tab and in its Settings wizard<br>• a Journal Manager, Editor or Production Editor who is not the Site Administrator: the rows carry no arrow, so nothing is offered ⚠ [A2](#a2) <sup>k</sup> |
| **Read the site in another language** (Rules 17–21) | • anyone, signed in or not: with the sidebar "Language" block where the journal has placed it (Rule 19), or through an address with the language in it (Rule 17)<br>• a signed-in user on the editorial screens: "Change Language" in the initials menu (Rule 20); a Reader, who has no Dashboard, finds it on Profile and on "Make a Submission" <sup>m</sup> <sup>n</sup> <sup>o</sup> |

## Fields & validation

Every list on these screens saves each change the moment it is made:
there is no "Save" button, and a notice at the top right confirms the
change. Actions on a row sit behind the arrow at the row's start, where
the row has one. <sup>f</sup>

**Administration › "Site Settings" › "Site Setup" › "Languages"**: a list
headed "Languages", one row per installed language. <sup>a</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Enable" | — | A tick box per row, ticked for an enabled language (Rule 3) <sup>a</sup> |
| "Locale" | — | The language's name in the interface language, a slash, and its name in itself, such as "French/français" ("anglais/English" in the French interface). A language the application has no names for, such as Montenegrin, is named in English on both sides: "Montenegrin/Montenegrin". A country or a script is added only when this list holds the same language twice ("French/français (Canada)" beside "French/français"; two scripts: the paragraphs after "Change Language" below). In some interface languages, such as Japanese, a code stands in place of every name (Rule 21d). An asterisk after the name refers to the line under the list, "Marked locales may be incomplete." [OMP1](#omp1) (Rule 6) <sup>a</sup> <sup>td2</sup> |
| "Code" | — | The language's code, such as "en" or "fr_CA" <sup>a</sup> |
| "Primary locale" | — | A radio button per row, grayed out on a language that is not enabled (Rule 4) <sup>a</sup> |
| "Install Locale" | — | Above the list; opens the window below (Rule 2) <sup>a</sup> |
| "Remove" | — | Behind a row's arrow, on every row but the primary language's (Rule 5) <sup>a</sup> |

**The "Install Locale" window**: under the heading "Available Locales",
the sentence "Select any additional locales to install support for in this
system. Locales must be installed before they can be used by hosted
journals. See the OJS documentation for information on adding support for
new languages." ("hosted presses" and "OMP" on a press, "hosted servers"
and "OPS" on a preprint server), then one tick box per language the
installation can carry and has not installed, labelled with its two names
and its code in brackets, such as "German/Deutsch (de)" ⚠ [A14](#a14), and the buttons
"Cancel" and "Save". When every language is installed the window reads
"No additional locales are available for installation." and offers no
"Save". <sup>b</sup>

**Settings › Website › "Setup" › "Languages"**: two lists, one above the
other. <sup>f</sup>

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| *"Website Languages"*: one row per language the site has enabled | | |
| "Locale" | — | The language's two names, with no asterisk. A country or a script is added only when this list holds the same language twice, so a name can be shorter here than on the site's list. In some interface languages a code stands in place of every name (Rule 21d) <sup>f</sup> <sup>a</sup> |
| "Code" | — | The language's code <sup>f</sup> |
| "Primary locale" | — | A radio button per row (Rule 11) <sup>f</sup> |
| "UI" | — | A tick box per row (Rule 9) <sup>f</sup> |
| "Forms" | — | A tick box per row (Rule 10) <sup>f</sup> |
| "Reload defaults" | — | Behind a row's arrow, which only the Site Administrator's rows carry (Rule 13) <sup>k</sup> |
| *"Submission Languages"*: one row per language added to it | | |
| "Locale" | — | The language's name in the interface language, a slash, and its name in itself, such as "French (Canada)/français (Canada)" <sup>l</sup> |
| "Code" | — | The language's code <sup>l</sup> |
| "Default" | — | A radio button per row (Rule 16) <sup>l</sup> |
| "Submissions" | — | A tick box per row (Rule 15) <sup>l</sup> |
| "Metadata" | — | A tick box per row (Rule 15) <sup>l</sup> |
| "Add/Remove Languages" | — | Above the list; opens the window below (Rule 14) <sup>l</sup> |

**The "Add/Remove Languages" window**: under the heading "Available
Locales", the sentence "Select submission and metadata languages.", then
one tick box per language of the world, labelled with its code and name,
such as "[ fr_CA ] French (Canada)", the languages already in the list
ticked, and the buttons "Cancel" and "Save". "Save" with no box ticked
shows the notice "At least one locale needs to be selected." at the top
right; the window stays open and nothing is saved. The window then shows
the journal's languages ticked again, so pressing "Save" a second time
saves the unchanged list with "Submission locales updated.". <sup>l</sup>

Either window can be left without saving. With no box changed it closes,
or is left, without a question. With a box changed, one ticked and
unticked again included: <sup>b</sup> <sup>l</sup>

- **"Close"** (the window's top-left arrow) and the **Escape key** ask
  "The data on this form has changed. Do you wish to continue without
  saving?". The question's "Cancel" keeps the window open; its "OK"
  closes it and nothing is installed or saved. <sup>b</sup> <sup>l</sup>
- **The window's own "Cancel" button** closes it at once, without asking,
  and nothing is installed or saved. <sup>b</sup> <sup>l</sup>
- **Opening another address in the browser** asks the browser's own
  question about leaving the page, and leaving saves nothing.
  <sup>b</sup> <sup>l</sup>

**The sidebar "Language" block** (on public pages): the heading
"Language" ("Langue" in French) and one link per interface language, each
named in its own language ("English", "français"), or in English when
the application lacks the language's own name ("Montenegrin", "Mongo").
Nothing on screen marks the language being read: both entries look alike
and both stay links (Rule 19). <sup>n</sup>

**"Change Language"** (the editorial header's initials menu): the heading
"Change Language" ("Changer la langue" in French) at the top of the menu
and one link per interface language, each named in its own language
("English", "français"; "Montenegrin" in English, as in the block), a
tick beside the language being read (Rule 20).
On Administration's own page and on "Hosted Journals" the links are the
site's languages, named the same way. On "Site Settings" they are named
in the language being read instead: "English", "French" in English,
"anglais", "français" in French ⚠ [A12](#a12). <sup>o</sup>
<sup>td2</sup>

Two scripts of one language are told apart on a list that carries both: a
language whose code names a script ("uz_Latn", "zh_Hans", "zh_Hant")
carries the script's name. <sup>a</sup>

- **The site's list**, with Uzbek and Uzbek (Latin) installed:
  "Uzbek/o‘zbek *" and "Uzbek (Latin)/o‘zbek (lotin) *"; with Chinese in
  simplified and in traditional characters: "Chinese (Simplified)/中文（简体） *"
  and "Chinese (Traditional)/中文（繁體） *". <sup>a</sup>
- **"Website Languages"**: the same names, without the asterisk. <sup>a</sup>
- **"Change Language"**, on a journal with the four of them ticked under
  "UI": "o‘zbek", "o‘zbek (lotin)", "中文（简体）", "中文（繁體）". <sup>a</sup>
- **The sidebar "Language" block**: as "Change Language": "o‘zbek",
  "o‘zbek (lotin)" on a journal with the two Uzbek scripts ticked under
  "UI". <sup>a</sup>

A list that carries one script without the other gives it the plain name:

- **Uzbek (Latin) installed, Uzbek not**: "Uzbek/o‘zbek" on the site's
  list (with the asterisk) and on "Website Languages", although "Install
  Locale" offers it as "Uzbek (Latin)/o‘zbek (lotin) (uz_Latn)". When
  Uzbek has just been removed, the other row takes the plain name once
  the page is reloaded. <sup>a</sup>
- **Both installed, Uzbek disabled**: the site's list keeps "Uzbek
  (Latin)/o‘zbek (lotin) *", and "Website Languages" reads
  "Uzbek/o‘zbek". <sup>a</sup>
- **Both enabled, Uzbek (Latin) alone ticked under "UI"**: both lists name
  the script, and "Change Language" and the "Language" block read
  "o‘zbek". <sup>a</sup>

## Rules & state

**The site's languages**

1. <a id="site-languages"></a>**Where, and what the words mean.**
   Administration › "Site Settings" › "Site Setup" › "Languages" lists
   every language the installation has **installed** (it carries the
   language's texts). A language that is also **enabled** is the only
   kind a journal's pages and its own texts, and the site's, can use: it
   appears on every journal's "Website Languages" list (Rule 8), the
   site's own pages can be read in it (Rules 17–20), the site's
   per-language fields take a text in it
   ([Site settings](U60-site-settings.md)) and "Working Languages" on the
   profile lists it ([User profile](U03-user-profile.md), its Rule 7). A
   journal's submission and metadata languages can be any language of the
   world (Rule 14), until a change on this list unticks the ones the site
   has not enabled (Rule 3c). <sup>a</sup>
2. **Installing.** "Install Locale" opens the window of Fields. Ticking
   one or more languages and pressing "Save" closes it with the notice
   "All selected locale(s) installed and activated.": each language joins
   the list, installed and enabled, and appears on every journal's
   "Website Languages" list with "UI" and "Forms" unticked (Side effects).
   Pressing "Save" with no box ticked shows the same notice and adds
   nothing. <sup>b</sup>
3. **Enabling and disabling.** Ticking "Enable" enables the language at
   once ("Locale enabled."), with no question. Unticking it asks, in a
   window titled "Disable", "Are you sure you want to disable this
   locale? This may affect any hosted journals currently using the
   locale." ("hosted presses", "hosted servers"), with "OK" and "Cancel";
   "OK" shows "Locale disabled." In this question and in those of Rules 4
   and 5, "Cancel" closes the window and leaves the list as it was.
   <sup>c</sup>
   - 3a. A disabled language leaves every journal. Its row leaves the
     journal's "Website Languages" list, with its "UI" and "Forms" ticks.
     Its row on "Submission Languages", if it has one, stays, with
     "Submissions" and "Metadata" unticked; a "Default" radio stays where
     it was (Rule 3c). A journal whose primary language it was takes the
     site's primary language. Enabling it again brings the "Website
     Languages" row back with its boxes unticked; the journals' earlier
     ticks do not return.
   - 3b. The site's primary language cannot be disabled: after the
     question, the notice "This locale is the primary language of the
     site. You can't disable it until you choose another primary locale."
     shows and the box stays ticked.
   - 3c. Every change on this list (an install, an enable, a disable, a
     removal) also unticks, on every journal, the "Submissions" and
     "Metadata" boxes of each submission language the site has not
     enabled ⚠ [A1](#a1). As the entry says, a journal still accepting
     two or more languages can then ask its authors for none, and a
     submission's "Title & Abstract" can lose the buttons of its other
     languages. <sup>td3</sup>
4. **The site's primary language.** Pressing "Primary locale" on another
   enabled row asks, in a window titled "Primary locale", "Are you sure
   you want to change the site primary locale? Users' names, which are
   required in the site's primary locale, will be copied from the
   existing primary locale where they are missing." with "OK" and
   "Cancel". "OK" shows "{language} defined as primary locale.", the
   language by its two names ("German/Deutsch defined as primary
   locale."). The site's own pages then open in it for a visitor who has
   made no choice and whose browser prefers none of the site's languages
   (Rule 18), and account names are copied into it (Side effects). A
   journal that has no name in it can be listed on the site's home in
   another language than its own primary one ⚠ [A10](#a10). <sup>d</sup>
5. **Removing.** A row's "Remove" asks, in a window titled "Remove", "Are
   you sure you want to uninstall this locale? This may affect any hosted
   journals currently using the locale." ("hosted presses", "hosted
   servers") with "OK" and "Cancel". "OK" shows "{language} locale
   uninstalled." ("German/Deutsch locale uninstalled."), the row leaves
   the list, every journal loses the language as in Rule 3a, and the
   language's email texts are deleted (Side effects). "Install Locale"
   offers it again. The primary language's row has no arrow, so no
   "Remove". <sup>e</sup>
6. **Incomplete translations.** The asterisk of Fields marks a language
   whose translation covers less than about nine in ten of the
   application's texts. Besides English, about thirty languages on a
   journal, about twenty on a press and nine on a preprint server are
   complete enough to carry none: German on all three, French (Canada)
   on a journal only. Nothing else changes: a marked language can be
   installed, enabled and used like any other, and the texts any
   language lacks, marked or not, show as Rule 21a says. <sup>a</sup>
   <sup>td4</sup>

**A journal's languages**

7. <a id="journal-languages"></a>**Where.** Settings › Website › "Setup"
   › "Languages" holds the journal's two lists, "Website Languages" and
   then "Submission Languages" (Fields). The Site Administrator reaches
   the same two lists for any journal from Administration › "Hosted
   Journals" › the journal's row arrow › "Settings wizard", on the page
   "Settings Wizard", tab "Journal Settings" ("Setup" on a press, "Server
   Settings" on a preprint server), side tab "Languages"; Rules 8–16 hold
   there alike. Each change shows "Locale settings saved." unless its rule
   names another notice. <sup>f</sup>
   - 7a. **Two changes at once.** A "Forms" tick takes about half a
     second to save, sometimes nearly a second, and a "Submissions" tick
     of a language not yet under "Metadata" up to a second. When a second
     manager, or the same one in a second tab, saves another change to
     the same journal in that time, one of the two can be lost, while
     both notices show ⚠ [A16](#a16). <sup>[f-a16](#fn-a16)</sup>
8. **What a journal starts with.** The "Website Languages" list has a row
   for each language the site has enabled. A new journal starts with the
   languages ticked on the Hosted Journals create form under "UI" (every
   site language when the site has only one, since the form then asks
   nothing ⚠ [A7](#a7)), its primary language alone under "Forms", and its
   primary language alone on "Submission Languages", ticked under
   "Default", "Submissions" and "Metadata". The seeded journal has English
   and French under "UI", English alone under "Forms" and under
   "Submissions". <sup>g</sup>
   - 8a. A language ticked under "UI" when the journal is created also
     gets its default texts of Rule 10a at once. With French, a French
     reader sees the French "Privacy Statement" and "Author Guidelines"
     and, on a journal and a press, "For Readers", "For Authors" and "For
     Librarians"; a preprint server has no such three pages
     ([Journal identity & about pages](U07-journal-identity-and-about-pages.md#ops1),
     its OPS1). On a press and a preprint server some of the texts are
     internal names ([A8](#a8)). The Settings pages offer no French box
     for any of them until French is ticked under "Forms". A language
     ticked under "UI" later brings no texts: its reader sees the primary
     language's (Rule 10). <sup>g</sup>
     <sup>td5</sup>
9. <a id="interface-languages"></a>**"UI".** The ticked languages are the
   journal's interface languages. With one, nothing on the journal offers
   a choice of language. With two or more, the sidebar block lists them
   (Rule 19), so does "Change Language" (Rule 20), every address of the
   journal carries the language (Rule 17), and every public page links
   its versions in the other languages
   ([Search-engine metadata & analytics](U20-search-engine-metadata-and-analytics.md),
   its Rule 8). Unticking a language takes it out of all of these; a
   reader who was reading in it gets the language Rule 18 picks next.
   <sup>h</sup>
10. <a id="form-languages"></a>**"Forms".** The ticked languages are the
    journal's form languages. Each one gives every per-language field of
    the journal's forms a box in that language: the Settings pages show
    it behind the language buttons
    [Journal identity & about pages](U07-journal-identity-and-about-pages.md)
    describes under its Fields, and the older windows (a section, a
    navigation item) show the primary language's box, with the other
    languages' under it while the cursor is in the field; which fields
    are per language is each screen's own feature's. A public page shows a text
    in the language the visitor reads in, and the primary language's text
    where that language's box is empty (the same spec's Rule 11). "Forms"
    does not depend on "UI": a language can be a form language without
    being an interface language, although the default email texts wait
    for both (Side effects). <sup>i</sup> <sup>td6</sup>
    - 10a. Ticking a language under "Forms" fills that language's box of
      each journal text the application ships a default for with the
      default text in that language, where the box is still empty:
      "Privacy Statement", "Author Guidelines", the submission checklist,
      the submission wizard's help texts and, on a journal and a press,
      "For Readers", "For Authors" and "For Librarians" (a preprint
      server has no box for these three,
      [Journal identity & about pages](U07-journal-identity-and-about-pages.md#ops1),
      its OPS1). A box that already holds a text keeps it; "Reload
      defaults" is the one action that replaces texts (Rule 13). <sup>i</sup>
      - On a press and a preprint server the French "Author Guidelines"
        and checklist, and on a preprint server the French "Privacy
        Statement" too, arrive as internal names ⚠ [A8](#a8).
      - The French "Before you begin" text, which authors read on "Make a
        Submission", arrives with a gap where the journal's name belongs
        ⚠ [A22](#a22).
    - 10b. The tick shows at once, and the other tabs of the Settings
      page gain the new language's button without a reload. Until the
      page is reloaded, or the form they are on is saved, the boxes the
      tick has just filled are empty there, and the globe icon at each
      box says "1/2 languages completed" when the pointer rests on it.
      After a reload they hold the default texts of Rule 10a. Pressing
      "Save" on "Privacy Statement" or "Information" with the new
      language's boxes still empty does not erase those texts: on
      "Privacy Statement" they show in the boxes at once, and the icon
      says "2/2 languages completed". Texts the journal already held in
      that language (French ticked when the journal was created, Rule 8a)
      show as soon as the language is ticked, with "2/2 languages
      completed" too. Each such tick makes the page's script fail five
      times ⚠ [A5](#a5). <sup>i</sup>
      <sup>td7</sup>
11. **"Primary locale".** Pressing the radio button of another row makes
    that language the journal's primary language at once, with no
    question, and ticks its "UI" and "Forms" boxes. From then on the
    journal's required per-language fields need a text in it, a text
    missing in the reader's language falls back to it (Rule 10), and a
    visitor who has made no choice, and whose browser prefers none of the
    journal's interface languages, reads the journal in it (Rule 18).
    Unlike a "Forms" tick, it fills none of Rule 10a's texts in a
    language that was not a form language: its "Privacy Statement" box
    and the other default texts stay empty until someone types them or
    uses "Reload defaults". The other tabs of the open Settings page offer
    the new language only after a reload, where a "Forms" tick adds it at
    once (Rule 10b). On a journal that had English alone, "Privacy
    Statement" has no language button until then; after the reload it has
    an "English" button beside the name "French". <sup>j</sup>
12. **The primary language keeps its boxes.** Unticking "UI" or "Forms" on
    the primary language's row is refused with the browser's alert "The
    language setting could not be saved. All options need to be enabled."
    and the box stays ticked. <sup>j</sup>
13. **"Reload defaults".** Behind a "Website Languages" row's arrow (Actors
    row 5), it asks, in a window titled "Reload defaults", "This will
    replace any locale-specific journal settings you had for this locale"
    ("press settings", "server settings") with "OK" and "Cancel". "OK"
    puts the default texts of Rule 10a back in that language, replacing
    what those boxes held, and shows "{language} locale reloaded for
    {journal name}.", the language as on the list ("English/English
    locale reloaded for …"); "Cancel" changes nothing. Until the page is
    reloaded its other tabs still show the replaced texts, and saving one
    of them stores those again ⚠ [A23](#a23). <sup>k</sup>

**A journal's submission languages**

14. <a id="submission-languages"></a>**The list and its window.**
    "Submission Languages" lists the languages added through "Add/Remove
    Languages", which offers every language of the world, not only the
    site's. In the window, a newly ticked language joins the list with
    "Submissions" and "Metadata" unticked, and an unticked one leaves it.
    When the "Default" language is unticked, the first by code of the
    languages ticked at "Save" becomes the "Default", with both its boxes
    ticked, even one newly ticked in the same window. "Save" closes the
    window with "Submission locales updated.". <sup>l</sup>
15. **"Submissions" and "Metadata".** The languages ticked under
    "Submissions" are the ones an author may write a submission in: with
    two or more, the submission wizard asks for the "Submission Language"
    ([Submission wizard](U21-submission-wizard.md), its Rules 4 and 11).
    The languages ticked under "Metadata" are the ones a submission's
    metadata can be entered in besides its own
    ([Publication metadata](U40-publication-metadata.md), its Rule 3). The
    columns move together in one direction: <sup>l</sup>
    - 15a. Ticking "Submissions" also ticks "Metadata" for that language.
      When "Metadata" was not ticked yet, the language's default texts
      fill its empty boxes as by Rule 10a. Ticking "Metadata" alone fills
      none of them.
    - 15b. Unticking "Metadata" also unticks "Submissions"; unticking
      "Submissions" leaves "Metadata" ticked.
    - 15c. The "Default" language's two boxes cannot be unticked: the
      browser's alert of Rule 12 says so and the box stays ticked.
16. **"Default".** Pressing the radio button of another row makes that
    language the default submission language and ticks its "Submissions"
    and "Metadata" boxes; unlike a "Submissions" tick (Rule 15a), it fills
    in none of the language's default texts. A new submission takes the
    default language whenever nobody chooses one, which on screen is the
    case whenever the journal has a single submission language.
    <sup>l</sup>

**Reading in a language**

17. <a id="language-addresses"></a>**Addresses carry the language.** On a
    journal with two or more interface languages every address of the
    journal, public and editorial, carries the language's code after the
    journal's path, such as "…/{journal}/fr_CA/about"; the site's
    own pages do the same with the site's languages. <sup>m</sup>
    - 17a. An address without a language forwards to the same page in the
      language Rule 18 picks.
    - 17b. Opening an address with another language switches the whole
      visit: the pages opened after it are in that language too.
    - 17c. An address with a language the journal does not offer as an
      interface language, such as "de", forwards to the same page in the
      language Rule 18 picks. A segment that is not a language code the
      application knows, such as "fr_FR" or "xx", is read as part of the
      page's address and shows a page headed "404 Not Found".
    - 17d. On a journal with one interface language the addresses carry no
      language, and an address with one forwards to the same page without
      it. Such an address, with the journal's own language ("…/en/about")
      or another ("…/fr_CA/about", "…/de/about"), also switches the whole
      visit to the journal's one language: another journal of the site
      that offers that language, opened after it with no language in its
      address, opens in it, not in one chosen there before.
18. **Which language a page opens in.** In order: the language in the
    address; the language this browser last chose on the site, which is
    kept across signing out and in and on a later visit; the browser's
    preferred language when the journal offers it; the journal's primary
    language (on the site's own pages, the site's). A remembered language
    the journal does not offer, such as one chosen on another journal, is
    passed over. On a journal with one interface language the page then
    opens in that one language ⚠ [A19](#a19). On a journal with two or
    more it opens in the journal's primary language, whatever the
    browser prefers ⚠ [A20](#a20).
    <sup>m</sup>
19. <a id="language-block"></a>**The sidebar "Language" block.** Where the
    journal has placed "Language Toggle Block" in its sidebar (Settings
    bullet 1) and has two or more interface languages, every public page
    that has a sidebar shows the block of Fields; with one it shows
    nothing. The "404 Not Found" page and the pages that show a file have
    no sidebar
    ([Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md),
    its Rule 15d). Choosing a language reopens the page the visitor was
    on, in that language ⚠ [A3](#a3). Placed in the site's sidebar, the block lists the site's
    languages on the site's own pages. <sup>n</sup>
20. <a id="change-language"></a>**"Change Language".** On the editorial
    screens of a journal with two or more interface languages, the
    initials menu opens with "Change Language" (on Administration, with
    the site's languages); with one there is no such heading. Choosing a
    language reopens the same screen in that language, except as Rules
    20a to 20d say. A Reader signs in onto the journal's public home,
    which has no initials menu; Profile and "Make a Submission" (About ›
    "Submissions" › "Make a new submission") have one, with "Change
    Language". <sup>o</sup>
    - 20a. On Settings › Website the address ends, a moment after each
      press, with the tab last pressed, and a language chosen there
      reopens the page as a reload of that address does. After "Setup"
      is pressed the address ends "#setup", and the page reopens on
      "Setup" at its first side tab: "Information" on a journal or
      press, "Languages" on a preprint server. After a side tab such
      as "Languages" is pressed it ends "#languages", which the page
      does not restore: it reopens on its first tab, "Appearance" ›
      "Theme", as it also does when the choice is made before the
      address shows a tab.
    - 20b. A language chosen on Settings › Website while a change on the
      page is still unsaved reopens the page without asking, and the
      change is gone: "Noto Serif" picked under "Typography" on
      "Appearance" › "Theme" and not saved is unpicked again, as
      choosing the first language back shows. <sup>o</sup>
    - 20c. On the Dashboard only the view is kept: an open submission
      closes and a search is cleared ⚠ [A24](#a24). In the submission
      wizard the same submission reopens at its first step, "Details".
      <sup>o</sup>
    - 20d. On a journal whose own address leaves out "/index.php/{path}"
      (Settings bullet 6) it opens the site's home page instead, or the
      journal's on a site with one journal ⚠ [A21](#a21).
      <sup>[f-a21](#fn-a21)</sup>
21. <a id="what-follows"></a>**What follows the reading language.** Every
    text the application itself prints, on public and editorial screens
    alike, is in the language being read, as are the journal's own texts
    of Rule 10. The names in the header menu are such texts: in a language
    ticked under "UI" and not under "Forms" they stay in the primary
    language
    ([Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md),
    its Rule 12). A web feed, an OAI request and the sitemap follow the
    language they are read in
    ([Web feeds](U18-web-feeds.md), its Rule 10;
    [OAI-PMH](U19-oai-pmh.md), its Rule 19;
    [Search-engine metadata & analytics](U20-search-engine-metadata-and-analytics.md),
    its Rule 4). <sup>p</sup>
    - 21a. A text the language's translation lacks shows as its internal
      name between two pairs of hash signs: in French, "Save" in the
      "Add/Remove Languages" window shows the notice
      "##notification.submissionLocales##". It does not fall back to the
      primary language or to English: that is the product's design, which
      leaves an English stand-in to a plugin. Links inside such a text are
      lost with it: signed in, a press's French "Submissions" page, headed
      "Soumissions", reads "##about.onlineSubmissions.submissionActions##"
      where the English page has the links "Make a new submission" and
      "view your pending submissions" (*Submission intake
      configuration*). <sup>p</sup> <sup>td8</sup>
    - 21b. In a language written from right to left, such as Arabic, the
      pages run from right to left, public and editorial alike. The
      exception is the pages that show a file: an article's PDF and HTML
      reader pages, an issue's PDF reader page, a preprint's PDF reader
      page and a book's PDF and HTML view pages stay left to right, the
      return arrow at the left and "تنزيل" ("Download") at the right,
      while the page their arrow returns to runs right to left
      ([Article landing page & reading](U13-article-landing-page-and-reading.md#a19),
      its A19). <sup>q</sup>
      - Three pages run right to left but scroll sideways into about 2000
        pixels of empty page: on a journal or a preprint server, the
        Search page and, in a window 768 px wide or wider, a category's
        page; and the site's home page, with its list of journals,
        presses or servers ([Categories](U16-categories.md#a29), its A29).
      - On the Settings forms a box for one language's text runs in the
        direction of the page, not of its own language ⚠ [A25](#a25).
    - 21c. Many texts hold a place the application fills with a value: a
      date, a name, a number. Where a translation mistypes that place, the
      text shows it as a code and the value is nowhere in the text: in the
      Indonesian interface two of a "Custom Page"'s tags, in the "Insert
      Tag" menu and in the "Content" box they are put into, end with
      `("{$value"})` where English shows the support contact's phone and
      email ⚠ [A18](#a18). <sup>[f-a18](#fn-a18)</sup> <sup>td9</sup>
    - 21d. The lists' language names can be lost as in Rule 21a, because
      two such texts put each name together. In Japanese, Uzbek, Mongo
      and some other interface languages every "Locale" on the site's
      "Languages" list and on "Website Languages" reads
      "##common.withForwardSlash##", or "##common.withParenthesis##" for
      French (Canada) beside French; only the "Code" column tells the
      rows apart. "Submission Languages" on the same tab still names its
      languages ("英語/English" in Japanese). "Change Language", the
      "Language" block and the language buttons of Settings › Journal
      keep the names too, but for French (Canada) beside French, which
      reads "##common.withParenthesis##". <sup>p</sup> <sup>td2</sup>

## Side effects

- **A language installed (Rule 2)**: the application's default email
  texts in that language are added. A journal's "Edit Template" window
  shows them in that language's boxes once the language is both a form
  and an interface language of the journal
  ([Emails management](U56-emails-management.md), its Rule 20). A form
  language that is not an interface language gets the language's button
  with its "Name", "Subject" and "Body" boxes empty ⚠ [A13](#a13). The
  globe icon on each box then says "1/2 languages completed" when no
  further language is ticked under "UI", and counts too many when one is
  ⚠ [A26](#a26). Every journal's language lists are saved again (Rule
  3c). <sup>r</sup> <sup>td10</sup>
- **A language removed (Rule 5)**: every journal's email texts in that
  language are deleted, the ones a manager edited included; installing
  the language again brings back the application's defaults only.
  <sup>r</sup>
- **A language enabled or disabled (Rule 3)**: every journal's language
  lists are saved again, which unticks the boxes of Rules 3a and 3c.
  <sup>c</sup>
- **The site's primary language changed (Rule 4)**: every account whose
  given name, family name or preferred public name is empty in the new
  primary language gets the one of the former primary language copied
  in. <sup>d</sup>
- **A language ticked under "Forms", "Submissions" ticked for a language
  not yet under "Metadata", or "Reload defaults" (Rules 10a, 13, 15a)**:
  the default texts of Rule 10a, in the empty boxes (with "Reload
  defaults", in every box); and the application's default email texts
  in that language, which every journal of the site shares, are written
  again. When the same language is ticked or reloaded on two journals at the
  same moment, or ticked under "Forms" and under "Submissions" on one
  journal, one of the two can fail without a word ⚠ [A6](#a6).
  <sup>r</sup> <sup>td5</sup>

## Settings that modify behavior

1. **"Language Toggle Block" in "Sidebar"** (Settings › Website ›
   "Appearance" › "Setup"; [Appearance & theming](U10-appearance-and-theming.md),
   its Rules 23–24). Default: not placed on a new journal. Placed, with
   two or more interface languages: the block of Rule 19 on every public
   page that has a sidebar. <sup>t</sup>
2. **The "Language Toggle Block" plugin** (Settings › Website ›
   "Plugins" › "Installed Plugins"; *Plugins management*). Default:
   enabled. Disabled: the block leaves "Sidebar" and every page (the same
   spec's Rule 25). <sup>t</sup>
3. **The site's "Sidebar"** (Administration › "Site Settings" ›
   "Appearance" › "Setup"; [Site settings](U60-site-settings.md)).
   Default: nothing placed. "Language Toggle Block" placed: the block
   lists the site's languages on the site's own pages (Rule 19). <sup>t</sup>
4. **"Permit changes to Settings"** (Settings › Users & Roles › "Roles" › a
   role's "Edit"; [Roles configuration](U54-roles-configuration.md)).
   Default: ticked on the manager-level roles a new journal comes with
   (for Journal Manager ticked and grayed out); unticked in "Create New
   Role", at every level. Unticked: the role loses the journal's
   "Languages" tab with the rest of the Settings pages (Actors row 4).
   <sup>f</sup>
5. **The browser's preferred language** (the visitor's own browser, not
   the application). Its first language the journal offers decides the
   language of a first visit (Rule 18), a regional form counting as its
   language ("en-US" opens English); a language the journal does not
   offer changes nothing. <sup>m</sup>
6. **The journal's own address** (the line `base_url[{path}]` of the
   configuration file, `config.inc.php`; no screen shows it). Default:
   none, the journal being at the site's address followed by
   "/index.php/{path}". Set to an address of that same form, it changes
   nothing for "Change Language"; set to a host of the journal's own, or
   to a path without "/index.php/", it makes "Change Language" open a
   home page (Rule 20d). <sup>[f-a21](#fn-a21)</sup>

## Cross-feature interactions

- [Site settings](U60-site-settings.md) owns the page whose "Languages"
  side tab this spec describes, who opens it, and what its per-language
  fields do with the site's languages.
- [Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)
  owns who opens a journal's Settings pages, the language buttons of the
  Settings forms, and the rule that a page shows the reader's language
  and falls back to the primary one (its Rule 11); every other screen
  with per-language fields states its own instance
  ([Appearance & theming](U10-appearance-and-theming.md),
  [Custom pages & blocks](U09-custom-pages-and-blocks.md),
  [Highlights](U11-highlights.md), [Announcements](U12-announcements.md),
  [Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md),
  [Roles configuration](U54-roles-configuration.md),
  [Emails management](U56-emails-management.md),
  [Review setup & review forms](U29-review-setup-and-review-forms.md),
  [Reviewer suggestions](U31-reviewer-suggestions.md),
  [Editorial decision recording](U34-editorial-decision-recording.md)).
  This spec owns only that a form language adds the boxes (Rule 10).
- [Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md)
  owns the initials menu and its other entries (its Rule 28); this spec
  owns its "Change Language" part (Rule 20).
- [Appearance & theming](U10-appearance-and-theming.md) owns "Sidebar",
  where the block is placed and in what order, and the Settings wizard's
  "Appearance" tab (its Rule 34); *Hosted journals (site admin)* owns the
  create form's "Languages" and "Primary locale" and the rest of the
  wizard. This spec owns the block's content and the wizard's
  "Languages" side tab.
- [Submission wizard](U21-submission-wizard.md) owns the "Submission
  Language" choice; [Publication metadata](U40-publication-metadata.md)
  owns the metadata language bar and changing a submission's language;
  [Galleys](U46-galleys.md) owns a galley's "Language" list, fed by the
  submission languages.
- [Web feeds](U18-web-feeds.md), [OAI-PMH](U19-oai-pmh.md) and
  [Search-engine metadata & analytics](U20-search-engine-metadata-and-analytics.md)
  own what their output looks like in each language (Rule 21).
- [Users management](U53-users-management.md) (its Rule 25),
  [Tasks & discussions](U37-tasks-and-discussions.md) (its Rule 23) and
  [Contributors & affiliations](U41-contributors-and-affiliations.md)
  (its Rule 14a) own their screens' untranslated French texts; the
  general rule is Rule 21a.
- [User profile](U03-user-profile.md) owns "Working Languages", which
  lists the site's languages (Rule 1).
- [Emails management](U56-emails-management.md) owns the email texts per
  language that the site's installs and removals add and delete (Side
  effects).

## Canonical scenarios

Scenarios 1 to 3 change the site's languages, which the whole install
shares, so they run one at a time as the Site Administrator (a ready
account) and put back what they changed; scenarios 4 to 8 run on scratch
journals with throwaway accounts, and scenario 9 reads the seeded journal
as it stands. <sup>s</sup>

1. **Installing and removing a site language**

   Given: Site Administrator, on the site as installed (English and
   French (Canada), both enabled, English the primary language), hosting
   a scratch journal whose Journal Manager is signed in in a second
   browser.

   - **Administration's "Change Language"**: open Administration: the
     initials menu opens with "Change Language" and the links "English"
     and "français", a tick beside "English". Choose "français":
     Administration reopens in French, and the menu reads "Changer la
     langue", "English", "français", the tick beside "français". Choose
     "English": it reopens in English (Fields; Rule 20).
   - **The site's list**: open "Site Settings" › "Site Setup" ›
     "Languages": a list headed "Languages" with the columns "Enable",
     "Locale", "Code" and "Primary locale". The row "English/English",
     ticked under "Enable" and selected under "Primary locale", has no
     arrow at its start. The row "French/français", code "fr_CA", is
     ticked under "Enable", and its arrow offers "Remove"; on a press and
     a preprint server it carries an asterisk after its name, on a journal
     none. Under the list: "Marked locales may be incomplete."
     [OMP1](#omp1) (Fields; Rules 5, 6).
   - **"Install Locale" left unsaved**: press "Install Locale": a window
     with the heading "Available Locales", the sentence "Select any
     additional locales to install support for in this system. Locales
     must be installed before they can be used by hosted journals. See
     the OJS documentation for information on adding support for new
     languages." ("hosted presses" and "OMP" on a press, "hosted servers"
     and "OPS" on a preprint server), one tick box per language not yet
     installed, such as "German/Deutsch (de)", none for English or French
     (Canada), and the buttons "Cancel" and "Save". Tick
     "German/Deutsch (de)" and press the window's "Close": it asks "The
     data on this form has changed. Do you wish to continue without
     saving?". Answer "Cancel": the window stays open. Press "Close"
     again and answer "OK": the window closes and the list is as it was.
     Press "Install Locale" again, tick "German/Deutsch (de)" and press
     the window's own "Cancel" button: it closes at once, without asking,
     and the list is as it was (Fields).
   - **"Save" with nothing ticked**: press "Install Locale" again and
     "Save" with no box ticked: "All selected locale(s) installed and
     activated.", and the list is unchanged (Rule 2).
   - **German installed**: press "Install Locale", tick
     "German/Deutsch (de)" and press "Save": the window closes with "All
     selected locale(s) installed and activated.", and the list gains the
     row "German/Deutsch", code "de", ticked under "Enable", not selected
     under "Primary locale", with no asterisk after its name (Rules 2, 6).
   - **The journal's list**: the Journal Manager opens Settings › Website
     › "Setup" › "Languages": "Website Languages" has a row
     "German/Deutsch" with "UI" and "Forms" unticked (Rule 2).
   - **The German email texts**: the Journal Manager ticks "Forms" on the
     German row: "Locale settings saved.". On Settings › Workflow ›
     "Emails", the "Edit Template" window of the default template of
     "Submission Confirmation" ("Submission Acknowledgement (Pending
     Moderation)" on a preprint server), opened as
     [Emails management](U56-emails-management.md) scenario 5 opens one,
     has a "German" button. Press it: the German "Subject" and "Body"
     are empty, German not being an interface language [A13](#a13).
     Type Unser Text. in the German "Body" and press "Save": "Saved"
     (Side effects; the same spec's Rule 20).
   - **"Cancel" on "Remove"**: on the site's list, press the German
     row's arrow and "Remove": a window titled "Remove" asks "Are you
     sure you want to uninstall this locale? This may affect any hosted
     journals currently using the locale." ("hosted presses", "hosted
     servers"), with "OK" and "Cancel". Press "Cancel": the window closes
     and the row stays (Rules 3, 5).
   - **German removed**: press "Remove" again and "OK": "German/Deutsch
     locale uninstalled.", and the row leaves the list. The Journal
     Manager reloads Settings › Website and opens "Setup" › "Languages":
     "Website Languages" has no German row (Rules 3a, 5).
   - **German installed again**: press "Install Locale": it offers
     "German/Deutsch (de)" again. Tick it and press "Save": "All selected
     locale(s) installed and activated.". The Journal Manager's "Website
     Languages", reloaded, has the German row with "UI" and "Forms"
     unticked. The Journal Manager ticks "Forms" and opens the template
     again: its German "Body" no longer reads Unser Text.; it is empty
     again [A13](#a13), and the English "Body" is the application's
     default text (Rules 2, 5; Side effects).
   - **Control**: press "Install Locale" once more: the window offers no
     "German/Deutsch (de)", German being installed. Press "Cancel"
     (Fields). <sup>s</sup>

2. **Disabling and enabling a site language**

   Given: Site Administrator, also a Journal Manager of the first of two
   scratch journals, on a site with German, Uzbek, Uzbek (Latin), Chinese
   (Simplified), Chinese (Traditional) and Montenegrin enabled beside
   English and French (Canada); the first journal with English and German
   ticked under "UI" and "Forms" and on "Submission Languages" under
   "Submissions" and "Metadata", the Uzbek and Chinese languages and
   Montenegrin ticked under "UI" alone, and "Language Toggle Block" placed
   in its "Sidebar"; the second with German its primary language.

   - **The Settings wizard**: open Administration › "Hosted Journals",
     press the first journal's row arrow and "Settings wizard"; on the
     page "Settings Wizard", open the tab "Journal Settings" ("Setup" on
     a press, "Server Settings" on a preprint server) and its side tab
     "Languages": "Website Languages" lists German ticked under "UI" and
     "Forms", and "Submission Languages" lists German ticked under
     "Submissions" and "Metadata" (Rule 7).
   - **"Cancel" on "Disable"**: open Administration › "Site Settings" ›
     "Site Setup" › "Languages" and untick German's "Enable": a window
     titled "Disable" asks "Are you sure you want to disable this locale?
     This may affect any hosted journals currently using the locale."
     ("hosted presses", "hosted servers"), with "OK" and "Cancel". Press
     "Cancel", reload the page and open "Languages": German is still
     ticked (Rule 3).
   - **German disabled**: untick German's "Enable" again and press "OK":
     "Locale disabled.", and German's "Primary locale" radio button is
     grayed out (Fields; Rules 3, 4).
   - **The first journal**: open its Settings wizard's "Languages" side
     tab again: "Website Languages" has no German row, and "Submission
     Languages" still lists German, with "Submissions" and "Metadata"
     unticked (Rule 3a).
   - **The German journal**: open the second journal's Settings wizard
     the same way: on "Website Languages", English is selected under
     "Primary locale" (Rule 3a).
   - **German enabled again**: on the site's list, tick German's
     "Enable": "Locale enabled.", with no question. The first journal's
     Settings wizard, opened again, has the German row back on "Website
     Languages", with "UI" and "Forms" unticked (Rules 3, 3a).
   - **The sidebar "Language" block with two scripts**: open the first
     journal's home page: the sidebar holds the block headed "Language",
     its links including "o‘zbek" and "o‘zbek (lotin)" (Fields, the
     paragraphs on two scripts after "Change Language"; Rule 19).
   - **Two scripts of one language**: back on the site's list, the rows
     include "Uzbek/o‘zbek *" and "Uzbek (Latin)/o‘zbek (lotin) *", and
     "Chinese (Simplified)/中文（简体） *" and
     "Chinese (Traditional)/中文（繁體） *"; the first journal's Settings wizard
     has the same four names on "Website Languages", without the
     asterisk. Open the first journal's Settings › Website: the initials
     menu opens with "Change Language", its links including "o‘zbek",
     "o‘zbek (lotin)", "中文（简体）" and "中文（繁體）" (Fields, the
     paragraphs on two scripts after "Change Language").
   - **One of the two scripts disabled**: on the site's list, untick
     "Enable" on the "Uzbek/o‘zbek" row and press "OK": "Locale
     disabled.". Reload the page and open "Languages": the other row still
     reads "Uzbek (Latin)/o‘zbek (lotin) *". The first journal's Settings
     wizard, opened again, names it "Uzbek/o‘zbek" on "Website Languages",
     where it is now the only Uzbek row (Fields, the same paragraphs; Rule
     3a).
   - **One of the two scripts removed**: on the site's list, press the
     "Uzbek/o‘zbek" row's arrow, "Remove" and "OK": the row leaves the list.
     Reload the page and open "Languages": the row with the code "uz_Latn",
     Uzbek (Latin) now installed alone, reads "Uzbek/o‘zbek *"; the first
     journal's Settings wizard, opened again, names it "Uzbek/o‘zbek" on
     "Website Languages". Remove that row the same way and press "Install
     Locale": it offers "Uzbek (Latin)/o‘zbek (lotin) (uz_Latn)". Press
     "Cancel" (Fields, the same paragraphs; Rule 5).
   - **A language with no names of its own**: on the site's list, the
     Montenegrin row reads "Montenegrin/Montenegrin *", named in English
     on both sides; the first journal's Settings wizard, opened again,
     names it "Montenegrin/Montenegrin" on "Website Languages". Open the
     first journal's Settings › Website: the initials menu's "Change
     Language" links include "Montenegrin". Open the first journal's home
     page: the sidebar's "Language" block links include "Montenegrin"
     (Fields, "Locale", the sidebar "Language" block and "Change
     Language"; Rule 6).
   - **Control**: untick English's "Enable" and press "OK" in the same
     question: "This locale is the primary language of the site. You
     can't disable it until you choose another primary locale." Reload
     the page and open "Languages": English is still ticked (Rule 3b).
     <sup>s</sup>

3. **The site's primary language**

   Given: Site Administrator, on a site with German installed and enabled
   beside English and French (Canada), with the throwaway account Nora
   Lindqvist, whose given and family names are in English alone, and two
   visitors, each in a browser of their own that has made no language
   choice, the first preferring Japanese, which the site does not offer,
   the second English ("en").

   - **"Cancel"**: open Administration › "Site Settings" › "Site Setup" ›
     "Languages" and press German's "Primary locale": a window titled
     "Primary locale" asks "Are you sure you want to change the site
     primary locale? Users' names, which are required in the site's
     primary locale, will be copied from the existing primary locale
     where they are missing.", with "OK" and "Cancel". Press "Cancel":
     English stays selected (Rules 3, 4).
   - **German made primary**: press German's "Primary locale" again and
     "OK": "German/Deutsch defined as primary locale.". German's row now
     has no arrow, and English's arrow offers "Remove" (Rules 4, 5).
   - **The first visitor**: opens the site's home page: it is in German,
     its address carrying "de" after "index". The names its list gives the
     journals are not judged [A10](#a10) (Rules 4, 17, 18).
   - **Nora's names**: Nora signs in and opens her Profile at the site's
     address (the Profile address with "index" in place of the journal's
     path), tab "Identity": the German boxes of "Given Name" and "Family
     Name" read Nora and Lindqvist (Side effects).
   - **Control**: the second visitor opens the site's home page: it is in
     English, its address carrying "en" (Rule 18). <sup>s</sup>

4. **A second interface language**

   Given: Journal Manager, on a scratch journal with English alone under
   "UI" and "Forms" and "Language Toggle Block" placed in its "Sidebar";
   a visitor, signed out, in a second browser; and, in a third, an Author
   of the journal with a submission started and not yet submitted.

   - **One interface language**: the visitor opens the journal's home
     page: it has no "Language" block, and its address carries no
     language. The visitor opens {journal address}/fr_CA/about
     ({journal address} being the address of the journal's home page with
     no language in it): it forwards to {journal address}/about. The
     Journal Manager's initials menu has no "Change Language" (Rules 17d,
     19, 20).
   - **French ticked under "UI"**: open Settings › Website › "Setup" ›
     "Languages" and tick "UI" on the "French/français" row: "Locale
     settings saved." (Rules 7, 9).
   - **The visitor's pages**: the visitor reloads the home page: it
     forwards to the same page with "en" after the journal's path, and
     the sidebar shows the block headed "Language" with the links
     "English" and "français" (Rules 17a, 19).
   - **No French texts yet**: the visitor opens the journal's "Privacy
     Statement" page ([Journal identity & about pages](U07-journal-identity-and-about-pages.md),
     its Rule 18) and puts "fr_CA" in place of "en" in its address: the
     page's headings are in French, and the statement is the English one
     (Rules 8a, 21).
   - **"Metadata" and "Default" bring none either**: the Journal Manager
     presses "Add/Remove Languages" under "Submission Languages", ticks
     "[ fr_CA ] French (Canada)" and presses "Save": "Submission locales
     updated.". Tick "Metadata" on the "French (Canada)/français (Canada)"
     row: "Submissions" stays unticked. The visitor reloads the French
     "Privacy Statement" page: the statement is still the English one.
     Untick "Metadata", so that neither box is ticked, and press "Default"
     on the same row: both boxes are ticked. The visitor reloads the page
     again: still the English statement (Rules 10, 14, 15a, 16).
   - **"Change Language"**: the Journal Manager reloads the page, opens
     "Setup" and presses its side tab "Languages": the address carries
     "en" after the journal's path and ends "#languages", and the
     initials menu opens with "Change Language" and the links "English"
     and "français", a tick beside "English" (Fields; Rules 17, 20).
   - **Chosen on a Settings side tab**: choose "français": Settings ›
     Website reopens in French on its first tab, "Appearance" › "Theme",
     and the initials menu reads "Changer la langue", the tick beside
     "français" (Fields; Rules 20, 20a).
   - **Chosen on the Dashboard**: open the Dashboard, in French, and, with
     no submission open and no search typed [A24](#a24), choose "English":
     the Dashboard reopens in English (Rules 20, 20c).
   - **Chosen in the submission wizard**: the Author opens My Submissions
     and presses "Complete submission" on the draft: the wizard opens at
     its first step, "Details". Press "Continue": the step "Upload Files"
     opens. Choose "français" in the initials menu: the same submission
     reopens in French, at the wizard's first step and not at the second
     (Rule 20c).
   - **An unsaved change**: open Settings › Website, which opens on
     "Appearance" › "Theme", pick "Noto Serif" under "Typography" and do
     not press "Save". Choose "français" in the initials menu: Settings ›
     Website reopens in French on "Appearance" › "Theme", without asking.
     Choose "English": it reopens in English, and "Noto Serif" is not
     picked under "Typography" (Rules 20a, 20b).
   - **French unticked**: on Settings › Website › "Setup" › "Languages",
     untick "UI" on the French row: "Locale settings saved.". The visitor
     reloads the French "Privacy Statement" page: it opens in English,
     its address without a language, and the "Language" block is gone.
     The Journal Manager's initials menu, after a reload, has no "Change
     Language" (Rules 9, 17d).
   - **Control**: the "Forms" box of the French row stayed unticked
     throughout, and Settings › Website › "Setup" › "Privacy Statement"
     has no "French" button (Rule 10). <sup>s</sup>

5. **A second form language**

   Given: Journal Manager, on a scratch journal with English alone under
   "UI" and "Forms", and on a second scratch journal created with English
   and French (Canada) under "UI" and English alone under "Forms".

   - **One form language**: open Settings › Website › "Setup" › "Privacy
     Statement": the tab has no language buttons (Rule 10).
   - **French ticked under "Forms" alone**: open "Setup" › "Languages"
     and tick "Forms" on the "French/français" row, leaving its "UI"
     unticked: "Locale settings saved." [A5](#a5) (Rules 7, 10).
   - **The other side tabs, without a reload**: open "Setup" › "Privacy
     Statement" again: it has a "French" button. Press it: the French
     "Privacy Statement" box is empty, and the globe icon at each box says
     "1/2 languages completed" when the pointer rests on it (Rule 10b).
   - **Saved with the French box empty**: type nothing and press "Save":
     "Saved" (Rule 10b).
   - **After a reload**: reload the page, open "Setup" › "Privacy
     Statement" and press "French": the French box holds the journal's
     default privacy statement in French, which the save did not erase. On
     a preprint server the box is not empty either, but holds an internal
     name, whose words are not judged
     ([Journal identity & about pages](U07-journal-identity-and-about-pages.md#ops3))
     (Rules 10a, 10b).
   - **A text of the journal's own**: replace the French text with Notre
     politique. and press "Save": "Saved".
   - **"Forms" unticked and ticked again**: on "Setup" › "Languages",
     untick "Forms" on the French row, then tick it again: "Locale
     settings saved." each time. Reload the page, open "Setup" ›
     "Privacy Statement" and press "French": the French box reads Notre
     politique. (Rule 10a).
   - **"Submissions" ticked**: on "Setup" › "Languages", press
     "Add/Remove Languages" under "Submission Languages", tick
     "[ fr_CA ] French (Canada)" and press "Save": "Submission locales
     updated.". Tick "Submissions" on the "French (Canada)/français
     (Canada)" row: "Metadata" is ticked with it. Reload the page and
     open the French "Privacy Statement" again: it still reads Notre
     politique. (Rules 14, 15a).
   - **A journal created with French**: on the second journal, open "Setup"
     › "Languages" and tick "Forms" on the "French/français" row: "Locale
     settings saved." [A5](#a5). Without a reload, open "Setup" › "Privacy
     Statement" and press "French": the French box already holds the
     default privacy statement in French (on a preprint server the internal
     name, not judged), and the globe icon at each box says "2/2 languages
     completed" when the pointer rests on it (Rules 8a, 10b).
   - **Control**: on the first journal, the Journal Manager's initials
     menu has no "Change Language", French being a form language there and
     not an interface language (Rules 9, 10, 20). <sup>s</sup>

6. **Another primary language for the journal**

   Given: Journal Manager, on a scratch journal created with English
   alone, whose French row on "Website Languages" has nothing ticked, and
   three visitors, each in a browser of their own that has made no language
   choice, the first preferring German, the second English ("en"), the
   third listing "en-US" as its only language.

   - **French made primary**: open Settings › Website › "Setup" ›
     "Languages" and press "Primary locale" on the "French/français" row:
     with no question, "Locale settings saved.", and French is ticked
     under "UI" and "Forms" (Rule 11).
   - **The other side tabs, without a reload**: open "Setup" › "Privacy
     Statement": it has no language button (Rule 11).
   - **The primary language's boxes**: open "Setup" › "Languages" again and
     untick "UI" on the French row: the browser's alert "The language
     setting could not be saved. All options need to be enabled.", and the
     box stays ticked. The same for "Forms" (Rule 12).
   - **No default texts**: reload the page and open "Setup" › "Privacy
     Statement": it has an "English" button beside the name "French", and
     the French box, now the primary language's, is empty (Rule 11).
   - **Required in French**: open Settings › Journal › "Masthead" and
     press "Save": "This field is required." shows under the French
     "Journal title" ("Press Name", "Server title"), which is empty
     (Rule 11; [Journal identity & about pages](U07-journal-identity-and-about-pages.md),
     its Rule 11).
   - **The first visitor**: opens the journal's home page: it is in
     French, its address carrying "fr_CA" (Rules 11, 18).
   - **The third visitor**: opens the journal's home page: it is in
     English, its address carrying "en", "en-US" counting as English
     (Settings bullet 5).
   - **Control**: the second visitor opens the journal's home page: it
     is in English, its address carrying "en" (Rule 18; Settings bullet
     5). <sup>s</sup>

7. **Submission languages**

   Given: Journal Manager, on a scratch journal whose "Submission
   Languages" lists English alone, as "Default" with "Submissions" and
   "Metadata" ticked, on a site with English and French (Canada) alone
   installed, and a throwaway Author of the journal signed in in a second
   browser.

   - **The window**: open Settings › Website › "Setup" › "Languages" and
     press "Add/Remove Languages": a window with the heading "Available
     Locales", the sentence "Select submission and metadata languages.",
     one tick box per language of the world, labelled like "[ fr_CA ]
     French (Canada)", the box for English ticked, and the buttons
     "Cancel" and "Save" (Fields; Rule 14).
   - **Left unsaved**: tick "[ fr_CA ] French (Canada)" and press the
     window's "Close": it asks "The data on this form has changed. Do
     you wish to continue without saving?". Answer "OK": the window
     closes and the list is as it was (Fields).
   - **The Escape key and "Cancel"**: press "Add/Remove Languages" again,
     tick "[ fr_CA ] French (Canada)" and press the Escape key: it asks the
     same question. Answer "Cancel": the window stays open. Press the
     window's own "Cancel" button: it closes at once, without asking, and
     the list is as it was (Fields).
   - **Left for another address**: press "Add/Remove Languages" again,
     tick "[ fr_CA ] French (Canada)" and, with the window still open,
     type {journal address}/en/management/settings/context (Settings ›
     Journal) into the browser's address bar and open it: the browser
     asks whether to leave the page. Choose to leave, then open Settings
     › Website › "Setup" › "Languages": "Submission Languages" still
     lists English alone (Fields).
   - **Nothing ticked**: press "Add/Remove Languages" again, untick
     English and press "Save": "At least one locale needs to be
     selected." shows at the top right, and the window stays open, the box
     for English ticked again. Press "Save" a second time: the window
     closes with "Submission locales updated.", and the list still holds
     English alone (Fields).
   - **French (Canada) added**: press "Add/Remove Languages", tick
     "[ fr_CA ] French (Canada)" and press "Save": the window closes with
     "Submission locales updated.", and the list gains the row "French
     (Canada)/français (Canada)" with "Submissions" and "Metadata"
     unticked (Rule 14).
   - **"Submissions" ticked**: tick "Submissions" on that row: "Locale
     settings saved.", and "Metadata" is ticked with it (Rule 15a).
   - **The Author's submission**: the Author starts "Make a Submission":
     the wizard asks for the "Submission Language" (Rule 15;
     [Submission wizard](U21-submission-wizard.md)).
   - **The columns together**: untick "Metadata" on the French (Canada)
     row: "Submissions" is unticked with it. Tick "Submissions": both are
     ticked. Untick "Submissions": "Metadata" stays ticked (Rules 15a,
     15b).
   - **The "Default" row**: untick "Submissions" on the English row: the
     browser's alert "The language setting could not be saved. All
     options need to be enabled.", and the box stays ticked. The same for
     "Metadata" (Rule 15c).
   - **Another "Default"**: press "Default" on the French (Canada) row:
     French (Canada) is the "Default", its "Submissions" and "Metadata"
     both ticked (Rule 16).
   - **The "Default" language removed, another added with it**: press
     "Add/Remove Languages", untick "[ fr_CA ] French (Canada)", tick
     "[ af ] Afrikaans" and press "Save": "Submission locales updated.".
     The French (Canada) row leaves the list, and Afrikaans, whose code
     "af" comes before "en", is the "Default", with both its boxes ticked
     (Rule 14).
   - **The "Default" language removed**: press "Add/Remove Languages",
     untick "[ af ] Afrikaans" and press "Save": "Submission locales
     updated.". The Afrikaans row leaves the list, and English is the
     "Default" again, with both its boxes ticked (Rule 14).
   - **A language the site does not have**: press "Add/Remove Languages",
     tick "[ sw ] Swahili" and press "Save", then tick "Submissions" on the
     Swahili row: "Locale settings saved.". The Author starts "Make a
     Submission" again: the wizard asks for the "Submission Language" and
     offers "English" and "Swahili" (Rules 1, 14, 15).
   - **Control**: untick "Submissions" on the Swahili row. The Author starts
     "Make a Submission" again: the wizard asks for no "Submission
     Language", the journal having one submission language (Rules 15, 16).
     <sup>s</sup>

8. **Switching with the "Language" block**

   Given: a Reader, signed out, in a browser that has made no language
   choice, on a scratch journal created with English and French (Canada)
   under "UI" and English alone under "Forms", with "Language Toggle
   Block" placed in its "Sidebar", the journal's Journal Manager in a
   second browser, and a second scratch journal of the site created with
   English alone under "UI".

   - **The block**: open the journal's home page: its address carries
     "en" after the journal's path, and the sidebar holds the block
     headed "Language" with the links "English" and "français"; nothing
     marks the language being read, and both are links. Open "About the
     Journal": the same block (Fields; Rules 17a, 19).
   - **The "404 Not Found" page**: open {journal address}/xx/about
     ({journal address} being the address of the journal's home page with
     no language in it): a page headed "404 Not Found", with no "Language"
     block (Rules 17c, 19).
   - **"français" chosen**: on "About the Journal", choose "français": a
     page opens in French. Which page it is, is not judged: on an install
     whose address has a port it is the site's home [A3](#a3). Open the
     journal's home page with no language in its address: French, its
     address carrying "fr_CA", the block headed "Langue" (Fields; Rules 17a,
     18, 19).
   - **The texts the journal was created with**: open the journal's "Privacy
     Statement" page: the default privacy statement, in French; on a
     preprint server an internal name, whose words are not judged
     ([Journal identity & about pages](U07-journal-identity-and-about-pages.md#ops3)).
     Open {journal address}/fr_CA/information/readers: on a journal and a
     press the default "For Readers" text, in French; on a preprint server
     "404 Not Found"
     ([Journal identity & about pages](U07-journal-identity-and-about-pages.md#ops1))
     (Rule 8a).
   - **Signed in**: sign in as the Reader: the journal's home page opens,
     in French, with no initials menu. Open Profile: its initials menu
     opens with "Changer la langue" and the links "English" and
     "français", the tick beside "français" (Fields; Rules 18, 20).
   - **The header menu and "Submissions"**: open the journal's home page
     and, in its header menu, "About" › "Submissions", both named in
     English, French not being a form language: the page is headed
     "Soumissions" (Rule 21).
   - **"Make a Submission"**: on a journal and a preprint server, press
     "Faire une nouvelle soumission" on that page; on a press, whose French
     page lacks the link (Rule 21a), open {journal address}/submission.
     "Make a Submission" opens in French, headed "Faire une soumission",
     and its initials menu opens with "Changer la langue" and the same
     links. Choose "English": "Make a Submission" reopens in
     English, its menu headed "Change Language". Choose "français": it
     reopens in French (Actors row 6; Rule 20).
   - **Signed out**: sign out and open the journal's home page with no
     language in its address: it opens in French, its address carrying
     "fr_CA" (Rule 18).
   - **A one-language journal's address with its language**: open
     {second journal address}/en/about ({second journal address} being
     the address of the second journal's home page with no language in
     it): it forwards to {second journal address}/about [A19](#a19).
     Open the first journal's home page with no language in its address:
     it opens in English, its address carrying "en" (Rule 17d).
   - **The same address with another language**: open
     {journal address}/fr_CA/about: it is in French. Open
     {second journal address}/fr_CA/about: it forwards to
     {second journal address}/about, in English. Open the first journal's
     home page with no language in its address: it opens in English again,
     its address carrying "en" (Rules 17b, 17d).
   - **Control**: the Journal Manager, whose browser has made no language
     choice, signs in and opens Settings › Website › "Setup" › "Privacy
     Statement": the screen is in English, and the tab has no "French"
     button, French not being a form language (Rules 8a, 18).
     <sup>s</sup>

9. **Addresses with a language**

   Given: a visitor, signed out, in a browser that has made no language
   choice, on the seeded journal, whose interface languages are English,
   the primary language, and French (Canada), and which has no "Language"
   block placed.

   - **No language in the address**: open {journal address}/about: it
     forwards to {journal address}/en/about, "About the Journal" in
     English, with no "Language" block beside it (Rule 17a; Settings
     bullet 1).
   - **French in the address**: open {journal address}/fr_CA/about: the
     page is in French. Open {journal address}/about again: it forwards
     to {journal address}/fr_CA/about (Rules 17b, 18).
   - **A language the journal does not offer**: open
     {journal address}/de/about: it forwards to
     {journal address}/fr_CA/about (Rule 17c).
   - **No language code**: open {journal address}/xx/about: a page headed
     "404 Not Found" (Rule 17c).
   - **Control**: open {journal address}/en/about: the page is in
     English, although French is the language this browser chose last
     (Rule 18). <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - the Site Administrator's "Reload defaults" on a journal's "Website
    Languages" row, which puts the default texts back over the
    journal's own (Actors row 5; Rule 13): offered to the Site
    Administrator alone, whom no editor, author or reviewer meets in an
    ordinary week
- **Nothing new to test**:
  - a right-to-left language's public and editorial pages running from
    right to left, which needs such a language installed on the site
    (Rule 21b)
  - "Change Language" chosen on Settings › Website with "Setup" pressed
    last, which reopens on "Setup" at its first side tab (Rule 20a)
  - the new language's boxes filled by "Save" before a reload (Rule 10b):
    the default text scenario 5 reads after the reload
  - the code a press's French "Submissions" page shows in place of its two
    links (Rule 21a): a text the translation lacks
  - the codes in place of the languages' names in Japanese, Uzbek or Mongo
    (Rule 21d), which needs such a language installed on the site: a text
    the translation lacks, as in Rule 21a
  - Uzbek (Latin) alone ticked under "UI" with both scripts enabled, which
    "Change Language" and the block name plainly (Fields, the paragraphs on
    two scripts): a list with one of the two scripts, as "Website
    Languages" in scenario 2
  - the "Install Locale" window left with the Escape key or for another
    address (Fields): the same questions as on "Add/Remove Languages" in
    scenario 7
  - the Editor and the Production Editor while their role keeps "Permit
    changes to Settings", offered the same "Languages" tab as the
    Journal Manager of scenarios 4 to 7 (Actors row 4)
- **Register carries it**:
  - A1 (a change on the site's list unticking the submission languages
    the site has not enabled; Rule 3c)
  - A2 ("Reload defaults" offered to the Site Administrator alone;
    Actors row 5)
  - A3 (the block's links landing on the site's home on a site
    with a port; Rule 19; scenario 8 passes it)
  - A5 (the "Forms" tick's script failures, and "Date & Time" without
    choices for the new language until a reload; Rule 10b; scenario 5
    passes it)
  - A6 (the same language ticked or reloaded on two journals, or ticked
    twice on one, at the same moment; Side effects)
  - A7 (a journal created on a one-language site; Rule 8)
  - A8 (a press's and a preprint server's French "Author Guidelines" and
    checklist, and a preprint server's French privacy statement, role
    names and component names, all internal names; Rule 10a; scenarios 5
    and 8 pass the privacy statement)
  - A10 (the site's home naming a journal in another of its languages
    than its primary one; Rule 4; scenario 3 passes it)
  - A12 ("Change Language" on "Site Settings" naming the languages in
    the language being read; Fields)
  - A13 (a form language that is not an interface language getting
    empty email template boxes; Side effects; scenario 1 passes it)
  - A14 (Norwegian (Bokmål) gone from a site after an update; Fields, the
    "Install Locale" window)
  - A16 (two changes saved at once on one journal, one of them lost;
    Rule 7a)
  - A18 (an "Insert Tag" tag showing a code in place of its value; Rule
    21c)
  - A19 (the server log's error on every request to a one-language
    journal that does not offer the remembered language; Rule 18;
    scenario 8 passes it)
  - A20 (a remembered language a journal of two or more interface
    languages does not offer; Rule 18)
  - A21 ("Change Language" opening a home page on a journal whose own
    address leaves out "/index.php/{path}"; Rule 20d; Settings bullet 6)
  - A22 (the French "Before you begin" text without the journal's name;
    Rule 10a)
  - A23 (the open page's old texts after "Reload defaults"; Rule 13)
  - A24 ("Change Language" closing an open submission and clearing a
    search on the Dashboard; Rule 20c; scenario 4 passes the Dashboard
    with neither)
  - A25 (a language's box running in the page's direction; Rule 21b)
  - A26 (the globe icon's count in "Edit Template"; Side effects)
  - OMP1 (the press's line under the site's list opening with an
    asterisk; Fields; scenario 1 names it)
- **Owned by another feature**:
  - every account but the Site Administrator refused Site Settings
    (Actors row 1; *[Site settings](U60-site-settings.md)*)
  - a role without the journal's Settings pages (Actors row 4; Settings
    bullet 4;
    *[Journal identity & about pages](U07-journal-identity-and-about-pages.md)*,
    scenario 2)
  - a preprint server's Settings › Website › "Setup" with no
    "Information" side tab (Rule 10a;
    *[Journal identity & about pages](U07-journal-identity-and-about-pages.md)*,
    scenario 12)
  - the "Submission Language" choice itself (Rule 15;
    *[Submission wizard](U21-submission-wizard.md)*, scenario 5)
  - a web feed, an OAI request and the sitemap read in another language
    (Rule 21; *[Web feeds](U18-web-feeds.md)*, scenario 9;
    *[OAI-PMH](U19-oai-pmh.md)*, scenario 12;
    *[Search-engine metadata & analytics](U20-search-engine-metadata-and-analytics.md)*,
    scenario 4)
  - the "Language Toggle Block" plugin disabled, as any block's plugin
    (Settings bullet 2;
    *[Appearance & theming](U10-appearance-and-theming.md)*, scenario 4)
  - the block in the site's "Sidebar" (Settings bullet 3;
    *[Site settings](U60-site-settings.md)*)
  - "Permit changes to Settings" unticked in "Create New Role" (Settings
    bullet 4; *[Roles configuration](U54-roles-configuration.md)*,
    scenario 5)
  - the pages that show a file (an article's, issue's or preprint's
    reader pages, a book's view pages) staying left to right in a
    right-to-left language (Rule 21b;
    *[Article landing page & reading](U13-article-landing-page-and-reading.md)*,
    its A19)
  - a category's page, the Search page and the site's home page scrolling
    sideways into empty page in a right-to-left language (Rule 21b;
    *[Categories](U16-categories.md)*, its A29)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-27 and 2027-01-01),
unreviewed unless an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | Any change to the site's languages silently unticks journals' submission languages the site does not offer | 🐞 | high | issues (claude), 2026-10-01 — re-verified |
| [A3](#a3) | Choosing a language in the sidebar "Language" block lands on the home page when the site's address has a port | 🐞 | low | issues (claude), 2026-10-01 — re-verified |
| [A5](#a5) | After a manager ticks a language under "Forms", "Date & Time" shows no choices for it | 🐞 | low · crash: script | issues (claude), 2026-10-01 — re-verified |
| [A6](#a6) | The same language ticked or reloaded on two journals, or ticked twice on one, at the same moment: one of the two silently fails on the server | 🐞 | latent · crash: server | Jarda 2026-09-26 · risk accepted |
| [A7](#a7) | On a one-language site, typing in "Create Journal" makes the page's script fail at every keystroke | 🐞 | low · crash: script | issues (claude), 2026-10-01 — re-verified |
| [A8](#a8) | A press's or preprint server's French (Canada) guidelines, checklist, privacy statement, role and component names show internal text codes | 🐞 | medium | issues (claude), 2026-10-04 — re-verified |
| [A14](#a14) | Norwegian (Bokmål) vanishes from a site after an update: its pages are "Not Found", its submissions cannot be finished or edited | 🐞 | high · crash: server | issues (claude), 2026-12-22 — re-verified |
| [A16](#a16) | Two saves at once on a journal's "Languages" tab: one change is silently undone | 🐞 | medium | issues (claude), 2026-12-02 — re-verified |
| [A18](#a18) | In Indonesian and Malay, "Insert Tag" shows a code where the support contact's email or phone belongs | 🐞 | low | issues (claude), 2026-12-22 — re-verified |
| [A19](#a19) | A one-language journal logs an error for every request of a visitor who chose another language elsewhere | 🐞 | low | issues (claude), 2026-12-22 — re-verified |
| [A21](#a21) | "Change Language" opens a home page, not the same screen, when the journal's own address leaves out "/index.php/{path}" | 🐞 | low | — |
| [A10](#a10) | The site's home can name a journal in a language that is neither the reader's nor the journal's | 🐞 | minor | — |
| [A22](#a22) | The French "Before you begin" text a "Forms" tick fills in leaves out the journal's name | 🐞 | minor | — |
| [A23](#a23) | After "Reload defaults" the open page still shows the old texts, and saving one of its forms puts them back | 🐞 | minor | — |
| [A24](#a24) | "Change Language" closes the submission a user has open and clears the Dashboard's search | 🐞 | minor | — |
| [A26](#a26) | The globe icon in "Edit Template" counts languages that have no box there: "2/2 languages completed" over empty boxes | 🐞 | minor | — |
| [A2](#a2) | "Reload defaults" is offered to the Site Administrator alone | ❓ | minor | — |
| [A12](#a12) | "Change Language" on "Site Settings" names the languages in the language being read, not each in its own | ❓ | minor | — |
| [A13](#a13) | A form language that is not an interface language gets empty email template boxes, not the default texts | ❓ | minor | — |
| [A20](#a20) | On a journal of two or more languages, a remembered language it does not offer opens the primary language, not the browser's | ❓ | minor | — |
| [A25](#a25) | On the Settings forms, a box for one language's text runs in the page's direction, not its own language's | ❓ | minor | — |
| [OMP1](#omp1) | A press's site "Languages" list prints its own asterisk before "Marked locales may be incomplete." | ✅ | — | — |

### All apps

<a id="a1"></a>
**A1 — Any change to the site's languages silently unticks journals' submission languages the site does not offer** · 🐞 · high.
A journal can accept submissions in any language of the world, including
one the site has not enabled, such as German on a site with English and
French. Later the Site Administrator installs, enables, disables or
removes a language on the site's "Languages" list, any language at all.
After that, every submission language of every journal that the site
does not offer loses its "Submissions" and "Metadata" ticks. Its row stays
on "Submission Languages" with both boxes empty, even when it is the
"Default", and "Make a Submission" stops offering it. No one is told.
When a journal is left with a single ticked language, "Make a
Submission" asks for no language at all, and each new submission is
created in the journal's "Default". The same happens with two or more
ticked languages left when the one that went stood before one of them in
the order of the codes, such as German ("de") before English ("en") and
French ("fr_CA"). The wizard's "Change" then opens with no language to
choose, and the publication's "Title & Abstract" shows the submission's
own language alone: the button of every other metadata language is gone,
although its "Metadata" box is still ticked, so what was typed in it can
be neither read nor changed there. Pressing a "Submissions" box or a
"Default" button on the journal's list brings the question back; only
"Default" brings back the buttons of "Title & Abstract".
When the "Default" was one of the stripped languages, submissions
silently go in a language the journal no longer offers, whatever their
authors write in.
The Journal Manager expects the journal's submission languages to stay
as set. The settings page shows "Website Languages" and "Submission
Languages" as two separate lists, and only the first is tied to the
site's languages.
Basis: probe, 2026-10-01 and 2027-01-01. <sup>[f-a1](#fn-a1)</sup> <sup>[td3](#fn-td3)</sup>
Report: refresh owed — the 3.5 claim check of 2027-01-01 (two runs on each app) adds a loss the Summary, Impact and Steps do not name: when the unticked language stood before the others in the order of the codes, the wizard's "Change" offers no language and the publication's "Title & Abstract" loses the button of every other metadata language, its "Metadata" box still ticked, until "Default" is pressed on the journal's list; the gaps `_updateContextLocaleSettings()` leaves in `supportedSubmissionMetadataLocales` are the likely cause (2027-01-01)

<a id="a2"></a>
**A2 — "Reload defaults" is for the Site Administrator only** · ❓ · minor.
The "Website Languages" rows offer "Reload defaults" to the Site
Administrator alone; for a Journal Manager, who may change every other box
on the tab, the rows carry no arrow at all.
Question: should a journal's managers be able to reload their own
journal's default texts? Lean: intended; the restriction is years old and
the action overwrites texts in bulk.
Basis: probe. <sup>[f-a2](#fn-a2)</sup>

<a id="a3"></a>
**A3 — Choosing a language in the sidebar "Language" block lands on the home page when the site's address has a port** · 🐞 · low.
On a site whose public address includes a port number, such as
`http://example.org:8080`, choosing a language in the sidebar "Language"
block does not reopen the page the visitor was on. It opens the home
page in the chosen language: the journal's home on a site with one
journal, the site's home on a site with several. The same happens with
the block placed in the site's own sidebar, for example on the site's
Login page.
The language does change; the visitor has to open the page again, and a
search has to be typed again. What decides is the address in the
visitor's browser against the web server's own name for the site, which
never carries the port; the site's configured base address plays no
part.
A site on the usual web ports is affected only when its web server knows
itself by another name than the public address, and its list of allowed
hosts is empty or holds that other name too; with the public name alone
in the list, as the installer fills it, the page reopens as it should.
"Change Language" on the editorial screens is not affected.
Basis: probe, 2026-10-01 and 2027-01-01. <sup>[f-a3](#fn-a3)</sup> <sup>[td11](#fn-td11)</sup>
Report: refresh owed — the 3.5 claim check of 2027-01-01 (two runs on each app) drove what the report has from the code only, a site on the usual ports: under the web server's own name the page reopens; under another public name it is lost with `allowed_hosts` empty and also, which the Summary leaves out, with the server's own name listed beside the public one; with the public name alone listed it is kept. The check is `isAllowedHost()` in `PKPPageRouter::_setLocale()` (2027-01-01)

<a id="a5"></a>
**A5 — After a manager ticks a language under "Forms", "Date & Time" shows no choices for it** · 🐞 · low · crash: script.
A manager ticks "Forms" for a language on Settings › Website that the
page was loaded without (one the journal is just adding as a form
language). The tick saves, but when the page passes the new language on
to its other forms, the page's script fails five times ("Cannot read
properties of undefined (reading 'filter')"). "Setup" › "Date & Time" on
the same page then has, for each of its five settings ("Date", "Date
(Short)", "Time", "Date & Time", "Date & Time (Short)"), an empty box
for the new language: no formats to choose, not even "Custom".
Saving "Date & Time" before a reload saves the English formats and fails
the script three more times; nothing is stored for the new language.
After a reload of the page the boxes offer the formats. A tick of a
language that was already a form language when the page loaded does not
fail, nor does a tick under "UI" or "Submissions", which changes no form
language.
Basis: probe, 2026-10-01 and 2027-01-01. <sup>[f-a5](#fn-a5)</sup> <sup>[td7](#fn-td7)</sup>
Report: refresh owed — the 3.5 claim check of 2027-01-01 (two runs on each app) saw "Save" on "Date & Time", pressed before a reload, fail the page's script three more times ("Cannot read properties of undefined (reading 'find')", in `DateTimeForm.vue`), which the Summary, Impact and Steps do not name; the formats save for English alone, as the report has from the code (2027-01-01)

<a id="a6"></a>
**A6 — Adding or reloading the same language twice at the same moment fails** · 🐞 · latent · crash: server.
When two journals tick the same language under "Forms" at the same
moment (two managers, or two journals set up together), the app fails
on the server for one of the two ticks and saves nothing of it: that
manager's box shows unticked again, and nothing on the page says the change
failed. A "Submissions" tick (Rule 15a) that fails this way keeps half
of the change: after a reload its row shows "Metadata" ticked and
"Submissions" unticked. Either box, ticked again, saves. "Reload
defaults" (Rule 13), pressed by the Site Administrator for the same
language on two journals at once, fails the same way: on one of them
the "Reload defaults" window stays open with "OK" and "Cancel", and
nothing says the reload failed.
It does not need two journals. On one journal, one manager ticks a
language under "Submissions" and another ticks the same language under
"Forms" about 0.15 to 0.35 seconds later: now one tick fails this way,
now the other. The failed box, ticked again, saves.
A journal's managers meet it only by coincidence.
Basis: probe, 2026-11-27 and 2027-01-01. <sup>[f-a6](#fn-a6)</sup>
Re-checked: claim check (claude), 2027-01-01 — stands; the failure on one journal is newer than the ruling below.

> **Reviewed — Jarda Kotěšovec, 2026-09-26**: confirmed 🐞, risk accepted.
> Ruling: not a realistic problem for a journal; the test suites work
> around it, and it goes upstream only if it keeps firing with no
> reasonable test-side fix.

<a id="a7"></a>
**A7 — On a one-language site, typing in "Create Journal" makes the page's script fail at every keystroke** · 🐞 · low · crash: script.
When the site has one language, the window Administration › "Hosted
Journals" › "Create Journal" ("Create Press", "Create Server") has no
"Languages" or "Primary locale" fields, as it should. But each change to
its other fields fails the page's script: one error in the browser's
console for every character typed in the name, the initials, the
contact or the path, one more as the cursor leaves each of those boxes,
and one for choosing the country. Nothing shows on
screen and "Save" creates the journal. On a site with two languages the
same window logs nothing.
The site administrator loses nothing and needs no way round.
Basis: probe, 2026-10-01. <sup>[f-a7](#fn-a7)</sup> <sup>[td12](#fn-td12)</sup>

<a id="a8"></a>
**A8 — A press's or preprint server's French (Canada) guidelines, checklist, privacy statement, role and component names show internal text codes** · 🐞 · medium.
On a press or preprint server that offers French (Canada), the French
"Submissions" page shows the internal text codes
"##default.contextSettings.authorGuidelines##" and
"##default.contextSettings.checklist##" where the author guidelines and
the submission checklist should be. A French author starting "Make a
Submission" is asked to confirm the checklist under that code.
A preprint server's French "Privacy Statement" page is only
"##default.contextSettings.privacyStatement##". The same code stands on
its "Submissions" page, under "Déclaration de confidentialité". Its
Moderator and manager roles are named
"##default.groups.name.sectionEditor##" and
"##default.groups.name.manager##" in French: on Users & Roles › "Roles",
in the users list's "Roles" column and on the public "Editorial
Masthead", where the manager role shows only if a manager lets it appear
(off by default). The server's list of file components, under Settings ›
Workflow › "Soumission", names seven of them by codes
("##default.genres.researchInstrument##" and six more), and so does each
one's "Modifier" (Edit) window.
The codes are saved into the press's or server's settings, so they stay,
and no one is told:
- the guidelines, checklist and privacy codes when the press or server is
  created with French, or French is ticked under "Forms";
- the two role names on every server, whatever its languages, as long as
  the site has French;
- the component names when the server is created with French, or when a
  manager presses the list's "Restaurer les valeurs par défaut" (Restore
  Defaults). On a server that adds French later the list shows the
  English names until then.

"Reload defaults" for French saves the codes again over a French text the
manager typed, and "Restaurer les valeurs par défaut" does the same to
the components. A manager can replace each one on screen.
Two things combine: the press's and the server's French (Canada)
translations lack these texts, and the code that saves default texts
stores the code when a language has no text, where an empty box would
show the English text. The same happens wherever an application's own
default texts are untranslated: in eleven more languages on a press,
eight on a preprint server (French (France) among them) and some
twenty-eight on a journal.
The same fault: [Journal identity & about pages](U07-journal-identity-and-about-pages.md#ops3), [OPS4](U07-journal-identity-and-about-pages.md#ops4); [Users management](U53-users-management.md#ops1); [Submission intake configuration](U58-submission-intake-configuration.md#a9).
Basis: probe, 2026-10-04, 2026-12-31 and 2027-01-01. <sup>[f-a8](#fn-a8)</sup>
Report: refresh owed — the 3.5 claim check of 2027-01-01 (two runs on each app) corrects when the codes are saved on 3.5: the two role names on every server while the site has French (`UserGroup\Repository::installLocale()`), not only on one that adds it, and the component names only on a server created with French or after "Restore Defaults" (`GenreDAO::installDefaults()`), not when French is added later; the manager role shows on "Editorial Masthead" only where a manager lets it; and the counts of other languages, read in 3.5's files, are eleven, eight and twenty-eight, where the Summary has `main`'s fourteen, nine and twenty (2027-01-01)

<a id="a10"></a>
**A10 — The site's home can name a journal in a language that is neither the reader's nor the journal's** · 🐞 · minor.
The site's home lists each journal by name. When a journal has no name in
the language the page is read in, the home should show its name in the
journal's primary language, as the journal's own pages do. Instead it
takes whichever of the names was stored first.
With German the site's primary language, a German reader saw one preprint
server under its French name and another, set up the same way, under its
English one; English is the primary language of both. A press was seen
under its French name the same way; every journal read so far showed its
English one.
Basis: probe, 2026-09-27 and 2027-01-01. <sup>[f-a10](#fn-a10)</sup>

<a id="a12"></a>
**A12 — "Change Language" on "Site Settings" names the languages in the reader's language** · ❓ · minor.
On a journal's editorial screens, on Administration's own page and on
"Hosted Journals", the initials menu's "Change Language" names each
language in itself ("English", "français"), so a reader finds their
own language whatever the page is in. On Administration › "Site
Settings" the same links read "English", "French" in English and
"anglais", "français" in French.
Question: should "Site Settings" name each language in itself, as
Administration's own page does? Lean: yes; a reader who cannot read the
current language has to recognise their own language's name in it.
Basis: test run. <sup>[f-a12](#fn-a12)</sup>

<a id="a13"></a>
**A13 — A form language alone gets empty email template boxes** · ❓ · minor.
A language ticked under "Forms" and not under "UI" gives "Edit Template"
(Settings › Workflow › "Emails") a button in that language, but its
"Name", "Subject" and "Body" boxes are empty, although the application's
default texts in that language are installed. The globe icon on each box
says "1/2 languages completed" when no further language is ticked under
"UI" (otherwise [A26](#a26)). Ticking the language under "UI" as well
fills the boxes. The journal's own default texts (Rule 10a) arrive with
the "Forms" tick alone, so a Journal Manager who adds a form language to
translate the emails starts from empty boxes.
Question: should a form language's email templates show the
application's default texts whether or not it is an interface
language? Lean: yes; Rule 10a sets the expectation, and the texts
exist.
Basis: test run. <sup>[f-a13](#fn-a13)</sup>

<a id="a14"></a>
**A14 — Norwegian (Bokmål) vanishes from a site after an update: its pages are "Not Found", its submissions cannot be finished or edited** · 🐞 · high · crash: server.
When a site that uses Norwegian Bokmål is updated, for example to
3.5.0-6 or 3.5.0-7, its Norwegian pages answer "Not Found", authors can
no longer choose Norwegian for a new submission, and a submission
already written in it ends in a server error, for the author who opens
it to finish it and for the editor who opens its title, abstract or
metadata. Nobody is told, and there is no way round on screen: Norwegian
Bokmål is also missing from the languages an administrator can install.
A journal whose main language is Norwegian opens in English. Published
Norwegian articles can still be read at the site's addresses in its
other languages.
The site's "Languages" list has no Norwegian row, so it can be neither
disabled nor removed there. A journal that used it still has the row,
ticked, on "Website Languages", named by its code ("nb_NO"), and on
"Submission Languages" with no name at all ("/"). A change on the site's
"Languages" list in the meantime removes Norwegian from every journal's
settings for good, and a "Save" in a journal's "Add/Remove Languages"
removes it from that journal's "Submission Languages"; a change under
"UI" leaves it.
Since: 2026-09-30, when the list of languages the apps download on install
began naming Norwegian Bokmål "nb" · Basis: issue report walk, 2026-12-22; probe, 2027-01-01. <sup>[f-a14](#fn-a14)</sup>
Report: refresh owed — the 3.5 claim check of 2027-01-01 (two runs on each app) adds what the lists show after the update (no Norwegian row on the site's list; on a journal's "Website Languages" the row ticked and named "nb_NO", on "Submission Languages" named "/"), and corrects the Summary's last sentence, which its Impact already has right: a change on the site's list (`_updateContextLocaleSettings()`) removes Norwegian from every journal's settings, a "Save" in "Add/Remove Languages" (`AddLanguageForm::execute()`) from that journal's submission languages, and a change under "UI" leaves it (2027-01-01)

<a id="a16"></a>
**A16 — Two saves at once on a journal's "Languages" tab: one change is silently undone** · 🐞 · medium.
A manager ticks "Forms" for a language on Settings › Website › "Setup"
› "Languages". While that save is still running, someone else (or the
same manager in a second tab) adds a submission language in the
"Add/Remove Languages" window and presses "Save". One of the two
changes is lost: whichever save ends last puts back the other's list as
it was before, so either the added language or the "Forms" tick is
gone after a reload.

Both saves show their notice ("Locale settings saved." for the tick,
"Submission locales updated." for the added language), and nothing
says a change was lost. Making the change again restores it, once
someone notices.

Any two saves of one journal's settings that overlap can undo each
other. A "Forms" tick, and a "Submissions" tick of a language not yet
under "Metadata", each last long enough to be overlapped by hand. With
two managers and the same language:
- "Forms" and "Submissions" pressed together, or "Forms" first: the
  "Forms" tick is usually lost.
- "Submissions" pressed first, by 0.15 to 0.35 seconds: the
  "Submissions" tick is usually lost, and "Metadata" stays ticked.
- "Forms" pressed first, by 0.15 to 0.5 seconds: now and then the row
  keeps "Submissions" without "Metadata", a pair Rules 15a and 15b never
  produce. Unticking "Submissions" and ticking it again restores both.
- "Forms" pressed while the other manager saves "Privacy Statement": the
  form reads "Saved", yet after a reload the typed text is gone; or, when
  the form's save ends last, the tick is.

Basis: probe, 2026-12-02 and 2027-01-01. <sup>[f-a16](#fn-a16)</sup>
Report: refresh owed — the 3.5 claim check of 2027-01-01 (two runs on each app) drove pairs the report has in its Reach from the code only, and widened the loss its Summary and Impact name: "Forms" against "Submissions" on one language loses either tick, or leaves "Submissions" without "Metadata"; "Forms" against a saved "Privacy Statement" loses the typed text under "Saved", or the tick; and the "Submissions" tick of a language not under "Metadata" can be overlapped by hand too, where the Summary names the "Forms" tick alone. The writes are `LanguageGridHandler::saveLanguageSetting()` and `PKPContextService::edit()` with `restoreLocaleDefaults()` (2027-01-01)

<a id="a18"></a>
**A18 — In Indonesian and Malay, "Insert Tag" shows a code where the support contact's email or phone belongs** · 🐞 · low.
A Journal Manager who works in Indonesian edits a "Custom Page" under
Settings › Website › "Setup" › "Navigation" and opens "Insert Tag" on the
bar above its "Content" box
([Custom pages & blocks](U09-custom-pages-and-blocks.md), its Rule 4).
The menu names each tag with the value it stands for. The technical
support contact's phone and email read
`Nomor Narahubung Pendukung ("{$value"})` and
`Surel Narahubung Pendukung ("{$value"})`, with a code in place of the
value. In Malay the support email alone does:
`E-mel Kenalan Sokongan ("{$ value}")`. The translator mistyped the place
the value goes.
The tag itself works: the page shows the contact's phone or email where it
was inserted. The menu and the "Content" box, also when the item is
opened again, show the code. On a journal and a press "Insert Tag" on a
"Static Pages" page lists the same tags with the same codes.
On a journal, one notice of the Crossref plugin has the same fault: in
Arabic, the notice that the journal has no publisher links to a code, not
to the Settings page, and the link opens "404 Not Found".
Basis: probe, 2027-01-01. <sup>[f-a18](#fn-a18)</sup> <sup>[td9](#fn-td9)</sup>
Report: refresh owed — the 3.5 claim check of 2027-01-01 (two runs on each app) drove the six texts left on 3.5, which the report names in its Upstream bullet only: the "Insert Tag" codes show in the menu, in the "Content" box and in the "Static Pages" window while the page prints the right value, the Arabic Crossref notice's link opens "404 Not Found", and the Malay and Vietnamese Crossref warnings are never shown, `CrossrefExportPlugin::exportAndDeposit()` dropping them (2027-01-01)

<a id="a19"></a>
**A19 — A one-language journal logs an error for every request of a visitor who chose another language elsewhere** · 🐞 · low.
A visitor reads one journal of a site in French, then opens another
journal of the site that has English as its only language. The page
opens in English, as it should, but the server writes an error with its
stack trace to the PHP error log. It does so for every request of the
visit: each page, each of its style sheets, and each request an
editorial screen sends in the background.

The visitor loses nothing and sees nothing wrong. The site's
administrator gets a log that fills with errors behind pages that
worked, and real faults are harder to find among them.

The errors repeat on a journal with one interface language, when the
visitor's browser remembers another, usually from another journal of the
same site. A site with a single journal meets it when the journal is cut
down to one language and visitors had chosen the other.

A journal with two or more languages, none of them the
remembered one, logs the error only once per visit: its addresses carry
a language, and that replaces the remembered one.
Since: 2022-02-18 · Basis: issue report walk, 2026-12-22. <sup>[f-a19](#fn-a19)</sup>

<a id="a20"></a>
**A20 — On a journal of two or more languages, a remembered language it does not offer opens the primary language, not the browser's** · ❓ · minor.
A visitor whose browser remembers a language chosen on another journal
opens a journal with two or more interface languages that does not offer
that language. Taken as no choice, the remembered language would leave
the browser's preferred language to decide next, when the journal offers
it (Rule 18); as built, the page opens in the journal's primary
language at once. The two differ only when the browser prefers
one of the journal's languages that is not its primary: a French browser
that remembered Spanish opened a journal in English and French, English
its primary, in English.
Question: should the browser's preferred language decide here, before
the journal's primary language? Lean: yes, as Rule 18's order reads and
as the fix proposed for [A19](#a19) makes it.
Basis: probe, 2026-12-22. <sup>[f-a20](#fn-a20)</sup>

<a id="a21"></a>
**A21 — "Change Language" opens a home page, not the same screen, when the journal's own address leaves out "/index.php/{path}"** · 🐞 · low.
A journal can be given an address of its own in the site's configuration
file (Settings bullet 6): a host of its own, such as
`http://myjournal.example.com`, or a path such as
`http://www.example.com/myjournal`, the two forms the file's own examples
show. On such a journal, someone who chooses a language in "Change
Language" expects the screen they are on in that language, and gets a
public home page in it: the site's on a site with several journals, the
journal's on a site with one.
Nothing is lost but the place: the same screen, opened again, is in the
chosen language.
The sidebar block's fault ([A3](#a3)) ends on a home page too, from
another cause: the address the block passes on is incomplete, where
"Change Language" passes on the right one and it is not recognised.
Basis: probe, 2026-12-24 and 2027-01-01. <sup>[f-a21](#fn-a21)</sup>

<a id="a22"></a>
**A22 — The French "Before you begin" text a "Forms" tick fills in leaves out the journal's name** · 🐞 · minor.
A manager ticks French under "Forms" on a journal created with English
alone. French authors then read, at the start of "Make a Submission",
"Merci de votre soumission à la revue . Il vous sera demandé …", with a
gap where the journal's name belongs. The manager cannot avoid it: the
box for the journal's French name only comes with the tick.
Once a French name is typed, the Site Administrator's "Reload defaults"
for French (Rule 13) fills the gap. A journal created with French ticked
has its name in the text.
Basis: probe, 2027-01-01. <sup>[f-a22](#fn-a22)</sup>

<a id="a23"></a>
**A23 — After "Reload defaults" the open page still shows the old texts, and saving one of its forms puts them back** · 🐞 · minor.
The Site Administrator presses "Reload defaults" for English, reads the
notice that the language was reloaded, and opens "Privacy Statement" on
the same page. The box should hold the default text; it still reads the
journal's old policy, and "Save" there stores the old policy again. After
a reload of the page, before any save, the box holds the default.
Basis: probe, 2027-01-01. <sup>[f-a23](#fn-a23)</sup>

<a id="a24"></a>
**A24 — "Change Language" closes the submission a user has open and clears the Dashboard's search** · 🐞 · minor.
A Journal Manager, a Section Editor or an Author who has a submission open
from the Dashboard ("View") and chooses a language in "Change Language"
expects the same submission in that language. The Dashboard's list opens
in it instead, with the submission closed. With a search typed, the list
comes back whole and the search box empty.
Nothing is lost but the place, and the browser's Back returns to it in
the first language.
Basis: probe, 2027-01-01. <sup>[f-a24](#fn-a24)</sup>

<a id="a25"></a>
**A25 — On the Settings forms, a box for one language's text runs in the page's direction, not its own language's** · ❓ · minor.
On Settings › Journal a manager who works in English types the Arabic
"Journal title" and the Arabic formatted texts in boxes that run from left
to right. One who works in Arabic gets the English and French boxes
running from right to left.
Question: should each box run in the direction of its own language? Lean:
yes; the text is written and read in that language, whatever the page is
in.
Basis: probe, 2027-01-01. <sup>[f-a25](#fn-a25)</sup>

<a id="a26"></a>
**A26 — The globe icon in "Edit Template" counts languages that have no box there** · 🐞 · minor.
On each box of "Edit Template" (Settings › Workflow › "Emails") the globe
icon should say how many of the window's languages have a text. It also
counts a language that is ticked under "UI" and not under "Forms", which
has no box there. On a journal with English and German under "Forms" and
German off "UI", the icon over the empty German boxes reads "1/2
languages completed"; with French ticked under "UI" alone it reads "2/2
languages completed" over the same empty boxes, and with German then
ticked under "UI" too, "3/2 languages completed".
Basis: probe, 2027-01-01. <sup>[f-a26](#fn-a26)</sup>

### OMP

<a id="omp1"></a>
**OMP1 — A press's line under the site's "Languages" list starts with an asterisk** · ✅ · —.
Under the site's "Languages" list, a press's installation reads "* Marked
locales may be incomplete.", where a journal's and a preprint server's
read "Marked locales may be incomplete."; the asterisks beside the
languages are the same. A wording difference in the press's own text.
Basis: probe. <sup>[f-omp1](#fn-omp1)</sup>

### Retired

<a id="a4"></a>
**A4 — Missing translations show internal names** · ✅ · retired. Overturned: a missing translation is no finding.

<a id="a9"></a>
**A9 — Two scripts of one language carry the same name** · ✅ · retired. Fixed upstream (pkp/pkp-lib#13366).

<a id="a11"></a>
**A11 — A browser that lists only "en-US" does not get English** · ✅ · retired. Not on this version.

<a id="a15"></a>
**A15 — The sidebar "Language" block is not yet seen with two scripts of one language** · ✅ · retired. Overturned: the block names each script, as "Change Language" does.

<a id="a17"></a>
**A17 — Overlapping "Forms" and "Submissions" ticks on one journal: two outcomes not reproduced** · ✅ · retired. Duplicate of A6 (the failure on the server) and A16 (the lost "Metadata").

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2027-01-01: OJS
`1838d13871`, OMP `079b6c4f8` and OPS `807f78b9f5`, each with lib/pkp
`8b5600c3fc`; lib/ui-library `0f33b2fc` (OJS, OMP) and `71c96fb7` (OPS). A
"code read" with an earlier date was read again there and holds. A probe or
test run dated before 2027-01-01 was made on the apps' development line,
unless its note names `stable-3_5_0`; it is kept where the code it passed
through reads the same here. The walks for the issue reports cited under the
findings were made on `stable-3_5_0` too, at the commits their notes name. A
probe dated 2027-01-01 was made on this version at the commits above, with
two agreeing runs on each app unless its note says otherwise, by the scripts
kept in `lines/stable-3_5_0/shared/playwright/checks/U57-stable-3_5_0/` (K1
to K5).
Every class named below is lib/pkp's; no app subclasses a language list, its
rows, its forms or the switching code (RUNBOOK rule 8: one shared code path),
and the apps differ only in the locale texts the notes name. Every live
probe below ran on OJS, OMP and OPS unless its note names fewer apps.

<a id="fn-a"></a>
**a** — The site's list is `PKP\controllers\grid\admin\languages\AdminLanguageGridHandler`, mounted by `lib/pkp/templates/admin/settings.tpl` as the side tab `languages` (`common.languages` "Languages"), which `AdminHandler::siteSettingsAvailability()` shows whatever the number of journals (`'languages' => true`; a one-journal site was not driven, the test installs host dozens). Only `Role::ROLE_ID_SITE_ADMIN` is role-assigned, and `AdminHandler::authorize()` refuses any request made at a journal's address, so the list always runs at the site. Columns: `enable` (`common.enable` "Enable", `selectStatusCell.tpl`), `locale` (`grid.columns.locale` "Locale", `localeNameCell.tpl`, which appends `<span class="pkp_form_error">*</span>` when `incomplete`), `code` (`grid.columns.locale.code` "Code"), `sitePrimary` (`locale.primary` "Primary locale"); foot note `admin.locale.maybeIncomplete`; grid title `common.languages`. Names: `Site::getInstalledLocaleNames()` with `LocaleMetadata::LANGUAGE_LOCALE_WITH`, i.e. the name in the interface language, `common.withForwardSlash` "{$item}/{$afterSlash}", the name in itself; `Locale::getFormattedDisplayNames()` counts the language codes of the list it is naming and, when two share one, passes `$qualified` to `LocaleMetadata::getDisplayName()`, which adds the country and, since pkp/pkp-lib#13366 (merged 2026-09-27 into `main` and `stable-3_5_0`; code read 2026-10-15), the script (`_getLanguageDisplayName()`, ICU's name for language plus script); a locale whose language is on the list once keeps the plain name (A9). "Incomplete" is `LocaleMetadata::isComplete()`, a completeness ratio below 0.9 against English. Counted in the files (a script's count of the filled texts, 2027-01-01), the languages at 0.9 or more beside English are 29 on OJS, 19 on OMP and 9 on OPS; `de` 0.995, 0.990 and 0.991; `fr_CA` 0.963 on OJS, 0.880 on OMP and 0.884 on OPS ([td4](#fn-td4)). The branch of `_canManage()` (one journal on the site, a journal in the request, a manager role) that would add "UI" and "Forms" columns to this list is unreachable for the reason above (UNASSIGNED item 44). The test installs are installed with `installed_locales = en,fr_CA` (`shared/playwright/make-test-config.js`), both supported, English primary (seed-facts). "Working Languages": [User profile](U03-user-profile.md) Rule 7. Live-probed 2026-09-27 (Purpose; Actors rows 1–3; Fields, the site's list; Rules 1, 6): the list headed "Languages" with the columns "Enable", "Locale", "Code", "Primary locale", no button of its own, the rows of English (enabled, primary) and French (enabled), each named by its two names; in the French interface "Langues", "anglais/English"; "French/français (Canada)" beside "French/français" once both were installed; the English row had no arrow, every other row's arrow offered "Remove"; every roster account and a Production Editor typing the site's Settings address got "The current role does not have access to this operation."; an enabled German showed on a journal's "Website Languages", on the site's pages at `index/de`, as a "German" button on the site's forms and among "Working Languages", a disabled German in none of them. Live-probed 2026-10-15 on PKP's default dataset, OJS, OMP and OPS, on `main` (two runs) and `stable-3_5_0` (two runs), as `admin` (Fields, the paragraph on two scripts; A9, A15): with `uz_Latn` installed alone, the site's row "Uzbek/o‘zbek *" (code `uz_Latn`) and a journal's "Website Languages" row "Uzbek/o‘zbek", after "Install Locale" had offered "Uzbek (Latin)/o‘zbek (lotin) (uz_Latn)" beside "Uzbek/o‘zbek (uz)"; with `uz` installed too, "Uzbek (Latin)/o‘zbek (lotin) *" and "Uzbek/o‘zbek *" on the site's list and the same without asterisks on "Website Languages"; with `zh_Hans` and `zh_Hant` installed, "Chinese (Simplified)/中文（简体） *" and "Chinese (Traditional)/中文（繁體） *", and the same without asterisks on "Website Languages"; with the four ticked under "UI" on a scratch journal (Czech ticked earlier in the same run), its "Change Language" read "čeština", "English" (ticked), "o‘zbek", "o‘zbek (lotin)", "中文（简体）", "中文（繁體）". The sidebar block was not read. Test run 2026-11-12, OJS, OMP and OPS (scenario 2): the four names on the site's list and on "Website Languages" and in "Change Language" as above; `uz` removed and the page reloaded, the `uz_Latn` row read "Uzbek/o‘zbek *" on the site's list and "Uzbek/o‘zbek" on "Website Languages"; `uz_Latn` removed too, "Install Locale" offered "Uzbek (Latin)/o‘zbek (lotin) (uz_Latn)". Live-probed 2026-12-14 on OJS, OMP and OPS `main`, two runs each, as `admin`, with `ar`, `fr`, `cnr`, `lol`, `uz` and `uz_Latn` installed for the runs and removed after (Fields, "Locale", the block and the paragraph on two scripts; A15): in English "French/français (Canada) *" beside "French/français *", "Uzbek (Latin)/o‘zbek (lotin) *" beside "Uzbek/o‘zbek *", and "Montenegrin/Montenegrin *", "Mongo/Mongo *", which "Install Locale" had offered as "Montenegrin/Montenegrin (cnr)" and "Mongo/Mongo (lol)"; a scratch journal's "Website Languages" the same without asterisks; with the Uzbek scripts and the French pair ticked under "UI", the visitor's block (`.block_language li`) read "Montenegrin", "English", "français", "français (Canada)", "Mongo", "o‘zbek", "o‘zbek (lotin)" (Chinese not ticked). ICU, through which `LocaleMetadata::getDisplayName()` names a language, has no data for `cnr` or `lol`, so both names fall back to the English one. Removing `uz` left the `uz_Latn` row "Uzbek/o‘zbek *", both cleanup notices reading "Uzbek/o‘zbek locale uninstalled." Live-probed 2027-01-01 (Purpose; Actors rows 1–3; Fields, the site's list, "Website Languages", the paragraphs on two scripts; Rules 1, 6): the list, its columns, names and asterisks as above; with every offered language installed, the rows without an asterisk, English among them, were 29 of 80 on OJS, 19 of 70 on OMP and 10 of 70 on OPS, where the files give one more on OJS and OMP, Norwegian (Bokmål), which is not offered (A14); Swahili, never on the site, was added to a journal's "Submission Languages", ticked, and offered to an author on "Make a Submission". `Locale::getFormattedDisplayNames()` counts within the list it is given: with `uz` and `uz_Latn` installed and `uz` disabled, the site's row stayed "Uzbek (Latin)/o‘zbek (lotin) *" and "Website Languages" read "Uzbek/o‘zbek"; with both enabled and `uz_Latn` alone under "UI", both lists named the script, and "Change Language" and the block read "o‘zbek"; with `uz_Latn` or `zh_Hant` alone, the plain names; `zh_Hans` removed, the other row kept "Chinese (Traditional)/中文（繁體） *" until a reload, then read "Chinese/中文 *".

<a id="fn-b"></a>
**b** — `AdminLanguageGridHandler::installLocale()` opens `PKP\controllers\grid\languages\form\InstallLanguageForm` (`templates/controllers/grid/languages/installLanguageForm.tpl`: `admin.languages.availableLocales` "Available Locales", `admin.languages.installNewLocalesInstructions`, overridden per app with "hosted journals"/"OJS", "hosted presses"/"OMP", "hosted servers"/"OPS", `admin.languages.noLocalesAvailable`, `common.save`). The offered list is `Locale::getFormattedDisplayNames(null, null, LANGUAGE_LOCALE_WITH, false)` (every locale folder the installation ships, the code appended in brackets) minus the installed ones. `saveInstallLocale()`: the form's `validate()` has no rule of its own, `execute()` adds each valid, not yet installed locale to the site's installed and supported lists, runs `Locale::installLocale()`; then `_updateContextLocaleSettings()` re-saves every journal (Rule 3c) and the notice `notification.localeInstalled` shows, also after an empty "Save". A journal's "Website Languages" rows are `$site->getSupportedLocales()` (`ManageLanguageGridHandler::loadData()`), ticked from the journal's own lists. The leave question is the form handler's unsaved-changes check. Live-probed 2026-09-27 (Fields, the window; Rule 2): the window with the per-app sentence, boxes such as "German/Deutsch (de)", "Spanish/español (es)", "Arabic/العربية (ar)", no English or French (Canada), "Cancel" and "Save"; German ticked and saved: the window closed, "All selected locale(s) installed and activated.", the row enabled and not primary, a scratch journal's "Website Languages" with a German row, "UI" and "Forms" unticked; an empty "Save": the same notice, the list unchanged after a reload; with every language installed, the heading, the sentence and "No additional locales are available for installation." with no "Save"; closing the window with German ticked asked the leave question and installed nothing. On the test installs, hosting dozens of journals each, a "Save" took 13–27 s. Live-probed 2027-01-01 (Fields, the window; Rule 2): 78 boxes on OJS (among them "Unknown language/Unknown language (und)"), 68 on OMP and OPS, beside the two installed languages; with a box changed, "Close" and the Escape key asked the leave question, "Cancel" closed the window with no dialog, another address raised the browser's `beforeunload` question, and the list was unchanged each time; a box ticked and unticked again asked too; an unchanged window asked nothing.

<a id="fn-c"></a>
**c** — `LanguageGridCellProvider::getCellActions()`, column `enable`: an enabled row's tick opens `RemoteActionConfirmationModal` with `admin.languages.confirmDisable` (per-app "hosted journals/presses/servers") titled `common.disable` "Disable", posting `disableLocale`; a disabled row's tick posts `enableLocale` directly. The modal's buttons are "OK" and "Cancel". Notices `notification.localeEnabled` "Locale enabled.", `notification.localeDisabled` "Locale disabled."; `disableLocale()` on the primary row answers the error notice `admin.languages.cantDisable` and changes nothing. `_updateLocaleSupportState()` saves the site's supported list and calls `_updateContextLocaleSettings()`, which for every journal intersects `supportedLocales`, `supportedFormLocales`, `supportedSubmissionLocales` and `supportedSubmissionMetadataLocales` with the site's supported list and sets `primaryLocale` to the site's primary when the journal's is outside it; `supportedAddedSubmissionLocales` and the default submission locale are left alone, so the "Submission Languages" row stays. Enabling again changes only the site's list. Live-probed 2026-09-27 (Actors row 2; Rules 3, 3a, 3b, 3c; Side effects): German's untick asked in a window titled "Disable" with "OK" and "Cancel"; "Cancel" left the box ticked after a reload; "OK" showed "Locale disabled."; German's row left a scratch journal's "Website Languages" while its "Submission Languages" row stayed with both boxes empty; a journal whose primary was German took English; ticked again: no question, "Locale enabled.", the journal's row back with every box unticked, its primary still English; English's untick asked the same question and after "OK" showed the Rule 3b notice, the box ticked after a reload; an install, a removal, a disable and an enable each emptied the boxes of a submission language the site lacks, with no notice on the journal's side. Live-probed 2027-01-01 (Actors row 2; Rules 3, 3a, 3b; Side effects): the same, the Escape key leaving the list as it was like "Cancel"; Rule 3c: note td3.

<a id="fn-d"></a>
**d** — Column `sitePrimary` (`radioButtonCell.tpl`, `disabled` when the row is not supported); a non-primary row's radio opens `RemoteActionConfirmationModal` with `admin.languages.confirmSitePrimaryLocaleChange`, titled `locale.primary` "Primary locale", posting `setPrimaryLocale()`, which runs `Repo::user()->dao->changeSitePrimaryLocale($old, $new)` (for `givenName`, `familyName` and `preferredPublicName`: empty values in the new locale deleted, then the old locale's values copied where the new one has none), saves the site and shows `notification.primaryLocaleDefined` with the row's name. The site's pages use `Site::getPrimaryLocale()` when `Locale::getLocale()` finds no address language, session, cookie or browser match (note m). Live-probed 2026-09-27 (Rule 4; Side effects): German's radio asked in a window titled "Primary locale" with "OK" and "Cancel"; "Cancel" left the radios as they were; "OK" showed "German/Deutsch defined as primary locale."; a fresh browser preferring Japanese then opened the site's home at `index/de` in German, one preferring English at `index/en`, and the seeded journal stayed English; a throwaway account with English names only then had its English given and family names in the German boxes of Profile › "Identity", its preferred public name empty in both; English back: "English/English defined as primary locale."; a disabled German's radio was grayed out and a press did nothing. Live-probed 2027-01-01 (Rule 4; Side effects): the same question, notice and landing pages; a German given name already there was kept while the empty family name beside it was filled.

<a id="fn-e"></a>
**e** — `LanguageGridRow::initialize()` adds `uninstall` (`grid.action.remove` "Remove", `RemoteActionConfirmationModal` `admin.languages.confirmUninstall`, per-app wording, titled "Remove") only for the Site Administrator, only without a journal in the request and only on a non-primary row. `uninstallLocale()` refuses the primary row, removes the locale from the site's installed and supported lists, calls `_updateContextLocaleSettings()`, `Locale::uninstallLocale()` (`emailTemplate\DAO::deleteEmailTemplatesByLocale()`: the locale's rows of `email_templates_settings`, every journal's edited texts, and of `email_templates_default_data`), then shows `notification.localeUninstalled` "{$locale} locale uninstalled." with the row's name. Live-probed 2026-09-27 (Actors row 3; Rule 5): the English row carried no arrow; German's "Remove" asked in a window titled "Remove" with "OK" and "Cancel"; "Cancel" kept the row after a reload; "OK" showed "German/Deutsch locale uninstalled.", the row gone after a reload and gone from two scratch journals' "Website Languages" (a "Submission Languages" row kept with empty boxes), "Install Locale" offering "German/Deutsch (de)" again; while German was primary, English's arrow offered "Remove" and German's row had none. Live-probed 2027-01-01 (Actors row 3; Rule 5): the same, for an enabled and for a disabled language.

<a id="fn-f"></a>
**f** — The journal's tab is `lib/pkp/templates/management/website.tpl`, tab `setup` (`navigation.setup` "Setup"), side tab `languages` (`common.languages`), which loads `PKP\controllers\grid\settings\languages\ManageLanguageGridHandler` (title `manager.language.websiteLanguages` "Website Languages"; columns "Locale", "Code", `contextPrimary` "Primary locale", `uiLocale` `manager.language.ui` "UI", `formLocale` `manager.language.forms` "Forms"; OJS and OPS override the two keys with the same words) and `SubmissionLanguageGridHandler` (title `manager.language.submissionLanguages` "Submission Languages"; columns "Locale", "Code", `defaultSubmissionLocale` `common.default` "Default", `submissionLocale` `manager.language.submissions` "Submissions", `submissionMetadataLocale` `manager.language.submissionMetadata` "Metadata"; action `manager.language.gridAction.addLangauage` "Add/Remove Languages"). Both extend `LanguageGridHandler`, whose ops are role-assigned to `ROLE_ID_MANAGER` and `ROLE_ID_SITE_ADMIN` under `ContextAccessPolicy` and `CanAccessSettingsPolicy` (the settings-access gate of [Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)). The Settings wizard is `AdminHandler::wizard()` rendering `lib/pkp/templates/admin/contextSettings.tpl` (page heading `manager.settings.wizard` "Settings Wizard", tab `manager.setup`: "Journal Settings" OJS, "Setup" OMP, "Server Settings" OPS), whose `languages` side tab loads the same two lists with `context=$editContext->getPath()`; the row action is `ContextGridRow`'s `grid.action.wizard` "Settings wizard". Each cell is an `AjaxAction`: the change is saved on the click and a trivial notification shows at the top right; a refusal answers `JSONMessage(false, …)`, which `$.pkp.classes.Handler::handleJson()` shows with the browser's `alert()`. Live-probed 2026-09-27 (Actors row 4; Fields; Rule 7; Settings bullet 4): as the seeded journal's Journal Manager, "Website Languages" (French "UI" only; English primary, "UI" and "Forms"; the names without the site list's asterisk) above "Submission Languages" (English with "Default", "Submissions", "Metadata"); every change's notice "Locale settings saved." at the top right, no "Save" button; the Journal Manager, the Editor (OJS, OMP) and a Production Editor opened the tab, while the Section Editor, the assistants, the Reviewer, the Author, the Reader and an Editor or Production Editor with "Permit changes to Settings" off got "The current role does not have access to this operation." and no "Settings" in their side menu; in Settings › Users & Roles › "Roles" the Editor and Production Editor roles had the box ticked and the Section Editor's was unticked and grayed out; the Hosted Journals row arrow offered "Edit", "Remove", "Settings wizard", which opened "Settings Wizard" on "Journal Settings" / "Setup" / "Server Settings" with the side tab "Languages" holding the same two lists; a "Forms" tick there showed "Locale settings saved." and held on the journal's own tab; a Journal Manager typing the wizard's address got the refusal. Live-probed 2027-01-01 (Actors row 4; Fields, "Website Languages"; Rule 7; Settings bullet 4): the same for every role named above, in the Settings wizard too; "Permit changes to Settings" ticked and grayed out on Journal Manager, unticked in "Create New Role" at every permission level; unticked on a manager-level role, "Settings" left its menu and the typed address was refused. The Site Administrator's reach: note td1.

<a id="fn-g"></a>
**g** — `PKPContextService::add()`: `primaryLocale` defaults to the site's, `supportedLocales` to the site's supported list when the form sent none; `supportedFormLocales` is set to `[primaryLocale]`, `supportedDefaultSubmissionLocale` to the primary locale, and `supportedAddedSubmissionLocales`, `supportedSubmissionLocales` and `supportedSubmissionMetadataLocales` to `[default]`. The create form (`PKPContextForm`) adds "Languages" (`common.languages`) and "Primary locale" only when no journal is being edited and the site has more than one language; seed-facts has the form requiring both (2026-09-23, U07 claim check K2). The seeded journal: `apps/<app>/playwright/fixtures/bootstrap.js` `supportedLocales: ['en', 'fr_CA']`, primary `en`; seed-facts "`fr_CA` is a UI language but not a form language" (2026-09-03) and "A new context lists its primary language alone" (2026-09-24). Live-probed 2026-09-27 (Rules 8, 8a; A7): a journal created with English and French under "Languages" and English as "Primary locale" had both under "UI", English alone under "Forms" and on "Submission Languages" with its three ticks; created with English alone, a French row with nothing ticked; with French disabled on the site, the form asked neither "Languages" nor "Primary locale" and the journal had English under "Primary locale", "UI" and "Forms". A journal created with French under "UI" (on screen or through the test tooling) showed a signed-out visitor the French privacy statement and "For Readers", "For Authors", "For Librarians" texts at `…/fr_CA/about/privacy` and `…/fr_CA/information/…` while its "Privacy Statement" form had no language button; one created with English alone and French ticked later under "UI" only showed the English text there. Live-probed 2027-01-01 (Rules 8, 8a): the same on journals, presses and servers made on the create form. A preprint server's Settings › Website › "Setup" had no "Information" side tab and `/information/readers`, `/authors` and `/librarians` answered "404 Not Found"; on OJS and OMP the French texts showed.

<a id="fn-h"></a>
**h** — "UI" posts `saveLanguageSetting` with `setting=supportedLocales`. The block and "Change Language" read the journal's `getSupportedLocales()`; addresses carry the language when `PKPPageRouter::_getContextAndLocales()` returns more than one (`PKPPageRouter::url()`); the alternate links are `PKPTemplateManager`'s `<link rel='alternate' hreflang=…>` headers under the same condition. Live-probed 2026-09-27 (Rule 9): on a scratch journal with English alone and the block placed, the bare home stayed bare, with no block, no alternate links and an initials menu opening with "Edit Profile"; French ticked under "UI" ("Locale settings saved."): the bare address landed on `…/en/index`, the block listed "English", "français", alternate links for en, fr-CA and x-default, the editorial addresses carried `/en/`, the menu opened with "Change Language"; French unticked: a visitor who had been reading in French got the bare home in English, `…/fr_CA/about` landed on `…/about`, and the block, the alternates and "Change Language" were gone. Live-probed 2027-01-01 (Rule 9): the same.

<a id="fn-i"></a>
**i** — "Forms" posts `saveLanguageSetting` with `setting=supportedFormLocales`; on a tick it runs `PKPContextService::restoreLocaleDefaults()` (which also calls `Locale::installLocale()`). The default texts are the context schema's multilingual props with a `defaultLocaleKey`: `authorGuidelines`, `authorInformation`, `beginSubmissionHelp`, `contributorsHelp`, `detailsHelp`, `forTheEditorsHelp`, `librarianInformation`, `openAccessPolicy`, `privacyStatement`, `readerInformation`, `reviewHelp`, `reviewerSuggestionsHelp` (OJS, OMP), `submissionChecklist`, `uploadFilesHelp`, plus `lockssLicense` and `clockssLicense` on OJS (`lib/pkp/schemas/context.json` and each app's `schemas/context.json`); `openAccessPolicy` and the two licenses have no box on any Settings page (Settings › Distribution holds "Publishing Mode"/"Posting Mode", "Enable OAI" and, on OJS, two LOCKSS/CLOCKSS enable boxes), and OJS's LOCKSS page prints the fixed English line "LOCKSS system has permission to collect, preserve, and serve this Archival Unit." at `/en/` and `/fr_CA/` alike. `restoreLocaleDefaults()` merges the default over the language's value, yet a text already typed survives the tick on screen: the grid's own save afterwards writes back the journal it loaded before, texts included (`PKPContextService::edit()` writes the whole context it is given, the write that loses a change across two requests, A16). The answer carries the global event `set-form-languages`, which `lib/ui-library/src/components/Container/Container.vue` hands to every form on the page; the "Date & Time" form's `FieldRadioInput.vue` then fails in `isInputSelected` (A5). Every "Forms" cell is live on every row (`supported` is always true on this list), whatever "UI" says. The older windows' per-language boxes are the form builder's multilingual fields. Live-probed 2026-09-27 (Rules 10, 10a, 10b): before the tick the "Privacy Statement" form had no language button; after it, "French" on "Privacy Statement", "Information", "Author Guidelines" and the rest, on the same page without a reload and after one, and "Date & Time" still took a click; the section window (OJS, OPS) and the navigation-item window gained a French title box; on a journal with French under "UI", English alone under "Forms", `…/fr_CA/about/privacy` showed the English text under French headings; French ticked under "Forms" without "UI" saved and the form gained "French", and "UI" unticked with "Forms" ticked saved too; the French privacy box held the French default on OJS and OMP (OPS: [U07 OPS3](U07-journal-identity-and-about-pages.md#ops3)), the author guidelines and wizard help texts were filled; "Notre politique." typed in the French "Privacy Statement" and saved stayed, on the form after a reload and on the public page, after French was unticked and ticked again under "Forms", after French (Canada) was added on "Submission Languages" and its "Submissions" ticked, and after "Metadata" was unticked and "Submissions" ticked again (two runs on each app). Test runs 2026-09-27 (Rule 10b; every run on each app, OPS also with "Privacy Statement" opened before the tick and not): without a reload the French "Privacy Statement" box was empty, "1/2 languages completed" under both boxes, while the journal already held the French default; after a reload the box held the French default (OJS, OMP) or `##default.contextSettings.privacyStatement##` (OPS). Live-probed again 2026-11-27 (Rule 10a; two runs on each app): "Notre politique." saved in the French "Privacy Statement" stayed, on the form and in the database, through a "Forms" untick and re-tick and a "Submissions" tick; the box emptied and saved lost its French text, and after a "Forms" untick and re-tick held the French default (OJS, OMP) or `##default.contextSettings.privacyStatement##` (OPS). Live-probed 2027-01-01 (Rules 10, 10a, 10b; A22): the same; on a journal created with French under "UI", a "Forms" tick showed the French texts at once with "2/2 languages completed"; "Privacy Statement" and "Information" saved on the same page with the French boxes empty left the stored French defaults as they were. Test runs 2027-01-01 (Rule 10b), three apps: "Save" on "Privacy Statement", pressed before a reload with the French box empty, filled that box at once with the French default (OJS, OMP) or `##default.contextSettings.privacyStatement##` (OPS); on OMP both boxes then read "2/2 languages completed". `Form.vue` `success()` (ui-library) puts the server's answer back into the saved form's own fields.

<a id="fn-j"></a>
**j** — `LanguageGridHandler::setContextPrimaryLocale()` (an `AjaxAction`, no question): adds the locale to `supportedLocales` and `supportedFormLocales`, sets the primary locale and shows `notification.localeSettingsSaved`; it does not call `restoreLocaleDefaults()`. `saveLanguageSetting()` refuses unticking `supportedLocales` or `supportedFormLocales` on the primary locale with `notification.defaultLocaleSettingsCannotBeSaved`, shown by the browser's alert (note f). Live-probed 2026-09-27 (Rules 11, 12; Side effects): French's "Primary locale" pressed: no question, "Locale settings saved.", French ticked under "Primary locale", "UI" and "Forms", English keeping its boxes; Settings › Journal › "Masthead" then offered "English" as the other language and "Save" with the French title empty was refused with "This field is required."; a first visit from a browser preferring German landed on `…/fr_CA/index`; unticking "UI" or "Forms" on the primary row raised the alert "The language setting could not be saved. All options need to be enabled." and the box stayed ticked after a reload; on a journal created with English alone, French made primary left the French "Privacy Statement" box empty. Live-probed 2027-01-01 (Rules 11, 12): the same; on the page "Primary locale" was pressed on, "Privacy Statement" had no language button until a reload. Test runs 2027-01-01 (Rule 11), three apps: no language button on "Privacy Statement" before the reload; after it, an "English" button, "French" being plain text beside it, and the French box empty.

<a id="fn-k"></a>
**k** — `LanguageGridRow::initialize()` adds `reload` (`manager.language.reloadLocalizedDefaultSettings` "Reload defaults", `RemoteActionConfirmationModal` `manager.language.confirmDefaultSettingsOverwrite`, per-app "journal/press/server settings", titled "Reload defaults") only when `Validation::isSiteAdmin()` and a journal is in the request; with no action a row gets no arrow. `ManageLanguageGridHandler::reloadLocale()` is role-assigned to managers too but nothing links it for them (A2). `reloadLocale()` runs `restoreLocaleDefaults()` and shows `notification.localeReloaded` "{$locale} locale reloaded for {$contextName}.". Live-probed 2026-09-27 (Actors row 5; Fields; Rule 13; A2): the Site Administrator's rows carried an arrow offering "Reload defaults", on the journal's tab and in the Settings wizard; the rows of the Journal Manager, the Editor and a Production Editor carried no arrow; "Our own policy." typed in the English "Privacy Statement" and saved; "Reload defaults" on English asked in a window titled "Reload defaults" with "OK" and "Cancel"; "Cancel" sent nothing; "OK" showed "English/English locale reloaded for {journal name}." and the English "Privacy Statement" read the default text after a reload. Live-probed 2027-01-01 (Actors row 5; Rule 13; A2, A23): the same on the tab and in the Settings wizard, with both languages.

<a id="fn-l"></a>
**l** — `SubmissionLanguageGridHandler::loadData()` lists `supportedAddedSubmissionLocales`, named by `Locale::getSubmissionLocaleDisplayNames()` (the Weblate language list, every language of the world) as "{name}/{name in itself}"; rows are plain `GridRow`s with no action. "Add/Remove Languages" opens `AddLanguageForm` (`templates/controllers/grid/languages/addLanguageForm.tpl`: `admin.languages.availableLocales`, `manager.language.submission.form.description`, labels "[ {code} ] {name}", the current ones checked); `validate()` refuses an empty choice with `manager.language.submission.from.error`; `execute()` drops unticked languages from the three lists and, when the default was dropped, makes the first of the sorted codes the default and adds it to both lists; the notice is `notification.submissionLocales`. In `saveLanguageSetting()`: a `supportedSubmissionLocales` tick adds the locale to `supportedSubmissionMetadataLocales` when missing and then runs `restoreLocaleDefaults()`; a `supportedSubmissionMetadataLocales` untick also removes it from `supportedSubmissionLocales`; unticking either on the default locale answers `notification.defaultLocaleSettingsCannotBeSaved`. `setDefaultSubmissionLocale()` adds the locale to both lists. The wizard's choice is `StartSubmission::addLanguage()`, shown with two or more submission languages; `Repo::submission()->add()` gives a submission without a language the default one. Live-probed 2026-09-27 (Fields; Rules 14–16): the window titled "Add/Remove Languages", "Available Locales", "Select submission and metadata languages.", 799 boxes such as "[ de ] German" and "[ fr_CA ] French (Canada)", the listed ones ticked, "Cancel" and "Save"; German and French (Canada) saved: "Submission locales updated.", the rows "German/Deutsch" and "French (Canada)/français (Canada)" with nothing ticked; an empty "Save" showed "At least one locale needs to be selected." at the top right with the window still open and the list unchanged; closing the window with a box changed asked the leave question and saved nothing; German's "Submissions" ticked "Metadata" too, "Metadata" unticked took "Submissions" with it, "Submissions" unticked left "Metadata"; the Default row's untick raised the Rule 12 alert; French (Canada) as the Default unticked in the window made German the Default with both boxes, English not; German's "Default" pressed ticked both its boxes; with English and German under "Submissions", "Make a Submission" asked "Submission Language" with "German" and "English", neither preselected, and a submission begun in English offered German boxes on its Details step; with German alone the wizard asked nothing. Live-probed 2026-11-27 (Fields; two runs on each app): with a box ticked in the open "Add/Remove Languages" window, opening Settings › Journal's address (`…/en/management/settings/context`) raised the browser's `beforeunload` question; accepted, the page reloaded with the submission language lists unchanged in the database. Live-probed 2027-01-01 (Fields, "Submission Languages" and the window; Rules 14–16): the same. After an empty "Save" the window showed the stored languages ticked, and a second "Save" answered "Submission locales updated."; the ways out of the window are those of note b. With French (Canada) the "Default" beside English, French unticked and Afrikaans ticked in one "Save" made Afrikaans the "Default", and Afrikaans unticked with Zulu ticked made English the "Default". "Default" pressed on a language with neither box ticked, and "Metadata" ticked alone, stored no default text.

<a id="fn-m"></a>
**m** — Addresses: `PKPPageRouter::url()` adds `_getLocaleForUrl()` after the journal's path when `_getContextAndLocales()` lists more than one locale (the site's list for the site's own pages). `PKPPageRouter::_setLocale()` redirects a bare address, an address whose language the journal does not support and, on a one-language journal, an address with a language to the same path with the language `Locale::getLocale()` picks (or none), and stores the language of a well-formed address in the session and the `currentLocale` cookie; a segment that is no known locale code is not read as a language at all, so the page handler gets it and answers 404. `Locale::getLocale()` picks, in order: the address's language when supported, the session's, the `currentLocale` cookie, `getPreferredLocale()` (the browser's Accept-Language matched against the journal's languages, the primary first); `setLocale()` falls back to the primary language for anything unsupported. Live-probed 2026-09-27 (Rules 17, 18; Settings bullet 5): on a two-language journal every public and editorial address carried `/en/`, the site's pages `/index/en/…`; a bare address landed on `/en/` in a fresh English browser and on `/fr_CA/` after a French visit; `…/fr_CA/about` switched the visit, on another journal of the site and the site's home too; `/de/`, `/es/`, `/ja/` forwarded to the same page in the Rule 18 language; `/fr_FR/` and `/xx/` showed "404 Not Found"; a one-language journal forwarded `/en/`, `/fr_CA/` and `/de/` to the bare address; `/en/about` with French remembered read English; a French choice held across signing in and out, a new tab and a browser reopened with only its lasting cookies (the choice rides the 30-day session cookie; a fresh browser signing in as the same account read the primary language); browsers preferring English, French (Canada), Japanese, "ja, fr-CA, en" and "de, en" read English, French, the primary, French and English; "fr-FR, fr" read French (Canada); a one-language journal read English whatever the browser. Live-probed 2026-12-21 on OJS, OMP and OPS `main`, two runs each (Rules 17d, 18; A19, A20): with French chosen on a two-language journal, an English-only journal's home, About, OAI ListSets, sitemap and Atom feed answered in English (`lang="en"`), and with English chosen there, a French-only journal's home and About read French (`lang="fr-CA"`), signed out and, for a Journal Manager of the three journals, signed in and after signing out and in again; the English-only journal's `/en/about` (302 to `/about`) then made the two-language journal's bare address open `/en` (the `currentLocale` cookie read `en`), where without it the bare address kept `/fr_CA`. `PKPPageRouter::_setLocale()` stores the language of an address with one before forwarding, but returns early on a one-language journal's well-formed (bare) address, so a remembered language that journal lacks is never replaced (A19). The two-language end, which needs a third language installed on the site, is note f-a20's. Live-probed 2027-01-01 (Rules 17, 18; Settings bullet 5): the same; on an English-only journal `/en/about`, `/fr_CA/about` and `/de/about` each made a two-language journal's bare address open in English afterwards, and on a French-only journal the same addresses made it open in French, where a bare address changed nothing. On a journal with French primary and English offered, `Accept-Language` "en-US" alone, "en-CA" alone and "en-US, en" each opened English, also with the browser's own language set and no header written; "fr-FR" alone opened French (Canada) on a journal with English primary.

<a id="fn-n"></a>
**n** — `plugins/blocks/languageToggle/templates/block.tpl` (identical in the three apps): shown when `enableLanguageToggle` (more than one locale), heading `common.language` "Language", one `<li>` per locale with the class `current` on the language being read (it changes nothing on screen), each link `user/setLocale/{code}?source={server name}{request address}`. `LanguageToggleBlockPlugin::getContents()` names the journal's (or, at the site, the site's) supported locales with `LANGUAGE_LOCALE_ONLY`, each in its own language; OMP's copy differs only in the installer's session-less branch. `PKPPageRouter::_setLocale()` rebuilds the return address from `source` and falls back to the site's `/index/{code}` when that address does not start with the installation's own base address (A3). Live-probed 2026-09-27 (Fields; Rule 19): the heading "Language" ("Langue"), the links "English" then "français", the two entries alike in every computed style; the block on the home, About, Search, Login and Register pages and the Archive (OJS) or Catalog (OMP), signed out and as a Reader; nothing on a one-language journal or where the block is not placed; the seeded journal has none placed; Chinese installed in both scripts and ticked under "UI" on a scratch journal: "中文" twice in the block and in "Change Language", "Chinese/中文" twice on the journal's list (before pkp/pkp-lib#13366; A9, A15). Live-probed 2026-12-14 (Fields; A15): see note a; the block's heading read "Jezik / Language" in Montenegrin. Live-probed 2027-01-01 (Fields; Rule 19): the block on the home, About, "Submissions", "Editorial Masthead", "Contact", "Privacy Statement", Search, Login, lost password and Register pages, the Archive, Catalog or preprint list and an item's page; none on the "404 Not Found" page. The pages that show a file were not read for it: [Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md) Rule 15d.

<a id="fn-o"></a>
**o** — `lib/ui-library/src/components/TopNavActions/TopNavActions.vue`: when `getSupportedLocalesList()` has more than one entry, the menu opens with `common.changeLanguage` "Change Language" and one link per locale, the `Complete` icon beside `currentLocale`; each link is `user/setLocale/{code}?source=` followed by the page's own address, not encoded. The list is `pkp.context.supportedLocales`, which `PKPTemplateManager` fills with the journal's `getSupportedLocaleNames(LANGUAGE_LOCALE_ONLY)`, or the site's on the site's pages, named there in the interface language. [Navigation menus & site chrome](U08-navigation-menus-and-site-chrome.md) Rule 28 lists the menu. The Website Settings page turns `#setup/languages` into `#languages` on a reload, and `…/website#languages` opens on "Appearance". Live-probed 2026-09-27 (Fields; Rule 20; Actors row 6): for the Journal Manager, the Section Editor, an assistant, the Reviewer, the Author and the Site Administrator on a journal, the menu opened with "Change Language" ("Changer la langue"), "English", "français", the tick beside the language being read; on Site Settings "English", "French" in English and "anglais", "français" in French (the French reading on OMP and OPS); choosing reopened the same Dashboard view, Profile and Site Settings in the chosen language; from Settings › Website › "Setup" › "Languages" the page reopened on "Appearance" › "Theme"; a one-language journal's menu opened with "Edit Profile"; a Reader signed in onto the public home, was refused the Dashboard's "My Submissions", and found "Change Language" in Profile's menu. Test runs 2026-09-27 (Fields; Rules 20, 20a; A12): on Administration (`index/en/admin`) the menu read "Change Language", "English" (ticked), "français", and after "français" was chosen (`index/fr_CA/admin`) "Changer la langue", "English", "français" (ticked), on the three apps; "Hosted Journals" the same, Site Settings "English", "French" (three apps), in French "anglais", "français" (OPS). On OPS, three runs and a by-hand read: the menu's link carries the page's address with its fragment; chosen after "Setup" was pressed (`…/website#setup`) the page reopened on "Configuration" › "Langues", after "Languages" was pressed (`…/website#languages`) or before any fragment on "Apparence" › "Thème". Live-probed 2026-12-21 on OJS, OMP and OPS `main`, two runs each (Rules 20, 20a, 20b): after "Setup" (`…/website#setup`), French reopened on "Configuration" › "Renseignements" on OJS and OMP, whose "Setup" side tabs read "Renseignements", "Langues", "Menus de navigation", …, and on "Configuration" › "Langues" on OPS; with no tab pressed and after "Languages", on "Apparence" › "Thème". On a two-language journal the Journal Manager's menu read "Change Language", "English", "français", "Edit Profile", "Logout", and "français" reopened the same Dashboard view (`…/fr_CA/dashboard/editorial?currentViewId=assigned-to-me`); on an English-only journal it read "Edit Profile", "Logout"; on Administration as `admin`, "Change Language", "English", "français", "Edit Profile", "Logout", and after "français" (`index/fr_CA/admin`) "Changer la langue", "English", "français", "Modifier le profil", "Se déconnecter"; a Reader of that journal signed in onto `…/en/index` with no initials menu, and Profile's "français" reopened `…/fr_CA/user/profile`. On "Appearance" › "Theme" the unchecked "Typography" radio "Noto Serif" (`notoSerif`) was checked and not saved, then "français" pressed: the page reopened in French with no dialog of the page's or the browser's, and back in English the radio was unchecked. Live-probed 2026-12-14 on OJS, OMP and OPS `main`, two runs each (Fields; A12): "Change Language" on a scratch journal read "Montenegrin", "English", "français", "français (Canada)", "Mongo", "o‘zbek", "o‘zbek (lotin)" in English; on "Site Settings" "Arabic", "English", "French", "French (Canada)", "Mongo", "Montenegrin", "Uzbek", "Uzbek (Latin)" in English; the Administration page's "Montenegrin" link (`/index/en/user/setLocale/cnr?source=…`) opened `/index/cnr/admin`. Live-probed 2027-01-01 (Actors row 6; Fields; Rules 20, 20a to 20c; A24): the same menu at every level; the same screen reopened for a Dashboard view, the Settings pages, "Users & Roles", "Tools", the statistics, "Announcements", Profile, Administration, "Hosted Journals" and "Site Settings"; the wizard, left on "Upload Files", reopened on "Details"; a Reader, refused the Dashboard, found the menu on Profile and on "Make a Submission", which reopened as "Faire une soumission".

<a id="fn-p"></a>
**p** — Application texts come from the language's translation files through `Locale::translate()`; the editorial screens load theirs from `api/v1/_i18n/ui.js?hash=…` (`PKP\API\v1\_i18n\I18nController`, public, cached a year, the hash changing with the language's texts). A key missing from the language's bundle returns `'##' . $key . '##'`; no fallback to another language is tried (a missing-key handler is set only while email texts are installed). That is PKP's stated design: `pkp/pkp-lib#784` added the `Locale::translate` hook so that a plugin ("Default Translation") can supply the English text. Live-probed 2026-09-27 (Rules 21, 21a): the public menus in French ("Numéro courant", "Archives", "À propos" on OJS; "Catalogue", "À propos" on OMP; "Archives", "À propos" on OPS) and the About headings in French; the seeded journal's Journal Manager in French saw "Assignées à moi (0)" and the side menu "Tableau de bord éditorial", "Résultats de recherche", "Assignées à moi"; a text the French files lack showed its key between hash signs, with no English stand-in. On this version `lib/pkp/locale/fr_CA` has no `notification.submissionLocales` ("Submission locales updated.") and no `manager.language.submission.from.error` ("At least one locale needs to be selected."), in any app ([td8](#fn-td8)). Live-probed 2027-01-01 (Rules 21, 21a, 21d): eleven public and seven editorial screens followed the language, and the Atom, RSS, OAI and sitemap outputs; missing texts showed their codes in Montenegrin, Mongo and Japanese. The names of Rule 21d: note td2. Test runs 2027-01-01 (Rule 21), three apps, on scratch journals with French under "UI" and English alone under "Forms": a Reader's header menu on a French page read "Current", "Archives", "About" (OJS), "Catalog", "About" (OMP) and "About" (OPS), with "Submissions" under "About", and the page it opened was headed "Soumissions".

<a id="fn-q"></a>
**q** — `PKPTemplateManager` assigns `currentLocaleLangDir` from `LocaleMetadata::isRightToLeft()`, and the editorial pages receive the journal's right-to-left languages as `rtlLocales`. Live-probed 2026-09-27 (Rule 21b): with Arabic installed and ticked under "UI" on a scratch journal, the journal's `/ar` home had `lang="ar"` and a right-to-left body, the sidebar at the left and the main column at the right (the reverse in English), and the editorial Settings page in Arabic ran right to left too; `<html>` carries no `dir`. The direction comes from `dir` on `<body>`: lib/pkp's `templates/frontend/components/header.tpl` and `templates/layouts/backend.tpl` print `<body … dir="{$currentLocaleLangDir}">`, which the reader pages' own templates (`plugins/generic/pdfJsViewer/templates/display.tpl`, `plugins/generic/htmlArticleGalley/templates/display.tpl`, OMP's `htmlMonographFile` and `pdfJsViewer` copies) leave out of the `<body>` they print. Arabic was removed after. Live-probed 2026-12-14 on OJS, OMP and OPS `main`, two runs each, signed out on a scratch journal offering English and Arabic, and as its manager (Rule 21b): in Arabic the home and the article's, book's or preprint's page had `lang="ar"` and `<body dir="rtl">` (computed `rtl`), the sidebar at x 60 and the main column at x 360 (in English the main column at x 60, the sidebar at x 920); the Dashboard and Settings › Website `<body dir="rtl">`, the side navigation at x 944 and the initials menu at x 0 (in English x 0 and x 1224); in English the body carries `dir="ltr"`. The OJS PDF and HTML reader pages, the OPS PDF reader page and OMP's PDF and HTML view pages in Arabic: `lang="ar"`, no `dir` on `<html>` or `<body>`, computed `ltr`, the return arrow at x 0 and "تنزيل" at x about 1190, the PDF viewer's frame `dir="ltr"`, the HTML document inside `lang="en"`; "تنزيل" downloaded the PDF and the arrow opened the item's page, right to left. OPS's HTML galley downloads "preprint.html" and opens no page. OMP's PDF view page logged "PDFJS is not defined" in both languages ([Monograph landing page](U69-monograph-landing-page.md#a23), its A23). Live-probed 2026-12-31 in Arabic, Hebrew and Persian, two runs, signed out: the category's page ([Categories](U16-categories.md#a29), its f-a29) was 3220 px wide in a 1280 px window on OJS and OPS; at 767 px and below, and on OMP at every width, it fit. Live-probed 2027-01-01 (Rule 21b): all six right-to-left languages on offer (Arabic, Central Kurdish, Hebrew, Pashto, Persian, Urdu) turned the home page and the Dashboard; in Arabic the reader pages named in the rule stayed left to right, an OJS issue's PDF page among them. Widths in Arabic: a category's page on OJS and OPS 3220 px in a 1280 px window, also too wide at 768 and fitting at 767; the Search page on OJS and OPS 3220 px at 1280, the one width measured; the site's home on the three apps 3220 px at 1280, 2748 at 768 and 2767 at 767. Every other public page read, and a press's category and Search pages, fit. Cause read in the code and not tested by a change: `.pkp_screen_reader { left: -2000px }` in the default theme.

<a id="fn-r"></a>
**r** — `Locale::installLocale()` runs `emailTemplate\DAO::installEmailTemplateLocaleData()` for the locale (deletes and re-inserts the site-wide default rows of `email_templates_default_data`) and the `Locale::installLocale` hook; removal is note e. The "Forms" tick, the "Submissions" tick of Rule 15a and "Reload defaults" call `restoreLocaleDefaults()`, which calls `Locale::installLocale()` again. [Emails management](U56-emails-management.md) Rule 20 shows one text per form language. Live-probed 2026-09-27 (Side effects): before German was a form language, "Submission Confirmation" (OPS "Submission Acknowledgement (Pending Moderation)") › "Edit Template" offered English alone; with German ticked under "UI" and then "Forms", a "German" button with the German subject "Vielen Dank für Ihre Einreichung bei {$contextName}" and body; "Unser Text." typed in the German body stayed through an untick and re-tick of "Forms"; German removed, installed again and ticked under "UI" and "Forms": the default German body was back. With "Forms" alone the German boxes are empty (A13, note f-a13). Live-probed 2027-01-01 (Side effects): a removal left no German default email text, and an install brought them all back; a German body the manager typed outlived a disable and an enable and was deleted by a removal; "Forms", the "Submissions" tick of Rule 15a and "Reload defaults" wrote the shared email rows again, a "UI" tick, an untick and "Primary locale" did not.

<a id="fn-s"></a>
**s** — Scenario seeding. Every scenario runs on OJS, OMP and OPS. The Site Administrator is the installer's `admin` (password `admin`, `docs/process/users.md`); every other account is a throwaway `users[]` entry of `POST scenarios/context` (password the username twice, email `<username>@mail.test`), and every scratch journal (press, preprint server) comes from the same request, its languages set with `context.supportedLocales` ("UI"), `context.supportedFormLocales` ("Forms"), `context.supportedSubmissionLocales` ("Submissions" and "Metadata") and `context.primaryLocale`, and the block placed with `sidebar: ['languagetoggleblockplugin']` (scenarios.md). A context created without `supportedFormLocales` has its primary language alone under "Forms"; created with French under "UI" it already holds the French default texts (Rule 8a, note g), so scenarios 4 to 7 seed `supportedLocales: ['en']`, and scenario 5's second journal and scenario 8's first `['en', 'fr_CA']`. Scenarios 1 to 3 change the site's language list, which every journal of the install reads (Rules 3a, 3c): each is `@solo` (harness.md "Project chain") and puts back what it changed in a `finally`, even when it fails midway (German removed, and in scenario 2 Montenegrin and whichever Uzbek and Chinese languages are still installed; in scenario 3, English made the site's primary language again first). No harness key installs a language, so scenarios 2 and 3 install German through the "Install Locale" window before their steps and seed their German journals after it, scenario 2 ticking `uz`, `uz_Latn`, `zh_Hans`, `zh_Hant` and `cnr` ("Montenegrin/Montenegrin (cnr)", note a) in the same "Save"; a site change takes 13–27 s on the test installs (note b). Scenario 1: one scratch journal with a `manager`; the email is "Submission Confirmation" on OJS and OMP and "Submission Acknowledgement (Pending Moderation)" on OPS (note r). Scenario 2: every scratch context enrolls `admin` as a manager (scenarios.md), the role its Settings › Website needs on OMP and OPS (note td1); the first journal with `supportedLocales` `['en', 'de', 'uz', 'uz_Latn', 'zh_Hans', 'zh_Hant', 'cnr']`, `supportedFormLocales` and `supportedSubmissionLocales` `['en', 'de']` and `sidebar: ['languagetoggleblockplugin']`, its block read on the journal's home page (`.block_language li`, note a), the second with `primaryLocale: 'de'` and `supportedLocales: ['de', 'en']`. Scenario 3: a scratch journal whose `reader` is Nora Lindqvist (`givenName` Nora, `familyName` Lindqvist, stored under English); her site-level Profile is `index/user/profile`; the two visitors are browser contexts sending `Accept-Language` `ja` and `en`. Scenario 4's `author` has a draft from `POST scenarios/submission` with `submitted: false` and `participants: []`, seeded before its first step. Scenario 6's visitors send `de`, `en` and, the third, `en-US` alone. Scenario 7 adds an `author` to the `manager`; its "Left for another address" question is the browser's `beforeunload` dialog, accepted, on a `page.goto()` of Settings › Journal's address, `{journal address}/en/management/settings/context` (note l); scenarios 5 and 7 both tick French (Canada) early and run one after the other, not at once (A6, note f-a6), while scenario 4's "Metadata" tick and "Default" press install nothing (note l); scenario 7's languages are `fr_CA`, `af` and `sw`, and a site change takes Swahili's ticks away (Rule 3c), so it never runs beside scenarios 1 to 3; scenario 8 has a `reader` and a `manager`, and a second scratch journal with `supportedLocales: ['en']` and no account, whose `{second journal address}/en/about` and `/fr_CA/about` the Reader's browser opens after "Signed out" (note m); its "Make a Submission" is opened with the French page's link on OJS and OPS and at `{journal address}/submission` on OMP (note td8); on OPS it gives the throwaway Reader the Author role ([Submission wizard](U21-submission-wizard.md#ops2)). Scenario 4's "An unsaved change" picks the "Typography" radio "Noto Serif" (`notoSerif`) of the default theme and saves nothing (note o). Scenario 9 reads `publicknowledge` as seeded: English primary, English and French (Canada) under "UI", no block placed in its "Sidebar" (live-probed 2026-09-27, three apps). The test browser's own language is "en-US" (note m), which reads English on every English-primary journal. {journal address} is `…/index.php/{path}`; the site's pages are `…/index.php/index/…`. A preprint server's French privacy statement (scenarios 5 and 8) is [Journal identity & about pages](U07-journal-identity-and-about-pages.md#ops3)'s OPS3. Scenario 6's Masthead labels are `manager.setup.contextTitle`: "Journal title" (OJS), "Press Name" (OMP), "Server title" (OPS).

<a id="fn-t"></a>
**t** — "Language Toggle Block" (`plugins.block.languageToggle.displayName`), `plugins/blocks/languageToggle/settings.xml` installs `enabled` true for the site and every new journal; no box of "Sidebar" is ticked on a new journal ([Appearance & theming](U10-appearance-and-theming.md), Rules 23–25) or on the site ([Site settings](U60-site-settings.md) Rule 20). The browser language: `Locale::getPreferredLocale()` (note m). Live-probed 2026-09-27 (Settings bullets 1–3): a new journal's "Sidebar" offered "Language Toggle Block" unticked; the plugin row "Language Toggle Block — This plugin provides the sidebar language toggler." arrived ticked, and unticking it asked "Are you sure you want to disable this plugin?", showed "The plugin "Language Toggle Block" has been disabled." and took the block out of "Sidebar" and off the pages; enabled again, the block was back in its place; the site's "Sidebar" offered the block alone, unticked; placed and saved, the site's home showed "Language" with "English", "français" ("Langue" in French). Live-probed 2027-01-01 (Settings bullets 1–3): the same on a journal made on the create form, and for the site's "Sidebar".

<a id="fn-a1"></a>
**f-a1** — `AdminLanguageGridHandler::_updateContextLocaleSettings()`, run by `saveInstallLocale()`, `uninstallLocale()` and `_updateLocaleSupportState()`, intersects each journal's `supportedSubmissionLocales` and `supportedSubmissionMetadataLocales` with the site's supported list; `supportedAddedSubmissionLocales` and `supportedDefaultSubmissionLocale` are left alone, so the row stays with both boxes empty. The metadata list joined the intersection in pkp/pkp-lib `7781b8a799` "Make submission language selection and metadata forms independent from website language settings" (2024-03-21), the change that let "Add/Remove Languages" offer every language. Live-probed 2026-09-27: German, not installed on the site, added through "Add/Remove Languages" and ticked under "Submissions": "Make a Submission" asked "Submission Language" with "German", "English"; after the site installed Spanish, German's row stayed with both boxes empty and the start page asked no language; the same after a removal, a disable and an enable; with German made the "Default" first, it kept the "Default" with both boxes empty. What a new submission then gets as its language was seen once and not settled. Here `uninstallLocale()`, `_updateLocaleSupportState()` and `_updateContextLocaleSettings()` store the result of `array_diff()` and `array_intersect()` with its keys, so a list that loses a language before one that stays is saved with gaps (`{"1":"en","2":"fr_CA"}`). `Locale::getSubmissionLocaleDisplayNames()` reads a list as names only when `array_is_list()` holds and finds none in such a one, so `StartSubmission::addLanguage()` and the wizard's "Change" panel offer nothing. `LanguageGridHandler::saveLanguageSetting()`, `setDefaultSubmissionLocale()` and `AddLanguageForm::execute()` write the lists without gaps again. Walked for the issue report on `stable-3_5_0` 2026-10-01 (OJS `c346ee00a5`, OMP `c7b45f88e`, OPS `8eaf899468`, lib/pkp `3bb4450bea` on OJS, `1fb843f491` on OMP and OPS). Live-probed 2027-01-01: note td3.
Issue report: [pkp-e2e#361](https://github.com/pkp/e2e/issues/361) ([docs/issues/U57-A1-site-language-change-unticks-submission-languages.md](../../../../docs/issues/U57-A1-site-language-change-unticks-submission-languages.md)).

<a id="fn-a2"></a>
**f-a2** — `LanguageGridRow::initialize()` guards both row actions with `Validation::isSiteAdmin()`, unchanged since pkp/pkp-lib `2ac16d58aa` (2020-07-10) at least; `ManageLanguageGridHandler` role-assigns `reloadLocale` to `ROLE_ID_MANAGER` as well, so the restriction is the link's alone (code only; the request was not sent as a manager). Code read 2026-09-27. Live-probed 2026-09-27: note k.

<a id="fn-a3"></a>
**f-a3** — Seen 2026-09-24 (U09 claim check K1, three apps: from a custom page and from "About the Journal" the links landed on `index.php/index/<locale>`) and 2026-09-25 (U18 claim check K1: "français" linked to the host without the port and landed on `/index.php/index/fr_CA`; back on the journal the pages were French). Live-probed 2026-09-27 (three apps): the links carry `source=127.0.0.1/index.php/…` without the port; chosen from About, from a search result and, with the block in the site's sidebar, from the site's Login page, "français" landed on `/index.php/index/fr_CA`. Cause, read from the code: the block builds `source` from `SERVER_NAME` and the request address, which carry no port, so `PKPPageRouter::_setLocale()` cannot strip the installation's base address (with its port) from it and falls back to `/index/{code}`; "Change Language" passes the full page address and is not affected. Walked on `stable-3_5_0` 2026-10-01 at the commits of note f-a1: the same redirects, "Change Language" keeping the page. Live-probed 2027-01-01 (A3): note td11; and on an own copy of each install served on port 80: under the server's own name the page reopened; under another name, with `allowed_hosts` empty, or listing both that name and the server's own, "français" opened the site's home; with the public name alone listed, the same page reopened.
Issue report: [pkp-e2e#362](https://github.com/pkp/e2e/issues/362) ([docs/issues/U57-A3-language-block-loses-page-on-port.md](../../../../docs/issues/U57-A3-language-block-loses-page-on-port.md)).

<a id="fn-a5"></a>
**f-a5** — Seen 2026-09-24 (U09 claim check K1, K1-6, three apps): each tick saved and five errors "TypeError: Cannot read properties of undefined (reading 'filter') at Proxy.isInputSelected" were logged. Live-probed 2026-09-27 (three apps): five per tick on Settings › Website, also for a tick without "UI" and a re-tick; none for the same tick in the Settings wizard. Test runs 2026-09-27 (OPS): five per tick again, logged while the "Privacy Statement" tab of Rule 10b showed its empty French box. The cause is in note i. Walked on `stable-3_5_0` 2026-10-01 at the commits of note f-a1: the same five failures and empty boxes. Live-probed 2027-01-01 (A5): five failures per tick on each app, none in the Settings wizard; "Save" on "Date & Time" before a reload logged "TypeError: Cannot read properties of undefined (reading 'find')" three times, in `DateTimeForm.vue` `fieldChanged`, and stored formats for English alone.
Issue report: [pkp-e2e#363](https://github.com/pkp/e2e/issues/363) ([docs/issues/U57-A5-forms-language-tick-date-time-script-error.md](../../../../docs/issues/U57-A5-forms-language-tick-date-time-script-error.md)).

<a id="fn-a6"></a>
**f-a6** — Seen 2026-09-26 on OJS and OPS: 5 of 42 journals created at the same moment with French as a form language (the test tooling's path, which is the "Forms" tick's) answered a server error. Live-probed 2026-09-27: two scratch journals, one Journal Manager each, the second browser on the install's second server process, both "Forms" boxes pressed together, four rounds per pair, three pairs: one side's `POST …/grid/settings/languages/manage-language-grid/save-language-setting?rowId=fr_CA&setting=supportedFormLocales&value=1` answered 500 in 5 of 12 rounds on OJS, 9 of 12 on OMP and 7 of 12 on OPS; that side showed no notice and no alert, its box unticked, still unticked after a reload; the other side saved. `Locale::installLocale()` → `installEmailTemplateLocaleData()` deletes and re-inserts the site-wide default email rows of the language outside a transaction, so two at once meet the unique key of `email_templates_default_data`. The same call runs on "Install Locale", the "Submissions" tick of Rule 15a and "Reload defaults". Seen again 2026-09-27 in an OPS test run, on the "Submissions" tick: two scratch servers ticked French (Canada) under "Submissions" a second apart; one's `POST …/grid/settings/languages/submission-language-grid/save-language-setting?rowId=fr_CA&setting=supportedSubmissionLocales&value=1` answered 500 (`duplicate key value violates unique constraint "email_templates_default_data_unique"`), the other's 200. Each tick installs the language's default email texts again, whether or not the site already carries them, so a language installed once beforehand does not prevent it. Live-probed again 2026-11-27 (A6) on OJS `d37c63cc7c` (lib/pkp `44b36bf802`), OMP `39fc76c2b` and OPS `ae2f3c5026`, two runs each, four rounds per kind per run, the second browser on the install's second server process; French (Canada) installed on every install. "Forms" on two journals: one side answered 500 in OJS 3 of 4 and 1 of 4 rounds, OMP 2 and 2, OPS 2 and 0 (run 1, run 2), with no notice and no alert, its box unticked on the same page and after a reload. "Submissions" on two journals: 500 in OJS 2 and 1, OMP 1 and 1, OPS 0 and 3; `saveLanguageSetting()` saves `supportedSubmissionMetadataLocales` before `restoreLocaleDefaults()` fails, so after a reload the failed side's French (Canada) row had "Metadata" ticked and "Submissions" unticked. Every failed tick, pressed once more, answered 200 with "Locale settings saved." and stayed ticked after a reload. "Reload defaults" on French by the Site Administrator on two journals at once (`POST …/manage-language-grid/reload-locale?…&rowId=fr_CA`): 500 in OJS 1 and 3, OMP 2 and 0, OPS 3 and 0; the failed side's window "Reload defaults" stayed open with its question, "OK" and "Cancel", and no notice showed. Every 500 was `duplicate key value violates unique constraint "email_templates_default_data_unique"` in the server log. "Install Locale" was not driven. Seen on one journal too, 2026-11-27 (OJS, one round of the combined series of note f-a16): the "Forms" tick answered 500 while the other manager ticked "Submissions". Live-probed 2027-01-01 (A6), rounds of four with a 500, run 1 and run 2: "Forms" on two journals OJS 0 and 3, OMP 1 and 1, OPS 2 and 0; "Submissions" OJS 1 and 0, OMP 2 and 2, OPS 4 and 1; "Reload defaults" OJS 2 and 0, OMP 2 and 3, OPS 2 and 2. On one journal, "Forms" and "Submissions" of French (Canada) at set delays, 22 rounds a run: 500 in two rounds on OJS and two on OMP (run 1) and one on OPS (run 2), none in each app's other run, on `…/manage-language-grid/save-language-setting?rowId=fr_CA&setting=supportedFormLocales&value=1` or `…/submission-language-grid/save-language-setting?rowId=fr_CA&setting=supportedSubmissionLocales&value=1`; the "Submissions" tick had been pressed 0.15 to 0.35 s first. Three further rounds a run, both pressed together, failed none.

<a id="fn-a7"></a>
**f-a7** — Live-probed 2026-09-27, two runs, three apps: with French disabled on the site (English the one language), each field change on the Hosted Journals create form logged "TypeError: Cannot read properties of undefined (reading 'includes') at Proxy.submitValues" once, six per filled form, none on opening it or on "Save"; the same form on the two-language site logged none. The form then has no language fields (note g); the failing code was not traced further. Walked on `stable-3_5_0` 2026-10-01 at the commits of note f-a1: with each box typed character by character OJS logged 63 errors, one more per text box as the cursor left it; a box filled whole logged two, the country one. Live-probed 2027-01-01: note td12.
Issue report: [pkp-e2e#364](https://github.com/pkp/e2e/issues/364) ([docs/issues/U57-A7-create-journal-one-language-script-error.md](../../../../docs/issues/U57-A7-create-journal-one-language-script-error.md)).

<a id="fn-a8"></a>
**f-a8** — `omp/locale/fr_CA/default.po` and `ops/locale/fr_CA/default.po` carry `default.contextSettings.authorGuidelines` and `default.contextSettings.checklist` with empty texts, which `Locale::translate()` answers as the internal name (note p); `ojs/locale/fr_CA/default.po` has both. Code read 2026-09-27. Live-probed 2026-09-27 (OMP, OPS; OJS the control): after a French "Forms" tick and on a press or server created with French under "UI", the French "Author Guidelines" and checklist boxes held the internal names, and `…/fr_CA/about/submissions` showed them, on the seeded press and server too. Live-probed 2026-12-31 (kept script `shared/playwright/checks/U58/I1231/k3.js`), OPS, two runs, on a seeded server and one made on "Create Server" with English and French, signed out and, on the seeded one, as an Author: `fr_CA/about/submissions` held the codes `authorGuidelines` under "Directives aux auteurs-es", `checklist` under "Liste de vérification de la soumission" and `privacyStatement` under "Déclaration de confidentialité"; the English page read its texts. The same `fr_CA/default.po` files are on this version. Walked on `stable-3_5_0` for the issue report 2026-10-01, 2026-10-03 and 2026-11-03 (the last at OMP `9e2a7fd00`, OPS `d4a7e97a55`, lib/pkp `c4c0aa8c52`): the codes in every place the entry names. Live-probed 2027-01-01 (A8), OJS the control: the codes on every screen the entry names; on a server made with English alone the two role names were codes, and the component names English after French was ticked under "Forms" and codes after "Restaurer les valeurs par défaut"; "Editorial Masthead" listed the Moderator role and not the manager role, which is left off it by default. The other languages were counted in the translation files of this version (guidelines, checklist or privacy statement without a translation, French (Canada) aside), not on screen: OMP 11, OPS 8 (Catalan, Spanish, French (France), Croatian, Indonesian, Norwegian Bokmål, Portuguese, Turkish), OJS 28.
Issue report: [pkp-e2e#360](https://github.com/pkp/e2e/issues/360) ([docs/issues/U57-A8-french-default-texts-stored-as-codes.md](../../../../docs/issues/U57-A8-french-default-texts-stored-as-codes.md)).

<a id="fn-a10"></a>
**f-a10** — Live-probed 2026-09-27, once, on OMP: with German the site's primary language, a fresh browser preferring Japanese opened the site's home at `index/de`, which named the seeded press "Presse de la connaissance du public" (the press holds English and French names, primary English); OJS and OPS showed their English names. Live-probed 2027-01-01 (A10; Rule 4): on OPS, in three runs, the site's home in German named one scratch server by its French name and another, seeded alike, by its English one, while the first server's own pages named it in English; on OJS and OMP every journal and press read showed its English name. "Stored first" is read from the stored rows, not seen on screen: for that server alone the French name was stored before the English one.

<a id="fn-a12"></a>
**f-a12** — Test runs 2026-09-27: the OJS, OMP and OPS suites' scenario 1 read Administration (`index/en/admin`) as "Change Language", "English" (ticked), "français" and, after "français" was chosen, "Changer la langue", "English", "français" (ticked); by-hand reads the same day: "Hosted Journals" the same on the three apps, Site Settings (`index/en/admin/settings`) "English", "French" on the three apps and, in French, "Changer la langue", "anglais", "français" (ticked) on OPS (OMP and OPS in the earlier live probe, note o). The menu's names come from `pkp.context.supportedLocales` (note o); why Administration's own page differs was not traced. Live-probed 2027-01-01 (A12): the same on the three apps, in French too; "System Information", the jobs page, Profile at the site's address and "Settings Wizard" read like Administration, so "Site Settings" alone differs.

<a id="fn-a13"></a>
**f-a13** — `emailTemplate\DAO::fromRow()` joins the default texts of `email_templates_default_data` only in the journal's `supportedLocales` (the "UI" list), while the window's language buttons follow `supportedFormLocales`. Code read 2026-09-27. Test runs 2026-09-27 (three apps, scenario 1 with German ticked under "Forms" alone): the "German" button present, the German subject and body empty on the first open, before anything was typed, and again after German was removed and installed again, while the install had written the German default rows ("Vielen Dank für Ihre Einreichung bei {$contextName}"); by-hand reads the same day (OJS with German, OPS with French (Canada) on three scratch servers): "Forms" alone gave empty boxes and the email's API answer a null French subject; "UI" then "Forms", or a server created with the language under both, gave "Accusé de réception de la soumission à {$contextName}" and the German "Guten Tag {$recipientName}, …". Walked on `stable-3_5_0` for the issue report in December 2026 (OJS `b1c1313f99`, OMP `b75351846`, OPS `16a531add7`, lib/pkp `eb51e78f65`): the same. Live-probed 2027-01-01 (A13): the same with French and with German under "Forms" alone; the globe icon's count: note f-a26.
Issue report: [pkp-e2e#1291](https://github.com/pkp/e2e/issues/1291) ([docs/issues/pkp-lib-10498-form-language-email-templates-empty.md](../../../../docs/issues/pkp-lib-10498-form-language-email-templates-empty.md)), the team's pkp/pkp-lib#10498.

<a id="fn-a14"></a>
**f-a14** — `ComposerScript::weblateFilesDownload()` (a `post-install-cmd` of lib/pkp's `composer.json`) builds `lib/pkp/lib/weblateLanguages/languages.json` from WeblateOrg/language-data's `main` `languages.csv`; `Locale::getLocales()` keeps a locale folder only when `isLocaleValid()` finds its name in that file, and `LocaleMetadata::_parse()` throws `DomainException: Invalid locale "nb_NO"` for an installed one that is not. language-data [`1d5b84f67d`](https://github.com/WeblateOrg/language-data/commit/1d5b84f67d) (2026-09-30, "fix: prefer nb for Norwegian Bokmål", first in its tag 2026.11) renamed `nb_NO` to `nb`; the apps' folders stay `nb_NO`, the name 3.5's `I9707_WeblateUILocales` gave them to match Weblate. Code read 2026-10-13. Live-probed 2026-10-13 on PKP's default dataset, OJS `main` and `stable-3_5_0` (`checks/sync/weblate-nb/norwegian.js`): with the file as built before that change, "Install Locale" offered "Norwegian Bokmål/norsk bokmål (nb_NO)", the install and enabling worked and `/publicknowledge/nb_NO` served `lang="nb-NO"`; with today's file, on the same install, GET `/index.php/index/en/admin/settings` and `/publicknowledge/en/management/settings/website` answered 500 with that exception and `/publicknowledge/nb_NO` 404. Walked again 2026-12-22 on the three apps, `main` and `stable-3_5_0` (there at OJS `779e32b9e9`, OMP `e2fe5daae`, OPS `64e0b29a16`, lib/pkp `9d0bd86381`; `checks/sync/weblate-nb/walk.js`): the settings pages' server errors last at most an hour, the time `getLocales()` keeps its result cached; the 404, the submissions that fail to open and the language gone from the lists stay, and saving "Enable" for another language or "Add/Remove Languages" drops `nb_NO` from the settings. The released 3.5.0-6 and 3.5.0-7 packages carry the renamed list; 3.5.0-5 does not. Issue report: [pkp-e2e#1143](https://github.com/pkp/e2e/issues/1143) ([docs/issues/2026-10-13-pkp-lib-weblate-nb.md](../../../../docs/issues/2026-10-13-pkp-lib-weblate-nb.md)). Live-probed 2027-01-01 (A14) on the three apps, the installs' settings given `nb_NO` in the database, as a site that held it before the update carries it: no Norwegian row on the site's list; a journal's "Website Languages" row ticked and named "nb_NO", its "Submission Languages" row named "/"; another language disabled on the site took `nb_NO` out of every journal's settings, a "Save" in "Add/Remove Languages" out of that journal's submission languages, a "UI" change did not. GET `/{journal}/en/submission?id={id}` (the Author's draft) and `/{journal}/api/v1/submissions/{id}/publications/{id}/_components/titleAbstract` and `/_components/metadata` answered 500.

<a id="fn-a16"></a>
**f-a16** — `LanguageGridHandler::saveLanguageSetting()` (each tick of either list) and `AddLanguageForm::execute()` ("Add/Remove Languages") take the context loaded at the start of the request and end in `PKPContextService::edit()`, which writes `array_merge($context->_data, $params)`, every setting of that copy, through `SchemaDAO::updateObject()`. A request that ends after another began puts the other's list back as it was: `supportedFormLocales`, or `supportedAddedSubmissionLocales` with the submission and metadata lists. The "Forms" tick lasts longest because it also runs `restoreLocaleDefaults()` (note r). The same write inside one request is why a typed text survives the tick (note i). Reported upstream as pkp/pkp-lib#13756, closed as completed on 2026-11-23 with only its linked PRs (pkp/ojs#6104, pkp/omp#2590, pkp/ops#1522), which change PKP's own Cypress test and leave the cause as it was (read on GitHub 2026-12-04). A server with a single PHP process queues the two requests and loses nothing. Live-probed 2026-11-27 (Rule 7a) on the installs of note f-a6, two runs each: one scratch journal with English and French (Canada) under "UI" and English alone under "Forms", two Journal Managers, the second browser on the install's second server process. The first ticked French's "Forms" (0.4–2.5 s; up to 4.4 s while other runs loaded the server), the second saved "Add/Remove Languages" with "[ fr_CA ] French (Canada)" ticked at a set delay; every request answered 200. Rounds whose requests overlapped lost one change in OJS 5 of 5 and 2 of 4, OMP 3 of 4 and 3 of 5, OPS 1 of 2 and 3 of 4 (run 1, run 2); rounds that did not overlap lost nothing (0 of 24). Read on both pages, after a reload and in the database: `supportedFormLocales` back to `["en"]`, or `supportedAddedSubmissionLocales` back to `["en"]`; on OPS always the former (16 rounds). The first manager's page showed "Locale settings saved." over an unticked French "Forms" box; the kept ticks logged A5's five script errors, the lost ones none. With the second manager ticking French (Canada)'s "Submissions" instead (the language already on "Submission Languages"; three rounds per run): the "Forms" tick lost in 15 of 18 rounds, both pages showing "Locale settings saved.", one of the 15 a server error (note f-a6); of the other three, one lost the "Submissions" tick and kept "Metadata" (OJS), two lost "Metadata" (OPS: `supportedSubmissionLocales` `["en","fr_CA"]` with `supportedSubmissionMetadataLocales` `["en"]`). Walked on `stable-3_5_0` 2026-12-02 (OJS `39e61ecc49`, OMP `ba0940440`, OPS `36393b60f6`, lib/pkp `c0a2734ef7`): the added language (Spanish) lost on OJS and OMP, the "Forms" tick on OPS. Live-probed 2027-01-01 (A16; Rule 7a), two runs: a "Forms" tick took 0.4 to 0.9 s alone, a "Submissions" tick of a language not under "Metadata" 0.6 to 1 s, the other saves 0.2 to 0.4 s; "Forms" against "Add/Remove Languages", and the same in two tabs of one manager, lost one of the two in the rounds that overlapped by more than about 0.1 s and none in the others; "Forms" against "Submissions" at set delays, 22 rounds a run, gave the cases the entry lists, "Submissions" without "Metadata" in five rounds on OJS (run 1) and two in each run on OMP, none on OPS; pressed together, three rounds a run lost the "Forms" tick every time; "Forms" against a saved "Privacy Statement" lost the text or the tick.
Issue report: [pkp-e2e#1139](https://github.com/pkp/e2e/issues/1139) ([docs/issues/U57-A16-two-language-saves-undo-each-other.md](../../../../docs/issues/U57-A16-two-language-saves-undo-each-other.md)).

<a id="fn-a18"></a>
**f-a18** — `LocaleBundle::_format()` replaces only the exact text `{$name}` of each value it is given, so a place written any other way stays as typed. `shared/playwright/checks/issues/translated-texts-print-placeholder-codes/list.js` compares, key by key and by name, the places of every translated text with those of the English text (lib/pkp, the three apps, the bundled plugins). Run on `stable-3_5_0` 2027-01-01 (code of 2026-12-28): six texts, all in plugins. TinyMCE, in all three apps: Indonesian `plugins.generic.tinymce.variables.supportContactPhone` and `.supportContactEmail`, Malay `.supportContactEmail`; `PKPNavigationMenuItemsForm::fetch()` fills them for the "Insert Tag" menu. Crossref, in OJS: Malay and Vietnamese `plugins.importexport.crossref.register.success.warning`, Arabic `plugins.importexport.crossref.error.publisherNotConfigured` (`{$publisherUrl}` for `{$journalSettingsUrl}`). The codes lib/pkp's and the apps' own files held were corrected by pkp/pkp-lib#14083 (lib/pkp `c3dd9ecd8c`, `4d39123263`, `0207c09588`), Montenegrin's "{$stavka}" in the languages' names among them: `lib/pkp/locale/cnr/common.po` reads "{$item}/{$afterSlash}" and "{$item} ({$inParenthesis})" ([td2](#fn-td2)). The default email texts are stored when a language is installed, so a corrected file does not reach a site that already has the language ([Emails management](U56-emails-management.md#omp3), its OMP3). **Not this fault**: [Submission wizard](U21-submission-wizard.md#a5) A5 and [Submission activity log & notes](U38-submission-activity-log-and-notes.md#omp1) OMP1 print a code in English too. Live-probed 2027-01-01 (A18): note td9. The two Crossref warnings are mistyped and shown nowhere: `CrossrefExportPlugin::exportAndDeposit()` drops the text.
Issue report: [pkp-e2e#1280](https://github.com/pkp/e2e/issues/1280) ([docs/issues/U57-A18-translated-texts-print-placeholder-codes.md](../../../../docs/issues/U57-A18-translated-texts-print-placeholder-codes.md)).

<a id="fn-a19"></a>
**f-a19** — `Locale::getLocale()` passes the session's `currentLocale` to `setLocale()`, which `error_log`s `InvalidArgumentException: Invalid/unsupported locale "<code>", default locale restored` with its trace for an unsupported one and falls back to the primary language; `PKPPageRouter::_setLocale()` returns early on a one-language journal's well-formed address, so the remembered value is never replaced (note m). The first call comes from `DefaultThemePlugin::init()` → `__()` → `Locale::translate()` → `getLocale()` → `setLocale()`. Live-probed 2026-12-21 on OJS (`66a863333d`, lib/pkp `9ad78fb9db`), OMP (`085e01ca7`) and OPS (`58e50592eb`, both lib/pkp `9c2fa5dd11`) `main`, two runs each: one exception per request, in both directions (`fr_CA` remembered on an English-only journal, `en` on a French-only one), signed out and signed in, and kept across signing out and in; a page with its two style sheet requests logged 3, an OAI or sitemap view with its raw read 2, a Dashboard 4–5, Settings › Website 9; every request answered 200 (but the Plugin Gallery's known 500 on Settings › Website). None on a fresh browser, after French and then English on the two-language journal, on a journal offering the remembered language, or after the one-language journal's `/en/about`. Reported upstream as pkp/pkp-lib#13839, "Unsupported session/cookie locale logs an exception on every request in single-language contexts" (open, read on GitHub 2026-12-21). On the test installs each server writes its log to `apps/<app>/playwright/.server-logs/server-<port>.log`; on a production install the line goes to PHP's error log. Walked on `stable-3_5_0` 2026-12-22 at the 3.5 commits of note f-a14: the same counts of errors. Live-probed 2027-01-01 (A19): 3 errors for a public page with its two style sheets, 5 for the Dashboard and 5 for Settings › Journal with their background requests, signed out and signed in; none on a fresh browser.
Issue report: [pkp-e2e#1278](https://github.com/pkp/e2e/issues/1278) ([docs/issues/U57-A19-remembered-language-logs-error-every-request.md](../../../../docs/issues/U57-A19-remembered-language-logs-error-every-request.md)).

<a id="fn-a20"></a>
**f-a20** — `Locale::getLocale()` stops at the session's `currentLocale` when one is set, and `setLocale()` replaces an unsupported one with `getPrimaryLocale()`, never `getPreferredLocale()` (note m). pkp/pkp-lib#13839's analysis reads the same, and its proposed fix would let the browser's language decide. At the one-language end both readings give the same page (note m). Driven 2026-12-22 on the three apps' `main`, with PKP's default dataset and Spanish installed on the site: `shared/playwright/checks/issues/remembered-language-logs-error-every-request/walk.js neighbour`. Live-probed 2027-01-01 (A20) on this version: a French browser that remembered Spanish opened a journal in English and French, English its primary, in English; without the memory it opened in French.

<a id="fn-a21"></a>
**f-a21** — `PKPPageRouter::_setLocale()` puts the language into the address "Change Language" sends only when that address starts with the site's index address followed by `/{path}`; otherwise it redirects to `/index/{code}`. A3 and [pkp/pkp-lib#13463](https://github.com/pkp/pkp-lib/issues/13463) end in the same redirect because the sidebar block sends an address without the port or under another host name; correcting what the block sends would not mend this one. The issue report on pkp/pkp-lib#13713 ([docs/issues/pkp-lib-13713-site-pages-sign-in-language-base-url-index.md](../../../../docs/issues/pkp-lib-13713-site-pages-sign-in-language-base-url-index.md)) names it under "Left out". Live-probed 2026-12-24 on `main`, OJS `72ce089930`, OMP `fdaa061ad` and OPS `02762db6f4`, two runs each, PKP's default test dataset, kept script `shared/playwright/checks/U28/I1224/i1224.js`, `PART=lang`, a small proxy doing the web server's rewriting; `rvaca` (manager) on Settings › Workflow and an Author (`ccorino`; OMP `aclark`) on Profile, each choosing "français". No `base_url[publicknowledge]`, and `http://{site}/index.php/publicknowledge`: the same screen in French. `http://pkjournal.test` and `http://site.test/publicknowledge` (each with the proxy's port): `user/setLocale/fr_CA` redirected to `/index.php/index/fr_CA`, from there to the journal's address, and `/index.php/publicknowledge/fr_CA`, the journal's home, opened in French; the first screen, opened again, was in French. Not driven: the sidebar block on such a journal (every test address carries a port, so A3 would hide the answer). Live-probed 2027-01-01 (A21; Rule 20d; Settings bullet 6), as a manager and as a Reader, with a host and with a path of the journal's own: the site's home opened on a site with several journals, the journal's home on a site with one; with no address of its own, or one of the default form, the same screen.

<a id="fn-a22"></a>
**f-a22** — Live-probed 2027-01-01 (A22): a journal, a press and a server created with English alone, French ticked under "Forms"; the French start page, as an Author, read the same sentence on the three apps; "Reload defaults" for French with the French name typed gave "… à la revue {French name}. Il vous sera demandé …"; created with French ticked, the text held the name. `PKPContextService::restoreLocaleDefaults()` passes `contextName` as `getData('name', $locale)`, which is empty then, for any language (French alone driven).

<a id="fn-a23"></a>
**f-a23** — Live-probed 2027-01-01 (A23), as `admin`: "Our own policy." saved in the English "Privacy Statement"; after "Reload defaults" the database held the default while the tab on the same page read "Our own policy."; "Save" there wrote it back. Control: read after a reload, before any save, the box held the default.

<a id="fn-a24"></a>
**f-a24** — Live-probed 2027-01-01 (A24), as Journal Manager, Section Editor or Moderator, and Author: with a workflow open, or a search typed, the menu's link reached the server with the page's address only up to its first "&" (it is not encoded, note o), so `workflowSubmissionId` and the search words, which follow the view, were dropped. Control: a Dashboard view with neither reopened as it was. With the submission first in a typed address (`…?workflowSubmissionId={n}&…`) it stayed open, on its stage page.

<a id="fn-a25"></a>
**f-a25** — Live-probed 2027-01-01 (A25), on Settings › Journal › "Masthead" with Arabic, English and French under "Forms": in English every plain and formatted box computed `ltr`, in Arabic every one `rtl`. The fields read the `dir` of `<body>`; `pkp.app.rtlLocales` is filled and nothing reads it. The older pop-up forms have a related fault of their own: [docs/issues/2026-12-18-pkp-lib-10773.md](../../../../docs/issues/2026-12-18-pkp-lib-10773.md).

<a id="fn-a26"></a>
**f-a26** — Live-probed 2027-01-01 (A26; Side effects), "Submission Confirmation" (OPS "Submission Acknowledgement (Pending Moderation)"): French under "Forms" alone "1/2 languages completed"; German under "Forms" alone with French under "UI" alone "2/2"; German under both "3/2", on all three boxes. ui-library's `FieldBase.vue` `multilingualFieldsCompleted()` counts every language that has a value, and the email's answer holds one for each interface language (note f-a13); the total counts the form languages.

<a id="fn-omp1"></a>
**f-omp1** — `admin.locale.maybeIncomplete`: `omp/locale/en/admin.po` "* Marked locales may be incomplete.", `ojs/locale/en/admin.po` and `ops/locale/en/admin.po` "Marked locales may be incomplete.". Code read 2026-09-27. Live-probed 2026-09-27: the lines as quoted under the site's list, the asterisks beside the languages the same; OMP's French line also opens with one ("*Les paramètres marqués pourraient être incomplets."). Live-probed 2027-01-01 (OMP1): the same lines on this version.

<a id="fn-td1"></a>
**td1** — Live-probed 2027-01-01 (Actors row 4), as a Site Administrator with a manager-level role, with a lower role, with Reader alone and with no role there (OJS with Reader alone: runs 2 and 3). A journal's Settings › Website opened in every state, both lists loaded and a "UI" tick saved; a press's and a preprint server's opened with the manager-level role alone and otherwise read "The current role does not have access to this operation.". The Settings wizard's "Languages" loaded both lists in every state on the three apps; "UI", "Add/Remove Languages" and "Submissions" saved there and stood after a reload, and the rows carried "Reload defaults".

<a id="fn-td2"></a>
**td2** — Live-probed 2027-01-01 (Fields, "Locale"; Rules 21a, 21d), with Montenegrin, Mongo, Japanese, Uzbek, Chinese and both French languages installed. In Montenegrin both lists, "Install Locale", the menus, the block and the language buttons of Settings › Journal named every language as in English, French (Canada) ending "(Canada)", with no code in braces. Mongo read "Mongo/Mongo" in English and "mongo/Mongo" in French. In Japanese and Uzbek on the site's list, and in Japanese, Uzbek and Mongo on a journal's, each row read "##common.withForwardSlash##", French (Canada) "##common.withParenthesis##"; "Submission Languages" read "英語/English". The names are put together through `common.withForwardSlash` and `common.withParenthesis`; by the files, a translation lacks them in 28 of the 78 languages OJS offers and 18 of the 68 OMP and OPS offer. The site's list in French, Montenegrin, Japanese and Uzbek rests on one run on OPS.

<a id="fn-td3"></a>
**td3** — Live-probed 2027-01-01 (Rule 3c; A1). On a scratch journal with German, English and French (Canada) under "Submissions", English the "Default", "Make a Submission" asked for the language. German disabled on the site: German's boxes empty, the other two still ticked; no question; the new submission in English; the wizard's "Change" with no language in it; "Title & Abstract" without the German and the French (Canada) buttons; no script error on Settings or the Dashboard. French (Canada) unticked and ticked under "Submissions": the question back, the French button not; "Default" pressed: both back. Spanish in German's place (after English, before French): the same. Italian (after both): the question and the French button stayed. An install, an enable and a removal, each alone, unticked the same way.

<a id="fn-td4"></a>
**td4** — Live-probed 2027-01-01 (Rule 6): as installed "French/français" had no asterisk on OJS and one on OMP and OPS; German and Spanish none, Uzbek and Chinese (Simplified) one, on all three; with every offered language installed, plain rows beside English: 28 on OJS, 18 on OMP, 9 on OPS.

<a id="fn-td5"></a>
**td5** — Live-probed 2027-01-01 (Rule 8a; Side effects): Settings › Workflow › "Review" has "Setup", "Reviewer Guidance" and "Review Forms" on OJS and OMP, and no such tab on OPS; none lists reviewer recommendations, and OJS's review offers its fixed "Recommendation" list in French whatever the journal's languages, so a language tick fills none. A journal created with French showed its French pages (note g) while "Privacy Statement", "Information" (OJS, OMP) and "Author Guidance" had no language button.

<a id="fn-td6"></a>
**td6** — Live-probed 2027-01-01 (Rule 10): in the section window (OJS, OPS), the series window (OMP), "Add item" under "Navigation" and "Create New Role", only the primary language's box shows on opening; with the cursor in it the other language's shows beneath, marked "(French)" or "(English)", and it goes when the cursor leaves both. On a journal with French primary the two swap.

<a id="fn-td7"></a>
**td7** — Live-probed 2027-01-01 (Rule 10b; A5): with nothing ticked the page logged no script error, with one form language and with two. French ticked under "Forms": five errors; without a reload the French "Privacy Statement" box empty with "1/2 languages completed" under the pointer, the globe icon just under the box at its left, whether or not the tab had been opened before the tick; "Date & Time" with five empty French boxes. After a reload the default text (OPS: the code) and "2/2 languages completed".

<a id="fn-td8"></a>
**td8** — Live-probed 2027-01-01 (Rule 21a), in French: "Save" in "Add/Remove Languages" showed "##notification.submissionLocales##"; "Save" with no box ticked showed "##manager.language.submission.from.error##" and the window stayed open. In English the same presses show the texts Fields quotes. Test run 2027-01-01 (Rule 21a), OMP: a signed-in Reader's "Soumissions" page showed "##about.onlineSubmissions.submissionActions##" under its heading and no "Faire une nouvelle soumission" link: the text is empty in OMP's `locale/fr_CA/locale.po`. OJS and OPS carry it ("{$newSubmission} ou {$viewSubmissions}."), and there the link opened "Faire une soumission".

<a id="fn-td9"></a>
**td9** — Live-probed 2027-01-01 (Rule 21c; A18), Indonesian and Malay ticked under "UI", the support contact's email and phone filled: the menu of a "Custom Page" ended the phone and the email in `("{$value"})` in Indonesian and the email in `("{$ value}")` in Malay; put into "Content", and with the item opened again, the same codes; the page printed the email and the phone in all three languages. "Static Pages" (OJS, OMP; OPS comes without the plugin) had the same menu. OJS in Arabic, with no publisher set: Crossref's settings notice linked to `{$publisherUrl}`, which opened "404 Not Found". A deposit answered with one warning by a stand-in for Crossref ended "Registered" with the ordinary message in English, Malay and Vietnamese.

<a id="fn-td10"></a>
**td10** — Live-probed 2027-01-01 (Side effects): Settings › Workflow has "Submission", "Review" (OJS, OMP), the library tab and "Emails", and no list of task or discussion templates. German installed changed nothing in "Edit Template"; under "UI" and "Forms" it brought its button and its texts; "UI" alone gave no button. The globe icon: note f-a26.

<a id="fn-td11"></a>
**td11** — Live-probed 2027-01-01 (Rule 19; A3), as a visitor, a Reader and a Journal Manager: from "About the Journal", a search, an item's page and the home page, "français" opened `/index.php/index/fr_CA` on the same port, and no run opened an address without the port. From the site's Login page with the block in the site's "Sidebar": the site's home on a site with several journals, the journal's home on a site with one.

<a id="fn-td12"></a>
**td12** — Live-probed 2027-01-01 (A7), with English the site's one language: one script error per character typed, one on leaving each box, one for the country, none on opening the window or on "Save", which created the journal; with two languages none.

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| The site's "Languages" list: "Enable" boxes and "Primary locale" radios | Administration › "Site Settings" › "Site Setup" › "Languages" | AFFM-217 · GRID-005 |
| "Install Locale" window | the same list, "Install Locale" | AFFM-214 · GRID-005 |
| A site row's "Remove" | the same list, a row's arrow | AFFM-215 · GRID-005 |
| A site row's "Reload defaults" | never offered on the site's list (the action needs a journal; UNASSIGNED item 44) | AFFM-216 |
| "Website Languages": "Primary locale" radios | Settings › Website › "Setup" › "Languages" | AFFM-023 · GRID-043 · GRID-036 |
| "Website Languages": "UI" and "Forms" boxes | the same list | AFFM-024 · GRID-043 · GRID-036 |
| "Website Languages": a row's "Reload defaults" | the same list, a row's arrow (Site Administrator) | AFFM-025 · GRID-043 |
| "Submission Languages": "Add/Remove Languages" window | Settings › Website › "Setup" › "Languages", second list | AFFM-026 · GRID-044 |
| "Submission Languages": "Default" radios, "Submissions" and "Metadata" boxes | the same list | AFFM-027 · GRID-044 · GRID-036 |
| The Settings wizard's "Languages" side tab | Administration › "Hosted Journals" › a row's arrow › "Settings wizard" | AFFM-199 |
| The sidebar "Language" block | every public page, when placed | AFFR-089 · PLUG-004 |
| "Change Language" | the editorial header's initials menu | (with U08's header) |
| The editorial screens' texts in the reading language | loaded by every editorial page | API-003 |
| An address with a language | `{journal}/{code}/…`, `index/{code}/…` | — |

## Reference — code anchors

- Site list: `lib/pkp/controllers/grid/admin/languages/AdminLanguageGridHandler.php` (GRID-005) · `lib/pkp/templates/admin/settings.tpl` · `lib/pkp/pages/admin/AdminHandler.php` (`siteSettingsAvailability()`, `authorize()`, `wizard()`)
- Shared grid layer: `lib/pkp/controllers/grid/languages/LanguageGridHandler.php` (GRID-036) · `LanguageGridRow.php` · `LanguageGridCellProvider.php` · `form/InstallLanguageForm.php` · `form/AddLanguageForm.php` · `lib/pkp/templates/controllers/grid/languages/{installLanguageForm,addLanguageForm,localeNameCell}.tpl`
- Journal lists: `lib/pkp/controllers/grid/settings/languages/ManageLanguageGridHandler.php` (GRID-043) · `SubmissionLanguageGridHandler.php` (GRID-044) · `lib/pkp/templates/management/website.tpl` · `lib/pkp/templates/admin/contextSettings.tpl` · `lib/pkp/controllers/grid/admin/context/ContextGridRow.php`
- Context and site data: `lib/pkp/classes/services/PKPContextService.php` (`add()`, `validate()`, `restoreLocaleDefaults()`) · `lib/pkp/classes/context/Context.php` · `lib/pkp/classes/site/Site.php` · `lib/pkp/classes/user/DAO.php::changeSitePrimaryLocale()` · `lib/pkp/classes/emailTemplate/DAO.php` · `lib/pkp/schemas/context.json` and each app's `schemas/context.json`
- Locale machinery: `lib/pkp/classes/i18n/Locale.php` (`getLocale()`, `translate()`, `installLocale()`, `uninstallLocale()`, `getPreferredLocale()`) · `lib/pkp/classes/i18n/LocaleMetadata.php` · `lib/pkp/classes/core/PKPPageRouter.php` (`url()`, `_setLocale()`, `isAllowedHost()`) · `lib/pkp/classes/core/Core.php::getLocalization()`
- Switching: `plugins/blocks/languageToggle/` in each app (PLUG-004, AFFR-089) · `lib/ui-library/src/components/TopNavActions/TopNavActions.vue` · `lib/pkp/classes/template/PKPTemplateManager.php` (`pkp.context.supportedLocales`, the alternate links, `currentLocaleLangDir`)
- Editorial texts: `lib/pkp/api/v1/_i18n/I18nController.php` (API-003)
- Form languages on a page: `lib/ui-library/src/components/Container/Container.vue` (`set-form-languages`) · `lib/ui-library/src/components/Form/fields/FieldRadioInput.vue`
- Submission side: `lib/pkp/classes/components/forms/submission/StartSubmission.php::addLanguage()` · `lib/pkp/classes/submission/Repository.php::add()`
- Locale texts: `lib/pkp/locale/en/{common,admin,manager,grid}.po`; app overrides in `{ojs,omp,ops}/locale/en/{admin,manager}.po` (`admin.languages.installNewLocalesInstructions`, `admin.languages.confirmDisable`, `admin.languages.confirmUninstall`, `admin.locale.maybeIncomplete`, `manager.language.confirmDefaultSettingsOverwrite`, `manager.language.ui|forms|submissions`)
