# Books a press imports from a CSV file are listed in its catalog but open as "404 Not Found"

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OMP (once pkp-e2e#279 is fixed; until then the import stops before this)
  - 3.5: OMP
  - 3.4: OMP (code)
  - 3.3: none (code; the import publishes the version)
- **Introduced** `pkp/omp#1513` for `pkp/pkp-lib#9065` · [610b132140](https://github.com/pkp/omp/commit/610b13214060db1a53c9e354181bb4c83f104ad2) · 2024-02-01 · Jonas Raoni Soares da Silva (jonasraoni)
- **Upstream** pkp/pkp-lib#10116 (open), this report's origin, reported against 3.3, which has since been fixed; pkp/omp#1828 (open) rewrites the import for 3.4 only and publishes the version there
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#10116`
- **Checked** 2026-12-29, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A press loads published books in bulk with "Tab Delimited Content Import
Plugin", which runs from the server's command line. The tool reports each
book as "successfully imported" and the press's "Catalog" lists it, but
its version was never published, so a reader who presses the title gets
"404 Not Found".

On 3.5 the Dashboard counts such a book as "Published", so editors have
no sign of it until they open the book. On 3.5 the press's RSS 2.0 feed
also fails with a server error while it includes such a book.

An editor can open each book and publish it by hand.

## Impact

- **Lost.** Nothing stored is lost, but readers cannot open or download
  any imported book, and search and OAI-PMH leave the books out. On 3.5,
  where the "Web Feed Plugin" is on, the RSS 2.0 feed is lost for the
  press's other books too.
- **Who.** Every press that imports books with this tool, for every book
  in the file, and the readers of its catalog.
- **Way round.** Open each book from the Dashboard, press "Publish" and
  confirm. That also brings the RSS 2.0 feed back. We found no way to do
  it for several books at once.

Medium: publishing by hand works for every imported book, so a large
import makes the repair longer but not impossible, and the press's other
books stay open to readers. An imported book that could not be published
on screen would make it high.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `stable-3_5_0` (OMP), press
  `publicknowledge`. The dataset has the "Web Feed Plugin" on, which
  step 4 needs. [On `main`, first apply the
  [fix](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/command-line-csv-import-empty-submission/fix.diff)
  of pkp-e2e#279; without it the tool stops at the first author with a
  PHP error.]
- A shell in the OMP directory of that install.
- A file `lt29f.csv` in that directory. It is the plugin's own
  `plugins/importexport/csv/sample.csv` with another title and a PDF that
  OMP ships:

  ```
  pressPath,authorString,title,abstract,seriesPath,year,isEditedVolume,locale,filename,doi
  publicknowledge,Author1 Surname1<author@pkp.sfu.ca>;Author2 Surname2<author2@sfu.pkp.ca>,Monograph lt29f,Abstract text,,2024,1,en,cypress/fixtures/dummy.pdf,https://doi.org/10.1111/hex.12487
  ```

Steps:

1. From the OMP directory, run
   `php tools/importExport.php CSVImportExportPlugin lt29f.csv admin`.
2. Without signing in, open the press's "Catalog"
   (`/index.php/publicknowledge/en/catalog`).
3. Press "Monograph lt29f".
4. Open the press's RSS 2.0 feed
   (`/index.php/publicknowledge/en/gateway/plugin/WebFeedGatewayPlugin/rss2`).
5. Sign in as `dbarnes`. On the Dashboard open "Published" and search for
   "Monograph lt29f".
6. Press "View" on its row, then "Title & Abstract" under "Publication".

**Expected.** Step 1 prints
`Submission: 'Monograph lt29f' successfully imported.` The catalog lists
the book, and step 3 opens its page with a "PDF" link under "Downloads".
Step 4 shows the feed with the book in it. In step 5 "Published" counts 3
and lists the book. Step 6 reads "Status: Published".

**Observed.** Step 1 prints the Expected line, and the catalog reads
"3 Titles" with "Monograph lt29f" first. Step 3 opens
`/index.php/publicknowledge/en/catalog/book/19`, which answers:

```
404 Not Found
```

Step 4 answers 500, though the feed worked before the import. The server
log (PHP 8.3) reads:

```
PHP Fatal error: Uncaught TypeError: date(): Argument #2 ($timestamp) must be of type ?int, string given in …webFeed.rss2.tpl.php:153
```

[On `main` the feed opens and lists the book.]

In step 5 "Published" counts 3 and lists the book as "Published". [On
`main` "Published" counts 2 and does not list it, but the search finds
the book, and its row reads "Published".] Step 6 reads "Status:
Unscheduled" and offers "Publish".

After "Publish", confirmed with "Publish" in "Schedule For Publication",
step 3 opens the book's page.

## Cause

`CSVImportExportPlugin::executeCLI()` (OMP,
`plugins/importexport/csv/CSVImportExportPlugin.php`) marks the
submission published and never publishes its version. A book is open to
readers only when its version is published as well. Line numbers here are
`main`'s unless marked 3.5.

The tool first calls `Repo::submission()->add()` (line 180) with an empty
submission and an empty publication. `add()` gives the submission the
status "queued" and copies it to the publication (pkp-lib,
`classes/submission/Repository.php`, lines 654 to 667). Line 186 then
sets the submission's status to `STATUS_PUBLISHED`. Nothing sets the
publication's `status` or `datePublished`, or calls
`Repo::publication()->publish()`.

Before 610b132140 the import created no publication and set only the
submission's status. That commit added the publication but kept the
status line as it was, so nothing publishes the new publication.

What each place reads decides what it shows:

- The submission's status, so the book is listed: the "Catalog", the web
  feeds, 3.5's sitemap and 3.5's "Published" view (walked), and the
  editors' "Catalog" (read in the code).
- The version's status or date, so the book is missing: its own page
  (`CatalogBookHandler::book()`, line 126), OAI-PMH and `main`'s sitemap
  (walked).
- Search leaves the book out on both (walked), for two reasons (read in
  the code). A book is queued for indexing on `PublicationPublished`,
  which the import never fires. `main`'s search also reads the version's
  status, but 3.5's reads the submission's (`MonographSearchDAO`, 3.5
  line 89). So rebuilding the search index on 3.5 would list the book,
  with a link to the 404.
- 3.5's RSS 2.0 template formats the version's publication date without
  checking that there is one (`plugins/generic/webFeed/templates/rss2.tpl`,
  3.5 lines 92 and 93), hence the 500. `main`'s template checks first.
- `main`'s "Published" view lists the "Done" stage, which a submission
  enters when a version is published.
- On 3.4 (read in the code) the book is under "Archived" in the editors'
  "Submissions", headed "Published", with its version "Unscheduled".

## Proposed fix

Publish the version through `Repo::publication()->publish()` once its
format and file are stored, and drop the line that sets the submission's
status. `publish()` sets the version's status and date, the copyright
holder and year, and the submission's status. It then fires
`PublicationPublished`, which queues the book for search. On `main` the
listener `ApplyDoneWorkflowStage` also answers that event: it records a
`MOVE_TO_DONE` decision, which moves the submission to "Done".

The "Add Entry" window of the editors' "Catalog"
(`BackendSubmissionsController::addToCatalog()`) and the scheduled task
`PublishSubmissions` publish the same way.
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/csv-import-books-stay-unpublished/fix.diff),
one file in OMP:

```diff
-use PKP\submission\PKPSubmission;
…
-            $submission->setData('status', PKPSubmission::STATUS_PUBLISHED);
…
             Repo::submissionFile()->add($submissionFile);
 
+            // Publish the version now that its format and file are in place; this publishes the submission too.
+            Repo::publication()->publish(Repo::publication()->get($publicationId));
+
```

Tried on 3.5, and on `main` together with the fix of pkp-e2e#279
([fix-with-279.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/csv-import-books-stay-unpublished/fix-with-279.diff)):
the steps give the Expected, and search and OAI-PMH include the book.
Rows naming an unknown press or language are still skipped, the press's other books keep their state, an unpublished
book stays closed to readers, and the imported authors get no email.

A row whose PDF is missing stops the tool with a PHP error, with or
without the fix. Without it, the catalog lists that half-imported book;
with it, the book stays unpublished and is not listed.

**Alternatives**

- Set the publication's `status` and `datePublished` directly, as 3.3
  does. It is as short, but leaves out what `publish()` does besides: the
  copyright holder and year, the activity log entry, the indexing for
  search and, on `main`, the move to "Done".
- Set the submission's status before `add()`, which would copy it to the
  publication. The version would still have no publication date, so
  OAI-PMH would leave it out and 3.5's RSS 2.0 feed would still fail.

**What goes with it**

- pkp-e2e#279 comes first on `main`. Both fixes remove neighbouring `use`
  lines, so `git apply` refuses the second in either order; on `main` use
  `fix-with-279.diff`, which holds both.
- From the code: the activity log entry and, on `main`, the "Done"
  decision name the first site administrator, not the username given to
  the import, unless the tool is run with `--user_name` (or `-u`).
- From the code: on `main`, `AssignDOIs::handlePublished()` gives each
  imported book a DOI when the press has DOIs on for books with a prefix,
  unless DOI creation is set to never. Publishing by hand does the same.
- Books already imported stay closed until someone presses "Publish" on
  each. We propose no migration, since an editor may since have chosen to
  keep one unpublished.
- The publication date is the day of the import, as on 3.3. The file's
  `year` is stored only as the PDF format's date. Whether it should also
  date the book is a separate product decision.
- Backport: applies as it stands to 3.5. On 3.4 the line to drop reads
  `$submission->setStatus(PKPSubmission::STATUS_PUBLISHED);`.
- Guard: the plugin has no test. We propose a PHPUnit test in OMP that
  runs `executeCLI()` on a file of its own and checks that the version is
  published and dated. It goes with the 3.5 backport as well; on `main` it
  can be one test with the one pkp-e2e#279 proposes.

Small: a two-line change in one OMP file, following a call the code
already uses, and a unit test.

## Evidence

- The steps, as a Playwright script on an install loaded from PKP's
  default test dataset:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/csv-import-books-stay-unpublished/walk.js)
  (helpers in
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/csv-import-books-stay-unpublished/lib.js)),
  run with
  `PROBE_FEATURE=issues PROBE_AGENT=walk node bin/probe.js omp shared/playwright/checks/issues/csv-import-books-stay-unpublished/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5). It runs step 1 with
  `PKP_CONFIG_FILE` set to the install's config. After step 6 it presses
  "Publish" and repeats steps 2 and 3. It also reads the other feeds,
  OAI-PMH, the sitemap and search by address, and the stored rows in the
  database. `MODE=neighbour` and `MODE=rows` are the checks around the fix;
  the script's header says what each does.
- `main` as it is: step 1 ends with exit status 255 and
  `Call to undefined method APP\author\Author::setUserGroupId()`
  (pkp-e2e#279), and the catalog lists no new book. `main`'s Observed
  comes from the same walk with that report's fix.diff applied.
- The fix, tried 2026-12-29 with
  `node bin/try-fix.js apply shared/playwright/checks/issues/csv-import-books-stay-unpublished/fix-with-279.diff omp`
  on `main`, and with fix.diff and `PKP_E2E_LINE=stable-3_5_0` in front on
  3.5, then `revert`. The steps and both checks passed on `main` and 3.5
  with the fix in. `MODE=rows` was not run on `main` without it.
- Walked 2026-12-29 on PostgreSQL, PHP 8.3, each install freshly loaded
  from pkp/datasets c8c71fe3 (2026-12-28):
  - main: OMP b02d83db0 (lib/pkp df3295ba5e).
  - stable-3_5_0: OMP 079b6c4f8 (lib/pkp 8b5600c3fc). The plugin differs
    from `main`'s by one repeated filter line.
- 3.4, by code: OMP 6647ac79c, pkp-lib 9291a7c93e. The plugin calls
  `add()` (line 181) and sets only the submission's status (line 187);
  `add()` copies "queued" to the publication (line 595); the catalog
  filters by the submission's status (`CatalogHandler`, line 87) and the
  book page refuses an unpublished version (`CatalogBookHandler`, line
  119). The editors' list is `DashboardHandler` ("Archived") and
  `workflow.tpl`. The feeds were not checked there. Of fix.diff, only the dropped
  status line fails to apply (dry run).
- 3.3, by code: OMP a7c77286c. `_processPublication()` sets the
  publication's `status` and `datePublished`, since b36b46d29
  (2024-07-19, `pkp/omp#1606`), which `3_3_0-20` holds.
- Introduced: `git blame` on the `add()` call gives 610b132140; the status
  line was reworded by 04de3da09f without a change of meaning. At its
  parent the plugin creates no publication. The same change on 3.4 is
  364be1deb (`pkp/omp#1512`).
- Other instances: no other code in the three apps' `classes`, `pages`,
  `plugins` and `api`, or in their `lib/pkp`, sets a submission to
  published by hand this way (a search for `STATUS_PUBLISHED` in a status
  setter). The Native XML import takes both statuses from the file.
- No bulk way round, by code: "Add Entry" in the editors' "Catalog"
  offers only queued and scheduled submissions (`AddEntryForm`, line 40).
- Upstream search 2026-12-29: pkp/pkp-lib by "CSVImportExportPlugin",
  "csv import omp published", "csv import monograph not published 404
  catalog" and "csv import unscheduled"; pkp/omp by
  "CSVImportExportPlugin" and "csv import"; pkp/ui-library by "csv
  import". `pkp/omp#1631` (open) changes only the pattern for author
  names.
- Not walked: rebuilding the search index on 3.5, an import run with
  `--user_name`, and an import into a press with a DOI prefix.
- MySQL not checked.
