# With "Recommend Similar Articles" on, article pages take many seconds, even minutes, to open

- **Severity** medium
- **Effort** medium
- **Kind** intention gap
- **Affects**
  - main: OJS (another cause: the per-word filter alone, hidden until pkp/e2e#215 is fixed)
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS (code; the same ranking, in the plugin's own query)
- **Introduced** `pkp/pkp-lib#8912` and `pkp/ojs#3874` for `pkp/pkp-lib#8710` · [1d49d30e97](https://github.com/pkp/pkp-lib/commit/1d49d30e97194d4f1d4041aaf4a6e96458c582d0), [dbb7dd5742](https://github.com/pkp/pkp-lib/commit/dbb7dd5742f2f1d38beb728a0df3b2c7737be0e1) · 2023-08-25 · Jonas Raoni Soares da Silva (jonasraoni)
- **Upstream** pkp/pkp-lib#9897 (open), this report's origin; pkp/pkp-lib#13270 (closed without a fix, as its duplicate), whose draft PRs pkp/pkp-lib#13281 and pkp/ojs#5797 were closed unmerged; pkp/pkp-lib#13557 (open) with PR pkp/ojs#5950 (open, 3.5 only), which cuts the repeats of the search within one page view and leaves each run as slow
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `pkp/pkp-lib#9897`
- **Checked** 2026-12-29, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

When an OJS 3.5 journal turns on the "Recommend Similar Articles" plugin
(it is off on a new journal), the page of every article with keywords
opens many seconds late. The plugin was reworked in 2023 to end such
waits, and they remain.

On a test journal of 4,800 articles, an article's page took 20 to 24
seconds on PostgreSQL and two minutes on MariaDB, against 0.1 second with
the plugin off. On PostgreSQL a small journal waits almost as long: 13
seconds with 300 articles. Turning the plugin off makes the pages fast
again, but removes the "Similar Articles" list.

`main` has the same kind of slowness, hidden today because another fault
([pkp/e2e#215](https://github.com/pkp/e2e/issues/215)) keeps the list
from showing at all. With that fault mended on a test install, the pages
took about 10 seconds. `main` needs a fix of its own.

## Impact

- **Lost.** The reader's time. The origin issue measured 8 seconds on
  average and up to 25 on a live journal of 4,823 articles; another site
  measured 40 to 70 seconds for one run of the search, and a page runs it
  several times.
- **Who.** Readers and crawlers alike, in a journal with the plugin on.
  Articles with many keywords, or with keywords in several languages, wait
  longest, up to the plugin's limit of 20 words.
- **Way round.** Untick the plugin under Settings › Website › "Plugins".

Medium: the plugin is off until a journal turns it on, and on the test
installs every page did arrive complete. Two things could make it worse
and were not checked: a web server that gives up on a request sooner than
these waits would show an error instead of the article, and several such
views at once could slow the rest of the site.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `stable-3_5_0`: journal
  `publicknowledge`, whose issue "Vol. 1 No. 2 (2014)" is published.
- `main` shows the long wait only with the fix of
  [pkp/e2e#215](https://github.com/pkp/e2e/issues/215) applied first.
- A journal with many articles, which the dataset is not. The script
  [`make-journal.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommend-similar-slow-article-pages/make-journal.js)
  needs only Node and writes Native XML files, each under PHP's default
  2 MB upload limit: `node make-journal.js 3.5 <folder>` (`main` in place
  of `3.5` for `main`). They hold 4,800 published articles, each with five
  two-word keywords and an abstract in English and in French. For a
  journal of 500 articles, add `480` to the command.

Steps:

1. Sign in as `rvaca` (Journal manager). Tools › Import/Export ›
   "Native XML Plugin" › "Import": upload the first file and press
   "Import". Repeat for the other files (21 on 3.5, 22 on `main`, under a
   minute each), or import them all at once from the OJS folder:
   `for f in <folder>/*.xml; do php tools/importExport.php NativeImportExportPlugin import $f publicknowledge admin; done`.
   On a fresh dataset "Large journal article 1000" becomes number 1020,
   "… 2500" number 2520 and "… 4800" number 4820. Sign out.
2. On 3.5, run the queued jobs, which fill the search index:
   `php lib/pkp/tools/jobs.php work --stop-when-empty`. After the
   command-line import this took about 8 minutes on a busy machine; after
   the import on screen nothing was left to run. On `main` the plugin does
   not read the index, so the step is not needed.
3. With the browser's developer tools open on "Network", open
   `/index.php/publicknowledge/en/article/view/1020`, then `…/2520`,
   `…/4820` and `…/17` (no keywords), a few times each, and read how long
   the page itself waited for the server.
4. Sign in as `rvaca`. Settings › Website › "Plugins": tick "Recommend
   Similar Articles". Sign out.
5. Read the same four pages again.

**Expected.** The pages answer in well under a second with the plugin on
too, with "Similar Articles" under the article.

**Observed.** On 3.5 each article shows "Similar Articles" with ten
articles and "1-10 of 4312" (4182 under 2520), after a long wait. Seconds
until the server's answer, the middle of four views:

| 3.5 on PostgreSQL | plugin off | plugin on |
|---|---|---|
| Article 1020 | 0.08 | **20.9** |
| Article 2520 | 0.08 | **19.8** |
| Article 4820 | 0.09 | **24.2** |
| Article 17, no keywords | 0.09 | 0.10 |

- On MariaDB, article 1020 took 110 to 127 seconds.
- On PostgreSQL with only the first 1,000, 500 or 300 of the articles, one
  article's page took 16.6, 15.3 and 13.2 seconds. With 200 it took 1.8.
- On `main` the first three pages took 1.1 to 1.2 seconds with the plugin
  on and 0.1 with it off, and showed no list. With the fix of
  [pkp/e2e#215](https://github.com/pkp/e2e/issues/215) they showed it and
  took 10.5, 8.9 and 10.0 seconds.

## Cause

`RecommendBySimilarityPlugin::buildTemplate()`
(`plugins/generic/recommendBySimilarity/RecommendBySimilarityPlugin.php`,
lines 76–91 on 3.5) joins the article's keywords into one phrase and hands
its first 20 words to the submission collector, ordered by
`Collector::ORDERBY_SEARCH_RANKING`.
`Collector::getQueryBuilder()` (`lib/pkp/classes/submission/Collector.php`)
turns that into one statement, which is slow in two ways.

**The ranking is counted article by article** (lines 479–502). Two
subqueries in the `ORDER BY`, the number of different words found and the
number of times they occur, run once for every matching article, and each
reads all of that article's words in the search index. For article 1020
that is 4,312 articles with 685 words each, twice. MariaDB read 6.0
million index rows for one run of the statement; with the fix below it
read 64,515.

**The filter repeats itself for every word** (lines 638–708). Each word
adds three subqueries: one on the search index, one on all titles and one
on all contributors' names. The last two compare with `LIKE '%word%'`,
which no index serves, so all titles and names on the site are read once
per word.

Which of the two costs more depends on the database:

- MariaDB spends most of the time on the ranking.
- PostgreSQL spends most of it on the length of the statement. Before
  running a statement it expects to be expensive, it compiles parts of it
  (its `jit` setting, on by default). This one gives it 942 functions to
  compile, which takes about 60% of the run. That share hardly depends on
  the size of the journal, which is why a few hundred articles wait almost
  as long as thousands.

The page then runs the statement four times, and a count with the same
filter once. That is a fault of its own, with
[its own report](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-13557-similar-articles-search-repeated.md)
(`pkp/pkp-lib#13557`).

`pkp/pkp-lib#8710` asked to end the plugin's "excessive delay", then in
the old search code. Its change moved the plugin to the collector's
`searchPhrase()` filter and added the ranking there. The filter already
read all titles and names once per word, for the submissions list; the
same change added the lookup in the search index, and made an article
match on any of the words where it had needed all of them.

Reach:

- The plugin is the only user of the ranking.
- The filter, without the ranking, also serves three searches of the
  editorial side, on all three apps: the search box above the submissions
  list, the one on the DOIs page (`PKPSubmissionController`) and the one
  on the article statistics page
  (`PKPStatsPublicationController::_processSearchPhrase()`). On the
  journal of 4,800 articles the submissions list answered an editor in 1.2
  to 2.3 seconds (3.5, on screen). The other two were read in the code
  only.
- `main` has no ranking since `pkp/pkp-lib#8920`, but its filter still
  adds three subqueries per word, all with `LIKE '%word%'`, now over
  abstracts and keywords as well. An article must match every word there,
  not any of them. Today the plugin searches `main` for the single word
  "Array" ([pkp/e2e#215](https://github.com/pkp/e2e/issues/215)), which
  hides the cost.

## Proposed fix

This fix is for 3.5; `main` needs a separate one ("What goes with it").
It counts the matches of all articles in one pass over the search index,
joins the result once, and uses it both to filter and to rank. The titles
and the names are each read once, with all words in one condition.
This is the pkp-lib half of the draft made for `pkp/pkp-lib#13270`,
`pkp/pkp-lib#13281`, unchanged. The diff:
[`fix-stable-3_5_0.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommend-similar-slow-article-pages/fix-stable-3_5_0.diff).
Its core:

```php
$q->leftJoinSub(
    DB::table('submission_search_objects', 'sso')
        ->join('submission_search_object_keywords AS ssok', 'ssok.object_id', '=', 'sso.object_id')
        ->join('submission_search_keyword_list AS sskl', 'sskl.keyword_id', '=', 'ssok.keyword_id')
        ->whereIn('sskl.keyword_text', $keywords->map(fn (string $keyword) => Str::lower($keyword))->all())
        ->groupBy('sso.submission_id')
        ->select([
            'sso.submission_id',
            DB::raw('COUNT(DISTINCT ssok.keyword_id) AS distinct_keyword_count'),
            DB::raw('COUNT(0) AS keyword_match_count'),
            // … and the count without author names, for reviewers
        ]),
    'search_ranking', 'search_ranking.submission_id', '=', 's.submission_id'
);
```

Merge it together with the open `pkp/ojs#5950`, which runs the search once
per page. Each alone leaves a wait. Tried on 3.5, article 1020 of the
Steps' journal and an article of the journal cut to 500, in seconds:

| Install | today | `pkp/ojs#5950` alone | this fix alone | both |
|---|---|---|---|---|
| PostgreSQL, 4,800 articles | 20.9 | 5.2 | 2.1 | **0.6** |
| PostgreSQL, 500 articles | 15.3 | 3.2 | 0.4 | **0.3** |
| MariaDB, 4,800 articles | 122 | 28.5 | 10.0 | **2.1** |

The plugin's results stay the same. Fifteen list pages of five articles
(the first, second and last of each) showed the same totals and the same
ranks in the same order with this fix in and out. Articles of equal rank
can swap places, as they can today, because nothing orders them further.
The submissions list's search gave the same submissions in the same order
on OJS, OMP and OPS, for an editor and a section editor.

**Alternatives**

- Mending only the ranking: a smaller change, but on PostgreSQL one run of
  the list's statement goes from 4.2 seconds to 3.8 only, against 0.35
  with the whole fix.
- Ranking inside the plugin, as a contributor offers in the origin issue:
  it leaves the shared class alone. But such a ranking reads the search
  index only, which holds whole words, so an article whose title merely
  contains the word inside a longer one would drop out of the list. The
  editorial searches would keep the slow filter.
- Keeping each article's list in a cache, as the origin issue's title
  asks: the first view of each article would still wait, and lists would
  lag behind publishing. After both fixes there is little left to save.
- The draft's other half, `pkp/ojs#5797`, searches the keywords of one
  language only. That changes which articles are listed, so it is a
  decision of its own.

**What goes with it**

- `main`: a separate fix, since the search index tables this diff reads are
  gone. Before [pkp/e2e#215](https://github.com/pkp/e2e/issues/215) is
  fixed there, the search should at least run once per page. With the
  fixes of that issue and of `pkp/pkp-lib#13557` both applied, the three
  pages took 2.0 to 2.3 seconds. A next step, not tried, is to read the
  titles, abstracts, keywords and names once per statement instead of once
  per word. It must still require every word: the one "any word" condition
  of this diff would change what the submissions list finds on `main`.
- The searches on the DOIs page and on the article statistics page: the
  trial did not cover them, so compare their results before merging.
- 3.4: the diff applies to its `Collector.php` with an offset (a dry run
  only). 3.3 has the same ranking in the plugin's own query and would need
  its own version.
- Not in this change, a choice for the team: the submission number as a
  last sort key, which would keep an article of equal rank from showing on
  two pages of the list, or on none.
- Test: a PHPUnit test in pkp-lib that builds the collector's statement
  for a phrase of two words and for one of twenty, and asserts that both
  hold the same number of subqueries.

Medium, for the 3.5 fix alone: one method, but the submissions list, the
DOIs page and the article statistics page of the three apps search through
it; tried, with the test still to be written.

## Evidence

- Kept script, which takes the Steps through the screens on an install
  freshly loaded from PKP's default test dataset (pkp/datasets c8c71fe3,
  the `stable-3_5_0` and `main` PostgreSQL dumps):
  [`shared/playwright/checks/issues/recommend-similar-slow-article-pages/walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommend-similar-slow-article-pages/walk.js),
  with `lib.js` and `make-journal.js` beside it. `MODE=import` takes steps
  1 and 2, `MODE=read` the rest (`KEEP=1` reads with the plugin as it is):
  `MODE=import PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-lt29h-3_5 PROBE_AGENT=lt29h node bin/probe.js ojs shared/playwright/checks/issues/recommend-similar-slow-article-pages/walk.js`.
  A time is the wait from the request to the first byte of the answer,
  read from the browser.
- The machine was shared, with 8 cores and a load average between 6 and 16
  during the reads; the script records the load beside each time. Two
  readings of 3.5 on PostgreSQL agreed; the tables hold the second. On
  MariaDB the load average was 14 to 16 for the "today" figure and 7 to 8
  for the three with a fix, so "today" is somewhat too high beside them.
- The search index held 3,289,841 word rows, close to the origin issue's
  3.4 million. The invented abstracts share a small set of subject words,
  so about 90% of the articles match an article's keywords; a journal
  where fewer match waits less for the ranking.
- PostgreSQL 18.7 with its default settings; other versions were not
  tried. The share spent compiling is the `JIT` part of
  `EXPLAIN (ANALYZE)` for the list's statement: 3.15 of 5.3 seconds. That
  run is longer than the 4.2 seconds under Alternatives because it also
  times every step. With `jit = off`, and no
  step timed, the statement took 1.6 seconds.
- MariaDB 10.11.19 with its default 128 MB InnoDB buffer pool: the
  dataset's own `stable-3_5_0` MariaDB dump, the same files imported with
  `tools/importExport.php`, the plugin's `enabled` setting written by a
  script, and article 1020 requested three times with `curl` (0.08 for
  article 17). The rows read are from `ANALYZE FORMAT=JSON`. A larger
  buffer pool was not tried. MySQL not checked.
- The smaller journals: a copy of the 3.5 PostgreSQL database with the
  later articles deleted by SQL, article 120 requested four times with
  `curl`.
- The fix trial: `node bin/try-fix.js apply <diff> ojs` with
  `PKP_E2E_LINE=stable-3_5_0`, then `KEEP=1 MODE=read`, `MODE=same` (the
  list pages with each article's rank) and `MODE=search` (the submissions
  list, also on `omp` and `ops`), then `revert`; the same for
  `pkp/ojs#5950` as it stood on 2026-12-29 (d24b570a4d), alone and with
  this fix.
- The one-run figures under Alternatives: the list's statement run through
  the collector from a script, the middle of three, with the present, the ranking-only and the
  whole change.
- The search as a user who is also a reviewer, who must not find articles
  by their authors' names: the collector called from a script for four
  users and seven phrases, on the copy cut to 500 articles, gave the same
  submissions with and without the fix. No screen shows it: the search box
  on the reviewer's own list changes nothing
  ([its own report](https://github.com/pkp/e2e/blob/main/docs/issues/U28-A1-reviewer-list-search-sort-pager-inert.md)).
- Tips: OJS `main` 8d2302c8f6, OMP b02d83db0, OPS e3793c3433, pkp-lib
  df3295ba5e; `stable-3_5_0` OJS 1838d13871, OMP 079b6c4f8, OPS
  807f78b9f5, pkp-lib 8b5600c3fc; `stable-3_4_0` OJS de05379a4d, pkp-lib
  9291a7c93e; `stable-3_3_0` OJS 6cf2a862e6, pkp-lib 5dcf8d6e51; `ore`
  ca31cca61b.
- `main` (walked, and read): OJS 1743416768 (2025-07-09) removed the
  ranking from the plugin and pkp-lib b44cf27793 (`pkp/pkp-lib#8920`) from
  the collector. The two trials there applied
  [`recommend-similar-list-never-shown/fix.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommend-similar-list-never-shown/fix.diff),
  alone and followed by
  [`recommend-similar-search-repeated/fix.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommend-similar-search-repeated/fix.diff).
- 3.4 (code): the plugin's ordering and both parts of the collector are
  the same. The submission `DAO::getMany()` still runs its query once, so
  a page runs the count and the list once each.
- 3.3 (code): `RecommendBySimilarityPlugin.inc.php`, `_getQueryBuilder()`,
  has the same two ranking subqueries, and one index lookup per word
  without the titles and names.
- `ore` (code): the plugin has no ranking, as on `main`. Not walked.
- Introduced: `git log -S` on the ranking and on the filter's index lookup
  gives the two commits named, both of `pkp/pkp-lib#8912`. The diff of
  1d49d30e97 shows the subqueries on titles and names already there, one
  condition per word, all required. The plugin's
  move to the collector is OJS af2dcf248a. The change is in 3.4.0-3 and
  not in 3.4.0-2. On 3.3 the ranking came with OJS 53f6d1150a, for the
  same issue, and is in 3.3.0-16.
- Upstream search (2026-12-29), issues and pull requests, open and closed,
  in pkp/pkp-lib, pkp/ojs and pkp/ui-library, by the symptom's words and
  by `recommendBySimilarity`, `ORDERBY_SEARCH_RANKING` and
  `submission_search_object_keywords`. Nothing else is this fault.
- Not driven: several such views at once; a web server with a time limit
  shorter than the wait; the searches on the DOIs page and on the article
  statistics page.
