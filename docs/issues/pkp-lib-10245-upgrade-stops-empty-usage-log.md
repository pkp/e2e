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
- **Upstream** pkp/pkp-lib#10245 (open), this report's origin; pkp/pkp-lib#9810 (closed) names the same fault as its second point, and its fix covers only its first, a changed `base_url`
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#10245`
- **Checked** 2026-12-29, each branch's tip (the commits in Evidence)

## Summary

When an administrator upgrades a 3.3 journal, press or preprint server
to 3.4 or later, the upgrade stops halfway if the usage statistics log
of today or yesterday is an empty file. The only message is "Error:
File … could not be successfully converted."

The database is left half converted: the site's home page answers with
a server error, and running the upgrade again fails, also after the log
is deleted. The administrator has to restore the backup, delete the log
and start over.

An empty log is rare. The same stop also meets journals that run 3.3
with the deprecated setting `disable_path_info = On` and upgrade
straight to 3.5 or `main`: there the upgrade skips every line of the
log, so one visit to the journal today or yesterday is enough.

## Impact

- **Lost:** the upgrade, and the site until the database is restored
  from the backup taken before it. The message names a statistics file
  and does not say that the upgrade is unfinished.
- **Who:** administrators upgrading from 3.3 or older whose log of today
  or yesterday is empty, for example because they emptied it, or holds
  only lines the upgrade skips. With `disable_path_info = On`, that is
  every log.
- **Way round:** before upgrading, take the logs of today and yesterday
  out of `usageStats/usageEventLogs` in the files directory. Their
  views are then missing from the statistics. After a failure, restore
  the backup first.

Medium: the upgrade fails and takes the site down, but only with a log
that few installs have, and removing the log beforehand gets round it.
It would be high if many 3.3 installs still ran with
`disable_path_info = On`.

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

To see it with `disable_path_info` (OJS), replace step 1: set
`disable_path_info = On` in `config.inc.php` and, still on the 3.3 code,
open the journal's home page, `/index.php?journal=publicknowledge`.

**Expected:** step 3 ends with "Successfully upgraded to version
3.6.0.0" (3.5: "3.5.0.7"), and the home page opens.

**Observed:** step 3 stops after about five seconds, with exit code 7:

```
[migration: PKP\migration\upgrade\v3_4_0\I8508_ConvertCurrentLogFile]
Error: File …/usageStats/usageEventLogs/usage_events_20261229.log could not be successfully converted.
```

With `disable_path_info = On`, a line like this one comes before the
error for each visit:

```
Context with the path journalpublicknowledgepageindex does not exist.
```

Step 4 answers 500 with an empty page. The server log holds
`Uncaught PDOException: SQLSTATE[42703]: Undefined column: 7 ERROR:  column "id" does not exist`.

Step 5 is refused because of a file the first run left behind:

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

Control: with `disable_path_info = Off`, the same visits on 3.3 leave a
log that the upgrade converts, and it finishes.

## Cause

The 3.4 migration `I8508_ConvertCurrentLogFile::up()` rewrites the logs
of today and yesterday in the new format, whenever the files exist. It
calls `convert()` of the trait `PKP\cliTool\traits\ConvertLogFile`
(pkp-lib, `classes/cliTool/traits/ConvertLogFile.php`).

`convert()` treats "no line was converted" as an error. It sets
`$isSuccessful = false` (line 133), sets it to true only after it has
written a converted line (line 236), and otherwise ends in `exit(7)`
(line 273). An empty file never enters that part of the loop. Neither
does a file whose lines all end in one of the loop's `continue`
statements.

The trait was written for command line tools, where `exit()` ends the
tool. Called from a migration, it ends the whole upgrade.
`Installer::executeAction()` catches a migration's exceptions and
reports "Upgrade failed", but it cannot catch an `exit()`. By then more
than fifty steps of the 3.4 upgrade have changed the database, so a
second run fails on what they changed.

Reach:

- **`disable_path_info = On`** (seen in the walk on OJS `main` and 3.5).
  3.3 then logs addresses such as
  `index.php?journal=publicknowledge&page=index`. The migration used to
  read the setting to parse them.
  [9bd3a0c3d8](https://github.com/pkp/pkp-lib/commit/9bd3a0c3d866968372173584c390c0ad8cfee08d)
  (`pkp/pkp-lib#9761` for `pkp/pkp-lib#8365`, 2024-03-14, Alec Smecher),
  which removed that address mode, made its `isPathInfoDisabled()`
  return `false`, so every line is skipped. That change is in 3.5 and
  `main`. On 3.4 the migration still reads the setting (read in the
  code).
- **`lib/pkp/tools/convertApacheAccessLogFile.php`** (seen on the three
  apps). The tool splits a web server log by day and converts each day.
  A day without visits becomes an empty file, so the tool exits there
  and leaves the later days unconverted.
- **`lib/pkp/tools/convertUsageStatsLogFile.php`** converts one file
  that the administrator names, so refusing a file with nothing to
  convert is right there. It leaves an empty `_new.log` behind (seen).
- **The web upgrade page** runs the same migration (read in the code
  only).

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

- `I8508_ConvertCurrentLogFile` deletes the old file, as it does after a
  conversion, and goes on. The file cannot stay: the new version writes
  its own format into today's file. The start date of the new
  statistics (`counterR5StartDate`) is set to yesterday only when
  yesterday's log was converted.
- `I8508_ConvertCurrentLogFile` reads `disable_path_info` again, as it
  still does on 3.4. Without this, the upgrade would finish but drop up
  to two days of views on those installs.
- `convertApacheAccessLogFile.php` goes on to the next day.
- `convertUsageStatsLogFile.php` keeps its exit code 7.

This follows what the team wrote on the origin issue: convert the lines
that can be converted, and report an empty file correctly.

Tried on `main` on the three apps. With the fix, step 3 ends in
"Successfully upgraded to version 3.6.0.0" and the home page opens. On
OJS the same holds for an empty log of yesterday, and with
`disable_path_info = On` both visits are in the converted log. Logs with
ordinary visits and one line of a deleted item convert the same with the
fix in and out, and `convertUsageStatsLogFile.php` still refuses a file
it cannot read and leaves it as it was.

**Alternatives:**

- Treat a file without converted lines as converted, and put the empty
  new file in its place: `convertUsageStatsLogFile.php`, run twice on
  one file, would then replace the converted log with an empty one.
- Refuse such a log in the pre-flight check, before anything changes:
  safer than today, but it stops an upgrade over a file that holds
  nothing of value.

**What goes with it:**

- Backport: the diff applies as written to 3.5. 3.4 takes it without
  the two `Config` changes in the migration, which it already has (both
  checked with `patch --dry-run`).
- The other `exit()` calls in `convert()` (a file that cannot be opened
  or renamed) also end an upgrade halfway. Throwing exceptions there
  would let the installer report the failure; the diff leaves them.
- Guard: an upgrade test from the 3.3 dataset with an empty log for
  today and a log of query-string addresses for yesterday, which checks
  that the upgrade finishes and the visits are converted.

Medium: four files in pkp-lib, where a shared method changes what it
returns to three callers, and an upgrade test.

## Evidence

- Kept script:
  [shared/playwright/checks/issues/upgrade-stops-empty-usage-log/walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgrade-stops-empty-usage-log/walk.js)
  and `lib.js` beside it; the header gives the commands and the modes.
- Walked on PKP's default test dataset for `stable-3_3_0` (pkp/datasets
  c8c71fe3), PostgreSQL, PHP 8.3.38: the Steps on OJS, OMP and OPS of
  `main` and `stable-3_5_0`, all six as Observed (3.5's messages name
  3.5.0.7). On OJS `main` also with yesterday's log empty: the same.
- The `disable_path_info` log was written by the 3.3 code itself (OJS
  `stable-3_3_0`, PHP 8.2) when a browser opened the home page and
  article 17, on OJS `main` and 3.5. The control with the setting off
  ran on OJS `main`. OMP and OPS were not walked with it; they run the
  same migration.
- The home page's server log also holds "No application encryption key
  has been specified": the 3.3 `config.inc.php` has no `app_key`, and
  the upgrade had not reached its end.
- Fix trial on `main`: `node bin/try-fix.js apply` with `fix.diff` on
  each app, then the Steps, and the neighbour mode (`IR_MODE=nb`) with
  the fix in and out. The neighbour's logs were written by the script in
  the line format of 3.3's
  `UsageStatsPlugin::_writeUsageEventInLogFile()`; its converted files
  were equal in and out, the hashed visitor addresses aside (the salt is
  new on each run). Its web server log had visits on 1 and 3 December
  and none on the 2nd: with the fix out the tool archived the 1st only
  and exited with 7, with the fix in it archived both days. After the
  upgrade with yesterday's empty log, the nightly statistics task ran
  and left no file rejected.
- Code reads: `main` OJS 8d2302c8f6, OMP b02d83db0, OPS e3793c3433
  (pkp-lib df3295ba5e) and `stable-3_5_0` OJS 1838d13871, OMP 079b6c4f8,
  OPS 807f78b9f5 (pkp-lib 8b5600c3fc): the trait, the migration and both
  tools are identical. `stable-3_4_0` OJS de05379a4d, OMP 6647ac79c, OPS
  41b29a3db3 (pkp-lib 9291a7c93e): the same `$isSuccessful` and
  `exit(7)`, the migration listed in each app's `upgrade.xml`, and
  `isPathInfoDisabled()` reading the config. `stable-3_3_0` pkp-lib
  5dcf8d6e51: no such trait or migration.
- Introduced: the check came with the conversion tool
  ([c1d2c2c4c5](https://github.com/pkp/pkp-lib/commit/c1d2c2c4c5),
  `pkp/pkp-lib#8467`, the same author); 1fe56b91be called it from the
  upgrade, for today's log. `pkp/pkp-lib#8804` added yesterday's log.
  Every 3.4 release has it.
- Upstream search (2026-12-29), pkp/pkp-lib, pkp/ojs, pkp/omp and
  pkp/ops, by the message, by "usage_events" with "upgrade", and by the
  class names: only the two issues above concern this fault.
- Not driven: the web upgrade page, MySQL and MariaDB (nothing in the
  cause depends on the database).
