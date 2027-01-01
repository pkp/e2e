# After an upgrade to 3.5.0-2 or later, email signatures show "{$journalName}" or "{$pressName}" instead of the name

- **Severity** low
- **Effort** medium
- **Kind** regression
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none
  - 3.3: none (code)
- **Introduced** `pkp/ojs#4898`, `pkp/omp#2163` and `pkp/ops#1133` for `pkp/pkp-lib#10962` · [b588e469ef](https://github.com/pkp/ojs/commit/b588e469ef5d1525a92f032640ce414d6e019dec), [1bc99f8349](https://github.com/pkp/omp/commit/1bc99f834901b401958a9dae4bc1756f11cf861b), [c3cc15ea14](https://github.com/pkp/ops/commit/c3cc15ea1460e9b22b37924a21b2861dcac47854) · 2025-11-28 (3.5.0-2; `main` 2026-01-09) · hafsa-naeem (Hafsa-Naeem); the initials earlier, for `pkp/pkp-lib#11125` (Cause)
- **Upstream** pkp/pkp-lib#13356 (open), this report's origin: the signature is the only part of it found to remain after an upgrade to today's `main` or 3.5, where the email templates' own texts are right; pkp/pkp-lib#9158 (open), covering old codes in the email templates, not in the signature
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#13356`
- **Checked** 2027-01-01, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

On 3.4, 3.5.0-0 or 3.5.0-1, a manager puts the journal's, press's or
server's name into the email "Signature" with "Insert Content". After an
upgrade to 3.5.0-2 or later, `main` included, every email that carries
this signature shows the code itself, such as "{$pressName}", where the
name should be. Authors see it in the confirmation of their submission.

The rest of each email is right. Nothing tells the manager that the
signature no longer works, and the "Signature" box shows the old code
just like a working one. A manager who notices puts it right once, by
inserting the name again and saving.

The address code from those versions fails too, and so does the initials
code from 3.4, already from 3.5.0-0 on. The signature an install starts
with has the name written out and stays right, and a site that goes from
3.3 straight to 3.5 is not hit.

## Impact

- **Lost**: the name in the signature, or the address or initials if
  the manager inserted those.
- **Who**: authors, editors and reviewers who receive the automatic
  emails (submission confirmation, editor assigned, review reminders) of
  a journal, press or server upgraded to 3.5.0-2 or later, whose manager
  inserted the name or address code on 3.4, 3.5.0-0 or 3.5.0-1. With the
  initials code, which only OJS and OMP 3.4 offered under its old name,
  the emails are wrong from 3.5.0-0 on.
- **Way round**: Settings › Workflow › "Emails" › "Signature": delete the
  old code, press "Insert Content", insert "{$contextName}" for the name,
  "{$contextUrl}" for the address or "{$contextAcronym}" for the
  initials, and "Save".

Low: the emails arrive and say what they should, and only the signature
reads wrong. If the default signature held such a code, every upgraded
install would be hit, and this would be medium.

## Steps to reproduce

Preconditions:

- An install of OMP 3.4 with the default dataset for `stable-3_4_0`,
  running 3.4's code. [OJS, OPS: the same, with the names in brackets.]
- The code of `main` or 3.5, to upgrade to.
- A mail catcher that receives the install's mail.

On 3.4:

1. Sign in as `dbarnes`. Open Settings › Workflow › "Emails".
2. In "Signature", replace the text with "Editorial office, ". Press
   "Insert Content" and press "Insert" beside "{$pressName}" ("The
   press's name") [OJS "{$journalName}", OPS "{$serverName}"].
3. Type ", contact: " and insert "{$contactName}" the same way. Press
   "Save".

Upgrade:

4. Put the new code in place and run `php tools/upgrade.php upgrade`.

An editor's message:

5. Sign in as `dbarnes`. Open Settings › Workflow › "Emails" and read
   "Signature". The box draws every code in capitals: "{$pressName}"
   reads "{$PRESSNAME}" there. This report writes codes as they are
   stored and sent.
6. Open submission 3, "The Political Economy of Workplace Injury in
   Canada" [OJS 4, "Computer Skill Requirements for New and Existing
   Teachers: Implications for Policy and Practice"; OPS 1, "The influence
   of lactation on the quantity and quality of cashmere production"]. In
   "Participants" press "Assign".
7. Choose "Series editor" [OJS "Section editor", OPS "Moderator"], press
   "Search" and choose "Minoti Inoue". Choose the predefined message
   "Assign Editor" [OPS "Editor Assigned"] and read the end of "Message".
8. Press "OK" and read the email to `minoue@mailinator.com`.

An author's confirmation:

9. Sign in as `aclark` [OJS, OPS `ccorino`], make a submission and submit
   it.
10. Read the email "Thank you for your submission to Public Knowledge
    Press" [OJS "… to Journal of Public Knowledge", OPS "… to Public
    Knowledge Preprint Server"] to that author.

**Expected**: "Signature" holds "{$contextName}", the code the new version
uses, and "Message" and both emails carry:

```
Editorial office, Public Knowledge Press, contact: Ramiro Vaca
```

[OJS "Editorial office, Journal of Public Knowledge, contact: Ramiro
Vaca"; OPS "Editorial office, Public Knowledge Preprint Server, contact:
Ramiro Vaca".]

**Observed**: "Signature" still holds "{$pressName}", while "Insert
Content" now offers "{$contextName}" and no "{$pressName}". "Message" and
both emails carry:

```
Editorial office, {$pressName}, contact: Ramiro Vaca
```

[OJS "Editorial office, {$journalName}, contact: Ramiro Vaca"; OPS
"Editorial office, {$serverName}, contact: Ramiro Vaca".]

Control: "{$contactName}", whose code did not change, is filled in. The
same submission made on 3.4, before the upgrade, gets the press's name.

## Cause

On 3.4, each app named the context's email variables after itself:
`classes/mail/variables/ContextEmailVariable.php` set `CONTEXT_NAME` to
`journalName`, `pressName` or `serverName`, and the address and the
signature likewise; OJS and OMP also had `journalAcronym` and
`pressAcronym` for the initials. The old names went in two steps:

- `pkp/pkp-lib#11125` renamed the initials to `contextAcronym` in 3.5.0-0
  ([a0dda060df](https://github.com/pkp/ojs/commit/a0dda060df262bb544aea4a44f3801a2bb32be1a),
  [3610bcf433](https://github.com/pkp/omp/commit/3610bcf4333daac2f000da5f124e182e7f045c1b),
  taslangraham). Its upgrade step, `I11125_UpdateEmailTemplateVariables`,
  rewrites two email templates only, `COPYEDIT_REQUEST` and
  `LAYOUT_REQUEST`.
- `pkp/pkp-lib#10962` removed the apps' names for the name, address and
  signature in 3.5.0-2 (the commits in Introduced), so every app now uses
  pkp-lib's `contextName`, `contextUrl` and `contextSignature`.

The upgrade step written for the second change, lib/pkp
`classes/migration/upgrade/v3_5_0/I10962_UpdateEmailTemplateVariables.php`
`up()`, maps all the old names, the initials included, but rewrites them
in two tables only: `email_templates_default_data` and
`email_templates_settings`. The "Signature" is text with the same
variables, but it is stored as the setting `emailSignature` in
`journal_settings`, `press_settings` or `server_settings`. Neither step
touches it.

When an email is built, lib/pkp `ContextEmailVariable::getContextSignature()`
fills the stored signature from the new names. `Mailer::compileParams()`
replaces only the names it is given, so an old one stays in the text.

Reach:

- Every email whose text holds `{$contextSignature}`. In the default
  texts these are the submission confirmations, editor assigned, the two
  automatic review reminders, the editorial statistics report, the
  account validation, the ORCID requests, OJS's open access notice and
  OPS's posted acknowledgements. The submission confirmation, editor
  assigned and the "Assign Editor" message were seen; the others were
  read in the code.
- The address code (`{$pressUrl}` and its twins) fails the same way from
  3.5.0-2 on, and a link in the signature made with it leads nowhere. The
  initials code (`{$journalAcronym}`, `{$pressAcronym}`) fails from
  3.5.0-0 on; OPS 3.4 had none (code).
- A site that began on 3.5.0-0 or 3.5.0-1 and took a later point release:
  those two releases still offered the old name and address codes (code).
- Not a site that goes from 3.3 straight to 3.5: 3.3's "Signature" already
  stores the name as `{$contextName}`, and no upgrade step changes it
  (code).
- No other journal, press or server setting is filled from these
  variables (code). The customized email templates are in
  `email_templates_settings`, which the step already rewrites.

## Proposed fix

A proposal; the team decides. Let the same upgrade step rewrite the
signature too, in lib/pkp `I10962_UpdateEmailTemplateVariables::up()`
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/signature-keeps-old-variable-after-upgrade/fix.diff)):

```php
$contextSettingsTable = Application::getContextDAO()->settingsTableName;
// … inside the loop over the old and new names, after the two template tables
DB::update(
    "UPDATE {$contextSettingsTable}
        SET setting_value = replace(setting_value, ?, ?)
      WHERE setting_name = ?
        AND setting_value LIKE ?",
    [$oldToken, $newToken, 'emailSignature', $like]
);
```

The step already owns the rename and holds the map of names for each app,
the initials of `pkp/pkp-lib#11125` included, so those are repaired too.
`I13778_RepairRenamedLocaleDefaults` finds the settings table the same
way.

It also repairs installs that are already upgraded. On `stable-3_5_0` the
step runs in the `3.5.0.0`–`3.5.0.99` block of each app's
`dbscripts/xml/upgrade.xml`, so the next 3.5 release runs it again. On
`main` it runs in the block for every upgrade to 3.6. Running it twice
changes nothing more.

Tried on `main` on the three apps: after the upgrade, "Signature" holds
"{$contextName}", and "Message" and the emails show the name. A signature
without an old code, every other journal, press or server setting and the
email templates read the same after an upgrade with the fix and one
without. On 3.5 the changed step was run on installs already upgraded with
the fault, and it repaired their signatures.

**Alternatives**

- Accept the old names when the signature is filled
  (`getContextSignature()`): the old codes would stay in the box although
  "Insert Content" no longer offers them, and the second set of names that
  `pkp/pkp-lib#10962` removed would be back.
- A new migration beside this one: the same statement, with the map of
  names copied and three `upgrade.xml` files to change.

**What goes with it**

- The same diff applies to `stable-3_5_0` as written.
- A unit test for the step, in lib/pkp: a signature with each old name
  comes out with the new one, and a signature without any is unchanged.
  It starts from nothing, since neither the apps nor lib/pkp have a test
  of an upgrade step today. `getMappings()` returns only the running app's
  names, so each app's test run covers its own: `journal*` on OJS,
  `press*` on OMP, `server*` on OPS.

Medium: one statement in an existing upgrade step, but it repairs stored
data and needs a test of its own.

## Evidence

- Kept scripts, in
  [shared/playwright/checks/issues/signature-keeps-old-variable-after-upgrade](https://github.com/pkp/e2e/tree/main/shared/playwright/checks/issues/signature-keeps-old-variable-after-upgrade):
  `sign34.js` (steps 1 to 3, on a `stable-3_4_0` dataset install),
  `carry.js` (step 4: that install's database and files copied under the
  newer code, then the app's own upgrade) and `walk.js` (steps 5 to 10):
  - `PKP_E2E_LINE=stable-3_4_0 PROBE_FEATURE=<3.4 feature> PROBE_AGENT=<a> node bin/probe.js all <folder>/sign34.js`
  - `node <folder>/carry.js ojs,omp,ops <3.4 fleet> <target fleet>`, after
    a reset of the target with `PKP_E2E_DATASET_BRANCH=stable-3_4_0 PKP_E2E_DATASET_NO_UPGRADE=1`
  - `PROBE_FEATURE=<f> PROBE_AGENT=<a> node bin/probe.js all <folder>/walk.js`
    (`PART=submit` with `PKP_E2E_LINE=stable-3_4_0` is the 3.4 control;
    `PART=wayround` walks the way round, `MODE=nb` the check that the fix
    reaches no further). 3.5: `PKP_E2E_LINE=stable-3_5_0` in front of the
    last two.
- The scripts' signature opens "lr0101a editorial office, " where the
  Steps say "Editorial office, ".
- Walked on `main` (OJS 8de502dab7, OMP 767166696, OPS 824447c283; lib/pkp
  df3295ba5e), on `stable-3_5_0` (OJS 1838d13871, OMP 079b6c4f8, OPS
  807f78b9f5; lib/pkp 8b5600c3fc) and, as the control, steps 1 to 3 and 9
  to 10 on `stable-3_4_0` (lib/pkp c0bff44f51), from pkp/datasets 36523b59
  (2026-12-31), PostgreSQL. MySQL not checked; the fix's statement has the
  form of the step's own on `email_templates_settings`. The way round was
  walked on `main`.
- 3.4 (code; lib/pkp 9291a7c93e, OJS de05379a4d, OMP 6647ac79c, OPS
  41b29a3db3): the "Signature" form offers the names the emails fill.
  3.3 (code; lib/pkp 5dcf8d6e51): the form's one code is `{$contextName}`,
  drawn as the name and stored as the code (ui-library
  `FieldRichTextarea.vue`), and `MailTemplate` fills it.
- The fix on `main`: `node bin/try-fix.js apply <folder>/fix.diff <app>`,
  the target reset, `carry.js` and `walk.js`. On 3.5: the same `apply`,
  then `bin/run-migration.php` with the step's class on the upgraded
  install.
- `pkp/pkp-lib#13356` shows raw codes in the templates' own text too,
  `{$pressSignature}` among them. After an upgrade from 3.4 no default
  email text on `main` or 3.5 holds an old name; the dataset has no
  customized template, so those were read in the code only. How the press
  in that issue came by the codes is not known.
- Releases (app tags): `3_4_0-10` has all the old names, `3_5_0-0` and
  `3_5_0-1` the old name, address and signature but `contextAcronym`, and
  `3_5_0-2` none. On `main` the second rename is
  [5932b0932e](https://github.com/pkp/ojs/commit/5932b0932e9b55761aae8a703197b1f700cc615d)
  (`pkp/ojs#5240`),
  [6aee5ccfa5](https://github.com/pkp/omp/commit/6aee5ccfa5a4d502019a745a83f6db0fbb48bfd8)
  (`pkp/omp#2198`) and
  [03ed15b966](https://github.com/pkp/ops/commit/03ed15b966e6a403123bdad8b590837bf6324510)
  (`pkp/ops#1165`). The upgrade step came with `pkp/pkp-lib#11778` (3.5,
  [76e709b805](https://github.com/pkp/pkp-lib/commit/76e709b805c45b1f9164fbc874a881ec6d429e96))
  and `pkp/pkp-lib#12164` (`main`,
  [9020247d95](https://github.com/pkp/pkp-lib/commit/9020247d95bb40d02799df897e6c92ba1c13e92b)).
- Not driven: the upgrade from 3.5.0-0 or 3.5.0-1, and the address and
  initials codes. The unit test proposed was not written.
