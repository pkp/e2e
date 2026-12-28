---
name: web-feeds
status: verified
---

# Web feeds {OJS OMP OPS}

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

A web feed lets a reader follow a journal without visiting it: a feed
reader subscribed to one of the journal's three feed addresses (Atom, RSS
2.0 and RSS 1.0) picks up each newly published article with its title,
authors, abstract and a link to its page. The feeds come from the "Web
Feed Plugin", which every new journal has enabled. A Journal Manager
chooses in the plugin's "Settings" window which articles the feeds carry
and on which pages the journal advertises them to browsers, and can place
the plugin's "Latest publications" box, one link per feed, in the sidebar
of the journal's public pages. On a journal the announcements also have
a feed of their own {OJS}, which [Announcements](U12-announcements.md)
describes; a press and a preprint server install no announcement feed.
The issue-based choices exist on a journal only, since a press and a
preprint server have no issues. <sup>a</sup>

## Actors & permissions

"Whoever opens the Settings pages" means the manager-level roles with
"Permit changes to Settings", as
[→ settings access](U07-journal-identity-and-about-pages.md#settings-access)
defines them, and the Site Administrator who holds a manager-level role in
the journal. The other roles have no "Settings" in the side menu and get
the access-denied page at a Settings address. Readers need no account, and
a feed reader signs in as nobody. <sup>b</sup>

A Site Administrator with no manager-level role in the journal is a case
of its own. On a journal the Settings pages open {OJS}, with less to do
there (the rows below). On a press and a preprint server each of them
shows the access-denied page
⚠ [→ Journal identity & about pages A1](U07-journal-identity-and-about-pages.md#a1).
<sup>b</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Read the feeds** (Rules 2–10) | • any visitor, signed in or not, and any feed reader, while "Web Feed Plugin" is enabled in the journal (Rule 1); signed in or not, the feed is the same<br>• on a journal that requires sign-in to view the site, or that is not enabled publicly, a signed-out visitor is sent to Login instead (Rule 13) <sup>b</sup> <sup>td1</sup> <sup>td12</sup> |
| **See the "Latest publications" box and follow its links** (Rule 11) | • any visitor, on every public page of the journal that has a sidebar, while the box is placed and the plugin enabled <sup>e</sup> <sup>td10</sup> |
| **Place the box in the sidebar** | • whoever opens the Settings pages, on Settings › Website › "Appearance" › "Setup", "Sidebar", where the box is listed as "Web Feed Plugin"; [Appearance & theming](U10-appearance-and-theming.md) (Rules 23–25) owns the list<br>• {OJS} a Site Administrator with no manager-level role in the journal, in the same place <sup>b</sup> <sup>e</sup> |
| **Enable or disable "Web Feed Plugin"** (Rules 1, 14) | • whoever opens the Settings pages, with the plugin's box on Settings › Website › "Plugins" › "Installed Plugins", under "Generic Plugins"; *Plugins management* owns the list, its confirmations and its messages<br>• the Site Administrator who holds a manager-level role in the journal, also from Administration › Hosted Journals, the arrow beside the journal › "Settings wizard" › "Plugins", which shows the same list<br>• a Site Administrator with no such role is offered the box in the wizard, and {OJS} on Settings › Website, and is refused: unticking it and pressing "OK" brings an alert reading "##user.authorization.pluginLevel##" ("You do not have sufficient privileges to manage this plugin." on a press), the box stays ticked, the feeds stay on and the "Disable" window stays open ⚠ [→ Plugins management A6](U62-plugins-management.md#a6), [A9](U62-plugins-management.md#a9) <sup>b</sup> |
| **Open the plugin's "Settings" window and save it** (Rule 16) | • whoever opens the Settings pages, from "Settings" among the plugin row's actions, which is offered only while the plugin is enabled (Rule 14a); the Site Administrator among them also from the wizard of the row above<br>• nobody else: for a Site Administrator with no manager-level role in the journal the row's arrow offers "Delete" and "Upgrade" alone [→ Plugins management A6](U62-plugins-management.md#a6) <sup>b</sup> <sup>td15</sup> |
| **Enable the plugin and place its box on the site's own pages** (Rule 18) | • the Site Administrator, on Administration › "Site Settings" › "Plugins" and the site's "Appearance" › "Setup", tabs that show while the site hosts two or more journals; the site's row offers no "Settings" window <sup>h</sup> <sup>td16</sup> |

## Fields & validation

**The three feeds.** Each feed is one address; the box of Rule 11 links to
all three. A browser shows the Atom and RSS 2.0 feeds as a page of
marked-up text with no tab title, and downloads the RSS 1.0 feed as a
file, "rss.rdf"; a feed reader shows each feed's items as a list.
`{journal address}` is the journal's home page address, such as
`https://example.org/index.php/journal`. <sup>c</sup>

| Feed | Box link (its image's text) | Address |
|------|-----------------------------|---------|
| Atom | "Atom logo" | {journal address}/gateway/plugin/WebFeedGatewayPlugin/atom <sup>td1</sup> |
| RSS 2.0 | "RSS2 logo" | {journal address}/gateway/plugin/WebFeedGatewayPlugin/rss2 <sup>td1</sup> |
| RSS 1.0 | "RSS1 logo" | {journal address}/gateway/plugin/WebFeedGatewayPlugin/rss <sup>td1</sup> |

**What the feed says about the journal** (Rule 8), the same in the three
feeds unless a cell says otherwise: <sup>c</sup> <sup>td7</sup>

| Part | Content |
|------|---------|
| Title | the journal's name <sup>td7</sup> |
| Link | the journal's home page <sup>td7</sup> |
| Description | "Journal Summary" (Settings › Journal › "Masthead"), tags written out [A6](#a6); if empty, Settings › Distribution › "Search Indexing" › "Description" <sup>td7</sup> |
| Date (Atom and RSS 2.0) | the last change (Rule 4) of the first item listed; with "Display items in current published issue." {OJS}, the current issue's publication date; with nothing to list, as Rule 6 says <sup>td7</sup> <sup>q1</sup> |
| Contact (Atom and RSS 2.0) | the "Principal Contact" name and email address; RSS 2.0 adds the "Technical Support Contact" email and name when one is set <sup>td7</sup> |
| Language (RSS 2.0 and RSS 1.0) | the code of the interface language the feed was read in, such as "en" (Rule 10) <sup>td7</sup> |
| Copyright (RSS 2.0 and RSS 1.0) | the journal's "License Terms" (Settings › Distribution › "License"), when set, with its paragraph tags written out ⚠ [A6](#a6) <sup>td7</sup> |
| Publisher and ISSN (RSS 1.0) | the journal's "Publisher" {OJS} or the press's "Press Publisher Name", each from its "Masthead" tab, and on a preprint server the word "Array" where the server's name belongs ⚠ [OPS1](#ops1); then the journal's name again, and {OJS} the print ISSN or, without one, the online ISSN <sup>td7</sup> |

**What each item carries** (Rule 7), one item per published article:
<sup>c</sup> <sup>td6</sup>

| Part | Atom | RSS 2.0 | RSS 1.0 |
|------|------|---------|---------|
| Title | the current version's title, without its formatting: a word in italics on the article's page is plain text here | the same | the same <sup>td6</sup> |
| Link | the article's page (*Article landing page & reading*; a book's page on a press) | the same | the same <sup>td6</sup> |
| Authors | one name per contributor, always the given and family name | one line naming every contributor, by the "Preferred Public Name" where one is set ⚠ [A10](#a10), with their roles in brackets (Rule 7a) | one name per contributor, as in Atom <sup>td6</sup> <sup>q2</sup> |
| Summary | the abstract as saved, after Rule 9's identifier lines when "Include identifiers…" is ticked; no summary when the abstract is empty and "Include identifiers…" is unticked | the same | the same <sup>td6</sup> |
| Date | the current version's publication date and time, such as "2024-03-05T00:00:00+00:00", and the version's own last change, which a saved edit moves and a new order of the contributors does not (Rule 4b) | the same date, written as "Tue, 05 Mar 2024 00:00:00 +0000" | the same date, written as "2024-03-05" <sup>td6</sup> |
| Subject terms | the section (series on a press), categories, keywords, subjects and disciplines, one term each, worded as entered (a press's series can carry an extra space, Rule 9d), whatever "Include identifiers…" says | the same | the same <sup>td6</sup> |
| Rights | "Copyright (c) {copyright year} {copyright holder}" in a feed read in English (Rule 10) | the same line and the license address; for a Creative Commons license also a link to it that programs read, which a journal's and a preprint server's feeds leave empty ⚠ [A9](#a9) | the same, plus pages {OJS} and DOI when set <sup>td6</sup> |

**The "Web Feed Plugin" settings window** (Settings › Website › "Plugins"
› "Installed Plugins" › "Generic Plugins": the arrow beside "Web Feed
Plugin" opens the row's actions, "Settings" among them). The window is
titled "Web Feed Plugin", opens with the plugin's description ("This
plugin produces RSS/Atom web syndication feeds." and, on the next line,
"The plugin also includes a sidebar block which enables you to display
the feed links on your application's sidebar"), under which a heading
"Settings" carries the controls below, and closes with "Cancel" and
"OK", above "Required fields are marked with an asterisk: *" although no
control carries one. <sup>d</sup> <sup>td15</sup>

Every way out of the window but "OK" saves nothing: <sup>q8</sup>

- "Cancel" closes it at once, without a question.
- The back arrow at its top ("Close"), Escape and a press on the page
  beside the window close it at once when nothing is changed. After a
  change they first ask "The data on this form has changed. Do you wish to
  continue without saving?".
- Leaving the page after a change raises the browser's own leave question.
- While the caret is still in the number box, only the arrow asks about a
  number just typed. Escape and a press beside the window close the window
  without the question, and the number is lost
  ⚠ [→ Custom pages & blocks A21](U09-custom-pages-and-blocks.md#a21); the
  browser's leave question comes once the box has been left.
- Right after a refused "OK" (Rule 16b) none of them asks until something
  is changed again, and the changes still showing in the window are lost
  ⚠ [→ Navigation menus & site chrome A18](U08-navigation-menus-and-site-chrome.md#a18).

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| Where the feed links are advertised, round buttons: "Display web feed links on all application pages."; "Display web feed links on homepage and issue pages only." {OJS} or "Display web feed links on homepage only." (a press, a preprint server); "Display web feed links on issue pages only." {OJS} | one is always chosen | A new journal arrives with the homepage choice. Decides the discovery links of Rule 12 only <sup>td15</sup> |
| Which articles, round buttons {OJS}: "Display items in current published issue."; "Display a fixed number of the most recent publications." | one is always chosen | A new journal arrives with the second chosen [A5](#a5). Rules 4 and 5 <sup>td15</sup> |
| "Number of publications to display" | yes on a press and a preprint server; on a journal while "Display a fixed number of the most recent publications." is chosen, and in one more case (Rule 16d) | A box for a whole number above zero; a new journal arrives with 30. Which values "OK" refuses and which it keeps is Rule 16 <sup>td15</sup> |
| "Include identifiers (ISBN, keywords, categories, etc.) in the feed summary?" | no | A tick box, unticked on a new journal. Rule 9 <sup>td15</sup> |

## Rules & state

1. **On from the start.** Every new journal, press and preprint server
   has "Web Feed Plugin" enabled, with "Settings" in its row. Its Atom and
   RSS 1.0 feeds answer at once, and its RSS 2.0 feed once something is
   published ([A1](#a1)); while the journal is not enabled publicly, they
   open to signed-in users only (Rule 13). The plugin's box is placed
   nowhere until a manager places it (Rule 11). <sup>a</sup> <sup>td1</sup>
2. **Three formats, one list.** The Atom, RSS 2.0 and RSS 1.0 feeds carry
   the same items, in the same order wherever Rules 4 and 5a fix one; they
   differ only in the parts the Fields tables list. <sup>c</sup>
   <sup>td2</sup>
3. **Published articles of this journal only.** A feed lists the
   journal's published articles (on a preprint server its posted
   preprints, on a press its published books). A submission still in the
   workflow, an article scheduled in an issue that is not yet published
   {OJS}, an unpublished one and another journal's articles never appear.
   A newly published article is in the feeds at their next load, as long
   as its place falls within the number of Rule 4 (it can fall outside,
   Rule 4a [A8](#a8)); an unpublished one is gone from them.
   <sup>f</sup> <sup>q3</sup>
4. **The latest submitted first, up to the number.** With "Display a
   fixed number of the most recent publications." chosen (always, on a
   press and a preprint server), a feed lists at most "Number of
   publications to display" articles, 30 on a new journal. It orders them
   by the submission's own last change, the most recent first, not by
   publication date, and cuts the list after the number. Neither
   publishing (Rule 4a) nor saving an edit (Rule 4b) counts as such a
   change, so a submission's last change is in effect the moment it was
   submitted, but for the acts of Rule 4c. <sup>f</sup> <sup>q3</sup>
   - 4a. Publishing does not move an item ⚠ [A8](#a8). An item published
     now (for the first time, in a new version, or again after
     "Unpublish") keeps its place by submission: an article submitted
     before all the others and published after them stands last in the
     feeds. With more items than the number, such an item stays below
     the cut and out of all three feeds. <sup>q3</sup> <sup>f-a8</sup>
   - 4b. Editing a published article and saving does not move it: the
     three feeds show the new text in the old place. The last change the
     Atom feed gives for the item does take the time of the edit, so
     those dates can read out of order down the list. <sup>td3</sup>
   - 4c. Three kinds of act do count as a change. The item then stands as
     if it had been submitted at that moment, first in the feeds until
     something submitted later is published; an act done before the
     publication counts too, from the publication on: <sup>q4</sup>
     - {OJS OMP} "Unassign Reviewer", "Cancel Reviewer" and "Reinstate
       Reviewer" on the submission;
     - {OMP} choosing a work type, "Monograph" or "Edited Volume", at the
       top of a book's workflow, even the one the book already has;
     - changing the submission's language: "Change" beside "Current
       Submission Language:" on "Title & Abstract", then "Confirm" in the
       window "Change Submission Language For". It is offered only while
       the item has one version and that version is unpublished.
5. **The current issue** {OJS}. With "Display items in current published
   issue." chosen, a feed lists the published articles of the journal's
   current issue, however many there are; "Number of publications to
   display" is not used. With no current issue it lists nothing (Rule
   6). <sup>f</sup> <sup>td4</sup>
   - 5a. The issue's page groups the articles by section; the feed does
     not. Once an editor has used "Order" and "Done" on the issue's "Table
     of Contents" ([→ the table of contents](U50-issues.md#issue-toc)), the
     feed lists the first article of every section, then the second of
     every section, and so on ⚠ [A11](#a11). Within a section the editor's
     order stands. Articles with the same place in different sections, and
     articles nobody has ordered, come in no fixed order against each
     other, which need not match the issue's page and can change between
     loads. <sup>f</sup> <sup>td4</sup>
   - 5b. An article of the current issue whose newer version was
     published in another issue (chosen on the version's "Issue" page
     before publishing; [Publish schedule &
     versions](U49-publish-schedule-and-versions.md), its Rule 3b) stays
     in the three feeds, under the newer version's title, as it stays on
     the issue's page ⚠ [→ Issues A17](U50-issues.md#a17). <sup>f</sup>
     <sup>q5</sup>
   - 5c. An article published in another issue joins the three feeds, and
     the current issue's page, as soon as a new version of it is given the
     current issue with "Change Issue", before that version is published.
     It stands there under its published title
     ⚠ [→ Issues A17](U50-issues.md#a17). <sup>q5</sup>
6. **Nothing to list.** A journal with nothing published has an Atom and
   an RSS 1.0 feed with the journal's parts and no item; the Atom feed's
   date is the moment it was read. Its RSS 2.0 address opens no feed: the
   app fails, and the browser shows its own error page ⚠ [A1](#a1).
   <sup>f</sup> <sup>q1</sup>
   - 6a. {OJS} The same holds, on a journal whose feeds list the current
     issue, while it has no current issue: until its first issue is
     published, or after "Unpublish Issue" on the current one, even with
     another issue published. <sup>q1</sup> <sup>td4</sup>
   - 6b. {OJS} A current issue with no published article gives three
     working feeds with no item. The Atom and RSS 2.0 feeds carry the
     issue's publication date. <sup>q1</sup>
7. **What an item shows.** Each item carries the parts of the Fields
   table "What each item carries", taken from the article's current
   version. Its link opens the article's page on a journal and a preprint
   server, and the book's page on a press. <sup>c</sup> <sup>td6</sup>
   - 7a. The authors line of the RSS 2.0 feed names every contributor, in
     the order of the article's Contributors list, one with "Include this
     contributor when identifying authors in lists of publications."
     unticked too. Neighbors with the same role are separated by ", " and
     their role stands once, in brackets, after the last of them; "; "
     comes before a contributor with another role, as in "Ada Author, Cara
     Listed (Author); Tom Turner (Translator)" on a journal or a press. A
     role that is not to be shown (Settings bullet 10) is left out,
     brackets included. <sup>c</sup> <sup>q2</sup>
8. **What the channel shows.** The feed's own title, link, description
   and dates are the Fields table "What the feed says about the journal";
   they follow the journal's settings at the next load. <sup>c</sup>
   <sup>td7</sup>
9. **"Include identifiers…".** Ticked, each item's summary opens with one
   line per kind of term the article has, "Section: {section}" ("Series:
   {series}" on a press), "Categories: {categories}", "Keywords:
   {keywords}", "Subjects: {subjects}" and "Disciplines: {disciplines}",
   each term worded as entered and the terms separated by ", ", such as
   "Keywords: tides, moon", then an empty line and the abstract.
   Unticked, the summary is the abstract alone. <sup>g</sup> <sup>td8</sup>
   - 9a. A book outside a series with no terms has no such line, so its
     summary opens with the empty line; without an abstract, the empty
     line is the whole summary. <sup>td8</sup>
   - 9b. An ISBN never appears, although the label names it ⚠ [A3](#a3).
   - 9c. The terms of a line keep an order: the categories that of the
     journal's list of categories ([Categories](U16-categories.md), Rule
     2), the keywords, subjects and disciplines the one they were typed
     in. The item's subject terms follow the same order. <sup>g</sup>
     <sup>q6</sup>
   - 9d. {OMP} The name of a series saved without a "Prefix" has an extra
     space before it, in the "Series:" line and in the item's subject
     term ⚠ [→ OAI-PMH OMP6](U19-oai-pmh.md#omp6). <sup>td8</sup>
10. **The interface language.** A feed speaks the interface language it
    is read in. Read after switching the journal's pages to French, or
    through a French address, its language code reads "fr-CA", and these
    parts are the French ones, where the journal or the article has them:
    <sup>c</sup> <sup>td9</sup>
    - the feed's title, its description and the "License Terms";
    - each item's title and abstract, and the section and term labels;
    - the role names in the RSS 2.0 authors line, such as "Auteur-e";
    - each item's rights line, "© {copyright holder} {copyright year}".

    The publisher, the ISSN and the contacts do not change.
11. **The box.** Placed through "Sidebar", the plugin's box shows on
    every public page of the journal that has a sidebar, under the
    heading "Latest publications", with three logo links whose images
    read "Atom logo", "RSS2 logo" and "RSS1 logo", each leading to its
    feed (the Fields table "The three feeds"). The box shows the same links
    whatever the journal has published, and on every page whatever the
    window's "Display web feed links…" choice says (Rule 12).
    <sup>e</sup> <sup>td10</sup>
12. **Discovery links.** A browser or a feed reader given a page's
    address can offer the journal's feeds from links in the page's hidden
    header; a tester sees them in the page's source, one per feed. The
    window's first choice decides which pages carry them: ⚠ [A4](#a4)
    <sup>e</sup> <sup>td11</sup>

    | Choice | Pages whose header carries the three feed links |
    |---|---|
    | "…on all application pages." | every public page of the journal <sup>td11</sup> |
    | "…on homepage and issue pages only." {OJS} (the choice of a new journal) | the home page, "Archives", each issue's page and the page an issue's own PDF opens on <sup>td11</sup> <sup>q7</sup> |
    | "…on homepage only." (a press, a preprint server; the choice of a new one) | the home page <sup>td11</sup> |
    | "…on issue pages only." {OJS} | "Archives", each issue's page and the page an issue's own PDF opens on <sup>td11</sup> <sup>q7</sup> |

13. **A journal closed to visitors.** On a journal whose "Site Access
    Options" require visitors to register and log in (Settings bullet 7),
    or that is not enabled publicly (Settings bullet 8), a signed-out
    visitor or feed reader asking for a feed is sent to Login. Signing in
    there opens the feed asked for on the first kind of journal, and the
    journal's home page on the second. Signed in, the feeds show as Rule 3
    says, with any account of the site, one with no role in the journal
    included. <sup>b</sup> <sup>td12</sup>
14. **The plugin disabled.** With "Web Feed Plugin" disabled in the
    journal, every feed address answers "404 Not Found", the box leaves
    the sidebar at once and the "Sidebar" list the next time Settings ›
    Website is loaded ([Appearance &
    theming](U10-appearance-and-theming.md), Rule 25, owns how it comes
    back), and no page carries discovery links. Enabled again, all of it
    returns: the feeds, the box and the discovery links at the next load,
    and the line in the "Sidebar" list, ticked and in its old place, the
    next time Settings › Website is loaded. The window keeps its earlier
    settings. <sup>a</sup> <sup>td13</sup> <sup>q9</sup>
    - 14a. Disabled, the plugin's row offers no "Settings" window: the row
      loses its arrow, except for the Site Administrator, whose arrow
      opens only "Delete" and "Upgrade". <sup>td13</sup>
15. **Other feed addresses.** The feeds sit under the journal's gateway
    address, {journal address}/gateway. That address alone lands on the
    journal's home page. A plugin name after it that is not an enabled
    feed plugin of the journal answers "404 Not Found". After the Web Feed
    plugin's name, a feed name other than "atom", "rss2" or "rss" in lower
    case, or no feed name, opens no page of the journal: the app fails,
    and the browser shows its own error page ⚠ [A2](#a2). <sup>c</sup>
    <sup>td14</sup>
    - 15a. On a journal the same gateway address also serves the LOCKSS
      and CLOCKSS pages, once they are ticked on Settings › Distribution ›
      "Archiving" (a new journal has both unticked); *Archiving &
      preservation* describes them. <sup>td14</sup>
16. **Saving the window.** "OK" saves every setting of the window
    together and closes it with "Your changes have been saved."; the feeds
    and the discovery links follow at their next load. <sup>d</sup>
    <sup>td15</sup>
    - 16a. **Refused numbers.** "OK" checks "Number of publications to
      display" on a press and a preprint server always, and on a journal
      while "Display a fixed number of the most recent publications." is
      chosen. It refuses an empty box, a space, zero, a negative number
      and any value that does not start with a whole number above zero
      ("abc", "0.5").
    - 16b. **What a refusal shows.** The window stays open, "Errors
      occurred processing this form" and "Please enter a positive integer
      for recent published items." show above the plugin's description,
      the same message replaces the box's label, and the box is emptied.
      Nothing is saved: the other controls' changes still show in the
      window, and closing it now loses them without a question (Fields, the
      ways out of the window). "OK" pressed again on the emptied box is
      stopped at once with "This field is required." under the box.
      <sup>td15</sup> <sup>q8</sup>
    - 16c. **Kept numbers.** A value that starts with a whole number above
      zero keeps that number: "3abc" reopens as "3", and "2.5" as "2". So
      "1,000" and "1 000" are saved as 1, with "Your changes have been
      saved.", and the feeds then list one item. A plus sign, zeros in
      front and an exponent are read as part of the number: "+5" reopens as
      "5", "007" as "7" and "1e3" as "1000". No number a manager would type
      is too large ("1000000" is kept). <sup>td15</sup>
    - 16d. {OJS} With "Display items in current published issue." chosen,
      the box is not checked: any value is saved, and an empty box, a word,
      zero, a negative number and "0.5" reopen as "0". Choosing "Display a
      fixed number of the most recent publications." over that "0" is
      refused (Rule 16a). In a window that has just refused a number, "OK"
      on the emptied box is stopped even with "Display items in current
      published issue." chosen, with "This field is required." under the
      box ⚠ [A12](#a12). <sup>td15</sup>
17. **A new journal's list choice** {OJS}. A new journal's window arrives
    with "Display a fixed number of the most recent publications." chosen
    and the feeds list the 30 latest submitted articles (Rule 4),
    although the plugin's own default is the current issue ⚠ [A5](#a5).
    <sup>d</sup> <sup>td15</sup>
18. **The site's own pages.** On a site hosting two or more journals the
    Site Administrator can enable "Web Feed Plugin" for the site itself
    and place its box in the site's "Sidebar". The box then shows on the
    site's home page and on its other pages: Login, Register and the page
    about the publishing software. The site has no feed of its own: each of
    the box's links on the site's home page leads back to the site's home
    page. The site's row offers no "Settings" window, whether the plugin is
    enabled there or not: its arrow opens only "Delete" and "Upgrade".
    <sup>h</sup> <sup>td16</sup>

## Side effects

- Saving the "Settings" window shows "Your changes have been saved." to
  the manager who saved it (Rule 16). No email, notification or
  submission log entry comes from the feeds, the box or the window.
  Enabling and disabling the plugin are *Plugins management*'s, with its
  messages. <sup>d</sup> <sup>td15</sup>

## Settings that modify behavior

1. **"Web Feed Plugin"** (Settings › Website › "Plugins" › "Installed
   Plugins" › "Generic Plugins"; default enabled). Enabled: the feeds,
   the box and the discovery links (Rules 1–12). Disabled: the feed
   addresses answer "404 Not Found", and the box, the discovery links
   and the "Settings" action are gone (Rules 14, 14a). *Plugins management*
   owns enabling and disabling. <sup>a</sup>
2. **"Display web feed links on…"** (the plugin's "Settings" window;
   default "…on homepage and issue pages only." {OJS}, "…on homepage
   only." on a press and a preprint server). Each choice sets the pages
   whose header carries the discovery links (Rule 12); the box is not
   affected (Rule 11). <sup>e</sup>
3. **"Display items in current published issue." / "Display a fixed
   number of the most recent publications."** {OJS} (the same window;
   a new journal arrives with the second, [A5](#a5)). The first lists the
   current issue's articles and ignores the number (Rule 5); the second
   lists the journal's articles, the latest submitted first, up to the
   number (Rule 4). <sup>f</sup> <sup>q3</sup>
4. **"Number of publications to display"** (the same window; default
   30). The most articles a feed lists under the fixed-number choice
   (Rule 4). <sup>f</sup>
5. **"Include identifiers (ISBN, keywords, categories, etc.) in the feed
   summary?"** (the same window; default unticked). Ticked: each summary
   opens with the article's section and term lines (Rule 9). Unticked:
   the abstract alone. <sup>g</sup>
6. **"Sidebar"** (Settings › Website › "Appearance" › "Setup"; default
   no block). "Web Feed Plugin" ticked places the box of Rule 11 on every
   public page. [Appearance & theming](U10-appearance-and-theming.md)
   owns the list. <sup>e</sup>
7. **"Users must be registered and log in to view the journal site."**
   ("…view the press site." on a press, "…view the server site." on a
   preprint server)
   (Settings › Users & Roles › "Site Access Options"; default unticked).
   Ticked: a signed-out visitor or feed reader asking for a feed is sent
   to Login (Rule 13). *Roles configuration* owns the option. <sup>b</sup>
8. **"Enable this journal to appear publicly on the site"**
   ("Enable this press…" on a press, "Enable this preprint server…" on a
   preprint server) (Administration › Hosted Journals, "Create Journal" and
   the journal's "Edit"; unticked on the form for a new journal). Unticked:
   a signed-out visitor or feed reader is sent to Login, as in bullet 7
   (Rule 13). *Hosted journals* owns it. <sup>b</sup> <sup>td12</sup>
9. **The journal's own texts**: "Journal Summary", the search indexing
   "Description", the principal and technical support contacts, "License
   Terms", "Publisher" {OJS} ("Press Publisher Name" on a press) and the
   ISSNs {OJS} (Settings › Journal and Settings › Distribution; empty on
   a new journal but for the principal contact).
   Each fills its part of the feed's channel when set (Rule 8).
   [Journal identity & about pages](U07-journal-identity-and-about-pages.md)
   owns the Masthead and Contact tabs. <sup>c</sup>
10. **"Show role title in contributor list"** (Settings › Users & Roles ›
    "Roles", a role's "Edit"; ticked on every role a new journal has,
    unticked on a role added later with "Create New Role").
    Ticked: the RSS 2.0 feed's authors line names the role in brackets.
    Unticked: contributors with that role stand there without it (Rule
    7a). *Roles configuration* owns the box. <sup>c</sup> <sup>q2</sup>

## Cross-feature interactions

- [Announcements](U12-announcements.md) owns the announcement feed {OJS}:
  its own plugin, "Announcement Feed Plugin", its own box and its own
  addresses under the same gateway address. Nothing is shared with the
  article feeds but the gateway address.
- [Appearance & theming](U10-appearance-and-theming.md) owns the
  "Sidebar" list and what happens to a placed box whose plugin is
  disabled (Rules 23–25); this spec owns what the box shows (Rule 11).
- *Plugins management* owns the "Installed Plugins" list, enabling and
  disabling a plugin and the messages of both (Rule 14).
- [Journal identity & about pages](U07-journal-identity-and-about-pages.md)
  owns who opens the Settings pages and the texts the channel shows
  (Rule 8).
- [Article landing page & reading](U13-article-landing-page-and-reading.md)
  owns the page an item's link opens on a journal and a preprint server;
  *Monograph landing page* owns a book's page.
- [Publish schedule & versions](U49-publish-schedule-and-versions.md)
  owns publishing, scheduling and unpublishing, which put an article in
  a feed and take it out (Rule 3); [Issues](U50-issues.md) owns which
  issue is current and the order of its table of contents (Rules 5, 5a).
- [Sections](U17-sections.md), [Categories](U16-categories.md) and
  [Publication metadata](U40-publication-metadata.md) own the section,
  categories, keywords, subjects and disciplines an item names (Rules 7,
  9).
- *Roles configuration* and *Hosted journals* own the two access settings
  of Rule 13.
- [Archiving & preservation](U67-archiving-preservation.md) {OJS} owns the LOCKSS and CLOCKSS pages
  under the same gateway address (Rule 15).
- *Languages & locales* owns the interface languages a feed can be read
  in (Rule 10).

## Canonical scenarios

Every scenario runs on a scratch journal, press or preprint server with
throwaway accounts, its feeds read by a visitor, signed out, in a second
browser; the accounts, their passwords and the tooling recipe are in the
footnote. <sup>s</sup>

1. **The three feeds of a journal with a published article** {OJS OMP OPS}

   Given: a visitor, signed out, on a scratch journal "Sea Letters" whose
   "Web Feed Plugin" nobody has touched, where the Author Ada Author's
   article "Tidal Patterns", the word "Tidal" in italics in its title, with
   the abstract "Tides follow the moon.", is published with the date
   2024-03-05, the same Author's "Draft Study" is submitted and still in
   the workflow and, on a journal, their "Future Tides" is scheduled in the
   unpublished issue Vol. 1 No. 2 (2026); and a second scratch journal
   where the article "Elsewhere" is published.

   - **The Atom feed**: open {journal address}/gateway/plugin/WebFeedGatewayPlugin/atom,
     {journal address} being the address of the journal's home page: the
     browser shows a page of marked-up text with no tab title. The feed's
     title is "Sea Letters" and its link the journal's home page; it holds
     one item, its title "Tidal Patterns" in plain text, with no mark of
     the italics; the item's link is the article's page, its author "Ada
     Author", its summary "Tides follow the moon." and its publication date
     "2024-03-05T00:00:00+00:00" (Rules 1, 7, 8; Fields, the three tables).
   - **The RSS 2.0 feed**: open the same address ending in "/rss2" in
     place of "/atom": a page of marked-up text again, holding the same
     one item; its authors line reads "Ada Author (Author)", its date
     "Tue, 05 Mar 2024 00:00:00 +0000", and the feed's language "en"
     (Rule 2; Fields, the three tables).
   - **The RSS 1.0 feed**: open the address ending in "/rss": the browser
     downloads the file "rss.rdf", which holds the same item, dated
     "2024-03-05", and the language "en" (Rule 2; Fields, the three
     tables).
   - **Not in the feeds**: none of the three holds "Draft Study",
     "Future Tides" {OJS} or "Elsewhere" (Rule 3).
   - **The item's link**: follow the link of the Atom feed's item: it
     opens the article's page of "Tidal Patterns" (on a press, the
     book's page), where "Tidal" is in italics (Rule 7; Fields, "What each
     item carries").
   - **Other gateway addresses**: open {journal address}/gateway: the
     journal's home page opens. Open
     {journal address}/gateway/plugin/NoSuchPlugin/atom: the page answers
     "404 Not Found" (Rule 15).
   - **Control**: the second journal's Atom feed, at its own address,
     holds "Elsewhere" (Rule 3). <sup>s</sup>

2. **The feeds follow publishing** {OJS OMP OPS}

   Given: Journal Manager, and a visitor, signed out, in a second browser,
   on a scratch journal where Ada Author's articles "Tidal Patterns",
   dated 2024-03-05, and "Coral Reefs" were submitted and published, in
   that order.

   - **Before**: the visitor opens
     {journal address}/gateway/plugin/WebFeedGatewayPlugin/atom
     ({journal address} being the address of the journal's home page)
     and the same address ending in "/rss2" and in "/rss" in place of
     "/atom": each feed lists "Coral Reefs", then "Tidal Patterns" (Rules
     2, 3, 4).
   - **An edited title**: Journal Manager: open "Tidal Patterns", the
     lower of the two, in its workflow; on its "Title & Abstract" page
     change "Title" to "Tidal Patterns and Currents" and press "Save".
     The visitor reloads the three feeds: each lists "Coral Reefs", then
     "Tidal Patterns and Currents", the new title in the old place (Rule
     4b). Change "Title" back to "Tidal Patterns" and press "Save".
   - **Unpublished**: Journal Manager: open "Tidal Patterns" in its
     workflow and unpublish it, as [Publish schedule &
     versions](U49-publish-schedule-and-versions.md) scenario 3 does. The
     visitor reloads the three feeds: each lists "Coral Reefs" alone
     (Rule 3).
   - **Published again**: publish "Tidal Patterns" again, as that spec's
     scenario 10 does. The visitor reloads the three feeds: each lists
     "Tidal Patterns" again, together with "Coral Reefs"; which of the two
     stands first is left unjudged from here on [A8](#a8) (Rule 3).
   - **A second version**: create a new version of "Tidal Patterns", as
     that spec's scenario 4 does; on the new version's "Title & Abstract"
     page change "Title" to "Tidal Patterns Revisited" and press "Save".
     On its "Contributors" page add Cara Listed, an Author
     (cara.listed@example.org, Canada), and {OJS OMP} then Tom Turner, a
     Translator (tom.turner@example.org, Canada), as [Contributors &
     affiliations](U41-contributors-and-affiliations.md) scenario 1 adds a
     person. Then publish the new version, as scenario 5 of *Publish
     schedule & versions* does. The visitor reloads the three feeds: the
     item reads "Tidal Patterns Revisited" in place of "Tidal Patterns",
     and its date is the new version's publication date, no longer
     2024-03-05 (Rule 7; Fields, "What each item carries").
   - **Several contributors**: in the same three feeds, the item's authors
     line in the RSS 2.0 feed reads "Ada Author, Cara Listed (Author); Tom
     Turner (Translator)" ("Ada Author, Cara Listed (Author)" on a
     preprint server); the Atom and RSS 1.0 feeds give one name per
     contributor, without a role (Rule 7a; Fields, "What each item
     carries").
   - **Control**: "Coral Reefs" stays in the three feeds throughout (Rule
     3). <sup>s</sup>

3. **The "Latest publications" box, and the plugin switched off** {OJS OMP OPS}

   Given: Journal Manager, and a visitor, signed out, in a second browser,
   on a scratch journal where the article "Tidal Patterns" is published
   and the plugin's "Number of publications to display" is saved at 5.

   - **Placed**: open Settings › Website › "Appearance" › "Setup":
     "Sidebar" lists "Web Feed Plugin", unticked. Tick it and press
     "Save" ([Appearance & theming](U10-appearance-and-theming.md) owns
     the list) (Settings bullet 6).
   - **The box**: the visitor reloads the journal's home page: the
     sidebar holds a box headed "Latest publications", with three logo
     links whose images read "Atom logo", "RSS2 logo" and "RSS1 logo";
     the same box shows on "About the Journal" and on the article's page
     of "Tidal Patterns" (Rule 11).
   - **Its links**: press "Atom logo": the Atom feed shows as a page of
     marked-up text listing "Tidal Patterns". Go back and press "RSS2
     logo": the RSS 2.0 feed shows the same way. Go back and press "RSS1
     logo": the browser downloads the file "rss.rdf" (Rule 11; Fields,
     "The three feeds").
   - **Switched off**: Journal Manager: open Settings › Website ›
     "Plugins" › "Installed Plugins", untick "Web Feed Plugin" under
     "Generic Plugins" and confirm: its row has no arrow (Rule 14a). The
     visitor reloads the home page: it has no "Latest publications" box,
     and its source carries no feed link. Each of the three feed
     addresses, {journal address}/gateway/plugin/WebFeedGatewayPlugin/atom
     ({journal address} being the address of the journal's home page)
     and the same address ending in "/rss2" and in "/rss", answers "404
     Not Found". Load Settings › Website again and open "Appearance" ›
     "Setup": "Sidebar" no longer lists "Web Feed Plugin"; leave the tab
     unsaved (Rule 14; Settings bullet 1).
   - **Switched on again**: tick "Web Feed Plugin" on "Installed
     Plugins": its arrow opens "Settings" again, and that window reads 5
     in "Number of publications to display". The visitor reloads the home
     page: the "Latest publications" box is back, the page's hidden header
     carries the three feed links again, and the Atom feed lists "Tidal
     Patterns" (Rules 12, 14).
   - **Control**: before the first "Save", the visitor's home page had no
     "Latest publications" box, while its source already carried the three
     feed links (Rules 1, 12). <sup>s</sup>

4. **Where the feeds are advertised** {OJS OMP OPS}

   Given: Journal Manager, and a visitor, signed out, in a second browser,
   on a scratch journal where the article "Tidal Patterns" is published,
   on a journal in the published issue Vol. 1 No. 1 (2024), which has a PDF
   of its own.

   - **The plugin's window**: open Settings › Website › "Plugins" ›
     "Installed Plugins": under "Generic Plugins", "Web Feed Plugin" is
     ticked. Press the arrow beside it, then "Settings": a window titled
     "Web Feed Plugin" opens with "This plugin produces RSS/Atom web
     syndication feeds." and, under a heading "Settings", "Display web
     feed links on homepage and issue pages only." chosen ("Display web
     feed links on homepage only." on a press and a preprint server),
     {OJS} "Display a fixed number of the most recent publications."
     chosen [A5](#a5), 30 in "Number of publications to display",
     "Include identifiers (ISBN, keywords, categories, etc.) in the feed
     summary?" unticked, and the buttons "Cancel" and "OK" (Rules 1, 17;
     Fields, the settings window).
   - **A new journal's discovery links**: the visitor opens the journal's
     home page and views its source: it carries three feed links, one per
     feed; on a journal the "Archives" page, the page of Vol. 1 No. 1 and
     the page the issue's own PDF opens on carry them too (Rule 12).
   - **"…on all application pages."**: Journal Manager: choose "Display
     web feed links on all application pages." and press "OK": the window
     closes and "Your changes have been saved." shows (Rule 16; Side
     effects). The visitor opens "About the Journal" and the article's
     page of "Tidal Patterns": each page's source now carries the three
     feed links (Rule 12; Settings bullet 2).
   - **"…on issue pages only."** {OJS}: reopen the window, choose
     "Display web feed links on issue pages only." and press "OK". The
     visitor reloads the home page: its source carries no feed link; the
     "Archives" page, the page of Vol. 1 No. 1 and the page the issue's
     own PDF opens on still carry the three (Rule 12; Settings bullet 2).
   - **Control**: before the first "OK", the source of "About the
     Journal" and of the article's page carried no feed link (Rule 12).
     <sup>s</sup>

5. **Which articles, and how many** {OJS OMP OPS}

   Given: Journal Manager, and a visitor, signed out, in a second browser,
   on a scratch journal where the articles "Alpha", "Beta" and "Gamma"
   were submitted and published in that order, dated 2024-03-03,
   2024-03-02 and 2024-03-01, "Gamma" in the categories "Cat One" and "Cat
   Two", which stand in that order in the journal's list of categories,
   with the abstract "Currents turn at dusk.", the keywords "tides" and
   "moon", typed in that order, the subject "Oceanography" and the
   discipline "Marine science", and, on a journal, "Alpha" and "Beta" in
   the current issue, Vol. 1 No. 1 (2024), and "Gamma" in another
   published issue, Vol. 1 No. 2 (2024).

   - **The latest submitted first**: the visitor opens
     {journal address}/gateway/plugin/WebFeedGatewayPlugin/atom
     ({journal address} being the address of the journal's home page)
     and the same address ending in "/rss2" and in "/rss" in place of
     "/atom": each feed lists "Gamma", "Beta" and "Alpha", in that order,
     although "Alpha" carries the latest date; "Gamma" carries "Cat One",
     "Cat Two", "tides", "moon", "Oceanography" and "Marine science" among
     its subject terms, one term each, worded as entered, "Cat One" before
     "Cat Two" and "tides" before "moon", and its summary is "Currents turn
     at dusk." (Rules 2, 4, 9c; Fields, "What each item carries").
   - **"Include identifiers…" ticked**: Journal Manager: open Settings ›
     Website › "Plugins" › "Installed Plugins", press the arrow beside
     "Web Feed Plugin", then "Settings"; tick "Include identifiers (ISBN,
     keywords, categories, etc.) in the feed summary?" and press "OK":
     "Your changes have been saved." shows. The visitor reloads the three
     feeds: "Gamma"'s summary opens with the line "Section: Articles"
     ("Section: Preprints" on a preprint server; on a press, whose book is
     in no series, no such line), then the lines "Categories: Cat One, Cat
     Two", "Keywords: tides, moon", "Subjects: Oceanography" and
     "Disciplines: Marine science", then an empty line and "Currents turn
     at dusk." (Rules 9, 9c; Settings bullet 5).
   - **A number below the count**: reopen the window, type 2 in "Number of
     publications to display" in place of 30 and press "OK": "Your changes
     have been saved." shows. The visitor reloads the three feeds: each
     lists "Gamma" and "Beta", and no "Alpha" (Rule 4; Settings bullet 4).
   - **"Display items in current published issue."** {OJS}: reopen the
     window, choose "Display items in current published issue.", empty
     "Number of publications to display" and press "OK": "Your changes
     have been saved." shows; reopened, the box reads 0 (Rule 16d). The
     visitor opens the page of Vol. 1 No. 1: it lists "Alpha" and "Beta".
     The visitor reloads the three feeds: each lists the same two, in
     either order, and no "Gamma" (Rules 5, 5a; Settings bullet 3).
   - **Control**: before "Include identifiers…" was ticked, "Gamma"'s
     summary carried no "Categories:" line (Rule 9). <sup>s</sup>

6. **The window's number box, "Cancel" and leaving unsaved** {OJS OMP OPS}

   Given: Journal Manager, on a scratch journal whose "Web Feed Plugin"
   window nobody has saved.

   - **"Cancel"**: open Settings › Website › "Plugins" › "Installed
     Plugins", press the arrow beside "Web Feed Plugin", then "Settings".
     Choose "Display web feed links on all application pages.", type 5 in
     "Number of publications to display" in place of 30, tick "Include
     identifiers (ISBN, keywords, categories, etc.) in the feed summary?"
     and press "Cancel": the window closes, with no question. Reopen it:
     "Display web feed links on homepage and issue pages only." ("Display
     web feed links on homepage only." on a press and a preprint server)
     is chosen, the box reads 30 and "Include identifiers…" is unticked
     (Fields, the settings window and the ways out of it).
   - **The back arrow after a change**: replace 30 with 5 and press the
     back arrow at the window's top ("Close"): it asks "The data on this
     form has changed. Do you wish to continue without saving?". Accept:
     the window closes; reopened, the box reads 30 (Fields, the ways out of
     the window).
   - **Leaving the page**: replace 30 with 5, press the window's heading
     "Settings" so that the caret leaves the box, and reload the page: the
     browser asks whether to leave it. Leave, then reopen the window: the
     box reads 30 (Fields, the ways out of the window).
   - **A refused number**: tick "Include identifiers…", replace 30 with
     "abc" and press "OK": the window stays open; "Errors occurred
     processing this form" and "Please enter a positive integer for
     recent published items." show above the plugin's description, the
     same message stands in place of the box's label, and the box is
     empty. Press "OK" again: "This field is required." shows under the
     box (Rules 16a, 16b).
   - **The other refused values**: type "0" and press "OK", then "-3",
     then one space: each is refused the same way, the box emptied each
     time (Rule 16a).
   - **Kept numbers**: press "Cancel" and reopen the window. Replace 30
     with "3abc" and press "OK": the window closes with "Your changes have
     been saved."; reopened, the box reads 3. Do the same with "2.5": it
     reads 2; and with "1000000": it reads 1000000 (Rule 16c).
   - **Control**: reopened after the refusals and "Cancel", the window
     read 30 in the box, with "Include identifiers…" unticked, so nothing
     had been saved (Rule 16b). <sup>s</sup>

7. **A journal with nothing published, and the feed's description** {OJS OMP OPS}

   Given: Journal Manager, and a visitor, signed out, in a second browser,
   on a scratch journal "Quiet Waters" with nothing published, whose
   principal contact is Pat Contact, pat.contact@example.org, and whose
   Settings › Journal › "Masthead" tab already has its initials, "QW",
   and a Country; on a journal, with the published issue Vol. 1 No. 1
   (2024), dated 2024-03-01 and holding no article; the article "First
   Light" waits in Production, on a journal with no issue chosen; and a
   second scratch journal where the article "Open Study" is published.

   - **The Atom feed**: the visitor opens
     {journal address}/gateway/plugin/WebFeedGatewayPlugin/atom
     ({journal address} being the address of the journal's home page):
     the feed's title is "Quiet Waters", its link the journal's home page,
     its author "Pat Contact" with "pat.contact@example.org", and it holds
     no item (Rules 6, 8; Fields, "What the feed says about the journal").
   - **The Atom feed's date**: note the date the feed gives for itself,
     wait ten seconds and reload the page: the date is now at least ten
     seconds later, since with nothing to list it is the moment the feed
     was read (Rule 6).
   - **The RSS 1.0 feed**: open the same address ending in "/rss" in
     place of "/atom": the browser downloads the file "rss.rdf", titled
     "Quiet Waters" and holding no item (Rule 6). Leave the address ending
     in "/rss2" unopened: with nothing to list it fails [A1](#a1).
   - **A current issue with no article** {OJS}: Journal Manager: open
     Settings › Website › "Plugins" › "Installed Plugins", press the arrow
     beside "Web Feed Plugin", then "Settings"; choose "Display items in
     current published issue." and press "OK". The visitor opens the
     addresses ending in "/atom", "/rss2" and "/rss": each gives the feed
     "Quiet Waters" with no item, and the Atom and RSS 2.0 feeds give the
     issue's date, 1 March 2024, as their own (Rule 6b). Journal Manager:
     reopen the window, choose "Display a fixed number of the most recent
     publications." and press "OK".
   - **The RSS 2.0 feed, once the first article is out**: Journal Manager:
     publish "First Light", as [Publish schedule &
     versions](U49-publish-schedule-and-versions.md) scenario 1 does, on a
     journal in Vol. 1 No. 1 (2024). The visitor opens the address ending
     in "/rss2": the feed "Quiet Waters", in "en", with one item, "First
     Light" (Rules 1, 3; Fields, "What the feed says about the journal").
   - **The search indexing "Description"**: Journal Manager: open
     Settings › Distribution › "Search Indexing", type "Letters about
     still water." in "Description" and press "Save". The visitor reloads
     the Atom feed: its description reads "Letters about still water."
     (Rule 8; Settings bullet 9).
   - **"Journal Summary"**: open Settings › Journal › "Masthead", type "A
     journal of quiet seas." in "Journal Summary" and press "Save". The
     visitor reloads the Atom feed: its description now reads
     "`<p>A journal of quiet seas.</p>`" in place of the search indexing
     text [A6](#a6) (Rule 8; Settings bullet 9).
   - **Control**: at the first read, before either save, the Atom feed's
     description was empty (Settings bullet 9); and the second journal's
     Atom feed, at its own address, read twice ten seconds apart in the
     same way, gives the same date for itself both times, as it has an
     article to list (Fields, "What the feed says about the journal").
     <sup>s</sup>

8. **A journal closed to visitors** {OJS OMP OPS}

   Given: a visitor, signed out, and a Reader, on a scratch journal where
   "Users must be registered and log in to view the journal site." ("…view
   the press site." on a press, "…view the server site." on a preprint
   server) is ticked on Settings › Users & Roles › "Site Access Options"
   and the article "Tidal Patterns" is published; a second scratch journal
   without that option, where the article "Open Study" is published; and a
   third, with a Reader of its own, where the article "Hidden Study" is
   published and "Enable this journal to appear publicly on the site"
   ("Enable this press…" on a press, "Enable this preprint server…" on a
   preprint server) is unticked on Administration › Hosted Journals, the
   journal's "Edit".

   - **Signed out**: open
     {journal address}/gateway/plugin/WebFeedGatewayPlugin/atom
     ({journal address} being the address of the journal's home page):
     the Login page opens in place of the feed; the same with the address
     ending in "/rss2" and in "/rss" (Rule 13; Settings bullet 7).
   - **Signed in from there**: open the Atom address once more and sign in
     on that Login page as the first journal's Reader: the Atom feed opens
     at once, listing "Tidal Patterns". Open the addresses ending in
     "/rss2" and "/rss": each gives its feed, listing the same article
     (Rules 3, 13).
   - **A journal not enabled publicly, signed in**: still signed in as that
     Reader, who has no role in the third journal, open the third journal's
     Atom feed at its own address: it shows and lists "Hidden Study" (Rule
     13).
   - **A journal not enabled publicly, signed out**: sign out and open the
     same address: the Login page opens in place of the feed. Sign in there
     as the third journal's Reader: that journal's home page opens, not the
     feed (Rule 13; Settings bullet 8).
   - **Control**: before the sign-in, the second journal's Atom feed, at
     its own address, showed and listed "Open Study" (Rule 13).
     <sup>s</sup>

9. **The feeds read in French** {OJS OMP OPS}

   Given: a visitor, signed out, on a scratch journal with English and
   French (Canada) as its languages, named "Sea Letters" in English and
   "Lettres de mer" in French, with the "Journal Summary" "Letters on the
   sea." and "Lettres sur la mer."; Ada Author's one article there is
   published, titled "Tidal Patterns" and "Motifs des marées", with the
   abstracts "Tides follow the moon." and "Les marées suivent la lune.",
   the copyright holder Ada Author and the copyright year 2024.

   - **The Atom feed in French**: open
     {journal address}/fr_CA/gateway/plugin/WebFeedGatewayPlugin/atom,
     {journal address} being the address of the journal's home page
     without a language at its end: the feed's title is "Lettres de mer"
     and its description holds "Lettres sur la mer."; its one item is
     titled "Motifs des marées", with the summary "Les marées suivent la
     lune." and the rights line "© Ada Author 2024" (Rule 10).
   - **The RSS 2.0 feed in French**: open the same address ending in
     "/rss2" in place of "/atom": the same title, description and item; the
     feed's language reads "fr-CA", the item's authors line "Ada Author
     (Auteur-e)", and its rights hold "© Ada Author 2024" (Rule 10).
   - **The RSS 1.0 feed in French**: open the address ending in "/rss": the
     browser downloads the file "rss.rdf", with the same title, description
     and item, the language "fr-CA" and "© Ada Author 2024" (Rule 10).
   - **Control**: the RSS 2.0 address with "/en/" in place of "/fr_CA/"
     gives the feed "Sea Letters", in "en", its description holding
     "Letters on the sea.", its item "Tidal Patterns" with the summary
     "Tides follow the moon.", the authors line "Ada Author (Author)" and
     "Copyright (c) 2024 Ada Author" in its rights (Rule 10; Fields, "What
     each item carries"). <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - "Show role title in contributor list" unticked on a contributor role,
    as it arrives on a role added with "Create New Role", its contributors
    without a role in the RSS 2.0 feed (Settings bullet 10; Rule 7a): a
    journal sets its contributor roles up once
  - a new order of a published item's contributors, which changes the names
    in the feeds and not the item's last change in the Atom feed (Rule
    4b): the order is settled before the item is published
  - {OJS} "Display items in current published issue." on a journal with
    no published issue, its Atom and RSS 1.0 feeds holding no item (Rules
    5, 6a): a journal lists its current issue before any issue is out only
    while it is being set up, not in an ordinary week
  - {OJS} the same choice after "Unpublish Issue" on the current issue with
    another issue published, the Atom and RSS 1.0 feeds then holding no
    item (Rules 5, 6a): a current issue is seldom taken back
  - the Site Administrator's "Web Feed Plugin" on the site's own pages: its
    box on the site's home page, Login, Register and the page about the
    publishing software, whose links on the home page lead back to it, and
    the site's row without "Settings" (Actors row 6; Rule 18): done once, by
    the Site Administrator alone
- **Nothing new to test**:
  - "0.5" refused, and "+5", "007" and "1e3" kept, in "Number of
    publications to display" (Rules 16a, 16c): the same refusal as
    scenario 6's "abc" and the same saving as its "3abc" and "2.5"
  - "1,000" and "1 000" saved as 1 (Rule 16c): the same saving as
    scenario 6's "3abc"
  - {OJS} a word, zero, a negative number and "0.5" saved with "Display
    items in current published issue." chosen (Rule 16d): the same saving
    as scenario 5's empty box
  - {OJS} "Display a fixed number of the most recent publications." chosen
    over the "0" that leaves (Rule 16d): the same refusal as scenario 6's
    "0"
  - the back arrow, Escape and a press beside the window with nothing
    changed, and the last two after a change (Fields, the ways out of the
    window): the same closing as scenario 6's "Cancel" and the same question
    as its back arrow
  - a feed read in French, its "License Terms", its section and its term
    labels (Rule 10): the same choice of language as scenario 9's name,
    summary, titles and roles
  - an item's subjects and disciplines in the order they were typed (Rule
    9c): the same order as scenario 5's keywords
  - a contributor with "Include this contributor when identifying authors in
    lists of publications." unticked (Rule 7a): named in the same authors
    line as scenario 2's contributors
  - {OMP} "Include identifiers…" ticked on a book outside a series with
    no terms, its summary opening with the empty line, or, without an
    abstract, holding nothing else (Rule 9a): the same empty line as the
    one above the abstract in scenario 5
  - {OJS} the current-issue feed after the issue's articles were ordered
    with "Order" on its "Table of Contents", listing each section's
    articles in that order (Rule 5a)
  - the Editor, the Production Editor and the Site Administrator who holds
    a manager-level role in the journal (Actors rows 3–5): the same
    "Sidebar", "Installed Plugins" row and settings window as scenarios 3
    to 6's Journal Manager
  - that Site Administrator at the plugin's row, box and "Settings" window
    in the journal's "Settings wizard" (Actors rows 4, 5): the same list and
    the same window as scenarios 3 to 6's on Settings › Website
  - the Site Administrator's row of the disabled plugin, whose arrow
    opens only "Delete" and "Upgrade" (Rule 14a): no "Settings", as
    scenario 3's row without an arrow
  - a signed-in reader on an open journal (Actors row 1): the same feed
    as scenario 1's signed-out visitor, as scenario 8's Reader reads it
- **Register carries it**:
  - A1 (the RSS 2.0 feed with nothing to list, also after the only
    published item is taken back; Rules 1, 6, 6a; scenario 7 passes it)
  - A2 (a feed name other than "atom", "rss2" or "rss", or none; Rule 15)
  - A3 (the ISBN the "Include identifiers…" label names; Rule 9b)
  - A8 (an item published for the first time, again or in a
    new version, placed by when it was submitted and, with more items
    than the number, left out, and the acts that do move an item; Rules
    4a, 4c; scenario 2 passes it)
  - A9 {OJS OPS} (the license link of an item under a Creative Commons
    license, empty in the RSS 2.0 and RSS 1.0 feeds, and filled {OJS} for
    an article with "Open Access" ticked; the item table)
  - A12 {OJS} (the window that has just refused a number, stopping
    "Display items in current published issue."; Rule 16d)
  - OPS1 (the RSS 1.0 feed's publisher on a preprint server; the channel
    table)
  - A4 (the box on every page whatever the "Display web feed links…"
    choice; Rules 11, 12)
  - A5 {OJS} (a new journal's list choice; Rule 17; scenario 4 reads it)
  - A6 (the "License Terms" in the copyright line, with their paragraph
    tags; the channel table)
  - A10 (the name a feed gives a contributor who has a "Preferred Public
    Name"; the item table)
  - A11 {OJS} (the current-issue feeds after the articles of two sections
    were ordered; Rule 5a)
  - a Site Administrator with no manager-level role in the journal
    ([→ Journal identity & about pages A1](U07-journal-identity-and-about-pages.md#a1),
    [→ Plugins management A6](U62-plugins-management.md#a6),
    [A9](U62-plugins-management.md#a9); Actors rows 3–5)
  - Escape, or a press beside the window, right after typing a number
    ([→ Custom pages & blocks A21](U09-custom-pages-and-blocks.md#a21);
    Fields, the ways out of the window)
  - closing the window right after a refused "OK", without a question
    ([→ Navigation menus & site chrome A18](U08-navigation-menus-and-site-chrome.md#a18);
    Rule 16b)
  - {OJS} an article of another issue whose unpublished new version is
    given the current issue ([→ Issues A17](U50-issues.md#a17); Rule 5c)
  - {OMP} the extra space before the name of a series without a "Prefix"
    ([→ OAI-PMH OMP6](U19-oai-pmh.md#omp6); Rule 9d)
- **Owned by another feature**:
  - enabling and disabling "Web Feed Plugin" on "Installed Plugins", its
    confirmation and its messages (Actors row 4; *Plugins management*)
  - "Web Feed Plugin" back in the "Sidebar" list, ticked, once the plugin is
    enabled again and Settings › Website is loaded again (Rule 14;
    *[Appearance & theming](U10-appearance-and-theming.md)*, scenario 4)
  - "Enable this journal to appear publicly on the site" unticked when
    "Create Journal" opens (Settings bullet 8; *[Hosted
    journals](U59-hosted-journals.md)*, scenario 2)
  - the Section Editor, the Assistant, the Author, the Reviewer and the
    Reader kept out of the Settings pages, so out of the window and
    "Sidebar" (Actors preamble; *[Journal identity & about
    pages](U07-journal-identity-and-about-pages.md)*, scenario 2)
  - {OJS} the LOCKSS and CLOCKSS pages under the gateway address (Rule
    15a; [Archiving & preservation](U67-archiving-preservation.md))
  - {OJS} an article of the current issue whose newer version was
    published in another issue, still in the three feeds under its newer
    title (Rule 5b; *[Issues](U50-issues.md)*, its
    register's A17)

## Findings register

Verdicts are the author's judgment (claude, 2026-12-28), unreviewed unless
an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A1](#a1) | A journal, press or preprint server with nothing published yet cannot be followed through its RSS 2.0 feed: the link opens an error page | 🐞 | medium · crash: server | issues (claude), 2026-12-07 — re-verified |
| [A2](#a2) | A web feed address with a mistyped or missing feed name shows the browser's error page instead of "404 Not Found" | 🐞 | low · crash: server | issues (claude), 2026-10-02 — re-verified |
| [A3](#a3) | The web feed setting "Include identifiers (ISBN, …)" names an ISBN, and no feed ever carries one | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A8](#a8) | The web feeds list items by when they were submitted, and leave out one published late | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A9](#a9) | A journal's and a preprint server's RSS feeds leave the link to an item's Creative Commons license empty {OJS OPS} | 🐞 | user-visible | — |
| [A12](#a12) | After a refused number, the "Web Feed Plugin" window also stops the choice that needs no number {OJS} | 🐞 | minor | — |
| [OPS1](#ops1) | A preprint server's RSS 1.0 feed names its publisher "Array" | 🐞 | low | issues (claude), 2026-12-07 — re-verified |
| [A4](#a4) | "Display web feed links on…" moves only the hidden discovery links; the visible box shows on every page | ❓ | minor | — |
| [A5](#a5) | A new journal's feeds list the most recent articles, while the plugin's own default is the current issue {OJS} | ❓ | latent | — |
| [A6](#a6) | The feeds' copyright line shows the "License Terms" with their paragraph tags written out | ❓ | minor | — |
| [A10](#a10) | A contributor's "Preferred Public Name" is used in the RSS 2.0 feed only | ❓ | minor | — |
| [A11](#a11) | The current-issue feeds mix the sections of an issue whose articles an editor has ordered {OJS} | ❓ | minor | — |

### All apps

<a id="a1"></a>
**A1 — A journal, press or preprint server with nothing published yet cannot be followed through its RSS 2.0 feed: the link opens an error page** · 🐞 · medium · crash: server.
The RSS 2.0 feed of a journal, press or preprint server with nothing
published yet fails on the server. A visitor who opens it, from the RSS
2.0 icon of the "Latest publications" box or by its address, gets their
browser's own error page, such as Chrome's "This page isn't working". The
Atom and RSS 1.0 feeds of the same journal work and list no items.

"Web Feed Plugin" is on in every new journal, and its home page announces
the three feeds to browsers and feed readers even without the box, so
every new journal, press or server shows this failure until its first
item is published, and again if its only published item is taken back. A
journal whose feeds list the current issue fails the same way while it has
no current issue (Rule 6a).
Since: 2026-06-27 · Basis: probe, 2026-12-28. <sup>f-a1</sup>

<a id="a2"></a>
**A2 — A web feed address with a mistyped or missing feed name shows the browser's error page instead of "404 Not Found"** · 🐞 · low · crash: server.
The application fails on the server when a visitor or a feed reader
opens a web feed address of a journal, press or preprint server with a
feed name that does not exist, or with none: the browser shows its own
error page, such as Chrome's "This page isn't working". The feed names are
"atom", "rss2" and "rss" in lower case, so a mistyped subscription such as
"ATOM" or "atom.xml" fails this way.

They expect "404 Not Found": the same kind of address with a plugin name
that does not exist answers that. On 3.3 the address led to the home
page; since 3.4 the application fails.

Nothing is lost: the three feeds work at their own addresses, and the
feed links the pages offer lead to those. Each such visit adds a server
error to the log. "Web Feed Plugin" is on by default.
Basis: probe, 2026-12-28. <sup>f-a2</sup>
Report: refresh owed — the 3.5 drive of 2026-12-28 corrects the symptom in the report's title, Summary and Observed: the "blank page with no tab title" is what the headless test browser draws for an answer with no content, while Chrome shows "This page isn't working" with "HTTP ERROR 500" and Firefox "Looks like there's a problem with this site"; the failure (`WebFeedGatewayPlugin::fetch()`), its reach and the steps stand (2026-12-28)

<a id="a3"></a>
**A3 — The web feed setting "Include identifiers (ISBN, …)" names an ISBN, and no feed ever carries one** · 🐞 · low.
A manager ticks "Include identifiers (ISBN, keywords, categories, etc.)
in the feed summary?" in the Web Feed Plugin's settings, expecting each
item's summary to name its ISBN, the identifier the label lists first.
The summary names the section (the series on a press), categories,
keywords, subjects and disciplines only.

The label is what is wrong: the option was never written to add an
ISBN, and no app's feeds have ever carried one. A journal and a preprint
server have no ISBN at all. A press does, saved on a book's publication
format and shown on the book's page, and its feeds leave it out too.
Basis: probe, 2026-12-28. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — The display choice does not move the box** · ❓ · minor.
A manager who chooses "Display web feed links on homepage only." (or
"…on issue pages only.") expects the feed links to show there only. The
choice moves only the hidden discovery links; the "Latest publications"
box, the feed links a reader sees, stays on every page it is placed on.
Question: should the choice also decide where the box shows, as the
announcement feed's choice does, or should its label say it concerns the
links a browser discovers? Lean: ✅ as built, with a clearer label: the
box has not followed this choice since at least 2015, and the "Sidebar"
list is where a manager decides where the box goes.
Basis: probe, 2026-12-28. <sup>f-a4</sup>

<a id="a5"></a>
**A5 — A new journal lists recent articles, not the current issue** {OJS} · ❓ · latent.
The plugin ships "Display items in current published issue." as its
default, yet a new journal's feeds list the 30 latest submitted
articles and its window shows "Display a fixed number of the most recent
publications." chosen, because the default is stored in a form the
plugin cannot read back. Screen and feed agree, so no reader sees a
contradiction.
Question: which is a new journal's intended default? Lean: the recent
list, which every journal has had since the default was written in 2010,
with the shipped default corrected to match.
Basis: probe, 2026-12-28. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — The copyright line shows the "License Terms" with their tags** · ❓ · minor.
A manager saves "License Terms" on Settings › Distribution › "License"
expecting the RSS 2.0 and RSS 1.0 feeds' copyright line to read that
text. It reads the text with its paragraph tags written out,
"`<p>{license terms}</p>`", in a part a feed reader treats as plain text. The description taken from "Journal Summary" carries the same tags.
Question: should the feed drop the formatting of "License Terms" from its
copyright line? Lean: 🐞 for the copyright line, where the tags have no
use; the description is a part a feed may carry formatted.
Basis: probe, 2026-12-28. <sup>f-a6</sup>

<a id="a8"></a>
**A8 — The web feeds list items by when they were submitted, and leave out one published late** · 🐞 · medium.
A journal publishes an article and expects its web feeds, "the most
recent publications", to list it first. The feeds place it by the date it
was submitted instead: publishing does not move an item, and neither does
an editorial decision, a new version, or "Unpublish" and "Publish". An
article is in the wrong place whenever an article submitted after it was
published before it. A press and a preprint server do the same.

With more published items than "Number of publications to display" (30
unless changed), an item with that many later submissions already
published stays below the cut and out of all three feeds: a new version
of an older item, or a first publication that took long. Subscribers
never learn of it. The few acts that do move an item have nothing to do
with publishing (Rule 4c).

"Web Feed Plugin" is on by default. Only a journal that chose "Display
items in current published issue." is spared {OJS}.
Basis: probe, 2026-12-28. <sup>f-a8</sup>
Report: refresh owed — the 3.5 drive of 2026-12-28 adds to the report's Cause, whose list of what moves `submissions.last_modified` names the submission wizard as the only user of `Repo::submission()->edit()`: "Change Submission Language For" on the workflow (`PKPSubmissionController::changeLocale()`, OJS, OMP and OPS) and a book's work-type menu, even when it picks the type already set, go through it too; the same drive saw on screen what the report has as read in the code or not driven, a new version and a first publication on OJS, OMP and OPS, and a feed of 30 with 31 published items (2026-12-28)

<a id="a9"></a>
**A9 — A journal's and a preprint server's RSS feeds leave the link to an item's Creative Commons license empty** {OJS OPS} · 🐞 · user-visible.
A journal publishes an article under a Creative Commons license, such as
CC BY 4.0, and expects its RSS 2.0 and RSS 1.0 feeds to tell a program
which license it is, in the part each item has for that link. A press's
feeds do; a journal's and a preprint server's leave the link empty, so a
service that reads it finds no license. The license address still stands
in the item's rights text, where a person can read it.

Only an article with "Open Access" ticked on its issue's "Table of
Contents" has the link filled {OJS}. The box arrives unticked, and only a
subscription journal has it: an open access journal's "Table of Contents"
offers no such box.
Basis: probe, 2026-12-28. <sup>f-a9</sup>

<a id="a10"></a>
**A10 — A contributor's "Preferred Public Name" is used in the RSS 2.0 feed only** · ❓ · minor.
A contributor saved as Paul Plain, with "P. Public" as the "Preferred
Public Name", is "P. Public" on the article's page, in the Contributors
list and in the RSS 2.0 feed, and "Paul Plain" in the Atom and RSS 1.0
feeds. With the preferred name typed in English only, the RSS 2.0 feed read
in French says "Paul Plain" too.
Question: should all three feeds use the preferred name? Lean: 🐞, since
the article's page and two of its feeds name the same person differently.
Basis: probe, 2026-12-28. <sup>f-a10</sup>

<a id="a11"></a>
**A11 — The current-issue feeds mix the sections of an issue whose articles an editor has ordered** {OJS} · ❓ · minor.
An editor orders an issue's articles with "Order" and "Done" on its "Table
of Contents", and the issue's page follows, section by section. With
"Display items in current published issue." chosen, the feeds do not: with
"Two", "One" and "Three" in one section and "Four" and "Five" in the next,
they list "Two", "Four", "One", "Five", "Three".
Question: should the feeds list the articles as the issue's page does?
Lean: yes, section by section, the order the editor set and sees.
Basis: probe, 2026-12-28. <sup>f-a11</sup>

<a id="a12"></a>
**A12 — After a refused number, the "Web Feed Plugin" window also stops the choice that needs no number** {OJS} · 🐞 · minor.
A Journal Manager types "abc" in "Number of publications to display" and
presses "OK": the window refuses it and empties the box. They then choose
"Display items in current published issue.", which uses no number, and
press "OK" again, expecting it to save. It is stopped with "This field is
required." under the empty box. In a window opened afresh the same choice
saves with the box empty; here any text typed in the box, even "abc", gets
the save through.
Basis: probe, 2026-12-28. <sup>f-a12</sup>

### OPS

<a id="ops1"></a>
**OPS1 — A preprint server's RSS 1.0 feed names its publisher "Array"** · 🐞 · low.
A reader of a preprint server's RSS 1.0 feed, which the Web Feed plugin
serves, expects the server's name as the feed's publisher, the way a
journal's feed carries its "Publisher" setting and a press's its "Press
Publisher Name" setting. Instead the feed's publisher field reads
"Array", on every preprint server and in every language.
The Web Feed plugin is on by default for every new server, and the
server's home page links its feeds. The Atom and RSS 2.0 feeds carry no
publisher and are not affected, and the server's own pages are right.
Before the change that brought this in, a server's feed left the
publisher out; now it prints a wrong one. The fix outputs the server's
name in the feed's language.
Since: 2025-09-09 · Basis: probe, 2026-12-28. <sup>f-ops1</sup>

### Retired

<a id="a7"></a>
**A7 — Every keyword, subject and discipline read "Array" in the feeds** · ✅ · retired. Fixed upstream (pkp/webFeed#20, pkp/pkp-lib#13644).

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code read 2026-12-28 at the version's checkouts: ojs `f773b2bdae`, omp
`2b54ca0344`, ops `a01504111a`, each with lib/pkp `f8d3de8bd3`. The plugin
is an app-side copy in each app, `plugins/generic/webFeed`, a submodule of
`pkp/webFeed` at the same commit `5e128c7` in all three (the trees are
byte-identical, `diff -r`); its only app switch is
`WebFeedPlugin::hasIssues()` (the application name contains "ojs"). A note
dated 2026-12-28 was driven on that code, on scratch contexts with
throwaway accounts unless it says otherwise, at least twice per app with
the same answer; "three apps" in it means OJS, OMP and OPS. The scripts are
kept as `k1.js` to `k4.js` in
`lines/stable-3_5_0/shared/playwright/checks/U18-stable-3_5_0/K1/` to
`K4/`. A drive with an earlier date was made on the apps' development
branch unless the note names a commit of this version.

<a id="fn-a"></a>
**a** — `WebFeedPlugin extends GenericPlugin`; `register()` registers, only when `getEnabled($mainContextId)`, `WebFeedBlockPlugin` (category `blocks`) and `WebFeedGatewayPlugin` (category `gateways`) and calls `setupTemplateLinks()`. `getContextSpecificPluginSettingsFile()` returns `settings.xml` (`enabled` true, `displayPage` `homepage`, `displayItems` `issue` typed `bool`, `recentItems` 30, `includeIdentifiers` false), which `PluginSettingsDAO::installSettings()` writes for every new context. `getActions()` adds the `settings` `LinkAction` (`manager.plugins.settings` "Settings", an `AjaxModal` titled with `getDisplayName()`) only while enabled. Display name `plugins.generic.webfeed.displayName` "Web Feed Plugin" (the block and the gateway report the same name). Disabled, the gateway is not registered and `GatewayHandler::__construct()` throws `NotFoundHttpException` for `op == 'plugin'` with an unknown plugin name. Live-probed 2026-12-28 (Purpose; Rule 1), three apps: note td1; OJS listed "Announcement Feed Plugin" as a row of its own, unticked on a new journal, while a press and a preprint server with announcements on listed no such row and answered "404 Not Found" at `…/gateway/plugin/AnnouncementFeedGatewayPlugin/atom`.

<a id="fn-b"></a>
**b** — Settings access: `ManagementHandler` / `PluginGridHandler` with `CanAccessSettingsPolicy` (the Journal identity spec's note on settings access). Feeds: `APP\pages\gateway\GatewayHandler` in each app (OJS ops `index`, `lockss`, `clockss`, `plugin`; OMP and OPS `index`, `plugin`), no `authorize()` override, so `PKPHandler::authorize()` adds `RestrictedSiteAccessPolicy` (login exemptions `user`, `login`, `help`, `header`, `sidebar`, `payment`, `invitation`; `gateway` is not one), and `PKPPageRouter::route()` sends a signed-out request for a disabled context to `login` unless the page is `login` or `invitation`. The gateway plugin's `getPolicies()` is the empty default. Live-probed 2026-12-28 (Actors preamble, rows 1, 3–5), three apps, one account per permission level: the Journal, Press or Preprint Server Manager, the Editor and the Production Editor (OJS, OMP) and an administrator enrolled as a manager in the context had "Settings" in the side menu, opened all five entries, ticked and unticked the box in "Sidebar", and disabled, enabled and saved the plugin. The Section Editor, an assistant, the Reviewer (OJS, OMP), the Subscription Manager (OJS), the Author, the Reader, an Editor whose role had "Permit changes to Settings" unticked (OJS, OMP) and a manager of another context got "The current role does not have access to this operation." at all five; a signed-out visitor got Login. An administrator with no manager-level role in the context got the access-denied page at all five on OMP and OPS; on OJS the five pages opened, "Web Feed Plugin" could be placed in "Sidebar" and saved, the plugin's row offered "Delete" and "Upgrade" only, and unticking it brought the alert of row 4 with the feeds still answering 200. The wizard (`index/admin/wizard/{id}`), three apps: with a manager-level role in the context the box and "Settings" worked as on Settings › Website; without one the row and the refusal were as on OJS's Settings › Website, a press's alert in its own words; its "Appearance" tab has no "Sidebar" list. Rule 13: note td12.

<a id="fn-c"></a>
**c** — `WebFeedGatewayPlugin::fetch()`: returns false (the handler then redirects to the context's `index`) with no context or the plugin disabled; `FEED_MIME_TYPE` `atom` `application/atom+xml`, `rss` `application/rdf+xml`, `rss2` `application/rss+xml`; anything else throws `Exception('Invalid feed format')`. Templates `atom.tpl`, `rss2.tpl`, `rss.tpl`. Channel: `$context->getLocalizedName()`; link `{url context=…}`; description `getLocalizedDescription()` else `getLocalizedData('searchDescription')` (`PKPSearchIndexingForm`, `common.description` "Description"); Atom `<updated>` and RSS 2.0 `<pubDate>` from `$latestDate`; Atom `<author>` `contactName` / `contactEmail`; RSS 2.0 `<managingEditor>` `contactEmail (contactName)`, `<webMaster>` `supportEmail` with `(supportName)` printed when `contactName` is set (both contacts are required on the Contact tab, so the name always prints); `<language>` and `<dc:language>` `LocaleConversion::toBcp47(Locale::getLocale())`; `<copyright>` / `<prism:copyright>` `licenseTerms` through `escape:"html"` (A6); RSS 1.0 `<dc:publisher>` from `publisherInstitution` (OJS), `publisher` (OMP) and `getData('name')` (OPS), the per-language array of the server's name (OPS1), `<prism:issn>` `printIssn` else `onlineIssn`. Item: link `{url page=$publicationPage op=$publicationOp path=urlPath|default:submissionId}` with `article/view` (OJS), `catalog/book` (OMP), `preprint/view` (OPS); title `getLocalizedTitle()` of `getCurrentPublication()`, whose default format `text` strips the tags; Atom `<author><name>` and RSS 1.0 `<dc:creator>` `getFullName(false)` per author; RSS 2.0 one `<dc:creator>` `getAuthorString($userGroups)`, whose second argument, `$includeInBrowseOnly`, is left at its default `false`, so every author is named whatever their `includeInBrowse`; it joins neighbors of one user group by `common.commaListSeparator` ", ", writes the group's name once in brackets after the last of them when the group's `showTitle` is set, and puts `common.semicolonListSeparator` "; " before an author of another group (lib/pkp `f8d3de8bd3`; Rule 7a); `<summary>` / `<description>` only when an abstract or `includeIdentifiers`; subject terms as Atom `<category>`, RSS 2.0 `<category domain>` and RSS 1.0 `<dc:subject>` for every identifier regardless of `includeIdentifiers`; dates Atom `date_format:"Y-m-d\TH:i:sP"` (`PKPTemplateManager::smartyDateFormat()`, Carbon `translatedFormat`), RSS 2.0 `DATE_RSS|date:(datePublished|strtotime)`, RSS 1.0 `date_format:"Y-m-d"`; rights `submission.copyrightStatement` "Copyright (c) {$copyrightYear} {$copyrightHolder}", RSS adds `licenseUrl` and a `<cc:license>` resource when the license is Creative Commons and (OJS, OPS) the access status is open (A9); RSS 1.0 `prism:startingPage`, `endingPage`, `doi`. Language: the feed renders in the request's locale (pkp/webFeed "Use UI Language in Web Feeds", 2024). Live-probed 2026-12-28 (the three feeds; Rules 2, 7, 8, 10): notes td1, td2, td6, td7, td9; the authors line is note q2. The Atom, RSS 2.0 and RSS 1.0 addresses answer `application/atom+xml`, `application/rss+xml` and `application/rdf+xml`; Chromium shows the first two as text and saves the third as `rss.rdf`, from the address and from "RSS1 logo" alike. On a context with more than one interface language, `{journal address}/gateway/…` answers 302 to `{journal address}/en/gateway/…`, the language of the visit; the box's links carry the language already. Live-probed 2026-12-28 (Rule 15): note td14.

<a id="fn-d"></a>
**d** — `WebFeedPlugin::manage()` with `verb=settings`: `SettingsForm` (`FormValidatorPost`, `FormValidatorCSRF`); `readInputData()` empties `recentItems` when `(int)` of it is not above zero and adds a `required` check (`plugins.generic.webfeed.settings.recentItemsRequired`) when `!hasIssues()` or `displayItems === 'recent'`; `execute()` writes `displayPage` string, `displayItems` string, `recentItems` int, `includeIdentifiers` bool; on success `createTrivialNotification()` (`common.changesSaved` "Your changes have been saved."). Template `settingsForm.tpl`: `plugins.generic.webfeed.description` (with a `<br>`), heading `plugins.generic.webfeed.settings` "Settings", radios `displayPage` `all` / `homepage` (`settings.homepageAndIssues` on OJS, `settings.homepage` otherwise) / `issue` (OJS), radios `displayItems` `issue` / `recent` (OJS), text `recentItems` (`settings.recentArticles` "Number of publications to display"), checkbox `includeIdentifiers`, `{fbvFormButtons}` (default `common.ok` "OK" and `common.cancel` "Cancel") and `common.requiredField`. The radios are checked through the `compare` modifier (`==`), so the stored `true` of a new journal's `displayItems` equals both "issue" and "recent" and both radios carry `checked`, of which a browser keeps the last. `addCheck()` with `required` also marks the box as required for the browser's own check (`FormValidator`, `$form->cssValidation`), so a window sent back after a refusal stops an empty box before anything is sent (Rule 16b; A12). Live-probed 2026-12-28 (the window; Rules 16, 17): note td15.

<a id="fn-e"></a>
**e** — Box: `WebFeedBlockPlugin extends BlockPlugin` with no `getContents()` override, so `PKPTemplateManager::displaySidebar()` prints `templates/block.tpl` wherever the context's `sidebar` lists `WebFeedBlockPlugin`: `div.block_web_feed`, heading `plugins.generic.webfeed.blockTitle` "Latest publications", three links `gateway/plugin/WebFeedGatewayPlugin/{atom,rss2,rss}` with images `lib/pkp/templates/images/{atom,rss20_logo,rss10_logo}.svg` and alt texts `plugins.generic.webfeed.{atom,rss2,rss1}.altText`. Discovery links: `setupTemplateLinks()` hooks `TemplateManager::display` for page requests with a context and adds three `<link rel="alternate">` headers with the contexts `frontend` (`all`), `frontend-index` and `frontend-issue` (`homepage`) or `frontend-issue` (`issue`), resolved by `PKPTemplateManager::getResourcesByContext()` against the requested page (`index` for the home page, `issue` for `issue/archive` and `issue/view`). Before the plugin left the OJS tree (pkp/pkp-lib#8770, 2023-03-14), `WebFeedBlockPlugin::getContents()` checked only that a current issue existed (since 2015), never `displayPage`. Live-probed 2026-12-28 (Actors rows 2–3; Rules 11, 12): notes td10, td11.

<a id="fn-f"></a>
**f** — `fetch()`: `Repo::submission()->getCollector() ->filterByContextIds([$context])->filterByStatus([STATUS_PUBLISHED]) ->limit($recentItems)->orderBy(ORDERBY_LAST_MODIFIED, DESC)`, where `$recentItems` is `abs((int) recentItems)` or `DEFAULT_RECENT_ITEMS` 30; on OJS with `displayItems === 'issue'`, `filterByIssueIds([current published issue ?? 0])`, which keeps a submission when any of its publications carries the issue's id (`APP\submission\Collector::getQueryBuilder()`, a subquery on `publications.issue_id`; read 2026-12-28, ojs `f773b2bdae`), so an article whose current version was published in another issue stays and its item takes that version's title (Rule 5b; the Issues spec's A17, same filter), no limit, `orderBy(ORDERBY_SEQUENCE, ASC)` (`ORDER BY po.seq` alone, not by section), and `$latestDate` the issue's `datePublished`; the issue's "Table of Contents" "Order" writes each article's publication `seq` from 1 within its section (`OrderCategoryGridItemsFeature`, `TocGridHandler::setDataElementInCategorySequence()`), scheduling leaves it 0, so articles never ordered tie and PostgreSQL returns the tie in the rows' order on disk, which later writes change; the issue's page (`Repo::submission()->getInSections()`, published and scheduled, the same sort, grouped by section) is a different query and can break the tie otherwise (Rule 5a); otherwise `$latestDate` is the first submission's `lastModified`, null for an empty list. `rss2.tpl` writes the RSS 2.0 channel's `<pubDate>` always (`{capture}{$latestDate|strtotime}{/capture}`, then `DATE_RSS|date:$latestDate`), so with nothing listed PHP's `date()` gets the empty string and throws `TypeError` (A1, note f-a1); Atom's `<updated>` gets the current time from Carbon for null. Scheduled OJS articles carry `STATUS_SCHEDULED` and are left out. Publishing, unpublishing and publishing again leave the submission's `lastModified` where it was in the three apps (A8): `PKP\publication\Repository::publish()` stamps the publication only, no app's own `APP\publication\Repository` adds a stamp, and `Repo::submission()->updateStatus()` and `DecisionType` save through `dao->update()`, which stamps nothing. After "Submit" the writers of the column are `Repo::submission()->add()` / `edit()` (the submission wizard; `PUT submissions/{id}`, which on OMP the workflow's work-type menu sends, whichever type is chosen; and `PKPSubmissionController::changeLocale()`, which ends in `edit()` and refuses a submission with more than one version or a published one), `UnassignReviewerForm`, `ReinstateReviewerForm` and the native import (lib/pkp `f8d3de8bd3`, omp `2b54ca0344`; Rule 4c), so otherwise it stays at the submission's `date_submitted`. Live-probed 2026-12-28 (Rules 3 to 5): notes td2 to td4 and q3 to q5; the native import was not driven.

<a id="fn-g"></a>
**g** — `WebFeedGatewayPlugin::getIdentifiers()`: `section.section` ("Section" on OJS and OPS, "Series" on OMP) with the section's title, `category.category` "Categories", `common.keywords` "Keywords", `common.subjects` "Subjects", `search.discipline` "Disciplines", each with the current publication's localized values; the templates print `{label}: {values joined by ", "}<br />` per identifier and one more `<br />` before the abstract. No ISBN, publication format or DOI is read. Label `plugins.generic.webfeed.settings.includeIdentifiers`. Keywords, subjects and disciplines arrive as vocabulary entries, and `getIdentifiers()` passes on each entry's `name` (pkp/webFeed `3eec193`, merged by pkp/webFeed#20, carried by `5e128c7`; A7, retired). `ControlledVocab`'s `getBySymbolic()` reads the entries `orderBy('seq')`, and `insertBySymbolic()` numbers them as they were typed; the category collector orders by the parent's and then the category's own `seq` (lib/pkp `f8d3de8bd3`; Rule 9c). Live-probed 2026-12-28 (Rule 9): notes td8, q6.

<a id="fn-h"></a>
**h** — Site level: the plugin's `getEnabled()` falls back to the request's context id, 0 on the site's pages, and the site's own `sidebar` is read by `displaySidebar()` when there is no context. With no context, `fetch()` returns false and `GatewayHandler::plugin()` redirects to the site's `index`. `setupTemplateLinks()` adds nothing without a context. The Site Settings tabs show on a multi-journal site (*Site settings*). Live-probed 2026-12-28 (Actors row 6; Rule 18): note td16.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-12-28 (Actors row 1; Rule 1; the address table), three apps: on a new scratch journal, press and preprint server made with no plugin setting, "Web Feed Plugin" was ticked under "Generic Plugins", with "Settings" among its row's actions, stood unticked in "Sidebar", and no public page had its box. Signed out, Atom and RSS 1.0 answered 200 at once and RSS 2.0 answered 500 until an item was published (A1). A context made on "Create Journal" ("Create Press", "Create Server") sent all three addresses to Login for a signed-out visitor; for the Site Administrator Atom and RSS 1.0 answered 200 and RSS 2.0 500. Signed in as the context's Reader, as the manager and as the administrator, the three documents were identical to the signed-out ones.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-12-28 (Rules 2, 3), three apps: every read gave the same titles in the same order in the three feeds. An item in the workflow, one at Production, a scheduled one (OJS in the unpublished issue Vol. 9 No. 1 (2031); OMP and OPS dated 2031-05-04) and another context's items were absent; an item published on screen was there at the next load, and "Unpublish" ("Unpost" on OPS) took it out at the next load. OJS: publishing the future issue brought its scheduled article in and "Unpublish Issue" took it out. Where a newly published item stands is note q3. The documents also carry parts no table lists: the generator and, in RSS 2.0, `guid`, `ttl` and `docs`.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-12-28 (Rules 4, 4b), three apps: with 31 published items and the window never opened, each feed listed 30, the latest submitted first; the number at 31 added the last one, at 3 left three. An item started before another and submitted after it stood above it. A title saved on the "Title & Abstract" page of a published item showed at the next load in the old place; in Atom the item's `<updated>` moved to the time of the save, later than that of the item above it, and the feed's own `<updated>` did not move: the item's date is the publication's `lastModified`, which the edit stamps, and the order and the feed's date follow the submission's, which it does not. A saved abstract moved the item's date the same way; a new order saved on the "Contributors" list changed the names in the feeds and left that date alone (Rule 4b; the item table's Date).

<a id="fn-td4"></a>
**td4** — Live-probed 2026-12-28 (Rules 5, 5a), OJS: with "Display items in current published issue." chosen and the number at 1, the feeds listed all five published articles of the current issue, and not its unpublished one, its scheduled one or another issue's; "Current Issue" on the other issue switched them to that issue's article at the next load. Never ordered, the five stood in the feeds as "Five, One, Two, Three, Four" where the issue's page had "One, Two, Three | Five, Four", and a saved title changed both in one of the two runs. After "Order" and "Done", three articles in "Articles" and two in "Essays": page "Two, One, Three | Four, Five", feeds "Two, Four, One, Five, Three"; ordered again, page "One, Three, Two | Four, Five", feeds "Four, One, Five, Three, Two", both runs alike in the pattern. "Done" numbered both sections, the untouched one too, and a title saved afterwards left the order alone. After "Unpublish Issue" on the current issue, with another still published, the "Current" page read "No Current Issue" and the feeds were as with nothing to list (note q1). The windows of a press and a preprint server offer no such choice. Test run 2026-09-26 (scenario 5), OJS, on the development branch: with two unordered articles' rows swapped on disk between the page's read and the feeds' read, the feeds listed them in the other order in 4 runs of 4. Rules 5b and 5c are note q5.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-12-28 (Rule 7; the item table), three apps: the link opened `article/view/{id}` (OJS), `catalog/book/{id}` (OMP) and `preprint/view/{id}` (OPS), with the URL Path in place of the number when one is set, headed by the title. A title with a word in italics read in full and without a tag in the three feeds, while the page showed the italics. A second version retitled but not published left the first title in the feeds; once published, the new title showed, with the second version's publication date. Dates read `2024-03-05T00:00:00+00:00`, `Tue, 05 Mar 2024 00:00:00 +0000` and `2024-03-05`. The summary carried the abstract as saved, its tags escaped; with no abstract and "Include identifiers…" unticked there was none. Each section or series, category, keyword (one of them `Salt & "Pepper"`), subject and discipline was a term of its own, with the box ticked or not. Rights read "Copyright (c) {year} {name}", RSS 2.0 and RSS 1.0 adding the license address, RSS 1.0 the pages (12 and 34, OJS) and the DOI when set. The names are note q2.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-12-28 (Rule 8; the channel table), three apps, each text saved on screen and the feeds read at the next load: the title was the context's name, the link its home page; the description was empty on a new context, filled by "Search Indexing" › "Description", and replaced by "Journal Summary" ("Press Summary", "Server Summary") once saved, with its `<p>`. The feed's date equaled the first item's submission last change and, at the current-issue choice (OJS), the issue's publication date. Atom named the principal contact and address, RSS 2.0 added the technical support contact once saved; the language read "en"; the copyright parts appeared once "License Terms" was saved, with its tags (A6). RSS 1.0's publisher read OJS's "Publisher", OMP's "Press Publisher Name" and, on OPS, "Array" (OPS1); its ISSN was the online ISSN until a print ISSN was saved (OJS); the feeds of a press and a server carry none.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-12-28 (Rules 9 to 9d; A3), three apps: ticked and "OK", each summary opened "Section: Articles" ("Series: …" on a press, "Section: Preprints" on a server), then the "Categories:", "Keywords:", "Subjects:" and "Disciplines:" lines, an empty line and the abstract; unticked again, the abstract alone. On OMP a book outside any series with no terms opened with the empty line, and one that had no abstract either had a summary of that empty line alone (OJS and OPS: the "Section:" line and an empty line). No ISBN showed with an ISBN-13 saved on the book's publication format. OMP (Rule 9d): the series "Plain Series" stood in the "Series:" line and in the subject term with an extra space before it, and one with the "Prefix" "The" read "The Prefixed Series" with none; `getIdentifiers()` takes the name from `Section::getLocalizedTitle()`, which joins an empty prefix and a space to it, the cause the OAI-PMH spec's OMP6 describes. The order of the terms is note q6.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-12-28 (Rule 10), three apps, on contexts with texts in both languages: with the public pages switched to French, the box read "Dernières publications" with "Logo Atom", "Logo RSS2" and "Logo RSS1"; its links opened `…/fr_CA/gateway/plugin/WebFeedGatewayPlugin/…` with the French name, summary and license terms of the context, the French title and abstract, the labels "Rubrique" (OJS), "Séries" (OMP), "Série" (OPS), "Catégories", "Mots-clés", "Sujets" and "Discipline(s)", the roles "Auteur-e" (three apps) and "Traducteur-trice" (OJS, OMP), and rights reading "© {French name} {year}"; the language read "fr-CA". The French address typed directly, and the address without a language in a browser that prefers French, gave the same. Parts with no French text stayed English; the publisher, the ISSN and the contacts did not change.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-12-28 (Actors rows 2–3; Rule 11), three apps: ticked in "Sidebar" and saved, the box showed, signed out and as a Reader, on every public page visited that has a sidebar: home, the About pages, "Announcements", a custom page, a category, Search, Login, Register, "Reset Password"; OJS "Archives", issues, an article; OMP the catalog, "New Releases", a series, a book; OPS "Archives", a preprint. It was the same with nothing published and at every "Display web feed links…" choice, and left when unticked. The PDF and HTML reading pages and the "404 Not Found" page have no sidebar. Pressing "Atom logo" and "RSS2 logo" showed the feed as text; "RSS1 logo" downloaded `rss.rdf`.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-12-28 (Rule 12), three apps, each choice read after "OK" on the pages of note td10: three `<link rel="alternate">` feed links (Atom, RSS 1.0, RSS 2.0) exactly on the pages of the table. "…on all application pages." includes the PDF and HTML reading pages, and not the "404 Not Found" page. OJS: the page an issue's own PDF opens on carries them at both issue choices, as does the current issue's address; an article's PDF and HTML pages do not. A new context's own choice put them on the OJS home, "Archives" and issue pages, and on the OMP and OPS home page only.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-12-28 (Rule 13; Settings bullets 7, 8), three apps, both settings changed on their own screens: signed out, a restricted journal's feed landed on `…/login?source=…/gateway/plugin/WebFeedGatewayPlugin/atom`, and signing in there opened that feed; a journal not enabled publicly sent it to `…/login` with no return address, and signing in there opened the journal's home page. Signed in as the context's Reader, and as a Reader of another context with no role in this one, the three feeds showed the published item on both. Undone, the feeds were open again. The "Site Access Options" box arrived unticked and read "…view the journal site.", "…view the press site." and "…view the server site.". "Create Journal", "Create Press" and "Create Server" opened with "Enable this journal to appear publicly on the site" ("this press", "this preprint server") unticked; the contexts the test seeding makes have it ticked.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-12-28 (Rules 14, 14a; Settings bullet 1), three apps, with the box placed and "…on all application pages." chosen: unticking asked "Are you sure you want to disable this plugin?"; then every feed address, an unknown feed name included, answered "404 Not Found", no page showed the box or a discovery link, a manager's row had no arrow, and the Site Administrator's arrow opened "Delete" and "Upgrade" only, on the same page and after a reload. Enabled again: "Settings" back in the row, the box and the discovery links on every page, the feeds with their items, and the window with its earlier choice, number and tick. The "Sidebar" list is note q9.

<a id="fn-td14"></a>
**td14** — Live-probed 2026-12-28 (Rule 15; A2), three apps, signed out, as the journal's Reader and as the Site Administrator: `{journal address}/gateway`, `…/gateway/` and `…/gateway/index` landed on the home page; `…/gateway/plugin/NoSuchPlugin/atom`, the gateway's name in lower case, `WebFeedPlugin`, `WebFeedBlockPlugin`, no plugin name, an unknown page after the gateway and the announcement gateway while its plugin was off (on a press and a server always) answered "404 Not Found"; the unknown feed names of A2 answered 500 (note f-a2). Rule 15a, OJS: a new journal had "LOCKSS" and "CLOCKSS" unticked on Settings › Distribution › "Archiving", and `{journal address}/gateway/lockss` and `/gateway/clockss` then landed on the home page; each showed its page once its own box was ticked. A press and a server have no "Archiving" tab and answered "404 Not Found" at both addresses.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-12-28 (Actors row 5; the window; Rules 16, 17; Side effects), three apps: the window as described, with a new context's choices, 30 and the box unticked. All settings changed at once and saved came back on reopening, and the feeds and the discovery links followed at their next load; the save left no email, notification or log entry. An empty box, a space, "0", "-3", "-0.5", "abc", "x5" and "0.5" were refused as Rule 16b says, the other controls' changes showing in the window and unsaved after a reload; "OK" on the emptied box showed "This field is required." without reaching the server, and a good number typed there saved with the other changes. "3abc" reopened as "3", "2.5" as "2", "+5" as "5", "007" as "7", "1e3" as "1000", "1000000" as "1000000", "1,000" and "1 000" as "1", after a reload too. Twenty 9s were saved and reopened as "9223372036854775807", the largest whole number PHP holds, so that is the most the box keeps. OJS, "Display items in current published issue." chosen in a window opened afresh: an empty box, "abc", "-3", "0" and "0.5" were saved and reopened as "0"; "Display a fixed number of the most recent publications." over that "0" was refused. Closing the window is note q8.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-12-28 (Actors row 6; Rule 18), three apps, on a copy of each install, as the Site Administrator: with many contexts, Administration › "Site Settings" had the tabs "Appearance" and "Plugins"; with exactly one it had "Site Setup" alone, and with none both showed again. "Web Feed Plugin" stood unticked under "Generic Plugins"; ticked, it was offered in the site's "Sidebar" after a reload, and placed, the box showed, signed out and as the administrator, on the site's home page, Login, Register and `about/aboutThisPublishingSystem`. Each of its links, pressed on the home page, landed on the site's home page. The site's row offered "Delete" and "Upgrade" only, ticked or not, and the site's pages carried no discovery links. A Journal Manager at the Administration address got the access-denied page. Live-probed 2026-09-26, on the development branch: `/index.php/index/gateway/plugin/WebFeedGatewayPlugin/atom` answered "404 Not Found" while the site's plugin was off, and any feed name, `json` included, redirected to the site's home page while it was on, so the site shows no A2 failure.

<a id="fn-q1"></a>
**q1** — Live-probed 2026-12-28 (Rules 6, 6a, 6b; the channel table's Date; A1), three apps, on a context with nothing published, signed out and as the manager, by address and from the placed box: Atom answered 200 with no item and the second of the read as its `<updated>`; `rss.rdf` downloaded with no item; RSS 2.0 answered 500 with an empty body. The state came back when the context's only published item was unpublished. OJS, "Display items in current published issue." chosen: the same three answers with no published issue, and again after "Unpublish Issue" on the current one while another stayed published; with a published current issue that held no published article, all three answered 200 with no item, Atom and RSS 2.0 with the issue's `datePublished`.

<a id="fn-q2"></a>
**q2** — Live-probed 2026-12-28 (Rule 7a; the item table's Authors; Settings bullet 10; A10), three apps: the RSS 2.0 line read "Ada Author, Cara Listed (Author); Tom Turner (Translator); P. Public (Author)", with Cara's "Include this contributor when identifying authors in lists of publications." unticked, and, after Tom was moved up, "Tom Turner (Translator); Ada Author, Cara Listed, P. Public (Author)". On OPS the second role was one added for the check, "Commentator": a new server has Author as its only contributor role, and "Add Contributor" shows no "Contributor's role" until a second one exists. OJS offers "Author" and "Translator"; OMP "Author", "Volume editor", "Chapter Author" and "Translator". Atom and RSS 1.0 named all four, the last as "Paul Plain". "Show role title in contributor list" was ticked on every role of a new context (18 on OJS, 19 on OMP, 5 on OPS); unticked on Author, then on the other role, it took out that role's brackets alone. "Create New Role" opened with it unticked at every permission level; the added OPS role stood without brackets until it was ticked.

<a id="fn-q3"></a>
**q3** — Live-probed 2026-12-28 (Rules 3, 4, 4a; A8), three apps, in the three feeds: "First", submitted before "Second" and published on screen after it, stood below it; so it did after "Unpublish" ("Unpost") and publishing again, and after a new version. With the number at 1, "Second" alone was listed after each of the last two. An item submitted before 30 others and published last, on screen, was in none of the feeds at 30. Items that went through decisions first (OJS, OMP "Accept and Skip Review" and "Send To Production"; OPS "Decline Submission" and "Revert Decline") took their place by submission too.

<a id="fn-q4"></a>
**q4** — Live-probed 2026-12-28 (Rule 4c), in the three feeds, each act read at the next load. OJS, OMP, on published items: "Unassign Reviewer" on an unanswered request, "Cancel Reviewer" on an accepted one and "Reinstate Reviewer" each put the item first; "Unassign Reviewer" pressed before the publication did so once the item was published. OMP: the menu at the top of the workflow, with "Edited Volume" and "Monograph", is offered on a published and on an unpublished book; the other type and the type already set both put the book first, with no notice. Three apps, on a context with English and French (Canada) as submission languages: "Changed", submitted before "Untouched" and "Control", was switched to French in "Change Submission Language For" and stood first once published, while "Untouched" stood last; "Change" was not offered on a published item.

<a id="fn-q5"></a>
**q5** — Live-probed 2026-12-28 (Rules 5b, 5c), OJS, "Display items in current published issue." chosen, Vol. 1 No. 2 current and Vol. 1 No. 1 published: version 2 of "A", retitled, moved to Vol. 1 No. 1 with "Change Issue" and published there, left "A" in the feeds and on the current issue's page under version 2's title, and Vol. 1 No. 1 listed it too; while version 2 was a draft the old title stood. "C", published in Vol. 1 No. 1 alone, joined the feeds and the current issue's page under its published title as soon as its unpublished version 2 was given Vol. 1 No. 2; once that version was published, both issues' pages listed "C" under version 2's title. The filter of note f takes any version's issue, whatever its status.

<a id="fn-q6"></a>
**q6** — Live-probed 2026-12-28 (Rule 9c), three apps: "Categories: Zeta Category, Alpha Category", the journal's list order, became "Alpha Category, Zeta Category" once that list was reordered; the keywords "tides", "moon", `Salt & "Pepper"`, the subjects "zinc", "acid" and the disciplines "Zoology", "art history" kept the order typed, none of it alphabetical; the item's subject terms went the same way in the three feeds.

<a id="fn-q7"></a>
**q7** — Live-probed 2026-12-28 (Rule 12), OJS: the page of back issues is headed "Archives" and its link in the site's menu reads "Archives" (`archive.archives`); its source carried the three feed links at the "…on homepage and issue pages only." and "…on issue pages only." choices.

<a id="fn-q8"></a>
**q8** — Live-probed 2026-12-28 (the ways out of the window; Rule 16b), three apps, as the manager, 37 cases each, the window reopened after every one with nothing saved. The arrow's accessible name is "Close" and the window has no "×". Asked by the arrow: after a typed number, with the caret in the box or not, a changed round button and a changed tick box; its "Cancel" kept the window and its changes. Asked by Escape and by a press beside the window: after a changed round button and a number whose box had been left, not with the caret still in it. Leaving the page: asked after a changed round button, a changed tick box and a number whose box had been left; with the caret still in the box a reload and a move to another address, both started by the script, asked nothing, and what a person gets there from the address bar or the reload key was not seen. After a refused "OK" none of the four asked; the arrow and leaving the page were tried there with a round button changed as well, Escape and the press beside the window with the number alone.

<a id="fn-q9"></a>
**q9** — Live-probed 2026-12-28 (Rule 14), three apps, the box placed: after "OK" on the "Disable" question the visitor's next load of the home page had no box and no discovery link, while "Appearance" › "Setup", opened without loading the page again, still listed "Web Feed Plugin", ticked; after a reload it was gone. After the plugin was enabled again the public pages had the box at their next load, and the list showed it, ticked and in its old place, only after a reload.

<a id="fn-s"></a>
**s** — Seeding for the scenarios. Each scenario runs on its own scratch context from `POST scenarios/context` (`docs/process/scenarios.md`), with throwaway `users[]` (password: the username twice, `docs/process/users.md`): an `author` who submits every article (in scenarios 1, 2 and 9 `givenName` "Ada", `familyName` "Author"), a `manager` (the Journal Manager, Press Manager or Preprint Server Manager) in scenarios 2 to 7, a `reader` in scenario 8 (one in the first context and one in the third), and a signed-out visitor in a second browser context. Articles come from `POST scenarios/submission` by the `author`, published with `published: true` and `datePublished`; articles published one after another in the seed change in that order, which is the order the recent list follows, since each is also submitted in that order (Rule 4; note td3). Categories come from the context's `categories[]` and the version's `categories` (paths; a press takes `categories` only); on OJS an issue from `issues[]` and the submission's `issue`, and a scheduled article from `published: true` into an issue seeded unpublished; an article is published only in an issue, so on OJS `published: true` with no `issue` goes into the journal's current issue or, with none, into a published "Vol. 1 No. 1 ({this year})" made for it. Only scenario 3 passes `plugins`; everywhere else the plugin is as a new context has it (`docs/process/seed-facts.md`), and the box is never seeded (`sidebar`): scenario 3 places it on screen. On a preprint server scenarios 2 and 7, which open the workflow's "Title & Abstract", pass the server's own section as `sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]`: without a stored word limit that page does not open. Scenario 1: context `name` "Sea Letters"; "Tidal Patterns" (`title` `<i>Tidal</i> Patterns`, `abstract` "Tides follow the moon.", `datePublished` `2024-03-05`, published) and "Draft Study" (`submitted: true`, not published); on OJS `issues: [{volume: 1, number: 2, year: 2026}]` and "Future Tides" `published: true` with that `issue`; a second context with "Elsewhere" published. Scenario 2: "Tidal Patterns" (`datePublished` `2024-03-05`) and then "Coral Reefs", both published; the title's edit and its undoing, the unpublish, the second publish, the new version and its two added contributors are the screens' (no key makes a second version, and `contributors[]` answers 400 on this version); a new preprint server has no contributor role but Author, so the Translator is added on a journal and a press only. Scenario 3: `plugins: {webfeedplugin: {enabled: true, settings: {recentItems: 5}}}` and no `sidebar`; "Tidal Patterns" published. Scenario 4: "Tidal Patterns" published, on OJS with `issue` into `issues: [{volume: 1, number: 1, year: 2024, published: true, galleys: [{label: 'PDF', file: 'article.pdf'}]}]`, whose own PDF opens at `issue/view/{issueId}/{galleyId}`. Scenario 5: `categories: [{path: 'cat-one', title: 'Cat One'}, {path: 'cat-two', title: 'Cat Two'}]`; "Alpha", "Beta" and "Gamma" seeded and published in that order with `datePublished` `2024-03-03`, `2024-03-02` and `2024-03-01`, "Gamma" with `abstract` "Currents turn at dusk.", `categories: ['cat-one', 'cat-two']`, `keywords: ['tides', 'moon']`, `subjects: ['Oceanography']` and `disciplines: ['Marine science']` (the "Metadata" page's term lists, `docs/process/scenarios.md`); on OJS `issues[]` with Vol. 1 No. 2 (2024) and then Vol. 1 No. 1 (2024), both published, the last of the list being the current issue, "Alpha" and "Beta" with `issue` No. 1 and "Gamma" with No. 2 (an article published without `issue` would go into the current one); the new context's own section ("Articles"; "Preprints" on a server) is the one the "Section:" line names, and a scratch press has no series. Scenario 6: nothing published. Scenario 7: context `name` "Quiet Waters", `acronym` "QW" and a Country (a scratch context has neither, and its "Masthead" tab refuses "Save" until both are filled, `docs/process/seed-facts.md`; the Country is seeded with `country`, `docs/process/scenarios.md`, or picked on that tab before its "Save"), `contactName` "Pat Contact" and `contactEmail` "pat.contact@example.org"; no article published, "First Light" seeded unpublished in Production (OJS and OMP `decisions: ['skipExternalReview', 'sendToProduction']`; OPS submitted only) and, on OJS, without `issue`, beside `issues: [{volume: 1, number: 1, year: 2024, published: true, datePublished: '2024-03-01'}]` (`publicknowledge` collects the suites' published items on a used test install, so the empty reads never use it); a second context with "Open Study" published, for the Control. Scenario 8: `restrictSiteAccess: true`, "Tidal Patterns" published, a `reader`; a second context without the key with "Open Study" published; a third with `context.enabled: false`, its own `reader` and "Hidden Study" published. Scenario 9: `context` with `primaryLocale` `en`, `supportedLocales`, `supportedFormLocales` and `supportedSubmissionLocales` `['en', 'fr_CA']`, and `name` and `description` ("Journal Summary") as locale maps; the article's `title`, `abstract` and `copyrightHolder` as locale maps ("Ada Author" in both languages), `copyrightYear` 2024, `published: true`. A seeded `description` is stored without the paragraph tags the "Masthead" tab adds (A6), so the scenario reads that the text is there and not the whole part. The mail catcher is not read: nothing is emailed (Side effects). Live-probed 2026-09-25 and 2026-09-26, on the development branch: the recipe of scenarios 1 to 8, without what this version adds (the title in italics, the added contributors, the issue's own PDF, the issue of "Gamma", "First Light" and its issue, the third context of scenario 8), built these contexts on the three apps, and seeded plugin settings are stored with the types the window's "OK" stores. Test run 2026-09-26 (scenario 7), all three apps: on a scratch journal seeded with its initials alone, the "Masthead" tab kept "Save" grayed out, showing "Please correct one error." and "Go to Country: This field is required." with "Country" marked required; with "Canada" picked there first, the "Journal Summary" save went through and the suites passed.

<a id="fn-f-a1"></a>
**f-a1** — Note f: `rss2.tpl` calls `date(DATE_RSS, …)` on the empty `$latestDate`, and PHP 8 throws "date(): Argument #2 ($timestamp) must be of type ?int, string given". Written this way since pkp/webFeed `2780559e3a` (2026-06-27; in 3.5.0-6), and in `5e128c7`, the commit the three apps point at. pkp/webFeed#25, merged on the plugin's `stable-3_5_0` on 2026-12-15, writes the date only when there is one; no app pointed at it on 2026-12-28. Live-probed 2026-12-28 (A1; Rules 6, 6a): note q1; in a full Chrome the address showed "This page isn't working" and "HTTP ERROR 500", in Firefox "Looks like there's a problem with this site" and "500 Internal Server Error", and a blank page with no tab title is what the headless test browser draws for an answer with no content. Walked 2026-12-07 on this version, all three apps, at ojs `ee8eb496d5`, omp `e0274aa19`, ops `1ca63f642b`, lib/pkp `b02a51381d`, webFeed `5e128c7`: on a new context, "RSS2 logo" opened a 500, `application/rss+xml`, with an empty body and an empty tab title; Atom answered 200 with the time of the read as its `<updated>`, and RSS 1.0 downloaded `rss.rdf` with no item. Issue report: [pkp-e2e#1160](https://github.com/pkp/e2e/issues/1160), closed; its file was deleted on 2026-12-18.

<a id="fn-f-a2"></a>
**f-a2** — Note c: `fetch()` throws `Exception('Invalid feed format')` for a type outside `FEED_MIME_TYPE`, including none; an unknown plugin name throws `NotFoundHttpException` in the handler's constructor instead. Live-probed 2026-12-28 (Rule 15; A2), three apps, signed out, as the journal's Reader and as the Site Administrator: `…/WebFeedGatewayPlugin/json`, `…/WebFeedGatewayPlugin`, `…/WebFeedGatewayPlugin/`, `…/ATOM`, `…/Rss2`, `…/rss1`, `…/atom.xml` and `…/WebFeedGatewayPlugin?type=atom` answered 500 with an empty body, and the server's log had "Uncaught Exception: Invalid feed format"; `…/atom/` and `…/atom/extra` served the Atom feed. What Chrome and Firefox show for the empty answer is in note f-a1. 3.3 and 3.4 were read in the code for the issue report, not driven here.
Issue report: [docs/issues/U18-A2-unknown-feed-name-blank-page.md](../../../../docs/issues/U18-A2-unknown-feed-name-blank-page.md), filed as [pkp-e2e#537](https://github.com/pkp/e2e/issues/537).

<a id="fn-f-a3"></a>
**f-a3** — Note g. The label key is `plugins.generic.webfeed.settings.includeIdentifiers`; OMP keeps ISBNs on publication formats' identification codes, which `getIdentifiers()` never reads. Live-probed 2026-12-28 (A3), OMP: with an "ISBN-13 (15)" code, 9780306406157, saved on the book's publication format and shown on the book's page, none of the three feeds carried it, the box ticked; the label read the same on the three apps.
Issue report: [docs/issues/U18-A3-web-feed-identifiers-label-names-isbn.md](../../../../docs/issues/U18-A3-web-feed-identifiers-label-names-isbn.md), filed as [pkp-e2e#538](https://github.com/pkp/e2e/issues/538).

<a id="fn-f-a4"></a>
**f-a4** — Note e: the block has not read `displayPage` since at least `edd1785a0d` (2015-11-16, OJS tree); OJS's announcement feed block (`AnnouncementFeedBlockPlugin`) does read its own `displayPage`, as the Announcements spec's feed rule states. Live-probed 2026-12-28 (A4), three apps: at every choice the box stayed on every page that has a sidebar, those without a discovery link included. OJS, both boxes placed: the announcement feed's own choice moved its box (home and "Announcements"; "Announcements" alone; every page read) while "Latest publications" stayed on all six pages.

<a id="fn-f-a5"></a>
**f-a5** — Note d: `settings.xml` declares `displayItems` with `type="bool"` and value `issue` (since OJS `4f709fb952`, 2010-07-07, "Configure web feed plugin by default"); `DAO::convertToDB()` casts it to `1`, read back as `true`, so `fetch()`'s `$displayItems === 'issue'` is false and the feed takes the recent list. Live-probed 2026-12-28 (A5; Rule 17): new contexts on the three apps stored `displayItems` as `1` typed `bool`; the OJS window arrived on "Display a fixed number…", and a journal with 31 published articles whose window was never opened listed 30 in each feed, the one submitted first left out. The window's first "OK" rewrites `displayItems` as the text the chosen button sends (OJS "recent"; OMP and OPS, whose window has no such choice, an empty value), so a journal whose window was ever saved no longer carries the unreadable default; nothing on screen changes.

<a id="fn-f-a6"></a>
**f-a6** — Note c: the channel's copyright prints `licenseTerms`, and its description `description` or `searchDescription`, through `escape:"html"`, so the rich-text editor's `<p>` arrives as `&lt;p&gt;`. Atom declares its `<subtitle>` `type="html"`; RSS 2.0 `<copyright>` and RSS 1.0 `<prism:copyright>` are plain-text elements. Live-probed 2026-12-28 (A6), three apps: after "License Terms" and "Journal Summary" were saved on screen, the copyright parts and the description read "<p>…</p>".

<a id="fn-f-a8"></a>
**f-a8** — Note f: the recent list is ordered by the submission's `lastModified`, which publishing leaves alone in the three apps (lib/pkp `f8d3de8bd3`). Walked 2026-10-02 on this version, all three apps, at ojs `091fb65453`, omp `9c5e24246`, ops `38b61882d3`, lib/pkp `cf3f984335`, webFeed `cd16aa3`, with the issue's kept script `shared/playwright/checks/issues/published-item-not-moved-up-feeds/walk.js` on the default dataset (Rule 4a; A8): on OJS, publishing version 1.1 of submission 1 left its stored date at `2026-10-02 11:30:18`; in the three apps the item published again kept its place in the three feeds and, with "Number of publications to display" at 1, was in none of them. Live-probed 2026-12-28 (A8), three apps, a first publication, a new version and a feed of 30 with 31 published items included: notes q3, q4.
Issue report: [docs/issues/U18-A8-published-item-not-moved-up-feeds.md](../../../../docs/issues/U18-A8-published-item-not-moved-up-feeds.md), filed as [pkp-e2e#539](https://github.com/pkp/e2e/issues/539).

<a id="fn-f-a9"></a>
**f-a9** — Note c: `rss2.tpl` and `rss.tpl` print `<cc:license>` for every item and give it its `rdf:resource` only when `isCCLicense()` holds and the publication's `accessStatus` equals the app's "open" constant (`ARTICLE_ACCESS_OPEN`, `PREPRINT_ACCESS_OPEN`); for OMP `fetch()` passes `null`, which skips the second test. `accessStatus` is 0 unless something sets it: on OJS the "Open Access" box of an issue's "Table of Contents" does (`TocGridHandler`), on OPS the code read found no screen that does. Live-probed 2026-12-28 (A9), three apps: with the CC BY 4.0 license chosen on Settings › Distribution › "License" and an item then published on screen, its `<dc:rights>` ended with `https://creativecommons.org/licenses/by/4.0` on the three apps, while the `<cc:license>` of RSS 2.0 and RSS 1.0 carried no address on OJS and OPS (`<cc:license />`) and `rdf:resource="https://creativecommons.org/licenses/by/4.0"` on OMP. OJS, a subscription journal with two articles in one issue: the "Table of Contents" had an "Open Access" column, unticked; ticked on one article, that article's link carried the address at the next load and the other's stayed empty. An open access journal's "Table of Contents" has the column "Title" alone.

<a id="fn-f-a10"></a>
**f-a10** — Note c: `atom.tpl` and `rss.tpl` print `$author->getFullName(false)`, which leaves the preferred name out, and `rss2.tpl` prints `getAuthorString()`, which calls `getFullName()` with its default, `$preferred` true; that takes the preferred name of the feed's own language and, without one, the given and family name (`PKP\identity\Identity`, lib/pkp `f8d3de8bd3`). Live-probed 2026-12-28 (A10), three apps: a contributor saved with the given name "Paul", the family name "Plain" and the "Preferred Public Name" "P. Public", in English only, read "P. Public" in the RSS 2.0 line, in the Contributors list and on the item's page, and "Paul Plain" in Atom, in RSS 1.0 and in the French RSS 2.0 line.

<a id="fn-f-a11"></a>
**f-a11** — Note f: the feed sorts by the publications' `seq` alone, which "Order" and "Done" number from 1 within each section, so the first of every section ties at 1. Live-probed 2026-12-28 (A11), OJS: note td4.

<a id="fn-f-a12"></a>
**f-a12** — Note d: the refused number adds the `required` check to the form that is sent back, whose box then carries the browser's required mark whatever list choice is picked afterwards. Live-probed 2026-12-28 (A12), OJS: "abc" refused, "Display items in current published issue." chosen, "OK" on the empty box: "This field is required." and no request sent; with "abc" typed again the window saved and reopened on "0".

<a id="fn-f-ops1"></a>
**f-ops1** — Note c: pkp/webFeed `2d71f68` "pkp/pkp-lib#11795 fix publisher metadata for omp and ops" (2025-09-09, pkp/webFeed#13; in the releases since 3.5.0-2) passes `$context->getData('name')`, the per-language array of the server's name, to `rss.tpl`, which prints it as "Array"; OJS's `publisherInstitution` and OMP's `publisher` are plain text. Live-probed 2026-12-28 (OPS1): on every server read, in English and in French, `<dc:publisher>` read "Array"; OJS showed its "Publisher", OMP its "Press Publisher Name". Driven 2026-12-07 on this version at ops `1ca63f642b` for the issue report, the same. Issue report: [pkp-e2e#1159](https://github.com/pkp/e2e/issues/1159) ([docs/issues/2026-09-26-webfeed-ops-publisher-array.md](../../../../docs/issues/2026-09-26-webfeed-ops-publisher-array.md)).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| The "Latest publications" box and its three links | the sidebar of the journal's public pages, once placed | AFFR-094 |
| The three feeds and the gateway address {OJS} (the LOCKSS and CLOCKSS pages are [Archiving & preservation](U67-archiving-preservation.md)'s) | {journal address}/gateway, …/gateway/plugin/WebFeedGatewayPlugin/{atom,rss2,rss} | ROUTE-037 |
| The three feeds and the gateway address {OMP} | the same addresses on a press | ROUTE-059 |
| The three feeds and the gateway address {OPS} | the same addresses on a preprint server | ROUTE-076 |
| "Web Feed Plugin": its row, its "Settings" window, its discovery links | Settings › Website › "Plugins" › "Installed Plugins" › "Generic Plugins" | PLUG-030 |
| The same row and "Settings" window, for the Site Administrator (Actors rows 4, 5) | Administration › Hosted Journals › the arrow beside the journal › "Settings wizard" › "Plugins" | AFFM-202 |

## Reference — code anchors

- Plugin (app-side copies, identical): `ojs|omp|ops/plugins/generic/webFeed/{WebFeedPlugin,WebFeedBlockPlugin,WebFeedGatewayPlugin,SettingsForm}.php` · `settings.xml` · `templates/{atom,rss2,rss,block,settingsForm}.tpl` · `locale/en/locale.po`
- Gateway: `ojs/pages/gateway/{index,GatewayHandler}.php` (with `lockss`, `clockss`) · `omp/pages/gateway/{index,GatewayHandler}.php` · `ops/pages/gateway/{index,GatewayHandler}.php` · `lib/pkp/classes/plugins/GatewayPlugin.php`
- Rendering: `lib/pkp/classes/template/PKPTemplateManager.php` (`displaySidebar()`, `addHeader()`, `getResourcesByContext()`, `smartyDateFormat()`, the `date` and `strtotime` modifiers) · `lib/pkp/classes/plugins/{BlockPlugin,PluginRegistry,PluginSettingsDAO}.php` · `lib/pkp/classes/db/DAO.php::convertToDB()`
- Access: `lib/pkp/classes/handler/PKPHandler.php::authorize()` · `lib/pkp/classes/security/authorization/RestrictedSiteAccessPolicy.php` · `lib/pkp/classes/core/PKPPageRouter.php::route()`
- Data: `lib/pkp/classes/submission/Collector.php` (`filterByStatus`, `ORDERBY_LAST_MODIFIED`, `ORDERBY_SEQUENCE`) · `lib/pkp/classes/publication/PKPPublication.php::getAuthorString()`
- Locale: `lib/pkp/locale/en/{common,manager,submission}.po` · `ojs|omp|ops/locale/en/locale.po` (`section.section`)
