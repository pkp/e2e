# Saving the DOI a work already has on the DOIs page is refused with "Some DOI(s) could not be updated"

- **Severity** low
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code; its duplicate check correctly skips the item being edited)
- **Introduced** `pkp/pkp-lib#7014` · [75f5c71339](https://github.com/pkp/pkp-lib/commit/75f5c713391f663bef74c309242ff38d40e10c74) · 2021-06-08 (merged 2022-02-15) · Erik Hanson (ewhanson)
- **Upstream** pkp/pkp-lib#13421 (open), this report's origin; fix in PR pkp/pkp-lib#14072 (main), pkp/pkp-lib#14071 (3.5) and pkp/pkp-lib#14070 (3.4), none merged yet, each the first of the two changes proposed below, without the guard. Searched 2026-12-24
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#13421`
- **Checked** 2026-12-24, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

An editor saves a work's DOI on the DOIs page, and the DOI is the one the
work already has: pasted again with a space after it, or already
corrected in another browser tab. Instead of "DOI(s) successfully
updated", the page says "Some DOI(s) could not be updated". The server
has taken the work's own DOI for another work's. Nothing is lost and
there is nothing to redo, but the editor is told that the save failed.

On MySQL and MariaDB the page also refuses a real correction, a change
between capital and small letters in the DOI. The way round is to empty
the box, save, and type the DOI again.

An ordinary edit does not meet this, because the page sends only the
boxes that changed. A plugin or a program that sends a DOI's current
value to the server is refused every time.

## Impact

- **Lost.** No stored data. The editor may look for another work with the
  same DOI, which does not exist. A plugin or program gets an error for a
  DOI that is already right, and has to treat it as a failed save.
- **Who.** An editor or manager who types DOIs by hand on the DOIs page
  and saves an unchanged DOI, or, on MySQL and MariaDB, changes only its
  letter case. Of plugins, only the one that led to `pkp/pkp-lib#13421`
  is known, a small form where editors pressed "Save" twice; it is not
  named there. None of the plugins that come with the apps does it.
- **Way round.** Only the letter case needs one: two saves, one with the
  box empty and one with the DOI typed again. A DOI that read "Needs Sync"
  comes back "Unregistered", so it has to be deposited or marked
  registered again. A program can compare the DOI with the current one
  and send only a change.

Low: the work has the right DOI, or one that differs only in letter case
and leads to the same place. A widely used plugin that saves unchanged
DOIs would raise it.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main`; square brackets give OMP and
  OPS. DOIs are on there, for "Articles" ["Monographs", "Preprints"]
  only, and no work has a DOI.
- For steps 6 and 7, an install on MySQL or MariaDB.

A space after the DOI:

1. Sign in as `dbarnes` and open "DOIs" in the side menu. Expand
   submission 17, "Antimicrobial, heavy metal resistance and plasmid
   profile of coliforms isolated from nosocomial infections in a hospital
   in Isfahan, Iran" [OMP: 14, "From Bricks to Brains: The Embodied
   Cognitive Science of LEGO Robots"; OPS: 2, "The Facets Of Job
   Satisfaction: A Nine-Nation Comparative Study Of Construct
   Equivalence"]. Press "Edit", type `10.1234/lt24e` in the "Article" box
   ["Monograph", "Preprint"] and press "Save".
2. Press "Edit", add a space after the DOI in the same box and press
   "Save".

Two tabs (OJS and OMP):

3. Reload the DOIs page, open it in a second tab as well, and expand the
   same work in both.
4. In the first tab press "Edit", change the DOI to `10.1234/lt24e-2` and
   press "Save".
5. In the second tab, which still shows `10.1234/lt24e`, do the same.

Letter case (MySQL or MariaDB):

6. Reload the page and expand the work. Press "Edit", change the DOI to
   `10.1234/LT24E-3` and press "Save".
7. Press "Edit", change it to `10.1234/lt24e-3` and press "Save".

**Expected.** Every save shows "DOI(s) successfully updated". The work
has `10.1234/lt24e` after step 2, `10.1234/lt24e-2` after step 5 and
`10.1234/lt24e-3` after step 7.

**Observed.** Steps 1, 4 and 6 show "DOI(s) successfully updated". Steps
2, 5 and 7 show "Some DOI(s) could not be updated", and the box goes back
to what it showed before. No other work has the DOI, yet the server
refuses each of the three saves with this answer:

```
POST /index.php/publicknowledge/api/v1/dois/1   (X-Http-Method-Override: PUT)
400 {"doi":["The given DOI suffix is already in use for another published item. Please enter a unique DOI suffix for each item."]}
```

On PostgreSQL step 7 is saved.

## Cause

`PKP\doi\Repository::isDuplicate()` (lib/pkp `classes/doi/Repository.php`,
line 119) is meant to leave out the DOI record being edited:

```php
$ids = $collector->getIds();
…
if ($ids->has($excludeDoiId) && $ids->count() < 2) {
    return false;
}
```

`getIds()` returns a plain list of record IDs, for example `[0 => 32]`.
`Collection::has()` looks among the keys, not the values, so
`has(32)` is false and the record counts as its own duplicate.
`Repository::validate()` then refuses the DOI.

The DOIs page compares each box with the value it loaded and sends only
the boxes that differ (`DoiListItem.vue`, `saveDois()`). A DOI equal to
the stored one still reaches the server in these ways:

- The server trims the space the editor added (the `TrimStrings`
  middleware in `PKPRoutingProvider`), after the page has seen a
  difference. Checked on screen. 3.4 does not trim, so there the space
  itself is refused as an invalid character.
- The tab's loaded value is out of date. Checked on screen.
- MySQL and MariaDB compare the `doi` column without regard to case
  (`utf8mb3_general_ci` on the test installs), so the new spelling finds
  the work's own record. Checked on screen.
- A plugin calls `Repo::doi()->validate()`, or a program sends
  `PUT api/v1/dois/{id}`, with the current value. The request was
  checked, the plugin call read in the code.

`isDuplicate()` has one caller, `validate()`, which
`PKPDoiController::add()` and `edit()` call. Adding a DOI passes no record
to leave out and is not affected. No other `has()` on a list of IDs was
found in the three apps or pkp-lib.

With "DOI Versioning" "Yes", the default on a preprint server, step 5 is
refused for another reason: step 4 replaced the DOI record, so the second
tab asks for one that is gone (404, "The DOI you requested was not
found."). The fix below does not change that.

## Proposed fix

A proposal; the team decides. Two changes in pkp-lib. In
`Repository::isDuplicate()`, look among the values, which is what the open
pull requests do:

```diff
-        if ($ids->has($excludeDoiId) && $ids->count() < 2) {
+        if ($ids->contains($excludeDoiId) && $ids->count() < 2) {
```

In `PKPDoiController::edit()`, a guard before the DOI record is copied for
one version:

```diff
+        // validate() let the value pass, so a record that has it can only be this one. Compared by the
+        // database, as there: MySQL and MariaDB ignore letter case. It is the same DOI, so edit the
+        // record in place. A copy would be a second record with a DOI other versions may still hold.
+        if (isset($params['doi']) && Repo::doi()->isDuplicate($params['doi'])) {
+            Repo::doi()->edit($doi, $params);
+            $doi = Repo::doi()->get($doi->getId());
+
+            return response()->json(Repo::doi()->getSchemaMap()->map($doi), Response::HTTP_OK);
+        }
+
         // All minor versions of the same submission, version stage and version major have one, the same DOI.
```

The whole diff:
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/own-doi-refused-as-duplicate/fix.diff).

The first change alone cures the steps but brings a new fault, which the
guard prevents. To see it on `main`:

1. Settings › Distribution › "DOIs" › "Setup": type `10.1234` in "DOI
   Prefix", choose "No" under "DOI Versioning" and press "Save".
2. Give submission 17 [14; 2] a DOI on the DOIs page. In its workflow press
   "Create New Version", choose "Major Revision" and press "Confirm".
   Versions 1.0 and 2.0 now share one DOI record.
3. Change "DOI Versioning" to "Yes" and save.
4. On the DOIs page expand the work and press "View all". In "DOIs for all
   versions" press "Edit", add a space after 2.0's DOI and press "Save".

`edit()` then copies the record for 2.0 with the unchanged DOI. Two
records hold the same DOI, and every later save that leaves the DOI as it
is gets refused again.

The guard asks the database, not PHP, whether the DOI is the same. An
exact comparison in PHP would let a change of letter case on MySQL and
MariaDB through to the copy, and those databases take the two spellings
for one DOI. On PostgreSQL the guard sees only an exactly equal DOI, so a
change of letter case there still gives 2.0 a record of its own, as it
does today.

Tried on `main` in the three apps, and on MySQL and MariaDB with OJS:

- Every save in the steps shows "DOI(s) successfully updated" (step 5 on
  OJS and OMP).
- Another work's DOI is still refused.
- After the four steps above both versions keep the one record. On MySQL
  and MariaDB they keep it through a change to capitals too.
- A different DOI typed for 2.0 still gives it a record of its own, and
  1.0 keeps the old one.

**Alternatives**

- Trimming the box in `DoiListItem.vue` before the comparison: it covers
  only the added space.

**What goes with it**

- API: `PUT api/v1/dois/{id}` with the current value answers 200, where it
  answered 400.
- Backport: the first change applies to 3.5 as written and is the same
  line in 3.4. The guard goes before "Copy DOI object data" in 3.5's
  `PKPDoiController::edit()` and in 3.4's `PKPDoiHandler::edit()`, which
  answers with `$response->withJson(…, 200)`. On 3.4 step 2 stays refused,
  because the added space is an invalid character there; the fix cures the
  second tab, the letter case and a program's request.
- Tests: a pkp-lib unit test of `isDuplicate()` (a DOI's own record is
  left out, another record with the same DOI is not), and an e2e scenario
  that saves a DOI again with a space after it.

Small: one word in the shared repository class and a short guard in its
controller, with a unit test.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/own-doi-refused-as-duplicate/walk.js)
  with its
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/own-doi-refused-as-duplicate/lib.js).
  It takes the Steps and reads the stored records after each group. Run
  it on an install loaded from the default dataset with
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/own-doi-refused-as-duplicate/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5). `WALK=neighbour` takes
  the checks of the fix: another work's DOI, and two versions sharing one
  DOI. `WALK=wayround`, on MySQL or MariaDB, takes the way round with a DOI
  that reads "Needs Sync".
- The fix: `node bin/try-fix.js apply shared/playwright/checks/issues/own-doi-refused-as-duplicate/fix.diff ojs omp ops`,
  the same walks, then `revert`. The first line alone is
  [fix-13421.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/own-doi-refused-as-duplicate/fix-13421.diff).
- Walked on PostgreSQL, PHP 8.3, pkp/datasets 3f59659a (2026-12-23), all
  three apps. The tips: `main` OJS 72ce089930 (pkp-lib 63c92db834), OMP
  fdaa061ad and OPS 02762db6f4 (pkp-lib d08e06d6ca); `stable-3_5_0` OJS
  f773b2bdae, OMP 2b54ca034, OPS a01504111a (pkp-lib f8d3de8bd3).
- Steps 6 and 7 were walked on MySQL 8.0 and MariaDB 10.11 on OJS `main`
  feb8569a37 (pkp-lib 9329705245), on a new install's own journal with one
  published article, not on the dataset. Steps 1 to 5 gave the same
  results there. The way round, the fix and its checks were walked on both
  databases. OMP, OPS and 3.5 were not walked on either; they run the same
  pkp-lib code.
- The request a program sends was checked on `main`, 3.5 and 3.4 in the
  three apps on 2026-12-18
  ([walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/sync/pkp-lib-13421/walk.js)):
  a DOI's own value answered 400.
- Code reads. 3.4 (pkp-lib `stable-3_4_0` 02ad930c96, ui-library
  a82664be): `isDuplicate()` has the same line (118) on the same kind of
  list, `PKPDoiHandler::edit()` validates the same way, `saveDois()` sends
  the changed boxes, and there is no `TrimStrings`. 3.3 (pkp-lib
  `stable-3_3_0` d37257454f, OJS 57a4f64f2a):
  `PKPPubIdPlugin::checkDuplicate()` passes the edited item's ID to
  `pubIdExists()`, whose query leaves it out.
- Introduced: `git blame` on line 119 names 75f5c71339, where `getIds()`
  already returned a plain list.
- Upstream: searched issues and pull requests, open and closed, in
  pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops and pkp/ui-library for the two
  messages, `isDuplicate`, `doiSuffixCustomIdentifierNotUnique`, and a
  DOI's letter case and trailing space. No second issue about this fault.
- Two other reports touch the same check and are other faults:
  `pkp/pkp-lib#13592` (a deleted item's DOI stays taken) and
  `pkp/e2e#233` (the page never shows the server's reason).
- Plugins: no PHP file under the plugin folders of the three apps, on
  `main` and 3.5, calls `Repo::doi()->validate()` or `isDuplicate()`.
  Unverified: whether a plugin from the plugin gallery does, or sends an
  unchanged DOI to the API.
