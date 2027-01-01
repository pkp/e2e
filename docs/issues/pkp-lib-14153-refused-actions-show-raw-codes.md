# A reviewer refused a new discussion reads the raw code "##api.403.forbidden##"; a refused plugin upgrade shows one too

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: none
  - 3.4: none (code)
  - 3.3: none (code)
- **Introduced** `pkp/pkp-lib#12010` for `pkp/pkp-lib#12009` · [ca293026bb](https://github.com/pkp/pkp-lib/commit/ca293026bbbfea70122a1ee9753358921b5cf77f) · 2025-11-28 · Vitaliy Bezsheiko (Vitaliy-1); `pkp/pkp-lib#12227` for `pkp/pkp-lib#12181` · [375fe1517c](https://github.com/pkp/pkp-lib/commit/375fe1517cea1d98918d8bcd9109970db8f7dca2) · committed 2026-01-20, merged 2026-03-13 · Dimitris Efstathiou (defstat)
- **Upstream** pkp/pkp-lib#14153 (open), this report's origin; its author offers a fix there, no PR opened yet (2027-01-01)
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#14153`
- **Checked** 2027-01-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

On a journal or a press, a reviewer opens their review of a submission
that has since been declined and presses "Add" under "Review Tasks &
Discussions". An "Error" window reads "##api.403.forbidden##" where a
sentence should say that they are not allowed to do this. By the code, a
second person meets it: someone with two roles on a submission, such as
Copyeditor and Layout Editor, who is taken off one of them while that
stage's page is open and then presses "Add" there.

In any of the three applications, a Site Administrator has a plugin's
"Upgrade Plugin" window open while plugin uploads are switched off in the
configuration file. Saving the upgrade then shows
"##manager.plugins.uploadDisabled##".

These refusals are deliberate and nothing is lost; only the reason is
missing. Two more refusals answer with such a code, but only to programs
that use the REST API; neither shows on a screen.

## Impact

- **Lost**: the reason for the refusal.
- **Who**: a reviewer who has accepted the request and reached step 3,
  "Download & Review", where "Add" first appears, or who has already
  submitted the review. It needs a declined submission. The other two
  cases need a page or window opened before the change.
- **Way round**: none on screen for the reason; the actions stay refused
  whatever the message says.

Low: a raw translation key in place of the reason for a deliberate
refusal.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, freshly loaded.
- For the plugin upgrade: access to the application's folder on the
  server, and a package of a plugin it already has. Pack one from
  `plugins/generic` with `tar -czf webFeed.tar.gz webFeed`, and keep the
  file outside the application.

The reviewer (OJS, OMP):

1. Sign in as `dbarnes` and open submission 7, "Developing efficacy
   beliefs in the classroom" [press: submission 16, "A Designer's Log:
   Case Studies in Instructional Design"].
2. Press "Decline Submission", go through its steps with "Continue" and
   press "Record Decision".
3. Sign in as `phudson` [press: `agallego`], who has already submitted a
   review of it, and open the review at
   `/index.php/publicknowledge/en/reviewer/submission/7` [press:
   `…/submission/16`].
4. Under "Review Tasks & Discussions", press "Add".

The plugin upgrade (OJS, OMP, OPS):

5. Sign in as `admin`, open Settings › Website › "Plugins", press the
   arrow beside "Web Feed Plugin" and then "Upgrade". Leave the "Upgrade
   Plugin" window open.
6. In `config.inc.php`, section `[security]`, set
   `allow_plugin_install = off`.
7. In the window, press "Upload File", choose `webFeed.tar.gz` and press
   "Save".

Set `allow_plugin_install` back to `on` afterwards.

**Expected**: step 4 says in a sentence that the reviewer is not allowed
to do this, for example "You are not authorized to access the requested
resource." Step 7 says "Plugin uploads are disabled by the Site
Administrator."

**Observed**: step 4 opens the window for a new discussion and, over it,
an "Error" window with "OK" and this text:

```
##api.403.forbidden##
```

The request behind it is refused:

```
GET /index.php/publicknowledge/api/v1/submissions/7/stages/3/tasks/participants   403
{"error":"##api.403.forbidden##"}
```

After "OK", the discussion's window lists nobody under "Participants".
Step 7 closes the window, leaves the plugin as it was, and shows the
notice:

```
##manager.plugins.uploadDisabled##
```

Controls: before the submission is declined, the reviewer's "Add" lists
the participants and shows no error. An "Upload A New Plugin" window left
open in the same way is refused with "Plugin uploads are disabled by the
Site Administrator."

## Cause

The code asks for translation keys that no locale file defines.
`Locale::translate()` (`lib/pkp/classes/i18n/Locale.php`) returns a key
it cannot find wrapped in `##`. Four keys are affected, in eight calls,
all in pkp-lib. A text that fits each call exists under another key:

| Where | Key used | Key to use |
|---|---|---|
| `EditorialTaskController` (`api/v1/submissions/tasks/`): `deleteNote()`, line 816; `getParticipants()`, lines 840, 851, 867 | `api.403.forbidden` | `api.403.unauthorized` |
| `EditorialTaskController::addNote()`, line 738 | `api.403.forbidden` | `discussion.noAccessToAddMessage` |
| `PluginHelper::upgradePlugin()`, line 285 | `manager.plugins.uploadDisabled` | `manager.plugins.uploadPluginsDisabled` |
| `PKPJatsController::setVisibility()`, line 258 | `api.400.missingRequiredParameter` | `api.422.missingRequired` |
| `EditorialTaskDueInterval::label()`, line 36 | `submission.task..dueInterval.4weeks` (two dots) | `submission.task.dueInterval.4weeks` |

The reviewer meets line 867, in `getParticipants()`. It looks up their
reviews with `filterByIsAccessibleByReviewer()`, and once the submission
is declined that filter returns nothing. The filter's comment says this
is meant. The discussion window asks for the participants when it opens,
and ui-library's `openDialogNetworkError()` prints the answer's `error`
as it is. The same happens on step 3 of an unfinished review, whose page
does not check whether the submission was declined (code; a submitted
review was walked).

On 3.5 the same form opened with no refusal, so there was no message to
lose. This is a defect rather than a regression: the refusal is new on
`main`, and its text was missing from the start.

The administrator meets line 285. `installPlugin()` in the same class
makes the same check with the right key, which is why "Upload A New
Plugin" reads correctly. `UploadPluginForm::execute()` prints the
exception's message as the notice. `PluginGridRow` leaves "Upgrade" out
while uploads are off, so only a window opened earlier gets this far.

The other calls (all read in the code):

- `getParticipants()`, line 840: someone with no role in the stage they
  ask about. On screen that is a person assigned to the submission in two
  roles, such as Copyeditor and Layout Editor, who is taken off one of
  them while that stage's page is open and then presses "Add". Someone
  left with no role at all is refused earlier, by the access policies.
  The line also refuses a reviewer with an active review who is assigned
  to the same submission as an assistant in another stage:
  `QueryUserAccessibleWorkflowStageRequiredPolicy` adds the reviewer role
  only for someone with no other stage. That refusal looks unintended and
  is a separate fault.
- `getParticipants()`, line 851: not reachable. It is for a reviewer on a
  stage that is not a review stage, but line 840 refuses them first.
- `addNote()`, line 738: never reached today. The request's validation
  refuses a non-participant first, which is the subject of
  [U37-A36](https://github.com/pkp/e2e/blob/main/docs/issues/U37-A36-taken-off-manager-reply-unexpected-error.md).
- `deleteNote()`, line 816: deleting a discussion's first message, which
  no screen offers.
- `setVisibility()`: a REST API request without `jatsPublicVisibility`.
  The "JATS XML" page always sends it.
- `EditorialTaskDueInterval::label()`: nothing calls it.

`api.403.forbidden` was first used in
[b898737294](https://github.com/pkp/pkp-lib/commit/b8987372949baa561955d8cd1adbac78042905d0)
(`pkp/pkp-lib#11701`), and the reviewer's refusal took it over. The JATS
key came with
[5f5066e1f6](https://github.com/pkp/pkp-lib/commit/5f5066e1f614408977d1e63d707bf4ca1420cb3a)
(`pkp/pkp-lib#10405`), and the one with two dots with
[f0f9235ca4](https://github.com/pkp/pkp-lib/commit/f0f9235ca407802cfa5e8ce3986583dad8c6da28)
(`pkp/pkp-lib#11917`).

## Proposed fix

Point the eight calls at keys that exist
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/missing-locale-keys-raw-refusals/fix.diff)).
The two calls walked in the Steps:

```diff
--- a/lib/pkp/api/v1/submissions/tasks/EditorialTaskController.php
+++ b/lib/pkp/api/v1/submissions/tasks/EditorialTaskController.php
@@ -864,7 +864,7 @@
             if ($accessibleReviewAssignments->isEmpty()) {
                 return response()->json([
-                    'error' => __('api.403.forbidden'),
+                    'error' => __('api.403.unauthorized'),
                 ], Response::HTTP_FORBIDDEN);
--- a/lib/pkp/classes/plugins/PluginHelper.php
+++ b/lib/pkp/classes/plugins/PluginHelper.php
@@ -282,7 +282,7 @@
         if (!$gallerySource && !self::isUploadAllowed()) {
-            throw new Exception(__('manager.plugins.uploadDisabled'));
+            throw new Exception(__('manager.plugins.uploadPluginsDisabled'));
         }
```

The rest of the diff takes the keys in the table above. `addNote()` gets
"To add a new message, please assign yourself as a participant.", the
text the fix in the U37-A36 report gives the same line when it makes it
reachable. Whichever fix comes second skips that line.

pkp-lib's other REST API controllers already use `api.403.unauthorized`
for this kind of refusal, and it has a text in 43 of lib/pkp's 71
language folders. The other four replacement keys have an English text
only, and the application does not fall back to English: with the
interface in French the plugin notice would read
"##manager.plugins.uploadPluginsDisabled##" until that key is translated
(checked by asking for the French text). "Upload A New Plugin" has the
same gap today. Reusing keys is also what the team chose for the missing
keys of `pkp/pkp-lib#13527`.

Tried on OJS, OMP and OPS `main`: step 4 then reads "You are not
authorized to access the requested resource." and step 7 "Plugin uploads
are disabled by the Site Administrator." Both are still refused. Three
neighbouring actions read the same with the fix in and out: the
reviewer's "Add" before the submission is declined, "Upload A New Plugin"
with uploads off, and an "Upgrade" refused for its version with uploads
on. The fixed `addNote()`, `deleteNote()` and JATS answers were not
requested.

**Alternatives**:

- Add the four missing keys to the English locale files: more keys to
  translate, for texts that already exist.

**What goes with it**:

- No data repair and no backport: the code is on `main` only. Status
  codes stay as they are, and a REST API client sees only the text of
  `error` change.
- Left out: three OJS calls with the same mistake. The two with
  `api.406.notAcceptable` (`ReviewerRecommendationController`, lines 167
  and 211) are the subject of
  [U29-A15](https://github.com/pkp/e2e/blob/main/docs/issues/U29-A15-recommendation-in-use-edit-delete-unexplained.md).
  The one with `api.500.invalidApiToken` (`ArticleHandler`, line 95) has
  no report yet; it is noted in
  [incidentals.md](https://github.com/pkp/e2e/blob/main/docs/tracking/incidentals.md).
- Left out: the reviewer is offered "Add" although the server
  refuses it on a declined submission. Hiding the button is a separate
  change in ui-library.
- Left out: the refusal of a reviewer who is also an assistant on the
  submission (Cause, line 840). The fix gives it a sentence, not access.
- Guard: a check that every key passed to `__()` has an English text
  would have caught all eight. pkp-lib has none today.

This is a proposal; the team decides.

Small: eight one-word changes in four pkp-lib files.

## Evidence

- The kept script
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/missing-locale-keys-raw-refusals/walk.js)
  takes the steps, its helpers in `lib.js` beside it. On an install
  freshly loaded from the default dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/missing-locale-keys-raw-refusals/walk.js`.
  `MODE=nb` in front takes the controls, on a freshly loaded dataset;
  `MODE=after`, on the dataset the steps leave, fills in and saves the
  reviewer's window: it is refused with "At least two participants are
  required for a discussion." `PKP_E2E_LINE=stable-3_5_0` walks 3.5.
- The fix trial: `node bin/try-fix.js apply shared/playwright/checks/issues/missing-locale-keys-raw-refusals/fix.diff ojs omp ops`,
  the script in both modes, then the same command with `revert`.
- [keys.php](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/missing-locale-keys-raw-refusals/keys.php)
  prints the text `__()` returns for the four keys and for the ones the
  fix uses. On OJS `main` the four came back as `##…##`, the others as
  sentences.
- 3.5, OJS and OMP, walked: the same reviewer's "Add discussion" on the
  declined submission opens its form with the participants listed and no
  error. The plugin steps cannot be taken there, since 3.5 has no
  `allow_plugin_install` setting; OPS has no reviewers. Read in the code:
  none of the four keys is used in pkp-lib or the apps on `stable-3_5_0`,
  `stable-3_4_0` or `stable-3_3_0`, and none of the three branches has
  `EditorialTaskController`, `EditorialTaskDueInterval`,
  `allow_plugin_install` or `jatsPublicVisibility`.
- Not walked, read in the code: `addNote()`, `deleteNote()`, lines 840
  and 851 of `getParticipants()`, `setVisibility()` and `label()`.
- The search for other instances compared the literal keys passed to
  `__()` in the PHP of OJS, OMP and OPS and their lib/pkp with the English
  locale files. Only these eight calls are missing their text in all
  three apps. Another 73 keys lack it in one or two of the apps (21 in
  OJS, 27 in OMP, 34 in OPS). That is a raw count, not checked key by
  key, and those are other faults.
- Translations: counted in `locale/*/*.po` of lib/pkp, non-empty entries
  only. The French texts were asked for with `__($key, [], 'fr_CA')` on
  OJS `main`; no screen was walked in French.
- Walked on PostgreSQL. Dataset: pkp/datasets 36523b59 (2026-12-31).
- Branch tips. `main`: OJS 8de502dab7, OMP 767166696, OPS 824447c283,
  lib/pkp df3295ba5e. 3.5: OJS 1838d13871, OMP 079b6c4f8, OPS 807f78b9f5,
  lib/pkp 8b5600c3fc. pkp-lib `stable-3_4_0` 9291a7c93e, `stable-3_3_0`
  5dcf8d6e51.
- Introduced: `git blame` gives ca293026bb for line 867 and 375fe1517c
  for line 285; b05dbf9cb1 (the same PR, `pkp/pkp-lib#12010`) for lines
  840 and 851.
- Tracker search (2027-01-01; pkp/pkp-lib, pkp/ojs, pkp/ui-library): the
  four keys, the classes, "wrong locale key", "missing locale key". Only
  the origin matched. `pkp/pkp-lib#13527` (closed) lists other missing
  keys and none of these.
