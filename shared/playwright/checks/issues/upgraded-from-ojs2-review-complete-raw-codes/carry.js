// The last upgrade of docs/issues/pkp-lib-13211-upgraded-from-ojs2-review-complete-raw-codes.md: the 3.3 install old.sh made
// (database ojs_lr0101d_old, files in <work folder>/files) is copied under a dataset fleet of the newer code, and
// `php tools/upgrade.php upgrade` runs there. The fleet's config, server and mail catcher are the harness's own.
// Reset the fleet to its own branch's default dataset first: on `main` a config without the `strict` setting, as 3.3's is, breaks
// the reviewer's "Upload" list, and the walk stops there.
//   [PKP_E2E_LINE=stable-3_5_0] node <this file> <work folder> <dataset fleet>
const fs = require('fs');
const path = require('path');
const {spawnSync, execFileSync} = require('child_process');
const D = require('../../../dataset.js');

const [work, to] = process.argv.slice(2);
if (!work || !to) throw new Error('usage: carry.js <work folder> <dataset fleet>');
const dst = D.datasetFleet('ojs', Number(to));
D.dropDatabase(dst.db);
execFileSync('createdb', [dst.db]);
const copy = spawnSync('bash', ['-c', `set -o pipefail; pg_dump --no-owner --no-privileges ojs_lr0101d_old | psql -X -q -v ON_ERROR_STOP=1 -d "$1" >/dev/null`, 'copy', dst.db], {encoding: 'utf8'});
if (copy.status !== 0) throw new Error(copy.stderr);
fs.rmSync(dst.filesDir, {recursive: true, force: true});
fs.cpSync(path.join(path.resolve(work), 'files'), dst.filesDir, {recursive: true});
fs.rmSync(path.join(dst.root, dst.publicDir), {recursive: true, force: true});
fs.mkdirSync(path.join(dst.root, dst.publicDir), {recursive: true});
fs.rmSync(dst.cacheDir, {recursive: true, force: true});
fs.mkdirSync(dst.cacheDir, {recursive: true});
const up = D.runUpgrade(dst);
const text = fs.readFileSync(up.log, 'utf8');
const rows = D.query(dst, "select locale, subject, replace(body, chr(10), '') from email_templates_default_data where email_key = 'REVIEW_COMPLETE' order by locale");
console.log(JSON.stringify({line: dst.line, db: dst.db, exit: up.code, log: up.log, result: text.split('\n').filter((l) => /Successfully upgraded|Upgrade failed|ERROR/.test(l)).slice(-3), REVIEW_COMPLETE: rows}, null, 1));
if (up.code !== 0) process.exitCode = 1;
