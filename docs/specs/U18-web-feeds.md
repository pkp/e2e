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
defines them, and the Site Administrator who also holds a manager-level
role in the journal. The other roles have no "Settings" in the side menu
and get the access-denied page at a Settings address. Readers need no
account, and a feed reader signs in as nobody. <sup>b</sup>

A Site Administrator with no manager-level role in the journal is a case
of its own. On a journal the Settings pages open {OJS}, with less to do
there (the rows below). On a press and a preprint server each of them
shows the access-denied page
⚠ [→ Journal identity & about pages A1](U07-journal-identity-and-about-pages.md#a1).
<sup>td18</sup>

| Action | Who may, and when |
|--------|--------------------|
| **Read the feeds** (Rules 2–10) | • any visitor, signed in or not, and any feed reader, while "Web Feed Plugin" is enabled in the journal (Rule 1); signed in or not, the feed is the same<br>• on a journal that requires sign-in to view the site, or that is not enabled publicly, a signed-out visitor is sent to Login instead (Rule 13) <sup>b</sup> <sup>td1</sup> <sup>td12</sup> |
| **See the "Latest publications" box and follow its links** (Rule 11) | • any visitor, on every public page of the journal that has a sidebar, while the box is placed and the plugin enabled <sup>e</sup> <sup>td10</sup> |
| **Place the box in the sidebar** | • whoever opens the Settings pages, on Settings › Website › "Appearance" › "Setup", "Sidebar", where the box is listed as "Web Feed Plugin"; [Appearance & theming](U10-appearance-and-theming.md) (Rules 23–25) owns the list<br>• {OJS} a Site Administrator with no manager-level role in the journal, in the same place <sup>e</sup> <sup>td18</sup> |
| **Enable or disable "Web Feed Plugin"** (Rules 1, 14) | • whoever opens the Settings pages, with the plugin's box on Settings › Website › "Plugins" › "Installed Plugins", under "Generic Plugins"; [Plugins management](U62-plugins-management.md) owns the list, its confirmations and its messages<br>• the Site Administrator who holds a manager-level role in the journal, also from Administration › Hosted Journals, the arrow beside the journal › "Settings wizard" › "Plugins", which shows the same list<br>• a Site Administrator with no such role is offered the box in the wizard, and {OJS} on Settings › Website, and is refused: unticking it and pressing "OK" brings an alert reading "##user.authorization.pluginLevel##" ("You do not have sufficient privileges to manage this plugin." on a press), the box stays ticked and the feeds stay on ⚠ [→ Plugins management A6](U62-plugins-management.md#a6), [A9](U62-plugins-management.md#a9) <sup>b</sup> <sup>td18</sup> |
| **Open the plugin's "Settings" window and save it** (Rule 16) | • whoever opens the Settings pages, from "Settings" among the plugin row's actions, which is offered only while the plugin is enabled (Rule 14a); the Site Administrator among them also from the wizard of the row above<br>• nobody else: for a Site Administrator with no manager-level role in the journal the row's arrow offers "Delete" and "Upgrade" alone [→ Plugins management A6](U62-plugins-management.md#a6) <sup>b</sup> <sup>td15</sup> <sup>td18</sup> |
| **Enable the plugin and place its box on the site's own pages** (Rule 18) | • the Site Administrator, on Administration › "Site Settings" › "Plugins" and the site's "Appearance" › "Setup", tabs that show while the site hosts two or more journals; the site's row offers no "Settings" window <sup>h</sup> <sup>td16</sup> |

## Fields & validation

**The three feeds.** Each feed is one address; the box of Rule 11 links to
all three. Chromium, the browser Chrome is built on, shows the Atom and
RSS 2.0 feeds as a page of marked-up text with no tab title, and downloads
the RSS 1.0 feed as a file, "rss.rdf". Firefox does the opposite: it
downloads the Atom and RSS 2.0 feeds and shows the RSS 1.0 feed. A feed
reader shows each feed's items as a list. <sup>td19</sup>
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
| Date (Atom and RSS 2.0) | the last change (Rule 4) of the first item listed; with "Display items in current published issue." {OJS}, the current issue's publication date; with nothing to list, as Rule 6 says <sup>td7</sup> |
| Contact (Atom and RSS 2.0) | the "Principal Contact" name and email address; RSS 2.0 adds the "Technical Support Contact" email and name when one is set <sup>td7</sup> |
| Language (RSS 2.0 and RSS 1.0) | the code of the interface language the feed was read in, such as "en" (Rule 10) <sup>td7</sup> |
| Copyright (RSS 2.0 and RSS 1.0) | the journal's "License Terms" (Settings › Distribution › "License"), when set, with its paragraph tags written out ⚠ [A6](#a6) <sup>td7</sup> |
| Publisher and ISSN (RSS 1.0) | the journal's "Publisher" {OJS} or the press's "Press Publisher Name", each from its "Masthead" tab, and on a preprint server the word "Array" where the server's name belongs ⚠ [OPS1](#ops1); then the journal's name again, and {OJS} the print ISSN or, without one, the online ISSN <sup>td7</sup> |

**What each item carries** (Rule 7), one item per published article:
<sup>c</sup> <sup>td6</sup>

| Part | Atom | RSS 2.0 | RSS 1.0 |
|------|------|---------|---------|
| Title | the current version's title, without its formatting: a word in italics on the article's page is plain text here | the same | the same <sup>td6</sup> <sup>td20</sup> |
| Link | the article's page (*Article landing page & reading*; a book's page on a press) | the same | the same <sup>td6</sup> |
| Authors | one name per contributor, always the given and family name | one line naming the contributors with "Include this contributor when identifying authors in lists of publications." ticked, each by the "Preferred Public Name" where one is set ⚠ [A10](#a10) and followed by their role in brackets, separated by ";" | one name per contributor, as in Atom <sup>td6</sup> <sup>td20</sup> |
| Summary | the abstract as saved, after Rule 9's identifier lines when "Include identifiers…" is ticked; no summary when the abstract is empty and "Include identifiers…" is unticked | the same | the same <sup>td6</sup> <sup>td20</sup> |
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

Every way out of the window but "OK" saves nothing: <sup>td15</sup>
<sup>td22</sup>

- "Cancel" closes it at once, without a question.
- The back arrow at its top left ("Close"), Escape and a press on the page
  beside the window close it at once when nothing is changed. After a
  change they first ask "The data on this form has changed. Do you wish to
  continue without saving?".
- Leaving the page after a change raises the browser's own leave question.
- While the caret is still in the number box, only the arrow asks about a
  number just typed. Escape, a press beside the window and a reload of the
  page ask nothing, and the number is lost
  ⚠ [→ Custom pages & blocks A21](U09-custom-pages-and-blocks.md#a21).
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
   has "Web Feed Plugin" enabled, with "Settings" in its row, so its three
   feeds answer at once; while the journal is not enabled publicly, they
   open to signed-in users only (Rule 13). The plugin's box is placed
   nowhere until a manager places it (Rule 11). <sup>a</sup>
   <sup>td1</sup> <sup>td24</sup>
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
   as its place falls within the number of Rule 4 (on a press and a
   preprint server it can fall outside, Rule 4a [A8](#a8)); an
   unpublished one is gone from them. <sup>f</sup> <sup>td2</sup>
4. **The most recently changed first, up to the number.** With "Display a
   fixed number of the most recent publications." chosen (always, on a
   press and a preprint server), a feed lists at most "Number of
   publications to display" articles, 30 on a new journal. It orders them
   by the submission's own last change, the most recent first, not by
   publication date, and cuts the list after the number. Whether
   publishing counts as such a change depends on the app (Rule 4a);
   saving an edit does not (Rule 4b); a few other acts do (Rule 4c).
   <sup>f</sup> <sup>td3</sup>
   - 4a. On a journal, publishing counts as a change: an article just
     published, or published again, comes first. On a press and a
     preprint server it does not ⚠ [A8](#a8): a submission's last change
     is the moment it was submitted, unless an act of Rule 4c came later.
     An item published now (for the first time, in a new version, or again
     after "Unpublish") keeps its place by submission: a preprint
     submitted before all the others and posted after them stands last in
     the feeds. With more items than the number, such an item stays below
     the cut and out of all three feeds. <sup>td2</sup> <sup>f-a8</sup>
   - 4b. Editing a published article and saving does not move it: the
     three feeds show the new text in the old place. The last change the
     Atom feed gives for the item does take the time of the edit, so
     those dates can read out of order down the list. A new order of the
     contributors, saved on a published article, shows in the three feeds
     and moves neither the article nor that date. <sup>td3</sup>
     <sup>td20</sup>
   - 4c. Three kinds of act also count as a change, though none has to do
     with publishing. A published item then comes first in the feeds at
     their next load: <sup>td21</sup>
     - {OJS OMP} "Unassign Reviewer", "Cancel Reviewer" and "Reinstate
       Reviewer" on the submission;
     - {OMP} choosing a work type, "Monograph" or "Edited Volume", in the
       header of a book's workflow ([Chapters & work
       type](U72-chapters-work-type.md), its Rule 13), even the one the
       book already has;
     - changing the submission's language, with "Change" beside "Current
       Submission Language:" ([Publication
       metadata](U40-publication-metadata.md), its Rule 13). "Change" is
       not offered on a published item, so this act comes before the
       first publication or after "Unpublish", and counts from the
       publication on.
5. **The current issue** {OJS}. With "Display items in current published
   issue." chosen, a feed lists the published articles of the journal's
   current issue, however many there are; "Number of publications to
   display" is not used. With no current issue it lists nothing (Rule
   6a). <sup>f</sup> <sup>td4</sup>
   - 5a. The issue's page groups the articles by section; the feed does
     not. Once an editor has used "Order" and "Done" on the issue's "Table
     of Contents" ([→ the table of contents](U50-issues.md#issue-toc)), the
     feed lists the first article of every section, then the second of
     every section, and so on ⚠ [A11](#a11). Within a section the editor's
     order stands. Articles with the same place in different sections, and
     articles nobody has ordered, come in no fixed order against each
     other, which need not match the issue's page and can change between
     loads. <sup>f</sup> <sup>td4</sup> <sup>td23</sup>
   - 5b. An article of the current issue whose newer version was
     published with "Don't Assign To An Issue" ([Publish schedule &
     versions](U49-publish-schedule-and-versions.md), its Rule 5), or
     into another issue, stays in the three feeds, under the newer
     version's title, as it stays on the issue's page
     ⚠ [→ Issues A17](U50-issues.md#a17). An article published with no
     issue at all never appears. <sup>f</sup> <sup>td4</sup>
     <sup>td23</sup>
   - 5c. An article published in another issue joins the three feeds, and
     the current issue's page, as soon as a new version of it is given the
     current issue on its "Publication Settings" page, before that version
     is published. It stands there under its published title
     ⚠ [→ Issues A17](U50-issues.md#a17). <sup>td23</sup>
6. **Nothing to list.** A journal with nothing published has an Atom, an
   RSS 2.0 and an RSS 1.0 feed with the journal's parts and no item; the
   RSS 2.0 feed carries no date, and the Atom feed's date is the moment
   it was read. <sup>f</sup> <sup>td5</sup> <sup>td17</sup>
   - 6a. {OJS} The same holds, on a journal whose feeds list the current
     issue, while it has no current issue: until its first issue is
     published, or after "Unpublish Issue" on the current one, even with
     another issue published. <sup>td4</sup> <sup>td23</sup>
7. **What an item shows.** Each item carries the parts of the Fields
   table "What each item carries", taken from the article's current
   version. Its link opens the article's page on a journal and a preprint
   server, and the book's page on a press. <sup>c</sup> <sup>td6</sup>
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
     line is the whole summary. <sup>td8</sup> <sup>td20</sup>
   - 9b. An ISBN never appears, although the label names it ⚠ [A3](#a3).
   - 9c. The keywords come in no fixed order, not always the order they
     were typed in ⚠
     [→ Article landing page & reading A11](U13-article-landing-page-and-reading.md#a11).
     <sup>td8</sup>
   - 9d. {OMP} The name of a series saved without a "Prefix" has an extra
     space before it, in the "Series:" line and in the item's subject
     term ⚠ [→ OAI-PMH OMP6](U19-oai-pmh.md#omp6). <sup>td8</sup>
10. **The interface language.** A feed speaks the interface language it
    is read in. Read after switching the journal's pages to French, or
    through a French address, its language code reads "fr-CA", and these
    parts are the French ones, where the journal or the article has them:
    <sup>c</sup> <sup>td9</sup> <sup>td20</sup>
    - the feed's title, its description and the "License Terms";
    - each item's title and abstract, and the section and term labels;
    - the role names in the RSS 2.0 authors line, such as "Auteur-e". A
      new journal's roles have no French name, so the line reads
      "(Author)" until one is saved
      ([Contributors & affiliations](U41-contributors-and-affiliations.md),
      its Rule 15a);
    - each item's rights line, "© {copyright holder} {copyright year}".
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
    | "…on homepage and issue pages only." {OJS} (the choice of a new journal) | the home page, "Archives", each issue's page and the page an issue's own PDF opens on <sup>td11</sup> <sup>td23</sup> |
    | "…on homepage only." (a press, a preprint server; the choice of a new one) | the home page <sup>td11</sup> |
    | "…on issue pages only." {OJS} | "Archives", each issue's page and the page an issue's own PDF opens on <sup>td11</sup> <sup>td23</sup> |

13. **A journal closed to visitors.** On a journal whose "Site Access
    Options" require visitors to register and log in (Settings bullet 7),
    or that is not enabled publicly (Settings bullet 8), a signed-out
    visitor or feed reader asking for a feed is sent to Login. Signing in
    there opens the feed asked for on the first kind of journal, and the
    journal's home page on the second. Signed in, the feeds show as Rule 3
    says. <sup>b</sup> <sup>td12</sup> <sup>td24</sup>
14. **The plugin disabled.** With "Web Feed Plugin" disabled in the
    journal, every feed address answers "404 Not Found", the box leaves
    the sidebar and the "Sidebar" list ([Appearance &
    theming](U10-appearance-and-theming.md), Rule 25, owns how it comes
    back), and no page carries discovery links. Enabled again, all of it
    returns, and the window keeps its earlier settings. <sup>a</sup>
    <sup>td13</sup>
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
    <sup>td14</sup> <sup>td19</sup>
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
      <sup>td15</sup> <sup>td22</sup>
    - 16c. **Kept numbers.** A value that starts with a whole number above
      zero keeps that number: "3abc" reopens as "3", and "2.5" as "2". So
      "1,000" and "1 000" are saved as 1, with "Your changes have been
      saved.", and the feeds then list one item. A plus sign, zeros in
      front and an exponent are read as part of the number: "+5" reopens as
      "5", "007" as "7" and "1e3" as "1000". No number a manager would type
      is too large ("1000000" is kept). <sup>td15</sup> <sup>td22</sup>
    - 16d. {OJS} With "Display items in current published issue." chosen,
      the box is not checked: any value is saved, and an empty or
      non-numeric box reopens as "0". In a window that has just refused a
      number, "OK" on the emptied box is stopped even with that choice,
      with "This field is required." under the box ⚠ [A12](#a12).
      <sup>td15</sup> <sup>td22</sup>
17. **A new journal's list choice** {OJS}. A new journal's window arrives
    with "Display a fixed number of the most recent publications." chosen
    and the feeds list the 30 most recently changed articles (Rule 4),
    although the plugin's own default is the current issue ⚠ [A5](#a5).
    <sup>d</sup> <sup>td15</sup>
18. **The site's own pages.** On a site hosting two or more journals the
    Site Administrator can enable "Web Feed Plugin" for the site itself
    and place its box in the site's "Sidebar". The site has no feed of its
    own: each of the box's links on the site's home page leads back to the
    site's home page. The site's row offers no "Settings" window, whether
    the plugin is enabled there or not: its arrow opens only "Delete" and
    "Upgrade". <sup>h</sup> <sup>td16</sup>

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
   and the "Settings" action are gone (Rules 14, 14a). [Plugins
   management](U62-plugins-management.md) owns enabling and disabling.
   <sup>a</sup>
2. **"Display web feed links on…"** (the plugin's "Settings" window;
   default "…on homepage and issue pages only." {OJS}, "…on homepage
   only." on a press and a preprint server). Each choice sets the pages
   whose header carries the discovery links (Rule 12); the box is not
   affected (Rule 11). <sup>e</sup>
3. **"Display items in current published issue." / "Display a fixed
   number of the most recent publications."** {OJS} (the same window;
   a new journal arrives with the second, [A5](#a5)). The first lists the
   current issue's articles and ignores the number (Rule 5); the second
   lists articles by their submission's last change, the most recent
   first, up to the number (Rule 4).
   <sup>f</sup>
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
   (Rule 13). *Hosted journals* owns it. <sup>b</sup> <sup>td24</sup>
9. **The journal's own texts**: "Journal Summary", the search indexing
   "Description", the principal and technical support contacts, "License
   Terms", "Publisher" {OJS} ("Press Publisher Name" on a press) and the
   ISSNs {OJS} (Settings › Journal and Settings › Distribution; empty on
   a new journal but for the principal contact).
   Each fills its part of the feed's channel when set (Rule 8).
   [Journal identity & about pages](U07-journal-identity-and-about-pages.md)
   owns the Masthead and Contact tabs. <sup>c</sup>

## Cross-feature interactions

- [Announcements](U12-announcements.md) owns the announcement feed {OJS}:
  its own plugin, "Announcement Feed Plugin", its own box and its own
  addresses under the same gateway address. Nothing is shared with the
  article feeds but the gateway address.
- [Appearance & theming](U10-appearance-and-theming.md) owns the
  "Sidebar" list and what happens to a placed box whose plugin is
  disabled (Rules 23–25); this spec owns what the box shows (Rule 11).
- [Plugins management](U62-plugins-management.md) owns the "Installed
  Plugins" list, enabling and disabling a plugin and the messages of both
  (Rule 14).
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
  9); [Contributors & affiliations](U41-contributors-and-affiliations.md)
  owns the contributors, their roles and their order (Rules 4b, 10).
- *Roles configuration* and *Hosted journals* own the two access settings
  of Rule 13.
- [Archiving & preservation](U67-archiving-preservation.md) {OJS} owns the LOCKSS and CLOCKSS pages
  under the same gateway address (Rule 15).
- *Languages & locales* owns the interface languages a feed can be read
  in (Rule 10).

## Canonical scenarios

Every scenario runs on a scratch journal, press or preprint server with
throwaway accounts, its feeds read by a visitor, signed out, in a second
browser, Chromium or Chrome; the accounts, their passwords and the tooling
recipe are in the footnote. <sup>s</sup>

1. **The three feeds of a journal with a published article** {OJS OMP OPS}

   Given: a visitor, signed out, on a scratch journal "Sea Letters" whose
   "Web Feed Plugin" nobody has touched, where the Author Ada Author's
   article "Tidal Patterns", with the word "Patterns" in italics in its
   title and the abstract "Tides follow the moon.", is published with the
   date 2024-03-05, their "Draft Study" is submitted and still in the
   workflow and, on a journal, their "Future Tides" is scheduled in the
   unpublished issue Vol. 1 No. 2 (2026); and a second scratch journal
   where the article "Elsewhere" is published.

   - **The Atom feed**: open {journal address}/gateway/plugin/WebFeedGatewayPlugin/atom,
     {journal address} being the address of the journal's home page: the
     browser shows a page of marked-up text with no tab title. The feed's
     title is "Sea Letters" and its link the journal's home page; it holds
     one item, "Tidal Patterns", whose link is the article's page, whose
     author is "Ada Author", whose summary is "Tides follow the moon."
     and whose publication date reads "2024-03-05T00:00:00+00:00" (Rules
     1, 7, 8; Fields, the three tables).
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
     book's page) (Rule 7).
   - **The title's italics**: on that page the word "Patterns" in the
     title is in italics. In each of the three feeds the title is plain
     text, "Tidal Patterns", with no formatting tag in it (Fields, "What
     each item carries").
   - **Other gateway addresses**: open {journal address}/gateway: the
     journal's home page opens. Open
     {journal address}/gateway/plugin/NoSuchPlugin/atom: the page answers
     "404 Not Found" (Rule 15).
   - **Control**: the second journal's Atom feed, at its own address,
     holds "Elsewhere" (Rule 3). <sup>s</sup>

2. **The feeds follow publishing** {OJS OMP OPS}

   Given: Journal Manager, and a visitor, signed out, in a second browser,
   on a scratch journal where the article "Tidal Patterns", dated
   2024-03-05, and then the article "Coral Reefs" were published.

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
     "Tidal Patterns" again; on a journal it now stands first, above
     "Coral Reefs" (Rules 3, 4a; on a press and a preprint server
     [A8](#a8)).
   - **A second version**: create a new version of "Tidal Patterns", as
     that spec's scenario 4 does; on the new version's "Title & Abstract"
     page change "Title" to "Tidal Patterns Revisited" and press "Save";
     then publish the new version, as that spec's scenario 5 does. The
     visitor reloads the three feeds: the item reads "Tidal Patterns
     Revisited" in place of "Tidal Patterns", and its date is the new
     version's publication date, no longer 2024-03-05 (Rule 7; Fields,
     "What each item carries").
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
     Not Found". Open "Appearance" › "Setup": "Sidebar" no longer lists
     "Web Feed Plugin"; leave the tab unsaved (Rule 14; Settings bullet
     1).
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
   on a journal in the published issue Vol. 1 No. 1 (2024), whose page
   offers the whole issue as a PDF, the link "PDF" under "Full Issue".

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
     feed; on a journal the "Archives" page and the page of Vol. 1 No. 1
     carry them too (Rule 12).
   - **The issue's own PDF** {OJS}: on the page of Vol. 1 No. 1 press
     "PDF" under "Full Issue" and view the source of the page that opens:
     it carries the three feed links (Rule 12).
   - **"…on all application pages."**: Journal Manager: choose "Display
     web feed links on all application pages." and press "OK": the window
     closes and "Your changes have been saved." shows (Rule 16; Side
     effects). The visitor opens "About the Journal" and the article's
     page of "Tidal Patterns": each page's source now carries the three
     feed links (Rule 12; Settings bullet 2).
   - **"…on issue pages only."** {OJS}: reopen the window, choose
     "Display web feed links on issue pages only." and press "OK". The
     visitor reloads the home page: its source carries no feed link; the
     "Archives" page, the page of Vol. 1 No. 1 and the page its "PDF"
     opens still carry the three (Rule 12; Settings bullet 2).
   - **Control**: before the first "OK", the source of "About the
     Journal" and of the article's page carried no feed link (Rule 12).
     <sup>s</sup>

5. **Which articles, and how many** {OJS OMP OPS}

   Given: Journal Manager, and a visitor, signed out, in a second browser,
   on a scratch journal where the articles "Alpha", "Beta" and "Gamma"
   were published in that order, dated 2024-03-03, 2024-03-02 and
   2024-03-01, "Gamma" in the categories "Cat One" and "Cat Two", with
   the abstract "Currents turn at dusk.", the keywords "tides" and "moon",
   the subject "Oceanography" and the discipline "Marine science", and, on
   a journal, "Alpha" and "Beta" in the published issue Vol. 1 No. 1
   (2024) and "Gamma" in no issue.

   - **The most recently changed first**: the visitor opens
     {journal address}/gateway/plugin/WebFeedGatewayPlugin/atom
     ({journal address} being the address of the journal's home page)
     and the same address ending in "/rss2" and in "/rss" in place of
     "/atom": each feed lists "Gamma", "Beta" and "Alpha", in that order,
     although "Alpha" carries the latest date; "Gamma" carries "Cat One",
     "Cat Two", "tides", "moon", "Oceanography" and "Marine science" among
     its subject terms, one term each, worded as entered, and its summary
     is "Currents turn at dusk." (Rules 2, 4; Fields, "What each item
     carries").
   - **"Include identifiers…" ticked**: Journal Manager: open Settings ›
     Website › "Plugins" › "Installed Plugins", press the arrow beside
     "Web Feed Plugin", then "Settings"; tick "Include identifiers (ISBN,
     keywords, categories, etc.) in the feed summary?" and press "OK":
     "Your changes have been saved." shows. The visitor reloads the three
     feeds: "Gamma"'s summary opens with the line "Section: Articles"
     ("Section: Preprints" on a preprint server; on a press, whose book is
     in no series, no such line), then the lines "Categories: Cat One, Cat
     Two", "Keywords: tides, moon" or "Keywords: moon, tides" (either
     order passes,
     [→ Article landing page & reading A11](U13-article-landing-page-and-reading.md#a11)),
     "Subjects: Oceanography" and "Disciplines: Marine science", then an
     empty line and "Currents turn at dusk." (Rules 9, 9c; Settings
     bullet 5).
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
     back arrow at the window's top left ("Close"): it asks "The data on
     this form has changed. Do you wish to continue without saving?".
     Accept: the window closes; reopened, the box reads 30 (Fields, the
     ways out of the window).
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
   and a Country; and a second scratch journal where the article "Open
   Study" is published.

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
     "Quiet Waters" and holding no item (Rule 6).
   - **The RSS 2.0 feed**: open the same address ending in "/rss2": the
     feed "Quiet Waters", in "en", with no date and no item (Rule 6).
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
   and the article "Tidal Patterns" is published; a second scratch
   journal without that option, where the article "Open Study" is
   published; and a third, with a Reader of its own, where the article
   "Hidden Study" is published and "Enable this journal to appear publicly
   on the site" ("Enable this press…" on a press, "Enable this preprint
   server…" on a preprint server) is unticked in the journal's "Edit"
   window on Administration › Hosted Journals.

   - **Signed out**: open
     {journal address}/gateway/plugin/WebFeedGatewayPlugin/atom
     ({journal address} being the address of the journal's home page):
     the Login page opens in place of the feed; the same with the address
     ending in "/rss2" and in "/rss" (Rule 13; Settings bullet 7).
   - **Signed in**: open the address ending in "/atom" again and sign in
     as the Reader on the Login page it leads to: the Atom feed opens,
     listing "Tidal Patterns". Open the addresses ending in "/rss2" and in
     "/rss": each gives its feed, listing "Tidal Patterns" (Rules 3, 13).
   - **A journal not enabled publicly**: in another browser, signed out,
     open the third journal's Atom feed, at its own address: the Login
     page opens in place of the feed. Sign in there as that journal's
     Reader: the journal's home page opens, not the feed. Open the feed's
     address again: the Atom feed shows, listing "Hidden Study" (Rules 3,
     13; Settings bullet 8).
   - **Control**: before the sign-in, the second journal's Atom feed, at
     its own address, showed and listed "Open Study" (Rule 13).
     <sup>s</sup>

9. **The feeds of a journal in English and French** {OJS OMP OPS}

   Given: a visitor, signed out, on a scratch journal in English and
   French, its primary language English, named "Sea Letters" in English
   and "Lettres de mer" in French, with the "Journal Summary" "Letters
   from the shore." in English and "Lettres du rivage." in French, where
   the article "Tidal Patterns", titled "Marées" in French, is published
   with the abstract "Tides follow the moon." in English and "Les marées
   suivent la lune." in French, the "Copyright Holder" "Tide Society" and
   the "Copyright Year" 2024.

   - **The Atom feed in English**: open
     {journal address}/en/gateway/plugin/WebFeedGatewayPlugin/atom,
     {journal address} being the address of the journal's home page with
     no language in it: the feed's title is "Sea Letters" and its
     description holds "Letters from the shore."; its one item is titled
     "Tidal Patterns", its summary is "Tides follow the moon." and its
     rights line reads "Copyright (c) 2024 Tide Society" (Rule 8; Fields,
     "What the feed says about the journal" and "What each item carries").
   - **The RSS feeds in English**: open the same address ending in "/rss2"
     in place of "/atom", then in "/rss", which the browser downloads as
     the file "rss.rdf": each holds the same title, description, item,
     summary and rights line, and the language "en" (Rule 2; Fields, the
     same two tables).
   - **The Atom feed in French**: open the Atom address with "/fr_CA/" in
     place of "/en/": the feed's title is "Lettres de mer" and its
     description holds "Lettres du rivage."; its one item is titled
     "Marées", its summary is "Les marées suivent la lune." and its rights
     line reads "© Tide Society 2024" (Rule 10).
   - **The RSS feeds in French**: open the same address ending in "/rss2",
     then in "/rss": each holds the same French title, description, item,
     summary and rights line, and the language "fr-CA" (Rules 2, 10).
   - **Control**: none of the three English feeds holds "Lettres de mer"
     or "Marées", and none of the three French ones holds "Tidal Patterns"
     (Rule 10). <sup>s</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Planned**:
  - {OMP OPS} an item published, for the first time or again, after later-submitted items were published: first in the three feeds, and alone in them with "Number of publications to display" at 1 ([A8](#a8); Rule 4a): the guard the issue report proposes, once fixed [report 2026-10-02]
  - a feed address with a feed name that does not exist ("ATOM", "atom.xml", "json") or with none answering "404 Not Found" ([A2](#a2); Rule 15): the guard the issue report proposes, once fixed [report 2026-10-02]
  - "Include identifiers…" ticked: the label names what the summary then carries (the section or series, categories, keywords, subjects, disciplines) and no ISBN ([A3](#a3); Rule 9b): the guard the issue report proposes, once fixed [report 2026-10-02]
- **Rarely met**:
  - {OJS} "Display items in current published issue." on a journal with
    no published issue, its three feeds holding no item (Rules 5, 6a): a
    journal lists its current issue before any issue is out only
    while it is being set up, not in an ordinary week
  - {OJS} the same choice after "Unpublish Issue" on the current issue
    with another issue published, the three feeds then holding no item
    (Rules 5, 6a): a current issue is seldom taken back
  - a new order of a published item's contributors, which changes the
    names in the feeds and not the item's last change in the Atom feed
    (Rule 4b): the order is settled before the item is published
- **Nothing new to test**:
  - "0.5" refused, and "+5", "007" and "1e3" kept, in "Number of
    publications to display" (Rules 16a, 16c): the same refusal as
    scenario 6's "abc" and the same saving as its "3abc" and "2.5"
  - "1,000" and "1 000" saved as 1 (Rule 16c): the same saving as
    scenario 6's "3abc"
  - Escape and a press beside the window, after a change and with nothing
    changed (Fields, the ways out of the window): the same question as
    scenario 6's back arrow and the same closing as its "Cancel"
  - a feed read in French, its "License Terms", its section and term
    labels and its roles (Rule 10): the same choice of language as
    scenario 9's titles and summaries
  - a feed read in French after switching the journal's pages to French
    (Rule 10): the same French parts as at scenario 9's French addresses
  - the Site Administrator's "Web Feed Plugin" on the site's own pages:
    its box, whose links lead back to the site's home page, and the
    site's row without "Settings" (Actors row 6; Rule 18)
  - {OMP} "Include identifiers…" ticked on a book outside a series with
    no terms, its summary opening with the empty line, or, without an
    abstract, holding nothing else (Rule 9a)
  - {OJS} the current-issue feed after the issue's articles were ordered
    with "Order" on its "Table of Contents", listing each section's
    articles in that order (Rule 5a)
  - the Editor, the Production Editor and the Site Administrator who
    holds a manager-level role in the journal, in its "Settings wizard"
    too (Actors rows 3–5): the same "Sidebar", "Installed Plugins" row and
    settings window as scenarios 3 to 6's Journal Manager
  - the Site Administrator's row of the disabled plugin, whose arrow
    opens only "Delete" and "Upgrade" (Rule 14a): no "Settings", as
    scenario 3's row without an arrow
  - a signed-in reader on an open journal (Actors row 1): the same feed
    as scenario 1's signed-out visitor, as scenario 8's Reader reads it
- **Register carries it**:
  - A2 (a feed name other than "atom", "rss2" or "rss", or none; Rule 15)
  - A3 (the ISBN the "Include identifiers…" label names; Rule 9b)
  - A8 {OMP OPS} (an item published for the first time, again or in a
    new version, placed by when it was submitted and, with more items
    than the number, left out, and the acts that do move an item; Rules
    4a, 4c; scenario 2 passes it)
  - A9 {OJS OPS} (the license link of an item under a Creative Commons
    license, empty in the RSS 2.0 and RSS 1.0 feeds; the item table)
  - A12 {OJS} (the choice that needs no number, stopped right after a
    refused number; Rule 16d)
  - OPS1 (the RSS 1.0 feed's publisher on a preprint server; the channel
    table)
  - A4 (the box on every page whatever the "Display web feed links…"
    choice; Rules 11, 12)
  - A5 {OJS} (a new journal's list choice; Rule 17; scenario 4 reads it)
  - A6 (the "License Terms" in the copyright line, with their paragraph
    tags; the channel table)
  - A10 (a contributor's "Preferred Public Name" in the RSS 2.0 feed
    alone; the item table)
  - A11 {OJS} (the current-issue feeds mixing the sections once an editor
    has used "Order"; Rule 5a)
  - a number just typed, lost without a question on Escape, a press
    beside the window or a reload
    ([→ Custom pages & blocks A21](U09-custom-pages-and-blocks.md#a21);
    Fields, the ways out of the window)
  - no question on closing right after a refused "OK"
    ([→ Navigation menus & site chrome A18](U08-navigation-menus-and-site-chrome.md#a18);
    Rule 16b)
  - the keywords in another order than typed
    ([→ Article landing page & reading A11](U13-article-landing-page-and-reading.md#a11);
    Rule 9c; scenario 5 accepts either order)
  - {OMP} the extra space before the name of a series without a "Prefix"
    ([→ OAI-PMH OMP6](U19-oai-pmh.md#omp6); Rule 9d)
- **Owned by another feature**:
  - enabling and disabling "Web Feed Plugin" on "Installed Plugins", its
    confirmation and its messages (Actors row 4; [Plugins
    management](U62-plugins-management.md))
  - a Site Administrator with no manager-level role in the journal,
    refused the plugin's box and offered no "Settings" (Actors rows 4, 5;
    [Plugins management](U62-plugins-management.md), its register's A6
    and A9), and on a press and a preprint server refused the Settings
    pages ([Journal identity & about
    pages](U07-journal-identity-and-about-pages.md), its register's A1)
  - the Section Editor, the Assistant, the Author, the Reviewer and the
    Reader kept out of the Settings pages, so out of the window and
    "Sidebar" (Actors preamble; *[Journal identity & about
    pages](U07-journal-identity-and-about-pages.md)*, scenario 2)
  - {OJS} the LOCKSS and CLOCKSS pages under the gateway address (Rule
    15a; [Archiving & preservation](U67-archiving-preservation.md))
  - {OJS} an article of the current issue whose newer version was
    published with "Don't Assign To An Issue" or into another issue,
    still in the three feeds under its newer title, and an article of
    another issue whose unpublished new version is given the current one
    (Rules 5b, 5c; *[Issues](U50-issues.md)*, its register's A17)

## Findings register

Verdicts are the author's judgment (claude, 2026-09-25; A9 2026-12-23;
A10, A11, A12 2027-01-01), unreviewed unless an entry notes otherwise; the
team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|-----------------------------|------|--------|--------|
| [A2](#a2) | A web feed address with a mistyped or missing feed name shows the browser's error page instead of "404 Not Found" | 🐞 | low · crash: server | issues (claude), 2026-10-02 — re-verified |
| [A3](#a3) | The web feed setting "Include identifiers (ISBN, …)" names an ISBN, and no feed ever carries one | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A8](#a8) | A press's or preprint server's web feeds list items by when they were submitted, and leave out one published late {OMP OPS} | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A9](#a9) | A journal's and a preprint server's RSS feeds leave the link to an item's Creative Commons license empty {OJS OPS} | 🐞 | user-visible | — |
| [A12](#a12) | After a refused number, the "Web Feed Plugin" window also stops the choice that needs no number {OJS} | 🐞 | minor | — |
| [OPS1](#ops1) | A preprint server's RSS 1.0 feed names its publisher "Array" | 🐞 | low | issues (claude), 2026-12-07 — re-verified |
| [A4](#a4) | "Display web feed links on…" moves only the hidden discovery links; the visible box shows on every page | ❓ | minor | — |
| [A5](#a5) | A new journal's feeds list the most recent articles, while the plugin's own default is the current issue {OJS} | ❓ | latent | — |
| [A6](#a6) | The feeds' copyright line shows the "License Terms" with their paragraph tags written out | ❓ | minor | — |
| [A10](#a10) | A contributor's "Preferred Public Name" is used in the RSS 2.0 feed only | ❓ | minor | — |
| [A11](#a11) | The current-issue feeds mix the sections of an issue whose articles an editor has ordered {OJS} | ❓ | minor | — |

### All apps

<a id="a2"></a>
**A2 — A web feed address with a mistyped or missing feed name shows the browser's error page instead of "404 Not Found"** · 🐞 · low · crash: server.
The application fails on the server when a visitor or a feed reader
opens a web feed address of a journal, press or preprint server with a
feed name that does not exist, or with none: the browser shows its own
error page, such as Chromium's "This page isn't working". The feed names
are "atom", "rss2" and "rss" in lower case, so a mistyped subscription
such as "ATOM" or "atom.xml" fails this way.

They expect "404 Not Found": the same kind of address with a plugin name
that does not exist answers that. On 3.3 the address led to the home
page; since 3.4 the application fails.

Nothing is lost: the three feeds work at their own addresses, and the
feed links the pages offer lead to those. Each such visit adds a server
error to the log. "Web Feed Plugin" is on by default.
Basis: probe, 2026-10-02; probe, 2027-01-01 (what the browsers show). <sup>f-a2</sup>
Report: refresh owed — the drive of 2027-01-01 (OJS, OMP, OPS `main`, two runs) corrects the symptom in the report's title, its Summary ("the browser shows a blank page with no tab title") and its Observed (steps 2 to 5 "each show a blank page with no tab title"): that is what the headless test browser draws for an answer with no content, while a full Chromium shows its own error page, "This page isn't working" with "HTTP ERROR 500" and the site's address as the tab title, and Firefox "Looks like there's a problem with this site", tab "Problem loading page"; the status 500 with an empty body, the log lines, the cause (`WebFeedGatewayPlugin::fetch()`), the expected "404 Not Found", the fix and the severity stand; no class or method the report names is changed (2027-01-01)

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
Basis: probe, 2026-10-02. <sup>f-a3</sup>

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
Basis: probe, 2026-09-25. <sup>f-a4</sup>

<a id="a5"></a>
**A5 — A new journal lists recent articles, not the current issue** {OJS} · ❓ · latent.
The plugin ships "Display items in current published issue." as its
default, yet a new journal's feeds list the 30 most recently changed
articles and its window shows "Display a fixed number of the most recent
publications." chosen, because the default is stored in a form the
plugin cannot read back. Screen and feed agree, so no reader sees a
contradiction.
Question: which is a new journal's intended default? Lean: the recent
list, which every journal has had since the default was written in 2010,
with the shipped default corrected to match.
Basis: probe, 2026-09-25. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — The copyright line shows the "License Terms" with their tags** · ❓ · minor.
A manager saves "License Terms" on Settings › Distribution › "License"
expecting the RSS 2.0 and RSS 1.0 feeds' copyright line to read that
text. It reads the text with its paragraph tags written out,
"`<p>{license terms}</p>`", in a part a feed reader treats as plain text. The description taken from "Journal Summary" carries the same tags.
Question: should the feed drop the formatting of "License Terms" from its
copyright line? Lean: 🐞 for the copyright line, where the tags have no
use; the description is a part a feed may carry formatted.
Basis: probe, 2026-09-25. <sup>f-a6</sup>

<a id="a8"></a>
**A8 — A press's or preprint server's web feeds list items by when they were submitted, and leave out one published late** {OMP OPS} · 🐞 · medium.
A press publishes a book and expects its web feeds, "the most recent
publications", to list it first. The feeds place it by the date it was
submitted instead: publishing does not move an item, and neither does
an editorial decision, a new version, or "Unpublish" and "Publish". A
book is in the wrong place whenever a book submitted after it was
published before it. A preprint server does the same.

With more published items than "Number of publications to display" (30
unless changed), a book or preprint with that many later submissions
already published stays below the cut and out of all three feeds: a
new version of an older item, or a first publication that took long.
Subscribers never learn of it. The few acts that do move an item have
nothing to do with publishing: changing the submission's language and, on
a press, choosing the book's work type, even the one it has, and
unassigning, cancelling or reinstating a reviewer (Rule 4c).

"Web Feed Plugin" is on by default. On `main` a journal's feeds do move
a published article to the top, through a change of its own that the
fix would move into the shared code. On 3.5 and 3.4 a journal's feeds
have the same fault unless "Display items in current published issue."
was chosen.
Basis: probe, 2026-10-02; probe, 2027-01-01 (the acts that move an item). <sup>f-a8</sup>
Report: refresh owed — the drive of 2027-01-01 (OJS, OMP, OPS `main`, two runs) saw acts that do move an item, against three places of the report: the Summary's "nothing an editor can do to a published item moves it"; the Impact's "Way round: none. No action on a published item moves the date (code)", with the severity's reason "with no way round" (the ways seen, each a side effect: for a book, choosing the work type it already has; for a preprint, "Unpost", changing the submission's language, which is a real change of the record, and "Post"); and the Cause's list of what moves `submissions.last_modified`, which has the reviewer's cancel and reinstate but neither "Unassign Reviewer" (`ClearReviewForm`) nor the two that go through `Repo::submission()->edit()` from `PKPSubmissionController`, the language "Change" (`changeLocale()`) and the work type, so its "So after "Submit" the date stays" falls too; the fault, the steps, the Observed and the fix stand and were not walked again; no class or method the report names is changed (2027-01-01)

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
subscription journal offers it.
Basis: test run, 2026-12-23; probe, 2027-01-01 ("Open Access"). <sup>f-a9</sup>

<a id="a10"></a>
**A10 — A contributor's "Preferred Public Name" is used in the RSS 2.0 feed only** · ❓ · minor.
A contributor saved as Paul Plain, with "P. Public" as the "Preferred
Public Name", is "P. Public" on the article's page, in the Contributors
list and in the RSS 2.0 feed, and "Paul Plain" in the Atom and RSS 1.0
feeds. With the preferred name typed in English only, the article's page
and the RSS 2.0 feed read in French say "Paul Plain" too.
Question: should all three feeds use the preferred name? Lean: 🐞, since
the article's page and two of its feeds name the same person differently.
Basis: probe, 2027-01-01. <sup>f-a10</sup>

<a id="a11"></a>
**A11 — The current-issue feeds mix the sections of an issue whose articles an editor has ordered** {OJS} · ❓ · minor.
An editor orders an issue's articles with "Order" and "Done" on its "Table
of Contents", and the issue's page follows, section by section. With
"Display items in current published issue." chosen, the feeds do not: with
"Three", "One" and "Two" in one section and "Five", "Six" and "Four" in
the next, they list "Five", "Three", "One", "Six", "Four", "Two". "Done"
is enough to mix them, even when no article was moved.
Question: should the feeds list the articles as the issue's page does?
Lean: yes, section by section, the order the editor set and sees.
Basis: probe, 2027-01-01. <sup>f-a11</sup>

<a id="a12"></a>
**A12 — After a refused number, the "Web Feed Plugin" window also stops the choice that needs no number** {OJS} · 🐞 · minor.
A Journal Manager types "abc" in "Number of publications to display" and
presses "OK": the window refuses it and empties the box. They then choose
"Display items in current published issue.", which uses no number, and
press "OK" again, expecting it to save. It is stopped with "This field is
required." under the empty box. In a window opened afresh the same choice
saves with the box empty; here any text typed in the box, even "abc", gets
the save through.
Basis: probe, 2027-01-01. <sup>f-a12</sup>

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
Since: 2025-09-09 · Basis: probe, 2026-12-07. <sup>f-ops1</sup>

### Retired

<a id="a1"></a>
**A1 — A journal, press or preprint server with nothing published yet cannot be followed through its RSS 2.0 feed: the link shows a blank page** · ✅ · retired. Fixed upstream (pkp/webFeed#26, for pkp/pkp-lib#13689).

<a id="a7"></a>
**A7 — Every keyword, subject and discipline read "Array" in the feeds** · ✅ · retired. Fixed upstream (pkp/webFeed#21, pkp/pkp-lib#13644).

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code read 2026-09-25 at the checkouts' tips: ojs `d9b567efec`, omp
`187f0f40d`, ops `61cd158ce3`. The plugin is an app-side copy in each
app, `plugins/generic/webFeed`, a submodule of `pkp/webFeed` at the same
commit `7436935` in all three (the trees are byte-identical, `diff -r`);
its only app switch is `WebFeedPlugin::hasIssues()` (the application name
contains "ojs"). Every claim was driven on the three apps' test installs on
2026-09-25 and 2026-09-26, in Chromium, on scratch journals, presses and
preprint servers made for the check; the `td` notes record what was seen.

<a id="fn-a"></a>
**a** — `WebFeedPlugin extends GenericPlugin`; `register()` registers, only when `getEnabled($mainContextId)`, `WebFeedBlockPlugin` (category `blocks`) and `WebFeedGatewayPlugin` (category `gateways`) and calls `setupTemplateLinks()`. `getContextSpecificPluginSettingsFile()` returns `settings.xml` (`enabled` true, `displayPage` `homepage`, `displayItems` `issue` typed `bool`, `recentItems` 30, `includeIdentifiers` false), which `PluginSettingsDAO::installSettings()` writes for every new context. `getActions()` adds the `settings` `LinkAction` (`manager.plugins.settings` "Settings", an `AjaxModal` titled with `getDisplayName()`) only while enabled. Display name `plugins.generic.webfeed.displayName` "Web Feed Plugin" (the block and the gateway report the same name). Disabled, the gateway is not registered and `GatewayHandler::__construct()` throws `NotFoundHttpException` for `op == 'plugin'` with an unknown plugin name. Live-probed 2026-09-25 (Purpose; Rule 1): note td1. Live-probed 2026-09-26 (Purpose), all three apps, two runs: a new context made with no plugin setting listed "Web Feed Plugin" ticked under "Generic Plugins"; OJS listed "Announcement Feed Plugin" as a row of its own, unticked on a new journal, while a press and a preprint server with announcements on listed no such row and answered "404 Not Found" at `…/gateway/plugin/AnnouncementFeedGatewayPlugin/atom`.

<a id="fn-b"></a>
**b** — Settings access: `ManagementHandler` / `PluginGridHandler` with `CanAccessSettingsPolicy` (the Journal identity spec's note on settings access). Feeds: `APP\pages\gateway\GatewayHandler` in each app (OJS ops `index`, `lockss`, `clockss`, `plugin`; OMP and OPS `index`, `plugin`), no `authorize()` override, so `PKPHandler::authorize()` adds `RestrictedSiteAccessPolicy` (login exemptions `user`, `login`, `help`, `header`, `sidebar`, `payment`, `invitation`; `gateway` is not one), and `PKPPageRouter::route()` sends a signed-out request for a disabled context to `login` unless the page is `login` or `invitation`. The gateway plugin's `getPolicies()` is the empty default. Live-probed 2026-09-25 (Actors preamble, rows 1, 3–5), all three apps, one account per permission level on a scratch context: the Journal (Press, Preprint Server) Manager, the Editor and the Production Editor (OJS, OMP) and the Site Administrator opened Settings › Website; the Section Editor, an assistant (the Copyeditor; on OPS an Editorial Board Member), the Reviewer (OJS, OMP), the Author, the Reader and an Editor whose role had "Permit changes to Settings" unticked got "The current role does not have access to this operation."; a signed-out visitor got Login. That Site Administrator was enrolled as a manager in the context; the one who is not is note td18's. Rule 13: notes td12, td24.

<a id="fn-c"></a>
**c** — `WebFeedGatewayPlugin::fetch()`: returns false (the handler then redirects to the context's `index`) with no context or the plugin disabled; `FEED_MIME_TYPE` `atom` `application/atom+xml`, `rss` `application/rdf+xml`, `rss2` `application/rss+xml`; anything else throws `Exception('Invalid feed format')`. Templates `atom.tpl`, `rss2.tpl`, `rss.tpl`. Channel: `$context->getLocalizedName()`; link `{url context=…}`; description `getLocalizedDescription()` else `getLocalizedData('searchDescription')` (`PKPSearchIndexingForm`, `common.description` "Description"); Atom `<updated>` and RSS 2.0 `<pubDate>` from `$latestDate`; Atom `<author>` `contactName` / `contactEmail`; RSS 2.0 `<managingEditor>` `contactEmail (contactName)`, `<webMaster>` `supportEmail` with `(supportName)` printed when `contactName` is set (both contacts are required on the Contact tab, so the name always prints); `<language>` and `<dc:language>` `LocaleConversion::toBcp47(Locale::getLocale())`; `<copyright>` / `<prism:copyright>` `licenseTerms` through `escape:"html"` (A6); RSS 1.0 `<dc:publisher>` from `publisherInstitution` (OJS), `publisher` (OMP) and `getData('name')` (OPS), the per-language array of the server's name (OPS1), `<prism:issn>` `printIssn` else `onlineIssn`. Item: link `{url page=$publicationPage op=$publicationOp path=urlPath|default:submissionId}` with `article/view` (OJS), `catalog/book` (OMP), `preprint/view` (OPS); title `getLocalizedTitle()` of `getCurrentPublication()`; Atom `<author><name>` and RSS 1.0 `<dc:creator>` `getFullName(false)` per author; RSS 2.0 one `<dc:creator>` `getAuthorString($userGroups)`, whose truthy argument filters to `includeInBrowse` authors and prints "Name (Role, Role)" joined by `common.semicolonListSeparator` "; "; `<summary>` / `<description>` only when an abstract or `includeIdentifiers`; subject terms as Atom `<category>`, RSS 2.0 `<category domain>` and RSS 1.0 `<dc:subject>` for every identifier regardless of `includeIdentifiers`; dates Atom `date_format:"Y-m-d\TH:i:sP"` (`PKPTemplateManager::smartyDateFormat()`, Carbon `translatedFormat`), RSS 2.0 `DATE_RSS|date:(datePublished|strtotime)`, RSS 1.0 `date_format:"Y-m-d"`; rights `submission.copyrightStatement` "Copyright (c) {$copyrightYear} {$copyrightHolder}", RSS adds `licenseUrl` and a `<cc:license>` resource when the license is Creative Commons and (OJS, OPS) the access status is open (A9); RSS 1.0 `prism:startingPage`, `endingPage`, `doi`. Language: the feed renders in the request's locale (pkp/webFeed "Use UI Language in Web Feeds", 2024). Live-probed 2026-09-25 (the three feeds; Rules 2, 7, 8, 10): notes td1, td2, td6, td7, td9. The Atom, RSS 2.0 and RSS 1.0 addresses answer `application/atom+xml`, `application/rss+xml` and `application/rdf+xml`; Chromium shows the first two as text and saves the third as `rss.rdf`, from the address and from "RSS1 logo" alike; Firefox: note td19. On a context with more than one interface language, `{journal address}/gateway/…` answers 302 to `{journal address}/en/gateway/…`, the language of the visit; the box's links carry the language already. Live-probed 2026-09-26 (Rule 15): note td14.

<a id="fn-d"></a>
**d** — `WebFeedPlugin::manage()` with `verb=settings`: `SettingsForm` (`FormValidatorPost`, `FormValidatorCSRF`); `readInputData()` empties `recentItems` when `(int)` of it is not above zero and adds a `required` check (`plugins.generic.webfeed.settings.recentItemsRequired`) when `!hasIssues()` or `displayItems === 'recent'`; `execute()` writes `displayPage` string, `displayItems` string, `recentItems` int, `includeIdentifiers` bool; on success `createTrivialNotification()` (`common.changesSaved` "Your changes have been saved."). Template `settingsForm.tpl`: `plugins.generic.webfeed.description` (with a `<br>`), heading `plugins.generic.webfeed.settings` "Settings", radios `displayPage` `all` / `homepage` (`settings.homepageAndIssues` on OJS, `settings.homepage` otherwise) / `issue` (OJS), radios `displayItems` `issue` / `recent` (OJS), text `recentItems` (`settings.recentArticles` "Number of publications to display"), checkbox `includeIdentifiers`, `{fbvFormButtons}` (default `common.ok` "OK" and `common.cancel` "Cancel") and `common.requiredField`. The radios are checked through the `compare` modifier (`==`), so the stored `true` of a new journal's `displayItems` equals both "issue" and "recent" and both radios carry `checked`, of which a browser keeps the last. Live-probed 2026-09-25 (the window; Rules 16, 17): note td15.

<a id="fn-e"></a>
**e** — Box: `WebFeedBlockPlugin extends BlockPlugin` with no `getContents()` override, so `PKPTemplateManager::displaySidebar()` prints `templates/block.tpl` wherever the context's `sidebar` lists `WebFeedBlockPlugin`: `div.block_web_feed`, heading `plugins.generic.webfeed.blockTitle` "Latest publications", three links `gateway/plugin/WebFeedGatewayPlugin/{atom,rss2,rss}` with images `lib/pkp/templates/images/{atom,rss20_logo,rss10_logo}.svg` and alt texts `plugins.generic.webfeed.{atom,rss2,rss1}.altText`. Discovery links: `setupTemplateLinks()` hooks `TemplateManager::display` for page requests with a context and adds three `<link rel="alternate">` headers with the contexts `frontend` (`all`), `frontend-index` and `frontend-issue` (`homepage`) or `frontend-issue` (`issue`), resolved by `PKPTemplateManager::getResourcesByContext()` against the requested page (`index` for the home page, `issue` for `issue/archive` and `issue/view`). Before the plugin left the OJS tree (pkp/pkp-lib#8770, 2023-03-14), `WebFeedBlockPlugin::getContents()` checked only that a current issue existed (since 2015), never `displayPage`. Live-probed 2026-09-25 (Actors rows 2–3; Rules 11, 12): notes td10, td11.

<a id="fn-f"></a>
**f** — `fetch()`: `Repo::submission()->getCollector() ->filterByContextIds([$context])->filterByStatus([STATUS_PUBLISHED]) ->limit($recentItems)->orderBy(ORDERBY_LAST_MODIFIED, DESC)`, where `$recentItems` is `abs((int) recentItems)` or `DEFAULT_RECENT_ITEMS` 30; on OJS with `displayItems === 'issue'`, `filterByIssueIds([current published issue ?? 0])`, which keeps a submission when any of its publications carries the issue's id (`APP\submission\Collector::getQueryBuilder()`, a subquery on `publications.issue_id`; read 2026-09-29, ojs `9d9f116f38`), so an article whose current version was published with no issue stays and its item takes that version's title (Rule 5b; the Issues spec's A17, same filter), no limit, `orderBy(ORDERBY_SEQUENCE, ASC)` (`ORDER BY po.seq` alone, not by section), and `$latestDate` the issue's `datePublished`; the issue's "Table of Contents" "Order" writes each article's publication `seq` from 1 within its section (`OrderCategoryGridItemsFeature`, `TocGridHandler::setDataElementInCategorySequence()`), scheduling leaves it 0, so articles never ordered tie and PostgreSQL returns the tie in the rows' order on disk, which later writes change; the issue's page (`Repo::submission()->getInSections()`, published and scheduled, the same sort, grouped by section) is a different query and can break the tie otherwise (Rule 5a); otherwise `$latestDate` is the first submission's `lastModified`, null for an empty list. `rss2.tpl` writes the RSS 2.0 channel's `<pubDate>` (`{capture}{$latestDate|strtotime}{/capture}`, then `DATE_RSS|date:$latestDate`) only when there is a `$latestDate`, so with nothing listed the feed has none; before webFeed `b086b9a` (note td17) it wrote the date always, and PHP's `date()` threw `TypeError` on the empty string (A1, retired); Atom's `<updated>` gets the current time from Carbon for null. Scheduled OJS articles carry `STATUS_SCHEDULED` and are left out. Publishing, unpublishing and publishing again move the submission's `lastModified` on OJS and leave it where it was on OMP and OPS (A8): OJS `main` stamps it in its own `APP\publication\Repository::publish()` override (pkp/ojs `4ea46f5f35`), while the shared `PKP\publication\Repository::publish()` stamps the publication only, and after "Submit" the apps' other writers of the column are `Repo::submission()->add()` / `edit()` (the submission wizard; `PKPSubmissionController::changeLocale()`, the workflow's language "Change"; the submission's own save, which a press's work-type menu sends), the reviewer grid's `ClearReviewForm` ("Cancel Reviewer", "Unassign Reviewer") and `ReinstateReviewerForm`, and the native import, so without one of those it stays on OMP and OPS at the submission's `date_submitted` (code read 2026-10-02 at the `main` tips of the A8 issue report, and 2027-01-01; Rule 4c driven, note td21). Live-probed 2026-09-25 (Rules 3–6): notes td2–td5.

<a id="fn-g"></a>
**g** — `WebFeedGatewayPlugin::getIdentifiers()`: `section.section` ("Section" on OJS and OPS, "Series" on OMP) with the section's title, `category.category` "Categories", `common.keywords` "Keywords", `common.subjects` "Subjects", `search.discipline` "Disciplines", each with the current publication's localized values; the templates print `{label}: {values joined by ", "}<br />` per identifier and one more `<br />` before the abstract. No ISBN, publication format or DOI is read. Label `plugins.generic.webfeed.settings.includeIdentifiers`. Keywords, subjects and disciplines arrive as vocabulary entries, and `getIdentifiers()` passes on each entry's `name` (pkp/webFeed `bd2efa8`; A7, retired, note f-a7). Live-probed 2026-09-25 (Rule 9): note td8.

<a id="fn-h"></a>
**h** — Site level: the plugin's `getEnabled()` falls back to the request's context id, 0 on the site's pages, and the site's own `sidebar` is read by `displaySidebar()` when there is no context. With no context, `fetch()` returns false and `GatewayHandler::plugin()` redirects to the site's `index`. `setupTemplateLinks()` adds nothing without a context. The Site Settings tabs show on a multi-journal site (*Site settings*). Live-probed 2026-09-26 (Actors row 6; Rule 18): note td16.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-09-25 (Actors row 1; Rule 1; the address table), all three apps: on a new scratch journal, press and preprint server made with no plugin setting, "Web Feed Plugin" was ticked under "Generic Plugins", listed after "TinyMCE Plugin", with "Settings" among its row's actions, and the three addresses answered 200 at once, signed out. Signed in as the context's Reader, the Atom and RSS 2.0 documents were identical to the signed-out ones.

<a id="fn-td2"></a>
**td2** — Live-probed 2026-09-25 (Rules 2, 3, 4a), all three apps: every read gave the same titles in the same order in the three feeds. A submitted item, a scheduled one (OJS into an unpublished issue; OMP and OPS dated 2030-01-01) and another context's items were absent; "Unpublish" on the workflow screen removed an item at the next read, and the submitted one published on screen came first in the three feeds at the next read. With 31 published items and the number at 30, the item left out, unpublished and published again on screen, came first on OJS and stayed out on OMP and OPS, twice each (A8). The documents also carry parts no table lists: the generator and, in RSS 2.0, `guid`, `ttl` and `docs`.

<a id="fn-td3"></a>
**td3** — Live-probed 2026-09-25 (Rule 4), all three apps: "Older" published with 2024-06-01 and then "Newer-dated" with 2024-01-01: "Newer-dated" came first in the three feeds; "Number of publications to display" set to 1 and "OK" left "Newer-dated" alone. With 31 published items at the default, each feed listed 30, the earliest-changed one left out. Test run 2026-12-23, two runs (Rule 4b), all three apps, with the kept script `shared/playwright/checks/U18/SW/sw.js` (`PART=edit`): "First" and then "Second" were published, and the Journal Manager added a word to the title of "First" on its "Title & Abstract" page and pressed "Save"; the three feeds went on listing "Second", then "First" under its new title. In Atom the `<updated>` of "First" moved to the time of the save, later than that of "Second" above it, and the feed's own `<updated>` did not move: the item's date is the publication's `lastModified`, which the edit stamps, and the order and the feed's date follow the submission's, which it does not.

<a id="fn-td4"></a>
**td4** — Live-probed 2026-09-25, two runs (Rule 5), OJS: with "Display items in current published issue." chosen, a published issue of three articles in two sections, none ordered with "Order", gave the three in the order the issue's table of contents showed them, which Rule 5a leaves to chance; with "Number of publications to display" at 1, both articles of the issue were listed and the articles outside it were not. With no published issue, Atom and RSS 1.0 had no item and RSS 2.0 answered 500 (A1, retired); on 2026-12-23, two runs, the three feeds answered 200 with no item, RSS 2.0 with no date. The windows of a press and a preprint server offer no such choice. Test run 2026-09-26 (Rule 5a; scenario 5), OJS: once, the page of Vol. 1 No. 1 listed "Alpha", "Beta" and the three feeds "Beta", "Alpha"; with the two articles' rows swapped on disk between the page's read and the feeds' read, the feeds listed them in the other order in 4 runs of 4, and the either-order read passed 4 of 4. Live-probed 2026-09-29, two runs (Rule 5b), OJS, on a scratch journal with "Display items in current published issue." and the published, current issue Vol. 1 No. 1 (2025) holding articles A, B and C, and article D published with no issue: before any new version the Atom, RSS 2.0 and RSS 1.0 feeds listed A, B and C under their first titles and never D. As the Journal Manager, a retitled new version of A was published with "Don't Assign To An Issue" (the window read "…This will be published immediately without any issue association…") and one of B keeping "Assign To Current/Back Issue" and the issue; the three feeds then listed A and B under their new titles, linking to the same article pages, C under its first title, and still no D, as the issue's page did (after a reload too). The order of the three differed between the runs and, once, from the issue's page (Rule 5a).

<a id="fn-td5"></a>
**td5** — Live-probed 2026-09-25, two runs per app, and again 2026-09-26 (Rule 6; A1), all three apps: on a new scratch context with nothing published, Atom and RSS 1.0 carried the context's parts and no item, and RSS 2.0 answered 500 with an empty body and an empty tab title (fixed since, note td17). Test run 2026-12-23, two runs, all three apps, with `shared/playwright/checks/U18/reports/rep.js`: on a new context with nothing published, and on OJS on a journal listing its current issue with none published, Atom's `<updated>` was the time of the read and RSS 2.0 had no `<pubDate>`. `publicknowledge` is not empty on a used test install: its feeds listed 18 (OJS), 28 (OMP) and 17 (OPS) items, the suites' published items.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-09-25 (Rule 7; the item table), all three apps, on an article with two contributors added on screen, "Bela Unlisted" with "Include this contributor when identifying authors in lists of publications." unticked (the box arrives ticked) and "Cara Listed" ticked: Atom and RSS 1.0 named every contributor, RSS 2.0 read "Ada Author (Author); Cara Listed (Author)". The link opened `article/view/{id}` (OJS), `catalog/book/{id}` (OMP) and `preprint/view/{id}` (OPS), headed by the title. A second version retitled but not published left the first title in the feeds; once published, the new title showed and the item's date moved from 2024-03-05 to the second version's publication date. With no abstract and "Include identifiers…" unticked the item had no summary. The summary carried the abstract as saved: a seeded plain abstract read as it was, one saved as `<p>…</p>` kept its tags, escaped, in the three feeds. Rights read "Copyright (c) {year} {journal name}", RSS 2.0 and RSS 1.0 adding the licence address when a licence was chosen before publishing, RSS 1.0 the pages (12–34, OJS) and the DOI once DOIs were on. Every keyword, subject and discipline then read "Array" (A7, retired); since 2026-12-04 each is worded as entered (note f-a7).

<a id="fn-td7"></a>
**td7** — Live-probed 2026-09-25 (Rule 8; the channel table), all three apps, each text set on screen and the feeds read after each save: the title was the context's name, the link its home page; the description was empty on a new context, filled by the search indexing "Description" alone, and replaced by "Journal Summary" ("Press Summary", "Server Summary") once saved; Atom named the principal contact and address, RSS 2.0 added the technical support contact after the Contact tab's save; the language read "en"; the copyright parts appeared once "License Terms" was saved, with its tags (A6). RSS 1.0's publisher read OJS's "Publisher", OMP's "Press Publisher Name" and, on OPS, "Array" (OPS1); its ISSN was the online ISSN until a print ISSN was saved (OJS); the Masthead tabs of a press and a server have no ISSN field, and their feeds carry none.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-09-25 (Rule 9; A3), all three apps: ticked and "OK", each summary opened "Section: Articles" ("Series: K1 Series" on a press), "Categories: Cat One, Cat Two", "Keywords: Array, Array", "Subjects: Array" and "Disciplines: Array" (A7, retired; the terms worded as entered since 2026-12-04, note f-a7), then an empty line and the abstract; a book outside any series with no terms opened with the empty line (OMP). No ISBN line appeared with an ISBN-13 saved on the book's publication format. Unticked, the abstract alone. Test run 2026-12-23 (Rule 9c; scenario 5), all three apps: with the row of the first keyword, "tides", written again in the database, its value unchanged, just before the feed was read, the summary read "Keywords: moon, tides" on three runs of three (on a press after a first set of three that kept "tides, moon"). Test run 2026-12-23, two runs (Rule 9d), OMP, with `shared/playwright/checks/U18/K1/k1.js`: a series seeded without a prefix, "K1 Series", was the subject term " K1 Series" in Atom with "Include identifiers…" unticked and, ticked, in Atom and RSS 2.0, whose summary read "Series:  K1 Series" with two spaces; `getIdentifiers()` takes the name from `Section::getLocalizedTitle()`, which joins an empty prefix and a space to it, the cause the OAI-PMH spec's OMP6 describes.

<a id="fn-td9"></a>
**td9** — Live-probed 2026-09-25 (Rule 10), all three apps: with the public pages switched to French, the box read "Dernières publications" with "Logo Atom", "Logo RSS2" and "Logo RSS1"; its Atom link opened `…/fr_CA/gateway/plugin/WebFeedGatewayPlugin/atom` with the French title and abstract and the labels "Rubrique" (OJS), "Séries" (OMP), "Série" (OPS), "Catégories", "Mots-clés", "Sujets" and "Discipline(s)"; RSS 2.0's language read "fr-CA". The French address typed directly gave the same. Parts with no French text fell back to English.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-09-25 (Actors rows 2–3; Rule 11), all three apps: ticked in "Sidebar" and saved, the box showed, signed out, on every public page visited (OJS: home, About, Archives, an issue, the current issue, article pages, Search, Login; OMP: home, About, Catalog, a book, Search, Login; OPS: home, About, a preprint, Search, Login), on a context with nothing published as well, and at every "Display web feed links…" choice. Pressing "Atom logo" and "RSS2 logo" showed the feed as text; "RSS1 logo" downloaded `rss.rdf`.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-09-25 (Rule 12), all three apps, each choice read after "OK": three `<link rel="alternate">` feed links (Atom, RSS 1.0, RSS 2.0) exactly on the pages of the table; a new context's own choice put them on the OJS home, Archives and issue pages, and on the OMP and OPS home page only.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-09-25 (Rule 13; Settings bullets 7, 8), all three apps: signed out, a restricted journal's feed landed on `…/login?source=…/gateway/plugin/WebFeedGatewayPlugin/atom`, and a journal not enabled publicly on `…/login` with no return address; signed in as the context's Reader, the three feeds showed the published item on both. The "Site Access Options" box read "…view the journal site.", "…view the press site." and "…view the server site.".

<a id="fn-td13"></a>
**td13** — Live-probed 2026-09-25 (Rules 14, 14a; Settings bullet 1), all three apps, with the box placed and "…on all application pages." chosen: disabling asked "Are you sure you want to disable this plugin?"; then the three addresses answered "404 Not Found", no page showed the box or a discovery link, "Sidebar" no longer offered "Web Feed Plugin", a manager's row had no arrow, and the Site Administrator's arrow opened "Delete" and "Upgrade" only. Enabled again: "Settings" back in the row, "Web Feed Plugin" ticked in "Sidebar", the box and the discovery links on every page, the feeds with their items, and the window with its earlier settings.

<a id="fn-td14"></a>
**td14** — Live-probed 2026-09-26, two runs (Rule 15; A2), all three apps, signed out, as the journal's Reader and as the Site Administrator: `{journal address}/gateway`, `…/gateway/` and `…/gateway/index` answered 302 to the home page; `…/gateway/plugin/NoSuchPlugin/atom`, the gateway's name in lower case, `WebFeedBlockPlugin`, no plugin name, an unknown page after the gateway and, on a press and a server, the announcement gateway answered "404 Not Found" with an empty tab title; the unknown feed names of A2 answered 500 (note f-a2). Rule 15a, OJS: a new journal had "LOCKSS" and "CLOCKSS" unticked on Settings › Distribution › "Archiving", and `{journal address}/gateway/lockss` and `/gateway/clockss` then landed on the home page; ticked, they showed "LOCKSS Publisher Manifest" and "CLOCKSS Publisher Manifest". A press and a server answered "404 Not Found" at both addresses.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-09-25 (Actors row 5; the window; Rules 16, 17), all three apps: the window as described, with a new context's choices, 30 and the box unticked. "Cancel" after changes to a round button, the number and the box: the window reopened unchanged, no question asked. The window's back arrow (named "Close" on the page; there is no "×") after a change asked "The data on this form has changed. Do you wish to continue without saving?"; leaving the page raised the browser's leave question; nothing was saved (the other ways out: note td22). "abc", "0", "-3", a space and an empty box were refused as Rule 16b says, the other controls' changes unsaved; after a refusal, "OK" on the emptied box showed "This field is required." without reaching the server. "3abc" reopened as "3", "2.5" as "2" (also after a reload), "1000000" as "1000000", each stored as a whole number. OJS, "Display items in current published issue." chosen: an empty box and "abc" were saved and reopened as "0". The Site Administrator's "OK" saved the same way. Test run 2026-12-23, two runs (Rules 16a, 16c), all three apps, with `shared/playwright/checks/U18/SW/sw.js` (`PART=edges`): "+5" reopened as "5", "1e3" as "1000" and "007" as "7", while "0.5" was refused as Rule 16b says and the window reopened on the number saved before. Twenty 9s were saved and reopened as "9223372036854775807", the largest whole number PHP holds, so that is the most the box keeps.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-09-25 (read) and 2026-09-26 (driven, two runs) (Actors row 6; Rule 18), all three apps, on test installs hosting many journals, as the Site Administrator: Administration › "Site Settings" › "Plugins" listed "Web Feed Plugin" unticked under "Generic Plugins", and a Journal Manager at the Administration address got the access-denied page. Ticked, it answered "The plugin "Web Feed Plugin" has been enabled.", and the site's "Sidebar" offered "Web Feed Plugin" beside "Language Toggle Block"; placed, the box showed on the site's home page, and each of its links, pressed as the Site Administrator and signed out, landed on the site's home page. The site's row offered "Delete" and "Upgrade" only, ticked or not. The site's home page carried no discovery links. `/index.php/index/gateway/plugin/WebFeedGatewayPlugin/atom` answered "404 Not Found" while the site's plugin was off; on, any feed name, `json` included, redirected to the site's home page, so the site shows no A2 failure. Both changes were undone. A site with one journal has no "Plugins" or "Appearance" tab, so that end was not reached.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-12-18 (Rule 6; scenario 7; A1 retired), all three apps at ojs `e41a73badf`, omp `d0b459e09`, ops `8bfd658e2f` (webFeed `b086b9a`, pkp/webFeed#26 "Skip rss2 pubDate when there is no date"), with the kept walk of the retired A1 on a dataset fleet: on a new context with nothing published, the "RSS2 logo" of the "Latest publications" box opened `…/gateway/plugin/WebFeedGatewayPlugin/rss2`, 200 `application/rss+xml; charset=utf-8`, an `<rss version="2.0">` channel with the context's title, link, empty description and `en`, no `<pubDate>` and no `<item>`; the server logged no error.

<a id="fn-td18"></a>
**td18** — Live-probed 2027-01-01, two runs (Actors preamble, rows 3–5; Rule 14a), all three apps, one account per permission level on a scratch context. The Journal (Press, Preprint Server) Manager, the Editor and the Production Editor (OJS, OMP) unticked and ticked the plugin's box (the feeds 404, then 200), saved its window and saved "Sidebar"; the Site Administrator enrolled as a manager did the same, in the "Settings wizard" too (which has no "Sidebar" list), with "Delete" and "Upgrade" beside "Settings". The Section Editor, an assistant, the Reviewer (OJS, OMP), the Author and the Reader got "The current role does not have access to this operation.". A Site Administrator with no role in the context: on OJS Settings › Website opened, on OMP and OPS it answered that same sentence; in the wizard, and on OJS on Settings › Website, the row's arrow offered "Delete" and "Upgrade", "OK" on "Disable" brought the alert "##user.authorization.pluginLevel##" (OJS, OPS) or "You do not have sufficient privileges to manage this plugin." (OMP), the box stayed ticked after a reload, the feeds answered 200 and the "Disable" window stayed open; on OJS the account's "Sidebar" save put the box on the home page and took it off.

<a id="fn-td19"></a>
**td19** — Live-probed 2027-01-01 (the three feeds; Rule 15; A2), all three apps, two runs, in the headless Chromium of the test runs, a full Chromium 151 and Firefox 153 (Playwright's test builds; a retail Firefox may ask before saving). The full Chromium showed Atom and RSS 2.0 as text and saved `rss.rdf`; Firefox saved `atom.atom` and `rss2` and opened RSS 1.0 in the tab, with no tab title. For `ATOM`, `atom.xml`, `json` and no feed name, each answered 500 with an empty body, the full Chromium showed "This page isn't working", "127.0.0.1 is currently unable to handle this request." and "HTTP ERROR 500", with the site's address as the tab title; Firefox showed "Looks like there's a problem with this site", "…sent back an error: 500 Internal Server Error", tab "Problem loading page"; only the headless browser showed an empty page. The server's log had "Uncaught Exception: Invalid feed format". A plugin name that does not exist answered "404 Not Found" in all three.

<a id="fn-td20"></a>
**td20** — Live-probed 2027-01-01, two runs (the channel and item tables; Rules 4b, 9a, 10; A10), all three apps, on a context in English and French. A title with a species name in italics headed the item's page in italics and read as plain text in the three feeds, in both languages; superscript and the other formats were not driven. "Order", "Increase position…" twice and "Save Order" in the Contributors list of a published item changed the names' order in the three feeds at the next read, and neither the item's place nor its Atom `<updated>` (the publication's `lastModified`), which a saved title then moved. Read in French: the context's name, its summary, the "License Terms", the title, the abstract and the section in French, `fr-CA`, and the rights "© {context name} 2027" where English reads "Copyright (c) 2027 {context name}" (`submission.copyrightStatement`). The RSS 2.0 authors line read "(Author)" in French too until "Auteur-e" was saved as the role's French name; then "(Auteur-e)" in French and "(Author)" in English. An item whose abstract was emptied had no summary with "Include identifiers…" unticked; ticked, a book with no series and no terms had `<br />` alone, and an article and a preprint the "Section:" line and the empty line.

<a id="fn-td21"></a>
**td21** — Live-probed 2027-01-01, two runs (Rules 4a, 4c; A8), in the three feeds, each act read at the next load beside the stored `submissions.last_modified`. All three apps, with two submission languages: "Changed", submitted before every other item, had its language switched with "Change" and stood first once published, while "Plain", submitted after it and published first, untouched, stood last on OMP and OPS; "Change" was not offered on a published item, was offered again after "Unpublish" ("Unpost"), and put the item first once it was published again. OMP, on a published book: "Monograph" chosen again on a Monograph, and "Edited Volume", each put the book first, with no notice. OJS and OMP, on a published item: "Unassign Reviewer" on an unanswered request took it from a lower place to the first; "Cancel Reviewer" on an accepted one and "Reinstate Reviewer" moved its stored date, the item being first already.

<a id="fn-td22"></a>
**td22** — Live-probed 2027-01-01, two runs (the ways out of the window; Rules 16b–16d; A12), all three apps, as the manager, the window reopened after each way out with nothing saved. The arrow's accessible name is "Close". Unchanged: the arrow, Escape and a press beside the window closed it with no question. A round button changed, or a number typed and the caret then moved out of the box: the arrow, Escape and the press beside asked, and so did a reload after the number; "Cancel" on the question kept the window and its changes. Caret still in the box: the arrow asked; Escape, the press beside and a reload, started by the script, did not. After that Escape or press the window was gone, yet the browser's leave question came the next time the page was left. After "abc" was refused with "…on all application pages." chosen: none of the four asked; with "Include identifiers…" changed afterwards the arrow and Escape asked, and a number typed afterwards behaved as before a refusal. "1 000" reopened as "1" and each feed listed one item in two runs on the three apps; "1,000" the same, on OJS in one run. OJS: "abc" refused, "Display items in current published issue." chosen, "OK" on the empty box: "This field is required." and no request sent; with "abc" typed again the window saved and reopened on "0"; in a window opened afresh the same choice saved with the box empty.

<a id="fn-td23"></a>
**td23** — Live-probed 2027-01-01, two runs (Rules 5, 5a–5c, 6a, 12; A11), OJS, signed out. Rule 5a, two sections of three articles, "Display items in current published issue." chosen: with nothing ordered (every `seq` 0) the feeds had an order of their own; after "Order" and "Done" with nothing moved, every article of both sections was numbered from 1 and the feeds listed the first of each section, then the second, then the third; with "Three" moved to the top, the page read "Three", "One", "Two", "Five", "Six", "Four" and the feeds "Five", "Three", "One", "Six", "Four", "Two". Which section led each pair differed between runs and pairs; three reads in a row agreed. Rule 6a: with Vol. 1 No. 2 current and Vol. 1 No. 1 published, "Unpublish Issue" on the current one emptied the three feeds (RSS 2.0 without `<pubDate>`, Atom's `<updated>` the time of the read), "Current" opened "No Current Issue" and Vol. 1 No. 1's page still listed its article; "Current Issue" on Vol. 1 No. 1 filled the feeds with it. Rules 5b, 5c: "InBack", published in the back issue, joined the three feeds and the current issue's page under its published title as soon as its unpublished version 1.1 was saved with the current issue on "Publication Settings"; "Mover", an article of the current issue whose retitled new version was published into the back issue, stayed in both under the new title. Rule 12: the menu link, the heading and the tab title of the page of back issues read "Archives" (the home page also links it as "View All Issues"); that page and the page showing an issue's PDF (tab "View of Vol. 1 No. 1 (2024)") carried the three links at all three choices.

<a id="fn-td24"></a>
**td24** — Live-probed 2027-01-01, two runs (Rules 1, 13; Settings bullet 8), all three apps. On "Create Journal" ("Create Press", "Create Server") the box "Enable this journal to appear publicly on the site" ("…this press…", "…this preprint server…") arrived unticked; saved so, the "Edit" window read unticked and the three feeds answered with the Login page signed out and with the feed for the signed-in Site Administrator; ticked and saved, they answered signed out. Signing in at the Login page a feed led to: on a context that requires sign-in, Atom and RSS 2.0 opened at once, and for RSS 1.0 Chromium saved `rss.rdf` while the tab stayed on Login, the visitor signed in; on a context not enabled publicly (`/login` with no return address) the home page opened for all three, and the feed asked for again then showed.

<a id="fn-s"></a>
**s** — Seeding for the scenarios. Each scenario runs on its own scratch context from `POST scenarios/context` (`docs/process/scenarios.md`), with throwaway `users[]` (password: the username twice, `docs/process/users.md`): an `author` who submits every article (in scenario 1 `givenName` "Ada", `familyName` "Author"), a `manager` (the Journal Manager, Press Manager or Preprint Server Manager) in scenarios 2 to 7, a `reader` in scenario 8 (one on the restricted context, one on the context not enabled publicly), and a signed-out visitor in a second browser context. Articles come from `POST scenarios/submission` by the `author`, published with `published: true` and `datePublished`; articles published one after another in the seed change in that order, which is the order the recent list follows (Rule 4; note td3). Categories come from the context's `categories[]` and the version's `categories` (paths; a press takes `categories` only); on OJS an issue from `issues[]` and the submission's `issue`, and a scheduled article from `published: true` into an issue seeded unpublished. Only scenario 3 passes `plugins`; everywhere else the plugin is as a new context has it (`docs/process/seed-facts.md`), and the box is never seeded (`sidebar`): scenario 3 places it on screen. Scenario 1: context `name` "Sea Letters"; "Tidal Patterns" (`title` `Tidal <i>Patterns</i>`, `abstract` "Tides follow the moon.", `datePublished` `2024-03-05`, published) and "Draft Study" (`submitted: true`, not published); on OJS `issues: [{volume: 1, number: 2, year: 2026}]` and "Future Tides" `published: true` with that `issue`; a second context with "Elsewhere" published. Scenario 2: "Tidal Patterns" (`datePublished` `2024-03-05`) and then "Coral Reefs", both published; the title's edit and its undoing, the unpublish, the second publish and the new version are the screens' (no key makes a second version). Scenario 3: `plugins: {webfeedplugin: {enabled: true, settings: {recentItems: 5}}}` and no `sidebar`; "Tidal Patterns" published. Scenario 4: "Tidal Patterns" published, on OJS with `issue` into `issues: [{volume: 1, number: 1, year: 2024, published: true, galleys: [{label: 'PDF', file: 'article.pdf'}]}]`. Scenario 5: `categories: [{path: 'cat-one', title: 'Cat One'}, {path: 'cat-two', title: 'Cat Two'}]`; "Alpha", "Beta" and "Gamma" seeded and published in that order with `datePublished` `2024-03-03`, `2024-03-02` and `2024-03-01`, "Gamma" with `abstract` "Currents turn at dusk.", `categories: ['cat-one', 'cat-two']`, `keywords: ['tides', 'moon']`, `subjects: ['Oceanography']` and `disciplines: ['Marine science']` (the "Metadata" page's term lists, `docs/process/scenarios.md`); on OJS the published issue Vol. 1 No. 1 (2024) as in scenario 4, without the galley, and `issue` on "Alpha" and "Beta" only, "Gamma" published at once without one; the new context's own section ("Articles"; "Preprints" on a server) is the one the "Section:" line names, and a scratch press has no series. Scenario 6: nothing published. Scenario 7: context `name` "Quiet Waters", `acronym` "QW" and a Country (a scratch context has neither, and its "Masthead" tab refuses "Save" until both are filled, `docs/process/seed-facts.md`; `context.country` can seed the Country, `docs/process/scenarios.md`; the suites pick one on that tab before its "Save"), `contactName` "Pat Contact" and `contactEmail` "pat.contact@example.org"; nothing published (`publicknowledge` collects the suites' published items on a used test install, so the empty reads never use it); a second context with "Open Study" published, for the Control. Scenario 8: `restrictSiteAccess: true`, "Tidal Patterns" published, a `reader`; a second context without the key with "Open Study" published; a third with `context: {enabled: false}` and "Hidden Study" published, opened in a browser context of its own, since a sign-in holds for the whole site. Scenario 9: `context` with `primaryLocale: 'en'`, `supportedLocales`, `supportedFormLocales` and `supportedSubmissionLocales` all `['en', 'fr_CA']`, and `name` and `description` ("Journal Summary") as locale maps; "Tidal Patterns" with `title` and `abstract` as locale maps, `copyrightHolder` "Tide Society" and `copyrightYear` 2024 (without them a publish stamps the context's own name and year), published. Scenarios 1 to 9 run on the three apps; the bullets marked {OJS} on a journal alone. The mail catcher is not read: nothing is emailed (Side effects). Live-probed 2026-09-25 and 2026-09-26: the recipe built these contexts on the three apps, and seeded plugin settings are stored with the types the window's "OK" stores. Test run 2026-09-26 (scenario 7), all three apps: on a scratch journal seeded with its initials alone, the "Masthead" tab kept "Save" grayed out, showing "Please correct one error." and "Go to Country: This field is required." with "Country" marked required; with "Canada" picked there first, the "Journal Summary" save went through and the suites passed.

<a id="fn-f-a2"></a>
**f-a2** — Note c: `fetch()` throws `Exception('Invalid feed format')` for a type outside `FEED_MIME_TYPE`, including none; an unknown plugin name throws `NotFoundHttpException` in the handler's constructor instead. Live-probed 2026-09-26, two runs per app, signed out, as the journal's Reader and as the Site Administrator (Rule 15; A2): `…/WebFeedGatewayPlugin/json`, `…/WebFeedGatewayPlugin`, `…/WebFeedGatewayPlugin/`, `…/ATOM`, `…/atom.xml` and `…/WebFeedGatewayPlugin?type=atom` answered 500 with an empty body; `…/atom/extra` served the Atom feed. The drive of 2027-01-01 had the same answers; the empty page is the headless browser's, and a full Chromium and Firefox show their own error page (note td19).
Issue report: [docs/issues/U18-A2-unknown-feed-name-blank-page.md](../issues/U18-A2-unknown-feed-name-blank-page.md), filed as [pkp-e2e#537](https://github.com/pkp/e2e/issues/537).

<a id="fn-f-a3"></a>
**f-a3** — Note g. The label key is `plugins.generic.webfeed.settings.includeIdentifiers`; OMP keeps ISBNs on publication formats' identification codes, which `getIdentifiers()` never reads. Live-probed 2026-09-25 (A3), OMP: with an "ISBN-13 (15)" code, 9780306406157, saved on the book's publication format, the ticked summary carried no ISBN line; the label read the same on the three apps.
Issue report: [docs/issues/U18-A3-web-feed-identifiers-label-names-isbn.md](../issues/U18-A3-web-feed-identifiers-label-names-isbn.md), filed as [pkp-e2e#538](https://github.com/pkp/e2e/issues/538).

<a id="fn-f-a4"></a>
**f-a4** — Note e: the block has not read `displayPage` since at least `edd1785a0d` (2015-11-16, OJS tree); OJS's announcement feed block (`AnnouncementFeedBlockPlugin`) does read its own `displayPage`, as the Announcements spec's feed rule states. Live-probed 2026-09-25 (A4), all three apps: at "…homepage only." and "…issue pages only." the box still showed on the About, article, Search and Login pages, which carried no discovery link.

<a id="fn-f-a5"></a>
**f-a5** — Note d: `settings.xml` declares `displayItems` with `type="bool"` and value `issue` (since OJS `4f709fb952`, 2010-07-07, "Configure web feed plugin by default"); `DAO::convertToDB()` casts it to `1`, read back as `true`, so `fetch()`'s `$displayItems === 'issue'` is false and the feed takes the recent list. Live-probed 2026-09-25 (A5; Rule 17): new contexts on the three apps stored `displayItems` as `1` typed `bool`; the OJS window arrived on "Display a fixed number…", and a journal with 31 published articles whose window was never opened listed 30 in each feed, the earliest-changed one left out. The window's first "OK" rewrites `displayItems` as the text the chosen button sends (OJS "recent"; OMP and OPS, whose window has no such choice, an empty value), so a journal whose window was ever saved no longer carries the unreadable default; nothing on screen changes.

<a id="fn-f-a6"></a>
**f-a6** — Note c: the channel's copyright prints `licenseTerms`, and its description `description` or `searchDescription`, through `escape:"html"`, so the rich-text editor's `<p>` arrives as `&lt;p&gt;`. Atom declares its `<subtitle>` `type="html"`; RSS 2.0 `<copyright>` and RSS 1.0 `<prism:copyright>` are plain-text elements. Live-probed 2026-09-25 (A6), all three apps: after "License Terms" and "Journal Summary" were saved on screen, the copyright parts and the description read "<p>…</p>".

<a id="fn-f-a7"></a>
**f-a7** — Note g: `keywords`, `subjects` and `disciplines` became lists of vocabulary entries (a `name` with an optional `source` and `identifier`) in pkp/pkp-lib `90918476a2` "Controlled vocabulary support (#10833)" (2025-02-13); `getIdentifiers()` still passes them on as words, and the templates print each entry as "Array". Live-probed 2026-09-25 (A7), all three apps: seeded terms and, on OMP, terms typed on the "Metadata" page read "Array" as Atom `<category term>`, RSS 2.0 `<category>` and RSS 1.0 `<dc:subject>`, and in the ticked summary; read in French, "Mots-clés: Array". Written up for the team in `docs/reports/2026-09-26-webfeed-terms-read-array.md` (deleted 2026-11-04 as acted on: the fix, `pkp/pkp-lib#13644`, is webFeed `bd2efa8`, which 3.5 carries; A7 retires when OJS, OMP and OPS `main` move `plugins/generic/webFeed` to a commit carrying it, upstream-sync Leads). Retired 2026-12-04: fixed by pkp/webFeed#21 (merge `1d51ccb`; the fix `bd2efa8` "pkp/pkp-lib#13644 Fix display of keywords, subjects and disciplines in web feeds", which hands the templates each entry's `name`), which reached `main` when OJS `b5bb9516b9`, OMP `182745951` and OPS `a98d24525b` ("Submodule updates (translations)") moved `plugins/generic/webFeed` from `7436935` to `69054b9bce`. Live-probed 2026-12-04 (the item table; Rule 9), all three apps, at ojs `7e5d178d9d`, omp `78675be0a` and ops `b8ba38ceb1`, on a scratch context where "Tidal Patterns" was published with the keywords "tides" and "moon", the subject "Oceanography" and the discipline "Marine science", "Include identifiers…" ticked: Atom `<category term>`, RSS 2.0 `<category>` and RSS 1.0 `<dc:subject>` carried one term each, "tides", "moon", "Oceanography" and "Marine science" (OJS and OPS also the section, "Articles" and "Preprints"), and the summary read `Section: Articles<br /> Keywords: tides, moon<br /> Subjects: Oceanography<br /> Disciplines: Marine science<br /> <br /> <p>Tides follow the moon.</p>` on OJS, the same from "Keywords: tides, moon" on OMP (the book in no series) and after "Section: Preprints" on OPS; no item of any feed read "Array". French was not read.

<a id="fn-f-a8"></a>
**f-a8** — Note f: the recent list is ordered by the submission's `lastModified`, which publishing moves on OJS and not on OMP or OPS. Live-probed 2026-09-25, two runs per app (A8; Rule 4a): with 31 published items and the number at 30, the item left out ("Cap 01") was unpublished and published again on its workflow screen; at the next read it came first in the three feeds on OJS, and stayed out on OMP and OPS, its stored `lastModified` unchanged. Walked 2026-10-02 on `main` with the issue's kept script `shared/playwright/checks/issues/published-item-not-moved-up-feeds/walk.js`, on the default dataset (Rule 4a; A8): on OMP and OPS, `publicknowledge`'s item unpublished and published again kept its place in the three feeds and, with "Number of publications to display" at 1, was in none of them, its stored date unchanged (OMP `2026-10-02 11:37:13` before and after), and the feeds' own date did not move; on OJS, publishing the waiting version 1.1 of submission 1 put the article first. With the script's `first` argument on OPS, submission 1, submitted before all 17 posted preprints and never posted, was posted on screen and stood last of 18 in each feed, its stored `lastModified` still its `date_submitted` (`2026-10-02 11:28:26`); in the OMP and OPS datasets every item's stored date equals its `date_submitted`. Live-probed 2027-01-01 (Rule 4c): the acts that do move an item, note td21; an item submitted first and published last, untouched, stood last again on OMP and OPS. A decision and a new version were not driven again.
Issue report: [docs/issues/U18-A8-published-item-not-moved-up-feeds.md](../issues/U18-A8-published-item-not-moved-up-feeds.md), filed as [pkp-e2e#539](https://github.com/pkp/e2e/issues/539).

<a id="fn-f-a9"></a>
**f-a9** — Note c: `rss2.tpl` and `rss.tpl` print `<cc:license>` for every item and give it its `rdf:resource` only when `isCCLicense()` holds and the publication's `accessStatus` equals the app's "open" constant (`ARTICLE_ACCESS_OPEN`, `PREPRINT_ACCESS_OPEN`); for OMP `fetch()` passes `null`, which skips the second test. `accessStatus` is 0 unless something sets it: on OJS the "Open Access" box of an issue's "Table of Contents" does (`TocGridHandler`), on OPS the code read found no screen that does. Test run 2026-12-23, two runs (A9), all three apps, with the kept script `shared/playwright/checks/U18/K1/k1.js`: with the CC BY 4.0 license chosen on Settings › Distribution › "License" and an item then published on screen, its `<dc:rights>` ended with `https://creativecommons.org/licenses/by/4.0` on the three apps, while the `<cc:license>` of RSS 2.0 and RSS 1.0 carried no address on OJS and OPS (`<cc:license />`) and `rdf:resource="https://creativecommons.org/licenses/by/4.0"` on OMP. Live-probed 2027-01-01, two runs (A9), OJS, a subscription journal with the CC BY 4.0 license and two articles in one issue: the "Table of Contents" had an "Open Access" column, unticked; ticked on one article, that article's link carried the license's address in RSS 2.0 and RSS 1.0 at the next load and the other's stayed empty; unticked, it was empty again.

<a id="fn-f-a10"></a>
**f-a10** — Note c: `atom.tpl` and `rss.tpl` print `$author->getFullName(false)`, which leaves the preferred name out, and `rss2.tpl` prints `getAuthorString()`, which calls `getFullName()` with its default, `$preferred` true; that takes the preferred name of the feed's own language and, without one, the given and family name (`PKP\identity\Identity`, lib/pkp `df3295ba5e`). Live-probed 2027-01-01, two runs (A10), all three apps: a contributor saved with the given name "Paul", the family name "Plain" and the "Preferred Public Name" "P. Public", in English only, read "P. Public" in the RSS 2.0 line, in the Contributors list and on the item's page, and "Paul Plain" in Atom, in RSS 1.0, in the French RSS 2.0 line and on the French page.

<a id="fn-f-a11"></a>
**f-a11** — Note f: the feed sorts by the publications' `seq` alone, which "Order" and "Done" number from 1 within each section, so the first of every section ties at 1. Live-probed 2027-01-01, two runs (A11), OJS: note td23.

<a id="fn-f-a12"></a>
**f-a12** — Note d: the refused number adds the `required` check to the form that is sent back, whose box then carries the browser's required mark whatever list choice is picked afterwards. Live-probed 2027-01-01, two runs (A12), OJS: note td22.

<a id="fn-f-ops1"></a>
**f-ops1** — Note c: pkp/webFeed `85a7d80` "pkp/pkp-lib#11795 fix publisher metadata for omp and ops" (2025-09-09) passes `$context->getData('name')`, the per-language array of the server's name, to `rss.tpl`, which prints it as "Array"; OJS's `publisherInstitution` and OMP's `publisher` are plain text. Live-probed 2026-09-25 (OPS1): on a new server, after its Masthead save and read in French alike, `<dc:publisher>` read "Array"; OJS showed its "Publisher", OMP its "Press Publisher Name". Issue report: [pkp-e2e#1159](https://github.com/pkp/e2e/issues/1159) ([docs/issues/2026-09-26-webfeed-ops-publisher-array.md](../issues/2026-09-26-webfeed-ops-publisher-array.md)).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| The "Latest publications" box and its three links | the sidebar of the journal's public pages, once placed | AFFR-094 |
| The three feeds and the gateway address {OJS} (the LOCKSS and CLOCKSS pages are [Archiving & preservation](U67-archiving-preservation.md)'s) | {journal address}/gateway, …/gateway/plugin/WebFeedGatewayPlugin/{atom,rss2,rss} | ROUTE-037 |
| The three feeds and the gateway address {OMP} | the same addresses on a press | ROUTE-059 |
| The three feeds and the gateway address {OPS} | the same addresses on a preprint server | ROUTE-076 |
| "Web Feed Plugin": its row, its "Settings" window, its discovery links | Settings › Website › "Plugins" › "Installed Plugins" › "Generic Plugins" | PLUG-030 |

## Reference — code anchors

- Plugin (app-side copies, identical): `ojs|omp|ops/plugins/generic/webFeed/{WebFeedPlugin,WebFeedBlockPlugin,WebFeedGatewayPlugin,SettingsForm}.php` · `settings.xml` · `templates/{atom,rss2,rss,block,settingsForm}.tpl` · `locale/en/locale.po`
- Gateway: `ojs/pages/gateway/{index,GatewayHandler}.php` (with `lockss`, `clockss`) · `omp/pages/gateway/{index,GatewayHandler}.php` · `ops/pages/gateway/{index,GatewayHandler}.php` · `lib/pkp/classes/plugins/GatewayPlugin.php`
- Rendering: `lib/pkp/classes/template/PKPTemplateManager.php` (`displaySidebar()`, `addHeader()`, `getResourcesByContext()`, `smartyDateFormat()`, the `date` and `strtotime` modifiers) · `lib/pkp/classes/plugins/{BlockPlugin,PluginRegistry,PluginSettingsDAO}.php` · `lib/pkp/classes/db/DAO.php::convertToDB()`
- Access: `lib/pkp/classes/handler/PKPHandler.php::authorize()` · `lib/pkp/classes/security/authorization/RestrictedSiteAccessPolicy.php` · `lib/pkp/classes/core/PKPPageRouter.php::route()`
- Data: `lib/pkp/classes/submission/Collector.php` (`filterByStatus`, `ORDERBY_LAST_MODIFIED`, `ORDERBY_SEQUENCE`) · `lib/pkp/classes/publication/PKPPublication.php::getAuthorString()`
- Locale: `lib/pkp/locale/en/{common,manager,submission}.po` · `ojs|omp|ops/locale/en/locale.po` (`section.section`)
