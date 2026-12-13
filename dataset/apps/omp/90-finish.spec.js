/**
 * @file dataset/apps/omp/90-finish.spec.js
 *
 * The end of the build: the job queue must be empty (Administration →
 * Jobs, pending and failed), and the run is marked complete, which lets
 * the teardown write the dataset out (dataset/lib/install.js).
 */
'use strict';
const fs = require('fs');
const pkp = require('../../lib/pkp.js');
const {test} = require('../../lib/test.js');
const {resolveRun} = require('../../lib/install.js');

test('finish', async ({b}) => {
    await pkp.checkJobQueue(b);
    fs.writeFileSync(resolveRun(b.app).builtMarker, `${new Date().toISOString()}\n`);
});
