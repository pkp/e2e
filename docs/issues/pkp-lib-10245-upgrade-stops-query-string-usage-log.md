# Upgrading a 3.3 install with `disable_path_info` on straight to 3.5 stops halfway

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OPS (code; also OJS and OMP, but only when the setting is no longer in `config.inc.php` or the journal has its own `base_url`)
  - 3.3: none (code; the step came with 3.4)
- **Introduced** `pkp/pkp-lib#9761` for `pkp/pkp-lib#8365` · [9bd3a0c3d8](https://github.com/pkp/pkp-lib/commit/9bd3a0c3d866968372173584c390c0ad8cfee08d) · 2024-03-14 · Alec Smecher (asmecher); on OPS no release could convert these addresses, see Cause
- **Upstream** pkp/pkp-lib#10245 (open), this report's origin, reports the same stop for an empty log; this report adds a second trigger, which needs its own fix
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#10245`
- **Checked** 2026-12-29, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

Some 3.3 installs run with the deprecated setting
`disable_path_info = On`, which gives their pages addresses such as
`index.php?journal=publicknowledge`. When the administrator of such a
journal, press or preprint server upgrades it straight to 3.5 or `main`,
the upgrade stops halfway if anyone opened the journal's home page or a
published item today or yesterday.

The database is left half converted, and the home page answers with a
server error. The administrator has to restore the database, delete the
usage log and the `_new.log` file the upgrade left beside it, and start
over.

The upgrade no longer understands the addresses in the usage statistics
log of these installs. How many installs still use the setting is not
known; PKP removed it in 3.4 because it
[seemed little used](https://github.com/pkp/pkp-lib/issues/8365).

## Impact

- **Lost:** the site, until the database is restored from a backup. The
  views of those two days are then missing from the statistics.
- **Who:** administrators whose 3.3 install has the setting on.
- **Way round:** before upgrading, take the logs of today and yesterday
  out of `usageStats/usageEventLogs` in the files directory. OJS and OMP
  can instead upgrade to 3.4 first, with the `disable_path_info` line
  kept in `config.inc.php` until that upgrade is done (read in the code;
  not on OPS, nor for a journal with its own `base_url`).

Medium: the upgrade takes the site down, but the setting has been
deprecated since 3.2. It would be high if many 3.3 installs still used
it.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `stable-3_3_0` (a 3.3 install), OJS,
  OMP or OPS, served by the 3.3 code. PHP 8.2 runs both 3.3 and `main`.
- The folder `usageStats/usageEventLogs` in the install's files
  directory is empty. The dataset ships the log of the day it was built;
  delete it, because the upgrade's first check refuses a log that is
  older than yesterday or was written under another `base_url`.
- No page of the journal is opened before step 1. One view logged with
  an ordinary address is enough for the upgrade to pass.

Steps:

1. In `config.inc.php`, set `disable_path_info = On`.
2. Open the home page, `/index.php?journal=publicknowledge` (OMP:
   `/index.php?press=publicknowledge`).
3. Open a published item. OJS:
   `/index.php?journal=publicknowledge&page=article&op=view&path[]=17`;
   OMP: `/index.php?press=publicknowledge&page=catalog&op=book&path[]=5`;
   OPS: `/index.php?journal=publicknowledge&page=preprint&op=view&path[]=2`.
4. Replace the 3.3 code with the `main` code (3.5: the `stable-3_5_0`
   code), keeping `config.inc.php` and the files directory.
5. Run `php tools/upgrade.php upgrade`.
6. Open the home page, `/index.php/publicknowledge`.

**Expected:** step 5 ends with "Successfully upgraded to version
3.6.0.0" (3.5: "3.5.0.7"), today's log holds both views in the new
format, and the home page opens.

**Observed:** step 5 stops with exit code 7 (OJS):

```
[migration: PKP\migration\upgrade\v3_4_0\I8508_ConvertCurrentLogFile]
Context with the path journalpublicknowledgepageindex does not exist.
Context with the path journalpublicknowledgepagearticleopviewpath17 does not exist.
Error: File …/usageStats/usageEventLogs/usage_events_20261229.log could not be successfully converted.
```

Step 6 answers 500 with an empty page.

Control: with `disable_path_info = Off` and the same visits, the upgrade
converts both views and finishes.

## Cause

The 3.4 migration `I8508_ConvertCurrentLogFile` converts the logs of
today and yesterday to the new format. The trait that does it,
`PKP\cliTool\traits\ConvertLogFile` (pkp-lib), can read both kinds of
address: with a path (`/publicknowledge/article/view/17`) and with
parameters (`?journal=publicknowledge&page=article…`). It asks the
class that uses it which kind the log holds, through
`isPathInfoDisabled()`.

3.4's migration answers with the value of `disable_path_info` in
`config.inc.php`. 9bd3a0c3d8, which cleared the last traces of the
setting for 3.5, made the method return `false`
(`I8508_ConvertCurrentLogFile.php`, line 117), whatever the config file
says. The trait then takes the whole parameter string for the journal's
path, finds no such journal and skips the line.

That the conversion should keep reading these logs was the intent. The
author of the conversion wrote on `pkp/pkp-lib#8365` two weeks after
that commit that the code was kept "for the users to be able to convert
their old log files", those written with this setting included.

When every line is skipped, `convert()` ends the process. That is a
fault of its own:
[an empty log stops the upgrade too](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-10245-upgrade-stops-empty-usage-log.md).

Reach:

- **OPS** has a second cause, on 3.4 too. The trait looks for the
  parameter named by `Application::getContextName()`, which is `server`
  since 3.4. OPS 3.3 still wrote `journal`, so the server is not found
  even when the setting is read.
- **A journal with its own address** (`base_url[<path>]` in
  `config.inc.php`) has a second cause as well. 3.3 logs its views
  without the `journal` parameter, as `<its address>?page=article…`
  (seen on the three apps).
- **3.4** (OJS and OMP) meets the same stop when `disable_path_info` is
  no longer in the config file. 3.4's `config.TEMPLATE.inc.php` does not
  have it, so an administrator who starts from the new template loses it
  (read in the code).
- **The command line tools** `convertUsageStatsLogFile.php` and
  `convertApacheAccessLogFile.php` answer with a constant,
  `PATH_INFO_DISABLED`, which the administrator edits in the file.

## Proposed fix

Let the trait recognise these addresses in the usage statistics log
itself
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgrade-stops-query-string-usage-log/fix.diff),
one pkp-lib file). 3.3 writes a normalised address into that log, and
it has a `?` only when the setting was on:

```php
$isPathInfo = !$this->isPathInfoDisabled() && ($this->isApacheAccessLogFile() || !str_contains($url, '?'));
```

The journal, page, operation and arguments are then all read with this
`$isPathInfo`. For OPS, `getContextPaths()` also accepts the name
`journal`. For a journal with its own address it takes the path before
the `?`, which `Core::removeBaseUrl()` puts there:

```php
$contextPaths[$key] = $userVarsFromUrl[$contextName]
    ?? $userVarsFromUrl['journal']
    ?? trim((string) parse_url($urlInfo, PHP_URL_PATH), '/');
```

This is better than reading the setting again, because the log always
shows how it was written, and a config file made from the 3.4 or later
template does not.

`isPathInfoDisabled()` and the tools' constant stay. A web server log
holds addresses as visitors typed them, where a `?` proves nothing, so
`convertApacheAccessLogFile.php` still needs the constant.
`convertUsageStatsLogFile.php` now works without editing it.

Tried on `main` on the three apps, with this fix alone (not the one for
the empty log):

- Step 5 ends in "Successfully upgraded to version 3.6.0.0", both views
  are in the converted log with the right journal and item, and the home
  page opens. The same holds for a journal with its own address and, on
  OJS, with the setting missing from `config.inc.php`.
- `convertUsageStatsLogFile.php` converts the same 3.3 logs.
- Logs with ordinary addresses, and a web server log, convert the same
  with the fix applied and without it.

**Alternatives:**

- Read `disable_path_info` in the migration again, as 3.4 does: one
  line, but it fails with a new config file, on OPS and for a journal
  with its own address.
- Fix only the stop on a log without convertible lines: the upgrade
  finishes, but these installs lose the views of up to two days from
  their statistics.

**What goes with it:**

- Backport: the diff applies as written to 3.5 and 3.4 (checked with
  `patch --dry-run`).
- Guard: the trait has no test today. A pkp-lib unit test can use it in
  a small class of its own, fill the public `$contextsByPath` instead of
  calling `__constructTrait()`, which reads the database, and call
  `getUrlMatches()` with a home page address of each kind.

Small: one trait, and a unit test that needs no database.

## Evidence

- Kept script:
  [shared/playwright/checks/issues/upgrade-stops-query-string-usage-log/walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgrade-stops-query-string-usage-log/walk.js)
  and `lib.js` beside it; the header gives the commands and the modes.
- Walked on PKP's default test dataset for `stable-3_3_0` (pkp/datasets
  c8c71fe3), PostgreSQL: the Steps on OJS, OMP and OPS of `main` and
  `stable-3_5_0`, all six as Observed. The 3.3 code (`stable-3_3_0`, PHP
  8.2) served the visits and wrote the log; the upgrade ran on PHP
  8.3.38. The control ran on the three apps of `main`.
- The journal with its own address (`IR_OWNURL=1`):
  `base_url[publicknowledge]` was set to `<base_url>/pk` before the
  visits, and the pages were opened through `index.php?journal=…`
  (`?press=…`), because 3.3 finds the journal only by that parameter. It
  logged `<base_url>/pk?page=article&op=view&path[]=17`. Without the fix
  the upgrade stopped with exit code 7 on the three apps of `main`.
- Code reads: `main` OJS 8d2302c8f6, OMP b02d83db0, OPS e3793c3433
  (pkp-lib df3295ba5e) and `stable-3_5_0` OJS 1838d13871, OMP 079b6c4f8,
  OPS 807f78b9f5 (pkp-lib 8b5600c3fc): the trait and the migration are
  identical. `stable-3_4_0` OJS de05379a4d, OMP 6647ac79c, OPS
  41b29a3db3 (pkp-lib 9291a7c93e): `isPathInfoDisabled()` reads the
  config, the templates have no `disable_path_info`, and OPS's
  `getContextName()` returns `server`. `stable-3_3_0` pkp-lib 5dcf8d6e51:
  no such migration; `PKPRouter::_urlGetBaseAndContext()` drops the
  journal parameter for a journal with its own `base_url`.
- Introduced: `git blame` on line 117 gives 9bd3a0c3d8. The 3.4.0
  release notes list the removal of the mode itself (#8365). The OPS
  context has been named `server` since
  [c8046900c3](https://github.com/pkp/ops/commit/c8046900c3b791e226384ef9591c0abab9380f8e)
  (`pkp/pkp-lib#6759`, committed 2021-03-12, ajnyga).
- The converted lines keep the old address in `canonicalUrl`. The
  nightly statistics compare it only between views of the same day, to
  count repeated clicks once (read in `PKPTemporaryTotalsDAO`; the
  nightly task was not run on them).
- Not driven: a second and third upgrade run (the database is left in
  the same state as in the linked report), 3.4, the web upgrade page,
  MySQL and MariaDB.
