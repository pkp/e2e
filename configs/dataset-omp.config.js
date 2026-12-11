/**
 * @file configs/dataset-omp.config.js
 *
 * The omp dataset build (dataset/README.md): PKP's default test dataset on a
 * scratch install, with Playwright as the runner.
 */
module.exports = require('../dataset/lib/config.js').defineDatasetConfig('omp');
