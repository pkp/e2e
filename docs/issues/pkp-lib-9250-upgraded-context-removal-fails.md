# On a site upgraded from 3.3, removing a journal, press or server fails halfway and leaves it damaged

- **Severity** high
- **Effort** medium
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code; no foreign keys on `authors` or a DOI table)
- **Introduced** `pkp/pkp-lib#8261` for `pkp/pkp-lib#6093` · [8c9b24fca7](https://github.com/pkp/pkp-lib/commit/8c9b24fca761ec08709d236e9d963e1c53603126) · 2022-09-15 · Alec Smecher (asmecher). This commit gave the DOI key `ON DELETE CASCADE` on new installs only. The authors key's missing cascade came in [79ebd6d9d4](https://github.com/pkp/pkp-lib/commit/79ebd6d9d4f00da7e0973df4270f0b7ed839c4b2) (2022-09-21), for the same issue, by the same author
- **Upstream** pkp/pkp-lib#9250 (open), this report's origin; pull requests pkp/pkp-lib#9251, pkp/pkp-lib#9252, pkp/ojs#4021 and pkp/ojs#4022 (open), covering the authors key alone; pkp/pkp-lib#12391 (closed as a duplicate of #9250), which also names the DOI key
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#9250`
- **Checked** 2026-12-09, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

On a site upgraded from 3.3, the site administrator removes a
journal, press or server (Administration › "Hosted Journals",
"Remove", "OK"). The app fails on the server. The "Confirm" window
stays open, nothing says what happened, and the journal stays listed
and public.

By then the removal has deleted part of the journal:

- `main`, once the journal holds at least one DOI: every user's role
  in it, its site menus, its plugin settings, its file types, its
  review assignments and every file it holds on disk. Visitors see its
  home page and its article and preprint pages with no menus, no
  "Register" and no "Login". A press's book page answers a server
  error.
- 3.5: its review assignments and the file types of a journal or
  press. The pages look as before, except that a press's book page
  answers a server error.
- 3.4 (read in the code): the file types of a journal or press, and the
  roles that come before the first role a contributor holds. In the
  default data those are the managers' and editors' roles. A press's
  book page fails as on 3.5.

A site installed fresh on 3.4 or later is not affected. The fault is in
the database structure that the upgrade from 3.3 leaves behind.

## Impact

- **Lost**: the journal the administrator meant to remove stays public
  in the damaged state above.
- **Who**: the site administrator of every site upgraded from 3.3,
  each time a journal, press or server is removed. On `main`, a
  journal, press or server with no DOI is removed normally. On 3.5 and
  3.4 the removal always fails.
- **Way round**: none on screen. A second "Remove" stops at the same
  foreign key in the database. The forum thread behind
  `pkp/pkp-lib#12391`
  ([Cannot remove journal in OJS 3.4.0-8 multijournal installation](https://forum.pkp.sfu.ca/t/cannot-remove-journal-in-ojs-3-4-0-8-multijournal-installation/94925))
  gives MySQL statements that recreate the two keys with the cascade,
  as the fix below does.
- **Damaged sites**: the fix does not restore what a failed removal
  deleted. Once the fix is in, pressing "Remove" again completes the
  removal of the damaged journal (read in the code, not walked).

High: no screen gets past the failure, and the journal left behind is
public and broken.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `stable-3_3_0` (OJS, OMP or OPS),
  loaded on a 3.3 install and upgraded to the branch under test with
  `php tools/upgrade.php upgrade`.

Steps (OJS's words; a press reads "Press" and "Monographs", a server
"Server" and "Preprints"):

1. Sign in as `admin`.
2. Open `publicknowledge`'s Settings › Distribution › "DOIs" ›
   "Setup", tick the "DOIs" box ("Allow Digital Object Identifiers
   (DOIs) to be assigned …"), tick "Articles" under "Items with DOIs",
   type `10.1234` in "DOI Prefix" and press "Save". [On 3.5 and 3.4 the
   removal fails without steps 2 and 3.]
3. Open "DOIs", tick submission 1 "Signalling Theory Dividends" (OMP:
   5 "Bomb Canada and Other Unkind Remarks in the American Media"; OPS:
   2 "The Facets Of Job Satisfaction"), choose "Bulk Actions" › "Assign
   DOIs" and confirm with "Assign DOIs".
4. Open Administration › "Hosted Journals", press the arrow beside
   "Journal of Public Knowledge", then "Remove", then "OK" in the
   "Confirm" window ("Are you sure you want to permanently delete
   Journal of Public Knowledge and all of its contents?").
5. Reload "Hosted Journals".
6. Sign out and sign in as `dbarnes`.
7. Sign out and, as a visitor, open the work of step 3
   (`/index.php/publicknowledge/en/article/view/1`, `…/catalog/book/5`,
   `…/preprint/view/2`).

**Expected**: step 4 removes the journal. The "Confirm" window closes,
the row goes, and after step 5 the list is empty.

**Observed**: after "OK" the "Confirm" window stays open with its
question, and no message shows. The removal answers HTTP 500. The
server log reads, on `main` (PHP 8.3, PostgreSQL):

```
PHP Fatal error: Uncaught PDOException: SQLSTATE[23503]: Foreign key violation: 7 ERROR: update or delete on table "journals" violates foreign key constraint "dois_context_id_foreign" on table "dois"
```

and on 3.5:

```
PHP Fatal error: Uncaught PDOException: SQLSTATE[23503]: Foreign key violation: 7 ERROR: update or delete on table "user_groups" violates foreign key constraint "authors_user_group_id_foreign" on table "authors"
```

After step 5 "Journal of Public Knowledge" is still listed.

On `main`, `dbarnes` lands on the journal's home page. The site menu
("Current", "Archives", "About") and the account menu are gone, and at
step 7 so are a visitor's "Register" and "Login". On 3.5 both menus are
there.

At step 7, OMP's book page answers HTTP 500 on `main` and on 3.5
(`Call to a member function getDependent() on null`). OJS's article
page and OPS's preprint page still show.

What the failed removal changed:

| | `main` | 3.5 |
|---|---|---|
| Roles (user groups) and their members | deleted | kept |
| Site menus, plugin settings | deleted | kept |
| File types (components) | deleted | deleted (OJS, OMP) |
| Review assignments | deleted | deleted |
| Files on disk (`journals/1/`, `presses/1/`, `contexts/1/`) | deleted | kept |
| Published articles and books listed as withdrawn in OAI-PMH | added (OJS, OMP) | added (OJS, OMP) |

## Cause

Removing a context runs `PKPContextService::delete()`
(`lib/pkp/classes/services/PKPContextService.php`). It deletes the
context's records one table after another and the context row last,
with no transaction. It relies on the database to cascade the rest
from the user groups and the context row.

A new install's migrations give the keys involved `ON DELETE CASCADE`.
The 3.4 upgrade migrations created two of them without it:

- `authors.user_group_id`: `I6093_AddForeignKeys::up()`
  (`lib/pkp/classes/migration/upgrade/v3_4_0/I6093_AddForeignKeys.php`,
  line 227), against `SubmissionsMigration` in `install/`.
  - `delete()` deletes the user groups third
    (`UserGroup::withContextIds()->delete()`, one statement). The key
    refuses that statement while any contributor holds one of the
    groups.
  - On 3.4, `Repo::userGroup()->deleteByContextId()` deletes them one
    at a time, second. The groups before the first one a contributor
    holds are gone before the refusal.
  - `main` dropped the column with `I857_ContributorRolesTypes`
    (lib/pkp 52d3a0f8e7, `pkp/pkp-lib#857`), so this key fails on 3.5
    and 3.4 only.
- `dois.context_id`: `PKPI7014_DoiMigration::up()`
  (`lib/pkp/classes/migration/upgrade/v3_4_0/PKPI7014_DoiMigration.php`,
  line 36), against `lib/pkp/classes/migration/install/DoiMigration.php`,
  line 37. Nothing deletes a context's DOIs before its row, so the last
  statement, `$contextDao->deleteObject($context)`, is refused once the
  context has a DOI. On 3.5 and 3.4 the authors key fails first.

The statements before the failing one are not rolled back, so what
they deleted stays deleted. The OJS and OMP `Context::delete::before`
listeners have already deleted the file types and written OAI-PMH
withdrawal records for the published items. On `main` everything up to
the context row has gone, the context's file directory included
(`ContextFileManager::rmtree()`).

Reach:

- All three apps on `main` and 3.5 (walked), and on 3.4 (code).
- Other keys differ between a fresh install and a site upgraded from
  the 3.3 dataset. None of them blocks the removal (rule on the upgraded
  site → rule on a fresh install; schema read, not walked):
  - `email_log.sender_id`: cascade → set null.
  - `edit_decisions.review_round_id`: set null (OPS: no action) →
    cascade.
  - `review_rounds.submission_id`: cascade → no action.
  - `publications.section_id` (OPS only): cascade → set null. The
    section grid refuses to delete a section that has submissions, so
    no screen reaches this one.
  - `site.redirect_context_id` and
    `publication_galleys.submission_file_id`: missing on the upgraded
    site.

## Proposed fix

Give the two keys the rule a new install has. Use an upgrade migration
that rebuilds a key only where it lacks the cascade, so that it does
nothing on sites installed fresh. The diffs are
[fix-ojs.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgraded-context-removal-fails/fix-ojs.diff),
[fix-omp.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgraded-context-removal-fails/fix-omp.diff)
and
[fix-ops.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgraded-context-removal-fails/fix-ops.diff):
the same lib/pkp file and one line in each app's `upgrade.xml`.

```php
foreach ($this->keys() as [$tableName, $column, $foreignTable, $foreignColumn]) {
    $key = collect(Schema::getForeignKeys($tableName))
        ->first(fn (array $key) => $key['columns'] === [$column] && $key['foreign_table'] === $foreignTable);
    if (!$key || $key['on_delete'] === 'cascade') {
        continue;
    }
    Schema::table($tableName, function (Blueprint $table) use ($key, $column, $foreignTable, $foreignColumn) {
        $table->dropForeign($key['name']);
        $table->foreign($column)->references($foreignColumn)->on($foreignTable)->onDelete('cascade');
    });
}
```

- **`main`**: `PKP\migration\upgrade\v3_6_0\I9250_RestoreCascadingForeignKeys`,
  with `keys()` listing `dois.context_id`. It is listed in the
  3.3.0.0–3.5.9.9 block after `I13213_TaskTemplateForeignConstraint`,
  which repairs another key the same way.
- **3.5 backport**: one class, `PKP\migration\upgrade\v3_5_0\I9250_RestoreCascadingForeignKeys`,
  with `keys()` listing `authors.user_group_id` and `dois.context_id`.
  Each app's `upgrade.xml` lists it twice, as
  `I13778_RepairRenamedLocaleDefaults` is listed:
  - in the 3.1.0.0–3.4.9.9 block, for sites coming from 3.3 or 3.4;
  - in the 3.5.0.0–3.5.0.99 block, for sites already on 3.5.
  The rebuilt key keeps its name (`authors_user_group_id_foreign`), so
  `I857_ContributorRolesTypes` still drops it by name on the way to
  3.6. A site that ran the backport finds both keys already cascading
  when `main`'s migration runs.
- **3.4**: no backport is proposed, since 3.5 is the long-term line. One
  would need another key lookup: 3.4 ships Laravel 9.52, which has no
  `Schema::getForeignKeys()`.
- **The other key differences under Reach**: they do not belong in
  this migration. None of them blocks the removal, and each one changes
  how another deletion behaves on upgraded sites (a submission's review
  rounds, a user's email log), so each needs its own decision.

Tried on `main` on the three apps. With the migration in, the Steps
remove the journal, press and server: "OK" answers 200, the window
closes, and the list is empty. As a neighbour check, a second journal
was created on "Hosted Journals" and removed. Only that journal went;
the dataset journal kept its row and its DOI, with the fix in and out.

**Alternatives**:

- The open pull requests: a 3.4 migration that rebuilds the authors
  key alone, for OJS.
  - It leaves the DOI key. Tried on `main` for OJS, the removal still
    answers 500, now on `dois_context_id_foreign`.
  - Its `upgrade.xml` line sits in a block capped at 3.4.0.9 (3.4.0.1
    in that block on `main` today). Sites already past that version,
    every 3.5 site among them, would never run it.
- Delete the DOIs in `PKPContextService::delete()` before the context
  row. This fixes the symptom but leaves the schema different from a
  new install's for every other caller.
- Wrap `delete()` in a transaction. Worth doing as well, so that a
  failure leaves the journal whole, but it does not make the removal
  work.

**What goes with it**:

- The upgrade test the issue asks for. In the upgrade job pkp's CI
  already runs, compare the foreign keys of a fresh install with those
  of the 3.3 dataset upgraded, delete rule included
  (`Schema::getForeignKeys()`).
- The fix of
  [pkp-e2e#1366](https://github.com/pkp/e2e/issues/1366), before the 3.5
  backport or with it. On 3.5 and 3.4 a manager can remove an
  Author-level role that contributors still hold. On an upgraded site the
  missing cascade makes that removal fail; with the cascade restored, it
  would delete those contributors without a word, as it does on a site
  installed fresh.

Medium: an upgrade migration on two branches, three apps' `upgrade.xml`
on each, and the upgrade test.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgraded-context-removal-fails/walk.js)
  with its
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgraded-context-removal-fails/lib.js),
  run with `node bin/probe.js all <walk.js>` (`neighbour` after it for
  the neighbour check). It ran on installs loaded from PKP's default
  test dataset for `stable-3_3_0` (pkp/datasets 0ffd2c0c), upgraded to
  each tip, on PostgreSQL with PHP 8.3. MySQL not checked; the
  migrations declare the same keys there, and the error quoted in
  `pkp/pkp-lib#12391` is MySQL's.
- Tips walked: OJS `main` a3b42f6959 (pkp-lib 2aa65595d9), OMP `main`
  7f411086e and OPS `main` 309f8eef78 (pkp-lib ec9b4fe8c2); OJS
  `stable-3_5_0` de74352074, OMP f9910f58e, OPS d32fe2c0b1 (pkp-lib
  ce61febf00).
- The table under Observed was read in the database and the files
  directory after step 3 and again after step 4.
  - Step 7 ran on the state each walk left.
  - Control for step 7: the 3.3 dataset upgraded to 3.5, with no
    removal run. There OMP's book 5 page answers 200.
  - The book page's error comes from `PKPTemplateManager.php` (line
    2916 on `main`, 2561 on 3.5): a publication format's file whose
    file type is gone.
  - The dataset's published versions show no "PDF" link before the
    removal either, so file downloads were not checked.
- `main` with no DOI: the fix run changed only the DOI key, and the
  removal completed. The neighbour check with the fix out removed a
  journal that had no DOI.
- Schema comparison: the delete rule of every foreign key
  (`information_schema.referential_constraints`) of each app's fresh
  test install, compared with its upgrade from the 3.3 dataset, on
  `main` and on 3.5.
- Read in the code, not walked:
  - "On 3.5 and 3.4 the removal fails without steps 2 and 3": the
    authors key fails at the user groups, before the context row.
  - "A second Remove stops at the same key."
  - Repeating the removal after the fix.
- 3.4 (code): lib/pkp `stable-3_4_0` c0bff44f51, OJS `stable-3_4_0`
  792fe5d38b.
  - `I6093_AddForeignKeys.php` line 228 and `PKPI7014_DoiMigration.php`
    line 36 lack the cascade; the install migrations have it.
  - `Repo::userGroup()->deleteByContextId()` loops over
    `deleteById()`.
  - The OJS and OMP `beforeDeleteContext()` listeners delete the file
    types and write the withdrawal records.
  - The same `getDependent()` call is in 3.4's
    `PKPTemplateManager.php`.
  - In the 3.3 dataset, "Author" is the only role contributors hold,
    and the managers' and editors' roles have lower IDs. The order the
    3.4 loop takes is the collector's, which sets no `ORDER BY`.
  - Laravel is 9.52.18 (`composer.lock`).
  - Neither open pull request is on the branch.
- 3.3 (code): lib/pkp `stable-3_3_0` 1b0700cb7f, OJS 8c435cf489. The
  3.3 migrations declare foreign keys only on the file tables.
- Introduced: the DOI upgrade key came with `PKPI7014_DoiMigration` in
  8d0ae28813 (`pkp/pkp-lib#4056`). At that point each app declared the
  install's key in its own migration. The API names no pull request
  for 79ebd6d9d4.
- The pull requests' change was tried on OJS as
  [fix-pr-ojs.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgraded-context-removal-fails/fix-pr-ojs.diff):
  pkp/pkp-lib#9252's migration as it stands, with pkp/ojs#4022's
  `upgrade.xml` line beside `I9231_FixMetricsIndexes`.
- Not walked: 3.4, 3.3, MySQL and MariaDB. The 3.5 backport was not
  tried.
