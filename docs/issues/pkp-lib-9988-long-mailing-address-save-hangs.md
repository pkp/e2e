# A long "Mailing Address" keeps a user's profile from being saved, and no message says why

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** no pull request, for Bugzilla entry 8563 · [ef85036ba1](https://github.com/pkp/pkp-lib/commit/ef85036ba1a11c7dda58e2ffc375e0509384bbd4) · 2014-02-20 · Michael Thessel (MichaelThessel)
- **Upstream** pkp/pkp-lib#9988 (open), this report's origin, which also asks for a visible limit on every text field that has one
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#9988`
- **Checked** 2026-12-29, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

When a user types a long postal address into "Mailing Address" on their
profile's "Contact" tab and presses "Save", the server fails. The page
shows a loading circle that never stops, "Save" stays grey, and no message
says that the address is the problem. The same happens to an administrator
who enters such an address in "Edit User".

Nothing typed on the tab is saved, the phone number or a new affiliation
included. The user can only reload, type everything again and guess that the
address must be shorter.

The limit is 255 characters, and the formatting the box adds behind the
scenes counts too. An address of eight lines with 223 visible characters is
already too long.

This report is about "Mailing Address" alone. The pkp issue it comes from
also asks for a visible limit on every field that has one; that wish is not
part of this report or of its effort.

## Impact

- **Lost**: what was typed on "Contact", or in the administrator's "Edit
  User" window, since it was opened. What was saved before stays.
- **Who**: any signed-in user with a long address, such as a department,
  school, faculty and university above the street, and administrators who
  enter one for someone else. Most addresses are shorter. The save is
  refused on PostgreSQL (walked), and on MySQL and MariaDB in strict mode,
  their default (read in the code). Without strict mode the address is saved
  cut short instead (read in the code).
- **Way round**: shorten the address, or put several parts on one line.

Medium: the save fails, but only on a narrow input in an optional box, and
there is a way round.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main` or `stable-3_5_0`: OJS, OMP or OPS,
  context `publicknowledge`.

Your own profile:

1. Sign in as `dbarnes`.
2. Open "Edit Profile" in the user menu
   (`/index.php/publicknowledge/en/user/profile`) and press the "Contact"
   tab.
3. In "Phone", type `555 0199`.
4. In "Mailing Address", type this address, pressing Enter between the
   lines:

   ```
   Department of Epidemiology and Community Health
   School of Population and Global Health
   Faculty of Medicine, Dentistry and Health Sciences
   University of Melbourne
   Level 4, Building 379
   207 Bouverie Street
   Carlton VIC 3053
   Australia
   ```

5. Press "Save".
6. Reload the page and press "Contact".

Another user's account:

7. Sign in as `admin` and open Administration › "Hosted Journals" ("Hosted
   Presses", "Hosted Servers") › the arrow beside the journal › "Settings
   wizard" › "Users".
8. Find `ccorino` (on OMP `aclark`), press the arrow beside the name and
   "Edit User", then "More User Details".
9. Type the same address in "Mailing Address" and press "OK".
10. Reload the page and open "Edit User" on the same user again.

**Expected**: both saves succeed, and the address and the phone number are
there after the reload.

**Observed**: after steps 5 and 9 the loading circle beside the button keeps
turning, the button stays grey and no message appears. Both requests fail:

```
POST /index.php/publicknowledge/$$$call$$$/tab/user/profile-tab/save-contact → 500
POST /index.php/publicknowledge/$$$call$$$/grid/settings/user/user-grid/update-user → 500
```

The server log, for each:

```
PHP Fatal error:  Uncaught PDOException: SQLSTATE[22001]: String data, right truncated: 7 ERROR:  value too long for type character varying(255)
```

After step 6 "Mailing Address" and "Phone" are empty. After step 10 "Mailing
Address" is empty.

Without its third line, the same address is saved in both places.

## Cause

`users.mailing_address` holds 255 characters (`string('mailing_address',
255)`, pkp-lib `classes/migration/install/CommonMigration.php`, line 80),
but both forms fill it from a rich-text box with no limit:
`templates/user/contactForm.tpl` line 38 and
`templates/common/userDetails.tpl` line 145.

What has to fit is the box's HTML, not the text the user sees. Each line
becomes a paragraph, `<p>…</p>`, followed by a line break: about nine more
characters a line. The address in the Steps is 293 characters long as the box
sends it.

The column has had this size since 2004. Commit `ef85036ba1` turned the plain
box into a rich-text one in 2014, for the biography and the mailing address
together, so the tags began to count. As plain text this address would have
fitted.

Nothing checks the length before the database does.
`ContactForm::__construct()` and `UserDetailsForm::attachValidationChecks()`
have no check for this field, and `mailingAddress` in `schemas/user.json` has
only `nullable`. The database refuses the `users` row, and the exception ends
the request.

The page stays silent because `AjaxFormHandler.submitForm()`
(`js/controllers/form/AjaxFormHandler.js`) disables the button, posts the
form with `$.post()` and handles only a successful answer. Any server error
on a form of this kind looks the same. That is a gap of its own, which this
report leaves out.

Reach (read in the code, except where the Steps cover it):

- "Add User" in the same administrator screen uses the same form.
- In "Edit User", `UserForm::saveUserGroupAssignments()` runs before the
  user is saved, so a role changed in the same window is kept although the
  rest is not.
- The Users XML import (`UserXmlPKPUserFilter`) writes `mailing_address`
  with no limit either.
- On MySQL and MariaDB the server's `sql_mode` decides, since the app sets
  none. The error in `pkp/pkp-lib#9988` is the strict-mode refusal. Without
  strict mode the address is cut to 255 characters, possibly inside a tag.
- OJS has a similar column, `institutional_subscriptions.mailing_address`
  (255 characters), behind boxes with no limit. Those boxes are plain text,
  so only an address of more than 255 typed characters is too long. The fix
  below leaves it out.

## Proposed fix

A proposal for the team: make the column `text`, as `users.gossip` already
is. That is the "Editorial Notes" box of the same "Edit User" window, also
rich text without a limit. The last widening of this kind is
`I12813_UpdateAuthorResponseAndSubmissionCommentTextType`
(`pkp/pkp-lib#12813`).

- `CommonMigration` creates the column as `text`.
- A new upgrade migration, `I9988_UserMailingAddressTextType`, changes it on
  existing installs.
- `dbscripts/xml/upgrade.xml` of OJS, OMP and OPS lists the migration.

```diff
-            $table->string('mailing_address', 255)->nullable();
+            $table->text('mailing_address')->nullable();
```

The full change is
[fix-ojs.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/long-mailing-address-save-hangs/fix-ojs.diff),
[fix-omp.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/long-mailing-address-save-hangs/fix-omp.diff)
and
[fix-ops.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/long-mailing-address-save-hangs/fix-ops.diff);
they differ only in `upgrade.xml`.

It was tried on `main` on all three apps. With the migration run on an
existing install, the steps end as expected in both places. The address of
the Steps without its third line fits the column today; it is saved and shown
the same with and without the fix.

The wider column fixes both forms and the XML import at once. Nothing depends
on the limit of 255: the column has no index, and the address is only
displayed or exported.

**Alternatives**:

- Refuse a long address in both forms with `FormValidatorLength` and a
  message. This is a smaller change with no migration, and it is what
  `pkp/pkp-lib#9988` asks for in general. But the check would count the
  tags, so a user with 223 visible characters would be told that the limit
  is 255. The XML import would still fail. Not tried.
- A `maxlength` on the box: the browser does not apply it to a rich-text
  editor.

**What goes with it**:

- No data repair: a refused address was never saved. One cut by a database
  without strict mode cannot be recovered.
- `users.billing_address` has the same size. No screen writes it, only the
  XML import, so the fix leaves it alone.
- Backport to 3.5: use one migration class for both branches, in the
  `v3_5_0` folder, in place of the `v3_6_0` class of the diffs. pkp-lib's
  `I12133_FixCategorySort` is done this way.
  - `stable-3_5_0` lists it in two blocks of each app's `upgrade.xml`:
    3.5.0.0 to 3.5.0.99, and 3.1.0.0 to 3.4.9.9. An install coming from 3.4
    or older runs only the second and would otherwise keep the short column.
  - `main` lists the same class once, in its 3.6 block (3.3.0.0 to 3.5.9.9),
    where the diffs list theirs. An install that already ran it on 3.5 runs
    it again without harm: the column is `text` already.
  - `CommonMigration` changes on 3.5 too, for new installs.
- 3.4 and 3.3 are left as they are; those installs get the wider column when
  they upgrade to a version that has the fix.
- A test: save the address of the Steps on "Contact", reload and read it
  back.

Medium: it needs an upgrade migration, listed in three apps.

## Evidence

- Kept script:
  [`walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/long-mailing-address-save-hangs/walk.js)
  (no argument: the Steps; `nb`: the address without its third line):
  `PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js all shared/playwright/checks/issues/long-mailing-address-save-hangs/walk.js [nb]`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. It opens the profile by
  its address, not through the user menu, and reads each screen five seconds
  after the button is pressed. The address without its third line was walked
  on `main` only.
- Walked on PHP 8.3 and PostgreSQL, each install freshly loaded from
  pkp/datasets `c8c71fe3` (2026-12-28):
  - main: OJS `8d2302c8f6`, OMP `b02d83db0`, OPS `e3793c3433` (lib/pkp
    `df3295ba5e`);
  - stable-3_5_0: OJS `1838d13871`, OMP `079b6c4f8`, OPS `807f78b9f5`
    (lib/pkp `8b5600c3fc`).
- Fix tried on `main` with
  `node bin/try-fix.js apply shared/playwright/checks/issues/long-mailing-address-save-hangs/fix-<app>.diff <app>`,
  then reverted. The migration's `up()` was run alone with
  [`run-migration.php`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/long-mailing-address-save-hangs/run-migration.php),
  since `tools/upgrade.php` skips an install already at this version. A whole
  upgrade and a new install with the fix were not run, nor was the shared
  `v3_5_0` class proposed for a backport.
- Backport, code: `upgrade.xml` of OJS, OMP and OPS on `stable-3_5_0` and
  `main`, at the tips above.
- 3.4 and 3.3, code: lib/pkp `stable-3_4_0` `9291a7c93e` and `stable-3_3_0`
  `5dcf8d6e51` have the 255-character column (`CommonMigration`), the
  rich-text box with no limit in both templates, and no length check in
  `ContactForm` or `UserDetailsForm`.
- Introduced: `git log -S` on the box's `rich=true` in pkp-lib's templates
  ends at `ef85036ba1`, in `templates/common/userDetails.tpl`; `90a749ab58`
  (2015, `pkp/pkp-lib#478`) moved the profile's copy to `contactForm.tpl`.
  The column was already 255 in OJS `647050ed35` (2004), behind a box with no
  limit, so a longer plain address was too long before 2014 as well.
- Upstream search 2026-12-29 (pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops,
  pkp/ui-library; `mailing_address`, "Data too long for column", "value too
  long for type character varying", "mailing address too long",
  `ContactForm`): only `pkp/pkp-lib#9988` is about this field.
- Not checked: MySQL and MariaDB (the error there is from
  `pkp/pkp-lib#9988`), "Add User", the XML import, the OJS institutional
  subscription's address, and which other short columns have a box with no
  limit.
