# A custom block named with "&", or only in a language other than the manager's, can never be placed or removed

- **Severity** medium
- **Effort** medium
- **Kind** regression
- **Crash** script
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code; "&" is not affected there)
  - 3.3: OJS, OMP, OPS (code; "&" is not affected there)
- **Introduced** the name taken from the interface language's box: `pkp/customBlockManager#66` for `pkp/pkp-lib#5619` · [0d29bdac28](https://github.com/pkp/customBlockManager/commit/0d29bdac28eeb4dfbc2b04da8fe1f2e8ce759f0b) · committed 2020-11-12, merged 2020-11-17 · Nate Wright (NateWr). The strip that removes nothing: no PR · [d45c192238](https://github.com/pkp/customBlockManager/commit/d45c192238a8719ff380da703ad45bd5cf601b64) · 2024-02-08 · Alec Smecher (asmecher)
- **Upstream**
  - pkp/pkp-lib#11863 (open). Its third scenario reports a "." in the name refused under "Sidebar"; it does not cover "Edit" and "Delete" or the language.
  - pkp/customBlockManager#17 (open). It proposes generated block names, which would cover this too.
- **Tracked in** spec U09 [A4](https://github.com/pkp/e2e/blob/main/docs/specs/U09-custom-pages-and-blocks.md#a4), [A13](https://github.com/pkp/e2e/blob/main/docs/specs/U09-custom-pages-and-blocks.md#a13)
- **Checked** 2026-12-31, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

Update 2026-12-31: walked again on `main` and `stable-3_5_0`, now with
eleven more names and with a name of spaces alone. The fix is unchanged
and was tried again on these cases. The notes on its backport and on the
upgrade step are corrected.

## Summary

A manager who names a custom block "News 2026 & Events" gets it saved
and listed as "news2026&-events". Its row's "Edit" and "Delete" do
nothing, because the window's own script fails as the list loads, and
the settings refuse to save once it is ticked under "Sidebar". The same
goes for "/", "(", ")", "'", "?", "!" and "%" in a name, so for "Editor's
picks" and "Partners (EU)". A block with ":", ".", "," or a typographic
"’" or "–" in its name can be edited and deleted, but not placed.

A block can also end up with a blank name. That happens when a manager
working in French fills only the "Block Name" box of the journal's
primary language, English, and in any language when the name is spaces
alone. Its row is blank, with neither "Edit" nor "Delete", and "Sidebar"
refuses it. A journal gets one such row: the next block saved without a
name is listed under a random code of 13 letters and digits, and can be
edited, deleted and placed.

The "&" block and the blank one can never be shown, corrected or deleted
from the screens. The manager has to make the block again, with a name
of letters, digits and spaces in the box of the language they work in,
and the stuck row stays.

## Impact

- **Lost**: a block without a working "Edit" and "Delete" is lost with
  its content, and its row stays in the manager's list. A block refused
  only under "Sidebar" can still be opened and its content copied.
  Nothing says why at "Save": the refusal comes only on "Appearance" ›
  "Setup". It gives its reason only when the refused block is the first
  one ticked in the list; below another ticked block, the form says only
  "Please correct one error.". For the blank name the reason points at
  the characters, not at the language.
- **Who**: whoever manages the journal's (press's, server's) settings:
  - `main` and 3.5: each time a name holds one of the signs in the
    Summary.
  - 3.4 and 3.3: a "." breaks "Sidebar", and a title with no Latin
    letter (Greek, Russian, Arabic) gets a blank name.
  - Every version: a manager working in a language other than the
    primary one who leaves their own language's "Block Name" box empty,
    or anyone who types spaces alone, gets a blank name, the first time
    it happens in a journal.
- **Way round**: add the block again, named with letters, digits and
  spaces only, and with the "Block Name" box of the language the
  manager is working in filled (or switch to the primary language
  first). A block whose "Delete" works can be deleted first; a new
  "Block Name" given through "Edit" does not help it, since the name is
  made once, at the first save. Only an edit of the database removes a
  stuck row.

Medium: a settings task fails and the block can be lost, but it can be
made again through the screens and readers never see the stuck one.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`. The dataset has "Custom Block
  Manager" unticked and no custom block; its context's languages are
  English (primary) and French, for the interface and for forms, so
  "Block Name" has an English and a French box.

A name with "&":

1. Sign in as `rvaca` (password `rvacarvaca`), the journal manager
   (press manager, preprint server manager).
2. Open Settings › Website › "Plugins" › "Installed Plugins". Under
   "Generic Plugins", tick "Custom Block Manager".
3. Press the row's arrow, then "Manage Custom Blocks".
4. Press "Add Block". Type "News 2026 & Events" in the English "Block
   Name" box and "Dates" in the English "Content" box, then press
   "Save".
5. Press the new row's arrow, then "Edit".
6. Press "Delete".
7. Close the window and open Settings › Website again. Open
   "Appearance" › "Setup", tick "news2026&-events (Custom Block)" under
   "Sidebar" and press "Save".

Other signs:

8. Repeat steps 3 to 7 with each name in the table under Observed,
   "Our Partners" last. Where "Edit" opens the block's window or
   "Delete" asks its question, press "Cancel", so that the block is
   still there for step 7.

A name typed in the primary language only, by a manager working in
French:

9. Press the initials at the top right and, under "Change Language",
   choose "français".
10. Open Paramètres › Site Web › "Plugiciels"; press the arrow of
    "Gestionnaire de bloc personnalisé", then "Gérer les blocs
    personnalisés", then "Ajouter un bloc".
11. Type "Our Library" in the English "Nom du bloc" box and "Opening
    hours" in the English content box, leave the French boxes empty, and
    press "Enregistrer". Add a second block, "Our Readers", the same way.
12. Press the initials and choose "English". Open Settings › Website ›
    "Plugins" › "Manage Custom Blocks" again.
13. Close the window and open Settings › Website again. Open
    "Appearance" › "Setup", tick " (Custom Block)" (the first block's
    entry, with nothing before the brackets) under "Sidebar" and press
    "Save".

A name of spaces alone, on the dataset loaded afresh (only a journal's
first blank block is stuck):

14. Take steps 1 to 3, then press "Add Block", type three spaces in the
    English "Block Name" box and "Dates" in the English "Content" box,
    and press "Save".
15. Tick " (Custom Block)" under "Sidebar" as in step 13 and press
    "Save".

**Expected**: every block is listed by a name, its "Edit" opens the
block's window, its "Delete" asks "Are you sure you wish to delete this
item? This action cannot be undone.", and every save with it ticked
under "Sidebar" goes through.

**Observed**: step 4 lists the block as "news2026&-events". Steps 5 and
6 open nothing. Each time the window loads its list, the browser
console reads:

```
Syntax error, unrecognized expression: #component-plugins-generic-customblockmanager-controllers-grid-customblockgrid-row-news2026&amp;-events-editCustomBlock-button-6abe9ffadd8a2
Syntax error, unrecognized expression: #component-plugins-generic-customblockmanager-controllers-grid-customblockgrid-row-news2026&amp;-events-deleteCustomBlock-button-6abe9ffaddb84
```

Step 7 is refused under "Sidebar" with "This may only contain letters,
numbers, dashes and underscores." (the save answers 400). Step 8:

| "Block Name" | Listed as | "Edit" and "Delete" | "Sidebar" |
| --- | --- | --- | --- |
| Q/A | q/a | nothing opens | refused |
| Partners (EU) | partners(eu) | nothing opens | refused |
| Editor's picks | editor's-picks | nothing opens | refused |
| Fees? | fees? | nothing opens | refused |
| 50% off | 50%-off | nothing opens | refused |
| Call for papers! | call-for-papers! | nothing opens | refused |
| Contact: us | contact:-us | work | refused |
| v1.2 notes | v1.2-notes | work | refused |
| Books, journals | books,-journals | work | refused |
| Editor’s picks | editor’s-picks | work | refused |
| News 2026 – Events | news2026–-events | work | refused |
| Our Partners | our-partners | work | saved |

Step 12 lists "Our Library" as a blank row with no arrow, and "Our
Readers" under a random code ("6b35d88ebdede"), whose "Edit",
"Delete" and "Sidebar" work. Step 13 is refused. As "our-partners" is
ticked higher in the list by then, the form says only "Please correct
one error.", with no reason under "Sidebar".

Step 14 lists the same blank row, and step 15 is refused with "This is
not a valid string." and "This may only contain letters, numbers, dashes
and underscores.".

Control: "Événements à venir", typed in the English interface, is listed
as "événementsà-venir" and can be edited and placed. In the French
interface, "Our Library" with "Notre collection" in the French box is
listed as "notre-collection" and works.

## Cause

`CustomBlockForm::execute()` (pkp/customBlockManager
`controllers/grid/form/CustomBlockForm.php`, line 105) makes the block's
name when a block is first saved:

```php
$locale = Locale::getLocale();
...
$blockName = preg_replace('[^a-z0-9\-\_.]', '', Str::of($this->getData('blockTitle')[$locale])->lower()->kebab());
```

The name is the block's identifier: the plugin's name in
`plugin_settings`, its entry in the context's `sidebar` setting, and
the grid's row id. So it must be non-empty and hold only letters,
digits, "-" and "_": the `sidebar` setting validates every entry with
`alpha_dash` (pkp-lib `schemas/context.json`, `schemas/site.json`), and
`CustomBlockGridRow::initialize()` adds "Edit" and "Delete" only for a
non-empty name. The statement breaks that rule in two ways:

- It reads the "Block Name" box of the manager's interface language.
  The form checks only the primary language's box: its `required` check
  on `blockTitle` puts a client-side `required` class on that box alone
  (`FormValidator`'s constructor, `textInput.tpl`). So a manager working
  in another language can save a block whose name is empty. That check
  lets spaces through, and the name made from them is empty too.
- The strip removes nothing. `preg_replace()` takes the brackets as the
  pattern's delimiters, so the pattern is the literal text
  `^a-z0-9\-\_.` anchored at the start, which never matches, and every
  character of the title is kept.

The kept sign then reaches the jQuery selector each row control is bound
with: `lib/pkp/templates/linkAction/linkAction.tpl` line 31,
`$('#{$buttonId|escape:jqselector}').pkpHandler(`. The `jqselector`
escape (`PKPTemplateManager::smartyEscape()`) HTML-escapes the id ("&"
to "&amp;", "'" to "&#039;") and backslash-escapes only
`: . [ ] , = @`. jQuery refuses or misreads a selector with any other
ASCII sign in it, so those links get no handler. It takes characters
outside ASCII ("’", "–") as they are.

Only the first empty name is kept: `execute()` gives a name that is
already in the plugin's `blocks` list a `uniqid()` suffix, so the next
one is that 13-character code alone.

0d29bdac28 replaced the typed identifier (validated as
`^[a-zA-Z0-9_-]+$`) with the multilingual title, making the name from
the interface language's box. It shaped the name with Stringy's
`toLowerCase()->dasherize()->regexReplace(…)`; `regexReplace()` runs
`mb_ereg_replace()`, where a pattern needs no delimiters, so the strip
worked. d45c192238 ("Stop using Stringy") moved the same pattern string
into `preg_replace()`, and also swapped `dasherize()` for Laravel's
`kebab()`, which joins a word that does not open with a letter from a
to z to the one before. So the same title gives different names on 3.4 and on 3.5
onwards ("news-2026--events" against "news2026&-events").

Reach:

- Characters, on `main` and 3.5: any character outside letters, digits,
  "-" and "_" makes the "Sidebar" save refuse the block. "Edit" and
  "Delete" also die for the ASCII signs the escaping leaves as they are
  or turns into "&…;". The signs in the Steps were walked; others ('"',
  "+", "#", ";") are read in the code.
- Language: whenever the box of the manager's interface language is
  empty (French and English walked). In a journal with French ticked
  under "UI" and not under "Forms" (Settings › Website › "Setup" ›
  "Languages"), the block window has no French box, so a manager working
  in French cannot name a block at all: the first gets the blank row,
  each later one a random code (walked).
- Spaces alone: any interface language, one-language journals included
  (walked in English; the rest read in the code).
- The server's own check accepts a title with every box empty
  (`FormValidator::isValid()` checks an array only for `!== []`); no
  screen sends one, since the primary box is checked first in the
  browser (read in the code).
- The site's own blocks (Administration › "Site Settings" ›
  "Plugins"): the same form, with the site's primary language in the
  context's place (read in the code, not driven).
- 3.4 and 3.3 still use Stringy, so "&" is stripped there, but "." is
  kept and the "Sidebar" save refuses it. Their strip also removes
  accented and non-Latin letters, so a title with no Latin letter gets
  an empty name, as in the language case (read in the code).

## Proposed fix

Make the name from the primary language's title, the box the form
checks, keep only the characters the `sidebar` setting accepts, and
fall back to a fixed word when nothing is left
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/custom-block-stuck-with-unusable-name/fix.diff);
its paths are relative to the app, `plugins/generic/customBlockManager/…`,
so a PR on pkp/customBlockManager applies it with `git apply -p4`):

```diff
-            $locale = Locale::getLocale();
-
             // Add the custom block to the list of the custom block plugins in the
             // custom block manager plugin
             $blocks = $this->customBlockManagerPlugin->getSetting($contextId, 'blocks') ?? [];
 
-            $blockName = preg_replace('[^a-z0-9\-\_.]', '', Str::of($this->getData('blockTitle')[$locale])->lower()->kebab());
+            $request = PKPApplication::get()->getRequest();
+            $context = $request->getContext();
+            $primaryLocale = $context ? $context->getPrimaryLocale() : $request->getSite()->getPrimaryLocale();
+            $blockTitle = (string) ($this->getData('blockTitle')[$primaryLocale] ?? '');
+            $blockName = trim(preg_replace('/[^\pL\pM\pN_-]/u', '', Str::of($blockTitle)->lower()->kebab()), '-');
+            if ($blockName === '') {
+                $blockName = 'custom-block';
+            }
             if (in_array($blockName, $blocks)) {
```

The character class is the one Laravel's `alpha_dash` accepts, so the
name always passes the `sidebar` check, and names that work today
("our-partners", "événementsà-venir") come out the same. The primary
language follows the plugin's own `CustomBlockPlugin::getContents()`,
which falls back to the context's primary language. The existing
`uniqid()` step still separates two blocks of the same name.

Tried on `main` on the three apps: with the fix, "News 2026 & Events"
became "news2026-events", whose "Edit" opened the block's window,
"Delete" asked, and "Sidebar" saved; the other signs went the same way
("Editor's picks" became "editors-picks", "v1.2 notes" "v12-notes"). The
block saved in the French interface became "our-library", with the
French "Forms" box ticked or not, and the one named with spaces
"custom-block"; each was listed with its arrow and placed without a
refusal; no script error. A check on two ordinary names, with the fix in
and out (2026-10-01), gave "Our Partners" and "Événements à venir" the
same names both times, both editable, placed and shown on the home page.

**Alternatives**

- Keep the interface language and fall back to the primary one when its
  box is empty. It fixes the empty name, but the name then depends on
  who made the block.
- Refuse such titles at "Save", as `pkp/pkp-lib#11863` expects. A
  manager would have to rewrite a reasonable title ("News & Events")
  for an identifier they never need to see.
- A generated name (`uniqid()`), as `pkp/customBlockManager#17`
  proposes. It also ends clashes with other plugins' names
  (`pkp/pkp-lib#6637`). But the list and "Sidebar" show the name, not
  the title (the companion report
  [U09-A1-custom-block-listed-by-made-up-name.md](https://github.com/pkp/e2e/blob/main/docs/issues/U09-A1-custom-block-listed-by-made-up-name.md)),
  so a generated name fits only once that is fixed. The block's element
  id on the public pages, which a journal's stylesheet targets, would
  then be opaque too (`'customblock-' . preg_replace('/\W+/', '-', $name)`
  in `getContents()`).
- The ASCII class the code first meant (`[^a-z0-9_-]`). It would strip
  accented letters from names that work today.

**What goes with it**

- Every instance: a search of pkp-lib, the three apps and their plugins
  for `preg_*` patterns delimited by brackets, and for an identifier
  built from `getData(...)[$locale]`, finds only this statement.
- Stored data: the fix changes only new names, so blocks already saved
  with a blank name or a refused character stay stuck. An upgrade step
  in the plugin could free them (not written, not tried). For every name
  in `blocks` that is empty or fails `alpha_dash`, it makes a new one
  from the block's stored `blockTitle` by the rule above, `custom-block`
  included, and moves the block's `plugin_settings` rows and its
  `blocks` entry to it. Where the new name is taken ("Editor's picks"
  and "Editor’s picks" both give "editors-picks"), it adds the
  `uniqid()` suffix, as `execute()` does. The `sidebar` setting needs no
  change, since it does not accept these names. Any other name stays as
  it is, the 3.4 shape ("news-2026--events") included.
- Backport: `stable-3_5_0` has the same statement (lines 99 and 107),
  but the lines around it differ (the manager plugin is looked up there,
  not passed in), so the diff's second hunk does not apply and its lines
  go in by hand (not tried there). On 3.4 and
  3.3 the primary-language part applies as written. Their
  `toLowerCase()->dasherize()` stays, and the pattern given to Stringy's
  `regexReplace()` becomes `[^a-z0-9\-\_\p{L}]`: without the ".", and with
  other alphabets' letters kept. It has to be `\p{L}`, since
  `mb_ereg_replace()` reads `\pL` as the letters "p" and "L" (checked on
  PHP 8.3; not tried in the apps).
- Guard: the plugin's Cypress test (`cypress/tests/functional/CustomBlocks.cy.js`)
  adding a block named with "&", one named with spaces and one saved in
  another interface language, then editing and placing each; and the e2e scenario in spec
  U09 (a **Planned** item).

Medium: the fix is one statement in one file, but blocks already stuck
on existing installations need an upgrade step to be freed.

## Evidence

- The kept script walks the Steps:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/custom-block-stuck-with-unusable-name/walk.js),
  with its helpers in `lib.js` beside it: steps 1 to 13 as it stands,
  14 and 15 with `MODE=spaces`, and with `MODE=noforms` the journal
  whose forms do not offer French, each on a fresh load of the dataset.
  [neighbour.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/custom-block-stuck-with-unusable-name/neighbour.js)
  walks the two ordinary names (2026-10-01, with the fix in and out).
  On an install freshly loaded from the default dataset, from a pkp-e2e checkout
  (`<feature>` names the set of test installs, `<id>` the output
  folder):
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/custom-block-stuck-with-unusable-name/walk.js`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. The fix:
  `node bin/try-fix.js apply shared/playwright/checks/issues/custom-block-stuck-with-unusable-name/fix.diff ojs omp ops`.
- Walked on OJS, OMP and OPS, `main` and `stable-3_5_0`, 2026-12-31, on
  PostgreSQL (nothing here depends on the database), pkp/datasets
  bb3985ed.
- The fix trial of 2026-12-31 took, on OJS, seven of step 8's names and,
  on OMP and OPS, two ("Editor's picks", "v1.2 notes"), with all the
  other steps and `MODE=noforms` on each app.
- Not driven: the site's blocks (the dataset has one context, so
  Administration › "Site Settings" has no "Plugins" tab); signs other
  than the Steps'; a context with a single interface language; the
  upgrade step; the fix on 3.5 (`patch --dry-run` refuses its second
  hunk there).
- The refusal without a reason (step 13): the answer keys the message by
  the entry's place among the ticked ones, and `FieldOptions.vue` shows
  a list only, so it shows nothing unless the refused entry comes first.
  Walked with the blank block; for the other names read in the code.
- Code reads. `main` and 3.5: `CustomBlockForm::execute()` as quoted
  and its `FormValidator` on `blockTitle`, `FormValidator` (the
  constructor's client-side class, `isValid()`), `textInput.tpl`,
  `CustomBlockGridRow::initialize()`, `gridRow.tpl` and
  `linkAction.tpl`, `PKPTemplateManager::smartyEscape()`,
  `CustomBlockPlugin::getContents()`, and the `sidebar` entries of
  `schemas/context.json` and `schemas/site.json`. 3.4 (plugin
  3a05a6f) and 3.3 (239220f), read with `git show` in the
  plugin's clone: the name from `Locale::getLocale()` /
  `AppLocale::getLocale()` and Stringy's
  `toLowerCase()->dasherize()->regexReplace('[^a-z0-9\-\_.]', '')`;
  `schemas/context.json` on `origin/stable-3_4_0` and
  `origin/stable-3_3_0` validates `sidebar` entries with `alpha_dash`.
  Stringy's `regexReplace()` calls `mb_ereg_replace()` (Stringy
  `src/Stringy.php`, `eregReplace()`).
- Introduced: `git log -L` on the statement gives 0d29bdac28 (the
  name made from the interface language's title, shaped with Stringy),
  then d45c192238 (Laravel's `kebab()` and the same pattern in
  `preg_replace()`; in the tags from `3_5_0rc2` on).
- Upstream search (pkp/pkp-lib, pkp/customBlockManager, pkp/ojs;
  2026-10-01, the first two again 2026-12-31):
  "custom block" name, custom block special characters, `CustomBlockForm`.
  Read and not the same fault: `pkp/pkp-lib#6637` (a block named like
  another plugin shares its settings), `pkp/pkp-lib#6148` (closed; the
  " (Custom Block)" label once sent as the value),
  `pkp/customBlockManager#60` (open PR, migrating old block names).
- Tips: `main` OJS 8de502dab7, OMP 767166696 and OPS 824447c283, each
  with lib/pkp df3295ba5e and customBlockManager 8ad05b0; `stable-3_5_0`
  OJS 1838d13871, OMP 079b6c4f8 and OPS 807f78b9f5, each with lib/pkp
  8b5600c3fc and customBlockManager 5e2abd3;
  `stable-3_4_0` lib/pkp 9291a7c93e (OJS de05379a4d, OMP
  6647ac79c, OPS 41b29a3db3); `stable-3_3_0` lib/pkp 5dcf8d6e51 (OJS
  6cf2a862e6, OMP a7c77286c, OPS 7d64ebd691). The neighbour check ran at
  the 2026-10-01 tips, customBlockManager 1f8d452d8c; the plugin's code has
  not changed since.
