# A large journal's sitemap lists more than 50,000 addresses in one file, over the sitemap standard's limit

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OPS (code; a press's list stops at 1,000 books)
- **Introduced** the first sitemap, `#3838` of PKP's old tracker · [d382f92045](https://github.com/pkp/ojs/commit/d382f920457365266070a2011a9a40d21abdf29e) · 2009-05-22 · Matt Crider (mcrider)
- **Upstream** pkp/pkp-lib#5655 (open), this report's origin, which also asks for a cache and faster generation; no pull request names it
- **Tracked in** [`docs/tracking/pkp-lib-triage.md`](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `pkp/pkp-lib#5655`
- **Checked** 2026-12-31, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

The sitemap of a journal, press or server is one file, however many
pages it lists. The sitemap standard allows 50,000 addresses in a file
and asks a larger site to split its list into several files that an
index names. A journal with 25,000 published articles, each with a PDF,
passes the limit: every article gives two addresses, its page and its
PDF, and the journal's own pages come on top. Its sitemap still comes as
one file.

Google's Search Console names this an error, "Too many URLs". The
sitemap exists to hand search engines every published item, and a
journal of this size has no setting that splits it. Nobody is told
unless they look in a search engine's own tools.

Only very large journals, presses and servers reach the limit, sooner
when their items have several files each.

## Impact

- **Lost**: a valid sitemap. The file breaks the standard, and Google
  reports that as an error. That a search engine then leaves items out
  was not shown.
- **Who**: the managers of the largest journals, presses and preprint
  servers, on every visit of a search engine to the sitemap.
- **Way round**: none on screen. Search engines can still find the items
  by following the site's links.

Medium: it takes a size few installs reach. It would be higher if
a search engine were shown to drop the whole list.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS, OMP or OPS), on
  PostgreSQL. The same SQL serves the `stable-3_5_0` dataset.
- 25,000 more published items with a PDF each. No one can make that many
  on screen, so this SQL copies a published article of the dataset (17,
  "Antimicrobial, heavy metal resistance …") with its PDF. For OMP and
  OPS run [stage-omp.sql](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/sitemap-one-file-over-50000-addresses/stage-omp.sql) (copies of book 5) or
  [stage-ops.sql](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/sitemap-one-file-over-50000-addresses/stage-ops.sql) (copies of preprint 5).

```sql
-- 25,000 published articles with a PDF each, numbered 100001 to 125000: copies of article 17 of PKP's
-- default test dataset ("Antimicrobial, heavy metal resistance …"), without its contributors. PostgreSQL.
BEGIN;
INSERT INTO submissions SELECT c.* FROM submissions o, generate_series(100001, 125000) n,
  LATERAL jsonb_populate_record(o, jsonb_build_object('submission_id', n, 'current_publication_id', NULL)) c WHERE o.submission_id = 17;
INSERT INTO publications SELECT c.* FROM publications o, generate_series(100001, 125000) n,
  LATERAL jsonb_populate_record(o, jsonb_build_object('publication_id', n, 'submission_id', n, 'primary_contact_id', NULL)) c WHERE o.publication_id = 18;
INSERT INTO publication_settings (publication_id, locale, setting_name, setting_value)
  SELECT n, locale, setting_name, setting_value FROM publication_settings, generate_series(100001, 125000) n WHERE publication_id = 18;
UPDATE submissions SET current_publication_id = submission_id WHERE submission_id > 100000;
INSERT INTO submission_files SELECT c.* FROM submission_files o, generate_series(100001, 125000) n,
  LATERAL jsonb_populate_record(o, jsonb_build_object('submission_file_id', n, 'submission_id', n, 'assoc_id', n)) c WHERE o.submission_file_id = 41;
INSERT INTO submission_file_settings (submission_file_id, locale, setting_name, setting_value)
  SELECT n, locale, setting_name, setting_value FROM submission_file_settings, generate_series(100001, 125000) n WHERE submission_file_id = 41;
INSERT INTO publication_galleys SELECT c.* FROM publication_galleys o, generate_series(100001, 125000) n,
  LATERAL jsonb_populate_record(o, jsonb_build_object('galley_id', n, 'publication_id', n, 'submission_file_id', n)) c WHERE o.galley_id = 3;
SELECT setval('submissions_submission_id_seq', 125000);
SELECT setval('publications_publication_id_seq', 125000);
SELECT setval('submission_files_submission_file_id_seq', 125000);
SELECT setval('publication_galleys_galley_id_seq', 125000);
COMMIT;
ANALYZE submissions, publications, publication_settings, submission_files, submission_file_settings, publication_galleys;
```

Steps, signed out:

1. Open the journal's sitemap,
   `/index.php/publicknowledge/en/sitemap`. The browser can take a
   minute to draw it.
2. Count its entries. In the browser's console:
   `(await (await fetch(location.href)).text()).split('<url>').length - 1`
3. Open the address the list gives for the first copy,
   `/index.php/publicknowledge/en/article/view/100001` (OMP
   `…/en/catalog/book/100001`, OPS `…/en/preprint/view/100001`), to see
   that the added entries are pages a reader can open.
4. Open the site's index of sitemaps, `/index.php/index/en/sitemap`.

**Expected**: no file lists more than 50,000 addresses. The journal's
sitemap address answers an index (`<sitemapindex>`) that names several
files, which together list every page once, and the site's index names
those same files.

**Observed**: the sitemap is one `<urlset>` with 50,014 entries in OJS,
50,030 in OMP (50,029 on 3.5) and 50,041 in OPS. The page of step
3 opens. The site's index names that one file:

```xml
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>…/index.php/publicknowledge/en/sitemap</loc></sitemap></sitemapindex>
```

## Cause

`PKPSitemapHandler` (`lib/pkp/pages/sitemap/PKPSitemapHandler.php`)
writes the sitemaps.org format (`SITEMAP_XSD_URL`, line 29) without its
size rule. [The protocol](https://www.sitemaps.org/protocol.html) says:
"each Sitemap file that you provide must have no more than 50,000 URLs
and must be no larger than 50MB", and "If you want to list more than
50,000 URLs, you must create multiple Sitemap files."
[Google's help](https://support.google.com/webmasters/answer/7451001)
has the error "Too many URLs" for it.

`_createContextSitemap()` opens one `urlset` (line 98) and each app's
`SitemapHandler::_createContextSitemap()` adds every published item and
file to it (`_addSubmissionUrls()`). `index()` prints that document as
it is. Nothing on the way counts the entries.

The only split is by context: `_createSitemapIndex()` lists one address
per journal (lines 73–79).

The reach:

- The addresses that can grow without bound are the published items and
  their files, OMP's chapter pages, and announcements (code).
- The other limit, 50 MB, is not near: the 50,000 addresses walked take
  under 5 MB. The 5 MB limit the pkp issue mentions is in neither
  source.

## Proposed fix

A proposal: let a context whose sitemap is too large answer with an
index of its parts. The diffs are
[fix-ojs.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/sitemap-one-file-over-50000-addresses/fix-ojs.diff),
[fix-omp.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/sitemap-one-file-over-50000-addresses/fix-omp.diff) and
[fix-ops.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/sitemap-one-file-over-50000-addresses/fix-ops.diff); the pkp-lib half is the same in all
three.

- **`PKPSitemapHandler`** (pkp-lib) divides a count of the context's
  addresses by 45,000 to get the number of parts. With one part
  everything stays as it is. With more, `…/sitemap` answers an index and
  `…/sitemap?part=1`, `?part=2` … answer the parts; a part that does not
  exist answers 404.
- **`_keepPart()`**, new there, makes a part: it sorts the finished
  document's addresses and keeps that part's equal share.
- **The site's index** lists the parts of such a context, not its index,
  because an index may not name another index (Google's error "Nested
  sitemap indexes"). `_createSitemapIndex()` uses the same count, so
  both indexes always name the same files.
- **`_countContextUrls()`** is the count. The pkp-lib method counts the
  announcements, and each app's adds its own: OJS and OPS the published
  items and the galleys, with the collectors' `getCount()`; OMP the
  books, chapter pages and files, per 1,000 books, with `getBestIds()`,
  `ChapterDAO::getSourceChapterIdsWithPage()` and `getCount()`.

The count is quick rather than exact:

- It leaves out what a context has few of (issues, series, custom pages,
  what a plugin adds). The 5,000 between 45,000 and the limit are room
  for those.
- It can count too many: OJS and OPS count the galleys of every version
  and of unpublished items, OMP the files of every version of a
  published book.
- So a context a little under 50,000 addresses, or one with many
  versions, can get an index before it needs one. That is valid, and no
  address is lost.

```php
protected function _getSitemapUrls(Request $request, Context $context): array
{
    $parts = (int) ceil($this->_countContextUrls($context) / self::URLS_PER_FILE);
    if ($parts <= 1) {
        return [$request->url($context->getPath(), 'sitemap')];
    }
    return array_map(fn (int $part) => $request->url($context->getPath(), 'sitemap', null, null, ['part' => $part]), range(1, $parts));
}
```

The part is a query parameter so that every part stays in the directory
the sitemap is in now. The protocol lets a sitemap list only addresses
under its own directory, and `…/sitemap/index/2` would put all of them
outside it. In a context with two or more languages the PDF addresses
are outside it already: the sitemap is at `/publicknowledge/en/sitemap`,
and they carry no language (`/publicknowledge/article/download/…`). That
is a separate matter, which this fix leaves as it is.

The addresses are sorted before they are cut because the announcements'
query has no order, and the submissions' order, by date submitted, has
ties. An address could otherwise land in two parts or in none.

Tried on `main` on OJS, OMP and OPS: with the Steps' 25,000 items both
indexes name two files of about 25,000 addresses each, which together
list exactly the addresses the single file lists today. On the dataset
as loaded, the sitemap and the site's index are the same, byte for byte,
with the fix in and out.

**Alternatives**

- Count exactly, by building each context's whole sitemap for the site's
  index. The site's index then took 28 seconds with one context of this
  size (tried on OMP and OPS), against under a second with the count. On
  a site page `PKPPageRouter::_getContextAndLocales()` reads the context
  from the database again for every address.
- Leave out the PDF addresses: this halves the list and only moves the
  limit, and Google Scholar asked for them (`pkp/pkp-lib#13789`).

**What goes with it**

- The hooks `SitemapHandler::createJournalSitemap`, `createPressSitemap`
  and `createServerSitemap` still get the complete list, before it is
  cut, so plugins need no change.
- Each part builds the complete list and keeps its share, one to two
  seconds a part here. The cache and the speed the pkp issue also asks
  for stay with that issue.
- 3.5: the pkp-lib half applies as it stands. The apps' count needs two
  changes: `filterByStatus()` for `filterByCurrentPublicationStatus()`,
  and `Submission::STATUS_PUBLISHED` for `Publication::STATUS_PUBLISHED`,
  which 3.5 does not have.
- Nothing is stored, so there is nothing to repair.
- Test: pkp-lib's `phpunit.xml` runs no tests of page handlers, so a
  unit test of `_keepPart()` would need a new `tests/pages` folder there.
  The realistic guard is the e2e campaign's: its search-engine suite
  reads a small sitemap on every run, and the
  [kept walk](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/sitemap-one-file-over-50000-addresses/walk.js) checks a large one.

Medium: one shared class and a counting method in each of the three
apps, with a test.

## Evidence

- Kept script: `shared/playwright/checks/issues/sitemap-one-file-over-50000-addresses/walk.js`
  with `stage-<app>.sql` beside it. Run on a freshly loaded dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/sitemap-one-file-over-50000-addresses/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5). With `neighbour` at the
  end it is the check that a small sitemap is unchanged: the dataset's
  own sitemap and the site's index, without the 25,000 items.
- Walked on PostgreSQL, PHP 8.3, pkp/datasets `bb3985ed` (2026-12-30).
  `main`: OJS `8de502dab7`, OMP `767166696`, OPS `824447c283`, pkp-lib
  `df3295ba5e`. `stable-3_5_0`: OJS `1838d13871`, OMP `079b6c4f8`, OPS
  `807f78b9f5`, pkp-lib `8b5600c3fc`. MySQL not checked; the count does
  not depend on the database.
- The size is staged by SQL, not made on screen. Each row is a copy of
  one the app wrote when the dataset's item was published (`submissions`,
  `publications`, the galley or publication format, `submission_files`
  and their settings), with new numbers. The copies have no contributors,
  which the sitemap does not list, and their files share the original's
  file on disk. OMP's copies have no chapters; with chapter pages the
  list would only be longer.
- Fix trial, one app at a time: `node bin/try-fix.js apply shared/playwright/checks/issues/sitemap-one-file-over-50000-addresses/fix-<app>.diff <app>`,
  the walk, `neighbour`, the revert, `neighbour` again, the dataset
  loaded afresh before each. Only a comment in the diffs changed since.
  Not tried on 3.5.
- Code read, 3.4 (OJS `de05379a4d`, OMP `6647ac79c`, OPS `41b29a3db3`,
  pkp-lib `9291a7c93e`) and 3.3 (OJS `6cf2a862e6`, OMP `a7c77286c`, OPS
  `7d64ebd691`, pkp-lib `5dcf8d6e51`): the same single `urlset` in
  `_createContextSitemap()`, printed by `index()` with no count. OPS lists
  preprints without their files there, so it takes 50,000 preprints. OMP
  3.3 asks for 1,000 books at most (`'count' => 1000`), so only an
  extreme number of files per book or of announcements would pass the
  limit. OJS and OMP load every item in full on both versions (OPS reads
  only the numbers, `getIds()`), so a list this long may fail there for
  other reasons; not checked.
- Introduced: `git blame` on line 98 leads to pkp-lib `a77b057743`
  (2018-03-09, `pkp/pkp-lib#3459`), which moved the code from OJS and
  shared it with OMP; the single `urlset` holding every article and
  galley is in the first version, OJS `d382f92045`. The limit was
  already in the protocol: its schema file, last modified 2008-03-26,
  says "up to 50,000 document elements".
- Upstream: searches on 2026-12-31 of pkp/pkp-lib ("sitemap", "sitemap
  50000", "PKPSitemapHandler", "sitemap index split", "Too many URLs"),
  pkp/ojs, pkp/omp, pkp/ops and pkp/ui-library ("sitemap") found no other
  issue or pull request about the size of a file. `pkp/pkp-lib#12670`
  and `pkp/pkp-lib#13789` made the list faster and complete.
- Unverified: how Google, Google Scholar or any other search engine
  treats a sitemap over the limit, beyond what Google's help says.
