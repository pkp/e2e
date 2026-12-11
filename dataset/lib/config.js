/**
 * @file dataset/lib/config.js
 *
 * The Playwright config of an app's dataset build (configs/dataset-<app>.config.js):
 *
 *   npx playwright test -c configs/dataset-ojs.config.js
 *
 * builds PKP's default test dataset on a scratch install of the app
 * (dataset/lib/install.js) and writes it out in pkp/datasets layout.
 * Playwright is the runner only: the spec files under dataset/apps/<app>/
 * are the build's stages, run in the order of their file names by one
 * worker, without retries, stopping at the first fault. `--grep <stage>`
 * runs a slice (with DATASET_RESUME=1, on what a kept run left).
 *
 * No test lock: like a probe the build has its own port and database,
 * but it shares the cores. Builds that share a mail catcher run one at a
 * time: an invitation mail is told from another build's by recipient,
 * time and invitation ID only.
 */
'use strict';
const path = require('path');
const {defineConfig} = require('@playwright/test');
const {phpServerCommand, phpServerReadyUrl} = require('../../shared/playwright/php-server.js');
const {resolveRun, buildEnv} = require('./install.js');

function defineDatasetConfig(appName) {
    process.env.DATASET_APP = appName; // global-setup.js and global-teardown.js resolve the same run
    const testDir = path.join(__dirname, '..', 'apps', appName);
    // A listing for the overview page (bin/dataset-describe.js): the spec files alone, no install.
    if (process.env.DATASET_OVERVIEW) return defineConfig({testDir});
    require('../../shared/playwright/mailpit.js').ensureMailpit();
    const run = resolveRun(appName);
    return defineConfig({
        testDir,
        outputDir: path.join(run.runDir, 'test-results'),
        workers: 1,
        fullyParallel: false,
        retries: 0,
        maxFailures: 1,
        // A stage is many requests (the installer alone imports the ROR registry for about a minute).
        timeout: 15 * 60_000,
        reporter: [['list', {printSteps: true}]],
        globalSetup: require.resolve('./global-setup.js'),
        globalTeardown: require.resolve('./global-teardown.js'),
        use: {
            app: appName,
            buildEnv: buildEnv(run),
            // Every request of a failed stage, in the trace viewer.
            trace: 'retain-on-failure',
        },
        webServer: {
            command: phpServerCommand({appRoot: run.app.root, port: run.port, logFile: run.serverLog}),
            url: phpServerReadyUrl(run.port),
            reuseExistingServer: false,
            timeout: 30_000,
            env: {PKP_CONFIG_FILE: run.configFile},
        },
    });
}

module.exports = {defineDatasetConfig};
