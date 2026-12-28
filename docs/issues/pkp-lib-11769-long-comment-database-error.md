# On MySQL, a reader's very long comment on an article fails with a database error instead of being saved

- **Severity** medium
- **Effort** medium
- **Kind** defect
- **Crash** server
- **Affects**
  - main: OJS
  - ore: OJS (code)
  - 3.5: none (code; no public comments)
  - 3.4: none (code; no public comments)
  - 3.3: none (code; no public comments)
- **Environment** only on MySQL and MariaDB (walked on MySQL 8.0.46 and MariaDB 10.11.19 with PHP 8.3); not on PostgreSQL (walked on 18.7)
- **Introduced** `pkp/pkp-lib#11410` for `pkp/pkp-lib#11326` · [3aa127313b](https://github.com/pkp/pkp-lib/commit/3aa127313b) · 2025-06-18 · Taslan Graham (taslangraham)
- **Upstream** pkp/pkp-lib#11769 (open), this report's origin; pkp/pkp-lib#9988 (open) asks for a visible length limit on every text field that has one
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#11769`
- **Checked** 2026-12-28, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

On a journal whose database is MySQL or MariaDB, the server fails when a
reader submits a very long comment on an article. The comment is not
saved, and an "Error" window shows a technical database message instead
of saying how long a comment can be. The same happens when a reader
reports another person's comment and gives a very long reason.

The limit is about 65,500 characters of plain English text, and fewer in
other scripts: about 32,700 Cyrillic or 21,800 Chinese characters. The
typed comment stays in its box, so the reader can split it and submit the
parts. Under the Default Theme, the typed reason for a report is lost.

## Impact

- **Lost**: nothing that was already saved. Under the Default Theme, the
  reader has to write the reason for the report again.
- **Who**: a signed-in reader who submits a text as long as a whole
  article, which is rare, on a journal that has turned public comments
  on. They are off by default. No numbered release has them yet; the
  `ore` branch, which the ORE project runs, does.
- **Way round**: split the comment, or shorten the reason.

Medium: the task fails, but only on a narrow input, a very long text, and
there is a way round.

## Steps to reproduce

Preconditions:

- A new install of OJS `main` on MySQL 8.0 or MariaDB 10.11 with one
  journal, on the Default Theme.
- The database server in strict mode, as both are by default:
  `SELECT @@sql_mode;` lists `STRICT_TRANS_TABLES`.
- Public comments on: Settings › Website › "Content" › "Comments", tick
  "Enable Public Comments" and press "Save".
- A published article.
- Two users who can sign in, Ada and Bo. The role does not matter.
- A comment by Ada on the article, "A first comment by Ada", approved by
  a Journal Manager (Content › "Comments", "…" › "View Comment" ›
  "Approve Comment").

On the default test dataset for MySQL or MariaDB, `ckwantes` can be Ada,
`ccorino` Bo and `dbarnes` the person who turns comments on and approves,
with article 17, "Antimicrobial, heavy metal resistance and plasmid
profile of coliforms isolated from nosocomial infections in a hospital in
Isfahan, Iran", which is published. The steps were walked on a new
install, not on this dataset.

Commenting:

1. Put a text of 70,000 characters on the clipboard. In the browser's
   console: `copy('word '.repeat(14000))`.
2. Sign in as Bo and open the article's page.
3. Paste the text into the comment box and press "Submit".
4. Press "OK" on the window that opens, then reload the page.

Reporting:

5. On Ada's comment, press "…" › "Report".
6. Paste the same text as the reason and press "Submit".

**Expected**: the comment is saved and shown to Bo as waiting for
approval, and the report is saved.

**Observed**: both requests fail, and an "Error" window shows the
database's message:

```
POST /index.php/<journal>/api/v1/comments → 500
SQLSTATE[22001]: String data, right truncated: 1406 Data too long for column 'comment_text' at row 1 …

POST /index.php/<journal>/api/v1/comments/1/reports → 500
SQLSTATE[22001]: String data, right truncated: 1406 Data too long for column 'note' at row 1 …
```

After step 4 the page lists only Ada's comment. After step 6 the "Report
Comment" window is gone and the reason with it.

On PostgreSQL the same steps save both texts. On MySQL and MariaDB a
comment of 65,535 plain letters is saved and one of 65,536 is refused.

## Cause

The two columns are too small for what the forms accept.
`UserCommentsMigration` (pkp-lib
`classes/migration/install/UserCommentsMigration.php`, lines 36 and 65)
creates `user_comments.comment_text` and `user_comment_reports.note` as
`text`. On MySQL and MariaDB that type holds 65,535 bytes; on PostgreSQL
it has no such limit. The upgrade migration `I11326_UserComments` creates
the same columns.

Nothing checks the length before the insert. The box on the page has no
limit, and the request's rules (`AddComment::rules()` and
`AddReport::rules()` in `api/v1/comments/formRequests/`) only ask for a
`required` `string`.

What has to fit is the cleaned text, in bytes. `validated()` in both
requests passes the text through `PKPString::stripUnsafeHtml()`, which
turns "&" into `&amp;`, and the result is stored. A comment of 40,000
Cyrillic letters, two bytes each, is refused, and so is one of 14,000
"&", which become 70,000 bytes.

Reach:

- Eidos sends the same two requests, so both texts are refused there
  too. It keeps the report window open with the typed reason (code, not
  walked).
- OMP and OPS have the same tables and requests, but no page where a
  reader writes a comment (code).
- `review_form_responses.response_value`, a reviewer's answer on a review
  form, is a `text` column too (code, not walked). This fix leaves it
  out.

## Proposed fix

A proposal for the team: make the two columns `mediumText`, which holds
16 MB. pkp-lib has solved the same problem this way three times: for the
settings tables (`pkp/pkp-lib#6096`, `pkp/pkp-lib#8157`) and, in
September 2026, for `submission_comments.comments` and the author's
response to reviews (`pkp/pkp-lib#12813`).

- `UserCommentsMigration` creates both columns as `mediumText`.
- A new upgrade migration, `I11769_UserCommentTextType`, changes them on
  existing installs, as `I12813_UpdateAuthorResponseAndSubmissionCommentTextType`
  does.
- `dbscripts/xml/upgrade.xml` of OJS, OMP and OPS lists it.

```diff
-            $table->text('comment_text')->comment('The comment text.');
+            $table->mediumText('comment_text')->comment('The comment text.');
@@
-            $table->text('note')->comment('Reason for the report.');
+            $table->mediumText('note')->comment('Reason for the report.');
```

The full change is
[fix-ojs.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/long-comment-database-error/fix-ojs.diff),
with
[fix-omp.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/long-comment-database-error/fix-omp.diff)
and
[fix-ops.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/long-comment-database-error/fix-ops.diff)
for the other two `upgrade.xml` files.

It was tried on OJS on MySQL, MariaDB and PostgreSQL. With the migration
run on an existing install, the steps end as expected. On a new install,
short comments and reports are saved as before, and a moderator can open
and approve a comment of 40,000 Cyrillic letters, which a visitor then
sees. PostgreSQL behaves the same with the fix in and out. On OMP and OPS
only the migration was run, on PostgreSQL.

**Alternatives**:

- Refuse long texts in `AddComment` and `AddReport`. The team would have
  to choose the limit. A rule such as `max:65535` is not enough: it counts
  the characters the reader typed, so the 40,000 Cyrillic letters and the
  14,000 "&" of the Cause would pass it and still fail in the database.
  The page would also not show the rule's message, only "An unexpected
  error has occurred", until
  [pkp-e2e#1305](https://github.com/pkp/e2e/issues/1305) is fixed. Not
  tried.
- Do both: if the team wants to cap comments, as `pkp/pkp-lib#11769`
  suggests, a lower limit with a message on the page can be added on top
  of the wider columns.

**What goes with it**:

- No data repair: a refused text was never saved.
- Under the Default Theme, the report window closes and loses the typed
  reason whenever the server refuses a report. That is a fault of its
  own: [pkp-e2e#1073](https://github.com/pkp/e2e/issues/1073).
- A test: a reader submits a comment of 70,000 characters and sees it
  waiting for approval. It has to run on MySQL or MariaDB: on PostgreSQL
  it passes without the fix too.

Medium: one line for each column, but with an upgrade migration that has
to be listed in three apps.

## Evidence

- Kept script:
  [`walk.js`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/long-comment-database-error/walk.js)
  (`steps` takes the Steps; `nb` saves short texts, the texts around the
  limit, the Cyrillic one and the one of "&", then approves the longest):
  `PKP_E2E_LINE=mysql PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js ojs shared/playwright/checks/issues/long-comment-database-error/walk.js [steps|nb]`,
  with `PKP_E2E_LINE=mariadb` for MariaDB and without it for PostgreSQL.
- Where the walk differs from the Steps: the journal with public comments
  on, its users, the article and Ada's approved comment were made with the
  test API, and the script fills the boxes instead of pasting.
- Walked on OJS `main` `72ce089930` (lib/pkp `63c92db834`, ui-library
  `2d8999b932`), PHP 8.3, on MySQL 8.0.46, MariaDB 10.11.19 and PostgreSQL
  18.7, each a new install. The comment of "&" was walked on MySQL only,
  without the fix. PHP 8.2 not walked.
- Fix tried with
  `node bin/try-fix.js apply shared/playwright/checks/issues/long-comment-database-error/fix-ojs.diff ojs`
  (`PKP_E2E_LINE` in front for MySQL and MariaDB), then reverted. The
  migration's `up()` was run alone with
  [`run-migration.php`](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/long-comment-database-error/run-migration.php),
  since `tools/upgrade.php` skips an install already at this version; a
  whole upgrade from 3.5 was not run. The columns stay `not null` and keep
  their comments.
- OMP `fdaa061ad7` and OPS `02762db6f4` (lib/pkp `d08e06d6ca`): the
  migration ran on PostgreSQL, where it changes nothing. Not tried on
  MySQL or MariaDB.
- `ore`, code: lib/pkp `18f9b5b135` has the same `text` columns and the
  same two rules.
- 3.5, 3.4 and 3.3, code: lib/pkp `stable-3_5_0` `f8d3de8bd3`,
  `stable-3_4_0` `02ad930c96` and `stable-3_3_0` `d37257454f` have no user
  comment classes, tables or API.
- Introduced: `git log -L` on the column's line and on both rules gives
  `3aa127313b` as the first version of each.
- Upstream search (pkp/pkp-lib, pkp/ojs and pkp/ui-library, issues and
  PRs; "Data too long", "public comment length limit", "large comment
  error", `comment_text`, `user_comments`, `AddComment`,
  `UserCommentsMigration`, `mediumText`): no second issue about comments.
- `pkp/pkp-lib#11769` says 10,000 characters should be enough to see the
  error. The limit measured here is 65,535 bytes.
- Strict mode: OJS passes no mode to the connection
  (`PKPContainer::loadConfiguration()`), so the server's `sql_mode`
  decides. Both servers walked list `STRICT_TRANS_TABLES`.
- Unverified: a server without strict mode, which should cut the text
  instead of refusing it; Eidos (code only: `send()` in ui-library
  `src/frontend/components/PkpCommentsSection/PkpCommentReport.vue` clears
  the reason only when the report was saved); the steps on the dataset.
