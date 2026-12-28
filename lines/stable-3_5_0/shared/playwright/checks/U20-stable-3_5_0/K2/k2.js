// U20 on stable-3_5_0, claim check chunk K2: the sitemap and the site's index.
// Spec: lines/stable-3_5_0/docs/specs/U20-search-engine-metadata-and-analytics.md, Actors row "Read the sitemap", Fields
// "What the sitemap lists", Rules 1 to 6, Settings 7 and 9 to 13, register A4, A5 (and the retired OJS2), notes td2 to td4, td8, td9.
//
// PART= one or more of (comma separated; default all, this order). Every part seeds its own scratch journal, press or server
// (tag u20k2<run>…), so any part runs alone and again:
//   list      everything at once: announcements (one expired), About, two "Custom Page" items, published, scheduled, submitted and
//             draft items: every entry in order, opened signed out; the same list per permission level; {OJS} td2; an item
//             unpublished and published again on screen; what each item's page names in "citation_pdf_url"
//   roster    the seeded context's sitemap as every roster account reads it (read-only)
//   versions  "Create New Version" on an item, its "URL Path" and {OJS} its issue changed on the draft, published, the first
//             version unpublished (Rules 2a, 2c, 2d; td3)
//   settings  Rule 3 and Settings 9 to 13, each saved on screen: announcements, registration (left unsaved once), About,
//             Contact, a "Custom Page" item in no menu, then in one, {OJS OMP} a static page (td8), {OJS} "Publishing Mode" (td4)
//   closed    Rule 6 and Settings 7: a context that requires sign-in and one not enabled, read by every level of its own
//             people and by the Site Administrator; the site's index beside them
//   index     Rule 5: "Hosted Journals" › "Edit" with the box unticked; a context made on "Create Journal" ("Create Press", "Create Server")
//   lang      Rule 4 on a two-language context: the three addresses, the PDF entries followed in English and in French
//   link      Rule 1: which screens link to the sitemap
//   files     {OMP} chapters, formats, files, terms, a chapter with a DOI, a file's "Publisher ID" (Rule 4)
//   series    {OMP} td9: a series with a book, an empty one, "New Releases", a category
//   issues    {OJS} an issue's "URL Path", the current issue unpublished, no published issue
//   a4        the listing pages no sitemap lists, opened (register A4; read-only on the seeded context)
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U20-stable-3_5_0 PROBE_AGENT=ccK2 bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <ojs|omp|ops> lines/stable-3_5_0/shared/playwright/checks/U20-stable-3_5_0/K2/k2.js
//   each app twice, PROBE_RUN s1 then s2. It loads ../../U09-stable-3_5_0/K1/lib.js (the Navigation and Static Pages windows), the version's
//   pages/NavigationChromePages.js (the menu window's drag) and, for
//   the file's "Publisher ID", main's shared/playwright/checks/issues/issue-and-press-file-publisher-id-never-kept/lib.js. No other
//   script is needed. No assertions: the script records, the reader judges (k2-facts-<run>-<app>.json, one snapshot per screen).
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql} = require('../../../probe');
const L9 = require('../../U09-stable-3_5_0/K1/lib.js');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['list', 'roster', 'versions', 'settings', 'closed', 'index', 'lang', 'link', 'files', 'series', 'issues', 'a4'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const ROOT = path.resolve(__dirname, '../../../../../../..');
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php\//, '');

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const UNPUBLISH = isOPS ? 'Unpost' : 'Unpublish';
    const ENTRY = isOJS ? 'Issue' : isOMP ? 'Catalog Entry' : 'Preprint entry';
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf'; const HTML = isOPS ? 'preprint.html' : 'article.html';
    const ISSUE1 = {volume: 1, number: 1, year: 2024}; const ISSUE2 = {volume: 1, number: 2, year: 2025}; const FUTURE = {volume: 9, number: 1, year: 2031};
    const issueLabel = (i) => `Vol. ${i.volume} No. ${i.number} (${i.year})`;
    const parts = {};
    const fact = (k, v) => { record('k2-facts', {[k]: v}, {merge: true}); console.log(`[k2 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 600)); };
    const {page, close} = await launch(app); const guest = await launch(app); const g = guest.page;
    const asked = []; page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const bad = []; for (const [w, p] of [['signed in', page], ['visitor', g]]) p.on('response', (r) => { if (r.status() >= 400) bad.push(`${w}: ${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 160)}`); });
    let n = 0;
    const snap = async (name, p = page, extra = {}) => { const s = await screen(p).catch((e) => ({error: flat(e.message)})); const f = `k2-${name}`; record(f, {...s, ...extra}); await shot(p, f).catch(() => {}); n++; return s; };
    const wait = async (ms = 700, p = page) => { await idle(p); await sleep(ms); await idle(p); };
    async function part(name, fn, when = true) {
        if (!PARTS.includes(name) || !when) return;
        const t0 = Date.now(); const o = {}; const b0 = bad.length; const a0 = asked.length;
        try { await fn(o); parts[name] = {ok: true}; } catch (e) { parts[name] = {ok: false, error: flat(e.stack, 900)}; console.log(`[${name} FAILED]`, parts[name].error); await snap(`zz-failed-${name}`); }
        parts[name].s = Math.round((Date.now() - t0) / 1000); o.bad = [...new Set(bad.slice(b0))]; o.asked = asked.slice(a0);
        fact(name, o); record('k2-summary', parts, {merge: true});
    }
    /** One step of a part: a failure is recorded and the part goes on. */
    async function step(o, k, fn) { try { o[k] = await fn(); } catch (e) { o[k] = {FAILED: flat(e.message, 500)}; await snap(`zz-step-${k}`); console.log(`[step ${k} FAILED]`, flat(e.message, 200)); } return o[k]; }

    // ------------------------------------------------------------------ seeding
    async function world(key, extra = {}, users = []) {
        const p = tag(`u20k2${RUN}${key}`); const {context = {}, ...rest} = extra;
        const people = [['mg', 'manager'], ['au', 'author'], ['rd', 'reader'], ...users];
        const r = await app.api.createContext({tag: p, context: {name: `K2 ${key} ${p}`, acronym: 'KKT', country: 'CA', ...context}, users: people.map(([k, role]) => ({username: `${p}${k}`, roles: [role], givenName: k.toUpperCase(), familyName: 'Person'})),
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}), supportName: 'Sue Support', supportEmail: `${p}sup@mail.test`, ...rest});
        note(`K2 [${app.name}] ${RUN} ${key}: scratch context ${p}`);
        return {path: p, id: r.contextId, subs: {}, issues: r.issues || [], pages: r.navigationMenuItems || [], announcements: r.announcements || []};
    }
    const LEVELS = [['ed', 'sectionEditor'], ...(isOPS ? [['eb', 'editorialBoardMember']] : [['ce', 'copyeditor'], ['rv', 'externalReviewer']])];
    const READY = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    async function sub(C, key, spec = {}) {
        const i = Object.keys(C.subs).length;
        const r = await app.api.createSubmission({tag: `${C.path}s${i}`, context: C.path, submitter: `${C.path}au`, title: `${key} ${C.path}`, ...spec});
        C.subs[key] = {id: r.submissionId, pub: r.publicationId, galleys: r.galleys, formats: r.publicationFormats, chapters: r.chapters}; await sleep(1100);
        return C.subs[key];
    }
    const live = (issue = ISSUE1) => ({...READY, published: true, ...(isOJS ? {issue} : {})});
    const files = (list) => (isOMP ? {publicationFormats: list.map(([name, file, x = {}]) => ({name, file, ...x}))} : {galleys: list.map(([label, file, x = {}]) => (file ? {label, file, ...x} : {label, ...x}))});
    const cu = (C, p = '', l = '') => app.url(`/index.php/${C.path || C}${l ? `/${l}` : ''}${p}`);
    const itemPath = (C, id) => `${isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/'}${id}`;
    /** The numbers of a context's items, so that a list of addresses reads by name. */
    const names = (C) => Object.fromEntries(Object.entries(C.subs).map(([k, v]) => [k, {id: v.id, galleys: (v.galleys || []).map((x) => `${x.id} ${x.label}`), formats: (v.formats || []).map((x) => `${x.id} ${x.name} file ${x.submissionFileId}`), chapters: (v.chapters || []).map((x) => `${x.id} ${x.title}`)}]));

    // ------------------------------------------------------------------ the sitemap
    /** A sitemap opened in a browser window: every hop, the headers, the entries without the context's address, what the window shows. */
    async function sitemap(C, name, {p = g, l = '', index = false} = {}) {
        const url = index ? app.url(`/index.php/index${l ? `/${l}` : ''}/sitemap`) : cu(C, '/sitemap', l); const hops = [];
        const on = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === p.mainFrame()) hops.push(`${r.status()} ${rel(r.url())}`); } catch (e) { /* gone */ } };
        p.on('response', on); let r = null; let err = null; try { r = await p.goto(url); } catch (e) { err = flat(e.message, 200); } p.off('response', on);
        const o = {hops, err, landed: rel(p.url())}; if (!r) return o;
        const h = r.headers(); o.status = r.status(); o.type = h['content-type']; o.disposition = h['content-disposition']; const body = await r.text().catch(() => '');
        const blocks = [...body.matchAll(/<(url|sitemap)>([\s\S]*?)<\/\1>/g)].map((m) => m[2]);
        if (/^\s*<\?xml/.test(body)) { o.root = (body.match(/<(urlset|sitemapindex)\b/) || [])[1]; o.inside = [...new Set(blocks.flatMap((b) => [...b.matchAll(/<([a-zA-Z:]+)[\s>]/g)].map((m) => m[1])))];
            const base = index ? '' : C.path || C; o.entries = blocks.map((b) => { const u = rel(((b.match(/<loc>([\s\S]*?)<\/loc>/) || [])[1] || '').replace(/&amp;/g, '&')); return base && (u === base || u.startsWith(`${base}/`)) ? u.slice(base.length) || '(home)' : u; }); }
        o.shown = flat(await p.evaluate(() => (document.body ? document.body.innerText : document.documentElement.textContent)).catch(() => ''), 220);
        if (name) await snap(name, p, {sitemap: o}); return o;
    }
    /** Only the entries that are not the fixed ones, or the whole answer when it was no list. */
    const FIXED = ['(home)', '/user/register', '/login', '/about/submissions', '/about/editorialMasthead', '/about/contact', '/search', '/catalog', '/catalog/newReleases'];
    const own = (s) => (s.entries ? s.entries.filter((e) => !FIXED.includes(e)) : {hops: s.hops, landed: s.landed, status: s.status, shown: s.shown});
    const list = async (C, name, x) => own(await sitemap(C, name, x));
    const diff = (a, b) => ({gone: a.filter((x) => !b.includes(x)), added: b.filter((x) => !a.includes(x)), n: b.length});
    const all = async (C, name, x) => (await sitemap(C, name, x)).entries || [];
    /** Every entry opened: answers, where it lands, a download's name, the heading and the browser tab's title. */
    async function follow(C, entries, name, {p = g} = {}) {
        const out = [];
        for (const e of entries) {
            const hops = []; const dl = []; const onR = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === p.mainFrame()) hops.push(`${r.status()} ${(r.headers()['content-type'] || '').split(';')[0]} ${rel(r.url())}`); } catch (x) { /* gone */ } }; const onD = (d) => { dl.push(d.suggestedFilename()); d.cancel().catch(() => {}); };
            p.on('response', onR); p.on('download', onD); await p.goto('about:blank').catch(() => {}); hops.length = 0; const url = e.startsWith('http') ? e : e === '(home)' ? cu(C) : e.startsWith('/') ? cu(C, e) : app.url(`/index.php/${e}`);
            await p.goto(url).catch(() => {}); await idle(p).catch(() => {}); await sleep(250); p.off('response', onR); p.off('download', onD);
            out.push({e, hops, landed: rel(p.url()), download: dl[0], title: dl.length ? undefined : flat(await p.title().catch(() => null), 100), h1: dl.length ? undefined : flat(await p.locator('h1').first().innerText({timeout: 800}).catch(() => null), 100)});
        }
        record(`k2-${name}`, {entries: out}); return out.map((x) => `${x.e} => ${x.hops.join(' > ')}${x.download ? ` [saved ${x.download}]` : ` | ${x.title} | ${x.h1}`}`);
    }
    /** A page's source: the addresses "citation_pdf_url" names, and the item's own links in the page. */
    async function tagsOf(C, p2) {
        await g.goto(cu(C, p2)); await idle(g); const href = (u) => rel(u).replace(new RegExp(`^${C.path}`), '');
        return {pdf: (await g.locator('meta[name="citation_pdf_url"]').evaluateAll((l) => l.map((e) => e.content))).map(href),
            links: [...new Set((await g.locator('a[href*="/view/"], a[href*="/download/"], a[href*="/chapter/"]').evaluateAll((l) => l.map((e) => e.href))).map(href))].filter((u) => !/\/issue\//.test(u))};
    }

    // ------------------------------------------------------------------ signing in, the settings forms
    const as = async (C, who, p = page) => { await signIn(p, `${C.path}${who}`, {contextPath: C.path}); await idle(p); };
    const out = async (p = g) => { await p.context().clearCookies(); };
    async function settings(C, slug, tabs) {
        await page.goto('about:blank'); await page.goto(cu(C, `/management/settings/${slug}`)); await wait(400);
        for (const t of tabs) { await page.locator(`[id="${t}-button"]`).first().click({timeout: T}); await wait(500); }
    }
    async function access(C) { await page.goto('about:blank'); await page.goto(cu(C, '/management/settings/access')); await wait(400); await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click(); await wait(500); }
    const labels = (l) => l.evaluateAll((els) => els.map((e) => `${e.checked ? '(x)' : '( )'} ${(e.closest('label') || e.parentElement).innerText.replace(/\s+/g, ' ').trim()}`));
    async function save(field, name) {
        const form = page.locator('form').filter({has: field}).first(); const answers = []; const on = (r) => { if (/\/api\/v1\/contexts/.test(r.url()) && r.request().method() !== 'GET') answers.push(`${r.status()} ${r.request().headers()['x-http-method-override'] || r.request().method()}`); };
        page.on('response', on); const o = {offered: await form.getByRole('button', {name: 'Save', exact: true}).isEnabled()}; await form.getByRole('button', {name: 'Save', exact: true}).click({timeout: 8000}).catch((e) => { o.press = flat(e.message, 100); });
        const seen = new Set(); for (let i = 0; i < 12; i++) { for (const x of await form.locator('[role="status"]').allInnerTexts().catch(() => [])) if (x.trim()) seen.add(flat(x)); if (seen.has('Saved')) break; await sleep(300); }
        await wait(300); page.off('response', on); Object.assign(o, {answers, status: [...seen], errors: (await form.locator('.pkpFieldError').allInnerTexts().catch(() => [])).map((x) => flat(x))}); const s = await snap(name); o.notices = s.notices; return o;
    }
    async function typeRich(id, text) {
        await page.waitForFunction((i) => !!window.tinymce?.get(i)?.initialized, id, {timeout: T}); await sleep(500); const b = page.frameLocator(`[id="${id}_ifr"]`).locator('body');
        await b.click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.press('Backspace'); if (text) await page.keyboard.type(text); await sleep(300); return page.evaluate((i) => window.tinymce.get(i).getContent(), id);
    }

    // ------------------------------------------------------------------ the workflow window
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (x) => panel().locator(`[data-cy="workflow-${x}"]`);
    const buttons = async (l) => ((await l.count()) ? (await l.first().getByRole('button').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean) : []);
    async function openWf(C, key) {
        await page.goto('about:blank'); await page.goto(cu(C, `/dashboard/editorial?workflowSubmissionId=${C.subs[key].id}`)); await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: T}).catch(() => {}); await wait(500);
    }
    async function entry(name) { await panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}).last().click({timeout: T}); await wait(900); }
    const at = async (C, key, name = 'Title & Abstract') => { await openWf(C, key); await entry(name); };
    const right = (name) => region('controls-right').getByRole('button', {name, exact: true});
    const left = async () => flat(await region('controls-left').innerText().catch(() => null), 160);
    const dialogButton = (name) => page.locator('[data-cy="dialog"]').last().getByRole('button', {name, exact: true});
    const choose = async (k) => { await region('controls-left').locator('button[aria-haspopup="menu"]').last().click(); await sleep(400); const items = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 80)); await page.getByRole('menuitem').nth(k - 1).click(); await wait(1200); return items; };
    async function publish(C, key, name, {issue = ISSUE1} = {}) {
        await at(C, key); const o = {offered: await buttons(region('controls-right'))}; const b = ['Publish', 'Post', 'Schedule For Publication'].find((x) => o.offered.includes(x)); o.pressed = b; await right(b).click(); await wait(1500);
        const sel = page.locator('select[name="issueId"]').last();
        if (isOJS && await sel.isVisible().catch(() => false)) { const v = await sel.locator('option').evaluateAll((os, x) => (os.find((z) => z.textContent.trim() === x) || {}).value, issueLabel(issue)); await sel.selectOption(v); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500); }
        const win = page.locator('.pkpWorkflow__publishModal').last(); await win.waitFor({timeout: T}); o.window = flat(await win.innerText(), 260);
        const w = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null); await win.locator('.pkpFormPage__footer button').last().click(); const r = await w; o.status = r && r.status(); await wait(1500); await snap(`${name}-published`); o.left = await left(); return o;
    }
    async function unpublish(C, key, name, version = null) {
        await at(C, key); const o = {}; if (version) o.versions = await choose(version); await right(UNPUBLISH).click(); await dialogButton(UNPUBLISH).waitFor({timeout: T});
        const w = page.waitForResponse((r) => /\/unpublish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null); await dialogButton(UNPUBLISH).click(); const r = await w; await wait(1500); await snap(`${name}-unpublished`); return {...o, status: r && r.status(), left: await left()};
    }
    async function newVersion(C, key, name) { await at(C, key); await right('Create New Version').click(); await dialogButton('Yes').waitFor({timeout: T}); await dialogButton('Yes').click(); await wait(2500); await at(C, key); await snap(`${name}-version`); return left(); }
    /** "URL Path" on the entry page of the version shown, saved. */
    async function urlPath(C, key, value, name) {
        await at(C, key, ENTRY); const f = region('primary-items').locator('input[name="urlPath"]').first(); await f.waitFor({timeout: T}); const was = await f.inputValue(); await f.fill(value); await f.blur();
        const w = page.waitForResponse((r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await region('primary-items').locator('.pkpFormPage__footer button').last().click(); const r = await w; await wait(1200); await snap(`${name}-urlpath`); return {was, value, status: r && r.status()};
    }
    async function changeIssue(C, key, issue, name) {
        await at(C, key, 'Issue'); const b = region('primary-items').getByRole('button', {name: /^(Assign to Issue|Change Issue)$/}).first(); const o = {pressed: flat(await b.innerText())}; await b.click(); await wait(1500);
        const s = page.locator('select[name="issueId"]').last(); const v = await s.locator('option').evaluateAll((os, x) => (os.find((z) => z.textContent.trim() === x) || {}).value, issueLabel(issue)); await s.selectOption(v); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click(); await wait(2000); await snap(`${name}-issue`);
        o.stored = String(sql(app, `select publication_id, issue_id, status from publications where submission_id=${C.subs[key].id} order by 1`)).split('\n'); return o;
    }
    // ------------------------------------------------------------------ {OJS} the Issues page
    async function issueRow(C, tabName, issue, action) {
        await page.goto('about:blank'); await page.goto(cu(C, '/manageIssues')); await page.getByRole('tab', {name: tabName, exact: true}).click(); await wait(600);
        const row = page.getByRole('tabpanel', {name: tabName}).locator('tr.gridRow').filter({hasText: issueLabel(issue)}).first(); await row.waitFor({timeout: T}); await row.locator('a.show_extras').click(); await sleep(400);
        await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: action, exact: true}).click(); await wait(900);
    }
    async function issueAct(C, tabName, issue, action, name) {
        await issueRow(C, tabName, issue, action); const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last(); await ok.waitFor({timeout: T}); const m = page.locator('input[name="sendIssueNotification"]'); if (await m.count()) await m.uncheck();
        await ok.click(); await wait(1800); const s = await snap(name); return s.notices;
    }

    try {
        // ============================================================ list
        await part('list', async (o) => {
            const other = await world('o', isOJS ? {issues: [{...ISSUE1, published: true}]} : {}); await sub(other, 'Elsewhere', live());
            const C = await world('l', {enableAnnouncements: true, about: 'About words.', announcements: [{title: 'Current news', descriptionShort: 'Now.', description: 'Now.'}, {title: 'Expired news', descriptionShort: 'Then.', description: 'Then.', dateExpire: '2020-01-31'}],
                navigationMenuItems: [{title: 'Reader notes', path: 'reader-notes', content: 'Notes.'}, {title: 'Hidden page', path: 'hidden-page', content: 'Hidden.'}], ...(isOJS ? {issues: [{...ISSUE1, published: true}, {...ISSUE2, published: true}, FUTURE]} : {})}, LEVELS);
            await sub(C, 'First', {...live(), ...files([['PDF', PDF], ['HTML', HTML]])}); await sub(C, 'Second', {...live(), urlPath: 'sea-study', ...files([['PDF', PDF, isOPS || isOJS ? {urlPath: 'pdf-file'} : {}], ...(isOMP ? [] : [['Elsewhere', null, {urlRemote: 'https://example.org/remote'}]])])});
            await sub(C, 'Third', {...live(ISSUE2), ...files([['PDF', PDF]])}); await sub(C, 'Fourth', live(ISSUE2));
            await sub(C, 'Scheduled', {...READY, published: true, ...(isOJS ? {issue: FUTURE} : {datePublished: '2031-05-04'}), ...files([['PDF', PDF]])}); await sub(C, 'Submitted'); await sub(C, 'Draft', {submitted: false});
            o.names = names(C); o.issues = C.issues.map((i) => `${i.id} ${issueLabel(i)} ${i.published}`); o.otherId = other.subs.Elsewhere.id;
            const s = await sitemap(C, 'li-visitor'); o.first = s; o.followed = await follow(C, s.entries, 'li-followed');
            o.tags = {}; for (const k of ['First', 'Second']) o.tags[k] = await tagsOf(C, itemPath(C, k === 'Second' ? 'sea-study' : C.subs[k].id));
            o.pdfTagsListed = Object.values(o.tags).flatMap((t) => t.pdf).map((u) => `${u} ${s.entries.includes(u)}`);
            if (isOJS) { o.issuePages = {}; for (const i of C.issues.filter((x) => x.published)) { await g.goto(cu(C, `/issue/view/${i.id}`)); await idle(g); o.issuePages[i.id] = await g.locator('.obj_issue_toc .title a').evaluateAll((l) => l.map((e) => e.getAttribute('href').replace(/^.*\/article\/view\//, ''))); } }
            o.levels = {}; for (const who of ['mg', 'au', 'rd', ...LEVELS.map((x) => x[0])]) { await as(C, who); const r = await sitemap(C, `li-as-${who}`, {p: page}); o.levels[who] = r.entries ? `${r.entries.length} same ${JSON.stringify(r.entries) === JSON.stringify(s.entries)}` : r; }
            await signIn(page, 'admin'); { const r = await sitemap(C, 'li-as-admin', {p: page}); o.levels.admin = r.entries ? `${r.entries.length} same ${JSON.stringify(r.entries) === JSON.stringify(s.entries)}` : r; }
            await as(C, 'mg'); await step(o, 'unpublish', () => unpublish(C, 'First', 'li')); const u = await all(C, 'li-after-unpublish'); o.afterUnpublish = diff(s.entries, u);
            await step(o, 'publishAgain', () => publish(C, 'First', 'li-again')); const v = await all(C, 'li-after-publish'); o.afterPublish = {...diff(u, v), sameAsFirst: JSON.stringify(v) === JSON.stringify(s.entries)};
            await step(o, 'publishSubmitted', async () => { if (!isOPS) return 'not driven: it needs decisions first'; const x = await publish(C, 'Submitted', 'li-new'); return {x, ...diff(v, await all(C, 'li-after-new'))}; });
        });

        // ============================================================ roster
        await part('roster', async (o) => {
            const C = {path: app.contextPath}; await out(); const s = await sitemap(C, 'ro-visitor'); o.visitor = s; o.same = {};
            const who = isOPS ? ['manager.maya', 'sectioneditor.ana', 'author.alex', 'assistant.rita', 'reader.rosa'] : ['manager.maya', 'editor.diana', 'sectioneditor.ana', 'copyeditor.carla', 'reviewer.julia', 'author.alex', 'assistant.rita', 'reader.rosa'];
            for (const w of [...who, 'admin']) { await signIn(page, w); await idle(page); const r = await sitemap(C, `ro-${w}`, {p: page}); o.same[w] = r.entries ? `${r.entries.length} same ${JSON.stringify(r.entries) === JSON.stringify(s.entries)}` : r; }
        });

        // ============================================================ versions
        await part('versions', async (o) => {
            const C = await world('v', isOJS ? {issues: [{...ISSUE1, published: true}, {...ISSUE2, published: true}]} : {});
            await sub(C, 'Moved', {...live(), ...files([['PDF', PDF]]), ...(isOMP ? {chapters: [{title: 'Tides', page: true}, {title: 'Calm'}]} : {})}); await sub(C, 'Stays', {...live(), urlPath: 'first-path', ...files([['PDF', PDF], ['HTML', HTML]])});
            o.names = names(C); o.issues = C.issues.map((i) => `${i.id} ${issueLabel(i)}`); const a = await all(C, 've-0'); o.before = a; await as(C, 'mg');
            const later = async (k) => { const e = await all(C, `ve-${k}`); o[k] = {entries: own({entries: e}), ...diff(a, e)}; };
            await step(o, 'movedVersion', () => newVersion(C, 'Moved', 've-moved')); await later('1-draft-made');
            if (isOJS) { await step(o, 'movedIssue', () => changeIssue(C, 'Moved', ISSUE2, 've-moved')); await later('2-draft-in-issue-2'); }
            await step(o, 'movedPublish', () => publish(C, 'Moved', 've-moved', {issue: ISSUE2})); await later('3-version-2-published');
            const now = await all(C, null); o.movedFollowed = await follow(C, [...new Set(now)].filter((e) => new RegExp(`/${C.subs.Moved.id}(/|$)`).test(e) && !/issue/.test(e)), 've-moved-followed'); o.movedLinks = await tagsOf(C, itemPath(C, C.subs.Moved.id));
            await step(o, 'movedUnpublish1', () => unpublish(C, 'Moved', 've-moved-1', 1)); await later('4-version-1-unpublished');
            await step(o, 'staysVersion', () => newVersion(C, 'Stays', 've-stays')); await step(o, 'staysPath', () => urlPath(C, 'Stays', 'second-path', 've-stays')); await later('5-draft-second-path');
            await step(o, 'staysPublish', () => publish(C, 'Stays', 've-stays')); await later('6-second-path-published');
            const e = await all(C, null); o.staysFollowed = await follow(C, [...new Set(e)].filter((x) => /-path/.test(x)), 've-stays-followed'); o.stored = String(sql(app, `select submission_id, publication_id, status, url_path from publications where submission_id in (${C.subs.Moved.id}, ${C.subs.Stays.id}) order by 1, 2`)).split('\n');
        });

        // ============================================================ settings
        await part('settings', async (o) => {
            const C = await world('s', {...(isOPS ? {} : {plugins: {staticpagesplugin: {enabled: true}}}), announcements: [{title: 'Current news', descriptionShort: 'Now.', description: 'Now.'}, {title: 'Expired news', descriptionShort: 'Then.', description: 'Then.', dateExpire: '2020-01-31'}], ...(isOJS ? {issues: [{...ISSUE1, published: true}]} : {})});
            await sub(C, 'Item', {...live(), ...files([['PDF', PDF], ['HTML', HTML]])}); const a = await all(C, 'se-0'); o.start = a; let prev = a;
            const now = async (name) => { const e = await all(C, name); const d = diff(prev, e); prev = e; return d; }; await as(C, 'mg');
            const box = page.locator('input[name="enableAnnouncements"]').first();
            const news = async (v, k) => { await settings(C, 'website', ['setup', 'announcements']); const x = {before: await labels(box)}; await box.setChecked(v); x.save = await save(box, `se-ann-${k}`); x.sitemap = await now(`se-ann-${k}-sitemap`); return x; };
            await step(o, 'announcementsOn', () => news(true, 'on')); o.announcementsFollowed = await follow(C, (o.announcementsOn.sitemap || {added: []}).added, 'se-ann-followed'); await g.goto(cu(C, '/announcement')); await idle(g); o.announcementsList = flat((await snap('se-ann-list', g)).text.main, 300);
            await step(o, 'announcementsOff', () => news(false, 'off'));
            const reg = page.locator('input[name="disableUserReg"]');
            const register = async (i, k) => { await access(C); const x = {before: await labels(reg)}; await reg.nth(i).check(); x.save = await save(reg.first(), `se-reg-${k}`); x.sitemap = await now(`se-reg-${k}-sitemap`); return x; };
            await step(o, 'registrationClosed', () => register(1, 'closed')); await step(o, 'registrationOpen', () => register(0, 'open'));
            await step(o, 'registrationLeftUnsaved', async () => { await access(C); await reg.nth(1).check(); const n0 = asked.length; const tabs = (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x)); await page.getByRole('tab').first().click(); await wait(600); await snap('se-reg-other-tab'); await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click(); await wait(500); const back = await labels(reg); await page.goto(cu(C, '/management/settings/website')); await wait(300); await access(C); return {tabs, back, asked: asked.slice(n0), again: await labels(reg), sitemap: await now('se-reg-unsaved-sitemap')}; });
            const ABOUT = 'masthead-about-control-en'; const about = async (text, k) => { await settings(C, 'context', ['masthead']); const id = await page.locator('textarea[id^="masthead-about-control"]').first().getAttribute('id').catch(() => ABOUT); const x = {was: await page.evaluate((i) => window.tinymce?.get(i)?.getContent(), id)}; x.typed = await typeRich(id, text); x.save = await save(page.locator(`[id="${id}"]`), `se-about-${k}`); x.sitemap = await now(`se-about-${k}-sitemap`); return x; };
            await step(o, 'aboutSet', () => about('About words.', 'set')); await step(o, 'aboutEmptied', () => about('', 'emptied')); await step(o, 'aboutSpace', () => about(' ', 'space'));
            await g.goto(cu(C, '/about')); await idle(g); o.aboutPage = {url: rel(g.url()), text: flat((await snap('se-about-page', g)).text.main, 200)};
            const contactName = page.locator('[id^="contact-contactName-control"]').first(); const mailing = page.locator('[id^="contact-mailingAddress-control"]').first();
            await step(o, 'contactEmptied', async () => { await settings(C, 'context', ['contact']); const x = {was: [await contactName.inputValue(), await mailing.inputValue()]}; await contactName.fill(''); x.save = await save(contactName, 'se-contact-empty'); x.sitemap = await now('se-contact-empty-sitemap'); return x; });
            await step(o, 'contactAddress', async () => { await settings(C, 'context', ['contact']); await mailing.fill('1 Sea Road'); const x = {save: await save(mailing, 'se-contact-address'), sitemap: await now('se-contact-address-sitemap')}; await settings(C, 'context', ['contact']); await mailing.fill(''); x.saveEmpty = await save(mailing, 'se-contact-address-empty'); x.sitemapEmpty = await now('se-contact-address-empty-sitemap'); return x; });
            await step(o, 'customPage', async () => { const x = {save: await L9.addItem(page, app, C.path, {title: 'Typed page', path: 'typed-page', text: 'Typed words.'})}; await snap('se-custom'); x.sitemap = await now('se-custom-sitemap'); x.followed = await follow(C, x.sitemap.added, 'se-custom-followed'); return x; });
            await step(o, 'customPageInMenu', async () => { const {NavigationTab} = require(path.join(ROOT, 'lines/stable-3_5_0/shared/playwright/pages/NavigationChromePages.js')); const tab = new NavigationTab(page, C.path); await tab.goto(); const w = await tab.editMenu('Primary Navigation Menu'); await w.drag('unassigned', 'Typed page', {before: 'About'}); await w.save(); await g.goto(cu(C)); await idle(g); await snap('se-custom-menu', g); return {menuLink: await g.locator('nav a, .pkp_navigation_primary a').filter({hasText: 'Typed page'}).count(), sitemap: await now('se-custom-menu-sitemap')}; });
            if (!isOPS) await step(o, 'staticPage', async () => { const x = {save: await L9.addStatic(page, app, C.path, {title: 'Static page', path: 'static-page', text: 'Static words.'})}; await snap('se-static'); x.followed = await follow(C, ['/static-page'], 'se-static-followed'); x.sitemap = await now('se-static-sitemap'); x.listed = prev.filter((e) => /static/.test(e)); return x; });
            await step(o, 'customPageRemoved', async () => { await L9.openNav(page, app, C.path); const r = await L9.removeItem(page, 'Typed page'); return {r, sitemap: await now('se-custom-removed-sitemap')}; });
            if (isOJS) {
                const mode = page.locator('input[name="publishingMode"]'); const set = async (re, k) => { await page.goto('about:blank'); await page.goto(cu(C, '/management/settings/distribution')); await wait(400); await page.getByRole('tab', {name: 'Access', exact: true}).click(); await wait(600); const x = {before: await labels(mode)}; await page.locator('label').filter({has: mode}).filter({hasText: re}).first().locator('input').check(); x.save = await save(mode.first(), `se-mode-${k}`); x.sitemap = await now(`se-mode-${k}-sitemap`); return x; };
                await step(o, 'modeNone', () => set(/will not be used/, 'none')); await g.goto(cu(C, itemPath(C, C.subs.Item.id))); await idle(g); o.modeNoneItem = {url: rel(g.url()), title: await g.title()}; await snap('se-mode-none-item', g);
                await step(o, 'modeSubscription', () => set(/require subscriptions/, 'subscription')); await step(o, 'modeNoneAgain', () => set(/will not be used/, 'none2')); await step(o, 'modeOpen', () => set(/open access/, 'open'));
            }
            o.end = {n: prev.length, sameAsStart: JSON.stringify(prev) === JSON.stringify(a)};
        });

        // ============================================================ closed
        await part('closed', async (o) => {
            const C = await world('c', isOJS ? {issues: [{...ISSUE1, published: true}]} : {}, LEVELS); await sub(C, 'Item', live()); const D = await world('d', {context: {enabled: false}, ...(isOJS ? {issues: [{...ISSUE1, published: true}]} : {})}, LEVELS); await sub(D, 'Item', live()); const E = await world('e');
            o.open = await list(C, 'cl-open'); await as(C, 'mg'); await access(C); const box = page.locator('input[name="restrictSiteAccess"]').first(); o.before = await labels(box); await loc(page, 'Site Access Options: "Users must be registered and log in…"', box); await box.check(); o.save = await save(box, 'cl-restrict');
            for (const [k, X] of [['closed', C], ['notEnabled', D]]) {
                const r = {}; await out(); r.visitor = await list(X, `cl-${k}-visitor`);
                await step(r, 'signInThere', async () => { await g.locator('input[name="username"]').fill(`${X.path}rd`); await g.locator('input[name="password"]').evaluate((e) => e.removeAttribute('maxlength')); await g.locator('input[name="password"]').fill(`${X.path}rd${X.path}rd`); await g.locator('form#login button[type="submit"], form.pkp_form.login button[type="submit"]').first().click(); await g.waitForLoadState('load').catch(() => {}); await sleep(1200); return {landed: rel(g.url())}; }); await out();
                for (const w of ['mg', 'rd', 'au', ...LEVELS.map((x) => x[0])]) { await as(X, w); r[w] = await list(X, `cl-${k}-${w}`, {p: page}); }
                await signIn(page, 'admin'); r.admin = await list(X, `cl-${k}-admin`, {p: page}); o[k] = r;
            }
            await out(); const i = await sitemap(null, 'cl-index', {index: true}); o.index = {closedListed: i.entries.filter((e) => e.startsWith(C.path)), notEnabledListed: i.entries.filter((e) => e.startsWith(D.path)), openListed: i.entries.filter((e) => e.startsWith(E.path)), n: i.entries.length};
            await as(C, 'mg'); await access(C); await box.uncheck(); o.saveBack = await save(box, 'cl-restrict-off'); await out(); o.openAgain = await list(C, 'cl-open-again');
        });

        // ============================================================ index
        await part('index', async (o) => {
            const C = await world('i'); await out(); const a = await sitemap(null, 'in-0', {index: true}); o.first = {...a, entries: undefined, n: a.entries.length, inside: a.inside, seeded: a.entries.filter((e) => e.startsWith(app.contextPath)), own: a.entries.filter((e) => e.startsWith(C.path))};
            const table = {ojs: 'journals', omp: 'presses', ops: 'servers'}[app.name]; const paths = (v) => String(sql(app, `select path from ${table} where enabled=${v}`)).split('\n').filter(Boolean); const listed = a.entries.map((e) => e.split('/')[0]);
            o.enabledNotListed = paths(1).filter((x) => !listed.includes(x)); o.listedNotEnabled = paths(0).filter((x) => listed.includes(x)); o.twice = listed.filter((x, i) => listed.indexOf(x) !== i);
            for (const l of ['en', 'fr_CA']) { const x = await sitemap(null, `in-${l}`, {index: true, l}); o[`index ${l}`] = {hops: x.hops, n: x.entries && x.entries.length, seeded: x.entries && x.entries.filter((e) => e.startsWith(app.contextPath)), own: x.entries && x.entries.filter((e) => e.startsWith(C.path))}; } await out();
            await signIn(page, 'admin'); const hosted = async () => { await page.goto('about:blank'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await wait(600); };
            const edit = async (v, k) => { await hosted(); const row = page.locator('tr.gridRow').filter({hasText: C.path}).first(); await row.locator('a.show_extras').click(); await sleep(400); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click(); const cb = page.locator('input[name="enabled"]').last(); await cb.waitFor({timeout: T}); await wait(700); const x = {before: await labels(cb)}; await cb.setChecked(v); const f = page.locator('form').filter({has: cb}).last();
                const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await wait(1200); await snap(`in-edit-${k}`); x.status = r && r.status(); const e = await sitemap(null, `in-after-${k}`, {index: true}); x.listed = e.entries.filter((z) => z.startsWith(C.path)); x.othersGone = a.entries.filter((z) => !e.entries.includes(z) && !z.startsWith(C.path)); x.itself = (await sitemap(C, `in-itself-${k}`)).hops; return x; };
            await step(o, 'unticked', () => edit(false, 'off')); await step(o, 'tickedAgain', () => edit(true, 'on'));
            await step(o, 'created', async () => {
                const c = `${tag(`u20k2${RUN}`)}n`; const x = {}; await hosted(); await page.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click(); const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); await f.waitFor({timeout: T}); await wait(700);
                const en = f.locator('input[name="enabled"]'); x.enabledBoxArrives = await labels(en); const fill = (id, v) => f.locator(`[id^="${id}"]`).first().fill(v); await fill('context-name-control', `K2 made ${c}`); await fill('context-acronym-control', 'KMD'); await fill('context-urlPath-control', c); await fill('context-contactName-control', 'Cora Create'); await fill('context-contactEmail-control', `${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
                await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); await en.check(); await snap('in-create'); const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).last().click(); x.status = (await w).status(); await wait(1500); await snap('in-created');
                x.sitemap = await sitemap({path: c}, 'in-made'); x.index = (await sitemap(null, null, {index: true})).entries.filter((z) => z.startsWith(c)); x.followed = await follow({path: c}, x.sitemap.entries || [], 'in-made-followed');
                await settings({path: c}, 'website', ['setup', 'announcements']); x.announcements = await labels(page.locator('input[name="enableAnnouncements"]').first()); await access({path: c}); x.registration = await labels(page.locator('input[name="disableUserReg"]')); x.restrict = await labels(page.locator('input[name="restrictSiteAccess"]')); await snap('in-made-access');
                await settings({path: c}, 'context', ['masthead']); x.about = await page.locator('textarea[id^="masthead-about-control"]').first().evaluate((e) => window.tinymce?.get(e.id)?.getContent()); if (isOJS) { await page.goto(cu({path: c}, '/management/settings/distribution')); await wait(400); await page.getByRole('tab', {name: 'Access', exact: true}).click(); await wait(500); x.mode = await labels(page.locator('input[name="publishingMode"]')); await snap('in-made-mode'); }
                await L9.openNav(page, app, c); x.items = await L9.itemRows(page); await snap('in-made-navigation'); return x;
            });
        });

        // ============================================================ lang
        await part('lang', async (o) => {
            const C = await world('g', {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}, enableAnnouncements: true, announcements: [{title: 'News', descriptionShort: 'Now.', description: 'Now.'}], navigationMenuItems: [{title: 'Reader notes', path: 'reader-notes', content: 'Notes.'}], ...(isOMP ? {series: [{path: 'sea', title: 'Sea'}]} : {}), ...(isOJS ? {issues: [{...ISSUE1, published: true}]} : {})});
            await sub(C, 'Plain', {...live(), ...files([['PDF', PDF], ['HTML', HTML]]), ...(isOMP ? {chapters: [{title: 'Tides', page: true}]} : {})}); await sub(C, 'Named', {...live(), urlPath: 'sea-study', ...files([['PDF', PDF, {urlPath: 'the-pdf'}], ['HTML', HTML, {urlPath: 'the-html'}]]), ...(isOMP ? {chapters: [{title: 'Tides', page: true}]} : {})}); o.names = names(C);
            await out(); const a = await sitemap(C, 'la-plain'); o.plain = a; const en = await sitemap(C, 'la-en', {l: 'en'}); o.en = {hops: en.hops, sameAsPlain: JSON.stringify(en.entries) === JSON.stringify(a.entries)}; await out(); const fr = await sitemap(C, 'la-fr', {l: 'fr_CA'}); o.fr = fr;
            const lang = (l) => l.map((e) => (/^\/(en|fr_CA)(\/|$)/.exec(e) || [null, 'none'])[1]); o.languages = {en: [...new Set(lang(en.entries))], fr: [...new Set(lang(fr.entries))], noneInEn: en.entries.filter((e, i) => lang(en.entries)[i] === 'none'), noneInFr: fr.entries.filter((e, i) => lang(fr.entries)[i] === 'none')};
            o.frStays = (await sitemap(C, 'la-plain-after-fr')).hops; const pdfs = en.entries.filter((e) => /download/.test(e)); await out(); o.pdfNewVisitor = await follow(C, pdfs, 'la-pdf-new'); await out(); await g.goto(cu(C, '', 'fr_CA')); await idle(g); o.pdfFrenchVisit = await follow(C, pdfs, 'la-pdf-fr'); await out();
            o.tags = {en: await tagsOf(C, `/en${itemPath(C, 'sea-study')}`), fr: await tagsOf(C, `/fr_CA${itemPath(C, 'sea-study')}`)}; await out(); o.followedFr = await follow(C, fr.entries, 'la-fr-followed'); await out();
            const french = await launch(app, {locale: 'fr-CA'}); try { o.frenchBrowser = (await sitemap(C, 'la-french-browser', {p: french.page})).hops; } finally { await french.close(); }
            const P = {path: app.contextPath}; for (const l of ['', 'en', 'fr_CA']) { await out(); const s = await sitemap(P, `la-seeded-${l || 'plain'}`, {l}); o[`seeded ${l || 'plain'}`] = {hops: s.hops, n: s.entries.length, languages: [...new Set(lang(s.entries))]}; } await out();
        });

        // ============================================================ link
        await part('link', async (o) => {
            const C = await world('k', isOJS ? {issues: [{...ISSUE1, published: true}]} : {}); await sub(C, 'Item', live()); await as(C, 'mg'); await page.goto(cu(C, '/management/settings/distribution')); await wait(400); await page.getByRole('tab', {name: 'Search Indexing', exact: true}).click(); await wait(600);
            const l = page.locator('a[href*="sitemap"]:visible'); await snap('lk-tab'); await loc(page, 'Distribution › "Search Indexing": the "sitemap" link', l); o.tab = await l.evaluateAll((x) => x.map((a) => ({text: a.innerText, href: a.href.replace(/^https?:\/\/[^/]+/, ''), target: a.target})));
            const pop = page.context().waitForEvent('page', {timeout: 5000}).catch(() => null); await l.first().click(); const np = await pop; const t = np || page; await t.waitForLoadState('load').catch(() => {}); o.pressed = {newTab: !!np, landed: rel(t.url())}; if (np) await np.close();
            const hits = []; let seen = 0; const scan = async (p, u, tabs = false) => { const look = async (w) => { seen++; const h = await p.locator('a[href*="sitemap"]').evaluateAll((x) => x.map((a) => `${a.innerText.trim() || '(no text)'} ${a.getClientRects().length ? 'shown' : 'hidden'}`)).catch(() => []); if (h.length) hits.push(`${rel(u)} ${w}: ${h.join(', ')}`); }; await p.goto(u).catch(() => {}); await idle(p).catch(() => {}); await look(''); if (tabs) for (const id of await p.locator('[role="tab"][id$="-button"]').evaluateAll((x) => x.filter((e) => e.getClientRects().length).map((e) => e.id)).catch(() => [])) { await p.locator(`[id="${id}"]`).first().click({timeout: 4000}).catch(() => {}); await idle(p).catch(() => {}); await look(id); } };
            for (const s of ['context', 'website', 'workflow', 'distribution', 'access']) await scan(page, cu(C, `/management/settings/${s}`), true);
            for (const s of ['/dashboard/editorial', '/management/tools', '/stats/publications/publications', '/user/profile', ...(isOJS ? ['/manageIssues'] : isOMP ? ['/manageCatalog'] : [])]) await scan(page, cu(C, s));
            await signIn(page, 'admin'); for (const s of ['admin', 'admin/settings', 'admin/contexts', 'admin/systemInfo', `admin/wizard/${C.id}`]) await scan(page, app.url(`/index.php/index/en/${s}`), /settings|wizard/.test(s)); await snap('lk-wizard'); await out();
            for (const s of ['', '/about', '/about/submissions', '/about/editorialMasthead', '/about/contact', '/about/privacy', '/about/aboutThisPublishingSystem', '/search', '/login', '/user/register', itemPath(C, C.subs.Item.id), ...(isOJS ? ['/issue/current', '/issue/archive'] : isOMP ? ['/catalog', '/catalog/newReleases'] : ['/preprints'])]) await scan(g, cu(C, s)); await scan(g, app.url('/index.php/index')); o.screensRead = seen; o.hits = hits;
        });

        // ============================================================ files {OMP}
        await part('files', async (o) => {
            const C = await world('f', {enablePublisherId: ['file'], enableDois: true, doiPrefix: '10.1234', enabledDoiTypes: ['chapter'], doiCreationTime: 'publication'}); const F = await world('h');
            const B = await sub(F, 'Book', {...live(), urlPath: 'sea-study', publicationFormats: [{name: 'PDF', file: 'article.pdf', urlPath: 'pdf-format'}, {name: 'HTML', file: 'article.html'}, {name: 'Priced', file: 'article.pdf', price: '25'}, {name: 'Unapproved', file: 'article.pdf', approved: false}, {name: 'Unavailable', file: 'article.pdf', available: false}, {name: 'Remote', urlRemote: 'https://example.org/remote'}, {name: 'Paper', physical: true}, {name: 'Chapter PDF', file: 'replacement.pdf'}], chapters: [{title: 'Own page', page: true, files: ['publicationFormats.7']}, {title: 'No page'}]});
            await sub(F, 'Bare', live()); o.names = names(F); const a = await sitemap(F, 'fi-0'); o.first = a.entries; o.followed = await follow(F, a.entries.filter((e) => /sea-study|\/catalog$/.test(e)), 'fi-followed'); o.book = await tagsOf(F, '/catalog/book/sea-study'); await snap('fi-book', g); o.chapterPage = await tagsOf(F, `/catalog/book/sea-study/chapter/${B.chapters[0].id}`);
            await as(F, 'mg'); let prev = a.entries; const now = async (name) => { const e = await all(F, name); const d = diff(prev, e); prev = e; return d; };
            const block = (name) => region('primary-items').locator('tbody.category_grid_body').filter({has: page.locator('tr.gridRow .label', {hasText: new RegExp(`^\\s*${name}(?![a-z])`)})}).first(); const head = (name) => block(name).locator('tr.gridRow').filter({has: page.locator('.onix_code')}).first(); const file = (name) => block(name).locator('tr.gridRow').filter({has: page.locator('a.pkp_linkaction_downloadFile')}).first(); const win = () => page.locator('[role="dialog"]:visible').last();
            const formats = async () => { await at(F, 'Book', 'Publication Formats'); await region('primary-items').locator('.onix_code').first().waitFor({timeout: T}); await wait(400); }; await formats(); await snap('fi-formats'); o.rows = (await region('primary-items').locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 160));
            const flip = async (name, link, k) => { await formats(); await head(name).getByRole('link', {name: link, exact: true}).click(); await wait(900); const x = {asks: flat(await win().innerText(), 240)}; await win().getByRole('button', {name: 'OK', exact: true}).click(); await wait(1500); await snap(`fi-${k}`); x.row = flat(await head(name).innerText(), 160); x.sitemap = await now(`fi-${k}-sitemap`); return x; };
            await step(o, 'pdfNotAvailable', () => flip('PDF', 'Available', 'na')); await step(o, 'pdfAvailable', () => flip('PDF', 'Not Available', 'av')); await step(o, 'pdfApprovalWithdrawn', () => flip('PDF', 'Approved', 'unap')); await step(o, 'pdfApproved', () => flip('PDF', 'Awaiting Approval', 'ap')); await step(o, 'unapprovedApproved', () => flip('Unapproved', 'Awaiting Approval', 'unapproved-ap'));
            const terms = async (type, k) => { await formats(); const link = file('PDF').getByRole('link', {name: /^(Set Terms|Not Available|Open Access|Direct Sales)$/}).first(); const x = {link: flat(await link.innerText())}; await link.click(); const f = page.locator('form#approvedProofForm'); await f.waitFor({timeout: T}); await wait(500); x.choices = await labels(f.locator('input[name="salesType"]')); await f.locator(`input[name="salesType"][value="${type}"]`).check(); if (type === 'directSales') { const pr = f.locator('input[name="price"]'); await pr.click(); await pr.press('ControlOrMeta+a'); await pr.pressSequentially('12'); await pr.press('Tab'); await sleep(400); } await f.getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500); await snap(`fi-terms-${k}`); x.row = flat(await file('PDF').innerText(), 160); x.sitemap = await now(`fi-terms-${k}-sitemap`); return x; };
            await step(o, 'termsNotAvailable', () => terms('notAvailable', 'na')); await step(o, 'termsDirectSales', () => terms('directSales', 'ds')); await step(o, 'termsOpenAccess', () => terms('openAccess', 'oa'));
            const chapter = async (X, key, title, v, k, use = now) => { await at(X, key, 'Chapters'); const row = region('primary-items').locator('tr.gridRow').filter({hasText: title}).first(); await row.waitFor({timeout: T}); const x = {}; if (await row.locator('a.show_extras').count()) { await row.locator('a.show_extras').first().click(); await sleep(400); const s = row.locator('xpath=following-sibling::tr[1]'); x.offers = (await s.getByRole('link').allInnerTexts()).map((z) => flat(z, 40)); } await snap(`fi-ch-${k}-row`);
                const link = row.getByRole('link', {name: title}).first(); if (await link.count()) await link.click(); else await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: /Edit/}).first().click(); const f = page.locator('form#editChapterForm'); await f.waitFor({timeout: T}); await wait(700); const cb = f.locator('input[name="isPageEnabled"]'); x.box = await labels(cb); x.enabled = await cb.isEnabled(); x.note = await f.getByText('This chapter will always be shown on its own page').count(); await cb.setChecked(v); await cb.blur(); await snap(`fi-ch-${k}-window`); await f.getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500); await snap(`fi-ch-${k}-saved`); x.stillOpen = await f.isVisible().catch(() => false); x.sitemap = await use(`fi-ch-${k}-sitemap`); return x; };
            await step(o, 'chapterTicked', () => chapter(F, 'Book', 'No page', true, 'on')); await step(o, 'chapterUnticked', () => chapter(F, 'Book', 'Own page', false, 'off'));
            // a chapter with a DOI, its box unticked
            const D = await sub(C, 'Doi', {...live(), publicationFormats: [{name: 'PDF', file: 'article.pdf'}], chapters: [{title: 'Numbered', page: true}, {title: 'Unnumbered'}]}); let d0 = await all(C, 'fi-doi-0'); o.doiFirst = own({entries: d0}); o.doiNames = names(C); const nowC = async (name) => { const e = await all(C, name); const d = diff(d0, e); d0 = e; return d; }; await as(C, 'mg');
            await step(o, 'doiChapterUnticked', () => chapter(C, 'Doi', 'Numbered', false, 'doi-off', nowC)); await step(o, 'doiChapterFollowed', async () => ({followed: await follow(C, d0.filter((e) => /chapter/.test(e)), 'fi-doi-followed'), book: await tagsOf(C, `/catalog/book/${D.id}`), again: await chapter(C, 'Doi', 'Numbered', false, 'doi-again', nowC)}));
            // a file's own "Publisher ID"
            await step(o, 'filePublisherId', async () => { const P = require(path.join(ROOT, 'shared/playwright/checks/issues/issue-and-press-file-publisher-id-never-kept/lib.js')); const here = {...app, contextPath: C.path}; const open = async (name) => { const f = await P.openFormats(page, here, D.id, D.pub); return (await P.openFileTab(page, f, 'PDF', 'article.pdf', name)).win; };
                const w = await open('k2-fi-pid'); const x = {before: await P.readTab(w)}; x.save = await P.typeAndSave(page, app, w, 'my-file', 'k2-fi-pid'); x.sitemap = await nowC('fi-pid-sitemap'); x.entries = d0.filter((e) => /download/.test(e)); const w2 = await open('k2-fi-pid-reopened'); x.reopened = (await P.readTab(w2)).publisherIdBox; return x; });
        }, isOMP);

        // ============================================================ series {OMP}
        await part('series', async (o) => {
            const C = await world('r', {series: [{path: 'full', title: 'Harbour Series', description: 'Harbour words.'}, {path: 'empty', title: 'Empty Series'}], categories: [{path: 'arts', title: 'Arts Category', children: [{path: 'music', title: 'Music Category'}]}]}); await sub(C, 'Book', {...live(), series: 'full', categories: ['arts']}); const s = await sitemap(C, 'sr-0'); o.entries = s.entries; o.pages = {};
            for (const e of s.entries.filter((x) => /\/catalog/.test(x) && !/book/.test(x))) { await g.goto(cu(C, e)); await idle(g); const x = await snap(`sr${e.replace(/\W+/g, '-')}`, g); o.pages[e] = {title: await g.title(), h1: await g.locator('h1').allInnerTexts(), trail: flat(await g.locator('.cmp_breadcrumbs').first().innerText().catch(() => null)), count: flat(await g.locator('.monograph_count').first().innerText().catch(() => null)), main: flat(x.text.main || x.text.body, 260), namesSeries: /Harbour Series|Empty Series|Arts Category|Music Category/.test(`${await g.title()} ${await g.locator('.pkp_structure_main').innerText().catch(() => '')}`)}; }
        }, isOMP);

        // ============================================================ issues {OJS}
        await part('issues', async (o) => {
            const C = await world('u', {issues: [{...ISSUE1, published: true}, {...ISSUE2, published: true}, FUTURE]}); await sub(C, 'One', live(ISSUE1)); await sub(C, 'Two', live(ISSUE2)); o.issues = C.issues.map((i) => `${i.id} ${issueLabel(i)}`); const a = await all(C, 'is-0'); o.first = own({entries: a}); await as(C, 'mg');
            await step(o, 'issueUrlPath', async () => { await issueRow(C, 'Back Issues', ISSUE1, 'Edit'); const w = page.locator('[role="dialog"]:visible').last(); const x = {tabs: (await w.getByRole('tab').allInnerTexts()).map((z) => flat(z))}; await w.getByRole('tab', {name: 'Issue Data', exact: true}).click(); await wait(900); const f = w.locator('form').filter({has: page.locator('input[name="urlPath"]')}).last(); await f.locator('input[name="urlPath"]').fill('spring-issue'); await f.locator('input[name="urlPath"]').blur(); await snap('is-path'); await f.getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500); x.stored = String(sql(app, `select issue_id, url_path from issues where journal_id=${C.id} order by 1`)).split('\n'); return x; });
            const b = await all(C, 'is-path-sitemap'); o.afterPath = {...diff(a, b), issueEntries: b.filter((e) => /issue\/view/.test(e))}; o.followed = await follow(C, b.filter((e) => /issue/.test(e)), 'is-followed'); await g.goto(cu(C, '/issue/archive')); await idle(g); o.archiveLinks = [...new Set(await g.locator('.obj_issue_summary a').evaluateAll((l) => l.map((e) => e.getAttribute('href').replace(/^.*\/issue\//, '/issue/'))))]; await snap('is-archive', g);
            await step(o, 'currentUnpublished', () => issueAct(C, 'Back Issues', ISSUE2, 'Unpublish Issue', 'is-unpublish')); const c = await all(C, 'is-unpublished-sitemap'); o.afterUnpublish = {entries: own({entries: c}), ...diff(b, c)}; o.currentFollowed = await follow(C, ['/issue/current', '/issue/archive'], 'is-current-followed'); await g.goto(cu(C, '/issue/current')); await idle(g); o.currentPage = flat((await snap('is-current-page', g)).text.main, 200);
            await step(o, 'lastUnpublished', () => issueAct(C, 'Back Issues', ISSUE1, 'Unpublish Issue', 'is-unpublish-last')); o.noIssue = own({entries: await all(C, 'is-none-sitemap')});
            await step(o, 'futurePublished', () => issueAct(C, 'Future Issues', ISSUE2, 'Publish Issue', 'is-publish')); o.oneIssue = own({entries: await all(C, 'is-one-sitemap')});
        }, isOJS);

        // ============================================================ a4
        await part('a4', async (o) => {
            const P = {path: app.contextPath}; await out(); const e = (await sitemap(P, 'a4-sitemap', {l: 'en'})).entries; const urls = isOJS ? ['/search', '/catalog/category/applied-science', '/issue/archive'] : isOMP ? ['/search', '/catalog/category/applied-science', '/catalog/series/monographs'] : ['/search', '/preprints', '/preprints/category/applied-science'];
            o.pages = await follow(P, urls.map((u) => `/en${u}`), 'a4-followed'); o.listed = Object.fromEntries(urls.map((u) => [u, e.includes(`/en${u}`)])); o.entries = e;
        });
    } finally {
        console.log(`[k2 ${RUN}] ${app.name} snapshots ${n}`, JSON.stringify(parts)); await close(); await guest.close();
    }
});
