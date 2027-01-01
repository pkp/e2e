# A deleted announcement's picture, and a picture replaced by one of another type, stay on the server and online

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Crash** server (the site's "Remove" then "Save" on a press or a preprint server)
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code)
  - 3.3: none (code; no announcement picture)
- **Introduced** `pkp/pkp-lib#10787` for `pkp/pkp-lib#10668` · [0b2ca57ed8](https://github.com/pkp/pkp-lib/commit/0b2ca57ed84822c48eb23c13de3726371623a02e) · 2025-01-09 · Touhidur Rahman (touhidurabir); the file left by a replacement since `pkp/pkp-lib#10382` for `pkp/pkp-lib#10328` · [070aa6f77b](https://github.com/pkp/pkp-lib/commit/070aa6f77b2b14e31b9089b5f82a48e8ba11c329) · 2024-09-30 · Vitalii Bezsheiko (Vitaliy-1)
- **Upstream** pkp/pkp-lib#10060 (open), covering only the pictures a removed announcement type leaves (searched 2027-01-01)
- **Tracked in** spec U12 [A12](https://github.com/pkp/e2e/blob/main/docs/specs/U12-announcements.md#a12)
- **Checked** 2027-01-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

Update 2027-01-01: removing an announcement type leaves the pictures of
the announcements deleted with it, which the fix for
[pkp-e2e#762](https://github.com/pkp/e2e/issues/762) closes, not this
one. This report had said that deleting a whole journal leaves pictures
too; it does not. The fix now also removes the stored picture when
copying a new one fails, and it was tried again on `main`, the site's
announcements on all three apps.

## Summary

"Delete Announcement" › "Yes" removes an announcement and its pages,
but its picture file stays on the server and is still served at its
old address. That address is named after the announcement's number, so
anyone can guess it. Every delete, of an announcement with a picture or
without, also writes a PHP warning to the server log.

When a manager replaces a picture with one of another type, for
example a GIF in place of a PNG, the old file stays beside the new one
in the same way. A new picture of the same type overwrites the old file,
as it should.

Removing an announcement type deletes the announcements of that type,
and their pictures stay online too, with no warning in the log.

The site's announcements leave their pictures in the same ways, and one
more: "Remove" then "Save", which works on a journal, press or server.
On a journal site that save goes through but leaves the file. On a press
or a preprint server it fails with a server error, and the picture stays
on the announcement.

The fix here closes all of this but the type's removal. That one closes
with [pkp-e2e#762](https://github.com/pkp/e2e/issues/762), whose fix
keeps the announcements when their type goes, and their pictures with
them.

## Impact

- **Lost:** nothing on any page. A picture the journal took down is
  still online, and nothing on screen says so.
- **Who:** every journal, press and server that deletes an announcement
  with a picture, changes a picture's type, or removes an announcement
  type whose announcements have pictures; and the site administrator,
  for the site's announcements and types.
- **Way round:** on a journal, press or server, "Edit" › "Remove" ›
  "Save" before "Delete", or before the type's "Remove", removes the
  file. None for the site's announcements, where that save leaves the
  file on a journal site and answers 500 on a press or a preprint server
  (a `TypeError`; the rest of the edit is kept). Files already left
  behind can only be removed on the server.

Medium: the delete looks complete, but the deleted announcement's
picture stays public at an address anyone can work out. It would be low
if the files left behind were not served.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`. It has no announcements, and
  announcements are off.
- Two pictures on the computer: a PNG named `photo.png` and a GIF named
  `photo.gif`.
- Access to the install's public files folder, where the pictures are
  stored: `public/journals/1/announcements/` (OMP `public/presses/1/…`,
  OPS `public/contexts/1/…`), and `public/site/announcements/` for the
  site's.

A journal's announcements:

1. Sign in as `rvaca`.
2. Go to Settings › Website › Setup › "Announcements", tick "Enable
   announcements" and press "Save".
3. Reload, and open "Announcements" in the side menu.
4. Press "Add Announcement". Enter Title `u12r2 Spring notice`; under
   "Image" press "Upload File" and pick `photo.png`; press "Save". The
   folder holds `1.png` (the announcement's number, 1 on the dataset).
5. On that row press "Edit". Under "Image" press "Remove", then "Upload
   File" and pick `photo.gif`; press "Save".
6. Open the announcement's page,
   `/index.php/publicknowledge/announcement/view/1`, and note its
   picture's address.
7. Back on "Announcements", press "Delete" on the row, then "Yes" in
   "Delete Announcement" ("Are you sure you want to permanently delete
   the announcement u12r2 Spring notice?").
8. Open the picture's address from step 6.

**Expected:** after step 5 the folder holds `1.gif` alone. After step 7
it holds no `1.*` file, and step 8 answers "404 Not Found".

**Observed:** after step 5 the folder holds `1.gif` and `1.png`: the
replacement left `1.png`. After step 7 the row is gone and the delete
answers 200, but the folder still holds both files: the delete left
`1.gif`. Step 8 still serves the GIF (`200`, `image/gif`). The server
log has, for the delete:

```
PHP Warning:  Attempt to read property "image" on null in …/lib/pkp/classes/announcement/Announcement.php on line 301
```

Every delete logs this line: an announcement added without a picture
("u12r2 Plain notice"), then "Delete" › "Yes", logs it too.

Control: on a second announcement with `photo.png`, "Edit" › "Remove" ›
"Save" deletes its file.

The site's announcements (on the dataset freshly loaded; the site shows
its "Announcements" tab once it hosts a second journal, press or
server):

1. Sign in as `admin`.
2. Administration › Hosted Journals › "Create Journal" (OMP "Hosted
   Presses" › "Create Press", OPS "Hosted Servers" › "Create Server"):
   name `u12r2 Second`, initials `U12R2`, contact `u12r2 Second`,
   `u12r2second@mailinator.com`, country Canada, path `u12r2second`,
   English, enabled; "Save".
3. Administration › Site Settings › "Announcements" › "Settings": tick
   "Enable announcements" and press "Save".
4. Reload the page, open the "Announcements" tab again, and in it the
   "Announcements" tab beside "Settings", which holds the list. "Add
   Announcement": Title `u12r2 Site notice`, `photo.png`; "Save". The
   folder holds `1.png`.
5. On that row "Edit" › "Remove" › "Upload File" `photo.gif` › "Save".
6. "Delete" on the row, then "Yes".
7. "Add Announcement": Title `u12r2 Site remove`, `photo.png`; "Save"
   (`2.png`). Then "Edit" › "Remove", change the title to
   `u12r2 Site remove (edited)`, "Save".

**Expected:** `1.gif` alone after step 5, no `1.*` after step 6, and
after step 7 the save goes through and `2.png` is gone.

**Observed:** after step 5 the folder holds `1.gif` and `1.png`, and
after step 6 still both. In step 7 OJS saves (200) and clears the
picture, but `2.png` stays. OMP and OPS answer 500, the panel stays
open, and the announcement keeps both its new title and its picture:

```
{"error":"APP\\file\\PublicFileManager::getContextFilesPath(): Argument #1 ($contextId) must be of type int, null given, called in …/lib/pkp/classes/announcement/Announcement.php on line 306"}
```

Removing an announcement type (on the dataset freshly loaded):

1. Sign in as `rvaca` and turn announcements on, as in steps 1 and 2 of
   the first group.
2. Open the Announcements page by its address
   (`/index.php/publicknowledge/en/management/settings/announcements`),
   tab "Announcement Types". "Add Announcement Type": Name `u12r2 Event`;
   "Save".
3. Reload, tab "Announcements". "Add Announcement": Title
   `u12r2 Typed notice`, "Announcement Type" "u12r2 Event", `photo.png`;
   "Save". The folder holds `1.png`.
4. Open the announcement's page and note its picture's address.
5. Tab "Announcement Types": the arrow on "u12r2 Event", "Remove", "OK".
6. Reload the page and open the picture's address from step 4.

**Expected:** no picture is left without its announcement. (That the
removal deletes the announcement at all is
[pkp-e2e#762](https://github.com/pkp/e2e/issues/762), and its fix, not
the one below, closes this group.)

**Observed:** the announcement is gone, the folder still holds `1.png`,
and step 6 still serves it (`200`, `image/png`). The server log has no
new line. A type of the site's own, removed in Administration › Site
Settings › "Announcements" › "Announcement Types", leaves the picture in
`public/site/announcements/` in the same way.

## Cause

`Announcement::deleteImage()` in pkp-lib
(`classes/announcement/Announcement.php`, line 301) finds the file to
delete by reading the announcement back from the database:

```php
protected function deleteImage(): void
{
    $image = $this->fresh()->image;
```

It has three call sites. Two of them run it after the database has
already changed, so it reads the wrong picture or none:

- `delete()` calls it after `parent::delete()`. `fresh()` on a deleted
  model returns `null`, so reading `->image` on it logs the warning
  above on every delete, and `$image` is `null`: no file is removed.
- `save()` calls it, for a new picture, after `parent::save()` has
  written the new picture data. That data holds only the upload's
  temporary file id and its alternate text, with no `uploadName`, so
  the old file is not removed. `handleImageUpload()` then writes
  `{id}.{extension}`: over the old file when the type is the same,
  beside it when not.

The third, "Remove" then "Save", works. `parent::save()` leaves the
removed picture's setting row in the database, so `fresh()` still reads
the old picture, and `save()` deletes that row afterwards.

History. Until 3.4, `PKP\announcement\Repository` deleted the file from
the announcement as loaded, before the edit or the delete. PR
`pkp/pkp-lib#10382` (2024) moved the image handling into the model,
where `deleteImage()` read the current attribute after the write. Within
that PR, 070aa6f77b made an edit handle a new picture at all: from then
on `save()` called `deleteImage()` for it, but on the new picture's data,
so the old file stayed. 0b2ca57ed8 (`pkp/pkp-lib#10787`) added the
"Remove" branch and switched `deleteImage()` to `fresh()`, which stopped
the delete from removing the file.

Reach:

- "Delete Announcement" on a journal's, press's or server's
  announcement, and on the site's (on screen, all three apps).
- A replacement by a picture of another type, on a journal's
  announcements and on the site's (on screen).
- The site's "Remove" then "Save" reaches `deleteImage()` with the old
  picture, and fails on its folder test (see the Proposed fix): OJS
  looks in `public/journals/0` and leaves the file, OMP and OPS throw
  the `TypeError` above (on screen).
- An edit whose new picture is refused never reaches `save()`:
  `PKP\announcement\Repository::validate()` refuses it first, since the
  fix for [pkp-e2e#1076](https://github.com/pkp/e2e/issues/1076), so the
  stored picture, its file and the page stay as they were (on screen).
- A new picture that passes but cannot be copied into the public files
  folder (a full disk, the folder's permissions): `handleImageUpload()`
  then deletes the whole announcement, and the stored picture stays on
  the server (on screen, the copy made to fail).
- Removing an announcement type, a journal's or the site's (on screen).
  `AnnouncementTypeDAO::deleteById()` deletes the announcements with a
  query (`Announcement::withTypeIds([$typeId])->delete()`), which never
  calls the model's `delete()`, so the files stay and nothing is logged.
  The call was `Repo::announcement()->deleteMany()`, which removed each
  file, until `pkp/pkp-lib#10382` rewrote it. It is left out of the fix
  (below).
- Deleting a journal leaves no picture (on screen).
  `PKPContextService::delete()` deletes its announcements with such a
  query too, but each app's `ContextService::afterDeleteContext()` then
  removes the journal's whole public folder.
- Highlights keep the 3.4 pattern (`PKP\highlight\Repository::edit()`
  and `delete()` take the file name from the highlight as loaded), and
  are not affected (code).

## Proposed fix

Take the picture to delete from the announcement as it was loaded,
before the write, and pass it to `deleteImage()`; on a replacement,
remove the old file only once the new one is copied; and pick the
folder the way `storeTemporaryFile()` does
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/announcement-image-files-left-behind/fix.diff)):

```diff
     public function delete()
     {
+        // The image as loaded (or as last saved); the row is gone once parent::delete() returns
+        $image = $this->getOriginal('image');
         $deleted = parent::delete();
         if ($deleted) {
-            $this->deleteImage();
+            $this->deleteImage($image);
         }
```

- `save()` reads `$storedImage = $this->getOriginal('image')` before
  `parent::save()` (null for a new announcement). It passes it to
  `handleImageUpload()` for a new picture, and uses it in place of
  `$this->fresh()->image` in the "Remove" condition.
- `handleImageUpload(?object $storedImage)` removes the stored file
  only once the new file is copied, and only when its name differs
  (a new picture of the same type has just overwritten it). When the
  copy fails it deletes the announcement, as today, and now the stored
  file with it. It has to name the file there: `parent::save()` has
  already put the upload's temporary data in the model's originals, so
  `delete()` would find no file name.
- `deleteImage(?object $image)` takes the picture to remove and no
  longer calls `fresh()`, so a delete logs no warning.
- `deleteImage()` picks the folder with
  `$this->assocId ? getContextFilesPath($this->assocId) : getSiteFilesPath()`, as
  `storeTemporaryFile()` does. Today it tests
  `$this->hasAttribute('assocId')`, which is always true because the
  schema casts declare `assocId`, so a site announcement's folder is
  picked wrong (Reach, the site's "Remove" then "Save"). Today only
  that save gets as far as the folder test. With the `getOriginal()`
  changes the site's delete and replacement get there too, and would
  throw on OMP and OPS without this change.

`getOriginal()` returns the picture as the announcement was loaded with
`find()`, which is how the edit and delete endpoints load it. After a
save, Eloquent re-syncs the originals, so on an instance that was just
saved it returns the new data; the nested `save()` after a good copy
therefore has no new picture and removes nothing.

Whether a failed copy on an edit should delete the announcement at all
is a separate question, raised in pkp-e2e#1076, and is left as it is.

Tried on `main` in all three apps: the journal's and the site's Steps
then showed the Expected, and no delete logged a warning. The third
group, a type's removal, needs the fix for pkp-e2e#762. A failed copy
left no file behind. As a neighbour check, a refused edit (Reach) kept
`1.png`, a same-type replacement kept the new file, a title-only edit
kept the file, and "Remove" then "Save" still deleted it.

**Alternatives:**

- Keep `fresh()`, and call `deleteImage()` before `parent::delete()` and
  `parent::save()`. This fixes the two call sites, but deletes the old
  file even when the write then fails, and keeps a database read per
  call.
- Remove the old file before `handleImageUpload()` copies the new one,
  where `save()` calls `deleteImage()` today. Simpler, and the same
  result while a failed copy deletes the announcement, but it loses the
  picture once a failed copy keeps it.
- Delete every `{id}.*` file in the folder. This would also clean up
  after past replacements, but it guesses at file names instead of
  reading the stored one.

**What goes with it:**

- An e2e scenario in U12 (a Planned item): the folder after a delete and
  after a replacement of another type, on a journal and on the site. Or
  a unit test of `Announcement::delete()` and `save()` with a stored
  picture.
- The type removal is left to the fix for
  [pkp-e2e#762](https://github.com/pkp/e2e/issues/762), which keeps the
  announcements and so leaves no file behind (tried on `main`, all three
  apps; the two diffs apply together). If the team chooses there to keep
  deleting them, `deleteById()` must load them and call `delete()` on
  each (`->get()->each->delete()`), which with this fix removes the
  files.
- `imageUrl()` builds the picture's address with the same
  `hasAttribute('assocId')` test: that is
  [U12 A22](https://github.com/pkp/e2e/blob/main/docs/issues/U12-A22-site-announcement-picture-breaks-site-pages.md),
  whose diff changes only `imageUrl()`.
- Files left by earlier deletes and replacements stay. A cleanup would
  compare each `announcements/` folder with the stored `uploadName`s.
- 3.5 takes the diff as written.

Small: one class. The deletes, the replacements and the site's failing
save all come from `deleteImage()`, so they are mended together, with a
test.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/announcement-image-files-left-behind/walk.js)
  (helpers in `lib.js` and the pictures beside it), run on an install
  freshly loaded with the default dataset:
  `node bin/probe.js all shared/playwright/checks/issues/announcement-image-files-left-behind/walk.js`.
  It lists the public files folder after each step, reads the
  announcement's `image` setting from the database, and records the
  server log lines each step causes; the Control and the delete of an
  announcement without a picture follow the Steps. `MODE=neighbour`
  runs the neighbour check (a PNG replacing the PNG, a title-only edit,
  then "Remove" and "Save"). `MODE=site` takes the site Steps, listing
  `public/site/announcements/`. `MODE=type` takes the Steps of a type's
  removal, then the same on the site's types, then removes a second
  journal that has an announcement with a picture.
- `MODE=refused` walks the refused edit of Reach (`renamed.jpg`, a copy
  of `photo.png`): the answer, the folder, the stored `image` setting
  and the announcement's page.
- 2027-01-01, on PostgreSQL with pkp/datasets 36523b5 (2026-12-31): the
  three groups of Steps, the Control and the delete without a picture
  walked on `main` and `stable-3_5_0`, OJS, OMP and OPS. The warning
  names line 301 on `main` and 302 on 3.5, whose file has one more `use`
  line; the site's `TypeError` names line 306 and 307.
- `MODE=failedcopy` makes the copy fail (a folder named `1.gif` stands
  where the new file goes) on an edit that replaces `photo.png`. Without
  the fix, on OMP `main`, the save answers 400 ("There was an error
  uploading this image."), the announcement is gone and `1.png` stays;
  with it, `1.png` is gone too.
- The fix, 2027-01-01, on `main`, all three apps: the journal's and the
  site's Steps, `MODE=neighbour`, `MODE=refused` and `MODE=failedcopy`.
  Not tried on 3.5, where the diff applies (dry run).
- `MODE=type` with the fix for pkp-e2e#762 in, on `main`, all three apps
  (2027-01-01): the announcement stayed, its picture with it.
- Tips: `main` OJS 8de502dab7, OMP 7671666964, OPS 824447c283 (lib/pkp
  df3295ba5e); `stable-3_5_0` OJS 1838d13871, OMP 079b6c4f89, OPS
  807f78b9f5 (lib/pkp 8b5600c3fc). Read in the code: lib/pkp
  `stable-3_4_0` 9291a7c93e (its `PKP\announcement\Repository::delete()`
  and `edit()` still remove the file of the announcement as loaded, and a
  type's removal keeps its announcements) and `stable-3_3_0` 5dcf8d6e51
  (its announcement schema has no image).
- Introduced: `git blame` on `deleteImage()`'s `fresh()` line gives
  0b2ca57ed8 (PR `pkp/pkp-lib#10787`, merged 2025-01-23). At its parent,
  `deleteImage()` read `$this->getAttribute('image')`. That held the
  stored picture on a delete, and the new one on a replacement, and
  logged nothing; the `fresh()` call brought the warning with it. In
  c9cda06979 the edit branch tested a top-level `temporaryFileId`,
  which the panel never sends; 070aa6f77b read `temporaryFileId` from
  the picture instead.
- Upstream: searched by symptom words, by `deleteImage` and by the
  warning's text. `pkp/pkp-lib#10060` was reported on 3.4, and its
  thread turned to keeping the announcements, which pkp-e2e#762 reports. `pkp/pkp-lib#12744` (open) quotes the warning in its
  server log, but it is about `.jpeg` pictures being refused, not about
  the files or the warning.
