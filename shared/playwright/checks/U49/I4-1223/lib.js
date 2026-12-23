// Installs of this check's own, for check.js here: an older version's default dataset
// (docs/process/dataset.md) loaded into a database, files folder, config and port no fleet uses, served
// by that version's code or upgraded by `main`'s. Requiring this file runs nothing.
const fs = require('fs');
const path = require('path');
const {spawn, spawnSync, execFileSync} = require('child_process');
const {REPO_ROOT} = require('../../../../../bin/apps.js');
const D = require('../../../dataset.js');
const {patchIni} = require('../../../ini.js');
const {phpServerStatus} = require('../../../php-server.js');
const {outDir, idle} = require('../../../probe');

const T = 45_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** The versions the upgrade starts from: their checkout, PHP and port (+0 OJS, +1 OMP, +2 OPS). */
const SOURCES = {
    '3.3': {branch: 'stable-3_3_0', php: 'php8.2', port: 17730, locale: ''},
    '3.4': {branch: 'stable-3_4_0', php: 'php8.2', port: 17740, locale: ''},
    '3.5': {branch: 'stable-3_5_0', php: 'php', port: 17750, locale: '/en'},
};
const MAIN_PORT = 17760;
const APP_NO = {ojs: 0, omp: 1, ops: 2};
const WORDS = {
    ojs: {author: 'ccorino', section: 'Articles'},
    omp: {author: 'aclark', section: null},
    ops: {author: 'ckwantes', section: 'Preprints'},
};
/** A version's code: its checkout, or its copy under CODE (made by code.sh here, so a run waits for no lock). */
const codeRoot = (app, code) => {
    if (process.env.CODE) return path.join(process.env.CODE, code === 'main' ? 'main' : SOURCES[code].branch, app.name);
    return code === 'main' ? app.root : path.join(REPO_ROOT, 'checkouts', SOURCES[code].branch, app.name);
};
const run = () => (process.env.PROBE_RUN || 'r0').replace(/[^a-z0-9]/gi, '').toLowerCase();

/** One install: `key` names it (`35draft`), `code` is the version whose code serves or upgrades it (`main` or a SOURCES key). */
function install(app, version, key, code = version) {
    const src = SOURCES[version];
    const name = `i23i4_${run()}_${app.name}_${key}`;
    const work = path.join(outDir(), 'work', name);
    const port = (code === 'main' ? MAIN_PORT : SOURCES[code].port) + APP_NO[app.name];
    const root = codeRoot(app, code);
    return {
        app: app.name, version, code, key, db: name, work, port, root,
        baseURL: `http://127.0.0.1:${port}`,
        php: code === 'main' ? 'php' : SOURCES[code].php,
        locale: code === 'main' ? '/en' : SOURCES[code].locale,
        filesDir: path.join(work, 'files'),
        publicAbs: path.join(work, 'public'),
        configFile: path.join(work, `config-${code}.inc.php`),
        source: path.join(D.DATASETS_DIR, app.name, src.branch, 'pgsql'),
        configSource: path.join(D.DATASETS_DIR, app.name, code === 'main' ? 'main' : SOURCES[code].branch, 'pgsql', 'config.inc.php'),
        campaignConfigFile: app.configFile,
    };
}

/**
 * The config of the code that serves or upgrades the install: that version's own file, as an
 * administrator fills the new version's from the old one (`keyOf`: the install whose `app_key` it takes).
 */
function writeConfig(i, {installed = 'On', keyOf} = {}) {
    const role = D.campaignCredentials(i);
    const key = keyOf && (fs.readFileSync(keyOf.configFile, 'utf8').match(/^app_key\s*=\s*(.*)$/m) || [])[1];
    let text = fs.readFileSync(i.configSource, 'utf8');
    if (!/^\[proxy\]/m.test(text)) text += '\n[proxy]\n';
    fs.mkdirSync(path.join(i.work, 'cache'), {recursive: true});
    fs.writeFileSync(i.configFile, patchIni(text, {
        general: {
            installed, base_url: `"${i.baseURL}"`, allowed_hosts: `"[\\"127.0.0.1\\",\\"127.0.0.1:${i.port}\\"]"`,
            session_cookie_name: `${i.db.replace(/_/g, '').toUpperCase()}SID`,
            ...(key ? {app_key: key} : {}),
        },
        database: {host: role.host || '127.0.0.1', username: role.username, password: role.password, name: i.db},
        files: {files_dir: i.filesDir, public_files_dir: path.relative(i.root, i.publicAbs)},
        cache: {path: path.join(i.work, 'cache')},
        email: {default: 'log', smtp_server: '127.0.0.1', smtp_port: '9'},
        queues: {job_runner: 'Off'},
        schedule: {task_runner: 'Off'},
        proxy: {http_proxy: '"http://127.0.0.1:9"', https_proxy: '"http://127.0.0.1:9"'},
    }));
}

const q = (i, sql) => D.query({db: i.db}, sql);

/** The version's default dataset, into the install's own database and folders. */
function load(i) {
    fs.rmSync(i.work, {recursive: true, force: true});
    fs.mkdirSync(i.work, {recursive: true});
    D.loadDump({db: i.db, source: i.source}, D.campaignCredentials(i));
    for (const [a, b] of [['files', i.filesDir], ['public', i.publicAbs]]) {
        fs.mkdirSync(b, {recursive: true});
        if (fs.existsSync(path.join(i.source, a))) fs.cpSync(path.join(i.source, a), b, {recursive: true});
    }
    D.dropStaleUsageLogs(i);
    writeConfig(i);
}

/** A copy of install `from` (database, files, public files) as install `to`, for a newer version's code to upgrade. */
function copy(from, to, options) {
    const role = D.campaignCredentials(from);
    const env = {...process.env, PGPASSWORD: role.password || ''};
    const conn = ['-h', role.host || '127.0.0.1', '-U', role.username];
    D.dropDatabase(to.db, role);
    execFileSync('createdb', [...conn, to.db], {env});
    const r = spawnSync('bash', ['-c', 'set -o pipefail; pg_dump --no-owner --no-privileges "$@" | psql -X -q -v ON_ERROR_STOP=1 "${@:1:4}" -d "$TO" >/dev/null', 'copy', ...conn, from.db], {encoding: 'utf8', env: {...env, TO: to.db}});
    if (r.status !== 0) throw new Error(r.stderr);
    fs.rmSync(to.work, {recursive: true, force: true});
    fs.mkdirSync(to.work, {recursive: true});
    fs.cpSync(from.filesDir, to.filesDir, {recursive: true});
    fs.cpSync(from.publicAbs, to.publicAbs, {recursive: true});
    D.dropStaleUsageLogs(to);
    writeConfig(to, {keyOf: from, ...options});
}

/** `php tools/upgrade.php upgrade` by the install's code; the output is kept beside the install. */
function upgrade(i, label) {
    const started = Date.now();
    const r = spawnSync(i.php, ['tools/upgrade.php', 'upgrade'], {cwd: i.root, env: {...process.env, PKP_CONFIG_FILE: i.configFile}, encoding: 'utf8', maxBuffer: 64 << 20});
    const text = `${r.stdout || ''}${r.stderr || ''}`;
    const log = path.join(outDir(), `upgrade-${i.db}-${label}.log`);
    fs.writeFileSync(log, text);
    const lines = text.split('\n');
    const at = lines.findIndex((l) => /revert migration/.test(l));
    return {
        exit: r.status, seconds: Math.round((Date.now() - started) / 1000), log: path.basename(log),
        lastMigration: lines.slice(0, at < 0 ? undefined : at).filter((l) => /migration: /.test(l)).pop(),
        said: lines.filter((l) => /Successfully upgraded|Upgrade failed|revert migration|unsupported|error while|Fallback|pre-flight/i.test(l)).map((l) => flat(l, 420)),
    };
}

/** What the database holds: its version, whether publications has the column, the drafts. */
function state(i) {
    const columns = q(i, `select table_name || '.' || column_name from information_schema.columns where table_schema = 'public' order by 1`).map((r) => r[0]);
    return {
        version: q(i, `select major || '.' || minor || '.' || revision || '.' || build from versions where current = 1 and product_type = 'core'`).map((r) => r[0]).join(', '),
        createdAtColumn: columns.includes('publications.created_at'),
        submissions: Number(q(i, 'select count(*) from submissions')[0][0]),
        drafts: q(i, `select s.submission_id, s.submission_progress, coalesce(s.date_submitted::text, 'NULL'), count(p.publication_id), coalesce(min(p.last_modified)::text, 'NULL') from submissions s left join publications p on p.submission_id = s.submission_id where s.date_submitted is null group by s.submission_id order by 1`).map((r) => r.join('|')),
        publicationsWithoutLastModified: Number(q(i, 'select count(*) from publications where last_modified is null')[0][0]),
        columns,
    };
}

/** The task and discussion templates' titles as the upgrade left them, by key and language. */
const templateTitles = (i) => q(i, `select t.key, s.locale, s.setting_value from edit_task_templates t join edit_task_template_settings s using (edit_task_template_id) where s.setting_name = 'title' order by 1, 2`).map((r) => r.join(' | '));

/** The install's server, alone on its port; returns stop(). */
async function serve(i) {
    if ((await phpServerStatus(i.port)) !== null) throw new Error(`port ${i.port} is taken`);
    const log = fs.openSync(path.join(i.work, `server-${i.code}.log`), 'a');
    const child = spawn(i.php, ['-d', 'max_execution_time=300', '-S', `127.0.0.1:${i.port}`, '-t', i.root], {detached: true, stdio: ['ignore', log, log], env: {...process.env, PKP_CONFIG_FILE: i.configFile, PHP_CLI_SERVER_WORKERS: '2'}});
    for (let n = 0; n < 60 && (await phpServerStatus(i.port)) === null; n++) await sleep(500);
    return async () => {
        try { process.kill(-child.pid, 'SIGTERM'); } catch { /* gone */ }
        for (let n = 0; n < 20 && (await phpServerStatus(i.port, {timeoutMs: 300})) !== null; n++) await sleep(250);
    };
}

/** The kit's app bag, on this install instead of the fleet's. */
const bag = (app, i) => ({...app, port: i.port, baseURL: i.baseURL, db: i.db, configFile: i.configFile, url: (p) => `${i.baseURL}${p}`});

async function signIn(page, i, username, password = username + username) {
    await page.goto(`${i.baseURL}/index.php/publicknowledge${i.locale}/login`);
    // 3.4 on a database just upgraded refuses the first sign-in of a new browser: it is sent a second time then.
    for (let n = 0; ; n++) {
        await page.locator('form#login input[name="username"]').fill(username);
        await page.locator('form#login input[name="password"]').fill(password);
        await Promise.all([page.waitForNavigation({timeout: T}), page.locator('form#login button[type="submit"]').click()]);
        await idle(page);
        if (!/\/login(\/|$)/.test(new URL(page.url()).pathname)) return n + 1;
        if (n) throw new Error(`sign-in refused twice: ${flat(await page.locator('.pkp_form_error, .error').first().innerText().catch(() => ''), 200)}`);
    }
}

/** The author's first page of a new submission, filled and sent on once; nothing after it. Returns the id. */
async function startDraft(page, i, title) {
    const w = WORDS[i.app];
    if (i.version === '3.3') {
        await page.goto(`${i.baseURL}/index.php/publicknowledge/submissions`);
        await idle(page);
        await page.locator('a:visible', {hasText: 'New Submission'}).first().click();
        await page.locator('#submitStep1Form').waitFor({timeout: T});
        await idle(page);
        if (await page.locator('select#sectionId').count()) await page.locator('select#sectionId').selectOption({label: w.section});
        const mono = page.locator('input#isEditedVolume-0');
        if (await mono.count()) await mono.check();
        for (const b of await page.locator('#submitStep1Form input[type="checkbox"]').all()) await b.check();
        await page.locator('#submitStep1Form button.submitFormButton').click();
        await page.locator('#submitStep2Form').waitFor({timeout: T});
        await idle(page);
        return flat(await page.locator('.ui-tabs-active').first().innerText(), 80);
    }
    await page.goto(`${i.baseURL}/index.php/publicknowledge${i.locale}/submission`);
    await page.getByRole('heading', {name: /Make a Submission/}).first().waitFor({timeout: T});
    await idle(page);
    const frame = page.locator('iframe[id^="startSubmission-title-control"]');
    await frame.waitFor({timeout: T});
    await sleep(1500);
    await page.frameLocator('iframe[id^="startSubmission-title-control"]').locator('body').click();
    await page.keyboard.type(title);
    for (const name of [w.section, 'English']) {
        const r = name && page.getByRole('radio', {name, exact: true});
        if (r && (await r.count())) await r.check();
    }
    const type = page.getByRole('radio', {name: /^Monograph/});
    if (await type.count()) await type.first().check();
    for (const name of [/meets all of these requirements/, /agree to have my data collected/]) {
        const b = page.getByRole('checkbox', {name});
        if (await b.count()) await b.check();
    }
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    await page.waitForURL(/[?&]id=\d+|\/submission\/\d+/, {waitUntil: 'commit', timeout: T});
    await page.locator('.pkpSteps__step__label--current').waitFor({timeout: T});
    await idle(page);
    return flat(await page.locator('.pkpSteps__step__label--current').innerText(), 80);
}

/** Drops the run's databases and folders, not its logs and records. */
function cleanup(app) {
    const role = D.campaignCredentials({campaignConfigFile: app.configFile});
    const names = D.query({db: app.db}, `select datname from pg_database where datname like 'i23i4\\_${run()}\\_${app.name}\\_%'`).map((r) => r[0]);
    for (const name of names) D.dropDatabase(name, role);
    for (const name of names) fs.rmSync(path.join(outDir(), 'work', name), {recursive: true, force: true});
    return names;
}

module.exports = {T, SOURCES, WORDS, flat, sleep, install, load, copy, writeConfig, upgrade, state, templateTitles, serve, bag, signIn, startDraft, cleanup, q};
