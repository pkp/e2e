# A manager cannot save "Appearance" › "Setup" while the sidebar holds a turned-off or deleted block

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** `pkp/pkp-lib#3931` for `pkp/pkp-lib#3594` · [5f3be929e6](https://github.com/pkp/pkp-lib/commit/5f3be929e69f428774dfd0237f666c356859e2b3) · committed 2018-10-23, merged 2019-01-09 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#11859 (open), covering a block plugin that was uninstalled rather than turned off; it is a sub-issue of pkp/pkp-lib#11863
- **Tracked in** spec U09 [A15](https://github.com/pkp/e2e/blob/main/docs/specs/U09-custom-pages-and-blocks.md#a15) · spec U10 [A4](https://github.com/pkp/e2e/blob/main/docs/specs/U10-appearance-and-theming.md#a4)
- **Checked** 2026-12-31, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

Update 2026-12-31: walked again on `main` and 3.5, with two additions.
Deleting a custom block that is placed in the sidebar brings the same
refusal, although "Custom Block Manager" is still on, and on the site's
own "Setup" too (steps 17 to 26). And a page left open since before the
plugin was turned off goes on listing the block, so there even a changed
list is refused: untick that block, or load the page again and then
change the list (steps 12 to 16). The Proposed fix is unchanged; on
`main` it lets the save after a deleted block through.

## Summary

A manager turns off the plugin of a block that is placed in the
sidebar: "Custom Block Manager" for a custom block, or a block plugin
such as "Language Toggle Block". Or the manager deletes a custom block
that is placed there. From then on, every save on Settings › Website ›
"Appearance" › "Setup" (a new "Page Footer", say) is refused under
"Sidebar" with "The {name} block can not be found. Please make sure the
plugin is installed and enabled." Nothing on the tab is saved. A page
still open goes on listing that block; after a reload the block is gone
from the list, and the save is still refused. A site administrator who
deletes a block placed in the site's own sidebar meets the same refusal
there.

After a reload, the save goes through once the "Sidebar" list is
changed: a box ticked or unticked, or a block moved. That save also
takes the missing block out of the stored sidebar, without a word. When
a turned-off block's plugin is turned on again, the block comes back
unticked and stays out of the sidebar until the manager ticks it again.

## Impact

- **Lost**: no saved work, but no change on the tab can be saved, and
  the message names a block the list does not show. The way round
  also removes a turned-off block's place, and nothing tells the
  manager to tick it again later. The proposed fix keeps that last
  loss (see Proposed fix).
- **Who**: whoever manages the journal's (press's, server's) settings,
  once a block placed in the sidebar is deleted or has its plugin turned
  off; for the site's own sidebar, the site administrator. A new
  journal places no block; the manager places them on this tab.
  `pkp/pkp-lib#11859` is the same fault with the same fix, reported for
  an uninstalled block plugin. This report adds the turned-off and the
  deleted case, custom blocks, and a tried fix: one filter in each of
  two pkp-lib form classes.
- **Way round**: load the page again, then change the "Sidebar" list
  together with the change being saved. Ticking and unticking any listed
  block, or pressing any block's arrow, is enough. (On a page left open,
  unticking the missing block is enough.) That needs at least one block
  in the list. A journal (press, server) has several block plugins on by
  default, and the site's own list has "Language Toggle Block", which
  was enough there too. With every block plugin off, the list is empty:
  turn any block plugin on, which gives the list a box to tick. That
  serves a deleted block as well.

Medium, because changing the list gets round the refusal. It would be
higher if that way round were often missing, which happens only with
every block plugin off.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`. It places no block under
  "Sidebar"; "Language Toggle Block" is on and "Custom Block Manager"
  is off.

A custom block:

1. Sign in as `dbarnes` (password `dbarnesdbarnes`), the journal editor
   (press editor, preprint server manager).
2. Open Settings › Website › "Plugins" › "Installed Plugins". Under
   "Generic Plugins", tick "Custom Block Manager".
3. Press the row's arrow, then "Manage Custom Blocks", then "Add
   Block". Type "u09ir5 Our Partners" in the English "Block Name" box
   and "Partner list" in the English "Content" box, and press "Save".
   Close the window.
4. Open "Appearance" › "Setup". Under "Sidebar", tick
   "u09ir5-our-partners (Custom Block)" and press "Save".
5. Open "Plugins" › "Installed Plugins" and untick "Custom Block
   Manager". The window "Disable" asks "Are you sure you want to
   disable this plugin?"; press "OK".
6. Reload the page and open "Appearance" › "Setup". "Sidebar" no
   longer lists the block.
7. Type "u09ir5 footer" in the English "Page Footer" box and press
   "Save".

A block plugin, on the same journal:

8. Reload the page and open "Appearance" › "Setup". Under "Sidebar",
   tick "Language Toggle Block" and press "Save".
9. Open "Plugins" › "Installed Plugins", untick "Language Toggle
   Block" and press "OK".
10. Reload the page, open "Appearance" › "Setup", type "again" in the
    English "Page Footer" box and press "Save".

Turning the plugin back on:

11. Open "Plugins" › "Installed Plugins" and tick "Custom Block
    Manager". Reload the page and open "Appearance" › "Setup".

A page left open:

12. Under "Sidebar", tick "u09ir5-our-partners (Custom Block)" and press
    "Save".
13. Reload the page, open "Appearance" › "Setup" and leave it open.
14. In a second browser tab, open "Plugins" › "Installed Plugins",
    untick "Custom Block Manager" and press "OK".
15. Back in the first tab, type "ir1231d open page" in the English "Page
    Footer" box, tick another block under "Sidebar" and press "Save".
16. Untick "u09ir5-our-partners (Custom Block)" too and press "Save".

Deleting a placed block:

17. Tick "Custom Block Manager" again in the second tab.
18. In the first tab, reload the page and open "Appearance" › "Setup".
    Tick "u09ir5-our-partners (Custom Block)" and press "Save".
19. Open "Plugins" › "Installed Plugins". Press the arrow on "Custom
    Block Manager", then "Manage Custom Blocks"; on the row of the block,
    press the arrow, then "Delete", then "OK".
20. Reload the page and open "Appearance" › "Setup". "Sidebar" no longer
    lists the block.
21. Type " ir1231d deleted" at the end of the English "Page Footer" box
    and press "Save".

The site's own sidebar:

22. Sign in as `admin`. Under Administration › "Hosted Journals" (OMP
    "Hosted Presses", OPS "Hosted Servers"), create a second journal
    (press, server): with one alone, the site's settings have no
    "Appearance" › "Setup".
23. Open Administration › "Site Settings" › "Plugins", tick "Custom Block
    Manager" and add a block "ir1231d Site News" as in step 3.
24. Reload the page and open "Appearance" › "Setup". Tick
    "ir1231d-site-news (Custom Block)" and press "Save".
25. Open "Plugins" and delete the block as in step 19.
26. Reload the page and open "Appearance" › "Setup". Type "ir1231d site
    footer" in the English "Page Footer" box and press "Save".

**Expected**: steps 7, 10, 21 and 26 show "Saved" and keep the footer.
Step 15 is refused: the page still lists the block and posts it, so the
message is right. At step 11, "u09ir5-our-partners (Custom Block)" is
listed again, unticked. A save made while the block's plugin is off does not keep the block's
place, so the manager ticks it again (see Proposed fix).

**Observed**: step 7 is refused. Under "Sidebar", and at the form's
foot:

```
The u09ir5-our-partners block can not be found. Please make sure the plugin is installed and enabled.
Please correct one error.
Go to Sidebar: The u09ir5-our-partners block can not be found. Please make sure the plugin is installed and enabled.
```

The save (`PUT /api/v1/contexts/1`) answers 400 with
`{"sidebar":["The u09ir5-our-partners block can not be found. Please make sure the plugin is installed and enabled."]}`,
and after a reload "Page Footer" is empty. Step 8, which changes the
list, shows "Saved". Step 10 is refused the same way with "The
languagetoggleblockplugin block can not be found. Please make sure the
plugin is installed and enabled.". At step 11 the custom block is
listed unticked. Without the fix, step 8's save removed it, because it
changed the list. With the fix, step 7's save removes it.

Step 15 is refused with the message of step 7, although the list was
changed; the block is still listed and ticked. Step 16 shows "Saved".
Step 21 is refused with the message of step 7, and step 26, where the
save is `PUT /api/v1/site`, with "The ir1231d-site-news block can not be
found. Please make sure the plugin is installed and enabled.". After a
reload "Page Footer" does not hold what was typed.

## Cause

`PKPAppearanceSetupForm::__construct()`
(`lib/pkp/classes/components/forms/context/PKPAppearanceSetupForm.php`)
builds the "Sidebar" field. Its options are
`PluginRegistry::loadCategory('blocks', true)`, the enabled block
plugins only. A custom block is a block plugin that "Custom Block
Manager" registers, so all custom blocks drop out of the options when
that plugin is off.

The field's value, however, is the stored `sidebar` setting as it
stands (line 48, `$currentBlocks = (array) $context->getData('sidebar');`,
passed at line 90). So the field holds a name it offers no box for.
Deleting a custom block leaves such a name too:
`CustomBlockGridHandler::deleteCustomBlock()`
(`plugins/generic/customBlockManager/controllers/grid/`) removes the
block's settings and its entry in the plugin's `blocks`, not its name in
`sidebar`.
The page shows nothing for the stored name that has no box, and the form
posts it back with the rest of the value.

`PKPContextService::validate()` (lines 384–395) refuses every posted
`sidebar` name that is not an enabled block, with
`manager.setup.layout.sidebar.invalidBlock`. That rule is right: it
stops a client from placing a block that does not exist.

A save gets past the check only when the list was changed. ui-library
`FieldOptions.vue` keeps only the listed options in the value when the
ticked boxes or their order change (the `selectedValue` watcher, and
`updateValueOrder()` behind the arrows). That is why a changed list
saves, and why that save removes the block's place. On a page opened
before the plugin was turned off, the block is still among the options,
so a changed list keeps its name and the save is still refused.

The form and the check came together in 5f3be929e6, which moved the
sidebar from plugin hooks to the stored list for 3.2. f1c8bcaa38
(`pkp/pkp-lib#6683`, the options ordered by the stored list) and
6882fa48c8 (`pkp/pkp-lib#10529`, that ordering moved into
`FieldOptions.vue`) changed the options but not the value.

Reach:

- Any block plugin: custom blocks and "Language Toggle Block" walked;
  the other block plugins read in the code.
- An uninstalled block plugin: the same (read in the code; the case
  `pkp/pkp-lib#11859` reports).
- The site's own sidebar, Administration › "Site Settings" ›
  "Appearance" › "Setup": `PKPSiteAppearanceForm` passes
  `(array) $site->getData('sidebar')` the same way, and
  `PKPSiteService::validate()` refuses it the same way. Walked with a
  deleted block; a turned-off one read in the code.
- Reader pages. `PKPTemplateManager::displaySidebar()` prints only the
  enabled blocks, but `PKPTemplateManager` sets `hasSidebar` whenever
  the stored list is non-empty. So while the list holds only
  turned-off blocks, `header.tpl` gives the content area the
  `has_sidebar` class, although `footer.tpl` prints no sidebar. The
  default theme uses that class only for the home page highlights'
  top margin on wide screens; a theme that sizes its columns by it
  would show an empty column. Read in the code, not driven; other
  themes not read.

## Proposed fix

Give the "Sidebar" field only the placed blocks whose plugin is
enabled, in `PKPAppearanceSetupForm` and `PKPSiteAppearanceForm`
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/setup-save-refused-disabled-block/fix.diff),
paths relative to the app root):

```diff
-        $currentBlocks = (array) $context->getData('sidebar');
-
         $plugins = PluginRegistry::loadCategory('blocks', true);
 
+        // The placed blocks whose plugin is enabled. A disabled or removed
+        // block's name stays stored, but the field offers no option for it,
+        // and posting it back would fail PKPContextService::validate().
+        $currentBlocks = array_values(array_filter(
+            (array) $context->getData('sidebar'),
+            fn ($blockName) => isset($plugins[$blockName])
+        ));
```

and in `PKPSiteAppearanceForm`, the same filter on
`(array) $site->getData('sidebar')`.

The form then posts only what it shows, and the check stays as it is.
`displaySidebar()` already filters the stored list against the same
plugin registry when it prints the sidebar.

The fix keeps one loss: the next save of the tab drops a turned-off
block's place, and the manager ticks the block again once its plugin
is back on. The current code loses no less. The place goes at the
first save that passes, and only a save that changed the list passes.

Keeping the place would need the server to tell a turned-off block
from one that is gone. While "Custom Block Manager" is off its blocks
are not loaded at all, so their names look like those of an
uninstalled plugin, and `pkp/pkp-lib#11859` shows those should not
linger. Keeping the place would also change what a `PUT` of `sidebar`
stores. The filter needs neither.

Tried on `main` on the three apps: with the fix, steps 7, 10, 21 and 26
showed "Saved" and the footer was kept. A neighbour check placed both
blocks with their plugins on and saved a "Page Footer", then did the same
with two blocks on the site's own "Setup". The blocks stayed ticked and
in order, with the fix in and out.

**Alternatives**

- Merge the stored names the form does not offer back into the posted
  list on the server (in `PKPContextController::edit()` before
  `validate()`, or in the service's `edit()`), so the block returns to
  its place. A `PUT` would then store more than it sent, and no client
  could take a turned-off block out of the sidebar. Names of
  uninstalled plugins would stay for good and keep `hasSidebar` on,
  unless each name is looked up first (for custom blocks, in "Custom
  Block Manager"'s `blocks` setting). That is a REST API contract
  change.
- Let the check accept the names of installed block plugins that are
  turned off (`loadCategory('blocks', false)`). Custom blocks are not
  loaded while "Custom Block Manager" is off, so the custom-block case
  would still be refused. `FieldOptions.vue` would still drop the
  names on any list change, so the place would survive only saves that
  leave the list alone.
- Drop unlisted names in `FieldOptions.vue` when it mounts. That
  changes a shared component for every form, in a second repository,
  to cover a value the server form should not hand out.
- Remove a block from every sidebar when its plugin is turned off, or
  when a custom block is deleted. That misses uninstalled plugins and
  names stored before the fix, and needs a hook into every way a plugin
  is turned off.

**What goes with it**

- Other places with the same fault: the two forms above are the only
  ones that build the `sidebar` field. The "Theme" field
  (`PKPThemeForm`) has the same shape: enabled themes as options, the
  stored theme as value, refused with `manager.setup.theme.notFound`.
  Whether the active theme can be turned off was not checked, so it is
  left out.
- One thing the fix leaves: until the tab is next saved, a deleted
  block's name stays stored, and a new custom block given the same name
  takes the old place in the sidebar at once (spec U09
  [A2](https://github.com/pkp/e2e/blob/main/docs/specs/U09-custom-pages-and-blocks.md#a2)).
  Taking the name out of `sidebar` in `deleteCustomBlock()` as well would
  end that; not tried.
- Stored data: no repair is needed for the save. Names already stored
  stay until the next save of the tab, and keep `hasSidebar` on until
  then (Reach). An upgrade step could clear them at once (not written).
- Backport: on `stable-3_5_0` the diff applies with a one-line offset
  (checked with `git apply --check`). `stable-3_4_0` and
  `stable-3_3_0` carry the backports of `pkp/pkp-lib#10529`
  (bf4ee40bcd, 633c254ba3), so they build the field as `main` does and
  take the same change. 3.3 supports PHP 7.3, so it needs
  `function ($blockName) use ($plugins)` instead of `fn`. Not tried on
  any of the three.
- Guard: an e2e scenario that turns off a placed block's plugin and
  saves "Page Footer" (a **Planned** item in specs U09 and U10).

Small: one filter in each of two form classes, no data repair.

## Evidence

- The kept scripts walk the Steps:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/setup-save-refused-disabled-block/walk.js)
  takes steps 1 to 11, and
  [more.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/setup-save-refused-disabled-block/more.js),
  after it on the same install, steps 12 to 26; their helpers are in
  `lib.js` and `customblock.js` beside them.
  [neighbour.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/setup-save-refused-disabled-block/neighbour.js)
  is the neighbour check, run on a fresh install with the fix in and out.
  On an install freshly loaded from the default dataset, from a pkp-e2e
  checkout (`<feature>` names the set of test installs, `<id>` the output
  folder):
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/setup-save-refused-disabled-block/walk.js`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. The fix:
  `node bin/try-fix.js apply shared/playwright/checks/issues/setup-save-refused-disabled-block/fix.diff ojs omp ops`.
- The walks ran on PostgreSQL; nothing here depends on the database.
  Datasets: pkp/datasets bb3985ed (2026-12-30). 3.5 showed the same as
  `main` at every step. `walk.js` types the step 10 footer as " again",
  added to the empty box; at step 15 `more.js` ticks the first unticked
  block of the list. After step 26 it walks the way round on the site's
  own "Setup" (`main`, the three apps): "Language Toggle Block" ticked
  with the footer, "Saved".
- Not driven: a turned-off block on the site's sidebar; an uninstalled
  block plugin; block plugins other than "Language Toggle Block"; the way
  round by an arrow; an empty "Sidebar" list, and turning a block plugin on to fill
  it (read in the code); the reader pages with only
  turned-off blocks stored; the fix on 3.5, 3.4 and 3.3.
- Code reads. `main` and 3.5: `PKPAppearanceSetupForm::__construct()`,
  `PKPSiteAppearanceForm::__construct()`, the `sidebar` checks in
  `PKPContextService::validate()` and `PKPSiteService::validate()`,
  `PKPTemplateManager` (`hasSidebar`, `displaySidebar()`), lib/pkp
  `templates/frontend/components/header.tpl` and `footer.tpl`, the
  default theme's styles (`has_sidebar` only in
  `styles/components/swiper.less`), `PKPThemeForm` and the
  `themePluginPath` check, and ui-library `FieldOptions.vue` (the
  `selectedValue` watcher, `updateValueOrder()`, `mounted()`), and the
  Custom Block Manager's `CustomBlockGridHandler::deleteCustomBlock()`,
  which is the same on 3.4 and 3.3 (plugin commits 61387136c6 and
  239220fd64).
  `stable-3_4_0` and `stable-3_3_0` (`git show origin/<branch>:` in
  lib/pkp and lib/ui-library): `PKPAppearanceSetupForm` reads
  `$currentBlocks`, builds the options from `loadCategory()` in
  registry order and passes `$currentBlocks` unfiltered as the value.
  `PKPSiteAppearanceForm` passes `(array) $site->getData('sidebar')`.
  Both services carry the same `invalidBlock` check, and
  `FieldOptions.vue` filters the value only in the `selectedValue`
  watcher. `git merge-base --is-ancestor` puts bf4ee40bcd on
  `stable-3_4_0` and 633c254ba3 on `stable-3_3_0`.
- Introduced: `git blame` on the value line gives f1c8bcaa38, which
  only renamed `(array) $context->getData('sidebar')` to
  `$currentBlocks`. The check's lines blame to e3f570bc37, a PSR-12
  reformat. `git log -S` on the check gives 5f3be929e6, which added the
  form with `'value' => (array) $context->getData('sidebar')` and the
  check together (first tagged in `3_2_0-0`).
- Upstream search (pkp/pkp-lib, pkp/ojs, pkp/ui-library, and for the
  deleted block pkp/customBlockManager on 2026-12-31): "block can not be
  found", custom block deleted sidebar, `deleteCustomBlock`, sidebar
  block disabled plugin, `invalidBlock`, sidebar appearance save block
  plugin enabled, `PKPAppearanceSetupForm` sidebar, `FieldOptions`
  orderable value. Read and not the same fault:
  `pkp/pkp-lib#4318` (closed; turned-off blocks still offered, 3.1),
  `pkp/pkp-lib#6683` and `pkp/pkp-lib#10529` (closed; the order of the
  blocks).
- Tips (2026-12-31). `main`: OJS 8de502dab7 with ui-library 2d8999b9, OMP
  7671666964 and OPS 824447c283 with ui-library f8f56a67, all with
  lib/pkp df3295ba5e and customBlockManager 8ad05b0990. `stable-3_5_0`:
  OJS 1838d13871 and OMP 079b6c4f89 with ui-library 0f33b2fc, OPS
  807f78b9f5 with ui-library 71c96fb7, all with lib/pkp 8b5600c3fc and
  customBlockManager 5e2abd3e0e. `stable-3_4_0`: OJS de05379a4d, OMP
  6647ac79c, OPS 41b29a3db3, lib/pkp 9291a7c93e. `stable-3_3_0`: OJS
  6cf2a862e6, OMP a7c77286c, OPS 7d64ebd691, lib/pkp 5dcf8d6e51. On 3.4
  and 3.3 `FieldOptions.vue` was read on 2026-10-01, at ui-library
  ee684b34 and 96959f9e.
