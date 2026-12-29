# Hosted Journals: a journal saved with the path "index" cannot be opened, nor given another path

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** not traced; present since at least [73c4ab5a84](https://github.com/pkp/ojs/commit/73c4ab5a842e73d7a778b660aab75e64e5b6f508) (2004-01-24)
- **Upstream** pkp/pkp-lib#10241 (open), this report's origin; no pull request fixes it. Searched 2026-12-29
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#10241`
- **Checked** 2026-12-29, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

The Site Administrator types "index" in a journal's "Path", on "Create
Journal" or on the journal's "Edit" in "Hosted Journals", and the save
goes through. "index" is the address of the site itself, so the journal
can no longer be opened: its address shows the site's home page. When it
is the site's only enabled journal, the site's home page fails too,
redirecting to itself without end. A press and a preprint server behave
the same.

The path cannot be changed back on screen. Once it is "index", "Edit"
and the Settings Wizard refuse every save of that journal with an error
notice. The journal can still be deleted: a new one is removed and
created again, but one with content stays offline until someone corrects
its path in the database.

## Impact

- **Lost**: access to the journal, for its readers and its editors. If
  no other journal is enabled, the site's home page is down as well.
  Nothing is deleted, and nothing warns the administrator when they
  save.
- **Who**: the Site Administrator who picks this one word as a path,
  and then everyone who uses that journal.
- **Way round**: only "Remove", which deletes the journal with its
  content. The administrator can reach it even while the home page is
  down, by typing the address of the Login page and then of "Hosted
  Journals": signing in ends on the browser's redirect error, but the
  sign-in holds.

Medium: a journal, and on a one-journal site the home page with it, goes
offline and needs a database correction, but only after an administrator
chooses this one word. A more likely word would make it high.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, OJS (OMP and OPS the same, with
  "Press" and "Server" in the screen words).

Creating:

1. Sign in as `admin`.
2. Open Administration › "Hosted Journals"
   (`/index.php/index/en/admin/contexts`).
3. Press "Create Journal".
4. Type "lt29d Journal" in "Journal Title", "LT29D" in "Journal
   Initials", "lt29d Contact" in "Principal Contact Name",
   "lt29d@mailinator.com" in "Principal Contact Email address" and
   "index" in "Path". Choose "Iceland" for "Country", tick "English"
   under "Languages", choose "English" for "Primary locale" and tick
   "Enable this journal to appear publicly on the site".
5. Press "Save".
6. Open `/index.php/index`, then press "lt29d Journal" in the list.
7. Open "Hosted Journals" again, press the arrow of the `index` row,
   then "Edit". Replace "Path" with "lt29d" and press "Save".

Moving an existing journal:

8. Reload "Hosted Journals", press the arrow of the `index` row, then
   "Remove" and "OK". That leaves `publicknowledge` as the only enabled
   journal, which step 10 needs.
9. Press the arrow of the `publicknowledge` row, then "Edit". Replace
   "Path" with "index" and press "Save".
10. Open `/index.php/index`, then `/index.php/publicknowledge`.
11. Open "Hosted Journals", press the arrow of the `index` row, then
    "Edit". Replace "Path" with "publicknowledge" and press "Save".

The install's only journal is now stuck at "index": reload the dataset
to restore it.

**Expected**: steps 5 and 9 are refused with a reason under "Path", and
the Journal of Public Knowledge stays at its address.

**Observed**: steps 5 and 9 save.

- Step 6 shows the site's home page, the list of journals. Pressing
  "lt29d Journal" there loads the same page again.
- Steps 7 and 11 are refused with a notice, and the path stays "index":

  ```
  You can not edit this journal from the site-wide API.
  ```

  The request is `POST /index.php/index/api/v1/contexts/2` (`/1` at step
  11) with `X-Http-Method-Override: PUT`, answered 403. On OMP the
  notice is the raw code `##api.contexts.403.requiresContext##`.
- Step 10: `/index.php/index` and the site's own address `/index.php/`
  fail in the browser with "ERR_TOO_MANY_REDIRECTS".
  `/index.php/publicknowledge` answers "404 Not Found".

The Settings Wizard of the `index` row refuses the same change, on its
"Journal" tab, with the same notice.

Control: the paths "indexes" and "Index" are saved, and their journals
open.

## Cause

`PKPContextService::validate()`
(`lib/pkp/classes/services/PKPContextService.php`) checks a path's
characters, that no other journal has it, and that it is not "0",
"because this will cause router problems". It has no check for "index",
the other path the router cannot give to a journal.

The router keeps that word for the site
(`Application::SITE_CONTEXT_PATH`). `PKPRouter::getContext()` answers
"no journal" for it without looking one up, and for the REST API the
`SetupContextBasedOnRequestUrl` middleware does the same.

- **Why the path cannot be changed back.** "Edit" and the Settings
  Wizard save to the journal's own address, which
  `ContextGridHandler::editContext()` and `AdminHandler::wizard()` build
  from its path. With "index" that is the site's address, where
  `PKPContextController::edit()` refuses every edit on purpose, since the
  journal's plugins are not loaded there.
- **Why the home page redirects without end.**
  `PKPHandler::getTargetContext()` picks the journal the site's home page
  redirects to: the only enabled one, however many disabled ones the site
  has. `IndexHandler::index()` in each app then redirects to its path,
  which is the site's home page again. With several enabled journals the
  method picks the one the site is set to redirect to, so a site that
  redirects to the "index" journal has the same loop (read in the code,
  not walked).

The Settings Wizard's "Journal" tab and the REST API
(`POST /contexts`, `PUT /contexts/{id}`) save through the same
`validate()`, so they accept "index" too (read in the code). No app
overrides the method.

## Proposed fix

Refuse the router's own word in the same method, beside the check for
"0":
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/journal-path-index-shadowed-by-site/fix.diff).

```diff
--- a/lib/pkp/classes/services/PKPContextService.php
+++ b/lib/pkp/classes/services/PKPContextService.php
@@ -328,6 +328,13 @@
             }
         });
 
+        // Ensure that a urlPath is not the one the router reserves for the site
+        $validator->after(function ($validator) use ($props) {
+            if (($props['urlPath'] ?? null) === Application::SITE_CONTEXT_PATH && !$validator->errors()->get('urlPath')) {
+                $validator->errors()->add('urlPath', __('admin.contexts.form.pathReserved'));
+            }
+        });
+
         // Ensure that the primary locale is one of the supported locales
         $validator->after(function ($validator) use ($action, $props, $allowedLocales) {
             if (isset($props['primaryLocale']) && !$validator->errors()->get('primaryLocale')) {
--- a/lib/pkp/locale/en/admin.po
+++ b/lib/pkp/locale/en/admin.po
@@ -61,6 +61,9 @@
 "Are you sure you want to permanently delete {$contextName} and all of its "
 "contents?"
 
+msgid "admin.contexts.form.pathReserved"
+msgstr "This path is reserved for the site. Please choose another path."
+
 msgid "admin.currentVersion"
 msgstr "Current version"
 
```

The message names no journal, press or server, so one text in pkp-lib
serves the three apps.

Tried on `main`, OJS, OMP and OPS. Steps 5 and 9 are refused with "This
path is reserved for the site. Please choose another path." under
"Path", and the Journal of Public Knowledge stays at its address. The
neighbouring cases behave the same with the fix and without it:
"indexes" and "Index" are saved and open, a path in use and "0" are
refused, and an "Edit" that leaves the path alone saves.

**Alternatives**:

- Exclude "index" in the path's pattern in `schemas/context.json`. The
  refusal would then read "The path can only include letters, numbers
  and the characters _ and -…", which is not the reason.
- Let the administrator choose the site's own path, as the pkp-lib issue
  also suggests. It would allow an "index" journal, but it changes the
  routing and every address of the site.

**What goes with it**:

- A journal already stored at "index" is not repaired by this fix. Its
  path has to be changed in the database (the `path` column of
  `journals`, `presses` or `servers`).
  The upgrade check the pkp-lib issue asks for would find such journals;
  it is a separate request.
- API clients get one new refusal, in the form's usual shape
  (`{"urlPath": ["…"]}`).
- The issue about paths of zeros
  ([U59 A11](https://github.com/pkp/e2e/blob/main/docs/issues/U59-A11-journal-path-zeros-refused-as-empty.md))
  changes the check just above this one. The two fixes are independent.
- Backport: 3.5 has the same constant and the same check for "0" to sit
  beside. 3.4 and 3.3 have no such constant and compare with the word
  `'index'`.
- Test: a unit test of `PKPContextService::validate()` with "index"
  (refused) and "indexes" (accepted). pkp-lib has no test of this class,
  so it is a new one, with the context DAO and the site mocked;
  `PlainLanguageSummaryValidationTest` tests a `validate()` with mocks in
  the same way.

Small: the change follows the check beside it, and the new test class is
most of the work. Freeing journals already at "index" is not counted.

## Evidence

- The script
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/journal-path-index-shadowed-by-site/walk.js)
  (helpers in
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/journal-path-index-shadowed-by-site/lib.js))
  takes steps 1–11. Its argument `neighbour` creates journals at
  "indexes" and "Index" and opens them, tries `publicknowledge` and "0"
  as new paths, and saves `publicknowledge`'s "Edit" unchanged. Its
  argument `wizard` moves `publicknowledge` to "index", signs out and in
  again, tries the Settings Wizard, opens the home page with a second
  journal that is not enabled, and presses "Remove":
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/journal-path-index-shadowed-by-site/walk.js [neighbour|wizard]`
  (with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5). The fix was
  applied with
  `node bin/try-fix.js apply shared/playwright/checks/issues/journal-path-index-shadowed-by-site/fix.diff ojs omp ops`
  and taken out with `revert` and the same arguments.
- The walks ran in Chromium on PostgreSQL, on `main` and 3.5, all three
  apps, with the same result on each. `wizard` ran on OJS `main` alone.
  MySQL not checked: the check and
  the router compare in PHP, before any query.
- Datasets: pkp/datasets c8c71fe3 (2026-12-28).
- Branch tips. `main`: OJS 8d2302c8f6, OMP b02d83db0, OPS e3793c3433;
  pkp-lib df3295ba5e. 3.5: OJS 1838d13871, OMP 079b6c4f8, OPS
  807f78b9f5; pkp-lib 8b5600c3fc. 3.4: OJS de05379a4d, OMP 6647ac79c,
  OPS 41b29a3db3; pkp-lib 9291a7c93e. 3.3: OJS 6cf2a862e6, OMP
  a7c77286c, OPS 7d64ebd691; pkp-lib 5dcf8d6e51.
- Code reads, 3.4 and 3.3. `validate()` has the check for "0" and none
  for "index" (`PKPContextService.php`, `PKPContextService.inc.php`).
  `PKPRouter::getContext()` answers no journal for `'index'`.
  `PKPContextHandler::edit()` refuses the site's address with
  `api.contexts.403.requiresContext`, and
  `ContextGridHandler::editContext()` and `AdminHandler::wizard()` build
  the save address from the journal's path.
  `PKPHandler::getTargetContext()` counts enabled journals only. Each app's `IndexHandler::index()` redirects a
  one-journal site to the journal's path.
- Introduced: in OJS 73c4ab5a84 `Request::getJournal()` already looks up
  no journal for "index", and `JournalSiteSettingsForm` already accepts
  that path: it checks only that a path is present, alphanumeric and
  unused. `PKPContextService::validate()` came with pkp-lib 5f3be929e6
  (2018-10-23); 118d293e75 (2021-01-28) added the check for "0".
- Upstream search (2026-12-29): pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops
  and pkp/ui-library, by journal path "index", reserved path, too many
  redirects, the "site-wide API" notice, `SITE_CONTEXT_PATH`,
  `pathRequired` and `PKPContextService validate urlPath`: only the
  origin issue. `pkp/pkp-lib#10023`, merged 2024-07-24, links to it in
  its discussion and does not touch the check.
- OMP's raw code at steps 7 and 11 is a message OMP's `locale/en/api.po`
  lacks and OJS's and OPS's have; the fix here does not add it.
- Not walked: saving "index" from the Settings Wizard, the API used on
  its own, a site with several journals set to redirect to the "index" one,
  the database correction of a stored path, and 3.4 and 3.3.
