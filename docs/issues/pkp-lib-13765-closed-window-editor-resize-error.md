# Closing a window before its text box has loaded leaves a script error on every browser resize

- **Severity** low
- **Effort** medium
- **Kind** defect
- **Crash** script
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code; TinyMCE 4, no such resize code)
- **Introduced** `pkp/pkp-lib#6827` for `pkp/pkp-lib#6826` · [b0f4b908d2](https://github.com/pkp/pkp-lib/commit/b0f4b908d240aa24d2b977a9e62f170b4d97a7aa) · 2021-03-04 · Alec Smecher (asmecher)
- **Upstream** pkp/pkp-lib#13765 (open), this report's origin
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#13765`
- **Checked** 2026-12-31, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

On a slow connection, an editor opens a window that holds a formatted
text box, such as "Assign Participant", and closes it before the box has
loaded. From then on the page's own script fails in the browser each time
the browser window changes size, until the page is reloaded. Pressing
"Create New Reviewer" in the Add Reviewer window before its text box has
loaded does the same.

The error shows only in the browser's console. Nothing is lost and the
page goes on working: a text box opened later loads, and its toolbar
follows the window's width.

This happens only with the first formatted text box opened after a page
load, and only if its window is closed, or its form replaced by another,
while that box is still loading.

## Impact

- **Lost**: nothing.
- **Who**: mostly editors and managers, whose windows for assigning,
  emailing and reviewing hold such text boxes, on a slow connection. An
  automated browser test that treats script errors as failures fails now
  and then, which is how the reporter of `pkp/pkp-lib#13765` met it.
- **Way round**: reload the page.

Low: a text box opened later misses one of the two signals its toolbar
uses to follow the window's size, but the other still reaches it, and its
toolbar showed the same buttons as without the error. It would be medium
if a text box or another control on the page stopped working.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, OJS, OMP or OPS. Nothing is
  created and nothing is saved.
- A browser with developer tools. The names below are Chrome's.

Closing a window (OJS, OMP, OPS; the same on `stable-3_5_0`):

1. Sign in as `dbarnes` and open submission 10, "Condensing Water
   Availability Models to Focus on Specific Water Management Systems"
   (`/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=10`)
   [OMP: 16, "A Designer's Log: Case Studies in Instructional Design";
   OPS: 1, "The influence of lactation on the quantity and quality of
   cashmere production", its "Production" entry].
2. In the developer tools' "Network" tab, tick "Disable cache" and choose
   the throttling "3G".
3. Under "Participants", press "Assign". As soon as the form shows, press
   the window's "<". You have about two seconds: the text box is still
   loading while the "Network" tab shows the request for TinyMCE's
   `plugins/fullscreen/plugin.js` [3.5: `plugin.min.js`] as pending.
4. Wait until the "Network" tab is quiet, then choose "No throttling".
5. With the "Console" tab open, make the browser window narrower, then
   wider.

Switching the Add Reviewer form (OJS, OMP):

6. Reload the page and choose "3G" again. [3.5: first set
   `enable_minified = Off` in `config.inc.php`, which the `main` dataset
   already has. With minified scripts the text box loads before the new
   form arrives.]
7. Under "Reviewers", press "Add Reviewer". As soon as "Create New
   Reviewer" shows, press it. The form's text box is already there but
   hidden until a reviewer is picked, so only the same pending request
   shows that it is still loading.
8. Do steps 4 and 5 again.

**Expected.** The console stays empty.

**Observed.** One error each time the size changes, in both cases:

```
Uncaught TypeError: Cannot read properties of null (reading 'innerWidth')
```

They go on after "Assign" is opened again and its text box has loaded,
and stop once the page is reloaded.

Without the throttling, wait until the "Network" tab is quiet before
pressing "<" or "Create New Reviewer": a resize then gives no error. In
this case "<" asks "The data on this form has changed. Do you wish to
continue without saving?" although nothing was typed; answer "OK".

## Cause

pkp-lib's older forms get their text boxes from
`Handler.prototype.initializeTinyMCE()` (`js/classes/Handler.js`), which
creates a TinyMCE editor for each `.richContent` field. No code removes
that editor when the form leaves the page. TinyMCE keeps an editor in its
list, and passes window events to it, until `editor.remove()` is called.

A form leaves the page in two ways:

- **Its window closes.** The Vue component that holds the form,
  ui-library's `AjaxModalWrapper.vue`, only unbinds its own events in
  `onBeforeUnmount()`.
- **Another form or tab takes its place.** `Handler.js` cleans up through
  `unbindGlobalAll()`, which `replaceWith()`, `unbindPartial()` and
  `remove()` call so that "there are no orphaned event listeners". It
  covers the listeners on `pkp.eventBus`, not the editors.

An editor that had finished loading gives no error when left behind. It
only stays in memory until the page is reloaded; whether anyone would
notice that was not measured. One that was still fetching its scripts goes on and builds its frame inside
the form that is no longer in the page. A frame outside the page has no
window, so `editor.getWin()` is `null` from then on. TinyMCE's silver
theme reads the window's width on each resize, because the toolbar mode
is `floating` by default:

```js
editor.on('ResizeWindow ResizeEditor ResizeContent', () => {
    const width = editor.getWin().innerWidth;
```

The error also cuts TinyMCE's own work short. One listener
(`globalEventDelegate` in `tinymce.js`) passes the resize on to every
editor in turn, as `ResizeWindow`, and the error ends that loop. An editor
opened later comes after the broken one and never gets the event. Its
toolbar still follows the window because the theme also listens to the
editor's own frame, whose width changes with the window, and sends
`ResizeContent`. On screen, over the same resizes, a later editor got no
`ResizeWindow` (six without the error) and eight `ResizeContent` (eight
without it).

Editors have been left behind since at least TinyMCE 4. The update to
TinyMCE 5, which brought the silver theme, turned that into this error.

The reach:

- Every pkp-lib or app form with a formatted text box that opens in a
  window drawn by `AjaxModalWrapper.vue`. "Assign Participant" and Add
  Reviewer were tried on screen. Read in the code only, among others: the
  emails to reviewers and users, the review form items, and the section,
  series, issue, chapter and subscription forms.
- The tabs of the user profile leave their editors behind too (on screen,
  after they had loaded, so without the error).
- The forms built in Vue are not affected: TinyMCE's Vue component
  removes its editor when it goes (code).

## Proposed fix

A proposal; the team decides. Remove a form's editors where its other
listeners are already cleaned up, and when its window closes. One new
helper does the removal and both places call it
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/closed-window-editor-resize-error/fix.diff)).

`lib/pkp/js/classes/TinyMCEHelper.js`:

```js
$.pkp.classes.TinyMCEHelper.prototype.removeEditors =
		function($element) {

	if (typeof tinyMCE === 'undefined') {
		return;
	}

	$element.find('.richContent').each(function() {
		var editor = tinyMCE.EditorManager.get(
				/** @type {string} */ ($(this).attr('id')));
		if (editor) {
			editor.remove();
		}
	});
};
```

`lib/pkp/js/classes/Handler.js`, `unbindGlobalAll()`:

```diff
 		this.globalEventListeners = null;
+		$.pkp.classes.TinyMCEHelper.prototype.removeEditors(this.getHtmlElement());
 		this.unbindGlobalChildren();
```

`lib/ui-library/src/components/Modal/AjaxModalWrapper.vue`:

```diff
 onBeforeUnmount(() => {
+	$.pkp.classes.TinyMCEHelper.prototype.removeEditors($(contentDiv.value));
+
```

TinyMCE stops loading an editor that has been removed, so the frame is
never built. `unbindGlobalAll()` is only called for a form that is about
to go, so one line there covers a switched form, a refused form that
comes back, a grid row and a tab.

Tried on `main` in the three apps:

- With the fix the steps give no error, and no editor of a closed or
  switched form is left.
- The same with and without the fix: after a message is typed in "Assign
  Participant", "<" asks about unsaved data. "Cancel" there keeps the
  window and the message, and the form's own "OK" button then assigns the
  person. A
  "Create New Reviewer" form the server refuses comes back with the typed
  message, and once corrected it adds the reviewer and sends that message
  (OJS, OMP). A "Bio Statement" typed in the profile after a change of
  tabs is saved.

**Alternatives**

- The issue's own proposal, the same removal in `Handler.remove()` and
  before `replaceWith()`: it misses a closed window, whose form is held
  by the Vue component, and the tabs (read in the code, not tried).
- Calling `unbindPartial()` from `AjaxModalWrapper.vue`: this would also
  drop the closed form's listeners on `pkp.eventBus`, but it changes more
  than this fault needs and was not tried.

**What goes with it**

- No stored data, API or plugin hook is touched. A plugin's form in such
  a window is covered as well.
- Backport: the diff applies to `stable-3_5_0` in the three apps (dry
  run). 3.4 has no `AjaxModalWrapper.vue` and closes its windows through
  `unbindPartial()`, so it needs the pkp-lib part alone. There,
  `MultilingualInputHandler.isIncomplete_()` reads an editor without
  checking that it exists, and needs that check first.
- Guard: a step in this repository's e2e suite (pkp-e2e, spec U35) that
  closes "Assign Participant" and checks that TinyMCE holds no editor
  whose field has left the page.

Medium: the lines are few, but pkp-lib and ui-library each need their
half, plus a test.

## Evidence

- The kept script
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/closed-window-editor-resize-error/walk.js),
  with its helpers in
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/closed-window-editor-resize-error/lib.js),
  takes the Steps, then the control without throttling, on an install
  freshly loaded from the default dataset:
  `PROBE_FEATURE=<fleet> PROBE_AGENT=<name> node bin/probe.js all shared/playwright/checks/issues/closed-window-editor-resize-error/walk.js`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. It sets the
  throttling through Chromium's developer tools protocol (2000 ms
  latency, 50 kB/s) and lists the editors TinyMCE holds at each step.
- Two more modes: `MODE=neighbour` takes the paths the fix must leave
  alone. `MODE=toolbar` opens "Assign Participant" again after the closed
  window, with and without the failing editor left behind, and counts the
  events this later editor gets (the counts in the Cause are from OJS and
  OPS). The same buttons show in a wide and a narrow window, and with the
  text box in the middle of the window the "..." row opens in the same
  place (OJS, OMP, OPS).
- One difference showed in that mode, on OPS: with the "..." row open at
  the window's bottom edge, narrowing the window put the row 34 pixels
  lower than without the failing editor. Part of the row was outside the
  window either way. The missed `ResizeWindow` is the likely reason, but
  that is not shown: sending the event to the editor by hand afterwards
  did not move the row.
- The fix: `node bin/try-fix.js apply shared/playwright/checks/issues/closed-window-editor-resize-error/fix.diff <app>`,
  the walk and `MODE=neighbour`, `revert`, and `MODE=neighbour` again.
- 3.5 was walked twice on OJS and OMP. As the dataset comes
  (`enable_minified = On`), closing the window gives the error and
  switching the form does not, because TinyMCE's minified plugin arrives
  before the new form. With `enable_minified = Off` both do.
- Code reads:
  - 3.4: `Handler.js` creates the editors the same way and removes none,
    `ModalHandler.modalClose()` empties the window without removing them,
    and `AdvancedReviewerSearchHandler` switches its form with
    `replaceWith()`. TinyMCE 5.10.9 sets `toolbar_mode` to `floating` when
    the settings give none, as here, and its silver theme has the same
    `editor.getWin().innerWidth` line. That TinyMCE was also tried alone
    on an empty page: with the form taken out while the scripts loaded, a
    resize gave the same error.
  - 3.3: the same handlers with TinyMCE 4.9.11, whose modern theme does
    not read the frame's window on a resize. Tried alone the same way, it
    gave one error while loading ("reading 'setAttribute'") and none on a
    resize.
  - `pkp/ui-library#1107` and `pkp/ui-library#1108`, both open, move 3.4
    and 3.3 to TinyMCE 8. 3.3 would then have the resize code too.
- Introduced: the editors have been created without being removed since
  [3f5f8361f0](https://github.com/pkp/pkp-lib/commit/3f5f8361f0f23efdc8137696d98fb2fef8e2a92e)
  (2014-12-10), which moved to TinyMCE 4; the code before it removed none
  either. The commit named in the header moved pkp-lib to TinyMCE 5 and is
  the first with the failing resize code. It is on 3.4, 3.5 and `main`,
  not on 3.3.
- Upstream search, 2026-12-31: pkp/pkp-lib, pkp/ui-library and the three
  apps, issues and pull requests, for "innerWidth", "tinymce" with
  "resize", "modal" and "toolbar", `editor.remove`, `initializeTinyMCE`
  and `unbindGlobalAll`. Read and not the same fault:
  `pkp/pkp-lib#13177` (a text box shows the text of an earlier window) and
  `pkp/pkp-lib#13489` (language boxes that stay greyed out, closed).
- Tips:
  - `main`: OJS 8de502dab7 (lib/ui-library 2d8999b9), OMP 767166696 and
    OPS 824447c283 (lib/ui-library f8f56a67); lib/pkp df3295ba5e; TinyMCE
    8.12.0.
  - 3.5: OJS 1838d13871 and OMP 079b6c4f8 (lib/ui-library 0f33b2fc), OPS
    807f78b9f5 (lib/ui-library 71c96fb7); lib/pkp 8b5600c3fc; TinyMCE
    7.9.3.
  - 3.4: OJS de05379a4d, OMP 6647ac79c, OPS 41b29a3db3; lib/pkp
    9291a7c93e, lib/ui-library a82664be.
  - 3.3: OJS 6cf2a862e6, OMP a7c77286c, OPS 7d64ebd691; lib/pkp
    5dcf8d6e51, lib/ui-library 7f29ba6b.
- The walks ran on PostgreSQL.
- Not driven: 3.4 and 3.3 through their screens, the other windows named
  in the Cause, Firefox and Safari.
- Unverified: how often this happens in ordinary use, and how much memory
  the editors left behind take.
