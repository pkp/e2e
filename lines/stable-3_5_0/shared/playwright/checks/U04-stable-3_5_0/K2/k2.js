// U04 on stable-3_5_0, claim check chunk K2 (build-out 2026-12-24): the profile's Identity tab, the registration page, the
// ORCID sign-in popup, the "ORCID Authorization" and "What is ORCID?" pages.
// Spec lines/stable-3_5_0/docs/specs/U04-orcid-integration.md: Actors "Connect", "Remove own iD", "Verify via the emailed
// link", "Read the public ORCID pages"; Rules 5, 6, 6a-6d, 7, 9, 10, 10a, 10b; Side effects "On completing an emailed
// authorization", "On removing an iD" (own profile); register A3, A4, A8, A13-A15, A18, A19, A22, A28-A31, A2; note v5.
//
// PART= (one or more, comma separated; default profile,register,pages). Run each twice, PROBE_RUN=s1 then s2:
//   profile   one account per permission level and the Site Administrator: the ORCID block, the button, "What is ORCID?";
//             the site-level profile; the three iD states; "Delete" cancelled and confirmed; unsaved changes; the popup
//             finished ("Authorize", "Deny") while ORCID is out of reach (the fleet's dead [proxy]).
//   register  signed out: the block, "What is ORCID?" over a half-filled form, the popup with ORCID out of reach, an
//             account registered without connecting; the site-level page.
//   pages     both public pages typed, signed out and at each level, in contexts with each ORCID setting; titles, links, the
//             icon with and without the outside; stale, truncated and denied links; the site-level addresses.
//   off       two contributors asked by "Request verification", then "Enable ORCID functionality" unticked on screen: one
//             email's link returned with ORCID's denial, the other's with a code (the control), the denied one used again.
//   stub      EXCLUSIVE lock: [proxy] pointed at orcid-stub.js (put back in the same script). The popup completed, denied
//             and refused, on the profile and on the registration page; the emailed link completed; the token cancelled.
//   site      EXCLUSIVE lock: "Enable ORCID functionality site-wide" ticked, read, unticked, the site's rows put back.
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U04-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=profile \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> <this file>       (stub, site: bin/app-lock.sh exclusive)
//   stub needs the probe server started with the stand-in's CA trusted (PHP_INI_SCAN_DIR=:<STUB_DIR>/php), STUB_DIR
//   default .reports/U04-stable-3_5_0/orcid-stub; ports 8670 ojs, 8671 omp, 8672 ops. No other script is needed.
// Every part seeds its own scratch contexts (tag u04v5k2…). Facts k2-<part>-facts-<run>-<app>.json; screens
// <part>-<name>-<run>-<app>.json/.png. The script records, the reader judges.
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, drainJobs, outFile} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../../../..');
const RUN = process.env.PROBE_RUN || 's0';
const PARTS = (process.env.PART || 'profile,register,pages').split(',');
const STUB_DIR = path.resolve(REPO, process.env.STUB_DIR || '.reports/U04-stable-3_5_0/orcid-stub');
const T = 30_000;
const T0 = Date.now();
const N1 = '0000-0002-1825-0097', N2 = '0000-0001-5109-3700';
const ID1 = `https://sandbox.orcid.org/${N1}`, ID2 = `https://sandbox.orcid.org/${N2}`;
const ORCID_SITE = /^https:\/\/(sandbox\.)?orcid\.org\//;
const DENIAL = 'error=access_denied&error_description=User%20denied%20access';
const Q_DELETE = 'Are you sure you want to remove this ORCID?';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 600) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/127\.0\.0\.1(:\d+)?/, '');
const lines = (s) => String(s || '').split('\n').filter(Boolean);
const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;

forEachApp(async (app) => {
    const isOPS = app.name === 'ops', isOJS = app.name === 'ojs';
    const WALK = require('../../../../../../../shared/playwright/checks/issues/orcid-denied-page-raw-placeholder/lib');
    let part = 'init', cur = 'init';
    const q = (s) => sql(app, s);
    const fact = (k, v) => { record(`k2-${part}-facts`, {[k]: v === undefined ? null : v}, {merge: true}); console.log(`[k2 ${RUN} +${Math.round((Date.now() - T0) / 1000)}s] [${app.name} ${part} ${k}]`, JSON.stringify(v === undefined ? null : v).slice(0, 1800)); return v; };
    const step = async (k, fn) => { cur = k; let v; try { v = await fn(); } catch (e) { v = {error: flat(e.stack || e.message, 700)}; } return fact(k, v); };
    const CR = [], DIALOGS = [];

    // ------------------------------------------------------------------------------------------------ browser
    const open = [];
    async function B() {
        const l = await launch(app); open.push(l);
        l.page.setDefaultTimeout(T);
        const hook = (p) => {
            p.on('pageerror', (e) => CR.push(`[${part}.${cur}] script ${flat(e.message || e, 200)}`));
            p.on('dialog', (d) => { DIALOGS.push(`[${part}.${cur}] ${d.type()}: ${flat(d.message(), 200)}`); d.accept().catch(() => {}); });
        };
        hook(l.page); l.page.context().on('page', hook);
        l.page.context().on('response', (r) => { if (r.status() >= 500 && !/plugin-gallery-grid/.test(r.url())) CR.push(`[${part}.${cur}] server ${r.status()} ${r.request().method()} ${rel(r.url()).replace(/token=[^&]+/, 'token=…').slice(0, 200)}`); });
        // ORCID's consent screen, stood in: its two buttons go where ORCID sends the browser.
        await l.page.context().route(ORCID_SITE, (route) => {
            const u = new URL(route.request().url());
            if (u.pathname.endsWith('/userStatus.json')) { const cb = u.searchParams.get('callback') || ''; return route.fulfill({status: 200, contentType: 'application/javascript', body: /^[\w$.]+$/.test(cb) ? `${cb}({"loggedIn":false});` : ''}); }
            const back = u.searchParams.get('redirect_uri');
            const to = back ? app.url(rel(back)) : '';
            const join = to.includes('?') ? '&' : '?';
            return route.fulfill({status: 200, contentType: 'text/html', body: `<!doctype html><title>ORCID stand-in</title><p>stand-in</p>${to ? `<a id="authorize" href="${to.replace(/&/g, '&amp;')}${join}code=k2code">Authorize access</a> <a id="deny" href="${to.replace(/&/g, '&amp;')}${join}${DENIAL.replace(/&/g, '&amp;')}">Deny access</a>` : ''}`});
        });
        return l.page;
    }
    const closeAll = async () => { for (const l of open.splice(0)) await l.close().catch(() => {}); };
    const run = async (p, fn) => { if (!PARTS.includes(p)) return; part = p; cur = 'seed'; try { await fn(); } catch (e) { fact('error', flat(e.stack || e.message, 900)); } finally { await closeAll(); fact('crashes', CR.filter((x) => x.startsWith(`[${p}.`))); fact('dialogs', DIALOGS.filter((x) => x.startsWith(`[${p}.`))); } };
    async function snap(page, name) {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), notices: []}; }
        record(`${part}-${name}`, s);
        await shot(page, `${part}-${name}`).catch(() => {});
        return s;
    }
    // The page a sign-in lands on loads to its end first: left early, its request counts as open for good.
    const enter = async (page, u, ctx) => { await signIn(page, u, ctx ? {contextPath: ctx} : {}); await page.waitForLoadState('networkidle', {timeout: 15_000}).catch(() => {}); };

    // ------------------------------------------------------------------------------------------------ data
    const user = (u, role, x = {}) => ({username: u, roles: [role], givenName: 'Una', familyName: 'Person', ...x});
    const mk = (t, spec = {}) => app.api.createContext({tag: t, ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), ...spec, context: {name: `U04 K2 ${t}`, contactName: 'Paula Contact', contactEmail: `contact-${t}@mail.test`, ...(spec.context || {})}});
    const HIDE = "case when s.setting_name in ('orcidAccessToken','orcidRefreshToken','orcidEmailToken') then '(set)' else coalesce(s.setting_value,'<null>') end";
    const userOrcid = (u) => lines(q(`select s.setting_name || '=' || ${HIDE} from users x join user_settings s on s.user_id=x.user_id where x.username=${lit(u)} and s.setting_name like 'orcid%' order by 1`));
    const userName = (u) => q(`select s.setting_value from users x join user_settings s on s.user_id=x.user_id where x.username=${lit(u)} and s.setting_name='givenName' and s.locale='en'`);
    const authorOrcid = (a) => lines(q(`select s.setting_name || '=' || ${HIDE} from author_settings s where s.author_id=${a} and s.setting_name like 'orcid%' order by 1`));
    const maxJob = () => Number(q('select coalesce(max(id),0) from jobs')) || 0;
    const maxFailed = () => Number(q('select coalesce(max(id),0) from failed_jobs')) || 0;
    const JOB = "regexp_replace(substring(payload from '\"displayName\":\"([^\"]+)\"'), '^.*\\\\', '')";
    const orcidJobs = (m) => lines(q(`select ${JOB} from jobs where id > ${m} and payload ilike '%orcid%' order by id`));

    // ------------------------------------------------------------------------------------------------ screens
    const idForm = (page) => page.locator('form#identityForm');
    async function identity(page, ctx, name) {
        await page.goto(app.url(`/index.php/${ctx}/en/user/profile`));
        await idForm(page).waitFor({timeout: T}); await idle(page);
        if (name) await snap(page, name);
        return block(page);
    }
    // The Identity tab's ORCID block as data.
    const block = (page) => idForm(page).evaluate((f) => {
        const vis = (e) => e.getClientRects().length > 0; const t = (e) => e.innerText.replace(/\s+/g, ' ').trim();
        const b = f.querySelector('.orcid_container');
        const icon = (e) => { const s = e.querySelector('svg'); return s ? (s.getAttribute('viewBox') === '0 0 256 256' ? 'solid' : `hollow (${s.getAttribute('viewBox')})`) : null; };
        return {
            present: !!b && vis(b), text: b ? t(b) : null,
            links: b ? [...b.querySelectorAll('a')].filter(vis).map((a) => `${t(a)} -> ${a.getAttribute('href').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '')} [${icon(a) || 'no icon'}]`) : [],
            buttons: b ? [...b.querySelectorAll('button')].filter(vis).map((x) => t(x)) : [],
            givenName: (f.querySelector('input[name^="givenName"]') || {}).value, errors: [...f.querySelectorAll('.error, label.error, .pkp_form_error')].filter(vis).map(t).filter(Boolean),
        };
    });
    /** Press a control that opens ORCID's sign-in; `answer` presses "Authorize access" or "Deny access" there, null leaves the popup and closes it. */
    async function orcid(page, control, answer, name) {
        const before = rel(page.url());
        const [pop] = await Promise.all([page.waitForEvent('popup', {timeout: T}), control.click()]);
        for (let i = 0; i < 40 && !ORCID_SITE.test(pop.url()); i++) await sleep(250);
        await pop.waitForLoadState('domcontentloaded').catch(() => {});
        const a = new URL(pop.url());
        const out = {opened: `${a.origin}${a.pathname}`, scope: a.searchParams.get('scope'), state: a.searchParams.get('state') ? 'present' : 'absent', returnsTo: rel(a.searchParams.get('redirect_uri')), size: await pop.evaluate(() => `${window.innerWidth}x${window.innerHeight}`).catch(() => null), pageStays: rel(page.url()) === before};
        if (!answer) { await pop.close(); return out; }
        const errors = []; pop.on('pageerror', (e) => errors.push(flat(e.message, 200)));
        const landed = page.context().waitForEvent('response', {predicate: (r) => /\/orcid\/authorizeOrcid/.test(r.url()), timeout: 60_000}).catch(() => null);
        await pop.locator(answer === 'deny' ? '#deny' : '#authorize').click({noWaitAfter: true}).catch(() => {});
        const r = await landed;
        for (let i = 0; i < 12 && !pop.isClosed(); i++) await sleep(500);
        Object.assign(out, {answer, status: r && r.status(), popup: pop.isClosed() ? 'closed' : 'open'});
        if (!pop.isClosed()) { out.popupText = flat(await pop.locator('body').innerText().catch(() => null), 200); out.popupScript = errors; await pop.screenshot({path: outFile(`${part}-${name}-popup.png`)}).catch(() => {}); }
        await idle(page); await sleep(1500);
        const s = await snap(page, name); out.notices = s.notices;
        if (!pop.isClosed()) await pop.close().catch(() => {});
        return out;
    }
    const connectBtn = (scope) => scope.locator('#connect-orcid-button');
    const aboutLink = (scope) => scope.getByRole('link', {name: 'What is ORCID?'});
    async function askDelete(page, answer, name) {
        await idForm(page).locator('#deleteOrcidButton').click();
        const w = page.getByRole('dialog').filter({hasText: Q_DELETE}).last(); await w.waitFor({timeout: T}); await sleep(300);
        const out = {window: flat(await w.innerText(), 200), buttons: (await w.getByRole('button').allInnerTexts()).map((x) => flat(x, 30))};
        if (name) await snap(page, `${name}-window`);
        const m = maxJob();
        await w.getByRole('button', {name: answer, exact: true}).click();
        await idle(page); await sleep(1500);
        const s = await snap(page, name ? `${name}-${answer}` : `delete-${answer}`);
        return {...out, answer, notices: s.notices, block: await block(page), queued: orcidJobs(m)};
    }

    const reg = (page) => page.locator('form#register');
    async function register(page, ctx, name) {
        const r = await page.goto(app.url(`/index.php/${ctx}/en/user/register`)); await reg(page).waitFor({timeout: T}); await idle(page);
        if (name) await snap(page, name);
        return r && r.status();
    }
    const regRead = (page) => reg(page).evaluate((f) => {
        const vis = (e) => e.getClientRects().length > 0; const t = (e) => e.innerText.replace(/\s+/g, ' ').trim(); const v = (n) => { const e = f.querySelector(`[name="${n}"]`); return e ? e.value : '(no field)'; };
        const first = [...f.querySelectorAll('button, input, select, a')].filter(vis)[0]; const fs0 = f.querySelector('fieldset');
        return {
            firstVisible: first ? (first.id || first.name || t(first)) : null, connect: [...f.querySelectorAll('#connect-orcid-button')].map((b) => (vis(b) ? t(b) : '(hidden)')),
            linksAboveFields: [...f.querySelectorAll('a')].filter((a) => vis(a) && fs0 && (a.compareDocumentPosition(fs0) & 4)).map((a) => `"${t(a)}" -> ${a.getAttribute('href').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '')}`),
            orcid: `${(f.querySelector('[name="orcid"]') || {}).type}: ${v('orcid')}`, givenName: v('givenName'), familyName: v('familyName'), affiliation: v('affiliation'), country: v('country'), email: v('email'),
            errors: [...f.querySelectorAll('.pkp_form_error, #formErrors li, .error')].filter(vis).map(t), required: [...f.querySelectorAll('[required]')].map((e) => e.name),
        };
    });
    const regFill = async (page, o) => { for (const [k, v] of Object.entries(o)) { const c = reg(page).locator(`[name="${k}"]`); if (k === 'country') await c.selectOption(v); else await c.fill(v); } const p = reg(page).locator('input[name="privacyConsent"]'); if (await p.count()) await p.check(); };
    const regSubmit = async (page, name) => { await reg(page).getByRole('button', {name: 'Register', exact: true}).click(); await page.waitForLoadState('load').catch(() => {}); await idle(page); await snap(page, name); return {at: rel(page.url()), headings: (await page.locator('h1, h2').allInnerTexts()).map((x) => flat(x, 80)).filter(Boolean)}; };

    // A public ORCID page as data.
    async function read(page, addr, name) {
        const out = []; const on = (r) => { if (!/^(https?:\/\/127\.0\.0\.1|data:|blob:)/.test(r.url())) out.push(`${r.resourceType()} ${r.url()}`); };
        page.on('request', on);
        const r = await page.goto(app.url(addr)); await idle(page); if (name) await snap(page, name);
        page.off('request', on);
        const d = await page.evaluate(() => {
            const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const m = document.querySelector('.page_message'); const img = m && m.querySelector('img');
            return {title: document.title, body: document.body.innerText.trim().length, header: !!document.querySelector('header'), footer: !!document.querySelector('footer, .pkp_structure_footer_wrapper'), headings: [...(m || document).querySelectorAll('h1,h2,h3')].map(t), breadcrumb: t(document.querySelector('.cmp_breadcrumbs')), text: m ? t(m) : null,
                links: m ? [...m.querySelectorAll('a')].map((a) => `${t(a)} -> ${a.getAttribute('href').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '')}`) : [], img: img ? {src: img.src, alt: img.alt, loaded: img.complete && img.naturalWidth > 0, shown: `${img.getBoundingClientRect().width}x${img.getBoundingClientRect().height}`} : null};
        });
        return {address: addr.replace(/token=[^&]+/, 'token=…'), status: r && r.status(), ...d, outside: out};
    }
    const brief = (r) => ({status: r.status, title: r.title, h: r.headings, blank: r.body === 0, header: r.header, footer: r.footer, text: flat(r.text, 330)});
    const sentence = (r) => ({status: r.status, title: r.title, memberSentence: /publication metadata will automatically be pushed to your ORCID record/.test(r.text || ''), h: r.headings, links: r.links.length});

    // ==================================================================================================== profile
    await run('profile', async () => {
        const LEVELS = {ojs: ['manager', 'editor', 'sectionEditor', 'copyeditor', 'externalReviewer', 'author', 'reader', 'subscriptionManager'], omp: ['manager', 'editor', 'sectionEditor', 'copyeditor', 'externalReviewer', 'author', 'reader'], ops: ['manager', 'sectionEditor', 'editorialBoardMember', 'author', 'reader']}[app.name];
        const t = tag('u04v5k2p'); const M = `${t}m`, F = `${t}f`;
        await mk(t, {orcid: {apiType: 'publicSandbox'}, users: [...LEVELS.map((r, i) => user(`${t}l${i}`, r)), user(`${t}v1`, 'author', {givenName: 'Vera', orcid: ID1, orcidIsVerified: true}), user(`${t}v2`, 'reader', {givenName: 'Vera', orcid: ID1, orcidIsVerified: true}), user(`${t}v3`, 'reader', {givenName: 'Vera', orcid: ID1, orcidIsVerified: true}), user(`${t}u1`, 'author', {givenName: 'Ulf', orcid: ID1, orcidIsVerified: false}), user(`${t}n1`, 'author', {givenName: 'Nia'})]});
        await mk(M, {orcid: {apiType: 'memberSandbox'}, users: [user(`${M}n1`, 'author')]}); await mk(F, {users: [user(`${F}v1`, 'author', {orcid: ID1, orcidIsVerified: true})]});
        const page = await B();
        for (const [who, u] of [...LEVELS.map((r, i) => [r, `${t}l${i}`]), ['siteAdmin', 'admin']]) await step(`level ${who}`, async () => {
            await enter(page, u, t); const b = await identity(page, t, `level-${who}`); const f = idForm(page);
            const connect = await orcid(page, connectBtn(f), null); const about = await orcid(page, aboutLink(f), null);
            return {block: b, connect, about, still: await f.isVisible()};
        });
        await step('site-level profile', async () => { const r = await page.goto(app.url('/index.php/index/en/user/profile')); await idForm(page).waitFor({timeout: T}).catch(() => {}); await idle(page); await snap(page, 'site-level'); return {status: r && r.status(), at: rel(page.url()), form: await idForm(page).count(), block: (await idForm(page).count()) ? (await block(page)).present : null}; });
        await step('member API', async () => { await enter(page, `${M}n1`, M); await identity(page, M); return orcid(page, connectBtn(idForm(page)), null); });
        await step('ORCID off, verified iD', async () => { await enter(page, `${F}v1`, F); return identity(page, F, 'off-verified'); });
        await step('verified', async () => { await enter(page, `${t}v1`, t); return {block: await identity(page, t, 'verified'), stored: userOrcid(`${t}v1`)}; });
        await step('verified, Delete, Cancel', async () => { const r = await askDelete(page, 'Cancel', 'delete'); return {...r, reload: await identity(page, t), stored: userOrcid(`${t}v1`)}; });
        await step('verified, Delete, OK', async () => { const r = await askDelete(page, 'OK', 'delete'); return {...r, reload: await identity(page, t, 'delete-OK-reload'), stored: userOrcid(`${t}v1`)}; });
        await step('unsaved change, Delete, OK', async () => { await enter(page, `${t}v2`, t); await identity(page, t); await idForm(page).locator('input[name^="givenName"]').first().fill('VeraChanged'); await page.keyboard.press('Tab'); const d = DIALOGS.length; const r = await askDelete(page, 'OK', 'delete-unsaved'); return {...r, asked: DIALOGS.slice(d), reload: (await identity(page, t)).givenName, storedName: userName(`${t}v2`)}; });
        await step('given name emptied, Delete, OK', async () => { await enter(page, `${t}v3`, t); await identity(page, t); await idForm(page).locator('input[name^="givenName"]').first().fill(''); await page.keyboard.press('Tab'); const r = await askDelete(page, 'OK', 'delete-emptied'); return {...r, reload: await identity(page, t, 'delete-emptied-reload'), stored: userOrcid(`${t}v3`), storedName: userName(`${t}v3`)}; });
        await step('unauthenticated', async () => { await enter(page, `${t}u1`, t); return {block: await identity(page, t, 'unauthenticated'), button: await orcid(page, connectBtn(idForm(page)), null), about: await orcid(page, aboutLink(idForm(page)), null), stored: userOrcid(`${t}u1`)}; });
        await step('unauthenticated, Save', async () => { await idForm(page).getByRole('button', {name: 'Save', exact: true}).click(); await idle(page); await sleep(1000); const s = await snap(page, 'unauthenticated-saved'); return {notices: s.notices, block: await block(page), reload: await identity(page, t), stored: userOrcid(`${t}u1`)}; });
        await step('unsaved change, other tab, then away', async () => {
            await enter(page, `${t}n1`, t); await identity(page, t); await idForm(page).locator('input[name^="givenName"]').first().fill('NiaChanged'); await page.keyboard.press('Tab');
            let d = DIALOGS.length; await page.locator('#profileTabs').getByRole('tab', {name: /Contact/}).first().click(); await idle(page); await sleep(800); const onTab = DIALOGS.slice(d);
            await identity(page, t); await idForm(page).locator('input[name^="givenName"]').first().fill('NiaChanged'); await page.keyboard.press('Tab'); d = DIALOGS.length; await page.goto(app.url(`/index.php/${t}/en/about`)); await idle(page);
            return {onTab, onLeave: DIALOGS.slice(d), stored: userName(`${t}n1`)};
        });
        for (const [who, u, a] of [['noid', 'n1', 'authorize'], ['noid', 'n1', 'deny'], ['unauthenticated', 'u1', 'authorize'], ['unauthenticated', 'u1', 'deny']]) await step(`ORCID out of reach, ${who}, ${a}`, async () => { await enter(page, `${t}${u}`, t); await identity(page, t); const was = userOrcid(`${t}${u}`); const r = await orcid(page, connectBtn(idForm(page)), a, `unreachable-${who}-${a}`); return {...r, block: await block(page), was, stored: userOrcid(`${t}${u}`)}; });
        await loc(page, 'Identity tab: connect / authorize button', connectBtn(idForm(page)));
        await loc(page, 'Identity tab: "What is ORCID?"', aboutLink(idForm(page)));
    });

    // ==================================================================================================== register
    await run('register', async () => {
        const t = tag('u04v5k2r'); const F = `${t}f`; await mk(t, {orcid: {apiType: 'publicSandbox'}, users: [user(`${t}mg`, 'manager')]}); await mk(F);
        const page = await B();
        await step('the page', async () => { const status = await register(page, t, 'form'); return {status, ...(await regRead(page))}; });
        await step('What is ORCID? over a half-filled form', async () => { await regFill(page, {givenName: 'Typed', email: `typed-${t}@mail.test`, affiliation: 'Typed Place', country: 'DE'}); const p = await orcid(page, aboutLink(reg(page)), null); return {...p, after: await regRead(page)}; });
        for (const a of ['authorize', 'deny']) await step(`ORCID out of reach, ${a}`, async () => { const p = await orcid(page, connectBtn(reg(page)), a, `unreachable-${a}`); return {...p, after: await regRead(page)}; });
        await step('without connecting', async () => { const u = `${t}rg`; await register(page, t); await regFill(page, {givenName: 'Reg', familyName: 'Plain', affiliation: 'PKP', country: 'CA', email: `${u}@mail.test`, username: u, password: `Pass${u}`, password2: `Pass${u}`}); const s = await regSubmit(page, 'without-connecting'); return {...s, block: await identity(page, t, 'without-connecting-identity'), stored: userOrcid(u)}; });
        const other = await B();
        await step('ORCID off', async () => { await register(other, F, 'off'); return regRead(other); });
        await step('site-level page', async () => { const status = await register(other, 'index', 'site-level'); return {status, ...(await regRead(other))}; });
        await loc(other, 'Register page: connect button', connectBtn(reg(other)));
    });

    /** The manager unticks "Enable ORCID functionality" on the context's ORCID tab and saves; the stored rows after it. */
    async function turnOff(page, X) {
        await enter(page, `${X}mg`, X); await page.goto(app.url(`/index.php/${X}/en/management/settings/access`)); await idle(page); await page.locator('#orcidSettings-button').first().click();
        const p = page.locator('#orcidSettings'); await p.locator('[name="orcidEnabled"]').waitFor({timeout: T}); await idle(page); await p.locator('[name="orcidEnabled"]').uncheck(); await p.getByRole('button', {name: 'Save', exact: true}).click(); await idle(page); await sleep(800); await snap(page, 'turned-off');
        return lines(q(`select setting_name || '=' || coalesce(setting_value,'') from ${app.contextTables.settings} where setting_name in ('orcidEnabled','orcidApiType') and ${app.contextTables.id}=(select ${app.contextTables.id} from ${app.contextTables.table} where path=${lit(X)}) order by 1`));
    }

    // ==================================================================================================== pages
    await run('pages', async () => {
        const t = tag('u04v5k2g'); const C = {public: `${t}p`, member: `${t}m`, memberProduction: `${t}r`, never: `${t}o`, memberThenOff: `${t}x`};
        const api = {public: 'publicSandbox', member: 'memberSandbox', memberProduction: 'memberProduction', memberThenOff: 'memberSandbox'};
        for (const [k, p] of Object.entries(C)) await mk(p, {...(api[k] ? {orcid: {apiType: api[k]}} : {}), users: [user(`${p}mg`, 'manager'), user(`${p}au`, 'author', {givenName: 'Ada'}), user(`${p}rd`, 'reader')]});
        const S = {}; for (const k of ['public', 'memberThenOff']) { const s = await app.api.createSubmission({tag: `${C[k]}s`, context: C[k], submitter: `${C[k]}au`, title: `K2 ${k}`, author: {orcid: ID1, orcidIsVerified: k === 'public'}}); s.first = lines(q(`select author_id from authors where publication_id=${s.publicationId} order by author_id`))[0]; S[k] = s; }
        const so = await B(), page = await B();
        await step('turned off on screen', async () => {
            return turnOff(page, C.memberThenOff);
        });
        await step('public, whole', async () => ({about: await read(so, `/index.php/${C.public}/en/orcid/about`, 'about-public'), verify: await read(so, `/index.php/${C.public}/en/orcid/verify`, 'verify-public')}));
        await step('titles beside other pages', async () => { const o = {}; for (const a of ['about', 'login', 'orcid/about', 'orcid/verify', 'orcid/updateScope']) o[a] = (await read(so, `/index.php/${C.public}/en/${a}`)).title; return o; });
        await step('the member sentence', async () => { const o = {}; for (const [k, p] of Object.entries(C)) { const r = await read(so, `/index.php/${p}/en/orcid/about`, `about-${k}`); o[k] = sentence(r); if (k === 'member') o.memberText = r.text; } o.publicknowledge = sentence(await read(so, '/index.php/publicknowledge/en/orcid/about', 'about-publicknowledge')); return o; });
        await step('links of the page', async () => { const r = await read(so, `/index.php/${C.member}/en/orcid/about`); const o = {all: r.links}; await so.locator('.cmp_breadcrumbs a').first().click(); await idle(so); o.home = rel(so.url()); return o; });
        await step('icon with the outside refused', async () => { const b = await B(); const c = b.context(); await c.unroute(ORCID_SITE); await c.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort('internetdisconnected')); const r = await read(b, `/index.php/${C.public}/en/orcid/about`, 'about-no-outside'); return {img: r.img, outside: r.outside}; });
        for (const [k, qs] of Object.entries({stale: '?token=0123456789abcdef0123456789abcdef&state=1&author_id=1', truncated: '?token=01234', staleDenied: `?token=0123456789abcdef&state=1&author_id=1&${DENIAL}`, alreadyVerified: `?token=k2anytoken&state=${S.public.publicationId}&author_id=${S.public.first}&code=k2code`, otherAuthor: `?token=k2anytoken&state=${S.public.publicationId}&author_id=99999999&code=k2code`})) await step(`link ${k}`, async () => brief(await read(so, `/index.php/${C.public}/en/orcid/verify${qs}`, `verify-${k}`)));
        await step('link after ORCID was turned off', async () => { q(`insert into author_settings (author_id, locale, setting_name, setting_value) values (${S.memberThenOff.first}, '', 'orcidEmailToken', 'k2offtoken')`); return {...brief(await read(so, `/index.php/${C.memberThenOff}/en/orcid/verify?token=k2offtoken&state=${S.memberThenOff.publicationId}&author_id=${S.memberThenOff.first}&code=k2code`, 'verify-orcid-off')), stored: authorOrcid(S.memberThenOff.first)}; });
        // The emailed link denied (Rule 6b), by a contributor with no iD and by one holding an unauthenticated iD; then used again.
        for (const [k, author] of [['no iD', null], ['unauthenticated iD', {orcid: ID1, orcidIsVerified: false}]]) await step(`emailed link denied, ${k}`, async () => {
            const n = k.split(' ')[0]; const s = await app.api.createSubmission({tag: `${C.public}${n}`, context: C.public, submitter: `${C.public}au`, title: `K2 denied ${n}`, ...(author ? {author} : {})}); const a = lines(q(`select author_id from authors where publication_id=${s.publicationId} order by author_id`))[0];
            q(`insert into author_settings (author_id, locale, setting_name, setting_value) values (${a}, '', 'orcidEmailToken', 'k2deny${n}')`); const was = authorOrcid(a); const link = `/index.php/${C.public}/en/orcid/verify?token=k2deny${n}&state=${s.publicationId}&author_id=${a}`;
            const denied = brief(await read(so, `${link}&${DENIAL}`, `denied-${n}`)); const stored = authorOrcid(a); return {was, denied, stored, again: brief(await read(so, `${link}&code=k2code`, `denied-${n}-again`))};
        });
        // What the other languages' pages hold: the icon's address, and whether anything still answers there; how many carry the contact line.
        await step('translations', async () => {
            const dir = path.join(REPO, 'checkouts/stable-3_5_0', app.name, 'lib/pkp/locale'); const icons = {}; const contact = [];
            const po = (file, id) => { const m = fs.readFileSync(file, 'utf8').replace(/^#.*\n/gm, '').match(new RegExp(`msgid "${id.replace(/\./g, '\\.')}"\\nmsgstr ((?:"(?:[^"\\\\]|\\\\.)*"\\n?)+)`)); return m ? m[1].split('\n').filter(Boolean).map((l) => JSON.parse(l.trim().replace(/\t/g, ' '))).join('') : ''; };
            for (const l of fs.readdirSync(dir)) { const file = path.join(dir, l, 'user.po'); if (!fs.existsSync(file)) continue; const m = po(file, 'orcid.about.display').match(/src\s*=\s*"([^"]+)"/); if (m) (icons[m[1]] = icons[m[1]] || []).push(l); if (po(file, 'orcid.failure.contact')) contact.push(l); }
            const o = {contact: contact.length, icons: {}}; for (const [u, l] of Object.entries(icons)) { const r = await fetch(u).catch((e) => ({status: String(e.message)})); o.icons[u] = `${r.status}: ${l.join(' ')}`; } return o;
        });
        // A14's address as the "Requesting updated ORCID record access" email carries it (the emails themselves: K4).
        for (const [k, tail] of [['deny', DENIAL], ['authorize', 'code=k2code']]) await step(`scope update link, ${k}`, async () => brief(await read(so, `/index.php/${C.public}/en/orcid/updateScope?token=k2typed&itemId=${S.public.publicationId}&itemType=work&userId=${S.public.first}&userIdType=author&${tail}`, `scope-${k}`)));
        const SITE = {about: 'orcid/about', verify: 'orcid/verify', verifyStale: 'orcid/verify?token=0123456789abcdef&state=1&author_id=1', verifyDenied: `orcid/verify?token=01234&state=1&author_id=1&${DENIAL}`, updateScope: 'orcid/updateScope'};
        const siteRead = async (p, who) => { const o = {}; for (const [k, a] of Object.entries(SITE)) o[k] = brief(await read(p, `/index.php/index/en/${a}`, `site-${k}-${who}`)); return o; };
        await step('site level, signed out', () => siteRead(so, 'out'));
        for (const [who, u, ctx] of [['manager', `${C.public}mg`, C.public], ['author', `${C.public}au`, C.public], ['reader', `${C.public}rd`, C.public], ['admin', 'admin', C.public]]) await step(`signed in, ${who}`, async () => { await enter(page, u, ctx); const o = {about: brief(await read(page, `/index.php/${C.public}/en/orcid/about`, `about-as-${who}`)), verify: brief(await read(page, `/index.php/${C.public}/en/orcid/verify`, `verify-as-${who}`))}; if (['admin', 'author'].includes(who)) o.site = await siteRead(page, who); return o; });
    });

    // ==================================================================================================== off
    await run('off', async () => {
        const t = tag('u04v5k2o'); const P = {deny: ['a1', 'Dee', 'Denies'], authorize: ['a2', 'Cora', 'Control']};
        await mk(t, {orcid: {apiType: 'publicSandbox'}, users: [user(`${t}mg`, 'manager'), ...Object.values(P).map(([u, g, f]) => user(`${t}${u}`, 'author', {givenName: g, familyName: f}))]});
        const L = {}; for (const [k, [u, g, f]] of Object.entries(P)) { const s = await app.api.createSubmission({tag: `${t}${u}s`, context: t, submitter: `${t}${u}`, title: `K2 off ${k}`, submitted: true}); L[k] = {id: s.submissionId, name: `${g} ${f}`, mail: `${t}${u}@mail.test`, author: lines(q(`select author_id from authors where publication_id=${s.publicationId} order by author_id`))[0]}; }
        const mg = await B(); const since = new Date(); await enter(mg, `${t}mg`, t);
        for (const [k, l] of Object.entries(L)) await step(`request ${k}`, async () => { const modal = await WALK.openContributorEditor(mg, {...app, contextPath: t}, l.id, l.name); return (await WALK.requestVerification(mg, modal)).request; });
        await drainJobs(app, {passes: 2});
        const v = await B(); for (const [k, l] of Object.entries(L)) await step(`email ${k}`, async () => { const m = await WALK.readAuthorizationLink(v, app, l.mail, since); l.link = m && m.authorization; return {link: l.link ? l.link.replace(/token(=|%3D)[^&%]+/, 'token$1…') : null, stored: authorOrcid(l.author)}; });
        await step('turned off on screen', () => turnOff(mg, t));
        const land = async (k, answer, name) => { const l = L[k]; const was = authorOrcid(l.author); await v.goto(l.link); const [r] = await Promise.all([v.waitForResponse((x) => /\/orcid\/verify/.test(x.url()), {timeout: T}), v.locator(`#${answer}`).click()]); await idle(v); const s = await snap(v, name); return {status: r.status(), returned: rel(r.url()).replace(/token=[^&]+/, 'token=…'), title: s.title, text: flat(await v.locator('.page_message').innerText().catch(() => null), 500), was, stored: authorOrcid(l.author)}; };
        await step('denied after ORCID was turned off', () => land('deny', 'deny', 'denied'));
        await step('authorized after ORCID was turned off', () => land('authorize', 'authorize', 'authorized'));
        await step('the denied link used again', () => land('deny', 'authorize', 'denied-again'));
    });

    // ==================================================================================================== stub
    await run('stub', async () => {
        process.env.PHP_INI_SCAN_DIR = `:${STUB_DIR}/php`; // for drainJobs()' own PHP
        const configFile = path.resolve(REPO, app.configFile); const original = fs.readFileSync(configFile, 'utf8');
        const port = 8670 + ['ojs', 'omp', 'ops'].indexOf(app.name); const jsonFile = outFile('orcid-requests.jsonl'); fs.writeFileSync(jsonFile, '');
        const restore = () => { if (fs.readFileSync(configFile, 'utf8') !== original) fs.writeFileSync(configFile, original); };
        const stub = spawn(process.execPath, [path.join(__dirname, 'orcid-stub.js'), '--dir', STUB_DIR, '--port', String(port), '--json', jsonFile], {stdio: ['ignore', 'pipe', 'pipe']});
        process.on('exit', () => { restore(); stub.kill(); }); for (const g of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(g, () => { restore(); stub.kill(); process.exit(130); });
        try {
            await new Promise((ok, no) => { stub.stdout.on('data', (d) => /listening/.test(String(d)) && ok()); stub.stderr.on('data', (d) => no(new Error(flat(String(d), 300)))); setTimeout(() => no(new Error('the stand-in did not start')), 15_000).unref(); });
            const set = async (o) => { await fetch(`http://127.0.0.1:${port}/__stub/answer?${new URLSearchParams({token: 'ok', record: 'full', orcid: N1, ...o})}`); };
            const got = (n = 0) => lines(fs.readFileSync(jsonFile, 'utf8')).map((l) => JSON.parse(l)).slice(n).map((x) => `${x.method} ${x.host}${x.path} ${x.status} [${x.fields ? x.fields.join(',') : ''}]${x.token !== undefined ? ` token: ${x.token}` : ''}`);
            const t = tag('u04v5k2s'); const M = `${t}m`;
            const people = ['ok', 'typed', 'deny', 'refused', 'fail', 'second'];
            await mk(t, {orcid: {apiType: 'publicSandbox'}, users: [user(`${t}mg`, 'manager'), ...people.map((p) => user(`${t}${p}`, 'reader', {givenName: 'Nia'})), user(`${t}v`, 'author', {givenName: 'Vera', orcid: ID1, orcidIsVerified: true}), ...['same', 'other', 'udeny'].map((p) => user(`${t}${p}`, 'author', {givenName: 'Ulf', orcid: ID1, orcidIsVerified: false})), user(`${t}a1`, 'author', {givenName: 'Ava', familyName: 'Public'}), user(`${t}a2`, 'author', {givenName: 'Ann', familyName: 'Holder'})]});
            await mk(M, {orcid: {apiType: 'memberSandbox'}, ...(isOJS ? {issues: [{volume: 1, number: '1', year: 2026, published: true}]} : {}), users: [user(`${M}mg`, 'manager'), user(`${M}b1`, 'author', {givenName: 'Bea', familyName: 'Published'}), user(`${M}b2`, 'author', {givenName: 'Bo', familyName: 'Unpublished'})]});
            const sub = async (ctx, who, name, spec = {}) => { const s = await app.api.createSubmission({tag: `${ctx}${who}s`, context: ctx, submitter: `${ctx}${who}`, title: `K2 ${name}`, submitted: true, ...spec}); return {ctx, who, name, id: s.submissionId, pub: s.publicationId, author: lines(q(`select author_id from authors where publication_id=${s.publicationId} order by author_id`))[0]}; };
            const L = {publicUnpublished: await sub(t, 'a1', 'Ava Public'), unauthHolder: await sub(t, 'a2', 'Ann Holder', {author: {orcid: ID1, orcidIsVerified: false}}), memberPublished: await sub(M, 'b1', 'Bea Published', {published: true, ...(isOJS ? {issue: {volume: 1, number: '1', year: 2026}} : {})}), memberUnpublished: await sub(M, 'b2', 'Bo Unpublished')};
            // the seed's contributor of a published item has no role; the deposit's builder reads it
            q(`update authors set user_group_id=(select ug.user_group_id from user_groups ug where ug.role_id=65536 and ug.context_id=(select s.context_id from submissions s join publications p on p.submission_id=s.submission_id where p.publication_id=authors.publication_id) order by 1 limit 1) where user_group_id is null and publication_id in (${Object.values(L).map((x) => x.pub).join(',')})`);
            const next = original.replace(/^(https?_proxy)\s*=.*$/gm, `$1 = "http://127.0.0.1:${port}"`); fs.writeFileSync(configFile, next); await sleep(1500);
            fact('config', (next.match(/^(https?_proxy|job_runner) = .*$/gm) || []).join('; '));

            // ------------------------------------------------ the profile
            const page = await B();
            const onProfile = async (who, answer, o, name, before) => { await set(o); await enter(page, `${t}${who}`, t); const was = await identity(page, t); if (before) await before(); const n = got().length; const d = DIALOGS.length; const r = await orcid(page, connectBtn(idForm(page)), answer, name); return {was: was.text, ...r, asked: DIALOGS.slice(d), block: await block(page), orcidGot: got(n), reload: await identity(page, t, `${name}-reload`), stored: userOrcid(`${t}${who}`)}; };
            await step('profile, completed', () => onProfile('ok', 'authorize', {}, 'profile-ok'));
            await step('profile, completed over an unsaved change', () => onProfile('typed', 'authorize', {}, 'profile-typed', async () => { await idForm(page).locator('input[name^="givenName"]').first().fill('NiaChanged'); await page.keyboard.press('Tab'); }));
            await step('profile, unauthenticated, completed', () => onProfile('same', 'authorize', {}, 'profile-unauth-same'));
            await step('profile, unauthenticated, completed with another iD', () => onProfile('other', 'authorize', {orcid: N2}, 'profile-unauth-other'));
            await step('profile, denied', () => onProfile('deny', 'deny', {}, 'profile-deny'));
            await step('profile, unauthenticated, denied', () => onProfile('udeny', 'deny', {}, 'profile-unauth-deny'));
            await step('profile, credentials refused', () => onProfile('refused', 'authorize', {token: '401'}, 'profile-refused'));
            await step('profile, ORCID fails', () => onProfile('fail', 'authorize', {token: '500'}, 'profile-500'));
            await step('profile, deleted, token cancelled', async () => { await set({}); await enter(page, `${t}v`, t); await identity(page, t); await drainJobs(app, {passes: 2}); const f = maxFailed(); const n = got().length; const r = await askDelete(page, 'OK', 'profile-delete'); const atOnce = got(n); const d = await drainJobs(app, {passes: 2}); return {...r, stored: userOrcid(`${t}v`), atOnce, afterQueue: got(n), left: d.counts, failed: lines(q(`select ${JOB} from failed_jobs where id > ${f}`))}; });

            // ------------------------------------------------ the registration page
            const visitor = async (name, answer, o, typed, extra) => { const v = await B(); await set(o); await register(v, t); if (typed) await regFill(v, typed); const n = got().length; const r = await orcid(v, connectBtn(reg(v)), answer, name); const after = await regRead(v); const out = {...r, orcidGot: got(n), after}; return extra ? {...out, ...(await extra(v))} : out; };
            const account = (u) => ({username: u, password: `Pass${u}`, password2: `Pass${u}`});
            await step('register, completed, full record', () => visitor('register-full', 'authorize', {email: `${t}full@mail.test`}, null, async (v) => { const u = `${t}full`; await regFill(v, account(u)); const s = await regSubmit(v, 'register-full-submitted'); return {submitted: s, block: await identity(v, t, 'register-full-identity'), stored: userOrcid(u)}; }));
            await step('register, completed, one mistake', () => visitor('register-mistake', 'authorize', {email: `${t}mist@mail.test`}, null, async (v) => {
                const u = `${t}mist`; await regFill(v, {...account(u), password2: 'different-one'}); const s = await regSubmit(v, 'register-mistake-refused'); const again = await regRead(v);
                await regFill(v, account(u)); const s2 = await regSubmit(v, 'register-mistake-submitted'); return {submitted: s, again, corrected: s2, block: await identity(v, t, 'register-mistake-identity'), stored: userOrcid(u)}; }));
            await step('register, completed, sparse record over typed fields', () => visitor('register-sparse', 'authorize', {record: 'sparse'}, {givenName: 'Typed', familyName: 'Visitor', affiliation: 'Typed Place', country: 'DE', email: `typed-${t}@mail.test`}));
            await step('register, record refused', () => visitor('register-norecord', 'authorize', {record: '404'}, {givenName: 'Typed'}));
            await step('register, credentials refused', () => visitor('register-refused', 'authorize', {token: '401'}, {givenName: 'Typed'}));
            await step('register, denied', () => visitor('register-deny', 'deny', {}, {givenName: 'Typed'}));
            await step('register, ORCID fails', () => visitor('register-500', 'authorize', {token: '500'}, {givenName: 'Typed'}));

            // ------------------------------------------------ the emailed link
            await set({});
            const mg = await B(); const since = new Date();
            for (const ctx of [t, M]) { await enter(mg, `${ctx}mg`, ctx); for (const [k, l] of Object.entries(L)) if (l.ctx === ctx && k !== 'unauthHolder') await step(`request ${k}`, async () => { const modal = await WALK.openContributorEditor(mg, {...app, contextPath: ctx}, l.id, l.name); const r = await WALK.requestVerification(mg, modal); return r.request; }); }
            // A contributor already holding an iD is asked by the accepting decision; here the link's token is written directly.
            q(`insert into author_settings (author_id, locale, setting_name, setting_value) values (${L.unauthHolder.author}, '', 'orcidEmailToken', 'k2holder')`);
            await drainJobs(app, {passes: 2});
            for (const [k, l] of Object.entries(L)) await step(`link ${k}`, async () => {
                const v = await B(); let link;
                if (k === 'unauthHolder') { await set({orcid: N2}); link = `https://sandbox.orcid.org/oauth/authorize?redirect_uri=${encodeURIComponent(`http://127.0.0.1/index.php/${t}/orcid/verify?token=k2holder&state=${l.pub}&author_id=${l.author}`)}`; } else { await set({}); const m = await WALK.readAuthorizationLink(v, app, `${l.ctx}${l.who}@mail.test`, since); if (!m) return {email: null}; link = m.authorization; }
                const was = authorOrcid(l.author); const m0 = maxJob(); const land = async (name) => { await v.goto(link); await v.locator('#authorize').click(); await v.waitForURL(/\/orcid\/verify/); const at = Date.now(); await idle(v); const s = await snap(v, name); const box = v.locator('.page_message'); return {at, title: s.title, text: flat(await box.innerText(), 500), icon: await box.locator('.orcid svg').count(), idLink: (await box.locator('.orcid a').count()) ? await box.locator('.orcid a').getAttribute('href') : null}; };
                const n = got().length; const first = await land(`link-${k}`); const queued = orcidJobs(m0); const stored = authorOrcid(l.author);
                await v.waitForURL((u) => !/\/orcid\/verify/.test(u.toString()), {timeout: 20_000}).catch(() => {}); const movedAfter = /orcid\/verify/.test(v.url()) ? null : `${((Date.now() - first.at) / 1000).toFixed(1)} s`; await idle(v);
                const out = {was, title: first.title, text: first.text, icon: first.icon, idLink: first.idLink, orcidGot: got(n), stored, queued, movedAfter, movedTo: rel(v.url()), front: await v.title()};
                const n2 = got().length; const again = await land(`link-${k}-again`); return {...out, again: again.text, againOrcidGot: got(n2)};
            });
        } finally { restore(); stub.kill(); fact('config-restored', fs.readFileSync(configFile, 'utf8') === original); }
    });

    // ==================================================================================================== site
    await run('site', async () => {
        const rows = () => lines(q("select setting_name || '=' || case when setting_name like '%Secret' then '(len ' || length(coalesce(setting_value,'')) || ')' else coalesce(setting_value,'<null>') end from site_settings where setting_name like 'orcid%' order by 1"));
        const start = lines(q("select locale || '|' || setting_name || '|' || coalesce(setting_value,'<null>') from site_settings where setting_name like 'orcid%' order by 1")); fact('rows at the start', rows());
        const page = await B(), so = await B(); await enter(page, 'admin');
        const openSite = async (name) => { await page.goto(app.url('/index.php/index/en/admin/settings')); await idle(page); await page.locator('#setup-button').first().click(); await page.locator('#orcidSiteSettings-button').first().click(); const p = page.locator('#orcidSiteSettings'); await p.locator('[name="orcidEnabled"]').waitFor({timeout: T}); await idle(page); if (name) await snap(page, name); return p; };
        const save = async (p, name) => { await p.getByRole('button', {name: 'Save', exact: true}).click(); await idle(page); await sleep(1000); const s = await snap(page, name); return {status: (await p.locator('.pkpFormPage__status').allInnerTexts()).map((x) => flat(x, 80)), notices: s.notices, rows: rows()}; };
        const reads = async (k) => { const o = {}; for (const [n, a] of Object.entries({about: 'orcid/about', verify: 'orcid/verify', verifyStale: 'orcid/verify?token=0123456789abcdef&state=1&author_id=1', updateScope: 'orcid/updateScope'})) o[n] = brief(await read(so, `/index.php/index/en/${a}`, `${k}-${n}`)); await register(so, 'index', `${k}-register`); o.registerSite = (await regRead(so)).connect; o.journalAbout = brief(await read(so, '/index.php/publicknowledge/en/orcid/about', `${k}-journal-about`)).title; return o; };
        try {
            await step('unticked', () => reads('off'));
            await step('tick', async () => { const p = await openSite(); await p.locator('[name="orcidEnabled"]').check(); await p.locator('[name="orcidApiType"]').selectOption({label: 'Public Sandbox'}); await p.locator('[name="orcidClientId"]').fill('APP-SITEWIDE'); await p.locator('[name="orcidClientSecret"]').fill('site-wide-secret'); return save(p, 'ticked'); });
            await step('ticked', () => reads('on'));
            await step('ticked, admin', async () => ({about: brief(await read(page, '/index.php/index/en/orcid/about', 'on-about-admin')), verify: brief(await read(page, '/index.php/index/en/orcid/verify', 'on-verify-admin'))}));
            await step('ticked, site-level profile', async () => { await page.goto(app.url('/index.php/index/en/user/profile')); await idForm(page).waitFor({timeout: T}); await idle(page); await snap(page, 'on-profile-site'); return {at: rel(page.url()), block: (await block(page)).present}; });
            await step('untick', async () => { const p = await openSite(); await p.locator('[name="orcidEnabled"]').uncheck(); return save(p, 'unticked'); });
            await step('unticked again', () => reads('off-again'));
        } finally {
            // the site's rows as they were found
            q("delete from site_settings where setting_name like 'orcid%'");
            for (const r of start) { const [l, n, ...v] = r.split('|'); const x = v.join('|'); q(`insert into site_settings (locale, setting_name, setting_value) values (${lit(l)}, ${lit(n)}, ${x === '<null>' ? 'null' : lit(x)})`); }
            fact('rows at the end', rows());
        }
    });

    part = 'end';
    note('Identity tab (3.5): form#identityForm; the ORCID block .orcid_container; #connect-orcid-button, #orcid-link, #deleteOrcidButton. "Delete" asks in a page window ("Confirm"), not a browser dialog.');
    note('The ORCID popup: route orcid.org to a page with two links ("Authorize", "Deny") to the redirect_uri and click them; a goto() on the popup drops its opener and the completion script fails for that reason alone.');
    note('Emailed ORCID links carry the first worker\'s port (13000): put app.url() in front of the path, as K2/k2.js does.');
});
