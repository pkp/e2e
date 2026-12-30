# When contributors share an affiliation, an article's generated JATS XML links only the first to it

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: none (code; the plugin for 3.4 writes the link)
  - 3.3: none (code; the plugin for 3.3 writes the link)
- **Introduced** `pkp/jatsTemplate#80` for `pkp/pkp-lib#7135` · [60ccb2e](https://github.com/pkp/jatsTemplate/commit/60ccb2e324c9f6eb22a810b3eec18d4571d37c47) · 2025-01-29 · Bozana Bokan (bozana)
- **Upstream** pkp/pkp-lib#14143 (open), this report's origin, which also asks for names and affiliations in every metadata language; fix in PRs pkp/jatsTemplate#134 (`main`) and pkp/jatsTemplate#135 (3.5), neither merged yet
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#14143`
- **Checked** 2026-12-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

When two or more contributors of an article have the same affiliation,
the JATS XML that OJS generates links only the first of them to it. A
later contributor reads as having no affiliation. One who also has an
affiliation of their own reads as belonging to that one alone. The
contributors' records in OJS are right, and nothing warns.

Indexes and archives that read the XML cannot tell where those
contributors work. An editor can upload a corrected JATS file for an
article on its "JATS XML" page, but the OAI-PMH record does not use that
file.

It needs only two contributors whose affiliation has the same name in
the article's language, typed or picked from ROR. Readers and indexes
get the generated XML only where the journal publishes it: with the
OAI-PMH JATS format turned on, or (`main` only) with "Make available
with publication" ticked on the version's "JATS XML" page. Both are off
by default.

## Impact

- **Lost:** in the generated JATS XML, the link between a contributor
  and an affiliation that an earlier contributor also has.
- **Who:** the indexes, archives and readers who take the XML of a
  journal that publishes it, for every article with contributors from
  the same institution. Editors can see it on the "JATS XML" page.
- **Way round:** for the article page's "JATS XML" link (`main`),
  "Upload" a corrected file on the "JATS XML" page, for each article.
  For the OAI-PMH record: on `main` none; on 3.5 only a full JATS file
  of the article added as a galley or a production-ready file (both by
  the code).

Medium: a secondary output is wrong in one field, silently, and reaches
readers only by the journal's choice. It would be high if the generated
XML went out by default.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main` or `stable-3_5_0` (journal
  `publicknowledge`).

A shared affiliation:

1. Sign in as `dbarnes`.
2. Open submission 8, "Traditions and Trends in the Study of the
   Commons". Its contributors, Elinor Ostrom and Frank van Laerhoven,
   both have the affiliation "Indiana University".
3. In the side menu, under "Publication", choose "JATS XML" and read
   the `<contrib-group>`.

A shared affiliation and one of the contributor's own:

4. Open submission 11, "Learning Sustainable Design through Service".
   Its contributors, Karim Al-Khafaji and Margaret Morse, both have
   "Stanford University".
5. Under "Publication" choose "Contributors" and press "Edit" on
   Margaret Morse.
6. Under "Affiliations" type "Design Institute", choose the typed
   text from the list, press "Add", then "Save".
7. Under "Publication" choose "JATS XML".

**Expected**: each contributor has one `<xref ref-type="aff">` for each
of their affiliations. In step 3 van Laerhoven's `<contrib>` holds
`<xref ref-type="aff" rid="aff-1"/>`, as Ostrom's does. In step 7
Morse's holds one for `aff-1` (Stanford University) and one for `aff-2`
(Design Institute).

**Observed**: in step 3 van Laerhoven has no link (shortened; on `main`):

```xml
<contrib-group>
  <contrib contrib-type="author" corresp="yes">
    … Elinor Ostrom …
    <xref ref-type="aff" rid="aff-1"/>
    <xref ref-type="corresp" rid="corresp-1"/>
  </contrib>
  <contrib contrib-type="author">
    … Frank van Laerhoven …
    <email>fvanlaerhoven@mailinator.com</email>
  </contrib>
</contrib-group>
<aff id="aff-1">
  <institution content-type="orgname">Indiana University</institution>
</aff>
```

In step 7 Morse has only `<xref ref-type="aff" rid="aff-2"/>`, so the
XML places Morse at the Design Institute and not at Stanford.

Contributors with different affiliations (submission 4) are each linked
to their own.

## Cause

`ArticleFront::createArticleContribGroup()` (ojs
`plugins/generic/jatsTemplate/classes/ArticleFront.php`, lines 926–936)
writes each institution once, as an `<aff>` with a token (`aff-1`), and
collects each contributor's tokens in `$authorTokenList`, from which it
writes the `<xref>` elements. The token is added to that list only
inside the branch that creates a new `<aff>`:

```php
$affiliationToken = array_search($affiliationName, $affiliations);
if ($affiliationName && !$affiliationToken) {
    $affiliationToken = 'aff-' . (count($affiliations) + 1);
    $authorTokenList[] = $affiliationToken;
```

When `array_search()` finds the name, because an earlier contributor
has it, the branch is skipped and the contributor's list misses the
token.

The change Introduced names added `$authorTokenList` so that a
contributor could have several affiliations. Before it, the `<xref>` was
written from `$affiliationToken` itself, found or new.

Reach:

- Everything that carries the generated XML uses this method: the "JATS
  XML" page and its "Download", the published "JATS XML" link (`main`),
  and the OAI-PMH JATS format (the page on screen, the rest in the
  code).
- The Crossref, DataCite and PubMed exports write each contributor's
  affiliations inside the contributor and are not affected (code).
- "The same affiliation" means the same name in the version's language.
  A name picked from ROR and the same name typed count as one (on
  screen).
- Nothing wrong is stored in the database: the XML is generated from
  the metadata. On `main` the published "JATS XML" link serves a copy
  kept for up to 24 hours (`PKP\jats\Repository::getPublicJatsContent()`,
  code).

## Proposed fix

A proposal, for the plugin's own repository, pkp/jatsTemplate (bundled
with OJS as the submodule `plugins/generic/jatsTemplate`): in
`createArticleContribGroup()`, add the token to the contributor's list
after the branch, whether the `<aff>` is new or found, once per
contributor.

```diff
                 $affiliationToken = array_search($affiliationName, $affiliations);
                 if ($affiliationName && !$affiliationToken) {
                     $affiliationToken = 'aff-' . (count($affiliations) + 1);
-                    $authorTokenList[] = $affiliationToken;
                     $affiliations[$affiliationToken] = $affiliationName;
                     $institutions[$affiliationToken]['name'] = $affiliationName;
                     $institutions[$affiliationToken]['id'] = $authorAffiliation->getRor();
                 }
+                if ($affiliationToken && !in_array($affiliationToken, $authorTokenList)) {
+                    $authorTokenList[] = $affiliationToken;
+                }
```

The whole change, with a unit test in
`tests/functional/ArticleFrontTest.php`, is
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/jats-shared-affiliation-link-missing/fix.diff)
for `main` and
[fix-3_5.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/jats-shared-affiliation-link-missing/fix-3_5.diff)
for `stable-3_5_0`. Their paths start at the OJS root; in a
pkp/jatsTemplate clone on the matching branch apply them with
`git apply -p4 fix.diff` or `git apply -p4 fix-3_5.diff`.

Tried on `main` and on 3.5: steps 3 and 7 show the Expected links. The
XML of submissions 4, 1 and 20, whose contributors share no affiliation,
was byte for byte the same with the fix in and out. On 3.5 a
contributor's "Homepage URL" is written as a `<uri>` that repeats the
last token as its `rid`; it too stayed the same. The unit test passes
with the fix and fails on today's code, on both branches.

**The open pull requests**: `pkp/jatsTemplate#134` and
`pkp/jatsTemplate#135` change the same lines. Merge this fix first, on
its own: it is ready for both branches, while they also add names and
affiliations in every language and ask reviewers how to write those.
They then need a rebase over these lines, keeping the `in_array()`
check. The unit test here has another method name than the one in
`pkp/jatsTemplate#134`, so both can stay.

**Alternatives**:

- The link part of `pkp/jatsTemplate#134` as it is has no `in_array()`
  check. Tried on `main`, it shows the Expected links, but a contributor
  who holds the same affiliation name twice, which the "Affiliations"
  box accepts, gets the same `<xref>` twice. Today's code writes it
  once.

**What goes with it**:

- OJS takes the change only when its submodule pointer to jatsTemplate
  moves, on `main` and on `stable-3_5_0`.
- Published articles come right by themselves, with no data repair. On
  `main` the published "JATS XML" link can serve the old XML for up to
  24 hours after the update.
- Left out: two institutions with the same name (ROR lists two "York
  University") share one `<aff>`, which carries the first one's ROR ID.
  The code merges them today; with the fix the second contributor is
  linked to it.

Small: a few lines in one method and a unit test, with no stored data to
repair; tried on screen.

## Evidence

- Kept script (it types "Design Institute lt30e" where step 6 says
  "Design Institute"):
  [shared/playwright/checks/issues/jats-shared-affiliation-link-missing/walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/jats-shared-affiliation-link-missing/walk.js)
  with its `lib.js`; its header gives the commands (main, 3.5, the
  `WALK=nb` neighbour, `WALK=ror`). It runs on an install loaded from PKP's default
  dataset (pkp/datasets
  [c2e54fb](https://github.com/pkp/datasets/commit/c2e54fb091a290453275102a4a859f46743e57b6),
  2026-12-29), PHP 8.3, PostgreSQL.
- main (ojs 8d2302c8f6, lib/pkp df3295ba5e, jatsTemplate dce309a):
  steps 1–7 walked; Observed as above, no server error.
- 3.5 (ojs 1838d13871, lib/pkp 8b5600c3fc, jatsTemplate fc51429): steps
  1–7 walked, the same links missing. Code: lines 403–413 of its
  `ArticleFront.php` are the same.
- 3.4 (code; ojs `upstream/stable-3_4_0` de05379a4d): jatsTemplate is
  not bundled; its `origin/stable-3_4_0` (157c7d0) writes the `<xref>`
  from `$affiliationToken`, found or new (`JatsTemplatePlugin.php`, lines
  184–189 and 221).
- 3.3 (code; ojs `upstream/stable-3_3_0` 6cf2a862e6): not bundled; the
  plugin's `origin/stable-3_3_0` (b9a4a85) does the same
  (`JatsTemplatePlugin.inc.php`, lines 152–157 and 175).
- Introduced: `git log -S'$authorTokenList[] = $affiliationToken'` on
  `ArticleFront.php` gives 60ccb2e alone. It is the second commit of
  `pkp/jatsTemplate#80`, merged 2025-02-06 (fb77765), and is on the
  plugin's `main` and `stable-3_5_0`. The first, b7bc173, still wrote a
  link for a found token.
- OMP and OPS: neither bundles jatsTemplate, and neither has a "JATS
  XML" page.
- The OAI-PMH format was read in the code: with no JATS file among the
  galleys or production files it returns the plugin's document
  (`OAIMetadataFormat_JATS::findJats()`,
  `JatsTemplatePlugin::callbackFindJats()`). On `main` an article with
  such a file still takes its contributors from the generated XML; on
  3.5 the file is used whole. The file uploaded on the "JATS XML" page
  is of another kind and is not looked for. The published link was read
  in `PKPJatsController::publicDownload()`.
- The fix, tried 2026-12-30 on the two tips above: `WALK=nb` and
  `WALK=ror` on today's code, then
  `node bin/try-fix.js apply shared/playwright/checks/issues/jats-shared-affiliation-link-missing/fix.diff ojs`
  (on 3.5 `PKP_E2E_LINE=stable-3_5_0` in front and `fix-3_5.diff`), the
  steps, `WALK=nb` and `WALK=ror` again, and
  `node bin/try-fix.js revert`, with a reset before each walk.
- The neighbour's XML of submissions 4, 1 and 20, and of 4 with
  "University of Alberta" entered twice for Craig Montgomerie, compared
  equal with the fix in and out. Submission 8 with a "Homepage URL" for
  Frank van Laerhoven differs only by the added `<xref>`; on 3.5 its
  `<uri ref-type="aff" rid="aff-1">` is the same in both.
- `WALK=ror`: on submission 4, "University of Victoria" picked from ROR
  for Craig Montgomerie takes the link from Mark Irvine, who has that
  name as typed text; with the fix both are linked. Two institutions
  with the same name were read in the code and in the dataset's ROR
  table, not walked.
- The link part of `pkp/jatsTemplate#134` was walked on `main` only: the
  steps show Expected, and submission 4 with the name entered twice
  differs from today's code by the second `<xref>`.
- The unit tests ran in copies of the two OJS checkouts with a
  `config.inc.php`. With the fix the plugin's other tests pass, except
  two on `main` that validate against the JATS DTD ("Validate jats",
  "Validates against jats 12") and fail there on today's code too.
- The 24-hour copy, the OAI-PMH way round and a JATS file served whole
  on 3.5 were read in the code, not walked.
- MySQL not checked (nothing here depends on the database).
- Upstream searched 2026-12-30 on pkp/pkp-lib, pkp/jatsTemplate,
  pkp/ojs, pkp/ui-library and pkp/oaiJats ("jats affiliation", "jats
  xref aff", "shared affiliation", "same affiliation authors", "JATS XML
  second author affiliation", "createArticleContribGroup"): no other
  issue about this fault.
