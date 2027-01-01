// Step 3 of docs/issues/pkp-lib-13356-signature-variable-raw-after-upgrade.md: the administrator upgrades the 3.4 install.
// The 3.4 install's database, files and public files are copied under the newer code's install, then
// `php tools/upgrade.php upgrade` runs there.
//   [PKP_E2E_LINE=stable-3_5_0] node <this file> <apps, comma separated> <3.4 dataset fleet> <target dataset fleet>
// The target fleet is reset first with PKP_E2E_DATASET_BRANCH=stable-3_4_0 PKP_E2E_DATASET_NO_UPGRADE=1.
// (A copy of ../unfinished-submission-refuses-its-author/carry.js, for 3.4.)
const fs = require('fs');
const path = require('path');
const {spawnSync, execFileSync} = require('child_process');
const D = require('../../../dataset.js');

const [apps, from, to] = process.argv.slice(2);
if (!apps || !from || !to) throw new Error('usage: carry.js <apps> <3.4 fleet> <target fleet>');
const fleet34 = (name, n) =>
    JSON.parse(execFileSync('node', ['-e', `console.log(JSON.stringify(require(${JSON.stringify(require.resolve('../../../dataset.js'))}).datasetFleet(${JSON.stringify(name)}, ${Number(n)})))`], {
        env: {...process.env, PKP_E2E_LINE: 'stable-3_4_0'}, encoding: 'utf8',
    }).trim().split('\n').pop());
for (const name of apps.split(',')) {
    const src = fleet34(name, from);
    const dst = D.datasetFleet(name, Number(to));
    D.dropDatabase(dst.db);
    execFileSync('createdb', [dst.db]);
    const copy = spawnSync('bash', ['-c', `set -o pipefail; pg_dump --no-owner --no-privileges "$1" | psql -X -q -v ON_ERROR_STOP=1 -d "$2" >/dev/null`, 'copy', src.db, dst.db], {encoding: 'utf8'});
    if (copy.status !== 0) throw new Error(copy.stderr);
    for (const [a, b] of [[src.filesDir, dst.filesDir], [path.join(src.root, src.publicDir), path.join(dst.root, dst.publicDir)]]) {
        fs.rmSync(b, {recursive: true, force: true});
        fs.cpSync(a, b, {recursive: true});
    }
    const logs = D.dropStaleUsageLogs(dst);
    const up = D.runUpgrade(dst);
    const text = fs.readFileSync(up.log, 'utf8');
    console.log(JSON.stringify({app: name, line: dst.line, from: src.db, to: dst.db, logs, exit: up.code, migration: text.split('\n').filter((l) => /I10962/.test(l)).length, result: text.split('\n').filter((l) => /Successfully upgraded|Upgrade failed|ERROR/.test(l)).slice(-3)}));
    if (up.code !== 0) process.exitCode = 1;
}
