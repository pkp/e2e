# After upgrading from 3.3, a theme's multilingual settings show the English text empty, and the next Save erases it

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code; the locale codes changed with 3.4)
- **Introduced** `pkp/pkp-lib#8650` for `pkp/pkp-lib#8598` · [e5feea4c4b](https://github.com/pkp/pkp-lib/commit/e5feea4c4b505cb7f104f89e9b143fe28c97462c) · 2023-02-14 · Alec Smecher (asmecher)
- **Upstream** pkp/pkp-lib#12129 (open), this report's origin; no pull request names it
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#12129`
- **Checked** 2026-12-11, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

A journal, press or preprint server fills in a theme's multilingual
settings on 3.3, then upgrades. In Settings › Website › "Appearance" ›
"Theme", the English box of each such setting is now empty. The French
box keeps its text, and the field still says "2/2 languages completed",
because it counts the hidden English text.

The English text is still in the database, filed under 3.3's code for
English (`en_US`); the form looks only under the new code (`en`).
Readers on English pages still see it until the next "Save" of the
theme settings. That save, with or without a change, writes the empty box
over it: the text is gone, and English pages show the French text in
its place. Nothing warns the manager.

It needs a theme with multilingual settings, which no theme bundled
with 3.3, 3.4 or 3.5 has, so it hits installs running a third-party
theme. The same happens to every language whose code changed in 3.4
(German, Spanish, Italian and most others), not only English.

## Impact

- **Lost:** the theme's texts in English and in the other languages
  whose code changed. They survive in the database until the first
  save of the theme settings, and the proposed fix restores them up to
  then; every save made before the fix is installed loses them for good.
- **Who:** the journal manager of an install upgraded from 3.3 that
  used a theme with multilingual settings: the form shows the boxes
  empty at once, and the first save erases the texts. After that save,
  readers on English pages get the text of another language.
- **Way round:** type the texts again in each affected language, from
  a copy kept elsewhere or read from the database before the first
  save (the `plugin_settings` row of the theme's setting).

Medium: the texts are lost silently on an ordinary save and the way
round needs a copy most managers will not have, but only installs that
run a third-party theme with multilingual settings and upgrade from 3.3
meet it, and what readers lose is a theme's own texts, not content. A
widely used theme with such settings would raise it to high.

## Steps to reproduce

Preconditions:

- The default dataset, OJS `stable-3_3_0` (pkp/datasets
  `ojs/stable-3_3_0/pgsql`): its database dump, files directory and
  `config.inc.php` loaded; no 3.3 code needs to run. The journal,
  "Journal of Public Knowledge", is in English and French (Canada).
- In that database, a theme setting saved in both languages. A manager
  makes one in "Appearance" › "Theme" only with a theme that is not
  part of the release (the origin issue edits the default theme's
  `init()` instead), so the row is given here as SQL. It is the row 3.3
  writes when the manager saves "Tagline" as "lt11d English tagline"
  and "lt11d slogan français", filed under Eidos, the theme OJS `main`
  bundles with a multilingual "Tagline", so that `main` can show it:

  ```sql
  INSERT INTO plugin_settings (plugin_name, context_id, setting_name, setting_value, setting_type)
  VALUES ('eidostheme', 1, 'tagline',
          '"{\"en_US\":\"lt11d English tagline\",\"fr_CA\":\"lt11d slogan français\"}"', 'object');
  ```

  (PostgreSQL, which reads the backslashes as written; on MySQL write
  each as two.)

Steps:

1. Put OJS `main`'s code in place, keep that `config.inc.php`, and run
   `php tools/upgrade.php upgrade`. It ends "Successfully upgraded to
   version 3.6.0.0".
2. Sign in as `dbarnes`.
3. Settings › Website › "Plugins": tick "Eidos".
4. "Appearance" › "Theme": choose "Eidos" in "Theme".
5. Read "Tagline": the English box and the line under it; then press
   "French" at the top of the form and read the French box.
6. Click "Save".
7. Reload the page and read "Tagline" again, as in step 5.

[OMP and OPS on `main`, and OJS, OMP and OPS on 3.5: no bundled theme
there has a multilingual setting, so the precondition is the same
INSERT with `'defaultthemeplugin'` in place of `'eidostheme'` (the
origin issue's case), the steps end at step 1, and the row is read:
`SELECT setting_value FROM plugin_settings WHERE setting_name = 'tagline';`.]

**Expected:** after step 1 the stored value is keyed `en` and `fr_CA`.
In step 5 the English box holds "lt11d English tagline" and the French
box "lt11d slogan français"; after steps 6 and 7 both are still there.

**Observed:** after step 1 the value is unchanged, still keyed `en_US`
(on OJS, OMP and OPS, `main` and 3.5):

```
"{\"en_US\":\"lt11d English tagline\",\"fr_CA\":\"lt11d slogan français\"}"
```

In step 5 the English box is empty, the line under it says "2/2
languages completed", and the French box holds "lt11d slogan
français". Step 6 answers "Saved"
(`PUT /index.php/publicknowledge/api/v1/contexts/1/theme`, 200), and
the stored value is now:

```
"{\"fr_CA\":\"lt11d slogan français\",\"en\":null}"
```

After step 7 the English box is still empty and the line says "1/2
languages completed": "lt11d English tagline" is no longer stored.

## Cause

The 3.4 upgrade renamed the locale codes (`en_US` to `en`, `de_DE` to
`de`, and so on) in every `locale` column and in a few settings that
store locale lists, in lib/pkp
`classes/migration/upgrade/v3_4_0/MergeLocalesMigration.php` `up()`.
`plugin_settings` has no `locale` column, so its settings-table loop
skips it (`if (!Schema::hasColumn($tableName, 'locale')) continue;`).
A plugin's multilingual setting is stored there as one JSON object
keyed by locale, and `up()` renames those keys only for the Custom Block
Manager's `blockTitle` and `blockContent` (added later by
`pkp/pkp-lib#9152`). A theme's multilingual option, saved by
`ThemePlugin::saveOption()` as a twice-encoded JSON object of type
`object`, keeps its `en_US` key.

After the upgrade `ThemePlugin::getOptionValues()` returns that object
as it is stored, and `PKPThemeForm` hands it to the multilingual field,
which shows one box per form locale, `en` and `fr_CA`: there is no `en`
key, so the English box is empty. ui-library `FieldBase.vue`
`multilingualFieldsCompleted()` counts the non-empty values whatever
their keys, hence "2/2". On "Save", ui-library `Form.vue`
`submitValues()` sends only the keys that are form locales, so `en_US`
is dropped in the browser; `PKPContextController::editTheme()` passes
the value on unchanged to `saveOption()`, which replaces the row.

The reader's pages use `ThemePlugin::getLocalizedOption()`, whose
`getBestLocalizedData()` falls back to the first non-empty value when
the page's locale and the primary locale have none. So before the save
a page whose language changed code shows the first text stored: here
the English text, which comes first, on English pages; where two of a
journal's languages changed code (German and English), both show the
same one. After the save the English pages fall back to the French
text.

The 3.5 rename has the same gap: lib/pkp
`classes/migration/upgrade/v3_5_0/I9707_WeblateUILocales.php` `up()`
rewrites `plugin_settings` values only for `blockTitle` and
`blockContent`, so a theme option keyed `fr_FR`, `pt_PT`, `zh_CN` or
another code 3.5 renamed keeps its old key after an upgrade from 3.4.

Reach:

- Every theme with a multilingual option (`isMultilingual`), on the
  three apps: the stored row was seen unchanged after the upgrade on
  OJS, OMP and OPS, `main` and 3.5; the form was seen on OJS `main`
  only. The site's own theme settings (Administration › "Site Settings"
  › "Appearance", `context_id` 0) are stored the same way (code).
- The reader's pages, and the 3.4 → 3.5 case above: read in the code,
  not seen on screen.
- Any other plugin that stores a locale-keyed object in
  `plugin_settings` (code): none bundled besides themes and the Custom
  Block Manager; third-party plugins that do so are hit the same way.
- Installs already upgraded: their rows still hold the old keys until
  their first save, so a fix must repair stored data, not only change
  the 3.4 and 3.5 steps.

## Proposed fix

A proposal; the team decides. Add one upgrade migration in pkp-lib,
`PKP\migration\upgrade\v3_5_0\I12129_RepairPluginSettingLocaleKeys`,
that renames the locale keys of every locale-keyed object in
`plugin_settings`. Register it in each app's `dbscripts/xml/upgrade.xml`
in the two blocks where `I13778_RepairRenamedLocaleDefaults` runs: the
`minversion="3.1.0.0" maxversion="3.4.9.9"` block (an upgrade from 3.3
or 3.4), and the `minversion="3.5.0.0" maxversion="3.5.0.99"` block (an
install already on 3.5). The diffs:
[fix-ojs.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgrade-theme-option-texts-lose-english/fix-ojs.diff),
[fix-omp.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgrade-theme-option-texts-lose-english/fix-omp.diff),
[fix-ops.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgrade-theme-option-texts-lose-english/fix-ops.diff)
(the same migration file; each app's `upgrade.xml`).

The migration:

- builds one map from both renames, chained:
  `MergeLocalesMigration::getAffectedLocales()`, then
  `I9707_WeblateUILocales::getAffectedLocales()`. So `en_US` → `en`,
  `bs_BA` → `bs` → `bs_Latn`, and Norwegian Bokmål, renamed `nb_NO` →
  `nb` in 3.4 and back to `nb_NO` in 3.5, keeps `nb_NO` from 3.3 while a
  3.4 `nb` becomes `nb_NO`;
- leaves out any old code that is in `site.installed_locales`. That is
  the test of whether the install still has a language under that code.
  `I13562_RepairWeblateUILocales` skips old codes that are still valid
  in `Locale::getWeblateLocaleNames()`, but that list holds `en_US`, so
  its test would keep the very key this issue is about. On a stock
  install no old code is installed after the upgrade; the test guards a
  locale folder an install added itself under an old code;
- reads the `plugin_settings` rows of type `object`, decodes each once
  or twice (`saveOption()` encodes twice), and acts only on an object
  whose keys are all locales (`Locale::isLocaleValid()` or an old code
  of the map) and include an old code;
- renames those keys, keeping a value already stored under the new
  code unless it is empty, and writes the object back in the shape it
  was read in.

It runs where the 3.5 locale repairs run and, like them, can run twice
without harm. It keeps what `pkp/pkp-lib#8598` was for: every stored
locale follows the new codes. Tried on `main` on OJS, OMP and OPS:
after the upgrade the value is keyed `en` and `fr_CA`, and on OJS the
English box shows "lt11d English tagline" in step 5 and still does
after "Save" and a reload. A check that the fix reaches no further:
two extra rows, one object keyed by `en_US` and a key that is not a
locale, and one keyed by codes that did not change, came through the
upgrade untouched, and every `plugin_settings` row read the same with
the fix in and out.

**Alternatives:**

- Rename the keys inside `MergeLocalesMigration` and
  `I9707_WeblateUILocales` themselves: fixes the next upgrades from 3.3
  and 3.4 only.
- List the theme options by loading the theme plugins in the migration
  (`isMultilingual`): exact, but a theme's `init()` is written for a
  request (Eidos's reads the request's context), and a theme not yet
  copied into the new release (a third-party one) would be missed.
- Map old keys when `ThemePlugin::getOptionValues()` reads them: a
  workaround at one reader that leaves the stored data wrong for every
  other reader.

**What goes with it:** a unit test of the key rename (an object encoded
once and twice, a key kept when the new one already has text, a list
and an object with a non-locale key left alone); the upgrade from the
3.3 dataset in pkp's CI then covers the step. The migration and the two
`upgrade.xml` lines apply to `stable-3_5_0` as written.

Medium: one upgrade migration in pkp-lib that repairs stored data,
registered in three apps.

## Evidence

- Kept script:
  `shared/playwright/checks/issues/upgrade-theme-option-texts-lose-english/walk.js`
  with `lib.js` beside it, run after a reset of a dataset install to
  the 3.3 dataset:
  `PROBE_FEATURE=<f> PROBE_AGENT=<a> node bin/probe.js all shared/playwright/checks/issues/upgrade-theme-option-texts-lose-english/walk.js`
  (`LT_MODE=nb` runs the check that the fix reaches no further). The
  unit test proposed was not written.
- The precondition's SQL writes what 3.3's
  `PKPContextHandler::editTheme()` → `ThemePlugin::saveOption()` →
  `Plugin::updateSetting()` → `PluginSettingsDAO::updateSetting()`
  writes for a multilingual value: `getType()` gives `object`,
  `convertToDb()` JSON-encodes it, and `updateSetting()` encodes the
  string again (lib/pkp `stable-3_3_0`
  `classes/plugins/ThemePlugin.inc.php` `saveOption()`,
  `classes/plugins/PluginSettingsDAO.inc.php` `updateSetting()`,
  `classes/db/DAO.inc.php` `convertToDB()`, `JSON_UNESCAPED_UNICODE`);
  the origin issue's rows have that twice-encoded shape. It does not
  fit REPORT.md's exception for SQL preconditions (state only an
  outside service creates): the screens create it only with a theme
  from outside the release or an edited bundled theme, and the SQL is
  the one way that leaves the release's code as shipped. The upgrade
  does not look at the plugin name, so Eidos, absent from 3.3, stands
  in for that theme.
- Reproduced on `main` (OJS b1ec034783, OMP 49428969e, OPS 54f4eb68d5;
  lib/pkp 8b5643375d) and on `stable-3_5_0` (OJS de74352074, OMP
  f9910f58e, OPS d32fe2c0b1; lib/pkp ce61febf00), PostgreSQL, from
  pkp/datasets `<app>/stable-3_3_0/pgsql` (3.3.0.25), upgraded to
  3.6.0.0 and 3.5.0.7. MySQL not checked; the migration code reads no
  database-specific feature.
- 3.4 (code): `MergeLocalesMigration::up()` on pkp-lib
  `origin/stable-3_4_0` (c0bff44f51) has the same settings-table loop
  and the same Custom-Block-only `plugin_settings` code; 3.4's
  `ThemePlugin::getOptionValues()` decodes multilingual options the
  same way (since `pkp/pkp-lib#6186`). 3.3 (code; app
  `upstream/stable-3_3_0` 8c435cf489, lib/pkp `origin/stable-3_3_0`
  1b0700cb7f): no locale rename; 3.3 writes the `en_US` keys.
- Introduced: `MergeLocalesMigration.php` came whole with e5feea4c4b
  (Dimitris Efstathiou, "pkp/pkp-lib#8598 Merge Fixes", 2023-02-14), in
  PR `pkp/pkp-lib#8650` "Standardize locale codes" by Alec Smecher
  (asmecher), merged 2023-02-17; its `plugin_settings` handling was the
  settings-table loop only. The Custom Block Manager keys were added by
  1d60ce3fbb (`pkp/pkp-lib#9152`, PR `pkp/pkp-lib#9156`, 2023-07-13);
  the 3.5 counterpart in `I9707_WeblateUILocales` by f50463790b
  (`pkp/pkp-lib#10729`, 2024-12-18).
- Upstream (searched 2026-12-11 in pkp/pkp-lib, pkp/ojs, pkp/omp,
  pkp/ops and pkp/ui-library): only the origin matches.
  `pkp/pkp-lib#6186` and `pkp/pkp-lib#9803` (multilingual theme options
  failing to save) and `pkp/pkp-lib#10729` (I9707 and the custom
  blocks) are other faults.
- Not seen on screen: the reader's pages (Eidos shows "Tagline" only
  beside an uploaded logo) and the 3.4 → 3.5 case; both rest on the
  code read in Cause.
