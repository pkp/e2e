# Changing or removing an article's DOI on the DOIs page leaves its OAI-PMH datestamp unchanged

- **Severity** medium
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: none (code; no DOIs page, a DOI is saved with the publication)
- **Introduced** `pkp/pkp-lib#7350` for `pkp/pkp-lib#7014` · [75f5c71339](https://github.com/pkp/pkp-lib/commit/75f5c713391f663bef74c309242ff38d40e10c74) · 2021-06-08 · Erik Hanson (ewhanson)
- **Upstream** pkp/pkp-lib#12958 (open), this report's origin, which gives no steps; no pull request refers to it
- **Tracked in** spec U19 [A29](https://github.com/pkp/e2e/blob/main/docs/specs/U19-oai-pmh.md#a29); [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#12958`, for its DOI case; the contributor case of the same issue is tracked in [pkp-lib-13074-contributor-edit-keeps-last-modified](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-13074-contributor-edit-keeps-last-modified.md)
- **Checked** 2026-12-11, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5

## Summary

An editor corrects a published article's DOI on the DOIs page ("Edit",
a new DOI, "Save"), or empties the box to remove it. The article's
OAI-PMH record shows the new DOI, or none, at once, but its datestamp
keeps the time it had before the save. Adding a DOI where there was
none does move the datestamp.

A harvester that asks only for the records changed since its last
visit (OAI-PMH `from`) never fetches the record again. It keeps the old
DOI, or one the journal removed, and links readers to it. Until 3.3 a
DOI was saved with the article itself, which moved the datestamp; the
DOIs page that came with 3.4 changes the DOI alone.

It happens with the journal's "DOI Versioning" setting at "No" (all
versions share one DOI), the default. With "Yes", a changed article
DOI is saved through the article and the datestamp moves. Presses and
preprint servers are not listed because their datestamp already
ignores every edit of a published item
([pkp-e2e#280](https://github.com/pkp/e2e/issues/280)).

## Impact

- **Lost:** besides the OAI-PMH record, the article's "last modified"
  date stays old where other services read it: the REST API's
  `lastModified`, the date of the article page's `DC.Date.modified` tag
  (which gives the day only, so it is stale only for a change on a
  later day than the last save), and the "Updated" date of a later
  DataCite deposit. A Crossref deposit is not affected: it is sent by
  the DOI's own status and carries the time it is made.
- **Who:** only OJS, for each article whose DOI is corrected or removed
  after publication.
- **Way round:** "Save" on the article's "Title & Abstract", even with
  nothing changed. On `main` and 3.5 a published version's form saves
  in place, without unpublishing or a new version; on 3.4 a published
  version cannot be edited, so it takes "Unpublish" and "Publish".

Medium: the way round is cheap on `main` and 3.5, but nothing tells the
editor to use it, so the record stays silently stale; the narrow reach
(post-publication DOI changes only) keeps it from high.

## Steps to reproduce

Preconditions: PKP's default test dataset, OJS `main`, journal
`publicknowledge`. Its DOIs are on for articles, with "DOI Versioning"
at "No" and no prefix. No article in the dataset has a DOI: every row
of the DOIs page reads "Needs DOI" or "Unpublished". Nothing is
created. The steps use submission 17, "Antimicrobial, heavy metal
resistance and plasmid profile of coliforms isolated from nosocomial
infections in a hospital in Isfahan, Iran", published in Vol. 1 No. 2
(2014); its current and only publication is 18 (`currentPublicationId`
at `/index.php/publicknowledge/api/v1/submissions/17`, signed in).

1. Signed out, open
   `/index.php/publicknowledge/oai?verb=GetRecord&metadataPrefix=oai_dc&identifier=oai:ojs2.localhost:article/17`
   (`ojs2.localhost` is `[oai] repository_id` in the dataset's
   `config.inc.php`) and note `<datestamp>`. No `<dc:identifier>` holds
   a DOI.
2. Sign in as `dbarnes` and open "DOIs" in the side menu. The page says
   "DOIs cannot be assigned unless you provide your assigned DOI
   prefix. Add DOI prefix."; a DOI typed by hand is still saved.
3. On the row of submission 17 press "Show more details about 17",
   then "Edit", type `10.1234/lr1211d.a` in the "Article" box and press
   "Save".
4. Open the address of step 1 again.
5. Back on the DOIs page, open the same row, press "Edit", change the
   box to `10.1234/lr1211d.b` and press "Save".
6. Open the address of step 1 again.
7. Back on the DOIs page, open the same row, press "Edit", empty the
   box and press "Save".
8. Open the address of step 1 again.

**Expected:** step 4 shows the time of step 3's save as the datestamp,
step 6 the time of step 5's save, and step 8 the time of step 7's.

**Observed:** step 4 does; steps 6 and 8 show the new DOI and no DOI,
but keep the datestamp of step 3's save (saves made at 13:38:15,
13:38:22 and 13:38:28 UTC):

```
step 1   2026-12-10T23:06:36Z   no DOI
step 4   2026-12-11T13:38:15Z   <dc:identifier>10.1234/lr1211d.a</dc:identifier>
step 6   2026-12-11T13:38:15Z   <dc:identifier>10.1234/lr1211d.b</dc:identifier>
step 8   2026-12-11T13:38:15Z   no DOI
```

The publication's `"lastModified"` in the REST API
(`/index.php/publicknowledge/api/v1/submissions/17/publications/18`,
signed in) stays at "2026-12-11 13:38:15" the same way.

## Cause

OJS's datestamp is `GREATEST(a.last_modified, i.last_modified, p.last_modified)`
(`APP\oai\ojs\OAIDAO`), the latest date of the article's submission,
issue and publication rows. A DOI lives in a row of its own, `dois`,
which the publication references by `doi_id`, and changing or removing
that row writes none of the three dates.

On the DOIs page "Save" sends `/api/v1/dois/{doiId}` as a `PUT` with
the new DOI, or as a `DELETE` for an emptied box (a POST with
`X-Http-Method-Override`).
`PKP\API\v1\dois\PKPDoiController::edit()` and `delete()`, given no
`pubObjectType`, call `PKP\doi\Repository::edit()` and `delete()`,
which write the `dois` row through the DAO and nothing else. Adding a
first DOI takes another road: the page creates the DOI and then saves
the publication with its `doiId`, through
`PKP\publication\Repository::edit()`, which calls `stampModified()`.

With "DOI Versioning" at "Yes" the page sends `pubObjectType`, and the
controller creates a new DOI and saves it on each carrying object
through that object's repository. For an article DOI that is the
publication's `edit()`, which sets the date. For a galley DOI it is
`PKP\galley\Repository::edit()`, which sets no date, so a galley's DOI
changed with versioning at "Yes" leaves the datestamp too (code).

Before 3.4 a DOI was a field of the publication, saved with the
publication's "Identifiers" form through `PKPPublicationService::edit()`,
which sets the date. The DOI refactor of 75f5c71339 moved DOIs into
their own table and added the DOIs page, whose edits never reach the
publication.

Reach:

- Every reader of OJS's datestamp: GetRecord, ListRecords,
  ListIdentifiers and their `from` and `until`, for every metadata
  format (GetRecord walked; the rest share the query, read in the
  code).
- The publication's `lastModified`, read by the REST API, the Dublin
  Core Meta plugin's `DC.Date.modified` (`DublinCoreMetaPlugin.php`
  line 122, as `Y-m-d`) and `DataciteXmlFilter`'s "Updated" date
  (line 641) (`lastModified` walked, the others read in the code).
- A galley's DOI (`dc:relation` of the article's record) and an issue's
  DOI (`dc:source` of every article in the issue), edited on the DOIs
  page with versioning at "No", the same way (read in the code; the
  dataset enables article DOIs only).
- OMP and OPS: the same repository methods set no date, but their
  datestamp reads only the submission's date, which no publication
  save moves:
  [U19-A18](https://github.com/pkp/e2e/blob/main/docs/issues/U19-A18-oai-datestamp-stays-after-edit-republish.md).
  Once that fix lands, a DOI edit there needs the same update.
- Stored data: `publications.last_modified` is older than the last DOI
  change of every article whose DOI was edited or removed this way.

## Proposed fix

Recommended, tried on `main` (OJS): when a DOI's identifier changes or
the DOI is removed, update the `last_modified` date of the objects that
carry it, in `PKP\doi\Repository`, with an app override for the app's
own object types
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/doi-edit-keeps-oai-datestamp/fix.diff)):

```diff
 // lib/pkp/classes/doi/Repository.php
     public function edit(Doi $doi, array $params)
     {
         …
         $this->dao->update($newDoi);
+
+        // The identifier is part of the published record of every object carrying it
+        if ($newDoi->getData('doi') !== $doi->getData('doi')) {
+            $this->stampAssignedObjects($doi->getId());
+        }
     }
     public function delete(Doi $doi)
     {
         Hook::call('Doi::delete::before', [$doi]);
+        // Before the delete, which clears the objects' reference to the DOI
+        $this->stampAssignedObjects($doi->getId());
         $this->dao->delete($doi);
 …
+    protected function stampAssignedObjects(int $doiId): void
+    {
+        DB::table('publications')
+            ->where('doi_id', $doiId)
+            ->update(['last_modified' => Core::getCurrentDate()]);
+    }
```

OJS's `APP\doi\Repository` overrides `stampAssignedObjects()` to also
update the publications of galleys carrying the DOI and the issue
carrying it, whose date the datestamp reads too. With versioning at
"No" every version of an article shares the DOI, so each of them is
updated. The repository is where the rule belongs: the DOIs page and
any plugin save DOIs through it. Updating only when the identifier
changes keeps status writes out: "Mark DOIs Registered", "Mark DOIs
Unregistered", and the Crossref and DataCite deposits that record
their result through `edit()` change nothing in the record.

Tried on OJS `main`: with the fix, step 6 shows the datestamp
2026-12-11T13:42:44Z, the time of step 5's save, and step 8
2026-12-11T13:42:50Z, that of step 7's; the publication's
`"lastModified"` moves with it. The neighbour check, a DOI added and
then "Mark DOIs Registered" under "Bulk Actions", left the datestamp at
the time of the add, with the fix and without it, and the other
articles' records kept theirs.

The one-column update has no precedent in pkp-lib today: a parent's
date is otherwise set by `stampModified()` on the data object before a
full save. The
[pkp-lib-13074 report](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-13074-contributor-edit-keeps-last-modified.md)
proposes the same update for contributors, as
`Repo::publication()->stampModified()`; if the team takes that, the
publication part here calls it.

**Alternatives**

- Make the DOIs page always send `pubObjectType`, as it does with "DOI
  Versioning" at "Yes", so an article DOI edit goes through the
  publication: the controller then moves only the minor versions of
  one major version to a new DOI (`getMinorVersionsWithSameDoi()`), so
  with versioning at "No" the other major versions would keep the old
  identifier, and a galley DOI would still go through
  `Galley\Repository::edit()`.
- `Repo::publication()->edit($publication, [])` for each carrying
  publication, as adding a first DOI does: it sets the date, but saves
  the whole publication, fires the `Publication::edit` hook and logs
  "metadata updated" for a DOI change.
- A `last_modified` column on `dois`, read by the OAI query: a schema
  change and a fourth date in the `GREATEST`, for the same result.

**What goes with it**

- OMP's (publication formats, chapters, submission files) and OPS's
  (galleys) overrides of `stampAssignedObjects()`, the same few lines
  as OJS's, which matter once U19-A18's fix makes their datestamp read
  the publication's date. Not in fix.diff and not tried.
- Left out: a galley's DOI changed with versioning at "Yes". The
  controller moves the galleys to the new DOI before it deletes the old
  one, so `stampAssignedObjects()` finds no galley on the old DOI; the
  save that misses the date is `Galley\Repository::edit()`, which sets
  none for any galley change (the pkp-lib-13074 report names galleys
  in its reach). Updating the publication's date there when the
  galley's `doiId` changes would cover it; not in fix.diff.
- Left out: peer review DOIs, which no OAI-PMH record shows.
- No data repair: the time of a past DOI change is not stored.
- Guard: a unit test on `Doi\Repository::edit()` that the carrying
  publication's `lastModified` moves for a new identifier and stays
  for a status change, and an e2e check that a DOI edited on the DOIs
  page moves the article's OAI-PMH datestamp.

Medium: it is not the one-line copy of the add path it may look like.
It is new code in pkp-lib plus an override in each app (OJS's covering
galleys and issues, OMP's formats, chapters and files, OPS's galleys),
in four repositories, with a unit test.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/doi-edit-keeps-oai-datestamp/walk.js)
  with its
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/doi-edit-keeps-oai-datestamp/lib.js),
  run with
  `node bin/probe.js ojs shared/playwright/checks/issues/doi-edit-keeps-oai-datestamp/walk.js`
  (`MODE=nb` in front for the neighbour check alone) on an install
  loaded from PKP's default test dataset (pkp/datasets 3369007d, dumps
  built 2026-12-10), PostgreSQL, PHP 8.3.36, as `dbarnes`. It reads
  the OAI-PMH record signed out, as a harvester does, and beside each
  read the publication's REST address and the stored dates.
- Tips walked: OJS `main` 8e9a4c06ac (pkp-lib 6d030f98dd, ui-library
  964319d1); OJS `stable-3_5_0` de74352074 (pkp-lib ce61febf00,
  ui-library da8eeb50). 3.5 showed the same: the datestamp stayed at
  2026-12-11T13:39:46Z, the time the DOI was added, through the change
  (13:40:21 UTC) and the removal (13:40:57 UTC).
- Fix trial on OJS `main`: the walk and the neighbour check with the
  fix in, then the neighbour check again without it. With the fix the
  DOI was added at 13:44:52 UTC and marked registered at 13:44:57;
  without it, added at 13:45:15 and marked registered at 13:45:21. Both
  times the datestamp stayed at the second of the add, and `article/1`
  kept 2026-12-10T23:06:36Z through every run.
- The way round: the pkp-lib-13074 report's kept walk, run again on
  OJS `main` the same day, saved the published version's "Title &
  Abstract" with nothing changed and moved the `article/17` datestamp
  to the second of the save. 3.4: pkp-lib `stable-3_4_0` refuses a save
  of a published publication (`api.publication.403.cantEditPublished`).
- 3.4 (code): OJS `upstream/stable-3_4_0` 792fe5d38b, pkp-lib
  `stable-3_4_0` c0bff44f51, ui-library ab1cff85.
  `classes/doi/Repository.php` `edit()` and `delete()` are as on
  `main`; `api/v1/dois/PKPDoiHandler.php` `edit()` takes the same
  default path without `pubObjectType`; `DoiListItem.vue` `editDoi()`
  sends `pubObjectType` only with `versionDois`; `OAIDAO.php` reads the
  same `GREATEST`; `Dc11SchemaArticleAdapter.php` prints the DOI.
- 3.3 (code): OJS `upstream/stable-3_3_0` 8c435cf489, pkp-lib
  `stable-3_3_0` 1b0700cb7f: the DOI plugin adds its fields to the
  `publicationIdentifiers` form (`DOIPubIdPlugin.inc.php`
  `addPublicationFormFields()`).
- Introduced: `git blame` on `Doi\Repository::edit()` gives 75f5c71339
  ("pkp/pkp-lib#7014 Major refactor to DOI management"), which created
  it; pull request `pkp/pkp-lib#7350` (ewhanson, branch `i7014_dois`)
  was closed and the branch merged by hand as 58497857a4 on
  2022-02-15.
- Upstream search 2026-12-11, pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops
  and pkp/ui-library, issues and pull requests, open and closed:
  nothing about a DOI edit and the datestamp. `pkp/pkp-lib#7713`
  (closed, the publication's date added to OJS's query) and
  `pkp/pkp-lib#13074` (contributors) are neighbours. A change to the
  journal itself, such as its name in `dc:source`, does not move the
  datestamp either; that is a separate question, which
  `pkp/pkp-lib#7527` (open) raises, and this report leaves it out.
- Not driven: galley and issue DOIs, ListRecords and ListIdentifiers,
  the `from` filter, `DC.Date.modified`, the DataCite "Updated" date,
  OMP and OPS (U19-A18 first), "DOI Versioning" at "Yes" (read in the
  code above), and MySQL.
- Unverified: how often journals correct or remove a DOI after
  publication; the code gives no figure.
