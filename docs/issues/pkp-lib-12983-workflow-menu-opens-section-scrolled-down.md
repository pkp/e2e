# Picking an entry low in the submission's side menu opens its section scrolled down, its heading out of sight

- **Severity** low
- **Effort** medium
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS (OPS only when the window was already scrolled down)
  - 3.4: none (code; the workflow page has tabs, not this menu)
  - 3.3: none (code; the same)
- **Introduced** `pkp/ui-library#412`, which names no issue · [f77229c3](https://github.com/pkp/ui-library/commit/f77229c3bf383292c840fe98c77dba66cac6402b) · 2024-09-19 · Jarda Kotěšovec (jardakotesovec)
- **Upstream** pkp/pkp-lib#12983 (open), this report's origin; fix in PR pkp/ui-library#1110 (`main`) and pkp/ui-library#1111 (3.5), both open: sections open from the top, but the menu still jumps on a click, and folding a menu group can move the section
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#12983`
- **Checked** 2026-12-25, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

An editor opens a submission and clicks an entry low in its side menu,
such as "Contributors". The section should open from its top. Instead the
menu and the section scroll down together, and the section's heading, the
version's status and the buttons beside it are out of sight. A short
section can look empty.

Nothing is lost: the editor scrolls back up, and does so again after the
next such click.

One condition is enough: the menu is taller than the space it has. In a
window of 1280 × 720 pixels an ordinary article with one version and one
review round meets it. A larger window meets it with a longer menu, such
as a book's. A window that is already scrolled down does not return to
the top either when another section is picked, even where the menu fits.

## Impact

- **Lost**: no work or data. What opens out of sight includes the
  version's status and, on a published version, the notice "Warning: This
  version has been published. Editing it may impact the published
  content."
- **Who**: anyone who goes through a submission's sections on a laptop or
  in a small window, most often editors preparing a publication.
- **Way round**: scroll back up; it works in every case. A taller window,
  where the whole menu fits, only avoids the jump on the click.

Low: every section can be reached and used.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (or `stable-3_5_0`).
- A browser window whose page area is 1280 × 720 pixels (the browser's
  device toolbar can set it).
- The submission, already published in the dataset:
  - OJS: 1, "The Signalling Theory Dividends"
  - OMP: 5, "Bomb Canada and Other Unkind Remarks in the American Media"
  - OPS: 3, "Computer Skill Requirements for New and Existing Teachers"

The click scrolls the window:

1. Sign in as `dbarnes`. On the dashboard open "Published" and press
   "View" in the submission's row. It opens on "Title & Abstract", from
   the top.
2. Click "Contributors" in the submission's side menu. (On OMP, first
   scroll down just until the entry is in sight.)
3. Scroll back up to the heading and click "Title & Abstract". (On OMP,
   again scroll down just until the entry is in sight.)

The window is already scrolled down:

4. Scroll back up, then scroll down about 200 pixels, or further until
   the entry is in sight, and click "Publication Settings" (OJS; "Issue"
   on 3.5), "Catalog Entry" (OMP) or "Preprint entry" (OPS).

**Expected**: each section opens from its top, with its heading in sight,
and the menu stays where it was. This is the behaviour the team settled
on in `pkp/pkp-lib#12983` (comment of 2026-12-10).

**Observed**: the heading, the status and the buttons beside it are above
the visible part, except after steps 2 and 3 on OPS 3.5, where the menu
fits and the section opens from its top. How far the window is scrolled
down after the click, in pixels:

| | Step 2 | Step 3 | Step 4 |
|---|---|---|---|
| OJS `main` | 279 | 279 | 320 |
| OMP `main` | 502 | 502 | 502 |
| OPS `main` | 131 | 131 | 132 |
| OJS 3.5 | 112 | 112 | 200 |
| OMP 3.5 | 307 | 307 | 307 |
| OPS 3.5 | 0 | 0 | 131 |

In step 4 only OJS keeps the position it was scrolled to. On OMP and OPS
the click jumps again, to the first entry of the clicked group: down on
OMP, and on OPS back up from 200, which still leaves the heading out of
sight.

On OJS `main` step 2 shows the last two of three contributors, without
"Add Contributor". On OMP `main` it shows an empty white area: the one
contributor is above it. The clicked entry moves up by the distance the
window scrolled, so the pointer ends on another entry ("Permissions &
Disclosure" on OJS, "Create New Version" on OMP).

Control: the entries at the top of the menu, such as "Submission", open
from the top. With a page area of 1920 × 1080, clicking the same entries
moves nothing on OJS and OPS, while OMP `main` still scrolls by 115
pixels.

## Cause

The menu and the section share one scrolling area. `WorkflowPage.vue:55`
in ui-library puts the `SideMenu` in a plain `<nav>` beside the section
(`SideModalLayoutMenu2Columns.vue:4`), inside the window's only scroll
container (`.pkp-modal-scroll-container`, `SideModalBody.vue:77`).
Whatever scrolls the menu therefore scrolls the section with it.

The click itself scrolls the menu. PrimeVue's `PanelMenu` ends every
click inside a group with `focus(this.$el)` (`PanelMenuList.vue:228`,
`onItemToggle()`), which focuses the group's whole list ("Publication",
"Marketing"), not the clicked entry. When that list is not fully in
sight, the browser scrolls the window, usually until the list's first
entry is at the top.

Nothing scrolls back afterwards. Picking an entry only sets
`activeItemKey` (`useSideMenu.js:157`), and the new section is drawn in
the same container without resetting its scroll position. This is why
step 4 also fails where the menu fits, as on OPS 3.5.

Reach:

- The same focus follows clicks that open no section. On OJS `main`,
  unfolding or folding "Version of Record 1.0" from the top scrolled the
  window by 279 pixels.
- Editors, assistants and authors share this window (read in the code);
  the steps were walked as an editor.
- The two-column layout has no other user. `SideMenu` has one more:
  `SideNav`, the main navigation of every back-end page
  (`lib/pkp/templates/layouts/backend.tpl:87`). It is sticky and has a
  fixed height (`SideNav.vue:5`), so a click there leaves the page where
  it is, but the menu itself can jump: by 150 pixels on OJS `main` and
  131 on 3.5, clicking the "Declined" view in a window 500 pixels high.

## Proposed fix

Bound the height of the workflow menu so that it scrolls by itself, open
each picked section from its top, and stop the click from scrolling the
menu. The menu already has `overflow-y-auto` (`SideMenu.vue:6`); in the
workflow it only lacks a height to scroll within.

`pkp/ui-library#1110` does the first two: it makes the `<nav>` sticky
with a `maxHeight` measured from the scroll container, and a watch on
`activeItemKey` scrolls that container to 0. Tried on `main`, every
section in the steps opens from its top. It does not give the whole
Expected:

- The menu still jumps on the click of step 2, now inside its own box: by
  262 pixels on OJS, 325 on OMP and 114 on OPS.
- With the menu now always in sight, folding its "Publication" group
  while the section is scrolled to its end moves the section, by 185
  pixels on OJS and 333 on OPS ("Preprint"). The browser keeps an element
  in the menu's column as its reference point (scroll anchoring), and
  scrolls the window when the fold moves that element.

So the recommended fix is that change plus two additions:

```diff
--- a/lib/ui-library/src/components/SideMenu/SideMenu.vue
+/**
+ * PanelMenu focuses the whole list of a pressed item, and the browser scrolls that list into view,
+ * which moves the menu and the page around it. Take the focus without that scrolling, and only
+ * bring the highlighted item into view, which a pressed item already is.
+ */
+function focusWithoutJump(list) {
+	list.focus = async (options) => {
+		HTMLElement.prototype.focus.call(list, {...options, preventScroll: true});
+		await nextTick();
+		const highlightedId = list.getAttribute('aria-activedescendant');
+		document
+			.getElementById(highlightedId)
+			?.querySelector('a')
+			?.scrollIntoView({block: 'nearest'});
+	};
+}
…
 	rootlist: {
 		class: ['focus-visible:outline-none'],
+		onVnodeMounted: ({el}) => focusWithoutJump(el),
 	},
--- a/lib/ui-library/src/components/Modal/SideModalLayoutMenu2Columns.vue
-			<div class="flex flex-col border-t border-light">
+			<div class="flex flex-col border-t border-light [overflow-anchor:none]">
```

The whole change is
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/workflow-menu-opens-section-scrolled-down/fix.diff)
for `main` and
[fix-stable-3_5_0.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/workflow-menu-opens-section-scrolled-down/fix-stable-3_5_0.diff)
for 3.5.

`SkipLink.vue` already focuses with `preventScroll`. Replacing the list's
`focus` is a new pattern here, because `PanelMenu` calls it without
options and offers no setting for it. The `scrollIntoView` keeps the
arrow keys working: without it, in a window 500 or 600 pixels high, the
first entry of a group was highlighted out of sight.

Tried on OJS, OMP and OPS, `main` and 3.5: every step shows the Expected.
In step 4 the menu moves by up to 17 pixels, the padding above it, as the
section returns to its top. The neighbouring actions, on the same apps
and versions:

- A window opened over a scrolled section ("Activity Log") and closed
  leaves the section where it was, as before.
- Folding the "Publication" or "Preprint" group leaves the section where
  it was.
- The arrow keys keep the highlighted entry in sight at window heights of
  720, 600 and 500 pixels, as before.

Tried on OJS, `main` and 3.5:

- A click on the entry that is already open leaves the section where the
  user scrolled it, because `activeItemKey` does not change. Without the
  fix it jumps on `main`, from 200 to 279.
- In the main navigation, unfolding and folding "Settings" moves nothing
  and the arrow keys keep the highlighted entry in sight, both as before.
  The jump on "Declined" is gone.
- On `main`, unfolding or folding a version and "Create New Version" move
  neither the section nor the menu. (3.5 has neither in the menu.)

**Alternatives**

- Only stopping the scroll on focus: a window that is already scrolled
  down still stays there, because nothing returns the section to its top.
- Only returning to the top, with the menu left in the shared scrolling
  area: the section opens right, but the menu jumps back to its first
  entry after each pick, and the user scrolls down again for the next.

**What goes with it**

- An e2e scenario: in a 1280 × 720 window, click an entry low in the
  menu, then check that the section's heading is in sight and that the
  entry has not moved; the same for unfolding a version. ui-library's
  unit tests have no browser layout, so they cannot catch this.
- No stored data, API or plugin hook is touched.

Medium: about fifty lines over three ui-library files, one of them a
workaround for PrimeVue that needs a check with the keyboard, plus the
test.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/workflow-menu-opens-section-scrolled-down/walk.js).
  `node bin/probe.js all shared/playwright/checks/issues/workflow-menu-opens-section-scrolled-down/walk.js`
  takes the steps, `MODE=nb` and `MODE=more` in front run the neighbour checks, and
  `PKP_E2E_LINE=stable-3_5_0` runs any of them on 3.5; `bin/try-fix.js` applies
  and reverts the fix.
- Tips: `main` OJS 72ce089930 (lib/pkp 63c92db834, ui-library 2d8999b9),
  OMP fdaa061ad and OPS 02762db6f4 (both lib/pkp d08e06d6ca, ui-library
  f8f56a67); 3.5 OJS f773b2bdae, OMP 2b54ca034 (both lib/pkp f8d3de8bd3,
  ui-library 0f33b2fc), OPS a01504111a (lib/pkp f8d3de8bd3, ui-library
  71c96fb7); 3.4 OJS e6d9c737b2, OMP 3a0c0b191, OPS 7fd94024c1; 3.3 OJS
  57a4f64f2a, OMP 09af213a7, OPS 85536745d3. PrimeVue is 4.4.0 on `main`
  and 4.3.1 on 3.5.
- `pkp/ui-library#1110` was tried at 4f47d41fca and `pkp/ui-library#1111`
  at 66b40938f9.
- Read in the code: 3.4 and 3.3 build the page from tabs
  (`templates/workflow/workflow.tpl`), and `Tabs.vue` focuses only the
  pressed tab's button. Whether a scrolled page keeps its position
  between two of those tabs was not walked.
- Introduced: read in the code, not run. `f77229c3` first put the
  `SideMenu` into the shared scroll container; PrimeVue was already in
  use (`^4.0.5`).
- One version and one review round in a 1280 × 720 window: OJS `main`
  submission 17, "Title & Abstract", opened with its heading out of sight.
- Not walked: an assistant's or an author's window, a right-to-left
  language, a browser other than Chromium. PHP 8.3, PostgreSQL; nothing in
  the path depends on the database.
