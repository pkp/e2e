// U04 on stable-3_5_0, claim check chunk K4: publishing and the background queue, "Send Review To ORCID" on the
// Reviewers table, failed jobs (spec lines/stable-3_5_0/docs/specs/U04-orcid-integration.md: Rules 11-12, their Side
// effects, Cross-feature "Publishing" and "Reviewers table"; A1, A14's email, A16's jobs, OJS1, OMP1; notes v3 second
// half, v6, v7, v8). ORCID is answered by orcid-stub.js (its own process, started here). Every part seeds its own
// scratch contexts (tag u04v5k4…); each part is run twice, PROBE_RUN=s1 then s2.
//
// PART= (one or more, comma separated):
//   menus    ojs, omp, ops; campaign fleet, shared lock. The Reviewers table's row menus per role, review state and
//            iD; the question answered; the entry with ORCID off and under the public API. No config change.
//   internal omp; campaign fleet, shared lock. The same row menu on an internal review round.
//   cli      ojs, ops; the queue worked by the command line (job_runner Off), on PKP's default dataset fleet.
//   rows     ojs; the review half of cli alone.
//   web      ojs, omp, ops; the queue worked at the end of page requests (job_runner On), on the campaign fleet under
//            the EXCLUSIVE lock, its probe server started with the stand-in's CA trusted (PHP_INI_SCAN_DIR).
//   remove   ojs, omp, ops; campaign fleet, EXCLUSIVE lock. An iD removed (contributor, own profile) and the token
//            cancelled; a verification link that matches nobody at both log levels; {OJS} the issue form left empty.
//   press    omp; as web: "What is ORCID?" under each API, and the landing after an emailed authorization.
//   scope    ojs; as web: the "Requesting updated ORCID record access" email a pressed review starts, its link answered.
//   cron     ojs, ops; process_jobs_at_task_scheduler On: `php lib/pkp/tools/scheduler.php run`, then the scheduler at the
//            end of page requests (task_runner On); dataset fleet, or the campaign fleet under the exclusive lock.
// cli, cron and web point the fleet config's [proxy] at the stand-in and put the file back in a finally.
//
// Runs (from the repo root; STUB_DIR defaults to .reports/U04-stable-3_5_0/orcid-stub, STUB_PORT to 8690 ojs, 8691
// omp, 8692 ops, plus 3 on a dataset fleet):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U04-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=menus \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> <this file>
//   … PART=web … bin/app-lock.sh exclusive <app> -- node bin/probe.js <app> <this file>
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U04ds-3_5 PKP_E2E_DATASET=4 PROBE_NOTES_FEATURE=U04-stable-3_5_0 \
//     PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=cli,cron bin/app-lock.sh shared <app> -- node bin/probe.js <app> <this file>
// Beside it, main's shared/playwright/checks/U04/H21/deposits.js on the dataset fleet (MODE=web|worker|hybrid, ISSUE=
// back|future, STUB_DIR and STUB_PORT as here; reset the fleet before each run).
// Facts: k4-<part>-facts-<run>-<app>.json; screens k4-<part>-<label>-<run>-<app>.json / .png.
const fs = require('fs');
const path = require('path');
const {spawn, execFileSync} = require('child_process');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, serverLog, drainJobs, outFile} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../../../..');
const RUN = process.env.PROBE_RUN || 's1';
const PARTS = (process.env.PART || 'menus').split(',');
const STUB_DIR = path.resolve(REPO, process.env.STUB_DIR || '.reports/U04-stable-3_5_0/orcid-stub');
const T = 30_000;
const ID1 = '0000-0002-1825-0097'; const ID2 = '0000-0001-5109-3700'; const ID3 = '0000-0002-1694-233X';
const uri = (id) => `https://sandbox.orcid.org/${id}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const lines = (s) => String(s || '').split('\n').filter(Boolean);
const Y = new Date().getFullYear();

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const PUBLISH = isOJS ? 'Schedule For Publication' : isOMP ? 'Publish' : 'Post';
    const q = (s) => sql(app, s);
    const ctxT = app.contextTables;
    const configFile = path.resolve(REPO, app.configFile);
    const port = Number(process.env.STUB_PORT || (8690 + ['ojs', 'omp', 'ops'].indexOf(app.name) + (app.dataset ? 3 : 0)));
    const {openMenu} = require('../../../support/menus.js');
    process.env.PHP_INI_SCAN_DIR = `:${path.join(STUB_DIR, 'php')}`; // this process's command-line workers trust the stand-in

    // ------------------------------------------------------------------ facts
    let part = null; let facts = {};
    const save = () => record(`k4-${part}-facts`, facts);
    const fact = (k, v) => { facts[k] = v; save(); console.log(`[k4 ${part} ${RUN} ${app.name}] ${k}:`, JSON.stringify(v).slice(0, 1500)); return v; };
    const step = async (k, fn) => { try { return fact(k, await fn()); } catch (e) { return fact(k, {error: flat(e.stack || e.message, 700)}); } };

    // ------------------------------------------------------------------ database reads
    const maxId = (t) => Number(q(`select coalesce(max(id),0) from ${t}`)) || 0;
    const mark = () => ({jobs: maxId('jobs'), failed: maxId('failed_jobs'), stub: stubLines().length, log: logSize(), at: new Date(Date.now() - 1500)});
    const NAME = `regexp_replace(substring(payload from '"displayName":"([^"]+)"'), '^.*\\\\', '')`;
    const queued = (m) => lines(q(`select id || ' ' || ${NAME} from jobs where id > ${m.jobs} order by id`)).map((l) => l.replace(/^\d+ /, ''));
    const failed = (m) => lines(q(`select ${NAME} || ' | sub ' || coalesce(substring(payload from 'submissionId\\\\";i:([0-9]+)'), '-') || ' | ' || left(regexp_replace(coalesce(substring(exception from '"message":"(([^"\\\\]|\\\\.)*)"'), exception), '\\s+', ' ', 'g'), 220) from failed_jobs where id > ${m.failed} order by id`));
    const authorOf = (s, email) => q(`select coalesce(string_agg(s.setting_name || '=' || case when s.setting_name ~ 'Token$' then left(s.setting_value, 8) || '…' else left(s.setting_value, 60) end, ', ' order by s.setting_name), '(no iD rows)') from authors a left join author_settings s on s.author_id=a.author_id and s.setting_name like 'orcid%' where a.publication_id=(select current_publication_id from submissions where submission_id=${s.submissionId})${email ? ` and a.email='${email}'` : ''}`);
    const userOrcid = (u) => q(`select coalesce(string_agg(s.setting_name || '=' || left(s.setting_value, 40), ', ' order by s.setting_name), '') from user_settings s join users u on u.user_id=s.user_id where u.username='${u}' and s.setting_name like 'orcid%'`);
    const reviewsOf = (s) => (isOPS ? [] : lines(q(`select r.review_id || ' ' || u.username || ' completed=' || coalesce(r.date_completed::text,'-') || ' put=' || coalesce((select setting_value from review_assignment_settings x where x.review_id=r.review_id and x.setting_name='orcidReviewPutCode'),'-') from review_assignments r join users u on u.user_id=r.reviewer_id where r.submission_id=${s.submissionId} order by 1`)));
    const pubStatus = (s) => lines(q(`select publication_id || ':' || status from publications where submission_id=${s.submissionId} order by publication_id`)).join(' ');
    const ctxId = (cp) => q(`select ${ctxT.id} from ${ctxT.table} where path='${cp}'`).trim();

    // ------------------------------------------------------------------ orcid.log (<files_dir>/orcid.log), without header lines
    const filesDir = (fs.readFileSync(configFile, 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1];
    const logFile = path.join(path.resolve(app.root, filesDir), 'orcid.log');
    function logSize() { return fs.existsSync(logFile) ? fs.statSync(logFile).size : 0; }
    const logSince = (m) => (fs.existsSync(logFile) ? fs.readFileSync(logFile).subarray(m.log).toString('utf8').split('\n') : [])
        .filter((l) => /^\d{4}-\d\d-\d\d /.test(l) && !/Header:/.test(l)).map((l) => flat(l.replace(/(Request body \(without put-code\): ).*/, '$1<work>').replace(/^\S+ \S+ /, ''), 220));

    // ------------------------------------------------------------------ the stand-in for ORCID and the config
    const jsonFile = path.join(STUB_DIR, `k4-requests-${RUN}-${PARTS.join('_')}-${app.name}${app.dataset ? '-ds' : ''}.jsonl`);
    let stub = null;
    async function startStub() {
        fs.rmSync(jsonFile, {force: true}); fs.writeFileSync(jsonFile, '');
        stub = spawn(process.execPath, [path.join(__dirname, 'orcid-stub.js'), '--dir', STUB_DIR, '--port', String(port), '--json', jsonFile, '--orcid', ID1], {stdio: ['ignore', 'pipe', 'pipe']});
        await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('the stand-in did not start')), 15_000);
            stub.stdout.on('data', (d) => { if (/listening/.test(String(d))) { clearTimeout(timer); resolve(); } });
            stub.stderr.on('data', (d) => { clearTimeout(timer); reject(new Error(flat(String(d), 300))); });
        });
    }
    const answer = async (o) => (await fetch(`http://127.0.0.1:${port}/__stub/answer?${new URLSearchParams(o)}`)).json();
    function stubLines() { return fs.existsSync(jsonFile) ? lines(fs.readFileSync(jsonFile, 'utf8')).map((l) => JSON.parse(l)) : []; }
    const stubSince = (m) => stubLines().slice(m.stub).map((r) => [r.method, r.host, r.path, r.status, r.title, r.venue ? `venue ${JSON.stringify(r.venue)}` : null, r.group, /peer-review/.test(r.path) ? `body ${r.chars}: ${r.body}` : null, r.given ? `gave ${r.given}` : null].filter((x) => x != null && x !== '').join(' '));
    const original = fs.readFileSync(configFile, 'utf8');
    const restore = () => { if (fs.readFileSync(configFile, 'utf8') !== original) fs.writeFileSync(configFile, original); };
    const setConfig = async ({runner = 'Off', proxy = `http://127.0.0.1:${port}`, cron = 'Off', tasks = 'Off'} = {}) => {
        const next = original.replace(/^(https?_proxy)\s*=.*$/gm, `$1 = "${proxy}"`).replace(/^job_runner = \w+$/m, `job_runner = ${runner}`)
            .replace(/^process_jobs_at_task_scheduler = \w+$/m, `process_jobs_at_task_scheduler = ${cron}`).replace(/^task_runner = \w+$/m, `task_runner = ${tasks}`);
        fs.writeFileSync(configFile, next);
        await sleep(1200);
        return (next.match(/^(https_proxy|job_runner|process_jobs_at_task_scheduler|task_runner) = .*$/gm) || []).join('; ');
    };
    process.on('exit', restore);
    for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { restore(); if (stub) stub.kill(); process.exit(130); });
    const serverPid = (() => { try { return (execFileSync('ss', ['-ltnp'], {encoding: 'utf8'}).split('\n').find((l) => l.includes(`:${app.port} `)) || '').match(/pid=(\d+)/)?.[1]; } catch (e) { return null; } })();
    const serverTrusts = () => { try { return fs.readFileSync(`/proc/${serverPid}/environ`, 'utf8').split('\0').find((l) => /^PHP_INI_SCAN_DIR=/.test(l)) || 'no PHP_INI_SCAN_DIR'; } catch (e) { return `unread: ${e.message}`; } };

    // ------------------------------------------------------------------ browser helpers
    const {page, close} = await launch(app);
    const snap = async (label, p = page) => { const s = await screen(p).catch((e) => ({error: flat(e.message, 200), notices: []})); record(`k4-${part}-${label}`, s); await shot(p, `k4-${part}-${label}`).catch(() => {}); return s; };
    const wait = async (ms = 600, p = page) => { await idle(p); await sleep(ms); await idle(p); };
    const wfUrl = (cp, s) => app.url(`/index.php/${cp}/en/dashboard/editorial?workflowSubmissionId=${s.submissionId}`);
    const panelOf = (p) => p.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const openWf = async (cp, s, p = page) => {
        await p.goto('about:blank'); await p.goto(wfUrl(cp, s));
        await panelOf(p).locator('nav a').first().waitFor({timeout: T}).catch(() => {});
        await wait(500, p);
    };
    const menuOf = async (p = page) => (await panelOf(p).locator('nav a:visible').allInnerTexts()).map((x) => flat(x, 60));
    const pressEntry = async (label, p = page) => { await panelOf(p).locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${label.replace(/[&]/g, '\\$&')}\\s*$`)}).last().click({timeout: 15_000}); await wait(700, p); };
    const writes = (p = page) => {
        const got = []; const on = (r) => { const m = r.request(); if (m.method() !== 'GET' && /\/api\//.test(r.url())) got.push(`${r.status()} ${m.headers()['x-http-method-override'] || m.method()} ${rel(r.url()).replace(/^.*\/api\/v1/, '')}`); };
        p.on('response', on); return () => { p.off('response', on); return got; };
    };
    const controls = async () => (await panelOf(page).locator('[data-cy="workflow-controls-right"] button').allInnerTexts().catch(() => [])).map((x) => flat(x, 40));

    /** The publish button, the issue if asked for, the last window read, its own button pressed. */
    async function publish(cp, s, label, {issue = /Vol\. 1/} = {}) {
        const out = {}; const m = mark(); const done = writes();
        await openWf(cp, s); await pressEntry('Title & Abstract');
        out.controls = await controls();
        await panelOf(page).locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: /^(Publish|Post|Schedule For Publication)$/}).first().click({timeout: T});
        const sel = page.locator('select[name="issueId"]:visible'); const modal = page.locator('.pkpWorkflow__publishModal').last();
        await sel.or(modal).first().waitFor({state: 'visible', timeout: T});
        if (await sel.count()) {
            await wait(400);
            await sel.selectOption(await sel.locator('option').evaluateAll((os, re) => (os.find((o) => new RegExp(re).test(o.textContent)) || {}).value, issue.source));
            await page.getByRole('button', {name: 'Save', exact: true}).last().click();
        }
        await modal.waitFor({state: 'visible', timeout: T}); await wait(700);
        const w = await snap(`${label}-window`);
        out.window = flat(await modal.innerText(), 700); out.buttons = (await modal.getByRole('button').allInnerTexts()).map((x) => flat(x, 40));
        const before = w.notices || [];
        await modal.getByRole('button', {name: /^(Publish|Post|Schedule For Publication)$/}).last().click();
        await modal.waitFor({state: 'hidden', timeout: 120_000}).catch(() => { out.windowStayed = true; });
        await wait(1200);
        const a = await snap(`${label}-after`);
        out.notices = [...before, ...(a.notices || [])]; out.orcidText = /orcid/i.test(`${a.text?.dialog || ''}`.replace(/K4[^\n]*/g, '')) ? 'the workflow page names ORCID' : 'no word of ORCID';
        out.calls = done().filter((x) => /publish|publications\/\d+$/.test(x)); out.status = pubStatus(s); out.queued = queued(m);
        await openWf(cp, s); const r = await snap(`${label}-reload`); out.reload = {notices: r.notices, controls: await controls()};
        return out;
    }
    /** A page of the version saved: Title & Abstract with a new title, any other page as it stands. */
    async function savePage(cp, s, entry, label, title) {
        const m = mark(); const done = writes();
        await openWf(cp, s);
        if (!(await menuOf()).includes(entry)) { done(); return {missing: entry, menu: await menuOf()}; }
        await pressEntry(entry);
        if (title) {
            const id = 'titleAbstract-title-control-en';
            await page.waitForFunction((x) => !!window.tinymce?.get(x)?.initialized, id, {timeout: T}); await sleep(600);
            await page.evaluate(([x, v]) => { const e = window.tinymce.get(x); e.setContent(v); e.fire('change'); }, [id, title]);
        }
        const b = await snap(`${label}-form`);
        await panelOf(page).getByRole('button', {name: 'Save', exact: true}).last().click({timeout: T});
        await wait(1500);
        const a = await snap(`${label}-saved`);
        const text = a.text?.dialog || '';
        return {warning: flat((`${b.text?.dialog || ''}`.match(/[^\n]*(has been published|has been posted)[^\n]*/i) || [null])[0], 200), calls: done(), notices: a.notices, saved: /\bSaved\b/.test(text), queued: queued(m), m};
    }
    /** Contributors › Edit › the family name changed › Save. */
    async function saveContributor(cp, s, label) {
        const m = mark(); const done = writes();
        await openWf(cp, s); await pressEntry('Contributors');
        await page.locator('.listPanel--contributor, [data-cy="contributor-manager"], [data-cy="workflow-primary-items"]').getByRole('button', {name: /^Edit/}).first().click({timeout: T});
        const fam = page.locator('[id^="contributor-familyName"]').first(); await fam.waitFor({timeout: T}); await wait(500);
        const was = await fam.inputValue(); await fam.fill(`${was}x`); await fam.blur();
        await snap(`${label}-form`);
        await page.getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1500);
        const a = await snap(`${label}-saved`);
        return {was, now: q(`select setting_value from author_settings where setting_name='familyName' and author_id=(select author_id from authors where publication_id=${s.publicationId} order by author_id limit 1) limit 1`), calls: done(), notices: a.notices, queued: queued(m)};
    }
    /** A title typed on the published version's page, another page pressed instead of "Save". */
    async function leaveUnsaved(cp, s) {
        const m = mark(); const done = writes(); const heard = []; const on = (d) => { heard.push(`${d.type()}: ${d.message()}`); d.accept().catch(() => {}); };
        await openWf(cp, s); await pressEntry('Title & Abstract'); const id = 'titleAbstract-title-control-en';
        await page.waitForFunction((x) => !!window.tinymce?.get(x)?.initialized, id, {timeout: T}); await sleep(600);
        await page.evaluate(([x, v]) => { const e = window.tinymce.get(x); e.setContent(v); e.fire('change'); }, [id, 'K4 never saved']);
        await pressEntry('Metadata'); const a = await snap('unsaved-left');
        await pressEntry('Title & Abstract'); await sleep(1200); const back = await page.evaluate((x) => window.tinymce.get(x)?.getContent(), id);
        page.on('dialog', on); await page.reload(); await wait(800); page.off('dialog', on);
        return {dialogs: [...(a.dialogs || []), ...heard], notices: a.notices, back, stored: q(`select setting_value from publication_settings where setting_name='title' and publication_id=(select current_publication_id from submissions where submission_id=${s.submissionId})`), calls: done(), queued: queued(m)};
    }
    /** Galleys › "PDF" › "Change File", the three steps of the upload window. */
    async function galleyFile(cp, s) {
        await openWf(cp, s); await pressEntry('Galleys'); const m = mark();
        const row = page.locator('[data-cy="galley-manager"] tbody tr').filter({hasText: 'PDF'}).first(); await row.waitFor({timeout: T});
        await row.getByRole('button', {name: /More Actions/}).click(); await openMenu(page).waitFor({timeout: T}); const entries = (await openMenu(page).getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 40));
        if (!entries.includes('Change File')) return {entries};
        await openMenu(page).getByRole('menuitem', {name: 'Change File', exact: true}).click();
        const wz = page.getByRole('dialog').filter({has: page.getByRole('tab', {name: /^1\. Upload File/})}).last(); await wz.waitFor({timeout: T}); await wait(800);
        await page.locator('input[type="file"]').last().setInputFiles({name: 'k4.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%k4\n')});
        await wz.getByRole('button', {name: /Change File/}).waitFor({timeout: T}); await wait(500); const uploaded = queued(m);
        await wz.getByRole('button', {name: 'Continue', exact: true}).click(); await wait(1800); await snap('galley-details');
        await wz.getByRole('button', {name: 'Continue', exact: true}).click(); await wait(1800); const w = await snap('galley-confirm'); const continued = queued(m);
        await wz.getByRole('button', {name: 'Complete', exact: true}).click(); await wait(1800); const a = await snap('galley-done');
        return {entries, uploaded, continued, notices: [...(w.notices || []), ...(a.notices || [])], queued: queued(m)};
    }
    /** The Reviewers table's row menus, name by name. */
    async function rowMenus(cp, s, names, label, p = page) {
        await openWf(cp, s, p);
        const mgr = p.locator('[data-cy="reviewer-manager"]').first();
        if (!(await mgr.waitFor({timeout: 12_000}).then(() => true).catch(() => false))) {
            const x = await snap(label, p); return {panel: false, menu: await menuOf(p), sendEntries: await p.getByText('Send Review To ORCID').count(), text: flat(x.text?.dialog || x.text?.main, 240)};
        }
        await snap(label, p);
        const out = {panel: true};
        for (const n of names) {
            const row = mgr.getByRole('row').filter({hasText: n}).first();
            if (!(await row.count())) { out[n] = {row: null}; continue; }
            const o = {row: flat(await row.innerText(), 160)};
            const more = row.getByRole('button', {name: /More Actions/});
            if (!(await more.count())) o.entries = 'no "More Actions"';
            else {
                await more.first().click(); await openMenu(p).waitFor({timeout: T}); await sleep(200);
                o.entries = (await openMenu(p).getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 60));
                await more.first().click(); await openMenu(p).waitFor({state: 'hidden', timeout: 5000}).catch(() => {}); await sleep(200);
            }
            out[n] = o;
        }
        return out;
    }
    /** "Send Review To ORCID" pressed on one row and the question answered. */
    async function send(cp, s, n, label, {press = 'OK', p = page} = {}) {
        await openWf(cp, s, p);
        const m = mark(); const done = writes(p);
        const row = p.locator('[data-cy="reviewer-manager"]').first().getByRole('row').filter({hasText: n}).first();
        await row.getByRole('button', {name: /More Actions/}).first().click(); await openMenu(p).waitFor({timeout: T});
        const item = openMenu(p).getByRole('menuitem', {name: 'Send Review To ORCID', exact: true});
        await loc(p, 'Reviewers row, "Send Review To ORCID"', item); await item.click();
        const dlg = p.getByRole('dialog', {name: 'Send Review To ORCID'}).last(); await dlg.waitFor({timeout: T}); await sleep(400);
        const w = await snap(`${label}-question`, p);
        const out = {question: flat(await dlg.innerText(), 300), buttons: (await dlg.getByRole('button').allInnerTexts()).map((x) => flat(x, 30))};
        await dlg.getByRole('button', {name: press, exact: true}).click(); await sleep(400); await wait(900, p);
        const a = await snap(`${label}-after`, p); await sleep(5200); const b = await snap(`${label}-later`, p);
        out.dialogGone = (await p.getByRole('dialog', {name: 'Send Review To ORCID'}).count()) === 0;
        out.topDialog = flat(a.text?.dialog, 80); out.calls = done().filter((x) => /sendToOrcid/i.test(x)); out.notices = [w, a, b].flatMap((x) => x.notices || []); out.queued = queued(m); out.m = m;
        return out;
    }
    /** What a drain or a page's own runner left: ORCID's requests, the failed jobs, the log. */
    const outcome = (m) => ({orcid: stubSince(m), failed: failed(m), left: queued(m), log: logSince(m)});
    const drain = async (m) => { const d = await drainJobs(app, {passes: 4, timeoutMs: 180_000}); return {counts: d.counts, ...outcome(m)}; };
    /** The job runner's page loads: the journal's own home page, until its queue is empty. */
    const settleWeb = async (cp, m) => { const left = []; for (let i = 0; i < 12; i++) { left.push(queued(m).length); if (!left[left.length - 1]) break; await page.request.get(app.url(`/index.php/${cp}`)).catch(() => {}); await sleep(1500); } return {loads: left.length - 1, ...outcome(m)}; };
    const mailsTo = async (to, m, body = true) => {
        const r = await app.mail._search({to, since: m.at}).catch((e) => ({messages: [], error: e.message}));
        const out = [];
        for (const x of r.messages || []) {
            const full = body ? await app.mail.fullMessage(x.ID) : {};
            out.push({subject: x.Subject, from: x.From && `${x.From.Name} <${x.From.Address}>`, links: [...String(full.HTML || '').matchAll(/href=(["'])([^"']*)\1/g)].map((l) => l[2].replace(/&amp;/g, '&')).filter((h) => /oauth\/authorize/.test(h))});
        }
        return out;
    };
    /** The browser back from ORCID at the email link's own return address. */
    async function back(link, extra, label) {
        const ret = new URL(new URL(link).searchParams.get('redirect_uri')); const u = new URL(app.url(rel(ret.toString())), app.baseURL);
        for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v);
        const b = await launch(app); const L = serverLog(app); const from = L.mark();
        try {
            const r = await b.page.goto(u.toString()); const s = await snap(label, b.page);
            return {address: ret.pathname + ret.search.replace(/token=[^&]+/, 'token=…'), hasState: ret.searchParams.has('state'), scope: new URL(link).searchParams.get('scope'), status: r.status(), title: s.title, text: flat(s.text?.main, 500), server: L.since(from).map((l) => flat(l, 260)).slice(0, 4)};
        } finally { await b.close(); }
    }
    /** Settings › Users & Roles › ORCID: "ORCID request log" chosen and saved. */
    async function logLevel(cp, label) {
        await page.goto(app.url(`/index.php/${cp}/en/management/settings/access#orcidSettings`)); await idle(page);
        await page.locator('#orcidSettings-button').first().click();
        const f = page.locator('#orcidSettings'); await f.locator('select[name="orcidLogLevel"]').waitFor({timeout: T}); await f.locator('select[name="orcidLogLevel"]').selectOption({label});
        const ans = page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
        await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await ans; await wait(400);
        return `${r.status()} ${q(`select setting_value from ${ctxT.settings} where setting_name='orcidLogLevel' and ${ctxT.id}=${ctxId(cp)}`)}`;
    }
    /** Administration › "View Failed Jobs", read as the Site Administrator. */
    async function failedScreen(label, m) {
        await signIn(page, 'admin'); await page.goto(app.url('/index.php/index/en/admin')); await idle(page);
        const link = page.getByRole('link', {name: 'View Failed Jobs', exact: true}); const has = await link.count();
        if (has) await link.first().click(); else await page.goto(app.url('/index.php/index/en/admin/failedJobs'));
        await wait(1200);
        const s = await snap(label); const ids = lines(q(`select id from failed_jobs where id > ${m.failed}`));
        const rows = (await page.locator('table tbody tr').allInnerTexts().catch(() => [])).map((x) => flat(x, 200));
        const out = {link: has, heading: flat(await page.locator('h1').first().innerText().catch(() => null), 80), ours: rows.filter((x) => ids.some((i) => x.startsWith(`${i} `))).slice(0, 30), rows: rows.length, ids};
        const det = page.locator('table tbody tr').filter({hasText: /UpdateSubmissionSearchJob|MetadataChangedJob|DepositOrcid/}).first().getByRole('link', {name: /Details/}).or(page.locator('table tbody tr').first().getByRole('button', {name: /Details/})).first();
        if (await det.count()) { await det.click(); await wait(1000); const d = await snap(`${label}-details`); out.details = flat(d.text?.main, 700); }
        return {...out, notices: s.notices};
    }

    // ------------------------------------------------------------------ seeds
    const person = (t, k, roles, givenName, extra = {}) => ({username: `${t}${k}`, roles, givenName, familyName: `K4${k}`, ...extra});
    async function mkCtx(k, {orcid = {apiType: 'memberSandbox', city: 'Burnaby'}, country = 'CA', issn = true, issues = true} = {}) {
        const t = tag(`u04v5k4${k}`);
        await app.api.createContext({tag: t, context: {name: `K4 ${k} ${t}`, contactName: `Contact ${t}`, contactEmail: `${t}c@mail.test`, ...(country ? {country} : {})}, orcid,
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
            ...(isOJS ? {publisherInstitution: 'K4 Institute', ...(issn ? {onlineIssn: '0378-5955'} : {})} : {}),
            ...(isOJS && issues ? {issues: [{volume: 1, number: 1, year: Y, published: true}, {volume: 2, number: 1, year: Y}]} : {}),
            users: [person(t, 'mg', ['manager'], 'Mona'), person(t, 'se', ['sectionEditor'], 'Sana'), person(t, 'au', ['author'], 'Ada'), person(t, 'av', ['author'], 'Avis', {orcid: uri(ID2), orcidIsVerified: true}),
                ...(isOMP ? [person(t, 'iv', ['internalReviewer'], 'Inga', {orcid: uri(ID2), orcidIsVerified: true})] : []),
                ...(isOPS ? [] : [person(t, 'ed', ['editor'], 'Edda'), person(t, 'fu', ['funding'], 'Fiona'), person(t, 'sb', ['sectionEditor', 'externalReviewer'], 'Sabo'),
                    person(t, 'rv', ['externalReviewer'], 'Vera', {orcid: uri(ID1), orcidIsVerified: true}), person(t, 'rn', ['externalReviewer'], 'Nell'),
                    person(t, 'ru', ['externalReviewer'], 'Uma', {orcid: uri(ID3), orcidIsVerified: false}), person(t, 'ri', ['externalReviewer'], 'Ivo', {orcid: uri(ID2), orcidIsVerified: true}),
                    person(t, 'rd', ['externalReviewer'], 'Dora', {orcid: uri(ID2), orcidIsVerified: true})])]});
        return t;
    }
    /** What the submission wizard stores and the 3.5 seed leaves out: the contributor's role, and a country for the form. */
    function finishContributors(cp, s) {
        q(`update authors set user_group_id=(select ug.user_group_id from user_groups ug where ug.context_id=${ctxId(cp)} and ug.role_id=65536 order by ug.user_group_id limit 1) where user_group_id is null and publication_id=${s.publicationId}`);
        q(`insert into author_settings (author_id, locale, setting_name, setting_value) select a.author_id, '', 'country', 'CA' from authors a where a.publication_id=${s.publicationId} and not exists (select 1 from author_settings x where x.author_id=a.author_id and x.setting_name='country')`);
    }
    const setAuthor = (s, o) => { for (const [k, v] of Object.entries(o)) q(`update author_settings set setting_value='${v}' where setting_name='${k}' and author_id in (select author_id from authors where publication_id=${s.publicationId})`); };
    const LIVE = {orcid: uri(ID1), orcidIsVerified: true};
    async function mkSub(cp, k, {author, reviewers, decisions, participants, galleys} = {}) {
        const s = await app.api.createSubmission({tag: `${cp}${k}`, context: cp, submitter: `${cp}au`, title: `K4 ${k}`, abstract: 'K4 abstract.', ...(author ? {author} : {}), ...(participants ? {participants} : {}), ...(galleys ? {galleys} : {}),
            ...(isOPS ? {} : {decisions: decisions || ['skipExternalReview', 'sendToProduction'], ...(reviewers ? {reviewRounds: [{reviewers}]} : {})})});
        finishContributors(cp, s); return s;
    }
    /** The author's contributor copied, iD and all: two contributors with one iD. */
    function twin(cp, s) {
        const [a] = lines(q(`select author_id from authors where publication_id=${s.publicationId} order by author_id`));
        const b = q(`insert into authors (email, include_in_browse, publication_id, seq, user_group_id) select 'twin-${cp}@mail.test', include_in_browse, publication_id, seq + 1, user_group_id from authors where author_id=${a} returning author_id`).split('\n')[0].trim();
        q(`insert into author_settings (author_id, locale, setting_name, setting_value) select ${b}, locale, setting_name, case when setting_name='givenName' then 'Twin' else setting_value end from author_settings where author_id=${a}`);
    }
    const FULL = ['sendExternalReview', 'accept', 'sendToProduction'];

    // ================================================================== menus
    async function menus() {
        const A = {}; const names = ['Vera', 'Ivo', 'Dora', 'Nell', 'Uma'];
        const cp = await mkCtx('m');
        if (isOPS) {
            const s = await mkSub(cp, 'a', {participants: [{username: `${cp}se`, role: 'sectionEditor'}]});
            for (const [who, u] of [['admin', 'admin'], ['manager', `${cp}mg`], ['moderator', `${cp}se`]]) await step(`panel-${who}`, async () => { await signIn(page, u, {contextPath: cp}); return rowMenus(cp, s, [], `panel-${who}`); });
            return;
        }
        const people = [{username: `${cp}se`, role: 'sectionEditor'}, {username: `${cp}sb`, role: 'sectionEditor'}, {username: `${cp}fu`, role: 'funding'}];
        const rows = (t) => [{username: `${t}rv`, status: 'completed'}, {username: `${t}ri`, status: 'accepted'}, {username: `${t}rd`, status: 'declined'}, {username: `${t}rn`, status: 'completed'}, {username: `${t}ru`, status: 'completed'}];
        const s = await mkSub(cp, 'a', {decisions: ['sendExternalReview'], reviewers: rows(cp), participants: people});
        fact('seed', {cp, s: s.submissionId, reviews: reviewsOf(s), rv: userOrcid(`${cp}rv`), ru: userOrcid(`${cp}ru`)});
        const WHO = [['admin', 'admin'], ['manager', `${cp}mg`], ['editor', `${cp}ed`], ['sectionEditor', `${cp}se`], ['sectionEditorReviewer', `${cp}sb`], ['assistant', `${cp}fu`]];
        for (const [who, u] of WHO) {
            await step(`menus-${who}`, async () => { await signIn(page, u, {contextPath: cp}); return rowMenus(cp, s, names, `menus-${who}`); });
            const seen = facts[`menus-${who}`];
            const offered = (n) => Array.isArray(seen?.[n]?.entries) && seen[n].entries.includes('Send Review To ORCID');
            if (who === 'manager') await step('cancel', () => send(cp, s, 'Vera', 'cancel', {press: 'Cancel'}));
            if (offered('Vera')) await step(`send-complete-${who}`, () => send(cp, s, 'Vera', `send-complete-${who}`));
            if (offered('Ivo') && who !== 'editor') await step(`send-incomplete-${who}`, () => send(cp, s, 'Ivo', `send-incomplete-${who}`));
        }
        await step('author', async () => {
            await signIn(page, `${cp}au`, {contextPath: cp}); await page.goto(app.url(`/index.php/${cp}/en/dashboard/mySubmissions?workflowSubmissionId=${s.submissionId}`)); await wait(1000);
            const x = await snap('author'); return {reviewers: await page.locator('[data-cy="reviewer-manager"]').count(), text: flat(x.text?.dialog, 500), sendEntries: await page.getByText('Send Review To ORCID').count()};
        });
        // the entry's own condition: a journal with the public API, one with ORCID off, the same reviewers' iDs
        for (const [k, orcid] of [['public', {apiType: 'publicSandbox', city: 'Burnaby'}], ['off', {enabled: false}]]) {
            const t = await mkCtx(k[0], {orcid}); const x = await mkSub(t, 'a', {decisions: ['sendExternalReview'], reviewers: rows(t)});
            await signIn(page, `${t}mg`, {contextPath: t});
            await step(`menus-${k}`, async () => ({cp: t, enabled: q(`select coalesce(max(setting_value),'(none)') from ${ctxT.settings} where setting_name='orcidEnabled' and ${ctxT.id}=${ctxId(t)}`), ...(await rowMenus(t, x, names, `menus-${k}`))}));
            if (facts[`menus-${k}`]?.Vera?.entries?.includes?.('Send Review To ORCID')) await step(`send-${k}`, () => send(t, x, 'Vera', `send-${k}`));
        }
    }
    /** {OMP} the same table on an internal review round. */
    async function internal() {
        await step('menus-internal', async () => {
            const t = await mkCtx('i'); const x = await mkSub(t, 'i', {decisions: ['sendInternalReview'], reviewers: [{username: `${t}iv`, status: 'completed'}], participants: [{username: `${t}se`, role: 'sectionEditor'}]});
            await signIn(page, `${t}mg`, {contextPath: t}); const menu = await rowMenus(t, x, ['Inga'], 'menus-internal');
            return {...menu, sent: await send(t, x, 'Inga', 'send-internal')};
        });
    }

    // ================================================================== the publishing drives, cli and web alike
    // `work(cp, m)` is how the queue is worked after a step: the command line's worker, or the page requests' own runner.
    async function publishing(mode, work) {
        const cli = mode === 'cli';
        const cp = await mkCtx('p'); const au = `${cp}au@mail.test`;
        const S = {};
        S.live = await mkSub(cp, 'live', {author: LIVE});
        S.none = await mkSub(cp, 'none');
        S.unauth = await mkSub(cp, 'unauth', {author: {orcid: uri(ID1), orcidIsVerified: false}});
        S.public = await mkSub(cp, 'public', {author: LIVE}); setAuthor(S.public, {orcidAccessScope: '/authenticate'});
        S.expired = await mkSub(cp, 'expired', {author: LIVE}); setAuthor(S.expired, {orcidAccessExpiresOn: '2020-01-01 00:00:00'});
        S.revoked = await mkSub(cp, 'revoked', {author: LIVE});
        S.dupV = await mkSub(cp, 'dupV', {author: LIVE}); twin(cp, S.dupV);
        S.dupU = await mkSub(cp, 'dupU', {author: {orcid: uri(ID1), orcidIsVerified: false}}); twin(cp, S.dupU);
        if (!isOMP) S.file = await mkSub(cp, 'file', {author: LIVE, galleys: [{label: 'PDF', locale: 'en', file: isOPS ? 'preprint.pdf' : 'article.pdf'}]});
        fact('seed', {cp, subs: Object.fromEntries(Object.entries(S).map(([k, s]) => [k, s.submissionId])), live: authorOf(S.live), public: authorOf(S.public), expired: authorOf(S.expired), unauth: authorOf(S.unauth)});
        await signIn(page, `${cp}mg`, {contextPath: cp});
        await step('log-all', () => logLevel(cp, 'All'));
        const run = async (k, label, fn) => step(label, async () => { const m = mark(); const o = await fn(); delete o.m; const w = await work(cp, m); return {...o, after: w, author: k ? authorOf(S[k]) : undefined}; });

        // Rule 11, 11b, 11c: a first publish, per kind of contributor
        for (const k of ['live', 'none', 'unauth', 'expired', 'dupV', 'dupU']) await run(k, `publish-${k}`, () => publish(cp, S[k], k));
        if (isOMP) {
            await run('public', 'publish-public', () => publish(cp, S.public, 'public'));
            fact('mails-public', await mailsTo(au, {at: new Date(Date.now() - 600_000)}, false));
            await run('live', 'save-title', () => savePage(cp, S.live, 'Title & Abstract', 'title', 'K4 live retitled'));
            return cp;
        }
        await step('publish-public', async () => {
            const m = mark(); const o = await publish(cp, S.public, 'public'); const w = await work(cp, m); await sleep(1500);
            const mails = await mailsTo(au, m); const links = mails.flatMap((x) => x.links); S.links = links;
            return {...o, after: w, mails: mails.map((x) => ({subject: x.subject, from: x.from, links: x.links.length})), distinctLinks: new Set(links).size,
                tokens: [...new Set(links)].map((l) => new URL(new URL(l).searchParams.get('redirect_uri')).searchParams.get('token')), stored: q(`select setting_value from author_settings where setting_name='orcidEmailToken' and author_id in (select author_id from authors where publication_id=${S.public.publicationId})`) || '(no token stored)', author: authorOf(S.public)};
        });
        // A14: back from ORCID on that email's link, "Deny" and "Authorize", signed out
        if (S.links?.length) {
            const now = q(`select setting_value from author_settings where setting_name='orcidEmailToken' and author_id in (select author_id from authors where publication_id=${S.public.publicationId})`).trim(); const link = S.links.find((l) => decodeURIComponent(l).includes(now)) || S.links[0];
            await step('back-deny', () => back(link, {error: 'access_denied', error_description: 'User denied access'}, 'back-deny'));
            await step('back-authorize', async () => { const m = mark(); const r = await back(link, {code: 'k4code'}, 'back-authorize'); return {...r, ...outcome(m), author: authorOf(S.public)}; });
        }
        // a permission ORCID itself took back: the work refused with 401, twice
        await answer({work: '401'});
        await run('revoked', 'publish-revoked', () => publish(cp, S.revoked, 'revoked'));
        await run('revoked', 'save-revoked', () => savePage(cp, S.revoked, 'Title & Abstract', 'revoked-title', 'K4 revoked retitled'));
        await answer({work: 'ok'});

        // Rule 11a: what sends a published work again
        await run('live', 'save-title', () => savePage(cp, S.live, 'Title & Abstract', 'title', 'K4 live retitled'));
        for (const e of ['Metadata', 'References', 'Permissions & Disclosure', isOJS ? 'Issue' : 'Preprint entry']) await run('live', `save-${e.split(' ')[0].toLowerCase()}`, () => savePage(cp, S.live, e, `page-${e.split(' ')[0].toLowerCase()}`));
        await run('live', 'save-contributor', () => saveContributor(cp, S.live, 'contributor'));
        await run('none', 'save-title-none', () => savePage(cp, S.none, 'Title & Abstract', 'title-none', 'K4 none retitled'));
        // a page left with something unsaved, and a file of the published version changed on "Galleys"
        await run('live', 'leave-unsaved', () => leaveUnsaved(cp, S.live));
        await run('file', 'publish-file', () => publish(cp, S.file, 'file'));
        await run('file', 'galley-file', () => galleyFile(cp, S.file));
        // taken back and published again: the work already there
        await step('take-back', async () => {
            const m = mark(); await openWf(cp, S.live); await pressEntry('Title & Abstract');
            const l = isOPS ? 'Unpost' : 'Unpublish'; await page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: l, exact: true}).click(); await sleep(700);
            await page.getByRole('dialog', {name: l, exact: true}).getByRole('button', {name: l, exact: true}).click(); await wait(1500);
            return {status: pubStatus(S.live), queued: queued(m), after: await work(cp, m), author: authorOf(S.live)};
        });
        await run('live', 'publish-again', () => publish(cp, S.live, 'again'));
        await step('new-version', async () => {
            const m = mark(); await openWf(cp, S.live); await pressEntry('Title & Abstract');
            await page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: 'Create New Version', exact: true}).click(); await sleep(700);
            await page.getByRole('dialog', {name: 'Create New Version'}).getByRole('button', {name: 'Yes', exact: true}).click(); await wait(2000);
            return {status: pubStatus(S.live), queued: queued(m), after: await work(cp, m), author: authorOf(S.live)};
        });
        await run('live', 'publish-v2', () => publish(cp, S.live, 'v2'));

        // the request log's two ends over the same refusal and an unreachable ORCID
        for (const level of ['All', 'Errors']) {
            const x = await mkSub(cp, `ref${level}`, {author: LIVE}); const y = await mkSub(cp, `dead${level}`, {author: LIVE});
            await step(`level-${level}`, () => logLevel(cp, level));
            await answer({work: '401'});
            await step(`log-refused-${level}`, async () => { const m = mark(); const o = await publish(cp, x, `refused-${level}`); const atPublish = logSince(m); const m2 = {...mark(), jobs: m.jobs, failed: m.failed}; return {queued: o.queued, atPublish, after: await work(cp, m2)}; });
            await answer({work: 'ok'});
            await step(`log-unreachable-${level}`, async () => {
                fact('config-dead', await setConfig({runner: cli ? 'Off' : 'On', proxy: 'http://127.0.0.1:9'}));
                try { const m = mark(); const o = await publish(cp, y, `dead-${level}`); const atPublish = logSince(m); const m2 = {...mark(), jobs: m.jobs, failed: m.failed}; return {queued: o.queued, atPublish, after: await work(cp, m2)}; } finally { await setConfig({runner: cli ? 'Off' : 'On'}); }
            });
        }
        if (isOJS) {
            // Rule 11: scheduled into an issue not yet published, then the issue published
            S.sched = await mkSub(cp, 'sched', {author: LIVE});
            await run('sched', 'schedule', () => publish(cp, S.sched, 'schedule', {issue: /Vol\. 2/}));
            await step('publish-issue', async () => {
                const m = mark(); await page.goto(app.url(`/index.php/${cp}/en/manageIssues#futureIssues`)); await wait(1000);
                const row = page.locator('tr.gridRow').filter({hasText: 'Vol. 2 No. 1'}).first(); await row.locator('a.show_extras').click(); await sleep(500);
                await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Publish Issue', exact: true}).click(); await wait(1000);
                const d = page.locator('[role="dialog"]:visible').last(); const w = await snap('issue-window'); await d.getByRole('button', {name: 'OK', exact: true}).click(); await wait(2500);
                const a = await snap('issue-after'); return {window: flat(w.text?.dialog, 300), notices: a.notices, status: pubStatus(S.sched), queued: queued(m), after: await work(cp, m), author: authorOf(S.sched)};
            });
        }
        return cp;
    }

    // Rule 12, OJS1 {OJS}: the reviews
    async function reviews(mode, work) {
        const rows = (t) => [{username: `${t}rv`, status: 'completed'}, {username: `${t}ri`, status: 'accepted'}, {username: `${t}rn`, status: 'completed'}, {username: `${t}ru`, status: 'completed'}];
        const cp = await mkCtx('r'); const s = await mkSub(cp, 'rev', {author: LIVE, decisions: FULL, reviewers: rows(cp)});
        await signIn(page, `${cp}mg`, {contextPath: cp}); fact('rev-seed', {cp, id: s.submissionId, reviews: reviewsOf(s)});
        await step('rev-menus', async () => { await openWf(cp, s); await pressEntry('Review').catch(() => {}); return {menu: await menuOf(), manager: await page.locator('[data-cy="reviewer-manager"]').count()}; });
        const run = async (label, x, fn) => step(label, async () => { const m = mark(); const o = await fn(); delete o.m; return {...o, after: await work(cp, m), reviews: reviewsOf(x)}; });
        await run('rev-publish', s, () => publish(cp, s, 'rev'));
        await run('rev-save', s, () => savePage(cp, s, 'Title & Abstract', 'rev-title', 'K4 rev retitled'));
        // pressed on the row, per journal: complete and incomplete; no City; no country; no Online ISSN; the public API
        const CASES = [['full', {}, 'Vera'], ['full', {}, 'Ivo'], ['nocity', {orcid: {apiType: 'memberSandbox'}}, 'Vera'], ['nocountry', {country: null}, 'Vera'], ['noissn', {issn: false}, 'Vera'], ['public', {orcid: {apiType: 'publicSandbox', city: 'Burnaby'}}, 'Vera']];
        const made = {};
        for (const [k, o, n] of CASES) {
            if (!made[k]) { const t = await mkCtx(`r${k}`.slice(0, 5), o); made[k] = {t, x: await mkSub(t, 'a', {decisions: ['sendExternalReview'], reviewers: rows(t)})}; }
            const {t, x} = made[k]; await signIn(page, `${t}mg`, {contextPath: t});
            await step(`row-${k}-${n}`, async () => { const r = await send(t, x, n, `row-${k}-${n}`); const m = r.m; delete r.m; return {...r, after: await work(t, m), reviews: reviewsOf(x)}; });
        }
        await step('row-again', async () => { const {t, x} = made.full; await signIn(page, `${t}mg`, {contextPath: t}); const r = await send(t, x, 'Vera', 'row-again'); const m = r.m; delete r.m; return {...r, after: await work(t, m), reviews: reviewsOf(x)}; });
        await answer({review: '401'});
        await step('row-refused', async () => { const t = await mkCtx('rr'); const x = await mkSub(t, 'a', {decisions: ['sendExternalReview'], reviewers: rows(t)}); await signIn(page, `${t}mg`, {contextPath: t}); const r = await send(t, x, 'Vera', 'row-refused'); const m = r.m; delete r.m; return {...r, after: await work(t, m), reviews: reviewsOf(x), reviewer: userOrcid(`${t}rv`)}; });
        await answer({review: 'ok'});
    }
    // A1, A14 {OJS}: a reviewer whose iD was verified under the public API is asked by email first; the link answered both ways
    async function scope(mode, work) {
        const rows = (t) => [{username: `${t}rv`, status: 'completed'}];
        for (const [k, extra] of [['deny', {error: 'access_denied', error_description: 'User denied access'}], ['authorize', {code: 'k4code'}]]) await step(`scope-${k}`, async () => {
            const t = await mkCtx(`s${k[0]}`); const x = await mkSub(t, 'a', {decisions: ['sendExternalReview'], reviewers: rows(t)});
            q(`update user_settings set setting_value='/authenticate' where setting_name='orcidAccessScope' and user_id=(select user_id from users where username='${t}rv')`);
            await signIn(page, `${t}mg`, {contextPath: t}); const r = await send(t, x, 'Vera', `scope-${k}-press`); const m = r.m; delete r.m;
            const after = await work(t, m); await sleep(1500); const mails = await mailsTo(`${t}rv@mail.test`, m); const link = mails.flatMap((y) => y.links)[0];
            const out = {...r, after, mails: mails.map((y) => ({subject: y.subject, links: y.links.length})), reviewer: userOrcid(`${t}rv`)};
            if (link) { const m2 = mark(); out.back = await back(link, extra, `scope-${k}`); out.afterBack = await work(t, m2); out.reviewerAfter = userOrcid(`${t}rv`); out.reviews = reviewsOf(x); const m3 = mark(); await signIn(page, `${t}mg`, {contextPath: t}); out.menuAfter = (await rowMenus(t, x, ['Vera'], `scope-${k}-menu`)).Vera?.entries?.includes?.('Send Review To ORCID'); if (out.menuAfter) { const r2 = await send(t, x, 'Vera', `scope-${k}-again`); out.again = await work(t, {...m3, jobs: r2.m.jobs}); } const m4 = mark(); out.second = await back(link, {code: 'k4code'}, `scope-${k}-second`); out.afterSecond = await work(t, m4); }
            return out;
        });
    }

    /** An iD removed (contributor verified and not, own profile), a verification link that matches nobody at both log levels, and {OJS} the issue form with no issue chosen. */
    async function removal() {
        const cp = await mkCtx('d'); const X = {verified: await mkSub(cp, 'dv', {author: LIVE}), unauth: await mkSub(cp, 'du', {author: {orcid: uri(ID1), orcidIsVerified: false}})};
        await signIn(page, `${cp}mg`, {contextPath: cp});
        for (const k of ['verified', 'unauth']) await step(`remove-${k}`, async () => {
            await openWf(cp, X[k]); await pressEntry('Contributors'); const before = authorOf(X[k]); const m = mark();
            await page.locator('.listPanel--contributor').getByRole('button', {name: /^Edit/}).first().click({timeout: T});
            const field = page.locator('.pkpFormField').filter({hasText: 'ORCID iD'}).last(); await field.waitFor({timeout: T}); await wait(500); await snap(`remove-${k}-form`);
            await field.getByRole('button', {name: 'Delete', exact: true}).click(); const dlg = page.getByRole('dialog').filter({hasText: 'Are you sure you want to remove this ORCID?'}).last(); await dlg.waitFor({timeout: T});
            const ans = page.waitForResponse((x) => /deleteForAuthor/.test(x.url()), {timeout: T}); await dlg.getByRole('button', {name: 'Yes', exact: true}).click(); const status = (await ans).status(); await wait(1200);
            const a = await snap(`remove-${k}-after`); const q1 = queued(m); return {status, before, notices: a.notices, field: flat(await field.innerText().catch(() => null), 200), queued: q1, after: await drain(m), author: authorOf(X[k])};
        });
        await step('remove-profile', async () => {
            await signIn(page, `${cp}av`, {contextPath: cp}); await page.goto(app.url(`/index.php/${cp}/en/user/profile`)); await page.locator('form#identityForm').waitFor({timeout: T}); await wait();
            const before = userOrcid(`${cp}av`); const m = mark(); await snap('remove-profile-form'); await page.locator('#deleteOrcidButton').click();
            const dlg = page.getByRole('dialog').filter({hasText: 'Are you sure you want to remove this ORCID?'}).last(); await dlg.waitFor({timeout: T}); await sleep(400); await dlg.getByRole('button', {name: 'OK', exact: true}).click(); await wait(2000);
            const a = await snap('remove-profile-after'); const q1 = queued(m); return {before, notices: a.notices, queued: q1, after: await drain(m), now: userOrcid(`${cp}av`), form: flat(await page.locator('.orcid_container').innerText().catch(() => null), 200)};
        });
        await signIn(page, `${cp}mg`, {contextPath: cp});
        for (const level of ['Errors', 'All']) await step(`verify-none-${level}`, async () => {
            const saved = await logLevel(cp, level); const m = mark(); const b = await launch(app);
            try { const x = await b.page.goto(app.url(`/index.php/${cp}/orcid/verify?token=none&state=1&author_id=1`)); const v = await snap(`verify-none-${level}`, b.page); return {saved, status: x.status(), text: flat(v.text?.main, 260), after: {orcid: [], failed: failed(m), left: [], log: logSince(m)}}; } finally { await b.close(); }
        });
        // the row entry on a journal whose member API is set up and then switched off on the ORCID tab
        if (isOJS) await step('row-off', async () => {
            const t = await mkCtx('o'); const x = await mkSub(t, 'a', {decisions: ['sendExternalReview'], reviewers: [{username: `${t}rv`, status: 'completed'}]}); await signIn(page, `${t}mg`, {contextPath: t});
            await page.goto(app.url(`/index.php/${t}/en/management/settings/access#orcidSettings`)); await idle(page); await page.locator('#orcidSettings-button').first().click();
            const f = page.locator('#orcidSettings'); const box = f.getByRole('checkbox', {name: 'Enable ORCID functionality'}); await box.waitFor({timeout: T}); await box.uncheck();
            const ans = page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const saved = (await ans).status(); await wait(400);
            const stored = lines(q(`select setting_name || '=' || setting_value from ${ctxT.settings} where setting_name in ('orcidEnabled','orcidApiType','orcidCity') and ${ctxT.id}=${ctxId(t)} order by 1`));
            const r = await send(t, x, 'Vera', 'row-off'); const m = r.m; delete r.m; return {saved, stored, ...r, after: await drain(m), reviews: reviewsOf(x)};
        });
        if (isOJS) await step('issue-form', async () => {
            await signIn(page, `${cp}mg`, {contextPath: cp}); await openWf(cp, X.unauth); await pressEntry('Title & Abstract');
            await page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: 'Schedule For Publication', exact: true}).first().click();
            const sel = page.locator('select[name="issueId"]:visible'); await sel.waitFor({timeout: T}); await wait(400); const w = await snap('issue-form'); const options = (await sel.locator('option').allInnerTexts()).map((x) => flat(x, 60));
            await page.getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1500); const a = await snap('issue-form-empty');
            return {options, form: flat(w.text?.dialog, 300), afterSave: flat(a.text?.dialog, 400), stillForm: await sel.count(), status: pubStatus(X.unauth)};
        });
    }

    /** {OMP} OMP1's two pages: "What is ORCID?" under each API, and the landing after an emailed authorization, before and after publishing. */
    async function pressPages() {
        const cp = await mkCtx('w'); const pub = await mkCtx('wp', {orcid: {apiType: 'publicSandbox', city: 'Burnaby'}}); const X = {unpublished: await mkSub(cp, 'wu'), published: await mkSub(cp, 'wq')};
        for (const [k, t] of [['member', cp], ['public', pub]]) await step(`about-${k}`, async () => { const b = await launch(app); try { const x = await b.page.goto(app.url(`/index.php/${t}/orcid/about`)); const v = await snap(`about-${k}`, b.page); return {status: x.status(), sentence: (String(v.text?.main).match(/In addition, publication metadata[^\n]*/) || [null])[0]}; } finally { await b.close(); } });
        await signIn(page, `${cp}mg`, {contextPath: cp});
        for (const k of ['unpublished', 'published']) await step(`landing-${k}`, async () => {
            await openWf(cp, X[k]); await pressEntry('Contributors'); const m = mark();
            await page.locator('.listPanel--contributor').getByRole('button', {name: /^Edit/}).first().click({timeout: T});
            const field = page.locator('.pkpFormField').filter({hasText: 'ORCID iD'}).last(); await field.getByRole('button', {name: 'Request verification', exact: true}).click({timeout: T});
            const dlg = page.getByRole('dialog').filter({hasText: 'Would you like to send an email to this author'}).last(); await dlg.waitFor({timeout: T}); await dlg.getByRole('button', {name: 'Yes', exact: true}).click(); await wait(1200);
            const sent = await drain(m); await sleep(1500); const mails = await mailsTo(`${cp}au@mail.test`, m); const link = mails.flatMap((y) => y.links)[0];
            if (k === 'published') await publish(cp, X[k], 'press');
            const m2 = mark(); const b = link && await back(link, {code: 'k4code'}, `landing-${k}`); return {mails: mails.map((y) => y.subject), sent: sent.failed, status: pubStatus(X[k]), back: b && {status: b.status, text: flat(b.text, 900)}, after: await drain(m2), author: authorOf(X[k])};
        });
    }

    const DRIVES = {
        menus, internal,
        async cli() {
            fact('config', await setConfig({runner: 'Off'})); fact('server', serverTrusts()); fact('drained', (await drainJobs(app)).counts); const m0 = mark();
            const work = (cp, m) => drain(m);
            await publishing('cli', work); if (isOJS) await reviews('cli', work);
            await step('failed-screen', () => failedScreen('failed-jobs', m0));
        },
        async rows() {
            fact('config', await setConfig({runner: 'Off'})); fact('drained', (await drainJobs(app)).counts); const m0 = mark();
            await reviews('cli', (cp, m) => drain(m)); await step('failed-screen', () => failedScreen('failed-jobs', m0));
        },
        async web() {
            fact('server', serverTrusts()); fact('drained', (await drainJobs(app)).counts); fact('config', await setConfig({runner: 'On'})); const m0 = mark();
            const work = (cp, m) => settleWeb(cp, m);
            await publishing('web', work); if (isOJS) await reviews('web', work);
            await step('failed-screen', () => failedScreen('failed-jobs', m0));
        },
        async press() {
            if (!isOMP) return; fact('server', serverTrusts()); fact('config', await setConfig({runner: 'Off'})); await drainJobs(app); await pressPages();
        },
        async remove() {
            fact('config', await setConfig({runner: 'Off'})); await drainJobs(app); await removal();
        },
        async scope() {
            fact('server', serverTrusts()); fact('config', await setConfig({runner: 'On'}));
            await scope('web', (cp, m) => settleWeb(cp, m));
        },
        async cron() {
            fact('drained', (await drainJobs(app)).counts); const m0 = mark(); const cp = await mkCtx('c'); const s = await mkSub(cp, 'cron', {author: LIVE}); const s2 = await mkSub(cp, 'webcron', {author: LIVE});
            await signIn(page, `${cp}mg`, {contextPath: cp}); await logLevel(cp, 'All');
            fact('config', await setConfig({runner: 'Off', cron: 'On'}));
            await step('publish', async () => {
                const m = mark(); const o = await publish(cp, s, 'cron'); const runs = [];
                for (let i = 0; i < 9 && queued(m).length; i++) { let r; try { r = execFileSync('php', ['lib/pkp/tools/scheduler.php', 'run'], {cwd: app.root, env: {...process.env, PKP_CONFIG_FILE: configFile}, encoding: 'utf8', timeout: 300_000}); } catch (e) { r = `exit ${e.status} ${e.stdout || ''}${e.stderr || ''}`; } runs.push(flat(r, 500)); await sleep(7000); }
                return {...o, runs, after: outcome(m), author: authorOf(s)};
            });
            // the scheduler's web form: tasks run at the end of page requests
            fact('config-web', await setConfig({runner: 'Off', cron: 'On', tasks: 'On'}));
            await step('publish-webtasks', async () => {
                const m = mark(); const o = await publish(cp, s2, 'webcron'); const left = [];
                for (let i = 0; i < 16; i++) { left.push(queued(m).length); if (!left[left.length - 1]) break; await page.request.get(app.url(`/index.php/${cp}`)).catch(() => {}); await sleep(10_000); }
                return {...o, left, after: outcome(m), author: authorOf(s2)};
            });
            await step('failed-screen', () => failedScreen('failed-jobs', m0));
        },
    };
    try {
        await startStub();
        note('Reviewers table row menu (3.5): close it by pressing the row\'s own "More Actions" button again; support/menus.js closeMenu() waits its full 30 s here.');
        note('The publish window is .pkpWorkflow__publishModal; on OJS the "Assign To Issue" form (select[name="issueId"], "Save") comes before it when the article has no issue. The seed leaves the contributor without a role (user_group_id null) and a country, so a contributor\'s form refuses "Save" until both are set.');
        note('A command-line drain (drainJobs) trusts the ORCID stand-in only when this process sets PHP_INI_SCAN_DIR; a job run at the end of a page request needs the probe SERVER started with it (/proc/<pid>/environ).');
        for (const p of PARTS) {
            part = p; facts = {run: RUN, app: app.name, dataset: app.dataset || null, base: app.baseURL};
            try { await DRIVES[p](); } catch (e) { fact('part-error', flat(e.stack || e.message, 900)); } finally { restore(); fact('config-restored', fs.readFileSync(configFile, 'utf8') === original); }
        }
    } finally { restore(); if (stub) stub.kill(); await close(); }
});
