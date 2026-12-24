# A reader whose comment the server refuses is told "An unexpected error has occurred" instead of the reason

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS
  - ore: OJS
  - 3.5: none (code; no public comments)
  - 3.4: none (code; no public comments)
  - 3.3: none (code; no public comments)
- **Introduced** `pkp/ui-library#659` for `pkp/pkp-lib#11327` · [b621db22a3](https://github.com/pkp/ui-library/commit/b621db22a3fc9cc0b34c4e88e073d1e91669ab8f) · 2025-08-26 · Taslan Graham (taslangraham); Eidos's copy `pkp/ui-library#972` for `pkp/pkp-lib#13242` · [b2cc4e3c](https://github.com/pkp/ui-library/commit/b2cc4e3cacb8740e97ca95258998c54aebde4a6e) · 2026-12-01 · Nate Wright (NateWr)
- **Upstream** none found (2026-12-24)
- **Tracked in** spec U14 [A28](https://github.com/pkp/e2e/blob/main/docs/specs/U14-reader-comments-and-moderation.md#a28)
- **Checked** 2026-12-24, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

When the server refuses a reader's comment on an article, the "Error"
window says "An unexpected error has occurred. Please reload the page and
try again." The server sends the reason with its refusal, but the window
does not show it.

A reader meets this when the article changes while they have its page
open:

- The article is taken down. The reader does not learn that it no longer
  takes comments, and the reloaded page answers "404 Not Found".
- On `ore`, a new version is published. The reader does not learn that
  comments now go to the new version; the reloaded page offers its form.

It is the same under the Default Theme and Eidos.

## Impact

- **Lost**: the explanation. The comment's text stays in the box until the
  page is reloaded, and nothing tells the reader to copy it first.
- **Who**: a signed-in reader, on a journal with public comments on, whose
  article is unpublished, deleted or (on `ore`) published in a new version
  between opening the page and submitting the comment. That is uncommon.
- **Way round**: after a new version, copy the text, reload and submit it
  there. An article taken down takes no comment.

Low: it is rare, and the refusal itself is right.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS `ore`, or OJS `main` with
  `pkp/pkp-lib#14126` (open) in `lib/pkp`.
- Two browsers, one for the editor and one for the reader.

Steps:

1. As `dbarnes`: Settings › Website › "Content" › "Comments", tick
   "Enable Public Comments" and press "Save".
2. As `zwoods`, in the other browser, open article 17,
   `/index.php/publicknowledge/en/article/view/17`.
3. Type "A second comment" in the comment box and leave the page open.
4. As `dbarnes`, open submission 17, go to "Title & Abstract" under
   "Publication", press "Unpublish" and confirm.
5. As `zwoods`, press "Submit".

**Expected:** a window that says why the comment was refused.

**Observed:** the window "Error": "An unexpected error has occurred.
Please reload the page and try again." The request was answered with
status 422 and the reason:

```json
{"publicationId": ["You can not comment on this submission because no published version is available."]}
```

On `ore` the reason reads "You are only allowed to comment on the most
recently published publication." For a deleted article, on `main`, it is
`{"submissionId": ["The requested resource was not found."]}`. Under
Eidos (step 2 on the "Comments" tab, step 5 with "Submit comment") the
window is the same.

## Cause

A form request that fails validation answers with its fields and their
messages, `{field: [messages]}`; `PKPExceptionHandler` in pkp-lib does
this for all of them. In ui-library, `usePkpFetch` hands such an answer
to its caller as `validationError` when the caller sets
`expectValidationError`.

`addComment()` in both comment stores does not set it:

- `src/frontend/components/PkpComments/usePkpCommentsStore.js` line 182
  (Default Theme)
- `src/frontend/components/PkpCommentsSection/usePkpCommentsStore.js` line
  247 (Eidos)

The answer therefore goes to the general error window,
`openDialogNetworkError()` in `src/frontend/stores/pkpModalStore.js`. That
reads only `errorMessage` and `error`, finds neither, and falls back to
"An unexpected error has occurred."

Reporting a comment does not meet this: when the comment is gone the server
answers `{error: message}`, which the window shows.

## Proposed fix

Set `expectValidationError` in `addComment()` of both stores and open the
error window with the message the server sent
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/refused-comment-gives-no-reason/fix.diff);
the same change in each):

```diff
-		const {fetch: submitComment, isSuccess} = usePkpFetch(apiUrl, {
+		const {
+			fetch: submitComment,
+			isSuccess,
+			validationError,
+		} = usePkpFetch(apiUrl, {
 			method: 'POST',
+			expectValidationError: true,
@@
+		if (validationError.value) {
+			// Show the reason the server gives, whichever field it is filed under
+			usePkpModal().openDialogNetworkError({
+				data: {error: Object.values(validationError.value).flat()[0]},
+			});
+		}
```

It was tried on `main` under both themes and on `ore` under the Default
Theme. The window gives the server's reason, the text stays in the box,
and a comment on a published article is stored as before.

**Alternatives:**

- Let `openDialogNetworkError()` read `{field: [messages]}` itself: this
  would cover every caller at once, but it changes the message of every
  screen that uses the window, so it needs a decision of its own.
- Add an `error` key to the answer of `AddComment` in pkp-lib: no other
  form request answers that way.

**What goes with it:**

- A test: a reader submits a comment on an article unpublished since the
  page was opened, and the window gives the server's reason.

Small: the same few lines in two ui-library files, and a test.

## Evidence

- Script:
  [`walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/refused-comment-gives-no-reason/walk.js)
  (the Steps, with a first comment stored before the article is
  unpublished; `EIDOS=1` takes them under Eidos, `DELETED=1` deletes the
  article too, `VERSION=1` publishes a new version in place of the
  unpublish), on a freshly loaded dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js ojs shared/playwright/checks/issues/refused-comment-gives-no-reason/walk.js`,
  with `PKP_E2E_LINE=ore` in front for `ore`.
- Walked, PostgreSQL: OJS `main` 72ce089930 (ui-library 2d8999b932) with
  lib/pkp 63c92db834 (`DELETED=1`; the deletion was sent as the API
  request) and with lib/pkp at `pkp/pkp-lib#14126`'s head c0d8f85c0c (the
  Steps, both themes); OJS `ore` 430b5e4fba (lib/pkp a0df85dbec,
  ui-library fb3d9fdfb7, whose comments code is that of the tip
  1903fc4e73), the Steps and `VERSION=1` (the version was made and
  published with API requests).
- The fix on `ore` was tried on a journal made for the check
  (`shared/playwright/checks/sync/pkp-lib-14126/unpublished-while-open.js`),
  not on the dataset.
- Introduced: the first version of the form (`PkpUserCommentsList.vue`)
  already sent the comment without `expectValidationError`;
  `pkp/ui-library#702` moved the request into today's store.
- Code: lib/pkp has no `api/v1/comments` on `stable-3_5_0` f8d3de8bd3,
  `stable-3_4_0` 02ad930c96 and `stable-3_3_0` d37257454f. OMP and OPS
  show no comments on their public pages.
