# Upgrading a 3.3 journal stops halfway when an item registered with DataCite no longer has its DOI

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: none (code; the step came with 3.4)
- **Introduced** for issues: `pkp/ojs#3196` for `pkp/pkp-lib#7014` · [81664e1421](https://github.com/pkp/ojs/commit/81664e142122e18afc5333eb9602d3e1ea48b2a3) · 2022-02-15 · Erik Hanson (ewhanson); for articles and galleys: `pkp/ojs#3663` for `pkp/pkp-lib#7521` · [2ad00cf51e](https://github.com/pkp/ojs/commit/2ad00cf51eb561445ca82a3ae24f23724258fbb4) · 2022-12-13 · the same author
- **Upstream** pkp/pkp-lib#9479 (open), this report's origin, covering the DataCite case on MariaDB
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#9479`
- **Checked** 2026-12-29, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

When an administrator upgrades a 3.3 journal to 3.4 or later, the
upgrade stops halfway with a database error if an article, galley or
issue was once registered with DataCite and its DOI has since been
deleted. With Crossref, only issues stop it; articles and galleys do
not.

On PostgreSQL and MySQL any such leftover status is enough, even one an
editor set by hand with "Mark registered". On MariaDB the upgrade stops
only for an article or galley that DataCite itself registered, or an
issue that was sent to Crossref.

The database is left half converted: the site's home page answers with a
server error, and running the upgrade again fails. The error does not say
which item is the cause.

A button in 3.3 brings a journal into this state. "Reassign DOIs" only
deletes: it clears every DOI and keeps the record of the registrations.
New DOIs come from a second button, "Assign DOIs", and an item that gets
none there stops the upgrade.

## Impact

- **Lost:** the site, until the administrator restores the 3.3 database
  and code from a backup.
- **Who:** administrators upgrading a 3.3 journal that registered DOIs
  and later deleted some without assigning new ones, for example because
  it stopped giving DOIs to issues.
- **Way round:** on the restored 3.3 site, tick every kind of item that
  was once registered in the settings of the "DOI" plugin, save, and press
  "Assign DOIs". The DOIs come back the same if the prefix and suffix
  settings have not changed. Unpublished items, and journals that type
  each DOI suffix by hand, are not covered: there the leftover records
  have to be deleted in the database.

Medium: the site goes down, but only in a rare state, where a journal
deleted DOIs it had registered and gave those items no new ones.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `stable-3_3_0` (a 3.3 install), OJS, on
  PostgreSQL or MySQL. On MariaDB, see "On MariaDB" below.
- The folder `usageStats/usageEventLogs` in the install's files
  directory is empty. The dataset ships the log of the day it was built,
  which the upgrade's first check refuses.

On 3.3:

1. Sign in as `rvaca`. Under Settings › Website › "Plugins", tick "DOI".
2. Open that plugin's "Settings". Tick "Articles", enter the "DOI
   Prefix" `10.1234`, keep "Use default patterns." and press "Save".
3. Open the plugin's "Settings" again, press "Assign DOIs" and confirm.
4. Go to Tools › "DataCite Export/Registration Plugin" › "Articles".
   Tick article 17, "Antimicrobial, heavy metal resistance …", and press
   "Mark registered". Its status becomes "Marked registered".
5. In the settings of the "DOI" plugin, press "Reassign DOIs" and
   confirm "Are you sure you wish to delete all existing DOIs?".

The upgrade:

6. Replace the 3.3 code with the `main` code (3.5: the `stable-3_5_0`
   code), keeping the files directory and `config.inc.php`. The 3.4
   release notes ask to change `locale` there from `en_US` to `en`; the
   walk left it unchanged. Both versions need PHP 8.2 or later.
7. Run `php tools/upgrade.php upgrade`.
8. Open the home page, `/index.php/publicknowledge`.
9. Run the upgrade again.

**Expected:** step 7 ends with "Successfully upgraded to version
3.6.0.0" (3.5: "3.5.0.7"), and the home page opens.

**Observed** (PostgreSQL): step 7 stops with exit code 2:

```
[migration: APP\migration\upgrade\v3_4_0\I7014_DoiMigration]
…
[downgrade for "APP\migration\upgrade\v3_4_0\MergeLocalesMigration" unsupported: Downgrade not supported]
ERROR: Upgrade failed: DB: SQLSTATE[22P02]: Invalid text representation: 7 ERROR:  invalid input syntax for type bigint: ""
```

Step 8 answers 500 with an empty page. Step 9 fails on the
half-converted database:

```
[A pre-flight check failed. The software was successfully upgraded to 3.3.9.9 but could not be upgraded further (to 3.6.0.0). Check and correct the error, then try again.]
ERROR: Upgrade failed: DB: SQLSTATE[42703]: Undefined column: 7 ERROR:  column at.assoc_id does not exist
```

On MySQL 8.0, step 7 stops on another message:

```
SQLSTATE[22007]: Invalid datetime format: 1292 Truncated incorrect INTEGER value: '' (… SQL: update `dois` set `status` = 3 where `doi_id` = )
```

Control: without step 5 the article keeps its DOI, and the upgrade
finishes.

**On MariaDB** an article marked by hand does not stop the upgrade; one
that DataCite itself registered does. That takes a DataCite account, so
load the fresh 3.3 database, run this SQL instead of steps 1 to 5, and go
on from step 6. It stores what 3.3 stores when DataCite accepts article 1:

```sql
INSERT INTO submission_settings (submission_id, locale, setting_name, setting_value)
VALUES (1, '', 'datacite::status', 'registered'),
       (1, '', 'datacite::registeredDoi', '10.1234/a');
```

Step 7 stops with the error quoted in pkp/pkp-lib#9479:

```
Incorrect integer value: '' for column `ojs`.`doi_settings`.`doi_id` at row 1 (… SQL: insert into `doi_settings` (`doi_id`, `setting_name`, `setting_value`) values (, registrationAgency, DataciteExportPlugin))
```

## Cause

3.3 keeps an item's DOI and its registration in separate settings:
`pub-id::doi`, and `datacite::status` with `datacite::registeredDoi` (or
`crossref::…`). Deleting a DOI, with "Reassign DOIs" or an item's own
"Clear", removes the first and leaves the others.

The 3.4 migration `I7014_DoiMigration` (OJS,
`classes/migration/upgrade/v3_4_0/I7014_DoiMigration.php`) turns each
`pub-id::doi` into a row of the new table `dois`. It then copies the
registrations onto those rows.
`_migrateDataciteSettingsToContext()` reads every item with a DataCite
setting and does not ask whether the item has a DOI. For an item without
one, `doi_id` is null.

The method collects its results in arrays keyed by that id,
`$statuses[$item['doi_id']]` and `$registrationAgencies[$item['doi_id']]`
(lines 393 and 394, and the same in the article and galley parts). PHP
turns a null key into an empty string, so the method runs:

- `update dois set status = 3 where doi_id = ''`. PostgreSQL and MySQL
  8.0 refuse it. MariaDB accepts it and changes nothing.
- `insert into doi_settings (doi_id, …) values ('', …)`, only for an item
  whose status is "registered". MariaDB refuses this one.

The Crossref part, `_migrateCrossrefSettingsToContext()`, fails for
issues in a second way. Before it updates any status, it inserts the
issue's batch number, failure message and agency into `doi_settings` with
`doi_id` null, which all three databases refuse. 3.3 stores a batch
number for every issue Crossref answered, accepted ("Active") or not
("Failed"). An issue marked by hand has none, so it reaches only the
`update`.

The error ends the upgrade for good. The installer undoes the earlier
steps only as far as `MergeLocalesMigration`, which cannot be undone.

Reach on `main` and 3.5, one upgrade per case, the item without a DOI
each time:

| What the item still holds | PostgreSQL, MySQL 8.0 | MariaDB 10.11 |
|---|---|---|
| Article, DataCite "Marked registered" | stops | passes |
| Article or galley, DataCite "Registered" | stops | stops |
| Issue, DataCite "Registered" | stops | passes, see below |
| Issue, Crossref "Marked active" | stops | passes |
| Issue, Crossref "Active" or "Failed" | stops | stops |
| Article, Crossref "Active" | passes | passes |

- Crossref articles and galleys pass because their queries skip items
  without a DOI: `whereNotNull('p.doi_id')` and
  `whereNotNull('pg.doi_id')`. The Crossref issue query (from line 208)
  and the three DataCite queries have no such condition.
- An issue registered with DataCite passes on MariaDB only because of a
  misspelled word in the same method, which has
  [a report of its own](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-9479-upgraded-datacite-issue-reads-manually-registered.md).
  The word is spelled correctly on 3.4, so there such an issue stops the
  upgrade on MariaDB too (code).
- OPS's migration only handles Crossref preprints and has the condition.
  OMP's handles no registrations.

## Proposed fix

Read only the items that have a DOI, as the Crossref part already does
for articles and galleys. One condition goes into each of the four
queries that lack it
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgrade-stops-datacite-status-without-doi/fix.diff),
OJS only):

```diff
             ->whereIn('iss.setting_name', ['datacite::registeredDoi', 'datacite::status'])
+            ->whereNotNull('i.doi_id')
```

The other three are the Crossref issues (`i.doi_id`), the DataCite
articles (`p.doi_id`) and the DataCite galleys (`pg.doi_id`). A
registration without a DOI has no place in the new tables, where the
status belongs to the DOI.

Tried on `main`. With the fix, step 7 ends in "Successfully upgraded to
version 3.6.0.0" and the home page opens. Every case in the table passes
on PostgreSQL, and those that stopped MariaDB pass there, except that the
"Failed" Crossref issue was not tried with the fix. The same condition
leaves it out.

For articles, a galley and issues that have their DOI, the upgrade stores
the same statuses, agencies and Crossref batch numbers with and without
the fix.

**Alternatives:**

- Skip the null ids inside the loops: the same result with more code, and
  not how the rest of the file does it.
- Refuse the upgrade in the pre-flight check, as
  `checkDuplicateDoiRegistrationAgencies()` does for an item registered
  with two agencies. There the administrator has a choice to make; here
  there is none, so it would stop an upgrade over leftovers.

**What goes with it:**

- Backport: the diff applies as written to `stable-3_5_0` and
  `stable-3_4_0` (checked with `patch --dry-run`).
- No repair of stored data: an upgrade that hit the fault did not finish.
- An older version of an article can lose its registration. 3.3 stores
  the DataCite status once per article, and the migration gives it only
  to the DOI of the current version. If an editor cleared that DOI and an
  older version kept its own, the upgrade now finishes and stores the
  older DOI as not registered. The condition does not cause this, but it
  lets such a journal through without a word. Covering it needs a query
  over all versions, as the Crossref part has. "Mark DOIs Registered" on
  the DOIs page should put it right by hand. All of this is read in the
  code, not tried.
- Left out: after the articles, the DataCite part clears its old settings
  from `publication_settings`, but they are in `submission_settings`, so
  those rows stay in the database after every upgrade. Nothing was seen
  to go wrong because of them.
- Guard: OJS's upgrade test from `stable-3_3_0`
  (`.github/workflows/main.yml`) runs on PostgreSQL and MySQL and loads
  the `stable-3_3_0` dump of pkp/datasets, which holds no DOI. An article
  with `datacite::status` and no DOI, added to that dump, would have
  stopped the test on both.

Small: four one-line conditions in one file, and a row in the test
dataset.

## Evidence

- Kept script:
  [shared/playwright/checks/issues/upgrade-stops-datacite-status-without-doi/walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgrade-stops-datacite-status-without-doi/walk.js)
  and `lib.js` beside it; the header gives the commands and the modes.
- Walked on PKP's default test dataset for `stable-3_3_0` (pkp/datasets
  c8c71fe3), PostgreSQL: steps 1 to 5 on the 3.3 code (PHP 8.2) in a
  browser, the upgrade on PHP 8.3.38, to `main` and to `stable-3_5_0`.
  All as Observed; 3.5's messages name 3.5.0.7.
- The control ran on both versions. So did a journal that stops giving
  DOIs to issues (`IR_MODE=kept`: an issue marked, "Issues" unticked,
  "Reassign DOIs", "Assign DOIs"): the upgrade stops the same way.
- The table (`IR_MODE=cases`): each state written by SQL into a freshly
  loaded dataset, as `DataciteExportPlugin::depositXML()` and
  `DOIPubIdExportPlugin::saveRegisteredDoi()` (Crossref:
  `CrossRefExportPlugin`) store it. PostgreSQL on `main` and 3.5; MariaDB
  10.11 and MySQL 8.0 on `main`, from the MySQL dump of the same dataset.
  The MariaDB message above is shortened, with the database called `ojs`.
- MySQL 8.0's message above comes from the table's first row; the Steps
  and step 9 were not walked there. The "Failed" Crossref issue ran on
  PostgreSQL and MariaDB, on `main`; MySQL is read from the code.
- The way round was not walked as a repair. Its two halves were seen:
  "Assign DOIs" gives articles a DOI again after "Reassign DOIs", and the
  upgrade passes when the marked article has one.
- The limits of the way round are read in the code. 3.3's
  `PubIdPlugin::manage()` assigns DOIs to published issues and to the
  articles and galleys of published submissions only. `settingsForm.tpl`
  hides "Assign DOIs" when each suffix is typed by hand. The DOI is built
  anew from the current prefix and pattern, so it is the registered one
  only if those, and the volume or number they use, are unchanged. The
  registered DOI can be read in `datacite::registeredDoi`.
- Code reads: `main` OJS 8d2302c8f6 and `stable-3_5_0` OJS 1838d13871:
  the migration is the same but for class aliases at the end of the file.
  `stable-3_4_0` OJS de05379a4d: the same queries without the condition.
  `stable-3_3_0` OJS 6cf2a862e6: no such migration. OMP b02d83db0 and OPS
  e3793c3433: their own `I7014_DoiMigration`.
- Introduced: 81664e1421 brought the unguarded issue queries, DataCite
  and Crossref, with their updates and the Crossref inserts. Its DataCite
  article query read `publication_settings`, where 3.3 stores no
  registration, and its galley part looped over the issues by mistake, so
  neither could stop an upgrade. 2ad00cf51e corrected both without adding
  the condition, and added the insert of the agency that MariaDB refuses.
  Every 3.4 release has both commits.
- Not driven: the web upgrade page, and the "Register" button, which
  needs a DataCite account.
