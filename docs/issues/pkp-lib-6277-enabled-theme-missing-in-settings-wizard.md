# A theme enabled in a journal cannot be chosen in that journal's Settings Wizard, even after a reload

- **Severity** medium
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** `pkp/pkp-lib#3931` for `pkp/pkp-lib#3594` · [5f3be929e6](https://github.com/pkp/pkp-lib/commit/5f3be929e69f428774dfd0237f666c356859e2b3) · committed 2018-10-23, merged 2019-01-09 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#6277 (open), this report's origin; no pull request names it. pkp/pkp-lib#12537 (open), covering another fault of the same wizard forms: they use the site's primary language
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#6277`
- **Checked** 2026-12-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A Site Administrator opens a journal's "Settings wizard" from
Administration › "Hosted Journals", enables a theme on its "Plugins" tab
and goes to "Appearance" to choose it. The "Theme" list does not offer
it, even after the page is reloaded. The list shows the themes enabled
for the site, not those enabled for the journal.

A journal that already uses such a theme shows an empty "Theme" box there,
without the theme's options. A theme enabled for the site but not for the
journal is offered, and saving it is refused. When the new OJS theme
"Eidos" is enabled for both, its options do show, but changing "Homepage
Blocks" there and saving silently removes blocks from the journal's home
page.

The journal's own Settings › Website › "Appearance" lists the right themes
and options. A site where "Default Theme" is the only theme does not meet
the fault.

## Impact

- **Lost**: with "Eidos" enabled for both the site and the journal, a
  change to "Homepage Blocks" in the wizard drops the blocks the wizard does
  not list, such as "About the Journal" and the current issue's table of
  contents. The form says "Saved". Pressing "Save" with the "Theme" box
  empty also says "Saved", but loses nothing: the journal keeps its theme
  and its options.
- **Who**: Site Administrators who set up a journal with a theme other than
  "Default Theme" through the wizard, which also opens by itself after
  "Create Journal".
- **Way round**: choose the theme and its options in the journal's own
  Settings › Website › "Appearance" › "Theme". Enabling the theme for the
  site too makes the wizard offer it, but with "Eidos" that opens the way to
  the loss above.

Medium: another screen does the task, and the loss needs one theme, enabled
in two places, and a change to one option. It would be high if "Eidos" were
enabled by default for sites and journals.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, OJS, with the frontend built by
  `npm run build`. ("Eidos" comes with OJS `main`, but its built files are
  not in git, and `npm run build:frontend` alone leaves them out.) The
  journal `publicknowledge` uses "Default Theme", and "Eidos" is enabled
  neither for the journal nor for the site.
- OMP and OPS go the same way up to step 9, with "press" or "server" for
  "journal". They, and every app on 3.5, come with "Default Theme" alone,
  so they need a second theme. The three files in
  [lt30ktheme](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/enabled-theme-missing-in-settings-wizard/lt30ktheme)
  are enough: "lt30k Theme", built on "Default Theme". Pack the folder with
  `tar czf lt30ktheme-1.0.0.0.tar.gz lt30ktheme`.

A theme enabled in the journal:

1. Sign in as `admin`.
2. Open Administration › "Hosted Journals", press the arrow beside
   "Journal of Public Knowledge" and then "Settings wizard".
3. Open the "Plugins" tab and tick "Eidos" under "Theme Plugins". The
   notice reads "The plugin "Eidos" has been enabled." [With "lt30k Theme":
   first press "Upload A New Plugin", choose the package and press "Save";
   then tick that theme, and use it for "Eidos" below.]
4. Reload the page. Open "Journal Settings" › "Appearance" and look at the
   "Theme" list.
5. Open the journal's own Settings › Website › "Appearance" › "Theme"
   (`/index.php/publicknowledge/management/settings/website`). Look at the
   "Theme" list, choose "Eidos" and press "Save".
6. Open the journal's "Settings wizard" › "Appearance" again.

A theme enabled for the site only:

7. Open "Hosted Journals", press "Create Journal" and create a second
   journal, for example "lt30k Second Journal" with the path `lt30ksecond`.
   (Site Settings shows "Plugins" only once there are two journals.)
8. Open Administration › "Site Settings" › "Plugins" and tick "Eidos".
9. Open the second journal's "Settings wizard" › "Plugins": "Eidos" is not
   ticked. Open "Journal Settings" › "Appearance", choose "Eidos" under
   "Theme" and press "Save".

"Eidos" enabled for both (OJS `main` only):

10. Open the home page of "Journal of Public Knowledge"
    (`/index.php/publicknowledge`). It shows "About the Journal",
    "Submissions" and "Current Issue".
11. Open that journal's "Settings wizard" › "Appearance", tick "Search"
    under "Homepage Blocks", press "Save" and reload the home page.

**Expected**: at step 4 the list offers "Default Theme" and "Eidos", as it
does at step 5. At step 6 "Eidos" is chosen. At step 9 the list offers
"Default Theme" alone. After step 11 the home page still shows what it
showed at step 10.

**Observed**: at step 4 the list offers "Default Theme" alone. At step 6 the
"Theme" box is empty, "Default Theme" is the only entry in it, and there
are no options, only "Save". At step 9 the list offers "Eidos" with its
options, and "Save" is refused with a 400, shown under "Theme":

```
{"themePluginPath":["The theme you selected is not installed or enabled."]}
```

At step 11 "Homepage Blocks" lists only "Latest Announcement" (ticked),
"Highlights", "Latest Publications", "Search" and "Recent Issues". After
"Saved", the home page has lost "About the Journal", "Submissions" and
"Current Issue", and shows the search block "Find an Article" instead. The
stored option went from

```
announcement, about, how-to-submit, issue-toc
```

to `announcement, search`.

## Cause

`PKPThemeForm::__construct()`
(`lib/pkp/classes/components/forms/context/PKPThemeForm.php`, line 62 on
`main`) is given the journal it edits, and takes the chosen theme and the
option values from it. It takes the list of themes from somewhere else:

```php
$plugins = PluginRegistry::loadCategory('themes', true);
```

Without a third argument, `loadCategory()` loads the plugins enabled for the
journal of the current request.
`PKPApplication::getEnabledProducts()` falls back to the site when the
request has no journal.

The wizard's request has none. `AdminHandler::wizard()` runs at the site's
address (`/index.php/index/admin/wizard/{id}`), and
`AdminHandler::authorize()` refuses a journal's address. So the form lists
the site's themes.

The save goes to the journal's own address
(`{journal}/api/v1/contexts/{id}/theme`), where
`PKPContextService::validate()` checks the theme against the journal's
enabled themes. That is why step 9 is refused.

The options have the same fault one level down. The form calls each theme's
`init()`, and "Eidos" builds its options there from the request's journal,
so in the wizard it builds the site's:

- `HomepageBlocksRegistry::register()` skips the blocks not meant for a
  site, and `registerAll()` adds a theme's own blocks only for the active
  theme, which here is the site's.
- `FieldOptions.vue` (the `selectedValue` watcher) cuts the value of a list
  that can be reordered down to the options it shows, as soon as a box is
  ticked or an entry moved. "Save" then stores the shorter list.

Before 5f3be929e6 the wizard opened at the journal's address, and its
"Appearance" tab was the one of the journal's Website settings, listing the
journal's enabled themes (`PKPAppearanceForm::fetch()`). The commit moved
the wizard to the site's address and built the new theme form there.

Reach:

- The journal's own Settings › Website and Administration › "Site Settings"
  build the same form in a request that matches what they edit, so they are
  right (walked).
- The wizard's "Plugins" tab loads its list from the journal's address and
  is right (walked).
- The wizard's other forms ("Journal", "Search Indexing", "Restrict Bulk
  Emails") list no plugins (code).
- Other "Eidos" options in the wizard are the site's too (code): the default
  texts are filled in under the site's primary language
  (`Options::$primaryLocale`), the fonts come from the site's Google Fonts
  settings (`EidosTheme::getEnabledFonts()`), and the options meant for
  journals only are missing.
- "Default Theme" on OJS: for a journal with no issue, the wizard ticks
  another "Journal Content Organization" than the journal's own tab does.
- `pkp/pkp-lib#6277` also describes the list staying as it was until the page
  is reloaded. The list is built with the page, in the wizard and on
  Settings › Website alike (code).

## Proposed fix

A proposal: in `PKPThemeForm`, list the themes enabled for the journal it
was given, and leave the themes' options to the journal's own Settings when
the form is built outside that journal
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/enabled-theme-missing-in-settings-wizard/fix.diff)):

```diff
         /** @var ThemePlugin[] */
-        $plugins = PluginRegistry::loadCategory('themes', true);
+        $plugins = PluginRegistry::loadCategory('themes', true, $contextId);
+        // The settings wizard edits a context from the site's address, where the
+        // site's own themes are already loaded: leave out those the context lacks.
+        $isRequestContext = Application::get()->getRequest()->getContext()?->getId() === $contextId;
+        if (!$isRequestContext) {
+            $plugins = array_filter($plugins, fn (ThemePlugin $plugin) => $plugin->getEnabled($contextId));
+        }
 …
+        // Themes build their options from the request's context, so the options of
+        // another context can not be offered here without risk to its stored values
+        if (!$isRequestContext) {
+            return;
+        }
+
         // Add theme options for each theme
```

**Correcting the list alone would spread the loss.** Today a journal with
"Eidos" enabled only for itself is safe, because the wizard shows none of
its options. With the right list they appear, and step 11 removes the
journal's blocks there too (tried). So the two parts belong together.

`loadCategory()` already takes a journal's ID (`PKPPubIdPluginHelper` passes
it). The filter is needed because the registry adds to what is already
loaded, and `PKPTemplateManager::getManager()` has loaded the site's themes
by then. `getEnabled()` is the check the form made before 2018. The other
two screens edit the request's own journal or site, so neither new branch
runs there.

Tried on `main`, all three apps: steps 4, 6 and 9 show the Expected, and on
OJS the wizard no longer offers "Homepage Blocks", so step 11's loss cannot
happen. "Eidos" chosen and saved in the wizard is stored and drawn on the
journal's home page. The "Theme" lists and options of Site Settings and of
the journal's own Settings are the same with and without the fix.

What it costs: the wizard no longer edits any theme option, those of
"Default Theme" included (its colour, for example). The administrator
chooses the theme there and sets its options in the journal's Settings. The
team should agree to that first.

**Alternatives**:

- Build the options for the journal being edited, so the wizard keeps them.
  A theme's `init()` is not told which journal it is for, so this changes
  what every theme, third-party ones included, can rely on. Large.
- Take "Appearance" out of the wizard. On `pkp/pkp-lib#12537` jardakotesovec
  proposes removing the settings the journal's own pages repeat, and
  Tribunal33 agrees and names "Appearance". kaitlinnewson notes that "Create
  Journal" lands on the wizard; removing this one tab keeps that page. It
  is not settled there. If the team decides it, it replaces this fix.
- Open the wizard at the journal's address again, as before 2018. The
  administration pages refuse that address on purpose, and the page's menu,
  links and access checks would have to follow. Large.
- Refresh the list when a plugin is enabled, as the comment on
  `pkp/pkp-lib#6277` suggests: useful on both screens, but the wizard would
  still receive the site's themes.

**What goes with it**:

- Data: blocks already dropped cannot be told from blocks a journal
  unticked, so no migration can restore them. The journal ticks them again
  in its own Settings.
- Backport, for the list ("Eidos" is on `main` only):
  - 3.5: the diff applies as it stands.
  - 3.4: it applies with an offset, but `$contextId` is 0 there for the
    site's form (`CONTEXT_ID_NONE`), so the comparison with the request's
    missing journal must allow for it, or Site Settings loses its options.
  - 3.3: the same, and the file imports none of the classes, so it needs
    `\Application`, `\PluginRegistry` and `\ThemePlugin`. PHP 7.3 has
    neither `?->` nor `fn`.
- The [fix proposed for `pkp/pkp-lib#12537`](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-12537-wizard-forms-site-primary-language.md)
  changes the same constructor; the two apply together.
- Test: a unit test that builds `PKPThemeForm` for a journal in a request
  without one. It expects the journal's enabled themes, none enabled for the
  site only, and no theme options.

Medium: a few lines in one class, but the wizard loses options it offers
today, which the team has to accept.

## Evidence

- **Kept script**:
  https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/enabled-theme-missing-in-settings-wizard/walk.js
  (helpers in `lib.js` beside it). Run
  `node bin/probe.js <app> <walk.js> [neighbour | choose | blocks | blocks-site]`.
  - The default mode takes the Steps, and also presses "Save" on the empty
    "Theme" box after step 6.
  - `neighbour` reads the two other screens that use the form.
  - `choose` picks and saves the theme in the wizard; it needs the fix in.
  - `blocks` and `blocks-site` take steps 10 and 11 with "Eidos" enabled for
    the journal alone, and for the site too.
- **Walked** 2026-12-30, PostgreSQL, PHP 8.3: steps 1 to 9 on OJS, OMP and
  OPS at `main` and `stable-3_5_0`, with Eidos on OJS `main` and "lt30k
  Theme" elsewhere; steps 10 and 11 on OJS `main`. With `fix.diff` applied
  (`node bin/try-fix.js apply <fix.diff> <app>`): the Steps and `neighbour`
  on the three `main` apps, and the other modes on OJS. `blocks` also ran
  with only the list corrected.
- **Tips**: `main`: OJS 8d2302c8f6, OMP b02d83db0c, OPS e3793c3433, pkp-lib
  df3295ba5e, ui-library 2d8999b932 (OJS) and f8f56a674f (OMP, OPS). 3.5: OJS
  1838d13871, OMP 079b6c4f89, OPS 807f78b9f5, pkp-lib 8b5600c3fc. 3.4: OJS
  de05379a4d, OMP 6647ac79c9, OPS 41b29a3db3, pkp-lib 9291a7c93e. 3.3: OJS
  6cf2a862e6, OMP a7c77286ce, OPS 7d64ebd691, pkp-lib 5dcf8d6e51.
- **3.4 and 3.3** (code, pkp-lib): the chain in the Cause is the same, from
  `AdminHandler::wizard()` to `PKPContextService`'s refusal
  ("manager.setup.theme.notFound"), and
  `templates/admin/contextSettings.tpl` has the "Appearance" and "Plugins"
  tabs. Each app comes with "Default Theme" alone there.
- **Introduced** (code; no older version was run): the line dates from
  5f3be929e6 (`components/forms/context/PKPThemeForm.inc.php`, line 57);
  4ababcd4c2, 21965fc21f and e3f570bc37 only moved or reformatted it. The
  same commit changed the wizard's link in `ContextGridRow` from the
  journal's address to `index/admin/wizard`. The older wizard is
  `ContextSettingsWizardHandler` in pkp-lib and
  `templates/controllers/wizard/settings/settingsWizard.tpl` in OJS at
  7f7fa0ce3a.
- **Unverified**: the unit test was not written, and the fix was not run on
  3.5, 3.4 or 3.3. An OJS built without Eidos's files was not driven: in the
  code, `ViteLoader` throws "Manifest file not found". The list staying the
  same until a reload was not walked.
- **Upstream** searched 2026-12-30: pkp/pkp-lib, the three apps and
  pkp/ui-library, by the symptom's words, `PKPThemeForm`, `loadCategory`,
  `getEnabledProducts` and `AdminHandler` with "wizard".
- MySQL not checked (nothing here depends on the database).
