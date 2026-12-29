// U07 incidentals of 2026-12-29, claim check chunk IK4, on `main`: the entry script. Scratch contexts; the site as others read it is
// not changed. Spec docs/specs/U07-journal-identity-and-about-pages.md. Three scripts, each seeding its own contexts, each run twice
// per app (PROBE_RUN=r1, r2):
//   i1229.js   this one: the Settings tabs' texts, the refused save, an item's page and its citation files (parts below)
//   access.js  who opens the Settings pages, the notice, the unsaved text, the PDF reader, a journal not enabled, one enabled press
//   team.js    "Editorial Masthead" and "Editorial History"
//   PROBE_RUN=r1 PROBE_FEATURE=inc-1229 PROBE_AGENT=ccIK4 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs shared/playwright/checks/U07/I1229/<script>
// No assertions: the scripts record, the reader judges. Started from the 3.5 scripts
// lines/stable-3_5_0/shared/playwright/checks/U07-stable-3_5_0/{K1,K2,K3,K4}/ (A16, A17, A18 of that version's spec).
// PART= one or more of (comma separated, default all, in this order; `seed` writes outFile('i1229-seed.json'), which the others read):
//   seed      `f` no initials and no country; `l` English and French, forms in English, the Information block placed; `a` for
//             the item; {OJS} `p` with a print ISSN alone, `o` with an online ISSN alone
//   jump      f: "Masthead" refused, then "Jump to next error" and "Go to …" by click, Enter and space, with the browser's motion on and
//             reduced; what the screen shows of the footer's list, and what a screen reader reaches; the tab's help lines; {OJS} "URL"
//   leftover  a journal made on "Create Journal" with English and French ticked (forms in English alone) and the Information block
//             placed: the statement and the Information texts emptied; every page signed out; then French ticked under "Forms", its
//             boxes emptied too
//   seeded    l: the same emptying on a seeded context
//   cite      a: an item published before the abbreviation (a press: new initials) and the ISSNs {OJS} are saved, one after; every citation format and
//             download, the page's head, the ISSNs printed; {OJS} p and o: an article's page
// Facts: i1229-facts-<run>-<app>.json; screens i1229-<label>-<run>-<app>.json / .png; parts that died: i1229-summary.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, axExposure} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r0';
const ALL = ['seed', 'jump', 'leftover', 'seeded', 'cite'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const T = 20_000;
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');

/** One Vue form as data: its language bar, every shown box with its label, value, error and "n/2" line, and its footer. */
const formInfo = (form) => form.evaluate((el) => {
    const vis = (e) => !!(e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const clipped = (e) => { const r = e.getBoundingClientRect(); let p = e; while (p && p !== el) { if (p.classList.contains('-screenReader')) return true; p = p.parentElement; } return r.width < 2 || r.height < 2; };
    const bar = el.querySelector('.pkpFormLocales');
    const boxes = [...el.querySelectorAll('input:not([type=hidden]):not([type=file]), select, textarea')].filter((c) => /-control/.test(c.id)).map((c) => {
        const wrap = c.closest('.pkpFormField'); const lab = el.querySelector(`label[for="${c.id}"]`) || (wrap && wrap.querySelector('.pkpFormFieldLabel, label'));
        const ed = c.tagName === 'TEXTAREA' && window.tinymce && window.tinymce.get(c.id);
        const n = wrap && (wrap.innerText.match(/\d\/\d [^\n]*/g) || [])[0];
        return {id: c.id, shown: vis(ed ? wrap : c), label: lab ? lab.textContent.replace(/\s+/g, ' ').trim() : null, value: ed ? ed.getContent().slice(0, 300) : c.value.slice(0, 200), done: n || null, error: wrap ? txt(wrap.querySelector('.pkpFieldError')) : null};
    });
    const errs = el.querySelector('.pkpFormErrors'); const save = [...el.querySelectorAll('.pkpFormPage__footer button')].pop();
    return {
        languages: bar ? [...bar.children].map((b) => ({tag: b.tagName, text: txt(b), active: /--isActive/.test(b.className), pressed: b.getAttribute('aria-pressed'), weight: getComputedStyle(b).fontWeight})) : null,
        boxes, footer: txt(el.querySelector('.pkpFormPage__footer')), save: save ? {text: txt(save), disabled: save.disabled} : null,
        errorButtons: errs ? [...errs.querySelectorAll('button, a')].map((b) => ({tag: b.tagName, text: txt(b), clipped: clipped(b), w: Math.round(b.getBoundingClientRect().width), h: Math.round(b.getBoundingClientRect().height)})) : [],
    };
});
const shownBoxes = (i) => (i.boxes || []).filter((b) => b.shown).map((b) => `${b.label}${b.done ? ` [${b.done}]` : ''}`);
const errorsOf = (i) => (i.boxes || []).filter((b) => b.error).map((b) => `${b.label}: ${b.error}`);

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const seedFile = outFile('i1229-seed.json');
    const facts = {}; const parts = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[i1229 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 200)); };
    async function sect(name, fn) {
        const t0 = Date.now(); const o = {};
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 6).join(' | '), url: rel(page && page.url())}; console.log(`[${name} FAILED]`, parts[name].error); if (page) await shot(page, `i1229-err-${name}`).catch(() => {}); }
        fact(name, o); record('i1229-facts', {[name]: o}, {merge: true}); record('i1229-summary', {[name]: parts[name]}, {merge: true});
    }
    let page = null;

    if (on('seed')) await sect('seed', async (o) => {
        const t = tag(`ik4s${RUN}`); const S = {t, subs: {}}; const c = (k) => `${t}${k}`;
        const u = (ctx, k, r, g, f) => ({username: `${t}${ctx}${k}`, roles: [r], givenName: g, familyName: f});
        const mgr = (k) => u(k, 'mgr', 'manager', 'Mona', 'Manager');
        await app.api.createContext({tag: c('f'), context: {name: `IK4 Fox ${t}`}, users: [mgr('f')]});
        await app.api.createContext({tag: c('l'), context: {name: `IK4 Lima ${t}`, acronym: 'KLL', country: 'CA', supportedLocales: ['en', 'fr_CA']}, ...(isOPS ? {} : {sidebar: ['informationblockplugin']}), users: [mgr('l')]});
        {
            const sec = isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}; const iss = isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {};
            const plugins = {citationstylelanguageplugin: {enabled: true}, googlescholarplugin: {enabled: true}};
            const make = (k, more = {}) => app.api.createContext({tag: c(k), context: {name: `IK4 ${k} ${t}`, acronym: 'KAA', country: 'CA'}, plugins, ...sec, ...iss, ...more, users: [mgr(k), u(k, 'au', 'author', 'Ada', 'Author')]});
            await make('a'); if (isOJS) { await make('p', {printIssn: '1050-124X'}); await make('o', {onlineIssn: '0378-5955'}); }
        }
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 2)); Object.assign(o, S);
        note(`[${app.name}] ${RUN}: U07 settings scratch contexts ${t}{f,l,a,p,o}`);
    });
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    const at = (c, p = '', lang = 'en') => app.url(`/index.php/${S.t}${c}/${lang}${p}`);
    const site = (p) => app.url(`/index.php/index/en${p}`);
    const item = (id, c = 'a') => at(c, `${isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/'}${id}`);
    const main = await launch(app); page = main.page; const guest = await launch(app); const g = guest.page;
    const bad = []; const errs = []; const asked = []; const sent = [];
    for (const p of [page, g]) {
        p.on('response', (r) => { const q = r.request(); if (r.status() >= 400) bad.push(`${r.status()} ${q.method()} ${rel(r.url()).slice(0, 160)}`); if (q.method() !== 'GET' && /\/api\/v1\//.test(r.url())) sent.push(`${r.status()} ${q.headers()['x-http-method-override'] || q.method()} ${rel(r.url()).replace(/^.*\/api\/v1/, '')}`); });
        p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 200)));
        p.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    }
    const wait = async (ms = 600, p = page) => { await idle(p).catch(() => {}); await p.waitForTimeout(ms); await idle(p).catch(() => {}); };
    const as = async (c, who) => { await signIn(page, `${S.t}${c}${who}`, {contextPath: `${S.t}${c}`}); await idle(page).catch(() => {}); };
    const snap = async (label, extra = {}, p = page) => { const s = await screen(p).catch((e) => ({error: String(e.message).slice(0, 200)})); record(`i1229-${label}`, {...s, ...extra}); await shot(p, `i1229-${label}`).catch(() => {}); return s; };
    const editors = (p = page) => p.waitForFunction(() => { const l = window.tinymce ? window.tinymce.get() : []; return l.length === 0 || l.every((e) => e.initialized); }, null, {timeout: T}).catch(() => {});

    // Settings tabs
    const ANCHOR = {masthead: '[id^="masthead-name-control"]', contact: '#contact-contactName-control', information: '[id^="information-readerInformation-control"]', privacy: '[id^="privacy-privacyStatement-control"]'};
    const formOf = (which) => page.locator('form').filter({has: page.locator(ANCHOR[which])}).first();
    const pressTab = async (id) => { await page.locator(`[id="${id}-button"]`).first().click(); await wait(500); };
    async function openTab(c, which, lang = 'en') {
        await page.goto('about:blank');
        if (which === 'masthead' || which === 'contact') { await page.goto(at(c, '/management/settings/context', lang)); await wait(300); await pressTab(which); } else { await page.goto(at(c, '/management/settings/website', lang)); await wait(300); await pressTab('setup'); await pressTab(which); }
        const f = formOf(which); await f.waitFor({state: 'visible', timeout: T}); await editors(); await wait(300); return f;
    }
    const saveButton = (f) => f.locator('.pkpFormPage__footer button').last();
    /** "Save" pressed: the request, the answer, the boxes flagged, the footer, the notice, "Saved". */
    async function save(f) {
        const m = sent.length; const b = saveButton(f); if (await b.isDisabled()) return {saveGrayed: true, footer: (await formInfo(f)).footer};
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\//.test(r.url()) && r.request().method() !== 'GET', {timeout: 5000}).catch(() => null);
        await b.click(); const r = await w; let saved = false; let notice = null;
        if (r && r.ok()) saved = await f.locator('.pkpFormPage__status').filter({hasText: /Saved|Enregistr|Sauvegard/}).first().waitFor({timeout: 8000}).then(() => true).catch(() => false);
        if (r && !r.ok()) notice = flat(await page.locator('.app__notifications .pkpNotification').first().innerText({timeout: 3000}).catch(() => null), 200);
        await page.waitForTimeout(500); const i = await formInfo(f);
        return {status: r ? r.status() : 'nothing sent', saved, notice, errors: errorsOf(i), footer: i.footer, saveGrayed: i.save && i.save.disabled, sent: sent.slice(m)};
    }
    async function type(id, text) {
        await page.waitForFunction((i) => { const e = window.tinymce && window.tinymce.get(i); return e && e.initialized; }, id, {timeout: T});
        const body = page.frameLocator(`[id="${id}_ifr"]`).locator('body'); await body.click(); await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); if (text) await page.keyboard.type(text); await page.waitForTimeout(250);
    }
    const box = (id) => page.locator(`[id="${id}"]`);
    /** A public page as a visitor sees it. */
    async function visit(url, label, p = g, marks = []) {
        const r = await p.goto(url).catch((e) => ({err: String(e.message).slice(0, 160)})); await idle(p).catch(() => {});
        const i = await p.evaluate((ms) => {
            const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
            const body = document.body.innerText; const all = document.documentElement.outerHTML;
            return {title: document.title, header: txt(document.querySelector('.pkp_site_name')), h1: [...document.querySelectorAll('h1')].map(txt).filter(Boolean), main: (txt(document.querySelector('.pkp_structure_main')) || body.replace(/\s+/g, ' ')).slice(0, 900),
                about: [...document.querySelectorAll('#navigationPrimary a')].map((a) => a.textContent.trim()), marks: Object.fromEntries(ms.map((m) => [m, body.includes(m) ? 'on the page' : all.includes(m) ? 'in the source only' : 'absent']))};
        }, marks).catch((e) => ({error: String(e.message).slice(0, 160)}));
        if (label) await snap(label, {info: i}, p);
        return {status: r && r.status ? r.status() : r, url: rel(p.url()), ...i};
    }
    const mails = async (who, from) => { const r = await app.mail._search({to: who}); return (r.messages || []).filter((m) => new Date(m.Created) >= from).map((m) => ({id: m.ID, subject: m.Subject, from: m.From && `${m.From.Name} <${m.From.Address}>`})); };
    async function mailWait(who, from, re, ms = 25000) { const end = Date.now() + ms; for (;;) { const l = await mails(who, from); if (l.some((m) => re.test(m.subject))) return l; if (Date.now() > end) return l; await page.waitForTimeout(700); } }

    try {
        if (on('jump')) await sect('jump', async (o) => {
            const inView = (id) => box(id).evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
            const where = () => page.evaluate(() => ({focus: document.activeElement ? document.activeElement.id || document.activeElement.innerText.slice(0, 60) : null, scroll: Math.round(window.scrollY)}));
            await as('f', 'mgr');
            for (const motion of ['no-preference', 'reduce']) {
                await page.emulateMedia({reducedMotion: motion}); const f = await openTab('f', 'masthead');
                const r = o[motion] = {}; if (motion === 'reduce') { r.tabText = flat(await f.innerText(), 5000); }
                r.refused = await save(f); const i = await formInfo(f); r.errorButtons = i.errorButtons; await snap(`jump-refused-${motion}`, {info: i});
                await f.locator('.pkpFormErrors').scrollIntoViewIfNeeded().catch(() => {}); await shot(page, `i1229-jump-footer-${motion}`, {viewport: true});
                if (motion === 'reduce') r.ax = await axExposure(page, '.pkpFormErrors').catch((e) => flat(e.message, 200));
                const jump = f.getByRole('button', {name: 'Jump to next error'}); const goTo = f.locator('.pkpFormErrors li').locator('button, a').first(); await loc(page, 'Settings form footer: "Jump to next error"', jump);
                r.goToName = flat(await goTo.innerText().catch(() => null)); r.keys = {};
                for (const [name, b] of [['Jump to next error', jump], ['Go to', goTo]]) for (const key of ['click', 'Enter', 'Space']) {
                    await page.evaluate(() => window.scrollTo({top: document.documentElement.scrollHeight, behavior: 'instant'})); await page.waitForTimeout(700); const from = (await where()).scroll; const before = await inView('masthead-acronym-control-en');
                    if (key === 'click') { if (name === 'Go to' && i.errorButtons[0] && i.errorButtons[0].clipped) { r.keys[`${name}, click`] = 'not on screen'; continue; } await b.click(); } else { await b.focus(); await page.waitForTimeout(300); await page.keyboard.press(key, {delay: 80}); }
                    await page.waitForTimeout(1800); r.keys[`${name}, ${key}`] = {from, inViewBefore: before, ...(await where()), initialsInView: await inView('masthead-acronym-control-en'), countryInView: await inView('masthead-country-control')};
                }
            }
            if (isOJS) {
                const f = await openTab('f', 'masthead'); await box('masthead-acronym-control-en').fill('KFF'); await box('masthead-country-control').selectOption('IS'); o.values = {};
                for (const v of ['example.org', 'www.example.org', 'ftp://example.org', 'https://example', 'https://example.org/path']) { await box('masthead-publisherUrl-control').fill(v); const r = await save(f); o.values[v] = `${r.status} ${(r.errors || []).join('; ')}${r.saved ? ' Saved' : ''}`; if (!r.saved) await box('masthead-publisherUrl-control').fill(''); }
                await box('masthead-publisherUrl-control').fill('ftp://example.org'); o.ftp = await save(f); await snap('jump-ftp-saved'); await openTab('f', 'masthead'); o.ftpReloaded = await box('masthead-publisherUrl-control').inputValue();
            }
        });

        /** An item's page: header, browser title, the citation in every format and download, the head's lines. */
        const cited = async (id, label, c = 'a') => {
            const v = await visit(item(id, c), label, g, ['0378-5955', '1050-124X', 'Ik. Four Abbr.', 'KAA']); const btn = g.locator('button.citation_formats_button'); const formats = {};
            if (await btn.count()) {
                formats.arrival = flat(await g.locator('#citationOutput').innerText(), 300); const l = g.locator('#cslCitationFormats a[data-load-citation]'); const n = await l.count();
                for (let j = 0; j < n; j++) { if (!(await l.nth(j).isVisible())) { await btn.click(); await g.waitForTimeout(250); } const name = flat(await l.nth(j).innerText()); const w = g.waitForResponse((r) => /citationstylelanguage\/get/.test(r.url()), {timeout: 10000}).catch(() => null); await l.nth(j).click(); await w; await g.waitForTimeout(350); formats[name] = flat(await g.locator('#citationOutput').innerText(), 300); }
                for (const h of await g.locator('#cslCitationFormats a:not([data-load-citation])').evaluateAll((x) => x.map((a) => a.href))) formats[`download ${h.replace(/\?.*/, '').split('/').pop()}`] = flat(await (await g.request.get(h)).text().catch(() => null), 500);
            }
            const head = await g.evaluate(() => [...document.querySelectorAll('meta[name]')].filter((m) => /journal|issn|publisher|DC\.Source|abbrev|DC\.Publisher|Rights/i.test(m.name)).map((m) => `${m.name}=${m.content}`));
            return {status: v.status, title: v.title, marks: v.marks, formats, head};
        };
        if (on('leftover')) await sect('leftover', async (o) => {
            const c = `${tag(`ik4h${RUN}`)}h`; const url = (p, l = 'en') => app.url(`/index.php/${c}/${l}${p}`); await signIn(page, 'admin'); await page.goto(site('/admin/contexts')); await wait(600);
            await page.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await wait(500); const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
            o.languages = await f.locator('input[type=checkbox], input[type=radio]').evaluateAll((l) => l.map((e) => `${e.type} ${e.name} ${e.value} ${e.checked}`));
            await box('context-name-control-en').fill(`IK4 Hosted ${c}`); await box('context-acronym-control-en').fill('KHH'); await f.locator('[id^="context-urlPath-control"]').fill(c); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
            for (const v of ['en', 'fr_CA']) await f.locator(`input[name="supportedLocales"][value="${v}"]`).check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); const en = f.locator('input[name="enabled"]'); if (await en.count()) await en.check(); await snap('leftover-create'); const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await saveButton(f).click(); o.create = (await w).status(); await wait(1500);
            const open = async (side) => { await page.goto('about:blank'); await page.goto(url('/management/settings/website')); await wait(300); await pressTab('setup'); await pressTab(side); await editors(); await wait(300); };
            const look = async (k) => { const x = {}; for (const l of ['en', 'fr_CA']) { for (const p of ['/about/privacy', ...(isOPS ? [] : ['/information/readers', '/information/authors', '/information/librarians'])]) { const v = await visit(url(p, l), `leftover-${k}-${l}${p.replace(/\W+/g, '-')}`); x[`${l} ${p}`] = `${v.status} ${v.h1} | ${flat(v.main, 260)}`; } const h = await visit(url('/user/register', l), `leftover-${k}-${l}-register`); x[`${l} block`] = await g.locator('.pkp_block.block_information a, .block_information a').allInnerTexts(); x[`${l} menu`] = h.about.filter((a) => /rivacy|onfidential/.test(a)); x[`${l} consent boxes on Register`] = await g.locator('input[name="privacyConsent"]').count(); } return x; };
            if (!isOPS) { await page.goto('about:blank'); await page.goto(url('/management/settings/website')); await wait(300); await pressTab('appearance'); await pressTab('appearance-setup'); await page.locator('input[name="sidebar"][value="informationblockplugin"]').check(); o.placeBlock = await save(page.locator('form').filter({has: page.locator('input[name="sidebar"]')}).first()); }
            o.arrival = await look('arrival'); await open('privacy'); o.privacyForm = {languages: (await formInfo(formOf('privacy'))).languages, boxes: shownBoxes(await formInfo(formOf('privacy')))}; await type('privacy-privacyStatement-control-en', ''); o.savePrivacy = await save(formOf('privacy')); await snap('leftover-privacy-emptied');
            if (!isOPS) { await open('information'); for (const k of ['reader', 'author', 'librarian']) await type(`information-${k}Information-control-en`, ''); o.saveInformation = await save(formOf('information')); }
            o.emptied = await look('emptied'); await open('languages'); const fr = page.locator('input[id^="select-cell-fr_CA-formLocale"]').first(); o.formsTickedBefore = await fr.isChecked(); if (!o.formsTickedBefore) { const r = page.waitForResponse((x) => /save-language-setting/.test(x.url()), {timeout: T}).catch(() => null); await fr.click(); const a = await r; o.tick = a && a.status(); await wait(1200); }
            const show = async (which) => { const f2 = formOf(which); const id = which === 'privacy' ? 'privacy-privacyStatement-control-fr_CA' : 'information-readerInformation-control-fr_CA'; if (!(await box(id).evaluate((e) => !!e.closest('.pkpFormField').getClientRects().length))) { await f2.locator('.pkpFormLocales button').first().click(); await page.waitForTimeout(400); } return f2; };
            await open('privacy'); o.frenchBox = (await formInfo(formOf('privacy'))).boxes.map((b) => `${b.id.split('-control-')[1]}: ${b.value}`); let q = await show('privacy'); await type('privacy-privacyStatement-control-fr_CA', ''); o.saveFrench = await save(q);
            if (!isOPS) { await open('information'); o.frenchInfo = (await formInfo(formOf('information'))).boxes.map((b) => `${b.id}: ${b.value.slice(0, 80)}`); q = await show('information'); for (const k of ['reader', 'author', 'librarian']) await type(`information-${k}Information-control-fr_CA`, ''); o.saveFrenchInfo = await save(q); }
            o.bothEmptied = await look('both');
        });
        if (on('seeded')) await sect('seeded', async (o) => {
            await as('l', 'mgr'); const names = ['reader', 'author', 'librarian'];
            const read = async (k) => { const x = o[k] = {}; for (const l of ['en', 'fr_CA']) { const v = await visit(at('l', '/about/privacy', l), `seeded-${k}-${l}-privacy`); x[`${l} privacy`] = `${v.status} ${v.h1} | ${flat(v.main, 200)}`; const h = await visit(at('l', '/user/register', l), null); x[`${l} menu`] = h.about.filter((a) => /rivacy|onfidential/.test(a)); x[`${l} consent`] = await g.locator('input[name="privacyConsent"]').count(); x[`${l} block`] = await g.locator('.block_information a').allInnerTexts();
                if (!isOPS) for (const n of names) { const w = await visit(at('l', `/information/${n}s`, l), null); x[`${l} ${n}s`] = `${w.status} ${w.h1} | ${flat(w.main, 200)}`; } } };
            await read('before'); let f = await openTab('l', 'privacy'); await type('privacy-privacyStatement-control-en', ''); o.savePrivacy = await save(f);
            if (!isOPS) { f = await openTab('l', 'information'); for (const n of names) await type(`information-${n}Information-control-en`, ''); o.saveInformation = await save(f); }
            await read('emptied');
        });
        if (on('cite')) await sect('cite', async (o) => {
            const mk = async (c, k) => { const P = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction'], ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})}; const r = await app.api.createSubmission({tag: `${S.t}${c}${k}`, context: `${S.t}${c}`, submitter: `${S.t}${c}au`, title: `${k} ik4 ${S.t}`, ...P, published: true}); return r.submissionId; };
            const a1 = await mk('a', 'A1'); o.before = await cited(a1, 'cite-1-before');
            await as('a', 'mgr'); const f = await openTab('a', 'masthead'); if (isOMP) await box('masthead-acronym-control-en').fill('KNEW'); else await box('masthead-abbreviation-control-en').fill('Ik. Four Abbr.'); if (isOJS) { await box('masthead-onlineIssn-control').fill('0378-5955'); await box('masthead-printIssn-control').fill('1050-124X'); } o.save = await save(f); await snap('cite-saved');
            o.oldAfter = await cited(a1, 'cite-2-old-after'); const a2 = await mk('a', 'A2'); o.after = await cited(a2, 'cite-3-new-after');
            if (isOJS) for (const c of ['p', 'o']) o[c] = await cited(await mk(c, 'B1'), `cite-4-${c}`, c);
        });
    } finally {
        record('i1229-side', {[`${PARTS.join('+')}`]: {bad: [...new Set(bad)], errs: [...new Set(errs)], asked}}, {merge: true});
        await main.close(); await guest.close();
    }
});
