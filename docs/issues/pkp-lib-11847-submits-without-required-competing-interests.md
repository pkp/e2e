# An author can submit without the competing interest statement the journal requires

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code; another cause)
- **Introduced** `pkp/pkp-lib#9574` · [fc42763d00](https://github.com/pkp/pkp-lib/commit/fc42763d007e094e66cb539c494169b733dab8d9) · 2024-01-02 · Alec Smecher (asmecher)
- **Upstream** pkp/pkp-lib#11847 (open), this report's origin; the issue also asks for a new warning about contributors added automatically with fields missing, which this report leaves out
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#11847`
- **Checked** 2026-12-23, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A manager can require authors "to file a Competing Interest (CI)
statement with their submission". The submission wizard adds the
submitting author to the contributors by itself and never asks them for
their statement. The author can go through every step and submit, and no
screen says the statement is missing.

The journal, press or server receives the submission without the
statement it requires, and the editors are not told. Nothing stops them
from publishing it that way either. An editor who notices can still add
the statement.

It happens wherever this setting is on; it is off by default.

## Impact

- **Lost**: the statement the setting asks for. Publishing does not
  catch the gap: the window that confirms it says that all requirements
  have been met. Readers of the public page see no difference, because
  it never prints these statements, unless an OJS journal has the
  "Publication Facts Label" plugin on (see Cause).
- **Who**: every author who submits their own work and does not open
  their own entry on the "Contributors" step, and any contributor a
  plugin adds without a statement. Co-authors typed in by hand are held
  to the rule on `main` and 3.5, where the contributor form refuses to
  save without a statement. On 3.4 and 3.3 they go in without one too.
- **Way round**: an editor opens the submission's "Contributors", presses
  "Edit" on the author and types the statement the author sends them.

Medium: the requirement fails silently, up to publication, but only where
a manager turned it on, and the statement can be added on screen.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS, OMP or OPS `main`. It leaves the
  "Competing Interests" box of step 3 unticked.

Requiring the statement:

1. Sign in as `rvaca`.
2. Open Settings › Workflow › Submission › "Metadata".
3. Under "Competing Interests", tick "Require submitting Authors to file
   a Competing Interest (CI) statement with their submission." and press
   "Save".

Submitting without one:

4. Sign out and sign in as `ccorino` (OMP: `aclark`).
5. Open "Make a Submission" (`/index.php/publicknowledge/en/submission`),
   choose "English" under "Submission Language", type the title "Water
   use in dry regions", choose the section "Articles" (OMP and OPS:
   none to choose), tick the requirement boxes and press "Begin
   Submission".
6. On "Upload Files", upload a manuscript (OPS: "Add File", label "PDF")
   and press "Continue". [3.5: the wizard opens on "Details", and "Upload
   Files" comes after it.]
7. On "Details", type an abstract and press "Continue".
8. On "Contributors", the author is already listed ("Carlo Corino"; OMP:
   "Arthur Clark"). Change nothing and press "Continue".
9. Press "Continue" up to "Review" (OMP: on "For the Editors" choose the
   series "Library & Information Studies" first; OPS: on "For Readers"
   answer "Relation status" first). Read the "Contributors" panel and
   the footer.
10. Press "Submit", then "Submit" in the confirmation.

Reading the submission as an editor:

11. Sign out, sign in as `dbarnes`, open the new submission and its
    "Contributors", and press "Edit" on the author.
12. Read "Competing Interests", then press "Save".

**Expected**: at step 9 the banner "There are one or more problems that
need to be fixed before you can submit. …" shows, the "Contributors"
panel says that a competing interest statement is required, and "Submit"
is disabled until the author gives one.

**Observed**: step 9 shows no banner and no message, the "Contributors"
panel lists the author as usual, and "Submit" is enabled. The Review
step's check (`PUT …/api/v1/submissions/{id}/submit` with
`_validateOnly`) answers `200 []`. Step 10 lands on "Submission
complete".

At step 12 "Competing Interests" is marked "* Required" and is empty.
"Save" is refused with "This field is required.", so the form enforces
the rule that the submission went past.

## Cause

`PKP\submission\Repository::validateSubmit()` (lib/pkp
`classes/submission/Repository.php`, line 372) decides whether a
submission may go in. For the contributors it checks the names and the
affiliation names in the submission's language (lines 401–430). It never
reads the context setting `requireAuthorCompetingInterests`, so a
contributor without a statement passes.

The only check is in `PKP\author\Repository::validate()`
(`classes/author/Repository.php`, lines 172–178), which runs when a
contributor is saved through the contributor form or the REST API. The
submitting author's entry does not come that way:
`PKPSubmissionController::add()` builds it with `newAuthorFromUser()`
when the submission begins and stores it with `Repo::author()->add()`,
without `validate()`. A user account holds no statement to copy, so the
entry always starts without one.

fc42763d00 added the setting and the form field, with no check at
submission. 3b30e8726a (`pkp/pkp-lib#11796`) later made the field
required on the form, but not at submission.

Reach:

- Every contributor stored without the form's check: the submitting
  author's, one a plugin adds, and one saved in a draft before the
  manager ticked the box (code).
- A program that submits through the REST API
  (`PUT submissions/{id}/submit`): the wizard's "Submit" calls the same
  endpoint (code).
- Publishing: no app's `validatePublish()` or `validatePublishWarnings()`
  reads the setting, so the publish window has nothing to report.
- What reads the statement on OJS: the PubMed export and the article's
  JATS XML leave it out for that author. With the "Publication Facts
  Label" plugin on, the article's "Competing interests" reads "No" when
  no author has a statement, and "Yes" as soon as one has. So a
  co-author's statement hides that the submitting author's is missing
  (code).

## Proposed fix

Check the statement in `validateSubmit()`, next to the other contributor
checks
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/submits-without-required-competing-interests/fix.diff)):

```diff
--- a/lib/pkp/classes/submission/Repository.php
+++ b/lib/pkp/classes/submission/Repository.php
@@ -429,6 +429,16 @@
             }
         }
 
+        // Competing interest statement required from every contributor in submission locale
+        if ($context->getData('requireAuthorCompetingInterests')) {
+            foreach ($publication->getData('authors') as $author) {
+                if (empty($author->getCompetingInterests($locale))) {
+                    $errors['contributors'][] = __('author.competingInterests.required');
+                    break;
+                }
+            }
+        }
+
         // Required funders
         if ($context->getData('funders') == $context::METADATA_REQUIRE) {
             if ($submission->getData('funders')->isEmpty()) {
```

`validateSubmit()` is where the wizard's other required answers are
checked, and all three apps call it. The rule is the one the contributor
form applies: persons, organizations and anonymous contributors alike
need a statement in the submission's language. The "Review" step already
prints `errors.contributors` in its "Contributors" panel, and the message
exists ("A competing interest statement is required."), so no template or
new text is needed.

Tried on `main`, on all three apps. With the fix, step 9 shows the banner
and the message, the check answers 400
`{"contributors":["A competing interest statement is required."]}` and
"Submit" is disabled. After "Edit" on that panel, a statement on the
author's entry and "Review" again, the submission goes in. Two cases the
fix must leave alone were checked with it and without it, and both go in:
a submission submitted before the box was ticked, and one whose author
gave the statement on "Contributors".

The message does not name the language, unlike the two checks beside it
("The given name is missing in {$language} for one or more of the
contributors."). An author who gives the statement in English and then
changes the submission to French is told that a statement is required,
not that the French one is missing (code). If the team wants that case
clear, a new message in the neighbours' shape, "The competing interest
statement is missing in {$language} for one or more of the
contributors.", replaces the existing one in the same line. The diff
keeps the existing message, which reads right in the usual case and adds
no text to 3.5.

**Alternatives**

- Ask for the statement on the "Make a Submission" page and store it with
  the author's entry. The author meets the question earlier, but a
  contributor a plugin adds, or an older draft, still goes in without
  one.
- A warning on the "Contributors" step, as pkp's issue asks. It helps the
  author find the gap sooner and can be added on top, but a warning alone
  does not hold the submission back.

**What goes with it**

- Data: submissions already in keep their gap, since only the author can
  supply the statement. The check runs at submission only.
- REST API: the submit endpoint answers 400 where it answered 200, only
  in a context that requires the statement.
- Text: the message is in English only so far, in `main` and in 3.5, so
  other languages need it translated.
- Backport: on 3.5 the same lines go after the contributor loop; the diff
  itself does not apply, because the code below it differs. On 3.4 the
  form does not require the field and the message does not exist, so both
  would be needed too.
- 3.3 is not covered: it has no `validateSubmit()`. The check would go in
  `PKPSubmissionSubmitStep3Form`, the step that lists the contributors,
  and in `PKPAuthorForm`, which saves them without one.
- Left out: "Country" is also required on the contributor form and not
  checked at submission, so an author whose profile has no country goes
  in without one. Whether it should hold a submission back is a separate
  decision.
- Test: lib/pkp has no test of `validateSubmit()`, so the regression test
  is a browser test here in pkp-e2e that takes the Steps.

Small: one check in one pkp-lib method, following the checks beside it,
and a browser test.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/submits-without-required-competing-interests/walk.js),
  with
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/submits-without-required-competing-interests/lib.js),
  on an install freshly loaded from PKP's default test dataset
  (pkp/datasets afb4690c, 2026-12-22, PostgreSQL). This command takes the
  Steps, with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5:

  ```
  PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/submits-without-required-competing-interests/walk.js
  ```

  `MODE=nb` in front runs the two cases the fix must leave alone, and
  `MODE=publish` publishes the submission after step 10. When "Submit" is disabled the
  script gives the statement and submits, which is how the fix was tried.
- Stored after step 10, on the six installs: the submission is submitted
  and its author has no `competingInterests` row in `author_settings`.
- Tips walked: `main` OJS feb8569a37 (ui-library 2d8999b9), OMP
  c217900959 and OPS 4fca3df436 (ui-library f8f56a67), all on lib/pkp
  9329705245; `stable-3_5_0` OJS b1c1313f99, OMP b75351846, OPS
  16a531add7, all on lib/pkp eb51e78f65.
- Publishing, walked on `main` on the three apps: as `dbarnes`, "Title &
  Abstract" of the Steps' submission, then "Schedule For Publication"
  (OMP: "Publish"; OPS: "Post"). The confirmation reads "All publication
  requirements have been met." (OPS: "All requirements have been met."),
  the publish answers 200, and the public page does not mention competing
  interests. On 3.5, 3.4 and 3.3 publishing was read in the code:
  `validatePublish()` there does not read the setting either. No reader
  template of the three apps prints an author's statement.
- 3.4 (code): lib/pkp `stable-3_4_0` 9730295753. `validateSubmit()` checks
  the contributors' given names only, `newAuthorFromUser()` sets no
  statement, and `ContributorForm` shows the field without `isRequired`,
  so co-authors go in without a statement as well.
- 3.3 (code): lib/pkp `stable-3_3_0` d37257454f has no
  `validateSubmit()`. `PKPSubmissionSubmitStep1Form` creates the author's
  entry without a statement, `PKPAuthorForm` has no check for the field,
  and `PKPSubmissionSubmitStep4Form::execute()` completes the submission.
- Introduced: `validateSubmit()` came with e79fc21e20 (2022-10-18,
  `pkp/pkp-lib#7191`), before the setting existed. `git log -S` on
  `requireAuthorCompetingInterests` gives fc42763d00 as the commit that
  brought it to `main`; its pull request, `pkp/pkp-lib#9576`, was for
  `stable-3_3_0`.
- The PubMed, JATS and Publication Facts Label readers of the statement
  were read in the code (`ArticlePubMedXmlFilter`, `ArticleFront`,
  `PflPlugin`), not driven. On `main` the label's panel does not show at
  all today, for
  [another reason](https://github.com/pkp/e2e/blob/main/docs/issues/U13-OJS5-publication-facts-panel-never-shown.md).
  The Grobid plugin was not run.
- The origin issue says in one sentence that the missing required field
  is not picked up, "Competing interests in particular". It may have
  meant the contributor form's own check, which `pkp/pkp-lib#11796` has
  since changed; this report covers the check at submission.
- Upstream searched 2026-12-23 in pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops
  and pkp/ui-library by "competing interest statement required",
  "Grobid contributors missing fields", `requireAuthorCompetingInterests`,
  `validateSubmit` and `newAuthorFromUser`: no second issue.
