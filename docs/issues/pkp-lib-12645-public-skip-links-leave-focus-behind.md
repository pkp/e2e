# Following "Skip to main content" on a public page puts the focus on nothing

- **Severity** low
- **Effort** medium
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** `pkp/pkp-lib#1936` for `pkp/pkp-lib#1762` · [4cf3c507](https://github.com/pkp/pkp-lib/commit/4cf3c5072e6bac496cf19fe826e5f89f153f9bc9) · 2016-11-01 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#12645 (open), this report's origin; PRs pkp/ojs#5870, pkp/omp#2480 and pkp/ops#1421 (open) replace the links by a menu, whose navigation and footer entries still leave the focus on nothing
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#12645`
- **Checked** 2026-12-25, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A reader who uses the keyboard presses Tab on a public page and follows
"Skip to main content". The link disappears and the page scrolls to the
content if it is out of sight, but nothing takes the focus: no outline
shows where the reader now is, and the browser gives a screen reader no
focused element to announce. The other skip links ("Skip to main
navigation menu", "Skip to site footer" and those of the home page) do
the same.

The next press of Tab reaches the first link of the chosen part, so a
keyboard reader can go on.

It happens on every public page that uses the default theme.

## Impact

- **Lost**: the sign that the link worked. On a short page, where nothing
  scrolls, the link seems to do nothing.
- **Who**: readers who use the keyboard or a screen reader. In
  `pkp/pkp-lib#12645` a tester with NVDA or JAWS, in Chrome on Windows,
  writes that the links "do not move focus to the correct area". This
  report ran no screen reader, so it is not known whether one reads on
  from the chosen part or from the top of the page.
- **Way round**: press Tab again; any text before the part's first link is
  then passed over. A screen reader can also list the page's landmarks
  and headings and jump to one of them.

Low: the next Tab continues in the right part. If a test with a screen
reader shows that it reads on from the top of the page, the severity goes
up.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (or `stable-3_5_0`), signed out.
- A desktop browser with its developer tools.

"Skip to main content":

1. Open `/index.php/publicknowledge/en/about`.
2. Press Tab once. "Skip to main content" shows at the top of the page.
3. Press Enter.
4. Open the developer tools' Console and run `document.activeElement`.

The other links:

5. Open the same address in a new tab, so that the keyboard starts at the
   top of the page again. Press Tab twice, to "Skip to main navigation
   menu", then Enter. Open the Console only now, and run the same line.
6. Do the same, each time in a new tab, with "Skip to site footer" (Tab
   three times) and, on OJS, with "Skip to the current issue" on the home
   page, `/index.php/publicknowledge/en` (Tab three times).

The home page has two more links once their parts are shown. To see them,
sign in as `rvaca` and, in Settings › Website:

- "Skip to about the journal" (press, server): on "Appearance" › "Theme",
  tick "Show the journal summary on the homepage." and save.
- "Skip to announcements": on "Setup" › "Announcements", tick "Enable
  announcements", enter 2 under "Display on Homepage" and save. Then add
  an announcement on the "Announcements" page.

**Expected**: the part the link names has the focus, so the browser
outlines it and tells a screen reader about it. "Skip to main content" on
the editorial screens does this: sign in as `dbarnes`, press Tab, then
Enter, and the Console answers `<main id="app-main" …>`.

**Observed**: the link disappears and nothing on the page is outlined.
The Console answers `<body …>` for every link, which means that no element
has the focus. The accessibility tree shows no focused element inside the
page either. Pressing Tab once more goes to the first link of the chosen
part: "Home" in the breadcrumbs, "Home" in the menu ("Current", "Catalog"
or "Archives" on 3.5), the logo in the footer, the first article of the
issue.

## Cause

Each skip link is a plain link to an anchor in the page, and a browser
moves the focus to such a target only when the target can take it. None of
them can: they are empty anchors without `href` or `tabindex`. For "Skip to
main content" (`header.tpl:101` in pkp-lib's
`templates/frontend/components/`):

```html
<div class="pkp_structure_main" role="main">
	<a id="pkp_content_main"></a>
```

The links have worked this way since they were added in 2016, when the
`id`s were on the landmarks themselves, which could not take the focus
either. `pkp/pkp-lib#5343` moved the `id`s into the empty anchors in 2019.

The editorial screens had the same need, and ui-library's `SkipLink.vue`
meets it: it sets `tabindex="-1"` on the landmark, focuses it, and removes
the `tabindex` when the focus leaves. Its comment gives the reason: "so
screen‑reader users hear the new region announced".

Reach:

- On `main` and 3.5, six targets: `pkp_content_main` and `siteNav`
  (`header.tpl`), `pkp_content_footer` (`footer.tpl`),
  `homepageAnnouncements` (`announcements_list.tpl`), `homepageAbout` (each
  app's home page template) and `homepageIssue` (OJS). All were checked on
  screen.
- On 3.4 and 3.3 the same, except on OMP's home page (read in the code).
  It has "Skip to spotlights" in place of the about link, and the `id`s
  `homepageSpotlights` and `homepageAnnouncements` are on the `<h2>` and
  the `<div>` themselves (`index.tpl:31` and `:50`). Those cannot take the
  focus either.
- The links and anchors are in the core templates, so every theme that
  uses the core header has the fault, whether or not it builds on the
  default theme.
- The Eidos theme of OJS `main` has skip links of its own, whose main
  target also lacks a `tabindex` (read in the code, not walked).
- Other themes with a header of their own were not checked.

## Proposed fix

Fix the links now with a few lines of JavaScript in the default theme,
before the open pull requests rather than instead of them. The team is
still discussing the menu those bring (`pkp/pkp-lib#13328`); if it replaces
the links, this script has nothing left to do and goes with them.

The script moves the focus the way `SkipLink.vue` does. In each app's
`plugins/themes/default/js/main.js`:

```diff
+	$('.cmp_skip_to_content a').click(function(e) {
+		var $target = $(this.hash);
+
+		// An empty anchor stands for the heading after it, or for the part around it
+		if ($target.is('a:empty')) {
+			$target = $target.next(':header').length ? $target.next(':header') : $target.parent();
+		}
+
+		// The menu is hidden on small screens until it is opened
+		if (!$target.is(':visible')) {
+			return;
+		}
+
+		// Jump first: the browser takes the focus away when it does
+		e.preventDefault();
+		window.location.hash = this.hash;
+		$target.attr('tabindex', -1).one('blur mousedown', function() {
+			$target.removeAttr('tabindex');
+		});
+		$target[0].scrollIntoView();
+		$target[0].focus({preventScroll: true});
+	});
```

The whole change is
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/public-skip-links-leave-focus-behind/fix.diff);
the same file applies to all three apps. The home page's parts get the
focus on their heading, because their `<section>`s have no name to
announce.

It reaches the default theme and its child themes, which load its scripts.
A theme that uses the core header without building on the default theme
keeps the fault, and so does Eidos.

Tried on OJS, OMP and OPS, `main` and 3.5: every link shows the Expected,
in English and, for "Skip to main content", in French. What works today
still does:

- The next Tab reaches the same link as before.
- The address still gets its `#pkp_content_main`, and the browser's Back
  returns to the page as it was.
- After a mouse press in the text, Tab goes to the next link after the
  press.
- The skip links of the editorial screens are unchanged.

**The open pull requests**

`pkp/ojs#5870`, `pkp/omp#2480` and `pkp/ops#1421` replace the links by one
button, "Skip to content", with a menu of the page's landmarks and headings
(SkipTo.js). Tried on `main`, they give part of the Expected:

- "Main" and the headings take the focus. "Navigation: Site Navigation" and
  "Contentinfo" (the footer) still leave it on `<body>`, because SkipTo.js
  chooses the same empty anchors. In the navigation it takes the first
  `<a>`. In the footer it looks for a heading, a section, a paragraph or a
  list item first, and takes the first `<a>` when there is none, as in the
  dataset, whose footer has no text.
- In French the button reads
  `##plugins.themes.default.skipTo.buttonLabel## (Alt+0)`, and the menu's
  two group titles are raw keys too. Today's links are translated.

If the team chooses the menu, removing the empty anchors should settle the
first point (not tried). For the second, the button's label and the two
group titles need a text in every language, or a fallback to English.

**Alternatives**

- `id` and a lasting `tabindex="-1"` on the landmark, in the templates only:
  it needs no script, but after a mouse press anywhere in the text the next
  Tab jumps back to the first link of the page's content (seen on all three
  apps).
- `tabindex="-1"` on the empty anchors: the focus lands on an element with
  no name and no role.

**What goes with it**

- A check with NVDA or JAWS before the issue is closed.
- An e2e scenario: follow each skip link and check that the focus is in the
  part it names.
- Backport: the diff applies as it stands to 3.5, 3.4 and 3.3 on all three
  apps (3.4 and 3.3 not walked). The script also handles a target that is
  the heading or the part itself, as on OMP 3.4 and 3.3; this was tried on
  `main` and 3.5 by moving the `id` in the open page. The announcements
  `<div>` there has no name to announce, so a backport to OMP does better
  with that `id` on its `<h2>`.
- Left out: in a narrow window the menu is folded behind its button, and
  "Skip to main navigation menu" leads to the page's content instead. That
  is so today, and this fix does not change it.

Medium: about twenty-five lines, the same in three app repositories, with a
screen reader check and a test.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/public-skip-links-leave-focus-behind/walk.js).
  `node bin/probe.js all shared/playwright/checks/issues/public-skip-links-leave-focus-behind/walk.js`
  takes the steps. `MODE=setup` (turns on the home page's two other links)
  and then `MODE=nb` run the neighbour check, and
  `PKP_E2E_LINE=stable-3_5_0` runs any of them on 3.5. `bin/try-fix.js`
  applies and reverts the fix.
- The script reads the focused element and Chromium's accessibility tree.
  No screen reader was run: none is installed on the test machine. What
  NVDA, JAWS or VoiceOver say after the jump, today or with the fix, is
  unverified.
- The issue calls the anchor a link without a label (WCAG 2.4.4). In the
  accessibility tree it is a `generic` node, not a link.
- "Skip to main content" was also followed in Firefox on OJS 3.5, with the
  same result (`<body>`). Safari was not driven.
- Tips: `main` OJS 72ce089930 (lib/pkp 63c92db834), OMP fdaa061ad7 and OPS
  02762db6f4 (both lib/pkp d08e06d6ca); 3.5 OJS f773b2bdae, OMP 2b54ca0344,
  OPS a01504111a (all lib/pkp f8d3de8bd3); 3.4 OJS e6d9c737b2, OMP
  3a0c0b1919, OPS 7fd94024c1 (lib/pkp 02ad930c96); 3.3 OJS 57a4f64f2a, OMP
  09af213a7b, OPS 85536745d3 (lib/pkp d37257454f).
- Read in the code for 3.4 and 3.3: each app's `skipLinks.tpl` and home
  page template, and pkp-lib's `header.tpl` and `footer.tpl`, which hold the
  same empty anchors for the main content, the menu and the footer. OMP's
  home page differs as the Cause says.
- The pull requests were tried at 4a9e6d8649 (OJS), 87db9609c3 (OMP) and
  b9fad0cb40 (OPS), which carry SkipTo.js 5.9.1. Why its menu misses the
  empty anchors: `setItemFocus()` sets a `tabindex` before it calls
  `focus()` only when `tabIndex` is below 0, and an `<a>` without `href`
  answers 0 although it cannot take the focus. What it chooses in a footer
  with text was read in the code, not walked.
- The lasting `tabindex` of the first alternative was set in the open page
  by the script (`pressTabindexForGood`), not by a template change. The
  second alternative was tried the same way on OJS 3.5 only.
- PHP 8.3, PostgreSQL; nothing here depends on the database.
