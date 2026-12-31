# In an email template, a placeholder right after a quotation mark shows as plain text, not as a tag

- **Severity** low
- **Effort** small
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; the box shows every placeholder as plain text)
  - 3.3: none (code; the box shows every placeholder as plain text)
- **Introduced** `pkp/ui-library#836` for `pkp/pkp-lib#11803` · [0fe02490](https://github.com/pkp/ui-library/commit/0fe02490d59a244518b95794a8a2a5ecb178ea5e) · 2026-03-19 · Blesilda Biazon (blesildaramirez); on 3.5 `pkp/ui-library#818`
- **Upstream** pkp/pkp-lib#13770 (open), this report's origin. It also says that the email received held "{$submissionTitle}" in place of the title. That was not reproduced and is unexplained, so the fix below does not answer it
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#13770`
- **Checked** 2026-12-31, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

In the text box of an email template, a placeholder shows as a small grey
tag that cannot be changed by accident. A placeholder right after a
straight quotation mark does not. In this line of the default "Review
Confirm" email, the submission's number and authors are tags and the
title is plain text:

```
#{$submissionId} {$authorsShort} — "{$submissionTitle}"
```

A title put between quotation marks with "Insert Content" is a tag at
first, and plain text once the template is saved and opened again.

The email is still right: the title is filled in when it is sent. But one
key pressed inside the plain text can break the placeholder without
any warning, and the email then goes out with the broken code in it.

About half of the default English emails of a journal or press quote the
title this way. The box in which an editor writes the email of a decision
is not affected: the title is already filled in there.

## Impact

- **Lost.** The tag's protection against a stray key, and the editor's
  confidence that the placeholder will work.
- **Who.** Managers and editors who open an email template in "Manage
  Emails". On `main` the title is quoted this way in 34 of the 67 default
  English texts on OJS, 33 of 56 on OMP and 9 of 27 on OPS. The French
  texts have none.
- **Way round.** Leave the plain text as it is; it works. A broken
  placeholder can be inserted again with "Insert Content". The email is
  then right again, but the new placeholder also turns into plain text
  after "Save".

Low: an email comes out wrong only after someone has damaged the
placeholder. It would be medium if an email went out with the placeholder
in it without such an edit; none did in these walks.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, OJS (OMP and OPS: the names in
  brackets).
- An install whose outgoing mail is caught, by Mailpit for example.

Adding a quoted placeholder:

1. Sign in as `dbarnes`, open Settings › Workflow › "Emails" and press
   "Add and edit templates".
2. Press "Edit" on "Review Confirm", then "Edit" on the template of the
   same name (OPS: "New Version Posted"; on 3.5 "Posted
   Acknowledgement").
3. Look at the placeholders in "Body". On OJS and OMP the third line
   already holds the submission's title in quotation marks.
4. Click at the end of the text, press Enter and type `Title: ""`. Put
   the caret between the two marks, press "Insert Content" and then
   "Insert" on "{$submissionTitle}". A grey tag stands between the marks.
5. Press "Save" and open the template again as in step 2.
6. Have the email sent: sign in as `jjanssen`, open the review of
   submission 12 (`/index.php/publicknowledge/reviewer/submission/12`),
   tick the consent to the privacy statement and press "Accept Review,
   Continue to Step #2" (OMP: `alzacharia`, submission 2). OPS: as
   `dbarnes`, open preprint 1
   (`/index.php/publicknowledge/en/dashboard/editorial?workflowSubmissionId=1`),
   open "Title & Abstract" in its menu, press "Post", and press "Post"
   again in the "Post the preprint" window.
7. Read the email sent to `dbarnes@mailinator.com` (OMP:
   `rvaca@mailinator.com`; OPS: `ccorino@mailinator.com`).

Breaking it (OJS, OMP):

8. On a freshly loaded dataset take steps 1 to 5 again. Click at the end
   of the last line, press Left Arrow once and Backspace once, and press
   "Save".
9. Sign in as `phudson` (OMP: `gfavio`), who has a review request of
   their own on the same submission. Accept it as in step 6 and read the
   email.

**Expected**: at steps 3 and 5 the quoted placeholder is a grey tag like
the others. At step 8 Backspace takes the whole tag away and leaves no
broken code.

**Observed**: at steps 3 and 5 it is plain text, while the placeholders
around it are tags:

```
Title: "{$submissionTitle}"
```

The email of step 7 is right: `Title: "Sodium butyrate improves growth
performance of weaned piglets during the first period after weaning"`.

At step 8 Backspace deletes the closing brace alone, "Save" accepts the
text, and the email of step 9 reads:

```
Title: "{$submissionTitle"
```

## Cause

The box is TinyMCE, and `FieldRichTextarea.vue` (lib/ui-library
`src/components/Form/fields/`, line 221) tells it what to turn into a
tag:

```js
noneditable_regexp: /\{\$[\w]+\}/g,
```

TinyMCE applies the pattern to the text's HTML each time a text is loaded
into the box. To keep out of attributes such as `href="{$submissionUrl}"`
it skips every match that follows a `"`, without checking whether that
`"` is inside an HTML tag (`replaceMatchWithSpan()` in `tinymce.js`, "Is
value inside an attribute then don't replace"). A quotation mark in the
text looks the same to it.

"Insert Content" loads the placeholder alone, with no mark before it, so
it becomes a tag at first. The saved text has the mark, so the tag is
gone the next time the template opens.

A mark written as `&quot;` does not trip the check. The default "Posted
Acknowledgement" text on OPS is written that way and opens with the title
as a tag; the first "Save" stores a plain `"`, and from then on it is
plain text.

The setting came with 0fe02490, which brought to these boxes the locked
tags the older forms already had. Before it, on 3.5 and `main`, every
placeholder in them was plain text.

Reach:

- The other boxes for writing a text with placeholders use the same
  component: the "Signature" on the "Emails" tab and the text of a task
  template. Read in the code.
- The window for writing an email (`Composer.vue`: decisions, invitations)
  uses it too, but fills the placeholders in before TinyMCE sees the text.
  On OJS the two emails of "Decline Submission" open with the title in
  quotation marks. "{$recipientName}" can stay a placeholder there, when
  each recipient gets an email of their own or none is chosen yet. After
  a quotation mark it would be plain text (read in the code); no default
  text has it so.
- The one-line box for titles (`FieldRichText.vue`) inherits the setting
  but offers no placeholders. Read in the code.
- The older forms (the review request and reminder windows) are not
  affected. `SiteHandler.js` in lib/pkp makes their tags with a pattern of
  its own, which asks whether the match is inside an HTML tag. Read in the
  code.
- Sending is not affected: `Mailer::compileParams()` in lib/pkp replaces
  a placeholder whatever stands next to it, and leaves a name it does not
  know as it is.

## Proposed fix

Before TinyMCE applies the pattern, write a `"` that stands in the text
right before a placeholder as `&quot;`, in `FieldRichTextarea.vue`
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/quoted-placeholder-not-a-tag/fix.diff)):

```diff
 				...this.init,
+				// Run the setup of the init prop as well
+				setup: (editor) => {
+					// TinyMCE takes a match of noneditable_regexp right after a " for an
+					// attribute's value and leaves it as it is. Encode such a quote when it
+					// stands in the text, so that "{$variable}" becomes a tag too.
+					editor.on('BeforeSetContent', (e) => {
+						if (typeof e.content === 'string' && e.format !== 'raw') {
+							e.content = e.content.replace(
+								/"(?=\{\$\w+\}(?![^<]*>))/g,
+								'&quot;',
+							);
+						}
+					});
+					if (this.init.setup) {
+						this.init.setup(editor);
+					}
+				},
```

The test for "inside an HTML tag", `(?![^<]*>)`, is the one
`SiteHandler.js` uses. TinyMCE turns `&quot;` back into `"` as it reads
the text, so what is saved does not change. The last lines run the
`setup` that `FieldPreparedContent` and `Composer` pass in, which adds
their "Insert Content" and "Attach Files" buttons. `FieldRichText` puts a
`setup` of its own in place of this one, so the fix does not reach the
one-line box, which has no use for it.

Tried on `main`, on OJS, OMP and OPS: the quoted placeholder is a tag at
steps 3 and 5, the email is right, and on OJS the Backspace of step 8
takes the whole tag away. Templates the steps do not touch, such as
"Review Reminder", keep their links' addresses, and the text the box
would save is the same with the fix and without it. Typing a letter and
undoing it gives that same text back.

This is a proposal; the team decides.

**Alternatives**:

- Let `noneditable_regexp` match the mark as well. The mark would become
  part of the locked tag and could no longer be edited.
- Write `&quot;` or other quotation marks in the default texts. It does
  nothing for texts the journal wrote, and the first "Save" turns
  `&quot;` back into `"`.
- Have TinyMCE correct its check. That is the root, but it is not PKP's
  code, and the installs would wait for a release.

**What goes with it**:

- No data repair: the stored texts are right.
- Backport: the diff applies to 3.5 as it stands (a dry run of `patch`).
- A test: an e2e scenario that saves a template with a quoted
  placeholder, opens it again and finds a tag.

Small: one handler in one component, following a pattern the code already
uses, and a test.

## Evidence

- The script
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/quoted-placeholder-not-a-tag/walk.js)
  (helpers in `lib.js` beside it) takes steps 1 to 7; with `stray` steps
  8 and 9 (OJS, OMP); with `nb` it reads templates the steps do not
  touch, to compare them with the fix and without it; with `compose`
  (OJS) it opens the two emails of "Decline Submission" on submission 7
  and records nothing.
  Run on an install freshly loaded from the default dataset:
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/quoted-placeholder-not-a-tag/walk.js [stray|nb|compose]`,
  with `PKP_E2E_LINE=stable-3_5_0` in front for 3.5. It types the version
  and app after "Title", to tell the emails of several runs apart, and
  opens "Manage Emails" by its address.
- Steps 8 and 9 and the decision emails were walked on `main` only. 3.5
  shows the same plain text at step 5.
- On OPS `main` a first post sends "New Version Posted" instead of
  "Posted Acknowledgement", a fault of its own
  ([U49-OPS4](https://github.com/pkp/e2e/blob/main/docs/issues/U49-OPS4-first-post-thanked-for-new-version.md)),
  so the steps edit that email there.
- Unverified: the origin's email with the whole "{$submissionTitle}" in
  it. All six walks of steps 1 to 7 (three apps, `main` and 3.5) sent the
  title. The damaged placeholder of step 9 is not the same text: it lacks
  the closing brace. The origin does not show the email or say which one
  it was.
- Fix trial: `node bin/try-fix.js apply` of
  [fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/quoted-placeholder-not-a-tag/fix.diff)
  on each app, the steps, `nb` (and `stray` on OJS), the revert, then
  `nb` again. `nb` reads "Submission Confirmation", "Review Reminder" and
  "Statistics Report Notification" (OPS: "Posted Acknowledgement" and the
  last).
- No request failed on the server and no page script failed in any walk.
- The counts of default texts come from the `main` dataset's
  `email_templates_default_data`, the bodies in English and in French
  with a `"` before a placeholder outside an attribute.
- Walked on PostgreSQL and PHP 8.3, pkp/datasets bb3985ed (2026-12-30).
  MySQL not checked; nothing here depends on the database.
- Branch tips:
  - `main`: OJS 8de502dab7, OMP 767166696, OPS 824447c283; pkp-lib
    df3295ba5e; ui-library 2d8999b9 (OJS), f8f56a67 (OMP, OPS); TinyMCE
    8.12.0.
  - 3.5: OJS 1838d13871, OMP 079b6c4f8, OPS 807f78b9f5; pkp-lib
    8b5600c3fc; ui-library 0f33b2fc (OJS, OMP), 71c96fb7 (OPS); TinyMCE
    7.9.3.
  - 3.4: OJS de05379a4d, OMP 6647ac79c, OPS 41b29a3db3; pkp-lib
    9291a7c93e; ui-library a82664be.
  - 3.3: OJS 6cf2a862e6, OMP a7c77286c, OPS 7d64ebd691; pkp-lib
    5dcf8d6e51; ui-library 7f29ba6b.
- Code reads:
  - 3.4: `FieldRichTextarea.vue` loads TinyMCE's noneditable plugin but
    sets no pattern for it, so no placeholder becomes a tag.
  - 3.3: the box makes tags only from a list of placeholders its form
    hands it, and `PKPEmailTemplateForm.inc.php` hands "Body" none.
- Introduced, the trace: `git log -L` on the setting's line ends at
  0fe02490 on `main`; 3.5 has it as 6aa09312.
- Upstream search (2026-12-31), pkp/pkp-lib, pkp/ojs, pkp/omp and
  pkp/ui-library, by the symptom's words, `noneditable`,
  `noneditable_regexp`, `mceNonEditable` and `FieldRichTextarea`: no
  second issue and no pull request. A search of tinymce/tinymce for
  `noneditable_regexp` found no issue about the quotation mark.
