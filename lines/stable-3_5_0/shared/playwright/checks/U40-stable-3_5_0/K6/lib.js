// Helpers of k6.js beside this file (U40 on stable-3_5_0, chunk K6), cut from K5's lib.js: the slot's app lock, one scratch
// context with English and French (Canada), one recorded browser per part, the workflow panel read as data, the publish
// windows, "Permissions & Disclosure", "Metadata"'s statement, Settings › Distribution › "License" (its "License Terms"
// too), and an item's public page read as data by a signed-out or signed-in reader, with every request it sends to a host
// other than the install. Requiring it runs nothing.
const path = require('path');
const {spawn} = require('child_process');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, outFile} = require('../../../probe');

const LINE = path.join(__dirname, '../../../../..');
const ROOT = path.join(LINE, '../..');
const STEP = process.env.STEP ? new RegExp(process.env.STEP) : null;
const T = 45_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 300) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php/, '');

// ---- the slot's shared app lock, given up between screens
const HOLD = 150;
let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    if (holder) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const breathe = async () => { if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } };

/** The workflow panel as data; `others` are the windows and dialogs standing over it. */
const wfRead = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const t = (e) => (e ? (e.innerText || '').trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => t(d).slice(0, 500));
    if (!root) return {panel: false, others, body: t(document.body).slice(0, 300)};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => (t(b) || b.getAttribute('aria-label') || '') + (b.disabled ? ' (greyed)' : '')).filter(Boolean) : null);
    const prim = q('primary-items');
    const menu = {}; let g = '(none)';
    for (const a of root.querySelectorAll('nav a')) { const x = (a.textContent || '').trim().replace(/\s+/g, ' '); if (!/!px-(7|9|10|12)\b/.test(a.className)) { g = x; menu[g] = []; } else (menu[g] = menu[g] || []).push(x); }
    const saves = prim ? [...prim.querySelectorAll('button')].filter((b) => vis(b) && t(b) === 'Save') : [];
    const text = t(root) || '';
    const le = [...root.querySelectorAll('span, div, p')].filter((e) => vis(e) && /^Current Submission Language:/.test(t(e) || '')).pop(); const lb = le ? (le.children.length ? le : le.parentElement) : null;
    return {panel: true, lang: lb ? t(lb) : null, change: lb ? [...root.querySelectorAll('button, a')].filter((x) => vis(x) && t(x) === 'Change').length : 0, header: t(header), headerButtons: btns(header), heading: t(root.querySelector('.pkp-modal-scroll-container h2')), menu,
        left: t(q('controls-left')), right: btns(q('controls-right')), save: saves.length ? (saves[saves.length - 1].disabled ? 'greyed' : 'enabled') : 'absent',
        banner: (text.match(/(Warning:[^.]*\.[^.]*\.|This version has been (published|posted)[^.]*\.)/i) || [])[0] || null, noAccess: /You don't currently have access to that stage of the workflow\./.test(text),
        primary: prim ? t(prim).slice(0, 500) : null, others};
}).catch((e) => ({error: String(e.message).slice(0, 200)}));


function harness(app) {
    appName = app.name;
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const RUN = process.env.PROBE_RUN || 'r0';
    const WORD = isOPS ? 'Preprint' : 'Publication';
    const W = isOPS ? {publish: 'Post', unpublish: 'Unpost'} : {publish: isOJS ? 'Schedule For Publication' : 'Publish', unpublish: 'Unpublish'};
    const ROLE = isOPS ? {mgr: 'Preprint Server manager', se: 'Moderator', eb: 'Editorial Board Member', au: 'Author'}
        : {mgr: isOMP ? 'Press manager' : 'Journal manager', ed: isOMP ? 'Press editor' : 'Journal editor', pe: 'Production editor', se: isOMP ? 'Series editor' : 'Section editor', ge: 'Guest editor', ce: 'Copyeditor', le: 'Layout Editor', pr: 'Proofreader', fc: 'Funding coordinator', au: 'Author', tr: 'Translator'};
    const toProd = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    const toCopy = isOPS ? {} : {decisions: ['skipExternalReview']};
    const PROD = 'workflow_5';
    const issue1 = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {};

    /** A scratch context: people is {key: [roles]}; {t, u(key), name(key), sub()}. */
    async function context(letter, people, extra = {}) {
        const t = tag(`u40vk6${letter}`); const {context: c = {}, users = [], ...rest} = extra;
        const cap = (k) => k[0].toUpperCase() + k.slice(1);
        const r = await app.api.createContext({tag: t, context: {primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA'], name: `K6 ${letter} ${t}`, acronym: 'KSX', contactName: 'Connie Contact', contactEmail: `${t}c@mail.test`, ...c},
            users: [...Object.entries(people).map(([k, roles]) => ({username: `${t}${k}`, roles, givenName: cap(k), familyName: 'Probe'})), ...users],
            metadata: {coverage: 'enable', keywords: 'enable', dataAvailability: 'enable'},
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]} : {}), ...rest});
        const C = {t, id: r.contextId, u: (k) => (k === 'admin' ? 'admin' : `${t}${k}`), name: (k) => `${cap(k)} Probe`};
        C.p = (k, role, o = {}) => ({username: C.u(k), role, ...o});
        C.sub = async (key, spec = {}) => { const {by = 'alice', ...x} = spec; const s = await app.api.createSubmission({tag: `${t}${key.toLowerCase()}`, context: t, submitter: C.u(by), title: `K6 ${key} ${t}`, ...x}); return {id: s.submissionId, pub: s.publicationId, key, title: `K6 ${key} ${t}`}; };
        return C;
    }

    // ------------------------------------------------------------------- "Permissions & Disclosure", the License tab, Tools › "Permissions"
    const FR = 'French (Canada)';
    const PD = 'Permissions & Disclosure';
    const CC = {BY: 'https://creativecommons.org/licenses/by/4.0', SA: 'https://creativecommons.org/licenses/by-sa/4.0', NC: 'https://creativecommons.org/licenses/by-nc/4.0'};
    const VIEW = isOMP ? 'catalog/book' : isOPS ? 'preprint/view' : 'article/view';
    /** Every visible field of the open form: {name: '"value" locked|open [buttons] — description !! error'}. */
    const fields = (page) => page.evaluate(() => {
        const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'); const t = (e) => (e ? (e.innerText || '').trim().replace(/\s+/g, ' ') : null);
        const root = document.querySelector('[data-cy="workflow-primary-items"]'); if (!root) return null; const o = {};
        for (const f of [...root.querySelectorAll('.pkpFormField')].filter(vis)) for (const i of [...f.querySelectorAll('input:not([type="hidden"]):not([type="submit"])')].filter(vis)) {
            const d = f.querySelector('.pkpFormField__description'); const e = f.querySelector('.pkpFieldError'); const b = [...f.querySelectorAll('button')].filter(vis).map(t).filter(Boolean); const a = d ? [...d.querySelectorAll('a')].map((x) => x.getAttribute('href')) : [];
            o[i.name] = `"${i.value}" ${i.disabled ? 'locked' : 'open'}${b.length ? ` [${b.join('|')}]` : ''} {${t(f.querySelector('label, legend'))}}${d ? ` — ${t(d)}` : ''}${a.length ? ` <${a.join(' ')}>` : ''}${e ? ` !! ${t(e)}` : ''}`;
        }
        return o;
    });
    function more(k) {
        const {page} = k;
        k.fields = () => fields(page);
        k.formUp = () => page.locator('[data-cy="workflow-primary-items"] input[name="copyrightYear"]').waitFor({timeout: T}).then(() => sleep(500));
        /** The page opened by its address and the side menu's entry: its fields, "Save" and the banner. */
        k.pd = async (C, s, label, {view = 'editorial', version = null, snap = true} = {}) => {
            await k.open(C, s, {view}); await k.okAll(); if (!(await k.press(PD))) return {none: 'no entry', menu: (await wfRead(page)).menu};
            if (version) await k.choose(version); await k.formUp(); const i = snap ? (await k.snap(label)).i : await wfRead(page); return {...(await fields(page)), save: i.save, left: i.left, ...(i.banner ? {banner: i.banner} : {})};
        };
        const field = (name) => k.region('primary-items').locator('.pkpFormField').filter({has: page.locator(`input[name="${name}"]`)}).first();
        k.input = (name) => k.region('primary-items').locator(`input[name="${name}"]`).first();
        k.unlock = async (name) => { await field(name).getByRole('button', {name: 'Override', exact: true}).click(); await sleep(350); return (await fields(page))[name]; };
        /** A value typed into a field, "Override" pressed first where the field is locked. */
        k.put = async (name, value) => { const o = {}; if (await k.input(name).isDisabled()) o.unlocked = await k.unlock(name); await k.input(name).fill(value); await sleep(200); return o; };
        /** "Save" alone pressed: the request, its answer, the footer, the notices and the fields right after it. */
        k.pdSave = async () => {
            if (!(await k.saveBtn().isEnabled())) return {pressed: false}; const w = page.waitForResponse((r) => /\/publications\/\d+(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null); const n = k.mark();
            await k.saveBtn().click(); const r = await w; const o = {answer: r ? r.status() : 'no request', payload: r ? flat(decodeURIComponent((r.request().postData() || '').replace(/\+/g, ' ')), 400) : null}; if (r && r.status() >= 400) o.body = flat(await r.text().catch(() => null), 400);
            if (r && r.status() < 400) await page.locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 8000}).catch(() => {}); else await sleep(700);
            o.footer = flat(await k.region('primary-items').locator('.pkpFormPage__footer').first().innerText().catch(() => null), 260); o.notices = (await page.locator('.app__notifications .pkpNotification').allInnerTexts()).map((x) => flat(x)); await k.wait(300); return {...o, fields: await fields(page), ...k.since(n)};
        };
        k.french = async () => { await k.region('primary-items').locator('.pkpFormLocales').getByRole('button', {name: /^French/}).first().click(); await sleep(700); return fields(page); };
        /** What stands stored: evidence beside the screen. */
        k.stored = (s) => sql(app, `select p.publication_id, p.status, p.date_published, (select string_agg(ps.setting_name || '[' || coalesce(ps.locale, '') || ']=' || coalesce(ps.setting_value, 'NULL'), ' ; ' order by ps.setting_name, ps.locale) from publication_settings ps where ps.publication_id = p.publication_id and ps.setting_name in ('copyrightHolder', 'copyrightYear', 'licenseUrl', 'chapterLicenseUrl')) from publications p where p.submission_id = ${s.id} order by 1`).split('\n').filter(Boolean);
        /** Settings › Distribution › "License" opened. */
        k.licenseTab = async (C, {lang = 'en'} = {}) => { await page.goto('about:blank'); await page.goto(app.url(`/index.php/${C.t}/${lang}/management/settings/distribution`)); await idle(page); const b = page.locator('#license-button'); if (await b.count()) await b.click(); await page.locator('input[name="copyrightHolderType"]').first().waitFor({timeout: T}); await k.wait(500); };
        const licForm = () => page.locator('form').filter({has: page.locator('input[name="copyrightHolderType"]')}).first();
        k.licenseRead = () => licForm().evaluate((f) => { const vis = (e) => e.getClientRects().length > 0; const t = (e) => (e.innerText || '').trim().replace(/\s+/g, ' '); return {on: [...f.querySelectorAll('input[type="radio"]')].filter((r) => r.checked).map((r) => `${r.name}: ${t(r.closest('label'))}`), choices: [...f.querySelectorAll('input[type="radio"]')].map((r) => t(r.closest('label'))), boxes: Object.fromEntries([...f.querySelectorAll('input[type="text"]')].filter(vis).map((i) => [i.name || '(other license url)', i.value])), heads: [...f.querySelectorAll('legend, .pkpFormFieldLabel')].filter(vis).map(t)}; });
        /** The tab filled in and saved: holder 'author' | 'context' | 'other', other {locale: text}, url (an address, or '' for none), basis 'issue' | 'submission' {OJS}. */
        k.license = async (C, label, {holder, other, url, basis, terms} = {}) => {
            await k.licenseTab(C); const f = licForm();
            if (holder) await f.locator(`input[name="copyrightHolderType"][value="${holder}"]`).check();
            if (other) for (const [l, v] of Object.entries(other)) { if (l !== 'en' && !(await f.locator(`input[name="copyrightHolderOther-${l}"]`).isVisible().catch(() => false))) { await f.locator('.pkpFormLocales').getByRole('button', {name: /^French/}).first().click(); await sleep(600); } await f.locator(`input[name="copyrightHolderOther-${l}"]`).fill(v); }
            if (url !== undefined) { const r = f.locator(`input[name="licenseUrl"][value="${url}"]`); if (url && (await r.count())) await r.check(); else { const o = f.locator('label').filter({hasText: 'Other license URL'}); await o.locator('input[type="radio"]').check(); await o.locator('input[type="text"]').fill(url); } }
            if (basis) await f.locator(`input[name="copyrightYearBasis"][value="${basis}"]`).check();
            if (terms) for (const [l, v] of Object.entries(terms)) { if (l !== 'en') { const id = `license-licenseTerms-control-${l}_ifr`; if (!(await page.locator(`[id="${id}"]`).isVisible().catch(() => false))) { await f.locator('.pkpFormLocales').getByRole('button', {name: /^French/}).first().click(); await sleep(700); } } await k.termsType(v, l); }
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 20_000}).catch(() => null); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await sleep(900); await idle(page); const o = {answer: r ? r.status() : 'no request', now: await k.licenseRead()}; delete o.now.choices; delete o.now.heads; if (label) await k.snap(label); return o;
        };
        k.licForm = licForm;
        // "License Terms": the box emptied and typed into with real keys; its stored-to-be HTML
        const termsBody = (l) => page.frameLocator(`[id="license-licenseTerms-control-${l}_ifr"]`).locator('body');
        k.termsReady = async (l = 'en') => { const id = `license-licenseTerms-control-${l}`; await page.waitForFunction((x) => { const e = window.tinymce && window.tinymce.get(x); return e && e.initialized; }, id, {timeout: T}); };
        k.termsHtml = async (l = 'en') => { await k.termsReady(l); return page.evaluate((x) => window.tinymce.get(x).getContent(), `license-licenseTerms-control-${l}`); };
        k.termsType = async (text, l = 'en', {append = false} = {}) => { await k.termsReady(l); const b = termsBody(l); await b.click(); if (append) await b.press('ControlOrMeta+End'); else { await b.press('ControlOrMeta+a'); await b.press('Delete'); } if (text) await b.pressSequentially(text); await sleep(300); return k.termsHtml(l); };
        /** "Save" of the License tab alone pressed. */
        k.licSave = async () => { const f = licForm(); const m = k.mark(); const b = f.getByRole('button', {name: 'Save', exact: true}); if (await b.isDisabled()) return {pressed: false}; const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null); await b.click(); const r = await w; const seen = new Set(); for (let i = 0; i < 5; i++) { for (const x of await page.locator('.app__notifications .pkpNotification').allInnerTexts()) seen.add(flat(x)); await sleep(250); } const o = {answer: r ? r.status() : 'no request', said: flat(await f.locator('.pkpFormPage__footer').first().innerText().catch(() => null), 300), errors: (await f.locator('.pkpFieldError').allInnerTexts()).map((x) => flat(x)), notices: [...seen], save: (await b.isDisabled()) ? 'greyed' : 'enabled'}; if (r && r.status() >= 400) o.body = flat(await r.text().catch(() => null)); await idle(page); return {...o, ...k.since(m)}; };
        /** What the open public page holds: the blocks in question, their order among the page's headed items, outside images. */
        const landing = (p) => p.evaluate(() => {
            const t = (e) => (e.innerText || '').trim().replace(/\s+/g, ' '); const SEL = '.item.copyright, .item.license, .item.dataAvailability, .item.fundingStatement, .item.funders';
            const blocks = [...document.querySelectorAll(SEL)].map((e) => ({cls: e.className, heads: [...e.querySelectorAll('h1,h2,h3')].map(t), text: t(e).slice(0, 500), links: [...e.querySelectorAll('a')].map((a) => `${t(a) || '(image)'} → ${a.getAttribute('href')}`), imgs: [...e.querySelectorAll('img')].map((i) => ({src: i.getAttribute('src'), alt: i.alt, shown: i.complete && i.naturalWidth > 0, box: [i.clientWidth, i.clientHeight]})), inner: e.innerHTML.replace(/\s+/g, ' ').trim().slice(0, 900)}));
            const all = document.body.innerText;
            return {h1: [...document.querySelectorAll('h1')].map(t).pop(), order: [...document.querySelectorAll('.item, .cmp_notification')].filter((e) => !e.parentElement.closest('.item')).map((e) => `${e.className.replace(/^item /, '')}: ${t(e).slice(0, 40)}`), blocks, copyrightLines: all.split('\n').map((x) => x.trim()).filter((x) => /Copyright \(c\)/.test(x)), funding: /Funding (Statement|Information|Data)|Funder/i.test(all), raw: (document.documentElement.outerHTML.match(/##[\w.]+##/g) || []).slice(0, 6), rights: [...document.querySelectorAll('meta[name="DC.Rights"]')].map((m) => m.content), authors: [...document.querySelectorAll('.authors .name, .author .name')].map(t)};
        });
        const outside = (u) => !/^https?:\/\/127\.0\.0\.1/.test(u) && /^https?:/.test(u);
        /** A reader's browser: signed out, or signed in as `u`; `net` lists what it sends to other hosts, `block` refuses them. A navigation outward is answered by a stub page. */
        k.browser = async (C, u = null, {block = false} = {}) => {
            const b = await launch(app); const net = []; const c = b.page.context();
            await c.route((x) => outside(String(x)), async (r) => { const q = r.request(); if (block) { net.push(`refused ${q.url()}`); return r.abort('internetdisconnected'); } if (q.isNavigationRequest()) { net.push(`opened ${q.url()}`); return r.fulfill({status: 200, contentType: 'text/html', body: '<h1>stub</h1>'}); } return r.continue(); });
            c.on('response', (r) => { if (outside(r.url()) && !r.request().isNavigationRequest()) net.push(`${r.status()} ${r.request().resourceType()} ${r.url()}${r.fromServiceWorker() ? ' (sw)' : ''}${r.headers().location ? ` → ${r.headers().location}` : ''}`); });
            c.on('requestfailed', (q) => { if (outside(q.url())) net.push(`failed ${q.url()} ${(q.failure() || {}).errorText}`); });
            if (u) await signIn(b.page, C.u(u), {contextPath: C.t}); return {...b, net, who: u || 'guest'};
        };
        /** The published item opened by its address: by the part's signed-out browser, or the one given. */
        k.reader = async (C, s, label, {lang = 'en', browser = null, path: sub = ''} = {}) => {
            if (!browser && !k.guest) k.guest = await k.browser(C); const g = browser || k.guest; const n = g.net.length; const r = await g.page.goto(app.url(`/index.php/${C.t}/${lang}/${VIEW}/${s.id}${sub}`)); await idle(g.page); await sleep(500); const o = await landing(g.page); o.net = g.net.slice(n);
            if (label) { const nm = `${name(k)}-reader-${slug(label)}${lang === 'en' ? '' : `-${lang}`}`; record(nm, {...(await screen(g.page)), extra: o}); await shot(g.page, nm).catch(() => {}); } await breathe(); return {http: r.status(), ...o};
        };
        k.landing = landing;
        /** "Metadata" › "Data Availability Statement": typed over in one language and saved. */
        k.statement = async (C, s, text, l = 'en') => {
            await k.open(C, s); await k.okAll(); await k.press('Metadata'); const id = `metadata-dataAvailability-control-${l}`; const box = page.locator(`[id="${id}_ifr"]`); await page.locator('[id="metadata-dataAvailability-control-en_ifr"]').waitFor({timeout: T}); await sleep(500);
            if (!(await box.isVisible().catch(() => false))) { await k.region('primary-items').locator('.pkpFormLocales').getByRole('button', {name: /^French/}).first().click(); await box.waitFor({timeout: T}); await sleep(500); }
            await page.waitForFunction((x) => { const e = window.tinymce.get(x); return e && e.initialized; }, id, {timeout: T}); const b = page.frameLocator(`[id="${id}_ifr"]`).locator('body'); await b.click(); await b.press('ControlOrMeta+a'); await b.press('Delete'); if (text) await b.pressSequentially(text); await sleep(300); return k.save();
        };
        k.newBrowser = async (C, u) => { const b = await launch(app); await signIn(b.page, C.u(u), {contextPath: C.t}); await idle(b.page); return b; };
    }
    const name = (k) => k.F.part;

    async function part(name, fn) {
        if (process.env.PART && !process.env.PART.split(',').includes(name)) return;
        const F = {part: name, startedAt: new Date().toISOString(), failed: {}}; const file = `${name}-facts${STEP ? '-steps' : ''}`;
        await take();
        const {page, close} = await launch(app);
        const asked = [], bad = [], errors = [], sent = []; let who = null, answer = 'accept';
        page.on('dialog', async (d) => { asked.push(`${d.type()}: ${flat(d.message(), 160)}`); if (answer === 'accept' || d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {}); });
        page.on('pageerror', (e) => errors.push(`pageerror ${flat(e.message, 200)}`));
        page.on('response', (r) => { const q = r.request(); if (r.status() >= 400) bad.push(`${r.status()} ${q.method()} ${rel(r.url()).slice(0, 160)}`); if (q.method() !== 'GET' && /\/api\//.test(r.url())) sent.push(`${r.status()} ${q.headers()['x-http-method-override'] || q.method()} ${rel(r.url()).replace(/^.*\/api\/v1/, '').slice(0, 90)}`); });
        const mark = () => ({a: asked.length, b: bad.length, e: errors.length, s: sent.length});
        const since = (m) => { const o = {}; for (const [k, l, n] of [['asked', asked, m.a], ['bad', bad, m.b], ['errors', errors, m.e], ['sent', sent, m.s]]) if (l.length > n) o[k] = l.slice(n); return o; };
        const k = {page, F, mark, since, answer: (x) => { answer = x; }, forget: () => { who = null; }};
        k.snap = async (label, extra) => { let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message)}; } const i = await wfRead(page); record(`${name}-${slug(label)}`, {...s, info: i, ...(extra ? {extra} : {})}); await shot(page, `${name}-${slug(label)}`).catch(() => {}); await breathe(); return {i, s}; };
        k.step = async (label, f) => {
            if (STEP && !STEP.test(label) && !/^seed/.test(label)) return undefined;
            try { const v = await f(); if (v !== undefined) F[label] = v; console.log(`[${app.name} ${RUN} ${name}] ${label}:`, JSON.stringify(v === undefined ? 'done' : v).slice(0, 420)); return v; } catch (e) { console.log(`[${app.name} ${RUN} ${name} ${label} FAILED]`, flat(e.stack || e, 500)); F.failed[label] = String(e.stack || e).slice(0, 1200); await k.snap(`FAILED ${label}`).catch(() => {}); return null; } finally { record(file, F); }
        };
        k.wait = async (ms = 600) => { await idle(page); await sleep(ms); await idle(page); };
        k.as = async (C, u) => { const w = `${C.t}/${u}`; if (who === w) return; await signIn(page, C.u(u), {contextPath: C.t}); await idle(page); who = w; };
        k.panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
        k.region = (n) => k.panel().locator(`[data-cy="workflow-${n}"]`);
        k.top = () => page.locator('[role="dialog"]:visible').last();
        k.addr = (C, s, {view = 'editorial', key = null} = {}) => app.url(`/index.php/${C.t}/${k.ui || 'en'}/dashboard/${view}?workflowSubmissionId=${s.id}${key ? `&workflowMenuKey=${key}` : ''}`);
        k.settle = async () => {
            await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T}).catch(() => {});
            await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 12_000}).catch(() => {});
            await k.wait(500);
        };
        k.open = async (C, s, o = {}) => { await page.goto('about:blank'); await page.goto(k.addr(C, s, o), {waitUntil: 'domcontentloaded'}); await k.settle(); return wfRead(page); };
        k.okAll = async () => { for (let i = 0; i < 4; i++) { const r = await wfRead(page); if (!(r.others || []).length) return; const b = k.top().getByRole('button', {name: 'OK', exact: true}); if (!(await b.count())) return; await b.first().click({timeout: 5000}).catch(() => {}); await sleep(700); } };
        /** One entry of the "Publication" ("Preprint") or "Workflow" group pressed; false when the menu lacks it. */
        k.press = async (label) => {
            const a = k.panel().locator('nav a').filter({hasText: new RegExp(`^\\s*${esc(label)}\\s*$`)}).last();
            if (!(await a.count()) || !(await a.isVisible())) return false;
            await a.click({timeout: 10_000}); await k.wait(700); return true;
        };
        const editorId = (f) => page.evaluate((x) => (window.tinymce ? window.tinymce.get().map((e) => e.id).filter((i) => i.startsWith(`titleAbstract-${x}-control`) && (document.getElementById(`${i}_ifr`) || {getClientRects: () => []}).getClientRects().length).pop() : null) || null, f).catch(() => null);
        k.ready = async (f = 'title') => { let id = null; for (let i = 0; i < 60 && !id; i++) { id = await editorId(f); if (!id) await sleep(250); } if (id) await page.waitForFunction((x) => { const e = window.tinymce.get(x); return e && e.initialized; }, id, {timeout: T}); return id; };
        k.title = async () => { const id = await k.ready(); return id ? flat(await page.frameLocator(`[id="${id}_ifr"]`).locator('body').innerText()) : null; };
        /** Text typed with real keys at the end of a rich-text box; the caret stays in it unless `out`. */
        k.type = async (text, {field = 'title', out = false} = {}) => {
            const id = await k.ready(field); if (!id) return 'no box'; const body = page.frameLocator(`[id="${id}_ifr"]`).locator('body');
            await body.click(); await sleep(150); await body.press('ControlOrMeta+End'); await body.pressSequentially(text); await sleep(300); if (out) await k.blur(); return flat(await body.innerText());
        };
        k.blur = async () => { await k.panel().locator('.pkp-modal-scroll-container h2').first().click(); await sleep(250); };
        k.saveBtn = () => k.region('primary-items').locator('button').filter({hasText: /^\s*Save\s*$/}).last();
        /** "Save" pressed when it can be: the answer and what the form says; otherwise its state. */
        k.save = async () => {
            const st = (await wfRead(page)).save; if (st !== 'enabled') return st;
            const w = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 20_000}).catch(() => null);
            await k.saveBtn().click(); const r = await w; await page.locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 8000}).catch(() => {});
            const said = flat(await k.region('primary-items').locator('.pkpFormPage__status').first().innerText().catch(() => null), 80); await k.wait(300); return `${r ? r.status() : 'no request'} ${said || ''}`.trim();
        };
        const cov = () => k.region('primary-items').locator('[name^="coverage"]').first();
        k.coverage = async () => { await cov().waitFor({timeout: 15_000}).catch(() => {}); return cov().inputValue({timeout: 3000}).catch(() => null); };
        const versions = () => k.region('controls-left').getByRole('button', {name: 'All Versions', exact: true});
        k.choose = async (n) => { await versions().click(); await sleep(400); const all = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 60)); await page.getByRole('menuitem', {name: new RegExp(`^Version ${n}:`)}).click(); await sleep(500); await k.wait(600); return all; };
        k.control = async (label, side = 'controls-right') => { const b = k.region(side).getByRole('button', {name: label, exact: true}); await b.waitFor({timeout: 15_000}); await b.click(); await k.wait(1000); };
        k.confirm = async (label) => { await k.top().getByRole('button', {name: label, exact: true}).last().click(); await k.wait(1800); };
        /** The publish windows walked on screen from the publication page that stands open. */
        k.publish = async (label, {issue = '1', cancel = false} = {}) => {
            const o = {}; const b = k.region('controls-right').getByRole('button', {name: /^(Schedule For Publication|Publish|Post)$/}); await b.first().click(); await k.wait(1200);
            const sel = k.top().locator('select[name="issueId"]');
            if (isOJS && await sel.count()) { await sel.selectOption(await sel.locator('option').evaluateAll((os, v) => (os.find((x) => x.textContent.includes(`Vol. ${v} `)) || {}).value, issue)); await k.confirm('Save'); }
            const d = await k.snap(`${label}-window`); o.window = d.i.others; if (cancel) { await k.confirm('Cancel').catch(async () => { await k.top().getByRole('button', {name: 'Close', exact: true}).first().click(); await k.wait(); }); return o; }
            for (const n of ['Publish', 'Post', 'Schedule For Publication']) { const c = k.top().getByRole('button', {name: n, exact: true}); if (await c.count()) { await c.last().click(); await k.wait(2500); break; } }
            const r = (await k.snap(`${label}-done`)).i; o.left = r.left; o.right = r.right; o.save = r.save; o.banner = r.banner; if (r.others.length) o.over = r.others; return o;
        };
        k.newVersion = async (label) => { await k.control('Create New Version'); const q = await k.snap(`${label}-ask`); await k.confirm('Yes'); const r = (await k.snap(`${label}-made`)).i; return {asked: q.i.others, landed: r.heading, left: r.left, over: r.others}; };
        more(k);
        try { await fn(k); } catch (e) { console.log(`[${app.name} ${name} FAILED]`, flat(e.stack || e, 500)); F.failed.part = String(e.stack || e).slice(0, 1200); } finally { F.asked = asked; F.endedAt = new Date().toISOString(); record(file, F); if (k.guest) await k.guest.close().catch(() => {}); await close(); await give(); }
    }
    return {FR, PD, CC, VIEW, fields, isOJS, isOMP, isOPS, RUN, WORD, W, ROLE, toProd, toCopy, PROD, issue1, context, part};
}

module.exports = {forEachApp, harness, wfRead, sleep, flat, esc, slug, rel, T, LINE, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, outFile};
