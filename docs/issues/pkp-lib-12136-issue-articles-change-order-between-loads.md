# An issue's articles change places on its public page until an editor puts them in order

- **Severity** low
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS
  - 3.5: OJS
  - 3.4: OJS (code)
  - 3.3: OJS (code)
- **Introduced** `pkp/ojs#2457` for `pkp/pkp-lib#2072` · [88aba9a0cb](https://github.com/pkp/ojs/commit/88aba9a0cb9a46881fdb0c2b46c3f311d98be7d5) · 2019-06-26 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#12136 (open), this report's origin; fix in PR pkp/pkp-lib#12137 (open, for 3.5), not yet in main; pkp/pkp-lib#8998 (open), the same fault, and a second one: an article added to an ordered section comes first
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#12136` · spec U50 [A22](https://github.com/pkp/e2e/blob/main/docs/specs/U50-issues.md#a22) (the same behaviour, noted there as a question: should an issue list such articles in one fixed order?)
- **Checked** 2026-12-25, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

Readers expect a published issue to list its articles in one order. Until
an editor presses "Order" and "Done" on the issue's "Table of Contents",
the articles of a section have no set order. When an editor then publishes
a new version of an article, or unpublishes and republishes one, readers
can find the section in another order on their next visit.

Every article stays listed and its link works, but nobody is told that the
order changed. An editor can set the order on screen, and has to do so
again when an article is added.

## Impact

- **Lost**: a stable table of contents. The articles can also stand in an
  order that does not follow their page numbers.
- **Who**: readers of such an issue, and its editors, who see the same
  changing order on the "Table of Contents" tab. It was seen on PostgreSQL
  and MariaDB. MySQL was not checked.
- **Way round**: on the issue's "Table of Contents", press "Order", drag
  the articles into place and press "Done". This has to be repeated in two
  cases, because the article then goes to the top of its section:
  - an article is added to the section after "Done";
  - a new version of an article was already in preparation when "Done" was
    pressed, and is published later.

Low: no article is missing, and an editor can put the order right on
screen. In the two cases above only the article being published goes to
the wrong place, and the others keep the order the editor gave them. It
would be medium if a saved order fell apart as a whole, or if it could not
be put right on screen.

## Steps to reproduce

Preconditions: PKP's default test dataset for OJS `main` (or
`stable-3_5_0`), on PostgreSQL. Its current issue, "Vol. 1 No. 2 (2014)",
holds two articles in the section "Articles", and nobody has put them in
order. These Steps were walked on PostgreSQL only: on MariaDB and MySQL the
same two articles may stay in place or move at another step.

1. Signed out, open `/index.php/publicknowledge/en/issue/current` and note
   the order of the two articles.
2. In another browser, sign in as `dbarnes` and open submission 1, "The
   Signalling Theory Dividends". It opens on its newer, unpublished
   version, 1.1 [3.5: version 2].
3. Press "Publish". Leave the details as they are, with "Vol. 1 No. 2
   (2014)" as the issue, and press "Confirm" [3.5 has no such window]. In
   the "Schedule For Publication" window, which says "All publication
   requirements have been met.", press "Publish".
4. Signed out, reload the issue's page.
5. As `dbarnes`, open submission 17, "Antimicrobial, heavy metal
   resistance…". Press "Unpublish" and confirm. Then press "Schedule For
   Publication" and publish it again as in step 3, changing nothing.
6. Signed out, reload the issue's page.

**Expected**: the two articles keep the order of step 1, because nobody
changed the order.

**Observed**: they change places at step 4, and again at step 6:

```
step 1:  The Signalling Theory Dividends
         Antimicrobial, heavy metal resistance…

step 4:  Antimicrobial, heavy metal resistance…
         The The Signalling Theory Dividends Version 2

step 6:  The The Signalling Theory Dividends Version 2
         Antimicrobial, heavy metal resistance…
```

(The doubled "The" is in the dataset's title.) After step 6 the issue's
"Table of Contents" tab shows the same order as the page.

As a check, load the dataset afresh, save an order with "Order" and "Done"
as `dbarnes`, and take step 5: the articles stay as saved. Leave out steps 2
to 4 in this check. Version 1.1 of submission 1 is older than the saved
order, so publishing it moves the article to the top (the second case under
"Way round").

## Cause

The issue's page sorts its articles by one number alone, the publication's
`seq` (`ORDERBY_SEQUENCE` in pkp-lib's `classes/submission/Collector.php`,
line 523):

```php
$q->orderBy('po.seq', $this->orderDirection);
```

That number starts at 0 (pkp-lib's `schemas/publication.json`), and
putting an article in an issue through the editorial workflow does not
change it. "Done" on the "Table of Contents" writes 1, 2, 3…
(`TocGridHandler::setDataElementInCategorySequence()`), and "Remove" there
puts it back to 0. Articles that were never put in order therefore all have
0. For equal numbers the database returns the rows in whatever order it
reads them. On PostgreSQL, saving a row writes it to a new place in the
table, so an article that is published again can change places.

An article added after "Done" has 0 as well, so it comes before the ordered
ones, and two or more of them have no set order among themselves.

Outside the workflow, two tools write a number when they add an article:

- The native XML import takes it from the file
  (`NativeXmlPKPPublicationFilter`).
- The Quick Submit plugin means to put the article last in its section, but
  its loop reads the new article's own number instead of the others'
  (`QuickSubmitForm.php` in `pkp/quickSubmit`, lines 543 to 551). Every
  article it adds to a section that already has one gets 1, so these are
  equal too.

Up to OJS 3.1, an article put in an issue got the last place in its
section: the form set `REALLY_BIG_NUMBER` and called
`resequencePublishedSubmissions()`. `pkp/ojs#2457`, which brought in
versions, removed both. `pkp/pkp-lib#5438` later brought back the sorting
and the "Order" button, but not the numbering when an article is added.

Where this sorting is used (read in the code unless marked):

- The issue's public page (`IssueHandler`) and the "Table of Contents" tab
  (`Repo::submission()->getInSections()`), both seen on screen.
- The web feeds, when they are set to show the current issue; the PubMed
  export; and the REST API's submission lists with `orderBy=sequence`.
- `APP\section\DAO::getByIssueId()`, which only collects section IDs from
  it, so neither the fault nor the fix changes its result.
- OMP and OPS share the sorting, but none of their screens uses it.

## Proposed fix

A proposal for the team: take the change of `pkp/pkp-lib#12137`, which
sorts articles with the same number by submission ID
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/issue-articles-change-order-between-loads/fix.diff)):

```diff
             case self::ORDERBY_SEQUENCE:
                 $q->addSelect(['po.seq']);
                 $q->orderBy('po.seq', $this->orderDirection);
+                $q->orderBy('s.submission_id', $this->orderDirection);
                 break;
```

It belongs in the shared collector because every list named above sorts
there. It covers all equal numbers, those already stored included, with no
repair of data. The author collector on `main` does the same for contributors
with equal numbers (`a.seq`, then `a.author_id`, from `pkp/pkp-lib#13003`).

Tried on OJS `main`: the Steps show the Expected, with the order of step 1
at every load. The new sort does not override a saved order: with
submission 17 saved above 1, the reverse of their IDs, publishing 17 again
leaves them as saved, with the fix and without it.

**Alternatives**

- Give an article the last place in its section when it is put in an
  issue, as OJS 3.1 did. This is the second part of `pkp/pkp-lib#8998`, and
  can follow separately. It is a larger change (publishing, moving to
  another issue or section), and issues already published would still need
  the sorting above or a data migration. Quick Submit's code is the place to
  start, but not to copy as it is: it has to read the other articles'
  numbers (see Cause).

**What goes with it**

- Issues that were never put in order settle into the order of their
  submission IDs, so some will change once more after the update.
- Backport: the diff applies as it stands to 3.5 and 3.4. On 3.3 the second
  column goes in `PKPSubmissionQueryBuilder::getQuery()`, inside
  `if ($this->orderColumn === 'po.seq')` (line 295). The `orderBy()` at line
  262 serves every sorting.
- A test: `pkp/pkp-lib#12137` has none, and pkp-lib has no test of the
  submission collector to extend. The one line does not need a unit test of
  its own. An e2e scenario covers it: publish an article of a never-ordered
  issue again and check that the issue's page keeps its order.
- Not covered: where an added article lands (`pkp/pkp-lib#8998`, above).
- Not covered, a separate fault that this fix need not solve: "Done" numbers
  only each article's current version, so a newer version already in
  preparation keeps 0 (seen on `main` with the same two articles).
- Not covered: the collector's other sortings (by date published, last
  activity and so on) have no second column either.

Small: one line in the shared collector, with an e2e scenario as its test.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/issue-articles-change-order-between-loads/walk.js).
  `node bin/probe.js ojs shared/playwright/checks/issues/issue-articles-change-order-between-loads/walk.js`
  takes the steps, loading the issue's page five times at each read;
  `MODE=nb` runs the saved-order check and `MODE=draft` publishes the version
  that is older than the saved order; `PKP_E2E_LINE=stable-3_5_0` in front runs
  it on 3.5. `bin/try-fix.js` applies and reverts the fix.
- Walked on `main` and 3.5 with PHP 8.3 and PostgreSQL, the same result on
  both. The fix was walked on `main` only. No server or script error.
- MariaDB 10.11.19, OJS `main`:
  [databases.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/issue-articles-change-order-between-loads/databases.js)
  seeds a journal with eight articles, A to H, published in one issue. The
  page listed them F, A, G, B, H, C, D, E from the start, and G, B, H, C,
  D, E, F, A after B was unpublished and published again. Doing the same
  with D and with A changed nothing. With the fix it
  listed them A to H throughout.
- Not seen: `pkp/pkp-lib#12136` says the order changes at every reload.
  Here, loads with no work on the articles between them gave one order (30
  in a row on MariaDB, 5 on PostgreSQL). What makes a bare reload change it
  on the reporter's install is unverified.
- Which work moves an article depends on how the database runs the query.
  On this small dataset, assigning a participant to submission 1 did not
  move it.
- Tips: `main` OJS 72ce089930, lib/pkp 63c92db834; 3.5 OJS f773b2bdae,
  lib/pkp f8d3de8bd3; 3.4 OJS e6d9c737b2, lib/pkp 02ad930c96; 3.3 OJS
  57a4f64f2a, lib/pkp d37257454f.
- Read in the code: 3.4, `Collector.php`, `IssueHandler` and
  `getInSections()`; 3.3, `PKPSubmissionQueryBuilder` and the same two
  callers. The code that publishes an article sets no `seq` on 3.4 or 3.3.
- Also read in the code: an added article coming first (its 0 sorts before
  1; the same landing was seen on screen with the older version), and Quick
  Submit, from its `main` and `stable-3_5_0` branches on GitHub.
- Introduced: `git log -S resequencePublished` on OJS gives 88aba9a0cb,
  first released in 3.2.0. The sort by `po.seq` came with pkp-lib
  5098a09e21 (2020-02-04, `pkp/pkp-lib#5438`). OJS 3.1's behaviour was read
  in the code at that commit's parent, not walked.
- Tracker search (pkp/pkp-lib, pkp/ojs, pkp/ui-library, 2026-12-25; the
  symptom's words, `ORDERBY_SEQUENCE`, `getInSections`,
  `resequencePublishedSubmissions`): `pkp/pkp-lib#11752` (closed) is about
  the sections' order, `pkp/pkp-lib#5438` (closed) about "Order" itself.
