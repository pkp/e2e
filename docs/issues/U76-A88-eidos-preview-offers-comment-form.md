# Under Eidos, the preview of an unpublished article offers the form to add a comment, which the Default Theme leaves out

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS
  - ore: none (code; no Eidos theme)
  - 3.5: none (code; no Eidos theme, no public comments)
  - 3.4: none (code; no Eidos theme, no public comments)
  - 3.3: none (code; no Eidos theme, no public comments)
- **Introduced** `pkp/ui-library#972` for `pkp/pkp-lib#13242` · [b2cc4e3c](https://github.com/pkp/ui-library/commit/b2cc4e3cacb8740e97ca95258998c54aebde4a6e) · 2026-12-01 · Nate Wright (NateWr)
- **Upstream** none found (2026-12-24)
- **Tracked in** spec U76 [A88](https://github.com/pkp/e2e/blob/main/docs/specs/U76-the-eidos-theme.md#a88)
- **Checked** 2026-12-24, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

On a journal that uses the Eidos theme and has public comments on, an
editor or author previewing an article that is not published yet finds
"Add a comment" with a text box and "Submit comment" in its "Comments"
tab. The preview should not offer the form; under the Default Theme it
does not.

## Impact

- **Lost**: nothing; the preview shows a form that belongs on the
  published article's page.
- **Who**: editors and authors, who are the ones able to open a preview,
  on a journal with both Eidos and public comments on. Eidos is new on
  `main` and in no release.
- **Way round**: comment once the article is published.

Low: the form is only out of place, and readers never see a preview.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main`. Submission 12, "Sodium
  butyrate improves growth performance of weaned piglets during the first
  period after weaning", is in review and was never published.

Steps:

1. Sign in as `dbarnes`. Settings › Website › "Content" › "Comments":
   tick "Enable Public Comments" and press "Save".
2. Settings › Website › "Plugins": under "Theme Plugins" tick "Eidos".
   Reload the page, then "Appearance" › "Theme": choose "Eidos" in "Theme" and press
   "Save".
3. Open the article's preview,
   `/index.php/publicknowledge/en/article/view/12`, and press its
   "Comments" tab.

**Expected:** "There are no comments on this publication yet." and no
form.

**Observed:** under that sentence, "Add a comment", the text box and
"Submit comment". The page carries the notice "This is a preview and has
not been published."

Before step 2, under the Default Theme, the same preview shows no form.
Article 17, which is published, shows the form under Eidos, as it should.

## Cause

`PkpCommentsSection.vue` line 22
(`lib/ui-library/src/frontend/components/PkpCommentsSection/`), the
component Eidos uses, draws the form for anyone who is signed in:

```html
<PkpCommentsCta v-if="!store.getCurrentUser()">…</PkpCommentsCta>
<PkpCommentAdd v-else></PkpCommentAdd>
```

It never looks at whether the article has a published version. The
component already receives that: `UserCommentComponent` in pkp-lib lists
only published versions under `publications`, so on a preview of a
never-published article the list is empty.

The Default Theme's component, `PkpComments.vue`, draws one section per
entry of `publications` with the form inside it, so an empty list gives
no form.

An article scheduled into a future issue shows the same form on its
preview, for the same reason. An unpublished new version of a published
article is not affected: the article still has a published version, and a
comment goes to that one.

## Proposed fix

Show the form only when the article has a published version, as the
Default Theme does
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/eidos-preview-offers-comment-form/fix.diff)):

```diff
--- a/lib/ui-library/src/frontend/components/PkpCommentsSection/PkpCommentsSection.vue
-			<PkpCommentAdd v-else></PkpCommentAdd>
+			<PkpCommentAdd v-else-if="store.publications.length"></PkpCommentAdd>
```

It was tried on `main`: the preview of article 12 shows only "There are
no comments on this publication yet.", and article 17 keeps its form.

**Alternatives:**

- Leave the "Comments" tab out of a preview, in Eidos's
  `components/article/tabs.blade`: the preview would no longer show the
  tabs the published page will have.

**What goes with it:**

- A test: under Eidos with public comments on, the preview of an
  unpublished article has no comment form and a published article has one.

Small: one line in ui-library, and a test.

## Evidence

- Script:
  [`walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/eidos-preview-offers-comment-form/walk.js)
  (the Steps with both controls), on a freshly loaded dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js ojs shared/playwright/checks/issues/eidos-preview-offers-comment-form/walk.js`.
- Walked on OJS `main` 72ce089930 (lib/pkp 63c92db834, ui-library
  2d8999b932), PostgreSQL; nothing here depends on the database. The fix
  was tried there with lib/pkp at `pkp/pkp-lib#14126`'s head
  (c0d8f85c0c).
- The author's preview and the scheduled article were seen on a journal
  made for the PR review of `pkp/pkp-lib#14125`
  (`shared/playwright/checks/sync/pkp-lib-14126/`), not on the dataset.
- Code: `plugins/themes/` holds no Eidos on `ore` (1903fc4e73) nor on
  the stable branches; lib/pkp has no `UserCommentComponent` on
  `stable-3_5_0` f8d3de8bd3, `stable-3_4_0` 02ad930c96 and
  `stable-3_3_0` d37257454f.
