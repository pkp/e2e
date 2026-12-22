#!/usr/bin/env node
/**
 * @file bin/shard-timings.js
 *
 * Refreshes shared/playwright/timings/<app>.json, the per-test durations
 * the CI shards are balanced by (shared/playwright/timed-shards.js), from
 * the `timings-<app>-<n>` artifacts of CI runs:
 *
 *   npm run shard-timings [-- <run-id> ...]
 *
 * Without run ids it takes the ten latest successful e2e.yml runs on
 * main. CI's runners differ by up to 1.5 times in speed, and all the tests
 * of one job share its machine, so a time counts only against its CPU: the
 * runs are fitted as test × CPU (each CPU's factor from the tests seen on
 * several), and each test gets the median of its times divided by their
 * CPU's factor. The `@solo` tests keep their raw median: the longest wait
 * on the app's own time-outs. A test that ran without passing keeps its old
 * time, and a test no run saw is dropped (deleted or renamed), except a
 * version folder's (lines/<branch>/), which main's runs never see. One
 * summary line per app.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const {execFileSync} = require('child_process');
const {APPS, REPO_ROOT} = require('./apps.js');

const REPO = 'pkp/e2e';
const TIMINGS_DIR = path.join(REPO_ROOT, 'shared/playwright/timings');

function gh(args) {
    return execFileSync('gh', args, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']});
}

function median(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const h = sorted.length >> 1;
    return sorted.length % 2 ? sorted[h] : (sorted[h - 1] + sorted[h]) / 2;
}

let runs = process.argv.slice(2);
if (!runs.length) {
    runs = JSON.parse(
        gh(['run', 'list', '-R', REPO, '-w', 'e2e.yml', '-b', 'main', '-s', 'success', '-L', '10', '--json', 'databaseId']),
    ).map((r) => String(r.databaseId));
}

const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
const isSolo = (key) => /^\w+-solo › /.test(key);

/** cpu -> how much slower than the average job's machine it runs a test. */
function cpuFactors(samples) {
    const seen = [];
    for (const [app, tests] of Object.entries(samples)) {
        for (const [key, times] of Object.entries(tests)) {
            if (isSolo(key)) continue;
            for (const {seconds, cpu} of times) {
                if (seconds > 0) seen.push({test: `${app} ${key}`, cpu, log: Math.log(seconds)});
            }
        }
    }
    const group = (field, value) => {
        const groups = {};
        for (const s of seen) (groups[s[field]] ||= []).push(value(s));
        return Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, mean(v)]));
    };
    let cpus = {};
    for (let i = 0; i < 20; i++) {
        const tests = group('test', (s) => s.log - (cpus[s.cpu] || 0));
        cpus = group('cpu', (s) => s.log - tests[s.test]);
    }
    const average = seen.length ? mean(seen.map((s) => cpus[s.cpu])) : 0;
    return Object.fromEntries(Object.entries(cpus).map(([cpu, log]) => [cpu, Math.exp(log - average)]));
}

const samples = {}; // app -> key -> [{seconds | null, cpu}]
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shard-timings-'));
for (const run of runs) {
    const dir = path.join(tmp, run);
    try {
        gh(['run', 'download', run, '-R', REPO, '-p', 'timings-*', '-D', dir]);
    } catch {
        console.log(`run ${run}: no timings artifacts (older than timed-shards.js, or expired); skipped`);
        continue;
    }
    for (const artifact of fs.readdirSync(dir)) {
        const app = artifact.split('-')[1];
        const cpuFile = path.join(dir, artifact, 'cpu.json');
        const cpu = fs.existsSync(cpuFile) ? JSON.parse(fs.readFileSync(cpuFile, 'utf8')).cpu : 'unknown';
        for (const file of fs.readdirSync(path.join(dir, artifact)).filter((f) => f !== 'cpu.json')) {
            const durations = JSON.parse(fs.readFileSync(path.join(dir, artifact, file), 'utf8'));
            for (const [key, seconds] of Object.entries(durations)) {
                ((samples[app] ||= {})[key] ||= []).push({seconds, cpu});
            }
        }
    }
}
fs.rmSync(tmp, {recursive: true, force: true});

const factors = cpuFactors(samples);
for (const [cpu, factor] of Object.entries(factors)) console.log(`cpu ${cpu}: ×${factor.toFixed(2)}`);

for (const app of Object.keys(APPS)) {
    if (!samples[app]) {
        console.log(`${app}: no timings artifacts in runs ${runs.join(', ')}; left as is`);
        continue;
    }
    const file = path.join(TIMINGS_DIR, `${app}.json`);
    const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
    const out = {};
    let kept = 0;
    // A version folder's tests share this file, and main's runs never see them.
    const lineKeys = Object.keys(old).filter((key) => key.includes(' › lines/') && !samples[app][key]);
    for (const key of [...Object.keys(samples[app]), ...lineKeys].sort()) {
        if (!samples[app][key]) {
            out[key] = old[key];
            continue;
        }
        const passed = samples[app][key]
            .filter(({seconds}) => typeof seconds === 'number')
            .map(({seconds, cpu}) => (isSolo(key) ? seconds : seconds / (factors[cpu] || 1)));
        if (passed.length) {
            out[key] = Math.round(median(passed) * 10) / 10;
        } else if (typeof old[key] === 'number') {
            out[key] = old[key];
            kept++;
        }
    }
    const dropped = Object.keys(old).filter((k) => !(k in out)).length;
    fs.writeFileSync(file, JSON.stringify(out, null, 2) + '\n');
    const minutes = Object.values(out).reduce((a, b) => a + b, 0) / 60;
    console.log(
        `${app}: ${Object.keys(out).length} tests, ${minutes.toFixed(1)} test-minutes` +
            ` (runs ${runs.join(', ')}; ${kept} kept without a pass, ${dropped} dropped)`,
    );
}
