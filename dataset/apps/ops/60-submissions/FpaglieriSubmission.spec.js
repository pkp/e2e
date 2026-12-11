/**
 * @file dataset/apps/ops/60-submissions/FpaglieriSubmission.spec.js
 *
 * FpaglieriSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {test} = require('../../../lib/test.js');
const {posted} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'fpaglieri',
        givenName: 'Fabio',
        familyName: 'Paglieri',
        affiliation: 'University of Rome',
        country: 'IT',
    },
    section: 'Preprints',
    title: 'Hansen & Pinto: Reason Reclaimed',
    abstract: 'None.',
};

test('fpaglieri', ...posted(SUBMISSION, 'Its title holds a bare "&".'));
