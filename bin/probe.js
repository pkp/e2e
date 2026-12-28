#!/usr/bin/env node
/**
 * @file bin/probe.js
 *
 * Run a probe script (docs/process/patterns.md "Probe kit") against one app
 * or all three:
 *
 *   PROBE_FEATURE=U03 PROBE_AGENT=g1 node bin/probe.js <ojs|omp|ops|ojs,omp|all> <script> [args…]
 *
 * The script is loaded once. It calls the kit's `forEachApp(fn)`, which
 * runs `fn` for every app named here (`all` = ojs, omp, ops; narrow further
 * with ONLY=ojs,omp). Per-app identity, ports and keys travel in the bag
 * `fn` receives, never in process.env, so one process holds all three apps.
 *
 * Output lands under .reports/<PROBE_FEATURE>/<PROBE_AGENT>/; both variables
 * are required and checked here so the error is one line, not a stack.
 */
const path = require('path');
const fs = require('fs');
const {APPS, REPO_ROOT, resolveApp} = require('./apps.js');
const {MARKER} = require('./try-fix.js');
const {requireEnv} = require('../shared/playwright/probe/index.js');
const {unknownPhases, watchFailed} = require('../shared/playwright/probe/script-check.js');

const USAGE =
    'usage: PROBE_FEATURE=<spec id> PROBE_AGENT=<agent id> node bin/probe.js <ojs|omp|ops|ojs,omp|all> <script> [args…]';

const [target, script, ...rest] = process.argv.slice(2);
if (!target || !script) {
    console.error(USAGE);
    process.exit(1);
}

try {
    requireEnv('PROBE_FEATURE', 'the spec id the probe serves, e.g. U03');
    requireEnv('PROBE_AGENT', 'a short id for this agent, e.g. g1 — it names the output folder');
} catch (error) {
    console.error(`${error.message}\n${USAGE}`);
    process.exit(1);
}

// A dataset fleet (harness.md "Dataset fleets") is chosen by its feature
// name: fleet-prep --dataset records `dataset` and `line` in
// .reports/<PROBE_FEATURE>/fleet.json, and the script drives that fleet
// (PKP_E2E_DATASET and, when unset, PKP_E2E_LINE follow it). A campaign
// fleet's fleet.json carries no `dataset`: nothing changes for it.
const fleetFile = path.join(REPO_ROOT, '.reports', process.env.PROBE_FEATURE, 'fleet.json');
if (fs.existsSync(fleetFile)) {
    let fleet = null;
    try {
        fleet = JSON.parse(fs.readFileSync(fleetFile, 'utf8'));
    } catch {
        // malformed: not a dataset fleet's
    }
    if (fleet && fleet.dataset) {
        const shellLine = process.env.PKP_E2E_LINE || 'main';
        if (process.env.PKP_E2E_LINE && shellLine !== fleet.line) {
            console.error(`probe: ${path.relative(REPO_ROOT, fleetFile)} is a ${fleet.line} dataset fleet, but PKP_E2E_LINE=${shellLine}`);
            process.exit(1);
        }
        if (process.env.PKP_E2E_DATASET && process.env.PKP_E2E_DATASET !== String(fleet.dataset)) {
            console.error(`probe: ${path.relative(REPO_ROOT, fleetFile)} is dataset fleet ${fleet.dataset}, but PKP_E2E_DATASET=${process.env.PKP_E2E_DATASET}`);
            process.exit(1);
        }
        process.env.PKP_E2E_DATASET = String(fleet.dataset);
        if (fleet.line && fleet.line !== 'main') {
            process.env.PKP_E2E_LINE = fleet.line;
        }
        console.log(`[probe] dataset fleet ${fleet.dataset} on ${fleet.line} (${path.relative(REPO_ROOT, fleetFile)})`);
    }
    // `fleet-prep --notes <spec id>` names the spec whose screen notes the
    // fleet's runs read and append to; a PROBE_NOTES_FEATURE in the shell wins.
    if (fleet && fleet.notes && !process.env.PROBE_NOTES_FEATURE) {
        process.env.PROBE_NOTES_FEATURE = String(fleet.notes);
    }
}

const apps = target === 'all' ? Object.keys(APPS) : target.split(',').filter(Boolean);
for (const name of apps) {
    if (!APPS[name]) {
        console.error(`probe: unknown app "${name}" — one of ${Object.keys(APPS).join(', ')}, a comma list of them, or all`);
        process.exit(1);
    }
}
// A dataset fleet number is one set of databases: when another feature prepared the same
// number on the same line for one of these apps after this feature did, the databases are
// that feature's now, and a run here would drive (and change) its agent's fleet.
if (process.env.PKP_E2E_DATASET && fs.existsSync(fleetFile)) {
    const line = process.env.PKP_E2E_LINE || 'main';
    const mine = fs.statSync(fleetFile).mtimeMs;
    const reports = path.join(REPO_ROOT, '.reports');
    for (const other of fs.readdirSync(reports)) {
        const file = path.join(reports, other, 'fleet.json');
        if (other === process.env.PROBE_FEATURE || !fs.existsSync(file) || fs.statSync(file).mtimeMs <= mine) continue;
        let held;
        try {
            held = JSON.parse(fs.readFileSync(file, 'utf8'));
        } catch {
            continue;
        }
        const shared = apps.filter((name) => held.apps && held.apps[name]);
        if (String(held.dataset) === process.env.PKP_E2E_DATASET && (held.line || 'main') === line && shared.length) {
            console.error(
                `probe: dataset fleet ${held.dataset} (${line}, ${shared.join(', ')}) was prepared for ${other} at ` +
                    `${new Date(fs.statSync(file).mtimeMs).toTimeString().slice(0, 5)}, after this feature's fleet.json: it is that feature's now. ` +
                    `Prepare another number (npm run fleet-prep -- --feature ${process.env.PROBE_FEATURE} --dataset <n> --reset; it names the free ones), or --take this one back once that agent is done`,
            );
            process.exit(1);
        }
    }
}
// A fix tried with bin/try-fix.js is served by every fleet of the slot: say
// so, so a walk knows which code it drove (harness.md "Trying a fix"). The
// markers are read again every two seconds: a fix applied, reverted or
// swapped while the run goes on is named when the process ends, since that
// run drove mixed code.
const fixOf = (name) => {
    try {
        const marker = path.join(resolveApp(name).root, MARKER);
        if (fs.existsSync(marker)) {
            const rec = JSON.parse(fs.readFileSync(marker, 'utf8'));
            return `${path.relative(REPO_ROOT, rec.diff)} (${rec.appliedAt})`;
        }
    } catch {
        // no checkout configured: the kit says so when the app is driven
    }
    return null;
};
const fixSeen = Object.fromEntries(apps.map((name) => [name, fixOf(name)]));
const fixChanges = [];
for (const name of apps) {
    if (fixSeen[name]) {
        console.log(`[probe] ${name}: fix applied, ${fixSeen[name]}`);
    }
}
const watchFixes = () => {
    for (const name of apps) {
        const now = fixOf(name);
        if (now !== fixSeen[name]) {
            fixChanges.push(`${new Date().toISOString()} ${name}: ${fixSeen[name] || 'clean'} -> ${now || 'clean'}`);
            fixSeen[name] = now;
        }
    }
};
setInterval(watchFixes, 2000).unref();
process.on('exit', () => {
    watchFixes();
    for (const change of fixChanges) {
        console.error(`[probe] FIX CHANGED DURING THE RUN, ${change}`);
    }
});
process.env.PROBE_APPS = apps.join(',');

// The script path: as given (absolute or relative to the cwd), else
// relative to the repo root the way bin/with-app.js resolves.
let scriptPath = path.resolve(process.cwd(), script);
if (!fs.existsSync(scriptPath)) {
    scriptPath = path.resolve(REPO_ROOT, script);
}
if (!fs.existsSync(scriptPath)) {
    console.error(`probe: no such script: ${script}`);
    process.exit(1);
}

// A phase name the script does not know runs nothing and says nothing, and a
// phase that dies is a line in the middle of the log: both are told at the
// end too.
const notes = [];
for (const {name, unknown} of unknownPhases(scriptPath)) {
    notes.push(`${name} names ${unknown.join(', ')}, which ${path.relative(REPO_ROOT, scriptPath)} does not know: not run`);
    console.error(`[probe] ${notes.at(-1)}`);
}
const failedLines = watchFailed();
process.on('exit', (code) => {
    const failed = failedLines();
    if (failed.length > 0) {
        notes.push(`${failed.length} line(s) of this run say FAILED (exit ${process.exitCode || code}); the first: ${failed[0]}`);
    }
    for (const line of notes) {
        console.error(`[probe] INCOMPLETE: ${line}`);
    }
});

console.log(
    `[probe] feature ${process.env.PROBE_FEATURE}, agent ${process.env.PROBE_AGENT}, apps ${apps.join(', ')}` +
        `${process.env.ONLY ? ` (ONLY=${process.env.ONLY})` : ''} → .reports/${process.env.PROBE_FEATURE}/${process.env.PROBE_AGENT}/`,
);
// An earlier walk that rewrote the dataset fleet's config and died leaves an address no page of
// this run is served from: the pages load, but links, redirects and cookies go elsewhere.
if (process.env.PKP_E2E_DATASET) {
    const {datasetFleet, parseIni} = require('../shared/playwright/dataset.js');
    for (const name of apps) {
        const fleet = datasetFleet(name, Number(process.env.PKP_E2E_DATASET));
        if (!fs.existsSync(fleet.configFile)) continue;
        const base = (parseIni(fs.readFileSync(fleet.configFile, 'utf8')).general || {}).base_url;
        if (base && base !== fleet.baseURL) {
            console.error(`[probe] ${name}: base_url in ${path.relative(REPO_ROOT, fleet.configFile)} is ${base}, not the fleet's ${fleet.baseURL}. Unless your script set it, reset the fleet (fleet-prep --reset)`);
        }
    }
}
process.argv = [process.argv[0], scriptPath, ...rest];
require(scriptPath);
