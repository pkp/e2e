/**
 * @file shared/playwright/probe/own-server.js
 *
 * ownServer(app, options): an installation of the script's own, for a state no
 * fleet has (a site with one language, another config key). It copies the
 * fleet's database, files folder and config file, starts one PHP server on
 * them and returns a bag like `app` that points there. Exported by the kit
 * (index.js).
 */
const fs = require('fs');
const http = require('http');
const net = require('net');
const path = require('path');
const {execFileSync, spawn} = require('child_process');
const {DEAD_PROXY} = require('../php-server.js');

const FIRST_OFFSET = 70; // basePort + 70 … + 79: between the dataset fleets and the config variants
const LAST_OFFSET = 79;
const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'];

/** The config text with `key = value` set in `[section]`, added when it is missing; a commented line stays. */
function setKey(text, section, key, value) {
    const lines = text.split('\n');
    const from = lines.findIndex((line) => line.trim() === `[${section}]`);
    if (from < 0) {
        throw new Error(`probe: ownServer: the fleet's config has no [${section}] section`);
    }
    let to = lines.findIndex((line, i) => i > from && /^\[[a-z0-9_]+\]\s*$/i.test(line.trim()));
    to = to < 0 ? lines.length : to;
    const at = lines.findIndex((line, i) => i > from && i < to && line.split('=')[0].trim() === key);
    lines.splice(at < 0 ? from + 1 : at, at < 0 ? 0 : 1, `${key} = ${value}`);
    return lines.join('\n');
}

const isTaken = (port) => new Promise((resolve) => {
    const socket = net.connect(port, '127.0.0.1', () => {
        socket.destroy();
        resolve(true);
    });
    socket.on('error', () => resolve(false));
});

/**
 * Claim a port for this process: an abstract socket named after it, which one
 * process of the machine can hold and which goes with the process, however it
 * ends. A free port alone is no claim: two callers of the same second both
 * found it free, and the second one drove the first one's server.
 *
 * @returns {Promise<import('net').Server|null>} close() gives the port back; null when it is claimed
 */
const claim = (port) => new Promise((resolve, reject) => {
    const holder = net.createServer();
    holder.on('error', (error) => (error.code === 'EADDRINUSE' ? resolve(null) : reject(error)));
    holder.listen(`\0pkp-e2e-own-server-${port}`, () => resolve(holder.unref()));
});

const answers = (origin) => new Promise((resolve) => {
    const request = http.get(`${origin}/README.md`, (response) => {
        response.resume();
        resolve(true);
    });
    request.on('error', () => resolve(false));
});

/**
 * Drop the copy at the end of a run. PostgreSQL refuses while a worker of its
 * own (autovacuum on the fresh copy) is connected, so a refusal is tried again;
 * a copy that stays is named, never thrown: the script's own work is done.
 * Synchronous, since the exit listener runs it.
 */
function dropCopy(db) {
    for (let attempt = 1; attempt <= 4; attempt++) {
        try {
            execFileSync('dropdb', ['--if-exists', '--force', db], {stdio: 'pipe'});
            return;
        } catch (error) {
            if (attempt === 4) {
                console.error(`[probe] ownServer: the database ${db} is still there, drop it by hand: ${String(error.stderr || error.message).trim()}`);
                return;
            }
            Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500);
        }
    }
}

async function start(app, {config = []}, {token, outFile}) {
    if (app.line !== 'main' && !/^stable-|^ore$/.test(app.line)) {
        throw new Error(`probe: ownServer copies a PostgreSQL database; the line "${app.line}" has another`);
    }
    let port = app.basePort + FIRST_OFFSET;
    let held = null;
    for (; !held; port += held ? 0 : 1) {
        if (port > app.basePort + LAST_OFFSET) {
            throw new Error(`probe: ownServer: ports ${app.basePort + FIRST_OFFSET} to ${app.basePort + LAST_OFFSET} are all taken`);
        }
        held = await claim(port);
        if (held && await isTaken(port)) { // a server no claim stands for
            held.close();
            held = null;
        }
    }
    const origin = `http://127.0.0.1:${port}`;
    const db = `${app.db}_own_${port}_${token}`.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 63);
    // Named by port: two servers of one script and one PROBE_RUN share nothing.
    const configFile = outFile(`own-config-${port}.inc.php`);
    const cache = outFile(`own-cache-${port}.d`);
    const files = outFile(`own-files-${port}.d`);
    const logFile = outFile('own-server.log');
    let child = null;
    const stop = () => process.exit(1); // runs the exit listener
    const close = () => {
        process.removeListener('exit', close);
        SIGNALS.forEach((signal) => process.removeListener(signal, stop));
        if (child) {
            try {
                process.kill(-child.pid, 'SIGTERM');
            } catch {
                // already gone
            }
            child = null;
        }
        dropCopy(db);
        for (const file of [configFile, cache, files]) {
            fs.rmSync(file, {force: true, recursive: true});
        }
        held.close();
    };
    process.on('exit', close); // a script that throws leaves nothing behind
    SIGNALS.forEach((signal) => process.once(signal, stop)); // nor one that a time limit kills
    execFileSync('dropdb', ['--if-exists', '--force', db]);
    execFileSync('createdb', [db]);
    execFileSync('bash', ['-c', 'set -o pipefail; pg_dump --no-owner -d "$0" | psql -X -q -v ON_ERROR_STOP=1 -d "$1" >/dev/null', app.db, db]);
    fs.mkdirSync(cache, {recursive: true});
    let text = fs.readFileSync(app.configFile, 'utf8');
    const own = [['general', 'base_url', `"${origin}"`], ['database', 'name', db], ['cache', 'path', cache]];
    if (!config.some(([section, key]) => section === 'files' && key === 'files_dir')) {
        const fleetFiles = (text.match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1];
        fs.rmSync(files, {force: true, recursive: true});
        fs.cpSync(path.resolve(app.root, fleetFiles), files, {recursive: true, filter: (source) => fs.existsSync(source)}); // a file another walk deletes meanwhile
        own.push(['files', 'files_dir', files]);
    }
    for (const [section, key, value] of [...own, ...config]) {
        text = setKey(text, section, key, value);
    }
    fs.writeFileSync(configFile, text, {mode: 0o600});
    const log = fs.openSync(logFile, 'a');
    child = spawn('php', ['-d', 'max_execution_time=120', '-S', `127.0.0.1:${port}`, '-t', app.root], {
        cwd: app.root,
        detached: true,
        env: {https_proxy: DEAD_PROXY, HTTPS_PROXY: DEAD_PROXY, ...process.env, PHP_CLI_SERVER_WORKERS: '4', PKP_CONFIG_FILE: configFile, TEST_API_KEY: app.testApiKey},
        stdio: ['ignore', log, log],
    });
    fs.closeSync(log);
    child.unref();
    let ended = null;
    child.on('exit', (code, signal) => {
        ended = signal || `exit ${code}`;
    });
    for (let i = 0; !(await answers(origin)) || ended; i++) {
        if (ended) {
            throw new Error(`probe: ownServer: the server on ${origin} ended at its start (${ended}; ${logFile})`);
        }
        if (i >= 60) {
            throw new Error(`probe: ownServer did not answer on ${origin} in 15 s (${logFile})`);
        }
        await new Promise((resolve) => setTimeout(resolve, 250));
    }
    return {
        app: {...app, baseURL: origin, port, db, configFile, url: (pathname) => `${origin}${pathname}`},
        logFile,
        close,
    };
}

module.exports = {start, setKey};
