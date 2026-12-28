# "Reset Article Permissions" reports success but can leave the old copyright holder in the journal's other languages

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** `pkp/pkp-lib#4651` for `pkp/pkp-lib#4618` · [4571ea62c4](https://github.com/pkp/pkp-lib/commit/4571ea62c44b4354e6f5c1b8ebb7744bdf78851d) · 2019-04-08 · ajnyga (ajnyga)
- **Upstream** pkp/pkp-lib#10475 (open), this report's origin
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), the row of `pkp/pkp-lib#10475`
- **Checked** 2026-12-28, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A manager of a journal in several languages changes the journal's
copyright holder to "Author" and runs Tools › Permissions › "Reset
Article Permissions" to apply it to the articles already there. Only the
journal's primary language gets the new holder. In the other languages
the articles keep the old one, so an article's English page names the
author and its French page still names the journal.

This hits every article published while the journal itself was the
holder, which is the default: publishing stores the journal's name in
each language it has. Running the tool again changes nothing. The only
way round is to correct each article by hand.

A "Custom copyright statement" typed in only some of the languages has
the same result: the languages left empty keep the old holder. Changing
back from "Author" to the journal works, as long as the journal's name
is filled in for every language.

## Impact

- **Lost**: a correct copyright statement in the other languages, on the
  items' public pages and in the web feeds. The tool says the permissions
  were reset, so nobody is told.
- **Who**: readers of any journal, press or preprint server with more
  than one language whose manager runs the reset after choosing "Author"
  or a custom statement typed in only some languages. It can be the whole
  back catalogue.
- **Way round**: on each item's "Permissions & Disclosure", empty the
  Copyright Holder of the other languages and save. Their pages then name
  the author too.

Medium: a public statement goes wrong silently on many items, but only
after a rarely used tool, only outside the primary language, and each
item can be corrected on screen.

## Steps to reproduce

Precondition: PKP's default test dataset for `main`, OJS. Its journal is
in English (primary) and French, and its published articles hold the
journal's name as copyright holder in both.

1. Sign in as `rvaca` (Journal manager).
2. Settings › Distribution › "License": under "Copyright Holder" choose
   "Author", under "License" choose "CC Attribution 4.0" (the article
   page shows the statement only beside a license), and press "Save".
3. Tools › "Permissions" › "Reset Article Permissions", and OK in the
   browser's box ("Are you sure you wish to reset permissions data for
   all articles? This action can not be undone."). The page shows
   "Article permissions were successfully reset."
4. Open the published article 17, "Antimicrobial, heavy metal resistance
   and plasmid profile of coliforms…", in English
   (`/index.php/publicknowledge/en/article/view/17`), then in French
   (`/index.php/publicknowledge/fr_CA/article/view/17`).
5. Open submission 17's workflow
   (`/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=17`),
   Publication › "Permissions & Disclosure", and press "French (Canada)"
   above the form.

On a press, use "Reset Monograph Permissions" and book 5
(`catalog/book/5`); on a preprint server, "Reset Preprint Permissions"
and preprint 2 (`preprint/view/2`).

**Expected**: the author is the copyright holder on both pages, and the
journal's name is gone from the form.

**Observed**: the English page names the author and the French page the
journal:

```
Copyright (c) 2026 Vajiheh Karbasizaed (Author)
© Journal de la connaissance du public 2026
```

The form holds "Vajiheh Karbasizaed (Author)" in English and "Journal de
la connaissance du public" in French. A press and a preprint server show
the same with their own names.

The same with a custom statement: in step 2 choose "Custom copyright
statement" and type "Example Society" in the English "Copyright
statement" box, the only one shown. After the reset the English page
reads "Copyright (c) 2026 Example Society" and the French page still
"© Journal de la connaissance du public 2026".

Control: press "French (Canada)" above the License form as well, and type
"Société exemple" in the French box. The reset then replaces both.

## Cause

`Repo::submission()->resetPermissions()` (lib/pkp
`classes/submission/Repository.php`, line 807) asks each submission for
the default holder with `_getContextLicenseFieldValue()` and hands the
answer to `Repo::publication()->edit()`.

That default does not always hold every language. For "Author", each
app's `classes/submission/Submission.php` returns the primary language
alone:

```php
$fieldValue = [$context->getPrimaryLocale() => $publication->getAuthorString()];
```

The save keeps what the default leaves out. `EntityUpdate::updateSettings()`
writes the languages it is given and deletes a language only when its
value is `null`. A language missing from the data stays in
`publication_settings`. Before `pkp/pkp-lib#4651` the tool deleted the
holder in every language.

Reach:

- **Which defaults leave a language out.** "Author", always; "Custom
  copyright statement", when it is typed in some languages only (both
  seen on screen). "Journal" does it when the journal's name is missing
  in a language (read in the code).
- **Which items.** Any version, published or not, with a holder stored in
  another language. Publishing under "Journal" stores one in every
  language the journal's name has.
- **The feeds.** The Atom feed requested in French names the journal for
  every article (seen on screen); the two RSS feeds read the same value.
- **Items not in the primary language.** Some outputs take the holder in
  the item's own language, so for a French article in this journal they
  keep the old holder: the `DC.Rights` header and the MARC21 record in
  OAI-PMH (both seen on OJS); the other MARC format, the PubMed export
  and the JATS XML on OJS, and the `DC.Rights` header on OMP (read in the
  code).
- **The other license fields.** Copyright year and license URL have no
  languages, so this fault does not touch them. The reset has another
  fault with the year of unpublished items:
  [U40-A2](https://github.com/pkp/e2e/blob/main/docs/issues/U40-A2-reset-permissions-copyright-year-1970.md).
- **Publishing** also calls `_getContextLicenseFieldValue()`, but only
  for an item with no holder at all, so there is nothing to leave behind.

## Proposed fix

In `resetPermissions()`, set to `null` each language the publication
holds and the default does not, so the save deletes it
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/reset-permissions-keeps-other-language-holder/fix.diff)):

```diff
--- a/lib/pkp/classes/submission/Repository.php
+++ b/lib/pkp/classes/submission/Repository.php
@@ -817,7 +817,12 @@
                 'copyrightHolder' => $submission->_getContextLicenseFieldValue(null, Submission::PERMISSIONS_FIELD_COPYRIGHT_HOLDER),
                 'licenseUrl' => $submission->_getContextLicenseFieldValue(null, Submission::PERMISSIONS_FIELD_LICENSE_URL),
             ];
+            $copyrightHolder = (array) $params['copyrightHolder'];
             foreach ($publications as $publication) {
+                // Saving keeps the stored value of a locale missing from the data, so
+                // set the locales that the default does not have to null
+                $storedLocales = array_keys((array) $publication->getData('copyrightHolder'));
+                $params['copyrightHolder'] = $copyrightHolder + array_fill_keys($storedLocales, null);
                 Repo::publication()->edit($publication, $params);
             }
         }
```

`StampIdentityMetadataTool::markRemovedLocales()` already does the same
for the same reason.

Tried on the three apps. After the reset both pages and the French feed
name the author, and a custom statement typed in English only shows on
both pages. With "Journal" chosen, the reset replaces a holder typed by
hand in both languages with the journal's two names, with the fix and
without it. No other stored text of any publication changed.

**What it does not fill.** Pages, feeds and the JATS XML fall back to
another language when their own has no holder. `DC.Rights`, the two MARC
formats and PubMed's `CopyrightInformation` do not, so for a French
article the fix takes them from the wrong holder to none. Tried on OJS:
`DC.Rights` keeps only the license address, and field 540 of the MARC21
record reads "© 2026". A French article first published under "Author" has the same
gap today, without any reset (seen on OJS). That is a fault of its own,
in the code that reads the holder, and is left out here: those four
outputs should fall back as the page does.

**Alternatives**:

- Return the author's name for every language from
  `_getContextLicenseFieldValue()`, in the three apps. It would correct
  the reset for "Author" and also fill the outputs above. But a custom
  statement typed in some languages would still leave the old holder, so
  the reset needs its own fix either way, and the outputs would stay
  empty for such a statement. Their own fallback covers both cases.
- Make `EntityUpdate::updateSettings()` delete every language missing
  from the data. It would cover all callers, but it changes the REST API:
  a client that sends a title in one language would delete the others.

**What goes with it**:

- Data already wrong: running the fixed reset again repairs it. No
  upgrade step can, since a leftover holder looks the same as one typed
  on purpose.
- Backport: the same lines fit 3.5 and 3.4. On 3.3 the method is
  `PKPSubmissionDAO::resetPermissions()`, with the same loop.
- Test: an end-to-end check, added to the reset scenario of this repo's
  suite for Permissions & Disclosure (spec U40): a journal in two
  languages, an article published under "Journal", "Author" chosen, the
  reset, and the article's page in the second language. lib/pkp has no
  test of the submission `Repository`; a PHPUnit one would be a new
  `tests/classes/submission/RepositoryTest.php` on `DatabaseTestCase`.

Small: a few lines in one shared method and one test.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/reset-permissions-keeps-other-language-holder/walk.js)
  (helpers in
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/reset-permissions-keeps-other-language-holder/lib.js)).
  `MODE=walk node bin/probe.js all shared/playwright/checks/issues/reset-permissions-keeps-other-language-holder/walk.js`
  takes the steps, resets a second time, then corrects the item by hand.
  `MODE=custom` runs the custom statement in one language, then in both.
  `MODE=nb` types a holder on the item in both languages and resets to
  the journal's name. `MODE=french` (OJS) unpublishes article 17, changes
  its language to French and publishes it again, chooses "Author",
  publishes submission 15 in French for the first time, resets, and reads
  both articles' French page and MARC21 record. Each mode starts from a
  freshly loaded dataset;
  `PKP_E2E_LINE=stable-3_5_0` in front runs it on 3.5.
- Walked 2026-12-28 on `main` and 3.5, the three apps, with PHP 8.3 and
  PostgreSQL (pkp/datasets b4d5108f): the same result on both. No server
  or script error. MySQL not checked; the fault is in PHP, not in a query.
- `MODE=french` ran on OJS `main` only, with the fix out and in.
- The fix, on `main` only: `node bin/try-fix.js apply` with the diff, the
  `walk` and `custom` modes, then `nb` with the fix in and again after
  `node bin/try-fix.js revert`, with the same result both times. "No other
  stored text changed" is a digest of every `publication_settings` row
  but the holder, year and license, equal before and after the reset.
- The holder reads "… (Author)" with the contributor's role; that is not
  part of this report.
- Tips: `main` OJS 72ce089930 (lib/pkp 63c92db834), OMP fdaa061ad and OPS
  02762db6f4 (lib/pkp d08e06d6ca); 3.5 OJS f773b2bdae, OMP 2b54ca034, OPS
  a01504111a (lib/pkp f8d3de8bd3); 3.4 OJS e6d9c737b2, OMP 3a0c0b191, OPS
  7fd94024c1, lib/pkp 02ad930c96; 3.3 OJS 57a4f64f2a, OMP 09af213a7, OPS
  85536745d3, lib/pkp d37257454f.
- Read in the code, 3.4: `Repository::resetPermissions()`, the save in
  `EntityDAO::_update()`, and each app's `_getContextLicenseFieldValue()`
  and item page template. 3.3: `PKPSubmissionDAO::resetPermissions()`,
  `SchemaDAO::updateObject()`, and the same app files. All have the
  fault's two halves: "Author" in the primary language only, and a save
  that deletes a language only on `null`.
- Other callers of `Repo::publication()->edit()` in lib/pkp and the three
  apps, read in the code: apart from the REST API's form save, which
  passes on what it is sent, none passes a text in several languages.
- Introduced: the commit replaced `SubmissionDAO::deletePermissions()`,
  which deleted the three settings in every language, with
  `resetPermissions()`. The save it called,
  `DAO::updateDataObjectSettings()`, already kept a missing language, and
  OJS already gave "Author" in the primary language only (tag `3_1_2-4`).
  First released in 3.2.0; earlier versions were not walked.
- For an item not in the primary language, `oai_marc`, the PubMed export,
  the JATS XML and OMP were read in the code, not walked. OMP's
  `DC.Rights` is written by its own `DublinCoreMetaPlugin`, with the same
  read. A journal whose name is missing in a language was not walked.
- The forum thread `pkp/pkp-lib#10475` links to could not be
  opened from here.
- Tracker search 2026-12-28, issues and pull requests in pkp/pkp-lib,
  pkp/ojs, pkp/omp, pkp/ops and pkp/ui-library ("reset permissions",
  "reset article permissions language", "copyright holder multilingual",
  "copyrightHolder", `resetPermissions`, `_getContextLicenseFieldValue`):
  only `pkp/pkp-lib#10475` reports this fault.
