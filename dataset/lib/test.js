/**
 * @file dataset/lib/test.js
 *
 * Playwright as the builder's runner. Nothing here tests the app: a
 * "test" is a stage of the build, the files run in the order of their
 * names with one worker, and the first fault stops the run
 * (dataset/lib/config.js). No browser is started; every request goes
 * through Playwright's request client.
 *
 *   test('ccorino', about({story, submission?}), async ({b}) => {…});
 *
 * declares a stage. Its title is the stage's name (`--grep` picks it).
 * `story` says in plain English what the stage leaves behind, and a
 * stage that makes a submission names it in `submission: {author, title,
 * ends}` (the author's username, the title as submitted, the final stage
 * and status in the words of docs/process/dataset.md). A later stage
 * without `submission` continues the submission before it. Both travel
 * as the test's annotations: the HTML report shows them, and the app's
 * overview page is made from them (dataset/lib/overview.js).
 *
 * `b` is the run's Builder (dataset/lib/pkp.js), one for the whole build.
 */
'use strict';
const path = require('path');
const {test: base} = require('@playwright/test');
const {Builder} = require('./pkp.js');

/** Every app's context has this path. */
const CONTEXT = 'publicknowledge';

const test = base.extend({
    // The app and the build's environment (dataset/lib/config.js sets both).
    app: ['ojs', {option: true, scope: 'worker'}],
    buildEnv: [{}, {option: true, scope: 'worker'}],
    b: [
        async ({playwright, app, buildEnv}, use) => {
            const b = new Builder({app, env: buildEnv, filesDir: path.join(__dirname, '..', 'files'), playwright});
            b.context = CONTEXT;
            await use(b);
            await b.dispose();
        },
        {scope: 'worker'},
    ],
});

/** A stage's description, as the details of its test. */
function about({story, submission}) {
    if (!story) throw new Error('a stage needs a story');
    const annotation = [{type: 'story', description: story}];
    if (submission) {
        const {author, title, ends} = submission;
        if (!author || !title || !ends) throw new Error(`a stage's submission needs author, title and ends (${title || author || story})`);
        annotation.push({type: 'submission', description: title}, {type: 'author', description: author}, {type: 'ends in', description: ends});
    }
    return {annotation};
}

module.exports = {test, about, CONTEXT};
