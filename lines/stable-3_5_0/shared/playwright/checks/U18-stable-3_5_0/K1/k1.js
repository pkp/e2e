// U18 on stable-3_5_0, claim check chunk K1: what the feed documents hold: the channel, the items, the identifiers, the language.
// Spec: lines/stable-3_5_0/docs/specs/U18-web-feeds.md: Purpose; Fields (the three feeds, the channel table, the item table); Rules 2, 7, 7a,
// 8, 9, 9a-9d, 10; Settings 5, 9, 10; register A3, A6, A9, OPS1, retired A7; notes a, c, g, td1, td2, td6-td9, q2, q6, f-a3, f-a6, f-a9, f-ops1.
//
// Run (each app twice, PROBE_RUN=s1 then s2; about ten minutes an app):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U18-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U18-stable-3_5_0/K1/k1.js
// PART= one or more of (comma separated; default all, this order). `seed` writes outFile('k1-state.json'), which the others read, so a part
// alone needs a seed of the same PROBE_RUN; the parts change the contexts in this order, so a second run of a part needs a new seed.
//   seed      the contexts and the submissions
//   fresh     F: the plugin's row and window, the journal's texts as a new journal has them, every role's "Show role title…" box, the empty feeds
//   newrole   F: "Create New Role" opened, its "Show role title…" box read at each permission level; cancelled
//   place     F: the box placed on screen, the three links pressed
//   channel   M: each text of the channel typed on screen, the feeds read after each save; the CC BY license chosen
//   items     M "rich": contributors, pages {OJS}, terms as typed, published on screen; the feeds; each item's link followed; reader = visitor
//   order     M "rich": the Contributors list reordered on the published item; the abstract of the published "dated" item edited and saved
//   version   M "rich": version 2 retitled, read as a draft, published, read again
//   ident     M: "Include identifiers…" ticked, the feeds; the category list reordered on screen, the feeds; {OMP} an ISBN, the feeds
//   french    M: the pages switched to French, the three feeds from the box, the French address, the bare address, a browser that prefers French
//   roles     M: "Show role title…" unticked on Author, then on the second role ({OPS} a role the seed added, ticked first); the RSS 2.0 line after each
//   identoff  M: unticked again, the feeds
//   noabs     Q: the abstract emptied on screen before the publish, the box unticked and ticked
//   access    {OJS} X: a subscription journal: "Open Access" ticked on the issue's "Table of Contents"; the current-issue date
//   toc       {OJS} the issue's "Table of Contents" of M (open access) beside X's (subscription)
//   announce  A: the announcement feed's plugin row, box and addresses beside the article feeds
//   leave     M: settings typed and left unsaved
//
// Contexts (tag u18vk1<run>…): F nothing set, nothing published. M en + fr_CA, categories "Zeta Category" then "Alpha Category", the box placed.
// Q a section that asks no abstract. X {OJS}. A announcements on. Facts: k1-facts-<run>-<app>.json; every feed k1-feed-<label>-<atom|rss2|rss>
// (`raw` is the document); every screen k1-<label>. No assertions: the script records, the reader judges.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'fresh', 'newrole', 'place', 'channel', 'items', 'order', 'version', 'ident', 'french', 'roles', 'identoff', 'noabs', 'access', 'toc', 'announce', 'leave'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const T = 30_000;
const FEEDS = ['atom', 'rss2', 'rss'];
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');

/** A feed's raw text as data, spaces kept inside a value (only the template's own line breaks and tabs around it are cut). */
function parse(type, xml) {
    const all = (re, s) => [...s.matchAll(re)].map((m) => m[1]);
    const edge = (s) => (s == null ? null : unesc(s.replace(/^[\n\t]+|[\n\t]+$/g, '').replace(/[\n\t]+/g, ' ')));
    const one = (name, s) => { const m = s.match(new RegExp(`<${name}(?:\\s[^>]*)?(?:/>|>([\\s\\S]*?)</${name}>)`)); return m ? edge(m[1] ?? '') : null; };
    const itemTag = type === 'atom' ? 'entry' : 'item';
    const items = all(new RegExp(`<${itemTag}(?:\\s[^>]*)?>([\\s\\S]*?)</${itemTag}>`, 'g'), xml);
    const head = xml.replace(new RegExp(`<${itemTag}(?:\\s[^>]*)?>[\\s\\S]*?</${itemTag}>`, 'g'), '');
    const channel = {};
    for (const n of type === 'atom' ? ['title', 'subtitle', 'updated', 'name', 'email', 'generator'] : type === 'rss2' ? ['title', 'link', 'description', 'language', 'copyright', 'managingEditor', 'webMaster', 'pubDate', 'generator', 'docs', 'ttl'] : ['title', 'link', 'description', 'dc:publisher', 'dc:language', 'prism:publicationName', 'prism:issn', 'prism:copyright']) channel[n] = one(n, head);
    if (type === 'atom') channel.links = [...head.matchAll(/<link rel="(\w+)"[^>]*href="([^"]*)"/g)].map((m) => `${m[1]} ${rel(m[2])}`);
    return {channel, tags: [...new Set(all(/<([\w:]+)[\s/>]/g, xml))], items: items.map((s) => {
        const base = {title: one('title', s), tags: [...new Set(all(/<([\w:]+)[\s/>]/g, s))]};
        if (type === 'atom') return {...base, link: rel((s.match(/<link rel="alternate" href="([^"]*)"/) || [])[1]), authors: all(/<name>([\s\S]*?)<\/name>/g, s).map(edge), summary: one('summary', s), updated: one('updated', s), published: one('published', s), terms: [...s.matchAll(/<category term="([^"]*)" label="([^"]*)"/g)].map((m) => `${unesc(m[2])}=${unesc(m[1])}`), rights: one('rights', s)};
        const license = (s.match(/<cc:license([^>]*)>/) || [])[1];
        if (type === 'rss2') return {...base, link: rel(one('link', s)), creator: one('dc:creator', s), description: one('description', s), pubDate: one('pubDate', s), guid: rel(one('guid', s)), terms: [...s.matchAll(/<category domain="[^"]*\/([^"/]*)">([\s\S]*?)<\/category>/g)].map((m) => `${m[1]}=${unesc(m[2])}`), rights: one('dc:rights', s), license};
        return {...base, link: rel(one('link', s)), creators: all(/<dc:creator>([\s\S]*?)<\/dc:creator>/g, s).map(edge), description: one('description', s), date: one('dc:date', s), publicationDate: one('prism:publicationDate', s), pages: [one('prism:startingPage', s), one('prism:endingPage', s)], doi: one('prism:doi', s), terms: [...s.matchAll(/category\/([^"]*)" \/>\s*<rdf:value>([\s\S]*?)<\/rdf:value>/g)].map((m) => `${m[1]}=${unesc(m[2])}`), rights: one('dc:rights', s), license};
    })};
}

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const PUBLISH = isOPS ? 'Post' : isOJS ? 'Schedule For Publication' : 'Publish';
    const stateFile = outFile('k1-state.json');
    const S = on('seed') ? {} : JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
    const t0 = Date.now(); const parts = {};
    const fact = (k, v) => { record('k1-facts', {[k]: v}, {merge: true}); console.log(`[k1 ${RUN} +${Math.round((Date.now() - t0) / 1000)}s] ${app.name} ${k}`, JSON.stringify(v).slice(0, 300)); };
    const {page, close} = await launch(app); const guest = await launch(app);
    const bad = []; const asked = [];
    for (const p of [page, guest.page]) p.on('response', (r) => { if (r.status() >= 400 && !/plugin-gallery/.test(r.url())) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 180)}`); });
    page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    async function sect(name, fn) {
        if (!on(name)) return; const o = {}; const s = Date.now(); const b = bad.length; const a = asked.length;
        try { await fn(o); parts[name] = {ok: true}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 7).join(' | ')}; console.log(`[${app.name} ${name} FAILED]`, parts[name].error); await snap(`zz-failed-${name}`).catch(() => {}); }
        parts[name].s = Math.round((Date.now() - s) / 1000); o.bad = bad.slice(b); o.asked = asked.slice(a); fact(name, o); record('k1-summary', parts, {merge: true});
    }
    const wait = async (ms = 700) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    async function snap(label, extra = {}, pg = page) { const s = await screen(pg).catch((e) => ({error: String(e.message).slice(0, 200)})); record(`k1-${label}`, {...s, ...extra}); await shot(pg, `k1-${label}`).catch(() => {}); return s; }
    const cu = (c, p = '', loc_ = 'en') => app.url(`/index.php/${S[c].path}${loc_ ? `/${loc_}` : ''}${p}`);
    const feedUrl = (c, type, loc_ = '') => cu(c, `/gateway/plugin/WebFeedGatewayPlugin/${type}`, loc_);
    const as = async (who, c, pg = page) => { await signIn(pg, `${S[c].path}${who}`, {contextPath: S[c].path}); await idle(pg); };
    const manager = async (c) => { if (S.now === c) return; await as('mg', c); S.now = c; };

    // ---------------------------------------------------------------- feeds, read as a browser reads them
    async function readFeed(type, label, {url, click, pg = guest.page}) {
        const o = {asked: url ? rel(url) : rel(await click.getAttribute('href'))}; let resp = null; let nav = null; let body = null;
        const seen = (r) => { if (/\/gateway\//.test(r.url())) { (o.hops = o.hops || []).push(`${r.status()} ${rel(r.url())}`); nav = r; } }; pg.on('response', seen);
        const dl = pg.waitForEvent('download', {timeout: type === 'rss' ? 20_000 : 3_000}).catch(() => null);
        try { if (url) resp = await pg.goto(url); else [resp] = await Promise.all([type === 'rss' ? null : pg.waitForNavigation({timeout: 20_000}), click.click()]); } catch (e) { o.err = flat(e.message, 120); }
        const d = type === 'rss' ? await dl : null;
        if (d) { o.mode = 'download'; o.file = d.suggestedFilename(); body = fs.readFileSync(await d.path(), 'utf8'); } else if (resp) { o.mode = 'page'; body = await resp.text().catch(() => null); }
        pg.off('response', seen); await idle(pg).catch(() => {});
        const last = resp || nav; o.status = last ? last.status() : null; o.type = last ? last.headers()['content-type'] : null; o.disposition = last ? last.headers()['content-disposition'] || null : null;
        o.landed = rel(pg.url()); o.tabTitle = await pg.title().catch(() => null); o.raw = body; if (body) Object.assign(o, parse(type, body));
        if (body) o.wellFormed = await pg.evaluate((x) => { const e = new DOMParser().parseFromString(x, 'application/xml').getElementsByTagName('parsererror')[0]; return e ? e.textContent.slice(0, 200) : true; }, body).catch(() => null);
        if (o.mode === 'page') { o.shows = flat(await pg.locator('body').innerText().catch(() => null), 200); await shot(pg, `k1-feed-${label}-${type}`).catch(() => {}); }
        record(`k1-feed-${label}-${type}`, o); return o;
    }
    async function feeds(c, label, {loc_ = '', pg} = {}) { const r = {}; for (const t of FEEDS) r[t] = await readFeed(t, label, {url: feedUrl(c, t, loc_), pg}); return r; }
    const channelOf = (r) => Object.fromEntries(FEEDS.map((t) => [t, {status: r[t].status, mode: r[t].mode, file: r[t].file, wellFormed: r[t].wellFormed, tab: r[t].tabTitle, ...(r[t].channel || {}), n: (r[t].items || []).length}]));
    const itemsOf = (r, re) => Object.fromEntries(FEEDS.map((t) => [t, (r[t].items || []).filter((i) => !re || re.test(i.title || '')).map(({tags, ...i}) => i)]));
    const titles = (r) => Object.fromEntries(FEEDS.map((t) => [t, (r[t].items || []).map((i) => i.title)]));

    // ---------------------------------------------------------------- Settings
    async function plugins(c) { await page.goto('about:blank'); await page.goto(cu(c, '/management/settings/website')); await page.locator('#plugins-button').click(); await page.locator('#pluginGridContainer tr.gridRow').first().waitFor({timeout: T}); await wait(500); }
    const pluginRow = (name) => page.locator('#pluginGridContainer tr.gridRow').filter({hasText: name}).first();
    const rowInfo = async (name) => ((await pluginRow(name).count()) ? pluginRow(name).evaluate((r) => { let c = r.previousElementSibling; while (c && !/category/i.test(c.className)) c = c.previousElementSibling; const b = r.querySelector('input[type=checkbox]'); return {text: r.innerText.replace(/\s+/g, ' ').trim(), enabled: b ? b.checked : null, category: c ? c.innerText.replace(/\s+/g, ' ').trim() : null}; }) : null);
    const win = () => page.locator('[role="dialog"]:visible').last();
    const formInfo = () => win().evaluate((d) => { const l = (i) => ((d.querySelector(`label[for="${i.id}"]`) || i.closest('label') || {}).innerText || '').replace(/\s+/g, ' ').trim(); return {title: (d.querySelector('h1, h2') || {}).innerText, controls: [...d.querySelectorAll('input:not([type=hidden]), select')].map((i) => ({type: i.type, name: i.name, value: i.value, checked: i.checked, label: l(i)}))}; });
    async function window_(c) {
        await plugins(c); const x = pluginRow('Web Feed Plugin').locator('a.show_extras'); if (await x.count()) await x.first().click(); await page.waitForTimeout(500);
        const b = page.locator('#pluginGridContainer tr.row_controls:visible').first().getByRole('link', {name: 'Settings', exact: true}).first(); await loc(page, 'Plugins: "Settings" of the "Web Feed Plugin" row', b); await b.click();
        await win().locator('input[name="recentItems"]').waitFor({timeout: T}); await wait(400);
    }
    async function setWindow(c, label, {identifiers, issue}) {
        await window_(c); const o = {before: await formInfo()}; const d = win();
        if (identifiers !== undefined) await d.locator('input[name="includeIdentifiers"]').setChecked(identifiers); if (issue) await d.locator('input[name="displayItems"][value="issue"]').check();
        const r = page.waitForResponse((x) => x.request().method() === 'POST' && /manage/.test(x.url()), {timeout: T}).catch(() => null); await d.getByRole('button', {name: 'OK', exact: true}).click(); const a = await r; o.ok = a && a.status(); await wait(900);
        const s = await snap(`${label}-ok`); o.notices = s.notices; await window_(c); o.reopened = (await formInfo()).controls; await snap(`${label}-reopened`); await win().getByRole('link', {name: 'Cancel', exact: true}).first().click(); await wait(500); return o;
    }
    async function settings(c, slug, tab) { await page.goto('about:blank'); await page.goto(cu(c, `/management/settings/${slug}`)); await page.getByRole('tab', {name: tab, exact: true}).first().click(); await wait(800); }
    const fields = () => page.evaluate(() => [...document.querySelectorAll('[role="tabpanel"] .pkpFormField')].filter((e) => e.getClientRects().length).map((e) => { const l = e.querySelector('label, legend'); const f = e.querySelector('iframe'); return {label: l ? l.innerText.replace(/\s+/g, ' ').trim() : null, values: f && f.contentDocument ? f.contentDocument.body.innerText.trim() : [...e.querySelectorAll('input:not([type=hidden]), select, textarea')].map((i) => (/radio|checkbox/.test(i.type) ? (i.checked ? `[x] ${(i.closest('label') || {}).innerText || i.value}` : null) : i.value)).filter((v) => v !== null).join(' | ')}; }));
    async function saveForm(field, label) {
        const form = page.locator('form').filter({has: field}).first(); const r = page.waitForResponse((x) => /\/api\/v1\/contexts\//.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await form.getByRole('button', {name: 'Save', exact: true}).click(); const a = await r; await page.locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 8000}).catch(() => {});
        const errors = await form.locator('.pkpFieldError').allInnerTexts(); await snap(`${label}-saved`); return {status: a && a.status(), errors};
    }
    async function rich(prefix, text, pg = page) {
        const f = pg.locator(`iframe[id^="${prefix}"]`).last(); const id = (await f.getAttribute('id', {timeout: T})).replace(/_ifr$/, '');
        await pg.waitForFunction((i) => window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized, id, {timeout: T}); const b = pg.frameLocator(`[id="${id}_ifr"]`).locator('body');
        for (let n = 0; n < 4; n++) { await b.click(); await pg.waitForTimeout(300); await b.press('ControlOrMeta+A'); await b.press('Delete'); if (text) await b.pressSequentially(text); await pg.waitForTimeout(400); if ((await b.innerText()).trim() === text) break; } return flat(await b.innerText());
    }
    /** A multilingual box in a language whose box may be folded away: its language button pressed first. */
    async function french(form) { const b = form.locator('.pkpFormLocales__locale, .pkpFormLocales button').filter({hasText: /French|fran/i}).first(); if (await b.count()) { await b.click(); await page.waitForTimeout(400); } }

    // ---------------------------------------------------------------- the workflow
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`);
    async function openWf(c, id) { await page.goto('about:blank'); await page.goto(cu(c, `/dashboard/editorial?workflowSubmissionId=${id}`)); await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T}); await panel().locator('nav a').first().waitFor({timeout: T}); await wait(700); }
    async function entry(name) { await panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${name.replace(/[&]/g, '\\$&')}\\s*$`)}).last().click({timeout: 15_000}); await wait(1000); }
    async function savePub(label) { const r = page.waitForResponse((x) => /\/publications\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null); await region('primary-items').getByRole('button', {name: 'Save', exact: true}).last().click({timeout: 10_000}); const a = await r; await wait(1000); const s = await snap(label); return {status: a && a.status(), body: a && a.status() >= 400 ? flat(await a.text()) : undefined, errors: await page.locator('.pkpFieldError').allInnerTexts(), notices: s.notices}; }
    async function publish(label) {
        const o = {}; const b = region('controls-right').getByRole('button', {name: PUBLISH, exact: true}).or(region('controls-right').getByRole('button', {name: 'Publish', exact: true})); o.button = flat(await b.first().innerText()); await b.first().click(); await wait(1500);
        const top = () => page.getByRole('dialog').last(); const sel = top().locator('select[name="issueId"]');
        if (isOJS && await sel.count()) { const v = await sel.locator('option').evaluateAll((os) => (os.find((x) => /Vol\. 1 /.test(x.textContent)) || {}).value); await sel.selectOption(v); await top().getByRole('button', {name: 'Save', exact: true}).click(); await wait(1800); }
        o.window = flat(await top().innerText()); await snap(`${label}-window`); const ok = page.locator('.pkpWorkflow__publishModal .pkpFormPage__footer button').last(); await loc(page, 'the publish window: its button', ok);
        const r = page.waitForResponse((x) => /\/publish/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null); await ok.click(); const a = await r; o.status = a && a.status(); await wait(1500); await snap(`${label}-done`); return o;
    }
    const contributors = () => page.locator('.listPanel--contributor');
    const rowsNow = async () => (await contributors().locator('li.listPanel__item').allInnerTexts()).map((x) => flat(x, 200));
    async function contributor({given, family, preferred, role, listed = true}, label) {
        const o = {}; await contributors().getByRole('button', {name: 'Add Contributor', exact: true}).click(); const d = page.getByRole('dialog', {name: 'Add Contributor'}); await d.locator('input[name^="givenName"]').first().waitFor({timeout: T}); await wait(500);
        await d.locator('input[name^="givenName"]').first().fill(given); await d.locator('input[name^="familyName"]').first().fill(family); if (preferred) await d.locator('input[name^="preferredPublicName"]').first().fill(preferred); await d.locator('input[name="email"]').fill(`${given.toLowerCase()}${S.t}@mail.test`); await d.locator('select[name="country"]').selectOption({label: 'Canada'});
        o.roles = await d.locator('input[name="userGroupId"]').evaluateAll((e) => e.map((i) => `${i.checked ? '[x] ' : ''}${i.closest('label').innerText.trim()}`)); if (role) await d.locator('label').filter({hasText: new RegExp(`^\\s*${role}\\s*$`)}).locator('input[name="userGroupId"]').check();
        const box = d.getByRole('checkbox', {name: 'Include this contributor when identifying authors in lists of publications.'}); o.listedArrives = await box.isChecked(); if (!listed) await box.uncheck(); await snap(`${label}-form`);
        const r = page.waitForResponse((x) => /\/contributors/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null); await d.getByRole('button', {name: 'Save', exact: true}).click(); const a = await r; o.status = a && a.status(); await d.waitFor({state: 'hidden', timeout: T}); await wait(900); o.rows = await rowsNow(); return o;
    }

    try {
        await sect('seed', async (o) => {
            await app.api.bootstrapProbe(app.contextPath); S.t = tag(`u18vk1${RUN}`); const users = (p) => [{username: `${p}mg`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}, {username: `${p}rd`, roles: ['reader']}, {username: `${p}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author'}];
            const mk = async (k, spec) => { const p = `${S.t}${k.toLowerCase()}`; const {context = {}, ...rest} = spec; const r = await app.api.createContext({tag: p, users: users(p), context: {name: `K1 ${k} ${S.t}`, contactName: 'Paula Principal', contactEmail: `principal${p}@mail.test`, ...context}, ...rest}); S[k] = {path: r.path, id: r.contextId}; save(); };
            await mk('F', {});
            const sections = (extra = {}) => (isOMP ? {} : {sections: [{abbrev: 'ONE', title: {en: isOPS ? 'Preprints' : 'Articles', fr_CA: isOPS ? 'Prépublications' : 'Articles FR'}, wordCount: 0, ...extra}]});
            await mk('M', {context: {name: {en: `K1 M ${S.t}`, fr_CA: `K1 M français ${S.t}`}, primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}, ...sections(),
                categories: [{path: 'zeta', title: {en: 'Zeta Category', fr_CA: 'Catégorie zêta'}}, {path: 'alpha', title: {en: 'Alpha Category', fr_CA: 'Catégorie alpha'}}], metadata: {keywords: 'request', subjects: 'request', disciplines: 'request'},
                ...(isOMP ? {series: [{path: 'plain', title: {en: 'Plain Series', fr_CA: 'Série simple'}}, {path: 'prefixed', title: 'Prefixed Series'}]} : {}), ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2024, published: true}]} : {}),
                ...(isOPS ? {customRoles: [{key: 'second', level: 'author', name: 'Commentator', abbrev: 'COM'}]} : {}), enableDois: true, doiPrefix: '10.1234', enabledDoiTypes: ['publication'], doiCreationTime: 'publication',
                plugins: {webfeedplugin: {enabled: true}}, sidebar: ['WebFeedBlockPlugin', 'languagetoggleblockplugin']});
            const one = isOMP ? {} : {sections: [{abbrev: 'ONE', title: 'No Abstract Section', wordCount: 0, abstractsNotRequired: true}]};
            await mk('Q', {...one, ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2024, published: true}]} : {})});
            if (isOJS) await mk('X', {publishingMode: 'subscription', issues: [{volume: 1, number: 1, year: 2024, published: true}]});
            await mk('A', {enableAnnouncements: true, ...(isOJS ? {plugins: {announcementfeedplugin: {enabled: true}, webfeedplugin: {enabled: true}}, sidebar: ['AnnouncementFeedBlockPlugin', 'WebFeedBlockPlugin'], issues: [{volume: 1, number: 1, year: 2024, published: true}]} : {})});
            const sub = async (c, k, spec) => { const r = await app.api.createSubmission({tag: `${S.t}${k}`, context: S[c].path, submitter: `${S[c].path}au`, ...spec}); (S.subs = S.subs || {})[k] = {id: r.submissionId, pub: r.publicationId}; save(); };
            const ready = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}; const issue = isOJS ? {issue: {volume: 1, number: 1, year: 2024}} : {}; S.ready = ready; S.issue = issue;
            const terms = {keywords: {en: ['tides', 'moon', 'Salt & "Pepper"'], fr_CA: ['marées', 'lune']}, subjects: {en: ['zinc', 'acid']}, disciplines: {en: ['Zoology', 'art history']}, categories: ['alpha', 'zeta']}; S.terms = terms;
            await sub('M', 'dated', {...ready, title: `Dated & <i>item</i> ${S.t}`, abstract: 'A plain abstract, as seeded.', published: true, datePublished: '2024-03-05', urlPath: 'dated-path', ...issue, ...(isOMP ? {series: 'prefixed'} : {})});
            await sub('M', 'rich', {...ready, title: {en: `Rich ${S.t}`, fr_CA: `Riche ${S.t}`}, abstract: {en: '<p>Rich <strong>abstract</strong> &amp; more.</p>', fr_CA: '<p>Résumé riche.</p>'}, ...(isOMP ? {series: 'plain', publicationFormats: [{name: 'PDF'}], categories: terms.categories, keywords: terms.keywords} : terms)});
            if (isOMP) await sub('M', 'bare', {...ready, title: `Bare ${S.t}`, abstract: 'A bare abstract.', published: true});
            await sub('Q', 'noabs', {...ready, title: `Abstractless ${S.t}`});
            await sub('A', 'art', {...ready, title: `Article of A ${S.t}`, published: true, ...issue});
            Object.assign(o, {t: S.t, F: S.F, M: S.M, Q: S.Q, X: S.X, A: S.A, subs: S.subs}); note(`K1 [${app.name}] ${RUN}: scratch contexts ${S.t}f/m/q/a${isOJS ? '/x' : ''}; ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id}`).join(' ')}`);
        });
        S.now = null;

        await sect('fresh', async (o) => {
            await manager('F'); await plugins('F'); o.row = await rowInfo('Web Feed Plugin'); o.announcementRow = await rowInfo('Announcement Feed Plugin'); o.rows = (await page.locator('#pluginGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x, 60)); await snap('fresh-plugins');
            await window_('F'); o.window = await formInfo(); await snap('fresh-window'); await win().getByRole('link', {name: 'Cancel', exact: true}).first().click(); await wait(500);
            for (const [slug, tab] of [['context', 'Masthead'], ['context', 'Contact'], ['distribution', 'License'], ['distribution', 'Search Indexing']]) { await settings('F', slug, tab); o[tab] = await fields(); await snap(`fresh-${tab.replace(/\W/g, '')}`); }
            await page.goto('about:blank'); await page.goto(cu('F', '/management/settings/access')); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await page.locator('#roleGridContainer tr.gridRow').first().waitFor({timeout: T}); await wait(800); await snap('fresh-roles');
            o.roles = {}; o.roleLine = flat((await page.locator('#roleGridContainer').innerText()).match(/\d+\s*-\s*\d+\s+of\s+\d+\s+items/)?.[0]);
            for (const name of (await page.locator('#roleGridContainer tr.gridRow [id$="-name"] .label').allInnerTexts()).map((x) => x.trim())) { const r = await openRole(name); if (r.missing) { o.roles[name] = r.missing; continue; } o.roles[name] = r.checked; await page.locator('form#userGroupForm').getByRole('link', {name: 'Cancel', exact: true}).click(); await page.locator('form#userGroupForm').waitFor({state: 'detached', timeout: T}); await wait(500); }
            o.rolesDb = sql(app, `select show_title, count(*) from user_groups where context_id=${S.F.id} group by 1`);
            const r = await feeds('F', 'fresh'); o.feeds = channelOf(r); o.readAt = new Date().toISOString(); o.home = await box(cu('F'));
        });
        async function openRole(name) {
            const row = page.locator('#roleGridContainer tr.gridRow').filter({has: page.locator('[id$="-name"] .label', {hasText: new RegExp(`^\\s*${name}\\s*$`)})}).first(); const id = await row.getAttribute('id'); const line = page.locator(`tr[id="${id}"] + tr`); const edit = line.getByRole('link', {name: 'Edit', exact: true});
            if (!(await edit.isVisible().catch(() => false))) { const x = row.locator('a.show_extras'); if (!(await x.count())) return {missing: 'no arrow in the row'}; await x.click(); await page.waitForTimeout(500); }
            if (!(await edit.isVisible().catch(() => false))) return {missing: 'no "Edit" in the row'}; await edit.click(); const f = page.locator('form#userGroupForm'); await f.locator('input[name="showTitle"]').waitFor({timeout: T}); await wait(500);
            const b = f.getByRole('checkbox', {name: 'Show role title in contributor list', exact: true}); return {checked: (await b.count()) === 1 ? await b.isChecked() : `boxes: ${await b.count()}`, box: b};
        }
        async function box(url, pg = guest.page) { await pg.goto(url); await idle(pg); return pg.evaluate(() => { const b = document.querySelector('.block_web_feed'); return {lang: document.documentElement.lang, blocks: [...document.querySelectorAll('.pkp_block')].map((x) => x.className), box: b ? {heading: b.querySelector('h2, .title')?.innerText.trim(), links: [...b.querySelectorAll('a')].map((a) => `${a.querySelector('img')?.alt} -> ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`)} : null}; }); }

        await sect('newrole', async (o) => {
            await manager('F'); await page.goto('about:blank'); await page.goto(cu('F', '/management/settings/access')); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await page.locator('#roleGridContainer tr.gridRow').first().waitFor({timeout: T}); await wait(800); await page.locator('#roleGridContainer').getByRole('link', {name: 'Create New Role', exact: true}).click();
            const f = page.locator('form#userGroupForm'); const b = f.getByRole('checkbox', {name: 'Show role title in contributor list', exact: true}); await b.waitFor({timeout: T}); await wait(500); const level = f.locator('select[name="roleId"]'); o.levels = {};
            for (const l of (await level.locator('option').allInnerTexts()).map((x) => x.trim())) { await level.selectOption({label: l}); await page.waitForTimeout(400); o.levels[l] = {ticked: await b.isChecked(), enabled: await b.isEnabled()}; if (l === 'Author') await snap('newrole-author'); }
            await f.getByRole('link', {name: 'Cancel', exact: true}).click(); await wait(500);
        });

        await sect('place', async (o) => {
            await manager('F'); await page.goto('about:blank'); await page.goto(cu('F', '/management/settings/website')); await page.locator('#appearance-button').click(); await wait(500); await page.locator('#appearance-setup-button').click(); await wait(800);
            const list = page.locator('.pkpFormField').filter({hasText: 'Sidebar'}).filter({has: page.locator('input[type=checkbox]')}).last(); o.offered = (await list.locator('label').allInnerTexts()).map((x) => flat(x, 80)); await snap('place-before');
            const b = list.getByRole('checkbox', {name: 'Web Feed Plugin'}); o.arrives = await b.isChecked(); await b.check(); o.save = await saveForm(b, 'place'); o.box = await box(cu('F')); await snap('place-home', {}, guest.page);
            for (const [i, t] of FEEDS.entries()) { await guest.page.goto(cu('F')); await idle(guest.page); const r = await readFeed(t, 'place-link', {click: guest.page.locator('.block_web_feed a').nth(i)}); o[t] = {asked: r.asked, status: r.status, mode: r.mode, file: r.file, tab: r.tabTitle, landed: r.landed, shows: r.shows, hops: r.hops}; }
        });

        await sect('channel', async (o) => {
            o.defaults = channelOf(await feeds('M', 'ch0')); const read = async (l) => channelOf(await feeds('M', l));
            await manager('M'); await settings('M', 'distribution', 'Search Indexing'); const desc = page.locator('[id^="searchIndexing-searchDescription-control"]').first(); await desc.fill('K1 search description'); o.s1 = await saveForm(desc, 'ch-indexing'); o.search = await read('ch1');
            await settings('M', 'context', 'Masthead'); const name = page.locator('[id^="masthead-name-control"]').first(); const form = page.locator('form').filter({has: name}).first(); const ini = page.locator('[id^="masthead-acronym-control-en"]').first(); if (!(await ini.inputValue())) await ini.fill('K1M'); await page.locator('[id^="masthead-country-control"]').first().selectOption({label: 'Canada'});
            await rich('masthead-description-control-en', 'K1 summary & more'); if (isOJS) { await page.locator('[id^="masthead-publisherInstitution-control"]').first().fill('K1 Publisher & Sons'); await page.locator('[id^="masthead-onlineIssn-control"]').first().fill('2049-3630'); } if (isOMP) await page.locator('[id^="masthead-publisher-control"]').first().fill('K1 Press Publisher');
            await french(form); o.frenchSummary = await rich('masthead-description-control-fr_CA', 'Résumé K1').catch((e) => flat(e.message, 200)); o.mastheadFields = (await fields()).map((f) => f.label); o.s2 = await saveForm(name, 'ch-masthead'); o.masthead = await read('ch2');
            if (isOJS) { await settings('M', 'context', 'Masthead'); await page.locator('[id^="masthead-printIssn-control"]').first().fill('0378-5955'); o.s3 = await saveForm(name, 'ch-print'); o.print = await read('ch3'); }
            await settings('M', 'context', 'Contact'); o.contactFields = (await fields()).map((f) => f.label); const sup = page.locator('[id^="contact-supportName-control"]').first(); await sup.fill('Sam Support'); await page.locator('[id^="contact-supportEmail-control"]').first().fill('support@mail.test'); o.s4 = await saveForm(sup, 'ch-contact');
            await settings('M', 'distribution', 'License'); const lic = page.locator('input[name="licenseUrl"][value*="by/4.0"]').first(); o.licenses = await page.locator('input[name="licenseUrl"]').evaluateAll((e) => e.map((i) => `${i.closest('label').innerText.trim()} = ${i.value}`)); await lic.check(); await rich('license-licenseTerms-control-en', 'K1 license terms'); await french(page.locator('form').filter({has: lic}).first()); o.frenchTerms = await rich('license-licenseTerms-control-fr_CA', 'Conditions K1').catch((e) => flat(e.message, 200)); o.s5 = await saveForm(lic, 'ch-license'); o.all = await read('ch4');
            o.lastModified = sql(app, `select submission_id, last_modified from submissions where context_id=${S.M.id} and status=3 order by last_modified desc`);
        });

        await sect('items', async (o) => {
            const id = S.subs.rich.id; await manager('M'); await openWf('M', id); await entry('Contributors'); o.before = await rowsNow(); await snap('items-contributors-before'); const second = isOPS ? 'Commentator' : 'Translator';
            o.cara = await contributor({given: 'Cara', family: 'Listed', role: 'Author', listed: false}, 'items-cara'); o.tom = await contributor({given: 'Tom', family: 'Turner', role: second}, 'items-tom'); o.paul = await contributor({given: 'Paul', family: 'Plain', preferred: 'P. Public', role: 'Author'}, 'items-paul'); await snap('items-contributors-after');
            if (isOMP) { await entry('Metadata'); for (const [label, terms] of [['Subjects', S.terms.subjects.en], ['Disciplines', S.terms.disciplines.en]]) { const f = region('primary-items').locator('.pkpFormField').filter({has: page.locator('legend, label').filter({hasText: new RegExp(`^\\s*${label}`)})}).first(); const i = f.locator('input[type="text"], input:not([type])').first(); for (const x of terms) { await i.click(); await i.fill(x); await page.waitForTimeout(700); await page.keyboard.press('Enter'); await page.waitForTimeout(500); } } o.terms = await savePub('items-metadata'); }
            await entry('Metadata'); o.metadataShown = flat(await region('primary-items').innerText(), 900); await snap('items-metadata-page');
            if (isOJS) { await entry('Issue'); await region('primary-items').locator('input[name="pages"]').fill('12-34'); const s = region('primary-items').locator('select[name="issueId"]'); if (await s.count()) await s.selectOption(await s.locator('option').evaluateAll((os) => (os.find((x) => /Vol\. 1 /.test(x.textContent)) || {}).value)); o.pages = await savePub('items-pages'); }
            await entry('Title & Abstract'); o.publish = await publish('items-publish'); o.db = sql(app, `select date_published, last_modified from publications where submission_id=${id}`);
            const r = await feeds('M', 'items'); o.titles = titles(r); o.items = itemsOf(r); o.tags = Object.fromEntries(FEEDS.map((t) => [t, r[t].tags])); o.lastModified = sql(app, `select submission_id, last_modified from submissions where context_id=${S.M.id} and status=3 order by last_modified desc`); o.channelDates = {atom: r.atom.channel.updated, rss2: r.rss2.channel.pubDate};
            o.links = []; for (const i of r.atom.items) { const a = await guest.page.goto(app.url(i.link)); await idle(guest.page); o.links.push({title: i.title, link: i.link, status: a.status(), landed: rel(guest.page.url()), h1: flat(await guest.page.locator('h1').last().innerText().catch(() => null))}); await snap(`items-landing-${o.links.length}`, {}, guest.page); }
            const other = await launch(app); await as('rd', 'M', other.page); const mine = await feeds('M', 'items-reader', {pg: other.page}); o.readerSame = Object.fromEntries(FEEDS.map((t) => [t, mine[t].raw === r[t].raw]));
        });

        await sect('order', async (o) => {
            await manager('M'); await openWf('M', S.subs.rich.id); await entry('Contributors'); await contributors().getByRole('button', {name: 'Order', exact: true}).click(); await wait(500); const up = () => contributors().getByRole('button', {name: /Increase position of Tom/});
            for (let n = 0; n < 2; n++) { await up().click(); await page.waitForTimeout(400); } const s = contributors().getByRole('button', {name: 'Save Order', exact: true}); const r = page.waitForResponse((x) => /saveOrder/.test(x.url()), {timeout: T}).catch(() => null); await s.click(); const a = await r; o.saved = a && a.status(); await wait(1000); o.rows = await rowsNow(); await snap('order-saved');
            const f = await feeds('M', 'order'); o.items = itemsOf(f, /^Rich/); o.titles = titles(f); o.db = sql(app, `select date_published, last_modified from publications where submission_id=${S.subs.rich.id}`);
            const was = itemsOf(f, /^Dated/); await openWf('M', S.subs.dated.id); await entry('Title & Abstract'); o.editTyped = await rich('titleAbstract-abstract-control-en', 'A plain abstract, edited.'); o.edit = await savePub('order-edit-saved'); const e = await feeds('M', 'order-edited'); o.edited = {was, now: itemsOf(e, /^Dated/), titles: titles(e)};
        });

        await sect('version', async (o) => {
            const id = S.subs.rich.id; sql(app, `update publications set date_published='2025-01-15' where submission_id=${id}`); await manager('M'); await openWf('M', id); await entry('Title & Abstract'); await region('controls-right').getByRole('button', {name: 'Create New Version', exact: true}).click(); await wait(900); await snap('version-ask'); await page.locator('[data-cy="dialog"]').last().getByRole('button', {name: 'Yes', exact: true}).click(); await wait(2500);
            await entry('Title & Abstract'); o.typed = await rich('titleAbstract-title-control-en', `Rich second ${S.t}`); o.saved = await savePub('version-title'); const d = await feeds('M', 'version-draft'); o.draft = itemsOf(d, /^Rich/);
            await entry('Title & Abstract'); o.publish = await publish('version-publish'); const p = await feeds('M', 'version-published'); o.published = itemsOf(p, /^Rich/); o.titles = titles(p); o.db = sql(app, `select publication_id, version, status, date_published, last_modified from publications where submission_id=${id} order by 1`);
        });

        await sect('ident', async (o) => {
            await manager('M');
            if (isOMP) { // the second series given a "Prefix" on screen
                await settings('M', 'context', 'Series'); const row = page.locator('#seriesGridContainer tr.gridRow').filter({hasText: 'Prefixed Series'}).first(); await row.locator('a.show_extras').click(); await page.waitForTimeout(500); await page.locator(`tr[id="${await row.getAttribute('id')}"] + tr`).getByRole('link', {name: 'Edit', exact: true}).click();
                const f = page.locator('form#seriesForm'); await f.locator('input[name="prefix[en]"]').waitFor({timeout: T}); await wait(1500); await f.locator('input[name="prefix[en]"]').fill('The'); await snap('ident-series'); const r = page.waitForResponse((x) => /update-series/i.test(x.url()), {timeout: T}).catch(() => null); await f.getByRole('button', {name: /^(Save|OK)$/}).click(); const a = await r; o.prefix = a && a.status(); await wait(1000);
            }
            const plain = await feeds('M', 'ident-unticked'); o.unticked = itemsOf(plain); o.window = await setWindow('M', 'ident-on', {identifiers: true}); const r = await feeds('M', 'ident-on'); o.on = itemsOf(r);
            await settings('M', 'context', 'Categories'); const g = page.locator('#categoriesContainer'); const rows = async () => (await g.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 60)); o.categoriesBefore = await rows(); await snap('ident-categories-before'); await g.locator('a.pkp_linkaction_orderItems').click(); await wait(600);
            const from = await g.locator('tr.gridRow').filter({hasText: 'Alpha Category'}).boundingBox(); const to = await g.locator('tr.gridRow').filter({hasText: 'Zeta Category'}).boundingBox(); const {mouse} = page; await mouse.move(from.x + 60, from.y + from.height / 2); await mouse.down(); await mouse.move(from.x + 60, from.y + from.height / 2 - 8, {steps: 5}); await mouse.move(to.x + 60, to.y + 4, {steps: 25}); await mouse.move(to.x + 61, to.y + 3, {steps: 3}); await mouse.up(); await wait(500);
            const sv = page.waitForResponse((x) => /save-sequence/.test(x.url()), {timeout: T}).catch(() => null); await g.getByRole('link', {name: 'Done', exact: true}).click(); const a = await sv; o.orderSave = a && a.status(); await settings('M', 'context', 'Categories'); o.categoriesAfter = await rows(); await snap('ident-categories-after'); o.reordered = itemsOf(await feeds('M', 'ident-reordered'), /^Rich/);
            if (isOMP) {
                await openWf('M', S.subs.rich.id); await entry('Publication Formats'); const row = region('primary-items').locator('tr.gridRow').filter({hasText: 'PDF'}).first(); await row.locator('a.show_extras').first().click(); await page.waitForTimeout(600); await page.locator(`tr[id="${await row.getAttribute('id')}"] + tr`).getByRole('link', {name: /^\s*Edit/}).first().click(); await win().getByRole('tab', {name: 'Metadata', exact: true}).click(); await wait(1200);
                const add = page.getByRole('link', {name: 'Add Code', exact: true}); o.addCode = await add.count(); await add.first().click(); const f = page.locator('form[id*="dentificationCode"]').last(); await f.locator('input[name="value"]').waitFor({timeout: T}); await f.locator('select').first().selectOption({label: 'ISBN-13 (15)'}); await f.locator('input[name="value"]').fill('9780306406157'); await snap('ident-isbn-form'); const q = page.waitForResponse((x) => /identification-code/i.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null); await f.getByRole('button', {name: /^(Save|OK)$/}).click(); const b = await q; o.isbnSaved = b && b.status(); await wait(1200); await snap('ident-isbn-saved');
                const i = await feeds('M', 'ident-isbn'); o.isbn = Object.fromEntries(FEEDS.map((t) => [t, /9780306406157|ISBN/i.test(i[t].raw)])); await guest.page.goto(app.url(i.atom.items.find((x) => /^Rich/.test(x.title)).link)); o.isbnOnPage = /9780306406157|978-0-306-40615-7/.test(await guest.page.locator('body').innerText()); await snap('ident-isbn-page', {}, guest.page);
            }
        });

        await sect('french', async (o) => {
            const v = await launch(app); const p = v.page; o.english = await box(cu('M', '', ''), p); o.englishAt = rel(p.url()); const l = p.locator('.block_language a').filter({hasText: /fran/i}).first(); await loc(p, 'the Language block: French', l); const href = await l.getAttribute('href'); o.href = rel(href);
            await p.goto(app.url(rel(href)).replace(/source=127\.0\.0\.1(:\d+)?/, `source=127.0.0.1%3A${new URL(app.baseURL).port}`)).catch((e) => { o.err = flat(e.message, 160); }); await idle(p); o.landed = rel(p.url()); o.french = await box(cu('M', '', ''), p); o.frenchAt = rel(p.url()); await snap('french-home', {}, p);
            o.fromBox = {}; for (const [i, t] of FEEDS.entries()) { await p.goto(cu('M', '', '')); await idle(p); const r = await readFeed(t, 'french-box', {click: p.locator('.block_web_feed a').nth(i), pg: p}); o.fromBox[t] = {asked: r.asked, status: r.status, channel: r.channel, items: r.items && r.items.map(({tags, ...x}) => x)}; }
            const bare = await feeds('M', 'french-bare', {pg: p}); o.bare = Object.fromEntries(FEEDS.map((t) => [t, {hops: bare[t].hops, titles: bare[t].items.map((x) => x.title)}])); const other = await launch(app); const typed = await feeds('M', 'french-address', {loc_: 'fr_CA', pg: other.page}); o.typed = Object.fromEntries(FEEDS.map((t) => [t, {channel: typed[t].channel, titles: typed[t].items.map((x) => x.title)}]));
            const f = await launch(app, {locale: 'fr-CA'}); const pref = await feeds('M', 'french-browser', {pg: f.page}); o.browser = Object.fromEntries(FEEDS.map((t) => [t, {hops: pref[t].hops, titles: pref[t].items.map((x) => x.title)}]));
        });

        await sect('roles', async (o) => {
            const tick = async (r, to, l, x) => { await r.box.setChecked(to); await snap(`${l}-window`); const q = page.waitForResponse((y) => /update-user-group/.test(y.url()), {timeout: T}).catch(() => null); await page.locator('form#userGroupForm').getByRole('button', {name: 'OK', exact: true}).click(); const a = await q; x.saved = a && a.status(); await wait(1200); await snap(`${l}-saved`); };
            const toRoles = async () => { await page.goto('about:blank'); await page.goto(cu('M', '/management/settings/access')); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await page.locator('#roleGridContainer tr.gridRow').first().waitFor({timeout: T}); await wait(800); };
            const line = async (l) => { const r = await feeds('M', l); return {creator: itemsOf(r, /^Rich/).rss2.map((i) => i.creator), others: itemsOf(r, /^(Dated|Bare)/).rss2.map((i) => i.creator), atom: itemsOf(r, /^Rich/).atom.map((i) => i.authors)}; }; await manager('M');
            if (isOPS) { await toRoles(); const r = await openRole('Commentator'); o.second = {arrives: r.checked}; await tick(r, true, 'roles-second', o.second); } // a role added by the seed
            o.ticked = await line('roles-0');
            for (const [n, name] of ['Author', isOPS ? 'Commentator' : 'Translator'].entries()) { await toRoles();
                const r = await openRole(name); const x = {arrives: r.checked || r.missing}; if (r.box) { await loc(page, 'the role window: "Show role title in contributor list"', r.box); await tick(r, false, `roles-${n}`, x); const again = await openRole(name); x.reopened = again.checked || again.missing; } x.line = await line(`roles-${n + 1}`); o[name] = x; }
        });

        await sect('identoff', async (o) => { await manager('M'); o.window = await setWindow('M', 'ident-off', {identifiers: false}); o.off = itemsOf(await feeds('M', 'ident-off')); });

        await sect('noabs', async (o) => {
            const id = S.subs.noabs.id; await manager('Q'); await openWf('Q', id); await entry('Title & Abstract'); o.cleared = await rich('titleAbstract-abstract-control-en', ''); o.saved = await savePub('noabs-saved').catch((e) => flat(e.message, 200)); o.db = sql(app, `select locale, setting_value from publication_settings where publication_id=${S.subs.noabs.pub} and setting_name='abstract'`);
            await openWf('Q', id); await entry('Contributors'); await contributors().getByRole('button', {name: 'Add Contributor', exact: true}).click(); const d = page.getByRole('dialog', {name: 'Add Contributor'}); await d.locator('input[name^="givenName"]').first().waitFor({timeout: T}); await wait(500); o.roleChoices = await d.locator('input[name="userGroupId"]').evaluateAll((e) => e.map((i) => `${i.getClientRects().length ? '' : '(not shown) '}${(i.closest('label') || {}).innerText}`)); await snap('noabs-contributor-form');
            await openWf('Q', id); await entry('Title & Abstract'); o.publish = await publish('noabs-publish'); o.unticked = itemsOf(await feeds('Q', 'noabs-unticked')); o.window = (await setWindow('Q', 'noabs-on', {identifiers: true})).ok; o.ticked = itemsOf(await feeds('Q', 'noabs-ticked'));
        });

        if (isOJS) await sect('access', async (o) => {
            await manager('X'); await settings('X', 'distribution', 'License'); const lic = page.locator('input[name="licenseUrl"][value*="by/4.0"]').first(); await lic.check(); o.license = await saveForm(lic, 'access-license');
            for (const k of ['open', 'closed']) { const r = await app.api.createSubmission({tag: `${S.t}${k}`, context: S.X.path, submitter: `${S.X.path}au`, title: `${k} ${S.t}`, ...S.ready, published: true, ...S.issue}); S.subs[k] = {id: r.submissionId}; } save();
            o.before = itemsOf(await feeds('X', 'access-before')); await page.goto('about:blank'); await page.goto(cu('X', '/manageIssues')); await page.getByRole('tab', {name: 'Back Issues', exact: true}).click(); await wait(1000); const row = page.locator('tr.gridRow:visible').filter({hasText: 'Vol. 1'}).first(); await row.locator('a.show_extras').click(); await page.waitForTimeout(500); await page.locator(`tr[id="${await row.getAttribute('id')}"] + tr`).getByRole('link', {name: 'Edit', exact: true}).click(); await wait(1500);
            o.toc = flat(await win().innerText(), 900); await snap('access-toc'); const art = win().locator('tr.gridRow').filter({hasText: `open ${S.t}`}).first(); const b = art.locator('input[type=checkbox]').first(); await loc(page, 'Issue › Table of Contents: an article\'s "Open Access" box', b); o.arrives = await b.isChecked(); const q = page.waitForResponse((x) => /toc-grid/.test(x.url()) && !/fetch/.test(x.url()), {timeout: T}).catch(() => null); await b.click(); const a = await q; o.ticked = a && `${a.status()} ${rel(a.url()).slice(0, 160)}`; await wait(1000); await snap('access-toc-ticked'); o.after = itemsOf(await feeds('X', 'access-after'));
            o.window = (await setWindow('X', 'access-issue', {issue: true})).ok; o.issue = channelOf(await feeds('X', 'access-issue')); o.issueDate = sql(app, `select date_published from issues where journal_id=${S.X.id}`);
        });

        if (isOJS) await sect('toc', async (o) => {
            for (const c of ['M', 'X']) { await manager(c); await page.goto('about:blank'); await page.goto(cu(c, '/manageIssues')); await page.getByRole('tab', {name: 'Back Issues', exact: true}).click(); await wait(1000); const row = page.locator('tr.gridRow:visible').filter({hasText: 'Vol. 1'}).first(); await row.locator('a.show_extras').click(); await page.waitForTimeout(500); await page.locator(`tr[id="${await row.getAttribute('id')}"] + tr`).getByRole('link', {name: 'Edit', exact: true}).click(); await wait(1500);
                await win().locator('tr.gridRow').first().waitFor({timeout: T}); o[c] = {heads: (await win().locator('th').allInnerTexts()).map((x) => flat(x, 40)), openAccess: await win().getByText('Open Access', {exact: true}).count(), rows: await win().locator('tr.gridRow').count()}; await snap(`toc-${c}`); }
        });

        await sect('announce', async (o) => {
            await manager('A'); await plugins('A'); o.row = await rowInfo('Announcement Feed Plugin'); o.web = await rowInfo('Web Feed Plugin'); await snap('announce-plugins'); o.home = await box(cu('A')); o.homeText = flat(await guest.page.locator('.pkp_structure_sidebar').innerText().catch(() => null)); o.links = await guest.page.locator('.pkp_structure_sidebar a').evaluateAll((e) => e.map((a) => `${a.querySelector('img')?.alt || a.innerText} -> ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`)); await snap('announce-home', {}, guest.page);
            await page.goto('about:blank'); await page.goto(cu('A', '/management/settings/announcements')); await wait(900); await page.getByRole('button', {name: 'Add Announcement', exact: true}).click(); await wait(900); await page.locator('input[name^="title"]').first().fill(`News of A ${S.t}`); await win().getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1800); await snap('announce-added');
            for (const t of FEEDS) { const u = cu('A', `/gateway/plugin/AnnouncementFeedGatewayPlugin/${t}`); const r = await readFeed(t, 'announce-ann', {url: u}); o[t] = {status: r.status, landed: r.landed, tab: r.tabTitle, items: (r.items || []).map((i) => i.title), shows: r.shows}; }
            o.web3 = titles(await feeds('A', 'announce-web'));
        });

        await sect('leave', async (o) => {
            await manager('M'); await settings('M', 'distribution', 'Search Indexing'); const d = page.locator('[id^="searchIndexing-searchDescription-control"]').first(); await d.fill('K1 not saved'); await page.getByRole('tab', {name: 'License', exact: true}).first().click(); await wait(600); await snap('leave-license-tab'); await page.getByRole('tab', {name: 'Search Indexing', exact: true}).first().click(); await wait(600); o.back = await d.inputValue(); await page.goto(cu('M', '/dashboard/editorial')); await wait(500); await settings('M', 'distribution', 'Search Indexing'); o.afterLeaving = await d.inputValue(); await snap('leave-after');
            await window_('M'); await win().locator('input[name="recentItems"]').fill('9'); await win().locator('input[name="recentItems"]').blur(); await win().locator('h1, h2').first().click(); await win().getByRole('button', {name: 'Close', exact: true}).first().click(); await wait(800); await snap('leave-window'); await window_('M'); o.number = (await formInfo()).controls.find((c) => c.name === 'recentItems').value;
        });
    } finally { await signOut(page).catch(() => {}); await close(); }
});
