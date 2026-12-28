# Reviewers see the lists and quotes of the Review Guidelines as plain lines, without bullets or numbers

- **Severity** low
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS (OPS in the author guidance only)
  - 3.5: OJS, OMP, OPS (OPS in the author guidance only)
  - 3.4: none (code; its stylesheet keeps the browser's list styles)
  - 3.3: none (code; the same)
- **Introduced** `pkp/ui-library#294` for `pkp/pkp-lib#7495` · [d3dc048ab5](https://github.com/pkp/ui-library/commit/d3dc048ab507697ffadb795947b294e2ef06feff) · 2023-10-30 · Jarda Kotěšovec (jardakotesovec)
- **Upstream** pkp/pkp-lib#14128 (open), this report's origin, covering the reviewer's page only; pkp/pkp-lib#9499 (closed), the same loss of list styles on other screens, whose fix left out the reviewer's pages, numbered lists and quotes
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#14128`
- **Checked** 2026-12-28, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

An editor writes the "Review Guidelines" with bulleted lists, numbered
lists and quotes, which the box has buttons for. The reviewer reads them
in step 2 of the review, "Guidelines", as plain lines: no bullets, no
numbers, no indent. Guidelines of several paragraphs also lose the space
between them, lists or not. The guidelines window in step 3 shows the
bullets and the spacing, but not the numbers or the quote's indent.

Authors meet part of this: numbered lists and quotes in the texts of
Settings › Workflow › "Author Guidance", such as "Before you begin" on
the page where a submission starts, lose their numbers and indent.

The words are all there, and numbers or dashes typed by hand can stand in
for a list.

## Impact

- **Lost**: the layout only, so a line such as "see point 3" has no
  number to point to. The editor gets no sign of it, since the settings
  box draws the lists correctly.
- **Who**: every reviewer of a journal or press whose guidelines hold a
  list, a quote or more than one paragraph, and every author where the
  author guidance holds a numbered list or a quote.
- **Way round**: type the numbers or dashes as text. For the spacing in
  step 2 there is none, but the window in step 3 shows it.

Low: the review or submission gets done, and only the formatting of its
instructions is missing.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS, OMP or OPS `main`. Its review
  guidelines are empty.

For reviewers (OJS and OMP; OPS has no reviews):

1. Sign in as `dbarnes`. Open Settings › Workflow › "Review" › "Reviewer
   Guidance".
2. In "Review Guidelines" (OMP: "External Review Guidelines") type a
   line, then two items with "Bullet list", two with "Numbered list", and
   a line with "Blockquote". Press "Save".
3. OJS: sign in as `jjanssen` and open the review of submission 12,
   "Sodium butyrate improves growth performance of weaned piglets during
   the first period after weaning"
   (`/index.php/publicknowledge/en/reviewer/submission/12`). OMP: sign in
   as `gfavio` and open submission 2, "The West and Beyond: New
   Perspectives on an Imagined Region".
4. Tick "Yes, I agree to have my data collected and stored according to
   the privacy statement.", which is required. Press "Accept Review,
   Continue to Step #2" and read "Reviewer Guidelines".
5. Press "Continue to Step #3", then "Review Guidelines", and read the
   window.

For authors (all three apps):

6. Sign in as `dbarnes`. Open Settings › Workflow › "Submission" ›
   "Author Guidance". Replace the text of "Before you begin" with the
   same lines as in step 2, and press "Save".
7. Sign in as an author (`ckwantes`; OMP: `aclark`), open
   `/index.php/publicknowledge/en/submission` and read the text at the
   top.

**Expected**: at steps 4, 5 and 7 the text looks as it does in the
settings box: bullets, the numbers 1 and 2, and an indented quote.

**Observed**: the style the browser gives each part:

| | Bulleted list | Numbered list | Quote |
|---|---|---|---|
| Settings box | bullets, indented | numbers, indented | indented |
| Step 4, review step 2 | no bullets, no indent | no numbers, no indent | no indent |
| Step 5, "Review Guidelines" window | bullets, indented | no numbers, no indent | no indent |
| Step 7, author's start page | bullets, indented | no numbers, no indent | no indent |

At step 4 the paragraphs also follow each other without a gap.

## Cause

The back office's stylesheet removes the browser's own list and quote
styles. `lib/ui-library/src/styles/_global.less:3` loads `@tailwind base`,
whose reset gives `ol` and `ul` `list-style: none` with no margin or
padding, and takes the margins off `p` and `blockquote`. `pkp/ui-library#294`
switched it on in place of the earlier `normalize.less`, which left lists
and quotes alone.

`pkp/pkp-lib#9499` then added the class `semantic-defaults`, in the same
file, to give those styles back wherever the app prints formatted text.
Two things were missed:

- `lib/pkp/templates/reviewer/review/step2.tpl:26` prints the guidelines
  as `<p>{$reviewerGuidelines}</p>`, without the class. So step 2 loses
  every list, quote and paragraph gap.
- The class has rules for `h2` to `h4`, `ul`, `li` and `p`, but none for
  `ol` or `blockquote`. So numbered lists and quotes stay plain even
  where the class is used.

**Places that have the class**, where bullets show but numbered lists and
quotes do not:

- Seen on screen: the step 3 window (`DialogBody.vue`), "Before you
  begin" (`FieldHtml.vue`), and the copyright notice on the last step of
  the submission form.
- Read in the code: the "Submission Checklist" (`FieldOptions.vue`), the
  guidance above each step of the submission form
  (`submission/wizard.tpl:69`), the abstract on its last step
  (`review-publication-field.tpl:38`), and the "Competing Interests"
  window of review step 1.

**Places without the class**, where bullets and paragraph gaps go too:

- Seen on screen: the abstract in review step 1
  (`reviewer/review/step1.tpl:43`); the description of a review form
  (`reviewer/review/step3.tpl:42`, and its "Preview",
  `previewReviewForm.tpl`) and of each of its items
  (`reviewFormResponse.tpl:28`); and the abstract and comments in the
  reviewer's "Read Round 1 Review" window (`RoundHistoryModal.vue`).
- Read in the code: the decline email in that same window, and a press's
  "Internal Review Guidelines", which go through the same line of
  `step2.tpl`.

The abstract's box has both list buttons. The boxes for review forms,
review comments and the decline email have none, so there a list comes
only from a paste or "Source code", but every text of several paragraphs
loses its gaps.

## Proposed fix

Complete the class, and use it on every page where a reviewer reads
formatted text
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/lists-in-guidelines-shown-as-plain-lines/fix.diff)).
The two rules and the reported page:

```diff
--- a/lib/ui-library/src/styles/_global.less
+	/* Ordered List */
+	ol {
+		display: block;
+		list-style-type: decimal;
+		margin-block-start: 1em;
+		margin-block-end: 1em;
+		padding-inline-start: 40px;
+	}
…
+	/* Block Quote */
+	blockquote {
+		display: block;
+		margin-block-start: 1em;
+		margin-block-end: 1em;
+		margin-inline-start: 40px;
+		margin-inline-end: 40px;
+	}
--- a/lib/pkp/templates/reviewer/review/step2.tpl
-		<p>{$reviewerGuidelines}</p>
+		<div class="semantic-defaults">{$reviewerGuidelines}</div>
```

The rest of the diff puts the class on the other places of the second
list above: `step1.tpl`, `step3.tpl`, `reviewFormResponse.tpl`,
`previewReviewForm.tpl` and four elements of `RoundHistoryModal.vue`.

This follows `pkp/pkp-lib#9499`: the rules have the shape of the class's
`ul` rule, and every screen that already uses the class gains them. In
`step2.tpl`, `step3.tpl` and the preview the `<p>` has to become a
`<div>`: a browser closes a `<p>` at the first list or paragraph inside
it, so a class on it would not reach the text.

Tried on `main` in all three apps. With the fix, steps 4, 5 and 7 show
the bullets, the numbers and the indented quote. So do the lists in the
abstract at review step 1, in a review form's and an item's description
(at step 3 and in the "Preview"), and in the abstract of the "Read Round 1
Review" window, whose comments get their gaps back.

Pages the fix should leave alone had the same layout with it and without
it: step 2 when no guidelines are set, the author's start page with its
default texts, and Profile › "Notifications", an older page that already
has the class.

**Alternatives**

- Remove `@tailwind base`: the screens built since 2023 are styled on
  top of its reset.
- Only add the class to `step2.tpl`: brings the bullets back, but not the
  numbers and quotes that `pkp/pkp-lib#14128` also names.

**What goes with it**

- The copyright notice on the submission form's last step gets an indent
  of 40px on both sides. `ConfirmSubmission::getCopyrightDescription()`
  wraps it in a `<blockquote>`, the only one in PKP's own markup.
- A description of one paragraph also gets a gap above and below it, in
  review forms and in the reviewer's windows. The author's "Read Review"
  window prints a review form through the same `reviewFormResponse.tpl`
  and changes with it.
- Left out: the comments in that author's window. It cuts them to a fixed
  height behind "Read More" (`RevealMoreHandler.js`), so added gaps would
  hide text that shows today.
- Left out: the question of a review form item. It is printed inside the
  field's `<label>`, where the class would put a gap around every
  one-line question.
- No data repair.
- Backport: the diff applies to 3.5 as it is (not tried there).
- A guard: an e2e check that a bulleted and a numbered list in the
  "Review Guidelines" show their markers in review step 2 and in the
  step 3 window.

Medium: two style rules and one class on nine elements in six files,
following an existing pattern, but in two repositories, pkp-lib and
ui-library.

## Evidence

- A Playwright script that takes the Steps on an install loaded from
  PKP's default test dataset:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/lists-in-guidelines-shown-as-plain-lines/walk.js),
  run with
  `PROBE_FEATURE=issues PROBE_AGENT=walk node bin/probe.js all shared/playwright/checks/issues/lists-in-guidelines-shown-as-plain-lines/walk.js`.
  It reads the computed list marker, padding and margins of each element.
  Other places, with `MODE=` in front: `reach` (abstract at step 1),
  `form` (review form), `round` (earlier round's window), `copyright`,
  and `nb`, the pages the fix should leave alone.
- The fix, tried with
  `node bin/try-fix.js apply shared/playwright/checks/issues/lists-in-guidelines-shown-as-plain-lines/fix.diff ojs`
  (then `omp`, `ops`).
- Walked 2026-12-28 on PostgreSQL, each install freshly loaded from
  pkp/datasets b4d5108f (2026-12-27):
  - main: OJS 72ce089930 (lib/pkp 63c92db834, lib/ui-library
    2d8999b932), OMP fdaa061ad7 and OPS 02762db6f4 (both lib/pkp
    d08e06d6ca, lib/ui-library f8f56a674f).
  - stable-3_5_0: OJS f773b2bdae and OMP 2b54ca0344 (both lib/pkp
    f8d3de8bd3, lib/ui-library 0f33b2fca9), OPS a01504111a (lib/pkp
    f8d3de8bd3, lib/ui-library 71c96fb7a6). The same steps and the same
    result; `step2.tpl` and `_global.less` are identical to `main`'s.
- 3.4 and 3.3, by code: pkp-lib 02ad930c96 and d37257454f, ui-library
  a82664be3a and 7f29ba6baa. `step2.tpl` prints the guidelines the same
  way and the boxes offer the same buttons, but `_global.less` loads
  `normalize.less`, which has no rule for lists or quotes, ui-library has
  no Tailwind, and no list rule in pkp-lib's styles targets the review
  form's text. So the browser's own list styles apply.
- Introduced: `git blame` on `_global.less:3` gives d3dc048ab5. The
  commit before it on that line, 7f13651e91 (`pkp/ui-library#286`), added
  `@tailwind base` commented out and still loaded `normalize.less`.
- `pkp/pkp-lib#9499` on `main`: pkp-lib c5f90385cf and fd8a6f4116,
  ui-library d3dc11b5, 797d1925 and 0758ab3c. On 3.5: pkp-lib 5e5a8038da
  and 434d7bb78f, ui-library a728669c and 640a4bc1.
- The copyright notice was read on OJS and OPS, not on OMP.
- Not driven: the decline email, the author's window with a review, a
  press's internal guidelines, the fix on 3.5, and on 3.5 every place
  beyond the Steps.
- MySQL not checked; nothing here depends on the database.
