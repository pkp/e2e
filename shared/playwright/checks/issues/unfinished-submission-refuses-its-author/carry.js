// Part B, step 3: the administrator upgrades the 3.3 install. The 3.3 install's database, files and public files are
// copied under the newer code's install, then `php tools/upgrade.php upgrade` runs there.
//   [PKP_E2E_LINE=stable-3_5_0] node <this file> <apps, comma separated> <3.3 dataset fleet> <target dataset fleet>
// The target fleet is reset first with PKP_E2E_DATASET_BRANCH=stable-3_3_0 PKP_E2E_DATASET_NO_UPGRADE=1.
const fs = require('fs');
const path = require('path');
const {spawnSync, execFileSync} = require('child_process');
const D = require('../../../dataset.js');

const [apps, from, to] = process.argv.slice(2);
if (!apps || !from || !to) throw new Error('usage: carry.js <apps> <3.3 fleet> <target fleet>');
const fleetOf = (name, n, line) => {
    const out = execFileSync('node', ['-e', `console.log(JSON.stringify(require(${JSON.stringify(require.resolve('../../../dataset.js'))}).datasetFleet(${JSON.stringify(name)}, ${Number(n)})))`], {
        env: {...process.env, PKP_E2E_LINE: line}, encoding: 'utf8',
    });
    return JSON.parse(out.trim().split('\n').pop());
};
for (const name of apps.split(',')) {
    const src = fleetOf(name, from, 'stable-3_3_0');
    const dst = D.datasetFleet(name, Number(to));
    D.dropDatabase(dst.db);
    execFileSync('createdb', [dst.db]);
    const copy = spawnSync('bash', ['-c', `set -o pipefail; pg_dump --no-owner --no-privileges "$1" | psql -X -q -v ON_ERROR_STOP=1 -d "$2" >/dev/null`, 'copy', src.db, dst.db], {encoding: 'utf8'});
    if (copy.status !== 0) throw new Error(copy.stderr);
    const pairs = [[src.filesDir, dst.filesDir], [path.join(src.root, src.publicDir), path.join(dst.root, dst.publicDir)]];
    for (const [a, b] of pairs) {
        fs.rmSync(b, {recursive: true, force: true});
        fs.cpSync(a, b, {recursive: true});
    }
    // The 3.4 pre-flight check refuses usage event logs written under another address.
    const logs = D.dropStaleUsageLogs(dst);
    // `main` cannot upgrade an install that holds an unfinished submission: I4860_MigratePublicationAddCreatedAt copies
    // the submission's empty submission date into a column it then makes NOT NULL. PAST_CREATED_AT=1 lends the drafts a
    // date for the length of the upgrade and takes it away again, so the walk can go on.
    let drafts = [];
    if (process.env.PAST_CREATED_AT === '1') {
        drafts = D.query(dst, 'SELECT submission_id FROM submissions WHERE date_submitted IS NULL').map((r) => Number(r[0]));
        if (drafts.length) D.query(dst, `UPDATE submissions SET date_submitted = last_modified WHERE submission_id IN (${drafts.join(',')})`);
    }
    const up = D.runUpgrade(dst);
    if (drafts.length) D.query(dst, `UPDATE submissions SET date_submitted = NULL WHERE submission_id IN (${drafts.join(',')})`);
    const text = fs.readFileSync(up.log, 'utf8');
    console.log(JSON.stringify({app: name, line: dst.line, from: src.db, to: dst.db, logs, lentDate: drafts, exit: up.code, log: up.log, result: text.split('\n').filter((l) => /Successfully upgraded|Upgrade failed|ERROR/.test(l)).slice(-3)}, null, 1));
    if (up.code !== 0) process.exitCode = 1;
}
