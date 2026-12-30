// U40 "Publication metadata" on stable-3_5_0, claim check chunk K6: what readers see of the license and the data availability
// statement on a published item's page, and the settings tab "License", on OJS, OMP and OPS.
// Spec: lines/stable-3_5_0/docs/specs/U40-publication-metadata.md: the Actors row "Read the license…", Rule 15, the last Side
// effects bullet, the Settings bullet "Settings › Distribution › License", register A12, A24, A26, OMP1, OMP5, note td24.
// Reads lib.js beside it and, in part `out` (OJS, OPS), crossref-xml.php and the root's shared/playwright/pages/DoisPages.js; no other script. No
// assertions: every screen is saved with screen() as <part>-<label>-<run>-<app>.json (and .png), what a part read is in
// <part>-facts-<run>-<app>.json; a step that throws leaves a FAILED line, an entry in the part's `failed`, exit code 0.
//
// Re-run, twice (PROBE_RUN=s1, then s2), the version's probe servers up, one PART per call or several:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U40-stable-3_5_0 PROBE_AGENT=ccK6 PROBE_RUN=s1 PART=tab \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U40-stable-3_5_0/K6/k6.js
// The script takes the slot's shared app lock itself and gives it up between screens every HOLD seconds, so it is NOT
// wrapped in bin/app-lock.sh. Every part seeds its own scratch context, so parts run side by side (bin/par.sh).
// STEP=<regexp> beside one PART runs that part's matching steps alone (its seed step always runs).
//   tab      the License tab: as it arrives, every choice, the empty statement, addresses refused, the Tab key through
//            "License", the terms and Bold, saved and reloaded, left unsaved every way out
//   made     the tab of a context made on "Create Journal" ("Create Press", "Create Preprint Server")
//   cc       one published item given each license address in turn, its page read; the holder and the year emptied; the badge
//            with the outside hosts answering and refused
//   terms    items with and without a license, a statement, License Terms: the blocks and their order, in both languages, read
//            signed out and as each role; terms changed and emptied; an older version's page
//   nohold   the custom statement left empty (A12): the page before publishing, the publish on screen, the reader's page
//   chapter  (OMP) the chapter pages of an edited volume
//   out      the metadata outside: the page's Dublin Core, OAI-PMH, Native XML export, a Crossref file (OJS, OPS)
const fs = require('fs');
const path = require('path');
const L = require('./lib.js');
const {cli} = require('../../../probe');
const {forEachApp, harness, sleep, flat, slug, rel, T, launch, signIn, screen, record, loc, idle, tag, sql, outFile} = L;

forEachApp(async (app) => {
    const {PD, CC, isOJS, isOMP, isOPS, RUN, ROLE, toProd, issue1, context, part} = harness(app);
    const forms = {supportedFormLocales: ['en', 'fr_CA']};
    const OWN = 'https://example.org/license';
    const pub = {published: true, ...issue1};
    const names = (l) => ({name: {en: `Sea Letters ${l}`, fr_CA: `Lettres de mer ${l}`}});
    const lic = (n, v) => `https://creativecommons.org/licenses/${n}/${v}`;

    // ================================================================================================================== tab
    await part('tab', async (k) => {
        const {page} = k; let C;
        await k.step('seed', async () => { C = await context('t', {mgr: ['manager']}, {context: {...names('T'), ...forms}}); await k.as(C, 'mgr'); return {t: C.t}; });
        const f = () => k.licForm(); const now = async () => { const r = await k.licenseRead(); return {on: r.on, boxes: r.boxes}; };
        const again = async () => { await k.licenseTab(C); return now(); };
        const radio = (n, v) => f().locator(`input[name="${n}"][value="${v}"]`);
        const other = () => f().locator('label').filter({hasText: 'Other license URL'});
        await k.step('a fresh tab', async () => {
            await k.as(C, 'mgr'); await k.licenseTab(C); await k.termsReady(); const r = await k.licenseRead(); await k.snap('fresh'); await loc(page, 'License tab: "Other license URL" radio', other().locator('input[type="radio"]')); await loc(page, 'License tab: the address box', other().locator('input[type="text"]'));
            return {...r, words: flat(await f().innerText(), 2500), aria: await f().locator('fieldset').filter({hasText: 'Other license URL'}).first().ariaSnapshot(), named: await other().locator('input[type="text"]').evaluate((e) => ({name: e.name, label: e.getAttribute('aria-label'), labelledby: e.getAttribute('aria-labelledby'), title: e.title, placeholder: e.placeholder, inLabel: !!e.closest('label')})), byName: await page.getByRole('textbox', {name: /license/i}).count(), terms: await k.termsHtml(), tabs: (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x))};
        });
        await k.step('saved with nothing chosen', async () => ({save: await k.licSave(), reloaded: await again()}));
        await k.step('the holder choices', async () => { const o = {}; for (const v of ['author', 'context', 'other']) { await radio('copyrightHolderType', v).check(); await sleep(300); o[v] = (await now()).boxes; if (v === 'other') await k.snap('custom-chosen'); } return o; });
        await k.step('custom, empty, saved', async () => { const o = {save: await k.licSave()}; await k.snap('custom-empty-saved'); o.reloaded = await again(); await k.snap('custom-empty-reloaded'); return o; });
        await k.step('custom, both languages', async () => { const save = await k.license(C, 'custom-two', {holder: 'other', other: {en: 'Example Society', fr_CA: 'Société Exemple'}}); const o = {save, reloaded: await again()}; await f().locator('.pkpFormLocales').getByRole('button', {name: /^French/}).first().click(); await sleep(600); o.fr = (await now()).boxes; return o; });
        await k.step('Author and back to custom', async () => { const o = {}; await again(); await radio('copyrightHolderType', 'author').check(); await sleep(200); o.author = await now(); o.save = await k.licSave(); o.reloaded = await again(); await radio('copyrightHolderType', 'other').check(); await sleep(300); o.customAgain = await now(); return o; });
        for (const [n, u] of [['by', 'by'], ['by-sa', 'by-sa'], ['by-nd', 'by-nd'], ['by-nc', 'by-nc'], ['by-nc-sa', 'by-nc-sa'], ['by-nc-nd', 'by-nc-nd']]) await k.step(`CC ${n} saved`, async () => { await again(); await radio('licenseUrl', lic(u, '4.0')).check(); const s = await k.licSave(); return {answer: s.answer, errors: s.errors, reloaded: (await again()).on}; });
        for (const v of ['not a url', 'example.org/license', OWN]) await k.step(`other "${v}"`, async () => { await again(); await other().locator('input[type="radio"]').check(); await other().locator('input[type="text"]').fill(v); const s = await k.licSave(); await k.snap(`other-${v}`); return {save: s, reloaded: await again()}; });
        await k.step('CC BY chosen with an address in the box', async () => { await again(); await radio('licenseUrl', CC.BY).check(); const o = {chosen: await now()}; o.save = (await k.licSave()).answer; o.reloaded = await again(); await k.snap('cc-by-reloaded'); return o; });
        await k.step('the words "Other license URL" pressed, then CC BY-SA', async () => { await again(); await other().locator('span').first().click(); await sleep(200); const o = {pressed: await now(), focus: await page.evaluate(() => `${document.activeElement.tagName} ${document.activeElement.type}`)}; await radio('licenseUrl', CC.SA).check(); o.then = await now(); return o; });
        await k.step('the Tab key through "License"', async () => {
            await k.license(C, null, {holder: 'author', url: CC.BY}); const o = {before: await again()}; await radio('copyrightHolderType', 'author').focus(); const w = []; for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); await sleep(250); w.push({focus: await page.evaluate(() => { const e = document.activeElement; return `${e.tagName} ${e.type || ''} ${e.name || ''} ${(e.closest('label') || {innerText: ''}).innerText.trim()}`.trim().slice(0, 90); }), on: (await now()).on}); if (/^INPUT text/.test(w[w.length - 1].focus)) break; }
            o.walk = w; await k.snap('tab-key'); o.save = await k.licSave(); o.reloaded = await again(); await k.snap('tab-key-reloaded'); return o;
        });
        await k.step('the Tab key from "Author" on to "Save"', async () => {
            await k.license(C, null, {url: CC.BY}); const o = {before: (await again()).on}; await k.termsReady(); await radio('copyrightHolderType', 'author').focus(); const w = []; let saved = null;
            for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); await sleep(200); const e = await page.evaluate(() => { const x = document.activeElement; return `${x.tagName} ${x.type || ''} ${(x.getAttribute('aria-label') || x.title || x.innerText || (x.closest('label') || {innerText: ''}).innerText).trim().slice(0, 40)}`; }); w.push(e); if (/^BUTTON.*Save$/.test(e)) { const r = page.waitForResponse((x) => /\/contexts\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: 10_000}).catch(() => null); await page.keyboard.press('Enter'); saved = (await r)?.status() || 'no request'; await sleep(900); break; } }
            await k.snap('tab-key-to-save'); return {...o, walk: w, saved, reloaded: (await again()).on};
        });
        await k.step('the Tab key with an address stored', async () => { await k.license(C, null, {url: OWN}); const o = {before: await again()}; await radio('copyrightHolderType', 'author').focus(); for (let i = 0; i < 2; i++) await page.keyboard.press('Tab'); await sleep(250); o.after = await now(); return o; });
        await k.step('the Tab key backwards from "License Terms"', async () => { await k.license(C, null, {url: CC.BY}); const o = {before: (await again()).on}; await k.termsReady(); await page.frameLocator('[id="license-licenseTerms-control-en_ifr"]').locator('body').click(); const w = []; for (let i = 0; i < 4; i++) { await page.keyboard.press('Shift+Tab'); await sleep(250); w.push(await page.evaluate(() => `${document.activeElement.tagName} ${document.activeElement.type || ''}`)); if (/INPUT text/.test(w[w.length - 1])) break; } o.walk = w; o.after = (await now()).on; return o; });
        // License Terms
        const bold = (n) => page.locator('.pkpFormField--richTextarea').filter({hasText: 'License Terms'}).getByRole('button', {name: n, exact: true});
        await k.step('the terms: an empty box, Bold', async () => { await again(); await k.termsType(''); await bold('Bold').click(); await page.keyboard.type('Hello', {delay: 60}); const o = {html: await k.termsHtml(), save: (await k.licSave()).answer, same: await k.termsHtml()}; await again(); o.reloaded = await k.termsHtml(); return o; });
        for (const [n, press] of [['Bold', () => bold('Bold').click()], ['Italic', () => bold('Italic').click()], ['Ctrl+B', () => page.keyboard.press('Control+b')]]) await k.step(`the terms: text, space, ${n}, word`, async () => { await k.termsType('Existing text. '); await sleep(400); await press(); await sleep(200); await page.keyboard.type('word', {delay: 60}); await sleep(300); const o = {html: await k.termsHtml()}; if (n === 'Bold') { o.save = (await k.licSave()).answer; await again(); o.reloaded = await k.termsHtml(); } return o; });
        await k.step('the terms: no space, Bold, word', async () => { await k.termsType('Existing text.'); await sleep(300); await bold('Bold').click(); await sleep(200); await page.keyboard.type('word', {delay: 60}); return {html: await k.termsHtml()}; });
        await k.step('the terms in both languages', async () => { const s = await k.license(C, 'terms-two', {terms: {en: 'Terms in English.', fr_CA: 'Conditions en français.'}}); await again(); return {answer: s.answer, en: await k.termsHtml('en'), fr: await k.termsHtml('fr_CA').catch(() => 'not on the page')}; });
        if (isOJS) await k.step('the year basis', async () => { const o = {}; for (const b of ['submission', 'issue']) { await again(); await radio('copyrightYearBasis', b).check(); o[b] = [(await k.licSave()).answer, (await again()).on]; } return o; });
        // ways out
        const change = async (caretIn) => { await again(); await radio('licenseUrl', CC.NC).check(); await k.termsType(' unsaved', 'en', {append: true}); if (!caretIn) { await page.locator('h1').first().click(); await sleep(250); } return {on: (await now()).on, terms: await k.termsHtml()}; };
        const back = async () => { await again(); return {on: (await now()).on, terms: await k.termsHtml()}; };
        for (const c of [true, false]) {
            const w = c ? 'caret in' : 'caret out';
            await k.step(`left by another tab, ${w}`, async () => { const m = k.mark(); const o = {changed: await change(c)}; await page.locator('#indexing-button').click(); await k.wait(900); await k.snap(`left-tab-${w}`); o.dialogs = (await page.locator('[role="dialog"]:visible').allInnerTexts()).map((x) => flat(x)); await page.locator('#license-button').click(); await sleep(700); o.back = {on: (await now()).on, terms: await k.termsHtml()}; return {...o, ...k.since(m)}; });
            await k.step(`left by the side menu, ${w}`, async () => { const m = k.mark(); const o = {changed: await change(c)}; await page.locator('nav').getByRole('link', {name: 'Website', exact: true}).first().click(); await page.waitForURL(/settings\/website/, {timeout: T}); await k.wait(700); await k.snap(`left-menu-${w}`); o.url = rel(page.url()); o.dialogs = (await page.locator('[role="dialog"]:visible').allInnerTexts()).map((x) => flat(x)); o.back = await back(); return {...o, ...k.since(m)}; });
        }
        await k.step('left by a reload', async () => { const m = k.mark(); const o = {changed: await change(false)}; await page.reload(); await idle(page); await k.termsReady(); await sleep(500); o.after = {on: (await now()).on, terms: await k.termsHtml()}; return {...o, ...k.since(m)}; });
        await k.step('left by the browser Back', async () => { const m = k.mark(); await page.goto(app.url(`/index.php/${C.t}/en/management/settings/website`)); await idle(page); await page.locator('nav').getByRole('link', {name: 'Distribution', exact: true}).first().click(); await page.waitForURL(/settings\/distribution/, {timeout: T}); await k.wait(900); await k.termsReady(); await radio('licenseUrl', CC.NC).check(); await page.goBack(); await k.wait(900); const o = {url: rel(page.url())}; await page.goForward(); await k.wait(900); await k.termsReady().catch(() => {}); o.forward = {url: rel(page.url()), on: (await now()).on}; return {...o, ...k.since(m)}; });
    });

    // ================================================================================================================= made
    await part('made', async (k) => {
        const {page} = k; const c = tag('u40vk6m'); const C = {t: c, u: (x) => x, name: () => ''};
        await k.step('made on screen', async () => {
            await signIn(page, 'admin'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); await page.locator('#contextGridContainer a[id*="createContext"]').first().click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill('Made On Screen'); await f.locator('[id^="context-acronym-control"]').first().fill('MOS'); await f.locator('[id^="context-urlPath-control"]').fill(c); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); const on = f.locator('input[name="enabled"]'); if (await on.count()) await on.first().check().catch(() => {});
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const o = {t: c, status: (await w).status()}; await sleep(2500); await idle(page); return o;
        });
        await k.step('the License tab', async () => { await k.licenseTab(C); await k.termsReady(); const o = await k.licenseRead(); await k.snap('license'); return {...o, terms: await k.termsHtml()}; });
        await k.step('left unsaved', async () => { const m = k.mark(); await k.licForm().locator(`input[name="licenseUrl"][value="${CC.BY}"]`).check(); await page.locator('nav').getByRole('link', {name: 'Website', exact: true}).first().click(); await page.waitForURL(/settings\/website/, {timeout: T}); await k.wait(700); await k.snap('left'); await k.licenseTab(C); return {back: (await k.licenseRead()).on, ...k.since(m)}; });
    });

    // =================================================================================================================== cc
    await part('cc', async (k) => {
        const {page} = k; let C, A;
        await k.step('seed', async () => { C = await context('c', {mgr: ['manager'], alice: ['author']}, {context: names('C')}); return {t: C.t}; });
        await k.step('settings: Author, CC BY 4.0', async () => { await k.as(C, 'mgr'); const r = await k.license(C, 'license', {holder: 'author', url: CC.BY}); A = await C.sub('A', {...toProd, ...pub}); return {r, A, stored: k.stored(A)}; });
        await k.step('published with the default', () => k.reader(C, A, 'default'));
        const set = async (vals, label) => { await k.pd(C, A, null, {snap: false}); const o = {}; for (const [n, v] of Object.entries(vals)) await k.put(n, v); const s = await k.pdSave(); o.answer = s.answer; if (s.answer !== 200) o.said = s.footer; const r = await k.reader(C, A, label); return {...o, http: r.http, blocks: r.blocks.map((b) => ({cls: b.cls, text: b.text, links: b.links, img: b.imgs.map((i) => `${i.src} ${i.shown ? 'shown' : 'BROKEN'}`)})), lines: r.copyrightLines, rights: r.rights}; };
        for (const v of ['4.0', '3.0']) for (const n of ['by', 'by-sa', 'by-nd', 'by-nc', 'by-nc-sa', 'by-nc-nd']) if (!(v === '4.0' && n === 'by')) await k.step(`${n} ${v}`, () => set({licenseUrl: `${lic(n, v)}${v === '3.0' ? '/' : ''}`}, `${n}-${v}`));
        for (const [n, u] of [['BY 2.0', lic('by', '2.0/')], ['BY-SA 2.5', lic('by-sa', '2.5/')], ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'], ['BY 3.0 US', lic('by', '3.0/us/')], ['BY 4.0 deed in French', lic('by', '4.0/deed.fr')], ['BY 4.0 http www', 'http://www.creativecommons.org/licenses/by/4.0/'], ['an own address', OWN]]) await k.step(`other: ${n}`, () => set({licenseUrl: u}, `other-${n}`));
        await k.step('the own address pressed', async () => { const p = k.guest.page; const from = p.url(); const n = k.guest.net.length; const a = p.locator(isOMP ? '.item.license a' : '.item.copyright a').first(); await loc(p, 'landing page: the license link', a); await a.click(); await p.waitForLoadState().catch(() => {}); await sleep(600); return {from: rel(from), to: p.url(), net: k.guest.net.slice(n)}; });
        await k.step('own address, no year', () => set({copyrightYear: ''}, 'own-no-year')); await k.step('own address, no year, no holder', () => set({'copyrightHolder-en': ''}, 'own-no-year-no-holder'));
        await k.step('own address, a year, no holder', () => set({copyrightYear: '2021'}, 'own-no-holder')); await k.step('CC BY, a year, no holder', () => set({licenseUrl: CC.BY}, 'cc-no-holder'));
        await k.step('CC BY, holder, no year', () => set({'copyrightHolder-en': 'Hollis Holder', copyrightYear: ''}, 'cc-no-year')); await k.step('no license, holder and year', () => set({licenseUrl: '', copyrightYear: '2021'}, 'none-holder'));
        await k.step('CC BY again', () => set({licenseUrl: CC.BY}, 'cc-again'));
        await k.step('the badge at three views, a new browser', async () => { const b = await k.browser(C); try { const o = []; for (let i = 0; i < 3; i++) o.push((await k.reader(C, A, i ? null : 'badge-new-browser', {browser: b})).net); return o; } finally { await b.close(); } });
        await k.step('the badge at three views, the browser cache working', async () => {
            const b = await launch(app); try { const p = b.page; const c = await p.context().newCDPSession(p); await c.send('Network.enable'); let l = [], ids = {}; c.on('Network.requestWillBeSent', (e) => { if (/creativecommons|licensebuttons/.test(e.request.url)) { ids[e.requestId] = e.request.url; l.push(`${e.redirectResponse ? `${e.redirectResponse.status}${e.redirectResponse.fromDiskCache ? ' from the cache' : ' from the network'}, then ` : ''}asks ${e.request.url}`); } }); c.on('Network.requestServedFromCache', (e) => { if (ids[e.requestId]) l.push('served from the cache'); }); c.on('Network.responseReceived', (e) => { if (ids[e.requestId]) l.push(`${e.response.status}${e.response.fromDiskCache ? ' from the disk cache' : ''}`); }); c.on('Network.responseReceivedExtraInfo', (e) => { if (ids[e.requestId]) l.push(`(${e.statusCode} on the wire)`); }); c.on('Network.loadingFinished', (e) => { if (ids[e.requestId]) l.push(`${e.encodedDataLength} bytes received`); });
                const o = []; for (let i = 0; i < 3; i++) { l = []; await p.goto('about:blank'); await p.goto(app.url(`/index.php/${C.t}/en/${isOMP ? 'catalog/book' : isOPS ? 'preprint/view' : 'article/view'}/${A.id}`)); await idle(p); await sleep(700); o.push(l); } return o; } finally { await b.close(); }
        });
        await k.step('the badge, outside hosts refused', async () => {
            const b = await k.browser(C, null, {block: true}); try { const r = await k.reader(C, A, 'badge-refused', {browser: b}); const e = b.page.locator('.item.copyright, .item.license').filter({has: b.page.locator('img')}).first(); await e.scrollIntoViewIfNeeded(); await e.screenshot({path: outFile('cc-badge-refused-block.png')}); return {net: r.net, blocks: r.blocks, aria: await e.ariaSnapshot()}; } finally { await b.close(); }
        });
        await k.step('the default license changed later', async () => { await k.license(C, null, {holder: 'context', url: CC.SA}); const r = await k.reader(C, A, 'default-changed'); return {blocks: r.blocks.map((b) => b.text)}; });
    });

    // ================================================================================================================ terms
    await part('terms', async (k) => {
        const {page} = k; let C; const S = {}; const people = {mgr: ['manager'], alice: ['author'], rd: ['reader'], ...(isOPS ? {eb: ['editorialBoardMember']} : {rv: ['externalReviewer']}), se: ['sectionEditor'], ...(isOPS ? {} : {ce: ['copyeditor']})};
        const short = (r) => ({order: r.order, blocks: r.blocks.map((b) => `${b.cls} | ${b.text} | ${b.links.join(' ; ')}`), lines: r.copyrightLines, funding: r.funding, raw: r.raw});
        const all = async (label, o) => { const x = {}; for (const n of ['N', 'D', 'O', 'B']) x[n] = short(await k.reader(C, S[n], `${label}-${n}`, o)); return x; };
        await k.step('seed', async () => { C = await context('r', people, {context: {...names('R'), ...forms}}); for (const n of ['N', 'D']) S[n] = await C.sub(n, {...toProd, ...pub}); await k.as(C, 'mgr'); return {t: C.t, S}; });
        await k.step('no choice, no terms: N, D', async () => { await k.as(C, 'mgr'); const o = {}; for (const n of ['N', 'D']) o[n] = {...short(await k.reader(C, S[n], `bare-${n}`)), stored: k.stored(S[n])}; return o; });
        await k.step('O (own address), B (CC BY)', async () => { await k.license(C, null, {holder: 'author', url: OWN}); S.O = await C.sub('O', {...toProd, ...pub}); await k.license(C, null, {url: CC.BY}); S.B = await C.sub('B', {...toProd, ...pub}); return {O: k.stored(S.O), B: k.stored(S.B)}; });
        await k.step('statements on D and B', async () => ({D: await k.statement(C, S.D, 'Data D are held by the authors.'), B: await k.statement(C, S.B, 'Data B are in the example archive.')}));
        await k.step('read without terms', () => all('noterms')); 
        await k.step('terms set, Bold in them', async () => { await k.licenseTab(C); await k.termsType(''); await page.locator('.pkpFormField--richTextarea').filter({hasText: 'License Terms'}).getByRole('button', {name: 'Bold', exact: true}).click(); await page.keyboard.type('Reuse with care.', {delay: 40}); const s = await k.licSave(); return {html: await k.termsHtml(), answer: s.answer}; });
        await k.step('read with terms', () => all('terms'));
        await k.step('N: its "License" link', async () => {
            const r = await k.reader(C, S.N, 'N-before-press'); const p = k.guest.page; const a = p.locator('.item.license a, .item.copyright a'); const o = {blocks: r.blocks, links: await a.count()}; if (!o.links) return o; const went = []; const on = (q) => { if (q.isNavigationRequest()) went.push(`${q.method()} ${rel(q.url())}`); }; p.on('request', on); await p.evaluate(() => { window.__mark = 1; }); o.from = rel(p.url()); await a.first().click(); await sleep(1200); await idle(p); p.off('request', on); o.to = rel(p.url()); o.went = went; o.reloaded = !(await p.evaluate(() => window.__mark)); return o;
        });
        await k.step('read in French, terms and statements in English', () => all('fr', {lang: 'fr_CA'}));
        await k.step('French added', async () => { const o = {terms: (await k.license(C, null, {terms: {fr_CA: 'Conditions en français.'}})).answer, D: await k.statement(C, S.D, 'Données D chez les auteurs.', 'fr_CA')}; o.N = await k.statement(C, S.N, 'Données N en français.', 'fr_CA'); return o; });
        await k.step('read in French, both languages', () => all('fr-both', {lang: 'fr_CA'})); await k.step('read in English, both languages', () => all('en-both'));
        for (const u of ['rd', 'alice', 'rv', 'eb', 'ce', 'se', 'mgr', 'admin']) if (people[u] || u === 'admin') await k.step(`read as ${u}`, async () => { const b = await k.browser(C, u); try { const o = {}; for (const n of ['N', 'B']) o[n] = short(await k.reader(C, S[n], `as-${u}-${n}`, {browser: b})); return o; } finally { await b.close(); } });
        await k.step('a version 2 of B with another license', async () => {
            await k.pd(C, S.B, null, {snap: false}); const o = {made: await k.newVersion('B-v2')}; await k.press(PD); await k.formUp(); o.arrived = await k.fields(); for (const [n, v] of [['licenseUrl', CC.NC], ['copyrightYear', '2030']]) await k.put(n, v); o.save = (await k.pdSave()).answer; o.before = short(await k.reader(C, S.B, 'B-v2-unpublished'));
            const p = await k.publish('B-v2'); o.published = p.left; o.current = short(await k.reader(C, S.B, 'B-v2-current')); const v1 = sql(app, `select min(publication_id) from publications where submission_id = ${S.B.id}`); o.old = short(await k.reader(C, S.B, 'B-v1-page', {path: `/version/${v1}`})); o.stored = k.stored(S.B); return o;
        });
        await k.step('the statement emptied', async () => ({save: await k.statement(C, S.D, ''), D: short(await k.reader(C, S.D, 'D-emptied'))}));
        await k.step('the terms emptied', async () => { const o = {save: (await k.license(C, null, {terms: {en: '', fr_CA: ''}})).answer}; return {...o, ...(await all('terms-emptied'))}; });
    });

    // =============================================================================================================== nohold
    await part('nohold', async (k) => {
        let C; const S = {};
        await k.step('seed', async () => { C = await context('h', {mgr: ['manager'], alice: ['author']}, {context: names('H')}); for (const n of ['X', 'Y', 'Z']) S[n] = await C.sub(n, toProd); await k.as(C, 'mgr'); return {t: C.t, S}; });
        const run = async (n) => { const o = {before: await k.pd(C, S[n], `${n}-before`)}; o.left = (await k.publish(`${n}-publish`)).left; o.after = await k.pd(C, S[n], `${n}-after`); const r = await k.reader(C, S[n], `${n}-page`); return {...o, stored: k.stored(S[n]), blocks: r.blocks, lines: r.copyrightLines, rights: r.rights}; };
        await k.step('an empty statement, an own address: X', async () => { await k.as(C, 'mgr'); return {save: await k.license(C, 'empty-own', {holder: 'other', url: OWN}), ...(await run('X'))}; });
        await k.step('an empty statement, CC BY: Y', async () => ({save: await k.license(C, 'empty-cc', {url: CC.BY}), ...(await run('Y'))}));
        await k.step('a statement typed: X again, and Z', async () => { const o = {save: await k.license(C, 'typed', {holder: 'other', other: {en: 'Example Society'}, url: OWN})}; o.X = (await k.reader(C, S.X, 'X-later')).blocks.map((b) => b.text); return {...o, Z: await run('Z')}; });
    });

    // ============================================================================================================== chapter
    if (isOMP) await part('chapter', async (k) => {
        let C; const S = {};
        await k.step('seed', async () => { C = await context('p', {mgr: ['manager'], alice: ['author']}, {context: names('P')}); return {t: C.t}; });
        const ch = {workType: 'editedVolume', chapters: [{title: 'Plain', page: true}, {title: 'Own', page: true, licenseUrl: 'https://example.org/chapter'}, {title: 'Shared', page: true, licenseUrl: CC.SA}]};
        const read = async (s, label) => { const o = {volume: (await k.reader(C, s, `${label}-volume`)).blocks}; const ids = sql(app, `select c.chapter_id from submission_chapters c join publications p on p.publication_id = c.publication_id where p.submission_id = ${s.id} order by 1`).split('\n'); for (const [i, n] of ['Plain', 'Own', 'Shared'].entries()) { const r = await k.reader(C, s, `${label}-${n}`, {path: `/chapter/${ids[i]}`}); o[n] = {http: r.http, h1: r.h1, order: r.order, blocks: r.blocks.map((b) => `${b.cls} | ${b.text} | ${b.links.join(' ; ')}`)}; } return o; };
        await k.step('no license, terms', async () => { await k.as(C, 'mgr'); await k.license(C, null, {holder: 'author', terms: {en: 'Reuse with care.'}}); S.N = await C.sub('N', {...toProd, ...ch, published: true}); await k.statement(C, S.N, 'Volume data statement.'); return read(S.N, 'N'); });
        await k.step('the press CC BY, terms', async () => { await k.license(C, null, {url: CC.BY}); S.B = await C.sub('B', {...toProd, ...ch, published: true}); return read(S.B, 'B'); });
        await k.step('the press an own address, terms', async () => { await k.license(C, null, {url: OWN}); S.O = await C.sub('O', {...toProd, ...ch, published: true}); return read(S.O, 'O'); });
    });

    // ================================================================================================================== out
    await part('out', async (k) => {
        const {page} = k; let C, A;
        const agency = isOMP ? {} : {plugins: {crossrefplugin: {enabled: true, settings: {depositorName: 'Dep Ositor', depositorEmail: 'depositor@mail.test'}}}, enableDois: true, doiPrefix: '10.1234', registrationAgency: 'crossrefplugin', ...(isOJS ? {publisherInstitution: 'Example Press', onlineIssn: '1234-5679'} : {})};
        await k.step('seed', async () => { C = await context('o', {mgr: ['manager'], alice: ['author']}, {context: names('O'), ...(isOMP ? {} : {enableOai: true}), ...agency}); return {t: C.t}; });
        await k.step('published with a license and a keyword', async () => { await k.as(C, 'mgr'); await k.license(C, null, {holder: 'author', url: CC.BY}); A = await C.sub('A', {...toProd, abstract: 'An outward abstract.', keywords: ['tidal'], ...pub}); return {A, st: await k.statement(C, A, 'Outward data.'), stored: k.stored(A)}; });
        await k.step('the page', async () => { const r = await k.reader(C, A, 'page'); return {rights: r.rights, meta: await k.guest.page.evaluate(() => [...document.querySelectorAll('meta[name^="DC."], meta[name^="citation_"]')].map((m) => `${m.name}=${m.content}`))}; });
        await k.step('OAI-PMH', async () => { const r = await k.guest.page.request.get(app.url(`/index.php/${C.t}/oai?verb=ListRecords&metadataPrefix=oai_dc`)); const x = await r.text(); fs.writeFileSync(outFile('oai.xml'), x); return {http: r.status(), dc: (x.match(/<dc:[^>]*>[^<]*/g) || []).map((y) => y.replace(/ xml:lang/, ' lang'))}; });
        await k.step('Native XML export', async () => {
            await page.goto(app.url(`/index.php/${C.t}/en/management/importexport/plugin/NativeImportExportPlugin`)); await page.locator('#importExportTabs').waitFor({timeout: T}); await k.wait(700); const shown = () => page.locator('#importExportTabs [role="tabpanel"]:visible').first(); const tabs = () => page.locator('#importExportTabs [role="tab"]').count();
            await page.locator('#importExportTabs [role="tab"]').filter({hasText: /^\s*Export( Articles| Preprints| Submissions)?\s*$/}).first().click(); const tab = page.locator('#exportSubmissions-tab'); await tab.locator('.listPanel__item').first().waitFor({timeout: T}); await k.wait(700); await tab.locator('.listPanel__item').first().locator('input[type=checkbox]').check(); const n = await tabs(); await tab.getByRole('button', {name: /^Export (Articles|Submissions|Preprints)$/}).click();
            for (let i = 0; i < 60; i++) { await sleep(500); if ((await tabs()) > n && /Download|completed|failed/.test(await shown().innerText().catch(() => ''))) break; } await k.snap('native-export'); const d = page.waitForEvent('download', {timeout: T}); await shown().getByRole('button', {name: 'Download Exported File'}).first().click(); const file = outFile('native.xml'); await (await d).saveAs(file); const x = fs.readFileSync(file, 'utf8'); return ['licenseUrl', 'copyrightHolder', 'copyrightYear', 'title', 'abstract', 'keyword', 'dataAvailability'].concat(/Outward data/.test(x) ? 'statement text present' : []).map((t) => (x.match(new RegExp(`<${t}[ >][\\s\\S]{0,160}?</${t}>`)) || [`${t}: absent`])[0]);
        });
        if (!isOMP) await k.step('"Export DOIs" on "DOIs"', async () => {
            const {DoisPage} = require(path.join(__dirname, '../../../../../../..', 'shared/playwright/pages/DoisPages.js')); const p = new DoisPage(page, C.t); await p.goto(); await k.snap('dois'); const said = await Promise.race([p.exportFiles([A.id]).then(() => 'a file').catch((e) => flat(e.message, 120)), page.getByText('An XML validation error occurred').first().waitFor({timeout: T}).then(() => 'the test install cannot fetch the schema')]).catch((e) => flat(e.message)); await k.snap('dois-export'); return said;
        });
        if (!isOMP) await k.step('the Crossref file, its schema check off', async () => { const r = cli(app, path.join(__dirname, 'crossref-xml.php'), [C.t, String(A.id)]); fs.writeFileSync(outFile('crossref.xml'), r.stdout); const x = r.stdout; return {err: flat(r.stderr) || undefined, title: x.match(/<title>[^<]*/g), abstract: /outward abstract/.test(x), statement: /Outward data/.test(x), license: x.match(/<ai:license_ref[^>]*>[^<]*/g)}; });
    });
});
