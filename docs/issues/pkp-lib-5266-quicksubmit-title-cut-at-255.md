# QuickSubmit cuts an article title longer than 255 characters, with no message

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS (with the QuickSubmit plugin)
  - 3.5: OJS (with the QuickSubmit plugin)
  - 3.4: OJS (code; with the QuickSubmit plugin)
  - 3.3: OJS, OMP, OPS (code; the submission form's step 3, and QuickSubmit on OJS)
- **Introduced** no pull request, for Bugzilla entry 2961 ("Localization overhaul") · [8ac04ca1c7](https://github.com/pkp/ojs/commit/8ac04ca1c71bbfd0a4c27cf974e7409a468aece2) · 2007-08-29 · Alec Smecher (asmecher)
- **Upstream** pkp/pkp-lib#5266 (open), this report's origin, covering many other boxes' length limits too; fix in PR pkp/pkp-lib#7785 (open), which changes 3.3 only, not the plugin
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#5266a`
- **Checked** 2026-12-24, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

When an editor adds an article with PKP's QuickSubmit plugin, the "Title"
box takes only the first 255 characters. The rest of a longer title is
dropped as it is pasted or typed, with no message, and the article can be
published with a title that stops mid-word.

The editor can put the full title in afterwards, under "Title & Abstract"
in the article's workflow, if they notice. The case reported to PKP is an
erratum whose title quotes the full reference of the article it corrects.

On 3.3 the ordinary submission form has the same limit in all three apps,
so there it cuts the titles authors enter, with no plugin involved.

## Impact

- **Lost**: the end of the title, on the issue's page and the article's
  page. DOI deposits, OAI-PMH and the exports send the same cut title (read
  in the code).
- **Who**: editors and managers of journals with the QuickSubmit plugin,
  which is installed separately, when a title is longer than 255
  characters. On 3.3, also every author of such a title, on a journal, a
  press or a preprint server (read in the code).
- **Way round**: an editor pastes the title again under "Title & Abstract"
  in the workflow, which takes it whole, also once the article is
  published. A DOI deposited before that has to be deposited again. On 3.3
  a published item must be unpublished first, and authors cannot correct
  the title themselves by default, except on a preprint server before it
  is posted (read in the code).

Medium: the title a journal publishes and deposits is silently wrong, which
is more than a cosmetic fault. It takes an unusually long title, and an
editor can correct it on screen, so it is not high.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main` or `stable-3_5_0`
  (`publicknowledge`).
- The [QuickSubmit plugin](https://github.com/pkp/quickSubmit), which OJS
  does not ship, in the folder `plugins/importexport/quickSubmit`: the
  plugin's `main` branch for OJS `main`, its `stable-3_5_0` branch for OJS
  3.5. On 3.5 the Plugin Gallery offers it too.

Steps:

1. Sign in as `dbarnes` and open "Tools" › "QuickSubmit Plugin".
2. "Section": "Articles".
3. Paste this title (310 characters) into "Title":

   ```
   Erratum to: Karbasizaed, V. (2014). Antimicrobial, heavy metal resistance and plasmid profile of coliforms isolated from nosocomial infections in a hospital in Isfahan, Iran. Journal of Public Knowledge, 1(2). The resistance rates in Table 2 and the plasmid sizes in Figure 3 were given for the wrong isolates.
   ```

4. Type any "Abstract".
5. "Add Contributor": a given name, a family name, an email, a country and
   the role "Author", then "Save".
6. Choose "Published", the issue "Vol. 1 No. 2 (2014)" and a date under
   "Published", then "Save". The page says "Article creation was
   successful."
7. On the journal's site, open the issue "Vol. 1 No. 2 (2014)" and the new
   article.

**Expected**: the box takes the whole title, and the article is published
under it.

**Observed**: the box holds the first 255 characters and shows no message.
The issue's page, the article's heading and its `citation_title` tag all
read:

```
Erratum to: Karbasizaed, V. (2014). Antimicrobial, heavy metal resistance and plasmid profile of coliforms isolated from nosocomial infections in a hospital in Isfahan, Iran. Journal of Public Knowledge, 1(2). The resistance rates in Table 2 and the plasm
```

Typing the title key by key ends the same way. The "Subtitle" box, on the
same form, takes all 310 characters.

## Cause

The title box carries `maxlength="255"`, so the browser drops what comes
after. It is line 24 of the plugin's
`templates/submissionMetadataFormTitleFields.tpl`. The server never sees
the full title and has no limit of its own to report.

The limit matched the database once. In OJS 2.1 the title was a column of
255 characters, `articles.title`. OJS commit `8ac04ca1c7` moved titles to
a settings table, where the value is unlimited text, and kept
`maxlength="255"` on the box. The box was then copied from form to form:
into OMP, from there into pkp-lib (`92f521c49a`, 2012), and with the old
submission forms into the plugin (`e7147f1`, 2023).

Nothing asks for the limit today: the title is stored in
`publication_settings.setting_value`, a `mediumText` column, and
`schemas/publication.json` sets no length for it.

The reach, read in the code:

- The plugin's form is the only user of this template from 3.4 on. The
  submission wizard and "Title & Abstract" have a different title box,
  with no limit.
- On 3.3 the template is still pkp-lib's
  (`templates/submission/submissionMetadataFormTitleFields.tpl`). Step 3 of
  the submission form includes it in all three apps, so authors meet the
  limit too, and so does the plugin's 3.3 branch.

## Proposed fix

Remove the limit from the title box, in the pkp/quickSubmit repository:

```diff
--- a/plugins/importexport/quickSubmit/templates/submissionMetadataFormTitleFields.tpl
+++ b/plugins/importexport/quickSubmit/templates/submissionMetadataFormTitleFields.tpl
@@ -21,7 +21,7 @@
 		{fbvElement label="common.prefixAndTitle.tip" type="text" multilingual=true name="prefix" id="prefix" value=$prefix readonly=$readOnly maxlength="32"}
 	{/fbvFormSection}
 	{fbvFormSection for="title" title="common.title" inline="true" size=$fbvStyles.size.LARGE required=true}
-		{fbvElement type="text" multilingual=true name="title" id="title" value=$title readonly=$readOnly maxlength="255" required=true}
+		{fbvElement type="text" multilingual=true name="title" id="title" value=$title readonly=$readOnly required=true}
 	{/fbvFormSection}
 </div>
 {fbvFormSection title="common.subtitle" for="subtitle"}
```

The same diff is in
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/quicksubmit-title-cut-at-255/fix.diff).
Its paths start at the OJS root; in the plugin's repository the file is
`templates/submissionMetadataFormTitleFields.tpl`. The "Subtitle" box a few
lines below is already written without a limit.

`pkp/pkp-lib#7785` changes the title line of the 3.3 template in the same
way, and also lifts the limit of 32 characters on "Prefix" above it. This
diff leaves "Prefix" alone. Nothing in the code needs that limit either, but
the box is for a word such as "A" or "The", and no lost prefix was
reported. The team can lift both at once; only the title's change was
tried.

It was tried on `main`: the Steps show the Expected, with all 310
characters on the issue's page and the article's page. An empty title is
still refused with "This field is required.", an ordinary title is saved as
typed, and "Prefix" works as before.

**Alternatives**

- Keep a limit and show a message when a title reaches it. The editor
  would know, but could still not enter a title that the rest of OJS
  accepts.

**What goes with it**

- The plugin's `stable-3_5_0` and `stable-3_4_0` branches have the same
  line, and the diff applies there as it is.
- Journals get the plugin from the Plugin Gallery, so they receive the fix
  only with a new QuickSubmit release for their version, listed there. The
  gallery now has 1.0.8.0 for 3.5 and 1.0.7.3 for 3.4.
- 3.3 needs only the title line of `pkp/pkp-lib#7785`, in pkp-lib's
  `templates/submission/submissionMetadataFormTitleFields.tpl`. It covers
  the submission form of all three apps and the plugin's 3.3 version, and
  that part of the pull request still applies. The rest does not have to
  come with it: the pull request was last touched in March 2022, changes 21
  files, database columns among them, and conflicts with today's
  `stable-3_3_0`.
- Titles already cut cannot be restored by the software. A title of
  exactly 255 characters is the sign to look for.
- Other boxes also have a limit that their stored value does not need, and
  are left out here. Examples are "Coverage", "Type", "Source" and "Rights"
  on the same form, a chapter's title in OMP, and a user's given and family
  names. `pkp/pkp-lib#5266` is about all of them.
- A test: the plugin's own `cypress/tests/functional/QuickSubmit.cy.js`,
  with a title longer than 255 characters that is looked for whole on the
  article's page.

Small: one attribute in one template, and a longer title in a test that
exists.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/quicksubmit-title-cut-at-255/walk.js)
  with
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/quicksubmit-title-cut-at-255/lib.js)
  and
  [run.sh](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/quicksubmit-title-cut-at-255/run.sh),
  which puts the plugin into the checkout for the length of the run. On an
  install loaded from the default dataset, with `<clone>` a clone of
  pkp/quickSubmit and `<feature>` the campaign's name for the install:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<name> shared/playwright/checks/issues/quicksubmit-title-cut-at-255/run.sh <clone> node bin/probe.js ojs shared/playwright/checks/issues/quicksubmit-title-cut-at-255/walk.js`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. `MODE=neighbour` runs
  the fix's neighbour check.
- Walked 2026-12-24 on `main` and 3.5, in Chromium: the Steps, then the
  way round (the 310 characters saved under "Title & Abstract" of the
  published article). The walk types the title before it pastes it, and
  fills and empties "Subtitle".
- The fix trial, on `main`: `node bin/try-fix.js apply <fix.diff> ojs`
  with the plugin in place, the Steps and the neighbour check, `revert`,
  then the neighbour check again without the fix. On the plugin's
  `stable-3_5_0` and `stable-3_4_0` the diff was only checked to apply
  (`patch --dry-run`).
- Tips: OJS `main` `72ce089930` (lib/pkp `63c92db834`) and `stable-3_5_0`
  `f773b2bdae` (lib/pkp `f8d3de8bd3`); pkp/quickSubmit `main` `3e96d96`,
  `stable-3_5_0` `a73461d`, `stable-3_4_0` `aef05e0`, `stable-3_3_0`
  `76623a3`; `upstream/stable-3_4_0` OJS `e6d9c737b2` (lib/pkp
  `02ad930c96`); `upstream/stable-3_3_0` OJS `57a4f64f2a`, OMP
  `09af213a7`, OPS `85536745d3`. The 3.3 lib/pkp read is its branch's tip,
  `d37257454f`; OJS and OMP pin `4cce9935a8` and OPS `1b0700cb7f`, both
  earlier on that branch, with the same submission templates. pkp/datasets
  `3f59659a` (2026-12-23), the `pgsql` dumps, on PostgreSQL. MySQL not
  checked; the text is lost in the browser, before the database.
- OMP and OPS were not walked: the plugin works with OJS alone.
- DOI deposits, OAI-PMH and exports (code, `main` and 3.5): the Crossref,
  DataCite, Dublin Core and Native XML filters take the title from the
  publication's `getTitles()` or `getFullTitles()`, which read the stored
  one. No deposit or export was run.
- 3.4 (code): the plugin's `index.tpl` includes its own copy of the
  template, with the same line 24; pkp-lib's `StartSubmission` and
  `TitleAbstractForm` use `FieldRichText` for the title, with no length.
- 3.3 (code): pkp-lib's `templates/submission/form/step3.tpl` includes the
  template; `SubmissionSubmitForm` loads `submission/form/step%d.tpl` in
  every app, and OMP's own `step3.tpl` includes pkp-lib's. The plugin's
  3.3 `index.tpl` includes the same `core:` template.
  `PKPTitleAbstractForm` has a `FieldText` with no length, and
  `publication_settings.setting_value` is a `text` column. Who may correct
  the title there: `PKPSubmissionHandler::editPublication()` refuses a
  published publication, and `canEditPublication()` asks for the stage
  assignment's permission to change metadata, which `registry/userGroups.xml`
  gives editors in all three apps and authors on OPS only.
- Introduced: `git blame` on the plugin's line gives
  [e7147f1](https://github.com/pkp/quickSubmit/commit/e7147f1641b31b626725f118f7e6971903dcac3f)
  (2023-03-09, `pkp/pkp-lib#8338`), a copy of the file pkp-lib dropped in
  [72a5539747](https://github.com/pkp/pkp-lib/commit/72a55397470cc86b355a079ad99859c8ffbdc59a).
  pkp-lib had it from OMP in
  [92f521c49a](https://github.com/pkp/pkp-lib/commit/92f521c49a0ec414384aa58309e50438dbca5e41)
  (2012-11-07), and OMP had it from OJS in its first submission form
  (`85f5c6883`, 2009-01-07). The limit itself is older than `8ac04ca1c7`:
  OJS's first submission form has it
  ([b89a451369](https://github.com/pkp/ojs/commit/b89a4513698ed53d76143c8ae9356d1eaf788d4e),
  2004-04-19), and it was right then, when `articles.title` held 255
  characters.
- The boxes named as left out were read in the code, not walked.
- `pkp/pkp-lib#7785`, at `6fe031c691`: GitHub reports conflicts, and a
  `patch --dry-run` on the tip of `stable-3_3_0` fails in five of its 21
  files, not in the title's template.
- Trackers searched 2026-12-24: pkp/pkp-lib, pkp/quickSubmit, pkp/ojs and
  pkp/ui-library. `pkp/ojs#3344`, the other open pull request of
  `pkp/pkp-lib#5266`, does not touch the title box.
