# With "Recommend Articles by Author" on, an organization's article opens very slowly in a large journal

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS
  - ore: OJS (code; ORE's production branch)
  - 3.5: OJS (code; only contributors stored without a name)
  - 3.4: OJS (code; only contributors stored without a name)
  - 3.3: OJS (code; only contributors stored without a name)
- **Introduced** `pkp/pkp-lib#11765` for `pkp/pkp-lib#857` · [52d3a0f8e7](https://github.com/pkp/pkp-lib/commit/52d3a0f8e70659ff8a1507068866a6abdeb8ec90) · 2025-11-20 · jyhein (jyhein)
- **Upstream** pkp/pkp-lib#5887 (open), this report's origin; its open PRs pkp/pkp-lib#13174 and pkp/ojs#5743 (not yet in main) do not cover this fault; its last comment offers a fix for contributors without a name, not opened yet
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `pkp/pkp-lib#5887`
- **Checked** 2026-12-24, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

In a journal with the "Recommend Articles by Author" plugin on (it is
off on a new journal), the page of an article that has an organization
as a contributor is very slow to open. The plugin takes every article in
the journal for one by that organization, and the server reads them all
on each view.

In a journal of 4,800 articles that page took 14 seconds to answer,
against about 0.1 second for an article by a person. The wait grows with
the journal. The reader sees no recommendations for it, because the list
does not show on `main` today
([pkp/e2e#208](https://github.com/pkp/e2e/issues/208)). Once that is
fixed, the article will recommend unrelated articles as "by the same
author(s)", in a small journal too. The journal can avoid both by turning
the plugin off or by entering the organization as a person.

## Impact

- **Lost.** Time, on every view of such an article; and, once
  pkp/e2e#208 is fixed, a correct list, since the article then names
  other people's work as its author's.
- **Who.** Readers and crawlers that open an article with an organization
  or an anonymous contributor, in a journal that turned the plugin on. The
  wait is felt in a large journal only. No numbered release has these
  contributors yet; the ORE project's production branch does. On released
  versions only contributors stored without a name, left in old data, do
  the same, and there the list shows.
- **Way round.** Untick the plugin under Settings › Website › "Plugins".
  Or enter the organization with the type "Person" and its name as the
  given name: it then has no ROR ID of its own, and a Crossref deposit
  names it as a person.

Medium: the article itself opens complete, few articles have such a
contributor, and the plugin can be turned off.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main`: journal `publicknowledge`,
  whose issue "Vol. 1 No. 2 (2014)" is published.
- A large journal, which the dataset is not. The script
  [`make-journal.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommend-by-author-organization-matches-everyone/make-journal.js)
  needs only Node and writes 16 Native XML files, each under PHP's
  default 2 MB upload limit, with 4,800 published articles by invented
  people: `node make-journal.js main <folder>`.

Steps:

1. Sign in as `rvaca` (Journal manager). Tools › Import/Export ›
   "Native XML Plugin" › "Import": upload the first file and press
   "Import". Repeat for the other files, about a minute each, or import
   them all at once from the OJS folder:
   `for f in <folder>/*.xml; do php tools/importExport.php NativeImportExportPlugin import $f publicknowledge admin; done`.
   Sign out.
2. Sign in as `dbarnes`. Open submission 5, "Genetic transformation of
   forest trees" (Production). Publication › "Contributors" › "Add
   Contributor": Contributor Type "Organization or group", Organization
   Name "The Reading Group", Country "Canada", tick "Author" under
   Contributor Roles, "Save".
3. "Schedule For Publication": Publication Stage "Version of Record",
   Revision Significance "Major Revision", "Assign To Current/Back
   Issue", Issue "Vol. 1 No. 2 (2014)", "Confirm", then "Publish". Sign
   out.
4. Sign in as `rvaca`. Settings › Website › "Plugins": tick "Recommend
   Articles by Author". Sign out.
5. Open the journal's home page until the queued jobs are done
   (`SELECT count(*) FROM jobs` answers 0), so that no page time includes
   one.
6. With the browser's developer tools open on "Network", open
   `/index.php/publicknowledge/en/article/view/5`, then `…/17` (one
   person, with no other article), and read how long each page itself
   waited for the server.

**Expected.** Both pages answer in a fraction of a second. The Reading
Group has no other article.

**Observed.** Article 5 answers after 14.2 seconds, on every view (14.4,
14.2 and 14.2). Article 17 answers in 0.12 seconds. Neither page shows a
list (pkp/e2e#208).

## Cause

`RecommendByAuthorPlugin::callbackTemplateArticlePageFooter()`
(`plugins/generic/recommendByAuthor/RecommendByAuthorPlugin.php`, lines
85–106) looks for each contributor's other articles with
`->filterByName($author->getLocalizedGivenName(), $author->getLocalizedFamilyName())`.

An organization has an `organizationName` and no given or family name, so
both calls return null. To the author collector, null means "do not
filter by this" (`lib/pkp/classes/author/Collector.php`, lines 185 and
193), so the search returns every contributor of the journal. The plugin
then reads the publication of each one with `Repo::publication()->get()`
(line 102), and adds all the articles to the list.

`pkp/pkp-lib#11765` added the contributor types "Organization or group"
and "Anonymous" for 3.6, and the plugin was not changed with it. Before,
every contributor was a person with a given name, which the form
requires.

Reach:

- "Anonymous" contributors have no name at all, so their articles behave
  the same (code).
- On 3.5, 3.4 and 3.3 a contributor stored without a given and a family
  name goes through the same loop to the same result (code). The form and
  the XML import refuse one, but old data can hold them: the origin issue
  counts 222 on a live 3.5 journal, in 97 articles whose pages took about
  100 seconds and recommended about 3,285 unrelated articles each.
- The origin issue explains those with `filterByName('', '')`, "which
  matches every other nameless author". The code read here differs: a
  given name that is missing or empty reaches the search as null, and so
  does a missing family name, so the search matches everyone. That also
  fits the 3,285, far more than 222 nameless contributors could give.
- The plugin is the only caller of the author collector's
  `filterByName()` in OJS, OMP, OPS and pkp-lib (code). OMP and OPS do
  not ship it.
- That the search is slow for any contributor, people included, is
  another fault
  ([its own report](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-5887-recommend-by-author-slow-article-pages.md)).
  The index from the open pull requests does not help here: with it, such
  a page still took 12 seconds on MariaDB. The plugin change proposed there does end the
  wait: article 5 then answers in 0.21 seconds. It still takes every
  article in the journal for one by the organization, so the wrong
  recommendations stay.

## Proposed fix

Skip a contributor who has no personal name, since the plugin compares
personal names only. One file in OJS
([`fix.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommend-by-author-organization-matches-everyone/fix.diff)):

```diff
         foreach ($authors as $author) { /** @var Author $author */
+            $givenName = $author->getLocalizedGivenName();
+            $familyName = $author->getLocalizedFamilyName();
+            // Organizations and anonymous contributors have no personal name, and
+            // without a name the search below would match every author in the journal.
+            if (empty($givenName) && empty($familyName)) {
+                continue;
+            }
@@
-                ->filterByName($author->getLocalizedGivenName(), $author->getLocalizedFamilyName())
+                ->filterByName($givenName, $familyName)
```

The guard belongs in the plugin: "null means no filter" is the rule of
every collector, and callers rely on it. The plugin already guards the
same trap a few lines below, where an empty list of results would be
read as "no filter" by the statistics (`pkp/pkp-lib#9512`).

Tried on `main`: with the fix, article 5 answers in 0.15 seconds in the
large journal.

The list was checked on the default dataset, with the fix of pkp/e2e#208
in so that it shows. Submission 5 also got article 17's author, Vajiheh
Karbasizaed, so that one recommendation is right. Without this fix,
article 5 lists article 17 and also article 1, by three other people.
With it, article 5 lists article 17 only. Article 17 lists article 5
either way.

**Alternatives**

- Match organizations by `organizationName`, so that an organization's
  other articles are listed. That is a new feature with its own search,
  and can come later; the guard is needed for anonymous contributors
  either way.
- Make `filterByName(null, null)` match nobody. It would break the rule
  the other filters of the collector follow.

**What goes with it**

- 3.5 and 3.4 take the same diff, and it is worth a backport for the
  nameless contributors in old data (Reach). 3.3 needs the same guard in
  older code. `ore` needs the port for organizations as well.
- The origin issue's last comment offers "to just contribute the
  empty-name fix on its own". It would be this guard, so ask there first.
- The plugin change in the slow lookup's report (its `fix.diff`, not the
  open pull requests) edits the same lines, so the second of the two to be
  merged needs adjusting by hand. They can go in either order. If that
  one goes first, the wait is gone and this fix is for the wrong list
  alone; it should be in before pkp/e2e#208 is fixed, which makes the list
  show.
- Test: a PHPUnit test in OJS that calls the plugin's hook for an article
  whose one contributor is an organization, in a journal with another
  published article, and asserts that the template variable
  `articlesBySameAuthor` has a `total()` of 0. An assertion on the drawn
  list would pass without the fix until pkp/e2e#208 is fixed; the variable
  is set before the template that fails.

Small: a few lines in one plugin file, and a unit test; tried.

## Evidence

- Kept script, which takes the Steps through the screens on an install
  loaded from PKP's default test dataset (pkp/datasets 3f59659a, the
  `main` PostgreSQL dump):
  [`shared/playwright/checks/issues/recommend-by-author-organization-matches-everyone/walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/recommend-by-author-organization-matches-everyone/walk.js),
  with `lib.js` and `make-journal.js` beside it. Run it with
  `MODE=import`, `MODE=steps` and `MODE=read` in turn:
  `MODE=import PROBE_FEATURE=issues-lt24b PROBE_AGENT=lt24b node bin/probe.js ojs shared/playwright/checks/issues/recommend-by-author-organization-matches-everyone/walk.js`.
  A time is the wait from the request to the first byte of the answer,
  read from the browser.
- The fix trial: `node bin/try-fix.js apply <diff> ojs`, `MODE=read`, then
  `revert`. The list check: `PERSON=1 MODE=steps` and `MODE=read` on a
  freshly loaded dataset with
  `shared/playwright/checks/issues/recommend-by-author-list-never-shown/fix.diff`
  applied, then `MODE=read` with this `fix.diff` applied on top of it.
- The read with the slow lookup's fix in: `MODE=steps` and `MODE=read` on
  the large journal with that report's `fix.diff` applied and its index
  created, then `MODE=read` after the revert (13.9 seconds again).
- Tips: OJS `main` 72ce089930 with pkp-lib 63c92db834; OJS
  `stable-3_5_0` f773b2bdae with pkp-lib f8d3de8bd3; `stable-3_4_0`
  e6d9c737b2 with pkp-lib 02ad930c96; `stable-3_3_0` 57a4f64f2a with
  pkp-lib d37257454f.
- 3.5 (code, not walked: the contributor form has no "Contributor
  Type", so step 2 cannot be taken): the plugin's loop and the
  collector's null conditions are the same as on `main`.
- 3.4 (code): `RecommendByAuthorPlugin.php` and
  `classes/author/Collector.php`, the same. 3.3 (code):
  `PKPAuthorQueryBuilder.inc.php` applies the name filter only when one
  of the two names is not empty, with the same result for a nameless
  contributor.
- What a nameless contributor gives (code): `getLocalizedGivenName()`
  returns null for a missing and for an empty name on 3.4 and later.
  `getLocalizedFamilyName()` returns the stored value, so an empty family
  name that is stored as such does filter, to the contributors stored the
  same way. The guard's `empty()` covers both.
- Releases: 52d3a0f8e7 is in no numbered OJS release (the newest is
  3.5.0-7). It is on `ore` and in its tags since `ore-2026-10-13`, and
  `ore` (430b5e4fba, code) ships the plugin with the same loop.
- The MariaDB figure: a new install of `main` (OJS feb8569a37) on MariaDB
  10.11.19 with the same journal, the index created, and an article whose
  one contributor is an organization, imported as XML.
- Introduced: 52d3a0f8e7 created
  `classes/author/contributorRole/ContributorType.php` and the
  `organizationName` property; `commits/<sha>/pulls` gives
  `pkp/pkp-lib#11765`, whose branch is named for `pkp/pkp-lib#857`.
- Upstream search (2026-12-24), issues and pull requests, open and
  closed, in pkp/pkp-lib and pkp/ojs, by the symptom's words and by
  `recommendByAuthor`, `getLocalizedGivenName` and "organization". The
  origin issue's last comment describes the nameless contributors of old
  data; nothing names organizations.
- Not driven: an "Anonymous" contributor; a nameless contributor on 3.5,
  which no screen creates.
