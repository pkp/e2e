// U18 claim check, chunk I0101: what the 3.5 check of the feeds raised against `main`'s text (MAINTENANCE "Incidentals").
// Spec: docs/specs/U18-web-feeds.md, Actors rows 3-5, Fields (the item table, the settings window's ways out), Rules 1, 4, 4a, 4b, 5, 5a,
// 7, 9a, 10, 12, 13, 15, 16b-16d, Settings 8, register A2, A8, A9; docs/specs/U50-issues.md, register A17.
//
//   PART=<one part> PROBE_RUN=r1 PROBE_FEATURE=U18 PROBE_AGENT=ccI0101 node bin/probe.js <app> shared/playwright/checks/U18/I0101/i0101.js
//   (then PROBE_RUN=r2; one part a process, two parts an app side by side through bin/par.sh; one to eight minutes a part)
// No `bin/app-lock.sh` in front: the script takes the app's shared lock itself and lets a waiting fix trial in after a screen
// once it has held it HOLD seconds. No other script and no file of another is needed. Each part seeds its own scratch
// contexts (tag prefix u18i01) and reads no other part's:
//   item     a contributor with a "Preferred Public Name", a title in italics, the contributors reordered and the title saved on
//            the published item, all read in the three feeds in English and French; the channel's texts in French
//   role     the "Author" contributor role given a French name: the RSS 2.0 feed's authors line in both languages
//   moves    what puts an item first: the submission's language changed before the publication, and between "Unpublish" and
//            "Publish"; {OMP} a work type chosen; {OJS OMP} a reviewer unassigned, cancelled, reinstated on a published item
//   bare     an item with no abstract (on a press no series and no terms), "Include identifiers…" ticked and unticked
//   window   the settings window's buttons and ways out: unchanged, changed (the caret in the box and out of it), after a refused
//            "OK"; "1,000" and "1 000"; {OJS} "Display items in current published issue." chosen after a refused number
//   admin    every permission level, the Site Administrator with and without a role in the context: the plugin's box, its row,
//            its window, on Settings > Website and in the "Settings wizard"
//   gateway  the odd feed addresses in the headless browser, a full Chromium and Firefox
//   shown    the three feeds opened in a full Chromium and Firefox: a page or a file
//   closed   a feed's Login page signed in at: a context that requires sign-in, one not enabled publicly
//   create   "Create Journal" ("Create Press", "Create Server"): the "appear publicly" box as it arrives; the feeds of the one made
//   order    {OJS} the current-issue feeds of two sections after "Order" and "Done", with and without a row moved
//   issue    {OJS} the current issue unpublished while another stays published; the discovery links on an issue's PDF page
//   access   {OJS} "Open Access" ticked and unticked on a subscription journal's "Table of Contents": the license link
//   draft    {OJS} an unpublished new version given the current issue; a new version published in another issue
// Facts: i0101-facts-<run>.<part>-<app>.json; screens i0101-<label>-<run>.<part>-<app>. No assertions: the script records.
const path = require('path');
const {spawn} = require('child_process');
const RUN = process.env.PROBE_RUN || 'r1';
const PART = process.env.PART;
const ONLY = {order: ['ojs'], issue: ['ojs'], access: ['ojs'], draft: ['ojs']};
if (!PART || PART.includes(',')) throw new Error('PART= one part: item role moves bare window admin gateway shown closed create order issue access draft');
process.env.PROBE_RUN = `${RUN}.${PART}`; // parts run side by side without sharing a file
const {chromium, firefox} = require('@playwright/test');
const kit = require('../../../probe');
const {forEachApp, launch, signIn, signOut, shot, record, loc, note, idle, tag, sql, serverLog} = kit;

const ROOT = path.join(__dirname, '../../../../..');
const T = 30_000;
const FEEDS = ['atom', 'rss2', 'rss'];
const FEED = '/gateway/plugin/WebFeedGatewayPlugin';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php\//, '');
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');

// ------------------------------------------------------------------ the app lock (the pattern of checks/U10/I1230)
const HOLD = 150;
let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    if (holder) return resolve();
    const asked = Date.now();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); console.log(`[i0101] ${appName}: lock held after ${Math.round((heldSince - asked) / 1000)} s`); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const screen = async (...a) => { const s = await kit.screen(...a); if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } return s; };

/** A feed's document as data. */
function parse(type, xml) {
    const one = (n, s) => { const m = s.match(new RegExp(`<${n}(?:\\s[^>]*)?(?:/>|>([\\s\\S]*?)</${n}>)`)); return m ? unesc((m[1] ?? '').replace(/\s+/g, ' ').trim()) : null; };
    const all = (n, s) => [...s.matchAll(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, 'g'))].map((m) => unesc(m[1].trim()));
    const el = type === 'atom' ? 'entry' : 'item'; const re = new RegExp(`<${el}(?:\\s[^>]*)?>[\\s\\S]*?</${el}>`, 'g'); const head = xml.replace(re, '');
    const pick = (names, s) => Object.fromEntries(names.map((n) => [n, one(n, s)]).filter(([, v]) => v !== null));
    const channel = pick(type === 'atom' ? ['title', 'subtitle', 'updated'] : type === 'rss2' ? ['title', 'description', 'language', 'copyright', 'pubDate'] : ['title', 'description', 'dc:language', 'prism:copyright'], head);
    return {channel, items: (xml.match(re) || []).map((s) => ({title: one('title', s), by: type === 'atom' ? all('name', s) : all('dc:creator', s), summary: one(type === 'atom' ? 'summary' : 'description', s),
        ...pick(['updated', 'published', 'pubDate', 'dc:date'], s), rights: one(type === 'atom' ? 'rights' : 'dc:rights', s), license: (s.match(/<cc:license[^>]*>/) || [])[0],
        terms: type === 'atom' ? [...s.matchAll(/<category term="([^"]*)"/g)].map((m) => unesc(m[1])) : undefined}))};
}

async function drive(app) {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const T0 = Date.now(); const o = {};
    const log = (k, v) => console.log(`[i0101 ${RUN} ${app.name} ${PART} +${Math.round((Date.now() - T0) / 1000)}s] ${k} ${String(JSON.stringify(v)).slice(0, 500)}`);
    const M = await launch(app), V = await launch(app); const page = M.page, g = V.page; // M signs in, V is the visitor
    let asked = [], answer = true; const crashes = [];
    for (const [who, p] of [['signed in', page], ['visitor', g]]) {
        p.on('dialog', async (d) => { const yes = d.type() === 'beforeunload' || answer; asked.push(`${d.type()}: ${flat(d.message(), 160)} > ${yes ? 'OK' : 'Cancel'}`); await (yes ? d.accept() : d.dismiss()).catch(() => {}); });
        p.on('response', (r) => { if (r.status() >= 500 && !/plugin-gallery-grid/.test(r.url())) crashes.push(`${who}: ${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 170)}`); });
        p.on('pageerror', (e) => crashes.push(`${who}: script ${flat(e.message, 200)} @ ${rel(p.url())}`));
    }
    const snap = async (name, {p = page, extra = {}, png = true} = {}) => { const s = await screen(p).catch((e) => ({error: flat(e.message)})); record(`i0101-${name}`, {...s, ...extra}); if (png) await shot(p, `i0101-${name}`).catch(() => {}); return s; };
    const wait = async (ms = 700, p = page) => { await idle(p); await sleep(ms); await idle(p); };
    const step = async (k, fn) => { const a = asked.length; try { o[k] = await fn(); } catch (e) { o[k] = {FAILED: flat(e.stack, 700)}; await snap(`zz-${k.replace(/\W+/g, '-')}`); } if (asked.length > a && o[k] && typeof o[k] === 'object') o[k].asked = asked.slice(a); log(k, o[k]); record('i0101-facts', o); return o[k]; };

    // ------------------------------------------------------------------ seeding and addresses
    const TWO = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};
    const I1 = {volume: 1, number: 1, year: 2024}, I2 = {volume: 1, number: 2, year: 2025}; const label = (i) => `Vol. ${i.volume} No. ${i.number} (${i.year})`;
    const U = {mg: ['manager', 'Mona', 'Manager'], ed: ['editor', 'Eddy', 'Editor'], pe: ['productionEditor', 'Pat', 'Producer'], se: ['sectionEditor', 'Sonia', 'Section'], as: [isOPS ? 'editorialBoardMember' : 'copyeditor', 'Asa', 'Assistant'],
        rv: ['externalReviewer', 'Rolf', 'Invited'], r2: ['externalReviewer', 'Rhea', 'Accepted'], au: ['author', 'Ada', 'Author'], rd: ['reader', 'Rita', 'Reader']};
    async function world(key, {users = ['mg', 'au', 'rd'], context = {}, ...rest} = {}) {
        const p = tag('u18i01').slice(0, 20) + key;
        const r = await app.api.createContext({tag: p, context: {name: `I0101 ${key} ${p}`, acronym: 'KIO', country: 'CA', ...context}, users: users.map((k) => ({username: `${p}${k}`, roles: [U[k][0]], givenName: U[k][1], familyName: U[k][2]})), ...rest});
        note(`I0101 [${app.name}] ${RUN}.${PART} ${key}: scratch context ${p}`);
        return {path: p, id: r.contextId, subs: {}, issues: r.issues || [], name: `I0101 ${key} ${p}`};
    }
    const READY = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    const LIVE = {...READY, published: true, ...(isOJS ? {issue: I1} : {})};
    async function sub(C, key, spec = {}) {
        const r = await app.api.createSubmission({tag: `${C.path}s${Object.keys(C.subs).length}`, context: C.path, submitter: `${C.path}au`, title: key, ...spec});
        C.subs[key] = {id: r.submissionId, pub: r.publicationId}; await sleep(1100); return C.subs[key]; // each in a second of its own
    }
    const ONE = isOJS ? {issues: [{...I1, published: true}]} : {};
    const cu = (C, p = '', l = '') => app.url(`/index.php/${C.path}${l ? `/${l}` : ''}${p}`);
    const as = async (C, who) => { answer = true; await signIn(page, who === 'admin' ? 'admin' : `${C.path}${who}`, {contextPath: C.path}); await idle(page); };
    const stored = (C) => String(sql(app, `select s.submission_id, s.status, s.date_submitted, s.last_modified, p.last_modified from submissions s join publications p on p.publication_id=s.current_publication_id where s.context_id=${C.id} order by 1`)).split('\n')
        .map((l) => { const [id, ...c] = l.split('|'); return `${(Object.entries(C.subs).find(([, v]) => String(v.id) === id) || [id])[0]} | ${c.join(' | ')}`; });

    // ------------------------------------------------------------------ the feeds, signed out
    async function feeds(C, name = null, l = '') {
        const out = {}, raw = {};
        for (const f of FEEDS) { const r = await g.request.get(cu(C, `${FEED}/${f}`, l)); raw[f] = await r.text(); out[f] = {status: r.status(), at: rel(r.url()).replace(C.path, '~'), ...parse(f, raw[f])}; }
        if (name) record(`i0101-feeds-${name}`, {...out, raw}); return out;
    }
    const titles = (f) => { const t = FEEDS.map((x) => (f[x].status === 200 ? f[x].items.map((i) => i.title).join(', ') || '(no item)' : f[x].status)); return t[0] === t[1] && t[1] === t[2] ? t[0] : t; };
    const order = async (C, name) => titles(await feeds(C, name));
    /** An address opened in the visitor's window: every hop, where it ends, what it shows or saves. */
    async function open(url, name, {p = g, png = true} = {}) {
        const hops = [], dl = []; const onR = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === p.mainFrame()) hops.push(`${r.status()} ${rel(r.url())}`); } catch { /* gone */ } }; const onD = (d) => dl.push(d.suggestedFilename());
        p.on('response', onR); p.on('download', onD); let err; await p.goto(url).catch((e) => { err = flat(e.message, 120); }); await idle(p).catch(() => {}); await sleep(400); p.off('response', onR); p.off('download', onD);
        const x = {hops, err, saved: dl[0], landed: rel(p.url()), tab: await p.title().catch(() => null), h1: flat(await p.locator('h1').first().innerText({timeout: 800}).catch(() => null), 90), text: flat(await p.locator('body').innerText().catch(() => null), 160)};
        if (name) await snap(name, {p, extra: {read: x}, png}); return x;
    }
    const links = (p = g) => p.locator('head link[rel="alternate"][href*="WebFeedGatewayPlugin"]').count();

    // ------------------------------------------------------------------ the plugins list and the window
    const row = () => page.locator('#pluginGridContainer tr.gridRow').filter({hasText: 'Web Feed Plugin'}).first();
    const strip = () => row().locator('xpath=following-sibling::tr[1]');
    async function plugins(C, wizard = false) { await page.goto('about:blank'); await page.goto(wizard ? app.url(`/index.php/index/en/admin/wizard/${C.id}`) : cu(C, '/management/settings/website', 'en')); await idle(page); await page.locator('#plugins-button').click({timeout: T}); await row().waitFor({timeout: T}); await wait(400); }
    async function expand() { const a = row().locator('a.show_extras'); if (await a.count()) { await a.first().click(); await sleep(500); } }
    const offers = async () => { await expand(); return /row_controls/.test((await strip().getAttribute('class').catch(() => '')) || '') ? (await strip().locator('a:visible').allInnerTexts()).map((x) => flat(x)) : []; };
    const win = () => page.locator('[role="dialog"]:visible').last();
    const form = () => page.locator('#webFeedSettingsForm'); const box = () => form().locator('input[name="recentItems"]'); const isOpen = async () => (await page.locator('#webFeedSettingsForm:visible').count()) > 0;
    const press = async () => { await expand(); await strip().getByRole('link', {name: 'Settings', exact: true}).click(); await box().waitFor({timeout: T}); await wait(500); };
    const openWin = async (C) => { await plugins(C); await press(); };
    const read = async () => ((await isOpen()) ? form().evaluate((f) => { const v = (n) => (f.querySelector(`input[name="${n}"]:checked`) || {}).value ?? null; return {page: v('displayPage'), items: v('displayItems'), number: f.querySelector('input[name="recentItems"]').value, identifiers: f.querySelector('input[name="includeIdentifiers"]').checked}; }) : null);
    const typeNumber = async (v) => { await box().click(); await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Delete'); if (v) await page.keyboard.type(v); };
    const cancel = async () => { await win().getByRole('link', {name: 'Cancel', exact: true}).click(); await sleep(700); };
    async function ok(name) {
        await screen(page); const sent = []; const on = (r) => { if (r.method() === 'POST' && /manage/.test(r.url())) sent.push(r.url()); }; page.on('request', on); await win().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1200); await idle(page); await sleep(300); page.off('request', on);
        const s = await snap(name); return {requests: sent.length, stays: await isOpen(), notices: s.notices, ...((await isOpen()) ? {errors: (await form().locator('.error:visible, .pkp_form_error:visible').allInnerTexts()).map((x) => flat(x)), holds: await read()} : {})};
    }
    async function setWin(C, {items, page: dp, number, identifiers}, name) {
        await openWin(C); if (dp) await form().locator(`input[name="displayPage"][value="${dp}"]`).check(); if (items) await form().locator(`input[name="displayItems"][value="${items}"]`).check(); if (identifiers !== undefined) await form().locator('input[name="includeIdentifiers"]').setChecked(identifiers); if (number !== undefined) await typeNumber(number);
        const r = await ok(name); await openWin(C); r.reopened = await read(); await cancel(); return r;
    }

    // ------------------------------------------------------------------ the workflow
    const controls = () => page.locator('[data-cy="workflow-controls-right"]');
    async function wf(C, key, menu = 'titleAbstract', pub = null) { const s = C.subs[key]; await page.goto('about:blank'); await page.goto(cu(C, `/dashboard/editorial?workflowSubmissionId=${s.id}&workflowMenuKey=${/^workflow/.test(menu) ? menu : `publication_${pub || s.pub}_${menu}`}`, 'en')); await wait(1500); }
    const fillVersion = async (scope) => { const s = scope.locator('select[name="versionStage"]'); if (await s.isVisible().catch(() => false) && !(await s.inputValue())) await s.selectOption(isOPS ? 'AO' : 'VoR'); const k = scope.locator('select[name="versionIsMinor"]'); if (await k.isVisible().catch(() => false) && !(await k.inputValue())) await k.selectOption('false'); };
    async function title(text) { // the shown "Title & Abstract" page's title replaced, "Save"
        const id = 'titleAbstract-title-control-en'; await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T}); await sleep(800);
        await page.frameLocator(`#${id}_ifr`).locator('body').click(); await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Delete'); await page.keyboard.type(text); await sleep(400); return savePub();
    }
    async function savePub() { const w = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await page.locator('[role="dialog"]:visible').first().getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; await wait(1000); return {status: r && r.status(), errors: (await page.locator('.pkpFieldError:visible').allInnerTexts()).map((x) => flat(x))}; }
    /** The publish button of the version shown; `assign` a radio of "Issue Assignment", `issue` its issue. */
    async function publish(C, key, name, {pub = null, assign = null, issue = I1} = {}) {
        await wf(C, key, 'titleAbstract', pub); const x = {}; const b = controls().getByRole('button', {name: /^(Schedule For Publication|Publish|Post)$/}).first(); await b.waitFor({timeout: T}); x.pressed = flat(await b.innerText()); await sleep(600); await b.click();
        const panel = page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).last(); const confirm = page.getByRole('dialog').filter({hasText: /Are you sure you want to|make this catalog entry public|requirements have been met/}).last();
        const first = panel.locator('select[name="versionStage"], input[name="assignment"]').first(); await first.or(confirm).first().waitFor({timeout: T}); await wait(1200);
        if (await first.isVisible().catch(() => false)) {
            await fillVersion(panel); const radio = panel.getByRole('radio', {name: assign || 'Assign To Current/Back Issue', exact: true}); if (await radio.count()) { await radio.check(); await sleep(400); const s = panel.locator('select[name="issueId"]'); if (await s.isVisible().catch(() => false)) await s.selectOption(await s.locator('option').evaluateAll((l, t) => (l.find((e) => e.textContent.includes(t)) || {}).value, label(issue))); }
            x.radios = (await panel.locator('label').filter({has: page.locator('input[name="assignment"]')}).allInnerTexts()).map((t) => flat(t, 80)); await snap(`${name}-panel`); await panel.getByRole('button', {name: 'Confirm', exact: true}).click(); await confirm.waitFor({timeout: T});
        }
        await wait(500); x.window = flat(await confirm.innerText(), 260); const p = page.waitForResponse((r) => /\/publish/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await confirm.getByRole('button', {name: /^(Publish|Post|Schedule For Publication)$/}).last().click(); const r = await p; x.status = r && r.status(); await wait(1500); await snap(`${name}-published`); return x;
    }
    async function unpublish(C, key, name) {
        await wf(C, key); await controls().getByRole('button', {name: /^(Unpublish|Unpost)$/}).first().click({timeout: T}); await sleep(1000); const d = page.getByRole('dialog').last(); const w = page.waitForResponse((r) => /\/unpublish/.test(r.url()), {timeout: T}).catch(() => null);
        await d.getByRole('button', {name: /^(Unpublish|Unpost)$/}).last().click(); const r = await w; await wait(1500); await snap(name); return r && r.status();
    }
    async function newVersion(C, key, name) {
        await wf(C, key); await page.getByRole('link', {name: 'Create New Version', exact: true}).or(page.getByRole('button', {name: 'Create New Version', exact: true})).first().click({timeout: T});
        const w = page.getByRole('dialog').filter({has: page.locator('select[name="versionStage"]')}).last(); await w.locator('select[name="versionStage"]').waitFor({timeout: T}); await wait(800); await fillVersion(w);
        const p = page.waitForResponse((r) => /\/publications\/\d+\/version/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await w.getByRole('button', {name: 'Confirm', exact: true}).click(); const b = await (await p).json(); await wait(1500); await snap(name); return b.id;
    }
    const contributors = () => page.locator('.listPanel--contributor');
    const people = async () => (await contributors().locator('li.listPanel__item').allInnerTexts()).map((x) => flat(x, 90));
    async function editor(id, text) { await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T}); await sleep(600); const b = page.frameLocator(`[id="${id}_ifr"]`).locator('body'); await b.click(); await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Delete'); if (text) await page.keyboard.type(text); await sleep(400); return flat(await b.innerText()); }

    // ------------------------------------------------------------------ {OJS} issues
    async function issueWindow(C, i, tab = 'Back Issues') { await page.goto('about:blank'); await page.goto(cu(C, '/manageIssues')); await page.getByRole('tab', {name: tab, exact: true}).click(); await wait(600); const r = page.getByRole('tabpanel', {name: tab}).locator('tr.gridRow').filter({hasText: label(i)}).first(); const text = flat(await r.innerText(), 90); await r.getByRole('link', {name: label(i), exact: true}).click(); await win().locator('tr.gridRow').first().waitFor({timeout: T}).catch(() => {}); await wait(600); return text; }
    async function issueAct(C, i, action, name) { await page.goto('about:blank'); await page.goto(cu(C, '/manageIssues')); await page.getByRole('tab', {name: 'Back Issues', exact: true}).click(); await wait(600); const r = page.getByRole('tabpanel', {name: 'Back Issues'}).locator('tr.gridRow').filter({hasText: label(i)}).first(); await r.locator('a.show_extras').click(); await sleep(400); await r.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: action, exact: true}).click(); const k = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last(); await k.waitFor({timeout: T}); await wait(600); await snap(`${name}-asks`); await k.click(); await wait(1800); return (await snap(name)).notices; }
    const issueId = (C, i) => sql(app, `select issue_id from issues where journal_id=${C.id} and volume=${i.volume} and number='${i.number}' and year=${i.year}`);
    async function toc(C, i, name) { const r = await g.goto(cu(C, i ? `/issue/view/${issueId(C, i)}` : '/issue/current')); await idle(g); if (name) await snap(name, {p: g}); return `${r.status()} ${flat(await g.locator('h1').first().innerText().catch(() => ''), 60)}: ${(await g.locator('.obj_issue_toc .title a').allInnerTexts()).map((x) => flat(x, 80)).join(', ')}`; }
    const seqs = (C) => String(sql(app, `select s.submission_id, p.seq from submissions s join publications p on p.publication_id=s.current_publication_id where s.context_id=${C.id} order by 1`)).split('\n').map((l) => { const [id, q] = l.split('|'); return `${(Object.entries(C.subs).find(([, v]) => String(v.id) === id) || [id])[0]}=${q}`; }).join(' ');

    const parts = {
        // ============================================================ item
        async item() {
            const C = await world('it', {context: {...TWO, name: {en: 'Sea Letters', fr_CA: 'Lettres de mer'}, description: {en: '<p>English summary.</p>', fr_CA: '<p>Résumé français.</p>'}}, ...ONE, ...(isOJS ? {sections: [{abbrev: 'ART', title: {en: 'Articles', fr_CA: 'Articles FR'}, wordCount: 0}]} : {})}); o.path = C.path;
            await sub(C, 'Rich', {...READY, title: {en: 'Tides of <i>Mytilus edulis</i> today', fr_CA: 'Marées de <i>Mytilus edulis</i>'}, abstract: {en: '<p>English.</p>', fr_CA: '<p>Français.</p>'}, contributors: [{givenName: 'Cara', familyName: 'Listed', email: 'cara@mail.test'}]}); await sub(C, 'Other', LIVE);
            await as(C, 'mg');
            await step('contributor', async () => {
                await wf(C, 'Rich', 'contributors'); await contributors().getByRole('button', {name: 'Add Contributor', exact: true}).click(); await wait(1200); const d = win(); await d.locator('input[name^="givenName-en"], input[name="givenName"]').first().waitFor({timeout: T}); await snap('it-contributor-opens');
                await d.locator('input[name^="givenName-en"], input[name="givenName"]').first().fill('Paul'); await d.locator('input[name^="familyName-en"], input[name="familyName"]').first().fill('Plain'); await d.locator('input[name^="preferredPublicName-en"], input[name="preferredPublicName"]').first().fill('P. Public'); await d.locator('input[name="email"]').fill('paul@mail.test'); await d.locator('select[name="country"]').selectOption({label: 'Canada'});
                const roles = d.locator('label').filter({has: page.locator('input[type="checkbox"]')}); const list = (await roles.allInnerTexts()).map((x) => flat(x, 90)); const a = roles.filter({hasText: /^\s*Author\s*$/}).locator('input'); if (await a.count() && !(await a.first().isChecked())) await a.first().check();
                await snap('it-contributor-filled'); const w = page.waitForResponse((r) => /\/contributors/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null); await d.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await wait(1200); await snap('it-contributor-saved'); return {boxes: list, status: r && r.status(), errors: (await page.locator('.pkpFieldError:visible').allInnerTexts()).map((x) => flat(x)), list: await people()};
            });
            await step('license', async () => {
                await page.goto('about:blank'); await page.goto(cu(C, '/management/settings/distribution', 'en')); await idle(page); await page.getByRole('tab', {name: 'License', exact: true}).first().click(); await wait(700); const f = page.locator('form').filter({has: page.locator('[id^="license-licenseTerms-control-en"]')}).first(); const x = {en: await editor('license-licenseTerms-control-en', 'English terms')};
                const fr = f.getByRole('button', {name: /^French/}).first(); if (await fr.count()) { await fr.click(); await sleep(600); } x.fr = await editor('license-licenseTerms-control-fr_CA', 'Conditions françaises'); const w = page.waitForResponse((r) => /\/contexts\//.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; x.status = r && r.status(); await wait(800); await snap('it-license'); return x;
            });
            await step('publish', () => publish(C, 'Rich', 'it'));
            const sum = (f) => Object.fromEntries(FEEDS.map((k) => [k, {at: f[k].at, channel: f[k].channel, item: f[k].items.find((i) => /Mytilus/.test(i.title))}]));
            const a = await step('english', async () => ({...sum(await feeds(C, 'it-en', 'en')), stored: stored(C)}));
            await step('french', async () => sum(await feeds(C, 'it-fr', 'fr_CA')));
            await step('pages', async () => { const x = {}; for (const l of ['en', 'fr_CA']) { await open(cu(C, `/${isOMP ? 'catalog/book' : isOPS ? 'preprint/view' : 'article/view'}/${C.subs.Rich.id}`, l), `it-page-${l}`); x[l] = {h1: await g.locator('h1.page_title, h1').first().evaluate((e) => e.innerHTML.trim()).catch(() => null), names: (await g.locator('.authors .name, .item.authors .name').allInnerTexts()).map((t) => flat(t, 60)), copyright: flat(await g.locator('.item.copyright, .copyright').first().innerText().catch(() => null), 200)}; await open(cu(C, `${FEED}/atom`, l), `it-atom-${l}`); } return x; });
            await sleep(1500);
            await step('reorder', async () => {
                await wf(C, 'Rich', 'contributors'); const x = {before: await people()}; const q = contributors(); const b = q.getByRole('button', {name: 'Order', exact: true}); x.orderOffered = await b.count(); await b.click(); await wait(500); for (let n = 0; n < 2; n++) { await q.getByRole('button', {name: /Increase position of (Paul|P\.)/}).click(); await sleep(400); }
                const w = page.waitForResponse((r) => /saveOrder/.test(r.url()), {timeout: T}).catch(() => null); await q.getByRole('button', {name: 'Save Order', exact: true}).click(); const r = await w; x.status = r && r.status(); await wait(1000); x.after = await people(); await snap('it-reordered'); const f = sum(await feeds(C, 'it-reordered', 'en')); return {...x, by: Object.fromEntries(FEEDS.map((k) => [k, f[k].item.by])), was: a.atom && a.atom.item.updated, updated: f.atom.item.updated, stored: stored(C)};
            });
            await step('edited', async () => { await sleep(1200); await wf(C, 'Rich'); const s = await title('Tides plain now'); const f = await feeds(C, 'it-edited', 'en'); return {s, titles: titles(f), updated: f.atom.items.map((i) => `${i.title}: ${i.updated}`), stored: stored(C)}; });
        },

        // ============================================================ moves
        async moves() {
            const C = await world('mo', {context: TWO, ...ONE, users: ['mg', 'au', 'rd', ...(isOPS ? [] : ['rv', 'r2'])]}); o.path = C.path;
            const round = isOPS ? {} : {decisions: ['sendExternalReview', 'accept', 'sendToProduction'], reviewRounds: [{reviewers: [{username: `${C.path}rv`, status: 'invited'}, {username: `${C.path}r2`, status: 'accepted'}]}]};
            await sub(C, 'Changed', READY); await sub(C, 'Plain', READY); await sub(C, 'Older', LIVE); if (!isOPS) await sub(C, 'Reviewed', {...LIVE, ...round}); await sub(C, 'Newest', LIVE); await as(C, 'mg');
            await step('start', async () => ({order: await order(C, 'mo-start'), stored: stored(C)}));
            const change = async (key, name) => {
                await wf(C, key); const b = page.getByRole('button', {name: 'Change', exact: true}); const x = {offered: await b.count()}; if (!x.offered) return x; await b.first().click(); const w = page.getByRole('dialog', {name: /Change Submission Language/i}).last(); await w.getByRole('button', {name: 'Confirm', exact: true}).waitFor({timeout: T}); await sleep(1500); await idle(page);
                await w.getByRole('radio', {name: /French/}).first().check(); await sleep(1500); for (const f of await w.locator('iframe').all()) { if (!(await f.isVisible())) continue; const t = f.contentFrame().locator('body'); if (!flat(await t.innerText())) { await t.click(); await page.keyboard.type(`${key} en français`); await sleep(300); } } const inputs = w.locator('input[type="text"]:visible'); for (let i = 0; i < await inputs.count(); i++) if (!(await inputs.nth(i).inputValue())) await inputs.nth(i).fill(`${key} FR`);
                await snap(`${name}-window`); const r = page.waitForResponse((z) => /changeLocale/.test(z.url()), {timeout: 15000}).catch(() => null); await w.getByRole('button', {name: 'Confirm', exact: true}).click(); const q = await r; x.status = q && q.status(); await wait(1500); x.notices = (await snap(`${name}-changed`)).notices; return x;
            };
            await step('language', async () => { const x = await change('Changed', 'mo-lang'); x.stored = stored(C); await sleep(1100); x.plain = (await publish(C, 'Plain', 'mo-plain')).status; x.afterPlain = await order(C); x.publish = (await publish(C, 'Changed', 'mo-changed')).status; x.afterChanged = await order(C, 'mo-changed'); await wf(C, 'Changed'); x.offeredPublished = await page.getByRole('button', {name: 'Change', exact: true}).count(); await snap('mo-changed-again'); return x; });
            await step('unpublishedOlder', async () => { const x = {unpublish: await unpublish(C, 'Older', 'mo-older-un')}; x.change = await change('Older', 'mo-older-lang'); x.publish = (await publish(C, 'Older', 'mo-older')).status; x.order = await order(C, 'mo-older'); x.stored = stored(C); return x; });
            if (isOMP) {
                const act = async (key, item, name) => { await wf(C, key); const b = page.getByRole('button', {name: /^(Monograph|Edited Volume)$/}).first(); await b.waitFor({timeout: T}); const x = {was: flat(await b.innerText())}; await b.click(); await sleep(600); x.menu = (await page.getByRole('menuitem').allInnerTexts()).map((t) => flat(t)); const r = page.waitForResponse((z) => /\/submissions\/\d+$/.test(new URL(z.url()).pathname) && z.request().method() !== 'GET', {timeout: 8000}).catch(() => null); await page.getByRole('menuitem', {name: item, exact: true}).click(); const q = await r; x.request = q ? q.status() : 'none'; await wait(1000); x.notices = (await snap(name)).notices; x.now = flat(await b.innerText()); await sleep(1100); x.order = await order(C, name); x.stored = stored(C); return x; };
                await step('workTypeSame', () => act('Plain', 'Monograph', 'mo-type-same')); await step('workTypeOther', () => act('Newest', 'Edited Volume', 'mo-type-other'));
            }
            if (!isOPS) {
                const act = async (who, item, name) => {
                    await wf(C, 'Reviewed', `workflow_3_${sql(app, `select review_round_id from review_rounds where submission_id=${C.subs.Reviewed.id}`)}`); const t = page.locator('[data-cy="reviewer-manager"]').first();
                    const r = t.getByRole('row').filter({hasText: who}).first(); await r.waitFor({timeout: T}); const x = {row: flat(await r.innerText(), 120)}; await r.getByRole('button', {name: 'More Actions'}).click(); await sleep(500); x.menu = (await page.getByRole('menuitem').allInnerTexts()).map((z) => flat(z, 40));
                    await page.getByRole('menuitem', {name: item, exact: true}).click(); const f = page.locator('form#unassignReviewerForm, form#cancelReviewForm, form#reinstateReviewerForm').last(); await f.waitFor({timeout: T}); await wait(1500); await snap(`${name}-window`); await f.locator('button[type="submit"], button.submitFormButton').last().click(); await f.waitFor({state: 'hidden', timeout: T}).catch(() => {}); await wait(1200); x.notices = (await snap(name)).notices; await sleep(1100); x.order = await order(C, name); x.stored = stored(C).filter((z) => /^Reviewed/.test(z)); return x;
                };
                const top = async () => { await wf(C, 'Newest'); }; await top();
                await step('unassign', () => act('Rolf Invited', 'Unassign Reviewer', 'mo-unassign')); await step('cancel', () => act('Rhea Accepted', 'Cancel Reviewer', 'mo-cancel')); await step('reinstate', () => act('Rhea Accepted', 'Reinstate Reviewer', 'mo-reinstate'));
            }
        },

        // ============================================================ role
        async role() {
            const C = await world('ro', {context: TWO, ...ONE}); o.path = C.path; await sub(C, 'One', {...LIVE, title: {en: 'One', fr_CA: 'Un'}}); await as(C, 'mg'); const by = async () => ({en: (await feeds(C, null, 'en')).rss2.items.map((i) => i.by), fr: (await feeds(C, null, 'fr_CA')).rss2.items.map((i) => i.by)});
            await step('before', by);
            await step('named', async () => {
                await page.goto(cu(C, '/management/settings/workflow', 'en')); await idle(page); await page.locator('#contributorRoles-button').click({timeout: T}); const r = page.getByRole('table', {name: 'Contributor Roles'}).getByRole('row').filter({has: page.getByRole('rowheader', {name: 'Author', exact: true})}); await r.waitFor({timeout: T}); await snap('ro-list');
                await r.getByRole('button', {name: 'More Actions'}).click(); await page.getByRole('menuitem', {name: 'Edit', exact: true}).click(); const d = page.getByRole('dialog', {name: 'Edit Role'}); await d.getByRole('button', {name: 'French', exact: true}).click(); const b = d.getByRole('textbox', {name: 'Role Name in French'}); const x = {was: await b.inputValue()}; await b.fill('Auteur-e'); await snap('ro-filled');
                const w = page.waitForResponse((q) => /\/contributorRoles/.test(q.url()) && q.request().method() !== 'GET', {timeout: T}).catch(() => null); await d.getByRole('button', {name: 'Save', exact: true}).click(); const q = await w; x.status = q && q.status(); await wait(800); x.notices = (await snap('ro-saved')).notices; return x;
            });
            await step('after', by);
        },

        // ============================================================ bare
        async bare() {
            const C = await world('ba', {...ONE, ...(isOMP ? {} : {sections: [{abbrev: isOJS ? 'ART' : 'PRE', title: isOJS ? 'Articles' : 'Preprints', wordCount: 0, abstractsNotRequired: true}]})}); o.path = C.path; await sub(C, 'Bare', READY); await sub(C, 'Full', {...LIVE, abstract: 'An abstract.'}); await as(C, 'mg');
            await step('cleared', async () => { await wf(C, 'Bare'); const x = {left: await editor('titleAbstract-abstract-control-en', '')}; x.save = await savePub(); await snap('ba-cleared'); x.db = sql(app, `select locale, setting_value from publication_settings where publication_id=${C.subs.Bare.pub} and setting_name='abstract'`); return x; });
            await step('publish', () => publish(C, 'Bare', 'ba')); const sums = async (n) => { const f = await feeds(C, n); return Object.fromEntries(FEEDS.map((k) => [k, f[k].items.map((i) => `${i.title}: ${JSON.stringify(i.summary)}`)])); };
            await step('unticked', () => sums('ba-unticked')); await step('tick', () => setWin(C, {identifiers: true}, 'ba-tick')); await step('ticked', () => sums('ba-ticked'));
        },

        // ============================================================ window
        async window() {
            const C = await world('wi', ONE); o.path = C.path; await sub(C, 'First', LIVE); await sub(C, 'Second', LIVE); await as(C, 'mg');
            await step('looks', async () => { await openWin(C); await snap('wi-opens'); await loc(page, 'the "Web Feed Plugin" window: its "Close" at the top', win().getByRole('button', {name: 'Close', exact: true}));
                const x = {state: await read(), buttons: await win().locator('button, a').evaluateAll((l) => l.filter((e) => e.getClientRects().length).map((e) => `${e.tagName} "${e.innerText.trim()}" aria "${e.getAttribute('aria-label') || ''}" svg ${e.querySelectorAll('svg').length}`)), times: await win().getByText('×').count(), named: await win().getByRole('button', {name: 'Close', exact: true}).count()}; const b = win().getByRole('button', {name: 'Close', exact: true}).first(); x.closeAt = await b.boundingBox(); await b.screenshot({path: kit.outFile ? kit.outFile('wi-close-button.png') : '/dev/null'}).catch(() => {}); await cancel(); return x; });
            const out = {arrow: () => win().getByRole('button', {name: 'Close', exact: true}).first().click(), escape: () => page.keyboard.press('Escape'), beside: () => page.mouse.click(60, 700), cancel: () => win().getByRole('link', {name: 'Cancel', exact: true}).click(), reload: async () => { await page.reload().catch(() => {}); await idle(page).catch(() => {}); }};
            const more = async () => { await box().click(); await page.keyboard.press('End'); await page.keyboard.type('7'); }; const away = async () => { await win().getByRole('heading', {name: 'Settings', exact: true}).click(); await sleep(300); };
            const refuse = async () => { await typeNumber('abc'); const r = await ok('wi-refuse'); if (!r.stays) throw new Error('not refused'); };
            const change = {none: async () => {}, caretIn: more, caretOut: async () => { await more(); await away(); }, round: async () => { await form().locator('input[name="displayPage"][value="all"]').check(); }, refused: async () => { await form().locator('input[name="displayPage"][value="all"]').check(); await refuse(); }, refusedChanged: async () => { await refuse(); await form().locator('input[name="includeIdentifiers"]').check(); }, refusedCaretIn: async () => { await refuse(); await box().click(); await page.keyboard.type('4'); }};
            for (const [what, hows] of Object.entries({none: ['arrow', 'escape', 'beside'], caretIn: ['arrow', 'escape', 'beside', 'reload', 'cancel'], caretOut: ['arrow', 'escape', 'beside', 'reload'], round: ['arrow', 'escape', 'beside'], refused: ['arrow', 'escape', 'beside', 'reload'], refusedChanged: ['arrow', 'escape'], refusedCaretIn: ['arrow', 'escape', 'beside']})) for (const how of hows) for (const yes of how === 'arrow' && /^(caretIn|round)$/.test(what) ? [true, false] : [true]) await step(`${what} ${how}${yes ? '' : ' (answered Cancel)'}`, async () => {
                await openWin(C); const before = await read(); await change[what](); const at = asked.length; const held = await read(); await snap(`wi-${what}-${how}-before`, {png: false}); answer = yes; await out[how](); await sleep(2600); const x = {question: asked.slice(at), stays: await isOpen(), held}; if (x.stays) x.stillHolds = await read(); await snap(`wi-${what}-${how}${yes ? '' : '-no'}`, {png: how !== 'reload'}); answer = true;
                if (x.stays) await cancel(); await openWin(C); x.reopened = JSON.stringify(await read()) === JSON.stringify(before) ? 'unchanged' : await read(); await cancel(); return x; });
            for (const v of ['1,000', '1 000']) await step(`kept ${v}`, async () => ({...(await setWin(C, {number: v}, `wi-kept-${v.length}${v.includes(',') ? 'c' : 's'}`)), order: await order(C)}));
            if (isOJS) await step('issueAfterRefusal', async () => {
                const x = {}; await openWin(C); await form().locator('input[name="displayItems"][value="recent"]').check(); await typeNumber('abc'); x.refused = await ok('wi-16d-refused'); await form().locator('input[name="displayItems"][value="issue"]').check(); x.ok = await ok('wi-16d-ok'); x.textNow = flat(await win().innerText(), 500);
                if (x.ok.stays) { await typeNumber('abc'); x.okAbc = await ok('wi-16d-abc'); if (x.okAbc.stays) await cancel(); } await openWin(C); x.reopened = await read(); await cancel();
                await setWin(C, {items: 'recent', number: '30'}, 'wi-16d-back'); await openWin(C); await form().locator('input[name="displayItems"][value="issue"]').check(); await typeNumber(''); x.freshEmpty = await ok('wi-16d-fresh'); await openWin(C); x.freshReopened = await read(); await cancel(); return x;
            });
        },

        // ============================================================ admin
        async admin() {
            const levels = isOPS ? ['mg', 'se', 'as', 'au', 'rd'] : ['mg', 'ed', 'pe', 'se', 'as', 'rv', 'au', 'rd']; const C = await world('ad', {...ONE, users: levels}); await sub(C, 'One', LIVE); const N = await world('no', {...ONE}); await sub(N, 'One', LIVE); o.path = [C.path, N.path];
            sql(app, `delete from user_user_groups where user_id=(select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${N.id})`);
            const toggle = async (want, name) => { const b = row().locator('input[type=checkbox]'); if (await b.isChecked() === want) return 'already'; const at = asked.length; await screen(page); await b.click({noWaitAfter: true}); await sleep(1000); const d = page.locator('[role="dialog"]:visible').last(); let ask = null; if (await d.count()) { ask = flat(await d.innerText(), 200); await d.getByRole('button', {name: 'OK', exact: true}).click(); } await sleep(1500); await idle(page); const s = await snap(name); return {ask, alerts: asked.slice(at), notices: s.notices, ticked: await b.isChecked(), windowStays: await page.locator('[role="dialog"]:visible').count() > 0}; };
            for (const [who, W, wizard] of [...levels.map((k) => [k, C]), ['admin', C], ['admin', N], ['admin', C, true], ['admin', N, true]]) await step(`${who}${W === N ? ' no role' : ''}${wizard ? ' wizard' : ''}`, async () => {
                const n = `ad-${who}${W === N ? '-norole' : ''}${wizard ? '-wizard' : ''}`; await as(wizard ? {path: app.contextPath} : W, who); await page.goto('about:blank'); await page.goto(wizard ? app.url(`/index.php/index/en/admin/wizard/${W.id}`) : cu(W, '/management/settings/website', 'en')); await wait(500); await snap(`${n}-page`);
                const body = await page.locator('body').innerText(); if (/does not have access to this operation/.test(body)) return {page: 'The current role does not have access to this operation.', settingsInMenu: await page.locator('nav').getByText('Settings', {exact: true}).count()}; if (!(await page.locator('#plugins-button').count())) return {page: 'no "Plugins" tab', at: rel(page.url()), text: flat(body, 200)};
                await plugins(W, wizard); const x = {ticked: await row().locator('input[type=checkbox]').isChecked(), offers: await offers()}; await snap(`${n}-row`);
                if (x.offers.includes('Settings')) { await press(); x.window = await read(); await typeNumber('12'); x.ok = await ok(`${n}-window-ok`); await plugins(W, wizard); await press(); x.reopened = (await read()).number; await cancel(); await plugins(W, wizard); }
                else await plugins(W, wizard);
                x.off = await toggle(false, `${n}-off`); x.feedsOff = (await feeds(W)).atom.status; await plugins(W, wizard); x.offReloaded = await row().locator('input[type=checkbox]').isChecked(); x.offersOff = x.offReloaded ? undefined : await offers(); await plugins(W, wizard); x.on = await toggle(true, `${n}-on`); x.feedsOn = (await feeds(W)).atom.status;
                await page.goto('about:blank'); await page.goto(wizard ? app.url(`/index.php/index/en/admin/wizard/${W.id}`) : cu(W, '/management/settings/website', 'en')); await idle(page); await page.locator('#appearance-button').click(); await wait(500); const s = page.locator('#appearance').getByRole('tab', {name: 'Setup', exact: true}); if (await s.count()) { await s.click(); await wait(700); } const b = page.locator('input[name="sidebar"][value="WebFeedBlockPlugin"]').first(); x.sidebarBox = await b.count();
                if (x.sidebarBox && !wizard) { const was = await b.isChecked(); await b.setChecked(!was); const f = page.locator('form').filter({has: page.locator('input[name="sidebar"]')}).first(); const w = page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await f.getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; x.sidebarSave = r && r.status(); await wait(800); x.sidebarNotices = (await snap(`${n}-sidebar`)).notices; await g.goto(cu(W)); await idle(g); x.box = {was, home: await g.locator('.block_web_feed').count()}; } return x;
            });
        },

        // ============================================================ gateway
        async gateway() {
            const C = await world('ga', ONE); await sub(C, 'One', LIVE); o.path = C.path; const at = {atom: `${FEED}/atom`, ATOM: `${FEED}/ATOM`, 'atom.xml': `${FEED}/atom.xml`, json: `${FEED}/json`, none: FEED, NoSuchPlugin: '/gateway/plugin/NoSuchPlugin/atom', home: ''};
            const from = serverLog(app).mark(); await step('headless', async () => { const x = {}; for (const [k, p] of Object.entries(at)) x[k] = await open(cu(C, p), `ga-${k.replace(/\W/g, '-')}`); return x; }); o.log = serverLog(app).since(from, {only: `/${C.path}/`}).map((l) => flat(l, 220)).slice(0, 10);
            for (const [n, start] of [['full Chromium', () => chromium.launch({channel: 'chromium'})], ['Firefox', () => firefox.launch()]]) await step(n, async () => { const b = await start(); const x = {version: b.version()}; try { const p = await (await b.newContext({viewport: {width: 1280, height: 900}})).newPage(); for (const [k, u] of Object.entries(at)) { let st = null; const on = (r) => { if (r.request().isNavigationRequest()) st = r.status(); }; p.on('response', on); let file = null; const dl = (d) => { file = d.suggestedFilename(); }; p.on('download', dl); let err = null; await p.goto(cu(C, u)).catch((e) => { err = flat(e.message, 90); }); await sleep(2000); p.off('response', on); p.off('download', dl); x[k] = {status: st, file, err, tab: await p.title().catch((e) => flat(e.message, 80)), url: rel(p.url()), text: flat(await p.locator('body').innerText({timeout: 5000}).catch((e) => e.message), 300)}; await shot(p, `i0101-ga-${n.split(' ').pop()}-${k.replace(/\W/g, '-')}`).catch(() => {}); } } finally { await b.close(); } return x; });
        },

        // ============================================================ shown
        async shown() {
            const C = await world('sh', ONE); await sub(C, 'One', LIVE); o.path = C.path;
            for (const [n, start] of [['full Chromium', () => chromium.launch({channel: 'chromium'})], ['Firefox', () => firefox.launch()]]) await step(n, async () => { const b = await start(); const x = {version: b.version()}; try { const p = await (await b.newContext({viewport: {width: 1280, height: 900}})).newPage(); for (const f of FEEDS) { await p.goto('about:blank'); const r = await open(cu(C, `${FEED}/${f}`), null, {p}); x[f] = {hops: r.hops, err: r.err, saved: r.saved || null, landed: r.landed, tab: r.tab, text: flat(r.text, 60), root: await p.evaluate(() => `${document.documentElement.nodeName} | ${document.contentType} | ${document.documentElement.textContent.replace(/\s+/g, ' ').trim().slice(0, 120)}`).catch((e) => flat(e.message, 80))}; x[f].shot = await shot(p, `i0101-sh-${n.split(' ').pop()}-${f}`).then(() => 'taken', (e) => flat(e.message, 90)); } } finally { await b.close(); } return x; });
        },

        // ============================================================ closed
        async closed() {
            for (const [key, extra] of [['signin', {restrictSiteAccess: true}], ['notpublic', {context: {enabled: false}}]]) {
                const C = await world(key.slice(0, 2), {...ONE, ...extra}); await sub(C, 'One', LIVE);
                for (const f of FEEDS) await step(`${key} ${f}`, async () => { await g.context().clearCookies(); const x = {path: C.path, first: await open(cu(C, `${FEED}/${f}`), `cl-${key}-${f}-login`)};
                    const user = `${C.path}rd`; await g.locator('input[name="username"]').first().fill(user); const pw = g.locator('input[name="password"]').first(); await pw.evaluate((e) => e.removeAttribute('maxlength')); await pw.fill(`${user}${user}`); const dl = g.waitForEvent('download', {timeout: 6000}).then((d) => d.suggestedFilename()).catch(() => null);
                    await g.locator('form').filter({has: g.locator('input[name="password"]')}).getByRole('button', {name: 'Login', exact: true}).first().click({noWaitAfter: true}); x.saved = f === 'rss' ? await dl : undefined; await sleep(1800); await idle(g).catch(() => {}); x.after = {landed: rel(g.url()), tab: await g.title().catch(() => null), h1: flat(await g.locator('h1').first().innerText({timeout: 800}).catch(() => null), 80), text: flat(await g.locator('body').innerText().catch(() => null), 120)}; await snap(`cl-${key}-${f}-after`, {p: g}); x.feed = await open(cu(C, `${FEED}/atom`), null).then((r) => `${r.hops.join(' > ')} ${flat(r.text, 60)}`); return x; });
            }
        },

        // ============================================================ create
        async create() {
            const c = `${tag('u18i01')}c`; const H = {path: c}; o.path = c; await as({path: app.contextPath}, 'admin');
            const f = () => page.locator('form').filter({has: page.locator('input[name="enabled"]')}).first(); const en = () => f().locator('input[name="enabled"]');
            await step('form', async () => { await page.goto(app.url('/index.php/index/en/admin/contexts')); await wait(500); await page.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click(); await en().waitFor({timeout: T}); await wait(700); await snap('cr-form'); return {words: flat(await en().evaluate((e) => (e.closest('label') || e.parentElement).innerText)), ticked: await en().isChecked()}; });
            await step('made', async () => { const fill = (id, v) => f().locator(`[id^="${id}"]`).first().fill(v); await fill('context-name-control', `I0101 made ${c}`); await fill('context-acronym-control', 'KMD'); await fill('context-urlPath-control', c); await fill('context-contactName-control', 'Cora Create'); await fill('context-contactEmail-control', `${c}@mail.test`); await f().locator('select[id^="context-country-control"]').selectOption('CA'); await f().locator('input[name="supportedLocales"][value="en"]').check(); await f().locator('input[name="primaryLocale"][value="en"]').check(); const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f().getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; await wait(2000); await snap('cr-made'); return {status: r.status(), landed: rel(page.url())}; });
            await step('hostedEdit', async () => { await page.goto('about:blank'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await wait(500); const r = page.locator('tr.gridRow').filter({hasText: `I0101 made ${c}`}).first(); await r.locator('a.show_extras').click(); await sleep(500); await r.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click(); await en().waitFor({timeout: T}); await wait(600); await snap('cr-edit'); return {ticked: await en().isChecked()}; });
            await step('feeds', async () => { const x = {}; for (const k of FEEDS) x[k] = await open(cu(H, `${FEED}/${k}`), `cr-feed-${k}`); await plugins(H); x.plugin = {ticked: await row().locator('input[type=checkbox]').isChecked(), offers: await offers()}; await snap('cr-plugins'); x.signedIn = await open(cu(H, `${FEED}/atom`), 'cr-feed-admin', {p: page}); return x; });
            await step('enabled', async () => { await page.goto('about:blank'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await wait(500); const r = page.locator('tr.gridRow').filter({hasText: `I0101 made ${c}`}).first(); await r.locator('a.show_extras').click(); await sleep(500); await r.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click(); await en().waitFor({timeout: T}); await wait(600); await en().check(); const w = page.waitForResponse((q) => /\/contexts\/\d+/.test(q.url()) && q.request().method() !== 'GET', {timeout: T}); await f().getByRole('button', {name: 'Save', exact: true}).last().click(); const s = (await w).status(); await wait(1000); await snap('cr-enabled'); return {status: s, atom: await open(cu(H, `${FEED}/atom`), 'cr-feed-enabled'), rss2: (await open(cu(H, `${FEED}/rss2`), null)).hops}; });
        },

        // ============================================================ order {OJS}
        async order() {
            const C = await world('or', {...ONE, sections: [{title: 'Articles', abbrev: 'ART', wordCount: 0}, {title: 'Essays', abbrev: 'ESS', wordCount: 0}], plugins: {webfeedplugin: {enabled: true}}}); o.path = C.path;
            for (const k of ['One', 'Two', 'Three']) await sub(C, k, LIVE); for (const k of ['Four', 'Five', 'Six']) await sub(C, k, {...LIVE, section: 'ESS'}); await as(C, 'mg'); await step('choice', () => setWin(C, {items: 'issue'}, 'or-choice'));
            const state = async (n) => ({page: await toc(C, I1, `or-${n}-page`), feeds: await order(C, `or-${n}`), again: [await order(C), await order(C)], seq: seqs(C)}); await step('neverOrdered', () => state('never')); await open(cu(C, `${FEED}/atom`), 'or-atom');
            const tp = () => win().getByRole('tabpanel', {name: 'Table of Contents'}); const r = (k) => tp().locator('tr.gridRow').filter({hasText: new RegExp(`\\b${k}\\b`)}).first();
            const reorder = async (src, dst, n) => { await issueWindow(C, I1); await r('Three').waitFor({timeout: T}); await tp().getByRole('link', {name: 'Order', exact: true}).click(); await wait(700);
                if (src) { const h = r(src).locator('.pkp_helpers_move_handle, .ordering_handle, [class*="move"], [class*="handle"]').first(); const a = await ((await h.count()) ? h : r(src)).boundingBox(); const b = await r(dst).boundingBox(); const x = a.x + Math.min(a.width / 2, 12), y = a.y + a.height / 2, ty = b.y + 4; await page.mouse.move(x, y); await page.mouse.down(); for (let i = 1; i <= 15; i++) { await page.mouse.move(x, y + (ty - y) * (i / 15)); await sleep(40); } await sleep(200); await page.mouse.up(); await sleep(500); await snap(`or-${n}-dragged`); }
                const w = page.waitForResponse((q) => /save-sequence|saveSequence/i.test(q.url()), {timeout: T}).catch(() => null); await tp().getByRole('button', {name: 'Done', exact: true}).or(tp().getByRole('link', {name: 'Done', exact: true})).first().click(); const q = await w; await wait(900); await snap(`or-${n}-tab`); return {done: q && q.status(), tab: (await tp().locator('tr.gridRow:visible').allInnerTexts()).map((v) => flat(v, 30)), ...(await state(n))}; };
            await step('doneOnly', () => reorder(null, null, 'done')); await step('threeFirst', () => reorder('Three', 'One', 'three')); await step('sixFirst', () => reorder('Six', 'Four', 'six'));
            await step('browser', async () => { const x = await open(cu(C, `${FEED}/rss2`), 'or-rss2'); return {text: x.text}; });
        },

        // ============================================================ issue {OJS}
        async issue() {
            const C = await world('is', {issues: [{...I1, published: true, galleys: [{label: 'PDF', file: 'article.pdf'}]}, {...I2, published: true}]}); o.path = C.path; await sub(C, 'InOne', LIVE); await sub(C, 'InTwo', {...LIVE, issue: I2}); await as(C, 'mg'); const gal = sql(app, `select galley_id from issue_galleys where issue_id=${issueId(C, I1)}`);
            const pages = {home: '', archive: '/issue/archive', current: '/issue/current', issue: `/issue/view/${issueId(C, I1)}`, issuePdf: `/issue/view/${issueId(C, I1)}/${gal}`, about: '/about', article: `/article/view/${C.subs.InOne.id}`};
            const walk = async (n) => { const x = {}; for (const [k, p] of Object.entries(pages)) { const r = await open(cu(C, p), ['archive', 'issuePdf', 'issue'].includes(k) ? `is-${n}-${k}` : null); x[k] = `links ${await links()} | ${r.hops.map((h) => h.split(' ')[0]).join('>')} | ${r.tab} | ${r.h1}`; } return x; };
            await step('arrival', () => walk('arrival')); await step('names', async () => { await g.goto(cu(C)); await idle(g); const a = g.locator('#navigationPrimary a[href*="/issue/archive"]').first(); return {menu: flat(await a.innerText({timeout: 3000}).catch(() => a.textContent())), homeLink: (await g.locator('a[href*="/issue/archive"]').evaluateAll((l) => l.map((e) => e.textContent.trim())))}; });
            for (const c of ['issue', 'all', 'homepage']) await step(`choice ${c}`, async () => ({set: (await setWin(C, {page: c}, `is-set-${c}`)).reopened, ...(await walk(c))}));
            await step('currentIssueChoice', async () => ({set: (await setWin(C, {items: 'issue'}, 'is-items')).reopened, feeds: await order(C, 'is-current'), page: await toc(C, null, 'is-current-page')}));
            await step('currentUnpublished', async () => { const x = {notices: await issueAct(C, I2, 'Unpublish Issue', 'is-unpublish')}; const f = await feeds(C, 'is-no-current'); x.feeds = titles(f); x.dates = {atom: f.atom.channel.updated, rss2: f.rss2.channel.pubDate || null}; x.page = await toc(C, null, 'is-no-current-page'); x.back = await toc(C, I1, null); x.issues = sql(app, `select volume, number, published, year from issues where journal_id=${C.id} order by 2`).split('\n'); await open(cu(C, '/issue/archive'), 'is-archive-after'); return x; });
            await step('otherMadeCurrent', async () => ({notices: await issueAct(C, I1, 'Current Issue', 'is-make-current'), feeds: await order(C, 'is-other')}));
        },

        // ============================================================ access {OJS}
        async access() {
            const C = await world('ac', {...ONE, publishingMode: 'subscription'}); o.path = C.path; await as(C, 'mg');
            await step('license', async () => { await page.goto(cu(C, '/management/settings/distribution')); await idle(page); await page.getByRole('tab', {name: 'License', exact: true}).first().click(); await wait(600); const l = page.locator('input[name="licenseUrl"][value*="by/4.0"]').first(); await l.check(); const w = page.waitForResponse((r) => /\/contexts\//.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await page.locator('form').filter({has: l}).first().getByRole('button', {name: 'Save', exact: true}).click(); const s = (await w).status(); await wait(700); await snap('ac-license'); return {status: s}; });
            await sub(C, 'Open', LIVE); await sub(C, 'Closed', LIVE); const lic = async (n) => { const f = await feeds(C, n); return Object.fromEntries(['rss2', 'rss'].map((k) => [k, f[k].items.map((i) => `${i.title}: ${i.license} | ${i.rights}`)])); }; await step('before', () => lic('ac-before'));
            const tick = async (n) => { await issueWindow(C, I1); const b = win().locator('tr.gridRow').filter({hasText: /\bOpen\b/}).first().locator('input[type=checkbox]').first(); await loc(page, 'Issue > Table of Contents: an article\'s "Open Access" box', b); const x = {heads: (await win().locator('th').allInnerTexts()).map((t) => flat(t, 40)), was: await b.isChecked()}; await snap(`${n}-opens`); const w = page.waitForResponse((r) => /set-access-status/i.test(r.url()), {timeout: T}).catch(() => null); await b.click(); const r = await w; x.status = r && r.status(); await wait(800); await snap(n); await issueWindow(C, I1); x.now = await win().locator('tr.gridRow').filter({hasText: /\bOpen\b/}).first().locator('input[type=checkbox]').first().isChecked(); x.feeds = await lic(n); return x; };
            await step('ticked', () => tick('ac-ticked')); await step('unticked', () => tick('ac-unticked'));
        },

        // ============================================================ draft {OJS}
        async draft() {
            const C = await world('dr', {issues: [{...I1, published: true}, {...I2, published: true}], plugins: {webfeedplugin: {enabled: true}}}); o.path = C.path; await sub(C, 'InBack', LIVE); await sub(C, 'InCurrent', {...LIVE, issue: I2}); await sub(C, 'Mover', {...LIVE, issue: I2}); await as(C, 'mg'); await step('choice', () => setWin(C, {items: 'issue'}, 'dr-choice'));
            const pubs = () => sql(app, `select p.submission_id, p.publication_id, p.status, i.number, p.publication_id=s.current_publication_id from publications p join submissions s using (submission_id) left join issues i on i.issue_id=p.issue_id where s.context_id=${C.id} order by 1,2`).split('\n');
            const state = async (n) => { const x = {feeds: await order(C, `dr-${n}`), current: await toc(C, I2, `dr-${n}-current`), back: await toc(C, I1, `dr-${n}-back`)}; await g.goto(cu(C)); await idle(g); await snap(`dr-${n}-home`, {p: g}); x.home = (await g.locator('.current_issue .title a, .obj_issue_toc .title a').allInnerTexts()).map((t) => flat(t, 60)); x.row = await issueWindow(C, I2); x.tab = (await win().locator('tr.gridRow:visible').allInnerTexts()).map((t) => flat(t, 60)); await snap(`dr-${n}-tab`); x.pubs = pubs(); return x; };
            await step('start', () => state('start')); let v;
            await step('newVersion', async () => { v = await newVersion(C, 'InBack', 'dr-version'); await wf(C, 'InBack', 'titleAbstract', v); return {v, save: await title('InBack retitled draft'), feeds: await order(C), current: await toc(C, I2, null)}; });
            await step('draftGivenCurrent', async () => { await wf(C, 'InBack', 'issue', v); await snap('dr-settings-opens'); const d = page.locator('[role="dialog"]:visible').first(); const x = {radios: await d.locator('input[name="assignment"]').evaluateAll((l) => l.map((e) => `${e.checked ? '(x)' : '( )'} ${(e.closest('label') || e.parentElement).innerText.trim()}`))}; const r = d.getByRole('radio', {name: 'Assign To Current/Back Issue', exact: true}); if (await r.count()) await r.check(); await sleep(500); const s = d.locator('select[name="issueId"]').first(); x.was = await s.evaluate((e) => e.selectedOptions[0]?.innerText.trim()); await s.selectOption(await s.locator('option').evaluateAll((l, t) => (l.find((e) => e.textContent.includes(t)) || {}).value, label(I2))); x.save = await savePub(); await snap('dr-settings-saved'); x.status = flat(await d.innerText(), 300); return x; });
            await step('afterDraft', () => state('draft')); await step('link', async () => { const r = await open(cu(C, `/article/view/${C.subs.InBack.id}`), 'dr-article'); return {h1: r.h1, crumbs: flat(await g.locator('.cmp_breadcrumbs').innerText().catch(() => null)), issue: flat(await g.locator('.item.issue').innerText().catch(() => null))}; });
            await step('moverPublishedInBack', async () => { const m = await newVersion(C, 'Mover', 'dr-mover'); await wf(C, 'Mover', 'titleAbstract', m); const s = await title('Mover second version'); return {s, publish: await publish(C, 'Mover', 'dr-mover', {pub: m, issue: I1}), ...(await state('mover'))}; });
        },
    };
    try { if (!parts[PART]) throw new Error(`no part ${PART}`); await parts[PART](); } catch (e) { o.FAILED = flat(e.stack, 900); console.log(`[${app.name} ${PART} FAILED]`, o.FAILED); await snap('zz-failed'); } finally { o.crashes = [...new Set(crashes)]; o.seconds = Math.round((Date.now() - T0) / 1000); record('i0101-facts', o); log('crashes', o.crashes); await signOut(page).catch(() => {}); await M.close(); await V.close(); }
}

forEachApp(async (app) => { if (ONLY[PART] && !ONLY[PART].includes(app.name)) return; appName = app.name; await take(); try { await drive(app); } finally { await give(); } });
