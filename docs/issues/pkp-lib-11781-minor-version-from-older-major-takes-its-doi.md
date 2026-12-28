# A "Minor Revision" copied from version 1.0 when 2.0 exists becomes 2.1 with 1.0's DOI

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - ore: OJS (code; `ore` is the OJS branch the ORE project runs in production until 3.6)
  - 3.5: none (code; no minor versions)
  - 3.4: none (code; as 3.5)
  - 3.3: none (code; as 3.5)
- **Introduced** `pkp/pkp-lib#11625` for `pkp/pkp-lib#10553` · [9070e1f3c4](https://github.com/pkp/pkp-lib/commit/9070e1f3c4c3855976e7e4c90ddf6fd0e3637133) · 2025-07-02 (merged 2025-09-16) · Bozana Bokan (bozana), on the version numbers of `pkp/pkp-lib#10810` for `pkp/pkp-lib#10669` · [958592a159](https://github.com/pkp/pkp-lib/commit/958592a15966ca41ce8b02cfe655b74d7f554241) · 2025-05-30 · Dimitris Efstathiou (defstat)
- **Upstream** pkp/pkp-lib#11781 (open), this report's origin; no pull request names it
- **Tracked in** [`docs/tracking/pkp-lib-triage.md`](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), the row of `pkp/pkp-lib#11781`
- **Checked** 2026-12-28, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

With "DOI Versioning" set to "Yes", each major version of a published
work has a DOI of its own, and its minor versions share it. The "Create
New Version" window opens with the version created last as the source and
"Minor Revision" chosen. An editor who picks 1.0 as the source while 2.0
exists, and changes nothing else, gets a version named 2.1 that keeps
the DOI of 1.0.

Once 2.1 is published, the work's public page shows the DOI of 1.0. The
DOI of 2.0 disappears from the DOIs page and from a journal's Crossref
export. No screen warns the editor. A further minor version copied from
2.0 gives the work's page, the DOIs page and the export the right DOI
again, but 2.1 itself keeps the DOI of 1.0.

"DOI Versioning" is "Yes" by default on a preprint server and "No" on a
journal and a press.

## Impact

- **Lost:** the right DOI on the version readers are shown first. On a
  journal that exports to Crossref, readers of version 2.0's own page
  also see a DOI that the export no longer holds.
- **Who:** an editor or manager who picks an older major version as the
  source in the "Create New Version" window. On a journal or press it
  also happens without picking a source: if an Author's Original was
  created after Version of Record 1.0, pressing "Create New Version" on
  1.0 and then "Confirm" makes Version of Record 1.1 with the Author's
  Original's DOI.
- **Way round:** choose "Major Revision" for such a copy. If 2.1 already
  exists, publish a 2.2 copied from 2.0. The page of 2.1 goes on showing
  the DOI of 1.0: typing 2.0's DOI for 2.1 on the DOIs page is refused as
  already in use.

Medium: the public DOI is wrong and nobody is told, but it takes a copy
from an older version or another stage, and a further version corrects
the work's page. It would be high if the work's page could not be
corrected on screen.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, `main`. `publicknowledge` has DOIs on for
  the work itself and no DOI prefix.
- A published work whose one version is 1.0. OJS: submission 17,
  "Antimicrobial, heavy metal resistance and plasmid profile of
  coliforms isolated from nosocomial infections in a hospital in
  Isfahan, Iran". OMP: submission 14, "From Bricks to Brains: The
  Embodied Cognitive Science of LEGO Robots". OPS: submission 2, "The
  Facets Of Job Satisfaction: A Nine-Nation Comparative Study Of
  Construct Equivalence".

Setting up:

1. Sign in as `dbarnes`.
2. Settings › Distribution › "DOIs" › "Setup": type `10.1234` in "DOI
   Prefix", choose "Yes" under "DOI Versioning" (already chosen on OPS)
   and press "Save".
3. Open "DOIs" in the side menu, tick the work, choose "Bulk Actions" ›
   "Assign DOIs" and confirm.
4. Open the work's workflow and choose "Create New Version" in the side
   menu. Choose "Revision Significance" "Major Revision" and press
   "Confirm". The workflow opens version 2.0.
5. Press "Publish" ("Post" on OPS) and confirm. On OJS the panel "Review
   Publishing Details" comes first: change nothing in it and press
   "Confirm".
6. Open "DOIs", expand the work's row and press "View all". Note the DOI
   of 2.0, which it was given when it was created.

The copy from the older version:

7. In the workflow, choose "Create New Version" again. Under "Which version should
   metadata be copied from?" choose "Version of Record 1.0" ("Author's
   Original 1.0" on OPS). Leave "Publication Stage" and "Minor Revision"
   as they are and press "Confirm".
8. Publish it as in step 5.
9. Open "DOIs", expand the work's row and press "View all".
10. Open the work's public page.

**Expected.** Step 7 does not let a copy of 1.0 become a minor version
of 2. A minor version is only possible from the newest major version of
its stage (`pkp/pkp-lib#11781`), so "Minor Revision" cannot be chosen
for 1.0. Every major version keeps its own DOI in "View all".

**Observed.** Step 6 on OJS:

```
Version of Record 1.0 (2026-12-27)   Article   10.1234/5ddjr711   Unregistered
Version of Record 2.0 (2026-12-28)   Article   10.1234/hfe6z133   Unregistered
```

Step 7 creates "Version of Record 2.1" ("Author's Original 2.1"). Step 9:

```
Version of Record 1.0 (2026-12-27)   Article   10.1234/5ddjr711   Unregistered
Version of Record 2.1 (2026-12-28)   Article   10.1234/5ddjr711   Unregistered
```

Step 10: the public page reads "DOI: https://doi.org/10.1234/5ddjr711",
the DOI of 1.0. The page of version 2.0 still reads
"https://doi.org/10.1234/hfe6z133". OMP and OPS behave the same.

Control: a "Minor Revision" copied from 2.0 keeps the DOI of 2.0.

## Cause

`PKP\publication\Repository::version()`
(`lib/pkp/classes/publication/Repository.php`, lines 416-450) builds the
new version from two sources that need not agree.

- **The number** comes from the stage. Line 437 asks
  `Submission\Repository::getNextAvailableVersion()`, which takes the
  highest version of the chosen stage and, for a minor revision, adds
  one behind the dot. It never looks at the version being copied.
- **The DOI** comes from the version being copied. The new version is a
  clone of it, and line 446 clears the DOI only for a major revision.
  The same line decides `clearIdentityMetadata()`, so the copy also keeps
  the journal title, publisher and ISSNs recorded when 1.0 was published
  (code).

Nothing checks that the two belong together. The "Create New Version"
window
(`lib/ui-library/src/pages/workflow/composables/useWorkflowVersionForm.js`,
`updateMinorOptionAvailability()`) offers "Minor Revision" as soon as
the stage has any version. `PKPSubmissionController::versionPublication()`
passes the choice on unchecked.

9070e1f3c4 made minor versions keep their source's DOI, so that all
minor versions of a major version share one. Its author noted then that
"a minor version can only be created from the last mature stage", and
that this was "still not implemented" (`pkp/pkp-lib#10553`, 2025-09-17).

Reach ("code" marks a case read in the code only):

- **Another stage** (on screen, OJS and OMP; the example under Impact).
  "Which version should metadata be copied from?" is preset to the
  version created last, whatever its stage. "Publication Stage" is preset
  to the stage of the version shown in the workflow.
- **A window left open** (on screen, OJS and OPS). The window is open on
  1.0 while a colleague creates 2.0. "Confirm" then makes 2.1 with the
  DOI of 1.0.
- **The DOIs page** (on screen). "View all" lists the newest minor
  version of each major version (`DoiListPanel.vue`, `getVersions()`),
  so 2.0 and its DOI are not shown.
- **Crossref, a journal** (on screen, "Export DOIs"). The file has a
  record for 1.0 and one for 2.1, both with the DOI of 1.0, and the
  second says it "isVersionOf" its own DOI.
  `getLatestMinorPublicationsForDoiDeposit()` takes the newest minor
  version of each major version, so 2.0's DOI is in no record.
- **Crossref, a preprint server** (code). The file has a record for every
  posted version, so 2.0's DOI stays in it. A press has no Crossref
  plugin.
- **Galleys, publication formats, chapters and book files** follow the
  same test in each app's `Repository::version()`, so their DOIs are
  copied from the older version too (code).
- **"Send to Text Editor"** creates versions through the same form and
  request (code).
- **"DOI Versioning" "No"**: all versions share one DOI, so no DOI is
  wrong. A copy of 1.0 is still named 2.1 (code).

## Proposed fix

Allow a minor revision only when the version copied belongs to the
newest major version of the chosen stage:

- **The rule**, in pkp-lib beside `getNextAvailableVersion()`:

  ```php
  public function allowsMinorVersionFrom(Submission $submission, Publication $source, VersionStage $versionStage): bool
  {
      $sourceVersion = $source->getVersion();
      $newestMajor = $this->getAllVersionsByPublication($submission)
          ->filter(fn (PublicationVersionInfo $version) => $version->stage === $versionStage)
          ->max('majorNumbering');

      return $sourceVersion?->stage === $versionStage && $sourceVersion->majorNumbering === $newestMajor;
  }
  ```

- **The request.** `versionPublication()` applies the rule to the stage in
  the request or, when it has none, to the source's own stage, as
  `version()` does. It refuses other minor revisions with a 400 and
  `{versionIsMinor: [message]}`, the shape of every refused form request.
  The window already shows such a message under its field. The message is
  a new text in `locale/en/submission.po`.
- **The window.** `useWorkflowVersionForm.js` applies the same rule and
  checks again when the source changes. "Minor Revision" is greyed for
  1.0, as it already is for a stage without versions, and "Major
  Revision" is chosen.

The diff:
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/minor-version-from-older-major-takes-its-doi/fix.diff).

Tried on `main` on OJS, OMP and OPS. With the fix, step 7 greys "Minor
Revision" for 1.0. The copy becomes 3.0, and "View all" lists 1.0, 2.0
and 3.0, each with a DOI of its own. "Confirm" in a window left open on
1.0 shows the new message under "Revision Significance" and creates
nothing. The fix does not change the minor versions that are allowed: a
1.1 copied from 1.0, a 2.1 copied from 2.0, and a 2.2 copied from 2.0
when 2.1 exists all get the same number and share the same DOI as
without it.

**Alternatives**

- Allow only the very newest version of the stage as the source, the
  narrower reading of the issue's title. An unwanted 2.1 could then not
  be replaced by a 2.2 copied from 2.0, although both share one DOI.
- Number the copy after its source (1.0 gives 1.1 beside 2.0). The DOI
  would be right, but the issue says a minor version of an old major
  version is not possible by design.
- Keep the number 2.1 and give it 2.0's DOI. The older metadata would
  still replace 2.0's as a minor change, which the issue rules out.
- Change the window alone. A window left open and an API client would
  still get through.

**What goes with it**

- API clients: `POST …/publications/{id}/version` treats a missing
  `versionIsMinor` as true. A client that copies an older version, or
  copies into another stage, without sending it now gets the 400 and
  must send `false`.
- A source without a stage ("Unassigned version") can no longer be copied
  as a minor revision into a stage that has versions. Today it can. The
  editor chooses "Major Revision" instead.
- The API description, `docs/dev/swagger-source.json` in OJS, is not in
  the diff. Its entry for this request needs the 400 and the condition on
  `versionIsMinor`, which it says "Defaults to true".
- Left out, two places that number a draft and keep the DOI it was copied
  with (code). They need a decision first: which DOI a draft has once its
  stage or major number changes.
  - `Repository::updateVersion()` gives an existing draft another stage,
    from OJS's "Review Publishing Details" and from "Send to Text
    Editor".
  - `Repository::publish()` (lines 670-675) gives a version without a
    stage the next major number. Two such versions, one copied from the
    other, become 1.0 and 2.0 with one DOI. Clearing the DOI there is not
    enough of a fix: a work's first version often has no stage either,
    and its DOI must stay.
- Left out: the window can still open with a source from another stage.
  With the fix "Confirm" then makes a major version with its own DOI.
- Data: an install on `ore` with "DOI Versioning" on may already hold
  versions with an older version's DOI, and so may a test install of
  `main`. The fix does not change them, and the way round leaves 2.1 as
  it is. Whether to repair them is the team's decision. PKP's releases up
  to 3.5 have no version stages, so they hold none.
- `ore`: the diff applies to its code as it stands (a dry run; not tried
  there).
- The guard: a unit test of `allowsMinorVersionFrom()` (same major
  version, older major version, other stage, no stage), and the Steps as
  an e2e scenario.

Medium: a few lines each in pkp-lib and ui-library, a new text, and a
new refusal that API clients can meet.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/minor-version-from-older-major-takes-its-doi/walk.js).
  It takes steps 1-10 on the three apps, each from a freshly loaded
  dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/minor-version-from-older-major-takes-its-doi/walk.js`.
  Other cases run with `WALK=<name>` in front: `stages` (a source from
  another stage), `stale` (a window left open), `export` (the Crossref
  file), `repair` (the way round) and `newest` (the minor versions the
  fix must leave alone).
- Walked: `stages` on OJS and OMP; `stale` on OJS and OPS; `export` and
  `repair` on OJS only. `repair` includes the page of 2.1 and the
  Crossref file after 2.2 was published.
- The fix trial, per app: `node bin/try-fix.js apply <fix.diff> <app>`,
  the steps, `stale`, `newest` and (OJS, OMP) `stages`, `revert`, then
  `newest` again. The script had no step 6 then; the diff has not changed
  since.
- The Crossref file was read from the server's files folder, where
  "Export DOIs" leaves it. It was not sent to Crossref, so what Crossref
  does with it is unverified, as is whether a deposit made while 2.1 was
  current is put right by the next one.
- The walks ran on PostgreSQL and PHP 8.3; MySQL not checked. Tips of
  `main`: ojs `72ce089930` (pkp-lib `63c92db834`, ui-library
  `2d8999b932`), omp `fdaa061ad7` and ops `02762db6f4` (pkp-lib
  `d08e06d6ca`, ui-library `f8f56a674f`); pkp/datasets `b4d5108f`
  (2026-12-27).
- `ore` was read in the code, not walked: ojs `430b5e4fba` (pkp-lib
  `a0df85dbec`, ui-library `fb3d9fdfb7`). `version()`,
  `getNextAvailableVersion()`, `versionPublication()`, the window's
  "Minor Revision" test and the Crossref export are the same there.
  Whether an ORE install has "DOI Versioning" on is not known.
- 3.5, 3.4 and 3.3 were read in the code, not walked. `version()` there
  takes no stage and no significance, adds one to the source's `version`
  number, and on 3.5 and 3.4 clears the DOI of every new version when
  "DOI Versioning" is on (3.3's `version()` has no such test). 3.5's workflow
  always copies the latest version (`useWorkflowActions.js`). Read: 3.5
  pkp-lib `f8d3de8bd3`, 3.4 pkp-lib `02ad930c96` (both
  `classes/publication/Repository.php`), 3.3 pkp-lib `d37257454f`
  (`classes/services/PKPPublicationService.inc.php`).
- Introduced: `git blame` gives line 437's call to 958592a159 (9070e1f3c4
  only renamed its argument) and line 446's `!$isMinorVersion` to
  9070e1f3c4; until then every new version lost its source's DOI under
  "DOI Versioning". The choice of a source came with
  `pkp/ui-library#621` (68972cca, 2025-06-10, Blesilda Ramirez).
- Upstream, searched 2026-12-28 in pkp/pkp-lib, the three app repos and
  pkp/ui-library, by symptom and by `getNextAvailableVersion`,
  `versionIsMinor` and `versionSource`: only `pkp/pkp-lib#11781`.
