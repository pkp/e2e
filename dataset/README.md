# The dataset builder

The builder makes PKP's default test dataset (the context
`publicknowledge`, its users and submissions: OJS's issues and 20
articles, OMP's series and 18 books, OPS's 19 preprints; see
`docs/process/dataset.md`) on a
freshly unpacked app, without a browser. A full OJS or OMP build takes
about four minutes, an OPS build about two, the installer's part of
each nearly one.

**Its rule:** reach the state a person meets in the dataset by the
shortest honest path through the app's real endpoints: the requests a
person's actions on the screens send, as the users the Cypress data
suite (`cypress/tests/data/`) uses, in its order, so the users,
settings, issues, submissions and their workflow come out under the
same IDs. It is not a replay of the Cypress requests: what those tests
do only to check a scenario (add something and delete it, publish and
unpublish) is left out.

It runs on Playwright, this repo's test runner, used here as a runner
only: each stage of a build is a "test" in a spec file, each submission
has a spec file of its own, and every request goes through Playwright's
request client, so a failed stage leaves a trace of what it sent. OJS,
OMP and OPS, each in its own `apps/<app>/`.

## What the dataset holds

One page per app says what each submission is and why it is there:
who submits it and how, what happens to it, where it ends and what sets
it apart, after a list of what the setup stages leave (the context, the
users and their roles, the sections, series, issues and categories).

- OJS: [`apps/ojs/README.md`](apps/ojs/README.md)
- OMP: [`apps/omp/README.md`](apps/omp/README.md)
- OPS: [`apps/ops/README.md`](apps/ops/README.md)

The pages are generated from the spec files: every stage carries a
`story`, and every stage that makes a submission its author, title and
final state. `npm run dataset-describe -- ojs` prints the page, without
an install; adding `--write` rewrites the committed page, and `--check`
(with no app: all three) fails while a committed page differs from what
the spec files say, so a change to a stage changes its description in
the same commit. The HTML report of a build shows the same stories on
each stage.

## Running it

Playwright is the builder's runner, and only that: nothing is tested and
no browser starts. A stage of the build is a test, the spec files run
in the order of their names with one worker, and the first fault stops
the run.

```
npm run dataset:ojs                               # build, write the dataset, clean up
npm run dataset:omp
npm run dataset:ops
PKP_E2E_DATABASE=mysql npm run dataset:ojs        # on MySQL; mariadb the same
DATASET_KEEP=1 npm run dataset:ojs                # leave the database, files and config for a look
```

A build is an install of its own on the slot's checkout
(`dataset/lib/install.js`):

- **The database**: `<test db>_build`, dropped and created before the
  build. PostgreSQL by default, on the campaign's role;
  `PKP_E2E_DATABASE=mysql` or `mariadb` uses the server
  `npm run db -- start <mysql|mariadb>` runs. `TEST_DB_HOST`,
  `TEST_DB_PORT`, `TEST_DB_USERNAME` and `TEST_DB_PASSWORD` name another
  server; the role must be allowed to create databases.
  The installer's form has no field for the port, so a MySQL or MariaDB
  server on another port than 3306 is named to it as `host;port=N`; the
  dataset's config names the host alone.
- **The server**: a `php -S` at base port + 70 (PostgreSQL), + 71
  (MySQL) or + 72 (MariaDB), started and stopped by Playwright.
- **The address**: the app is told it lives at `http://localhost`, the
  address of every dataset in pkp/datasets. Every request carries that
  Host, so the installer writes it into the config and each link the app
  stores or mails carries it.
- **Mail**: the slot's Mailpit (`MAILPIT_URL`, `TEST_SMTP_PORT`). The
  users accept their invitations through the link in the mail. Nothing
  is deleted there, but builds that share a Mailpit run one at a time:
  an invitation mail is told from another build's only by recipient,
  time and invitation ID.
- **The run directory**: `.reports/dataset-build/<line>-<app>-<database>/`
  with the install's config, its files, the server's log and
  Playwright's `test-results/` (the trace of a failed stage holds every
  request it sent: `npx playwright show-trace <trace.zip>`).

After a complete build the dataset is written to
`<run dir>/out/<app>/<branch>/<database>/` (`DATASET_OUT` names another
place) as pkp's CI publishes one:

- `database.sql`: `pg_dump --clean` with the dataset's role `<app>-ci`
  as owner, or `mysqldump --no-tablespaces` (taken inside the server's
  container, with its own client, unless `TEST_DB_HOST` names the
  server);
- `files/` and `public/`;
- `config.inc.php` with pkp/datasets' conventions: database and role
  `<app>-ci` on `127.0.0.1`, `files_dir = files`,
  `public_files_dir = public`, mail to `localhost:1025`;
- `native-export-sample.xml`: the Native XML plugin's export of the
  first issue (OJS), monograph (OMP) or preprint (OPS).

Then the database, the files and the public directory are removed;
`DATASET_KEEP=1` keeps them and prints how to serve the install.

`npx playwright test -c configs/dataset-ojs.config.js --list` names the
stages. `--grep <stage>` runs a slice of them, for development: build
once with `DATASET_KEEP=1`, then run the slice with `DATASET_RESUME=1`,
which builds on what the kept run left instead of a fresh install. A
stage is not idempotent, so keep a dump of the database to restore
before each try.

The output is one line per step, with the user it runs as and its
time, and one per stage. The first fault stops the build with exit 1
and prints the step, the request, what was sent and the answer.

## How it is organised

- `configs/dataset-<app>.config.js`: the app's Playwright config, a
  call of `lib/config.js`: one worker, no retries, stop at the first
  failure, the scratch install around the run.
- `lib/test.js`: the `test` the spec files declare their stages with,
  the run's Builder as its `b` fixture, and `about()`, which makes a
  stage's description the test's annotations.
- `lib/install.js`: the scratch install and the dataset written at the
  end.
- `lib/describe.js` and `lib/overview.js`: the overview page of an app,
  from its stages' annotations: the setup stages' stories, then one
  table row per submission, numbered in build order
  (`npm run dataset-describe`).
- `lib/session.js`: one person's browser: a Playwright request context,
  its cookies, the CSRF token, and the three ways the screens write. The
  REST API (JSON, or form-encoded like jQuery's `$.param`; PUT and
  DELETE as POST with `X-Http-Method-Override`, as the UI sends them),
  the legacy `$$$call$$$` handlers (JSON answer with a `status`), and
  plain page forms. Also the HTML form reader (`formFields`) that yields
  what a browser would submit, defaults included.
- `lib/mail.js`: reads Mailpit through the suites' client, read-only.
- `lib/pkp.js`: the `Builder` (sessions per user, `b.step()`, a
  Playwright test step) and the verbs the three apps share: install,
  sign in, create a context, invite and accept, register, submit
  through the wizard or the API path, upload, contributors, decisions,
  participants, reviewers, reviewer suggestions, reviews, versions,
  publish, the job queue check.
- `lib/ojs-ops.js`: the verbs OJS and OPS share but OMP has not: the
  section grid and galleys (OJS's article galley grid, OPS's preprint
  galley grid), each looking up its app's handler by `b.app`.
- `apps/ojs/`: OJS, its files named so that they run in the data
  suite's order. `10-setup.spec.js` holds the install and the journal's
  setup stages before any submission (the suite's
  `10-ApplicationSetup`); `60-submissions/` the 20 submissions (the
  suite's `60-content`), one spec file per Cypress spec, named after it
  (`AmwandengaSubmission.spec.js` for `AmwandengaSubmission.cy.js`);
  the alphabetical order of those files gives the submissions their
  IDs. `90-finish.spec.js` checks that the job queue is empty and marks
  the build complete. `ojs.js` holds the OJS-only verbs (issues, issue
  assignment, scheduling); `README.md` is the generated overview page.
- A submission's file reads top to bottom: the author and the
  submission's metadata, then its stage or stages, each a
  `test('<name>', about({…}), async ({b}) => {…})` with its story, the
  facts the overview needs and its steps. What several submissions
  share (the API path's submit, the editor's workflow verbs,
  `aboutSubmission`, which describes the stage that makes such a
  submission) is in `60-submissions/common.js`; what only one does
  stays in its own file.
- `apps/ops/`: OPS, organised the same way. `ops.js` holds the OPS-only
  verbs (the submission wizard's files, which in OPS are galleys;
  posting); `10-setup.spec.js` the server's setup stages (context,
  users, the Preprints section's moderators, categories);
  `60-submissions/` the 19 preprints, `CkwantesSubmission.spec.js` the
  one made through the wizard's screens, `CmontgomerieSubmission.spec.js`
  the one with two versions; `60-submissions/common.js` also has
  `posted`, the stage of a preprint that is submitted and then posted.
- `apps/omp/`: OMP, organised the same way. `omp.js` holds the OMP-only
  verbs (series, a role's settings, chapters, publication formats with
  their proofs and approvals); `10-setup.spec.js` the press's setup
  stages (context, users, categories, series); `60-submissions/` the 18
  books, `AfinkelSubmission.spec.js` and `ZzeddSubmission.spec.js` the
  two made through the wizard's screens, `EditorialSubmission.spec.js`
  the one the editor submits; `60-submissions/common.js` also has the
  internal review and a format's publication.
- `files/`: the upload fixtures (the suite's dummy files).

## The rules

1. **Same final state.** Each action runs as the user the suite uses,
   signed in through the login form, in the suite's order, so what a
   person meets in the dataset has the IDs and values of the
   Cypress-built one. The check is `npm run dataset-compare` against a
   Cypress-built database; its differences are the ones listed below.
2. **Send what the screen sends.** Field values come from the server's
   own form (the page's Vue state, the legacy form's HTML, the API's
   `_components` forms), changed only where the person types or picks.
   IDs are looked up by name the way the screens look them up (a user
   search, a select's options, an API list), never written in.
   Passwords are the username twice (admin's is `admin`).
3. **The shortest path.** Requests the final state does not need are
   left out: the suite's validation probes (answers 400,
   `_validateOnly`), reads, polling, Login As, and every sequence whose
   effects cancel out or are overwritten later (see the next section).
4. **Fail loudly.** No retries, no sleeps, no waiting for anything:
   every answer is checked, and the first unexpected one stops the
   build. At the end the job queue must be empty: the site's Jobs API
   (`/index.php/index/api/v1/jobs/all` and `…/jobs/failed/all`, as the
   admin) must report no job.
5. **Short.** One progress line per step and a total; a few minutes in
   all.

## Differences from the Cypress-built dataset

`npm run dataset-compare` against a Cypress-built database shows these,
and only these, per app.

### OJS

Everything a person meets is the same: users, journal
settings, sections, categories, issues, submissions and their
publications and versions, decisions, participants and their
permissions, review rounds, review assignments, reviewer suggestions,
files and galleys, with the same values; the IDs are the same except
for authors, files and reviewer suggestions, as listed below.

Not sent at all, since they leave nothing in the database: the
requests the suite sends to see an error (400 answers, `_validateOnly`
checks), page loads and list reads not needed for an ID, polling, Login
As. Each user signs in once, where the suite signs in again in nearly
every test; only `users.date_last_login` records that.

Left out, since their effects cancel out or are overwritten later, with
what that changes:

- **Submission 1 (Amwandenga), the wizard.** The suite uploads a sixth
  file, `delete-this-file.pdf`, and deletes it: every submission file
  after it has an ID one lower (`submission_files`, `files`, the file
  revisions and settings, review files, galleys, the file events). The
  suite adds a contributor "Fake Author Name" and deletes it: every
  author after it has an ID one lower (`authors`, their settings,
  affiliations and CRediT roles, each publication's primary contact).
  The suite reorders the contributors twice with Save Order, ending in
  the order they were added: without it, Amina Mansour keeps the empty
  biography, organization name and preferred name settings that Save
  Order removes (six `author_settings` rows of empty strings). The
  suite's Save for Later before Submit is left out too.
- **Submission 1, the editor's part.** The author's save of the title
  form with nothing changed is left out (one "metadata updated" event).
  Stephanie Berardo's permissions are set in one edit (recommend only,
  no metadata edits) instead of two (one event fewer). Version 1 is
  published once instead of published, unpublished and published again:
  no Unpublish and second Publish decision or events for that round
  trip, and the journal-name settings the second publish rewrote keep
  their first IDs. Version 2 is still published and unpublished, since that
  leaves it "Unpublished" with a publication date rather than never
  published.
- **Submission 17 (Vkarbasizaed).** The suite schedules the article in
  the future issue Vol. 2 No. 1 (2015), publishes that issue,
  unpublishes it, publishes it again, takes the article out of it,
  publishes the article in Vol. 1 No. 2 (2014), unpublishes the future
  issue and makes Vol. 1 No. 2 current again. The builder publishes the
  article in Vol. 1 No. 2 (2014). The future issue was therefore never
  published: it has no publication date and no copy of the journal's
  name, ISSNs and publisher in `issue_settings` (seven rows the
  issue's publication writes); the article has one Publish decision
  instead of three Publish and two Unpublish, and fewer events.
- **Submission 20 (Zzedd).** The suite adds a reviewer suggestion "Test
  Suggestion", edits it and deletes it before the nine that stay: the
  nine have IDs one lower (`reviewer_suggestions` 1–9 instead of 2–10,
  and their settings). The suite switches the journal's reviewer
  suggestions off and on again between submission and review; the
  builder switches them on once before the submission and off once at
  the end. Save for Later before Submit is left out.

Knock-on effects of the above: `event_log` has 25 rows fewer (and its
settings 47); notifications and the search index (`submissions_fulltext`)
hold the same rows under other IDs, since fewer were created and
deleted on the way; the keywords' `controlled_vocab_entries` have other
IDs (each save of a publication's metadata writes them anew); no
`data_object_tombstones` were made and removed again. The mail log is
the same apart from the editor order below.

The six task notifications "assign a copyeditor" and "assign a
production user" of Daniel Barnes on submissions 3, 5, 6, 9, 15 and 19
are unread in the builder's dataset and read in the Cypress one: the
suite opens the workflow page after the decision, whose notification
area marks them read; the builder opens no pages.

**The automatic editor assignment.** On submit, OJS assigns the
section's editors (`SubEditorsDAO::getBySubmissionGroupIds`, a join of
`subeditor_submission_group` with `users` without `ORDER BY`). The order
of the new `stage_assignments` rows, and with it the editor
notifications and the "assigned as an editor" mails, follows whichever
plan PostgreSQL picks: a nested loop over the section's editors gives
them by user ID, a hash join gives the physical order of the `users`
rows, which every sign-in rewrites. Which plan is picked depends on the
table statistics, which autovacuum refreshes when it gets round to it.
So the Cypress-built dataset is not stable here either: in the reference
the order changes from submission to submission (users 4, 3, 5 on
submission 3; 3, 4, 5 on 7 and 8; 4, 5, 3 on most others; 6 before 3 on
19). The builder's runs vary the same way, mostly by user ID, and two
runs differ from each other too. Same rows, same users, other IDs for
those rows and for the notifications and mails that follow from them
(and the recipients' order within a mail). A builder cannot pin this
down; an `ORDER BY` in the app's query would.

### OMP

Everything a person meets is the same: users, press settings and the
Volume editor role's self-registration, series and their editors,
categories, books and their publications, chapters with their authors,
files and landing pages, publication formats with their proofs,
approvals and open access, decisions, participants and their
permissions, review rounds, review assignments, reviewer suggestions,
keywords and the mail log, with the same values; the IDs are the same
except for authors, files, the decisions after Callan's, reviewer
suggestions and log rows, as listed below. The series editors'
automatic assignment at submit runs the same unordered query as OJS's
editors (see "The automatic editor assignment" above); in the
reference and in the builder's runs so far they came in the same order.

Not sent at all, as for OJS: the requests the suite sends to see an
error, page loads and list reads not needed for an ID, Save for Later,
and the repeated sign-ins. The suite saves each of the 71 chapters
twice: first its title and contributors, then again with its files
ticked. The builder ticks both in the Add Chapter form and saves once;
the chapter's rows come out the same (its settings are rewritten in
place), only the notification each save makes and deletes again is
gone.

Left out, since their effects cancel out or are overwritten later, with
what that changes:

- **Submission 2 (Afinkel), the wizard.** The suite uploads a fifth
  file, `delete-this-file.pdf`, and deletes it: every submission file
  after it has an ID one lower (`submission_files`, `files`, the file
  revisions and settings, review files and review round files, the
  file events). The suite adds a contributor "Fake Author Name" and
  deletes it: every author after it has an ID one lower (`authors`,
  their settings, affiliations and CRediT roles, chapter authors, each
  publication's primary contact). The suite reorders the contributors
  twice with Save Order, ending in the order they were added: without
  it, Sarah Carter keeps the empty biography, organization name and
  preferred name settings that Save Order removes (six `author_settings`
  rows of empty strings).
- **Submission 5 (Callan).** Published once instead of published,
  unpublished and published again: no Unpublish and second Publish
  decisions (the reference's 13 and 14, so every later decision has an
  ID two lower), no events for them, and no tombstone made and removed
  again.
- **Submission 18 (Zzedd).** The suite adds a reviewer suggestion "Test
  Suggestion", edits it and deletes it before the nine that stay: the
  nine have IDs one lower (`reviewer_suggestions` 1–9 instead of 2–10,
  and their settings). The suite switches the press's reviewer
  suggestions off and on again between submission and review; the
  builder switches them on once before the submission and off once at
  the end.

Kept, though it looks like a detour: on Zzedd the editor sends the book
to internal review and cancels that round before sending it to external
review. The cancelled round is deleted, but its decision stays and its
ID is spent: without the detour the external round would be 20 instead
of 21 and the last two decisions would have other IDs.

Knock-on effects of the above: `event_log` has 10 rows fewer (and its
settings 38): the six of `delete-this-file.pdf` (upload, revision,
two edits, two deletions) and Callan's Unpublish, second Publish and
their two decisions; notifications and the search index
(`submissions_fulltext`) hold the same rows under other IDs; the
keywords' `controlled_vocab_entries` have other IDs.

Three notifications are unread in the builder's dataset and read in the
Cypress one, since the suite opens the pages that mark them read and
the builder opens none: Daniel Barnes's "assign a copyeditor" on
submission 7, and the press's "a format needs approval" on submission 4
and "visit the catalog" on submission 5.

### OPS

Everything a person meets is the same: users, server settings, the
Preprints section and its moderators, categories, submissions and their
publications and versions, participants and their permissions, files
and galleys, keywords, notifications and the search index, with the
same values; the IDs are the same except for authors, decisions and log
rows, as listed below. The moderators' automatic assignment at submit
runs the same unordered query as OJS's editors (see "The automatic
editor assignment" above); in the reference and in the builder's runs so
far both moderators came by user ID.

Not sent at all, as for OJS: the requests the suite sends to see an
error, page loads and list reads not needed for an ID, Save for Later,
and the repeated sign-ins.

Left out, since their effects cancel out or are overwritten later, with
what that changes:

- **Every submission's galley file.** The suite's Continue in the file
  upload wizard saves the file's metadata twice with the same values;
  the builder saves it once: 19 "file edited" events fewer, each logged
  on the submission and on the file (38 `event_log` rows and their 228
  settings).
- **Submission 2 (Ckwantes), the wizard.** The suite adds a
  contributor "Fake Author Name" and deletes it: every author after it
  has an ID one lower (`authors`, their settings, affiliations and
  CRediT roles, each publication's primary contact). The suite reorders
  the contributors twice with Save Order, ending in the order they were
  added: without it, Urho Kekkonen keeps the empty biography,
  organization name and preferred name settings that Save Order removes
  (six `author_settings` rows of empty strings).
- **Submission 3 (Cmontgomerie).** The suite posts version 1, unposts
  it, adds the keyword "employees" and posts it again; the builder adds
  the keyword and posts once: no Unpost and second Post, nor their two
  decisions ("returned to the workflow", "moved to done") and four
  events. Version 2 is made, edited and posted as in the suite.
- **Submission 4 (Ddiouf).** The suite declines, reverts the decline
  and declines again; the builder declines once: no Revert Decline and
  second Decline, nor their two decisions, two mails to the author ("We
  have reversed the decision…", the second "Your submission has been
  declined") and two events. The submission is declined either way.
- **Submission 5 (Dphillips).** Posted once instead of posted, unposted
  and posted again: as submission 3, two decisions and four events
  fewer.

Knock-on effects of the above: `edit_decisions` has six rows fewer and
the later ones other IDs; `event_log` has 48 rows fewer (and its
settings 234); `email_log` and `email_log_users` two fewer;
notifications and the search index (`submissions_fulltext`) hold the
same rows under other IDs; the keywords' `controlled_vocab_entries`
have other IDs.
