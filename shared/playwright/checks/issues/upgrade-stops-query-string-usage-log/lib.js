// Helpers of walk.js (issue report pkp-lib-10245, the query-string addresses): the stable-3_3_0 default dataset loaded into the
// walk's own dataset fleet as a 3.3 install, its usage event logs, the app's own upgrade tool, and a
// server of the 3.3 code on the same install. Requiring this file runs nothing.
const fs = require('fs');
const path = require('path');
const {spawn, spawnSync} = require('child_process');
const D = require('../../../dataset');

/** Dataset fleet n of the app on the line in play, loading the stable-3_3_0 dump. */
function fleet33(appName, n) {
    process.env.PKP_E2E_DATASET_BRANCH = 'stable-3_3_0';
    const f = D.datasetFleet(appName, n);
    if (!fs.existsSync(path.join(f.source, 'database.sql'))) throw new Error(`no 3.3 dataset at ${f.source}: npm run fetch-datasets -- --line stable-3_3_0`);
    if (!fs.existsSync(f.configFile)) throw new Error(`no ${f.configFile}: reset the fleet first (walk.js header)`);
    return f;
}

/** The 3.3 install as the dataset holds it, without its build day's usage event log; the fleet's config is kept. */
function load33(f) {
    D.loadDump(f, D.campaignCredentials(f));
    fs.rmSync(f.filesDir, {recursive: true, force: true});
    fs.cpSync(path.join(f.source, 'files'), f.filesDir, {recursive: true});
    D.dropStaleUsageLogs(f);
    fs.rmSync(f.cacheDir, {recursive: true, force: true});
    fs.mkdirSync(f.cacheDir, {recursive: true});
    return version(f);
}

const q = (f, sql) => D.query(f, sql);

function version(f) {
    const product = {ojs: 'ojs2', omp: 'omp', ops: 'ops'}[f.name];
    const row = q(f, `SELECT major||'.'||minor||'.'||revision||'.'||build FROM versions WHERE current = 1 AND product_type = 'core' AND product = '${product}'`)[0];
    return row ? row[0] : null;
}

const logDir = (f) => path.join(f.filesDir, 'usageStats', 'usageEventLogs');

/** The usage event log's name for today (0) or yesterday (1), in the config's time zone (UTC), as the migration's date('Ymd') reads it. */
function logName(daysAgo = 0) {
    return `usage_events_${new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10).replace(/-/g, '')}.log`;
}

/** Every file of usageEventLogs with its size and, when small, its text. */
function logs(f) {
    if (!fs.existsSync(logDir(f))) return null;
    return Object.fromEntries(
        fs.readdirSync(logDir(f)).sort().map((name) => {
            const text = fs.readFileSync(path.join(logDir(f), name), 'utf8');
            return [name, {bytes: Buffer.byteLength(text), lines: text.split('\n').filter(Boolean).slice(0, 5)}];
        }),
    );
}

function touchLog(f, daysAgo = 0) {
    fs.mkdirSync(logDir(f), {recursive: true});
    fs.writeFileSync(path.join(logDir(f), logName(daysAgo)), '');
}

/** Log lines in the shape 3.3 writes them (UsageStatsPlugin::_writeUsageEventInLogFile()). */
function writeLog(f, daysAgo, urls) {
    fs.mkdirSync(logDir(f), {recursive: true});
    const day = new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);
    const ua = 'Mozilla/5.0 (X11; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0';
    const lines = urls.map((u, i) => `192.0.2.${i + 1} - - "${day} 00:0${i}:00" ${f.baseURL}/index.php/${u} 200 "${ua}"\n`);
    fs.writeFileSync(path.join(logDir(f), logName(daysAgo)), lines.join(''));
}

function php(f, args, logFile) {
    const started = Date.now();
    const r = spawnSync('php', args, {cwd: f.root, env: {...process.env, PKP_CONFIG_FILE: f.configFile}, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024});
    const out = `${r.stdout || ''}${r.stderr || ''}`;
    if (logFile) fs.writeFileSync(logFile, `--- stdout\n${r.stdout || ''}\n--- stderr\n${r.stderr || ''}`);
    return {exit: r.status, seconds: Math.round((Date.now() - started) / 1000), out, stderr: (r.stderr || '').trim().split('\n').filter(Boolean).slice(0, 12)};
}

/** `php tools/upgrade.php upgrade` with the install's config: exit code, last migration, messages, version after. */
function upgrade(f, logFile) {
    const r = php(f, ['tools/upgrade.php', 'upgrade'], logFile);
    const lines = r.out.split('\n').filter((l) => l.trim());
    const migrations = lines.filter((l) => /\[migration: /.test(l));
    return {
        exit: r.exit,
        seconds: r.seconds,
        migrations: migrations.length,
        lastMigration: (migrations[migrations.length - 1] || '').replace(/^.*\[migration: /, '').replace(/\]$/, ''),
        success: lines.find((l) => /Successfully upgraded/.test(l)) || null,
        messages: lines.filter((l) => /ERROR|Error|error|Warning|pre-flight|Fallback|usage stats log|revert|downgrade|not match|does not exist|No matching/.test(l)).slice(0, 15),
        stderr: r.stderr,
        versionAfter: version(f),
        logsAfter: logs(f),
    };
}

/** Set a [general] line of the fleet's own config (the reset writes the file anew). */
function setGeneral(file, key, value) {
    let text = fs.readFileSync(file, 'utf8');
    const re = new RegExp(`^${key.replace(/[[\]]/g, '\\$&')}\\s*=.*$`, 'm');
    text = re.test(text) ? text.replace(re, `${key} = ${value}`) : text.replace(/^\[general\]\s*$/m, `[general]\n${key} = ${value}`);
    fs.writeFileSync(file, text);
}

/** The install served by the 3.3 code (PHP 8.2) on a port of its own; base_url stays the install's, which is what 3.3 logs. */
async function serve33(f, dir, {general = {}} = {}) {
    const port = f.basePort + 98; // clear of the dataset fleets, the workers and the config variants
    const root = path.join(D.DATASETS_DIR, '..', 'stable-3_3_0', f.name);
    const config = path.join(dir, `config33-${f.name}.inc.php`);
    fs.copyFileSync(f.configFile, config);
    setGeneral(config, 'allowed_hosts', "''");
    for (const [key, value] of Object.entries(general)) setGeneral(config, key, value);
    const log = fs.openSync(path.join(dir, `server33-${f.name}.log`), 'w');
    const child = spawn('/usr/bin/php8.2', ['-S', `127.0.0.1:${port}`, '-t', root], {cwd: root, env: {...process.env, PKP_CONFIG_FILE: config}, stdio: ['ignore', log, log]});
    await new Promise((r) => setTimeout(r, 1500));
    return {url: `http://127.0.0.1:${port}`, stop: () => child.kill()};
}

module.exports = {fleet33, load33, q, version, logDir, logName, logs, touchLog, writeLog, php, upgrade, setGeneral, serve33};
