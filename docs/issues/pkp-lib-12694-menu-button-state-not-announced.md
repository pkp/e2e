# On a phone, the public header's menu button never tells screen readers that the menus opened

- **Severity** low
- **Effort** medium
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** `pkp/ojs#2442` and `pkp/omp#694` for `pkp/pkp-lib#4684` · [b04f34037b](https://github.com/pkp/ojs/commit/b04f34037b72c14e88ace7ef14acff7352084ab9) · 2019-07-11 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#12694 (open), this report's origin; fix in PRs pkp/pkp-lib#14139, pkp/ojs#6340, pkp/omp#2702 and pkp/ops#1634 (open), not yet in main
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#12694`
- **Checked** 2026-12-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

On a phone or in a narrow window, the public header's menus fold behind
a button drawn as three lines. A press opens them, but the button's
name stays "Open Menu", and nothing else tells a screen reader that the
menus are open.

A screen-reader user cannot tell that the press worked, and a second
press, made because the first seemed to do nothing, closes the menus
again. A user who moves on past the button instead comes to the menus.

It shows on the public pages in the default theme.

## Impact

- **Lost.** The confirmation that the menus opened or closed.
- **Who.** Screen-reader users on a phone or in a narrow window, each
  time they use the header's menus. A sighted reader sees the menus open
  and the three lines turn into a cross.
- **Way round.** Press the button once and move on: after the link with
  the site's name come the menus.

`pkp/pkp-lib#12694` also says that a double tap, which is how a phone's
screen reader presses a button, does not open the menus. That claim is
open: no phone and no screen reader was used. The button did open the
menus in a phone emulated in Chromium, in a narrow Firefox window and on
a bare click event.

Low: only the button's state is missing, as long as the double-tap claim
is not confirmed. Confirmed on a phone, it would make this medium or
higher.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, `main`: the OJS journal, the OMP press or
  the OPS server, each `publicknowledge`. No sign-in is needed.
- A phone with its screen reader on, or a browser window about 375
  pixels wide with the developer tools' "Accessibility" pane open.

Steps:

1. Open the home page, `/index.php/publicknowledge/en`. The header shows
   a button with three lines at the top left, and no menus.
2. Move to the button with the screen reader, or select it in the
   "Accessibility" pane, and read its name and state.
3. Press the button (double tap with a screen reader). The menus open
   under the header.
4. Read the button again.
5. Press it once more. The menus close. Read it a last time.

**Expected.** The button reports that it is collapsed at step 2,
expanded at step 4 and collapsed at step 5.

**Observed.** The button has no state, and reads the same all three
times. At step 4, with the menus open, the browser's accessibility tree
has (OJS, addresses left out):

```
- button "Open Menu"
- heading "Journal of Public Knowledge" [level=1]
- link "Journal of Public Knowledge"
- navigation "Site Navigation":
  - list:
    - listitem:
      - link "Home"
```

Control: in a wide window, "About" in the same header opens a list too,
and it does report it: `button "About"` becomes
`button "About" [expanded]`.

## Cause

The button's click handler, in each app's
`plugins/themes/default/js/main.js`, changes only how the menus and the
button look:

```js
	// Toggle nav menu on small screens
	$('.pkp_site_nav_toggle').click(function(e) {
  		$('.pkp_site_nav_menu').toggleClass('pkp_site_nav_menu--isOpen');
  		$('.pkp_site_nav_toggle').toggleClass('pkp_site_nav_toggle--transform');
	});
```

One class shows the menus and the other draws the cross. A button that
opens and closes something has to carry that state in `aria-expanded`,
which is where assistive technology reads it (WCAG 4.1.2 Name, Role,
Value, level A). Neither this handler nor the button's markup in
`lib/pkp/templates/frontend/components/header.tpl` sets it, and the page
has no live region that could announce the change instead.

The name makes it worse: "Open Menu" is fixed text, so it is wrong while
the menus are open.

Reach:

- Every public page that uses the default theme's header: walked on the
  home page, the journal's login page and the site's own login page.
- The default theme's scripts have no other button of this kind: "About"
  and the user menu in a wide window set `aria-expanded` (code).
- The Eidos theme on OJS `main` has a menu button of its own that sets
  `aria-expanded` (code). Other themes were not looked at.

## Proposed fix

Merge the open change: `pkp/pkp-lib#14139` with `pkp/ojs#6340`,
`pkp/omp#2702` and `pkp/ops#1634`. This is a proposal, tried on `main`;
the team decides. The core of it, in each app's
`plugins/themes/default/js/main.js`, puts the look and the state in one
function, so that they cannot drift apart:

```diff
+	function setNavMenuOpen(isOpen) {
+		$navMenu.toggleClass('pkp_site_nav_menu--isOpen', isOpen);
+		$navToggle
+			.toggleClass('pkp_site_nav_toggle--transform', isOpen)
+			.attr('aria-expanded', isOpen);
+	}
+
+	setNavMenuOpen(false);
+
+	$navToggle.click(function() {
+		setNavMenuOpen(!isNavMenuOpen());
+	});
```

It also closes the menus with Escape and returns the focus to the
button. In `header.tpl` it links the button to the menus with
`aria-controls` and names it "Menu", which stays true whether they are
open or closed, from a new translated string, `common.navigation.menu`.

With it in, the button reads "Menu", collapsed, then expanded, then
collapsed again, in OJS, OMP and OPS. The button still works by touch,
mouse, Enter and Space. In a wide window it stays hidden, and "About"
there opens, closes and answers Escape as before. The Tab order is the
same, and a window widened and narrowed again with the menus open keeps
the state right.

The diffs tried are the pull requests' code with the English and French
strings only:
[fix-ojs.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/menu-button-state-not-announced/fix-ojs.diff),
[fix-omp.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/menu-button-state-not-announced/fix-omp.diff)
and
[fix-ops.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/menu-button-state-not-announced/fix-ops.diff).

**The name.** "Menu" takes the place of "Site Navigation"
(`common.navigation.site`), the name first proposed in
[the report on the button's English name](https://github.com/pkp/e2e/blob/main/docs/issues/U08-A7-open-menu-button-always-english.md)
for the same line. That name reused an existing string because a new one
would start out untranslated. The pull request's string does not: it
comes in 61 of pkp-lib's 71 languages, where `common.navigation.site` is
translated in 54.

The new name has a cost. pkp-lib's `Locale::translate()` does not fall
back to English, so in the 10 languages without a `common.po` the
button's name turns from "Open Menu" into the raw key
`##common.navigation.menu##`. Other labels of that header, such as that
of the menus themselves, are raw keys there already.

**Does it settle the whole issue?** It settles the missing state. Two
points of `pkp/pkp-lib#12694` stay:

- The double tap needs a check on a phone with its screen reader on.
- The issue also asks for the focus to move into the menus and be
  trapped there until they close. The pull requests do neither, and
  this report does not recommend it. A trap suits a window that blocks
  the page, and here the rest of the page stays in use. "About" in the
  same header leaves the focus on its button too, and the menus follow
  the menu button with one link between.

**Alternatives**

- Only `aria-expanded`, in the script, with the name left alone: enough
  for the state, but a screen reader would then say "Open Menu,
  expanded".
- A live region that announces "Menu opened", as `pkp/pkp-lib#12694`
  suggests: a second message for what `aria-expanded` already tells,
  and a new string.

**What goes with it**

- The new name also fixes the English name that the other report
  describes, in each of the 61 languages; its own one-line fix is then
  not needed.
- The issue's remark that a tap on "About" in the open menus does
  nothing is a separate fault. It shows on 3.5, where the theme's script
  gives that link the address `#`. On `main` the link opens the "About"
  page since `pkp/pkp-lib#12654`.
- Backport: the script's and the template's changes apply to
  `stable-3_5_0`, `stable-3_4_0` and `stable-3_3_0` (dry run). The string
  has to be added to each branch's own locale files, and every language
  left without it there shows the raw key.
- Guard: an e2e step in this repository's header scenarios (spec U08)
  that reads the button's state before and after a press in a narrow
  window.

Medium: the change is small and already written, but it spans pkp-lib
and the theme's script in all three apps.

## Evidence

- Kept script that takes the Steps on OJS, OMP and OPS, on installs
  freshly loaded from PKP's default test dataset (pkp/datasets c2e54fb,
  the `main` and `stable-3_5_0` PostgreSQL dumps, no upgrade needed):
  [`shared/playwright/checks/issues/menu-button-state-not-announced/walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/menu-button-state-not-announced/walk.js),
  run with `PROBE_FEATURE=issues-lt30b PROBE_AGENT=lt30b node bin/probe.js all shared/playwright/checks/issues/menu-button-state-not-announced/walk.js`.
  It presses the button by touch in Chromium set up as an Android phone
  and by mouse in Firefox at 375 pixels. It also sends the button a bare
  click event with no touch before it, which stands in for a screen
  reader's double tap; no real double tap was made. It records the button's name and state,
  the menus, the focus, the page's live regions and every change of an
  `aria-expanded` in the header, then presses "About" in the open menus.
- Walked on `main` (OJS 8d2302c8f6, OMP b02d83db0, OPS e3793c3433;
  pkp-lib df3295ba5e) and on `stable-3_5_0` (OJS 1838d13871, OMP
  079b6c4f8, OPS 807f78b9f5; pkp-lib 8b5600c3fc), with the same result
  for the button on the six installs. The menus opened on every press.
  No page script failed. On 3.5 the control "About" is a link instead of
  a button, and reports its state too.
- The fix: `node bin/try-fix.js apply shared/playwright/checks/issues/menu-button-state-not-announced/fix-<app>.diff <app>`
  per app, then the script as above. `MODE=nb` in front of it runs the
  neighbour checks: a wide window, the keys, Escape, the Tab stops, a
  window widened and narrowed, French, and the two login pages. Its
  records with the fix in and out differ only in the button's name,
  `aria-expanded` and `aria-controls`, and in Escape closing the menus.
- The pull requests were read at pkp-lib 834e03f250 and as they stood on
  2026-12-30. pkp-lib's adds the string to every language that has a
  `common.po`. The languages without one are `be`, `es_MX`, `ko`, `mn`,
  `ps`, `sq`, `sw`, `ur`, `uz` and `uz_Latn`. The raw key was read in
  `Locale::translate()`, not seen on screen.
- 3.4 (code): `stable-3_4_0` of OJS (de05379a4d), OMP (6647ac79c), OPS
  (41b29a3db3) and pkp-lib (9291a7c93e) have the same handler (`main.js`
  line 55) and the same button (`header.tpl` line 37).
- 3.3 (code): `stable-3_3_0` of OJS (6cf2a862e6), OMP (a7c77286c), OPS
  (7d64ebd691) and pkp-lib (5dcf8d6e51) have both, on the same lines.
- The trace: `git blame` on the handler in OJS gives 54cc1732b5
  (2019-07-22), which renamed its classes; b04f34037b, eleven days
  older, wrote it. Both are by thinkbulecount2 and came in with
  `pkp/ojs#2442`, opened by NateWr. OMP got the handler in 40b6e9ddf8
  (`pkp/omp#694`). OPS holds the OJS commits copied over (8cc7aee38a),
  with no pull request found.
- Tracker search (2026-12-30): pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops
  and pkp/ui-library, for the mobile and hamburger menu with screen
  reader, `aria-expanded` and "not working", for "Open Menu", and for
  `pkp_site_nav_toggle`. No second issue covers the missing state.
- Not checked: a real phone, any screen reader or voice control, and
  Safari (its engine does not start on the test machine), so what a
  screen reader says is inferred from the accessibility tree; themes
  other than the default one on screen (Eidos was read in the code).
