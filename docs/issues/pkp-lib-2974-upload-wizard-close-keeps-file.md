# Closing the upload window keeps the uploaded file, and on a published galley readers get it

- **Severity** medium
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS (OJS and OMP file lists and reviewer files; OJS and OPS galleys)
  - 3.5: OJS, OMP, OPS (OJS and OMP file lists and reviewer files; OJS and OPS galleys)
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** `pkp/pkp-lib#143` for PKP bug 8707 · [37fd452694](https://github.com/pkp/pkp-lib/commit/37fd452694293e32789d862e7075793fca4c40ea) · 2014-04-17 · Bruno Beghelli (beghelli), who rebased the commits of Michael Thessel (MichaelThessel)
- **Upstream** pkp/pkp-lib#2974 (open), this report's origin; no pull request names it
- **Tracked in** [`docs/tracking/pkp-lib-triage.md`](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `pkp/pkp-lib#2974`; spec U36 [A16](https://github.com/pkp/e2e/blob/main/docs/specs/U36-submission-files.md#a16)
- **Checked** 2026-12-31, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A person uploads a file in the upload window, then closes the window
with its header "Close" or the Escape key instead of finishing. The file
stays, though the window's own "Cancel" at the same point takes it back.
Nothing says that it was kept.

On a file list, a new file joins the list and a revision replaces the
file it revises. A reviewer's list still reads "No Files", yet the file
goes to the editor with the review.

On a published galley, the file chosen with "Change File" is what
readers download from then on.

## Impact

- **Lost**: no file. A revision or a galley's new file takes the place of
  the current one, whose earlier version can still be downloaded. A new
  file or a reviewer's file replaces nothing: it is one file more, on the
  list or with the review.
- **Who**: anyone who uploads through the window and changes their mind:
  editors and authors on the file lists, reviewers on "Reviewer Files",
  editors and moderators on a galley. No setting is needed.
- **Way round**: "Cancel" instead of "Close". Afterwards:
  - a new file: "Delete" in its row's menu;
  - a revision or a galley: an editor downloads the earlier version and
    uploads it again (an author has no "More Information" and needs
    their own copy). It is in the row's "More Actions" › "More
    Information" › "History", behind the arrow of its upload line. On
    3.5 a galley's menu has no "More Information"; the submission's
    "Activity Log" offers the same download;
  - a reviewer's file: once the page is reloaded the list shows it, with
    "Delete" until the review is submitted. After that only an editor
    can delete it, through "Read Review" › "Modify Review" (on 3.5, in
    the "Read Review" window itself).

Medium: the person believes the upload was dropped. On a galley the
public file is then wrong, and a reviewer sends the editor a file that
their own list said was not there. But "Cancel" stands in the same
window, an editor can put the earlier version back, and each slip
affects one file, which keeps it from high.

## Steps to reproduce

Preconditions: PKP's default test dataset for `main` (the same on
`stable-3_5_0`), and four small PDFs on your computer:
`lt31d-new.pdf`, `lt31d-revision.pdf`, `lt31d-galley.pdf` and
`lt31d-reviewer.pdf`. Each password is the username twice.

A file list (OJS, OMP):

1. Sign in as `dbarnes` and open submission 4, "Computer Skill
   Requirements for New and Existing Teachers: Implications for Policy
   and Practice" (on a press, submission 3, "The Political Economy of
   Workplace Injury in Canada").
2. Press "Upload" above "Submission Files". Choose the component
   "Article Text" ("Book Manuscript" on a press), press "Upload File"
   and pick `lt31d-new.pdf`.
3. Press "Continue". On "2. Review Details", press "Close" in the
   window's header.
4. Read "Submission Files", reload the page and read it again.
5. Press "Upload" again. Under "If you are uploading a revision of an
   existing file, please indicate which file.", choose the author's file
   (on a press, "chapter1.pdf"), and upload `lt31d-revision.pdf`.
6. Repeat steps 3 and 4.

A published galley (OJS, OPS):

1. As a visitor, open article 17, "Antimicrobial, heavy metal resistance
   and plasmid profile of coliforms …" (`/article/view/17`), or on a
   preprint server preprint 2, "The Facets Of Job Satisfaction: …"
   (`/preprint/view/2`). Press "PDF" and download the file.
2. In another browser, sign in as `dbarnes`, open the same submission
   and its "Galleys" page.
3. On "PDF", choose "More Actions" › "Change File", press "Upload File"
   and pick `lt31d-galley.pdf`.
4. On "1. Upload File", press "Close" in the window's header.
5. As the visitor, download "PDF" again.

A reviewer's file (OJS, OMP):

1. Sign in as `jjanssen` and open the review of submission 12, "Sodium
   butyrate improves growth performance of weaned piglets …"
   (`/reviewer/submission/12`); on a press as `alzacharia`, submission
   2, "The West and Beyond: …". Accept it and continue to step 3.
2. Under "Reviewer Files", press "Upload File", then "Upload File" in
   the window, and pick `lt31d-reviewer.pdf`.
3. Press "Close" in the window's header and read "Reviewer Files".
4. Type a comment, choose "Accept Submission" (journal only), press
   "Submit Review", then "OK".
5. Sign in as `dbarnes`, open the submission, press "Read Review" on the
   reviewer's row and read "Reviewer Files".

**Expected**: closing the window ends as "Cancel" does. The list reads
as it did before step 2, with the author's file in place; the visitor
downloads the published file; the editor sees no reviewer file.

**Observed**: the window closes, asks nothing, and sends no request.

- The list gains `lt31d-new.pdf`, and `lt31d-revision.pdf` stands in the
  place of the author's file, under the same number, before and after
  the reload.
- The visitor downloads `lt31d-galley.pdf`. The "Galleys" page still
  reads "PDF English".
- The reviewer's list reads "No Files", and the editor's "Read Review"
  lists `lt31d-reviewer.pdf`.

"Cancel" in place of "Close" removes the file. When a component was
chosen, "Close" on step 1 first asks "The data on this form has changed.
Do you wish to continue without saving?"; "OK" closes the window, and
the file is kept all the same.

## Cause

The server stores the file as soon as it is uploaded on step 1
(`FileUploadWizardHandler::uploadFile()`), so leaving the window has to
undo it. "Cancel" does: the wizard's `wizardCancelRequested()`
(`lib/pkp/js/controllers/wizard/fileUpload/FileUploadWizardHandler.js`)
posts to `cancelFileUpload`. "Close" was meant to do the same, and the
signal never reaches the wizard.

`WizardModalHandler.prototype.modalClose()`
(`lib/pkp/js/controllers/modal/WizardModalHandler.js`, lines 53 to 74),
"acting as a wizard cancel button", dates from 2011. It triggers
`wizardCancelRequested` on the window's first child. The jQuery upgrade
from 1.4.4 to 1.11.0 broke it in two ways:

- `html()` now leaves the content's `<script>` in the page, so the first
  child is that script and not the wizard;
- the handler calls `stopPropagation()` on the event before triggering
  it, and `trigger()` now calls no handler for such an event.

Later changes to the window took the signal further away:

- [6f68fc9819](https://github.com/pkp/pkp-lib/commit/6f68fc9819c6294f8d69ef3df3d50a8c224dd3a3)
  (2015) put a panel around the content, so on 3.4 and 3.3 the first
  child is that panel.
- [047c7598f1](https://github.com/pkp/pkp-lib/commit/047c7598f1f2e83c93687566bc9bc2fd5b374f02)
  (2024, `pkp/pkp-lib#9870`) moved the content into a Vue window, so on
  `main` and 3.5 the handler's own element is empty, and `modalStore.js`
  calls `modalClose()` after the window has closed.
- The Vue file lists and the galley list open the window through
  `useLegacyGridUrl()`, with no `WizardModalHandler` at all.

What "Close" still asks is the first form in the window
(`AjaxModalWrapper.vue` in `lib/ui-library`, the `containerClose`
event). That is step 1's upload form, which knows whether a box was
changed and nothing of the stored file.

Reach: every place that opens the upload window.

- On screen: "Submission Files", "Reviewer Files" and a galley's file.
- In the code: the other workflow file lists, an author's revisions, a
  dependent file and a press's publication format files. Escape and a
  click beside the window take the same path as "Close" (Escape walked
  on OJS and OMP).
- The upload window is the only wizard built on `WizardHandler`.

## Proposed fix

A proposal: let the window ask the wizard, not its first form, whether
it may close, and let the upload wizard answer by cancelling. It touches
three files
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upload-wizard-close-keeps-file/fix.diff)):

- `AjaxModalWrapper.vue` sends `containerClose` to the upload wizard
  when the window holds one, and to the first form otherwise.
- `WizardHandler.js` answers it by asking about a changed form, as the
  form did.
- `FileUploadWizardHandler.js` overrides that answer when the file is
  stored and the wizard is not yet at "3. Confirm":

```diff
+	$.pkp.controllers.wizard.fileUpload.FileUploadWizardHandler.
+			prototype.containerCloseHandler =
+			function(wizardElement, event, informationObject) {
+
+		if (!this.uploadedFile_ ||
+				this.getCurrentStep() === this.getNumberOfSteps() - 1) {
+			return /** @type {boolean} */ (this.parent('containerCloseHandler',
+					wizardElement, event, informationObject));
+		}
+
+		if (confirm(pkp.localeKeys['form.dataHasChanged'])) {
+			this.cancelRequest(wizardElement, event);
+		}
+
+		// The modal closes once the upload is undone, see wizardCancelSuccess().
+		informationObject.closePermitted = false;
+		return false;
+	};
```

It reuses `cancelRequest()`, the code behind "Cancel", and the question
the window already asks on step 1. Two choices in it are the team's to
confirm:

- **It asks first.** "Cancel" asks nothing, but Escape or a click beside
  the window is easily an accident.
- **On "3. Confirm" the file is kept.** That step has already said "File
  Added", and the request in `pkp/pkp-lib#2794`, from which
  `pkp/pkp-lib#2974` was filed, was to delete the file when the window
  closes "before the last step".

**One case stays as it is: a file still uploading.** "Close" and
"Cancel" both shut the window then, the transfer goes on, and the file
is on the list after a reload (OJS, the same with and without the fix).
The wizard learns of the file only from the upload's answer
(`uploadedFile_`), and nothing in `UploaderHandler.js` stops the
transfer. Stopping it is a separate change, for both buttons.

**This fix must not go in before `pkp/pkp-lib#13829`** (open, for
`pkp/pkp-lib#13825`; each stable branch has its own pull request, see
Backport). On a journal, cancelling a new galley's first file
answers a server error and deletes the stored file
([its report](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-13825-galley-upload-cancel-server-error.md)),
and with this fix alone "Close" there does the same.

Tried on `main`, on OJS, OMP and OPS:

- The Steps end as Expected, after one question at each "Close".
- "Complete" and "Cancel" work as before. "Close" with nothing uploaded,
  on "3. Confirm", and after "Add Another File" closes the window as
  before and keeps what was added.
- Refusing the question leaves the window open on its step, and
  "Complete" then adds the file. Escape asks the same question.
- A galley's "Edit" window with a changed label asks as before.
- A new galley's first file, then "Close": undone on OPS. On OJS it
  answers the server error above; with `pkp/pkp-lib#13829` applied
  beside the fix, it is undone too.

**Alternatives**

- Repairing `WizardModalHandler.modalClose()`: the Vue lists open the
  window without it, and it runs after the window has closed.
- Letting the form's `containerClose` event reach the wizard by itself:
  `Handler.handleEvent()` stops every event at the first widget that
  handles it (tried; the wizard is never called).
- Storing the file only on "Complete": it would remove the need to undo,
  but it changes the upload, the revision and the review-round logic.

**What goes with it**

- In `WizardModalHandler.modalClose()`, only the `wizardCancelRequested`
  trigger does nothing today and can be removed with the fix. The call to
  `this.parent('modalClose', …)` in the same branch has to stay:
  `modalStore.js` relies on it to clean up after a window opened from a
  legacy grid.
- No data repair: a kept file cannot be told from a wanted one.
- Backport: the diff applies to 3.5 as it stands (not tried there), and
  on 3.5 the fix waits for `pkp/pkp-lib#13828`, the open pull request
  for the same server error. On 3.4 it waits for `pkp/pkp-lib#13827`
  and on 3.3 for `pkp/pkp-lib#13826`, both open.
  - On 3.5 "Cancel" fails on some revisions (`pkp/pkp-lib#13286`).
    "Close" would fail there the same way: the window stays open, a
    second "Close" shuts it, and the revision is kept.
  - On 3.4 and 3.3 the question is sent by `ModalHandler.modalClose()`
    instead of the Vue file.
  - On 3.3 "Cancel" itself leaves a broken row (`pkp/pkp-lib#12942`), so
    that comes first.
- Guard: a Cypress test in pkp's repositories, which have none that
  closes this window with "Close": upload a revision, press "Close",
  accept the question, and find the former file on the list.

Medium: three small changes in pkp-lib and ui-library, a visible change
to what "Close" does, a test, and an order to keep with
`pkp/pkp-lib#13829`. It is more than calling "Cancel" from "Close"
because the window's "Close" does not reach the wizard today.

## Evidence

- The script
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upload-wizard-close-keeps-file/walk.js)
  (helpers in
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upload-wizard-close-keeps-file/lib.js))
  takes the Steps (`MODE=walk`, the default) and the neighbours
  (`MODE=nb`), each on an install freshly loaded from the default
  dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/upload-wizard-close-keeps-file/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5).
- Also read from the database: the kept revision's uploader is
  `dbarnes`, and the author's upload stays as the file's earlier
  version.
- `main` and 3.5 gave the same result in every part walked. The walks
  ran in Chromium on PHP 8.3 and PostgreSQL (nothing here depends on the
  database). Dataset: pkp/datasets bb3985ed (2026-12-30). No walk of the
  Steps met a server error or a script error.
- The file still uploading (`MODE=nb PART=uploading`): a 1.5 MB file at 150 KB a
  second, each button pressed about halfway; on OJS `main` with and
  without the fix, and on OJS 3.5 without it. The window closed without
  a cancel request, and the server answered the upload with 200.
- The way back (`MODE=nb PART=recover`): the earlier version downloaded from
  "History" equals the first one, for a revision on OJS (`main` and 3.5)
  and for a galley on OJS and OPS `main`; for a galley on OJS 3.5, from
  the "Activity Log". The reviewer's "Delete" before submitting was
  pressed on OJS, `main` and 3.5. The editor's "Delete" afterwards was
  read in the menu on `main` and not pressed
  ([U36 A14's report](https://github.com/pkp/e2e/blob/main/docs/issues/U36-A14-change-file-keeps-first-upload.md));
  on 3.5 it is read in the code.
- The new galley was also tried on OJS with the diff of
  `pkp/pkp-lib#13829` (head fe5df1da35) beside the fix. Not tried: a
  click beside the window, a press's publication format files, the
  Closure build.
- Branch tips. `main`: OJS 8de502dab7, OMP 7671666964, OPS 824447c283;
  pkp-lib df3295ba5e. 3.5: OJS 1838d13871, OMP 079b6c4f89, OPS
  807f78b9f5; pkp-lib 8b5600c3fc. 3.4: OJS de05379a4d, OMP 6647ac79c9,
  OPS 41b29a3db3; pkp-lib 9291a7c93e. 3.3: OJS 6cf2a862e6, OMP
  a7c77286ce, OPS 7d64ebd691; pkp-lib 5dcf8d6e51.
- Code reads. 3.5: `WizardModalHandler.js` is the same file as on
  `main`, and `AjaxModalWrapper.vue` sends `containerClose` to the first
  form. 3.4 and 3.3: `WizardModalHandler.modalClose()` is unchanged,
  `ModalHandler.modalBuild()` puts the content inside
  `.pkp_modal_panel`, jQuery is 3.7.1, `uploadFile()` stores the file on
  step 1, and the file, galley and format lists open the window through
  `AddFileLinkAction`. Neither was walked.
- Introduced: `WizardModalHandler.modalClose()` was finished in
  [5a27a723f5](https://github.com/pkp/pkp-lib/commit/5a27a723f5)
  (2011-01-06). Its trigger was run in Chromium against markup shaped
  like the upload window's. With jQuery 1.4.4 the wizard receives the
  event. With 1.11.0 and with the app's 3.7.1 it receives it only once
  both the target and the early `stopPropagation()` are corrected. No
  2014 install was walked. The commit is dated 2014-04-17 and was merged
  on 2014-08-18.
- Upstream searches (pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops,
  pkp/ui-library; 2026-12-31): the symptom's words, `WizardModalHandler`,
  `wizardCancelRequested`, `containerClose`, `FileUploadWizardHandler`,
  `AjaxModalWrapper`. `pkp/pkp-lib#2794` (closed) is where the request
  was first made; `pkp/pkp-lib#9764` (closed), `pkp/pkp-lib#12942`,
  `pkp/pkp-lib#13286` and `pkp/pkp-lib#13825` (open) are about "Cancel".
- Not looked at: what mail or notification an author's kept revision
  sends; how a reviewer's kept file reaches the author.
