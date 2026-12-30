# Users XML Plugin drops the "Preferred Public Name", so moved users show given and family name only

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP (OPS has no Users XML Plugin)
  - 3.5: OJS, OMP
  - 3.4: OJS, OMP (code)
  - 3.3: OJS, OMP (code)
- **Introduced** `pkp/pkp-lib#3671` for `pkp/pkp-lib#2958` · [80509c4e01](https://github.com/pkp/pkp-lib/commit/80509c4e01c39af367749cd5cb101cdc64e0de3c) · 2018-05-06, merged 2018-06-09 · Bozana Bokan (bozana)
- **Upstream** pkp/pkp-lib#6572 (open), this report's origin; no pull request names it
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#6572`
- **Checked** 2026-12-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A manager moves users to a journal or press on another install by
exporting them with the Users XML Plugin and importing the file there.
The "Preferred Public Name" a user set in their Profile is not in the
file. The account the import creates shows the given and family name
instead, and nothing says that the name is missing. From 3.5 on, the
public sees it on the "Editorial Masthead".

After the import, each user can type the name again in their Profile, or
the Site Administrator in "Edit User" (on 3.4 and 3.3, a manager too).

A move between two journals of the same install loses nothing: the
account is already there and keeps its name. The same holds for a user
who already has an account on the other install. The names of an
article's or book's contributors are stored separately and are not part
of this file.

## Impact

- **Lost**: the name, in every language, for each account the import
  creates.
- **Who**: users who have set a "Preferred Public Name" and are moved to
  an install where they have no account yet. On 3.4 and 3.3, which have
  no such masthead, only staff and the recipients of emails see the wrong
  name.
- **Way round**: only after the import, one user at a time. The name
  cannot be written into the file by hand, because the format has no place
  for it and the import refuses the file.

Medium: the loss is silent and shows on a public page, but it is one
optional field and can be put right on screen.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, OJS or OMP. `minoue` (Minoti
  Inoue) is a Section editor (OMP: Series editor), and `rvaca` the
  manager.
- One install is enough: step 4 gives the exported account another
  username and email address, so that the import creates a new account, as
  it would on another install.

1. Sign in as `minoue` and open Profile › "Identity". In "Preferred Public
   Name", type "Dr. Minoti Inoue-lt30j" in the English box and "Dre Minoti
   Inoue-lt30j" in the French one. Press "Save".
2. Open the public page `/index.php/publicknowledge/en/about/editorialMasthead`.
   It lists "Dr. Minoti Inoue-lt30j". [3.4 and 3.3 do not have this page:
   skip steps 2 and 6, and read the name in step 7.]
3. Sign in as `rvaca`. Open Tools › "Users XML Plugin" › "Export Users",
   tick the row of `minoue@mailinator.com` and press "Export Users". A
   file downloads.
4. Open the file in a text editor and replace every `minoue` with
   `minoue2`.
5. On "Import Users", upload the edited file and press "Import Users". On
   PHP older than 8.4 the "Results" tab is headed "Import/Export errors:"
   and says that the password of `minoue2` could not be imported as is.
   The account is created all the same; that message is a separate fault,
   [U63 A16](https://github.com/pkp/e2e/blob/main/docs/issues/U63-A16-users-import-resets-passwords-below-php84.md).
6. Open the page of step 2 again.
7. Sign in as `admin`. Open Administration › "Hosted Journals" (OMP:
   "Hosted Presses"), press the arrow beside the journal, then "Settings
   wizard", and open the "Users" tab. Search for `minoue2`, press the
   arrow beside the user and then "Edit User".

**Expected**: the file of step 3 holds the preferred public name in both
languages. Step 6 lists the imported account as "Dr. Minoti Inoue-lt30j"
too, and step 7 shows the name in both "Preferred Public Name" boxes.

**Observed**: the file holds the given names and family names, and
"Inoue-lt30j" appears nowhere in it. Step 6 lists both accounts:

```
2026 – Minoti Inoue
Japan

2026 – Dr. Minoti Inoue-lt30j
Kyoto University
```

In step 7, both "Preferred Public Name" boxes are empty.

The line under the imported account's name can read "Japan" or "Kyoto
University". That is a separate fault: the import keeps only one language
of an affiliation, the first one written in the file.

Control: after step 3, `admin` creates a second journal on the same
install and imports the unedited file there. The account keeps its name,
and the second journal's masthead lists "Dr. Minoti Inoue-lt30j".

## Cause

The users file has a fixed list of fields, written out in three places of
`lib/pkp/plugins/importexport/users/`, and the preferred public name is in
none of them:

- `PKPUserUserXmlFilter::createPKPUserNode()`
  (`filter/PKPUserUserXmlFilter.php`, lines 93–139) writes the account's
  fields one by one. It calls `getGivenName()` and `getFamilyName()`, never
  `getPreferredPublicName()`.
- `UserXmlPKPUserFilter::parseUser()` (`filter/UserXmlPKPUserFilter.php`,
  lines 103–217) reads them back, with no case for the name.
- The `user` type of `pkp-users.xsd`, which every imported file is checked
  against, has no element for it.

`pkp/pkp-lib#3671` replaced the first, middle and last name with the
given and family name, and updated the users file for them. The same pull
request added the preferred public name to accounts and to the profile
forms, but not to the file.

Reach:

- "Export Users", "Export All Users" and OJS's command-line users export
  and import run the same two classes (read in the code, apart from
  "Export Users").
- `Identity::getFullName()` prefers this name, so its loss also shows in
  emails, the editors' lists and, on OJS `main`, reader comments (read in
  the code).
- When the username and email belong to an account that already exists,
  `parseUser()` adds the file's roles to it and leaves its profile alone,
  as the control shows.
- The Native XML Plugin drops a contributor's "Preferred Public Name" in
  the same way, in OJS, OMP and OPS (read in the code; no issue filed yet).

## Proposed fix

Add the name to the users file as an optional element, one per language,
and write and read it in the two filters
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/users-xml-drops-preferred-public-name/fix.diff)):

```diff
 // pkp-users.xsd, type "user", after "username"
+<element name="preferred_public_name" type="pkp:localizedNode" minOccurs="0" maxOccurs="unbounded" />

 // PKPUserUserXmlFilter::createPKPUserNode(), after the username
+$this->createLocalizedNodes($doc, $userNode, 'preferred_public_name', $user->getPreferredPublicName(null));

 // UserXmlPKPUserFilter::parseUser()
+case 'preferred_public_name':
+    $locale = $n->getAttribute('locale');
+    if (empty($locale)) {
+        $locale = $site->getPrimaryLocale();
+    }
+    $user->setPreferredPublicName($n->textContent, $locale);
+    break;
```

This is how the file already carries the signature and the biography, the
other optional texts with several languages.

Tried on `main`, OJS and OMP: the steps show the Expected. Users without a
preferred public name still export and import as before, from a file that
does not hold the new element.

**For the team to decide: older installs refuse the new files.** The
import checks the whole file against its own `pkp-users.xsd` before it
reads any user. Once one user in the file has the name, an install without
the fix therefore imports nobody and shows an empty "Results" tab. Today
it imports everyone and loses only the name.

- On `main` this costs nothing. `main` and 3.5 already refuse each other's
  users files, because the `show_title` element of a role is required on
  3.5 and unknown on `main`.
- On 3.5 it does: a file from a release with the fix would not import into
  an earlier 3.5 release, where today it does.

We recommend the whole fix on `main`, and two steps on 3.5: first the
schema and the import, and the export one release later. By then an
install on the release in between accepts the new files; only older ones
refuse them. The cost is a second small pull request, and one more release
in which 3.5 exports leave the name out. Shipping all three parts to 3.5
at once is simpler, and defensible if managers are told to update both
installs before a move.

**Alternatives**:

- Put the element in the `identity` type of `pkp-native.xsd`, which users
  and contributors share. This is the better place if the contributors'
  gap is fixed in the same change. Without that, Native XML files could
  hold the name while their import skips it.

**What goes with it**:

- The import copies the given name, family name and affiliation into the
  site's primary language when the file has no given name in it. The diff
  does not copy the preferred public name, which is optional in every
  language; such an account shows its given and family name in that
  language, as an account does whose user left that box empty.
- "Preferred Avatar Initials", on the same Profile tab, are not in the
  users file either. The diff leaves them out.
- Stored data cannot be repaired: neither the account nor the old file
  holds the name.
- Backport: the diff applies to 3.5 as it is and to 3.4 with shifted
  lines; 3.3 needs it by hand in the `.inc.php` files.
- Guard: an e2e scenario that exports and imports a user with a
  "Preferred Public Name" in two languages.

Small: about ten lines in one plugin, and a test.

## Evidence

- **Kept script**:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/users-xml-drops-preferred-public-name/walk.js)
  (helpers in `lib.js` beside it), on an install freshly loaded from the
  default dataset: `node bin/probe.js all <walk.js> [steps|same-site|neighbour]`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. `steps` takes the
  Steps, `same-site` the control. `neighbour` checks what the fix must
  leave alone: a user without the name, and an account that already
  exists.
- **Walked** 2026-12-30 on PostgreSQL and PHP 8.3 (pkp/datasets
  `c2e54fb`, 2026-12-29): `steps` and `same-site` on OJS and OMP at `main`
  and `stable-3_5_0`; `neighbour` on `main`, with the fix and without.
  MySQL not checked (nothing here depends on the database).
- **A file that holds the element, without the fix** (walked on `main`):
  the import request answers 500, and the server log reads "Element
  '{http://pkp.sfu.ca}preferred_public_name': This element is not
  expected." The empty "Results" tab is
  [U63 A13](https://github.com/pkp/e2e/blob/main/docs/issues/U63-A13-users-import-unreadable-file-empty-results.md).
- **`main` and 3.5 files**: the files exported in the walks, checked with
  PHP's `DOMDocument::schemaValidate()` against each version's
  `pkp-users.xsd`. Each version accepts its own and refuses the other's
  over `show_title`. Between 3.5.0-0 and the tip of `stable-3_5_0`,
  `pkp-users.xsd` has not changed, and `pkp-native.xsd` only in the
  keywords and other controlled terms of a publication.
- **Tips**: `main` OJS `8d2302c8f6`, OMP `b02d83db0`, pkp-lib
  `df3295ba5e`; `stable-3_5_0` OJS `1838d13871`, OMP `079b6c4f8`, pkp-lib
  `8b5600c3fc`; `stable-3_4_0` OJS `de05379a4d`, OMP `6647ac79c`, pkp-lib
  `9291a7c93e`; `stable-3_3_0` OJS `6cf2a862e6`, OMP `a7c77286c`, pkp-lib
  `5dcf8d6e51`.
- **3.4 and 3.3** (code): `preferredPublicName` is nowhere in pkp-lib's
  `plugins/`, while `Identity`, the user DAO and `IdentityForm` have it.
  The export filter and `pkp-users.xsd` were read on both. "Editorial
  Team", their public page about the editors, prints a text the manager
  types. "Edit User" is also on the manager's own Users & Roles page there
  (`templates/management/accessUsers.tpl`).
- **Introduced**: `80509c4e01` spells the name `preferedPublicName`;
  `379545ed6d` corrected it three days later. The users file was updated
  in `32d50e1a84`, of the same pull request.
- **Upstream** searched 2026-12-30 in pkp/pkp-lib, pkp/ojs, pkp/omp and
  pkp/ui-library, by the symptom's words and by `preferredPublicName`,
  `PKPUserUserXmlFilter`, `UserXmlPKPUserFilter` and `pkp-users.xsd`.
  `pkp/pkp-lib#4435` (closed) is about files from versions with the old
  name fields, a different matter.
- **Not driven**: "Export All Users", the command line, the contributors'
  gap in the Native XML Plugin, 3.4 and 3.3, and the fix on 3.5 or in two
  steps (a dry run of the patch applies on 3.5; on a copy of 3.4's files
  it applied in the right places).
