// U44 claim check K1 on stable-3_5_0: publisher IDs on every item, the three apps
// (lines/stable-3_5_0/docs/specs/U44-identifiers.md: Fields "Publisher ID" row, the "Identifiers" tab, the issue galley
// form; Rules 1 to 6 and 19; Settings bullet 1; register A2, A3, A5, A17, OJS1, OJS3, OMP5, OPS1).
//
// Run (one PART per call; every part seeds its own scratch context, so parts run side by side; twice, s1 and s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U44-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PART=tab \
//     node bin/probe.js <ojs|omp|ops> lines/stable-3_5_0/shared/playwright/checks/U44-stable-3_5_0/K1/k1.js
// The script takes the app's shared lock itself (bin/app-lock.sh) and gives it up between screens every HOLD seconds, so
// it is not run under a bin/app-lock.sh of the caller. STEPS=a,b narrows a part to the steps named (its seed always runs).
// Beside it: lib.js (the openers and savers; no run of its own). Output: facts-<part>-<run>-<app>.json and one
// <part>-<step>… snapshot per screen in .reports/<PROBE_FEATURE>/<PROBE_AGENT>/. No assertions: the reader judges.
//
//   defaults  a context whose settings were never saved: the group, no field on any screen, the galley's "Identifiers"
//             form requested directly (OPS1), the form saved with no box and with one box, a change left unsaved; a
//             journal / press / server made on "Create Journal"
//   kinds     Rule 2: every box ticked on screen, a value saved on each kind, none ticked, then each box alone
//   meta      Rule 3: the "Metadata" page's Publisher ID (manager; the Author; two articles)
//   tab       Rules 4 to 6: values typed on a galley's, issue's, chapter's, format's and file's "Identifiers" tab
//   close     A17: the ways out of each window with something typed (KIND=galley|issue|chapter|format|file narrows)
//   igalley   {OJS} the issue galley form, OJS1
//   urn       {OJS OMP} the tab's "Save" with a suffix, twice, beside a Publisher ID
//   both      {OJS OMP} a refused Publisher ID beside a typed URN suffix, and "Save" again after the refusal
//   version   Rule 19, A5: "Create New Version", the copies and their tabs
//   left      A2: what the ID left behind still does: Native XML, "%x" in a URN and a DOI; {OJS} OJS3's Native import
//   roles     the tab and the "Metadata" page per permission level
const {spawn} = require('child_process');
const path = require('path');
const kit = require('../../../probe');
const {forEachApp, screen, idle} = kit;
const HOLD = 150;
let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: path.resolve(__dirname, '../../../../../../..'), stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const K = {...kit, screen: async (...a) => { const s = await screen(...a); if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } return s; }};
const {make, KINDS, ALL, FIRST_TAB, sleep, flat, T} = require('./lib.js');
const {expect} = require('@playwright/test');
const PART = process.env.PART || '';
const STEPS = process.env.STEPS ? process.env.STEPS.split(',') : null;
const parts = {};

// ================================================================================================== defaults
parts.defaults = async (app, L) => {
    const {step, isOJS, isOMP, isOPS} = L;
    const c = await L.context('d', isOJS ? {issues: [{volume: 1, number: 1, year: 2026}]} : {});
    const A = await L.submission(c, 'a');
    L.fact('seed', {c, A, stored: L.storedSetting(c)});
    const S = await L.session(c.u.mg, c);
    const items = KINDS[app.name].map((kind) => ({kind, sub: A, n: 1}));
    const addresses = {};
    const requests = {};
    S.page.on('request', (r) => { const u = r.url(); if (/edit-galley\?|edit-chapter\?|edit-format\?|manage-file-api\/edit-metadata\?/.test(u)) addresses[current(u)] = u; if (/identifiers/.test(u)) requests[u] = (requests[u] || 0) + 1; });
    function current(u) { return /edit-galley/.test(u) ? 'galley' : /edit-chapter/.test(u) ? 'chapter' : /edit-format/.test(u) ? 'format' : 'file'; }
    const windows = async (k) => {
        const o = {};
        for (const it of items) { o[it.kind] = await L.openWindow(S, it); const s = await S.snap(`${k}-${it.kind}`); o[it.kind].mentions = (s.text.dialog || '').match(/Publisher ID|Identifiers|\bURN\b|\bDOI\b/g); await L.closeWindow(S); }
        if (isOJS) { o.issueGalleys = (await L.openIssueGalleys(S, 1, `${k}-issue-galleys`)).grid; o.issueGalleyForm = await L.openIgForm(S, null, `${k}-issue-galley-form`); await L.cancelIg(S); await L.closeWindow(S); }
        o.identifiersRequests = {...requests};
        return o;
    };
    const directAll = async (who) => { const o = {}; for (const [k, u] of Object.entries(addresses)) o[k] = await L.direct(who, u.replace(/edit-(galley|chapter|format|metadata)\?/, 'identifiers?')); return o; };
    try {
        await step('settings', async () => { const r = await L.openSettings(S, 'settings'); await S.loc('Settings › Workflow › Submission › "Metadata": the "Publisher ID" group', L.pidGroup(S)); return {...r, stored: L.storedSetting(c)}; }, S);
        await step('meta', () => L.openMeta(S, A, 'meta'), S);
        await step('windows', () => windows('never-saved'), S);
        await step('direct-manager', () => directAll(S), S);
        const Au = await L.session(c.u.au, c);
        await step('author', async () => {
            const o = {};
            if (!isOMP) { o.window = await L.openWindow(Au, {kind: 'galley', sub: A, author: true}); await Au.snap('author-window'); await L.closeWindow(Au); }
            o.direct = await directAll(Au); return o;
        }, Au);
        await step('settings-left-unsaved', async () => {
            await L.openSettings(S); const b = L.pidGroup(S).getByRole('checkbox').first(); await b.click();
            const o = {ticked: await L.readBoxes(S)};
            await S.page.locator('#metadata-button').locator('xpath=ancestor::*[@role="tablist"][1]').getByRole('tab').first().click(); await sleep(500); await S.snap('settings-unsaved-other-tab');
            await S.page.locator('#metadata-button').click(); await sleep(400); o.backOnTab = await L.readBoxes(S);
            o.afterLeaving = (await L.openSettings(S)).boxes; return o;
        }, S);
        await step('save-none', () => L.saveSettings(S, null, 'settings-saved-none'), S);
        await step('windows-saved-none', () => windows('saved-none'), S);
        await step('direct-saved-none', async () => ({manager: await directAll(S), author: await directAll(Au)}), S);
        await Au.close();
        // the other end: the first "Save" of a second context has a box ticked, the article's alone
        const c2 = await L.context('e'); const B = await L.submission(c2, 'b');
        const S2 = await L.session(c2.u.mg, c2);
        S2.page.on('request', (r) => { const u = r.url(); if (/edit-galley\?|edit-chapter\?|edit-format\?|manage-file-api\/edit-metadata\?/.test(u)) addresses[current(u)] = u; });
        await step('one-box', async () => {
            const o = {before: L.storedSetting(c2)};
            for (const k of Object.keys(addresses)) delete addresses[k];
            await L.openWindow(S2, {kind: items[0].kind, sub: B}); await L.closeWindow(S2);
            o.directBefore = await directAll(S2); o.save = await L.saveSettings(S2, ['publication'], 'one-box-saved');
            const w = await L.openWindow(S2, {kind: items[0].kind, sub: B}); await L.closeWindow(S2);
            o.tabs = w.tabs; o.directAfter = await directAll(S2); o.meta = await L.openMeta(S2, B, 'one-box-meta'); return o;
        }, S2);
        await S2.close();
        await step('created-on-screen', async () => {
            const {HostedJournalsPage} = L.page_('shared/playwright/pages/HostedJournalsPages.js');
            const labels = {ojs: {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'}, omp: {hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'}, ops: {hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'}}[app.name];
            const p = kit.tag('u44k1n');
            const A2 = await L.session('admin', {path: app.contextPath, t: p, u: {}});
            try {
                await A2.page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(A2.page);
                const h = new HostedJournalsPage(A2.page, labels);
                const w = await h.openCreate();
                await w.type(w.title(), `U44 K1 made ${p}`); await w.type(w.initials(), 'KN'); await w.type(w.path, p);
                if (await w.contactName.count()) { await w.type(w.contactName, 'K1 Contact'); await w.type(w.contactEmail, `${p}@mail.test`); }
                await w.country.selectOption('CA');
                if (await w.primaryChoice('en').count()) { if (await w.languageBox('en').count()) await w.setBox(w.languageBox('en'), true); await w.primaryChoice('en').check(); }
                const r = await w.pressSave(); await idle(A2.page); await sleep(1500); await A2.snap('created');
                A2.c = {path: p, t: p};
                const made = await L.openSettings(A2, 'created-settings');
                return {status: r.status(), body: r.ok() ? null : flat(await r.text(), 300), url: A2.page.url(), ...made, stored: L.storedSetting({path: p})};
            } finally { await A2.close(); }
        });
    } finally { L.fact('errors', {crashes: S.crashes, asked: S.asked}); await S.close(); }
};

// ================================================================================================== kinds (Rule 2)
parts.kinds = async (app, L) => {
    const {step, isOJS, isOMP} = L;
    const c = await L.context('k', isOJS ? {issues: [{volume: 1, number: 1, year: 2026}]} : {});
    const A = await L.submission(c, 'a', {remote: isOMP});
    L.fact('seed', {c, A});
    const S = await L.session(c.u.mg, c);
    const items = KINDS[app.name].map((kind) => ({kind, sub: A, n: 1}));
    const readAll = async (k) => {
        const m = await L.openMeta(S, A, `${k}-meta`); const o = {article: m.present ? m.value : 'no field'};
        for (const it of items) { const t = await L.openTab(S, it, `${k}-${it.kind}`); o[it.kind] = t.idTab === 'absent' ? {tabs: t.tabs} : {tabs: t.tabs, field: t.box ? t.value : 'no field', text: t.text}; await L.closeWindow(S); }
        if (isOJS) { const g = await L.openIssueGalleys(S, 1); const f = await L.openIgForm(S, 'IG', `${k}-issue-galley`); o.issueGalley = {field: f.box ? f.value : 'no field', columns: g.grid.map((x) => x.columns), rows: g.grid.map((x) => x.rows)}; await L.cancelIg(S); await L.closeWindow(S); }
        return o;
    };
    try {
        if (isOJS) await step('issue-galley', async () => { await L.openIssueGalleys(S, 1); await L.openIgForm(S); await L.fillIg(S, {label: 'IG', file: true}); return L.saveIg(S, 'ig-made'); }, S);
        await step('tick-all', () => L.saveSettings(S, ALL[app.name], 'ticked-all'), S);
        await step('values', async () => {
            const o = {article: await L.metaStep(S, A, 'val-article', 'pid-a1')};
            for (const it of items) o[it.kind] = await L.tabStep(S, it, `val-${it.kind}`, `pid-${it.kind}`);
            if (isOJS) { await L.openIssueGalleys(S, 1); await L.openIgForm(S, 'IG'); await L.fillIg(S, {pid: 'pid-ig'}); o.issueGalley = await L.saveIg(S, 'val-issue-galley'); }
            return o;
        }, S);
        await step('all', () => readAll('all'), S);
        if (isOMP) await step('remote-format', async () => { const t = await L.openTab(S, {kind: 'format', sub: A, label: 'Remote'}, 'remote-format'); await L.closeWindow(S); return t; }, S);
        await step('add-windows', async () => {
            const o = {}; const p = S.page;
            const look = async (k, press) => { await press(); await sleep(1500); await idle(p); const s = await S.snap(`add-${k}`); o[k] = {tabs: (await p.getByRole('dialog').last().getByRole('tab').allInnerTexts()).map((x) => x.trim()), mentions: (s.text.dialog || '').match(/Publisher ID|Identifiers/g)}; };
            if (isOMP) { await L.openPage(S, A, 'Chapters'); await look('chapter', () => S.frame.dialog().locator('a, button').filter({hasText: /^\s*Add Chapter\s*$/}).first().click()); await L.openPage(S, A, 'Publication Formats'); await look('format', () => S.frame.dialog().locator('a, button').filter({hasText: /^\s*Add publication format\s*$/}).first().click()); }
            else { await L.openPage(S, A, 'Galleys'); await look('galley', () => S.frame.dialog().locator('a, button').filter({hasText: /^\s*Add galley\s*$/i}).first().click()); }
            return o;
        }, S);
        await step('tick-none', () => L.saveSettings(S, [], 'ticked-none'), S);
        await step('none', () => readAll('none'), S);
        for (const v of ALL[app.name]) { await step(`tick-${v}`, () => L.saveSettings(S, [v]), S); await step(`only-${v}`, () => readAll(`only-${v}`), S); }
    } finally { L.fact('errors', {crashes: S.crashes, asked: S.asked}); await S.close(); }
};

// ================================================================================================== meta (Rule 3)
parts.meta = async (app, L) => {
    const {step, isOPS} = L;
    const c = await L.context('m', {enablePublisherId: ['publication'], roles: {author: {permitMetadataEdit: true}}}), c0 = await L.context('n', {enablePublisherId: ['publication'], roles: {author: {permitMetadataEdit: false}}});
    const A = await L.submission(c, 'a'), B = await L.submission(c, 'b'), N = await L.submission(c0, 'n');
    // the Author may edit in c ("Permit submission metadata edit." ticked) and not in c0
    L.fact('seed', {c, A, B, c0, N});
    const S = await L.session(c.u.mg, c);
    const db = () => L.sql(`select publication_id, setting_value from publication_settings where setting_name = 'pub-id::publisher-id' and publication_id in (${A.pub}, ${B.pub}) order by 1`);
    try {
        await step('a-pid', () => L.metaStep(S, A, 'a-pid', 'pid-a1'), S);
        await S.loc('Metadata page: "Publisher ID"', L.metaBox(S));
        for (const [k, v] of [['dup', 'pid-a1'], ['digits', '12345'], ['slash', 'a/b'], ['zero', '0'], ['dash', '12-34'], ['long', `pid ${'x'.repeat(300)} é "q" <b>`], ['spaces', '   '], ['empty', '']]) await step(`b-${k}`, async () => ({...(await L.metaStep(S, B, `b-${k}`, v)), db: db()}), S);
        await step('help', async () => { await L.openMeta(S, A); const f = S.frame.primaryColumn().locator('.pkpFormField').filter({hasText: 'Publisher ID'}).last(); const o = {field: flat(await f.innerText(), 500)}; const b = f.getByRole('button').first(); if (await b.count()) { await b.hover(); await sleep(700); o.tooltip = flat(await S.page.locator('[role="tooltip"], .v-popper__popper, .tooltip').last().innerText().catch(() => null), 400); } await S.snap('help'); return o; }, S);
        await step('left-unsaved', async () => {
            const o = {}; await L.openMeta(S, A); await L.metaBox(S).fill('pid-unsaved'); await L.metaBox(S).blur();
            await S.frame.selectPage('References'); await idle(S.page); await S.snap('left-other-page'); await S.frame.selectPage('Metadata'); await idle(S.page); await sleep(500); o.backOnPage = await L.metaBox(S).inputValue();
            await L.metaBox(S).fill('pid-unsaved'); await L.metaBox(S).blur(); o.reopened = (await L.openMeta(S, A)).value; return o;
        }, S);
        for (const [k, cc, X] of [['author', c, A], ['author-not-permitted', c0, N]]) await step(k, async () => {
            const Au = await L.session(cc.u.au, cc);
            try { const before = await L.openMeta(Au, X, `${k}-open`, {author: true}); const o = {before}; if (before.present && before.saveEnabled) { o.save = await L.saveMeta(Au, 'pid-au1', `${k}-saved`); o.reopened = (await L.openMeta(Au, X, `${k}-reopened`, {author: true})).value; } return {...o, crashes: Au.crashes}; } finally { await Au.close(); }
        });
    } finally { L.fact('errors', {crashes: S.crashes, asked: S.asked}); await S.close(); }
};

// ================================================================================================== tab (Rules 4 to 6)
parts.tab = async (app, L) => {
    const {step, isOJS, isOMP} = L;
    const on = {enablePublisherId: ALL[app.name], ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026}, {volume: 1, number: 2, year: 2026}]} : {})};
    const c = await L.context('t', on);
    const two = {galleys: ['PDF', 'HTML'], chapters: ['Chapter One', 'Chapter Two'], formats: ['PDF', 'EPUB']};
    const A = await L.submission(c, 'a', two), B = await L.submission(c, 'b');
    const o2 = await L.context('o', on); const O = await L.submission(o2, 'o');
    L.fact('seed', {c, A, B, other: o2, O});
    const S = await L.session(c.u.mg, c);
    const second = {galley: 'HTML', chapter: 'Chapter Two', format: 'EPUB', file: 'EPUB'};
    const pids = {};
    try {
        await step('article', () => L.metaStep(S, A, 'article', 'pid-article'), S);
        for (const kind of KINDS[app.name]) {
            const w = {galley: 'pid-g', issue: 'pid-i', chapter: 'pid-c', format: 'pid-f', file: 'pid-s'}[kind]; pids[kind] = `${w}1`;
            const a = {kind, sub: A, n: 1}, a2 = kind === 'issue' ? null : {kind, sub: A, label: second[kind]}, b = kind === 'issue' ? {kind, n: 2} : {kind, sub: B};
            const run = (k, item, v, sess = S) => step(`${kind}-${k}`, () => L.tabStep(sess, item, `${kind}-${k}`, v), sess);
            await run('pid', a, `${w}1`);
            await S.loc(`${kind} window, "Identifiers": "Publisher ID"`, L.idBox(S));
            await run('b-pid', b, `${w}2`);
            await run('digits', a, '12345'); await run('zero', a, '0'); await run('slash', a, 'a/b');
            await run('dash', a, '12-34'); await run('dash-back', a, `${w}1`);
            await run('dup', a, `${w}2`); if (a2) await run('dup-same-article', a2, `${w}1`);
            await run('article-value', b, 'pid-article');
            if (kind !== KINDS[app.name][0]) await run('other-kind-value', a, pids[KINDS[app.name][0]]).then(() => run('back', a, `${w}1`));
            await run('case', b, `${w.toUpperCase()}1`);
            await run('spaces', a, '   '); await run('spaces-around', a, ' 12345 ');  await run('back2', a, `${w}1`);
            await run('empty', a, ''); await run('left-behind-blocks', b, `${w}1`);
            await step(`${kind}-refused-then-good`, async () => {
                await L.openTab(S, a); const o = {};
                if (await L.idBox(S).count()) { await L.idBox(S).fill('777'); await L.idBox(S).blur(); }
                o.refused = await L.pressSave(S, `${kind}-rtg-refused`);
                if (o.refused.windowClosed) return o;
                if (!(await L.idBox(S).count())) { o.boxGone = true; o.controls = (await L.readTab(S)).controls; o.saveAgain = await L.pressSave(S, `${kind}-rtg-save-again`); if (!o.saveAgain.windowClosed) await L.closeWindow(S); }
                else { await L.idBox(S).fill(`${w}3`); await L.idBox(S).blur(); o.good = await L.pressSave(S, `${kind}-rtg-good`); if (!o.good.windowClosed) await L.closeWindow(S); }
                o.reopened = await L.openTab(S, a); await L.closeWindow(S); return o;
            }, S);
        }
        await step('other-context', async () => {
            const S2 = await L.session(o2.u.mg, o2); const o = {};
            try { for (const kind of KINDS[app.name]) o[kind] = await L.tabStep(S2, {kind, sub: O, n: 1}, `other-context-${kind}`, {galley: 'pid-g2', issue: 'pid-i2', chapter: 'pid-c2', format: 'pid-f2', file: 'pid-s2'}[kind]); } finally { await S2.close(); }
            return o;
        });
        if (isOJS) await step('issue-db', async () => ({rows: L.sql(`select issue_id, setting_name, setting_value from issue_settings where issue_id in (${c.issues.map((i) => i.id).join(',')}) order by 1, 2`)}));
        if (isOMP) await step('file-db', async () => ({rows: L.sql(`select s.submission_file_id, s.setting_name, s.setting_value from submission_file_settings s join submission_files f on f.submission_file_id = s.submission_file_id where f.submission_id in (${A.id}, ${B.id}) order by 1, 2`)}));
    } finally { L.fact('errors', {crashes: S.crashes, asked: S.asked}); await S.close(); }
};

// ================================================================================================== close (A17)
parts.close = async (app, L) => {
    const {step, isOJS, isOMP, isOPS} = L;
    const c = await L.context('c', {enablePublisherId: ALL[app.name], ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026}], plugins: L.urnOn()} : {})});
    const A = await L.submission(c, 'a');
    L.fact('seed', {c, A});
    const S = await L.session(c.u.mg, c); const p = S.page;
    const only = process.env.KIND ? process.env.KIND.split(',') : null;
    try {
        if (isOMP) await step('urn-setup', () => L.urnOnScreen(S, 'customId'), S);
        for (const kind of KINDS[app.name].filter((k) => !only || only.includes(k))) {
            const it = {kind, sub: A, n: 1};
            const first = kind === 'issue' ? 'Issue Data' : FIRST_TAB[kind];
            const reopened = async () => { const t = await L.openTab(S, it); await L.closeWindow(S); return {pid: t.value, suffix: t.suffix}; };
            const typed = async (box, v, blur) => { await box.click(); await box.fill(''); await box.pressSequentially(v, {delay: 15}); if (blur) { await L.idForm(S).locator('label, .label').first().click().catch(() => {}); await box.evaluate((e) => e.blur()); } };
            const pressClose = async (k) => { const n = S.asked.length; await L.win(S).getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900); await idle(p); const s = await S.snap(`${kind}-${k}`); return {asked: S.asked.slice(n).map((x) => `${x.type}: ${x.message} → ${x.answered}`), windowClosed: !(await L.windowOpen(S)), notices: s.notices}; };
            const leaveAsks = async (how) => { const n = S.asked.length; await sleep(2000); if (how === 'reload') await p.reload(); else await p.goto(L.url(c, '/dashboard/editorial')); await idle(p); return S.asked.slice(n).map((x) => `${x.type}`); };
            const boxes = [['pid', L.idBox], ...(isOPS ? [] : [['suffix', L.sfxBox]])];
            for (const [bn, box] of boxes) for (const blur of [true, false]) await step(`${kind}-${bn}-${blur ? 'left' : 'caret'}-close`, async () => {
                S.answer = 'accept'; await L.openTab(S, it); await typed(box(S), `unsaved-${bn}`, blur);
                const o = await pressClose(`${bn}-${blur ? 'left' : 'caret'}-close`); o.leaveAfter = await leaveAsks(blur ? 'goto' : 'reload'); o.reopened = await reopened(); return o;
            }, S);
            await step(`${kind}-close-kept`, async () => { S.answer = 'dismiss'; await L.openTab(S, it); await typed(L.idBox(S), 'unsaved-k', true); const o = await pressClose('close-kept'); o.boxAfter = await L.idBox(S).inputValue({timeout: 2000}).catch(() => null); S.answer = 'accept'; await L.closeWindow(S); return o; }, S);
            for (const [bn, box] of boxes) await step(`${kind}-${bn}-tab-switch`, async () => {
                S.answer = 'dismiss'; await L.openTab(S, it); await typed(box(S), `unsaved-${bn}`, true); const o = {}; let n = S.asked.length;
                await L.pressTab(S, first); await sleep(900); await idle(p); await S.snap(`${kind}-${bn}-tab-kept`);
                const sel = async () => flat(await L.win(S).locator('[role="tab"][aria-selected="true"]').innerText().catch(() => null));
                o.dismissed = {asked: S.asked.slice(n).map((x) => x.message), selected: await sel(), box: await box(S).inputValue({timeout: 2000}).catch(() => null)};
                S.answer = 'accept'; n = S.asked.length;
                if ((await sel()) !== first) { await L.pressTab(S, first); await sleep(900); await idle(p); }
                o.accepted = {asked: S.asked.slice(n).map((x) => x.message), selected: await sel()}; await S.snap(`${kind}-${bn}-tab-left`);
                await L.pressTab(S, 'Identifiers'); await sleep(900); await idle(p); o.backOnTab = await box(S).inputValue({timeout: 5000}).catch(() => null); await L.closeWindow(S); return o;
            }, S);
            // control: the first tab's own box changed, "Close"
            await step(`${kind}-first-tab-close`, async () => {
                S.answer = 'dismiss'; await L.openWindow(S, it); if (kind === 'issue') { await L.pressTab(S, first); await sleep(900); await idle(p); }
                const b = L.win(S).locator({galley: 'input[name="label"]', chapter: 'input[name="title[en]"]', format: 'input[name="name[en]"]', file: 'input[name="name[en]"]', issue: 'input[name="volume"]'}[kind]).first();
                const v = await b.inputValue(); await b.fill(`${v}9`); await b.blur(); const o = {dismissed: await pressClose('first-tab-close-kept'), value: await b.inputValue({timeout: 2000}).catch(() => null)};
                S.answer = 'accept'; if (await L.windowOpen(S)) o.accepted = await pressClose('first-tab-close'); o.leaveAfter = await leaveAsks('goto'); return o;
            }, S);
            await step(`${kind}-cancel`, async () => {
                const x = await L.openTab(S, it); const link = L.idForm(S).locator('a:visible, button:visible').filter({hasText: /^\s*Cancel\s*$/}).first(); const o = {controls: x.controls};
                if (await link.count()) { await typed(L.idBox(S), 'unsaved-c', true); const n = S.asked.length; await link.click(); await sleep(900); await idle(p); await S.snap(`${kind}-cancel`); o.asked = S.asked.slice(n).map((y) => y.message); o.windowClosed = !(await L.windowOpen(S)); o.leaveAfter = await leaveAsks('goto'); o.reopened = await reopened(); } return o;
            }, S);
            await step(`${kind}-escape`, async () => { const o = {}; for (const blur of [true, false]) { await L.openTab(S, it); await typed(L.idBox(S), 'unsaved-e', blur); const n = S.asked.length; await p.keyboard.press('Escape'); await sleep(900); await idle(p); await S.snap(`${kind}-escape-${blur}`); o[blur ? 'left' : 'caret'] = {asked: S.asked.slice(n).map((y) => y.message), windowClosed: !(await L.windowOpen(S))}; await L.closeWindow(S); } o.reopened = await reopened(); return o; }, S);
            await step(`${kind}-enter`, async () => { await L.openTab(S, it); await typed(L.idBox(S), 'pid-enter', false); await p.keyboard.press('Enter'); await sleep(1500); await idle(p); await S.snap(`${kind}-enter`); const o = {windowClosed: !(await L.windowOpen(S))}; await L.closeWindow(S); o.reopened = await reopened(); return o; }, S);
            // a slow connection: "Identifiers" pressed while the first tab's own content is still on its way (note f-a17)
            await step(`${kind}-slow-first-tab`, async () => {
                const re = /edit-galley-tab|edit-chapter-tab|edit-format-tab|edit-metadata-tab|issue-toc/;
                await p.route(re, async (r) => { await sleep(4000); await r.continue().catch(() => {}); });
                try { await L.openWindow(S, it, {fast: true}); await L.pressTab(S, 'Identifiers'); await expect(L.idForm(S)).toBeVisible({timeout: T}); await sleep(5000); await typed(L.idBox(S), 'unsaved-s', true); const o = await pressClose('slow-first-tab'); return o; } finally { await p.unroute(re); }
            }, S);
        }
    } finally { L.fact('errors', {crashes: S.crashes}); await S.close(); }
};

// ================================================================================================== igalley (OJS1)
parts.igalley = async (app, L) => {
    const {step, isOJS} = L; if (!isOJS) return;
    const c = await L.context('i', {enablePublisherId: ALL.ojs, issues: [{volume: 1, number: 1, year: 2026}, {volume: 1, number: 2, year: 2026}]});
    L.fact('seed', {c}); const S = await L.session(c.u.mg, c);
    const grid = async (n, k) => { await L.closeWindow(S); return (await L.openIssueGalleys(S, n, k)).grid; };
    const make1 = (k, n, v) => step(k, async () => { await L.openIssueGalleys(S, n); const form = await L.openIgForm(S, null, `${k}-form`); await L.fillIg(S, v); const save = await L.saveIg(S, `${k}-save`); const o = {form, save}; if (save.formOpen) { const m = S.asked.length; o.cancelled = await L.cancelIg(S); o.askedOnCancel = S.asked.slice(m).map((x) => x.message); const again = await L.openIgForm(S, null, `${k}-form-again`); o.formAgain = again.text; await L.cancelIg(S); } o.grid = await grid(n, `${k}-grid`); await L.closeWindow(S); return o; }, S);
    const edit = (k, n, row, pid) => step(k, async () => { await L.openIssueGalleys(S, n); const form = await L.openIgForm(S, row, `${k}-form`); await L.fillIg(S, {pid}); const save = await L.saveIg(S, `${k}-save`); if (save.formOpen) await L.cancelIg(S); const g = await grid(n, `${k}-grid`); const re = await L.openIgForm(S, row); await L.cancelIg(S); await L.closeWindow(S); return {before: form.value, typed: pid, save, grid: g, reopened: re.value}; }, S);
    try {
        await make1('new-pid', 1, {label: 'PDF', pid: 'ig-1', file: true});
        await make1('new-digits', 1, {label: 'PDF', pid: '12345', file: true});
        await make1('new-slash', 1, {label: 'PDF', pid: 'a/b', file: true});
        await make1('new-zero', 1, {label: 'ZERO', pid: '0', file: true});
        await make1('new-pid-nofile', 1, {label: 'PDF', pid: 'ig-1'});
        await make1('plain-1', 1, {label: 'ONE', file: true}); await make1('plain-2', 1, {label: 'TWO', file: true}); await make1('plain-3', 2, {label: 'THREE', file: true});
        await edit('edit-pid', 1, 'ONE', 'ig-1'); await edit('edit-digits', 1, 'ONE', '12345'); await edit('edit-zero', 1, 'ONE', '0'); await edit('edit-back', 1, 'ONE', 'ig-1');
        await edit('dup-same-issue', 1, 'TWO', 'ig-1'); await edit('dup-other-issue', 2, 'THREE', 'ig-1'); await edit('slash', 1, 'TWO', 'a/b'); await edit('empty', 1, 'TWO', ''); await edit('dash', 1, 'TWO', '12-34');
        await step('refused-then-close', async () => { await L.openIssueGalleys(S, 1); await L.openIgForm(S, 'TWO'); await L.fillIg(S, {pid: '999'}); const save = await L.saveIg(S, 'rtc'); await L.fillIg(S, {pid: 'ig-9'}); const again = await L.saveIg(S, 'rtc-good'); if (again.formOpen) await L.cancelIg(S); return {save, again, grid: await grid(1)}; }, S);
        await step('left-unsaved', async () => { const o = {}; S.answer = 'accept'; for (const how of ['Cancel', 'Close']) { await L.openIssueGalleys(S, 1); await L.openIgForm(S, 'ONE'); await L.fillIg(S, {pid: `ig-un-${how}`}); const n = S.asked.length; if (how === 'Cancel') await L.cancelIg(S); else { await S.page.getByRole('dialog').filter({has: L.igForm(S)}).last().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900); } o[how] = {asked: S.asked.slice(n).map((x) => x.message), formOpen: (await L.igForm(S).count()) > 0 && (await L.igForm(S).isVisible())}; o[how].grid = await grid(1); } return o; }, S);
        await step('boxes-off', async () => { const save = await L.saveSettings(S, []); const o = {save, grid: (await L.openIssueGalleys(S, 1, 'off-grid')).grid}; o.form = await L.openIgForm(S, 'ONE', 'off-form'); await L.cancelIg(S); return o; }, S);
    } finally { L.fact('errors', {crashes: S.crashes, asked: S.asked}); await S.close(); }
};

// ================================================================================================== urn (the tab's "Save")
parts.urn = async (app, L) => {
    const {step, isOJS, isOMP, isOPS} = L; if (isOPS) return;
    const c = await L.context('u', {enablePublisherId: ALL[app.name], ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026}], plugins: L.urnOn()} : {})});
    const A = await L.submission(c, 'a'); L.fact('seed', {c, A}); const S = await L.session(c.u.mg, c);
    try {
        if (isOMP) await step('urn-setup', () => L.urnOnScreen(S, 'customId'), S);
        for (const kind of KINDS[app.name]) {
            const it = {kind, sub: A, n: 1};
            await step(`${kind}-first`, () => L.tabStep(S, it, `${kind}-first`, `pid-${kind}`, {suffix: `s-${kind}`}), S);
            await step(`${kind}-preview`, async () => { const t = await L.openTab(S, it, `${kind}-preview`); await L.closeWindow(S); return t; }, S);
            await step(`${kind}-second`, () => L.tabStep(S, it, `${kind}-second`, null, {}), S);
            await step(`${kind}-assigned`, async () => { const t = await L.openTab(S, it, `${kind}-assigned`); await L.closeWindow(S); return t; }, S);
        }
    } finally { L.fact('errors', {crashes: S.crashes, asked: S.asked}); await S.close(); }
};

// ================================================================================================== both (Rule 4, OMP5)
parts.both = async (app, L) => {
    const {step, isOJS, isOMP, isOPS} = L; if (isOPS) return;
    const c = await L.context('b', {enablePublisherId: ALL[app.name], ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026}], plugins: L.urnOn()} : {})});
    const A = await L.submission(c, 'a'); L.fact('seed', {c, A}); const S = await L.session(c.u.mg, c);
    const look = async (it, name) => { const t = await L.openTab(S, it, name); await L.closeWindow(S); return {pid: t.value, suffix: t.suffix, text: t.text}; };
    try {
        if (isOMP) await step('urn-setup', () => L.urnOnScreen(S, 'customId'), S);
        for (const kind of KINDS[app.name]) {
            const it = {kind, sub: A, n: 1};
            await step(`${kind}-refused`, async () => { const r = await L.tabStep(S, it, `${kind}-refused`, '12345', {suffix: `b-${kind}`}); return {...r, suffixReopened: (await look(it, `${kind}-refused-look`)).suffix}; }, S);
            await step(`${kind}-refused-save-again`, async () => {
                await L.openTab(S, it, null); await L.idBox(S).fill('12345'); await L.sfxBox(S).fill(`c-${kind}`); const first = await L.pressSave(S, `${kind}-again-first`);
                if (first.after && first.after.box) { await L.idBox(S).fill(`pid-${kind}`); await L.idBox(S).blur(); }
                const second = first.windowClosed ? null : await L.pressSave(S, `${kind}-again-second`); await L.closeWindow(S);
                return {first, second, reopened: await look(it, `${kind}-again-look`)};
            }, S);
        }
    } finally { L.fact('errors', {crashes: S.crashes, asked: S.asked}); await S.close(); }
};

// ================================================================================================== version (Rule 19, A5)
parts.version = async (app, L) => {
    const {step, isOJS, isOMP, isOPS} = L;
    const c = await L.context('v', {enablePublisherId: ALL[app.name], ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}], plugins: L.urnOn()} : {})});
    const V = await L.submission(c, 'v', {galleys: ['PDF', 'HTML'], chapters: ['Chapter One', 'Chapter Two'], formats: ['PDF', 'EPUB']});
    L.fact('seed', {c, V}); const S = await L.session(c.u.mg, c); const p = S.page;
    const kinds = KINDS[app.name].filter((k) => k !== 'issue');
    const second = {galley: 'HTML', chapter: 'Chapter Two', format: 'EPUB', file: 'EPUB'};
    const idsPage = async (version, name) => { await L.openPage(S, V, 'Identifiers', {version}); await sleep(800); const b = S.frame.primaryColumn().locator('input[type="text"]').first(); await expect(b).toBeVisible({timeout: T}); const v = await b.inputValue(); await S.snap(name); return {value: v, b}; };
    try {
        if (isOMP) await step('urn-setup', () => L.urnOnScreen(S, 'customId'), S);
        await step('source-article', () => L.metaStep(S, V, 'source-article', 'pid-v1'), S);
        if (!isOPS) await step('source-urn', async () => { const x = await idsPage(null, 'source-ids'); await x.b.fill('urn:nbn:de:0000-e2e1'); await x.b.blur(); await S.frame.dialog().getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2500); await idle(p); await S.snap('source-ids-saved'); return {before: x.value, reopened: (await idsPage(null, 'source-ids-reopened')).value}; }, S);
        for (const k of kinds) await step(`source-${k}`, async () => {
            const it = {kind: k, sub: V}, o = {};
            // the first item: ID and an assigned URN; the second: ID and a suffix saved, its URN not assigned
            o.first = await L.tabStep(S, it, `source-${k}`, `pid-${k}1`, isOPS ? {} : {suffix: `${k}one`});
            if (!isOPS) o.assigned = await L.tabStep(S, it, `source-${k}-assigned`, null, {});
            o.second = await L.tabStep(S, {...it, label: second[k]}, `source-${k}-two`, `pid-${k}2`, isOPS ? {} : {suffix: `${k}two`}); return o;
        }, S);
        await step('publish', () => L.publish(S, V), S);
        await step('new-version', async () => { await L.newVersion(S, V); return {versions: L.sql(`select publication_id, version, status from publications where submission_id = ${V.id} order by 1`)}; }, S);
        await step('copy-article', () => L.openMeta(S, V, 'copy-article', {version: 2}), S);
        if (!isOPS) await step('copy-urn', async () => ({value: (await idsPage(2, 'copy-ids')).value}), S);
        for (const k of kinds) {
            const it = {kind: k, sub: V, version: 2}, two = {...it, label: second[k]};
            await step(`copy-${k}-same`, () => L.tabStep(S, it, `copy-${k}-same`, null, {}), S);
            if (k === 'file') continue;
            await step(`copy-${k}-empty`, () => L.tabStep(S, it, `copy-${k}-empty`, '', {}), S);
            await step(`copy-${k}-two-assign`, () => L.tabStep(S, two, `copy-${k}-two-assign`, null, {}), S);
            await step(`copy-${k}-two-emptied-assign`, () => L.tabStep(S, two, `copy-${k}-two-emptied-assign`, '', {}), S);
            await step(`source-${k}-same`, () => L.tabStep(S, {...it, version: 1}, `source-${k}-same`, null, {}), S);
            await step(`copy-${k}-changed`, () => L.tabStep(S, it, `copy-${k}-changed`, `pid-${k}9`, {}), S);
            await step(`copy-${k}-two-changed`, () => L.tabStep(S, two, `copy-${k}-two-changed`, `pid-${k}8`, {}), S);
            await step(`source-${k}-after`, async () => { const t = await L.openTab(S, {...it, version: 1}, `source-${k}-after`); await L.closeWindow(S); return t; }, S);
        }
        await step('copy-article-changed', async () => ({v2: await L.metaStep(S, V, 'copy-article-changed', 'pid-v2', {version: 2}), v1: (await L.openMeta(S, V, 'source-article-after', {version: 1})).value}), S);
    } finally { L.fact('errors', {crashes: S.crashes, asked: S.asked}); await S.close(); }
};

// ================================================================================================== left (A2, OJS3)
parts.left = async (app, L) => {
    const {step, isOJS, isOMP, isOPS} = L;
    const {NativeXmlPage, downloadFrom} = L.page_('shared/playwright/pages/ImportExportPages.js');
    const doiPatterns = {doiPublicationSuffixPattern: 'p.%x', doiRepresentationSuffixPattern: 'r.%x', ...(isOMP ? {doiChapterSuffixPattern: 'c.%x'} : {})};
    const c = await L.context('l', {enablePublisherId: ALL[app.name], enableDois: true, doiPrefix: '10.1234', doiCreationTime: 'publication', doiSuffixType: 'customPattern', enabledDoiTypes: isOMP ? ['publication', 'chapter', 'representation'] : ['publication', 'representation'], ...doiPatterns,
        ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}, {volume: 1, number: 2, year: 2026}]} : {})});
    const A = await L.submission(c, 'a'); L.fact('seed', {c, A}); const S = await L.session(c.u.mg, c); const p = S.page;
    const kinds = KINDS[app.name].filter((k) => k !== 'issue' && k !== 'file');
    const labels = {ojs: {exportTab: 'Export Articles', exportButton: 'Export Articles', importResults: 'Import Results'}, omp: {exportTab: 'Export', exportButton: 'Export Submissions', importResults: 'Results'}, ops: {exportTab: 'Export Preprints', exportButton: 'Export Preprints', importResults: 'Results'}}[app.name];
    try {
        await step('article', () => L.metaStep(S, A, 'article', 'pid-a1'), S);
        for (const k of kinds) { await step(`${k}-pid`, () => L.tabStep(S, {kind: k, sub: A}, `${k}-pid`, `left-${k}`), S); await step(`${k}-emptied`, () => L.tabStep(S, {kind: k, sub: A}, `${k}-emptied`, ''), S); }
        await step('export', async () => { const xml = await new NativeXmlPage(p, c.path, labels).exportXml(A.title); await S.snap('export'); return {publicIds: xml.match(/<id type="public"[^>]*>[^<]*<\/id>/g), length: xml.length}; }, S);
        if (!isOPS) { await step('urn-pattern-setup', () => L.urnOnScreen(S, 'pattern', 'x.%x'), S); for (const k of kinds) await step(`${k}-urn-preview`, async () => { const t = await L.openTab(S, {kind: k, sub: A}, `${k}-urn-preview`); await L.closeWindow(S); return {text: t.text}; }, S); }
        await step('publish', () => L.publish(S, A), S);
        await step('dois', async () => { await p.goto(L.url(c, '/dois')); await idle(p); await sleep(1500); const s = await S.snap('dois'); return {text: flat(s.text.main, 600), stored: L.sql(`select doi from dois where context_id = ${c.id} order by doi`)}; }, S);
        if (isOJS) await step('issue-import', async () => {
            const o = {}; const n = new NativeXmlPage(p, c.path, labels); await n.goto(); await n.openTab('Export Issues'); await idle(p); await sleep(800); await S.snap('export-issues');
            const panel = n.visiblePanel(); const row = panel.locator('tr').filter({hasText: /No\. 2/}).first(); await row.locator('input[type="checkbox"]').first().check();
            await panel.locator('button, input[type="submit"], a').filter({hasText: /^\s*Export Issues\s*$/}).first().click(); await sleep(3000); await idle(p); await S.snap('export-issues-results');
            const xml = (await downloadFrom(p, () => n.visiblePanel().getByRole('button', {name: 'Download Exported File', exact: true}).click())).text;
            o.ids = xml.match(/<id [^>]*>[^<]*<\/id>/g); o.head = flat(xml, 500);
            // the same issue as No. 7, with a publisher ID as the format writes one
            const changed = xml.replace(/(<id type="internal"[^>]*>[^<]*<\/id>)/, '$1<id type="public" advice="update">pid-imported</id>').replace(/<number>2<\/number>/, '<number>7</number>');
            o.changed = changed.includes('pid-imported') && changed.includes('<number>7</number>');
            await n.goto(); await n.upload({name: 'issue.xml', mimeType: 'text/xml', buffer: Buffer.from(changed)});
            const res = await n.pressToResults(n.importForm().getByRole('button', {name: 'Import', exact: true}), labels.importResults, /\/import\?/); await S.snap('import-results'); o.results = flat(await res.innerText(), 500);
            o.stored = L.sql(`select i.issue_id, i.number, s.setting_name, s.setting_value from issues i left join issue_settings s on s.issue_id = i.issue_id where i.journal_id = ${c.id} order by 1, 3`);
            const t = await L.openTab(S, {kind: 'issue', n: 7}, 'imported-issue-tab'); await L.closeWindow(S); o.tab = {value: t.value, box: t.box, tabs: t.tabs}; return o;
        }, S);
    } finally { L.fact('errors', {crashes: S.crashes, asked: S.asked}); await S.close(); }
};

// ================================================================================================== roles
parts.roles = async (app, L) => {
    const {step, isOJS, isOPS} = L;
    const keys = isOPS ? ['mg', 'se', 'au'] : ['mg', 'ed', 'pe', 'se', 'le', 'au'];
    const c = await L.context('r', {enablePublisherId: ALL[app.name], ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026}]} : {})}, keys);
    const A = await L.submission(c, 'a', {participants: isOPS ? ['se'] : ['se', 'le']}); L.fact('seed', {c, A});
    for (const k of [...keys, 'admin']) {
        const S = await L.session(k === 'admin' ? 'admin' : c.u[k], c); const author = k === 'au';
        try {
            await step(`${k}-meta`, () => L.openMeta(S, A, `${k}-meta`, {author}), S);
            for (const kind of KINDS[app.name]) {
                if (kind === 'issue' && ['se', 'le', 'au'].includes(k)) continue;
                await step(`${k}-${kind}`, async () => { const it = {kind, sub: A, n: 1, author}; const w = await L.openTab(S, it, `${k}-${kind}-look`); await L.closeWindow(S); if (w.idTab === 'absent') return w; if (!w.editable) return {readOnly: true, ...w}; return {rowMenu: w.rowMenu, saved: await L.tabStep(S, it, `${k}-${kind}-save`, `pid-${k}`), refused: await L.tabStep(S, it, `${k}-${kind}-digits`, '4711'), emptied: await L.tabStep(S, it, `${k}-${kind}-empty`, '')}; }, S);
            }
        } finally { L.fact(`${k}-errors`, {crashes: S.crashes, asked: S.asked}); await S.close(); }
    }
};

forEachApp(async (app) => {
    if (!parts[PART]) throw new Error(`PART is one of: ${Object.keys(parts).join(', ')}`);
    appName = app.name; await take();
    try {
        const L = make(app, PART, K);
        if (STEPS) { const st = L.step; L.step = (k, fn, S) => (STEPS.some((x) => k.startsWith(x)) || /setup/.test(k) ? st(k, fn, S) : Promise.resolve(null)); }
        await parts[PART](app, L);
        console.log(`[${app.name} ${PART}] done; FAILED:`, Object.entries(L.facts).filter(([, v]) => v && v.FAILED).map(([k, v]) => `${k}: ${v.FAILED.slice(0, 160)}`));
    } finally { await give(); }
});
