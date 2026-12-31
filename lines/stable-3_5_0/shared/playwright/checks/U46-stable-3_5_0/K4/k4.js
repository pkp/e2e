// U46 "Galleys" on stable-3_5_0, claim check chunk K4: replacing a file, galleys of a published version, new versions'
// copies, what readers see, the Activity Log, DOIs, search.
// Spec: lines/stable-3_5_0/docs/specs/U46-galleys.md, Rules 3, 10, 11, Side effects "What readers see", "Files deleted",
// "Activity Log", "DOIs", "Search"; register OJS4, retired A4, OJS1, OJS2, OJS3; notes td10, td14 to td18.
//
// The entry script. Helpers: ./lib.js (on ../K2/lib.js, which builds on ../../U36-stable-3_5_0/K2/lib.js), ./files.js.
// Every part seeds a scratch context of its own (ojs, ops), so parts run alone, in any order and side by side; no state file.
//   replace    "Change File" on a published HTML and PDF galley, read by the same and a fresh browser, signed in and out;
//              on an unpublished one; another file type; two addresses of one HTML galley (OJS2, OJS3)
//   published  the page before and after publishing, and the whole set used on the published version, by account
//              (WHO=mgr,ed,… for some accounts)
//   versions   "Create New Version": the copies, their files, dependent files, changes and deletes on either side (A4, OJS1)
//   vorder     the copies' order without a saved order; a third version; the wizard's "Cancel" on a copy
//   cancel     the wizard's "Cancel" on "Change File" by who uploaded the file, who made the version and who cancels
//   log        the Activity Log over a new version, an upload, "Change File", a label, an order, a delete
//   reader     the item's page in two languages: order, brackets, URL Path, the remote link, before and after publishing
//   sitename   the server's error log over visits to an HTML galley, without and with a "Site Name" (the kit's ownServer(),
//              its PHP told to log deprecation notices through PHP_INI_SCAN_DIR)
//   doi        galley DOIs at publishing, by "Automatic DOI Assignment", "Items with DOIs" and "DOI Versioning"
//   search     words of galleys of seven file types, before and after the jobs; a deleted and a replaced one
//              (runs the fleet's queued jobs)
//   converters the same words on an ownServer() with converters for PDF, PostScript and Word in its configuration
// Run (twice, s1 then s2; PART=a,b for some of them; default all):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U46-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=replace,log \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U46-stable-3_5_0/K4/k4.js
// The script takes the slot's shared app lock itself and gives it up between screens: do NOT wrap it in bin/app-lock.sh.
// Outputs: .reports/U46-stable-3_5_0/ccK4/<part>-facts-<run>-<app>.json, the snapshots <part>-<screen>-<run>-<app>.json and
// .png. No assertions: the script records, the reader judges; a stretch that stopped leaves a FAILED fact, exit code 0.
const fs = require('fs');
const path = require('path');
const {forEachApp, ownServer, drainJobs, cli, sql, screen, outFile} = require('../../../probe');
const L = require('./lib');
const {make} = require('./files');
const {fact, sect, part, sleep, idle, flat, person, snap, closeActor, edit, look, type, remote, act, press, save, wizard, wizCancel, reload, words, named, journal, sub, ta, publish, newVersion, choose, galleys, log, gained, names, list, offered, changeFile, rename, addFile, addBare, del, order, dependents, addDependent, delDependent, landing, openGalley, files, links, stored, pubOf, lock, take, give} = L;

const ALL = ['replace', 'published', 'versions', 'vorder', 'cancel', 'log', 'reader', 'sitename', 'doi', 'search', 'converters'];
const WANTED = process.env.PART ? process.env.PART.split(',') : ALL;

forEachApp(async (app) => {
    lock.app = app.name; const isOJS = app.name === 'ojs'; const W = words(app); const base = isOJS ? 'article' : 'preprint'; const parts = {};
    const G = (label, kind, more = {}) => ({label, ...(kind === 'far' ? {urlRemote: `https://example.org/${label.toLowerCase()}`} : {file: `${base}.${kind}`}), ...more});
    const TWO = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};
    const figure = () => named(app, 'figure.png', 'figure.png');
    const css = () => ({name: `${base}.css`, mimeType: 'text/css', buffer: Buffer.from('body { color: rgb(1, 2, 3); }\n')});
    const HOME = /example\.org/; // the remote site's own errors are not the app's
    const clean = (r) => (r.errs ? {...r, errs: r.errs.filter((e) => !HOME.test(e))} : r);

    // =======================================================================================
    parts.replace = async () => {
        const j = await journal(app, 'r', {}, ['mgr', 'au', 'rd']); const s = await sub(app, j, 'r1', {published: true, galleys: [G('PDF', 'pdf'), G('HTML', 'html'), G('Other', 'pdf')]}); const d = await sub(app, j, 'r2', {galleys: [G('PDF', 'pdf'), G('HTML', 'html')]});
        const mgr = await person(app, j, 'mgr'); const v = await person(app, j, null); const rd = await person(app, j, 'rd'); const au = await person(app, j, 'au'); const all = {visitor: v, reader: rd, author: au};
        const read = async (label, tagName) => { const o = {}; for (const [k, a] of Object.entries(all)) o[k] = await openGalley(a, s.id, label, k === 'visitor' ? {snap: `${tagName}-visitor`} : {}); const fresh = await person(app, j, null); o['fresh browser'] = await openGalley(fresh, s.id, label); await closeActor(fresh); const g = Object.values((await landing(v, s.id)).links).find((x) => x.label === label); const dl = g && g.href.replace('/view/', '/download/'); if (dl) for (const [k, a] of Object.entries(all)) o[`${k}, the download`] = (await files(a, {x: dl})).x; return o; };
        for (const [label, one, two] of [['HTML', make('page.html', 'zqsecond'), make('page.html', 'zqthird')], ['PDF', make('text.pdf', 'zqsecond'), make('text.pdf', 'zqthird')]]) await sect(label, async () => {
            const o = {before: await read(label, `${label}-before`)}; await galleys(mgr, s.id); o.linkBefore = await files(mgr, await links(mgr)); o.change = await changeFile(mgr, label, one, `${label}-wizard`); o.atOnce = await list(mgr); o.linkAfter = await files(mgr, await links(mgr)); o.after = await read(label, `${label}-after`);
            await reload(mgr); o.reloaded = await list(mgr); o.linkReloaded = await files(mgr, await links(mgr)); await changeFile(mgr, label, two); o.third = await read(label, `${label}-third`); fact(label, o);
        });
        await sect('another type', async () => { const o = {}; await galleys(mgr, s.id); o.change = await changeFile(mgr, 'Other', make('page.html', 'zqother')); o.after = await openGalley(v, s.id, 'Other', {snap: 'other-type'}); o.link = await files(mgr, await links(mgr)); fact('a PDF replaced by an HTML file', o); });
        await sect('not published', async () => { const o = {}; await galleys(mgr, d.id); o.before = await files(mgr, await links(mgr)); o.change = await changeFile(mgr, 'PDF', make('text.pdf', 'zqdraft')); o.after = await files(mgr, await links(mgr)); await reload(mgr); o.reloaded = [await list(mgr), await files(mgr, await links(mgr))]; o.visitor = await landing(v, d.id); fact('an unpublished version', o); });
        await sect('two addresses', async () => {
            const o = {}; const p = make('page.html', 'zqaddress', '<p id="a">Address: {$currentUrl}</p><p>Site: [{$siteTitle}] Journal: [{$journalTitle}]</p>'); await galleys(mgr, s.id); await changeFile(mgr, 'HTML', p); const g = (await landing(v, s.id)).links.find((x) => x.label === 'HTML'); const dl = g.href.replace('/view/', '/download/');
            const one = await person(app, j, null); await landing(one, s.id); const t = (a, u) => a.page.evaluate(async (x) => (await (await fetch(x)).text()).replace(/\s+/g, ' ').slice(0, 700), app.url(u)); o.first = flat((await t(one, dl)).replace(/<[^>]+>/g, ' ')); o.second = await openGalley(v, s.id, 'HTML'); const three = await person(app, j, null); o.third = await openGalley(three, s.id, 'HTML'); await landing(three, s.id); o.fourth = flat((await t(three, dl)).replace(/<[^>]+>/g, ' ')); fact('one HTML galley by two addresses, signed out', o);
        });
    };

    // =======================================================================================
    parts.published = async () => {
        const who = isOJS ? ['mgr', 'ed', 'pe', 'se', 'ge', 'le', 'admin'] : ['mgr', 'se', 'sn', 'admin']; const some = process.env.WHO ? who.filter((k) => process.env.WHO.split(',').includes(k)) : who;
        const j = await journal(app, 'p', {}, ['mgr', 'ed', 'pe', 'se', 'sn', 'ge', 'le', 'au']); const mgr = await person(app, j, 'mgr'); const v = await person(app, j, null);
        for (const k of some) await sect(k, async () => {
            const team = k === 'mgr' || k === 'ed' || k === 'admin' ? [] : [isOJS ? k : [k, k === 'se']]; const s = await sub(app, j, `p${k}`, {team, galleys: [G('PDF', 'pdf'), G('HTML', 'html'), G('Far', 'far')]}); const a = k === 'mgr' ? mgr : await person(app, j, k); const o = {};
            const reader = async () => (await landing(v, s.id)).links.map((x) => x.label); await galleys(a, s.id); o.before = await offered(a); await edit(a, 'HTML'); o.dependentBefore = (await dependents(a) || {}).text; await act(a, () => press.cancel(a)); o.published = await publish(mgr, s.id, `${k}-publish`); o.reader0 = await reader();
            await galleys(a, s.id); o.left = await L.left(a); o.after = await offered(a); await snap(a.page, `${k}-page`); await edit(a, 'HTML'); o.dependentAfter = (await dependents(a) || {}).text; await snap(a.page, `${k}-html-edit`); await act(a, () => press.cancel(a)); await galleys(a, s.id);
            await edit(a, 'PDF'); const w = await look(a, `${k}-edit`); o.window = {title: w.title, fields: w.fields, buttons: w.buttons}; await type(a, 'label', 'PDF (corrected)'); o.save = L.short(await save(a)); o.reader1 = await reader(); await reload(a); o.saved = await list(a);
            await galleys(a, s.id); const now = await names(a); o.orderSaved = await order.set(a, ['Far', 'HTML', 'PDF (corrected)']); o.orderWas = now; o.reader2 = await reader(); await reload(a); o.ordered = await names(a);
            await galleys(a, s.id); o.add = await addFile(a, 'Added', make('added.txt', 'zqadded')); o.reader3 = await reader(); await galleys(a, s.id); o.change = await changeFile(a, 'HTML', make('page.html', 'zqnew')); o.readerFile = await openGalley(v, s.id, 'HTML'); await galleys(a, s.id); o.delete = await del(a, 'Added'); o.reader4 = await reader(); await reload(a); o.end = await list(a); fact(k, o); if (a !== mgr) await closeActor(a);
        });
        if (isOJS && some.includes('mgr')) await sect('scheduled', async () => { const s = await sub(app, j, 'psch', {galleys: [G('PDF', 'pdf')]}); const o = {}; o.publish = await publish(mgr, s.id, 'scheduled', {issue: 'Vol. 2'}); await galleys(mgr, s.id); o.left = await L.left(mgr); o.page = await offered(mgr); o.visitor = await landing(v, s.id); fact('scheduled in a future issue', o); });
    };

    // =======================================================================================
    parts.versions = async () => {
        const j = await journal(app, 'v', {context: TWO}, ['mgr', 'au', 'rd']); const s = await sub(app, j, 'v1', {galleys: [G('PDF', 'pdf', {urlPath: 'pdf'}), G('HTML', 'html', {locale: 'fr_CA'}), G('Far', 'far'), G('Kept', 'pdf'), G('Data', 'pdf', {genre: 'Data Set'})]});
        const mgr = await person(app, j, 'mgr'); const v = await person(app, j, null); const FR = 'HTML (French (Canada))'; const o = {}; const open = async (n) => { await galleys(mgr, s.id, n); };
        const both = async () => { const r = {}; for (const n of [1, 2]) { await open(n); r[`version ${n}`] = {left: await L.left(mgr), rows: await list(mgr), files: await files(mgr, await links(mgr))}; } return r; };
        const windowOf = async (label, name) => { await edit(mgr, label); const w = await look(mgr, name); const d = label.startsWith('HTML') ? await dependents(mgr) : undefined; await act(mgr, () => press.cancel(mgr)); return {fields: w.fields, ...(d ? {dependent: d} : {})}; };
        const reader = async () => { const l = await landing(v, s.id); const r = {links: l.links}; r.pdf = (await files(v, {x: `${(l.links.find((x) => /^PDF/.test(x.label)) || {href: ''}).href}`.replace('/view/', '/download/') || null})).x; r.html = await openGalley(v, s.id, FR); return r; };
        await sect('prepare', async () => {
            // dependent files are added before publishing: a published galley's "Dependent Files" has no "Upload File"
            await open(); await edit(mgr, 'HTML'); o.image = await addDependent(mgr, figure(), 'Image'); await act(mgr, () => press.cancel(mgr)); await open(); await edit(mgr, 'HTML'); o.style = await addDependent(mgr, css(), 'HTML Stylesheet'); await act(mgr, () => press.cancel(mgr));
            await open(); await edit(mgr, 'Kept'); await remote(mgr, true); await type(mgr, 'urlRemote', 'https://example.org/kept'); await save(mgr); await open(); await addBare(mgr, 'Bare'); await open(); await order.set(mgr, ['Far', 'HTML', 'Bare', 'PDF', 'Kept', 'Data']); o.publish = (await publish(mgr, s.id, 'v1')).left; await open(); o.rows = await list(mgr); o.windows = {PDF: await windowOf('PDF', 'v1-PDF'), HTML: await windowOf('HTML', 'v1-HTML'), Far: await windowOf('Far')}; o.reader = await reader(); o.stored = stored(app, s.id); fact('version 1', o);
        });
        await sect('the new version', async () => { const r = {}; r.made = await newVersion(mgr, s.id, 'create'); r.both = await both(); await open(2); await snap(mgr.page, 'copies'); r.windows = {}; for (const n of ['PDF', 'HTML', 'Far', 'Kept', 'Bare']) r.windows[n] = await windowOf(n, `v2-${n}`); r.stored = stored(app, s.id); r.reader = await reader(); fact('version 2 made', r); });
        await sect('changed on the copy', async () => {
            const r = {}; await open(2); await edit(mgr, 'PDF'); await type(mgr, 'label', 'PDF two'); r.saved = L.short(await save(mgr)); await open(2); await edit(mgr, 'PDF two'); await type(mgr, 'urlPath', 'second'); await L.box(mgr, 'locale').selectOption({label: 'French (Canada)'}).catch(() => {}); await save(mgr);
            await open(2); await edit(mgr, 'Far'); await type(mgr, 'urlRemote', 'https://example.org/far-two'); await save(mgr); await open(2); r.order = await order.set(mgr, ['Data', 'PDF two']); r.both = await both(); await open(1); r.v1 = {PDF: await windowOf('PDF'), Far: await windowOf('Far')}; r.reader = await reader(); fact('label, path, language, address and order changed on the copy', r);
        });
        await sect('A4: files changed on the copy', async () => { const r = {}; await open(2); r.pdf = await changeFile(mgr, 'PDF two', make('text.pdf', 'zqcopy')); await open(2); r.html = await changeFile(mgr, 'HTML', make('page.html', 'zqcopy', '<img src="figure.png" alt="F">')); r.both = await both(); r.reader = await reader(); fact('"Change File" on the copies', r); });
        await sect('a file changed on version 1', async () => { const r = {}; await open(1); r.pdf = await changeFile(mgr, 'PDF', make('text.pdf', 'zqfirst')); r.both = await both(); r.reader = await reader(); fact('"Change File" on the published one', r); });
        await sect('dependent files', async () => {
            const r = {}; await open(2); await edit(mgr, 'HTML'); r.before = await dependents(mgr); r.deleted = await delDependent(mgr, `${base}.css`); await act(mgr, () => press.cancel(mgr)); await open(1); r.v1 = await windowOf('HTML', 'v1-after-dependent'); r.reader = await reader(); const p2 = pubOf(app, s.id, 2); r.preview = await openGalley(mgr, s.id, 'HTML (French (Canada))', {version: p2, snap: 'copy-preview'}); fact('the style sheet deleted on the copy', r);
        });
        await sect('OJS1: the published ones deleted', async () => {
            const r = {}; await open(1); const at = await links(mgr); const dep = (await (async () => { await edit(mgr, 'HTML'); const d = await dependents(mgr); await act(mgr, () => press.cancel(mgr)); return d; })()).files; const depAt = {}; for (const f of dep) { const [n, h] = f.split(' -> '); depAt[n] = h; } r.dependentBefore = await files(mgr, depAt); const old = (await landing(v, s.id)).links; const down = {}; for (const x of old) if (!/^(Far|Kept)/.test(x.label)) down[x.label] = x.href.replace('/view/', '/download/'); r.readerBefore = await files(v, down);
            await open(1); r.pdf = await del(mgr, 'PDF', 'v1-pdf-deleted'); await open(1); r.html = await del(mgr, 'HTML', 'v1-html-deleted'); r.linksAfter = await files(mgr, {PDF: at.PDF, HTML: at.HTML}); r.dependentAfter = await files(mgr, depAt); await landing(v, s.id); r.readerAfter = await files(v, down); r.both = await both(); await open(2); r.copyWindow = await windowOf('HTML', 'copy-after-delete'); r.preview = await openGalley(mgr, s.id, 'HTML (French (Canada))', {version: pubOf(app, s.id, 2)}); r.previewPdf = await openGalley(mgr, s.id, 'PDF two (French (Canada))', {version: pubOf(app, s.id, 2)}); fact('the published version\'s PDF and HTML deleted', r);
        });
        await sect('a copy deleted', async () => { const r = {}; await open(2); r.deleted = await del(mgr, 'Data', 'copy-deleted'); r.kept = await del(mgr, 'Kept'); r.both = await both(); const l = await landing(v, s.id); r.landing = l.links; r.data = await openGalley(v, s.id, 'Data'); fact('copies deleted', r); });
        await sect('published', async () => { const r = {}; r.publish = await publish(mgr, s.id, 'v2'); r.reader = await landing(v, s.id); r.version1 = await landing(v, s.id, {version: pubOf(app, s.id, 1)}); r.old = await openGalley(v, s.id, 'Data', {version: pubOf(app, s.id, 1), snap: 'version-1-data'}); r.stored = stored(app, s.id); fact('version 2 published', r); });
    };

    // =======================================================================================
    parts.vorder = async () => {
        const j = await journal(app, 'o'); const mgr = await person(app, j, 'mgr'); const v = await person(app, j, null); const o = {}; const s = await sub(app, j, 'o1', {galleys: [G('A', 'pdf'), G('B', 'far')]});
        await sect('no order saved', async () => {
            // galleys added on screen share the first place; an edit moves one to the end
            for (const n of ['C', 'D']) { await galleys(mgr, s.id); await addFile(mgr, n, make(`${n}.pdf`, `zq${n.toLowerCase()}`)); } await galleys(mgr, s.id); await rename(mgr, 'C', 'C2'); await reload(mgr); o.list1 = await names(mgr); o.stored1 = stored(app, s.id); o.publish = (await publish(mgr, s.id, 'one')).left; o.reader1 = (await landing(v, s.id)).links.map((x) => x.label);
            await newVersion(mgr, s.id); await galleys(mgr, s.id, 1); o.v1 = await names(mgr); await galleys(mgr, s.id, 2); o.v2 = await names(mgr); await reload(mgr); o.v2again = await names(mgr); o.stored2 = stored(app, s.id); fact('no order ever saved', o);
        });
        await sect('a third version', async () => { const r = {}; await galleys(mgr, s.id, 2); await order.set(mgr, ['D', 'B', 'A', 'C2']); await publish(mgr, s.id, 'two'); r.made = await newVersion(mgr, s.id); for (const n of [1, 2, 3]) { await galleys(mgr, s.id, n); r[n] = {rows: await list(mgr), files: await files(mgr, await links(mgr))}; } r.reader = (await landing(v, s.id)).links.map((x) => x.label); fact('version 3', r); });
        await sect('the wizard cancelled on a copy', async () => {
            const r = {}; await galleys(mgr, s.id, 3); await L.menu(mgr, 'A', 'Change File'); await wizard(mgr); r.attached = await L.attach(mgr, make('text.pdf', 'zqcancelled')); r.cancel = L.short(await wizCancel(mgr, 'copy-cancelled')); for (const n of [2, 3]) { await galleys(mgr, s.id, n); r[n] = {rows: await list(mgr), files: await files(mgr, await links(mgr))}; } const l = (await landing(v, s.id)).links.find((x) => x.label === 'A'); r.reader = await files(v, {A: l && l.href.replace('/view/', '/download/')}); r.stored = stored(app, s.id); fact('"Change File" cancelled on the copy after a file was uploaded', r);
        });
    };

    // =======================================================================================
    parts.cancel = async () => {
        // the wizard's "Cancel" on "Change File" after a file was uploaded: who uploaded the galley's file, who made the version, who cancels
        const X = isOJS ? 'le' : 'se'; const j = await journal(app, 'c', {}, ['mgr', 'au', X]); const s = await sub(app, j, 'c1', {team: [isOJS ? X : [X, true]], galleys: [G('Seeded', 'pdf')]}); const mgr = await person(app, j, 'mgr'); const x = await person(app, j, X);
        await sect('added', async () => { for (const [a, n] of [[mgr, 'Mine'], [x, 'Theirs'], [x, 'Theirs2']]) { await galleys(a, s.id); await addFile(a, n, make(`${n}.pdf`, `zq${n.toLowerCase().replace(/\d/, 'b')}`)); } fact('version 1', stored(app, s.id)); });
        const tryIt = async (a, label, n) => { const o = {}; await galleys(a, s.id, n); const before = await files(a, await links(a)); await L.menu(a, label, 'Change File'); await wizard(a); o.attached = await L.attach(a, make('other.pdf', 'zqcancelled')); const r = L.short(await wizCancel(a, `cancel-${label}-${n || 1}-${a.user.slice(-3)}`)); o.sent = r.sent; o.open = !!r.wizard; if (o.open) { const q = L.short(await wizCancel(a)); o.second = {open: !!q.wizard, sent: q.sent}; } await galleys(a, s.id, n); const after = await files(a, await links(a)); o.before = before[label]; o.after = after[label]; o.putBack = o.before.split(' ')[3] === o.after.split(' ')[3]; return o; };
        await sect('before a new version', async () => { for (const [a, who, l] of [[mgr, 'manager', 'Mine'], [mgr, 'manager', 'Theirs'], [mgr, 'manager', 'Seeded'], [x, 'the other', 'Theirs'], [x, 'the other', 'Mine']]) fact(`version 1, ${who} on ${l}`, await tryIt(a, l)); });
        await sect('on the copies', async () => { await publish(mgr, s.id, 'one'); await newVersion(mgr, s.id); for (const [a, who, l] of [[mgr, 'manager', 'Mine'], [mgr, 'manager', 'Theirs'], [mgr, 'manager', 'Seeded'], [x, 'the other', 'Theirs2'], [x, 'the other', 'Mine']]) fact(`version 2, ${who} on ${l}`, await tryIt(a, l, 2)); await galleys(mgr, s.id, 1); fact('version 1 after', await files(mgr, await links(mgr))); });
    };

    // =======================================================================================
    parts.log = async () => {
        const j = await journal(app, 'l'); const mgr = await person(app, j, 'mgr'); const s = await sub(app, j, 'l1', {galleys: [G('PDF', 'pdf'), G('HTML', 'html'), G('Far', 'far')]}); await galleys(mgr, s.id); await edit(mgr, 'HTML'); await addDependent(mgr, figure(), 'Image'); await act(mgr, () => press.cancel(mgr)); await publish(mgr, s.id, 'one'); let last = await log(mgr, s.id, 'start'); const o = {start: last};
        const step = async (name, fn) => sect(name, async () => { const r = await fn(); const now = await log(mgr, s.id, `after-${name.replace(/\W+/g, '-')}`); o[name] = {added: gained(last, now), gone: gained(now, last).length, ...(r && r.errs ? {errs: r.errs} : {})}; last = now; fact(name, o[name]); });
        await step('Create New Version', () => newVersion(mgr, s.id)); const on2 = async () => galleys(mgr, s.id, 2);
        await step('a label changed', async () => { await on2(); return rename(mgr, 'PDF', 'PDF2'); }); await step('the order saved', async () => { await on2(); return order.set(mgr, ['Far', 'PDF2']); }); await step('Change File', async () => { await on2(); return changeFile(mgr, 'PDF2', make('second.pdf', 'zqlog')); });
        await step('a galley added with a file', async () => { await on2(); return addFile(mgr, 'Text', make('added.txt', 'zqlog')); }); await step('a remote galley added', async () => { await on2(); await L.add(mgr); await type(mgr, 'label', 'Far2'); await remote(mgr, true); await type(mgr, 'urlRemote', 'https://example.org/far2'); return save(mgr); });
        await step('the PDF deleted', async () => { await on2(); return del(mgr, 'PDF2'); }); await step('the HTML deleted', async () => { await on2(); return del(mgr, 'HTML'); }); await step('a remote galley deleted', async () => { await on2(); return del(mgr, 'Far2'); });
        if (isOJS) await step('a Production Ready File uploaded', async () => { await L.open(mgr, L.wf(mgr, s.id, 'workflow_5')); await L.region(mgr, 'primary-items').getByRole('button', {name: /^Upload( File)?$/}).first().click(); await L.step1In(mgr); await L.uploadAll(mgr, make('ready.txt', 'zqlog'), W.main); });
        fact('username', j.u.mgr); fact('number', s.id);
    };

    // =======================================================================================
    parts.reader = async () => {
        const j = await journal(app, 'e', {context: TWO}, ['mgr', 'au', 'rd']); const mgr = await person(app, j, 'mgr'); const v = await person(app, j, null); const rd = await person(app, j, 'rd');
        for (const [key, locale] of [['e1', 'en'], ['e2', 'fr_CA']]) await sect(`a submission in ${locale}`, async () => {
            const o = {}; const s = await sub(app, j, key, {locale, title: {en: `Galleys ${key} ${j.J}`, fr_CA: `Epreuves ${key} ${j.J}`}, ...(isOJS ? {} : {}), galleys: [G('PDF', 'pdf', {locale: 'en'}), G('HTML', 'html', {locale: 'fr_CA'}), G('Far', 'far', {locale: 'en'}), G('Data', 'pdf', {locale: 'en', genre: 'Data Set'})]});
            o.before = await landing(v, s.id); await galleys(mgr, s.id); await edit(mgr, 'HTML'); await type(mgr, 'urlPath', 'html-fr'); await save(mgr); await galleys(mgr, s.id); await order.set(mgr, ['Far', 'HTML', 'PDF', 'Data']); await reload(mgr); o.list = await names(mgr); o.publish = await publish(mgr, s.id, `${key}-publish`);
            for (const lang of ['en', 'fr_CA']) { const a = await person(app, j, null); o[`page in ${lang}`] = await landing(a, s.id, {lang, snap: `${key}-${lang}`}); await closeActor(a); } o['signed in'] = (await landing(rd, s.id, {lang: 'en'})).links.map((x) => x.label);
            for (const n of ['PDF', 'HTML (French (Canada))', 'Data', 'Far']) o[`pressed ${n}`] = await openGalley(v, s.id, n, {lang: 'en', snap: `${key}-pressed-${n.replace(/\W+/g, '-')}`}); fact(key, o);
        });
    };

    // =======================================================================================
    parts.sitename = async () => {
        const j = await journal(app, 'n', {}, ['mgr', 'au', 'rd']); const s = await sub(app, j, 'n1', {published: true, galleys: [G('HTML', 'html'), G('PDF', 'pdf')]}); const ini = path.join(path.dirname(outFile('x')), `ini-${app.name}-${process.env.PROBE_RUN || 'r'}.d`); fs.mkdirSync(ini, {recursive: true}); fs.writeFileSync(path.join(ini, 'zz.ini'), 'error_reporting = E_ALL\nlog_errors = 1\n');
        const was = process.env.PHP_INI_SCAN_DIR; process.env.PHP_INI_SCAN_DIR = `:${ini}`; let own; try { own = await ownServer(app); } finally { if (was === undefined) delete process.env.PHP_INI_SCAN_DIR; else process.env.PHP_INI_SCAN_DIR = was; } await give(); lock.off = true;
        try {
            const size = () => fs.statSync(own.logFile).size; const since = (n) => fs.readFileSync(own.logFile, 'utf8').slice(n).split('\n'); const php = (n) => { const c = {}; since(n).filter((x) => /PHP |Deprecated|Warning/i.test(x)).map((x) => flat(x.replace(/^\[[^\]]*\]\s*(\[[^\]]*\]\s*)?/, ''), 330)).forEach((x) => { c[x] = (c[x] || 0) + 1; }); return c; };
            const visits = async (label) => {
                const o = {title: sql(own.app, "select setting_value from site_settings where setting_name='title'") || '(none)'};
                for (const k of [null, 'rd']) { const a = await person(own.app, j, k); for (const n of [1, 2]) { await landing(a, s.id); const m = size(); const r = await openGalley(a, s.id, 'HTML', n === 1 ? {snap: `${label}-${k || 'visitor'}`} : {}); await sleep(600); o[`${k || 'visitor'} ${n}`] = {text: r.text, file: r.file, php: php(m)}; } if (!k) { let m = size(); await landing(a, s.id); o.landing = php(m); m = size(); await openGalley(a, s.id, 'PDF'); await sleep(600); o.pdf = php(m); } await closeActor(a); } return o;
            };
            fact('level', php(0)); fact('no Site Name', await visits('none'));
            await sect('the name saved', async () => { const {SiteSettingsPage} = require(path.join(L.ROOT, 'lines/stable-3_5_0/shared/playwright/pages/SiteSettingsPages.js')); const b = await person(own.app, {J: 'index', u: {}}, 'admin').catch(() => null) || await person(own.app, j, 'admin'); const p = new SiteSettingsPage(b.page); await p.goto(); const f = await p.settings(); await snap(b.page, 'site-settings'); await f.siteName().fill('K4 Site'); const r = await f.pressSave(); fact('saved', r.status()); await sleep(800); await closeActor(b); });
            fact('with a Site Name', await visits('named'));
        } finally { own.close(); fs.rmSync(ini, {recursive: true, force: true}); }
    };

    // =======================================================================================
    parts.doi = async () => {
        const at = isOJS ? 'copyediting' : 'production'; const T = (types) => types.map((t) => (t === 'p' ? 'publication' : 'representation'));
        const CASES = {pub: ['publication', false, 'pr'], own: ['publication', true, 'pr'], never: ['never', true, 'pr'], early: [at, true, 'pr'], items: ['publication', true, 'p'], only: ['publication', true, 'r'], off: null};
        for (const [name, c] of Object.entries(CASES)) await sect(name, async () => {
            const o = {}; const j = await journal(app, `d${name.slice(0, 2)}`, c ? {enableDois: true, doiPrefix: '10.1234', doiCreationTime: c[0], doiVersioning: c[1], enabledDoiTypes: T(c[2].split(''))} : {enableDois: false}); const mgr = await person(app, j, 'mgr'); const s = await sub(app, j, name, {galleys: [G('PDF', 'pdf'), G('HTML', 'html'), G('Far', 'far')]});
            const db = () => sql(app, `select p.version, g.label, coalesce(d.doi,'-') from publication_galleys g join publications p on p.publication_id=g.publication_id left join dois d on d.doi_id=g.doi_id where p.submission_id=${s.id} union all select version, '(item)', coalesce(d.doi,'-') from publications p left join dois d on d.doi_id=p.doi_id where p.submission_id=${s.id} order by 1,2`).split('\n');
            const page = async (l) => { if (!c) return {stored: db()}; await mgr.page.goto('about:blank'); await mgr.page.goto(app.url(`/index.php/${j.J}/dois`)); await idle(mgr.page); await sleep(900); const item = mgr.page.locator('.listPanel__item, [role=listitem], li').filter({hasText: s.title || `Galleys ${name}`}).first(); const x = item.locator('button.expander, button[aria-expanded]').first(); if (await x.count()) { await x.click().catch(() => {}); await sleep(700); } const q = await snap(mgr.page, `${name}-${l}`); const boxes = await mgr.page.evaluate(() => [...document.querySelectorAll('main input[type=text], #app input[type=text]')].filter((e) => e.getClientRects().length && /10\.|doi/i.test(`${e.value} ${e.id} ${e.name}`)).map((e) => { const r = e.closest('tr, .doiListItem__itemRow, .pkpFormField') || e.parentElement; return `${(r.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80)} = ${e.value}`; })); return {stored: db(), boxes, text: flat((q.text || {}).main, 700)}; };
            if (name === 'pub') { await mgr.page.goto(app.url(`/index.php/${j.J}/management/settings/distribution#dois`)); await idle(mgr.page); await sleep(1200); await mgr.page.getByRole('tab', {name: 'DOIs', exact: true}).first().click().catch(() => {}); await sleep(700); const q = await snap(mgr.page, 'settings'); o.settings = flat((q.text || {}).main, 1800); }
            o.before = await page('before'); o.publish = (await publish(mgr, s.id, `${name}-one`)).left; o.after = await page('after');
            if (['pub', 'own', 'never', 'early'].includes(name)) { await galleys(mgr, s.id); await addFile(mgr, 'Later', make('later.pdf', 'zqlater')); o.added = await page('added'); await newVersion(mgr, s.id); o.version2 = await page('version2'); o.publish2 = (await publish(mgr, s.id, `${name}-two`)).left; o.after2 = await page('after2'); } fact(name, o); await closeActor(mgr);
        });
    };

    // ---- search
    const KINDS = ['html', 'txt', 'xml', 'pdf', 'ps', 'doc', 'docx'];
    const seedWords = async (prefix, kinds) => {
        const j = await journal(app, prefix); const s = await sub(app, j, prefix, {published: true}); const mgr = await person(app, j, 'mgr'); const stem = j.J.replace(/[^a-z]/g, '').slice(-6); const w = Object.fromEntries([...KINDS, 'two', 'late'].map((k) => [k, `zq${stem}${k}`])); const put = {};
        for (const k of kinds) { await galleys(mgr, s.id); const r = await addFile(mgr, k.toUpperCase(), make(`page.${k}`, w[k])); put[k] = r.failed || r.list.length; } const types = sql(app, `select f.path, f.mimetype from files f join submission_files s on s.file_id=f.file_id where s.submission_id=${s.id} order by 1`).split('\n').map((x) => x.replace(/^.*\.(\w+)\|/, '$1|')); fact('uploaded', {put, types}); return {j, s, mgr, w};
    };
    const finds = async (a, ws, label) => { const o = {}; for (const [k, w] of Object.entries(ws)) { await a.page.goto('about:blank'); await a.page.goto(a.app.url(`/index.php/${a.ctx}/search?query=${w}`)); await idle(a.page); const hits = await a.page.locator('.search_results .title a, .search_results h3 a').allInnerTexts(); o[k] = hits.length ? hits.map((x) => flat(x, 60)) : flat(await a.page.locator('.page_search [role=status], .page_search .cmp_notification, .search_results').last().innerText().catch(() => ''), 80) || 'nothing'; if (label) await snap(a.page, `${label}-${k}`); } return o; };
    const pick = (w, ks) => Object.fromEntries(ks.map((k) => [k, w[k]]));

    parts.search = async () => {
        const {j, s, mgr, w} = await seedWords('s', KINDS); const v = await person(app, j, null); const drain = async () => { const d = await drainJobs(app); return {passes: d.passes, counts: d.counts, fails: (d.output.match(/^.*(FAIL|PHP Warning|Exception).*$/gm) || []).slice(0, 6).map((x) => flat(x, 200))}; };
        await sect('words', async () => { fact('before the jobs', await finds(v, pick(w, ['html', 'txt']))); fact('jobs 1', await drain()); fact('after the jobs', await finds(v, pick(w, KINDS), 'found')); });
        await sect('replaced and deleted', async () => { await galleys(mgr, s.id); await changeFile(mgr, 'TXT', make('page.txt', w.two)); await galleys(mgr, s.id); await del(mgr, 'HTML'); fact('changed, before the jobs', await finds(v, pick(w, ['html', 'txt', 'two']))); fact('jobs 2', await drain()); fact('changed, after the jobs', await finds(v, pick(w, ['html', 'txt', 'two', 'xml']), 'changed')); });
    };
    parts.converters = async () => {
        const {j, s, w} = await seedWords('c', ['pdf', 'ps', 'doc', 'docx', 'txt']);
        const run = async (name, config) => { await take(); const own = await ownServer(app, {config}); await give(); try { const a = await person(own.app, j, 'mgr'); await galleys(a, s.id); await addFile(a, 'Late', make('late.txt', w.late)); const r = cli(own.app, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']); const v = await person(own.app, j, null); fact(name, {jobs: {code: r.code, fails: (`${r.stdout}${r.stderr}`.match(/^.*(FAIL|Warning|Exception).*$/gm) || []).slice(0, 6).map((x) => flat(x, 220))}, found: await finds(v, pick(w, ['pdf', 'ps', 'doc', 'docx', 'txt', 'late']), name.replace(/\W+/g, '-'))}); await closeActor(a); await closeActor(v); } finally { own.close(); } };
        const X = (t, c) => ['search', `index[${t}]`, `"${c}"`]; const three = [X('application/pdf', '/usr/bin/cat %s'), X('application/postscript', '/usr/bin/cat %s'), X('application/msword', '/usr/bin/strings %s')];
        await sect('own servers', async () => { lock.off = false; await run('converters', three); await run('converters and docx', [...three, X('application/vnd.openxmlformats-officedocument.wordprocessingml.document', '/usr/bin/unzip -p %s word/document.xml')]); });
    };

    for (const name of WANTED) { if (!parts[name]) continue; lock.off = false; await take(); try { await part(name, parts[name]); } finally { await give(); } }
});
