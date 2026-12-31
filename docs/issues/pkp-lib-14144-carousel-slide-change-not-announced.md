# The home page carousel's arrows change the slide without telling screen readers

- **Severity** low
- **Effort** medium
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; the default theme shows no highlights)
  - 3.3: none (code; no highlights)
- **Introduced** `pkp/ojs#4038`, `pkp/omp#1458` and `pkp/ops#567` for `pkp/pkp-lib#9262` · [e1df5d65f7](https://github.com/pkp/ojs/commit/e1df5d65f7778c404502867409616584205c442e) · 2023-09-11 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#14144 (open), this report's origin
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#14144`
- **Checked** 2026-12-31, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A visitor who uses a screen reader presses "Next slide" or "Previous
slide" on the home page's highlights carousel. The slide changes on
screen, but the page gives the screen reader nothing to read out, so the
visitor cannot tell that the press worked or which highlight shows now.

No highlight is lost to them: all the slides, the ones not showing
included, come before the arrows in reading order. It happens in the
default theme, and in OJS's new Eidos theme, on a home page with two or
more highlights.

## Impact

- **Lost.** The confirmation that the slide changed, and which one shows.
- **Who.** Screen-reader users who press the carousel's arrows, in the
  default theme, in a theme that keeps its carousel, or in Eidos. Someone who gets
  there with the Tab key has already been through every slide's button
  and finds the last slide showing, so "Previous slide" is the first
  arrow they can press. A new journal, press or server has no
  highlights until a manager adds them.
- **Way round.** Read the slides instead of using the arrows: all of
  them come before the arrows in reading order, each with its place
  ("2 / 3"), title and button.

Low: only the arrows' feedback is missing.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS, OMP or OPS; the context
  `publicknowledge`). It holds no highlights; the steps add three.
- A screen reader, such as VoiceOver or NVDA. Without one, watch the
  text of the `span.swiper-notification` inside the carousel in the
  browser's developer tools: it is the element meant for these
  announcements.

Adding the highlights:

1. Sign in as `rvaca` (the manager) and open Settings › Website, tab
   "Setup", side tab "Highlights"
   (`/index.php/publicknowledge/en/management/settings/website`).
2. Press "Add Highlight". Type "lt31e First" in "Title",
   "https://example.org/first" in "URL" and "Read more" in "Button
   Label", and press "Save".
3. Add "lt31e Second" (https://example.org/second) and "lt31e Third"
   (https://example.org/third) the same way.

Using the carousel:

4. Sign out, turn the screen reader on and open the home page,
   `/index.php/publicknowledge/en`. The carousel shows "lt31e First".
5. Press Tab until the focus is on the button "Previous slide". On the
   way it passes the three "Read more" links, and the carousel moves
   along with it: it now shows "lt31e Third", and "Next slide" is
   disabled.
6. Press Enter. The carousel shows "lt31e Second".
7. Press Tab to move to "Next slide", and Enter. The carousel shows
   "lt31e Third".

To start from "Next slide" with "lt31e First" showing, press it with the
mouse, or go to it from the screen reader's own list of buttons.

**Expected.** After each press of an arrow the screen reader says which
slide shows now, for example its place and title.

**Observed.** The slide changes each time, and the page gives the screen
reader nothing to announce. The carousel has two live regions, the parts
of a page whose text changes a screen reader reads out. Neither one's
text changes on any press:

```
ol.swiper-wrapper          aria-live="polite"     "lt31e First Read more lt31e Second Read more lt31e Third Read more"
span.swiper-notification   aria-live="assertive"  ""
```

Pressing the arrows with Space, with the mouse or by a bare click event,
which stands in for a screen reader's own press, gives the same result,
and so do steps 5 to 7 in Firefox.

`pkp/pkp-lib#14144` also says that the new slide's title and description
are not in the accessibility tree. They are: all three slides are there
before and after every press.

## Cause

The carousel is drawn by the Swiper library. Its accessibility module
adds the empty `span.swiper-notification` and writes a message to it when
an arrow is used, but only from a `keydown` handler, and it gives that
handler only to arrows that are not real buttons (`A11y`, `initNavEl()`
in Swiper 12.2.0's `swiper-bundle.js`):

```js
if (el.tagName !== 'BUTTON') {
  addElRole(el, 'button');
  el.addEventListener('keydown', onEnterOrSpaceKey);
}
```

PKP's arrows are real buttons, as they should be
(`lib/pkp/templates/frontend/components/highlights.tpl`), so a press goes
through Swiper's click handler, which moves the slide and announces
nothing. The default theme sets the carousel up in
`plugins/themes/default/js/main.js` with Swiper's accessibility texts and
adds no announcement of its own.

The other live region, the list of slides, does not help. Swiper keeps
every slide in the list and only shifts it sideways, so its text never
changes.

A change like this has to reach assistive technology without the focus
moving to it (WCAG 4.1.3 Status Messages, level AA). OJS's accessibility
statement, `docs/vpat.yaml`, says its web pages support this.

Reach:

- The default theme in OJS, OMP and OPS: the same code in each app's
  `main.js` (walked). A theme built on it runs the same script, unless it
  replaces the carousel (code).
- The site's own home page, when it has highlights: the same template and
  script (code).
- The Eidos theme on OJS `main`, off on a new install: its highlights
  carousel is just as silent, and so is its "Recent Issues" carousel
  (both walked). One function in `plugins/themes/eidos/src/js/swiper.js`
  sets up both.

Moving through the slides with the Tab key is not affected. When the
focus reaches a slide's button, Swiper brings that slide into view
(`handleFocus()` in the same module), and the focus itself tells a screen
reader where it is.

## Proposed fix

A proposal; the team decides. Let the theme write the new slide's place
and title into Swiper's own live region when an arrow has moved the
carousel. In each app's `plugins/themes/default/js/main.js`:

```diff
+	// Swiper announces a new slide only for arrows that are not <button>s, so
+	// tell screen readers which slide "Previous slide" or "Next slide" brought
+	function announceSlide(swiper) {
+		var $slide = $(swiper.slides[swiper.activeIndex]);
+		$(swiper.el).find('.swiper-notification').text(
+			$slide.attr('aria-label') + ': ' + $slide.find('.swiper-slide-title').text().trim()
+		);
+	}
+
 	var swiper = new Swiper('.swiper', {
 ...
 		pagination: {
 			el: '.swiper-pagination',
 			type: 'bullets',
+		},
+		on: {
+			navigationNext: announceSlide,
+			navigationPrev: announceSlide,
 		}
 	});
```

Swiper fires `navigationNext` and `navigationPrev` only when an arrow has
moved the carousel, whichever way it was pressed. The place ("2 / 3") is
the label Swiper already gives each slide, so no new translation is
needed.

In Eidos the change goes into `plugins/themes/eidos/src/js/swiper.js`. It
does the same for the highlights, with these differences:

- The theme has no jQuery, so the function uses plain DOM calls.
- "Recent Issues" is left out: the function stops when the slide has no
  `.swiper-slide-title`, which only the highlights have. That carousel
  shows several issues at once (three in the window walked), and Swiper's
  active slide is only the leftmost of them. It needs a message of its
  own, such as the range of issues in view, and the team's word on the
  wording.
- `swiper/css/a11y` is added. Eidos loads Swiper's stylesheets one by one
  and leaves out this one, which hides the live region; without it the
  message would show on the page.
- The arrows' names move from `ally` to `a11y`, the key Swiper reads.
  Under `ally` they are ignored, and the arrows keep Swiper's English
  names in every language (code). The default theme had the same slip
  until
  [c0eb34b2e0](https://github.com/pkp/ojs/commit/c0eb34b2e01daa1b8ffa564d0d6ad9e5ce897542).

The diffs:
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/carousel-slide-change-not-announced/fix.diff)
for the default theme, the same for the three apps, and
[fix-eidos.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/carousel-slide-change-not-announced/fix-eidos.diff)
for Eidos, whose assets are then rebuilt.

Tried on `main` in the three apps and in Eidos: steps 6 and 7 write
"2 / 3: lt31e Second" and "3 / 3: lt31e Third" into the live region.
Nothing is written there when the page loads, when the Tab key moves the
carousel, when a slide is dragged, or when a disabled arrow is pressed.
In the default theme the carousel looks the same to the pixel. In Eidos,
"Recent Issues" stays silent, as it is today.

No screen reader was used, so one pass with VoiceOver or NVDA is owed
before merging. The slide at either end matters most: there the arrow
just pressed is disabled and loses the focus at the moment the text is
written.

**Alternatives**

- Announce on every slide change (Swiper's `slideChange`): it would also
  speak when the Tab key moves the carousel, on top of the button the
  screen reader is reading.
- Turn the arrows into `<div>`s, so that Swiper attaches its own handler:
  that handler runs on Enter and Space only, so a click would still move
  the slide silently, and its message is "Next slide", not which slide
  came.
- Hide the slides that are out of view, so that the list itself changes:
  screen-reader users would lose the way round they have today.

**What goes with it**

- The slide's description is left out of the message, since it can run to
  several paragraphs. The team may want it in, as the issue mentions it.
- Not covered: the focus lost at either end, a separate fault.
- Backport: `fix.diff` applies to `stable-3_5_0` in the three apps (dry
  run). Eidos is not on that branch.
- A theme that sets up a Swiper carousel of its own needs the same lines.
- Guard: an e2e step in this repository's highlights scenarios (spec U11)
  that presses "Next slide" and reads the live region.

Medium: about a dozen lines, but the same change goes into the default
theme in three repositories, and an adapted one into Eidos.

## Evidence

- The kept script
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/carousel-slide-change-not-announced/walk.js)
  takes the Steps on an install freshly loaded from the default dataset:
  `PROBE_FEATURE=<fleet> PROBE_AGENT=<name> node bin/probe.js all shared/playwright/checks/issues/carousel-slide-change-not-announced/walk.js`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. It takes steps 5 to
  7 with the keyboard alone, in Chromium and in Firefox, and then presses
  the arrows from the first slide in the other ways. It logs every change
  of text in the page's live regions, and reads the accessibility tree,
  the focus and the slide in view.
- Two more modes run on the state the Steps leave:
  - `neighbour` checks what the fix must not change: the page load, Tab, a
    drag, a press on a disabled arrow, the French page, a window 375
    pixels wide, a picture of the carousel, a page without a carousel. It
    was run once with the fix and once without.
  - `eidos` (OJS `main`) chooses the theme and ticks its "Highlights" and
    "Recent Issues" home page blocks on screen, publishes four more
    issues, then presses the arrows of both carousels, "Recent Issues" in
    a window 768 pixels wide. It too was run with the fix and without.
- The fix: `node bin/try-fix.js apply <diff> <app>`, then the script; for
  Eidos also `npx vite build` in `plugins/themes/eidos`.
- Walked on `main` and `stable-3_5_0`, OJS, OMP and OPS, with the same
  result on the six installs, on PostgreSQL (the fault is in the browser,
  so the database plays no part). No page script failed. The datasets are
  pkp/datasets bb3985ed (2026-12-30).
- No screen reader was driven, on any version. Both that nothing is
  announced today and that the fix is announced are inferred from the
  text of the live regions, not heard. The issue's own report is from
  VoiceOver with Firefox on macOS.
- The branch tips the walks and code reads used:
  - **`main`:** OJS 8de502dab7, OMP 7671666964, OPS 824447c283; pkp-lib
    df3295ba5e. Swiper 12.2.0.
  - **`stable-3_5_0`:** OJS 1838d13871, OMP 079b6c4f89, OPS 807f78b9f5;
    pkp-lib 8b5600c3fc. Its Swiper is 12.1.2, with the same condition in
    `initNavEl()`.
  - **`stable-3_4_0`** (code): OJS de05379a4d, OMP 6647ac79c9, OPS
    41b29a3db3, pkp-lib 9291a7c93e. pkp-lib has the highlights' classes,
    but no app's templates or themes name highlights or Swiper.
  - **`stable-3_3_0`** (code): OJS 6cf2a862e6, OMP a7c77286ce, OPS
    7d64ebd691, pkp-lib 5dcf8d6e51. No highlights and no Swiper.
- The trace: `git blame` on the `new Swiper` block of `main.js` leads to
  e1df5d65f7 in OJS, 328d82267e in OMP and 654d005b62 in OPS; the
  template with the `<button>` arrows came in pkp-lib 9984fe4470
  (`pkp/pkp-lib#9321`). GitHub links no pull request to the three app
  commits; the numbers in the header are the ones `pkp/pkp-lib#9262`
  lists. The Swiper 10.2.0 added with e1df5d65f7 already had the
  condition, so the carousel never announced a change. Eidos came with
  `pkp/ojs#5784` (2026-12-01).
- Tracker search (2026-12-31): pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops and
  pkp/ui-library, for carousel, swiper, highlights with screen reader or
  accessibility, "slide announced", `swiper-button-next` and Eidos
  accessibility. No second issue covers the fault. The reporter first
  noted it in a comment on `pkp/pkp-lib#12585`, an issue about zoomed
  pages. `pkp/pkp-lib#12666` is about the numbers read out in OMP's "Book
  of the month" carousel.
- Not checked: Safari, a phone's screen reader and the site's own home page
  on screen.
