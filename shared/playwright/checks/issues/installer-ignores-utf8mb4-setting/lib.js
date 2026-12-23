// Helpers for the pkp-lib#11563 walk (docs/issues/pkp-lib-11563-installer-ignores-utf8mb4-setting.md).
// Requiring this file runs nothing.
//
// The steps start before the install, so the walk makes an install of its own beside the campaign's
// fleets: a config file copied from config.TEMPLATE.inc.php, an empty database, a files folder, a
// public folder and one `php -S` server, all named lt23f, all removed again by cleanUp().
const fs = require('fs');
const net = require('net');
const path = require('path');
const {spawn, spawnSync, execFileSync} = require('child_process');
const {resolveLine, DB_SERVERS, DB_USER, REPO_ROOT} = require('../../../../../bin/apps.js');
const {patchIni} = require('../../../ini.js');
const {resolveProbeApp, outFile} = require('../../../probe');

const PORT_OFFSET = 80; // free: workers +0…19, probe +50, dataset fleets +61…69, variants +90, +91
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** What a person types in the install form's database part, per database. */
function databaseFor() {
    const line = resolveLine();
    if (line && line.db) {
        // The form has no port box, and the servers listen on 3308 and 3309: forward() serves each
        // on the default port 3306 of a loopback address of its own.
        return {kind: line.db, driver: line.db === 'mariadb' ? 'mariadb' : 'mysqli', host: line.db === 'mariadb' ? '127.0.0.3' : '127.0.0.2',
            username: DB_USER, password: DB_USER, serverPort: DB_SERVERS[line.db].port};
    }
    return {kind: 'pgsql', driver: 'postgres9', host: '127.0.0.1'};
}

/** Listen on <host>:3306 and pass everything to 127.0.0.1:<port>. */
function forward(host, port) {
    const server = net.createServer((client) => {
        const upstream = net.connect(port, '127.0.0.1');
        client.pipe(upstream).pipe(client);
        client.on('error', () => upstream.destroy());
        upstream.on('error', () => client.destroy());
    });
    return new Promise((resolve, reject) => server.once('error', reject).listen(3306, host, () => resolve(server)));
}

/** The [database] or [i18n] line of a key as it stands in the config file, comments included. */
function configLine(file, key) {
    const hit = fs.readFileSync(file, 'utf8').split('\n').filter((l) => new RegExp(`^(;\\s*)?${key}\\s*=`).test(l));
    return hit.join(' | ') || null;
}

/** Edit the config as a person does: set keys in place (a commented one is uncommented). */
function editConfig(file, patches) {
    fs.writeFileSync(file, patchIni(fs.readFileSync(file, 'utf8'), patches));
}

function rootSql(db, statement, name) {
    return execFileSync('node', [path.join(REPO_ROOT, 'bin', 'db-server.js'), 'sql', db.kind, statement, ...(name ? [name] : [])], {encoding: 'utf8'});
}

/**
 * An app with an empty database and an unedited config, its server up. `template` is
 * 'today' (the committed config.TEMPLATE.inc.php) or 'code' (the file as it stands in the
 * checkout, so with the fix's new template while a fix is applied).
 */
async function newInstall(name, {template}) {
    const app = resolveProbeApp(name);
    const db = databaseFor();
    const root = app.root;
    const port = app.basePort + PORT_OFFSET;
    const dbName = `${app.db}_lt23f`;
    const inst = {
        ...app, port, baseURL: `http://127.0.0.1:${port}`, db: dbName, database: db, keySource: 'none (a new install)', variantServers: {},
        url: (p) => `http://127.0.0.1:${port}${p}`,
        configFile: path.join(root, 'config.test.lt23f.inc.php'),
        filesDir: path.join(path.dirname(root), 'files', `${name}-test-lt23f`),
        publicDir: path.join(root, 'public-lt23f'),
        cacheDir: path.join(root, 'cache', 'opcache-lt23f'),
        serverLogFile: outFile('server.log'),
    };
    cleanFiles(inst);
    fs.mkdirSync(inst.filesDir, {recursive: true});
    fs.mkdirSync(inst.publicDir, {recursive: true});
    fs.mkdirSync(inst.cacheDir, {recursive: true});
    if (db.kind === 'pgsql') {
        const own = fs.readFileSync(app.configFile, 'utf8');
        db.username = own.match(/^username = (\S+)/m)[1];
        db.password = own.match(/^password = (\S+)/m)[1];
        execFileSync('dropdb', ['--force', '--if-exists', dbName]);
        execFileSync('createdb', [dbName]);
    } else {
        rootSql(db, `DROP DATABASE IF EXISTS \`${dbName}\``);
        rootSql(db, `CREATE DATABASE \`${dbName}\` DEFAULT CHARACTER SET utf8mb4`);
    }
    const text = template === 'today'
        ? execFileSync('git', ['-C', root, 'show', 'HEAD:config.TEMPLATE.inc.php'], {encoding: 'utf8'})
        : fs.readFileSync(path.join(root, 'config.TEMPLATE.inc.php'), 'utf8');
    // Only what keeps this install apart from the others on the machine; nothing about the database.
    fs.writeFileSync(inst.configFile, patchIni(text, {
        general: {enable_minified: 'On'},
        files: {public_files_dir: 'public-lt23f'},
        cache: {path: inst.cacheDir},
        proxy: {http_proxy: '"http://127.0.0.1:9"', https_proxy: '"http://127.0.0.1:9"'},
    }));
    if (fs.existsSync(inst.serverLogFile)) fs.rmSync(inst.serverLogFile);
    const log = fs.openSync(inst.serverLogFile, 'a');
    inst.server = spawn('php', ['-d', 'max_execution_time=300', '-S', `127.0.0.1:${port}`, '-t', root], {
        cwd: root, env: {...process.env, PKP_CONFIG_FILE: inst.configFile, TEST_API_KEY: ''}, stdio: ['ignore', log, log]});
    inst.forwarder = db.kind === 'pgsql' ? null : await forward(db.host, db.serverPort);
    for (let i = 0; ; i++) {
        const up = await fetch(`${inst.baseURL}/README.md`).then((r) => r.status, () => null);
        if (up === 200) break;
        if (i > 40) throw new Error(`no server on ${inst.baseURL}`);
        await sleep(250);
    }
    return inst;
}

function cleanFiles(inst) {
    for (const p of [inst.configFile, inst.filesDir, inst.publicDir, inst.cacheDir]) fs.rmSync(p, {recursive: true, force: true});
}

async function cleanUp(inst) {
    inst.server.kill();
    if (inst.forwarder) inst.forwarder.close();
    await sleep(500);
    cleanFiles(inst);
    if (inst.database.kind === 'pgsql') spawnSync('dropdb', ['--force', '--if-exists', inst.db]);
    else rootSql(inst.database, `DROP DATABASE IF EXISTS \`${inst.db}\``);
}

/** Fill in the install page and press its button; returns the page's heading and text. */
async function fillInstallForm(page, inst) {
    const form = page.locator('form#installForm');
    await form.locator('[name="adminUsername"]').fill('admin');
    await form.locator('[name="adminPassword"]').fill('adminadmin');
    await form.locator('[name="adminPassword2"]').fill('adminadmin');
    await form.locator('[name="adminEmail"]').fill('admin@mail.test');
    await form.locator('[name="filesDir"]').fill(inst.filesDir);
    await form.locator('select[name="databaseDriver"]').selectOption(inst.database.driver);
    await form.locator('[name="databaseHost"]').fill(inst.database.host);
    await form.locator('[name="databaseUsername"]').fill(inst.database.username);
    await form.locator('[name="databasePassword"]').fill(inst.database.password);
    await form.locator('[name="databaseName"]').fill(inst.db);
    await form.locator('[name="enableBeacon"]').uncheck();
}

/** How many tables have which collation, and the announcements table's own definition (its last line). */
function tables(inst) {
    if (inst.database.kind === 'pgsql') {
        return {encoding: execFileSync('psql', ['-X', '-tA', '-d', inst.db, '-c', 'SHOW server_encoding'], {encoding: 'utf8'}).trim(),
            tables: execFileSync('psql', ['-X', '-tA', '-d', inst.db, '-c', "SELECT count(*) FROM information_schema.tables WHERE table_schema='public'"], {encoding: 'utf8'}).trim()};
    }
    return {
        byCollation: rootSql(inst.database, `SELECT table_collation, COUNT(*) FROM information_schema.tables WHERE table_schema='${inst.db}' GROUP BY table_collation`).trim(),
        announcements: (rootSql(inst.database, 'SHOW CREATE TABLE announcements', inst.db).match(/ENGINE=[^\n]*/) || [null])[0],
    };
}

/** The way round: every table converted by the database's administrator. Returns the error, or null. */
function convertTables(inst, charset, collation) {
    const names = rootSql(inst.database, `SELECT table_name FROM information_schema.tables WHERE table_schema='${inst.db}'`).trim().split('\n');
    try {
        rootSql(inst.database, `SET FOREIGN_KEY_CHECKS=0; ${names.map((t) => `ALTER TABLE \`${t}\` CONVERT TO CHARACTER SET ${charset} COLLATE ${collation}`).join('; ')}`, inst.db);
        return null;
    } catch (e) {
        return String(e.stderr || e.message).slice(0, 400);
    }
}

/** The server log's error lines and request answers since `from` bytes. */
function serverLines(inst, from = 0) {
    return fs.readFileSync(inst.serverLogFile).subarray(from).toString('utf8').split('\n')
        // Not the Plugin Gallery's lines: the walk's dead [proxy] stops that list on every visit.
        .filter((l) => /error|exception|fatal|SQLSTATE|\[5\d\d\]/i.test(l) && !/plugins\.xml|PluginGalleryDAO|plugin-gallery-grid/.test(l)).map((l) => l.slice(0, 700));
}
const logSize = (inst) => fs.statSync(inst.serverLogFile).size;

module.exports = {newInstall, cleanUp, editConfig, configLine, fillInstallForm, tables, convertTables, serverLines, logSize, sleep};
