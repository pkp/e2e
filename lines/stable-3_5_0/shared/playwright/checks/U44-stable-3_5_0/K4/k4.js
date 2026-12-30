// U44 on stable-3_5_0, claim check chunk K4: an issue's "Identifiers" tab, "Publish Issue", approving a format, publishing
// with URNs on, what readers see (spec lines/stable-3_5_0/docs/specs/U44-identifiers.md: Rules 15, 16, 16a, 17, 17a, 21;
// register OJS3 (the tab's half), OMP2, OMP3, OMP4; notes c, f, g, h, q12, q16, q20, q22, t5).
//
// Needs ../K1/lib.js (openers of the item windows). Every part seeds its own scratch contexts (tag u44k4<part>…), so parts run
// in any order and side by side; PART= names one or several (comma), default all that the app has:
//   tab      OJS: when the tab is listed and what it holds, per setting; the issue's Publisher ID
//   clear    OJS: "Clear Issue Objects URNs": Cancel, OK, versions, an article with versions in two issues, a kind unticked since
//   issue    OJS: "Publish Issue": stored, ticked, unticked, Cancel, published again, two issues with one URN, no suffix, a saved
//            suffix, an unresolved pattern, "Issues" unticked; the issue page after each
//   art      OJS: the confirmation window per kind; t5 (no issue on the version); schedule, publish, requirements unmet
//   read     OJS: article, issue, home, archive, galley view, search, earlier version: signed out and as a Reader
//   res      OJS: the same two links with a "Resolver URL" typed without its closing "/"
//   unt      OJS OMP: the reader pages of items with URNs once their kinds are unticked in the settings
//   roles    OJS OMP: "Publish Issue" / "Format Approval" per role
//   appr     OMP: "Format Approval": ticked, unticked, Cancel, stored, approval taken back, remote format, no suffix, unresolved
//            pattern, "Publication Formats" unticked; the file row's own approval
//   table    OMP: the confirmation window per kind (OMP4), nothing assigned, a second version, nothing to list
//   book     OMP: the book page per format state, the monograph's, chapter's and file's URN and publisher IDs (OMP2, OMP3)
//   dup      OJS OMP: one URN for two issues / two formats / two files: the tab's refusal beside "Publish Issue", "Format Approval"
//            and "Approve Proof"
//   out      OJS OMP: the ways out of "Publish Issue" / "Format Approval" with the URN box unticked
//   ctl      OPS: the control (posting, the Issues address, the preprint page)
//
// Run (each app twice, PROBE_RUN=s1 then s2, on the feature's scenario fleet), parts through bin/par.sh, at most three an app:
//   PART=tab PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U44-stable-3_5_0 PROBE_AGENT=ccK4 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U44-stable-3_5_0/K4/k4.js
// Facts: facts-<part>-<run>-<app>.json; screens <part>-<label>-<run>-<app>.json / .png; a step that died reads "FAILED".
const kit = require('../../../probe');
const {forEachApp, launch, screen, shot, record, loc, idle, tag, sql} = kit;
const {expect} = require('@playwright/test');
const {make, T, PREFIX, sleep, flat} = require('../K1/lib.js');

const PARTS = {ojs: ['tab', 'clear', 'issue', 'dup', 'out', 'art', 'read', 'res', 'unt', 'roles'], omp: ['appr', 'dup', 'out', 'table', 'book', 'unt', 'roles'], ops: ['ctl']};
const RESOLVER = 'https://nbn-resolving.de/';
const DECIDED = ['skipExternalReview', 'sendToProduction'];
const vol = (n, y = 2026) => `Vol. 1 No. ${n} (${y})`;

forEachApp(async (app) => {
    const wanted = (process.env.PART || 'all').split(',');
    for (const part of PARTS[app.name]) {
        if (!wanted.includes('all') && !wanted.includes(part)) continue;
        await run(app, part);
    }
});

async function run(app, part) {
    const L = make(app, part, kit);
    const {isOJS, isOMP, isOPS, step, fact, session, openPage, openTab, openWindow, readTab, pressTab, pressSave, closeWindow, idForm, idBox, sfxBox, win, formatsPage, page_} = L;
    const FILE = L.FILE;
    const {IssuesPage, UrnPluginSettings, IdentifiersPage} = page_('shared/playwright/pages/IdentifiersPages.js');
    const KINDS = isOJS ? {Issues: 'Issue', Articles: 'Publication', Galleys: 'Representation'} : {Monographs: 'Publication', Chapters: 'Chapter', 'Publication Formats': 'Representation', Files: 'SubmissionFile'};
    const ALLK = Object.keys(KINDS);
    const plugin = (kinds, more = {}) => ({urnpubidplugin: {enabled: true, settings: {urnPrefix: PREFIX, urnResolver: RESOLVER, urnNamespace: 'urn:nbn:de', urnSuffix: 'default', urnCheckNo: false, ...Object.fromEntries(ALLK.map((k) => [`enable${KINDS[k]}URN`, kinds.includes(k)])), ...more}}});

    // ---------------------------------------------------------------- seeding
    const ROLE = {mg: 'manager', ed: 'editor', pe: 'productionEditor', se: 'sectionEditor', le: 'layoutEditor', au: 'author', rd: 'reader'};
    const NAME = {mg: ['Mia', 'Manager'], ed: ['Edo', 'Editor'], pe: ['Pia', 'Production'], se: ['Sol', 'Section'], le: ['Lev', 'Layout'], au: ['Ada', 'Author'], rd: ['Rea', 'Reader']};
    async function ctx(key, spec = {}, roles = ['mg', 'au']) {
        const t = tag(`u44k4${part}${key}`);
        const r = await app.api.createContext({
            tag: t, context: {name: `U44 K4 ${t}`, acronym: isOMP ? 'PKP' : 'JPK', contactName: 'K4 Contact', contactEmail: `${t}c@mail.test`},
            users: roles.map((k) => ({username: `${t}${k}`, roles: [ROLE[k]], givenName: NAME[k][0], familyName: NAME[k][1], email: `${t}${k}@mail.test`})),
            ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), ...spec,
        });
        return {t, path: r.path || t, id: r.contextId, issues: r.issues || [], u: Object.fromEntries(roles.map((k) => [k, `${t}${k}`]))};
    }
    async function sub(c, k, spec = {}) {
        const title = `K4 ${k.toUpperCase()} ${c.t}`;
        const r = await app.api.createSubmission({tag: `${c.t}${k}`, context: c.path, submitter: c.u.au, title, ...(isOPS ? {} : {decisions: DECIDED}), ...spec});
        return {id: r.submissionId, pub: r.publicationId, title, galleys: r.galleys, chapters: r.chapters, formats: r.publicationFormats};
    }
    const issues = (...n) => n.map((x) => (typeof x === 'number' ? {volume: 1, number: x, year: 2026} : {volume: 1, year: 2026, ...x}));
    const inIssue = (n) => ({issue: {volume: 1, number: n, year: 2026}});
    const galley = (...labels) => ({galleys: labels.map((label) => ({label, file: FILE}))});
    const format = (name, more = {}) => ({name, file: FILE, approved: false, available: false, ...more});

    // ---------------------------------------------------------------- the version's "Identifiers" page
    const idsPage = (S) => new IdentifiersPage(S.page, S.frame);
    async function ids(S, s, name, opt = {}) {
        await openPage(S, s, 'Identifiers', opt);
        const p = idsPage(S);
        await expect(p.box()).toBeVisible({timeout: T});
        await idle(S.page); await sleep(300);
        const out = {value: await p.box().inputValue(), buttons: (await p.field().getByRole('button').allInnerTexts()).map((x) => x.trim()), text: flat(await p.field().innerText(), 300)};
        if (name) await S.snap(name, {read: out});
        return out;
    }
    async function assign(S, s, name, opt) {
        await ids(S, s, null, opt);
        await idsPage(S).assignButton().click();
        await idsPage(S).save();
        await idle(S.page);
        return (await ids(S, s, name, opt)).value;
    }
    /** The URN area of an item's tab, the window closed again; `save` first presses "Save" (the assign box as it arrives). */
    async function item(S, it, name, {save = false, pid} = {}) {
        let r = await openTab(S, it, name);
        if (save || pid) {
            if (pid) { await idBox(S).fill(pid); await idBox(S).blur(); }
            const q = await pressSave(S, `${name}-save`);
            if (!q.windowClosed) await closeWindow(S);
            r = await openTab(S, it, `${name}-after`);
        }
        await closeWindow(S);
        return {text: r.text, urn: ((r.text || '').match(/urn:nbn:[^\s]+/) || [null])[0], assigned: /is assigned to this/.test(r.text || ''), box: r.assign, tabs: r.tabs, pid: r.value};
    }

    // ---------------------------------------------------------------- issues {OJS}
    async function openIssue(S, label, {back = false} = {}) {
        const p = new IssuesPage(S.page, S.c.path);
        await S.page.goto('about:blank'); await p.open({back}); await p.rowAction(label, 'Edit');
        await expect(win(S).getByRole('tab').first()).toBeVisible({timeout: T});
        await expect(win(S).locator('.ui-tabs-panel:visible').first().locator('form, table, .pkp_controllers_grid').first()).toBeVisible({timeout: T});
        await idle(S.page); await sleep(300);
        return (await win(S).getByRole('tab').allInnerTexts()).map((x) => x.trim());
    }
    async function issueTab(S, label, name, opt) {
        const tabs = await openIssue(S, label, opt);
        if (!tabs.includes('Identifiers')) { if (name) await S.snap(name, {tabs}); return {tabs, idTab: 'absent'}; }
        await pressTab(S, 'Identifiers');
        await expect(idForm(S)).toBeVisible({timeout: T}); await idle(S.page); await sleep(200);
        const r = await readTab(S, name);
        const areas = await idForm(S).evaluate((f) => [...f.querySelectorAll('fieldset, [id*="FormArea"]')].filter((e) => e.id).map((e) => ({id: e.id.replace(/-\w+$/, ''), legend: (e.querySelector('legend') || {}).innerText || null, text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 400)})));
        return {tabs, ...r, areas};
    }
    /** The article put into an issue on its "Issue" page, nothing scheduled (the seed's `issue` counts with `published` only). */
    async function toIssue(S, s, n) {
        const f = new PublishScreen(S.page, S.c.path);
        await openPage(S, s, 'Title & Abstract'); await f.openIssuePage(); await f.assignIssueOnPage('Assign to Issue', vol(n)); await idle(S.page);
    }
    /** "Clear Issue Objects URNs" on the open tab, its question answered. */
    async function clearObjects(S, answer, name) {
        await idForm(S).getByRole('link', {name: 'Clear Issue Objects URNs', exact: true}).click();
        const q = S.page.getByRole('dialog').filter({hasText: 'Are you sure you wish to delete the existing issue objects URNs?'}).last();
        await expect(q).toBeVisible({timeout: T});
        const out = {title: flat(await q.locator('h1, h2').first().innerText().catch(() => null)), text: flat(await q.innerText()), buttons: (await q.getByRole('button').allInnerTexts()).map((x) => x.trim())};
        await S.snap(`${name}-question`, {question: out});
        const sent = answer === 'OK' ? S.page.waitForResponse((r) => /clear-issue-objects-pub-ids/.test(r.url()), {timeout: T}).catch(() => null) : null;
        await q.getByRole('button', {name: answer, exact: true}).click();
        out.status = sent ? ((await sent) || {status: () => null}).status() : null;
        await idle(S.page); await sleep(900); await idle(S.page);
        const s = await S.snap(name); out.notices = s.notices;
        out.tabAfter = (await idForm(S).count()) ? await readTab(S) : 'form gone';
        return out;
    }
    const pubWin = (S) => S.page.getByRole('dialog').filter({hasText: 'Are you sure you want to publish the new issue?'}).last();
    const readForm = (l) => l.evaluate((el) => {
        const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const area = el.querySelector('[id^="pubIdURNFormArea"]');
        return {title: t(el.querySelector('h1, h2')), text: t(el).replace(/^Help .*? Close /, ''), urnArea: t(area), legend: area ? t(area.querySelector('legend')) : null,
            boxes: [...el.querySelectorAll('input[type=checkbox]')].map((i) => ({name: i.name, ticked: i.checked, greyed: i.disabled, label: t(i.closest('label') || el.querySelector(`label[for="${i.id}"]`) || i.closest('li'))})),
            buttons: [...el.querySelectorAll('button, a')].filter((b) => b.getClientRects().length).map(t).filter(Boolean)};
    });
    /** "Publish Issue": the window read; `box` sets the URN box; `answer` OK or Cancel. */
    async function publishIssue(S, label, name, {box, answer = 'OK'} = {}) {
        const p = new IssuesPage(S.page, S.c.path);
        await S.page.goto('about:blank'); await p.open(); await p.rowAction(label, 'Publish Issue');
        await expect(pubWin(S).locator('input[name="sendIssueNotification"]')).toBeVisible({timeout: T});
        await idle(S.page); await sleep(300);
        const out = await readForm(pubWin(S)); await S.snap(`${name}-window`, {read: out});
        const b = pubWin(S).locator('input[name="assignURN"]');
        if (box !== undefined && (await b.count())) await b.setChecked(box);
        await pubWin(S).locator('input[name="sendIssueNotification"]').uncheck();
        const sent = answer === 'OK' ? S.page.waitForResponse((r) => /publish-issue/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null) : null;
        await (answer === 'OK' ? pubWin(S).getByRole('button', {name: 'OK', exact: true}) : pubWin(S).getByRole('link', {name: 'Cancel', exact: true}).or(pubWin(S).getByRole('button', {name: 'Cancel', exact: true})).first()).click();
        out.status = sent ? ((await sent) || {status: () => null}).status() : null;
        await expect(pubWin(S)).toHaveCount(0, {timeout: T}).catch(() => { out.stillOpen = true; });
        await idle(S.page); await sleep(600);
        out.notices = (await S.snap(name)).notices;
        return out;
    }
    const issueId = (c, n, y = 2026) => c.issues.find((i) => String(i.number) === String(n) && Number(i.year) === y).id;

    // ---------------------------------------------------------------- the settings window
    async function setKinds(S, kinds, {suffix = 'default'} = {}) {
        const u = new UrnPluginSettings(S.page, S.c.path);
        await u.openPlugins(); if (!(await u.enabledBox().isChecked())) await u.setEnabled(true);
        await u.openSettings(); await idle(S.page);
        for (const k of ALLK) await u.setKind(k, kinds.includes(k));
        await u.prefixBox().fill(PREFIX); await u.suffixRadio(suffix).check(); await u.namespaceSelect().selectOption('urn:nbn:de'); await u.resolverBox().fill(RESOLVER);
        await u.saveAccepted();
    }

    // ---------------------------------------------------------------- the confirmation window
    const {PublishScreen} = isOPS ? {} : page_(`apps/${app.name}/playwright/pages/PublishSchedulePages.js`);
    const readConfirm = (l) => l.evaluate((el) => {
        const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        return {text: t(el).replace(/^.*? Close (?=Schedule|Post|Publish)/, ''),
            tables: [...el.querySelectorAll('table')].map((tb) => ({head: [...tb.querySelectorAll('thead th')].map(t), rows: [...tb.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => `${td.querySelector('.fa-exclamation-triangle') ? '(!) ' : ''}${t(td)}`))})),
            warnings: [...el.querySelectorAll('.pkpNotification--warning')].map((w) => `${w.querySelector('.fa-exclamation-triangle') ? '(!) ' : ''}${t(w)}`),
            buttons: [...el.querySelectorAll('button')].filter((b) => b.getClientRects().length).map(t).filter(Boolean)};
    });
    /** Press the publish button; the issue window, when it opens, answered with `issue`; the confirmation read, then confirmed or closed. */
    async function publishing(S, s, name, {issue, confirm = false, version} = {}) {
        const f = new PublishScreen(S.page, S.c.path);
        await openPage(S, s, 'Title & Abstract', {version});
        const out = {controls: (await f.controlsRight().getByRole('button').allInnerTexts()).map((x) => x.trim())};
        const label = out.controls.find((x) => /^(Schedule For Publication|Publish)$/.test(x));
        if (!label) { await S.snap(`${name}-no-button`, out); return out; }
        out.pressed = label;
        await f.publishingControl(label).click();
        if (issue) {
            await f.expectIssueWindow(); await idle(S.page); await sleep(300);
            out.issueWindow = {title: flat(await f.issueWindow().locator('h1, h2').first().innerText().catch(() => null)), text: flat(await f.issueWindow().innerText(), 700)};
            await S.snap(`${name}-issue-window`, {read: out.issueWindow});
            await f.pickIssue(issue); await f.saveIssueWindow();
        }
        await expect(f.confirmationBody()).toBeVisible({timeout: T}); await idle(S.page); await sleep(400);
        Object.assign(out, await readConfirm(f.publishWindow()));
        out.urnText = (out.text.match(/[^.]*\bURN\b.*$/) || [null])[0];
        await S.snap(`${name}-confirm`, {read: out});
        if (confirm) {
            const go = out.buttons.filter((b) => /^(Publish|Schedule For Publication)$/.test(b)).pop();
            out.confirmed = go;
            if (isOJS) await f.confirmPublishing(go); else await f.confirmPublishing();
        } else await f.closePublishWindow();
        await idle(S.page); await sleep(500);
        out.after = flat(await f.controlsLeft().innerText().catch(() => null), 200);
        out.notices = (await S.snap(`${name}-after`)).notices;
        return out;
    }

    // ---------------------------------------------------------------- the reader's side
    async function visitor(user, c) {
        if (user) { const S = await session(user, c); return S; }
        const {page, close} = await launch(app);
        const S = {page, close, c, asked: [], crashes: []};
        page.on('pageerror', (e) => S.crashes.push({script: flat(e.message, 250)}));
        page.on('response', (r) => { if (r.status() >= 500) S.crashes.push({status: r.status(), url: flat(r.url(), 200)}); });
        S.snap = async (name, extra) => { const s = await screen(page); record(`${part}-${name}`, extra ? {...s, ...extra} : s); await shot(page, `${part}-${name}`).catch(() => {}); return s; };
        return S;
    }
    async function look(V, rest, name) {
        const r = await V.page.goto(app.url(`/index.php/${V.c.path}${rest}`)); await idle(V.page);
        const out = await V.page.evaluate(() => {
            const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
            const html = document.documentElement.outerHTML;
            return {
                lines: document.body.innerText.split('\n').map((l) => l.trim()).filter((l) => /urn/i.test(l)),
                headings: [...document.querySelectorAll('h1,h2,h3,h4')].map((h) => ({level: h.tagName, text: t(h)})).filter((h) => /urn/i.test(h.text)),
                links: [...document.querySelectorAll('a[href*="urn:"]')].map((a) => ({text: t(a), href: a.getAttribute('href')})),
                formats: [...document.querySelectorAll('.item.publication_format')].map(t),
                downloads: [...document.querySelectorAll('.entry_details a.cmp_download_link, a.obj_galley_link')].map((a) => `${t(a)} -> ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`),
                source: [...new Set(html.match(/urn:nbn:[\w.\-:%]+/g) || [])],
                meta: [...document.querySelectorAll('meta')].filter((m) => /urn:/.test(m.content)).map((m) => `${m.name}=${m.content}`),
                publisherIds: [...new Set(html.match(/.{0,60}pid-\w+.{0,20}/g) || [])],
            };
        });
        out.status = r.status(); out.url = V.page.url().replace(/^https?:\/\/[^/]+/, '');
        await V.snap(name, {read: out});
        return out;
    }

    // ================================================================ the parts
    const open = [];
    const use = async (p) => { const S = await p; open.push(S); return S; };
    try {
        if (part === 'tab') {
            const cN = await ctx('n', {issues: issues(1)}), cG = await ctx('g', {issues: issues(1), enablePublisherId: ['galley', 'publication', 'issueGalley']});
            const cP = await ctx('p', {issues: issues(1, {number: 2, published: true}), enablePublisherId: ['issue']});
            const cS = await ctx('s', {issues: issues(1), publishingMode: 'subscription', enablePublisherId: ['issue']});
            for (const [k, c] of [['nothing on', cN], ['publisher IDs for everything but issues', cG], ['publisher IDs for issues, subscriptions', cS]]) {
                const S = await use(session(c.u.mg, c)); await step(k, () => issueTab(S, vol(1), `01-${c.t.includes('tabn') ? 'none' : c.t.includes('tabg') ? 'other-pid' : 'subscription'}`), S); await S.close();
            }
            const S = await use(session(cP.u.mg, cP));
            await step('publisher IDs for issues', async () => { const r = await issueTab(S, vol(1), '02-pid-tab'); await S.loc('issue window › "Identifiers": the "Publisher ID" box', idBox(S)); await closeWindow(S); return r; }, S);
            for (const [k, back, n] of [['future issue', false, 1], ['back issue', true, 2]]) await step(`Publisher ID, ${k}`, async () => {
                const o = {}; const slug = back ? 'back' : 'future';
                for (const [v, lab] of [['pid-i1', 'typed'], ['123', 'digits'], ['a/b', 'slash']]) {
                    await issueTab(S, vol(n), null, {back}); await idBox(S).fill(v); await idBox(S).blur();
                    const q = await pressSave(S, `03-${slug}-${lab}`); o[v] = {closed: q.windowClosed, notices: q.notices, text: q.after && q.after.text};
                    if (!q.windowClosed) await closeWindow(S);
                    o[v].reopened = (await issueTab(S, vol(n), `03-${slug}-${lab}-reopened`, {back})).value; await closeWindow(S);
                }
                return o;
            }, S);
            const cU = await ctx('u', {issues: issues(1)}); const U = await use(session(cU.u.mg, cU));
            await step('plugin on, settings never saved', async () => { const u = new UrnPluginSettings(U.page, cU.path); await u.openPlugins(); await u.setEnabled(true); return issueTab(U, vol(1), '04-plugin-unsaved'); }, U);
            for (const kinds of [['Issues'], ['Articles'], ['Galleys'], ['Issues', 'Articles'], ['Articles', 'Galleys'], ALLK]) await step(`plugin on for ${kinds.join(' + ')}`, async () => { await setKinds(U, kinds); return issueTab(U, vol(1), `05-kinds-${kinds.join('-')}`); }, U);
            await step('plugin off again', async () => { const u = new UrnPluginSettings(U.page, cU.path); await u.openPlugins(); await u.setEnabled(false); return issueTab(U, vol(1), '06-plugin-off'); }, U);
        }

        if (part === 'clear') {
            const c = await ctx('', {issues: issues(1, 2, {number: 4, published: true}), enablePublisherId: ['issue', 'galley'], plugins: plugin(ALLK)});
            const a1 = await sub(c, 'a1', {...galley('PDF', 'HTML')});           // No 1, unpublished
            const a2 = await sub(c, 'a2', galley('PDF'));                   // No 2: the control
            const a4 = await sub(c, 'a4', {...inIssue(4), ...galley('PDF'), published: true});  // No 4, two versions
            const a6 = await sub(c, 'a6', {...inIssue(4), ...galley('PDF'), published: true});  // version 1 in No 4, version 2 in No 1
            fact('seeded', {c, a1, a2, a4, a6});
            const S = await use(session(c.u.mg, c));
            await step('assign', async () => {
                const o = {}; await toIssue(S, a1, 1); await toIssue(S, a2, 2);
                for (const [k, s] of Object.entries({a1, a2, a4, a6})) { o[k] = await assign(S, s, `01-${k}`); o[`${k} PDF`] = (await item(S, {kind: 'galley', sub: s}, `01-${k}-pdf`, {save: true})).urn; }
                o['a1 HTML'] = (await item(S, {kind: 'galley', sub: a1, label: 'HTML'}, '01-a1-html', {save: true})).urn;
                await issueTab(S, vol(1), '01-issue1'); o.issue1Save = await pressSave(S, '01-issue1-save'); if (!o.issue1Save.windowClosed) await closeWindow(S);
                return o;
            }, S);
            await step('second versions', async () => {
                await L.newVersion(S, a4); await L.newVersion(S, a6);
                const f = new PublishScreen(S.page, c.path); await openPage(S, a6, 'Title & Abstract', {version: 2}); await f.openIssuePage(); await S.snap('02-a6-v2-issue');
                await f.assignIssueOnPage('Change Issue', vol(1)); await idle(S.page); return flat(await f.issueField().innerText());
            }, S);
            const all = async (lab) => {
                const o = {};
                for (const [k, s, vs] of [['a1', a1, [undefined]], ['a2', a2, [undefined]], ['a4', a4, [1, 2]], ['a6', a6, [1, 2]]]) for (const version of vs) {
                    const n = `${k}${version ? ` v${version}` : ''}`; const slug = n.replace(' ', '-');
                    o[n] = (await ids(S, s, `${lab}-${slug}`, {version})).value;
                    const g = await item(S, {kind: 'galley', sub: s, version}, `${lab}-${slug}-pdf`); o[`${n} PDF`] = g.assigned ? g.urn : 'not assigned';
                }
                const h = await item(S, {kind: 'galley', sub: a1, label: 'HTML'}, `${lab}-a1-html`); o['a1 HTML'] = h.assigned ? h.urn : 'not assigned';
                const i = await issueTab(S, vol(1), `${lab}-issue1`); await closeWindow(S); o['issue 1'] = /is assigned/.test(i.text) ? 'assigned' : i.text;
                return o;
            };
            await step('before', () => all('03-before'), S);
            await step('No 1: Cancel', async () => { await issueTab(S, vol(1), '04-tab'); await S.loc('issue window › "Identifiers": "Clear Issue Objects URNs"', idForm(S).getByRole('link', {name: 'Clear Issue Objects URNs', exact: true})); const r = await clearObjects(S, 'Cancel', '04-cancel'); await closeWindow(S); return {...r, a1: (await ids(S, a1, '04-a1-after-cancel')).value}; }, S);
            await step('No 1: OK', async () => { await issueTab(S, vol(1), null); const r = await clearObjects(S, 'OK', '05-ok'); await closeWindow(S); return r; }, S);
            await step('after No 1', () => all('06-after1'), S);
            await step('No 4: OK', async () => { await issueTab(S, vol(4), null, {back: true}); const r = await clearObjects(S, 'OK', '07-ok'); await closeWindow(S); return r; }, S);
            await step('after No 4', () => all('08-after4'), S);
            await step('article page after', async () => { const V = await use(visitor(null, c)); return look(V, `/article/view/${a4.id}`, '09-article'); });
            // a kind unticked since its URNs were assigned
            const d = await ctx('d', {issues: issues(1), plugins: plugin(ALLK)}); const d1 = await sub(d, 'd1', galley('PDF'));
            const D = await use(session(d.u.mg, d));
            await step('Galleys unticked, then cleared', async () => {
                await toIssue(D, d1, 1); const o = {article: await assign(D, d1, '10-d1'), galley: (await item(D, {kind: 'galley', sub: d1}, '10-d1-pdf', {save: true})).urn};
                await setKinds(D, ['Issues', 'Articles']); o.tab = (await issueTab(D, vol(1), '11-tab')).text; o.clear = await clearObjects(D, 'OK', '11-ok'); await closeWindow(D);
                await setKinds(D, ALLK); o.articleAfter = (await ids(D, d1, '12-d1')).value; const g = await item(D, {kind: 'galley', sub: d1}, '12-d1-pdf'); o.galleyAfter = {assigned: g.assigned, text: g.text}; return o;
            }, D);
        }

        if (part === 'issue') {
            const c = await ctx('a', {issues: issues(1, 2, 3, 4, {number: 7}, {number: 7, year: 2025}), plugins: plugin(ALLK)});
            const a = await sub(c, 'a');
            const S = await use(session(c.u.mg, c)); const V = await use(visitor(null, c));
            const after = async (S_, c_, V_, n, lab, y) => { const r = await issueTab(S_, vol(n, y), `${lab}-back-tab`, {back: true}); await closeWindow(S_); const p = await look(V_, `/issue/view/${issueId(c_, n, y)}`, `${lab}-issue-page`); return {tab: r.text, pageLines: p.lines, pageLinks: p.links}; };
            await step('Cancel with the box ticked', async () => { const w = await publishIssue(S, vol(4), '01-cancel', {answer: 'Cancel'}); const t = await issueTab(S, vol(4), '01-cancel-tab'); await closeWindow(S); return {...w, tab: t.text}; }, S);
            await step('box as it arrives', async () => { await toIssue(S, a, 2); const w = await publishIssue(S, vol(2), '02-ticked'); return {...w, ...(await after(S, c, V, 2, '02')), article: (await ids(S, a, '02-article')).value}; }, S);
            await step('box unticked', async () => { const w = await publishIssue(S, vol(1), '03-unticked', {box: false}); return {...w, ...(await after(S, c, V, 1, '03'))}; }, S);
            await step('stored', async () => { await issueTab(S, vol(3), '04-tab'); const q = await pressSave(S, '04-save'); if (!q.windowClosed) await closeWindow(S); const w = await publishIssue(S, vol(3), '04-stored'); return {...w, ...(await after(S, c, V, 3, '04'))}; }, S);
            await step('unpublished and published again', async () => { const {IssuesScreen} = page_('apps/ojs/playwright/pages/PublishSchedulePages.js'); await new IssuesScreen(S.page, c.path).unpublish(vol(2)); const w = await publishIssue(S, vol(2), '05-again'); return {...w, ...(await after(S, c, V, 2, '05'))}; }, S);
            await step('two issues with one volume and number', async () => { const one = await publishIssue(S, vol(7), '06-first'); const two = await publishIssue(S, vol(7, 2025), '06-second'); return {one, two, afterOne: await after(S, c, V, 7, '06-first'), afterTwo: await after(S, c, V, 7, '06-second', 2025)}; }, S);
            const e = await ctx('c', {issues: issues(1, 2), plugins: plugin(ALLK, {urnSuffix: 'customId'})}); const E = await use(session(e.u.mg, e)); const VE = await use(visitor(null, e));
            await step('individual, no suffix', async () => { const w = await publishIssue(E, vol(1), '07-no-suffix'); return {...w, ...(await after(E, e, VE, 1, '07'))}; }, E);
            await step('individual, a suffix saved', async () => { await issueTab(E, vol(2), null); await sfxBox(E).fill('i2'); await sfxBox(E).blur(); const q = await pressSave(E, '08-save'); if (!q.windowClosed) await closeWindow(E); const w = await publishIssue(E, vol(2), '08-suffix'); return {...w, ...(await after(E, e, VE, 2, '08'))}; }, E);
            const x = await ctx('x', {issues: issues(1), plugins: plugin(ALLK, {urnSuffix: 'pattern', urnIssueSuffixPattern: '%j.%x', urnPublicationSuffixPattern: '%j.%a', urnRepresentationSuffixPattern: '%j.%g'})}); const X = await use(session(x.u.mg, x)); const VX = await use(visitor(null, x));
            await step('unresolved pattern', async () => { const w = await publishIssue(X, vol(1), '09-unresolved'); return {...w, ...(await after(X, x, VX, 1, '09'))}; }, X);
            const n = await ctx('n', {issues: issues(1), plugins: plugin(['Articles', 'Galleys'])}); const N = await use(session(n.u.mg, n)); const VN = await use(visitor(null, n));
            await step('"Issues" unticked', async () => { const w = await publishIssue(N, vol(1), '10-unticked-kind'); return {...w, ...(await after(N, n, VN, 1, '10'))}; }, N);
        }

        if (part === 'art') {
            const B = await ctx('b', {issues: issues(1, {number: 2, published: true}), plugins: plugin(['Articles'])}, ['mg', 'se', 'au']);
            const b1 = await sub(B, 'b1', galley('PDF')), b2 = await sub(B, 'b2', galley('PDF')), b3 = await sub(B, 'b3'), b4 = await sub(B, 'b4', {decisions: ['sendExternalReview']});
            const S = await use(session(B.u.mg, B));
            await step('t5: no issue on the version', async () => {
                const o = {before: await ids(S, b1, '01-b1-before')}; o.window = await publishing(S, b1, '01-b1', {issue: vol(1)});
                o.after = await ids(S, b1, '01-b1-after'); o.pressedAgain = await publishing(S, b1, '01-b1-again'); return o;
            }, S);
            await step('t5: the issue window closed without an issue', async () => { const f = new PublishScreen(S.page, B.path); await openPage(S, b3, 'Title & Abstract'); await f.pressPublishForIssue(); await idle(S.page); await f.closeIssueWindow(); await idle(S.page); const w = await f.publishWindow().count(); await S.snap('01-b3-closed'); return {confirmation: w, ids: await ids(S, b3, '01-b3-ids')}; }, S);
            await step('scheduled with a URN', async () => { const o = {urn: await assign(S, b1, '02-b1-assigned')}; o.window = await publishing(S, b1, '02-b1-schedule', {confirm: true}); o.after = await ids(S, b1, '02-b1-scheduled'); return o; }, S);
            await step('scheduled without a URN', async () => ({window: await publishing(S, b3, '03-b3-schedule', {issue: vol(1), confirm: true}), after: await ids(S, b3, '03-b3-scheduled')}), S);
            await step('published without a URN', async () => ({window: await publishing(S, b2, '04-b2-publish', {issue: vol(2), confirm: true}), after: await ids(S, b2, '04-b2-published')}), S);
            await step('requirements unmet', async () => { const o = {noIssue: await publishing(S, b4, '05-b4-no-issue', {issue: vol(1)})}; o.window = await publishing(S, b4, '05-b4-review'); return o; }, S);
            await step('the issue published', async () => { await publishIssue(S, vol(1), '06-issue'); return {b1: await ids(S, b1, '06-b1'), b3: await ids(S, b3, '06-b3')}; }, S);
            await step('a second version', async () => { await L.newVersion(S, b1); return {window: await publishing(S, b1, '07-b1-v2', {version: 2, confirm: true}), after: await ids(S, b1, '07-b1-v2-ids', {version: 2})}; }, S);

            const A = await ctx('ag', {issues: issues({number: 1, published: true}), plugins: plugin(ALLK)});
            const g1 = await sub(A, 'g1', {galleys: [{label: 'PDF', file: FILE}, {label: 'HTML', file: FILE}, {label: 'Remote', urlRemote: 'https://example.org/a'}]}), g2 = await sub(A, 'g2'), g3 = await sub(A, 'g3', {decisions: ['sendExternalReview'], ...galley('PDF')});
            const G = await use(session(A.u.mg, A));
            await step('Articles and Galleys: nothing assigned', async () => { for (const x of [g1, g2, g3]) await toIssue(G, x, 1); return publishing(G, g1, '08-g1'); }, G);
            await step('Articles and Galleys: some assigned', async () => { const o = {article: await assign(G, g1, '09-g1-assigned'), pdf: (await item(G, {kind: 'galley', sub: g1}, '09-g1-pdf', {save: true})).urn}; o.window = await publishing(G, g1, '09-g1-publish', {confirm: true}); o.after = await ids(G, g1, '09-g1-after'); for (const l of ['PDF', 'HTML', 'Remote']) o[`${l} after`] = await item(G, {kind: 'galley', sub: g1, label: l}, `09-g1-${l}-after`); return o; }, G);
            await step('Articles and Galleys: an article with no galley', async () => publishing(G, g2, '10-g2'), G);
            await step('Articles and Galleys: requirements unmet', async () => publishing(G, g3, '11-g3'), G);
            const O = await ctx('g', {issues: issues({number: 1, published: true}), plugins: plugin(['Galleys'])}); const o1 = await sub(O, 'o1', galley('PDF')), o2 = await sub(O, 'o2'); const Q = await use(session(O.u.mg, O));
            await step('Galleys only', async () => publishing(Q, o1, '12-o1', {issue: vol(1)}), Q);
            await step('Galleys only, an article with no galley', async () => publishing(Q, o2, '13-o2', {issue: vol(1), confirm: true}), Q);
            const I = await ctx('i', {issues: issues({number: 1, published: true}), plugins: plugin(['Issues'])}); const i1 = await sub(I, 'i1', galley('PDF')); const W = await use(session(I.u.mg, I));
            await step('Issues only', async () => publishing(W, i1, '14-i1', {issue: vol(1)}), W);
        }

        if (part === 'read') {
            const c = await ctx('', {issues: issues(1, 2), enablePublisherId: ['publication', 'galley', 'issue', 'issueGalley'], plugins: plugin(ALLK)}, ['mg', 'au', 'rd']);
            const r1 = await sub(c, 'r1', galley('PDF')), r2 = await sub(c, 'r2', galley('PDF')), r3 = await sub(c, 'r3', galley('PDF'));
            const S = await use(session(c.u.mg, c));
            await step('identifiers given', async () => {
                const o = {}; await toIssue(S, r1, 1); await toIssue(S, r2, 1); await toIssue(S, r3, 2); await L.openMeta(S, r1); o.meta = await L.saveMeta(S, 'pid-a1', '01-r1-meta'); o.r1 = await assign(S, r1, '01-r1'); o.galley = await item(S, {kind: 'galley', sub: r1}, '01-r1-pdf', {pid: 'pid-g1'});
                o.window = await publishing(S, r1, '01-r1-publish', {confirm: true}); await publishing(S, r2, '01-r2-publish', {confirm: true}); await publishing(S, r3, '01-r3-publish', {confirm: true}); return o;
            }, S);
            await step('the preview, before the issue is published', async () => look(S, `/article/view/${r1.id}`, '02-preview'), S);
            await step('issues published', async () => ({one: await publishIssue(S, vol(1), '03-issue1'), two: await publishIssue(S, vol(2), '03-issue2', {box: false})}), S);
            const pages = async (V, lab) => {
                const o = {}; const gid = sql(app, `select galley_id from publication_galleys where publication_id = ${r1.pub}`).trim();
                for (const [k, u] of [['article', `/article/view/${r1.id}`], ['article without a URN', `/article/view/${r2.id}`], ['issue', `/issue/view/${issueId(c, 1)}`], ['issue without a URN', `/issue/view/${issueId(c, 2)}`], ['current issue', '/issue/current'], ['archive', '/issue/archive'], ['home', ''], ['galley', `/article/view/${r1.id}/${gid}`], ['search', '/search/search?query=R1']]) o[k] = await look(V, u, `${lab}-${k.replace(/ /g, '-')}`);
                return o;
            };
            const V = await use(visitor(null, c)); await step('signed out', () => pages(V, '04-out'), V);
            const R = await use(visitor(c.u.rd, c)); await step('as the Reader', () => pages(R, '05-reader'), R);
            await step('issue with a URN made current on the home page', async () => { const {IssuesScreen} = page_('apps/ojs/playwright/pages/PublishSchedulePages.js'); const p = new IssuesScreen(S.page, c.path); await p.unpublish(vol(1)); await publishIssue(S, vol(1), '06-issue1-again'); return {home: await look(V, '', '06-home'), current: await look(V, '/issue/current', '06-current')}; }, S);
            await step('an earlier version', async () => { await L.newVersion(S, r1); await publishing(S, r1, '07-r1-v2', {version: 2, confirm: true}); return {current: await look(V, `/article/view/${r1.id}`, '07-current'), earlier: await look(V, `/article/view/${r1.id}/version/${r1.pub}`, '07-earlier')}; }, S);
        }

        if (part === 'res') {
            const c = await ctx('', {issues: issues(1), plugins: plugin(ALLK)}); const r = await sub(c, 'r', galley('PDF')); const S = await use(session(c.u.mg, c)); const V = await use(visitor(null, c));
            await step('resolver without its closing slash', async () => {
                const u = new UrnPluginSettings(S.page, c.path); await u.openPlugins(); await u.openSettings(); await idle(S.page); await u.resolverBox().fill('https://nbn-resolving.de'); await u.saveAccepted();
                await toIssue(S, r, 1); await assign(S, r, '01-assigned'); await publishing(S, r, '01-publish', {confirm: true}); await publishIssue(S, vol(1), '01-issue');
                return {article: await look(V, `/article/view/${r.id}`, '02-article'), issue: await look(V, `/issue/view/${issueId(c, 1)}`, '02-issue')};
            }, S);
        }

        if (part === 'roles' && isOJS) {
            const c = await ctx('', {issues: issues(1), plugins: plugin(ALLK)}, ['mg', 'ed', 'pe', 'se', 'le', 'au']); await sub(c, 'a');
            for (const k of ['ed', 'pe', 'admin', 'se', 'le', 'au']) await step(k, async () => {
                const S = await use(session(k === 'admin' ? 'admin' : c.u[k], c)); await S.page.goto(app.url(`/index.php/${c.path}/manageIssues`)); await idle(S.page);
                const grid = await S.page.locator('tr.gridRow').filter({visible: true}).count(); if (!grid) { const s = await S.snap(`${k}-no-list`); await S.close(); return {url: S.page.isClosed() ? null : S.page.url(), text: flat(s.text.main || s.aria, 300)}; }
                const tab = await issueTab(S, vol(1), `${k}-tab`); await closeWindow(S); const w = await publishIssue(S, vol(1), `${k}-publish`, {answer: 'Cancel'}); const crashes = S.crashes; await S.close(); return {tabs: tab.tabs, tab: tab.text, window: w.text, crashes};
            });
        }

        // ------------------------------------------------------------ OMP
        const appWin = (S) => S.page.getByRole('dialog').filter({has: S.page.locator('#assignPublicIdentifierForm')}).last();
        /** A row's "Awaiting Approval" (or `link`): the window read, answered. `file` takes the format's file row. */
        async function approval(S, s, label, name, {link = 'Awaiting Approval', box, answer = 'OK', file = false, author = false} = {}) {
            await openPage(S, s, 'Publication Formats', {author}); const f = formatsPage(S); await f.expectLoaded(); await idle(S.page); await sleep(500);
            const rowOf = () => (file ? f.fileRow(label, FILE) : f.formatRow(label));
            const before = flat(await rowOf().innerText()); const l = f.rowLink(rowOf(), link);
            if (!(await l.count())) { await S.snap(`${name}-no-link`); return {row: before, offered: false}; }
            await l.click(); await expect(appWin(S).getByRole('button', {name: 'OK', exact: true})).toBeVisible({timeout: T}); await idle(S.page); await sleep(300);
            const out = {row: before, ...(await readForm(appWin(S)))}; await S.snap(`${name}-window`, {read: out});
            const b = appWin(S).locator('input[name="assignURN"]'); if (box !== undefined && (await b.count())) await b.setChecked(box);
            const sent = answer === 'OK' ? S.page.waitForResponse((r) => /set-approved|set-proof-file-completion/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null) : null;
            await (answer === 'OK' ? appWin(S).getByRole('button', {name: 'OK', exact: true}) : appWin(S).getByRole('link', {name: 'Cancel', exact: true}).or(appWin(S).getByRole('button', {name: 'Cancel', exact: true})).first()).click();
            out.status = sent ? ((await sent) || {status: () => null}).status() : null;
            await expect(appWin(S)).toHaveCount(0, {timeout: T}).catch(() => { out.stillOpen = true; }); await idle(S.page); await sleep(700);
            out.rowAfter = flat(await rowOf().innerText()); out.notices = (await S.snap(name)).notices; return out;
        }
        async function available(S, s, label, name) {
            await openPage(S, s, 'Publication Formats'); const f = formatsPage(S); await f.expectLoaded(); await idle(S.page); await sleep(400);
            await f.rowLink(f.formatRow(label), 'Not Available').click(); const q = S.page.getByRole('dialog').filter({hasText: 'Make this format available to readers'}).last(); await expect(q).toBeVisible({timeout: T}); await idle(S.page);
            const text = flat(await q.innerText()); await q.getByRole('button', {name: 'OK', exact: true}).click(); await expect(q).toHaveCount(0, {timeout: T}); await idle(S.page); await sleep(700); await S.snap(name); return {text, row: flat(await f.formatRow(label).innerText())};
        }

        if (part === 'appr') {
            const c = await ctx('a', {plugins: plugin(ALLK)}); const m = await sub(c, 'm', {publicationFormats: [format('PDF'), format('EPUB'), format('MOBI'), {name: 'Remote', urlRemote: 'https://example.org/b', approved: false, available: false}]});
            const S = await use(session(c.u.mg, c));
            const tabOf = async (kind, label, lab, S_ = S, m_ = m) => { const r = await item(S_, {kind, sub: m_, label}, lab); return {assigned: r.assigned, text: r.text, tabs: r.tabs}; };
            await step('Cancel', async () => ({...(await approval(S, m, 'PDF', '01-cancel', {answer: 'Cancel'})), tab: await tabOf('format', 'PDF', '01-tab')}), S);
            await step('box as it arrives', async () => ({...(await approval(S, m, 'PDF', '02-ticked')), tab: await tabOf('format', 'PDF', '02-tab')}), S);
            await step('box unticked', async () => ({...(await approval(S, m, 'EPUB', '03-unticked', {box: false})), tab: await tabOf('format', 'EPUB', '03-tab')}), S);
            await step('stored before', async () => { const g = await item(S, {kind: 'format', sub: m, label: 'MOBI'}, '04-mobi', {save: true}); return {given: g.urn, ...(await approval(S, m, 'MOBI', '04-stored')), tab: await tabOf('format', 'MOBI', '04-tab')}; }, S);
            await step('approval taken back, given again', async () => ({back: await approval(S, m, 'PDF', '05-back', {link: 'Approved'}), tab: await tabOf('format', 'PDF', '05-tab'), again: await approval(S, m, 'PDF', '05-again')}), S);
            await step('a remote format', async () => approval(S, m, 'Remote', '06-remote'), S);
            await step('the file row: box as it arrives', async () => ({...(await approval(S, m, 'PDF', '07-file', {file: true})), tab: await tabOf('file', 'PDF', '07-tab')}), S);
            await step('the file row: box unticked', async () => ({...(await approval(S, m, 'EPUB', '08-file', {file: true, box: false})), tab: await tabOf('file', 'EPUB', '08-tab')}), S);
            const e = await ctx('c', {plugins: plugin(ALLK, {urnSuffix: 'customId'})}); const n = await sub(e, 'n', {publicationFormats: [format('PDF'), format('EPUB')]}); const E = await use(session(e.u.mg, e));
            await step('individual, no suffix', async () => ({format: await approval(E, n, 'PDF', '09-no-suffix'), file: await approval(E, n, 'PDF', '09-no-suffix-file', {file: true}), tab: await tabOf('format', 'PDF', '09-tab', E, n)}), E);
            await step('individual, a suffix saved', async () => { await openTab(E, {kind: 'format', sub: n, label: 'EPUB'}); await sfxBox(E).fill('f2'); await sfxBox(E).blur(); const q = await pressSave(E, '10-save'); if (!q.windowClosed) await closeWindow(E); return {...(await approval(E, n, 'EPUB', '10-suffix')), tab: await tabOf('format', 'EPUB', '10-tab', E, n)}; }, E);
            const x = await ctx('x', {plugins: plugin(ALLK, {urnSuffix: 'pattern', urnPublicationSuffixPattern: '%p.%m', urnChapterSuffixPattern: '%p.%c', urnRepresentationSuffixPattern: '%p.%x', urnSubmissionFileSuffixPattern: '%p.%x'})}); const y = await sub(x, 'y', {publicationFormats: [format('PDF')]}); const X = await use(session(x.u.mg, x));
            await step('unresolved pattern', async () => ({format: await approval(X, y, 'PDF', '11-unresolved'), file: await approval(X, y, 'PDF', '11-unresolved-file', {file: true}), tab: await tabOf('format', 'PDF', '11-tab', X, y)}), X);
            const o = await ctx('m', {plugins: plugin(['Monographs'])}); const p = await sub(o, 'p', {publicationFormats: [format('PDF')]}); const O = await use(session(o.u.mg, o));
            await step('"Publication Formats" and "Files" unticked', async () => ({format: await approval(O, p, 'PDF', '12-unticked'), file: await approval(O, p, 'PDF', '12-unticked-file', {file: true})}), O);
        }

        if (part === 'table') {
            const B = await ctx('b', {plugins: plugin(['Monographs'])}); const b1 = await sub(B, 'b1', {chapters: [{title: 'Chapter One'}], publicationFormats: [format('PDF')]}), b2 = await sub(B, 'b2'), b3 = await sub(B, 'b3', {decisions: ['sendExternalReview']});
            const S = await use(session(B.u.mg, B));
            await step('Monographs only, with a URN', async () => ({urn: await assign(S, b1, '01-b1'), window: await publishing(S, b1, '01-b1', {confirm: true}), after: await ids(S, b1, '01-b1-after')}), S);
            await step('Monographs only, without', async () => ({window: await publishing(S, b2, '02-b2', {confirm: true}), after: await ids(S, b2, '02-b2-after')}), S);
            await step('Monographs only, still in review', async () => publishing(S, b3, '03-b3'), S);
            const A = await ctx('a', {plugins: plugin(ALLK)}); const a1 = await sub(A, 'a1', {chapters: [{title: 'Chapter One'}, {title: 'Chapter Two'}], publicationFormats: [format('PDF'), format('EPUB'), {name: 'Remote', urlRemote: 'https://example.org/b', approved: false, available: false}]}), a2 = await sub(A, 'a2');
            const G = await use(session(A.u.mg, A));
            await step('every kind: nothing assigned', async () => publishing(G, a1, '04-a1'), G);
            await step('every kind: some assigned, published', async () => {
                const o = {chapter: (await item(G, {kind: 'chapter', sub: a1}, '05-ch1', {save: true})).urn, format: (await item(G, {kind: 'format', sub: a1}, '05-pdf', {save: true})).urn, file: (await item(G, {kind: 'file', sub: a1}, '05-pdf-file', {save: true})).urn};
                o.window = await publishing(G, a1, '05-a1', {confirm: true}); o.monograph = (await ids(G, a1, '05-a1-after')).value;
                for (const [k, i] of Object.entries({'Chapter Two': {kind: 'chapter', label: 'Chapter Two'}, EPUB: {kind: 'format', label: 'EPUB'}, 'EPUB file': {kind: 'file', label: 'EPUB'}})) { const r = await item(G, {...i, sub: a1}, `05-after-${k.replace(' ', '-')}`); o[`${k} after`] = {assigned: r.assigned, text: r.text}; }
                return o;
            }, G);
            await step('every kind: a second version', async () => { await L.newVersion(G, a1); return publishing(G, a1, '06-a1-v2', {version: 2}); }, G);
            await step('every kind: a book with nothing in it', async () => publishing(G, a2, '07-a2'), G);
            for (const [k, kinds] of [['c', ['Monographs', 'Chapters']], ['f', ['Publication Formats']], ['n', []]]) {
                const C = await ctx(k, {plugins: plugin(kinds)}); const s1 = await sub(C, 's1', {chapters: [{title: 'Chapter One'}], publicationFormats: [format('PDF')]}), s2 = await sub(C, 's2'); const Q = await use(session(C.u.mg, C));
                await step(`${kinds.join(' + ') || 'no kind'}`, async () => publishing(Q, s1, `08-${k}-full`), Q);
                await step(`${kinds.join(' + ') || 'no kind'}, a book with nothing in it`, async () => publishing(Q, s2, `08-${k}-empty`, {confirm: k === 'f'}), Q);
            }
        }

        if (part === 'book') {
            const c = await ctx('', {enablePublisherId: ['publication', 'chapter', 'representation', 'file'], plugins: plugin(ALLK)}, ['mg', 'au', 'rd']);
            const m = await sub(c, 'm', {chapters: [{title: 'Chapter One'}], publicationFormats: [format('PDF'), format('EPUB'), format('MOBI'), format('AZW')]}), n = await sub(c, 'n', {publicationFormats: [format('PDF')]});
            const S = await use(session(c.u.mg, c)); const V = await use(visitor(null, c));
            await step('identifiers given', async () => {
                const o = {monograph: await assign(S, m, '01-m')}; await L.openMeta(S, m); o.meta = await L.saveMeta(S, 'pid-m1', '01-m-meta');
                o.chapter = await item(S, {kind: 'chapter', sub: m}, '01-ch', {pid: 'pid-c1'}); for (const l of ['PDF', 'EPUB', 'MOBI', 'AZW']) o[l] = await item(S, {kind: 'format', sub: m, label: l}, `01-${l}`, {pid: `pid-${l}`}); o.file = await item(S, {kind: 'file', sub: m}, '01-file', {pid: 'pid-f1'}); return o;
            }, S);
            await step('states set', async () => ({approvePDF: await approval(S, m, 'PDF', '02-pdf-approved'), availablePDF: await available(S, m, 'PDF', '02-pdf-available'), approveEPUB: await approval(S, m, 'EPUB', '02-epub-approved'), availableMOBI: await available(S, m, 'MOBI', '02-mobi-available'),
                n: {approve: await approval(S, n, 'PDF', '02-n-approved'), available: await available(S, n, 'PDF', '02-n-available')}}), S);
            await step('published', async () => ({m: await publishing(S, m, '03-m', {confirm: true}), n: await publishing(S, n, '03-n', {confirm: true})}), S);
            const pages = async (P, lab) => { const o = {}; const ch = sql(app, `select chapter_id from submission_chapters where publication_id = ${m.pub} order by 1`).split('\n')[0]; for (const [k, u] of [['book', `/catalog/book/${m.id}`], ['book with one format', `/catalog/book/${n.id}`], ['chapter', `/catalog/book/${m.id}/c${ch}`], ['catalog', '/catalog'], ['home', '']]) o[k] = await look(P, u, `${lab}-${k.replace(/ /g, '-')}`); return o; };
            await step('signed out', () => pages(V, '04-out'), V);
            const R = await use(visitor(c.u.rd, c)); await step('as the Reader', () => pages(R, '05-reader'), R);
            await step('EPUB made available, PDF\'s approval taken back', async () => ({epub: await available(S, m, 'EPUB', '06-epub-available'), pdf: await approval(S, m, 'PDF', '06-pdf-back', {link: 'Approved'}), book: await look(V, `/catalog/book/${m.id}`, '06-book')}), S);
        }

        if (part === 'roles' && isOMP) {
            const c = await ctx('', {plugins: plugin(ALLK)}, ['mg', 'ed', 'pe', 'se', 'le', 'au']); const parts = ['pe', 'se', 'le'].map((k) => ({username: c.u[k], role: ROLE[k]})); const m = await sub(c, 'm', {participants: parts, publicationFormats: [format('PDF')]});
            for (const k of ['ed', 'pe', 'admin', 'se', 'le', 'au']) await step(k, async () => {
                const S = await use(session(k === 'admin' ? 'admin' : c.u[k], c)); await openPage(S, m, 'Publication Formats', {author: k === 'au'}); await S.snap(`${k}-page`);
                const w = await approval(S, m, 'PDF', `${k}-approval`, {answer: 'Cancel', author: k === 'au'}); const crashes = S.crashes; await S.close(); return {...w, crashes};
            });
        }


        if (part === 'dup') {
            const typed = async (S, opener, suffix, name) => { await opener(); if (suffix) { await sfxBox(S).fill(suffix); await sfxBox(S).blur(); } const q = await pressSave(S, name); if (!q.windowClosed) await closeWindow(S); return {closed: q.windowClosed, refusal: q.after && q.after.text}; };
            if (isOJS) {
                const c = await ctx('c', {issues: issues(1, 2, 3, 4), plugins: plugin(ALLK, {urnSuffix: 'customId'})}); const S = await use(session(c.u.mg, c)); const V = await use(visitor(null, c));
                await step('individual: one suffix saved on two issues, both published', async () => {
                    const o = {save1: await typed(S, () => issueTab(S, vol(1), null), 'same', '01-save1'), save2: await typed(S, () => issueTab(S, vol(2), null), 'same', '01-save2')};
                    o.publish1 = (await publishIssue(S, vol(1), '02-publish1')).urnArea; o.publish2 = (await publishIssue(S, vol(2), '02-publish2')).urnArea;
                    for (const n of [1, 2]) { o[`tab ${n}`] = (await issueTab(S, vol(n), `02-tab${n}`, {back: true})).text; await closeWindow(S); o[`page ${n}`] = (await look(V, `/issue/view/${issueId(c, n)}`, `02-page${n}`)).lines; }
                    return o;
                }, S);
                await step('individual: the same suffix on the tabs alone', async () => { const o = {save3: await typed(S, () => issueTab(S, vol(3), null), 'tabs', '03-save3'), save4: await typed(S, () => issueTab(S, vol(4), null), 'tabs', '03-save4')}; o.again3 = await typed(S, () => issueTab(S, vol(3), null), null, '03-again3'); o.again4 = await typed(S, () => issueTab(S, vol(4), null), null, '03-again4'); return o; }, S);
                const d = await ctx('d', {issues: issues({number: 7}, {number: 7, year: 2025}), plugins: plugin(ALLK)}); const D = await use(session(d.u.mg, d));
                await step('default patterns: two issues with one volume and number', async () => { const o = {first: await typed(D, () => issueTab(D, vol(7), null), null, '04-first'), second: await typed(D, () => issueTab(D, vol(7, 2025), null), null, '04-second')}; o.publishSecond = await publishIssue(D, vol(7, 2025), '04-publish-second'); o.tab = (await issueTab(D, vol(7, 2025), '04-second-tab', {back: true})).text; await closeWindow(D); return o; }, D);
            } else {
                const c = await ctx('c', {plugins: plugin(ALLK, {urnSuffix: 'customId'})}); const m = await sub(c, 'm', {publicationFormats: [format('PDF'), format('EPUB')]}); const S = await use(session(c.u.mg, c));
                for (const kind of ['format', 'file']) await step(`individual: one suffix saved on two ${kind}s, both approved`, async () => {
                    const file = kind === 'file'; const o = {}; for (const l of ['PDF', 'EPUB']) o[`save ${l}`] = await typed(S, () => openTab(S, {kind, sub: m, label: l}), `same${kind}`, `01-${kind}-${l}`);
                    for (const l of ['PDF', 'EPUB']) o[`approve ${l}`] = (await approval(S, m, l, `02-${kind}-${l}`, {file})).urnArea; for (const l of ['PDF', 'EPUB']) o[`tab ${l}`] = (await item(S, {kind, sub: m, label: l}, `03-${kind}-${l}`)).text; return o;
                }, S);
            }
        }

        if (part === 'out') {
            const c = await ctx('', {...(isOJS ? {issues: issues(1)} : {}), plugins: plugin(ALLK)}); const m = isOMP ? await sub(c, 'm', {publicationFormats: [format('PDF')]}) : null; const S = await use(session(c.u.mg, c));
            const w = () => (isOJS ? pubWin(S) : appWin(S));
            const openIt = async () => {
                if (isOJS) { const p = new IssuesPage(S.page, c.path); await S.page.goto('about:blank'); await p.open(); await p.rowAction(vol(1), 'Publish Issue'); } else { await openPage(S, m, 'Publication Formats'); const f = formatsPage(S); await f.expectLoaded(); await idle(S.page); await sleep(500); await f.rowLink(f.formatRow('PDF'), 'Awaiting Approval').click(); }
                await expect(w().locator('input[name="assignURN"]')).toBeVisible({timeout: T}); await idle(S.page); await sleep(400);
            };
            const ways = {Close: () => w().getByRole('button', {name: 'Close', exact: true}).last().click(), Cancel: () => w().getByRole('link', {name: 'Cancel', exact: true}).or(w().getByRole('button', {name: 'Cancel', exact: true})).first().click(), Escape: () => S.page.keyboard.press('Escape'), 'another address': () => S.page.goto(app.url(`/index.php/${c.path}/management/settings/website`))};
            for (const [k, go] of Object.entries(ways)) for (const change of [false, true]) await step(`${k}, ${change ? 'box unticked' : 'nothing changed'}`, async () => {
                await openIt(); if (change) await w().locator('input[name="assignURN"]').uncheck(); const n = S.asked.length; S.answer = 'dismiss'; await go(); await sleep(1500); const first = {asked: S.asked.slice(n), open: (await w().count()) > 0}; S.answer = 'accept';
                if (first.open && first.asked.length) { await go(); await sleep(1500); } await S.snap(`${k.replace(' ', '-')}-${change ? 'changed' : 'same'}`); return {...first, openAfterAccepting: (await w().count()) > 0};
            }, S);
        }

        if (part === 'unt') {
            const c = await ctx('', {...(isOJS ? {issues: issues(1)} : {}), plugins: plugin(ALLK)}); const r = await sub(c, 'r', isOJS ? galley('PDF') : {publicationFormats: [format('PDF')]}); const S = await use(session(c.u.mg, c)); const V = await use(visitor(null, c));
            const pages = async (lab) => (isOJS ? {article: await look(V, `/article/view/${r.id}`, `${lab}-article`), issue: await look(V, `/issue/view/${issueId(c, 1)}`, `${lab}-issue`)} : {book: await look(V, `/catalog/book/${r.id}`, `${lab}-book`)});
            await step('published with URNs', async () => {
                if (isOJS) { await toIssue(S, r, 1); await assign(S, r, '01-assigned'); await publishing(S, r, '01-publish', {confirm: true}); await publishIssue(S, vol(1), '01-issue'); } else { await assign(S, r, '01-assigned'); await approval(S, r, 'PDF', '01-approved'); await available(S, r, 'PDF', '01-available'); await publishing(S, r, '01-publish', {confirm: true}); }
                return pages('02-ticked');
            }, S);
            await step('their kinds unticked', async () => { await setKinds(S, [isOJS ? 'Galleys' : 'Monographs']); return pages('03-unticked'); }, S);
        }

        // ------------------------------------------------------------ OPS
        if (part === 'ctl') {
            const c = await ctx('', {enablePublisherId: ['publication', 'galley']}); const s = await sub(c, 'p', galley('PDF')); const S = await use(session(c.u.mg, c));
            await step('identifiers and posting', async () => {
                await L.openMeta(S, s); await L.saveMeta(S, 'pid-p1', '01-meta'); const g = await item(S, {kind: 'galley', sub: s}, '01-galley', {pid: 'pid-pg1'});
                await openPage(S, s, 'Title & Abstract'); await S.frame.publishingControl('Post').click(); await expect(S.frame.publishWindow()).toBeVisible({timeout: T}); await idle(S.page); await sleep(400); const w = await readConfirm(S.frame.publishWindow()); await S.snap('02-post-window', {read: w}); await S.frame.closePublishWindow();
                await L.publish(S, s); return {galley: g, window: w};
            }, S);
            await step('Issues address', async () => { const r = await S.page.goto(app.url(`/index.php/${c.path}/manageIssues`)); await idle(S.page); const x = await S.snap('03-issues'); return {status: r.status(), text: flat(x.text.main || x.aria, 300)}; }, S);
            await step('preprint page', async () => { const V = await use(visitor(null, c)); return look(V, `/preprint/view/${s.id}`, '04-preprint'); });
        }
    } catch (e) {
        fact('STOPPED', flat(e.stack || e, 900));
    } finally {
        for (const S of open) await S.close().catch(() => {});
    }
}
