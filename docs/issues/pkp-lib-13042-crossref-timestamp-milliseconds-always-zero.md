# The time stamp in every Crossref file and deposit ends in "000", never the real milliseconds

- **Severity** low
- **Effort** medium
- **Kind** defect
- **Affects**
  - main: OJS, OPS
  - ore: OJS (code)
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS, OPS (code)
- **Introduced** OJS: `pkp/crossref-ojs#12` for `pkp/crossref-ojs#5` · [61b5cdf](https://github.com/pkp/crossref-ojs/commit/61b5cdf4f980c5499c267f93adcdfe33fa602478) · 2022-06-14 · Erik Hanson (ewhanson); OPS: `pkp/crossref-ops#12` for the same issue · [a943c48](https://github.com/pkp/crossref-ops/commit/a943c48819b3557276016860f79e4e65b4074ea3) · 2022-06-15 · Erik Hanson (ewhanson)
- **Upstream** pkp/pkp-lib#13042 (open), this report's origin; fixed for OPS 3.4 and 3.5 only in pkp/crossref-ops#63 and pkp/crossref-ops#64 (merged), not in main
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#13042`
- **Checked** 2027-01-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

An editor of a journal or preprint server that registers DOIs with
Crossref exports the DOIs of a work, or deposits them. The file made for
Crossref carries a time stamp with room for milliseconds, which Crossref
uses to tell a newer record of a DOI from an older one. The milliseconds
are always "000", so two files made in the same second carry the same
stamp.

Crossref refuses a record whose stamp is not higher than the last one it
took for that DOI, so the stamp fails only when two files with the same
DOI are made within one second. A journal that also gives its issues DOIs
can meet this when it deposits several articles of an issue together,
because every article's file repeats the issue's DOI.

## Impact

- **Lost:** a correct status. When two files with one issue's DOI carry
  the same stamp, Crossref's rule refuses that DOI in the second, and the
  article or issue the file was for shows "Error" on the DOIs page. The issue's DOI is registered from the first file. Whether
  the article's own DOI in the second file is registered is not known,
  because no deposit was sent; Crossref's documentation shows an answer
  in which one DOI of a file is added and others are refused.
- **Who:** journals with issue DOIs turned on (off by default) that
  deposit several articles of an issue, or an article and its issue,
  together. It can happen when the server works on several deposits at
  once. By default (on 3.5 and `main`) it sends them one at a time, and then only if Crossref
  answers in under a second, which is not known. Preprint servers on 3.4
  and 3.5 already have the fix; on `main` and 3.3 they have no DOI that
  several works share.
- **Way round:** deposit the DOIs marked "Error" again.

Low: a wrong "Error" that a second deposit clears, in a setup that is not
the default, and no pkp issue found reports it. An article's DOI left
unregistered by an equal stamp would raise it.

## Steps to reproduce

Preconditions: PKP's default test dataset, OJS `main` (OPS `main` for the
second group). The export shows the stamp, so nothing needs to be sent to
Crossref.

OJS:

1. Sign in as `dbarnes`.
2. Settings › Website › "Plugins": tick "Crossref Manager Plugin".
3. Settings › Distribution › "DOIs" › "Setup": tick "Issues" under
   "Items with DOIs", enter `10.1234` as "DOI Prefix", "Save".
4. "Registration": choose "Crossref", enter "Depositor name"
   `Public Knowledge Project` and "Depositor email"
   `dbarnes@mailinator.com`, "Save".
5. Open DOIs. Under "Articles", tick submissions 1 ("The Signalling
   Theory Dividends: A Review Of The Literature And Empirical Evidence")
   and 17 ("Antimicrobial, heavy metal resistance and plasmid profile of
   coliforms isolated from nosocomial infections in a hospital in Isfahan,
   Iran") and choose Bulk Actions › "Assign DOIs", then "Assign DOIs".
   Under "Issues", do the same for "Vol. 1 No. 2 (2014)", which holds
   both articles.
6. Under "Articles", tick submission 1 alone, choose Bulk Actions ›
   "Export DOIs", then "Export DOIs". Open the downloaded file and read
   `<timestamp>` near the top.
7. Do the same with submission 17 alone.

OPS:

1. Steps 1–4 as above, without "Issues".
2. Steps 5–7 on DOIs › "Preprints" with preprints 2 ("The Facets Of Job
   Satisfaction: A Nine-Nation Comparative Study Of Construct
   Equivalence") and 17; there are no issues.

[3.5: the server must reach crossref.org, because 3.5 checks each export
against the schema there before it gives the file.]

**Expected**: the last three of the stamp's 17 digits are the
milliseconds at which the file was made, so they vary from file to file.

**Observed**: they are "000" in every file. OJS, steps 6 and 7:

```
<timestamp>20270101033323000</timestamp>
<timestamp>20270101033325000</timestamp>
```

OPS, steps 6 and 7:

```
<timestamp>20270101032939000</timestamp>
<timestamp>20270101032941000</timestamp>
```

Both OJS files also hold the DOI of "Vol. 1 No. 2 (2014)" in
`<journal_issue>`.

Control: OPS 3.5, which already has the fix, gave
`20270101034037016` and `20270101034049936` for the same steps.

## Cause

`createHeadNode()` writes the stamp with `date('YmdHisv')`. PHP's
`date()` works from a whole-second Unix time, so its `v` (milliseconds)
is always `000`; only a `DateTime` object holds the fraction. In OJS the
line is in
`plugins/generic/crossref/filter/trait/CrossrefFilterBuilder.php`
(line 37), in OPS in
`plugins/generic/crossref/filter/PreprintCrossrefXmlFilter.php`
(line 131).

`pkp/crossref-ojs#5` asked for this 17-digit form so that stamps compare
correctly with those of Crossref's own web form. Until then the plugins
sent `time()`, also whole seconds. A comment on that issue already noted
that `v` came out as "000".

Crossref answers an equal stamp with "Record not processed because
submitted version: … is less or equal to previously submitted version …"
([its documentation](https://www.crossref.org/documentation/register-maintain-records/verify-your-registration/troubleshooting-submissions/)).
`pkp/pkp-lib#3428` (2018) shows the same refusal for an issue's DOI. Its
cause was another one: a single file, with one stamp, repeated that DOI
for each article, which milliseconds would not have changed.

Where it reaches, all read in the code:

- **Every OJS file**: the article, issue and peer review filters all take
  their head from this one method, for exports and deposits alike.
- **The issue's DOI goes out several times**: `exportAndDeposit()` makes
  one file per article, and `createJournalIssueNode()` puts the DOI of a
  published issue in each. "Deposit All" (`Repository::depositAll()`)
  queues a deposit per article and then one per issue, whose file holds
  that DOI again. So one article and its issue are enough to send it
  twice, and the refused file can be the issue's own.
- **The status**: `depositXML()` sets "Error" on the DOIs of the article
  or issue it deposited when Crossref's answer counts any failure.
  Crossref judges each DOI in a file by itself: the
  [example in its documentation](https://www.crossref.org/documentation/register-maintain-records/verify-your-registration/interpret-submission-logs/)
  has one DOI added and two refused.
- **When two files fall in one second**: the built-in job runner (on by
  default) works for one web request at a time
  (`job_runner_cross_request_lock`), so each file is made after Crossref
  answered the one before. A single worker daemon does the same. Files
  are made side by side with that lock off, with more than one worker, or
  when a cron run starts before the last one ended. 3.4 has no such lock,
  so there two web requests can run deposits at the same time.

## Proposed fix

Take the time from a `DateTime` object, as the OPS plugin does on its 3.4
and 3.5 branches. In OJS `CrossrefFilterBuilder::createHeadNode()`:

```diff
-        $headNode->appendChild($node = $doc->createElementNS($deployment->getNamespace(), 'timestamp', date('YmdHisv')));
+        $headNode->appendChild($node = $doc->createElementNS($deployment->getNamespace(), 'timestamp', (new \DateTime())->format('YmdHisv')));
```

and the same in OPS `PreprintCrossrefXmlFilter::createHeadNode()`:
[fix-ojs.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/crossref-timestamp-milliseconds-always-zero/fix-ojs.diff),
[fix-ops.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/crossref-timestamp-milliseconds-always-zero/fix-ops.diff).

Tried on `main`, OJS and OPS: the steps gave stamps ending in 986 and 482
(OJS), 106 and 755 (OPS). An export of work 17 with the fix in and out
was the same file except for the stamp and the batch number, which also
holds the time.

The form and the time zone stay the same, so the new stamps follow on
from those already sent, and nothing registered needs to be sent again.

**Alternatives**

- Carbon's `now()`, which a test can hold at a fixed time. It works as
  well, but differs from what the OPS branches already have.
- A stored counter per DOI, which would rule out equal stamps entirely.
  It needs new stored data for a collision no pkp issue found reports.

**What goes with it**

- Left out: when deposits run side by side, two files can reach Crossref
  in the opposite order to their stamps. Crossref then refuses the shared
  DOI in the file that arrives second, the one with the lower stamp.
- Left out: `<doi_batch_id>`, one line above, ends in `time()`, so two
  files made in one second share it. It identifies the deposit, and
  Crossref does not order records by it.
- No other `date()` call with `v` was found in the three apps, pkp-lib
  or their bundled plugins.
- Backport: on OJS 3.5 and 3.4 the same line is in
  `filter/IssueCrossrefXmlFilter.php` (line 113). On 3.3 it is in the
  apps themselves, under `plugins/importexport/crossref/filter/`. OPS 3.5
  and 3.4 need nothing.
- Test: a unit test in each plugin, beside the ones in its `tests/`
  folder, that builds two heads a few milliseconds apart and expects 17
  digits and a higher second stamp.

Medium: one line and a test, but in two plugin repositories, which the
effort scale counts as medium.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/crossref-timestamp-milliseconds-always-zero/walk.js)
  with its `lib.js`; its header gives the commands for `main` and 3.5, and
  for its `neighbour` mode, which exports work 17 alone and keeps the file
  without its stamp and batch number, to compare with the fix in and out.
  It ran on PKP's default dataset (pkp/datasets
  [36523b59](https://github.com/pkp/datasets/commit/36523b594443677e7aefe3a99ed614927b6ad0a7),
  2026-12-31), PHP 8.3, PostgreSQL. MySQL not checked; the stamp does not
  come from the database.
- Walked on `main`: OJS 8de502dab7 (crossref-ojs ea9ce1c), OPS 824447c283
  (crossref-ops 41b061e), lib/pkp df3295ba5e.
- Walked on 3.5: OJS 1838d13871 (crossref-ojs a291742), stamps
  `20270101034554000` and `20270101034607000`; OPS 807f78b9f5
  (crossref-ops ec3d248), real milliseconds; lib/pkp 8b5600c3fc. The
  script lets the server fetch the schema from www.crossref.org and
  www.w3.org and refuses every other address.
- ore (code): ojs ca31cca61b with crossref-ojs acaa510, the same trait
  and line; `fix-ojs.diff` applies there (`patch --dry-run`).
- 3.4 (code): ojs de05379a4d with crossref-ojs 707c685,
  `filter/IssueCrossrefXmlFilter.php` line 113; ops 41b29a3db3 with
  crossref-ops 488b205, `filter/PreprintCrossrefXmlFilter.php` line 130,
  already `DateTime`.
- 3.3 (code): ojs 6cf2a862e6, `IssueCrossrefXmlFilter.inc.php` line 103;
  ops 7d64ebd691, `PreprintCrossrefXmlFilter.inc.php` line 111. The line
  came with `pkp/ojs#3430` (550cfd8bb3) and `pkp/ops#298` (e1db4cecb1).
- Introduced: in OJS the line was moved to the trait by 8e2a12d
  (2026-04-20, `pkp/pkp-lib#12509`), unchanged. OPS 3.4 and 3.5 got
  `DateTime` in 4f8a69e and b9d85d4.
- OMP has no Crossref plugin.
- Fix trial on `main`: `node bin/try-fix.js apply …/fix-ojs.diff ojs`
  (`…/fix-ops.diff ops`), the steps, the `neighbour` mode, then the
  revert and the `neighbour` mode again.
- Upstream searched 2027-01-01 on pkp/pkp-lib, pkp/ojs, pkp/ops,
  pkp/ui-library, pkp/crossref-ojs and pkp/crossref-ops.
  `pkp/pkp-lib#3515` (closed) asked for a longer stamp, not for the
  milliseconds.
- Not driven: deposits; the issue and peer review files; two exports in
  the same second.
- Unverified: how fast Crossref answers a deposit; whether any install
  has had one refused for an equal stamp.
