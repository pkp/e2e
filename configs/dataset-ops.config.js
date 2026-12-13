/**
 * @file configs/dataset-ops.config.js
 *
 * The ops dataset build (dataset/README.md): PKP's default test dataset on a
 * scratch install, with Playwright as the runner.
 */
module.exports = require('../dataset/lib/config.js').defineDatasetConfig('ops');
