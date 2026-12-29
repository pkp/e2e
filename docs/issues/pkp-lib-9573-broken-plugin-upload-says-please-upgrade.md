# Plugins: "Upload A New Plugin" refuses a newer version of a plugin that no longer loads, saying "Please upgrade instead"

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code; the notice for a newer version differs)
- **Introduced** not traced to one change. The upload has refused every plugin with a version record since it was added in pkp/ojs [ab8022c5d0](https://github.com/pkp/ojs/commit/ab8022c5d04720932bd02778ee182b06c8e7df08) (2008-10-20); `pkp/pkp-lib#5027` · [655261f1c9](https://github.com/pkp/pkp-lib/commit/655261f1c9998fd3a198646010bef43435ef042c) · 2019-08-29 · Alec Smecher (asmecher) made an exception for a plugin whose folder is gone
- **Upstream** pkp/pkp-lib#9573 (open), this report's origin, which also asks for plugins that do not load to be shown in the list with their own actions; that wider wish is not covered here
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), the row of `pkp/pkp-lib#9573`
- **Checked** 2026-12-29, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A plugin whose main file is missing, or whose code no longer works with the
application's version, drops out of "Installed Plugins". No notice says so.
The Site Administrator then cannot repair it by uploading a newer version:
"Upload A New Plugin" answers "Please upgrade instead", but "Upgrade" is an
action of the plugin's line in the list, which is gone. The version that was
installed is refused too, with "Plugin already installed and up-to-date."

The plugin stays off everywhere until someone repairs it. On screen, only the
Plugin Gallery can, and only when it lists a newer version. Otherwise the
plugin's folder has to be deleted on the server before the upload is
accepted. That can leave the database without the new version's changes, and
it fails for some themes.

This report is about the refused upload. Showing plugins that do not load in
the list is the pkp issue's wider wish.

## Impact

- **Lost**: what the plugin does, on every journal, press or server of the
  installation. Only the server's log records that it dropped out.
- **Who**: Site Administrators whose plugin's folder is still there but does
  not load: an old plugin copied into a newer application, a copy that was
  interrupted, or files deleted by hand to get a site working again.
- **Way round**: the Plugin Gallery's "Upgrade", when it is offered. After
  deleting the folder and uploading instead:
  - a newer version's own upgrade steps are skipped. The tables or data
    changes they make are missing, the version counts as installed, and
    nothing runs them later;
  - on a journal or preprint server, a theme that creates database tables
    when it is installed fails with "Installation failed. DB: …", and the
    uploaded files are deleted again.

Medium: the upload fails for every plugin in this state, but the state needs
a folder left behind with code that does not run, and most plugins can be
repaired with access to the server. A way to reach it in ordinary use, or no
way round for a common plugin, would make it high.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS, OMP or OPS), and access to the
  application's folder on the server.
- A copy of the folder `plugins/generic/googleAnalytics`, kept outside the
  application, to put back at the end.
- A newer version of that plugin: in a second copy, change
  `<release>1.0.0.0</release>` to `<release>1.0.1.0</release>` in
  `version.xml`, and pack the folder with
  `tar -czf googleAnalytics-1.0.1.0.tar.gz googleAnalytics`.

Steps:

1. Sign in as `admin` and open Settings › Website
   (`/index.php/publicknowledge/management/settings/website`), "Plugins".
2. Under "Generic Plugins", tick the "Enabled" box of "Google Analytics
   Plugin". The arrow beside its name offers "Upgrade".
3. On the server, delete the file
   `plugins/generic/googleAnalytics/GoogleAnalyticsPlugin.php` and leave the
   folder. [On 3.3, empty the folder instead.]
4. Reload the page, open "Plugins" and look for "Google Analytics Plugin".
5. Press "Upload A New Plugin", then "Upload File", choose
   `googleAnalytics-1.0.1.0.tar.gz` and press "Save".
6. Reload the page and open "Plugins" again.

Put the folder back afterwards. If the upload succeeded, as it does with the
fix, reload the dataset's database too: it now records version 1.0.1.0, and
the same upload would no longer be a newer one.

**Expected**: step 5 puts version 1.0.1.0 in place of the broken files, and
at step 6 "Google Analytics Plugin" is listed again, still ticked.

**Observed**: at step 4 the plugin is not in the list. Step 5 closes the
window and shows an error notice:

```
Plugin already exists, but is newer than installed version. Please upgrade instead
```

Nothing changes on the server, and at step 6 the plugin is still not listed.
The server's log has, each time the application tries to load the plugin
(`main`, PHP 8.3):

```
Instantiation of the plugin generic/googleAnalytics has failed
Error: Failed opening required '…/plugins/generic/googleAnalytics/index.php'
```

The same happens when the folder is empty, and when the file is present but
its class extends one the application no longer has. A package of the same
version, 1.0.0.0, is refused at step 5 with "Plugin already installed and
up-to-date."

With the whole folder deleted at step 3, step 5 succeeds.

## Cause

`PluginHelper::installPlugin()` (`lib/pkp/classes/plugins/PluginHelper.php`,
line 229) refuses the upload when the plugin has a current version record and
its folder exists:

```php
if ($installedPlugin && is_dir($destinyPath)) {
```

The refusal points to "Upgrade" in the plugin list, so it is right only for a
plugin the list shows. A folder on disk does not make sure of that. The list
(`PluginGridHandler::loadCategoryData()`) holds what
`PluginRegistry::loadCategory()` could load. `instantiatePlugin()` returns
null for a plugin whose main class is missing or fails, and `register()`
leaves out one that throws; both only write to the server's log.

`pkp/pkp-lib#2956` (Plugin Gallery) and `pkp/pkp-lib#5027` (upload) dealt
with a plugin whose folder is missing. For a folder that is there and does
not load, the upload has no way through, and the gallery has one only for a
newer version: `GalleryPlugin::getCurrentStatus()` compares versions and
looks for the folder, so at the same version it shows "Up to date" and no
button.

Deleting the folder gets past the refusal, but `installPlugin()` then treats
the plugin as a new one:

- It never reads the package's `upgrade.xml`; only `upgradePlugin()` does.
- It runs the plugin's install migration again
  (`Installer::postInstall()`, `Plugin::updateSchema()`). A migration that
  creates its tables without a check fails on the ones already there, and the
  `catch` deletes the plugin's folder. A theme on OJS and OPS fails this way.
  "Static Pages Plugin" (OJS, OMP) fails in the same place, but the failure
  is hidden and the upload is reported as a success, for the reason
  [U62-A12](https://github.com/pkp/e2e/blob/main/docs/issues/U62-A12-plugin-install-step-fails-reported-installed.md)
  gives.

## Proposed fix

In `installPlugin()`, decide by whether the plugin is in the list, not by
whether its folder exists. A recorded plugin that is not listed is upgraded
by a newer version, through `upgradePlugin()`, and gets its files back from
the same version, without the installer
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/broken-plugin-upload-says-please-upgrade/fix.diff),
`lib/pkp` only):

```diff
-            if ($installedPlugin && is_dir($destinyPath)) {
-                throw new Exception(
-                    $installedPlugin->compare($pluginVersion) < 0
-                        ? __('manager.plugins.pleaseUpgrade')
-                        : __('manager.plugins.installedVersionNewest')
-                );
+            if ($installedPlugin) {
+                $category = substr($pluginVersion->getProductType(), strlen('plugins.'));
+                $comparison = $installedPlugin->compare($pluginVersion);
+                // A plugin that can't be loaded isn't in the plugin list, so it can only be upgraded or restored from here
+                $isListed = Arr::first(
+                    PluginRegistry::loadCategory($category),
+                    fn (Plugin $plugin) => basename($plugin->getPluginPath()) === $pluginVersion->getProduct()
+                ) !== null;
+                if ($isListed || $comparison > 0) {
+                    throw new Exception(
+                        $comparison < 0
+                            ? __('manager.plugins.pleaseUpgrade')
+                            : __('manager.plugins.installedVersionNewest')
+                    );
+                }
+
+                if ($comparison < 0) {
+                    return $this->upgradePlugin($category, $pluginVersion->getProduct(), $path, $originalFileName, $gallerySource);
+                }
+
+                // Same version: its database is in place, so restore the files only, without running its install migration again
+                $fileManager->rmtree($destinyPath);
+                $fileManager->copyDir($pluginFolder, $destinyPath) || throw new Exception('Failed to copy plugin to destination folder');
+                AuditLog::log(AuditEvent::PLUGIN_INSTALL, LogLevel::NOTICE, [
+                    'product' => $pluginVersion->getProduct(),
+                    'productType' => $pluginVersion->getProductType(),
+                    'version' => $pluginVersion->getVersionString(false),
+                ]);
+
+                return $pluginVersion;
             }
```

The closure around it also takes `$path`, `$originalFileName` and
`$gallerySource` with `use`.

The installer is left out for the same version because the plugin's tables
exist already. A first version of this fix ran it, and restoring a theme
whose class had failed ended in "Installation failed. DB: … already exists"
with its folder deleted.

Tried on `main` in the three apps. Step 5 says "Successfully installed
version 1.0.1.0", and at step 6 the plugin is listed and ticked. The same
version restores it, and an `upgrade.xml` in the newer one runs, with the
folder broken or deleted. Static Pages (OJS, OMP) and a small theme with an
unchecked install migration are repaired in the same cases. A plugin that
works is still refused with the same two notices, and its "Upgrade" works as
before.

**Alternatives**:

- Let "Upload A New Plugin" upgrade any installed plugin, as the pkp issue
  also suggests: simpler, but an upload meant as new could then replace a
  working plugin, and the same version would still be refused.
- Show the plugins that do not load in the list, with "Upgrade", "Delete" and
  the "Enabled" box: the fuller answer, but the list is built from loaded
  `Plugin` objects throughout, so it is a larger change and an interface
  decision.

**What goes with it**:

- [U62-A12](https://github.com/pkp/e2e/blob/main/docs/issues/U62-A12-plugin-install-step-fails-reported-installed.md)'s
  fix stops hiding a failed install migration. With that fix alone, uploading
  Static Pages after its folder was deleted fails and deletes the files (seen
  on OJS), so land this one with it or before it.
- [U62-A13](https://github.com/pkp/e2e/blob/main/docs/issues/U62-A13-plugin-install-failure-notice-raw-markup-blocks-retry.md)
  meets the same "already exists" from another start: tables left by an
  installation that failed. Its fix rolls a failed migration back, which does
  not help here, where the tables belong to an installation that worked. This
  fix does not help there, since that plugin has no version record. Both are
  needed.
- An upgrade whose own step fails still deletes the plugin's folder, for a
  broken plugin as for a working one:
  [U62-A5](https://github.com/pkp/e2e/blob/main/docs/issues/U62-A5-failed-upgrade-removes-plugin.md).
  The three fixes for `PluginHelper` apply on top of each other.
- With an `upgrade.xml`, "Upgrade" also runs the plugin's install migration
  again, and some plugins rely on that
  ([U62-A14](https://github.com/pkp/e2e/blob/main/docs/issues/U62-A14-plugin-upgrade-runs-replaced-install-step.md)).
  An upload that goes through `upgradePlugin()` does the same when PHP can
  load the repaired class within the request. When the class file was
  missing, it cannot, and that migration, the plugin's filters and its email
  templates are not installed (code).
- Left out: a plugin that loads but lacks another file, such as its settings
  form or a template. It stays in the list with "Upgrade", so a newer version
  can repair it, but the same version is refused (code).
- Left out: an older version is still refused with "Plugin already installed
  and up-to-date.", which is untrue of a broken plugin. Today it is accepted
  when the folder is gone; with this fix it is refused there too (code).
- Left out: the gallery's missing button at the same version. For a deleted
  folder it offers "Upgrade", which is then refused
  ([U62-A3](https://github.com/pkp/e2e/blob/main/docs/issues/U62-A3-upgrade-refusal-blames-gallery.md),
  under its Reach).
- 3.5: the same change, without `$gallerySource`, which its `installPlugin()`
  and `upgradePlugin()` do not have.
- 3.4: the same, but it helps only a plugin with missing files. There
  `PluginRegistry` does not catch a plugin that throws, so the list itself
  fails to load; in the upload, `UploadPluginForm` catches `Exception` and
  not `Error`.
- 3.3: no fix is proposed. `installPlugin()` takes an unpacked folder there
  and `_checkIfNewer()` picks the notice, so it would need a patch of its
  own.
- A test: a new `PluginHelperTest` in `lib/pkp/tests/classes/plugins/`, with
  a small plugin of its own that has an install migration. Install it, delete
  its main file, then upload the same version and a newer one; check the
  files, the version record and that the migration ran once.

Medium: one method, but it changes what an upload does for a recorded plugin
whose folder is gone, which plugin authors may rely on, and the test needs a
plugin package of its own.

## Evidence

- Kept script:
  `shared/playwright/checks/issues/broken-plugin-upload-says-please-upgrade/walk.js`,
  with `lib.js` (the packages, the scratch theme, breaking a plugin and
  putting it back) and `gallery-cache.php` beside it:
  `bin/app-lock.sh exclusive ojs -- env PROBE_FEATURE=issues-lt29l PROBE_AGENT=lt29l node bin/probe.js ojs shared/playwright/checks/issues/broken-plugin-upload-says-please-upgrade/walk.js steps`
  (`omp` and `ops` the same; 3.5 with `PKP_E2E_LINE=stable-3_5_0` in front).
  The script's header lists the other modes. It changes plugin folders of the
  checkout, hence the exclusive lock, and starts from a reset dataset.
- Walked on PostgreSQL, PHP 8.3, PKP's default dataset (pkp/datasets
  `c8c71fe3`, 2026-12-28):
  - the Steps: the three apps on `main` and 3.5; the same version and an older
    one: the three apps on `main`, OPS on 3.5;
  - the folder emptied, a class that fails, the skipped `upgrade.xml` and the
    Plugin Gallery (a list of the script's own): OPS on `main`;
  - the folder deleted, then an upload, for plugins with an install migration,
    on `main`: Static Pages on OJS and OMP, reported installed; a scratch
    theme, which fails on OJS (same and newer version) and OPS (same version)
    and is reported installed on OMP, where themes load before the plugins
    that hide the failure.
- MySQL not checked: nothing here depends on the database but the wording of
  its error.
- PHP's opcache can serve a deleted file for up to two seconds
  (`opcache.revalidate_freq`), so a page opened at once after step 3 can still
  list the plugin; the script waits. It can also keep a repaired class from
  loading within the same request, so the cases with an install migration ran
  with `opcache.enable=0`, where the migration does run.
- Fix trial on `main`, `fix.diff` applied with `bin/try-fix.js`:
  - the three apps: the Steps, the same and an older version, a class that
    fails, an `upgrade.xml` with the folder broken and deleted, and a working
    plugin (`neighbour`), which was also walked without the fix;
  - Static Pages on OJS and OMP: class file missing, class failing and folder
    deleted, each with the same and a newer version;
  - the scratch theme: folder deleted and class failing, on OJS and OPS;
    folder deleted, on OMP;
  - the earlier version of the fix, which ran the installer for the same
    version: the scratch theme with a failing class on OJS, whose restore
    failed and lost the folder; Static Pages was restored.
  `patch` applies this fix, then those of U62-A12, U62-A5 and U62-A13, to
  lib/pkp's `Plugin`, `PluginHelper` and `Installer` one after the other; the
  four together were not walked.
- Tips: `main` OJS `8d2302c8f6`, OMP `b02d83db0`, OPS `e3793c3433`, lib/pkp
  `df3295ba5e`; `stable-3_5_0` OJS `1838d13871`, OMP `079b6c4f8`, OPS
  `807f78b9f5`, lib/pkp `8b5600c3fc`; `stable-3_4_0` OJS `de05379a4d`, OMP
  `6647ac79c`, OPS `41b29a3db3`, lib/pkp `9291a7c93e`; `stable-3_3_0` OJS
  `6cf2a862e6`, OMP `a7c77286c`, OPS `7d64ebd691`, lib/pkp `5dcf8d6e51`.
- Code reads:
  - 3.4: `PluginHelper::installPlugin()` has the same guard;
    `PluginRegistry::_deprecatedInstantiatePlugin()` returns null for a folder
    with no class and no `index.php`, which is what step 3 leaves. The
    registry has no `try` around a plugin that throws, so there broken code
    stops pages rather than hiding the plugin, until its files are removed.
  - 3.3: `PluginHelper.inc.php` has the same guard with `file_exists()`, and
    `_checkIfNewer()` picks the notices the other way round: a newer version
    is refused with "Plugin already installed, but can be updated to a newer
    version." `PluginRegistry::_instantiatePlugin()` returns null for a folder
    with neither `index.php` nor the class file. Google Analytics has an
    `index.php` there that requires the class file, hence the emptied folder
    in step 3.
- Introduced: `git blame` on the guard gives `720b29fd8a` and `f29ac15f06`
  (2023-03-06), which rewrote `file_exists()` as `is_dir()` and moved the
  lines. `655261f1c9` added the folder test to what was `if (!$installedPlugin)`,
  the condition `ab8022c5d0` brought.
- Upstream searched 2026-12-29 in pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops and
  pkp/ui-library: "malfunctioning plugin", "Please upgrade instead", "already
  exists" with upload, `installPlugin`, `pleaseUpgrade`, "broken plugin not
  listed". Read: `pkp/pkp-lib#2956` and `pkp/pkp-lib#5027` (closed, the
  missing folder), `pkp/pkp-lib#12116` (closed, a malformed plugin that stops
  the application; another fault). No pull request names
  `pkp/pkp-lib#9573`.
- Unverified: `tools/installPluginVersion.php`, which the pkp issue names as
  the only alternative, was not run.
