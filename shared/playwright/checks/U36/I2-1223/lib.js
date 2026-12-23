// Helpers of check.js here (U36/I2-1223). Requiring this file runs nothing.
const fs = require('fs');
const path = require('path');
const {screen, shot, record, outFile} = require('../../../probe');

const T = 45_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** A part's recorder: numbered snapshots, facts in outFile('<part>-facts.json'), steps that never throw. */
function recorder(app, part) {
    const facts = {part, app: app.name, run: process.env.PROBE_RUN || null, startedAt: new Date().toISOString(), errors: []};
    let n = 0;
    const save = () => fs.writeFileSync(outFile(`${part}-facts.json`), JSON.stringify(facts, null, 2));
    return {
        facts,
        save,
        async snap(page, name) {
            n += 1;
            const file = `${part}-${String(n).padStart(2, '0')}-${name}`;
            const s = await screen(page);
            record(file, s);
            await shot(page, file, {viewport: true}).catch(() => {});
            return {file, s};
        },
        async step(name, fn) {
            try {
                const out = await fn();
                facts[name] = out === undefined ? 'done' : out;
                console.log(`[${part} ${app.name}] ${name}: ${JSON.stringify(facts[name]).slice(0, 1800)}`);
                return out;
            } catch (e) {
                const text = flat((e && e.message) || e, 700);
                facts.errors.push({step: name, error: text});
                console.log(`[${part} ${app.name}] ${name}: ERROR ${text}`);
                return null;
            } finally {
                save();
            }
        },
    };
}

/** A small real PDF under any name, for setInputFiles(). */
const pdf = (app, name) => ({name, mimeType: 'application/pdf', buffer: fs.readFileSync(path.join(app.suiteDir, 'fixtures', 'files', app.name === 'ops' ? 'preprint.pdf' : 'article.pdf'))});

/**
 * Press something that downloads: the name the browser saves the file under, and the header it was
 * read from. `act` is the press; the response is taken in any tab of the context.
 */
async function pressDownload(page, act) {
    const {captureDownload} = require('../../../pages/SubmissionFilesPages.js');
    const heads = [];
    const on = (r) => {
        const cd = r.headers()['content-disposition'];
        if (cd) heads.push(cd);
    };
    page.context().on('response', on);
    try {
        const {download, newTab} = await captureDownload(page, act, {timeout: T});
        return {savedAs: download.suggestedFilename(), header: heads[heads.length - 1] || null, newTab, download};
    } finally {
        page.context().off('response', on);
    }
}

module.exports = {T, sleep, flat, recorder, pdf, pressDownload};
