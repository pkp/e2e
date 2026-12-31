// U51 on stable-3_5_0, claim check chunk K1: the publishing mode, what is restricted, the locked link
// (lines/stable-3_5_0/docs/specs/U51-subscriptions.md: Purpose; Actors rows "Choose "Publishing Mode"…", "Set an issue's
// "Access status"…", "Read an article's page and an issue's page…"; Fields, the "Access" tab; Rules 1 to 10; Settings bullets
// 1, 2; Cross-feature; register A1, A15 (the "Access" list), A17, A18, A19, OPS1, retired A30, A32; notes v1, v5, v6).
//
// Parts (PART=…, comma separated; default all of the app's; each seeds its own scratch contexts and keeps them in
// outFile('k1-state-<part>.json'), so a part alone needs nothing else; the parts that save settings (tab, issueacc, a19, none,
// doa, open, noissue, noadmin, ops1) want a new PROBE_RUN, or their state file deleted, to run again):
//   OJS  tab       a new journal: the "Access" tab as it arrives, each choice, the list, the ways out, who opens it, a new issue
//        created   the same tab on a journal made on "Create Journal"
//        issueacc  who sets an issue's access and ticks an article's "Open Access", and what a Reader then gets
//        roles     every role on the restricted journal: article, issue, "Current", "Archives", search, home, category; the dates
//        fees      the locked link's words and price per payment state;  pdfonly  the same with "Only Restrict Access to PDF…"
//        a19       payments turned off on screen, then the fees emptied
//        none      the not-online mode, every role; a control with open access before and after
//        doa       "Delayed Open Access" untouched, 3, 1, 60 and 2 Months, Disabled;  open  subscriptions switched to open access
//        noissue   publishing without an issue, removing an article from its issue, the "Open Access" box after publishing
//        noadmin   the Site Administrator with no role in the journal (the kit's sql() deletes the scratch role row)
//        purpose   the pages the Purpose and Cross-feature sections name
//        nav       the header's "Subscriptions" and "My Subscriptions" (needs ../../U08-stable-3_5_0/K1/lib.js and K2/lib.js)
//        search    the Search page's results on a restricted journal and on one not online, on an ownServer() (its jobs drained there)
//        back      an unsaved choice, the page left through the side menu, and the browser's Back: what shows, what "Save" then sends
//   OMP, OPS  absence   tabs, side menu, roles, sidebar boxes, addresses;  OPS  ops1  "Posting Mode"
//
// Run, per app, twice (PROBE_RUN=s1, then s2), one part per call or side by side through bin/par.sh:
//   PKP_E2E_LINE=stable-3_5_0 PART=tab PROBE_RUN=s1 PROBE_FEATURE=U51-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U51-stable-3_5_0/K1/k1.js
// Facts: k1-facts-<part>-<run>-<app>.json (a part that stopped has a "<step>.FAILED" fact); screens <part>-….json / .png.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, users, sql, cli, ownServer} = require('../../../probe');

const T = 30_000;
const PARTS_OF = {ojs: ['tab', 'created', 'issueacc', 'roles', 'fees', 'pdfonly', 'a19', 'none', 'doa', 'open', 'noissue', 'noadmin', 'purpose', 'nav', 'absence', 'search', 'back'], omp: ['absence'], ops: ['absence', 'ops1']};
const log = (...a) => console.log('[k1]', ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const PDF = {label: 'PDF', file: 'article.pdf'}, HTML = {label: 'HTML', file: 'article.html'}, DATA = {label: 'Data', file: 'notes.md', genre: 'Data Set'};
const PAY = {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Send a cheque to K1.'};
const INDIV = {name: 'K1 Individual', cost: 10, currency: 'USD', duration: 12};
const ROLES = {mg: 'manager', ed: 'editor', pe: 'productionEditor', se: 'sectionEditor', ge: 'guestEditor', ce: 'copyeditor', ds: 'designer', fc: 'funding', ix: 'indexer', le: 'layoutEditor',
    mk: 'marketing', pr: 'proofreader', eb: 'editorialBoardMember', sm: 'subscriptionManager', au: 'author', au2: 'author', tr: 'translator', rv: 'externalReviewer', rd: 'reader', sb: 'reader'};
const YEAR = new Date().getFullYear();
const I = (v, n, y, extra = {}) => ({volume: v, number: n, year: y, published: true, ...extra});
const nameOf = (v, n, y) => `Vol. ${v} No. ${n} (${y})`;

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOPS = app.name === 'ops';
    const parts = (process.env.PART ? process.env.PART.split(',') : PARTS_OF[app.name]).filter((p) => PARTS_OF[app.name].includes(p));
    let part = null, S = null;
    const save = () => fs.writeFileSync(outFile(`k1-state-${part}.json`), JSON.stringify(S, null, 1));
    const fact = (k, v) => { record(`k1-facts-${part}`, {[k]: v}, {merge: true}); log(`[${app.name} ${part} ${k}]`, JSON.stringify(v).slice(0, 1800)); };

    // ---- seeds: a context {path, p, issues, u(k)} and a submission {id, pub, title}
    async function ctx(key, roles, spec = {}) {
        if (!S.C[key]) {
            const p = tag(`u51vk1${key}`);
            const r = await app.api.createContext({tag: p, ...spec, context: {name: `U51 K1 ${key}`, acronym: 'KONE', contactName: 'K1 Principal', contactEmail: `${p}pc@mail.test`, ...(spec.context || {})},
                users: roles.map((k) => ({username: `${p}${k}`, roles: [ROLES[k]], givenName: k.toUpperCase(), familyName: `K1${k}`})),
                ...(spec.subscriptions ? {subscriptions: spec.subscriptions.map((s) => ({...s, user: `${p}${s.user}`}))} : {})});
            S.C[key] = {path: r.path || p, p, issues: r.issues || [], id: r.contextId}; save(); log('seeded', key, S.C[key].path);
        }
        const c = S.C[key];
        return {...c, u: (k) => `${c.p}${k}`, issue: (v, n, y) => (c.issues.find((i) => String(i.volume) === String(v) && String(i.number) === String(n) && String(i.year) === String(y)) || {}).id};
    }
    async function sub(c, key, k, spec, by = 'au') {
        const id = `${key}.${k}`;
        if (!S.s[id]) {
            const title = `Kestrel ${k} ${c.p}`;
            const r = await app.api.createSubmission({tag: `${c.p}${k}`, context: c.path, submitter: c.u(by), title, ...spec});
            S.s[id] = {id: r.submissionId, pub: r.publicationId, title}; save();
        }
        return S.s[id];
    }
    const pubIn = (v, n, y, extra = {}) => ({published: true, issue: {volume: v, number: n, year: y}, ...extra});


    let {page, close} = await launch(app);
    const dialogs = [];
    page.on('dialog', async (d) => {
        dialogs.push({type: d.type(), message: d.message(), url: page.url()});
        if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
    });
    const downloads = [];
    page.on('download', (d) => downloads.push({name: d.suggestedFilename(), url: d.url()}));
    let who = 'visitor';

    async function snap(name, extra = {}) {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), screenError: flat(e.message, 300)}; }
        Object.assign(s, extra, {who});
        record(`${part}-${name}`, s);
        await shot(page, `${part}-${name}`).catch(() => {});
        return s;
    }
    async function sect(name, fn) {
        log(`--- ${name}`);
        try { return await fn(); } catch (e) {
            log(`[${name} FAILED]`, String(e.stack || e).split('\n').slice(0, 5).join(' | '));
            fact(`${name}.FAILED`, flat(e.stack || e.message, 1500));
            await snap(`zz-failed-${name}`).catch(() => {});
            return null;
        }
    }
    const cUrl = (ctx, p) => app.url(`/index.php/${ctx}${p}`);
    const as = async (user, ctx) => {
        await signIn(page, user, {contextPath: ctx}).catch(async (e) => {
            log('signIn landed slowly', user, flat(e.message, 120));
        });
        await idle(page).catch(() => {});
        who = user;
    };
    const visitor = async () => { await signOut(page).catch(() => {}); who = 'visitor'; };

    /** What a reader page shows, read in the page (the frontend has no main landmark). */
    async function readerFacts() {
        return page.evaluate(() => {
            const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const vis = (e) => e.getClientRects().length > 0;
            const body = document.body ? document.body.innerText : '';
            // the padlock or file icon: ::before on a button link, ::after on one under "Additional Files"
            const glyph = (a) => { for (const p of ['::before', '::after']) { const m = /[\ue000-\uf8ff]/.exec(getComputedStyle(a, p).content); if (m) return {f023: 'padlock', f1c1: 'pdf file', f0f6: 'file'}[m[0].charCodeAt(0).toString(16)] || m[0].charCodeAt(0).toString(16); } return null; };
            const galleys = [...document.querySelectorAll('a.obj_galley_link, a.obj_galley_link_supplementary')].filter(vis).map((a) => {
                const where = a.closest('.obj_issue_toc > .galleys, .obj_issue_toc .galleys:not(.obj_article_summary .galleys)') && !a.closest('.obj_article_summary') ? 'fullIssue'
                    : a.closest('.obj_article_summary') ? `toc:${t((a.closest('.obj_article_summary').querySelector('.title') || {}).innerText).slice(0, 60)}`
                        : a.classList.contains('obj_galley_link_supplementary') ? 'supplementary' : 'article';
                return {where, label: t(a.innerText), cls: a.className, sr: t((a.querySelector('.pkp_screen_reader') || {}).textContent) || null,
                    cost: t((a.querySelector('.purchase_cost') || {}).textContent) || null, href: a.href.replace(location.origin, ''),
                    icon: glyph(a)};
            });
            return {
                title: document.title,
                h1: [...document.querySelectorAll('h1')].filter(vis).map((e) => t(e.innerText)).filter(Boolean),
                galleyView: !!document.querySelector('header.header_view'),
                pdfFrame: !!document.querySelector('iframe[src*="pdfJsViewer"], iframe[src*="pdf.js"]'),
                htmlFrame: !!document.querySelector('iframe[name="htmlFrame"], #htmlGalleyFrame, .galley_view iframe'),
                nav: [...document.querySelectorAll('.pkp_navigation_primary a, #navigationPrimary a')].map((a) => t(a.innerText)).filter(Boolean),
                userNav: [...document.querySelectorAll('#navigationUser a, .pkp_navigation_user a')].map((a) => t(a.innerText)).filter(Boolean),
                blocks: [...document.querySelectorAll('.pkp_structure_sidebar .pkp_block')].map((b) => t(b.innerText).slice(0, 240)),
                notices: [...document.querySelectorAll('.pkp_notification, .cmp_notification, [role=alert], .pkp_form_error')].filter(vis).map((e) => t(e.innerText)).filter(Boolean),
                denied: /does not have access to this operation|does not publish its content online/i.test(body),
                loginForm: !!document.querySelector('form.cmp_form.login, form#login, .page_login form'),
                abstract: t((document.querySelector('.item.abstract') || {}).innerText).slice(0, 200) || null,
                authors: t((document.querySelector('.item.authors') || {}).innerText).slice(0, 200) || null,
                references: t((document.querySelector('.item.references') || {}).innerText).slice(0, 300) || null,
                tocTitles: [...document.querySelectorAll('.obj_issue_toc .obj_article_summary .title')].map((e) => t(e.innerText).slice(0, 80)),
                bodyStart: t(body).slice(0, 900), bodyFull: t(body).slice(0, 6000),
                galleys,
            };
        }).catch((e) => ({err: flat(e.message, 200)}));
    }
    /** Land on an address (typed), record the redirect chain and the screen. */
    async function land(p, name, extra = {}) {
        const chain = [];
        const onResp = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) chain.push(`${r.status()} ${r.url().replace(app.baseURL, '')}`); } catch (e) { /* none */ } };
        page.on('response', onResp);
        const dl0 = downloads.length;
        await page.goto(p.startsWith('http') ? p : app.url(p)).catch((e) => chain.push(`goto error ${flat(e.message, 120)}`));
        await idle(page).catch(() => {});
        page.off('response', onResp);
        const f = await readerFacts();
        f.url = page.url().replace(app.baseURL, '');
        f.chain = chain;
        f.download = downloads.slice(dl0).map((d) => d.name);
        await snap(name, {landing: f, ...extra});
        return f;
    }
    /** Press a link on the current page (a galley), follow what happens, record the landing. */
    async function press(a, name, extra = {}) {
        const info = await a.evaluate((e) => ({href: e.href.replace(location.origin, ''), label: e.innerText.replace(/\s+/g, ' ').trim(), from: location.pathname})).catch(() => null);
        if (!info) { const r = {missing: true}; await snap(name, {press: r, ...extra}); return r; }
        const chain = [];
        const onResp = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) chain.push(`${r.status()} ${r.url().replace(app.baseURL, '')}`); } catch (e) { /* none */ } };
        page.on('response', onResp);
        const dl0 = downloads.length;
        const what = new Promise((res) => {
            const timer = setTimeout(() => res('none'), 12_000);
            const onNav = (fr) => { if (fr === page.mainFrame()) { clearTimeout(timer); page.off('framenavigated', onNav); res('nav'); } };
            page.on('framenavigated', onNav);
            page.once('download', () => { clearTimeout(timer); res('download'); });
        });
        await a.click().catch((e) => chain.push(`click error ${flat(e.message, 100)}`));
        const kind = await what;
        await page.waitForLoadState('load').catch(() => {});
        await idle(page).catch(() => {});
        await sleep(300);
        page.off('response', onResp);
        const f = await readerFacts();
        f.url = page.url().replace(app.baseURL, '');
        f.chain = chain; f.kind = kind; f.pressed = info;
        f.download = downloads.slice(dl0).map((d) => d.name);
        await snap(name, {press: f, ...extra});
        return f;
    }
    const brief = (f) => f && ({url: f.url, chain: f.chain, kind: f.kind, h1: f.h1, galleyView: f.galleyView, pdf: f.pdfFrame, html: f.htmlFrame,
        denied: f.denied, login: f.loginForm, download: f.download && f.download.length ? f.download : undefined, notices: f.notices && f.notices.length ? f.notices : undefined,
        body: (f.denied || f.loginForm || !f.galleyView) ? flat(f.bodyStart, 420) : undefined});
    const lockOf = (f) => (f.galleys || []).map((g) => ({where: g.where, label: g.label, locked: /restricted/.test(g.cls), sr: g.sr, cost: g.cost, icon: g.icon}));
    const galleyLink = (label, where = 'article') => {
        if (where === 'fullIssue') return page.locator('.obj_issue_toc > .galleys a.obj_galley_link, .obj_issue_toc .heading ~ .galleys a.obj_galley_link').filter({hasText: label}).first();
        if (where === 'supplementary') return page.locator('a.obj_galley_link_supplementary').filter({hasText: label}).first();
        return page.locator('.item.galleys a.obj_galley_link').filter({hasText: new RegExp(`${label}\\s*(\\(|$)`)}).first();
    };
    const tocGalley = (title, label) => page.locator('.obj_article_summary').filter({hasText: title}).locator('a.obj_galley_link').filter({hasText: label}).first();
    /** Sign in on the Login page the browser is on (after a redirect), as the given user. */
    async function signInHere(user) {
        await page.locator('input[name=username]').fill(user);
        await page.locator('input[name=password]').evaluate((e) => e.removeAttribute('maxlength'));
        await page.locator('input[name=password]').fill(users.getPassword(user));
        const chain = [];
        const onResp = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) chain.push(`${r.status()} ${r.url().replace(app.baseURL, '')}`); } catch (e) { /* none */ } };
        page.on('response', onResp);
        await page.locator('form.cmp_form.login button[type=submit], .page_login button[type=submit]').first().click();
        await page.waitForURL((u) => !u.pathname.includes('/login'), {timeout: 15_000, waitUntil: 'commit'}).catch(() => {});
        await page.waitForLoadState('load').catch(() => {});
        await idle(page).catch(() => {});
        page.off('response', onResp);
        who = user;
        const f = await readerFacts();
        f.url = page.url().replace(app.baseURL, ''); f.chain = chain;
        return f;
    }
    const W = () => page.locator('[role="dialog"]:visible').last();

    // ---- Settings › Distribution › Access (Vue form)
    const accessPanel = () => page.locator('#access');
    async function openAccessTab(ctx) {
        await page.goto(cUrl(ctx, '/management/settings/distribution')); await idle(page);
        await page.getByRole('tab', {name: 'Access', exact: true}).click(); await idle(page); await sleep(400);
        await accessPanel().locator('form').first().waitFor({timeout: T});
    }
    async function readAccess() {
        return accessPanel().evaluate((root) => {
            const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const vis = (e) => e.getClientRects().length > 0;
            const radios = [...root.querySelectorAll('input[type=radio]')].map((r) => ({name: r.name, value: r.value, checked: r.checked, label: t((r.closest('label') || {}).innerText), visible: vis(r)}));
            const selects = [...root.querySelectorAll('select')].map((s) => ({name: s.name, visible: vis(s), value: s.value, selected: s.selectedIndex >= 0 ? t(s.options[s.selectedIndex].text) : null,
                label: t((root.querySelector(`label[for="${s.id}"]`) || {}).innerText), count: s.options.length, first: [...s.options].slice(0, 4).map((o) => t(o.text)), last: t((s.options[s.options.length - 1] || {}).text)}));
            const legends = [...root.querySelectorAll('legend, .pkpFormFieldLabel, label.pkpFormFieldLabel')].filter(vis).map((e) => t(e.innerText));
            return {radios, selects, legends, text: t(root.innerText).slice(0, 1500)};
        });
    }
    async function saveAccess(name) {
        const resp = page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && ['PUT', 'POST'].includes(r.request().method()), {timeout: T}).catch(() => null);
        await accessPanel().getByRole('button', {name: 'Save', exact: true}).click();
        const r = await resp;
        const saved = await accessPanel().locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 10_000}).then(() => true).catch(() => false);
        const status = await accessPanel().locator('[role="status"]').allInnerTexts().catch(() => []);
        const res = {status: r ? r.status() : null, method: r ? r.request().method() : null, saved, statusTexts: status.map((x) => flat(x, 80)), post: r ? flat(r.request().postData(), 300) : null,
            errors: await accessPanel().locator('.pkpFieldError').allInnerTexts().catch(() => [])};
        await snap(name, {save: res});
        return res;
    }

    // ---- the legacy grids (Issues)
    const gridRows = (scope) => scope.locator('tr.gridRow');
    async function readGrid(scope) {
        return scope.evaluate((root) => [...root.querySelectorAll('table')].filter((t) => t.getClientRects().length).map((t) => ({
            columns: [...t.querySelectorAll('thead th')].map((th) => th.innerText.trim()),
            rows: [...t.querySelectorAll('tbody tr')].filter((tr) => tr.getClientRects().length && !tr.classList.contains('row_controls')).map((tr) => tr.innerText.replace(/\s+/g, ' ').trim()),
        }))).catch((e) => [{err: String(e.message).slice(0, 200)}]);
    }
    async function rowActions(row) {
        const id = await row.getAttribute('id');
        await row.locator('a.show_extras').first().click(); await sleep(350);
        const ctl = page.locator(`[id="${id}-control-row"]`);
        const links = await ctl.locator('a').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.innerText.trim())).catch(() => []);
        return {id, links, ctl};
    }
    const issueRow = (scope, name) => gridRows(scope).filter({has: page.getByRole('link', {name, exact: true})}).first();
    async function issuesPage(ctx, tab = 'Future Issues') {
        await page.goto(cUrl(ctx, '/manageIssues')); await idle(page);
        if (tab !== 'Future Issues') { await page.getByRole('tab', {name: tab, exact: true}).click(); await idle(page); }
        const panel = page.getByRole('tabpanel', {name: tab});
        await panel.locator('table').first().waitFor({timeout: T}).catch(() => {});
        await idle(page); await sleep(200);
        return panel;
    }
    async function openIssue(ctx, name, tab = 'Future Issues') {
        const panel = await issuesPage(ctx, tab);
        await panel.getByRole('link', {name, exact: true}).first().click();
        await page.waitForFunction(() => { const d = [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).pop(); return d && d.querySelector('[role=tab]'); }, null, {timeout: T}).catch(() => {});
        await idle(page); await sleep(400);
        return W();
    }
    async function windowTabs() { return (await W().getByRole('tab').allInnerTexts().catch(() => [])).map((x) => x.trim()); }
    async function windowTab(tabName) {
        await W().getByRole('tab', {name: tabName, exact: true}).click();
        await idle(page); await sleep(500);
        return W().getByRole('tabpanel', {name: tabName});
    }
    async function cancelWindow() {
        const w = W();
        const c = w.getByRole('link', {name: 'Cancel', exact: true});
        if (await c.count()) await c.first().click().catch(() => {});
        else await w.getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {});
        await idle(page); await sleep(700);
    }
    /** The issue window's Access tab: read its form; optionally set the status and save. */
    async function issueAccess(ctx, name, tab, set, snapName) {
        await openIssue(ctx, name, tab);
        const tabs = await windowTabs();
        if (!tabs.includes('Access')) { await snap(snapName, {tabs}); await cancelWindow(); return {tabs}; }
        const panel = await windowTab('Access');
        const form = panel.locator('form').first();
        await form.locator('select').first().waitFor({timeout: T}).catch(() => {});
        await sleep(300);
        const read = async () => form.evaluate((f) => ({
            status: (() => { const s = f.querySelector('select'); return s ? s.options[s.selectedIndex].text : null; })(),
            date: (f.querySelector('input[name="openAccessDate"]') || f.querySelector('input[type=text]') || {}).value || null,
            text: f.innerText.replace(/\s+/g, ' ').trim().slice(0, 400),
        })).catch((e) => ({err: flat(e.message, 200)}));
        const before = await read();
        let saved = null;
        if (set) {
            await form.locator('select').first().selectOption({label: set});
            const resp = page.waitForResponse((r) => r.request().method() === 'POST' && /access|update/i.test(r.url()), {timeout: T}).catch(() => null);
            await form.getByRole('button', {name: 'Save', exact: true}).click();
            const r = await resp; await idle(page); await sleep(700);
            saved = {status: r ? r.status() : null, url: r ? r.url().replace(app.baseURL, '').slice(0, 140) : null};
        }
        await snap(snapName, {tabs, before, saved});
        if (await W().isVisible().catch(() => false)) await cancelWindow();
        return {tabs, before, saved};
    }
    async function publishIssue(ctx, name) {
        const panel = await issuesPage(ctx);
        const ra = await rowActions(issueRow(panel, name));
        await ra.ctl.getByRole('link', {name: 'Publish Issue', exact: true}).click();
        const w = page.locator('[role="dialog"]:visible').filter({has: page.getByRole('heading', {name: 'Publish Issue'})}).last();
        await w.locator('input[name=sendIssueNotification]').waitFor({timeout: T});
        const box = w.locator('input[name=sendIssueNotification]');
        const boxDefault = await box.isChecked();
        if (boxDefault) await box.uncheck();
        const text = flat(await w.innerText().catch(() => ''), 500);
        const posted = page.waitForResponse((r) => r.request().method() === 'POST' && /publish-issue/.test(r.url()), {timeout: T}).catch(() => null);
        await w.getByRole('button', {name: 'OK', exact: true}).click();
        const rp = await posted; await idle(page); await sleep(1000);
        return {status: rp ? rp.status() : null, boxDefault, text};
    }
    /** The editorial side menu, read without clicking. */
    async function readNav() {
        const nav = page.getByRole('navigation', {name: 'Site Navigation'});
        if (!(await nav.count().catch(() => 0))) return {present: false, url: page.url().replace(app.baseURL, '')};
        const groups = await nav.locator('[role="button"][aria-controls]').evaluateAll((els) => els.map((e) => {
            const region = document.getElementById(e.getAttribute('aria-controls') || '');
            return `${(e.getAttribute('aria-label') || e.textContent).replace(/\s+/g, ' ').trim()}${region ? ' › ' + [...region.querySelectorAll('[role="treeitem"]')].map((li) => (li.getAttribute('aria-label') || li.textContent).replace(/\s+/g, ' ').trim()).join(', ') : ''}`;
        })).catch(() => []);
        const single = await nav.locator('a').evaluateAll((els) => els.map((a) => `${a.textContent.replace(/\s+/g, ' ').trim()} -> ${(a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')}`)).catch(() => []);
        return {present: true, groups, links: single.filter((l) => /payments|subscription/i.test(l))};
    }
    async function distributionTabs(ctx) {
        await page.goto(cUrl(ctx, '/management/settings/distribution')); await idle(page);
        return (await page.getByRole('tab').allInnerTexts().catch(() => [])).map((x) => flat(x, 60));
    }
    async function rolesList(ctx) {
        await page.goto(cUrl(ctx, '/management/settings/access')); await idle(page);
        const tab = page.getByRole('tab', {name: 'Roles', exact: true});
        if (await tab.count()) { await tab.first().click(); await idle(page); await sleep(800); }
        const text = await page.locator('#roles, [id$="roles"]').first().innerText().catch(() => null);
        await snap('roles-tab');
        return flat(text, 2500);
    }
    async function notifRow(user, ctx, mode, rowRe = /made open access/) {
        await as(user, ctx);
        await page.goto(cUrl(ctx, '/user/profile/notificationSettings')); await idle(page);
        const form = page.locator('form#notificationSettingsForm');
        await form.waitFor({timeout: T});
        const rowBoxes = await form.evaluate((f, src) => {
            const re = new RegExp(src);
            const boxes = [...f.querySelectorAll('input[type=checkbox]')];
            const sec = boxes.map((b) => b.closest('ul')).find((s) => s && re.test(s.innerText));
            const labels = [...f.querySelectorAll('label')].map((l) => l.innerText.replace(/\s+/g, ' ').trim()).filter((x) => re.test(x));
            return {boxes: sec ? [...sec.querySelectorAll('input[type=checkbox]')].map((b) => ({id: b.id, checked: b.checked, label: ((b.closest('label') || document.querySelector(`label[for="${b.id}"]`) || {}).innerText || '').replace(/\s+/g, ' ').trim()})) : [], labels,
                secText: sec ? sec.innerText.replace(/\s+/g, ' ').trim().slice(0, 300) : null};
        }, rowRe.source);
        const ids = rowBoxes.boxes.map((b) => b.id);
        if (mode === 'off' && ids[0]) await page.locator(`[id="${ids[0]}"]`).uncheck();
        if (mode === 'emailOff' && ids[1]) await page.locator(`[id="${ids[1]}"]`).check();
        let after = null;
        if (mode !== 'read') {
            const r = page.waitForResponse((x) => x.request().method() === 'POST' && /notification/i.test(x.url()), {timeout: T}).catch(() => null);
            await form.getByRole('button', {name: 'Save', exact: true}).click();
            await r; await idle(page);
            await page.goto(cUrl(ctx, '/user/profile/notificationSettings')); await idle(page);
            after = await page.locator('form#notificationSettingsForm').evaluate((f, list) => list.map((id) => { const b = f.querySelector(`[id="${id}"]`); return {id, checked: b && b.checked}; }), ids).catch(() => null);
        }
        await snap(`notif-${mode}-${user.slice(-3)}`, {rowBoxes, after});
        return {rowBoxes, after};
    }


    // ---- shared reads
    const LIST = 'select[name=delayedOpenAccessDuration]';
    const mode = (re) => accessPanel().getByRole('radio', {name: re}).check();
    const SUBS = /require subscriptions/, OPEN = /provide open access/, NONE = /will not be used/;
    const picked = (a) => a.radios.filter((r) => r.checked && r.name === 'publishingMode').map((r) => r.label);
    const accessOf = (a) => ({picked: picked(a), lists: a.selects, legends: a.legends});
    const saveMode = async (c, re, name) => { await openAccessTab(c.path); await mode(re); await sleep(300); return saveAccess(name); };
    /** One reader page in short. */
    const page1 = (f) => ({url: f.url, chain: f.chain.slice(0, 4), h1: f.h1, denied: f.denied, login: f.loginForm, notices: f.notices, body: (f.denied || f.loginForm) ? flat(f.bodyStart, 260) : undefined});
    const nav1 = (f) => (f.nav || []).filter(Boolean);
    /** Press a galley from a page opened fresh for it. */
    async function pressOn(p, link, name) { await land(p, `${name}-page`); return brief(await press(link(), name)); }
    async function issueToc(c, name, snapName, tab = 'Back Issues') {
        await openIssue(c.path, name, tab);
        await W().locator('tr.gridRow').first().waitFor({timeout: 8000}).catch(() => {});
        const o = {tabs: await windowTabs(), grid: await readGrid(W()), boxes: await W().locator('tr.gridRow input[type=checkbox]').evaluateAll((els) => els.map((e) => ({checked: e.checked, disabled: e.disabled, row: e.closest('tr').innerText.replace(/\s+/g, ' ').trim().slice(0, 80)}))).catch(() => [])};
        await snap(snapName, o);
        return o;
    }
    /** Tick or untick "Open Access" on the first article of the open "Table of Contents". */
    async function pressOpenAccess(title) {
        const cb = W().locator('tr.gridRow').filter({hasText: title}).locator('input[type=checkbox]').first();
        const set = page.waitForResponse((r) => /set-access-status|setAccessStatus/i.test(r.url()), {timeout: T}).catch(() => null);
        await cb.click(); const r = await set; await idle(page); await sleep(600);
        return {status: r ? r.status() : null, checkedAfter: await W().locator('tr.gridRow').filter({hasText: title}).locator('input[type=checkbox]').first().isChecked().catch(() => null)};
    }
    async function createIssue(c, v, n, y, name) {
        const panel = await issuesPage(c.path, 'Future Issues');
        await panel.getByRole('link', {name: 'Create Issue', exact: true}).click();
        const f = page.locator('form#issueForm:visible').last();
        await f.locator('input[name=volume]').waitFor({timeout: T}); await idle(page); await sleep(300);
        await f.locator('input[name=volume]').fill(String(v)); await f.locator('input[name=number]').fill(String(n)); await f.locator('input[name=year]').fill(String(y));
        const tb = f.getByRole('checkbox', {name: 'Title', exact: true});
        if (await tb.isChecked().catch(() => false)) await tb.click();
        const resp = page.waitForResponse((r) => r.request().method() === 'POST' && /update/.test(r.url()), {timeout: T}).catch(() => null);
        await f.getByRole('button', {name: 'Save', exact: true}).click();
        const r = await resp; await idle(page); await sleep(800);
        await snap(name);
        if (await W().isVisible().catch(() => false)) await cancelWindow();
        return r ? r.status() : null;
    }
    const enter = (c, k) => (k === 'visitor' ? visitor() : as(k === 'admin' ? 'admin' : c.u(k), c.path));

    const P = {};

    // ================================================================== tab: a new journal's "Access" tab (Rules 1, 3, 5; A1, A15, A17)
    P.tab = async () => {
        const c = await ctx('tab', ['mg', 'ed', 'pe', 'sm', 'se', 'ge', 'ce', 'au', 'rv', 'rd'], {issues: [I(1, 1, YEAR, {galleys: [PDF]})]});
        const R = await sub(c, 'tab', 'R', pubIn(1, 1, YEAR, {galleys: [PDF, HTML, DATA]}));
        await sect('fresh', async () => {
            const o = {};
            for (const k of ['visitor', 'rd']) {
                await enter(c, k);
                o[k] = {article: lockOf(await land(`/index.php/${c.path}/article/view/${R.id}`, `fresh-${k}-article`))};
                o[k].pdf = brief(await press(galleyLink('PDF'), `fresh-${k}-pdf`));
                const f = await land(`/index.php/${c.path}/issue/view/${c.issue(1, 1, YEAR)}`, `fresh-${k}-issue`);
                o[k].issue = lockOf(f); o[k].nav = nav1(f);
                o[k].full = brief(await press(galleyLink('PDF', 'fullIssue'), `fresh-${k}-full`));
            }
            fact('fresh', o);
        });
        await sect('who', async () => {
            const o = {};
            for (const k of ['mg', 'ed', 'pe', 'admin', 'sm', 'se', 'ge', 'ce', 'au', 'rv', 'rd', 'visitor']) {
                await enter(c, k);
                const f = await land(`/index.php/${c.path}/management/settings/distribution`, `who-${k}`);
                o[k] = {...page1(f), tabs: await page.getByRole('tab').allInnerTexts().then((a) => a.map((x) => flat(x, 40))).catch(() => [])};
                if (o[k].tabs.includes('Access')) { await page.getByRole('tab', {name: 'Access', exact: true}).click(); await idle(page); await sleep(400); o[k].access = accessOf(await readAccess()); await snap(`who-${k}-access`); }
            }
            fact('who', o);
        });
        await enter(c, 'mg');
        await sect('arrive', async () => {
            const o = {issueBefore: await issueToc(c, nameOf(1, 1, YEAR), 'issue-before')}; await cancelWindow();
            await openAccessTab(c.path);
            o.arrive = await readAccess(); await snap('arrive', {access: o.arrive});
            for (const [k, re] of [['second', SUBS], ['first', OPEN], ['third', NONE], ['secondAgain', SUBS]]) { await mode(re); await sleep(400); o[k] = accessOf(await readAccess()); await snap(`choice-${k}`, {access: o[k]}); }
            o.options = await accessPanel().locator(LIST).locator('option').evaluateAll((e) => e.map((x) => x.text.trim()));
            // an unsaved choice: another tab and back, the side menu and back, the browser's Back, a reload
            const d0 = dialogs.length;
            await page.getByRole('tab', {name: 'License', exact: true}).click(); await idle(page); await sleep(300);
            await page.getByRole('tab', {name: 'Access', exact: true}).click(); await idle(page); await sleep(300);
            o.afterTabAndBack = picked(await readAccess());
            const menu = page.getByRole('navigation', {name: 'Site Navigation'});
            await menu.getByRole('link', {name: 'Journal', exact: true}).first().click(); await page.waitForURL(/settings\/context/, {timeout: T}); await idle(page);
            await snap('left-by-menu');
            await menu.getByRole('link', {name: 'Distribution', exact: true}).first().click(); await page.waitForURL(/settings\/distribution/, {timeout: T}); await idle(page);
            await page.getByRole('tab', {name: 'Access', exact: true}).click(); await idle(page); await sleep(400);
            o.afterMenuAndBack = accessOf(await readAccess()); await snap('back-by-menu');
            await mode(NONE); await sleep(300);
            // a tab chosen adds a history entry of its own, so Back is pressed until the page is left
            o.browserBack = {presses: 0}; while (/settings\/distribution/.test(page.url()) && o.browserBack.presses < 5) { await page.goBack(); await idle(page); o.browserBack.presses++; } o.browserBack.url = page.url().replace(app.baseURL, ''); await snap('left-by-back');
            for (let n = 0; n < 5 && !/settings\/distribution/.test(page.url()); n++) { await page.goForward(); await idle(page); }
            await sleep(400); await page.getByRole('tab', {name: 'Access', exact: true}).click(); await idle(page); await sleep(400);
            o.browserBack.then = picked(await readAccess());
            await mode(NONE); await sleep(300); await page.reload(); await idle(page);
            if (!(await accessPanel().isVisible().catch(() => false))) await page.getByRole('tab', {name: 'Access', exact: true}).click();
            await idle(page); await sleep(400); o.afterReload = picked(await readAccess());
            o.leaveDialogs = dialogs.slice(d0);
            fact('arrive', o);
        });
        await sect('save', async () => {
            const o = {};
            await openAccessTab(c.path); await mode(SUBS); await sleep(300);
            o.save = await saveAccess('saved-subs'); o.right = accessOf(await readAccess());
            await openAccessTab(c.path); o.reload = accessOf(await readAccess()); await snap('reloaded-subs', {access: o.reload});
            o.saveUntouched = await saveAccess('saved-untouched');
            await openAccessTab(c.path); o.reloadUntouched = accessOf(await readAccess()); await snap('reloaded-untouched');
            o.issueAfter = await issueAccess(c.path, nameOf(1, 1, YEAR), 'Back Issues', null, 'issue-after-access');
            o.tocAfter = await issueToc(c, nameOf(1, 1, YEAR), 'issue-after-toc'); await cancelWindow();
            o.newIssue = await createIssue(c, 5, 1, YEAR, 'new-issue'); o.newIssueAccess = await issueAccess(c.path, nameOf(5, 1, YEAR), 'Future Issues', null, 'new-issue-access');
            for (const lab of ['1 Months', 'Disabled']) {
                await openAccessTab(c.path); await accessPanel().locator(LIST).selectOption({label: lab});
                const s = await saveAccess(`saved-${lab.replace(' ', '-')}`); await openAccessTab(c.path);
                o[lab] = {save: s, reload: (await readAccess()).selects}; await snap(`reloaded-${lab.replace(' ', '-')}`);
            }
            fact('save', o);
        });
        await sect('modes', async () => {
            const o = {};
            for (const [k, re] of [['none', NONE], ['open', OPEN], ['subs', SUBS]]) {
                o[k] = {save: await saveMode(c, re, `mode-${k}-saved`)};
                await openAccessTab(c.path); o[k].reload = accessOf(await readAccess()); await snap(`mode-${k}-reloaded`);
                if (k === 'open') { await createIssue(c, 5, 2, YEAR, 'new-issue-open'); o[k].window = await issueToc(c, nameOf(5, 2, YEAR), 'new-issue-open-window', 'Future Issues'); await cancelWindow(); }
            }
            o.issueMadeOpen = await issueAccess(c.path, nameOf(5, 2, YEAR), 'Future Issues', null, 'issue-made-open-access');
            fact('modes', o);
        });
    };

    // ================================================================== created: the same on a journal made on "Create Journal"
    P.created = async () => {
        await sect('created', async () => {
            const o = {}, p = tag('u51vk1cj');
            await as('admin', app.contextPath);
            await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page);
            await page.getByRole('link', {name: 'Create Journal', exact: true}).click();
            await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
            for (const [k, v] of [['name', `K1 made ${p}`], ['acronym', 'KMC'], ['urlPath', p], ['contactName', 'Cora Create'], ['contactEmail', `${p}@mail.test`]]) await f.locator(`[id^="context-${k}-control"]`).first().fill(v);
            await f.locator('select[id^="context-country-control"]').selectOption('CA');
            await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const on = f.getByRole('checkbox', {name: /appear publicly/}); if (await on.count()) await on.check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
            await f.getByRole('button', {name: 'Save', exact: true}).click(); o.status = (await w).status(); await sleep(2000); await idle(page);
            const c = {path: p};
            await openAccessTab(p); o.arrive = accessOf(await readAccess()); await snap('arrive', {access: o.arrive});
            o.issue = await createIssue(c, 1, 1, YEAR, 'issue-made'); o.window = await issueToc(c, nameOf(1, 1, YEAR), 'issue-window', 'Future Issues'); await cancelWindow();
            await openAccessTab(p); await mode(SUBS); await sleep(400); o.second = accessOf(await readAccess()); await snap('second', {access: o.second});
            o.save = await saveAccess('saved'); await openAccessTab(p); o.reload = accessOf(await readAccess()); await snap('reloaded');
            fact('created', o);
        });
    };

    // ================================================================== issueacc: who sets an issue's access (Actors row 3; Rule 7)
    P.issueacc = async () => {
        const c = await ctx('ia', ['mg', 'ed', 'pe', 'se', 'ge', 'ce', 'eb', 'sm', 'au', 'tr', 'rv', 'rd'], {publishingMode: 'subscription', issues: [I(1, 2, YEAR), I(1, 1, YEAR, {galleys: [PDF]})]});
        const R = await sub(c, 'ia', 'R', pubIn(1, 1, YEAR, {galleys: [PDF, HTML, DATA]})), X = await sub(c, 'ia', 'X', pubIn(1, 1, YEAR, {galleys: [PDF]}));
        const i1 = c.issue(1, 1, YEAR), read = async (name) => {
            const o = {};
            for (const k of ['visitor', 'rd']) {
                await enter(c, k);
                o[k] = {issue: lockOf(await land(`/index.php/${c.path}/issue/view/${i1}`, `${name}-${k}-issue`))};
                o[k].R = await pressOn(`/index.php/${c.path}/article/view/${R.id}`, () => galleyLink('PDF'), `${name}-${k}-R`);
                o[k].Rdata = await pressOn(`/index.php/${c.path}/article/view/${R.id}`, () => galleyLink('Data', 'supplementary'), `${name}-${k}-Rdata`);
                o[k].X = await pressOn(`/index.php/${c.path}/article/view/${X.id}`, () => galleyLink('PDF'), `${name}-${k}-X`);
                o[k].full = await pressOn(`/index.php/${c.path}/issue/view/${i1}`, () => galleyLink('PDF', 'fullIssue'), `${name}-${k}-full`);
            }
            return o;
        };
        await sect('who', async () => {
            const o = {};
            for (const k of ['mg', 'ed', 'pe', 'admin', 'se', 'ge', 'ce', 'eb', 'sm', 'au', 'tr', 'rv', 'rd', 'visitor']) {
                await enter(c, k);
                const f = await land(`/index.php/${c.path}/manageIssues`, `who-${k}`); o[k] = page1(f);
                if (!f.denied && !f.loginForm) o[k].window = await issueAccess(c.path, nameOf(1, 1, YEAR), 'Back Issues', null, `who-${k}-access`).catch((e) => flat(e.message, 200));
            }
            fact('who', o);
        });
        await sect('before', async () => fact('before', await read('before')));
        await sect('tick', async () => {
            await enter(c, 'ed'); const o = {toc: await issueToc(c, nameOf(1, 1, YEAR), 'ed-toc')};
            o.tick = await pressOpenAccess(R.title); await snap('ed-toc-ticked'); await cancelWindow();
            o.reopened = await issueToc(c, nameOf(1, 1, YEAR), 'ed-toc-again'); await cancelWindow();
            o.after = await read('ticked'); fact('tick', o);
        });
        await sect('open', async () => {
            await enter(c, 'pe'); const o = {set: await issueAccess(c.path, nameOf(1, 1, YEAR), 'Back Issues', 'Open access', 'pe-open')};
            o.after = await read('opened'); await enter(c, 'mg'); o.again = await issueAccess(c.path, nameOf(1, 1, YEAR), 'Back Issues', 'Subscription', 'mg-subscription');
            o.back = await read('closed'); fact('open', o);
        });
    };

    // ================================================================== roles: every role on a restricted journal (Actors row 4; Rules 7 to 10; A18)
    P.roles = async () => {
        const all = Object.keys(ROLES);
        const spec = {publishingMode: 'subscription', subscriptionTypes: [INDIV], subscriptions: [{user: 'sb', type: INDIV.name}], categories: [{path: 'k1-cat', title: 'K1 category'}],
            issues: [I(3, 1, YEAR - 1, {openAccessDate: day(-1)}), I(3, 2, YEAR - 1, {openAccessDate: day(0)}), I(3, 3, YEAR - 1, {openAccessDate: day(1), galleys: [PDF]}), I(3, 4, YEAR - 1, {accessStatus: 'open', openAccessDate: day(400), galleys: [PDF]}),
                I(1, 1, YEAR, {galleys: [PDF, HTML]})]};
        const c = await ctx('ro', all, spec);
        const R = await sub(c, 'ro', 'R', pubIn(1, 1, YEAR, {galleys: [PDF, HTML, DATA], citationsRaw: ['Kestrel, A. (2020). A first reference.'], categories: ['k1-cat']}));
        const O = await sub(c, 'ro', 'O', pubIn(1, 1, YEAR, {galleys: [PDF, DATA], accessStatus: 'open'}), 'au2');
        const Q = {}; for (const n of [1, 2, 3, 4]) Q[n] = await sub(c, 'ro', `Q${n}`, pubIn(3, n, YEAR - 1, {galleys: [PDF]}), 'au2');
        const at = `/index.php/${c.path}`, i1 = c.issue(1, 1, YEAR);
        await sect('issues', async () => { await enter(c, 'mg'); const o = {}; for (const n of [1, 2, 3, 4]) o[n] = await issueAccess(c.path, nameOf(3, n, YEAR - 1), 'Back Issues', null, `issue-3-${n}-access`); o.toc = await issueToc(c, nameOf(1, 1, YEAR), 'toc'); await cancelWindow(); fact('issues', o); });
        for (const k of [...all, 'admin', 'visitor']) await sect(`role-${k}`, async () => {
            const o = {}; await enter(c, k);
            let f = await land(`${at}/article/view/${R.id}`, `${k}-article`);
            o.article = {h1: f.h1, abstract: !!f.abstract, authors: f.authors, references: flat(f.references, 80), locks: lockOf(f)};
            o.pdf = brief(await press(galleyLink('PDF'), `${k}-pdf`));
            o.data = await pressOn(`${at}/article/view/${R.id}`, () => galleyLink('Data', 'supplementary'), `${k}-data`);
            f = await land(`${at}/issue/view/${i1}`, `${k}-issue`); o.issue = {h1: f.h1, toc: f.tocTitles, locks: lockOf(f)};
            o.full = brief(await press(galleyLink('PDF', 'fullIssue'), `${k}-full`));
            for (const [n, p] of [['current', '/issue/current'], ['archive', '/issue/archive'], ['search', '/search?query=Kestrel']]) { f = await land(at + p, `${k}-${n}`); o[n] = {...page1(f), toc: f.tocTitles.length, nav: nav1(f)}; }
            if (['rd', 'sb', 'visitor'].includes(k)) {
                o.html = await pressOn(`${at}/article/view/${R.id}`, () => galleyLink('HTML'), `${k}-html`);
                o.fullHtml = await pressOn(`${at}/issue/view/${i1}`, () => galleyLink('HTML', 'fullIssue'), `${k}-full-html`);
                f = await land(`${at}/article/view/${O.id}`, `${k}-O`); o.O = {locks: lockOf(f), pdf: brief(await press(galleyLink('PDF'), `${k}-O-pdf`))}; o.O.data = await pressOn(`${at}/article/view/${O.id}`, () => galleyLink('Data', 'supplementary'), `${k}-O-data`);
                for (const n of [1, 2, 3, 4]) {
                    f = await land(`${at}/issue/view/${c.issue(3, n, YEAR - 1)}`, `${k}-3-${n}`); o[`3.${n}`] = {locks: lockOf(f), art: brief(await press(tocGalley(Q[n].title, 'PDF'), `${k}-3-${n}-pdf`))};
                    if (n > 2) o[`3.${n}`].full = await pressOn(`${at}/issue/view/${c.issue(3, n, YEAR - 1)}`, () => galleyLink('PDF', 'fullIssue'), `${k}-3-${n}-full`);
                }
                f = await land(at, `${k}-home`); o.home = {locks: lockOf(f), toc: f.tocTitles}; f = await land(`${at}/catalog/category/k1-cat`, `${k}-category`); o.category = {h1: f.h1, locks: lockOf(f), body: flat(f.bodyStart, 300)};
            }
            fact(k, o);
        });
    };

    // ================================================================== fees, pdfonly: the locked link (Rule 10; A14, A18, A19; Settings bullets 5, 6)
    const feeJournals = async (list, roles = ['visitor', 'rd']) => {
        for (const [key, payments] of list) await sect(key, async () => {
            const c = await ctx(key, ['mg', 'au', 'rd'], {publishingMode: 'subscription', payments, subscriptionTypes: [INDIV], issues: [I(1, 1, YEAR, {galleys: [PDF, HTML]})]});
            const R = await sub(c, key, 'R', pubIn(1, 1, YEAR, {galleys: [PDF, HTML, DATA]})), O = await sub(c, key, 'O', pubIn(1, 1, YEAR, {galleys: [PDF, HTML], accessStatus: 'open'}));
            const at = `/index.php/${c.path}`, a = `${at}/article/view/${R.id}`, i = `${at}/issue/view/${c.issue(1, 1, YEAR)}`, o = {};
            for (const k of roles) {
                await enter(c, k); const x = o[k] = {};
                x.article = lockOf(await land(a, `${key}-${k}-article`)); x.pdf = brief(await press(galleyLink('PDF'), `${key}-${k}-pdf`));
                x.html = await pressOn(a, () => galleyLink('HTML'), `${key}-${k}-html`); x.data = await pressOn(a, () => galleyLink('Data', 'supplementary'), `${key}-${k}-data`);
                x.O = lockOf(await land(`${at}/article/view/${O.id}`, `${key}-${k}-O`));
                x.issue = lockOf(await land(i, `${key}-${k}-issue`)); x.full = brief(await press(galleyLink('PDF', 'fullIssue'), `${key}-${k}-full`));
                x.fullHtml = await pressOn(i, () => galleyLink('HTML', 'fullIssue'), `${key}-${k}-full-html`);
            }
            fact(key, o);
        });
    };
    P.fees = () => feeJournals([['P0', {...PAY}], ['P1', {...PAY, purchaseArticleFee: 5, purchaseIssueFee: 20}], ['PA', {...PAY, purchaseArticleFee: 5}], ['PI', {...PAY, purchaseIssueFee: 20}], ['PM', {...PAY, membershipFee: 7}],
        ['PX', {...PAY, enabled: false, purchaseArticleFee: 5, purchaseIssueFee: 20}]]);
    P.pdfonly = () => feeJournals([['D0', {...PAY, restrictOnlyPdf: true}], ['D1', {...PAY, restrictOnlyPdf: true, purchaseArticleFee: 5, purchaseIssueFee: 20}], ['DA', {...PAY, restrictOnlyPdf: true, purchaseArticleFee: 5}],
        ['DI', {...PAY, restrictOnlyPdf: true, purchaseIssueFee: 20}], ['DM', {...PAY, restrictOnlyPdf: true, membershipFee: 7}], ['DX', {...PAY, enabled: false, restrictOnlyPdf: true}]]);

    // ================================================================== a19: payments turned off on screen, the fees emptied
    P.a19 = async () => {
        const c = await ctx('a19', ['mg', 'au', 'rd'], {publishingMode: 'subscription', payments: {...PAY, purchaseArticleFee: 5, purchaseIssueFee: 20}, subscriptionTypes: [INDIV], issues: [I(1, 1, YEAR, {galleys: [PDF]})]});
        const R = await sub(c, 'a19', 'R', pubIn(1, 1, YEAR, {galleys: [PDF, DATA]}));
        const read = async (n) => {
            const o = {};
            for (const k of ['visitor', 'rd']) { await enter(c, k); const x = o[k] = {}; x.article = lockOf(await land(`/index.php/${c.path}/article/view/${R.id}`, `${n}-${k}-article`)); x.pdf = brief(await press(galleyLink('PDF'), `${n}-${k}-pdf`)); x.issue = lockOf(await land(`/index.php/${c.path}/issue/view/${c.issue(1, 1, YEAR)}`, `${n}-${k}-issue`)); x.full = brief(await press(galleyLink('PDF', 'fullIssue'), `${n}-${k}-full`)); }
            return o;
        };
        await sect('on', async () => fact('on', await read('on')));
        await sect('off', async () => {
            await enter(c, 'mg'); await page.goto(cUrl(c.path, '/management/settings/distribution')); await idle(page);
            await page.getByRole('tab', {name: 'Payments', exact: true}).click(); await idle(page); await sleep(400);
            const pane = page.locator('#payments').first(); await pane.locator('input[name="paymentsEnabled"]').first().uncheck(); await sleep(300);
            const w = page.waitForResponse((r) => r.request().method() !== 'GET' && /_payments|payments|contexts/.test(r.url()), {timeout: T}).catch(() => null);
            await pane.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await idle(page); await snap('payments-off');
            fact('off', {save: r ? r.status() : null, read: await read('off')});
        });
        await sect('emptied', async () => {
            await enter(c, 'mg'); const f = await land(`/index.php/${c.path}/payments`, 'payments-page'), o = {page: page1(f)};
            await page.locator('a[name="paymentTypes"]').first().click(); const form = page.locator('#paymentTypesForm').first(); await form.waitFor({timeout: T}); await idle(page); await sleep(800);
            o.fees = await form.locator('input[type=text], input[type=number]').evaluateAll((e) => e.map((x) => `${x.name}=${x.value}`));
            for (const n of ['purchaseArticleFee', 'purchaseIssueFee']) await form.locator(`input[name="${n}"]`).fill('');
            const w = page.waitForResponse((r) => r.request().method() === 'POST' && /savePaymentTypes/i.test(r.url()), {timeout: T}).catch(() => null);
            await form.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await idle(page); await sleep(600); o.save = r ? r.status() : null; await snap('fees-emptied');
            o.read = await read('emptied'); fact('emptied', o);
        });
    };

    // ================================================================== none: the not-online mode (Rule 4; v5)
    P.none = async () => {
        const all = Object.keys(ROLES).filter((k) => k !== 'sb');
        const c = await ctx('no', all, {issues: [I(1, 1, YEAR, {galleys: [PDF]})], sidebar: ['informationblockplugin']});
        const R = await sub(c, 'no', 'R', pubIn(1, 1, YEAR, {galleys: [PDF, DATA]})), at = `/index.php/${c.path}`, i = c.issue(1, 1, YEAR);
        const read = async (k, n) => {
            await enter(c, k); const o = {}; let f = await land(at, `${n}-${k}-home`); o.home = {...page1(f), nav: nav1(f), user: f.userNav, toc: f.tocTitles, galleys: lockOf(f), body: flat(f.bodyStart, 500)};
            for (const [m, p] of [['current', '/issue/current'], ['issueIndex', '/issue'], ['archive', '/issue/archive'], ['issue', `/issue/view/${i}`], ['article', `/article/view/${R.id}`], ['search', '/search'], ['searchFor', '/search?query=Kestrel'],
                ['pdf', S.pdf], ['data', S.data], ['full', S.full], ['about', '/about']]) { if (!p) continue; f = await land(p.startsWith('/index.php') ? p : at + p, `${n}-${k}-${m}`); o[m] = {...page1(f), galleyView: f.galleyView, download: f.download}; }
            return o;
        };
        await sect('open-before', async () => {
            await visitor();
            let f = await land(`${at}/article/view/${R.id}`, 'addresses-article'); S.pdf = f.galleys.find((g) => g.label === 'PDF').href; S.data = f.galleys.find((g) => /Data/.test(g.label)).href;
            f = await land(`${at}/issue/view/${i}`, 'addresses-issue'); S.full = f.galleys.find((g) => g.where === 'fullIssue').href; save();
            fact('open-before', {visitor: await read('visitor', 'before'), rd: await read('rd', 'before')});
        });
        await sect('save', async () => { await enter(c, 'mg'); const o = {save: await saveMode(c, NONE, 'saved-none')}; await openAccessTab(c.path); o.reload = accessOf(await readAccess()); await snap('reloaded-none'); fact('save', o); });
        for (const k of ['visitor', ...all, 'admin']) await sect(`none-${k}`, async () => fact(`none-${k}`, await read(k, 'none')));
        await sect('open-after', async () => { await enter(c, 'mg'); const s = await saveMode(c, OPEN, 'saved-open'); fact('open-after', {save: s, visitor: await read('visitor', 'after')}); });
    };

    // ================================================================== doa: "Delayed Open Access" (Rule 6)
    P.doa = async () => {
        const U = (n, extra) => ({volume: 4, number: n, year: YEAR, galleys: [PDF], ...extra});
        const c = await ctx('doa', ['mg', 'au', 'rd'], {publishingMode: 'subscription', issues: [I(1, 1, YEAR - 1, {accessStatus: 'open'}), I(1, 2, YEAR - 1, {}), U(1), U(2), U(3, {accessStatus: 'subscription', openAccessDate: '2035-05-05'}), U(4), U(5), U(6), U(7)]});
        const A = {}; for (const n of [1, 2, 3, 4, 5, 6, 7]) A[n] = await sub(c, 'doa', `U${n}`, pubIn(4, n, YEAR, {galleys: [PDF]}));
        const E = await sub(c, 'doa', 'E', pubIn(1, 1, YEAR - 1, {galleys: [PDF]}));
        const at = `/index.php/${c.path}`, acc = (n, tab, set, s) => issueAccess(c.path, nameOf(4, n, YEAR), tab, set, s);
        const rd = async (n) => { await enter(c, 'rd'); const id = c.issue(4, n, YEAR), f = await land(`${at}/issue/view/${id}`, `rd-${n}-issue`); const o = {locks: lockOf(f), art: brief(await press(tocGalley(A[n].title, 'PDF'), `rd-${n}-pdf`))}; o.full = await pressOn(`${at}/issue/view/${id}`, () => galleyLink('PDF', 'fullIssue'), `rd-${n}-full`); await enter(c, 'mg'); return o; };
        const setList = async (label) => { await openAccessTab(c.path); await accessPanel().locator(LIST).selectOption({label}); return saveAccess(`list-${label.replace(' ', '-')}`); };
        await enter(c, 'mg');
        // each step ("2 Months" on a 29th to 31st of December runs past the end of February): the list's value, the issue's own access before, published on screen, its access after, the Reader
        for (const [n, label, own] of [[1, null, 'Open access'], [2, '3 Months', 'Open access'], [3, null, null], [4, '1 Months', null], [6, '60 Months', null], [7, '2 Months', null], [5, 'Disabled', 'Open access']]) await sect(`issue-${n}`, async () => {
            const o = {date: day(0)}; if (label) o.list = await setList(label); await openAccessTab(c.path); o.listShown = (await readAccess()).selects; await snap(`list-before-${n}`);
            o.before = await acc(n, 'Future Issues', own, `issue-${n}-before`); o.read = await acc(n, 'Future Issues', null, `issue-${n}-read`);
            o.publish = await publishIssue(c.path, nameOf(4, n, YEAR)); o.after = await acc(n, 'Back Issues', null, `issue-${n}-after`); o.rd = await rd(n); fact(`issue-${n}`, o);
        });
        await sect('earlier', async () => { const o = {}; for (const n of [1, 2]) o[n] = await issueAccess(c.path, nameOf(1, n, YEAR - 1), 'Back Issues', null, `earlier-${n}`); await enter(c, 'rd'); o.E = await pressOn(`${at}/article/view/${E.id}`, () => galleyLink('PDF'), 'rd-E-pdf'); fact('earlier', o); });
    };

    // ================================================================== open: subscriptions switched to open access (Rules 2, 3)
    P.open = async () => {
        const c = await ctx('op', ['mg', 'au', 'rd'], {publishingMode: 'subscription', payments: {...PAY}, sidebar: ['subscriptionblockplugin'], subscriptionTypes: [INDIV], issues: [I(1, 1, YEAR, {galleys: [PDF]})]});
        const R = await sub(c, 'op', 'R', pubIn(1, 1, YEAR, {galleys: [PDF, DATA]})), at = `/index.php/${c.path}`, i = `${at}/issue/view/${c.issue(1, 1, YEAR)}`;
        const reads = async (n) => {
            const x = {};
            for (const k of ['visitor', 'rd']) {
                await enter(c, k); let f = await land(`${at}/article/view/${R.id}`, `${n}-${k}-article`); const y = x[k] = {locks: lockOf(f), blocks: f.blocks};
                y.pdf = brief(await press(galleyLink('PDF'), `${n}-${k}-pdf`)); y.data = await pressOn(`${at}/article/view/${R.id}`, () => galleyLink('Data', 'supplementary'), `${n}-${k}-data`);
                y.issue = lockOf(await land(i, `${n}-${k}-issue`)); y.full = brief(await press(galleyLink('PDF', 'fullIssue'), `${n}-${k}-full`));
                for (const [m, p] of [['mine', '/user/subscriptions'], ['offer', '/about/subscriptions'], ...(k === 'rd' ? [['purchase', '/user/purchaseSubscription/individual']] : [])]) { f = await land(at + p, `${n}-${k}-${m}`); y[m] = page1(f); }
            }
            await enter(c, 'mg'); x.window = await issueToc(c, nameOf(1, 1, YEAR), `${n}-window`); await cancelWindow(); return x;
        };
        await sect('subscriptions', async () => fact('subscriptions', await reads('subs')));
        await sect('opened', async () => { await enter(c, 'mg'); const s = await saveMode(c, OPEN, 'saved-open'); fact('opened', {save: s, ...(await reads('open'))}); });
    };

    // ================================================================== noissue: no way to publish without an issue (Rule 7; v6; retired A30, A32)
    P.noissue = async () => {
        const {PublishScreen} = require('../../../../../apps/ojs/playwright/pages/PublishSchedulePages.js');
        const inProd = {decisions: ['skipExternalReview', 'sendToProduction'], galleys: [PDF]};
        const ps = new PublishScreen(page, app.contextPath);
        const dlg = async () => (await page.locator('[role="dialog"]:visible').allInnerTexts().catch(() => [])).map((x) => flat(x, 900)).slice(-1)[0];
        const c = await ctx('ni', ['mg', 'au', 'rd'], {publishingMode: 'subscription', issues: [I(1, 1, YEAR), {volume: 1, number: 2, year: YEAR}]});
        const n0 = await ctx('nz', ['mg', 'au'], {publishingMode: 'subscription'});
        const V = await sub(c, 'ni', 'V', inProd), Z = await sub(n0, 'nz', 'Z', inProd), at = `/index.php/${c.path}`;
        const windowRead = async (j, s, n) => {
            await enter(j, 'mg'); await page.goto(cUrl(j.path, `/dashboard/editorial?workflowSubmissionId=${s.id}`)); await idle(page); await sleep(1200); const o = {};
            await ps.openIssuePage(); await sleep(800); o.issuePage = flat(await ps.issueField().innerText(), 500); o.issueForm = await ps.primaryColumn().getByRole('button').allInnerTexts().then((a) => a.map((x) => flat(x, 50)).filter(Boolean)); await snap(`${n}-issue-page`);
            await ps.pressPublishForIssue(); await sleep(600); o.window = await dlg(); o.options = await ps.issueOptions(); await snap(`${n}-issue-window`);
            const written = page.waitForResponse((r) => /publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 8000}).then((r) => r.status()).catch(() => 'nothing sent');
            await ps.issueWindowSave().click(); o.blankSave = await written; await sleep(1200); o.afterBlank = await dlg(); o.fieldError = await ps.issueWindowFieldError().allInnerTexts().catch(() => []); await snap(`${n}-blank-save`);
            return o;
        };
        await sect('without', async () => { const o = {noIssues: await windowRead(n0, Z, 'none')}; await ps.closeIssueWindow().catch((e) => { o.closeErr = flat(e.message, 200); }); await snap('none-closed'); fact('without', o); });
        await sect('publish', async () => {
            const o = await windowRead(c, V, 'some');
            await ps.pickIssue(nameOf(1, 1, YEAR)); await ps.saveIssueWindow(); await ps.publishWindow().waitFor({timeout: T}); await idle(page); await sleep(500); o.confirm = await dlg(); await snap('confirm');
            await ps.confirmPublishing('Publish'); await idle(page); await sleep(1000); await snap('published');
            o.read = await readV('published'); fact('publish', o);
        });
        async function readV(n) {
            const o = {};
            for (const k of ['visitor', 'rd', 'au', 'mg']) {
                await enter(c, k); let f = await land(`${at}/article/view/${V.id}`, `${n}-${k}-article`); const x = o[k] = {article: page1(f), locks: lockOf(f)};
                if (f.galleys && f.galleys.length) { S.vpdf = S.vpdf || f.galleys[0].href; save(); }
                if (S.vpdf) { f = await land(S.vpdf, `${n}-${k}-pdf`); x.pdf = {...page1(f), galleyView: f.galleyView, body: flat(f.bodyStart, 200)}; f = await land(S.vpdf.replace('/view/', '/download/'), `${n}-${k}-download`); x.dl = {...page1(f), download: f.download}; }
                f = await land(`${at}/issue/view/${c.issue(1, 1, YEAR)}`, `${n}-${k}-issue`); x.toc = f.tocTitles; x.issueLocks = lockOf(f);
            }
            return o;
        }
        await sect('box', async () => { await enter(c, 'mg'); await issueToc(c, nameOf(1, 1, YEAR), 'box-toc'); const o = {tick: await pressOpenAccess(V.title)}; await cancelWindow(); o.read = await readV('ticked'); await enter(c, 'mg'); await issueToc(c, nameOf(1, 1, YEAR), 'box-toc-2'); o.untick = await pressOpenAccess(V.title); await cancelWindow(); fact('box', o); });
        await sect('remove', async () => {
            await enter(c, 'mg'); await issueToc(c, nameOf(1, 1, YEAR), 'remove-toc'); const o = {}, a = await rowActions(W().locator('tr.gridRow').filter({hasText: V.title}).first()); o.links = a.links;
            await a.ctl.getByRole('link', {name: 'Remove', exact: true}).click(); await sleep(900); o.question = await dlg(); await snap('remove-question');
            const w = page.waitForResponse((r) => /remove-article|removeArticle/i.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
            await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: /^(OK|Remove|Yes)$/}).first().click(); const r = await w; await idle(page); await sleep(1000); o.answer = r ? r.status() : null; await snap('removed');
            if (await W().isVisible().catch(() => false)) await cancelWindow();
            o.read = await readV('removed'); await enter(c, 'mg'); await page.goto(cUrl(c.path, `/dashboard/editorial?workflowSubmissionId=${V.id}`)); await idle(page); await sleep(1200);
            await ps.openIssuePage().catch(() => {}); await sleep(800); o.workflow = flat(await dlg(), 900); o.issuePage = flat(await ps.issueField().innerText().catch(() => null), 400); await snap('removed-workflow'); fact('remove', o);
        });
    };

    // ================================================================== noadmin: the Site Administrator with no role in the journal
    P.noadmin = async () => {
        const c = await ctx('na', ['mg', 'au', 'rd'], {publishingMode: 'subscription', issues: [I(1, 1, YEAR, {galleys: [PDF]})]});
        const R = await sub(c, 'na', 'R', pubIn(1, 1, YEAR, {galleys: [PDF, DATA]})), at = `/index.php/${c.path}`, i = c.issue(1, 1, YEAR);
        const rows = () => sql(app, `select ug.role_id from user_user_groups uug join user_groups ug on ug.user_group_id=uug.user_group_id join users us on us.user_id=uug.user_id join journals j on j.journal_id=ug.context_id where us.username='admin' and j.path='${c.path}'`);
        const o = {rolesBefore: rows()};
        sql(app, `delete from user_user_groups where user_id=(select user_id from users where username='admin') and user_group_id in (select ug.user_group_id from user_groups ug join journals j on j.journal_id=ug.context_id where j.path='${c.path}')`);
        o.rolesAfter = rows(); fact('rows', o);
        const read = async (n) => {
            await enter(c, 'admin'); const x = {}; let f = await land(`${at}/article/view/${R.id}`, `${n}-article`); x.article = {...page1(f), locks: lockOf(f), nav: nav1(f)};
            if (f.galleys && f.galleys.length) x.pdf = brief(await press(galleyLink('PDF'), `${n}-pdf`));
            f = await land(`${at}/issue/view/${i}`, `${n}-issue`); x.issue = {...page1(f), locks: lockOf(f)}; if (f.galleys && f.galleys.length) x.full = brief(await press(galleyLink('PDF', 'fullIssue'), `${n}-full`));
            for (const [m, p] of [['archive', '/issue/archive'], ['search', '/search'], ['payments', '/payments'], ['issues', '/manageIssues'], ['settings', '/management/settings/distribution']]) { f = await land(at + p, `${n}-${m}`); x[m] = page1(f); }
            x.tabs = await page.getByRole('tab').allInnerTexts().catch(() => []); return x;
        };
        await sect('subscriptions', async () => fact('subscriptions', await read('subs')));
        await sect('none', async () => { await enter(c, 'mg'); const s = await saveMode(c, NONE, 'saved-none'); fact('none', {save: s, ...(await read('none'))}); });
    };

    // ================================================================== purpose: the pages the Purpose and Cross-feature sections name
    P.purpose = async () => {
        const INST = {name: 'K1 Institutional', cost: 100, currency: 'USD', duration: 12, institutional: true};
        const c = await ctx('pu', ['mg', 'ed', 'pe', 'sm', 'se', 'ce', 'au', 'rd', 'sb'], {publishingMode: 'subscription', payments: {...PAY}, subscriptionName: 'K1 Desk', subscriptionEmail: 'k1desk@mail.test', subscriptionTypes: [INDIV, INST], subscriptions: [{user: 'sb', type: INDIV.name}], issues: [I(1, 1, YEAR, {galleys: [PDF]})]});
        const v = await ctx('pi', ['mg', 'au', 'rd'], {publishingMode: 'subscription', institutions: [{name: 'K1 Loopback University', ipRanges: ['127.0.0.1']}], subscriptionTypes: [INST], subscriptions: [{user: 'rd', type: INST.name, institution: 'K1 Loopback University'}], issues: [I(1, 1, YEAR, {galleys: [PDF]})]});
        const R = await sub(c, 'pu', 'R', pubIn(1, 1, YEAR, {galleys: [PDF]})), N = await sub(v, 'pi', 'N', pubIn(1, 1, YEAR, {galleys: [PDF]})), at = `/index.php/${c.path}`;
        await sect('payments', async () => {
            const o = {};
            for (const k of ['mg', 'ed', 'pe', 'sm', 'admin', 'se', 'ce', 'au', 'rd', 'visitor']) {
                await enter(c, k); const f = await land(`${at}/payments`, `payments-${k}`); o[k] = {...page1(f), tabs: await page.getByRole('tab').allInnerTexts().then((a) => a.map((x) => flat(x, 40))).catch(() => []), nav: await readNav()};
            }
            await enter(c, 'sm'); await page.goto(cUrl(c.path, '/payments')); await idle(page); await page.getByRole('tab', {name: 'Subscription Types', exact: true}).click(); await idle(page); await sleep(800); o.types = await readGrid(page.locator('body')); await snap('types');
            await page.getByRole('link', {name: 'Create New Subscription Type', exact: true}).click(); await sleep(1200); await idle(page); o.typeWindow = flat(await W().innerText().catch(() => null), 900); await snap('type-window'); fact('payments', o);
        });
        await sect('reader', async () => {
            const o = {};
            for (const k of ['visitor', 'rd', 'sb']) { await enter(c, k); const x = o[k] = {}; for (const [m, p] of [['offer', '/about/subscriptions'], ['mine', '/user/subscriptions']]) { const f = await land(at + p, `${k}-${m}`); x[m] = {...page1(f), body: flat(f.bodyStart, 700)}; } x.pdf = await pressOn(`${at}/article/view/${R.id}`, () => galleyLink('PDF'), `${k}-pdf`); }
            await visitor(); o.institution = await pressOn(`/index.php/${v.path}/article/view/${N.id}`, () => galleyLink('PDF'), 'institution-visitor-pdf'); fact('reader', o);
        });
        await sect('screens', async () => {
            const o = {}; await enter(c, 'mg'); o.distribution = await distributionTabs(c.path);
            await openAccessTab(c.path); o.access = await readAccess(); await snap('access');
            await page.goto(cUrl(c.path, '/management/settings/website')); await idle(page); await page.locator('#appearance-setup-button, #appearance-button').first().click().catch(() => {}); await idle(page);
            await page.locator('#appearance-setup-button').first().click().catch(() => {}); await idle(page); await sleep(500);
            o.sidebar = await page.locator('input[name="sidebar"]').evaluateAll((e) => e.map((x) => ({label: ((x.closest('label') || x.parentElement) || {}).innerText?.replace(/\s+/g, ' ').trim(), checked: x.checked}))); await snap('sidebar');
            await page.goto(cUrl(c.path, '/management/settings/access')); await idle(page); await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click(); await idle(page); await sleep(500); o.siteAccess = flat((await snap('site-access')).text.main, 1200);
            await page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link', {name: 'Institutions', exact: true}).first().click(); await page.waitForURL(/nstitutions/, {timeout: T}).catch(() => {}); await idle(page); o.institutions = flat((await snap('institutions')).text.main, 300);
            o.notifications = await notifRow(c.u('rd'), c.path, 'read'); fact('screens', o);
        });
    };

    // ================================================================== search: results on a restricted and a not-online journal (Rules 4, 8)
    P.search = async () => {
        const mk = async (key, extra) => { const c = await ctx(key, ['mg', 'se', 'sm', 'au', 'rd'], {...extra, issues: [I(1, 1, YEAR, {galleys: [PDF]})]}); return [c, await sub(c, key, 'R', pubIn(1, 1, YEAR, {galleys: [PDF]}))]; };
        const [r, R] = await mk('sr', {publishingMode: 'subscription'}), [n] = await mk('sn', {publishingMode: 'none'});
        const fleet = {app, page}, own = await ownServer(app);
        app = own.app; const run = await launch(app); page = run.page;
        try {
            await sect('jobs', async () => { let left; for (let i = 0; i < 6; i++) { cli(app, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']); left = sql(app, 'select count(*) from jobs').trim(); if (left === '0') break; await sleep(5000); } fact('jobs', {left}); });
            await sect('results', async () => {
                const o = {};
                for (const [key, c, who1] of [['restricted', r, ['visitor', 'rd', 'mg']], ['notOnline', n, ['visitor', 'rd', 'mg', 'se', 'sm']]]) for (const k of who1) {
                    await enter(c, k); await page.goto(app.url(`/index.php/${c.path}/search`)); await idle(page); const box = page.locator('.page_search input[name="query"]').first(); const x = o[`${key}.${k}`] = {box: await box.count()};
                    if (x.box) { await box.fill('Kestrel'); await page.locator('.page_search button[type=submit]').first().click(); await idle(page); await sleep(400); }
                    const f = await readerFacts(); f.url = page.url().replace(app.baseURL, ''); f.chain = []; await snap(`${key}-${k}`); Object.assign(x, page1(f), {results: flat((f.bodyFull || '').replace(/^.*Search Results/, ''), 300), locks: lockOf(f)});
                    const hit = page.getByRole('link', {name: R.title, exact: true}).first(); if (key === 'restricted' && await hit.count()) { await hit.click(); await idle(page); const g = await readerFacts(); x.opened = {h1: g.h1, abstract: !!g.abstract, locks: lockOf(g)}; await snap(`${key}-${k}-opened`); }
                }
                fact('results', o);
            });
        } finally { await run.close(); await own.close(); app = fleet.app; page = fleet.page; }
    };

    // ================================================================== nav: the header's two items (Rule 3; Cross-feature)
    P.nav = async () => {
        const L = require('../../U08-stable-3_5_0/K1/lib.js'), M = require('../../U08-stable-3_5_0/K2/lib.js');
        const c = await ctx('nv', ['mg', 'rd'], {publishingMode: 'subscription', payments: {...PAY}, subscriptionTypes: [INDIV], issues: [I(1, 1, YEAR)]}), items = ['Subscriptions', 'My Subscriptions'];
        await sect('place', async () => {
            await enter(c, 'mg'); const o = {}; await L.openNav(page, app, c.path); o.offered = await L.grids(page);
            for (const t of items) o[t] = M.short(await M.add(page, `K1 ${t}`, t));
            for (const t of items) { await L.openNav(page, app, c.path); await L.openMenu(page, 'Primary Navigation Menu'); await L.drag(page, `K1 ${t}`, 'Unassigned', {before: 'About'}); const s = await L.save(page); o[`placed ${t}`] = s.notices; }
            fact('place', o);
        });
        const read = async (n) => { const o = {}; for (const k of ['visitor', 'rd', 'mg']) { await enter(c, k); const h = await M.links(page, app, c.path); o[k] = M.names(h.primary); await snap(`${n}-${k}`); } return o; };
        await sect('subscriptions', async () => { const o = await read('subs'); await enter(c, 'rd'); for (const t of items) { await M.links(page, app, c.path); await page.locator('#navigationPrimary').getByRole('link', {name: `K1 ${t}`, exact: true}).click(); await sleep(500); o[`pressed ${t}`] = await M.landing(page); await snap(`pressed-${t.replace(' ', '-')}`); } fact('subscriptions', o); });
        await sect('open', async () => { await enter(c, 'mg'); await saveMode(c, OPEN, 'saved-open'); fact('open', await read('open')); });
        await sect('none', async () => { await enter(c, 'mg'); await saveMode(c, NONE, 'saved-none'); fact('none', await read('none')); });
    };

    // ================================================================== absence: OMP and OPS, OJS the control (Purpose, second paragraph)
    P.absence = async () => {
        const c = app.contextPath, u = (p) => `/index.php/${c}${p}`;
        await sect('manager', async () => {
            const o = {}; await as('manager.maya', c); o.tabs = await distributionTabs(c); await snap('distribution'); o.nav = await readNav();
            if (o.tabs.includes('Payments')) { await page.getByRole('tab', {name: 'Payments', exact: true}).click(); await idle(page); await sleep(400); o.payments = flat(await page.locator('#payments').first().innerText().catch(() => null), 800); await snap('payments-tab'); }
            if (o.tabs.includes('Access')) { await page.getByRole('tab', {name: 'Access', exact: true}).click(); await idle(page); await sleep(400); o.access = await readAccess(); await snap('access-tab'); }
            o.roles = await rolesList(c);
            await page.goto(cUrl(c, '/management/settings/website')); await idle(page); await page.locator('#appearance-button').first().click().catch(() => {}); await idle(page); await page.locator('#appearance-setup-button').first().click().catch(() => {}); await idle(page); await sleep(500);
            o.sidebar = await page.locator('input[name="sidebar"]').evaluateAll((e) => e.map((x) => ((x.closest('label') || x.parentElement) || {}).innerText?.replace(/\s+/g, ' ').trim())); await snap('sidebar'); fact('manager', o);
        });
        await sect('addresses', async () => {
            const o = {};
            for (const [k, w] of [['visitor', null], ['reader', 'reader.rosa'], ['manager', 'manager.maya']]) { if (w) await as(w, c); else await visitor(); for (const [n, p] of [['offer', '/about/subscriptions'], ['mine', '/user/subscriptions'], ['payments', '/payments'], ['purchase', '/user/purchaseSubscription/individual']]) { if (isOJS && n === 'purchase') continue; const f = await land(u(p), `${k}-${n}`); o[`${k}.${n}`] = page1(f); } }
            fact('addresses', o);
        });
        if (app.name === 'omp') await sect('scratch', async () => {
            const o = {}, t = await (async () => { if (!S.om) { const p = tag('u51vk1om'); const r = await app.api.createContext({tag: p, users: [{username: `${p}mg`, roles: ['manager']}, {username: `${p}au`, roles: ['author']}, {username: `${p}rd`, roles: ['reader']}], payments: {...PAY}});
                const b = await app.api.createSubmission({tag: `${p}b`, context: r.path || p, submitter: `${p}au`, title: `Kestrel book ${p}`, published: true, publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: 'Book Manuscript'}]}); S.om = {path: r.path || p, p, id: b.submissionId}; save(); } return S.om; })();
            for (const k of ['visitor', 'rd']) { if (k === 'visitor') await visitor(); else await as(`${t.p}rd`, t.path); const f = await land(`/index.php/${t.path}/catalog/book/${t.id}`, `book-${k}`); o[k] = {...page1(f), body: flat(f.bodyStart, 700)}; const l = page.locator('.entry_details a[href*="/catalog/view/"]').first(); o[k].file = (await l.count()) ? brief(await press(l, `book-${k}-file`)) : 'no link'; }
            await as(`${t.p}mg`, t.path); o.tabs = await distributionTabs(t.path); await page.getByRole('tab', {name: 'Payments', exact: true}).click(); await idle(page); await sleep(400); o.payments = flat(await page.locator('#payments').first().innerText(), 900); await snap('scratch-payments');
            o.nav = await readNav(); o.address = page1(await land(`/index.php/${t.path}/payments`, 'scratch-payments-address')); fact('scratch', o);
        });
    };

    // ================================================================== back: an unsaved choice and the browser's Back (Rule 5)
    P.back = async () => {
        const c = await ctx('bk', ['mg']);
        await enter(c, 'mg');
        for (const [n, re] of [['subs', SUBS], ['none', NONE]]) await sect(n, async () => {
            const o = {}, menu = page.getByRole('navigation', {name: 'Site Navigation'}), d0 = dialogs.length;
            await openAccessTab(c.path); o.before = accessOf(await readAccess()); await mode(re); await sleep(400); o.chosen = accessOf(await readAccess());
            await menu.getByRole('link', {name: 'Journal', exact: true}).first().click(); await page.waitForURL(/settings\/context/, {timeout: T}); await idle(page);
            await page.goBack(); await idle(page); await sleep(800); o.url = page.url().replace(app.baseURL, '');
            if (!(await accessPanel().isVisible().catch(() => false))) await page.getByRole('tab', {name: 'Access', exact: true}).click(); await idle(page); await sleep(400);
            o.back = accessOf(await readAccess()); await snap(`back-${n}`, {access: o.back}); o.dialogs = dialogs.slice(d0); o.how = await page.evaluate(() => performance.getEntriesByType('navigation')[0].type); o.cache = (await page.request.get(page.url())).headers()['cache-control'];
            o.save = await saveAccess(`back-${n}-saved`); o.right = accessOf(await readAccess());
            await openAccessTab(c.path); o.reload = accessOf(await readAccess()); await snap(`back-${n}-reloaded`, {access: o.reload}); fact(n, o);
        });
    };

    // ================================================================== ops1: "Posting Mode" (v1; OPS1)
    P.ops1 = async () => {
        if (!S.srv) { const p = tag('u51vk1srv'); const r = await app.api.createContext({tag: p, sections: [{title: 'Preprints', abbrev: 'PRE'}], users: ['mg:manager', 'se:sectionEditor', 'au:author', 'rd:reader'].map((x) => x.split(':')).map(([k, v]) => ({username: `${p}${k}`, roles: [v]}))});
            const b = await app.api.createSubmission({tag: `${p}x`, context: r.path || p, submitter: `${p}au`, title: `Kestrel preprint ${p}`, published: true, galleys: [{label: 'PDF', file: 'preprint.pdf'}]}); S.srv = {path: r.path || p, p, id: b.submissionId}; save(); }
        const s = S.srv, at = `/index.php/${s.path}`, who1 = (k) => (k === 'visitor' ? visitor() : as(k === 'admin' ? 'admin' : `${s.p}${k}`, s.path));
        const read = async (n) => {
            const o = {};
            for (const k of ['visitor', 'rd', 'au', 'mg']) {
                await who1(k); let f = await land(at, `${n}-${k}-home`); const x = o[k] = {home: {...page1(f), nav: nav1(f)}};
                const link = page.locator('#navigationPrimary').getByRole('link', {name: 'Archives', exact: true}).first(); x.archivesLink = await link.count(); if (x.archivesLink) { await link.click(); await idle(page); await sleep(400); x.archives = page1({...(await readerFacts()), url: page.url().replace(app.baseURL, ''), chain: []}); await snap(`${n}-${k}-archives`); }
                f = await land(`${at}/preprint/view/${s.id}`, `${n}-${k}-preprint`); x.preprint = {...page1(f), locks: lockOf(f)}; if (f.galleys && f.galleys.length) x.pdf = brief(await press(page.locator('a.obj_galley_link').first(), `${n}-${k}-pdf`));
                f = await land(`${at}/search?query=Kestrel`, `${n}-${k}-search`); x.search = page1(f);
            }
            return o;
        };
        await sect('arrive', async () => { await who1('mg'); await openAccessTab(s.path); const o = await readAccess(); await snap('arrive', {access: o}); fact('arrive', o); });
        for (const [n, re] of [['none', NONE], ['open', OPEN]]) await sect(n, async () => {
            await who1('mg'); await openAccessTab(s.path); await mode(re); await sleep(300); const o = {save: await saveAccess(`${n}-saved`)}; o.rightAfter = picked(await readAccess()); await sleep(6000); o.sixSecondsLater = picked(await readAccess());
            await page.getByRole('tab', {name: 'License', exact: true}).click(); await idle(page); await page.getByRole('tab', {name: 'Access', exact: true}).click(); await idle(page); await sleep(300); o.tabAndBack = picked(await readAccess()); await snap(`${n}-tab-and-back`);
            await page.reload(); await idle(page); if (!(await accessPanel().isVisible().catch(() => false))) await page.getByRole('tab', {name: 'Access', exact: true}).click(); await idle(page); await sleep(400); o.afterReload = picked(await readAccess()); await snap(`${n}-reloaded`);
            o.read = await read(n); fact(n, o);
        });
    };

    try {
        for (part of parts) {
            const f = outFile(`k1-state-${part}.json`);
            S = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {C: {}, s: {}};
            log(`=== ${app.name} ${part}`);
            await sect(`part-${part}`, P[part]);
        }
    } finally {
        record(`k1-dialogs-${parts.join('-').slice(0, 60)}`, dialogs);
        await close();
    }
});
