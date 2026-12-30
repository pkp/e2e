# "Upload File" cannot be reached with the keyboard: no revision, galley or import upload without a mouse

- **Severity** high
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** [3342372300](https://github.com/pkp/pkp-lib/commit/334237230016e84e8a5bf99d4d65cbccb721a717) · 2018-10-22 · Alec Smecher (asmecher): the update from plupload 2.1.9 to 2.3.6, whose hidden file input Tab no longer reaches; the button itself had been out of Tab's reach since 2016
- **Upstream** none open (2026-12-30); pkp/pkp-lib#1411 (closed 2016 with a fix, the same symptom on the submission file upload; that fix was taken out later in 2016 for another fault)
- **Tracked in** spec U63 [A6](https://github.com/pkp/e2e/blob/main/docs/specs/U63-import-export.md#a6) · spec U36 [A26](https://github.com/pkp/e2e/blob/main/docs/specs/U36-submission-files.md#a26)
- **Checked** 2026-12-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

Update 2026-12-30: the fault also stops an author's new preprint, which
this report had counted as unaffected, a reviewer's file and a press's
series cover. The proposed fix now has a second part, without which Tab
would stop on a button nobody can see.

## Summary

Someone who works with the keyboard alone cannot choose a file in the
upload window that the editorial workflow opens. In the window, Tab
skips "Upload File" and the "Drag and drop a file here to begin upload"
box. It goes from the component list straight to "Cancel", and no
number of Tab or Shift+Tab presses ever stops on "Upload File". The
Native XML Plugin's "Import" tab has the same box and the same fault:
Tab goes straight to "Import".

Without a mouse the file picker cannot be opened, and dropping a file
needs a mouse too. So an author cannot upload a revision, a reviewer
cannot attach a file to a review, and an editor cannot upload a
production-ready file or a galley's file. On a preprint server, neither
an author making a new submission nor a moderator can add the preprint's
file. Imports cannot be started either. In a press's series window, Tab
passes over the cover image's "Upload File" in the same way.

New submissions to a journal or a press are not affected: the submission
form's "Add File" can be reached and opens the file picker from the
keyboard.

## Impact

- **Lost.** No data. The upload cannot be made, and nothing on screen
  says why.
- **Who.** Authors, reviewers, editors and managers who cannot use a
  mouse, on every install. It hits every workflow upload (revisions,
  review and copyedited files, production-ready files, galleys), a
  reviewer's file, a new preprint's file and imports. The same upload box
  serves a few smaller forms: a series or issue cover, an issue galley, a
  plugin, the Publisher Library and the profile image.
- **Way round.** None from the keyboard for workflow uploads, reviews,
  preprints and imports. Someone with a mouse has to do the upload, and
  an author or reviewer outside the journal usually has no one to ask. In
  the series window, Enter in a text box such as "Prefix" happens to open
  the cover's file picker, but nothing on screen says so.

High: core steps of submitting, reviewing and publishing cannot be done
by keyboard-only users, and those steps have no way round. It is not
critical because people who use a mouse are not affected.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`.
- For the series cover, any small PNG picture, for example `cover.png`.

Editor, a workflow upload (OJS, OMP, OPS):

1. Sign in as `dbarnes`.
2. Open the submission's workflow and its upload window:
   - OJS: submission 5, "Genetic transformation of forest trees". It
     opens on Production. Under "Production Ready Files", press "Upload".
   - OMP: submission 4, "How Canadians Communicate: Contexts of Canadian
     Popular Culture". It opens on Production. Under "Production Ready
     Files", press "Upload".
   - OPS: submission 1, "The influence of lactation on the quantity and
     quality of cashmere production". Choose Publication › "Galleys",
     press "Add galley", type "u63ir14" as the label and press "Save".
3. The window "Upload a Production Ready File" opens (OPS: "Upload a
   File Ready for Publication"). Choose "Article Text" under "Article
   Component". In OMP choose "Appendix" under "Submission Component";
   in OPS choose "Preprint Text" under "Preprint Component".
4. Press Tab, and keep pressing it. Then press Shift+Tab back to the
   window's top.

Author, a revision (OJS):

1. Sign in as `lkumiega`.
2. Open submission 13, "Hydrologic Connectivity in the Edwards Aquifer
   between San Marcos Springs and Barton Springs during 2009 Drought
   Conditions". It opens on Review, Round 1, with revisions requested.
3. Press "Upload revisions". In the window "Upload Review File", choose
   "Article Text" under "Article Component".
4. Press Tab, and keep pressing it. Then press Shift+Tab.

Reviewer, a file for a review (OJS, OMP):

1. Sign in as `jjanssen`. Open the review of submission 12, "Sodium
   butyrate improves growth performance of weaned piglets during the
   first period after weaning" (OMP: submission 17, "Open Development:
   Networked Innovations in International Development").
2. Press "Accept Review, Continue to Step #2", then "Continue to
   Step #3".
3. Under "Reviewer Files", press "Upload File". The upload window opens;
   it has no component list.
4. Press Tab, and keep pressing it. Then press Shift+Tab.

Author, a new submission (OPS; OJS and OMP for comparison):

1. Sign in as `ccorino` (OMP: `aclark`).
2. Open "Make a Submission" (`/index.php/publicknowledge/en/submission`).
   Type the title "u63ir14 keyboard upload", choose the submission
   language "English", in OJS the section "Articles", tick the
   requirement boxes and press "Begin Submission". [3.5: the form opens
   on "Details"; press "Continue" to reach "Upload Files".]
3. On "Upload Files", press Tab until it stops on "Add File", then Enter.
   In OJS and OMP the file picker opens, and the comparison ends here.
4. OPS: type "u63ir14" as the label and press "Save". In the window
   "Upload a File Ready for Publication", choose "Preprint Text" under
   "Preprint Component".
5. OPS: press Tab, and keep pressing it. Then press Shift+Tab.

Press manager, a series cover (OMP):

1. Sign in as `rvaca`. Open Settings › Press › "Series".
2. Open the arrow of "Library & Information Studies", which has no cover,
   and press "Edit".
3. Press Tab, and keep pressing it until the focus has been right round
   the window.
4. With the mouse, press "Upload File", choose `cover.png` and press
   "Save".
5. Press "Edit" on the same series again, and repeat step 3.

Native XML import (OJS, OMP, OPS):

1. Sign in as `dbarnes`.
2. Open Tools › Import/Export › "Native XML Plugin". The page opens on
   the "Import" tab.
3. Click the "Import" tab's name, so the focus sits on the tab strip.
4. Press Tab, and keep pressing it. Then press Shift+Tab.

**Expected:** after the component list (without one, the "1. Upload File"
tab; on the import tab, the tab strip; in the series window, the back
arrow at the top left), Tab stops on "Upload File". Enter there opens the
computer's file picker.

**Observed:** in the upload window, Tab goes from the component list to
"Cancel", then to the window's help link. Shift+Tab goes from "Cancel"
back to the component list, then to "1. Upload File" and "Close". The
reviewer's window does the same without the list. On the import tab, Tab
goes to "Import" and then off the page's content. Shift+Tab goes from
"Import" back to the tab. In the series window, Tab goes from the back
arrow straight to "Prefix", or, when the series has a cover, to the
cover's "Delete" and then to "Prefix". The focus never stops on "Upload
File". The mouse, in step 4 of the series cover, opens the file picker
and the picture goes up.

## Cause

The visible "Upload File" button and the hidden file input behind it
are both out of the tab order, set by two pieces of code that each
expect the other to take the focus.

pkp-lib's `templates/controllers/fileUploadContainer.tpl`, line 72,
gives the button `tabindex="-1"`:

```html
<button id="{$browseButton|escape}" class="pkp_uploader_button pkp_button" tabindex="-1">
```

The history has three steps, all in pkp-lib:

- August 2016: the fix for `pkp/pkp-lib#1411`
  ([8e2d327579](https://github.com/pkp/pkp-lib/commit/8e2d327579369f2e2b59ab72a3470872c7f00f0f),
  `pkp/pkp-lib#1689`) made the button work from the keyboard.
  `UploaderHandler.js` passed the button's clicks on to plupload's hidden
  `<input type="file">`.
- November 2016:
  [1dbcd963fb](https://github.com/pkp/pkp-lib/commit/1dbcd963fb7c01276ba7a64da2c14b5ab97438e6)
  (`pkp/pkp-lib#2014`, Nate Wright) removed that forwarding, because on
  Windows it opened the file picker twice (`pkp/pkp-lib#1740`). It took
  the button out of the tab order. Keyboard users were to reach
  plupload's hidden input instead, and the button was given a focus style
  for when that input has the focus. In plupload 2.1.9 the input had no
  `tabindex`, so Tab reached it.
- October 2018: 3342372300 moved pkp-lib to plupload 2.3.6, first
  released in 3.1.2. This is what broke it. From 2.3.4 on, moxie's HTML5
  `FileInput.init()` takes the hidden input out of the tab order in every
  current browser and expects the button to take the focus:

```js
// it shouldn't be possible to tab into the hidden element
(I.can('summon_file_dialog') ? input : browseButton).setAttribute('tabindex', -1);
```

Where the box appears, each through the same template line:

- The upload wizard (`wizard.fileUpload.FileUploadWizardHandler`,
  `wizard/fileUpload/form/fileUploadForm.tpl` line 187). On `main` and
  3.5 these open it:
  - ui-library's `FileManager` through `fileUpload()`: submission files,
    revisions, production-ready files and, on `main` only, the reviewer's
    files in the editor's view of a review. On screen: production-ready
    files (OJS, OMP) and an author's revision (OJS).
  - `FileManager` through `fileSelectUpload()`: files for review,
    copyedited files and final drafts. It opens a list to select from,
    whose own upload link (`AddFileLinkAction`) opens the wizard (code).
  - `GalleyManager` (`galleyChangeFile()`): a galley's file. On screen: a
    new galley (OPS).
  - `AddFileLinkAction` in the older grids: a reviewer's own files
    (`ReviewerReviewAttachmentsGridHandler`, on screen in OJS and OMP),
    a publication format's files in OMP
    (`PublicationFormatGridCellProvider`, code) and a file's dependent
    files (`DependentFilesGridHandler`, code).
  - OPS's submission form: its "Upload Files" step is the galleys grid
    (`templates/submission/galleys.tpl`, `PreprintGalleyGridHandler`).
    On screen.
  - On 3.4 and 3.3 every file list is such a grid (code).
- The Native XML Plugin's "Import" tab (OJS, OMP, OPS) and the Users XML
  Plugin's "Import Users" tab (OJS, OMP): on screen.
- OMP's series cover image (`seriesForm.tpl` line 41), in "Add Series"
  and "Edit": on screen.
- Read in the code, not driven:
  - Website › Plugins, "Upload A New Plugin" (`uploadPluginForm.tpl`).
  - The user profile's "Public" tab, profile image
    (`publicProfileForm.tpl`).
  - Publisher Library and submission documents
    (`library/form/newFileForm.tpl`, `editFileForm.tpl`,
    `submissionDocuments/form/newFileForm.tpl`).
  - OJS's issue cover image and issue galley (`issueForm.tpl`,
    `issueGalleyForm.tpl`).
  - On 3.5, 3.4 and 3.3, a category's cover image (`categoryForm.tpl`);
    `main` has a new category form without this box.
- Not affected: the file list of OJS's and OMP's submission form and the
  upload fields of the Vue forms (ui-library `SubmissionFilesListPanel`,
  `FieldUpload`). They are different components, and each keeps its
  button in the tab order. 3.4 and 3.3 have the same file list (code).

## Proposed fix

Two changes in pkp-lib that go in together
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upload-file-out-of-keyboard-reach/fix.diff)).

First, remove `tabindex="-1"` from the button in
`templates/controllers/fileUploadContainer.tpl`:

```diff
-		<button id="{$browseButton|escape}" class="pkp_uploader_button pkp_button" tabindex="-1">
+		<button id="{$browseButton|escape}" class="pkp_uploader_button pkp_button">
```

Second, really hide the box in the upload wizard until a component or a
file to revise is chosen, in
`js/controllers/wizard/fileUpload/form/FileUploadFormHandler.js`:

```diff
 			hideUploader_ = function() {
-		this.$uploader_.addClass('pkp_screen_reader');
+		this.$uploader_.hide();
 	};
...
 			showUploader_ = function() {
-		this.$uploader_.removeClass('pkp_screen_reader');
+		this.$uploader_.show();
```

The second change is the fix of another report,
[U36-A9](https://github.com/pkp/e2e/blob/main/docs/issues/U36-A9-upload-window-hidden-box-read-by-screen-reader.md):
the class only moves the box off screen, so a screen reader still reads
it. If that fix is already in, only the first change is left to make.
The first must not go in alone. Tried alone, Tab from the empty component
list stopped on the off-screen "Upload File", with nothing on screen to
show where the focus was. Enter opened the file picker, and the chosen
file was refused with "Missing or invalid component!".

With the button in the tab order, Enter or Space on it sends the click
moxie already listens for. moxie opens the picker, and
`UploaderHandler`'s own handler returns `false`, so the form is not
submitted. ui-library's `FieldUpload` also keeps its "Upload File" button
in the tab order.

Both changes were tried together on `main`, all three apps:

- In every window and tab of the Steps, Tab stops on "Upload File" and
  Enter opens one file picker. The chosen file shows with "Change File".
  The next Tab goes to "Continue" in the upload window, "Import" on the
  tab and "Prefix" in the series window.
- With no component chosen, Tab goes from the list to "Cancel", as today.
- A mouse click still opens one picker and does not submit the form.

**Alternatives:**

- Patch moxie so its hidden input stays tabbable. That edits a vendored
  library, which `pkp/pkp-lib#6888` moved away from. It also gives the
  focus to an unlabelled input.
- Bring back the click forwarding of `pkp/pkp-lib#1411`'s fix. That is
  what opened the picker twice on Windows (`pkp/pkp-lib#1740`).
- Move these forms to ui-library's upload components. That is right in
  the long run, and far larger than this fault needs.

**What goes with it:**

- The focused button shows what every older button (`.pkp_button`) shows:
  its thin border turns from grey to blue, with no outline.
- `UploaderHandler.js`'s focus style for the hidden input can stay. It
  still serves a browser where plupload makes the input the target.
- Not fixed here: in a form with a one-line text box, Enter in that box
  opens the file picker instead of saving. The browser presses the form's
  first submit button, and that is "Upload File", which has no `type`.
  This is a fault of its own, seen in the series window. Adding
  `type="button"` would stop it, but was not tried.
- No stored data, API or plugin hook is touched.
- The changed lines are the same on 3.5, 3.4 and 3.3, so the change
  applies there.
- Guard: an e2e test that in the workflow's upload window Tab passes from
  the empty component list to "Cancel", and once a component is chosen
  stops on "Upload File", where Enter opens the file picker.

Small: three lines in two pkp-lib files, and a test.

## Evidence

- Kept script, run on an install loaded from PKP's default test dataset
  (PostgreSQL), in Chromium:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upload-file-out-of-keyboard-reach/walk.js),
  with helpers in
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upload-file-out-of-keyboard-reach/lib.js)
  and
  [the import page's shared helpers](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/unknown-section-import-broken-submission/lib.js).
  Run with
  `PROBE_FEATURE=issues PROBE_AGENT=walk node bin/probe.js all shared/playwright/checks/issues/upload-file-out-of-keyboard-reach/walk.js`
  (`WALK_GROUPS=import,editor,author,wizard,series,reviewer,unchosen`
  picks groups; `PKP_E2E_LINE=stable-3_5_0` in front for 3.5).
  - It records each Tab and Shift+Tab stop, and the `tabindex` of the
    button and of plupload's input.
  - A Playwright `filechooser` listener stands in for the operating
    system's file picker.
  - The "wizard" group is a new submission. On OJS (`ccorino`) and OMP
    (`aclark`) it is the control: the 12th Tab on "Upload Files" reaches
    "Add File", and Enter opens one picker, on `main` and 3.5. On OPS
    (`ccorino`) "Add File" is reached the same way and leads to the
    upload window with the fault.
  - The "series" group also walks "Add Series" (the same as a series
    without a cover) and presses Enter in "Prefix": one picker opens and
    the chosen picture goes up, on `main` and 3.5.
- The fix, tried 2026-12-30 on the `main` tips below:
  `node bin/try-fix.js apply shared/playwright/checks/issues/upload-file-out-of-keyboard-reach/fix.diff ojs omp ops`,
  then walk.js (all groups) and
  [neighbour.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upload-file-out-of-keyboard-reach/neighbour.js)
  (a mouse click on the import tab and in the series window, Tab on the
  Users XML Plugin's tab), then `revert`.
  - The template's change alone was tried the same way with walk.js's
    "unchosen" group (the editor's upload window, no component chosen).
  - U36-A9's own
    [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upload-window-hidden-box-read-by-screen-reader/walk.js)
    was run with both changes in: the box is gone from the accessibility
    tree until a component is chosen, then the upload and "Continue"
    work.
- Introduced:
  - `git blame` on the template's line 72 gives 1dbcd963fb, authored
    2016-10-11 and merged 2016-11-22. Its diff also removes the click
    forwarding that 8e2d327579 (2016-08-08) added.
  - pkp-lib's `composer.lock` moved `moxiecode/plupload` from v2.1.9 to
    v2.3.6 in 3342372300, a direct commit with no PR. The tag
    `ojs-3_1_1-4` has v2.1.9; `3_1_2-0` (2019-02-28) is the first with
    v2.3.6.
  - moxie's `js/moxie.js`, read on raw.githubusercontent.com: v2.1.9,
    v2.2.0, v2.2.1 and v2.3.0 to v2.3.3 set no `tabindex`. v2.3.4 and
    v2.3.6 to v2.3.9 carry the line quoted in the Cause (there is no
    v2.3.5 tag).
  - That plupload 2.1.9 left the input reachable is read from the code,
    not walked: no install of 3.1.1 or older was driven.
- Code reads:
  - 3.5, at the lib/pkp tip below: template line 72 the same, plupload
    v2.3.9 with the moxie line, ui-library's `FileManager` and
    `GalleyManager` opening the wizard, `FileUploadFormHandler.js` the
    same two lines.
  - 3.4 and 3.3, with `git show origin/stable-3_4_0:` and
    `origin/stable-3_3_0:` in `lib/pkp`: template line 72 the same,
    `composer.lock` plupload v2.3.9 and v2.3.7 (both with the moxie
    line), `BaseAddFileLinkAction` opening the wizard, and
    `FileUploadFormHandler.js` the same two lines.
  - With `git show upstream/stable-3_4_0:` and `upstream/stable-3_3_0:`
    in each app: `plugins/importexport/native/templates/index.tpl` and
    OMP's `seriesForm.tpl` include the template; OPS's submission form
    loads the galleys grid; OPS 3.3 ships no Native XML Plugin.
- Tips:
  - `main`: OJS 8d2302c8f6, OMP b02d83db0, OPS e3793c3433 (lib/pkp
    df3295ba5e).
  - 3.5: OJS 1838d13871, OMP 079b6c4f8, OPS 807f78b9f5 (lib/pkp
    8b5600c3fc).
  - 3.4: OJS de05379a4d, OMP 6647ac79c, OPS 41b29a3db3 (lib/pkp
    9291a7c93e).
  - 3.3: OJS 6cf2a862e6, OMP a7c77286c, OPS 7d64ebd691 (lib/pkp
    5dcf8d6e51).
  - Dataset: pkp/datasets c2e54fb (2026-12-29).
- Walked: every group of the Steps on `main` and on 3.5, each app that has
  the screen, with the same result. Only the keyboard (Tab, Shift+Tab, Enter) and the
  mouse click were walked. No screen reader was tried, and no browser
  other than Chromium. While a file goes up the styles hide the button,
  so where another browser puts the focus then is not known.
- Not driven: the code-only screens listed under the Cause, and Enter in
  the text boxes of those forms.
