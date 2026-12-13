/**
 * @file dataset/lib/global-teardown.js
 *
 * After a dataset build: the dataset in pkp/datasets layout when the
 * build completed, and the scratch install's end (dataset/lib/install.js).
 */
'use strict';
const {resolveRun, finish} = require('./install.js');

module.exports = () => finish(resolveRun(process.env.DATASET_APP));
