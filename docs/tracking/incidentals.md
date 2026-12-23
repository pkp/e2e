# Incidentals

What a session saw in passing on another feature's screens; the spec
author reads their feature's rows at RUNBOOK step 3 and the row is deleted
when the spec absorbs it.

| Feature | Screen | Seen | Date | Evidence |
|---|---|---|---|---|
| U28 | The reviewer's step 3, "Submit Review", when an editor assigned to the submission has a disabled account (OJS; by the code OMP) | The server fails (500, "An email must have a "To", "Cc", or "Bcc" header."): the review is stored as completed, but the reviewer stays on step 3 with no message, and the editors after the disabled one get no "Review complete" email. Expected: the next page, and an email to every enabled editor. The same lookup as U21 A34, on another line (`PKPReviewerReviewStep3Form::execute()`), not covered by that report's fix | 2026-12-23 | On screen, OJS `main`: `shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/review-submit.js` |
| U26 | An author's "Upload Revisions" in a round with revisions requested, when an assigned editor has a disabled account (OJS, OMP) | By the code, `PKP\submissionFile\Repository::notifyEditorsRevisionsUploaded()` (line 894) does not allow for a disabled account: with an earlier notice on record it calls `getDateLastLogin()` on nothing, and with none it fails only when no assigned editor has an enabled account. The upload's request would answer 500 after the file is stored | 2026-12-23 | Code read, nothing driven (the report on U21 A34 names it) |
