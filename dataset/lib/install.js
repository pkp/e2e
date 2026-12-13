/**
 * @file dataset/lib/install.js
 *
 * The scratch install a dataset build runs on, and the dataset it leaves
 * behind in pkp/datasets layout. One build is one install of its own:
 *
 *   - an empty database `<test db>_build` on PostgreSQL (the campaign's
 *     role), MySQL or MariaDB (PKP_E2E_DATABASE; bin/db-server.js starts
 *     those two servers), dropped and created before the build;
 *   - a run directory, .reports/dataset-build/<line>-<app>-<database>/,
 *     with the install's config.inc.php (the app's template; the installer
 *     fills in the rest), its files/ and the server's log;
 *   - a `php -S` on basePort + 70 (PostgreSQL), + 71 (MySQL) or + 72
 *     (MariaDB), which the Playwright config starts and stops;
 *   - its public files in `public-build-<database>/` inside the app root
 *     (relative in the config, since `php -S` serves it).
 *
 * The app is told it lives at http://localhost, the address of every
 * dataset in pkp/datasets: each request carries that Host, so the
 * installer writes it into the config and every link the app stores or
 * mails carries it.
 *
 * After a complete build `publish()` writes <out>/<app>/<branch>/<database>/
 * as pkp's CI publishes a dataset: database.sql, files/, public/,
 * config.inc.php with pkp/datasets' conventions (database and role
 * `<app>-ci`, relative files directories, mail to localhost:1025) and
 * native-export-sample.xml, the Native XML plugin's export of the first
 * issue, monograph or preprint.
 *
 * Environment:
 *   PKP_E2E_DATABASE   pgsql (default), mysql or mariadb
 *   TEST_DB_HOST, TEST_DB_PORT, TEST_DB_USERNAME, TEST_DB_PASSWORD
 *                      the server and a role that may create databases
 *                      (default: the campaign's role on PostgreSQL, the
 *                      db-server.js container's on MySQL and MariaDB)
 *   MAILPIT_URL, TEST_SMTP_PORT   the mail catcher (default: this slot's)
 *   DATASET_OUT        where the dataset is written (default <run dir>/out)
 *   DATASET_KEEP=1     keep the database, files and config after the run
 *   DATASET_RESUME=1   build on what a kept run left (for running a slice
 *                      of the stages with --grep): nothing is dropped
 */
'use strict';
const fs = require('fs');
const path = require('path');
const {execFileSync, spawnSync} = require('child_process');
const {REPO_ROOT, DB_SERVERS, DB_USER, resolveApp, resolveLine, resolveSlot} = require('../../bin/apps.js');
const {patchIni} = require('../../shared/playwright/ini.js');

const PORT_OFFSET = {pgsql: 70, mysql: 71, mariadb: 72}; // harness.md "The fleets", the fleet's port bands
const PUBLIC_URL = 'http://localhost';
const EXPORT = {ojs: 'issue', omp: 'monograph', ops: 'preprint'};

/** The campaign's database role on PostgreSQL: the [database] block of the fleet's config, where there is one. */
function campaignRole(appRoot) {
    const file = path.join(appRoot, 'config.test.inc.php');
    if (!fs.existsSync(file)) return {};
    const block = (fs.readFileSync(file, 'utf8').match(/^\[database\]$([\s\S]*?)^\[/m) || [])[1] || '';
    const value = (key) => ((block.match(new RegExp(`^${key}\\s*=\\s*"?([^"\\n]*)"?\\s*$`, 'm')) || [])[1] || '').trim();
    return {host: value('host'), username: value('username'), password: value('password')};
}

/** What a build of `appName` runs on. Reads only the environment, so the runner and its workers agree. */
function resolveRun(appName) {
    const app = resolveApp(appName);
    const line = resolveLine();
    const slot = resolveSlot();
    const database = process.env.PKP_E2E_DATABASE || 'pgsql';
    if (!PORT_OFFSET[database]) throw new Error(`PKP_E2E_DATABASE="${database}" is not pgsql, mysql or mariadb`);
    const env = process.env;
    const role = database === 'pgsql' ? campaignRole(app.root) : {host: '127.0.0.1', username: DB_USER, password: DB_USER};
    const port = app.basePort + PORT_OFFSET[database];
    const runDir = path.join(REPO_ROOT, '.reports', 'dataset-build', `${app.line}-${app.name}-${database}`);
    const publicRel = `public-build-${database}`;
    fs.mkdirSync(runDir, {recursive: true}); // the server's log goes there from its start
    return {
        app,
        branch: line ? line.branch || line.name : 'main',
        database,
        port,
        baseUrl: `http://127.0.0.1:${port}`,
        publicUrl: PUBLIC_URL,
        runDir,
        filesDir: path.join(runDir, 'files'),
        configFile: path.join(runDir, 'config.inc.php'),
        serverLog: path.join(runDir, 'server.log'),
        builtMarker: path.join(runDir, 'built'),
        publicRel,
        publicDir: path.join(app.root, publicRel),
        outDir: path.resolve(env.DATASET_OUT || path.join(runDir, 'out')),
        mailUrl: env.MAILPIT_URL || slot.mailpitUrl,
        smtpPort: Number(env.TEST_SMTP_PORT || slot.smtpPort),
        keep: env.DATASET_KEEP === '1',
        resume: env.DATASET_RESUME === '1',
        db: {
            name: `${app.db}_build`,
            host: env.TEST_DB_HOST || role.host || '127.0.0.1',
            port: env.TEST_DB_PORT || (database === 'pgsql' ? '' : String(DB_SERVERS[database].port)),
            username: env.TEST_DB_USERNAME || role.username || '',
            password: env.TEST_DB_PASSWORD || role.password || '',
        },
    };
}

/** The environment the Builder installs with (dataset/lib/pkp.js). */
function buildEnv(run) {
    return {
        BASE_URL: run.baseUrl,
        PUBLIC_URL: run.publicUrl,
        MAIL_URL: run.mailUrl,
        DBTYPE: run.database === 'pgsql' ? 'PostgreSQL' : 'MySQLi',
        // The installer's form has no field for the port, so a server on another one is named
        // `host;port=N`, which the driver's connection string takes; publishedConfig() names the host alone.
        DBHOST: run.database !== 'pgsql' && run.db.port && run.db.port !== '3306' ? `${run.db.host};port=${run.db.port}` : run.db.host,
        DBNAME: run.db.name,
        DBUSERNAME: run.db.username,
        DBPASSWORD: run.db.password,
        FILESDIR: run.filesDir,
    };
}

// ---------------------------------------------------------------------------
// The database server's command-line clients
// ---------------------------------------------------------------------------

function pg(run) {
    const {host, port, username, password} = run.db;
    return {
        env: {...process.env, ...(password ? {PGPASSWORD: password} : {})},
        conn: [...(host ? ['-h', host] : []), ...(port ? ['-p', port] : []), ...(username ? ['-U', username] : [])],
    };
}

/**
 * A statement on the MySQL or MariaDB server, through PHP's mysqli, the
 * client the app itself uses: a `mysql` command-line client newer than
 * the server cannot sign in to a `mysql_native_password` role.
 */
function mysqlExec(run, statement) {
    const {host, port, username, password} = run.db;
    const code =
        'mysqli_report(MYSQLI_REPORT_OFF);' +
        '$c = @mysqli_connect($argv[1], $argv[3], $argv[4], null, (int) $argv[2]);' +
        'if (!$c) { fwrite(STDERR, mysqli_connect_error() . "\n"); exit(2); }' +
        'if (!mysqli_multi_query($c, $argv[5])) { fwrite(STDERR, mysqli_error($c) . "\n"); exit(1); }' +
        'while (mysqli_more_results($c) && mysqli_next_result($c)); if (mysqli_errno($c)) { fwrite(STDERR, mysqli_error($c) . "\n"); exit(1); }';
    execFileSync('php', ['-r', code, host, port || '3306', username, password, statement], {stdio: 'inherit'});
}

/**
 * mysqldump as pkp's CI runs it. On a server bin/db-server.js runs, the
 * dump is taken inside its container, with the server's own client; on
 * a server named by TEST_DB_HOST, with the machine's.
 */
function mysqlDump(run, file) {
    const {host, port, username, password} = run.db;
    const args = ['--no-tablespaces', '-u', username, run.db.name];
    const out = fs.openSync(file, 'w');
    try {
        if (process.env.TEST_DB_HOST) {
            execFileSync('mysqldump', ['--protocol=TCP', '-h', host, '-P', port || '3306', ...args], {env: {...process.env, MYSQL_PWD: password}, stdio: ['ignore', out, 'inherit']});
            return;
        }
        const engine = [process.env.PKP_E2E_CONTAINER, 'docker', 'podman'].find((name) => name && spawnSync(name, ['ps', '-q']).status === 0);
        if (!engine) throw new Error('no container engine answers (docker, podman): the dump is taken inside the database server\'s container');
        execFileSync(engine, ['exec', '-e', `MYSQL_PWD=${password}`, DB_SERVERS[run.database].container, 'mysqldump', ...args], {stdio: ['ignore', out, 'inherit']});
    } finally {
        fs.closeSync(out);
    }
}

function createDatabase(run) {
    const name = run.db.name;
    if (!/test/.test(name)) throw new Error(`database "${name}" does not look like a test database`);
    if (run.database === 'pgsql') {
        const {env, conn} = pg(run);
        execFileSync('dropdb', ['--force', '--if-exists', ...conn, name], {env, stdio: 'inherit'});
        execFileSync('createdb', [...conn, name], {env, stdio: 'inherit'});
    } else {
        // As pkp's CI creates it (pkp-github-actions prepare-tests.sh).
        mysqlExec(run, `DROP DATABASE IF EXISTS \`${name}\`; CREATE DATABASE \`${name}\` DEFAULT CHARACTER SET utf8`);
    }
}

function dropDatabase(run) {
    if (run.database === 'pgsql') {
        const {env, conn} = pg(run);
        spawnSync('dropdb', ['--force', '--if-exists', ...conn, run.db.name], {env, stdio: 'inherit'});
    } else {
        mysqlExec(run, `DROP DATABASE IF EXISTS \`${run.db.name}\``);
    }
}

/** database.sql as pkp's CI dumps it (pkp-github-actions dump-database.sh), owned by the dataset's role. */
function dumpDatabase(run, file) {
    const role = `${run.app.name}-ci`;
    if (run.database !== 'pgsql') {
        mysqlDump(run, file);
        // The dump's header names the database it came from; a dataset's is `<app>-ci`.
        const sql = fs.readFileSync(file, 'utf8');
        fs.writeFileSync(file, sql.replace(/^(-- Host: .* Database: ).*$/m, `$1${role}`));
        return;
    }
    const {env, conn} = pg(run);
    execFileSync('pg_dump', [...conn, '--clean', '-f', file, run.db.name], {env, stdio: 'inherit'});
    let sql = fs.readFileSync(file, 'utf8');
    // The role that ran the build owns everything; a dataset's owner is `<app>-ci`.
    sql = sql.replace(/^(ALTER [A-Z ]+ .+ OWNER TO ).+;$/gm, `$1"${role}";`).replace(/^(-- (?:Data for )?Name: .+; Owner: ).+$/gm, `$1${role}`);
    // A pg_dump newer than the server writes a setting the server does not
    // know (pg_dump 17+: transaction_timeout); the dump must load back on
    // the server it came from.
    const serverVersion = Number(execFileSync('psql', ['-X', '-tA', ...conn, '-d', run.db.name, '-c', 'show server_version_num'], {env, encoding: 'utf8'}).trim());
    if (serverVersion < 170000) sql = sql.replace(/^SET transaction_timeout = 0;\n/m, '');
    fs.writeFileSync(file, sql);
}

// ---------------------------------------------------------------------------
// The install
// ---------------------------------------------------------------------------

/** Hide the public-build-* dirs from the checkout's git status (mount.js lists them too). */
function excludePublicDirs(appRoot) {
    const excludeFile = path.join(appRoot, '.git', 'info', 'exclude');
    if (!fs.existsSync(path.dirname(excludeFile))) return;
    const content = fs.existsSync(excludeFile) ? fs.readFileSync(excludeFile, 'utf8') : '';
    if (content.split('\n').includes('/public-build*/')) return;
    fs.writeFileSync(excludeFile, `${content.replace(/\n*$/, '\n')}/public-build*/\n`);
}

/** Before the build: the empty database, the run directory and the config of a not yet installed app. */
function prepare(run) {
    if (run.resume) {
        if (!fs.existsSync(run.configFile)) throw new Error(`DATASET_RESUME=1, but no kept run in ${path.relative(REPO_ROOT, run.runDir)} (DATASET_KEEP=1 keeps one)`);
        fs.rmSync(run.builtMarker, {force: true});
        return;
    }
    // Not the run directory itself: the server, started before this, logs into it.
    for (const stale of [run.filesDir, run.configFile, run.builtMarker]) fs.rmSync(stale, {recursive: true, force: true});
    fs.mkdirSync(run.filesDir, {recursive: true});
    createDatabase(run);
    fs.rmSync(run.publicDir, {recursive: true, force: true});
    fs.mkdirSync(run.publicDir, {recursive: true});
    // The checkout's own public/ files (an empty index.html), as a fresh install has them.
    const shipped = path.join(run.app.root, 'public', 'index.html');
    if (fs.existsSync(shipped)) fs.copyFileSync(shipped, path.join(run.publicDir, 'index.html'));
    excludePublicDirs(run.app.root);
    const template = fs.readFileSync(path.join(run.app.root, 'config.TEMPLATE.inc.php'), 'utf8');
    fs.writeFileSync(
        run.configFile,
        `; Generated by dataset/lib/install.js from config.TEMPLATE.inc.php for one dataset build — do not edit.\n` +
            patchIni(template, {
                general: {installed: 'Off'},
                files: {public_files_dir: run.publicRel},
                email: {default: 'smtp', smtp: 'On', smtp_server: '127.0.0.1', smtp_port: String(run.smtpPort)},
                // As pkp's CI sets it (change-configuration.sh): no log files among the dataset's files.
                logs: {log_channel: 'errorlog'},
            }),
    );
}

/** The install's config as a dataset carries it: pkp/datasets' conventions in place of this machine's. */
function publishedConfig(run) {
    const role = `${run.app.name}-ci`;
    const text = fs
        .readFileSync(run.configFile, 'utf8')
        .replace(/^; Generated by dataset\/lib\/install\.js.*\n/, '');
    return patchIni(text, {
        database: {host: '"127.0.0.1"', username: role, password: role, name: role},
        files: {files_dir: 'files', public_files_dir: 'public'},
        email: {smtp_server: 'localhost', smtp_port: '1025'},
    });
}

/** The dataset in pkp/datasets layout, as pkp's CI writes it (upload-to-datasets-repository.sh). */
function publish(run) {
    const target = path.join(run.outDir, run.app.name, run.branch, run.database);
    fs.rmSync(target, {recursive: true, force: true});
    fs.mkdirSync(target, {recursive: true});
    dumpDatabase(run, path.join(target, 'database.sql'));
    fs.cpSync(run.filesDir, path.join(target, 'files'), {recursive: true});
    fs.rmSync(path.join(target, 'files', 'usageStats', 'IPGeoDB.mmdb'), {force: true});
    fs.cpSync(run.publicDir, path.join(target, 'public'), {recursive: true});
    fs.rmSync(path.join(target, 'public', '.gitignore'), {force: true});
    fs.writeFileSync(path.join(target, 'config.inc.php'), publishedConfig(run));
    execFileSync(
        'php',
        ['tools/importExport.php', 'NativeImportExportPlugin', 'export', path.join(target, 'native-export-sample.xml'), 'publicknowledge', EXPORT[run.app.name], '1'],
        {cwd: run.app.root, env: {...process.env, PKP_CONFIG_FILE: run.configFile}, stdio: ['ignore', 'ignore', 'inherit']},
    );
    return target;
}

/** After the run: the dataset when the build completed, then the install goes unless it is kept. */
function finish(run) {
    const rel = (p) => path.relative(REPO_ROOT, p) || p;
    if (fs.existsSync(run.builtMarker)) {
        console.log(`dataset: written to ${rel(publish(run))}`);
    } else {
        console.log(`dataset: the build did not complete, nothing written (server log ${rel(run.serverLog)})`);
    }
    if (run.keep) {
        console.log(
            `dataset: kept database ${run.db.name}, ${rel(run.publicDir)} and ${rel(run.runDir)}; serve it with\n` +
                `  PKP_CONFIG_FILE=${run.configFile} php -S 127.0.0.1:${run.port} -t ${run.app.root}\n` +
                `and ask for it as ${run.publicUrl} (curl -H 'Host: localhost' ${run.baseUrl}/)`,
        );
        return;
    }
    dropDatabase(run);
    fs.rmSync(run.publicDir, {recursive: true, force: true});
    fs.rmSync(run.filesDir, {recursive: true, force: true});
}

module.exports = {resolveRun, buildEnv, prepare, finish, publish};
