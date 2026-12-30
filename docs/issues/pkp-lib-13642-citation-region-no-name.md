# Screen reader users cannot jump to the citation under "How to Cite": its region has no name

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS (code; OMP and OPS do not ship the plugin)
- **Introduced** `pkp/ojs#1498` for `pkp/pkp-lib#723` · [ae2fcfef92](https://github.com/pkp/ojs/commit/ae2fcfef920c59d2546dbbe5c72c11ef9ebacb3b) · 2017-07-05 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#13642 (open), this report's origin; fix in PRs pkp/citationStyleLanguage#178 (OJS and OMP) and pkp/ops#1637 (OPS), both open, not yet in main
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#13642`
- **Checked** 2026-12-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

On an article's, a book's or a preprint's page, the citation under "How
to Cite" is marked as a region of the page, a part that screen reader
users can jump to directly, but the region has no name. Chrome
therefore treats it as plain content and leaves it out of the page's
regions, where a reader would expect "How to Cite".

No content is lost: the citation can still be read, and its heading,
"How to Cite", still leads to it.

The block shows only where a manager has enabled the "Citation Style
Language" plugin, which is off on a new install.

## Impact

- **Lost.** One shortcut: the citation cannot be reached by moving from
  region to region. Nothing on the page tells the reader so.
- **Who.** Readers who use a screen reader and move by regions, on every
  published item's page that shows "How to Cite".
- **Way round.** Moving by headings: "How to Cite" is a heading right
  above the citation.

Low: only one of several ways to reach the citation is missing.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, `main`: the OJS journal, the OMP press
  and the OPS server, each `publicknowledge`.
- The "Citation Style Language" plugin is off in the dataset. On each
  app, sign in as `rvaca`, open Settings › Website › "Plugins", tick
  "Citation Style Language", then sign out.

Steps, in Chrome:

1. Open a published item:
   - the journal's article 17, "Antimicrobial, heavy metal resistance
     and plasmid profile of coliforms isolated from nosocomial
     infections in a hospital in Isfahan, Iran":
     `/index.php/publicknowledge/article/view/17`;
   - the press's book 5, "Bomb Canada and Other Unkind Remarks in the
     American Media": `/index.php/publicknowledge/catalog/book/5`;
   - the server's preprint 2, "The Facets Of Job Satisfaction: A
     Nine-Nation Comparative Study Of Construct Equivalence":
     `/index.php/publicknowledge/preprint/view/2`.
2. Under "How to Cite", right-click the citation and choose "Inspect".
   In the "Elements" panel select the `<div id="citationOutput">` around
   it, and read "Name" and "Role" in the "Accessibility" pane.
3. On the page, press "More Citation Formats", choose "Chicago", and
   read the two values again.

**Expected.** The role is `region` and the name is "How to Cite", before
and after the choice.

**Observed.** The name is empty and the role is `generic`, before and
after the choice, although the markup says `region`:

```html
<div id="citationOutput" role="region" aria-live="polite">
```

## Cause

The block's template gives the citation's box `role="region"` and no
`aria-label` or `aria-labelledby`. The heading above it has no `id` to
point at. On `main` this is
`plugins/generic/citationStyleLanguage/templates/citation-block.blade`:

```blade
<h2 class="label">
    {{ __('submission.howToCite') }}
</h2>
<div class="value">
    <div id="citationOutput" role="region" aria-live="polite">
```

WAI-ARIA requires a name on every region: "Authors MUST give each
element with role region a brief label"
([region](https://www.w3.org/TR/wai-aria-1.2/#region)). Its 1.3 draft
adds that browsers treat a region without one as if it had no role
([author errors](https://www.w3.org/TR/wai-aria-1.3/#document-handling_author-errors_roles)),
which is what Chrome does here.

The box has been like this since the block was first written, in OJS's
article template. The markup was then copied into the plugin for OMP
([bcb2211](https://github.com/pkp/citationStyleLanguage/commit/bcb22110bb3aa5b5ed006eaf433d2141904b93b0),
`pkp/citationStyleLanguage#101`), which OJS uses too since
[77bac8d23c](https://github.com/pkp/ojs/commit/77bac8d23c).

Reach:

- OPS has its own copy of the block, with the same markup, in
  `templates/frontend/objects/preprint_details.tpl` (on screen).
- A book chapter's page shows the plugin's block (code).
- The Immersion, Health Sciences, Classic, Pragma and Bootstrap 3
  themes print the plugin's block on `main`, so they have the fault and
  get the fix with the plugin (code).
- OJS's Eidos theme has a citation window of its own and does not use
  this block (code).

## Proposed fix

Give the heading an `id` and name the region by it, in the plugin's
template and in OPS's copy. This is what the two open pull requests do.
For this report both were tried on `main` as they stand, and it
recommends merging both; the team decides.

`pkp/citationStyleLanguage#178`
([`fix.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/citation-region-no-name/fix.diff),
written against the app root):

```diff
--- a/plugins/generic/citationStyleLanguage/templates/citation-block.blade
+++ b/plugins/generic/citationStyleLanguage/templates/citation-block.blade
-            <h2 class="label">
+            <h2 id="howToCiteHeading" class="label">
                 {{ __('submission.howToCite') }}
             </h2>
             <div class="value">
-                <div id="citationOutput" role="region" aria-live="polite">
+                <div id="citationOutput" role="region" aria-live="polite" aria-labelledby="howToCiteHeading">
```

`pkp/ops#1637`
([`fix-ops.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/citation-region-no-name/fix-ops.diff))
makes the same two changes in `preprint_details.tpl`.

With them in, Chrome gives the role `region` and the name "How to Cite",
before and after "Chicago" is chosen, and lists the region among the
page's landmarks. On the French page the name is "Comment citer".
Nothing else checked on the page changes: the heading, the citation,
their place and look, `aria-live`, and the other landmarks.

No screen reader was tried. Whoever reviews the pull requests should
check once with one that choosing a format does not read "How to Cite"
again in a disturbing way.

Pointing at the visible heading is what WAI-ARIA recommends, and it
needs no new string. The `id` is used nowhere else in the three apps,
and the block, which already has fixed ids, is printed once per page.

**Alternatives**

- `aria-label` with the same translated text: not tried; it would hold
  the heading's text a second time.
- Removing `role="region"` and keeping `aria-live`: the shortcut to the
  citation would be given up. Not tried.

**What goes with it**

- The plugin is a submodule of the apps: after
  `pkp/citationStyleLanguage#178` merges, OJS and OMP get the fix only
  when each moves its pointer to it. OPS's page is fixed by
  `pkp/ops#1637` alone, since it prints its own copy of the block; its
  pointer moves with the plugin's next update.
- Branches: for a backport, the plugin's `stable-3_5_0` and
  `stable-3_4_0` need the same two attributes in
  `templates/citationblock.tpl`. The OPS diff applies as it stands to
  OPS 3.5 and 3.4. On 3.3 the block is in OJS's own
  `article_details.tpl`. Tried on `main` only.
- The same mistake elsewhere, left out here (code): the details table on
  the statistics pages is a region without a name in pkp-lib's
  `templates/stats/publications.tpl`, `context.tpl` and `editorial.tpl`
  and in OJS's `templates/stats/issues.tpl`; so is the table of the
  Publication Facts Label plugin (`pfl.js`) in OJS.
- Guard: an e2e step in this repository's citation scenarios (specs U13
  and U69), that the region named "How to Cite" holds the citation.

Small: two attributes in each of two templates, then the plugin's
pointer in OJS and OMP.

## Evidence

- Kept script that takes the Steps on OJS, OMP and OPS, on installs
  freshly loaded from PKP's default test dataset (pkp/datasets c2e54fb,
  the `main` and `stable-3_5_0` PostgreSQL dumps):
  [`shared/playwright/checks/issues/citation-region-no-name/walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/citation-region-no-name/walk.js),
  run with `PROBE_FEATURE=issues-lt30a PROBE_AGENT=lt30a node bin/probe.js all shared/playwright/checks/issues/citation-region-no-name/walk.js`.
  It reads the role and the name from Chromium's accessibility tree
  through the DevTools protocol, not from the "Accessibility" pane
  itself.
- Walked on `main` (OJS 8d2302c8f6, OMP b02d83db0, OPS e3793c3433; the
  plugin at 193ffbc) and on `stable-3_5_0` (OJS 1838d13871, OMP
  079b6c4f8, OPS 807f78b9f5; the plugin at 6d955e1), with the same
  result on the six installs. No page script failed.
- The fix: `node bin/try-fix.js apply shared/playwright/checks/issues/citation-region-no-name/fix.diff ojs omp`
  and `… apply …/fix-ops.diff ops`, then the script as above. The diffs
  are the pull requests' (229fd9108f and f251a3c8f4), the plugin's with
  its paths written from the app root. `MODE=nb` in front of the script
  is the check of the rest of the page, run with the fix in and out: it
  reads the heading, the box's place, size and font, the landmarks and
  the ids used twice, in English and in French. The two runs differ only
  in the region's role, name and new attribute.
- 3.4 (code): `stable-3_4_0` of OJS (de05379a4d), OMP (6647ac79c) and
  OPS (41b29a3db3) pin the plugin at 8f54149, whose `citationblock.tpl`
  has the same markup, as has OPS's `preprint_details.tpl`.
- 3.3 (code): OJS `stable-3_3_0` (6cf2a862e6) has the same markup in
  `templates/frontend/objects/article_details.tpl`. OMP (a7c77286c) and
  OPS (7d64ebd691) do not ship the plugin; OPS's template holds the
  block, which prints only when the plugin supplies a citation.
- Themes (code): `article_details.tpl` on the `main` branch of
  `pkp/immersion`, `pkp/healthSciences`, `pkp/classic`, `pkp/pragma`
  and `pkp/bootstrap3`, read on GitHub on 2026-12-30, calls
  `Templates::Article::Details`, the hook the plugin prints its block
  on. The issue was first reported on
  Immersion, on an OJS 3.4 demo (`pkp/immersion#132`).
- Off on a new install (code): the plugin runs only when its `enabled`
  setting is stored (`LazyLoadPlugin::getEnabled()`), and it ships no
  settings file that would store it at install.
- The trace: `git log -S'role="region"'` on OJS's
  `article_details.tpl` gives ae2fcfef92, which wrote the line, and
  77bac8d23c, which moved the block out to the plugin; on the plugin it
  gives bcb2211 and 19f6dc5, the move to Blade. OPS shares OJS's history
  up to its fork.
- Tracker search (2026-12-30): pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops,
  pkp/ui-library and pkp/citationStyleLanguage, for the citation region,
  "How to Cite" with accessibility and screen reader, region and
  landmark labels, and `citationOutput`. No second issue covers it.
  `pkp/pkp-lib#5193` (closed) is about how the new citation is
  announced.
- Not checked: any screen reader, other browsers, a chapter's page, and
  themes other than the default one on screen.
