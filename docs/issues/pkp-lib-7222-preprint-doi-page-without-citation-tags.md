# A preprint's Crossref DOI leads to a page without the tags search engines read

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Affects**
  - main: OPS, OJS (with "DOI Versioning" "Yes")
  - 3.5: OPS
  - 3.4: OPS (code)
  - 3.3: OPS (code)
- **Introduced** OPS: `pkp/googleScholar#1` for `pkp/pkp-lib#5654` · [6559d079](https://github.com/pkp/googleScholar/commit/6559d079805d77b1756435f7338765ba2e384b12) · 2020-03-23 (merged 2020-03-27) · Antti-Jussi Nygård (ajnyga). OJS: `pkp/crossref-ojs#81` for `pkp/pkp-lib#11590` · [6970a0b8](https://github.com/pkp/crossref-ojs/commit/6970a0b89442e405cd984f1b5837d654c3d0dc25) · 2025-11-26 (merged 2025-12-07) · Bozana Bokan (bozana)
- **Upstream** pkp/pkp-lib#7222 (open), this report's origin; pkp/pkp-lib#13222 (open), the same fault reported from another preprint server; pkp/crossref-ops#9 (closed, not merged) registered the preprint's own address for the current version. Partial fix in PR pkp/crossref-ops#67 (open, for pkp/pkp-lib#11590): a server with "DOI Versioning" "No" would register the preprint's own address, one with "Yes" still the version's. Searched 2026-12-30
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#7222`
- **Checked** 2026-12-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A preprint server registers its DOIs with Crossref. The DOI of a
preprint's current version leads to that version's own address
("…/preprint/view/2/version/2"), not to the preprint's
("…/preprint/view/2"). Readers see the same page at both, but only the
preprint's address carries the "citation_" tags (title, authors, date,
DOI, PDF) that Google Scholar and similar services read. The page the DOI
opens has none of them, and no canonical link to the page that has them.

A program that follows the DOI and reads the tags, such as an indexer,
gets no details of the preprint, and nobody at the server is told. On a
preprint server no setting changes it.

Every preprint registered this way is affected, whatever "DOI Versioning"
says. A journal is affected only with "DOI Versioning" "Yes"; its default
is "No". With the proposed fix, a DOI already registered for a current
version comes right without a new deposit.

## Impact

- **Lost:** the preprint's details, for a program that comes by its DOI. Of
  the two pkp issues, one fears that this harms indexing, the other says
  that Google Scholar does not index such preprints.
- **Who:** every preprint server that registers with Crossref, for every
  preprint, from the first deposit; journals that chose a DOI per version.
- **Way round:** none on a preprint server. A journal can set "DOI
  Versioning" back to "No" and deposit the article again, but new versions
  then get no DOI of their own.

Medium: the page behind every registered DOI silently lacks its
machine-read data, but an indexer has another way to it. The server's own
lists and its sitemap lead to the preprint's own address, which has the
tags. Proof that Google Scholar drops such preprints, as
`pkp/pkp-lib#13222` says, would make it high.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OPS `main` or `stable-3_5_0`. Preprint 2,
  "The Facets Of Job Satisfaction: A Nine-Nation Comparative Study Of
  Construct Equivalence", is posted with one version. "DOI Versioning" is
  "Yes" and "Google Scholar Indexing Plugin" is enabled, both by default.
- For OJS `main`: article 17, "Antimicrobial, heavy metal resistance and
  plasmid profile of coliforms …", published with one version.

Steps:

1. Sign in as `dbarnes`.
2. Settings › Website › "Plugins": tick "Crossref Manager Plugin".
3. Settings › Distribution › "DOIs" › "Setup": "DOI Prefix" `10.1234`,
   "Save". [OJS: also "DOI Versioning" "Yes".]
4. "Registration": "Registration Agency" "Crossref", "Depositor Name"
   `Public Knowledge Project`, "Depositor Email"
   `dbarnes@mailinator.com`, "Save". [OJS: also "Update Policy DOI"
   `10.1234/policy`.]
5. Side menu "DOIs": tick preprint 2 [OJS: article 17]; "Bulk Actions" ›
   "Assign DOIs" › "Assign DOIs".
6. Tick it again; "Bulk Actions" › "Export DOIs" › "Export DOIs". The file
   is what a deposit sends. In it, find `<resource>` under the item's
   `<doi_data>`: the address Crossref will send the DOI's readers to.
   [3.5: the export needs to reach crossref.org for its schema. Without
   that it shows an "Error" window, and the file stays in the files
   directory's `temp` folder.]
7. Signed out, open that address and view the page's source.
8. Open the preprint's own address, `…/preprint/view/2`
   [OJS: `…/article/view/17`], and view the page's source.

**Expected.** The page the DOI leads to carries the same "citation_" tags
as the preprint's own address.

**Observed.** The file registers the version's address:

```xml
<doi_data>
  <doi>10.1234/yf7qnk19</doi>
  <resource>…/index.php/publicknowledge/preprint/view/2/version/2</resource>
</doi_data>
```

That page (step 7) has no "citation_" tag and no `<link rel="canonical">`.
The preprint's own page (step 8) has 13 "citation_" tags, among them:

```html
<meta name="citation_author" content="Catherine Kwantes"/>
<meta name="citation_title" content="The Facets Of Job Satisfaction: A Nine-Nation Comparative Study Of Construct Equivalence"/>
<meta name="citation_doi" content="10.1234/yf7qnk19"/>
<meta name="citation_pdf_url" content="…/index.php/publicknowledge/preprint/download/2/2"/>
```

On OJS the registered address is `…/article/view/17/version/18`. That page
has neither the 14 "citation_" tags nor the 20 "DC." tags of
`…/article/view/17`.

With "DOI Versioning" "No", OPS `main` registers the same version address,
and OJS registers `…/article/view/17`, whose page has the tags.

## Cause

The page side treats every version address as an outdated version.
`GoogleScholarPlugin::submissionView()`
([line 83](https://github.com/pkp/googleScholar/blob/67f93d71be221a5e3cebc0871ef8f27adbfcd508/GoogleScholarPlugin.php#L81-L85))
returns without writing a tag when the address holds `version`, and never
checks which version it is:

```php
// Only add Google Scholar metadata tags to the canonical URL for the latest version
// See discussion: https://github.com/pkp/pkp-lib/issues/4870
if (count($requestArgs) > 1 && $requestArgs[1] === 'version') {
    return false;
}
```

The rule comes from `pkp/pkp-lib#4870` (2019), which wanted only the
latest version indexed. No public page links to the current version's own
version address, but its DOI does.

On the DOI side,
`PreprintCrossrefXmlFilter::createPostedContentNode()`
([crossref-ops, line 220](https://github.com/pkp/crossref-ops/blob/41b061ebb7c84f839fee25adbc046981729f778f/filter/PreprintCrossrefXmlFilter.php#L218-L221))
writes `…/version/<publication id>` for every posted version, the current
one included, so that each version's DOI leads to that version.

The page gives no pointer to the right address either.
`PreprintHandler::view()` adds the canonical link only when the version
shown is not the current one.

Reach:

- OJS `main` (on screen): `ArticleCrossrefXmlFilter` registers the version
  address while "DOI Versioning" is "Yes", and `DublinCoreMetaPlugin`
  has the same early return as the Google Scholar plugin.
  `ArticleHandler::view()` adds the canonical link as OPS does.
- OJS 3.5 (on screen), 3.4 and 3.3 (code): the Crossref file names the
  article's own address, so the DOI leads to the tags.
- OMP (code): its Google Scholar and Dublin Core plugins and
  `CatalogBookHandler` follow the same rule, but a press has no Crossref
  plugin, so no DOI is registered with a version address.
- DOAJ on OJS `main` (code): with "DOI Versioning" "Yes", `DOAJXmlFilter`
  and `DOAJJsonFilter` send the version address as the article's full-text
  address, so DOAJ's link opens the same page without tags.
- DataCite on OJS (code): `DataciteExportPlugin` registers the article's
  own address.

## Proposed fix

Decide by the version shown, not by the shape of the address: write the
tags whenever the page shows the current version, and give every version
address the canonical link. An outdated version keeps "noindex" and no
tags, as `pkp/pkp-lib#4870` asked. The tags already name the preprint's own
address in "citation_abstract_html_url", so both addresses point an
indexer to the same place.

Both page hooks already pass the version shown, so the plugins need not read
the address. The canonical link is about the address, so its condition does.

In `pkp/googleScholar`, `GoogleScholarPlugin::submissionView()`, one change
for both apps:

```diff
             $issue = $args[1];
             $submission = $args[2];
+            $shownPublication = $args[3];
             $submissionPath = 'article';
         }
         if ($applicationName == 'ops') {
             $submission = $args[1];
+            $shownPublication = $args[2];
             $submissionPath = 'preprint';
         }
…
-        if (count($requestArgs) > 1 && $requestArgs[1] === 'version') {
+        if ($shownPublication->getId() !== $submission->getCurrentPublication()->getId()) {
             return false;
         }
```

In `pkp/ops`, `PreprintHandler::view()`:

```diff
-            // Ask robots not to index outdated versions and point to the canonical url for the latest version
+            // Ask robots not to index outdated versions
             if ($publication->getId() !== $preprint->getCurrentPublication()->getId()) {
                 $templateMgr->addHeader('noindex', '<meta name="robots" content="noindex">');
+            }
+
+            // Point every version URL, the latest version's own included, to the canonical url for the latest version
+            if (($request->getRequestedArgs()[1] ?? null) === 'version') {
                 $url = $request->getDispatcher()->url($request, PKPApplication::ROUTE_PAGE, null, 'preprint', 'view', [$preprint->getBestId()]);
                 $templateMgr->addHeader('canonical', '<link rel="canonical" href="' . $url . '">');
             }
```

In `pkp/ojs`, `ArticleHandler::view()` and `DublinCoreMetaPlugin` take the
same two changes. The whole diffs:
[fix-ops.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/preprint-doi-page-without-citation-tags/fix-ops.diff),
[fix-ojs.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/preprint-doi-page-without-citation-tags/fix-ojs.diff).

Why here:

- It mends the registered DOIs of current versions without a new deposit.
- Each version's DOI keeps leading to its own version, as the team wished
  (`pkp/pkp-lib#11633`) when it brought a DOI per version to journals
  (`pkp/pkp-lib#10553`).
- It covers the address DOAJ gets.

It leaves one gap, which exists today too. Versions can share a DOI (with
"DOI Versioning" "No", or after a "Minor Revision" on `main`). When a newer
one is posted, that DOI leads to the older version's page, now outdated and
without tags, until the next deposit.

Tried on `main`, OPS and OJS. The page the DOI leads to then carried
exactly the tags of the item's own page, and a canonical link to it. After
a second version was posted, the first version's page still had "noindex",
its canonical link and no tags, and the item's own page was unchanged.

**Alternatives:**

- Register the item's own address for the current version, in the two
  Crossref filters. This is the plan the team reached in
  `pkp/pkp-lib#7222`, and what `pkp/crossref-ops#9` did. Not tried. Its
  drawbacks:
  - A DOI already registered comes right only when it is deposited again,
    and "Deposit All" leaves out "Registered" DOIs.
  - Version 1's DOI would be registered with the preprint's own address.
    Once version 2 is posted, that address shows version 2, so version 1's
    DOI opens version 2. The next deposit of the preprint corrects it,
    because the file holds every version, and version 2's new
    "Unregistered" DOI brings that deposit about. If version 2 gets no DOI
    ("Automatic DOI Assignment" "Never"), nothing does on `main`: posting a
    major version does not mark the earlier DOI "Needs Sync"
    ([U45 A17's report](https://github.com/pkp/e2e/blob/main/docs/issues/U45-A17-major-version-earlier-doi-stays-registered.md)).
  - DOAJ would still get the version address.
- Only add the canonical link, the smaller request in `pkp/pkp-lib#13222`.
  The page the DOI leads to would still hold no tags for a service that
  does not follow the link.
- Write each version's own tags on every version page. That reverses
  `pkp/pkp-lib#4870`, which keeps outdated versions out of Google Scholar.

**What goes with it:**

- The plugin change is one commit in `pkp/googleScholar`, which OJS and OPS
  share, then the submodule pointer in both.
- OMP's Google Scholar plugin is its own code. It would need a similar change
  if a press ever registers version addresses.
- With Crossmark on, OJS's Crossref plugin writes a "DC.Identifier.DOI" tag
  of its own, so the current version's address would carry that tag twice, as
  the article's own address does today.
- Backport: `fix-ops.diff` applies to `stable-3_5_0` as it is. On 3.5 only
  OPS needs it.
- The guard: an e2e scenario that opens the current version at its version
  address and expects the item page's tags, and opens an outdated version
  and expects none.

Medium: a few lines in each of three repositories, and a test.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/preprint-doi-page-without-citation-tags/walk.js)
  with its
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/preprint-doi-page-without-citation-tags/lib.js),
  on an install freshly loaded from the dataset:
  `[WALK=no|version|read] PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js <ops|ojs> shared/playwright/checks/issues/preprint-doi-page-without-citation-tags/walk.js`.
  No `WALK` takes the Steps; `no` takes them with "DOI Versioning" "No";
  `version`, after the Steps, marks the DOI registered, posts a second
  version ("Major Revision") and reads both versions' pages and the item's
  own; `read` reads those pages again. The file is read from the files directory's `temp` folder. The
  tags are read from the page's `<head>` in a signed-out browser.
- The fix was tried with each app's diff applied: the Steps, then `version`.
  As a control, `read` ran after the diff was taken out: the current
  version's page again had no tags and no canonical link.
- On `main`, both apps, the first version's DOI still read "Registered" after
  the second major version was posted, and the second's "Unregistered". The
  exported file held both versions' addresses.
- Walks ran on PostgreSQL, on these tips (2026-12-30), dataset pkp/datasets
  `c2e54fb` (2026-12-29). `main`: ops `e3793c3433` (crossref-ops `41b061e`),
  ojs `8d2302c8f6` (crossref-ojs `ea9ce1c`), both with pkp-lib `df3295ba5e`
  and googleScholar `67f93d7`. `stable-3_5_0`: ops `807f78b9f5`
  (crossref-ops `ec3d248`), ojs `1838d13871` (crossref-ojs `a291742`), both
  with pkp-lib `8b5600c3fc` and googleScholar `25846fc`. The OJS 3.5 walk
  registered `…/article/view/17`, whose page has the tags; its "Setup" has
  no "DOI Versioning".
- Code reads, 3.4 (ops `41b29a3db3` with crossref-ops `488b205` and
  googleScholar `37a78c2`; ojs `de05379a4d` with crossref-ojs `707c685`) and
  3.3 (ops `7d64ebd691` with googleScholar `648b0a6`; ojs `6cf2a862e6`; both
  apps' Crossref plugin in `plugins/importexport/crossref`): the preprint
  filter writes `[getBestId(), 'version', <publication id>]`, the article
  filter `getBestId()` alone; the Google Scholar plugin and
  `PreprintHandler` hold the same conditions as on `main`.
- Introduced: OPS's Crossref plugin has registered the version address since
  its first commit,
  [383acb2e76](https://github.com/pkp/ops/commit/383acb2e76a26dcf90941db437570edd7e9701bd)
  (2020-02-06, ajnyga, no PR found). Preprint pages got the tags six weeks
  later with the commit in the header, which kept the journal's rule of
  skipping version addresses
  ([0639bdf58d](https://github.com/pkp/ojs/commit/0639bdf58d78fac60cb281f233d00e278ecc1c61),
  2019-09-25).
- `pkp/pkp-lib#7222` also mentions Dublin Core tags. OPS ships no Dublin Core
  plugin, so its pages have none at either address.
- A server whose posted versions share one DOI has a further fault, the DOI
  written once per version in the file, newest first:
  [U45 OPS6's report](https://github.com/pkp/e2e/blob/main/docs/issues/U45-OPS6-preprint-crossref-file-doi-twice.md).
- Not driven: a deposit (the test installs reach no agency); the address
  Crossref stores is read from the exported file, which a deposit sends too
  (code). 3.4 and 3.3 were not walked.
- Read in the code only: the DOAJ address, the second "DC.Identifier.DOI" tag
  with Crossmark on, and the new deposit in the journal's way round (that "No"
  registers the article's own address was walked). The sitemap's addresses
  are read in `SitemapHandler`, on `main` and 3.5.
- Unverified: whether Google Scholar leaves such a preprint out, as
  `pkp/pkp-lib#13222` says. The test installs are not indexed.
