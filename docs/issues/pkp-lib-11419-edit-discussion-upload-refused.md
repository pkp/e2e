# An editor editing a discussion someone else started is refused "Upload File"

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Affects**
  - main: none
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: OJS, OMP, OPS (code)
- **Introduced** `pkp/pkp-lib#6292` for `pkp/pkp-lib#6057` · [5f383f87c3](https://github.com/pkp/pkp-lib/commit/5f383f87c30496e3de612aeb1bb2f4f5f80f4629) · 2020-10-19 · Nate Wright (NateWr)
- **Upstream** pkp/pkp-lib#11419 (open), this report's origin
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#11419`
- **Checked** 2026-12-28, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

Every editorial role, from section editors and moderators up to the site
administrator, can edit a discussion that someone else started: its
participants, subject and first message. The edit window also offers
"Upload File", but pressing it opens a window that reads only "You do not
have access to this discussion message." instead of the upload form.

This happens every time, in every stage. The file can still be sent with
a reply in the same discussion.

`main` is clear because its discussion window was replaced and the
permission rule behind it changed. The stable versions keep the old
window, so they need a fix of their own, not a backport.

## Impact

- **Lost:** no data. The upload to the first message cannot be made.
- **Who:** the site administrator, managers, editors, section editors,
  series editors and moderators. On 3.3 the site administrator is
  offered "Edit" only when they also have a manager role.
- **Way round:** "Add Message" in the same discussion takes the upload.
  "Select Files", beside "Upload File", attaches a file that is already
  on the submission; on a preprint server its list is usually empty.

Medium: an offered action always fails for these roles, but there is a
way round on screen.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `stable-3_5_0`, context
  `publicknowledge`.
- Any small file to upload.
- OPS only, since its dataset holds no discussion: sign in as
  `dbuskins` (Moderator), open submission 1, "The influence of lactation
  on the quantity and quality of cashmere production", and under
  "Discussions" press "Add discussion". Tick "Stephanie Berardo", fill
  in "Subject" and "Message", and press "OK".

Steps:

1. Sign in as `dbarnes` (Journal editor; Press editor on OMP; Preprint
   Server manager on OPS).
2. Open the submission's discussions:
   - OJS: submission 2, "The influence of lactation on the quantity and
     quality of cashmere production", "Review (Round 1)", "Review
     Discussions".
   - OMP: submission 6, "The Information Literacy User's Guide",
     "Internal Review (Round 1)", "Review Discussions".
   - OPS: submission 1, "Discussions".
3. Press the discussion's name: "Editor Recommendation", which `minoue`
   wrote (OPS: the one `dbuskins` added).
4. Beside "Participants" press "Edit". "Update discussion" opens.
5. Under "Attached Files" press "Upload File".

**Expected:** "Upload a Discussion File" opens on "1. Upload File". Once
the file has gone through the three steps, it is listed under "Attached
Files". Press "OK" and open the discussion again: the file is under its
first message.

**Observed:** "Upload a Discussion File" opens with one line and nothing
to press but "Close":

```
You do not have access to this discussion message.
```

Control: "Add Message" in the same discussion, then "Upload File", opens
the upload form, and the file is saved with the reply.

## Cause

Two rules decide who may change a discussion's first message, and they
disagree.

`QueriesAccessHelper::getCanEdit()` decides who gets "Edit". It always
allows managers, site administrators and sub editors, whoever wrote the
discussion.

`NoteAccessPolicy::effect()` (pkp-lib, 3.5 lines 92–96) decides who may
upload to a message. In write mode it refuses everyone but the message's
writer:

```php
// Notes can only be edited by their original creators
if ($this->_accessMode === self::NOTE_ACCESS_WRITE
        && $note->userId != $this->_request->getUser()->getId()) {
    return AuthorizationPolicy::AUTHORIZATION_DENY;
}
```

`FileUploadWizardHandler::authorize()` adds this policy for every upload
to a discussion. The edit window's file list,
`QueryNoteFilesGridHandler`, offers "Upload File" without asking it.

The policy came with the refactoring of submission files
(`pkp/pkp-lib#6057`), which also tightened who may access them. Until
then the upload asked only for access to the submission's stage, which
these roles have.

Reach:

- `FileUploadWizardHandler` is the only class that adds this policy on
  3.5, 3.4 and 3.3 (code).
- "Select Files" and a listed file's "Edit" and "Delete" are checked by
  other policies, which allow these roles (code; "Select Files" also on
  screen).
- A reply cannot be edited, only written or deleted, so the first
  message is the only one the two rules disagree on.
- `main` no longer has the fault. `pkp/pkp-lib#11804` added a new
  discussion window behind the `enable_new_discussions` setting; it
  uploads through the REST API, not this wizard. `pkp/pkp-lib#12246`
  then removed the old window and the setting. `pkp/pkp-lib#12313` also
  lets the same three roles write to a first message in
  `NoteAccessPolicy`.
- On 3.5 and 3.4 the two rules differ on time as well. `getCanEdit()`
  gives an assistant, author or reviewer one hour to edit a discussion
  they started; the policy lets a message's writer upload to it without
  a limit.

## Proposed fix

Recommended: let `NoteAccessPolicy` ask `getCanEdit()`, the rule that
already decides who gets "Edit". Whoever may edit a discussion may then
write to its first message; every other message stays its writer's alone.

```diff
+use APP\facades\Repo;
+use PKP\controllers\grid\queries\QueriesAccessHelper;
 …
-        // Notes can only be edited by their original creators
+        // Notes can only be edited by their original creators, except a discussion's first note,
+        // which anyone who may edit the discussion may edit too
         if ($this->_accessMode === self::NOTE_ACCESS_WRITE
                 && $note->userId != $this->_request->getUser()->getId()) {
-            return AuthorizationPolicy::AUTHORIZATION_DENY;
+            $accessHelper = new QueriesAccessHelper($this->getAuthorizedContext(), $this->_request->getUser());
+            if (Repo::note()->getHeadNote($query->id)?->id !== $note->id || !$accessHelper->getCanEdit($query->id)) {
+                return AuthorizationPolicy::AUTHORIZATION_DENY;
+            }
         }
```

Calling the helper keeps one rule instead of two that can drift apart
again. It makes a policy depend on a class under `controllers/`, which
other pkp-lib classes already do (`PendingRevisionsNotificationManager`,
`PKPTemplateManager`).

The whole change, with its unit test:
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/edit-discussion-upload-refused/fix.diff).

Tried on `stable-3_5_0`, on OJS, OMP and OPS: the Steps end as Expected,
and the file is under the first message after "OK". Uploads that worked
before still work: those of the person who started the discussion, under
"Edit", and those sent with a reply. The unit test shows that an editor
is still refused on someone else's reply, and an assistant, author or
reviewer on any message they did not write.

**Alternatives:**

- Write the three roles out in the policy, as `main` does: the same
  result on 3.5, but a second copy of the rule, and 3.3 would need a
  different list, since its `getCanEdit()` leaves out the site
  administrator.
- Copy `main`'s version of the policy: it refuses every message but the
  first, even to its writer. On 3.5 a reply's upload goes through the
  same policy, so "Upload File" under "Add Message" would stop working.
- Hide "Upload File" from an editor who is not the writer: it removes the
  dead end, but "Select Files" and "Delete" would still change the same
  message's files, and the upload would stay impossible.

**What goes with it:**

- No stored data changes, and no other caller is affected.
- The writer's upload without a time limit stays as it is. It is not
  what refuses the editor, and `main` got its one-hour limit as a change
  of its own (`pkp/pkp-lib#12313`).
- 3.4: the same change with that branch's objects:
  `$query->getHeadNote()`, `getId()` and `getUserId()`. Its
  `getCanEdit()` allows the same three roles as 3.5's.
- 3.3: as for 3.4, with `import()` for the helper and without `?->`,
  since the branch supports PHP 7.3. Its `getCanEdit()` allows managers
  and sub editors only, and the call follows that without a change.
- The unit test does not carry over: it builds its data with 3.5's
  `Query` and `Note` models and marks its class with a PHPUnit 11
  attribute. On 3.4 and 3.3 it would be written anew, with `QueryDAO` and
  `NoteDAO` and for PHPUnit 9; without it, the Steps are the check.
- Guard: the unit test in the diff, `NoteAccessPolicyTest`. Its
  editors' case fails on today's code.

Small: one condition in one shared class, with its unit test.

## Evidence

- Kept script:
  [shared/playwright/checks/issues/edit-discussion-upload-refused/walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/edit-discussion-upload-refused/walk.js)
  (helpers in `lib.js` beside it; its header gives the command and the
  modes: the Steps by default, `MODE=around` the other roles and the ways
  round, `MODE=nb` the neighbour check).
- Walked on PKP's default test dataset (pkp/datasets b4d5108f,
  2026-12-27), PostgreSQL, PHP 8.3. The fault does not depend on the
  database; MySQL not checked.
- 3.5, all three apps: Observed as written, for `dbarnes`. The refused
  request, `start-wizard`, answers 200 with `status: false` and the
  message. `admin` was refused the same way on the three apps, and
  `dbuskins` (Section editor, Series editor) on OJS and OMP. An OPS
  moderator editing someone else's discussion was not driven; the code
  treats the role as a sub editor.
- Ways round, 3.5: a reply with an upload saved on the three apps.
  "Select Files" attached a file on OJS and OMP; on OPS its list read
  "No Items".
- `main`, all three apps: `dbarnes` edits the same discussion
  ("Edit" in its row menu), "Attach Files" › "Upload File", "Save"; the
  file is under the first message. On OJS and OMP `minoue` was ticked
  under "Participants" first, since `main` asks for the creator to be a
  participant.
- Fix trial on `stable-3_5_0`, each app on its own, with
  `PKP_E2E_LINE=stable-3_5_0 node bin/try-fix.js apply shared/playwright/checks/issues/edit-discussion-upload-refused/fix.diff <app>`.
  With the fix in, the Steps end as Expected, and in `MODE=around`
  `admin` can upload too, as can `dbuskins` on OJS and OMP. `MODE=nb`
  ran with the fix in and again with it out, and gave the same result.
- The unit test ran on OJS 3.5 with PHPUnit 11.5.58. Its three tests pass
  with the fix; with today's policy the editors' test fails.
- The changes for 3.4 and 3.3 were worked out from the code and not
  tried.
- `main`'s version of the policy was read, not tried, on 3.5.
- Code reads: `main` OJS 72ce089930 (pkp-lib 63c92db834), OMP
  fdaa061ad7 and OPS 02762db6f4 (pkp-lib d08e06d6ca); `stable-3_5_0` OJS
  f773b2bdae, OMP 2b54ca0344, OPS a01504111a, pkp-lib f8d3de8bd3;
  `stable-3_4_0` pkp-lib 02ad930c96 and `stable-3_3_0` pkp-lib
  d37257454f. On both, `NoteAccessPolicy` has the same condition (3.4 line
  93, 3.3 line 84), the upload wizard adds it in write mode (3.4 line
  151, 3.3 line 134) and `QueryNoteFilesGridHandler` offers the upload.
  `getCanEdit()` allows managers, site administrators and sub editors on
  3.4, managers and sub editors on 3.3. No app has an upload wizard
  handler of its own on 3.4 or 3.3.
- Introduced: `git blame` on the condition passes through formatting
  commits (e3f570bc37, cb68292968, d24432eb64) to 5f383f87c3, which
  created the class and added it to the wizard. The first release with
  it is 3.3.
- That the upload worked before is read in the code; no older version
  was run. At that commit's parent, the apps' own
  `FileUploadWizardHandler::authorize()` checked a new file with
  `ReviewStageAccessPolicy` alone. The edit window already offered the
  upload, and `getCanEdit()` already allowed managers and sub editors.
- Gone on `main` with
  [2ceea5cd28](https://github.com/pkp/pkp-lib/commit/2ceea5cd28a613f168e80b3fdfb76537ccafc915)
  (`pkp/pkp-lib#11804`, the new window),
  [1b200a5549](https://github.com/pkp/pkp-lib/commit/1b200a5549e4d773d40da6f4e2f7b6328a6b7af4)
  (`pkp/pkp-lib#12246`, the old window and the setting removed) and
  [072b8e9910](https://github.com/pkp/pkp-lib/commit/072b8e9910b2d2ef263e3ece1252750b1559f89f)
  (`pkp/pkp-lib#12313` for `pkp/pkp-lib#12278`, the policy).
- Upstream search (2026-12-28), pkp/pkp-lib, pkp/ojs, pkp/omp and
  pkp/ui-library, by the symptom, the message and the class names: only
  the origin issue concerns this fault, and no pull request names it.
