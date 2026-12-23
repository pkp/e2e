# Pages requested while any journal saves its "Theme" tab come back as an empty server error

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** `pkp/pkp-lib#1763` for `pkp/pkp-lib#1739` · [e898924261](https://github.com/pkp/pkp-lib/commit/e898924261b4008c41cf75dab66e93aa4371ad66) · 2016-08-31 · Nate Wright (NateWr); far more frequent under Eidos since `pkp/pkp-lib#9969` for `pkp/pkp-lib#9968` · [3bb40b43bc](https://github.com/pkp/pkp-lib/commit/3bb40b43bc8b7446c846bd63e1974159b2613b9a) · 2025-09-24 · Touhidur Rahman (touhidurabir)
- **Upstream** none found (2026-12-23)
- **Tracked in** spec U76 [A76](https://github.com/pkp/e2e/blob/main/docs/specs/U76-the-eidos-theme.md#a76)
- **Checked** 2026-12-23, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

When someone presses "Save" on a journal's Settings › Website ›
"Appearance" › "Theme", the server can answer other people's pages with
an error at that moment. A reader or an editor who is loading a page
then gets an empty browser window. It can be a page of any journal,
press or server on the same install, and it happens even when the save
changes nothing.

Loading the page again brings it back, and no stored data is damaged. A
form sent at that moment can be saved without the person being told.

It is most likely on OJS's new Eidos theme, which is on `main` only, is
in no release yet and is off until a journal chooses it. There, "Save"
was pressed nine times while seven readers kept loading an article, and
6 of their 600 page loads came back empty. On the Default Theme, the
only theme the released versions come with, it is rare: 725 to 870
saves in a row made 4 to 11 of 1,500 page loads fail.

## Impact

- **Lost**: the page or the answer being waited for. By the code, a form
  that is drawn again after "Save" (Profile › "Identity" is one) can
  store the change and then fail. The form stays as it was, with no
  message.
- **Who**: readers and staff of every journal on the install, at the
  moment a "Theme" tab is saved or an administrator presses "Delete
  Template Cache". On a busy site each save hits more people.
- **Way round**: load the page again. After a form, reload to see
  whether the change was kept.

Medium: under Eidos one ordinary save can turn a reader's article into
an empty page, and a person whose form failed cannot tell whether it was
saved. Reloading gets past both, so it is no higher. The Default Theme's
rate alone would make it low.

## Steps to reproduce

Preconditions:
- PKP's default test dataset for the version. Steps 1 to 5 need OJS
  `main`, the only version with the Eidos theme.
- A web server that answers several requests at once: Apache, nginx with
  PHP-FPM, or PHP's built-in server started with
  `PHP_CLI_SERVER_WORKERS=8` in front of `php -S`. Without that
  variable the built-in server answers one request at a time and never
  shows the fault.
- curl 7.66 or later. The commands assume the install is at
  `http://localhost:8000`.

Under Eidos (OJS `main`):

1. Sign in as `rvaca`. In Settings › Website › "Plugins", tick "Eidos".
2. In Settings › Website › "Appearance" › "Theme", choose "Eidos" in
   "Theme" and press "Save". Stay on the tab.
3. In a terminal, ask for article 1's page 600 times, seven requests at
   a time, and count the answers:

   ```
   curl -s -Z --parallel-max 7 -o /dev/null -w "%{http_code}\n" "http://localhost:8000/index.php/publicknowledge/en/article/view/mwandenga-signalling-theory?n=[1-600]" | sort | uniq -c
   ```

4. While it runs, press "Save" on the "Theme" tab about every two
   seconds, changing nothing.
5. To see it in a browser, open the article's page in a second browser,
   signed out. Press "Save" in the first and reload the page in the
   second at the same moment, until the page comes back empty.

Under the Default Theme (every app, `main` and 3.5):

6. On a freshly loaded dataset, sign in as `rvaca` and open Settings ›
   Website › "Appearance" › "Theme" in four browser windows side by
   side.
7. In each window's browser console, press "Save" as often as the form
   allows:

   ```js
   const save = [...document.querySelector('select[name="themePluginPath"]').closest('form').querySelectorAll('button')].find((b) => b.textContent.trim() === 'Save');
   setInterval(() => save.disabled || save.click(), 100);
   ```

8. Leave the four windows saving. In a terminal, ask for a published
   item's page 1,500 times, eight requests at a time. On OMP the address
   ends in `catalog/book/5`, on OPS in `preprint/view/17`. [On 3.4 and
   3.3, not walked, leave `/en` out of the address.]

   ```
   curl -s -Z --parallel-max 8 -o /dev/null -w "%{http_code}\n" "http://localhost:8000/index.php/publicknowledge/en/article/view/mwandenga-signalling-theory?n=[1-1500]" | sort | uniq -c
   ```

9. Reload the four windows to stop the saving.

**Expected**: every request answers `200` with the page.

**Observed**: some requests answer `500` with an empty body.

| Steps | Install | Saves | Answers `200` | Answers `500` |
|---|---|---|---|---|
| 3–4, Eidos | OJS `main` | 9 | 594 | 6 |
| 6–8, Default Theme | OJS `main` | 725 | 1,489 | 11 |
| 6–8, Default Theme | OMP `main` | 792 | 1,494 | 6 |
| 6–8, Default Theme | OPS `main` | 795 | 1,496 | 4 |
| 6–8, Default Theme | OJS 3.5 | 869 | 1,494 | 6 |
| 6–8, Default Theme | OMP 3.5 | 870 | 1,493 | 7 |
| 6–8, Default Theme | OPS 3.5 | 765 | 1,491 | 9 |

In step 5 the fourth reload showed an empty window. The next reload
showed the article.

The server's error log has a line like one of these for each failed
request (PHP 8.3):

```
PHP Fatal error:  Uncaught Illuminate\Contracts\Filesystem\FileNotFoundException: File does not exist at path …/cache/t_compile/57403d8fac073a324e8a0ca6bda28366.blade.php.
PHP Fatal error:  Uncaught Error: Failed opening required '…/cache/t_compile/ccff3ff450bb8bc1c4fb2cdd770ab24a_87d82c9090420d6f8017537fea568dab.php'
PHP Fatal error:  Uncaught  --> Smarty: Invalid compiled template for 'file:…/templates/frontend/pages/preprint.tpl' <--
```

Control: with nobody saving, 100 requests of the same page all answer
`200`.

## Cause

Smarty and Blade turn each template into a PHP file under
`cache/t_compile` and `include` that file to draw a page.
`PKPTemplateManager::clearTemplateCache()`
(`lib/pkp/classes/template/PKPTemplateManager.php`) empties the folder
through Smarty's `clearCompiledTemplate()`, which deletes every `.php`
file in it. The folder serves the whole install, and nothing stops
other requests from reading it meanwhile. A request first checks for a
compiled file, or writes it, and opens it a moment later. When another
request's save deletes the file in between, the open fails.

**Smarty** compiles a missing template again, so it fails only when the
file is deleted between its own write and its `include`
(`Smarty_Template_Compiled::process()`, then `loadCompiledTemplate()`).
The template then has no code and Smarty throws "Invalid compiled
template". That gap is very short, so pages drawn by Smarty rarely fail:
all of 3.5, and on `main` the back end and most of the Default Theme.

**Blade**, on `main` only, has two wider gaps:
- `CompilerEngine::get()` checks that the compiled file is there
  (`isExpired()`) and opens it afterwards. It retries only a view it has
  already drawn in the same request, and never after "Failed opening
  required".
- A component drawn from a string first has its *source* written to the
  folder, as `<hash>.blade.php`
  (`Component::createBladeViewFromString()`). The view is then looked up
  and compiled from that file, and no retry covers a missing source.
  The source and the compiled file are written in the same second, which
  `isExpired()` counts as out of date. Laravel does not rewrite an
  unchanged file, so the source is read again on every later request
  too.

Eidos draws each metadata block of an article's page, the home page's
blocks and parts of the footer from strings (`<x-dynamic-component>`,
`Blade::render()`), so one page passes through the second gap many
times.

`PKPContainer` has given Blade the Smarty folder since 3bb40b43bc
(`view.compiled`), unless `config.inc.php` sets the undocumented
`[cache] compiled`. Before it, only Smarty's short gap existed.

What clears the folder (read in the code):
- Every save of a "Theme" tab: `PKPContextController::editTheme()`, and
  `PKPSiteController::editTheme()` for the site's own. Both clear it
  whether or not anything changed, "so that new settings can take
  effect". e898924261 brought this in with the first theme options.
- A change of theme by any other route
  (`clearThemeTemplateCache()`, on the `Context::edit` and `Site::edit`
  hooks).
- Administration › "Delete Template Cache"
  (`AdminHandler::clearTemplateCache()`).

A request that stores something and then draws a template fails after
the change is stored: `ProfileTabHandler::saveIdentity()` runs
`execute()` and then `fetch()`. `AjaxFormHandler` handles only a
successful answer, so the form shows nothing. Forms saved through the
REST API draw no template in their answer. This was read in the code.

## Proposed fix

Mark the compiled files as out of date instead of deleting them. Both
engines already compile a template again when its compiled file is older
than its source, and both put the new file in place with a rename. So a
request in progress still finds the file, and the next request compiles
afresh. The exception is a compiled file that belongs to another system
user, one written by a command-line job for example: PHP may not mark
it, so it is deleted as today and can still fail a page. The change is
in the two pkp-lib classes that own the folder
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/theme-save-empties-pages-in-progress/fix.diff)):

```diff
 // PKPTemplateManager
     public function clearTemplateCache()
     {
-        $this->clearCompiledTemplate();
+        $invalidateOpcache = function_exists('opcache_invalidate') && !ini_get('opcache.restrict_api');
+        foreach (glob($this->getCompileDir() . '*.php') as $file) {
+            // A file of another owner can not be marked, only deleted
+            if (!@touch($file, 1)) {
+                @unlink($file);
+            }
+            if ($invalidateOpcache) {
+                opcache_invalidate($file, true);
+            }
+        }
         $this->clearAllCache();
     }

 // PKP\core\blade\BladeCompiler
+    public function compile($path = null)
+    {
+        parent::compile($path);
+
+        $compiledPath = $this->getCompiledPath($this->getPath());
+        @touch($compiledPath);
+        if (function_exists('opcache_invalidate') && !ini_get('opcache.restrict_api')) {
+            opcache_invalidate($compiledPath, true);
+        }
+    }
```

The second part is needed because Laravel does not write a compiled file
whose content is unchanged. A marked file would stay marked, and Blade
would compile it on every request. It also ends the repeated compiling of
string components described in the Cause.

Tried on `main` on all three apps: the same steps gave no `500`, and
under Eidos 60 reloads of step 5 all showed the article. After
"Delete Template Cache" the next page load compiled an outdated template
again, for either engine, and later loads did not. A change of theme on
OJS still showed the new theme.

**Alternatives**:
- Give Blade a folder of its own that is never cleared: it ends the
  Eidos failures, but not Smarty's. A compiled Blade file also names the
  component class the theme chose, so after a change of theme pages would
  keep the old theme's components.
- Stop clearing the compiled templates when only theme options are saved
  (the stylesheets, cleared beside them, are what depends on options):
  worth doing as well, but a change of theme and "Delete Template Cache"
  would still fail pages.
- Compile into a new folder after each clear and delete the old one
  later: it also removes leftovers, but it needs a stored folder name
  that both engines read, and a clean-up.

**What goes with it**:
- A decision for the team: "Delete Template Cache" would no longer
  delete anything. The compiled files of a removed plugin or theme stay
  in `cache/t_compile` until someone deletes them by hand; nothing reads
  them. Keeping a real delete for that button alone is possible, but the
  button would then still fail pages in progress.
- Emptying `cache/t_compile` by hand on a running site still fails pages
  the same way.
- `clearCssCache()`, called beside it, deletes the compiled stylesheets
  in the same way, so a stylesheet requested at that moment can be
  missed. This fix does not cover it.
- Backport: 3.5 has no Blade templates and needs only the first part
  ([fix-stable-3_5_0.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/theme-save-empties-pages-in-progress/fix-stable-3_5_0.diff)).
  Tried there on all three apps, it gave no `500` in 4,500 requests.
  3.4 and 3.3 have the same method.
- Guard: a unit test beside `TemplateIntegrationTest`. It draws one
  Smarty and one Blade template, calls `clearTemplateCache()`, and
  checks that the compiled files are still there, that the next drawing
  updates them, and that the one after leaves them alone. Its template
  files need an older date than the drawing, because of the same-second
  rule above. 3.5 has no such test class, so a backport adds one.

Medium: a few lines in two pkp-lib classes, but they change what
clearing the template cache does, and the test has to cover both
engines.

## Evidence

- Kept script: `shared/playwright/checks/issues/theme-save-empties-pages-in-progress/walk.js`
  (helpers in `lib.js`). `eidos` takes steps 1 to 5, `default` steps 6
  to 8, `nb` is the fix's neighbour check. Run it with
  `PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js <app> <script> <mode>`
  on a dataset fleet served with `PHP_CLI_SERVER_WORKERS=8`, on `main`
  under `bin/app-lock.sh exclusive <app>`: `cache/t_compile` belongs to
  the checkout, so a walk also fails pages of every other install served
  from it. The fix is applied with `node bin/try-fix.js apply <diff> <app>`.
- Tips: `main` OJS feb8569a37, OMP c21790095, OPS 4fca3df436 (each
  `lib/pkp` 9329705245, Laravel 12.77.0); `stable-3_5_0` OJS b1c1313f99,
  OMP b75351846, OPS 16a531add7 (each `lib/pkp` eb51e78f65);
  `stable-3_4_0` `lib/pkp` 9730295753, `stable-3_3_0` `lib/pkp`
  d37257454f (both Smarty 4.3.1). Dataset: pkp/datasets afb4690
  (2026-12-22). Walks on PHP 8.3.38 and PostgreSQL; the fault does not
  involve the database.
- 3.4 and 3.3 code reads: `clearTemplateCache()` calls
  `clearCompiledTemplate()`, `PKPContextHandler::editTheme()` and its
  site twin call it on every save, and neither version has Blade
  templates.
- Seen outside the walk on OMP 3.5: while step 7 ran, another install
  served from the same folder answered three `500`s, on a reviewer's
  step 3, a list of review files and the participant search. On `main`,
  CI logs hold it on the editorial dashboard and on Settings › Website.
- Two requests compiling one template at once do not cause it on Linux:
  on a copy of OMP `main`, 60 rounds of eight simultaneous requests
  right after the folder was emptied with no request in progress all
  answered `200`. On Windows they do, a separate fault with its own
  cause and fix: `pkp/pkp-lib#14011`, reported in
  `docs/issues/pkp-lib-14011-windows-template-cache-clear-pages-fail.md`.
- With opcache's timestamp check off (`opcache.validate_timestamps=0`),
  the fix also gave no `500`, and an edited Smarty and an edited Blade
  template both showed after a save (a copy of OJS `main`).
- Introduced: `git log -S clearTemplateCache` on the theme-saving code
  ends at e898924261 (`ThemePlugin::saveOption()`), carried into the API
  by 5f3be929e6 (2019). The Blade folder is `git blame` on `PKPContainer`.
- Upstream search 2026-12-23, pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops,
  pkp/ui-library: "Invalid compiled template", "File does not exist at
  path", "Failed opening required", t_compile, clearTemplateCache,
  clearCompiledTemplate, "Delete Template Cache", theme save blank page.
  `pkp/pkp-lib#8902` (closed, on WAMP) logs "Invalid compiled template"
  beside an unrelated fault.
- The trial on OJS and OMP, and on the copy above, ran the diff with one
  more line, Smarty's `_clearTemplateCache()`, which `clearAllCache()`
  calls anyway. The diff as it stands was walked on OPS `main` and 3.5
  (no `500` in 1,500 requests on either, and the same neighbour result).
- Eidos arrived in `pkp/ojs#5784` (2026-12-01); no OJS tag holds it.
- The 3.4 and 3.3 datasets hold the same published items (OJS article 1,
  OMP book 5, OPS preprint 17); their addresses carry no language.
- Not checked: a failed form on screen; a compiled file of another
  system user; the site's own "Theme" tab and "Delete Template Cache" as
  triggers, on screen (they call the same method); Apache and PHP-FPM;
  the unit test is described, not written.
