// Helpers of walk.js (issue report pkp-lib-9479): the stable-3_3_0 default dataset loaded into the
// walk's own dataset fleet as a 3.3 install, a server of the 3.3 code on it, the 3.3 screens the
// Steps use, and the app's own upgrade tool. The loading, serving and upgrading parts are copied from
// ../upgrade-stops-empty-usage-log/lib.js. Requiring this file runs nothing.
const fs = require('fs');
const path = require('path');
const {spawn, spawnSync, execFileSync} = require('child_process');
const D = require('../../../dataset');
const {DB_SERVERS} = require('../../../../../bin/apps.js');
const {idle} = require('../../../probe');

const T = 30_000;
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Set a line of a config file, in the section named. */
function setIni(file, section, key, value) {
    const {patchIni} = require('../../../ini.js');
    fs.writeFileSync(file, patchIni(fs.readFileSync(file, 'utf8'), {[section]: {[key]: value}}));
}

/** Dataset fleet n of the app on the line in play, holding the stable-3_3_0 dataset; `dbms` (mariadb or mysql) puts its database there. */
function fleet33(appName, n, dbms) {
    process.env.PKP_E2E_DATASET_BRANCH = 'stable-3_3_0';
    const f = D.datasetFleet(appName, n);
    if (!fs.existsSync(path.join(f.source, 'database.sql'))) throw new Error(`no 3.3 dataset at ${f.source}: npm run fetch-datasets -- --line stable-3_3_0`);
    if (!fs.existsSync(f.configFile)) throw new Error(`no ${f.configFile}: reset the fleet first (walk.js header)`);
    if (dbms) {
        f.dbms = dbms;
        f.my = {port: DB_SERVERS[dbms].port, db: `${f.db}_lt29k`};
        const config = f.configFile.replace(/\.inc\.php$/, `.${dbms}.inc.php`);
        fs.copyFileSync(f.configFile, config);
        f.configFile = config;
        for (const [k, v] of Object.entries({driver: 'mysqli', host: '127.0.0.1', port: String(f.my.port), username: 'root', password: 'root', name: f.my.db})) setIni(config, 'database', k, v);
    }
    return f;
}

/** Rows of a statement on the install's database. */
function q(f, sql) {
    if (!f.dbms) return D.query(f, sql);
    const code = '$c = mysqli_connect("127.0.0.1", "root", "root", $argv[2], (int) $argv[1]); mysqli_set_charset($c, "utf8");'
        + '$r = mysqli_query($c, stream_get_contents(STDIN)); if ($r instanceof mysqli_result) while ($w = mysqli_fetch_row($r)) echo implode("\\t", array_map(fn($v) => $v ?? "", $w)), "\\n";';
    const out = execFileSync('php', ['-r', code, String(f.my.port), f.my.db], {input: sql, encoding: 'utf8'});
    return out.split('\n').filter(Boolean).map((r) => r.split('\t'));
}

/** pkp/datasets' own MySQL dump of the same dataset, loaded into a database of this walk's. */
function loadMy(f) {
    const dump = execFileSync('git', ['-C', D.DATASETS_DIR, 'show', `HEAD:${f.name}/stable-3_3_0/mysql/database.sql`], {maxBuffer: 256 * 1024 * 1024});
    const code = '$c = mysqli_connect("127.0.0.1", "root", "root", null, (int) $argv[1]); mysqli_query($c, "DROP DATABASE IF EXISTS `$argv[2]`");'
        + 'mysqli_query($c, "CREATE DATABASE `$argv[2]` DEFAULT CHARACTER SET utf8"); mysqli_select_db($c, $argv[2]);'
        + 'mysqli_multi_query($c, stream_get_contents(STDIN)); do { if ($r = mysqli_store_result($c)) mysqli_free_result($r); } while (mysqli_more_results($c) && mysqli_next_result($c)); echo mysqli_error($c);';
    return execFileSync('php', ['-r', code, String(f.my.port), f.my.db], {input: dump, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});
}

/** Drop the walk's MariaDB or MySQL database and its config. */
function dropMy(f) {
    execFileSync('php', ['-r', 'mysqli_query(mysqli_connect("127.0.0.1", "root", "root", null, (int) $argv[1]), "DROP DATABASE IF EXISTS `$argv[2]`");', String(f.my.port), f.my.db]);
    fs.rmSync(f.configFile, {force: true});
}

/** The 3.3 install as the dataset holds it, without its build day's usage event log. */
function load33(f) {
    if (f.dbms) loadMy(f);
    else D.loadDump(f, D.campaignCredentials(f));
    fs.rmSync(f.filesDir, {recursive: true, force: true});
    fs.cpSync(path.join(f.source, 'files'), f.filesDir, {recursive: true});
    dropLogs(f);
    clearCache(f);
    return version(f);
}

function clearCache(f) {
    fs.rmSync(f.cacheDir, {recursive: true, force: true});
    fs.mkdirSync(f.cacheDir, {recursive: true});
}

/** The usage event logs, which the 3.4 pre-flight check refuses when another address wrote them. */
const dropLogs = (f) => D.dropStaleUsageLogs(f);

function version(f) {
    const product = {ojs: 'ojs2', omp: 'omp', ops: 'ops'}[f.name];
    const row = q(f, `SELECT major, minor, revision, build FROM versions WHERE current = 1 AND product_type = 'core' AND product = '${product}'`)[0];
    return row ? row.join('.') : null;
}

function php(f, args, logFile) {
    const started = Date.now();
    const r = spawnSync('php', args, {cwd: f.root, env: {...process.env, PKP_CONFIG_FILE: f.configFile}, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024});
    const out = `${r.stdout || ''}${r.stderr || ''}`;
    if (logFile) fs.writeFileSync(logFile, `--- stdout\n${r.stdout || ''}\n--- stderr\n${r.stderr || ''}`);
    return {exit: r.status, seconds: Math.round((Date.now() - started) / 1000), out};
}

/** `php tools/upgrade.php upgrade` with the install's config: exit code, last migration, messages, version after. */
function upgrade(f, logFile) {
    dropLogs(f);
    const r = php(f, ['tools/upgrade.php', 'upgrade'], logFile);
    const lines = r.out.split('\n').filter((l) => l.trim());
    const migrations = lines.filter((l) => /\[migration: /.test(l));
    return {
        exit: r.exit,
        seconds: r.seconds,
        migrations: migrations.length,
        lastMigration: (migrations[migrations.length - 1] || '').replace(/^.*\[migration: /, '').replace(/\]$/, ''),
        success: lines.find((l) => /Successfully upgraded/.test(l)) || null,
        messages: lines.filter((l) => /ERROR|Error|Warning|pre-flight|revert|downgrade|does not exist/.test(l)).slice(0, 20),
        versionAfter: version(f),
    };
}

/** The install served by the 3.3 code (PHP 8.2) on a port of its own, `base_url` set to that port. */
async function serve33(f, dir) {
    const port = f.basePort + 97; // clear of the dataset fleets, the workers and the config variants
    const root = path.join(D.DATASETS_DIR, '..', 'stable-3_3_0', f.name);
    // The 3.3 code keeps the plugin settings it read in files of the checkout, whatever install it serves.
    const cached = path.join(root, 'cache');
    for (const name of fs.readdirSync(cached)) if (/^fc-pluginSettings-/.test(name)) fs.rmSync(path.join(cached, name), {force: true});
    const config = path.join(dir, `config33-${f.name}.inc.php`);
    fs.copyFileSync(f.configFile, config);
    const url = `http://127.0.0.1:${port}`;
    setIni(config, 'general', 'base_url', `"${url}"`);
    setIni(config, 'general', 'allowed_hosts', "''");
    const log = fs.openSync(path.join(dir, `server33-${f.name}.log`), 'w');
    const child = spawn('/usr/bin/php8.2', ['-S', `127.0.0.1:${port}`, '-t', root], {cwd: root, env: {...process.env, PKP_CONFIG_FILE: config}, stdio: ['ignore', log, log]});
    await new Promise((r) => setTimeout(r, 1500));
    return {url, stop: () => child.kill()};
}

/** Sign in on the 3.3 server. */
async function signIn33(page, url, username) {
    await page.goto(`${url}/index.php/publicknowledge/login`);
    await page.locator('input#username').fill(username);
    await page.locator('input#password').fill(username + username);
    await page.locator('form#login button[type="submit"], form#login button').first().click();
    await page.waitForURL(/submissions|dashboard/, {timeout: T});
    await idle(page);
}

const doiRow = (page) => page.locator('tr[id$="category-pubIds-row-doipubidplugin"]');
const pluginsUrl = (url) => `${url}/index.php/publicknowledge/management/settings/website`;

/** Settings > Website > "Plugins": tick "DOI" unless it is ticked. */
async function enableDoiPlugin(page, url) {
    await openPlugins(page, url);
    const box = doiRow(page).locator('input[type="checkbox"]');
    if (!(await box.isChecked())) {
        await box.click();
        await idle(page);
        await page.waitForTimeout(1000);
    }
    return doiRow(page).locator('input[type="checkbox"]').isChecked();
}

async function openPlugins(page, url) {
    await page.goto('about:blank');
    await page.goto(`${pluginsUrl(url)}#plugins`);
    await doiRow(page).waitFor({timeout: T});
    await idle(page);
}

/** The "DOI" row's "Settings" window. */
async function openDoiSettings(page, url) {
    await openPlugins(page, url);
    await doiRow(page).locator('a.show_extras').click();
    await page.locator('a[id*="doipubidplugin-settings-button"]').click();
    const form = page.locator('form#doiSettingsForm');
    await form.waitFor({timeout: T});
    await idle(page);
    return form;
}

/** The kinds that get a DOI ({Issue, Publication, Representation}: true or false), prefix 10.1234, the default pattern, "Save". */
async function saveDoiSettings(page, url, kinds) {
    const form = await openDoiSettings(page, url);
    for (const [kind, on] of Object.entries(kinds)) await form.locator(`#enable${kind}Doi`).setChecked(on);
    await form.locator('input[name="doiPrefix"]').fill('10.1234');
    await form.locator('#doiSuffixDefault').check();
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    await form.waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
}

/** "Assign DOIs" or "Reassign DOIs" in that window, its question answered; returns the question's text. */
async function doiSettingsAction(page, url, name) {
    const form = await openDoiSettings(page, url);
    await form.getByRole('link', {name, exact: true}).click();
    const dialog = page.locator('.pkp_modal_confirmation');
    await dialog.waitFor({timeout: T});
    const text = flat(await dialog.innerText());
    const [r] = await Promise.all([
        page.waitForResponse((x) => /verb=(clear|assign)PubIds/.test(x.url()), {timeout: T}),
        dialog.locator('.ok').click(),
    ]);
    await idle(page);
    return {question: text, status: r.status(), answer: flat(await r.text(), 200)};
}

/** Tools > "DataCite Export/Registration Plugin" > tab "Articles", "Galleys" or "Issues": tick the first item, "Mark registered". */
async function markRegistered(page, url, kind) {
    const tab = {Articles: 'exportSubmissions', Issues: 'exportIssues', Galleys: 'exportRepresentations'}[kind];
    const address = `${url}/index.php/publicknowledge/management/importexport/plugin/DataciteExportPlugin`;
    await page.goto('about:blank');
    await page.goto(address);
    const open = async () => {
        await page.getByRole('link', {name: kind, exact: true}).and(page.locator(`a[href="#${tab}-tab"]`)).click();
        const box = page.locator(`#${tab}-tab table tbody input[type="checkbox"]`);
        await box.first().waitFor({timeout: T});
        await idle(page);
        return box;
    };
    const rows = async () => (await page.locator(`#${tab}-tab table tbody tr`).allInnerTexts()).map((x) => flat(x, 200));
    const box = await open();
    const before = await rows();
    await box.first().check();
    await Promise.all([
        page.waitForNavigation({timeout: T}),
        page.locator(`#${tab}-tab`).getByRole('button', {name: 'Mark registered', exact: true}).click(),
    ]);
    await idle(page);
    await page.goto('about:blank');
    await page.goto(address);
    await open();
    return {before, after: await rows()};
}

/** The DOIs and DataCite or Crossref statuses the 3.3 install holds. */
function stored33(f) {
    const out = {};
    for (const [t, id] of [['submission_settings', 'submission_id'], ['publication_settings', 'publication_id'], ['publication_galley_settings', 'galley_id'], ['issue_settings', 'issue_id']]) {
        const rows = q(f, `SELECT ${id}, setting_name, setting_value FROM ${t} WHERE setting_name = 'pub-id::doi' OR setting_name LIKE 'datacite::%' OR setting_name LIKE 'crossref::%' ORDER BY 1, 2`);
        if (rows.length) out[t] = rows.map((r) => r.join(' '));
    }
    return out;
}

/** What the upgrade made of them: every DOI with its status, its settings and the items that hold it. */
function stored34(f) {
    const has = f.dbms ? q(f, "SHOW TABLES LIKE 'doi_settings'").length : q(f, "SELECT 1 FROM information_schema.tables WHERE table_name = 'doi_settings'").length;
    if (!has) return 'no doi_settings table';
    return {
        dois: q(f, 'SELECT doi, status FROM dois ORDER BY doi').map((r) => r.join(' ')),
        settings: q(f, 'SELECT d.doi, s.setting_name, s.setting_value FROM doi_settings s JOIN dois d ON d.doi_id = s.doi_id ORDER BY 1, 2').map((r) => r.join(' ')),
        left: q(f, "SELECT 'submission', setting_name, setting_value FROM submission_settings WHERE setting_name LIKE 'datacite::%' OR setting_name LIKE 'crossref::%' UNION ALL SELECT 'issue', setting_name, setting_value FROM issue_settings WHERE setting_name LIKE 'datacite::%' OR setting_name LIKE 'crossref::%'").map((r) => r.join(' ')),
    };
}

/** One setting as 3.3 stores it on an item: kind is submission, publication, galley or issue. */
function put33(f, kind, id, name, value) {
    const [t, col] = {submission: ['submission_settings', 'submission_id'], publication: ['publication_settings', 'publication_id'], galley: ['publication_galley_settings', 'galley_id'], issue: ['issue_settings', 'issue_id']}[kind];
    const type = kind === 'issue' ? [', setting_type', ", 'string'"] : ['', ''];
    q(f, `INSERT INTO ${t} (${col}, locale, setting_name, setting_value${type[0]}) VALUES (${id}, '', '${name}', '${value}'${type[1]})`);
}

module.exports = {signIn33, enableDoiPlugin, saveDoiSettings, doiSettingsAction, markRegistered, stored33, stored34, put33, T, flat, setIni, fleet33, q, load33, dropMy, dropLogs, clearCache, version, php, upgrade, serve33};
