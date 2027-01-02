---
name: plugins-management
status: draft
---

# Plugins management

> Conventions (markers, badges, footnotes): [Reading a spec](GLOSSARY.md#reading-a-spec).

## Purpose

Much of what a journal offers beyond its core comes as plugins: sidebar
blocks, themes, metadata formats, identifier and export tools,
indexing tags, analytics. The people who run a journal switch the
installed plugins on and off for their journal on Settings › Website ›
"Plugins", and open each plugin's own settings from there. The Site
Administrator does the same for the site's own pages, and adds, upgrades
and removes plugins for the whole installation, either by uploading a
plugin package or by installing one from PKP's Plugin Gallery. What a
plugin does once it is on belongs to the feature it serves; this spec
covers the lists, the switching and the installing. <sup>a</sup>

## Actors & permissions

"Whoever opens the Settings pages" means the manager-level roles that
[Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)
lists (the Journal Manager, and on a journal or press the Editor and the
Production Editor), plus the Site Administrator; every other role gets
the access-denied page there. The Site Administrator holds a Journal
Manager role in every journal of the test installs. A **site-wide
plugin** is one that acts for the whole installation at once (Rule 6);
every other plugin is switched on per journal.

| Action | Who may, and when |
|--------|--------------------|
| **Open a journal's "Plugins" tab** (Rules 1, 3) | • whoever opens the Settings pages, on Settings › Website › "Plugins"<br>• Site Administrator, also through Administration › "Hosted Journals" › "Settings wizard" › "Plugins" (Rule 3) <sup>a</sup> |
| **Open the site's "Plugins" tab** (Rule 2) | • Site Administrator alone, while the installation hosts no journal, or two or more <sup>b</sup> <sup>s</sup> |
| **Tick or untick a journal's plugin** (Rules 8–11) | • whoever opens the Settings pages, on the plugins of that journal<br>• a Site Administrator with no manager-level role in the journal: the rows show, but ticking or unticking a journal plugin is refused ⚠ [A6](#a6), with a browser alert, a raw code except on a press (texts in ⚠ [A9](#a9)) <sup>a</sup> <sup>td19</sup> |
| **See and switch site-wide plugins in a journal's list** (Rule 6) | • Site Administrator alone; on a press only while the installation hosts one press [OMP1](#omp1)<br>• every other role: the rows are not listed <sup>d</sup> <sup>td3</sup> |
| **Tick or untick a plugin on the site's list** (Rules 11, 14) | • Site Administrator alone <sup>a</sup> |
| **Use a plugin's own links** (such as "Settings"; Rules 13, 14) | • on a journal plugin: whoever opens the Settings pages, a Site Administrator with a manager-level role there included<br>• on a site-wide plugin: Site Administrator alone <sup>a</sup> <sup>td8</sup> |
| **Delete a plugin** (Rule 21) | • Site Administrator alone, on every list <sup>a</sup> <sup>q1</sup> |
| **Upload a new plugin, or upgrade one by upload** (Rules 15–20) | • Site Administrator alone<br>• every other role: no "Upload A New Plugin" and no "Upgrade" <sup>a</sup> <sup>q1</sup> <sup>td1</sup> |
| **Browse the Plugin Gallery and open a plugin's details** (Rules 22–25) | • whoever opens a "Plugins" tab <sup>a</sup> <sup>o</sup> <sup>q1</sup> |
| **Install or upgrade from the Plugin Gallery** (Rule 26) | • Site Administrator alone<br>• every other role: the plugin's status sentence instead of a button <sup>p</sup> <sup>q1</sup> |

## Fields & validation

**"Installed Plugins"** (Rules 4–14), top to bottom:

| Part (UI label) | What it shows |
|-----------------|---------------|
| filter | hidden until "Search" at the list's top right is pressed: a drop-down reading "All Categories" (or one category's name), a text box and a "Search" button; after each search it is hidden again (Rule 7) |
| "Plugins" | the list's title; at its right "Search", which opens the filter, and for the Site Administrator "Upload A New Plugin" (Rule 15) |
| "Name", "Description", "Enabled" | the column headings |
| category headings | one per category, in the app's order below, in bold, each followed by the number of plugins listed under it in brackets (Rule 4; Settings bullet 1) |
| plugin rows | the plugin's name, its description, and a box in "Enabled"; an arrow at the start of a row that has links (Rule 13) |

The category headings, in list order: <sup>c</sup> <sup>td2</sup>

| App | Headings |
|-----|----------|
| journal, preprint server | "Metadata Plugins", "Block Plugins", "Gateway Plugins", "Generic Plugins", "Import/Export Plugins", "OAI Metadata Format Plugins", "Payment Plugins", "Public Identifier Plugins", "Report Plugins", "Theme Plugins" |
| press | "Metadata Plugins", "Public Identifier Plugins", "Block Plugins", "Generic Plugins", "Gateway Plugins", "Theme Plugins", "Import/Export Plugins", "OAI Metadata Format Plugins", "Payment Plugins", "Report Plugins" [OMP2](#omp2) |

**"Upload A New Plugin" and "Upgrade Plugin"** (Rules 15–19), each a
window of the same name:

| Field (UI label) | Required? | Rules |
|------------------|-----------|-------|
| "Select plugin file" | Yes (marked with an asterisk; "Required fields are marked with an asterisk: *" under the window's "Save") | "Upload File" opens the computer's file picker, or a file is dropped on "Drag and drop a file here to begin upload"; once a file is up the button reads "Change File". The package must be a ".tar.gz" archive holding the plugin's "version.xml", in a folder or at the archive's root (Rules 16, 17) <sup>k</sup> <sup>td10</sup> <sup>td11</sup> |

**"Plugin Gallery"** (Rules 22–26), top to bottom: a filter, hidden
until "Search" at the list's top right is pressed: a drop-down reading
"All Categories", a text box and a "Search" button; after each search it
is hidden again, and the box keeps the text typed in it. Then the list
titled "Plugin Gallery", with "Search" at its right and the columns
"Name" (each name a link to the plugin's details), "Description" and
"Status". "Status" reads "Up to date", "Can be upgraded", "Newer than
available version", or nothing for a plugin not installed.
<sup>o</sup> <sup>td22</sup>

**A gallery plugin's details** (Rule 25), a window headed with the
plugin's name as the list shows it, except that a name holding "&"
reads `&amp;` there in its place ⚠ [A21](#a21); top to bottom: the
status sentence or the "Install" /
"Upgrade" button; the plugin's badges, each with its line ("Official":
"This plugin is developed and maintained by the Public Knowledge
Project team."; "Reviewed": "This plugin has been reviewed and approved
by the Public Knowledge Project team."; "Partner": "This plugin is
provided by one of our development partners."); for an installed plugin
"Installed version: {version}"; "v{version} released on {date}" and the
release's notes; the maintainer's name, as a mail link to their
address, and their institution (a plugin whose maintainer has no
address or no institution in the gallery's list opens no details,
Rule 25a); the plugin's home page as a link opening a new tab; the
description and, when given, the installation instructions.
<sup>p</sup> <sup>td22</sup>

## Rules & state

**Where the lists are**

1. <a id="journal-plugins-tab"></a> **A journal's "Plugins" tab.**
   Settings › Website › "Plugins" holds two tabs, "Installed Plugins"
   (open first) and "Plugin Gallery". Both lists load as the Website page
   opens, whichever tab is showing. Pressing either tab adds its name to
   the page's address ("#installedPlugins", "#pluginGallery"); a reload
   of that address, or the address typed, opens "Appearance" instead
   (Journal identity & about pages,
   [A7](U07-journal-identity-and-about-pages.md#a7)). An address ending
   in "#plugins" opens "Installed Plugins", and one ending in
   "#plugins/pluginGallery" the gallery tab. <sup>b</sup> <sup>q2</sup>
   <sup>td1</sup>
2. **The site's "Plugins" tab.** Administration › "Site Settings" ›
   "Plugins" holds the same two tabs for the site itself. The tab exists
   only while the installation hosts no journal or two or more
   ([Site settings](U60-site-settings.md#site-settings-tabs), Rules 1–2).
   Once "Plugin Gallery" has been pressed, a reload opens "Site Setup"
   instead (Site settings, [A7](U60-site-settings.md#a7)); a reload while
   the address ends in "#plugins", as it does on arriving at the tab,
   opens "Installed Plugins" again. <sup>b</sup> <sup>q2</sup>
3. **The Settings Wizard's "Plugins" tab.** Administration › "Hosted
   Journals" › a journal's "Settings wizard" › "Plugins" holds the tabs
   "Installed Plugins" and "Plugin Gallery" for that journal: the same
   list as the journal's own tab, and what is ticked in one shows ticked
   in the other. The two tabs add "#installed" and "#gallery" to the
   address, and a reload of it opens the wizard's first tab ("Journal
   Settings"; "Setup" on a press, "Server Settings" on a preprint server)
   instead, as on Settings › Website (Rule 1).
   [Hosted journals](U59-hosted-journals.md) owns the wizard (its Rules
   16 and 18). <sup>b</sup> <sup>q2</sup> <sup>td20</sup>

**The installed plugins list**

4. **What it lists.** Every plugin installed on the server, under its
   category heading (Fields), which shows in bold and ends with the
   number of plugins listed under it, as "Generic Plugins (21)". A
   category with no plugin keeps its heading, "(0)", with "No Items"
   under it: "Gateway Plugins" on every app, and on a preprint server
   also "Payment Plugins", "Public Identifier Plugins" and "Report
   Plugins". The site's list is the same. <sup>c</sup> <sup>q3</sup>
   <sup>td2</sup>
5. **Installed for all, switched on per journal.** A plugin is installed
   once for the whole installation, so every journal's list and the
   site's list name the same plugins; whether it is on is kept
   separately for each journal and for the site (Rule 11). <sup>c</sup>
   <sup>h</sup>
6. **Site-wide plugins.** "Usage event", which records what readers
   view and download for the statistics, is site-wide: it acts for every
   journal at once. In a journal's list it shows to the Site
   Administrator alone, under "Generic Plugins", ticked, with a box that
   cannot be pressed (Rule 10); on a press only while the installation
   hosts one press [OMP1](#omp1). "Custom Block Manager" is each
   journal's own ([Custom pages & blocks](U09-custom-pages-and-blocks.md),
   Rule 27); on the site's list it counts as site-wide only for its own
   link (Rule 14).
   <sup>d</sup> <sup>td3</sup>
7. **Searching.** "Search" at the list's top right opens the filter
   (Fields). Text typed in the box and "Search" (or Enter) leave only the
   plugins whose name contains the text, in any case, and keep every
   heading, its number now counting the plugins left, with "No Items"
   under those left empty. A category chosen in
   the drop-down and "Search" leave that heading alone; with text typed
   too, it reads "No Items" when none of its plugins matches. "All
   Categories" with an empty box lists everything again. <sup>e</sup>
   <sup>td4</sup>

**Switching a plugin on and off**

8. <a id="enable-plugin"></a> **Ticking.** Ticking a plugin's box asks
   nothing: the notice "The plugin "{plugin name}" has been enabled."
   shows at the top right and the box stays ticked after a reload. What
   the plugin then adds is its own feature's (Cross-feature
   interactions). <sup>f</sup> <sup>td6</sup>
9. <a id="disable-plugin"></a> **Unticking.** Unticking a box opens a
   window headed "Disable", reading "Are you sure you want to disable
   this plugin?", with "OK" and "Cancel". "OK" shows the notice "The
   plugin "{plugin name}" has been disabled." and the box stays unticked
   after a reload; "Cancel" closes the window with the box still ticked
   and nothing changed. <sup>f</sup> <sup>td21</sup>
10. **Boxes that cannot be pressed.** A plugin the application always
    runs shows a ticked box that cannot be pressed, for every role: the
    metadata, import/export and report plugins,
    "TinyMCE Plugin" (the text editor), "Usage event", and under "OAI
    Metadata Format Plugins" "DC Metadata Format", "MARC Metadata
    Format" {OJS}, "MARC21 Metadata Format" {OJS} and "RFC1807 Metadata
    Format" {OJS}. "JATS Metadata Format" {OJS}, under the same heading,
    arrives unticked and can be pressed. <sup>g</sup> <sup>q4</sup>
    <sup>td5</sup>
11. **Each journal and the site separately.** Ticking or unticking a
    plugin in one journal changes nothing in another journal or on the
    site's list, and the site's list changes no journal: the site's
    ticks serve the site's own pages. "Usage event" alone has one state
    for all (Rule 6). <sup>h</sup>
    <sup>td6</sup>
12. **The theme in use.** The "Theme Plugins" row of the theme a journal
    uses (a fresh journal uses "Default Theme") can be unticked like any
    other plugin ⚠ [A8](#a8). The journal's public pages, its home page
    included, then show with no styling at all; a journal's home page
    still shows its current issue and that issue's articles. Where the
    theme had put a page or the page header of its own in place of the
    application's, readers get an empty page there instead ([A8](#a8)).
    <sup>i</sup> <sup>q5</sup> <sup>td7</sup>

**A plugin's links**

13. <a id="plugin-links"></a> **The arrow and its links.** Pressing the
    arrow at the start of a row opens a line of links under it and
    pressing it again closes it. The links are the plugin's own, such as
    "Settings", "Import/Export Data", which opens the plugin's page under
    Tools, and "Reports", which downloads the report as a CSV file (on
    "COUNTER Reports" it opens that report's Statistics page instead; a
    preprint server has no report plugin). Many show only while the
    plugin is on, and what each opens is described by the feature the
    plugin serves.
    For the Site Administrator the line ends with "Delete" (Rule 21) and
    "Upgrade" (Rule 18). A row with no link has no arrow. <sup>j</sup>
    <sup>td8</sup>
14. **Links on the site's list.** On the site's list only "Custom Block
    Manager" carries a link of its own, "Manage Custom Blocks", and only
    while it is ticked there (it arrives unticked); "Usage event" and
    every other row offer the Site Administrator "Delete" and "Upgrade"
    alone. The site's list offers every installed plugin,
    including those that serve only journals: ticking one there reports
    it enabled and changes nothing for the site (Custom pages & blocks
    records this for "Static Pages Plugin",
    [A8](U09-custom-pages-and-blocks.md#a8)). <sup>j</sup> <sup>td9</sup>

**Adding, upgrading and deleting plugins**

15. **"Upload A New Plugin".** The link opens a window headed "Upload A
    New Plugin" with the file field of the Fields table, "Cancel" and
    "Save"; the window gives no line saying what file it wants
    ⚠ [A2](#a2), while "Upgrade Plugin" opens with "This form allows you
    to upgrade a plugin.  Please ensure the plugin is compressed as a
    .tar.gz file." In both, "Cancel" and the window's "Close" close it
    with nothing installed. <sup>k</sup> <sup>td10</sup>
16. **A new plugin installed.** "Save" with a plugin package installs it
    for the whole installation: the window closes, the notice
    "Successfully installed version {version}" shows, and the plugin is
    listed under its category in every journal's list and the site's,
    unticked unless the plugin arrives switched on. <sup>k</sup>
    <sup>td16</sup> The application's own version stays as it was,
    whatever version the plugin's installation file names. <sup>v</sup>

    A plugin may carry an installation step of its own, such as
    creating its tables in the database. When that step fails partway,
    "Save" still ends as above: the notice "Successfully installed
    version {version}", the plugin listed under its category
    ⚠ [A12](#a12). Nothing on screen shows that the step failed; a
    tester checks what it left in the database. On a journal and a
    preprint server, a theme whose package holds no filter
    configuration (a "filter/filterConfig.xml" file, which plugins that
    convert data between formats carry) is the exception: the amber
    notice begins "Installation failed. DB:" and goes on in the
    database's own words ⚠ [A13](#a13), no row is added, and the
    theme's files are removed from the server. <sup>w</sup> Test
    packages whose step fails, and the reads that show the recorded
    version, the tables and the plugin's folder on the server, are in
    the footnote. <sup>x</sup>
17. **Upload refused.** Each of these closes the window, shows its
    notice at the top right and installs nothing: <sup>l</sup>
    - the same plugin already installed at the same or a newer version:
      "Plugin already installed and up-to-date."; at an older version:
      "Plugin already exists, but is newer than installed version.
      Please upgrade instead" <sup>td12</sup>
    - an archive with no "version.xml" at its root or in a folder at its
      root: "The uploaded plugin archive does not contain a folder that
      corresponds to the plugin name."; a "version.xml" file that does
      not name a plugin: "version.xml in plugin directory contains
      invalid data." <sup>td13</sup>
    - a file that is not a ".tar.gz" archive: a message that names the
      uploaded file's path on the server ⚠ [A10](#a10), "Cannot create
      phar '{path}',
      file extension (or combination) not recognised or the directory
      does not exist"; for a text file named ".tar.gz", "internal
      corruption of phar "{path}" (__HALT_COMPILER(); not found)"
      <sup>td14</sup>

    "Save" with no file chosen is refused differently: the window stays
    open, the red notice "Please ensure a file was selected for upload."
    shows at the top right, and nothing is installed. <sup>l</sup>
    <sup>td11</sup>
18. **"Upgrade".** A row's "Upgrade" opens the "Upgrade Plugin" window.
    "Save" with a newer version of the same plugin replaces it: the
    notice "Successfully upgraded to version {version}" shows and the row
    keeps its box as it was. Right after "Save" the row usually still
    shows the replaced version's description; a reload a few seconds
    later shows the new version's ⚠ [A15](#a15). <sup>m</sup>
    <sup>td16</sup>

    The new version's upgrade file lists the steps the upgrade runs,
    such as changes to the database, and may limit a step to a range of
    versions. "Save" runs every step that has no range; a step with a
    range runs only when the application's version falls in it, whatever
    the plugin version being replaced ⚠ [A11](#a11). "Save" also runs
    the plugin's own installation step (Rule 16), but as the version
    being replaced wrote it: a database change the new release adds to
    that step is not made ⚠ [A14](#a14). No screen shows
    which steps ran, and the notice reads the same either way: a tester
    checks what a step leaves behind on the server, such as a table its
    database change adds (listed by a database client) or a line it
    writes to a file in the plugin's folder. <sup>m</sup> The application's
    own version stays as it was, whatever version the upgrade file
    names. <sup>v</sup>

18a. **A theme upgraded.** After a theme's "Upgrade", every public page
    of a journal using it keeps the replaced version's ".less" styles
    (not plain ".css" ones, read from the code), for every reader
    ⚠ [A16](#a16). The new ones show from the next page load after the
    Site Administrator's Administration › "Delete Template Cache"
    ([System administration & jobs](U61-system-administration.md),
    Rule 11) or a Journal Manager's "Save" on Settings › Website ›
    "Appearance" › "Theme", even with nothing changed. <sup>f-a16</sup>

18b. **From the server's command line.** A newer version of an
    installed plugin, its files put in the plugin's folder by hand, is
    installed with
    `php lib/pkp/tools/installPluginVersion.php plugins/{category}/{plugin}/version.xml`.
    The tool records the new version in the database (read as Rule 16
    says), runs the plugin's installation step as the new version wrote
    it, and none of the upgrade file's steps (Rule 18); a reload of the
    list shows the new version's description. On some plugins that
    ship with the applications, "Dublin Core 1.1 metadata" in every app
    and "Crossref Manager Plugin" {OPS} among them, it records the
    version, then stops with a PHP fatal error, before the installation
    step ⚠ [A17](#a17). <sup>y</sup> <sup>q6</sup>

18c. **An upgrade step that uses the installation step.** A step of
    the new version's upgrade file may use code of the plugin's
    installation step. When it uses something the new release added
    there, the upgrade fails with a PHP error (Rule 20): the
    installation step is still the version being replaced (Rule 18,
    [A14](#a14)), which lacks it.
    - From a row's "Upgrade" this happens whether the plugin is ticked
      or not.
    - From the Plugin Gallery's "Upgrade" (Rule 26) it happens only
      when the plugin is ticked in the journal whose settings the
      gallery is opened from (on Site Settings, on the site's list,
      read from the code). Unticked there, the gallery's upgrade goes
      through, "Successfully upgraded to version {version}", and runs
      the new release's installation step, so the database change it
      adds is made. The notice and the version shown are those of A14's
      case too, so a tester tells the two apart by the table the new
      release's step adds, read as the footnote says. <sup>x</sup>
      <sup>q7</sup>

    After such a failure the gallery still offers "Upgrade", since the
    replaced version is still recorded (Rule 20). Pressing it again
    succeeds with "Successfully upgraded to version {version}" and runs
    the new release's steps. <sup>f-a14</sup> <sup>q7</sup>

19. **Upgrade refused.** Each of these shows its notice and leaves the
    plugin as it was: another category's plugin "The uploaded plugin
    does not fit the category of the upgraded plugin."; another plugin
    of the same category "The version.xml in the uploaded plugin
    contains a plugin name that does not fit the name of the upgraded
    plugin."; the same or an older version "Plugin already installed,
    and is newer than the version available in the gallery."
    ⚠ [A3](#a3). <sup>m</sup> <sup>td15</sup>
20. **A failed upgrade.** When a newer version is accepted but a step
    of its upgrade fails and reports the failure, the notice reads
    "Upgrade failed. {error}", and the plugin's old files are gone as
    well as the new ones: its row leaves every journal's list and the
    site's at once ⚠ [A5](#a5). <sup>m</sup>

    When the step fails with a PHP error instead (a call to something
    the plugin's code does not have, as in Rule 18c), the application
    fails on the server and no notice shows ⚠ [A23](#a23):
    - in "Upgrade Plugin" the spinner stays beside "Cancel" and "Save"
      stays greyed out;
    - in the Plugin Gallery the window "Are you sure you wish to
      upgrade this plugin?" stays open with its spinner, its "OK" and
      "Cancel" greyed out. <sup>q8</sup>

    The plugin's files are gone all the same, and the installation
    still records the replaced version. Its row stays listed until the
    page is reloaded, then leaves every list. <sup>m</sup>
    <sup>f-a23</sup>
21. <a id="delete-plugin"></a> **"Delete".** A row's "Delete" opens a
    window headed "Delete", reading "Are you sure you wish to delete
    this plugin from the system?", with "OK" and "Cancel". "OK" removes
    the plugin's files from the server: the notice "Plugin "{plugin
    name}" successfuly deleted" shows ⚠ [A7](#a7), and the plugin leaves
    every journal's list and the site's. The tables the plugin made in
    the database stay; a test package that makes a table, and the read
    that finds it, are in the footnote. <sup>x</sup> "Cancel" changes
    nothing.
    "Delete" is offered on every row, those of Rule 10 and the theme in
    use included ⚠ [A4](#a4). <sup>n</sup> <sup>td16</sup> <sup>td17</sup>

    On a few rows "OK" removes nothing: the notice reads "Plugin
    "{plugin name}" does not exist" and the row stays. They are "COUNTER
    Reports" {OJS}, and under "Import/Export Plugins" "Crossref XML
    Export Plugin" {OJS OPS} and "DataCite Export/Registration Plugin"
    {OJS}, which belong to "Crossref Manager Plugin" and "DataCite
    Manager Plugin" under "Generic Plugins". <sup>q9</sup>

    When the server cannot remove the files, the notice reads "Plugin
    "{plugin name}" could not be deleted from the file system. This may
    be a permissions problem. Please make sure that the web server is
    able to write to the plugins directory (including subdirectories)
    but don't forget to secure it again later." and the plugin stays.
    <sup>t</sup>

    With the built-in task runner on (Settings bullet 5), the page load
    that "OK" starts may be the one that runs the due routine tasks,
    which run at most once a minute. When it is, and the theme deleted
    ships its own translations, the deletion goes through as above, but
    the server's log receives errors that the theme's translation file
    cannot be read, and a routine task of that run fails
    ⚠ [A22](#a22). <sup>f-a22</sup> <sup>q10</sup>

    An upgrade of the application to a version that no longer ships one
    of its plugins, such as 3.4's "Acron" after an upgrade from 3.4,
    takes away that plugin's files with no "Delete" pressed: no list
    shows it, every page opens as usual, and the server's log gets no
    line about it. <sup>q11</sup>

**The Plugin Gallery**

22. **What it lists.** The gallery is PKP's list of plugins, read from
    PKP's site; the "Plugin Gallery" tab lists each plugin that has a
    release for this application's version, with its summary and
    status, and leaves out a plugin whose releases are all for other
    versions; "Status" is empty for a plugin not installed (Fields).
    <sup>td22</sup>

    Installing from the gallery (Rule 26) is read from the code, since
    the test installs cannot download a package from PKP's site.
    <sup>o</sup> <sup>p</sup>
23. **Without a connection.** When the installation cannot reach PKP's
    site, the gallery's list fails: the tab shows "Loading" with a
    spinner that never ends, and no list or message ⚠ [A1](#a1). The
    failure comes with every opening of Settings › Website, of Site
    Settings and of the Settings Wizard, since the gallery loads with
    them (Rule 1); "Installed Plugins" works as usual meanwhile.
    <sup>td18</sup>

    A list that is reached fails the same way, on Settings › Website and
    Site Settings, when one plugin's release for this version has no
    release notes (the notes a plugin's details show under its version
    line, Fields): the tab stays on "Loading", though every other entry
    is complete ⚠ [A19](#a19). <sup>f-a19</sup>
24. **Searching the gallery.** "Search" at the list's top right shows
    the filter (Fields). The category drop-down and "Search" leave
    that category's plugins; typed text leaves the plugins whose entry
    (name, summary, description, maintainer and the rest) contains it,
    in any case. <sup>o</sup>
25. **A plugin's details.** Pressing a plugin's name opens its details
    (Fields). The status sentence is one of: "The plugin has not yet
    been installed.", "Plugin already installed, but can be updated to a
    newer version.", "Plugin already installed and up-to-date.", "Plugin
    already installed, and is newer than the version available in the
    gallery." <sup>p</sup> <sup>q12</sup>

25a. **A maintainer with no address.** When a plugin's maintainer
    has no email address in the gallery's list, the plugin is listed
    as usual, but pressing its name makes the application fail on the
    server: a window headed "Error" reading "An unexpected error has
    occurred. Please reload the page and try again." opens with "OK",
    in place of the details, for the Site Administrator and the
    Journal Manager alike ⚠ [A20](#a20). A maintainer with no
    institution does the same, read from the code. <sup>f-a20</sup>
    <sup>q12</sup>

26. **Installing from the gallery.** For the Site Administrator, a
    plugin not yet installed shows "Install" and an older installed one
    "Upgrade" in place of the sentence. Pressing it asks "Are you sure
    you wish to install this plugin?" (or "…upgrade this plugin?"); "OK"
    downloads the package from PKP, checks it against the gallery's
    checksum, installs it for the whole installation, and reloads the
    page on the "Plugins" tab with the notice "Successfully installed
    version {version}" or "Successfully upgraded to version {version}",
    or with the reason it failed (a step that fails with a PHP error
    leaves the window open instead, Rule 20). From a journal's list or the Settings
    Wizard the page that reloads is that journal's Settings › Website;
    from the site's list, Site Settings. <sup>p</sup>

## Side effects

- Every step of this spec answers with a notice to the person who took
  it, at the top right (Rules 8, 9, 16–21, 26), save an upgrade whose
  step fails with a PHP error (Rule 20); none sends an email,
  adds a Tasks entry or writes a submission's activity log. <sup>r</sup>
- Uploading, upgrading, installing from the gallery and deleting change
  the whole installation: every journal's list and the site's show the
  result at their next load, except that a load in the first two
  seconds or so after an upgrade can still show the replaced version's
  description (Rules 5, 16, 18, 21). A theme's ".less" styles do not
  follow: after an upgrade the public pages of a journal that uses the
  theme keep the replaced version's styles until
  "Delete Template Cache" or a new "Save" of the theme (Rule 18a,
  [A16](#a16)).
  <sup>k</sup> <sup>n</sup>
- Nothing records who switched, installed, upgraded or deleted a
  plugin: no screen lists it, and the server's log gets no line of it.
  <sup>n</sup> <sup>q13</sup>

## Settings that modify behavior

The first two are lines of the installation's configuration file, read
by the server and changed on no screen: "strict" under "general" and
"plugin_gallery_urls" under "security". Administration › "View System
Information" lists the first under "general"; the second has no row
there while it is left out of the file
([System administration & jobs](U61-system-administration.md), Rule 7).
<sup>q</sup> <sup>q14</sup>

1. **Strict mode** ("strict"; off). Off: the category headings of every
   "Plugins" list show in bold, each with its number of plugins (Rule
   4). On: they show in plain weight, with no number. The On end is read
   from the code. <sup>c</sup> <sup>q14</sup>
2. **The gallery's source** ("plugin_gallery_urls"; left out of the
   file, which reads PKP's own list). Another list of addresses: the
   gallery reads those lists instead, and a plugin named in two lists
   shows once (Rule 22). <sup>o</sup> <sup>q</sup>
3. **The number of journals** (*Site settings*). With exactly one
   journal, Site Settings has no "Plugins" tab (Rule 2).
4. **"Permit changes to Settings"** (a manager-level role's "Edit" on
   Settings › Users & Roles › "Roles"; ticked).
   Unticked: that role no longer opens the Settings pages and so no
   "Plugins" tab
   ([Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)).
   The Journal Manager's own row has "Edit" and the box too; in the
   window of the only role that gives the signed-in manager the Settings
   pages, the box is ticked and greyed out. <sup>a</sup> <sup>q15</sup>
5. **The built-in task runner** ("task_runner" under "schedule" in the
   configuration file; on, and off on the test installs), which
   [System administration & jobs](U61-system-administration.md)
   describes (its Settings bullet 5). On: deleting a theme that ships
   its own translations can write errors to the server's log (Rule 21,
   [A22](#a22)). Off: the deletion writes nothing there.
   <sup>f-a22</sup>

## Cross-feature interactions

- [Journal identity & about pages](U07-journal-identity-and-about-pages.md#settings-access)
  owns who opens the Settings pages and the access-denied page the other
  roles get.
- [Site settings](U60-site-settings.md) owns the Site Settings page, its
  tabs and when its "Plugins" tab shows; [Hosted journals](U59-hosted-journals.md)
  owns the Settings Wizard; [System administration & jobs](U61-system-administration.md)
  owns the page listing the configuration file.
- Each plugin's own feature owns what the plugin does and its row's own
  links: [Custom pages & blocks](U09-custom-pages-and-blocks.md) ("Static
  Pages Plugin" {OJS OMP}, "Custom Block Manager"), [Appearance & theming](U10-appearance-and-theming.md)
  (themes and block plugins), [Announcements](U12-announcements.md)
  ("Announcement Feed Plugin" {OJS}), [Article landing page & reading](U13-article-landing-page-and-reading.md)
  (the viewers, and "Citation Style Language", which adds "How to Cite"),
  [Web feeds](U18-web-feeds.md), [OAI-PMH](U19-oai-pmh.md)
  (the OAI formats and "DRIVER" {OJS}), [Search-engine metadata & analytics](U20-search-engine-metadata-and-analytics.md)
  (the indexing tags and "Google Analytics Plugin"), [Identifiers](U44-identifiers.md)
  (the URN plugin {OJS OMP}), [DOIs](U45-dois.md) (the registration
  agency plugins {OJS OPS}), [Contributors & affiliations](U41-contributors-and-affiliations.md)
  ("CRediT Plugin" {OJS OPS}),
  [JATS & body text](U48-jats-and-body-text.md) ("JATS Template Plugin" {OJS}),
  *Import & export* (the import/export plugins) and *Statistics — usage*
  (the report plugins and "Usage event").
- This spec owns the lists, the "Enabled" box with its window and
  notices, the arrow with "Delete" and "Upgrade", "Upload A New Plugin"
  and the Plugin Gallery.

## Canonical scenarios

Every scenario runs on a scratch journal with throwaway accounts, signed
in as its Journal Manager or as the Site Administrator (a ready
account); scenarios 3 to 6 change the whole installation, so they run
one at a time and put back what they changed. <sup>sc</sup>

1. **A journal's installed plugins**

   Given: Journal Manager of a scratch journal, whose "Web Feed Plugin"
   is ticked with a "Settings" link (a new journal's state).

   - **The tab**: open Settings › Website › "Plugins": two tabs,
     "Installed Plugins" (open) and "Plugin Gallery" (not pressed here,
     [A1](#a1)). The list is titled "Plugins", with "Search" alone at
     its right, and has the columns "Name", "Description" and "Enabled"
     (Rule 1; Fields).
   - **The headings**: the category headings read, top to bottom,
     "Metadata Plugins", "Block Plugins", "Gateway Plugins", "Generic
     Plugins", "Import/Export Plugins", "OAI Metadata Format Plugins",
     "Payment Plugins", "Public Identifier Plugins", "Report Plugins",
     "Theme Plugins" (on a press "Metadata Plugins", "Public Identifier
     Plugins", "Block Plugins", "Generic Plugins", "Gateway Plugins",
     "Theme Plugins", "Import/Export Plugins", "OAI Metadata Format
     Plugins", "Payment Plugins", "Report Plugins" [OMP2](#omp2)), each
     in bold and followed by the number of rows under it in brackets.
     "Gateway Plugins" reads "(0)" and "No Items", and on a preprint
     server so do "Payment Plugins", "Public Identifier Plugins" and
     "Report Plugins". "Generic Plugins" has no "Usage
     event" row (Rules 4, 6; Actors row 4).
   - **Boxes that cannot be pressed**: the "TinyMCE Plugin" row and
     every row under "Metadata Plugins" and "Import/Export Plugins" show
     a ticked box that cannot be pressed (Rule 10).
   - **The arrow**: press the arrow at the start of the "Web Feed
     Plugin" row: a line of links opens under the row, with "Settings".
     Press the arrow again: the line closes (Rule 13).
   - **Searching by text**: press "Search" at the list's top right: a
     drop-down reading "All Categories", a text box and a "Search"
     button show above the list. Type feed in the box and press
     "Search": only rows whose name contains "feed" remain, "Web Feed
     Plugin" among them; every heading stays, its number counting the
     rows left, with "No Items" under those left empty, and the filter
     is hidden again (Rule 7; Fields).
   - **Capitals and Enter**: press "Search", clear the box, type FEED
     and press Enter: the same rows remain (Rule 7).
   - **Searching by category**: press "Search", clear the box, choose
     "Block Plugins" in the drop-down and press "Search": the "Block
     Plugins" heading alone remains, with its rows. Press "Search", type
     Quokka in the box with the drop-down still reading "Block Plugins",
     and press "Search": "Block Plugins" reads "No Items". Press
     "Search", choose "All Categories", clear the box and press
     "Search": every heading and row is back (Rule 7).
   - **Control**: open the "Web Feed Plugin" arrow again: its line holds
     no "Delete" and no "Upgrade", and the list's title has no "Upload
     A New Plugin" at its right (Actors rows 7, 8). <sup>sc</sup>

2. **Switching a journal's plugin on and off**

   Given: Journal Manager of a scratch journal, on its Settings ›
   Website › "Plugins", with a second scratch journal and the Site
   Administrator signed in in a second browser, and "Google Analytics
   Plugin" unticked in both journals and on the site's list (a new
   journal's and a new installation's state); {OJS} the first journal
   uses "Default Theme" (a new journal's theme) and holds a published
   issue, Vol. 1 No. 1 (2025), with one published article, "Tides of
   the Harbour".

   - **Ticking**: tick the "Google Analytics Plugin" box: nothing asks
     first, and the notice "The plugin "Google Analytics Plugin" has
     been enabled." shows at the top right. Reload the page: the box is
     ticked (Rule 8).
   - **The second journal and the site**: the Site Administrator opens
     the second scratch journal's Settings › Website › "Plugins": the
     "Google Analytics Plugin" box is unticked. They open Administration
     › "Site Settings" › "Plugins": the box is unticked there too
     (Rule 11).
   - **Unticking**: back as the Journal Manager, untick the box: a
     window headed "Disable" reads "Are you sure you want to disable
     this plugin?", with "OK" and "Cancel". Press "OK": the notice "The
     plugin "Google Analytics Plugin" has been disabled." shows. Reload
     the page: the box is unticked (Rule 9).
   - **The theme in use, unticked** {OJS}: untick the "Default Theme"
     box under "Theme Plugins" and press "OK" in the "Disable" window
     ⚠ [A8](#a8). Open the journal's home page: it still shows its
     current issue, Vol. 1 No. 1 (2025), and that issue's article
     "Tides of the Harbour" (Rule 12).
   - **Control**: back on Settings › Website › "Plugins", tick the
     "Google Analytics Plugin" box again (the enabled notice shows),
     untick it and press "Cancel" in the "Disable" window: the window
     closes with the box still ticked, and after a reload it is still
     ticked (Rule 9). <sup>sc</sup>

3. **The site's plugins**

   Given: Site Administrator, on an installation hosting the seeded
   journal and a scratch journal, with "Google Analytics Plugin"
   unticked on the site's list and in the scratch journal and "Custom
   Block Manager" unticked on the site's list (a new installation's and
   a new journal's state).

   - **The tab**: open Administration › "Site Settings" › "Plugins":
     two tabs, "Installed Plugins" (open) and "Plugin Gallery" (not
     pressed here, [A1](#a1)). The list is titled "Plugins", with
     "Search" and "Upload A New Plugin" at its right, and "Gateway
     Plugins" reads "No Items" (Rules 2, 4).
   - **"Usage event"**: its row shows a ticked box that cannot be
     pressed; its arrow opens a line with "Delete" and "Upgrade" alone
     (Rules 10, 14).
   - **"Custom Block Manager", ticked**: its arrow opens "Delete" and
     "Upgrade" alone. Tick its box: the notice "The plugin "Custom Block
     Manager" has been enabled." shows at the top right, and its arrow
     now opens "Manage Custom Blocks", then "Delete" and "Upgrade"
     (Rules 8, 13, 14).
   - **"Custom Block Manager", unticked again**: untick its box and
     press "OK" in the "Disable" window: the notice "The plugin "Custom
     Block Manager" has been disabled." shows, and its arrow opens
     "Delete" and "Upgrade" alone again (Rules 9, 14).
   - **"Google Analytics Plugin"**: tick its box: the notice "The plugin
     "Google Analytics Plugin" has been enabled." shows. Reload the
     page: the box is ticked (Rule 8).
   - **Control**: open the scratch journal's Settings › Website ›
     "Plugins": the "Google Analytics Plugin" box is unticked (Rule 11).
     <sup>sc</sup>

4. **A new plugin uploaded**

   Given: Site Administrator, on a scratch journal's Settings › Website
   › "Plugins", on an installation hosting two or more journals, whose
   "Web Feed Plugin" is ticked with a "Settings" link (a new journal's
   state), with the scratch journal's Journal Manager signed in in a
   second browser and, as files on the computer, packages of two generic plugins of
   the scenario's own: "Harbour Test Plugin" at version 1.0.0.0 and at
   1.0.1.0, which arrives unticked, and "Harbour Root Plugin" at 1.0.0.0,
   which arrives switched on, with its files at the archive's root;
   plus an archive holding a folder with no "version.xml" and one whose
   "version.xml" names no plugin.

   - **The Site Administrator's list**: "Upload A New Plugin" stands
     beside "Search" at the right of the "Plugins" title. Under "Generic
     Plugins" the "Usage event" row shows a ticked box that cannot be
     pressed; on a press the row is not listed, since the installation
     hosts two or more presses [OMP1](#omp1). The "Web Feed Plugin"
     arrow opens "Settings", then "Delete" and "Upgrade" (Rules 6, 13;
     Actors rows 4, 6, 7, 8).
   - **"Upload A New Plugin", "Cancel"**: press "Upload A New Plugin":
     a window headed "Upload A New Plugin" shows "Select plugin file"
     marked with an asterisk, "Drag and drop a file here to begin
     upload", "Upload File", "Cancel" and "Save", with "Required fields
     are marked with an asterisk: *" under "Save", and no line saying
     what file it wants ⚠ [A2](#a2). Press "Cancel": the window closes
     and the list is as it was (Rule 15; Fields).
   - **No file chosen**: press "Upload A New Plugin" again and "Save":
     the window stays open, and the red notice "Please ensure a file was
     selected for upload." shows at the top right (Rule 17).
   - **The new plugin**: in the same window press "Upload File" and
     choose the "Harbour Test Plugin" 1.0.0.0 package: the button reads
     "Change File". Press "Save": the window closes, the notice
     "Successfully installed version 1.0.0.0" shows, and "Harbour Test
     Plugin" is listed under "Generic Plugins", unticked (Rule 16).
   - **Every list**: open Administration › "Site Settings" › "Plugins":
     "Harbour Test Plugin" is listed under "Generic Plugins", unticked.
     Open Administration › "Hosted Journals" › the scratch journal's
     "Settings wizard" › "Plugins": the tabs read "Installed Plugins"
     and "Plugin Gallery", and "Harbour Test Plugin" is listed there,
     unticked (Rules 3, 16; Side effects bullet 2).
   - **Already installed**: back on the scratch journal's list, upload
     the "Harbour Test Plugin" 1.0.0.0 package again: the window closes
     and the notice "Plugin already installed and up-to-date." shows.
     Upload the 1.0.1.0 package: the notice reads "Plugin already
     exists, but is newer than installed version. Please upgrade
     instead". "Harbour Test Plugin" is still listed once, unticked
     (Rule 17).
   - **Not a plugin package**: upload the archive with no "version.xml":
     the window closes and the notice reads "The uploaded plugin archive
     does not contain a folder that corresponds to the plugin name.".
     Upload the one whose "version.xml" names no plugin: "version.xml in
     plugin directory contains invalid data." No row is added (Rule 17).
   - **Files at the archive's root**: upload the "Harbour Root Plugin"
     package: the notice "Successfully installed version 1.0.0.0" shows,
     and "Harbour Root Plugin" is listed under "Generic Plugins", ticked
     (Rule 16; Fields).
   - **Control**: the Journal Manager reloads the scratch journal's
     Settings › Website › "Plugins": "Harbour Test Plugin" is listed
     unticked and "Harbour Root Plugin" ticked, and the list's title has
     no "Upload A New Plugin" at its right (Side effects bullet 2;
     Actors row 8). <sup>sc</sup>

5. **A plugin upgraded, then deleted**

   Given: Site Administrator, on a scratch journal's Settings › Website
   › "Plugins", where the scenario's own "Harbour Test Plugin" is
   installed at version 1.0.0.0 and ticked, with, as files on the
   computer, its package at 1.0.1.0, whose upgrade file holds one step
   with no range that writes a line to a file on the server, and its
   files at 1.0.2.0, whose installation step makes a table in the
   database, each version's description naming that version, a package
   of a block plugin of the scenario's own, "Harbour Block Plugin", one
   of another generic plugin of its own, "Harbour Other Plugin", and
   one of a generic plugin of its own at version 1.0.0.0 whose
   installation step makes a table in the database, "Harbour Table
   Plugin".

   - **"Upgrade Plugin"**: press the "Harbour Test Plugin" arrow: its
     line ends with "Delete" and "Upgrade". Press "Upgrade": a window
     headed "Upgrade Plugin" reads "This form allows you to upgrade a
     plugin.  Please ensure the plugin is compressed as a .tar.gz
     file." above "Select plugin file". Press the window's "Close": the
     window closes with the row as it was (Rules 15, 18).
   - **Another category's plugin**: open the row's "Upgrade" again, press
     "Upload File" in the window, choose the "Harbour Block Plugin" package and press "Save":
     the notice "The uploaded plugin does not fit the category of the
     upgraded plugin." shows, and the row is still ticked (Rule 19).
   - **Another plugin**: open the row's "Upgrade" again and "Save" the
     "Harbour Other Plugin" package the same way: the notice reads "The version.xml in the uploaded plugin
     contains a plugin name that does not fit the name of the upgraded
     plugin.", and the row is still ticked (Rule 19).
   - **The newer version**: open the row's "Upgrade" again and "Save"
     the "Harbour Test Plugin" 1.0.1.0 package the same way: the notice "Successfully upgraded to version
     1.0.1.0" shows, and the row is still ticked (Rule 18).
   - **The upgrade's own step**: the file the 1.0.1.0 step writes to
     holds its line; the file and the read are in the footnote
     (Rule 18).
   - **From the server's command line**: on the server, in the
     application's directory, put the "Harbour Test Plugin" 1.0.2.0
     files in the plugin's folder in place of the 1.0.1.0 ones, and run
     `php lib/pkp/tools/installPluginVersion.php plugins/generic/{plugin}/version.xml`
     with the plugin's folder name for {plugin}: the recorded version
     reads 1.0.2.0, and the table the 1.0.2.0 installation step makes
     is in the database; the folder name and the reads are in the
     footnote. Reload the page: the "Harbour Test Plugin" row's
     description names version 1.0.2.0 (Rule 18b).
   - **"Delete", "Cancel"**: press "Delete" in the row's arrow: a window
     headed "Delete" reads "Are you sure you wish to delete this plugin
     from the system?", with "OK" and "Cancel". Press "Cancel": the
     window closes and the row is still listed (Rule 21).
   - **"Delete", "OK"**: press "Delete" again and "OK": the notice
     "Plugin "Harbour Test Plugin" successfuly deleted" shows ⚠
     [A7](#a7), and the row leaves the list (Rule 21).
   - **A plugin's table, after "Delete"**: press "Upload A New Plugin",
     press "Upload File" in the window, choose the "Harbour Table
     Plugin" package and press "Save": the notice "Successfully
     installed version 1.0.0.0" shows, and "Harbour Table Plugin" is
     listed under "Generic Plugins". Press "Delete" in its arrow and
     "OK" in the "Delete" window: the row leaves the list, and the
     table its installation step made is still in the database
     (Rule 21).
   - **The site's list**: open Administration › "Site Settings" ›
     "Plugins": "Generic Plugins" has no "Harbour Test Plugin" row
     (Rule 21; Side effects bullet 2).
   - **Control**: reload the scratch journal's Settings › Website ›
     "Plugins": "Generic Plugins" still has no "Harbour Test Plugin" row
     (Rule 21). <sup>sc</sup>

6. **The Plugin Gallery with a list in place**

   Given: Site Administrator, on a scratch journal's Settings › Website
   › "Plugins", with the scratch journal's Journal Manager signed in in
   a second browser and the gallery reading a list of the scenario's
   own, in which "Beacon Gallery Plugin", a generic plugin, and
   "Lantern Gallery Plugin", a block plugin, each have a release
   1.0.0.0 for this application's version, dated 2026-12-07 and with
   release notes ([A19](#a19)), and "Anchor Gallery Plugin", a generic
   plugin, has one release, for the application's version 3.1.0.0
   alone; "Beacon Gallery
   Plugin" has the summary "Sends a beacon.", the description "A plugin
   of the gallery tests.", the release notes "First release.", the
   maintainer "Beacon Maintainer" and the home page
   "https://beacon.example.org"; every maintainer has an email address
   and the institution "Harbour Institute" (Rule 25a); only "Lantern
   Gallery Plugin"'s entry holds the word "lantern", and none of the
   three is installed.

   - **The list**: press the "Plugin Gallery" tab: the list titled
     "Plugin Gallery", with "Search" at its right and the columns
     "Name", "Description" and "Status". "Beacon Gallery Plugin" is
     listed with "Sends a beacon." under "Description", and "Lantern
     Gallery Plugin" is listed too, each with an empty "Status"; "Anchor
     Gallery Plugin" is not listed (Rule 22; Fields). Press "Search": a
     drop-down reading "All Categories", a text box and "Search" stand
     above the list (Rule 24; Fields).
   - **Searching by text**: type LANTERN in the box and press "Search":
     "Lantern Gallery Plugin" alone remains, and the drop-down and the
     box are hidden again (Rule 24; Fields).
   - **Searching by category**: press "Search" at the list's top right
     again: the box still reads "LANTERN". Clear it, choose "Generic
     Plugins" in the drop-down and press "Search": "Beacon Gallery
     Plugin" alone remains (Rule 24).
   - **A plugin's details**: press "Beacon Gallery Plugin": a window
     headed "Beacon Gallery Plugin" opens with "Install" at its top
     where a status sentence would be, then "v1.0.0.0 released on
     2026-12-07" with "First release." under it, "Beacon Maintainer",
     "https://beacon.example.org" as a link, and "A plugin of the
     gallery tests." "Install" is not pressed (Rules 25, 26; Fields).
   - **Control**: the Journal Manager opens the scratch journal's
     Settings › Website › "Plugins" › "Plugin Gallery" and presses
     "Beacon Gallery Plugin": the window reads "The plugin has not yet
     been installed." at its top and offers no "Install" (Rules 25, 26;
     Actors row 10). <sup>sc</sup>

## Coverage

Left out of the scenarios above, by reason:

- **Rarely met**:
  - the Plugin Gallery's statuses for an installed plugin: "Up to
    date", "Can be upgraded" and "Newer than available version" in
    "Status", and the details' matching status sentences (Rule 25;
    Fields)
  - "Delete" when the server cannot remove the plugin's files: an
    installation whose plugins folder the web server cannot write
    (Rule 21)
- **Nothing new to test**:
  - a tick made in the Settings Wizard's "Plugins" tab showing on the
    journal's own list, and the reverse (Rule 3)
  - a plugin's other own links: "Import/Export Data" opening the
    plugin's page under Tools, "Reports" downloading a CSV file,
    "COUNTER Reports" opening its Statistics page (Rule 13)
  - a row with no link of its own, which has no arrow (Rule 13)
  - a package dropped on "Drag and drop a file here to begin upload"
    instead of chosen with "Upload File" (Fields)
  - the Editor and the Production Editor {OJS OMP}, offered the Journal
    Manager's list and boxes of scenarios 1 and 2 (Actors rows 1, 3)
- **Register carries it**:
  - A1 (the "Plugin Gallery" tab stuck on "Loading"; Rule 23; scenarios
    1 and 3 pass the tab)
  - A2 (the upload window's missing line; Rule 15; scenario 4 marks it)
  - A3 (an upgrade refused for the same or an older version, blaming
    the gallery; Rule 19)
  - A4 ("Delete" on the rows whose box cannot be pressed and on the
    theme in use, which leaves the journal with no theme chosen;
    Rule 21)
  - A5 (a failed upgrade removing the plugin; the newer release
    uploaded afterwards skipping its installation step; the log
    errors meanwhile; Rule 20)
  - A6 and A9 (a Site Administrator with no manager-level role in the
    journal, whose ticks are refused with an alert, a raw code except
    on a press; Actors row 3)
  - A7 (the Delete notice's spelling; Rule 21; scenario 5 marks it)
  - A8 (the theme in use unticked, and the pages that theme replaced;
    Rule 12)
  - A10 (a file that is not a ".tar.gz" archive, refused in the
    server's own words; Rule 17)
  - A11 (an upgrade step limited to the plugin's own earlier versions,
    skipped, and one limited to the application's versions, run;
    Rule 18)
  - A12 (an installation whose own database step fails, reported
    installed; the other plugins' steps run again; Rule 16)
  - A13 (a theme's failed installation: the notice's raw markup and
    database details, and the same package refused again; Rule 16)
  - A14 (an upgrade that runs the replaced version's installation step,
    so the new release's database change is not made; Rules 18, 18c)
  - A15 (the replaced version's description on the row right after an
    upgrade; Rule 18; Side effects bullet 2)
  - A16 (an upgraded theme's public pages keeping the replaced
    version's styles until the template cache is deleted or the theme
    saved; Rule 18a; Side effects bullet 2)
  - A17 (the command-line tool stopping with a PHP fatal error on
    plugins that ship with the applications; Rule 18b)
  - A18 (an installation upgraded from 3.4 logging an error on every
    page for a plugin this version no longer ships, and on a journal
    two more at the routine tasks, one of them after an upgrade from
    3.5 as well; Rule 21)
  - A19 (one gallery entry with no release notes leaving the whole
    gallery on "Loading"; Rule 23)
  - A20 (a gallery plugin whose maintainer has no email address
    opening an "Error" window instead of its details; Rule 25a)
  - A21 (a gallery plugin named with "&" heading its details window
    with `&amp;`; Fields)
  - A22 (a theme with its own translations deleted while the routine
    tasks run, failing a task with errors in the server's log; Rule 21;
    Settings bullet 5)
  - A23 (an upgrade step failing with a PHP error: no notice, the
    window left spinning, the plugin removed; the gallery's second
    "Upgrade" then succeeding; Rules 18c, 20)
- **No seed**:
  - installing or upgrading from the Plugin Gallery, since the test
    installs cannot download a package from PKP's site (Actors row 10;
    Rule 26)
  - the install policy "gallery_only", a line of the configuration file
    every test shares (Settings bullet 1)
  - the install policy "upgrade_only", the same (Settings bullet 1)
  - the install policy "off", or an unknown value, the same (Settings
    bullet 1)
  - another gallery source, the same (Settings bullet 2)
  - audit logging on, the same, and no screen shows the log (Side
    effects bullet 3)
  - the site's "Plugins" tab on an installation hosting no journal,
    since the seeded journal cannot be removed (Actors row 2; Rule 2)
- **Owned by another feature**:
  - the Section Editor and every other role refused at the Settings
    pages (Actors row 1;
    *[Journal identity & about pages](U07-journal-identity-and-about-pages.md)*,
    scenario 2)
  - "Permit changes to Settings" unticked {OJS OMP} (Settings bullet 4;
    *[Journal identity & about pages](U07-journal-identity-and-about-pages.md)*,
    scenario 11)
  - an installation with one journal, whose Site Settings have no
    "Plugins" tab (Settings bullet 3; *[Site settings](U60-site-settings.md)*)
  - a reload after pressing an inner tab, which opens the page's first
    tab (Rules 1–3; *Journal identity & about pages*, its
    [A7](U07-journal-identity-and-about-pages.md#a7); *Site settings*,
    its [A7](U60-site-settings.md#a7); *Hosted journals*)
  - a plugin that serves only journals, ticked on the site's list
    (Rule 14; *[Custom pages & blocks](U09-custom-pages-and-blocks.md)*,
    its [A8](U09-custom-pages-and-blocks.md#a8))

## Findings register

Verdicts are the author's judgment (claude, 2026-09-27), unreviewed
unless an entry notes otherwise; the team settles them on spec review.

| ID | Finding (one line, symptom) | Bug? | Impact | Review |
|----|------------------------------|------|--------|--------|
| [A1](#a1) | The "Plugin Gallery" tab stays on "Loading" forever when the server cannot reach PKP's website | 🐞 | low · crash: server | issues (claude), 2026-10-02 — re-verified |
| [A2](#a2) | "Upload A New Plugin" window never says which kind of file to choose | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A3](#a3) | Plugins: "Upgrade" with the installed or an older version blames "the version available in the gallery" | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A5](#a5) | Plugins: an upgrade whose database step fails deletes the plugin, old version included, from every journal | 🐞 | medium | issues (claude), 2026-10-02 — re-verified |
| [A7](#a7) | Deleting a plugin: the notice that confirms it reads "successfuly deleted" | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A9](#a9) | A refused tick or untick is explained by a raw code, and "Disable" stays open with its spinner | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A10](#a10) | Uploading a file that is not a plugin package shows PHP's archive error with a server path | 🐞 | low | issues (claude), 2026-10-02 — re-verified |
| [A11](#a11) | Plugins: "Upgrade" skips an upgrade step the plugin limits to its own earlier versions, and still reports success | 🐞 | low | issues (claude), 2026-10-27 — re-verified |
| [A12](#a12) | Plugins: a plugin whose own database step fails is reported "Successfully installed" and kept as installed | 🐞 | medium | issues (claude), 2026-11-05 — re-verified |
| [A13](#a13) | Plugins: a failed plugin installation's notice shows raw markup and database details, and the same package then fails with "already exists" | 🐞 | low | issues (claude), 2026-11-05 — re-verified |
| [A14](#a14) | Plugins: "Upgrade" runs the replaced version's installation step, so the database change a new release adds is not made | 🐞 | medium | issues (claude), 2026-11-23 — re-verified |
| [A16](#a16) | Plugins: after a theme's "Upgrade", the public pages keep the replaced version's styles | 🐞 | medium | issues (claude), 2026-12-01 — re-verified |
| [A17](#a17) | Server administrator: the command-line plugin installer stops with a PHP fatal error on plugins that ship with the application | 🐞 | low · crash: server | issues (claude), 2026-12-01 — re-verified |
| [A19](#a19) | One gallery entry with no release notes leaves the whole "Plugin Gallery" on "Loading" | 🐞 | low · crash: server | — |
| [A20](#a20) | A gallery plugin whose maintainer has no email address opens an "Error" window instead of its details | 🐞 | low · crash: server | — |
| [A21](#a21) | A gallery plugin named with "&" heads its details window with `&amp;` | 🐞 | low | — |
| [A22](#a22) | Deleting a theme with its own translations, as the routine tasks run, fails a task with errors in the server's log | 🐞 | low | — |
| [A23](#a23) | Plugins: an upgrade that stops on a PHP error leaves its window spinning, and nothing says the plugin is gone | 🐞 | medium · crash: server | issues (claude), 2026-12-24 — re-verified |
| [A4](#a4) | "Delete" is offered on plugins nobody can switch off, and on the theme in use | ❓ | minor | — |
| [A6](#a6) | A Site Administrator with no manager role in a journal cannot switch its plugins | ❓ | minor | — |
| [A8](#a8) | The theme a journal uses can be switched off | ❓ | user-visible · crash: server | — |
| [A15](#a15) | Plugins: right after "Successfully upgraded", the row still shows the replaced version's description | ❓ | minor | — |
| [OMP1](#omp1) | A press's list shows site-wide plugins to the Site Administrator only on a one-press installation | ✅ | invisible | — |
| [OMP2](#omp2) | A press lists the category headings in another order | ✅ | invisible | — |

### All apps

<a id="a1"></a>
**A1 — The "Plugin Gallery" tab stays on "Loading" forever when the server cannot reach PKP's website** · 🐞 · low · crash: server.
A journal manager or the site administrator opens "Plugins" and
presses "Plugin Gallery". When the server cannot connect to PKP's
website, the application fails on the server. The tab shows "Loading"
with a spinner that never ends, and no list or message. They expect an
empty list or a message that PKP's site cannot be reached.
"Installed Plugins" works as usual, and plugins can still be installed
from a downloaded package. But nobody is told that the gallery cannot be
reached, so the user may keep waiting or reloading. Settings › Website,
Site Settings and the Settings Wizard request the gallery's list as they
load, even when nobody presses "Plugin Gallery", so the server fails and
logs an error on every opening of these pages.
Every installation without outbound access to PKP's site meets it. During
an outage of PKP's site, an installation that normally reaches it meets
it too, once its cached copy of the list (kept for a day) has expired.
Basis: probe, 2026-10-02. <sup>f-a1</sup>

<a id="a2"></a>
**A2 — "Upload A New Plugin" window never says which kind of file to choose** · 🐞 · low.
The "Upload A New Plugin" window should open with "This form allows you
to upload and install a new plugin.  Please ensure the plugin is
compressed as a .tar.gz file.", as "Upgrade Plugin" opens with its own
line. Instead it shows the file field alone, so nothing tells the
administrator which kind of file to choose.
The plugin still installs when the right file is chosen. An administrator
who picks another kind of file only learns it was wrong from the refusal
after "Save".
Basis: probe, 2026-10-02. <sup>f-a2</sup>

<a id="a3"></a>
**A3 — Plugins: "Upgrade" with the installed or an older version blames "the version available in the gallery"** · 🐞 · low.
A Site Administrator who uploads, under a plugin's "Upgrade", the
version already installed or an older one is refused with "Plugin
already installed, and is newer than the version available in the
gallery." The sentence is wrong twice. It names a gallery, though the
file was uploaded from the computer. And at the same version, the
installed plugin is not newer.
The refusal itself is right: nothing changes, and only the reason
misleads.
Basis: probe, 2026-10-02. <sup>f-a3</sup>

<a id="a4"></a>
**A4 — "Delete" on plugins nobody can switch off** · ❓ · minor.
The Site Administrator is offered "Delete" on every row, including the
rows whose box cannot be pressed ("TinyMCE Plugin", "Usage event", the
metadata and OAI formats) and the theme a journal uses; one "OK" removes
the plugin's files for the whole installation. A journal whose theme,
one other than "Default Theme", is deleted (unticked first, Rule 12) is
left with no working theme: its public pages show unstyled, and
Settings › Website › "Appearance" › "Theme" offers "Default Theme" with
nothing selected until a Journal Manager chooses it there and presses
"Save". The pages that theme had replaced with its own, and every public
page when it replaced the page header, come up empty instead
([A8](#a8)). <sup>q5</sup>
Question: should "Delete" be offered on a plugin the application needs, or on a theme in use? Lean (a product call no screen settles): no; hide it on the rows of Rule 10 and refuse it for a theme any journal or the site uses, since the list itself marks those plugins as not optional.
Basis: probe, 2026-10-23. <sup>f-a4</sup>

<a id="a5"></a>
**A5 — Plugins: an upgrade whose database step fails deletes the plugin, old version included, from every journal** · 🐞 · medium.
When a Site Administrator upgrades a plugin and the new version's own
upgrade step fails (a database change that does not fit the install),
the notice says "Upgrade failed." but does not say that the plugin is
gone. The old version's files are deleted along with the new ones, and
the plugin leaves every journal's plugin list at once and stops working
everywhere. A step that fails with a PHP error removes the plugin the
same way, with no notice at all ([A23](#a23)).
The installation still records the old version as installed and
enabled. Uploading that same old version through "Upload A New Plugin"
brings the plugin back, for an administrator who still has its
package. Uploading the newer release instead also reports
"Successfully installed version {version}" and records it. But when
the plugin was ticked in the journal where the upload is made and the
package holds no "index.php" file (many current plugins ship without
one),
the release's installation step does not run, so what it adds to the
database is missing; unticked there, or with an "index.php", the step
runs. The row then shows the new version in both cases; only the table
the release's step adds tells them apart, a by-hand read the footnote
gives. <sup>x</sup>
Until the plugin is back, every page opens as usual, and neither a
screen nor the server's log says that the plugin's files are missing.
<sup>x</sup> <sup>q16</sup>
Basis: probe, 2026-10-02. <sup>f-a5</sup>

<a id="a6"></a>
**A6 — Without a manager role, the Site Administrator cannot switch a journal's plugins** · ❓ · minor.
The Settings Wizard is the Site Administrator's way into any journal's
plugins, and a Site Administrator is offered every row there; but one
who holds no manager-level role in that journal is refused when ticking
or unticking the journal's own plugins ([A9](#a9)), and the rows'
arrows offer "Delete" and "Upgrade" but none of the plugin's own links,
such as "Settings". On a journal, Settings › Website also opens by its
address, with the same refused boxes; on a press and a preprint server
it answers the access-denied page (Journal identity & about pages,
[A1](U07-journal-identity-and-about-pages.md#a1)). The test installs
enrol the Site Administrator as a manager in every journal; an
installation that does not meets this at once.
Question: should a Site Administrator act on a journal's plugins
without a role there? Lean: yes, as the wizard's other tabs let them;
otherwise the rows should not offer the box.
Basis: probe. <sup>f-a6</sup>

<a id="a7"></a>
**A7 — Deleting a plugin: the notice that confirms it reads "successfuly deleted"** · 🐞 · low.
After a Site Administrator deletes a plugin from a "Plugins" list
("Delete", then "OK"), the notice that confirms it reads
`Plugin "<name>" successfuly deleted`, with "successfully" misspelt.
The plugin is deleted as asked: nothing is lost, only the wording. Only
the English text is misspelt.
Basis: probe, 2026-10-02. <sup>f-a7</sup>

<a id="a8"></a>
**A8 — The theme in use can be switched off** · ❓ · user-visible · crash: server.
The list accepts unticking the theme a journal uses, with the ordinary
"Disable" window and the notice "The plugin "{plugin name}" has been
disabled."; the journal's public pages then show with no styling.
Settings › Website › "Appearance" › "Theme" then has nothing chosen and
offers only the other ticked themes, and "Save" there fails until one is
chosen ([A26](U10-appearance-and-theming.md#a26) of Appearance &
theming).
Where the unticked theme had replaced a page with its own, the server
fails on that page, and on every public page when it replaced the page
header: from the untick on, and still after the theme is deleted
([A4](#a4)), every visitor, signed in or not, gets an empty page there.
Ticking the theme again ends it. So does a Journal Manager's "Save" of
another theme in "Appearance" › "Theme". The Site Administrator's
Administration › "Delete Template Cache"
(*[System administration & jobs](U61-system-administration.md)*,
Rule 11) brings the pages back with no styling. <sup>q5</sup>
Question: should the list refuse to disable the theme in use? Lean (a product call no screen settles): yes; refuse with a line pointing to Settings › Website › "Appearance" › "Theme", where another theme is chosen first.
Basis: probe, 2026-10-23. <sup>f-a8</sup>

<a id="a9"></a>
**A9 — A refused tick or untick is explained by a raw code, and "Disable" stays open with its spinner** · 🐞 · low.
A Site Administrator with no manager-level role in a journal who ticks
or unticks one of its plugins (A6) is refused, as the rule says, but
the browser's alert reads "##user.authorization.pluginLevel##" on a
journal and a preprint server instead of a reason; a press says "You
do not have sufficient privileges to manage this plugin.". After a
refused untick and the alert closed, the "Disable" window stays open
with a spinner that never stops and its "OK" and "Cancel" greyed out;
only Escape closes it. After a reload both boxes are as before.
Expected: the refusal in words, and the window closed.
Basis: probe, 2026-10-02. <sup>f-a9</sup> <sup>q17</sup>

<a id="a10"></a>
**A10 — Uploading a file that is not a plugin package shows PHP's archive error with a server path** · 🐞 · low.
When the Site Administrator uploads a file that is not a plugin package
through "Upload A New Plugin", the upload should be refused with a
sentence saying the file is not a plugin package. Instead the notice is
a message from the server's archive handling that names the full path
of the uploaded file on the server, such as "Cannot create phar
'/home/e2e/pkp-e2e/checkouts/files/ojs-test-ds4/temp/txtCwku8e', file
extension (or combination) not recognised or the directory does not
exist".
Nothing is installed, but the message does not tell the administrator
what was wrong with the file or what to upload instead.
Basis: probe, 2026-10-02. <sup>f-a10</sup>

<a id="a11"></a>
**A11 — Plugins: "Upgrade" skips an upgrade step the plugin limits to its own earlier versions, and still reports success** · 🐞 · low.
A plugin's new version can limit a step of its upgrade to sites coming
from certain plugin versions, such as a database change meant only for
sites still on the plugin's 1.0.0.x. When the Site Administrator
upgrades the plugin with its row's "Upgrade", that limit is compared
with the application's version instead of the plugin version being
replaced. Upgrading 1.0.0.0 to 1.0.1.0 skips a step limited to
1.0.0.0–1.0.0.9. It also runs a step the plugin limited to its own 3.0
and later, because the application (3.5) falls in that range.
The notice still reads "Successfully upgraded to version 1.0.1.0".
Nothing tells the administrator; only what the step should have left in
the database shows it.
This is the fault `pkp/pkp-lib#9545` reported in 2023, closed without a
fix because the team preferred to replace `upgrade.xml` later.
Basis: probe, 2026-10-27. <sup>f-a11</sup>

<a id="a12"></a>
**A12 — Plugins: a plugin whose own database step fails is reported "Successfully installed" and kept as installed** · 🐞 · medium.
A plugin can carry an install migration that creates its database
tables. When the Site Administrator installs such a plugin with
"Upload A New Plugin" (or the Plugin Gallery's "Install") and the
migration fails partway, the notice still reads "Successfully
installed version 1.0.0.0". The plugin is listed and recorded as
installed, and the tables the migration created before failing stay.
Nothing reaches the server's log, so nobody learns the plugin is half
set up until it fails in use.

This holds for generic plugins and themes on a press, and for most
other plugin types. A failing plugin of a type the application loads
after its import/export plugins (themes, report and payment plugins on
a journal or a preprint server) is reported as failed instead; that
notice has faults of its own
([U62-A13](https://github.com/pkp/e2e/blob/main/docs/issues/U62-A13-plugin-install-failure-notice-raw-markup-blocks-retry.md)).

Each installation also runs the install migration of every plugin
already installed, and hides their failures the same way. With the
plugins that ship with the applications this does no harm today:
"Static Pages Plugin" fails at its first statement and writes nothing.
A plugin whose migration adds rows would add them again on every
installation of another plugin.

The fix has two parts: an installation runs only the installed
plugin's own steps, and a failed step makes it fail.
Basis: probe, 2026-11-05. <sup>f-a12</sup>

<a id="a13"></a>
**A13 — Plugins: a failed plugin installation's notice shows raw markup and database details, and the same package then fails with "already exists"** · 🐞 · low.
A plugin can carry an install migration that creates its database
tables. When that migration fails during "Upload A New Plugin" and the
failure is reported, the error notice reads "Installation failed. DB:
An exception was thrown when executing the migration class
`<tt>`…`</tt>`. The exception was …". The tags `<tt>` and `</tt>` show
as text around the plugin's internal class name. The rest is the
database driver's own message, with the database host, the database
name and the statement that failed. Only the Site Administrator can
upload plugins, so only they see it.

The plugin's files are removed, but the tables its migration created
before failing stay. Uploading the same package again then fails with
"… already exists". It keeps failing, even with a corrected release of
the plugin, until someone with access to the database drops those
tables.

Today only a failing theme on a journal or a preprint server is
reported; every other failed installation, OMP's themes included, is
reported as a success
([U62-A12](https://github.com/pkp/e2e/blob/main/docs/issues/U62-A12-plugin-install-step-fails-reported-installed.md)).
OMP has the same code, so once that report is fixed every failed
installation on all three apps meets this notice and this dead end.
The fix proposed here clears the notice's markup and connection
details, and removes the leftover tables on PostgreSQL, not on MySQL.
Basis: probe, 2026-11-05. <sup>f-a13</sup>

<a id="a14"></a>
**A14 — Plugins: "Upgrade" runs the replaced version's installation step, so the database change a new release adds is not made** · 🐞 · medium.
A plugin can carry an installation step of its own that sets up its
tables in the database. A Site Administrator upgrades such a plugin
with its row's "Upgrade" (or the Plugin Gallery's "Upgrade", when the
plugin is ticked in the journal the gallery is opened from), and the
new release adds a database change to that step, such as one more
table. The upgrade runs the step as the version being replaced wrote
it, so the change is not made, and the notice still reads
"Successfully upgraded to version 1.0.1.0". An upgrade step of the new
release that uses what the release added to that step fails instead,
with a PHP error: no notice shows and the plugin is removed
([A23](#a23), [A5](#a5)).

Nothing on screen shows it, and the new release then runs on a
database without its change until another plugin is installed.

It happens when the new release changes that step and ships an
upgrade file (`upgrade.xml`), which is how a plugin asks "Upgrade" to
run its database steps. PKP's own PN plugin works this way, with its
data repairs inside its installation step. The next PN release that
adds a repair would be the first PN upgrade to skip one.
Since: 2020-05-12 (pkp/pkp-lib#2493) · Basis: probe + walk, 2026-11-23. <sup>f-a14</sup>

<a id="a15"></a>
**A15 — Plugins: right after "Successfully upgraded", the row still shows the replaced version's description** · ❓ · minor.
After "Save" in "Upgrade Plugin", the notice reads "Successfully
upgraded to version {version}", but the plugin's row in the list
usually still shows the description of the version replaced (in one
read of many, on a press, it already showed the new one). A reload a
few seconds later shows the new version's; a reload within about two seconds can
still show the old one. On the test installs, PHP keeps compiled copies
of the application's code and checks them for changes at most every
two seconds, and the application does not clear those copies when it
replaces a plugin's files. On a server set never to check, the replaced
version's code would keep running until PHP restarts; that is read from
the configuration and the code, not seen.
Question: should an upgrade clear PHP's compiled copies of the files it
replaces? Lean: no; it is an effect of the server's setup, not a rule
of the application: on the test installs the delay is the two-second
check, and it would matter only on a server that never checks, which
has not been driven.
Basis: probe, 2026-11-23. <sup>f-a15</sup> <sup>q18</sup>

<a id="a16"></a>
**A16 — Plugins: after a theme's "Upgrade", the public pages keep the replaced version's styles** · 🐞 · medium.
A Site Administrator upgrades a theme that a journal uses with its
row's "Upgrade" and gets "Successfully upgraded to version 1.0.1.0",
so the journal's public pages should show the new version's styles at
their next load. Instead every public page of the journal (the home
page, About, an article and the rest) keeps the replaced version's
styles for every reader, and nothing on screen says so.
It happens with styles a theme builds from ".less" files. "Default
Theme" and PKP's own themes in the Plugin Gallery (Classic, Health
Sciences, Immersion, Pragma, Bootstrap 3) build their main stylesheet
that way.
Basis: probe, 2026-12-01. <sup>f-a16</sup>

<a id="a17"></a>
**A17 — Server administrator: the command-line plugin installer stops with a PHP fatal error on plugins that ship with the application** · 🐞 · low · crash: server.
A server administrator runs the command-line tool
`lib/pkp/tools/installPluginVersion.php` on a plugin's "version.xml"
to install a version put in place by hand. On a plugin whose
"version.xml" names no class and whose folder has no "index.php" file,
the tool records the version and then fails before the plugin's
installation step, printing a PHP fatal error ("Class … not found")
and ending with an error status.
"Dublin Core 1.1 metadata" fails this way in every app, and "Crossref
Manager Plugin" on a preprint server. Read from their files, a journal's "Usage event" and "Review Report" and a press's
"Monograph Report" and "Review Report" fail the same way. The Plugins
lists load these plugins without trouble. An administrator who updates
one of them by hand cannot finish the update with the tool.
Basis: probe, 2026-12-01. <sup>f-a17</sup> <sup>q6</sup>

<a id="a19"></a>
**A19 — One gallery entry with no release notes leaves the whole "Plugin Gallery" on "Loading"** · 🐞 · low · crash: server.
When one plugin's release for this version in the gallery's list has
no release notes, the application fails on the server as it reads the
list. The "Plugin Gallery" tab shows "Loading" with a spinner that
never ends, and no list or message, on Settings › Website (for the
Journal Manager and the Site Administrator alike) and on Site
Settings, at every opening. Expected: the gallery lists every plugin,
that one with no notes in its details. The same list with the notes
in place shows every plugin. PKP's own list always carries the notes,
so only a malformed entry, in PKP's list or in another gallery source
(Settings bullet 2), reaches it, but one such entry costs the whole
gallery.
Basis: probe, 2026-12-07. <sup>f-a19</sup>

<a id="a20"></a>
**A20 — A gallery plugin whose maintainer has no email address opens an "Error" window instead of its details** · 🐞 · low · crash: server.
When a plugin's maintainer has no email address in the gallery's
list, the "Plugin Gallery" tab lists the plugin as usual, but pressing
its name makes the application fail on the server: a window headed
"Error" reads "An unexpected error has occurred. Please reload the
page and try again." with "OK", and the details never open, for the
Site Administrator and the Journal Manager alike. Expected: the
details, with the maintainer's name as plain text. Read from the code,
a maintainer with no institution does the same. PKP's own list gives
every maintainer both, so only an entry of another shape, in PKP's
list or in another gallery source (Settings bullet 2), meets it; that
plugin's details, and its "Install" or "Upgrade", are then out of
reach. It broke when the code was tidied up in 2024: a regression,
not a choice. Seen
on a journal; a press and a preprint server open the details with the
same code (read from their files, not driven).
Since: 2024-06-27 (3.5.0 and later) · Basis: test run, 2026-12-08. <sup>f-a20</sup> <sup>q12</sup>

<a id="a21"></a>
**A21 — A gallery plugin named with "&" heads its details window with `&amp;`** · 🐞 · low.
When a plugin's name in the gallery's list holds "&", such as "Tools
& Tricks Plugin", the "Plugin Gallery" tab lists the name as written,
but the details window that pressing it opens is headed "Tools
`&amp;` Tricks Plugin", on Settings › Website and on Site Settings,
for every role that opens the gallery. A screen reader announces the
window by that heading too. Expected: the heading reads the name as
the list does. The rest of the window (the maintainer, the release
notes, the installation instructions) shows "&" as written, so only
the heading is wrong.
Basis: probe, 2026-12-14. <sup>f-a21</sup> <sup>q12</sup>

<a id="a22"></a>
**A22 — Deleting a theme with its own translations, as the routine tasks run, fails a task with errors in the server's log** · 🐞 · low.
With the built-in task runner on (the install default), the Site
Administrator deletes a theme that ships its own translations, and
that "OK" happens to be the page load that runs the due routine
tasks, which comes at most once a minute. The screen shows the usual
notice and the theme is gone, but the server's log receives warnings
that the deleted theme's translation file cannot be read, an error
that "Default Theme" failed while the themes loaded, and an error
from a routine task of that run, which fails. Expected: the deletion
leaves the routine tasks to run as usual and the log clean. The next
page load logs nothing; a deletion that does not run the tasks, and
one of a theme without its own translations, log nothing. Only a
server administrator reading the log meets it.
Basis: probe, 2026-12-14. <sup>f-a22</sup> <sup>q10</sup>

<a id="a23"></a>
**A23 — Plugins: an upgrade that stops on a PHP error leaves its window spinning, and nothing says the plugin is gone** · 🐞 · medium · crash: server.
When a Site Administrator upgrades a plugin and the new version's own
upgrade step stops on a PHP error (it calls code that does not exist,
for example), the application fails on the server and the screen says
nothing. The "Upgrade Plugin" window, or the Plugin Gallery's
confirmation window (its "OK" and "Cancel" greyed out), stays open with
its spinner turning. <sup>q8</sup> When the step fails on a database
error, the window closes with the notice "Upgrade
failed." and the reason.

By then the plugin's files are already deleted, which is a separate
fault, so the plugin has stopped working on every journal. Its row stays
in the list until the page is reloaded. Uploading the version that was
installed brings the plugin back, for an administrator who still has its
package. The deleted files are [A5](#a5).
Basis: probe, 2026-12-24. <sup>f-a23</sup>

### OMP

<a id="omp1"></a>
**OMP1 — Site-wide plugins in a press's list only on a one-press installation** · ✅ · invisible.
On a press, the Site Administrator's list shows the site-wide plugins
("Usage event") only while the installation hosts one press; with two
or more presses they are left out. A journal's and a preprint server's
list always show them to the Site Administrator. The row cannot be
changed in any case (Rule 10), so nothing is lost.
Basis: probe. <sup>f-omp1</sup>

<a id="omp2"></a>
**OMP2 — Category headings in another order** · ✅ · invisible.
A press lists "Public Identifier Plugins" second and "Theme Plugins"
sixth (Fields); a journal and a preprint server keep the order of their
own application.
Basis: probe. <sup>f-omp2</sup>

### Retired

<a id="a18"></a>
**A18 — After an upgrade from 3.4, every page writes an error to the server's log for a plugin the application no longer ships** · ✅ · retired. Not on this version.

<a id="ojs1"></a>
**OJS1 — With its theme switched off, a journal's home page comes up blank for every visitor** · ✅ · retired. Not on this version.

---

<a id="footnotes"></a>
## Footnotes — mechanism & evidence

Code in these notes is read on `stable-3_5_0` on 2027-01-02: OJS
`1838d13871`, OMP `079b6c4f8` and OPS `807f78b9f5`, each with lib/pkp
`8b5600c3fc`; lib/ui-library `0f33b2fc` (OJS, OMP) and `71c96fb7` (OPS).
A probe or test run dated before 2027-01-02 was made on the apps'
development line, unless its note names `stable-3_5_0` (or "3.5"); it is
kept where the code it passed through reads the same here. The walks for
the issue reports cited under the findings were made on `stable-3_5_0`
too, at the commits each report names. The notes q1 to q18 are the open
questions of this version. The journal list is
`APP\controllers\grid\settings\plugins\SettingsPluginGridHandler`, the
site list `PKP\controllers\grid\admin\plugins\AdminPluginGridHandler`,
both on `PKP\controllers\grid\plugins\PluginGridHandler`; the gallery is
`PKP\controllers\grid\plugins\PluginGalleryGridHandler` on both.
Subclass chain (multi-app rule 8): OJS and OPS `SettingsPluginGridHandler`
are byte-identical; OMP's differs only by the one-press test (OMP1).
`AdminPluginGridHandler`, `PluginGridHandler`, `PluginGridRow`,
`PluginGridCellProvider`, the gallery classes, `UploadPluginForm` and
`PluginHelper` live in lib/pkp alone.

<a id="fn-a"></a>
**a** — Roles. `SettingsPluginGridHandler::__construct()` assigns
`[ROLE_ID_SITE_ADMIN, ROLE_ID_MANAGER]` to `manage` plus the parent's
`enable`, `disable`, `manage`, `fetchGrid`, `fetchCategory`, `fetchRow`;
`PluginGridHandler::__construct()` gives `uploadPlugin`, `upgradePlugin`,
`deletePlugin`, `saveUploadPlugin`, `uploadPluginFile` to
`ROLE_ID_SITE_ADMIN` alone. `SettingsPluginGridHandler::authorize()`
adds `CanAccessSettingsPolicy` (a site admin group, or a manager group
with `permitSettings`) and, for a request naming a plugin,
`PluginAccessPolicy`: `enable`/`disable`/`manage` in
`ACCESS_MODE_MANAGE`, where a manager passes only for a plugin that is
not site-wide and a site admin only for a site-wide one
(`PluginLevelRequiredPolicy`), the two combined permit-overrides; every
other op in `ACCESS_MODE_ADMIN`, site admin only.
`UserRolesRequiredPolicy` collects the user's groups of the context and
of the site, so inside a journal the Site Administrator carries both
roles. `AdminPluginGridHandler` assigns `ROLE_ID_SITE_ADMIN` alone; a
request with a `verb` is `ACCESS_MODE_MANAGE` (site-wide plugins only),
`enable`/`disable` are `ACCESS_MODE_ADMIN` (any plugin).
`PluginGridRow::_canEdit()` gives a plugin's own links
(`Plugin::getActions()`) to `ROLE_ID_SITE_ADMIN` on a site-wide plugin
and to `ROLE_ID_MANAGER` on any other; "Delete" and "Upgrade" are added
when the user roles hold `ROLE_ID_SITE_ADMIN`, and
`PluginGridHandler::initialize()` adds "Upload A New Plugin" under the
same condition; no line of the configuration file enters (fn-q).
`PluginGalleryGridHandler` assigns `fetchGrid`, `fetchRow`, `viewPlugin`
to manager and site admin, `installPlugin`, `upgradePlugin` to site
admin, behind `CanAccessSettingsPolicy`. Seen 2026-09-24 in passing on
the three apps, during the Custom pages & blocks claim check: the Site
Administrator's rows carry "Delete" and "Upgrade", a Journal Manager's
do not. Scratch contexts enrol the Site Administrator as a manager
(`ContextFactory`; seed-facts). Live-probed 2026-09-27 (Actors rows
1–8; three apps, a scratch journal holding every permission level):
the Journal Manager, the Editor and the Production Editor (OJS, OMP) and
the Site Administrator open Settings › Website › "Plugins"; the Section
Editor, the assistant-level roles, the Reviewer, the Author and the
Reader land on `user/authorizationDenied`; only the Site
Administrator's rows carry "Delete" and "Upgrade", on the journal
lists, the site's list and the wizard's, and only their list header
"Upload A New Plugin". Settings bullet 4, live-probed the same day: an
Editor whose role has "Permit changes to Settings" unticked got the
access-denied page at Settings › Website (OJS, OMP). The Journal
Manager's own row and its box are those
[Journal identity & about pages](U07-journal-identity-and-about-pages.md)
records for this version (its Settings bullet 1): q15.

<a id="fn-b"></a>
**b** — Where the lists are. `lib/pkp/templates/management/website.tpl`,
tab `plugins` with `installedPlugins` (`SettingsPluginGridHandler`
`fetchGrid`) and `pluginGallery` (`PluginGalleryGridHandler`
`fetchGrid`), both with no condition, each through
`{load_url_in_div}`, which requests on page load.
`lib/pkp/templates/admin/settings.tpl` tab `plugins`
(`installedPlugins` → `AdminPluginGridHandler`, `pluginGallery` →
`PluginGalleryGridHandler`) inside
`{if $componentAvailability['sitePlugins']}`;
`AdminHandler::siteSettingsAvailability()` sets `sitePlugins` to
`getCount() !== 1`. `lib/pkp/templates/admin/contextSettings.tpl` tab
`plugins` with `installed` and `gallery`, both built with
`context=$editContext->getPath()`. Labels: `common.plugins` "Plugins",
`manager.plugins.installed` "Installed Plugins",
`manager.plugins.pluginGallery` "Plugin Gallery". Seed-facts: a fleet
with `publicknowledge` alone shows no site "Plugins" tab. Live-probed
2026-09-27 (Rules 1–3; three apps): both `fetch-grid` requests go out
before the "Plugins" tab is pressed; with one context Site Settings
shows "Site Setup" alone, with several it adds "Appearance",
"Announcements" and "Plugins" (on this version as
[Site settings](U60-site-settings.md#site-settings-tabs), Rules 1–2,
records them; q2). Pressing an inner tab writes
`#installedPlugins` / `#pluginGallery` (wizard `#installed` /
`#gallery`); a reload or a typed copy of that address opened the first
tab, `#plugins` reopened "Installed Plugins" (Website and Site
Settings), `#plugins/pluginGallery` the gallery tab. On Site Settings a
reload after "Plugin Gallery" (address `#pluginGallery`) opened "Site
Setup". The wizard's top tabs read "Journal Settings" / "Setup" (OMP) /
"Server Settings" (OPS), then "Plugins"; a tick made in the wizard
showed on the journal's Website list, and the reverse.

<a id="fn-c"></a>
**c** — The list. `PluginGridHandler::loadData()` returns
`PluginRegistry::getCategories()` (the app's
`Application::getPluginCategories()`: OJS and OPS `metadata, blocks,
gateways, generic, importexport, oaiMetadataFormats, paymethod, pubIds,
reports, themes`; OMP `metadata, pubIds, blocks, generic, gateways,
themes, importexport, oaiMetadataFormats, paymethod, reports`);
`loadCategoryData()` loads each category, leaves out
`getHideManagement()` plugins, `ksort`s by the plugin's registry name,
and inserts a version row for a plugin found on disk without one.
`PluginCategoryGridRow::getCategoryLabel()` →
`plugins.categories.<category>` ("Metadata Plugins", "Block Plugins",
"Gateway Plugins", "Generic Plugins", "Import/Export Plugins", "OAI
Metadata Format Plugins", "Payment Plugins", "Public Identifier
Plugins", "Report Plugins", "Theme Plugins"); an empty category shows
`grid.noItems` "No Items".
Columns `common.name` "Name", `common.description` "Description"
(HTML), `common.enabled` "Enabled"; title `common.plugins`. OPS has no
`plugins/paymethod`, `plugins/pubIds` or `plugins/reports` folder, and
no app ships a plugin under `plugins/gateways`; seed-facts records the
OPS "Public Identifier Plugins" heading with no rows (2026-09-24).
Live-probed 2026-09-27 (Rules 4, 5; three apps, journal and site
lists): the empty headings as Rule 4 lists them. The heading row's
bold label and number come from `grid.tpl` (`pkp_grid_category` on a
`CategoryGridHandler`) and `gridRow.tpl` (`category` on a
`GridCategoryRow`; `category_items_number` "({n})" after the cell where
the column has `showTotalItemsNumber`, which `PluginGridHandler` sets on
"Name"; `getCategoryItemsCount()` counts the category's rows after the
filter). Both templates test with `is_a()` on the short names
`CategoryGridHandler` and `GridCategoryRow`, class aliases that each
class file declares only while `PKP_STRICT_MODE` is false, which
`[general] strict` sets (Settings bullet 1; read from the code: q14).
The Site Administrator's journal list and the site's list name the same
plugins (OMP's site list adds "Usage event", OMP1). Seen on
`stable-3_5_0` 2027-01-01 in the Settings Wizard, during the Hosted
journals claim check
(`lines/stable-3_5_0/shared/playwright/checks/U59-stable-3_5_0/K3/k3.js`,
two runs): 47 rows on OJS, 27 on OMP, 18 on OPS, the rows that the
generic Crossref and DataCite plugins register under "Import/Export
Plugins" (`PluginRegistry::register('importexport', …)`) among them.

<a id="fn-d"></a>
**d** — Site-wide plugins. `Plugin::isSitePlugin()` is false; overrides:
`PKPUsageEventPlugin::isSitePlugin()` true (display name
`plugins.generic.usageEvent.displayName` "Usage event"; `getEnabled()`
true, `getCanEnable()`/`getCanDisable()` false), and
`CustomBlockManagerPlugin::isSitePlugin()` true only when the request
has no context. `SettingsPluginGridHandler::loadCategoryData()` keeps
site-wide plugins only when the user roles hold `ROLE_ID_SITE_ADMIN`;
OMP adds `$singlePress` (`PressDAO::getAll()` yields one press) to that
test. The scenario API refuses `usageeventplugin` as site-wide
(scenarios.md `plugins`). Live-probed 2026-09-27 (Rule 6; Actors row
4): "Usage event" under "Generic Plugins", ticked and locked, in the
Site Administrator's journal lists and absent from the managers' (OJS,
OPS; OMP on a one-press install only); "Custom Block Manager" tickable
in every journal list and listed unticked on the site's.

<a id="fn-e"></a>
**e** — Search. `pluginGridFilter.tpl`: a `select` `category` (from
`renderFilter()`: `grid.plugin.allCategories` "All Categories" plus
each category label) and a `text` `pluginName`, button `common.search`
"Search". `getFilterSelectionData()`; `loadData()` narrows to the chosen
category; `loadCategoryData()` keeps plugins whose `getDisplayName()`
contains the text (`stristr`). The filter sits behind a "Search" link
(`.pkp_linkaction_search`) in the list's header. Live-probed 2026-09-27
(Rule 7): td4.

<a id="fn-f"></a>
**f** — Switching. `PluginGridCellProvider::getCellActions()` on the
`enabled` column: enabled and `getCanDisable()` → `disable` as a
`RemoteActionConfirmationModal` (text `grid.plugin.disable` "Are you
sure you want to disable this plugin?", title `common.disable`
"Disable"); disabled and `getCanEnable()` → `enable` as a plain
`AjaxAction`. `PluginGridHandler::enable()`/`disable()`:
`Plugin::setEnabled()`, then `createTrivialNotification()` with
`NOTIFICATION_TYPE_PLUGIN_ENABLED`
/ `_DISABLED`, whose messages are `common.pluginEnabled` "The plugin
"{$pluginName}" has been enabled." and `common.pluginDisabled` "The
plugin "{$pluginName}" has been disabled."; the grid refreshes the row
(`DataChangedEvent`). Live-probed 2026-09-25, OJS, during the JATS &
body text claim check: the Journal Manager and the Editor ticked and
unticked "JATS Template Plugin" with these notices and the "Disable"
window's "OK" and "Cancel". The same window and notices are recorded as
verified by Web feeds, OAI-PMH and Search-engine metadata & analytics
on the three apps. Live-probed 2026-09-27 (Rules 8, 9; three apps):
td6, td21; the Editor (OJS, OMP) ticked the same way.

<a id="fn-g"></a>
**g** — Locked boxes. `Plugin::getEnabled()` true and
`getCanEnable()`/`getCanDisable()` false for plugins not built on
`LazyLoadPlugin`: `MetadataPlugin`, `OAIMetadataFormatPlugin` (DC; OJS
also MARC, MARC21 and RFC1807, `plugins.OAIMetadata.*.displayName`; OJS
`OAIMetadataFormatPlugin_JATS` overrides),
`ImportExportPlugin`, `ReportPlugin`. `TinyMCEPlugin::getCanDisable()`
false (display name `plugins.generic.tinymce.name` "TinyMCE Plugin").
`PluginGridCellProvider::getTemplateVarsFromRowColumn()` sets
`disabled` from those; `selectStatusCell.tpl` renders
`disabled="disabled"`. OAI-PMH records DC, MARC and MARC21 as ticked and
not pressable. Live-probed 2026-09-27 (Rule 10): td5; on this version
q4.

<a id="fn-h"></a>
**h** — Per journal. `LazyLoadPlugin::getEnabled()`/`setEnabled()`
read and write the `enabled` setting for `getCurrentContextId()` (the
request's journal, or 0 on the site), or for 0 when `isSitePlugin()`.
Seed-facts: "Google Analytics Plugin" unticked on `publicknowledge`,
scratch contexts and the site's list (2026-09-24). Live-probed
2026-09-27 (Rules 5, 11): td6.

<a id="fn-i"></a>
**i** — Themes. `ThemePlugin` extends `LazyLoadPlugin` without
overriding `getCanDisable()`; `ThemePlugin::register()` initialises a
theme only when `isActive()` (the context's or site's
`themePluginPath`), and the template manager loads
`PluginRegistry::loadCategory('themes', true)`, enabled themes only.
`PluginGridHandler::disable()` checks nothing about the active theme.
Display name `plugins.themes.default.name` "Default Theme". The
application ships no front-end style sheet of its own beside the theme's.
Live-probed 2026-09-27 (Rule 12): td7. Live-probed 2026-10-23 (Rule 12;
OJS, OMP, OPS `main`, two runs each, PKP's default dataset), with a
scratch theme in use in place of "Default Theme": after the
"Disable" window's "OK" the home page answered 200 with no style sheet,
signed out and signed in; OJS's showed "Current Issue", "Vol. 1 No. 2
(2014)" and its articles, OMP's the press's header and menu, OPS's
"Latest preprints" (f-a8). Live-probed 2026-12-07 (Rule 12; OJS, OMP,
OPS `main`, two runs each, a scratch theme and "Default Theme" each
unticked): the home page, About, the issue archive (OJS), the book page
(OMP) and the preprint page (OPS) loaded no style sheet; OJS's home page
kept "Current Issue" and the article's title. The article page, and a
theme that replaced a page of the application's, on this version: q5,
f-a8.

<a id="fn-j"></a>
**j** — Row links. `PluginGridRow::initialize()` adds
`Plugin::getActions()` when `_canEdit()` (fn-a), then `delete` and
`upgrade` (`grid.action.upgrade` "Upgrade") for the Site
Administrator. `gridRow.tpl` draws the `show_extras` arrow (screen-reader
text `grid.settings` "Settings") only when the row has actions, and the
actions in a `row_controls` line under the row. Examples of a plugin's
own links: `ImportExportPlugin::getActions()` (`manager.importExport`
"Import/Export Data", to Tools), `ReportPlugin::getActions()`
(`manager.statistics.reports` "Reports", while enabled);
`CustomBlockManagerPlugin` adds "Manage Custom Blocks" while enabled.
Live-probed 2026-09-27 (Rules 13, 14; three apps): td8, td9; "Reports"
downloaded `articles-…csv`, `reviews-…csv` and `subscriptions-…csv`
(OJS) and `monographs-…csv`, `reviews-…csv` (OMP), while "COUNTER
Reports" opened `stats/reports/report?pluginName=CounterReportPlugin`,
headed "COUNTER Reports"; "Native XML Plugin"'s "Import/Export Data"
opened its page under Tools. Seen
2026-09-26, OJS, during the harness parity drive for the JATS metadata
format: the row's arrow gave "Settings", "Delete", "Upgrade" to the
Site Administrator. Custom pages & blocks records "Static Pages Plugin"
on the site's list (its A8).

<a id="fn-k"></a>
**k** — Upload. `PluginGridHandler::uploadPlugin()` →
`_showUploadPluginForm(PLUGIN_ACTION_UPLOAD)`; `upgradePlugin()` →
`PLUGIN_ACTION_UPGRADE`; modal titles `manager.plugins.upload` "Upload
A New Plugin" and `manager.plugins.upgrade` "Upgrade Plugin".
`uploadPluginForm.tpl` prints `manager.plugins.uploadDescription` only
when `$function == 'install'` and `manager.plugins.upgradeDescription`
when `'upgrade'`; the constants are `'upload'` and `'upgrade'`. Field
`manager.plugins.uploadPluginDir` "Select plugin file" (required), the
`fileUploadContainer.tpl` widget (`common.upload.dragFile`,
`common.upload.addFile` "Upload File", `common.upload.changeFile`
"Change File"), `common.save`, `common.requiredField`.
`uploadPluginFile()` stores a temporary file; `saveUploadPlugin()` runs
`UploadPluginForm::execute()`, which calls
`PluginHelper::installPlugin()` or `upgradePlugin()` and shows a
trivial success or error notification with the exception's message,
then returns a `DataChangedEvent`. `installPlugin()` unpacks with
`PharData` into a random temporary folder, needs a folder holding
`version.xml` (`VersionCheck::getValidPluginVersionInfo()`), copies it to
`plugins/<category>/<product>` and runs its `install.xml` (or
`defaultPluginInstall.xml`); success message
`manager.plugins.installSuccessful` "Successfully installed version
{$versionNumber}". The window's buttons are `common.cancel` "Cancel" (a
link) and "Save". Live-probed 2026-09-27 (Rules 15, 16): td10, td16.

<a id="fn-l"></a>
**l** — Upload refusals, in `PluginHelper::installPlugin()` and
`extractPlugin()`: installed and folder present →
`manager.plugins.pleaseUpgrade` when the installed version is older,
`manager.plugins.installedVersionNewest` "Plugin already installed and
up-to-date." otherwise; no folder with `version.xml` →
`manager.plugins.invalidPluginArchive`; a `version.xml` whose type is
not `plugins.<category>` or whose names fail the check →
`manager.plugins.versionFileInvalid`. A file `PharData` cannot open
throws its own `UnexpectedValueException`, shown as the notice (A10).
`extractPlugin()` looks through the unpacked folder's entries, the
folder itself (`.`) included, so a `version.xml` at the archive's root
passes. `UploadPluginForm` validates `temporaryFileId` as required
(`manager.plugins.uploadFailed` "Please ensure a file was selected for
upload."): "Save" with no file sends the form, and the failed
validation reaches the screen as a red notice while the window stays
open. Live-probed 2026-09-27 (Rule 17; three apps): td11–td14; an
archive whose entries are `version.xml`, the plugin's class file and
`index.php` at its root installed with "Successfully installed version
1.0.0.0".

<a id="fn-m"></a>
**m** — Upgrade. `PluginHelper::upgradePlugin()`: category mismatch →
`manager.plugins.wrongCategory`; product mismatch →
`manager.plugins.wrongName`; not installed →
`manager.plugins.pleaseInstall`; `compare() >= 0` →
`manager.plugins.installedVersionNewer` ("…newer than the version
available in the gallery."). Then `rmtree()` of
`plugins/<category>/<plugin>`, `copyDir()` of the new folder, and the
new `upgrade.xml` through `Upgrade::execute()`; on any `Throwable` the
catch `rmtree()`s the destination again and rethrows. The notice
`manager.plugins.upgradeFailed` "Upgrade failed. {$errorString}" comes
only from `$installer->execute() || throw …`, a failure the installer
reports; a PHP `Error` (A23) reaches no handler that turns it into a
notice: f-a23.
Success: `manager.plugins.upgradeSuccessful` "Successfully upgraded to
version {$versionString}". The `enabled` setting is untouched.
Live-probed 2026-09-27 (Rules 18–20; three apps): td15, td16, f-a5.
Which steps run: `Installer::preInstall()` fills `currentVersion`,
when unset, from `VersionDAO::getCurrentVersion()` with no arguments
(the application's row), and `Installer::parseInstallNodes()` runs an
`<upgrade>` block's steps only when `currentVersion` lies within its
`minversion`/`maxversion`; `PluginHelper::installPlugin()` calls
`setCurrentVersion()` with the plugin's version before `execute()`,
`upgradePlugin()` does not, so an upgrade's ranges meet the
application's version (A11). Live-probed 2026-10-27 (Rule 18; OJS, OMP,
OPS `main` and OJS stable-3_5_0): f-a11. The plugin's own install
migration runs on the upgrade request as the replaced version's class,
from the `upgrade.xml` `<migration>` node and from the
`Installer::postInstall` hook's `Plugin::updateSchema()` (A14): f-a14,
which also covers Rule 18c.
The row's text right after the upgrade: f-a15.

<a id="fn-n"></a>
**n** — Delete. `PluginGridRow` adds `delete` as a
`RemoteActionConfirmationModal` (`manager.plugins.deleteConfirm`, title
`common.delete` "Delete"). `PluginGridHandler::deletePlugin()`: with a
current version row, `rmtree()` of `plugins/<category>/<product>` and
of `lib/pkp/plugins/<category>/<product>`; folders still present →
error notification `manager.plugins.deleteError`; else
`VersionDAO::disableVersion()` and success
`manager.plugins.deleteSuccess` "Plugin "{$pluginName}" successfuly
deleted"; no version row → `manager.plugins.doesNotExist`, as an error
notification. The row is looked up by the list's category and the
folder's name, so three rows have none (read from the code: q9): OJS's
`plugins/reports/counter/version.xml` names its `<application>`
`counterReport`, and the export plugins that
`CrossrefPlugin::register()` and `DatacitePlugin::register()` register
under `importexport` live in `plugins/generic/`. Nothing
checks `getCanDisable()` or the active theme. No line is logged for a
switch, an install, an upgrade or a deletion (lib/pkp has no audit log;
Side effects bullet 3).
Live-probed 2026-09-27 (Rule 21): td16, td17. Nothing drops the
plugin's tables: live-probed 2026-11-05 (Rule 21; OJS, OMP, OPS `main`
and OJS stable-3_5_0, two runs each; fn-w's test plugins), after
"Delete", "OK" each plugin's table was still in the database and its
`versions` row stayed with `current=0`.

<a id="fn-o"></a>
**o** — Gallery. `PluginGalleryDAO::getNewestCompatible()` reads each
address of `plugin_gallery_urls` (commented out in
`config.TEMPLATE.inc.php`; default
`PLUGIN_GALLERY_XML_URL` `https://pkp.sfu.ca/ojs/xml/plugins.xml`,
queried with the application's name and version), keeps the newest
compatible release per plugin keyed `category/product` (so a plugin in
two lists shows once), filters by category and by the text anywhere in
the serialised plugin. `getExternalDocument()` catches every failure
and returns null (cached through `Cache::remember()` for a day, which
does not store null); `_getDocument()` then calls
`DOMDocument::loadXML()` with an empty string, which throws a
`ValueError` ("Argument #1 ($source) must not be empty") that
`PluginGalleryGridHandler::loadData()` does not catch (it catches
`GuzzleHttp\Exception\TransferException` only). The test installs'
`config.test.inc.php` routes outbound HTTP to a dead proxy
(`http://127.0.0.1:9`), so PKP's list never loads there (A1), and a
list put into the application's own cache does (td22): Settings
bullet 2 is read from the code. Test run 2026-12-08 (Rule 24; Fields;
scenario 6 on OJS, OMP and OPS `main`): the gallery's filter was hidden
at first, with "Search" alone at the list's top right; "Search" showed
it above the list; after the search for LANTERN it was hidden again,
and "Search" pressed again showed the box still reading "LANTERN".
Live-probed 2026-12-14 (Rule 24; OJS, OMP, OPS `main`, two runs each, as
`admin`): the text "harbour", found only in one entry's maintainer
institution "Harbour Institute", left that plugin alone, and
"TRICKS" the same, so the match on parts other than the name is seen;
"Block Plugins" left the block plugin alone; an empty search listed
all five; text typed and not searched was still in the box after
"Installed Plugins" and back (the list fn-p describes; kept script
`shared/playwright/checks/U62/I1/i1.js`, part `gallery`).
The tab itself was live-probed 2026-09-27 as the second inner tab of
all three screens, three apps. The cache key is the same default address on OJS,
OMP and OPS (seen 2026-12-07). Filter `pluginGalleryGridFilter.tpl`
(`category`, `pluginText`, "Search"). Columns: `common.name` with a
`moreInformation` link (`viewPlugin`), `common.description` (the
summary), `common.status` from
`PluginGalleryGridCellProvider`: `manager.plugins.installedVersionNewer.short`
"Newer than available version", `…Older.short` "Can be upgraded",
`…Newest.short` "Up to date", `manager.plugins.noCompatibleVersion.short`
"Not Available", nothing for `PLUGIN_GALLERY_STATE_AVAILABLE`.

<a id="fn-p"></a>
**p** — Details and install. `PluginGalleryGridHandler::viewPlugin()`
picks the status key per `GalleryPlugin::getCurrentStatus()` and, for a
site admin (`Validation::isSiteAdmin()`), an
`installPlugin` `RemoteActionConfirmationModal` (`grid.action.install`
"Install" / `grid.action.upgrade` "Upgrade";
`manager.plugins.installConfirm` / `upgradeConfirm`); `viewPlugin.tpl`
shows the button for `older`/`notinstalled` and otherwise the status
sentence, then certifications, `manager.plugins.pluginGallery.installed`,
`…version`, the release description, maintainer, homepage
(`target="_blank"`), description and installation instructions, the
release part omitted for `incompatible`. `installPlugin()` redirects
without acting on a bad CSRF token, downloads
`getReleasePackage()` through the app's HTTP
client, compares `md5_file()` with `getReleaseMD5()`, then
`PluginHelper::installPlugin()`/`upgradePlugin()`, notifies success or
the exception's message,
and redirects to `management/settings/website#plugins` when the request
has a context, else `admin/settings#plugins`. No compatible version:
`PluginGalleryDAO::_compatibleFromElement()` returns null for an entry
with no release for this version, so `getNewestCompatible()` never
lists it (Rule 22), and `GalleryPlugin::getCurrentStatus()` returns
`PLUGIN_GALLERY_STATE_INCOMPATIBLE` only for a plugin with no version,
which a listed one always has; `manager.plugins.noCompatibleVersion`
"There is currently no compatible version of this plugin available."
and its short form "Not Available" (fn-o) therefore never show. Read
from the code (Rule 26, Actors row 10): the test installs cannot
download a package (fn-o). The
details window of a plugin not installed, with "Install" for `admin`,
was live-probed 2026-12-07 (td22). Live-probed 2026-12-14 (Rules 22, 24,
25; Fields; OJS, OMP, OPS `main`, two runs each; a list put into the
application's cache as td22 says, whose entries name installed plugins
at the same, a lower and a higher version, and carry
`<certification type="official|reviewed|partner"/>`): "Up to date" /
"Plugin already installed and up-to-date.", "Can be upgraded" /
"Plugin already installed, but can be updated to a newer version."
("Upgrade" in its place for `admin`), "Newer than available version" /
"Plugin already installed, and is newer than the version available in
the gallery.", each window with "Installed version: {version}"
("1.0.0.0", "1.2.0.0"); a plugin not installed showed none; the three
badges with the lines Fields quotes; the maintainer as a `mailto:`
link with the institution, the home page with `target="_blank"`, and
the installation instructions, absent where the entry has none; the
same for the scratch journal's Journal Manager and Editor (OJS, OMP),
and on the site's list; an entry with releases for 3.1.0.0 only was not
listed for any role. Kept script `shared/playwright/checks/U62/I1/i1.js`
(part `gallery`). Live-probed
2026-09-27: the address
`…/management/settings/website#plugins` typed opens "Plugins" ›
"Installed Plugins", where Rule 26's reload lands.

<a id="fn-q"></a>
**q** — The configuration file. `config.TEMPLATE.inc.php` (three apps)
sets `strict = Off` under `[general]` and leaves `plugin_gallery_urls`
commented out under `[security]`; `PluginGalleryDAO` reads the second
(fn-o). No other line of the file bears on plugins save the task
runner's (f-a22): nothing in it limits who installs, upgrades or
deletes. "View System Information" lists the file's own lines
(`Config::getData()`).

<a id="fn-q1"></a>
**q1** — to drive: three apps, on a journal's Settings › Website, on
Site Settings and in the Settings Wizard. As the Site Administrator,
record that "Upload A New Plugin" shows and that every row's arrow
offers "Delete" and "Upgrade"; as the Journal Manager and the Editor,
that neither shows, and that "Plugin Gallery" is there for both. On
Administration › "View System Information" record whether any row under
"security" is about installing plugins. On an installation of the
check's own, add `allow_plugin_install = off` under `[security]`, reload
the lists and record that nothing changed. Code: fn-a, fn-q.

<a id="fn-q2"></a>
**q2** — to drive: as the Site Administrator, three apps. On Settings ›
Website, Site Settings (two or more journals) and the Settings Wizard,
press "Plugins", reload, then press each inner tab and reload; record
each address ending and which tab is open after the reload. Type the
endings "#plugins" and "#plugins/pluginGallery" on Settings › Website.
On an installation with exactly one journal record Site Settings' top
tabs. Code: fn-b; lead: *Hosted journals* Rules 16 and 18, *Site
settings* Rules 1–2.

<a id="fn-q3"></a>
**q3** — to drive: three apps, as the Site Administrator and as the
Journal Manager. Write down every row under every heading of a journal's
list, and of the site's list; record the order of the headings, whether
each is bold, its number against the rows under it, and the headings
reading "(0)" and "No Items". Record whether the journal's and the
site's lists name the same plugins, and "Usage event" for each role and
app (on a press with one press and with two). Lead: 47, 27 and 18 rows
(fn-c).

<a id="fn-q4"></a>
**q4** — to drive: three apps, as the Journal Manager and as the Site
Administrator, on a journal's list. List every row whose box is greyed
out with its name as shown, and press one. On OJS record the exact names
under "OAI Metadata Format Plugins", whether "RFC1807 Metadata Format"
is among the greyed ones, and tick and untick "JATS Metadata Format".
Record whether "DOAJ Export Plugin" {OJS} is greyed out, and that
"CRediT Plugin" {OJS OPS} arrives unticked and can be ticked. Code: fn-g.

<a id="fn-q5"></a>
**q5** — to drive: three apps, a scratch journal with a published item.
(1) Untick "Default Theme": record the home page, About, the article
(book, preprint) page and, on OJS, the issue page: do they open, is any
style sheet loaded, does the home page keep the current issue. (2) Use a
scratch theme that replaces the home page, then one that replaces the
page header; untick each while in use and record, signed out and signed
in, the home page, About and the article page: an empty page, or the
page unstyled. (3) From that state try each way out on its own: tick the
theme again; choose "Default Theme" in "Appearance" › "Theme" and
"Save"; Administration › "Delete Template Cache". (4) The same after the
theme's "Delete". Record what the "Theme" list offers and what "Save"
with nothing chosen answers. Lead: f-a4, f-a8 (OJS 3.5) and the kept
`theme.js` named there (OMP, OPS).

<a id="fn-q6"></a>
**q6** — to drive: on the server's command line, in each app's folder,
run the tool of Rule 18b on `plugins/metadata/dc11/version.xml` (three
apps) and on `plugins/generic/crossref/version.xml` (OJS, OPS), and on
OJS's "Usage event" and "Review Report" and OMP's "Monograph Report" and
"Review Report"; record the exit status and the message. Expected: a
fatal error on each, except OJS's Crossref, which ends normally. Then
reload "Installed Plugins" and record that the rows still show. Code:
f-a17.

<a id="fn-q7"></a>
**q7** — to drive: as the Site Administrator, three apps, with the
two-release package of f-a14 and a gallery list staged as td22 says,
whose package address is the application's own server: press the
gallery's "Upgrade" › "OK" with the plugin ticked in that journal, and
with it unticked; record the notice (or the spinning window), the row
after a reload, and whether the table of fn-x's read is there. After the
failure press the gallery's "Upgrade" a second time and record the same.
Do the row's own "Upgrade" with the plugin ticked and unticked.

<a id="fn-q8"></a>
**q8** — to drive: as the Site Administrator, three apps, with f-a14's
failing upgrade: from a row's "Upgrade" record the spinner and whether
"Save" and "Cancel" can be pressed; from the gallery's "Upgrade" ›
"OK" record whether the window's "OK" and "Cancel" are greyed out and
what closes it. Code: f-a23.

<a id="fn-q9"></a>
**q9** — to drive: as the Site Administrator, on a private copy of the
application's folder, press "Delete" › "OK" on "COUNTER Reports" (OJS),
"Crossref XML Export Plugin" (OJS, OPS) and "DataCite
Export/Registration Plugin" (OJS). Record the notice's words and color,
the row at once and after a reload, and whether the plugin's folder is
still on the server. Then delete "Crossref Manager Plugin" and record
whether the export row goes with it. On "COUNTER Reports" press
"Upgrade" too, with a package of its own folder at a higher version, and
record the notice. Code: fn-n, fn-m.

<a id="fn-q10"></a>
**q10** — to drive: as the Site Administrator, three apps, on an
installation with the built-in task runner on: upload a scratch theme
with its own translations, open its "Delete" window, wait over a minute
with nothing else requested, press "OK"; record the notice and the lines
added to the server's log. Repeat at once (the runner not due), and with
the runner off. Kept script `shared/playwright/checks/U62/I1/i1.js`
(part `delete`). Code: f-a22.

<a id="fn-q11"></a>
**q11** — to drive: on an installation loaded from PKP's 3.4 dataset and
upgraded to this version, three apps: as the Site Administrator look for
"Acron" on a journal's and the site's "Plugins" lists and on "View
System Information"; open the home page signed out and some back-office
pages, then leave the installation idle for over a minute with the task
runner on and open one more page. Record whether any page fails and
every line of the server's log naming `acron`, `resolver` or
`counterReport`. Expected: none. Code: fn-x's last read.

<a id="fn-q12"></a>
**q12** — to drive: three apps, with a gallery list staged as td22 says,
as the Site Administrator and as the Journal Manager: open the details
of a plugin not installed, and of installed ones at the same, a lower
and a higher version, and record the sentence or button and "Status" of
each, and whether any other sentence shows. In the same list stage one
plugin whose maintainer has no email address, one whose maintainer has
no institution, and one named with "&"; press each name and record the
"Error" window or the details, and the window's heading. Kept script
`shared/playwright/checks/U62/I1/i1.js` (part `gallery`). Code: fn-p,
f-a20, f-a21.

<a id="fn-q13"></a>
**q13** — to drive: as the Site Administrator, three apps: tick and
untick a plugin, upload, upgrade and delete a scratch plugin; record
the lines the server's log gained at each step (fn-x says where it is),
and that no Administration page lists the steps. Expected: none. Code:
fn-n.

<a id="fn-q14"></a>
**q14** — to drive: as the Site Administrator, three apps, on "View
System Information" record the "strict" row's place and value, and
whether a `plugin_gallery_urls` row shows. On an installation of the
check's own with `strict = On`, open a journal's and the site's
"Installed Plugins" and record whether the category headings are bold
and carry a number, and whether the lists open at all. Code: fn-c, fn-q.

<a id="fn-q15"></a>
**q15** — to drive: three apps, as the Journal Manager and as the Site
Administrator, on Settings › Users & Roles › "Roles": open the "Edit" of
the Journal Manager's own row ("Preprint Server manager" on a preprint
server) and record whether "Permit changes to Settings" is there, ticked
and greyed out or pressable. Untick it on another manager-level role
(one made for it on a preprint server) and record that its member gets
the access-denied page at Settings › Website. Code: fn-a; lead: *Journal
identity & about pages*, Settings bullet 1.

<a id="fn-q16"></a>
**q16** — to drive: as the Site Administrator, three apps, with a
scratch plugin ticked in one journal and a newer release whose upgrade
step fails with a database error: after "Upgrade failed.", open that
journal's home page signed out, another journal's, the site's and some
back-office pages, and record that they open and every line the server's
log gains. Then upload the newer release through "Upload A New Plugin",
once without and once with an "index.php" in the package, and once with
the plugin unticked: record the notice, the row's version and whether
the release's table is there (fn-x). Code: f-a5.

<a id="fn-q17"></a>
**q17** — to drive: three apps, as a Site Administrator with no
manager-level role in the journal, in the Settings Wizard: tick a plugin,
then untick a ticked one and press "OK". Record the alert's words each
time, then the "Disable" window: its spinner, whether "OK" and "Cancel"
can be pressed, and what "Close" and Escape do. Code: f-a9.

<a id="fn-q18"></a>
**q18** — to drive: as the Site Administrator, three apps, upgrade a
scratch plugin whose description names its version: record the row's
description right after the notice, on a reload at once, and on a reload
three seconds later. Code: f-a15.

<a id="fn-r"></a>
**r** — Notices. Every message of this spec is a
`createTrivialNotification()` to the acting user (toast). Live-probed
2026-09-27 (Side effects bullet 1; three apps): ticking and unticking
"Google Analytics Plugin" gave the two notices at the top right, the
second under the first; the mail catcher received nothing, the
header's Tasks and the context's `notifications` rows stayed empty,
and no `event_log` row was written.

<a id="fn-s"></a>
**s** — The site's tab with no journal. Read from the code
(`AdminHandler::siteSettingsAvailability()`, fn-b): the test installs
always host the seeded journal, which cannot be removed, so only the
one-journal and many-journal ends were live-probed 2026-09-27 (three
apps).

<a id="fn-t"></a>
**t** — A deletion that fails. `deletePlugin()` checks the folders
are gone after `rmtree()` (fn-n). Live-probed 2026-12-07 (Rule 21;
OJS, OMP, OPS `main` and OJS stable-3_5_0, two runs each), as `admin`
with an uploaded scratch theme whose folders were made read-only
(`chmod 0555`) for one "Delete" › "OK" and restored after: the amber
notice (`pkpNotification--warning`) read the sentence Rule 21 quotes,
and the row, the folder and the `versions` row stayed, also after a
reload.

<a id="fn-v"></a>
**v** — The application's version through a plugin. `Installer::updateVersion()`
records the descriptor's `<install version="…">` as a core version when it is newer
than the current one, unless the installer runs for a plugin (`$isPlugin`, set by
`PluginHelper::installPlugin()` and `upgradePlugin()`); the plugin's own row comes from
its `version.xml`. Driven 2026-10-23 at the PR head, before its merge
(pkp/pkp-lib#13612 `2aa7e4648c` on `stable-3_5_0`, OJS; merged as
`dc1a84c50d`), through `PluginHelper` with a
scratch plugin whose `upgrade.xml` and `install.xml` name the core's major.minor plus
`.6.2` (`checks/sync/pkp-lib-13608/walk.js`): the core row stays, the
plugin's rows and its descriptor steps are recorded. Before the fix the core version
became the descriptor's, the defect of pkp/pkp-lib#13608.

<a id="fn-w"></a>
**w** — A plugin's own installation step. `PluginHelper::installPlugin()`
runs `Install`, whose `Installer::execute()` ends in `postInstall()`: it
fires the hook `Installer::postInstall` with one `$result`. Every
plugin's `register()` adds its `updateSchema()` (when it has an install
migration) and its `installFilters()` to that hook. `Plugin::updateSchema()` runs `getInstallMigration()->up()`
and on an exception calls `setError()` (`installer.installMigrationError`)
and sets `$result` to false. `Plugin::installFilters()` sets `$result`
to `installFilterConfig()`'s answer for each filter configuration it
finds (`filter/filterConfig.xml` in the plugin's folder or under
`lib/pkp/`), so a later callback that finds one sets it back to true.
The callbacks run in the order of `Application::getPluginCategories()`.
On OJS and OPS "themes" is the last category, after "importexport",
whose bundled plugins carry filter configurations; a failing theme with
none of its own is the case no later callback reaches.
Live-probed 2026-11-05 (Rule 16; A12, A13; OJS, OMP, OPS `main` and OJS
stable-3_5_0, two runs each, PKP's default dataset, PostgreSQL), as
`admin` on a scratch journal, press or server, "Upload A New Plugin"
and "Save" with test packages whose install migration writes a marker
line per run of its `up()`: a control that creates its table and
returns; a generic plugin that creates its table and then inserts into
a missing table (all apps); the same with its own
`filter/filterConfig.xml` (OJS); a theme of each kind (OJS, OPS; not
run on OMP). The control: "Successfully installed version 1.0.0.0"
(green), the row listed unticked, `versions` `1.0.0.0 current=1`, its
table made, markers `up, created, done`. Both generic plugins and the
theme with a filter configuration: the same notice, row and `versions`
row (the row also after a reload), the folder kept, the half-made table
left, while the markers showed `up()` threw `SQLSTATE[42P01]: Undefined
table`; the save answered `{"status":true,…}` and nothing reached the
server log. The theme without one: the amber "Installation failed. DB:
…" notice, no row, no `versions` row, the folder removed, the table
left. The PostgreSQL server's own log was not readable, so the markers
stand for a database log. Kept script
`shared/playwright/checks/U62/I05B/i05b.js` (with `pkg.js`, the
package builder). Since every registered plugin's `updateSchema()` is
on `Installer::postInstall`, each install or upgrade runs Static
Pages' `StaticPagesSchemaMigration` again (no `hasTable()`), which
fails `SQLSTATE[42P07]: Duplicate table … relation "static_pages" already exists`
and sets the installer's error, which a later callback's `true` hides
(f-a12); no screen shows it. Seen 2026-12-21 on OJS and OMP `main`
(OPS ships no Static Pages), on "Upload A New Plugin" and on the
Plugin Gallery's "Upgrade" requests, through a test plugin's own
`postInstall` callback, which sees the error only when Static Pages'
callback runs before it (the plugins' folder order on disk: 8 of 64
install requests read); the database server's log was not readable on
the test machine. Kept script `shared/playwright/checks/U62/I1221/i1221.js`
(parts `upgrade`, `gallery`).

<a id="fn-x"></a>
**x** — Test packages and by-hand reads (Rules 16, 18c, 21; A5, A12,
A13, A14). The
packages come from the kept builder
`shared/playwright/checks/U62/I05B/pkg.js`:
`build(outDir, {product, kind, fail, filter, displayName, markerFile})`
writes a ".tar.gz" to upload through "Upload A New Plugin" (`product`
lower-case letters and digits; `i05b.js` beside it shows a full call).
Its options:
- `kind`: `'generic'` (under "Generic Plugins") or `'theme'` (under
  "Theme Plugins");
- `fail`: `true` makes the step create the table `<product>_t` and then
  write to a table that does not exist, so it fails partway; `false`
  creates the table and returns (the package for Rule 21);
- `filter`: `true` adds an empty, valid `filter/filterConfig.xml`;
- `markerFile`: an absolute path on the server; every run of the step
  appends one JSON line per stage, `up`, `created`, `done`, or `threw`
  with the database's message. A step that runs again finds its table
  and throws `… already exists`, as `Schema::create` without
  `hasTable()` does.

The reads, on the installation's database (PostgreSQL; on MySQL use
`information_schema.tables` for the table) and its server:
- the recorded version:
  `SELECT product_type, product, major, minor, revision, build, current FROM versions WHERE product = '<product>';`
  installed: a row with `current` 1; after "Delete": the row with
  `current` 0; nothing recorded: no row;
- the table: `SELECT to_regclass('<product>_t');` gives its name while
  the table is there and nothing once it is gone;
- the plugin's files: the folder `plugins/generic/<product>` or
  `plugins/themes/<product>` in the application's directory on the
  server, there after an install, gone after a theme's failed install
  or a "Delete";
- the steps that ran: the lines the upload added to `markerFile`;
- what a new release's installation step adds (Rule 18c; A5, A14):
  the table or column the release's step creates, listed by a
  database client. With the two-release package of f-a14 (kept
  builder `shared/playwright/checks/U62/I1221/pkg.js`), 1.0.1.0's
  step adds the table `<product>_n`:
  `SELECT to_regclass('<product>_n');` gives its name when the new
  release's step ran and nothing when it did not. The notice and the
  version recorded (the row's version on "Installed Plugins", the
  `versions` read above) are the same either way, so this read is
  what tells the two apart;
- the server's log (A5, A22): on the test installs the PHP
  server's output, `apps/<app>/playwright/.server-logs/server-<port>.log`
  (a probe server's `server-<port>-probe.log`, a dataset fleet's
  `server-<port>-ds<n>.log`; harness.md "Server output"); on a
  production install, PHP's error log (the `error_log` setting, or the
  web server's error log when it is unset). A plugin whose files are
  gone leaves no line there: `PluginRegistry::instantiatePlugin()` finds
  no class and hands over to `deprecatedInstantiatePlugin()`, which
  tests for `index.php` and for the old class files with `file_exists()`
  and otherwise returns null (read from the code: q11, q16).

Static Pages' tables are `static_pages` and `static_page_settings`; its
step writes no marker, so its runs are read through another plugin's
callback (fn-w) and from the code (f-a12).

<a id="fn-y"></a>
**y** — The command-line tool (Rule 18b).
`lib/pkp/tools/installPluginVersion.php` (`InstallPluginVersionTool::execute()`)
reads the given `version.xml`, calls `VersionDAO::insertVersion()`,
then loads the plugin from its folder's `index.php` or, when there is
none, as `\APP\<product type>\<product>\<class>` from `version.xml`'s
`<class>`, registers it and runs its install migration
(`Plugin::updateSchema()`); it runs no `upgrade.xml` step. Live-probed
2026-11-30, as first on 2026-11-23 (OJS, OMP, OPS `main`, lib/pkp
`fb33ebb1b7`, two runs each), as `admin` on a scratch
journal, press or server: a scratch generic plugin installed at
1.0.0.0 through "Upload A New Plugin", its 1.0.1.0 files put in its
folder by hand, then the tool: exit status 0, the 1.0.1.0 class's
`up()` ran once and made its new table, none of `upgrade.xml`'s five
marker steps ran, `versions` read `1.0.0.0 current=0` and
`1.0.1.0 current=1`, and a reload of the list showed "version
1.0.1.0" in the row's description. The failure: f-a17. Kept scripts
`shared/playwright/checks/U62/I62/i62.js` (part `cli`) and
`shared/playwright/checks/U62/I30B/i30b.js` (part `cli`).

<a id="fn-sc"></a>
**sc** — Scenarios. Each scratch journal comes from `POST
scenarios/context` with a throwaway `manager` (scenario 2's second
journal with its own); the Site Administrator is `admin` (password
`admin`), enrolled as a manager in every scratch context, so a scratch
journal and `publicknowledge` make the "two or more" of Rule 2 and of
OMP1. Seed-facts: "Google Analytics Plugin" arrives unticked on every
scratch context and on the site's list, "Custom Block Manager"
unticked on the site's list, "Web Feed Plugin" ticked with "Settings"
in its row. Scenarios 1 and 2 run with the rest of the suite; 3 ticks
plugins on the site's list, which every test shares, and 4 and 5 put
plugin folders into the checkout that every fleet of the app serves,
and 6 puts a gallery list into the application's cache, which every
test of the app reads, so these four run alone (`@solo`) and put back
what they changed: 3 unticks the site's "Google Analytics Plugin"
after its control, 4 deletes its two plugins (through the row's
"Delete" or the tooling), 5 deletes its own through the scenario, 6
removes its list in the teardown. The packages are built by the
test from files kept with the tests, the way
`shared/playwright/checks/U62/K2/pkg.js` builds its scratch plugins
(`u62k2test` at three versions, `u62k2on` packed at the archive's root
with `getEnabled()` answering true, `nover`, `badtype`), renamed for
the scenarios; the block plugin and "Harbour Other Plugin" of scenario
5 are built the same way. Scenario 5's given, "Harbour Test Plugin" at
1.0.0.0 installed and ticked, is an upload through "Upload A New
Plugin" and a tick on the scratch journal's list (or `plugins:
{<plugin>: {enabled: true}}` once installed) before the scenario
starts. Its 1.0.1.0 package carries an `upgrade.xml` with one `<code>`
step outside any `<upgrade>` range, appending a line to a file at an
absolute path baked into the package, as `upgradeFiles()` in
`shared/playwright/checks/U62/I27C/i27c.js` builds its `always` step
(fn-m, f-a11); the test reads that file on the server. "Harbour Table
Plugin" is built by `shared/playwright/checks/U62/I05B/pkg.js` with
`kind: 'generic'` and `fail: false`, and its table is read with fn-x's
table read after "Delete"; it is uploaded only after "Harbour Test
Plugin" is deleted, since every later installation or upgrade runs its
install step again, which throws on its own table (f-a12). The table
stays in the test database (Rule 21), under the run-tagged product
name. Scenario 5's command-line leg (Rule 18b, fn-y): the "Harbour
Test Plugin" 1.0.2.0 files are built by the test like its other
versions, with an install migration that creates one table, as
`buildMigrationPlugin()` in `shared/playwright/checks/U62/I62/i62.js`
builds its newer version, and copied over `plugins/generic/<product>`
in the app checkout; the tool runs from the checkout's root against
the test configuration, as that script's part `cli` does; the
recorded version is fn-x's `versions` read (`1.0.2.0`, `current` 1)
and the table fn-x's table read; the descriptions are the packages'
"A scratch plugin of the U62 tests, version {version}." The leg runs
after the upgrade and before "Delete", with no installation between,
since a later installation runs the plugin's install step again, which
throws on its own table (f-a12); that table, too, stays in the test
database. Scenario 2's {OJS} given is
`issues: [{volume: 1, number: 1, year: 2025, published: true}]`
on the first scratch journal and a
submission published into that issue through the submission
scenario's `issue` key, titled "Tides of the Harbour"; the journal is
left with "Default Theme" unticked, which no other test reads.
Scenario 6's list is a gallery XML the test writes: the three
plugins of its given, each a
`<plugin category="generic|block" product="…">` with `<name>`,
`<homepage>`, `<summary>`, `<description>` and `<maintainer>` (its
`<name>`, `<institution>` "Harbour Institute" and an `<email>` at
`mail.test`, f-a20), and one
`<release date="2026-12-07" version="1.0.0.0">` whose
`<compatibility>` names the running application and its version, or
`3.1.0.0` for "Anchor Gallery Plugin", every release with its
`<description>` (f-a19). It is put into the application's cache under
the key `PluginGalleryDAO::getCachedDocument()` reads by the kept
script `shared/playwright/checks/U62/I07B/gallery-cache.php`
(`put <xml file>` before the page opens, `forget` in the teardown;
run in the app checkout's root with the fleet's `PKP_CONFIG_FILE`; the
entry lasts 10 minutes), as td22's probe staged it; without it the tab
stays on "Loading" (A1). The product names are run-tagged and match no
installed plugin, so every "Status" is empty. "Install" is never
pressed: the test installs cannot download a package (fn-o, fn-p).
Live-probed 2026-09-27: on each scratch context Users & Roles
lists `admin` as "Journal manager" ("Press manager", "Preprint Server
manager"), and "Google Analytics Plugin" arrives unticked.

<a id="fn-f-a1"></a>
**f-a1** — Live-probed 2026-09-27 (Rule 23; three apps): `GET
…/grid/plugins/plugin-gallery-grid/fetch-grid` answered 500 with an
empty body once per load of Settings › Website, of Administration ›
Site Settings and of the Settings Wizard, whichever tab showed, on
reload and on each typed address; pressing the gallery tab sent
nothing more. The server log reads `Uncaught ValueError:
DOMDocument::loadXML(): Argument #1 ($source) must not be empty`, from
`PluginGalleryDAO`, reached from `PluginGalleryGridHandler::loadData()`.
Seen before on the same installs during other features' drives,
2026-09-04, 2026-09-06, 2026-09-24, 2026-09-25 and 2026-09-27 (system
administration). Mechanism fn-o.
Issue report: [pkp-e2e#510](https://github.com/pkp/e2e/issues/510) ([docs/issues/U62-A1-plugin-gallery-offline-stays-loading.md](../../../../docs/issues/U62-A1-plugin-gallery-offline-stays-loading.md)).

<a id="fn-f-a2"></a>
**f-a2** — fn-k: the template tests `'install'`, the action is
`'upload'`. Live-probed 2026-09-27: td10.
Issue report: [pkp-e2e#505](https://github.com/pkp/e2e/issues/505) ([docs/issues/U62-A2-upload-plugin-window-no-file-line.md](../../../../docs/issues/U62-A2-upload-plugin-window-no-file-line.md)).

<a id="fn-f-a3"></a>
**f-a3** — fn-m: `upgradePlugin()` reuses
`manager.plugins.installedVersionNewer`, written for the gallery.
Live-probed 2026-09-27: td15.
Issue report: [pkp-e2e#508](https://github.com/pkp/e2e/issues/508) ([docs/issues/U62-A3-upgrade-refusal-blames-gallery.md](../../../../docs/issues/U62-A3-upgrade-refusal-blames-gallery.md)).

<a id="fn-f-a4"></a>
**f-a4** — fn-n: `deletePlugin()` and `PluginGridRow` check the role
alone. Live-probed 2026-09-27: td17.
Live-probed 2026-10-23 (A4; OJS, OMP and OPS `main` and OJS
stable-3_5_0, two runs each, PKP's default dataset; `admin` and the
manager `rvaca`): a scratch theme of our own (parent "Default Theme"),
uploaded by `admin`, ticked and chosen in "Appearance" › "Theme" by the
manager, then unticked. Its row's arrow still offered `admin` "Delete";
"OK" gave "Plugin "U62 I23B r1 Theme" successfuly deleted" and the row
left the list. The context's `themePluginPath` kept the deleted theme's
folder name; the home page answered 500 on 3.5, where the theme had
replaced it (f-a8); "Appearance" › "Theme" offered `Default Theme`
alone, nothing selected (select value empty, `selectedIndex` -1), for
the manager and for `admin`. Choosing it and "Save" (`PUT
…/contexts/1/theme` 200, "Saved") set `themePluginPath` to `default`
and styled the page again. `deletePlugin()` neither resets
`themePluginPath` nor clears the compiled templates.

<a id="fn-f-a5"></a>
**f-a5** — fn-m: the `catch` of `PluginHelper::upgradePlugin()` removes
the destination after the old folder was removed; the version row of
the old version stays current. Live-probed 2026-09-27 (three apps) with
a scratch plugin at 1.0.1.0 and a 1.0.2.0 package whose own
`upgrade.xml` fails on purpose (`<code function="abort">`): amber
notice "Upgrade failed. ##…##" (the package's message is not a locale
key), the row gone at once from the journal lists and the site's, the
folder `plugins/generic/<plugin>` gone while the versions table kept
1.0.1.0 current. 1.0.0.0 through "Upload A New Plugin" then gave the
downgrade notice; 1.0.1.0 gave "Successfully installed version
1.0.1.0", ticked again where it had been ticked.
Live-probed 2026-12-21 (A5, A23; OJS, OMP, OPS `main`, OJS
`66a863333d`, lib/pkp `9ad78fb9db`, two runs each), as `admin` on a
scratch journal, press or server, with f-a23's failing upgrade of
scratch plugins A and D (ticked there), B (unticked) and E (ticked,
its package with an `index.php`): after the failure `versions` kept
1.0.0.0 `current=1` and the `enabled` setting. What the pages then
write to the server's log on this version: fn-x, q16. "Upload A New Plugin" with the replaced
1.0.0.0 (D): "Successfully installed version 1.0.0.0", the row back
and ticked, also after a reload. With 1.0.1.0: "Successfully
installed version 1.0.1.0" and `versions` 1.0.1.0 `current=1` every
time; for A no step of the plugin ran (no `up()`, no `postInstall`
marker) and its new table was not made; for B and E `up()`
and `postInstall` ran and the table was made. The request's start
tries the switched-on plugin's class while its files are gone,
Composer's `ClassLoader` remembers the class as missing, so after the
copy `PluginRegistry::instantiatePlugin()` falls back to
`deprecatedInstantiatePlugin()`, which finds no `index.php` and returns
null, and the plugin is not registered on `Installer::postInstall`. Control C: 1.0.0.0 uploaded, "Delete" ›
"OK", 1.0.1.0 uploaded 3.5 s later: its steps ran and the table was
made. A and B stayed or became ticked without trouble afterwards
("The plugin "…" has been enabled."); what enabling does after a
skipped step depends on the plugin's own code. Kept script
`shared/playwright/checks/U62/I1221/i1221.js` (part `upgrade`).
Issue report: [pkp-e2e#509](https://github.com/pkp/e2e/issues/509) ([docs/issues/U62-A5-failed-upgrade-removes-plugin.md](../../../../docs/issues/U62-A5-failed-upgrade-removes-plugin.md)).

<a id="fn-f-a6"></a>
**f-a6** — fn-a: in `ACCESS_MODE_MANAGE` the site admin branch of
`PluginAccessPolicy` requires a site-wide plugin, and `_canEdit()`
requires `ROLE_ID_MANAGER` for a journal plugin. Seed-facts records how
the state is built (the Site Administrator's manager role ended on the
journal's Users & Roles) and that the Settings Wizard stays open to such
an administrator. Live-probed 2026-09-27: td19.

<a id="fn-f-a7"></a>
**f-a7** — `lib/pkp/locale/en/manager.po`
`manager.plugins.deleteSuccess`. Live-probed 2026-09-27: td16.
Issue report: [pkp-e2e#507](https://github.com/pkp/e2e/issues/507) ([docs/issues/U62-A7-plugin-delete-notice-misspelt.md](../../../../docs/issues/U62-A7-plugin-delete-notice-misspelt.md)).

<a id="fn-f-a8"></a>
**f-a8** — fn-i. Live-probed 2026-09-27: td7.
Live-probed 2026-10-23 (A8; the runs of f-a4): the scratch theme
overrides `frontend/pages/indexJournal.tpl` with a copy that also
includes `frontend/<theme>-only.tpl`, a template only it has; chosen
and saved, the home page showed the theme's own line. The untick of the
stored theme was accepted with no refusal everywhere. Site's list:
"Default Theme" unticked there (an installation with two journals) left
the site's "Appearance" › "Theme" with an empty select, three apps,
3.5 included. OJS stable-3_5_0
(`0b1ae35f04`, two runs): after the untick, signed out and signed in,
`GET /index.php/publicknowledge/en` answered 500 with an empty page,
server log `PHP Fatal error: Uncaught --> Smarty: Unable to load
template 'app:frontend/u62i23bs1theme-only.tpl' in
'frontend/pages/indexJournal.tpl' <--`; the same after the delete.
Administration › "Delete Template Cache" alone (the confirm "Are you
sure you want to clear the cache of compiled templates?" accepted)
brought it back to 200, unstyled, with the current issue, while
`themePluginPath` still named the deleted theme; "Default Theme" saved
in "Appearance" gave the styled page. Mechanism:
`PKPTemplateManager::getCompileId()` appends the context's
`themePluginPath` to the compile id and the `app:` resource keys the
compiled file by the template's name, so with the theme off the app's
own, older `indexJournal.tpl` loses Smarty's compile check to the
newer compiled override, which includes the switched-off theme's
template. `PluginGridHandler::disable()` and
`deletePlugin()` neither reset `themePluginPath` nor clear the compiled
templates; the theme API's save does (`clearTemplateCache()`).
Live-probed 2026-10-23 (claim check I23H, four runs on OJS
stable-3_5_0): with "Default Theme" itself unticked, the home page
answered 200 with its current issue, unstyled, signed in and signed
out; the empty page comes only from a template the unticked theme
replaced. Live-probed 2026-12-07 (A8, A4; OJS stable-3_5_0
`ee8eb496d5`, PKP's default dataset, two runs; manager `rvaca`): a
scratch theme overriding `frontend/components/header.tpl` with an
include of `frontend/components/<theme>_searchForm.tpl`, which only it
ships, chosen and saved; after "Disable" › "OK", signed out, the home
page, About, an article and the issue archive answered 500 with a
407-byte page and no text, server log
`PHP Fatal error: Uncaught --> Smarty: Unable to load template 'app:frontend/components/<theme>_searchForm.tpl' in 'app:frontend/components/header.tpl' <--`;
the same after "Delete";
Administration › "Delete Template Cache" brought them to 200, unstyled,
with `themePluginPath` still naming the deleted theme; "Default Theme"
saved in "Appearance" styled them. Seen on `stable-3_5_0` 2026-12-25
during the Appearance & theming claim check, on OJS, OMP and OPS: the
theme in use unticked gave the empty page (500), and ticking it again
ended it with no "Delete Template Cache"
(`lines/stable-3_5_0/shared/playwright/checks/U10-stable-3_5_0/K2/theme.js`,
part `retick`). The ways out and both replaced pages on the three apps:
q5.

<a id="fn-f-a9"></a>
**f-a9** — fn-a: the site admin branch of `PluginAccessPolicy` refuses
a journal plugin. Live-probed 2026-09-27 (three apps; OJS in two runs):
td19. The server answers the `enable` and `disable` requests with
`status:false` and a message, which `Handler.handleJson()` shows in a
browser alert: "##user.authorization.pluginLevel##" (an untranslated
key, defined only in OMP's locale files) on a journal and a preprint
server, "You do not have sufficient privileges to manage this plugin."
on a press. Walked 2026-10-02 on `main` and 3.5, three apps, from PKP's
default test dataset with `admin`'s manager role exchanged for
"Reader"
(`shared/playwright/checks/issues/plugin-disable-refused-window-keeps-spinning/walk.js`):
the alert showed at the tick and again at the untick, with those texts;
the 2026-09-27 probe's tooling had closed the alert without recording
it. On 3.5 the window's "OK" and "Cancel" stayed disabled and Escape
closed it. Seen again on `stable-3_5_0` 2026-12-28 and 2027-01-01
(`lines/stable-3_5_0/shared/playwright/checks/U18-stable-3_5_0/K4/k4.js`,
`…/U59-stable-3_5_0/K3/k3.js`): the same alert texts, and "Delete" and
"Upgrade" alone under the row's arrow.
Issue report: [pkp-e2e#512](https://github.com/pkp/e2e/issues/512) ([docs/issues/U62-A9-plugin-switch-refusal-raw-key.md](../../../../docs/issues/U62-A9-plugin-switch-refusal-raw-key.md)).
Issue report: [pkp-e2e#511](https://github.com/pkp/e2e/issues/511) ([docs/issues/U62-A9-refused-confirmation-window-keeps-spinning.md](../../../../docs/issues/U62-A9-refused-confirmation-window-keeps-spinning.md)).

<a id="fn-f-a10"></a>
**f-a10** — fn-l: `PharData`'s own exception message reaches the
notice. Live-probed 2026-09-27: td14.
Issue report: [pkp-e2e#506](https://github.com/pkp/e2e/issues/506) ([docs/issues/U62-A10-upload-plugin-not-archive-server-message.md](../../../../docs/issues/U62-A10-upload-plugin-not-archive-server-message.md)).

<a id="fn-f-a11"></a>
**f-a11** — fn-m: `upgradePlugin()` runs the new `upgrade.xml` through
`Upgrade::execute()` without `setCurrentVersion()`, so
`Installer::preInstall()` takes the application's row and
`parseInstallNodes()` compares each `<upgrade minversion maxversion>`
with it; `installPlugin()` sets the plugin's version first; no
app's `Upgrade` class overrides it. The gallery's "Upgrade" calls the
same `upgradePlugin()` (fn-p; read from the code). The range test dates
from 2008 (`821ebbf8e9`), plugin upgrade through the list from 2014
(`ae6f666058`), and `upgradePlugin()` has never set the plugin's
version. Live-probed 2026-10-27, two runs each, with a scratch plugin
1.0.0.0 → 1.0.1.0 whose `upgrade.xml` holds five marker steps: one with
no range, one at `minversion="3.0.0.0"`, one at 3.0.0.0–3.99.99.99, one
at 1.0.0.0–1.0.0.9, one at `maxversion="1.0.0.9"` alone. OJS `main`
through the screens as `admin` on a scratch journal ("Upload A New
Plugin" gave "Successfully installed version 1.0.0.0", the row's
"Upgrade" gave "Successfully upgraded to version 1.0.1.0"); OJS, OMP,
OPS `main` and OJS stable-3_5_0 through `PluginHelper` itself
(`shared/playwright/checks/U62/I27C/i27c.js`): everywhere the first
three steps ran and the two plugin ranges did not, each step seeing the
application's version (`3.6.0.0` on `main`, `3.5.0.5` on 3.5) as the
current one; the application's row stayed current. The kept walk
`checks/sync/pkp-lib-13608/walk.js`, rerun the same day on all four,
showed the same for its 1.0.0.x step, while during its install the
steps saw the plugin's own 1.0.0.0. A fix would call
`$installer->setCurrentVersion()` with the installed plugin's version
before `execute()` in `upgradePlugin()`. pkp/pln's `upgrade.xml` on
its default branch has no `<upgrade>` block (read 2026-10-27); the
other gallery plugins were not read. Live-probed 2026-11-23 through the
screens as `admin` on OJS, OMP and OPS `main`, two runs each
(`shared/playwright/checks/U62/I62/i62.js`, part `web`): the same three
steps ran and the two plugin ranges did not, each step seeing `3.6.0.0`.
Issue report: [pkp-e2e#1075](https://github.com/pkp/e2e/issues/1075) ([docs/issues/U62-A11-plugin-upgrade-skips-own-version-steps.md](../../../../docs/issues/U62-A11-plugin-upgrade-skips-own-version-steps.md)).

<a id="fn-f-a12"></a>
**f-a12** — fn-w; packages and reads: fn-x. `Plugin::installFilters()` overwrites the `$result`
`Plugin::updateSchema()` set to false. Live-probed 2026-11-05 (fn-w's
runs): the generic failure reported as success on OJS, OMP and OPS
`main` and OJS stable-3_5_0; the theme with its own filter
configuration on OJS and OPS. The re-runs: `Installer::__construct()`
calls `PluginRegistry::loadAllPlugins()`, so every plugin on disk has
its callbacks on `Installer::postInstall`. In every run, during each
later upload the earlier test plugins' `up()` ran again and threw
`SQLSTATE[42P07]: Duplicate table … already exists`, under the green
notice; a deleted plugin (folder gone) no longer ran. A press: OMP's
`getPluginCategories()` puts "themes" before "importexport", so a
failing theme is masked there too (read from the code; the theme pair
was not run on OMP). Static Pages:
`StaticPagesSchemaMigration::up()` calls `Schema::create('static_pages')`
and `Schema::create('static_page_settings')` with no `hasTable()`
check, and PKP's default dataset holds those tables with `staticPages
1.2.0.0` current (OJS, OMP; OPS ships no Static Pages), so its step
throws during every plugin installation; seen 2026-12-21 through a
test plugin's callback (fn-w). The
gallery's "Install": `PluginGalleryGridHandler::installPlugin()` calls
the same `PluginHelper::installPlugin()` (read from the code; the
gallery never loads on the test installs, A1). Upgrades fire
`Installer::postInstall` too (`Upgrade` extends `Installer`), so the
other plugins' re-runs during an upgrade are masked the same way; seen
2026-12-21 for Static Pages on the Plugin Gallery's "Upgrade" (fn-w). A fix needs both halves: `installFilters()`
must keep a false `$result` (`$result = $result && …`, or set it only
on a failure), and the callbacks must run only for the plugin being
installed (or the bundled migrations must check for their tables
first); keeping the false result alone would turn every plugin
installation on OJS and OMP into a failure, since Static Pages' step
fails on each one. No fix was tried. A different path and fault from
A5 and A11 (an install, a result overwritten), so its own entry.
Issue report: [pkp-e2e#1084](https://github.com/pkp/e2e/issues/1084) ([docs/issues/U62-A12-plugin-install-step-fails-reported-installed.md](../../../../docs/issues/U62-A12-plugin-install-step-fails-reported-installed.md)).

<a id="fn-f-a13"></a>
**f-a13** — fn-w; the theme package (`kind: 'theme'`, `fail: true`, no `filter`) and the reads: fn-x. `installer.installMigrationError` holds HTML
(`<tt>{$class}</tt>`) and the notice escapes it; the message is the
database driver's exception text, connection details and statement
included. Live-probed 2026-11-05 (fn-w's runs; OJS and OPS `main`, OJS
stable-3_5_0, two runs each): "Installation failed. DB: An exception
was thrown when executing the migration class
`<tt>APP\plugins\themes\u62i05btfailr1\U62i05btfailr1PluginMigration</tt>`.
The exception was SQLSTATE[42P01]: Undefined table: 7 ERROR: relation
"u62i05btfailr1_t_missing" does not exist LINE 1: INSERT INTO … ^
(Connection: pgsql, Host: 127.0.0.1, Port: , Database: ojs_test_ds2,
SQL: INSERT INTO …)." The same package uploaded again: "Installation
failed. DB: … SQLSTATE[42P07]: Duplicate table: 7 ERROR: relation
"u62i05btfailr1_t" already exists …". OMP shares the message keys
(read from the code; a theme's failure does not reach the notice there,
f-a12).
Issue report: [pkp-e2e#1085](https://github.com/pkp/e2e/issues/1085) ([docs/issues/U62-A13-plugin-install-failure-notice-raw-markup-blocks-retry.md](../../../../docs/issues/U62-A13-plugin-install-failure-notice-raw-markup-blocks-retry.md)).

<a id="fn-f-a14"></a>
**f-a14** — fn-m, fn-w. `Plugin::register()` calls
`getInstallMigration()` on every request, so the plugin's migration
class is loaded before `PluginHelper::upgradePlugin()` replaces the
plugin's folder, and PHP keeps the class it loaded first. Both the
`upgrade.xml` `<migration>` node (`Installer::executeAction()`) and the
`Installer::postInstall` hook's `Plugin::updateSchema()` then run the
replaced version's class. The same `register()` on stable-3_5_0 and
stable-3_4_0 (`Plugin.php`) and stable-3_3_0 (`Plugin.inc.php`), read
from the code; the gallery's "Upgrade"
(`PluginGalleryGridHandler::upgradePlugin()`) calls the same
`PluginHelper::upgradePlugin()` (through `installPlugin()`), walked
2026-12-21 (below; on this version q7). It dates from the migrations-based
plugin schema (lib/pkp `c7e640593a`, 2020-05-12, pkp/pkp-lib#2493,
3.3.0); before it the install schema was an XML file read from disk at
the time of the upgrade. Live-probed 2026-11-23 (Rule 18; OJS, OMP,
OPS `main`, lib/pkp `3ea73a1a7e`, two runs each), as `admin` on a
scratch journal, press or server: a scratch generic plugin installed
at 1.0.0.0 with an install migration, then its row's "Upgrade" with a
1.0.1.0 whose migration's `up()` also creates the table `<product>_n`
and whose `upgrade.xml` holds f-a11's five marker steps plus a
`<migration>` naming that class. The notice read "Successfully upgraded
to version 1.0.1.0"; on the upgrade request `up()` ran twice, from the
`<migration>` node and from `postInstall`, both times with the class's
version constant at 1.0.0.0 while the file on disk read 1.0.1.0; the
new step did not run and `<product>_n` was absent. The next "Upload A
New Plugin" of another plugin ran 1.0.1.0's `up()` from its own
`postInstall` (f-a12's re-runs) and the table appeared. Control:
1.0.1.0's files put in place by hand and
`php lib/pkp/tools/installPluginVersion.php` ran the 1.0.1.0 class and
made the table, and ran none of `upgrade.xml`'s steps. Kept script
`shared/playwright/checks/U62/I62/i62.js` (parts `web`, `cli`). No
pkp/pkp-lib issue found by search (2026-11-23). Live-probed 2026-11-30
(OJS, OMP, OPS `main`, lib/pkp `fb33ebb1b7`, two runs each): the same
upgrade, notice, two `up()` calls at 1.0.0.0, missing table and
next-upload repair, and the same control (fn-y); the control's tool
stops on a plugin whose `version.xml` names no class (A17).
Rule 18c: which copy of the install migration an upgrade request
loads. A row action loads its category from disk at the start
(`PluginRequiredPolicy` › `PluginRegistry::loadCategory($category)`),
so the replaced class is loaded whether the plugin is enabled or not;
every request loads the context's enabled generic plugins
(`Dispatcher::dispatch()` › `loadCategory('generic', true)`), so the
gallery's request loads the replaced class only for a plugin enabled
in the context it is sent from; `Installer::__construct()`'s
`loadAllPlugins()`, after the copy, loads the new class only when
nothing loaded the old one. Live-probed 2026-12-21 (Rules 18c, 20; OJS,
OMP, OPS `main`, OJS `66a863333d`, lib/pkp `9ad78fb9db`, two runs
each), as `admin` on a scratch journal, press or server, with a
two-release package (kept builder
`shared/playwright/checks/U62/I1221/pkg.js`): 1.0.1.0's `upgrade.xml`
names one migration calling `(new <C>Migration())->extra()`, a method
only 1.0.1.0's install migration has. Each class writes a marker line
when it loads and when it runs. A row's "Upgrade" › "Save" of 1.0.1.0,
for plugins ticked (A, D, E) and unticked (B) in the scratch context:
the request loaded the install migration as 1.0.0.0, the upgrade
migration threw `Error: Call to undefined method …::extra()`, and the
save failed as A23 says. The gallery, staged on PKP's `main` dataset
(a gallery list naming the 1.0.1.0 packages, served from the
application's own server, put in the gallery's cache; the campaign's
installs cannot download): G, ticked, was loaded by
`Dispatcher::dispatch` as 1.0.0.0 and its "Upgrade" › "OK" failed the
same way; H, unticked, was first loaded by `Installer::__construct`
after the copy as 1.0.1.0, the notice read "Successfully upgraded to
version 1.0.1.0" and its table `<product>_n` was made; G's second
"Upgrade" › "OK" found no copy loaded, succeeded with the same notice
and made the table. Kept script `shared/playwright/checks/U62/I1221/i1221.js`
(parts `upgrade`, `gallery`).
Issue report: [pkp-e2e#1108](https://github.com/pkp/e2e/issues/1108) ([docs/issues/U62-A14-plugin-upgrade-runs-replaced-install-step.md](../../../../docs/issues/U62-A14-plugin-upgrade-runs-replaced-install-step.md)).

<a id="fn-f-a15"></a>
**f-a15** — Live-probed 2026-11-23 (Rule 18; Side effects bullet 2;
OJS, OMP, OPS `main`, two runs each; f-a14's runs and a run of
scenario 5): the list's own `fetch-grid` after the upgrade's "Save"
held the replaced version's description ("version 1.0.0.0", not
"version 1.0.1.0") in 12 of 12 reads; a reload read the new one in 11
of 12 (OPS, one run, read the old one; the site's list read just after
held the new). The test servers are PHP's `cli-server` with
`opcache.enable` on and `opcache.revalidate_freq=2`; lib/pkp calls no
`opcache_invalidate()` after it replaces a plugin's files. With
`opcache.validate_timestamps=0` the old code would run until PHP
restarts: read from the configuration and the code, not driven.
Live-probed 2026-11-30 (OJS, OMP, OPS `main`, two runs each; f-a14's and
scenario 5's runs and f-a16's theme): right after the notice the row
showed the replaced version's description in 23 of 24 reads; one, the
theme's first upgrade on OMP's second run, already read "version
1.0.1.0". The list's own `fetch-grid` held the old one 6 of 6, and a
reload 3 s later the new one 6 of 6.

<a id="fn-f-a16"></a>
**f-a16** — `PluginHelper::upgradePlugin()` replaces the plugin's
folder and calls no `PKPTemplateManager::clearCssCache()` (read). A theme's `.less` style is served by the `css`
page op (`PageHandler::css()`, `$$$call$$$/page/page/css?name=…`),
which compiles it only when
`cache/<contextId>-<style>-<crc32(base URL)>.css` is missing and
otherwise serves that file, its `Last-Modified` the file's time; a
style a theme adds as a plain `.css` file is linked as it is and not
cached (read from `ThemePlugin::addStyle()`). `clearCssCache()` runs
on an application upgrade (`Upgrade::clearCssCache()`), a change of
the context's `themePluginPath` (`PKPTemplateManager::clearThemeTemplateCache()`),
the theme API's save (`PKPContextController`, `PKPSiteController`) and
"Delete Template Cache" (`AdminHandler::clearTemplateCache()`). The
gallery's "Upgrade" (`PluginGalleryGridHandler::installPlugin()`)
calls the same `upgradePlugin()`, per the code and not driven (A1). Live-probed
2026-11-30 (Rule 18a; Side effects bullet 2; OJS, OMP, OPS `main`, OJS
`25efce403b`, OMP `2b48ef97b`, OPS `6358403396`, lib/pkp
`fb33ebb1b7`; two runs each), as `admin` on a scratch journal, press
or server holding one published item (and on OJS its issue), with a
theme of our own built on "Default Theme" that adds one `.less` style
painting a colour and a selector per version, ticked and chosen in
"Appearance" › "Theme". The home page, About, search, the lost
password page and the item (and the issue) were read in a fresh
browser signed out and as a scratch Reader; every read painted, and
the served stylesheet carried, the same version on every page:
installed 1.0.0.0, 1.0.0.0 (the cache file written at the first read);
after the row's "Upgrade" to 1.0.1.0 ("Successfully upgraded to
version 1.0.1.0"), read 3 s later and again after a refused "Upload A
New Plugin" of 1.0.2.0, still 1.0.0.0, the cache file unchanged and
`Last-Modified` the first read's time; after "Delete Template Cache"
(the confirm "Are you sure you want to clear the cache of compiled
templates?" accepted, no notice), 1.0.1.0; after "Upgrade" to 1.0.2.0,
1.0.1.0 again; after "Save" on "Appearance" › "Theme" with nothing
changed, 1.0.2.0. Kept script
`shared/playwright/checks/U62/I30B/i30b.js` (part `theme`, with
`theme.js`, the package builder).
Issue report: [pkp-e2e#1120](https://github.com/pkp/e2e/issues/1120) ([docs/issues/U62-A16-upgraded-theme-keeps-old-styles.md](../../../../docs/issues/U62-A16-upgraded-theme-keeps-old-styles.md)).

<a id="fn-f-a17"></a>
**f-a17** — fn-y. `InstallPluginVersionTool::execute()` calls
`insertVersion()` first and then, with no `index.php` in the plugin's
folder, `new $fqcn()` with the class name built from `version.xml`'s
`<class>` alone; with no `<class>` the name ends in `\` and PHP
stops. The web loader (`PluginRegistry::instantiatePlugin()`) falls
back to `<Plugin>Plugin` and loads these plugins. Live-probed 2026-11-30
(OJS, OMP, OPS `main`, two runs each) on the installed copies:
`php lib/pkp/tools/installPluginVersion.php plugins/metadata/dc11/version.xml`
(three apps) and `…/plugins/generic/crossref/version.xml` (OJS, OPS)
exited 255 with
`PHP Fatal error: Uncaught Error: Class "\APP\plugins\generic\crossref\" not found`
(or `…\metadata\dc11\`); their `versions` rows read the same before and after (the tool
rewrote each unchanged). Read from this version's files: no `<class>`
and no `index.php` in `metadata/dc11` (three apps), OPS's
`generic/crossref`, OJS's `generic/usageEvent` and
`reports/reviewReport`, OMP's `reports/monographReport` and
`reports/reviewReport`; OJS's `generic/crossref` names `CrossrefPlugin`,
so the tool finishes there. Kept script
`shared/playwright/checks/U62/I30B/i30b.js` (part `cli`). On this
version: q6.
Issue report: [pkp-e2e#1121](https://github.com/pkp/e2e/issues/1121) ([docs/issues/U62-A17-command-line-plugin-installer-fatal-error.md](../../../../docs/issues/U62-A17-command-line-plugin-installer-fatal-error.md)).

<a id="fn-f-a19"></a>
**f-a19** — `PluginGalleryDAO::_handleRelease()` stores a release's
`<description>` elements only when present, then, for a compatible
release newer than any found before, passes `$release['description']`
to `GalleryPlugin::setReleaseDescription(array|string)`; with none,
`PHP Warning:  Undefined array key "description"` then
`Uncaught TypeError: PKP\plugins\GalleryPlugin::setReleaseDescription(): Argument #1 ($releaseDescription) must be of type array|string, null given`,
which `PluginGalleryGridHandler::loadData()` does not catch.
`$release['description'] ?? ''` (or skipping the release) would keep
the rest of the list. Live-probed 2026-12-07 (Rule 23; OJS, OMP, OPS
`main` and OJS stable-3_5_0, two runs each), with the list put into the
application's cache as td22 says: a list of three plugins whose
second's compatible release had no `<description>` made
`GET …/grid/plugins/plugin-gallery-grid/fetch-grid` answer 500 on
`publicknowledge`'s Settings › Website, as `admin` and as the manager
`manager.maya`, and on Administration › Site Settings; the tab held
"Loading" with its spinner and no notice. The same list with the
release's `<description>` in place listed the plugins (td22).

<a id="fn-f-a20"></a>
**f-a20** — `GalleryPlugin::getContactEmail(): string` returns
`getData('contactEmail')`, which `PluginGalleryDAO` leaves null when
the entry's `<maintainer>` has no `<email>`; `viewPlugin.tpl`'s
`{if $plugin->getContactEmail()}` (which prints the plain name when the
address is empty) then throws `TypeError: PKP\plugins\GalleryPlugin::getContactEmail(): Return value must be of type string, null returned`,
which `PluginGalleryGridHandler::viewPlugin()` does not catch.
`getContactInstitutionName(): string` is the same for a missing
`<institution>` (read from the code, not driven). The return types
came with "Coding standards: constants, typehints, etc" (pkp/pkp-lib
`58b127b62a`, 2024-06-27, in every 3.5.0 tag and on `main`), so the
behavior is a modernization-window decay (multi-app rule 6); `?string`
returns, or `?? ''`, would keep the details. `GalleryPlugin` and
`viewPlugin.tpl` are lib/pkp's, with no override in OJS, OMP or OPS.
Test run 2026-12-08 (Rule 25a; OJS `main`, scenario 6's list with
each `<maintainer>` holding `<name>` and `<institution>` only; the
test's first run and a probe the same day), on a scratch journal's Settings › Website › "Plugins" › "Plugin Gallery"
as `admin` and as the journal's Journal Manager: the list showed the
plugins, and pressing "Beacon Gallery Plugin" made
`GET …/$$$call$$$/grid/plugins/plugin-gallery-grid/view-plugin?rowId=1`
answer 500 (four times in the probe) and opened the dialog "Error", "An
unexpected error has occurred. Please reload the page and try again.",
"OK"; the server log held the `TypeError` above, from the compiled
`viewPlugin.tpl`. The same list with `<email>` added opened the
details (scenario 6, as it now runs, on OJS, OMP and OPS).

<a id="fn-f-a21"></a>
**f-a21** — `PluginGalleryGridCellProvider::getCellActions()` passes
the plugin's localized name through `htmlspecialchars()` both as the
link text and as the `AjaxModal` title; the modal escapes its title
again, so the window's `h1` (and the text its `aria-labelledby` names)
holds `&amp;amp;`, shown as `&amp;`, while the link text, escaped
once, reads right. The same double escape is the Sidebar arrows'
[A17 of Appearance & theming](U10-appearance-and-theming.md#a17).
Live-probed 2026-12-14 (Fields; Rule 25; OJS, OMP, OPS `main`, lib/pkp
`8b5643375d`, two runs each), with a list put into the application's
cache as td22 says, one entry named "U62 I1 Tools & Tricks Plugin":
the list's link read the name as written; the details window's heading
read "U62 I1 Tools `&amp;` Tricks Plugin", and no dialog answered to
the accessible name "U62 I1 Tools & Tricks Plugin", as `admin` on the
journal's and the site's list and as the scratch journal's Journal
Manager and Editor (OJS, OMP); a name without "&" headed its window as
given; the maintainer "Ana & Bo" and the instructions "Unpack &
enable." read "&". Kept script `shared/playwright/checks/U62/I1/i1.js`
(part `gallery`).

<a id="fn-f-a22"></a>
**f-a22** — The delete request registers every theme's `locale`
folder (`LazyLoadPlugin::register()` › `addLocaleData()`) before
`PluginGridHandler::deletePlugin()`'s `rmtree()` (fn-n). With
`[schedule] task_runner = On` (as `config.TEMPLATE.inc.php` ships it;
the test installs run `Off`), the web task runner then runs at the
request's end (`ScheduleServiceProvider::runWebBasedScheduleTaskRunnerOnShutdown()`)
when the interval (`task_runner_interval`, 60 s) is due, loads every
plugin again (`PKPScheduler::registerPluginSchedules()` ›
`loadAllPlugins()`), which empties the locale bundles, and the next
`__()` rebuilds them from the registered paths, the deleted
`locale.po` included: `PHP Warning: filemtime(): stat failed`
(LocaleBundle.php, LocaleFile.php), then
`Plugin APP\plugins\themes\default\DefaultThemePlugin failed to handle the hook PluginRegistry::categoryLoaded::themes`
with `Exception: Cannot read the file '…/locale/en/locale.po', probably permissions`
(from `DefaultThemePlugin`'s `__()`), then
`production.ERROR: Cannot read the file …` from
`ScheduledTask::execute()`'s `__()`, a task of that pass failing. The
incidental sighting's "once only" is the runner's interval, not the
plugin. Live-probed 2026-12-14 (Rule 21; Settings bullet 5; OJS, OMP,
OPS `main`, lib/pkp `8b5643375d`, two runs each), as `admin` with an
uploaded scratch theme shipping `locale/en/locale.po`: on PKP's `main`
dataset with the runner on and due (65 s with the "Delete" window open
and no request before "OK"), the theme's delete and, reinstalled, its
second delete each logged the lines above; a third delete right after
(the runner not due) logged nothing; the same theme without a `locale`
folder, the runner due, logged nothing; on the campaign's installs
(runner off) no delete logged anything. Every time the notice read
"Plugin "{name}" successfuly deleted", the request answered 200, the
row, the folder and the `versions` row went, and the next requests
(the list reloaded, then the home page) logged nothing. The mail
catcher was not read, so whether the task's error report
([System administration & jobs](U61-system-administration.md), Rule 22)
was sent is not known. Kept scripts
`shared/playwright/checks/U62/I1/i1.js` (part `delete`) and `theme.js`
beside it.

<a id="fn-f-a23"></a>
**f-a23** — fn-m. `Installer::executeAction()` catches only
`Exception` around a `<migration>`'s `up()`, so a PHP `Error` passes
it, passes `PluginHelper::upgradePlugin()`'s `catch (Throwable)` (which
removes the copied folder and rethrows), and is caught neither by
`UploadPluginForm::execute()`'s `catch (Exception)` nor by
`PluginGalleryGridHandler::installPlugin()`'s; the request answers 500
with an empty body. The same `catch (Exception)` in `executeAction()`
on stable-3_5_0 and stable-3_4_0, read from the code. Live-probed
2026-12-21 (Rules 18c, 20; OJS, OMP, OPS `main`, OJS `66a863333d`,
lib/pkp `9ad78fb9db`, two runs each; f-a14's package), as `admin` on a
scratch journal, press or server: the row's "Upgrade" › "Save" of
1.0.1.0 (POST `grid/settings/plugins/settings-plugin-grid/save-upload-plugin?function=upgrade`)
answered 500 with an empty body, and the server log read
`PHP Fatal error: Uncaught Error: Call to undefined method …Migration::extra()`;
no notice and no dialog, the "Upgrade Plugin" window still open with
one spinner and "Save" disabled, the folder gone, `versions` 1.0.0.0
`current=1`, the row present at once and gone after a reload of the
scratch list, the site's and publicknowledge's. The gallery's
"Upgrade" › "OK" of a plugin ticked there (POST
`grid/plugins/plugin-gallery-grid/upgrade-plugin`) answered 500, no
notice, the confirmation window still open, the folder gone. A step
that fails by throwing an `Exception` (f-a5's `abort`) gave "Upgrade
failed. ##…##" the same day, the row gone at once. Kept scripts
`shared/playwright/checks/U62/I1221/i1221.js` (parts `upgrade`,
`gallery`) and `shared/playwright/checks/U62/I62/i62.js` (part `web`).
Walked again 2026-12-24 for the issue report on `main` and
`stable-3_5_0`, three apps each: the same. A migration that ran before
the failing one stays applied; on 3.5 the gallery window's "OK" and
"Cancel" are greyed out. With
`display_errors = On` the save answers 200 with the error's text and the
window spins all the same (OPS).
Issue report: [pkp-e2e#1303](https://github.com/pkp/e2e/issues/1303) ([docs/issues/U62-A23-plugin-upgrade-php-error-window-spins.md](../../../../docs/issues/U62-A23-plugin-upgrade-php-error-window-spins.md)).

<a id="fn-f-omp1"></a>
**f-omp1** — fn-d. The one-press test predates the 2022 controller
renames (`git log -S singlePress` stops at `efe071fb2`, 2022-07-28), so
it reads as long-standing intent (multi-app rule 6). Live-probed
2026-09-27 at both ends: present on a one-press install, absent with
seven presses; OJS and OPS lists show the row with seven and six
contexts.

<a id="fn-f-omp2"></a>
**f-omp2** — fn-c: OMP `Application::getPluginCategories()`.
Live-probed 2026-09-27: td2.

<a id="fn-td1"></a>
**td1** — Live-probed 2026-09-27, three apps: as a scratch journal's
Journal Manager, Settings › Website › "Plugins" showed "Installed
Plugins" (open) and "Plugin Gallery", the title "Plugins" with "Search"
alone at its right, and the columns "Name", "Description", "Enabled";
the Site Administrator's header added "Upload A New Plugin".

<a id="fn-td2"></a>
**td2** — Live-probed 2026-09-27, three apps, as the Journal Manager
and on the site's list: the headings in the orders of the Fields
table; "No Items" under "Gateway Plugins"
everywhere and, on a preprint server, under "Payment Plugins",
"Public Identifier Plugins" and "Report Plugins".

<a id="fn-td3"></a>
**td3** — Live-probed 2026-09-27: "Usage event" under "Generic
Plugins", ticked, its box not pressable, in the Site Administrator's
list and absent from the Journal Manager's (OJS, OPS); on OMP present
on a one-press install, absent with seven presses (OMP1).

<a id="fn-td4"></a>
**td4** — Live-probed 2026-09-27, three apps: the filter is hidden on
arrival and after each search. "feed" left "Announcement Feed Plugin"
and "Web Feed Plugin" (OJS), "Web Feed Plugin" (OMP, OPS), every other
heading reading "No Items"; "FEED" the same, and Enter searched too; a
text matching nothing left every heading with "No Items"; "Block
Plugins" left that heading alone, and with "feed" too it read "No
Items"; "All Categories" with the box empty brought every row back.

<a id="fn-td5"></a>
**td5** — Live-probed 2026-09-27, three apps: ticked and locked, the
same for the Journal Manager and the Site Administrator: "Dublin Core
1.1 metadata", "TinyMCE Plugin", "Usage event" (Site Administrator),
the import/export and report plugins, and the OAI formats. No unticked
box is locked; a click on a locked box does nothing. The OAI rows of
this version: q4.

<a id="fn-td6"></a>
**td6** — Live-probed 2026-09-27, three apps, scratch journals X and
Y: X's Journal Manager ticked "Google Analytics Plugin": the notice
"The plugin "Google Analytics Plugin" has been enabled." at the top
right, ticked after a reload; Y's row and the site's stayed unticked.
Ticked on the site's list, X stayed ticked and Y unticked after a
reload; the site's tick was put back.

<a id="fn-td7"></a>
**td7** — Live-probed 2026-09-27, three apps: "Default Theme" unticked
with the "Disable" window's "OK" gave "The plugin "Default Theme" has
been disabled."; "Appearance" › "Theme" then offered an empty "Theme"
list and "Save"; the public pages showed unstyled (browser default
font, no style sheet); ticked again, the home page was styled again.

<a id="fn-td8"></a>
**td8** — Live-probed 2026-09-27, three apps: for the Journal Manager,
the Editor and the Production Editor (OJS, OMP), "Web Feed Plugin"'s
arrow opened "Settings" and closed on a second press, and the row lost
its arrow while unticked; "Google Scholar Indexing Plugin" had none.
The Site Administrator had an arrow on every row: "Settings", "Delete",
"Upgrade" on "Web Feed Plugin".

<a id="fn-td9"></a>
**td9** — Live-probed 2026-09-27, three apps, on Administration › Site
Settings › "Plugins": every row's arrow gave "Delete" and "Upgrade";
"Usage event" listed, ticked and locked, with no link of its own;
"Custom Block Manager", ticked, added "Manage Custom Blocks", gone again
once unticked. Ticking "Web Feed Plugin" and "Static Pages Plugin"
(OJS, OMP) there gave the enabled notice and left the site's front page
as it was; each was unticked again.

<a id="fn-td10"></a>
**td10** — Live-probed 2026-09-27, three apps, on the journal list, the
site's list and the wizard's: "Upload A New Plugin" with no line above
"Select plugin file"; "Upgrade Plugin" with its line; the asterisk,
"Drag and drop a file here to begin upload", "Upload File", and after
a file is up its name and "Change File"; "Cancel" and "Close" close
each window with no row changed. Dropping a file was not driven:
automation cannot start the uploader by a drop.

<a id="fn-td11"></a>
**td11** — Live-probed 2026-09-27, three apps: "Save" with no file
sent the form once; the window stayed open, the red notice "Please
ensure a file was selected for upload." showed at the top right, and
no row changed.

<a id="fn-td12"></a>
**td12** — Live-probed 2026-09-27, three apps: "Web Feed Plugin"
packed unchanged, and a scratch plugin at 1.0.0.0 while 1.0.1.0 was
installed, gave "Plugin already installed and up-to-date."; the
scratch plugin at 1.0.1.0 while 1.0.0.0 was installed gave "Plugin
already exists, but is newer than installed version. Please upgrade
instead". Each closed the window with an amber notice; no row and no
folder changed.

<a id="fn-td13"></a>
**td13** — Live-probed 2026-09-27, three apps: a folder with no
"version.xml" gave "The uploaded plugin archive does not contain a
folder that corresponds to the plugin name."; a "version.xml" of type
`core.…` gave "version.xml in plugin directory contains invalid
data."

<a id="fn-td14"></a>
**td14** — Live-probed 2026-09-27, three apps: a plain text file gave
"Cannot create phar '…', file extension (or combination) not
recognised or the directory does not exist", with the server path of
the uploaded temporary file; a text file named ".tar.gz" gave
"internal corruption of phar "…" (__HALT_COMPILER(); not found)" with
a system temporary path. The window closed and nothing was installed.

<a id="fn-td15"></a>
**td15** — Live-probed 2026-09-27, three apps, with the Web Feed
package (installed version equal to the package's) and a scratch
plugin: under a row's own "Upgrade", the same and an older version gave
"Plugin already installed, and is newer than the version available in
the gallery."; under "Google Scholar Indexing Plugin" "The version.xml
in the uploaded plugin contains a plugin name that does not fit the
name of the upgraded plugin."; under "Browse Block" "The uploaded
plugin does not fit the category of the upgraded plugin." Each closed
the window with an amber notice and left every box as it was.

<a id="fn-td16"></a>
**td16** — Live-probed 2026-09-27, three apps, with a scratch generic
plugin: 1.0.0.0 gave "Successfully installed version 1.0.0.0" (green,
top right), the row under "Generic Plugins", unticked, on every
journal's list, the wizard's and the site's; one whose code reports
itself enabled arrived ticked. 1.0.1.0 under "Upgrade" gave
"Successfully upgraded to version 1.0.1.0", each list keeping its box.
"Delete": the window as Rule 21 quotes it; "Cancel" sent nothing; "OK"
gave "Plugin "U62 K2 Test Plugin" successfuly deleted", the row gone
at once and after a reload from every journal's list and the site's,
the folder removed.

<a id="fn-td17"></a>
**td17** — Live-probed 2026-09-27, three apps: the Site
Administrator's arrow offers "Delete" on "TinyMCE Plugin", "Usage
event" (where listed), "Default Theme" and the locked metadata and OAI
rows (not pressed).

<a id="fn-td18"></a>
**td18** — Live-probed 2026-09-27, three apps, as the Journal Manager,
the Editor and the Production Editor (OJS, OMP) on Settings › Website
and as the Site Administrator there, on Site Settings and in the
Settings Wizard: "Plugin Gallery" held only "Loading" with a spinner,
still there 10 s later; no notice, no "Error" window. "Installed
Plugins" listed the same rows before and after. A Section Editor's
Settings › Website is the access-denied page, with no gallery request.
Mechanism fn-o, failure f-a1.

<a id="fn-td19"></a>
**td19** — Live-probed 2026-09-27, three apps (OJS in two runs), on a
scratch journal whose Site Administrator's manager role was ended on
Users & Roles: in the Settings Wizard the rows showed; ticking
"Google Analytics Plugin" left it unticked with no notice; unticking a
ticked plugin and "OK" left the "Disable" window open with its spinner,
still open 3 s later; after a reload both as before. "Web Feed
Plugin"'s arrow gave "Delete" and "Upgrade" alone. Settings › Website
typed opened on OJS, with no "Error" window and the same refusals, and
was the access-denied page on OMP and OPS.

<a id="fn-td20"></a>
**td20** — Live-probed 2026-09-27, three apps: the wizard's "Plugins"
held "Installed Plugins" and "Plugin Gallery"; "Google Analytics
Plugin" ticked there showed ticked on the journal's Website list, and
unticked there showed unticked in the wizard.

<a id="fn-td21"></a>
**td21** — Live-probed 2026-09-27, three apps: unticking "Web Feed
Plugin" and "Cancel" left the box ticked, with no notice and no
request, ticked after a reload; "OK" gave "The plugin "Web Feed
Plugin" has been disabled.", unticked after a reload.

<a id="fn-td22"></a>
**td22** — Live-probed 2026-12-07 (Rules 22, 25; Fields; Actors row 9;
OJS, OMP, OPS `main` and OJS stable-3_5_0, two runs each), on
`publicknowledge`'s Settings › Website › "Plugins" as `admin`: with no
list staged the tab held "Loading" (A1); with a gallery list of three
generic plugins put into the application's cache under the key
`PluginGalleryDAO::getCachedDocument()` reads
(`pluginGallery-<md5 of the address>`, by the kept script
`shared/playwright/checks/U62/I07B/gallery-cache.php`, removed after
each run), the tab showed "Plugin Gallery", "Search" and the columns
"Name", "Description", "Status", and listed the two plugins whose
release names this application's version, each with its summary and
an empty "Status", leaving out the one whose release names only
3.1.0.0. A name opened the details window: "Install", "v1.0.0.0
released on 2026-12-07" with the release's notes, the maintainer, the
home page and the description. Mechanism fn-o, fn-p. Kept script
`shared/playwright/checks/U62/I07B/i07b.js` (part `gallery`).

## Reference — entry points & surfaces

| Entry | Path | Atom |
|-------|------|------|
| Journal "Installed Plugins" list: enable/disable box | Settings › Website › "Plugins" › "Installed Plugins" (`management/settings/website#plugins`); grid `grid.settings.plugins.SettingsPluginGridHandler` | AFFM-044, GRID-077 (OJS), GRID-095 (OMP), GRID-104 (OPS) |
| A plugin's own row links | the row arrow | AFFM-045 |
| Row "Delete" | the row arrow, Site Administrator | AFFM-046 |
| Row "Upgrade" | the row arrow, Site Administrator | AFFM-047 |
| "Upload A New Plugin" | the list's top right, Site Administrator | AFFM-048 |
| Plugin Gallery filter | "Plugin Gallery" tab; grid `grid.plugins.PluginGalleryGridHandler` | AFFM-049, GRID-041 |
| Gallery plugin details | a name in the gallery (`viewPlugin`) | AFFM-050 |
| Gallery "Install" / "Upgrade" | the details window, Site Administrator (`installPlugin`, `upgradePlugin`) | AFFM-051 |
| Settings Wizard "Plugins" tab | Administration › "Hosted Journals" › "Settings wizard" › "Plugins" (`admin/wizard/{id}`) | AFFM-202 |
| Site "Installed Plugins" | Administration › "Site Settings" › "Plugins" (`admin/settings#plugins`); grid `grid.admin.plugins.AdminPluginGridHandler` | AFFM-228, GRID-006 |
| Site "Plugin Gallery" | the same tab's "Plugin Gallery" | AFFM-229 |
| "The plugin … has been enabled." / "… disabled." notices | after a tick or an untick | NOTIF-009, NOTIF-010 |
| Command-line plugin install | the server's shell: `php lib/pkp/tools/installPluginVersion.php plugins/{category}/{plugin}/version.xml` | — |
| Strict mode and gallery source | configuration file `[general]` `strict`, `[security]` `plugin_gallery_urls` | SET-052 |

## Reference — code anchors

- Grids: `lib/pkp/classes/controllers/grid/plugins/PluginGridHandler.php`;
  `<app>/controllers/grid/settings/plugins/SettingsPluginGridHandler.php`;
  `lib/pkp/controllers/grid/admin/plugins/AdminPluginGridHandler.php`;
  `lib/pkp/controllers/grid/plugins/{PluginGridRow,PluginGridCellProvider,PluginCategoryGridRow,PluginGalleryGridHandler,PluginGalleryGridCellProvider}.php`;
  `lib/pkp/controllers/grid/plugins/form/UploadPluginForm.php`.
- Policies: `lib/pkp/classes/security/authorization/PluginAccessPolicy.php`,
  `internal/PluginRequiredPolicy.php`, `internal/PluginLevelRequiredPolicy.php`,
  `CanAccessSettingsPolicy.php`, `UserRolesRequiredPolicy.php`.
- Plugins: `lib/pkp/classes/plugins/{Plugin,LazyLoadPlugin,ThemePlugin,ImportExportPlugin,ReportPlugin,PluginHelper,PluginGalleryDAO,GalleryPlugin,PluginRegistry}.php`;
  `lib/pkp/classes/site/VersionCheck.php`;
  `lib/pkp/plugins/generic/usageEvent/PKPUsageEventPlugin.php`;
  `<app>/plugins/generic/{customBlockManager,tinymce}`;
  `<app>/classes/core/Application.php` (`getPluginCategories()`).
- Pages and templates: `lib/pkp/pages/management/ManagementHandler.php`
  (`website()`), `lib/pkp/pages/admin/AdminHandler.php` (`settings()`,
  `wizard()`, `siteSettingsAvailability()`);
  `lib/pkp/templates/management/website.tpl`,
  `lib/pkp/templates/admin/{settings,contextSettings}.tpl`,
  `lib/pkp/templates/controllers/grid/plugins/{pluginGridFilter,pluginGalleryGridFilter,viewPlugin}.tpl`,
  `lib/pkp/templates/controllers/grid/plugins/form/uploadPluginForm.tpl`,
  `lib/pkp/templates/controllers/grid/gridRow.tpl`,
  `lib/pkp/templates/controllers/fileUploadContainer.tpl`.
- Tools: `lib/pkp/tools/installPluginVersion.php` (`InstallPluginVersionTool`).
- A theme's compiled styles: `lib/pkp/controllers/page/PageHandler.php`
  (`css()`), `lib/pkp/classes/template/PKPTemplateManager.php`
  (`clearCssCache()`).
- Configuration: `<app>/config.TEMPLATE.inc.php` `[general]`, `[security]`.
- Locale: `lib/pkp/locale/en/{manager,grid,common}.po` (`manager.plugins.*`,
  `grid.plugin.*`, `common.pluginEnabled`, `common.pluginDisabled`,
  `plugins.categories.*`); no app locale overrides these keys.
