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

A journal, press or preprint server that filled in a theme's
multilingual settings on 3.3 and then upgrades finds those settings
empty in English. Settings › Website › "Appearance" › "Theme" shows the
English box blank, while the French box keeps its text and the field
says "2/2 languages completed".

The English text is still stored, under the language code 3.3 used,
which the settings form no longer reads. The first "Save" of the theme settings
afterwards, for any change or none, writes the blank English box over
it, and the text is gone without a warning. The way round is to type
every such text again in English after the upgrade.

It needs a theme with multilingual settings, which no theme bundled
with 3.3, 3.4 or 3.5 has, so it meets installs running a third-party
theme. The same holds for every language whose code changed in 3.4
(German, Spanish, Italian and most others), not English alone.

## Impact

- **Lost:** the theme's texts in English and the other renamed
  languages, for good after the next theme save. No one is told.
- **Who:** the journal manager of an install upgraded from 3.3 that
  used a theme with multilingual settings, the first time they open or
  save the theme settings.
- **Way round:** type the texts again in each affected language after
  the upgrade, from a copy kept elsewhere; once the theme settings are
  saved, only a database backup holds the old text.

Medium: the theme's own texts are silently lost on an ordinary save,
but only on installs that run a third-party theme with multilingual
settings and upgrade from 3.3, and the manager can type them again; a
bundled theme with such settings carried over from 3.3 would raise it.

## Steps to reproduce

Preconditions:

- The default dataset, OJS `stable-3_3_0` (pkp/datasets
  `ojs/stable-3_3_0/pgsql`), as a 3.3 install: "Journal of Public
  Knowledge", in English and French (Canada).
- On it, a theme setting saved in both languages. No theme bundled with
  3.3 has a multilingual setting (the origin issue adds one to the
  default theme's `init()`), so this is the row a theme writes when the
  journal manager saves its "Tagline" as "lt11d English tagline" and
  "lt11d slogan français", for the theme OJS `main` bundles with a
  multilingual "Tagline", Eidos:

  ```sql
  INSERT INTO plugin_settings (plugin_name, context_id, setting_name, setting_value, setting_type)
  VALUES ('eidostheme', 1, 'tagline',
          '"{\"en_US\":\"lt11d English tagline\",\"fr_CA\":\"lt11d slogan français\"}"', 'object');
  ```

  (PostgreSQL, which reads the backslashes as written; on MySQL write
  each as two.)

Steps:

1. Put OJS `main`'s code in place, keep the 3.3 `config.inc.php`, and
   run `php tools/upgrade.php upgrade`. It ends "Successfully upgraded
   to version 3.6.0.0".
2. Sign in as `dbarnes`.
3. Settings › Website › "Plugins": tick "Eidos".
4. "Appearance" › "Theme": choose "Eidos" in "Theme".
5. Read "Tagline": the English box, then the "French" one.
6. Click "Save".
7. Reload the page and read "Tagline" again.

[OMP and OPS on `main`, and the three apps on 3.5: no bundled theme
has a multilingual setting, so the steps end at step 1, with the
origin issue's own row (`defaultthemeplugin`, `tagline`) and a read of
it: `SELECT setting_value FROM plugin_settings WHERE setting_name = 'tagline';`.]

**Expected:** after step 1 the stored value is keyed `en` and `fr_CA`.
In step 5 the English box holds "lt11d English tagline" and the French
box "lt11d slogan français"; after steps 6 and 7 both are still there.

**Observed:** after step 1 the value is unchanged, still keyed `en_US`
(on OJS, OMP and OPS, `main` and 3.5):

```
"{\"en_US\":\"lt11d English tagline\",\"fr_CA\":\"lt11d slogan français\"}"
```

In step 5 the English box is empty and the French box holds "lt11d
slogan français"; under the field the form says "2/2 languages
completed". Step 6 answers "Saved" (`PUT /index.php/publicknowledge/api/v1/contexts/1/theme`,
200), and the stored value is now:

```
"{\"fr_CA\":\"lt11d slogan français\",\"en\":null}"
```

After step 7 the English box is still empty and the form says "1/2
languages completed": "lt11d English tagline" is no longer stored
anywhere.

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
as it is stored, `PKPThemeForm` hands it to the multilingual field, and
the field shows one box per supported locale, `en` and `fr_CA`: there is
no `en` key, so the English box is empty. The field's "languages
completed" count reads the keys it was given, `en_US` included, hence
"2/2". On "Save" `PKPContextController::editTheme()` hands the field's
value, keyed by the supported locales, to `saveOption()`, which replaces
the whole row; the `en_US` text is dropped.

The 3.5 rename has the same gap: lib/pkp
`classes/migration/upgrade/v3_5_0/I9707_WeblateUILocales.php` `up()`
rewrites `plugin_settings` values only for `blockTitle` and
`blockContent`, so a theme option keyed `fr_FR`, `pt_PT`, `zh_CN` or
another code 3.5 renamed keeps its old key after an upgrade from 3.4
(read in the code, not walked).

Reach:

- Every theme with a multilingual option (`isMultilingual`), on the
  three apps, for a journal's settings and for the site's
  (Administration › "Site Settings" › "Appearance", `context_id` 0,
  read in the code): the stored row was read unchanged after the upgrade on
  OJS, OMP and OPS, `main` and 3.5 (walked); the form was seen on OJS
  `main` only, where Eidos is the one bundled theme with such options.
- The reader's pages (code): `ThemePlugin::getLocalizedOption()` falls
  back to the first non-empty value of the object, so before the save a
  reader can get the text of another language (on a German and English
  journal, the English text on German pages); after the save, the
  English pages fall back to the French text. Not walked: Eidos shows
  "Tagline" only beside an uploaded logo.
- Any other plugin that stores a locale-keyed object in
  `plugin_settings` (code): none bundled besides themes and the Custom
  Block Manager; third-party plugins that do so are hit the same way.
- Installs already upgraded: their rows still hold the old keys
  (walked: the rows above), so a fix must repair stored data, not only
  the 3.4 and 3.5 steps.

## Proposed fix

A proposal; the team decides. Add one upgrade migration in pkp-lib,
`PKP\migration\upgrade\v3_5_0\I12129_RepairPluginSettingLocaleKeys`,
that renames the locale keys of every locale-keyed object in
`plugin_settings`, and register it in each app's
`dbscripts/xml/upgrade.xml` where `I13778_RepairRenamedLocaleDefaults`
already runs: in the 3.5.0.0 step (an upgrade from 3.3 or 3.4) and in
the 3.5.0.x step (an install already on 3.5). The diffs:
[fix-ojs.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgrade-theme-option-texts-lose-english/fix-ojs.diff),
[fix-omp.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgrade-theme-option-texts-lose-english/fix-omp.diff),
[fix-ops.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgrade-theme-option-texts-lose-english/fix-ops.diff)
(the same migration file; each app's `upgrade.xml`).

The migration:

- builds one map from both renames, chained
  (`MergeLocalesMigration::getAffectedLocales()`, then
  `I9707_WeblateUILocales::getAffectedLocales()`: `en_US` → `en`,
  `bs_BA` → `bs` → `bs_Latn`), leaving out any old code that is still
  in `site.installed_locales`, as `I13778` does, so a code that is
  valid again on 3.5 (`bs`, `pt_PT`) is not touched where the install
  uses it;
- reads the `plugin_settings` rows of type `object`, decodes each once
  or twice (`saveOption()` encodes twice), and acts only on an object
  whose keys are all locales (`Locale::isLocaleValid()` or an old code
  of the map) and include an old code;
- renames those keys, keeping a value already stored under the new
  code unless it is empty, and writes the object back in the shape it
  was read in.

It follows the repair pattern the 3.5 locale fixes use
(`I13562_RepairWeblateUILocales`, `I13778_RepairRenamedLocaleDefaults`:
an idempotent migration in both steps), keeps what `pkp/pkp-lib#8598`
was for (every stored locale follows the new codes), and covers every
plugin, not a list of setting names. Tried on `main`, OJS, OMP and OPS:
after the upgrade the value is keyed `en` and `fr_CA`, and on OJS the
English box shows "lt11d English tagline" in step 5 and still does
after "Save" and a reload. The neighbour check, the 3.3 dataset
upgraded with one object keyed by `en_US` and a non-locale key and one
keyed by locales that did not change, left both as they were and read
every `plugin_settings` row the same with the fix in and out.

**Alternatives:**

- Rename the keys inside `MergeLocalesMigration` and
  `I9707_WeblateUILocales` themselves: fixes the next upgrades from 3.3
  and 3.4, but not the installs already upgraded, which need the repair
  anyway.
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
`upgrade.xml` lines apply to `stable-3_5_0` as written. A note for the
team: an install that saved its theme settings after the upgrade has
already lost the old text; the migration cannot bring it back.

Medium: one upgrade migration in pkp-lib with a repair of stored data,
registered in the three apps' upgrade scripts, and its test.

## Evidence

- Kept script:
  `shared/playwright/checks/issues/upgrade-theme-option-texts-lose-english/walk.js`
  with `lib.js` beside it. Before each run
  `PKP_E2E_DATASET_BRANCH=stable-3_3_0 npm run fleet-prep -- --feature <f> --dataset <n> --reset`
  (it writes the 3.3 dataset's own `config.inc.php` into the fleet's
  config; the script then loads the 3.3 dump itself, adds the row and
  runs the upgrade), then
  `bin/app-lock.sh shared ojs,omp,ops -- env PROBE_FEATURE=<f> PROBE_AGENT=<a> node bin/probe.js all shared/playwright/checks/issues/upgrade-theme-option-texts-lose-english/walk.js`;
  on 3.5 with `PKP_E2E_LINE=stable-3_5_0` in front of both and
  `PROBE_RUN=r35`. `LT_MODE=nb` runs the neighbour check alone.
- Fix trial on `main`, one command under
  `bin/app-lock.sh exclusive ojs,omp,ops`: `node bin/try-fix.js apply`
  of `fix-<app>.diff` to each app, the 3.3 reset and the walk
  (`PROBE_RUN=fix`), the reset and `LT_MODE=nb` (`PROBE_RUN=nb-in`),
  `node bin/try-fix.js revert`, the reset and `LT_MODE=nb`
  (`PROBE_RUN=nb-out`); the neighbour's row digests matched on each app
  (38, 42 and 29 rows). The unit test proposed was not written.
- The precondition row is SQL because no bundled 3.3 theme has a
  multilingual option. It writes what 3.3's
  `PKPContextHandler::editTheme()` → `ThemePlugin::saveOption()` →
  `Plugin::updateSetting()` → `PluginSettingsDAO::updateSetting()`
  writes for a multilingual value: `getType()` gives `object`,
  `convertToDb()` JSON-encodes it, and `updateSetting()` encodes the
  string again (lib/pkp `stable-3_3_0`
  `classes/plugins/ThemePlugin.inc.php` `saveOption()`,
  `classes/plugins/PluginSettingsDAO.inc.php` `updateSetting()`,
  `classes/db/DAO.inc.php` `convertToDB()`, `JSON_UNESCAPED_UNICODE`);
  the origin issue's own rows have that twice-encoded shape. The row
  is written for Eidos (`eidostheme`), which 3.3 does not have, because
  it is the only bundled theme on any version with a multilingual
  option; the migrations do not look at the plugin name.
- Walked on `main` (OJS b1ec034783, OMP 49428969e, OPS 54f4eb68d5;
  lib/pkp 8b5643375d) and on `stable-3_5_0` (OJS de74352074, OMP
  f9910f58e, OPS d32fe2c0b1; lib/pkp ce61febf00), PostgreSQL, from
  pkp/datasets `<app>/stable-3_3_0/pgsql` (3.3.0.25), upgraded to
  3.6.0.0 and 3.5.0.7. Steps 2-7 on OJS `main` only; OMP, OPS and 3.5
  read the row after step 1 (no bundled theme there has a multilingual
  option). MySQL not checked; the migration code reads no
  database-specific feature.
- 3.4 (code): `MergeLocalesMigration::up()` on pkp-lib
  `origin/stable-3_4_0` (c0bff44f51) has the same settings-table loop
  and the same Custom-Block-only `plugin_settings` code; 3.4's
  `ThemePlugin::getOptionValues()` decodes multilingual options the
  same way (since `pkp/pkp-lib#6186`). 3.3 (code; app
  `upstream/stable-3_3_0` 8c435cf489, lib/pkp `origin/stable-3_3_0`
  1b0700cb7f): no locale rename; 3.3 writes the `en_US` keys.
- Introduced: `MergeLocalesMigration.php` came whole with e5feea4c4b
  (Dimitris Efstathiou, "pkp/pkp-lib#8598 Merge Fixes"), in PR
  `pkp/pkp-lib#8650` "Standardize locale codes" by Alec Smecher, merged
  2023-02-17; its `plugin_settings` handling was the settings-table
  loop only. The Custom Block Manager keys were added by 1d60ce3fbb
  (`pkp/pkp-lib#9152`, PR `pkp/pkp-lib#9156`, 2023-07-13); the 3.5
  counterpart in `I9707_WeblateUILocales` by f50463790b
  (`pkp/pkp-lib#10729`, 2024-12-18).
- Upstream search (2026-12-11), pkp/pkp-lib, pkp/ojs, pkp/omp,
  pkp/ops, pkp/ui-library: "theme option en_US upgrade", "theme
  options locale upgrade", "multilingual theme option",
  "MergeLocalesMigration plugin_settings", "theme settings lost after
  upgrade", "I9707_WeblateUILocales plugin_settings", "custom block
  en_US upgrade". Only the origin matches. `pkp/pkp-lib#6186` and
  `pkp/pkp-lib#9803` (multilingual theme options failing to save) and
  `pkp/pkp-lib#10729` (I9707 and the custom blocks) are other faults.
- Unverified: the reader-page fallback in Cause's reach (code read);
  the 3.4 → 3.5 case for codes 3.5 renamed (code read).
