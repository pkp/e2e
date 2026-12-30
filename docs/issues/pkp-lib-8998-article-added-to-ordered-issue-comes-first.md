# An article added to an issue already in order goes to the top of its section

- **Severity** low
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS (code)
- **Introduced** `pkp/ojs#2457` for `pkp/pkp-lib#2072` · [88aba9a0cb](https://github.com/pkp/ojs/commit/88aba9a0cb9a46881fdb0c2b46c3f311d98be7d5) · 2019-06-26 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#8998 (open), this report's origin, covering also a second fault: articles that nobody has put in order change places ([pkp/e2e#1313](https://github.com/pkp/e2e/issues/1313))
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#8998`
- **Checked** 2026-12-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

An editor puts an issue's articles in order with "Order" and "Done", and
later publishes another article into the same issue. The new article
should come last in its section. Instead it goes to the top, above the
articles the editor had placed, on the issue's public page and on its
"Table of Contents" tab.

No message says so. The article itself is published correctly, and the
editor can drag it into place, but has to do that again after every
article they add. Journals that keep adding articles to an issue they have
already published meet it each time. An article scheduled into a future
issue that is already in order lands at the top too, where the editor can
still move it before readers see it.

## Impact

- **Lost**: the new article's right place. It stands above the others, in
  public, until the editor notices and moves it. The saved order of the
  other articles is not lost.
- **Who**: editors who add an article to an issue after ordering it, and
  the readers of that issue.
- **Way round**: on the issue's "Table of Contents", press "Order", drag
  the new article into place and press "Done".

Low: one article stands in the wrong place, and the editor can put it
right on screen. It would be medium if the saved order of the other
articles were lost too, or if the new article could not be moved.

## Steps to reproduce

Preconditions: PKP's default test dataset for OJS `main` (or
`stable-3_5_0`). Its current issue, "Vol. 1 No. 2 (2014)", holds two
articles in the section "Articles". Submissions 5 and 6 belong to the same
section, are in Production and are in no issue.

1. Sign in as `dbarnes`. Under "Issues" › "Back Issues", open the issue's
   "Edit", then "Table of Contents".
2. Press "Order", drag "Antimicrobial, heavy metal resistance…" above "The
   Signalling Theory Dividends", and press "Done".
3. Open submission 5, "Genetic transformation of forest trees". Under
   "Publication", open "Title & Abstract" and press "Schedule For
   Publication".
4. In "Review Publishing Details", choose "Version of Record (VoR)" as the
   "Publication Stage", keep "Assign To Current/Back Issue", choose "Vol. 1
   No. 2 (2014)" and press "Confirm". [3.5: the window asks only for the
   issue; choose it and press "Save".]
5. In the next window, "All publication requirements have been met.", press
   "Publish".
6. Signed out, open `/index.php/publicknowledge/en/issue/current`.
7. Repeat steps 3 to 6 with submission 6, "Investigating the Shared
   Background…".

**Expected**: the added articles follow the ones already in order, as they
did up to OJS 3.1:

```
step 6:  Antimicrobial, heavy metal resistance…
         The Signalling Theory Dividends
         Genetic transformation of forest trees

step 7:  Antimicrobial, heavy metal resistance…
         The Signalling Theory Dividends
         Genetic transformation of forest trees
         Investigating the Shared Background…
```

**Observed**: each added article is above them:

```
step 6:  Genetic transformation of forest trees
         Antimicrobial, heavy metal resistance…
         The Signalling Theory Dividends

step 7:  Genetic transformation of forest trees
         Investigating the Shared Background…
         Antimicrobial, heavy metal resistance…
         The Signalling Theory Dividends
```

The "Table of Contents" tab shows the same order. An article that was in
the issue at "Done" keeps its place when it is unpublished and published
again.

## Cause

The place of an article in its section is the `seq` of its publication. It
starts at 0 (pkp-lib's `schemas/publication.json`). "Done" numbers each
section's articles 1, 2, 3… in pkp-lib's
`OrderCategoryGridItemsFeature::_saveRowsInCategoriesSequence()`, and
`TocGridHandler::setDataElementInCategorySequence()` stores each number.

Publishing an article into an issue sets its issue, status and date
(`APP\publication\Repository::setStatusOnPublish()`), but never its `seq`.
The added article keeps 0, and the list sorts by `seq` ascending
(`ORDERBY_SEQUENCE` in pkp-lib's `classes/submission/Collector.php`), so 0
comes before the editor's 1. Several added articles all have 0, so nothing
sets their order among themselves.

Up to OJS 3.1, scheduling an article gave it the last place: the form set
`REALLY_BIG_NUMBER` and called `resequencePublishedSubmissions()`.
`pkp/ojs#2457`, which brought in versions, removed both.

The same gap elsewhere:

- "Remove" on the "Table of Contents" sets the number back to 0. The
  article comes first when it is published into the issue again (seen on
  screen).
- An article moved to another section keeps its old number, which says
  nothing about its place among the articles there. On `main`, "Section" on
  the "Publication Settings" page of a published article with number 2 was
  changed to "Reviews" and later back. The article had 2 throughout, and took
  its old place again between 1 and 3 (seen on screen). 3.5 has "Section" on
  the "Issue" page and accepts the change too; 3.4 and 3.3 refuse to edit a
  published article (read in the code).
- An article moved to another issue keeps its number in the same way (read
  in the code).
- The native XML import stores the number the file gives
  (`NativeXmlPKPPublicationFilter::handleElement()`). An article imported
  into an existing issue comes first with 0, and can tie with another article
  with any other number (read in the code).
- The Quick Submit plugin has its own numbering, meant to put the article
  last. Its loop reads the new article's number instead of the others'
  (`QuickSubmitForm.php` in `pkp/quickSubmit`), so every article it adds
  gets 1 and ties with the first (read in the code).

OMP and OPS have no issues, and none of their screens uses this order.

## Proposed fix

Ask first about the work already started: in `pkp/pkp-lib#8998` a team
member wrote on 2024-05-24 of working on a fix that numbers the article when
it is assigned to an issue. The thread does not say what became of it, and no
pull request names the issue.

A proposal for the team: give an article the last place in its section when
it is published or scheduled into an issue, or moved to another issue or
section
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/article-added-to-ordered-issue-comes-first/fix.diff),
in OJS's `classes/publication/`). Its three parts:

1. `DAO::getNextSeq($issueId, $sectionId)`, new, returns the section's
   highest number plus one, or 0 while nobody has put the section in order.
   Authors, funders and data citations have a `getNextSeq()` for the same
   purpose.
2. `Repository::setStatusOnPublish()` uses it for a publication that has no
   number yet:

   ```php
   if ($publication->getData('issueId') && !$publication->getData('seq')) {
       $publication->setData(
           'seq',
           $this->dao->getNextSeq((int) $publication->getData('issueId'), (int) $publication->getData('sectionId'))
       );
   }
   ```

3. `Repository::edit()`, a new override, drops the old number when the issue
   or section changes. A published or scheduled article gets the next number
   in the new place; any other gets 0, and its number when it is published.
   An edit that sets `seq` itself, as "Done" does, is left alone.

Part 3 is a decision for the team. In the same thread a team member noted
that an article keeps its number when its section changes, and was not sure
that anything should change there. Parts 1 and 2 alone give the Expected (by
the code; the trial had all three). Recommended: take part 3 too. Part 2
numbers only an article that has 0, so without part 3 an article that comes
from another ordered issue or section still lands at its old number. The
price is that an article moved away and back comes last instead of taking its
old place again.

The repository is the right place because four callers go through it: the
workflow, the REST API, the publishing or unpublishing of a whole issue, and
the scheduled publishing task. The native XML import does not (see "What goes
with it").

Tried on OJS `main`, with all three parts:

- The Steps show the Expected.
- An article that was removed and published again came last, and so did one
  moved to "Reviews" and back.
- In an ordered issue, an article unpublished and published again kept its
  number and its place, as it should.
- In an issue nobody has put in order, a newly published article still got
  0, as it should.

**Alternatives**

- Number the article when it is assigned to an issue, as in the thread. An
  assigned article that is not published or scheduled yet is not on the "Table
  of Contents", so "Done" does not number it again. Its number can then be the
  same as one given later. An article taken off with "Remove" also stays
  assigned to the issue, so publishing it there again would not number it.
- Sort 0 after the other numbers in the collector. It is shorter, but
  articles added later still have no order among themselves, and a moved
  article keeps its old number.
- Number articles in every issue, as OJS 3.1 did, not only where an editor
  has set an order. In existing issues whose articles all have 0, publishing
  a new version would then move that article to the end.

**What goes with it**

- The fix for articles nobody has put in order
  ([pkp/e2e#1313](https://github.com/pkp/e2e/issues/1313), a second sorting
  by submission ID) is separate, and the two work together. It is still
  needed in an ordered issue for a section that had no articles at "Done":
  every article added there gets 0.
- The waiting version: this fix changes where it lands, from one wrong place
  to another. A new version that was already waiting when "Done" was pressed
  has 0, and today moves its article to the top when it is published (spec U50
  [A29](https://github.com/pkp/e2e/blob/main/docs/specs/U50-issues.md#a29)).
  With this fix the article moves to the bottom. It should keep its place,
  which needs a fix of its own: the version takes the number of the one it
  replaces.
- Native XML import: it saves through the DAO, so neither `edit()` nor
  `publish()` runs, and the fix does not reach it. Better left out: the number
  in the file keeps the order when a whole issue is imported. Numbering an
  article imported into an existing issue would be a change of its own in the
  import filter.
- Quick Submit: remove its numbering, so that `publish()` does it.
- Stored data: no migration can tell where the articles already at the top
  belong. They stay there until an editor orders the issue again, or until
  they are published again, which now numbers them and moves them to the end.
  `IssueGridHandler` publishes every scheduled article when an issue is
  published, and publishes every article again when an issue is unpublished.
  So in a future issue put in order before the update, the articles added
  after "Done" move from the top to the end on the day it is published.
- Backport: the same three parts fit 3.5, but the diff does not apply as it
  stands. In 3.5 `setStatusOnPublish()` returns early for an unpublished
  issue, so the new lines go at its top. On 3.4 the issue ID is in
  `publication_settings`, so `getNextSeq()` needs a join. On 3.3 part 2 goes
  in OJS's `PublicationService::publishPublicationBefore()`, which listens to
  the hook `Publication::publish::before`, and part 3 needs a new listener on
  `Publication::edit`.
- Tests: a unit test of `getNextSeq()` (no order yet, an ordered section,
  another section of the same issue), beside `tests/classes/publication/`,
  and an e2e scenario that takes the Steps.

Medium: the code is about 40 lines in OJS, but an article gets its place in
several ways (first publication, a move, "Remove" and publishing again, the
publishing of a whole issue), and each needs its own check. The Quick Submit
plugin has to change with it.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/article-added-to-ordered-issue-comes-first/walk.js).
  `node bin/probe.js ojs shared/playwright/checks/issues/article-added-to-ordered-issue-comes-first/walk.js`
  takes the Steps, then the way round. `MODE=nb` runs what the fix must leave
  alone, and `MODE=reach` "Remove", the move between sections and the waiting
  version. `PKP_E2E_LINE=stable-3_5_0` in front runs it on 3.5, and
  `bin/try-fix.js` applies and reverts the fix.
- Walked on `main` and 3.5 with PHP 8.3 and PostgreSQL, the same result on
  both; the issue's page was loaded five times at each read. `MODE=nb`,
  `MODE=reach` and the fix were walked on `main` only.
- MySQL and MariaDB not checked. An added article comes first on any
  database, since 0 sorts before 1. The order of two added articles among
  themselves can differ.
- The numbers stored after step 7: 0 and 0 for the added articles, 1 and 2
  for the ordered ones. With the fix: 1, 2, then 3 and 4.
- A future issue was read in the code, not driven: `setStatusOnPublish()`
  gives the article "Scheduled" and no `seq`, and `getInSections()` lists
  scheduled articles by the same sorting.
- Not driven either: a move to another issue, publishing or unpublishing a
  whole issue, the scheduled publishing task, the REST API on its own, the
  native XML import, parts 1 and 2 of the fix without part 3, and Quick
  Submit, which was read on GitHub on its `main` and `stable-3_5_0` branches.
- Changing "Section" on a published article was driven on `main` only. On 3.5
  `editPublication()` and `canEditPublication()` do not refuse an editor for a
  published version; on 3.4 and 3.3 `PKPSubmissionHandler` answers
  `api.publication.403.cantEditPublished`.
- Not seen: `pkp/pkp-lib#8998` says the added articles change places at each
  load. Five loads gave one order here.
- Tips: `main` OJS 8d2302c8f6, lib/pkp df3295ba5e; 3.5 OJS 1838d13871,
  lib/pkp 8b5600c3fc; 3.4 OJS de05379a4d, lib/pkp 9291a7c93e;
  3.3 OJS 6cf2a862e6, lib/pkp 5dcf8d6e51.
- Read in the code on 3.4 and 3.3: the publish and edit code (3.4
  `publication\Repository` in both repos; 3.3 `PublicationService` and
  `PKPPublicationService`) sets no `seq`; `TocGridHandler` stores it on
  "Done" and clears it on "Remove"; the issue's page and `getInSections()`
  sort by it.
- Introduced: `git log -S resequencePublished` on OJS gives 88aba9a0cb, first
  released in 3.2.0. OJS 3.1's behaviour was read in the code at that
  commit's parent (`IssueEntryPublicationMetadataForm`), not walked.
- Tracker search (pkp/pkp-lib, pkp/ojs, pkp/ui-library, 2026-12-30; the
  symptom's words, `TocGridHandler`, `resequencePublishedSubmissions`): no
  second issue or pull request for this fault. `pkp/pkp-lib#12171` (closed,
  could not be reproduced) says a sixth article "appears above 1st one" and
  gives no steps. `pkp/pkp-lib#10502` (open) asks for one approach to
  sequences and names #8998, and `pkp/pkp-lib#9295` (closed) names it as
  needed for continuous publication.
