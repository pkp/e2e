// U62 on stable-3_5_0, claim check, chunk K3: "Upload A New Plugin" and "Delete" (Fields "Upload A New Plugin" and "Upgrade Plugin";
// Rules 15 to 17, 21; Side effects; Settings 5; register A2, A4, A7, A10, A12, A13, A22; notes q9, q10, q11, q13).
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U62-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=window \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U62-stable-3_5_0/K3/k3.js
//   (omp, ops alike; one PART per call, side by side through bin/par.sh; then all again under PROBE_RUN=s2)
//   PART=window   the two windows on the three screens: what they show, every way out, "Save" with no file, a file chosen, changed, dropped
//        install  packages accepted from each list: which lists show them, ticked or not, a journal made afterwards; an installation
//                 file that names a newer application version; what the server's log, mail, tasks and Administration pages gain
//        refuse   packages and files refused, with the other ends of each kind (endings, folders, an older and a newer version, sizes)
//        steps    installation steps that fail, by plugin type and by kind of failure, and what a second upload does
//        types    the same failing step in the plugin types part steps leaves out
//        delete   "Delete" from each list and its ways out; folders the server cannot remove; a table; a ticked plugin deleted and
//                 uploaded again; in French; as an administrator with no role in the journal
//        rows     "Delete" › "OK" on every row the application ships, one at a time, each put back after; "Upgrade" on "COUNTER Reports"
//        theme    the theme a journal uses deleted, unticked first and not; themes with pages of their own; "Default Theme" last
//        less     a theme with a .less sheet upgraded: the public pages, "Delete Template Cache", "Save"; when each list shows a change
//        runner   deletions with the built-in task runner on and due, and not due
//        partly   a plugin whose files the server can remove only in part: the row, the log, and uploading it again
//        due      the same deletion when a daily task is due in the run it starts (the task's last run put back two days on the copy)
//        acron    PROBE_FEATURE=U62up-stable-3_5_0 PROBE_NOTES_FEATURE=U62-stable-3_5_0: an installation upgraded from 3.4, its journal's
//                 list, and the site's list once a second journal is there
// Every part seeds its own journals on the fleet and then drives an installation of its own on a hard-linked copy of the application's
// folder (lib.js `lab()`), so it deletes shipped plugins without touching the checkout. It takes the app lock itself, for the seeding
// and the copy: run it without bin/app-lock.sh. Other files: lib.js and pkg.js beside this, ../../../../../../../shared/playwright/
// checks/U62/K1/grid.js, ../../U59-stable-3_5_0/K1/lib.js ("Create Journal"). main's I1/i1.js (part delete) and I1221/i1221.js (part
// a18) were run beside it on the dataset fleets (their headers). No assertions: facts in facts-<part>-<run>-<app>.json.
const PKG = require('./pkg');
const H = require('./lib');
const {kit, G, fs, path, T, sleep, flat, lab, bench, list, rowsOf, say, find, descOf, notices, openWindow, readWindow, choose, pressSave, upload, del, visit, appearance, clearTemplateCache, outFile, idle, sql, brief, CTX} = H;
const {forEachApp, tag, note, loc} = kit;

const PART = process.env.PART || 'window';
const RUN = (process.env.PROBE_RUN || 's0').toLowerCase().replace(/[^a-z0-9]/g, '');
const U = (username, ...roles) => ({username, roles, givenName: username.slice(-3), familyName: 'Kthree'});
const journals = (...keys) => async (api) => { const t = tag('u62cc'), S = {t}; for (const k of keys) { const p = `${t}${k}`; await api.createContext({tag: p, context: {name: `K3 ${k} ${t}`, acronym: 'KT'}, users: [U(`${p}mgr`, 'manager')]}); S[k] = p; } return S; };
const P = (s) => `k3${RUN}${s}`; // a product name
const dirOf = (L) => { const d = outFile(`pkg-${PART}.d`); fs.mkdirSync(d, {recursive: true}); return d; };

const parts = {
    async window(app) {
        const L = await lab(app, PART, journals('a')), B = bench(PART, L), dir = dirOf(L), A = L.S.a;
        const good = PKG.build(dir, {product: P('win'), name: 'K3 Window Plugin'}), plain = path.join(dir, 'plain.txt'); fs.writeFileSync(plain, 'plain text\n');
        const {page, ev} = await B.open('admin'), exits = async (o, w, how) => {
            const d0 = ev.dialogs.length;
            if (how === 'Escape') await page.keyboard.press('Escape'); else if (how === 'Cancel') await w.getByRole('link', {name: 'Cancel', exact: true}).click({timeout: 5000}); else if (how === 'Close') await w.getByRole('button', {name: 'Close', exact: true}).first().click({timeout: 5000}); else await page.goto(L.app.url('/index.php/index/en/admin'));
            await sleep(900); return {asked: ev.dialogs.slice(d0), open: await H.win(page).count() > 0};
        };
        try {
            for (const where of [A, 'site', `wizard:${A}`]) for (const row of [null, 'webfeedplugin']) {
                const k = `${where === A ? 'journal' : where === 'site' ? 'site' : 'wizard'}-${row ? 'upgrade' : 'upload'}`;
                await B.step(k, async (o) => {
                    await list(page, L, where); const g0 = rowsOf(await G.readGrid(page)).map((r) => `${r.id} ${say(r)}`).join();
                    for (const how of ['Cancel', 'Close', 'Escape']) { const w = await openWindow(page, row); if (how === 'Cancel') { o.window = await readWindow(w); await B.snap(page, k); } o[how] = await exits(o, w, how); await page.keyboard.press('Escape').catch(() => {}); await sleep(400); }
                    for (const how of ['Cancel', 'Close']) { const w = await openWindow(page, row); const c = await choose(page, w, good); const r = await readWindow(w); if (how === 'Cancel') await B.snap(page, `${k}-chosen`); o[`chosen-${how}`] = {...c, chosen: !!r.chosen, controls: r.controls, ...(await exits(o, w, how))}; }
                    { const w = await openWindow(page, row); o.reopened = {chosen: (await readWindow(w)).chosen}; o.empty = await pressSave(page, w); await B.snap(page, `${k}-empty`); if (o.empty.windowOpen) { const c = await choose(page, H.win(page), good); o.chosenAfterRefusal = c.box; await exits(o, H.win(page), 'Cancel'); } }
                    o.sameRows = rowsOf(await G.readGrid(page)).map((r) => `${r.id} ${say(r)}`).join() === g0; await list(page, L, where); o.sameRowsReloaded = rowsOf(await G.readGrid(page)).map((r) => `${r.id} ${say(r)}`).join() === g0; o.server = L.db(P('win'));
                });
            }
            await B.step('picker', async (o) => { // "Upload File" itself, a second file, a file dropped
                await list(page, L, A); let w = await openWindow(page); const press = async (name) => { const fc = page.waitForEvent('filechooser', {timeout: 8000}).catch(() => null); await w.locator('#plupload').getByText(name, {exact: true}).first().click({timeout: 5000}).catch((e) => { o.pressError = flat(e.message, 200); }); return fc; };
                const a = page.waitForResponse((r) => /upload-plugin-file/.test(r.url()), {timeout: 20_000}).catch(() => null); const fc = await press('Upload File'); o.pickerOpened = !!fc; o.takesSeveral = fc && fc.isMultiple(); if (fc) await fc.setFiles(plain); await a; await sleep(600); o.first = flat(await w.locator('#plupload').innerText());
                const a2 = page.waitForResponse((r) => /upload-plugin-file/.test(r.url()), {timeout: 20_000}).catch(() => null); const f2 = await press('Change File'); o.changeOpened = !!f2; if (f2) await f2.setFiles(good); await a2; await sleep(600); o.second = flat(await w.locator('#plupload').innerText()); await B.snap(page, 'picker-changed');
                o.saved = await pressSave(page, w); o.server = L.db(P('win')); await list(page, L, A); o.row = find(await G.readGrid(page), PKG.idOf(P('win')));
                if (o.row !== 'not listed') o.deleted = (await del(page, L, PKG.idOf(P('win')))).notices;
            });
            await B.step('dropped', async (o) => { // a real drop, through the browser's own input
                await list(page, L, A); const w = await openWindow(page), b = await w.locator('#plupload').boundingBox(), c = await page.context().newCDPSession(page), at = {x: Math.round(b.x + 120), y: Math.round(b.y + b.height / 2)};
                const a = page.waitForResponse((r) => /upload-plugin-file/.test(r.url()), {timeout: 20_000}).then((r) => r.status()).catch(() => 'nothing sent');
                for (const type of ['dragEnter', 'dragOver', 'drop']) { await c.send('Input.dispatchDragEvent', {type, ...at, data: {items: [], files: [good], dragOperationsMask: 1}}); await sleep(200); }
                o.answer = await a; await sleep(600); o.box = flat(await w.locator('#plupload').innerText()); await B.snap(page, 'dropped'); o.saved = await pressSave(page, w); o.server = L.db(P('win'));
            });
            await B.step('left', async (o) => { await list(page, L, A); const w = await openWindow(page); await choose(page, w, good); o.page = await exits(o, w, 'address'); o.url = page.url().replace(L.app.baseURL, ''); });
            await B.step('help', async (o) => { await list(page, L, A); const w = await openWindow(page); await loc(page, 'Upload A New Plugin: the file field', w.locator('input[type=file]')); await loc(page, 'Upload A New Plugin: "Cancel"', w.getByRole('link', {name: 'Cancel', exact: true})); o.top = await w.locator('button, a').evaluateAll((e) => e.filter((x) => x.getClientRects().length).map((x) => `${x.tagName.toLowerCase()} ${(x.innerText || x.getAttribute('aria-label') || '').trim()} ${x.getAttribute('href') || ''}`)); });
        } finally { B.F.dialogs = ev.dialogs; B.F.bad = ev.bad; H.record(`facts-${PART}`, B.F); await B.closeAll(); L.close(); }
    },

    async install(app) {
        const L = await lab(app, PART, journals('a', 'b')), B = bench(PART, L), dir = dirOf(L), {a: A, b: BJ} = L.S;
        const admin = await B.open('admin'), mA = await B.open(`${A}mgr`, A), mB = await B.open(`${BJ}mgr`, BJ), {page} = admin;
        const ids = (...k) => k.map((x) => PKG.idOf(P(x)));
        const everywhere = async (...k) => { const o = {}; for (const [n, pg, w] of [['admin A', page, A], ['admin B wizard', page, `wizard:${BJ}`], ['admin publicknowledge', page, 'publicknowledge'], ['site', page, 'site'], ['manager A', mA.page, A], ['manager B', mB.page, BJ]]) { await list(pg, L, w); const g = await G.readGrid(pg); o[n] = Object.fromEntries(ids(...k).map((id, i) => [k[i], find(g, id)])); } return o; };
        const t0 = new Date(), count = () => ({tasks: sql(L.app, 'SELECT count(*) FROM notifications WHERE level=3'), notifications: sql(L.app, 'SELECT count(*) FROM notifications'), eventLog: sql(L.app, 'SELECT count(*) FROM event_log'), emailLog: sql(L.app, 'SELECT count(*) FROM email_log')});
        const v = L.core().split('.'), newer = `${v[0]}.${v[1]}.9.9`;
        const steps = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE install SYSTEM "../../../lib/pkp/dtd/install.dtd">\n<install version="${newer}">\n</install>\n`;
        try {
            B.F.before = {core: L.core(), ...count(), log: L.log.since(0)};
            await B.step('journal-folder', async (o) => { await list(page, L, A); Object.assign(o, await upload(page, L, PKG.build(dir, {product: P('one'), name: 'K3 One Plugin'}), {product: P('one'), id: PKG.idOf(P('one'))})); await B.snap(page, 'journal-folder'); o.lists = await everywhere('one'); });
            await B.step('site-root', async (o) => { await list(page, L, 'site'); Object.assign(o, await upload(page, L, PKG.build(dir, {product: P('root'), name: 'K3 Root Plugin', root: true}), {product: P('root'), id: PKG.idOf(P('root'))})); o.lists = await everywhere('root'); });
            await B.step('wizard-on', async (o) => { await list(page, L, `wizard:${A}`); Object.assign(o, await upload(page, L, PKG.build(dir, {product: P('on'), name: 'K3 On Plugin', on: true}), {product: P('on'), id: PKG.idOf(P('on'))})); o.lists = await everywhere('on'); });
            for (const cat of ['blocks', 'themes', 'reports', 'paymethod', 'oaiMetadataFormats']) await B.step(`type-${cat}`, async (o) => { const k = `t${cat.slice(0, 3)}`; await list(page, L, A); Object.assign(o, await upload(page, L, PKG.build(dir, {product: P(k), cat, name: `K3 ${cat} plugin`}), {product: P(k), id: PKG.idOf(P(k))})); });
            await B.step('names-newer-version', async (o) => {
                const info = async () => { await page.goto(L.app.url('/index.php/index/en/admin/systemInfo')); await idle(page); return flat((await page.locator('main').innerText()).match(/[^\n]*(version|Version)[^\n]*\n[^\n]*\n[^\n]*/g)?.slice(0, 4).join(' / '), 400); };
                o.named = newer; o.infoBefore = await info(); o.coreBefore = L.core(); await list(page, L, A);
                Object.assign(o, await upload(page, L, PKG.build(dir, {product: P('core'), name: 'K3 Core Plugin', installXml: steps, step: 'rows', marker: outFile('marker-install.jsonl')}), {product: P('core'), id: PKG.idOf(P('core'))})); o.coreAfter = L.core(); o.infoAfter = await info(); await B.snap(page, 'sysinfo-after');
            });
            await B.step('journal-made-afterwards', async (o) => {
                const C = require('../../U59-stable-3_5_0/K1/lib.js'), made = `${L.S.t}made`.slice(0, 32); const cf = await C.openCreate(page, L.app);
                await C.fill(page, cf, {name: 'K3 Made', acronym: 'MD', contactName: 'Ma De', contactEmail: 'made@mail.test', country: 'Chile', path: made, langs: ['en'], primary: 'en', enabled: true});
                const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000}); await cf.getByRole('button', {name: 'Save', exact: true}).last().click(); o.status = (await w).status(); await idle(page);
                await list(page, L, made); const g = await G.readGrid(page); for (const k of ['one', 'root', 'on', 'tblo', 'tthe', 'trep', 'tpay', 'toai']) o[k] = find(g, PKG.idOf(P(k)));
            });
            await B.step('tick-untick-upgrade-delete', async (o) => { // q13: what each step leaves
                const id = PKG.idOf(P('one')); const leaves = async (name, fn) => { const c0 = count(), f = L.log.mark(), d0 = admin.ev.dialogs.length; const r = await fn(); await sleep(800); o[name] = {did: r, log: brief(L.log.since(f)), added: Object.fromEntries(Object.entries(count()).map(([k, x]) => [k, x - c0[k]]).filter(([, x]) => x)), dialogs: admin.ev.dialogs.slice(d0)}; };
                await list(page, L, A);
                await leaves('tick', async () => { const r = await G.pressBox(page, id); return {after: r.after, toast: r.toast.map((t) => t.text)}; });
                await leaves('untick', async () => { await H.quiet(page); const r = await G.pressBox(page, id, {answer: 'OK'}); return {window: r.window && r.window.text, after: r.after, toast: r.toast.map((t) => t.text)}; });
                await leaves('upload', async () => (await upload(page, L, PKG.build(dir, {product: P('q13'), name: 'K3 Sparrow Plugin'}), {})).notices);
                await sleep(3500);
                await leaves('upgrade', async () => (await upload(page, L, PKG.build(dir, {product: P('q13'), name: 'K3 Sparrow Plugin', version: '1.0.1.0'}), {rowId: PKG.idOf(P('q13'))})).notices);
                await leaves('refused', async () => (await upload(page, L, PKG.build(dir, {product: P('q13'), name: 'K3 Sparrow Plugin', version: '1.0.1.0'}), {})).notices);
                await sleep(3500); await list(page, L, A);
                await leaves('delete', async () => (await del(page, L, PKG.idOf(P('q13')))).notices);
            });
            await B.step('administration', async (o) => { // does any Administration page name the plugin or the steps
                await page.goto(L.app.url('/index.php/index/en/admin')); await idle(page); const links = await page.locator('main a').evaluateAll((a) => a.map((x) => [x.innerText.trim(), x.href])); o.links = links.map((l) => l[0]); await B.snap(page, 'administration');
                for (const [n, h] of links.filter(([, h]) => h.startsWith(L.app.baseURL) && !/expireSessions|clear|logout/i.test(h))) { await page.goto(h); await idle(page).catch(() => {}); const t = await page.locator('body').innerText(); o[n] = {names: /Sparrow|K3 (One|Root|On|Core) Plugin/i.test(t), chars: t.length}; }
                await list(page, L, A); const bell = page.getByRole('button', {name: /Tasks/}).first(); if (await bell.count()) { await bell.click(); await sleep(1200); o.tasks = flat(await page.locator('[role="dialog"]:visible, .pkp_modal:visible').last().innerText().catch(() => null), 300); await B.snap(page, 'tasks'); }
            });
            B.F.after = {core: L.core(), ...count(), mailAdmin: await L.app.mail.count({to: 'admin@mail.test', since: t0}).catch((e) => flat(e.message, 100)), mailMgr: await L.app.mail.count({to: `${A}mgr@mail.test`, since: t0}).catch((e) => flat(e.message, 100))};
        } finally { B.F.dialogs = admin.ev.dialogs; B.F.bad = admin.ev.bad; H.record(`facts-${PART}`, B.F); await B.closeAll(); L.close(); }
    },

    async refuse(app) {
        const L = await lab(app, PART, journals('a')), B = bench(PART, L), dir = dirOf(L), A = L.S.a, {page, ev} = await B.open('admin');
        const mine = P('ref'), id = PKG.idOf(mine), name = 'K3 Refused Plugin', pk = (s) => PKG.build(dir, {product: mine, name, ...s});
        const pk2 = (k, as) => PKG.build(dir, {product: P(`g${k}`), name: `K3 Good ${k} Plugin`, as});
        const raw = (as, body) => { const f = path.join(dir, as); fs.writeFileSync(f, body); return f; };
        const folders = () => fs.readdirSync(path.join(L.root, 'plugins/generic')).length;
        const tryOne = (k, file, {product = mine, clean = true, shot = false} = {}) => B.step(k, async (o) => {
            const f0 = folders(); Object.assign(o, await upload(page, L, file(), {product, id: PKG.idOf(product)})); o.foldersGained = folders() - f0; if (shot) await B.snap(page, k);
            if (clean && o.row !== 'not listed') { o.cleaned = (await del(page, L, PKG.idOf(product))).notices.map((n) => n.text); await sleep(3000); }
            o.tempLeft = fs.readdirSync('/tmp').filter((x) => x.startsWith('k3')).length;
        });
        try {
            await list(page, L, A);
            await tryOne('shipped-same', () => PKG.pack(path.join(dir, 'webFeed.tar.gz'), path.join(L.root, 'plugins/generic'), ['webFeed']), {product: 'webFeed', clean: false, shot: true});
            await tryOne('first-1.0.1.0', () => pk({version: '1.0.1.0'}), {clean: false});
            await tryOne('same-1.0.1.0', () => pk({version: '1.0.1.0'}), {clean: false});
            await tryOne('older-1.0.0.0', () => pk({version: '1.0.0.0'}), {clean: false});
            await tryOne('newer-1.0.2.0', () => pk({version: '1.0.2.0'}), {clean: false, shot: true});
            await B.step('reload', async (o) => { await list(page, L, A); o.row = find(await G.readGrid(page), id); o.server = L.db(mine); o.deleted = (await del(page, L, id)).notices.map((n) => n.text); await sleep(3000); });
            await tryOne('no-version-file', () => PKG.buildTree(dir, 'noversion.tar.gz', {'k3nover/README.txt': 'none\n'}), {shot: true});
            await tryOne('version-file-two-folders-down', () => pk({deep: true, as: 'k3deep.tar.gz'}));
            await tryOne('not-a-plugin-type', () => PKG.buildTree(dir, 'badtype.tar.gz', {[`${mine}/version.xml`]: PKG.versionXml({product: mine, type: 'core.k3'})}), {shot: true});
            await tryOne('unknown-category', () => PKG.buildTree(dir, 'badcat.tar.gz', {[`${mine}/version.xml`]: PKG.versionXml({product: mine, type: 'plugins.nosuch'})}));
            await tryOne('version-file-no-xml', () => PKG.buildTree(dir, 'notxml.tar.gz', {[`${mine}/version.xml`]: 'not xml at all\n'}));
            await tryOne('version-file-empty-names', () => PKG.buildTree(dir, 'empty.tar.gz', {[`${mine}/version.xml`]: '<?xml version="1.0"?>\n<version></version>\n'}));
            await tryOne('text-file', () => raw('k3plain.txt', 'plain text\n'), {shot: true});
            await tryOne('text-as-tar.gz', () => raw('k3fake.tar.gz', 'This is a plain text file of some fifty characters.\n'), {shot: true});
            await tryOne('short-text-as-tar.gz', () => raw('k3short.tar.gz', 'plain text\n'));
            await tryOne('picture', () => raw('k3.png', Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')));
            await tryOne('no-ending', () => raw('k3noending', 'plain text\n'));
            await tryOne('older-after-deletion', () => pk({version: '1.0.0.0'}), {shot: true});
            await tryOne('good-as-zip', () => pk2('zip', 'k3good.zip'), {product: P('gzip'), shot: true});
            await tryOne('good-as-tgz', () => pk2('tgz', 'k3good.tgz'), {product: P('gtgz')});
            await tryOne('good-as-tar', () => pk2('tar', 'k3good.tar'), {product: P('gtar')});
            await tryOne('good-in-capitals', () => pk2('cap', 'K3GOOD.TAR.GZ'), {product: P('gcap')});
            await tryOne('good-renamed', () => pk2('ren', 'another name (1).tar.gz'), {product: P('gren')});
            await tryOne('good-in-another-folder', () => { const t = {}; for (const f of ['version.xml', `${PKG.classOf(P('goth'))}.php`, 'index.php']) t[`some-folder-1.0/${f}`] = require('child_process').execFileSync('tar', ['-xzOf', pk2('oth', 'k3plainname.tar.gz'), `${P('goth')}/${f}`]); return PKG.buildTree(dir, 'otherfolder.tar.gz', t); }, {product: P('goth')});
            await tryOne('empty-file', () => raw('k3empty.tar.gz', ''), {shot: true});
            await tryOne('three-megabytes', () => raw('k3big.tar.gz', Buffer.alloc(3 * 1024 * 1024, 7)), {shot: true});
            await B.step('end', async (o) => { await list(page, L, A); o.rows = rowsOf(await G.readGrid(page)).filter((r) => /k3/.test(r.id)).map((r) => r.id); await B.snap(page, 'end'); });
        } finally { B.F.dialogs = ev.dialogs; B.F.bad = ev.bad; H.record(`facts-${PART}`, B.F); await B.closeAll(); L.close(); }
    },

    async steps(app) {
        const L = await lab(app, PART, journals('a')), B = bench(PART, L), dir = dirOf(L), A = L.S.a, {page, ev} = await B.open('admin');
        const marker = outFile('marker-steps.jsonl'); fs.rmSync(marker, {force: true});
        const marks = () => (fs.existsSync(marker) ? fs.readFileSync(marker, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
        const one = (k, spec, shot = false) => B.step(k, async (o) => {
            const product = spec.product || P(k.replace(/[^a-z0-9]/g, '')), m0 = marks().length; await list(page, L, A);
            Object.assign(o, await upload(page, L, PKG.build(dir, {name: `K3 ${k}`, marker, ...spec, product}), {product, id: PKG.idOf(product)})); if (shot) await B.snap(page, k);
            o.ran = marks().slice(m0).map((m) => `${m.product} ${m.what}${m.message ? ` ${m.message}` : ''}`); await list(page, L, A); o.rowReloaded = find(await G.readGrid(page), PKG.idOf(product)); await sleep(2500);
        });
        try {
            B.F.staticPages = {tables: sql(L.app, "SELECT coalesce(to_regclass('static_pages')::text,'none')")};
            await one('ok', {step: 'ok'}); await one('rows', {step: 'rows'});
            B.F.rowsAfterOwnInstall = sql(L.app, `SELECT count(*) FROM ${P('rows')}_t`);
            await one('genfail', {step: 'fail'}, true); B.F.rowsAfterAnother = sql(L.app, `SELECT count(*) FROM ${P('rows')}_t`);
            await one('genfilter', {step: 'fail', filter: true});
            for (const [k, cat] of [['themefail', 'themes'], ['blockfail', 'blocks'], ['oaifail', 'oaiMetadataFormats'], ['payfail', 'paymethod'], ['reportfail', 'reports']]) await one(k, {step: 'fail', cat}, k === 'themefail');
            await one('themefail-again', {product: P('themefail'), step: 'fail', cat: 'themes'}, true);
            await one('themefail-corrected', {product: P('themefail'), step: 'ok', cat: 'themes', version: '1.0.1.0'}, true);
            await B.step('table-dropped', async (o) => { o.dropped = sql(L.app, `DROP TABLE IF EXISTS ${P('themefail')}_t`); });
            await one('themefail-after-the-drop', {product: P('themefail'), step: 'ok', cat: 'themes', version: '1.0.1.0'});
            await one('themefilter', {step: 'fail', cat: 'themes', filter: true});
            await one('generror', {step: 'error'}, true); await one('themeerror', {step: 'error', cat: 'themes'});
            await B.step('as-manager', async (o) => { const m = await B.open(`${A}mgr`, A); await list(m.page, L, A); const g = await G.readGrid(m.page); for (const k of ['genfail', 'themefail', 'generror']) o[k] = find(g, PKG.idOf(P(k))); });
        } finally { B.F.dialogs = ev.dialogs; B.F.bad = ev.bad; H.record(`facts-${PART}`, B.F); await B.closeAll(); L.close(); }
    },

    async types(app) { // part steps' failing step in the plugin types it leaves out
        const L = await lab(app, PART, journals('a')), B = bench(PART, L), dir = dirOf(L), A = L.S.a, {page, ev} = await B.open('admin'), marker = outFile('marker-types.jsonl'); fs.rmSync(marker, {force: true});
        try {
            for (const [k, cat] of [['gw', 'gateways'], ['md', 'metadata'], ['ie', 'importexport'], ['oai', 'oaiMetadataFormats']]) await B.step(k, async (o) => {
                await list(page, L, A); o.ok = (await upload(page, L, PKG.build(dir, {product: P(`${k}ok`), cat, name: `K3 ${k} ok`, marker}), {product: P(`${k}ok`), id: PKG.idOf(P(`${k}ok`))})).row; await sleep(2500); await list(page, L, A);
                Object.assign(o, await upload(page, L, PKG.build(dir, {product: P(k), cat, name: `K3 ${k}`, step: 'fail', marker}), {product: P(k), id: PKG.idOf(P(k))})); await sleep(2500); await list(page, L, A); o.rowReloaded = find(await G.readGrid(page), PKG.idOf(P(k)));
            });
        } finally { B.F.dialogs = ev.dialogs; B.F.bad = ev.bad; H.record(`facts-${PART}`, B.F); await B.closeAll(); L.close(); }
    },

    async delete(app) {
        const L = await lab(app, PART, journals('a', 'b', 'n')), B = bench(PART, L), dir = dirOf(L), {a: A, b: BJ, n: N} = L.S, {page, ev} = await B.open('admin');
        const mA = await B.open(`${A}mgr`, A), mB = await B.open(`${BJ}mgr`, BJ), marker = outFile('marker-delete.jsonl');
        const put = async (k, spec = {}) => { await list(page, L, A); const r = await upload(page, L, PKG.build(dir, {name: `K3 ${k} plugin`, marker, ...spec, product: P(k)}), {product: P(k), id: PKG.idOf(P(k))}); await sleep(2500); return r.notices.map((n) => n.text).concat(r.row); };
        const everywhere = async (k) => { const o = {}, id = PKG.idOf(P(k)); for (const [n, pg, w] of [['admin A', page, A], ['admin B wizard', page, `wizard:${BJ}`], ['site', page, 'site'], ['manager A', mA.page, A], ['manager B', mB.page, BJ]]) { await list(pg, L, w); o[n] = find(await G.readGrid(pg), id); } return o; };
        try {
            await B.step('ways-out', async (o) => { o.put = await put('tab', {step: 'ok'}); await list(page, L, A); for (const how of ['Cancel', 'Close', 'Escape']) o[how] = await del(page, L, PKG.idOf(P('tab')), {answer: how, product: P('tab'), name: how === 'Cancel' ? 'window' : null, S: B.snap}); await list(page, L, A); o.reloaded = find(await G.readGrid(page), PKG.idOf(P('tab'))); });
            await B.step('journal-table', async (o) => { const c = sql(L.app, 'SELECT count(*) FROM event_log'); Object.assign(o, await del(page, L, PKG.idOf(P('tab')), {product: P('tab'), name: 'deleted', S: B.snap})); o.lists = await everywhere('tab'); o.eventLog = sql(L.app, 'SELECT count(*) FROM event_log') - c; });
            await B.step('site', async (o) => { o.put = await put('site'); await list(page, L, 'site'); Object.assign(o, await del(page, L, PKG.idOf(P('site')), {product: P('site')})); o.lists = await everywhere('site'); });
            await B.step('wizard', async (o) => { o.put = await put('wiz'); await list(page, L, `wizard:${BJ}`); Object.assign(o, await del(page, L, PKG.idOf(P('wiz')), {product: P('wiz')})); o.lists = await everywhere('wiz'); });
            await B.step('read-only-folder', async (o) => { // the server cannot remove the files
                o.put = await put('ro', {cat: 'themes'}); const d = path.join(L.root, 'plugins/themes', P('ro')); await list(page, L, A);
                fs.chmodSync(d, 0o555); try { Object.assign(o, await del(page, L, PKG.idOf(P('ro')), {product: P('ro'), name: 'read-only', S: B.snap})); await list(page, L, A); o.reloaded = find(await G.readGrid(page), PKG.idOf(P('ro'))); o.filesLeft = fs.readdirSync(d); } finally { fs.chmodSync(d, 0o755); }
                o.then = await del(page, L, PKG.idOf(P('ro')), {product: P('ro')});
            });
            await B.step('sub-folder-read-only', async (o) => { // one folder below it only
                o.put = await put('sub', {locale: true}); const d = path.join(L.root, 'plugins/generic', P('sub')); await list(page, L, A);
                fs.chmodSync(path.join(d, 'locale/en'), 0o555); try { Object.assign(o, await del(page, L, PKG.idOf(P('sub')), {product: P('sub')})); await list(page, L, A); o.reloaded = find(await G.readGrid(page), PKG.idOf(P('sub'))); o.filesLeft = fs.existsSync(d) ? fs.readdirSync(d) : null; o.log2 = brief(L.log.since(0), 6); } finally { if (fs.existsSync(path.join(d, 'locale/en'))) fs.chmodSync(path.join(d, 'locale/en'), 0o755); }
            });
            await B.step('ticked-and-back', async (o) => { // ticked in A, deleted, the same package uploaded again
                o.put = await put('back'); await list(mA.page, L, A); o.tick = (await G.pressBox(mA.page, PKG.idOf(P('back')))).after; await list(page, L, A); Object.assign(o, await del(page, L, PKG.idOf(P('back')), {product: P('back')})); o.home = (await visit(mA.page, L, `/index.php/${A}`)).status; await sleep(3000);
                o.again = await put('back'); o.lists = await everywhere('back');
            });
            await B.step('french', async (o) => { o.put = await put('fr'); await list(page, L, 'publicknowledge', 'fr_CA'); o.url = page.url().replace(L.app.baseURL, ''); Object.assign(o, await del(page, L, PKG.idOf(P('fr')), {name: 'french', S: B.snap})); });
            await B.step('admin-with-no-role', async (o) => {
                o.roles = sql(L.app, `DELETE FROM user_user_groups WHERE user_id=(SELECT user_id FROM users WHERE username='admin') AND user_group_id IN (SELECT user_group_id FROM user_groups WHERE context_id=${L.ctxId(N)}) RETURNING user_group_id`);
                for (const [k, w] of [['website', N], ['wizard', `wizard:${N}`]]) { const s = o[k] = {opened: await list(page, L, w)}; if (s.opened.pluginsTab === false) { await B.snap(page, `no-role-${k}`); continue; } const d0 = ev.dialogs.length; s.links = await G.rowLinks(page, 'webfeedplugin'); s.upload = await upload(page, L, PKG.build(dir, {product: P(k.slice(0, 3)), name: `K3 ${k}`}), {product: P(k.slice(0, 3)), id: PKG.idOf(P(k.slice(0, 3)))}); await sleep(2500); await list(page, L, w); if (find(await G.readGrid(page), PKG.idOf(P(k.slice(0, 3)))) !== 'not listed') s.delete = await del(page, L, PKG.idOf(P(k.slice(0, 3))), {product: P(k.slice(0, 3))}); s.dialogs = ev.dialogs.slice(d0); await B.snap(page, `no-role-${k}`); }
            });
        } finally { B.F.dialogs = ev.dialogs; B.F.bad = ev.bad; H.record(`facts-${PART}`, B.F); await B.closeAll(); L.close(); }
    },

    async rows(app) {
        const L = await lab(app, PART, journals('a')), B = bench(PART, L), dir = dirOf(L), A = L.S.a, {page, ev} = await B.open('admin'), vis = await B.open();
        const DIRS = ['plugins', 'lib/pkp/plugins'], src = path.resolve(app.root);
        const folders = () => DIRS.flatMap((d) => fs.readdirSync(path.join(L.root, d)).filter((c) => fs.statSync(path.join(L.root, d, c)).isDirectory()).flatMap((c) => fs.readdirSync(path.join(L.root, d, c)).filter((x) => fs.statSync(path.join(L.root, d, c, x)).isDirectory()).map((x) => `${d}/${c}/${x}`)));
        const F0 = folders(), V0 = sql(L.app, "SELECT version_id FROM versions WHERE current=1 AND product_type LIKE 'plugins.%'").split('\n').filter(Boolean);
        const back = (gone) => { for (const f of gone) require('child_process').execFileSync('cp', ['-al', path.join(src, f), path.join(L.root, f)]); sql(L.app, `UPDATE versions SET current=1 WHERE version_id IN (${V0.join(',')})`); };
        try {
            await list(page, L, A); const g0 = rowsOf(await G.readGrid(page)); B.F.rows = g0.map((r) => `${r.cat} | ${r.name} | ${r.id}${r.disabled ? ' (locked)' : ''}`); B.F.home = (await visit(vis.page, L, `/index.php/${A}`)).status;
            for (const r of g0) await B.step(r.id, async (o) => {
                o.name = r.name; o.cat = r.cat; if (B.stale) await list(page, L, A); B.stale = true;
                const x = await del(page, L, r.id, {name: /counter|CrossrefExport|DataciteExport/i.test(r.id) ? r.id : null, S: B.snap}); Object.assign(o, {notices: x.notices.map((n) => `${n.kind}: ${n.text}`), sent: x.sent, rowAtOnce: x.rowAtOnce, log: x.log});
                o.foldersGone = F0.filter((f) => !folders().includes(f));
                const f = L.log.mark(); const l = await list(page, L, A); o.listStatus = l.status; const g1 = rowsOf(await G.readGrid(page)); o.gone = g0.filter((a) => !g1.some((b) => b.id === a.id)).map((a) => a.name); o.logReload = brief(L.log.since(f), 4); const h = await visit(vis.page, L, `/index.php/${A}`); o.home = h.status; o.homeStyled = h.styled; o.homeLog = h.log;
                back(o.foldersGone); await sleep(2500);
            });
            await B.step('crossref-manager-then-its-row', async (o) => { // the parent deleted: does the export row go too (q9)
                for (const id of ['crossrefplugin', 'dataciteplugin']) { await list(page, L, A); if (find(await G.readGrid(page), id) === 'not listed') { o[id] = 'no such row'; continue; } const ie = (g) => rowsOf(g).filter((r) => /Import/.test(r.cat)).map((r) => r.name); const s = o[id] = {before: ie(await G.readGrid(page))}; s.notices = (await del(page, L, id)).notices.map((n) => n.text); s.atOnce = ie(await G.readGrid(page)); await list(page, L, A); s.reloaded = ie(await G.readGrid(page)); await B.snap(page, `${id}-deleted`); back(F0.filter((f) => !folders().includes(f))); await sleep(2500); }
            });
            await B.step('counter-upgrade', async (o) => { // "Upgrade" on "COUNTER Reports", with its own folder at a higher version
                await list(page, L, A); const id = (rowsOf(await G.readGrid(page)).find((r) => /^counterreport/i.test(r.id)) || {}).id; if (!id) { o.row = 'no such row'; return; }
                for (const product of ['counter', 'counterReport']) { const d = path.join(dir, `c-${product}`); fs.rmSync(d, {recursive: true, force: true}); fs.cpSync(path.join(src, 'plugins/reports/counter'), path.join(d, product), {recursive: true}); const v = path.join(d, product, 'version.xml'); fs.writeFileSync(v, fs.readFileSync(v, 'utf8').replace(/<application>[^<]*/, `<application>${product}`).replace(/<release>[^<]*/, '<release>9.0.0.0')); await list(page, L, A); const r = await upload(page, L, PKG.pack(path.join(dir, `${product}.tar.gz`), d), {rowId: id, id}); o[product] = {notices: r.notices, row: r.row, folders: fs.readdirSync(path.join(L.root, 'plugins/reports')), windowOpen: r.windowOpen, log: r.log}; await B.snap(page, `counter-upgrade-${product}`); }
                o.versions = sql(L.app, "SELECT product||' '||major||'.'||minor||' current='||current FROM versions WHERE product ILIKE 'counter%'").split('\n');
            });
        } finally { B.F.bad = ev.bad; B.F.dialogs = ev.dialogs; H.record(`facts-${PART}`, B.F); await B.closeAll(); L.close(); }
    },

    async theme(app) {
        const keys = ['p', 'h', 'x', 'u', 'd'], item = {};
        const L = await lab(app, PART, async (api) => { const S = await journals(...keys)(api); for (const k of keys) { const c = S[k]; if (app.name === 'ojs') await api.createSubmission({tag: `${c}s`.slice(0, 32), context: c, submitter: `${c}mgr`, title: `K3 item ${k}`, published: true}).then((r) => { item[k] = r.submissionId; }).catch((e) => { item[k] = flat(e.message, 200); }); else await api.createSubmission({tag: `${c}s`.slice(0, 32), context: c, submitter: `${c}mgr`, title: `K3 item ${k}`, published: true, ...(app.name === 'ops' ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {})}).then((r) => { item[k] = r.submissionId; }).catch((e) => { item[k] = flat(e.message, 200); }); } return S; });
        const B = bench(PART, L), dir = dirOf(L), admin = await B.open('admin'), {page} = admin, mgr = await B.open(), out = await B.open(), TH = CTX[app.name];
        const used = (c) => sql(L.app, `SELECT setting_value FROM ${TH[2]} WHERE ${TH[1]}=${L.ctxId(c)} AND setting_name='themePluginPath'`);
        const pages = async (c, k) => { const o = {}; for (const [n, p] of [['home', ''], ['about', '/about'], ['item', `/${{ojs: 'article/view', omp: 'catalog/book', ops: 'preprint/view'}[app.name]}/${item[k]}`]]) { const v = await visit(out.page, L, `/index.php/${c}${p}`); o[n] = `${v.status}, ${v.chars} characters, ${v.styled ? 'styled' : 'unstyled'}${v.own ? `, "${v.own}"` : ''}`; if (v.log.length) o[`${n}Log`] = v.log; if (n === 'home') { await B.snap(out.page, `${k}-${B.at}`); o.homeText = v.text; } } o.stored = used(c); return o; };
        try {
            B.F.items = item;
            for (const [k, override, untick] of [['p', null, true], ['h', 'home', true], ['x', 'header', true], ['u', null, false]]) await B.step(k, async (o) => {
                const c = L.S[k], product = P(`th${k}`), id = PKG.idOf(product), label = `K3 ${k} theme`; B.at = 'before'; o.before = await pages(c, k);
                await list(page, L, c); o.put = (await upload(page, L, PKG.build(dir, {product, cat: 'themes', name: label, override, app: app.name, appRoot: path.resolve(app.root)}), {id})).row;
                await mgr.as(`${c}mgr`, c); await list(mgr.page, L, c); o.tick = (await G.pressBox(mgr.page, id)).after; const ch = await appearance(mgr.page, L, c, {choose: label, save: true}); o.chosen = [ch.answer.slice(0, 4), ch.after]; B.at = 'in-use'; o.inUse = await pages(c, k);
                if (untick) { await list(mgr.page, L, c); const r = await G.pressBox(mgr.page, id, {answer: 'OK'}); o.untick = {after: r.after, toast: r.toast.map((t) => t.text)}; B.at = 'unticked'; o.unticked = await pages(c, k); }
                await list(page, L, c); const d = await del(page, L, id, {product}); o.delete = {window: d.window.text, notices: d.notices, row: d.rowAtOnce, server: d.server, log: d.log}; await sleep(2500); B.at = 'deleted'; o.deleted = await pages(c, k); o.deletedAgain = await pages(c, k);
                o.appearance = (await appearance(mgr.page, L, c)).before; await B.snap(mgr.page, `${k}-appearance`); const nothing = await appearance(mgr.page, L, c, {save: true}); await B.snap(mgr.page, `${k}-save-nothing`); o.saveNothing = {answer: nothing.answer, foot: nothing.foot, errors: nothing.errors, notices: nothing.notices, log: nothing.log};
                if (override) { await clearTemplateCache(page, L); B.at = 'cache-deleted'; o.cacheDeleted = await pages(c, k); }
                const fix = await appearance(mgr.page, L, c, {choose: 'Default Theme', save: true}); o.fixed = [fix.answer.slice(0, 4), fix.after]; B.at = 'fixed'; o.fixedPages = await pages(c, k);
            });
            await B.step('default-theme-deleted', async (o) => { const c = L.S.d; o.before = await pages(c, 'd'); await list(page, L, c); const d = await del(page, L, 'defaultthemeplugin'); o.delete = {notices: d.notices, row: d.rowAtOnce, log: d.log}; await sleep(2500); B.at = 'default-deleted'; o.pages = await pages(c, 'd'); await mgr.as(`${c}mgr`, c).catch((e) => { o.signIn = flat(e.message, 200); }); o.appearance = await appearance(mgr.page, L, c).then((x) => x.before).catch((e) => flat(e.message, 200)); await B.snap(mgr.page, 'd-appearance'); });
        } finally { B.F.dialogs = admin.ev.dialogs; B.F.bad = [...admin.ev.bad, ...mgr.ev.bad]; H.record(`facts-${PART}`, B.F); await B.closeAll(); L.close(); }
    },

    async less(app) {
        const L = await lab(app, PART, journals('a', 'b')), B = bench(PART, L), dir = dirOf(L), {a: A, b: BJ} = L.S, {page} = await B.open('admin'), mgr = await B.open(`${A}mgr`, A), mB = await B.open(`${BJ}mgr`, BJ), out = await B.open();
        const product = P('less'), id = PKG.idOf(product), name = 'K3 Less Theme', C = {'1.0.0.0': '#a00001', '1.0.1.0': '#00a002', '1.0.2.0': '#0000a3'}, pk = (v) => PKG.build(dir, {product, cat: 'themes', name, version: v, less: C[v]});
        const colour = {'rgb(160, 0, 1)': '1.0.0.0', 'rgb(0, 160, 2)': '1.0.1.0', 'rgb(0, 0, 163)': '1.0.2.0'};
        const paints = async () => { const o = {}; for (const [n, pg, p] of [['home', out.page, ''], ['about', out.page, '/about'], ['home signed in', mgr.page, '']]) { const v = await visit(pg, L, `/index.php/${A}${p}`); o[n] = v.borderWidth === '9px' ? colour[v.border] || v.border : `no border (${v.status})`; } return o; };
        const shows = async (pg, w) => { await list(pg, L, w); const t = await descOf(pg, id); return t ? (t.match(/version (\S+?)\.?$/) || [null, t])[1] : 'not listed'; };
        try {
            await B.step('in-use', async (o) => { await list(page, L, A); const u = await upload(page, L, pk('1.0.0.0'), {id}); o.put = [u.notices, u.row]; o.otherLists = {site: await shows(page, 'site'), B: await shows(mB.page, BJ)}; await list(mgr.page, L, A); o.tick = (await G.pressBox(mgr.page, id)).after; o.chosen = (await appearance(mgr.page, L, A, {choose: name, save: true})).after; o.pages = await paints(); });
            const up = (k, v) => B.step(k, async (o) => {
                await list(page, L, A); const t0 = Date.now(), u = await upload(page, L, pk(v), {rowId: id, id}); o.notices = u.notices; o.row = u.row; o.descriptionOnThePage = await descOf(page, id);
                o.raw = []; const t1 = Date.now(); while (Date.now() - t1 < 6000) { const r = await mB.page.request.get(L.app.url(`/index.php/${BJ}/$$$call$$$/grid/settings/plugins/settings-plugin-grid/fetch-grid`)).then((x) => x.text()).catch((e) => e.message); o.raw.push(`${Date.now() - t0} ms: ${(r.match(/U62 K3 check, version (\d\.\d\.\d\.\d)/) || [null, 'none'])[1]}`); await sleep(300); }
                o.lists = {A: await shows(mgr.page, A), B: await shows(mB.page, BJ), site: await shows(page, 'site'), wizard: await shows(page, `wizard:${BJ}`)}; o.pages = await paints(); await B.snap(out.page, k);
            });
            await up('upgraded-1.0.1.0', '1.0.1.0');
            await B.step('template-cache-deleted', async (o) => { await clearTemplateCache(page, L); o.pages = await paints(); });
            await up('upgraded-1.0.2.0', '1.0.2.0');
            await B.step('theme-saved', async (o) => { o.save = (await appearance(mgr.page, L, A, {save: true})).answer.slice(0, 4); o.pages = await paints(); });
            await B.step('deleted', async (o) => { await appearance(mgr.page, L, A, {choose: 'Default Theme', save: true}); await list(page, L, A); o.notices = (await del(page, L, id)).notices; o.lists = {A: await shows(mgr.page, A), B: await shows(mB.page, BJ), site: await shows(page, 'site'), wizard: await shows(page, `wizard:${BJ}`)}; });
        } finally { await B.closeAll(); L.close(); }
    },

    async runner(app) {
        const L = await lab(app, PART, journals('a'), [['schedule', 'task_runner', 'On']]), B = bench(PART, L), dir = dirOf(L), A = L.S.a, {page, ev} = await B.open('admin');
        const put = async (k, spec) => { await list(page, L, A); const r = await upload(page, L, PKG.build(dir, {name: `K3 ${k} plugin`, ...spec, product: P(k)}), {id: PKG.idOf(P(k))}); return [r.row, r.log]; };
        const cases = [['themelocale', {cat: 'themes', locale: true}], ['themebare', {cat: 'themes'}], ['genlocale', {locale: true}], ['genticked', {locale: true}, 'tick'], ['themenotdue', {cat: 'themes', locale: true}, 'soon'], ['gennotdue', {locale: true}, 'soon']];
        const mail = async (since) => { try { const r = await (await fetch(`${process.env.MAILPIT_URL || L.app.mailpitUrl || 'http://127.0.0.1:8025'}/api/v1/messages?limit=100`)).json(); return r.messages.filter((m) => new Date(m.Created) > since && /task/i.test(m.Subject)).map((m) => `${m.Subject} -> ${m.To.map((t) => t.Address)}`); } catch (e) { return flat(e.message, 80); } };
        try {
            B.F.config = (fs.readFileSync(L.app.configFile, 'utf8').match(/^task_runner.*$/gm) || []);
            for (const [k, spec, how] of cases) await B.step(k, async (o) => {
                const t0 = new Date(); o.put = await put(k, spec); if (how === 'tick') o.tick = (await G.pressBox(page, PKG.idOf(P(k)))).after; await list(page, L, A);
                Object.assign(o, await del(page, L, PKG.idOf(P(k)), {product: P(k), wait: how === 'soon' ? 0 : 65})); o.log = H.brief(o.log, 30); const f = L.log.mark(); await list(page, L, A); o.nextPageLog = L.log.since(f); const v = await visit(page, L, `/index.php/${A}`); o.home = [v.status, v.log]; o.taskMail = await mail(t0);
            });
        } finally { B.F.dialogs = ev.dialogs; B.F.bad = ev.bad; H.record(`facts-${PART}`, B.F); await B.closeAll(); L.close(); }
    },

    async due(app) { // a daily task due in the run the deletion starts: its last run put back two days (the first page load after midnight)
        const L = await lab(app, PART, journals('a'), [['schedule', 'task_runner', 'On']]), B = bench(PART, L), dir = dirOf(L), A = L.S.a, {page, ev} = await B.open('admin'), out = await B.open();
        const last = () => sql(L.app, "SELECT setting_value FROM site_settings WHERE setting_name='taskRunnerLastRunSummary'");
        const back = () => { const v = JSON.parse(last()); for (const r of v) if (/RemoveFailedJobs|RemoveExpiredInvitations/.test(r.taskName)) r.lastRun -= 172800; sql(L.app, `UPDATE site_settings SET setting_value='${JSON.stringify(v).replace(/'/g, "''")}' WHERE setting_name='taskRunnerLastRunSummary'`); return v.length; };
        const ran = () => JSON.parse(last()).filter((r) => /RemoveFailedJobs|RemoveExpiredInvitations/.test(r.taskName)).map((r) => `${r.taskName.split('\\').pop()} ${Math.round((Date.now() / 1000 - r.lastRun) / 3600)} h ago`);
        const files = () => { try { return fs.readdirSync(path.join(L.filesDir || '', 'scheduledTaskLogs')).length; } catch { return null; } };
        try {
            await B.step('first-run', async (o) => { await visit(out.page, L, `/index.php/${A}`); await sleep(62_000); await visit(out.page, L, `/index.php/${A}`); await sleep(3000); o.tasks = ran(); });
            await B.step('no-deletion', async (o) => { await sleep(62_000); o.n = back(); const f = L.log.mark(); await visit(out.page, L, `/index.php/${A}`); await sleep(4000); o.log = L.log.since(f); o.tasks = ran(); });
            for (const [k, spec] of [['duetheme', {cat: 'themes', locale: true}], ['duegen', {locale: true}], ['duebare', {cat: 'themes'}]]) await B.step(k, async (o) => {
                await list(page, L, A); o.put = (await upload(page, L, PKG.build(dir, {name: `K3 ${k} plugin`, ...spec, product: P(k)}), {id: PKG.idOf(P(k))})).row; await list(page, L, A); await sleep(1500); back(); const t0 = new Date(), f = L.log.mark();
                const d = await del(page, L, PKG.idOf(P(k)), {product: P(k), wait: 65}); await sleep(3000); o.notices = d.notices.map((n) => `${n.kind}: ${n.text}`); o.server = d.server; o.log = L.log.since(f).filter((l) => !/^#\d/.test(l)).map((l) => l.slice(0, 420)); o.tasks = ran();
                const r = await fetch(`${process.env.MAILPIT_URL || L.app.mailpitUrl || 'http://127.0.0.1:8029'}/api/v1/messages?limit=50`).then((x) => x.json()).catch(() => null); o.mail = r ? r.messages.filter((m) => new Date(m.Created) > t0 && /task/i.test(m.Subject)).map((m) => m.Subject) : 'mail catcher not read';
                const g = L.log.mark(); await list(page, L, A); o.next = L.log.since(g); await sleep(62_000); const h = L.log.mark(); await visit(out.page, L, `/index.php/${A}`); await sleep(3000); o.nextRun = [L.log.since(h), ran()];
            });
        } finally { B.F.dialogs = ev.dialogs; B.F.bad = ev.bad; H.record(`facts-${PART}`, B.F); await B.closeAll(); L.close(); }
    },

    async partly(app) { // one folder of a plugin cannot be emptied: what "Delete" leaves, and the ways on; the order files go in is the disk's, so six plugins
        const L = await lab(app, PART, journals('a')), B = bench(PART, L), dir = dirOf(L), A = L.S.a, {page, ev} = await B.open('admin'), out = await B.open();
        const up = async (k, version) => { await list(page, L, A); const u = await upload(page, L, PKG.build(dir, {product: P(k), name: `K3 ${k} plugin`, locale: true, version}), {product: P(k), id: PKG.idOf(P(k))}); await sleep(2500); return {notices: u.notices.map((n) => n.text), row: u.row, server: u.server}; };
        try {
            for (const k of ['pa', 'pb', 'pc', 'pd', 'pe', 'pf']) await B.step(k, async (o) => {
                const id = PKG.idOf(P(k)), d = path.join(L.root, 'plugins/generic', P(k)), sub = path.join(d, 'locale/en'); o.put = (await up(k, '1.0.0.0')).row; await list(page, L, A);
                fs.chmodSync(sub, 0o555); try { const r = await del(page, L, id, {product: P(k)}); o.notices = r.notices.map((n) => `${n.kind}: ${n.text}`); o.rowAtOnce = r.rowAtOnce; } finally { fs.chmodSync(sub, 0o755); }
                o.left = fs.readdirSync(d); await sleep(2500); const f = L.log.mark(); await list(page, L, A); o.row = find(await G.readGrid(page), id); await visit(out.page, L, `/index.php/${A}`); o.log = brief(L.log.since(f), 6).map((l) => l.slice(0, 160)); await B.snap(page, k);
                if (o.row === 'not listed') { o.same = await up(k, '1.0.0.0'); o.newer = await up(k, '1.0.1.0'); } else o.again = (await del(page, L, id, {product: P(k)})).notices.map((n) => n.text);
                fs.rmSync(d, {recursive: true, force: true}); await sleep(2500);
            });
        } finally { B.F.dialogs = ev.dialogs; B.F.bad = ev.bad; H.record(`facts-${PART}`, B.F); await B.closeAll(); L.close(); }
    },

    async acron(app) {
        const L = await lab(app, PART, async () => ({}), []) /* the upgraded site has no [schedule] section: the runner is on by default */, B = bench(PART, L), {page, ev} = await B.open('admin'), out = await B.open(), J = app.contextPath;
        try {
            B.F.stale = sql(L.app, "SELECT product_type||' '||product FROM versions WHERE current=1 AND product_type LIKE 'plugins.%'").split('\n').filter((l) => { const [t, p] = l.split(' '); return !fs.existsSync(path.join(L.root, t.replace('.', '/'), p)) && !fs.existsSync(path.join(L.root, 'lib/pkp', t.replace('.', '/'), p)); });
            const names = async (k) => { const r = rowsOf(await G.readGrid(page)); return {[k]: r.length, acron: r.filter((x) => /acron/i.test(x.id + x.name)).map((x) => x.name), counter: r.filter((x) => /counter/i.test(x.id)).map(say), orcid: r.filter((x) => /orcid/i.test(x.id)).map(say), resolver: r.filter((x) => /resolver/i.test(x.id)).map(say)}; };
            await B.step('journal', async (o) => { Object.assign(o, await list(page, L, J), await names('rows')); await B.snap(page, 'journal'); });
            await B.step('sysinfo', async (o) => { await page.goto(L.app.url('/index.php/index/en/admin/systemInfo')); await idle(page); const t = await page.locator('body').innerText(); o.names = (t.match(/.*(acron|resolver|counterReport|orcid).*/gi) || []); await B.snap(page, 'sysinfo'); });
            await B.step('create', async (o) => { const C = require('../../U59-stable-3_5_0/K1/lib.js'); const cf = await C.openCreate(page, L.app); await C.fill(page, cf, {name: 'K3 Second', acronym: 'SE', contactName: 'Se Co', contactEmail: 'se@mail.test', country: 'Chile', path: 'k3second', langs: ['en'], primary: 'en', enabled: true}); const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000}); await cf.getByRole('button', {name: 'Save', exact: true}).last().click(); o.status = (await w).status(); await idle(page); });
            await B.step('site', async (o) => { Object.assign(o, await list(page, L, 'site'), await names('rows')); await B.snap(page, 'site'); });
            await B.step('pages', async (o) => {
                for (const p of [`/index.php/${J}`, `/index.php/${J}/about`, `/index.php/${J}/search`, '/index.php/index', `/index.php/${J}/oai?verb=Identify`]) { const v = await visit(out.page, L, p); o[p] = [v.status, v.log]; }
                for (const p of [`/index.php/${J}/dashboard/editorial`, `/index.php/${J}/management/settings/context`, `/index.php/${J}/management/tools`, `/index.php/${J}/stats/publications/publications`, '/index.php/index/en/admin']) { const f = L.log.mark(), r = await page.goto(L.app.url(p)); await idle(page).catch(() => {}); o[p] = [r.status(), brief(L.log.since(f), 5)]; }
                await sleep(65_000); const v = await visit(out.page, L, `/index.php/${J}`); await sleep(3000); o.afterIdle = [v.status, v.log]; const w = await visit(out.page, L, `/index.php/${J}/about`); o.next = [w.status, w.log];
            });
            const all = fs.readFileSync(L.log.file, 'utf8').split(L.root).join('').split('\n'); B.F.logLines = {acron: all.filter((l) => /acron/i.test(l)).length, resolver: all.filter((l) => /resolver/i.test(l) && !/PHP Deprecated/.test(l)).slice(0, 5), counterReport: all.filter((l) => /counterReport/.test(l)).length, orcidProfile: all.filter((l) => /orcidProfile/.test(l)).length, total: all.length, kept: brief(L.log.since(0), 20)};
        } finally { B.F.dialogs = ev.dialogs; B.F.bad = ev.bad; H.record(`facts-${PART}`, B.F); await B.closeAll(); L.close(); }
    },
};

forEachApp(async (app) => {
    if (!parts[PART]) throw new Error(`no PART "${PART}"`);
    try { await parts[PART](app); } catch (e) { console.log(`[k3 ${app.name}] PART ${PART} STOPPED: ${flat(e.stack || e.message, 1200)}`); process.exitCode = 1; }
});
