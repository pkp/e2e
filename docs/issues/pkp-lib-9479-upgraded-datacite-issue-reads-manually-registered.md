# After an upgrade from 3.3, an issue DataCite registered reads "manually registered" on the DOIs page

- **Severity** low
- **Effort** small
- **Kind** intention gap
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: none (code; 3.4.0-0 to 3.4.0-3 had it, fixed in 3.4.0-4)
  - 3.3: none (code; no DOIs page)
- **Introduced** `pkp/ojs#3663` for `pkp/pkp-lib#7521` · [2ad00cf51e](https://github.com/pkp/ojs/commit/2ad00cf51eb561445ca82a3ae24f23724258fbb4) · 2022-12-13 (merged 2023-02-02) · Erik Hanson (ewhanson)
- **Upstream** pkp/pkp-lib#9282 (closed) reports a misspelled word in the upgrade code, the cause of this fault, together with another fault; the word was corrected on `stable-3_4_0` (pkp/ojs#4033) but not in the pull request for `main` (pkp/ojs#4084)
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#9479`
- **Checked** 2026-12-29, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A 3.3 journal registered the DOI of an issue with DataCite from within
OJS. After the upgrade, the DOIs page says of that issue "This item has
been manually registered with a registration agency.", although nobody
marked it by hand. Articles registered the same way correctly read "The
metadata for this item has been submitted to DataCite."

The DOI, its "Registered" status and the registration at DataCite are
right. Only the note on how the issue was registered is wrong, and the
upgrade deletes the old record that would show it.

## Impact

- **Lost:** nothing at DataCite. An editor may believe that a colleague
  registered the issue elsewhere.
- **Who:** editors of journals that registered issue DOIs with DataCite
  through OJS on 3.3 and upgraded from there straight to 3.4.0-0 to
  3.4.0-3, to 3.5 or to `main`. A journal that went from 3.3 to 3.4.0-4
  or later first is not affected.
- **Way round:** on the DOIs page, tick the issue, choose "Mark DOIs
  Unregistered", then "Deposit DOIs". By the code, this corrects the
  note. It sends the metadata to DataCite again and was not tried.

Low: only a note is wrong, and nothing else in OJS depends on it.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `stable-3_3_0` (a 3.3 install), OJS.
- The folder `usageStats/usageEventLogs` in the install's files
  directory is empty. The dataset ships the log of the day it was built,
  which the upgrade's first check refuses.

On 3.3:

1. Sign in as `rvaca`. Under Settings › Website › "Plugins", tick "DOI".
   In its "Settings", tick "Issues" and "Articles", enter the "DOI
   Prefix" `10.1234` and press "Save".
2. Open the plugin's "Settings" again, press "Assign DOIs" and confirm.
3. Go to Tools › "DataCite Export/Registration Plugin". Enter any
   "Username (symbol)" and "Password" and press "Save".
4. Pressing "Register" for the issue "Vol. 1 No. 2 (2014)" and for
   article 17 needs a DataCite account. Store what 3.3 stores when
   DataCite accepts them:

   ```sql
   INSERT INTO issue_settings (issue_id, locale, setting_name, setting_value, setting_type)
   VALUES (1, '', 'datacite::status', 'registered', 'string'),
          (1, '', 'datacite::registeredDoi', '10.1234/jpkjpk.v1i2', 'string');
   INSERT INTO submission_settings (submission_id, locale, setting_name, setting_value)
   VALUES (17, '', 'datacite::status', 'registered'),
          (17, '', 'datacite::registeredDoi', '10.1234/jpkjpk.v1i2.17');
   ```

The upgrade:

5. Replace the 3.3 code with the `main` code (3.5: the `stable-3_5_0`
   code), keeping `config.inc.php` and the files directory, and run
   `php tools/upgrade.php upgrade`.

On the new version:

6. Sign in as `dbarnes`. Under Settings › Distribution › "DOIs" ›
   "Registration", choose "DataCite" and press "Save".
7. Open "DOIs", then the "Issues" tab, and expand "Vol. 1 No. 2 (2014)".
8. On the "Articles" tab, expand article 17.

**Expected:** both items read "Registered", and both boxes say "The
metadata for this item has been submitted to DataCite."

**Observed:** both items read "Registered". The article's box is as
expected. The issue's box says:

> This item has been manually registered with a registration agency.

## Cause

3.3 stores `registered` for an item that DataCite accepted and
`markedRegistered` for one an editor marked by hand. The upgrade keeps
the difference: in the first case only, it stores the agency's name with
the DOI, as `registrationAgency`. When a registered DOI has no such name,
the DOIs page says that it was registered by hand (ui-library,
`DoiListItem.vue`).

For issues, `I7014_DoiMigration::_migrateDataciteSettingsToContext()`
(OJS, `classes/migration/upgrade/v3_4_0/I7014_DoiMigration.php`, line
386) compares the status with a misspelled word:

```php
if ($item['datacite::status'] === 'regisetered') {
```

No status ever equals it, so no issue gets the agency's name. The article
and galley parts of the same method (lines 451 and 515) and the two
Crossref parts (lines 135 and 251) spell it correctly.

The correction on `stable-3_4_0` is
[f1737c7c0b](https://github.com/pkp/ojs/commit/f1737c7c0b2ba1030a678385e00ed73c605e6a1b).
`stable-3_5_0` was branched from `main` later, so it has the misspelled
word too.

## Proposed fix

Port the correction to `main` and `stable-3_5_0`
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgraded-datacite-issue-reads-manually-registered/fix.diff)):

```diff
-                    if ($item['datacite::status'] === 'regisetered') {
+                    if ($item['datacite::status'] === 'registered') {
```

Tried on `main`: with the fix, the issue's box reads "The metadata for
this item has been submitted to DataCite." An issue and an article marked
by hand on 3.3 read "manually registered" with and without the fix.

**Alternatives:** none.

**What goes with it:**

- Merge it together with the fix for
  [the upgrade that stops over a registration without a DOI](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-9479-upgrade-stops-datacite-status-without-doi.md).
  On MariaDB, an issue that has a DataCite status but no DOI gets through
  the upgrade today only because of the misspelled word. With the word
  corrected and nothing else, such an issue stops the upgrade there, as
  it already does on PostgreSQL and MySQL.
- No repair for journals already upgraded: the migration deletes the
  issue's old status, so the database no longer shows which issues OJS
  registered itself. An editor who knows can use the way round.
- Backport: the diff applies as written to `stable-3_5_0` (checked with
  `patch --dry-run`).
- Guard: OJS's upgrade test from `stable-3_3_0`
  (`.github/workflows/main.yml`) loads the `stable-3_3_0` dump of
  pkp/datasets. It would need an issue with a DOI and `datacite::status`
  `registered` in that dump, and a check of the DOI's
  `registrationAgency` after the upgrade.

Small: one word in one file.

## Evidence

- Kept script:
  [shared/playwright/checks/issues/upgraded-datacite-issue-reads-manually-registered/walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgraded-datacite-issue-reads-manually-registered/walk.js)
  and `lib.js` beside it; the header gives the commands.
- Walked on PKP's default test dataset for `stable-3_3_0` (pkp/datasets
  c8c71fe3), PostgreSQL: steps 1 to 3 on the 3.3 code (PHP 8.2) in a
  browser, the rest on PHP 8.3.38 on `main` and `stable-3_5_0`. Both as
  Observed.
- Step 4 writes what `DataciteExportPlugin::depositXML()` and
  `DOIPubIdExportPlugin::saveRegisteredDoi()` store after DataCite's
  answer. After the upgrade, `doi_settings` held `registrationAgency`
  (`DataciteExportPlugin`) for the article's DOI and nothing for the
  issue's.
- The check of items marked by hand is a run of its own (`IR_MARKED=1`,
  which stores `markedRegistered` for both items), with and without the
  fix. The fix itself was tried on the Steps as written.
- Code reads: `main` OJS 8d2302c8f6 and `stable-3_5_0` OJS 1838d13871:
  the same migration but for class aliases. `stable-3_4_0` OJS
  de05379a4d: spelled correctly; the first release tag that contains
  f1737c7c0b is `3_4_0-4`. The tags `3_4_0-0` to `3_4_0-3` have the
  misspelled word.
  `stable-3_3_0` OJS 6cf2a862e6: no such migration. Nothing in OJS, its
  pkp-lib or ui-library reads `registrationAgency` of a DOI except
  `DoiListPanel.vue`, which hands it to `DoiListItem.vue` for the note.
- Way round, read in the code: `markUnregistered()` in pkp-lib's DOI
  repository changes only the status. The deposit then runs
  `DataciteExportPlugin::updateDepositStatus()`, which stores
  `registrationAgency` once DataCite accepts the issue.
- The Steps were walked on PostgreSQL only; the comparison is plain PHP
  and does not depend on the database. That the corrected word alone stops
  the upgrade on MariaDB was seen on `main` with the other report's script
  (`IR_MODE=cases IR_DB=mariadb IR_CASES=issue-datacite-registered`) and
  this report's `fix.diff` applied: "1366 Incorrect integer value: ''".
