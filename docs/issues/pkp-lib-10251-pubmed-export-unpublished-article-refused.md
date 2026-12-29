# PubMed export lists unpublished articles, and ticking one makes the whole export fail

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Crash** server
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS (code)
- **Introduced** for `pkp/pkp-lib#2101`, pushed without a pull request · [e48d991cb6](https://github.com/pkp/ojs/commit/e48d991cb67a3cf3c73ec6846fce89c95b701c7b) · 2017-03-20 · Alec Smecher (asmecher)
- **Upstream** pkp/pkp-lib#10251 (open), this report's origin; no pull request names it. pkp/pkp-lib#8791 (closed without a fix), an earlier report of the same failed export
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#10251`
- **Checked** 2026-12-29, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

The "PubMed XML Export Plugin" lets a journal manager or editor tick any
submission on its "Export Articles" tab, unpublished ones included.
PubMed's format requires a publication date, which an unpublished article
usually lacks. One such article in the selection makes the whole export
fail on the server: no file downloads, and a page of "Validation errors:"
appears instead. "Select All" therefore fails on any journal with work
in progress.

Neither the list nor the errors say which articles are unpublished. The
way round is to look up the published articles on the dashboard and tick
only those, or to export whole published issues on the "Export Issues"
tab.

An unpublished article whose issue has a date is not refused: the file
gives it to PubMed as published, and the manager gets no sign.

## Impact

- **Lost.** Every such export fails, and the manager has to work out
  which articles to untick. No stored data is harmed. In the silent case,
  a file sent to PubMed announces an article nobody can read yet.
- **Who.** Managers and editors of journals that send their articles to
  PubMed. The silent case needs an unpublished article that is already
  assigned to a published issue, or scheduled in a coming issue whose
  "Date Published" is filled in ahead. It also needs every other ticked
  article to have a date, or the export is refused.
- **Way round.** A row shows only the title and "View". The dashboard's
  "Published" view lists the published articles, to tick one by one on
  the tool's list, which is slow on a large journal. Exporting published
  issues needs no such search.

The team has looked at the refusal before. In March 2023 a dev call
decided to keep showing the validation error rather than leave unpublished
articles out of the list (`pkp/pkp-lib#8791`). The question is open again
because a team member filed it as a bug in July 2024 (`pkp/pkp-lib#10251`),
where two team members lean to hiding them.

Medium: the refusal is plain and the same file can be had another way.
The silent case is worse for each article it meets, but it needs an
unpublished article ticked and dated by its issue, and a person sends the
file, so it reaches few. It would be high if the tool sent its files to
PubMed itself.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS), journal `publicknowledge`.
  Of its 20 submissions, two are published: 1 "The Signalling Theory
  Dividends" and 17 "Antimicrobial, heavy metal resistance and plasmid
  profile of coliforms …".

Steps:

1. Sign in as `dbarnes`.
2. Open Tools, then "PubMed XML Export Plugin", and its "Export Articles"
   tab.
3. Press "Select All".
4. Press "Export Articles".
5. Open the tool's "Export Articles" tab again. Tick only submission 17
   and submission 9, "Hansen & Pinto: Reason Reclaimed", which is in
   Production, and press "Export Articles".

**Expected.** The tab offers only articles PubMed's format can take, the
published ones. Step 4 downloads a file with articles 1 and 17.

**Observed.** The tab lists all 20 submissions, and step 3 ticks them
all. Step 4 downloads nothing and leaves the tool for a page headed
"Validation errors:", which repeats this line 18 times, once per
unpublished article:

```
Element Journal content does not follow the DTD, expecting (PublisherName , JournalTitle , Issn , Volume? , Issue? , PubDate), got (PublisherName JournalTitle Issn)
```

Under it, "Invalid XML:" prints the whole refused file. Step 5 ends on
the same page, with the line once. The server log gains, each time
(PHP 8.3):

```
PHP Fatal error:  Uncaught Exception: Could not convert selected objects. in lib/pkp/classes/plugins/ImportExportPlugin.php:249
```

With only 1 and 17 ticked, the file downloads.

## Cause

`PubMedExportPlugin::display()`
(`plugins/importexport/pubmed/PubMedExportPlugin.php`, line 98) builds the
list with `'getParams' => new \stdClass()`, so the list asks
`GET /api/v1/submissions` for every submission of the journal, whatever
its status. Nothing later in the plugin asks whether an article is
published.

`ArticlePubMedXmlFilter::createJournalNode()` (lines 255–259) writes
`PubDate` from the publication's date, or else from its issue's, and
leaves the element out when neither has one. PubMed's DTD requires
`PubDate`, so the check refuses the file, and the file holds every
ticked article.

The list was published-only before: until e48d991cb6 rewrote the plugin
for OJS 3, it came from
`PublishedArticleDAO::getPublishedArticleIdsByJournal()`. The rewrite
replaced it with the general list of submissions and added the DTD check.

Reach:

- **"Export Issues"** has the same gap (walked). `exportIssues()` takes
  the articles from `Repo::submission()->getInSections()`, which returns
  scheduled articles as well as published ones. A published issue ticked
  together with an unpublished one is refused with the same error when
  the unpublished issue has no "Date Published" and holds a scheduled
  article without a date of its own.
- **An unpublished article whose issue has a date** is not refused
  (walked, on both tabs). The file gives the issue's "Date Published" as
  the article's own electronic publication date.
- **The command line's** `articles` form exports the IDs it is given, with
  the same two results (code).
- The Native XML Plugin and the ONIX 3.0 plugin on a press use the same
  unfiltered list. The Native XML Plugin is meant to export unpublished
  work too, and is not part of this fault; the ONIX list was not
  examined.
- The fatal error behind the page is how the tool ends every refused
  export: `displayXMLValidationErrors()` throws after printing, and
  `display()` does not catch it. The fix below leaves that alone.

## Proposed fix

A proposal: export published articles only, on both tabs
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/pubmed-export-unpublished-article-refused/fix.diff)).

```diff
 // PubMedExportPlugin::display()
-                        'getParams' => new \stdClass(),
+                        // PubMed requires a publication date, so only offer published articles
+                        'getParams' => ['status' => [Submission::STATUS_PUBLISHED]],
 // PubMedExportPlugin::exportIssues()
-                $input = array_merge($input, $submissionsInSections[$section->getId()]['articles']);
+                // An unpublished issue also holds articles that are only scheduled
+                $input = array_merge($input, array_filter(
+                    $submissionsInSections[$section->getId()]['articles'] ?? [],
+                    fn (Submission $submission) => $submission->getData('status') === Submission::STATUS_PUBLISHED
+                ));
```

(`fix.diff` also adds the `use` line for `Submission`.)

It reverses the 2023 decision (Impact), so the team should confirm it
first. The rule stays in the plugin, because the shared list also serves
the Native XML Plugin.

**Which version counts as published.** On `main` a submission's status is
"published" only once a Version of Record is published. So an article
published only as an Author's Original or a "Published Manuscript Under
Review" is no longer offered, though it exports today. This is the rule
"Export Issues" already follows, and the default of the plugins built on
`PubObjectsExportPlugin` (`getExportableVersionStages()`). If PubMed should
get those versions too, the list takes
`'currentPublicationStatus' => [Publication::STATUS_PUBLISHED]` instead, and
`getInSections()` would need the same change: the team's choice.

**The `?? []`** closes a crash on the same line. `getByIssueId()` picks an
issue's sections by the publication's status, and `getInSections()` its
articles by the submission's. When a section's only article in the issue
is published as a "Published Manuscript Under Review", the section has no
entry, and today "Export Issues" fails on that published issue with
`array_merge(): Argument #2 must be of type array, null given` (walked on
`main`).

Tried on `main`:

- The "Export Articles" tab lists articles 1 and 17 only, and steps 3 and
  4 download a file with both.
- On "Export Issues", the selection that was refused downloads the
  published articles, one of them published ahead of its issue. The
  article that was only scheduled is left out.
- The published issue with the "Published Manuscript Under Review" exports
  its two Versions of Record.
- The Native XML Plugin's list of 20, the file of articles 1 and 17, and
  the file of the published issue are the same with and without the fix.

**Alternatives**

- Write a stand-in date (submission or current date): PubMed would
  receive a false publication date.
- Skip the DTD check: the file downloads but does not meet PubMed's
  format.
- Hide unpublished issues on "Export Issues" instead of filtering their
  articles: this would also lose articles already published in an issue
  that is not.
- Keep the list and name the unpublished articles in the error: "Select
  All" would still fail.

**What goes with it**

- No API or hook change.
- An unpublished issue with no published article, ticked alone, still
  ends on "Validation errors:", as an empty issue does today.
- The command line's `articles` form is not changed: it still refuses an
  unpublished article, or writes it with its issue's date. Its `issue`
  form fails for another reason, reported in
  [U63 OJS13](https://github.com/pkp/e2e/blob/main/docs/issues/U63-OJS13-command-line-pubmed-issue-export-fails.md).
- The list's heading stays "Articles". `pkp/pkp-lib#10251` suggests a
  "Published articles" label, which would need a new text.
- Backport (not tried): `fix.diff` applies to 3.5 as it stands. On 3.4 the
  `use` line goes in by hand and the rest applies. 3.3 needs both changes
  written in its older code. On these versions any published version
  makes the submission's status "published".
- Guard: the e2e scenario "PubMed: an article with no publication date"
  (spec U63, scenario 13) expects today's refusal and changes with the
  fix.

Small: two places in one plugin file, using a filter the API already has,
and one e2e scenario to change.

## Evidence

- The steps, as a Playwright script on an install loaded from PKP's
  default test dataset:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/pubmed-export-unpublished-article-refused/walk.js)
  (helpers in
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/pubmed-export-unpublished-article-refused/lib.js)),
  run with
  `PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js ojs shared/playwright/checks/issues/pubmed-export-unpublished-article-refused/walk.js`.
  The argument `issues` walks the Reach's "Export Issues" and
  issue-date cases, creating an issue "Vol. 29 No. 7 (2027)" on screen
  with "Date Published" left empty; `stage` publishes submission 19, alone
  in its section, as a "Published Manuscript Under Review" (`main` only);
  `nb` reads what the fix must leave alone, and the dashboard's
  "Published" view. The
  fix is applied with
  `node bin/try-fix.js apply shared/playwright/checks/issues/pubmed-export-unpublished-article-refused/fix.diff ojs`
  and taken out with `revert` in place of `apply`.
- Walked 2026-12-29 on PostgreSQL and PHP 8.3, each install freshly
  loaded from pkp/datasets
  [c8c71fe3](https://github.com/pkp/datasets/commit/c8c71fe32739945acb7d38aecbcd4b896f17ce67)
  (2026-12-28), `ojs/main/pgsql` and `ojs/stable-3_5_0/pgsql`:
  - main: OJS 8d2302c8f6 (lib/pkp df3295ba5e).
  - stable-3_5_0: OJS 1838d13871 (lib/pkp 8b5600c3fc): the steps and the
    `issues` cases with the same results (3.5 has no "Publish
    Immediately" choice, so that article was left out).
- The refused request answers 200 when the page is long, as in steps 4
  and 5, and 500 when it is short (submission 9 ticked alone). The fatal
  error is in the log both times.
- 3.4, by code: OJS `stable-3_4_0` at de05379a4d, pkp-lib 9291a7c93e.
  `display()` has the same empty `getParams` (line 94), and the filter
  leaves out `PubDate` the same way (lines 219–223).
- 3.3, by code: OJS `stable-3_3_0` at 6cf2a862e6, pkp-lib 5dcf8d6e51. The
  same in `PubMedExportPlugin.inc.php`, `display()`, and
  `ArticlePubMedXmlFilter.inc.php` (lines 209–214).
- Introduced: blame on the `getParams` line stops at
  [665ed1f925](https://github.com/pkp/ojs/commit/665ed1f9258) (2021) and
  [6f2792e77b](https://github.com/pkp/ojs/commit/6f2792e77b9) (2022).
  `git log -S SubmissionsListPanel` on the plugin leads back through
  8420969872, bad2d0d879 and 9a77afc6e2, which each swapped one
  unfiltered list for another, to e48d991cb6. That commit's list came from
  pkp-lib's `ExportableSubmissionsListGridHandler`, which asked for declined,
  published and queued submissions. Read in the code; no old release was
  run.
- Upstream search terms, in pkp/pkp-lib, pkp/ojs and pkp/ui-library:
  pubmed, pubmed unpublished, pubmed export published, pubmed PubDate,
  pubmed validation errors, pubmed DTD, export plugin list unpublished
  submissions, `PubMedExportPlugin`, `ArticlePubMedXmlFilter`.
- Not driven: the command line with an unpublished article, and a backport
  of the fix. MySQL not checked; nothing here depends on the database.
