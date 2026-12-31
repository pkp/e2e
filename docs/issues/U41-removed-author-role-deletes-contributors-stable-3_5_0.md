# 3.5: removing an Author-level role deletes every contributor who holds it, from published items too

- **Severity** high
- **Effort** small
- **Kind** defect
- **Crash** server
- **Affects**
  - main: none (contributor roles are kept apart from user roles, and one in use cannot be deleted)
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code; the contributor's record and public credit stay)
- **Introduced** no PR, for `pkp/pkp-lib#6093` · [79ebd6d9d4](https://github.com/pkp/pkp-lib/commit/79ebd6d9d4f00da7e0973df4270f0b7ed839c4b2) · 2022-09-21 · Alec Smecher (asmecher)
- **Upstream** none found (2026-12-31)
- **Tracked in** spec U41 of 3.5, [Rule 13](https://github.com/pkp/e2e/blob/main/lines/stable-3_5_0/docs/specs/U41-contributors-and-affiliations.md); [ci-triage row](https://github.com/pkp/e2e/blob/main/docs/tracking/ci-triage.md#open-regressions--confirmed-upstream-regressions-awaiting-a-fix) on the "Remove" of a role
- **Checked** 2026-12-31, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A manager removes an Author-level role the journal added itself, on
Settings › Users & Roles › "Roles". Every contributor who holds that role
is deleted with it, from unpublished and published items alike. A
published item whose only contributor held it is left with no author on
its page and in the issue, catalog or preprint list.

The question before the removal speaks only of settings and users, and
the notice after it says only that the role was removed. The contributors
cannot be brought back on screen; someone has to type them in again.

It happens on a site first installed on 3.4 or later, when no user
account has been given the role. The roles a journal starts with are
safe: "Remove" refuses them. On a site upgraded from 3.3 the removal
fails with a server error instead: the contributors stay, but the role
loses its name.

## Impact

- **Lost**: the contributors' records (name, email, affiliations and the
  rest) in every version of an item where they held the role.
- **Who**: a journal, press or preprint server that made a contributor
  role of its own (a photographer, an illustrator) and later removes it.
  An author who submits under the role holds it as a user, and "Remove"
  then refuses. So the roles at risk are those that only contributors
  hold, given in the contributor's window or by an import.
- **Way round**: only beforehand. Give each of those contributors
  another role in their "Edit" window, in every version of every
  submission (published ones can be edited too), then remove the role.
- **On a site upgraded from 3.3**: the server error, which only these
  sites meet, deletes no contributor. The role stays without a name, on
  the "Roles" tab and beside its contributors. Typing the name again in
  the role's "Edit" window mends both.

High: the loss is permanent and on the public record. It is not critical
because it takes a role the journal added itself and a manager who
removes it.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `stable-3_5_0` (OJS; OMP and OPS in
  brackets).

Steps:

1. Sign in as `rvaca` and open Settings › Users & Roles
   (`/index.php/publicknowledge/en/management/settings/access`), tab
   "Roles".
2. Press "Create New Role", choose "Author" in "Permission level", type
   "Photographer" in "Role Name" and "PHO" in "Abbreviation", and press
   "OK".
3. Open submission 17, "Antimicrobial, heavy metal resistance and plasmid
   profile …" [OMP: 5, "Bomb Canada and Other Unkind Remarks in the
   American Media"; OPS: 17], which is published, then "Contributors".
   Press "Edit" on its only contributor, Vajiheh Karbasizaed [OMP:
   Chantal Allan], choose "Photographer" under "Contributor's role" and
   press "Save".
4. Do the same on submission 1, "The Signalling Theory Dividends …", for
   Amina Mansour, one of its three contributors. Stay on the version it
   opens on, the second, which is unpublished. [OMP: 14, "From Bricks to
   Brains …", Brian Dupuis; OPS: 2, "The Facets Of Job Satisfaction …",
   Urho Kekkonen; both have one version, published.]
5. Back on the "Roles" tab, press the arrow on the "Photographer" row,
   then "Remove", then "OK".
6. Open "Contributors" of both submissions again, in the same versions.
7. As a visitor, open the first item's page
   (`/index.php/publicknowledge/en/article/view/17`; `…/catalog/book/5`;
   `…/preprint/view/17`) and the list that holds it
   (`…/issue/view/1`; `…/catalog`; `…/preprints`).

**Expected.** Step 5 refuses the removal and says that contributors hold
the role, as it refuses a role that users hold ("Can't remove Author
role. Currently 20 user(s) is/are assigned to it."). Both contributors
stay.

**Observed.** Step 5 asks:

```
You are about to remove this role from this context. This operation will also delete related settings and all the users assignments to this role. Do you want to continue?
```

After "OK" the notice reads "Photographer role removed." In step 6 the
first submission's list of contributors is empty, and Amina Mansour is
gone from the second version of submission 1. Its first version, where
Amina Mansour kept the role "Author", still has all three contributors.
In step 7 the item's page goes from its title
straight to the abstract, and the list shows the item with no author
line.

On a site upgraded from 3.3 (the `stable-3_3_0` dataset upgraded to 3.5;
submission 1 has no Amina Mansour there, so use its second contributor,
named "Lorem Ipsum"), "OK" in step 5 answers HTTP 500. The window stays open and shows no
message. The server log reads (PHP 8.3, PostgreSQL):

```
PHP Fatal error: Uncaught PDOException: SQLSTATE[23503]: Foreign key violation: 7 ERROR: update or delete on table "user_groups" violates foreign key constraint "authors_user_group_id_foreign" on table "authors"
```

After a reload the role is still on the "Roles" tab, without its name.
The contributors of steps 3 and 4 are still there, with no role beside
their names.

## Cause

`UserGroupGridHandler::removeUserGroup()` (lib/pkp
`controllers/grid/settings/roles/UserGroupGridHandler.php`, line 355)
decides whether a role may go. It refuses when users hold the role
(`$userGroup->userUserGroups()->count()`) and when the role is a default
one. It never looks at contributors, although on 3.5 a contributor's role
is a user group too (`authors.user_group_id`). The check has counted only
users since it was written in 2014
([d8f96f4249](https://github.com/pkp/pkp-lib/commit/d8f96f4249c18749e5bbd7bc20361332779c33af)).

`$userGroup->delete()` then removes the row from `user_groups`, and the
database acts on the contributors:

- **Installed on 3.4 or later**: 79ebd6d9d4 made `authors.user_group_id`
  a foreign key with `onDelete('cascade')`
  (`classes/migration/install/SubmissionsMigration.php`, line 111), so
  the contributors are deleted with the role. Before that commit they
  were left pointing at a role that no longer existed.
- **Upgraded from 3.3**: the same commit's upgrade migration
  (`classes/migration/upgrade/v3_4_0/I6093_AddForeignKeys.php`) creates
  the key without the cascade, so the database refuses. On 3.5
  `SettingsBuilder::delete()` has by then deleted the role's settings,
  its name among them, and no transaction puts them back.

Reach:

- All three apps on 3.5, on both kinds of site (on screen). 3.4 has the
  same check, and the same key: with the cascade on a new install,
  without it on an upgraded site (code).
- No other screen removes a single role (code).
- On `main` a contributor's role is no longer a user group: contributor
  roles have a table and a settings screen of their own
  (`pkp/pkp-lib#11765`). The "Photographer" of step 2 is not offered to a
  contributor there, and "Delete Role" on a contributor role in
  use is refused: "One or more contributors are using this role. Change
  the role to another before delete." (on screen).

## Proposed fix

Refuse the removal while a contributor holds the role, beside the two
refusals `removeUserGroup()` already makes. `main` does the same for its
contributor roles (`ContributorRoleController::delete()`). The diff is
[fix-stable-3_5_0.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/removed-author-role-deletes-contributors/fix-stable-3_5_0.diff),
three files in lib/pkp. Its core:

```diff
+            } elseif (Repo::author()->getCollector()->filterByUserGroupIds([$userGroup->id])->getCount() > 0) {
+                // Can't delete while a contributor holds the role:
+                // the database deletes the contributor with it.
+                $notificationMgr->createTrivialNotification(
+                    $user->getId(),
+                    Notification::NOTIFICATION_TYPE_WARNING,
+                    ['contents' => __(
+                        'grid.userGroup.cantRemoveUserGroupWithContributors',
+                        ['userGroupName' => $userGroup->getLocalizedData('name')]
+                    )]
+                );
             } else {
```

`filterByUserGroupIds()` is a new filter on the author `Collector`,
written like its `filterByPublicationIds()`. The new notice reads "Can't
remove {$userGroupName} role. One or more contributors are using it.
Change their role to another first."

The filter counts every contributor row with the role, whatever the
version or the state of the submission: an old version, a declined or an
unfinished submission also blocks the removal. That is right, because
the removal would delete those rows too.

The fix was tried on 3.5, on OJS, OMP and OPS. Step 5 shows the new
notice, and the role and both contributors stay. A role nobody holds is
still removed, and so is one whose contributor was first given another
role. "Author" and "Translator" are refused with the same words as
before. On OJS upgraded from 3.3, the notice takes the place of the
server error and the role keeps its name.

**Alternatives**

- A key that empties the contributor's role instead of deleting the
  contributor (`onDelete('set null')`): a schema change on a stable
  branch, and it leaves contributors without a role.
- A check on the `UserGroup` model's own delete: today only this handler
  deletes a single role, and its other two refusals, with their notices,
  are already there. The model could stop the delete but not tell the
  manager why.
- A question that names the contributors and then deletes them: a
  published item's authors should not go with a settings change.

**What goes with it**

- `pkp/pkp-lib#9250` asks for the missing cascade on upgraded sites, so
  that a journal can be removed there. Without this fix, that change
  turns the server error on those sites into the silent loss. This fix
  should go in first or together with it.
- Translations: 3.5 shows a string its language lacks as
  `##grid.userGroup.cantRemoveUserGroupWithContributors##` (code), so the
  other languages need the string soon after.
- Not in the diff: telling the manager which submissions have a
  contributor with the role. The new filter can supply them, and naming
  them in the notice would save the manager a search.
- Backport to 3.4: the filter and the string apply as they are. The
  handler's part of the diff does not, and has to be adapted: 3.4 already
  imports `Repo`, and uses `PKPNotification` in place of `Notification`,
  `$userGroup->getId()` in place of `$userGroup->id`, and
  `getLocalizedName()` in place of `getLocalizedData('name')`.
- Data: contributors already deleted can only come from a database
  backup. A role that lost its name on an upgraded site is named again in
  its "Edit" window.
- Guard: an e2e scenario on the 3.5 "Roles" tab, where a role held by a
  contributor is refused and the contributor is still listed.

Small: one more refusal in the handler, a filter and an English string,
all in lib/pkp.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/removed-author-role-deletes-contributors/walk.js)
  (helpers in `lib.js` beside it). It names the role "ir1231a
  Photographer". From a pkp-e2e checkout:
  `PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature <f> --dataset <n> --reset`,
  then
  `PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=<f> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/removed-author-role-deletes-contributors/walk.js`.
  `PKP_E2E_DATASET_BRANCH=stable-3_3_0` in front of the first command
  loads the 3.3 dataset and upgrades it. `MODE=nb` walks the removals the
  fix must leave as they were, and the way round. `MODE=rename`, run
  after the Steps on an upgraded site, names the role again. `MODE=twin`
  (OJS `main`) is the "Delete Role" of a contributor role in use.
- Walked 2026-12-31 on PostgreSQL, pkp/datasets `bb3985ed` (2026-12-30):
  the Steps on OJS, OMP and OPS, on 3.5, on 3.5 upgraded from 3.3 and on
  `main`; `MODE=rename` on OJS only. Each version's contributors were
  also read in the database before and after (read only), and submission
  1's first version there alone.
- Fix trial:
  `PKP_E2E_LINE=stable-3_5_0 node bin/try-fix.js apply shared/playwright/checks/issues/removed-author-role-deletes-contributors/fix-stable-3_5_0.diff ojs omp ops`,
  the Steps and `MODE=nb`, then `revert`; `MODE=nb` was also walked
  without the fix, with the same outcome. On the upgraded site the fix was
  tried on OJS only.
- Tips: `stable-3_5_0` ojs 1838d13871, omp 079b6c4f8, ops 807f78b9f5,
  lib/pkp 8b5600c3fc; `main` ojs 8de502dab7, omp 767166696, ops
  824447c283, lib/pkp df3295ba5e; `stable-3_4_0` lib/pkp 9291a7c93e;
  `stable-3_3_0` lib/pkp 5dcf8d6e51.
- Code read on 3.4: `removeUserGroup()`, the two migrations above, and
  `EntityDAO::deleteById()`, which deletes the `user_groups` row in one
  statement. So a refused removal on an upgraded 3.4 site leaves the
  role's name alone.
- Code read on 3.3: `UserGroupGridHandler::removeUserGroup()` makes the
  same two checks, and `UserGroupDAO::deleteById()` leaves the `authors`
  rows. The public page reads them without the role
  (`PKPAuthorQueryBuilder`), so the credit stays. The editor's
  "Contributors" list joins the role (`AuthorDAO::getByPublicationId()`),
  so it leaves the contributor out.
- Introduced: `git log -L` on the key's line in `SubmissionsMigration`.
  GitHub's API names no pull request for the commit.
- Code read on 3.5 for who holds the role: submitting
  (`PKPSubmissionController::add()`) offers only roles the user holds, and
  gives an author without one the first Author-level role as a user. The
  contributor's window and the Native XML import
  (`NativeXmlPKPAuthorFilter`) set the contributor's role alone.
- Upstream search (2026-12-31): pkp/pkp-lib, pkp/ojs, pkp/omp and
  pkp/ui-library, issues and PRs, by the symptom's words and by
  `removeUserGroup`, `cantRemoveUserGroup`, `UserGroupGridHandler` and
  `authors_user_group_id_foreign`. `pkp/pkp-lib#12391` (closed as a
  duplicate of `pkp/pkp-lib#9250`) is about the missing cascade when a
  journal is removed, not about a role.
- Not checked: MySQL (the key is the same); the steps on 3.4 and 3.3;
  the notice in another language.
