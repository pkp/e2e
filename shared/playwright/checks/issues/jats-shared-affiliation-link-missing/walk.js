// Issue report docs/issues/pkp-lib-14143-jats-shared-affiliation-link-missing.md (pkp-lib#14143, the
// missing link): when contributors share an affiliation, the generated JATS XML links only the first
// of them to it.
//
// Takes the report's Steps on PKP's default test dataset (OJS only: the other apps have no
// "JATS XML" page): dbarnes opens "JATS XML" of submission 8, whose two contributors are both at
// Indiana University; then, on submission 11, whose two are both at Stanford University, gives the
// second one an affiliation of their own beside it, and opens "JATS XML" again.
//
// WALK=steps (default) takes the steps. WALK=nb is the neighbour check for the fix trial: the
// "JATS XML" of submissions 4 (two affiliations, not shared), 1 (contributors without one) and 20 as
// the dataset holds them, of 4 again once its first contributor holds one affiliation twice, and of 8
// once its second contributor has a "Homepage URL" (on 3.5 the XML's <uri> repeats a token).
// WALK=ror: on submission 4 the first contributor also picks "University of Victoria" from the
// registry's suggestions (needs api.ror.org), the name the second one holds as typed text.
// Each XML is written whole beside the records. Reset the dataset fleet before each walk.
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs \
//     shared/playwright/checks/issues/jats-shared-affiliation-link-missing/walk.js
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 … ; WALK=nb PROBE_RUN=nb-in … (fix applied), nb-out (reverted)
'use strict';
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, note, outFile, serverLog} = require('../../../probe');
const L = require('./lib');

const MODE = process.env.WALK || 'steps';

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    if (app.name !== 'ojs') {
        console.log(`[fact] ${app.name}: no "JATS XML" page; skipped`);
        return;
    }
    const facts = {mode: MODE, app: app.name, line: app.line || 'main'};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[fact] ${k}: ${JSON.stringify(v)}`);
    };
    const log = serverLog(app);
    const from = log.mark();
    const {page, close} = await launch(app);
    const wf = L.workflowFrame(page, app);
    const KEY = `aff-${MODE}`;
    const jatsOf = async (id, label) => {
        await L.openWorkflow(app, page, id);
        const {xml, ...jats} = await L.openJats(page, app);
        fs.writeFileSync(outFile(`${KEY}-${label}.xml`), xml || '');
        fact(label, jats);
        record(`${KEY}-${label}`, await screen(page));
        await shot(page, `${KEY}-${label}`).catch(() => {});
    };
    const add = async (id, contributor, name, opts) => {
        const opened = await L.openContributors(page, wf, id);
        fact(`sub${id}-contributors`, opened);
        fact(`sub${id}-affiliation`, await L.addAffiliation(page, wf, contributor, name, opts));
        record(`${KEY}-sub${id}-contributors`, await screen(page));
    };
    try {
        await signIn(page, 'dbarnes');
        if (MODE === 'steps') {
            await jatsOf(8, 'sub8');
            await add(11, 'Margaret Morse', 'Design Institute lt30e');
            await jatsOf(11, 'sub11');
        } else if (MODE === 'ror') {
            await add(4, 'Craig Montgomerie', 'University of Victoria', {ror: true});
            await jatsOf(4, 'sub4');
        } else {
            for (const id of [4, 1, 20]) await jatsOf(id, `sub${id}`);
            await add(4, 'Craig Montgomerie', 'University of Alberta');
            await jatsOf(4, 'sub4-twice');
            await L.openContributors(page, wf, 8);
            fact('sub8-homepage', await L.setHomepage(page, wf, 'Frank van Laerhoven', 'https://example.org/fvl'));
            await jatsOf(8, 'sub8-homepage');
        }
    } catch (e) {
        fact('error', String(e.stack || e.message).slice(0, 800));
        note(`${app.name} ${KEY}: ${facts.error.split('\n')[0]}`);
        record(`${KEY}-error`, await screen(page).catch(() => ({url: page.url()})));
        await shot(page, `${KEY}-error`).catch(() => {});
    } finally {
        fact('server log', log.since(from));
        record(`${KEY}-facts`, facts);
        await close();
    }
});
