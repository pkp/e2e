// U44 on stable-3_5_0, claim check chunk K5: who reaches and saves what, per role; page tags, JATS XML, exports, Activity Log
// (spec lines/stable-3_5_0/docs/specs/U44-identifiers.md: Purpose, Actors & permissions, Side effects, Cross-feature; register A9,
// OJS2, retired A1; notes a to i, q1, q2, q19, t1 (roles), t2, t3, t6).
//
// Needs ../K1/lib.js (openers of the item windows). Every part seeds its own scratch contexts (tag u44k5<part>…), so parts run in
// any order and side by side; PART= names one or several (comma), default all that the app has:
//   reach    all: Settings › Workflow › "Metadata" and Website › "Plugins" per role, both saved; "Permit changes to Settings" off;
//            a Site Administrator with a manager role, with a lower one alone, with none (their role rows changed by sql on the scratch context)
//   ids      OJS OMP: the article's "Identifiers" page per role and stage (t2, A9), before and after publishing, the three suffix
//            choices, the plugin off, the Author's view, the "DOIs" page per role
//   meta     all: the Metadata page's "Publisher ID" per role; the Author with and without the permission, before and after publishing
//   galley   OJS: the galley tab per role, before and after publishing; OPS: t3 (nothing posted, version 1 posted, version 2, scheduled)
//   press    OMP: chapter, format and file windows per role, before and after publishing, on a second version
//   issue    OJS: the issue tab, "Clear Issue Objects URNs" and the issue galley form per role
//   log      all: the Activity Log, emails and tasks around every identifier save and "Clear"
//   tags     all: "DC.Identifier.URN" and "citation_urn" with the two plugins on and off, and with the URN plugin off
//   jats     OJS: t6
//   issueadmin OJS: the issue's tab and the issue galley's form for a Site Administrator without a manager role (role rows by sql)
//   exp      all: which exports carry a publisher ID and a URN (Native XML, PubMed, DataCite, Crossref, OAI-PMH; the two
//            agencies' files are read with agency-xml.php, as "Export DOIs" stops at the schema check on a test install)
//
// Run (each app twice, PROBE_RUN=s1 then s2, on the feature's scenario fleet), parts through bin/par.sh, at most three an app:
//   PART=ids PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U44-stable-3_5_0 PROBE_AGENT=ccK5 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U44-stable-3_5_0/K5/k5.js
// Facts: facts-<part>-<run>-<app>.json; screens <part>-<label>-<run>-<app>.json / .png; a step that died reads "FAILED".
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const kit = require('../../../probe');
const {forEachApp, launch, screen, record, idle, tag, sql, outFile} = kit;
const {expect} = require('@playwright/test');
const {make, T, PREFIX, sleep, flat} = require('../K1/lib.js');

const PARTS = {ojs: ['reach', 'ids', 'meta', 'galley', 'issue', 'issueadmin', 'log', 'tags', 'jats', 'exp'], omp: ['reach', 'ids', 'meta', 'press', 'log', 'tags', 'exp'], ops: ['reach', 'meta', 'galley', 'log', 'tags', 'exp']};
const RESOLVER = 'https://nbn-resolving.de/';
const DECIDED = ['skipExternalReview', 'sendToProduction'];
const vol = (n) => `Vol. 1 No. ${n} (2026)`;
const slug = (s) => s.replace(/[^a-z0-9]+/gi, '-').toLowerCase();

forEachApp(async (app) => {
    const wanted = (process.env.PART || 'all').split(',');
    for (const part of PARTS[app.name]) if (wanted.includes('all') || wanted.includes(part)) await run(app, part);
});

async function run(app, part) {
    const L = make(app, part, kit);
    const {isOJS, isOMP, isOPS, FILE, step, fact, session, url, openPage, openTab, pressTab, readTab, pressSave, closeWindow, idForm, idBox, win, page_} = L;
    const {IssuesPage, UrnPluginSettings, IdentifiersPage} = page_('shared/playwright/pages/IdentifiersPages.js');
    const KINDS = isOJS ? {Issues: 'Issue', Articles: 'Publication', Galleys: 'Representation'} : {Monographs: 'Publication', Chapters: 'Chapter', 'Publication Formats': 'Representation', Files: 'SubmissionFile'};
    const ALLK = Object.keys(KINDS), ARTICLE = isOJS ? 'Articles' : 'Monographs';
    const plugin = (kinds, more = {}) => (isOPS ? {} : {plugins: {urnpubidplugin: {enabled: true, settings: {urnPrefix: PREFIX, urnResolver: RESOLVER, urnNamespace: 'urn:nbn:de', urnSuffix: 'default', urnCheckNo: false, ...Object.fromEntries(ALLK.map((k) => [`enable${KINDS[k]}URN`, kinds.includes(k)])), ...more}}}});

    // ---------------------------------------------------------------- seeding
    const ROLE = {mg: 'manager', ed: 'editor', pe: 'productionEditor', se: 'sectionEditor', sn: 'sectionEditor', le: 'layoutEditor', lp: 'layoutEditor', cp: 'copyeditor', pr: 'proofreader', ds: 'designer', fc: 'funding', au: 'author', rd: 'reader', sm: 'subscriptionManager', eb: 'editorialBoardMember', mx: 'settingsless'};
    const NAME = {mg: 'Mia Manager', ed: 'Edo Editor', pe: 'Pia Production', se: 'Sol Section', sn: 'Sam Nopermit', le: 'Lev Layout', lp: 'Lea Permitted', cp: 'Cora Copyeditor', pr: 'Per Proofreader', ds: 'Dia Designer', fc: 'Fay Funding', au: 'Ada Author', rd: 'Rea Reader', sm: 'Sub Manager', eb: 'Eve Board', mx: 'Max Settingsless'};
    async function ctx(key, spec = {}, roles = ['mg', 'au']) {
        const t = tag(`u44k5${part}${key}`);
        const r = await app.api.createContext({
            tag: t, context: {name: `U44 K5 ${t}`, acronym: isOMP ? 'PKP' : 'JPK', contactName: 'K5 Contact', contactEmail: `${t}c@mail.test`},
            users: roles.map((k) => ({username: `${t}${k}`, roles: [ROLE[k]], givenName: NAME[k].split(' ')[0], familyName: NAME[k].split(' ')[1], email: `${t}${k}@mail.test`})),
            ...(roles.includes('mx') ? {customRoles: [{key: 'settingsless', level: 'manager', name: 'Settingsless manager', abbrev: 'SLM'}]} : {}),
            ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), ...spec,
        });
        return {t, path: r.path || t, id: r.contextId, issues: r.issues || [], u: {...Object.fromEntries(roles.map((k) => [k, `${t}${k}`])), admin: 'admin'}};
    }
    const PERMIT = {se: true, sn: false, lp: true, le: false};
    const people = (c, ks) => ({participants: ks.map((k) => ({username: c.u[k], role: ROLE[k], ...(k in PERMIT ? {canChangeMetadata: PERMIT[k]} : {})}))});
    async function sub(c, k, spec = {}) {
        const title = `K5 ${k.toUpperCase()} ${c.t}`;
        const r = await app.api.createSubmission({tag: `${c.t}${k}`, context: c.path, submitter: c.u.au, title, ...(isOPS ? {} : {decisions: DECIDED}), ...spec});
        return {id: r.submissionId, pub: r.publicationId, title, galleys: r.galleys};
    }
    const issues = (...n) => (isOJS ? {issues: n.map((x) => ({volume: 1, number: x, year: 2026, published: x === 2}))} : {});
    const galley = (...labels) => ({galleys: labels.map((label) => ({label, file: FILE}))});
    const book = {chapters: [{title: 'Chapter One'}], publicationFormats: [{name: 'PDF', file: FILE, approved: false, available: false}]};
    const items = isOMP ? book : galley('PDF');

    const open = [];
    const as = async (k, c, opt) => { const S = await session(c.u[k] || k, c, opt); open.push(S); return S; };
    /** One role's turn in its own browser, closed after. */
    const turn = (label, k, c, fn) => step(label, async () => { const S = await as(k, c); try { const r = await fn(S); return {...r, ...(S.crashes.length ? {crashes: S.crashes} : {}), ...(S.asked.length ? {asked: S.asked} : {})}; } catch (e) { await S.snap(`${slug(label)}-FAILED`).catch(() => {}); throw e; } finally { await S.close().catch(() => {}); } });
    const screenText = async (S, name) => { const s = await S.snap(name); return flat(s.text.main || s.aria, 260); };

    // ---------------------------------------------------------------- the workflow's side menu and the "Identifiers" page
    const menuOf = async (S) => (await S.frame.menuEntries()).map((e) => `${'  '.repeat(e.level - 1)}${e.label}`);
    async function openWf(S, s, {author = false} = {}) {
        await S.page.goto('about:blank');
        if (author) await S.frame.gotoAuthor(s.id); else await S.frame.gotoEditorial(s.id);
        await idle(S.page); await sleep(500);
    }
    const idsPage = (S) => new IdentifiersPage(S.page, S.frame);
    async function readIds(S, name) {
        const p = idsPage(S); await idle(S.page); await sleep(400);
        const save = p.saveButton(); const has = (await p.box().count()) > 0;
        const out = {heading: flat(await S.frame.heading().innerText().catch(() => null)), box: has, value: has ? await p.box().inputValue() : null, typeable: has ? await p.box().isEditable() : null,
            buttons: has ? await p.field().getByRole('button').evaluateAll((b) => b.map((x) => `${x.innerText.trim()}${x.disabled ? ' (greyed)' : ''}`)) : [],
            save: (await save.count()) ? ((await save.isEnabled()) ? 'enabled' : 'greyed') : 'absent', text: flat(await S.frame.primaryColumn().innerText().catch(() => null), 350)};
        if (name) await S.snap(name, {read: out});
        return out;
    }
    async function openIds(S, s, name) {
        await openPage(S, s, 'Identifiers');
        await expect(idsPage(S).box()).toBeVisible({timeout: 8000}).catch(() => {});
        return readIds(S, name);
    }
    /** A participant's try on the page: "Assign", what it sends, the page left and opened again; a saver also saves, then clears. */
    async function tryIds(S, s, name) {
        const p = idsPage(S); const o = {arrives: await openIds(S, s, `${name}-page`)};
        const assign = p.assignButton();
        if (!(await assign.count())) return o;
        const sent = []; const on = (r) => { if (/\$\$\$call|\/api\//.test(r.url())) sent.push(`${r.method()} ${flat(r.url().replace(/^https?:\/\/[^/]+/, ''), 120)}`); }; S.page.on('request', on);
        await assign.click(); await sleep(1200); S.page.off('request', on);
        o.assigned = await readIds(S, `${name}-assigned`); o.sentByAssign = sent;
        const asked = S.asked.length;
        await S.frame.selectPage('Metadata'); await idle(S.page); await S.frame.selectPage('Identifiers'); await sleep(300);
        o.pageLeft = {value: (await readIds(S, null)).value, asked: S.asked.slice(asked)};
        o.reopened = (await openIds(S, s, `${name}-reopened`)).value;
        if (o.assigned.save === 'enabled') {
            await assign.click(); await p.save(); await idle(S.page); o.savedThenReloaded = (await openIds(S, s, `${name}-saved`)).value;
            await p.clearButton().click(); await sleep(300); o.cleared = await readIds(S, `${name}-cleared`); await p.save(); await idle(S.page); o.clearedThenReloaded = (await openIds(S, s, `${name}-cleared-saved`)).value;
        }
        return o;
    }
    const {PublishScreen} = isOPS ? {} : page_(`apps/${app.name}/playwright/pages/PublishSchedulePages.js`);
    async function toIssue(S, s, n) { const f = new PublishScreen(S.page, S.c.path); await openPage(S, s, 'Title & Abstract'); await f.openIssuePage(); await f.assignIssueOnPage('Assign to Issue', vol(n)); await idle(S.page); }
    async function assignUrn(S, s, version) { await openPage(S, s, 'Identifiers', {version}); const p = idsPage(S); await expect(p.assignButton()).toBeVisible({timeout: T}); await p.assignButton().click(); await p.save(); await idle(S.page); return p.box().inputValue(); }
    async function publish(S, s) {
        if (!isOJS) return L.publish(S, s);
        const f = new PublishScreen(S.page, S.c.path); await openPage(S, s, 'Title & Abstract');
        const label = (await f.controlsRight().getByRole('button').allInnerTexts()).map((x) => x.trim()).find((x) => /^(Schedule For Publication|Publish)$/.test(x));
        await f.publishingControl(label).click(); await sleep(1500); await idle(S.page);
        if (await f.issueWindow().count()) { await f.pickIssue(vol(2)); await f.saveIssueWindow(); }
        await expect(f.confirmationBody()).toBeVisible({timeout: T}); await f.confirmPublishing('Publish'); await idle(S.page);
        return flat(await f.controlsLeft().innerText(), 200);
    }

    // ---------------------------------------------------------------- an item's window as a role
    const label = (it) => slug(`${it.kind}${it.version ? `-v${it.version}` : ''}`);
    /** The window opened, read, `pid` typed and saved where the box can be typed in, and read again. */
    async function tryItem(S, it, pid, name) {
        const n = `${name}-${label(it)}`; const o = await openTab(S, it, n); const out = {rowMenu: o.rowMenu, tabs: o.tabs, title: o.title, value: o.value, editable: o.editable, controls: o.controls, text: flat(o.text, 420)};
        if (o.idTab === 'absent') { out.idTab = 'absent'; if (o.tabs) await closeWindow(S); return out; }
        const save = idForm(S).getByRole('button', {name: 'Save', exact: true}); out.save = (await save.count()) ? ((await save.isEnabled()) ? 'enabled' : 'greyed') : 'absent';
        if (o.editable) { await idBox(S).fill(pid); await idBox(S).blur(); }
        if (out.save === 'enabled') { out.pressed = await pressSave(S, `${n}-save`); out.pressed.after = out.pressed.after && flat(out.pressed.after.text, 400); }
        await closeWindow(S);
        const re = await openTab(S, it, `${n}-reopened`); out.reopened = re.value; out.reopenedText = flat(re.text, 420); await closeWindow(S);
        return out;
    }
    /** The open tab's "Clear", its question answered "OK". */
    async function clearUrn(S, name) {
        const c = idForm(S).getByRole('link', {name: 'Clear', exact: true}); if (!(await c.count())) return 'not offered';
        await c.click(); const q = S.page.getByRole('dialog').filter({hasText: 'Are you sure you wish to delete the existing URN?'}).last(); await expect(q).toBeVisible({timeout: T});
        const sent = S.page.waitForResponse((r) => /clear-pub-id/.test(r.url()), {timeout: T}).catch(() => null);
        await q.getByRole('button', {name: 'OK', exact: true}).click(); const r = await sent; await idle(S.page); await sleep(900); await S.snap(name); return r && r.status();
    }

    // ---------------------------------------------------------------- the plugins list
    async function setPlugin(S, id, want) {
        await S.page.goto(url(S.c, '/management/settings/website')); await S.page.locator('#plugins-button').click();
        const row = S.page.locator(`#pluginGridContainer tr.gridRow[id$="-row-${id}"]`); await expect(row).toBeVisible({timeout: T}); await idle(S.page);
        const box = row.getByRole('checkbox').first(); const before = await box.isChecked(); if (before === want) return {before, after: before};
        const done = S.page.waitForResponse((r) => /settings-plugin-grid\/(enable|disable)/.test(r.url()), {timeout: T}); await box.click();
        if (!want) { const q = S.page.getByRole('dialog').filter({hasText: 'Are you sure you want to disable this plugin?'}).last(); await expect(q).toBeVisible({timeout: T}); await q.getByRole('button', {name: 'OK', exact: true}).click(); }
        await done; await idle(S.page); await expect(row.getByRole('checkbox').first()).toBeChecked({checked: want, timeout: T}); return {before, after: want};
    }

    try {
        // ================================================================ reach
        if (part === 'reach') {
            const roles = isOPS ? ['mg', 'mx', 'se', 'eb', 'au'] : ['mg', 'ed', 'pe', 'mx', 'se', 'le', 'au'];
            const c = await ctx('a', {...plugin(ALLK), ...issues(1)}, roles);
            const two = isOPS ? null : await ctx('b', {roles: {editor: {permitSettings: false}, productionEditor: {permitSettings: false}}, ...plugin(ALLK)}, ['mg', 'ed', 'pe']);
            const FIRST = isOMP ? 'publication' : 'galley';
            const visit = async (S, name, {save = true} = {}) => {
                const o = {}; const p = S.page;
                const r = await p.goto(url(S.c, '/management/settings/workflow')); await idle(p);
                o.settingsMenu = await p.locator('nav').first().innerText().then((t) => /Settings/.test(t)).catch(() => null);
                if (await p.locator('#metadata-button').count()) {
                    const b = await L.openSettings(S, `${name}-workflow`); o.boxes = b.boxes; o.text = b.text;
                    if (save) { const v = await L.saveSettings(S, [FIRST], `${name}-workflow-saved`); o.saved = {status: v.status, inline: v.inline, stored: v.stored}; const w = await L.saveSettings(S, []); o.unticked = {status: w.status, stored: w.stored}; }
                } else o.workflow = {status: r.status(), text: await screenText(S, `${name}-workflow`)};
                await p.goto(url(S.c, '/management/settings/website')); await idle(p);
                if (!(await p.locator('#plugins-button').count())) { o.website = await screenText(S, `${name}-website`); return o; }
                await p.locator('#plugins-button').click(); await expect(p.locator('#pluginGridContainer tr.gridRow').nth(5)).toBeVisible({timeout: T}); await idle(p); await sleep(400);
                o.publicIds = await p.locator('#pluginGridContainer tr.gridRow[id*="-category-pubIds-row-"]').evaluateAll((els) => els.map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 120), ticked: e.querySelector('input[type=checkbox]')?.checked ?? null, greyed: e.querySelector('input[type=checkbox]')?.disabled ?? null})));
                await S.snap(`${name}-plugins`, {publicIds: o.publicIds});
                if (isOPS) return o;
                const u = new UrnPluginSettings(p, S.c.path); const arrow = u.row().locator('a.show_extras');
                if (await arrow.count()) { await arrow.click(); await sleep(600); o.rowLinks = (await p.locator('#pluginGridContainer tr[id$="-row-urnpubidplugin"] + tr a').filter({visible: true}).allInnerTexts()).map((x) => x.trim()).filter(Boolean); await S.snap(`${name}-plugins-row`); }
                if (!save) return o;
                if (!(o.rowLinks || []).includes('Settings')) { // a Site Administrator without a manager role: the box pressed, the question answered, the answer and the state read
                    await u.openPlugins(); const box = u.enabledBox(); o.urnBox = {ticked: await box.isChecked(), greyed: await box.isDisabled()}; const sent = p.waitForResponse((x) => /settings-plugin-grid\/disable/.test(x.url()), {timeout: T}).catch(() => null); await box.click();
                    const q = p.getByRole('dialog').filter({hasText: 'Are you sure you want to disable this plugin?'}).last(); await expect(q).toBeVisible({timeout: T}); await q.getByRole('button', {name: 'OK', exact: true}).click(); const d = await sent; o.disable = d && {status: d.status(), body: flat(await d.text(), 300)}; await sleep(3000);
                    o.windowStays = (await q.count()) > 0; const s = await S.snap(`${name}-disable`); o.notices = s.notices; o.dialog = flat(s.text.dialog, 200); await u.openPlugins(); o.urnBoxAfterReload = await u.enabledBox().isChecked(); return o;
                }
                await u.openPlugins(); await u.setEnabled(false); await u.setEnabled(true); o.offAndOn = true;
                if ((o.rowLinks || []).includes('Settings')) { await u.openPlugins(); await u.openSettings(); await u.prefixBox().fill('urn:nbn:de:1111-'); await u.saveAccepted(); await u.openPlugins(); await u.openSettings(); o.prefixKept = await u.prefixBox().inputValue(); const q = await u.pressReassign(); await S.snap(`${name}-reassign`); const done = p.waitForResponse((x) => /clearPubIds|\/manage\b/.test(x.url()), {timeout: T}).catch(() => null); await q.getByRole('button', {name: 'OK', exact: true}).click(); const d = await done; o.reassign = d && d.status(); await idle(p); }
                return o;
            };
            for (const k of roles) await turn(k, k, c, (S) => visit(S, k));
            if (two) for (const k of ['ed', 'pe']) await turn(`${k} without "Permit changes to Settings"`, k, two, (S) => visit(S, `${k}-nopermit`));
            await turn('admin with a manager role', 'admin', c, (S) => visit(S, 'admin-manager'));
            await turn('Settings › Workflow left with a box changed and unsaved', 'mg', c, async (S) => {
                await L.openSettings(S); const b = L.pidGroup(S).getByRole('checkbox').first(); const before = await b.isChecked(); await b.click();
                await S.page.locator('#components-button, #disableSubmissions-button').first().click(); await sleep(600); await S.snap('left-other-tab'); await S.page.locator('#metadata-button').click(); await sleep(500); const back = await b.isChecked();
                await S.page.goto(url(c, '/management/settings/website')); await idle(S.page); const again = await L.openSettings(S, 'left-returned'); return {before, afterTabSwitch: back, afterLeaving: again.boxes};
            });
            // a Site Administrator without a manager role
            const s = await sub(c, 'a', items);
            const groups = sql(app, `select ug.user_group_id || '|' || ug.role_id from user_user_groups uug join user_groups ug on ug.user_group_id = uug.user_group_id join users u on u.user_id = uug.user_id where u.username = 'admin' and ug.context_id = ${Number(c.id)}`);
            const low = sql(app, `select user_group_id from user_groups where context_id = ${Number(c.id)} and role_id = 4097 order by user_group_id limit 1`).trim();
            fact('admin role rows', {groups, low});
            sql(app, `delete from user_user_groups where user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${Number(c.id)})`);
            sql(app, `insert into user_user_groups (user_id, user_group_id, date_start) select user_id, ${Number(low)}, now() - interval '1 day' from users where username = 'admin'`);
            await turn('admin with a lower role alone', 'admin', c, (S) => visit(S, 'admin-lower'));
            const workflow = async (S, name) => { const opened = await openWf(S, s).then(() => true, () => false); if (!opened) return {opened, url: S.page.url().replace(/^https?:\/\/[^/]+/, ''), text: await screenText(S, name)}; await sleep(1500); const o = {url: S.page.url().replace(/^https?:\/\/[^/]+/, ''), menu: (await S.frame.menu().getByRole('link').allInnerTexts().catch(() => [])).map((x) => x.trim()), panel: flat(await S.frame.dialog().innerText(), 400)}; await S.snap(name); if (isOJS) { const r = await S.page.goto(url(c, '/manageIssues')); await idle(S.page); o.issues = {status: r.status(), text: await screenText(S, `${name}-issues`)}; } return o; };
            await turn('admin with a lower role alone: the workflow', 'admin', c, (S) => workflow(S, 'admin-lower-workflow'));
            sql(app, `delete from user_user_groups where user_id = (select user_id from users where username = 'admin') and user_group_id = ${Number(low)}`);
            await turn('admin with no role', 'admin', c, (S) => visit(S, 'admin-none'));
            await turn('admin with no role: the workflow', 'admin', c, (S) => workflow(S, 'admin-none-workflow'));
        }

        // ================================================================ ids
        if (part === 'ids') {
            const roles = ['mg', 'ed', 'pe', 'se', 'sn', 'le', 'lp', 'cp', 'pr', 'ds', 'fc', 'au'];
            const c = await ctx('a', {...plugin([ARTICLE]), ...issues(1, 2)}, roles);
            const p = await sub(c, 'p', {...items, ...people(c, ['pe', 'se', 'sn', 'le', 'lp', 'pr', 'ds'])});
            const s = await sub(c, 's', {decisions: [], ...people(c, ['se', 'sn', 'le', 'cp', 'fc'])});
            const r = await sub(c, 'r', {decisions: ['sendExternalReview'], ...people(c, ['se', 'le', 'fc'])});
            const e = await sub(c, 'e', {decisions: ['skipExternalReview'], ...people(c, ['se', 'le', 'cp', 'lp'])});
            await turn('mg prepares', 'mg', c, async (S) => { if (isOJS) for (const x of [p, s, r, e]) await toIssue(S, x, x === p ? 2 : 1); await openWf(S, p); await S.snap('mg-menu'); return {menu: await menuOf(S)}; });
            const at = {Production: [p, ['mg', 'ed', 'pe', 'admin', 'se', 'lp', 'sn', 'le', 'pr', 'ds']], Submission: [s, ['ed', 'se', 'sn', 'le', 'cp', 'fc']], Review: [r, ['se', 'le', 'fc']], Copyediting: [e, ['se', 'cp', 'le', 'lp']]};
            for (const [stage, [x, ks]] of Object.entries(at)) for (const k of ks) await turn(`${stage}: ${k}`, k, c, async (S) => {
                await openWf(S, x); const m = await menuOf(S); await S.snap(`${stage}-${k}-menu`.toLowerCase(), {menu: m});
                const o = {menu: m, group: m.includes('Publication'), listed: m.includes('  Identifiers')};
                if (!o.listed) { o.primary = flat(await S.frame.primaryColumn().innerText().catch(() => null), 200); o.dialogs = (await S.page.getByRole('dialog').count()); return o; }
                return {...o, ...(await tryIds(S, x, `${stage}-${k}`.toLowerCase()))};
            });
            await turn('the Author\'s view', 'au', c, async (S) => {
                await openWf(S, p, {author: true}); const o = {menu: await menuOf(S)}; await S.snap('author-menu');
                await S.page.goto('about:blank'); await S.page.goto(url(c, `/dashboard/mySubmissions?workflowSubmissionId=${p.id}&workflowMenuKey=publication_identifiers`)); await idle(S.page); await sleep(1500); o.typedAuthorAddress = {heading: flat(await S.frame.heading().innerText().catch(() => null)), text: await screenText(S, 'author-typed-own')};
                await S.page.goto('about:blank'); await S.page.goto(url(c, `/dashboard/editorial?workflowSubmissionId=${p.id}&workflowMenuKey=publication_identifiers`)); await idle(S.page); await sleep(1000); o.typedEditorialAddress = {text: await screenText(S, 'author-typed-editorial'), url: S.page.url().replace(/^https?:\/\/[^/]+/, '')}; return o;
            });
            for (const k of ['mg', 'se', 'le', 'au']) await turn(`the "DOIs" page: ${k}`, k, c, async (S) => { await S.page.goto(url(c, '/dois')); await idle(S.page); await sleep(800); return {url: S.page.url().replace(/^https?:\/\/[^/]+/, ''), text: await screenText(S, `dois-${k}`)}; });
            await turn('published', 'mg', c, async (S) => { const o = {status: await publish(S, p)}; return o; });
            for (const k of ['mg', 'se', 'sn', 'le', 'lp']) await turn(`published: ${k}`, k, c, async (S) => { await openWf(S, p); const m = await menuOf(S); await S.snap(`published-${k}-menu`); if (!m.includes('  Identifiers')) return {menu: m}; return {listed: true, ...(await tryIds(S, p, `published-${k}`))}; });
            await turn('plugin off', 'mg', c, async (S) => { await setPlugin(S, 'urnpubidplugin', false); await openWf(S, p); const m = await menuOf(S); await S.snap('off-mg-menu'); return {menu: m, page: m.includes('  Identifiers') ? await openIds(S, p, 'off-mg-page') : null}; });
            for (const k of ['se', 'le']) await turn(`plugin off: ${k}`, k, c, async (S) => { await openWf(S, p); const m = await menuOf(S); await S.snap(`off-${k}-menu`); return {menu: m, page: m.includes('  Identifiers') ? await openIds(S, p, `off-${k}-page`) : null}; });
            // the other two suffix choices, for a participant who may not edit
            for (const [k, more] of [['customId', {urnSuffix: 'customId', urnCheckNo: isOJS}], ['pattern', {urnSuffix: 'pattern', urnPublicationSuffixPattern: isOJS ? '%j.%a' : '%p.%m'}]]) {
                const d = await ctx(k === 'customId' ? 'c' : 'o', plugin([ARTICLE], more), ['mg', 'le', 'sn', 'au']); const x = await sub(d, 'x', people(d, ['le', 'sn']));
                for (const w of ['le', 'sn']) await turn(`${k}: ${w}`, w, d, async (S) => {
                    if (k === 'pattern') return tryIds(S, x, `${k}-${w}`);
                    const o = {arrives: await openIds(S, x, `${k}-${w}-page`)}; const g = idsPage(S);
                    if (o.arrives.typeable) { await g.box().fill(`${PREFIX}typed`); await g.box().blur(); await sleep(400); o.typed = await readIds(S, `${k}-${w}-typed`); if (o.typed.buttons.includes('Add Check Number')) { await g.addCheckNumberButton().click(); await sleep(400); o.checkNumber = (await readIds(S, `${k}-${w}-check`)).value; } o.reopened = (await openIds(S, x, `${k}-${w}-reopened`)).value; }
                    return o;
                });
            }
        }

        // ================================================================ meta
        if (part === 'meta') {
            const roles = isOPS ? ['mg', 'se', 'sn', 'au'] : ['mg', 'ed', 'pe', 'se', 'sn', 'le', 'lp', 'cp', 'au'];
            const who = isOPS ? ['se', 'sn'] : ['pe', 'se', 'sn', 'le', 'lp'];
            const spec = {enablePublisherId: ['publication'], ...issues(1, 2)};
            const c = await ctx('y', {...spec, roles: {author: {permitMetadataEdit: true}}}, roles), d = await ctx('n', {...spec, roles: {author: {permitMetadataEdit: false}}}, ['mg', 'au']), z = await ctx('d', spec, ['mg', 'au']);
            const p = await sub(c, 'p', people(c, who)), q = await sub(d, 'q'), w = await sub(z, 'w');
            const tryMeta = async (S, x, pid, name, opt = {}) => {
                const o = await L.openMeta(S, x, `${name}-page`, opt); delete o.labels; if (!o.present) return o;
                if (o.saveEnabled) { const v = await L.saveMeta(S, pid, `${name}-saved`); o.saved = {status: v.status, saved: v.saved, errors: v.errors}; o.reopened = (await L.openMeta(S, x, `${name}-reopened`, opt)).value; return o; }
                if (o.editable) { await L.metaBox(S).fill(pid); await L.metaBox(S).blur(); await sleep(300); o.typed = {box: await L.metaBox(S).inputValue(), saveEnabled: await L.metaSave(S).isEnabled()}; await S.snap(`${name}-typed`); o.reopened = (await L.openMeta(S, x, null, opt)).value; } return o;
            };
            const ks = isOPS ? ['mg', 'admin', 'se', 'sn'] : ['mg', 'ed', 'pe', 'admin', 'se', 'lp', 'sn', 'le'];
            for (const k of ks) await turn(k, k, c, (S) => tryMeta(S, p, `pid-${k}1`, k));
            await turn('Author, permission ticked', 'au', c, (S) => tryMeta(S, p, 'pid-au1', 'au-permitted', {author: true}));
            await turn('Author, permission unticked', 'au', d, (S) => tryMeta(S, q, 'pid-au2', 'au-unpermitted', {author: true}));
            await turn('Author, the install\'s own setting', 'au', z, (S) => tryMeta(S, w, 'pid-au3', 'au-default', {author: true}));
            await turn('published', 'mg', c, async (S) => ({status: await publish(S, p)}));
            await turn('Author, permission ticked, published', 'au', c, (S) => tryMeta(S, p, 'pid-au4', 'au-published', {author: true}));
            for (const k of isOPS ? ['mg', 'se', 'sn'] : ['mg', 'se', 'lp', 'sn', 'le']) await turn(`published: ${k}`, k, c, (S) => tryMeta(S, p, `pid-${k}2`, `published-${k}`));
        }

        // ================================================================ galley
        if (part === 'galley' && isOJS) {
            const c = await ctx('', {enablePublisherId: ['galley'], ...issues(1, 2), ...plugin(['Galleys'], {urnSuffix: 'pattern', urnRepresentationSuffixPattern: '%j.%g'})}, ['mg', 'ed', 'pe', 'se', 'sn', 'le', 'lp', 'pr', 'ds', 'cp', 'au']);
            const p = await sub(c, 'p', {...galley('PDF'), ...people(c, ['pe', 'se', 'sn', 'le', 'lp', 'pr', 'ds', 'cp'])}); const it = {kind: 'galley', sub: p};
            await turn('refusals say why (retired A1)', 'mg', c, async (S) => { const o = {}; for (const v of ['123', 'a/b']) { await openTab(S, it, null); await idBox(S).fill(v); await idBox(S).blur(); const q = await pressSave(S, `refused-${slug(v)}`); o[v] = {closed: q.windowClosed, text: q.after && flat(q.after.text, 260)}; await closeWindow(S); } return o; });
            for (const k of ['mg', 'ed', 'pe', 'admin', 'se', 'sn', 'le', 'lp', 'pr', 'ds']) await turn(k, k, c, async (S) => { const o = await tryItem(S, it, `pid-${k}`, k); await openTab(S, it, null); o.clear = await clearUrn(S, `${k}-clear`); await closeWindow(S); const re = await openTab(S, it, `${k}-after-clear`); o.afterClear = flat(re.text, 300); await closeWindow(S); return o; });
            await turn('cp at Production', 'cp', c, async (S) => { await openWf(S, p); await S.snap('cp-menu'); return {menu: await menuOf(S)}; });
            await turn('the Author', 'au', c, async (S) => { const o = await L.openWindow(S, {...it, author: true}); await S.snap('author-galleys'); return {...o, text: flat(await S.frame.primaryColumn().innerText(), 200)}; });
            await turn('published', 'mg', c, async (S) => ({status: await publish(S, p)}));
            for (const k of ['mg', 'se', 'sn', 'le', 'pr']) await turn(`published: ${k}`, k, c, (S) => tryItem(S, it, `pid-${k}-p`, `published-${k}`));
            await turn('published: the Author', 'au', c, async (S) => L.openWindow(S, {...it, author: true}));
        }
        if (part === 'galley' && isOPS) {
            const c = await ctx('y', {enablePublisherId: ['galley']}, ['mg', 'se', 'sn', 'eb', 'au']), d = await ctx('n', {enablePublisherId: ['galley'], roles: {author: {permitMetadataEdit: false}}}, ['mg', 'au']);
            const who = people(c, ['se', 'sn']); const future = `${new Date().getFullYear() + 2}-03-04`;
            const n = await sub(c, 'n', {...galley('PDF'), ...who}), v = await sub(c, 'v', {...galley('PDF'), ...who}), f = await sub(c, 'f', {...galley('PDF'), ...who, published: true, datePublished: future}), q = await sub(d, 'q', galley('PDF'));
            await turn('mg prepares', 'mg', c, async (S) => { const o = {posted: await publish(S, v)}; await L.newVersion(S, v); await openPage(S, v, 'Galleys'); await S.snap('prepared-v'); o.versionTwo = flat(await S.frame.controlsLeft().innerText(), 200); await openPage(S, f, 'Galleys'); o.scheduled = flat(await S.frame.controlsLeft().innerText(), 200); await S.snap('prepared-f'); return o; });
            const states = {'nothing posted': {sub: n}, 'posted version 1': {sub: v, version: 1}, 'unposted version 2': {sub: v, version: 2}, scheduled: {sub: f}};
            for (const k of ['au', 'sn', 'se', 'mg', 'admin']) for (const [st, x] of Object.entries(states)) await turn(`${k}: ${st}`, k, c, (S) => tryItem(S, {kind: 'galley', ...x, author: k === 'au'}, `pid-${k}-${slug(st)}`, `${k}-${slug(st)}`));
            await turn('au without the permission: nothing posted', 'au', d, (S) => tryItem(S, {kind: 'galley', sub: q, author: true}, 'pid-au-q', 'au-unpermitted'));
            await turn('Author: the list\'s other controls', 'au', c, async (S) => { const o = {}; for (const [st, x] of Object.entries(states)) { await openPage(S, x.sub, 'Galleys', {version: x.version, author: true}); o[st] = {text: flat(await S.frame.primaryColumn().innerText(), 250), buttons: (await S.frame.primaryColumn().getByRole('button').filter({visible: true}).allInnerTexts()).map((y) => y.trim())}; await S.snap(`au-list-${slug(st)}`); } return o; });
            await turn('eb, Editorial Board Member', 'eb', c, async (S) => { await S.page.goto(url(c, `/dashboard/editorial?workflowSubmissionId=${n.id}`)); await idle(S.page); return {text: await screenText(S, 'eb-workflow')}; });
        }

        // ================================================================ press
        if (part === 'press') {
            const roles = ['mg', 'ed', 'pe', 'se', 'sn', 'le', 'lp', 'pr', 'ds', 'cp', 'au'];
            const c = await ctx('', {enablePublisherId: ['chapter', 'representation', 'file'], roles: {author: {permitMetadataEdit: true}}}, roles);
            const p = await sub(c, 'p', {...book, ...people(c, ['pe', 'se', 'sn', 'le', 'lp', 'pr', 'ds'])}), e = await sub(c, 'e', {...book, decisions: ['skipExternalReview'], ...people(c, ['cp', 'le'])});
            const kinds = ['chapter', 'format', 'file'];
            const all = async (S, name, k, opt = {}) => { const o = {}; for (const kind of kinds) o[kind] = await tryItem(S, {kind, sub: p, ...opt}, `pid-${k}-${kind}`, name).catch(async (x) => { await S.snap(`${name}-${kind}-failed`); return {FAILED: flat(x.message, 300)}; }); return o; };
            for (const k of ['mg', 'ed', 'pe', 'admin', 'se', 'sn', 'le', 'lp', 'pr', 'ds']) await turn(k, k, c, (S) => all(S, k, k));
            await turn('the Author, permission ticked', 'au', c, (S) => all(S, 'au', 'au', {author: true}));
            await turn('cp at Copyediting', 'cp', c, async (S) => { await openWf(S, e); const m = await menuOf(S); await S.snap('cp-menu'); const o = {menu: m}; for (const [kind, pg] of [['chapter', 'Chapters'], ['format', 'Publication Formats']]) { if (!m.includes(`  ${pg}`)) { o[kind] = 'page not listed'; continue; } await S.frame.selectPage(pg); await idle(S.page); await sleep(800); await S.snap(`cp-${kind}`); o[kind] = {text: flat(await S.frame.primaryColumn().innerText(), 300), links: (await S.frame.primaryColumn().locator('a, button').filter({visible: true}).allInnerTexts()).map((x) => x.trim()).filter(Boolean).slice(0, 20)}; } return o; });
            await turn('published', 'mg', c, async (S) => ({status: await publish(S, p)}));
            for (const k of ['mg', 'se', 'sn', 'le', 'pr']) await turn(`published: ${k}`, k, c, (S) => all(S, `published-${k}`, `${k}-p`));
            await turn('published: the Author', 'au', c, (S) => all(S, 'published-au', 'au-p', {author: true}));
            await turn('version 2 made', 'mg', c, async (S) => { await L.newVersion(S, p); return {}; });
            for (const k of ['sn', 'le']) for (const version of [2, 1]) await turn(`version ${version}: ${k}`, k, c, (S) => tryItem(S, {kind: 'chapter', sub: p, version}, `pid-${k}-v${version}`, `second-${k}`));
        }

        // ================================================================ issue
        if (part === 'issue') {
            const roles = ['mg', 'ed', 'pe', 'mx', 'se', 'le', 'sm', 'au'];
            const c = await ctx('', {enablePublisherId: ['issue', 'issueGalley'], publishingMode: 'subscription', ...issues(1), ...plugin(ALLK)}, roles); const a = await sub(c, 'a', galley('PDF'));
            await turn('mg prepares', 'mg', c, async (S) => { await toIssue(S, a, 1); const o = {urn: await assignUrn(S, a)}; await L.openIssueGalleys(S, 1); await L.openIgForm(S); await L.fillIg(S, {label: 'IG', file: true}); o.galley = await L.saveIg(S, 'prepared-galley'); await closeWindow(S); return o; });
            for (const k of ['mg', 'ed', 'pe', 'admin', 'mx']) await turn(k, k, c, async (S) => {
                const o = {}; const p = new IssuesPage(S.page, c.path); await p.open(); await S.snap(`${k}-issues`);
                const it = {kind: 'issue', n: 1}; const t = await openTab(S, it, `${k}-tab`); o.tabs = t.tabs; o.text = flat(t.text, 500);
                o.save = (await pressSave(S, `${k}-save`)).windowClosed; if (!o.save) await closeWindow(S);
                await openTab(S, it, `${k}-assigned`); o.assigned = flat((await readTab(S)).text, 260); o.clear = await clearUrn(S, `${k}-clear`); await closeWindow(S);
                await openTab(S, it, null); const link = idForm(S).getByRole('link', {name: 'Clear Issue Objects URNs', exact: true}); o.clearObjectsOffered = await link.count();
                if (o.clearObjectsOffered) { await link.click(); const q = S.page.getByRole('dialog').filter({hasText: 'Are you sure you wish to delete the existing issue objects URNs?'}).last(); await expect(q).toBeVisible({timeout: T}); const done = S.page.waitForResponse((r) => /clear-issue-objects-pub-ids/.test(r.url()), {timeout: T}); await q.getByRole('button', {name: 'OK', exact: true}).click(); o.clearObjects = (await done).status(); await idle(S.page); await sleep(700); }
                await closeWindow(S); o.articleAfter = (await openIds(S, a, `${k}-article-after`)).value; o.assignedAgain = await assignUrn(S, a);
                await L.openIssueGalleys(S, 1); const g = await L.openIgForm(S, 'IG', `${k}-galley-form`); await L.fillIg(S, {pid: `ig-${k}`}); const v = await L.saveIg(S, `${k}-galley-saved`); o.galley = {before: g.value, formOpen: v.formOpen, grid: (await L.readIssueGalleys(S))[0]}; await closeWindow(S);
                return o;
            });
            for (const k of ['se', 'le', 'sm', 'au']) await turn(k, k, c, async (S) => { const r = await S.page.goto(url(c, '/manageIssues')); await idle(S.page); return {status: r.status(), url: S.page.url().replace(/^https?:\/\/[^/]+/, ''), text: await screenText(S, `${k}-issues`)}; });
        }

        // ================================================================ issueadmin
        if (part === 'issueadmin') {
            const c = await ctx('', {enablePublisherId: ['issue', 'issueGalley'], publishingMode: 'subscription', ...issues(1), ...plugin(ALLK)}, ['mg']);
            const mine = `user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${Number(c.id)})`;
            await turn('mg prepares', 'mg', c, async (S) => { await L.openIssueGalleys(S, 1); await L.openIgForm(S); await L.fillIg(S, {label: 'IG', file: true}); const g = await L.saveIg(S, 'admin-prepared-galley'); await closeWindow(S); return g; });
            const low = sql(app, `select user_group_id from user_groups where context_id = ${Number(c.id)} and role_id = 4097 order by user_group_id limit 1`).trim();
            for (const held of ['a lower role alone', 'no role']) {
                sql(app, `delete from user_user_groups where ${mine}`); if (held !== 'no role') sql(app, `insert into user_user_groups (user_id, user_group_id, date_start) select user_id, ${Number(low)}, now() - interval '1 day' from users where username = 'admin'`);
                const w = slug(held);
                await turn(`admin with ${held}: the issue's tab`, 'admin', c, async (S) => { const o = {}; const it = {kind: 'issue', n: 1}; const t = await openTab(S, it, `${w}-tab`); o.tabs = t.tabs; o.text = flat(t.text, 400); const v = await pressSave(S, `${w}-save`); o.saved = v; if (!v.windowClosed) await closeWindow(S); await openTab(S, it, `${w}-assigned`); o.assigned = flat((await readTab(S)).text, 260); o.clear = await clearUrn(S, `${w}-clear`); await closeWindow(S); return o; });
                await turn(`admin with ${held}: the issue galley's form`, 'admin', c, async (S) => { await L.openIssueGalleys(S, 1); await L.openIgForm(S, 'IG', `${w}-galley-form`); await L.fillIg(S, {pid: `ig-${w}`}); const v = await L.saveIg(S, `${w}-galley-saved`); const o = {formOpen: v.formOpen, grid: (await L.readIssueGalleys(S))[0]}; await closeWindow(S); return o; });
            }
        }

        // ================================================================ log
        if (part === 'log') {
            const ids = isOJS ? ['publication', 'galley', 'issue'] : isOMP ? ['publication', 'chapter', 'representation', 'file'] : ['publication', 'galley'];
            const c = await ctx('', {enablePublisherId: ids, ...issues(1), ...plugin(ALLK)}, isOPS ? ['mg', 'se', 'au'] : ['mg', 'se', 'le', 'au']);
            const a = await sub(c, 'a', {...items, ...people(c, isOPS ? ['se'] : ['se', 'le'])}), b = await sub(c, 'b', {});
            const S = await as('mg', c);
            const inboxes = [...Object.values(c.u).filter((u) => u !== 'admin').map((u) => `${u}@mail.test`), `${c.t}c@mail.test`];
            const mails = async () => Object.fromEntries(await Promise.all(inboxes.map(async (m) => [m.replace(c.t, ''), await app.mail.count({to: m}).catch((x) => flat(x.message, 80))])));
            const tasks = () => sql(app, `select u.username || ':' || n.level || ':' || count(*) from notifications n left join users u on u.user_id = n.user_id where n.context_id = ${Number(c.id)} and n.level <> 1 group by u.username, n.level order by 1`).split('\n').map((x) => x.replace(c.t, ''));
            const rows = async (name) => {
                await openWf(S, a); const w = await S.frame.openActivityLog(); await expect(w.locator('tr.gridRow').first()).toBeVisible({timeout: T}); await idle(S.page); await sleep(500);
                const r = await w.locator('tr.gridRow').evaluateAll((els) => els.map((e) => [...e.querySelectorAll('td')].map((d) => { const x = d.cloneNode(true); x.querySelectorAll('script, .row_actions').forEach((y) => y.remove()); return x.textContent.replace(/\s+/g, ' ').trim(); }).join(' | '))); if (name) await S.snap(name, {rows: r}); return r;
            };
            await step('the article in an issue', async () => { if (isOJS) await toIssue(S, a, 1); return {}; }, S);
            let last = null; const start = {mails: await mails(), tasks: tasks()};
            await step('before', async () => { last = await rows('00-log'); return {rows: last, ...start, seen: flat(await S.page.locator('header').first().innerText().catch(() => null), 200)}; }, S);
            let n = 0;
            const around = (k, fn) => step(k, async () => { const did = await fn(); const now = await rows(`${String(++n).padStart(2, '0')}-${slug(k)}`); const added = now.length - last.length; const seen = [...last]; const fresh = now.filter((x) => { const i = seen.indexOf(x); if (i >= 0) { seen.splice(i, 1); return false; } return true; }); last = now; return {did, added, fresh}; }, S);
            await around('control: nothing done', async () => null);
            if (!isOPS) {
                await around('"Assign" pressed, page left', async () => { await openIds(S, a); await idsPage(S).assignButton().click(); await sleep(500); return (await readIds(S)).value; });
                await around('"Identifiers" saved with a URN', () => assignUrn(S, a));
                await around('"Identifiers" saved with nothing changed', async () => { await openIds(S, a); const p = idsPage(S); const r = S.page.waitForResponse((x) => /\/publications\/\d+/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null); await p.saveButton().click(); const x = await r; await idle(S.page); const s = await S.snap('unchanged-save'); return {status: x && x.status(), notices: s.notices}; });
                await around('"Identifiers" saved empty', async () => { await openIds(S, a); const p = idsPage(S); await p.clearButton().click(); await p.save(); return p.box().inputValue(); });
            }
            await around('Metadata saved with a Publisher ID', async () => { await L.openMeta(S, a); const v = await L.saveMeta(S, 'pid-m1', 'meta-saved'); return v.status; });
            await around('Title & Abstract saved', async () => { await openPage(S, a, 'Title & Abstract'); await S.frame.saveTitle(`${a.title} again`); return 'saved'; });
            const kinds = isOMP ? ['chapter', 'format', 'file'] : ['galley'];
            for (const kind of kinds) {
                const it = {kind, sub: a};
                await around(`${kind} tab saved`, async () => { await openTab(S, it, null); await idBox(S).fill(`pid-${kind}`); await idBox(S).blur(); const q = await pressSave(S, `${kind}-saved`); if (!q.windowClosed) await closeWindow(S); return {closed: q.windowClosed}; });
                await around(`${kind} tab refused`, async () => { await openTab(S, it, null); await idBox(S).fill('123'); await idBox(S).blur(); const q = await pressSave(S, `${kind}-refused`); await closeWindow(S); return {closed: q.windowClosed}; });
                if (!isOPS) await around(`${kind} tab's "Clear"`, async () => { await openTab(S, it, null); const r = await clearUrn(S, `${kind}-cleared`); await closeWindow(S); return r; });
            }
            if (isOJS) await around('issue tab saved', async () => { await openTab(S, {kind: 'issue', n: 1}, null); await idBox(S).fill('pid-issue'); await idBox(S).blur(); const q = await pressSave(S, 'issue-saved'); return {closed: q.windowClosed}; });
            if (isOJS) await around('issue tab\'s "Clear"', async () => { await openTab(S, {kind: 'issue', n: 1}, null); const r = await clearUrn(S, 'issue-cleared'); await closeWindow(S); return r; });
            await step('emails and tasks after', async () => ({before: start, after: {mails: await mails(), tasks: tasks()}}), S);
            await step('as the assigned participant: a tab saved', async () => { const k = isOPS ? 'se' : 'le'; const E = await as(k, c); await openTab(E, {kind: isOMP ? 'file' : 'galley', sub: a}, null); await idBox(E).fill('pid-other'); await idBox(E).blur(); const q = await pressSave(E, 'participant-saved'); const now = await rows('98-participant'); const fresh = now.length - last.length; const out = {closed: q.windowClosed, added: fresh, newest: now.slice(0, 2), oldest: now.slice(-2)}; last = now; return out; }, S);
            await step('mail control: the same reader sees a sent email', async () => { const m = await mails(); return {total: Object.values(m).reduce((x, y) => x + (Number(y) || 0), 0), other: b.id}; });
        }

        // ================================================================ tags
        if (part === 'tags') {
            const c = await ctx('', {enablePublisherId: ['publication', isOMP ? 'representation' : 'galley'], ...issues(1, 2), ...plugin(ALLK)}, ['mg', 'au']);
            const a = await sub(c, 'a', items), b = await sub(c, 'b', items); const S = await as('mg', c);
            const {page: V, close} = await launch(app); open.push({close});
            const look = async (rest, name) => {
                const r = await V.goto(url(c, rest)); await idle(V); const o = await V.evaluate(() => { const all = [...document.querySelectorAll('meta[name]')]; const html = document.documentElement.outerHTML; return {names: all.length, dc: all.filter((m) => /^DC\./.test(m.name)).length, citation: all.filter((m) => /^citation_/.test(m.name)).length, urn: all.filter((m) => /urn:/i.test(m.content) || /urn/i.test(m.name)).map((m) => `${m.name} = ${m.content}`), pid: html.includes('pid-t1'), identifiers: all.filter((m) => /Identifier|_id$/i.test(m.name)).map((m) => `${m.name} = ${m.content}`)}; });
                record(`tags-${name}`, {...(await screen(V)), read: o}); return {status: r.status(), ...o};
            };
            const at = (x) => (isOJS ? `/article/view/${x.id}` : isOMP ? `/catalog/book/${x.id}` : `/preprint/view/${x.id}`);
            await step('published', async () => { const o = {}; if (isOJS) for (const x of [a, b]) await toIssue(S, x, 2); await L.openMeta(S, a); o.meta = (await L.saveMeta(S, 'pid-t1', 'meta')).status; if (!isOPS) o.urn = await assignUrn(S, a); o.a = await publish(S, a); o.b = await publish(S, b); return o; }, S);
            await step('both plugins as they arrive', async () => ({withUrn: await look(at(a), '01-with'), without: await look(at(b), '01-without'), home: await look('', '01-home')}), S);
            const dc = 'dublincoremetaplugin', gs = 'googlescholarplugin';
            await step('Google Scholar off', async () => ({set: await setPlugin(S, gs, false), page: await look(at(a), '02-gs-off')}), S);
            if (!isOPS) await step('both off', async () => ({set: await setPlugin(S, dc, false), page: await look(at(a), '03-both-off')}), S);
            await step('Dublin Core off alone', async () => ({set: await setPlugin(S, gs, true), page: await look(at(a), '04-dc-off')}), S);
            if (!isOPS) { await step('both on, URN plugin off', async () => { await setPlugin(S, dc, true); await setPlugin(S, 'urnpubidplugin', false); return look(at(a), '05-urn-off'); }, S); await step('all on again', async () => { await setPlugin(S, 'urnpubidplugin', true); return look(at(a), '06-on-again'); }, S); }
            else await step('a Dublin Core row in the list', async () => { await S.page.goto(url(c, '/management/settings/website')); await S.page.locator('#plugins-button').click(); await expect(S.page.locator('#pluginGridContainer tr.gridRow').nth(5)).toBeVisible({timeout: T}); await idle(S.page); return {rows: await S.page.locator('#pluginGridContainer tr.gridRow').filter({hasText: /Dublin Core/}).allInnerTexts()}; }, S);
        }

        // ================================================================ jats
        if (part === 'jats') {
            const c = await ctx('', {enablePublisherId: ['publication'], ...issues(1, 2), ...plugin(['Articles'])}, ['mg', 'au']); const a = await sub(c, 'a', galley('PDF')), b = await sub(c, 'b', galley('PDF')); const S = await as('mg', c);
            const jats = async (x, name, version) => {
                const seen = []; const on = async (r) => { if (/\/publications\/\d+\/jats/.test(r.url()) && r.request().method() === 'GET') seen.push(await r.json().catch(() => null)); }; S.page.on('response', on);
                await openPage(S, x, 'JATS XML', {version}); await sleep(1500); await idle(S.page); S.page.off('response', on);
                const xml = (seen.filter(Boolean).pop() || {}).jatsContent || ''; const text = await S.frame.primaryColumn().innerText();
                const o = {left: flat(await S.frame.controlsLeft().innerText(), 200), length: xml.length, ids: xml.match(/<article-id[^>]*>[^<]*<\/article-id>/g), publisherIds: xml.match(/<[^>]*publisher-id[^>]*>[^<]*/g), onScreen: text.match(/<article-id[^>]*>[^<]*<\/article-id>/g), typed: /pid-a[12]/.test(xml) || /pid-a[12]/.test(text), urn: /urn:nbn/.test(xml) || /urn:nbn/.test(text), buttons: (await S.frame.primaryColumn().getByRole('button').filter({visible: true}).allInnerTexts()).map((y) => y.trim())};
                await S.snap(name, {read: o}); return o;
            };
            await step('nothing typed, no version published', async () => ({submission: b.id, publication: b.pub, ...(await jats(b, '01-untyped'))}), S);
            await step('identifiers given', async () => { await toIssue(S, a, 2); await L.openMeta(S, a); const v = await L.saveMeta(S, 'pid-a1', '02-meta'); return {status: v.status, urn: await assignUrn(S, a)}; }, S);
            await step('typed, unpublished', async () => ({submission: a.id, publication: a.pub, ...(await jats(a, '03-typed'))}), S);
            await step('published, version 2 made', async () => { const o = {status: await publish(S, a)}; await L.newVersion(S, a); await L.openMeta(S, a, '04-v2-meta', {version: 2}); o.meta = (await L.saveMeta(S, 'pid-a2', '04-v2-meta-saved')).status; return o; }, S);
            for (const v of [1, 2]) await step(`version ${v}`, async () => ({submission: a.id, ...(await jats(a, `05-v${v}`, v))}), S);
        }

        // ================================================================ exp
        if (part === 'exp') {
            const ids = isOJS ? ['publication', 'galley', 'issue', 'issueGalley'] : isOMP ? ['publication', 'chapter', 'representation', 'file'] : ['publication', 'galley'];
            const agencies = isOJS ? ['datacite', 'crossref'] : isOPS ? ['crossref'] : [];
            const agencyOf = (ag) => ({enableDois: true, doiPrefix: '10.1234', enabledDoiTypes: ['publication'], doiCreationTime: 'publication', registrationAgency: `${ag}plugin`, ...(isOJS ? {publisherInstitution: 'K5 Publisher', onlineIssn: '0378-5955'} : {})});
            const settings = {datacite: {username: 'K5.TEST', password: 'k5pass'}, crossref: {depositorName: 'Dep Ositor', depositorEmail: 'depositor@mail.test'}};
            const found = (x) => ({length: x.length, pid: [...new Set(x.match(/.{0,70}pid-e[a-z]+.{0,25}/g) || [])], urn: [...new Set(x.match(/.{0,70}urn:nbn:[\w.:-]+.{0,25}/g) || [])]});
            const give = async (S, x) => { const o = {}; if (isOJS) await toIssue(S, x, 2); await L.openMeta(S, x); o.meta = (await L.saveMeta(S, 'pid-ea', 'meta')).status; if (!isOPS) o.urn = await assignUrn(S, x); for (const kind of isOMP ? ['chapter', 'format', 'file'] : ['galley']) { await openTab(S, {kind, sub: x}, null); await idBox(S).fill(`pid-e${kind[0]}`); await idBox(S).blur(); o[kind] = (await pressSave(S, `given-${kind}`)).windowClosed; if (!o[kind]) await closeWindow(S); } o.status = await publish(S, x); return o; };
            const c = await ctx('n', {enablePublisherId: ids, ...issues(1, 2), ...plugin(ALLK), ...(isOJS ? {publisherInstitution: 'K5 Publisher', onlineIssn: '0378-5955'} : {})}); const a = await sub(c, 'a', items); const S = await as('mg', c);
            await step('identifiers given, published', () => give(S, a), S);
            const {NativeXmlPage} = page_('shared/playwright/pages/ImportExportPages.js'); const words = isOJS ? {exportTab: 'Export Articles', exportButton: 'Export Articles', importResults: 'Import Results'} : isOMP ? {exportTab: 'Export', exportButton: 'Export Submissions', importResults: 'Results'} : {exportTab: 'Export Preprints', exportButton: 'Export Preprints', importResults: 'Import Results'};
            await step('Native XML', async () => { const x = await new NativeXmlPage(S.page, c.path, words).exportXml(a.title); fs.writeFileSync(outFile('exp-native.xml'), x); await S.snap('native'); return {...found(x), ids: x.match(/<id [^>]*>[^<]*<\/id>/g)}; }, S);
            if (isOJS) await step('PubMed', async () => {
                const p = S.page; await p.goto(url(c, '/management/importexport/plugin/PubMedExportPlugin')); await idle(p); await p.getByRole('tab').getByRole('link', {name: /^Export Articles$/}).click(); await idle(p); await p.locator('#exportSubmissions-tab').getByRole('checkbox', {name: a.title}).check(); await S.snap('pubmed');
                const dl = p.waitForEvent('download', {timeout: T}); await p.locator('#exportSubmissions-tab').getByRole('button', {name: 'Export Articles', exact: true}).click(); const x = fs.readFileSync(await (await dl).path(), 'utf8'); fs.writeFileSync(outFile('exp-pubmed.xml'), x); return found(x);
            }, S);
            await step('OAI-PMH', async () => { const o = {}; for (const f of ['oai_dc', 'marcxml', 'oai_marc', 'rfc1807', 'jats', 'oai_openaire_jats']) { const r = await S.page.request.get(url(c, `/oai?verb=ListRecords&metadataPrefix=${f}`)); const x = await r.text(); fs.writeFileSync(outFile(`exp-oai-${f}.xml`), x); o[f] = {status: r.status(), error: (x.match(/<error[^>]*>[^<]*/) || [null])[0], ...found(x)}; } return o; }, S);
            for (const ag of agencies) {
                const d = await ctx(ag[0], {enablePublisherId: ids, ...issues(1, 2), ...agencyOf(ag), plugins: {...(plugin(ALLK).plugins || {}), [`${ag}plugin`]: {enabled: true, settings: settings[ag]}}}); const x = await sub(d, 'x', items); const D = await as('mg', d);
                await step(`${ag}: identifiers given, published`, () => give(D, x), D);
                await step(`${ag}: "Export DOIs"`, async () => {
                    const p = D.page; await p.goto(url(d, '/dois')); await idle(p); await sleep(1000); const row = p.locator('.listPanel__item').filter({hasText: x.title}).first(); await expect(row).toBeVisible({timeout: T}); const o = {row: flat(await row.innerText(), 200)};
                    await row.locator('input[type="checkbox"]').first().check(); await p.getByRole('button', {name: 'Bulk Actions'}).click(); await sleep(500); await p.locator('.pkpDropdown__action:visible').filter({hasText: /^\s*Export DOIs\s*$/}).click(); const w = p.getByRole('dialog').last(); await expect(w).toBeVisible({timeout: T}); await D.snap(`${ag}-window`);
const sent = p.waitForResponse((r) => /\/dois\/.*export/.test(r.url()), {timeout: T}).catch(() => null); await w.getByRole('button', {name: 'Export DOIs', exact: true}).click(); const r = await sent; await sleep(2500); const after = await D.snap(`${ag}-after`); o.answer = {status: r && r.status(), window: flat(after.text.dialog, 200)}; // the schema check fails behind the dead proxy: the file's content is read with agency-xml.php
                    const root = path.join(__dirname, '../../../../../../../checkouts/stable-3_5_0', app.name); const t = execFileSync('php', [path.join(__dirname, 'agency-xml.php'), root, d.path, {datacite: 'DataciteExportPlugin', crossref: 'CrossrefExportPlugin'}[ag], String(x.id)], {env: {...process.env, PKP_CONFIG_FILE: path.join(root, 'config.test.inc.php')}, encoding: 'utf8', timeout: 120_000}); fs.writeFileSync(outFile(`exp-${ag}.xml`), t); return {...o, doi: t.includes('10.1234/'), alternate: t.match(/<alternateIdentifier[^>]*>[^<]*/g), ...found(t)};
                }, D);
            }
        }
    } catch (e) {
        fact('STOPPED', flat(e.stack || e, 900));
    } finally {
        for (const S of open) await S.close().catch(() => {});
    }
}
