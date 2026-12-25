# A refused "Begin Submission" or "Save" drops the keyboard focus instead of moving it to the errors

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code; the settings forms, not the start of a submission)
- **Introduced** `pkp/ui-library#20` for `pkp/pkp-lib#3594` · [7496b3c2](https://github.com/pkp/ui-library/commit/7496b3c2c4b7872373bc2f2fef0e572bb8301059) · authored 2018-10-23, merged 2019-01-09 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#12599 (open), this report's origin, which also asks for a list of errors at the top of the form; fix in PR pkp/ui-library#934 (open, not yet in main), covering refused forms that show the error line, not the OJS publish window nor a save that succeeds; PR pkp/pkp-lib#13031 (closed without a fix)
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#12599`
- **Checked** 2026-12-25, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

When an author presses "Begin Submission" with a required field empty,
the form shows its errors but the keyboard focus is dropped: nothing on
the page has it. It should move to the line that counts and lists the
errors, just above the button. The settings forms do the same when their
"Save" is refused.

Nothing typed is lost, and the form can be corrected and sent. A person
who works by keyboard or screen reader has to look for the errors, and
nothing on the page says where they are. By keyboard, Shift+Tab reaches
them.

It needs no special setup. This report also covers a "Save" that
succeeds, which drops the focus in the same way and which the open pull
request does not cover.

## Impact

- **Lost.** The user's place on the page, at the moment the form asks
  them to correct something.
- **Who.** Authors, editors and managers who use a keyboard or a screen
  reader. In `pkp/pkp-lib#12599` a JAWS user heard the errors read out
  but was moved to the top of the page, and could not find where the
  errors were shown.
- **Way round.** By keyboard, Shift+Tab goes to "Jump to next error" in
  the error line. A user has to know or guess this, and it was not tried
  with a screen reader.

Low: the task gets done, and the one screen-reader account there is says
the errors were read out. It would be medium if screen-reader users
turned out unable to reach the errors at all, which has not been tested.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, `main`: the OJS journal, the OMP press or
  the OPS server, each `publicknowledge`. Nothing beyond it.

Starting a submission:

1. Sign in as an author: `amwandenga` (OJS), `aclark` (OMP) or
   `ccorino` (OPS).
2. Open "Make a Submission"
   (`/index.php/publicknowledge/en/submission`). Fill in nothing.
3. Press Tab until "Begin Submission" has the focus, then press Enter.
4. Without clicking on the page, read `document.activeElement` in the
   browser's console.

Saving a settings form:

5. Sign in as `dbarnes` and open Settings › Journal (Press, Server) ›
   "Contact".
6. Clear "Name" under "Principal Contact". Press Tab until "Save" has
   the focus, then press Enter.
7. Read `document.activeElement` again.

**Expected.** The focus is on the error line above or beside the button:
"Please correct 5 errors. Jump to next error" at step 4 (4 errors on OMP
and OPS, which ask for no section), and "Please correct one error. Jump
to next error" at step 7.

**Observed.** The error line and the messages show and the button is
disabled, but `document.activeElement` is `<body>` both times. No
element is outlined, and the browser's accessibility tree has no focused
element on the page.

Tab and Shift+Tab carry on from the place of the button. The errors come
before it, so Shift+Tab reaches "Jump to next error" and Tab goes away
from them. On these two pages nothing follows the button, so Tab comes
round to "Skip to main content" at the top, as it also does from the
button before the refusal.

On OJS and OPS, in a window 900 pixels high, the error line of the start
form is also out of sight: the messages under the fields push it below
the edge of the window.

## Cause

The foot of every Vue form is ui-library's `FormPage.vue`
(`lib/ui-library/src/components/Form/`). It disables the submit button
while the form is saving and as long as it has errors:

```vue
:disabled="
	isSaving || !canSubmit || (isLastPage && !!Object.keys(errors).length)
"
```

The user has just pressed that button, so it has the focus. A disabled
button cannot keep it, and the browser moves it to the page's body. A
form that disables the control in use has to put the focus somewhere
first; without that it fails WCAG 2.4.3 Focus Order (level A), one of
the three criteria `pkp/pkp-lib#12599` names. The browser remembers
where the button was, which is why Tab and Shift+Tab go on from there.

The first version of the component (7496b3c2) meant to do this: when
`isSaving` changed it called `this.$refs.buttons.focus()`, "so it
doesn't get dropped as the dom updates". That element was a plain
`<div>` without a `tabindex`, which cannot take the focus, so the call
did nothing. The call was removed in 2022 with the new submission wizard
([467034aa](https://github.com/pkp/ui-library/commit/467034aa4171bca0c46fa9e0e4b8b8dcdaa7cee2)),
which also made the start of a submission one of these forms.

Reach, on the "Contact" form unless said otherwise:

- A save the server refuses, such as an "Email address" of `nobody` (on
  screen).
- A save that succeeds: "Saved" shows, the button is enabled again, and
  the focus stays lost (on screen).
- A save the server does not accept because the user was signed out
  meanwhile (on screen).
- A refusal after a mouse click on the button (on screen).
- A form in a side window: "Add Highlight" in Settings › Website ›
  "Setup" › "Highlights" (on screen).
- Forms that turn the error line off (`showErrorFooter: false`). The one
  that matters most is the OJS publish window on `main`, "Review
  Publishing Details": after a refused "Confirm" the next Tab leaves the
  window for the page behind it (on screen). The others are "Send to
  Text Editor", the author's response to the reviews and the media file
  windows (code).
- Every other form built on ui-library's `Form.vue` with a submit button
  of its own (code). The steps of the submission wizard have none.

## Proposed fix

Note whether the submit button has the focus just before it is disabled.
When the save is over, give the focus back:

- to the error line, when the form has errors;
- to the first refused field, when the form has errors but shows no
  error line, such as the publish window;
- to the button, when there are no errors.

This is a proposal, best made by changing `pkp/ui-library#934`, which is
open and edits the same two files: this replaces its `errors` watcher in
`FormPage.vue`. Its changes to ten field components, which tie each
message to its field, are not touched. The whole diff is
[`fix.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/refused-form-loses-focus/fix.diff),
written against the app root. In `FormErrors.vue` the error line gets
`tabindex="-1"`, so that it can take the focus. In `FormPage.vue` the
button's condition becomes the computed `isSubmitDisabled`, and:

```js
watch: {
	// Runs before the button is disabled in the DOM
	isSubmitDisabled(isDisabled) {
		if (isDisabled) {
			this.submitHadFocus =
				this.$refs.submitButton?.$el === document.activeElement;
		}
	},
},
updated() {
	if (this.submitHadFocus && !this.isSaving) {
		this.submitHadFocus = false;
		this.restoreFocus();
	}
},
methods: {
	restoreFocus() {
		const submitButton = this.$refs.submitButton?.$el;
		if (![document.body, submitButton].includes(document.activeElement)) {
			return;
		}
		const target = Object.keys(this.errors).length
			? (this.$refs.formErrors?.$el ??
				this.$el.querySelector('[aria-invalid="true"]'))
			: submitButton;
		target?.focus();
	},
```

Tried on `main` on the three apps. Both forms of the Steps put the focus
on the error line and scroll it into view, and Tab goes on to "Go to
Submission Language: This field is required." and the rest of the list.
The publish window puts it on "Publication Stage". After a save that
succeeds, or one refused because the user was signed out, it is on the
button. What should stay the same does: a user who goes on to another
field while the save runs stays there, closing the "Add Highlight"
window returns to "Add Highlight", and a corrected start form opens the
wizard.

**No screen reader was run.** The focused error line is a `<div>` with
no role or name of its own, inside a footer that is already announced
when it changes (`aria-live="polite"`). A screen reader may read the
errors twice, or say little on focus. Try it with JAWS or NVDA before
merging; `role="group"` with a label is the likely adjustment.

`pkp/ui-library#934` as it stands was tried first, cut to its two form
files
([`fix-pr934.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/refused-form-loses-focus/fix-pr934.diff)).
With it, the Steps give the expected result. It needs the change above
for three reasons:

- It takes the focus from a user who has moved on. Press "Save" on a
  form that has no errors yet, go on to another field while it saves,
  and the server's refusal pulls the focus out of that field.
- After a save that succeeds the focus is still dropped.
- It does nothing on forms without the error line.

**Alternatives**

- Moving the focus to the first refused field on every form: the user
  could correct it at once, but would skip the count and the list of the
  other errors.
- Leaving the button enabled, so that it never loses the focus: the form
  could then be sent again while it is saving, which the condition is
  there to prevent.

**What goes with it**

- The list of errors at the top of the form, which `pkp/pkp-lib#12599`
  also asks for, is not part of this fix. It is an improvement, and the
  form already has a list at its foot.
- Rich-text fields do not carry `aria-invalid`, so a form without the
  error line still drops the focus when only such a field is refused
  (the author's response to the reviews).
- Other ui-library screens disable a button of their own while they work
  (`DialogBody.vue`, `HighlightsListPanel.vue`, `UserInvitationPage.vue`
  among them). They do not use this component and were not walked.
- 3.5: the same added lines, in
  [`fix-stable-3_5_0.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/refused-form-loses-focus/fix-stable-3_5_0.diff),
  not tried. `git apply` refuses the `main` diff there because the lines
  around it differ (`@showField` for `@show-field`, no `fullWidth`
  footer style).
- 3.4 and 3.3 are on Vue 2 and need the change written by hand into
  their `FormPage.vue`. On 3.3 it replaces the `isSaving` watcher that
  does nothing.
- Guard: an e2e step in this repository's submission wizard scenarios
  (spec U21), that the error line has the focus after a refused "Begin
  Submission".

Small: one component and one attribute in ui-library, with no new
string.

## Evidence

- Kept script that takes the Steps on OJS, OMP and OPS, on installs
  freshly loaded from PKP's default test dataset (pkp/datasets 001353c,
  the `main` and `stable-3_5_0` PostgreSQL dumps, no upgrade needed):
  [`shared/playwright/checks/issues/refused-form-loses-focus/walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/refused-form-loses-focus/walk.js),
  run with `PROBE_FEATURE=issues-lt25g PROBE_AGENT=lt25g node bin/probe.js all shared/playwright/checks/issues/refused-form-loses-focus/walk.js`.
  It records the element in focus, what Chromium's accessibility tree
  calls focused, the form's foot, and where Tab and Shift+Tab go. It
  repeats the start of a submission in Firefox, with the same result.
- What Tab does from the button before a refusal is `MODE=tab` in front
  of the same command, on the six installs. It also presses Tab after a
  refusal by the server, while the page notice stands after the form:
  Tab then goes to the notice's "Close", not to the top of the page. The
  browser ran without a window; in a normal one Tab may stop in the
  browser's own toolbar first.
- Walked on `main` (OJS 72ce089930, OMP fdaa061ad7, OPS 02762db6f4;
  ui-library 2d8999b9 on OJS, f8f56a67 on OMP and OPS) and on
  `stable-3_5_0` (OJS f773b2bdae, OMP 2b54ca0344, OPS a01504111a;
  ui-library 0f33b2fc on OJS and OMP, 71c96fb7 on OPS), with the same
  result on the six installs.
- The Reach marked "on screen" and what the fix must leave alone are the
  same script with `MODE=nb` in front, on the three apps on `main` and
  on OPS on `stable-3_5_0`. "While the save runs" was walked with the
  server's answer held back 2.5 seconds. The publish window is
  `MODE=noline`, on OJS `main`, submission 5; OMP and OPS publish through
  another window.
- The fix: `node bin/try-fix.js apply shared/playwright/checks/issues/refused-form-loses-focus/fix.diff ojs omp ops`,
  the script as above, then with `MODE=nb` and, on OJS, `MODE=noline`;
  reverted, and the same again. `fix-pr934.diff` (`pkp/ui-library#934` at
  eef55ca, its changes to `FormErrors.vue` and `FormPage.vue`) was tried
  the same way, but for the publish window, where its watcher returns at
  once (`!this.showErrorFooter`, code).
- A file refused by the "Logo" upload box also leaves nothing in focus,
  with or without either diff: there the "Upload File" button is
  disabled, by other code.
- `fix-stable-3_5_0.diff` was only checked to apply to the three apps
  with `git apply --check`.
- 3.4 (code): `stable-3_4_0` of OJS (e6d9c737b2), OMP (3a0c0b1919) and
  OPS (7fd94024c1); `FormPage.vue` at ui-library a82664be has the same
  condition and nothing that sets the focus, and the start of a
  submission is `StartSubmissionForm.vue`, built on it.
- 3.3 (code): `stable-3_3_0` of OJS (57a4f64f2a), OMP (09af213a7b) and
  OPS (85536745d3); `FormPage.vue` at ui-library 7f29ba6b has the same
  condition and the `focus()` call on the `<div>` without a `tabindex`.
  The first step of a submission is an older form there
  (`templates/submission/form/step1.tpl`), not read further.
- The trace: `git blame` on the condition gives 467034aa, which only
  reformatted it; `git log -S'isLastPage && '` leads to 7496b3c2, the
  commit that created the component.
- Tracker search (2026-12-25): pkp/pkp-lib, pkp/ui-library, pkp/ojs,
  pkp/omp and pkp/ops, for form errors with focus, keyboard and
  accessibility, and for `FormErrors` and `FormPage.vue`. No second issue
  covers these forms. `pkp/pkp-lib#12635` (open, with PR
  `pkp/pkp-lib#13071`) is about the reader's registration form, which is
  built from other code.
- Not checked: any screen reader, Safari, and the forms of the Reach
  marked "code".
