# From the command line, the PubMed tool's export of an issue stops with a PHP error and writes no file

- **Severity** medium
- **Effort** small
- **Kind** intention gap
- **Crash** server
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS (code; another cause: both command-line exports, articles too, still call the plugin as it was before 2017)
- **Introduced** `pkp/ojs#4169` for `pkp/pkp-lib#9066` · [3980c8d23b](https://github.com/pkp/ojs/commit/3980c8d23bc31b939c2771b3cffe38f0431fbcd4) · 2024-01-31 · Jonas Raoni Soares da Silva (jonasraoni). It repaired the command line's `articles` form and left its `issue` form failing; both had been broken since [e48d991cb6](https://github.com/pkp/ojs/commit/e48d991cb67a3cf3c73ec6846fce89c95b701c7b) (2017-03-20)
- **Upstream** none found for the issue export (2026-12-24); pkp/pkp-lib#9066 (closed) is the issue the change above was for
- **Tracked in** spec U63 [OJS13](https://github.com/pkp/e2e/blob/main/docs/specs/U63-import-export.md#ojs13)
- **Checked** 2026-12-24, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

Run from the server's command line, the PubMed tool's export of an
issue should write the PubMed file of that issue's articles, as "Export
Issues" does on the tool's page. Instead the command stops with a PHP
fatal error and writes no file, whichever issue is named.

The way round is "Export Issues" on the tool's page, or the same
command's export of articles, given the submission ID of every article
in the issue.

## Impact

- **Lost.** The export. The error is printed and the command ends with a
  failure status, so whoever runs it can tell.
- **Who.** Whoever runs the server of a journal that sends its issues to
  PubMed by command or by a scheduled script, on every run. By the code,
  no release since 3.1.0 has exported an issue from the command line.
- **Way round.** The tool's page, and on `main`, 3.5 and 3.4 (from
  3.4.0-5) also the command's `articles` form. On 3.3 that form is broken
  too. (3.4 and 3.3 by the code.)

Medium: one of the tool's two command-line exports never works, but the
failure is plain and the same file can be had another way.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS), journal
  `publicknowledge`. Its issue with ID 1, Vol. 1 No. 2 (2014), is
  published and holds articles 1 and 17.
- A shell in the OJS directory of that install.

Steps:

1. Run `php tools/importExport.php PubMedExportPlugin issue.xml publicknowledge issue 1`.
2. Sign in as `rvaca`, open Tools › "PubMed XML Export Plugin" and its
   "Export Issues" tab.
3. Tick "Vol. 1 No. 2 (2014)" and press "Export Issues".

**Expected.** Step 1 prints nothing and writes `issue.xml` with the two
articles, the same file that step 3 downloads.

**Observed.** Step 1 writes no file, ends with exit status 255 and
prints (PHP 8.3):

```
PHP Fatal error:  Uncaught TypeError: APP\section\Repository::getByIssueId(): Argument #1 ($issueId) must be of type int, APP\issue\Issue given, called in plugins/importexport/pubmed/PubMedExportPlugin.php on line 222 and defined in classes/section/Repository.php:21
```

Step 3 downloads a file with both articles. So does the command's other
form,
`php tools/importExport.php PubMedExportPlugin articles.xml publicknowledge articles 1 17`,
whose file is identical.

## Cause

`PubMedExportPlugin::executeCLI()`
(`plugins/importexport/pubmed/PubMedExportPlugin.php`, lines 307–321)
finds the issue with `Repo::issue()->getByBestId()` and passes the
`Issue` object on: `$issues = [$issue]`, then
`$this->exportIssues($issues, $journal)`. `exportIssues(array $issueIds, …)`
takes issue IDs. It hands each one to
`Repo::section()->getByIssueId(int $issueId)`, which refuses an object
with a `TypeError`. That call came with
[31d018b314](https://github.com/pkp/ojs/commit/31d018b314)
(`pkp/pkp-lib#8564`, 2024-08-07); by the code, 3.4.0-5 to 3.4.0-7 fail
on the same object with another error, "could not be converted to
string".

The `catch (Exception $e)` around the call catches neither, so the
command ends before the file is written.

The call was right while `exportIssues()` took `Issue` objects. The
plugin's rewrite in e48d991cb6 made it take IDs and left the command
line's calls as they were. The fix of `pkp/pkp-lib#9066` moved both
calls to the new parameters, but only the `articles` one got IDs. Its
3.4 twin is `pkp/ojs#4168`.

Reach (checked in the code, except where it says walked):

- Every issue fails, published or not (walked with issue 1, and with
  issue 2, unpublished and empty).
- The tool's page is not touched: `display()` passes the ticked IDs
  (walked).
- No other plugin has the mistake. The Native XML Plugin's command line
  passes on the IDs it was given, and the `exportIssues()` of the
  Crossref and DataCite plugins takes `Issue` objects by its interface,
  `IDoiRegistrationAgency`.

## Proposed fix

Pass the ID of the issue that was found, as `display()` and the
`articles` form do:
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/pubmed-command-line-issue-export-fails/fix.diff).

```diff
 // PubMedExportPlugin::executeCLI(), case 'issue'
-                    $issues = [$issue];
                     try {
-                        file_put_contents($xmlFile, $this->exportIssues($issues, $journal));
+                        file_put_contents($xmlFile, $this->exportIssues([$issue->getId()], $journal));
```

The lookup stays: it keeps the "No issue matched the specified issue
ID" answer and refuses another journal's issue. Using the found issue's
ID, not the typed argument, also keeps an issue's URL path working,
which `getByBestId()` accepts.

Tried on `main`: step 1 then prints nothing and writes `issue.xml`,
byte for byte the file step 3 downloads. The `articles` form, an issue
number the journal lacks, and the command with neither form (which
prints its usage) answer the same before and after the fix. Issue 2,
which has no articles, is then refused with "Validation errors:" and
"Could not convert selected objects.", and no file is written.

**Alternatives**

- Let `exportIssues()` take `Issue` objects again. The tool's page would
  then have to load the issues first, and `getByIssueId()` and
  `getInSections()` need the ID anyway.
- Catch `Throwable` instead of `Exception`. The command would print a
  shorter message and still write no file.

**What goes with it**

- No stored data to repair, and no API or hook change.
- 3.5 takes `fix.diff` as it stands. On 3.4 the plugin's line is changed
  by hand (its call has a third argument, `$user`), and the test has no
  place there: `stable-3_4_0` has no `plugins/importexport/pubmed/tests/`.
- 3.3 would need the 2024 repair first.
- Guard: `testCliExportsIssueById()`, in `fix.diff`, added to the
  plugin's `PubMedExportPluginTest`. It fails on today's code and passes
  with the fix.

Small: one line in one plugin on `main`, 3.5 and 3.4, with a unit test
on the first two. 3.3 is not counted.

## Evidence

- The steps, as a Playwright script on an install loaded from PKP's
  default test dataset:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/pubmed-command-line-issue-export-fails/walk.js)
  (helpers in
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/pubmed-command-line-issue-export-fails/lib.js)),
  run with
  `PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js ojs shared/playwright/checks/issues/pubmed-command-line-issue-export-fails/walk.js`.
  It runs the command from the OJS directory with `PKP_CONFIG_FILE` set
  to the install's config (the team's `config.inc.php`). The argument
  `nb` runs the Proposed fix's other cases. The fix is applied with
  `node bin/try-fix.js apply shared/playwright/checks/issues/pubmed-command-line-issue-export-fails/fix.diff ojs`
  and taken out with `revert` in place of `apply`.
- Walked 2026-12-24 on PostgreSQL and PHP 8.3, each install freshly
  loaded from pkp/datasets
  [3f59659a](https://github.com/pkp/datasets/commit/3f59659a9f23b6266aec940d8395d2bc38c042db)
  (2026-12-23), `ojs/main/pgsql` and `ojs/stable-3_5_0/pgsql`:
  - main: OJS 72ce089930 (lib/pkp 63c92db834).
  - stable-3_5_0: OJS f773b2bdae (lib/pkp f8d3de8bd3): the same error
    (from line 222 of the plugin), exit status and downloaded articles.
- 3.4, by code: OJS `stable-3_4_0` at e6d9c737b2, pkp-lib 02ad930c96.
  `executeCLI()` passes `[$issue]` to `exportIssues()` (lines 255–257),
  whose `getByIssueId(int $issueId)` is typed as on `main`.
- 3.3, by code: OJS `stable-3_3_0` at 57a4f64f2a, pkp-lib d37257454f.
  `executeCLI()` calls `exportIssues($journal, $issues, $xmlFile)` (line
  227) on a method declared `exportIssues($issueIds, $context, $user)`,
  so it ends in a PHP error. Its `articles` form calls
  `exportArticles()`, which the plugin does not have.
- Introduced: `git log -S 'exportIssues($issues, $journal'` on the
  plugin gives 3980c8d23b; blame on `main` stops at
  [1e556c9455](https://github.com/pkp/ojs/commit/1e556c9455)
  (2025-06-24), which only dropped the call's `$user`. The releases were
  read by tag, 3.0.0 to 3.5.0-7: the call and `exportIssues()` last
  agree in 3.0.2. None was run.
- Upstream search terms, in pkp/pkp-lib, pkp/ojs and pkp/ui-library:
  pubmed command line, pubmed export issue TypeError, "Export Issues"
  pubmed, importExport.php issue, `PubMedExportPlugin`, `executeCLI`,
  `getByIssueId`.
- Not driven: an issue named by its URL path. MySQL not
  checked; nothing here depends on the database.
