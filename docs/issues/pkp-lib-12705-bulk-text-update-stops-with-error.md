# A plugin or script that changes several announcements' titles in one query gets an error, and no title changes

- **Severity** low
- **Effort** medium
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; no such query class)
  - 3.3: none (code; no such query class)
- **Introduced** `pkp/pkp-lib#10542` for `pkp/pkp-lib#10292` · [47d1b477a9](https://github.com/pkp/pkp-lib/commit/47d1b477a9976e98dc2affa7a36bbb6d16bbe5fe) · 2024-10-22 · Vitalii Bezsheiko (Vitaliy-1)
- **Upstream** pkp/pkp-lib#12705 (open; this report's origin), whose items 1 and 2 are this report (item 3 is [pkp-e2e#1099](https://github.com/pkp/e2e/issues/1099), items 4 to 6 are improvements); fix in PR pkp/pkp-lib#13586 (`main`) and PR pkp/pkp-lib#13587 (3.5), not yet merged, which cover all of this report
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), the row of `pkp/pkp-lib#12705` (items 1 and 2)
- **Checked** 2026-12-25, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A plugin or script that changes a translatable text of several records in
one database query, such as the names of some roles, stops with a PHP
error and none of the texts change. If the query also sets another
column, that column is already saved when the error comes. If the query
was made from records loaded earlier, there is no error, and the text of
the wrong record can change.

A delete by query makes the same mistake, but nothing is left behind: the
database removes the texts together with their records.

Nothing in the applications updates texts this way: no screen, background
job, upgrade step, command-line tool or shipped plugin. A plugin author
can load the records and save them one by one instead.

## Impact

- **Lost.** Nothing today. For a plugin or script that does it, the
  change itself; the error does not say what the caller did wrong.
- **Who.** Developers of plugins and scripts that work on announcements,
  roles, keywords or reviewer suggestions, and on `main` also on tasks,
  funders, data citations, reader comments, contributor roles, reviewer
  recommendations and author responses.
- **Way round.** Saving each loaded record, as above.

Low: a latent defect.

## Steps to reproduce

None through the screens, and nothing else in the applications does it.
[roles.php](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/bulk-text-update-stops-with-error/roles.php)
shows it from the command line. It renames two roles, so run it on a test
install.

Precondition: PKP's default test dataset, OJS `main`. OMP and OPS behave
the same, with other role names.

1. Save `roles.php` anywhere.
2. In the application's folder, run `php <path>/roles.php`.

It makes these three calls and prints, after each, the result and what
the database holds for roles 2 and 3:

```php
// 1. Two roles by query
UserGroup::query()->whereIn('user_group_id', [2, 3])->update(['name' => ['en' => 'New name']]);
// 2. The name and another column by query ($other: the opposite of the stored value)
UserGroup::query()->where('user_group_id', 3)->update(['masthead' => $other, 'name' => ['en' => 'Newer name']]);
// 3. The control: role 2, loaded first
UserGroup::find(2)->update(['name' => ['en' => 'Loaded name']]);
```

**Expected:** call 1 names both roles "New name", and call 2 changes role
3's name and its `masthead`.

**Observed:** calls 1 and 2 stop with the same error (PHP 8.3). No name
changes, but call 2 has already changed `masthead`:

```
Before
  role 2: name "Journal manager", masthead 0
  role 3: name "Journal editor", masthead 1
1. Two roles by query
  TypeError: PKP\core\SettingsBuilder::updateSettings(): Argument #2 ($modelId) must be of type int, null given, called in …/lib/pkp/classes/core/SettingsBuilder.php on line 114
  role 2: name "Journal manager", masthead 0
  role 3: name "Journal editor", masthead 1
2. The name and another column by query, role 3
  TypeError: PKP\core\SettingsBuilder::updateSettings(): Argument #2 ($modelId) must be of type int, null given, called in …/lib/pkp/classes/core/SettingsBuilder.php on line 114
  role 2: name "Journal manager", masthead 0
  role 3: name "Journal editor", masthead 0
```

Call 3 works: role 2 is named "Loaded name".

## Cause

Announcements, roles and the other Eloquent models that use
`ModelWithSettings` keep their texts in a second table (`*_settings`).
`PKP\core\SettingsBuilder` is the query builder that writes both tables.

`SettingsBuilder::update()` sends the main table's columns through the
query, so they reach every matched row. For the settings it asks
`$this->model->getKey()` which record to write (line 116). That is the
model the builder was made from, not the rows the query matches. In
`$record->update()` the two are the same record. In `Model::query()` the
builder's model is an empty template whose key is null, and
`updateSettings(…, int $modelId, …)` refuses it. The main table has been
written by then, outside any transaction.

`SettingsBuilder::delete()` makes the same mistake (line 167). With a
null key it runs
`delete from "announcement_settings" where "announcement_id" is null`,
which matches nothing and raises no error. The settings still go, because
the database deletes them with their record.

Reach (`main` unless a version is named):

- **The models.** On 3.5: `Announcement`, `UserGroup`,
  `ControlledVocabEntry` and `ReviewerSuggestion`. `main` adds
  `EditorialTask`, its `Template`, `Funder`, `DataCitation`,
  `UserComment`, `ContributorRole`, `ReviewerRecommendation` and
  `AuthorResponse`.
- **Update by query.** Three callers, all on `main` only: the order of
  funders, the order of data citations, and the user of comments when
  accounts are merged. They set main-table columns only, which works
  (checked in the code).
- **Delete by query, on every publication save.**
  `controlledVocab\Repository::insertBySymbolic()` deletes a
  publication's keywords, subjects, disciplines and supporting agencies
  by query and writes them again (`main` and 3.5; seen on screen on
  `main`).
- **Delete by query, elsewhere.** Deleting a journal, press or server or
  an announcement type (`main` and 3.5); a publication's data citations,
  tasks and an author response (`main`).
- **Why no delete leaves anything behind.** The settings table of every
  model above has `onDelete('cascade')` (checked in the code). A plugin's
  own model without one would keep its settings rows (seen with the
  cascade taken off `announcement_settings`).
- **A query made from loaded records.** The builder's model is then a
  real record, so nothing fails, and the settings of that one record are
  written. `$announcements->toQuery()->update(['title' => …])` changes
  the first announcement's title only, and
  `$a->newQuery()->where('announcement_id', $b)->update(['title' => …])`
  changes `$a` instead of `$b`. The only such query in the applications
  is a delete, `tools/cleanReviewerInterests.php --remove` in OJS and
  OMP, which the cascade covers.

## Proposed fix

Merge the two open pull requests whole: `pkp/pkp-lib#13586` on `main` and
`pkp/pkp-lib#13587` on 3.5. Their changes to `update()` and `delete()`
fix this report, and their change to `select()` is the fix of
pkp-e2e#1099.

Both methods first ask the query which records it matches, then write or
delete the settings of those records:

```php
return DB::transaction(function () use ($settingValues, $primaryValues) {
    $modelIds = $this->getTargetModelIds();
    // … the main table's columns, for these ids
    $this->updateModelSettings($settingValues, $modelIds);

    return $count ?? count($modelIds);
});
```

- `getTargetModelIds()` reads the ids before the main table is written,
  because that write can change which rows the query matches.
- `updateModelSettings()` calls `EntityUpdate::updateSettings()` once per
  record. That method, which `pkp/pkp-lib#10542` brought in, inserts new
  translations and removes emptied ones, so this is kept.
- `$record->delete()` still uses the loaded record's own key.
  `ModelWithSettings::setKeysForSaveQuery()` is overridden to pass it to
  a new public method, `SettingsBuilder::whereSavedModel()`.

The `update()` and `delete()` part alone is
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/bulk-text-update-stops-with-error/fix.diff).
It was tried on `main` in all three apps:

- Calls 1 and 2 change what they name and return 2 and 1. Queries made
  from loaded records change the records they match, and a delete by
  query removes the settings itself, without the cascade.
- These screens gave the same result with the fix as without it: a
  publication's keywords, subjects, disciplines and supporting agencies
  added, removed and saved twice; an announcement added, edited and
  deleted; an announcement type removed together with its announcement.

The pull request for `main`, `select()` part included, gives the same
results for updates and deletes in all three apps, and its
`SettingsBuilderTest` passes (74 tests, OJS). The one for 3.5 was not
run; it applies to today's `stable-3_5_0`.

**Alternatives**

- An exception with a clear message when the key is null: small, but
  updates by query stay impossible, and a query made from loaded records
  still changes the wrong one.
- One SQL `UPDATE` over the settings table, as before
  `pkp/pkp-lib#10542`: it can only change texts that already exist, so a
  new translation would be lost.

**What goes with it**

- One more query, which reads the ids, for each save that changes a text
  and for each delete by query. A publication save has one such delete
  per term list. Deleting a loaded record costs nothing more.
- The return value is a choice of this fix. An update by query that sets
  only texts returns the number of records it matched. Item 5 of
  `pkp/pkp-lib#12705` proposes a `bool` instead; that can be decided
  separately.
- An update of texts or a delete with a `having` clause is refused with a
  `LogicException`.
- No stored data needs repair.
- The guard: the `SettingsBuilderTest` cases for updates and deletes by
  query, which the pull requests add.

Medium: about 120 lines in two shared classes that every one of these
records is saved and deleted through, with their unit tests. The pull
requests hold both, so what is left is the review.

## Evidence

- Kept scripts, in
  [bulk-text-update-stops-with-error](https://github.com/pkp/e2e/tree/main/shared/playwright/checks/issues/bulk-text-update-stops-with-error):
  `roles.php`, the Steps; `check.php`, the Reach and the fix case by case,
  each in a transaction it rolls back:
  `PKP_CONFIG_FILE=<app root>/config.inc.php php check.php <app root>`
  (PostgreSQL only: some cases read its catalog); `walk.js`, the screens
  under Proposed fix, as `rvaca`:
  `node bin/probe.js all shared/playwright/checks/issues/bulk-text-update-stops-with-error/walk.js`
  for the announcements, with `MODE=lists` in front for the term lists.
- Run on `main` and `stable-3_5_0`, all three apps, on installs loaded
  from the default dataset (pkp/datasets `001353c`), PostgreSQL, PHP 8.3.
  MySQL not checked: the error is PHP's own type check.
- Tips: `main` OJS `72ce089930` (lib/pkp `63c92db834`), OMP `fdaa061ad`
  and OPS `02762db6f4` (lib/pkp `d08e06d6ca`); `stable-3_5_0` OJS
  `f773b2bdae`, OMP `2b54ca034`, OPS `a01504111a` (lib/pkp
  `f8d3de8bd3`); `stable-3_4_0` OJS `e6d9c737b2`, OMP `3a0c0b191`, OPS
  `7fd94024c1`, lib/pkp `02ad930c96`; `stable-3_3_0` OJS `57a4f64f2a`,
  OMP `09af213a7`, OPS `85536745d3`, lib/pkp `d37257454f`.
- Code reads on `main` and 3.5: `SettingsBuilder` (`update()` and
  `delete()` are the same on both), `EntityUpdate`, `ModelWithSettings`;
  every `update()` and `delete()` by query in lib/pkp, the three apps and
  their bundled plugins, jobs, upgrade migrations and command-line tools,
  checked against the models that use `ModelWithSettings`; the install migration of each of their settings
  tables. 3.4 and 3.3: no `SettingsBuilder` and no `ModelWithSettings` in
  lib/pkp or the apps.
- Introduced: `git blame` on the `getKey()` argument gives `025a6fc71a`,
  which only wrapped the line; the call came with `47d1b477a9`. Until
  then an update of texts by query worked, but no release had that
  version (read, not run). `delete()` has taken the key from the model
  since the commit that added the class,
  [c9cda06979](https://github.com/pkp/pkp-lib/commit/c9cda06979e415401d2b420fcdf86957349d7dba)
  (`pkp/pkp-lib#10382` for `pkp/pkp-lib#10328`, 2024-09-30, the same
  author), so the Kind is defect.
- Upstream searched 2026-12-25 in pkp/pkp-lib, pkp/ojs and pkp/ui-library:
  `SettingsBuilder`, `ModelWithSettings update query`,
  `getModelWithSettings`, "orphaned settings rows eloquent delete" and the
  error's text. No second issue about this fault.
- Fix: `fix.diff` is cut from the pull request's head `24a1b718e2`, tried
  with `bin/try-fix.js`; of the 27 unit tests for `update()` and
  `delete()` in the pull request's `SettingsBuilderTest`, 24 fail on
  today's code and all pass with it (OJS). The 3.5
  apply is a dry run.
- Not driven: `walk.js` on 3.5. Unverified: whether a third-party plugin
  updates or deletes such records by query.
