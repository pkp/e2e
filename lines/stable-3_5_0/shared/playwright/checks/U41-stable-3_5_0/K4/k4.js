// U41 "Contributors & affiliations" on stable-3_5_0, claim check K4: the contributors list itself. Spec:
// lines/stable-3_5_0/docs/specs/U41-contributors-and-affiliations.md, Rules 1, 3, 5 to 8, Side effects (all but the registry copy and
// the change of language); register A1, A3 and the retired A15, A30; notes v7, v8, v15. Records only; the reader judges.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U41-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=<part> \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U41-stable-3_5_0/K4/k4.js
// then again with PROBE_RUN=s2. No bin/app-lock.sh in front: the script takes the app's shared lock itself and lets it go between
// screens (lib.js, HOLD). Every part seeds its own scratch context (tag u41k4…), so parts run side by side (bin/par.sh).
// PART= a comma list, default all:
//   order    Rules 3, 6, 7, A1, A15: one, two, three contributors; an unchanged "Edit" saved; three reloads; "Order", the arrows, "Cancel",
//            "Save Order"; a fourth after it; Author/Translator grouping both ways; a role's title box; no family name; a preferred name;
//            order mode left unsaved (another entry, Close, reload, Back); the list as every level reads it
//   remove   Rule 5: the dialog and its ways out, a contributor, the primary contact, the last one, the emptied list's buttons, the
//            publishing window; a contributor somebody else has just deleted: "Delete", "Set Primary Contact", "Save Order"
//   version  Rules 1, 6: a published item, its order saved and never saved, "Create New Version", edits on either side, the public page
//   tick     Rule 8, A3: the box unticked on a later and on the first contributor; Preview, every listing, the landing page
//   silence  Side effects: the log, the emails and the notifications after each action, unpublished and published; the ORCID request
//   wizard   Rules 3, 5 to 7, A1 in the submission wizard, its "Review" step, and the log after "Submit"
//   xml      Side effects: Native XML export and import on screen, a preferred name, the page's tags, OAI-PMH; A30's REST edit
//   many     Rule 6's other end: imported items with 3, 45 and 70 contributors, 45 with two affiliations each, "Save Order"
//   affs     Rules 1, 6 beside Fields "Affiliations": the order of one contributor's three institutions over 14 unchanged saves
// Outputs in .reports/U41-stable-3_5_0/ccK4/: <part>-facts-<run>-<app>.json (one key per read; "… FAILED" a step that stopped),
// <part>-NN-<name>-<run>-<app>.{json,png}, the kit's run record (crashes). lib.js beside this file holds the helpers. Never in CI.
const fs = require('fs');
const path = require('path');
const {forEachApp, loc, note, sql, drainJobs, apiAs, outFile, idle, serverLog} = require('../../../probe');
const {make, locked, sleep, flat, rel, ROR, LINE} = require('./lib.js');

const ALL = ['order', 'remove', 'version', 'tick', 'silence', 'wizard', 'xml', 'many', 'affs'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const parts = {};
const TR = {customRoles: [{key: 'tr', level: 'author', name: 'Translator', abbrev: 'TR'}]};
const word = () => { const p = (s) => s[Math.floor(Math.random() * s.length)]; let w = ''; for (let i = 0; i < 4; i++) w += p('bcdfgklmnprtvz') + p('aeiou'); return w + p('kmnptv'); };
const people = (K) => (t) => [K.user(t, 'm', ['manager'], 'Mona', 'Manager'), K.user(t, 'a', ['author'], 'Quilla', 'Brandt'), K.user(t, 's', ['sectionEditor'], 'Sid', 'Section')];
const short = (l) => l.rows.map((r) => `${r.title} [${r.badges.join(', ')}] {${r.buttons.join(', ')}}${r.under ? ` under: ${r.under}` : ''}`);
const errs = (K, o) => K.fact('errors', Object.fromEntries(Object.entries(o).map(([k, S]) => [k, {errors: S.errors, asked: S.asked}])));

// ================================================================ order
parts.order = async (app) => {
    const K = make(app, 'order'), {isOPS, fact, step, snap, url, user} = K;
    const c = await K.context('or', {...(isOPS ? TR : {}), users: (t) => [...people(K)(t), user(t, 'n', ['sectionEditor'], 'Nil', 'Unboxed'), ...(isOPS ? [] : [user(t, 'e', ['editor'], 'Ed', 'Itor'), user(t, 'p', ['productionEditor'], 'Pro', 'Duction'), user(t, 'c', ['copyeditor'], 'Cop', 'Yeditor')])]});
    const X = await K.submission(c, 'x', {...(isOPS ? {} : {decisions: ['skipExternalReview']}), participants: [{username: `${c.t}s`, role: 'sectionEditor'}, {username: `${c.t}n`, role: 'sectionEditor', canChangeMetadata: false}, ...(isOPS ? [] : [{username: `${c.t}c`, role: 'copyeditor'}])]});
    fact('seed', {t: c.t, id: X.id});
    const M = await K.session(`${c.t}m`, c); const mail = (k) => `${c.t}${k}@mail.test`;
    const list = () => K.openList(M, c, X.id);
    try {
        if (isOPS) await step('tick-translator', () => K.changeRole(M, c, 'Translator', {titles: true}));
        await step('one', async () => { await list(); const o = {list: await K.readList(M.page), preview: await K.preview(M, 'one-preview'), db: K.authorsDb(X.id)}; await snap(M.page, 'one'); await loc(M.page, 'Contributors list: a row', K.row(M.page, 'Quilla')); return o; });
        await step('order-with-one', async () => { await K.press(M, 'Order'); const a = await K.readList(M.page); const w = await K.press(M, 'Save Order'); return {a: short(a), w, after: short(await K.readList(M.page))}; });
        await list();
        // the order-with-one save is what "never saved" must not have: a second item carries that end
        await step('add-two', async () => {
            const o = {};
            await K.add(M, {given: 'Tomas', family: 'Varga', email: mail('to'), role: 'Translator', affiliations: ['Alpha Univ', ROR]}); o.first = short(await K.readList(M.page));
            await K.add(M, {given: 'Nadia', family: 'Okoro', email: mail('na'), role: 'Author'}); const l = await K.readList(M.page); o.second = short(l); o.underLines = l.rows.map((r) => r.underLines);
            o.previewSamePage = (await K.preview(M, 'atb-preview')).rows; await snap(M.page, 'atb-list'); return o;
        });
        const N = await K.submission(c, 'n', {title: 'Never ordered'});
        await step('never-ordered', async () => {
            const o = {}; await K.openList(M, c, N.id);
            await K.add(M, {given: 'Tomas', family: 'Varga', email: mail('to'), role: 'Translator', affiliations: ['Alpha Univ']}); await K.add(M, {given: 'Nadia', family: 'Okoro', email: mail('na'), role: 'Author'});
            o.added = short(await K.readList(M.page)); o.db = K.authorsDb(N.id);
            o.editFirst = await K.edit(M, 'Quilla', {}); o.afterEditFirst = K.names(await K.readList(M.page));
            o.editMiddle = await K.edit(M, 'Tomas', {}); o.afterEditMiddle = K.names(await K.readList(M.page));
            o.reloads = []; for (let i = 0; i < 3; i++) { const r = await K.fresh(M, c, N.id, i ? null : 'never-reload'); o.reloads.push({names: K.names(r.list), preview: r.preview.rows}); }
            o.editLast = await K.edit(M, 'Nadia', {}); await K.openList(M, c, N.id); o.afterEditLast = K.names(await K.readList(M.page)); o.dbAfter = K.authorsDb(N.id); return o;
        });
        await step('order-mode', async () => {
            const o = {}; await list(); await K.press(M, 'Order'); const s = await snap(M.page, 'order-mode'); o.list = await K.readList(M.page); o.file = s.file;
            await loc(M.page, 'Order mode: a row\'s up arrow', K.row(M.page, 'Nadia').getByRole('button', {name: 'Increase position of Nadia Okoro', exact: true}));
            await K.arrow(M, 'Quilla Brandt', 'Increase'); o.firstUp = K.names(await K.readList(M.page)); await K.arrow(M, 'Nadia Okoro', 'Decrease'); o.lastDown = K.names(await K.readList(M.page));
            await K.arrow(M, 'Nadia Okoro', 'Increase', 2); o.moved = K.names(await K.readList(M.page)); o.writes = await K.press(M, 'Cancel'); const a = await K.readList(M.page); o.cancelled = short(a); o.header = a.header;
            await list(); o.reloaded = K.names(await K.readList(M.page)); return o;
        });
        // left unsaved, each way out
        await step('order-left', async () => {
            const o = {}; const f = K.flow(M, c);
            const start = async () => { await list(); await K.press(M, 'Order'); await K.arrow(M, 'Nadia Okoro', 'Increase', 2); return M.asked.length; };
            let n = await start(); await f.menuLink('Title & Abstract').first().click(); await idle(M.page); await sleep(1500); const s = await snap(M.page, 'left-by-menu'); o.menu = {asked: M.asked.slice(n), heading: flat(s.text.dialog, 200)};
            await f.menuLink('Contributors').first().click(); await idle(M.page); await sleep(1500); await snap(M.page, 'left-and-back'); o.menuBack = K.names(await K.readList(M.page)); o.menuHeader = (await K.readList(M.page)).header; o.menuPreview = (await K.preview(M)).rows; await list(); o.menuReload = K.names(await K.readList(M.page));
            n = await start(); await M.page.locator('[data-cy="active-modal"]').first().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1500); o.close = {asked: M.asked.slice(n), url: rel(M.page.url())}; await list(); o.closeReload = K.names(await K.readList(M.page));
            n = await start(); await M.page.keyboard.press('Escape'); await sleep(1500); o.escape = {asked: M.asked.slice(n), url: rel(M.page.url())}; await list(); o.escapeReload = K.names(await K.readList(M.page));
            n = await start(); await M.page.reload(); await idle(M.page); await sleep(1000); o.reload = {asked: M.asked.slice(n), names: K.names(await K.readList(M.page))};
            await M.go(url(c.t, '/en/dashboard/editorial')); n = await start(); await M.page.goBack(); await idle(M.page); await sleep(1500); o.back = {asked: M.asked.slice(n), url: rel(M.page.url())}; await list(); o.backReload = K.names(await K.readList(M.page));
            // back by the menu, then "Order" and "Save Order" with nothing moved
            await start(); await f.menuLink('Title & Abstract').first().click(); await idle(M.page); await sleep(1500); await f.menuLink('Contributors').first().click(); await idle(M.page); await sleep(1500); await K.press(M, 'Order'); await K.press(M, 'Save Order'); await list(); o.savedUntouched = K.names(await K.readList(M.page));
            if (/^Nadia/.test(o.savedUntouched[0])) { await K.press(M, 'Order'); await K.arrow(M, 'Nadia Okoro', 'Decrease', 2); await K.press(M, 'Save Order'); }
            return o;
        });
        await step('save-order', async () => {
            const o = {}; await list(); await K.press(M, 'Order'); await K.arrow(M, 'Nadia Okoro', 'Increase'); o.writes = await K.press(M, 'Save Order'); const s = await snap(M.page, 'saved-order'); o.notices = s.notices; o.samePage = short(await K.readList(M.page)); o.previewSamePage = (await K.preview(M, 'aat-preview')).rows;
            const r = await K.fresh(M, c, X.id, 'saved-order-reload'); o.reload = short(r.list); o.preview = r.preview; o.workflowHeader = flat(await K.flow(M, c).contributorsLine().innerText().catch((e) => e.message), 200);
            await K.add(M, {given: 'Lior', family: 'Halden', email: mail('li'), role: 'Author'}); o.fourth = K.names(await K.readList(M.page)); const r2 = await K.fresh(M, c, X.id); o.fourthReload = K.names(r2.list); o.fourthPreview = r2.preview.rows;
            o.edit = await K.edit(M, 'Nadia', {}); await list(); o.afterEdit = K.names(await K.readList(M.page)); o.db = K.authorsDb(X.id); return o;
        });
        await step('primary', async () => { const o = {}; await list(); o.writes = await K.setPrimary(M, 'Tomas'); const s = await snap(M.page, 'primary'); o.notices = s.notices; o.same = short(await K.readList(M.page)); await list(); o.reload = short(await K.readList(M.page)); return o; });
        await step('title-unticked', async () => { const o = {}; o.role = (await K.changeRole(M, c, 'Author', {titles: false})).writes; const r = await K.fresh(M, c, X.id, 'title-unticked'); o.rows = short(r.list); o.preview = r.preview.rows; o.back = (await K.changeRole(M, c, 'Author', {titles: true})).writes; o.after = (await K.fresh(M, c, X.id)).preview.rows; return o; });
        // the first contributor with no family name, then with a preferred name
        await step('abbreviated', async () => {
            const o = {}; await list(); await K.add(M, {given: 'Mononym', email: mail('mo'), role: 'Author'}); await K.press(M, 'Order'); await K.arrow(M, 'Mononym', 'Increase', 4); await K.press(M, 'Save Order'); let r = await K.fresh(M, c, X.id, 'mononym-first'); o.noFamily = {names: K.names(r.list), rows: r.preview.rows};
            await K.edit(M, 'Mononym', {preferred: 'Prof. Mono Nym'}); r = await K.fresh(M, c, X.id); o.preferredNoFamily = r.preview.rows; await K.edit(M, 'Prof. Mono', {family: 'Lastly'}); r = await K.fresh(M, c, X.id, 'preferred-first'); o.preferredFamily = {rows: r.preview.rows, names: K.names(r.list)};
            await K.press(M, 'Order'); o.arrows = (await K.readList(M.page)).rows[0].buttons; await K.press(M, 'Cancel'); return o;
        });
        for (const [k, u, v] of [['admin', 'admin', 'editorial'], ['sectionEditor', `${c.t}s`, 'editorial'], ['sectionEditor-unboxed', `${c.t}n`, 'editorial'], ['author', `${c.t}a`, 'mySubmissions'], ...(isOPS ? [] : [['editor', `${c.t}e`, 'editorial'], ['productionEditor', `${c.t}p`, 'editorial'], ['copyeditor', `${c.t}c`, 'editorial']])]) await step(`as-${k}`, async () => {
            const Y = await K.session(u, k === 'admin' ? null : c);
            try {
                await K.openList(Y, c, X.id, {view: v}); await snap(Y.page, `as-${k}`); const l = await K.readList(Y.page); const o = {header: l.header, rows: short(l), preview: (await K.preview(Y)).rows};
                if (['sectionEditor', 'admin'].includes(k) || (k === 'author' && isOPS)) { const last = K.names(l).at(-1).replace(/ (Author|Translator)$/, ''); await K.press(Y, 'Order'); await K.arrow(Y, last, 'Increase'); o.order = await K.press(Y, 'Save Order'); await K.openList(Y, c, X.id, {view: v}); o.after = K.names(await K.readList(Y.page));
                    await K.add(Y, {given: 'Temp', family: 'Orary', email: mail('te'), role: 'Author'}); o.primary = await K.setPrimary(Y, 'Temp'); o.removed = (await K.remove(Y, 'Temp')).writes; await K.openList(Y, c, X.id, {view: v}); o.end = short(await K.readList(Y.page)); await K.setPrimary(Y, 'Tomas'); }
                o.errors = Y.errors; return o;
            } finally { await Y.close(); }
        });
    } finally { errs(K, {M}); await M.close(); }
};

// ================================================================ remove
parts.remove = async (app) => {
    const K = make(app, 'remove'), {isOJS, isOPS, fact, step, snap} = K;
    const c = await K.context('rm', {...(isOPS ? TR : {}), users: people(K)}); const mail = (k) => `${c.t}${k}@mail.test`;
    // three items: one emptied, one for the concurrent deletes, one published with nobody
    const stage = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    const X = await K.submission(c, 'x', stage), Y = await K.submission(c, 'y');
    fact('seed', {t: c.t, X: X.id, Y: Y.id});
    const M = await K.session(`${c.t}m`, c), M2 = await K.session('admin');
    const aff = (sid) => Number(sql(app, `select count(*) from author_affiliations f join authors a on a.author_id=f.author_id join publications p on p.publication_id=a.publication_id where p.submission_id=${Number(sid)}`));
    try {
        await step('dialog', async () => {
            const o = {}; await K.openList(M, c, X.id); await K.add(M, {given: 'Tomas', family: 'Varga', email: mail('to'), role: 'Translator', affiliations: ['Alpha Univ', 'Beta Univ']}); await K.add(M, {given: 'Nadia', family: 'Okoro', email: mail('na'), role: 'Author', affiliations: ['Gamma Univ']});
            const before = short(await K.readList(M.page)); o.before = before; let x = await K.openDelete(M, 'Tomas'); await snap(M.page, 'delete-dialog'); Object.assign(o, {text: x.text, title: x.title, buttons: x.buttons}); await loc(M.page, 'the Delete question', x.d);
            let n = M.writes.length; await x.d.getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(900); o.cancel = {writes: M.writes.slice(n), same: JSON.stringify(short(await K.readList(M.page))) === JSON.stringify(before), open: await K.deleteDialog(M.page).count()};
            x = await K.openDelete(M, 'Tomas'); n = M.writes.length; await M.page.keyboard.press('Escape'); await sleep(900); o.escape = {writes: M.writes.slice(n), open: await K.deleteDialog(M.page).count(), list: await K.list(M.page).isVisible()};
            await K.openList(M, c, X.id); o.reload = JSON.stringify(short(await K.readList(M.page))) === JSON.stringify(before); o.affiliations = aff(X.id); return o;
        });
        await step('delete-one', async () => { const o = {}; o.r = await K.remove(M, 'Tomas'); const s = await snap(M.page, 'deleted-one'); o.notices = s.notices; o.same = short(await K.readList(M.page)); o.preview = (await K.preview(M)).rows; await K.openList(M, c, X.id); o.reload = short(await K.readList(M.page)); o.affiliations = aff(X.id); o.db = K.authorsDb(X.id); return o; });
        await step('add-after-delete', async () => { await K.add(M, {given: 'Lior', family: 'Halden', email: mail('li'), role: 'Author'}); await K.openList(M, c, X.id); return K.names(await K.readList(M.page)); });
        await step('delete-primary', async () => { const o = {}; o.r = await K.remove(M, 'Quilla'); const s = await snap(M.page, 'deleted-primary'); o.notices = s.notices; o.same = short(await K.readList(M.page)); o.preview = (await K.preview(M)).rows; await K.openList(M, c, X.id); o.reload = short(await K.readList(M.page)); o.db = K.authorsDb(X.id); return o; });
        await step('publishing-no-primary', async () => K.publishing(M, c, 'publishing-no-primary'));
        await step('delete-last', async () => {
            const o = {}; await K.openList(M, c, X.id); await K.remove(M, 'Nadia'); o.r = await K.remove(M, 'Lior'); await snap(M.page, 'emptied'); o.same = await K.readList(M.page); o.preview = await K.preview(M, 'emptied-preview'); await K.openList(M, c, X.id); o.reload = await K.readList(M.page); o.previewReload = (await K.preview(M)).rows; o.authors = K.authorsDb(X.id); o.affiliations = aff(X.id); return o;
        });
        await step('order-when-empty', async () => { const o = {}; o.on = await K.press(M, 'Order'); o.mode = await K.readList(M.page); await snap(M.page, 'empty-order'); o.save = await K.press(M, 'Save Order'); o.dialog = await K.topDialog(M); o.after = await K.readList(M.page); o.errors = M.errors.slice(); return o; });
        await step('publishing-nobody', async () => { await K.openList(M, c, X.id); return K.publishing(M, c, 'publishing-nobody'); });
        await step('add-after-empty', async () => { await K.openList(M, c, X.id); await K.add(M, {given: 'Newly', family: 'Added', email: mail('ne'), role: 'Author'}); const o = {same: short(await K.readList(M.page))}; await K.openList(M, c, X.id); o.reload = short(await K.readList(M.page)); return o; });
        // somebody else has just deleted the contributor
        const other = async (name) => { await K.openList(M2, c, Y.id); return (await K.remove(M2, name)).writes; };
        const names = ['Ada', 'Bea', 'Cid', 'Dov', 'Fay', 'Gus'];
        await step('gone-seed', async () => { await K.openList(M, c, Y.id); for (const n of names) await K.add(M, {given: n, family: 'Gone', email: mail(n.toLowerCase()), role: 'Author'}); return K.names(await K.readList(M.page)); });
        for (const [k, name, act] of [['delete', 'Ada', () => K.remove(M, 'Ada')], ['primary', 'Bea', () => K.setPrimary(M, 'Bea')], ['edit', 'Cid', async () => { const n = M.writes.length; await K.row(M.page, 'Cid').getByRole('button', {name: 'Edit', exact: true}).click(); await idle(M.page); await sleep(1200); return M.writes.slice(n); }]]) await step(`gone-${k}`, async () => {
            await K.openList(M, c, Y.id); const o = {other: await other(name)}; const e = M.errors.length; o.act = await act(); const s = await snap(M.page, `gone-${k}`); o.notices = s.notices; o.dialog = await K.topDialog(M); if (await K.deleteDialog(M.page).count()) { o.question = 'still open'; await K.deleteDialog(M.page).getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(600); }
            o.rows = short(await K.readList(M.page)); o.errors = M.errors.slice(e); await K.openList(M, c, Y.id); o.reload = short(await K.readList(M.page)); o.db = K.authorsDb(Y.id); return o;
        });
        await step('gone-order', async () => {
            await K.openList(M, c, Y.id); await K.press(M, 'Order'); await K.arrow(M, 'Fay Gone', 'Increase', 2); await K.arrow(M, 'Quilla Brandt', 'Decrease'); const o = {moved: K.names(await K.readList(M.page)), before: K.authorsDb(Y.id)};
            await K.openList(M2, c, Y.id); await K.add(M2, {given: 'Eli', family: 'Kept', email: mail('el'), role: 'Author'}); o.other = (await K.remove(M2, 'Dov')).writes; const log = serverLog(app), from = log.mark(); const e = M.errors.length;
            o.act = await K.press(M, 'Save Order'); const s = await snap(M.page, 'gone-order'); o.notices = s.notices; o.dialog = await K.topDialog(M); o.after = await K.readList(M.page); o.errors = M.errors.slice(e); o.log = log.since(from, {only: `/${c.t}/`}); await K.openList(M, c, Y.id); o.reload = short(await K.readList(M.page)); o.db = K.authorsDb(Y.id); return o;
        });
    } finally { errs(K, {M, M2}); await M.close(); await M2.close(); }
};

// ================================================================ version
parts.version = async (app) => {
    const K = make(app, 'version'), {isOPS, fact, step, snap} = K;
    const c = await K.context('ve', {...(isOPS ? TR : {}), users: people(K)}); const mail = (k) => `${c.t}${k}@mail.test`;
    const S1 = await K.submission(c, 'o', {title: 'Order saved', published: true}), S2 = await K.submission(c, 'n', {title: 'Order never saved', published: true});
    fact('seed', {t: c.t, saved: S1.id, never: S2.id});
    const M = await K.session(`${c.t}m`, c), R = await K.session(); const f = K.flow(M, c);
    const page = async (sid, n) => { const l = await K.landing(R, c, sid, n, {png: false}); return {status: l.status, names: (l.entries || []).map((e) => [e.name, e.affiliation])}; };
    const detail = async () => { const o = {}; for (const n of ['Quilla', 'Tomas', 'Nadia']) { const d = await K.openForm(M, n); const v = (k) => d.locator(`[name="${k}"]`).inputValue().catch(() => null); o[n] = {given: await v('givenName-en'), preferred: await v('preferredPublicName-en'), email: await v('email'), country: await v('country'), affiliations: await K.affiliationRows(d), choices: (await K.readForm(d)).filter((x) => x.options).map((x) => `${x.label}: ${x.options.filter((y) => /\*$/.test(y)).join('; ')}`)}; await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900); } return o; };
    try {
        if (isOPS) await step('tick-translator', () => K.changeRole(M, c, 'Translator', {titles: true}));
        for (const [k, v, saved] of [['saved', S1, true], ['never', S2, false]]) {
            await step(`${k}-before`, async () => {
                const o = {}; await K.openList(M, c, v.id); await K.edit(M, 'Quilla', {affiliations: ['Home Univ']}); await K.add(M, {given: 'Tomas', family: 'Varga', email: mail('to'), role: 'Translator', affiliations: ['Alpha Univ', 'Beta Univ'], unlisted: true}); await K.add(M, {given: 'Nadia', family: 'Okoro', preferred: 'Dr. Nadia O', email: mail('na'), role: 'Author'});
                await K.setPrimary(M, 'Tomas'); if (saved) { await K.press(M, 'Order'); await K.arrow(M, 'Dr. Nadia O', 'Increase', 2); await K.press(M, 'Save Order'); }
                const r = await K.fresh(M, c, v.id, `${k}-v1`); o.list = short(r.list); o.preview = r.preview.rows; o.detail = await detail(); o.landing = await page(v.id, `${k}-v1-landing`);
                await K.edit(M, K.names(r.list)[0].replace(/ (Author|Translator)$/, ''), {}); await K.edit(M, 'Tomas', {}); o.afterUnchangedEdits = K.names(await K.readList(M.page)); o.landingAfterEdits = []; for (let i = 0; i < 3; i++) o.landingAfterEdits.push((await page(v.id, `${k}-v1-again`)).names.map((x) => x[0])); o.db = K.authorsDb(v.id); return o;
            });
            await step(`${k}-new-version`, async () => {
                const o = {}; await K.openList(M, c, v.id); await f.createNewVersion(); await idle(M.page); await sleep(1500); const s = await snap(M.page, `${k}-created`); o.landed = flat(s.text.dialog, 200); const r = await K.fresh(M, c, v.id, `${k}-v2`); o.left = await f.controlsLeftItems(); o.list = short(r.list); o.preview = r.preview.rows; o.detail = await detail(); o.db = K.authorsDb(v.id); return o;
            });
            await step(`${k}-edit-new`, async () => {
                const o = {}; await K.openList(M, c, v.id); await K.edit(M, 'Quilla', {given: 'Quillana'}); await K.remove(M, 'Nadia'); await K.add(M, {given: 'Vera', family: 'Two', email: mail('ve'), role: 'Author'}); await K.setPrimary(M, 'Vera'); await K.openList(M, c, v.id); o.v2 = short(await K.readList(M.page));
                await f.chooseVersion(1); await idle(M.page); await sleep(1200); await snap(M.page, `${k}-v1-after`); o.v1Left = await f.controlsLeftItems(); o.v1 = short(await K.readList(M.page)); o.v1Preview = (await K.preview(M)).rows; o.landing = await page(v.id, `${k}-landing-after`);
                // and the other way: an edit on version 1
                await K.edit(M, 'Tomas', {given: 'Tomaso'}); await K.press(M, 'Order'); await K.arrow(M, 'Tomaso Varga', 'Increase', 2); o.v1Order = await K.press(M, 'Save Order'); o.v1Edited = short(await K.readList(M.page)); o.landingEdited = await page(v.id, `${k}-landing-edited`);
                await K.openList(M, c, v.id); o.v2After = short(await K.readList(M.page)); o.db = K.authorsDb(v.id); return o;
            });
        }
    } finally { errs(K, {M, R}); await M.close(); await R.close(); }
};

// ================================================================ affs
// The order of one contributor's affiliations over many saves with nothing changed, then over new versions.
parts.affs = async (app) => {
    const K = make(app, 'affs'), {fact, step} = K; const c = await K.context('af', {users: people(K)}); const mail = (k) => `${c.t}${k}@mail.test`;
    const X = await K.submission(c, 'x', {title: 'Three institutions', published: true}); fact('seed', {t: c.t, id: X.id});
    const M = await K.session(`${c.t}m`, c), R = await K.session(); const f = K.flow(M, c);
    const word = (l) => l.map((x) => (/^(\w+) Univ/.exec(x) || [])[1]).filter(Boolean).join(' ');
    const inEdit = async (n) => { const d = await K.openForm(M, n); const l = await K.affiliationRows(d); await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(700); return word(l); };
    const stored = () => sql(app, `select aa.author_id, aa.author_affiliation_id, aa.ctid from author_affiliations aa join authors a on a.author_id = aa.author_id join publications p on p.publication_id = a.publication_id where p.submission_id=${Number(X.id)} order by 1, 2`).split('\n');
    const read = async (n, png) => { const o = {edit: await inEdit(n)}; const l = await K.landing(R, c, X.id, png || 'landing', {png: Boolean(png)}); o.landing = (l.entries || []).filter((e) => e.affiliation).map((e) => `${e.name}: ${e.affiliation}`); return o; };
    try {
        await step('added', async () => { await K.openList(M, c, X.id); await K.add(M, {given: 'Tomas', family: 'Varga', email: mail('to'), role: K.isOPS ? undefined : 'Translator', affiliations: ['Alpha Univ', 'Beta Univ', 'Gamma Univ']}); return {...(await read('Tomas', 'added')), stored: stored()}; });
        await step('unchanged-saves', async () => { const o = []; for (let i = 1; i <= 14; i++) { await K.openList(M, c, X.id); await K.edit(M, 'Tomas', {}); o.push({save: i, ...(await read('Tomas', i === 14 ? 'last-save' : null)), stored: stored().map((x) => x.split('|').slice(1).join(' ')).join('; ')}); } return o; });
        await step('new-version', async () => { await K.openList(M, c, X.id); await f.createNewVersion(); await idle(M.page); await sleep(1500); await K.openList(M, c, X.id); const o = {edit: await inEdit('Tomas')}; await K.edit(M, 'Tomas', {}); o.editAfterSave = await inEdit('Tomas'); return o; });
    } finally { errs(K, {M, R}); await M.close(); await R.close(); }
};

// ================================================================ tick
parts.tick = async (app) => {
    const K = make(app, 'tick'), {isOMP, isOPS, fact, step, snap} = K; const w = word();
    const c = await K.context('ti', {...(isOPS ? TR : {}), users: people(K), categories: [{path: 'k4cat', title: 'K4 Category'}], ...(isOMP ? {series: [{path: 'k4ser', title: 'K4 Series'}], displayNewReleases: true} : {})}); const mail = (k) => `${c.t}${k}@mail.test`;
    const X = await K.submission(c, 'x', {title: `Item ${w} many`, published: true, categories: ['k4cat'], ...(isOMP ? {series: 'k4ser', newRelease: [{in: 'catalog'}]} : {})});
    fact('seed', {t: c.t, id: X.id, w});
    const M = await K.session(`${c.t}m`, c), R = await K.session();
    const read = async (n) => { await drainJobs(app); const r = await K.fresh(M, c, X.id, n); const l = await K.landing(R, c, X.id, `${n}-landing`); return {names: K.names(r.list), preview: r.preview.rows, listings: await K.listings(R, c, n, {word: w, png: true}), landing: (l.entries || []).map((e) => e.name)}; };
    try {
        await step('all-ticked', async () => { await K.openList(M, c, X.id); await K.add(M, {given: 'Tomas', family: 'Varga', email: mail('to'), role: 'Translator'}); await K.add(M, {given: 'Lior', family: 'Halden', email: mail('li'), role: 'Author'}); const d = await K.openForm(M, 'Lior'); const box = (await K.readForm(d)).find((x) => /Publication Lists/.test(x.label)); await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900); return {box, ...(await read('ticked'))}; });
        await step('one-unticked', async () => { await K.openList(M, c, X.id); await K.edit(M, 'Lior', {unlisted: true}); const o = {samePage: (await K.preview(M)).rows}; return {...o, ...(await read('unticked'))}; });
        await step('first-unticked', async () => { await K.openList(M, c, X.id); await K.press(M, 'Order'); await K.arrow(M, 'Lior Halden', 'Increase', 2); await K.press(M, 'Save Order'); return read('unticked-first'); });
        await step('all-unticked', async () => { await K.openList(M, c, X.id); await K.edit(M, 'Quilla', {unlisted: true}); await K.edit(M, 'Tomas', {unlisted: true}); return read('none-ticked'); });
        await step('role-words', async () => { const o = {role: (await K.changeRole(M, c, 'Author', {titles: false})).writes}; const r = await K.fresh(M, c, X.id); o.rows = short(r.list); o.preview = r.preview.rows; return o; });
    } finally { errs(K, {M, R}); await M.close(); await R.close(); }
};

// ================================================================ silence
parts.silence = async (app) => {
    const K = make(app, 'silence'), {isOPS, fact, step, snap} = K;
    const c = await K.context('si', {orcid: {}, ...(isOPS ? TR : {}), users: people(K)}); const mail = (k) => `${c.t}${k}@mail.test`;
    const parts_ = {participants: [{username: `${c.t}s`, role: 'sectionEditor'}]};
    const U = await K.submission(c, 'u', parts_), P = await K.submission(c, 'p', {title: 'Published', published: true, ...parts_});
    fact('seed', {t: c.t, U: U.id, P: P.id}); await drainJobs(app); await sleep(1500);
    const all = ['m', 'a', 's', 'to', 'na'].map(mail);
    const mails = async (since) => { const o = {}; for (const a of all) { const n = await app.mail.count({to: a, since}); if (n) o[a.replace(c.t, '')] = n; } return o; };
    const M = await K.session(`${c.t}m`, c);
    try {
        for (const [k, v] of [['unpublished', U], ['published', P]]) await step(k, async () => {
            const o = {}; const since = new Date(); await K.openList(M, c, v.id); const h0 = await K.history(M, c, v.id, `${k}-history-before`); const at = (n) => { o[n] = K.written(c, v.id); }; at('start');
            await K.openList(M, c, v.id);
            await K.add(M, {given: 'Tomas', family: 'Varga', email: mail('to'), role: 'Translator'}); at('add'); await K.add(M, {given: 'Nadia', family: 'Okoro', email: mail('na'), role: 'Author'}); at('add2');
            await K.edit(M, 'Tomas', {given: 'Tomaso'}); at('edit'); await K.press(M, 'Order'); await K.arrow(M, 'Nadia Okoro', 'Increase'); await K.press(M, 'Save Order'); at('order'); await K.remove(M, 'Nadia'); at('delete');
            await drainJobs(app); await sleep(1500); at('jobs'); await K.openList(M, c, v.id); const h1 = await K.history(M, c, v.id, `${k}-history-after`); o.historyBefore = h0.length; o.historyAfter = h1.length; o.mails = await mails(since);
            const s2 = new Date(); await K.openList(M, c, v.id); o.primary = await K.setPrimary(M, 'Tomaso'); at('primary'); await drainJobs(app); await sleep(1500); at('primaryJobs'); await K.openList(M, c, v.id); const h2 = await K.history(M, c, v.id, `${k}-history-primary`); o.historyPrimary = h2.slice(0, h2.length - h1.length); o.newest = h2.slice(0, 3); o.mailsPrimary = await mails(s2);
            await K.openList(M, c, v.id); await K.remove(M, 'Tomaso'); at('deletePrimary'); o.notices = (await snap(M.page, `${k}-end`)).notices; return o;
        });
        await step('orcid-request', async () => {
            const o = {}; await K.openList(M, c, U.id); await K.add(M, {given: 'Nadia', family: 'Okoro', email: mail('na'), role: 'Author'}); const since = new Date(); const d = await K.openForm(M, 'Nadia');
            const field = d.locator('.pkpFormField').filter({hasText: 'ORCID iD'}).last(); await field.getByRole('button', {name: 'Request verification', exact: true}).click(); const q = M.page.getByRole('dialog').filter({hasText: 'Would you like to send an email'}).last(); await q.waitFor({timeout: 15_000}); o.question = flat(await q.innerText()); await snap(M.page, 'orcid-question'); await q.getByRole('button', {name: 'Yes', exact: true}).click(); await idle(M.page); await sleep(1200);
            o.afterYes = {field: flat(await field.innerText(), 300), jobs: (await drainJobs(app)).counts, mails: await mails(since)}; o.save = await K.save(M, d); o.jobs = (await drainJobs(app)).counts; await sleep(2000); o.mails = await mails(since); const m = o.mails.na || Object.keys(o.mails).length ? await app.mail.find({to: mail('na'), since}).catch(() => null) : null; o.subject = m && m.Subject; o.written = K.written(c, U.id); return o;
        });
        // the people on the submission: their "Tasks"
        for (const u of ['a', 's']) await step(`tasks-${u}`, async () => { const Y = await K.session(`${c.t}${u}`, c); try { return sql(app, `select n.type, n.assoc_id, n.date_created from notifications n join users x on x.user_id=n.user_id where x.username='${c.t}${u}' order by 3`).split('\n'); } finally { await Y.close(); } });
    } finally { errs(K, {M}); await M.close(); }
};

// ================================================================ wizard
parts.wizard = async (app) => {
    const K = make(app, 'wizard'), {isOMP, isOPS, fact, step, snap, url} = K;
    const c = await K.context('wi', {...(isOPS ? TR : {}), users: people(K)}); const mail = (k) => `${c.t}${k}@mail.test`;
    const D = await K.submission(c, 'd', {title: 'A draft', submitted: false, ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]}), ...(isOMP ? {workType: 'monograph'} : {})});
    fact('seed', {t: c.t, id: D.id});
    const A = await K.session(`${c.t}a`, c); const p = A.page; const foot = p.locator('.submissionWizard__footer');
    const wizard = async () => { await A.go(url(c.t, `/en/submission?id=${D.id}`)); await sleep(1500); for (let i = 0; i < 4 && !(await K.list(p).isVisible().catch(() => false)); i++) { await foot.locator('button').last().click(); await idle(p); await sleep(1300); } await K.list(p).waitFor({timeout: 20_000}); await sleep(500); };
    const on = async () => { await foot.getByRole('button', {name: 'Continue', exact: true}).click(); await idle(p); await sleep(1500); };
    try {
        await step('list', async () => {
            const o = {}; await wizard(); o.written = K.written(c, D.id); await snap(p, 'open'); o.open = await K.readList(p); await K.add(A, {given: 'Tomas', family: 'Varga', email: mail('to'), role: 'Translator', affiliations: ['Alpha Univ', ROR]}); await K.add(A, {given: 'Nadia', family: 'Okoro', email: mail('na'), role: 'Author'});
            const l = await K.readList(p); await snap(p, 'three'); o.rows = short(l); o.under = l.rows.map((r) => [r.underLines, r.under]); o.preview = await K.preview(A, 'preview'); o.writtenAfter = K.written(c, D.id); await wizard(); o.reload = short(await K.readList(p)); return o;
        });
        await step('order', async () => {
            const o = {}; await K.press(A, 'Order'); await snap(p, 'order-mode'); const l = await K.readList(p); o.header = l.header; o.rows = short(l); await K.arrow(A, 'Nadia Okoro', 'Increase', 2); o.cancel = await K.press(A, 'Cancel'); o.cancelled = K.names(await K.readList(p));
            await K.press(A, 'Order'); await K.arrow(A, 'Nadia Okoro', 'Increase'); o.written = K.written(c, D.id); o.save = await K.press(A, 'Save Order'); o.writtenAfter = K.written(c, D.id); o.same = K.names(await K.readList(p)); o.preview = (await K.preview(A)).rows; await wizard(); o.reload = K.names(await K.readList(p)); return o;
        });
        await step('order-left', async () => {
            const o = {}; await K.press(A, 'Order'); await K.arrow(A, 'Tomas Varga', 'Increase', 2); const n = A.asked.length; await on(); o.asked = A.asked.slice(n); await snap(p, 'order-left'); o.next = flat(await p.locator('.submissionWizard').innerText().catch(() => null), 250);
            for (let i = 0; i < 3 && !(await p.locator('.submissionWizard__reviewPanel__body--contributors').isVisible().catch(() => false)); i++) await on(); await snap(p, 'order-left-review'); o.review = flat(await p.locator('.submissionWizard__reviewPanel__body--contributors').innerText().catch(() => null)); await wizard(); o.reload = K.names(await K.readList(p)); return o;
        });
        await step('delete', async () => { const o = {}; const x = await K.openDelete(A, 'Nadia'); o.text = x.text; o.buttons = x.buttons; await x.d.getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(900); o.kept = K.names(await K.readList(p)); o.written = K.written(c, D.id); o.r = await K.remove(A, 'Nadia'); o.writtenDelete = K.written(c, D.id); o.same = short(await K.readList(p)); o.primary = await K.setPrimary(A, 'Tomas'); o.writtenPrimary = K.written(c, D.id); o.afterPrimary = short(await K.readList(p)); await wizard(); o.reload = short(await K.readList(p)); return o; });
        await step('review', async () => {
            const o = {}; for (let i = 0; i < 4 && !(await foot.getByRole('button', {name: 'Submit', exact: true}).isVisible().catch(() => false)); i++) await on(); await sleep(1000); const s = await snap(p, 'review'); const b = p.locator('.submissionWizard__reviewPanel__body--contributors'); o.text = flat(await b.innerText()); o.html = flat(await b.evaluate((e) => e.outerHTML), 1500); o.notices = s.notices;
            for (const x of await p.locator('.submissionWizard input[type=checkbox]:visible').all()) await x.check(); await foot.getByRole('button', {name: 'Submit', exact: true}).click(); await sleep(1000); await p.getByRole('dialog').getByRole('button', {name: 'Submit', exact: true}).click(); await sleep(2500); await idle(p); o.after = flat((await snap(p, 'submitted')).text.main, 200); return o;
        });
        await step('history', async () => { const M = await K.session(`${c.t}m`, c); try { await K.openList(M, c, D.id); const o = {list: short(await K.readList(M.page))}; o.history = await K.history(M, c, D.id, 'history'); return o; } finally { await M.close(); } });
        await step('empty', async () => {
            const E = await K.submission(c, 'e', {title: 'Another draft', submitted: false}); const o = {}; const keep = D.id; D.id = E.id; await wizard(); o.r = await K.remove(A, 'Quilla'); await snap(p, 'emptied'); o.list = await K.readList(p); o.preview = (await K.preview(A)).rows; for (let i = 0; i < 4 && !(await p.locator('.submissionWizard__reviewPanel__body--contributors').isVisible().catch(() => false)); i++) await on(); await snap(p, 'emptied-review'); o.review = flat(await p.locator('.submissionWizard__reviewPanel__body--contributors').innerText().catch(() => null)); D.id = keep; return o;
        });
    } finally { errs(K, {A}); await A.close(); }
};

// ================================================================ xml
const native = (K, S, c) => { const {NativeXmlPage} = require(path.join(LINE, 'shared/playwright/pages/ImportExportPages.js')); return new NativeXmlPage(S.page, c.t, K.isOJS ? {exportTab: 'Export Articles', exportButton: 'Export Articles', importResults: 'Import Results'} : K.isOMP ? {exportTab: 'Export', exportButton: 'Export Submissions', importResults: 'Results'} : {exportTab: 'Export Preprints', exportButton: 'Export Preprints', importResults: 'Import Results'}); };
async function importFile(K, S, c, xml, title, name) {
    const x = native(K, S, c); const before = Number(sql(K.app, `select coalesce(max(submission_id),0) from submissions where context_id=${Number(c.id)}`)); let text;
    try { const panel = await x.importXml(xml, [title]); text = flat(await panel.innerText(), 600); } catch (e) { text = `ERROR ${flat(e.message, 500)}`; }
    const s = await K.snap(S.page, name); const id = Number(sql(K.app, `select coalesce(max(submission_id),0) from submissions where context_id=${Number(c.id)}`)); return {text, notices: s.notices, main: flat(s.text.main, 500), id: id > before ? id : null};
}
parts.xml = async (app) => {
    const K = make(app, 'xml'), {isOMP, isOPS, fact, step, snap, url} = K;
    const c = await K.context('xm', {...(isOPS ? TR : {}), users: people(K)}); const mail = (k) => `${c.t}${k}@mail.test`; const title = 'Exported item';
    const X = await K.submission(c, 'x', {title, published: true}); fact('seed', {t: c.t, id: X.id});
    const M = await K.session(`${c.t}m`, c), R = await K.session(); let xml = null, imported = null;
    const windows = async () => { const o = {}; for (const n of await K.names(await K.readList(M.page))) { const d = await K.openForm(M, n.replace(/ (Author|Translator)$/, '')); const v = (k) => d.locator(`[name="${k}"]`).inputValue().catch(() => null); o[n] = {given: await v('givenName-en'), family: await v('familyName-en'), preferred: await v('preferredPublicName-en'), country: await v('country'), affiliations: await K.affiliationRows(d), lists: ((await K.readForm(d)).find((x) => /Publication Lists/.test(x.label)) || {}).options}; await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900); } return o; };
    try {
        await step('source', async () => { const o = {}; await K.openList(M, c, X.id); await K.edit(M, 'Quilla', {preferred: 'Dr. Ilse Moravec', affiliations: ['Home Univ']}); await K.add(M, {given: 'Tomas', family: 'Varga', email: mail('to'), role: 'Translator', affiliations: ['Alpha Univ'], unlisted: true}); await K.add(M, {given: 'Nadia', family: 'Okoro', email: mail('na'), role: 'Author'}); await K.setPrimary(M, 'Nadia'); await K.press(M, 'Order'); await K.arrow(M, 'Nadia Okoro', 'Increase', 2); await K.press(M, 'Save Order'); await K.openList(M, c, X.id); await snap(M.page, 'source'); o.rows = short(await K.readList(M.page)); o.windows = await windows(); return o; });
        await step('tags', async () => { const l = await K.landing(R, c, X.id, 'landing'); const o = {names: l.entries.map((e) => e.name)}; o.tags = await R.page.locator('head meta').evaluateAll((e) => e.map((m) => [m.getAttribute('name') || m.getAttribute('property'), m.content]).filter((x) => /author|creator|contributor/i.test(x[0] || ''))); o.how = l.how; return o; });
        await step('oai', async () => { const r = await R.page.request.get(url(c.t, '/oai?verb=ListRecords&metadataPrefix=oai_dc')); const t = await r.text(); fs.writeFileSync(outFile('xml-oai'), t); return {status: r.status(), creators: [...t.matchAll(/<dc:(creator|contributor)[^>]*>([^<]*)</g)].map((m) => `${m[1]}: ${m[2]}`)}; });
        await step('export', async () => { xml = await native(K, M, c).exportXml(title); await snap(M.page, 'exported'); fs.writeFileSync(outFile('xml-native'), xml); return {size: xml.length, preferredInFile: /Moravec|preferred/i.test(xml), authors: (xml.match(/<author [\s\S]*?<\/author>/g) || []).map((x) => flat(x, 900)), primary: (xml.match(/primary_contact_id="[^"]*"/g) || [])}; });
        await step('import', async () => { imported = await importFile(K, M, c, xml, title, 'imported'); return imported; });
        await step('imported-item', async () => { const o = {}; const r = await K.fresh(M, c, imported.id, 'imported-list'); o.rows = short(r.list); o.preview = r.preview.rows; o.windows = await windows(); const l = await K.landing(R, c, imported.id, 'imported-landing'); o.landing = {status: l.status, names: (l.entries || []).map((e) => [e.name, e.affiliation])}; o.db = K.authorsDb(imported.id); return o; });
        await step('imported-order', async () => { const o = {}; await K.openList(M, c, imported.id); await K.add(M, {given: 'After', family: 'Import', email: mail('af'), role: 'Author'}); await K.edit(M, 'Quilla', {}); await K.openList(M, c, imported.id); o.rows = K.names(await K.readList(M.page)); return o; });
        // A30: a program's edit naming the given name alone (no screen sends it; the spec's Rule 4a says so)
        await step('api-one-field', async () => { const base = `submissions/${X.id}/publications/${X.pub}/contributors`; const g = await (await apiAs(M.page, 'GET', base)).json(); const a = (g.items || Object.values(g)).find((x) => (x.affiliations || []).length && /Tomas/.test(x.fullName)); const r = await apiAs(M.page, 'PUT', `${base}/${a.id}`, {givenName: {en: 'Tomaso'}}); await K.openList(M, c, X.id); const d = await K.openForm(M, 'Tomaso'); return {status: r.status(), affiliations: await K.affiliationRows(d), before: a.affiliations.length}; });
    } finally { errs(K, {M, R}); await M.close(); await R.close(); }
};

// ================================================================ many
parts.many = async (app) => {
    const K = make(app, 'many'), {isOPS, fact, step, snap} = K;
    const c = await K.context('ma', {...(isOPS ? TR : {}), users: people(K)}); const title = 'Many hands';
    const X = await K.submission(c, 'x', {title, published: true}); fact('seed', {t: c.t, id: X.id});
    const M = await K.session(`${c.t}m`, c); let xml = null; const sent = [];
    M.page.on('request', (r) => { if (/saveOrder/.test(r.url())) sent.push({bytes: (r.postData() || '').length, values: (r.postData() || '').split('&').length}); });
    try {
        await step('export', async () => { xml = await native(K, M, c).exportXml(title); return {size: xml.length}; });
        for (const [n, rich] of [[3, false], [45, false], [45, true], [70, false]]) await step(`with-${n}${rich ? '-rich' : ''}`, async () => {
            const o = {}; const id = `${n}${rich ? '-rich' : ''}`; const t = `Many hands ${id}`; const one = xml.match(/<author [\s\S]*?<\/author>/)[0]; let list = '';
            for (let i = 0; i < n; i++) { const k = String(i + 1).padStart(2, '0'); let a = one.replace(/(<givenname[^>]*>)[^<]*/, `$1Hand`).replace(/(<familyname[^>]*>)[^<]*/, `$1Num${k}`).replace(/<email>[^<]*/, `<email>${c.t}h${k}@mail.test`).replace(/ seq="[^"]*"/, ` seq="${i}"`); if (rich) a = a.replace(/(<\/familyname>)/, `$1<affiliation><name locale="en">First Univ ${k}</name></affiliation><affiliation><name locale="en">Second Univ ${k}</name></affiliation>`); if (i) a = a.replace(/ id="[^"]*"/, ` id="${900000 + i}"`).replace(/ primary_contact="[^"]*"/, ''); list += a; }
            const file = xml.replace(one, list).split(title).join(t); fs.writeFileSync(outFile(`many-${id}`), file); const r = await importFile(K, M, c, file, t, `imported-${id}`); o.import = r.text; if (!r.id) return o;
            await K.openList(M, c, r.id); const names = async () => (await K.names(await K.readList(M.page))).map((x) => x.replace(/^Hand Num(\d+).*$/, '$1')); o.before = (await names()).join(' ');
            await K.press(M, 'Order'); await K.arrow(M, `Hand Num${String(n).padStart(2, '0')}`, 'Increase', 2); await K.arrow(M, 'Hand Num01', 'Decrease'); o.moved = (await names()).join(' '); const log = serverLog(app), from = log.mark(); const e = M.errors.length; o.writes = await K.press(M, 'Save Order'); o.sent = sent.splice(0); const s = await snap(M.page, `saved-${id}`); o.notices = s.notices; o.dialog = await K.topDialog(M); o.same = (await names()).join(' '); o.header = (await K.readList(M.page)).header; o.errors = M.errors.slice(e); o.log = log.since(from, {only: `/${c.t}/`}).slice(0, 8);
            await K.openList(M, c, r.id); await snap(M.page, `reload-${id}`); o.reload = (await names()).join(' '); o.db = K.authorsDb(r.id).map((x) => `${x.split('|')[4]}:${(x.match(/h(\d+)@/) || [])[1]}`).join(' '); return o;
        });
    } finally { errs(K, {M}); await M.close(); }
};

forEachApp(async (app) => locked(app, async () => {
    for (const p of PARTS) {
        try { await parts[p](app); } catch (e) { console.log(`[k4 ${app.name}] PART ${p} FAILED ${flat(e.stack || e.message, 900)}`); }
    }
}));
