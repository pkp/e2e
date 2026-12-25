# Choosing a format under "More Citation Formats" drops the keyboard focus instead of returning it to the button

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS (code; OMP and OPS do not ship the plugin)
- **Introduced** `pkp/citationStyleLanguage` commit, no pull request · [6307695](https://github.com/pkp/citationStyleLanguage/commit/63076950ed0a65e9f66d22458f90732e746ff2db) · 2017-07-05 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#12679 (open), this report's origin; fix in PR pkp/citationStyleLanguage#172 (open), not yet in main, which also marks the chosen format in the list and renames the button after it; pkp/ojs#6093 (open) only runs the tests with that PR
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#12679`
- **Checked** 2026-12-25, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

When a reader opens "More Citation Formats" on an article's, a book's
or a preprint's page and chooses a format such as "Chicago", or
downloads the citation from the same list, the list closes and the
keyboard focus is lost. It should return to the "More Citation Formats"
button.

The citation does change and the file does download. A reader who works
by keyboard or screen reader is left with nothing in focus. By keyboard,
Shift+Tab goes back to the button and Tab carries on after the list.

It was seen with the Default Theme, where the "Citation Style Language"
plugin is on; a manager has to turn it on. OJS's Eidos theme has a
citation window of its own without this fault. Other themes were not
looked at.

## Impact

- **Lost.** The focus, each time a reader chooses a format or a
  download: no control has it, and nothing on the page shows where the
  reader is. No data is lost.
- **Who.** Readers who use a keyboard or a screen reader. The
  accessibility audit in `pkp/pkp-lib#12679` reports that with Windows
  Narrator the focus went to the top of the page and the choice of
  "Chicago" was not announced.
- **Way round.** By keyboard, one key press, checked in Chromium and
  Firefox. Nothing was checked with a screen reader. If it starts again
  from the top, as the audit reports, the reader has to find "How to
  Cite" again, which is a longer way back.

Low: the reader gets the citation or the file they asked for, and the
way back is short by keyboard. The issue also says that the format goes
back to the default one, so that other formats are out of reach. That
would make it medium, but the chosen citation stayed on the page in
every walk.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, `main`: the OJS journal, the OMP press
  and the OPS server, each `publicknowledge`.
- The "Citation Style Language" plugin is off in the dataset. On each
  app, sign in as `rvaca`, open Settings › Website › "Plugins", tick
  "Citation Style Language", then sign out.

Choosing a format:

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
2. Press Tab until "More Citation Formats", under "How to Cite", has
   the focus, then press Enter. The list opens.
3. Press Tab six times, to "Chicago", then press Enter.
4. In the browser's console, read `document.activeElement`.

Downloading:

5. Reload the page and open the list again as in step 2.
6. Press Tab to "Endnote/Zotero/Mendeley (RIS)", press Enter, and read
   `document.activeElement` again.

**Expected.** The Chicago citation replaces the one shown, the list
closes, and the focus is on the "More Citation Formats" button. After
the download the focus is on the button too.

**Observed.** The Chicago citation replaces the one shown and the list
closes, but `document.activeElement` is `<body>`: nothing has the focus.
The same happens after the download, and when "Chicago" is chosen with
the mouse. Chrome logs:

```
Blocked aria-hidden on an element because its descendant retained focus.
```

Control: closing the list with the button itself keeps the focus on the
button.

## Cause

The plugin's page script,
`plugins/generic/citationStyleLanguage/js/articleCitation.js`, closes
the list when any link in it is pressed, and does nothing about the
focus:

```js
// Close the dropdown when any link or button inside is clicked
citationFormatDropdown.querySelectorAll('a, button').forEach((elem) => {
	elem.addEventListener('click', () => {
		citationFormatBtn.setAttribute('aria-expanded', false);
		citationFormatDropdown.setAttribute('aria-hidden', true);
	});
});
```

The stylesheet hides whatever carries `aria-hidden="true"` in the block
(`display: none`). At that moment the pressed link has the focus. A
hidden element cannot keep it, so the browser moves it to the page's
body. A control that closes itself has to move the focus first; without
that the page fails WCAG 2.4.3 Focus Order (level A), the criterion
`pkp/pkp-lib#12679` names.

The citation itself, `#citationOutput`, is already a live region
(`role="region" aria-live="polite"`), which is meant to make a screen
reader speak the new citation. Whether one does was not tested, with or
without the fix below.

Reach:

- Every link in the list, formats and downloads alike (on screen).
- OPS prints the block from its own
  `templates/frontend/objects/preprint_details.tpl` and loads the same
  script (on screen).
- A book chapter's page shows the same block (code).
- The Eidos theme on OJS `main` has a citation window of its own, with
  a select box, and does not use this script (code).

## Proposed fix

Move the focus to the button before the list is hidden, in the
plugin's script. This is a proposal, tried on `main`; the team decides.
The diff is
[`fix.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/citation-format-choice-drops-focus/fix.diff),
written against the app root:

```diff
--- a/plugins/generic/citationStyleLanguage/js/articleCitation.js
+++ b/plugins/generic/citationStyleLanguage/js/articleCitation.js
 	citationFormatDropdown.querySelectorAll('a, button').forEach((elem) => {
 		elem.addEventListener('click', () => {
+			// Hiding the list would drop the focus from the link in it
+			if (citationFormatDropdown.contains(document.activeElement)) {
+				citationFormatBtn.focus();
+			}
 			citationFormatBtn.setAttribute('aria-expanded', false);
```

With it in, the focus is on "More Citation Formats" after a format and
after a download, by keyboard and by mouse, and Chrome's message is
gone. The button's name, opening and closing it, and the Tab order
around it are as before.

The focus moves while Enter is still being handled, so the button could
have taken the same key press and opened the list again. It does not:
in Chromium and in Firefox, with Enter tapped or held for 150 ms, the
list closes once and stays closed.

ui-library's `DropdownActions.vue` does the same in `handleSelect()`: it
focuses its button before it acts on the choice.

The condition acts only when the focus is in the list. Safari does not
focus a link on a mouse click, so there a choice by mouse would leave
the focus as it is today; a choice by keyboard is covered. Safari was
not tested.

**The open pull request.** `pkp/citationStyleLanguage#172` already holds
these lines. The recommendation is to cut it down to them and merge
that. As it stands
([`fix-pr172.diff`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/citation-format-choice-drops-focus/fix-pr172.diff),
tried too) it returns the focus, but on OJS and OMP it also gives the
button an `aria-label` that replaces its name. The button is then
"Citation Format Selected, APA" from page load, and "More Citation
Formats", the text on screen, is no longer part of its name (WCAG 2.5.3
Label in Name, level A).

**Does it answer the whole issue?** It answers the lost focus. The issue
also says the choice is not announced, and that needs a check with a
screen reader once the fix is in. If the new citation is still not
spoken, the live region is the place to look: `pkp/pkp-lib#5193` made it
`assertive` in OJS in 2022
([57053bdeba](https://github.com/pkp/ojs/commit/57053bdeba)) because
testers did not get the `polite` one, and the change was lost when the
block moved into the plugin
([77bac8d23c](https://github.com/pkp/ojs/commit/77bac8d23c)).

**Alternatives**

- Telling the chosen format as the button's description
  (`aria-describedby`) and marking it in the list, as a corrected form
  of the rest of `pkp/citationStyleLanguage#172`. It helps every reader,
  but the lost focus does not need it: it adds a new string, and OPS's
  own template needs the same attributes. It can follow as a change of
  its own.
- Moving the focus to the citation instead of the button: the reader
  would leave the control they were using, and the live region is
  already there to announce the citation.

**What goes with it**

- Branches: the plugin's `main`; the diff applies as it stands to its
  `stable-3_5_0` and `stable-3_4_0`. On `stable-3_3_0` the same lines go
  into the jQuery listener. Tried on `main` only.
- On OMP the focused button looks the same as any other time: the
  plugin's stylesheet sets `outline: 0` on it, and OMP's Default Theme
  adds no mark of its own (OJS's and OPS's turn it grey). A sighted
  reader of a press will still not see where the focus went. That is a
  separate fault, left out here.
- The same script has another fault: the button opens nothing when no
  additional format is ticked
  ([its report](https://github.com/pkp/e2e/blob/main/docs/issues/U13-A9-more-citation-formats-opens-nothing.md)).
  The two diffs apply together on `main`. On 3.5 and 3.4 the other one
  needs adapting first, because the block is in `citationblock.tpl`
  there.
- Guard: an e2e step in this repository's citation scenarios (specs U13
  and U69), that the button has the focus after a format is chosen.

Small: three lines in one listener, with no new string and no change to
the markup.

## Evidence

- Kept script that takes the Steps on OJS, OMP and OPS, on installs
  freshly loaded from PKP's default test dataset (pkp/datasets 001353c,
  the `main` and `stable-3_5_0` PostgreSQL dumps, no upgrade needed):
  [`shared/playwright/checks/issues/citation-format-choice-drops-focus/walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/citation-format-choice-drops-focus/walk.js),
  run with `PROBE_FEATURE=issues-lt25e PROBE_AGENT=lt25e node bin/probe.js all shared/playwright/checks/issues/citation-format-choice-drops-focus/walk.js`.
  It records the element in focus, the list, the citation and the
  button's name in Chromium's accessibility tree after each choice, and
  where the next Tab and Shift+Tab go, and repeats the "Chicago" choice
  in Firefox.
- Walked on `main` (OJS 72ce089930, OMP fdaa061ad7, OPS 02762db6f4; the
  plugin at 193ffbc) and on `stable-3_5_0` (OJS f773b2bdae, OMP
  2b54ca0344, OPS a01504111a; the plugin at 6d955e1), with the same
  result on the six installs. No page script failed.
- The fix: `node bin/try-fix.js apply shared/playwright/checks/issues/citation-format-choice-drops-focus/fix.diff ojs omp ops`,
  then the script as above. `MODE=nb` in front of it checks that nothing
  else about the button changes: its records with the fix in and out
  differ only in where the focus is after a choice and in Chrome's
  message. `MODE=key`, also run with the fix in and out on the three
  apps, is the check of the Enter key in Chromium and Firefox: with the
  fix the button gets the key's release and no press or click, and its
  `aria-expanded` changes once. `fix-pr172.diff` was tried with the
  script and `MODE=nb`. On OPS it leaves the button's name alone,
  because OPS's template has no `data-selected-label`.
- `pkp/pkp-lib#12679` also says the format goes back to the default one
  and that opening "Chicago" in a new tab shows the default citation.
  The first did not show (Impact); the second was not walked here.
- 3.4 (code): `stable-3_4_0` of OJS (e6d9c737b2), OMP (3a0c0b1919) and
  OPS (7fd94024c1) pin the plugin at 8f54149, whose script has the same
  listener and whose stylesheet has the same rule.
- 3.3 (code): OJS `stable-3_3_0` (57a4f64f2a) pins the plugin at
  648ae36, whose jQuery script closes the list the same way; the
  Default Theme's `article_details.less` hides it. OMP (09af213a7b) and
  OPS (85536745d3) do not ship the plugin.
- The trace: `git blame` on the listener gives 6b5f515
  (`pkp/citationStyleLanguage#113`), which rewrote it from jQuery;
  6307695 created the script and holds the same listener.
- Tracker search (2026-12-25): pkp/pkp-lib, pkp/ojs, pkp/ui-library and
  pkp/citationStyleLanguage, for the citation formats with focus,
  keyboard, screen reader, dropdown and aria, and for
  `articleCitation.js` and `cslCitationFormats`. No second issue covers
  the lost focus. `pkp/citationStyleLanguage#132` (open) asks for the
  formats to be buttons instead of links, which would not change it.
- Not checked: any screen reader, Safari, a chapter's page, and themes
  other than the default one on screen (Eidos was read in the code).
