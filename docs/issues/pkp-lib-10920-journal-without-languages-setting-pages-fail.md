# Every page of an OJS journal fails when its languages setting is missing from the database

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS (code and a staged check)
  - 3.5: OJS (code and a staged check)
  - 3.4: OJS (code; pages load, emails and the Languages list fail)
  - 3.3: OJS (code; every page on PHP 8, a warning on PHP 7)
- **Walked** no: no screen and no upgrade step found in the code leaves a journal without the setting, so the Steps cannot be taken from a real start; the failures were seen in a staged check, on test installs whose setting was deleted by SQL
- **Introduced** not traced to one change; present since at least [62d71f827e](https://github.com/pkp/pkp-lib/commit/62d71f827ed12b2b152042895c51e861c49b9f1f) (2020-09-08), which added the line that fails on 3.3. The separate line that fails every page on `main` and 3.5 came with `pkp/pkp-lib#9628` for `pkp/pkp-lib#699` · [101a0978d3](https://github.com/pkp/pkp-lib/commit/101a0978d3ccef52855916017d95bbaf75eef018) · 2024-04-17 · jyhein
- **Upstream** pkp/pkp-lib#10920 (open), this report's origin, which shows the 3.3 failure and asks for a wider check of migrated settings; pkp/pkp-lib#9289 (closed as not planned), the password reset failing on 3.4 from the same missing setting. No pull request names #10920
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#10920`
- **Checked** 2026-12-28, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

When the database holds no list of website languages for an OJS journal,
the journal's pages on `main` and 3.5 end in a server error with an empty
page: the home page, the password reset, the editors' dashboard, the
settings. Nobody can read, submit or edit there. On 3.3 every page fails
the same way on PHP 8. On 3.4 the pages load, but resetting a password,
recording a decision that sends an email and opening the list of
languages fail.

No screen repairs it, since the settings page that lists the languages
fails too: a database administrator has to add the missing setting by
hand. If the site is upgraded to `main` first, the recommendations
reviewers gave in the journal's past reviews are lost for good, without a
message.

This fault was read in the code and seen only in a staged check, not
walked: no way a journal gets into this state was found, so the setting
was deleted from a test install's database by hand and the steps followed
from there. Two pkp issues report real journals without it, one of them
migrated from OJS 2.

## Impact

- **Lost**: the use of the whole journal until its database is repaired
  (`main`, 3.5, and 3.3 on PHP 8). An upgrade to `main` from any older
  version also drops the recommendations given in all of this journal's
  past reviews, for good and without a message. An upgrade to 3.5 keeps
  them.
- **Who**: readers, authors, reviewers and editors of a journal without
  the setting. New journals always get it.
- **Way round**: none on screen. A database administrator adds the
  setting with the statements under "Until then" in Proposed fix. Added
  before an upgrade to `main`, it also saves the recommendations; added
  after, it brings back the pages but not the recommendations.

Medium: the journal is down with no way round on screen, and an upgrade
to `main` loses its reviewers' recommendations for good, but only in a
rarely met state that no current screen produces. It would be high if
many journals lacked the setting, which nothing here shows.

## Steps to reproduce

Preconditions:

- An OJS journal with no `supportedLocales` row in `journal_settings`.
  The pkp issue met it on a journal migrated from OJS 2.
- Otherwise the journal as PKP's default test dataset for `main` holds it
  (`publicknowledge`, its users and submissions). On a test install, this
  gives the first precondition:
  `DELETE FROM journal_settings WHERE journal_id = 1 AND setting_name = 'supportedLocales';`

Signed out:

1. Open the journal's home page, `/index.php/publicknowledge`.
2. Open `/index.php/publicknowledge/login/lostPassword`, type
   `amwandenga@mailinator.com` and press "Reset Password".

As an editor:

3. Sign in as `dbarnes` at the site's own login page,
   `/index.php/index/login`. "Login" already lands on the journal's
   failing page; the sign-in has worked, so go on: open
   `/index.php/publicknowledge/dashboard/editorial?workflowSubmissionId=4`
   and press "Send for Review".

As a journal manager:

4. Sign out by opening `/index.php/index/login/signOut`, since the user
   menu does not load. Sign in as `rvaca` as in step 3. Open
   `/index.php/publicknowledge/management/settings/website`, then Setup ›
   "Languages".
5. Open `/index.php/publicknowledge/management/settings/manageEmails` and
   press "Edit" on "Change Email Address Invitation".

**Expected**: step 1 shows the home page. Step 2 answers "A confirmation
has been sent to your email address if a matching account was found."
Step 3 opens "Send for Review: Notify Authors". Step 4 lists the "Website
Languages". Step 5 opens the "Edit Template" window.

**Observed** (staged check, PHP 8.3, `main` and 3.5): each address in
steps 1 to 5 answers "HTTP 500" with an empty page, so nothing on it can
be pressed. The server log on `main` (line 294 on 3.5):

```
PHP Warning:  Undefined variable $site in lib/pkp/classes/template/PKPTemplateManager.php on line 347
Error: Call to a member function getSupportedLocales() on null in lib/pkp/classes/template/PKPTemplateManager.php:347
```

Control: on the same installs with the setting in place, steps 1 to 5
show what Expected says.

## Cause

`schemas/context.json` lists `supportedLocales` as required, and
`Context::getSupportedLocales()` is documented to return an array. For a
journal without the row it returns null, and the code that reads it does
not expect that. Nothing in an upgrade checks or fills the setting.

OJS once did. `Upgrade::ensureSupportedLocales()` (OJS a06316fc4e, 2008)
wrote the primary language for journals without the setting. It ran only
on upgrades from 2.2.0 and older, and OJS b6a0805182 (2013) removed it
with the old upgrade path.

On `main` and 3.5 every page fails in `PKPTemplateManager` (`main` line
347, 3.5 line 294), which writes the alternate-language links:

```php
if (count($supportedLocales = $currentContext?->getSupportedLocales() ?? $site->getSupportedLocales()) > 1) {
```

`$site` is assigned earlier in the method only when there is no journal,
so the fallback calls a method on an undefined variable.

Mending that line alone does not mend the journal. With it mended on
`main`, the pages loaded and these failed next:

- **Default email templates**: `emailTemplate\DAO::fromRow()` (line 169
  on) passes the decoded null to `whereIn()`: "count(): Argument #1
  ($value) must be of type Countable|array, null given". The password
  reset, "Send for Review" and editing a template answered 500 (staged
  check). Every caller of `Repo::emailTemplate()->getByKey()` goes
  through it (code). On 3.4 too (code).
- **The Languages list**: `LanguageGridHandler::addLocaleSettingData()`
  (`main` line 392, 3.5 line 380; on 3.4 `addManagementData()`, line 338)
  passes null to `in_array()`, so the list stayed at "Loading" (staged check). The site
  administrator's Settings Wizard uses the same grid (code).
- **"Change Language"** in the user menu offered 80 languages, since
  `Locale::getFormattedDisplayNames(null)` returns every language OJS
  ships (staged check).

Other readers of the missing setting:

- `EditorialReminder` passes it to `array_intersect()`, so the editors'
  reminder email fails (code; `main`, 3.5, 3.4).
- `AuthorResponseManager::__construct()` assigns it to a property typed
  `array` (code; `main`).
- `I1660_ReviewerRecommendations`, in the upgrade to `main`, skips a
  journal without the setting. The journal gets no recommendation
  choices, its past reviews are not linked to one, and the migration then
  drops the old `recommendation` column. In a test upgrade from 3.3, all
  6 recommendations given were lost.
- `I7191_InstallSubmissionHelpDefaults`, in the upgrade from 3.3, writes
  no submission help texts for the journal (seen in the same upgrade).
- 3.3: `PKPTemplateManager::registerJSLibraryData()` passes it to
  `array_merge()` on every page, the lines the pkp issue quotes: a
  `TypeError` on PHP 8, a warning on PHP 7 (code). Since 3.4 that call
  has a `?? []` (f5f8c8471c).

## Proposed fix

Repair the data: an upgrade migration in pkp-lib that writes the
journal's primary language, as `ensureSupportedLocales()` did, when the
setting is missing, NULL, an empty string or `[]`. Any other value may
hold the journal's languages, so it stays as it is, with a line in the
upgrade log when it is not a plain list. One such shape is known: a list
stored as an object (`{"1":"en"}`, `pkp/pkp-lib#13206`), which PHP code
reads as an array.

```php
// lib/pkp/classes/migration/upgrade/v3_5_0/I10920_AddMissingSupportedLocales.php
namespace PKP\migration\upgrade\v3_5_0;

use APP\core\Application;
use Illuminate\Support\Facades\DB;
use PKP\install\DowngradeNotSupportedException;
use PKP\migration\Migration;

class I10920_AddMissingSupportedLocales extends Migration
{
    public function up(): void
    {
        $dao = Application::getContextDAO();
        $idColumn = $dao->primaryKeyColumn;

        DB::table($dao->tableName)
            ->get([$idColumn, 'path', 'primary_locale'])
            ->each(function (object $context) use ($dao, $idColumn) {
                $key = [$idColumn => $context->{$idColumn}, 'locale' => '', 'setting_name' => 'supportedLocales'];
                $value = trim((string) DB::table($dao->settingsTableName)->where($key)->value('setting_value'));
                if (in_array($value, ['', '[]'], true)) {
                    DB::table($dao->settingsTableName)->updateOrInsert($key, ['setting_value' => json_encode([$context->primary_locale])]);
                    $this->_installer->log("Context {$context->path}: supportedLocales was missing or empty, set to {$context->primary_locale}.");
                    return;
                }
                $locales = json_decode($value, true);
                if (!$locales || !is_array($locales) || !array_is_list($locales)) {
                    $this->_installer->log("Context {$context->path}: supportedLocales is not a list, left as it is: {$value}");
                }
            });
    }

    public function down(): void
    {
        throw new DowngradeNotSupportedException();
    }
}
```

It must run before the migrations that read the setting. It changes
nothing on a second run, so it can be registered more than once, as
`I13778_RepairRenamedLocaleDefaults` is. In OJS's
`dbscripts/xml/upgrade.xml` on `main`:

- `3.1.0.0`–`3.3.9.9` block, right after `PreflightCheckMigration`: for
  upgrades from 3.3, before `MergeLocalesMigration` (which stops on NULL
  and turns a value it cannot read into `[]`) and
  `I7191_InstallSubmissionHelpDefaults`.
- `3.3.0.0`–`3.5.9.9` block, right after `PreflightCheckMigration`: for
  every site, before `I1660_ReviewerRecommendations`.

On `stable-3_5_0`:

- `3.1.0.0`–`3.3.9.9` block, right after `PreflightCheckMigration`: for
  upgrades from 3.3, as on `main`.
- `3.1.0.0`–`3.4.9.9` block, right after `PreflightCheckMigration`: for
  upgrades from 3.4, before `I9707_WeblateUILocales`, which renames old
  language codes in the setting.
- `3.5.0.0`–`3.5.0.99` block, first: for sites already on 3.5.

Tried on `main` in test upgrades, not through the Steps. PKP's 3.3
dataset was upgraded to `main` with the migration registered as above:

- Setting deleted: the log named the journal, the setting became `["en"]`,
  the help texts were written in English, the 6 past recommendations were
  kept, and steps 1 to 5 showed what Expected says. Without the migration
  the same upgrade left every step failing.
- Setting stored as `{"1":"fr_CA"}`: logged and left alone. The upgrade's
  own `MergeLocalesMigration` then made it `["fr_CA"]`, the
  recommendations were kept and the pages worked.
- Setting stored as text that is not JSON (a PHP-serialized list): logged
  and left alone, but `MergeLocalesMigration` replaced it with `[]`, as it
  does today, and the second registration then wrote `["en"]`. The log
  keeps the old value, so a manager can add the languages again.

Run alone on `main`, the migration wrote `["en"]` for a missing row, NULL,
an empty string and `[]`, and left every other value tried as it was. The
`stable-3_5_0` registrations were not tried.

The repaired journal offers its primary language alone. A manager ticks
any other language again in Settings › Website › Setup › "Languages",
which works once the setting exists.

This is a proposal; the team decides.

**Until then**, the first statement finds the journals the migration
would repair. The other two repair one, with its id and its own primary
language in place of `1` and `en`. If the journal has a usable setting
after all, the `DELETE` leaves it and the `INSERT` is refused.

```sql
SELECT j.journal_id, j.path, j.primary_locale FROM journals j LEFT JOIN journal_settings s ON s.journal_id = j.journal_id AND s.setting_name = 'supportedLocales' WHERE s.setting_value IS NULL OR TRIM(s.setting_value) IN ('', '[]');

DELETE FROM journal_settings WHERE journal_id = 1 AND setting_name = 'supportedLocales' AND (setting_value IS NULL OR TRIM(setting_value) IN ('', '[]'));
INSERT INTO journal_settings (journal_id, locale, setting_name, setting_value) VALUES (1, '', 'supportedLocales', '["en"]');
```

**Alternatives**

- Guard each reader. The staged check shows how many there are, and new
  code would have to remember the guard.
- Make `getSupportedLocales()` fall back to the primary language. It
  mends the pages without an upgrade, but the email templates, the
  Languages list and the upgrade migrations read the stored setting
  without that method.
- Stop the upgrade with a message, as the pkp issue suggests for a value
  that cannot be filled. The primary language is always there to fill it.
- Fill it from `supportedFormLocales`. That could offer readers a
  language the journal never showed them.

**What goes with it**

- The undefined `$site` in `PKPTemplateManager` can be mended in the same
  change (`$request->getSite()`); no journal reaches it once the setting
  is there.
- The pkp issue's wider wish, a check of which other settings a migrated
  journal may lack, is separate work.
- 3.4: if it is a candidate, the class belongs in `v3_4_0` from the
  start, since 3.4's `upgrade.xml` runs nothing from `v3_5_0`. The 3.5 and
  `main` blocks can run it from there, as they do
  `v3_4_0\I11758_RedispatchRegionCodesFixingJobs`.
- OMP and OPS are left out on purpose: no press or server is reported in
  this state, and neither app has an OJS 2 past. Their own `upgrade.xml`
  files run the same migrations, and the class works for any context, so
  the same registrations would serve them.
- A unit test of the migration, on a journal whose setting is missing,
  NULL, an empty string or `[]` (each becomes the primary language), and
  `["en","fr_CA"]`, `{"1":"en"}` or text that is not JSON (each left as it
  is, the last two logged). No migration has a unit test today, so it
  would be the first: a database test that passes the constructor a mocked
  `Installer`, whose `log()` it checks, and an empty attribute list, then
  calls `up()`.

Medium: one migration in pkp-lib registered in OJS's upgrade file on two
branches, with its test; a repair of stored data is medium on its own.

## Evidence

- The staged check: on `main` and `stable-3_5_0` installs loaded from
  PKP's default dataset (PostgreSQL, PHP 8.3), the row was deleted by the
  statement in the Steps and steps 1 to 5 were taken in a browser. The
  control took the same steps with the row in place. No script is kept,
  since the Steps cannot be walked.
- How the failures behind the first one were found: on `main`, line 347
  was changed for the check to read
  `$request->getSite()->getSupportedLocales()`, and the steps were taken
  again.
- The upgrades: PKP's `stable-3_3_0` dataset upgraded to `main` as it is,
  with the row deleted, and with the migration in on the three values
  above. Recommendations linked to past reviews afterwards: 6, 0, then 6
  each time. With the text that is not JSON, no submission help texts were
  written, since the setting was `[]` when that migration ran.
- Read in the code only: `MergeLocalesMigration` stopping on NULL (its
  `updateArrayLocaleSetting()` takes a `string`), and the loss of the
  recommendations on an upgrade from 3.4 or 3.5.
- Why the Steps cannot be walked: in OJS 2.2 to 2.4 the journal's creation
  and its language form always write the setting, as
  `PKPContextService::add()` does in 3.x. The Languages list cannot empty
  it, and no upgrade script or migration was found that deletes it.
- Tips: `main` OJS 72ce089930 (`lib/pkp` 63c92db834); `stable-3_5_0` OJS
  f773b2bdae (`lib/pkp` f8d3de8bd3); 3.4 read at OJS e6d9c737b2
  (`lib/pkp` 02ad930c96); 3.3 at OJS 57a4f64f2a (`lib/pkp` d37257454f).
- 3.4 and 3.3 code reads: `PKPTemplateManager`, `LanguageGridHandler`,
  and on 3.4 also `emailTemplate\DAO::fromRow()` and `EditorialReminder`.
  `whereIn()` with null was run against 3.4's own Laravel and throws the
  same `TypeError`.
- Introduced: the first `main` and 3.5 failure is blamed to 101a0978d3.
  The email template read came with 81b4a38ac0 (2023-01-25,
  `pkp/pkp-lib#8572` for `pkp/pkp-lib#6432`), and the 3.3 call with
  62d71f827e (`pkp/pkp-lib#6181`).
- Upstream search 2026-12-28 (pkp/pkp-lib, pkp/ojs, pkp/ui-library):
  `pkp/pkp-lib#9289`'s stack trace is `emailTemplate\DAO::fromRow()`
  called from the password reset. `pkp/pkp-lib#13206` (merged) is about
  the setting stored as an object, not missing. `pkp/pkp-lib#13182` is
  about the language in another journal's address.
- Unverified: how a real journal lost the setting; the 3.4 and 3.3
  symptoms on screen; the reminder email and the author response on
  `main`; the site administrator's Settings Wizard; the pages of a journal
  not named in the Steps; MySQL and MariaDB (the code does not depend on
  the database); OMP and OPS.
