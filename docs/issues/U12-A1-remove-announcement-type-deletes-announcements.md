# Removing an announcement type deletes every announcement of that type, behind a dialog that names neither the type nor its announcements

- **Severity** high
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; the announcements are kept and lose their type)
  - 3.3: OJS, OMP, OPS (code; the same silent deletion)
- **Introduced** no PR · [6bfef785aa](https://github.com/pkp/pkp-lib/commit/6bfef785aa7c1512dc37eba17ca79b394638d347) · 2024-07-05 · Alec Smecher (asmecher)
- **Upstream** pkp/pkp-lib#10060 (open); its PR pkp/pkp-lib#10064, against `stable-3_4_0` and never merged, keeps the announcements when a type is removed, like this fix, and deletes them only with their journal; pkp/pkp-lib#10096 (open) proposes refusing the removal instead (searched 2027-01-01)
- **Tracked in** spec U12 [A1](https://github.com/pkp/e2e/blob/main/docs/specs/U12-announcements.md#a1)
- **Checked** 2027-01-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-5, parts on claude-opus-5-6

Update 2027-01-01: the site's own announcement types, which the Site
Administrator keeps in Site Settings, do the same, on `main` and 3.5.
The fix also gained a check of the type when an announcement is saved:
without it, keeping the announcements would have made "Edit" then "Save"
on one of them fail until the page is reloaded.

## Summary

A manager who presses "Remove" on an announcement type, or the Site
Administrator on one of the site's own, reads "Are you sure you wish to
delete this item? This action cannot be undone." and expects the type
alone to go. "OK" also deletes every announcement of that type, from the
list and the public pages, and the only message is "Announcement type
removed."; the "Announcements" tab's list still shows the deleted
announcements until the page is reloaded.

The application carries the warning "Warning! All announcements with
this announcement type will also be deleted…" but never shows it. 3.4
kept the announcements and only cleared their type, and the database is
still set up to do that; a later clean-up of the code brought the
deletion back.

The team has a choice to make: keep the announcements without a type, as
3.4 did and as proposed here, or refuse to remove a type that is in use
(`pkp/pkp-lib#10096`).

Only journals, presses, preprint servers and sites that give their
announcements a type are affected.

## Impact

- **Lost.** Every announcement of the removed type, published or not,
  with its public page.
- **Who.** A manager who removes a type still in use, under
  Announcements › "Announcement Types"; and, on a site with two or more
  journals, presses or servers, the Site Administrator who removes one of
  the site's types, under Administration › Site Settings ›
  "Announcements" › "Announcement Types".
- **Way round.** Give each announcement of the type another type before
  removing it. Nothing on screen suggests this, and it needs a second
  type: an announcement's type can be changed but not cleared.

High: published public content is lost for good, and nobody is told: the
dialog names neither the type nor its announcements, and the notice
reports only the type. Removing a type still in use is not an everyday
task, which alone would make it medium; a dialog that said what goes
would bring it back to that.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` (OJS; OMP and OPS the same).
  It has announcements off and no announcement types; the steps create
  them.

A journal's types:

1. Sign in as `rvaca`.
2. Open Settings › Website › Setup › "Announcements", tick "Enable
   announcements" and press "Save".
3. Open the Announcements page by its address
   (`/index.php/publicknowledge/en/management/settings/announcements`;
   the side menu shows "Announcements" only after a reload), tab
   "Announcement Types". Press "Add Announcement Type", type
   "u12r1 Event" in "Name" and press "Save". Do the same for
   "u12r1 News".
4. Reload the page (the announcement panel offers a type only once the
   page is loaded after the type was made), tab "Announcements".
5. Press "Add Announcement", type "u12r1 Workshop" in "Title", choose
   "u12r1 Event" under "Announcement Type" and press "Save".
6. The same for "u12r1 Conference", type "u12r1 Event".
7. The same for "u12r1 Newsletter", type "u12r1 News".
8. Sign out and open the public Announcements page
   (`/index.php/publicknowledge/announcement`). Open "u12r1 Workshop"
   and note its address.
9. Sign in as `rvaca`, open the Announcements page, tab "Announcement
   Types". Press the arrow on "u12r1 Event", then "Remove", then "OK".
10. Open the tab "Announcements". Reload the page.
11. Sign out, open the public Announcements page, then the address of
    "u12r1 Workshop" noted in step 8.

**Expected.** The dialog asks about "this item", so only the type goes:
"u12r1 Workshop" and "u12r1 Conference" stay on the "Announcements" tab
and on the public site, without a type.

**Observed.** Step 9's dialog, headed "Remove", with "OK" and "Cancel":

```
Are you sure you wish to delete this item? This action cannot be undone.
```

After "OK" the notice "Announcement type removed." shows and the types
table lists "u12r1 News" alone. In step 10 the tab "Announcements"
still lists "u12r1 Newsletter", "u12r1 Conference" and "u12r1 Workshop";
after the reload it lists "u12r1 Newsletter" alone. In step 11 the
public Announcements page lists "u12r1 Newsletter" alone, and the
address of "u12r1 Workshop" (`/index.php/publicknowledge/en/announcement/view/1`)
answers 302 and lands on the Announcements page. No request failed.

Control: "u12r1 Newsletter", of the type that stayed, is listed
throughout.

The site's types (Site Settings show their "Announcements" tab once the
site hosts a second journal, press or server):

1. Sign in as `admin`.
2. Administration › Hosted Journals › "Create Journal" (OMP "Hosted
   Presses" › "Create Press", OPS "Hosted Servers" › "Create Server"):
   name `u12r1 Second`, initials `U12R1`, contact `u12r1 Second`,
   `u12r1second@mailinator.com`, country Canada, path `u12r1second`,
   English; tick "Enable this journal to appear publicly on the site"
   (OMP "… press …", OPS "… preprint server …"); "Save".
3. Administration › Site Settings › "Announcements" › "Settings": tick
   "Enable announcements" and press "Save".
4. Reload, open "Announcements" › the side tab "Announcement Types", and
   add the types "u12r1 Site event" and "u12r1 Site news".
5. Reload, open "Announcements" › the side tab "Announcements", and add
   "u12r1 Site notice" and "u12r1 Site moved" of type "u12r1 Site event",
   "u12r1 Site bulletin" of type "u12r1 Site news", and "u12r1 Site
   plain" with no type.
6. On "u12r1 Site moved" press "Edit", choose "u12r1 Site news" and press
   "Save".
7. On the side tab "Announcement Types", press the arrow on "u12r1 Site
   event", then "Remove", then "OK".
8. Open the side tab "Announcements". Reload the page and open it again.
9. Sign out and open the site's Announcements page
   (`/index.php/index/announcement`).

**Expected.** Only the type goes: all four announcements stay, in the
list and on the site's page.

**Observed.** The same dialog and the same notice. In step 8 the list
still shows "u12r1 Site notice"; after the reload it is gone, and step 9
does not list it. "u12r1 Site moved", given another type first, "u12r1
Site bulletin" and "u12r1 Site plain" stay.

## Cause

`AnnouncementTypeDAO::deleteById()` (lib/pkp
`classes/announcement/AnnouncementTypeDAO.php`, line 118) deletes the
type's announcements before the type:

```php
Announcement::withTypeIds([$typeId])->delete();

return DB::table('announcement_types')
    ->where('type_id', '=', $typeId)
    ->delete();
```

That overrides the schema. Since `pkp/pkp-lib#6093` (3.4,
[86ace4305e](https://github.com/pkp/pkp-lib/commit/86ace4305e3569238d9062812f5a587a597009f1)),
`announcements.type_id` is
`REFERENCES announcement_types ON DELETE SET NULL`: removing a type keeps
its announcements and clears their type.
A fresh install gets the key from the install migration, and an install
upgraded from 3.3 from `I6093_AddForeignKeys` (the column was already
nullable, and the upgrade's preflight check clears orphaned type ids
first).

The history in three steps:

- 3.3 deleted them: with no foreign keys,
  `AnnouncementDAO::deleteByTypeId()` deleted each announcement of the
  type.
- 3.4 kept them: `deleteById()` deleted the type row first, so the
  database had already cleared `type_id`, and the announcement delete
  that followed matched nothing.
- 6bfef785aa ("Clean up delete function returns; clean out redundant
  deletes due to cascades") brought the deletion back for 3.5: it moved
  the type delete to the end so its count could be returned, which put
  the announcement delete first.

The dialog lost its warning earlier. `manager.announcementTypes.confirmDelete`
was last shown by pkp-lib's own types list
(`templates/manager/announcement/announcementTypes.tpl`), which the grid
replaced in 2012
([83e701cfce](https://github.com/pkp/pkp-lib/commit/83e701cfceee3a26e1d2dac3d4d744550c386c95));
`AnnouncementTypeGridRow::initialize()` has used the generic
`common.confirmDelete` since the grid came to pkp-lib
([61c3427edf](https://github.com/pkp/pkp-lib/commit/61c3427edf21b95d33d76c74f5b99362b0a74927)),
in 3.3 too. In `pkp/pkp-lib#10060` the reviewer asked why the
announcements are deleted when the foreign key already clears their type.

Reach:

- The site's types use the same grid and DAO (on screen).
- The delete is a query-builder delete, so `Announcement::delete()`
  never runs for these announcements: a picture one of them had stays in
  the public files and opens at its old address (on screen;
  [pkp-e2e#771](https://github.com/pkp/e2e/issues/771)). With the
  announcements kept, as proposed below, their pictures stay with them.
- Until a reload, the page still offers the removed type and still holds
  it for the announcements it listed.
  `PKP\announcement\Repository::validate()` does not check that a type
  exists, so "Add Announcement" with the removed type breaks the foreign
  key and answers 500 (on screen; spec U12
  [A28](https://github.com/pkp/e2e/blob/main/docs/specs/U12-announcements.md#a28)).
- `deleteByContextId()`, used when a journal is deleted, calls the same
  method; `PKPContextService::delete()` then deletes the journal's
  announcements itself (`Announcement::withContextIds()`), so a deleted
  journal leaves none behind with or without this delete (code, and on
  screen with the fix in and out).

## Proposed fix

Two changes
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/remove-announcement-type-deletes-announcements/fix.diff)).

1. Keep the announcements and let the foreign key clear their type: drop
   the announcement delete from `AnnouncementTypeDAO::deleteById()` and
   correct the two docblocks.

```diff
     public function deleteById(int $typeId): int
     {
-        Announcement::withTypeIds([$typeId])->delete();
-
         return DB::table('announcement_types')
             ->where('type_id', '=', $typeId)
             ->delete();
```

2. Refuse a type that does not exist, in `Repository::validate()`, beside
   the check of the image already there.

```diff
+        $validator->after(function ($validator) use ($object, $props) {
+            $typeId = $props['typeId'] ?? null;
+            if (!$typeId || $validator->errors()->get('typeId')) {
+                return;
+            }
+            $contextId = $object ? $object->assocId : ($props['assocId'] ?? null);
+            $announcementTypeDao = DAORegistry::getDAO('AnnouncementTypeDAO'); /** @var AnnouncementTypeDAO $announcementTypeDao */
+            if (!$announcementTypeDao->getById((int) $typeId, $contextId)) {
+                $validator->errors()->add('typeId', __('validator.exists', ['attribute' => __('manager.announcementTypes.typeName')]));
+            }
+        });
```

The second is needed because of the first. The page keeps the removed
type until it is reloaded, so "Edit" then "Save" on a kept announcement
sends it. With the first change alone that save answers 500 (foreign key
violation, on screen); today it answers 404, as the announcement is gone.
With both, the panel stays open and says "The selected Announcement Type
is invalid." under the field; another type chosen there saves. "Add
Announcement" with the removed type, which answers 500 today, says the
same. When the removed type was the only one left, the manager has to
reload the page first, since the field cannot be cleared (code). The
check looks for the type among those of the announcement's own journal,
or of the site, which are the ones the field offers.

A type is a label: no page, email or feed prints it (spec U12
[A5](https://github.com/pkp/e2e/blob/main/docs/specs/U12-announcements.md#a5)),
so losing published announcements with it is out of proportion, and the
generic "delete this item?" becomes true as it stands.

Both changes together were tried on OJS, OMP and OPS `main`: after "OK"
the two announcements stayed on the "Announcements" tab and the public
site, their type cleared, and "u12r1 Newsletter" kept its type. On the
site, all four announcements stayed, "u12r1 Site notice" with its type
cleared. Without a reload, the two saves above were refused with that
sentence, and went through with the other type. An announcement with a
picture kept its picture (tried with the first change alone).

**Alternatives**

- Keep the deletion and show the existing warning: one line in
  `AnnouncementTypeGridRow::initialize()`
  (`manager.announcementTypes.confirmDelete` for `common.confirmDelete`,
  as OJS's `SubscriptionTypesGridRow` does with
  `manager.subscriptionTypes.confirmDelete`). The manager is told, but
  still loses content for removing a label, and the stale list and the
  left-behind images stay.
- Refuse the removal while announcements use the type, as genres and
  sections do (`pkp/pkp-lib#10096`). Safe, but the manager must give
  every announcement another type first, and "Add Announcement" on a
  page not reloaded still fails for an unused type just removed.
- Reload the announcement list and the type field after a removal, in
  place of the check. The panel would then stop offering the removed
  type, but a second open tab would not, and its save still answers 500.

**What goes with it**

- `manager.announcementTypes.confirmDelete` is unused already, in every
  locale, and can go.
- Announcements already deleted cannot be restored; no repair applies.
- Backport: 3.5 takes the diff as written. 3.3 has no foreign key, so
  there `AnnouncementDAO::deleteByTypeId()`, which only
  `AnnouncementTypeDAO::deleteById()` calls, would set `type_id` to null
  instead of deleting.
- PR `pkp/pkp-lib#10064` has another shape for the first change: a
  parameter `bool $deleteAnnouncements = false` on `deleteObject()` and
  `deleteById()`, which `deleteByContextId()` passes as `true`. On `main`
  the parameter is not needed, as deleting a journal deletes its
  announcements anyway (Reach).
- A guard: add a `DatabaseTestCase`, for example
  `AnnouncementTypeDAOTest` (`lib/pkp/tests` has none for announcement
  types to copy), that makes a context, a type and two announcements of
  it, deletes the type and finds both announcements with no type. Add the
  e2e scenario in spec U12 too.

Small: one call removed and one check added, both in pkp-lib's
`classes/announcement/`, the check in the pattern of the one beside it,
with a test and no data repair.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/remove-announcement-type-deletes-announcements/walk.js)
  with its
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/remove-announcement-type-deletes-announcements/lib.js),
  on PKP's default test dataset (pkp/datasets 36523b5, 2026-12-31,
  PostgreSQL): `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/remove-announcement-type-deletes-announcements/walk.js`
  (`PKP_E2E_LINE=stable-3_5_0` in front for 3.5). `MODE=site` in front
  takes the site's types. Both also read the `announcements` rows before
  and after the removal: the rows of the removed type are gone, not
  hidden. `NB=1` runs the journal-deletion check alone (as `admin`: a
  journal "u12r1 Scratch" created under Hosted Journals, announcements
  on, a type, one typed and one untyped announcement, then the journal's
  "Remove"), which reads the database for what is left of its
  announcements and types.
- `MODE=stale` takes the page that was not reloaded: two types, one
  announcement of each, the first type removed, then "Edit" and "Save" on
  its announcement and "Add Announcement" with the removed type, each
  saved again with the other type.
- 2027-01-01: both groups of Steps walked on `main` and `stable-3_5_0`,
  OJS, OMP and OPS, and again with the fix on `main`, with `MODE=stale`.
  `MODE=stale` without the fix, and with its first change alone, on OMP
  `main`. The fix was not tried on 3.5, where the diff applies (dry run).
- The picture kept is `MODE=type` of the walk of pkp-e2e#771
  ([walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/announcement-image-files-left-behind/walk.js)),
  with the first change alone, on `main`, all three apps (2027-01-01).
  The journal-deletion check, with the first change in and out, is of
  2026-10-03; that change and the code it touches are the same since.
- Tips: `main` OJS 8de502dab7, OMP 7671666964, OPS 824447c283 (pkp-lib
  df3295ba5e in all three); `stable-3_5_0` OJS 1838d13871, OMP
  079b6c4f89, OPS 807f78b9f5 (pkp-lib 8b5600c3fc); pkp-lib
  `stable-3_4_0` 9291a7c93e and `stable-3_3_0` 5dcf8d6e51.
- Code reads: on each line `AnnouncementTypeDAO::deleteById()`,
  `AnnouncementTypeGridRow::initialize()` and
  `AnnouncementTypeGridHandler::deleteAnnouncementType()`, and the
  `announcements.type_id` foreign key (the install migration; 3.4's
  `I6093_AddForeignKeys` and OJS's `dbscripts/xml/upgrade.xml`); 3.4 and
  3.3 were not walked.
- Introduced: blame on line 118 gives c9cda06979
  (`pkp/pkp-lib#10328` "Refactor Announcements", merged in PR
  `pkp/pkp-lib#10382`), which only rewrote the same call; `git log -L`
  gives 6bfef785aa, which reordered the method; the GitHub API names no
  PR for it.
- Upstream: `pkp/pkp-lib#10060` is titled for the image files a removed
  type leaves; its comments and the diff of its PR `pkp/pkp-lib#10064`
  cover this fault for 3.4.
- MySQL not checked; the fix relies on the foreign key, which both
  databases enforce.
