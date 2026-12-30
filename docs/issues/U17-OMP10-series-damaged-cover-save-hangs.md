# A damaged PNG or a renamed WebP as a series or category cover fails "Save" halfway and can delete the old cover

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS (series: OMP only)
  - 3.5: OJS, OMP, OPS (series: OMP only)
  - 3.4: OJS, OMP, OPS (code; series: OMP only)
  - 3.3: OJS, OMP, OPS (code; series: OMP only)
- **Introduced** not traced to a PR; present since [ce508930ea](https://github.com/pkp/omp/commit/ce508930ea632eb329e8fd56ba7ac28eb537f422) · 2012-07-16 · Jason Nugent (jnugent), which gave series and categories their uploaded cover (the WebP case since [29118cac0d](https://github.com/pkp/pkp-lib/commit/29118cac0de25908c28b358b4f4f81ac7964555d) · 2021-11-25 · Nate Wright (NateWr), for `pkp/pkp-lib#7400`)
- **Upstream** none found (2026-12-30)
- **Tracked in** spec U17 [OMP10](https://github.com/pkp/e2e/blob/main/docs/specs/U17-sections.md#omp10) · spec U16 [A24](https://github.com/pkp/e2e/blob/main/docs/specs/U16-categories.md#a24)
- **Checked** 2026-12-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

Update 2026-12-30: the report now also covers "Add Series" and a WebP
picture saved under a .png or .jpg name, and the fix refuses that file
too. A failed save of a series also drops the changes to its editor and
category ticks.

## Summary

A press manager gives a series, new or existing, a "Cover Image" the app
cannot read: a PNG damaged inside, for example by a download that stopped
partway, or a sound WebP picture whose name ends in .png or .jpg. It
uploads like any picture, but "Save" fails on the server and the window
does not say so: it stays open with "Save" greyed out and a spinner until
the manager presses "Cancel".

By then half the save is stored. An existing series has lost the files of
its old cover for good, and its window and public page show a broken
picture until a new cover is saved. A new series is made without its
cover, but the table lists it only after a reload, and a second try is
refused because the path is taken. The window's other changes are stored,
except those to the ticks under "Editorial Assignments" and "Categories",
which stay as they were.

Categories, on journals, presses and preprint servers, differ by version.
On `main` a WebP is refused with a clear message, and a damaged PNG gets
"An unexpected error has occurred. Please reload the page and try
again.": an existing category keeps its cover, and a new one is made
without it. On 3.5 and older either file hangs the window as for a
series: an existing category loses its cover's files, and a new one is
made without a cover. In each of these failed saves the category's other
changes are stored, and a second try at a new category is refused because
the path is taken.

## Impact

- **Lost**: the old cover, unless the press or journal has its own copy;
  nobody is told.
- **Who**: managers on any install who choose such a file under Settings ›
  Press › "Series" or Settings › Journal / Press / Server › "Categories".
- **Way round**: reload, "Edit" the series or category and save a cover in
  a format the window takes; for a series, change the editor and category
  ticks again. To clear a series' broken picture without a new cover,
  use its "Delete" link (`main` and 3.5): it works, although its message
  says it failed
  ([a report of its own](https://github.com/pkp/e2e/blob/main/docs/issues/U17-OMP11-series-cover-delete-raw-code.md)).

Medium: it takes a damaged PNG or a WebP under another format's name,
ordinary PNG and JPG covers save normally, and saving a new cover repairs
the page. It would be high if WebP pictures named .png or .jpg proved
common among covers, since the old cover is lost without a word.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OMP `main` (press `publicknowledge`; its
  series "Library & Information Studies", path `lis`, has no cover).
  For the categories, any of the three apps' datasets ("Applied Science";
  on OPS 3.5, whose dataset has other categories, "History").
- PHP with production settings (`zend.assertions` off). On a
  development install (`zend.assertions = 1`) step 6 fails earlier,
  at the `assert()`, and logs `AssertionError: assert($image)` at
  `SeriesForm.php:302` instead of the `TypeError` below; the window and
  what is stored are the same. The category steps on `main` log the same
  on either setting.
- Three pictures on the computer:
  - `cover.png`, any sound PNG.
  - `damaged.png`, a 2×3 PNG whose image-data checksum is wrong (any PNG
    with a byte changed inside its image data does the same):
    `echo iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAEElEQVR4nGP4z8AARAwoFABE0AX7pM/efwAAAABJRU5ErkJggg== | base64 -d > damaged.png`.
    A PNG photograph cut to half its length does the same (step 6 then
    logs `gd-png: fatal libpng error: Read Error: truncated data`):
    `head -c $(( $(stat -c%s photo.png) / 2 )) photo.png > damaged.png`
  - `photo.jpg`, a sound 2×3 WebP under a JPG name:
    `echo UklGRhwAAABXRUJQVlA4TA8AAAAvAYAAAAcQRY7+ByKi/wEA | base64 -d > photo.jpg`.

An existing series (OMP):

1. Sign in as `rvaca` (Press manager).
2. Open Settings › Press › "Series".
3. On "Library & Information Studies", open the row's arrow and press
   "Edit".
4. Type "Test first" in "Subtitle"; tick "Assign Minoti Inoue as Series
   editor" (David Buskins is already ticked) and, under "Categories",
   "Applied Science".
5. Under "Cover Image", press "Upload File" and choose `damaged.png`. The
   box shows the file's name and "Change File".
6. Press "Save".
7. Press "Cancel", reload the page and press "Edit" on "Library &
   Information Studies" again.
8. Under "Cover Image", "Upload File" `cover.png`, then "Save".
9. "Edit" again. "Current Image" shows the picture. Change "Subtitle" to
   "Test second", "Upload File" `damaged.png`, and press "Save".
10. Press "Cancel", reload, and "Edit" again; then open the series' page,
    `/index.php/publicknowledge/catalog/series/lis`.

The way round, after step 10:

11. "Edit" again, press "Delete" under the broken picture, then "OK" in
    the "Confirm" window. A browser alert comes up: dismiss it with its
    "OK". The "Confirm" window is still open: press its "Cancel", then
    "Cancel" the series window.
12. Reload, "Edit" again; then open the series' page again.

**Expected**: "Save" refuses the picture with the message the window
already has for a refused image, "An invalid image was uploaded.
Accepted formats are .png, .gif, or .jpg.", and stores nothing from that
save; the cover from step 8 stays. At steps 11 and 12 the broken picture
is gone, and the series has no cover.

**Observed**: at step 6 the window stays open with "Save" greyed out and
the spinner turning beside "Cancel", and no message anywhere. "Cancel"
closes it. The save's answer and the server log:

```
POST …/$$$call$$$/grid/settings/series/series-grid/update-series?seriesId=1  500  (empty body)

PHP Warning:  imagecreatefrompng(): gd-png: fatal libpng error: IDAT: CRC error
PHP Warning:  imagecreatefrompng(): "…/temp/png1hmABg" is not a valid PNG file in …/controllers/grid/settings/series/form/SeriesForm.php on line 294
PHP Fatal error:  Uncaught TypeError: imagecopyresampled(): Argument #2 ($src_image) must be of type GdImage, false given in …/controllers/grid/settings/series/form/SeriesForm.php:316
```

Reopened at step 7, "Subtitle" reads "Test first", the two boxes ticked
at step 4 are empty, David Buskins is still ticked, and there is no
"Current Image". At step 8 the window closes with "Your changes have been
saved." Step 9 gives the same hanging window and the same log. At
step 10 "Subtitle" reads "Test second", and "Current Image" and the
series' page show a broken picture: its address,
`catalog/thumbnail?type=series&id=1`, answers 200 with an empty body
where it answered the picture before step 9. At step 11 a browser
alert reads `##manager.categories.form.removeCoverImageFileNotFound##`
(3.5: "The cover image and thumbnail files could not be found. They may
have already been deleted. Try reloading the page.") and the window
keeps the broken picture; at step 12 the window offers only "Upload
File" and the series' page shows no picture.

A new series (OMP):

1. As `rvaca`, open Settings › Press › "Series" and press "Add Series".
2. Type "Test Series" in "Title" and "test-series" in "Path"; tick "Assign
   David Buskins as Series editor" and "Applied Science"; under "Cover
   Image", "Upload File" `damaged.png`. Press "Save".
3. Press "Cancel" and look at the table.
4. Press "Add Series" again, type the same "Title" and "Path", choose no
   picture, and press "Save".
5. Press "Cancel", reload the page and look at the table.
6. "Edit" "Test Series".
7. Under "Cover Image", "Upload File" `cover.png`, "Save", and "Edit" the
   series again.

**Expected**: at step 2 "Save" refuses the picture with the same message
and makes no series, so step 4 adds it.

**Observed**: step 2 gives the same hanging window, the same 500 (on
`update-series?seriesId=`) and the same log. At step 3 the table has no
new row. Step 4 is refused with "The series path already exists. Please
enter a unique path." At step 5 "Test Series" is in the table; at step
6 it has no cover and neither box is ticked. After step 7 "Current Image"
shows the picture.

A new path at step 4 is accepted instead, which leaves two series of the
same title.

With `cover.png` at step 2 the window closes, the row shows at once, and
the cover and both ticks are kept.

A WebP under another name (OMP):

1. As `rvaca`, open Settings › Press › "Series", "Edit" "Political
   Economy", "Upload File" `cover.png`, and press "Save".
2. "Edit" it again, "Upload File" `photo.jpg`, and press "Save".
3. Press "Cancel", reload, and "Edit" it again; then open
   `/index.php/publicknowledge/catalog/series/pe`.

**Expected**: at step 2 "Save" refuses the picture with the same message,
and the cover from step 1 stays.

**Observed**: step 2 gives the same hanging window and the same 500, and
the log's last line ends in "must be of type GdImage, null given". At
step 3 the window and the series' page show a broken picture. In "Add
Series" the file does what `damaged.png` does. Named `photo.webp`, it is
refused in the upload box with "File extension error."

A category (OJS, OMP, OPS):

1. As `rvaca`, open Settings › Journal (Press, Server) › "Categories" and
   press "Add Category" [3.5: the list's "Add Category" link opens the
   older form].
2. Type "Test Category" in "Name" and "test-category" in "Path"; under
   "Cover Image" choose `damaged.png`. Press "Save" [3.5: "OK"].
3. Reload the page.
4. "Edit" "Applied Science" [3.5: press its name], choose `cover.png`
   under "Cover Image", "Save".
5. "Edit" "Applied Science" again, choose `damaged.png`, "Save".
6. Reload and "Edit" "Applied Science".

**Expected**: the window refuses the picture under "Cover Image" and
stores nothing.

**Observed** on `main`: at step 2 the page shows "An unexpected error
has occurred. Please reload the page and try again." and the window stays
open:

```
POST …/api/v1/categories  500
{"error":"imagecopyresampled(): Argument #2 ($src_image) must be of type GdImage, false given"}
```

Pressing "Save" again is refused with "The category path already exists.
Please enter a unique path." After the reload "Test Category" is in the
list, without a cover. Step 5 gives the same 500; at step 6 the cover from
step 4 is still there. With `photo.jpg` both saves are refused with the
expected message, and nothing is stored.

**Observed** on 3.5, with `damaged.png` or `photo.jpg`: both saves answer
500 with an empty body and the window stays open without a message. The
new category is made without a cover, adding it again is refused with the
same path message, and at step 6 "Current Image" is a broken picture.

The same steps with `cover.png` save normally everywhere.

## Cause

OMP `SeriesForm::validate()`
(`controllers/grid/settings/series/form/SeriesForm.php`, lines 134–142)
accepts an uploaded cover when its type has a file extension in
`getImageExtension()` and `getimagesize()` returns a width and a height.
That lets through two kinds of file `execute()` cannot read:

- a PNG, JPG or GIF whose image data is damaged: `getimagesize()` reads
  only the file's header;
- a WebP: the uploader checks the name's ending only, the server stores
  the type it finds in the content, and `getImageExtension()` answers
  `.webp` for it.

`SeriesForm::execute()` then works in an order that cannot be undone. It
stores the series' fields first (`Repo::section()->edit()`, line 262, or
`add()` for a new series, line 264), deletes the old cover's two files
(`deleteByPath()`, lines 281–282), and only then decodes the picture to
build its small copy. `imagecreatefrompng()` (line 294) returns `false` on
the damaged data; the `switch` has no case for a WebP and leaves `null`.
Nothing checks either (the `assert($image)` at line 302 is compiled out
under production settings), and `imagecopyresampled()` (line 316) throws a
`TypeError`. The new files are never written and `setImage()` is never
reached, so the stored cover record still names the deleted files.

The categories (lines 356–362) and the editors (line 365, stored by lib/pkp
`PKPSectionForm::execute()`) come after the picture. Neither the removal of
the old ones nor the storing of the new ones is reached, so the series
keeps the editors and categories it had.

The window waits for ever because lib/pkp `AjaxFormHandler.submitForm()`
(`js/controllers/form/AjaxFormHandler.js`) greys out "Save" and posts the
form with `$.post()`, which here handles only a successful answer.

The table adds a row when a save answers `dataChanged`. The failed save
does not, so a new series stays out of the table until a reload. The
series is in the database all the same, so the form's path check
(`grid.series.pathExists`) refuses the second try.

Reach:

- **Categories on `main`** (walked on OJS, OMP and OPS): lib/pkp
  `Category\Repository::validate()` (`classes/category/Repository.php`,
  lines 240–248) checks the same way with `getimagesize()`.
  `CategoryCategoryController::saveCategory()` stores the category
  (lines 163–167) before `generateThumbnail()` decodes the picture with
  `imagecreatefrompng()` (line 284) and throws at `imagecopyresampled()`
  (line 297). `validate()` also checks the type against
  `Category::SUPPORTED_IMAGE_TYPES`, so a WebP is refused.
- **Why an existing category cover survives on `main`**: by accident.
  At line 183 the controller reads the old cover in
  `if ($temporaryFileId || (!$submittedImageData && $oldImageData = $category->getImage()))`.
  When a new file is sent, `||` short-circuits, `$oldImageData` is never
  set, and the old files are never removed. So a cover replaced by a
  picture of another type leaves the old files behind on disk. A fix for
  that leak would delete the old files before the decode, as the older
  forms do, unless the validator fix below has landed first.
- **Categories on 3.5, 3.4 and 3.3**: lib/pkp's older `CategoryForm`
  (`controllers/grid/settings/category/form/CategoryForm.php`) has the
  series form's code and order: neither check in `validate()`, then the
  category and its editors are stored, the old files are deleted and the
  decode throws, for a damaged PNG and a WebP alike. Walked on 3.5 in all
  three apps; code on 3.4 and 3.3.
- **A monograph's catalog cover** (OMP, code only, not driven): OMP
  `Publication\Repository::makeThumbnail()` decodes JPEG, PNG, GIF and
  WebP and passes the result to `imagecopyresampled()` unchecked. Its
  `if (!isset($cover))` guard does not fire for `false`. It runs after
  the publication is stored, from both `add()` (line 110) and `edit()`
  (line 308), and no image check runs before it.
- **The broken picture's "Delete"** (walked on `main` and 3.5): OMP
  `SeriesGridHandler::deleteImage()` clears the stored record
  (`setImage([])`, `Repo::section()->edit()`) before it deletes the
  files, and `ContextFileManager::deleteByPath()` returns false for the
  files `execute()` already deleted, so the handler answers its "files
  could not be found" refusal although the cover is gone. That message
  is a raw key on `main`, a fault of its own with its own fix
  ([report](https://github.com/pkp/e2e/blob/main/docs/issues/U17-OMP11-series-cover-delete-raw-code.md)).
- **Other picture uploads**: none. `imagecreatefrom*()` has no caller in
  pkp-lib, OJS, OMP or OPS besides those above
  (`ContextService` rebuilds stored covers' small copies, and does not
  read uploads).

## Proposed fix

In both validators, refuse a picture the save cannot read, next to the
`getimagesize()` check, so the form says what is wrong and nothing is
stored or deleted. That takes two checks: the type is one the save
decodes, as `Category\Repository::validate()` already asks on `main`, and
GD can decode the picture. The diff for an OMP checkout:
[fix-omp.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/series-damaged-cover-save-hangs/fix-omp.diff)
(for OJS and OPS, the lib/pkp half alone:
[fix-ojs.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/series-damaged-cover-save-hangs/fix-ojs.diff),
[fix-ops.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/series-damaged-cover-save-hangs/fix-ops.diff);
for 3.5,
[fix-omp-stable-3_5_0.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/series-damaged-cover-save-hangs/fix-omp-stable-3_5_0.diff),
whose lib/pkp half serves OJS and OPS).

```diff
--- a/controllers/grid/settings/series/form/SeriesForm.php
+++ b/controllers/grid/settings/series/form/SeriesForm.php
                 !($this->_imageExtension = $temporaryFileManager->getImageExtension($temporaryFile->getFileType())) ||
+                !in_array($this->_imageExtension, ['.jpg', '.png', '.gif']) || // the types execute() can read
                 !($this->_sizeArray = getimagesize($temporaryFile->getFilePath())) ||
-                $this->_sizeArray[0] <= 0 || $this->_sizeArray[1] <= 0
+                $this->_sizeArray[0] <= 0 || $this->_sizeArray[1] <= 0 ||
+                // getimagesize() reads only the header: check that the picture itself can be read before execute() stores anything
+                !@imagecreatefromstring(file_get_contents($temporaryFile->getFilePath()))
             ) {
                 $this->addError('temporaryFileId', __('form.invalidImage'));
-                return false;
             }
--- a/lib/pkp/classes/category/Repository.php
+++ b/lib/pkp/classes/category/Repository.php
-                    $sizeArray[1] <= 0
+                    $sizeArray[1] <= 0 ||
+                    // getimagesize() reads only the header: check that the picture itself can be read before the category is stored
+                    !@imagecreatefromstring(file_get_contents($temporaryFile->getFilePath()))
                 ) {
                     $validator->errors()->add('image', __('form.invalidImage'));
```

GD's `imagecreatefromstring()` returns `false` on damaged data, and the `@`
keeps a refused upload out of the error log. It also decodes WebP, which is
why the type check is needed beside it.

The series half also drops the early `return false`. That line skips
`parent::validate()`, which is where a legacy form raises its
form-error notice, so with the new checks alone the picture
would be refused with no message at all. The same early return makes
the series window drop an SVG cover silently, a related fault filed as
[pkp-e2e#484](https://github.com/pkp/e2e/issues/484);
whichever fix lands first removes it.

Tried on `main` and, with its own diff, on 3.5. The series window, "Edit"
and "Add Series", refuses `damaged.png` and the WebP with "An invalid image
was uploaded. Accepted formats are .png, .gif, or .jpg." as the page's
notice. The window stays open, the old cover stays, no series is made, and
choosing `cover.png` there and pressing "Save" saves it with its ticks. The
category window refuses both files with the same words, and nothing is
stored.

Sound PNG and JPEG covers on series, a series save with no file, and a PNG
on a category still save and show.

**Alternatives**:

- Check `imagecreatefrompng()`'s result in `execute()` and in
  `generateThumbnail()`: the series and category fields are stored by
  then, so the save would still be half done, and the older forms would
  still have deleted the old files.
- Reorder `execute()` to write the new files before deleting the old
  ones: it keeps the old cover, but the save still fails. It also
  protects against failures the validator cannot foresee (a full disk),
  so it is worth doing; the recommendation is a separate PR, to keep
  this fix small and easy to backport.
- Give `AjaxFormHandler.submitForm()` an answer for a server error: every
  legacy form that meets a 500 hangs this way, so it is worth a fix of its
  own. It is left alone here on purpose: the message would come after half
  the save is stored and the old cover deleted.
- Take WebP covers for real: the uploaders, `execute()` and the message
  that lists the formats would all change, which is a new feature.

**What goes with it**:

- The monograph's catalog cover is left out of this diff. Its guard
  belongs in OMP `Publication\Repository`, covers WebP as well, and
  must run before `add()` and `edit()` store the publication.
- Backport: the 3.5 diff changes `SeriesForm` as on `main` and gives the
  older lib/pkp `CategoryForm::validate()` the same two checks, without its
  early `return false`. 3.4 and 3.3 need the same (3.3 in `.inc.php` files,
  tab-indented).
- Test: the e2e scenario in spec U17 (a **Planned** item): a damaged PNG
  and a WebP named .jpg, as the cover of a new series, an existing series
  and a category, are refused with the message, and nothing changes.

Medium: two repositories, and a second form to change on the older
versions.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/series-damaged-cover-save-hangs/walk.js)
  with its helpers in `lib.js`, on installs loaded from PKP's default
  test dataset (pkp/datasets c2e54fb, 2026-12-29, PostgreSQL):
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/series-damaged-cover-save-hangs/walk.js`.
  Its header lists the parts that run alone (`PART=webp` for the WebP). It
  writes its own pictures and records each save's answer, the window's state,
  the notices, the server log lines written during the save, the
  pictures shown with what their addresses answer, the stored `image`
  value, and (steps 11 and 12) the broken picture's "Delete" answer and
  the browser's alert.
- Walked 2026-12-30 on `main` (both series windows on OMP, categories on
  all three apps) and on `stable-3_5_0` (the same). On
  3.5 the editor ticked at step 4 of "An existing series" was David Buskins,
  whom the series already had, so there the loss of a newly ticked editor
  was seen in "Add Series" only. `PART=truncated`
  (`main`, OMP) takes a 400×300 PNG and JPEG each cut to half its length
  on "Political Economy" and "History": the PNG gave step 6's 500 and the
  broken picture, the JPEG saved and showed (`image/jpeg`, 400×300
  stored); a GIF was refused by the uploader ("File extension error.").
- WebP (`PART=webp`): walked on `main` (OMP: a series, "Add Series" and a
  category) and on 3.5 (the same, and the category steps on OJS and OPS),
  as `photo.jpg` on the series and `photo.png` in the other windows. OJS and
  OPS `main` share the category code walked on OMP. 3.4 and 3.3 have the
  same `.webp` answer, the same missing case and the same uploader filter
  (code).
- A second try in "Add Series" with another path, without a reload in
  between, saves, but the page's script then fails with
  `Row with id 8 not found!` (`GridHandler.js` `resequenceRows()`: the
  table is told the order of all series, the first try's included, which
  it has no row for).
  Seen on `main` and 3.5; on 3.5 the table showed the new row first instead
  of last until a reload.
- Fix tried 2026-12-30 on OMP, `main` and 3.5: `PART=webp`,
  `PART=add-refused` (the damaged PNG, then `cover.png` in the same window)
  and `WALK=neighbour` (sound pictures and no picture); on `main`
  `PART=series` too, on 3.5 `PART=category`. The damaged PNG in the category
  window on `main`, in all three apps, was tried on 2026-10-13; that half of
  the diff is unchanged.
- Damaged JPG: with PHP 8.3's GD (`gd.jpeg_ignore_warning` on, the
  default), a 400×300 JPEG cut to 90, 50 or 10 % still decodes, so it
  saves (walked at 50 %); a 3×2 JPEG cut short and a JPEG with bytes
  overwritten near its end failed `imagecreatefromjpeg()` and
  `imagecreatefromstring()` (checked outside the app, 2026-10-13), so
  some damaged JPGs fail at the same point (code read, not walked). A
  400×300 PNG cut to 90, 50 or 10 % passed `getimagesize()` and failed
  both decoders (outside the app; 50 % walked).
- Code reads: `SeriesForm::validate()` and `execute()` on every line (on
  each, a new series, too, is stored before the picture is decoded, and
  the editors and categories after it);
  OMP `SeriesGridHandler::deleteImage()` on `main` and 3.5 (the
  broken picture's "Delete"; no delete link on 3.4 and 3.3);
  lib/pkp `Category\Repository::validate()`,
  `CategoryCategoryController::saveCategory()` and
  `generateThumbnail()` on `main`; lib/pkp `CategoryForm` on 3.5, 3.4
  and 3.3; OMP `Publication\Repository::add()`, `edit()` and
  `makeThumbnail()` on `main`; pkp's `stable-3_4_0` and `stable-3_3_0`
  branches of each app and its lib/pkp. The OJS and OPS 3.4 and 3.3
  settings pages carry the Categories tab and use the same lib/pkp
  `CategoryForm`.
- Introduced: blame on `SeriesForm.php` lines 134–141 and 280–318 stops at
  the PSR-12 reformats a46e881a3a (2022) and 01088072a8 (2021);
  `git log --follow -S` on `getimagesize` and on `imagecreatefrompng` gives
  ce508930ea (2012, Bugzilla 7618, no PR), which added the check, the
  delete-then-decode order and the unchecked decode to both `SeriesForm`
  and `CategoryForm`. `FileManager::getImageExtension()` has answered
  `.webp` since 29118cac0d (blame), before which `validate()` refused a
  WebP. The `main` category API carried the same check into
  `Category\Repository` and `generateThumbnail()` in
  [198595800a](https://github.com/pkp/pkp-lib/commit/198595800a0bd40db5db4d41d1a7b34556894719)
  (`pkp/pkp-lib#11243` for `pkp/pkp-lib#10404`, 2025-05-12).
- Upstream search (2026-10-13, 2026-11-03, again 2026-12-30), pkp/pkp-lib, pkp/omp,
  pkp/ojs and pkp/ui-library, issues and PRs, by the symptom's words and
  by `imagecopyresampled`, `imagecreatefrompng`, `getimagesize` and
  `SeriesForm`, and for `webp`. Read and not this fault: `pkp/pkp-lib#7400`
  (a monograph's WebP or SVG cover, fixed),
  `pkp/pkp-lib#8730` (a category cover's 500 from a missing `Core`
  import, fixed in 3.4), `pkp/pkp-lib#11494` (warnings on adding a
  category), `pkp/pkp-lib#6002` (deleting a cover), `pkp/pkp-lib#13631`
  (file names in a cover's delete), `pkp/pkp-lib#13635` (the delete's
  raw message, the other report's fault).
- Branch tips (2026-12-30): `main` OJS 8d2302c8f6, OMP b02d83db0, OPS
  e3793c3433 (lib/pkp df3295ba5e in each); `stable-3_5_0` OJS
  1838d13871, OMP 079b6c4f8, OPS 807f78b9f5 (lib/pkp 8b5600c3fc in
  each); `stable-3_4_0` OJS de05379a4d, OMP 6647ac79c, OPS 41b29a3db3
  (lib/pkp 9291a7c93e); `stable-3_3_0` OJS 6cf2a862e6, OMP a7c77286c,
  OPS 7d64ebd691 (lib/pkp 5dcf8d6e51).
- Unverified: on 3.3 under PHP 7, `imagecopyresampled()` with `false`
  warns instead of throwing, so the save would finish with the damaged
  file as the cover and a black small copy rather than fail (code). A
  later change of the press's cover thumbnail size, which rebuilds stored
  covers' small copies in `ContextService`, would decode the deleted
  files of a broken series cover and may fail the same way (not driven).
  The monograph's catalog cover was not driven. MySQL not checked;
  nothing here depends on the database.
