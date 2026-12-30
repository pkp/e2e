# Links to supplementary files from a journal's OJS 2 days no longer open the file

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Crash** server
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS (code)
- **Introduced** `pkp/ojs#2887` and `pkp/pkp-lib#6292` for `pkp/pkp-lib#6057` · [863fbbc](https://github.com/pkp/ojs/commit/863fbbc22f4ee3c0a2c7aad69134f586669838f3) and [5f383f8](https://github.com/pkp/pkp-lib/commit/5f383f87c30496e3de612aeb1bb2f4f5f80f4629) · 2020-11-12 · Nate Wright (NateWr); the server error on an article with a URL Path: `pkp/ojs#3131` for `pkp/pkp-lib#5328` · [9fcf842](https://github.com/pkp/ojs/commit/9fcf84215758ec5d22128d2cb40574bb3a4b4378) · 2021-06-10 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#8004 (open), this report's origin; no pull request names it
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#8004`; spec U13 [OJS16](https://github.com/pkp/e2e/blob/main/docs/specs/U13-article-landing-page-and-reading.md#ojs16)
- **Checked** 2026-12-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

On a journal that was once on OJS 2, old links to an article's
supplementary files no longer open the file. Such a link has the form
`…/article/downloadSuppFile/<article>/<file>`. OJS keeps this address
only to forward readers to the file's present one. The forwarding worked
in OJS 3.2 and has been broken since 3.3: the reader gets "404 Not
Found".

On an article with a URL Path the old link did not work in 3.2 either,
and since 3.4 the server fails there and the page is blank. The same
happens when the address ends after the article's number and the article
has a galley without a file of its own, such as a remote one.

The reader can still open the file from the article's page. But the old
links stand in published articles and on other sites, where the journal
often cannot correct them, and nothing tells the journal that they fail.

## Impact

- **Lost:** every old link of this kind on the journal. The files
  themselves are intact.
- **Who:** readers of journals upgraded from OJS 2 whose articles had
  supplementary files.
- **Way round:** the reader has to look the article up on the journal's
  site. The journal can add redirects to its web server by hand, as the
  person who reported `pkp/pkp-lib#8004` did for 156 files.

Medium: a public link fails for every reader, but only on journals that
come from OJS 2, and the file can still be reached from the article's
page. It would be high if the article's own links to its files failed.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main` or `stable-3_5_0` (journal
  `publicknowledge`).
- Two files that carry an ID from OJS 2. Only the upgrade from OJS 2
  stores that ID and no screen can, so this SQL writes the same row for
  the "PDF" of article 17 (ID 209) and of article 1 (ID 210):

```sql
INSERT INTO submission_file_settings (submission_file_id, locale, setting_name, setting_value)
SELECT submission_file_id, '', 'old-supp-id', '209' FROM publication_galleys WHERE galley_id = 3;
INSERT INTO submission_file_settings (submission_file_id, locale, setting_name, setting_value)
SELECT submission_file_id, '', 'old-supp-id', '210' FROM publication_galleys WHERE galley_id = 1;
```

Steps, signed out:

1. Open article 17, "Antimicrobial, heavy metal resistance and plasmid
   profile of coliforms…" (`/index.php/publicknowledge/article/view/17`),
   and press "PDF". The file opens.
2. Type the file's OJS 2 address:
   `/index.php/publicknowledge/article/downloadSuppFile/17/209`.
3. Type the one for article 1, "The Signalling Theory Dividends…",
   which has the URL Path "mwandenga-signalling-theory":
   `/index.php/publicknowledge/article/downloadSuppFile/1/210`.

**Expected**: in steps 2 and 3 the browser is forwarded to the file's
present address (`…/article/download/17/3/41` for article 17), and the
file downloads.

**Observed**: step 2 shows "404 Not Found". Step 3 forwards to
`…/article/downloadSuppFile/mwandenga-signalling-theory/210`, which
answers 500 with an empty page. The server log (PHP 8.3, paths
shortened):

```
PHP Fatal error: Uncaught TypeError: PKP\submission\Repository::get(): Argument #1 ($id) must be of type int, string given, called in pages/article/ArticleHandler.php on line 487
```

## Cause

The upgrade from OJS 2 stored each supplementary file's old ID in
`submission_file_settings` as `old-supp-id`.
`ArticleHandler::downloadSuppFile()` (ojs
`pages/article/ArticleHandler.php`, lines 484–514) looks for the file
with that ID, then for the galley that holds it, and forwards to the
galley's download. Both comparisons have failed since `pkp/pkp-lib#6057`
moved submission files to a schema-based DAO.

**The old ID is never loaded.** `EntityDAO::fromRow()` (lib/pkp) keeps
only the settings that the schema declares, and no `submissionFile.json`
declares `old-supp-id`. The DAO before the change loaded every row. The
rows are still in the database.

**The galley never matches.** Line 506 has been wrong in two ways. The
2020 change made it compare the ID of a stored file (`getFileId()`) with
the ID of a submission file (`getId()`). Since `pkp/ojs#3357` (2022) it
reads `submissionFileId` from `$galleyFile`, which is a submission file
and has no such property, so the value is always null. Declaring the
setting alone would therefore not bring the links back.

**An article with a URL Path is a separate, older gap in the same
method.** `initialize()` forwards the address to the one with the URL
Path, and `downloadSuppFile()` then looks the article up by that path as
if it were its number. In 3.2 and 3.3 the lookup cast the path to a
number, found no article, and the answer was a 404. `pkp/ojs#3131` (3.4)
replaced it with `Repo::submission()->get(int $id)`, which throws a
`TypeError`.

Reach:

- The same method answers 500 when nothing follows the article's number
  and the article has a galley without a file of its own (on screen, with
  a remote galley). The missing number becomes 0. No file has an old ID
  loaded, and `null == 0` is true, so every file passes the first check.
  Line 505 then asks for the file of each galley, and the galley that has
  none makes `Repo::submissionFile()->get()` throw a `TypeError`.
- A new version of an article gets its own copies of the galley files.
  The copy is made from the loaded object, so it lacks the old ID (on
  screen). Versions made since 3.3 are all without it.
- The code that converts old access logs to usage statistics reads
  `old-supp-id` the same way, so it drops each supplementary file
  download from an OJS 2 log with "Supp file could not be found." (code).
  It is the trait `ConvertLogFile` (lib/pkp), used by the tool
  `convertUsageStatsLogFile.php` and the 3.4 upgrade migration
  `I8508_ConvertCurrentLogFile`, and the same check in the tool
  `convertApacheAccessLogFile.php`.
- OMP and OPS have no such address.

## Proposed fix

The team first has to decide whether to keep the address. A member of the
PKP team wrote in `pkp/pkp-lib#8004` (2022) that the redirects were meant
to be temporary and proposed removing the function. This report
recommends keeping it: two people who answered there still have such
links in published work, and the repair is small.

The proposal, all in pkp/ojs: declare the setting in a new
`schemas/submissionFile.json`, which OJS merges into the shared schema as
it does for galleys and publications, and mend the method:

```diff
-        $articleId = $args[0] ?? 0;
-        $article = Repo::submission()->get($articleId);
-        if (!$article) {
-            throw new \Symfony\Component\HttpKernel\Exception\NotFoundHttpException();
-        }
-        $suppId = $args[1] ?? 0;
+        $article = $this->article;
+        $suppId = (int) ($args[1] ?? 0);
 …
-            if ($submissionFile->getData('old-supp-id') == $suppId) {
+            if ($submissionFile->getData('old-supp-id') === $suppId) {
 …
-                    $galleyFile = Repo::submissionFile()->get($articleGalley->getData('submissionFileId'));
-                    if ($galleyFile && $galleyFile->getData('submissionFileId') == $submissionFile->getId()) {
+                    // Compare the stored files: each version has its own submission file for the same stored file
+                    $galleyFile = $articleGalley->getData('submissionFileId')
+                        ? Repo::submissionFile()->get($articleGalley->getData('submissionFileId'))
+                        : null;
+                    if ($galleyFile && $galleyFile->getData('fileId') === $submissionFile->getData('fileId')) {
```

The whole change is
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/old-supplementary-file-links-not-found/fix.diff).

- `$this->article` is what `download()` uses. `initialize()` has already
  found it, by number or URL Path.
- The strict comparison keeps an address without a number from matching
  every file that has no old ID.
- Comparing `fileId`, as 3.2 did, also finds the galley in versions made
  since 3.3, whose copies lack the old ID but share the stored file.

Tried on `main`: steps 2 and 3 download the file. The links also worked
after a newer version was published, both for a version that existed
before the fix and for one made with it whose "PDF" was replaced through
"Change File". An address with no number, 0, a wrong number or another
article's number, and one of an unpublished article, still answer "404
Not Found".

**Alternatives**:

- The patch suggested in `pkp/pkp-lib#8004` declares the setting with
  `"readOnly": true` and changes nothing else. The person who reported
  the issue applied it, ran the upgrade again, and the links stayed
  broken: the galley still does not match.
- `"readOnly": true` would also be wrong together with the rest of the
  fix, because `PKPSchemaService::sanitize()` drops read-only properties
  on every save. The copy of the file made for a new version loses the
  old ID. Tried on `main`: once the file of that new version was also
  replaced, the link was a 404. And any save of the original file deletes
  its ID from the database (code).
- Removing the function makes the 404 permanent. One of the two people
  has the links in published PDF articles, the other in older
  publications, in the journal itself and elsewhere.

**What goes with it**:

- No data repair. One case stays broken: a version that was made on 3.3
  or later, before the fix is installed, and in which the file was
  replaced. Nothing ties that file to the old ID. Versions made after the
  fix keep the ID.
- The log conversion needs no change of its own once the setting is
  declared (code).
- The REST API's full view of a submission file gains an `old-supp-id`
  property, null for most files, and
  `PKPSubmissionFileController::edit()` accepts a new number for it
  (code). This report recommends accepting that: only someone who may
  already edit the file can send it, and it changes nothing but where an
  old link of the same article leads. To refuse it, add the property to
  the list that `edit()` drops; that is in lib/pkp, so the fix would span
  two repositories.
- The forward answers 302, although the method asks for 301: when a
  session cookie is sent, `PKPSessionGuard::sendCookies()` resets the
  status first. `viewFile` has the same today. It is a separate fault,
  and the reader still gets the file.
- Backport: the change is the same on 3.5 and 3.4, but the diff needs
  adapting. Both read the current publication through
  `getCurrentPublication()`, which breaks the second hunk; 3.4 also calls
  `$dispatcher->handle404()` where `main` throws, which breaks the first.
  3.3 has the same faults in its older classes.
- Tests: a unit test that a stored `old-supp-id` survives loading and
  saving the file, and a browser test that the address forwards, since
  `redirect()` ends in `exit`. The browser test fits here as an e2e
  scenario of spec U13 (Rule 13d).

Small: one method and a short schema file in one repository, if the team
keeps the address and accepts the property in the API.

## Evidence

- Kept script:
  [shared/playwright/checks/issues/old-supplementary-file-links-not-found/walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/old-supplementary-file-links-not-found/walk.js)
  with its `lib.js`; its header gives the commands (main, 3.5, the
  `WALK=nb` and `WALK=versions` modes). It runs on an install loaded from
  PKP's default dataset (pkp/datasets
  [c2e54fb](https://github.com/pkp/datasets/commit/c2e54fb091a290453275102a4a859f46743e57b6),
  2026-12-29), PHP 8.3, PostgreSQL.
- main (ojs 8d2302c8f6, lib/pkp df3295ba5e): steps 1–3 walked, Observed
  as above.
- 3.5 (ojs 1838d13871, lib/pkp 8b5600c3fc): steps 1–3 walked, the same
  answers (the error at line 421).
- No install upgraded from OJS 2 was at hand. The SQL writes the row that
  `Upgrade::convertSupplementaryFiles()` writes (ojs
  `upstream/stable-3_2_1`, `classes/install/Upgrade.inc.php`, line 1416
  and the INSERT after it), without the `setting_type` column, which 3.4
  dropped. That the rows outlive the upgrade to 3.3 is the count in
  `pkp/pkp-lib#8004` (156 before and after); the 3.3 migration only
  renames the table's file column (code). The upgraded files are
  supplementary ones; here an article's "PDF" stands in, and the method
  does not look at the file's kind.
- 3.4 (code; ojs `upstream/stable-3_4_0` de05379a4d, lib/pkp
  `origin/stable-3_4_0` 9291a7c93e): the same method with the same two
  comparisons, the same filter in `EntityDAO::fromRow()`, no `old-supp-id`
  in either schema, and `get(int $id)`, so a 500 on an article with a URL
  Path. A dry run of the diff fails on both hunks.
- 3.3 (code; ojs `upstream/stable-3_3_0` 6cf2a862e6, lib/pkp
  `origin/stable-3_3_0` 5dcf8d6e51): `SchemaDAO::_fromRow()` filters the
  same way, and the galley comparison is `getFileId()` against `getId()`.
  `SchemaDAO::getById()` casts its argument with `(int)`, so an article
  with a URL Path answers 404.
- 3.2 (code; `stable-3_2_1`): `getDataObjectSettings()` loads every
  setting, and the handler compares `getFileId()` on both sides. An
  article with a URL Path answers 404, by the same cast as on 3.3.
- Introduced: ojs 863fbbc changed the galley comparison, and lib/pkp
  5f383f8 replaced the old DAO with `SchemaDAO`; both merged 2020-11-13.
  ojs 0ebde5243d (`pkp/ojs#3357`) rewrote the comparison, and ojs
  9fcf842 (`pkp/ojs#3131`, for `pkp/pkp-lib#5328`) brought the typed
  `get()`.
- The fix, tried 2026-12-30 on the main tip above:
  `node bin/try-fix.js apply shared/playwright/checks/issues/old-supplementary-file-links-not-found/fix.diff ojs`,
  then walk.js, `WALK=nb` and `WALK=versions`, a reset before each;
  `node bin/try-fix.js revert …/fix.diff ojs`, then `WALK=nb` and
  `WALK=versions` again. The read-only variant was the same diff with
  `"readOnly": true` added, walked with `WALK=versions`. `WALK=nb` types nine
  addresses the fix must leave alone: old addresses of article 17 with no
  number, 0, a wrong number and article 1's number, those of an
  unpublished and of an unknown article, and article 17's present
  `download` addresses (two) and its `viewFile` one. All answered the
  same with the fix in and out. Without the fix, `versions` gave 500 (article 1),
  404 (article 17) and 500 (article 17 with a remote galley, no number);
  with it, two downloads and a 404.
- On 3.5 only a dry run of the patch was made: its second hunk fails on
  the `filterByPublicationIds()` line. The fix was not walked there.
- The log conversion and the API were read, not run. By the code an empty
  value sent to `edit()` is refused, not stored: `ValidatorFactory`, run
  on its own, answers "This is not a valid integer." to a null in an
  integer property without `nullable`.
- MySQL not checked (nothing here depends on the database).
- Upstream searched 2026-12-30 on pkp/pkp-lib and pkp/ojs
  ("downloadSuppFile", "old-supp-id", "supplementary file old link 404",
  "old URLs supplementary files redirect", "supplementary file URL OJS 2
  not found"): no second issue about this fault. `pkp/pkp-lib#7552`
  (closed) mended a typo in the same method.
