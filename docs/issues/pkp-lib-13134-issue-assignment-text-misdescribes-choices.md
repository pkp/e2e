# "Issue Assignment" help text sets publishing now against using an issue; two options do both

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS
  - ore: OJS (code; `ore` is the OJS branch the ORE project runs in production until 3.6)
  - 3.5: none (no issue assignment choices)
  - 3.4: none (code; no issue assignment choices)
  - 3.3: none (code; no issue assignment choices)
- **Introduced** `pkp/ojs#5556` with `pkp/ui-library#885` for `pkp/pkp-lib#12584` · [eb14c0b9d3](https://github.com/pkp/ojs/commit/eb14c0b9d3ee07e512423fd87708544ff3e9e752) and [881503b4f9](https://github.com/pkp/ui-library/commit/881503b4f986ddc06a50553a0726bd0cf3347758) · 2026-05-28 · Blesilda Biazon (blesildaramirez)
- **Upstream** pkp/pkp-lib#13134 (open), this report's origin; no pull request names it (2027-01-01)
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#13134`
- **Checked** 2027-01-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

An editor who schedules an article for publication reads, under "Issue
Assignment", "Choose whether to publish this now or include it in an
issue." Two of the four choices below it do both: "Assign To Future Issue
and Publish Immediately" and "Assign To Current/Back Issue" put the
article in an issue and publish it at once. The sentence makes the editor
doubt what those choices do.

Nothing is lost. The choices' own names are right, and the window that
follows says what will happen before anything is published. The same
sentence stands on the article's "Publication Settings" page.

## Impact

- **Lost**: a moment's time. The article is published or scheduled as
  chosen.
- **Who**: editors and managers of a journal that has issues, each time
  they publish an article or open its "Publication Settings".
- **Way round**: none is needed beyond reading the confirmation window.

Low: one misleading help sentence, with the right outcome.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `main`. Its journal `publicknowledge`
  has "Vol. 1 No. 2 (2014)" published and "Vol. 2 No. 1 (2015)" as a
  future issue.

Steps:

1. Sign in as `dbarnes`.
2. Open submission 5, "Genetic transformation of forest trees", and its
   "Publication Settings". Read the sentence and the choices under "Issue
   Assignment".
3. Open "Title & Abstract" and press "Schedule For Publication". In
   "Review Publishing Details", read the same sentence and choices.
4. Choose Publication Stage "Version of Record", Revision Significance
   "Major", "Assign To Future Issue and Publish Immediately" and Issue
   "Vol. 2 No. 1 (2015)". Press "Confirm" and read the window. Do not
   press "Publish". "Confirm" has already saved the stage, the issue and
   the status, so on this submission "Schedule For Publication" now opens
   the window directly, without the choices. Step 5 therefore uses another
   submission.
5. Open submission 6, "Investigating the Shared Background Required for
   Argument: A Critique of Fogelin's Thesis on Deep Disagreement", and do
   the same with "Assign To Current/Back Issue" and "Vol. 1 No. 2 (2014)".

**Expected**: the sentence fits every choice: an article can go in an
issue or not, and one that goes in a future issue can be published at once
or together with the issue.

**Observed**: both screens read

```
Issue Assignment
Choose whether to publish this now or include it in an issue.

Don't Assign To An Issue
Assign To Future Issue and Publish Immediately
Assign To Future Issue and Schedule Only
Assign To Current/Back Issue
```

The windows of steps 4 and 5 show that these two choices do both:

```
This will be published immediately as continuous publication even though it is assigned to Vol. 2 No. 1 (2015) which is not published yet.
```

```
This will be published immediately in Vol. 1 No. 2 (2014).
```

The sentence is right only for the other two. "Don't Assign To An Issue"
publishes now without an issue, and "Assign To Future Issue and Schedule
Only" waits for the issue.

## Cause

The sentence is the locale string `publication.assignToIssue.description`
in OJS's
[locale/en/submission.po](https://github.com/pkp/ojs/blob/8de502dab72210a78e074e2b21479a29a40d015e/locale/en/submission.po#L169-L170).
ui-library's
[useWorkflowPublicationFormIssue.js](https://github.com/pkp/ui-library/blob/2d8999b9320ce2b47c99dafbabd6945ee8e2a5b6/src/pages/workflow/composables/useWorkflowPublicationFormIssue.js#L96-L108)
prints it as the description of the `assignment` field.

The choices come from OJS's `IssueAssignment` enum
(`classes/issue/enums/IssueAssignment.php`), which decides two things at
once: which kind of issue, if any, and whether the article is published
now. `FUTURE_ISSUES_PUBLISHED` and `CURRENT_BACK_ISSUES_PUBLISHED` each
put the article in an issue and publish it now. The sentence presents the
two decisions as alternatives.

The choices came first, with `pkp/pkp-lib#9295`. `pkp/pkp-lib#12584` then
gave the fields of "Publication Settings" help sentences, this one among
them, from the mockup in that issue.

Reach:

- Two screens, "Review Publishing Details" and "Publication Settings",
  through the one composable; both walked. No other screen uses the
  string (checked in the code).
- ui-library's
  [public/globals.js](https://github.com/pkp/ui-library/blob/2d8999b9320ce2b47c99dafbabd6945ee8e2a5b6/public/globals.js#L1107-L1108)
  holds a copy of the sentence for Storybook, which no user of a journal
  sees (checked in the code).
- No other language has the string yet, so the wrong sentence has not been
  translated (checked in the code).
- The string's neighbour `publication.assignToIssue.assignmentTypeDescription`,
  "Choose how to assign this publication to an issue.", is used nowhere
  (checked in the code).

## Proposed fix

Reword the string in OJS's `locale/en/submission.po`
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/issue-assignment-text-misdescribes-choices/fix.diff)):

```diff
 msgid "publication.assignToIssue.description"
-msgstr "Choose whether to publish this now or include it in an issue."
+msgstr ""
+"Choose whether to assign this to an issue. Publishing takes effect "
+"immediately, unless you schedule this for a future issue."
```

The first half covers whether the article goes in an issue, the second
when it is published. Only "Assign To Future Issue and Schedule Only"
waits, so the other three choices are covered by "immediately". That
includes "Assign To Current/Back Issue", whose label does not say when the
article is published. "Publishing takes effect" also holds on "Publication
Settings", where "Save" publishes nothing. The exact wording is the team's
call.

Tried on `main`: both screens show the new sentence, and the four choices
and their windows read as before. Every other field's heading and help on
the two screens is the same with and without the fix.

**Alternatives**

- Use the sentence OJS already has, "Choose how to assign this publication
  to an issue." It is true, but does not explain the choices, which is what
  `pkp/pkp-lib#13134` asks for.

**What goes with it**

- The unused `publication.assignToIssue.assignmentTypeDescription` can be
  removed in the same change.
- Storybook's copy in ui-library's `public/globals.js`, one line, should
  get the same sentence. No user sees it, so the fix does not wait for it.
- The diff applies to `ore` as it stands (a dry run; not tried there).
- No test is proposed for a sentence's wording.

Small: one string in one OJS locale file, and the same sentence in
ui-library's Storybook copy.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/issue-assignment-text-misdescribes-choices/walk.js)
  (helpers in
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/issue-assignment-text-misdescribes-choices/lib.js)),
  run with
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/issues/issue-assignment-text-misdescribes-choices/walk.js [walk|neighbour]`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5). `walk` takes the Steps
  and reads the windows of the other two choices on submissions 9 and 15;
  `neighbour` is the fix trial's check, every field's heading, help and
  choices on both screens of submission 9. The fix is applied and taken out
  with `node bin/try-fix.js apply|revert <fix.diff> ojs`.
- Walked 2027-01-01 on PostgreSQL, on installs loaded from pkp/datasets
  [36523b59](https://github.com/pkp/datasets/commit/36523b594443677e7aefe3a99ed614927b6ad0a7)
  (2026-12-31):
  - main: OJS [8de502dab7](https://github.com/pkp/ojs/commit/8de502dab72210a78e074e2b21479a29a40d015e)
    (lib/pkp df3295ba5e, lib/ui-library 2d8999b932).
  - 3.5: OJS [1838d13871](https://github.com/pkp/ojs/commit/1838d138711154e391d60d988a85c57aefb286f5)
    (lib/pkp 8b5600c3fc, lib/ui-library 0f33b2fca9). The Steps cannot be
    taken: submission 5's publish button opens "Select an issue to schedule
    for publication" with one "Issue" list and no assignment choices. The
    sentence is not in its code.
- Code reads:
  - `ore`: OJS [ca31cca61b](https://github.com/pkp/ojs/commit/ca31cca61bc908c94fdba414ae40f603f20ca0f3)
    (lib/ui-library fb3d9fdfb7) has the same string and the same composable
    line.
  - 3.4: OJS `upstream/stable-3_4_0`
    [de05379a4d](https://github.com/pkp/ojs/commit/de05379a4dd36111f13612a75a7cb7c79e0f94cd),
    and 3.3: OJS `upstream/stable-3_3_0`
    [6cf2a862e6](https://github.com/pkp/ojs/commit/6cf2a862e66d04fe5301a9025f9a973f0f6dc61e):
    neither has the string; `AssignToIssueForm` is one "Issue" list
    without a description.
- Introduced: blame of the string and of the line that prints it.
  `pkp/ojs#5556` was opened by jardakotesovec and replaced
  blesildaramirez's unmerged `pkp/ojs#5525`; the commit's author is Blesilda
  Biazon. The mockup of `pkp/pkp-lib#12584` already shows the sentence.
- A different defect from
  [U49-OJS2-future-issue-schedule-only-publishes-now.md](https://github.com/pkp/e2e/blob/main/docs/issues/U49-OJS2-future-issue-schedule-only-publishes-now.md),
  which concerns the same choices: its cause is
  `IssueAssignment::defaultAssignment()`, and its fix changes no text.
- Upstream: searched 2027-01-01 in pkp/pkp-lib, pkp/ojs and pkp/ui-library,
  issues and PRs, by the sentence's words, "issue assignment", "assign to
  future issue", `assignToIssue` and `assignmentTypeDescription`. Only
  `pkp/pkp-lib#13134` is about the sentence.
- Not driven: a journal with no future issue (the enum's
  `getAvailableAssignmentOption()` leaves the two future-issue choices out
  there; read in the code); `ore`'s screens.
