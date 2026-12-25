# After the server refuses one save, the submission wizard hangs on "Saving" and the author cannot submit

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Crash** script
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OMP, OPS; OJS (code; only the 502, 503 and 504)
  - 3.4: OPS (code); OJS, OMP (code; only the 502, 503 and 504)
  - 3.3: none (code; no autosaving wizard)
- **Introduced** `pkp/ui-library#241` for `pkp/pkp-lib#7191` · [467034aa4](https://github.com/pkp/ui-library/commit/467034aa4171bca0c46fa9e0e4b8b8dcdaa7cee2) · 2022-10-31 · Alec Smecher (asmecher), PR author; commit by Nate Wright (NateWr)
- **Upstream** none found (2026-12-25)
- **Tracked in** spec U21 [A19](https://github.com/pkp/e2e/blob/main/docs/specs/U21-submission-wizard.md#a19), [OMP4](https://github.com/pkp/e2e/blob/main/docs/specs/U21-submission-wizard.md#omp4) (the hang after a Chapter Author's refused save); spec U75 [A7](https://github.com/pkp/e2e/blob/main/docs/specs/U75-preprint-relations.md#a7) (the hang after the refused DOI)
- **Checked** 2026-12-25, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

Update 2026-12-25: the fix is redone. The one first filed here ended the
hang but let "Save for Later" finish with the refused change gone. The
new one keeps the author on the step, and shows why the save was refused.

## Summary

When the server refuses one of a step's saves, whatever the field, the
wizard shows its "Error" dialog. Four seconds later the page's own script
fails in the browser. From then on the footer reads "Saving", nothing
more is sent, both "Save for Later" buttons and "Submit" stay disabled,
and "Review" never gets past "Checking your submission". When "Save for
Later" sent the change, a "Disconnected" window takes the place of
"Error", though the connection is fine, and the wizard hangs the same
way. The wizard should instead stay connected: show the refusal, keep
"Last saved …", and save the author's next change.

The author's only way on is to reload the page. The refused value is lost
at the reload, unless the author changed that box, or one saved together
with it, after the refusal: then "Yes" in "Unsaved Changes" sends it
again, and a value the server still refuses hangs the wizard again.

When the author changed two boxes on the step before "Continue", the
refused one and then a second one (on a journal the summary, then the
references; on a preprint server the DOI, then the comments), the wizard
does not hang. The second box is saved, "Submit" is enabled again, and the
submission can go in without the refused value. The author's only signs
are the "Error" dialog, which names no box, and "Review", where the value
reads as not given. This report's fix ends the hang;
[U75 A7's](https://github.com/pkp/e2e/blob/main/docs/issues/U75-A7-wizard-refused-doi-no-field-message.md)
also names the box and holds the author on the step until it is changed.

The server refuses:

- `main` only, journals and preprint servers: a plain language summary
  longer than the section's abstract word limit;
- preprint servers, `main`, 3.5 and 3.4: a "DOI of the published
  preprint" typed without its web address, or an "Other license URL"
  that is not a web address;
- presses, `main` and 3.5: any save of "Details" on a submission made as
  "Chapter Author". That author's files and contributors are refused too,
  but without the hang; their "Cover Note to Editor" is saved.

A 502, 503 or 504, which a proxy answers for a busy or restarting server,
hangs the wizard the same way on every app, `main`, 3.5 and 3.4. Nothing
the author typed is wrong then, and the change is lost all the same.

## Impact

- **Lost**: the refused change. When the submission goes in without it,
  the editor is not told. The summary and the abstract are saved
  together, so a refused summary takes an abstract typed since the last
  save with it; "Review" then asks for the abstract if the section
  requires one.
- **Who**: anyone submitting on a site whose proxy answers 502, 503 or 504
  at the moment of a save; how often that happens is not known. The
  word-limit case needs a manager who turned the summary on and gave a
  section an abstract word limit; the summary is off by default. Every
  author on a preprint server who says the preprint is published elsewhere
  is asked for that DOI, and the box does not say it wants a web address.
  On a press, "Author" and "Translator" are not affected. A submission is
  made as "Chapter Author" when that is the submitter's only author role,
  or, by chance, when they have no role that may submit and a manager has
  edited the "Author" role
  ([U21 A23](https://github.com/pkp/e2e/blob/main/docs/specs/U21-submission-wizard.md#a23)).
- **Way round**:
  - after a 502, 503 or 504: reload and type the change again;
  - a summary over the limit, a bare DOI or a license that is not a web
    address: correct the field first (it can still be edited while the
    footer reads "Saving"; a shorter summary, the DOI as
    `https://doi.org/…`), then reload and answer "Yes"; or reload,
    answer "No, discard unsaved changes" and type it again. "Error" asks
    for the reload; "Disconnected" does not;
  - when a second box was changed after the refused one: go back and
    correct the refused box before "Submit";
  - a Chapter Author: none.

Medium: the "Error" dialog tells the author to reload, and the reload,
with the field corrected, gets them going; where the wizard goes on
without the value, that dialog has shown first. A Chapter Author cannot
finish at all, but what stops them is the refusal itself, a separate fault
not reported to pkp
([U21 OMP4](https://github.com/pkp/e2e/blob/main/docs/specs/U21-submission-wizard.md#omp4))
that this one only makes worse. It would be high if a refusal were part of
every ordinary submission.

## Steps to reproduce

One group of steps per app, each on a save that app refuses, then the two
other ways through it, starting from PKP's default test dataset on the
app's `main` or 3.5. The wizard also saves by itself once the last save is
a minute old, so paste the longer texts, and press the button that sends
them within a minute of the last save.

On a journal (OJS `main`), a summary over the word limit:

- Precondition, as `dbarnes`: Settings › Workflow › "Submission" ›
  "Metadata", "Plain Language Summary": tick "Enable plain language
  summary metadata", choose "Ask the author to provide a plain language
  summary during submission.", "Save". Then Settings › Journal ›
  "Sections", the arrow by "Articles", "Edit", type 10 in "Word Count",
  "Save".

1. Sign in as `ccorino`, an author.
2. Open "Make a Submission" (`/index.php/publicknowledge/en/submission`).
3. Type the title "u21ir23 refused save", choose the section
   "Articles" and "English" (the dataset's journal takes submissions in
   English and French), tick the requirements and privacy boxes, press
   "Begin Submission".
4. On "Upload Files" press "Continue".
5. On "Details" type "u21ir23 abstract typed by the author." in
   "Abstract" and "u21ir23 this plain language summary runs past the
   section word limit of ten words so the server refuses it." (19
   words) in "Plain Language Summary", press "Continue".
6. Press "OK" in the "Error" dialog and wait 20 seconds.
7. Press "Back", replace the summary with "u21ir23 summary typed after
   the refusal.", press "Continue".
8. Press "Continue" until "Review".
9. Reload the page and answer "Yes" in "Unsaved Changes".

On a preprint server (OPS `main` and 3.5), a DOI without its web
address. No precondition:

1. Sign in as `ccorino`, open "Make a Submission", type the title
   "u21ir23 refused save", choose "English", tick both boxes, press
   "Begin Submission".
2. On "Upload Files" press "Continue" (on 3.5 the wizard opens on
   "Details"; skip this step).
3. On "Details" type "u21ir23 abstract typed by the author." in
   "Abstract", then press "Continue" until "For Readers".
4. Choose "This preprint has been published elsewhere.", type
   "10.1234/u21ir23" in "DOI of the published preprint", press
   "Continue". The wizard moves on to "Review".
5. Press "OK" in the "Error" dialog and wait 20 seconds.
6. Press "Back", replace the DOI with
   "https://doi.org/10.1234/u21ir23", press "Continue".
7. Reload the page and answer "Yes" in "Unsaved Changes".

On a press (OMP `main` and 3.5), a Chapter Author:

- Precondition, as `admin`: Administration › "Hosted Presses", the
  arrow by "publicknowledge", "Settings wizard", "Users", search
  "skumar" (a Proofreader with no author role), the row's arrow, "Edit
  User", tick "Chapter Author", "OK".

1. Sign in as `skumar`, open "Make a Submission", type the title
   "u21ir23 refused save", choose "English", tick both boxes, press
   "Begin Submission". The wizard opens on "Upload Files" (on 3.5 on
   "Details"; skip step 2). It shows no title, because the save of the
   title was already refused, with no message.
2. On "Upload Files" press "Continue".
3. On "Details" type "u21ir23 refused save" in "Title" and "u21ir23
   abstract typed by the author." in "Abstract", press "Continue".
4. Press "OK" in the "Error" dialog and wait 20 seconds.
5. Press "Back", type "u21ir23 abstract typed after the refusal." in
   "Abstract", press "Continue".
6. Press "Continue" until "Review".
7. Reload the page and answer "Yes" in "Unsaved Changes".

"Save for Later", in any of the three groups:

1. Take the steps up to the refused save, and press "Save for Later" at
   the bottom of the step instead of "Continue".
2. Press "OK" and wait 20 seconds.

A second box changed after the refused one:

1. On the journal (precondition as above), take steps 1 to 3 and add an
   "Article Text" file on "Upload Files", then "Continue". Type the
   abstract, press "Continue" and "Back": the abstract is saved with the
   summary's form, and "Articles" requires one. On the preprint server,
   take steps 1 to 3, adding a "Preprint Text" file on "Upload Files" (on
   3.5 that step comes after "Details").
2. On the journal, type the 19-word summary, then "u21ir23 Reference
   typed on the same step. 2026." in "References". On the preprint
   server, give the bare DOI on "For Readers", then type "u21ir23 comment
   for the moderators." in "Comments for the Moderator".
3. Within a minute of the last save, press "Continue", "OK" in the
   "Error" dialog, and "Continue" until
   "Review". Wait 20 seconds.
4. Press "Submit", and "Submit" in the confirmation.

**Expected**: after the refused "Continue" the wizard keeps working. The
footer goes back to its "Last saved …" line, the correction typed
afterwards is saved, both "Save for Later" buttons stay enabled, and
"Review" finishes its check and lists what is still missing (the file;
for the Chapter Author also the title). For the Chapter Author the
change typed after the refusal is sent (and refused). After "Save for
Later" the author stays on the step with the refusal shown, and the
corrected change can be saved for later. With a second box changed, the
author learns which value was refused before the submission goes in
without it.

**Observed**: on the journal, step 5's save is refused, the wizard
still moves on to "Contributors" and the dialog opens:

```
PUT …/api/v1/submissions/21/publications/22  → 400
{"plainLanguageSummary":{"en":["The plain language summary is too long. It should be 10 words or less. It is currently 19 words long."]}}

Error
An unexpected error has occurred. Please reload the page and try again.
```

The footer shows "Reconnecting". About four seconds later it shows
"Saving" for good, at the moment the page's script fails with an
uncaught error:

```
Cannot read properties of undefined (reading 'url')
```

Twenty-five seconds later it still reads "Saving". Both "Save for
Later" buttons are disabled and no request has been sent since the
refusal. Step 7 sends nothing. On "Review", "Checking your submission"
never clears, Abstract and Plain Language Summary read "None provided",
and "Submit" is disabled.

After the reload, "Unsaved Changes" opens. "Yes" sends the "Details"
form as it stood after step 7, with the abstract and the shorter
summary, and the server saves it (200).

On the preprint server, `main` and 3.5, step 4's save is refused and the
same dialog opens on "Review":

```
PUT …/api/v1/submissions/20/publications/21  → 400
{"vorDoi":["This is not a valid URL."]}
```

Four seconds later the same page error leaves the footer on "Saving"
and both "Save for Later" buttons disabled. Step 6 sends nothing.
"Review" reads "This preprint has not been published elsewhere." and
"Checking your submission" never clears. In step 7, "Yes" sends the
change made in step 6 again, and the server accepts it (200).

The Chapter Author's step 3 is refused the same way, and from there the
hang is the same, step 5 sending nothing:

```
PUT …/api/v1/submissions/19/publications/19  → 401
{"error":"user.authorization.accessibleWorkflowStage","errorMessage":"You don't currently have access to that stage of the workflow."}
```

In step 7, "Yes" sends the "Details" form as it stood after step 5. It is
refused with the same 401, the "Error" dialog opens again, and four
seconds later the same page error leaves the footer on "Saving" for
good. The same on 3.5.

After "Save for Later", the "Error" dialog shows for under a second, then
this window replaces it, and the wizard stays on the step:

```
Disconnected
An error was encountered and we were unable to save your submission. You may have been disconnected.
```

Four seconds after the refusal the same page error follows, and the
footer stays on "Saving" with both "Save for Later" buttons disabled.

With a second box changed, the "Error" dialog opens and the footer reads
"Reconnecting". Four seconds later the second box is saved (200), the
footer reads "Last saved 4 seconds ago", and there is no page error. The
refused save is not sent again. On the journal "Review" reads "Plain
Language Summary None provided"; on the preprint server (`main` and 3.5)
"Relation status" reads "This preprint has not been published elsewhere.".
"Submit" is enabled and leads to "Submission complete". Opened as
`dbarnes`, the article's "Plain Language Summary" is empty, and the
preprint's "Relations" dropdown has no answer ticked. With the reference
or the comment typed first and the refused box after it, the wizard hangs
as in the first groups.

Control: the same "Continue" on "Details", made while the browser is
offline, shows "Reconnecting". Once the browser is back online the save
is retried after 4 seconds and answered 200, "Last saved …", and both
"Save for Later" buttons are enabled again.

## Cause

Every failed wizard save goes through the autosave mixin's `onError`
in ui-library `mixins/autosave.js` `_sendAutosave()`. For every status,
`onError` stores the payload in the browser and sets
`this.isDisconnected = true`. It then calls the wizard's
`SubmissionWizardPage.vue` `autosaveErrored()`. That method returns at
once for 0 and 500, which leaves the payload to be retried. For any
other status, a proxy's 502, 503 or 504 included, it calls
`ajaxErrorCallback({})`, which shows the generic "An unexpected error has
occurred…" dialog. A 403 gets the same dialog
but keeps the payload stored for a retry. For a refusal it removes that
form's stored saves, since sending them again cannot succeed. But it
never clears `isDisconnected`. Its own `this.isDisconnected = true`
changes nothing, because the mixin has already set it. So a refusal
leaves the wizard in the lost-connection state.

`isDisconnected` turning true starts the reconnect loop
(`_runReconnect()`, through the mixin's `isDisconnected` watcher). Four
seconds later the loop calls
`this._sendAutosave(this._getNextAutosave(), …)`. The refused save is
gone, so unless another form's save is waiting, it passes `undefined`.
`_sendAutosave()` sets `isAutosaveRequestPending = true` and
`this.isAutosaving = true`, then throws on `payload.url`. No request
goes out, so no callback clears those flags or `isDisconnected`.

When another form's save is waiting (`_runAutosaveJobs()` stores it while
disconnected), the loop sends that one, and its success clears
`isDisconnected`. The wizard works again, and the refused save has been
dropped with nothing kept to say so. Changed forms are sent in the order
in which they were first changed (`staleForms`). When the refused form is
the last of them, nothing is left to send, and the wizard hangs.

"Save for Later" hangs for the same reason. `saveForLater()` waits for
the save to end, finds `isDisconnected` set and opens the "Disconnected"
window. The page holds one dialog at a time (`modalStore.js`
`openDialog()`), so it replaces "Error".

Everything waits on those three flags (two of them component data,
`isAutosaveRequestPending` a module-level variable):

- `_runAutosaveJobs()` returns early while `isDisconnected` or
  `isAutosaveRequestPending` is set. Later changes are only stored in
  the browser, which is why "Unsaved Changes" offers them after a
  reload.
- The footer shows "Saving" while `isAutosaving` is set, and both "Save
  for Later" buttons are disabled by `isDisconnected`
  (`lib/pkp/templates/submission/wizard.tpl`).
- `canSubmit` needs both flags false, so "Submit" stays disabled.
- `validate()`, the "Review" check, waits for them before it sends
  `_validateOnly`, so "Checking your submission" never clears.

The mixin's only user is the submission wizard (searched
`lib/ui-library/src` and `lib/pkp/js`). Every save the wizard's forms
make goes through it, so any server-side refusal of a wizard field
leads here:

- a 400 from the publication's validation: the summary over the word
  limit, the DOI and the license (walked). The wizard's forms save to
  the publication, the comments box apart, so the list of these comes
  from reading `PKP\publication\Repository::validate()`, the OJS and OPS
  `APP\publication\Repository::validate()` and the `validation` rules
  in `schemas/publication.json` of the fields the wizard's forms hold.
  Of those, the rules an author can break in the wizard's boxes are
  `url` (`vorDoi`, `licenseUrl`) and the summary's word count; the title
  and subtitle boxes take a single line, so their `no_new_line` rule is
  not reached by typing (pasting not tried). The abstract checks and
  the required title run only once `submissionProgress` is empty, and
  since `pkp/pkp-lib#13585` the required summary does too;
- a 401 from the API's authorization (`PKP\middleware\PolicyAuthorizer`
  answers a refused policy with 401 on `main` and 3.5): a Chapter
  Author's "Details" saves, refused by `PublicationWritePolicy`'s
  `StageRolePolicy` because the group has no Submission stage (U21
  OMP4; walked on OMP);
- not a 403: on 3.4 the API answers a refused policy with one
  (`APIRouter::handleAuthorizationFailure()`), so a 3.4 Chapter Author
  would get the dialog again at each retry rather than this hang
  (code; not walked).

## Proposed fix

Treat a refusal as what it is: the server answered, so the wizard stays
connected. Stop the reconnect loop when it has nothing to send, instead of
sending nothing. And remember which form was refused until it is saved, so
that "Save for Later" sends it again and does not leave the page without
it. All of it is in ui-library
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/wizard-refused-save-hangs-saving/fix.diff)):

```diff
--- a/lib/ui-library/src/mixins/autosave.js
+++ b/lib/ui-library/src/mixins/autosave.js
@@ -55,6 +55,11 @@
 			lastSavedTimestamp: Date.now(),
 
 			/**
+			 * A timestamp when the last autosave was sent, accepted or not
+			 */
+			lastSentTimestamp: Date.now(),
+
+			/**
 			 * Autosave payloads that are in the queue waiting to be saved
 			 */
 			pendingAutosaves: [],
@@ -190,9 +195,9 @@
 			const payload = this._getNextAutosave();
 
 			if (!payload) {
-				// If the last autosave was more than a minute ago,
+				// If the last autosave was sent more than a minute ago,
 				// save their progress
-				if (Date.now() - this.lastSavedTimestamp > 60000) {
+				if (Date.now() - this.lastSentTimestamp > 60000) {
 					this.addAutosaves();
 				}
 				return;
@@ -217,7 +222,14 @@
 				return;
 			}
 			setTimeout(() => {
-				this._sendAutosave(this._getNextAutosave(), {
+				const payload = this._getNextAutosave();
+				if (!payload) {
+					// Nothing is waiting to be sent
+					connectionTimerInterval = 4000;
+					this.isDisconnected = false;
+					return;
+				}
+				this._sendAutosave(payload, {
 					success: (r) => {
 						connectionTimerInterval = 4000;
 						this.isDisconnected = false;
@@ -241,6 +253,7 @@
 		_sendAutosave(payload, config) {
 			isAutosaveRequestPending = true;
 			this.isAutosaving = true;
+			this.lastSentTimestamp = Date.now();
 
 			const onSuccess = (r) => {
 				if (typeof this.autosaveSucceeded === 'function') {
--- a/lib/ui-library/src/components/Container/SubmissionWizardPage.vue
+++ b/lib/ui-library/src/components/Container/SubmissionWizardPage.vue
@@ -71,6 +71,8 @@
 			reconfigureSubmissionProps: [],
 			/** An array of ids of forms that have changed since the last save. Default: `[]` */
 			staleForms: [],
+			/** An array of ids of forms whose last save the server refused. Default: `[]` */
+			refusedForms: [],
 			/** An array of ids of steps that have been started. Default: `[]` */
 			startedSteps: [],
 			/** **Required** An array of steps. See "Steps and Sections" below. */
@@ -339,38 +341,66 @@
 		 * A callback function fired when an autosave fails
 		 *
 		 * If we fail to connect to the server (0) or receive a
-		 * 500 server error, we assume that this problem will
+		 * server error (5xx), we assume that this problem will
 		 * eventually be resolved. No action is required.
 		 *
 		 * If we get a 403 authorization error, we assume that
 		 * the user's login or CSRF token has expired and ask
 		 * them to reload/login again.
 		 *
-		 * Otherwise, the problem is probably with the request,
-		 * in which case we must delete the invalid autosave
-		 * payload and ask the user to reload the page.
+		 * Otherwise, the server has refused the request, in which
+		 * case we must delete the invalid autosave payload and tell
+		 * the user. The form is sent again when it is changed or
+		 * when the user saves for later.
 		 *
 		 * @param {Object} autosave The autosave payload, with the form id at payload.id
 		 * @param {jqXHR} xhr jQuery XHR, a superset of XMLHttpRequest
 		 * @param {String} status See `error` docs at https://api.jquery.com/jquery.ajax
 		 */
 		autosaveErrored(autosave, xhr, status) {
-			if ([0, 500].includes(xhr.status)) {
+			if (!xhr.status || xhr.status >= 500) {
 				return;
 			}
 
-			if (xhr.status !== 403) {
-				let autosaves = this.getLocalStorage(this.autosavesKey);
-				if (autosaves.length) {
-					this.setLocalStorage(
-						this.autosavesKey,
-						autosaves.filter((payload) => payload.id !== autosave.id),
-					);
-				}
+			if (xhr.status === 403) {
+				this.isDisconnected = true;
+				this.ajaxErrorCallback({});
+				return;
+			}
+
+			// The server refused the save. Sending it again would be refused
+			// again, so drop it and stay connected: the next change is saved.
+			const autosaves = (this.getLocalStorage(this.autosavesKey) ?? []).filter(
+				(payload) =>
+					payload.id !== autosave.id ||
+					payload.timestamp !== autosave.timestamp,
+			);
+			this.setLocalStorage(this.autosavesKey, autosaves);
+			this.isDisconnected = false;
+			// Another change may be waiting: "Review" checks after it is saved
+			this.isAutosaving = !!(autosaves.length || this.pendingAutosaves.length);
+			// A later save of the same form is waiting: its answer decides
+			if (
+				[...autosaves, ...this.pendingAutosaves].some(
+					(payload) => payload.id === autosave.id,
+				)
+			) {
+				return;
+			}
+			if (!this.refusedForms.includes(autosave.id)) {
+				this.refusedForms.push(autosave.id);
 			}
 
-			this.isDisconnected = true;
-			this.ajaxErrorCallback({});
+			// The wizard goes on, so the message must not ask for a reload
+			const response = xhr.responseJSON ?? {};
+			this.ajaxErrorCallback({
+				responseJSON: {
+					errorMessage:
+						response.errorMessage ??
+						response.error ??
+						this.t('form.errors', {count: Object.keys(response).length || 1}),
+				},
+			});
 		},
 
 		/**
@@ -383,6 +413,7 @@
 		 * @param {Object} response The server response, usually the object that was saved
 		 */
 		autosaveSucceeded(autosave, response) {
+			this.refusedForms = this.refusedForms.filter((id) => id !== autosave.id);
 			if (response.submissionId) {
 				this.publication = response;
 			} else if (response.dateSubmitted) {
@@ -556,14 +587,28 @@
 		 * get saved first.
 		 */
 		saveForLater() {
+			if (this.isLoading) {
+				return;
+			}
 			this.isLoading = true;
 
+			// Send a refused form again, so its change is not left behind
+			this.staleForms = [
+				...new Set([...this.staleForms, ...this.refusedForms]),
+			];
+			this.refusedForms = [];
 			this.addAutosaves();
 
 			const waitForSaves = setInterval(() => {
 				if (this.isAutosaving) {
 					return;
 				}
+				if (this.refusedForms.length) {
+					// The author has been told: stay on the page
+					clearInterval(waitForSaves);
+					this.isLoading = false;
+					return;
+				}
 				if (this.isDisconnected) {
 					clearInterval(waitForSaves);
 					this.isLoading = false;
```

- The mixin's `onError` still sets `isDisconnected` first. The wizard
  sets it back to false in the same tick, so the watcher sees no change
  and no reconnect starts.
- `isAutosaving` stays true while another save is waiting, as it does
  after an accepted save, so "Review" and "Save for Later" wait for it.
- `refusedForms` is needed once a refusal no longer counts as a lost
  connection: the refused form is already off the list of changed forms,
  so without it "Save for Later" goes on to "Saved for Later" with the
  change gone. A second press while the first is still waiting is
  ignored; it would have left the page before the refusal was seen.
- Only the refused save is dropped, by form id and timestamp. Today every
  stored save of that form goes. An author who corrects the box while an
  outage is retried has the correction waiting behind the refused save;
  it is now sent next, and its answer decides, so no dialog opens for the
  value they have already replaced.
- `lastSentTimestamp` spaces out the timed save. Today's timer starts from
  the last accepted save, which a refusal does not move, so with the
  wizard still running a slow correction would be sent half typed and
  refused about every second. Counted from the last save sent, that is
  at most once a minute.
- Every 5xx is retried as a 500 is. A 502, 503 or 504 is a proxy's answer
  for a busy or restarting server, not a refusal of what was typed; today
  the change is dropped and the wizard hangs.
- The dialog no longer asks for a reload, which would now throw the
  refused text away. It shows the server's own message when there is one,
  and otherwise the text every other form shows (`form.errors`).

The 0, 500 and 403 paths are unchanged, and an ended session stays on the
403 path: on `main` the global `ValidateCsrfToken` middleware runs before
`PolicyAuthorizer` (`PKPRoutingProvider::$globalMiddleware`) and answers a
stale token with 403, so its save is kept and retried as today. The order
and the 403 are the same on `stable-3_5_0`, so the backport keeps this
too.

The refused text stays in its box as the author typed it, and is sent
again with the form's next change or with "Save for Later". An author who
cannot or will not correct it is not trapped: leaving the page by the
browser keeps the draft in their list of submissions, and after a reload,
which drops the refused text, "Save for Later" works. The other boxes are
saved all the while.

Tried on `main` on OJS, OMP and OPS (2026-12-25), each with its own
steps. With the fix in:

- The refused "Continue" shows the dialog and the footer goes back to
  "Last saved …". No page error is logged and both "Save for Later"
  buttons stay enabled. The correction is saved (200) on the journal and
  the preprint server, and "Review" finishes its check and lists the
  missing file. For the Chapter Author the change typed after the refusal
  is sent and refused again, and "Review" finishes its check.
- The dialog reads "The form was not saved because 1 error(s) were
  encountered. Please correct these errors and try again."; for the
  Chapter Author, "You don't currently have access to that stage of the
  workflow.".
- "Save for Later" with a refused change shows the dialog and leaves the
  author on the step. Pressed again with nothing changed, it sends the
  form again, with the same result; so does "Save for Later" after a
  refused "Continue" (OPS). Once the field is
  corrected it opens "Saved for Later". The Chapter Author gets there
  after a reload.

OPS was walked with the linked diff. OJS and OMP were walked with the
version before it, which lacked two things:
dropping only the refused save, and ignoring a second "Save for Later"
while the first is waiting.

On OPS only:

- The DOI's save answered 503 twice, the box corrected and "Continue"
  pressed meanwhile: the retried first save is refused (400), the
  correction is saved right after it (200), and no dialog opens. "Review"
  reads "This preprint has been published.".
- A correction typed key by key for 14 seconds, more than a minute after
  the last accepted save: at most one refusal and one dialog (one in the
  first walk; none in the second, where the timed save fell while the box
  was empty). With the timer left as it is today and the rest of the fix
  in, the same typing brought five of each, about one a second.
- A save answered 503, then 504, then let through (answers put in by the
  test browser): no dialog, "Reconnecting", and the change is saved on
  the third try. Without the fix the 503 alone
  opens "Error", and four seconds later the wizard hangs with the same
  page error.

The neighbour check reads the same with the fix in and out (OPS): a
"Continue" made offline is retried and saved, "Save for Later" offline
opens "Disconnected" and recovers, and "Save for Later" with an accepted
change opens "Saved for Later".

**Alternatives**:

- Only the guard in `_runReconnect()`: the crash goes, but the footer
  still reads "Reconnecting" for four seconds after every refusal, for
  no reason.
- Only the wizard change: it fixes the hang, but leaves the mixin able
  to call `_sendAutosave(undefined)`.
- Put the refused form back on the list of changed forms, so the timer
  retries it: the server refuses it again each time and the dialog
  reopens, about every second once the last accepted save is a minute
  old, or every minute with this fix's timer.

**What goes with it**:

- The author can still submit without the refused value. This fix ends
  the hang, so after any refusal "Submit" is offered once "Review" has
  checked, and the dialog still names no box. The fix of
  [U75 A7's report](https://github.com/pkp/e2e/blob/main/docs/issues/U75-A7-wizard-refused-doi-no-field-message.md)
  closes that for a 400: it shows the message at the box and holds the
  author on the step until the box is changed. The two are best released
  together, and
  [that report's diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/wizard-refused-doi-no-field-message/fix.diff)
  holds both: take it instead of this one.
- Three other proposed fixes touch the same lines. Those of
  [U21 A18](https://github.com/pkp/e2e/blob/main/docs/issues/U21-A18-wizard-saves-late-typing-cut.md)
  and
  [U21 A4](https://github.com/pkp/e2e/blob/main/docs/issues/U21-A4-wizard-footer-claims-save-on-load.md)
  change the timer's condition: keep A18's pause after the last
  keystroke beside `lastSentTimestamp`, which already covers what A4
  adds there (`autosaveLoadedTimestamp`). That of
  [U21 A27](https://github.com/pkp/e2e/blob/main/docs/issues/U21-A27-wizard-signed-in-again-resends-refused-save.md)
  rewrites the 403 branch, and its lines go inside this diff's. Not tried
  together.
- When a refusal ends a reconnect (the outage's retry is refused),
  `connectionTimerInterval` stays doubled: only `success` and the new
  guard reset it. The only effect is that the first retry of the next
  outage comes later; a reset in the refusal branch would close it.
- No stored data to repair, no REST API or plugin hook change.
- Backport: `fix.diff` applies to `stable-3_5_0` as it stands (not
  walked there). On `stable-3_4_0` the methods are the same but for a
  trailing comma, so there it needs its context adjusted, and `this.__`
  in place of `this.t`.
- Guard: a vitest in ui-library: an autosave answered 400 leaves
  `isDisconnected` and `isAutosaving` false and sends no second request;
  `saveForLater()` after one, pressed twice, sends the form again each
  time and no `saveForLater` request; one answered 503 stays stored.
  No existing test covers a mixin or `$.ajax`, so it needs stubs for the
  global `$` and `pkp.currentUser`, and it must reset the mixin's two
  module-level variables, `isAutosaveRequestPending` and
  `connectionTimerInterval`, between cases.

Medium: about seventy lines in two files of one repo, with unit tests. It
also changes when the timer saves and what the dialog says.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/wizard-refused-save-hangs-saving/walk.js),
  with its helpers in
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/wizard-refused-save-hangs-saving/lib.js),
  run on an install loaded from the default dataset:
  `node bin/probe.js all shared/playwright/checks/issues/wizard-refused-save-hangs-saving/walk.js`.
  Each app takes its own steps (`REFUSAL=wordlimit` on OJS, `vordoi` on
  OPS, `chapter` on OMP, the defaults); `MODE=neighbour` runs the offline
  control and "Save for Later" offline and with an accepted change;
  `MODE=later` the refused "Save for Later" and, with a fix in, the
  presses after it (`FIRST=continue` starts from a refused "Continue");
  `MODE=slow` and `MODE=gateway` (OPS) the slow correction and the 503 and
  504; `MODE=retry` (OPS) the correction made while a 503 is retried;
  `MODE=waiting` a second box changed after the refused one, up to the
  submission read as `dbarnes` (`ORDER=before` types that box first); and
  `MODE=chapter-other`, OMP only, a Chapter Author's file, contributor and
  cover note.
- Walked 2026-12-25 on PostgreSQL: OJS `main` 72ce089930 (pkp-lib
  63c92db834, ui-library 2d8999b9), OMP `main` fdaa061ad7 and OPS `main`
  02762db6f4 (pkp-lib d08e06d6ca, ui-library f8f56a67); OMP
  `stable-3_5_0` 2b54ca0344 (ui-library 0f33b2fc) and OPS `stable-3_5_0`
  a01504111a (ui-library 71c96fb7), both pkp-lib f8d3de8bd3.
  pkp/datasets 001353c (2026-12-24). On 3.5 the steps, "Save for Later",
  the DOI then the comment (OPS) and the Chapter Author's other saves
  (OMP) showed the same as on `main`; `ORDER=before` was walked on `main`
  only.
- `MODE=waiting` with `REFUSAL=license` (OPS `main`): "Other license URL"
  with words in it, then "This preprint has not been published
  elsewhere.", went in the same way, with no license.
- The fix, 2026-12-25, on the commits above. `fix.diff` as linked: OPS,
  the steps, `MODE=later` (also with `FIRST=continue`), `MODE=retry`,
  `MODE=slow`, `MODE=gateway` and `MODE=neighbour`. The version before it:
  OJS and OMP, the steps and `MODE=later`. A second "Save for
  Later" within a second of the first was tried only in a simulation of
  the page's script. The five refusals of the slow correction are from an
  earlier form still, which left the timer alone.
- The 503: OPS `main` on the commit above, the answer put in by the test
  browser in place of the server's (`MODE=gateway`), without the fix and
  with it. The other apps, 3.5 and 3.4 run the same code.
- `pkp/pkp-lib#10050` (closed, in 3.4.0-8) is another fault: "Submit"
  called the error dialog with no response to read. Its fix touches none
  of the lines above.
- Walked 2026-10-22, not again: the "Other license URL" refusal with no
  other box changed (`REFUSAL=license`, "u21ir23 licence of the author"
  in the box: 400 `{"licenseUrl":["This is not a valid URL."]}`, then the
  same hang), on OPS `main` only. On 3.5 and 3.4 it is read in the code
  (OPS `LicenseUrlForm` in the wizard, `licenseUrl` validated as `url`).
- 3.5 OJS, code only: it ships the same code (`stable-3_5_0` OJS
  f773b2bdae, ui-library 0f33b2fc, `autosaveErrored()` and
  `_runReconnect()` the same as `main`), so a 502, 503 or 504 hangs it. No
  save its wizard makes is refused: the plain language summary exists on
  `main` only (the walk's first precondition finds no "Plain Language
  Summary" setting on 3.5 OJS), the DOI and license boxes are OPS's and
  "Chapter Author" is OMP's.
- 3.4 (code): ui-library `origin/stable-3_4_0` a82664be has the same
  `autosaveErrored()`, `_runReconnect()` and `saveForLater()`, and
  `lib/pkp/templates/submission/wizard.tpl` (pkp-lib 02ad930c96) binds
  the footer and "Save for Later" to the same flags. OPS
  `upstream/stable-3_4_0` 7fd94024c1 validates `vorDoi` as a URL
  (`schemas/publication.json`) and puts the required "Relation status"
  form in the wizard (`pages/submission/SubmissionHandler.php`). OMP
  `upstream/stable-3_4_0` 3a0c0b191 gives "Chapter Author"
  `stages="4,5"` (`registry/userGroups.xml`), `PKPSubmissionHandler::add()`
  picks a submitter's group by role alone, and `StageRolePolicy`
  refuses an author without the Submission stage, but the refusal
  answers 403 there (`APIRouter::handleAuthorizationFailure()`), which
  `autosaveErrored()` keeps and retries instead of hanging; so on
  3.4 only the 502, 503 and 504 hang OMP. Not walked.
- 3.3 (code): ui-library `origin/stable-3_3_0` 7f29ba6b has no
  `src/mixins/autosave.js` and no `SubmissionWizardPage`. OJS
  57a4f64f2a, OMP 09af213a7b and OPS 85536745d3 use the older
  form-by-form wizard, with no autosave.
- Introduced: `git blame` on the `autosaveErrored()` lines, on
  `_runReconnect()` and on `saveForLater()` stops at 467034aa4, which
  created all three (later commits touched only formatting: 7f13651e9,
  c7cb4e12b). Its PR is
  `pkp/ui-library#241`, merged 2022-12-14, first in tag `3_4_0rc1`
  (2023-02-20).
- `pkp/pkp-lib#10929` (open) is behind the
  commented-out Submission-stage filter that lets a Chapter Author
  submit; that is U21 OMP4's cause, not this one.
- Unverified: a browser with storage disabled. There
  `_getNextAutosave()` reads only the in-memory queue. Not driven. The
  3.4 Chapter Author retry loop is read in the code only.
