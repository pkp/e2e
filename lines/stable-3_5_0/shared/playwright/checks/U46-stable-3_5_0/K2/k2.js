// U46 "Galleys" on stable-3_5_0, claim check chunk K2: the galley window (adding, remote galleys, "URL Path", editing,
// the read-only window, leaving) and the settings that change it.
// Spec: lines/stable-3_5_0/docs/specs/U46-galleys.md, Fields "The "Create New Galley" window and the "Edit Metadata" tab",
// Rules 2, 4, 5, 6, 7, Settings bullets 1 to 3; register A1, A6, A8, retired A2, A3, A9; notes td8, td9, td11, td12, td20, td21.
//
// Every part seeds a scratch journal, press or preprint server of its own and changes nothing else, so parts run alone and
// in any order; no state file, no other script. Helpers: ./lib.js, which builds on ../../U36-stable-3_5_0/K2/lib.js.
//   create    "Add galley": the fields, an empty label, the box's toggling, each way out, a first upload  (ojs, ops)
//   bare      a galley left without a file; its menu, "Change File", "Edit" › "Save"; "Dependent Files"   (ojs, ops)
//   undone    the upload wizard's "Cancel" after a file was uploaded, by step; what is left, used on      (ojs, ops)
//   remote    remote galleys added, edited, made local; a galley with a file made remote and back; readers (ojs, ops)
//   path      "URL Path" refused and accepted; when the red notices show                                   (ojs, ops)
//   limits    long and odd values in the boxes                                                            (ojs, ops)
//   leave     each way out of "Edit" and "Create New Galley", caret in and out; the two tabs              (ojs, ops)
//   langs     the "Language" list and what it arrives on, by journal language, submission and screen      (ojs, ops)
//   version   the same path on two versions                                                               (ojs, ops)
//   levels    "Edit" by account; the Moderator's and the Author's read-only window; the older list        (ojs, ops)
//   settings  "Enable for Galleys", "URN", "Submission Languages" switched on the screens                 (ojs, ops)
//   made      a journal made on "Create Journal": the three settings and the window                      (ojs, ops)
//   more      Escape by where the caret is; values too long in "Create New Galley"; the box ticked with no address (ojs, ops)
//   order     the arrows' ends, "Save Order", and a refused "URL Path" before "Save Order" and "Delete"   (ojs, ops)
//   xml       "Dependent Files" in the "Edit" of an XML, HTML, text and picture galley                    (ojs, ops)
//   press     "Add publication format" with an address without "https://"; the Publisher ID boxes         (omp)
// Run (twice, s1 then s2; PART=a,b for some of them; default all the app has):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U46-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=create,bare \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U46-stable-3_5_0/K2/k2.js
// Outputs: .reports/U46-stable-3_5_0/ccK2/<part>-facts-<run>-<app>.json, the snapshots <part>-<screen>-<run>-<app>.json and
// .png. No assertions: the script records, the reader judges.
const {forEachApp, tag} = require('../../../probe');
const L = require('./lib');
const {fact, sect, part, snap, sleep, idle, flat, named, words, journal, submission, person, gm, frame, openGalleys, rows, menu, linkOf, serves, form, topWin, box, add, edit, look, type, remote, act, press, save, wizard, wizCancel, wizClose, uploadAll, dash, reload, reader, loc, wiz, attach, pick, next, closeActor} = L;

const ALL = ['create', 'bare', 'undone', 'remote', 'path', 'limits', 'leave', 'langs', 'version', 'levels', 'settings', 'made', 'more', 'order', 'xml', 'press'];
const WANTED = process.env.PART ? process.env.PART.split(',') : ALL;

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs'; const isOPS = app.name === 'ops'; const isOMP = app.name === 'omp';
    const W = words(app); const parts = {}; const f = (n) => named(app, n);
    const PDF = {label: 'PDF', file: isOPS ? 'preprint.pdf' : 'article.pdf'}; const HTML = {label: 'HTML', file: isOPS ? 'preprint.html' : 'article.html'};
    const errors = (s) => s.errors;

    // =======================================================================================
    parts.create = async () => {
        const j = await journal(app, 'a'); const s = await submission(app, j, 'a1'); const a = await person(app, j, 'mgr'); await openGalleys(a, s.id);
        await sect('window', async () => {
            await snap(a.page, 'page-empty'); fact('page, empty', {rows: await rows(a), buttons: await gm(a).getByRole('button').allInnerTexts()});
            await add(a); fact('window', await look(a, 'window'));
            for (const [n, l] of [['"Galley Label"', box(a, 'label')], ['"Language"', box(a, 'locale')], ['the separate-website box', box(a, 'remotelyHostedContent')], ['"URL Path"', box(a, 'urlPath')], ['"URL of remotely-hosted content"', box(a, 'urlRemote')], ['"Save"', form(a).getByRole('button', {name: 'Save', exact: true})], ['"Cancel"', form(a).getByRole('link', {name: 'Cancel', exact: true})]]) await loc(a.page, `Create New Galley › ${n}`, l);
            fact('"Save", label empty', {...(await save(a)), errors: errors(await look(a, 'label-empty'))});
        });
        await sect('the box', async () => {
            await type(a, 'urlPath', 'abc'); await remote(a, true); const o = {ticked: (await look(a, 'ticked')).fields}; await type(a, 'urlRemote', 'https://example.org/x'); await remote(a, false); o.unticked = (await look(a, 'unticked')).fields; await remote(a, true); o.again = (await look(a)).fields; fact('toggled', o);
        });
        await sect('ways out', async () => {
            const o = {}; const again = async () => { const r = await reload(a); return {rows: r.rows, notices: r.notices, asked: r.asked}; };
            await openGalleys(a, s.id); await add(a); o['Close, nothing changed'] = {...(await act(a, () => press.close(a), {wait: 2600})), then: await again()};
            await add(a); await type(a, 'label', 'Typed'); o['Close, label typed, "Cancel"'] = await act(a, () => press.close(a), {answer: 'dismiss'}); o['its label then'] = await box(a, 'label').inputValue().catch(() => null); o['Close, label typed, "OK"'] = {...(await act(a, () => press.close(a), {wait: 2600})), then: await again()};
            await add(a); await type(a, 'label', 'Refused'); await type(a, 'urlPath', '123'); o['"Save" refused'] = {...(await save(a)), errors: errors(await look(a, 'refused'))}; o['Close after the refusal'] = {...(await act(a, () => press.close(a), {wait: 2600})), then: await again()};
            await add(a); await type(a, 'label', 'Cancelled'); o['Cancel, label typed'] = {...(await act(a, () => press.cancel(a), {wait: 2600})), then: await again()};
            await add(a); await remote(a, true); o['Close, the box ticked only, "OK"'] = await act(a, () => press.close(a), {wait: 2200});
            fact('ways out', o);
        });
        await sect('a file', async () => {
            await openGalleys(a, s.id); await add(a); await type(a, 'label', 'PDF'); fact('"Save"', await save(a)); fact('wizard', await wizard(a, 'wizard')); fact('"Complete"', await uploadAll(a, f('first.pdf'), W.main)); await snap(a.page, 'listed');
            const now = await linkOf(a, 'PDF'); fact('its row', {menu: await menu(a, 'PDF'), link: now, serves: await serves(a, now), reloaded: (await reload(a)).rows});
        });
    };

    // =======================================================================================
    parts.bare = async () => {
        const j = await journal(app, 'b'); const s = await submission(app, j, 'b1', {galleys: [PDF, HTML]}); const a = await person(app, j, 'mgr'); const o = {}; await openGalleys(a, s.id); fact('seeded rows', await rows(a));
        await sect('left unfinished', async () => {
            for (const [n, how] of [['Closed', wizClose], ['Cancelled', wizCancel]]) { await openGalleys(a, s.id); await add(a); await type(a, 'label', n); await save(a); await wizard(a); o[n] = await how(a, `left-${n}`); o[`${n}, reloaded`] = (await reload(a)).rows; o[`${n}, menu`] = await menu(a, n); }
            fact('left', o);
        });
        await sect('"Change File" on it', async () => { await openGalleys(a, s.id); await menu(a, 'Closed', 'Change File'); fact('"Change File" wizard', await wizard(a, 'bare-changefile')); fact('its "Close"', await wizClose(a)); });
        await sect('"Edit" › "Save" on it', async () => {
            await openGalleys(a, s.id); await edit(a, 'Closed'); fact('its "Edit"', await look(a, 'bare-edit')); await type(a, 'label', 'Renamed'); fact('"Save"', await save(a)); fact('the wizard after it', await wizard(a, 'bare-edit-wizard')); fact('"Cancel"', await wizCancel(a, 'bare-after')); fact('reloaded', (await reload(a)).rows);
            await edit(a, 'Renamed'); fact('unchanged "Save"', await save(a)); fact('its wizard, uploaded', await uploadAll(a, f('late.pdf'), W.main)); fact('then', {rows: (await reload(a)).rows, menu: await menu(a, 'Renamed')});
        });
        await sect('a galley with a file', async () => { await edit(a, 'PDF'); fact('PDF "Edit"', await look(a, 'pdf-edit')); await type(a, 'label', 'PDF2'); fact('"Save", with a file', await save(a)); await sleep(3000); fact('3 s later', {rows: await rows(a), notices: await L.notices(a)}); fact('with a file, reloaded', (await reload(a)).rows); });
        await sect('HTML', async () => { await edit(a, 'HTML'); await a.page.locator('[id^="dependentFilesGridDiv"] a').first().waitFor({timeout: 15000}).catch(() => {}); await idle(a.page); fact('HTML "Edit"', await look(a, 'html-edit')); fact('its "Cancel"', await act(a, () => press.cancel(a))); });
    };

    // =======================================================================================
    parts.undone = async () => {
        const j = await journal(app, 'c'); const a = await person(app, j, 'mgr');
        for (const n of [1, 2, 3]) await sect(`step ${n}`, async () => {
            const s = await submission(app, j, `c${n}`); const o = {}; await openGalleys(a, s.id); await add(a); await type(a, 'label', 'Gone'); await save(a); await wizard(a); await pick(a, W.main); await attach(a, f(`gone-${n}.pdf`)); if (n > 1) await next(a, 2); if (n > 2) await next(a, 3);
            o.cancel = await wizCancel(a, `cancel-${n}`); await sleep(2500); o.stillOpen = await wiz(a).isVisible().catch(() => false); o.window = o.stillOpen ? await wizard(a) : null;
            if (o.stillOpen) o.close = await wizClose(a);
            o.reloaded = await reload(a); await snap(a.page, `left-${n}`); const h = await linkOf(a, 'Gone'); o.link = h; o.serves = await serves(a, h); o.menu = await menu(a, 'Gone'); fact(`"Cancel" at step ${n}`, o);
            if (n === 3) { fact('"Delete" on it', await (async () => { await menu(a, 'Gone', 'Delete'); const d = a.page.getByRole('dialog').filter({hasText: 'Are you sure you wish to delete this item?'}).last(); await d.waitFor({timeout: 15000}); const r = await act(a, () => d.getByRole('button', {name: 'OK', exact: true}).click(), {wait: 2500, label: 'left-delete'}); return {...r, reloaded: (await reload(a)).rows}; })()); return; }
            await menu(a, 'Gone', 'Change File'); await sleep(1200); await idle(a.page); const shown = await wizard(a, `left-changefile-${n}`); const p = {shown, top: shown ? null : flat(await topWin(a).innerText().catch(() => null), 400)};
            if (shown) { p.done = await uploadAll(a, f(`back-${n}.pdf`), shown.component ? W.main : null).catch((e) => ({failed: flat(e.message, 300)})); p.reloaded = (await reload(a)).rows; p.serves = await serves(a, await linkOf(a, 'Gone')); }
            fact(`"Change File" on what is left, step ${n}`, p);
            await openGalleys(a, s.id); await edit(a, 'Gone'); fact(`"Edit" › "Save" then, step ${n}`, await save(a));
        });
    };

    // =======================================================================================
    parts.remote = async () => {
        const j = await journal(app, 'd'); const s = await submission(app, j, 'd1', {galleys: [PDF]}); const p = await submission(app, j, 'd2', {galleys: [PDF], published: true}); const a = await person(app, j, 'mgr');
        await sect('added', async () => {
            await openGalleys(a, s.id); await add(a); await type(a, 'label', 'Remote'); await remote(a, true); await type(a, 'urlRemote', 'https://example.org/paper'); const r = await save(a, 'remote-saved'); await sleep(2500); fact('"Save"', {...r, wizardLater: await wiz(a).isVisible().catch(() => false)});
            fact('menu', await menu(a, 'Remote')); fact('reloaded', (await reload(a)).rows); await edit(a, 'Remote'); fact('its "Edit"', await look(a, 'remote-edit')); fact('unchanged "Save"', await save(a)); fact('menu then', await menu(a, 'Remote'));
        });
        await sect('made local', async () => {
            await edit(a, 'Remote'); await remote(a, false); fact('unticked', (await look(a, 'remote-unticked')).fields); fact('"Save", unticked', await save(a)); fact('the wizard', await wizard(a, 'local-wizard')); fact('its "Cancel"', await wizCancel(a)); fact('menu, made local', await menu(a, 'Remote')); fact('made local, reloaded', (await reload(a)).rows); await edit(a, 'Remote'); fact('made local, "Edit"', (await look(a)).fields); await act(a, () => press.cancel(a));
        });
        const toRemote = async (id, tagName) => {
            await openGalleys(a, id); const before = await rows(a); const link = await linkOf(a, 'PDF'); await edit(a, 'PDF'); await remote(a, true); await type(a, 'urlRemote', 'https://example.org/copy'); const r = await save(a, `${tagName}-to-remote`); return {before, serves: await serves(a, link), save: r, menu: await menu(a, 'PDF'), reloaded: (await reload(a)).rows};
        };
        const toLocal = async (id, tagName) => { await openGalleys(a, id); await edit(a, 'PDF'); const shown = (await look(a)).fields; await remote(a, false); const r = await save(a, `${tagName}-to-local`); const link = await linkOf(a, 'PDF'); return {shown, save: r, menu: await menu(a, 'PDF'), serves: await serves(a, link), reloaded: (await reload(a)).rows}; };
        await sect('a file made remote and back', async () => { fact('to remote', await toRemote(s.id, 'draft')); fact('to local', await toLocal(s.id, 'draft')); });
        await sect('published, readers', async () => { fact('published, to remote', await toRemote(p.id, 'published')); fact('reader, remote', await reader(app, j, p.id, 'PDF', 'reader-remote')); fact('published, to local', await toLocal(p.id, 'published')); fact('reader, local', await reader(app, j, p.id, 'PDF', 'reader-local')); });
        await sect('no "https://"', async () => {
            const o = {}; await openGalleys(a, p.id);
            for (const [l, u] of [['Bare', 'www.example.org'], ['Word', 'example']]) { await add(a); await type(a, 'label', l); await remote(a, true); await type(a, 'urlRemote', u); const r = await save(a, `bare-${l}`); await edit(a, l); o[l] = {...r, stored: (await look(a)).fields.filter((x) => /urlRemote/.test(x))}; await act(a, () => press.cancel(a)); o[`${l}, reader`] = await reader(app, j, p.id, l, `reader-${l}`); }
            await add(a); await type(a, 'label', 'Empty'); await remote(a, true); o.Empty = await save(a, 'bare-Empty'); o['Empty, wizard'] = await wizard(a); if (o['Empty, wizard']) o['Empty, its "Cancel"'] = await wizCancel(a); o['Empty, menu'] = await menu(a, 'Empty').catch((e) => flat(e.message, 200));
            await openGalleys(a, p.id); await edit(a, 'Bare'); await type(a, 'urlRemote', 'https://www.example.org/ok'); o.corrected = await save(a); o['corrected, reader'] = await reader(app, j, p.id, 'Bare', 'reader-corrected');
            await edit(a, 'Bare'); await type(a, 'urlRemote', 'example'); o['"Edit", back to a word'] = await save(a); await edit(a, 'Bare'); o['it reopened'] = (await look(a)).fields.filter((x) => /urlRemote/.test(x)); await act(a, () => press.cancel(a)); fact('no scheme', o);
        });
    };

    // =======================================================================================
    parts.path = async () => {
        const j = await journal(app, 'e'); const s = await submission(app, j, 'e1', {galleys: [PDF, HTML]}); const q = await submission(app, j, 'e2', {galleys: [PDF, HTML]}); const a = await person(app, j, 'mgr'); const o = {};
        const tryPath = async (v, label) => { await type(a, 'urlPath', v); const r = await save(a); const w = r.window ? await look(a, label) : null; return {...r, rows: undefined, under: w && w.text.replace(/^.*?URL Path/, 'URL Path').slice(0, 260), errors: w && w.errors}; };
        await sect('one refusal, then saved', async () => {
            await openGalleys(a, s.id); await edit(a, 'PDF'); o.asOpened = (await look(a, 'path-opened')).text; o['control: "ctl1"'] = await tryPath('ctl1'); o['control, reloaded'] = (await reload(a)).notices;
            await edit(a, 'PDF'); o['"123"'] = await tryPath('123', 'refused-number'); await sleep(2500); o['still nothing at the top right'] = await L.notices(a); o['then "pdf2"'] = await tryPath('pdf2'); await snap(a.page, 'notice-after-save'); o['reloaded'] = (await reload(a)).notices; await edit(a, 'PDF'); o['reopened'] = (await look(a)).fields.filter((x) => /urlPath/.test(x)); await act(a, () => press.cancel(a)); fact('one refusal', o);
        });
        await sect('two refusals, then saved', async () => { const x = {}; await edit(a, 'HTML'); x['"a/b"'] = await tryPath('a/b', 'refused-letters'); x['"pdf2", used'] = await tryPath('pdf2', 'refused-used'); x['then "html2"'] = await tryPath('html2'); await snap(a.page, 'two-notices'); x.reloaded = (await reload(a)).notices; fact('two refusals', x); });
        await sect('refused, then left', async () => {
            const x = {}; await openGalleys(a, q.id); await edit(a, 'PDF'); await tryPath('123'); x['"Cancel"'] = await act(a, () => press.cancel(a), {wait: 2500}); x['dashboard'] = (await dash(a)).notices; x['dashboard again'] = (await dash(a)).notices;
            await openGalleys(a, q.id); await edit(a, 'PDF'); x['reopened'] = (await look(a)).fields.filter((y) => /urlPath/.test(y)); await tryPath('123'); x['"Close"'] = await act(a, () => press.close(a), {wait: 2500}); x['dashboard, after "Close"'] = (await dash(a)).notices;
            await openGalleys(a, q.id); await edit(a, 'PDF'); await tryPath('123'); await type(a, 'label', 'Changed after'); x['"Close", the label changed after the refusal'] = await act(a, () => press.close(a), {answer: 'dismiss'}); if (x['"Close", the label changed after the refusal'].window) await act(a, () => press.close(a)); x['dashboard, last'] = (await dash(a)).notices;
            await openGalleys(a, q.id); await edit(a, 'PDF'); await type(a, 'label', ''); x['label emptied, "Save"'] = {...(await save(a)), errors: errors(await look(a))}; x['its "Close"'] = await act(a, () => press.close(a), {answer: 'dismiss'}); if (x['its "Close"'].window) await act(a, () => press.close(a)); x['dashboard after it'] = (await dash(a)).notices; fact('left', x);
        });
        await sect('"Create New Galley"', async () => { const x = {}; await openGalleys(a, q.id); await add(a); await type(a, 'label', 'New'); x['"123"'] = await tryPath('123', 'create-refused'); x['then "new1"'] = await tryPath('new1'); x.wizard = !!(await wizard(a, 'create-notice-wizard')); x['its "Cancel"'] = await wizCancel(a); x.reloaded = (await reload(a)).notices; fact('created', x); });
        await sect('every reason', async () => {
            const x = {}; await openGalleys(a, q.id); await edit(a, 'HTML');
            for (const v of ['0', '12.5', 'my galley', '-pdf', 'pdf-', 'pdf--x', 'pdf..x', '_x', 'épreuve', 'new1']) { x[v] = await tryPath(v); if (!x[v].window) await edit(a, 'HTML'); x[v] = {open: x[v].window, errors: x[v].errors, notices: x[v].notices}; }
            for (const v of ['pdf_v1.x-2', 'pdf2', '']) { x[`"${v}"`] = await tryPath(v); const open = x[`"${v}"`].window; if (open) break; await edit(a, 'HTML'); x[`"${v}"`] = {open, errors: x[`"${v}"`].errors, notices: x[`"${v}"`].notices.length, stored: (await look(a)).fields.filter((y) => /urlPath/.test(y))}; } fact('reasons', x);
        });
    };

    // =======================================================================================
    parts.limits = async () => {
        const j = await journal(app, 'l'); const s = await submission(app, j, 'l1', {galleys: [PDF]}); const a = await person(app, j, 'mgr'); const o = {}; const n = (c, k) => c.repeat(k);
        await openGalleys(a, s.id);
        for (const [what, name, v] of [['label "A&B <i>x</i> \'q\'"', 'label', 'A&B <i>x</i> \'q\''], ['label of spaces', 'label', '   '], ['label, 255 letters', 'label', n('L', 255)], ['label, 256 letters', 'label', n('M', 256)], ['path, 64 letters', 'urlPath', n('p', 64)], ['path, 65 letters', 'urlPath', n('r', 65)]]) await sect(what, async () => {
            await openGalleys(a, s.id); const r0 = gm(a).locator('tbody tr').first(); await r0.locator('button').filter({visible: true}).last().click(); await sleep(300); await a.page.getByRole('menuitem', {name: 'Edit', exact: true}).click(); await L.formIn(a);
            await box(a, name).fill(v); await box(a, name).blur(); await sleep(250); const r = await save(a, `limit-${what.replace(/[^a-z0-9]+/gi, '-').slice(0, 24)}`); const w = r.window ? await look(a) : null; o[what] = {...r, rows: (r.rows || []).map((x) => x.slice(0, 90)), errors: w && w.errors}; if (r.window) await act(a, () => press.close(a)); o[what].reloaded = await reload(a).then((x) => ({rows: x.rows.map((y) => y.slice(0, 90)), notices: x.notices}));
        });
        fact('limits', o);
    };

    // =======================================================================================
    parts.leave = async () => {
        const j = await journal(app, 'f', {enablePublisherId: ['galley']}); const s = await submission(app, j, 'f1', {galleys: [PDF]}); const a = await person(app, j, 'mgr');
        await sect('ways', async () => {
            const o = {};
            for (const [w, start] of [['Edit', () => edit(a, 'PDF')], ['Create', () => add(a)]]) for (const way of ['close', 'escape', 'beside']) for (const caret of ['in', 'out']) {
                await openGalleys(a, s.id); await start(); if (way === 'close' && caret === 'in') o[`${w} tabs`] = (await look(a, `opened-${w}`)).tabs; await type(a, 'label', 'Lost', {out: caret === 'out'});
                const k = `${w}, ${way}, caret ${caret}`; const r = await act(a, () => press[way](a), {answer: 'dismiss'}); o[k] = {asked: r.asked, open: r.window, label: r.window ? await box(a, 'label').inputValue() : null, sent: r.sent.filter((x) => /POST/.test(x)), errs: r.errs};
                if (r.window) { const r2 = await act(a, () => press[way](a)); o[k].thenOK = {asked: r2.asked, open: r2.window, rows: r2.rows, wizard: r2.wizard}; if (r2.window) await act(a, () => press.close(a)); } else o[k].rows = r.rows;
                if (caret === 'in') { o[k].reloaded = (await reload(a)).rows; }
            }
            fact('ways', o);
        });
        await sect('unchanged', async () => { const o = {}; for (const way of ['close', 'escape', 'beside']) { await openGalleys(a, s.id); await edit(a, 'PDF'); const r = await act(a, () => press[way](a), {answer: 'dismiss'}); o[way] = {asked: r.asked, open: r.window}; } fact('nothing changed', o); });
        await sect('"Cancel"', async () => { const o = {}; for (const caret of ['in', 'out']) { await openGalleys(a, s.id); await edit(a, 'PDF'); await type(a, 'label', 'Lost', {out: caret === 'out'}); const r = await act(a, () => press.cancel(a), {answer: 'dismiss'}); o[caret] = {asked: r.asked, open: r.window, rows: r.rows, sent: r.sent, reloaded: (await reload(a)).rows}; } fact('"Cancel"', o); });
        await sect('the page reloaded', async () => { const o = {}; for (const caret of ['in', 'out']) { await openGalleys(a, s.id); await edit(a, 'PDF'); await type(a, 'label', 'Lost', {out: caret === 'out'}); o[caret] = (await reload(a)).asked; } fact('reload', o); });
        await sect('Enter in the label', async () => { await openGalleys(a, s.id); await edit(a, 'PDF'); await type(a, 'label', 'PDF', {out: false}); fact('Enter', await act(a, () => a.page.keyboard.press('Enter'), {wait: 2500})); });
        await sect('tabs', async () => {
            const o = {}; const tabState = async () => { const w = await look(a); return {tabs: w.tabs, fields: w.fields, buttons: w.buttons}; };
            await openGalleys(a, s.id); await edit(a, 'PDF'); await type(a, 'label', 'Lost', {out: false}); o['to "Identifiers", "Cancel"'] = {...(await act(a, () => press.tab(a, 'Identifiers'), {answer: 'dismiss'})), then: await tabState()};
            o['to "Identifiers", "OK"'] = {...(await act(a, () => press.tab(a, 'Identifiers'), {label: 'identifiers'})), then: await tabState()}; o['back to "Edit Metadata"'] = {...(await act(a, () => press.tab(a, 'Edit Metadata'))), then: await tabState()};
            await act(a, () => press.tab(a, 'Identifiers')); const id = topWin(a).locator('input[name="publisherId"]').first(); const typeId = async () => { await id.click(); await a.page.keyboard.type('k2id'); await a.page.keyboard.press('Tab'); await sleep(250); };
            await typeId(); o['a typed identifier, to "Edit Metadata", "Cancel"'] = await act(a, () => press.tab(a, 'Edit Metadata'), {answer: 'dismiss'}); o['still typed'] = await id.inputValue().catch(() => null); o['a typed identifier, "Close"'] = await act(a, () => press.close(a), {answer: 'dismiss', label: 'identifiers-closed'}); if (o['a typed identifier, "Close"'].asked.length) await act(a, () => press.close(a));
            await openGalleys(a, s.id); await edit(a, 'PDF'); await act(a, () => press.tab(a, 'Identifiers')); o['reopened'] = await id.inputValue().catch(() => null);
            await typeId(); for (const way of ['escape', 'beside']) { o[`a typed identifier, ${way}`] = (({asked, window, errs}) => ({asked, window, errs}))(await act(a, () => press[way](a), {answer: 'dismiss'})); await openGalleys(a, s.id); await edit(a, 'PDF'); await act(a, () => press.tab(a, 'Identifiers')); await typeId(); }
            fact('tabs', o);
        });
        await sect('"Create New Galley" with identifiers on', async () => { await openGalleys(a, s.id); await add(a); fact('Create, tabs', (({title, tabs}) => ({title, tabs}))(await look(a))); });
    };

    // =======================================================================================
    const lang = (w) => (w.fields || []).filter((x) => /^locale/.test(x));
    const FR = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};
    parts.langs = async () => {
        const o = {}; const j = await journal(app, 'g', {context: FR}); const e = await submission(app, j, 'ge', {galleys: [PDF]}); const fr = await submission(app, j, 'gf', {locale: 'fr_CA'}); const a = await person(app, j, 'mgr');
        const created = async (x, id, opts, label) => { await openGalleys(x, id, opts); await x.page.locator('[data-cy="galley-manager"] button').last().click(); await L.formIn(x); const r = lang(await look(x, label)); await x.page.goto('about:blank'); return r; };
        await sect('English first', async () => { o['English item'] = await created(a, e.id, {}, 'en-en'); o['French item'] = await created(a, fr.id, {}, 'en-fr'); o['English item, French screens'] = await created(a, e.id, {lang: 'fr_CA'}, 'en-en-frui'); o['French item, French screens'] = await created(a, fr.id, {lang: 'fr_CA'}, 'en-fr-frui'); fact('arrives on', o); });
        await sect('changed', async () => {
            const x = {}; await openGalleys(a, e.id, {lang: 'en'}); await add(a); await type(a, 'label', 'French galley'); await box(a, 'locale').selectOption('fr_CA'); await remote(a, true); await type(a, 'urlRemote', 'https://example.org/fr'); x.added = await save(a, 'french-row');
            await edit(a, 'PDF'); await type(a, 'label', 'PDF FR'); await box(a, 'locale').selectOption('fr_CA'); x.edited = await save(a, 'language-changed'); await sleep(3000); x.later = await L.notices(a); x.reloaded = (await reload(a)).rows; fact('language saved', x);
        });
        await sect('French unticked', async () => {
            const x = {}; x.untick = await languagesToggle(a, 'fr_CA', false, 'untick'); x['English item'] = await created(a, e.id, {lang: 'en'}); await openGalleys(a, e.id); await edit(a, 'French galley'); x['the French galley\'s "Edit"'] = lang(await look(a, 'french-galley-edit')); x['French item'] = await created(a, fr.id, {}); x.retick = (await languagesToggle(a, 'fr_CA', true, 'retick')).status; fact('unticked', x);
        });
        await sect('French first', async () => {
            const k = await journal(app, 'h', {context: {...FR, primaryLocale: 'fr_CA', supportedLocales: ['fr_CA', 'en'], name: {en: 'K2 French first', fr_CA: 'K2 français'}}}); const e2 = await submission(app, k, 'he', {locale: 'en'}); const f2 = await submission(app, k, 'hf', {locale: 'fr_CA'}); const b = await person(app, k, 'mgr');
            fact('French first', {'English item': await created(b, e2.id, {lang: 'en'}, 'fr-en'), 'French item': await created(b, f2.id, {lang: 'en'}, 'fr-fr')});
        });
    };

    // =======================================================================================
    parts.version = async () => {
        const j = await journal(app, 'v'); const s = await submission(app, j, 'v1', {galleys: [{...PDF, urlPath: 'pdf'}, HTML], published: true}); const a = await person(app, j, 'mgr'); const o = {}; const path = async (l) => { await edit(a, l); const r = (await look(a)).fields.filter((x) => /urlPath/.test(x)); await act(a, () => press.cancel(a)); return r; };
        const setPath = async (l, v) => { await edit(a, l); await type(a, 'urlPath', v); const r = await save(a); const w = r.window ? errors(await look(a)) : null; if (r.window) await act(a, () => press.cancel(a)); return {open: r.window, errors: w, notices: r.notices}; };
        await openGalleys(a, s.id); o.v1 = await path('PDF'); const w = frame(a); await w.selectPage('Title & Abstract').catch(() => {}); await w.createNewVersion(); await sleep(2500); await idle(a.page); await openGalleys(a, s.id); await snap(a.page, 'version-2'); o['version 2\'s copy'] = await path('PDF'); o['its copy saved again'] = await setPath('PDF', 'pdf'); o['HTML "pdf" on version 2'] = await setPath('HTML', 'pdf');
        o['its PDF moved'] = await setPath('PDF', 'other'); o['HTML "pdf", version 1\'s PDF has it'] = await setPath('HTML', 'pdf'); o['HTML now'] = await path('HTML'); await w.chooseVersion(1); await sleep(800); o['version 1 still'] = await path('PDF'); await snap(a.page, 'version-1'); fact('versions', o);
    };

    // =======================================================================================
    parts.levels = async () => {
        const j = await journal(app, 'k', {enablePublisherId: ['galley']}); const team = isOJS ? ['se', 'le', 'pe'] : [['se', true]]; const s = await submission(app, j, 'k1', {galleys: [PDF, HTML], team});
        const who = isOJS ? ['mgr', 'ed', 'pe', 'se', 'le', 'admin'] : ['mgr', 'se', 'admin', 'au']; const o = {};
        for (const k of who) await sect(k, async () => {
            const a = await person(app, j, k); await openGalleys(a, s.id, {author: k === 'au'}); const items = await edit(a, 'PDF'); const w = await look(a, `edit-${k}`); await type(a, 'urlPath', '123'); const r = await save(a); const err = errors(await look(a)); await type(a, 'urlPath', `p-${k}`); const g = await save(a);
            o[k] = {items, title: w.title, tabs: w.tabs, fields: w.fields, buttons: w.buttons, refused: {open: r.window, errors: err, notices: r.notices}, saved: {open: g.window, notices: g.notices, wizard: g.wizard}}; await reload(a); await menu(a, 'PDF', 'Change File'); const cw = await wizard(a, `changefile-${k}`); o[k].changeFileTitle = cw && cw.title; await closeActor(a);
        });
        fact('levels', o); if (!isOPS) return;
        const readOnly = async (a, item, name) => { const x = {menu: await edit(a, 'PDF', item), window: await look(a, name)}; await act(a, () => press.tab(a, 'Identifiers')); x.identifiers = await look(a, `${name}-identifiers`); x.close = await act(a, () => press.close(a), {answer: 'dismiss'}); return x; };
        await sect('a Moderator without "Permissions"', async () => { const m = await submission(app, j, 'k2', {galleys: [PDF, HTML], team: [['se', false]]}); const a = await person(app, j, 'se'); await openGalleys(a, m.id); fact('Moderator, "Edit"', await readOnly(a, 'Edit', 'moderator')); });
        await sect('the Author, posted', async () => { const m = await submission(app, j, 'k3', {galleys: [PDF, {label: 'Far', urlRemote: 'https://example.org/far'}], published: true}); const a = await person(app, j, 'au'); await openGalleys(a, m.id, {author: true}); fact('Author, "View"', await readOnly(a, 'View', 'author')); await edit(a, 'Far', 'View'); fact('Author, "View", remote', await look(a, 'author-far')); });
        await sect('the Author, permission off', async () => { const k = await journal(app, 'm', {roles: {author: {permitMetadataEdit: false}}}); const m = await submission(app, k, 'm1', {galleys: [PDF]}); const a = await person(app, k, 'au'); await openGalleys(a, m.id, {author: true}); await edit(a, 'PDF', 'View'); fact('Author without it, "View"', await look(a, 'author-off')); });
        await sect('the older list', async () => {
            const d = await submission(app, j, 'k4', {submitted: false, galleys: [PDF]}); const a = await person(app, j, 'au'); await a.page.goto(app.url(`/index.php/${j.J}/submission?id=${d.id}`)); await idle(a.page); await a.page.locator('.pkpSteps__step__label--current').waitFor({timeout: 30000}); await idle(a.page); await sleep(800); if (!/Upload Files/.test(await a.page.locator('.pkpSteps__step__label--current').innerText())) await a.page.getByRole('button', {name: 'Continue', exact: true}).last().click(); const g = a.page.locator('[id^="component-grid-preprintgalleys"]').first(); await g.waitFor({timeout: 30000}); await idle(a.page); await snap(a.page, 'older-list');
            const l = {}; await g.getByRole('link', {name: 'Add File', exact: true}).click(); await L.formIn(a); l.add = await look(a, 'older-add'); await act(a, () => press.cancel(a)); await g.locator('tr.gridRow a.show_extras').first().click(); await sleep(500); l.actions = await g.locator('tr.row_controls a').filter({visible: true}).allInnerTexts(); await g.locator('tr.row_controls').getByRole('link', {name: 'Edit', exact: true}).first().click(); await L.formIn(a); l.edit = await look(a, 'older-edit'); fact('the older list', l);
        });
    };

    // =======================================================================================
    async function languages(a, name) {
        await a.page.goto('about:blank'); await a.page.goto(app.url(`/index.php/${a.ctx}/en/management/settings/website#setup/languages`)); await idle(a.page); await a.page.locator('#submissionLanguageGridContainer tr.gridRow').first().waitFor({timeout: 30000}); await idle(a.page); await sleep(500);
        const g = await a.page.locator('#submissionLanguageGridContainer').evaluate((c) => ({title: ((c.querySelector('h4,h3') || {}).innerText || '').trim(), head: [...c.querySelectorAll('thead th')].map((x) => x.innerText.trim()), links: [...c.querySelectorAll('a')].filter((x) => x.getClientRects().length).map((x) => x.innerText.trim()).filter(Boolean), rows: [...c.querySelectorAll('tbody tr.gridRow')].map((r) => `${r.innerText.replace(/\s+/g, ' ').trim()} ${[...r.querySelectorAll('input')].map((b) => `${(b.id.match(/-(submission\w*|default\w*|metadata\w*|\w+Primary)/i) || ['', b.type])[1]}=${b.checked}${b.disabled ? ' off' : ''}`).join(' ')}`)}));
        if (name) await snap(a.page, name); return g;
    }
    async function languagesToggle(a, code, want, name) {
        const before = await languages(a); const b = a.page.locator(`#submissionLanguageGridContainer input[type=checkbox][id*="${code}-submissionLocale"]`).first(); const o = {before, found: await b.count()};
        if (o.found && (await b.isChecked()) !== want) { const r = a.page.waitForResponse((x) => x.request().method() === 'POST' && /language/i.test(x.url()), {timeout: 10000}).catch(() => null); await b.click(); const x = await r; o.status = x && x.status(); await sleep(1200); await idle(a.page); } o.after = await languages(a, name); return o;
    }
    async function publisherId(a, tick, name) {
        await a.page.goto('about:blank'); await a.page.goto(app.url(`/index.php/${a.ctx}/en/management/settings/workflow#submission/metadata`)); await idle(a.page); const b = a.page.locator('#metadata-button'); await b.waitFor({timeout: 30000}); await b.click(); await idle(a.page); const g = a.page.getByRole('group', {name: 'Publisher ID'}); await g.waitFor({timeout: 30000});
        const boxes = async () => g.getByRole('checkbox').evaluateAll((e) => e.map((x) => `${(x.closest('label') || x.parentElement).innerText.trim()}=${x.checked}`)); const o = {boxes: await boxes()}; await snap(a.page, name);
        if (tick) { await g.getByRole('checkbox', {name: tick, exact: true}).click(); const r = a.page.waitForResponse((x) => /\/contexts\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: 30000}).catch(() => null); await a.page.locator('form').filter({has: g}).getByRole('button', {name: 'Save', exact: true}).click(); const x = await r; o.status = x && x.status(); await sleep(1200); o.after = await boxes(); } return o;
    }
    async function plugins(a, name) {
        await a.page.goto('about:blank'); await a.page.goto(app.url(`/index.php/${a.ctx}/en/management/settings/website#plugins`)); await idle(a.page); await a.page.locator('#pluginGridContainer tr.gridRow').first().waitFor({timeout: 45000}); await idle(a.page); await sleep(500);
        const r = await a.page.locator('#pluginGridContainer').evaluate((c) => { const all = [...c.querySelectorAll('tr.gridRow')]; const u = all.filter((x) => /urn/i.test(x.id) || /\bURN\b/.test(x.innerText)); return {plugins: all.length, urn: u.map((x) => `${x.innerText.replace(/\s+/g, ' ').trim().slice(0, 160)} enabled=${(x.querySelector('input[type=checkbox]') || {}).checked}`)}; }); if (name) await snap(a.page, name); return r;
    }
    async function urnSettings(a, name) {
        await plugins(a); const row = a.page.locator('#pluginGridContainer tr.gridRow[id*="urnpubidplugin"]').first(); await row.locator('a.show_extras').click(); await sleep(500); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Settings', exact: true}).click(); const fm = a.page.locator('form#urnSettingsForm'); await fm.waitFor({timeout: 30000}); await idle(a.page); await sleep(500); await snap(a.page, name);
        const read = () => fm.locator('input[type=checkbox]').evaluateAll((e) => e.map((x) => `${x.name} "${(x.closest('label') || x.parentElement).innerText.replace(/\s+/g, ' ').trim()}"=${x.checked}`)); return {fm, boxes: await read()};
    }
    const windowTabs = async (a, id, name) => { await openGalleys(a, id); const x = await edit(a, 'PDF'); const w = await look(a, name); return {items: x, title: w.title, tabs: w.tabs}; };
    const URN = (galley, on = true) => ({plugins: {urnpubidplugin: {enabled: on, settings: {urnPrefix: 'urn:nbn:de:0000-', urnResolver: 'https://nbn-resolving.de/', urnNamespace: 'urn:nbn:de', urnCheckNo: false, urnSuffix: 'default', enablePublicationURN: true, enableIssueURN: false, enableRepresentationURN: galley}}}});
    parts.settings = async () => {
        const j = await journal(app, 'n'); const s = await submission(app, j, 'n1', {galleys: [PDF]}); const a = await person(app, j, 'mgr');
        await sect('bullet 1', async () => { const o = {before: await windowTabs(a, s.id, 'pid-off')}; o.settings = await publisherId(a, 'Enable for Galleys', 'publisher-id'); o.after = await windowTabs(a, s.id, 'pid-on'); fact('"Enable for Galleys"', o); });
        await sect('bullet 2', async () => {
            const o = {fresh: await plugins(a, 'plugins')};
            if (isOJS) { const k = await journal(app, 'o', URN(false)); const t = await submission(app, k, 'o1', {galleys: [PDF]}); const b = await person(app, k, 'mgr'); o['on, "Galleys" unticked'] = await windowTabs(b, t.id, 'urn-off'); const u = await urnSettings(b, 'urn-settings'); o.boxes = u.boxes; await u.fm.locator('input[name="enableRepresentationURN"]').click(); o.saved = await act(b, () => u.fm.getByRole('button', {name: 'Save', exact: true}).click(), {wait: 2500}); o['"Galleys" ticked'] = await windowTabs(b, t.id, 'urn-on'); } fact('"URN"', o);
        });
        await sect('bullet 3', async () => {
            const o = {grid: await languages(a, 'languages')}; await openGalleys(a, s.id); await add(a); o.list = lang(await look(a)); await languages(a); await a.page.locator('#submissionLanguageGridContainer a').filter({hasText: 'Add/Remove Languages'}).first().click(); const fm = a.page.locator('form#addLanguageForm').first(); await fm.waitFor({timeout: 30000}); await idle(a.page); await sleep(500); await snap(a.page, 'add-languages'); await fm.locator('input[type=checkbox][value="fr_CA"]').check(); o.add = await act(a, () => fm.getByRole('button', {name: 'Save', exact: true}).click(), {wait: 2500}); o.added = await languages(a, 'languages-added'); await openGalleys(a, s.id); await add(a); o['added, not ticked'] = lang(await look(a)); o.tick = (await languagesToggle(a, 'fr_CA', true, 'languages-ticked')).after; await openGalleys(a, s.id); await add(a); o.ticked = lang(await look(a, 'list-ticked')); fact('"Submissions"', o);
        });
    };
    parts.made = async () => {
        const c = tag('u46vk2p'); const a = await person(app, {J: app.contextPath, u: {}}, 'admin'); const o = {};
        await a.page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(a.page); await a.page.getByRole('link', {name: isOJS ? 'Create Journal' : 'Create Server', exact: true}).click(); await a.page.locator('[id^="context-name-control"]').first().waitFor({timeout: 30000}); await idle(a.page); await sleep(500); const fm = a.page.locator('form').filter({has: a.page.locator('[id^="context-urlPath-control"]')}).first();
        await fm.locator('[id^="context-name-control"]').first().fill(`K2 made ${c}`); await fm.locator('[id^="context-acronym-control"]').first().fill('KTM'); await fm.locator('[id^="context-urlPath-control"]').fill(c); await fm.locator('[id^="context-contactName-control"]').fill('Cora Create'); await fm.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await fm.locator('select[id^="context-country-control"]').selectOption('CA'); await fm.locator('input[name="supportedLocales"][value="en"]').check(); await fm.locator('input[name="primaryLocale"][value="en"]').check();
        const r = a.page.waitForResponse((x) => /\/api\/v1\/contexts/.test(x.url()) && x.request().method() === 'POST', {timeout: 60000}); await fm.getByRole('button', {name: 'Save', exact: true}).click(); o.status = (await r).status(); await sleep(2500); await idle(a.page); a.ctx = c;
        await sect('settings', async () => { o.publisherId = (await publisherId(a, null, 'made-publisher-id')).boxes; o.languages = await languages(a, 'made-languages'); o.plugins = await plugins(a, 'made-plugins'); });
        await sect('window', async () => { const s = await submission(app, {J: c, u: {au: 'admin'}, role: {}}, 'p1', {galleys: [PDF]}); o.edit = await windowTabs(a, s.id, 'made-edit'); await openGalleys(a, s.id); await add(a); o.create = lang(await look(a, 'made-create')); });
        fact('made', o);
    };

    // =======================================================================================
    parts.press = async () => {
        const j = await journal(app, 'q'); const s = await submission(app, j, 'q1', {decisions: ['skipInternalReview', 'skipExternalReview', 'sendToProduction']}); const a = await person(app, j, 'mgr'); const o = {};
        await a.page.goto(app.url(`/index.php/${j.J}/dashboard/editorial?workflowSubmissionId=${s.id}&workflowMenuKey=publication_publicationFormats`)); const link = a.page.getByRole('link', {name: 'Add publication format', exact: true}); await link.waitFor({timeout: 45000}); await idle(a.page); await sleep(500); await snap(a.page, 'formats'); o.pages = await frame(a).publicationPages().catch((e) => flat(e.message, 200));
        await link.click(); const fm = a.page.locator('form#addPublicationFormatForm'); await fm.waitFor({timeout: 30000}); await idle(a.page); await sleep(500); await fm.locator('input[name="name[en]"]').fill('PDF'); await fm.locator('input[name="remotelyHostedContent"]').click(); await sleep(400); const u = fm.locator('input[name="remoteURL"]');
        const errs = () => fm.locator('label.error').filter({visible: true}).allInnerTexts(); o.buttons = await fm.getByRole('button').allInnerTexts(); await u.fill('www.example.org'); await u.blur(); await sleep(300); const sentOf = async (fn) => { const got = []; const on = (x) => { if (/update-format/.test(x.url())) got.push(x.method()); }; a.page.on('request', on); await fn(); await sleep(2200); await idle(a.page); a.page.off('request', on); return got; };
        o.refused = {sent: await sentOf(() => fm.getByRole('button', {name: /^(OK|Save)$/}).last().click()), errors: await errs(), open: await fm.isVisible()}; await snap(a.page, 'format-refused'); await u.fill('https://www.example.org'); await u.blur(); o.accepted = {sent: await sentOf(() => fm.getByRole('button', {name: /^(OK|Save)$/}).last().click()), open: await fm.isVisible().catch(() => false)}; await snap(a.page, 'format-saved'); o.publisherId = (await publisherId(a, null, 'press-publisher-id')).boxes; o.plugins = await plugins(a, 'press-plugins'); fact('press', o);
    };

    // =======================================================================================
    parts.more = async () => {
        const j = await journal(app, 'r'); const s = await submission(app, j, 'r1', {galleys: [PDF]}); const a = await person(app, j, 'mgr'); const brief = (r) => ({asked: r.asked, open: r.window, rows: r.rows, notices: r.notices, errs: r.errs, sent: r.sent.filter((x) => /POST/.test(x))});
        await sect('Escape by where the caret is', async () => {
            const o = {}; const head = () => topWin(a).locator('h1').first().click();
            for (const [w, start] of [['Edit', () => edit(a, 'PDF')], ['Create', () => add(a)]]) for (const [k, prep] of [['nothing changed, caret in the label', () => box(a, 'label').click()], ['nothing changed, box to box and the heading pressed', async () => { await box(a, 'label').click(); await head(); }], ['changed, the heading pressed', async () => { await type(a, 'label', 'Lost', {out: false}); await head(); }], ['changed, the ticked box focused', async () => { await type(a, 'label', 'Lost', {out: false}); await box(a, 'remotelyHostedContent').focus(); }]]) {
                await openGalleys(a, s.id); await start(); await prep(); await sleep(300); const focus = await a.page.evaluate(() => `${document.activeElement.tagName}[${document.activeElement.name || document.activeElement.getAttribute('role') || ''}]`); o[`${w}, ${k}`] = {focus, ...brief(await act(a, () => press.escape(a), {answer: 'dismiss'}))};
            }
            fact('Escape', o);
        });
        await sect('too long, "Create New Galley"', async () => {
            const o = {}; for (const [k, name, n] of [['label, 256 letters', 'label', 256], ['path, 65 letters', 'urlPath', 65], ['path, 64 letters', 'urlPath', 64]]) {
                await openGalleys(a, s.id); await add(a); await box(a, 'label').fill('Long'); await box(a, name).fill('z'.repeat(n)); await box(a, name).blur(); await sleep(250); const r = await save(a); await sleep(8000); const w = r.window ? await look(a, `long-${name}-${n}`) : null;
                o[k] = {...brief(r), wizard: r.wizard, later: w && {save: w.buttons.filter((x) => /Save|Cancel/.test(x)), errors: w.errors, spinner: await form(a).locator('.pkp_spinner').isVisible().catch(() => null)}};
                if (r.window) { await box(a, name).fill('short'); await box(a, name).blur(); await sleep(300); o[k].shortened = (await look(a)).buttons.filter((x) => /Save/.test(x)); o[k].leave = brief(await act(a, () => press.close(a))); } else if (r.wizard) await wizCancel(a); o[k].reloaded = (({rows, notices}) => ({rows: rows.map((x) => x.slice(0, 60)), notices}))(await reload(a));
            } fact('too long', o);
        });
        await sect('a label of spaces', async () => { await openGalleys(a, s.id); await add(a); await box(a, 'label').fill('   '); await box(a, 'label').blur(); const r = await save(a); const w = await look(a, 'spaces'); fact('spaces', {...brief(r), text: w.text.slice(0, 200), errors: w.errors}); if (r.window) await act(a, () => press.close(a)); });
        await sect('the box ticked, no address', async () => {
            const o = {}; await openGalleys(a, s.id); await edit(a, 'PDF'); await remote(a, true); o['a galley with a file'] = brief(await save(a)); o['its menu'] = await menu(a, 'PDF'); await edit(a, 'PDF'); o['its "Edit"'] = (await look(a)).fields; await act(a, () => press.cancel(a));
            await add(a); await type(a, 'label', 'Far'); await remote(a, true); await type(a, 'urlRemote', 'https://example.org/far'); await save(a); await edit(a, 'Far'); await type(a, 'urlRemote', ''); const r = await save(a, 'address-emptied'); o['a remote galley, its address emptied'] = {...brief(r), wizard: r.wizard}; if (r.wizard) await wizCancel(a); o['its menu then'] = await menu(a, 'Far'); await edit(a, 'Far'); o['its "Edit" then'] = (await look(a)).fields; await act(a, () => press.cancel(a)); fact('no address', o);
        });
        await sect('an address of 2,048 characters', async () => { const o = {}; for (const n of [2047, 2048]) { await openGalleys(a, s.id); await add(a); await box(a, 'label').fill(`A${n}`); await remote(a, true); const u = 'https://example.org/'; await box(a, 'urlRemote').fill(u + 'a'.repeat(n - u.length)); await box(a, 'urlRemote').blur(); o[n] = brief(await save(a)); if (o[n].open) await act(a, () => press.close(a)); } fact('long address', o); });
    };

    // =======================================================================================
    parts.order = async () => {
        const j = await journal(app, 's'); const three = [PDF, HTML, {label: 'Far', urlRemote: 'https://example.org/far'}]; const s = await submission(app, j, 's1', {galleys: three, published: true}); const a = await person(app, j, 'mgr'); const o = {};
        const state = async () => ({rows: await rows(a), buttons: (await gm(a).getByRole('button').allInnerTexts()).map((x) => x.trim()).filter(Boolean), rowButtons: await gm(a).locator('tbody tr').evaluateAll((e) => e.map((r) => [...r.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || b.innerText.trim() || '(no name)')))}); const arrow = (n, i) => gm(a).locator('tbody tr').nth(n).locator('button').nth(i);
        await openGalleys(a, s.id); o.before = await state(); await gm(a).getByRole('button', {name: 'Order', exact: true}).click(); await sleep(500); o.ordering = await state(); await snap(a.page, 'ordering');
        o['first row, up'] = (await act(a, () => arrow(0, 0).click())).rows; o['last row, down'] = (await act(a, () => arrow(2, 1).click())).rows; o['first row, down'] = (await act(a, () => arrow(0, 1).click())).rows; o['left by a reload'] = (await reload(a)).rows;
        await gm(a).getByRole('button', {name: 'Order', exact: true}).click(); await sleep(400); await arrow(0, 1).click(); await sleep(400); o['"Save Order"'] = await act(a, () => gm(a).getByRole('button', {name: 'Save Order', exact: true}).click(), {wait: 2500}); o.reloaded = (await reload(a)).rows; o.reader = (await reader(app, j, s.id, 'none', 'reader-order')).links;
        const refuse = async () => { await openGalleys(a, s.id); await edit(a, 'PDF'); await type(a, 'urlPath', '123'); await save(a); return (await act(a, () => press.cancel(a), {wait: 2000})).notices; };
        o['refused, "Cancel"'] = await refuse(); await gm(a).getByRole('button', {name: 'Order', exact: true}).click(); await sleep(400); o['then "Save Order"'] = (await act(a, () => gm(a).getByRole('button', {name: 'Save Order', exact: true}).click(), {wait: 2500})).notices; o['then a reload'] = (await reload(a)).notices;
        o['refused again, "Cancel"'] = await refuse(); await menu(a, 'Far', 'Delete'); const d = a.page.getByRole('dialog').filter({hasText: 'Are you sure you wish to delete this item?'}).last(); await d.waitFor({timeout: 15000}); o['then "Delete", "OK"'] = await act(a, () => d.getByRole('button', {name: 'OK', exact: true}).click(), {wait: 2500}); o['then a reload, again'] = (await reload(a)).notices;
        await edit(a, 'PDF'); await type(a, 'urlPath', ''); await save(a); fact('order', o);
    };

    // =======================================================================================
    parts.xml = async () => {
        const j = await journal(app, 'x'); const s = await submission(app, j, 'x1'); const a = await person(app, j, 'mgr'); const o = {}; await openGalleys(a, s.id);
        for (const [n, file] of [['XML', named(app, 'page.xml', '../../../../ojs/playwright/fixtures/files/article.xml')], ['HTML', f('page.html')], ['Text', named(app, 'data.txt', 'not-an-image.txt')], ['Picture', f('plate.png')]]) await sect(n, async () => { await add(a); await type(a, 'label', n); await save(a); await wizard(a); await uploadAll(a, file, W.main); await openGalleys(a, s.id); await edit(a, n); await sleep(3000); await idle(a.page); o[n] = {list: await a.page.locator('form[id$="GalleyForm"] [id^="dependentFilesGridDiv"]').count(), reads: flat(await a.page.locator('form[id$="GalleyForm"] [id^="dependentFilesGridDiv"]').first().innerText().catch(() => ''))}; await snap(a.page, `edit-${n}`); await act(a, () => press.cancel(a)); });
        fact('"Dependent Files" by the file\'s type', o); fact('rows', (await reload(a)).rows);
    };

    for (const p of ALL) { if (!WANTED.includes(p) || (p === 'press') !== isOMP) continue; await part(p, parts[p]); }
});
