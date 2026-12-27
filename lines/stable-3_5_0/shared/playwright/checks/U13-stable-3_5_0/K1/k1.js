// U13 on stable-3_5_0, claim check chunk K1: who opens the landing page: its addresses, the version shown, unpublished
// articles, the preview; the settings and features the page rests on (spec
// lines/stable-3_5_0/docs/specs/U13-article-landing-page-and-reading.md: Purpose, Actors, Rules 1 to 4, Settings bullet 12,
// Side effects "No email, no notice", Cross-feature interactions; register A5, OPS10; notes a, b, f, q1, q2, q3, q17, q20).
//
// Scratch contexts per app and run (tag u13k1<run>…): `a` the main one ("Citation Style Language" on), `r` closed to
// signed-out visitors, `n` not enabled, `d` with DOIs, the URN plugin and the data availability item (OJS, OPS), and on OJS
// `m0` / `m1` with publishing mode "none" / "subscription". OMP runs seed, levels and offered only (A5's control).
// Parts (PART=…, comma separated, default all, in this order; `seed` writes outFile('k1-seed.json'), which the others read,
// so a part alone needs a seed of the same PROBE_RUN; `newver`, `addr`, `unpub`, `issues`, `cross` and `noroleadmin` change
// their submissions or accounts, so a second run of one needs a new seed):
//   seed      contexts, users, submissions
//   public    a visitor from the home page, the issue, a section, a category and the search to the page; each galley pressed
//   levels    every permission level types each unpublished item's page and galley address; "View submission" pressed
//   offered   whose workflow offers "Preview" / "View", pressed
//   newver    a published item's new version: its preview before and after a date is saved, by level (q20)
//   addr      Rules 1 and 2: version addresses, then a URL Path set on version 2 before and after it is published
//   same      the current and an older version's page at every level against the visitor's
//   unpub     version 1 unpublished, published again after the later version; a whole article unpublished
//   quiet     no email, no notice: pages, galleys, citations read; the mailboxes and the notifications before and after
//   closed    the closed and the not enabled context: page, galley, the Login page answered; the publishing modes (OJS)
//   keys      API keys made on Profile, then requests with the header and no session
//   settings  who opens Settings › Website; the rows and the chart choice there
//   cross     DOI, licence, data availability, URN on the page; Administration's cache link
//   issues    (OJS) "Remove" on an issue's table of contents; a "Full Issue" XML link
//   refused   the "Error" window of a refused "View submission", its "OK" pressed; a draft's "View submission"
//   assigned  (OPS, own context `e`) an Editorial Board Member assigned to an unposted preprint on Assign's list once the role's
//             "Production" box is ticked, beside an unassigned one: the preview, "View submission"; again with the box unticked
//   fromcopy  (OJS, own context `c`) an article scheduled, and one published then given a new version, both from Copyediting:
//             where "View submission" lands, by role
//   noroleadmin  the Site Administrator with the role in `a` taken away by SQL
// Run (each app twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U13-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U13-stable-3_5_0/K1/k1.js
// Facts: k1-facts-<run>-<app>.json; each screen k1-<label>-<run>-<app>.json / .png; parts that died: k1-summary.
// API keys stay in the seed file (.reports, not committed). No assertions: the script records, the reader judges.
const fs = require('fs');
const path = require('path');
const {request} = require('@playwright/test');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, serverLog, drainJobs} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'public', 'levels', 'offered', 'newver', 'addr', 'same', 'unpub', 'quiet', 'closed', 'keys', 'settings', 'cross', 'issues', 'refused', 'assigned', 'fromcopy', 'noroleadmin'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 400));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const OLD = '2025-03-15';

/** A public page as data. */
const PAGE = () => {
    const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const t = (e) => (e ? f(e.innerText) : null);
    const r = (h) => (h || '').replace(/^https?:\/\/[^/]+/, '');
    const root = document.querySelector('.obj_article_details, .obj_preprint_details, .obj_monograph_full');
    const main = document.querySelector('.pkp_structure_main');
    let label = null; const lab = root && root.querySelector('.preprint_label');
    if (lab) { label = ''; for (let n = lab; n && n.tagName !== 'H1'; n = n.nextElementSibling) label += `${n.textContent} `; label = f(label); }
    return {
        title: document.title, h1: [...document.querySelectorAll('h1')].map(t),
        notices: [...document.querySelectorAll('.cmp_notification')].map((n) => ({t: t(n), links: [...n.querySelectorAll('a')].map((a) => `${t(a)} -> ${r(a.getAttribute('href'))}`)})),
        root: !!root, label,
        dateLine: root ? t(root.querySelector('.item.published > .sub_item:not(.versions), .item.date_published > .sub_item:not(.versions)')) : null,
        versions: [...document.querySelectorAll('.sub_item.versions li')].map((li) => { const a = li.querySelector('a'); return t(li) + (a ? ` -> ${r(a.getAttribute('href'))}` : ''); }),
        headings: root ? [...root.querySelectorAll('h1, h2, h3')].map((h) => f(h.textContent)) : [],
        links: root ? [...root.querySelectorAll('a')].map((a) => `${t(a) || a.getAttribute('aria-label') || ''} -> ${r(a.getAttribute('href'))}`) : [],
        items: root ? [...root.querySelectorAll('.item')].map((i) => i.className) : [],
        galleys: [...(root ? root.querySelectorAll('a.obj_galley_link, a.cmp_download_link') : [])].map((a) => `${t(a)} -> ${r(a.getAttribute('href'))}`),
        text: main ? t(main) : t(document.body), robots: (document.querySelector('meta[name="robots"]') || {}).content || null,
        frames: [...document.querySelectorAll('iframe')].map((i) => r(i.getAttribute('src') || i.name).slice(0, 160)),
        reader: t(document.querySelector('header.header_view, .header_view')),
        login: !!document.querySelector('form#login'), html: document.documentElement.outerHTML.length,
    };
};

/** The workflow panel as data. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => txt(d).slice(0, 600));
    if (!root) return {panel: false, others, body: txt(document.body).slice(0, 300)};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => (txt(b) || b.getAttribute('aria-label')) + (b.disabled ? ' [disabled]' : '')).filter(Boolean) : null);
    const [prim, cl, cr] = ['primary-items', 'controls-left', 'controls-right'].map(q);
    return {panel: true, header: txt(header), headerButtons: btns(header), heading: txt(root.querySelector('.pkp-modal-scroll-container h2')), left: txt(cl), right: btns(cr), primary: prim ? txt(prim).slice(0, 900) : null,
        menu: [...root.querySelectorAll('nav a')].filter(vis).map((a) => (a.textContent || '').trim().replace(/\s+/g, ' ')), others};
}).catch((e) => ({error: String(e.message).slice(0, 200)}));

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const PUBLISH = isOPS ? 'Post' : 'Publish'; const UNPUBLISH = isOPS ? 'Unpost' : 'Unpublish';
    const ENTRY = isOJS ? 'Issue' : isOMP ? 'Catalog Entry' : 'Preprint entry';
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf'; const HTML = isOPS ? 'preprint.html' : 'article.html'; const DOCX = isOPS ? 'preprint.docx' : 'article.docx';
    const OP = isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/';
    const seedFile = outFile('k1-seed.json');
    const facts = {}; const parts = {};
    const fact = (k, v) => { facts[k] = v; record('k1-facts', {[k]: v}, {merge: true}); console.log(`[k1 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 200)); };
    async function sect(name, fn) {
        const t0 = Date.now(); const o = {};
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 6).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); }
        if (Object.keys(o).length) fact(name, o);
        record('k1-summary', parts, {merge: true});
    }

    if (on('seed')) await sect('seed', async () => {
        const t = tag(`u13k1${RUN}`); const S = {t, ctx: {}, subs: {}, keys: {}};
        const roles = {mg: 'manager', se: 'sectionEditor', su: 'sectionEditor', au: 'author', ax: 'author', rd: 'reader',
            ...(isOPS ? {eb: 'editorialBoardMember'} : {ed: 'editor', ce: 'copyeditor', ca: 'copyeditor', le: 'layoutEditor', pr: 'proofreader', fu: 'funding', rv: 'externalReviewer', rx: 'externalReviewer'}), ...(isOJS ? {sm: 'subscriptionManager'} : {})};
        const mkCtx = async (k, extra = {}, who = roles) => {
            const p = `${t}${k}`;
            const base = {tag: p, users: Object.entries(who).map(([x, r]) => ({username: `${p}${x}`, roles: [r]})), ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', ...(isOPS ? {path: 'pre'} : {}), wordCount: 0}]}),
                ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 9, number: 9, year: 2031}]} : {})};
            const r = await app.api.createContext({...base, ...extra, context: {name: `K1 ${k} ${t}`, acronym: 'K1K', contactName: 'Pat Principal', contactEmail: `${p}pc@mail.test`, ...(extra.context || {})}});
            S.ctx[k] = {path: r.path || p, id: r.contextId, issues: r.issues};
        };
        const issue = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {};
        const P = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
        const live = {...P, published: true, ...issue};
        const files = (list) => (isOMP ? {publicationFormats: list.map(([name, file]) => ({name, file}))} : {galleys: list.map(([label, file, more]) => ({label, locale: 'en', file, ...(more || {})}))});
        const mk = async (k, spec, c = 'a', who = 'au') => {
            try { const r = await app.api.createSubmission({tag: `${t}${c}${k}`, context: S.ctx[c].path, submitter: `${S.ctx[c].path}${who}`, title: `${k} k1 ${t}`, ...spec}); S.subs[k] = {ctx: c, id: r.submissionId, pub: r.publicationId, galleys: r.galleys, status: r.status, stage: r.stageId}; } catch (e) { S.subs[k] = {ctx: c, error: String(e.message).slice(0, 500)}; }
            console.log(app.name, 'seed', k, JSON.stringify(S.subs[k]).slice(0, 300));
        };
        await mkCtx('a', isOMP ? {} : {plugins: {citationstylelanguageplugin: {enabled: true}}, categories: [{path: 'arts', title: 'Arts'}]});
        const A = S.ctx.a.path;
        const staff = [{username: `${A}se`, role: 'sectionEditor'}, ...(isOPS ? [] : [{username: `${A}ca`, role: 'copyeditor'}])];
        const reviewed = isOPS ? {} : {decisions: ['sendExternalReview', 'accept', 'sendToProduction'], reviewRounds: [{reviewers: [{username: `${A}rv`, status: 'completed'}]}]};
        // the unpublished ones
        await mk('U', {...reviewed, participants: staff, ...files([['PDF', PDF]])});
        await mk('DR', {submitted: false});
        if (!isOPS) { await mk('UC', {decisions: ['skipExternalReview'], participants: staff}); await mk('ES', {participants: staff}); await mk('ER', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: `${A}rv`, status: 'accepted'}]}], participants: staff}); }
        if (isOPS) await mk('DE', {decisions: ['decline'], participants: staff});
        if (isOJS) await mk('SC', {...P, published: true, issue: {volume: 9, number: 9, year: 2031}, participants: staff, ...files([['PDF', PDF]])});
        else await mk('SC', {...P, published: true, datePublished: '2031-05-04', participants: staff, ...(isOMP ? {} : files([['PDF', PDF]]))});
        await mk('NV', {...live, datePublished: OLD, participants: staff, ...files([['PDF', PDF]])});
        if (!isOMP) {
            const u = [['PDF', PDF, {urlPath: 'pdf'}], ['Print', PDF], ['HTML', HTML], ['Word', DOCX]];
            await mk('F', {...live, abstract: 'Findable zebrafish abstract.', keywords: ['alpha', 'beta'], categories: ['arts'], ...files(u)});
            await mk('V', {...live, datePublished: OLD, participants: staff, keywords: ['alpha'], ...files(u.slice(0, 2))});
            await mk('W', {...live, participants: staff, ...files([['PDF', PDF]])});
            await mk('X', {...live});
            await mkCtx('r', {restrictSiteAccess: true}); await mk('RP', {...live, ...files([['PDF', PDF]])}, 'r');
            await mkCtx('n', {context: {enabled: false}}); await mk('NP', {...live, ...files([['PDF', PDF]])}, 'n');
            await mkCtx('d', {doiPrefix: '10.1234', enableDois: true, doiCreationTime: 'publication', metadata: {dataAvailability: 'request'}});
            await mk('D', {...P, ...issue, ...files([['PDF', PDF]]), keywords: ['gamma'], citationsRaw: ['Reference one. 2020.']}, 'd');
        }
        if (isOJS) {
            await mk('RM', {...live, ...files([['PDF', PDF]])});
            await mkCtx('m0', {publishingMode: 'none'}); await mk('M0', {...live, ...files([['PDF', PDF]])}, 'm0');
            await mkCtx('m1', {publishingMode: 'subscription'}); await mk('M1', {...live, ...files([['PDF', PDF]])}, 'm1');
            try { await mkCtx('x', {plugins: {lensgalleyplugin: {enabled: true}}, issues: [{volume: 1, number: 1, year: 2025, published: true, galleys: [{label: 'XML', file: 'article.xml'}, {label: 'PDF', file: 'article.pdf'}]}]}); await mk('LX', {...live, ...files([['XML', 'article.xml']])}, 'x'); } catch (e) { S.xError = String(e.message).slice(0, 400); console.log('ctx x', S.xError); }
        }
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 2));
        note(`K1 [${app.name}] ${RUN}: scratch context ${A}; ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
        fact('seed', S);
    });
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    const saveS = () => fs.writeFileSync(seedFile, JSON.stringify(S, null, 2));
    const cx = (c) => S.ctx[c].path;
    const at = (p, c = 'a') => app.url(`/index.php/${cx(c)}${p}`);
    const pubUrl = (k, rest = '') => at(`${OP}${S.subs[k].id}${rest}`, S.subs[k].ctx);
    const wf = (k, list = 'editorial') => at(`/dashboard/${list}?workflowSubmissionId=${S.subs[k].id}`, S.subs[k].ctx);
    const pubOf = (k, n) => String(sql(app, `select publication_id from publications where submission_id=${S.subs[k].id} and version=${n} order by publication_id`)).split('\n')[0];
    const galleyOf = (pub, label) => String(sql(app, `select galley_id from publication_galleys where publication_id=${pub} and label='${label}'`)).split('\n')[0];
    const db = (k) => ({submission: sql(app, `select status, stage_id, current_publication_id from submissions where submission_id=${S.subs[k].id}`), publications: String(sql(app, `select publication_id, version, status, coalesce(date_published::text,'-'), coalesce(url_path,'-') from publications where submission_id=${S.subs[k].id} order by publication_id`)).split('\n')});

    const {page, close} = await launch(app); const guest = await launch(app);
    const slog = serverLog(app); const errs = []; const bad = []; const asked = [];
    page.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 260)}`));
    for (const p of [page, guest.page]) p.on('response', (r) => { if (r.status() >= 500 || (r.status() >= 400 && /\/api\//.test(r.url()))) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 200)}`); });
    page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 200)}`); await d.accept().catch(() => {}); });
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`);
    const wait = async (ms = 600) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    const as = async (who, c = 'a') => { if (who === 'visitor') { await signOut(page).catch(() => {}); return; } await signIn(page, who === 'admin' ? 'admin' : `${cx(c)}${who}`, {contextPath: cx(c)}); await idle(page); };
    async function settle() {
        await page.locator('[data-cy="sidemodal-header"], [role="dialog"], .page_message, .page-message').first().waitFor({timeout: 20000}).catch(() => {});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return !h || (d && d.querySelector('nav a')); }, null, {timeout: 20000}).catch(() => {});
        await wait(500);
    }
    async function snap(label) {
        const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})); const i = await wfInfo(page);
        record(`k1-${label}`, {...s, info: i}); await shot(page, `k1-${label}`).catch(() => {});
        return {header: i.header, headerButtons: i.headerButtons, heading: i.heading, left: i.left, right: i.right, menu: i.menu, others: i.others, notices: s.notices, url: rel(page.url())};
    }
    async function press(label, snapLabel) {
        const l = panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${esc(label)}\\s*$`)}).last();
        if (!(await l.count())) return {missing: label, menu: (await wfInfo(page)).menu};
        await l.click({timeout: 10000}); await wait(900); return snap(snapLabel);
    }
    async function openTa(k, label, list) { await page.goto('about:blank'); await page.goto(wf(k, list)); await settle(); return press('Title & Abstract', label); }
    async function right(name, label) {
        const b = region('controls-right').getByRole('button', {name, exact: true}); if (!(await b.count())) return {missing: name, right: (await wfInfo(page)).right};
        await loc(page, `controls-right: ${name}`, b); await b.first().click({timeout: 8000}); await wait(1200); return snap(label);
    }
    const menuButton = () => region('controls-left').locator('button[aria-haspopup="menu"]').last();
    async function choose(n, label) { await menuButton().click(); await page.waitForTimeout(400); await page.getByRole('menuitem').nth(n - 1).click(); await wait(1200); return snap(label); }
    async function create(k, label) { const o = {ask: await right('Create New Version', `${label}-ask`)}; if (o.ask.missing) return o; await page.locator('[data-cy="dialog"]').last().getByRole('button', {name: 'Yes', exact: true}).click(); await wait(2500); o.after = await snap(`${label}-created`); o.db = db(k); return o; }
    async function publish(label, issue = /Vol\. 1 No\. 1/) {
        let p = await right(PUBLISH, `${label}-press`); if (p.missing && isOJS) p = await right('Schedule For Publication', `${label}-press`); if (p.missing) return p;
        // an article without an issue: the issue is asked for first
        const sel = page.locator('select[name="issueId"]').last(); if (isOJS && await sel.count()) { await sel.selectOption({label: (await sel.locator('option').allTextContents()).find((x) => issue.test(x)).trim()}); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click(); await sel.waitFor({state: 'detached', timeout: 15000}).catch(() => {}); await wait(1500); await snap(`${label}-window`); }
        const b = page.locator('.pkpWorkflow__publishModal .pkpFormPage__footer button').last(); if (!(await b.count())) return {noWindow: p.others};
        const o = {window: flat(await page.locator('.pkpWorkflow__publishModal').last().innerText(), 300)}; await b.click({timeout: 8000}); await wait(2200); o.after = (await snap(`${label}-after`)).left; return o;
    }
    async function takeBack(label) { const p = await right(UNPUBLISH, `${label}-ask`); if (p.missing) return p; await page.locator('[data-cy="dialog"]').last().getByRole('button').first().click(); await wait(2200); return (await snap(`${label}-done`)).left; }
    /** A box of the entry page typed and saved. */
    async function setEntry(name, value, label, {save = true} = {}) {
        const p = await press(ENTRY, `${label}-entry`); if (p.missing) return p;
        const f = region('primary-items').locator(`[name="${name}"]`).first(); await loc(page, `${ENTRY}: ${name}`, f); await f.fill(value); await f.blur(); if (!save) return {typed: await f.inputValue()};
        const got = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 20000}).catch(() => null);
        await region('primary-items').locator('.pkpFormPage__footer button').last().click(); const r = await got; await wait(1200); const s = await snap(`${label}-saved`); return {status: r && r.status(), notices: s.notices, left: s.left};
    }
    /** An address typed on `pg`: every hop, the page as data. */
    async function read(url, label, pg = page) {
        const hops = []; const downloads = []; const from = slog.mark(); const b0 = bad.length;
        const onR = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === pg.mainFrame()) hops.push(`${r.status()} ${rel(r.url())}`); } catch (e) { /* none */ } };
        const onD = (d) => { downloads.push(d.suggestedFilename()); d.cancel().catch(() => {}); };
        pg.on('response', onR); pg.on('download', onD);
        const r = await pg.goto(url).catch((e) => ({err: String(e.message).slice(0, 160)})); await idle(pg).catch(() => {}); await pg.waitForTimeout(200);
        pg.off('response', onR); pg.off('download', onD);
        const i = await pg.evaluate(PAGE).catch((e) => ({err: String(e.message).slice(0, 160)}));
        const s = downloads.length ? {} : await screen(pg).catch(() => ({})); record(`k1-${label}`, {...s, info: i, hops, downloads}); if (!downloads.length) await shot(pg, `k1-${label}`).catch(() => {});
        return {asked: rel(url), hops, status: r && r.status ? r.status() : r && r.err, landed: rel(pg.url()), downloads, ...i, bad: bad.slice(b0), log: slog.since(from, {only: `/${S.t}`}).map((l) => flat(l, 300))};
    }
    const brief = (r) => ({asked: r.asked, status: r.status, hops: r.hops && r.hops.length > 1 ? r.hops : undefined, landed: r.landed === r.asked ? undefined : r.landed, downloads: r.downloads && r.downloads.length ? r.downloads : undefined, title: r.title, h1: r.h1, notices: (r.notices || []).map((n) => n.t), label: r.label, dateLine: r.dateLine, versions: r.versions, reader: r.reader || undefined, text: r.root ? undefined : flat(r.text, 200), bad: r.bad && r.bad.length ? r.bad : undefined, log: r.log && r.log.length ? r.log : undefined});
    const viewSub = () => page.locator('.cmp_notification a').filter({hasText: 'View submission'});
    /** "View submission" pressed: where it lands, any window, and what "OK" there leaves. */
    async function pressView(label) {
        const l = viewSub(); if (!(await l.count())) return {missing: 'View submission'}; const b0 = bad.length; const a0 = asked.length;
        await l.first().click(); await page.waitForLoadState('load').catch(() => {}); await settle(); const s = await snap(`${label}-viewsub`);
        const o = {landed: s.url, header: s.header, heading: s.heading, others: s.others, notices: s.notices, bad: bad.slice(b0), asked: asked.slice(a0)};
        if (!s.header) o.text = flat(await page.locator('body').innerText(), 500);
        const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}); if ((s.others || []).some((z) => /^Error/.test(z)) && await ok.count()) { await loc(page, 'the "Error" window: OK', ok); await ok.first().click(); await wait(1200); const e = await snap(`${label}-viewsub-ok`); o.afterOk = {url: e.url, others: e.others, text: flat(await page.locator('body').innerText(), 300)}; }
        return o;
    }
    const LEVELS = ['visitor', 'rd', ...(isOPS ? [] : ['rv', 'rx']), 'ax', 'au', 'se', 'su', ...(isOPS ? ['eb'] : ['ce', 'ca', 'le', 'pr', 'fu']), ...(isOJS ? ['sm'] : []), ...(isOPS ? [] : ['ed']), 'mg', 'admin'];

    try {
        if (on('public') && !isOMP) await sect('public', async (o) => {
            await drainJobs(app).catch((e) => { o.jobs = String(e.message).slice(0, 200); });
            const v = guest.page; const title = `F k1 ${S.t}`;
            const from = {home: at(''), category: at(isOJS ? '/catalog/category/arts' : '/preprints/category/arts'), ...(isOJS ? {issue: at(`/issue/view/${S.ctx.a.issues[0].id}`), archives: at('/issue/archive')} : {archives: at('/preprints'), section: at(`/preprints/section/${String(sql(app, `select ss.setting_value from sections s join section_settings ss using (section_id) where s.server_id=${S.ctx.a.id} and ss.setting_name='path'`)).split('\n')[0]}`)}), search: at('/search/search?query=zebrafish')};
            for (const [n, u] of Object.entries(from)) {
                const r = await read(u, `pu-${n}`, v); const a = v.locator('.pkp_structure_main a').filter({hasText: title}).first(); const x = {status: r.status, h1: r.h1, offered: await a.count()};
                if (x.offered) { await a.click(); await v.waitForLoadState('load').catch(() => {}); await idle(v); x.landed = rel(v.url()); x.pageH1 = (await v.evaluate(PAGE)).h1; } o[n] = x;
            }
            const f = await read(pubUrl('F'), 'pu-page', v); o.page = {...brief(f), headings: f.headings, links: f.links, items: f.items};
            for (const g of ['PDF', 'Print', 'HTML', 'Word']) {
                await v.goto(pubUrl('F')); await idle(v); const a = v.locator('a.obj_galley_link').filter({hasText: new RegExp(`^\\s*${g}`)}).first(); if (!(await a.count())) { o[`galley ${g}`] = 'not listed'; continue; }
                const dl = v.waitForEvent('download', {timeout: 5000}).catch(() => null); await a.click(); const d = await dl; await v.waitForLoadState('load').catch(() => {}); await idle(v);
                const s = await screen(v).catch(() => ({})); const i = await v.evaluate(PAGE); record(`k1-pu-galley-${g}`, {...s, info: i}); await shot(v, `k1-pu-galley-${g}`).catch(() => {}); o[`galley ${g}`] = {download: d && d.suggestedFilename(), landed: rel(v.url()), title: i.title, reader: i.reader, frames: i.frames};
            }
        });

        if (on('levels')) await sect('levels', async (o) => {
            const items = ['U', ...(isOPS ? [] : ['UC', 'ES', 'ER']), 'DR', 'SC', ...(isOPS ? ['DE'] : [])].filter((k) => S.subs[k] && S.subs[k].id);
            o.db = Object.fromEntries(items.map((k) => [k, db(k)]));
            for (const who of LEVELS) {
                await as(who); const x = {};
                for (const k of items) { x[k] = brief(await read(pubUrl(k), `lv-${who}-${k}`)); if (['U', 'UC', 'SC', 'DE', 'DR'].includes(k) && await viewSub().count()) x[k].view = await pressView(`lv-${who}-${k}`); }
                if (!isOMP) { const g = S.subs.U.pub && galleyOf(S.subs.U.pub, 'PDF'); x.galley = brief(await read(pubUrl('U', `/${g}`), `lv-${who}-U-galley`)); x.galleyDownload = brief(await read(at(`${OP.replace('view', 'download')}${S.subs.U.id}/${g}`), `lv-${who}-U-galley-dl`)); }
                fact(`levels:${who}`, x);
            }
        });

        if (on('offered')) await sect('offered', async (o) => {
            for (const [who, list] of [['mg', 'editorial'], ['admin', 'editorial'], ...(isOPS ? [] : [['ed', 'editorial'], ['ca', 'editorial']]), ['se', 'editorial'], ['au', 'mySubmissions']]) {
                await as(who); const x = {};
                await page.goto('about:blank'); await page.goto(wf('U', list)); await settle(); x.stage = await snap(`of-${who}-U`); x.ta = await press('Title & Abstract', `of-${who}-U-ta`);
                if (!isOPS && S.subs.ES.id) { await page.goto('about:blank'); await page.goto(wf('ES', list)); await settle(); x.submissionStage = await snap(`of-${who}-ES`); x.submissionStageTa = await press('Title & Abstract', `of-${who}-ES-ta`); await page.goto('about:blank'); await page.goto(wf('ER', list)); await settle(); x.reviewStage = await snap(`of-${who}-ER`); }
                await page.goto('about:blank'); await page.goto(wf('NV', list)); await settle(); x.published = await snap(`of-${who}-NV`);
                // the header's own button pressed, "Preview" on U and "View" on the published one
                for (const [k, n] of [['U', 'Preview'], ['NV', 'View']]) {
                    await page.goto('about:blank'); await page.goto(wf(k, list)); await settle(); const b = panel().locator('[data-cy="sidemodal-header"]').locator('button, a').filter({hasText: new RegExp(`^\\s*${n}\\s*$`)}).first(); if (!(await b.count())) { x[`press ${n}`] = 'not offered'; continue; }
                    const pop = page.context().waitForEvent('page', {timeout: 5000}).catch(() => null); await b.click(); const w = await pop; const tg = w || page; await tg.waitForLoadState('load').catch(() => {}); await idle(tg).catch(() => {}); const i = await tg.evaluate(PAGE); x[`press ${n}`] = {newTab: !!w, url: rel(tg.url()), h1: i.h1, notices: i.notices.map((q) => q.t)}; if (w) await w.close();
                }
                o[who] = x;
            }
        });

        if (on('newver')) await sect('newver', async (o) => {
            await as('mg'); await openTa('NV', 'nv-open'); o.create = await create('NV', 'nv'); const v2 = pubOf('NV', 2); S.nv2 = v2; saveS(); const own = isOMP ? pubUrl('NV', `/version/${v2}`) : pubUrl('NV', `/version/${v2}`);
            const everyone = async (l) => { const x = {}; for (const who of LEVELS) { await as(who); x[who] = {own: brief(await read(own, `nv-${l}-${who}`))}; if (l === 'before' && await viewSub().count()) x[who].view = await pressView(`nv-${l}-${who}`); if (['visitor', 'mg'].includes(who)) x[who].address = brief(await read(pubUrl('NV'), `nv-${l}-${who}-address`)); } return x; };
            await openTa('NV', 'nv-ta'); o.previewPress = await right('Preview', 'nv-preview'); o.previewPage = brief(await page.evaluate(PAGE)); o.previewUrl = rel(page.url());
            o.before = await everyone('before');
            await as('mg'); await openTa('NV', 'nv-d'); o.date = await setEntry('datePublished', '2026-02-03', 'nv-date'); o.dbDated = db('NV'); o.after = await everyone('after');
            // U, never published: the same date
            await as('mg'); o.uBefore = brief(await read(pubUrl('U'), 'nv-u-before')); await openTa('U', 'nv-u'); o.uDate = await setEntry('datePublished', '2026-02-03', 'nv-u-date'); o.uAfter = brief(await read(pubUrl('U'), 'nv-u-after')); await as('au'); o.uAfterAuthor = brief(await read(pubUrl('U'), 'nv-u-after-au'));
        });

        if (on('addr') && !isOMP) await sect('addr', async (o) => {
            const g = guest.page; const v1 = S.subs.V.pub; const xPub = S.subs.X.pub; const p = `probe-path-${S.t}`; const vis = async (n, u) => brief(await read(u, `ad-${n}`, g));
            const table = async (stage, list) => { o[stage] = {}; for (const [n, u] of Object.entries(list)) o[stage][n] = await vis(`${stage}-${n}`.replace(/\W+/g, '-'), u); };
            await table('one', {address: pubUrl('V'), own: pubUrl('V', `/version/${v1}`)});
            await as('mg'); await openTa('V', 'ad-open'); o.create = await create('V', 'ad-v2'); await openTa('V', 'ad-v2ta'); o.publish2 = await publish('ad-v2pub'); const v2 = pubOf('V', 2); o.db2 = db('V');
            await table('two', {address: pubUrl('V'), currentOwn: pubUrl('V', `/version/${v2}`), older: pubUrl('V', `/version/${v1}`), mistyped: pubUrl('V', '/version/999999'), anothers: pubUrl('V', `/version/${xPub}`), letters: pubUrl('V', '/version/abc'), idAndLetters: pubUrl('V', `/version/${v1}abc`), nothing: pubUrl('V', '/version'), versionNumber: pubUrl('V', '/version/1'), unknown: at(`${OP}99999999`), unknownPath: at(`${OP}no-such-path`), bare: at(OP.replace(/\/$/, '')), foreign: at(`${OP}${S.subs.RP.id}`), galleyNumber: pubUrl('V', `/${galleyOf(v2, 'Print')}`), olderGalleyNumber: pubUrl('V', `/${galleyOf(v1, 'Print')}`), galleyPath: pubUrl('V', '/pdf'), olderGalley: pubUrl('V', `/version/${v1}/${galleyOf(v1, 'Print')}`)});
            // the "Versions" entry pressed
            await g.goto(pubUrl('V')); await idle(g); const e = g.locator('.versions li a').first(); await loc(g, 'landing page: an older "Versions" entry', e); if (await e.count()) { await e.click(); await g.waitForLoadState('load'); await idle(g); o.pressedOlder = {landed: rel(g.url()), ...brief(await g.evaluate(PAGE))}; }
            // a URL Path on version 3, before and after its publishing
            await as('mg'); await openTa('V', 'ad-v3'); o.create3 = await create('V', 'ad-v3'); await openTa('V', 'ad-v3ta'); o.unsaved = await setEntry('urlPath', `unsaved-${S.t}`, 'ad-unsaved', {save: false}); const a0 = asked.length; await press('Title & Abstract', 'ad-unsaved-away'); await press(ENTRY, 'ad-unsaved-back'); o.unsavedBack = {box: await region('primary-items').locator('[name="urlPath"]').first().inputValue().catch(() => null), asked: asked.slice(a0)};
            await openTa('V', 'ad-v3tb'); o.path3 = await setEntry('urlPath', p, 'ad-path'); const v3 = pubOf('V', 3); o.dbDraft = db('V');
            await table('draftPath', {number: pubUrl('V'), path: at(`${OP}${p}`), draftOwn: pubUrl('V', `/version/${v3}`), draftOwnPath: at(`${OP}${p}/version/${v3}`)});
            await openTa('V', 'ad-v3tc'); o.publish3 = await publish('ad-v3pub'); o.db3 = db('V'); const pr1 = galleyOf(v1, 'Print'); const pr3 = galleyOf(v3, 'Print');
            await table('path', {number: pubUrl('V'), path: at(`${OP}${p}`), galleyNumber: pubUrl('V', `/${pr3}`), galleyPath: pubUrl('V', '/pdf'), older: pubUrl('V', `/version/${v1}`), olderGalley: pubUrl('V', `/version/${v1}/${pr1}`), olderGalleyPath: pubUrl('V', `/version/${v1}/pdf`), currentOwn: pubUrl('V', `/version/${v3}`), pathGalley: at(`${OP}${p}/${pr3}`), pathOlder: at(`${OP}${p}/version/${v1}`), pathOlderGalley: at(`${OP}${p}/version/${v1}/${pr1}`), upper: at(`${OP}${p.toUpperCase()}`), dlNumber: at(`${OP.replace('view', 'download')}${S.subs.V.id}/${pr3}`)});
            // another path on version 4: the earlier path's address
            await openTa('V', 'ad-v4'); o.create4 = await create('V', 'ad-v4'); await openTa('V', 'ad-v4ta'); o.path4 = await setEntry('urlPath', `${p}-new`, 'ad-path4'); // the preview of a new version of an item with several published versions: undated, then dated
            const v4 = pubOf('V', 4); const pv = async (l) => brief(await read(at(`${OP}${p}/version/${v4}`), l)); o.severalUndated = await pv('ad-v4-undated'); await openTa('V', 'ad-v4td'); o.severalDate = await setEntry('datePublished', new Date().toISOString().slice(0, 10), 'ad-v4-date'); o.severalDated = await pv('ad-v4-dated');
            await openTa('V', 'ad-v4tb'); o.publish4 = await publish('ad-v4pub'); o.db4 = db('V');
            await table('secondPath', {number: pubUrl('V'), oldPath: at(`${OP}${p}`), newPath: at(`${OP}${p}-new`)});
        });

        // named only: which version the address shows when version 2 has the older date, and after version 1 is published again last
        if (PARTS.includes('older') && !isOMP) await sect('older', async (o) => {
            const g = guest.page; const list = async (l) => brief(await read(pubUrl('X'), `ol-${l}`, g));
            await as('mg'); await openTa('X', 'ol-open'); if (db('X').publications.length < 2) { await create('X', 'ol'); await openTa('X', 'ol-open2'); }
            o.date = await setEntry('datePublished', '2026-02-03', 'ol-date'); await openTa('X', 'ol-ta'); o.publish = await publish('ol-pub'); o.db2 = db('X'); o.two = await list('two');
            await openTa('X', 'ol-tb'); await choose(1, 'ol-v1'); o.takeBack = await takeBack('ol-back'); o.publishAgain = await publish('ol-again'); o.db1 = db('X'); o.one = await list('one');
        });

        // named only: the "several" step of `addr` again, on a further new version of V
        if (PARTS.includes('several') && !isOMP) await sect('several', async (o) => {
            await as('mg'); await openTa('V', 'sv-open'); o.create = (await create('V', 'sv')).db; const last = o.create.publications.slice(-1)[0].split('|')[0]; const best = String(sql(app, `select coalesce(p.url_path, s.submission_id::text) from submissions s join publications p on p.publication_id=s.current_publication_id where s.submission_id=${S.subs.V.id}`)); const u = at(`${OP}${best}/version/${last}`);
            o.undated = brief(await read(u, 'sv-undated')); await openTa('V', 'sv-ta'); o.date = await setEntry('datePublished', new Date().toISOString().slice(0, 10), 'sv-date'); o.dated = brief(await read(u, 'sv-dated'));
        });

        if (on('same') && !isOMP) await sect('same', async (o) => {
            await as('visitor'); const vers = (await read(pubUrl('V'), 'sm-find')).versions; const link = ((vers[vers.length - 1] || '').split(' -> ')[1]) || rel(pubUrl('V')); // the oldest "Versions" entry: on OPS the number address loses its version once a URL Path is set
            const urls = {current: pubUrl('F'), minimal: pubUrl('X'), older: app.url(link), currentV: pubUrl('V')}; const base = {}; o.olderAddress = link;
            for (const who of LEVELS) {
                await as(who); o[who] = {};
                for (const [n, u] of Object.entries(urls)) {
                    const r = await read(u, `sm-${who}-${n}`); const d = {status: r.status, h1: r.h1, headings: r.headings, links: r.links, items: r.items, notices: r.notices, dateLine: r.dateLine, versions: r.versions, text: r.text};
                    if (who === 'visitor') { base[n] = d; o[who][n] = {...d, text: flat(d.text, 300)}; } else o[who][n] = Object.keys(d).filter((x) => JSON.stringify(d[x]) !== JSON.stringify(base[n][x])).map((x) => `${x}: ${flat(JSON.stringify(d[x]), 300)}`);
                }
            }
        });

        if (on('unpub') && !isOMP) await sect('unpub', async (o) => {
            const v1 = S.subs.V.pub; const g = guest.page; const own = () => { const best = String(sql(app, `select coalesce(p.url_path, s.submission_id::text) from submissions s join publications p on p.publication_id=s.current_publication_id where s.submission_id=${S.subs.V.id}`)); return at(`${OP}${best}/version/${v1}`); }; // the address the "Versions" list gives
            const all = async (l) => ({address: brief(await read(pubUrl('V'), `un-${l}-address`, g)), v1: brief(await read(own(), `un-${l}-v1`, g)), db: db('V')});
            o.start = await all('start'); await as('mg'); await openTa('V', 'un-a'); await choose(1, 'un-v1'); o.takeBack = await takeBack('un-v1'); o.unpublished = await all('gone'); o.v1Manager = brief(await read(own(), 'un-gone-v1-mg')); await as('au'); o.v1Author = brief(await read(own(), 'un-gone-v1-au'));
            await as('mg'); await openTa('V', 'un-b'); await choose(1, 'un-v1b'); o.date = await setEntry('datePublished', '2026-12-20', 'un-date'); await press('Title & Abstract', 'un-c'); o.again = await publish('un-again'); o.republished = await all('again');
            await openTa('W', 'un-w'); o.whole = await takeBack('un-w'); o.wholeVisitor = brief(await read(pubUrl('W'), 'un-w-visitor', g)); o.wholeManager = brief(await read(pubUrl('W'), 'un-w-mg')); o.wholeDb = db('W'); await as('rd'); o.wholeReader = brief(await read(pubUrl('W'), 'un-w-rd'));
        });

        if (on('quiet') && !isOMP) await sect('quiet', async (o) => {
            const boxes = ['mg', 'se', 'au', 'rd']; const since = new Date(); const cid = S.ctx.a.id || String(sql(app, `select ${app.contextTables.id} from ${app.contextTables.table} where path='${cx('a')}'`));
            const count = async () => { const x = {notifications: sql(app, `select count(*) from notifications where context_id=${cid}`)}; for (const b of boxes) x[b] = await app.mail.count({to: `${cx('a')}${b}@mail.test`, since}).catch((e) => String(e.message).slice(0, 100)); return x; };
            o.before = await count();
            for (const who of ['visitor', 'rd', 'au']) {
                await as(who); const x = {}; const r = await read(pubUrl('F'), `qu-${who}`); x.page = r.status;
                await page.locator('a.obj_galley_link').filter({hasText: /^\s*PDF/}).first().click(); await idle(page).catch(() => {}); x.reader = rel(page.url());
                await page.goto(pubUrl('F')); await idle(page); const more = page.locator('.citation_formats_button'); x.formatsOffered = await more.count(); if (x.formatsOffered) { await loc(page, 'landing page: "More Citation Formats"', more); await more.first().click(); await page.waitForTimeout(500);
                    x.formats = (await page.locator('.citation_formats_styles a').allInnerTexts()).map((z) => flat(z)); const cur = () => page.locator('#citationOutput').innerText().then((z) => flat(z, 200)).catch(() => null); x.citation = await cur(); await page.locator('.citation_formats_styles a').nth(1).click(); await wait(800); x.citationAfter = await cur();
                    if (!(await page.locator('.citation_formats_styles').first().isVisible())) await more.first().click(); const dl = page.waitForEvent('download', {timeout: 8000}).catch(() => null); await page.locator('.citation_formats_list a').filter({hasText: /BibTeX|RIS|Endnote/i}).first().click().catch((e) => { x.dlErr = String(e.message).slice(0, 120); }); const d = await dl; x.download = d && d.suggestedFilename(); }
                const s = await screen(page); x.notices = s.notices; await shot(page, `k1-qu-${who}-end`).catch(() => {}); o[who] = x;
            }
            await drainJobs(app).catch(() => {}); o.after = await count();
            // control: the same counts after something that does notify
            await as('mg'); await openTa('X', 'qu-control'); o.controlCreate = (await create('X', 'qu-control')).db; await drainJobs(app).catch(() => {}); o.control = await count();
        });

        if (on('closed') && !isOMP) await sect('closed', async (o) => {
            for (const [c, k] of [['r', 'RP'], ['n', 'NP']]) {
                const gal = galleyOf(S.subs[k].pub, 'PDF'); const urls = {page: pubUrl(k), galley: pubUrl(k, `/${gal}`), download: at(`${OP.replace('view', 'download')}${S.subs[k].id}/${gal}`, c), home: at('', c)}; const x = {};
                const each = async (l) => { const y = {}; for (const [n, u] of Object.entries(urls)) y[n] = brief(await read(u, `cl-${c}-${l}-${n}`)); return y; };
                await as('visitor'); x.visitor = await each('visitor');
                for (const who of ['rd', 'au', 'mg']) { await as(who, c); x[who] = await each(who); }
                await as('rd', 'a'); x.otherContextReader = await each('foreign');
                // the Login page a visitor is sent to, answered as the Reader
                await as('visitor'); await page.goto(urls.page); await idle(page); if (await page.locator('form#login').count()) { const u = `${cx(c)}rd`; await page.locator('form#login input[name="password"]').evaluate((e) => e.removeAttribute('maxlength')); await page.locator('form#login input[name="username"]').fill(u); await page.locator('form#login input[name="password"]').fill(u + u); await page.locator('form#login button[type="submit"]').click(); await page.waitForLoadState('load'); await idle(page); const i = await page.evaluate(PAGE); await snap(`cl-${c}-answered`); x.answered = {landed: rel(page.url()), h1: i.h1, dateLine: i.dateLine}; }
                o[c] = x;
            }
            if (isOJS) for (const [c, k] of [['m0', 'M0'], ['m1', 'M1']]) { const x = {}; for (const who of ['visitor', 'rd', 'mg']) { await as(who, c); const p = await read(pubUrl(k), `cl-${c}-${who}-page`); x[who] = {page: {...brief(p), galleys: p.galleys}, galley: brief(await read(pubUrl(k, `/${galleyOf(S.subs[k].pub, 'PDF')}`), `cl-${c}-${who}-galley`))}; } o[c] = x; }
        });

        if (on('keys') && !isOMP) await sect('keys', async (o) => {
            const {ProfilePage} = require(path.resolve(__dirname, '../../../pages/ProfilePage.js'));
            for (const who of ['mg', 'au', 'rd']) { await as(who); const p = new ProfilePage(page, cx('a')); await p.goto('apiKey'); await idle(page); if (await p.createApiKeyButton().count()) await p.createApiKey(); await wait(500); S.keys[who] = await p.apiKeyBox().inputValue(); await snap(`ke-${who}-made`); o[`made ${who}`] = {length: S.keys[who].length, same: S.keys[who] === 'None'}; } saveS();
            if (!S.nv2) { await as('mg'); await openTa('NV', 'ke-nv'); await create('NV', 'ke-nv'); S.nv2 = pubOf('NV', 2); saveS(); }
            const gF = galleyOf(S.subs.F.pub, 'Print'); const gU = galleyOf(S.subs.U.pub, 'PDF'); const dl = (k, g) => at(`${OP.replace('view', 'download')}${S.subs[k].id}/${g}`);
            const targets = {publishedPage: pubUrl('F'), publishedGalley: pubUrl('F', `/${gF}`), publishedDownload: dl('F', gF), unpublishedPage: pubUrl('U'), unpublishedGalley: pubUrl('U', `/${gU}`), unpublishedDownload: dl('U', gU), newVersion: pubUrl('NV', `/version/${S.nv2}`), older: pubUrl('NV', `/version/${S.subs.NV.pub}`)};
            const ask = async (headers) => { const x = {}; for (const [n, u] of Object.entries(targets)) { const from = slog.mark(); const c = await request.newContext({storageState: {cookies: [], origins: []}}); try { const r = await c.get(u, {headers, maxRedirects: 0}); const t = await r.text().catch(() => ''); x[n] = {status: r.status(), type: r.headers()['content-type'] || null, length: t.length, location: r.headers().location ? rel(r.headers().location) : undefined, h1: flat((t.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1], 120), title: flat((t.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1], 160), preview: /This is a preview and has not been published/.test(t), log: slog.since(from, {only: `/${S.t}`}).map((l) => flat(l, 300)).slice(0, 3)}; } finally { await c.dispose(); } } return x; };
            o.none = await ask({}); for (const who of ['mg', 'au', 'rd']) o[who] = await ask({Authorization: `Bearer ${S.keys[who]}`}); o.nonsense = await ask({Authorization: 'Bearer notakey'});
            // the empty answer in a full Chromium (the kit's headless shell draws it as a blank tab)
            { const {chromium} = require('@playwright/test'); const full = await chromium.launch({channel: 'chromium'}).catch((e) => { o.fullBrowser = String(e.message).slice(0, 200); return null; }); if (full) { const fp = await (await full.newContext({extraHTTPHeaders: {Authorization: `Bearer ${S.keys.rd}`}})).newPage(); const r = await fp.goto(targets.publishedPage).catch((e) => ({err: String(e.message).slice(0, 200)})); await fp.waitForTimeout(1500); o.fullBrowser = {status: r.status ? r.status() : r.err, title: await fp.title(), text: flat(await fp.locator('body').innerText().catch(() => null), 300)}; await fp.screenshot({path: outFile('k1-ke-full-browser.png')}).catch(() => {}); await full.close(); } }
            // the same header sent by a browser with no session: what is drawn
            for (const who of ['mg', 'rd']) { const b = await launch(app); try { await b.page.setExtraHTTPHeaders({Authorization: `Bearer ${S.keys[who]}`}); o[`browser ${who}`] = {}; for (const n of ['publishedPage', 'unpublishedPage', 'newVersion']) { const r = await read(targets[n], `ke-browser-${who}-${n}`, b.page); o[`browser ${who}`][n] = {...brief(r), html: r.html}; } } finally { await b.close(); } }
        });

        if (on('settings') && !isOMP) await sect('settings', async (o) => {
            for (const who of ['mg', 'admin', ...(isOPS ? ['eb'] : ['ed', 'ce', 'sm']), 'se', 'au', 'rd']) { await as(who); const r = await page.goto(at('/management/settings/website')); await wait(800); const s = await snap(`se-${who}`); o[who] = {status: r && r.status(), landed: s.url, tabs: (await page.locator('[role="tab"]').allInnerTexts()).map((z) => flat(z)), text: s.url.includes('Denied') ? flat(await page.locator('body').innerText(), 300) : undefined, others: s.others}; }
            await as('mg'); await page.goto(at('/management/settings/website')); await wait(800); await page.locator('#plugins-button').click(); await page.locator('#pluginGridContainer tr.gridRow').first().waitFor({timeout: 30000}); await wait(800);
            o.rows = {}; for (const id of ['citationstylelanguageplugin', 'pflplugin', 'recommendbyauthorplugin', 'recommendbysimilarityplugin', 'lensgalleyplugin', 'pdfjsviewerplugin', 'htmlarticlegalleyplugin', 'urnpubidplugin']) { const row = page.locator(`#pluginGridContainer tr.gridRow[id$="-row-${id}"]`); if (!(await row.count())) { o.rows[id] = 'no row'; continue; } o.rows[id] = {text: flat(await row.innerText(), 220), ticked: await row.locator('input[type=checkbox]').first().isChecked().catch(() => null), settings: (await row.locator('xpath=following-sibling::tr[1]').locator('a').allTextContents()).map((z) => flat(z))}; } await snap('se-plugins');
            await page.locator('#appearance-button').click(); await wait(800); await snap('se-appearance'); const f = page.locator('.pkpFormField').filter({hasText: /Usage statistics display options/i}); o.chart = await f.count() ? flat(await f.first().innerText(), 400) : 'no such field';
        });

        if (on('cross') && !isOMP) await sect('cross', async (o) => {
            await as('mg', 'd'); await page.goto('about:blank'); await page.goto(wf('D')); await settle(); o.menu = (await press('Permissions & Disclosure', 'cr-perm')).menu;
            const save = async () => { const got = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 20000}).catch(() => null); await region('primary-items').locator('.pkpFormPage__footer button').last().click(); const r = await got; await wait(1000); return r && r.status(); };
            const lic = region('primary-items').locator('[name="licenseUrl"]').first(); if (await lic.count()) { await lic.fill('https://creativecommons.org/licenses/by/4.0'); o.licence = await save(); }
            await press('Metadata', 'cr-meta'); const fr = region('primary-items').frameLocator('iframe[id*="dataAvailability"]').first().locator('body'); if (await region('primary-items').locator('iframe[id*="dataAvailability"]').count()) { await page.waitForTimeout(1500); await fr.click(); await page.keyboard.type('Data are in the zebrafish vault.'); await page.waitForTimeout(500); o.das = await save(); } else o.das = 'no box';
            await press('Title & Abstract', 'cr-ta'); o.publish = await publish('cr-pub'); const r = await read(pubUrl('D'), 'cr-page', guest.page); o.page = {...brief(r), headings: r.headings, items: r.items, links: r.links, text: flat(r.text, 1500)};
            await as('admin'); await page.goto(app.url('/index.php/index/admin')); await wait(800); await snap('cr-admin'); o.admin = (await page.locator('main a, .app__page a, .pkpPage a').allInnerTexts()).map((z) => flat(z)).filter(Boolean);
        });

        if (on('issues') && isOJS) await sect('issues', async (o) => {
            const g = guest.page; o.before = brief(await read(pubUrl('RM'), 'is-before', g)); await as('mg'); await page.goto(at('/manageIssues#backIssues')); await wait(1500); await page.getByRole('tab', {name: 'Back Issues'}).or(page.getByRole('link', {name: 'Back Issues', exact: true})).first().click(); await wait(1200);
            const row = page.locator('[id*="backIssues"] tr.gridRow').filter({hasText: 'Vol. 1 No. 1'}).first(); await row.locator('a.show_extras').click(); await wait(500); await snap('is-list'); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click(); await wait(2000); await snap('is-edit');
            const art = page.locator('tr.gridRow').filter({hasText: `RM k1 ${S.t}`}).last(); await art.locator('a.show_extras').click(); await wait(500); const rm = art.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Remove', exact: true}); o.actions = (await art.locator('xpath=following-sibling::tr[1]').locator('a').allTextContents()).map((z) => flat(z)); await rm.click(); await wait(1000); const dlg = page.getByRole('dialog').last(); o.asks = flat(await dlg.innerText(), 400); await snap('is-remove-ask'); await dlg.getByRole('button', {name: 'OK', exact: true}).click(); await wait(2000); await snap('is-removed'); o.db = db('RM'); o.after = brief(await read(pubUrl('RM'), 'is-after', g)); o.afterManager = brief(await read(pubUrl('RM'), 'is-after-mg'));
            if (S.ctx.x && S.ctx.x.issues) {
                const iss = await read(at(`/issue/view/${S.ctx.x.issues[0].id}`, 'x'), 'is-full', g); o.fullIssue = {status: iss.status, text: flat(iss.text, 300)}; const link = g.locator('.galleys a.obj_galley_link, a.obj_galley_link').filter({hasText: /^\s*XML/}); o.xmlLinks = await link.evaluateAll((as) => as.map((a) => a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')));
                for (const [n, u] of [['issue', o.xmlLinks.find((h) => /issue/.test(h))], ['article', o.xmlLinks.find((h) => /article/.test(h))]]) if (u) { const r = await read(app.url(u), `is-xml-${n}`, g); o[`xml ${n}`] = {...brief(r), frames: r.frames, lens: await g.locator('#lens, .lens-article, iframe[name="htmlFrame"]').count()}; }
            } else o.fullIssue = S.xError;
        });

        if (on('refused')) await sect('refused', async (o) => {
            for (const who of ['su', isOPS ? 'eb' : 'ce']) { await as(who); await read(pubUrl('U'), `re-${who}-U`); o[who] = await pressView(`re-${who}-U`); }
            if (isOPS) for (const who of ['au', 'mg']) { await as(who); await read(pubUrl('DR'), `re-${who}-DR`); o[`draft ${who}`] = await pressView(`re-${who}-DR`); }
        });

        // contexts of their own, so these two parts can be run again on the same seed file
        const own = async (k, spec) => { const t = tag(`u13k1${RUN}${k}`); const r = await app.api.createContext({...spec, tag: t, users: Object.entries(spec.users).map(([x, role]) => ({username: `${t}${x}`, roles: [role]})), context: {name: `K1 ${k} ${t}`, acronym: 'K1K', contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`}}); S.ctx[k] = {path: r.path || t, id: r.contextId, issues: r.issues}; return t; };
        const sub = async (k, c, spec) => { const r = await app.api.createSubmission({tag: `${cx(c)}${k}`, context: cx(c), submitter: `${cx(c)}au`, title: `${k} k1 ${cx(c)}`, ...spec}); S.subs[k] = {ctx: c, id: r.submissionId, pub: r.publicationId, status: r.status, stage: r.stageId}; saveS(); return S.subs[k]; };
        /** The preview typed as `who`, "View submission" pressed; the workflow's own "Preview" button. */
        const visit = async (k, c, who, u, label) => { await as(who, c); const o = {own: brief(await read(u, `${label}-${who}`))}; if (await viewSub().count()) { o.view = await pressView(`${label}-${who}`); o.info = await wfInfo(page); o.offered = (o.info.headerButtons || []).includes('Preview'); } return o; };

        if (on('assigned') && isOPS) await sect('assigned', async (o) => {
            const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js'); const {RolesTab} = require('../../../pages/RolesConfigurationPages.js'); const EBM = 'Editorial Board Member';
            const t = await own('e', {users: {mg: 'manager', au: 'author', eb: 'editorialBoardMember', eu: 'editorialBoardMember'}, sections: [{title: 'Preprints', abbrev: 'PRE', path: 'pre', wordCount: 0}]});
            o.sub = await sub('EU', 'e', {galleys: [{label: 'PDF', locale: 'en', file: PDF}]}); note(`K1 [ops] ${RUN}: scratch context ${t} (part assigned); EU=${o.sub.id}`);
            const roles = new RolesTab(page, cx('e'), {stages: ['Production']}); const panelP = new ParticipantsPanel(page, cx('e')); const box = async () => { await as('mg', 'e'); await roles.goto(); return roles.boxStates(EBM); };
            const openAssign = async (l) => { await as('mg', 'e'); await panelP.goto(S.subs.EU.id, {menuKey: 'workflow_5'}); const w = await panelP.openAssign(); await snap(l); return w; };
            const all = async (l) => { const x = {}; for (const who of ['eb', 'eu', 'mg', 'au']) x[who] = await visit('EU', 'e', who, pubUrl('EU'), `as-${l}`); return x; };
            o.boxDefault = await box(); let w = await openAssign('as-list-default'); o.listDefault = await w.roleOptions(); o.unassigned = await all('none');
            o.boxBefore = await box(); o.ticked = (await roles.pressStageBox(EBM, 'Production')).status(); await wait(800); o.boxTicked = await box(); await snap('as-roles-ticked');
            w = await openAssign('as-list-ticked'); o.listTicked = await w.roleOptions(); await w.chooseRole(EBM); await w.search(`${cx('e')}eb`); o.people = await w.peopleNames(); await w.choosePerson(o.people.find((z) => z.includes(`${cx('e')}eb`))); await snap('as-chosen'); await w.ok(); await panelP.reland(); await snap('as-assigned'); o.rows = await panelP.rowLines(); o.db = String(sql(app, `select u.username, sa.user_group_id from stage_assignments sa join users u using (user_id) where sa.submission_id=${S.subs.EU.id}`)).split('\n');
            o.assigned = await all('assigned');
            await box(); o.unticked = (await roles.pressStageBox(EBM, 'Production')).status(); await wait(800); o.boxUnticked = await box(); o.dbUnticked = String(sql(app, `select count(*) from stage_assignments where submission_id=${S.subs.EU.id}`)); o.assignedUnticked = await all('unticked');
        });

        if (on('fromcopy') && isOJS) await sect('fromcopy', async (o) => {
            const t = await own('c', {users: {mg: 'manager', ed: 'editor', se: 'sectionEditor', su: 'sectionEditor', au: 'author', ca: 'copyeditor', ce: 'copyeditor'}, sections: [{title: 'Articles', abbrev: 'ART', wordCount: 0}], issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 9, number: 9, year: 2031}]});
            const spec = {decisions: ['skipExternalReview'], participants: [{username: `${t}se`, role: 'sectionEditor'}, {username: `${t}ca`, role: 'copyeditor'}], galleys: [{label: 'PDF', locale: 'en', file: PDF}]};
            for (const k of ['CS', 'CP', 'CU']) await sub(k, 'c', spec); note(`K1 [ojs] ${RUN}: scratch context ${t} (part fromcopy); CS=${S.subs.CS.id} CP=${S.subs.CP.id} CU=${S.subs.CU.id}`);
            const who = ['mg', 'admin', 'ed', 'se', 'ca', 'su', 'ce', 'au']; const all = async (k, l, u) => { const x = {}; for (const z of who) x[z] = await visit(k, 'c', z, u, `fc-${l}`); return x; };
            await as('mg', 'c'); await openTa('CS', 'fc-cs'); o.schedule = await publish('fc-cs', /Vol\. 9 No\. 9/); o.dbScheduled = db('CS'); o.scheduled = await all('CS', 'scheduled', pubUrl('CS'));
            await as('mg', 'c'); await openTa('CP', 'fc-cp'); o.publish = await publish('fc-cp'); o.dbPublished = db('CP'); await openTa('CP', 'fc-cp2'); o.create = await create('CP', 'fc-cp'); const v2 = pubOf('CP', 2); o.newVersion = await all('CP', 'newver', pubUrl('CP', `/version/${v2}`)); o.dbNew = db('CP');
            o.control = await all('CU', 'control', pubUrl('CU'));
        });

        if (on('noroleadmin')) await sect('noroleadmin', async (o) => {
            const uid = sql(app, "select user_id from users where username='admin'"); const q = `from user_user_groups where user_id=${uid} and user_group_id in (select user_group_id from user_groups where context_id=${S.ctx.a.id})`;
            o.rolesBefore = sql(app, `select count(*) ${q}`); sql(app, `delete ${q}`); o.rolesAfter = sql(app, `select count(*) ${q}`);
            await as('admin'); o.U = brief(await read(pubUrl('U'), 'na-U')); if (await viewSub().count()) o.view = await pressView('na-U'); await page.goto('about:blank'); await page.goto(wf('U')); await settle(); o.workflow = await snap('na-wf'); o.galley = isOMP ? null : brief(await read(pubUrl('U', `/${galleyOf(S.subs.U.pub, 'PDF')}`), 'na-galley'));
            await page.goto('about:blank'); await page.goto(wf('U')); await settle(); const b = panel().locator('[data-cy="sidemodal-header"]').locator('button, a').filter({hasText: /^\s*Preview\s*$/}).first(); if (await b.count()) { await b.click(); await page.waitForTimeout(1500); await idle(page); const w = page.context().pages().slice(-1)[0]; o.pressed = {url: rel(w.url()), ...brief(await w.evaluate(PAGE))}; if (w !== page) await w.close(); } else o.pressed = 'not offered';
            // the reachable end (U24 A8): the Site Administrator left with Reader alone
            const reader = String(sql(app, `select user_group_id from user_groups where context_id=${S.ctx.a.id} and role_id=1048576`)).split('\n')[0]; sql(app, `insert into user_user_groups (user_group_id, user_id, date_start) values (${reader}, ${uid}, now() - interval '1 day')`);
            await as('admin'); o.readerOnly = {U: brief(await read(pubUrl('U'), 'na-reader-U')), published: brief(await read(pubUrl('NV'), 'na-reader-NV'))};
        });
    } finally {
        record('k1-facts', {[`errs:${PARTS.join('+')}`]: errs, [`bad:${PARTS.join('+')}`]: bad, [`asked:${PARTS.join('+')}`]: asked}, {merge: true});
        await guest.close(); await close();
    }
});
