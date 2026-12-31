# Section editors cannot assign an article to an upcoming issue; they and copyeditors cannot filter by one

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS (the assignment and the filter)
  - ore: OJS (code) (the assignment and the filter)
  - 3.5: OJS (the filter)
  - 3.4: OJS (code)
  - 3.3: OJS (code)
- **Introduced** the assignment: `pkp/ui-library#683` for `pkp/pkp-lib#9295` · [be23860556](https://github.com/pkp/ui-library/commit/be23860556943edc3bc9180282e3377e784fded9) · 2025-09-12 · Touhidur Rahman (touhidurabir); the filter: `pkp/ojs#2837` for `pkp/pkp-lib#6054` · [85f48b6926](https://github.com/pkp/ojs/commit/85f48b6926dac1e43f8e844672657d73d4f9c511) · 2020-07-16 · thinkbulecount2 (mylonelycomputer)
- **Upstream** pkp/pkp-lib#13234 (open), this report's origin, covering the filter only; no pull request names it
- **Tracked in** [`docs/tracking/pkp-lib-triage.md`](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `pkp/pkp-lib#13234`
- **Checked** 2026-12-31, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A section editor opens an article's "Publication Settings" to assign it
to an issue that is not published yet. The page answers "You do not have
permission to view unpublished issues." and its "Issue" list is empty. On
3.5 the same person can make the assignment. No released OJS 3 version has
this fault; the `ore` branch has it.

On every version, the "Issues" filter of the submissions dashboard offers
section editors and copyeditors only published issues, so they cannot
list the articles of the issue being prepared. The filter was requested
for exactly that, and has never done it for them.

A journal manager or journal editor can do both. Any journal with an
unpublished issue shows both faults; no setting is involved.

## Impact

- **Lost**: no data. A section editor cannot record which upcoming issue
  an article is meant for. The error also opens each time they open
  "Publication Settings" of an article already in an upcoming issue. They
  can still save the page's other fields, and the article keeps its issue.
- **Who**: section editors, for the assignment and the filter.
  Copyeditors, layout editors and the other assistant roles, for the
  filter. Assistants who work at Production (layout editors, proofreaders)
  also meet the error, but could not save an assignment on 3.5 either.
- **Way round**: a journal manager or journal editor assigns the issue,
  or picks it when they press "Schedule For Publication", a button only
  they and the site administrator have on `main` and 3.5. For the filter,
  search for the articles one by one.

Medium: a section editor is refused a task that the page offers them and
that 3.5 lets them do. It is at the lower end, because a manager has to
schedule the article anyway and can pick the issue then. The filter fault
alone would be low.

## Steps to reproduce

Preconditions: PKP's default test dataset, OJS `main` (the same on
`stable-3_5_0`). It holds "Vol. 1 No. 2 (2014)", published, and "Vol. 2
No. 1 (2015)", not published. Each password is the username twice.

An article in the upcoming issue:

1. Sign in as `dbarnes` (Journal editor) and open submission 5, "Genetic
   transformation of forest trees".
2. Under "Publication", open "Publication Settings". Choose "Assign To
   Future Issue and Schedule Only", then "Vol. 2 No. 1 (2015)" in
   "Issue", and press "Save". [3.5: open "Issue", press "Assign to
   Issue", choose the issue and press "Save".]

The filter:

3. Sign in as `mfritz` (Copyeditor, assigned to submission 5). On "Active
   submissions", press "Filters".
4. In "Issues", type `2014`, then type `2015` instead.
5. Choose "Vol. 2 No. 1 (2015)" and press "Apply Filters".
6. Repeat steps 3 to 5 as `dbuskins` (Section editor).

The assignment (`main`):

7. As `dbuskins`, open submission 6, "Investigating the Shared Background
   Required for Argument: …", and its "Publication Settings". Choose
   "Assign To Future Issue and Schedule Only".
8. As `dbuskins`, open "Publication Settings" of submission 5.

**Expected**: in step 4 "Issues" offers "Vol. 2 No. 1 (2015)" for `2015`,
and after step 5 the list holds submission 5 alone. In steps 7 and 8
"Issue" lists "Vol. 2 No. 1 (2015)", and in step 8 it is the one chosen.

**Observed**: for `2014` the "Issues" box offers "Vol. 1 No. 2 (2014)";
for `2015` it offers nothing to either user, so step 5 cannot be taken.

In steps 7 and 8 a window opens, and "Issue" is an empty list:

```
Error
You do not have permission to view unpublished issues.
```

The request behind it is refused:

```
GET /index.php/publicknowledge/api/v1/issues?isPublished=0&count=100
403 {"error":"You do not have permission to view unpublished issues."}
```

As `dbarnes`, the filter offers "Vol. 2 No. 1 (2015)" and lists
submission 5. On 3.5, `dbuskins` can assign submission 6 to that issue
and save it.

## Cause

Both screens ask the REST API for the journal's issues, and
`IssueController::getMany()`
(`api/v1/issues/IssueController.php`) gives unpublished ones to managers
and site administrators only. For anyone else it adds
`filterByPublished(true)`, and when the request asks for unpublished
issues outright (`isPublished=0`) it answers 403.

The rule is deliberate. It came with
[19aa18e293](https://github.com/pkp/ojs/commit/19aa18e29388062000ffa58cc3e717631e89772a)
(2017), when no dashboard used this list. It was not revisited when two
screens for section editors and assistants came to depend on it:

- **"Publication Settings"** (2025, `main` and `ore`).
  `useWorkflowPublicationFormIssue.js` in ui-library now reads the issues
  from the API. On 3.5 the server fills the list itself, unpublished
  issues included (`AssignToIssueForm`), for anyone who can open it.
- **The filter** (2020). `pkp/pkp-lib#6054` asked for it for "editors and
  assistants", among other things to find submissions "for the upcoming
  issue" or "planned for a special issue". On `main`,
  `SubmissionFilters::addIssues()` offers it on every dashboard.

`GET /issues` is also stricter than the rest of OJS.
`OjsIssueRequiredPolicy`, which guards a single issue (its API address and
its preview page), lets section editors and assistants open an
unpublished one: "The issue must be published, or we must have
pre-publication access to it."

A comment of 2026-12-08 on `pkp/pkp-lib#13234` calls the filter's behavior
expected, because the API behaves so, 3.3 did the same and the filter is
meant for published issues, and says that changing it would go through
the enhancement process. `pkp/pkp-lib#6054` asked for upcoming issues
too. The comment does not mention "Publication Settings".

Reach:

- "Schedule For Publication" uses the same ui-library code
  (`useWorkflowVersionForm.js`) and does not show the fault: only journal
  managers, journal editors and site administrators get the button
  (`canPublish`), and the API gives them unpublished issues (seen on
  screen: `dbarnes` finds the issue in that window, `dbuskins` has no
  button). Section editors would meet the fault there if they got the
  button back, which is a separate finding
  ([U49 A2](https://github.com/pkp/e2e/blob/main/docs/specs/U49-publish-schedule-and-versions.md#a2)).
- The author's and the reviewer's lists carry the same filter and offer
  published issues only (seen on screen).
- The DOIs page has the same filter and is for managers only (read in the
  code).

## Proposed fix

A proposal: give `GET /issues` the same roles as
`OjsIssueRequiredPolicy`, by adding section editors and assistants to the check in
`IssueController::getMany()`
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/issues-filter-hides-upcoming-issues/fix.diff)):

```diff
-        $isAdmin = $currentUser->hasRole([Role::ROLE_ID_MANAGER], $context->getId()) || $currentUser->hasRole([Role::ROLE_ID_SITE_ADMIN], \PKP\core\PKPApplication::SITE_CONTEXT_ID);
-        if (isset($collector->isPublished) && !$collector->isPublished && !$isAdmin) {
+        $canAccessUnpublished = $currentUser->hasRole([Role::ROLE_ID_MANAGER, Role::ROLE_ID_SUB_EDITOR, Role::ROLE_ID_ASSISTANT], $context->getId())
+            || $currentUser->hasRole([Role::ROLE_ID_SITE_ADMIN], \PKP\core\PKPApplication::SITE_CONTEXT_ID);
+        if (isset($collector->isPublished) && !$collector->isPublished && !$canAccessUnpublished) {
```

The `elseif (!$isAdmin)` below it changes the same way. This one change
mends both screens, and these roles can already open each of these issues
one at a time.

What it gives each role:

- Section editors can assign an article to an upcoming issue again, and
  filter by it. They still have no "Schedule For Publication" button.
- Assistants can filter by it. At Production they no longer meet the
  error, and see which issue the article is in. They still cannot assign
  one: by default their roles may not change the publication, so "Save"
  is disabled for them.

Tried on OJS `main` and 3.5. The Steps end as Expected, and `dbuskins`
can save the issue on submission 6. The author of submission 5 (`ddiouf`)
and one of its reviewers (`phudson`) are still offered no unpublished
issue in the filter on their own lists, with the fix and without it.

**Alternatives**

- Offering only the issues of the articles a person is assigned to, the
  other idea in `pkp/pkp-lib#13234`: it needs a new query, and it would
  not serve "Publication Settings", where the article is not in the issue
  yet.
- Hiding the filter from these roles, or letting the filter alone ask for
  unpublished issues: "Publication Settings" stays broken.
- Filling the "Publication Settings" list on the server, as 3.5 does: it
  mends the regression alone, and leaves the filter as it is.

**What goes with it**

- **API clients.** `GET /issues` with a section editor's or an
  assistant's API key also returns unpublished issues, as it does for a
  manager. `isPublished=1` keeps the published ones.
- **Authors stay out.** Whether an author should find the issue their own
  article is scheduled into is a separate open question
  ([U22 OJS1](https://github.com/pkp/e2e/blob/main/lines/stable-3_5_0/docs/specs/U22-my-submissions.md#ojs1)),
  and this fix does not answer it. Someone who is both an author and a
  section editor or assistant is offered unpublished issues on every
  list, as a manager who is also an author is today.
- **Backport.** The diff applies to 3.5 as it stands, and `ore` has the
  same file as `main`. 3.4 and 3.3 have the same check in
  `IssueHandler::getMany()`, written slightly differently.
- **Guard.** A test that filters the dashboard by an unpublished issue as
  a section editor, and finds none as an author; and one that assigns an
  article to a future issue as a section editor. No data repair.

Small: one role check in one method, following the policy beside it, and
its tests.

## Evidence

- The script
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/issues-filter-hides-upcoming-issues/walk.js)
  (helpers in
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/issues-filter-hides-upcoming-issues/lib.js))
  takes the Steps (`walk`, the default) on an install freshly loaded from
  the default dataset. `nb`, run after it on the same install, reads the
  author's and the reviewer's filter, which the fix must not change.
  `roles`, on a fresh install of its own, reads what the assistants and
  "Schedule For Publication" show:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/issues/issues-filter-hides-upcoming-issues/walk.js [walk|nb|roles]`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5).
- Beyond the Steps, `dbuskins` saves "Pages" on submission 5 after the
  error: the save goes through and the article keeps its issue (read from
  the database).
- Assistants on submissions 5 and 6: on `main`, `gcox` (Layout Editor)
  and `cturner` (Proofreader) get the error, and `gcox`'s "Save" is
  disabled, with the fix and without it. On 3.5, `gcox` is shown the
  unpublished issue in the "Assign to Issue" window, and "Save" is
  refused by the server (401).
- The walks ran in Chromium on PHP 8.3 and PostgreSQL; MySQL not checked,
  and nothing here depends on the database. Dataset: pkp/datasets
  bb3985ed (2026-12-30).
- Branch tips. `main`: OJS 8de502dab7, pkp-lib df3295ba5e, ui-library
  2d8999b9. 3.5: OJS 1838d13871, pkp-lib 8b5600c3fc, ui-library 0f33b2fc.
  3.4: OJS de05379a4d, pkp-lib 9291a7c93e. 3.3: OJS 6cf2a862e6, pkp-lib
  5dcf8d6e51.
- Code reads, 3.4 and 3.3: `IssueHandler::getMany()` has the same check;
  pkp-lib's `DashboardHandler` gives `includeIssuesFilter` to managers,
  site administrators, section editors and assistants; the assignment
  forms (`AssignToIssueForm`, `IssueEntryForm`) list unpublished issues
  from the server, so the assignment does not fail there.
- Releases: `useWorkflowPublicationFormIssue.js` is not in the ui-library
  of `3_5_0-7`, the latest OJS 3 tag. It is in the `ore` tags, from
  `ore-alpha1` to `ore-2026-10-21`, and in the `ore` branch (OJS
  ca31cca61b, ui-library fb3d9fdf), whose `IssueController.php` is the
  same file as on `main`. `ore` was not walked.
- Introduced: the 2017 rule is unchanged in substance since
  19aa18e293. The filter moved to today's dashboard in
  [0608d6e204](https://github.com/pkp/ojs/commit/0608d6e20433b711b2e306d6091754979f57157a)
  (2024).
- Upstream searches (pkp/pkp-lib, pkp/ojs, pkp/ui-library; 2026-12-31):
  the symptom's words, the error text, `FieldSelectIssues`,
  `IssueController`, `useWorkflowPublicationFormIssue`. Only
  `pkp/pkp-lib#13234` is about this fault.
- Not driven: "Assign To Future Issue and Publish Immediately", which
  sends the same request (read in the code); a reader, whom the API
  refuses altogether (`getRouteGroupMiddleware()`), and who has no
  dashboard filter; the API with a key.
