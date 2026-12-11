/**
 * @file dataset/apps/ojs/60-submissions/ZwoodsSubmission.spec.js
 *
 * ZwoodsSubmission.cy.js, submitted through the data suite's API path.
 */
'use strict';
const {test} = require('../../../lib/test.js');
const {submitWithApi, standardWorkflow, aboutSubmission} = require('./common.js');

const SUBMISSION = {
    author: {
        username: 'zwoods',
        givenName: 'Zita',
        familyName: 'Woods',
        affiliation: 'CUNY',
        country: 'US',
    },
    section: 'Reviews',
    title: 'Finocchiaro: Arguments About Arguments',
    abstract: 'None.',
};

test(
    'zwoods',
    aboutSubmission(SUBMISSION, {
        ends: 'Copyediting',
        story:
            '`zwoods` submits to the Reviews section (so its editors are `dbarnes` and `minoue`) through the API path. ' +
            '`dbarnes` sends it for review to `phudson` and `amccrae`, accepts it before either responds and assigns copyeditor `svogt`.',
    }),
    async ({b}) => {
        await submitWithApi(b, SUBMISSION);
        await standardWorkflow(b, SUBMISSION, {
            reviewers: ['Paul Hudson', 'Aisla McCrae'],
            copyeditor: 'Sarah Vogt',
        });
    },
);
