#!/usr/bin/env node
/**
 * @file bin/dataset-describe.js
 *
 * The overview of what a dataset build makes (dataset/README.md): every
 * stage's story and a table of the submissions, read from the spec files
 * without building anything.
 *
 *   npm run dataset-describe -- <ojs|omp|ops> [--write | --check]
 *   npm run dataset-describe -- --check          # all three apps
 *
 * Without an option it prints the overview; --write puts it in
 * dataset/apps/<app>/README.md; --check exits 1 when that page no longer
 * matches the spec files.
 */
'use strict';
const path = require('path');
const {spawnSync} = require('child_process');

const REPO_ROOT = path.resolve(__dirname, '..');
const APPS = ['ojs', 'omp', 'ops'];
const args = process.argv.slice(2);
const mode = args.includes('--write') ? 'write' : args.includes('--check') ? 'check' : 'print';
const apps = args.filter((a) => !a.startsWith('-'));
if (apps.some((a) => !APPS.includes(a)) || (!apps.length && mode !== 'check')) {
    console.error('usage: npm run dataset-describe -- <ojs|omp|ops> [--write | --check]');
    process.exit(2);
}

let status = 0;
for (const app of apps.length ? apps : APPS) {
    const run = spawnSync(
        process.execPath,
        [require.resolve('@playwright/test/cli'), 'test', '-c', `configs/dataset-${app}.config.js`, '--list', `--reporter=${path.join('dataset', 'lib', 'overview.js')}`],
        {cwd: REPO_ROOT, stdio: 'inherit', env: {...process.env, DATASET_OVERVIEW: mode}},
    );
    status = status || run.status || 0;
}
process.exit(status);
