# A custom block named like a plugin or theme switches it on when added and off when deleted

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** no PR, for bug 4887 of pkp's former tracker · [37642f1899](https://github.com/pkp/ojs/commit/37642f18993544183991844de8ff0ded13d45eee) · 2010-07-27 · Alec Smecher (asmecher)
- **Upstream**
  - pkp/pkp-lib#6637 (open), this report's origin; no pull request names it.
  - pkp/customBlockManager#17 (open). It asks for generated block names, and a comment there shows a block named "crossrefplugin" switching that plugin on.
  - pkp/customBlockManager#60 (open PR, 2020, for 3.1). It generates block names, which would cover this too.
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `pkp/pkp-lib#6637`
- **Checked** 2026-12-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A manager who gives a custom block the one-word name of an installed
plugin or theme, such as "WebFeedPlugin", ties the two together. Adding the
block switches the plugin on if it was off. Deleting the block switches it
off, and nothing on screen says so.

The worst case is the theme in use: after a block named
"DefaultThemePlugin" is deleted, every public page of the journal appears as
plain unstyled text. With "WebFeedPlugin" the journal's news feeds answer
"404 Not Found".

The manager can put it right on the "Plugins" tab, by ticking what went off
or unticking what came on. Capital letters make no difference, but "Web Feed
Plugin", with spaces, is safe, so few blocks meet this.

## Impact

- **Lost**: what the plugin or theme does for readers, until someone
  notices. With the theme, the text and links of every page stay, but its
  whole design is gone.
- **Who**: a manager who types a plugin's internal name as a block's name.
  No screen shows these names.
- **Way round**: the plugin or theme comes back with its other settings. An
  unwanted plugin can be unticked without losing the block.

Medium: readers can lose the site's design or its feeds, but only after a
rarely typed name, and one tick brings them back. It would be high if
ordinary block names did this.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`. In it "Web Feed Plugin", "Default
  Theme" and "Language Toggle Block" are ticked, and "Custom Block Manager"
  and "Google Analytics Plugin" are not.

Deleting a block switches a plugin off:

1. Sign in as `rvaca` (password `rvacarvaca`), the journal manager (press
   manager, preprint server manager).
2. Open Settings › Website › "Plugins" › "Installed Plugins" and tick
   "Custom Block Manager".
3. Press its arrow, then "Manage Custom Blocks", then "Add Block". Type
   "WebFeedPlugin" in "Block Name" and "Our feeds" in "Content", and
   press "Save".
4. Press the new row's arrow, then "Delete", then "OK".
5. Open Settings › Website › "Plugins" again and read "Web Feed Plugin".
6. Signed out, open
   `/index.php/publicknowledge/en/gateway/plugin/WebFeedGatewayPlugin/rss2`.

Deleting a block switches the theme off:

7. In "Manage Custom Blocks", add a block named "DefaultThemePlugin" with
   the content "About our look", then delete it.
8. Open Settings › Website › "Plugins" again and read "Default Theme".
   Signed out, open the journal's home page.
9. Tick "Default Theme" again and reload the home page.

Adding a block switches a plugin on:

10. In "Manage Custom Blocks", add a block named "GoogleAnalyticsPlugin"
    with the content "Visits".
11. Open Settings › Website › "Plugins" again and read "Google Analytics
    Plugin".

A block takes a built-in block's place:

12. In "Manage Custom Blocks", add a block named
    "LanguageToggleBlockPlugin" with the content "Choose a language".
13. Open Settings › Website › "Appearance" › "Setup" and read the
    "Sidebar" list.

**Expected**: "Web Feed Plugin" and "Default Theme" stay ticked, the feed
opens and the home page keeps its design; "Google Analytics Plugin" stays
unticked; "Sidebar" offers "Language Toggle Block" beside the new custom
block.

**Observed**:

- Step 5: "Web Feed Plugin" is unticked. Step 6 answers "404 Not Found".
- Step 8: "Default Theme" is unticked, and the home page is black text on
  white with blue links, without the theme's stylesheets. Article pages (a
  press's book pages, a server's preprint pages) and "Login" are the same.
  Step 9 brings the design back.
- Step 11: "Google Analytics Plugin" is ticked.
- Step 13: "Language Toggle Block" is gone from the list, and
  "languagetoggleblockplugin (Custom Block)" stands there instead.

Control: adding and deleting "Our Partners" and "Friends" changes no
plugin.

## Cause

Every plugin keeps its settings in `plugin_settings` under its name, so the
name must be unique. An installed plugin's name is set in its code, by
default its class name (`LazyLoadPlugin::getName()`), and settings are
stored under it in lower case. A custom block's name is typed by a user:
`CustomBlockPlugin::getName()` (pkp/customBlockManager, line 60) returns the
name made from the block's title.

`CustomBlockForm::execute()` makes that name when a block is first saved
(lines 105 to 108) and compares it only with the other custom blocks:

```php
$blockName = preg_replace('[^a-z0-9\-\_.]', '', Str::of($this->getData('blockTitle')[$locale])->lower()->kebab());
if (in_array($blockName, $blocks)) {
    $blockName = uniqid($blockName);
}
```

"WebFeedPlugin" becomes `webfeedplugin`, the name of the Web Feed
plugin, and from then on both use the same rows:

- Adding the block calls `$plugin->setEnabled(true)` (line 115), which
  writes the plugin's `enabled` setting.
- `CustomBlockGridHandler::deleteCustomBlock()` (line 241) deletes the
  `enabled` row, so `VersionDAO::getCurrentProducts()` no longer finds the
  plugin enabled. For the theme in use,
  `PKPTemplateManager::getActiveTheme()` then finds none.
- For a sidebar block, `PluginRegistry::register()` (line 83) refuses a
  second plugin of the same name in the `blocks` category. The custom
  block is registered first, so the built-in one is left out.
- On `main` only, templates are found by the plugin's name too
  (`Plugin::getTemplateViewNamespace()`). While "Google Analytics Plugin" was
  on, the block of that name was missing from the public pages although it
  was ticked under "Sidebar"; it appeared once the plugin was unticked.

The plugin's first version kept the names apart: `getName()` returned the
typed name followed by `CustomBlockPlugin`.
[1e97f65474](https://github.com/pkp/ojs/commit/1e97f65474e46bb73a81fcdcbd132dcbbb1d7be6),
a refactoring for lazy loading, removed that method, and all blocks then had
the same name. 37642f1899 repaired this by adding `getName()` again, but it
now returned the typed name alone.

`pkp/pkp-lib#6637` places the start in `pkp/pkp-lib#5619` (2020). That
change made the name from the title; before it the manager typed the name
itself, and "WebFeedPlugin" was accepted then too.

Reach (read in the code):

- The plugins that depend on `enabled`: those with `lazy-load` in their
  `version.xml` (most generic plugins, the sidebar blocks, the themes), and
  those that check `getEnabled()` themselves, such as Crossref. Payment,
  import/export, report and OAI format plugins load whatever that setting
  says.
- The site's own blocks, which share the site-wide plugins' rows.

## Proposed fix

Give a custom block a name that no plugin named after its class can have. A
PHP class name cannot hold a hyphen. A block name of several words usually
has one already ("our-partners"); a name without one gets a prefix
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/custom-block-shares-plugin-settings/fix.diff);
its paths are relative to the app, `plugins/generic/customBlockManager/…`,
so a PR on pkp/customBlockManager applies it with `git apply -p4`):

```diff
             $blockName = preg_replace('[^a-z0-9\-\_.]', '', Str::of($this->getData('blockTitle')[$locale])->lower()->kebab());
+            // The block's settings are stored under this name in plugin_settings, beside those of
+            // the installed plugins. Those are named after their class, and a class name cannot
+            // hold a hyphen, so a hyphen keeps the two apart.
+            if (!str_contains($blockName, '-')) {
+                $blockName = 'block-' . $blockName;
+            }
             if (in_array($blockName, $blocks)) {
```

This is the first of the three solutions `pkp/pkp-lib#6637` suggests, a
prefix, used only where it is needed. It applies to new blocks, so no stored
name changes, and it also covers a plugin installed later. A plugin may
return a name of its own with a hyphen; none shipped with the three apps
does.

Tried on `main` on the three apps: with the fix, the Steps left every plugin
and the theme as they were, the feed and the design included, and "Sidebar"
offered "Language Toggle Block" beside the custom block. As a check of
ordinary names, "Our Partners", "Friends" and a second "Friends" were added,
placed and deleted, once without the fix and once with it. Both times the
home page showed the same blocks and no plugin changed. The one difference
is the name "block-friends" instead of "friends", and with it that block's
element id on the public pages (`customblock-block-friends`).

**Alternatives**

- Refuse a plugin's name in the form, the issue's second suggestion. A
  check against the installed plugins has to load the disabled ones too, and
  misses a plugin installed later. Refusing names that end in "Plugin"
  misses `EidosTheme`, which OJS `main` ships. Either way the manager must
  reword a title for an identifier they never chose.
- Keep the blocks' data in one array under Custom Block Manager's own name,
  the issue's third suggestion. The settings would no longer clash, but the
  block would still be registered under its name, so it would still take a
  built-in block's place, and existing blocks need an upgrade migration.
- Add the suffix in `getName()`, as in 2009. It covers existing blocks, but
  their settings and their place under "Sidebar" are stored under the
  present name, so it needs a migration too.

**What goes with it**

- The list and "Sidebar" show the name rather than the title, so a block
  titled "Friends" would read "block-friends" there until
  [U09-A1-custom-block-listed-by-made-up-name.md](https://github.com/pkp/e2e/blob/main/docs/issues/U09-A1-custom-block-listed-by-made-up-name.md)
  is fixed. The two are best done together.
- The fix of
  [U09-A4-A13-custom-block-stuck-with-unusable-name.md](https://github.com/pkp/e2e/blob/main/docs/issues/U09-A4-A13-custom-block-stuck-with-unusable-name.md)
  changes the same lines, so whichever of the two diffs comes second has to
  be merged by hand. The hyphen check then belongs below that fix's
  `custom-block` fallback.
- A block that already shares a plugin's name keeps it. To free it, the
  manager deletes it, ticks the plugin again and adds the block anew.
- Backport: on 3.5 `patch` places the diff with an offset, while `git apply`
  refuses it (the fix was not walked there). On 3.4 and 3.3 the line above it
  differs, so the same lines are placed by hand.
- Guard: the plugin's Cypress test (`cypress/tests/functional/CustomBlocks.cy.js`)
  adding and deleting a block named "WebFeedPlugin" and reading "Web Feed
  Plugin" in the list.

Small: a few lines in one place, with no stored data to repair.

## Evidence

- Kept scripts, which take the Steps through the screens:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/custom-block-shares-plugin-settings/walk.js)
  (all but steps 7 to 9) and
  [reach.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/custom-block-shares-plugin-settings/reach.js)
  (steps 7 to 9, the plugin unticked while its block is kept, and the name in
  lower and upper case), with `lib.js` beside them. From a pkp-e2e checkout
  (`<feature>` names the set of test installs, `<id>` the output folder):
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/custom-block-shares-plugin-settings/walk.js`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5; `reach.js` the same way.
  `MODE=neighbour` in front of `walk.js` is the check of ordinary names.
- `walk.js` ran on installs freshly loaded from pkp/datasets c2e54fb
  (2026-12-29). `reach.js` ran on copies of those installs, with the blocks
  of the earlier walk deleted and the plugins ticked as in the dataset. Both
  ran on the three apps of `main` and 3.5, on PostgreSQL and PHP 8.3. MySQL
  not checked; nothing here depends on the database.
- After the last step `walk.js` also places the "LanguageToggleBlockPlugin"
  block, reads it on the home page and deletes it: "Language Toggle Block"
  is then unticked too.
- With the plugin unticked and the block kept, the block stayed in the list
  and on the home page, "Edit" and the "Sidebar" save worked, and neither
  these nor a later "Delete" ticked the plugin.
- The fix: `node bin/try-fix.js apply shared/playwright/checks/issues/custom-block-shares-plugin-settings/fix.diff ojs omp ops`.
- Not driven: the site's own blocks (the dataset has one context, so
  Administration › "Site Settings" has no "Plugins" tab); the fix on 3.5; on
  `main`, a plugin whose own templates a block of its name might replace.
- Code reads. `main` and 3.5: `CustomBlockForm::execute()`,
  `CustomBlockGridHandler::deleteCustomBlock()`, `CustomBlockPlugin`,
  `CustomBlockManagerPlugin::register()`, `PluginSettingsDAO` (names in
  lower case), `LazyLoadPlugin`, `PluginRegistry::register()`,
  `VersionDAO::getCurrentProducts()`, `PKPTemplateManager::getActiveTheme()`,
  and every `getName()` and `version.xml` of the three apps' plugins. The
  name-based templates: `Plugin::getTemplateViewNamespace()` on `main`; 3.5,
  3.4 and 3.3 find a template by the plugin's folder. 3.4 and 3.3, with
  `git show`: the same `in_array()` check after Stringy's
  `toLowerCase()->dasherize()`, the same `setEnabled(true)` and
  `deleteSetting(…, 'enabled')`, and in lib/pkp the same naming, registry
  check and enabled-plugins query.
- Introduced: 816cb8e3fd (2009-07-22) added the plugin to pkp/ojs with the
  suffix. pkp/customBlockManager starts in 2014 (872a671) with the bare name.
  Bug 4887's text was not read (the old tracker is closed).
- Upstream search 2026-12-30 (pkp/pkp-lib, pkp/customBlockManager,
  pkp/ojs, pkp/ui-library): custom block `plugin_settings`, custom block
  same name plugin, plugin disabled after deleting custom block, custom
  block enables plugin, `CustomBlockForm`, `CustomBlockPlugin`.
- Tips: `main` OJS 8d2302c8f6, OMP b02d83db0c, OPS e3793c3433, lib/pkp
  df3295ba5e, customBlockManager 8ad05b0990; `stable-3_5_0` OJS
  1838d13871, OMP 079b6c4f89, OPS 807f78b9f5, lib/pkp 8b5600c3fc,
  customBlockManager 5e2abd3e0e; `stable-3_4_0` OJS de05379a4d, OMP
  6647ac79c9, OPS 41b29a3db3, lib/pkp 9291a7c93e, customBlockManager
  61387136c6; `stable-3_3_0` OJS 6cf2a862e6, OMP a7c77286ce, OPS
  7d64ebd691, lib/pkp 5dcf8d6e51, customBlockManager 239220fd64.
