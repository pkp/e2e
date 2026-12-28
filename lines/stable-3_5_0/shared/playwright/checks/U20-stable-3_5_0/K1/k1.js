// U20 on stable-3_5_0, claim check chunk K1: who may, the "Search Indexing" tab in both places, and what it writes into every page's head.
// Spec: lines/stable-3_5_0/docs/specs/U20-search-engine-metadata-and-analytics.md: Purpose; Actors; Fields (the tab); Rules 7-11, 24; Side
// effects; Settings 1, 2, 8, 14; register A1; notes a, b, c, d, e, g, k, q1, q8-q13, q21, q22, q24, q25, q30, td1, td7, f-a1.
//
// Run (each app twice, PROBE_RUN=s1 then s2; one script, no other file; about ten minutes an app):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U20-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U20-stable-3_5_0/K1/k1.js
// PART= one or more of (comma separated; default all, this order). `seed` writes outFile('k1-state.json'), which the others read, so a part
// alone needs a seed of the same PROBE_RUN; RESEED=1 seeds afresh. From `tab` on the parts change M in this order.
//   seed      the contexts and their published items
//   access    every roster level at the tab's, the Plugins' and the wizard's address (publicknowledge, read only); a manager-level role
//             without "Permit changes to Settings"
//   savers    each manager-level role, and the Site Administrator, saves the tab
//   tab       the tab on a new journal, the two languages' labels, tooltips, empty, English, French, lengths, A1, emptied, left unsaved
//   pages     the source of every address of M's sitemap and of the pages it leaves out (viewers, 404, Register…), the site's, the editorial ones
//   a1b       A1's own two texts, a quote mark in French, 5,000 characters in each box
//   leave     a change left through a side-menu link with the caret in the box and out of it, the Back button; the wizard's tab the same
//   wizard    the Settings Wizard's "Search Indexing" and "Plugins" tabs, the round trip both ways
//   wizlang   primary and "Forms" languages: the wizard's tab beside Distribution's on four contexts
//   effects   mail, notifications, log; the feeds, with "Journal Summary" empty and set
//   lockss    {OJS} the LOCKSS and CLOCKSS pages unticked and ticked ({OMP OPS}: the addresses, as a control)
//   fronly    a context whose only texts are in its second language
//   noindex   Hosted Journals "Edit": unticked, every page read, ticked again
//   ga        Google Analytics on G: "OK" in its window, what the browser requests (each page and file reader visited 12 s), the pages with and without it
//   noadmin   the Site Administrator without a manager role
//   create    a journal made on "Create Journal" with nothing chosen that the window does not ask for
//
// Contexts (tag u20k1…): M en + fr_CA, web feeds {OJS: announcement feeds} on, one published item with files to view; S one language; N not
// enabled (unticked on screen); G Google Analytics; X the admin's manager role ended on screen; F French texts only; L1-L4 (wizlang); C made on
// screen. publicknowledge is read only. Facts: k1-facts-<run>-<app>.json. No assertions: the script records, the reader judges.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');

const T = 30_000;
const ALL = ['seed', 'access', 'savers', 'tab', 'pages', 'a1b', 'leave', 'wizard', 'wizlang', 'effects', 'lockss', 'fronly', 'noindex', 'ga', 'noadmin', 'create'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const on = (p) => PARTS.includes(p);
const T0 = Date.now();
const log = (...a) => console.log(`[k1 +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const DENIED = /The current role does not have access to this operation|not have access|You are not authorized|Access denied/i;

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const STATE = outFile('k1-state.json');
    const S = process.env.RESEED !== '1' && fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
    const save = () => fs.writeFileSync(STATE, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('k1-facts', {[k]: v}, {merge: true}); log(`[${app.name} ${k}]`, JSON.stringify(v).slice(0, 2500)); };
    const strip = (u) => (u || '').replace(app.baseURL, '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '');
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);
    const {table: TABLE, id: IDCOL, settings: SETTINGS} = app.contextTables;
    const db = (q) => { try { return sql(app, q); } catch (e) { return `db error: ${flat(e.message, 200)}`; } };
    const itemPage = (ctx, id) => cu(ctx, isOJS ? `/article/view/${id}` : isOMP ? `/catalog/book/${id}` : `/preprint/view/${id}`);
    const listPage = (ctx) => cu(ctx, isOJS ? '/issue/archive' : isOMP ? '/catalog' : '/preprints');

    await app.api.bootstrapProbe(app.contextPath);
    const {page, close} = await launch(app);
    const jsDialogs = [];
    page.on('dialog', (d) => { jsDialogs.push({at: Date.now(), type: d.type(), message: d.message().slice(0, 300), url: strip(page.url())}); d.accept().catch(() => {}); });
    const traffic = [];
    page.context().on('response', (r) => { if (r.status() >= 400 || /\/api\/v1\//.test(r.url())) traffic.push({at: Date.now(), url: strip(r.url()).replace(/csrfToken=[^&]+/, ''), method: r.request().method(), status: r.status()}); });
    const since = (arr, t0) => arr.filter((x) => x.at >= t0);

    async function snap(name, extra = {}, {png = false} = {}) {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), error: String(e.message).slice(0, 200)}; }
        Object.assign(s, extra);
        record(name, s);
        if (png) await shot(page, name).catch(() => {});
        return s;
    }
    async function sect(name, fn) {
        log(`== ${name}`);
        try { return await fn(); } catch (e) {
            log(`[${name} FAILED]`, String(e.stack || e).split('\n').slice(0, 4).join(' | '));
            fact(`${name}.FAILED`, String(e.message || e).slice(0, 600));
            await snap(`zz-failed-${name}`, {}, {png: true}).catch(() => {});
            return null;
        }
    }
    let who = 'visitor';
    const as = async (user, ctx) => { await signIn(page, user, ctx ? {contextPath: ctx} : {}); await idle(page); who = user; };
    const visitor = async () => { await signOut(page).catch(() => {}); who = 'visitor'; };
    const go = async (url) => { const r = await page.goto(url).catch((e) => ({err: String(e.message).slice(0, 200)})); await idle(page).catch(() => {}); return r; };
    const dialog = () => page.locator('[role="dialog"]:visible').last();

    async function classify(resp, name) {
        const url = page.url();
        const text = await page.locator('body').innerText().catch(() => '');
        const out = {who, httpStatus: resp && typeof resp.status === 'function' ? resp.status() : (resp && resp.err) || null, url: strip(url),
            title: await page.title().catch(() => null),
            loginForm: /\/login/.test(url) && (await page.locator('input[name="username"], #username').count()) > 0,
            denied: DENIED.test(text), deniedText: (text.match(DENIED) || [null])[0],
            tabs: (await page.getByRole('tab').allInnerTexts().catch(() => [])).map((t) => flat(t, 60)).slice(0, 20),
            snippet: flat(text, 300)};
        if (name) await snap(name, {classified: out});
        return out;
    }

    // ------------------------------------------------------------------ the page's source, as a browser's "view source" shows it
    /** Navigate as the current user; read the raw document the server sent and the head as the browser parsed it. */
    async function src(url, name, {png = false} = {}) {
        const t0 = Date.now();
        let resp = null, err = null;
        try { resp = await page.goto(url); } catch (e) { err = String(e.message).slice(0, 200); }
        await idle(page).catch(() => {});
        const body = resp ? await resp.text().catch(() => null) : null;
        const headEnd = body ? body.search(/<\/head>/i) : -1;
        const head = body && headEnd > 0 ? body.slice(0, headEnd) : '';
        const tags = [...head.matchAll(/<(meta|link)\b[^>]*>/gi)].map((m) => m[0]);
        const pick = (re) => tags.filter((t) => re.test(t));
        const raw = (needle, n = 260) => { if (!body) return null; const i = body.indexOf(needle); return i < 0 ? null : {at: i, inHead: headEnd > 0 && i < headEnd, text: body.slice(i, i + n)}; };
        const out = {who, asked: strip(url), final: strip(page.url()), status: resp ? resp.status() : null, err, title: await page.title().catch(() => null),
            generator: pick(/name=["']generator["']/i),
            description: pick(/name=["']description["']/i),
            descriptionRaw: raw('<meta name="description"', 300),
            robots: pick(/name=["']robots["']/i),
            alternates: pick(/rel=['"]alternate['"][^>]*hreflang/i).map((t) => ({hreflang: (t.match(/hreflang=['"]([^'"]+)/) || [])[1], href: strip((t.match(/href=['"]([^'"]+)/) || [])[1])})),
            customTag: raw('u20-check', 120), plainWords: raw('Plain words', 80), customFr: raw('u20-fr', 120),
            gtm: body ? (body.match(/googletagmanager[^"'\s]*/g) || []) : null, gaId: body ? (body.match(/G-TEST12345[^\n]{0,40}/g) || []) : null, gtag: body ? /gtag\(/.test(body) : null,
            dcTags: body ? (body.match(/<meta name="DC\.[^"]+"/g) || []).length : null,
            citationTags: body ? (body.match(/<meta name="citation_[^"]+"/g) || []).length : null,
            crashes: since(traffic, t0).filter((x) => x.status >= 500)};
        // the head as the browser built it: what a crawler that runs the page sees
        out.dom = await page.evaluate(() => {
            const h = document.head;
            const d = document.querySelector('meta[name="description"]');
            const c = document.querySelector('meta[name="u20-check"]');
            const firstText = (document.body.innerText || '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 3);
            const pw = [...document.body.childNodes].find((n) => n.nodeType === 3 && /Plain words/.test(n.textContent));
            let pwBox = null;
            if (pw) { const r = document.createRange(); r.selectNodeContents(pw); const b = r.getBoundingClientRect(); pwBox = {x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height)}; }
            return {descriptionContent: d ? d.getAttribute('content') : null, descriptionInHead: d ? h.contains(d) : null,
                descriptionAttrs: d ? [...d.attributes].map((a) => `${a.name}=${a.value}`) : null,
                customInHead: c ? h.contains(c) : null, alternatesInHead: h.querySelectorAll('link[rel=alternate][hreflang]').length,
                alternatesInBody: document.body.querySelectorAll('link[rel=alternate][hreflang]').length,
                robotsInHead: !!h.querySelector('meta[name=robots]'), robotsInBody: !!document.body.querySelector('meta[name=robots]'),
                stylesheetsInBody: document.body.querySelectorAll('link[rel=stylesheet]').length,
                bodyFirstLines: firstText, plainWordsBodyTextNode: !!pw, plainWordsBox: pwBox};
        }).catch((e) => ({error: String(e.message).slice(0, 200)}));
        await snap(name, {head: out}, {png});
        return out;
    }
    const brief = (h) => h && ({final: h.final, status: h.status, generator: h.generator, description: h.description, dom: h.dom && {desc: h.dom.descriptionContent, customInHead: h.dom.customInHead, altHead: h.dom.alternatesInHead, altBody: h.dom.alternatesInBody, first: h.dom.bodyFirstLines, pw: h.dom.plainWordsBox}, robots: h.robots, alternates: h.alternates, customTag: h.customTag && {inHead: h.customTag.inHead, text: h.customTag.text.slice(0, 60)}, customFr: h.customFr && h.customFr.inHead, plainWords: h.plainWords && h.plainWords.inHead, gtm: h.gtm, gaId: h.gaId, dc: h.dcTags, citation: h.citationTags, crashes: h.crashes});

    // ------------------------------------------------------------------ the tab
    async function openTab(ctx, {sideName = 'Search Indexing', slug = 'distribution'} = {}) {
        const r = await go(cu(ctx, `/management/settings/${slug}`));
        const tab = page.getByRole('tab', {name: sideName, exact: true}).first();
        await tab.click({timeout: 15_000}).catch(() => {});
        await idle(page); await sleep(700);
        return r;
    }
    const descBox = (loc_ = 'en') => page.locator(`[id^="searchIndexing-searchDescription-control-${loc_}"]`).first();
    const tagsBox = (loc_ = 'en') => page.locator(`[id^="searchIndexing-customHeaders-control-${loc_}"]`).first();
    const siForm = () => page.locator('form').filter({has: page.locator('[id^="searchIndexing-searchDescription-control"]')}).first();
    async function showFrench() {
        const b = siForm().getByRole('button', {name: 'French', exact: true}).first();
        if (await b.count()) { await b.click().catch(() => {}); await sleep(500); return true; }
        return false;
    }
    async function formRead() {
        const f = siForm();
        if (!(await f.count())) return {form: false};
        return f.evaluate((root) => {
            const t = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : null);
            return {form: true, id: root.id || null,
                heading: t(root.querySelector('legend, h2, h3, .pkpFormGroup__heading')),
                groupDescription: t(root.querySelector('.pkpFormGroup__description')),
                links: [...root.querySelectorAll('a')].map((a) => ({text: a.innerText.trim(), href: a.getAttribute('href'), target: a.getAttribute('target')})),
                fields: [...root.querySelectorAll('.pkpFormField')].map((f) => ({label: t(f.querySelector('label, legend')), tooltip: (f.querySelector('.tooltipButton, [class*=tooltip], [id*=tooltip]') || {}).textContent?.replace(/\s+/g, ' ').trim() ?? null,
                    help: t(f.querySelector('.pkpFormField__description')),
                    controls: [...f.querySelectorAll('input, textarea')].map((c) => ({tag: c.tagName.toLowerCase(), type: c.type, id: c.id, visible: !!(c.offsetWidth || c.offsetHeight), value: c.value, maxlength: c.getAttribute('maxlength'), rows: c.getAttribute('rows')}))})),
                buttons: [...root.querySelectorAll('button')].map((b) => ({text: b.innerText.trim(), disabled: b.disabled})).filter((b) => b.text),
                localeButtons: [...root.querySelectorAll('.pkpFormLocales button, [class*=Locales] button')].map((b) => b.innerText.trim()),
                all: t(root).slice(0, 1500)};
        });
    }
    /** Hover each help icon and read the tooltip that shows. */
    async function tooltips() {
        const out = [];
        const btns = siForm().locator('.tooltipButton, button[aria-describedby], button:has(.fa-question-circle), [class*="tooltip"] button');
        const n = await btns.count().catch(() => 0);
        for (let i = 0; i < n; i++) {
            const b = btns.nth(i);
            const aria = await b.getAttribute('aria-label').catch(() => null);
            await b.hover().catch(() => {}); await sleep(500);
            const shown = await page.locator('[role="tooltip"]:visible, .tooltip:visible, .v-popper__popper:visible').allInnerTexts().catch(() => []);
            await b.click().catch(() => {}); await sleep(400);
            const clicked = await page.locator('[role="tooltip"]:visible, .tooltip:visible, .v-popper__popper:visible, [role="dialog"]:visible').allInnerTexts().catch(() => []);
            out.push({i, aria, shown: shown.map((x) => flat(x, 400)), clicked: clicked.map((x) => flat(x, 400))});
            await page.keyboard.press('Escape').catch(() => {}); await sleep(200);
        }
        return out;
    }
    /** Press the form's "Save": the request, the words beside the button, errors; then the tab after a reload. */
    async function saveTab(name, ctx, {reread = true} = {}) {
        const f = siForm();
        const t0 = Date.now();
        const r = page.waitForResponse((x) => /\/api\/v1\/contexts\//.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await f.getByRole('button', {name: 'Save', exact: true}).click();
        const resp = await r;
        const seen = new Set(); const start = Date.now();
        while (Date.now() - start < 6_000) { for (const s of await page.locator('[role="status"], .pkpFormPage__status').allInnerTexts().catch(() => [])) if (s.trim()) seen.add(s.trim()); if (seen.has('Saved')) break; await sleep(200); }
        let body = null; if (resp && resp.status() >= 400) body = flat(await resp.text().catch(() => ''), 600);
        const out = {status: resp ? resp.status() : null, method: resp ? resp.request().method() : null, override: resp ? resp.request().headers()['x-http-method-override'] || null : null,
            statuses: [...seen], body, fieldErrors: await f.locator('.pkpFieldError, .pkpFormField__error').allInnerTexts().catch(() => []),
            formErrors: await page.locator('.pkpFormErrors, .pkpFormPage__errors, .app__notifications, [role="alert"]').allInnerTexts().then((a) => a.map((x) => flat(x, 200)).filter(Boolean)).catch(() => []),
            onPage: {en: await descBox('en').inputValue().catch(() => null), tagsEn: await tagsBox('en').inputValue().catch(() => null)},
            crashes: since(traffic, t0).filter((x) => x.status >= 500)};
        await snap(`${name}-saved`, {save: out}, {png: true});
        if (reread) {
            await page.reload(); await idle(page);
            await page.getByRole('tab', {name: 'Search Indexing', exact: true}).first().click().catch(() => {}); await idle(page); await sleep(600);
            const fr = await showFrench();
            out.afterReload = {desc: {en: await descBox('en').inputValue().catch(() => null), fr: fr ? await descBox('fr_CA').inputValue().catch(() => null) : 'no French'},
                tags: {en: await tagsBox('en').inputValue().catch(() => null), fr: fr ? await tagsBox('fr_CA').inputValue().catch(() => null) : 'no French'}};
            await snap(`${name}-reloaded`, {afterReload: out.afterReload});
        }
        const dbRows = db(`select locale, setting_name, setting_value from ${SETTINGS} where ${IDCOL}=${S[ctx] ? S[ctx].id : 0} and setting_name in ('searchDescription','customHeaders') order by 2,1`);
        out.db = dbRows;
        return out;
    }
    async function fillTab({descEn, tagsEn, descFr, tagsFr} = {}) {
        if (descEn !== undefined) await descBox('en').fill(descEn);
        if (tagsEn !== undefined) await tagsBox('en').fill(tagsEn);
        if (descFr !== undefined || tagsFr !== undefined) {
            await showFrench();
            if (descFr !== undefined) await descBox('fr_CA').fill(descFr);
            if (tagsFr !== undefined) await tagsBox('fr_CA').fill(tagsFr);
        }
    }

    // ------------------------------------------------------------------ plugin rows (Settings › Website › Plugins)
    const pRow = (name) => page.locator('tr.gridRow').filter({hasText: name}).first();
    async function readRow(name) {
        const row = pRow(name);
        if (!(await row.count())) return {present: false};
        const r = await row.evaluate((el) => {
            const box = el.querySelector('input[type=checkbox]');
            let cat = el.closest('tbody') && el.closest('tbody').previousElementSibling;
            while (cat && /empty/.test(cat.className)) cat = cat.previousElementSibling;
            return {present: true, text: el.innerText.replace(/\s+/g, ' ').trim(), enabled: box ? box.checked : null, category: cat ? cat.innerText.replace(/\s+/g, ' ').trim().slice(0, 60) : null};
        }).catch((e) => ({error: String(e.message)}));
        const exp = row.locator('a.show_extras').first();
        if (await exp.count()) {
            await exp.click().catch(() => {}); await sleep(500);
            r.actions = (await row.locator('xpath=following-sibling::tr[1]').getByRole('link').allInnerTexts().catch(() => [])).map((x) => x.trim()).filter(Boolean);
            const hide = row.locator('a.hide_extras').first();
            if (await hide.count()) { await hide.click().catch(() => {}); await sleep(300); }
        }
        return r;
    }
    async function setRow(name, want) {
        const box = pRow(name).getByRole('checkbox').first();
        const was = await box.isChecked();
        if (was === want) return {changed: false, checked: was};
        const t0 = Date.now();
        const w = page.waitForResponse((r) => /plugin-grid\/(enable|disable)/.test(r.url()), {timeout: T}).catch(() => null);
        await box.click({noWaitAfter: true}).catch(() => box.dispatchEvent('click'));
        await sleep(900);
        let dialogText = null;
        const dlg = page.locator('[role="dialog"]:visible');
        if (await dlg.count()) {
            dialogText = flat(await dlg.last().innerText(), 400);
            const ok = dlg.last().getByRole('button', {name: /^(OK|Yes)$/}).first();
            if (await ok.count()) await ok.click();
        }
        const resp = await w;
        await sleep(900); await idle(page);
        return {changed: true, status: resp ? resp.status() : null, dialogText, checked: await pRow(name).getByRole('checkbox').first().isChecked().catch(() => null), crashes: since(traffic, t0).filter((x) => x.status >= 500)};
    }
    async function openPlugins(ctx) {
        await go(cu(ctx, '/management/settings/website'));
        await page.locator('#plugins-button').click().catch(() => page.getByRole('tab', {name: 'Plugins', exact: true}).first().click());
        await idle(page); await sleep(800);
        await page.locator('tr.gridRow').first().waitFor({timeout: T}).catch(() => {});
    }
    async function gaWindow(openFrom) {
        const row = pRow('Google Analytics Plugin');
        await row.locator('a.show_extras').first().click().catch(() => {}); await sleep(500);
        const actions = row.locator('xpath=following-sibling::tr[1]');
        const settings = actions.getByRole('link', {name: 'Settings', exact: true}).first();
        if (!(await settings.count())) return {opened: false, actions: (await actions.getByRole('link').allInnerTexts().catch(() => [])).map((x) => x.trim())};
        const t0 = Date.now();
        await settings.click();
        await sleep(1500); await idle(page);
        await dialog().locator('input[name="googleAnalyticsSiteId"]').waitFor({timeout: 10_000}).catch(() => {});
        const d = dialog();
        const st = (await d.count()) ? await d.evaluate((root) => ({title: (root.querySelector('h1, h2, .pkp_modal_panel > .header') || {}).innerText || null, text: root.innerText.replace(/\s+/g, ' ').trim().slice(0, 1500),
            box: (() => { const i = root.querySelector('input[name="googleAnalyticsSiteId"]'); if (!i) return null; const l = root.querySelector(`label[for="${i.id}"]`) || i.closest('label'); return {value: i.value, label: l ? l.innerText.trim() : null, required: i.required || i.getAttribute('aria-required')}; })()})) : null;
        return {opened: !!st, from: openFrom, window: st, crashes: since(traffic, t0).filter((x) => x.status >= 500)};
    }
    async function closeWin() {
        const d = dialog();
        if (!(await d.count())) return;
        const c = d.getByRole('link', {name: 'Cancel', exact: true}).first();
        if (await c.count()) await c.click(); else await d.getByRole('button', {name: /Close|Cancel/}).first().click().catch(() => page.keyboard.press('Escape'));
        await page.locator('[role="dialog"]:visible').waitFor({state: 'hidden', timeout: 10_000}).catch(() => {});
        await sleep(700);
    }

    // ------------------------------------------------------------------ Administration
    async function hostedRow(name) {
        await go(app.url('/index.php/index/admin/contexts'));
        await sleep(400);
        const row = page.locator('tr.gridRow').filter({hasText: name}).first();
        await row.waitFor({timeout: T});
        await row.locator('a.show_extras').click(); await idle(page); await sleep(400);
        return row.locator('xpath=following-sibling::tr[1]');
    }
    async function hostedEdit(name) {
        const actions = await hostedRow(name);
        await actions.getByRole('link', {name: 'Edit', exact: true}).click();
        const cb = page.getByRole('checkbox', {name: /appear publicly on the site/});
        await cb.waitFor({timeout: T});
        await idle(page); await sleep(500);
        return cb;
    }
    async function hostedSave() {
        const dlg = page.locator('[role="dialog"]:visible').last();
        const t0 = Date.now();
        const out0 = {};
        // a scratch journal has no initials, which this form requires (seed-facts): type them, as an admin would
        const acr = dlg.locator('input[id^="context-acronym-control"]').first();
        if ((await acr.count()) && !(await acr.inputValue())) { await acr.fill('K1X'); out0.initialsTyped = true; }
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await dlg.getByRole('button', {name: 'Save', exact: true}).click();
        let resp = await w;
        const out = {...out0, status: resp ? resp.status() : null};
        await sleep(1500); await idle(page);
        if (out.status >= 400) {
            out.errors = await dlg.locator('.pkpFieldError, .pkpFormPage__errors').allInnerTexts().then((a) => a.map((x) => flat(x, 200))).catch(() => []);
            await dlg.locator('select[id^="context-country-control"]').first().selectOption('CA').catch(() => {});
            const w2 = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await dlg.getByRole('button', {name: 'Save', exact: true}).click();
            resp = await w2; out.status2 = resp ? resp.status() : null; out.countryPicked = 'CA';
            await sleep(1500); await idle(page);
        }
        out.dialogOpen = (await page.locator('[role="dialog"]:visible').count()) > 0;
        out.crashes = since(traffic, t0).filter((x) => x.status >= 500);
        return out;
    }
    async function openWizardTab(name, tabName) {
        const actions = await hostedRow(name);
        await actions.getByRole('link', {name: 'Settings wizard', exact: true}).click();
        await page.waitForURL(/admin\/wizard\//, {timeout: T}).catch(() => {});
        await idle(page); await sleep(800);
        const top = await page.getByRole('tab').allInnerTexts().then((a) => a.map((x) => flat(x, 60))).catch(() => []);
        if (tabName) { await page.getByRole('tab', {name: tabName, exact: true}).first().click().catch(() => {}); await idle(page); await sleep(700); }
        return {url: strip(page.url()), tabs: top};
    }


    // ------------------------------------------------------------------ many addresses at once: the source the server sent, as "view source" shows it
    async function raw(url) {
        const r = await page.request.get(url).catch((e) => ({err: flat(e.message, 200)}));
        if (r.err) return {asked: strip(url), err: r.err};
        const type = r.headers()['content-type'] || '';
        const body = /html/.test(type) ? await r.text() : '';
        const end = body.search(/<\/head>/i); const head = end > 0 ? body.slice(0, end) : '';
        const tags = [...head.matchAll(/<(?:meta|link)\b[^>]*>/gi)].map((m) => m[0]);
        const content = (re) => tags.filter((t) => re.test(t)).map((t) => (t.match(/content=["']([^"']*)/) || [])[1]);
        return {asked: strip(url), final: strip(r.url()), status: r.status(), type: type.split(';')[0], title: flat((body.match(/<title>([\s\S]*?)<\/title>/) || [])[1], 90), generator: content(/name="generator"/), description: content(/name="description"/),
            robots: content(/name="robots"/), alternates: tags.filter((t) => /rel='alternate' hreflang/.test(t)).map((t) => `${(t.match(/hreflang='([^']+)/) || [])[1]} ${strip((t.match(/href='([^']+)/) || [])[1])}`),
            custom: head.includes('<meta name="u20-check"'), plain: head.includes('\nPlain words'), gtag: /googletagmanager\.com\/gtag/.test(body), dc: (body.match(/<meta name="DC\./g) || []).length, citation: (body.match(/<meta name="citation_/g) || []).length};
    }
    const rawAll = async (urls) => { const out = []; for (const u of [...new Set(urls)]) out.push(await raw(u)); return out; };
    /** The public addresses of a context: its sitemap's, and those a sitemap leaves out. `l` is the language part ('' on a one-language context). */
    async function publicAddresses(ctx, sid, l = '/en') {
        const xml = await (await page.request.get(cu(ctx, `${l}/sitemap`))).text();
        const listed = [...xml.matchAll(/<loc>([\s\S]*?)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
        const item = await (await page.request.get(itemPage(ctx + l, sid))).text();
        const viewers = [...item.matchAll(/href="([^"]*\/(?:article|preprint|catalog)\/view\/\d+\/[^"]+)"/g)].map((m) => m[1]);
        const more = ['', '/index', '/about', '/about/contact', '/about/submissions', '/about/privacy', '/about/aboutThisPublishingSystem', '/about/editorialMasthead', '/about/editorialHistory', '/login', '/login/lostPassword',
            '/user/register', '/search', '/search/search?query=water', '/announcement', '/user/authorizationDenied?message=user.authorization.roleBasedAccessDenied', '/nosuchpage', ...(isOJS ? ['/issue/current', '/issue/archive', '/information/readers'] : isOMP ? ['/catalog', '/information/readers'] : ['/preprints'])];
        return {listed, viewers, all: [...listed, ...viewers, itemPage(ctx + l, sid), itemPage(ctx + l, 999999), ...more.map((p) => cu(ctx, l + p))]};
    }
    const EDITORIAL = ['/dashboard/editorial', '/dashboard/mySubmissions', '/submission', '/user/profile', '/management/settings/context', '/management/settings/website', '/management/settings/workflow', '/management/settings/distribution', '/management/settings/access',
        '/management/settings/announcements', '/management/tools', '/dois', '/stats/publications/publications', '/stats/users/users', ...(isOJS ? ['/manageIssues'] : isOMP ? ['/manageCatalog'] : [])];
    /** One line for each distinct combination, with the addresses that share it. */
    const group = (rows) => { const g = {}; for (const r of rows) { const k = JSON.stringify({status: r.status, type: r.type, generator: r.generator, description: r.description, robots: r.robots, alternates: (r.alternates || []).length, custom: r.custom, plain: r.plain, gtag: r.gtag}); (g[k] = g[k] || []).push(r.final === r.asked ? r.asked : `${r.asked} -> ${r.final}`); } return Object.entries(g).map(([k, v]) => ({...JSON.parse(k), n: v.length, pages: v})); };

    /** The tab's form whether or not it has a box (the wizard's can have none). */
    const panel = () => page.locator('[id="indexing"] form').first();
    async function readPanel() {
        await panel().waitFor({timeout: T}).catch(() => {}); await idle(page); await sleep(500);
        return panel().evaluate((root) => {
            const t = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : null);
            const drawn = (e) => { const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2; };
            return {text: t(root).slice(0, 700), buttons: [...root.querySelectorAll('button')].filter(drawn).map(t).filter(Boolean),
                boxes: [...root.querySelectorAll('input[type=text], textarea')].map((e) => ({id: e.id, drawn: drawn(e), value: e.value.slice(0, 120)}))};
        }).catch((e) => ({error: String(e.message).slice(0, 200)}));
    }
    async function savePanel() {
        const w = page.waitForResponse((x) => /\/api\/v1\/contexts\//.test(x.url()) && x.request().method() !== 'GET', {timeout: 8000}).catch(() => null);
        await panel().getByRole('button', {name: 'Save', exact: true}).click();
        const r = await w; const seen = new Set();
        for (let i = 0; i < 12 && !seen.has('Saved'); i++) { for (const s of await panel().locator('.pkpFormPage__status, [role="status"]').allInnerTexts().catch(() => [])) if (s.trim()) seen.add(flat(s, 80)); await sleep(250); }
        return {status: r ? r.status() : 'nothing sent', shown: [...seen]};
    }
    const openIndexing = async (first) => { if (first) { await page.getByRole('tab', {name: first, exact: true}).first().click(); await idle(page); } await page.getByRole('tab', {name: 'Search Indexing', exact: true}).first().click(); await idle(page); await sleep(500); };
    const FIRST = isOJS ? 'Journal Settings' : isOMP ? 'Setup' : 'Server Settings';
    const wizardAt = async (id) => { await page.goto('about:blank'); await go(app.url(`/index.php/index/en/admin/wizard/${id}`)); await openIndexing(FIRST); };
    const storedOf = (id) => sql(app, `select locale || ' ' || setting_name || ' ' || setting_value from ${SETTINGS} where ${IDCOL} = ${Number(id)} and setting_name in ('searchDescription','customHeaders') order by 1`).split('\n').filter(Boolean).map((x) => x.slice(0, 200));

    try {
        // ============================================================ seed
        if (on('seed')) await sect('seed', async () => {
            if (!S.t) { S.t = tag('u20k1'); save(); }
            const t = S.t;
            const users = (p) => [
                {username: `${p}mg`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}, {username: `${p}se`, roles: ['sectionEditor'], givenName: 'Sid', familyName: 'Section'},
                {username: `${p}rd`, roles: ['reader'], givenName: 'Rita', familyName: 'Reader'}, {username: `${p}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author'}];
            const mk = async (key, extra = {}, extraUsers = () => []) => {
                if (S[key]) return;
                const p = `${t}${key.toLowerCase()}`.slice(0, 32);
                const r = await app.api.createContext({tag: p, users: [...users(p), ...extraUsers(p)], ...extra, context: {name: {en: `U20 K1 ${key} ${t}`, fr_CA: `U20 K1 ${key} fr ${t}`}, contactName: 'Paula Principal', contactEmail: `principal${p}@mail.test`, ...(extra.context || {})}});
                S[key] = {path: r.path, id: r.contextId, name: `U20 K1 ${key} ${t}`}; save(); log('ctx', key, r.path, r.contextId);
            };
            const two = {primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};
            const issue = isOJS ? {issues: [{volume: 1, number: 1, year: 2024, published: true}]} : {};
            await mk('M', {context: two, ...issue, plugins: {webfeedplugin: {enabled: true}, ...(isOJS ? {announcementfeedplugin: {enabled: true}} : {})}, enableAnnouncements: true,
                customRoles: [{key: 'desk', level: 'manager', name: 'Desk manager', abbrev: 'DM'}]},
            (p) => [{username: `${p}np`, roles: ['desk'], givenName: 'Nora', familyName: 'Nopermit'}, ...(isOPS ? [] : [{username: `${p}ed`, roles: ['editor'], givenName: 'Eve', familyName: 'Editor'}, {username: `${p}pe`, roles: ['productionEditor'], givenName: 'Pia', familyName: 'Production'}])]);
            await mk('S', issue); await mk('N', issue); await mk('G', issue); await mk('F', {context: two});
            await mk('X', {}, () => [{username: 'admin', roles: ['reader'], givenName: 'Site', familyName: 'Admin'}]);
            S.pubs = S.pubs || {};
            const files = isOMP ? {publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: 'Book Manuscript'}, {name: 'HTML', file: 'press.html', genre: 'Book Manuscript'}]}
                : {galleys: isOJS ? [{label: 'PDF', locale: 'en', file: 'article.pdf'}, {label: 'HTML', locale: 'en', file: 'article.html'}] : [{label: 'PDF', locale: 'en', file: 'preprint.pdf'}, {label: 'HTML', locale: 'en', file: 'preprint.html'}]};
            for (const key of ['M', 'S', 'N', 'G']) {
                if (S.pubs[key]) continue;
                const r = await app.api.createSubmission({tag: `${S[key].path}p`.slice(0, 32), context: S[key].path, submitter: `${S[key].path}au`, title: `U20 K1 published ${key} ${t}`, published: true, datePublished: '2024-03-05', ...files, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2024}} : {})});
                S.pubs[key] = {sid: r.submissionId, pid: r.publicationId}; save();
            }
            fact('seed', {t, M: S.M, S: S.S, N: S.N, G: S.G, X: S.X, F: S.F, pubs: S.pubs});
            note(`ccK1 [${app.name}] ${process.env.PROBE_RUN || ''}: contexts ${['M', 'S', 'N', 'G', 'X', 'F'].map((k) => `${k} ${S[k].path}`).join(', ')}`);
        });
        const {M, N, G, X, F} = S;
        const SS = S.S;

        // ============================================================ access: every roster level at the addresses, on publicknowledge (read only)
        if (on('access')) await sect('access', async () => {
            const roster = isOPS ? ['admin', 'manager.maya', 'sectioneditor.ana', 'assistant.rita', 'author.alex', 'reader.rosa'] : ['admin', 'manager.maya', 'editor.diana', 'sectioneditor.ana', 'assistant.rita', 'reviewer.julia', 'author.alex', 'reader.rosa'];
            const out = {};
            const rows = [...roster.map((u) => [u, u, app.contextPath]), ['no permit', `${M.path}np`, M.path], ['signed out', null, app.contextPath]];
            for (const [k, u, ctx] of rows) {
                const id = db(`select ${IDCOL} from ${TABLE} where path='${ctx}'`);
                if (u) await as(u, ctx); else await visitor();
                out[k] = {};
                for (const [a, url] of Object.entries({tab: cu(ctx, '/en/management/settings/distribution'), plugins: cu(ctx, '/en/management/settings/website'), wizard: app.url(`/index.php/index/en/admin/wizard/${id}`)})) {
                    const resp = await go(url);
                    const tabs = page.getByRole('tab', {name: 'Search Indexing', exact: true});
                    if (a !== 'plugins' && (await tabs.count())) { await tabs.first().click().catch(() => {}); await idle(page); }
                    const c = await classify(resp, `a-${k.replace(/\W/g, '')}-${a}`);
                    out[k][a] = {url: c.url, login: c.loginForm, denied: c.denied ? flat(c.snippet.replace(/^.*(The current role)/, '$1'), 90) : null, tab: await tabs.count(), box: await descBox('en').isVisible().catch(() => false), save: await panel().getByRole('button', {name: 'Save', exact: true}).isVisible().catch(() => false)};
                }
            }
            fact('access', out);
        });

        // ============================================================ savers: each role that opens the tab saves it
        if (on('savers')) await sect('savers', async () => {
            const o = {};
            for (const [k, u] of [['manager', `${M.path}mg`], ...(isOPS ? [] : [['editor', `${M.path}ed`], ['production editor', `${M.path}pe`]]), ['admin', 'admin']]) {
                await as(u, M.path); await openTab(M.path); await fillTab({descEn: `Saved by the ${k}`});
                o[k] = await savePanel(); o[k].stored = storedOf(M.id); await snap(`v-${k.replace(/\W/g, '')}`);
            }
            await openTab(M.path); await fillTab({descEn: ''}); o.emptied = await savePanel(); o.stored = storedOf(M.id);
            fact('savers', o);
        });

        // ============================================================ tab: the tab on M, the page head everywhere
        if (on('tab')) await sect('tab', async () => {
            const o = {};
            const mg = `${M.path}mg`;
            const P = S.pubs.M;
            // --- the new journal, both fields empty: the heads first (signed out)
            await visitor();
            o.h0home = brief(await src(cu(M.path, '/en'), 't-00-home-empty-signedout'));
            o.h0item = brief(await src(itemPage(M.path + '/en', P.sid), 't-00-item-empty-signedout'));
            // --- the tab as the manager
            await as(mg, M.path);
            await openTab(M.path);
            await snap('t-01-tab-new-journal', {}, {png: true});
            o.distributionTabs = await page.getByRole('tab').allInnerTexts().then((a) => a.map((x) => flat(x, 60))).catch(() => []);
            o.form = await formRead();
            await loc(page, 'Distribution › "Search Indexing" tab', page.getByRole('tab', {name: 'Search Indexing', exact: true}));
            await loc(page, 'Search Indexing: "Description" box (en)', descBox('en'));
            await loc(page, 'Search Indexing: "Custom Tags" box (en)', tagsBox('en'));
            await loc(page, 'Search Indexing: the form\'s "French" button', siForm().getByRole('button', {name: 'French', exact: true}));
            await loc(page, 'Search Indexing: "Save"', siForm().getByRole('button', {name: 'Save', exact: true}));
            await loc(page, 'Search Indexing: the "sitemap" link', siForm().getByRole('link', {name: 'sitemap', exact: true}));
            o.tooltips = await tooltips();
            await snap('t-02-tooltips', {tooltips: o.tooltips});
            o.french = await showFrench();
            o.formFr = await formRead();
            await snap('t-03-french-shown', {form: o.formFr}, {png: true});
            o.labels = await siForm().evaluate((root) => [...root.querySelectorAll('.pkpFormField')].map((f) => ({spans: [...f.querySelectorAll('label, label *, .pkpFormFieldLabel *')].map((e) => { const b = e.getBoundingClientRect(); return {tag: e.tagName.toLowerCase(), cls: e.className, text: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 60), w: Math.round(b.width), h: Math.round(b.height), clip: getComputedStyle(e).clip}; })})));
            o.names = {fr: await page.getByRole('textbox', {name: 'Description in French'}).count(), frTags: await page.getByRole('textbox', {name: 'Custom Tags in French'}).count(), aria: await siForm().ariaSnapshot()};
            await siForm().getByRole('button', {name: 'French', exact: true}).click(); await sleep(400);
            o.frenchPressedAgain = {descFr: await descBox('fr_CA').isVisible(), tagsFr: await tagsBox('fr_CA').isVisible()};
            await showFrench();
            fact('td7', {labels: o.labels, names: o.names, frenchPressedAgain: o.frenchPressedAgain});
            // the "sitemap" link, followed
            const link = siForm().getByRole('link', {name: 'sitemap', exact: true}).first();
            if (await link.count()) {
                const pop = page.context().waitForEvent('page', {timeout: 10_000}).catch(() => null);
                await link.click().catch(() => {});
                const np = await pop;
                if (np) {
                    await np.waitForLoadState().catch(() => {});
                    o.sitemapLink = {newTab: true, url: strip(np.url()), title: await np.title().catch(() => null), head: flat(await np.content().catch(() => ''), 400)};
                    await np.close().catch(() => {});
                } else o.sitemapLink = {newTab: false, url: strip(page.url())};
            }
            // an empty "Save" on the new journal
            await openTab(M.path);
            o.saveEmpty = await saveTab('t-04-empty', 'M');
            // --- English values
            await openTab(M.path);
            await fillTab({descEn: 'Letters about still water.', tagsEn: '<meta name="u20-check" content="custom">\nPlain words'});
            o.saveEn = await saveTab('t-05-english', 'M');
            fact('tab-form', {tabs: o.distributionTabs, form: o.form, french: o.french, formFr: o.formFr && o.formFr.fields, tooltips: o.tooltips, sitemapLink: o.sitemapLink, saveEmpty: o.saveEmpty, saveEn: o.saveEn});
            // --- the heads after the English save
            await visitor();
            const reads = {
                home: cu(M.path, '/en'), homeIndex: cu(M.path, '/en/index'), homeFr: cu(M.path, '/fr_CA'), about: cu(M.path, '/en/about'), item: itemPage(M.path + '/en', P.sid),
                list: listPage(M.path + '/en'), login: cu(M.path, '/en/login'), search: cu(M.path, '/en/search'),
            };
            o.heads = {};
            for (const [k, u] of Object.entries(reads)) o.heads[k] = brief(await src(u, `t-10-${k}-signedout`, {png: ['home', 'item', 'login'].includes(k)}));
            await go(cu(M.path, '/en'));
            // the site's own pages
            o.heads.siteHome = brief(await src(app.url('/index.php/index/en'), 't-10-sitehome-signedout', {png: true}));
            o.heads.siteLogin = brief(await src(app.url('/index.php/index/en/login'), 't-10-sitelogin-signedout'));
            // signed in: a reader on the public home, the manager on editorial pages, the admin on Administration
            await as(`${M.path}rd`, M.path);
            o.heads.homeReader = brief(await src(cu(M.path, '/en'), 't-11-home-reader'));
            await as(mg, M.path);
            o.heads.homeManager = brief(await src(cu(M.path, '/en'), 't-12-home-manager'));
            o.heads.dashboard = brief(await src(cu(M.path, '/en/dashboard/editorial'), 't-12-dashboard-manager', {png: true}));
            o.heads.settings = brief(await src(cu(M.path, '/en/management/settings/distribution'), 't-12-settings-manager'));
            o.heads.workflow = brief(await src(cu(M.path, `/en/dashboard/editorial?workflowSubmissionId=${P.sid}`), 't-12-workflow-manager'));
            await as('admin');
            o.heads.adminPage = brief(await src(app.url('/index.php/index/en/admin'), 't-13-admin-index'));
            o.heads.adminContexts = brief(await src(app.url('/index.php/index/en/admin/contexts'), 't-13-admin-contexts'));
            fact('tab-heads-en', o.heads);
            // --- French: the English text with the French box empty, then a French text
            await visitor();
            o.fr = {};
            o.fr.homeFrFallback = brief(await src(cu(M.path, '/fr_CA'), 't-20-home-fr-fallback'));
            o.fr.itemFrFallback = brief(await src(itemPage(M.path + '/fr_CA', P.sid), 't-20-item-fr-fallback'));
            await go(cu(M.path, '/en'));
            await as(mg, M.path);
            await openTab(M.path);
            await fillTab({descFr: 'Lettres sur l\'eau calme.', tagsFr: '<meta name="u20-fr" content="francais">'});
            o.fr.save = await saveTab('t-21-french', 'M');
            await visitor();
            o.fr.homeFr = brief(await src(cu(M.path, '/fr_CA'), 't-22-home-fr'));
            o.fr.itemFr = brief(await src(itemPage(M.path + '/fr_CA', P.sid), 't-22-item-fr'));
            o.fr.homeEn = brief(await src(cu(M.path, '/en'), 't-22-home-en'));
            fact('tab-french', o.fr);
            // --- lengths: 20 and 400 characters
            await as(mg, M.path);
            o.len = {};
            for (const [k, v] of [['short20', 'Twenty chars exactly'], ['long400', ('Long description text. ').repeat(18).slice(0, 400)]]) {
                await openTab(M.path);
                await fillTab({descEn: v});
                const s = await saveTab(`t-30-${k}`, 'M', {reread: false});
                o.len[k] = {typed: v.length, status: s.status, statuses: s.statuses, fieldErrors: s.fieldErrors, formErrors: s.formErrors};
            }
            await visitor();
            o.len.home400 = brief(await src(cu(M.path, '/en'), 't-31-home-400'));
            // --- A1: a double quote mark and markup
            await as(mg, M.path);
            await openTab(M.path);
            const A1 = 'The "Sea" <b>journal</b> & more';
            await fillTab({descEn: A1});
            o.a1save = await saveTab('t-40-a1', 'M');
            await visitor();
            const hA1 = await src(cu(M.path, '/en'), 't-41-home-a1', {png: true});
            o.a1 = {typed: A1, save: {status: o.a1save.status, statuses: o.a1save.statuses, afterReload: o.a1save.afterReload, db: o.a1save.db}, raw: hA1.descriptionRaw, dom: hA1.dom, visibleFirstLines: hA1.dom && hA1.dom.bodyFirstLines};
            fact('tab-lengths-a1', {len: o.len, a1: o.a1});
            // --- emptied in every language: no description tag, no custom tags
            await as(mg, M.path);
            await openTab(M.path);
            await fillTab({descEn: '', tagsEn: '', descFr: '', tagsFr: ''});
            o.emptied = await saveTab('t-50-emptied', 'M');
            await visitor();
            o.emptiedHome = brief(await src(cu(M.path, '/en'), 't-51-home-emptied'));
            o.emptiedHomeFr = brief(await src(cu(M.path, '/fr_CA'), 't-51-home-fr-emptied'));
            await go(cu(M.path, '/en'));
            fact('tab-emptied', {save: {status: o.emptied.status, statuses: o.emptied.statuses, afterReload: o.emptied.afterReload, db: o.emptied.db}, home: o.emptiedHome, homeFr: o.emptiedHomeFr});
            // --- single-language journal S: the alternates' other end, and the seeded two-language journal
            o.alt = {};
            o.alt.sHome = brief(await src(cu(SS.path), 't-60-s-home'));
            o.alt.sItem = brief(await src(itemPage(SS.path, S.pubs.S.sid), 't-60-s-item'));
            o.alt.pkHomeEn = brief(await src(cu(app.contextPath, '/en'), 't-61-pk-home-en'));
            o.alt.pkAboutEn = brief(await src(cu(app.contextPath, '/en/about'), 't-61-pk-about-en'));
            o.alt.pkHomeFr = brief(await src(cu(app.contextPath, '/fr_CA'), 't-61-pk-home-fr'));
            o.alt.pkAboutFr = brief(await src(cu(app.contextPath, '/fr_CA/about'), 't-61-pk-about-fr'));
            await go(cu(app.contextPath, '/en'));
            o.alt.mItemEnQuery = brief(await src(cu(M.path, '/en/search/search?query=water'), 't-62-m-search-query'));
            fact('alternates', o.alt);
            // --- the tab left with an unsaved change: another tab, back; then another page, back; then a reload
            await as(mg, M.path);
            const t0 = Date.now();
            await openTab(M.path);
            await descBox('en').fill('K1 unsaved description');
            await descBox('en').blur().catch(() => {});
            const other = o.distributionTabs.find((x) => x && x !== 'Search Indexing') || 'License';
            await page.getByRole('tab', {name: other, exact: true}).first().click().catch(() => {}); await idle(page); await sleep(700);
            await snap('t-70-left-to-other-tab', {other}, {png: true});
            await page.getByRole('tab', {name: 'Search Indexing', exact: true}).first().click(); await idle(page); await sleep(500);
            const lv = {other, afterTabSwitch: await descBox('en').inputValue().catch(() => null)};
            await go(cu(M.path, '/en/dashboard/editorial'));
            lv.leftTo = strip(page.url());
            await openTab(M.path);
            lv.afterLeave = await descBox('en').inputValue().catch(() => null);
            await descBox('en').fill('K1 unsaved again');
            await descBox('en').blur().catch(() => {});
            await page.reload().catch((e) => { lv.reloadErr = String(e.message).slice(0, 120); }); await idle(page);
            await page.getByRole('tab', {name: 'Search Indexing', exact: true}).first().click().catch(() => {}); await idle(page); await sleep(500);
            lv.afterReload = await descBox('en').inputValue().catch(() => null);
            lv.dialogs = jsDialogs.filter((d) => d.at >= t0);
            await snap('t-71-after-leave', {leave: lv});
            fact('leave', lv);
            // leave M with the English values saved again (the wizard phase reads them)
            await openTab(M.path);
            await fillTab({descEn: 'Letters about still water.', tagsEn: '<meta name="u20-check" content="custom">\nPlain words'});
            o.resave = await saveTab('t-72-resave', 'M', {reread: false});
            fact('resave', {status: o.resave.status, statuses: o.resave.statuses});
        });

        // ============================================================ pages: the source of every public address, of the site's and of the editorial ones
        if (on('pages')) await sect('pages', async () => {
            const o = {};
            await visitor();
            const a = await publicAddresses(M.path, S.pubs.M.sid);
            o.listed = a.listed.length; o.viewers = a.viewers.map(strip);
            const pub = await rawAll([...a.all, cu(M.path), cu(M.path, '/fr_CA'), cu(M.path, '/fr_CA/about')]); record('g-public', pub); o.public = group(pub);
            o.alternatesOf = Object.fromEntries(pub.filter((r) => /search\/search|nosuchpage|\/view\/|about$/.test(r.asked)).slice(0, 14).map((r) => [r.asked, r.alternates]));
            for (const [i, v] of a.viewers.entries()) { const d = await src(v, `g-viewer-${i}`, {png: true}); o[`viewer${i}`] = {final: d.final, first: d.dom && d.dom.bodyFirstLines, pw: d.dom && d.dom.plainWordsBox}; }
            { const d = await src(cu(M.path, '/en/nosuchpage'), 'g-404', {png: true}); o.notFound = {status: d.status, final: d.final, first: d.dom && d.dom.bodyFirstLines}; }
            const one = await rawAll([cu(SS.path), cu(SS.path, '/about'), cu(SS.path, '/login'), itemPage(SS.path, S.pubs.S.sid)]); o.oneLanguage = group(one);
            const site = await rawAll(['', '/en', '/fr_CA', '/en/login', '/en/login/lostPassword', '/en/user/register', '/en/nosuchpage'].map((p) => app.url(`/index.php/index${p}`))); record('g-site', site); o.site = group(site); o.siteAlternates = site[1].alternates;
            await as(`${M.path}mg`, M.path);
            const ed = await rawAll(EDITORIAL.map((p) => cu(M.path, `/en${p}`))); record('g-editorial', ed); o.editorial = group(ed);
            await as('admin');
            const ad = await rawAll(['/en/admin', '/en/admin/contexts', '/en/admin/settings', '/en/admin/systemInfo', '/en/admin/jobs', `/en/admin/wizard/${M.id}`].map((p) => app.url(`/index.php/index${p}`))); record('g-admin', ad); o.admin = group(ad);
            fact('pages', o);
        });

        // ============================================================ a1b: register A1's texts, the second language, 5,000 characters
        if (on('a1b')) await sect('a1b', async () => {
            const o = {};
            const PK = 'The Journal of Public Knowledge is a peer-reviewed quarterly publication on the subject of ';
            const lng = ('Letters about still water, one more time. '.repeat(130)).slice(0, 5000);
            for (const [k, v, home] of [['quote', {descEn: `${PK}"public access to science".`, tagsEn: ''}, '/en'], ['markup', {descEn: `${PK}"public access to <i>science</i>".`}, '/en'], ['frenchQuote', {descEn: 'Plain English.', descFr: 'La revue "Mer" et le reste.'}, '/fr_CA'],
                ['long', {descEn: lng, tagsEn: `<!-- ${lng} -->\n<meta name="u20-check" content="custom">`}, '/en']]) {
                await as(`${M.path}mg`, M.path); await openTab(M.path); await fillTab(v);
                const sv = await saveTab(`t-42-${k}`, 'M');
                await visitor();
                const d = await src(cu(M.path, home), `t-43-home-${k}`, {png: true});
                o[k] = {save: {status: sv.status, statuses: sv.statuses, sameAfterReload: sv.afterReload && (v.descFr ? sv.afterReload.desc.fr === v.descFr : sv.afterReload.desc.en === v.descEn), tagsLength: sv.afterReload && sv.afterReload.tags.en.length}, raw: flat(d.descriptionRaw && d.descriptionRaw.text.split('\n')[0], 260), content: d.dom && flat(d.dom.descriptionContent, 200), length: d.dom && (d.dom.descriptionContent || '').length, first: d.dom && d.dom.bodyFirstLines, customInHead: d.dom && d.dom.customInHead};
            }
            o.siteHome = (await raw(app.url('/index.php/index/en'))).description;
            await as(`${M.path}mg`, M.path); await openTab(M.path); await fillTab({descEn: 'Letters about still water.', descFr: '', tagsEn: '<meta name="u20-check" content="custom">\nPlain words'}); o.restore = (await saveTab('t-44-restore', 'M', {reread: false})).statuses;
            fact('a1b', o);
        });

        // ============================================================ leave: a change left through a link, the caret in the box and out of it
        if (on('leave')) await sect('leave', async () => {
            const o = {};
            const trip = async (k, open, link, caretIn) => {
                await open(); const before = await descBox('en').inputValue(); const t0 = Date.now();
                await descBox('en').click(); await page.keyboard.press('End'); await page.keyboard.type(' unsaved words');
                if (!caretIn) await page.getByRole('heading', {level: 1}).first().click();
                const caret = await page.evaluate(() => document.activeElement && document.activeElement.id);
                const a = link(); const href = strip(await a.getAttribute('href'));
                await a.click(); await page.waitForLoadState('load').catch(() => {}); await idle(page); await sleep(500);
                const s = await snap(`l-${k}-left`);
                const r = {before, caret, pressed: href, landed: strip(page.url()), asked: since(jsDialogs, t0), windows: s.text && s.text.dialog, notices: s.notices};
                await page.goBack().catch(() => {}); await idle(page); await sleep(500);
                await page.getByRole('tab', {name: 'Search Indexing', exact: true}).first().click().catch(() => {}); await sleep(500);
                r.afterBack = await descBox('en').inputValue().catch(() => null);
                await open(); r.reopened = await descBox('en').inputValue(); r.stored = storedOf(M.id)[0];
                o[k] = r;
            };
            await as(`${M.path}mg`, M.path);
            const side = () => page.locator('a[href*="/management/settings/website"]:visible').first();
            await trip('caret-in', () => openTab(M.path), side, true); await trip('caret-out', () => openTab(M.path), side, false);
            await as('admin');
            const crumb = () => page.locator('main a[href*="/admin/contexts"]:visible, nav a[href*="/admin/contexts"]:visible, a[href*="/index/en/admin"]:visible').first();
            await trip('wizard-caret-in', () => wizardAt(M.id), crumb, true); await trip('wizard-caret-out', () => wizardAt(M.id), crumb, false);
            fact('leave2', o);
        });

        // ============================================================ wizard: the Site Administrator's Settings Wizard
        if (on('wizard')) await sect('wizard', async () => {
            const o = {};
            // the manager types the wizard's address
            await as(`${M.path}mg`, M.path);
            o.managerWizard = await classify(await go(app.url(`/index.php/index/en/admin/wizard/${M.id}`)), 'w-00-manager-wizard-typed');
            o.managerContexts = await classify(await go(app.url('/index.php/index/en/admin/contexts')), 'w-00-manager-contexts-typed');
            await as('admin');
            const firstTab = isOJS ? 'Journal Settings' : isOMP ? 'Setup' : 'Server Settings';
            o.landing = await openWizardTab(M.name, null);
            await snap('w-01-wizard-landing', {landing: o.landing}, {png: true});
            await page.getByRole('tab', {name: firstTab, exact: true}).first().click().catch((e) => { o.firstTabErr = String(e.message).slice(0, 120); });
            await idle(page); await sleep(500);
            o.sideTabs = await page.getByRole('tab').allInnerTexts().then((a) => a.map((x) => flat(x, 60))).catch(() => []);
            await page.getByRole('tab', {name: 'Search Indexing', exact: true}).first().click().catch((e) => { o.sideErr = String(e.message).slice(0, 120); });
            await idle(page); await sleep(700);
            await loc(page, 'Settings Wizard: side tab "Search Indexing"', page.getByRole('tab', {name: 'Search Indexing', exact: true}));
            o.form = await formRead();
            o.french = await showFrench();
            o.values = {en: await descBox('en').inputValue().catch(() => null), fr: await descBox('fr_CA').inputValue().catch(() => null), tagsEn: await tagsBox('en').inputValue().catch(() => null)};
            await snap('w-02-wizard-search-indexing', {form: o.form, values: o.values}, {png: true});
            await descBox('en').fill('Wizard description K1');
            o.save = await saveTab('w-03-wizard-save', 'M', {reread: false});
            o.save.contextIdInUrl = o.save && traffic.filter((x) => /\/api\/v1\/contexts\//.test(x.url) && x.method !== 'GET').slice(-1).map((x) => x.url)[0];
            await page.reload(); await idle(page);
            await page.getByRole('tab', {name: firstTab, exact: true}).first().click().catch(() => {}); await idle(page);
            await page.getByRole('tab', {name: 'Search Indexing', exact: true}).first().click().catch(() => {}); await idle(page); await sleep(500);
            o.wizardAfterReload = await descBox('en').inputValue().catch(() => null);
            // the wizard's "Plugins" tab (Actors: enable or disable the three plugins)
            await page.getByRole('tab', {name: 'Plugins', exact: true}).first().click().catch((e) => { o.pluginsErr = String(e.message).slice(0, 120); });
            await idle(page); await sleep(1000);
            await page.locator('tr.gridRow').first().waitFor({timeout: T}).catch(() => {});
            o.wizardPlugins = {};
            for (const n of ['Dublin Core Indexing Plugin', 'Google Scholar Indexing Plugin', 'Google Analytics Plugin']) o.wizardPlugins[n] = await readRow(n);
            await snap('w-04-wizard-plugins', {rows: o.wizardPlugins}, {png: true});
            // the journal's own tab reads the wizard's save
            await as(`${M.path}mg`, M.path);
            await openTab(M.path);
            o.ownTab = await descBox('en').inputValue().catch(() => null);
            await snap('w-05-own-tab-after-wizard', {value: o.ownTab});
            await visitor();
            o.home = brief(await src(cu(M.path, '/en'), 'w-06-home-after-wizard'));
            fact('wizard', {managerWizard: o.managerWizard, managerContexts: o.managerContexts, landing: o.landing, sideTabs: o.sideTabs, form: o.form, values: o.values,
                save: o.save && {status: o.save.status, statuses: o.save.statuses, db: o.save.db, url: o.save.contextIdInUrl, crashes: o.save.crashes}, wizardAfterReload: o.wizardAfterReload,
                plugins: o.wizardPlugins, ownTab: o.ownTab, home: o.home, errs: [o.firstTabErr, o.sideErr, o.pluginsErr].filter(Boolean)});
            // restore the English text (the effects phase reads it)
            await as(`${M.path}mg`, M.path);
            await openTab(M.path);
            await fillTab({descEn: 'Letters about still water.'});
            await saveTab('w-07-restore', 'M', {reread: false});
        });

        // ============================================================ wizlang: the wizard's tab beside Distribution's, by primary and "Forms" language
        if (on('wizlang')) await sect('wizlang', async () => {
            const o = {};
            const CASES = {
                L1: ['primary French, Forms French', {primaryLocale: 'fr_CA', supportedLocales: ['fr_CA', 'en'], supportedFormLocales: ['fr_CA']}], L2: ['primary French, Forms French and English', {primaryLocale: 'fr_CA', supportedLocales: ['fr_CA', 'en'], supportedFormLocales: ['fr_CA', 'en']}],
                L3: ['primary English, Forms English and French', {primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}], L4: ['primary English alone', {primaryLocale: 'en', supportedLocales: ['en'], supportedFormLocales: ['en']}]};
            o.sitePrimary = db('select primary_locale from site');
            await as('admin');
            for (const [k, [what, context]] of Object.entries(CASES)) {
                const p = `${tag('u20k1')}${k.toLowerCase()}`;
                const c = await app.api.createContext({tag: p, context: {name: {en: `Letters ${p}`, fr_CA: `Lettres ${p}`}, ...context}, users: [{username: `${p}mg`, roles: ['manager']}]});
                const r = {what, path: c.path};
                await openTab(c.path); r.distribution = await readPanel(); await snap(`y-${k}-distribution`, {}, {png: true});
                const first = page.locator('[id^="searchIndexing-searchDescription-control"]:visible').first();
                await first.fill('From Distribution'); r.distributionSave = await savePanel(); r.stored1 = storedOf(c.contextId);
                await wizardAt(c.contextId); r.wizard = await readPanel(); await snap(`y-${k}-wizard`, {}, {png: true});
                const box = page.locator('[id^="searchIndexing-searchDescription-control"]:visible').first();
                if (await box.count()) await box.fill('From the wizard');
                r.wizardSave = await savePanel(); await snap(`y-${k}-wizard-saved`); r.stored2 = storedOf(c.contextId);
                await openTab(c.path); r.distributionAfter = (await readPanel()).boxes;
                o[k] = r;
            }
            fact('wizlang', o);
        });

        // ============================================================ effects: mail, notifications, log; the description elsewhere
        if (on('effects')) await sect('effects', async () => {
            const o = {};
            const P = S.pubs.M;
            const people = ['mg', 'se', 'rd', 'au'].map((s) => `${M.path}${s}@mail.test`).concat([`principal${M.path}@mail.test`, 'admin@mail.test']);
            const mailCount = async () => { const r = {}; for (const e of people) r[e] = await app.mail.count({to: e}).catch((x) => `err ${String(x.message).slice(0, 60)}`); return r; };
            const counts = () => ({notifications: db(`select count(*) from notifications where context_id=${M.id}`), eventLog: db(`select count(*) from event_log where assoc_type=1048585 and assoc_id=${P.sid}`), eventLogAll: db('select count(*) from event_log')});
            // the feeds before (English text saved by the wizard phase's restore)
            await visitor();
            const feed = async (u, name) => {
                const r = await page.goto(u).catch(() => null);
                const body = r ? await r.text().catch(() => '') : '';
                const d = (body.match(/<channel[\s\S]*?<description>([\s\S]*?)<\/description>/) || body.match(/<subtitle[^>]*>([\s\S]*?)<\/subtitle>/) || [])[1] || null;
                record(name, {url: strip(u), final: strip(page.url()), status: r ? r.status() : null, ct: r ? r.headers()['content-type'] : null, channelDescription: d, head: body.slice(0, 900)});
                return {status: r ? r.status() : null, final: strip(page.url()), channelDescription: d};
            };
            o.webFeedRss2 = await feed(cu(M.path, '/en/gateway/plugin/WebFeedGatewayPlugin/rss2'), 'e-01-webfeed-rss2');
            o.webFeedAtom = await feed(cu(M.path, '/en/gateway/plugin/WebFeedGatewayPlugin/atom'), 'e-01-webfeed-atom');
            o.webFeedRss2Fr = await feed(cu(M.path, '/fr_CA/gateway/plugin/WebFeedGatewayPlugin/rss2'), 'e-01-webfeed-rss2-fr');
            await go(cu(M.path, '/en'));
            if (isOJS) {
                o.annFeedRss2 = await feed(cu(M.path, '/en/gateway/plugin/AnnouncementFeedGatewayPlugin/rss2'), 'e-02-annfeed-rss2');
                o.annFeedAtom = await feed(cu(M.path, '/en/gateway/plugin/AnnouncementFeedGatewayPlugin/atom'), 'e-02-annfeed-atom');
            }
            if (isOJS) { o.annFeedFr = await feed(cu(M.path, '/fr_CA/gateway/plugin/AnnouncementFeedGatewayPlugin/rss2'), 'e-02-annfeed-rss2-fr'); await go(cu(M.path, '/en')); }
            else o.annFeedControl = await raw(cu(M.path, '/en/gateway/plugin/AnnouncementFeedGatewayPlugin/rss2')).then((r) => ({status: r.status, final: r.final, type: r.type, title: r.title}));
            // the other end: a "Journal Summary" of its own
            sql(app, `insert into ${SETTINGS} (${IDCOL}, locale, setting_name, setting_value) values (${M.id}, 'en', 'description', '<p>A summary of its own.</p>')`);
            o.withSummary = {web: await feed(cu(M.path, '/en/gateway/plugin/WebFeedGatewayPlugin/rss2'), 'e-02-webfeed-summary'), ann: isOJS ? await feed(cu(M.path, '/en/gateway/plugin/AnnouncementFeedGatewayPlugin/rss2'), 'e-02-annfeed-summary') : null};
            sql(app, `delete from ${SETTINGS} where ${IDCOL} = ${M.id} and setting_name = 'description'`); await go(cu(M.path, '/en'));
            // a save on the tab, with the mail catcher, notifications and logs counted before and after
            await as(`${M.path}mg`, M.path);
            o.before = {mail: await mailCount(), ...counts()};
            await openTab(M.path);
            await fillTab({descEn: 'Letters about still water.', tagsEn: '<meta name="u20-check" content="custom">'});
            o.save = await saveTab('e-03-save', 'M', {reread: false});
            await sleep(3000);
            o.after = {mail: await mailCount(), ...counts()};
            // the side menu's notification bell / tasks after the save
            await go(cu(M.path, '/en/dashboard/editorial'));
            o.dashboardAfter = await snap('e-04-dashboard-after-save');
            // the workflow's activity log of the published item (the submission log)
            await go(cu(M.path, `/en/dashboard/editorial?workflowSubmissionId=${P.sid}`));
            const hist = page.getByRole('button', {name: /Activity Log|History/}).first();
            if (await hist.count()) { await hist.click().catch(() => {}); await idle(page); await sleep(800); }
            o.activityLog = await snap('e-05-activity-log');
            await closeWin();
            fact('effects', o);
        });

        // ============================================================ lockss {OJS}: the LOCKSS and CLOCKSS pages' "Description"
        if (on('lockss')) await sect('lockss', async () => {
            const o = {};
            await visitor();
            o.unticked = {}; for (const g of ['lockss', 'clockss']) { const r = await go(cu(M.path, `/en/gateway/${g}`)); o.unticked[g] = {status: r && r.status ? r.status() : null, final: strip(page.url()), title: await page.title()}; await snap(`e-06-${g}-unticked`); }
            await as(`${M.path}mg`, M.path);
            // LOCKSS / CLOCKSS {OJS}: Distribution's archiving tab, ticked on screen, the pages read
            if (isOJS) {
                await go(cu(M.path, '/en/management/settings/distribution'));
                o.distTabs = await page.getByRole('tab').allInnerTexts().then((a) => a.map((x) => flat(x, 60))).catch(() => []);
                const arch = page.getByRole('tab', {name: /Archiving/}).first();
                if (await arch.count()) {
                    await arch.click(); await idle(page); await sleep(700);
                    await page.getByRole('tab', {name: 'LOCKSS and CLOCKSS', exact: true}).first().click().catch(() => {}); await idle(page); await sleep(700);
                    const lk = page.getByRole('checkbox', {name: /LOCKSS/}).first();
                    const ck = page.getByRole('checkbox', {name: /CLOCKSS/}).first();
                    o.archivingTab = await snap('e-06-archiving-tab', {}, {png: true});
                    if (await lk.count()) await lk.check().catch(() => {});
                    if (await ck.count()) await ck.check().catch(() => {});
                    const f = page.locator('form').filter({has: lk}).first();
                    const w = page.waitForResponse((x) => /\/api\/v1\/contexts\//.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null);
                    await f.getByRole('button', {name: 'Save', exact: true}).click().catch(() => {});
                    const r = await w; o.archivingSave = r ? r.status() : null;
                    await sleep(1500);
                } else o.archivingTab = 'no Archiving tab';
                await visitor();
                for (const g of ['lockss', 'clockss']) {
                    const r = await go(cu(M.path, `/en/gateway/${g}`));
                    const rows = await page.locator('table.data tr').allInnerTexts().then((a) => a.map((x) => flat(x, 200))).catch(() => []);
                    o[g] = {status: r && r.status ? r.status() : null, final: strip(page.url()), descriptionRow: rows.filter((x) => /^Description/.test(x))};
                    await snap(`e-07-${g}`, {rows});
                }
            }
            fact('lockss', o);
        });

        // ============================================================ fronly: the only texts are in the second language
        if (on('fronly')) await sect('fronly', async () => {
            const o = {};
            await as(`${F.path}mg`, F.path); await openTab(F.path); await fillTab({descFr: 'Lettres seulement en français.', tagsFr: '<meta name="u20-check" content="custom">'});
            o.save = await savePanel(); o.stored = storedOf(F.id); await snap('f-01-french-only', {}, {png: true});
            await visitor();
            for (const l of ['en', 'fr_CA']) for (const p of ['', '/about']) o[`${l}${p}`] = await raw(cu(F.path, `/${l}${p}`)).then((r) => ({final: r.final, description: r.description, custom: r.custom}));
            await snap('f-02-about-fr');
            fact('fronly', o);
        });

        // ============================================================ noindex: Rule 11, Settings 8
        if (on('noindex')) await sect('noindex', async () => {
            const o = {};
            // before: enabled (a new journal)
            await visitor();
            o.before = {home: brief(await src(cu(N.path), 'n-00-home-enabled-signedout')), siteIndex: await src(app.url('/index.php/index/en/sitemap'), 'n-00-site-sitemap').then((h) => ({status: h.status, final: h.final}))};
            o.before.siteIndexLists = (await page.content()).includes(`/${N.path}/sitemap`);
            await as('admin');
            let cb = await hostedEdit(N.name);
            o.defaultTicked = await cb.isChecked();
            o.boxLabel = await cb.evaluate((e) => (e.closest('label') || e.parentElement).innerText.trim()).catch(() => null);
            await snap('n-01-hosted-edit', {ticked: o.defaultTicked, label: o.boxLabel}, {png: true});
            await cb.uncheck();
            o.untickSave = await hostedSave();
            await snap('n-02-hosted-saved', {save: o.untickSave});
            // the manager: home and editorial pages
            await as(`${N.path}mg`, N.path);
            o.mgrHome = brief(await src(cu(N.path), 'n-03-home-manager', {png: true}));
            o.mgrItem = brief(await src(itemPage(N.path, S.pubs.N.sid), 'n-03-item-manager'));
            o.mgrDashboard = brief(await src(cu(N.path, '/dashboard/editorial'), 'n-03-dashboard-manager'));
            o.mgrSettings = brief(await src(cu(N.path, '/management/settings/distribution'), 'n-03-settings-manager'));
            o.mgrSitemap = await src(cu(N.path, '/sitemap'), 'n-03-sitemap-manager').then((h) => ({status: h.status, final: h.final, title: h.title}));
            o.mgrSitemap.isXml = /urlset/.test(await page.content().catch(() => ''));
            { const a = await publicAddresses(N.path, S.pubs.N.sid, ''); const rows = await rawAll(a.all); record('n-public', rows); o.mgrPublic = group(rows); o.mgrEditorial = group(await rawAll(EDITORIAL.map((p) => cu(N.path, p)))); }
            // signed out
            await visitor();
            o.outPublic = group(await rawAll(['', '/about', '/login', '/user/register', '/login/lostPassword', '/nosuchpage'].map((p) => cu(N.path, p)).concat(itemPage(N.path, S.pubs.N.sid))));
            o.outHome = brief(await src(cu(N.path), 'n-04-home-signedout', {png: true}));
            o.outSitemap = await src(cu(N.path, '/sitemap'), 'n-04-sitemap-signedout').then((h) => ({status: h.status, final: h.final, title: h.title}));
            await go(app.url('/index.php/index/en/sitemap'));
            o.siteIndexListsWhileOff = (await page.content()).includes(`/${N.path}/sitemap`);
            await snap('n-05-site-sitemap-off');
            // the admin ticks it again; the manager reloads
            await as('admin');
            cb = await hostedEdit(N.name);
            o.shownUnticked = !(await cb.isChecked());
            await cb.check();
            o.retickSave = await hostedSave();
            await as(`${N.path}mg`, N.path);
            o.mgrHomeAfter = brief(await src(cu(N.path), 'n-06-home-manager-reticked'));
            o.mgrDashboardAfter = brief(await src(cu(N.path, '/dashboard/editorial'), 'n-06-dashboard-manager-reticked'));
            await visitor();
            o.outHomeAfter = brief(await src(cu(N.path), 'n-07-home-signedout-reticked'));
            // control: M, enabled all along
            o.mControl = brief(await src(cu(M.path, '/en'), 'n-08-m-control'));
            fact('noindex', o);
        });

        // ============================================================ ga: Google Analytics on G: the window's "OK", the visits, the counts
        if (on('ga')) await sect('ga', async () => {
            const o = {};
            const google = []; page.on('request', (r) => { if (/google/.test(new URL(r.url()).hostname)) google.push({at: Date.now(), url: r.url().slice(0, 220), from: strip(page.url())}); });
            const answers = []; page.on('response', (r) => { if (/google/.test(new URL(r.url()).hostname)) answers.push({at: Date.now(), status: r.status(), url: r.url().slice(0, 90)}); });
            const people = ['mg', 'se', 'rd', 'au'].map((s) => `${G.path}${s}@mail.test`).concat(`principal${G.path}@mail.test`);
            const counts = async () => { const mail = {}; for (const e of people) mail[e.slice(-14)] = await app.mail.count({to: e}).catch((x) => flat(x.message, 60)); return {mail, notifications: db(`select count(*) from notifications where context_id=${G.id} and level > 1`), log: db(`select count(*) from event_log where assoc_id=${S.pubs.G.sid}`)}; };
            await as(`${G.path}mg`, G.path); await openPlugins(G.path);
            o.rows = {}; for (const n of ['Dublin Core Indexing Plugin', 'Google Scholar Indexing Plugin', 'Google Analytics Plugin']) o.rows[n] = await readRow(n);
            o.annFeedRow = (await pRow('Announcement Feed Plugin').count()) > 0;
            await snap('p-01-plugins', {rows: o.rows}, {png: true});
            if (o.rows['Google Analytics Plugin'].enabled) { await setRow('Google Analytics Plugin', false); await openPlugins(G.path); }
            o.before = await counts();
            o.on = await setRow('Google Analytics Plugin', true); o.onNotices = (await snap('p-02-ga-ticked')).notices;
            await visitor(); o.noNumber = (await raw(cu(G.path))).gtag;
            await as(`${G.path}mg`, G.path); await openPlugins(G.path);
            const w = await gaWindow('ticked'); o.window = w.window && w.window.box;
            await screen(page); // empties the notices seen so far
            await dialog().locator('input[name="googleAnalyticsSiteId"]').fill('G-TEST12345');
            const wr = page.waitForResponse((r) => r.request().method() === 'POST' && /manage/.test(r.url()), {timeout: T}).catch(() => null);
            await dialog().getByRole('button', {name: 'OK', exact: true}).click(); const rr = await wr; o.ok = rr ? rr.status() : null;
            await sleep(1500); await idle(page); const s = await snap('p-03-ga-ok', {}, {png: true}); o.okShown = {notices: s.notices, dialog: s.text && s.text.dialog};
            o.after = await counts();
            await visitor();
            const a = await publicAddresses(G.path, S.pubs.G.sid, '');
            for (const [k, u] of Object.entries({home: cu(G.path), item: itemPage(G.path, S.pubs.G.sid), login: cu(G.path, '/login'), ...Object.fromEntries(a.viewers.map((v, i) => [`viewer${i}`, v]))})) { const t0 = Date.now(); await go(u); await sleep(12_000); if (/^viewer/.test(k)) await snap(`p-04-${k}`, {}, {png: true}); o[`visit-${k}`] = {asked: strip(u), final: strip(page.url()), requests: since(google, t0).map((x) => x.url), answers: since(answers, t0).map((x) => `${x.status} ${x.url}`)}; }
            const pub = await rawAll(a.all); record('p-public', pub); o.public = group(pub);
            await as(`${G.path}mg`, G.path); const t1 = Date.now(); await go(cu(G.path, '/dashboard/editorial')); await sleep(2000); o.dashboardRequests = since(google, t1).length;
            const ed = await rawAll(EDITORIAL.map((p) => cu(G.path, p))); o.editorial = group(ed);
            o.site = (await raw(app.url('/index.php/index/en'))).gtag; o.other = (await raw(cu(SS.path))).gtag;
            await openPlugins(G.path); o.off = await setRow('Google Analytics Plugin', false); o.end = await counts();
            await visitor(); o.homeOff = (await raw(cu(G.path))).gtag;
            o.item = await raw(itemPage(G.path, S.pubs.G.sid)).then((r) => ({dc: r.dc, citation: r.citation})); { const b = await (await page.request.get(itemPage(G.path, S.pubs.G.sid))).text(); o.item.dcSchemaLink = /rel="schema\.DC"/.test(b); }
            fact('ga', o);
        });

        // ============================================================ noadmin: the Site Administrator without a manager role in X
        if (on('noadmin')) await sect('noadmin', async () => {
            const o = {};
            await as('admin', X.path);
            await go(cu(X.path, '/management/settings/access'));
            const table = page.locator('table').filter({hasText: /\badmin\b/}).first();
            await table.waitFor({state: 'visible', timeout: T}).catch(() => {});
            const adminRow = table.locator('tr').filter({hasText: /\badmin\b/}).first();
            await adminRow.locator('button').last().click().catch(() => {}); await idle(page);
            await page.getByRole('menuitem', {name: /^Edit$/}).first().click().catch(() => {});
            await page.waitForURL(/management\/settings\/user\/\d+/, {timeout: T}).catch(() => {});
            await idle(page);
            await page.getByRole('button', {name: /Remove Role/i}).first().waitFor({state: 'visible', timeout: 15_000}).catch(() => {});
            o.rolesBefore = await page.locator('tr').filter({has: page.getByRole('button', {name: /Remove Role/i})}).evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim())).catch(() => []);
            const roleRow = page.locator('tr').filter({hasText: /manager/i}).filter({has: page.getByRole('button', {name: /Remove Role/i})}).first();
            if (await roleRow.count()) {
                await roleRow.getByRole('button', {name: /Remove Role/i}).click(); await idle(page);
                const dlg = page.locator('[role="dialog"]:visible').filter({hasText: /Remove Role/i}).last();
                await dlg.waitFor({state: 'visible', timeout: 15_000}).catch(() => {});
                const w = page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\//.test(r.url()), {timeout: 15_000}).catch(() => null);
                await dlg.getByRole('button', {name: /^Remove Role$/i}).click().catch(() => {});
                const rr = await w; o.removeRole = rr ? rr.status() : 'no request';
                await idle(page); await sleep(1200);
            }
            o.rolesAfter = await page.locator('tr').filter({has: page.getByRole('button', {name: /Remove Role/i})}).evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim())).catch(() => []);
            await snap('x-01-admin-roles-after', o);
            await as('admin');
            o.tab = await classify(await go(cu(X.path, '/management/settings/distribution')), 'x-02-admin-tab-no-manager-role');
            o.tab.siTab = await page.getByRole('tab', {name: 'Search Indexing', exact: true}).count().catch(() => 0);
            // on a journal the page opens under an "Error" window: "OK", then the tab and its "Save"
            const err = page.locator('[role="dialog"]:visible').filter({hasText: 'Error'}).last();
            o.errorWindow = (await err.count()) ? flat(await err.innerText(), 200) : null;
            if (o.errorWindow) { await shot(page, 'x-02-error-window'); await err.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1500); await idle(page); }
            if (await page.getByRole('tab', {name: 'Search Indexing', exact: true}).count()) {
                await page.getByRole('tab', {name: 'Search Indexing', exact: true}).first().click(); await idle(page); await sleep(500);
                await descBox('en').fill('Admin on the own tab'); o.ownTabSave = await savePanel(); o.ownTabStored = storedOf(X.id); await snap('x-02-own-tab-saved', {}, {png: true});
            }
            // the wizard's tab still opens for the admin
            await openWizardTab(X.name, null);
            const firstTab = isOJS ? 'Journal Settings' : isOMP ? 'Setup' : 'Server Settings';
            await page.getByRole('tab', {name: firstTab, exact: true}).first().click().catch(() => {}); await idle(page);
            await page.getByRole('tab', {name: 'Search Indexing', exact: true}).first().click().catch(() => {}); await idle(page); await sleep(500);
            o.wizardBox = await descBox('en').count().catch(() => 0);
            if (o.wizardBox) {
                await descBox('en').fill('Admin without manager role');
                const s = await saveTab('x-03-wizard-save-no-manager-role', 'X', {reread: false});
                o.wizardSave = {status: s.status, statuses: s.statuses, db: s.db, crashes: s.crashes};
            }
            fact('noadmin', o);
        });
        // ============================================================ create: a context made on "Create Journal" ("Create Press", "Create Server")
        if (on('create')) await sect('create', async () => {
            const o = {}; const c = `${tag('u20k1')}c`;
            await as('admin'); await go(app.url('/index.php/index/en/admin/contexts'));
            await page.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click();
            await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
            const ticks = () => f.locator('input[type=checkbox], input[type=radio]').evaluateAll((els) => els.map((e) => ({name: e.name, value: e.value, checked: e.checked, label: (e.closest('label') || e.parentElement).innerText.replace(/\s+/g, ' ').trim().slice(0, 80)})));
            o.asOpened = await ticks(); await snap('c-01-create-window', {}, {png: true});
            await f.locator('[id^="context-name-control"]').first().fill(`K1 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c);
            await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
            await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            o.asSaved = await ticks();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; o.status = r.status();
            if (o.status >= 400) { o.refused = flat(await r.text(), 500); await snap('c-02-refused', {}, {png: true}); }
            await sleep(2500); await idle(page); o.landed = strip(page.url());
            const id = db(`select ${IDCOL} from ${TABLE} where path='${c}'`); o.enabled = db(`select enabled from ${TABLE} where path='${c}'`);
            await wizardAt(id); o.wizard = await readPanel(); await snap('c-03-wizard-tab', {}, {png: true});
            await openTab(c); o.tab = await readPanel(); await snap('c-04-tab', {}, {png: true});
            const pg = async () => rawAll([cu(c), cu(c, '/about'), cu(c, '/login'), cu(c, '/management/settings/distribution')]);
            o.admin = group(await pg()); await visitor(); o.signedOut = group(await pg());
            const cb = await (async () => { await as('admin'); return hostedEdit(`K1 made ${c}`); })(); o.editTicked = await cb.isChecked(); await snap('c-05-edit-window');
            fact('create', o);
        });
    } finally {
        save();
        await close();
    }
});
