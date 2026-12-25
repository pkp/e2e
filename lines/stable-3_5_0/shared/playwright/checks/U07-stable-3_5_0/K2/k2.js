// U07 on stable-3_5_0, claim check chunk K2: Settings › Journal (Press, Server) › "Masthead" and "Contact", Settings › Website ›
// "Setup" › "Information", "Privacy Statement" and "Languages", and what readers and mailboxes get from them (spec
// lines/stable-3_5_0/docs/specs/U07-journal-identity-and-about-pages.md: Fields & validation, Rules 7–11, Side effects, Settings
// bullets 8 and 12; register A3, A9, A11, OPS2, OPS3; notes v1, v2, v8, f, td4, g, aa, h, i, j, n, td8, o, td9, x).
// It drives what `main`'s kept sweeps (../SW1/sw1.js; shared/playwright/checks/U07/SW2/sw2.js PART=mail, SW3/sw3.js PART=tabs) do not:
// run those too for the arrival state of every tab, the header logo, the Tasks panel, the summary, A11 (SW1 PART=seed, then
// fields,french,saves then rule7,rule8,rule9,rule10,rule11 then a9; SW3 PART=tabs). SW2's `mail` part stops at 3.5's wizard, whose
// first step is "Details", and SW1's `rule9b` at 3.5's publish window: the part `mail` here covers both.
//
// Scratch contexts per app and run (tag u07k2<run>…): `a` identity (citation, Google Scholar, Dublin Core plugins on), `b` mail and
// privacy, `e` English primary with French forms, `g` French primary with English forms, `f` fresh (no initials, no country), `n`
// un-enabled on screen. PART= one or more of (comma separated, default all but `a9` and `facts`, in this order; `seed` writes outFile('k2-seed.json'),
// which the others read, so a part alone needs a seed of the same PROBE_RUN, and `form`, `mail`, `privacy`, `enable`, `lang` a new
// one to run again):
//   seed     contexts, users, submissions
//   facts    a journal of its own, OJS: "Publisher" and "URL" on an article's page with the "Publication Facts Label plugin" on
//   a9       a, OJS and OMP: the default "For Readers" text's "Privacy Statement" link pressed, and where the page stands after it
//   form     f: the footer's error list (what is on screen, what each button does), "Save" back after a change, URL / ISSN / email
//            values one at a time, {OMP} the code type list, the three Information boxes and the statement emptied, link targets
//   lang     e and g, each read under /en/ and /fr_CA/: language buttons, labels, "n/2" lines, tab switch, reload, required
//   fallback e and g: every per-language text on the public pages, filled in one language, then in both
//   cite     a: an item's page (header, browser title, every citation format and download, the page's head) after each of five saves;
//            a second item published after them; the browser title of every other public page
//   mail     b: the Contact tab saved, then the wizard's emails, a publish on screen, {OPS} version 2, a password reset, a
//            registration on the validation server; what saving each tab sends, tells and logs
//   privacy  b: Register, "Make a Submission", {OJS OMP} the reviewer's first step, with the statement and without it
//   enable   n: the Hosted Journals box unticked; signed out, then signed in there as a Reader and as the manager
//   forms    f: French ticked under "Forms" by the manager; every tab at the next load
//   leftover a journal made on "Create Journal" with English and French ticked (its forms are English alone): the statement and the
//            Information texts emptied, what readers get in each language, then French ticked under "Forms" and its boxes emptied too
//
// Run (each app twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U07-stable-3_5_0 PROBE_AGENT=ccK2 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U07-stable-3_5_0/K2/k2.js
// Facts: k2-facts-<run>-<app>.json; each screen k2-<label>-<run>-<app>.json / .png; parts that died: k2-summary. Nothing else is read.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, drainJobs} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'form', 'lang', 'fallback', 'cite', 'mail', 'privacy', 'enable', 'forms', 'leftover'];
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
    const seedFile = outFile('k2-seed.json');
    const facts = {}; const parts = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k2 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 200)); };
    async function sect(name, fn) {
        const t0 = Date.now(); const o = {};
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 6).join(' | '), url: rel(page && page.url())}; console.log(`[${name} FAILED]`, parts[name].error); if (page) await shot(page, `k2-err-${name}`).catch(() => {}); }
        fact(name, o); record('k2-facts', {[name]: o}, {merge: true}); record('k2-summary', {[name]: parts[name]}, {merge: true});
    }
    let page = null;

    if (on('seed')) await sect('seed', async (o) => {
        const t = tag(`u07k2${RUN}`); const S = {t, subs: {}}; const c = (k) => `${t}${k}`;
        const u = (ctx, k, r, g, f) => ({username: `${t}${ctx}${k}`, roles: [r], givenName: g, familyName: f});
        const sec = isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]};
        const iss = isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {};
        const plug = {citationstylelanguageplugin: {enabled: true}, googlescholarplugin: {enabled: true}, ...(isOPS ? {} : {dublincoremetaplugin: {enabled: true}})};
        await app.api.createContext({tag: c('a'), context: {name: `K2 Alpha ${t}`, acronym: 'KAA', country: 'CA'}, plugins: plug, enableAnnouncements: true, ...sec, ...iss,
            users: [u('a', 'mgr', 'manager', 'Mona', 'Manager'), u('a', 'au', 'author', 'Ada', 'Author'), u('a', 'rd', 'reader', 'Rita', 'Reader')]});
        await app.api.createContext({tag: c('b'), context: {name: `K2 Bravo ${t}`, acronym: 'KBB', country: 'CA'}, ...sec, ...iss,
            users: [u('b', 'mgr', 'manager', 'Mona', 'Manager'), u('b', 'm2', 'manager', 'Milo', 'Second'), u('b', 'au', 'author', 'Ada', 'Author'), u('b', 'rd', 'reader', 'Rita', 'Reader'),
                ...(isOPS ? [] : [u('b', 'ed', 'editor', 'Eve', 'Editor'), u('b', 'rv', 'externalReviewer', 'Rex', 'Reviewer')])]});
        await app.api.createContext({tag: c('e'), context: {name: `K2 Echo ${t}`, acronym: 'KEE', country: 'CA', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, users: [u('e', 'mgr', 'manager', 'Mona', 'Manager')]});
        await app.api.createContext({tag: c('g'), context: {primaryLocale: 'fr_CA', name: {fr_CA: `K2 Golf FR ${t}`, en: `K2 Golf EN ${t}`}, country: 'CA', supportedLocales: ['fr_CA', 'en'], supportedFormLocales: ['fr_CA', 'en']}, users: [u('g', 'mgr', 'manager', 'Mona', 'Manager')]});
        await app.api.createContext({tag: c('f'), context: {name: `K2 Fox ${t}`, supportedLocales: ['en', 'fr_CA']}, users: [u('f', 'mgr', 'manager', 'Mona', 'Manager')]});
        await app.api.createContext({tag: c('n'), context: {name: `K2 Nova ${t}`, acronym: 'KNN', country: 'CA'}, users: [u('n', 'mgr', 'manager', 'Mona', 'Manager'), u('n', 'rd', 'reader', 'Rita', 'Reader')]});
        const one = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {}; const P = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
        const mk = async (ctx, k, spec) => {
            try { const r = await app.api.createSubmission({tag: `${c(ctx)}${k}`, context: c(ctx), submitter: `${c(ctx)}au`, title: `${k} k2 ${t}`, ...spec}); S.subs[k] = {id: r.submissionId, pub: r.publicationId}; } catch (e) { S.subs[k] = {error: String(e.message).slice(0, 400)}; }
            console.log(app.name, 'seed', k, JSON.stringify(S.subs[k]));
        };
        await mk('a', 'A1', {...P, published: true, ...one});
        const draft = {submitted: false, ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]})};
        await mk('b', 'W1', draft); await mk('b', 'X1', {...P, submitted: true, ...one, ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {})});
        if (!isOPS) for (const k of ['R1', 'R2']) await mk('b', k, {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: `${c('b')}rv`}]}]});
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 2)); Object.assign(o, S);
        note(`K2 [${app.name}] ${RUN}: scratch contexts ${t}{a,b,e,g,f,n}`);
    });
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    const at = (c, p = '', lang = 'en') => app.url(`/index.php/${S.t}${c}/${lang}${p}`);
    const site = (p) => app.url(`/index.php/index/en${p}`);
    const item = (k, c = 'a') => at(c, `${isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/'}${S.subs[k].id}`);
    const main = await launch(app); page = main.page; const guest = await launch(app); const g = guest.page;
    const bad = []; const errs = []; const asked = []; const sent = [];
    for (const p of [page, g]) {
        p.on('response', (r) => { const q = r.request(); if (r.status() >= 400) bad.push(`${r.status()} ${q.method()} ${rel(r.url()).slice(0, 160)}`); if (q.method() !== 'GET' && /\/api\/v1\//.test(r.url())) sent.push(`${r.status()} ${q.headers()['x-http-method-override'] || q.method()} ${rel(r.url()).replace(/^.*\/api\/v1/, '')}`); });
        p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 200)));
        p.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    }
    const wait = async (ms = 600, p = page) => { await idle(p).catch(() => {}); await p.waitForTimeout(ms); await idle(p).catch(() => {}); };
    const as = async (c, who) => { await signIn(page, `${S.t}${c}${who}`, {contextPath: `${S.t}${c}`}); await idle(page).catch(() => {}); };
    const snap = async (label, extra = {}, p = page) => { const s = await screen(p).catch((e) => ({error: String(e.message).slice(0, 200)})); record(`k2-${label}`, {...s, ...extra}); await shot(p, `k2-${label}`).catch(() => {}); return s; };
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
        if (on('form')) await sect('form', async (o) => {
            await as('f', 'mgr'); let f = await openTab('f', 'masthead');
            o.refused = await save(f); const i = await formInfo(f); o.errorButtons = i.errorButtons;
            await f.locator('.pkpFormErrors').scrollIntoViewIfNeeded().catch(() => {}); await shot(page, 'k2-form-footer', {viewport: true}); await snap('form-refused', {info: i});
            const where = () => page.evaluate(() => ({focus: document.activeElement ? document.activeElement.id || document.activeElement.innerText.slice(0, 60) : null, scroll: Math.round(window.scrollY || document.documentElement.scrollTop)}));
            o.beforeJump = await where(); const jump = f.getByRole('button', {name: 'Jump to next error'}); await loc(page, 'Settings form footer: "Jump to next error"', jump);
            const inView = (id) => box(id).evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
            o.jump = []; for (let n = 0; n < 3; n++) { await jump.click(); await page.waitForTimeout(1200); o.jump.push({...(await where()), initialsInView: await inView('masthead-acronym-control-en'), countryInView: await inView('masthead-country-control')}); }
            const goTo = f.locator('.pkpFormErrors li button').last(); await goTo.focus(); o.goToName = flat(await goTo.innerText()); await page.keyboard.press('Enter'); await page.waitForTimeout(1200); o.goTo = {...(await where()), countryInView: await inView('masthead-country-control')};
            // the same buttons from the keyboard, the key held as a hand holds it
            o.keys = {}; for (const [name, b] of [['Go to', goTo], ['Jump to next error', jump]]) for (const key of ['Enter', 'Space']) { await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await b.focus(); await page.waitForTimeout(400); const from = (await where()).scroll; await page.keyboard.press(key, {delay: 80}); await page.waitForTimeout(1500); o.keys[`${name}, ${key}`] = {from, ...(await where()), countryInView: await inView('masthead-country-control')}; }
            // changed is enough for "Save" to come back, filled or not
            await box('masthead-acronym-control-en').fill('X'); await box('masthead-acronym-control-en').fill(''); await page.waitForTimeout(300); o.oneTouched = {footer: (await formInfo(f)).footer, grayed: await saveButton(f).isDisabled()};
            await box('masthead-country-control').selectOption('IS'); await page.waitForTimeout(300); o.bothTouched = {footer: (await formInfo(f)).footer, grayed: await saveButton(f).isDisabled()}; o.againRefused = await save(f);
            await box('masthead-acronym-control-en').fill('KFF'); o.saved = await save(f);
            if (isOJS) {
                o.values = {}; const one = async (id, v) => { await box(id).fill(v); const r = await save(f); o.values[`${id.replace(/masthead-|-control/g, '')} ${JSON.stringify(v)}`] = `${r.status} ${r.errors.join('; ')}${r.saved ? ' Saved' : ''}`; if (!r.saved) { await box(id).fill(''); } };
                for (const v of ['example.org', 'www.example.org', 'https://example.org/path', 'http://example.org', 'ftp://example.org', 'https://example']) await one('masthead-publisherUrl-control', v);
                for (const id of ['masthead-onlineIssn-control', 'masthead-printIssn-control']) for (const v of ['1234-5678', '03785955', '0378-595', '1050-124x', 'abcd-efgh', '0378-5955', '1050-124X']) await one(id, v);
                await box('masthead-publisherUrl-control').fill('example.org'); await box('masthead-onlineIssn-control').fill('1234-5678'); await box('masthead-printIssn-control').fill('1'); o.three = await save(f); await snap('form-three-refused', {info: await formInfo(f)});
                await box('masthead-publisherUrl-control').fill(''); await page.waitForTimeout(200); o.threeOneFixed = {grayed: await saveButton(f).isDisabled(), footer: (await formInfo(f)).footer};
            }
            if (isOMP) {
                const ct = box('masthead-codeType-control'); const read = () => ct.evaluate((s) => ({value: s.value, index: s.selectedIndex, n: s.options.length, first: s.options[0].label, last: s.options[s.options.length - 1].label, empty: [...s.options].filter((x) => !x.value || !x.label.trim()).length}));
                f = await openTab('f', 'masthead'); o.code = {arrival: await read()}; await ct.selectOption({label: 'ISNI (16)'}); await box('masthead-publisher-control').fill('Pub Name'); await box('masthead-location-control').fill('Town'); await box('masthead-codeValue-control').fill('C-1'); o.code.save = await save(f); f = await openTab('f', 'masthead'); o.code.reloaded = await read();
                await ct.selectOption({index: 0}); o.code.change = await save(f); f = await openTab('f', 'masthead'); o.code.changed = await read(); await snap('form-omp-code', {info: await formInfo(f)});
            }
            if (isOPS) { await box('masthead-sponsoringOrganization-control').fill('Sponsor K2'); o.sponsor = await save(f); f = await openTab('f', 'masthead'); o.sponsorReloaded = await box('masthead-sponsoringOrganization-control').inputValue(); }
            // Contact
            f = await openTab('f', 'contact'); o.contactArrival = (await formInfo(f)).boxes.map((b) => `${b.label}=${b.value}`); o.mailingTag = await box('contact-mailingAddress-control').evaluate((e) => `${e.tagName} rows=${e.rows} h=${e.offsetHeight}`);
            await box('contact-contactName-control').fill(''); await box('contact-contactEmail-control').fill(''); o.contactEmpty = await save(f); await snap('form-contact-empty', {info: await formInfo(f)});
            await box('contact-contactName-control').fill('Fay Fox'); await box('contact-contactEmail-control').fill(`${S.t}fp@mail.test`); await box('contact-supportName-control').fill('Sue Support'); await box('contact-supportEmail-control').fill(`${S.t}fs@mail.test`); o.contactSaved = await save(f);
            o.emails = {}; for (const id of ['contact-contactEmail-control', 'contact-supportEmail-control']) for (const v of ['not-an-email', 'a@', 'a b@mail.test', 'admin@localhost', `${S.t}ok@mail.test`]) { await box(id).fill(v); const r = await save(f); o.emails[`${id.replace(/contact-|-control/g, '')} ${v.replace(S.t, '')}`] = `${r.status} ${r.errors.join('; ')} ${r.saved ? 'Saved' : ''} ${r.notice || ''}`; if (!r.saved) await box(id).fill(`${S.t}ok2@mail.test`); }
            await box('contact-supportName-control').fill(''); o.supportNameEmptied = await save(f);
            // Information and Privacy Statement
            const links = (id) => page.evaluate((i) => { const d = document.createElement('div'); d.innerHTML = window.tinymce.get(i).getContent(); return [...d.querySelectorAll('a')].map((a) => `${a.textContent} -> ${a.getAttribute('href')}`); }, id);
            if (!isOPS) {
                f = await openTab('f', 'information'); const n = await formInfo(f); o.info = {text: flat(await f.innerText(), 900), boxes: n.boxes.map((b) => ({label: b.label, value: b.value})), links: {}}; await snap('form-information', {info: n});
                for (const k of ['reader', 'author', 'librarian']) o.info.links[k] = await links(`information-${k}Information-control-en`);
                o.info.pages = {}; for (const k of ['readers', 'authors']) { await visit(at('f', `/information/${k}`), `form-page-${k}`); const hs = await g.locator('.pkp_structure_main a').evaluateAll((l) => l.map((a) => [a.innerText.trim(), a.href])); for (const [t, h] of hs) { const v = await visit(h); o.info.pages[`${k}: ${t}`] = {href: rel(h), landed: v.url, status: v.status, h1: v.h1}; } }
                for (const k of ['reader', 'author', 'librarian']) await type(`information-${k}Information-control-en`, ''); o.info.emptied = await save(f); f = await openTab('f', 'information'); o.info.reloaded = (await formInfo(f)).boxes.map((b) => b.value);
            }
            f = await openTab('f', 'privacy'); o.privacy = {text: flat(await f.innerText(), 700), boxes: (await formInfo(f)).boxes}; await type('privacy-privacyStatement-control-en', ''); o.privacy.emptied = await save(f); f = await openTab('f', 'privacy'); o.privacy.reloaded = (await formInfo(f)).boxes.map((b) => b.value); o.privacy.page = await visit(at('f', '/about/privacy'), 'form-privacy-emptied');
        });

        if (on('lang')) await sect('lang', async (o) => {
            const brief = async (f) => { const i = await formInfo(f); return {languages: i.languages, shown: shownBoxes(i)}; };
            for (const [c, lang, other] of [['e', 'en', 'fr_CA'], ['e', 'fr_CA', 'fr_CA'], ['g', 'en', 'en'], ['g', 'fr_CA', 'en']]) {
                const k = `${c}-${lang}`; const r = o[k] = {}; await as(c, 'mgr'); let f = await openTab(c, 'masthead', lang); const btn = () => formOf('masthead').locator('.pkpFormLocales button').first(); const cbtn = () => formOf('contact').locator('.pkpFormLocales button').first();
                r.arrival = await brief(f); await snap(`lang-${k}-masthead`, {info: await formInfo(f)}); if (c === 'e' && lang === 'en') await loc(page, 'Settings form: the other language button', btn());
                await btn().click(); await page.waitForTimeout(400); r.pressed = await brief(f); await btn().click(); await page.waitForTimeout(400); r.pressedTwice = await brief(f); await btn().click(); await page.waitForTimeout(400);
                await pressTab('contact'); r.contactAfterMasthead = await brief(formOf('contact')); await snap(`lang-${k}-contact`, {info: await formInfo(formOf('contact'))}); await cbtn().click(); await page.waitForTimeout(300); r.contactPressed = await brief(formOf('contact'));
                await pressTab('masthead'); r.mastheadBack = await brief(f); await pressTab('contact'); r.contactBack = await brief(formOf('contact')); await page.reload(); await wait(500); r.reloadedOn = rel(page.url()); await pressTab('masthead'); r.reloaded = await brief(formOf('masthead')); await pressTab('contact'); r.contactReloaded = await brief(formOf('contact'));
                for (const w of isOPS ? ['privacy'] : ['privacy', 'information']) { f = await openTab(c, w, lang); r[w] = await brief(f); r[`${w}Values`] = (await formInfo(f)).boxes.map((b) => `${b.id.split('-control-')[1]}: ${flat(b.value.replace(/<[^>]+>/g, ''), 110)}`); await snap(`lang-${k}-${w}`, {info: await formInfo(f)}); }
                if (lang !== 'en') continue;
                // required: the primary language's box alone; the count while and after filling
                const prim = c === 'e' ? 'en' : 'fr_CA'; const sec = c === 'e' ? 'fr_CA' : 'en'; f = await openTab(c, 'masthead', lang); if (!(await box(`masthead-name-control-${sec}`).isVisible())) await btn().click(); await page.waitForTimeout(300);
                const line = async () => (await formInfo(f)).boxes.filter((b) => /name-control|acronym-control/.test(b.id)).map((b) => `${b.id.replace('masthead-', '')} ${b.done}`);
                await box(`masthead-acronym-control-${prim}`).fill('KPR'); await box(`masthead-name-control-${sec}`).fill('Second language name'); await box(`masthead-acronym-control-${sec}`).fill('KSL'); await page.waitForTimeout(300); r.bothTyped = await line(); r.bothSave = await save(f);
                await box(`masthead-name-control-${sec}`).fill(''); await box(`masthead-acronym-control-${sec}`).fill(''); await page.waitForTimeout(300); r.secondEmptied = await line(); r.secondEmptySave = await save(f);
                await box(`masthead-name-control-${prim}`).fill(''); await box(`masthead-acronym-control-${prim}`).fill(''); await page.waitForTimeout(300); r.zeroOfTwo = await line(); r.primaryEmptySave = await save(f); await snap(`lang-${k}-primary-empty`, {info: await formInfo(f)});
                f = await openTab(c, 'masthead', lang); r.secondAfterReload = await box(`masthead-name-control-${sec}`).inputValue(); r.primaryAfterReload = await box(`masthead-name-control-${prim}`).inputValue();
                if (await box(`masthead-name-control-${sec}`).isVisible() === false) await btn().click(); await box(`masthead-name-control-${sec}`).fill(c === 'g' ? `K2 Golf EN ${S.t}` : ''); r.restored = await save(f);
            }
        });

        if (on('fallback')) await sect('fallback', async (o) => {
            for (const [c, prim, sec] of [['e', 'en', 'fr_CA'], ['g', 'fr_CA', 'en']]) {
                const r = o[c] = {}; await as(c, 'mgr');
                const fill = async (l, word) => {
                    let f = await openTab(c, 'masthead', prim); const show = async (w) => { const x = box(`${w}-control-${l}`); if (!(await x.evaluate((e) => !!(e.closest('.pkpFormField') || e).getClientRects().length))) { await page.locator('form:visible .pkpFormLocales button').first().click(); await page.waitForTimeout(400); } };
                    await show('masthead-name'); await box(`masthead-acronym-control-${l}`).fill(`K${word.slice(0, 2)}`); if (word === 'Second') await box(`masthead-name-control-${l}`).fill(`${word} title ${S.t}`); for (const k of ['about', 'editorialHistory', 'description']) await type(`masthead-${k}-control-${l}`, `${word} ${k}`); const a = await save(f);
                    f = await openTab(c, 'contact', prim); await show('contact-contactAffiliation'); await box(`contact-contactAffiliation-control-${l}`).fill(`${word} affiliation`); await box('contact-supportName-control').fill('Sue Support'); await box('contact-supportEmail-control').fill(`${S.t}gs@mail.test`); const b = await save(f);
                    f = await openTab(c, 'privacy', prim); await show('privacy-privacyStatement'); await type(`privacy-privacyStatement-control-${l}`, word === 'Second' ? 'Second privacy' : 'First privacy'); if (word === 'First') await type(`privacy-privacyStatement-control-${sec}`, '').catch(async () => { await page.locator('form:visible .pkpFormLocales button').first().click(); await page.waitForTimeout(400); await type(`privacy-privacyStatement-control-${sec}`, ''); }); const d = await save(f); let e = null;
                    if (!isOPS) { f = await openTab(c, 'information', prim); await show('information-readerInformation'); await type(`information-readerInformation-control-${l}`, `${word} readers`); if (word === 'First') { await page.locator('form:visible .pkpFormLocales button').first().click(); await page.waitForTimeout(400); if (!(await box(`information-readerInformation-control-${sec}`).evaluate((x) => !!x.closest('.pkpFormField').getClientRects().length))) { await page.locator('form:visible .pkpFormLocales button').first().click(); await page.waitForTimeout(400); } await type(`information-readerInformation-control-${sec}`, ''); } e = await save(f); }
                    return [a, b, d, e].filter(Boolean).map((x) => `${x.status}${x.saved ? ' Saved' : ''} ${(x.errors || []).join(';')}`);
                };
                const PAGES = {about: '/about', history: '/about/editorialHistory', contact: '/about/contact', privacy: '/about/privacy', ...(isOPS ? {} : {readers: '/information/readers'})};
                const look = async (step) => { const x = {}; for (const l of [prim, sec]) for (const [k, p] of Object.entries(PAGES)) { const v = await visit(at(c, p, l), `fallback-${c}-${step}-${l}-${k}`); x[`${l} ${k}`] = {status: v.status, title: v.title, header: v.header, main: flat(v.main, 260)}; } const s = await visit(app.url(`/index.php/index/${sec}`), null); x.siteList = (s.main.match(new RegExp(`[^.]{0,80}${S.t}[^.]{0,80}`, 'g')) || []).slice(0, 6); return x; };
                r.first = await fill(prim, 'First'); r.firstPages = await look('first'); r.second = await fill(sec, 'Second'); r.secondPages = await look('second');
            }
        });

        /** An item's page: header, browser title, the citation in every format and download, the head's lines. */
        const cited = async (k, label) => {
            const v = await visit(item(k), label); const btn = g.locator('button.citation_formats_button'); const formats = {};
            if (await btn.count()) {
                formats.arrival = flat(await g.locator('#citationOutput').innerText(), 300); const l = g.locator('#cslCitationFormats a[data-load-citation]'); const n = await l.count();
                for (let j = 0; j < n; j++) { if (!(await l.nth(j).isVisible())) { await btn.click(); await g.waitForTimeout(250); } const name = flat(await l.nth(j).innerText()); const w = g.waitForResponse((r) => /citationstylelanguage\/get/.test(r.url()), {timeout: 10000}).catch(() => null); await l.nth(j).click(); await w; await g.waitForTimeout(350); formats[name] = flat(await g.locator('#citationOutput').innerText(), 300); }
                for (const h of await g.locator('#cslCitationFormats a:not([data-load-citation])').evaluateAll((x) => x.map((a) => a.href))) formats[`download ${h.replace(/\?.*/, '').split('/').pop()}`] = flat(await (await g.request.get(h)).text().catch(() => null), 500);
            }
            const head = await g.evaluate(() => [...document.querySelectorAll('meta[name]')].filter((m) => /journal|issn|publisher|DC\.Source|abbrev|DC\.Publisher|Rights/i.test(m.name)).map((m) => `${m.name}=${m.content}`));
            return {status: v.status, title: v.title, header: v.header, formats, head};
        };
        if (on('cite')) await sect('cite', async (o) => {
            const set = async (vals) => { await as('a', 'mgr'); const f = await openTab('a', 'masthead'); for (const [id, v] of Object.entries(vals)) if (await box(id).count()) await box(id).fill(v); const r = await save(f); return `${r.status} ${r.saved} ${r.errors}`; };
            o.start = await cited('A1', 'cite-start');
            o.renameSave = await set({'masthead-name-control-en': `Renamed Alpha ${S.t}`, 'masthead-acronym-control-en': 'RNW'}); o.renamed = await cited('A1', 'cite-renamed');
            o.abbrSave = await set({'masthead-abbreviation-control-en': 'Ren. Alph. Abbr.', 'masthead-onlineIssn-control': '0378-5955', 'masthead-printIssn-control': '1050-124X', 'masthead-publisherInstitution-control': 'PubInst K2', 'masthead-publisherUrl-control': 'https://pubinst.example.org', 'masthead-publisher-control': 'PressPub K2', 'masthead-location-control': 'Loc K2', 'masthead-codeValue-control': 'Code K2', 'masthead-sponsoringOrganization-control': 'Sponsor K2'}); o.abbreviated = await cited('A1', 'cite-abbreviated');
            const P = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}; const r = await app.api.createSubmission({tag: `${S.t}aA2${Date.now() % 100000}`, context: `${S.t}a`, submitter: `${S.t}aau`, title: `A2 k2 ${S.t}`, ...P, published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})}); S.subs.A2 = {id: r.submissionId}; o.second = await cited('A2', 'cite-second');
            const MARKS = ['Ren. Alph. Abbr.', 'RNW', '0378-5955', '1050-124X', 'PubInst K2', 'pubinst.example.org', 'PressPub K2', 'Loc K2', 'Code K2', 'Sponsor K2', 'Canada'];
            o.pages = {}; const PAGES = ['', '/about', '/about/contact', '/about/editorialMasthead', '/about/editorialHistory', '/about/privacy', '/about/submissions', '/about/aboutThisPublishingSystem', '/login', '/user/register', '/login/lostPassword', '/search', '/announcement', ...(isOJS ? ['/issue/current', '/issue/archive'] : isOMP ? ['/catalog'] : ['/preprints']), ...(isOPS ? [] : ['/information/readers', '/information/authors', '/information/librarians'])];
            for (const p of PAGES) { const v = await visit(at('a', p), `cite-page-${p.replace(/\W+/g, '_') || 'home'}`, g, MARKS); o.pages[p || '/'] = {status: v.status, title: v.title, header: v.header, marks: Object.entries(v.marks || {}).filter(([, x]) => x !== 'absent').map((x) => x.join(': '))}; }
            const v = await visit(item('A1'), null, g, MARKS); o.itemMarks = Object.entries(v.marks || {}).filter(([, x]) => x !== 'absent').map((x) => x.join(': ')); const s = await visit(site(''), null, g, [...MARKS, `Renamed Alpha ${S.t}`, `K2 Alpha ${S.t}`]); o.siteList = {title: s.title, marks: s.marks};
            await as('a', 'rd'); const rp = await visit(at('a', '/about'), null, page); o.signedInReader = {title: rp.title, header: rp.header};
            o.emptySave = await set({'masthead-abbreviation-control-en': '', 'masthead-onlineIssn-control': '', 'masthead-printIssn-control': ''}); o.emptied = await cited('A1', 'cite-emptied'); o.emptiedSecond = await cited('A2', null);
        });

        // ── the workflow, for the publish ──
        const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
        const right = (n) => panel().locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: n, exact: true});
        async function openPublication(k) {
            await page.goto('about:blank'); await page.goto(at('b', `/dashboard/editorial?workflowSubmissionId=${S.subs[k].id}`)); await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 30000}); await wait(1200);
            await panel().locator('nav a:visible').filter({hasText: /^\s*Title & Abstract\s*$/}).last().click(); await wait(1000);
        }
        async function publish(k, label) {
            await openPublication(k); let b = right(isOPS ? 'Post' : 'Publish'); if (!(await b.count()) && isOJS) b = right('Schedule For Publication'); if (!(await b.count())) return {noButton: flat(await panel().innerText(), 400)};
            await b.first().click(); await wait(1500);
            const issue = page.getByRole('dialog').last().locator('select[name="issueId"]:visible'); // a journal asks for the issue first
            if (isOJS && (await issue.count())) { const v = await issue.locator('option').evaluateAll((l) => (l.find((e) => /\(20\d\d\)/.test(e.textContent)) || {}).value); await issue.selectOption(v); await page.getByRole('dialog').last().locator('.pkpFormPage__footer button').last().click(); await wait(2500); await snap(`${label}-issue`); }
            const w = page.locator('.pkpWorkflow__publishModal').last(); const o = {window: flat(await w.innerText().catch(() => page.getByRole('dialog').last().innerText()), 300)};
            await w.locator('.pkpFormPage__footer button').last().click(); await wait(2500); await snap(`${label}`); return o;
        }

        if (on('mail')) await sect('mail', async (o) => {
            const m = (k) => `${S.t}b${k}@mail.test`; const NEW = `${S.t}pat@mail.test`; const SUP = `${S.t}sam@mail.test`; const EVERYONE = [m('mgr'), m('m2'), m('au'), m('rd'), ...(isOPS ? [] : [m('ed'), m('rv')]), NEW, SUP, 'admin@mail.test'];
            const uid = Number(sql(app, `select user_id from users where username='${S.t}bmgr'`)); const cid = Number(sql(app, `select ${app.contextTables.id} from ${app.contextTables.table} where path='${S.t}b'`));
            const logs = () => ({event: sql(app, `select count(*) from event_log where user_id=${uid}`), notifications: sql(app, `select count(*) from notifications where context_id=${cid} and type not in (16777217)`), emailLog: sql(app, `select count(*) from email_log where sender_id=${uid}`)});
            const bell = async () => { await page.goto(at('b', '/dashboard/editorial')); await wait(500); return flat(await page.getByRole('button', {name: /^Tasks/}).first().innerText().catch(() => null), 40); };
            // saving each tab: silence
            await as('b', 'mgr'); o.silence = {bellBefore: await bell(), logsBefore: logs()}; const from0 = new Date(Date.now() - 1000);
            let f = await openTab('b', 'contact'); await box('contact-contactName-control').fill('Pat Principal'); await box('contact-contactEmail-control').fill(NEW); await box('contact-supportName-control').fill('Sam Support'); await box('contact-supportEmail-control').fill(SUP); o.contactSave = await save(f); await snap('mail-contact-saved');
            f = await openTab('b', 'masthead'); await box('masthead-name-control-en').fill(`K2 Bravo saved ${S.t}`); o.mastheadSave = (await save(f)).saved;
            if (!isOPS) { f = await openTab('b', 'information'); await type('information-readerInformation-control-en', 'Saved readers'); o.informationSave = (await save(f)).saved; }
            f = await openTab('b', 'privacy'); await type('privacy-privacyStatement-control-en', 'Saved statement'); o.privacySave = (await save(f)).saved;
            await drainJobs(app).catch(() => {}); await page.waitForTimeout(3000); o.silence.bellAfter = await bell(); o.silence.logsAfter = logs(); o.silence.mails = {}; for (const p of EVERYONE.slice(0, -1)) { const l = await mails(p, from0); if (l.length) o.silence.mails[p.replace(S.t, '')] = l; }
            // the wizard, as Author
            const from1 = new Date(Date.now() - 1000); await as('b', 'au'); const dir = path.resolve(__dirname, '../../../../../apps', app.name, 'playwright/pages');
            if (isOJS) { const {SubmissionWizardPage} = require(path.join(dir, 'SubmissionWizardPage.js')); const w = new SubmissionWizardPage(page, `${S.t}b`); await w.goto(S.subs.W1.id); for (const s of ['Upload Files', 'Contributors', 'For the Editors']) await w.continueTo(s); await w.continueToReview(S.subs.W1.id); await w.submitAndConfirm(); } else { const W = require(path.join(dir, 'SubmissionWizardPages.js')); await page.goto(at('b', `/submission?id=${S.subs.W1.id}`)); await W.expectWizardOpen(page); if (isOMP) await W.completeAndSubmitDraft(page, null); else await W.completeAndSubmitDraft(page); }
            await snap('mail-submitted'); await drainJobs(app).catch(() => {}); o.author = await mailWait(m('au'), from1, /Thank you/i); o.managers = {mgr: await mailWait(m('mgr'), from1, /needs an editor/i), m2: await mails(m('m2'), from1)}; if (!isOPS) o.managers.ed = await mails(m('ed'), from1);
            // a publish on screen
            const from2 = new Date(Date.now() - 1000); await as('b', isOPS ? 'mgr' : 'ed'); o.publish = await publish('X1', 'mail-published'); await drainJobs(app).catch(() => {}); if (isOPS) await mailWait(m('au'), from2, /Posted|posted/); else await page.waitForTimeout(8000);
            o.publishedPage = (({status, h1}) => ({status, h1}))(await visit(item('X1', 'b'), null)); o.afterPublish = {}; for (const p of EVERYONE.slice(0, -1)) { const l = await mails(p, from2); if (l.length) o.afterPublish[p.replace(S.t, '')] = l; }
            // version 2
            const from3 = new Date(Date.now() - 1000); await openPublication('X1'); if (await right('Create New Version').count()) { await right('Create New Version').click(); await wait(800); await page.locator('[data-cy="dialog"]').last().getByRole('button', {name: 'Yes', exact: true}).click(); await wait(2500); o.publish2 = await publish('X1', 'mail-published-2'); } else o.publish2 = {noButton: true};
            await drainJobs(app).catch(() => {}); if (isOPS) await mailWait(m('au'), from3, /ersion.*osted|osted/); else await page.waitForTimeout(6000); o.afterVersion2 = {}; for (const p of EVERYONE.slice(0, -1)) { const l = await mails(p, from3); if (l.length) o.afterVersion2[p.replace(S.t, '')] = l; }
            // the password reset, signed out
            const from4 = new Date(Date.now() - 1000); await signOut(page); await page.goto(at('b', '/login/lostPassword')); await idle(page); await page.locator('form#lostPasswordForm input#email').fill(m('au')); await page.locator('form#lostPasswordForm button[type="submit"]').click(); await wait(600); await snap('mail-reset-asked'); o.reset = await mailWait(m('au'), from4, /assword/);
            // the account-validation email, on the validation server
            const v = app.variant('validation'); const reg = `${S.t}reg`; const from5 = new Date(Date.now() - 1000); const base = typeof v === 'string' ? v : v.baseURL;
            await g.goto(`${base}/index.php/${S.t}b/en/user/register`); await idle(g).catch(() => {}); const r = g.locator('form#register'); await r.locator('input[name="givenName"]').fill('Reggie'); await r.locator('input[name="familyName"]').fill('Register'); await r.locator('input[name="affiliation"]').fill('Probe U'); await r.locator('select[name="country"]').selectOption('CA'); await r.locator('input[name="email"]').fill(`${reg}@mail.test`); await r.locator('input[name="username"]').fill(reg); await r.locator('input[name="password"]').fill(`${reg}${reg}`); await r.locator('input[name="password2"]').fill(`${reg}${reg}`); const pc = r.locator('input[name="privacyConsent"]'); if (await pc.count()) await pc.check();
            await g.waitForFunction(() => !document.querySelector('altcha-widget') || !!customElements.get('altcha-widget'), null, {timeout: T}).catch(() => {}); await r.locator('button.submit').click(); await g.waitForLoadState('load').catch(() => {}); await wait(800, g); await snap('mail-registered', {}, g); o.validation = await mailWait(`${reg}@mail.test`, from5, /alidat/);
        });

        if (on('privacy')) await sect('privacy', async (o) => {
            const look = async (k) => {
                const x = {}; const consent = (p) => p.evaluate(() => ({box: [...document.querySelectorAll('input[name^="privacyConsent"], input[name*="rivacy"]')].filter((e) => e.getClientRects().length).length, says: (document.body.innerText.match(/[^\n]*privacy statement[^\n]*/gi) || []).slice(0, 4)}));
                const h = await visit(at('b', ''), null); x.aboutMenu = h.about; await visit(at('b', '/user/register'), `privacy-${k}-register`); x.register = await consent(g); const pg = await visit(at('b', '/about/privacy'), `privacy-${k}-page`); x.page = {status: pg.status, h1: pg.h1};
                if (!isOPS) { await as('b', 'rv'); const s = S.subs[k === 'with' ? 'R1' : 'R2'].id; await page.goto(at('b', `/reviewer/submission/${s}`)); await wait(1200); await snap(`privacy-${k}-reviewer`); x.reviewer = {...(await consent(page)), h1: flat(await page.locator('h1').first().innerText().catch(() => null))}; }
                await as('b', 'au'); await page.goto(at('b', '/submission')); await wait(1200); await editors(); await snap(`privacy-${k}-start`); x.start = {...(await consent(page)), h1: flat(await page.locator('h1').first().innerText().catch(() => null))}; return x;
            };
            o.with = await look('with'); await as('b', 'mgr'); const f = await openTab('b', 'privacy'); await type('privacy-privacyStatement-control-en', ''); o.save = await save(f); o.without = await look('without');
        });

        if (on('enable')) await sect('enable', async (o) => {
            await signIn(page, 'admin'); await page.goto(site('/admin/contexts')); await wait(600); const row = page.locator('tr.gridRow').filter({hasText: `K2 Nova ${S.t}`}).first(); await row.locator('a.show_extras').click(); await wait(300); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
            const cb = page.getByRole('checkbox', {name: /appear publicly on the site/}); await cb.waitFor({timeout: T}); o.label = await cb.evaluate((e) => (e.labels && e.labels[0] ? e.labels[0].innerText.trim() : null)); o.ticked = await cb.isChecked(); await cb.uncheck(); await snap('enable-window'); const f = page.locator('form').filter({has: cb}).first(); o.save = await save(f).catch((e) => String(e.message).slice(0, 200)); await wait(800); await snap('enable-saved');
            const paths = ['', '/about', '/about/contact', '/about/privacy', '/about/editorialMasthead']; o.signedOut = {}; for (const p of paths) { const v = await visit(at('n', p), p === '/about/contact' ? 'enable-signed-out' : null); o.signedOut[p || '/'] = `${v.status} ${v.url} ${v.h1}`; }
            for (const who of ['rd', 'mgr']) { const x = await launch(app); try { const u = `${S.t}n${who}`; await x.page.goto(at('n', '/about/contact')); await idle(x.page).catch(() => {}); const at0 = rel(x.page.url()); const fm = x.page.locator('form#login'); await fm.locator('input[name="username"]').fill(u); await fm.locator('input[name="password"]').evaluate((e) => e.removeAttribute('maxlength')); await fm.locator('input[name="password"]').fill(`${u}${u}`); await fm.locator('button[type="submit"], button.submit').first().click(); await x.page.waitForLoadState('load'); await idle(x.page).catch(() => {}); await snap(`enable-signed-in-${who}`, {}, x.page); o[who] = {sentTo: at0, landed: rel(x.page.url()), title: await x.page.title()}; const again = await visit(at('n', '/about/contact'), null, x.page); o[who].asksAgain = `${again.status} ${again.url} ${again.h1}`; } finally { await x.close(); } }
        });

        if (on('forms')) await sect('forms', async (o) => {
            await as('f', 'mgr'); let f = await openTab('f', 'masthead'); o.before = (await formInfo(f)).languages; await page.goto('about:blank'); await page.goto(at('f', '/management/settings/website')); await wait(300); await pressTab('setup'); await pressTab('languages');
            const boxes = () => page.locator('#languages input[type="checkbox"], #languages input[type="radio"]').evaluateAll((l) => l.map((e) => `${e.id.replace(/-[0-9a-f]{10,}.*$/, '')}=${e.checked}`)); o.grid = await boxes(); await snap('forms-languages'); const fr = page.locator('input[id^="select-cell-fr_CA-formLocale"]').first();
            if (!(await fr.isChecked())) { const w = page.waitForResponse((r) => /save-language-setting/.test(r.url()), {timeout: T}).catch(() => null); await fr.click(); const r = await w; o.tick = r && r.status(); await wait(1200); } o.gridAfter = await boxes(); await snap('forms-ticked');
            for (const w of isOPS ? ['masthead', 'contact', 'privacy'] : ['masthead', 'contact', 'information', 'privacy']) { f = await openTab('f', w); const i = await formInfo(f); o[w] = {languages: i.languages, boxes: i.boxes.map((b) => `${b.shown ? '' : '(hidden) '}${b.label}=${flat(b.value.replace(/<[^>]+>/g, ''), 120)} ${b.done || ''}`)}; await snap(`forms-${w}`, {info: i}); }
        });
        if (on('facts') && isOJS) await sect('facts', async (o) => { // the "Publication Facts Label plugin" on: does an article's page print "Publisher"?
            const c = `${tag(`u07k2${RUN}`)}p`; const u = (k, r, f) => ({username: `${c}${k}`, roles: [r], givenName: k === 'mgr' ? 'Mona' : 'Ada', familyName: f});
            await app.api.createContext({tag: c, context: {name: `K2 Papa ${c}`, acronym: 'KPP', country: 'CA'}, plugins: {pflplugin: {enabled: true}}, sections: [{title: 'Articles', abbrev: 'ART', wordCount: 0}], issues: [{volume: 1, number: 1, year: 2025, published: true}], users: [u('mgr', 'manager', 'Manager'), u('au', 'author', 'Author')]});
            const sub = await app.api.createSubmission({tag: `${c}P1`, context: c, submitter: `${c}au`, title: `P1 k2 ${c}`, decisions: ['skipExternalReview', 'sendToProduction'], published: true, issue: {volume: 1, number: 1, year: 2025}});
            await signIn(page, `${c}mgr`); await page.goto(app.url(`/index.php/${c}/en/management/settings/context`)); await box('masthead-publisherInstitution-control').waitFor({timeout: T}); await editors();
            await box('masthead-publisherInstitution-control').fill('PubInst K2'); await box('masthead-publisherUrl-control').fill('https://pubinst.example.org'); await box('masthead-onlineIssn-control').fill('0378-5955'); const sv = await save(formOf('masthead')); o.save = `${sv.status} ${sv.saved}`;
            for (const l of ['en', 'fr_CA']) { const failed = []; const h = (r) => { if (/pflPlugin/.test(r.url())) failed.push(`${r.status()} ${r.url().replace(/^.*pflPlugin/, '')}`); }; g.on('response', h); await g.goto(app.url(`/index.php/${c}/${l}/article/view/${sub.submissionId}`)); await wait(3000, g); g.off('response', h); const open = g.locator('publication-facts-label #pfl-button-open-facts'); if (await open.count()) { await open.click().catch(() => {}); await wait(800, g); }
                o[l] = {files: failed, ...(await g.evaluate(() => { const e = document.querySelector('publication-facts-label'); const r = e && e.getBoundingClientRect(); return {section: document.querySelectorAll('section.pflPlugin').length, element: !!e, height: r && Math.round(r.height), text: e ? (e.shadowRoot ? e.shadowRoot.textContent : e.textContent).replace(/\s+/g, ' ').slice(0, 900) : null, publisherVisible: /PubInst K2/.test(document.body.innerText) || !!(e && e.shadowRoot && /PubInst K2/.test(e.shadowRoot.textContent))}; }))}; await snap(`facts-${l}`, {}, g); }
        });
        if (on('a9') && !isOPS) await sect('a9', async (o) => { // where the default text's "Privacy Statement" link leaves the reader
            const u = at('a', '/information/readers'); await visit(u, 'a9-readers'); await g.locator('.page a, main a').filter({hasText: /^Privacy Statement$/}).first().click(); await g.waitForLoadState('load'); await wait(1500, g);
            Object.assign(o, {url: rel(g.url()), ...(await g.evaluate(() => { const h = [...document.querySelectorAll('h1,h2,h3')].find((e) => /^Privacy Statement$/.test(e.textContent.trim())); const r = h && h.getBoundingClientRect(); return {h1: document.querySelector('h1') && document.querySelector('h1').textContent.trim(), scroll: Math.round(window.scrollY), height: document.documentElement.scrollHeight, view: window.innerHeight, sectionTop: r && Math.round(r.top)}; }))}); await shot(g, 'a9-landed');
        });
        if (on('leftover')) await sect('leftover', async (o) => {
            const c = `${tag(`u07k2${RUN}`)}h`; const url = (p, l = 'en') => app.url(`/index.php/${c}/${l}${p}`); await signIn(page, 'admin'); await page.goto(site('/admin/contexts')); await wait(600);
            await page.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await wait(500); const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
            o.languages = await f.locator('input[type=checkbox], input[type=radio]').evaluateAll((l) => l.map((e) => `${e.type} ${e.name} ${e.value} ${e.checked}`));
            await box('context-name-control-en').fill(`K2 Hosted ${c}`); await box('context-acronym-control-en').fill('KHH'); await f.locator('[id^="context-urlPath-control"]').fill(c); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
            for (const v of ['en', 'fr_CA']) await f.locator(`input[name="supportedLocales"][value="${v}"]`).check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); const en = f.locator('input[name="enabled"]'); if (await en.count()) await en.check(); await snap('leftover-create'); const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await saveButton(f).click(); o.create = (await w).status(); await wait(1500);
            const open = async (side) => { await page.goto('about:blank'); await page.goto(url('/management/settings/website')); await wait(300); await pressTab('setup'); await pressTab(side); await editors(); await wait(300); };
            const look = async (k) => { const x = {}; for (const l of ['en', 'fr_CA']) { for (const p of ['/about/privacy', ...(isOPS ? [] : ['/information/readers', '/information/authors', '/information/librarians'])]) { const v = await visit(url(p, l), `leftover-${k}-${l}${p.replace(/\W+/g, '-')}`); x[`${l} ${p}`] = `${v.status} ${v.h1} | ${flat(v.main, 260)}`; } const h = await visit(url('/user/register', l), null); x[`${l} menu`] = h.about.filter((a) => /rivacy|onfidential/.test(a)); x[`${l} consent boxes on Register`] = await g.locator('input[name="privacyConsent"]').count(); } return x; };
            o.arrival = await look('arrival'); await open('privacy'); o.privacyForm = {languages: (await formInfo(formOf('privacy'))).languages, boxes: shownBoxes(await formInfo(formOf('privacy')))}; await type('privacy-privacyStatement-control-en', ''); o.savePrivacy = await save(formOf('privacy')); await snap('leftover-privacy-emptied');
            if (!isOPS) { await open('information'); for (const k of ['reader', 'author', 'librarian']) await type(`information-${k}Information-control-en`, ''); o.saveInformation = await save(formOf('information')); }
            o.emptied = await look('emptied'); await open('languages'); const fr = page.locator('input[id^="select-cell-fr_CA-formLocale"]').first(); o.formsTickedBefore = await fr.isChecked(); if (!o.formsTickedBefore) { const r = page.waitForResponse((x) => /save-language-setting/.test(x.url()), {timeout: T}).catch(() => null); await fr.click(); const a = await r; o.tick = a && a.status(); await wait(1200); }
            const show = async (which) => { const f2 = formOf(which); const id = which === 'privacy' ? 'privacy-privacyStatement-control-fr_CA' : 'information-readerInformation-control-fr_CA'; if (!(await box(id).evaluate((e) => !!e.closest('.pkpFormField').getClientRects().length))) { await f2.locator('.pkpFormLocales button').first().click(); await page.waitForTimeout(400); } return f2; };
            await open('privacy'); o.frenchBox = (await formInfo(formOf('privacy'))).boxes.map((b) => `${b.id.split('-control-')[1]}: ${b.value}`); let q = await show('privacy'); await type('privacy-privacyStatement-control-fr_CA', ''); o.saveFrench = await save(q);
            if (!isOPS) { await open('information'); o.frenchInfo = (await formInfo(formOf('information'))).boxes.map((b) => `${b.id}: ${b.value.slice(0, 80)}`); q = await show('information'); for (const k of ['reader', 'author', 'librarian']) await type(`information-${k}Information-control-fr_CA`, ''); o.saveFrenchInfo = await save(q); }
            o.bothEmptied = await look('both');
        });
    } finally {
        record('k2-side', {[`${PARTS.join('+')}`]: {bad: [...new Set(bad)], errs: [...new Set(errs)], asked}}, {merge: true});
        await main.close(); await guest.close();
    }
});
