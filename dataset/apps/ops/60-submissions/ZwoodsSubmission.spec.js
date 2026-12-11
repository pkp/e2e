/**
 * @file dataset/apps/ops/60-submissions/ZwoodsSubmission.spec.js
 *
 * ZwoodsSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {test} = require('../../../lib/test.js');
const {posted} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'zwoods',
        givenName: 'Zita',
        familyName: 'Woods',
        affiliation: 'CUNY',
        country: 'US',
    },
    section: 'Preprints',
    title: 'Finocchiaro: Arguments About Arguments',
    abstract: 'None.',
    keywords: ['education', 'citizenship'],
};

test('zwoods', ...posted(SUBMISSION));
