# Upgrading a 3.3 install stops halfway when the latest usage log has nothing to convert

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code; the step came with 3.4)
- **Introduced** `pkp/pkp-lib#8509` for `pkp/pkp-lib#8508` · [1fe56b91be](https://github.com/pkp/pkp-lib/commit/1fe56b91bec675609074ceceea1e573a74b5a7b4) · 2022-12-16 · Bozana Bokan (bozana)
- **Upstream** pkp/pkp-lib#10245 (open), this report's origin; pkp/pkp-lib#9810 (closed) reported this fault beside another one, a changed `base_url`, and only the other one was fixed
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#10245`
- **Checked** 2026-12-29, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

When an administrator upgrades a 3.3 journal, press or preprint server
to 3.4 or later, the upgrade stops halfway if the usage statistics log
of today or yesterday is an empty file. The only message is "Error:
File … could not be successfully converted."

The database is left half converted: the site's home page answers with
a server error, and running the upgrade again fails. The administrator
has to restore the database, delete the log and the `_new.log` file the
upgrade left beside it, and start over.

3.3 does not leave an empty log in normal use, and one visit to the home
page or to a published item is enough for the upgrade to pass.

## Impact

- **Lost:** the upgrade, and the site until the database is restored
  from a backup. The message names a statistics file and does not say
  that the upgrade is unfinished.
- **Who:** administrators upgrading from 3.3 or older in one of two
  cases. The log is empty, for example because someone emptied it. Or
  every line in it is one the upgrade skips: a view of an item or a
  journal that no longer exists under that address, or of the address
  `/issue` in a journal without a published issue.
- **Way round:** before upgrading, take the logs of today and yesterday
  out of `usageStats/usageEventLogs` in the files directory. Views in
  them are then missing from the statistics.

Medium: the site goes down, but only with a log that ordinary visits do
not leave behind, and removing it beforehand avoids the fault. A quiet
site can meet it by chance; reports from such sites would raise it.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `stable-3_3_0` (a 3.3 install), OJS,
  OMP or OPS.
- The folder `usageStats/usageEventLogs` in the install's files
  directory is empty. The dataset ships the log of the day it was built;
  delete it, because the upgrade's first check refuses a log that is
  older than yesterday or was written under another `base_url`.

Steps:

1. In the files directory, create an empty log for today:
   `touch usageStats/usageEventLogs/usage_events_$(date +%Y%m%d).log`.
2. Replace the 3.3 code with the `main` code (3.5: the `stable-3_5_0`
   code), keeping `config.inc.php` and the files directory.
3. Run `php tools/upgrade.php upgrade`.
4. Open the home page, `/index.php/publicknowledge`.
5. Run the upgrade again.
6. Delete both files that are now in `usageStats/usageEventLogs` and run
   the upgrade a third time.

**Expected:** step 3 ends with "Successfully upgraded to version
3.6.0.0" (3.5: "3.5.0.7"), and the home page opens.

**Observed:** step 3 stops after about five seconds, with exit code 7:

```
[migration: PKP\migration\upgrade\v3_4_0\I8508_ConvertCurrentLogFile]
Error: File …/usageStats/usageEventLogs/usage_events_20261229.log could not be successfully converted.
```

Step 4 answers 500 with an empty page. The server log holds
`Uncaught PDOException: SQLSTATE[42703]: Undefined column: 7 ERROR:  column "id" does not exist`.

Step 5 is refused because of the file the first run left behind:

```
[A pre-flight check failed. The software was successfully upgraded to 3.3.9.9 but could not be upgraded further (to 3.6.0.0). Check and correct the error, then try again.]
ERROR: Upgrade failed: DB: The log file "…/usage_events_20261229_new.log" doesn't follow the expected naming pattern "usage_events_YearMonthDay.log"
```

Step 6 fails on the half-converted database. OJS (OMP names
`press_settings`):

```
ERROR: Upgrade failed: DB: A row with setting_name="submissionChecklist" found in table journal_settings without the expected setting_value. Expected an array encoded in JSON but found:
```

OPS: `relation "journals" does not exist`.

Control: when a reader opened the home page and an article on 3.3 today,
the upgrade converts the log and finishes.

## Cause

The 3.4 migration `I8508_ConvertCurrentLogFile::up()` rewrites the logs
of today and yesterday in the new format, whenever the files exist. It
calls `convert()` of the trait `PKP\cliTool\traits\ConvertLogFile`
(pkp-lib, `classes/cliTool/traits/ConvertLogFile.php`).

`convert()` treats "no line was converted" as an error. It sets
`$isSuccessful = false` (line 133), sets it to true only after it has
written a converted line (line 236), and otherwise ends in `exit(7)`
(line 273). An empty file never gets that far. Neither does a file in
which the loop skips every line. It skips:

- blank lines, comments and lines it cannot parse;
- answers other than 200 and 304, which 3.3's own log never holds;
- pages the new statistics do not count, such as `/issue` in a journal
  without a published issue;
- views of a journal, press, server or item that is not in the database
  under that address.

`convert()` comes from a command line tool, where ending the process is
harmless. The upgrade calls the same code, so there it ends the upgrade,
after more than fifty earlier steps have changed the database. An
exception in its place would give a clearer message but would not save
the database: `Installer::executeAction()` undoes the earlier steps only
until the first one that cannot be undone.

Reach:

- **`lib/pkp/tools/convertApacheAccessLogFile.php`** (seen on the three
  apps). The tool splits a web server log by day and converts each day.
  A day without visits becomes an empty file, so the tool exits there
  and leaves the later days unconverted.
- **`lib/pkp/tools/convertUsageStatsLogFile.php`** converts one file
  that the administrator names, so refusing a file with nothing to
  convert is right there. It leaves an empty `_new.log` behind (seen).
- **The web upgrade page** runs the same migration (read in the code
  only).
- **Installs with `disable_path_info = On`** stop at the same place for
  another reason, which needs its own fix:
  [the upgrade to 3.5 cannot read their logs](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-10245-upgrade-stops-query-string-usage-log.md).

## Proposed fix

Let `convert()` report "nothing to convert" to its caller instead of
ending the process, and let each caller decide
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgrade-stops-empty-usage-log/fix.diff),
pkp-lib only). In `convert()`, now `: bool`:

```php
if (!$hasConvertedEntries) {
    unlink($newFilePath);
    fwrite(STDERR, "File {$filePath} contains no entries that can be converted." . PHP_EOL);
    return false;
}
```

The callers:

- `I8508_ConvertCurrentLogFile` goes on with the upgrade. The old file
  cannot stay where it is, because the new version writes its own format
  into today's file. An empty file is deleted. A file with lines is the
  only copy of them, so it moves to `usageStats/archive` as
  `usage_events_<date>_old.log`, where `convertUsageStatsLogFile.php`
  looks for old logs.
- The migration sets the start date of the new statistics
  (`counterR5StartDate`) to yesterday only when yesterday's log was
  converted.
- `convertApacheAccessLogFile.php` goes on to the next day. If no day
  converts, it ends with code 0 and one message per day.
- `convertUsageStatsLogFile.php` keeps its exit code 7.

This follows the maintainer's comment on the origin issue: convert the
lines that can be converted, and report an empty file correctly.

Tried on `main` on the three apps. With the fix, step 3 ends in
"Successfully upgraded to version 3.6.0.0" and the home page opens. On
OJS an empty log of yesterday passes too, and a log that holds only a
view of `/issue` ends up in the archive folder. A log with ordinary
views converts the same with and without the fix.
`convertUsageStatsLogFile.php` still refuses a file without convertible
lines and keeps it (a `.gz` file stays decompressed, as today).

**Alternatives:**

- Accept a file without converted lines and put the empty new file in
  its place. This is unsafe for `convertUsageStatsLogFile.php`: run a
  second time on the same file, it finds only lines in the new format,
  can parse none of them, and would replace the good file with an empty
  one.
- Refuse such a log in the pre-flight check, before anything changes.
  This is safer than today, but it stops an upgrade over a file that
  holds nothing the statistics can use.

**What goes with it:**

- Backport: the diff applies as written to 3.5 and 3.4 (checked with
  `patch --dry-run`).
- Guard: the apps' `upgrade_test` runs from `stable-3_3_0`
  (`.github/workflows/main.yml`), with an empty log for today. Their
  `prepare-logs.sh` in pkp/pkp-github-actions has to change for it: it
  names the logs `<date>.log`, but the migration looks for
  `usage_events_<date>.log`, so these runs convert no log today.

Medium: four files in pkp-lib around one changed return value, and the
upgrade test's logs in a second repo.

## Evidence

- Kept script:
  [shared/playwright/checks/issues/upgrade-stops-empty-usage-log/walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgrade-stops-empty-usage-log/walk.js)
  and `lib.js` beside it; the header gives the commands and the modes.
- Walked on PKP's default test dataset for `stable-3_3_0` (pkp/datasets
  c8c71fe3), PostgreSQL, PHP 8.3.38: the Steps on OJS, OMP and OPS of
  `main` and `stable-3_5_0`, all six as Observed (3.5's messages name
  3.5.0.7). On OJS `main` also with yesterday's log empty: the same.
- The control and the `/issue` case ran on OJS `main`, with logs that
  the 3.3 code wrote (OJS `stable-3_3_0`, PHP 8.2) when a browser opened
  the pages. For `/issue` the script cleared the `published` and
  `current` flags of the dataset's issues by SQL. The upgrade answered
  "No matching page and operation found on line number 1." and stopped
  as Observed.
- The home page's server log also holds "No application encryption key
  has been specified": the 3.3 `config.inc.php` has no `app_key`, and
  the upgrade had not reached its end.
- The comparison with and without the fix (`IR_MODE=nb`) used logs of
  today and yesterday in the format of 3.3's
  `UsageStatsPlugin::_writeUsageEventInLogFile()`, with one view of a
  deleted item. The converted files were equal, the hashed visitor
  addresses aside. For `convertApacheAccessLogFile.php` the script wrote
  a log with visits on 1 and 3 December only: without the fix the tool
  archived the 1st and exited with 7, with the fix it archived both.
- Code reads: `main` OJS 8d2302c8f6, OMP b02d83db0, OPS e3793c3433
  (pkp-lib df3295ba5e) and `stable-3_5_0` OJS 1838d13871, OMP 079b6c4f8,
  OPS 807f78b9f5 (pkp-lib 8b5600c3fc): the trait and the migration are
  identical. `stable-3_4_0` OJS de05379a4d, OMP 6647ac79c, OPS
  41b29a3db3 (pkp-lib 9291a7c93e): the same `$isSuccessful` and
  `exit(7)`, and the migration in each app's `upgrade.xml`.
  `stable-3_3_0` pkp-lib 5dcf8d6e51: no such trait or migration.
- Introduced: the `$isSuccessful` check and its `exit` came with the
  command line tool
  ([cf0157f314](https://github.com/pkp/pkp-lib/commit/cf0157f314),
  `pkp/pkp-lib#8271` for `pkp/pkp-lib#6849`), c1d2c2c4c5 moved them to a
  shared class, and 1fe56b91be called that class from the upgrade.
  22a51a7b99 (`pkp/pkp-lib#8938`) made the class a trait, so that the
  web upgrade could run it. Every 3.4 release has the fault.
- Not driven: the web upgrade page, MySQL and MariaDB (nothing in the
  cause depends on the database).
