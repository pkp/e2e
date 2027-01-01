# On a journal first installed with OJS 2, the finished-review email shows a code instead of the recommendation

- **Severity** low
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP (a press's own copy of the template; code)
  - 3.5: OJS, OMP (a press's own copy of the template; code)
  - 3.4: OJS, OMP (code)
  - 3.3: none (code; its email is a general notice)
- **Introduced** `pkp/ojs#3635` and `pkp/pkp-lib#8452` for `pkp/pkp-lib#7874` · [f86e636516](https://github.com/pkp/ojs/commit/f86e636516437f38f29255d7fd33de910c17405c), [6ce041ca01](https://github.com/pkp/pkp-lib/commit/6ce041ca016af92e5072b28455ed615ef2cb2105) · 2022-11-09 (3.4.0-0) · Vitaliy Bezsheiko (Vitaliy-1)
- **Upstream** pkp/pkp-lib#13211 (open), this report's origin, which also asks that upgraded journals get the default texts of a new install; pkp/pkp-lib#9158 (open), about old codes in stored templates in general; it does not mention this email
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#13211`
- **Checked** 2027-01-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

When a reviewer submits a review, the journal emails the submission's
editors. On a journal first installed with OJS 2 and upgraded since, that
email opens with "{$editorialContactName}" instead of the editor's name,
and gives the recommendation as "{$recommendation}".

The editor still learns which reviewer finished which submission, and
reads the recommendation on the submission's page. A manager can end it
by rewriting the email's template, once in each journal and language.

It happens on sites whose first version was OJS 2, in all their journals.
Presses first installed with OMP 1.0 or 1.1 have it on 3.4; on `main` and
3.5 only a press that had edited this template for itself still has it.

OJS 2's French, Portuguese, Galician and Argentinian Spanish texts have no
recommendation in them: those editors see the first code only, and are
told that the recommendation is on the journal's website.

## Impact

- **Lost**: the recommendation and the editor's name in the email. The
  review itself is stored and shown correctly.
- **Who**: every editor assigned to a submission, each time a review is
  submitted.
- **Way round**: Settings › Workflow › "Emails" › "Add and edit
  templates" › "Reviewer Commented Notify Editors": replace the two codes
  in "Body" with "{$recipientName}" and "{$reviewRecommendation}", and
  "Save". Each language has a "Body" of its own, and the email goes out in
  the language the reviewer is using, so each has to be edited.

Low: the email arrives and its news is right, and the recommendation is
one click away.

## Steps to reproduce

Preconditions:

- A site installed with OJS 2.4.8-5; PKP's default test dataset was made
  with OJS 3.
  [old.sh](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgraded-from-ojs2-review-complete-raw-codes/old.sh)
  does steps 1 to 4 up to OJS 3.3. The shortcut after the steps needs no
  old site.
- The packages of OJS 2.4.8-5 (run on PHP 5.6) and 3.2.1-5 (PHP 7.3), and
  the code of `stable-3_3_0` (PHP 8.2) and of `main` or 3.5.
- On today's PostgreSQL the old versions and their upgrades need the four
  adaptations that `old.sh` makes (Evidence).
- A mail catcher that receives the install's mail.

On OJS 2.4.8-5:

1. Install it, and sign in as the administrator. Under "Hosted Journals"
   press "Create Journal" and make a journal. In its "Setup", step 1, fill
   in the required names and addresses.
2. As its Journal Manager, press "Create New User" three times: Edith
   Editor, enrolled as "Editor", Rita Reviewer as "Reviewer" and Arthur
   Author as "Author".

Upgrade, each time by putting the new code in place and running
`php tools/upgrade.php upgrade`:

3. To OJS 3.2.1-5. The 3.2 releases are the last that accept an OJS 2 site.
4. To the tip of `stable-3_3_0`, then to `main` or 3.5.

A review:

5. Sign in as Arthur Author, make a submission and submit it.
6. Sign in as Edith Editor, whom the journal has assigned to it by
   itself. Open it, press "Send for Review" and record the decision. Press
   "Add Reviewer", "Select Reviewer" beside Rita Reviewer, and "Add
   Reviewer".
7. Sign in as Rita Reviewer and open the review. Press "Accept Review,
   Continue to Step #2" and "Continue to Step #3", type a comment, choose
   "Accept Submission", and press "Submit Review" and "OK".
8. Read the email to Edith Editor about the finished review.

**Expected**: the email carries the editor's name and the recommendation,
as on a journal that began with OJS 3:

```
Review complete: Rita Reviewer recommends Accept Submission for #1 Author — "<the title>"

Dear Edith Editor,

Rita Reviewer completed the following review:

#1 Author — "<the title>"
Recommendation: Accept Submission
...
```

**Observed**:

```
Article Review Completed

{$editorialContactName}:

I have now completed my review of "<the title>" for <the journal>, and
submitted my recommendation, "{$recommendation}."

Rita Reviewer
```

Control: on the default dataset, whose template is OJS 3's, the same
email names both the editor and the recommendation.

**Shortcut for a developer.** On the default dataset of `main` or 3.5, put
the OJS 2 text in the database as an upgrade leaves it:

```sql
UPDATE email_templates_default_data
SET subject = 'Article Review Completed',
    body = '{$editorialContactName}:<br /><br />I have now completed my review of "{$submissionTitle}" for {$contextName}, and submitted my recommendation, "{$recommendation}."<br /><br />{$reviewerName}'
WHERE email_key = 'REVIEW_COMPLETE' AND locale = 'en';
```

Then, in place of steps 5 to 8: sign in as `jjanssen`, open the review of
submission 12, take step 7, and read the email to David Buskins.

**Does a site have it?** This query lists the default texts and the own
copies, by journal or press and language, that still hold an old code; no
rows means no fault:

```sql
SELECT 'default' AS text, NULL AS context_id, locale
FROM email_templates_default_data
WHERE email_key = 'REVIEW_COMPLETE'
  AND (body LIKE '%{$editorialContactName}%' OR body LIKE '%{$recommendation}%')
UNION ALL
SELECT 'own copy', t.context_id, s.locale
FROM email_templates t JOIN email_templates_settings s ON s.email_id = t.email_id
WHERE t.email_key = 'REVIEW_COMPLETE' AND s.setting_name = 'body'
  AND (s.setting_value LIKE '%{$editorialContactName}%' OR s.setting_value LIKE '%{$recommendation}%');
```

## Cause

OJS 2 had an email template with the key `REVIEW_COMPLETE`, which the
reviewer sent to the editor. OJS 3.0 dropped the email
([e26a52aca7](https://github.com/pkp/ojs/commit/e26a52aca7ffff25554c2d1123ded27d12b1dd1b))
but no upgrade step removed the stored text, so it stays in
`email_templates_default_data` on every site that began with OJS 2.

In 3.4, `pkp/pkp-lib#7874` gave the automatic email to editors a template
of its own under the same key. lib/pkp
`PKPReviewerReviewStep3Form::execute()` looks the template up by that key
and finds the OJS 2 text.

Three upgrade steps could have put it right, and none does:

- lib/pkp `classes/migration/upgrade/v3_4_0/I7264_UpdateEmailTemplates.php`
  renames the old codes in the stored templates. Its
  `oldNewVariablesMap()` has no entry for `REVIEW_COMPLETE`.
- lib/pkp `classes/migration/upgrade/v3_4_0/InstallEmailTemplates.php`
  `up()` installs the new templates, `REVIEW_COMPLETE` among them since
  `pkp/pkp-lib#9109`, but skips a key that already has a row.
- lib/pkp `classes/migration/upgrade/v3_5_0/InstallEmailTemplates.php`
  lists `REVIEW_COMPLETE` again, and skips it for the same reason.

When the email is built, `ReviewCompleteNotifyEditors` supplies
`recipientName` and `reviewRecommendation`. `Mailer::compileParams()`
leaves a code it is given no value for in the text.

Reach:

- The submission's "Activity Log": the log stores the email with the same
  two codes (read in the database).
- On 3.4, "{$contextName}" in the same text stays raw as well, since 3.4
  calls it `journalName` or `pressName` (code).
- OMP 1.0 and 1.1 installed the same template. On `main` and 3.5, OMP's
  own step `I13646_ReviewCompleteEmailTemplate` installs the new default
  text over it; 3.4 has no such step (code).
- A journal or press that edited the template for itself keeps its own
  copy, old codes included, through every upgrade. OMP's step does not
  touch own copies (code). On a press a review carries no recommendation,
  so what its editors lose is their name.
- The OJS 2 texts of es_AR, fr_CA, fr_FR, gl_ES, pt_BR and pt_PT hold
  "{$editorialContactName}" but no recommendation (read in the package).
- OPS sends no such email.
- No other default email has this fault on the upgraded install (read in
  the database and the code, for the English texts; the extra templates a
  manager can pick for a discussion were not checked).

## Proposed fix

A proposal; the team decides. A small upgrade step of its own, lib/pkp
`classes/migration/upgrade/v3_5_0/I13211_ReviewCompleteOldTemplate.php`,
for texts that still hold one of the two old codes:

- A default text is replaced with today's, by the installer's own
  `installEmailTemplateLocaleData()`. This brings the recommendation to
  the languages whose old text has none, and the new wording that
  `pkp/pkp-lib#13211` asks for.
- Where today's text is not translated, the old one stays and its codes
  are renamed, because the installer would store an empty email. That is
  so in 11 of the OJS 2 languages, Catalan, Polish and Swedish among
  them. In two of the 11, es_AR and gl_ES, the email still gives no
  recommendation until the text is translated.
- A journal's or press's own copy keeps its wording, and its codes are
  renamed. An own copy of a text without a recommendation still has none,
  and on a press the recommendation reads "None".

```php
public function up(): void
{
    $dao = Repo::emailTemplate()->dao;

    // The default texts: the new one where it is translated, otherwise the old one with the new variables
    foreach (DB::table('email_templates_default_data')->where('email_key', self::KEY)->get() as $row) {
        $body = $this->rename((string) $row->body);
        if ($body === (string) $row->body) {
            continue;
        }
        if ($this->isTranslated($row->locale)) {
            $dao->installEmailTemplateLocaleData($dao->getMainEmailTemplatesFilename(), [$row->locale], self::KEY);
            continue;
        }
        DB::table('email_templates_default_data')
            ->where('email_key', self::KEY)
            ->where('locale', $row->locale)
            ->update(['body' => $body]);
    }

    // The journals' and presses' own copies keep their wording
    $settings = DB::table('email_templates_settings')
        ->whereIn('email_id', DB::table('email_templates')->where('email_key', self::KEY)->select('email_id'))
        ->whereIn('setting_name', ['subject', 'body'])
        ->get();
    foreach ($settings as $setting) {
        DB::table('email_templates_settings')
            ->where('email_template_setting_id', $setting->email_template_setting_id)
            ->update(['setting_value' => $this->rename((string) $setting->setting_value)]);
    }
}
```

`VARIABLES` maps "{$editorialContactName}" to "{$recipientName}" and
"{$recommendation}" to "{$reviewRecommendation}". The step can run any
number of times.

It has to be listed in `dbscripts/xml/upgrade.xml` of OJS and of OMP (for
OMP's own copies); OPS does not need it. The diffs:

- `main`
  ([fix-ojs.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgraded-from-ojs2-review-complete-raw-codes/fix-ojs.diff),
  [fix-omp.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgraded-from-ojs2-review-complete-raw-codes/fix-omp.diff)):
  once, in the `3.3.0.0`–`3.5.9.9` block after `I13128_FixEmailUrlLinks`.
  Sites that are on 3.4 or 3.5 with the fault today are repaired too.
- `stable-3_5_0`
  ([fix-stable-3_5_0-ojs.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgraded-from-ojs2-review-complete-raw-codes/fix-stable-3_5_0-ojs.diff),
  [fix-stable-3_5_0-omp.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgraded-from-ojs2-review-complete-raw-codes/fix-stable-3_5_0-omp.diff)):
  twice, in the `3.1.0.0`–`3.4.9.9` block after
  `I10962_UpdateEmailTemplateVariables`, which is after the step that
  renames the languages, and in the `3.5.0.0`–`3.5.0.99` block after
  `I13128_FixEmailUrlLinks`.
- `stable-3_4_0`: nothing proposed. The upgrade to 3.5 or 3.6 repairs the
  site, and the way round serves until then.

Tried on `main` and 3.5, with a site installed in English, Canadian French
and Catalan: after the upgrade the email reads as Expected, the French
default is the new text, and the Catalan one has the new codes. An own
copy with the old codes was repaired by the step, and the next email was
right. Every other stored template was the same with the fix and without,
on that site and on the 3.3 default datasets of OJS and OMP.

**Alternatives**

- Rename the two codes with two more `replace()` lines in
  `I13128_FixEmailUrlLinks`
  ([alternative-rename.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgraded-from-ojs2-review-complete-raw-codes/alternative-rename.diff),
  tried on `main` and working in English). Smaller, but the texts without
  a recommendation stay without one. On 3.5 that step would also
  have to join the `3.1.0.0`–`3.4.9.9` block, and would bring its other
  replacements to sites coming from 3.3 or 3.4, which a step of its own
  does not.
- Add `REVIEW_COMPLETE` to the map of `I7264_UpdateEmailTemplates`: it
  reaches only sites that are still on 3.3 or older.
- Let `ReviewCompleteNotifyEditors::setData()` supply the old names too,
  as `SubmissionAcknowledgement` does for `pkp/pkp-lib#9111`
  ([alternative.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/upgraded-from-ojs2-review-complete-raw-codes/alternative.diff),
  also tried on `main` and working): no stored data changes, but
  `pkp/pkp-lib#9158` wants to replace such stand-ins with a migration.

**What goes with it**

- A test of the step. lib/pkp has no test of a migration yet, so this
  would be the first: a PHPUnit test on `DatabaseTestCase`, which puts
  rows with the old codes in `email_templates_default_data` and
  `email_templates_settings`, runs `up()` twice and reads them back. The
  cases are a translated language, an untranslated one and an own copy.

Medium: one short step, but it repairs stored data and has to be
registered in two apps on both branches.

## Evidence

- Kept scripts, in
  [shared/playwright/checks/issues/upgraded-from-ojs2-review-complete-raw-codes](https://github.com/pkp/e2e/tree/main/shared/playwright/checks/issues/upgraded-from-ojs2-review-complete-raw-codes):
  - `old.sh <work folder>`: steps 1 to 4 up to 3.3, from PKP's own
    packages, with steps 1 and 2 on OJS 2's screens (`ojs2.js`).
    `LOCALES='fr_CA, ca_ES'` in front adds languages.
  - `[PKP_E2E_LINE=stable-3_5_0] node <folder>/carry.js <work folder> <dataset fleet>`:
    the last upgrade, on a copy of the 3.3 install.
  - `[PKP_E2E_LINE=stable-3_5_0] PROBE_FEATURE=<f> PROBE_AGENT=<a> node bin/probe.js ojs <folder>/walk.js`:
    steps 5 to 8. `PART=wayround` walks the way round, `PART=custom` saves
    an own copy with the old codes, `MODE=digest` compares the stored
    templates for the fix, and `MODE=nb` walks the control.
  - `OLD=sql MODE=nb` in front of the same command: the shortcut, with
    `old-text.sql` and `has-fault.sql`. Run on `main` and 3.5: the email
    shows both codes, and the query finds the English default.
- `old.sh` makes four adaptations for today's PostgreSQL, numbered in it:
  1. a system column that PostgreSQL 12 removed, in the old database layer;
  2. an empty default for the type of a setting;
  3. the names of renamed tables' primary keys and sequences;
  4. unique indexes turned into unique constraints.

  None touches an email template. An upgrade on MySQL was not run.
- Walked on `main` (OJS 8de502dab7, lib/pkp df3295ba5e) and `stable-3_5_0`
  (OJS 1838d13871, lib/pkp 8b5600c3fc), PostgreSQL. The way round and the
  control were walked on `main`, the way round in English only; that the
  email takes the reviewer's language was read in the code.
- 3.4 (code; OJS de05379a4d, OMP 6647ac79c9, lib/pkp 9291a7c93e): the same
  form, the first two of the three upgrade steps, and no later step that
  changes `REVIEW_COMPLETE`. 3.3 (code; lib/pkp 5dcf8d6e51):
  `PKPReviewerReviewStep3Form.inc.php` creates a notification, whose email
  uses the `NOTIFICATION` template.
- OMP was read in the code. OMP 1.1.1-1 was installed and holds the
  template with the same two codes, but its upgrade to OMP 3.2.1-5 stopped
  on PostgreSQL over errors that have nothing to do with emails, so no
  press was upgraded. On `main`, a press's own copy was made by typing the
  old codes into the template on the default dataset (`OLD=own MODE=nb`):
  the email shows both codes, and after the step it names the editor and
  gives the recommendation as "None". OMP 1's template was dropped in
  [66b3e3d9bb](https://github.com/pkp/omp/commit/66b3e3d9bb644661f70a3627a290477596d997fb)
  and the key used again in
  [c18c432638](https://github.com/pkp/omp/commit/c18c432638b6fb39c5bb2293a3cf805a7f7e2fd5)
  (`pkp/omp#1273`).
- `pkp/pkp-lib#13211` also lists "Our decision is to:" without a decision
  in the `EDITOR_DECISION_*` texts. The site upgraded here has the decision
  in `EDITOR_DECISION_ACCEPT` ("Our decision is to: Accept Submission"), so
  that difference comes from another upgrade route and was not followed.
- The fix: `node bin/try-fix.js apply <folder>/fix-ojs.diff ojs`, then
  `carry.js` and `walk.js`; on 3.5 the same with
  `fix-stable-3_5_0-ojs.diff`, where the upgrade from 3.3 runs the step
  from the `3.1.0.0`–`3.4.9.9` block. The own copies were repaired with
  `bin/run-migration.php` on an upgraded install, twice, the second run
  changing nothing. The line in 3.5's `3.5.0.0`–`3.5.0.99` block was not
  run as part of an upgrade, and the test was not written.
