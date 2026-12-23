# On MySQL, the installer ignores a utf8mb4 setting and can leave a site that answers only server errors

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS (code)
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Environment** only on MySQL and MariaDB (walked on MySQL 8.0.46 and MariaDB 10.11.19 with PHP 8.3); not on PostgreSQL (walked on 18.6)
- **Introduced** no PR known (this commit made the running site read the two settings; the installer kept its fixed values) · [36700da03d](https://github.com/pkp/pkp-lib/commit/36700da03d6fe6d3ca44ef595d414c24e3f806b3) · 2020-11-27 · Alec Smecher (asmecher)
- **Upstream** pkp/pkp-lib#11563 (open), this report's origin; fix in PR pkp/pkp-lib#12943 with pkp/ojs#5624 (open, for `stable-3_5_0`, not yet in main); pkp/pkp-lib#12454 (open, for `stable-3_5_0`), an earlier fix of the same fault
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#11563`
- **Checked** 2026-12-23, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

On MySQL and MariaDB, the installer ignores the database character set
and collation that an administrator sets in `config.inc.php` before
installing. It creates every table as `utf8mb3`, which cannot hold emoji
or rarer Chinese and Japanese characters, and puts the character set in
`config.inc.php` back to `utf8`.

When both settings were changed to `utf8mb4`, the installer reports
success, and then every page of the new site is an empty server error:
the collation stays `utf8mb4` while the character set is `utf8` again,
and the two exclude each other. When only the character set was changed,
the site opens, but saving a text with an emoji or such a character
fails with "An unexpected error has occurred. Please reload the page and
try again." Only an edit of `config.inc.php` and SQL put either right.

An install that keeps the shipped settings also gets `utf8mb3` tables
and refuses these characters. That is the default the configuration file
documents, and not this fault.

## Impact

- **Lost**: with both settings changed, the whole new site until
  `config.inc.php` is corrected. In both cases, every text with an emoji
  or a rarer Chinese or Japanese character is refused until the tables
  are converted.
- **Who**: the administrator who sets `utf8mb4` before installing on
  MySQL or MariaDB, then every user of that site who types such a
  character, for example the "𠮷" of some Japanese names.
- **Way round**: after the install, set both
  `collation = utf8mb4_unicode_ci` and `connection_charset = utf8mb4` in
  `config.inc.php`, whichever was changed before: the character set
  alone takes a working site down. Then, with foreign key checks off
  (`SET FOREIGN_KEY_CHECKS=0;`), convert every table with
  `ALTER TABLE … CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`.

Medium: the installer drops a setting that the administrator has to
change from the shipped one first, and the same person can put it right
in the configuration file and the database. It would be high if the
shipped settings led to the dead site.

## Steps to reproduce

Preconditions:

- The code of OJS, OMP or OPS `main` with its dependencies, not yet
  installed, with `config.inc.php` a copy of `config.TEMPLATE.inc.php`.
- MySQL 8.0 or MariaDB 10.11, with a user who has all rights on an empty
  database, created with
  `CREATE DATABASE ojs DEFAULT CHARACTER SET utf8mb4;`.

Both settings:

1. In `config.inc.php`, set `collation = utf8mb4_unicode_ci` under
   `[database]` (the line is commented out) and
   `connection_charset = utf8mb4` under `[i18n]`.
2. Open the site's address. On the install page, fill in the
   administrator account, the files directory and the database settings
   ("Database driver": "MySQLi" on MySQL, "MariaDB" on MariaDB), and
   press "Install Open Journal Systems" (the button names the app).
3. Open `config.inc.php` and read the two settings again.
4. In the database, run `SHOW CREATE TABLE announcements;`.
5. On the page that says the installation has completed, press "login".
6. Set `connection_charset = utf8mb4` in `config.inc.php` again, sign in
   as the administrator, open Administration › "Site Settings", type
   "𠮷野 Library 😀" into "Site Name" and press "Save".

Only the character set, on a new install:

1. In `config.inc.php`, set `connection_charset = utf8mb4` and leave
   `collation` commented out, as today's template has it. (The proposed
   fix ships an active `collation` line. To check the fix, take these
   steps with the new template as shipped, and again with a
   `config.inc.php` made from today's template.)
2. Take steps 2 to 5 above, then sign in and save the same "Site Name".

**Expected**: the tables are `utf8mb4`, `config.inc.php` keeps what the
administrator set, the login page opens, and the name is saved.

**Observed**, both settings: the install page says "Installation of OJS
has completed successfully." `config.inc.php` now holds two settings that
exclude each other, and all tables are `utf8mb3` (152 on OJS, 154 on
OMP, 136 on OPS):

```
collation = utf8mb4_unicode_ci
connection_charset = utf8

ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COMMENT='Announcements are …'
```

"login" and the home page answer HTTP 500 with an empty page. The server
log, on PHP 8.3 with MySQL:

```
PHP Fatal error:  Uncaught PDOException: SQLSTATE[42000]: Syntax error or
access violation: 1253 COLLATION 'utf8mb4_unicode_ci' is not valid for
CHARACTER SET 'utf8mb3' in …/Illuminate/Database/Connectors/MySqlConnector.php:121
```

After step 6 the site opens, but the save answers 500 and the page shows
"An unexpected error has occurred. Please reload the page and try
again.":

```
MySQL:   SQLSTATE[HY000]: General error: 3988 Conversion from collation
         utf8mb4_unicode_ci into utf8mb3_general_ci impossible for parameter
MariaDB: SQLSTATE[22007]: Invalid datetime format: 1366 Incorrect string value
```

**Observed**, only the character set: the tables are `utf8mb3`,
`connection_charset` is back to `utf8`, the login page opens, and the
save shows the same message (error 1366 on both databases).

On PostgreSQL, on an empty database with "PostgreSQL" as the driver, an
install after either step 1 opens and keeps the name. The character set
was not set to `utf8mb4` again there (step 6): the site already opened,
and PostgreSQL does not accept that name.

## Cause

The installer opens its own database connection, and gives it a fixed
character set and collation instead of the configured ones.
`PKPInstall::preInstall()` (pkp-lib `classes/install/PKPInstall.php`,
lines 104 and 105) sets `'charset' => 'utf8'` and
`'collation' => 'utf8_general_ci'`. Laravel writes these two into every
`create table` statement, so the database's own default does not matter
either.

`PKPInstall::createConfig()` then writes `connection_charset = utf8` into
`config.inc.php` (line 229) and leaves `collation` as it was.

The running site does obey both settings:
`PKPContainer::loadConfiguration()` (pkp-lib
`classes/core/PKPContainer.php`, lines 430 and 431) reads
`[i18n] connection_charset` and `[database] collation`, and
`config.TEMPLATE.inc.php` documents both. With the pair the installer
leaves behind, the first statement of each request,
`SET NAMES 'utf8' COLLATE 'utf8mb4_unicode_ci'`, is refused.

The fixed values came with `c512bf148e` (May 2020, `pkp/pkp-lib#5861`),
when the running site used fixed values too. `36700da03d` made the
running site read the configuration and did not touch the installer.
`74fb5e2b5e` (2021, `pkp/pkp-lib#7336`) replaced the install page's
"Connection character set" list, whose only real choice was `utf8`, with
the fixed `utf8` that is written back today.

Reach:

- The command-line installer, `php tools/install.php`, runs the same
  class (code).
- Upgrades do not: they use the running site's connection (code).

## Proposed fix

A proposal for the team: the change of the open pull requests
`pkp/pkp-lib#12943` and `pkp/ojs#5624`, brought to `main`
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/installer-ignores-utf8mb4-setting/fix.diff)).
`[database] collation` becomes the one setting, and the character set is
derived from it, so the two can no longer disagree:

- `PKPContainer::getDatabaseCharsetCollation()`, new, turns the collation
  into the pair: `utf8mb4_*` gives `utf8mb4`, `utf8_*` and `utf8mb3_*`
  give `utf8`, and no setting gives `utf8` with `utf8_general_ci`. On
  PostgreSQL the character set is always `utf8`.
- The same method refuses any other collation with an exception that
  names the two to use. It is thrown while the application starts, so by
  the code the message is in the PHP log and the page is an empty 500.
- `PKPContainer::getDatabaseConnectionCharsetConfig()`, new, hands that
  pair to a connection, without the collation on PostgreSQL.
  `PKPContainer::loadConfiguration()` and `PKPInstall::preInstall()` both
  use it.
- `PKPInstall::createConfig()` no longer writes `connection_charset`, and
  on MySQL and MariaDB writes `collation` instead. That rewrites an
  active line only: `ConfigParser::updateConfig()` never adds a key, so a
  commented-out `collation` stays as it is.
- `config.TEMPLATE.inc.php` of each app ships
  `collation = utf8mb4_unicode_ci` and marks `connection_charset` as no
  longer used.

```diff
-                'charset' => 'utf8',
-                'collation' => 'utf8_general_ci',
-            ];
+            ] + PKPContainer::getDatabaseConnectionCharsetConfig($driver);
```

Tried on OJS, OMP and OPS `main`, on MySQL and MariaDB. With the fix and
its new template, both sets of steps end with `utf8mb4` tables, the
settings as the administrator left them, a login page that opens and the
name saved. The second set passes because the new template supplies the
collation.

An unedited `config.inc.php` from today's template gives the same
install with the fix in and out: `utf8mb3` tables and a site that works.
On PostgreSQL every install works the same with the fix in and out.

**One case the fix leaves open, for the team to decide.** A
`config.inc.php` from before the fix, with `connection_charset = utf8mb4`
and no active `collation`, still gets `utf8mb3` tables. The setting stays
in the file without effect, nothing warns about it, and the emoji is
still refused (tried on OJS with MySQL). The team can accept this, warn
about it, or honour the lone setting by using `utf8mb4_unicode_ci`, as
`pkp/pkp-lib#12454` does. We recommend honouring it on MySQL and MariaDB:
it is what the administrator asked for, and no working site changes,
because today a site running with that lone setting answers only server
errors. This addition is not in the diff and not tried.

The diff leaves out the pull requests' warnings about databases with
mixed or non-UTF-8 tables, which do not bear on this fault.

**Alternatives**:

- Read both settings in the installer with `Config::getVar()`, as the
  running site does. Setting only one of them would then stop the
  install with the 1253 error, and `utf8mb4` would stop it on
  PostgreSQL, which does not know that name. Not tried.
- Keep both settings and correct a pair that does not match, as
  `pkp/pkp-lib#12454` does. The site then runs on values other than the
  ones in `config.inc.php`. Not tried.

**What goes with it**:

- The template change in OMP and OPS as well: the open pull requests
  carry it for OJS alone.
- New installs get `utf8mb4` tables by default, a change the pull requests
  make on purpose.
- A release note: `connection_charset` no longer has an effect, and a
  collation that is not UTF-8 stops the site.
- No data repair: converting existing tables is left to the database's
  administrator, as the pull requests do.
- No change to pkp-lib's `tests/config/config.TEMPLATE.mysql.inc.php`,
  `config.TEMPLATE.pgsql.inc.php` and `config.mysql.inc.php`: they set
  `connection_charset = utf8` too, but only `ConfigTest` reads them, as
  sample files for reading a configuration, and connects to no database.
- A unit test of `getDatabaseCharsetCollation()` for each kind of
  collation and for PostgreSQL.

Medium: two pkp-lib files and the configuration template of three apps,
and a documented setting whose meaning the team has to settle.

## Evidence

- Kept script:
  `shared/playwright/checks/issues/installer-ignores-utf8mb4-setting/walk.js`
  (helpers in `lib.js` beside it). `MODE=both` and `MODE=charset` take the
  two sets of steps, `MODE=wayround` the way round after the second set,
  `MODE=nb` installs with today's shipped settings, and `MODE=oldconfig`
  with today's template and the lone character set. Run:
  `MODE=<both|charset|wayround|nb|oldconfig> PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js all shared/playwright/checks/issues/installer-ignores-utf8mb4-setting/walk.js`
  with `PKP_E2E_LINE=mysql` or `PKP_E2E_LINE=mariadb` in front, and
  without it for PostgreSQL.
- Walked on `main`, OJS, OMP and OPS: `both`, `charset` and `nb` on MySQL
  8.0.46, MariaDB 10.11.19 and PostgreSQL 18.6, PHP 8.3. `wayround`
  (without the fix) and `oldconfig` (with it) on OJS with MySQL only. PHP
  8.2 not walked.
- Where the walk differs from the Steps: it opens the login page by its
  address; it also opens the home page; and it types a loopback address
  as the database host, because the install page has no box for a port
  and the test servers do not listen on 3306.
- The way round was walked for both cases, the conversion with foreign key
  checks off (not tried with them on), and the same name is saved. After
  the second set of steps, `connection_charset = utf8mb4` alone makes the
  login page answer 500 with error 1253 (`utf8mb3_general_ci` is not
  valid for `utf8mb4`).
- Default installs: `MODE=nb` shows the `utf8mb3` tables and saves a
  plain name. That they refuse an emoji follows from `MODE=charset`,
  which ends with the same tables and the same two settings.
- Fix tried with
  `node bin/try-fix.js apply shared/playwright/checks/issues/installer-ignores-utf8mb4-setting/fix.diff ojs omp ops`
  (with `PKP_E2E_LINE` in front for MySQL and MariaDB), then reverted.
  The diff is `pkp/pkp-lib#12943` and the template part of
  `pkp/ojs#5624` moved to `main`'s code by hand, without
  `getDatabaseCharsetWarning()`, its two callers and the release note.
- Tips: main OJS `feb8569a37`, OMP `c21790095`, OPS `4fca3df436`, pkp-lib
  `9329705245`; stable-3_5_0 OJS `b1c1313f99`, OMP `b75351846`, OPS
  `16a531add7`, pkp-lib `eb51e78f65`; stable-3_4_0 OJS `8d2cf9351c`, OMP
  `e9f020aaa`, OPS `b6f25f6517`, pkp-lib `9730295753`; stable-3_3_0 OJS
  `57a4f64f2a`, OMP `09af213a7`, OPS `85536745d3`, pkp-lib `d37257454f`.
- 3.5, 3.4 and 3.3 read in the code, since the campaign has no MySQL or
  MariaDB install of them. 3.5: the same fixed values in `preInstall()`,
  `connection_charset` written back at `PKPInstall.php` line 214, and
  both settings read at `PKPContainer.php` lines 385 and 386. 3.4: the
  same at `PKPInstall.php` lines 98, 99 and 200 and `PKPContainer.php`
  lines 227 and 228. 3.3: `PKPInstall.inc.php` lines 88 and 89 fix the
  same pair, and line 189 writes back the choice of the install page's
  "Connection character set" list, which offers only "Unicode (UTF-8)"
  and "Not applicable"; `PKPApplication.inc.php` lines 215 and 216 read
  both settings.
- Introduced: `git blame` on `PKPInstall.php` lines 104 and 105 gives a
  re-indentation (`1d0c00557d`); `git log -S` gives `c512bf148e`, when
  `PKPApplication` used fixed values too, and `36700da03d`, which made
  `PKPApplication` alone read the configuration. The GitHub API names no
  PR for `36700da03d`.
- Upstream search (pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops,
  pkp/ui-library; issues and PRs; `utf8mb4`, `connection_charset`,
  `emoji`, `utf8_general_ci install`, `PKPInstall collation`, the 1253
  message): `pkp/pkp-lib#7403` (opened 2021, closed) asked for
  `utf8mb4` as the default and for the choice on the install page;
  `pkp/pkp-lib#7663` and `pkp/pkp-lib#11445` (closed) are refused
  four-byte characters on `utf8` installs. None is about the installer
  dropping the configured values.
- Unverified: honouring a lone `connection_charset`; the page a refused
  collation gives (code only); the command-line installer (code only); MySQL 5.7 and
  8.4; the collation `utf8mb4_0900_ai_ci` of the pkp issue, in place of
  `utf8mb4_unicode_ci`.
