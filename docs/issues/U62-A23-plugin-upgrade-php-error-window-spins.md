# Plugins: an upgrade that stops on a PHP error leaves its window spinning, and nothing says the plugin is gone

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code; the new version stays, half upgraded)
- **Introduced** not traced; present since at least [cca0be2b21](https://github.com/pkp/pkp-lib/commit/cca0be2b21ff350c4c305d7487ffa52bbb8b8334) (2012-10-11)
- **Upstream** none found (2026-12-24)
- **Tracked in** spec U62 [A23](https://github.com/pkp/e2e/blob/main/docs/specs/U62-plugins-management.md#a23)
- **Checked** 2026-12-24, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

When a Site Administrator upgrades a plugin and the new version's own
upgrade step stops on a PHP error (it calls code that does not exist,
for example), the application fails on the server and the screen says
nothing. The "Upgrade Plugin" window, or the Plugin Gallery's
confirmation window, stays open with its spinner turning. When the step
fails on a database error, the window closes with the notice "Upgrade
failed." and the reason.

By then the plugin's files are already deleted, which is a separate
fault, so the plugin has stopped working on every journal. Its row stays
in the list until the page is reloaded. Uploading the version that was
installed brings the plugin back, for an administrator who still has its
package.

## Impact

- **Lost**: the news that the upgrade failed, and why. The reason is only
  in the server's log.
  - The plugin itself is lost to
    [U62-A5](https://github.com/pkp/e2e/blob/main/docs/issues/U62-A5-failed-upgrade-removes-plugin.md),
    whatever makes the step fail. Fixing U62-A5 alone keeps the old
    version in place, but the window still spins and says nothing. The
    two fixes touch different files and can go in either order; with
    both, the notice shows and the plugin stays.
  - On 3.3 the new version's files stay and run, with the upgrade half
    done and the old version still recorded.
- **Who**: the Site Administrator, when a release's upgrade step has a
  programming mistake or calls application code that this version does
  not have. Nobody has looked for a published release that does.
- **Way round**: reload the page to see that the plugin has gone, then
  upload the old version's package with "Upload A New Plugin". Someone
  who installed from the Plugin Gallery never had that package, and the
  gallery offers only the newest release.

Medium: it needs a faulty release, but then a failed upgrade looks like
one that is still running. A release in the Plugin Gallery that fails
this way would raise it.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS, OMP or OPS).
- Two packages of one small generic plugin on the computer, each a
  `.tar.gz` of a folder `h24ctest/`.
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/plugin-upgrade-php-error-window-spins/lib.js)
  builds both (`buildPackages()`).
  - `h24ctest-1.0.0.0.tar.gz` holds three files.

    `version.xml`:

    ```xml
    <?xml version="1.0" encoding="UTF-8"?>
    <!DOCTYPE version SYSTEM "../../../lib/pkp/dtd/pluginVersion.dtd">
    <version>
        <application>h24ctest</application>
        <type>plugins.generic</type>
        <release>1.0.0.0</release>
        <date>2026-12-24</date>
        <lazy-load>1</lazy-load>
        <class>H24ctestPlugin</class>
    </version>
    ```

    `index.php`:

    ```php
    <?php
    require_once __DIR__ . '/H24ctestPlugin.php';
    return new \APP\plugins\generic\h24ctest\H24ctestPlugin();
    ```

    `H24ctestPlugin.php`:

    ```php
    <?php
    namespace APP\plugins\generic\h24ctest;

    use PKP\plugins\GenericPlugin;

    class H24ctestPlugin extends GenericPlugin
    {
        public function getDisplayName()
        {
            return 'H24c Test Plugin';
        }

        public function getDescription()
        {
            return 'H24c Test Plugin, version 1.0.0.0.';
        }
    }
    ```
  - `h24ctest-1.0.1.0.tar.gz` holds the same files with 1.0.1.0 in
    `<release>` and in the description, and two more.

    `upgrade.xml`:

    ```xml
    <?xml version="1.0" encoding="UTF-8"?>
    <!DOCTYPE install SYSTEM "../../../lib/pkp/dtd/install.dtd">
    <install version="1.0.1.0">
        <migration class="APP\plugins\generic\h24ctest\H24ctestUpgradeMigration" />
    </install>
    ```

    `H24ctestUpgradeMigration.php`, which uses a class the package does
    not contain:

    ```php
    <?php
    namespace APP\plugins\generic\h24ctest;

    use Illuminate\Database\Migrations\Migration;

    class H24ctestUpgradeMigration extends Migration
    {
        public function up(): void
        {
            (new H24ctestNotes())->addNotes();
        }

        public function down(): void
        {
        }
    }
    ```

Steps:

1. Sign in as `admin`.
2. Open Settings › Website
   (`/index.php/publicknowledge/management/settings/website`) and its
   "Plugins" tab.
3. Press "Upload A New Plugin", press "Upload File", choose
   `h24ctest-1.0.0.0.tar.gz` and press "Save". The notice reads
   "Successfully installed version 1.0.0.0".
4. Tick the "H24c Test Plugin" box under "Generic Plugins".
5. Press the row's arrow, then "Upgrade". In the "Upgrade Plugin"
   window, press "Upload File", choose `h24ctest-1.0.1.0.tar.gz` and
   press "Save".
6. Press "Cancel".
7. Reload the page and open "Plugins" again.

Before a second run, delete the folder `plugins/generic/h24ctest` if it
is there, then

```sql
DELETE FROM versions WHERE product = 'h24ctest';
DELETE FROM plugin_settings WHERE plugin_name = 'h24ctestplugin';
```

**Expected**: at step 5 the window closes with a notice that starts with
"Upgrade failed." and gives the reason.

**Observed**: at step 5 the window stays open. Ten seconds later the
spinner still turns beside "Cancel", "Save" and "Change File" are greyed
out, and no notice has shown. The request failed:

```
POST /index.php/publicknowledge/$$$call$$$/grid/settings/plugins/settings-plugin-grid/save-upload-plugin?function=upgrade&category=generic&plugin=h24ctestplugin  →  500 (empty body)
```

With `display_errors = On` in `config.inc.php` (the dataset has Off) the
answer is a 200 with the error's text, the window spins the same, and at
step 7 the plugin list stays on "Loading". The server's log reads:

```
PHP Fatal error:  Uncaught Error: Class "APP\plugins\generic\h24ctest\H24ctestNotes" not found in …/plugins/generic/h24ctest/H24ctestUpgradeMigration.php:12
```

After step 6 the list still shows "H24c Test Plugin", ticked, with
"version 1.0.0.0.", although the folder `plugins/generic/h24ctest` is
already gone. After step 7 the plugin is not listed.

An upgrade step that fails on a database error instead (it alters a
table that does not exist) closes the window with "Upgrade failed. DB:
SQLSTATE[42P01]: Undefined table: …".

## Cause

PHP has two kinds of failure: an `Exception`, and an `Error` for a
programming mistake such as a missing class or method or a wrong type.
`catch (Exception $e)` lets an `Error` pass; only
`catch (Throwable $e)` catches both. An `Error` in an upgrade step meets
these on its way out:

- `Installer::executeAction()` (`lib/pkp/classes/install/Installer.php`,
  line 439) runs each migration of the plugin's `upgrade.xml`. It catches
  `Exception` alone, records its message, which becomes "Upgrade failed.
  {error}", and undoes the migrations that ran before it. An `Error`
  passes.
- `PluginHelper::upgradePlugin()` catches `Throwable`, deletes the
  plugin's files and throws the same `Error` again.
- `UploadPluginForm::execute()`
  (`lib/pkp/controllers/grid/plugins/form/UploadPluginForm.php`, line
  119) and `PluginGalleryGridHandler::installPlugin()` (line 380) turn
  an `Exception` into a notice. The `Error` passes and ends the request.

In the browser, `AjaxFormHandler.submitForm()` and
`RemoteActionConfirmationModalHandler` send the request with `$.post()`
and handle only a successful answer, so nothing stops the spinner.

In 2012 the upgrade ran with no `catch` at all; those for `Exception`
came in May 2020
([41a1656577](https://github.com/pkp/pkp-lib/commit/41a1656577),
[51bf8bf063](https://github.com/pkp/pkp-lib/commit/51bf8bf063)).

Reach:

- The Plugin Gallery's "Upgrade" (walked): the window "Are you sure you
  wish to upgrade this plugin?" stays open.
- Administration › Site Settings › "Plugins" and the Settings Wizard's
  "Plugins" open the same form (code).
- A `<code>` step of `upgrade.xml` that names a function that does not
  exist ends the same way (walked).
- When an earlier migration of the same `upgrade.xml` succeeded, it is
  not undone: a table it created stays (walked). A corrected release
  that creates the table again would then fail on it (code).
- A plugin's own `install.xml` run by "Upload A New Plugin" or the
  gallery's "Install" goes through the same code (code read).

## Proposed fix

Catch `Throwable` where the plugin's code runs, and write it to the
server's log there, since the notice carries only the message
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/plugin-upgrade-php-error-window-spins/fix.diff)).
`PluginHelper`, `PluginRegistry` and `Hook::run()` already catch
`Throwable` around plugin code.

```diff
--- a/lib/pkp/classes/install/Installer.php
@@ executeInstaller()
-            if (!$this->executeAction($action)) {
+            try {
+                if (!$this->executeAction($action)) {
+                    return false;
+                }
+            } catch (Throwable $e) {
+                error_log((string) $e);
+                $this->setError(self::INSTALLER_ERROR_DB, $e->getMessage());
                 return false;
             }
@@ executeAction()
-                $migration = new $fullClassName($this, $action['attr']);
-
                 try {
+                    $migration = new $fullClassName($this, $action['attr']);
                     $migration->up();
                     $this->migrations[] = $migration;
-                } catch (Exception $e) {
+                } catch (Throwable $e) {
                     // Log an error message
+                    error_log((string) $e);
…
-                        } catch (Exception $e) {
+                        } catch (Throwable $e) {
                             $this->log(sprintf('error while downgrading "%s": %s', …
--- a/lib/pkp/controllers/grid/plugins/form/UploadPluginForm.php
--- a/lib/pkp/controllers/grid/plugins/PluginGalleryGridHandler.php
-        } catch (Exception $e) {
+        } catch (Throwable $e) {
+            if (!$e instanceof Exception) {
+                error_log((string) $e);
+            }
```

Each file also needs `use Throwable;`.

- The catch in `executeInstaller()` is for the steps that are not
  migrations, such as `<code>`.
- The migration's catch undoes the earlier migrations. The one around
  `down()` keeps an `Error` in that undoing from escaping again.
- The form's and the gallery's catches cover what fails outside the
  installer. They log only an `Error`, because a refusal such as "Plugin
  already installed" reaches them as an `Exception`.

Tried on `main` in OJS, OMP and OPS: step 5 closes the window with the
notice

```
Upgrade failed. DB: Class "APP\plugins\generic\h24ctest\H24ctestNotes" not found
```

and the server's log has the error with its file, line and trace. (The
installer puts "DB:" before any failed migration's message today.) The
Plugin Gallery's "Upgrade" does the same. The table made by an earlier
migration is dropped again when a later migration fails, but stays when a
`<code>` step fails, as it does today when such a step reports a failure.
The notices of a database error and of a working upgrade do not change.

**Alternatives**:

- Change only the form's and the gallery's catches, or turn the `Error`
  into an `Exception` in `PluginHelper`: the window closes, but the
  earlier migrations stay applied.
- Make the browser code handle any failed request in these windows: it
  can only say that something failed, not what.

**What goes with it**:

- The application's own upgrade and installation use the same
  `Installer`. A PHP error in one of their steps, or an exception in a
  `<code>` step, would end as a migration's database error does today:
  `tools/upgrade.php` prints "ERROR: Upgrade failed: DB: …" and exits
  with 2. An upgrade from 3.5 to `main` went through with the fix in
  (OPS).
- A database error in a migration is written to the server's log too;
  today it is only in the notice.
- Left out: an `Error` in a plugin's installation step
  (`Plugin::updateSchema()`). The window closes there, but reports
  success, which is
  [U62-A12](https://github.com/pkp/e2e/blob/main/docs/issues/U62-A12-plugin-install-step-fails-reported-installed.md)
  (code).
- Backport: fix.diff applies in part. On 3.5 the change around the
  migration object is made by hand, because that code has a second branch
  for old class names. On 3.4 so are the form's catch and the
  `use Throwable;` line of all three files: without that line the new
  catches are valid PHP and catch nothing. 3.3's files have no namespace
  and need no import.
- Test: the Steps as an e2e scenario.

Small: four catches widened and one added, in three files.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/plugin-upgrade-php-error-window-spins/walk.js),
  with the packages in `lib.js` beside it. On an install freshly loaded
  from the default dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/plugin-upgrade-php-error-window-spins/walk.js [mode]`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5). Without a mode it takes
  the Steps; `gallery` takes the Plugin Gallery's "Upgrade"; `variants`
  the `<code>` step and the two migrations; `neighbour` the
  database error and a working upgrade.
- `gallery`: the test installs do not reach PKP's site, so the script
  puts a gallery list of its own into the application's cache and serves
  the package itself.
- Walked on PostgreSQL and PHP 8.3; MySQL not checked (the fault does not
  depend on the database). Dataset: pkp/datasets 3f59659a (2026-12-23).
- Branch tips. `main`: OJS 72ce089930, OMP fdaa061ad7, OPS 02762db6f4;
  pkp-lib 63c92db834 (OJS), d08e06d6ca (OMP, OPS). 3.5: OJS f773b2bdae,
  OMP 2b54ca0344, OPS a01504111a; pkp-lib f8d3de8bd3. 3.4: OJS
  e6d9c737b2, OMP 3a0c0b1919, OPS 7fd94024c1; pkp-lib 02ad930c96. 3.3:
  OJS 57a4f64f2a, OMP 09af213a7b, OPS 85536745d3; pkp-lib d37257454f.
- Fix trial on `main`: the Steps, `gallery`, `variants` and `neighbour`
  without the fix, then all four with it
  (`node bin/try-fix.js apply shared/playwright/checks/issues/plugin-upgrade-php-error-window-spins/fix.diff <app>`).
  On OPS the Steps and `gallery` also ran with
  [U62-A5's fix](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/failed-upgrade-removes-plugin/fix.diff)
  alone and with both fixes.
  The application upgrade:
  `PKP_E2E_DATASET_BRANCH=stable-3_5_0 npm run reset:ops -- --dataset <n>`.
- On 3.5 the Steps and `gallery` were walked. The gallery's window there
  also greys out "OK" and "Cancel"; on `main` both stay pressable.
- Code reads, 3.4 and 3.3: `Installer`, `UploadPluginForm`,
  `PluginGalleryGridHandler`, `PluginHelper`, `AjaxFormHandler.js` and
  `RemoteActionConfirmationModalHandler.js`. 3.3's `upgradePlugin()` has
  no `catch`, so the new version's files stay in place.
- Not walked: Site Settings and the Settings Wizard; "Upload A New
  Plugin" with an `install.xml`; an application upgrade that hits a PHP
  error; the form's and the gallery's own catches, since every failure
  walked was caught in the installer.
