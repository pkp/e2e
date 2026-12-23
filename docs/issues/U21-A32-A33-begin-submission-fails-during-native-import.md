# "Begin Submission" and new metadata on the newest submission fail during a long Native XML import (MySQL, MariaDB)

- **Severity** medium
- **Effort** medium
- **Kind** regression
- **Crash** both
- **Affects**
  - main: OJS, OMP, OPS
  - ore: OJS (code; the same method and the same import)
  - 3.5: OJS, OMP, OPS (code)
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code; the import runs in no transaction, and OPS has no import)
- **Environment** only on MySQL and MariaDB (walked on MySQL 8.0.46 and MariaDB 10.11.19, the versions PKP tests on, with PHP 8.3); not on PostgreSQL (OJS walked on 18.7)
- **Introduced** `pkp/pkp-lib#6960` for `pkp/pkp-lib#6490` · [049f5f85f3](https://github.com/pkp/pkp-lib/commit/049f5f85f34c602d0feeabd7e5de72ad00a095a5) · 2021-04-19 · Dimitris Efstathiou (defstat)
- **Upstream** none found (2026-12-23)
- **Tracked in** spec U21 [A32](https://github.com/pkp/e2e/blob/main/docs/specs/U21-submission-wizard.md#a32), [A33](https://github.com/pkp/e2e/blob/main/docs/specs/U21-submission-wizard.md#a33); spec U40 [A27](https://github.com/pkp/e2e/blob/main/docs/specs/U40-publication-metadata.md#a27)
- **Checked** 2026-12-23, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

On a journal, press or preprint server whose database is MySQL or
MariaDB, "Begin Submission" gets no answer while a Native XML import runs
anywhere on the install. If the import goes on for another 50 seconds, the
server fails: "An unexpected error has occurred. Please reload the page
and try again." After a shorter import, the wizard opens when the import
ends.

The same happens to an editor on the newest submission of the whole
install, the one created last. When they fill in something that was empty
until then, such as the title in a second language, a first keyword or a
first category, "Save" fails after 50 seconds and nothing is stored.

Each failed "Begin Submission" leaves a draft without a title:

- If the start form had no "Submit As", the author finds the draft on My
  Submissions and can go on with "Complete submission". Pressing "Begin
  Submission" again makes a second one.
- If it had "Submit As" (users with two roles that may submit see it),
  nobody can open the draft: "Complete submission" gives a server error.
  On the editors' dashboard the page's own script fails on its row, which
  shows no title or author. If the user chose "Author", the draft is
  missing from My Submissions too.

## Impact

- **Lost**: what was typed, if the user reloads the page as the message
  asks. It stays in the form as long as they do not.
- **Who**: anyone who starts a submission, in every journal of the
  install, and whoever edits the newest submission, during one large
  import. 1,200 short articles without files took about 90 seconds here.
  With a 1 MB PDF each, 80 articles took 30 seconds and 160 took 63, so an
  issue of ten or twenty articles should stay far below the 50 seconds. An
  import of a whole issue, and a slower server, were not timed.
- **Way round**: leave the page open, wait for the import to end and press
  the button again. A Journal Manager can remove the broken draft with
  "Delete Incomplete Submissions". Nothing on screen mentions the import.

Medium: a core task fails with a server error, but only during an import
of about a hundred articles or more at once, and it works again when the
import ends. It would be high if an import the size of one issue were
enough.

## Steps to reproduce

Preconditions:

- A new install of OJS `main` on MariaDB 10.11 or MySQL 8.0, with the
  database's default `innodb_lock_wait_timeout` of 50 seconds, and one
  journal in English and French, both ticked for the interface, forms and
  submissions. The default test dataset for either database should do as
  well, but these steps were not walked on it.
- PHP accepts an upload of the import file: 1.6 MB with one-line
  abstracts. With longer ones raise `upload_max_filesize` (2 MB by
  default) and `post_max_size` (8 MB).
- Three users of the journal: `manager` (Journal manager), `editor`
  (Journal editor) and `both` (Journal editor and Author). On OMP the role
  is "Press editor"; on OPS give `editor` and `both` "Preprint Server
  manager" instead.
- Two submissions with a title, an abstract and one contributor each,
  submitted and not published.
- A web server that answers two requests at once. PHP's built-in server
  does with `PHP_CLI_SERVER_WORKERS=2` in front of `php -S`.
- Two browsers, for two people signed in at the same time.

Preparing a long import:

1. In the first browser, sign in as `manager` and open Tools ›
   "Import/Export" › "Native XML Plugin" › "Export Articles" ("Export" on
   OMP, "Export Preprints" on OPS). Tick the two submissions, press
   "Export Articles" ("Export Submissions", "Export Preprints"), then
   "Download Exported File", and save it as `native.xml`.
2. Make a long import file from it: the two submissions 600 times (110
   times on OMP), without their files. Save this as `repeat-items.php` and
   run `php repeat-items.php native.xml import.xml 600`:

   ```php
   <?php
   [, $in, $out, $n] = $argv;
   $xml = file_get_contents($in);
   $xml = preg_replace('~<(submission_file|article_galley|preprint_galley|publication_format)\b.*?</\1>~s', '', $xml);
   $xml = preg_replace('~>\s+<~', '><', $xml);
   preg_match('~<(article|monograph|preprint)\b.*</\1>~s', $xml, $items);
   file_put_contents($out, str_replace($items[0], str_repeat($items[0] . "\n", (int) $n), $xml));
   ```

   The import has to run for well over a minute, so raise the count if
   yours ends sooner.

"Begin Submission":

3. In the second browser, sign in as `both` and open "Start A New
   Submission". Choose "English", type a title, leave "Submit As" on
   "Journal editor" and tick the boxes. Do not press the button yet.
4. As `manager`, on the plugin's "Import" tab, choose `import.xml` and
   press "Import".
5. Three seconds later, as `both`, press "Begin Submission".
6. When the import has ended, open the dashboard's "Active submissions" as
   `manager` and search for the number of the draft. It is in the error
   answer to step 5, in the browser's network panel: the 50 in
   `values (50, userGroupId, …)` below. Press "Complete submission" in
   its row.

A title in a second language:

7. In the second browser, sign in as `editor`. Open the submission with
   the highest number, the last one imported › "Publication" › "Title &
   Abstract" ("Preprint" › "Title & Abstract" on OPS). Press "French"
   above the form and type a French title. Do not save yet.
8. As `manager`, import `import.xml` again.
9. Three seconds later, as `editor`, press "Save". When the import has
   ended, reload the page and press "French" again.

A first keyword ("Publication" › "Metadata") or, on OJS, a first category
("Publication" › "Publication Settings") instead of the French title shows
the same.

**Expected**: both saves answer at once, as on PostgreSQL. Step 5 opens
the wizard, and after step 9 the French title is there.

**Observed**: both saves answer after 50 seconds, while the import is
still running:

```
POST /index.php/<journal>/api/v1/submissions
500 after 50.1 s
{"error":"SQLSTATE[HY000]: General error: 1205 Lock wait timeout exceeded; try restarting transaction (… insert into `submission_settings` (`submission_id`, `setting_name`, `setting_value`) values (50, userGroupId, …))"}

PUT /index.php/<journal>/api/v1/submissions/1204/publications/1203
500 after 50.1 s
{"error":"SQLSTATE[HY000]: General error: 1205 Lock wait timeout exceeded; try restarting transaction (… insert into `publication_settings` …)"}
```

Each page shows "An unexpected error has occurred. Please reload the page
and try again." The imports complete.

In step 6 the row shows the draft's number and "Incomplete" ("Production"
on OPS), without an author or a title and with the cells one column out of
place. The browser console reads "TypeError: Cannot read properties of
undefined (reading 'authorsStringShort')". "Complete submission" opens a
blank page: `GET /index.php/<journal>/en/submission?id=50` answers 500.

After step 9 the French title is empty.

Without "Submit As" on the start form, step 5 gives the same error today
because of another fault,
[pkp-e2e#1276](https://github.com/pkp/e2e/issues/1276). With that one
fixed, this fault still causes it.

## Cause

The import runs in one database transaction
(`PKPImportExportDeployment::import()`, lib/pkp
`classes/plugins/importexport/PKPImportExportDeployment.php`, line 624),
so every lock it takes is held until it ends.

Every update of a submission or a publication ends in
`EntityUpdate::updateSettings()` (lib/pkp
`classes/core/traits/EntityUpdate.php`, lines 140 to 144), which deletes
the settings the object no longer has, without looking whether it had any:

```php
if ($this instanceof EntityDAO && !empty($deleteSettings)) {
    DB::table($this->getSettingsTable())
        ->where($this->getPrimaryKeyName(), '=', $modelId)
        ->whereIn('setting_name', $deleteSettings)
        ->delete();
```

The import updates each publication and submission right after inserting it
(`NativeXmlPKPPublicationFilter`, lines 127 and 264), so there this
`DELETE` matches no row.

On MySQL and MariaDB, at their default isolation level (repeatable read),
a `DELETE` that matches no row locks the gap in the index where the row
would be. The settings tables are shared by all journals of the install,
and a new submission has the highest ID. The import therefore holds two
places others need. PostgreSQL has no such lock.

- The end of the index on `submission_settings`, where the settings of the
  next new submission go. "Submit As" sends the chosen role, which is
  stored there.
- The gap in `publication_settings` between the newest publication before
  the import and the import's first one. The unique index
  `publication_settings_unique` is ordered by publication, locale and
  setting name, so a new setting of the newest publication falls into that
  gap when it comes after those it has: a French title comes after the
  English ones. A first English "Subtitle" waits or goes through,
  depending on which of the table's indexes the database uses for the
  `DELETE`.

MariaDB also locks the gap before a row it changes with an `UPDATE` by the
unique key. The same method updates every setting that is already stored,
even when its value stays the same (`updateOrInsert()`, lines 97 and 117).
The import does this for a preprint's `seq`, which OPS stores as a
setting. So on OPS it is not enough to remove the `DELETE`.

The update of a publication also writes these again, without looking
whether they changed:

- Keywords, subjects, disciplines and supporting agencies:
  `insertBySymbolic()` (lib/pkp `classes/controlledVocab/Repository.php`,
  line 90) deletes the entries of each list and stores them again.
- Categories: `assignCategoriesToPublication()` (lib/pkp
  `classes/publication/Repository.php`, lines 1215 to 1220) stores the
  categories again and deletes the others.

For an imported publication without keywords or categories these `DELETE`s
match no row either, and they lock the end of `controlled_vocab_entries`
and `publication_categories`.

After `innodb_lock_wait_timeout` the database gives up with error 1205.
"Begin Submission" has no transaction of its own, and
`EntityDAO::_insert()` stores the submission before its settings. So the
submission stays, without the publication, the participant and the
contributor that come later. My Submissions looks for the user among the
participants; the dashboard row and the wizard
(`PKPSubmissionHandler::showWizard()`, line 178) read the publication that
is not there.

The `DELETE` is older than the fault: 3.3 has it in
`SchemaDAO::updateObject()`, but its import runs in no transaction, so
each lock is gone at once. 049f5f85f3 put the import in one transaction,
which is rolled back when the import fails.

Reach, while an import runs:

- "Begin Submission" with "Submit As" on the form, whichever role is
  chosen: on screen.
- "Begin Submission" without it: on screen. The title, saved by a second
  request, is what waits here once
  [pkp-e2e#1276](https://github.com/pkp/e2e/issues/1276) is fixed.
- On the newest submission, a first French title, keyword and category: on
  screen. Any other setting stored for the first time, and a first
  subject, discipline or supporting agency: in the code.
- In the submission wizard a first abstract waits too, but the wizard
  sends it again by itself: on screen. A first keyword or category there:
  in the code.
- The other journals of the install: on screen, "Begin Submission" in one
  journal failed during an import in another.
- A new version, which stores a publication and its settings
  (`PKP\publication\Repository::version()`): in the code.
- The settings of issues and submission files, which the import updates
  the same way when the file holds an issue or several revisions of a
  file: in the code.
- Imports from the command line (`tools/importExport.php`) run the same
  transaction: in the code.
- 3.3, if the open `pkp/ojs#6052` is merged: it puts that import in a
  transaction as well. In the code.

## Proposed fix

Let the update of a publication or a submission write only what changes, in
three places of lib/pkp
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/begin-submission-fails-during-native-import/fix.diff)).

1. The settings. In `EntityUpdate`, two helpers replace the three `DELETE`
   statements and the two `updateOrInsert()` calls of `updateSettings()`:

```php
protected function deleteIfStored(Builder $query): void
{
    if ($query->exists()) {
        $query->delete();
    }
}

protected function storeIfChanged(array $key, mixed $value): void
{
    $stored = DB::table($this->getSettingsTable())->where($key)->first(['setting_value']);

    if (!$stored) {
        DB::table($this->getSettingsTable())->insert($key + ['setting_value' => $value]);
    } elseif (!is_scalar($value) || $stored->setting_value !== (string) $value) {
        DB::table($this->getSettingsTable())->where($key)->update(['setting_value' => $value]);
    }
}
```

```diff
         if ($this instanceof EntityDAO && !empty($deleteSettings)) {
-            DB::table($this->getSettingsTable())
-                ->where($this->getPrimaryKeyName(), '=', $modelId)
-                ->whereIn('setting_name', $deleteSettings)
-                ->delete();
+            $this->deleteIfStored(
+                DB::table($this->getSettingsTable())
+                    ->where($this->getPrimaryKeyName(), '=', $modelId)
+                    ->whereIn('setting_name', $deleteSettings)
+            );
```

2. The keywords and the other lists. `insertBySymbolic()` stops when the
   stored list is the one it is given:

```php
if ($deleteFirst && $this->getBySymbolic($symbolic, $assocType, $assocId) === $vocabs) {
    return;
}
```

3. The categories. `assignCategoriesToPublication()` reads the stored ones
   first, adds only the missing ones and deletes only those taken away, by
   their own key.

All entities and Eloquent models that keep their settings through the trait
are covered by the first part.

Tried on OJS, OMP and OPS on both databases, with imported submissions
that carry a keyword (and on OJS a category): during the import the wizard
opened within about a second, and the French title, a first keyword and,
on OJS, a first category were saved in under a second and were there after
a reload. Emptying a subtitle, a license URL, a copyright year and an
announcement's short description still removes the stored setting, and
adding and removing keywords and categories works, with the fix as without
it.

This is the same mistake as
[pkp-e2e#1276](https://github.com/pkp/e2e/issues/1276), in other classes
and on other tables. A user who chose an editorial role in "Submit As"
needs only this fix; an author needs both.

**Alternatives**

- Run the import's transaction at read committed, PostgreSQL's level. In a
  test with two connections this freed the settings and the keywords on
  both databases. But a first category still waited on both when the
  import held an article with a category, and so do the contributor's
  roles on MariaDB (pkp-e2e#1276).
- Fix the settings alone. Tried first, on OJS with MariaDB: a first
  keyword and a first category on the newest submission still failed after
  50 seconds.
- Guard only the `DELETE` of the settings, not the `UPDATE`. Tried on
  MariaDB: on OPS "Begin Submission" and the French title still failed
  after 50 seconds.
- One transaction per imported submission. A failed import would then
  leave the submissions before the failure behind, which the one
  transaction prevents.

**What goes with it**

- The unit tests in the diff: a save that changes nothing writes nothing,
  for the settings (`EntityDAOTest`) and for the keywords and categories
  (`UnchangedTermsTest`). They pass with the fix and fail on today's code.
- Backport: 3.5 has the same three places, but one part of the diff needs
  adapting, because `convertToDB()` takes no `encrypt` argument there. On
  3.4 the settings are in `EntityDAO::_update()` and the categories in
  `saveCategories()`; its keywords are deleted one by one, only when there
  are some. On `ore` the keywords' part needs adapting too: there
  `getBySymbolic()` returns the list without a fixed order.
- `SchemaDAO::updateObject()` and `SiteDAO` have the same `DELETE` for the
  settings of a journal and of the site. The import does not update those,
  so they are left out.
- No data repair.

Medium: three files of lib/pkp, a few lines in each of two and two helpers
in the third, and two test files.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/begin-submission-fails-during-native-import/walk.js)
  (helpers in `lib.js`, the import file from `repeat-items.php`). Run on a
  reset install:
  `PKP_E2E_LINE=mariadb PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js <app> shared/playwright/checks/issues/begin-submission-fails-during-native-import/walk.js [steps|author|nb]`
  (`PKP_E2E_LINE=mysql` likewise; without a line on PostgreSQL). It seeds
  the journal, the users and the two submissions of the preconditions, and
  signs the two people in on two servers over one database. `PART` picks
  the saves (`begin`, `title`, `keyword`, `category`).
- Walked 2026-12-23, each save pressed 3 seconds after "Import", on a
  machine with other work on it:

  | Database | App | Articles | "Begin Submission" | Import | French title | Import |
  |---|---|---|---|---|---|---|
  | MariaDB 10.11.19 | OJS | 1,200 | 500 after 50.1 s | 92 s | 500 after 50.1 s | 92 s |
  | MariaDB 10.11.19 | OMP | 220 | 500 after 50.1 s | 88 s | 500 after 50.3 s | 103 s |
  | MariaDB 10.11.19 | OPS | 1,200 | 500 after 50.1 s | 89 s | 500 after 50.1 s | 91 s |
  | MySQL 8.0.46 | OJS | 1,200 | 500 after 50.1 s | 98 s | 500 after 50.1 s | 95 s |
  | MySQL 8.0.46 | OMP | 220 | 500 after 50.1 s | 90 s | 500 after 50.1 s | 91 s |
  | MySQL 8.0.46 | OPS | 1,200 | 500 after 50.1 s | 76 s | 500 after 50.1 s | 80 s |
  | PostgreSQL 18.7 | OJS | 500 | wizard after 0.5 s | 43 s | 200 after 0.2 s | 34 s |

- A first keyword and a first category (`PART=keyword,category`, OJS on
  MySQL): each save answered 500 after 50.2 seconds and nothing was stored
  after a reload. On OMP and OPS they were saved during an import only
  with the fix in.
- `PART=begin OTHER=1` (OJS on MariaDB): "Begin Submission" in a second
  journal answered 500 after 50.1 seconds.
- A first English "Subtitle" (`FIELD=subtitle`) on the newest submission:
  500 after 50.6 seconds on OJS with MariaDB; saved at once during the
  import on OJS with MySQL and on OMP with MariaDB.
- An import that ends within the 50 seconds, "Submit As" set to "Author",
  and the wizard's first abstract were walked on OJS with MariaDB on
  2026-12-22, two runs each, by
  [i1222.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/U21/I1222/i1222.js):
  the wizard opened as the import ended (22 to 27 seconds), and with
  "Author" the draft was not on My Submissions.
- Import size: 80 and 160 articles with a 1 MB PDF each (112 and 224 MB)
  were timed on OJS with MariaDB on 2026-12-22, on the same machine, for
  [pkp-e2e#1276](https://github.com/pkp/e2e/issues/1276).
- The locks alone:
  [locks.php](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/begin-submission-fails-during-native-import/locks.php)
  (`php locks.php <port> <database>`) plays the import and the other save
  on two connections, at both isolation levels. On both databases the
  `DELETE` makes both kinds of save wait at repeatable read and neither at
  read committed; on MariaDB the `UPDATE` makes the French title wait.
  [locks-keywords.php](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/begin-submission-fails-during-native-import/locks-keywords.php)
  does the same for keywords and categories. It also shows that deleting
  the entries by their own key is not enough: the names stored with them
  go by cascade and lock the same way.
- In the walks the waiting statements were the `INSERT` into
  `submission_settings`, `publication_settings`,
  `controlled_vocab_entries` and `publication_categories`.
- Fix trial, 2026-12-23: `steps` with `TERMS=1` and `nb` with the whole
  fix in, imports of 400 articles or preprints (80 books) lasting 32 to 39
  seconds. `nb` with the whole fix ran on the three apps on MariaDB and on
  OJS with PostgreSQL, and without it on OJS with MariaDB, with the same
  result. A first version, with the settings part alone, was walked on all
  six installs and on OJS with PostgreSQL with imports as long as in the
  table: there "Begin Submission" and the French title were saved at once,
  but a first keyword and a first category (OJS on MariaDB) answered 500
  after 50.2 seconds.
- `author` (OJS), a start form without "Submit As": with the settings part
  alone on MariaDB 500 after 50.1 seconds, on the `INSERT` into
  `credit_contributor_roles`; with the fix of pkp-e2e#1276 as well the
  wizard opened within a second on both databases.
- Unit tests, on OJS with PostgreSQL: with the fix `EntityDAOTest`,
  `UnchangedTermsTest`, `SettingsBuilderTest` and `PublicationTest` pass;
  on today's code the three new tests fail.
- Introduced: `git blame` on the line that begins the transaction gives
  e3f570bc37 (2021-04-20), which only reformatted the file; the line came
  with 049f5f85f3 the day before. The `DELETE` dates from 5f3be929e6
  (2018-10-23, `SchemaDAO`), moved to `EntityDAO` by 1f48f6e414 (2021)
  and to the trait by 47d1b477a9 (2024). The code before the transaction
  was read, not run.
- Code reads: 3.5 (`EntityUpdate::updateSettings()`) and 3.4
  (`EntityDAO::_update()`) have the same `DELETE`, the same transaction in
  `PKPImportExportDeployment::import()`, the same updates in the import's
  publication filter, and "Submit As" on the start form. 3.3 has the
  `DELETE` in `SchemaDAO::updateObject()`, but no transaction in the
  native plugin of OJS and OMP; OPS 3.3 has no native plugin. pkp-lib's
  `ore` branch has the `main` code.
- Tips: `main` OJS feb8569a37, OMP c217900959, OPS 4fca3df436 (lib/pkp
  9329705245 in all three), the same commits on the MySQL and MariaDB
  installs; pkp-lib `stable-3_5_0` eb51e78f65, `stable-3_4_0` 9730295753,
  `stable-3_3_0` d37257454f, `ore` 18f9b5b135; `stable-3_3_0` OJS
  57a4f64f2a, OMP 09af213a7b, OPS 85536745d3.
- Upstream: pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops and pkp/ui-library
  searched for "lock wait timeout", pkp/pkp-lib and pkp/ojs for
  "deadlock", "import transaction" and `EntityUpdate`, and pkp/pkp-lib for
  "gap lock", "isolation level", `updateSettings`, `submission_settings`
  and `publication_settings` with "lock". `pkp/pkp-lib#12705` (other
  faults of the settings code) and `pkp/pkp-lib#13750` (a failed 3.3
  import leaves half a submission; its fix is `pkp/ojs#6052`) are
  different faults.
- Not walked: OMP and OPS on PostgreSQL, a new version, an import with
  issues or several file revisions, an import from the command line, and a
  first keyword or category in the submission wizard, each during an
  import.
