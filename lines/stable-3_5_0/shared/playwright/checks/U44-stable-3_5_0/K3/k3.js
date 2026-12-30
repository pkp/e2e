// U44 claim check K3 on stable-3_5_0: the "URN" area of a galley's, issue's, chapter's, publication format's and file's
// "Identifiers" tab (lines/stable-3_5_0/docs/specs/U44-identifiers.md: Rules 12, 12a, 13, 14; register A7, A13, A14, A15,
// A16, OMP6).
//
// Run (one PART per call; every part seeds its own scratch contexts, so parts run side by side; twice, s1 and s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U44-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=def \
//     node bin/probe.js <ojs|omp|ops> lines/stable-3_5_0/shared/playwright/checks/U44-stable-3_5_0/K3/k3.js
// The script takes the app's shared lock itself (bin/app-lock.sh) and gives it up between screens every HOLD seconds, so
// it is not run under a bin/app-lock.sh of the caller. STEPS=a,b narrows a part to the steps named (its seed and its
// "…-setup" steps always run). Helpers: ../K1/lib.js (K1's openers and savers; no run of its own).
// Output: facts-<part>-<run>-<app>.json and one <part>-<step>… snapshot per screen in
// .reports/<PROBE_FEATURE>/<PROBE_AGENT>/. No assertions: the reader judges.
//
//   def    OJS OMP  default patterns: a piece missing, the preview, the box unticked, a Publisher ID saved with the box as it
//                   arrives; the "Publish Issue" window's box (A7); Rule 13: a stored and an unstored URN after the item's
//                   data, the prefix, "Check Number" and the suffix choice change; OMP6's default half
//   own    OJS OMP  own patterns with a piece missing, one by one filled in; an issue with no volume; OMP6's "%f"
//   cus    OJS OMP  individual suffix with "Check Number": the empty box, "NaN" (A13), "a~b" and other characters (A15), "0",
//                   the suffix changed, emptied or "0" with the box ticked and unticked; the article's page; "Check Number" off
//   dup    OJS OMP  Rule 12a within a kind: published and unpublished, same submission, letter case, another journal, the
//                   suffix saved and not assigned
//   cross  OJS OMP  Rule 12a across kinds (A16), then published: the reader's pages, the meta tags, the OAI records
//   clear  OJS OMP  Rule 14 on every kind (A14), under default patterns and under individual suffixes
//   sub    OJS      A14's issue tab in a journal that requires subscriptions, an open one as the control
//   roles  OJS OMP  the tab's "Save" and "Clear" per permission level
//   doi    OMP      OMP6's DOI half: file DOIs from a custom pattern with "%f", and under "Default"
//   lang   OJS      A7's box in Turkish, Azerbaijani, Georgian, German (a server of its own: the languages are installed there)
//   ops    OPS      the control: no "URN" area
const {spawn} = require('child_process');
const path = require('path');
const kit = require('../../../probe');
const {forEachApp, screen, idle, tag, sql, ownServer, launch, signIn, record, shot} = kit;
const HOLD = 150;
let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: path.resolve(__dirname, '../../../../../../..'), stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const K = {...kit, screen: async (...a) => { const s = await screen(...a); if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } return s; }};
const {make, KINDS, ALL, PREFIX, sleep, flat, T} = require('../K1/lib.js');
const {expect} = require('@playwright/test');
const PART = process.env.PART || '';
const STEPS = process.env.STEPS ? process.env.STEPS.split(',') : null;
const QUESTION = 'Are you sure you wish to delete the existing URN?';
const parts = {};

/** What K3 adds to K1's helpers. */
function extend(app, L) {
    const {isOJS, isOMP, isOPS} = L;
    const shared = (f) => L.page_(`shared/playwright/pages/${f}`), own = (f) => L.page_(`apps/${app.name}/playwright/pages/${f}`);
    const {UrnPluginSettings, IssuesPage} = shared('IdentifiersPages.js');
    const KIND_LABEL = isOJS ? ['Issues', 'Articles', 'Galleys'] : ['Monographs', 'Chapters', 'Publication Formats', 'Files'];
    const roleKeys = {mg: 'manager', ed: 'editor', pe: 'productionEditor', se: 'sectionEditor', le: 'layoutEditor', au: 'author'};
    const plugin = (o = {}) => ({urnpubidplugin: {enabled: true, settings: {enableIssueURN: true, enablePublicationURN: true, enableRepresentationURN: true, urnPrefix: PREFIX, urnSuffix: 'default', urnCheckNo: false, urnNamespace: 'urn:nbn:de', urnResolver: 'https://nbn-resolving.de/', ...o}}});
    const X = {
        items: (sub, n, label) => KINDS[app.name].map((kind) => ({kind, sub, n, label: label && label[kind]})),
        plugin,
        async context(suffix, spec = {}, roles = ['mg', 'au']) {
            const t = tag(`u44k3${suffix}`); const {ctx, ...rest} = spec;
            const r = await app.api.createContext({tag: t, context: {name: `U44 K3 ${t}`, acronym: isOMP ? 'PKP' : 'JPK', contactName: 'K3 Contact', contactEmail: `${t}c@mail.test`, ...ctx},
                users: roles.map((k) => ({username: `${t}${k}`, roles: [roleKeys[k]], givenName: 'Kim', familyName: k.toUpperCase(), email: `${t}${k}@mail.test`})),
                ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), ...rest});
            return {t, path: r.path || t, id: r.contextId, issues: r.issues || [], u: Object.fromEntries(roles.map((k) => [k, `${t}${k}`]))};
        },
        /** The plugin set on its own window: {choice, patterns: {inputName: text}, check, prefix, kinds}. */
        async setUrn(S, {choice, patterns = {}, check, prefix, kinds} = {}, name) {
            const p = new UrnPluginSettings(S.page, S.c.path); await p.openPlugins();
            const first = !(await p.enabledBox().isChecked()); if (first) await p.setEnabled(true);
            await p.openSettings();
            if (first || kinds) for (const k of KIND_LABEL) await p.setKind(k, !kinds || kinds.includes(k));
            if (first || prefix) await p.prefixBox().fill(prefix || PREFIX);
            if (choice) await p.suffixRadio(choice).check();
            for (const [k, v] of Object.entries(patterns)) await p.form().locator(`input[name="${k}"]`).fill(v);
            if (check !== undefined) await p.checkNumberBox().setChecked(check);
            if (first) { await p.namespaceSelect().selectOption('urn:nbn:de'); await p.resolverBox().fill('https://nbn-resolving.de/'); }
            const text = flat(await p.form().innerText(), 2500);
            await S.snap(name || 'urn-settings');
            await p.form().getByRole('button', {name: 'Save', exact: true}).click();
            await expect(p.form()).toHaveCount(0, {timeout: T}); await idle(S.page); await sleep(500);
            return {listed: text.match(/%[a-zA-Z][^ ]* for [a-z ]+/g), help: text.match(/Use %[^"]*"Custom Identifier"/)?.[0]};
        },
        /** The tab as it stands: K1's read plus the two boxes and the URN shown. */
        async read(S, name) {
            const r = await L.readTab(S, null); if (!r.form) return r;
            const area = L.idForm(S).locator('[id^="pubIdURNFormArea"]'); const has = await area.count();
            const text = has ? flat(await area.innerText(), 700) : null; const pre = L.idForm(S).locator('input[name="urnPrefix"]');
            const out = {area: text, urn: ((text || '').match(/urn:[^\s]+/) || [null])[0], prefixBox: has && (await pre.count()) ? {value: await pre.inputValue(), greyed: await pre.isDisabled()} : null,
                suffix: r.suffix, assign: r.assign, pid: r.value, controls: r.controls, errors: /Errors occurred/.test(r.text) ? r.text.slice(0, 330) : undefined};
            if (name) await S.snap(name, {read: out});
            return out;
        },
        /** An issue's "Edit" window on its first tab: {n} or {name}, `back` for a published one. */
        async issueWindow(S, item) {
            const p = new IssuesPage(S.page, S.c.path); await S.page.goto('about:blank'); await p.open({back: !!item.back}); await p.rowAction(item.name || L.issueName(item.n), 'Edit');
            const w = L.win(S); await expect(w.getByRole('tab').first()).toBeVisible({timeout: T});
            await expect(w.locator('[role="tabpanel"]:visible, .ui-tabs-panel:visible').first().locator('form, table, .pkp_controllers_grid').first()).toBeVisible({timeout: T}); await idle(S.page); await sleep(300);
            return (await w.getByRole('tab').allInnerTexts()).map((x) => x.trim());
        },
        async issueTab(S, item) { const tabs = await X.issueWindow(S, item); if (!tabs.includes('Identifiers')) return {tabs, idTab: 'absent'}; await L.pressTab(S, 'Identifiers'); await expect(L.idForm(S)).toBeVisible({timeout: T}); await idle(S.page); await sleep(200); return {tabs}; },
        async open(S, item, name) { const w = item.kind === 'issue' ? await X.issueTab(S, item) : await L.openTab(S, item, null); if (w.idTab === 'absent' || !w.tabs) { if (name) await S.snap(name); return {tabs: w.tabs, rowMenu: w.rowMenu, idTab: 'absent'}; } return {tabs: w.tabs, ...(await X.read(S, name))}; },
        async look(S, item, name) { const r = await X.open(S, item, name); await L.closeWindow(S); return r; },
        /** The open tab: type, tick, "Save"; what is left on the page. */
        async save(S, name, {suffix, pid, tick} = {}) {
            if (pid !== undefined) { await L.idBox(S).fill(pid); await L.idBox(S).blur(); }
            if (suffix !== undefined) { await L.sfxBox(S).fill(suffix); await L.sfxBox(S).blur(); }
            if (tick !== undefined) await L.idForm(S).locator('input[name="assignURN"]').setChecked(tick);
            const s = await L.pressSave(S, name); const out = {status: s.status, closed: s.windowClosed, notices: s.notices};
            if (!s.windowClosed) out.after = await X.read(S);
            return out;
        },
        /** Open, "Save" with the changes, open again and read. */
        async run(S, item, name, change) { const before = await X.open(S, item, `${name}-before`); if (before.idTab === 'absent') return before; const save = await X.save(S, `${name}-save`, change); await L.closeWindow(S); return {before, change, save, reopened: await X.look(S, item, `${name}-reopened`)}; },
        /** A suffix through both saves. */
        async give(S, item, suffix, name) { const first = await X.run(S, item, `${name}-1`, {suffix}); if (!first.save.closed) return {refused: true, ...first}; const second = await X.run(S, item, `${name}-2`, {}); return {accepted: true, preview: first.reopened, secondClosed: second.save.closed, assigned: second.reopened.urn, final: second.reopened.area}; },
        checkButton: (S) => L.idForm(S).getByRole('button', {name: 'Add Check Number'}),
        async addCheck(S, typed) { await L.sfxBox(S).fill(typed); await L.sfxBox(S).blur(); await X.checkButton(S).click(); await sleep(300); return L.sfxBox(S).inputValue(); },
        /** "Clear" on the open tab, answered; the tab read right after and 3 s later. */
        async clear(S, answer, name) {
            const before = await X.read(S);
            await L.idForm(S).getByRole('link', {name: 'Clear', exact: true}).click();
            const q = S.page.getByRole('dialog').filter({hasText: QUESTION}).last(); await expect(q).toBeVisible({timeout: T}); await sleep(400);
            const s = await S.snap(`${name}-question`);
            const question = {title: flat(await q.locator('h1, h2').first().innerText().catch(() => null)), text: flat(await q.innerText(), 300), buttons: (await q.getByRole('button').allInnerTexts()).map((x) => x.trim())};
            const sent = answer === 'OK' ? S.page.waitForResponse((r) => /clear-pub-id/.test(r.url()), {timeout: T}).catch(() => null) : null;
            await q.getByRole('button', {name: answer, exact: true}).click(); const r = sent && (await sent);
            await expect(q).toHaveCount(0, {timeout: T}).catch(() => {}); await idle(S.page); await sleep(800);
            const at = await X.read(S, `${name}-after`); await sleep(3000); const later = await X.read(S);
            const n = (await screen(S.page)).notices;
            return {before: before.urn, question, status: r && r.status(), right: at, later: later.area === at.area ? 'the same' : later, notices: [...s.notices, ...n], windowOpen: await L.windowOpen(S)};
        },
        stored(c) {
            const k = `('pub-id::other::urn','urnSuffix','pub-id::publisher-id')`;
            const q = isOJS
                ? [`select 'issue', s.issue_id, setting_name, setting_value from issue_settings s join issues i on i.issue_id = s.issue_id where i.journal_id = ${c.id} and setting_name in ${k}`, `select 'galley', s.galley_id, setting_name, setting_value from publication_galley_settings s join publication_galleys g on g.galley_id = s.galley_id join publications p on p.publication_id = g.publication_id join submissions u on u.submission_id = p.submission_id where u.context_id = ${c.id} and setting_name in ${k}`]
                : [`select 'chapter', s.chapter_id, setting_name, setting_value from submission_chapter_settings s join submission_chapters g on g.chapter_id = s.chapter_id join publications p on p.publication_id = g.publication_id join submissions u on u.submission_id = p.submission_id where u.context_id = ${c.id} and setting_name in ${k}`, `select 'format', s.publication_format_id, setting_name, setting_value from publication_format_settings s join publication_formats g on g.publication_format_id = s.publication_format_id join publications p on p.publication_id = g.publication_id join submissions u on u.submission_id = p.submission_id where u.context_id = ${c.id} and setting_name in ${k}`, `select 'file', s.submission_file_id, setting_name, setting_value from submission_file_settings s join submission_files f on f.submission_file_id = s.submission_file_id join submissions u on u.submission_id = f.submission_id where u.context_id = ${c.id} and setting_name in ${k}`];
            return [...q, `select 'publication', s.publication_id, setting_name, setting_value from publication_settings s join publications p on p.publication_id = s.publication_id join submissions u on u.submission_id = p.submission_id where u.context_id = ${c.id} and setting_name in ${k}`].flatMap((x) => L.sql(`${x} order by 2, 3`).split('\n').filter(Boolean));
        },
        // -------------------------------------------------------------------------------- the article's side
        async toIssue(S, sub, issue, button = 'Assign to Issue') {
            const f = new (own('PublishSchedulePages.js').PublishScreen)(S.page, S.c.path); await S.page.goto('about:blank');
            await f.gotoEditorial(sub.id); await f.expectVersionLoaded().catch(() => {}); await idle(S.page);
            await f.openIssuePage(); const page = flat(await f.dialog().innerText(), 1200); await f.assignIssueOnPage(button, issue); await idle(S.page); await sleep(500);
            return page.match(/(Assign to Issue|Change Issue)/g);
        },
        urnField: (S) => S.frame.primaryColumn().locator('.pkpFormField').filter({hasText: 'URN'}).first(),
        async idPage(S, sub, name) {
            await L.openPage(S, sub, 'Identifiers'); const f = X.urnField(S); await expect(f.locator('input').first()).toBeVisible({timeout: T}); await idle(S.page); await sleep(300);
            const out = {value: await f.locator('input').first().inputValue(), buttons: await f.locator('button:visible').evaluateAll((b) => b.map((x) => `${x.innerText.trim()}${x.disabled ? ' (greyed)' : ''}`))};
            if (name) await S.snap(name, {read: out}); return out;
        },
        async savePage(S, sub, urn, name) {
            await X.idPage(S, sub); const box = X.urnField(S).locator('input').first(); await box.fill(urn); await box.blur(); await screen(S.page);
            const got = S.page.waitForResponse((r) => /\/publications\/\d+(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await S.frame.dialog().getByRole('button', {name: 'Save', exact: true}).click(); const r = await got; await sleep(1200); await idle(S.page);
            const errors = (await X.urnField(S).locator('.pkpFieldError').allInnerTexts()).map((x) => flat(x)); const s = await S.snap(name);
            return {status: r && r.status(), errors, notices: s.notices, reloaded: (await X.idPage(S, sub, `${name}-reloaded`)).value};
        },
        async issueData(S, item, values, name) {
            await X.issueWindow(S, item); await L.pressTab(S, 'Issue Data'); const f = L.win(S).locator('form#issueForm'); await expect(f).toBeVisible({timeout: T}); await idle(S.page); await sleep(500);
            for (const [k, v] of Object.entries(values)) { const b = f.locator(`input[name="${k}"]`); if (typeof v === 'boolean') await b.setChecked(v); else { await b.fill(v); await b.blur(); } }
            await S.snap(name); await f.getByRole('button', {name: 'Save', exact: true}).click(); await idle(S.page); await sleep(1200); await S.snap(`${name}-saved`);
            const open = await L.windowOpen(S); await L.closeWindow(S);
            return {windowOpen: open, issues: L.sql(`select issue_id, volume, number, year, show_volume, show_number from issues where journal_id = ${S.c.id} order by 1`).split('\n')};
        },
        // -------------------------------------------------------------------------------- the reader's side
        async reader(c, address, name) {
            const {page, close} = await launch(app);
            try {
                const r = await page.goto(app.url(`/index.php/${c.path}${address}`)); await idle(page); const s = await screen(page); record(`${PART}-${name}`, s); await shot(page, `${PART}-${name}`).catch(() => {});
                const metas = await page.locator('head meta').evaluateAll((m) => m.map((x) => `${x.name || x.getAttribute('property')}: ${x.content}`).filter((x) => /urn:/.test(x)));
                const seen = await page.locator('body').evaluate((b) => [...b.querySelectorAll('a')].filter((a) => /urn:/.test(a.innerText + a.href)).map((a) => `${(a.closest('section, li, article, div[class]')?.className || '').slice(0, 60)} | ${a.innerText.trim()} | ${a.href}`));
                return {status: r.status(), metas, links: seen, count: ((s.text.main || '').match(/urn:nbn:\S+/g) || []).length, urns: (s.text.main || '').match(/urn:nbn:\S+/g)};
            } finally { await close(); }
        },
        async oai(c, prefix, name) {
            const {page, close} = await launch(app);
            try { const r = await page.request.get(app.url(`/index.php/${c.path}/oai?verb=ListRecords&metadataPrefix=${prefix}`)); const t = await r.text(); record(`${PART}-${name}`, {status: r.status(), xml: t}); return {status: r.status(), urns: (t.match(/<[^>]*>[^<]*urn:nbn:[^<]*<\/[^>]*>/g) || []).map((x) => flat(x, 200))}; } finally { await close(); }
        },
        stepAll: async (S, items, k, fn) => { for (const it of items) await L.step(`${k}-${it.kind}`, () => fn(it, `${k}-${it.kind}`), S); },
    };
    return X;
}
const errors = (L, S) => L.fact('errors', {crashes: S.crashes, asked: S.asked});

// ================================================================================================== def
parts.def = async (app, L, X) => {
    const {step, isOJS, isOMP, isOPS} = L; if (isOPS) return;
    const c = await X.context('d', {enablePublisherId: ALL[app.name], ...(isOJS ? {issues: [1, 2, 3].map((n) => ({volume: 1, number: n, year: 2026})), plugins: X.plugin()} : {})});
    const A = await L.submission(c, 'a'), B = await L.submission(c, 'b'), D = await L.submission(c, 'd'); L.fact('seed', {c, A, B, D});
    const S = await L.session(c.u.mg, c);
    const its = X.items(B, 2), other = X.items(D, 3);
    try {
        if (isOMP) await step('urn-setup', () => X.setUrn(S, {choice: 'default'}), S);
        if (isOJS) {
            await step('no-issue', () => X.look(S, {kind: 'galley', sub: A}, 'no-issue'), S);
            await step('no-issue-save', () => X.run(S, {kind: 'galley', sub: A}, 'no-issue-save', {pid: 'pid-noissue'}), S);
            await step('issue-setup', async () => ({b: await X.toIssue(S, B, L.issueName(2)), d: await X.toIssue(S, D, L.issueName(2))}), S);
        }
        await X.stepAll(S, its, 'preview', (it, k) => X.look(S, it, k));
        await X.stepAll(S, its, 'unticked', (it, k) => X.run(S, it, k, {tick: false}));
        await X.stepAll(S, its, 'unticked-closed', async (it, k) => { await X.open(S, it); await L.idForm(S).locator('input[name="assignURN"]').setChecked(false); const closed = await L.closeWindow(S); return {closed, reopened: await X.look(S, it, k)}; });
        await X.stepAll(S, its, 'unticked-pid', (it, k) => X.run(S, it, k, {pid: `pid-u${it.kind}`, tick: false}));
        await X.stepAll(S, its, 'pid', (it, k) => X.run(S, it, k, {pid: `pid-${it.kind}`}));
        await X.stepAll(S, its, 'pid-again', (it, k) => X.run(S, it, k, {pid: `pid-2${it.kind}`}));
        L.fact('stored-1', X.stored(c));
        if (isOJS) await step('publish-window', async () => {
            const {IssuesPage} = L.page_('shared/playwright/pages/IdentifiersPages.js'); const p = new IssuesPage(S.page, c.path); await S.page.goto('about:blank'); await p.open(); await p.rowAction(L.issueName(3), 'Publish Issue');
            const box = S.page.locator('input[name="assignURN"]'); await expect(box).toBeVisible({timeout: T}); await idle(S.page); await S.snap('publish-window');
            const o = {label: flat(await box.evaluate((e) => (e.closest('li, label, div')?.innerText || '')), 200)}; await S.page.getByRole('dialog').last().getByRole('link', {name: 'Cancel', exact: true}).click().catch(() => {}); await sleep(600); return o;
        }, S);
        // Rule 13: B's URNs are stored, D's (and issue 3's) are not
        const both = async (k) => { const o = {}; for (const [who, list] of [['stored', its], ['unstored', other]]) for (const it of list) { const r = await X.look(S, it, `${k}-${who}-${it.kind}`); o[`${who}-${it.kind}`] = {urn: r.urn, prefixBox: r.prefixBox, suffix: r.suffix, assign: r.assign && r.assign.checked, area: r.area}; } return o; };
        await step('start', () => both('start'), S);
        if (isOJS) {
            await step('moved', async () => ({press: [await X.toIssue(S, B, L.issueName(1), 'Change Issue'), await X.toIssue(S, D, L.issueName(1), 'Change Issue')], ...(await both('moved'))}), S);
            await step('issue-data', async () => { const o = {data: await X.issueData(S, {n: 2}, {volume: '7'}, 'issue-data')}; const after = {kind: 'issue', name: 'Vol. 7 No. 2 (2026)'}; o.stored = await X.look(S, after, 'issue-data-stored'); o.other = await X.issueData(S, {n: 3}, {volume: '8'}, 'issue-data-3'); o.unstored = await X.look(S, {kind: 'issue', name: 'Vol. 8 No. 3 (2026)'}, 'issue-data-unstored'); o.back = [await X.issueData(S, after, {volume: '1'}, 'issue-data-back'), await X.issueData(S, {name: 'Vol. 8 No. 3 (2026)'}, {volume: '1'}, 'issue-data-back-3')].map((x) => x.issues); return o; }, S);
        } else await step('initials', async () => {
            await S.page.goto('about:blank'); await S.page.goto(L.url(c, '/management/settings/context')); await idle(S.page); const b = S.page.locator('input[name="acronym-en"]'); await expect(b).toBeVisible({timeout: T});
            const f = S.page.locator('form').filter({has: b}); await b.fill('NEWP'); await b.blur(); await f.locator('select[name="country"]').selectOption('CA'); const got = S.page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await got; await idle(S.page); await S.snap('initials-saved'); return {status: r && r.status(), body: r && !r.ok() ? flat(await r.text(), 300) : undefined, ...(await both('initials'))};
        }, S);
        await step('prefix-check', async () => ({set: await X.setUrn(S, {prefix: 'urn:nbn:de:0001-', check: true}, 'settings-prefix-check'), ...(await both('prefix-check'))}), S);
        await step('own-patterns', async () => ({set: await X.setUrn(S, {choice: 'pattern', check: false, patterns: isOJS ? {urnIssueSuffixPattern: '%j.i%i', urnPublicationSuffixPattern: '%j.%a', urnRepresentationSuffixPattern: '%j.new%g'} : {urnPublicationSuffixPattern: '%p.%m', urnChapterSuffixPattern: '%p.new%c', urnRepresentationSuffixPattern: '%p.new%f', urnSubmissionFileSuffixPattern: '%p.new%s'}}, 'settings-own'), ...(await both('own-patterns'))}), S);
        await step('individual', async () => ({set: await X.setUrn(S, {choice: 'customId'}, 'settings-individual'), ...(await both('individual'))}), S);
        await step('stored-save-again', async () => { const o = {}; for (const it of its) o[it.kind] = await X.run(S, it, `stored-save-again-${it.kind}`, {}); return o; }, S);
        L.fact('stored-2', X.stored(c));
    } finally { errors(L, S); await S.close(); }
};

// ================================================================================================== own (a piece missing; OMP6)
parts.own = async (app, L, X) => {
    const {step, isOJS, isOMP, isOPS} = L; if (isOPS) return;
    const c = await X.context('o', {enablePublisherId: ALL[app.name], ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026}, {volume: 1, number: 2, year: 2026}], plugins: X.plugin({urnSuffix: 'pattern', urnIssueSuffixPattern: '%j.%x', urnPublicationSuffixPattern: '%j.%a', urnRepresentationSuffixPattern: '%j.%v.%i.g%g.%x'})} : {})});
    const A = await L.submission(c, 'a'); L.fact('seed', {c, A}); const S = await L.session(c.u.mg, c); const its = X.items(A, 1);
    const pat = {urnPublicationSuffixPattern: '%p.%m', urnChapterSuffixPattern: '%p.%m.c%c.%x', urnRepresentationSuffixPattern: '%p.%m.%f.%x', urnSubmissionFileSuffixPattern: '%p.%m.%f.%s'};
    try {
        if (isOMP) await step('urn-setup', () => X.setUrn(S, {choice: 'pattern', patterns: pat}), S);
        await X.stepAll(S, its, 'missing', (it, k) => X.look(S, it, k));
        await X.stepAll(S, its, 'missing-save', (it, k) => X.run(S, it, k, {}));
        await X.stepAll(S, its, 'pid', (it, k) => X.run(S, it, k, {pid: `pid-${it.kind}`}));
        if (isOJS) {
            await step('issue-setup', () => X.toIssue(S, A, L.issueName(2)), S);
            await step('all-known', () => X.run(S, its[0], 'all-known', {}), S);
            // an issue without a volume, under the default patterns
            await step('default-setup', () => X.setUrn(S, {choice: 'default'}, 'settings-default'), S);
            const B = await L.submission(c, 'b');
            await step('no-volume-setup', () => X.toIssue(S, B, L.issueName(1)), S);
            await step('no-volume-data', () => X.issueData(S, {n: 1}, {volume: '', showVolume: false}, 'no-volume-data'), S);
            await step('no-volume', async () => ({galley: await X.run(S, {kind: 'galley', sub: B}, 'no-volume', {}), issue: await X.look(S, {kind: 'issue', name: 'No. 1 (2026)'}, 'no-volume-issue')}), S);
        } else {
            await step('file-s-only', async () => { await X.setUrn(S, {patterns: {urnSubmissionFileSuffixPattern: '%p.%m.f%s'}}, 'settings-file-s'); return X.run(S, its[2], 'file-s-only', {}); }, S);
            const B = await L.submission(c, 'b'); const f = {kind: 'file', sub: B};
            await step('file-f-check', async () => { await X.setUrn(S, {patterns: {urnSubmissionFileSuffixPattern: '%p.%f'}, check: true}, 'settings-file-f'); return X.look(S, f, 'file-f-check'); }, S);
            await step('default', async () => { const set = await X.setUrn(S, {choice: 'default', check: false}, 'settings-default'); const o = {set}; for (const it of X.items(B)) o[it.kind] = await X.run(S, it, `default-${it.kind}`, {}); return o; }, S);
        }
        L.fact('stored', X.stored(c));
    } finally { errors(L, S); await S.close(); }
};

// ================================================================================================== cus (A13, A15)
parts.cus = async (app, L, X) => {
    const {step, isOJS, isOMP, isOPS} = L; if (isOPS) return;
    const c = await X.context('c', isOJS ? {issues: [{volume: 1, number: 1, year: 2026}], plugins: X.plugin({urnSuffix: 'customId', urnCheckNo: true})} : {});
    const A = await L.submission(c, 'a'); L.fact('seed', {c, A}); const S = await L.session(c.u.mg, c); const its = X.items(A, 1);
    const wipe = async (it) => { await X.open(S, it); if (await L.idForm(S).getByRole('link', {name: 'Clear', exact: true}).count()) await X.clear(S, 'OK', 'wipe'); await L.closeWindow(S); };
    try {
        if (isOMP) await step('urn-setup', () => X.setUrn(S, {choice: 'customId', check: true}), S);
        await X.stepAll(S, its, 'empty', (it, k) => X.look(S, it, k));
        await X.stepAll(S, its, 'press', async (it, k) => { const o = {}; await X.open(S, it); for (const x of ['a~b', 'a b', 'aäb', 'A1', 'g1', 'x.y-z_1/2:3+', '(a)']) { o[x] = await X.addCheck(S, x); if (x === 'a~b') await S.snap(`${k}-tilde`); } o.left = 'closed'; await L.closeWindow(S); return o; });
        await X.stepAll(S, its, 'nan', async (it, k) => {
            await X.open(S, it); const enabled = await X.checkButton(S).isEnabled(); await X.checkButton(S).click(); await sleep(300); const box = await L.sfxBox(S).inputValue(); await S.snap(`${k}-pressed`);
            const first = await X.save(S, `${k}-save`); await L.closeWindow(S); const second = await X.run(S, it, `${k}-assign`, {}); return {enabled, box, first, preview: second.before, second: second.save, assigned: second.reopened};
        });
        await X.stepAll(S, its, 'tilde', async (it, k) => {
            await wipe(it); await X.open(S, it); const box = await X.addCheck(S, 'a~b'); await S.snap(`${k}-pressed`); const save = await X.save(S, `${k}-save`, {tick: false}); await L.closeWindow(S);
            const second = await X.run(S, it, `${k}-assign`, {}); return {box, save, kept: second.before, second: second.save, assigned: second.reopened};
        });
        L.fact('stored-1', X.stored(c));
        // under the ticked box: the suffix changed, emptied, "0"
        await X.stepAll(S, its, 'changed', async (it, k) => { await wipe(it); return X.run(S, it, k, {suffix: `ch-${it.kind}`}); });
        const wlog = async (fn) => { const l = kit.serverLog(app), from = l.mark(); const r = await fn(); await sleep(500); return {...r, log: l.since(from, {only: `/${c.path}/`}).filter((x) => /update-identifiers/.test(x)).map((x) => flat(x, 420))}; };
        await X.stepAll(S, its, 'emptied-unticked', async (it, k) => { await wipe(it); return X.run(S, it, k, {suffix: '', tick: false}); });
        await X.stepAll(S, its, 'first-save', (it, k) => X.run(S, it, k, {suffix: `f-${it.kind}`}));
        await X.stepAll(S, its, 'emptied', (it, k) => wlog(() => X.run(S, it, k, {suffix: ''})));
        await X.stepAll(S, its, 'zero-unticked', async (it, k) => { await L.closeWindow(S); await X.open(S, it); const o = {tickedBox: (await X.read(S)).assign}; if (o.tickedBox) await X.save(S, `${k}-save`, {suffix: '0', tick: false}); else await X.save(S, `${k}-save`, {suffix: '0'}); await L.closeWindow(S); return {...o, reopened: await X.look(S, it, `${k}-reopened`)}; });
        await X.stepAll(S, its, 'zero-ticked', (it, k) => wlog(async () => { await X.run(S, it, `${k}-give`, {suffix: `g-${it.kind}`}); return X.run(S, it, k, {suffix: '0'}); }));
        await step('page-first', async () => { await L.openPage(S, A, 'Identifiers'); await sleep(1500); await S.snap('page-first'); const f = X.urnField(S); return {urnField: await f.count(), buttons: (await f.count()) ? await f.locator('button:visible').evaluateAll((x) => x.map((y) => `${y.innerText.trim()}${y.disabled ? ' (greyed)' : ''}`)) : null}; }, S);
        await step('check-off', async () => { await X.setUrn(S, {check: false}, 'settings-check-off'); const o = {}; for (const it of its) o[it.kind] = await X.look(S, it, `check-off-${it.kind}`); o.page = await X.savePage(S, A, `${PREFIX}pg1`, 'check-off-page'); return o; }, S);
        await step('page', async () => {
            await X.setUrn(S, {check: true}, 'settings-check-on'); const o = {filled: await X.idPage(S, A, 'page-filled')}; const f = X.urnField(S); const b = f.locator('input').first(); const add = f.getByRole('button', {name: 'Add Check Number'});
            await b.fill(''); await b.blur(); await sleep(300); o.emptied = {greyed: await add.isDisabled()}; await S.snap('page-emptied');
            await b.fill(`${PREFIX}a~b`); await b.blur(); await add.click(); await sleep(300); o.tilde = await b.inputValue(); await S.snap('page-tilde');
            o.saved = await X.savePage(S, A, o.tilde, 'page-tilde-saved'); return o;
        }, S);
        L.fact('stored-2', X.stored(c));
    } finally { errors(L, S); await S.close(); }
};

// ================================================================================================== dup (Rule 12a within a kind)
parts.dup = async (app, L, X) => {
    const {step, isOJS, isOMP, isOPS} = L; if (isOPS) return;
    const spec = {...(isOJS ? {issues: [1, 2, 3, 4].map((n) => ({volume: 1, number: n, year: 2026, published: n === 1})), plugins: X.plugin({urnSuffix: 'customId'})} : {})};
    const c = await X.context('u', spec), c2 = await X.context('v', isOJS ? {...spec, issues: [{volume: 1, number: 1, year: 2026}]} : {});
    const two = {galleys: ['PDF', 'HTML'], chapters: ['Chapter One', 'Chapter Two'], formats: ['PDF', 'EPUB']};
    const pub = {extra: {published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {publicationFormats: ['PDF', 'EPUB'].map((name) => ({name, file: L.FILE, approved: true, available: true}))})}};
    const P = await L.submission(c, 'p', {...two, ...pub}), U = await L.submission(c, 'u', two), V = await L.submission(c2, 'v'); L.fact('seed', {c, c2, P, U, V});
    const S = await L.session(c.u.mg, c);
    const lab = {galley: 'HTML', chapter: 'Chapter Two', format: 'EPUB', file: 'EPUB'};
    // four items a kind: p1 and p2 of the published submission (issues 1, 2), u1 and u2 of the unpublished one (issues 3, 4)
    const set = Object.fromEntries(KINDS[app.name].map((kind) => [kind, kind === 'issue' ? {p1: {kind, n: 1, back: true}, p2: {kind, n: 2}, u1: {kind, n: 3}, u2: {kind, n: 4}} : {p1: {kind, sub: P}, p2: {kind, sub: P, label: lab[kind]}, u1: {kind, sub: U}, u2: {kind, sub: U, label: lab[kind]}}]));
    try {
        if (isOMP) await step('urn-setup', () => X.setUrn(S, {choice: 'customId'}), S);
        for (const kind of KINDS[app.name]) {
            const i = set[kind], s = (x) => `${x}-${kind}`;
            await step(`published-${kind}`, () => X.give(S, i.p1, s('d1'), `published-${kind}`), S);
            await step(`against-published-${kind}`, async () => {
                const it = i.u1; const before = await X.open(S, it); const ref = await X.save(S, `against-published-${kind}-save`, {suffix: s('d1')});
                const closed = await L.closeWindow(S); return {before: before.area, ref, closed, reopened: await X.look(S, it, `against-published-${kind}-reopened`)};
            }, S);
            await step(`corrected-${kind}`, async () => { const it = i.u1; await X.open(S, it); const ref = await X.save(S, `corrected-${kind}-refused`, {suffix: s('d1')}); const fixed = await X.save(S, `corrected-${kind}-fixed`, {suffix: s('d2')}); await L.closeWindow(S); return {refused: ref.after && ref.after.errors, fixed, assign: await X.run(S, it, `corrected-${kind}-assign`, {})}; }, S);
            await step(`against-unpublished-${kind}`, async () => X.run(S, i.u2, `against-unpublished-${kind}`, {suffix: s('d2')}), S);
            await step(`same-submission-${kind}`, async () => X.run(S, i.p2, `same-submission-${kind}`, {suffix: kind === 'issue' ? s('d2') : s('d1')}), S);
            await step(`case-${kind}`, () => X.give(S, i.u2, s('D2'), `case-${kind}`), S);
            // the suffix saved and not assigned
            await step(`pair-setup-${kind}`, async () => { await X.open(S, i.u2); await X.clear(S, 'OK', `pair-clear-${kind}`); await L.closeWindow(S); return X.run(S, i.u2, `pair-one-${kind}`, {suffix: s('q1'), tick: false}); }, S);
            await step(`pair-second-${kind}`, async () => X.run(S, i.p2, `pair-second-${kind}`, {suffix: s('q1')}), S);
            await step(`pair-both-${kind}`, async () => ({one: await X.look(S, i.u2, `pair-both-one-${kind}`), two: await X.look(S, i.p2, `pair-both-two-${kind}`)}), S);
            await step(`pair-assign-${kind}`, () => X.run(S, i.p2, `pair-assign-${kind}`, {}), S);
            await step(`pair-refused-${kind}`, () => X.run(S, i.u2, `pair-refused-${kind}`, {}), S);
            await step(`pair-refused-unticked-${kind}`, () => X.run(S, i.u2, `pair-refused-unticked-${kind}`, {tick: false}), S);
        }
        L.fact('stored', X.stored(c));
        const S2 = await L.session(c2.u.mg, c2);
        if (isOMP) await step('urn-setup-2', () => X.setUrn(S2, {choice: 'customId'}), S2);
        await X.stepAll(S2, X.items(V, 1), 'other-context', (it, k) => X.give(S2, it, `d1-${it.kind}`, k)); await S2.close();
        L.fact('stored-other', X.stored(c2));
    } finally { errors(L, S); await S.close(); }
};

// ================================================================================================== cross (Rule 12a across kinds, A16)
parts.cross = async (app, L, X) => {
    const {step, isOJS, isOMP, isOPS} = L; if (isOPS) return;
    const c = await X.context('x', isOJS ? {issues: [1, 2, 3].map((n) => ({volume: 1, number: n, year: 2026, published: n === 1})), plugins: X.plugin({urnSuffix: 'customId'})} : {});
    const mk = (k) => L.submission(c, k, isOMP ? {extra: {publicationFormats: [{name: 'PDF', file: L.FILE, approved: true, available: true}]}} : {});
    const A = await mk('a'), B = await mk('b'), C = await mk('c'); L.fact('seed', {c, A, B, C}); const S = await L.session(c.u.mg, c);
    const u = (x) => `${PREFIX}${x}`; const g = (s) => ({kind: 'galley', sub: s}), i = (n) => ({kind: 'issue', n}), o = (kind, sub) => ({kind, sub});
    try {
        if (isOMP) await step('urn-setup', () => X.setUrn(S, {choice: 'customId'}), S);
        if (isOJS) {
            await step('galley-first', () => X.give(S, g(A), 'x1', 'galley-first'), S);
            await step('article-has-galleys', () => X.savePage(S, A, u('x1'), 'article-has-galleys'), S);
            await step('issue-has-galleys', () => X.give(S, {...i(1), back: true}, 'x1', 'issue-has-galleys'), S);
            await step('issue-first', () => X.give(S, i(2), 'y1', 'issue-first'), S);
            await step('article-has-issues', () => X.savePage(S, B, u('y1'), 'article-has-issues'), S);
            await step('galley-has-issues', () => X.give(S, g(B), 'y1', 'galley-has-issues'), S);
            await step('article-first', () => X.savePage(S, C, u('z1'), 'article-first'), S);
            await step('galley-has-articles', () => X.give(S, g(C), 'z1', 'galley-has-articles'), S);
            await step('issue-has-articles', () => X.give(S, i(3), 'z1', 'issue-has-articles'), S);
        } else {
            await step('page-first', () => X.savePage(S, A, u('x1'), 'page-first'), S);
            for (const k of ['chapter', 'format', 'file']) await step(`${k}-has-pages`, () => X.give(S, o(k, A), 'x1', `${k}-has-pages`), S);
            await step('file-first', () => X.give(S, o('file', B), 'y1', 'file-first'), S);
            await step('page-has-files', () => X.savePage(S, B, u('y1'), 'page-has-files'), S);
            await step('chapter-has-files', () => X.give(S, o('chapter', B), 'y1', 'chapter-has-files'), S);
            await step('format-has-files', () => X.give(S, o('format', B), 'y1', 'format-has-files'), S);
            await step('chapter-first', () => X.give(S, o('chapter', C), 'z1', 'chapter-first'), S);
            await step('page-has-chapters', () => X.savePage(S, C, u('z1'), 'page-has-chapters'), S);
            await step('format-has-chapters', () => X.give(S, o('format', C), 'z1', 'format-has-chapters'), S);
            await step('file-has-formats', () => X.give(S, o('file', C), 'z1', 'file-has-formats'), S);
        }
        L.fact('stored', X.stored(c));
        await step('publish', () => L.publish(S, A), S);
        await step('reader', async () => {
            const o = isOJS ? {article: await X.reader(c, `/article/view/${A.id}`, 'reader-article'), issue: await X.reader(c, `/issue/view/${c.issues[0].id}`, 'reader-issue')} : {book: await X.reader(c, `/catalog/book/${A.id}`, 'reader-book')};
            o.oaiDc = await X.oai(c, 'oai_dc', 'oai-dc'); if (isOJS) o.oaiMarc = await X.oai(c, 'marcxml', 'oai-marcxml'); return o;
        });
    } finally { errors(L, S); await S.close(); }
};

// ================================================================================================== clear (Rule 14, A14)
parts.clear = async (app, L, X) => {
    const {step, isOJS, isOMP, isOPS} = L; if (isOPS) return;
    const c = await X.context('l', isOJS ? {issues: [{volume: 1, number: 1, year: 2026}, {volume: 1, number: 2, year: 2026}], plugins: X.plugin()} : {});
    const A = await L.submission(c, 'a'); L.fact('seed', {c, A}); const S = await L.session(c.u.mg, c); const its = X.items(A, 1);
    const assign = (it, k) => X.run(S, it, k, {});
    try {
        if (isOMP) await step('urn-setup', () => X.setUrn(S, {choice: 'default'}), S);
        if (isOJS) await step('issue-setup', () => X.toIssue(S, A, L.issueName(2)), S);
        await X.stepAll(S, its, 'cancel', async (it, k) => { const a = await assign(it, `${k}-assign`); await X.open(S, it); const r = await X.clear(S, 'Cancel', k); await L.closeWindow(S); return {assigned: a.reopened.urn, ...r, reopened: await X.look(S, it, `${k}-reopened`)}; });
        await X.stepAll(S, its, 'ok', async (it, k) => { await X.open(S, it); const r = await X.clear(S, 'OK', k); await L.closeWindow(S); return {...r, reopened: await X.look(S, it, `${k}-reopened`)}; });
        await X.stepAll(S, its, 'ok-reload', async (it, k) => { await assign(it, `${k}-assign`); await X.open(S, it); const r = await X.clear(S, 'OK', k); await S.page.reload(); await idle(S.page); return {right: r.right.area, reopened: await X.look(S, it, `${k}-reopened`)}; });
        await X.stepAll(S, its, 'again', async (it, k) => {
            await assign(it, `${k}-assign`); await X.open(S, it); const one = await X.clear(S, 'OK', k); const o = {one: one.right.area};
            if (await L.idForm(S).getByRole('link', {name: 'Clear', exact: true}).count()) { const two = await X.clear(S, 'OK', `${k}-twice`); o.two = {status: two.status, area: two.right.area, notices: two.notices}; o.save = await X.save(S, `${k}-stale-save`); }
            await L.closeWindow(S); return {...o, reopened: await X.look(S, it, `${k}-reopened`)};
        });
        await step('individual-setup', () => X.setUrn(S, {choice: 'customId'}, 'settings-individual'), S);
        await X.stepAll(S, its, 'cus-close', async (it, k) => { await L.closeWindow(S); const g = await X.give(S, it, `c-${it.kind}`, `${k}-give`); await X.open(S, it); const r = await X.clear(S, 'OK', k); await L.closeWindow(S); return {given: g.assigned, right: r.right, reopened: await X.look(S, it, `${k}-reopened`)}; });
        await X.stepAll(S, its, 'cus-save', async (it, k) => { const g = await assign(it, `${k}-assign`); await X.open(S, it); const r = await X.clear(S, 'OK', k); const before = X.stored(c); const save = await X.save(S, `${k}-stale-save`); await L.closeWindow(S); return {given: g.reopened.urn, right: r.right.area, before, save, reopened: await X.look(S, it, `${k}-reopened`), after: X.stored(c)}; });
    } finally { errors(L, S); await S.close(); }
};

// ================================================================================================== sub (A14, an issue in a subscription journal)
parts.sub = async (app, L, X) => {
    const {step, isOJS} = L; if (!isOJS) return;
    for (const mode of ['subscription', 'open']) {
        const c = await X.context(mode.slice(0, 1), {publishingMode: mode, issues: [{volume: 1, number: 1, year: 2026}], plugins: X.plugin({urnSuffix: 'customId'})}); L.fact(`seed-${mode}`, c);
        const S = await L.session(c.u.mg, c); const it = {kind: 'issue', n: 1};
        try {
            await step(`${mode}-given`, () => X.give(S, it, 'i1', `${mode}-given`), S);
            await step(`${mode}-clear`, async () => { const w = await X.open(S, it); const r = await X.clear(S, 'OK', `${mode}-clear`); const tab = flat(await L.win(S).locator('[role="tab"][aria-selected="true"]').innerText()); await L.closeWindow(S); return {tabs: w.tabs, onTab: tab, ...r, reopened: await X.look(S, it, `${mode}-clear-reopened`)}; }, S);
            await step(`${mode}-clear-save`, async () => { const a = await X.run(S, it, `${mode}-again`, {}); await X.open(S, it); const r = await X.clear(S, 'OK', `${mode}-clear-2`); const save = await X.save(S, `${mode}-stale-save`); await L.closeWindow(S); return {assigned: a.reopened.urn, right: r.right.area, save, reopened: await X.look(S, it, `${mode}-stale-reopened`)}; }, S);
        } finally { L.fact(`${mode}-errors`, {crashes: S.crashes, asked: S.asked}); await S.close(); }
    }
};

// ================================================================================================== roles
parts.roles = async (app, L, X) => {
    const {step, isOJS, isOMP, isOPS} = L; if (isOPS) return;
    const keys = ['mg', 'ed', 'pe', 'se', 'le', 'au'];
    const c = await X.context('r', isOJS ? {issues: [{volume: 1, number: 1, year: 2026}, {volume: 1, number: 2, year: 2026}], plugins: X.plugin()} : {}, keys);
    const A = await L.submission(c, 'a', {participants: ['se', 'le']}); L.fact('seed', {c, A});
    const M = await L.session(c.u.mg, c);
    if (isOMP) await step('urn-setup', () => X.setUrn(M, {choice: 'default'}), M); else await step('issue-setup', () => X.toIssue(M, A, L.issueName(2)), M); await M.close();
    for (const k of [...keys, 'admin']) {
        const S = await L.session(k === 'admin' ? 'admin' : c.u[k], c);
        try {
            for (const it of X.items(A, 1)) {
                if (it.kind === 'issue' && ['se', 'le', 'au'].includes(k)) continue;
                await step(`${k}-${it.kind}`, async () => {
                    const item = {...it, author: k === 'au'}; const n = `${k}-${it.kind}`; const w = await X.open(S, item, `${n}-tab`); if (w.idTab === 'absent') return w; await L.closeWindow(S);
                    const a = await X.run(S, item, `${n}-assign`, {}); const o = {preview: w.area, controls: w.controls, save: a.save, assigned: a.reopened.area};
                    await X.open(S, item); const r = await X.clear(S, 'OK', `${n}-clear`); await L.closeWindow(S); return {...o, cleared: r.right.area, reopened: (await X.look(S, item, `${n}-after`)).area};
                }, S);
            }
        } finally { L.fact(`${k}-errors`, {crashes: S.crashes, asked: S.asked}); await S.close(); }
    }
};

// ================================================================================================== doi (OMP6)
parts.doi = async (app, L, X) => {
    const {step, isOMP} = L; if (!isOMP) return;
    for (const type of ['customPattern', 'default']) {
        const c = await X.context(type.slice(0, 2).toLowerCase(), {enableDois: true, doiPrefix: '10.1234', enabledDoiTypes: ['publication', 'representation', 'file'], doiCreationTime: 'never', doiSuffixType: type, ...(type === 'customPattern' ? {doiPublicationSuffixPattern: '%p.%m', doiRepresentationSuffixPattern: '%p.%m.%f', doiSubmissionFileSuffixPattern: '%p.%m.%f.%s'} : {})});
        const A = await L.submission(c, 'a', {extra: {published: true, publicationFormats: [{name: 'PDF', file: L.FILE, approved: true, available: true}]}}); L.fact(`seed-${type}`, {c, A});
        const S = await L.session(c.u.mg, c); const p = S.page;
        try {
            await step(`${type}-settings`, async () => { await p.goto(L.url(c, '/management/settings/distribution')); await idle(p); await p.locator('#dois-button').click(); await idle(p); await sleep(500); const s = await S.snap(`${type}-settings`); return {help: (s.text.main || '').match(/[^\n]*%f[^\n]*/g)}; }, S);
            await step(`${type}-assign`, async () => {
                await p.goto(L.url(c, '/dois')); await idle(p); await sleep(1500); await S.snap(`${type}-dois`);
                await p.locator('.listPanel__item, .doiListItem').first().getByRole('checkbox').first().check(); await p.getByRole('button', {name: /Bulk Actions/}).click(); await sleep(400); await S.snap(`${type}-bulk`);
                await p.getByRole('button', {name: /Assign DOIs/}).click(); await sleep(700); const q = p.getByRole('dialog').last(); const o = {question: flat(await q.innerText().catch(() => null), 400)}; await S.snap(`${type}-question`);
                await q.getByRole('button', {name: /Assign DOIs/}).click(); await sleep(2500); await idle(p); const s = await S.snap(`${type}-assigned`); o.notices = s.notices; o.dialog = flat(s.text.dialog, 400);
                await p.goto('about:blank'); await p.goto(L.url(c, '/dois')); await idle(p); await sleep(1500);
                const ex = p.locator('.listPanel__item, .doiListItem').first().locator('button.expander, button[aria-expanded]').first(); await ex.click().catch(() => {}); await sleep(600); await S.snap(`${type}-expanded`);
                o.boxes = await p.locator('.listPanel__item input[type="text"], .doiListItem input[type="text"]').evaluateAll((els) => els.map((e) => `${(e.closest('tr')?.innerText || '').replace(/\s+/g, ' ').trim()}: ${e.value}`));
                o.stored = L.sql(`select doi from dois where context_id = ${c.id} order by doi_id`).split('\n'); return o;
            }, S);
        } finally { L.fact(`${type}-errors`, {crashes: S.crashes, asked: S.asked}); await S.close(); }
    }
};

// ================================================================================================== lang (A7 in other languages)
parts.lang = async (app, L, X) => {
    const {step, isOJS} = L; if (!isOJS) return;
    const c = await X.context('g', {issues: [{volume: 1, number: 1, year: 2026}], plugins: X.plugin()}); L.fact('seed', c);
    const own = await ownServer(app); await give(); // the drive is on the copy: the fleet's lock goes back
    const codes = ['tr', 'az', 'ka', 'de', 'fr_CA', 'en']; const list = JSON.stringify(codes);
    try {
        sql(own.app, `update site set installed_locales = '${list}', supported_locales = '${list}'`);
        sql(own.app, `update journal_settings set setting_value = '${list}' where journal_id = ${c.id} and setting_name = 'supportedLocales'`);
        const {page, close} = await launch(own.app);
        try {
            await signIn(page, c.u.mg, {contextPath: c.path}); await idle(page);
            for (const code of codes) await step(code, async () => {
                await page.goto('about:blank'); await page.goto(own.app.url(`/index.php/${c.path}/${code}/manageIssues`)); await idle(page);
                const row = page.locator('tr.gridRow').filter({hasText: '(2026)'}).filter({visible: true}).first(); await row.locator('a.show_extras').click(); await sleep(400);
                await row.locator('xpath=following-sibling::tr[1]').locator('a.pkp_linkaction_edit').click(); const w = page.getByRole('dialog').last(); await expect(w.getByRole('tab').nth(3)).toBeVisible({timeout: T}); await idle(page); await sleep(600);
                await w.getByRole('tab').nth(3).click(); const f = page.locator('#publicIdentifiersForm'); await expect(f).toBeVisible({timeout: T}); await idle(page);
                const o = {lang: await page.locator('html').getAttribute('lang'), area: flat(await f.locator('[id^="pubIdURNFormArea"]').innerText(), 600), label: await f.locator('input[name="assignURN"]').evaluate((e) => e.closest('li, label, div').innerText)};
                record(`lang-${code}`, {...(await screen(page)), read: o}); await shot(page, `lang-${code}`).catch(() => {}); return o;
            });
        } finally { await close(); }
    } finally { await own.close(); }
};

// ================================================================================================== ops (control)
parts.ops = async (app, L, X) => {
    const {step, isOPS} = L; if (!isOPS) return;
    const c = await X.context('p', {enablePublisherId: ALL.ops}); const A = await L.submission(c, 'a'); L.fact('seed', {c, A}); const S = await L.session(c.u.mg, c);
    try { await step('galley', () => X.look(S, {kind: 'galley', sub: A}, 'galley'), S); } finally { errors(L, S); await S.close(); }
};

forEachApp(async (app) => {
    if (!parts[PART]) throw new Error(`PART is one of: ${Object.keys(parts).join(', ')}`);
    appName = app.name; await take();
    try {
        const L = make(app, PART, K); const X = extend(app, L);
        if (STEPS) { const st = L.step; L.step = (k, fn, S) => (STEPS.some((x) => k.startsWith(x)) || /setup/.test(k) ? st(k, fn, S) : Promise.resolve(null)); }
        await parts[PART](app, L, X);
        console.log(`[${app.name} ${PART}] done; FAILED:`, Object.entries(L.facts).filter(([, v]) => v && v.FAILED).map(([k, v]) => `${k}: ${v.FAILED.slice(0, 200)}`));
    } finally { await give(); }
});
