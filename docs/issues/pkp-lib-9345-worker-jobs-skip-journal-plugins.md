# Background jobs skip a journal's own plugins when a worker or a page outside the journal runs them

- **Severity** medium
- **Effort** large
- **Kind** defect
- **Affects**
  - main: OJS, OMP, OPS
  - 3.5: OJS, OMP, OPS
  - 3.4: OJS, OMP, OPS (code)
  - 3.3: none (code; no background job worker)
- **Introduced** `pkp/pkp-lib#8133` for `pkp/pkp-lib#7105` · [8062831a1e](https://github.com/pkp/pkp-lib/commit/8062831a1ea80c2574d415c25e6138d2cca83a88) · 2022-08-04 · Touhidur Rahman (touhidurabir), for the worker; `pkp/pkp-lib#7049` for `pkp/pkp-lib#4622` · [9a82b78bb6](https://github.com/pkp/pkp-lib/commit/9a82b78bb62139f67afdef4aa76f1993999d214e) · 2021-05-10 · Henrique Ramos (henriqueramos), for jobs run by pages
- **Upstream** pkp/pkp-lib#9345 (open), this report's origin, covering the search index plugins; PRs pkp/pkp-lib#12574 and pkp/ojs#5500 (open, `main`), covering emails, deposits and indexing alike, but not the `jobs.php run` command; pkp/pkp-lib#9463, pkp/ojs#4087, pkp/omp#2230 and pkp/ops#1199 (open, 3.4), pkp/pkp-lib#12329 and pkp/ojs#5379 (3.5, closed without a merge)
- **Tracked in** [docs/tracking/pkp-lib-triage.md](https://github.com/pkp/e2e/blob/main/docs/tracking/pkp-lib-triage.md), row `#9345`
- **Checked** 2026-12-24, each branch's tip (the commits in Evidence)
- **Model** claude-opus-5-6

## Summary

A journal can switch on a plugin that adds to work done in the background,
such as DOI deposits, emails to all users or search indexing. When a
worker or cron does that work, as PKP recommends for busy sites, the
plugin takes no part and nobody is told: on OJS 3.5 with PKP's Funding
plugin, a deposit reaches Crossref without the article's funders.

By default, page visits do the work instead: a visit to another journal of
the site, or to the site's administration, leaves the plugin out too, and
the other journal's plugins act on work that is not theirs. A site with
several journals has no setting that avoids this.

## Impact

- **Lost**: what the plugin adds. With the Funding plugin, that was the
  funder and the grant number in the file sent to Crossref; with a small
  test plugin, a change to an email and, on 3.5, an item in the plugin's
  own search index. The test plugin also changed an email of a journal
  that had it switched off. Once jobs run with the right plugins, a new
  deposit sends the funders and publishing the item again indexes it. An
  email already sent stays as it is.
- **Who**: sites that run jobs with `jobs.php` or the task scheduler, and
  sites with two or more journals on the default set-up. The plugin must
  be one that a journal switches on and that acts inside a job. Plugins
  switched on for the whole site, such as PKP's Lucene plugin, are not
  affected (code).
- **Way round**: a site with one journal can stop its worker or cron and
  let pages run the jobs (`job_runner = On`), which PKP advises against
  for busy sites. A job that an administration page picks up still misses
  the plugin. A site with several journals has no way round.

Medium: what is lost is an addition to a deposit, an email or an index,
not the thing itself, and it takes a plugin that is installed separately.
None of the plugins shipped with `main`, 3.5 or 3.4 loses anything this
way (code). One that did would make it high, because the loss is silent.

## Steps to reproduce

Preconditions:

- PKP's default test dataset, `main` or `stable-3_5_0`, any of the three
  apps (`publicknowledge`), and a mail catcher.
- `job_runner = Off` under `[queues]` in `config.inc.php`, which leaves
  the jobs to the worker.
- A small
  [stand-in plugin](https://github.com/pkp/e2e/tree/main/shared/playwright/checks/issues/worker-jobs-skip-journal-plugins/standInJournal)
  that puts "[stand-in]" before every email's subject and, on 3.5, keeps
  a search index of its own. It adds its hooks in `register()` when the
  journal has it enabled, as PKP's plugins do. Pack its folder with
  `tar -czf standInJournal.tar.gz standInJournal`.

Steps:

1. As `admin`, Settings › Website › "Plugins", "Upload A New Plugin",
   choose `standInJournal.tar.gz`, "Save".
2. As `dbarnes`, on the same tab, tick "Stand-in Journal Plugin".
3. Settings › Website › "Setup" › "Announcements": tick "Enable
   announcements", "Save".
4. "Announcements" in the side menu, "Add Announcement": a title and a
   short description, tick "Send an email about this to all registered
   users.", "Save".
5. In the app's folder, run the worker:

   ```
   php lib/pkp/tools/jobs.php run
   ```

6. Read the email to `rvaca@mailinator.com`.
7. 3.5 only: open a published item (OJS 17, OMP 14, OPS 12), "Unpublish"
   it and publish it again (OPS: "Unpost", "Post"). Run the worker as in
   step 5. On the public "Search" page, search for `standinindex`, which
   the plugin answers from its own index.

**Expected**: the plugin takes part in the jobs. The subject starts with
"[stand-in]", and on 3.5 the search lists the item.

**Observed**: the worker reports every job as "Processed", but the
subject is the announcement's title alone, and the search finds nothing
("No Results"; OMP: "No titles were found which matched your search for
"standinindex"."). With `job_runner = On` and the same steps, without
step 5, the subject carries the mark and the search lists the item.

With PKP's Funding plugin 3.5.0.3 on OJS 3.5:

1. Install and enable "Funding data", enable "Crossref Manager Plugin",
   and set Crossref up under Settings › Distribution › "DOIs" (prefix,
   agency, depositor name and email). The deposit in step 4 contacts
   Crossref: tick "Use the Crossref test API (testing environment) for the
   DOI deposit.", or block the install's way out.
2. In article 17's workflow, "Funding data" › "Add funder": "National
   Science Foundation" with a grant number, "Save".
3. The plugin deletes each file once it is sent. To keep it, comment out
   `$fileManager->deleteByPath($exportFileName);` in
   `CrossrefExportPlugin::exportAndDeposit()`.
4. On the "DOIs" page, "Assign DOIs" and "Deposit DOIs" for article 17.
   Run the worker.
5. Open the newest `crossrefplugin-*.xml` in the `temp` folder of
   `files_dir`. It is written even when Crossref refuses the deposit.

The file has no `<fr:program name="fundref">` element. The same deposit
with `job_runner = On`, and the file "Export DOIs" builds, both have it,
with the funder and the grant number.

With two journals and the default `job_runner = On`, where every page
visit runs waiting jobs:

1. As `admin`, create a second journal, turn its announcements on, and
   leave the stand-in plugin off there.
2. Queue an announcement email in the first journal, and let the next
   page opened be one of the second journal's. To be sure of the order,
   save the announcement with `job_runner = Off` and turn it on before
   opening that page. Read the email to `rvaca@mailinator.com`.
3. Do the same the other way round. The second journal's only user is
   `admin`, so read the email to `pkpadmin@mailinator.com`.
4. Queue another announcement email in the first journal, and open
   "Administration" as `admin` next. Read the email to
   `rvaca@mailinator.com`.

The first journal's emails (steps 2 and 4) come without the mark, although
the plugin is on there. The second journal's email comes with it, although
the plugin is off there.

## Cause

A job runs with the plugins of the process that happens to run it, not
with those of the journal, press or server it belongs to.

A plugin adds its hooks in `register()` only when `getEnabled()` says it
is enabled for the current context. `CommandLineTool::__construct()`
(lib/pkp `classes/cliTool/CommandLineTool.php`, line 72) loads the generic
plugins once, with no context. `LazyLoadPlugin::getEnabled()` (line 73)
then falls back to the request's context, which a command line does not
have, and reads the site's setting. A plugin enabled for a journal reads
as not enabled and adds no hooks.

Loading again for the right journal would not help. `register()` still
returned true, so the plugin is in the registry, and
`PluginRegistry::register()` (line 83) refuses to register it twice. Nor
can hooks be taken out per context once added. So one process can hold
one context's plugins only, while the job runners take jobs of every
context in one process:

- `jobs.php run` and `jobs.php work`;
- the scheduled task `ProcessQueueJobs`, when
  `process_jobs_at_task_scheduler` is on;
- the web `JobRunner`, which at the end of a request runs any context's
  jobs with the plugins of the page just served. A site-level page, such
  as the administration, has no context, so it has none of the plugins a
  journal switched on.

The web half is the older one: `9a82b78bb6` already ran a waiting job of
any journal at the end of a request. The worker of `8062831a1e` then
reused the command-line tools' plugin loading, which was written for tools
that serve no particular journal.

Every hook reached inside a job is affected: `Mailable::build` and
`Email::send::before` for emails, `<filter>::execute` for DOI deposits,
`Schema::get::…`, and in 3.5 and 3.4 the search index hooks that
`pkp/pkp-lib#9345` is about (`ArticleSearchIndex::…`,
`MonographSearchIndex::…`, `PreprintSearchIndex::…`). `main` no longer has
those search hooks, but the cause is unchanged there.

## Proposed fix

Give each job its context, and let a process run the jobs of one context
only. `pkp/pkp-lib#12574` with `pkp/ojs#5500` does this: a job class
implements a new interface, `ContextAwareJob`, whose `getContextId()`
names the job's context.

Tried on `main` without its tests, it shows the Steps' Expected on the
three apps. It fails when `jobs.php run` meets the jobs of two journals,
because that command still works through the whole queue in one process.
The first job's plugins then stay for all the rest: the second journal's
email carried the mark of a plugin it has not enabled, and with the order
reversed the first journal's plugin was skipped.

Recommended: that change, with these additions.

- `jobs.php run` asks before each job whether the next one belongs to
  another context, and if so starts itself afresh, as `jobs.php work`
  does there. `PKPQueueProvider` keeps the loaded context in static
  properties, because the registered provider and `app('pkpJobQueue')`
  are two instances.
- `DepositPeerReview`, a newer job, implements `ContextAwareJob` too. For
  the citation jobs, their base class `CitationJob` does.

```diff
--- a/lib/pkp/tools/jobs.php
+++ b/lib/pkp/tools/jobs.php
@@ run()
         while ($jobBuilder->count()) {
+            // One process holds one context's plugins: a fresh one takes the next context's jobs.
+            if ($jobQueue->nextJobChangesContext($connection, $queue)) {
+                $relaunch();
+                break;
+            }
             $jobQueue->runJobInQueue();
```

`nextJobChangesContext()` is the pull request's method in
`PKPQueueProvider`, made public. `$connection` is the queue's configured
connection, and `$relaunch` comes from a new method there,
`relaunchCallback()`: it runs the same command again in place of the
current process.

The whole change is
[fix-ojs.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/worker-jobs-skip-journal-plugins/fix-ojs.diff)
for OJS and
[fix.diff](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/worker-jobs-skip-journal-plugins/fix.diff)
for OMP and OPS. It was tried on `main` and 3.5, on the three apps: the
Steps show the Expected. With two journals, the plugin acts on the jobs of the
journal that enabled it and on no others, whichever of `jobs.php run`,
`jobs.php work`, the scheduled task or the web runner takes them. On 3.5
the worker's Crossref deposit then holds the funder.

All of this ran on PostgreSQL. The change picks the jobs of one context
with a separate query for MySQL and MariaDB, in
`applyJobContextAwareFilter()`, which is untested.

It belongs in the queue rather than in each plugin because the wrong
decision is made there, and every plugin written in the usual way is then
covered, third parties' included.

**Alternatives**

- Have every plugin add its hooks always, and check in each callback
  whether the job's journal has it enabled. A plugin can do this today,
  and it would cover the workers, which load every plugin. It does nothing
  for jobs run by pages, because a page loads only the plugins its own
  journal enabled (`VersionDAO::getCurrentProducts()`). Every plugin would
  have to change, and one that does not goes on failing silently.
- Load the plugins of each job's context before it runs, in the same
  process. The registry refuses a second load, and the hooks already
  added would stay.

**What goes with it**

- A decision for 3.5, where the queue change is large for an LTS. The
  smaller step is the first alternative, made in PKP's Funding plugin and
  documented for plugin authors. It repairs the sites that use a worker
  and leaves the sites whose pages run the jobs as they are, so the queue
  change is the better choice if the team accepts its size.
- 3.5 has job classes `main` no longer has (`MetadataChangedJob`,
  `RemoveSubmissionFromSearchIndexJob` and others), which a backport has
  to cover. The closed `pkp/pkp-lib#12329` did.
- A job without `ContextAwareJob` has no known context. A worker runs it
  without any journal's plugins, but the web runner still gives it to
  whichever page comes next, with that page's plugins. This holds for
  third-party plugins' own jobs, which need a line in the release notes,
  and for jobs already queued at the update.
- `StatisticsReportNotify` works for one context but gets no
  `getContextId()`, in the pull request or here. Nothing is lost today: it
  only writes on-screen notifications, and no plugin hook is called on the
  way (code). Adding it would be for consistency.
- With `job_runner = On`, a journal's jobs now wait for a request to that
  same journal. On a quiet journal they wait longer than today.
- Where PHP has no `pcntl`, the worker stops at a change of context and
  the next cron run or the supervisor takes over. The closing line of
  `jobs.php run` counts the jobs of its last process only.
- Deposits already sent without funders cannot be picked out, because OJS
  keeps no copy of the file. The release notes should tell journals with
  the Funding plugin to deposit their DOIs again.
- The guard: `pkp/pkp-lib#12574` brings unit tests for the plugin loading
  (`PKPCliPluginLoadingTest`), the job's context and the web runner's
  choice of jobs (`PKPContextAwareJobTest`), the restart of
  `jobs.php work` (`PKPLoopingContextChangeTest`) and the scheduled task's
  batches (`PKPBoundedWorkerBatchesTest`). Still to write is one for
  `jobs.php run`: jobs of two contexts in one queue, a plugin enabled in
  one of them, and its hook run for that one's job only.

Large: a new contract for job classes, across pkp-lib and OJS, with a
decision to make on 3.5.

## Evidence

- Kept script:
  [walk.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/worker-jobs-skip-journal-plugins/walk.js)
  with
  [lib.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/worker-jobs-skip-journal-plugins/lib.js)
  and the stand-in plugin's folder. On an install loaded from the default
  dataset:
  `PROBE_FEATURE=<feature> node bin/probe.js all shared/playwright/checks/issues/worker-jobs-skip-journal-plugins/walk.js`
  (`<feature>` names the campaign's test install; the script's head has
  the 3.5 commands). `NEIGHBOUR=1` walks the two-journal steps and is the
  fix's neighbour check: a second journal made on screen, and the jobs of
  both in one queue, taken by `jobs.php run`, `jobs.php work`, the
  scheduled task, and the web runner on a page of either journal and on
  the "Administration" page.
- The Funding plugin's steps:
  [funding.js](https://github.com/pkp/e2e/blob/main/shared/playwright/checks/issues/worker-jobs-skip-journal-plugins/funding.js),
  OJS 3.5 only, with the
  [3.5.0.3 archive](https://github.com/pkp/funding/releases/download/3.5.0.3/funding-stable-3_5_0.tar.gz)
  from the Plugin Gallery. The test install has no way out, so the script
  answers the funder box's lookups at `api.crossref.org` itself. It copies
  the deposit's file from `files_dir/temp` before the plugin deletes it,
  where the steps comment out the deletion. Nothing was sent to Crossref.
  "Export DOIs" ended with a 400 there; the file it had built was read all
  the same, and why it answered 400 was not looked into.
- Tips: `main` OJS `72ce089930` (lib/pkp `63c92db834`), OMP `fdaa061ad`,
  OPS `02762db6f4` (lib/pkp `d08e06d6ca` in both); `stable-3_5_0` OJS
  `f773b2bdae`, OMP `2b54ca034`, OPS `a01504111a` (lib/pkp `f8d3de8bd3`);
  `upstream/stable-3_4_0` OJS `e6d9c737b2`, OMP `3a0c0b191`, OPS
  `7fd94024c1` (lib/pkp `02ad930c96`); `upstream/stable-3_3_0` OJS
  `57a4f64f2a`, OMP `09af213a7`, OPS `85536745d3` (lib/pkp `d37257454f`).
  pkp/datasets `3f59659a` (2026-12-23), the `pgsql` dumps, on PostgreSQL.
  MySQL and MariaDB not checked: the fault has no database code in it, but
  the fix does (Proposed fix).
- Walked 2026-12-24, on a freshly loaded dataset each time: the Steps and
  the neighbour check on `main` and 3.5, on the three apps.
- The fix trial: `node bin/try-fix.js apply <diff> <apps>`, the Steps and
  the neighbour check, then `revert`; the neighbour check was walked on
  the unchanged code too. On 3.5 the diffs were tried without the files
  that branch lacks (`CitationJob`, `DepositPeerReview` and, on OJS,
  DOAJ's two jobs), and with the Funding plugin's steps.
- The diffs are `pkp/pkp-lib#12574` (head `615dff01e7`) and
  `pkp/ojs#5500` brought up to today's `main`, without their tests, with
  the additions named above. `main`'s `job_runner_cross_request_lock`
  setting is kept.
- The stand-in follows the pattern of PKP's plugins (hooks added in
  `register()` under `getEnabled($mainContextId)`); the Funding plugin's
  `FundingPlugin::register()` does the same for
  `articlecrossrefxmlfilter::execute`. Its DataCite hook,
  `datacitexmlfilter::execute`, is added in the same place and was not
  walked, nor was the plugin on OMP or OPS.
- That no shipped plugin loses something is a code read of the hooks each
  one adds only where it is enabled, against the hooks a job reaches, on
  `main`, 3.5 and 3.4, for the three apps. The nearest ones:
  - `credit` (3.5, OJS and OPS) adds `creditRoles` to the author schema.
    The ORCID jobs save authors, but `EntityUpdate::updateSettings()`
    deletes only settings the schema names, so roles already stored stay.
  - `crossref` and `datacite` add their DOI settings to the schema whether
    enabled or not. Their `Doi::markRegistered` hook, added only where
    enabled, is reached from the "mark registered" and export actions, not
    from a deposit job.
  - `orcidProfile` (3.4, OJS and OPS) adds ORCID token settings to the
    author and user schemas. No 3.4 job saves an author, and the deposit
    filters read only the core `orcid`.
  - The others, OMP's included, hook pages, forms, templates, OAI-PMH and
    validation.
- PKP's Lucene plugin is a site plugin (`isSitePlugin()`), so the worker
  reads it as enabled; it was not installed.
- The unit test the guard describes was not written.
- 3.4 (code): `CommandLineTool.php` line 72, `getEnabled()`, the
  registry's refusal, the worker's two commands and the web runner are as
  on 3.5, and so are `Mailable::build` and the search index hooks called
  from `UpdateSubmissionSearchJob`.
- 3.3 (code): `lib/pkp/tools` has no `jobs.php`, and nothing in
  `classes`, `tools` or `jobs` defines or runs a queued job.
- Introduced: `pkp/pkp-lib#8133` is closed on GitHub rather than merged;
  its commit went to `main` on 2022-09-22 as `8062831a1e`. The parent of
  that commit has `PKPQueueProvider::runJobsAtShutdown()`, from
  `9a82b78bb6` (merged 2022-01-17), which takes one waiting job of any
  journal at the end of each request. The search index calls moved into a
  job in the same change, in
  [1a3664a6d4](https://github.com/pkp/pkp-lib/commit/1a3664a6d4). The plugin loading at line 72 goes back to
  [e3f570bc37d](https://github.com/pkp/pkp-lib/commit/e3f570bc37d)
  (2021-04-20).
- Trackers searched 2026-12-24: pkp/pkp-lib, pkp/ojs, pkp/omp and
  pkp/ui-library. `pkp/pkp-lib#14117` (ORCID jobs that fail under the
  worker) and `pkp/pkp-lib#9591` (running workers under supervisor) are
  near it but have other causes.
