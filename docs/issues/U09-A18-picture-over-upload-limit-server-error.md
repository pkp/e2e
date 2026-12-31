# Uploading a picture larger than the server's file limit shows "Path cannot be empty", not the limit

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** `pkp/pkp-lib#5237` for `pkp/pkp-lib#4890` · [a09aa46d19](https://github.com/pkp/pkp-lib/commit/a09aa46d196539078b29ae8426a1384d86147d2a) · 2019-10-31 · Nate Wright (NateWr)
- **Upstream** none found (2026-12-31)
- **Tracked in** spec U09 [A18](https://github.com/pkp/e2e/blob/main/docs/specs/U09-custom-pages-and-blocks.md#a18); pictures over the request limit (8 MB by default) are [U09-A18-picture-over-request-limit-server-error](https://github.com/pkp/e2e/blob/main/docs/issues/U09-A18-picture-over-request-limit-server-error.md)
- **Checked** 2026-12-31, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

Update 2026-11-02: walked again on `main` and `stable-3_5_0`, on PHP
8.3; the walks of 2026-10-01 ran on PHP 8.4, which the walking machine
no longer has. The title and Observed now quote the PHP 8.3 wording of
the PNG's alert, and Observed gives the PHP 8.4 one beside it. The
Summary no longer has the server fail for the WEBP picture, which is
refused with status 400.

Update 2026-12-31: walked again on `main` and `stable-3_5_0`, with the
same result; the same picture was also tried as the journal's logo and
as a media file.

## Summary

A manager uploads a picture through "Insert/edit image" in a formatted
text box. When a PNG, JPEG or GIF picture is larger than the server's
limit for one uploaded file, the application fails on the server. The
alert over the text editor's "Insert/Edit Image" window then shows
PHP's own error text, "Path cannot be empty". A WEBP picture over the
limit is refused without a server error, with "One or more files could
not be uploaded."

The manager expects to be told the limit, as when the same picture is
chosen as the journal's logo: "File is too big (2.99MiB). Max filesize:
2MiB.". Neither alert of the picture window says the picture is too
large, so the manager cannot tell that a smaller copy would go in. In
the custom page window, which has a "Path" box of its own for the page's
address, "Path cannot be empty" reads as if that box had been left
empty.

The limit is a setting of the server's PHP, 2 MB by default, which is
less than many phone photos. A server set to a higher limit shows the
same messages for every picture between that limit and its limit for
a whole upload request (8 MB by default).

## Impact

- **Lost**: no content. The picture is neither stored nor inserted.
- **Who**: users whose role has "Permit changes to Settings" on (by
  default Journal manager, Journal editor and Production editor; Press
  manager, Press editor and Production editor; Preprint Server
  manager), in every formatted text box with a picture button. On all
  three apps these are custom pages (a navigation menu item of the type
  "Custom Page"), custom blocks, announcements, and the masthead,
  privacy and appearance texts; on OJS and OMP also the information
  texts and static pages. Custom blocks and static pages are plugins,
  off by default.
- **Way round**: make the picture smaller than the limit and upload it
  again.

Medium: a settings task fails with a server error and a misleading
message, and its way round is one the manager has to guess.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`. The steps are the same in OJS,
  OMP and OPS, and on `stable-3_5_0`.
- The web server's PHP at PHP's default upload limits:
  `upload_max_filesize = 2M` and `post_max_size = 8M`, the values
  `php.ini-production` and `php.ini-development` ship. On a development
  install whose php.ini raises them, serve the app with
  `php -d upload_max_filesize=2M -d post_max_size=8M -S …`, or set the
  two lines in php.ini.
- Two pictures larger than 2 MB and smaller than 8 MB: a PNG (the walk
  used one of 3 MB) and a WEBP (4 MB).

Steps:

1. Sign in as `rvaca` (password `rvacarvaca`), the journal manager
   (press manager, preprint server manager).
2. Open Settings › Website › "Setup" › "Navigation".
3. Under "Navigation Menu Items", press "Add item".
4. In "Navigation Menu Type", choose "Custom Page".
5. In the bar of the "Content" box, press "Insert/edit image". The
   window "Insert/Edit Image" opens.
6. On its "Upload" tab, press "Browse for an image" and choose the PNG.
7. Read the alert that opens over the window, and press "OK".
8. Press "Browse for an image" again, choose the WEBP, and read the
   alert.

**Expected**: both times the alert reads "Files larger than 2MB can not
be uploaded.", the message this upload has for the case, and nothing is
inserted.

**Observed**: for the PNG the alert reads "Path cannot be empty". The
upload answers 500:

```
POST /index.php/publicknowledge/api/v1/_uploadPublicFile
→ 500 {"error":"Path cannot be empty"}
```

The server log reads:

```
production.ERROR: Path cannot be empty {"exception":"[object] (ValueError(code: 0): Path cannot be empty at …/lib/pkp/api/v1/_uploadPublicFile/PKPUploadPublicFileController.php:185)
```

On `stable-3_5_0` the log line is PHP's own form of the same exception:

```
ValueError: Path cannot be empty in …/lib/pkp/api/v1/_uploadPublicFile/PKPUploadPublicFileController.php:185
```

That is the wording of PHP 8.0 to 8.3. On PHP 8.4 the alert, the answer
and the log read "Path must not be empty" instead (walked 2026-10-01).

For the WEBP the alert reads "One or more files could not be uploaded."
The upload answers 400
`{"error":"One or more files could not be uploaded."}`, and the server
logs no error.

A 1 KB PNG goes in as usual, and a text file named ".png" gets "The
image you uploaded is not valid.". The PNG chosen as "Logo" on
"Appearance" › "Setup" is refused before it is sent, with "File is too
big (2.99MiB). Max filesize: 2MiB.", the upload library's own English
text (PKP passes its translated one as `dropzoneDictFileTooBig`, a key
Dropzone does not read); chosen in "Upload Media File" on a
publication's "Media" page (`main`), it gets "Files larger than 2MB can
not be uploaded." (400).

## Cause

When a file is larger than `upload_max_filesize`, PHP still lists it in
`$_FILES`, with `error` set to `UPLOAD_ERR_INI_SIZE`, an empty
`tmp_name` and a `size` of 0. `PKPUploadPublicFileController::uploadFile()`
(pkp-lib `api/v1/_uploadPublicFile/PKPUploadPublicFileController.php`)
never reads that `error` before it uses the file.

The space check adds the `size` of 0 and passes (line 150). For a
`gif`, `jpg` or `png` name the method then calls
`getimagesize($_FILES['file']['tmp_name'])` with the empty name (line
185). Since PHP 8.0 that throws a `ValueError`, which the API answers
with status 500 and the exception's message.

A `webp` name skips that check, so `FileManager::uploadFile()` runs and
fails. The error lookup after it, meant to answer
`api.files.400.fileSize`, asks `uploadError($filename)` and
`getUploadErrorCode($filename)` with the cleaned file name
(`photo.webp`) instead of the form field `file` (line 203).
`$_FILES['photo.webp']` does not exist, so the lookup finds no error
and the generic `api.files.400.uploadFailed` answers.

So the upload's error code is never checked before its temporary file
is used. Before PHP 8.0, `getimagesize('')` returned false, so a PNG
answered "The image you uploaded is not valid."; the size message was
never reachable.

Reach:

- Every formatted text box with a picture button uploads here: the
  legacy forms' boxes through `SiteHandler.js` (a custom page walked;
  custom blocks and static pages read in the code), and the Vue forms'
  `FieldRichTextarea` (`PKPMastheadForm`, `PKPInformationForm`,
  `PKPPrivacyForm`, `PKPAppearanceSetupForm`,
  `PKPAppearanceAdvancedForm`, `PKPAnnouncementForm`; read in the
  code).
- A picture pasted or dropped into a box goes to the same endpoint. The
  notice over the box then reads "Failed to upload image: Path cannot be
  empty", and the picture stays in the text, embedded, which is
  [U09-A17-refused-pasted-picture-kept-embedded](https://github.com/pkp/e2e/blob/main/docs/issues/U09-A17-refused-pasted-picture-kept-embedded.md)
  (driven on `main`, 2026-12-30).
- The site's own boxes (Administration) upload to the site's address of
  the same endpoint (read in the code).
- PNG and WEBP walked; JPEG and GIF take the PNG's branch (read in the
  code).

## Proposed fix

Check the upload's error code right after the check that a file was
sent, with the helper the base controller already has, as
`PKPSubmissionFileController::add()` and `edit()` and
`PKPJatsController::add()` do
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/picture-over-upload-limit-server-error/fix.diff)):

```diff
+        // A file over upload_max_filesize arrives with an error code and no temporary file
+        if ($_FILES['file']['error'] !== UPLOAD_ERR_OK) {
+            return $this->getUploadErrorResponse($_FILES['file']['error']);
+        }
```

Then drop the error lookup after `uploadFile()`: it can no longer meet
an upload error, and it asked with the wrong key. Its fallback,
`api.files.400.uploadFailed`, stays. `getUploadErrorResponse()`
answers `UPLOAD_ERR_INI_SIZE` and `UPLOAD_ERR_FORM_SIZE` with "Files
larger than {maxSize} can not be uploaded." (400), and the other codes
with the same messages the removed switch held.

Tried on `main` on the three apps: with the fix, the PNG and the WEBP
both get "Files larger than 2MB can not be uploaded." (400), with no
server error. A 1 KB PNG is still stored, and a text file named ".png"
still gets "The image you uploaded is not valid.".

**Alternatives**

- Correct only the key in the existing lookup (`'file'` for
  `$filename`). The WEBP would get the size message, but a PNG, JPEG or
  GIF would still reach `getimagesize('')` first and fail.
- Guard `getimagesize()` alone. That removes the server error but still
  answers with the wrong message.

**What goes with it**

- The same mistake elsewhere: none. `PKPSubmissionFileController` and
  `PKPJatsController` check `$_FILES['file']['error']` first, and
  `PKPTemporaryFilesController::uploadFile()` asks for the error with
  the right field name after a failed move.
- Order: the new check runs before the `API::uploadPublicFile::permissions`
  hook, as the sibling controllers check before their own work. A user
  a plugin refuses gets the size message rather than 403 when the file
  is over the limit, and 403 as before for any other file; nothing is
  stored either way. Moving the check below the hook works as well.
- What it touches: the endpoint answers this case with 400 and the size
  message instead of 500 or the generic message. Nothing else it
  answers changes, and nothing stored needs repair.
- Backport: `stable-3_5_0` has the same file and lines; the diff
  applies as written (not tried there). On 3.4
  (`PKPUploadPublicFileHandler.php`) and 3.3
  (`PKPUploadPublicFileHandler.inc.php`) the same code sits in Slim
  handlers, where `getUploadErrorResponse()` is a private method of
  `PKPSubmissionFileHandler` and cannot be called. The backport moves
  the handler's own error switch to the top of `uploadFile()`, keyed on
  `'file'`, answering with `$response->withStatus(400)->withJsonError(…)`
  as it does now.
- Guard: the e2e scenario for spec U09's A18 (a **Planned** item),
  which uploads a picture over the limit to a server at PHP's default
  limits. A pkp-lib unit test is not proposed: pkp-lib has no test of
  an API controller to follow (`tests/classes/core/APIRouterTest.php`
  tests the router only), and one would first need a way to fake the
  request, the user and the user's roles in the context.

Small: one check in one pkp-lib file, guarded by an e2e scenario.

## Evidence

- The kept script walks the Steps:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/picture-over-upload-limit-server-error/walk.js),
  with its helpers in `lib.js` beside it; the control (a 1 KB PNG and a
  text file named ".png") is in the same script, walked with the fix in
  and out, as are the "Logo" and "Media" uploads (without the fix). On
  an install freshly loaded from the default dataset, from
  a pkp-e2e checkout:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/picture-over-upload-limit-server-error/walk.js`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. The fix:
  `node bin/try-fix.js apply shared/playwright/checks/issues/picture-over-upload-limit-server-error/fix.diff ojs omp ops`.
- The script serves the same install through a second `php -S` with
  `-d upload_max_filesize=2M -d post_max_size=8M`
  (`startDefaultLimitsServer()` in `lib.js`), whatever the machine's
  php.ini says.
- Walked on OJS, OMP and OPS, `main` and `stable-3_5_0`, on PostgreSQL:
  2026-10-01 on PHP 8.4.11, with the fix trial (pkp/datasets c657990),
  2026-11-02 on PHP 8.3.36, and 2026-12-31 on PHP 8.3.38 (pkp/datasets
  bb3985ed), with a PNG of 3063 KB and a WEBP of 4102 KB. PHP 7 not run.
  The fault does not touch the database.
- "Media" is on `main` only; what other uploads say was not driven.
- The wording per PHP version (Observed) is set in php-src:
  `getimagesize()` opens its argument through `php_stream_open_wrapper()`
  (`ext/standard/image.c`), and `_php_stream_open_wrapper_ex()`
  (`main/streams/streams.c`) raises the `ValueError`, with the PHP-8.0
  to PHP-8.3 text on those branches and the PHP-8.4 text there.
- The fix trial (2026-10-01) stands for today's tips: the controller
  has no commit since on `main` (`git log` of
  `api/v1/_uploadPublicFile/`; `FileManager.php`'s two later commits
  there,
  `pkp/pkp-lib#13512` and `pkp/pkp-lib#13561`, touch neither
  `uploadFile()`, `uploadError()` nor `getUploadErrorCode()`), the file
  is byte-identical in the six checkouts of `main` and
  `stable-3_5_0`, and `fix.diff` applies to them as written
  (`git apply --check`). Not tried again.
- Code reads (again 2026-12-31, at the tips below). `main` and 3.5:
  `PKPUploadPublicFileController.php` lines
  108–112, 150, 185 and 203–204, the same in each app's lib/pkp. 3.4
  (`origin/stable-3_4_0`, `PKPUploadPublicFileHandler.php` lines 140,
  171 and 185–186) and 3.3 (`origin/stable-3_3_0`,
  `PKPUploadPublicFileHandler.inc.php` lines 116, 148 and 162–163): the
  same code. 3.4 runs on PHP 8.1 and 8.2, so its PNG case fails as on
  `main`; 3.3 does too on PHP 8, and on PHP 7 answers "The image you
  uploaded is not valid.". Each app mounts the endpoint on all four
  branches.
- Introduced: `git blame` on lines 185 and 203 gives e3f570bc37
  (`pkp/pkp-lib#5678`, PSR-12 formatting only); blame at its parent
  gives a09aa46d19 for both lines.
- Upstream search (pkp/pkp-lib, pkp/ojs, pkp/ui-library; 2026-10-01,
  2026-11-02; pkp/pkp-lib again 2026-12-31): "Path cannot be empty",
  "Path must not be empty",
  "upload_max_filesize", "One or more files could not be uploaded",
  "uploadPublicFile", `PKPUploadPublicFileController`,
  `getUploadErrorCode`. Read and not the same fault:
  `pkp/pkp-lib#12745`, `pkp/pkp-lib#10718`, `pkp/pkp-lib#10578`, and
  `pkp/pkp-lib#12144`, `pkp/pkp-lib#10244`, `pkp/pkp-lib#13040` (the
  same PHP error from other code).
- Tips (2026-12-31): `main` OJS 8de502dab7, OMP 767166696 and OPS
  824447c283, each with lib/pkp df3295ba5e. `stable-3_5_0` OJS
  1838d13871, OMP 079b6c4f8 and OPS 807f78b9f5, each with lib/pkp
  8b5600c3fc. `stable-3_4_0` lib/pkp 9291a7c93e (OJS de05379a4d, OMP
  6647ac79c, OPS 41b29a3db3); `stable-3_3_0` lib/pkp 5dcf8d6e51 (OJS
  6cf2a862e6, OMP a7c77286c, OPS 7d64ebd691). The fix was tried at
  the 2026-10-01 tips: OJS `main` 68615b5a32 with lib/pkp 25562b0e1a;
  OMP 3b0ecf794 and OPS c8af945bb7 with lib/pkp 3dc90c81a6.
