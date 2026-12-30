// U41 "Contributors & affiliations" on stable-3_5_0, claim check K1: who sees and who edits the list. Spec:
// lines/stable-3_5_0/docs/specs/U41-contributors-and-affiliations.md, Purpose, Actors & permissions, Rules 2, 9, 10, 17, Cross-feature
// interactions; register A2, A6, OPS1; notes v1, v14, v16 (and v9's access question). Records only; the reader judges.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U41-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PART=<part> \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U41-stable-3_5_0/K1/k1.js
// then again with PROBE_RUN=s2. No bin/app-lock.sh in front: the script takes the app's shared lock itself and lets it go between
// screens (../K4/lib.js, HOLD). Every part seeds its own scratch context (tag u41k1…), so parts run side by side (bin/par.sh).
// PART= a comma list, default all:
//   access   v1, Rules 2, 9, A6, OPS1: the list as every level reads it at the install defaults, before and after publication; a manager
//            who is the submission's Author, one assigned as Copyeditor, one unassigned; other people's doors
//   boxes    v1: the "Permissions" box ticked and unticked on "Edit Assignment", before and after a publish pressed on screen; every
//            control used; a new version, an unpublished item, a scheduled one
//   gates    v9, Actors rows 4 and 6: who opens Users & Roles and the workflow settings' "Metadata"; the entry with every metadata item
//            on "require" and off
//   primary  Rule 10, A2, Purpose: "Set Primary Contact", the reader's pages before and after, the primary contact deleted, then published
//   start    v16, Rule 10: drafts begun on screen in English and French with different profiles, read with the screens in French too, "Submit As", an unverified ORCID iD,
//            the journal's own Institutions list; other people's doors to a draft; a submit with no primary contact
//   profile  Cross-feature "User profiles and the masthead": the profile's plain "Affiliation" box changed after a draft was begun; the masthead
//   review   v14, Rule 17 (OJS, OMP): the three review types: everything the reviewer's browser gets; an editor who also reviews
// Outputs in .reports/U41-stable-3_5_0/ccK1/: <part>-facts-<run>-<app>.json (one key per read; "… FAILED" a step that stopped),
// <part>-NN-<name>-<run>-<app>.{json,png}, the kit's run record (crashes). lib.js beside this file and ../K4/lib.js hold the
// helpers. Never in CI.
const path = require('path');
const {forEachApp, loc, sql, idle} = require('../../../probe');
const {make, locked, sleep, flat, rel, ROR, LINE} = require('./lib.js');

const ALL = ['access', 'boxes', 'gates', 'primary', 'start', 'profile', 'review'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const parts = {};
const errs = (K, k, S) => { if (S.errors.length || S.asked.length) K.fact(`errors-${k}`, {errors: S.errors, asked: S.asked}); };
/** A signed-in session for one read, closed after it. */
const as = async (K, c, u, key, fn) => { const S = await K.session(u === 'admin' ? 'admin' : `${c.t}${u}`, u === 'admin' ? null : c); try { return await fn(S); } finally { errs(K, key, S); await S.close(); } };

// ================================================================ access
parts.access = async (app) => {
    const K = make(app, 'access'), {isOJS, isOPS, fact, step, view} = K;
    const keys = isOPS ? ['m', 's', 'n', 'u', 'a', 'x', 'r', 'ma'] : ['m', 'e', 'p', 'q', 's', 'n', 'u', ...(isOJS ? ['g'] : []), 'c', 'f', 'a', 'x', 'r', 'ma', 'mc'];
    const c = await K.context('ac', keys);
    const on = (list) => list.filter(([k]) => keys.includes(k)).map(([k, role, more]) => ({username: `${c.t}${k}`, role, ...more}));
    const all = on([['s', 'sectionEditor'], ['n', 'sectionEditor', {canChangeMetadata: false}], ['g', 'guestEditor'], ['c', 'copyeditor'], ['q', 'productionEditor'], ['mc', 'copyeditor']]);
    const copy = isOPS ? {} : {decisions: ['skipExternalReview']};
    const C = await K.submission(c, 'c', {title: 'Unpublished', ...copy, participants: all}), P = await K.submission(c, 'p', {title: 'Published', ...copy, published: true, participants: all});
    const CB = isOPS ? null : await K.submission(c, 'cb', {title: 'Manager is Copyeditor with the box', ...copy, participants: [{username: `${c.t}mc`, role: 'copyeditor', canChangeMetadata: true}]});
    const S0 = isOPS ? null : await K.submission(c, 's', {title: 'At Submission', participants: on([['f', 'funding'], ['c', 'copyeditor'], ['g', 'guestEditor'], ['q', 'productionEditor']])});
    const M1 = await K.submission(c, 'mu', {title: 'Manager is author, unpublished', submitter: `${c.t}ma`}), M2 = await K.submission(c, 'mp', {title: 'Manager is author, published', submitter: `${c.t}ma`, published: true});
    fact('seed', {t: c.t, C: C.id, P: P.id, S0: S0 && S0.id, M1: M1.id, M2: M2.id});
    await as(K, c, 'm', 'seed', async (S) => { for (const x of [C, P, ...(S0 ? [S0] : [])]) await step(`second-${x.id}`, async () => { await K.openList(S, c, x.id); await K.add(S, {given: 'Nadia', family: 'Okoro', email: `${c.t}na@mail.test`, role: 'Author'}); return K.short(await K.readList(S.page)); });
        await loc(S.page, 'Contributors list: "Set Primary Contact" of a row', K.row(S.page, 'Nadia').getByRole('button', {name: 'Set Primary Contact', exact: true})); });
    for (const k of ['m', 'admin', 'e', 'p', 'q', 's', 'n', 'g', 'c', 'mc', 'a']) {
        if (k !== 'admin' && !keys.includes(k)) continue;
        const door = k === 'a' ? 'mySubmissions' : 'editorial';
        await step(k, () => as(K, c, k, k, async (S) => {
            const o = {unpublished: await view(S, c, C.id, `${k}-unpublished`, {door}), published: await view(S, c, P.id, `${k}-published`, {door})};
            // the banner of the other publication pages, beside the one on Contributors
            await K.flow(S, c).selectPage('Title & Abstract').catch(() => {}); await idle(S.page); await sleep(800); const t = await K.snap(S.page, `${k}-published-title`, false); o.titleBanner = flat((((t.text || {}).dialog || '').match(/^.*(has been published|has been posted).*$/m) || [])[0], 300); o.titleDialog = await K.topDialog(S);
            if (S0 && ['g', 'c', 'q', 'a', 'm'].includes(k)) o.atSubmission = await view(S, c, S0.id, `${k}-submission`, {door, png: false});
            return o;
        }));
    }
    if (CB) await step('mc-with-box', () => as(K, c, 'mc', 'mc-box', (S) => view(S, c, CB.id, 'mc-with-box')));
    if (S0) await step('f', () => as(K, c, 'f', 'f', (S) => view(S, c, S0.id, 'f-submission')));
    // a manager who is the submission's Author, through both doors
    await step('ma', () => as(K, c, 'ma', 'ma', async (S) => { const o = {}; for (const [n, x] of [['unpublished', M1], ['published', M2]]) for (const door of ['editorial', 'mySubmissions']) o[`${n}-${door}`] = await view(S, c, x.id, `ma-${n}-${door}`, {door}); return o; }));
    // everyone else's doors: an unassigned Section Editor, another Author, a Reader, the Author at the editorial address
    for (const [k, door] of [['u', 'editorial'], ['x', 'mySubmissions'], ['r', 'editorial'], ['r', 'mySubmissions'], ['a', 'editorial']]) await step(`door-${k}-${door}`, () => as(K, c, k, `door-${k}`, (S) => view(S, c, C.id, `door-${k}-${door}`, {door, png: false})));
};

// ================================================================ boxes
parts.boxes = async (app) => {
    const K = make(app, 'boxes'), {isOJS, isOPS, fact, step, view, work, box} = K;
    const keys = ['m', 's', ...(isOJS ? ['g'] : []), ...(isOPS ? [] : ['c']), 'a'];
    const c = await K.context('bo', keys, {issues: [{volume: 1, number: 1, year: 2026, published: true}, {volume: 2, number: 1, year: 2026, published: false}]});
    const copy = isOPS ? {} : {decisions: ['skipExternalReview']};
    const people = [{username: `${c.t}s`, role: 'sectionEditor'}, ...(isOJS ? [{username: `${c.t}g`, role: 'guestEditor'}] : []), ...(isOPS ? [] : [{username: `${c.t}c`, role: 'copyeditor'}])];
    const X = await K.submission(c, 'x', {title: 'Box item', ...copy, participants: people}), Y = await K.submission(c, 'y', {title: 'Unpublished again', ...copy, participants: people});
    fact('seed', {t: c.t, X: X.id, Y: Y.id});
    const M = await K.session(`${c.t}m`, c); const f = K.flow(M, c);
    // the stage each person's row stands on
    const stage = {s: isOPS ? 5 : 4, g: 4, c: 4, a: isOPS ? 5 : 4}; const name = {s: 'Sid Section', g: 'Gil Guest', c: 'Cora Copy', a: 'Quilla Brandt'}; const door = (k) => (k === 'a' ? 'mySubmissions' : 'editorial');
    const others = keys.filter((k) => !['m', 's'].includes(k));
    const publish = async (x, n) => { await K.openList(M, c, x.id); return K.publishing(M, c, n, {confirm: true}); };
    try {
        await step('second', async () => { const o = {}; for (const x of [X, Y]) { await K.openList(M, c, x.id); await K.add(M, {given: 'Nadia', family: 'Okoro', email: `${c.t}na@mail.test`, role: 'Author'}); o[x.id] = K.short(await K.readList(M.page)); } return o; });
        for (const k of others) {
            await step(`${k}-box-start`, () => box(M, c, X.id, stage[k], name[k]));
            await step(`${k}-default`, () => as(K, c, k, k, (S) => view(S, c, X.id, `${k}-default`, {door: door(k), png: false})));
            await step(`${k}-tick`, () => box(M, c, X.id, stage[k], name[k], true));
            await step(`${k}-ticked`, () => as(K, c, k, k, async (S) => ({view: await view(S, c, X.id, `${k}-ticked`, {door: door(k)}), work: await work(S, c, X.id, {door: door(k)})})));
        }
        if (isOPS) { await step('a-untick', () => box(M, c, X.id, 5, name.a, false)); await step('a-unticked', () => as(K, c, 'a', 'a', (S) => view(S, c, X.id, 'a-unticked', {door: 'mySubmissions'}))); await step('a-tick-back', () => box(M, c, X.id, 5, name.a, true)); }
        await step('s-untick', () => box(M, c, X.id, stage.s, name.s, false));
        await step('s-unticked', () => as(K, c, 's', 's', (S) => view(S, c, X.id, 's-unticked')));
        // published on screen, the boxes as they stood
        await step('publish', () => publish(X, 'publish-window'));
        for (const k of keys.filter((q) => q !== 'm')) {
            await step(`${k}-box-published`, () => box(M, c, X.id, stage[k], name[k]));
            await step(`${k}-published`, () => as(K, c, k, k, (S) => view(S, c, X.id, `${k}-published`, {door: door(k)})));
        }
        for (const k of keys.filter((q) => q !== 'm')) {
            await step(`${k}-tick-published`, () => box(M, c, X.id, stage[k], name[k], true));
            await step(`${k}-ticked-published`, () => as(K, c, k, k, async (S) => { const v = await view(S, c, X.id, `${k}-ticked-published`, {door: door(k)}); return {view: v, ...(v.list && v.list.header.includes('Add Contributor') ? {work: await work(S, c, X.id, {door: door(k)})} : {})}; }));
        }
        // a second version, not published, beside the published one: the Author still holding the box
        await step('new-version', async () => { await K.openList(M, c, X.id); await f.createNewVersion(); await idle(M.page); await sleep(1500); return {manager: await view(M, c, X.id, 'm-new-version', {preview: false}), statuses: sql(app, `select publication_id, status, version from publications where submission_id=${X.id} order by 1`)}; });
        await step('a-new-version', async () => ({box: await box(M, c, X.id, stage.a, name.a), view: await as(K, c, 'a', 'a', (S) => view(S, c, X.id, 'a-new-version', {door: 'mySubmissions'}))}));
        // published and unpublished again, the box ticked before it
        await step('unpublish', async () => { const o = {box: await box(M, c, Y.id, stage.a, name.a, true)}; o.publish = await publish(Y, 'publish-y'); o.boxPublished = await box(M, c, Y.id, stage.a, name.a); o.whilePublished = await as(K, c, 'a', 'a', (S) => view(S, c, Y.id, 'a-y-published', {door: 'mySubmissions', preview: false, png: false})); await K.openList(M, c, Y.id); await f.unpublish(isOPS ? 'Unpost' : 'Unpublish'); await sleep(1500); o.boxAfter = await box(M, c, Y.id, stage.a, name.a); return o; });
        await step('a-unpublished-again', () => as(K, c, 'a', 'a', (S) => view(S, c, Y.id, 'a-unpublished-again', {door: 'mySubmissions'})));
        await step('a-unpublished-again-ticked', async () => ({box: await box(M, c, Y.id, stage.a, name.a, true), view: await as(K, c, 'a', 'a', (S) => view(S, c, Y.id, 'a-unpublished-again-ticked', {door: 'mySubmissions'}))}));
        // scheduled, not published yet
        await step('scheduled', async () => { const Z = await K.submission(c, 'z', {title: 'Scheduled', ...copy, published: true, ...(isOJS ? {issue: {volume: 2, number: 1, year: 2026}} : {datePublished: '2027-06-01'}), participants: people}); const o = {id: Z.id, status: sql(app, `select status, date_published from publications where submission_id=${Z.id}`)}; o.box = await box(M, c, Z.id, stage.a, name.a, true); o.author = await as(K, c, 'a', 'a', (S) => view(S, c, Z.id, 'a-scheduled', {door: 'mySubmissions'})); o.manager = await view(M, c, Z.id, 'm-scheduled', {preview: false}); return o; });
    } finally { errs(K, 'M', M); await M.close(); }
};

// ================================================================ gates
parts.gates = async (app) => {
    const K = make(app, 'gates'), {isOPS, fact, step, snap, url, view} = K;
    const keys = isOPS ? ['m', 's', 'a'] : ['m', 'e', 'p', 's', 'c', 'a'];
    const c = await K.context('ga', keys);
    const X = await K.submission(c, 'x', {title: 'Gate item', participants: [{username: `${c.t}s`, role: 'sectionEditor'}]}); fact('seed', {t: c.t, id: X.id});
    for (const k of [...keys, 'admin']) await step(k, () => as(K, c, k, k, async (S) => {
        const p = S.page; const o = {};
        o.users = {status: await S.go(url(c.t, '/en/management/settings/access'))}; await p.locator('#roles-button').click({timeout: 8_000}).catch(() => {}); await p.locator('#roleGridContainer tbody tr.gridRow').first().waitFor({timeout: 8_000}).catch(() => {}); let s = await snap(p, `${k}-roles`);
        o.users.url = rel(p.url()); o.users.rows = await K.roleRows(p).catch(() => []); o.users.text = o.users.rows.length ? undefined : flat((s.text || {}).main, 250);
        o.workflow = {status: await S.go(url(c.t, '/en/management/settings/workflow'))}; for (const b of ['#submission-button', '#metadata-button']) await p.locator(b).first().click({timeout: 8_000}).catch(() => {}); await idle(p); await sleep(600); s = await snap(p, `${k}-metadata`);
        o.workflow.url = rel(p.url()); const ci = p.getByRole('checkbox', {name: /Competing Interest/}); o.workflow.competing = (await ci.count()) ? {visible: await ci.first().isVisible(), checked: await ci.first().isChecked(), disabled: await ci.first().isDisabled()} : null; o.workflow.text = o.workflow.competing ? undefined : flat((s.text || {}).main, 250);
        o.sidebar = await p.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link').allInnerTexts().then((x) => x.map((y) => flat(y, 40)).filter((y) => /Settings|Users|Workflow|Statistics/.test(y))).catch(() => null);
        return o;
    }));
    // one level below the Site Administrator saves the box, to see it is a working control for each
    for (const k of ['m', ...(isOPS ? [] : ['e', 'p']), 'admin']) await step(`${k}-save`, () => as(K, c, k, k, async (S) => {
        const p = S.page; await S.go(url(c.t, '/en/management/settings/workflow')); for (const b of ['#submission-button', '#metadata-button']) await p.locator(b).first().click({timeout: 8_000}); await idle(p); const ci = p.getByRole('checkbox', {name: /Competing Interest/}).first(); const was = await ci.isChecked(); await ci.setChecked(!was); const from = S.writes.length; await p.locator('#metadata').getByRole('button', {name: 'Save', exact: true}).click(); await idle(p); await sleep(1000); return {was, writes: S.writes.slice(from).map((x) => `${x.op} ${x.url} ${x.status}`), stored: sql(app, `select setting_value from ${app.contextTables.settings} where ${app.contextTables.id}=${c.id} and setting_name='requireAuthorCompetingInterests'`)};
    }));
    // the entry whatever the metadata settings are
    const items = ['keywords', 'subjects', 'disciplines', 'agencies', 'coverage', 'rights', 'source', 'type', 'citations', 'dataAvailability'];
    for (const w of ['off', 'require']) await step(`metadata-${w}`, async () => {
        const c2 = await K.context(`g${w[0]}`, ['m', 'a'], {metadata: Object.fromEntries(items.map((i) => [i, w])), requireAuthorCompetingInterests: w === 'require'}); const Z = await K.submission(c2, 'z', {title: 'Settings item'});
        return {manager: await as(K, c2, 'm', w, (S) => view(S, c2, Z.id, `m-${w}`, {png: false})), author: await as(K, c2, 'a', w, (S) => view(S, c2, Z.id, `a-${w}`, {door: 'mySubmissions', png: false}))};
    });
};

// ================================================================ primary
parts.primary = async (app) => {
    const K = make(app, 'primary'), {isOPS, fact, step, snap} = K;
    const c = await K.context('pr', ['m', 'a'], isOPS ? {customRoles: [{key: 'tr', level: 'author', name: 'Translator', abbrev: 'TR'}]} : {});
    const stage = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    const X = await K.submission(c, 'x', {title: 'Unpublished item', ...stage}), P = await K.submission(c, 'p', {title: 'Published item', published: true}); fact('seed', {t: c.t, X: X.id, P: P.id});
    const M = await K.session(`${c.t}m`, c), R = await K.session(); const mail = (k) => `${c.t}${k}@mail.test`;
    const badges = async () => K.short(await K.readList(M.page)).rows;
    const page = async (n) => { const l = await K.landing(R, c, P.id, n); const html = await R.page.content(); return {names: (l.entries || []).map((e) => [e.name, e.affiliation, e.role]), ror: (l.entries || []).map((e) => e.ror), html: html.replace(/(csrfToken|nonce|token)["':= ]+[\w-]+/gi, ''), contact: /contact/i.test(l.text || ''), listings: await K.listings(R, c, n, {only: ['current', 'home', 'catalog', 'archive']})}; };
    let before = null;
    try {
        for (const [k, x] of [['unpublished', X], ['published', P]]) await step(k, async () => {
            const o = {}; await K.openList(M, c, x.id); o.start = await badges(); o.db0 = K.authorsDb(x.id);
            const d = await K.openForm(M); o.roles = ((await K.readForm(d)).find((q) => /role/i.test(q.label)) || {}); await snap(M.page, `${k}-form`); await K.closeForm(d);
            await K.add(M, {given: 'Tomas', family: 'Varga', email: mail('to'), role: 'Translator', affiliations: ['Alpha Univ', ROR]}); await K.add(M, {given: 'Nadia', family: 'Okoro', email: mail('na'), role: 'Author'}); o.added = await badges();
            const e = await K.openForm(M, 'Tomas'); o.affiliations = await K.affiliationRows(e); o.rorMarks = await e.locator('tbody tr a[href*="ror.org"] svg, tbody tr svg').count(); await snap(M.page, `${k}-affiliations`); await K.closeForm(e);
            if (k === 'published') before = await page('landing-before');
            const from = M.asked.length; for (const n of ['Tomas', 'Nadia']) { const r = {writes: await K.setPrimary(M, n)}; const s = await snap(M.page, `${k}-primary-${n}`); r.notices = s.notices; r.dialog = await K.topDialog(M); r.same = await badges(); await K.openList(M, c, x.id); r.reload = await badges(); r.db = K.authorsDb(x.id).map((q) => q.split('|').slice(1, 3).join(' ')); o[n] = r; } o.asked = M.asked.slice(from);
            return o;
        });
        await step('reader', async () => { const after = await page('landing-after'); const strip = ({html, ...x}) => x; return {before: strip(before), after: strip(after), sameHtml: before.html === after.html, sameListings: JSON.stringify(before.listings) === JSON.stringify(after.listings)}; });
        await step('delete-primary-published', async () => { const o = {}; await K.openList(M, c, P.id); const n = M.asked.length; const x = await K.openDelete(M, 'Nadia'); o.question = x.text; await x.d.getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(700); await K.remove(M, 'Nadia'); const s = await snap(M.page, 'published-primary-deleted'); o.notices = s.notices; o.dialog = await K.topDialog(M); o.asked = M.asked.slice(n); o.same = await badges(); await K.openList(M, c, P.id); o.reload = await badges(); o.db = K.authorsDb(P.id); return o; });
        await step('delete-primary-then-publish', async () => {
            const o = {}; await K.openList(M, c, X.id); o.question = (await K.remove(M, 'Nadia')).text; const s = await snap(M.page, 'unpublished-primary-deleted'); o.notices = s.notices; o.same = await badges(); await K.openList(M, c, X.id); o.reload = await badges(); o.db = K.authorsDb(X.id);
            o.publish = await K.publishing(M, c, 'publish-no-primary', {confirm: true}); const t = await snap(M.page, 'published-no-primary'); o.notices2 = t.notices; o.status = sql(app, `select status, coalesce(primary_contact_id::text,'-') from publications where submission_id=${X.id}`); await K.openList(M, c, X.id); o.after = await badges(); o.landing = (await K.landing(R, c, X.id, 'landing-no-primary')).entries.map((e) => e.name);
            o.set = await K.setPrimary(M, 'Tomas'); o.end = await badges(); return o;
        });
    } finally { errs(K, 'M', M); errs(K, 'R', R); await M.close(); await R.close(); }
};

// ================================================================ start
parts.start = async (app) => {
    const K = make(app, 'start'), {isOMP, isOPS, fact, step, snap, url, start, toContributors, readEdit, closeForm, stored, on} = K; const p2 = {locales: ['en', 'fr_CA']};
    const O = (n) => `https://orcid.org/${n}`;
    const c = await K.context('st', ['m', 'e', 's', 'a'].filter((k) => !(isOPS && k === 'e')), {context: p2, orcid: {enabled: true}, institutions: [{name: 'Zephyr Listed Institution'}], ...(isOPS ? {customRoles: [{key: 'tr', level: 'author', name: 'Translator', abbrev: 'TR', stages: ['production']}, {key: 'ns', level: 'author', name: 'Nostage', abbrev: 'NS'}]} : {}), more: [
        ...(isOPS ? [{username: 'nb', roles: ['author', 'ns'], givenName: 'Nora', familyName: 'Nostage'}] : []),
        {username: 'en', roles: ['author'], givenName: 'Quilla', familyName: 'Brandt', affiliation: {en: 'Quayside Harbour Institute'}},
        {username: 'fo', roles: ['author'], givenName: 'Felix', familyName: 'Both', affiliation: {en: 'Home University', fr_CA: 'Université Maison'}},
        {username: 'fr', roles: ['author'], givenName: 'Fanny', familyName: 'French', affiliation: {fr_CA: 'Institut Seul'}},
        {username: 'no', roles: ['author'], givenName: 'Nemo'},
        {username: 'un', roles: ['author'], givenName: 'Uno', familyName: 'Unverified', orcid: O('0000-0001-5109-3700'), orcidIsVerified: false},
        {username: 've', roles: ['author'], givenName: 'Vera', familyName: 'Verified', orcid: O('0000-0002-1825-0097'), orcidIsVerified: true},
        {username: 'tw', roles: ['author', isOPS ? 'tr' : 'translator'], givenName: 'Tova', familyName: 'Tworoles'},
        {username: 'mb', roles: ['manager', 'author'], givenName: 'Max', familyName: 'Both'},
        {username: 'mo', roles: ['manager'], givenName: 'Mira', familyName: 'Only'},
    ]});
    fact('seed', {t: c.t});
    const draft = async (S, n, o) => {
        const r = {start: await start(S, c, n, {title: `Draft ${n}`, ...o})}; const id = r.start.id; r.reached = await toContributors(S, c, id); const s = await snap(S.page, `${n}-list`); r.heading = flat(((s.text.main || '').match(/^.*List of Contributors.*$/m) || [])[0]); r.list = K.short(await K.readList(S.page)); r.stored = stored(id);
        const l = await K.readList(S.page); if (l.rows.length) { const d = K.form(S.page); await K.list(S.page).locator('.listPanel__item').first().getByRole('button', {name: 'Edit', exact: true}).click(); await d.locator('input[name^="givenName"]').first().waitFor({timeout: 30_000}); await idle(S.page); await sleep(1200); r.edit = await readEdit(S, d); r.editFile = (await snap(S.page, `${n}-edit`)).file; await closeForm(d); }
        r.preview = (await K.preview(S)).rows; return r;
    };
    const inFrench = async (S, id, n) => { const o = {reached: await toContributors(S, c, id, 'fr_CA')}; const s = await snap(S.page, `${n}-list`); o.file = s.file; o.list = K.short(await K.readList(S.page)); return o; };
    try {
        for (const [u, langs] of [['en', ['English', 'French']], ['fo', ['English', 'French']], ['fr', ['English', 'French']], ['no', ['English', 'French']], ['un', ['English']], ['ve', ['English']]]) await step(u, () => as(K, c, u, u, async (S) => {
            const o = {};
            if (u === 'fo') { // the French name typed on the profile's own page
                await S.go(url(c.t, '/en/user/profile')); const f = S.page.locator('form#identityForm'); await f.waitFor({timeout: 30_000}); await f.locator('input[name="givenName[en]"]').click(); await sleep(400); await f.locator('input[name="givenName[fr_CA]"]').fill('Félix'); await f.locator('input[name="familyName[en]"]').click(); await sleep(400); await f.locator('input[name="familyName[fr_CA]"]').fill('Les-Deux'); await f.getByRole('button', {name: 'Save', exact: true}).click(); await idle(S.page); await sleep(1000); o.profile = (await snap(S.page, 'fo-profile')).notices;
            }
            for (const l of langs) { o[l] = await draft(S, `${u}-${l}`, {language: l}); if (['en', 'fo', 'fr', 'no'].includes(u)) o[`${l}, screens in French`] = await inFrench(S, o[l].start.id, `${u}-${l}-fr`).catch((e) => ({FAILED: flat(e.message, 300)})); } return o;
        }));
        // the journal's own Institutions list: is it offered in the institution box?
        await step('institutions', () => as(K, c, 'en', 'institutions', async (S) => {
            const o = {listed: sql(app, `select count(*) from institutions where context_id=${c.id}`)}; const id = sql(app, `select max(s.submission_id) from submissions s join stage_assignments a on a.submission_id=s.submission_id join users u on u.user_id=a.user_id where u.username='${c.t}en'`); await toContributors(S, c, id); const d = await K.openForm(S); const f = d.locator('.pkpFormField--affiliations, #contributor-affiliations').first(); const b = f.locator('input.pkpAutosuggest__input'); await b.click(); await b.pressSequentially('Zephyr', {delay: 30}); await sleep(1500); await idle(S.page); o.offered = (await f.locator('li.autosuggest__results-item').allInnerTexts()).map((x) => flat(x)); await snap(S.page, 'institutions-typed'); return o;
        }));
        // "Submit As"
        for (const [u, roles] of [['tw', ['Author', 'Translator']], ['mb', ['Author', isOPS ? 'Preprint Server manager' : isOMP ? 'Press manager' : 'Journal manager']], ['mo', [null]], ...(isOPS ? [['nb', ['Nostage']]] : []), ...(isOPS ? [] : [['e', [null]]])]) await step(`as-${u}`, () => as(K, c, u, `as-${u}`, async (S) => { const o = {}; for (const r of roles) o[r || 'no choice made'] = await draft(S, `${u}-${(r || 'plain').replace(/\W/g, '')}`, {language: 'English', as: r}).catch((e) => ({FAILED: flat(e.message, 400)})); return o; }));
        // a draft: its Author's controls, its Review step without a primary contact, the submit, and other people's doors
        const D = await K.submission(c, 'd', {title: 'A draft to submit', submitted: false, ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]}), ...(isOMP ? {workType: 'monograph'} : {})});
        fact('draft', {id: D.id, box: sql(app, `select user_id, can_change_metadata from stage_assignments where submission_id=${D.id}`)});
        for (const u of ['m', 's', 'en', ...(isOPS ? [] : ['e']), 'admin']) await step(`draft-door-${u}`, () => as(K, c, u, `draft-door-${u}`, async (S) => { const o = {}; o.wizard = {status: await toContributors(S, c, D.id), url: rel(S.page.url())}; const s = await snap(S.page, `draft-door-${u}`); o.wizard.list = (await K.list(S.page).isVisible().catch(() => false)) ? K.short(await K.readList(S.page)) : flat((s.text || {}).main, 250); o.workflow = await K.view(S, c, D.id, `draft-workflow-${u}`, {preview: false, png: false, door: u === 'en' ? 'mySubmissions' : 'editorial'}); return o; }));
        await step('draft-author', () => as(K, c, 'a', 'draft-author', async (S) => {
            const p = S.page, o = {}; o.reached = await toContributors(S, c, D.id); const s = await snap(p, 'draft-author'); o.heading = flat((s.text.main || '').slice((s.text.main || '').indexOf('List of Contributors') - 60).slice(0, 200)); o.list = K.short(await K.readList(p)); o.steps = await p.locator('.pkpSteps__step__label').allInnerTexts().then((x) => x.map((y) => flat(y, 40)));
            await K.add(S, {given: 'Tomas', family: 'Varga', email: `${c.t}to@mail.test`, role: 'Translator'}); o.set = await K.setPrimary(S, 'Tomas'); o.moved = K.short(await K.readList(p)).rows; o.question = (await K.remove(S, 'Tomas')).text; const t = await snap(p, 'draft-primary-deleted'); o.notices = t.notices; o.after = K.short(await K.readList(p)).rows;
            for (let i = 0; i < 4 && !(await K.foot(p).getByRole('button', {name: 'Submit', exact: true}).isVisible().catch(() => false)); i++) await on(S); await sleep(1200); const r = await snap(p, 'draft-review'); o.review = flat(await p.locator('.submissionWizard__reviewPanel__body--contributors').innerText().catch(() => null)); o.reviewErrors = flat(((r.text.main || '').match(/^.*(problem|error|required).*$/gim) || []).join(' | '), 400);
            for (const x of await p.locator('.submissionWizard input[type=checkbox]:visible').all()) await x.check(); const b = K.foot(p).getByRole('button', {name: 'Submit', exact: true}); o.submitEnabled = await b.isEnabled(); if (o.submitEnabled) { await b.click(); await sleep(1000); await p.getByRole('dialog').getByRole('button', {name: 'Submit', exact: true}).click(); await sleep(2500); await idle(p); o.end = flat((await snap(p, 'draft-submitted')).text.main, 200); }
            o.stored = stored(D.id).primary; o.box = sql(app, `select user_id, can_change_metadata from stage_assignments where submission_id=${D.id}`); o.afterSubmit = await K.view(S, c, D.id, 'draft-after-submit', {door: 'mySubmissions'}); return o;
        }));
    } catch (e) { fact('PART FAILED', flat(e.stack || e.message, 600)); }
};

// ================================================================ profile
parts.profile = async (app) => {
    const K = make(app, 'profile'), {fact, step, snap, url, start, toContributors, stored} = K;
    const c = await K.context('pf', ['m'], {context: {locales: ['en', 'fr_CA']}, more: [{username: 'en', roles: ['author'], givenName: 'Quilla', familyName: 'Brandt', affiliation: {en: 'Quayside Harbour Institute'}}, {username: 'ms', roles: ['editorialBoardMember'], givenName: 'Masha', familyName: 'Head', affiliation: {en: 'Masthead University'}}]}); fact('seed', {t: c.t});
    // the profile's own "Affiliation" is a plain box; changed after a draft was begun, the draft keeps the old text and the next one takes the new; the masthead prints it
    await step('profile', () => as(K, c, 'en', 'profile', async (S) => {
        const p = S.page, o = {}; const d1 = await start(S, c, 'before', {title: 'Before the change', language: 'English'}); o.before = stored(d1.id).affiliations;
        const open = async () => { await S.go('about:blank'); await S.go(url(c.t, '/en/user/profile')); await p.getByRole('link', {name: 'Contact', exact: true}).first().click(); await f.waitFor({timeout: 30_000}); await idle(p); await sleep(700); }; const f = p.locator('form#contactForm'), b = f.locator('input[name="affiliation[en]"]');
        await open(); await snap(p, 'contact'); o.box = {type: await b.getAttribute('type'), value: await b.inputValue(), registry: await f.locator('a[href*="ror.org"], .pkpAutosuggest__input').count()};
        await f.locator('select[name="country"]').selectOption('CA'); await b.click(); await b.fill('Changed Later Institute'); await b.press('Tab'); const from = S.writes.length; await f.getByRole('button', {name: 'Save', exact: true}).click(); await idle(p); await sleep(1000); await snap(p, 'contact-saved'); o.writes = S.writes.slice(from).map((x) => `${x.op} ${x.url} ${x.status}`); await open(); o.reload = await b.inputValue();
        o.kept = stored(d1.id).affiliations; await toContributors(S, c, d1.id); const e = await K.openForm(S, 'Quilla'); o.keptOnScreen = await K.affiliationRows(e); await snap(p, 'first-draft'); await K.closeForm(e);
        const d2 = await start(S, c, 'after', {title: 'After the change', language: 'English'}); o.after = stored(d2.id).affiliations;
        await S.go(url(c.t, '/en/about/editorialMasthead')); const s = await snap(p, 'masthead'); o.masthead = flat((((s.text || {}).main || '').match(/^.*(Masha|Masthead University).*$/gm) || []).join(' | '), 300); o.mastheadLinks = await p.locator('a[href*="ror.org"]').count(); return o;
    }));
};

// ================================================================ review
parts.review = async (app) => {
    const K = make(app, 'review'), {isOMP, isOPS, fact, step, snap, url, view} = K; if (isOPS) return fact('skipped', 'a preprint server has no review stage');
    const {ReviewWizardPage, ReviewerAssignmentsPage} = require(path.join(LINE, 'shared/playwright/pages/ReviewerPages.js'));
    for (const mode of ['doubleAnonymous', 'anonymous', 'open']) {
        const c = await K.context(`r${mode[0]}`, ['m', 'a', 'rv', 'rc', 'er', 'mr'], {review: {defaultReviewMode: mode}}); const RR = isOMP ? {stage: 'external'} : {};
        const X = await K.submission(c, 'x', {title: `Reviewed ${mode}`, decisions: [isOMP ? 'skipInternalReview' : 'sendExternalReview'], participants: [{username: `${c.t}er`, role: 'sectionEditor'}],
            reviewRounds: [{...RR, reviewers: [{username: `${c.t}rv`, status: 'invited'}, {username: `${c.t}rc`, status: 'completed'}, {username: `${c.t}er`, status: 'accepted'}, {username: `${c.t}mr`, status: 'accepted'}]}]});
        fact(`${mode}-seed`, {t: c.t, id: X.id});
        await step(`${mode}-manager`, () => as(K, c, 'm', 'm', async (S) => { await K.openList(S, c, X.id); await K.edit(S, 'Quilla', {affiliations: ['Alpha Univ']}); await K.add(S, {given: 'Tomas', family: 'Varga', email: `${c.t}to@mail.test`, role: 'Translator'}); return {list: K.short(await K.readList(S.page)), methods: sql(app, `select u.username, r.review_method from review_assignments r join users u on u.user_id=r.reviewer_id where r.submission_id=${X.id} order by 1`)}; }));
        const WORDS = {names: /Quilla|Brandt|Tomas|Varga/, institution: /Alpha Univ/, address: new RegExp(`${c.t}(a|to)@`)};
        /** Every answer the page's own requests got, with what it says about the authors. */
        const listen = (S) => { const got = []; const wait = []; S.page.on('response', (r) => { const u = rel(r.url()); if (!u.includes(c.t) && !/\/api\//.test(u)) return; if (/\.(js|css|png|svg|woff2?|ico)(\?|$)/.test(u)) return; wait.push((async () => { const t = await r.text().catch(() => null); if (t === null) return; let pubs; try { const j = JSON.parse(t); const list = [j, ...(j.items || [])].flatMap((x) => (Array.isArray(x && x.publications) ? x.publications : x && 'authorsString' in x ? [x] : [])); pubs = list.map((x) => ({authors: (x.authors || []).map((a) => a.fullName), authorsString: x.authorsString, short: x.authorsStringShort, lists: x.authorsStringIncludeInBrowse, contact: x.primaryContactId})); } catch (e) { /* a page */ } let keys; try { const j = JSON.parse(t); const it = (j.items || [])[0]; if (it) keys = Object.keys(it).concat(it.publication ? Object.keys(it.publication).map((q) => `publication.${q}`) : []); } catch (e) { /* a page */ } got.push({...(keys ? {keys} : {}), m: r.request().method(), s: r.status(), u: u.split('?')[0].slice(0, 140), size: t.length, hits: Object.entries(WORDS).filter(([, w]) => w.test(t)).map(([k]) => k), ...(pubs && pubs.length ? {pubs} : {})}); })()); }); return async () => { await Promise.all(wait); return got.splice(0).filter((x) => x.hits.length || x.pubs || /\/api\//.test(x.u)); }; };
        const shows = (s) => { const t = `${(s.text || {}).header || ''} ${(s.text || {}).main || ''} ${(s.text || {}).dialog || ''}`; return Object.entries(WORDS).filter(([, w]) => w.test(t)).map(([k]) => k); };
        for (const [k, open] of [['rv', true], ['rc', false]]) await step(`${mode}-${k}`, () => as(K, c, k, k, async (S) => {
            const o = {}; const take = listen(S); const p = S.page; const read = async (n) => { await idle(p); await sleep(700); const s = await snap(p, `${mode}-${k}-${n}`); o[n] = {shows: shows(s), file: s.file, requests: await take()}; };
            await S.go(url(c.t, '/en/dashboard/reviewAssignments')); await read('dashboard');
            const A = new ReviewerAssignmentsPage(p, c.t); for (const v of await A.viewLinks().allInnerTexts().catch(() => [])) { const name = flat(v, 60).replace(/^\d+\s*|\s*\d+$/g, ''); await A.viewLinks().filter({hasText: name}).first().click().catch(() => {}); await read(`view-${name.replace(/\W+/g, '-')}`); }
            const W = new ReviewWizardPage(p, c.t); await W.goto(X.id); await idle(p); await read('step1');
            if (open) {
                const d = await W.openSubmissionDetails(); o.detailsText = flat(await d.innerText(), 900); await read('details'); await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900);
                await W.accept(); await read('step2'); await W.continueToStep3(); await read('step3');
            }
            return o;
        }));
        // an editor and a manager who also review the submission: the workflow's own list
        for (const k of ['er', 'mr']) await step(`${mode}-${k}`, () => as(K, c, k, k, async (S) => {
            const o = {view: await view(S, c, X.id, `${mode}-${k}-contributors`)}; if (!o.view.list) return o;
            if (o.view.list.header.includes('Add Contributor')) { o.added = (await K.add(S, {given: 'Added', family: `By${k}`, email: `${c.t}${k}2@mail.test`, role: 'Author'}).catch((e) => ({FAILED: flat(e.message, 300)}))); o.same = K.short(await K.readList(S.page)); await snap(S.page, `${mode}-${k}-added`); await K.openList(S, c, X.id); o.reload = K.short(await K.readList(S.page)); } return o;
        }));
        await step(`${mode}-manager-after`, () => as(K, c, 'm', 'm', async (S) => { await K.openList(S, c, X.id); return K.short(await K.readList(S.page)); }));
    }
};

forEachApp(async (app) => locked(app, async () => {
    for (const p of PARTS) {
        try { await parts[p](app); } catch (e) { console.log(`[k1 ${app.name}] PART ${p} FAILED ${flat(e.stack || e.message, 900)}`); }
    }
}));
