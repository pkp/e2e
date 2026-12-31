// U56 on stable-3_5_0, claim check, chunk K2: the "Manage Emails" page, on all three apps.
// Spec: lines/stable-3_5_0/docs/specs/U56-emails-management.md: Purpose, Actors (10-55), the page's fields (81-91), Rules 6-8
// (205-276), 19 (408-417), 21 (457-468), the References; register A2, A3, A7, A8, OPS2, the retired A11; notes a, f, g, h, i, t, v,
// td1 (the page), td4, td5 (the page), td12, td16.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U56-stable-3_5_0 PROBE_AGENT=ccK2 \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U56-stable-3_5_0/K2/k2.js      (then PROBE_RUN=s2)
//
// No bin/app-lock.sh in front: the script seeds its contexts on the fleet and copies it under the app's shared lock (which it
// takes itself), then gives the lock up and drives the copy. No other script or file is needed; the page objects it requires
// are the version's own (HostedJournalsPages.js, WorkflowPage.js is not used).
// PART=a,b narrows (every part seeds what it needs):
//   page     the way in, headings, the list with every name and description, the links to the page on every Settings page
//   cut      the descriptions a row cuts short, by window width; a cut one hovered; whether the email's own window shows it whole
//   search   typed key by key and sampled, Enter, emptied by key, "×", Escape, pasted, odd phrases, td16's names
//   filters  every button alone (pressed, pressed again, its "×"), pairs in one block and across, with a search; forgotten on reload,
//            on leaving and on Back; kept while an email's window is opened and closed
//   levels   every manager-level role and admin: the same page, an edit, an added template, "Reset", "Remove", "Reset All"
//   roster   the seeded accounts, a role without "Permit changes to Settings", admin with no role, signed out: both addresses
//   bare     (OJS) admin with no role in the journal: an edit, "Reset All"
//   offs     every sending choice of the "Emails" tab at its off end: the rows left; back on
//   french   French under "UI": the page, its order, its codes, its search, "Reset All", the same list in English; a journal without
//   reset    Rule 19, td12: every template of every email read before and after; every way out of the confirmation; two rounds, so
//            that each further discussion template is once edited and once removed; another context's edits
//   created  a journal made with "Create Journal": the list, "Reset All"
//   pay      (OJS OMP) "Manual Fee Payment" set up, a payment reported by a reader, the email, the list
//   accepted (OPS) "Submission Accepted": its window, its filters, what the workflow of four preprints offers
//   stale    a row whose email was switched off in another tab; a session ended in another tab: "Edit", "Reset All"
// Facts: facts-<part>-<run>-<app>.json ("FAILED" in a fact = the step stopped); snapshots <part>-<label>-<run>-<app>.json/.png.
const path = require('path');
const {spawn} = require('child_process');
const {forEachApp, launch, signIn, signOut, switchLanguage, rawKeys, screen, shot, record, loc, note, idle, tag, sql, cli, ownServer} = require('../../../probe');

const ROOT = path.resolve(process.cwd());
const LINE = path.join(ROOT, 'lines/stable-3_5_0');
const ALL = ['page', 'cut', 'search', 'filters', 'levels', 'roster', 'bare', 'offs', 'french', 'reset', 'created', 'pay', 'accepted', 'stale'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 3000) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const sorted = (x) => (Array.isArray(x) ? x.map(sorted) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sorted(x[k])])) : x);
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b)); // the languages of one text come in no fixed order
/** the leaves two values differ in, both sides cut short */
const leaves = (x, p = '', o = {}) => { if (x && typeof x === 'object') for (const k of Object.keys(x)) leaves(x[k], `${p}/${k}`, o); else o[p] = x; return o; };
const diff = (a, b) => { const x = leaves(a), y = leaves(b), o = {}; for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) if (x[k] !== y[k]) o[k] = [flat(x[k], 160), flat(y[k], 160)]; return o; };

const takeLock = (app) => new Promise((resolve, reject) => {
    const h = spawn('bin/app-lock.sh', ['shared', app.name, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) resolve(() => h.stdin.end()); });
});
const settle = async (page, ms = 300) => { await Promise.race([idle(page).catch(() => {}), sleep(8000)]); await sleep(ms); };
const wf = (ctx, l = 'en') => `/index.php/${ctx}/${l}/management/settings/workflow`;
const mg = (ctx, l = 'en') => `/index.php/${ctx}/${l}/management/settings/manageEmails`;

// --------------------------------------------------------------------------------------------- the page
const LP = '.manageEmails__listPanel';
const box = (page) => page.locator(`${LP} input[type="search"]`);
const shown = async (page) => { await page.locator(`${LP} .listPanel__item`).first().waitFor({timeout: T}); await settle(page, 200); };
async function openManage(page, app, ctx, l) { await page.goto(app.url(mg(ctx, l))); await settle(page); await shown(page); }
/** the whole page as data: headings, the header's controls, the rows, the filters */
const readPage = (page) => page.evaluate((lpSel) => {
    const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null), lp = document.querySelector(lpSel), m = document.querySelector('main');
    const items = [...lp.querySelectorAll('.listPanel__item')], filters = [];
    const walk = (el) => { for (const c of el.children) { if (/^H[1-4]$/.test(c.tagName)) filters.push(`# ${t(c)}`); else if (c.classList.contains('pkpFilter')) { const l = c.querySelector('.pkpFilter__label'), x = c.querySelector('.pkpFilter__remove'); filters.push(`${l.classList.contains('-isActive') ? '*' : ''}${t(l)}${x ? ` [${t(x)}]` : ''}`); } else walk(c); } };
    walk(lp.querySelector('.listPanel__sidebar') || lp);
    const s = lp.querySelector('input[type="search"]');
    return {
        lang: document.documentElement.lang, title: document.title, headings: [...m.querySelectorAll('h1,h2,h3')].map((h) => `${h.tagName} ${t(h)}`),
        search: s && {placeholder: s.placeholder, value: s.value, label: t(s.closest('label'))}, header: [...lp.querySelectorAll('.pkpHeader')][0] ? [...[...lp.querySelectorAll('.pkpHeader')][0].querySelectorAll('button')].map((b) => ({text: t(b), color: getComputedStyle(b).color})) : null,
        rows: items.map((i) => { const b = [...i.querySelectorAll('button')]; return {name: t(i.querySelector('.listPanel__itemTitle')), desc: t(i.querySelector('.listPanel__itemSubtitle')), weight: getComputedStyle(i.querySelector('.listPanel__itemTitle')).fontWeight, buttons: b.length, button: t(b[0].querySelector('[aria-hidden]')), reader: t(b[0].querySelector('.-screenReader'))}; }),
        filters, empty: items.length ? null : /No items found\./.test(lp.innerText) ? 'No items found.' : t(lp).slice(-120),
    };
}, LP);
const names = async (page) => (await readPage(page)).rows.map((r) => r.name);
const offer = (r) => { const {lang, title, ...x} = r; return JSON.stringify(x); };
const marked = (r) => r.filters.filter((x) => x.startsWith('*'));
async function type(page, text) { await box(page).click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.press('Delete'); if (text) await page.keyboard.type(text, {delay: 15}); await sleep(500); }
const filter = (page, i) => page.locator(`${LP} .pkpFilter`).nth(i);
const press = async (page, i) => { await filter(page, i).locator('.pkpFilter__label').click(); await sleep(250); };
const unmark = async (page, i) => { await filter(page, i).locator('.pkpFilter__remove').click(); await sleep(250); };
/** the filter buttons with the block each stands in */
const filterList = (r) => { let block = 'groups'; const o = []; for (const f of r.filters) { if (f.startsWith('# ')) { block = f === r.filters[0] ? 'groups' : f.slice(2); continue; } o.push({block, name: f.replace(/^\*/, '').replace(/ \[.*$/, ''), i: o.length}); } return o; };

// --------------------------------------------------------------------------------------------- the windows
const win = (page) => page.locator('[role="dialog"]:visible').last();
const wins = async (page) => page.locator('[role="dialog"]:visible').evaluateAll((d) => d.map((x) => ((x.querySelector('h1,h2') || {}).innerText || '').trim()));
async function closeWin(page) { await win(page).getByRole('button', {name: /^(Close|Fermer)$/}).first().click(); await sleep(900); }
const closeAll = async (page) => { for (let i = 0; i < 4 && await page.locator('[role="dialog"]:visible').count(); i++) await closeWin(page); };
async function pressEdit(page, i) {
    const got = page.waitForResponse((r) => /api\/v1\/(mailables|emailTemplates)\//.test(r.url()) && r.request().method() === 'GET', {timeout: 20_000});
    await page.locator(`${LP} .listPanel__item`).nth(i).getByRole('button').first().click();
    const r = await got, data = await r.json().catch(() => null), multi = /\/mailables\//.test(r.url());
    return {multi, status: r.status(), path: r.url().replace(/^.*\/api\/v1\//, '').replace(/\?.*/, ''), data};
}
async function openRow(page, i) {
    const o = await pressEdit(page, i);
    await win(page).waitFor({timeout: T}); await settle(page, 150);
    return {multi: o.multi, status: o.status, templates: (o.multi ? (o.data && o.data.emailTemplates) || [] : [o.data].filter(Boolean)).map(({key, name, subject, body, alternateTo}) => ({key, name, subject, body, alternateTo}))};
}
async function openEmail(page, app, ctx, name, l) {
    await openManage(page, app, ctx, l);
    const i = (await names(page)).indexOf(name);
    return i < 0 ? {absent: true, templates: []} : openRow(page, i);
}
const windowRows = (page) => win(page).locator('.listPanel__item').evaluateAll((els) => els.map((e) => ({name: (e.querySelector('.listPanel__itemSubtitle') || e).innerText.replace(/\s+/g, ' ').trim(), badge: ((e.querySelector('.pkpBadge') || {}).innerText || '').trim() || null, buttons: [...e.querySelectorAll('button')].map((b) => b.innerText.replace(/\s+/g, ' ').trim())})));
const inRow = (page, i, label) => win(page).locator('.listPanel__item').nth(i).getByRole('button', {name: new RegExp(`^${label}`)}).first();
async function typeIn(page, id, text) {
    await page.waitForFunction((i) => window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized, id, {timeout: T});
    const body = page.frameLocator(`#${id}_ifr`).locator('body');
    await body.click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.press('Delete');
    await body.pressSequentially(text, {delay: 5}); await sleep(300);
}
/** the "Edit Template" window on top: set what is given, "Save", wait until it has gone */
async function template(page, {name, subject, body, locale = 'en'}) {
    const d = page.getByRole('dialog', {name: 'Edit Template'}).last(); await d.waitFor({timeout: T});
    if (locale !== 'en') { await d.getByRole('button', {name: /^French/}).first().click(); await sleep(500); }
    const id = `editEmailTemplate-body-control-${locale}`;
    await page.waitForFunction((i) => window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized, id, {timeout: T});
    if (name != null) await d.locator(`input[name="name-${locale}"]`).fill(name);
    if (subject != null) await d.locator(`input[name="subject-${locale}"]`).fill(subject);
    if (body != null) await typeIn(page, id, body);
    const got = page.waitForResponse((r) => /api\/v1\/emailTemplates/.test(r.url()) && r.request().method() !== 'GET', {timeout: 20_000}).catch(() => null);
    await d.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await got; await sleep(2000); await settle(page);
    return {status: r && r.status(), windows: await wins(page)};
}
/** a confirmation on top: what it says, then the button named */
async function answer(page, label) {
    await sleep(400); const d = win(page), o = {text: (await d.innerText()).split('\n').map((x) => x.trim()).filter(Boolean), colors: await d.locator('button:visible').evaluateAll((b) => b.map((x) => `${x.innerText.trim()} ${getComputedStyle(x).color}`))};
    await d.getByRole('button', {name: label, exact: true}).click(); await sleep(1500); await settle(page);
    return o;
}
const resetAll = (page) => page.locator(LP).getByRole('button', {name: 'Reset All', exact: true});
async function confirmResetAll(page) {
    await resetAll(page).click(); await win(page).waitFor({timeout: T}); await sleep(400);
    const o = {title: (await wins(page)).pop(), text: (await win(page).innerText()).split('\n').map((x) => x.trim()).filter(Boolean)};
    const got = page.waitForResponse((r) => /emailTemplates\/restoreDefaults/.test(r.url()), {timeout: T}), nav = page.waitForEvent('load', {timeout: T}).then(() => true).catch(() => false);
    await win(page).getByRole('button', {name: 'Reset All', exact: true}).click();
    const r = await got; o.request = `${r.request().headers()['x-http-method-override'] || r.request().method()} ${r.status()}`; o.reloaded = await nav;
    await settle(page); await shown(page); o.windows = await wins(page);
    return o;
}
// ---- the "Emails" tab
const panel = (page) => page.locator('#emails');
async function openTab(page, app, ctx, l) { await page.goto(app.url(wf(ctx, l))); await settle(page); await page.locator('#emails-button').click(); await panel(page).locator('input[name="submissionAcknowledgement"]').first().waitFor({timeout: T}); await settle(page, 600); }
const radios = (page) => panel(page).locator('input[type=radio]:checked').evaluateAll((e) => e.filter((x) => x.getClientRects().length).map((x) => `${x.name}=${x.value}`));
const signature = (page) => page.evaluate(() => { const e = window.tinymce && window.tinymce.get('emailSetup-emailSignature-control'); return e ? e.getContent() : null; });
async function saveTab(page) {
    const got = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 20_000});
    await panel(page).getByRole('button', {name: 'Save', exact: true}).click(); const r = await got;
    const saved = await panel(page).locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 5000}).then(() => true).catch(() => false);
    await settle(page); return {status: r.status(), saved};
}
/** every choice at its off end (last radio of the group), or back at its first */
const OFF = ['submissionAcknowledgement', 'notifyAllAuthors', 'editorialStatsEmail', 'postedAcknowledgement'];
async function choose(page, off, only = OFF) { for (const n of only) { const r = panel(page).locator(`input[name="${n}"]`); if (await r.count()) await (off ? r.last() : r.first()).check(); } await sleep(200); }

// ---------------------------------------------------------------------------------------------
forEachApp(async (fleet) => {
    const isOPS = fleet.name === 'ops', isOJS = fleet.name === 'ojs', isOMP = fleet.name === 'omp';
    const MULTI = isOPS ? 'Submission Declined' : 'Review Request', ONE = isOPS ? 'Submission Acknowledgement (Pending Moderation)' : 'Submission Confirmation';
    const shared = path.join(LINE, 'shared/playwright/pages');
    const C = {}, need = (...p) => p.some((x) => PARTS.includes(x));
    const person = (t, u, roles, g, f) => ({username: `${t}${u}`, roles, givenName: g, familyName: f, email: `${t}${u}@mail.test`});
    const release = await takeLock(fleet);
    let own;
    try {
        const ctx = async (k, body = {}, users = () => []) => {
            const t = tag(`u56vk2${k}`);
            const r = await fleet.api.createContext({tag: t, ...(isOPS ? {sections: [{abbrev: 'PRE', title: {en: 'Preprints'}, wordCount: 0}]} : {}), ...body, context: {contactName: 'Cora Contact', contactEmail: `${t}ct@mail.test`, ...(body.context || {})}, users: [person(t, 'mg', ['manager'], 'Mira', 'Manager'), ...users(t)]});
            C[k] = {path: t, id: r.contextId, D: {}};
        };
        const FR = {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}};
        if (need('levels', 'roster')) await ctx('l', {customRoles: [{key: 'cmgr', level: 'manager', name: 'Custom manager', abbrev: 'CMG'}]}, (t) => [person(t, 'cm', ['cmgr'], 'Carl', 'Custom'), ...(isOPS ? [] : [person(t, 'ed', ['editor'], 'Edda', 'Editor'), person(t, 'pe', ['productionEditor'], 'Pete', 'Production')])]);
        if (need('roster')) { await ctx('n'); await ctx('d'); if (!isOPS) await ctx('u', {roles: {editor: {permitSettings: false}}}, (t) => [person(t, 'ed', ['editor'], 'Edda', 'Editor')]); }
        if (need('bare') && isOJS) await ctx('e');
        if (need('offs')) await ctx('o');
        if (need('french')) { await ctx('f', FR); await ctx('g'); }
        if (need('reset')) { await ctx('r', FR); await ctx('q'); }
        if (need('stale')) await ctx('s');
        if (need('pay') && !isOPS) {
            const payments = {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Send a cheque to K2.'};
            await ctx('y', {payments, ...(isOJS ? {publishingMode: 'subscription', subscriptionTypes: [{name: 'K2 Online', cost: 40, currency: 'USD', duration: 12}]} : {})}, (t) => [person(t, 'rd', ['reader'], 'Rene', 'Reader'), person(t, 'au', ['author'], 'Abel', 'Author')]);
            if (isOMP) { const c = C.y, r = await fleet.api.createSubmission({tag: `${c.path}b`, context: c.path, submitter: `${c.path}au`, title: `K2 book ${c.path}`, submitted: true, published: true, publicationFormats: [{name: 'PDF', file: 'article.pdf', price: '25'}]}); c.D.book = r.submissionId; }
        }
        if (need('accepted') && isOPS) {
            await ctx('a', {}, (t) => [person(t, 'se', ['sectionEditor'], 'Sami', 'Moderator'), person(t, 'au', ['author'], 'Abel', 'Author')]);
            const c = C.a; for (const [d, more] of [['new', {submitted: true}], ['declined', {submitted: true, decisions: ['decline']}], ['posted', {submitted: true, published: true}], ['draft', {submitted: false}]]) c.D[d] = (await fleet.api.createSubmission({tag: `${c.path}${d}`, context: c.path, submitter: `${c.path}au`, title: `K2 ${d} ${c.path}`, ...(d === 'draft' ? {} : {participants: [{username: `${c.path}se`, role: 'sectionEditor'}]}), ...more})).submissionId;
        }
        own = await ownServer(fleet);
    } finally { release(); }
    sql(own.app, 'delete from jobs'); // the fleet's own queued jobs, copied: they are the fleet's to run
    record('state', {contexts: C});

    const A = own.app, PK = A.contextPath;
    const part = async (name, fn) => {
        if (!PARTS.includes(name)) return;
        const F = {}, browsers = [], asked = [], errs = [];
        const user = async (who, ctx) => {
            const l = await launch(A); browsers.push(l);
            l.page.on('dialog', async (d) => { asked.push({type: d.type(), message: d.message()}); await d.accept().catch(() => {}); });
            l.page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 200)));
            l.page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
            if (who) { for (let i = 0; ; i++) { try { await signIn(l.page, who, ctx ? {contextPath: ctx} : {}); break; } catch (e) { if (i === 2) throw e; await sleep(3000); } } await settle(l.page, 100); }
            return l.page;
        };
        const done = async (page) => { const i = browsers.findIndex((b) => b.page === page); await browsers.splice(i, 1)[0].close(); };
        const snap = async (page, n) => { const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})); record(`${name}-${n}`, s); await shot(page, `${name}-${n}`).catch(() => {}); return s; };
        const step = async (n, f) => { const e0 = errs.length, a0 = asked.length; let r; try { r = await f(); } catch (e) { r = {FAILED: String(e.message).slice(0, 700)}; console.log(`[k2] ${A.name} ${name} ${n} FAILED ${String(e.message).split('\n')[0].slice(0, 200)}`); } if (r !== undefined) F[n] = r; if (errs.length > e0) (F.errors = F.errors || {})[n] = errs.slice(e0); if (asked.length > a0) (F.asked = F.asked || {})[n] = asked.slice(a0); record(`facts-${name}`, F); return r; };
        const t0 = Date.now();
        try { await fn({F, user, done, snap, step}); } catch (e) { F.FAILED = String(e.stack).slice(0, 900); console.log(`[k2] ${A.name} ${name} FAILED ${e.message}`); record(`facts-${name}`, F); } finally { for (const b of browsers) await b.close().catch(() => {}); }
        console.log(`[k2] ${A.name} ${name} ${Math.round((Date.now() - t0) / 1000)} s`);
    };

    // ------------------------------------------------------------------------------------- the lanes, side by side
    const lanes = [
        [
            () => part('page', async ({user, snap, step}) => {
                const page = await user('manager.maya', PK);
                await step('the way in', async () => {
                    await openTab(page, A, PK); await snap(page, 'tab'); const links = await page.locator('a[href*="manageEmails"]').evaluateAll((a) => a.map((x) => ({text: x.innerText.trim(), inTab: !!x.closest('#emails')})));
                    await panel(page).getByRole('link', {name: 'Add and edit templates'}).click(); await page.waitForURL(/manageEmails/, {timeout: T}); await settle(page); await shown(page);
                    return {links, at: page.url().replace(A.baseURL, '')};
                });
                await step('page', async () => { await snap(page, 'manage'); const r = await readPage(page); await loc(page, 'Manage Emails: search box', box(page)); await loc(page, 'Manage Emails: "Reset All"', resetAll(page)); await loc(page, 'Manage Emails: a row', page.locator(`${LP} .listPanel__item`)); await loc(page, 'Manage Emails: a filter button', page.locator(`${LP} .pkpFilter__label`)); const n = r.rows.map((x) => x.name); return {...r, count: n.length, codePointOrder: same(n, [...n].sort()), doubled: n.filter((x, i) => n.indexOf(x) !== i)}; });
                await step('every link to it', async () => {
                    const o = {}; for (const p of ['management/settings/context', 'management/settings/website', 'management/settings/workflow', 'management/settings/distribution', 'management/settings/access', 'management/settings/announcements', 'management/tools', 'stats/publications', 'dashboard/editorial', 'user/profile']) {
                        const r = await page.goto(A.url(`/index.php/${PK}/en/${p}`)); await settle(page, 500); o[p] = {status: r && r.status(), tabs: p.endsWith('workflow') ? await page.getByRole('tab').allInnerTexts() : undefined, links: await page.locator('a[href*="manageEmails"]').evaluateAll((a) => a.map((x) => `${x.innerText.trim()} (${x.closest('#emails') ? 'the "Emails" tab' : 'elsewhere'})`))};
                    } return o;
                });
                await step('its address typed, then Back', async () => { await openTab(page, A, PK); await page.goto(A.url(mg(PK))); await shown(page); const n = (await names(page)).length; await page.goBack(); await settle(page, 800); return {n, back: page.url().replace(A.baseURL, '')}; });
            }),
            () => part('cut', async ({user, snap, step}) => {
                const page = await user('manager.maya', PK); let cutAt1280 = [];
                for (const w of [1280, 1440, 1920, 2560]) await step(`${w} wide`, async () => {
                    await page.setViewportSize({width: w, height: 900}); await openManage(page, A, PK);
                    const l = await page.locator(`${LP} .listPanel__item`).evaluateAll((e) => e.map((x) => { const d = x.querySelector('.listPanel__itemSubtitle'), n = x.querySelector('.listPanel__itemTitle'); return {name: n.innerText.trim(), cut: d.scrollWidth > d.clientWidth + 1, nameCut: n.scrollWidth > n.clientWidth + 1, tip: d.getAttribute('title') || x.getAttribute('title'), css: getComputedStyle(d).textOverflow, desc: d.innerText.trim()}; }));
                    const cut = l.filter((x) => x.cut); if (w === 1280) cutAt1280 = cut; await snap(page, `width-${w}`); return {rows: l.length, cut: cut.length, namesCut: l.filter((x) => x.nameCut).length, tips: l.filter((x) => x.tip).length, css: l[0].css, names: cut.map((x) => x.name)};
                });
                await step('hovered, then opened', async () => {
                    await page.setViewportSize({width: 1280, height: 900}); const o = {};
                    for (const n of [ONE, MULTI]) { const x = cutAt1280.find((y) => y.name === n); await openManage(page, A, PK); const i = (await names(page)).indexOf(n), d = page.locator(`${LP} .listPanel__item`).nth(i).locator('.listPanel__itemSubtitle'); await d.hover(); await sleep(1200); const tips = await page.locator('[role="tooltip"]:visible, .v-popper__popper:visible').allInnerTexts(); const desc = flat(await d.innerText()); const r = await openRow(page, i); o[n] = {cut: !!x, tips, several: r.multi, shownWholeInTheWindow: flat(await win(page).innerText()).includes(desc)}; await snap(page, `window-${r.multi ? 'several' : 'one'}`); await closeAll(page); }
                    return o;
                });
            }),
            () => part('search', async ({user, snap, step}) => {
                const page = await user('manager.maya', PK); await openManage(page, A, PK);
                const total = (await names(page)).length;
                const sample = () => page.evaluate((lpSel) => { window.k2 = {t0: performance.now(), log: [], keys: []}; const lp = document.querySelector(lpSel), s = lp.querySelector('input[type="search"]'); if (!window.k2on) { window.k2on = true; s.addEventListener('keyup', (e) => window.k2.keys.push([Math.round(performance.now() - window.k2.t0), e.key]), true); } let last = null; clearInterval(window.k2i); window.k2i = setInterval(() => { const n = document.querySelectorAll(`${lpSel} .listPanel__item`).length; if (n !== last) { last = n; window.k2.log.push([Math.round(performance.now() - window.k2.t0), n]); } }, 5); }, LP);
                const sampled = () => page.evaluate(() => { const k = window.k2, lk = k.keys[k.keys.length - 1]; return {rows: k.log, keys: k.keys.length, lastKey: lk || null, afterLastKey: lk && k.log.length > 1 ? k.log[k.log.length - 1][0] - lk[0] : null}; });
                const now = async () => { const r = await readPage(page); return {box: r.search.value, count: r.rows.length, names: r.rows.length <= 16 ? r.rows.map((x) => x.name) : undefined, empty: r.empty}; };
                await step('typed, no other key', async () => { await box(page).click(); await sample(); await page.keyboard.type('submission declined', {delay: 60}); await sleep(900); const o = {total, ...(await sampled()), now: await now()}; await snap(page, 'typed'); return o; });
                await step('then Enter', async () => { await sample(); await page.keyboard.press('Enter'); await sleep(900); return {...(await sampled()), now: await now(), at: page.url().replace(A.baseURL, '')}; });
                await step('emptied by the keyboard', async () => { await sample(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.press('Backspace'); await sleep(900); return {...(await sampled()), now: await now(), x: await page.locator(LP).getByRole('button', {name: 'Clear search phrase'}).count()}; });
                await step('typed again, then "×"', async () => { await type(page, 'submission declined'); const before = await now(), x = page.locator(LP).getByRole('button', {name: 'Clear search phrase'}); await loc(page, 'Manage Emails: the search box "×"', x); const n = await x.count(); await sample(); await x.click(); await sleep(900); const o = {before: before.count, buttons: n, rows: (await sampled()).rows, now: await now(), focused: await box(page).evaluate((e) => document.activeElement === e)}; await snap(page, 'cleared'); return o; });
                await step('Escape in the box', async () => { await type(page, 'submission declined'); await page.keyboard.press('Escape'); await sleep(900); return now(); });
                await step('put in without a key', async () => { await type(page, ''); await box(page).click(); await page.keyboard.insertText('review request'); await sleep(900); const at = await now(); await page.keyboard.press('Shift'); await sleep(900); return {atOnce: at, afterOneKey: await now()}; });
                await step('phrases', async () => {
                    const o = {}; for (const q of ['review request', 'REVIEW REQUEST', 'Review Request', 'request review', 'review  request', ' review', 'review ', '(', '.*', '{$', 'orcid', 'Invitation', 'Change Email', 'reviewer', 'copyedit', 'zzqqxx']) { await type(page, q); const r = await readPage(page), l = q.toLowerCase(); o[q] = {count: r.rows.length, names: r.rows.length <= 16 ? r.rows.map((x) => x.name) : undefined, empty: r.empty, allHoldIt: r.rows.every((x) => x.name.toLowerCase().includes(l) || x.desc.toLowerCase().includes(l)), byDescriptionOnly: r.rows.filter((x) => !x.name.toLowerCase().includes(l)).length}; }
                    await snap(page, 'nothing'); return o;
                });
                await step('the names of the further templates', async () => { const o = {}; for (const q of ['Request Copyedit', 'Ready for Production', 'Galleys Complete', 'Assign Editor', 'Index Requested', 'Index Completed', 'Editor Assigned']) { await type(page, q); const r = await readPage(page); o[q] = r.rows.length ? r.rows.map((x) => x.name) : r.empty; } return o; });
            }),
            () => part('filters', async ({user, snap, step}) => {
                const page = await user('manager.maya', PK); await openManage(page, A, PK);
                const all = await readPage(page), L = filterList(all), at = (block, n) => L.find((x) => x.block === block && x.name === n).i, one = {};
                const TO = isOPS ? 'Moderator' : 'Reviewer', second = isOPS ? 'Production' : 'Review';
                await step('every button alone', async () => {
                    for (const f of L) {
                        await press(page, f.i); const a = await readPage(page), k = `${f.block} › ${f.name}`; one[k] = {count: a.rows.length, names: a.rows.map((x) => x.name), marked: marked(a), empty: a.empty}; await press(page, f.i); const b = await readPage(page); one[k].pressedAgain = [b.rows.length, marked(b).length];
                        await press(page, f.i); await unmark(page, f.i); const c = await readPage(page); one[k].x = [c.rows.length, marked(c).length];
                    } return one;
                });
                await step('look of a marked one', async () => { await press(page, 0); await sleep(300); const o = await filter(page, 0).evaluate((e) => ({html: e.outerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '').slice(0, 500), weight: getComputedStyle(e.querySelector('.pkpFilter__label')).fontWeight})); o.unmarkedWeight = await filter(page, 1).locator('.pkpFilter__label').evaluate((e) => getComputedStyle(e).fontWeight); await snap(page, 'one-marked'); await press(page, 0); return o; });
                await step('pairs', async () => {
                    const o = {}, pair = async (a, b) => { await press(page, a); await press(page, b); const r = await readPage(page), na = Object.values(one)[a].names, nb = Object.values(one)[b].names; await unmark(page, a); await unmark(page, b); return {names: r.rows.map((x) => x.name), empty: r.empty, marked: marked(r).length, isTheOverlap: same(r.rows.map((x) => x.name), na.filter((x) => nb.includes(x))), either: new Set([...na, ...nb]).size}; };
                    o[`Submission + ${second}`] = await pair(at('groups', 'Submission'), at('groups', second)); o['Submission + Other'] = await pair(at('groups', 'Submission'), at('groups', 'Other'));
                    o[`To Author + To ${TO}`] = await pair(at('Sent To', 'Author'), at('Sent To', TO)); o[`From ${isOPS ? 'Moderator' : 'Editor'} + From System`] = await pair(at('Sent From', isOPS ? 'Moderator' : 'Editor'), at('Sent From', 'System')); o['Submission + To Author'] = await pair(at('groups', 'Submission'), at('Sent To', 'Author'));
                    await press(page, at('groups', 'Submission')); await press(page, at('groups', second)); await snap(page, 'two-groups'); await unmark(page, at('groups', 'Submission')); await unmark(page, at('groups', second));
                    await press(page, at('Sent From', 'Reader')); await snap(page, 'from-reader'); await unmark(page, at('Sent From', 'Reader')); return o;
                });
                const mark = async () => { await press(page, at('groups', 'Submission')); await type(page, 'author'); const r = await readPage(page); return {box: r.search.value, marked: marked(r), count: r.rows.length}; };
                const now = async () => { const r = await readPage(page); return {box: r.search.value, marked: marked(r), count: r.rows.length}; };
                await step('with a search, then its "×"', async () => { const a = await mark(); await snap(page, 'with-search'); const l = Object.values(one)[0].names, r = await readPage(page); await page.locator(LP).getByRole('button', {name: 'Clear search phrase'}).click(); await sleep(400); return {a, holds: r.rows.every((x) => l.includes(x.name) && `${x.name} ${x.desc}`.toLowerCase().includes('author')), cleared: await now()}; });
                await step('a window opened and closed', async () => { await type(page, 'author'); const a = await now(); await openRow(page, 0); await closeAll(page); return {a, after: await now()}; });
                await step('reload', async () => { await page.reload(); await settle(page); await shown(page); return now(); });
                await step('left by the tab and back by its link', async () => { await openTab(page, A, PK); await panel(page).getByRole('link', {name: 'Add and edit templates'}).click(); await page.waitForURL(/manageEmails/); await shown(page); const a = await mark(); await openTab(page, A, PK); await panel(page).getByRole('link', {name: 'Add and edit templates'}).click(); await page.waitForURL(/manageEmails/); await shown(page); return {a, after: await now()}; });
                await step('left by the side menu, then the browser\'s Back', async () => { const a = await mark(); await page.locator('nav a[href*="management/settings/distribution"], a[href*="management/settings/distribution"]').first().evaluate((e) => e.click()); await page.waitForURL(/distribution/, {timeout: T}); await settle(page, 600); for (let i = 0; i < 3 && !/manageEmails/.test(page.url()); i++) { await page.goBack(); await sleep(900); } await shown(page); const o = {a, at: page.url().replace(A.baseURL, ''), after: await now()}; await snap(page, 'after-back'); return o; });
            }),
        ],
        [
            () => part('reset', async ({F, user, done, snap, step}) => {
                const c = C.r, q = C.q, page = await user(`${c.path}mg`, c.path);
                const everything = async () => { await openManage(page, A, c.path); const n = await names(page), o = {}; for (let i = 0; i < n.length; i++) { const r = await openRow(page, i); o[n[i]] = r.templates; await closeAll(page); } return o; };
                const DISC = (isOPS ? ['Production'] : ['Submission', 'Review', 'Copyediting', 'Production']).map((s) => `Discussion (${s})`), brief = (l) => l.map((x) => `${x.name.en} / ${x.subject.en}`);
                const other = await user(`${q.path}mg`, q.path); // the other context's edit
                await step('the other context edited', async () => { const r = await openEmail(other, A, q.path, MULTI); await inRow(other, 0, 'Edit').click(); return {before: brief(r.templates), save: await template(other, {subject: 'K2 other context'})}; });
                const base = await step('installed', async () => everything()); F.installed = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, brief(v)]));
                await step('signature and choices', async () => { await openTab(page, A, c.path); const id = 'emailSetup-emailSignature-control'; const two = await page.locator(`#${id}-en_ifr`).count(); await typeIn(page, two ? `${id}-en` : id, 'K2 signature'); await choose(page, true, ['editorialStatsEmail']); return {two, ...(await saveTab(page)), radios: await radios(page), signature: await signature(page)}; });
                const round = async (n) => {
                    await step(`round ${n}: edits`, async () => {
                        const o = {}; let r = await openEmail(page, A, c.path, MULTI); await inRow(page, 0, 'Edit').click(); o.default = await template(page, {name: 'K2 renamed', subject: 'K2 subject', body: 'K2 body.'});
                        await inRow(page, 0, 'Edit').click(); o.french = await template(page, {subject: 'K2 sujet', locale: 'fr_CA'}); await win(page).getByRole('button', {name: 'Add Template', exact: true}).click(); o.added = await template(page, {name: 'K2 added', subject: 'K2 added subject', body: 'K2 added body.'}); o.rows = await windowRows(page); await snap(page, `edited-${n}`);
                        await openEmail(page, A, c.path, ONE); o.one = await template(page, {subject: 'K2 one subject', body: 'K2 one body.'});
                        for (const d of DISC) { // every other further template edited, the others removed; the next round the other way round
                            r = await openEmail(page, A, c.path, d); const l = await windowRows(page); o[d] = []; let removed = 0;
                            for (let i = 1; i < l.length; i++) {
                                const at = i - removed;
                                if ((i + n) % 2) { await inRow(page, at, 'Edit').click(); const s = await template(page, {subject: `K2 edited ${i}`, body: 'K2 body.'}); o[d].push(`${l[i].name}: edited ${s.status}`); } else { await inRow(page, at, 'Remove').click(); const a = await answer(page, 'Remove Template'); removed++; o[d].push(`${l[i].name}: removed`); o.asks = a.text; }
                            }
                            await win(page).getByRole('button', {name: 'Add Template', exact: true}).click(); await template(page, {name: `K2 more ${d}`, subject: 'K2 more', body: 'K2 more.'}); o[`${d} rows`] = await windowRows(page); await snap(page, `discussion-${n}-${d}`);
                        }
                        return o;
                    });
                    if (n === 1) await step('the ways out of the confirmation', async () => {
                        await openManage(page, A, c.path); const o = {}, asks = async () => { await resetAll(page).click(); await win(page).waitFor({timeout: T}); await sleep(500); };
                        await asks(); await snap(page, 'confirmation'); o.buttons = await win(page).locator('button:visible').evaluateAll((b) => b.map((x) => `${x.innerText.trim()} ${getComputedStyle(x).color}`)); o.text = (await win(page).innerText()).split('\n').filter(Boolean); await win(page).getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(900); o.cancel = await wins(page);
                        await asks(); await page.keyboard.press('Escape'); await sleep(900); o.escape = await wins(page); if (o.escape.length) { await win(page).getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(700); }
                        await asks(); await page.mouse.click(5, 5); await sleep(900); o.outside = await wins(page); if (o.outside.length) { await win(page).getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(700); }
                        await page.reload(); await shown(page); o.multi = brief((await openEmail(page, A, c.path, MULTI)).templates); o.one = brief((await openEmail(page, A, c.path, ONE)).templates); o.discussion = brief((await openEmail(page, A, c.path, DISC[DISC.length - 1])).templates); return o;
                    });
                    await step(`round ${n}: "Reset All"`, async () => { await openManage(page, A, c.path); await type(page, 'review'); await press(page, 0); const r = await confirmResetAll(page); await snap(page, `after-${n}`); const p = await readPage(page); return {...r, count: p.rows.length, box: p.search.value, marked: marked(p)}; });
                    await step(`round ${n}: every template after`, async () => {
                        const now = await everything(), differ = {}; for (const k of new Set([...Object.keys(base), ...Object.keys(now)])) if (!same(base[k], now[k])) differ[k] = now[k] && base[k] ? diff(base[k], now[k]) : {installed: base[k] && brief(base[k]), now: now[k] && brief(now[k])};
                        const d = Object.fromEntries(DISC.map((x) => [x, brief(now[x])])); await openEmail(page, A, c.path, DISC[DISC.length - 1]); await snap(page, `discussion-after-${n}`); return {emails: Object.keys(now).length, differ, discussions: d, order: Object.fromEntries(DISC.map((x) => [x, same(base[x].map((y) => y.key), now[x].map((y) => y.key))]))};
                    });
                };
                await round(1); await round(2);
                await step('the tab after', async () => { await openTab(page, A, c.path); await snap(page, 'tab-after'); const o = {radios: await radios(page), signature: await signature(page)}; await choose(page, false, ['editorialStatsEmail']); o.save = await saveTab(page); await openManage(page, A, c.path); o.rowBack = (await names(page)).includes('Statistics Report Notification'); return o; });
                await step('an email switched off, edited before', async () => {
                    await openEmail(page, A, c.path, 'Statistics Report Notification'); const o = {edit: await template(page, {subject: 'K2 statistics'})}; await openTab(page, A, c.path); await choose(page, true, ['editorialStatsEmail']); await saveTab(page); await openManage(page, A, c.path); o.listed = (await names(page)).includes('Statistics Report Notification'); o.reset = await confirmResetAll(page);
                    await openTab(page, A, c.path); await choose(page, false, ['editorialStatsEmail']); await saveTab(page); o.after = brief((await openEmail(page, A, c.path, 'Statistics Report Notification')).templates); return o;
                });
                await step('nothing edited, the button pressed twice', async () => { await openManage(page, A, c.path); const sent = []; page.on('request', (r) => { if (/restoreDefaults/.test(r.url())) sent.push(r.method()); }); await resetAll(page).click(); await win(page).waitFor({timeout: T}); await sleep(400); const b = win(page).getByRole('button', {name: 'Reset All', exact: true}); await b.dblclick().catch(() => {}); await sleep(3000); await settle(page); await shown(page); const o = {sent: sent.length, windows: await wins(page)}; for (const d of DISC) o[d] = brief((await openEmail(page, A, c.path, d)).templates); return o; });
                await step('the other context after', async () => brief((await openEmail(other, A, q.path, MULTI)).templates));
            }),
            () => part('levels', async ({user, done, snap, step}) => {
                const c = C.l; let first = null;
                for (const k of ['mg', ...(isOPS ? [] : ['ed', 'pe']), 'admin']) await step(k, async () => {
                    const page = await user(k === 'admin' ? 'admin' : `${c.path}${k}`, c.path), o = {}, sees = [];
                    await openManage(page, A, c.path); await snap(page, `${k}-manage`); const r = await readPage(page); sees.push(offer(r)); o.rows = r.rows.length;
                    await press(page, 0); o.filtered = (await names(page)).length; await press(page, 0); await type(page, 'submission'); o.searched = (await names(page)).length;
                    const e = await openEmail(page, A, c.path, MULTI); sees.push(JSON.stringify(await win(page).locator('button').evaluateAll((b) => b.map((x) => x.innerText.trim()).filter((x) => !/^(Tasks|Help)/.test(x) && !/\n/.test(x)))));
                    await inRow(page, 0, 'Edit').click(); o.edit = await template(page, {name: `K2 ${k}`, subject: `K2 ${k} subject`}); o.edited = await windowRows(page);
                    await win(page).getByRole('button', {name: 'Add Template', exact: true}).click(); o.add = await template(page, {name: `K2 ${k} added`, subject: `K2 ${k} added subject`, body: 'K2 added.'}); o.added = await windowRows(page); await snap(page, `${k}-window`);
                    await inRow(page, 0, 'Reset').click(); o.asksReset = (await answer(page, 'Reset Template')).text; o.afterReset = await windowRows(page);
                    await inRow(page, 1, 'Remove').click(); o.asksRemove = (await answer(page, 'Remove Template')).text; o.afterRemove = await windowRows(page);
                    const back = await openEmail(page, A, c.path, MULTI); o.asInstalled = same(e.templates, back.templates);
                    const one = await openEmail(page, A, c.path, ONE); o.one = await template(page, {subject: `K2 ${k} one`}); o.oneSaved = (await openEmail(page, A, c.path, ONE)).templates[0].subject.en; await closeAll(page);
                    o.resetAll = await confirmResetAll(page); o.oneAfter = same((await openEmail(page, A, c.path, ONE)).templates, one.templates);
                    if (!first) first = sees; else o.sameAsTheManager = sees.map((x, i) => x === first[i]); await done(page); return o;
                });
            }),
        ],
        [
            () => part('french', async ({user, done, snap, step}) => {
                const c = C.f, page = await user(`${c.path}mg`, c.path);
                const en = await step('English', async () => { await openManage(page, A, c.path); const r = await readPage(page); return {rows: r.rows.length, names: r.rows.map((x) => x.name), codes: (await rawKeys(page)).length}; });
                await step('picked with "Change Language"', async () => { await switchLanguage(page, 'fr_CA'); await settle(page, 500); return {at: page.url().replace(A.baseURL, '')}; });
                await step('French', async () => {
                    await openManage(page, A, c.path, 'fr_CA'); await snap(page, 'french'); const r = await readPage(page), n = r.rows.map((x) => x.name), codes = r.rows.filter((x) => /##/.test(x.name + x.desc));
                    return {...r, count: n.length, codePointOrder: same(n, [...n].sort()), codeRows: codes.map((x) => `${x.name} | ${x.desc}`), rawKeys: await rawKeys(page), editWords: [...new Set(r.rows.map((x) => x.button))], readerWords: r.rows.slice(0, 3).map((x) => x.reader), readerAllFrench: r.rows.every((x) => x.reader === `Modifier ${x.name}`)};
                });
                await step('its search', async () => { const o = {}; for (const w of ['évaluation', 'ÉVALUATION', 'evaluation', 'soumission', 'submission', 'zzqq']) { await type(page, w); const r = await readPage(page); o[w] = {count: r.rows.length, empty: r.empty}; } return o; });
                await step('its windows', async () => { await openManage(page, A, c.path, 'fr_CA'); const o = {}; await page.locator(LP).locator('.pkpHeader button').filter({hasNotText: /recherche|search/i}).last().click(); await win(page).waitFor({timeout: T}); await sleep(500); o.resetAll = (await win(page).innerText()).split('\n').filter(Boolean); await snap(page, 'french-reset-all'); await win(page).getByRole('button').last().click(); await sleep(800); await openRow(page, 0); o.first = {wins: await wins(page), text: flat(await win(page).innerText(), 600)}; await snap(page, 'french-window'); return o; });
                await step('no French under "UI"', async () => { const p = await user(`${C.g.path}mg`, C.g.path); await openManage(p, A, C.g.path); await p.locator('[data-cy="app-user-nav"] button').first().click(); await sleep(600); const o = {menu: flat(await p.locator('[data-cy="app-user-nav"]').innerText(), 300), links: await p.locator('a[href*="setLocale"]').count()}; await p.goto(A.url(mg(C.g.path, 'fr_CA'))); await settle(p, 500); o.typed = {at: p.url().replace(A.baseURL, ''), h1: await p.locator('h1').first().innerText().catch(() => null), lang: await p.evaluate(() => document.documentElement.lang)}; await done(p); return o; });
                void en;
            }),
            () => part('offs', async ({user, snap, step}) => {
                const c = C.o, page = await user(`${c.path}mg`, c.path); let base = [];
                await step('defaults', async () => { await openManage(page, A, c.path); base = await names(page); return {count: base.length}; });
                await step('all off', async () => { await openTab(page, A, c.path); await choose(page, true); const s = await saveTab(page), r = await radios(page); await openManage(page, A, c.path); const n = await names(page); await snap(page, 'all-off'); return {...s, radios: r, count: n.length, gone: base.filter((x) => !n.includes(x)), added: n.filter((x) => !base.includes(x)), search: await (async () => { await type(page, 'Submission Confirmation'); const p = await readPage(page); return p.rows.map((x) => x.name).join(', ') || p.empty; })()}; });
                await step('back on', async () => { await openTab(page, A, c.path); await choose(page, false); await saveTab(page); await openManage(page, A, c.path); return {asBefore: same(base, await names(page))}; });
            }),
            () => part('created', async ({user, snap, step}) => {
                const page = await user('admin'), t = tag('u56vk2h'), w = {ojs: ['Hosted Journals', 'Journals', 'Create Journal'], omp: ['Hosted Presses', 'Presses', 'Create Press'], ops: ['Hosted Servers', 'Servers', 'Create Server']}[A.name];
                await step('create', async () => { const {HostedJournalsPage} = require(path.join(shared, 'HostedJournalsPages.js')), h = new HostedJournalsPage(page, {hosted: w[0], table: w[1], create: w[2]}); await h.goto(); const f = await h.openCreate(); await f.type(f.title(), `Made ${t}`); await f.type(f.initials(), 'MFK'); await f.type(f.path, t); await f.country.selectOption('CA'); await f.type(f.contactName, 'Mia Made'); await f.type(f.contactEmail, `${t}@mail.test`); await f.languageBox('en').check(); await f.primaryChoice('en').check(); const r = await f.pressSave(); await settle(page, 1500); return {path: t, status: r.status()}; });
                await step('list', async () => { await openManage(page, A, t); await snap(page, 'manage'); const r = await readPage(page), mine = offer(r); await openManage(page, A, PK); return {count: r.rows.length, asOnTheSeededOne: mine.replaceAll(t, '') === offer(await readPage(page)).replaceAll(PK, '')}; });
                await step('"Reset All"', async () => { const d = 'Discussion (Production)', was = (await openEmail(page, A, t, d)).templates; await inRow(page, 1, 'Remove').click(); await answer(page, 'Remove Template'); const left = await windowRows(page); await openManage(page, A, t); const r = await confirmResetAll(page); return {left: left.map((x) => x.name), ...r, asBefore: same(was, (await openEmail(page, A, t, d)).templates)}; });
            }),
            () => (isOPS ? null : part('pay', async ({user, done, snap, step}) => {
                const c = C.y, look = async (n) => { const m = await user(`${c.path}mg`, c.path); await openManage(m, A, c.path); const o = {count: (await names(m)).length}; for (const q of ['Manual', 'payment', 'MANUAL_PAYMENT', 'fee']) { await type(m, q); const r = await readPage(m); o[q] = r.rows.map((x) => x.name).join(', ') || r.empty; if (q === 'payment') await snap(m, `${n}-payment`); } await done(m); return o; };
                await step('list before', () => look('before'));
                await step('reported by a reader', async () => {
                    const page = await user(`${c.path}rd`, c.path), since = new Date(Date.now() - 1000), o = {};
                    if (isOJS) { await page.goto(A.url(`/index.php/${c.path}/en/user/purchaseSubscription/individual`)); await settle(page); await page.locator('select[name="typeId"]').selectOption({index: 0}).catch(() => {}); await page.getByRole('button', {name: /Save|Continue/}).first().click(); } else { await page.goto(A.url(`/index.php/${c.path}/en/catalog/book/${c.D.book}`)); await settle(page); await snap(page, 'book'); const l = page.getByRole('link', {name: /Purchase/}).first(); o.link = flat(await l.innerText()); await l.click(); }
                    await page.waitForLoadState('load'); await settle(page, 600); await snap(page, 'manual-payment'); o.h1 = await page.locator('h1').last().innerText().catch(() => null); await page.getByRole('link', {name: /Send notification of payment/}).or(page.getByRole('button', {name: /Send notification of payment/})).first().click(); await page.waitForLoadState('load'); await settle(page, 600); const s = await snap(page, 'reported'); o.says = flat((s.text && s.text.main) || (await page.locator('body').innerText()), 400);
                    let m = await A.mail.find({to: `${c.path}ct@mail.test`, since, timeoutMs: 12_000}).catch(() => null); if (!m) { cli(A, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']); m = await A.mail.find({to: `${c.path}ct@mail.test`, since, timeoutMs: 12_000}).catch(() => null); }
                    if (m) { const f = await A.mail.fullMessage(m.ID); o.mail = {subject: f.Subject, to: f.To.map((x) => x.Address), text: flat(f.Text, 400)}; } else o.mail = 'none'; return o;
                });
                await step('list after', () => look('after'));
            })),
            () => (isOPS ? part('accepted', async ({user, done, snap, step}) => {
                const c = C.a;
                await step('its row', async () => { const page = await user(`${c.path}mg`, c.path); await openManage(page, A, c.path); const r = await readPage(page), o = {listed: r.rows.find((x) => x.name === 'Submission Accepted'), filters: []}; for (const f of filterList(r)) { await press(page, f.i); if ((await names(page)).includes('Submission Accepted')) o.filters.push(`${f.block} › ${f.name}`); await press(page, f.i); } await openEmail(page, A, c.path, 'Submission Accepted'); o.window = {title: await wins(page), rows: await windowRows(page), add: await win(page).getByRole('button', {name: 'Add Template', exact: true}).count()}; await snap(page, 'window'); await done(page); return o; });
                for (const u of ['mg', 'se']) for (const d of Object.keys(c.D)) await step(`${u} ${d}`, async () => { const page = await user(`${c.path}${u}`, c.path); await page.goto(A.url(`/index.php/${c.path}/en/dashboard/editorial?workflowSubmissionId=${c.D[d]}&workflowMenuKey=workflow_5`)); await settle(page, 2000); await snap(page, `${u}-${d}`); const b = await win(page).locator('button, a').evaluateAll((e) => e.filter((x) => x.getClientRects().length).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)).catch(() => []); await done(page); return {buttons: b, accept: b.filter((x) => /accept/i.test(x))}; });
            }) : null),
            () => part('stale', async ({user, snap, step}) => {
                const c = C.s, page = await user(`${c.path}mg`, c.path), tab = await page.context().newPage(), MISSING = 'Notify Other Authors';
                const state = async () => ({windows: await wins(page), text: (await wins(page)).length ? flat(await win(page).innerText(), 400) : null, spinner: await page.locator('.fixed.inset-0').evaluateAll((e) => e.filter((x) => x.getClientRects().length && /opacity|bg-/.test(x.className) && !x.querySelector('[role=dialog]')).map((x) => x.className.slice(0, 120))), usable: await box(page).click({trial: true, timeout: 3000}).then(() => true).catch(() => false), at: page.url().replace(A.baseURL, '')});
                const shutAll = async () => { for (let i = 0; i < 3 && (await wins(page)).length; i++) { const b = win(page).getByRole('button', {name: /^(OK|Close)$/}).first(); if (!(await b.count())) break; await b.click().catch(() => {}); await sleep(900); } };
                await step('an email switched off in another tab', async () => {
                    await openManage(page, A, c.path); await openTab(tab, A, c.path); await choose(tab, true); const s = await saveTab(tab); const o = {saved: s.saved};
                    for (const n of [MISSING, ONE]) { await openManage(tab, A, c.path); o[`${n} still listed elsewhere`] = (await names(tab)).includes(n); const i = (await names(page)).indexOf(n); if (i < 0) { o[n] = 'not on the open page'; continue; } const r = await pressEdit(page, i); await sleep(2500); o[n] = {request: `${r.path} ${r.status}`, ...(await state())}; await snap(page, `switched-off-${n === ONE ? 'one' : 'several'}`); await shutAll(); o[n].afterOk = await state(); await openTab(tab, A, c.path); await choose(tab, false); await saveTab(tab); await openManage(page, A, c.path); await openTab(tab, A, c.path); await choose(tab, true); await saveTab(tab); }
                    await openTab(tab, A, c.path); await choose(tab, false); await saveTab(tab); return o;
                });
                for (const [label, act] of [['"Edit"', async () => { const i = (await names(page)).indexOf(MULTI), r = await pressEdit(page, i); return `${r.path} ${r.status}`; }], ['"Reset All"', async () => { await resetAll(page).click(); await win(page).waitFor({timeout: T}); await sleep(400); const got = page.waitForResponse((r) => /restoreDefaults/.test(r.url()), {timeout: T}); await win(page).getByRole('button', {name: 'Reset All', exact: true}).click(); return `restoreDefaults ${(await got).status()}`; }]]) await step(`signed out in another tab, then ${label}`, async () => {
                    await signIn(page, `${c.path}mg`, {contextPath: c.path}); await openManage(page, A, c.path); await signOut(tab); await sleep(500); const request = await act(); await sleep(2500); const s = await state(), n = label.includes('Edit') ? 'edit' : 'reset-all'; await snap(page, `signed-out-${n}`); await shutAll(); const after = await state(); await snap(page, `signed-out-${n}-after`); await page.reload(); await settle(page, 500); return {request, ...s, afterOk: after, reloaded: page.url().replace(A.baseURL, '').replace(/\?source.*/, '?source')};
                });
            }),
        ],
    ];
    // last, alone: it changes admin's roles in three contexts of the copy
    const last = [
        () => part('roster', async ({user, done, snap, step}) => {
            sql(A, `delete from user_user_groups where user_id = 1 and user_group_id in (select user_group_id from user_groups where context_id = ${C.n.id})`);
            sql(A, `update user_user_groups set user_group_id = (select user_group_id from user_groups where context_id = ${C.d.id} and role_id = 1048576 limit 1) where user_id = 1 and user_group_id in (select user_group_id from user_groups where context_id = ${C.d.id})`); // Reader alone
            const look = async (who, ctx, label) => { const page = await user(who, who ? ctx : null); const o = {}; for (const [n, u] of [['tab', wf(ctx)], ['manage', mg(ctx)]]) { const r = await page.goto(A.url(u)); await settle(page, 700); const rows = await page.locator(`${LP} .listPanel__item`).count(); o[n] = {status: r && r.status(), at: page.url().replace(A.baseURL, '').replace(/\?.*(message=[\w.]+).*/, '?$1').replace(/\?source.*/, '?source'), emailsTab: await page.locator('#emails-button').count(), rows, says: rows || n === 'tab' && await page.locator('#emails-button').count() ? undefined : flat(await page.locator('body').innerText(), 330)}; await snap(page, `${label}-${n}`); } await done(page); return o; };
            const seeded = isOPS ? ['manager.maya', 'admin', 'sectioneditor.ana', 'assistant.rita', 'author.alex', 'reader.rosa'] : ['manager.maya', 'editor.diana', 'admin', 'sectioneditor.ana', 'reviewer.julia', 'copyeditor.carla', 'layouteditor.leo', 'assistant.rita', 'author.alex', 'reader.rosa'];
            for (const u of seeded) await step(u, () => look(u, PK, u));
            await step('signed out', () => look(null, PK, 'signed-out'));
            await step('a manager-level role without "Permit changes to Settings"', () => look(`${C.l.path}cm`, C.l.path, 'custom'));
            if (!isOPS) await step('an Editor whose role lost "Permit changes to Settings"', () => look(`${C.u.path}ed`, C.u.path, 'unpermitted'));
            await step('admin with no role there', () => look('admin', C.n.path, 'admin-no-role'));
            await step('admin with Reader alone there', () => look('admin', C.d.path, 'admin-reader'));
            await step('a manager of another one', () => look(`${C.l.path}mg`, C.n.path, 'foreign-manager'));
        }),
        () => (isOJS ? part('bare', async ({user, snap, step}) => {
            const c = C.e; sql(A, `delete from user_user_groups where user_id = 1 and user_group_id in (select user_group_id from user_groups where context_id = ${c.id})`);
            const page = await user('admin');
            await step('an edit', async () => { const e = await openEmail(page, A, c.path, ONE), s = await template(page, {subject: 'K2 bare'}); return {before: e.templates[0].subject.en, ...s, after: (await openEmail(page, A, c.path, ONE)).templates[0].subject.en}; });
            await step('"Reset All"', async () => { await openManage(page, A, c.path); const o = await confirmResetAll(page); await snap(page, 'after'); return {request: o.request, reloaded: o.reloaded, after: (await openEmail(page, A, c.path, ONE)).templates[0].subject.en}; });
        }) : null),
    ];
    try { await Promise.all(lanes.map(async (l) => { for (const f of l) await f(); })); for (const f of last) await f(); } finally { own.close(); }
    note(`ccK2 [${fleet.name}]: "Manage Emails": the list .manageEmails__listPanel, a row .listPanel__item (its "Edit" the only button), a filter .pkpFilter (.pkpFilter__label, its "×" .pkpFilter__remove); the search answers to keyup, so fill() alone never narrows it: type with page.keyboard. "Reset All" reloads the page: wait for the load event, then for a row.`);
});
