// Issue report docs/issues/U09-A4-A13-custom-block-stuck-with-unusable-name.md (U09 A4, A13):
// the report's Steps to reproduce, walked through the screens on PKP's
// default test dataset (a dataset fleet, harness.md "Dataset fleets"), as `rvaca`.
// The kit builds nothing; everything goes through the screens. Three modes, each on a freshly
// reset fleet, since only a journal's first block without a name is stuck:
//   (no MODE)     1–7. ticks "Custom Block Manager", adds "News 2026 & Events", presses the row's
//                 "Edit" and "Delete", ticks it under "Sidebar"; 8. the same for each name of
//                 SIGNS, and "Our Partners" as the control; 9–13. in French, adds "Our Library"
//                 in the English "Block Name" only, back in English the list's row, then
//                 "Sidebar"; a second block named in English only in French is part of 11
//   MODE=spaces   14–15. a "Block Name" of three spaces in the English interface, the list,
//                 "Sidebar"; then a second one, and a block with both boxes filled, in French
//   MODE=noforms  the reach: French unticked under "Forms" (Setup › "Languages"), then a block
//                 added in the French interface
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> [MODE=spaces|noforms] node bin/probe.js all shared/playwright/checks/issues/custom-block-stuck-with-unusable-name/walk.js
// Run (3.5):    the same with PKP_E2E_LINE=stable-3_5_0 in front of both, and PROBE_RUN=r35
// Facts: .reports/<feature>/<id>/a4a13-<mode>[-<run>]-<app>.json
const {forEachApp, launch, signIn, screen, shot, record} = require('../../../probe');
const L = require('./lib');

const MODE = process.env.MODE || 'steps';
/** Step 8's names, as typed; NAMES='Q/A|Fees?' walks fewer of them (a fix trial, which holds the checkout). */
const SIGNS = process.env.NAMES ? process.env.NAMES.split('|') : ['Q/A', 'Partners (EU)', "Editor's picks", 'Fees?', '50% off', 'Call for papers!', 'Contact: us', 'v1.2 notes',
    'Books, journals', 'Editor\u2019s picks', 'News 2026 \u2013 Events'];

forEachApp(async (app) => {
    const ctx = app.contextPath;
    const fact = (k, v) => { record(`a4a13-${MODE}`, {[k]: v}, {merge: true}); console.log('[walk]', app.name, k, JSON.stringify(v).slice(0, 700)); };
    const snap = async (page, name) => { record(name, await screen(page)); await shot(page, name).catch(() => {}); };
    const {page} = await launch(app);
    const errs = L.scriptErrors(page);

    /** Open "Manage Custom Blocks" on a fresh page; the rows, and the script errors of the list's load. */
    const list = async (locale = 'en') => {
        await L.openPlugins(app, page, locale);
        const mark = errs.length;
        const rows = await L.openManager(page);
        return {rows, scriptErrors: errs.slice(mark)};
    };
    /** "Sidebar" on a fresh page: the entry with this value, ticked and saved. */
    const place = async (value) => {
        const entry = (await L.openSidebarList(app, page, ctx)).filter((o) => o.value === value);
        return entry.length ? {entry, ...await L.placeAndRead(page, [value])} : {entry};
    };
    /** A listed row's "Edit" and "Delete" (each pressed on a fresh list), then "Sidebar". */
    const tryBlock = async (row) => {
        const o = {row};
        if (row.arrow) {
            await list();
            o.edit = await L.pressRowAction(page, row.name, 'Edit', errs);
            await list();
            o.delete = await L.pressRowAction(page, row.name, 'Delete', errs);
        }
        o.sidebar = await place(row.name);
        return o;
    };
    /** "Add Block" on the open list; the row it brought. */
    const add = async (name, content, french) => {
        const before = (await L.managerRowsFull(page)).map((r) => r.name);
        const r = await L.addBlock(page, name, content, french);
        return {typed: name, french, status: r.status, boxes: r.boxes, row: r.rows.find((x) => !before.includes(x.name)) || null};
    };

    await signIn(page, 'rvaca');                                                    // 1
    await L.openPlugins(app, page);
    fact('2-enable', await L.enablePlugin(page));                                    // 2

    if (MODE === 'steps') {
        // A name with "&", then the other signs; "Our Partners" is the control
        for (const [i, name] of ['News 2026 & Events', ...SIGNS, 'Our Partners'].entries()) {  // 3–8
            await list();
            const added = await add(name, 'Dates');
            const step = i === 0 ? '4-7' : `8-${String(i).padStart(2, '0')}`;
            if (i === 0) { fact('4-list-load', (await list()).scriptErrors); await snap(page, 'a13-4-added'); }
            fact(`${step} ${name}`, {...added, ...await tryBlock(added.row)});
            if (i === 0) await snap(page, 'a13-7-sidebar');
        }

        // A name typed in English only by a manager working in French
        await L.openPlugins(app, page);
        await L.changeLanguage(page, /^\s*français\s*$/i, 'fr_CA');                  // 9
        await list('fr_CA');                                                         // 10
        fact('11-add-in-french', await add('Our Library', 'Opening hours'));          // 11
        await snap(page, 'a4-11-added-fr');
        await list('fr_CA');
        const second = await add('Our Readers', 'Reader list');
        fact('11-second-in-french', second);
        await L.openPlugins(app, page, 'fr_CA');
        await L.changeLanguage(page, /^\s*English\s*$/, 'en');
        const seen = await list();                                                   // 12
        fact('12-list-en', seen.rows);
        await snap(page, 'a4-12-list');
        for (const [step, row] of [['13-first', seen.rows.find((r) => r.name === '')], ['12-second', second.row]]) {
            if (row) fact(`${step}-tried`, await tryBlock(row));                      // 13
            await snap(page, `a4-${step}-sidebar`);
        }
    }

    if (MODE === 'spaces') {
        await list();
        const one = await add('   ', 'Dates');                                       // 14
        fact('14-add-spaces', one);
        await snap(page, 'a4-14-spaces');
        fact('15-tried', await tryBlock(one.row));                                   // 15
        await snap(page, 'a4-15-sidebar');
        await list();
        const two = await add('    ', 'More dates');
        fact('second-spaces', {...two, ...await tryBlock(two.row)});
        // Control: the French interface with the French box filled too
        await L.openPlugins(app, page);
        await L.changeLanguage(page, /^\s*français\s*$/i, 'fr_CA');
        await list('fr_CA');
        const both = await add('Our Library', 'Opening hours', 'Notre collection');
        await L.openPlugins(app, page, 'fr_CA');
        await L.changeLanguage(page, /^\s*English\s*$/, 'en');
        fact('control-both-boxes', {...both, ...await tryBlock(both.row)});
    }

    if (MODE === 'noforms') {
        fact('languages', await L.untickForms(app, page, 'fr_CA'));
        await L.openPlugins(app, page);
        await L.changeLanguage(page, /^\s*français\s*$/i, 'fr_CA');
        await list('fr_CA');
        const only = await add('Our Library', 'Opening hours');
        fact('add-in-french', only);
        await snap(page, 'a4-noforms-added-fr');
        await list('fr_CA');
        fact('second-in-french', await add('Our Readers', 'Reader list'));
        await L.openPlugins(app, page, 'fr_CA');
        await L.changeLanguage(page, /^\s*English\s*$/, 'en');
        fact('first-tried', await tryBlock(only.row));
    }
    fact('scriptErrors-all', [...new Set(errs)]);
});
