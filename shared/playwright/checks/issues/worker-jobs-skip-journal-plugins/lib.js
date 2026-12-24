// Helpers for walk.js (issue report pkp-lib-9345). Runs nothing when required.
// The job runner switch follows checks/issues/preprint-deposit-job-tool-site-address/lib.js; packing the
// stand-in, checks/issues/automatic-doi-deposit-never-runs/lib.js; the announcement windows,
// checks/issues/sitemap-lists-expired-announcements/lib.js and french-announcement-email-english-sentence/lib.js;
// the public search, checks/issues/returned-item-gone-search-still-lists/lib.js; the second context,
// checks/issues/section-editors-not-assigned-second-journal/lib.js.
const fs = require('fs');
const path = require('path');
const {execFileSync, spawn, spawnSync} = require('child_process');
const {idle} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../..');
const T = 30_000;
const PLUGIN = 'standInJournal';
const PLUGIN_ROW = 'standinjournalplugin';
const MARK = '[stand-in]';
const WORD = 'standinindex';
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const configPath = (app) => (path.isAbsolute(app.configFile) ? app.configFile : path.join(REPO, app.configFile));

/** The published item each app's 3.5 steps publish again (dataset ids), and the buttons' words. */
const ITEM = {
    ojs: {id: 17, unpublish: 'Unpublish'},
    omp: {id: 14, unpublish: 'Unpublish'},
    ops: {id: 12, unpublish: 'Unpost'},
};

/** `[queues] job_runner`: Off leaves queued jobs to the worker, On (the dataset's own value) runs them at the end of web requests. */
function setRunner(app, value) {
    const file = configPath(app);
    const text = fs.readFileSync(file, 'utf8');
    const m = /^job_runner\s*=\s*(\S+)/m.exec(text);
    if (!m) throw new Error(`no job_runner line in ${app.configFile}`);
    if (m[1] !== value) fs.writeFileSync(file, text.replace(/^job_runner\s*=.*$/m, `job_runner = ${value}`));
    return {before: m[1], after: value};
}

/** The worker: `php lib/pkp/tools/jobs.php <args>` in the app root under the install's config. */
function worker(app, args = ['run'], tool = 'jobs.php') {
    const r = spawnSync('php', [`lib/pkp/tools/${tool}`, ...args], {
        cwd: app.root, env: {...process.env, PKP_CONFIG_FILE: configPath(app)}, encoding: 'utf8', timeout: 240_000, maxBuffer: 16 * 1024 * 1024,
    });
    const clean = (s) => flat(String(s || '').replace(/\x1b\[[0-9;]*m/g, ''), 1500);
    return {command: `${tool} ${args.join(' ')}`, code: r.status, signal: r.signal, out: clean(r.stdout), err: clean(r.stderr)};
}

/** The scheduled task that works the queue (`[queues] process_jobs_at_task_scheduler = On`), run once as `scheduler.php run` does each minute. */
function scheduled(app) {
    const file = configPath(app);
    const text = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(file, /^process_jobs_at_task_scheduler\s*=/m.test(text)
        ? text.replace(/^process_jobs_at_task_scheduler\s*=.*$/m, 'process_jobs_at_task_scheduler = On')
        : text.replace(/^job_runner\s*=.*$/m, (l) => `${l}\nprocess_jobs_at_task_scheduler = On`));
    try {
        return worker(app, ['test', '--name=PKP\\task\\ProcessQueueJobs'], 'scheduler.php');
    } finally {
        fs.writeFileSync(file, text);
    }
}

/** Packs standInJournal/ as `<dir>/standInJournal.tar.gz`, the archive "Upload A New Plugin" takes. */
function packStandIn(dir) {
    fs.mkdirSync(dir, {recursive: true});
    const file = path.join(dir, `${PLUGIN}.tar.gz`);
    execFileSync('tar', ['-czf', file, '-C', __dirname, PLUGIN]);
    return file;
}

/** Removes the installed stand-in's folder from the checkout (the fleet's database goes with its reset). */
function removeStandIn(app) {
    const dir = path.join(app.root, 'plugins/generic', PLUGIN);
    fs.rmSync(dir, {recursive: true, force: true});
    return !fs.existsSync(dir);
}

/** Settings › Website › Plugins: tick `rowId`'s "Enabled" box; returns whether it is ticked after a reload. */
async function enablePlugin(app, page, ctx, rowId = PLUGIN_ROW) {
    const open = async () => {
        await page.goto(app.url(`/index.php/${ctx}/en/management/settings/website`));
        await page.locator('#plugins-button').click();
        await page.locator('#pluginGridContainer tr.gridRow').first().waitFor({timeout: T});
        await idle(page).catch(() => {});
    };
    await open();
    const box = () => page.locator(`#pluginGridContainer tr.gridRow[id$="-row-${rowId}"]`).getByRole('checkbox');
    const before = await box().isChecked();
    if (!before) {
        await box().click();
        await idle(page).catch(() => {});
        await sleep(1200);
    }
    await open();
    return {before, after: await box().isChecked()};
}

/** Settings › Website › Setup › Announcements: "Enable announcements", "Save". */
async function enableAnnouncements(app, page, ctx) {
    await page.goto(app.url(`/index.php/${ctx}/en/management/settings/website`));
    await idle(page).catch(() => {});
    const setupTab = page.locator('#setup-button').first();
    await setupTab.waitFor({state: 'visible', timeout: T});
    if ((await setupTab.getAttribute('aria-selected')) !== 'true') await setupTab.click();
    await page.locator('#setup').first().getByRole('tab', {name: 'Announcements', exact: true}).click();
    const panel = page.locator('#setup').first().locator('[role="tabpanel"]:visible').first();
    const box = panel.getByRole('checkbox', {name: 'Enable announcements', exact: true});
    await box.waitFor({state: 'visible', timeout: T});
    await box.check();
    await panel.getByRole('button', {name: 'Save', exact: true}).click();
    return panel.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({state: 'visible', timeout: T}).then(() => 'Saved', () => 'no "Saved"');
}

/**
 * The context's Announcements page: "Add Announcement", an English title and short description,
 * "Send an email about this to all registered users." ticked, "Save". Returns the save's status.
 */
async function addAnnouncement(app, page, ctx, title) {
    await page.goto(app.url(`/index.php/${ctx}/en/management/settings/announcements`));
    await idle(page).catch(() => {});
    const list = page.locator('main .listPanel').first();
    await list.getByRole('button', {name: 'Add Announcement', exact: true}).click();
    const dialog = page.getByRole('dialog', {name: 'Add Announcement'});
    const save = dialog.getByRole('button', {name: 'Save', exact: true});
    await save.waitFor({state: 'visible', timeout: T});
    await idle(page).catch(() => {});
    await dialog.locator('input[name="title-en"], input[name="title"]').first().fill(title);
    const frame = page.frameLocator('iframe[id^="announcement-descriptionShort-control"]').first().locator('body');
    await frame.click({timeout: T});
    await frame.pressSequentially('Summary');
    await dialog.getByRole('checkbox', {name: 'Send an email about this to all registered users.', exact: true}).check();
    const [r] = await Promise.all([
        page.waitForResponse((x) => /\/api\/v1\/announcements(\/\d+)?$/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null),
        save.click(),
    ]);
    await dialog.waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page).catch(() => {});
    return r ? r.status() : null;
}

/** The subject of the email to `to` about the announcement `title`, polled for `tries` × 1.5 s; null when none came. */
async function mailSubject(app, {to, title, since, tries = 8, between = null}) {
    for (let i = 0; i < tries; i++) {
        const {messages} = await app.mail._search({to, contains: title, since});
        if (messages && messages.length) return {to, count: messages.length, subject: messages[0].Subject, marked: messages[0].Subject.startsWith(MARK)};
        if (between) await between();
        await sleep(1500);
    }
    return {to, count: 0, subject: null, marked: null};
}

const controls = (page) => page.locator('[data-cy="workflow-controls-right"]');

/** On the published item's workflow (3.5): "Unpublish" ("Unpost"), then "Publish" ("Post"), each through its windows. */
async function publishAgain(app, page, {id, unpublish}) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    await idle(page).catch(() => {});
    await controls(page).getByRole('button', {name: unpublish, exact: true}).waitFor({timeout: T});
    await sleep(1500);
    const out = {};
    /** Press `first`, then each window's own confirming button until the request goes out. */
    const through = async (first, words, urlRe) => {
        const answer = page.waitForResponse((r) => urlRe.test(r.url()) && r.request().method() !== 'GET', {timeout: 60_000}).catch(() => null);
        let status = null;
        answer.then((r) => { status = r ? r.status() : 'none'; });
        await first.click();
        const windows = [];
        for (let i = 0; i < 8 && status === null; i++) {
            await idle(page).catch(() => {});
            await sleep(1200);
            if (status !== null) break;
            const button = page.getByRole('dialog').last().getByRole('button', {name: words}).last();
            if (!(await button.isVisible().catch(() => false))) continue;
            windows.push(flat(await page.getByRole('dialog').last().innerText().catch(() => null), 160));
            await button.click().catch(() => {});
        }
        const r = await answer;
        await idle(page).catch(() => {});
        await sleep(1000);
        return {status: r ? r.status() : null, windows};
    };
    out.unpublish = await through(controls(page).getByRole('button', {name: unpublish, exact: true}).first(), /^(Unpublish|Unpost)$/, /\/publications\/\d+\/unpublish/);
    const again = controls(page).getByRole('button', {name: /^(Publish|Post|Schedule For Publication)$/}).first();
    await again.waitFor({timeout: T});
    out.publish = await through(again, /^(Publish|Post|Schedule For Publication|Confirm)$/, /\/publications\/\d+\/publish/);
    out.controls = flat(await controls(page).innerText().catch(() => null), 160);
    return out;
}

/** The context's public "Search" page: `words` typed, "Search" pressed; whether the item is listed, and the page's notice. */
async function search(app, page, words, itemId) {
    await page.goto(app.url(`/index.php/${app.contextPath}/search`));
    await idle(page).catch(() => {});
    const form = page.locator('.page_search form').filter({has: page.locator('input[name="query"]')}).first();
    await form.locator('input[name="query"]').fill(words);
    const loaded = page.waitForEvent('load', {timeout: T});
    await form.locator('button[type="submit"]').first().click();
    await loaded;
    await idle(page).catch(() => {});
    const links = await page.locator('.page_search a[href*="/article/view/"], .page_search a[href*="/catalog/book/"], .page_search a[href*="/preprint/view/"]')
        .evaluateAll((as) => as.map((a) => ({text: a.textContent.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href')})));
    const itemRe = new RegExp(`/(view|book)/${itemId}(?:$|[/?#])`);
    const hit = links.find((l) => l.text && itemRe.test(l.href || ''));
    const notice = flat(await page.locator('.page_search .cmp_notification, .page_search .search_results[role="status"]').first().innerText({timeout: 2000}).catch(() => null), 200);
    return {words, found: !!hit, listedAs: hit ? flat(hit.text, 120) : null, notice};
}

/** Per-app words of Administration's hosted contexts page. */
const WORDS = {
    ojs: {noun: 'Journal', hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'},
    omp: {noun: 'Press', hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'},
    ops: {noun: 'Server', hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'},
};

/** `admin`: Administration › Hosted Journals (Presses, Servers) › "Create …", filled, enabled, saved. */
async function createContext(page, app, {name, initials, path: urlPath, email}) {
    const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');
    const hosted = new HostedJournalsPage(page, WORDS[app.name]);
    await page.goto(app.url('/index.php/index/en/admin/contexts'));
    await hosted.expectOpen();
    const win = await hosted.openCreate();
    await win.type(win.title('en'), name);
    await win.type(win.initials('en'), initials);
    await win.type(win.contactName, name);
    await win.type(win.contactEmail, email);
    await win.country.selectOption({label: 'Canada'});
    await win.type(win.path, urlPath);
    if (await win.languageBox('en').count()) {
        await win.setBox(win.languageBox('en'), true);
        await win.setBox(win.primaryChoice('en'), true);
    }
    await win.setBox(win.enableBox, true);
    const r = await win.pressSave();
    await page.waitForURL(/\/admin\/wizard\/\d+/, {timeout: T}).catch(() => {});
    return r.status();
}

/** The install's `files_dir/temp`, where the Crossref plugin writes each file it deposits or exports. */
function tempDir(app) {
    const dir = (fs.readFileSync(configPath(app), 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1];
    if (!dir) throw new Error(`no files_dir in ${app.configFile}`);
    return path.join(dir, 'temp');
}

/** A Crossref file's DOIs and its funders: `<fr:program name="fundref">` and what it holds. */
function readCrossrefFile(file) {
    const x = fs.readFileSync(file, 'utf8');
    return {file: path.basename(file), dois: (x.match(/<doi>[^<]+<\/doi>/g) || []).map((d) => d.replace(/<\/?doi>/g, '')),
        fundref: /<fr:program[^>]*name="fundref"/.test(x),
        funders: (x.match(/<fr:assertion[^>]*name="funder_name"[^>]*>[^<]*/g) || []).map((f) => f.replace(/<[^>]+>/g, '')),
        awards: (x.match(/<fr:assertion[^>]*name="award_number"[^>]*>[^<]*/g) || []).map((f) => f.replace(/<[^>]+>/g, ''))};
}

/** Copies every `crossrefplugin-*.xml` that appears in `dir` to `<prefix>-<name>` (a deposit's file is deleted right after the send). */
function watchSent(dir, prefix) {
    fs.mkdirSync(path.dirname(prefix), {recursive: true});
    const child = spawn(process.execPath, ['-e', `
        const fs = require('fs'), path = require('path'); const dir = process.argv[1], pfx = process.argv[2];
        const seen = new Set();
        const grab = (f) => { if (!/^crossrefplugin-.*\\.xml$/.test(f) || seen.has(f)) return;
            try { const b = fs.readFileSync(path.join(dir, f)); if (!b.length) return; seen.add(f); fs.writeFileSync(pfx + '-' + f, b); } catch (e) {} };
        try { fs.watch(dir, (ev, f) => f && grab(f)); } catch (e) {}
        setInterval(() => { try { fs.readdirSync(dir).forEach(grab); } catch (e) {} }, 2);
        setInterval(() => { try { process.kill(Number(process.argv[3]), 0); } catch (e) { process.exit(0); } }, 1000);
    `, dir, prefix, String(process.pid)], {stdio: 'ignore'});
    const list = () => fs.readdirSync(path.dirname(prefix)).filter((f) => f.startsWith(`${path.basename(prefix)}-crossrefplugin-`)).sort()
        .map((f) => readCrossrefFile(path.join(path.dirname(prefix), f)));
    return {list, stop: () => { child.kill(); return list(); }};
}

module.exports = {tempDir, readCrossrefFile, watchSent, PLUGIN, PLUGIN_ROW, MARK, WORD, ITEM, flat, sleep, configPath, setRunner, worker, scheduled, packStandIn, removeStandIn, enablePlugin,
    enableAnnouncements, addAnnouncement, mailSubject, publishAgain, search, createContext};
