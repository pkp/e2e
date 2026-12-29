# An author's submission ends in an error when the "Submission Needs Editor" email is not translated

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code; the submission completes)
- **Introduced** `pkp/pkp-lib#8572` for `pkp/pkp-lib#6432` · [81b4a38ac0](https://github.com/pkp/pkp-lib/commit/81b4a38ac00ad9fea4ad9415a2e88c355c64078f) · 2023-02-01 (merged) · Vitalii Bezsheiko (Vitaliy-1)
- **Upstream** pkp/pkp-lib#9493 (open), this report's origin; pkp/pkp-lib#13287 (open), about unnamed templates in the "Assign Participant" window, mentions the same failure
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#9493`
- **Checked** 2026-12-29, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

In a journal, press or preprint server that offers its website only in
Italian (OPS: Catalan), an author presses "Submit" and the server
answers with an error. The page tells the author to correct problems
that do not exist. The submission has in fact been submitted.

Managers find the submission in their "Needs editor" list as usual. But
one manager gets an email without any text and the others get none, the
author gets no confirmation, and no screen shows the author's comments
for the editors.

It happens when no editor is assigned to the submission automatically
and PKP has no translation of the "Submission Needs Editor" email in any
language the website offers. That email is untranslated in 46 of the 78
languages of OJS, 11 of the 34 of OMP and one of the 18 of OPS. On OJS and
OMP, a submission that does get an editor fails in the same way in fewer
languages, 20 and 6, because the "Editor Assigned" email has no text in
them. A manager can prevent both by offering the website in English too.

## Impact

- **Lost:** the emails, and the comments, which stay in the database
  only. Nobody is told that they are missing.
- **Who:** authors on a website that offers none but untranslated
  languages, when they submit to a section without editors or, on a
  press, to no series. A new journal or server starts like that: its
  first section has no editors until a manager assigns them. The email
  has no text in Catalan (the only such language on OPS), in Italian,
  Polish, Romanian and Swedish (OJS and OMP) and in Simplified Chinese
  (OJS), among others. With editors assigned, the error remains on OJS in
  Korean and Traditional Chinese, for example, and on OMP in Arabic,
  Persian, Swedish and Vietnamese.
- **Way round:** the author only has to reload the page to see that the
  submission is complete, but nothing says so. Besides offering English,
  a manager can prevent the error by writing the missing text in "Manage
  Emails" (OPS does not list "Submission Needs Editor" there). Assigning
  editors to every section helps on OPS, and on OJS and OMP only where
  "Editor Assigned" is translated, as it is in Italian and Catalan.

Medium: the submission is complete, stands in the managers' lists and
opens with all its actions, so the work on it goes on. What is lost are
the messages around it. Authors who withdraw or submit again because of
the error would raise it.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, OJS, OMP or OPS.

Removing the section's editors (OJS and OPS; on OMP a book submitted to
no series has none):

1. Sign in as `rvaca`. Open Settings › Journal › "Sections" (OPS:
   Settings › Server) and edit "Reviews" (OPS: "Preprints"). Untick
   "Assign Daniel Barnes as Journal editor" and "Assign Minoti Inoue as
   Section editor" (OPS: "Assign David Buskins as Moderator" and "Assign
   Stephanie Berardo as Moderator"), and press "Save".

Offering the website in Italian only (OPS: Catalan, because Italian is
not among its languages):

2. Sign in as `admin`. In Administration › "Site Settings" › "Site
   Setup" › "Languages", press "Install Locale", tick Italian and press
   "Save".
3. Sign in as `rvaca`. In Settings › Website › "Setup" › "Languages",
   make Italian the "Primary locale", then untick "UI" for French and for
   English.

Submitting:

4. Sign in as `ccorino` (OMP: `aclark`) and start a submission in
   "Reviews" (OPS: "Preprints"; OMP: no series). Fill in what the wizard
   requires and write something in the comments for the editors.
5. On the last step press "Invia" (OPS: "Trametre"), the wizard's
   "Submit", and confirm.
6. Reload the page.
7. Read the emails sent to the managers `admin`, `rvaca` and `dbarnes`,
   and to the author.
8. Sign in as `rvaca`, open the "Needs editor" list of the dashboard and
   then the submission.

**Expected**: step 5 ends on the page that says the submission is
complete. The three managers get an email that says the submission needs
an editor, and the author gets the confirmation. The submission holds a
discussion with the author's comments.

**Observed**: at step 5 the wizard stays on its last step and shows its
error notice. The notice is not translated either, so it reads
`##submission.wizard.errors##`; in English it says "There are one or more
problems that need to be fixed before you can submit. Please review the
information below and make the requested changes." The request behind
the button failed:

```
POST /index.php/publicknowledge/api/v1/submissions/21/submit   500
{"error":"View must be instance of Illuminate\\Contracts\\Support\\Htmlable or a string, null is given"}
```

The server log names the place:

```
InvalidArgumentException: View must be instance of Illuminate\Contracts\Support\Htmlable or a string, null is given in lib/pkp/classes/mail/Mailer.php:81
```

The wizard's "Submit" is now disabled, so the author cannot press it a
second time. After the reload the page says that the submission is
complete ("Proposta completata"; OPS: "S'ha completat la tramesa").

`admin` has an email with no text (OPS: no subject either). `rvaca`,
`dbarnes` and the author have none.

The submission is the first in "Needs editor" (not translated: the menu
shows `##submission.dashboard.view.needsEditor##`), marked "Assegna
editor" ("Assign Editor"). It also stands in "Active submissions" and
"All in submission stage". It opens with its files and decision
buttons, but has no discussion with the author's comments.

Control: with "UI" left ticked for English and French, the submission
completes and the three managers get the email with the English text.

## Cause

PKP keeps the default text of every email per language, in the table
`email_templates_default_data`. When a language is installed,
`PKP\emailTemplate\DAO::installEmailTemplateLocaleData()` stores an empty
string for each text that has no translation (lines 329–342).

The senders read a text with `getLocalizedData()`, which `EmailTemplate`
inherits from `DataObject`. It skips empty texts and tries, in this
order, the language the caller asks for or else the current user's, the
journal's primary language, the site's primary language, and any other.

It can only choose among the languages that `DAO::fromRow()` has loaded.
`fromRow()` used to load every installed language. Since
[81b4a38ac0](https://github.com/pkp/pkp-lib/commit/81b4a38ac00ad9fea4ad9415a2e88c355c64078f)
it loads only the journal's "UI" languages (`DAO.php`, line 178), to keep
languages the journal does not use out of the forms. The English text is
still in the table, but it is no longer loaded, so `getLocalizedData()`
finds nothing and returns null.

The listener `AssignEditors::handle()` puts that null in the email to
each manager (lines 110–111). `Mail::send()` sends the first email blank.
`logMailable()` then renders the same email for the log, where Laravel
turns the empty body back into null, and
`PKP\mail\Mailer::renderView()` throws.

`Submission\Repository::submit()` has marked the submission as submitted
before it calls the listeners. The exception ends the request there.
These steps come later and never run:

- the emails to the other managers, and the author's confirmation;
- the activity log's entry that the submission was submitted (missing on
  every walk);
- on OPS, the DOI, if "Automatic DOI Assignment" is set to "Upon reaching
  the production stage" (code);
- the discussion with the author's comments
  (`addCommentsForEditorsQuery()`);
- on `main`, the tasks that the journal's templates create automatically
  for the submission stage (`autoCreateFromTemplates()`, code);
- the log entry that the author agreed to the copyright notice, where the
  journal asks for it (`PKPSubmissionController::submit()`, code).

The wizard keeps the server's answer as a list of errors, and "Submit"
stays disabled while there is one. Going back a step and forward again
does not help: the check then answers that the submission has already
been submitted, and the wizard shows the same general notice (code).

Reach (code, unless marked as walked):

- **Submitting to a section or series with editors, on OJS and OMP.**
  `AssignEditors` first calls `SubEditorsDAO::assignEditors()`, which
  sends and logs the "Editor Assigned" email (`EDITOR_ASSIGN`) to each
  editor and fails at the same place. That email has no text in 20
  languages of OJS, all among the 46, and in 6 of OMP. Two of those,
  Arabic and Vietnamese, have the "Submission Needs Editor" text, so
  there only submissions with an editor fail.
- **The same on OPS does not fail** (walked), although the email has no
  text in 10 languages there, French and Spanish among them.
  `assignEditors()` writes only to editors whose role has the submission
  stage, and OPS has only the production stage, so it sends moderators
  nothing.
- **Emails that are logged fail in the same way.** The email to editors
  when a reviewer submits a review (`REVIEW_COMPLETE`) has no text in 45
  of OJS's languages and 10 of OMP's. The same holds for a reviewer who
  accepts a request (`REVIEW_CONFIRM`) and an author who uploads a
  revision (`REVISED_VERSION_NOTIFY`), each with its own list of
  languages.
- **Emails that are not logged go out blank, without an error.** On
  `main` the email that tells authors of a publication
  (`AUTHOR_PUBLICATION_PUBLISHED`) has a text in English only, so every
  journal without English sends it blank. On OPS the "posted" email to
  authors (`POSTED_ACK`) has no text in nine languages, French among
  them.
- **Template names** come out null for the same reason, which breaks the
  "Assign Participant" window:
  [its own report](https://github.com/pkp/e2e/blob/main/docs/issues/pkp-lib-13287-assign-participant-template-no-name-error.md).

## Proposed fix

When none of the journal's languages has a text, use PKP's English text.
The rule belongs in the email template itself, because the code that sends
an email on its own, without an editor writing it, reads the subject and
body through `getLocalizedData()`
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/untranslated-email-blank-submit-fails/fix.diff),
pkp-lib only). In `PKP\emailTemplate\EmailTemplate`:

```php
public function getLocalizedData(string $key, ?string $preferredLocale = null, ?string &$selectedLocale = null): mixed
{
    $value = parent::getLocalizedData($key, $preferredLocale, $selectedLocale);
    if (!empty($value) || !in_array($key, ['name', 'subject', 'body'])) {
        return $value;
    }

    return Repo::emailTemplate()->dao->getUntranslatedText((string) $this->getData('key'), $key) ?? $value;
}
```

`getUntranslatedText()` is a new method of the DAO. It finds the email in
`registry/emailTemplates.xml` and returns its English translation. It
returns null for a template the journal created itself. It reads the file
only when no language has a text, and parsing its 12 KB takes about
0.1 ms, so it needs no cache.

This keeps what 81b4a38ac0 was for. The forms and the API still show only
the journal's languages, and English is used only where the email would
otherwise be blank. The request behind that change, `pkp/pkp-lib#6432`,
asked for English as the default when a translation is missing.

Tried on `main` on the three apps. With the fix, the submission
completes, the three managers get the email with the English text, the
author gets the confirmation, and the discussion holds the author's
comments. A journal that offers Italian and French still sends the
French text, with and without the fix, and "Edit Template" still shows
the Italian text as empty.

**Alternatives:**

- Store the English text instead of the empty string when a language is
  installed. Every install would need its stored texts repaired, a later
  translation would not replace the English, and a journal in Italian
  and French would get English where it gets French today.
- Load the English text in `fromRow()`. It would then appear as a
  language of the template in the API and in "Edit Template".
- Accept an empty body in `renderView()`. The submission would complete,
  but managers would still get a blank email.
- Revert 81b4a38ac0. The forms would show unused languages again.
- Let `submit()` go on when a listener fails. The comments and tasks would
  then survive any such failure, which is worth a change of its own. It
  does not replace this fix: the managers would still get a blank email,
  and catching the exception around `event()` would still skip the
  listeners that had not run yet.

**What goes with it:**

- Backport: the diff applies to 3.5 as written. On 3.4, `git apply`
  refuses it; `patch` takes the change to `DAO.php` with fuzz, and the one
  to `EmailTemplate.php` has to be made by hand.
- Submissions already hit: a manager can assign an editor, write to the
  author, and add the missing tasks or the DOI by hand. An administrator
  can read the comments in the database, in `submission_settings` under
  `commentsForTheEditors`. No screen sends the confirmation again or adds
  the missing log entries.
- The same change gives names to the templates in the "Assign
  Participant" window's report above.
- Left out: the emails an editor writes in a decision or an invitation.
  Their windows get every language's text from the server
  (`PKP\decision\steps\Email::getEmailTemplates()`,
  `PKP\invitation\sections\Email`) and `Composer.vue` takes the one of
  the current language, so an untranslated email still opens empty.
  Italian has no text for "New Review Round Initiated"
  (`EDITOR_DECISION_NEW_ROUND`) and seven more decision emails on OJS.
  A decision email cannot be sent empty, so the editor has to write it.
- Left out: the email of the manual payment plugin, whose texts are in
  the plugin's own file, not in `registry/emailTemplates.xml`.
- Guard: the unit test in the diff, `EmailTemplateTest`.

Small: two methods in pkp-lib and a unit test. The stored texts need no
repair.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/untranslated-email-blank-submit-fails/walk.js)
  with `lib.js` beside it, on an install freshly loaded from PKP's
  default test dataset. This command takes the Steps, with
  `PKP_E2E_LINE=stable-3_5_0` in front for 3.5:

  ```
  PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/untranslated-email-blank-submit-fails/walk.js
  ```

  A word at the end runs another check, each on a fresh load: `control`,
  `assigned` (OPS, a section that keeps its moderators), `after` (the second press and the dashboard lists), `wayround` (the
  text written in "Edit Template" first) and `neighbour` (a journal that
  offers Italian and French).
- Walked on `main` and `stable-3_5_0`, OJS, OMP and OPS, all six as
  Observed, apart from what the next bullet names (pkp/datasets
  c8c71fe3, PostgreSQL, PHP 8.3; MySQL not checked). The control ran on
  the three apps of `main`.
- The dashboard lists and the disabled "Submit" were seen on OJS `main`.
  There the submission page's own request
  (`GET /api/v1/submissions/<id>`) carried the comments in its answer,
  and the page did not show them. Assigning an editor afterwards was not
  driven.
- The fix is applied with
  `node bin/try-fix.js apply <fix.diff> ojs omp ops` and taken out with
  `revert`. "Edit Template" was read on OJS and OMP.
- The diff's unit test ran on OJS `main`: without the fix its first case
  fails (null instead of the English text), with it all three pass
  (run as a copy that reads the test install's configuration file).
- Tips walked: `main` OJS 8d2302c8f6, OMP b02d83db0 and OPS e3793c3433,
  all on lib/pkp df3295ba5e; `stable-3_5_0` OJS 1838d13871, OMP
  079b6c4f8 and OPS 807f78b9f5, all on lib/pkp 8b5600c3fc.
- In Italian the email's subject is translated and its text is not; in
  Catalan both are missing.
- Ways round: writing the text in "Edit Template" was walked on OJS and
  OMP `main`, offering English is the control, and a section that keeps
  one editor was walked on OJS (the submission completes and the editor
  gets the assignment email in Italian).
- 3.4 (code): lib/pkp `stable-3_4_0` 9291a7c93e has the filter in
  `fromRow()`, the empty texts, the same listener and the same exception,
  and its Italian and Catalan files have no text for this email.
- 3.3 (code): lib/pkp `stable-3_3_0` 5dcf8d6e51 sends managers a
  notification built on the general "NOTIFICATION" email and has no such
  exception. That email has no text on OPS in Catalan, nor on OMP in
  Italian, so a blank one may go out there; not walked.
- Introduced: `git blame` on the filter's lines gives 81b4a38ac0 (written
  2023-01-25); its parent reads the default texts of every language. The
  empty strings are older (`pkp/pkp-lib#6328`, 2021) and did no harm
  while the English text was loaded too. `pkp/pkp-lib#9444` later let
  `Mailable::body()` accept null, which moved the failure from there to
  the log.
- `assigned` ran on OPS `main` and 3.5 with the website in French (Canada)
  alone, where "Editor Assigned" has no text. The submission completed,
  the author got the confirmation, and the two moderators were assigned
  and got no email. With the fix the result on `main` was the same.
- A submission with an editor on OJS and OMP in a language without the
  "Editor Assigned" text was read in the code only
  (`SubEditorsDAO::assignEditors()`, the same on `main`, 3.5 and 3.4).
- The language counts come from the `emails.po` files of `main`: a
  language counts when the app has a folder for it and the email's text
  is empty or absent.
- A new journal's or server's first section (code):
  `ContextService::afterAddContext()` creates it without editors, and only
  the section and category forms add any.
- Not driven: the other emails under Reach, the decision and invitation
  windows, and a site where English is not installed at all (the
  fix reads the English file, which every install has).
- Upstream searched 2026-12-29 in pkp/pkp-lib, pkp/ojs, pkp/omp, pkp/ops
  and pkp/ui-library, by the words of the symptom, the error message and
  the class names. `pkp/pkp-lib#13666` (open) shows the same error
  message when an editor empties the "Add Reviewer" message, another
  cause.
