# With "Recommend Articles by Author" on, article pages take seconds to open on a large site

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Affects**
  - main: OJS
  - ore: OJS (code; ORE's production branch)
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS (code)
- **Introduced** `pkp/ojs#1956` for `pkp/pkp-lib#2958` · [0bf6308f9c](https://github.com/pkp/ojs/commit/0bf6308f9c4372aca62f89d8dfee3b948fb56cb0) · 2017-11-28 · Bozana Bokan (bozana)
- **Upstream** pkp/pkp-lib#5887 (open), this report's origin; fix in PRs pkp/pkp-lib#13174 and pkp/ojs#5743 (both open, not yet in main), covering the search for contributors, one of this fault's two causes
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `pkp/pkp-lib#5887`
- **Checked** 2026-12-24, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

On an OJS site with thousands of articles, a journal that turns on the
"Recommend Articles by Author" plugin (it is off on a new journal) gets
slow article pages. Each view waits while the plugin searches all the
site's contributors for each of the article's contributors.

On a test site with 4,800 articles, the page of an article with 32
contributors took 1 to 1.8 seconds to answer on PostgreSQL, 2.9 on MySQL
and 4.5 on MariaDB. With the plugin off it took about 0.1 second. The
open pull requests alone bring it down to 0.5 to 0.6 seconds on `main`,
and to 1.4 on 3.5. Turning the plugin off makes the pages fast again, but
removes the list of the authors' other articles.

## Impact

- **Lost.** Time, on every view of an article page. The origin issue
  measured 12 seconds on a live journal, and another member of its thread
  names "major performance issues" on a large multi-journal site until
  the plugin was turned off.
- **Who.** Readers and crawlers alike. The search covers the whole site,
  so a small journal on a large site waits too. Articles with many
  contributors wait longest. No other page runs the search.
- **Way round.** Untick the plugin under Settings › Website › "Plugins".

Medium: the page still opens complete, only late, and the journal can
turn the plugin off.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main` (or `stable-3_5_0`): journal
  `publicknowledge`, whose issue "Vol. 1 No. 2 (2014)" is published.
- A large site, which the dataset is not. The script
  [`make-journal.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommend-by-author-slow-article-pages/make-journal.js)
  needs only Node and writes Native XML files, each under PHP's default
  2 MB upload limit: `node make-journal.js main <folder>` (`3.5` in
  place of `main` for 3.5). They hold 4,800 published articles with
  26,460 invented contributors, most with one or two articles and some
  with many. The last article, "The large collaboration article", has 32
  contributors, each of whom also signs three others.

Steps:

1. Sign in as `rvaca` (Journal manager). Tools › Import/Export ›
   "Native XML Plugin" › "Import": upload the first file and press
   "Import". Repeat for the other files (16 on `main`, 15 on 3.5, about
   a minute each), or import them all at once from the OJS folder:
   `for f in <folder>/*.xml; do php tools/importExport.php NativeImportExportPlugin import $f publicknowledge admin; done`.
   The last file's results end with the number of "The large
   collaboration article" (4820 on a fresh dataset); "Large journal
   article 1000" is number 1020. Sign out.
2. Open the journal's home page until the imports' queued jobs are done
   (`SELECT count(*) FROM jobs` answers 0), so that no page time
   includes one.
3. With the browser's developer tools open on "Network", open
   `/index.php/publicknowledge/en/article/view/4820`, then `…/1020` and
   `…/17` (one contributor, with no other article), a few times each, and
   read how long the page itself waited for the server.
4. Sign in as `rvaca`. Settings › Website › "Plugins": tick "Recommend
   Articles by Author". Sign out.
5. Read the same three pages again.

**Expected.** The pages answer in a fraction of a second with the plugin
on too.

**Observed.** Seconds until the server's answer (the middle of four
views). The dataset's databases are PostgreSQL; the MySQL and MariaDB
rows are the same files imported into a new install of `main`.

| Install | 32 contributors, off | on | 6 contributors, off | on |
|---|---|---|---|---|
| `main`, PostgreSQL | 0.12 | **0.96** | 0.10 | **0.36** |
| 3.5, PostgreSQL | 0.13 | **1.79** | 0.13 | **0.60** |
| `main`, MySQL 8.0 | 0.07 | **2.91** | 0.07 | **0.62** |
| `main`, MariaDB 10.11 | 0.09 | **4.49** | 0.08 | **0.91** |

Article 17 answers in 0.12 to 0.15 seconds with the plugin on or off.

On `main` the reader waits and then gets no list, because of a separate
fault ([pkp/e2e#208](https://github.com/pkp/e2e/issues/208)). The times
on `main` therefore leave out drawing the list, which 3.5's include.

## Cause

`RecommendByAuthorPlugin::callbackTemplateArticlePageFooter()`
(`plugins/generic/recommendByAuthor/RecommendByAuthorPlugin.php`, lines
85–106 on `main`) runs on every view of an article page and repeats two
costly steps for each contributor.

**The lookup has no index.** The plugin asks
`Repo::author()->getCollector()->filterByName()` for the contributors
with the same name. `Collector::getQueryBuilder()`
(`lib/pkp/classes/author/Collector.php`, lines 185–200) finds them by
value: `setting_name = 'familyName' AND setting_value = ?`, and the same
for `givenName`. `author_settings` is indexed only by `author_id` and by
`(author_id, locale, setting_name)`
(`lib/pkp/classes/migration/install/SubmissionsMigration.php`, lines
122–134), so the database reads the whole table for each contributor.
MariaDB's `EXPLAIN` on the family name's part says
`type=ALL rows=210556`. The table holds every contributor of every journal on the
site, so the size of the site sets the wait, not that of the journal.

**Every match is loaded one by one.** For each contributor found, line
102 calls `Repo::publication()->get()` only to read the publication's
status and submission number. Each call reads the publication's row, all
its settings and its keywords, subjects, disciplines and supporting
agencies, and on 3.5 its categories too
(`lib/pkp/classes/publication/DAO.php`, `fromRow()`). The article with 32
contributors loads 128 publications this way, and no index shortens that.

The names were once columns of the `authors` table, which had no index on
them either, so the search always read a whole table. `pkp/ojs#1956` made
that table much larger: it moved the names to `author_settings`, which has
a row per name, language and other detail. On the test site that is
211,700 rows for 26,460 contributors. Four tables whose settings are
searched by value have an index for it, among them `publication_settings`
(`publication_settings_name_value`, in the same migration).

Reach:

- The plugin is the only caller of the author collector's
  `filterByName()` in OJS, OMP, OPS and pkp-lib (code). OMP and OPS do
  not ship it.
- An article with an organization or an anonymous contributor is much
  slower still on `main`, by another cause
  ([its own report](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-5887-recommend-by-author-organization-matches-everyone.md)).

## Proposed fix

Take the open pull requests' index, and ask the database for the
matching submission numbers instead of loading each publication. The
diff: [`fix.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommend-by-author-slow-article-pages/fix.diff).

**The index**, from `pkp/pkp-lib#13174` and `pkp/ojs#5743` as they
stand: `author_settings_name_value`, created for new installs in
`SubmissionsMigration` and for existing ones by the upgrade step
`I5887_AddAuthorSettingsNameValueIndex`. It copies
`publication_settings_name_value`, the partial form on PostgreSQL
included.

On PostgreSQL the index sets a limit on names, which today have none: an
index row holds at most 2,704 bytes. A contributor whose given name,
family name or ORCID is longer could no longer be saved, and one already
stored would stop the upgrade step with "index row size 3224 exceeds
btree version 4 maximum 2704" (a 3,200-character name, tried in SQL). No
real name comes near that, so the limit is acceptable, but the 3.6
`PreflightCheckMigration` should look for longer values and name them
before the upgrade starts. MySQL and MariaDB index the first 150
characters only and have no such limit.

**The plugin**, one statement per contributor, on the query the
collector already builds (it joins `publications as p`):

```diff
-            $authorsIterator = Repo::author()
+            $submissionIds = Repo::author()
                 ->getCollector()
                 ->filterByContextIds([$displayedArticle->getData('contextId')])
                 ->filterByName($author->getLocalizedGivenName(), $author->getLocalizedFamilyName())
-                ->getMany();
-
-            $publicationIds = [];
-            foreach ($authorsIterator as $thisAuthor) {
-                $publicationIds[] = $thisAuthor->getData('publicationId');
-            }
-            $submissionIds = array_map(function ($publicationId) {
-                $publication = Repo::publication()->get($publicationId);
-                return $publication->getData('status') == PKPPublication::STATUS_PUBLISHED ? $publication->getData('submissionId') : null;
-            }, array_unique($publicationIds));
+                ->getQueryBuilder()
+                ->where('p.status', PKPPublication::STATUS_PUBLISHED)
+                ->select('p.submission_id')
+                ->pluck('submission_id')
+                ->map(fn ($submissionId) => (int) $submissionId)
+                ->all();
```

Tried, on the Steps' journal; the page with 32 contributors, plugin on,
in seconds:

| Install | today | index alone (the PRs) | both |
|---|---|---|---|
| `main`, PostgreSQL | 0.96 | 0.63 | 0.22 |
| 3.5, PostgreSQL | 1.79 | 1.43 | 0.43 |
| `main`, MySQL 8.0 | 2.91 | 0.57 | not tried |
| `main`, MariaDB 10.11 | 4.49 | 0.53 | 0.21 |

Merging the pull requests alone ends the worst of the wait on MySQL and
MariaDB. On 3.5 with PostgreSQL the page stays above a second without the
plugin change. With both, `main` is within 0.1 second of the page with
the plugin off. 3.5, which also draws the list of ten articles, keeps
0.3 seconds more than with the plugin off.

On 3.5, where the list shows, the pages listed the same articles in the
same order with and without each change. The upgrade step ran as part of
a real upgrade of the 3.5 dataset to `main`, took 0.4 seconds on MariaDB's
211,000 rows, and does nothing when run again.

**Alternatives**

- The plugin change alone: 0.85 seconds on 3.5 with PostgreSQL, and each
  search still reads the whole table, so the wait keeps growing with the
  site.
- One statement for all contributors instead of one each: little to gain.
  With the index, PostgreSQL answers 128 such searches in 0.08 seconds
  (2.2 without it).
- Computing the lists ahead of time in tables of their own, as a
  contributor to the origin issue has done in a rewrite of the plugin:
  faster still, but it brings new tables, a scheduled task and lists that
  lag behind publishing.

**What goes with it**

- OMP and OPS: `pkp/ojs#5743` registers the upgrade step for OJS alone,
  and so does `fix.diff`. Both need the line in their `upgrade.xml` too,
  or an upgraded install would lack an index that a new one has.
- 3.5: the same plugin change, with 3.5's name for the status constant
  ([`fix-plugin-stable-3_5_0.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommend-by-author-slow-article-pages/fix-plugin-stable-3_5_0.diff)).
  It applies to 3.4 as well. The index would need an upgrade step of its
  own on each. 3.3 has the loop in older code and would need its own
  version.
- `ore`: its database gets the index only by hand, since the upgrade tool
  runs no 3.6 step on it.
- The upgrade step's comment says that API queries use `filterByName()`
  too. None does (Reach), so the comment should name the plugin only.
- The fix for organization contributors
  ([its own report](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-5887-recommend-by-author-organization-matches-everyone.md))
  edits the same lines of the plugin as this report's plugin change, so
  the second of the two to be merged needs adjusting by hand. This
  report's plugin change ends the wait on an organization's page too, but
  not the wrong matches that report is about.
- Test: a PHPUnit test in OJS that calls the plugin's hook for two
  articles with as many contributors, whose contributors have 10 other
  articles in one case and 20 in the other, counts the statements with `DB::listen()`, and asserts that the
  counts are equal. Both lists draw ten articles, so only the loading of
  matches can differ. On `main` the list's template fails until
  pkp/e2e#208 is fixed, so until then the test cannot look at the list;
  the statements it counts run before the template does.

Medium: an index with its upgrade step in pkp-lib, a line in each app's
`upgrade.xml`, and one method in the plugin; tried.

## Evidence

- Kept script, which takes the Steps through the screens on an install
  freshly loaded from PKP's default test dataset (pkp/datasets 3f59659a,
  the `main` and `stable-3_5_0` PostgreSQL dumps):
  [`shared/playwright/checks/issues/recommend-by-author-slow-article-pages/walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommend-by-author-slow-article-pages/walk.js),
  with `lib.js` and `make-journal.js` beside it. `MODE=import` takes steps 1
  and 2, `MODE=read` the rest:
  `MODE=import PROBE_FEATURE=issues-lt24b PROBE_AGENT=lt24b node bin/probe.js ojs shared/playwright/checks/issues/recommend-by-author-slow-article-pages/walk.js`.
  A time is the wait from the request to the first byte of the answer,
  read from the browser, on a machine with nothing else on the journal.
- The "both" figure on `main` was read after loading the dataset again
  and importing the same files with the command-line tool. In the same run
  the page took 0.14 seconds with the plugin off, and after the revert
  1.17 with it on, close to the first walk's 0.12 and 0.96.
- The MySQL 8.0.46 and MariaDB 10.11.19 rows: a new install of `main`
  (OJS feb8569a37), the same files imported with
  `php tools/importExport.php NativeImportExportPlugin import <file> publicknowledge admin`,
  then `MODE=read`. Both servers ran with their default 128 MB InnoDB
  buffer pool.
- The fix: `pr-13174.diff` beside the script holds the two pull requests
  as they stood on 2026-12-24 (pkp-lib 4d9e3abfab, ojs 4a05817c23),
  `fix.diff` the same with the plugin change. Applied with
  `node bin/try-fix.js apply`, then `run-migration.php` beside the script
  for the upgrade step (an install already at 3.6.0.0 is not upgraded
  again), then `MODE=read`, then reverted. On MySQL and on 3.5 the index
  was created with the step's own SQL statement. The upgrade was tried by
  loading the `stable-3_5_0` dataset under `main` with `pr-13174.diff`
  in.
- Tips: OJS `main` 72ce089930 with pkp-lib 63c92db834; OJS
  `stable-3_5_0` f773b2bdae with pkp-lib f8d3de8bd3; `stable-3_4_0`
  e6d9c737b2 with pkp-lib 02ad930c96; `stable-3_3_0` 57a4f64f2a with
  pkp-lib d37257454f.
- 3.5 (walked, and read): the plugin, the collector's conditions and the
  table's indexes are the same as on `main`.
- 3.4 (code): `RecommendByAuthorPlugin.php`, `classes/author/Collector.php`
  and the `author_settings` table in `SubmissionsMigration.php` do the
  same.
- 3.3 (code): `RecommendByAuthorPlugin.inc.php` has the same loop and
  loads. Its lookup is in pkp-lib's
  `classes/services/queryBuilders/PKPAuthorQueryBuilder.inc.php`, which
  joins `author_settings` and compares the same two values, and the
  table has no index on them either.
- Introduced: `git blame` and `git log -S` on the collector's conditions
  lead through a45bfe5489 (moved, 2021) to 718ad72e59
  (`pkp/pkp-lib#5025`, 2019), which replaced
  `AuthorDAO::getPublishedArticlesForAuthor()`. In that method 0bf6308f9c,
  a commit of `pkp/ojs#1956` by Georgy Litvinov, first changed
  `aa.first_name = ?` to a comparison in `author_settings`; the person
  named in the header is the pull request's author. It shipped in 3.1.2,
  the version the origin issue was reported on.
- Upstream search (2026-12-24), issues and pull requests, open and
  closed, in pkp/pkp-lib and pkp/ojs, by the symptom's words and by
  `recommendByAuthor`, `filterByName` and `author_settings`. Nothing
  else is this fault.
- Not driven: 3.5 on MySQL or MariaDB; the new-install migration, whose
  index statement is the same as the upgrade step's; OMP and OPS, which
  have no such plugin; the effect of many such views at once on the
  server. The 12 seconds are the origin issue's measurement
  (OJS 3.5.0-5, MariaDB 11.4, 4,823 articles, 401,286 rows in
  `author_settings`, an article with 32 authors).
- The index's limit: with a 3,200-character given name in the table,
  `CREATE INDEX` failed with the message quoted; with the index in, writing
  such a name failed with the same one. Both in SQL and rolled back, not
  through the contributor form. The names have no length rule in
  `schemas/author.json` (code). `publication_galley_settings` carries the
  same limit today.
- The time of the searches alone: the collector's statement run 128 times
  with the 32 contributors' names, in SQL on the 3.5 database, with and
  without the index.
- `ore` (code, 430b5e4fba): the plugin, the collector and the table's
  indexes are the same as on `main`.
