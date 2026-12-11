// Helpers of walk.js (issue report pkp-lib-12129): a stable-3_3_0 default dataset loaded into the
// walk's own dataset fleet as a 3.3 install, the row a 3.3 theme writes for a multilingual option,
// the app's own upgrade tool, and reads of plugin_settings. Requiring this file runs nothing.
// fleet33, load33, version and upgrade are copied from the pkp-lib-9085 walk's lib.js
// (upgrade-runs-out-of-memory), so this folder stays self-contained.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {spawnSync} = require('child_process');
const D = require('../../../dataset');

/** Dataset fleet n of the app on the line in play, loading the stable-3_3_0 dump. */
function fleet33(appName, n) {
    process.env.PKP_E2E_DATASET_BRANCH = 'stable-3_3_0';
    const f = D.datasetFleet(appName, n);
    if (!fs.existsSync(path.join(f.source, 'database.sql'))) throw new Error(`no 3.3 dataset at ${f.source}: npm run fetch-datasets -- --line stable-3_3_0`);
    if (!fs.existsSync(f.configFile)) throw new Error(`no ${f.configFile}: reset the fleet first (walk.js header)`);
    return f;
}

/**
 * The 3.3 install as the dataset holds it: database.sql loaded into the fleet's database, its files
 * copied into the fleet's files dir (without the usage event log of the day pkp's CI built it, which
 * the 3.4 pre-flight check refuses under another base_url), the fleet's caches emptied. The fleet's
 * config (written by the reset, the dataset's own config.inc.php) is kept.
 */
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
const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;

function version(f) {
    const product = {ojs: 'ojs2', omp: 'omp', ops: 'ops'}[f.name];
    const row = q(f, `SELECT major||'.'||minor||'.'||revision||'.'||build FROM versions WHERE current = 1 AND product_type = 'core' AND product = '${product}'`)[0];
    return row ? row[0] : null;
}

/**
 * The precondition: the plugin_settings row 3.3 writes when a manager saves a multilingual theme
 * option in English and French. 3.3's PKPContextHandler::editTheme() calls ThemePlugin::saveOption(),
 * which takes the type of the locale-keyed array ('object'), json_encodes it (convertToDb) and hands the
 * string to Plugin::updateSetting() -> PluginSettingsDAO::updateSetting(), which json_encodes it once more
 * for the type 'object' (JSON_UNESCAPED_UNICODE both times). 3.3's plugin_settings has no id column.
 */
function insertOption(f, plugin, setting, values) {
    const stored = JSON.stringify(JSON.stringify(values));
    q(f, `INSERT INTO plugin_settings (plugin_name, context_id, setting_name, setting_value, setting_type) VALUES (${lit(plugin)}, 1, ${lit(setting)}, ${lit(stored)}, 'object')`);
    return stored;
}

/** The row as stored and decoded the way main's ThemePlugin::getOptionValues() decodes it. */
function readOption(f, plugin, setting) {
    const rows = q(f, `SELECT setting_value, setting_type FROM plugin_settings WHERE plugin_name = ${lit(plugin)} AND context_id = 1 AND setting_name = ${lit(setting)}`);
    if (!rows.length) return {present: false};
    const [value, type] = rows[0];
    let decoded = null;
    try {
        decoded = JSON.parse(value);
        if (typeof decoded === 'string') decoded = JSON.parse(decoded);
    } catch (e) {
        decoded = `(not JSON: ${e.message})`;
    }
    return {present: true, type, value, keys: decoded && typeof decoded === 'object' ? Object.keys(decoded) : null, decoded};
}

/** Whether a plugin is enabled for the journal (context 1) and has a versions row. */
function pluginState(f, plugin, product) {
    const enabled = q(f, `SELECT setting_value FROM plugin_settings WHERE plugin_name = ${lit(plugin)} AND context_id = 1 AND setting_name = 'enabled'`);
    const versions = q(f, `SELECT major||'.'||minor||'.'||revision||'.'||build FROM versions WHERE product = ${lit(product)} AND current = 1`);
    return {enabled: enabled.length ? enabled[0][0] : null, version: versions.length ? versions[0][0] : null};
}

/**
 * The neighbour read: every plugin_settings row except the ones named, ordered, with a digest, so the
 * same upgrade with the fix in and out can be compared row by row.
 */
function pluginSettingsDigest(f, except = []) {
    const not = except.map(([p, s]) => `NOT (plugin_name = ${lit(p)} AND setting_name = ${lit(s)})`).join(' AND ') || 'TRUE';
    const rows = q(f, `SELECT plugin_name, context_id, setting_name, setting_type, setting_value FROM plugin_settings WHERE ${not} ORDER BY plugin_name, context_id, setting_name`);
    const text = rows.map((r) => r.join('\t')).join('\n');
    return {count: rows.length, sha1: crypto.createHash('sha1').update(text).digest('hex'), rows: rows.map((r) => r.join(' | ').slice(0, 300))};
}

/**
 * Step 1: `php tools/upgrade.php upgrade` with the install's config. Returns the exit code, the time,
 * the PHP fatal line, the success line, the last lines and the version the database holds after.
 */
function upgrade(f, {memoryLimit = '-1', logFile} = {}) {
    const started = Date.now();
    const r = spawnSync('php', ['-d', `memory_limit=${memoryLimit}`, 'tools/upgrade.php', 'upgrade'], {
        cwd: f.root,
        env: {...process.env, PKP_CONFIG_FILE: f.configFile},
        encoding: 'utf8',
        maxBuffer: 256 * 1024 * 1024,
    });
    const out = `${r.stdout || ''}${r.stderr || ''}`;
    if (logFile) fs.writeFileSync(logFile, out);
    const lines = out.split('\n');
    // The upgraded schema is read through the fleet's cache too: empty it as load33 does.
    fs.rmSync(f.cacheDir, {recursive: true, force: true});
    fs.mkdirSync(f.cacheDir, {recursive: true});
    return {
        exit: r.status,
        seconds: Math.round((Date.now() - started) / 1000),
        fatal: lines.find((l) => /Fatal error|Allowed memory size|ERROR:/.test(l)) || null,
        success: lines.find((l) => /Successfully upgraded/.test(l)) || null,
        tail: lines.filter((l) => l.trim()).slice(-3),
        versionAfter: version(f),
    };
}

module.exports = {fleet33, load33, version, insertOption, readOption, pluginState, pluginSettingsDigest, upgrade};
