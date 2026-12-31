# The focus ring on the review reminder and "Days since last activity" sliders is too faint for keyboard users

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; another slider, with the browser's own focus outline)
  - 3.3: none (code; another slider, with the browser's own focus outline)
- **Introduced** `pkp/ui-library#343` for `pkp/pkp-lib#9857` · [80788548](https://github.com/pkp/ui-library/commit/80788548b14c530623341f6c7bd174636e9cdbf7) · 2024-04-10 · Jarda Kotěšovec (jardakotesovec)
- **Upstream** pkp/pkp-lib#13838 (open), this report's origin; it also asks for the browser's own slider in place of this one, which stays open there
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#13838`
- **Checked** 2026-12-31, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

Someone who moves through a form with the Tab key and reaches a slider
gets only a pale blue ring around its handle to show where they are. The
ring's contrast with the white page is 2.28:1, where the accessibility
guidelines (WCAG 2.1, level AA) ask for at least 3:1, so someone with low
vision can lose their place on the page.

The slider itself works from the keyboard: the arrow keys, Home and End
move it, and nothing entered is lost. Managers and editors meet the ring
on the four sliders under "Set Reminders for Review" in the review
settings (OPS has none). They, authors and reviewers meet it on "Days
since last activity" in the filters of their submission lists.

## Impact

- **Lost.** A clear sign of which control has the focus. Someone who
  misses it can change a slider's value without meaning to, by pressing
  an arrow key.
- **Who.** People with low vision who work with the keyboard: editors,
  authors and reviewers in the "Filters" of their submission lists, and
  the managers and editors who set the review reminders.
- **Way round.** The value beside the slider changes with each key press,
  which shows where the focus is. On `main` each of the five sliders also
  has a number box beside it that sets the same value and shows its focus
  clearly. 3.5 has no such box. In `pkp/pkp-lib#9360` a tester reports
  that with Firefox and VoiceOver on macOS neither the slider nor the
  number box can be changed.

Low: every value can still be set with the keyboard. It would be medium
if the handle showed no focus at all.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, OJS, OMP or OPS. Nothing is
  created and nothing is saved. The steps are the same on the
  `stable-3_5_0` dataset, where Tab goes straight from one slider to the
  next, as there are no number boxes.

Review reminders (OJS, OMP):

1. Sign in as `dbarnes` and open Settings › Workflow, tab "Review", side
   tab "Setup"
   (`/index.php/publicknowledge/en/management/settings/workflow`).
2. Click the heading "Set Reminders for Review" and press Tab. The focus
   is on the handle of "Review Request Response - Before Due Date".
3. Compare the handle with the three below it, and measure the ring's
   colour against the page with a contrast checker's colour picker.
4. Press Right Arrow three times, then End, then Home.
5. Press Tab until the focus is on the next slider, and so on through all
   four.

Dashboard filter (OJS, OMP, OPS):

1. Sign in as `dbarnes`, open the editorial dashboard
   (`/index.php/publicknowledge/en/dashboard/editorial`) and press
   "Filters".
2. Press Tab until the focus is on the handle of "Days since last
   activity".

**Expected.** The mark that shows the focus has a contrast of at least
3:1 with the colours next to it (WCAG 2.1, success criterion 1.4.11
Non-text Contrast).

**Observed.** A ring 3 pixels wide appears around the handle, the same on
each of the five sliders. Read from the pixels on the screen:

```
ring    #7fb3cb
page    #ffffff   2.28:1 with the ring
handle  #006798   2.71:1 with the ring
```

The keys in step 4 work: the value goes to "3 days before due date", "14
days before due date" and "No reminder set".

In the same review form, a checkbox that has the keyboard focus gets an
outline in `#006798`, at 6.19:1.

`pkp/pkp-lib#13838` also says that the sliders cannot be used with the
keyboard and give a screen reader no name, role or value. Neither showed
in Chromium or Firefox: the keys work as above, and each handle is a
`slider` named by its label, with its limits and a text such as "3 days
before due date".

## Cause

Both screens use ui-library's `FieldSlider`
(`src/components/Form/fields/FieldSlider.vue`), which styles the handle of
PrimeVue's `Slider`. The handle's classes remove the browser's outline
and put a ring in its place, in the primary colour at half opacity:

```js
'focus-visible:outline-none focus-visible:outline-offset-0 focus-visible:ring',
'ring-primary/50',
```

Over the white page, `#006798` at 50% becomes `#7fb3cb`.

Where the component is used:

- The four sliders of `PKPReviewSetupForm`: on screen, OJS and OMP. OPS
  has no review settings.
- "Days since last activity" of `PKPSubmissionFilters`: on screen, in the
  editorial dashboard's "Filters" on all three apps. The lists "My
  Submissions as Author" and "My Assignments as Reviewer" open the same
  window (code).
- A plugin's form that adds a `FieldSlider` gets the same ring (code).

Three other focus marks in ui-library are faint as well, but not because
of these classes. They use Tailwind's `ring-2` and end up with its default
colour, a blue at half opacity. All three were measured on screen, on all
three apps:

- the "Close" button of a side window (`SideModalBody.vue`), 1.73:1. It
  does name a colour, `focus:ring-indigo-500`, but `tailwind.config.js`
  replaces Tailwind's palette and has no indigo, so the class does
  nothing.
- the title of a side window, which takes the focus when the window opens
  (the same file), 1.73:1. It names no colour.
- the link "Skip to main content" at the top of every back-office page
  (`SkipLink.vue`), 1.85:1; "Skip to main navigation menu" beside it has
  the same classes (code). Neither names a colour.

## Proposed fix

A proposal; the team decides. Give the handle the solid outline that
ui-library's `FieldOptions.vue` gives radio buttons and checkboxes: 2
pixels in the primary colour, 1 pixel away from the control
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/slider-keyboard-focus-ring-faint/fix.diff)):

```diff
-						'focus-visible:outline-none focus-visible:outline-offset-0 focus-visible:ring',
-						'ring-primary/50',
+						'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary',
```

The gap keeps the outline apart from the handle, which has the same
colour.

`MultiSelect.vue` writes the same outline in the same classes, but with a
bare `outline-none` in front. That one is left out here on purpose. In
Tailwind 3 it is a transparent outline 2 pixels wide, and in forced
colours (Windows High Contrast) the browser gives a transparent outline a
visible colour, so every handle would be outlined all the time.

This is a first step and does not close `pkp/pkp-lib#13838`. In
`pkp/pkp-lib#9360` the team left two things to that issue: the change to
the browser's own `<input type="range">`, which needs a UX decision, and
the fault with Firefox and VoiceOver on macOS.

Tried on `main` in the three apps:

- With the fix the outline around each slider's handle is `#006798`,
  6.19:1 against the page, and the keys work as before.
- At rest the handle looks the same to the pixel. A mouse press alone
  shows no outline. After the keyboard has been used on the page, a mouse
  press can bring the mark up; it does so today as well, because the
  browser then counts the press as keyboard focus.
- The focus marks of a checkbox and a number box in the same form, of the
  skip link and of the side window are unchanged.
- In forced colours, in Chromium and Firefox, the handle has no outline
  at rest and a solid one on focus (at least 11:1), as it has without
  the fix. With `MultiSelect.vue`'s bare `outline-none` added (tried on
  OMP) every handle was outlined at rest, and focus moved the outline 1
  pixel closer to the handle and, in Chromium, from black to dark blue.

**Alternatives**

- Keep the ring and drop the `/50`: enough contrast with the page, but
  the ring touches a handle of the same colour, so the focus shows only
  as a larger dot.
- Go straight to the browser's own `<input type="range">`, which draws
  its own focus mark: a larger change that waits for the UX decision
  above.

**What goes with it**

- The three other faint marks named in the Cause are left out: they do
  not come from this line. Tailwind's default ring can be set in one
  place, `ringColor` and `ringOpacity` in `tailwind.config.js` (not
  tried).
- No stored data, API or plugin hook is touched.
- Backport: the diff applies to `stable-3_5_0` in the three apps (dry
  run).
- Guard: a step in this repository's e2e suite (pkp-e2e, spec U29) that
  brings the focus to a reminder slider with Tab and checks that its
  outline is solid and in the primary colour. Nothing is asked of pkp's
  own repositories.

Small: one line of classes in one component, and a test.

## Evidence

- The kept script
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/slider-keyboard-focus-ring-faint/walk.js),
  with its helpers in
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/slider-keyboard-focus-ring-faint/lib.js),
  takes the Steps on an install freshly loaded from the default dataset:
  `PROBE_FEATURE=<fleet> PROBE_AGENT=<name> node bin/probe.js all shared/playwright/checks/issues/slider-keyboard-focus-ring-faint/walk.js`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. It takes a picture
  of each handle before and after the Tab press and compares the two
  pixel by pixel. 2.28:1 is the contrast of the ring's most common colour,
  and no part of the ring read above the handle does better.
- Three more modes: `neighbour` reads the handle at rest and after a mouse
  press, the focus of a checkbox and of the number box in the same form,
  the first skip link, and the "Filters" window's title and "Close"
  button. `firefox` takes the first slider's steps in Firefox 153 (OJS,
  `main` and 3.5), with the same ring and the same key results.
  `forced` takes the first slider in forced colours, in Chromium and
  Firefox, using Playwright's emulation: at rest, pressed with the
  mouse, focused with Tab, and pressed again.
- The fix: `node bin/try-fix.js apply shared/playwright/checks/issues/slider-keyboard-focus-ring-faint/fix.diff <app>`,
  the walk, `neighbour` and `forced`, `revert`, and the last two again
  without the fix.
- What a screen reader is given, on both versions: the role `slider`, the
  label as the name, `aria-valuemin`, `aria-valuemax` and
  `aria-valuetext`. On 3.5 a reminder never set has no `aria-valuenow`
  until the slider is first moved; its text already reads "No reminder
  set".
- The issue's other point, a handle smaller than 24 by 24 pixels, holds
  as a measure (18.3 pixels). WCAG 2.2's criterion 2.5.8 excepts a small
  target with enough room around it, and these stand alone on their
  lines (judged from the screenshots). It was not taken further.
- Code reads:
  - 3.5: `FieldSlider.vue` has the same two lines.
  - 3.4 and 3.3: `FieldSlider.vue` does not exist. "Days since last
    activity" is `Filter/FilterSlider.vue`, a browser
    `<input type="range">` with a styled track and handle and no rule on
    its outline; the review reminders are text fields
    (`PKPReviewSetupForm`).
  - OPS: the shared `lib/pkp/templates/management/workflow.tpl` shows
    `PKPReviewSetupForm` only where `ManagementHandler::hasReviewStage()`
    is true, and OPS has no review stage.
  - The number box: in `FieldSlider.vue` on `main`, so beside every
    slider; not in the file on 3.5.
- Upstream search, 2026-12-31: pkp/pkp-lib, pkp/ui-library and the three
  apps, issues and pull requests, for "slider" with "keyboard" and
  "focus", "focus contrast", "focus indicator", "focus ring", "days since
  last activity", `FieldSlider` and `ring-primary`. Read and not the same
  fault: `pkp/pkp-lib#12748` (the user menu's focus mark),
  `pkp/pkp-lib#9360` (the number box, closed), `pkp/pkp-lib#11008` and
  `pkp/pkp-lib#11061` (the slider's look and reach by mouse).
- Tips:
  - `main`: OJS 8de502dab7 (lib/ui-library 2d8999b9), OMP 767166696 and
    OPS 824447c283 (lib/ui-library f8f56a67); lib/pkp df3295ba5e.
  - 3.5: OJS 1838d13871 and OMP 079b6c4f8 (lib/ui-library 0f33b2fc), OPS
    807f78b9f5 (lib/ui-library 71c96fb7); lib/pkp 8b5600c3fc.
  - 3.4: OJS de05379a4d, OMP 6647ac79c, OPS 41b29a3db3; lib/pkp
    9291a7c93e, lib/ui-library a82664be.
  - 3.3: OJS 6cf2a862e6, OMP a7c77286c, OPS 7d64ebd691; lib/pkp
    5dcf8d6e51, lib/ui-library 7f29ba6b.
- Not driven: 3.4 and 3.3, the authors' and reviewers' lists, and the
  second skip link, which has the same classes as the first.
- Unverified: no screen reader was used, so the report about
  VoiceOver and Firefox is the tester's, not this walk's. Safari was not
  tried. Forced colours were emulated, not read on Windows.
