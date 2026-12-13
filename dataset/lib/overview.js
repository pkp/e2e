/**
 * @file dataset/lib/overview.js
 *
 * A Playwright reporter that turns an app's stages into its overview
 * page (dataset/lib/describe.js), from a listing: nothing is built.
 * bin/dataset-describe.js runs it; DATASET_OVERVIEW says what to do with
 * the page: `print` it, `write` dataset/apps/<app>/README.md, or `check`
 * that the committed page is current (the run fails when it is not).
 */
'use strict';
const path = require('path');
const describe = require('./describe.js');

class Overview {
    onBegin(config, suite) {
        const of = (test, type) => (test.annotations.find((a) => a.type === type) || {}).description;
        this.stages = suite
            .allTests()
            .filter((test) => of(test, 'story'))
            .sort((a, b) => (a.location.file === b.location.file ? a.location.line - b.location.line : a.location.file < b.location.file ? -1 : 1))
            .map((test) => ({
                name: test.title,
                story: of(test, 'story'),
                submission: of(test, 'submission') && {author: of(test, 'author'), title: of(test, 'submission'), ends: of(test, 'ends in')},
            }));
    }

    onEnd() {
        const app = process.env.DATASET_APP;
        const mode = process.env.DATASET_OVERVIEW || 'print';
        if (mode === 'write') {
            console.log(`wrote ${path.relative(process.cwd(), describe.writePage(app, this.stages))}`);
        } else if (mode === 'check') {
            if (describe.pageIsCurrent(app, this.stages)) return;
            console.error(`dataset/apps/${app}/README.md does not match the spec files; regenerate it with: npm run dataset-describe -- ${app} --write`);
            return {status: 'failed'};
        } else {
            process.stdout.write(describe.describe(app, this.stages));
        }
    }

    printsToStdio() {
        return true;
    }
}

module.exports = Overview;
