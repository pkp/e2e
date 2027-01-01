# A preprint with a URL Path: its HTML and other non-PDF galleys answer "404 Not Found", old ID links misdirect

- **Severity** high
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OPS
  - 3.5: OPS
  - 3.4: OPS (code)
  - 3.3: OPS (code)
- **Introduced** `pkp/pkp-lib#5430` · [c38bc57418](https://github.com/pkp/ops/commit/c38bc5741808db7118b4e68db1d6e549d2190ac5) · 2020-02-13 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#5575, pkp/pkp-lib#5954 and pkp/pkp-lib#7138 (closed, each fixed in OJS only; the fixes never reached OPS)
- **Tracked in** spec U13 [OPS2](https://github.com/pkp/e2e/blob/main/docs/specs/U13-article-landing-page-and-reading.md#ops2), [OPS3](https://github.com/pkp/e2e/blob/main/docs/specs/U13-article-landing-page-and-reading.md#ops3); spec U20 [OPS1](https://github.com/pkp/e2e/blob/main/docs/specs/U20-search-engine-metadata-and-analytics.md#ops1)
- **Checked** 2027-01-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

Update 2027-01-01: walked again on `main` and 3.5. Corrected: only the
current version's galley links fail, and what a version's ID address
opens. Added: the sitemap, registered DOIs, step 11, and one more line in
the fix.

## Summary

Once a preprint has a URL Path, a reader who presses the link of an
HTML galley on its page, or of any other galley that downloads rather
than opening in a viewer page, gets "404 Not Found" instead of the file.
The addresses of its HTML galleys that the server hands to search engines
end the same way. A PDF still opens in the PDF viewer, and its "Download"
works. On an older version's page every galley link works.

The URL Path also breaks the preprint's older addresses, the ones with
its ID in them. An address made of the preprint's ID and a version's,
such as a citation of version 1.0, answers "404 Not Found". When the
version's ID happens to equal the ID of one of the preprint's galleys, it
can open that galley or the current version's page instead, and nothing
says so: a reader of the citation of 1.0 then reads 2.0. An address made of
the preprint's ID and a galley's opens the preprint's page, not the
galley.

A URL Path on a galley breaks that galley's ID in the same way, whether or
not the preprint has a URL Path: a link to the galley shared before
answers "404 Not Found" or opens the preprint's page.

All of this comes from the one place that forwards these addresses. The
same faults were fixed there for journals, and the fix is a copy of a few
lines.

## Impact

- **Lost.** Every download of those galleys from the current version's
  page, and older links to a version or a galley, such as bookmarks and
  citations. A DOI registered with Crossref before the URL Path was set is
  such a link: it ends on "404 Not Found", or on a galley or another
  version when the IDs coincide (the registered address was read in the
  code; the address itself was opened). Saving the URL Path does not mark
  the DOI for a new deposit (code). Nobody on the server is told of any
  of this.
- **Who.** Anyone, signed in or not, who opens a preprint whose current
  version has a URL Path and a galley that no viewer plugin displays:
  an HTML file, a data set, a Word file; also a PDF when the "PDF.JS PDF
  Viewer" plugin is off. And anyone following an ID address made before a
  URL Path was set. "URL Path" is an optional field, empty until someone
  fills it in; how many servers use it is not known.
- **Way round.** None for readers. The server's manager or moderator can
  clear "URL Path" on the preprint, and on each galley that has one; the
  links above then work again. Links shared with the URL Path in them then
  answer "404 Not Found", unless another version of the preprint still has
  that URL Path.

High: readers cannot download a published file and cannot get round it,
on every server that uses URL Paths for preprints with non-PDF galleys;
and an older link can show another version silently. It would be critical if most servers set URL Paths.

## Steps to reproduce

Preconditions:
- PKP's default test dataset for OPS `main`, freshly loaded. Submission
  3, "Computer Skill Requirements for New and Existing Teachers:
  Implications for Policy and Practice", is posted in two versions,
  "Author's Original 1.0" (version ID 3, galley "PDF" ID 3) and "Author's
  Original 2.0" (version ID 4, galley "PDF" ID 4). It has no URL Path.
- Steps 2 to 5 add what the dataset lacks: a URL Path on the preprint and
  on its "PDF" galley, and a galley that is not a PDF (the dataset's
  galleys are all PDFs).

1. Sign in as `dbarnes` (Preprint Server manager).
2. Open submission 3's workflow,
   `/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=3`.
   It opens on "Author's Original 2.0".
3. Under "Preprint", open "Preprint entry", type `u13ir2-path` in "URL
   Path" and press "Save".
4. Open "Galleys". On "PDF", choose "More Actions" › "Edit", type
   `u13ir2-pdf` in "URL Path" and press "Save".
5. Press "Add galley", type `HTML` in "Galley Label" and press "Save".
   In the upload window choose "Preprint Text", upload an HTML file,
   then press "Continue", "Continue" and "Complete".
6. Sign out. Open `/index.php/publicknowledge/preprint/view/3`, the
   preprint's ID address. The browser lands on
   `…/en/preprint/view/u13ir2-path`, the preprint's page, as expected.
7. Press the galley link "HTML" (`…/en/preprint/view/u13ir2-path/21`).
8. Open `/index.php/publicknowledge/preprint/view/3/version/3`, the ID
   address of "Author's Original 1.0".
9. Open `/index.php/publicknowledge/preprint/view/3/4`, the ID address
   of the "PDF" galley.
10. Open `/index.php/publicknowledge/preprint/view/u13ir2-path/4`, the
    "PDF" galley's ID after the preprint's URL Path.
11. Open `/index.php/publicknowledge/preprint/view/3/version/4`, the ID
    address of "Author's Original 2.0".

**Expected:** step 7 downloads the HTML file. Step 8 lands on
`…/en/preprint/view/u13ir2-path/version/3`, "Author's Original 1.0" under
"This is an outdated version …". Steps 9 and 10 land on
`…/en/preprint/view/u13ir2-path/u13ir2-pdf`, the PDF reader. Step 11
lands on `…/en/preprint/view/u13ir2-path/version/4`, the preprint's page.

**Observed:**

- Step 7 downloads nothing; the browser lands on "404 Not Found":
  ```
  302 …/en/preprint/view/u13ir2-path/21
  302 …/en/preprint/download/3/21
  404 …/en/preprint/download/u13ir2-path
  ```
- Step 8 is forwarded to `…/en/preprint/view/u13ir2-path/3` and from
  there to `…/en/preprint/view/u13ir2-path`: the page of "Author's
  Original 2.0", with no outdated-version notice.
- Step 9 lands on `…/en/preprint/view/u13ir2-path`, the preprint's page,
  not the PDF reader.
- Step 10 answers "404 Not Found" at
  `…/en/preprint/view/u13ir2-path/4`.
- Step 11 is forwarded to the same address,
  `…/en/preprint/view/u13ir2-path/4`, and answers "404 Not Found". (In
  step 8 the version's ID, 3, is also the ID of 1.0's galley.)

The "PDF" link on the page (`…/view/u13ir2-path/u13ir2-pdf`) opens the
PDF reader, and its "Download"
(`…/en/preprint/download/u13ir2-path/u13ir2-pdf/4`) downloads the PDF.
A preprint with no URL Path downloads its HTML galley. On a journal (OJS, the same dataset), submission 1 already has the URL
Path `mwandenga-signalling-theory`, and
`/index.php/publicknowledge/article/view/1/1` lands on
`…/en/article/view/mwandenga-signalling-theory/1`, the PDF reader.

## Cause

`PreprintHandler::initialize()` (ops `pages/preprint/PreprintHandler.php`)
handles every `preprint/view` and `preprint/download` address. It is
OPS's copy of OJS's `ArticleHandler::initialize()`, and three fixes OJS
made to the same address forwarding never reached it.

1. **The rest of the address is overwritten (lines 109–113).** When the
   address's first part is not the preprint's current URL Path, the
   handler forwards to `$newArgs = $args; $newArgs[0] = $currentUrlPath;`.
   `$args` has already had the ID shifted off (line 92), so
   `$newArgs[0]` is the *next* part, the galley or `version`, and the
   URL Path replaces it. `…/view/3/4` becomes `…/view/u13ir2-path`, and
   `…/view/3/version/3` becomes `…/view/u13ir2-path/3`.

   That address reads the version's ID as a galley's. Versions and
   galleys are numbered separately, so the two can be equal by chance.
   Lines 142–163 then decide, and a galley with a URL Path of its own
   never matches by its ID:
   - a galley of the current version: it opens, or answers 404 through
     point 2 when no reader takes it;
   - a galley of an older version, as in step 8: the handler forwards to
     the preprint's page;
   - no galley of the preprint: 404.

   OJS fixed this line for `pkp/pkp-lib#5954` (pkp/ojs
   [a412c7f2c1](https://github.com/pkp/ojs/commit/a412c7f2c1ad4a4480b9e34563e78e50a840093a),
   2020-06-02, now `[$currentUrlPath, ...$args]`).
2. **The galley links of the current version are sent to an ID address
   (lines 351–354), and so reach point 1.**
   `PreprintHandler::view()` first sends a remote galley to its address
   (lines 311–313). It then hands a galley to
   the `PreprintHandler::view::galley` hook, where a reader plugin may
   take it: "PDF.JS PDF Viewer" takes a PDF. Any galley that serves an
   uploaded file and that no reader plugin takes (an HTML file, any
   non-PDF file; a PDF too when that plugin is off) is, on the current
   version, sent to `download` with `$preprint->getId()` rather than
   `getBestId()`. So once the preprint has a URL Path,
   `…/download/3/21` is forwarded to `…/download/u13ir2-path`, which has
   no galley: 404. OJS fixed this for `pkp/pkp-lib#5575`
   (`pkp/ojs#2657`, 2020-03-02).
   The PDF viewer's own "Download" is built with `getBestId()`
   (`PdfJsViewerPlugin.php` line 118), so it needs no forwarding.
3. **No forwarding from a galley's ID (lines 144–149).** The galley is
   looked up by `getBestGalleyId()` alone, which is its URL Path once
   one is set, so its ID matches nothing and the handler answers 404.
   The loop that follows, for galleys of older versions (lines 153–163),
   compares the same way.
   OJS added the
   `elseif (ctype_digit($galleyId) && $galley->getId() == $galleyId)`
   redirect for `pkp/pkp-lib#7138` (pkp/ojs
   [e6cee7d19d](https://github.com/pkp/ojs/commit/e6cee7d19d6c902415ac335acdeef7e098caf3b0),
   2021-07-14).

The line in point 1 took its present shape in
[c38bc57418](https://github.com/pkp/ops/commit/c38bc5741808db7118b4e68db1d6e549d2190ac5)
(`pkp/pkp-lib#5430`, splitting the URL Path from the publisher ID). That
change made an ID address forward to the URL Path, and kept the
`$newArgs[0]` replacement OPS had copied from OJS's versioning work. It
also brought point 3: it replaced `ArticleGalleyDAO::getByBestGalleyId()`,
which fell back to the galley's ID, with the loops over
`getBestGalleyId()`.

Reach:

- An older version's galley links already use `getBestId()` (`view()`
  lines 343–349), and its HTML link downloads the file (walked).
- The Google Scholar tag `citation_fulltext_html_url`
  (`GoogleScholarPlugin.php` line 211) names `…/view/{URL Path}/{galley}`,
  the address of step 7, and ends on the same 404 (walked; U20 OPS1).
- The sitemap lists the same address for each uploaded file but a PDF
  (`SitemapHandler::_addSubmissionUrls()` line 91), and it ends on the
  same 404 (walked). The sitemap lists galleys on `main` and 3.5 only,
  since `pkp/pkp-lib#13789` (2026-11-19). Its PDF entries give the file.
- The OAI-PMH Dublin Core record names the same address as a
  `dc:relation` (`Dc11SchemaPreprintAdapter.php` line 159; code).
- A download ID address kept from before the URL Path was set, such as
  the PDF reader's "Download" address `…/download/3/4/4`, is forwarded
  with the galley replaced, to `…/download/u13ir2-path/4`, and answered
  404 (walked).
- A version's DOI: the Crossref plugin registers
  `…/view/{URL Path, or the ID without one}/version/{version ID}`
  (`PreprintCrossrefXmlFilter.php` line 220). A DOI registered before the
  URL Path was set leads to the addresses of steps 8 and 11 until it is
  deposited again (the deposit read in the code, the addresses walked; a
  preprint with one version too). `Publication\Repository::edit()`, which
  saves the URL Path, does not mark the DOI stale, so the DOIs page does
  not ask for a new deposit (code).
- OJS and OMP: OJS's `ArticleHandler` carries all three fixes (code;
  the control walk shows the first). OMP's `CatalogBookHandler::book()`
  (lines 130–137) forwards an outdated URL Path only, never an ID
  address, so it has no such surface.

## Proposed fix

Recommended: port OJS's three fixes into `PreprintHandler`, and let its
loop over older versions' galleys compare the ID too
(`pages/preprint/PreprintHandler.php`;
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/ops-number-address-url-path/fix.diff)):

```php
// initialize(), lines 109–113: keep the rest of the address
if ($currentUrlPath && $currentUrlPath != $urlPath) {
    $request->redirect(null, $request->getRequestedPage(), $request->getRequestedOp(), [$currentUrlPath, ...$args]);
}

// initialize(), the galley foreach: forward a galley's ID to its URL Path
foreach ($galleys as $galley) {
    if ($galley->getBestGalleyId() == $galleyId) {
        $this->galley = $galley;
        break;

        // In some cases, a URL to a galley may use the ID when it should use
        // the urlPath. Redirect to the galley's correct URL.
    } elseif (ctype_digit((string) $galleyId) && $galley->getId() == $galleyId) {
        $redirectArgs = $subPath === 'version'
            ? [$submission->getBestId(), 'version', $this->publication->getId(), $galley->getBestGalleyId()]
            : [$submission->getBestId(), $galley->getBestGalleyId()];
        $request->redirect(null, $request->getRequestedPage(), $request->getRequestedOp(), [...$redirectArgs, ...$args]);
    }
}

// initialize(), the loop over older versions' galleys: match a galley's ID too
if ($galley->getBestGalleyId() == $galleyId || $galley->getId() == $galleyId) {

// view(), lines 351–354: send a download to the preprint's URL Path
$redirectArgs = [
    $preprint->getBestId(),
    $this->galley->getBestGalleyId()
];
```

Tried on `main`:

- The Steps' Expected held. The sitemap's entry, the
  `citation_fulltext_html_url` address and the download address kept from
  before the URL Path each gave the file.
- Every version's ID address opened that version's page, an older one's
  under its "outdated version" notice, also where the ID equals a
  galley's.
- A shared link to a galley by its ID kept opening the preprint's page
  once a later version was posted (`…/view/3/4`; the same ID after the URL
  Path answered 404 before the fix). Without the change to the loop, the
  first of these would answer 404.
- These behaved the same before and after the fix: another preprint's
  galley ID after this URL Path (404), the galley links on an older
  version's page, and three addresses of a preprint without a URL Path:
  its HTML link, its version's ID address and its galley's ID address.
- Two addresses that name nothing real changed: `…/view/3/nosuchgalley`
  opened the preprint's page and now answers 404, as on a journal; and a
  version's address followed by the ID of another version's galley that has
  a URL Path answered 404 and now opens the preprint's page, as it already
  did for a galley without one.

The fix follows its OJS twin line for line, with two differences. The
galley redirect keeps a `version/{id}` part and a trailing file ID
([pkp-e2e's OJS14 report](https://github.com/pkp/e2e/blob/main/docs/issues/U13-OJS14-older-version-galley-id-link-opens-current.md)
asks the same of OJS). And the loop over older versions' galleys compares
the ID, which OJS's loop does not.

Left out, a fault of its own: a *download* address of an older version's
galley, such as `…/download/3/3`, answers 404 with or without a URL Path
and with or without this fix. The loop forwards it to the preprint's
address but keeps the `download` page (line 158), and
`…/download/3` names no file. Google Scholar and the sitemap hand out
such addresses for PDFs while their version is the current one. OJS's
loop has the same line (186; code). The fix for it is another decision:
forward to the preprint's page, or serve the older version's file.

**Alternatives:**

- Changing only `view()` (point 2) fixes the download links but leaves
  every older ID address broken.
- Moving the forwarding into a shared pkp-lib class for both apps is the
  lasting cure for copies that drift apart, but it is a refactor of two
  handlers that differ elsewhere (issues, preview rules), too much for a
  bug fix.

**What goes with it:**

- No stored data changes; only redirects. A DOI registered with an ID
  address works again without a new deposit.
- A backport applies as written to 3.5 and 3.4. 3.3 has the same lines
  in `PreprintHandler.inc.php` but supports PHP 7.3, which lacks `...`
  in array literals: use `array_merge()` there, as OJS 3.3 does.
- The guard: an e2e scenario in U13: a preprint with a URL Path, its
  non-PDF galley link, and its ID addresses with a galley and a version
  part, before and after a later version is posted; and one in U20: the
  address the HTML tag and the sitemap name gives the file.

Small: one handler, about ten lines, most of them already in OJS's
twin; no data repair, and nothing another screen relies on changes.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/ops-number-address-url-path/walk.js),
  on an install freshly loaded from the default dataset:
  `PART=steps PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/ops-number-address-url-path/walk.js`.
  `PART=steps` takes the Steps on OPS, with the PDF reader's "Download",
  the tag's, the sitemap's and the kept download address, and the OJS
  control. Then, on the same install and OPS alone, `PART=ids` makes
  versions whose IDs equal a current galley's, an older galley's and none;
  `PART=older` posts a third version, presses "HTML" on both pages, clears
  and restores "URL Path", turns the PDF viewer plugin off, and
  gives a preprint with one version a URL Path and clears it; and
  `PART=read` opens every address again without changing anything.
- The fix was tried with `node bin/try-fix.js apply …/fix.diff ops`, the
  parts `read` and, on a fresh install, `steps`, then `revert`. `read` ran
  on the same state without the fix first.
- Walked on `main` and `stable-3_5_0` (OJS and OPS), PostgreSQL;
  nothing here depends on the database. Datasets: pkp/datasets at 36523b5
  (2026-12-31).
- With the PDF viewer plugin off, the current version's "PDF" link
  answered 404 on the preprint with a URL Path and downloaded on one
  without (both branches).
- Tips: OPS `main` 824447c283 (lib/pkp df3295ba5e), OJS `main`
  8de502dab7 (lib/pkp df3295ba5e); OPS `stable-3_5_0` 807f78b9f5
  (lib/pkp 8b5600c3fc), OJS `stable-3_5_0` 1838d13871; OPS
  `stable-3_4_0` 41b29a3db3; OPS `stable-3_3_0` 7d64ebd691.
- Code reads: `PreprintHandler::initialize()` and `view()` on each
  line. 3.5 and 3.4 (`PreprintHandler.php`) and 3.3
  (`PreprintHandler.inc.php`) have the `$newArgs[0] = $currentUrlPath`
  replacement, no galley-ID redirect and the `getId()` download
  redirect. `SitemapHandler` on 3.4 and 3.3 lists preprints' pages and no
  galleys. OJS's `ArticleHandler` on `main` for the three fixes; OMP's
  `CatalogBookHandler::book()` for the absence of forwarding from an ID.
  `fix.diff` applies to 3.5 and 3.4 (dry run).
- Introduced: `git log -S'$newArgs[0] = $currentUrlPath'` in ops points
  at c38bc57418, which has no PR on GitHub (commit author named). The
  replacement pattern itself came from OJS's versioning prototype
  (`pkp/pkp-lib#2072`, pkp/ojs 88aba9a0cb, 2019-06-26), and every OPS
  release contains c38bc57418 (first tag `3_2_0-1`), hence "defect".
  OJS's own copy of that change (pkp/ojs 1ce90f959d, `pkp/ojs#2626`)
  was corrected by a412c7f2c1.
- Upstream search 2026-10-01, pkp/pkp-lib, pkp/ops and pkp/ui-library,
  by "preprint url path redirect", "galley 404", "urlPath",
  "PreprintHandler": `pkp/pkp-lib#5575` (OJS's download redirect; a
  maintainer asked in it whether it had been ported to OPS, unanswered),
  `#5954` and `#7138` are the OJS fixes named in the Cause.
  `pkp/pkp-lib#7234` (OPS 3.3, closed without a fix) is not this fault.
  It reports `…/download/2653/4636` forwarded to `…/download/2653`, 404,
  on a preprint with two versions: the chain of the fault left out above,
  `…/download/3/3` to `…/download/3` (walked, before any URL Path was
  set). The thread guessed a deleted galley and did not check; a deleted
  galley's address answers 404 without being forwarded (code).
  Searched again 2027-01-01, also by "sitemap" and
  "citation_fulltext_html_url": no issue about this fault.
  `pkp/pkp-lib#13789` added the galleys to the sitemap.
- Not driven: a Crossref deposit and the OAI-PMH record (code, Cause);
  OJS's download address of an older version's galley (code); OMP
  (no surface); 3.4 and 3.3.
