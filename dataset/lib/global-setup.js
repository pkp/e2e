/**
 * @file dataset/lib/global-setup.js
 *
 * Before a dataset build: the scratch install (dataset/lib/install.js).
 */
'use strict';
const {resolveRun, prepare} = require('./install.js');

module.exports = () => prepare(resolveRun(process.env.DATASET_APP));
