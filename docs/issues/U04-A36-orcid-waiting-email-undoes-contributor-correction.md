# Contributor's corrected name and email are undone when a waiting ORCID verification email goes out

- **Severity** medium
- **Effort** small
- **Kind** regression
- **Crash** server
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: none (code; the ORCID Profile plugin sends the email at once)
  - 3.3: none (code; the ORCID Profile plugin sends the email at once)
- **Introduced** `pkp/pkp-lib#9818` for `pkp/pkp-lib#9771` · [c79f538c51](https://github.com/pkp/pkp-lib/commit/c79f538c51e8300366732f993edcd84fa18a18ff) · 2024-06-21 · Erik Hanson (ewhanson)
- **Upstream** none found (2026-12-28)
- **Tracked in** spec U04 [A36](https://github.com/pkp/e2e/blob/main/docs/specs/U04-orcid-integration.md#a36)
- **Checked** 2026-12-28, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

An editor presses "Request verification" for a contributor, then
corrects the contributor's name, email or any other field and saves.
When the verification email goes out it is sent to the old address, and
everything the editor had corrected goes back to what it was. A
contributor deleted before the email goes out is emailed all the same,
three times, and the background job behind it fails on the server.

Nothing on the workflow tells the editor, so the old name can go on to
be published. The correction can be made again once the email has left,
and "Resend Verification Email" then reaches the new address. A deleted
contributor's emails cannot be stopped on screen.

It happens on installs that run background jobs on a schedule or with a
worker, as PKP advises for busy sites. The change has to be saved before
the jobs next run. There, the automatic verification emails after an
acceptance, where a journal or press turns them on, undo a correction in
the same way. With the default job setting the email leaves at once and
the correction stays.

## Impact

- **Lost**: whatever was corrected on the contributor, with no message.
- **Who**: editors, and anyone else who can edit contributors, where
  ORCID is on and jobs wait. With a schedule the wait lasts until its
  next run. A running worker leaves only a moment, unless other jobs are
  ahead in the queue.
- **Way round**: once the email has left, open the submission's
  Contributors list, enter the correction again, and press "Resend
  Verification Email". The link sent to the old address still works
  until the new email goes out, and is refused after that. The editor
  first has to notice that the correction is gone.

Medium: saved data is silently undone, but only when a change falls
between the request and the next run of the jobs, and it can be entered
again. It would be high if it happened with the default job setting.

## Steps to reproduce

Preconditions:

- PKP's default test dataset for `main`, OJS. OMP and OPS take the same
  steps with the names under the list.
- Jobs wait for a scheduled run: in `config.inc.php`, section
  `[queues]`, `job_runner = Off`.
- ORCID is on: as `dbarnes`, Settings › Users & Roles › "ORCID", tick
  "Enable ORCID functionality", "ORCID API" "Public Sandbox", any Client
  ID and Client Secret, "Save".
- Outgoing mail goes to a mail catcher (Mailpit, for example), where
  steps 5 and 8 read it.

Correcting a contributor:

1. As `dbarnes`, open submission 4, "Computer Skill Requirements for New
   and Existing Teachers", and in the Publication menu "Contributors".
2. Press "Edit" beside Mark Irvine. Under "ORCID iD" press "Request
   verification", answer "Yes", and close the form.
3. Press "Edit" beside Mark Irvine again. Change the family name to
   "Irving" and the email to `mirving@mailinator.com`, and press "Save".
   The list reads "Mark Irving".
4. On the server, run the waiting jobs, as the schedule would:
   `php lib/pkp/tools/jobs.php work --stop-when-empty`.
5. Reload the Contributors list, press "Edit" beside Mark, and look at
   the emails sent.

Removing a contributor:

6. Open submission 8, "Traditions and Trends in the Study of the
   Commons", "Contributors", and request verification for Frank van
   Laerhoven as in step 2.
7. Press "Delete" beside Frank van Laerhoven, then "Delete Contributor".
8. Run the command of step 4 three times, at least five seconds apart
   (a failed job waits that long for its next try), and look at the
   emails sent.
9. As `admin`, open Administration › "View Failed Jobs".

On OMP use book 7, "Accessible Elements", for both: correct Terry
Anderson and remove Paul Gorsky. On OPS use preprint 1, "The influence
of lactation on the quantity and quality of cashmere production":
correct Carlo Corino, and for the removal first add a second contributor
with "Add Contributor".

**Expected**: the email goes to `mirving@mailinator.com`, and the
contributor stays "Mark Irving" with that address. Frank van Laerhoven
gets no email, and no job fails.

**Observed**: "Submission ORCID" goes to `mirvine@mailinator.com`,
"Dear Mark Irvine,", and nothing goes to the new address. The list and
the form read "Mark Irvine" and `mirvine@mailinator.com` again. Frank
van Laerhoven gets "Submission ORCID" three times, and "Failed Jobs"
lists one `PKP\jobs\orcid\SendAuthorMail`:

```
SQLSTATE[23503]: Foreign key violation: 7 ERROR: insert or update on
table "credit_contributor_roles" violates foreign key constraint
"contributor_id_author_id_foreign"
DETAIL: Key (contributor_id)=(16) is not present in table "authors".
```

On 3.5 the table is `author_settings` and the constraint
`author_settings_author_id`. With `job_runner = On`, the default, the
email has left before the form can be opened again, and the correction
stays.

## Cause

`PKP\jobs\orcid\SendAuthorMail` takes the whole `Author` object in its
constructor, so the queue stores the contributor as they were when
"Request verification" was pressed.

When the job runs, `handle()` never reads the contributor again. It
addresses the email to the stored copy (`recipients([$this->author])`),
sets the new `orcidEmailToken` on it, and saves it with
`Repo::author()->dao->update($this->author)`. The save depends on the
constructor's `$updateAuthor`, which all three callers set to `true`. It
writes every field of the contributor, affiliations and roles included,
though only the token is new.

For a removed contributor the email is sent first and the save then
breaks the foreign key. The queue treats that as a failed attempt and
runs the job again, up to the three tries `BaseJob` allows, and each try
sends the email.

`pkp/pkp-lib#9818` moved ORCID from the ORCID Profile plugin into the
application. The plugin sent the email and saved the contributor within
the editor's own request, so there was no time for a change in between.

Reach:

- "Request verification" on a saved contributor
  (`OrcidController::requestAuthorVerification()`): seen on screen.
  "Resend Verification Email" sends the same request.
- The automatic email to every contributor after "Accept Submission",
  when the ORCID settings turn it on (`SendAuthorOrcidEmail`): a name
  corrected on screen while it waited was undone, in OJS and OMP.
- "Add Contributor" with "Request verification"
  (`PKPSubmissionController`): the same job, read in the code.
- `DepositOrcidSubmission` also holds an `Author` from the time of
  queuing and saves it whole after ORCID answers: read in the code, not
  seen on screen.

## Proposed fix

A proposal: read the contributor again when the job runs, and stop when
they are gone
([fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/orcid-waiting-email-undoes-contributor-correction/fix.diff)).
In `SendAuthorMail::handle()`, after the check that ORCID is enabled:

```diff
-        if (!in_array($this->author->getData('contributorType'), ContributorType::getTypesWithOrcid()) || !$this->author->getEmail()) {
+        // The author may have been edited or removed since the job was queued
+        $author = Repo::author()->get($this->author->getId());
+        if (!$author) {
+            return;
+        }
+
+        if (!in_array($author->getData('contributorType'), ContributorType::getTypesWithOrcid()) || !$author->getEmail()) {
             return;
         }
```

The rest of `handle()` then uses `$author` in place of `$this->author`.

The email still leaves in the background, as `pkp/pkp-lib#9818`
intended. The constructor is unchanged, so the three callers stay as
they are and jobs already queued at an upgrade still run.

Tried on `main` in all three apps. With the diff applied, the steps
showed the Expected: one email to the corrected address, the correction
kept, no email to the removed contributor and "No Items" under "Failed
Jobs".

The ordinary cases work the same with and without the diff. A
contributor nobody edited, and one added with "Request verification",
each got one email. Its link matched the token saved for them, and none
of their other data changed.

**Left open by the fix**

- An edit saved in the moment the email is being sent is still
  overwritten, because the contributor is read before the sending and
  saved after it.
- The journal's ORCID settings and contact address are still those from
  when the job was queued, because the job also stores the `Context`.
- `$updateAuthor` stays. It can go in a separate cleanup.

**Alternatives**

- Pass the contributor's id to the constructor instead of the object.
  This is cleaner and keeps personal data out of the `jobs` table, but
  it changes the three callers, and jobs queued before an upgrade would
  no longer run.
- Save the contributor with `Repo::author()->edit()` and only the token:
  `edit()` merges into the object it is given, which is still the old
  copy, so the correction would be undone all the same.

**What goes with it**

- `DepositOrcidSubmission` is a follow-up, not part of this issue: no
  walk has shown it undoing anything. It would read the author again
  after ORCID answers, just before each of its two saves. Taking it in
  here makes the effort medium, since testing it needs answers from
  ORCID's member API.
- Corrections already undone cannot be told from the stored data, so
  there is no repair.
- Backport to 3.5: the first hunk does not apply as written, because 3.5
  has no check of the contributor's type and email there. The reading
  goes after the check that ORCID is enabled, the rest is the same.
- Test: a pkp-lib unit test of `SendAuthorMail` with a mocked author
  repository. When its `get()` returns a changed author, the email goes
  to the new address and that author is saved. When it returns null, no
  email is sent. The `jobs/orcid` classes have no tests yet.

Small: one method in one shared class covers both the undone correction
and the emails to a removed contributor, and a unit test.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/orcid-waiting-email-undoes-contributor-correction/walk.js)
  with its
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/orcid-waiting-email-undoes-contributor-correction/lib.js)
  sets `job_runner = Off` and takes the steps above. On a freshly reset
  dataset fleet, run
  `PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js <app>`
  followed by the script's path. `WALK_MODE=neighbour` runs
  the ordinary cases and the `job_runner = On` control, and
  `WALK_MODE=again` the way round.
- Walked 2026-12-28 on PKP's default test dataset (pkp/datasets
  b4d5108f), PostgreSQL, PHP 8.3, once per app on `main` and on 3.5.
  MySQL not checked.
- The way round was walked once, on OMP `main`, with a "Preferred Public
  Name" in the first correction, which was undone too. The resent email
  went to the new address and its token replaced the one in the old
  link. That a replaced link is refused ("The link is no longer valid.")
  was seen in the spec's check of the same day
  ([i1228.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/U04/I1228/i1228.js),
  `PART=queue`). The other fields rest on the code: the save writes the
  whole contributor.
- Fix trial: per app, `node bin/try-fix.js apply` with
  [fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/orcid-waiting-email-undoes-contributor-correction/fix.diff),
  the steps and the ordinary cases, `revert`, and the ordinary cases
  again. Not tried on 3.5, where only a dry run of the patch was made.
- The correction undone after "Accept Submission" (OJS, OMP): that
  same `i1228.js`, with `PART=accept`.
- `main` tips: OJS 72ce089930 (pkp-lib 63c92db834, ui-library 2d8999b9),
  OMP fdaa061ad and OPS 02762db6f4 (pkp-lib d08e06d6ca, ui-library
  f8f56a67). `stable-3_5_0` tips: OJS f773b2bdae, OMP 2b54ca034, OPS
  a01504111a (pkp-lib f8d3de8bd3).
- 3.4 and 3.3 read in the ORCID Profile plugin that OJS and OPS bundle
  (f0c6c3d on 3.4, 4a8e07c on 3.3): `sendAuthorMail()` sends the email
  and saves the author inside the request. OMP bundles no ORCID plugin
  there. Tips: 3.4 OJS e6d9c737b2, OMP 3a0c0b191, OPS 7fd94024c1; 3.3
  OJS 57a4f64f2a, OMP 09af213a7, OPS 85536745d3.
- Introduced: `git blame` on the constructor's `Author` and on the save
  gives c79f538c51, committed 2023-10-06 and merged 2024-06-21.
- Upstream: searched pkp/pkp-lib, pkp/ojs, pkp/ui-library and
  pkp/orcidProfile by symptom and by class name. `pkp/pkp-lib#12250`
  (closed) concerns the same job failing for another reason, a contact
  email with no account.
