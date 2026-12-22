#!/usr/bin/env node
/**
 * @file bin/solo-pass.js
 *
 * The solo pass of a suite, several tests at a time, each on an install of
 * its own:
 *
 *   node bin/solo-pass.js <ojs|omp|ops> [--installs 4] [--shard n/N] [--config <file>] [playwright args…]
 *
 * An `@solo` test runs alone because it changes or reads what the whole
 * install shares: the site's settings, the job queue, the languages, the
 * plugins. It needs its own install, not the machine: at one test at a time
 * the pass was 18% of a CI job's Playwright time for 5% of the work, three
 * of four workers idle (OJS, 2026-12-22). Here the fleet's install, as the
 * setup project left it, is copied `--installs` times, whole: the app
 * folder (with its `cache/`, `public/` and `plugins/`), the database, the
 * files dir, a Mailpit and a port range. Each copy runs a share of the
 * project as an ordinary one-worker `playwright test`, so inside a copy
 * nothing differs from the pass it replaces: one test at a time, nothing
 * beside it. The copies share only the machine's cores.
 *
 * `--shard n/N` is the CI job's share: copy i of job n runs share
 * n + N*(i-1) of N*installs, so timed-shards.js, which hands the longest
 * tests to the first shares, spreads them over the jobs.
 *
 * Run it on a fresh install with no server up (a database in use cannot be
 * copied): CI does, right after the reset and setup before the serial pass
 * for `--prepare`, then the pass itself later:
 *
 *   node bin/solo-pass.js ojs --prepare     copy only; the copies wait
 *   node bin/solo-pass.js ojs …             run (copies first when not prepared)
 *
 * PostgreSQL only: the database is copied with CREATE DATABASE … TEMPLATE.
 */
const {execFileSync, spawn, spawnSync} = require('child_process');
const fs = require('fs');
const path = require('path');
const {APPS, REPO_ROOT, resolveApp} = require('./apps.js');
const {loadEnv} = require('../shared/playwright/support/env.js');
const {patchIni} = require('../shared/playwright/ini.js');

const [appName, ...argv] = process.argv.slice(2);
if (!appName || !APPS[appName]) {
    console.error('usage: node bin/solo-pass.js <ojs|omp|ops> [--installs n] [--shard n/N] [--config file] [--prepare] [playwright args…]');
    process.exit(1);
}
const opts = {installs: process.env.PKP_E2E_SOLO_INSTALLS || '4', config: `configs/${appName}.config.js`};
const rest = [];
for (let i = 0; i < argv.length; i++) {
    const m = argv[i].match(/^--(installs|shard|config|output)(?:=(.*))?$/);
    if (m) opts[m[1]] = m[2] ?? argv[++i];
    else if (argv[i] === '--prepare') opts.prepare = true;
    else rest.push(argv[i]);
}
const app = resolveApp(appName);
loadEnv(app.root);
const installs = Number(opts.installs);
const [shard, shards] = (opts.shard || '1/1').split('/').map(Number);
const outRoot = opts.output || path.join(app.suiteDir, 'test-results', 'solo');

const configFile = process.env.PKP_CONFIG_FILE || path.join(app.root, 'config.test.inc.php');
const configText = fs.readFileSync(configFile, 'utf8');
const ini = (key) => (configText.match(new RegExp(`^${key}\\s*=\\s*"?([^"\\n]*?)"?\\s*$`, 'm')) || [])[1];
if (!/^postgres/.test(ini('driver'))) {
    console.error(`solo-pass: ${ini('driver')} cannot copy a database; run --project=${appName}-solo --no-deps instead`);
    process.exit(1);
}

/** Copy i's folder, database, files dir and ports; all outside the app checkout. */
function copyOf(i) {
    const work = process.env.PKP_E2E_SOLO_DIR || path.join(path.dirname(app.root), 'solo-installs');
    const base = 20000 + APPS[appName].basePort + i * 100;
    return {
        i,
        root: path.join(work, `${appName}-${i}`),
        files: path.join(work, `files-${appName}-test-${i}`),
        db: `${ini('name')}_solo${i}`,
        base,
        mailHttp: base + 95,
        mailSmtp: base + 96,
    };
}

function psql(sql) {
    execFileSync('psql', ['-q', '-v', 'ON_ERROR_STOP=1', '-h', ini('host'), ...(ini('port') ? ['-p', ini('port')] : []), '-U', ini('username'), '-d', 'postgres', '-c', sql], {
        env: {...process.env, PGPASSWORD: ini('password') || ''},
        stdio: ['ignore', 'ignore', 'inherit'],
    });
}

function run(command, args) {
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, {stdio: ['ignore', 'ignore', 'inherit']});
        child.on('error', reject);
        child.on('close', (code) => (code ? reject(new Error(`${command} exited ${code}`)) : resolve()));
    });
}

async function prepare(copies) {
    const started = Date.now();
    await Promise.all(copies.map(async (c) => {
        fs.rmSync(c.root, {recursive: true, force: true});
        fs.rmSync(c.files, {recursive: true, force: true});
        fs.mkdirSync(c.root, {recursive: true});
        // What the app serves and runs; not its history or its build tools.
        const entries = fs.readdirSync(app.root).filter((e) => !['.git', '.github', 'node_modules'].includes(e));
        // Copy-on-write where the disk offers it (macOS -c, Linux --reflink).
        const cow = process.platform === 'darwin' ? ['-cRp'] : ['-a', '--reflink=auto'];
        await run('cp', [...cow, ...entries.map((e) => path.join(app.root, e)), c.root]);
        await run('cp', [...cow, ini('files_dir'), c.files]);
        fs.writeFileSync(path.join(c.root, 'config.test.inc.php'), patchIni(configText, {
            general: {
                base_url: `"http://127.0.0.1:${c.base}"`,
                allowed_hosts: `"[\\"127.0.0.1\\",\\"127.0.0.1:${c.base}\\"]"`,
            },
            database: {name: c.db},
            files: {files_dir: c.files},
            email: {smtp_port: String(c.mailSmtp)},
        }));
    }));
    // One after another: a template database takes one copy at a time.
    for (const c of copies) {
        psql(`DROP DATABASE IF EXISTS ${c.db} WITH (FORCE)`);
        psql(`CREATE DATABASE ${c.db} TEMPLATE ${ini('name')}`);
    }
    console.log(`solo-pass: ${copies.length} installs copied in ${((Date.now() - started) / 1000).toFixed(1)} s`);
}

const isPrepared = (c) => fs.existsSync(path.join(c.root, 'config.test.inc.php'));

/** A Mailpit of the copy's own: the binary where installed, else a container (CI). */
function startMailpit(c) {
    if (spawnSync('mailpit', ['version'], {stdio: 'ignore'}).status === 0) {
        const child = spawn('mailpit', ['--listen', `127.0.0.1:${c.mailHttp}`, '--smtp', `127.0.0.1:${c.mailSmtp}`], {stdio: 'ignore'});
        return () => child.kill();
    }
    const name = `mailpit-solo-${appName}-${c.i}`;
    execFileSync('docker', ['run', '-d', '--rm', '--name', name, '-p', `127.0.0.1:${c.mailHttp}:8025`, '-p', `127.0.0.1:${c.mailSmtp}:1025`, 'axllent/mailpit'], {stdio: ['ignore', 'ignore', 'inherit']});
    return () => spawnSync('docker', ['kill', name], {stdio: 'ignore'});
}

async function mailpitReady(c) {
    for (let n = 0; n < 100; n++) {
        try {
            if ((await fetch(`http://127.0.0.1:${c.mailHttp}/api/v1/info`)).ok) return;
        } catch {
            // not up yet
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`solo-pass: copy ${c.i}'s Mailpit did not come up on port ${c.mailHttp}`);
}

/** One copy's share of the solo project; resolves its exit code and output. */
function playwright(c) {
    return new Promise((resolve) => {
        const share = `${shard + shards * (c.i - 1)}/${shards * installs}`;
        const child = spawn(process.execPath, [
            require.resolve('@playwright/test/cli'), 'test', '-c', opts.config, `--project=${appName}-solo`, '--no-deps',
            '--pass-with-no-tests', `--shard=${share}`, `--output=${path.join(outRoot, String(c.i))}`, ...rest,
        ], {
            cwd: REPO_ROOT,
            env: {
                ...process.env,
                [`${appName.toUpperCase()}_ROOT`]: c.root,
                PKP_CONFIG_FILE: path.join(c.root, 'config.test.inc.php'),
                PLAYWRIGHT_BASE_PORT: String(c.base),
                PLAYWRIGHT_WORKERS: '1',
                MAILPIT_URL: `http://127.0.0.1:${c.mailHttp}`,
            },
            stdio: ['ignore', 'pipe', 'pipe'],
        });
        let output = '';
        child.stdout.on('data', (chunk) => (output += chunk));
        child.stderr.on('data', (chunk) => (output += chunk));
        child.on('close', (code) => {
            // Whole, one copy after another, so the log reads as before.
            console.log(`\nsolo-pass: install ${c.i} (share ${share}, port ${c.base}) exit ${code}\n${output}`);
            resolve(code ?? 1);
        });
    });
}

(async () => {
    require('../shared/playwright/test-lock.js').acquire(`solo-pass ${appName}`, {app: appName});
    const copies = Array.from({length: installs}, (_, i) => copyOf(i + 1));
    if (opts.prepare) {
        await prepare(copies);
        return;
    }
    if (!copies.every(isPrepared)) await prepare(copies);
    const stops = copies.map(startMailpit);
    let codes;
    try {
        await Promise.all(copies.map(mailpitReady));
        codes = await Promise.all(copies.map(playwright));
    } finally {
        stops.forEach((stop) => stop());
        for (const c of copies) {
            psql(`DROP DATABASE IF EXISTS ${c.db} WITH (FORCE)`);
            fs.rmSync(c.root, {recursive: true, force: true});
            fs.rmSync(c.files, {recursive: true, force: true});
        }
    }
    process.exit(codes.some(Boolean) ? 1 : 0);
})().catch((error) => {
    console.error(error.stack || String(error));
    process.exit(1);
});
