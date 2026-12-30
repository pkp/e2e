// Helpers of k4.js beside this file (U40 on stable-3_5_0, chunk K4), cut from K1's k1.js: the slot's app lock, one scratch
// context with English and French (Canada), one recorded browser per part, the workflow panel read as data, the publish
// windows, "Edit Assignment", and the side panel "Change Submission Language For". Requiring it runs nothing.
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
    const {ParticipantsPanel, RoleOptionsForm} = require(path.join(LINE, 'shared/playwright/pages/StageParticipantsPages.js'));
    const WORD = isOPS ? 'Preprint' : 'Publication';
    const W = isOPS ? {publish: 'Post', unpublish: 'Unpost'} : {publish: isOJS ? 'Schedule For Publication' : 'Publish', unpublish: 'Unpublish'};
    const LABELS = isOPS ? {labels: {publicationGroup: 'Preprint'}} : {};
    const ROLE = isOPS ? {mgr: 'Preprint Server manager', se: 'Moderator', eb: 'Editorial Board Member', au: 'Author'}
        : {mgr: isOMP ? 'Press manager' : 'Journal manager', ed: isOMP ? 'Press editor' : 'Journal editor', pe: 'Production editor', se: isOMP ? 'Series editor' : 'Section editor', ge: 'Guest editor', ce: 'Copyeditor', le: 'Layout Editor', pr: 'Proofreader', fc: 'Funding coordinator', au: 'Author', tr: 'Translator'};
    const toProd = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    const toCopy = isOPS ? {} : {decisions: ['skipExternalReview']};
    const PROD = 'workflow_5';
    const issue1 = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {};

    /** A scratch context: people is {key: [roles]}; {t, u(key), name(key), sub()}. */
    async function context(letter, people, extra = {}) {
        const t = tag(`u40vk4${letter}`); const {context: c = {}, users = [], ...rest} = extra;
        const cap = (k) => k[0].toUpperCase() + k.slice(1);
        const r = await app.api.createContext({tag: t, context: {primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA'], name: `K4 ${letter} ${t}`, acronym: 'KON', contactName: 'Connie Contact', contactEmail: `${t}c@mail.test`, ...c},
            users: [...Object.entries(people).map(([k, roles]) => ({username: `${t}${k}`, roles, givenName: cap(k), familyName: 'Kone'})), ...users],
            metadata: {coverage: 'enable', keywords: 'enable'},
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]} : {}), ...rest});
        const C = {t, id: r.contextId, u: (k) => (k === 'admin' ? 'admin' : `${t}${k}`), name: (k) => `${cap(k)} Kone`};
        C.p = (k, role, o = {}) => ({username: C.u(k), role, ...o});
        C.sub = async (key, spec = {}) => { const {by = 'au', ...x} = spec; const s = await app.api.createSubmission({tag: `${t}${key.toLowerCase()}`, context: t, submitter: C.u(by), title: `K4 ${key} ${t}`, ...x}); return {id: s.submissionId, pub: s.publicationId, key, title: `K4 ${key} ${t}`}; };
        return C;
    }

    // ------------------------------------------------------------------- the side panel "Change Submission Language For"
    const ED = (f) => `changeSubmissionLanguageMetadata-${f}-control`;
    const FR = 'French (Canada)';
    /** The panel as data: subtitle, radios, boxes (label, description, error, what the editor holds), buttons, error lines. */
    const panelRead = (page) => page.evaluate(() => {
        const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
        const t = (e) => (e ? (e.innerText || '').trim().replace(/\s+/g, ' ') : null);
        const d = [...document.querySelectorAll('[role="dialog"]')].filter(vis).find((x) => /Change Submission Language/i.test((document.getElementById(x.getAttribute('aria-labelledby')) || {}).textContent || ''));
        if (!d) return {open: false};
        const eds = (window.tinymce ? window.tinymce.get() : []).filter((e) => d.contains(e.getElement()));
        const sub = document.getElementById(d.getAttribute('aria-describedby'));
        return {open: true, head: t(d).slice(0, 160), subtitle: sub ? sub.textContent.replace(/\s+/g, ' ').trim() : null,
            radios: [...d.querySelectorAll('input[type="radio"]')].map((r) => `${r.checked ? '(o)' : '( )'} ${t(r.closest('label')) || r.value}`),
            bold: [...d.querySelectorAll('strong, b')].filter(vis).map(t).filter((x) => /Before changing/.test(x)),
            fields: [...d.querySelectorAll('.pkpFormField')].filter(vis).map((f) => { const e = eds.find((x) => f.contains(x.getElement())); const l = f.querySelector('.pkpFormFieldLabel, legend'); return {label: t(l), required: !!f.querySelector('.pkpFormFieldLabel__required'), description: t(f.querySelector('.pkpFormField__description')), error: t(f.querySelector('.pkpFieldError')), counter: t(f.querySelector('.pkpFormField--richTextarea__wordLimit')), box: e ? (e.initialized ? e.getContent() : 'NOT READY') : undefined}; }),
            tools: [...d.querySelectorAll('.tox-tbtn, .tox-mbtn, .tox-tinymce-inline button')].filter(vis).map((b) => b.getAttribute('aria-label') || b.innerText),
            footer: [...d.querySelectorAll('.pkpFormPage__footer')].filter(vis).map(t), buttons: [...d.querySelectorAll('button')].filter(vis).map((b) => (t(b) || b.getAttribute('aria-label') || '') + (b.disabled ? ' (greyed)' : '')).filter(Boolean),
            errorLines: [...d.querySelectorAll('.pkpFormErrors li button')].map((b) => b.textContent.replace(/\s+/g, ' ').trim()), text: t(d).slice(0, 1600)};
    });
    /** Which languages the open "Title & Abstract" form shows, and what its visible boxes hold. */
    const formRead = (page) => page.evaluate(() => {
        const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'); const t = (e) => (e ? (e.innerText || '').trim().replace(/\s+/g, ' ') : null);
        const eds = (window.tinymce ? window.tinymce.get() : []).filter((e) => e.id.startsWith('titleAbstract-') && e.initialized);
        return {bar: [...document.querySelectorAll('.pkpFormLocales')].filter(vis).flatMap((b) => [...b.children].map((c) => `${t(c)}${/isActive/.test(c.className) ? '*' : ''}`)),
            shown: Object.fromEntries(eds.filter((e) => vis(document.getElementById(`${e.id}_ifr`))).map((e) => [e.id.replace('titleAbstract-', ''), e.getContent()])),
            all: Object.fromEntries(eds.map((e) => [e.id.replace('titleAbstract-', ''), e.getContent()])),
            languages: [...document.querySelectorAll('.multilingualProgress, [id*="multilingualProgress"]')].filter(vis).map(t)};
    });
    const lang = (page) => {
        const g = {}; const win = () => page.getByRole('dialog', {name: /Change Submission Language/i}); g.win = win; g.read = () => panelRead(page); g.form = () => formRead(page);
        const cdpQuiet = async () => { await idle(page).catch(() => {}); await sleep(900); };
        g.press = async () => { await page.locator('[data-cy="workflow-controls-left"]').getByRole('button', {name: 'Change', exact: true}).click(); await win().getByRole('radio').first().waitFor({state: 'visible', timeout: 120_000}); };
        g.subtitled = () => page.waitForFunction(() => { const d = [...document.querySelectorAll('[role="dialog"]')].find((x) => /Change Submission Language/i.test((document.getElementById(x.getAttribute('aria-labelledby')) || {}).textContent || '')); const s = d && document.getElementById(d.getAttribute('aria-describedby')); return !!(s && s.textContent.trim()); }, null, {timeout: 120_000}).then(() => true).catch(() => false);
        g.open = async () => { await g.press(); const ok = await g.subtitled(); await cdpQuiet(); return {...(await g.read()), settled: ok}; };
        g.ready = async () => page.waitForFunction(() => { const d = [...document.querySelectorAll('[role="dialog"]')].find((x) => /Change Submission Language/i.test((document.getElementById(x.getAttribute('aria-labelledby')) || {}).textContent || '')); const e = d ? (window.tinymce ? window.tinymce.get() : []).filter((x) => d.contains(x.getElement())) : []; return e.length > 0 && e.every((x) => x.initialized); }, null, {timeout: 120_000}).then(() => true).catch(() => false);
        g.pick = async (name = FR, {ready = true} = {}) => { await win().getByRole('radio', {name, exact: true}).check(); if (ready) { await sleep(400); if (await win().locator('iframe').count()) await g.ready(); await cdpQuiet(); } return g.read(); };
        g.body = (f) => page.frameLocator(`[id="${ED(f)}_ifr"]`).locator('body');
        g.type = async (f, text, {clear = true} = {}) => { if (!(await page.locator(`[id="${ED(f)}_ifr"]`).count())) return 'no box'; await g.body(f).click(); if (clear) { await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Delete'); } if (text) await page.keyboard.type(text); await sleep(350); return page.evaluate((i) => window.tinymce.get(i).getContent(), ED(f)); };
        /** "Confirm" alone pressed: what was sent, the answer, the notices, the panel or the page after it. */
        g.confirm = async () => {
            const sent = []; const on = (r) => { if (r.method() !== 'GET' && /\/api\//.test(r.url()) && !/_test/.test(r.url())) sent.push(r); }; page.on('request', on);
            const load = page.waitForEvent('load', {timeout: 40_000}).then(() => true).catch(() => false); const o = {};
            await win().getByRole('button', {name: 'Confirm', exact: true}).click(); for (let i = 0; i < 12 && !sent.length; i++) await sleep(200);
            if (sent.length) { const r = await sent[0].response(); o.request = {method: sent[0].headers()['x-http-method-override'] || sent[0].method(), path: rel(sent[0].url()).replace(/^.*\/api\/v1/, ''), sent: flat(decodeURIComponent((sent[0].postData() || '').replace(/\+/g, ' ')), 500), status: r && r.status()}; if (r && r.status() >= 400) o.request.body = flat(await r.text().catch(() => null), 400); } else o.request = null;
            page.off('request', on);
            if (o.request && o.request.status < 400) { o.reloaded = await load; await sleep(600); return o; }
            for (let i = 0; i < 6 && !(o.notices || []).length; i++) { await sleep(250); o.notices = (await page.locator('.app__notifications .pkpNotification').allInnerTexts()).map((x) => flat(x)); }
            await sleep(500); const p = await g.read(); o.panel = {open: p.open, radios: p.radios, fields: p.fields, footer: p.footer, errorLines: p.errorLines}; return o;
        };
        g.leave = async (by = 'Cancel') => { if (by === 'Escape') await page.keyboard.press('Escape'); else await win().getByRole('button', {name: by, exact: true}).first().click(); await sleep(1100); return !(await g.read()).open; };
        return g;
    };
    function more(k) {
        const {page} = k; k.lang = lang(page);
        /** After a page load: the panel as it lands, the language line, the form. */
        k.landed = async (label) => { await k.settle(); await k.okAll(); await sleep(700); const r = (await k.snap(label)).i; return {heading: r.heading, left: r.left, change: r.change, form: await formRead(page)}; };
        /** One change from "Title & Abstract" as it stands open: the panel, the other language, the boxes filled in, "Confirm". */
        k.change = async (label, {to = FR, title = `Titre ${label}`, abstract = `Résumé ${label}`} = {}) => {
            const o = {}; const p = await k.lang.open(); o.radios = p.radios; o.subtitle = p.subtitle; const q = await k.lang.pick(to); o.boxes = q.fields.filter((f) => f.box !== undefined).map((f) => `${f.label}: ${f.box}`);
            if (title) o.title = await k.lang.type('title', title); if (abstract && !isOMP) o.abstract = await k.lang.type('abstract', abstract); await k.snap(`${label}-filled`);
            o.confirm = await k.lang.confirm(); if (o.confirm.reloaded) o.after = await k.landed(`${label}-after`); else { await k.snap(`${label}-refused`); o.left = await k.lang.leave(); } return o;
        };
        /** What stands stored: evidence beside the screen. */
        k.stored = (s) => ({submission: sql(app, `select locale, status from submissions where submission_id = ${s.id}`), text: sql(app, `select p.publication_id, p.status, ps.setting_name, ps.locale, ps.setting_value from publication_settings ps join publications p using (publication_id) where p.submission_id = ${s.id} and ps.setting_name in ('title', 'abstract') order by 1, 3, 4`).split('\n')});
        /** Every page of the panel's menu opened in turn: the language line, "Change", the banner, "Save". */
        k.tour = async (C, s, label, {view = 'editorial', version = null, snaps = true} = {}) => {
            await k.open(C, s, {view}); await k.okAll(); const l = (await k.snap(`${label}-landing`)).i; const o = {header: l.header, landing: l.heading, pages: {}}; if (!l.panel) return {...o, none: l.body};
            const names = await k.panel().locator('nav a').evaluateAll((as) => { let g = ''; return as.map((a, i) => { const x = (a.textContent || '').trim().replace(/\s+/g, ' '); const nested = /!px-(7|9|10|12)\b/.test(a.className); if (!nested) g = x; return {i, g, x, nested}; }).filter((n) => n.nested); });
            let chosen = false;
            for (const n of names) {
                const a = k.panel().locator('nav a').nth(n.i); if (!(await a.isVisible())) { o.pages[`${n.g} › ${n.x}`] = 'folded'; continue; } await a.click({timeout: 10_000}); await k.wait(500); await k.okAll();
                if (version && !chosen && n.g === WORD) { await k.choose(version); chosen = true; }
                const r = snaps ? (await k.snap(`${label}-${slug(n.g)}-${slug(n.x)}`)).i : await wfRead(page); o.pages[`${n.g} › ${n.x}`] = {heading: r.heading, lang: r.lang, change: r.change, save: r.save, banner: r.banner, ...(n.g === WORD ? {left: r.left} : {})};
            }
            return o;
        };
        k.log1 = (C, s) => k.as(C, 'mgr').then(() => k.history(C, s, 'history'));
        /** "Unpublish" / "Unpost" / "Unschedule" pressed and confirmed. */
        k.takeBack = async (label) => { const b = k.region('controls-right').getByRole('button', {name: /^(Unpublish|Unpost|Unschedule)$/}); await b.waitFor({timeout: 15_000}); const name = flat(await b.innerText()); await b.click(); await k.wait(900); const w = flat(await k.top().innerText(), 300); await k.top().getByRole('button', {name, exact: true}).last().click(); await k.wait(2200); const r = (await k.snap(label)).i; return {pressed: name, window: w, left: r.left, right: r.right, banner: r.banner, change: r.change}; };
        /** The other language's title (and abstract) typed on "Title & Abstract" and saved. */
        k.french = async (title, abstract) => {
            await k.press('Title & Abstract'); await k.ready(); await k.region('primary-items').locator('.pkpFormLocales').getByRole('button', {name: FR, exact: true}).click(); await sleep(1500);
            const box = async (f, text) => { const id = `titleAbstract-${f}-control-fr_CA`; await page.waitForFunction((i) => { const e = window.tinymce.get(i); return e && e.initialized; }, id, {timeout: T}); await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click(); await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Delete'); await page.keyboard.type(text); await sleep(300); };
            await box('title', title); if (abstract) await box('abstract', abstract); return k.save();
        };
    }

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
        k.addr = (C, s, {view = 'editorial', key = null} = {}) => app.url(`/index.php/${C.t}/en/dashboard/${view}?workflowSubmissionId=${s.id}${key ? `&workflowMenuKey=${key}` : ''}`);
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
        /** "Title & Abstract", "Metadata" and "Permissions & Disclosure" as one person finds them: "Save" on each, a text typed and saved where it can be, what a reload shows. */
        k.drive = async (C, s, label, {view = 'editorial', key = null, version = null, write = true} = {}) => {
            const m = k.mark(); const o = {}; await k.open(C, s, {view, key}); const l = (await k.snap(label)).i; o.landing = l.heading; o.header = l.header; o.menu = l.menu; if ((l.others || []).length) { o.over = l.others; await k.okAll(); } if (l.noAccess) o.noAccess = true; if (!l.panel) { o.none = l.body; return {...o, ...k.since(m)}; }
            if (!(await k.press('Title & Abstract'))) { o.ta = 'no entry'; o.text = l.primary; return {...o, ...k.since(m)}; }
            await k.okAll(); if (version) o.version = await k.choose(version); await k.ready(); let r = (await k.snap(`${label}-ta`)).i; o.ta = {heading: r.heading, save: r.save, banner: r.banner, left: r.left};
            const x = ` ${slug(label).slice(-6)}${Math.random().toString(36).slice(2, 5)}`; if (write) { o.ta.typed = await k.type(x); o.ta.saved = await k.save(); o.ta.same = (await k.title() || '').includes(x.trim()); }
            if (await k.press('Metadata')) { await k.coverage(); r = (await k.snap(`${label}-md`)).i; o.md = {heading: r.heading, save: r.save, banner: r.banner}; if (!(await cov().count())) o.md.coverage = 'not on the page'; else if (write) { await cov().fill(x.trim()); o.md.saved = await k.save(); } } else o.md = 'no entry';
            if (await k.press('Permissions & Disclosure')) { await sleep(500); r = (await k.snap(`${label}-pd`)).i; o.pd = {heading: r.heading, save: r.save}; } else o.pd = 'no entry';
            if (write) { await page.reload(); await k.settle(); await k.okAll(); await k.press('Metadata'); if (version) await k.choose(version); if (o.md.heading) o.md.reloaded = (await k.coverage()) === x.trim(); await k.press('Title & Abstract'); if (version) await k.choose(version); o.ta.reloaded = (await k.title() || '').includes(x.trim()); }
            return {...o, ...k.since(m)};
        };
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
        k.people = (C) => new ParticipantsPanel(page, C.t, LABELS);
        /** The "Permissions" box of a person's "Edit Assignment", read, and set when `want` is a boolean. */
        k.box = async (C, s, person, want, key = PROD, role = null) => {
            await page.goto('about:blank'); const p = k.people(C); await p.goto(s.id, {menuKey: key}); const w = await p.openEdit(C.name(person), role); const b = w.metadataBox();
            const o = {box: (await b.count()) ? `${(await b.isChecked()) ? 'ticked' : 'unticked'}${(await b.isDisabled()) ? ' (greyed)' : ''}` : 'absent'}; await k.snap(`box-${person}-${s.key}`);
            if (typeof want === 'boolean' && (await b.isChecked()) !== want) { await b.click(); await w.ok(); o.set = want; } else await w.cancel(); return o;
        };
        /** "History" of the Activity Log as [user | event], newest first. */
        k.history = async (C, s, label) => {
            await k.open(C, s, {key: PROD}); await k.okAll(); await k.region('primary-items').first().waitFor().catch(() => {}); await k.panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name: 'Activity Log', exact: true}).click();
            const win = page.locator('[role="dialog"]').filter({has: page.locator('.pkp_controllers_informationCenter')}).last(); await win.locator('tr.gridRow').first().waitFor({timeout: 60_000}); await k.wait(400);
            const rows = await win.locator('tr.gridRow').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll(':scope > td')].map((td) => { const c = td.cloneNode(true); c.querySelectorAll('script, a.show_extras, a.hide_extras').forEach((e) => e.remove()); return (c.textContent || '').replace(/\s+/g, ' ').trim(); }).slice(1).join(' | '))); await k.snap(label, rows); return rows;
        };
        more(k);
        try { await fn(k); } catch (e) { console.log(`[${app.name} ${name} FAILED]`, flat(e.stack || e, 500)); F.failed.part = String(e.stack || e).slice(0, 1200); } finally { F.asked = asked; F.endedAt = new Date().toISOString(); record(file, F); await close(); await give(); }
    }
    return {isOJS, isOMP, isOPS, RUN, WORD, W, ROLE, toProd, toCopy, PROD, issue1, context, part, lang, FR};
}

module.exports = {forEachApp, harness, wfRead, sleep, flat, esc, slug, rel, T, LINE, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, outFile};
