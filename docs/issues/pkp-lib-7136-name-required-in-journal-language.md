# Profile and "Edit User" refuse to save until the name is typed in the journal's language too

- **Severity** medium
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code; mostly for users working in the journal's language, see Reach)
  - 3.3: OJS, OMP, OPS (code; the same)
- **Introduced** `pkp/pkp-lib#3671` for `pkp/pkp-lib#2958` · [32d50e1a84](https://github.com/pkp/pkp-lib/commit/32d50e1a846d8c9493ec6a1f24661aa0b28371d7) · 2018-03-12 · Bozana Bokan (bozana); refuses users of every interface language since `pkp/pkp-lib#12545` for `pkp/pkp-lib#12540` · [64cb8cddd1](https://github.com/pkp/pkp-lib/commit/64cb8cddd1815e430ae4d187735c4280fe06c5ac) (3.5), [e569f91d33](https://github.com/pkp/pkp-lib/commit/e569f91d3378e7c8ab53c43f169f1fc118c02427) (`main`) · 2026-04-09 · Jarda Kotěšovec (jardakotesovec)
- **Upstream** pkp/pkp-lib#7136 (open), this report's origin; no pull request names it. pkp/pkp-lib#5136 (open), the same double requirement, asking that the journal's language be the one required. pkp/pkp-lib#12540, which describes it and leaves it for later (see Proposed fix). pkp/pkp-lib#4929 (open), covering "Suggest" for the username on the same forms
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `pkp/pkp-lib#7136`
- **Checked** 2026-12-30, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

On a journal whose primary language is not the site's (a French journal
on an English site), a user changes something on Profile › "Identity"
and presses "Save". If their name is stored in English only, the save is
refused: "This field is required." appears under an empty French "Given
Name" box. The Site Administrator gets the same refusal in "Edit User",
whatever they came to change, and an editor cannot save "Create New
Reviewer" without the given name in both languages.

The browser asks for the name in the journal's language, and the server
asks for it in the site's. Which of the two should be required is open:
the team has written down both answers. This report recommends the
site's language (see "For the team to decide").

Typing the given name in the French box as well lets the save through,
and it is then stored as the user's French name.

## Impact

- **Lost**: no stored data. The user's change waits until they type
  their name a second time, for a language they may not use.
- **Who**: on sites where a journal's primary language differs from the
  site's, any user without a name in the journal's language, until they
  add one. People join that group today: whoever registers on the French
  journal with the interface in English gets an English name only, and
  their first save of "Identity" is refused. Users from before the
  journal changed its primary language are in it too.
- **Also**: the Site Administrator in "Edit User" for each such user (on
  `main` and 3.5 only the administrator's Settings Wizard has that form;
  on 3.4 and 3.3 Journal Managers have it in Users & Roles), and editors
  each time they create a reviewer.
- **Since when**: until April 2026 (3.5.0-4) it was mostly users working
  in the journal's language who were refused. Now it is everyone.
- **Way round**: type the given name in the journal's language too.

Medium: an ordinary save is refused, with a way round on screen.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, OJS (OMP and OPS the same, with
  "press" or "server" for "journal"), journal `publicknowledge`. English
  is the primary language of the site and of the journal, and both also
  have French.
- The author `ccorino` (OMP: `aclark`), whose name the dataset stores in
  English only.

The journal takes French as its primary language:

1. Sign in as `admin` and open the journal's Settings › Website ›
   "Setup" › "Languages".
2. Under "Website Languages", select "Primary locale" on the French row.
   The notice reads "Locale settings saved."

[On 3.4 and 3.3, switch the interface to French before steps 3, 7 and 8;
the labels quoted below are then in French.]

"Edit User" [on 3.4 and 3.3 the journal's Users & Roles page has the same
list]:

3. Open Administration › "Hosted Journals", press the arrow beside
   "Journal of Public Knowledge", then "Settings wizard", and open the
   "Users" tab.
4. Search for `ccorino`, press the arrow beside the user and then "Edit
   User".
5. Change nothing and press "OK".

Profile:

6. Sign in as `ccorino` and open
   `/index.php/publicknowledge/en/user/profile` [3.4 and 3.3:
   `/index.php/publicknowledge/user/profile`], tab "Identity".
7. Click into "Preferred Public Name", type "Name lt30h" in the English
   box that opens under it, and press "Save".

"Create New Reviewer" (OJS and OMP):

8. Sign in as `dbarnes` and open submission 12, "Sodium butyrate improves
   growth performance…" (OMP: 2, "The West and Beyond…"). Press "Add
   Reviewer", then "Create New Reviewer".
9. Type "Nadia" and "Okafor-lt30h" in the French "Given Name" and "Family
   Name" boxes, "nadia-lt30h" as the username and
   "nadia-lt30h@mailinator.com" as the email address, and press "Add
   Reviewer".
10. Open the form again, type the same names in the English boxes only,
    the same username and email address, and press "Add Reviewer".

**Expected**: step 5 closes the window with the notice "User edited.".
Step 7 shows "Your changes have been saved.". The reviewer form requires
the name in one language, the one it marks as required. With the rule
recommended here that is English, and step 10 creates the reviewer.

**Observed**: at steps 5, 7 and 10 the form stays open, no request is
sent, and this message shows under the empty French "Given Name" box,
with the English name in the box below it:

```
This field is required.
```

At step 9 the form is sent and refused with the notice "A given name is
required. (English)", while only the French box, filled in, is in view.

Control: before step 2, another author with an English name only
(`cmontgomerie`; OMP: `afinkel`) saves the same change on "Identity".

## Cause

The server requires a user's given name in the site's primary language.
The constructors of three forms say so in a comment ("the site primary
locale is the required default locale"), and their server check uses
that language:

- `IdentityForm` (`lib/pkp/classes/user/form/IdentityForm.php`, lines
  36–43)
- `UserDetailsForm`
  (`lib/pkp/controllers/grid/settings/user/form/UserDetailsForm.php`,
  lines 69–71 and 115)
- `CreateReviewerForm`
  (`lib/pkp/controllers/grid/users/reviewer/form/CreateReviewerForm.php`,
  lines 50–56)

They only add that language to the form's list
(`addSupportedFormLocale()`), and never make it the form's required
language. `Form::__construct()` (`lib/pkp/classes/form/Form.php`, lines
80–89) therefore keeps its default, the journal's primary language.
`templates/form/textInput.tpl` shows that language's box first and marks
it `required`, so the browser demands a name the server does not ask
for. The box the server does need is in the pop-up under it, unmarked.

Before `pkp/pkp-lib#12540` the first box was in the language of the
interface. A user working in English on the French journal then had the
English box first, and the empty French one in the closed pop-up, where
the browser's check skips it. They were refused only if they pressed
"Save" straight from "Given Name", with the pop-up still open.
`pkp/pkp-lib#12540` put the form's required language first, which is
right for the journal's own content. On these three forms that language
is the journal's, so the empty French box is now always in view and
always refuses the save.

`textInput.tpl` lines 50–51 add a second source: they also mark the
pop-up box of the journal's primary language as required, whatever
language the form requires. That is the fault of
[pkp-e2e#806](https://github.com/pkp/e2e/issues/806).

Reach:

- Profile › "Identity", "Edit User" and "Create New Reviewer": walked.
- 3.4 and 3.3: with the interface in the journal's language, as on
  `main`; with another interface, only when "Save" is pressed while the
  "Given Name" pop-up is open (code).
- A reviewer created from an author's suggestion (3.5 and `main`): the
  form is filled with the names in the languages the author typed. With
  French alone the server refuses it, as at step 9 (code).
- "Add User" on the wizard's "Users" tab: the same `UserDetailsForm`
  (code).
- "Delete" beside a connected ORCID iD on "Identity" submits the same
  form, so it is refused too (code).
- A profile whose English name is emptied is refused by the server with
  "A given name is required. (English)" shown under the French box, which
  is filled in (walked).
- Every other legacy form with a required multilingual box requires the
  journal's or the submission's language, as it should; OMP's format and
  chapter forms are pkp-e2e#806 (code).

## Proposed fix

Recommended: make the site's primary language the required language of
the three forms, and let the template read the required language from
the form
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/name-required-in-journal-language/fix.diff)):

```diff
 // IdentityForm, CreateReviewerForm (UserDetailsForm: $request->getSite())
         $this->addSupportedFormLocale($site->getPrimaryLocale());
+        $this->setDefaultFormLocale($site->getPrimaryLocale());

 // Form::fetch()
                 'formLocale' => $this->getDefaultFormLocale(),
+                'formRequiredLocale' => $this->getRequiredLocale(),

 // textInput.tpl, lines 50–51
-{if $FBV_required && $thisFormLocale === $primaryLocale} required aria-required="true"{/if}
-{if $FBV_validation && $thisFormLocale === $primaryLocale} validation="{$FBV_validation|escape}"{/if}
+{if $FBV_required && $thisFormLocale === $formRequiredLocale} required aria-required="true"{/if}
+{if $FBV_validation && $thisFormLocale === $formRequiredLocale} validation="{$FBV_validation|escape}"{/if}
```

`setDefaultFormLocale()` is how `SubmissionFilesMetadataForm` and OMP's
`ChapterForm` already declare a language of their own. The browser then
asks for what the server checks, in the first box.

The three lines in the forms can go in without pkp-e2e#806: with them
alone, steps 5, 7 and 10 show the Expected (tried on OJS). One case then stays: a user
who changes their "Given Name" and presses "Save" at once, with the
pop-up still open, is refused for the empty French box. The `Form` and
`textInput.tpl` lines, the same as in pkp-e2e#806, cure that too.
Whichever fix lands second drops them.

Tried whole on `main`, all three apps: steps 5, 7 and 10 show the
Expected. Two refusals that must stay were tried with and without the
fix, and both stay: a navigation menu item titled in English only, and a
profile whose English name is emptied. The profile's message moves from
the French box to the English one, where it belongs.

**For the team to decide**: which language a user's name is required in.
The browser and the server have to agree either way.

- The site's: in `pkp/pkp-lib#7136` bozana writes that nothing should
  happen when a journal changes its language, "because the user data are
  required for site primary locale". The server checks it, and
  `pkp/pkp-lib#12513` made sure of it in 2026: accepting an invitation
  fills an empty site-language name from the journal's, and the upgrade
  migration `I12513_MissingSiteLocaleUserNames` does so for stored users.
- The journal's: `pkp/pkp-lib#12540` proposes, for later, to set the user
  forms up like the journal's other forms, with the site's language only
  offered and filled by a copy, because people expect to follow the
  journal's setting. `pkp/pkp-lib#5136` asks for the same. The copy was
  put off for more research.

The site's language is recommended because it is the name every user is
meant to have, on every journal of the site, so nobody already
registered is refused. With the journal's, everyone in "Who" above still
is, until they type a second name. Its cost: a French journal's editor
must give a new reviewer's name in the English box, also when an author
suggested the reviewer in French only. Copying the French name into an
empty English one on "Create New Reviewer" and "Add User" would remove
that cost, and can follow later.

**Alternatives**:

- Require the journal's language and copy the name to the site's: the
  second answer above. The server checks of the three forms change too,
  and registration has to store the name in the journal's language as
  well, or newcomers keep being refused.
- Copy every user's name into the new language when a journal's primary
  language changes, as `pkp/pkp-lib#7136` asks: it misses everyone who
  registers later with the interface in another language.
- Take back the `pkp/pkp-lib#12540` line in `Form`: users working in the
  journal's language are still refused, and every other form again
  requires two languages from anyone working in another one.

**What goes with it**:

- The multilingual boxes of the three forms open on the site's language,
  with the journal's in the pop-up. The other Profile tabs keep the
  journal's language first.
- "Suggest" reads the name from the site-language boxes, which are then
  the ones in view, so it also answers `pkp/pkp-lib#4929`.
- No stored data to repair.
- Backport: the diff applies to 3.5 and, with small offsets, to 3.4. 3.4
  and 3.3 also need the line of `pkp/pkp-lib#12540` that makes
  `Form::setDefaultFormLocale()` set `requiredLocale`. It changes the
  required language of the forms that already call that method there
  (`SubmissionFilesMetadataForm`, `PKPAuthorForm`, OMP's `ChapterForm`,
  and on 3.3 `PKPSubmissionSubmitStep3Form`), so those need a check. On
  3.3 the PHP lines are redone by hand in the `.inc.php` files.
- Guard: an e2e scenario saving "Identity" and "Edit User" for a user
  named in the site's language only, on a journal with another primary
  language.

Small: six changed lines, written and tried, and a test. The other answer
to the question above would be more work.

## Evidence

- **Kept script**:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/name-required-in-journal-language/walk.js)
  (helpers in `lib.js` beside it), on an install freshly loaded from the
  default dataset: `node bin/probe.js all <walk.js> <mode>`, with
  `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. Modes: `steps` (1–7),
  `reviewer` (8–10), `register`, `name`, `neighbour`.
- **Walked** 2026-12-30 on PostgreSQL and PHP 8.3 (pkp/datasets
  `c2e54fb`, 2026-12-29), at `main` and `stable-3_5_0`: the Steps on OJS,
  OMP and OPS (8–10 on OJS and OMP), and a newcomer registering on the
  French journal with the interface in English, on all three: the name is
  stored in English only, and their first save of "Identity" is refused.
  MySQL not checked (nothing here depends on the database).
- **Fix**: `node bin/try-fix.js apply <fix.diff> ojs omp ops`. The lines
  of the three forms alone, and the "Given Name" case with the pop-up
  open (`name`), were tried on OJS.
- **Before `pkp/pkp-lib#12540`**: on OJS `main` with its one line in
  `Form::__construct()` taken back
  (`$this->defaultLocale = Locale::getLocale()`), steps 5 and 7 saved
  with the interface in English. A changed "Given Name" saved at once was
  refused. With the interface in French, "Identity" showed the empty
  French box first and required.
- **Tips**: `main` OJS `8d2302c8f6`, OMP `b02d83db0`, OPS `e3793c3433`,
  pkp-lib `df3295ba5e`; `stable-3_5_0` OJS `1838d13871`, OMP `079b6c4f8`,
  OPS `807f78b9f5`, pkp-lib `8b5600c3fc`; `stable-3_4_0` OJS
  `de05379a4d`, OMP `6647ac79c`, OPS `41b29a3db3`, pkp-lib `9291a7c93e`;
  `stable-3_3_0` OJS `6cf2a862e6`, OMP `a7c77286c`, OPS `7d64ebd691`,
  pkp-lib `5dcf8d6e51`.
- **3.4 and 3.3** (code): the three forms add the site's language and
  check it on the server as on `main`, `Form::__construct()` sets
  `defaultLocale` to the interface language, and `textInput.tpl` marks
  the journal's box in the pop-up. They load jQuery Validation 1.19.5 and
  `main` loads 1.21.0; both skip hidden boxes by default.
  `templates/management/accessUsers.tpl` puts the user list in Users &
  Roles.
- **Where names are stored** (code): `RegistrationForm::execute()` saves
  the name in the interface language and in the site's primary language,
  so registering with the interface in French stores both.
- **Upstream** searched 2026-12-30: pkp/pkp-lib, the three apps and
  pkp/ui-library, by the symptom's words and by `IdentityForm`,
  `UserDetailsForm`, `CreateReviewerForm`, `addSupportedFormLocale`,
  `setDefaultFormLocale` and `textInput.tpl`. `pkp/pkp-lib#6291` (open)
  asks for a clearer form for names in several languages.
- **Not driven**: "Add User", the ORCID "Delete" button, a reviewer from
  an author's suggestion, 3.4 and 3.3, and the fix on 3.5 (a dry run of
  the patch applies there).
