# Email templates are empty in a language ticked under "Forms" but not under "UI"

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code)
- **Introduced** `pkp/pkp-lib#8572` for `pkp/pkp-lib#6432` · [81b4a38ac0](https://github.com/pkp/pkp-lib/commit/81b4a38ac00ad9fea4ad9415a2e88c355c64078f) · 2023-02-01 (merged) · Vitalii Bezsheiko (Vitaliy-1)
- **Upstream** pkp/pkp-lib#10498 (open), this report's origin; fix proposed in PR pkp/pkp-lib#10499 (open), which fixes this fault but drops the default texts of a language ticked under "UI" and not under "Forms", so emails in that language go out in the primary language instead
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#10498`; spec U57 [A13](https://github.com/pkp/e2e/blob/main/docs/specs/U57-languages-and-locales.md#a13)
- **Checked** 2026-12-23, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A manager can tick a language under "Forms" and leave "UI" unticked, to
write texts in that language without offering the website in it. The
"Edit Template" window then offers the language, but shows the "Name",
"Subject" and "Body" of the application's emails empty, although PKP's
translations of them are installed. An editor who switches the email of
a decision to that language gets an empty subject and message too.

The manager or the editor has to write each email from nothing, and no
screen says that a translation exists.

It happens in any journal, press or server with such a language, and
only for emails whose text in that language nobody has written yet.

## Impact

- **Lost**: the time to translate texts the application already has. No
  blank email goes out:
  - From a decision: "Record Decision" is refused until the subject and
    the message are filled.
  - From "Invite to a role": an invitation sent with the empty boxes goes
    out with the text in the primary language, and no screen says so
    (code).
  - From the windows that write to participants and reviewers, and in the
    emails the application sends by itself: these take their text in an
    interface language or the primary language, so this fault does not
    empty them (code).
- **Who**: managers who edit email templates, and editors who write to
  authors, reviewers or other editors in that language.
- **Way round**: type the text. To get the translations, a manager can
  tick "UI", open every email template and press "Save", then untick
  "UI". The saved texts stay. That is one email at a time, 66 of them on
  a journal at its default settings (56 on a press, 17 on a preprint
  server), and the website is offered in the language meanwhile.

Medium: the work can still be done by typing the text, and only a setup
that is not the default is affected. A blank email that could go out
would raise it.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS, OMP or OPS `main`. English and French
  are both ticked under "UI" and "Forms" there.

Making French a form language only:

1. Sign in as `rvaca`.
2. Open Settings › Website › "Setup" › "Languages". In "Website
   Languages", untick "UI" on the French row and leave "Forms" ticked.

Editing an email template:

3. Open Settings › Workflow › "Emails" and press "Add and edit
   templates".
4. Press "Edit" on "Submission Confirmation" (OPS: "Submission
   Acknowledgement (Pending Moderation)"). If a window lists its
   templates, press "Edit" on the one marked "Default".
5. In "Edit Template", press "French" and read "Name", "Subject" and
   "Body".

Writing to an author:

6. Sign out and sign in as `dbarnes`. Open submission 4, "Computer Skill
   Requirements for New and Existing Teachers: Implications for Policy
   and Practice" (OMP: 3, "The Political Economy of Workplace Injury in
   Canada"; OPS: 1, "The influence of lactation on the quantity and
   quality of cashmere production") and press "Decline Submission".
7. Under "Notify Authors", press "French" beside "Switch to:", then
   "Switch to French". Read the subject and the message.
8. Press "Record Decision".

**Expected**: step 5 shows the application's French texts: "Confirmation
de soumission", "Accusé de réception de la soumission à {$contextName}"
and the French body. Step 7 shows the French letter, with the subject
"Décision du rédacteur", and step 8 sends it.

**Observed**: at step 5 the three French boxes are empty, and the window
counts "1/2 languages completed". At step 7 the subject and the message
are empty. Step 8 is refused with "There was a problem with the Notify
Authors step.", and under both boxes:

```
This is not a valid string. This field is required.
```

Before step 2, with French ticked under "UI" too, the same window shows
the French texts and "2/2 languages completed".

## Cause

`PKP\emailTemplate\DAO::fromRow()` (lib/pkp `classes/emailTemplate/DAO.php`,
lines 169–179) builds every email template. It takes the texts a manager
has saved and fills the gaps from the installed default texts
(`email_templates_default_data`). It reads those defaults only for the
languages in the context's `supportedLocales`, the "UI" list.

The screens where this fault shows work with `supportedFormLocales`, the
"Forms" list: the "Edit Template" form
(`ManagementHandler::getEmailTemplateForm()`), its validation
(`emailTemplate\Repository::validate()`), the API answer
(`emailTemplate\maps\Schema`) and the decision emails (the `Email` step
each decision type builds). For a form-only language the API answer
therefore holds the language with no text in it.

The defaults themselves are there. Ticking "Forms" even installs them
again: `PKPContextService::restoreLocaleDefaults()` calls
`Locale::installLocale()`, which writes the language's rows.

81b4a38ac0 added the language filter. Until then `fromRow()` read the
defaults in every installed language, so a journal could be shown an
email in a language it does not use, such as Arabic (`pkp/pkp-lib#6432`).
The filter was meant to keep to the journal's own languages, and left out
those it uses for forms only.

Reach:

- "Edit Template" for every email that has a default text (one walked).
- The email step of every decision that writes to authors or reviewers
  (one walked, the rest in the code).
- The recommendation decisions, which write to the deciding editors
  through the same `Email` step (`IsRecommendation::getSteps()`). A
  recommending editor cannot skip that email (code).
- The email of "Invite to a role", which offers the form languages in the
  same composer (code). Its empty boxes arrive as null, and
  `UserRoleAssignmentInvite::getMailable()` then takes the template's
  text in the primary language.
- Not affected (code): the page on `main` that asks authors to respond to
  the reviews. `ReviewResponseHandler` gives its composer the "UI"
  languages. 3.5 does not have the page.
- Not affected (code): the other emails. They take the text in the
  interface language of whoever makes the request, in the primary
  language, or in an interface language of the editor being reminded,
  and fall back to the primary language, which is always in the "UI"
  list.

## Proposed fix

Read the default texts for the context's interface languages and its form
languages together
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/form-language-email-templates-empty/fix.diff)):

```diff
--- a/lib/pkp/classes/emailTemplate/DAO.php
+++ b/lib/pkp/classes/emailTemplate/DAO.php
@@ -166,16 +166,17 @@
         $schema = $this->schemaService->get($this->schema);
         $contextDao = Application::getContextDAO();
 
-        $supportedLocalesJson = $row->context_id === PKPApplication::SITE_CONTEXT_ID
-            ? DB::table('site')->first()->supported_locales
+        // A context's emails are sent in its interface languages and edited in its form languages
+        $localesJson = $row->context_id === PKPApplication::SITE_CONTEXT_ID
+            ? DB::table('site')->pluck('supported_locales')
             : DB::table($contextDao->settingsTableName)
                 ->where($contextDao->primaryKeyColumn, $row->context_id)
-                ->where('setting_name', 'supportedLocales')
-                ->value('setting_value');
+                ->whereIn('setting_name', ['supportedLocales', 'supportedFormLocales'])
+                ->pluck('setting_value');
 
         $rows = DB::table($this->defaultTable)
             ->where('email_key', '=', $emailTemplate->getData('key'))
-            ->whereIn('locale', json_decode($supportedLocalesJson, true))
+            ->whereIn('locale', $localesJson->flatMap(fn (string $json) => json_decode($json, true))->unique())
             ->get();
 
         $props = ['name', 'subject', 'body'];
```

Every screen and every email gets its template through this method, so
one change covers them all. Both lists are needed because the defaults
serve both uses: editing works in the form languages, and sending works
in the interface languages.

Tried on `main`, on all three apps: step 5 shows the French texts, step 7
the French letter, and step 8 records the decision. Four checks of what
the fix must leave alone also pass:

- A French subject the manager typed is kept.
- With French under "UI" alone, "Edit Template" offers English only and
  saves.
- With French under "UI" alone, a reader who asks for a new password on
  the French page gets the email in French.
- With French under neither, the template window loads no French text,
  which is what `pkp/pkp-lib#6432` asked for.

**Alternatives**

- The open pull request, `pkp/pkp-lib#10499`, reads `supportedFormLocales`
  in place of `supportedLocales`. Tried on the three apps, it gives the
  Expected of the Steps but fails the password email check: the reader on
  the French page gets "Password Reset Confirmation" in English. On
  `main` it would also empty the email that asks authors to respond to
  the reviews, in a language under "UI" alone (code).
- Dropping the filter brings `pkp/pkp-lib#6432` back.

**What goes with it**

- Data: none to repair. A template saved while its French boxes were
  empty shows the default French text after the fix, because the method
  fills any empty text (code).
- Fallback: when an email has no text in the current or the primary
  language, the first text found is used. Before the fix that was a text
  in another interface language, or none. After it, it can also be one in
  a form-only language. That seems acceptable, since the journal uses the
  language, and `pkp/pkp-lib#6432` was about languages it does not use
  (code).
- REST API: `emailTemplates` and `mailables` return the default texts for
  form-only languages, where the values were empty.
- Backport: the diff applies to 3.5 as it stands. On 3.4 the change is
  made by hand, because the same statement is laid out differently there
  and uses the constant `PKPApplication::CONTEXT_SITE`.
- Test: a database unit test of `emailTemplate\DAO::getByKey()` in
  lib/pkp, which has no test of this class. One language is under "UI"
  only, one under "Forms" only and one under neither: the first two get
  their default texts, the third none. `fromRow()` reads the database
  directly, so the test has to insert the context's `supportedLocales`
  and `supportedFormLocales` settings rows, and rows in
  `email_templates_default_data` for a third language, because the
  default dataset has only `en` and `fr_CA`.

Small: one query in one pkp-lib method, and a unit test.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/form-language-email-templates-empty/walk.js),
  with
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/form-language-email-templates-empty/lib.js),
  on an install freshly loaded from PKP's default test dataset
  (pkp/datasets afb4690c, 2026-12-22, PostgreSQL). This command takes the
  Steps, with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5:

  ```
  PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/form-language-email-templates-empty/walk.js
  ```

  `MODE=nb` in front runs the checks with French under "UI" alone and
  with a typed French subject, and `MODE=neither` the one with French
  under neither, each on a fresh load. Both were run with the fix in and
  out.
- The pull request's change as tried, on today's `main`:
  [pr-10499.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/form-language-email-templates-empty/pr-10499.diff).
  Either diff is applied with `node bin/try-fix.js apply <diff> ojs omp ops`
  and taken out with `revert`.
- Tips walked: `main` OJS feb8569a37 (ui-library 2d8999b9), OMP
  c217900959 and OPS 4fca3df436 (ui-library f8f56a67), all on lib/pkp
  9329705245; `stable-3_5_0` OJS b1c1313f99, OMP b75351846, OPS
  16a531add7, all on lib/pkp eb51e78f65.
- 3.4 (code): lib/pkp `stable-3_4_0` 9730295753 has 81b4a38ac0 and the
  same filter in `fromRow()`. `ManagementHandler::getEmailTemplateForm()`,
  `emailTemplate\maps\Schema` and the decision types use the form
  languages there too.
- 3.3 (code): lib/pkp `stable-3_3_0` d37257454f does not have the commit.
  `EmailTemplateDAO::_fromRow()` reads the default texts in every
  language, and the forms use `supportedFormLocales`.
- Introduced: `git blame` on the filter's lines gives 81b4a38ac0
  (written 2023-01-25) for the setting it reads. 87f358eeda, in the same
  pull request, only changed how the value is decoded, and later commits
  only reformatted the lines and renamed the site constant.
- Blank emails (code, `main` and 3.5): `DecisionType::validateEmailAction()`
  requires subject and body, for recommendations too. The invitation has
  no such rule: `ConvertEmptyStringsToNull` turns the empty strings into
  null and `getMailable()` replaces null with the template's text in the
  primary language. "Notify" and "Assign" require a message once one is
  being sent, and 3.5's discussions require subject and message; on
  `main` these use the discussion templates, not the email templates. The
  reviewer windows do not all require a message, but they open with the
  text in the interface language. No email sent without an editor asks
  for a form-only language.
- The number of emails in the way round is what "Manage Emails" lists,
  from the campaign's
  [spec of that page](https://github.com/pkp/e2e/blob/main/docs/specs/U56-emails-management.md),
  Rule 6; it was not counted on this dataset.
- Not driven: the email of "Invite to a role", the other decisions and
  the recommendations, the way round through "UI", a template saved with
  empty French boxes before the fix, and the fallback to a form-only
  language. The proposed unit test was not written.
- Unverified: a queue worker has no reader's language, so the ORCID
  emails it sends may ask for the site's primary language. Where that is
  a form-only language of the journal, the fix would change those emails
  from the journal's primary language to it.
- Upstream searched 2026-12-23 in pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops
  and pkp/ui-library by "email template language empty", "email template
  missing translation forms UI language", `supportedFormLocales`,
  `email_templates_default_data` and "emailTemplate DAO fromRow
  supportedLocales": no second issue. `pkp/pkp-lib#5643` (closed, 3.2)
  settled that a language may be active for forms and not for the UI.
