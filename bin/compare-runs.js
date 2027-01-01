#!/usr/bin/env node
/**
 * @file bin/compare-runs.js
 *
 * What two runs of a check script recorded differently. Every claim is
 * driven twice (briefs/claim-check.md) and the two records never match as
 * they stand, since ids, scratch tags, ports and times differ each time:
 *
 *   node bin/compare-runs.js <feature>/<agent> [r1 r2] [--name <text>] [--sets]
 *
 * Reads the files `.reports/<feature>/<agent>/<name>-<run>-<app>.json` the
 * kit's record() wrote under PROBE_RUN r1 and r2 (or the two names given),
 * pairs them, and prints each value that differs with its path in the file.
 * Masked first: scratch tags, and numbers inside an address, an id or a
 * time. A number that stands alone or in a sentence is compared, so "3
 * items" against "4 items" shows. `--name` takes only files whose name
 * holds the text (`--name facts`); `--sets` compares lists without their
 * order. A file only one run has is listed. Exits 1 on any difference.
 */
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const flag = (name) => (args.includes(name) ? Boolean(args.splice(args.indexOf(name), 1)) : false);
const option = (name) => (args.includes(name) ? args.splice(args.indexOf(name), 2)[1] : '');
const sets = flag('--sets');
const only = option('--name') || '';
const [where, runA = 'r1', runB = 'r2'] = args;
const dir = where && path.join(__dirname, '..', '.reports', where);
if (!dir || !fs.existsSync(dir)) {
    console.error('usage: node bin/compare-runs.js <feature>/<agent> [r1 r2] [--name <text>] [--sets]');
    process.exit(2);
}

/** A key whose number is an id, a time or a size in ms, different in every run. */
const VOLATILE = /(^id$|Ids?$|^ids$|_id$|^(seq|port|ms|took|at|when|stamp|date|time)$|(At|Ms|Port|Time|Stamp)$)/;
const mask = (text) => text
    .replace(/\d{4}-\d\d-\d\d([T ]\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:?\d\d)?)?/g, '<date>')
    .replace(/\b\d\d?:\d\d(:\d\d)?\b/g, '<time>')
    // A scratch tag: one word of ten or more, lower-case letters with digits among them.
    .replace(/\b(?=[a-z0-9]*\d)(?=[a-z0-9]*[a-z])[a-z0-9]{10,}\b/g, '<tag>')
    .replace(/([/:_#-]|[iI]d=|[kK]ey=)\d+/g, '$1<n>');

function masked(value, key = '') {
    if (Array.isArray(value)) {
        const list = value.map((v) => masked(v, key));
        return sets ? list.sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)) : list;
    }
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.keys(value).sort().map((k) => [mask(k), VOLATILE.test(key) && typeof value[k] === 'number' ? '<n>' : masked(value[k], k)]));
    }
    if (typeof value === 'number') return VOLATILE.test(key) ? '<n>' : value;
    return typeof value === 'string' ? mask(value) : value;
}

const isTree = (v) => v !== null && typeof v === 'object';
const show = (v) => {
    const text = v === undefined ? '(absent)' : JSON.stringify(v);
    return text.length > 200 ? `${text.slice(0, 200)}…` : text;
};
function differences(a, b, at, out) {
    if (isTree(a) && isTree(b) && Array.isArray(a) === Array.isArray(b)) {
        for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) differences(a[k], b[k], at ? `${at}.${k}` : k, out);
    } else if (JSON.stringify(a) !== JSON.stringify(b)) {
        out.push([at || '(whole file)', a, b]);
    }
    return out;
}

const files = (run) => new Map(fs.readdirSync(dir)
    .filter((f) => f.endsWith('.json') && f.includes(only) && f.split(/[-.]/).includes(run))
    .map((f) => [f.replace(`-${run}`, ''), f]));
const [first, second] = [files(runA), files(runB)];
if (!first.size || !second.size) {
    console.error(`no files of run ${first.size ? runB : runA} in .reports/${where}${only ? ` whose name holds "${only}"` : ''}`);
    process.exit(2);
}
let same = 0;
let differ = 0;
for (const name of [...new Set([...first.keys(), ...second.keys()])].sort()) {
    if (!first.has(name) || !second.has(name)) {
        console.log(`only ${first.has(name) ? runA : runB}: ${first.get(name) || second.get(name)}`);
        differ++;
        continue;
    }
    const [a, b] = [first, second].map((m) => masked(JSON.parse(fs.readFileSync(path.join(dir, m.get(name)), 'utf8'))));
    const found = differences(a, b, '', []);
    if (!found.length) {
        same++;
        continue;
    }
    differ++;
    console.log(`${name}: ${found.length} differ`);
    for (const [at, x, y] of found.slice(0, 40)) console.log(`  ${at}\n    ${runA}: ${show(x)}\n    ${runB}: ${show(y)}`);
    if (found.length > 40) console.log(`  … ${found.length - 40} more`);
}
console.log(`${same} files agree, ${differ} differ or stand alone`);
process.exitCode = differ ? 1 : 0;
