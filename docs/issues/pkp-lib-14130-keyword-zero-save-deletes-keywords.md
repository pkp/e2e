# After the keyword "0" is added, the item's next save fails and deletes all its keywords

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; keywords are plain text there)
  - 3.3: none (code; keywords are plain text there too)
- **Introduced** `pkp/pkp-lib#10833` for `pkp/pkp-lib#1550` · [90918476a2](https://github.com/pkp/pkp-lib/commit/90918476a25de3cabf6ea364476e9c6d54220d89) · 2025-02-13 · jyhein
- **Upstream** pkp/pkp-lib#14130 (open), this report's origin, covering only the PHP warning in the harvest; its open pull requests, pkp/pkp-lib#14133 (`main`) and pkp/pkp-lib#14132 (3.5), stop only that warning
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#14130`
- **Checked** 2026-12-28, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

An editor adds the keyword "0" to an article, book or preprint and saves.
When the item is opened again, the "0" has become a blank term. The next
save of the item's publication, from whichever form, fails with an error
and deletes all of its keywords, the correct ones included.

Publishing fails in the same way: a book or preprint is then marked as
published while its page answers "not found", and an article stays
unpublished. The error does not say that the keywords are gone, and they
also disappear from the public page and from the OAI-PMH record that
indexing services collect. Removing the blank term and saving first avoids
all of this.

A keyword with an empty name, which an import into an older version could
store, does the same as "0". One fault in how a keyword is read is behind
all of it, and behind the PHP warning that each harvest of such an item
writes to the server log.

## Impact

- **Lost**: every keyword of the item. A book or preprint being published
  is also left half published.
- **Who**: whoever next saves or publishes an item that has the keyword
  "0" or one with an empty name. Other keywords never cause it.
- **Way round**: before the failure, remove the blank term under
  "Metadata" and save. After it, type the keywords again; a half-published
  book or preprint also needs "Unpublish" ("Unpost" on OPS) and then
  publishing again, which brings its page back.

Medium: keywords are lost and publishing fails, but only on a rarely met
keyword, and an editor can put both right on screen. Evidence that such
keywords are common would raise it.

## Steps to reproduce

Preconditions:

- The default dataset of `main` or 3.5 (steps 7 and 8: `main`). Steps 1 to
  6 name the OJS article; use the book or the preprint on the other apps:
  - OJS: "Antimicrobial, heavy metal resistance and plasmid profile of
    coliforms…" (ID 17)
  - OMP: "Bomb Canada and Other Unkind Remarks in the American Media"
    (ID 5)
  - OPS: "Developing efficacy beliefs in the classroom" (ID 6)

Saving:

1. Sign in as `dbarnes` and open the article from the dashboard.
2. Open "Metadata" under "Publication" ("Preprint" on OPS). In "Keywords",
   type `research` and press Enter, type `0` and press Enter, then press
   "Save".
3. Reload the page and open "Metadata" again.
4. Request the article's OAI-PMH list, as a harvester does:
   `/index.php/publicknowledge/oai?verb=ListRecords&metadataPrefix=oai_dc`
5. Open "Title & Abstract", change nothing and press "Save".
6. Open "Metadata" again, and the article's public page.

Publishing:

7. Open an item that is ready to publish, and add the same two keywords as
   in step 2:
   - OJS: "Genetic transformation of forest trees" (ID 5)
   - OMP: "How Canadians Communicate: Contexts of Canadian Popular
     Culture" (ID 4)
   - OPS: "The influence of lactation on the quantity and quality of
     cashmere production" (ID 1)
8. Open "Title & Abstract" and publish, then reload the page:
   - OJS: press "Schedule For Publication". In "Review Publishing
     Details", choose "Version of Record", "Major Revision" and the issue
     "Vol. 1 No. 2 (2014)", and press "Confirm".
   - OMP: press "Publish", and "Publish" again in the window that asks for
     confirmation.
   - OPS: press "Post", and "Post" again in the window that asks for
     confirmation.

**Expected.** Step 3 shows "research" and "0". Step 4 logs nothing. Step 5
saves, and step 6 shows the same keywords. Step 8 publishes the item (OJS
asks for one more confirmation first).

**Observed.** Step 2 saves. Step 3 shows "research" and a blank term, whose
remove button is named "Remove null". Step 4 answers with a correct list,
and the server log has (PHP 8.3; line 158 on 3.5):

```
PHP Warning:  foreach() argument must be of type array|object, null given in …/lib/pkp/includes/functions.php on line 38
```

Step 5 shows "An unexpected error has occurred. Please reload the page and
try again.". The request answers 500, and the server log has:

```
production.ERROR: PKP\controlledVocab\Repository::PKP\controlledVocab\{closure}(): Argument #1 ($vocab) must be of type array|string, null given, …
POST /index.php/publicknowledge/api/v1/submissions/17/publications/18  [500]
```

In step 6 "Keywords" is empty and the public page has no keywords. On OMP
and OPS the keywords the item had before step 2 are gone too.

Step 8 fails with the same log line, and the item's keywords are gone:

- OMP and OPS: the message of step 5 again. After the reload the item reads
  "Published" ("Posted") and offers "Unpublish" ("Unpost"), and its public
  address answers 404.
- OJS: an "Error" window opens at "Confirm". After the reload the article is
  still "Unscheduled". Publishing it again works.

## Cause

`ControlledVocabEntry::getEntryData()`
(`lib/pkp/classes/controlledVocab/ControlledVocabEntry.php`) keeps only the
values PHP counts as true:

```php
return $data ? [$prop => $data] : [];
```

The text "0" counts as false, so the entry loses its name, and an entry
without a name is returned as `null`. An empty name ends the same way.

Two methods put that `null` in a list of keywords:

- `Repository::getBySymbolic()`
  (`lib/pkp/classes/controlledVocab/Repository.php`) fills the "Metadata"
  form, which is the blank term of step 3, and the native XML export. On
  3.5 it also builds the publication's own list.
- The publication `DAO` (`lib/pkp/classes/publication/DAO.php`) builds the
  publication's own list on `main`.

Every save of a publication writes its own list back, whichever form was
saved. `Repository::insertBySymbolic()` first deletes the stored entries,
then goes through the list with functions that accept only a string or an
array. The `null` stops it there, after the delete and before the first
insert.

By then the publication's own row is stored. `publish()` in
`lib/pkp/classes/publication/Repository.php` has set that row to published
but does not reach the lines that update the submission's status. The
workflow reads the first and shows "Published"; the public page checks the
second and answers 404. On OJS, "Confirm" saves the publication before the
publishing request, so the failure comes earlier and the article stays
unpublished.

3.4 stored and read keywords as plain text, so "0" stayed "0".
`pkp/pkp-lib#10833` brought entries with an identifier and a source, and
with them `getEntryData()` and the typed functions; saving a form fails
since then. `pkp/pkp-lib#11557` made these entries the only format of the
publication's list. Publishing, new versions, imports and the harvest
warning are affected since that change, so from 3.5.0-4.

Reach:

- **"Create New Version"** (on screen, OJS): it fails and leaves a new
  version without contributors or keywords. The version it was made from
  keeps both. No screen deletes a single version (code).
- **Subjects, disciplines and supporting agencies** (code): the same lists,
  built and saved by the same methods.
- **Native XML export** (on screen, OJS): "0" is written as an empty
  `<name/>`.
- **Native XML import** (on screen, OJS): a file with the keyword "0" or an
  empty name, such as that export, fails with "The process failed." and
  nothing is stored.
- **Where an empty name comes from** (code): the import of 3.4, and of 3.5
  before 3.5.0-4, stored an empty keyword as it was, and an upgrade keeps
  it. No current screen or import is known to store one. An entry whose
  name was emptied in the database fails like "0" (on screen).
- **The harvest warning** (on screen): the Dublin Core adapters pass the
  list to `stripAssocArray()`, which calls itself on the `null`.
- **Other readers of the list** (on screen): the public page prints a comma
  with nothing after it ("Keywords: research,"), and the Dublin Core and
  Google Scholar plugins each log a warning on every view (on OPS only
  Google Scholar). On 3.5 the search index logs one at the save of step 2.

## Proposed fix

Keep "0" as a name, and leave an entry without a name out of the list, in
pkp-lib:

```diff
--- a/lib/pkp/classes/controlledVocab/ControlledVocabEntry.php
@@ getEntryData()
-            return $data ? [$prop => $data] : [];
+            return ($data || $data === '0') ? [$prop => $data] : [];
--- a/lib/pkp/classes/controlledVocab/Repository.php
@@ getBySymbolic()
-                    $result[$locale][] = $asEntryData
+                    $item = $asEntryData
                         ? $entry->getEntryData($locale)
                         : $value;
+                    // An entry without a name has no entry data
+                    if ($item !== null) {
+                        $result[$locale][] = $item;
+                    }
--- a/lib/pkp/classes/publication/DAO.php
-                    $entries[$locale][] = $entry->getEntryData($locale);
+                    // An entry without a name has no entry data
+                    if ($entryData = $entry->getEntryData($locale)) {
+                        $entries[$locale][] = $entryData;
+                    }
```

`PKPVocabController::getMany()` already drops the `null` the same way, with
`->filter()` (`pkp/pkp-lib#13383`). The one other caller of `getEntryData()`,
`PKPInterestController::getMany()` on `main`, needs no change: it asks
without a language and gets the names as an array, where "0" survives.

The change in `pkp/pkp-lib#14133`, which makes `stripAssocArray()` leave a
`null` alone, was tried first on `main`, on the three apps. It stops the
warning of step 4, but step 3 still shows the blank term, and step 5 still
fails and deletes the keywords.

The fix above was tried on `main`, on the three apps
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/keyword-zero-save-deletes-keywords/fix.diff)):
all steps end as expected and nothing is logged. On OJS "Create New
Version" copies the contributors and keywords, and an exported "0" imports
again. An entry with an empty name no longer appears, and the item saves
with its other keywords. As a neighbour check, the keywords
"`<i>Zea mays</i>`" and "maize" were added with and without the fix: the
terms and every OAI-PMH list were identical.

**Alternatives**

- Skip the `null` in `insertBySymbolic()`: the save works, but the "0" is
  dropped without a word, and the blank term and the warnings stay.
- Guard each reader (`stripAssocArray()`, the plugins, the page template):
  many places, and the save still fails.
- Check the list before the delete in `insertBySymbolic()`, or put the
  delete and the insert in one transaction: the keywords would survive, but
  the save and the publishing would still fail. It is worth a change of its
  own, because any other error between the two also loses the entries.

**What goes with it**

- **3.5**: the first two changes apply as they stand. The third is not
  needed, since the publication `DAO` there reads through
  `getBySymbolic()`.
- **Stored data**: no migration. A "0" still in the database shows again;
  keywords already deleted cannot be restored. A half-published book or
  preprint stays so until an editor unpublishes and publishes it again. A
  version left by a failed "Create New Version" needs its contributors and
  keywords added by hand.
- **Test**: a unit test in pkp-lib that stores "research", "0" and an empty
  name for a publication, reads the list back as "research" and "0", and
  saves the publication again without losing them. One export and import of
  an item with "0" belongs in the test plan.
- **Left as it is**: the Dublin Core records of OJS and OPS leave out a
  subject "0", because their adapters skip values PHP counts as empty.
  OMP's record includes it.

Small: three short changes in pkp-lib that follow an existing pattern, and
a unit test.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/keyword-zero-save-deletes-keywords/walk.js);
  its header gives the commands and the modes: the default takes steps 1
  to 6, `MODE=publish` steps 7 and 8 and the way back, `MODE=round` the
  blank term removed, `MODE=version` "Create New Version", `MODE=import`
  the export and import, `MODE=empty` the empty name, `MODE=nb` the
  neighbour check.
  `bin/try-fix.js` applies and reverts `fix.diff`, or
  [pr-14133.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/keyword-zero-save-deletes-keywords/pr-14133.diff),
  that pull request's change cut to the fix.
- Steps 1 to 6 were walked on `main` and 3.5 on the three apps, steps 7
  and 8 on `main` on the three apps, "Create New Version" and the export
  and import on OJS `main`. For 3.5 the last three were read in the code
  (`lib/pkp/classes/publication/Repository.php` saves through the same
  `DAO` there).
- The way back was walked on `main`: on OMP and OPS "Unpublish" or
  "Unpost", a keyword typed, published again, and the public page answers
  200; on OJS a keyword typed and published.
- The import's control, the same article exported with "research" and
  without "0", imports.
- `MODE=empty` empties the stored name with SQL. The older imports that
  could store one were read (`NativeXmlPKPPublicationFilter` on
  `stable-3_4_0` and at the tag `3_5_0-3`), not walked, nor was an upgrade.
- 3.4 and 3.3, read in the code: `SubmissionKeywordDAO::getKeywords()`
  returns the stored text and `insertKeywords()` has no typed function, so
  neither the `null` nor the error can come up.
- Introduced: `git log -S` gives `getEntryData()` and the typed functions
  to `90918476a2`, whose metadata form already read the entry data.
  `pkp/pkp-lib#11557`, which made entry data the only format of the list:
  [32317b87cf](https://github.com/pkp/pkp-lib/commit/32317b87cffa2d4b17d8550c7b1ecb71aa94ee03)
  on `main` and
  [51e256b560](https://github.com/pkp/pkp-lib/commit/51e256b5608cb5c03b125465e90e986f02252c26)
  on 3.5, first released in 3.5.0-4. Before it only `edit()` turned the
  list into entry data; `publish()` and `version()` wrote plain text back.
- Unverified: which keywords cause the 29,769 warnings in seven days that
  the pkp issue counts on one production site. A "0" and an empty name both
  give that log line.
- Tips: `main` OJS 72ce089930 (lib/pkp 63c92db834), OMP fdaa061ad7 and OPS
  02762db6f4 (lib/pkp d08e06d6ca); 3.5 OJS f773b2bdae, OMP 2b54ca0344 and
  OPS a01504111a (lib/pkp f8d3de8bd3); 3.4 OJS e6d9c737b2, OMP 3a0c0b1919
  and OPS 7fd94024c1 (lib/pkp 02ad930c96); 3.3 OJS 57a4f64f2a, OMP
  09af213a7b and OPS 85536745d3 (lib/pkp d37257454f).
- PHP 8.3, PostgreSQL. MySQL not checked; nothing in the path depends on
  the database.
