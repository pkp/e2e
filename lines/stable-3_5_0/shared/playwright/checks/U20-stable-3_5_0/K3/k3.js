// U20 on stable-3_5_0, claim check chunk K3: the bibliographic tags of an article and a preprint, and the shared rows on a book's page.
// Spec: lines/stable-3_5_0/docs/specs/U20-search-engine-metadata-and-analytics.md, Fields (the two tag tables), Rules 12 to 15,
// Settings 3 and 4, register A6 to A9, OJS1, OPS1, notes td5, td6.
//
// PART= one or more of (comma separated; default all, this order). `seed` writes k3-state-<run>-<app>.json, which every later part
// reads, so a part runs again alone under the same PROBE_RUN; RESEED=1 seeds afresh.
//   seed     two contexts. M: English and French, named in both, DOIs with a prefix, every "Metadata" item offered. Items: rich (not
//            published), fr (submitted in French by b, whose account has an English name only), v and {OJS} w (for versions), p (for the
//            name). N: English and French, named in English only, no DOI prefix. Items: plain (nothing optional), frn (in French)
//   prep     rich on screen: a "Metadata" page left unsaved, two contributors added (one with two affiliations, one with none) and
//            reordered, "Preview" pressed before the publish, Coverage/Type/Rights/Source {OMP: agencies}, the license on Distribution, {OJS} "Pages", published
//   read     rich, plain, fr, frn signed out, as a Reader and as the manager, in English and in French; every address a tag names, followed;
//            the pages of rich's galleys
//   edit     the published rich's prefix, title (italics) and abstract (two paragraphs) typed again ("&", "<"), saved, read at the next load (Rule 12, A7)
//   rights   plain's "Permissions & Disclosure": holder emptied, year emptied, a license address
//   journal  {OJS} td5, td6: "Masthead" (labels, ISSNs, abbreviation), "Pages" at five values, the issue's volume, number and year
//   version  Rule 12's dates, Rule 13, A8: v (first published 2025-03-15) and {OJS} w (2026-01-15, an issue of 2026) get a second version
//   name     A9: p unpublished, its first contributor given a "Preferred Public Name", published again
//   urn      {OJS OMP} a context with the URN plugin: "Assign" on the item, published again
//   plugins  Rule 15, Settings 3, 4: each row unticked ("Cancel", then "OK") and ticked, the page read each time
//   made     Settings 3, 4 on a context made on "Create Journal" ("Create Press", "Create Server"): its three rows
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U20-stable-3_5_0 PROBE_AGENT=ccK3 bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <ojs|omp|ops> lines/stable-3_5_0/shared/playwright/checks/U20-stable-3_5_0/K3/k3.js
//   each app twice, PROBE_RUN s1 then s2. No other script is needed. No assertions: the script records, the reader judges
//   (k3-facts-<run>-<app>.json, one snapshot per screen).
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, outFile} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'prep', 'read', 'edit', 'rights', 'journal', 'version', 'name', 'urn', 'plugins', 'made'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php\//, '');

/** Every tag of the page source's head the two plugins and the version rules write, in source order, as text; plus the head itself. */
function headTags(html) {
    const head = (html.match(/<head[\s\S]*?<\/head>/i) || [''])[0]; const out = [];
    for (const m of head.matchAll(/<(meta|link)\b[^>]*>/gi)) {
        const attr = (n) => { const x = m[0].match(new RegExp(`\\s${n}\\s*=\\s*"([^"]*)"`, 'i')); return x ? x[1] : null; };
        const name = attr('name'); const r = attr('rel');
        if (name && /^(citation_|gs_|DC\.|robots$)/i.test(name)) out.push(`${name}${attr('xml:lang') ? `[${attr('xml:lang')}]` : ''}=${attr('content')}`);
        else if (r && /^(schema\.DC|canonical)$/i.test(r)) out.push(`${r}->${attr('href')}`);
    }
    return {head, out};
}
const only = (tags, re) => tags.filter((x) => re.test(x));

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const UNPUBLISH = isOPS ? 'Unpost' : 'Unpublish'; const ENTRY = isOJS ? 'Issue' : isOMP ? 'Catalog Entry' : 'Preprint entry';
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf'; const HTML = isOPS ? 'preprint.html' : 'article.html'; const DOCX = isOPS ? 'preprint.docx' : 'article.docx';
    const I24 = {volume: 3, number: '7', year: 2024}; const I25 = {volume: 4, number: '1', year: 2025}; const I26 = {volume: 5, number: '1', year: 2026};
    const issueLabel = (i) => `Vol. ${i.volume} No. ${i.number} (${i.year})`;
    const STATE = outFile('k3-state.json');
    const S = !process.env.RESEED && fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
    const keep = () => fs.writeFileSync(STATE, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('k3-facts', {[k]: v}, {merge: true}); console.log(`[k3 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 500)); };
    const {page, close} = await launch(app); const guest = await launch(app); const g = guest.page;
    const asked = []; page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const bad = []; for (const [w, p] of [['signed in', page], ['visitor', g]]) p.on('response', (r) => { if (r.status() >= 400) bad.push(`${w}: ${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 160)}`); });
    const snap = async (name, p = page, extra = {}, png = true) => { const s = await screen(p).catch((e) => ({error: flat(e.message)})); record(`k3-${name}`, {...s, ...extra}); if (png) await shot(p, `k3-${name}`).catch(() => {}); return s; };
    const wait = async (ms = 700, p = page) => { await idle(p); await sleep(ms); await idle(p); };
    const parts = {};
    async function part(name, fn, when = true) {
        if (!PARTS.includes(name) || !when) return;
        const t0 = Date.now(); const o = {}; const b0 = bad.length; const a0 = asked.length;
        try { await fn(o); parts[name] = {ok: true}; } catch (e) { parts[name] = {ok: false, error: flat(e.stack, 900)}; console.log(`[${name} FAILED]`, parts[name].error); await snap(`zz-failed-${name}`); }
        parts[name].s = Math.round((Date.now() - t0) / 1000); o.bad = [...new Set(bad.slice(b0))]; o.asked = asked.slice(a0); keep();
        fact(name, o); record('k3-summary', parts, {merge: true});
    }
    async function step(o, k, fn) { try { o[k] = await fn(); } catch (e) { o[k] = {FAILED: flat(e.message, 500)}; await snap(`zz-step-${k}`); console.log(`[step ${k} FAILED]`, flat(e.message, 200)); } keep(); return o[k]; }

    // ------------------------------------------------------------------ seeding
    async function world(key, extra = {}, users = []) {
        const p = tag(`u20k3${RUN}${key}`); const {context = {}, ...rest} = extra;
        const people = [['mg', 'manager', {givenName: 'Mona', familyName: 'Manager'}], ['au', 'author', {givenName: 'Ada', familyName: 'Author', affiliation: 'Harbour University'}], ['rd', 'reader', {givenName: 'Rita', familyName: 'Reader'}], ...users];
        const r = await app.api.createContext({tag: p, context: {acronym: 'K3S', country: 'CA', ...context}, users: people.map(([k, role, n]) => ({username: `${p}${k}`, roles: [role], ...n})),
            ...(isOMP ? {} : {sections: [{title: {en: isOPS ? 'Sea Preprints' : 'Sea Articles', fr_CA: isOPS ? 'Prépublications de mer' : 'Articles de mer'}, abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}), ...rest});
        note(`K3 [${app.name}] ${RUN} ${key}: scratch context ${p}`);
        return {path: p, id: r.contextId, subs: {}, issues: r.issues || []};
    }
    const READY = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    async function sub(C, key, spec = {}, who = 'au') {
        const i = Object.keys(C.subs).length;
        const r = await app.api.createSubmission({tag: `${C.path}s${i}`, context: C.path, submitter: `${C.path}${who}`, title: `${key} ${C.path}`, ...READY, ...spec});
        C.subs[key] = {id: r.submissionId, pub: r.publicationId, galleys: r.galleys, formats: r.publicationFormats, chapters: r.chapters}; keep(); await sleep(1100);
        return C.subs[key];
    }
    const live = (issue) => ({published: true, ...(isOJS ? {issue} : {})});
    const files = (list) => (isOMP ? {publicationFormats: list.filter(([, f]) => f).map(([name, file]) => ({name, file}))} : {galleys: list.map(([label, file, x = {}]) => (file ? {label, file, ...x} : {label, ...x}))});
    const cu = (C, p = '', l = '') => app.url(`/index.php/${C.path}${l ? `/${l}` : ''}${p}`);
    const itemPath = (id) => `${isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/'}${id}`;
    const dbRows = (q) => String(sql(app, q)).split('\n').filter(Boolean);

    // ------------------------------------------------------------------ the page source
    /** An address opened in a browser window: the hops, the source's tags, what the page shows of the authors and the date. */
    async function source(name, url, {p = g, png = false} = {}) {
        const hops = []; const on = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === p.mainFrame()) hops.push(`${r.status()} ${rel(r.url())}`); } catch (e) { /* gone */ } };
        p.on('response', on); let r = null; let err; try { r = await p.goto(url); } catch (e) { err = flat(e.message, 200); } await idle(p).catch(() => {}); p.off('response', on);
        const html = r ? await r.text().catch(() => '') : ''; const {head, out} = headTags(html);
        const show = async (sel) => (await p.locator(sel).allInnerTexts().catch(() => [])).map((x) => flat(x, 300)).filter(Boolean);
        const o = {hops, err, landed: rel(p.url()), lang: (html.match(/<html[^>]*\slang="([^"]+)"/) || [])[1] || null, h1: flat(await p.locator('h1').first().innerText({timeout: 800}).catch(() => null), 160), tags: out,
            shown: {authors: await show('.obj_article_details .authors, .obj_preprint_details .authors, .obj_monograph_full .authors'), published: await show('.item.published, .date_published, .item.date_published'), versions: await show('.versions, .item.versions'), copyright: await show('.item.copyright')},
            links: [...new Set(await p.locator('a[href]').evaluateAll((l) => l.map((e) => `${e.innerText.replace(/\s+/g, ' ').trim().slice(0, 50)} -> ${e.getAttribute('href')}`)))].filter((x) => /\/(article|preprint)\/(view|download)\/|\/catalog\/(view|download|book)\/|\/version\//.test(x)).map((x) => x.replace(/https?:\/\/[^/]+\/index\.php\//, ''))};
        o.raw = {disciplines: head.includes('marine science'), rights: head.includes('K3 rights statement'), source: head.includes('K3 source statement')};
        await snap(name, p, {source: o}, png); return o;
    }
    const short = (o) => ({landed: o.landed, hops: o.hops, h1: o.h1, tags: o.tags, shown: o.shown});
    /** An address followed as a browser follows it. */
    async function follow(url) {
        const hops = []; const dl = []; const onR = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === g.mainFrame()) hops.push(`${r.status()} ${(r.headers()['content-type'] || '').split(';')[0]} ${rel(r.url())}`); } catch (x) { /* gone */ } }; const onD = (d) => { dl.push(d.suggestedFilename()); d.cancel().catch(() => {}); };
        await g.goto('about:blank'); g.on('response', onR); g.on('download', onD); await g.goto(url).catch(() => {}); await idle(g).catch(() => {}); await sleep(300); g.off('response', onR); g.off('download', onD);
        return {url: rel(url), hops, saved: dl[0], landed: rel(g.url()), h1: dl.length ? undefined : flat(await g.locator('h1').first().innerText({timeout: 800}).catch(() => null), 100)};
    }
    async function followTags(o, re) { const out = {}; for (const t of only(o.tags, re)) { const [k, ...v] = t.split('='); (out[k] = out[k] || []).push(await follow(v.join('=').replace(/&amp;/g, '&'))); } return out; }

    // ------------------------------------------------------------------ signing in, the settings forms
    const as = async (C, who) => { await signIn(page, `${C.path}${who}`, {contextPath: C.path}); await idle(page); };
    async function settings(C, slug, tabs) { await page.goto('about:blank'); await page.goto(cu(C, `/management/settings/${slug}`)); await wait(400); for (const t of tabs) { await page.locator(`[id="${t}-button"]`).first().click({timeout: T}); await wait(500); } }
    async function save(field, name) {
        const form = page.locator('form').filter({has: field}).first(); const answers = []; const on = (r) => { if (/\/api\/v1\//.test(r.url()) && r.request().method() !== 'GET') answers.push(`${r.status()} ${r.request().headers()['x-http-method-override'] || r.request().method()}`); };
        page.on('response', on); const o = {offered: await form.getByRole('button', {name: 'Save', exact: true}).isEnabled()}; await form.getByRole('button', {name: 'Save', exact: true}).click({timeout: 8000}).catch((e) => { o.press = flat(e.message, 100); });
        const seen = new Set(); for (let i = 0; i < 14; i++) { for (const x of await form.locator('[role="status"]').allInnerTexts().catch(() => [])) if (x.trim()) seen.add(flat(x)); if (seen.has('Saved')) break; await sleep(300); }
        await wait(400); page.off('response', on); Object.assign(o, {answers, status: [...seen], errors: (await form.locator('.pkpFieldError').allInnerTexts().catch(() => [])).map((x) => flat(x))}); const s = await snap(name); o.notices = s.notices; return o;
    }
    async function typeRich(id, text) {
        await page.waitForFunction((i) => !!window.tinymce?.get(i)?.initialized, id, {timeout: T}); await sleep(500); const b = page.frameLocator(`[id="${id}_ifr"]`).locator('body');
        await b.click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.press('Backspace'); if (text) await page.keyboard.type(text); await sleep(300); return page.evaluate((i) => window.tinymce.get(i).getContent(), id);
    }
    const box = (id) => page.locator(`[id="${id}"]`).last();
    const labelOf = async (id) => flat(await page.locator(`label[for="${id}"]`).first().innerText().catch(() => null), 120);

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
    async function publish(C, key, name, issue = I24) {
        await at(C, key); const o = {offered: await buttons(region('controls-right'))}; const b = ['Publish', 'Post', 'Schedule For Publication'].find((x) => o.offered.includes(x)); o.pressed = b; await right(b).click(); await wait(1500);
        const sel = page.locator('select[name="issueId"]').last();
        if (isOJS && await sel.isVisible().catch(() => false)) { const v = await sel.locator('option').evaluateAll((os, x) => (os.find((z) => z.textContent.trim() === x) || {}).value, issueLabel(issue)); await sel.selectOption(v); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500); }
        const win = page.locator('.pkpWorkflow__publishModal').last(); await win.waitFor({timeout: T}); o.window = flat(await win.innerText(), 260);
        const w = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null); await win.locator('.pkpFormPage__footer button').last().click(); const r = await w; o.status = r && r.status(); await wait(1500); await snap(`${name}-published`); o.left = await left(); return o;
    }
    async function unpublish(C, key, name) {
        await at(C, key); await right(UNPUBLISH).click(); await dialogButton(UNPUBLISH).waitFor({timeout: T});
        const w = page.waitForResponse((r) => /\/unpublish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null); await dialogButton(UNPUBLISH).click(); const r = await w; await wait(1500); await snap(`${name}-unpublished`); return {status: r && r.status(), left: await left()};
    }
    async function newVersion(C, key, name) { await at(C, key); await right('Create New Version').click(); await dialogButton('Yes').waitFor({timeout: T}); await dialogButton('Yes').click(); await wait(2500); await at(C, key); await snap(`${name}-version`); return left(); }

    // ------------------------------------------------------------------ contributors
    const rows = () => page.locator('.listPanel--contributor li.listPanel__item');
    const list = async () => (await rows().allInnerTexts()).map((x) => flat(x, 120));
    const contribWait = () => page.waitForResponse((r) => /\/contributors/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    async function addContributor(given, family, email, places) {
        const o = {places: []}; await page.locator('.listPanel--contributor').getByRole('button', {name: 'Add Contributor', exact: true}).click(); const d = page.getByRole('dialog', {name: 'Add Contributor'}); await d.waitFor({timeout: T}); await wait(800);
        await d.locator('input[name="givenName-en"]').fill(given); await d.locator('input[name="familyName-en"]').fill(family); await d.locator('input[name="email"]').fill(email); await d.locator('select[name="country"]').selectOption({label: 'Canada'});
        const author = d.getByRole('radio', {name: 'Author', exact: true}); if (await author.count()) await author.check();
        for (const x of places) o.places.push(await affiliation(d, x));
        await snap(`c-${given}-form`); const w = contribWait(); await d.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; o.status = r && r.status(); if (o.status >= 400) o.body = flat(await r.text(), 400); await d.waitFor({state: 'hidden', timeout: 15_000}).catch(() => { o.open = true; }); await wait(1200); return o;
    }
    async function affiliation(d, x) {
        const field = d.locator('#contributor-affiliations'); const i = field.locator('input.pkpAutosuggest__input, input[id^="headlessui-combobox-input"]').first(); const o = {x};
        await i.click(); await i.fill(x); await sleep(2500);
        const err = page.getByRole('dialog').filter({hasText: 'ROR API Error'}).last(); const errGone = async () => { if (await err.isVisible().catch(() => false)) { o.window = flat(await err.innerText(), 200); await err.getByRole('button', {name: 'OK', exact: true}).click().catch(() => {}); await sleep(500); } };
        await errGone(); const opt = field.locator('li.autosuggest__results-item, [role="option"]').filter({hasText: x}).first(); if (await opt.isVisible().catch(() => false)) await opt.click(); else { o.enter = true; await i.press('Enter'); }
        await sleep(600); await errGone(); const add = field.getByRole('button', {name: 'Add', exact: true}).first(); o.add = await add.count(); if (o.add) await add.click(); await sleep(700); o.rows = (await field.locator('tbody tr').allInnerTexts()).map((y) => flat(y, 80)); return o;
    }

    // ------------------------------------------------------------------ the Plugins tab
    const pRow = (name) => page.locator('tr.gridRow').filter({hasText: name}).first();
    async function openPlugins(C) { await settings(C, 'website', ['plugins']); await pRow('Google Scholar Indexing Plugin').waitFor({state: 'visible', timeout: T}); await wait(500); }
    const readRow = async (name) => ((await pRow(name).count()) ? {text: flat(await pRow(name).innerText(), 260), ticked: await pRow(name).getByRole('checkbox').first().isChecked()} : null);
    async function tick(name, button) {
        const b = pRow(name).getByRole('checkbox').first(); const o = {was: await b.isChecked()}; await screen(page); const w = button === 'Cancel' ? null : page.waitForResponse((r) => /plugin-grid\/(enable|disable)/.test(r.url()) && r.request().method() === 'POST', {timeout: 10_000}).catch(() => null);
        await b.click({noWaitAfter: true}); await sleep(1200); const d = page.locator('[role="dialog"]:visible').last();
        if (await d.count()) { o.window = flat(await d.innerText(), 300); o.name = await d.evaluate((e) => (e.getAttribute('aria-labelledby') ? (document.getElementById(e.getAttribute('aria-labelledby')) || {}).innerText : e.getAttribute('aria-label'))).catch(() => null); if (button) await d.getByRole('button', {name: button, exact: true}).click(); }
        if (w) { const r = await w; o.answer = r && r.status(); } await sleep(900); const s = await snap(`g-${name.replace(/\W+/g, '')}-${button || 'tick'}`); o.notices = s.notices; await wait(300); o.now = await pRow(name).getByRole('checkbox').first().isChecked(); return o;
    }
    const DC = 'Dublin Core Indexing Plugin'; const GS = 'Google Scholar Indexing Plugin'; const GA = 'Google Analytics Plugin';

    try {
        // ============================================================ seed
        await part('seed', async (o) => {
            if (S.seeded && !process.env.RESEED) { o.kept = true; return; }
            const two = {primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};
            const b = ['b', 'author', {givenName: 'Carlo', familyName: 'Corino'}]; const issues = isOJS ? {issues: [{...I24, published: true, datePublished: '2024-03-01'}, {...I25, published: true, datePublished: '2025-03-01'}, {...I26, published: true, datePublished: '2026-01-10'}]} : {};
            S.M = await world('m', {context: {...two, name: {en: 'Sea Letters', fr_CA: 'Lettres de mer'}}, ...issues, enableDois: true, doiPrefix: '10.1234', enabledDoiTypes: ['publication'], doiCreationTime: 'publication',
                metadata: Object.fromEntries(['keywords', 'subjects', 'disciplines', 'agencies', 'coverage', 'rights', 'source', 'type', 'citations'].map((k) => [k, 'enable']))}, [b]); keep();
            const terms = {keywords: {en: ['tides', 'shore birds'], fr_CA: ['marées']}, subjects: {en: ['oceanography'], fr_CA: ['océanographie']}, disciplines: {en: ['marine science']}, ...(isOMP ? {} : {supportingAgencies: {en: ['Sea Fund'], fr_CA: ['Fonds de la mer']}})};
            await sub(S.M, 'rich', {title: {en: 'Sea study', fr_CA: 'Étude de mer'}, subtitle: {en: 'tides and shores', fr_CA: 'marées et rivages'}, abstract: {en: '<p>The <strong>sea</strong> and its tides.</p>', fr_CA: '<p>La mer et ses marées.</p>'}, ...terms, citationsRaw: 'Alpha, A. (2020). First reference.\nBeta, B. (2021). Second reference.', urlPath: 'sea-study', dateSubmitted: '2024-02-01', datePublished: '2024-03-05',
                ...files([['PDF', PDF], ['HTML', HTML], ['Word', DOCX], ['Remote', null, {urlRemote: 'https://example.org/remote.pdf'}]])});
            const french = {locale: 'fr_CA', title: {en: 'Sea in French', fr_CA: 'La mer'}, abstract: {en: '<p>English abstract.</p>', fr_CA: '<p>Résumé en français.</p>'}, keywords: {fr_CA: ['mot'], en: ['word']}, datePublished: '2023-05-06', ...live(I24)};
            await sub(S.M, 'fr', french, 'b');
            const dated = {...files([['PDF', PDF], ['HTML', HTML]]), ...(isOMP ? {enableChapterPublicationDates: true, chapters: [{title: 'Chapter One Tides', page: true}]} : {})};
            await sub(S.M, 'v', {title: 'Tidal Patterns', datePublished: '2025-03-15', ...dated, ...live(I25)});
            if (isOJS) await sub(S.M, 'w', {title: 'Winter Tides', datePublished: '2026-01-15', ...live(I26)});
            await sub(S.M, 'p', {title: 'Named Tides', datePublished: '2025-03-15', ...live(I25)});
            S.N = await world('n', {context: {...two, name: {en: 'Shore Notes'}, acronym: 'K3N'}, ...issues}, [b, ['c', 'author', {givenName: 'Nell', familyName: 'Plain'}]]); keep();
            await sub(S.N, 'plain', {title: 'Plain item', ...files([['PDF', PDF], ['HTML', HTML]]), ...live(I24)}, 'c');
            await sub(S.N, 'frn', french, 'b');
            S.seeded = true; o.M = S.M; o.N = S.N;
        });
        const {M, N} = S; if (!M || !N) throw new Error('no state: run the seed part');

        // ============================================================ prep
        await part('prep', async (o) => {
            await as(M, 'mg');
            await step(o, 'leave', async () => {
                await at(M, 'rich', 'Metadata'); const c = box('metadata-coverage-control-en'); await c.waitFor({timeout: T}); await c.fill('UNSAVED'); const n = asked.length; await entry('Contributors'); await snap('p-left-metadata'); const left1 = asked.slice(n); await entry('Metadata'); const back = await box('metadata-coverage-control-en').inputValue(); await at(M, 'rich', 'Metadata'); return {asked: left1, back, reload: await box('metadata-coverage-control-en').inputValue()};
            });
            await step(o, 'contributors', async () => {
                await at(M, 'rich', 'Contributors'); const r = {before: await list()}; r.bo = await addContributor('Bo', 'Second', `bo${M.path}@mail.test`, ['Tide Institute', 'Shore College']); await at(M, 'rich', 'Contributors'); r.cy = await addContributor('Cy', 'Third', `cy${M.path}@mail.test`, []); await at(M, 'rich', 'Contributors'); r.added = await list();
                await page.locator('.listPanel--contributor').getByRole('button', {name: 'Order', exact: true}).click(); await sleep(500); await rows().filter({hasText: 'Bo Second'}).getByRole('button', {name: /Increase position/}).click(); await sleep(400);
                const w = contribWait(); await page.locator('.listPanel--contributor').getByRole('button', {name: 'Save Order', exact: true}).click(); const x = await w; r.order = x && x.status(); await wait(900); await at(M, 'rich', 'Contributors'); r.ordered = await list(); await snap('p-contributors'); return r;
            });
            await step(o, 'metadata', async () => {
                await at(M, 'rich', 'Metadata'); const f = box('metadata-coverage-control-en'); await f.waitFor({timeout: T}); const form = page.locator('form').filter({has: f}).first(); const fr = form.getByRole('button', {name: /^French/}).first(); await fr.click(); await sleep(600);
                for (const [k, en, frv] of [['coverage', 'North Atlantic coast', 'Côte nord-atlantique'], ['type', 'Field study', 'Étude de terrain'], ['rights', 'K3 rights statement'], ['source', 'K3 source statement']]) { await box(`metadata-${k}-control-en`).fill(en); if (frv) await box(`metadata-${k}-control-fr_CA`).fill(frv); }
                if (isOMP) for (const [l, x] of [['en', 'Sea Fund'], ['fr_CA', 'Fonds de la mer']]) { const i = box(`metadata-supportingAgencies-control-${l}`); await i.click(); await i.fill(x); await sleep(700); await i.press('Enter'); await sleep(500); }
                const text = flat(await form.innerText(), 3000); return {save: await save(f, 'p-metadata-saved'), articleNumber: /Article Number/i.test(text)};
            });
            await step(o, 'license', async () => { await settings(M, 'distribution', ['license']); const l = page.locator('input[name="licenseUrl"][value*="licenses/by/4.0"]').first(); await l.check({force: true}); return save(l, 'p-license-saved'); });
            if (isOJS) await step(o, 'pages', async () => { await at(M, 'rich', 'Issue'); const f = box('issueEntry-pages-control'); await f.waitFor({timeout: T}); const text = flat(await page.locator('form').filter({has: f}).first().innerText(), 1200); await f.fill('12-20'); return {text, save: await save(f, 'p-pages-saved')}; });
            await step(o, 'preview', async () => {
                await at(M, 'rich'); const r = {}; const pop = page.context().waitForEvent('page', {timeout: 6000}).catch(() => null); await right('Preview').or(region('controls-right').getByRole('link', {name: 'Preview', exact: true})).click(); const np = await pop; const q = np || page; await idle(q).catch(() => {}); await sleep(1500); r.newTab = !!np; r.landed = rel(q.url());
                const x = await source('p-preview', q.url(), {p: page}); r.tags = x.tags; r.hops = x.hops; if (np) await np.close(); const y = await source('p-typed-manager', cu(M, itemPath('sea-study'), 'en'), {p: page}); r.typed = {hops: y.hops, tags: y.tags.length}; const z = await source('p-typed-visitor', cu(M, itemPath('sea-study'), 'en')); r.visitor = {hops: z.hops, tags: z.tags.length}; return r;
            });
            await step(o, 'publish', () => publish(M, 'rich', 'p-rich'));
            o.db = dbRows(`select p.publication_id, p.status, p.date_published, p.last_modified, s.date_submitted, (select doi from dois where doi_id=p.doi_id) from publications p join submissions s on s.submission_id=p.submission_id where s.context_id=${M.id} order by 1`);
        });

        // ============================================================ read
        await part('read', async (o) => {
            const [rp, fp] = [itemPath('sea-study'), itemPath(M.subs.fr.id)];
            await step(o, 'rich', async () => source('r-rich', cu(M, rp), {png: true}));
            await step(o, 'richByNumber', async () => short(await source('r-rich-number', cu(M, itemPath(M.subs.rich.id)))));
            await step(o, 'plain', async () => source('r-plain', cu(N, itemPath(N.subs.plain.id)), {png: true}));
            await step(o, 'fr', async () => source('r-fr', cu(M, fp), {png: true}));
            await step(o, 'frn', async () => source('r-frn', cu(N, itemPath(N.subs.frn.id)), {png: true}));
            const base = o.rich.tags || [];
            await step(o, 'languages', async () => { const r = {}; for (const [k, C, p] of [['rich', M, rp], ['fr', M, fp], ['frn', N, itemPath(N.subs.frn.id)]]) { const e = await source(`r-${k}-in-en`, cu(C, p, 'en')); const f = await source(`r-${k}-in-fr`, cu(C, p, 'fr_CA'), {png: true}); r[k] = {lang: [e.lang, f.lang], onlyEn: e.tags.filter((x) => !f.tags.includes(x)), onlyFr: f.tags.filter((x) => !e.tags.includes(x)), shownEn: e.shown, shownFr: f.shown}; } return r; });
            await step(o, 'follow', async () => ({rich: await followTags(o.rich, /^(citation_pdf_url|citation_fulltext_html_url|citation_abstract_html_url|DC\.Identifier\.URI|DC\.Source\.URI)=/), plain: await followTags(o.plain, /^(citation_pdf_url|citation_fulltext_html_url)=/)}));
            await step(o, 'ownLinks', async () => { const r = {}; for (const [k, x] of [['rich', o.rich], ['plain', o.plain]]) { r[k] = []; for (const l of x.links.filter((y) => /^(PDF|HTML|Word|Remote)\b/.test(y))) r[k].push({l, ...(await follow(app.url(`/index.php/${l.split(' -> ')[1]}`)))}); } return r; });
            if (!isOMP) await step(o, 'galleyPages', async () => { const r = []; for (const [i, l] of o.plain.links.filter((y) => /^(PDF|HTML)\b/.test(y)).entries()) { const x = await source(`r-galley-${i}`, app.url(`/index.php/${l.split(' -> ')[1]}`)); r.push({l, landed: x.landed, hops: x.hops, tags: x.tags}); } return r; });
            await step(o, 'levels', async () => { const r = {}; for (const who of ['rd', 'au', 'mg']) { await as(M, who); const x = await source(`r-as-${who}`, cu(M, rp, 'en'), {p: page}); r[who] = {n: x.tags.length, same: JSON.stringify(x.tags) === JSON.stringify(base)}; } return r; });
        });

        // ============================================================ edit
        await part('edit', async (o) => {
            await as(M, 'mg');
            await step(o, 'title', async () => { await at(M, 'rich'); const r = {warning: flat(await region('primary-items').innerText().catch(() => null), 300)}; await box('titleAbstract-prefix-control-en').fill('The'); await typeRich('titleAbstract-title-control-en', 'Sea & shore (A<B) '); await page.keyboard.press('ControlOrMeta+i'); await page.keyboard.type('Fucus'); await sleep(300); r.title = await page.evaluate(() => window.tinymce.get('titleAbstract-title-control-en').getContent());
                await typeRich('titleAbstract-abstract-control-en', 'Soil & water improved (P<0.01).'); await page.keyboard.press('Enter'); await page.keyboard.type('A second paragraph.'); await sleep(300); r.abstract = await page.evaluate(() => window.tinymce.get('titleAbstract-abstract-control-en').getContent()); r.save = await save(page.locator('[id="titleAbstract-title-control-en_ifr"]'), 'e-title-saved'); return r; });
            await step(o, 'read', async () => { const x = await source('e-rich', cu(M, itemPath('sea-study')), {png: true}); return {tags: only(x.tags, /title|abstract=|abstract\[|Description|Title|modified/i), h1: x.h1}; });
            o.stored = dbRows(`select setting_name, locale, setting_value from publication_settings where publication_id=${M.subs.rich.pub} and setting_name in ('prefix','title','abstract') order by 1,2`);
        });

        // ============================================================ rights
        await part('rights', async (o) => {
            await as(N, 'mg'); const H = 'publicationLicense-copyrightHolder-control-en'; const Y = 'publicationLicense-copyrightYear-control'; const L = 'publicationLicense-licenseUrl-control';
            const read = async (k) => { const x = await source(`h-${k}`, cu(N, itemPath(N.subs.plain.id)), {png: true}); return {rights: only(x.tags, /^DC\.Rights/), shown: x.shown.copyright}; };
            o.start = await read('start');
            for (const [k, id, v] of [['holderEmpty', H, ''], ['holderBack', H, 'Holder & Co'], ['yearEmpty', Y, ''], ['yearBack', Y, '2019'], ['license', L, 'https://creativecommons.org/licenses/by-nc/4.0']]) await step(o, k, async () => { await at(N, 'plain', 'Permissions & Disclosure'); const f = box(id); await f.waitFor({timeout: T}); const r = {was: await f.inputValue(), disabled: await f.isDisabled()}; if (r.disabled) { await page.locator('form').filter({has: f}).first().locator('.pkpFormField').filter({has: page.locator(`[id="${id}"]`)}).getByRole('button', {name: 'Override'}).click(); await sleep(400); } await f.fill(v); r.save = await save(f, `h-${k}-saved`); return {...r, ...(await read(k))}; });
            if (isOPS) return;
            await step(o, 'frnRights', async () => dbRows(`select publication_id, setting_name, locale, setting_value from publication_settings where setting_name in ('copyrightHolder','copyrightYear') and publication_id in (${N.subs.frn.pub},${M.subs.fr.pub},${M.subs.rich.pub}) order by 1,2,3`));
        });

        // ============================================================ journal
        await part('journal', async (o) => {
            await as(N, 'mg'); const RE = /^(citation_(journal|issn|date|volume|issue|firstpage|lastpage)|DC\.(Source|Identifier\.pageNumber|Date\.issued))/;
            const read = async (k) => { const x = await source(`j-${k}`, cu(N, itemPath(N.subs.plain.id))); return only(x.tags, RE); };
            await step(o, 'labels', async () => { await settings(N, 'context', ['masthead']); await snap('j-masthead'); const r = {}; for (const k of ['acronym-control-en', 'abbreviation-control-en', 'onlineIssn-control', 'printIssn-control']) r[k] = {label: await labelOf(`masthead-${k}`), value: await box(`masthead-${k}`).inputValue()}; return r; });
            o.initials = await read('initials');
            for (const [k, id, v] of [['print', 'printIssn-control', '0378-5955'], ['online', 'onlineIssn-control', '2049-3630'], ['abbreviation', 'abbreviation-control-en', 'Shore N.']]) await step(o, k, async () => { await settings(N, 'context', ['masthead']); await box(`masthead-${id}`).fill(v); const s = await save(box(`masthead-${id}`), `j-${k}-saved`); return {s, tags: await read(k)}; });
            for (const [k, v] of [['range', '12-20'], ['single', '12'], ['two', '12-20, 25-30'], ['letters', 'e123'], ['prefixed', 'pp. 5-9'], ['empty', '']]) await step(o, `pages-${k}`, async () => { await at(N, 'plain', 'Issue'); const f = box('issueEntry-pages-control'); await f.waitFor({timeout: T}); await f.fill(v); const s = await save(f, `j-pages-${k}-saved`); return {v, s, tags: only(await read(`pages-${k}`), /page/i), shown: flat(await g.locator('.item.issue, .pages').allInnerTexts().then((a) => a.join(' | ')).catch(() => ''), 200)}; });
            await step(o, 'articleNumber', async () => { const r = {}; for (const p of ['Issue', 'Metadata']) { await at(N, 'plain', p); r[p] = /Article Number/i.test(await region('primary-items').innerText().catch(() => '')); } await settings(N, 'workflow', ['submission', 'metadata']); const s = await snap('j-metadata-settings'); r.settings = /Article Number/i.test(s.text.main); r.settingsLabels = (await page.locator('[id="metadata"] legend, [id="metadata"] .pkpFormFieldLabel').allInnerTexts().catch(() => [])).map((x) => flat(x, 60)); return r; });
            const issueForm = async () => {
                await page.goto('about:blank'); await page.goto(cu(N, '/manageIssues')); await page.getByRole('tab', {name: 'Back Issues', exact: true}).click(); await wait(600); const pn = page.getByRole('tabpanel', {name: 'Back Issues'});
                const row = pn.locator('tr.gridRow').filter({hasText: /2024|Vol\. 3|No\. 7/}).last(); await row.locator('a.show_extras').click(); await sleep(400); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click(); await wait(1200);
                await page.locator('[role="dialog"]:visible').last().getByRole('tab', {name: 'Issue Data', exact: true}).click(); await wait(700); const f = page.locator('form#issueForm').last(); await f.locator('input[name=volume]').waitFor({timeout: T}); return f;
            };
            for (const [k, want, title] of [['hidden', {Volume: false, Number: false}], ['noYear', {Volume: true, Number: true, Year: false}, ''], ['shown', {Volume: true, Number: true, Year: true}, '2024']]) await step(o, `issue-${k}`, async () => {
                const f = await issueForm(); for (const [nm, on] of Object.entries(want)) { const c = f.getByRole('checkbox', {name: nm, exact: true}); if ((await c.isChecked()) !== on) await c.click(); } if (title !== undefined) await f.locator('input[name=year]').fill(title);
                const w = page.waitForResponse((r) => r.request().method() === 'POST' && /update-issue/.test(r.url()), {timeout: T}).catch(() => null); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; const body = r ? flat(await r.text().catch(() => ''), 160) : null; await wait(900); await snap(`j-issue-${k}-saved`);
                return {answer: r && r.status(), body, row: dbRows(`select volume, number, year, show_volume, show_number, show_year, date_published from issues where journal_id=${N.id} order by issue_id`), tags: await read(`issue-${k}`)};
            });
        }, isOJS);

        // ============================================================ version
        await part('version', async (o) => {
            for (const [key, issue] of [['v', I25], ...(isOJS ? [['w', I26]] : [])]) await step(o, key, async () => {
                const r = {}; const url = cu(M, itemPath(M.subs[key].id), 'en'); const D = /Date|date|title|Title/;
                r.v1 = short(await source(`x-${key}-v1`, url)); if (isOMP) { const c = r.v1Links = (await source(`x-${key}-v1b`, url)).links.find((l) => /\/chapter\//.test(l)); if (c) r.v1Chapter = only((await source(`x-${key}-chapter1`, app.url(`/index.php/${c.split(' -> ')[1]}`))).tags, D); }
                await as(M, 'mg'); r.made = await newVersion(M, key, `x-${key}`); r.typed = await typeRich('titleAbstract-title-control-en', key === 'v' ? 'Tidal Patterns & shores v2' : 'Winter Tides v2'); r.saved = await save(page.locator('[id="titleAbstract-title-control-en_ifr"]'), `x-${key}-title-saved`);
                r.draft = only((await source(`x-${key}-draft`, url)).tags, D); r.published = await publish(M, key, `x-${key}-v2`, issue); const now = await source(`x-${key}-v2`, url, {png: true}); r.v2 = short(now); r.v2Links = now.links;
                await as(M, 'rd'); r.reader = JSON.stringify((await source(`x-${key}-v2-reader`, url, {p: page})).tags) === JSON.stringify(now.tags);
                if (isOMP) { const c = now.links.find((l) => /\/chapter\//.test(l)); if (c) r.v2Chapter = only((await source(`x-${key}-chapter2`, app.url(`/index.php/${c.split(' -> ')[1]}`))).tags, D); }
                const old = now.links.filter((l) => /\/version\//.test(l)); r.old = [];
                for (const l of old) { const x = await source(`x-${key}-old`, app.url(`/index.php/${l.split(' -> ')[1]}`), {png: true}); const e = {l, ...short(x), files: []}; for (const [i, y] of x.links.filter((z) => /^(PDF|HTML)\b/.test(z)).entries()) { const q = await source(`x-${key}-old-file${i}`, app.url(`/index.php/${y.split(' -> ')[1]}`)); e.files.push({y, landed: q.landed, hops: q.hops, tags: q.tags}); } r.old.push(e); }
                r.files = []; for (const [i, y] of now.links.filter((z) => /^(PDF|HTML)\b/.test(z)).entries()) { const q = await source(`x-${key}-file${i}`, app.url(`/index.php/${y.split(' -> ')[1]}`)); r.files.push({y, landed: q.landed, hops: q.hops, tags: isOMP ? q.tags.length : q.tags}); }
                r.db = dbRows(`select publication_id, status, date_published, version from publications where submission_id=${M.subs[key].id} order by 1`); return r;
            });
        });

        // ============================================================ name
        await part('name', async (o) => {
            const read = async (k) => { const r = {}; for (const l of ['en', 'fr_CA']) { const x = await source(`n-${k}-${l}`, cu(M, itemPath(M.subs.p.id), l), {png: true}); r[l] = {tags: only(x.tags, /author|Creator/), shown: x.shown.authors}; } return r; };
            o.before = await read('before'); await as(M, 'mg');
            await step(o, 'whilePublished', async () => { await at(M, 'p', 'Contributors'); await snap('n-published-contributors'); return {list: await list(), buttons: await buttons(page.locator('.listPanel--contributor'))}; });
            await step(o, 'unpublish', () => unpublish(M, 'p', 'n-p'));
            await step(o, 'edit', async () => {
                await at(M, 'p', 'Contributors'); await rows().filter({hasText: 'Ada'}).getByRole('button', {name: 'Edit', exact: true}).click(); const d = page.getByRole('dialog', {name: 'Edit', exact: true}); await d.waitFor({timeout: T}); await wait(900); const f = d.locator('input[name="preferredPublicName-en"]');
                const r = {guidance: flat(await d.locator('.pkpFormField').filter({has: page.locator('input[name="preferredPublicName-en"]')}).innerText(), 400)}; await f.fill('Dr. A. Mariner'); await d.locator('select[name="country"]').selectOption({label: 'Canada'}); await snap('n-edit-window'); const w = contribWait(); await d.getByRole('button', {name: 'Save', exact: true}).click(); const x = await w; r.status = x && x.status(); await wait(1200); r.list = await list(); return r;
            });
            await step(o, 'publish', () => publish(M, 'p', 'n-p', I25)); o.after = await read('after');
            await step(o, 'editPublished', async () => { await as(M, 'mg'); await at(M, 'p', 'Contributors'); await rows().first().getByRole('button', {name: 'Edit', exact: true}).click(); const d = page.getByRole('dialog', {name: 'Edit', exact: true}); await d.waitFor({timeout: T}); await wait(900); await d.locator('input[name="preferredPublicName-en"]').fill('Capt. Mariner'); const w = contribWait(); await d.getByRole('button', {name: 'Save', exact: true}).click(); const x = await w; await wait(1200); return {status: x && x.status(), list: await list(), read: await read('edited')}; });
        });

        // ============================================================ urn
        await part('urn', async (o) => {
            if (!S.U) { S.U = await world('u', {context: {name: 'Urn Letters'}, ...(isOJS ? {issues: [{...I24, published: true}]} : {}), plugins: {urnpubidplugin: {enabled: true, settings: {enablePublicationURN: true, urnPrefix: 'urn:nbn:de:0000-', urnSuffix: 'default', urnCheckNo: false, urnNamespace: 'urn:nbn:de', urnResolver: 'https://nbn-resolving.de/', ...(isOJS ? {enableRepresentationURN: false, enableIssueURN: false} : {enableChapterURN: false, enableRepresentationURN: false, enableSubmissionFileURN: false})}}}}); await sub(S.U, 'i', {title: 'Urn item', ...live(I24)}); }
            const U = S.U; const read = async (k) => only((await source(`u-${k}`, cu(U, itemPath(U.subs.i.id)))).tags, /urn/i); o.before = await read('before'); await as(U, 'mg'); o.unpublish = await unpublish(U, 'i', 'u-i');
            await step(o, 'assign', async () => { await openWf(U, 'i'); const menu = (await panel().locator('nav a:visible').allInnerTexts()).map((x) => flat(x, 40)); await entry(menu.includes('Identifiers') ? 'Identifiers' : ENTRY); const f = region('primary-items').locator('.pkpFormField').filter({hasText: 'URN'}).first(); const r = {menu, text: flat(await f.innerText(), 300)}; await f.getByRole('button', {name: 'Assign', exact: true}).click(); await sleep(700); r.save = await save(page.locator('.pkpFormField').filter({hasText: 'URN'}), 'u-assigned'); r.stored = dbRows(`select setting_name, setting_value from publication_settings where publication_id=${U.subs.i.pub} and setting_name like 'pub-id%'`); return r; });
            await step(o, 'publish', () => publish(U, 'i', 'u-i')); o.after = await read('after'); o.stored = dbRows(`select setting_name, setting_value from publication_settings where publication_id=${U.subs.i.pub} and setting_name like 'pub-id%'`);
        }, !isOPS);

        // ============================================================ plugins
        await part('plugins', async (o) => {
            await as(N, 'mg'); const url = cu(N, itemPath(N.subs.plain.id)); let k = 0;
            const read = async () => { const x = await source(`g-item-${++k}`, url); return {gs: only(x.tags, /^(gs_|citation_)/).length, dc: only(x.tags, /^DC\./).length, schema: only(x.tags, /^schema/).length}; };
            await openPlugins(N); await snap('g-plugins'); o.rows = {}; for (const n of [DC, GS, GA]) { o.rows[n] = await readRow(n); await loc(page, `Website › Plugins: the "${n}" row`, pRow(n)); } o.on = await read();
            for (const [n, nm] of [['dc', DC], ['gs', GS]]) { if (!o.rows[nm]) continue; await step(o, n, async () => { const r = {}; await openPlugins(N); r.cancel = await tick(nm, 'Cancel'); r.afterCancel = await read(); r.off = await tick(nm, 'OK'); r.readOff = await read(); await openPlugins(N); r.reopened = await readRow(nm); r.on = await tick(nm, null); r.readOn = await read(); return r; }); }
            await step(o, 'ga', async () => { await openPlugins(N); const r = {on: await tick(GA, null)}; r.off = await tick(GA, 'OK'); return r; });
        });

        // ============================================================ made
        await part('made', async (o) => {
            const c = `${tag(`u20k3${RUN}`)}c`; await signIn(page, 'admin'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await wait(500); await page.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click();
            await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await wait(500); const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
            await f.locator('[id^="context-name-control"]').first().fill(`K3 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
            await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.status = (await w).status(); await sleep(2500);
            await openPlugins({path: c}); await snap('m-plugins'); o.rows = {}; for (const n of [DC, GS, GA]) o.rows[n] = await readRow(n);
        });
    } finally { keep(); await guest.close(); await close(); }
});
