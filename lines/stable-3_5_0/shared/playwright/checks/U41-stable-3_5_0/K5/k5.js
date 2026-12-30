// U41 "Contributors & affiliations" on stable-3_5_0, claim check K5: the Author-level roles on Settings › Users & Roles ›
// "Roles" and what readers see. Spec: lines/stable-3_5_0/docs/specs/U41-contributors-and-affiliations.md, Fields row "Volume
// Editor", Rules 11 to 15a, Settings "The journal's Author-level roles"; register A9, A27, OMP1, OMP2 and the retired A12, A21 to
// A23, A25, A26, A31, A33 to A35, OPS2; notes v5 (roles), v6, v9, v11, v12, v13. Records only; the reader judges.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U41-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 PART=<part> \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U41-stable-3_5_0/K5/k5.js
// then again with PROBE_RUN=s2. No bin/app-lock.sh in front: the script takes the app's shared lock itself and lets it go between
// screens (lib.js, HOLD). Every part seeds its own scratch context (tag u41k5…), so parts run side by side (bin/par.sh).
// PART= a comma list, default all:
//   roles    Rule 11, 12, Settings: who reaches the "Roles" tab (every level); each Author-level role's window (names, box); "Create
//            New Role" at each level, left unsaved, saved in English alone; the contributor form's choices before and after (a preprint
//            server's absent field)
//   made     Rules 11, 15a, Settings: a journal made on "Create Journal" ("Create Press", "Create Server"): its roles' windows, the
//            contributor form's choices, a published item's pages in English and French, "Remove" on "Author" held by no user
//   titles   Rules 11, 12, 15a: a created role held by a contributor of a published item, its box unticked, ticked, the role renamed; the
//            default "Author" renamed, its box unticked, its French name emptied; every reader page in both languages each time
//   primary  Rule 15a's other end: a journal whose primary language is French, a role named in French alone, read in English
//   remove   Rule 13: a created role held by contributors and no user (unpublished, published, two versions, the only contributor),
//            removed; the same with a user holding it; "Translator"; what the workflow and the reader pages show after
//   reader   Rules 14, 15, A9, A27, A26: the landing page and every listing, signed out and as each level, two languages
//   books    {OMP} Rules 14, 14a, OMP1: four and five contributors, a chapter page, French
//   edited   {OMP} Fields "Volume Editor", Rules 14, 14a, OMP2: the wizard's and the workflow's forms, the book pages, five editors
//   absent   the retired entries: Settings › Workflow's tabs, the form's fields, the REST record, OPS2's label
// Outputs in .reports/U41-stable-3_5_0/ccK5/: <part>-facts-<run>-<app>.json (one key per read; "… FAILED" a step that stopped),
// <part>-NN-<name>-<run>-<app>.{json,png}, the kit's run record (crashes). lib.js beside this file holds the helpers. Never in CI.
const {forEachApp, loc, note, sql, drainJobs, apiAs, axExposure, rawKeys, idle, signIn, tag} = require('../../../probe');
const path = require('path');
const {make, locked, sleep, flat, rel, ROR, LINE} = require('./lib.js');

const ALL = ['roles', 'made', 'titles', 'primary', 'remove', 'reader', 'books', 'edited', 'absent'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const parts = {};
const word = () => { const p = (s) => s[Math.floor(Math.random() * s.length)]; let w = ''; for (let i = 0; i < 4; i++) w += p('bcdfgklmnprtvz') + p('aeiou'); return w + p('kmnptv'); };

// ================================================================ roles
parts.roles = async (app) => {
    const K = make(app, 'roles'), {isOJS, isOMP, isOPS, fact, step, snap, url, user} = K;
    const levels = {m: 'manager', ...(isOPS ? {} : {e: 'editor', p: 'productionEditor'}), s: 'sectionEditor', c: isOPS ? 'editorialBoardMember' : 'copyeditor', ...(isOPS ? {} : {v: 'externalReviewer'}), a: 'author', r: 'reader', ...(isOJS ? {u: 'subscriptionManager'} : {})};
    const c = await K.context('ro', {users: (t) => Object.entries(levels).map(([k, r]) => user(t, k, [r], `Given${k.toUpperCase()}`, 'Person'))});
    const S0 = await K.submission(c, 'x', {participants: [{username: `${c.t}s`, role: 'sectionEditor'}]});
    fact('seed', {t: c.t, id: S0.id});

    const M = await K.session(`${c.t}m`, c);
    try {
        await step('form-before', async () => {
            await K.openList(M, c, S0.id); const d = await K.openForm(M); await snap(M.page, 'form-add');
            const fields = await K.readForm(d);
            await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900);
            const one = isOPS ? await K.add(M, {given: 'Solo', family: 'Server', email: `${c.t}solo@mail.test`}) : null;
            await K.openList(M, c, S0.id);
            return {fields, one, rows: await K.rows(M.page)};
        });
        await step('role-list', async () => { await K.roles(M, c); const s = await snap(M.page, 'roles-list'); await loc(M.page, 'Roles tab: the rows', M.page.locator('#roleGridContainer tbody tr.gridRow')); return {rows: await K.roleRows(M.page), notices: s.notices}; });
        await step('role-windows', async () => {
            const o = {};
            const names = (await K.roleRows(M.page)).filter((x) => / \| Author$/.test(x)).map((x) => x.replace(/ \| Author$/, ''));
            for (const n of names) { const tab = await K.roles(M, c); const w = await tab.openEdit(n); await snap(M.page, `role-${n.replace(/\W/g, '')}`); o[n] = await K.readRole(M.page); await w.cancel(); }
            return o;
        });
        await step('create-window', async () => {
            const tab = await K.roles(M, c); const w = await tab.openCreate(); await snap(M.page, 'create-opened');
            const o = {levels: await w.levelOptions(), opened: await K.readRole(M.page), byLevel: {}};
            for (const l of o.levels) { await w.chooseLevel(l); o.byLevel[l] = (await K.readRole(M.page)).options; }
            await w.chooseLevel('Author'); await w.nameBox('en').fill('Abandoned'); await w.dialog.getByRole('heading').first().click(); await sleep(400);
            await snap(M.page, 'create-author');
            const n = M.asked.length; await w.closeButton.first().click(); await sleep(1500);
            o.closed = {asked: M.asked.slice(n), stillOpen: await w.form.isVisible().catch(() => false)};
            await K.roles(M, c); o.rowsAfter = (await K.roleRows(M.page)).filter((x) => / \| Author$/.test(x));
            return o;
        });
        await step('create-save', async () => {
            const tab = await K.roles(M, c); const w = await tab.openCreate();
            await w.chooseLevel('Author'); await w.nameBox('en').fill('Curator'); await w.abbrevBox('en').fill('CUR');
            const from = M.writes.length; await w.pressOk(); await idle(M.page); await sleep(1000);
            const open = await w.form.isVisible().catch(() => false); const s = await snap(M.page, 'create-saved');
            const o = {open, notices: s.notices, writes: M.writes.slice(from).map((x) => `${x.url.split('$$$').pop()} ${x.status}`), errors: open ? await w.form.locator('label.error:visible').allInnerTexts() : []};
            const t2 = await K.roles(M, c); o.rows = (await K.roleRows(M.page)).filter((x) => / \| Author$/.test(x));
            const e = await t2.openEdit('Curator'); await snap(M.page, 'role-Curator'); o.window = await K.readRole(M.page); await e.cancel();
            return o;
        });
        await step('form-after', async () => { await K.openList(M, c, S0.id); const d = await K.openForm(M); await snap(M.page, 'form-after'); const f = (await K.readForm(d)).filter((x) => /role/i.test(x.label)); await K.fill(M, d, {given: 'Cleo', family: 'Holder', email: `${c.t}cleo@mail.test`, role: 'Curator'}); const r = await K.save(M, d); await K.openList(M, c, S0.id); return {field: f, save: r, rows: await K.rows(M.page)}; });
        fact('errors-m', {errors: M.errors, asked: M.asked});
    } finally { await M.close(); }

    // every level at the tab
    for (const k of [...Object.keys(levels), 'admin']) await step(`reach-${levels[k] || k}`, async () => {
        const X = await K.session(k === 'admin' ? 'admin' : `${c.t}${k}`, k === 'admin' ? null : c);
        try {
            const status = await X.go(url(c.t, '/en/management/settings/access'));
            const tab = X.page.locator('#roles-button'); const o = {status, tabs: await X.page.getByRole('tab').allInnerTexts()};
            if (await tab.count()) { await tab.click(); await X.page.locator('#roleGridContainer tbody tr.gridRow').first().waitFor({timeout: 20_000}); await idle(X.page); }
            const s = await snap(X.page, `reach-${levels[k] || k}`, false);
            o.url = rel(X.page.url()); o.text = flat(s.text.main, 500); o.rows = await K.roleRows(X.page).catch(() => []); o.create = await X.page.getByRole('link', {name: 'Create New Role'}).count(); o.menu = flat(await X.page.locator('nav').first().innerText().catch(() => ''), 300);
            return o;
        } finally { await X.close(); }
    });
};

// ================================================================ made
// a journal made on "Create Journal" ("Create Press", "Create Server"), English and French ticked
parts.made = async (app) => {
    const K = make(app, 'made'), {isOJS, isOMP, isOPS, fact, step, snap, url} = K;
    const c = {t: tag('u41k5mo')};
    await step('made-on-screen', async () => {
        const {HostedJournalsPage} = require(path.join(LINE, 'shared/playwright/pages/HostedJournalsPages.js'));
        const labels = isOJS ? {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'} : isOMP ? {hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'} : {hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'};
        const X = await K.session('admin'); const p = X.page; const t = `${c.t}n`;
        try {
            const h = new HostedJournalsPage(p, labels); await h.goto(); const w = await h.openCreate();
            await w.type(w.title('en'), `Made ${t}`); await w.type(w.initials('en'), 'MOS'); if (await w.abbreviation('en').count()) await w.type(w.abbreviation('en'), 'MOS');
            if (await w.contactName.count()) { await w.type(w.contactName, 'Con Tact'); await w.type(w.contactEmail, `${t}@mail.test`); }
            if (await w.country.count()) await w.country.selectOption('CA');
            await w.type(w.path, t);
            for (const l of ['en', 'fr_CA']) await w.setBox(w.languageBox(l), true);
            await w.primaryChoice('en').check(); if (await w.enableBox.count()) await w.setBox(w.enableBox, true);
            await snap(p, 'made-form');
            const r = await w.pressSave(); const o = {save: r.status()}; if (!r.ok()) o.body = flat(await r.text(), 500); await sleep(2000); await idle(p); await snap(p, 'made-after'); o.url = rel(p.url());
            const c2 = {t}; await K.roles(X, c2); await snap(p, 'made-roles'); o.rows = (await K.roleRows(p)).filter((x) => / \| Author$/.test(x)); o.windows = {};
            for (const n of o.rows.map((x) => x.replace(/ \| Author$/, ''))) { const tab = await K.roles(X, c2); const e = await tab.openEdit(n); o.windows[n] = await K.readRole(p); await e.cancel(); }
            const tab = await K.roles(X, c2); const cr = await tab.openCreate(); await cr.chooseLevel('Author'); o.create = await K.readRole(p); await cr.cancel();
            fact('made-roles', o);
            // the contributor form of a submission there
            const s = await app.api.createSubmission({tag: `${t}x`, context: t, submitter: 'admin', title: 'Made item', abstract: 'An abstract.', submitted: false});
            await X.go(url(t, `/en/submission?id=${s.submissionId}`)); await sleep(1200);
            for (let i = 0; i < 4 && !(await K.list(p).isVisible().catch(() => false)); i++) { await p.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click(); await idle(p); await sleep(1200); }
            const d = await K.openForm(X); await snap(p, 'made-contributor-form'); o.contributorRole = (await K.readForm(d)).filter((x) => /role/i.test(x.label)); o.fields = (await K.readForm(d)).map((x) => x.label);
            const pub = await app.api.createSubmission({tag: `${t}y`, context: t, submitter: 'admin', title: 'Made published item', abstract: 'An abstract.', submitted: true, published: true});
            await K.openList(X, c2, pub.submissionId); await K.add(X, {given: 'Ada', family: 'Adler', email: `${t}ada@mail.test`, ...(isOPS ? {} : {role: 'Author'})}); if (!isOPS) await K.add(X, {given: 'Tara', family: 'Tongue', email: `${t}tara@mail.test`, role: 'Translator'}); await K.openList(X, c2, pub.submissionId); await snap(p, 'made-list'); o.list = await K.rows(p);
            const V = await K.session(); o.reader = {}; for (const l of ['en', 'fr_CA']) { const a = await K.landing(V, {t}, pub.submissionId, `made-landing-${l}`, {locale: l}); o.reader[l] = {text: a.textNoHeading, lists: await K.listings(V, {t}, `made-${l}`, {locale: l, only: [isOJS ? 'current' : isOMP ? 'catalog' : 'archive']})}; } await V.close();
            // a default role no user holds: the other refusal, on every app
            o.removeAuthor = await K.removeRole(X, c2, 'Author'); await K.openList(X, c2, pub.submissionId); o.listAfter = await K.rows(p);
            return {contributorRole: o.contributorRole, fields: o.fields, list: o.list, removeAuthor: o.removeAuthor, listAfter: o.listAfter, reader: o.reader, errors: X.errors};
        } finally { await X.close(); }
    });
};

// ================================================================ titles
parts.titles = async (app) => {
    const K = make(app, 'titles'), {isOJS, isOMP, isOPS, fact, step, snap, user} = K;
    const w = word();
    const c = await K.context('ti', {users: (t) => [user(t, 'm', ['manager'], 'Mona', 'Manager'), user(t, 'a', ['author'], 'Quilla', 'Brandt')], customRoles: [{key: 'cur', level: 'author', name: 'Curator', abbrev: 'CUR'}],
        categories: [{path: 'k5cat', title: 'K5 Category'}], ...(isOMP ? {series: [{path: 'k5ser', title: 'K5 Series'}], displayFeaturedBooks: true, displayNewReleases: true} : {})});
    const P = await K.submission(c, 'p', {title: `The ${w} item`, published: true, keywords: ['k5'], categories: ['k5cat'], ...(isOMP ? {series: 'k5ser', newRelease: [{in: 'catalog'}], featured: [{in: 'catalog'}]} : {})});
    fact('seed', {t: c.t, id: P.id, w});
    const M = await K.session(`${c.t}m`, c), R = await K.session();
    const read = async (k, {full = false} = {}) => {
        const o = {};
        for (const l of ['en', 'fr_CA']) {
            const a = await K.landing(R, c, P.id, `${k}-landing-${l}`, {locale: l, png: full});
            o[l] = {status: a.status, entries: (a.entries || []).map((e) => [e.name, e.role]), text: a.textNoHeading, raw: a.raw, lists: await K.listings(R, c, `${k}-${l}`, {locale: l, word: w, only: full ? null : [isOJS ? 'current' : isOMP ? 'catalog' : 'archive', 'search']})};
        }
        return o;
    };
    const inside = async (k, name) => {
        await K.openList(M, c, P.id); const o = {rows: await K.rows(M.page)}; await snap(M.page, `${k}-list`, false);
        await K.list(M.page).getByRole('button', {name: 'Preview', exact: true}).click(); await sleep(1500); await idle(M.page);
        const s = await snap(M.page, `${k}-preview`, false); o.preview = flat(s.text.dialog, 900);
        await M.page.getByRole('dialog', {name: 'List of Contributors'}).getByRole('button', {name: 'Close'}).first().click(); await sleep(900);
        const d = await K.openForm(M, name); o.field = (await K.readForm(d)).filter((x) => /role/i.test(x.label)); await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900);
        const e = await K.openForm(M); o.addField = (await K.readForm(e)).filter((x) => /role/i.test(x.label)); await snap(M.page, `${k}-add`, false); await e.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900);
        return o;
    };
    try {
        await step('contributors', async () => {
            await K.openList(M, c, P.id);
            await K.add(M, {given: 'Cleo', family: 'Holder', email: `${c.t}cleo@mail.test`, role: 'Curator'});
            await K.add(M, {given: 'Tara', family: 'Tongue', email: `${c.t}tara@mail.test`, role: isOPS ? 'Author' : 'Translator'});
            await K.openList(M, c, P.id); await snap(M.page, 'list'); drainJobs(app); return {rows: await K.rows(M.page)};
        });
        await step('unticked', () => read('unticked', {full: true})); await step('unticked-inside', () => inside('unticked', 'Cleo'));
        await step('tick', () => K.changeRole(M, c, 'Curator', {titles: true})); await step('ticked', () => read('ticked', {full: true})); await step('ticked-inside', () => inside('ticked', 'Cleo'));
        await step('rename', () => K.changeRole(M, c, 'Curator', {name: {en: 'Steward'}})); await step('renamed', () => read('renamed')); await step('renamed-inside', () => inside('renamed', 'Cleo'));
        await step('author-rename', () => K.changeRole(M, c, 'Author', {name: {en: 'Writer', fr_CA: 'Plume'}})); await step('author-renamed', () => read('author-renamed')); await step('author-renamed-inside', () => inside('author-renamed', 'Quilla'));
        await step('author-untick', () => K.changeRole(M, c, 'Writer', {titles: false})); await step('author-unticked', () => read('author-unticked')); await step('author-unticked-inside', () => inside('author-unticked', 'Quilla'));
        await step('author-french-emptied', () => K.changeRole(M, c, 'Writer', {titles: true, name: {fr_CA: ''}})); await step('author-french-empty', () => read('author-french-empty'));
    } finally { fact('errors', {m: M.errors, r: R.errors, asked: M.asked}); await M.close(); await R.close(); }
};

// ================================================================ primary
parts.primary = async (app) => {
    const K = make(app, 'primary'), {isOJS, isOMP, isOPS, fact, step, snap, user} = K;
    const c = await K.context('fr', {context: {primaryLocale: 'fr_CA', name: {fr_CA: 'U41 K5 fr'}, acronym: {fr_CA: 'K5F'}}, users: (t) => [user(t, 'm', ['manager'], 'Mona', 'Manager'), user(t, 'a', ['author'], 'Quilla', 'Brandt')]});
    const P = await K.submission(c, 'p', {title: {fr_CA: 'Un article'}, abstract: {fr_CA: 'Un résumé.'}, locale: 'fr_CA', published: true});
    fact('seed', {t: c.t, id: P.id});
    const M = await K.session(`${c.t}m`, c), R = await K.session();
    const read = async (k) => { const o = {}; for (const l of ['en', 'fr_CA']) { const a = await K.landing(R, c, P.id, `${k}-landing-${l}`, {locale: l}); o[l] = {text: a.textNoHeading, entries: (a.entries || []).map((e) => [e.name, e.role]), lists: await K.listings(R, c, `${k}-${l}`, {locale: l, only: [isOJS ? 'current' : isOMP ? 'catalog' : 'archive']})}; } return o; };
    try {
        // made on screen: the scenario key judges the role's name in the site's language, the window in the journal's
        await step('create', async () => {
            const tab = await K.roles(M, c); const w = await tab.openCreate(); await w.chooseLevel('Author'); await snap(M.page, 'create'); const o = {opened: await K.readRole(M.page)};
            for (const [b, v] of [[w.nameBox('fr_CA'), 'Conservatrice'], [w.abbrevBox('fr_CA'), 'CON']]) { if (!(await b.isVisible())) { await w.nameBox('en').click(); await sleep(400); } await b.fill(v); }
            await w.pressOk(); await sleep(1000); await idle(M.page); o.open = await w.form.isVisible().catch(() => false); const s = await snap(M.page, 'created'); o.notices = s.notices; o.errors = o.open ? await w.form.locator('label.error:visible').allInnerTexts() : [];
            await K.roles(M, c); o.rows = (await K.roleRows(M.page)).filter((x) => / \| Author$/.test(x)); return o;
        });
        await step('contributors', async () => { await K.openList(M, c, P.id); const d = await K.openForm(M); await snap(M.page, 'form'); await K.fill(M, d, {given: 'Cleo', family: 'Holder', lang: 'fr_CA', email: `${c.t}cleo@mail.test`, role: 'Conservatrice'}); const r = await K.save(M, d); await K.openList(M, c, P.id); return {save: r, rows: await K.rows(M.page)}; });
        await step('tick', () => K.changeRole(M, c, 'Conservatrice', {titles: true}));
        await step('read', () => read('read'));
    } finally { fact('errors', {m: M.errors, r: R.errors}); await M.close(); await R.close(); }
};

// ================================================================ remove
parts.remove = async (app) => {
    const K = make(app, 'remove'), {isOJS, isOMP, isOPS, fact, step, snap, url, user} = K;
    const w = word();
    const c = await K.context('rm', {users: (t) => [user(t, 'm', ['manager'], 'Mona', 'Manager'), user(t, 'a', ['author'], 'Quilla', 'Brandt'), user(t, 'h', ['held'], 'Hal', 'Holder')],
        customRoles: [{key: 'free', level: 'author', name: 'Freebooter', abbrev: 'FRE'}, {key: 'held', level: 'author', name: 'Heldrole', abbrev: 'HEL'}]});
    const U = await K.submission(c, 'u', {title: `Unpublished ${w}`});
    const P = await K.submission(c, 'p', {title: `Published ${w}`, published: true, ...(isOMP ? {chapters: [{title: 'A chapter', page: true, authors: [`${c.t}a`]}]} : {})});
    const O = await K.submission(c, 'o', {title: `Only ${w}`, published: true});
    const D = await K.submission(c, 'd', {title: `Only draft ${w}`});
    fact('seed', {t: c.t, U: U.id, P: P.id, O: O.id, D: D.id, w});
    const M = await K.session(`${c.t}m`, c), R = await K.session();
    const items = {U, P, O, D};
    const db = () => Object.fromEntries(Object.entries(items).map(([k, v]) => [k, K.authorsDb(v.id)]));
    const look = async (k) => {
        const o = {inside: {}, pages: {}};
        for (const [n, v] of Object.entries(items)) {
            try { await K.openList(M, c, v.id); const s = await snap(M.page, `${k}-${n}-list`); o.inside[n] = {rows: await K.rows(M.page), text: flat(s.text.dialog, 300), notices: s.notices}; } catch (e) { const s = await snap(M.page, `${k}-${n}-list-failed`); o.inside[n] = {failed: flat(e.message, 200), text: flat(s.text.dialog || s.text.main, 500), url: rel(M.page.url())}; }
        }
        for (const n of ['P', 'O']) { const a = await K.landing(R, c, items[n].id, `${k}-${n}-landing`); o.pages[n] = {status: a.status, text: a.textNoHeading, how: a.how, body: a.body, chapters: a.chapters}; }
        o.lists = await K.listings(R, c, `${k}`, {word: w, only: [isOJS ? 'current' : isOMP ? 'catalog' : 'archive', 'search']});
        o.errors = {m: M.errors.splice(0), r: R.errors.splice(0)};
        return o;
    };
    try {
        await step('contributors', async () => {
            for (const n of ['U', 'P']) { await K.openList(M, c, items[n].id); await K.add(M, {given: 'Fay', family: `Free${n}`, email: `${c.t}fay${n}@mail.test`, role: 'Freebooter', affiliations: ['First Univ']}); await K.add(M, {given: 'Hope', family: `Held${n}`, email: `${c.t}hope${n}@mail.test`, role: 'Heldrole'}); }
            for (const n of ['O', 'D']) { await K.openList(M, c, items[n].id); await K.edit(M, 'Quilla', {role: 'Freebooter'}); }
            drainJobs(app);
        });
        await step('version', async () => {
            const {WorkflowPage} = require(path.join(LINE, 'shared/playwright/pages/WorkflowPage.js'));
            const f = new WorkflowPage(M.page, c.t, {labels: isOPS ? {publicationGroup: 'Preprint'} : {}});
            await K.openList(M, c, P.id); await f.createNewVersion(); await idle(M.page); await sleep(1000); await snap(M.page, 'new-version');
            return {db: K.authorsDb(P.id)};
        });
        await step('before', async () => ({db: db(), ...(await look('before'))}));
        await step('held-refused', () => K.removeRole(M, c, 'Heldrole'));
        await step('default-refused', () => K.removeRole(M, c, isOPS ? 'Author' : 'Translator'));
        await step('author-refused', () => K.removeRole(M, c, 'Author'));
        await step('cancel', async () => { const tab = await K.roles(M, c); const d = await tab.openRemove('Freebooter'); await d.cancel(); await K.roles(M, c); return (await K.roleRows(M.page)).filter((x) => / \| Author$/.test(x)); });
        await step('removed', () => K.removeRole(M, c, 'Freebooter'));
        await step('after', async () => ({db: db(), ...(await look('after'))}));
        await step('after-jobs', async () => { drainJobs(app); return K.listings(R, c, 'after-jobs', {word: w, only: ['search']}); });
        if (isOMP) await step('after-chapter', async () => { const id = P.response.chapters && P.response.chapters[0] && P.response.chapters[0].id; const a = await K.landing(R, c, P.id, 'after-chapter', {rest: `/chapter/${id}`}); return {status: a.status, text: a.textNoHeading}; });
        // the published version of the item that got a second version, and the old version's page in the workflow
        await step('after-versions', async () => {
            const {WorkflowPage} = require(path.join(LINE, 'shared/playwright/pages/WorkflowPage.js'));
            const f = new WorkflowPage(M.page, c.t, {labels: isOPS ? {publicationGroup: 'Preprint'} : {}});
            const o = {}; await K.openList(M, c, P.id); o.opened = await K.rows(M.page);
            for (const v of [1, 2]) { await f.chooseVersion(v); await sleep(1200); await idle(M.page); o[v] = await K.rows(M.page); await snap(M.page, `after-version-${v}`, false); }
            return o;
        });
        await step('after-dashboard', async () => { await M.go(url(c.t, '/en/dashboard/editorial')); const s = await snap(M.page, 'after-dashboard'); return {text: flat(s.text.main, 900), errors: M.errors.splice(0)}; });
        await step('after-add', async () => { await K.openList(M, c, D.id); const r = await K.add(M, {given: 'New', family: 'Comer', email: `${c.t}new@mail.test`, role: 'Author'}); await K.openList(M, c, D.id); return {r, rows: await K.rows(M.page), db: K.authorsDb(D.id)}; });
        // the held role once its user is gone from it is not driven here: ending a user's role is Users management's
    } finally { fact('errors', {m: M.errors, r: R.errors, asked: M.asked}); await M.close(); await R.close(); }
};

// ================================================================ reader
parts.reader = async (app) => {
    const K = make(app, 'reader'), {isOJS, isOMP, isOPS, fact, step, snap, url, user} = K;
    const w = word();
    await app.api.setSite({rors: [{id: ROR.id, status: 'active', names: ROR.names, locations: ROR.locations}]});
    const lv = {r: 'reader', s: 'sectionEditor', ...(isOPS ? {} : {c: 'copyeditor', v: 'externalReviewer'})};
    const c = await K.context('re', {orcid: {}, users: (t) => [user(t, 'm', ['manager'], 'Mona', 'Manager'), user(t, 'a', ['author'], 'Quilla', 'Brandt'), user(t, 'b', ['author'], 'Bertil', 'Unver'), ...Object.entries(lv).map(([k, r]) => user(t, k, [r], `Given${k}`, 'Person'))],
        categories: [{path: 'k5cat', title: 'K5 Category'}], ...(isOMP ? {series: [{path: 'k5ser', title: 'K5 Series'}], displayFeaturedBooks: true, displayNewReleases: true} : {}), ...(isOPS ? {customRoles: [{key: 'tr', level: 'author', name: {en: 'Translator', fr_CA: 'Traducteur-trice'}, abbrev: {en: 'TR', fr_CA: 'TR'}}]} : {})});
    const place = {categories: ['k5cat'], ...(isOMP ? {series: 'k5ser', newRelease: [{in: 'catalog'}], featured: [{in: 'catalog'}]} : {})};
    const X = await K.submission(c, 'x', {title: `Item ${w} many`, published: true, author: {orcid: 'https://orcid.org/0000-0002-1825-0097', orcidIsVerified: true}, ...place});
    const Y = await K.submission(c, 'y', {title: `Item ${w} single`, published: true, submitter: `${c.t}b`, author: {orcid: 'https://orcid.org/0000-0001-5109-3700', orcidIsVerified: false}, ...place});
    const Z = await K.submission(c, 'z', {title: `Item ${w} plain`, published: true, ...place});
    fact('seed', {t: c.t, X: X.id, Y: Y.id, Z: Z.id, w});
    const M = await K.session(`${c.t}m`, c), R = await K.session();
    try {
        if (isOPS) await step('tick-translator', () => K.changeRole(M, c, 'Translator', {titles: true}));
        await step('contributors', async () => {
            await K.openList(M, c, X.id);
            await K.edit(M, 'Quilla', {affiliations: ['Alpha Univ', 'Beta Univ', 'Gamma Univ']});
            await K.add(M, {given: 'Nadia', family: 'Okoro', preferred: 'Nadia "Nao" Okoro', email: `${c.t}na@mail.test`, role: 'Author', bio: 'Nadia keeps bees.'});
            await K.add(M, {given: 'Tomas', family: 'Varga', email: `${c.t}to@mail.test`, role: 'Translator', affiliations: ['First Univ', 'Second Univ'], bio: 'Tomas sails.'});
            await K.add(M, {given: 'Lior', family: 'Halden', email: `${c.t}li@mail.test`, role: 'Author', unlisted: true, affiliations: [ROR, 'Third Univ']});
            await K.openList(M, c, X.id); await snap(M.page, 'X-list');
            const o = {rows: await K.rows(M.page), edit: {}};
            for (const n of ['Quilla', 'Tomas', 'Lior']) { const d = await K.openForm(M, n); o.edit[n] = await K.affiliationRows(d); if (n === 'Lior') await snap(M.page, 'X-edit-Lior'); await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900); }
            await K.openList(M, c, Y.id); await K.edit(M, 'Bertil', {bio: 'Bertil walks.'});
            drainJobs(app); return o;
        });
        for (const l of ['en', 'fr_CA']) {
            for (const [n, v] of Object.entries({X, Y, Z})) await step(`landing-${n}-${l}`, () => K.landing(R, c, v.id, `landing-${n}-${l}`, {locale: l}));
            await step(`listings-${l}`, () => K.listings(R, c, `lists-${l}`, {locale: l, word: w, png: true}));
        }
        await step('ror-link', async () => {
            await K.landing(R, c, X.id, 'ror-link'); const a = R.page.locator('.item.authors a[href*="ror.org"]').first();
            await loc(R.page, 'landing page: the ROR logo link', a);
            return {count: await R.page.locator('.item.authors a[href*="ror.org"]').count(), html: flat(await a.evaluate((e) => e.outerHTML), 400), aria: await a.ariaSnapshot(), ax: await axExposure(R.page, '.item.authors a[href*="ror.org"]')};
        });
        if (isOJS) await step('archive', async () => { await R.go(url(c.t, '/en/issue/archive')); const s = await snap(R.page, 'archive'); return flat(s.text.main, 400); });
        // every level at the same page
        for (const [k, r] of [['m', 'manager'], ['a', 'author'], ...Object.entries(lv)]) await step(`as-${r}`, async () => {
            const L = await K.session(`${c.t}${k}`, c);
            try { const a = await K.landing(L, c, X.id, `as-${r}`, {png: false}); return {text: a.textNoHeading, entries: (a.entries || []).map((e) => [e.name, e.affiliation, e.role]), lists: await K.listings(L, c, `as-${r}`, {only: [isOJS ? 'current' : isOMP ? 'catalog' : 'archive']})}; } finally { await L.close(); }
        });
        // reload stability of the affiliations' order (A26)
        await step('order-again', async () => { const o = []; for (let i = 0; i < 4; i++) { const a = await K.landing(R, c, X.id, `again-${i}`, {png: false}); o.push(a.entries.map((e) => e.affiliation)); } return o; });
        await step('order-after-edit', async () => { await K.openList(M, c, X.id); await K.edit(M, 'Tomas', {affiliations: ['Fourth Univ']}); const a = await K.landing(R, c, X.id, 'order-after-edit', {png: false}); return a.entries.map((e) => e.affiliation); });
    } finally { fact('errors', {m: M.errors, r: R.errors, asked: M.asked}); await M.close(); await R.close(); }
};

// ================================================================ books {OMP}
parts.books = async (app) => {
    if (app.name !== 'omp') return;
    const K = make(app, 'books'), {fact, step, snap, user} = K;
    await app.api.setSite({rors: [{id: ROR.id, status: 'active', names: ROR.names, locations: ROR.locations}]});
    const c = await K.context('bo', {orcid: {}, users: (t) => [user(t, 'm', ['manager'], 'Mona', 'Manager'), user(t, 'a', ['author'], 'Quilla', 'Brandt')]});
    const B = await K.submission(c, 'b', {title: 'Book of many', published: true, author: {orcid: 'https://orcid.org/0000-0002-1825-0097', orcidIsVerified: true}, chapters: [{title: 'Chapter one', page: true, authors: [`${c.t}a`]}]});
    fact('seed', {t: c.t, B: B.id, chapters: B.response.chapters});
    const M = await K.session(`${c.t}m`, c), R = await K.session();
    const chapter = (B.response.chapters || [])[0];
    const both = async (k, rest = '') => { const o = {}; for (const l of ['en', 'fr_CA']) { const a = await K.landing(R, c, B.id, `${k}-${l}`, {locale: l, rest}); o[l] = {status: a.status, text: a.textNoHeading, entries: a.entries, icons: a.icons, links: a.links, aria: a.aria, raw: a.raw, bios: a.bios, bioHeading: a.bioHeading, chapters: a.chapters}; } return o; };
    try {
        await step('four', async () => {
            await K.openList(M, c, B.id);
            await K.edit(M, 'Quilla', {affiliations: ['Alpha Univ', 'Beta Univ']});
            await K.add(M, {given: 'Tomas', family: 'Varga', email: `${c.t}to@mail.test`, role: 'Translator', affiliations: [ROR]});
            await K.add(M, {given: 'Nadia', family: 'Okoro', email: `${c.t}na@mail.test`, role: 'Volume editor', bio: 'Nadia keeps bees.'});
            await K.add(M, {given: 'Lior', family: 'Halden', email: `${c.t}li@mail.test`, role: 'Chapter Author', affiliations: ['Third Univ']});
            return both('four');
        });
        await step('five', async () => { await K.openList(M, c, B.id); await K.add(M, {given: 'Uma', family: 'Rios', email: `${c.t}um@mail.test`, role: 'Author'}); return both('five'); });
        await step('five-lists', () => K.listings(R, c, 'five-lists', {locale: 'fr_CA', only: ['catalog']}));
        // the chapter's authors: one, then all five, ticked in the chapter's window
        await step('chapter-one', () => both('chapter-one', `/chapter/${chapter.id}`));
        await step('chapter-five', async () => {
            const p = M.page; const {WorkflowPage} = require(path.join(LINE, 'shared/playwright/pages/WorkflowPage.js'));
            const f = new WorkflowPage(p, c.t); await f.gotoEditorial(B.id); await f.pageLink('Chapters').click(); await idle(p); await sleep(1500);
            const link = p.getByRole('link', {name: 'Chapter one', exact: true}).first(); await link.click(); await p.locator('form#editChapterForm').waitFor({timeout: 30_000}); await idle(p); await sleep(800);
            const boxes = p.locator('form#editChapterForm input[name="authors[]"]'); const o = {boxes: await boxes.count()}; for (const b of await boxes.all()) await b.check(); await snap(p, 'chapter-window');
            await p.locator('form#editChapterForm').getByRole('button', {name: 'Save', exact: true}).click(); await idle(p); await sleep(1500);
            return {...o, ...(await both('chapter-five', `/chapter/${chapter.id}`)), book: await both('book-after-chapter')};
        });
        await step('back-to-four', async () => { await K.openList(M, c, B.id); await K.row(M.page, 'Uma Rios').getByRole('button', {name: 'Delete', exact: true}).click(); await M.page.getByRole('dialog', {name: 'Delete Contributor'}).getByRole('button', {name: 'Delete Contributor', exact: true}).click(); await sleep(1500); await idle(M.page); return both('back-to-four'); });
    } finally { fact('errors', {m: M.errors, r: R.errors, asked: M.asked}); await M.close(); await R.close(); }
};

// ================================================================ edited {OMP}
parts.edited = async (app) => {
    if (app.name !== 'omp') return;
    const K = make(app, 'edited'), {fact, step, snap, url, user} = K;
    const c = await K.context('ed', {users: (t) => [user(t, 'm', ['manager'], 'Mona', 'Manager'), user(t, 's', ['sectionEditor'], 'Sid', 'Series'), user(t, 'a', ['author'], 'Quilla', 'Brandt')]});
    const draft = {submitted: false, files: [{file: 'article.pdf'}]};
    const V = await K.submission(c, 'v', {title: 'Edited with a tick', workType: 'editedVolume', ...draft, chapters: [{title: 'Chapter one', page: true, authors: [`${c.t}a`]}]});
    const N = await K.submission(c, 'n', {title: 'Edited with no tick', workType: 'editedVolume', ...draft});
    const G = await K.submission(c, 'g', {title: 'A monograph', ...draft});
    const F = await K.submission(c, 'f', {title: 'Edited with five', workType: 'editedVolume', ...draft});
    fact('seed', {t: c.t, V: V.id, N: N.id, G: G.id, F: F.id, chapters: V.response.chapters});
    const chapter = (V.response.chapters || [])[0];
    const flags = (id) => sql(app, `select a.author_id, a.email, g.setting_value, coalesce(s.setting_value,'(none)') from authors a join publications p on p.publication_id=a.publication_id left join author_settings s on s.author_id=a.author_id and s.setting_name='isVolumeEditor' left join author_settings g on g.author_id=a.author_id and g.setting_name='givenName' and g.locale='en' where p.submission_id=${Number(id)} order by 1`).split('\n');
    const A = await K.session(`${c.t}a`, c), M = await K.session(`${c.t}m`, c), R = await K.session();
    const wizard = async (S, id, locale = 'en') => {
        await S.go(url(c.t, `/${locale}/submission?id=${id}`)); await sleep(1500);
        for (let i = 0; i < 4 && !(await K.list(S.page).isVisible().catch(() => false)); i++) { await S.page.locator('.submissionWizard__footer button').last().click(); await idle(S.page); await sleep(1300); }
        await K.list(S.page).waitFor({timeout: 20_000}); await sleep(500);
    };
    const close = async (S, d) => { await d.locator('button').filter({hasText: /^\s*(Close|Fermer)\s*$/}).first().click(); await sleep(900); };
    const submit = async (S) => {
        const p = S.page; const foot = p.locator('.submissionWizard__footer');
        for (let i = 0; i < 5 && !(await foot.getByRole('button', {name: 'Submit', exact: true}).isVisible().catch(() => false)); i++) { await foot.getByRole('button', {name: 'Continue', exact: true}).click(); await idle(p); await sleep(1500); }
        const review = flat(await p.locator('.submissionWizard__reviewPanel__body--contributors').innerText().catch(() => null)); await snap(p, 'review');
        for (const b of await p.locator('.submissionWizard input[type=checkbox]:visible').all()) await b.check();
        await foot.getByRole('button', {name: 'Submit', exact: true}).click(); await sleep(1000);
        await p.getByRole('dialog').getByRole('button', {name: 'Submit', exact: true}).click(); await sleep(2500); await idle(p); const s = await snap(p, 'submitted');
        return {review, after: flat(s.text.main, 200), url: rel(p.url())};
    };
    const publish = async (id) => { const {PublishScreen} = require(path.join(LINE, 'apps/omp/playwright/pages/PublishSchedulePages.js')); const f = new PublishScreen(M.page, c.t, {}); await f.gotoEditorial(id); await f.selectPage('Title & Abstract'); await f.publish(); await idle(M.page); return 'published'; };
    const book = async (id, k) => { const o = {}; for (const l of ['en', 'fr_CA']) { const a = await K.landing(R, c, id, `${k}-${l}`, {locale: l}); o[l] = {status: a.status, text: a.textNoHeading, entries: a.entries && a.entries.map((e) => [e.name, e.affiliation]), raw: a.raw, bios: a.bios}; } o.catalog = {en: await K.listings(R, c, `${k}-catalog-en`, {only: ['catalog']}), fr: await K.listings(R, c, `${k}-catalog-fr`, {locale: 'fr_CA', only: ['catalog']})}; return o; };
    try {
        await step('monograph-wizard', async () => { await wizard(A, G.id); const o = {}; let d = await K.openForm(A); o.add = await K.readForm(d); await snap(A.page, 'G-add'); await close(A, d); d = await K.openForm(A, 'Quilla'); o.edit = (await K.readForm(d)).map((x) => x.label); await K.fill(A, d, {}); o.save = await K.save(A, d); return o; });
        await step('edited-wizard-own', async () => {
            await wizard(A, V.id); const o = {}; let d = await K.openForm(A, 'Quilla'); o.edit = await K.readForm(d); await snap(A.page, 'V-own'); await K.fill(A, d, {}); o.asItIs = await K.save(A, d); await snap(A.page, 'V-own-refused'); d = K.form(A.page);
            if (o.asItIs.open) { await K.fill(A, d, {volumeEditor: true}); o.ticked = await K.save(A, d); await snap(A.page, 'V-own-ticked'); if (!o.ticked.open) { d = await K.openForm(A, 'Quilla'); await K.fill(A, d, {volumeEditor: false}); o.unticked = await K.save(A, d); } }
            o.flags = flags(V.id); return o;
        });
        await step('edited-wizard-add', async () => {
            const o = {}; let d = await K.openForm(A); o.add = await K.readForm(d); await snap(A.page, 'V-add'); await loc(A.page, 'wizard, Add Contributor on an Edited Volume: the "Volume Editor" box', d.locator('input[name="isVolumeEditor"]'));
            await K.fill(A, d, {given: 'Vera', family: 'Volume', email: `${c.t}ve@mail.test`, role: 'Author', volumeEditor: true, affiliations: ['Volume Univ'], bio: 'Vera edits.'}); o.saveTicked = await K.save(A, d);
            d = await K.openForm(A); await K.fill(A, d, {given: 'Rolf', family: 'Rolle', email: `${c.t}ro@mail.test`, role: 'Volume editor'}); o.saveUnticked = await K.save(A, d);
            d = await K.openForm(A, 'Vera'); o.reopened = (await K.readForm(d)).slice(-2); await close(A, d); o.rows = await K.rows(A.page); o.flags = flags(V.id); return o;
        });
        await step('edited-wizard-french', async () => { await wizard(A, V.id, 'fr_CA'); const d = await K.openForm(A); const s = await snap(A.page, 'V-add-fr'); return {fields: await K.readForm(d), raw: await rawKeys(A.page), dialog: flat((s.text.dialog || '').slice(-400))}; });
        await step('submit-V', async () => { await wizard(A, V.id); return submit(A); });
        await step('no-tick-wizard', async () => { await wizard(A, N.id); const o = {}; const d = await K.openForm(A); await K.fill(A, d, {given: 'Rolf', family: 'Rolle', email: `${c.t}ro@mail.test`, role: 'Volume editor'}); o.save = await K.save(A, d); o.flags = flags(N.id); o.submitted = await submit(A); return o; });
        await step('five-wizard', async () => {
            await wizard(A, F.id); await K.edit(A, 'Quilla', {volumeEditor: true});
            for (const [g, a] of [['Una', ['One Univ']], ['Dov', []], ['Tia', ['Three Univ', 'Four Univ']], ['Kai', []]]) await K.add(A, {given: g, family: 'Edits', email: `${c.t}${g.toLowerCase()}@mail.test`, role: 'Author', volumeEditor: true, affiliations: a});
            await K.add(A, {given: 'Plain', family: 'Person', email: `${c.t}pl@mail.test`, role: 'Author'});
            return {flags: flags(F.id), submitted: await submit(A)};
        });
        await step('workflow-form', async () => {
            const o = {}; await K.openList(M, c, V.id); let d = await K.openForm(M); o.add = await K.readForm(d); await snap(M.page, 'V-workflow-add'); await close(M, d);
            d = await K.openForm(M, 'Vera'); o.edit = (await K.readForm(d)).map((x) => x.label); await snap(M.page, 'V-workflow-edit'); await K.fill(M, d, {family: 'Volumina'}); o.save = await K.save(M, d);
            o.flags = flags(V.id); await K.add(M, {given: 'Late', family: 'Adder', email: `${c.t}la@mail.test`, role: 'Volume editor'}); o.flagsAfterAdd = flags(V.id); await K.openList(M, c, V.id); o.rows = await K.rows(M.page); return o;
        });
        // is there a screen after submission with the box: the wizard's address, for the author and the manager; the author's own workflow list
        await step('wizard-after-submit', async () => { const o = {}; for (const [k, S] of [['author', A], ['manager', M]]) { await S.go(url(c.t, `/en/submission?id=${V.id}`)); const s = await snap(S.page, `wizard-after-${k}`); o[k] = {url: rel(S.page.url()), text: flat(s.text.main, 300)}; } return o; });
        await step('author-workflow', async () => { await K.openList(A, c, V.id, {view: 'mySubmissions'}); const s = await snap(A.page, 'author-workflow'); return {rows: await K.rows(A.page), buttons: await K.list(A.page).getByRole('button').allInnerTexts(), text: flat(s.text.dialog, 300)}; });
        // publishing goes from Copyediting or Production: move the three on by the review-skipping decision
        await step('to-copyediting', async () => {
            const o = {}; const p = M.page;
            for (const [k, v] of Object.entries({V, N, F})) {
                await M.go(url(c.t, `/en/dashboard/editorial?workflowSubmissionId=${v.id}`)); await sleep(1500);
                await p.getByRole('button', {name: /^Accept and Skip Review$/}).first().click(); await p.waitForURL(/decision/, {timeout: 30_000}); await idle(p); await sleep(2000);
                for (let i = 0; i < 4 && !(await p.getByRole('button', {name: 'Record Decision', exact: true}).isVisible().catch(() => false)); i++) { const skip = p.getByRole('button', {name: 'Skip this email', exact: true}); if (await skip.isVisible().catch(() => false)) await skip.click(); else await p.getByRole('button', {name: 'Continue', exact: true}).click(); await sleep(1500); await idle(p); }
                await p.getByRole('button', {name: 'Record Decision', exact: true}).click(); await sleep(3000); await idle(p); const s = await snap(p, `decided-${k}`, false); o[k] = flat(s.text.dialog || s.text.main, 160);
            }
            return o;
        });
        for (const [k, v] of Object.entries({V, N, F})) await step(`publish-${k}`, () => publish(v.id));
        await step('book-V', () => book(V.id, 'book-V')); await step('chapter-V', async () => { const o = {}; for (const l of ['en', 'fr_CA']) { const b = await K.landing(R, c, V.id, `chapter-V-book-${l}`, {locale: l, png: false}); const a = await K.landing(R, c, V.id, `chapter-V-${l}`, {locale: l, rest: `/chapter/${chapter.id}`}); o[l] = {onBook: b.chapters, status: a.status, text: a.textNoHeading, raw: a.raw}; } return o; }); await step('book-N', () => book(N.id, 'book-N')); await step('book-F', () => book(F.id, 'book-F'));
        await step('new-version', async () => { const {WorkflowPage} = require(path.join(LINE, 'shared/playwright/pages/WorkflowPage.js')); const f = new WorkflowPage(M.page, c.t); await K.openList(M, c, V.id); await f.createNewVersion(); await idle(M.page); await sleep(1000); await K.openList(M, c, V.id); const d = await K.openForm(M, 'Vera'); const o = {fields: (await K.readForm(d)).map((x) => x.label), flags: flags(V.id)}; await close(M, d); return o; });
    } finally { fact('errors', {a: A.errors, m: M.errors, r: R.errors, asked: [...A.asked, ...M.asked]}); await A.close(); await M.close(); await R.close(); }
};

// ================================================================ absent
parts.absent = async (app) => {
    const K = make(app, 'absent'), {fact, step, snap, url, user} = K;
    const c = await K.context('ab', {requireAuthorCompetingInterests: true, users: (t) => [user(t, 'm', ['manager'], 'Mona', 'Manager'), user(t, 'a', ['author'], 'Quilla', 'Brandt')]});
    const U = await K.submission(c, 'u'); fact('seed', {t: c.t, U: U.id, pub: U.pub});
    const M = await K.session(`${c.t}m`, c);
    try {
        await step('settings', async () => {
            const o = {};
            for (const s of ['workflow', 'context', 'website', 'access']) { await M.go(url(c.t, `/en/management/settings/${s}`)); await snap(M.page, `settings-${s}`); o[s] = {tabs: await M.page.getByRole('tab').allInnerTexts(), all: await M.page.locator('[role="tab"]').evaluateAll((e) => e.map((x) => x.textContent.trim())), words: (await M.page.locator('main').innerText()).match(/[^\n]*(contributor|CRediT)[^\n]*/gi)}; }
            return o;
        });
        await step('form', async () => {
            await K.openList(M, c, U.id); const d = await K.openForm(M); await snap(M.page, 'form'); const o = {fields: await K.readForm(d)};
            o.competing = await d.locator('.pkpFormField').filter({hasText: 'Competing'}).first().evaluate((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 400), html: (e.querySelector('.pkpFormFieldLabel, legend') || e).outerHTML.replace(/\s+/g, ' ').slice(0, 400)})).catch((e) => flat(e.message));
            await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900); return o;
        });
        // the REST record, and an edit that names a contributor type
        await step('api', async () => {
            const base = `submissions/${U.id}/publications/${U.pub}/contributors`; const g = await apiAs(M.page, 'GET', base); const all = await g.json(); const first = (all.items || Object.values(all))[0]; const o = {get: g.status(), keys: Object.keys(first)};
            const put = async (body) => { const r = await apiAs(M.page, 'PUT', `${base}/${first.id}`, body); return {status: r.status(), body: flat(await r.text(), 500)}; };
            const ok = {competingInterests: {en: '<p>None.</p>'}, country: 'CA'};
            o.plain = await put({...ok, givenName: {en: 'Quillon'}}); o.type = await put({...ok, contributorType: 'person'});
            const h = await apiAs(M.page, 'GET', `${base}/${first.id}`); const after = await h.json(); o.after = Object.fromEntries(['givenName', 'userGroupId', 'affiliations', 'contributorType', 'contributorRoles', 'creditRoles'].map((k) => [k, after[k]])); return o;
        });
    } finally { fact('errors', {m: M.errors, asked: M.asked}); await M.close(); }
};

forEachApp(async (app) => locked(app, async () => {
    for (const p of PARTS) {
        try { await parts[p](app); } catch (e) { console.log(`[k5 ${app.name}] PART ${p} FAILED ${flat(e.stack || e.message, 900)}`); }
    }
}));
