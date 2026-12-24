// U04 on stable-3_5_0, claim check K1 (build-out 2026-12-24): the ORCID settings tabs (Settings › Users & Roles,
// Administration › Site Settings), ORCID off for a context, the French tabs, the Emails settings screen, "Installed
// Plugins", the riders of Rule 15, the request log as the pages write it (v3, first half; v9; v2).
// Spec: lines/stable-3_5_0/docs/specs/U04-orcid-integration.md — Purpose, Actors rows 1-3, the settings Fields, Rules
// 1-4, 14 (the Emails screen), 15-17, "Settings that modify behavior", register A6, A11, A16, A17, OPS1, OPS2, retired A7, A9, A12, OPS3.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U04-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 [PART=access,tab,…] \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U04-stable-3_5_0/K1/k1.js
//   (PROBE_RUN=s2 for the second run; every part seeds its own scratch contexts, tag prefix u04v5k1.)
//   PART=site writes the site record and puts it back in its `finally`: run it under `bin/app-lock.sh exclusive <app>`.
//   PART=single needs ../../U01-stable-3_5_0/K4/lib.js (ownServer(): a copied database on a server of its own, base port
//   + 96 and + 97), in which every context but one is deleted: Site Settings of an install that hosts one context.
// Parts (default: every one but site and single):
//   access   one account per permission level, and signed out, at both tabs' addresses.
//   tab      the context's tab: off, ticked, refused save, left unsaved two ways, saved, every field changed; the
//            four API types and the ORCID addresses each gives; Untick and tick again.
//   off      Rule 4 and v2: profile, registration, contributor form, invitation page, Reviewers table, public pages
//            with ORCID on, off (a "Save" on the contributors meanwhile), on again.
//   log      v3: the lines orcid.log gains from the verify page at "Errors" and at "All".
//   emails   v9: Manage Emails, searched "ORCID"; each row opened; the re-authorization email's subject saved.
//   french   Rule 17: both tabs through "Change Language".
//   plugins  Rule 16: Settings › Website › Plugins, and the site's own list.
//   riders   Rule 15: the send wizard, the accept wizard, the reviewer-suggestion window, "Add Reviewer"; ORCID on and off.
//   site     Rules 2, 2a, 3, A17: the redirect box, the site-wide switch, two contexts under it, and after it.
//   single   A9: the site tab on a one-context install.
// publicknowledge and the roster are read only. No assertions: the script records, the reader judges (k1-<part>-facts).
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, drainJobs, switchLanguage} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's0';
const PARTS = (process.env.PART || 'access,tab,off,log,emails,french,plugins,riders').split(',');
const T = 30_000;
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 600) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/127\.0\.0\.1(:\d+)?/, '');
const VERIFIED = 'https://sandbox.orcid.org/0000-0002-1825-0097';
const OTHER = 'https://sandbox.orcid.org/0000-0001-5109-3700';
const ORCID_SITE = /^https:\/\/([a-z]+\.)*orcid\.org\//;
const REPO = path.resolve(__dirname, '../../../../../../..');

forEachApp(async (app) => {
    const isOPS = app.name === 'ops';
    const {ManageEmailsPage} = require('../../../pages/EmailsPages.js');
    let cur = 'init';
    let part = 'init';
    const log = (...a) => console.log(`[k1 ${RUN} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    const fact = (k, v) => { record(`k1-${part}-facts`, {[k]: v}, {merge: true}); log(`[${app.name} ${part} ${k}]`, JSON.stringify(v).slice(0, 500)); };
    const step = async (k, fn) => { cur = k; let v; try { v = await fn(); } catch (e) { v = {error: flat(e.stack || e.message, 600)}; } fact(k, v === undefined ? null : v); return v; };
    const CR = [], DIALOGS = [];
    const q = (s) => sql(app, s);
    const siteRows = (target = app) => sql(target, "select setting_name || '=' || case when setting_name like '%Secret' then '(len ' || length(coalesce(setting_value,'')) || ')' else coalesce(setting_value,'<null>') end from site_settings where setting_name like 'orcid%' order by 1").split('\n').filter(Boolean);
    const ctxRows = (p) => q(`select setting_name || '=' || case when setting_name like '%Secret' then '(len ' || length(coalesce(setting_value,'')) || ')' else coalesce(setting_value,'<null>') end from ${app.contextTables.settings} where setting_name like 'orcid%' and ${app.contextTables.id} = (select ${app.contextTables.id} from ${app.contextTables.table} where path = '${p}') order by 1`).split('\n').filter(Boolean);
    const user = (u, role, x = {}) => ({username: u, roles: [role], givenName: x.givenName || 'Una', familyName: x.familyName || 'Person', ...x});

    async function browser(target = app, opts) {
        const l = await launch(target, opts);
        l.page.setDefaultTimeout(60_000);
        l.page.context().on('response', (r) => { if (r.status() >= 500 && !/plugin-gallery-grid\/fetch-grid/.test(r.url())) CR.push(`[${part}.${cur}] server ${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 200)}`); });
        const hook = (p) => {
            p.on('pageerror', (e) => CR.push(`[${part}.${cur}] script ${flat(e.message || e, 200)}`));
            p.on('dialog', (d) => { DIALOGS.push(`[${part}.${cur}] ${d.type()}: ${flat(d.message(), 200)}`); d.accept().catch(() => {}); });
        };
        hook(l.page); l.page.context().on('page', hook);
        await l.page.context().route(ORCID_SITE, (route) => {
            const u = new URL(route.request().url());
            if (u.pathname.endsWith('/userStatus.json')) {
                const cb = u.searchParams.get('callback') || '';
                return route.fulfill({status: 200, contentType: 'application/javascript', body: /^[\w$.]+$/.test(cb) ? `${cb}({"loggedIn":false});` : ''});
            }
            return route.fulfill({status: 200, contentType: 'text/html', body: '<!doctype html><title>ORCID stand-in</title><p>stand-in</p>'});
        });
        return l;
    }
    async function snap(page, name) {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), notices: []}; }
        record(`${part}-${name}`, s);
        await shot(page, `${part}-${name}`).catch(() => {});
        return s;
    }
    // A settings panel as data.
    const read = (panel) => panel.evaluate((p) => {
        const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const vis = (e) => e.getClientRects().length > 0;
        const ctl = (c) => ({name: c.name, type: c.type, disabled: c.disabled, value: c.type === 'checkbox' ? c.checked : c.type === 'password' ? `(password, len ${c.value.length})` : c.tagName === 'SELECT' ? txt(c.selectedOptions[0]) : c.value.slice(0, 120), ...(c.tagName === 'SELECT' ? {options: [...c.options].map((o) => o.textContent.trim())} : {}), ...(c.type === 'checkbox' && c.closest('label') ? {label: txt(c.closest('label'))} : {})});
        return {
            fields: [...p.querySelectorAll('.pkpFormField')].filter(vis).map((f) => ({
                label: txt(f.querySelector('.pkpFormFieldLabel, legend')), required: !!f.querySelector('.pkpFormFieldLabel__required'),
                description: txt(f.querySelector('.pkpFormField__description')),
                controls: [...f.querySelectorAll('input, select, textarea')].filter(vis).map(ctl),
                errors: [...f.querySelectorAll('.pkpFieldError')].filter(vis).map(txt),
                ...(f.querySelector('input, select, textarea') ? {} : {text: txt(f)}),
            })),
            save: [...p.querySelectorAll('button')].filter(vis).map((b) => `${txt(b)}${b.disabled ? ' (disabled)' : ''}`).filter(Boolean),
            status: [...p.querySelectorAll('.pkpFormPage__status, .pkpFormErrors')].filter(vis).map(txt).filter(Boolean),
        };
    });
    const F = (panel, name) => panel.locator(`[name="${name}"]`);
    const accessUrl = (ctx, l = 'en') => app.url(`/index.php/${ctx}/${l}/management/settings/access`);
    async function openTab(page, ctx, name, {locale = 'en'} = {}) {
        await page.goto(accessUrl(ctx, locale));
        await idle(page);
        await page.locator('#orcidSettings-button').first().click();
        const panel = page.locator('#orcidSettings');
        await F(panel, 'orcidEnabled').waitFor({timeout: T});
        await idle(page);
        if (name) await snap(page, name);
        return panel;
    }
    async function openSite(page, name, target = app) {
        await page.goto(target.url('/index.php/index/en/admin/settings'));
        await idle(page);
        await page.locator('#setup-button').first().click();
        await page.locator('#orcidSiteSettings-button').first().click();
        const panel = page.locator('#orcidSiteSettings');
        await F(panel, 'orcidEnabled').waitFor({timeout: T});
        await idle(page);
        if (name) await snap(page, name);
        return panel;
    }
    // Press "Save" alone: what was sent, the inline status at once, the notices, the panel settled.
    async function save(page, panel, name) {
        const sent = [];
        const on = (r) => { if (/\/api\/v1\/(contexts\/|site)/.test(r.url()) && r.request().method() !== 'GET') sent.push(r); };
        page.on('response', on);
        await panel.getByRole('button', {name: /^(Save|Enregistrer)$/}).click();
        let status = [];
        for (let i = 0; i < 40; i++) {
            await sleep(150);
            status = (await panel.locator('.pkpFormPage__status, .pkpFormErrors').allInnerTexts().catch(() => [])).map((x) => flat(x, 200)).filter(Boolean);
            if (status.some((x) => /Saved|Please correct/.test(x))) break;
        }
        await idle(page);
        page.off('response', on);
        const s = await snap(page, name);
        const out = {sent: [], statusAtOnce: status, notices: s.notices, after: await read(panel)};
        for (const r of sent) out.sent.push({status: r.status(), body: flat(r.request().postData(), 500).replace(/orcidClientSecret=[^&]*/, 'orcidClientSecret=…'), ...(r.status() >= 400 ? {answer: flat(await r.text().catch(() => ''), 300)} : {})});
        return out;
    }
    const oauth = (a) => { try { const u = new URL(a); return {authorize: `${u.origin}${u.pathname}`, client_id: u.searchParams.get('client_id'), scope: u.searchParams.get('scope'), redirect_uri: (u.searchParams.get('redirect_uri') || '').replace(/token=[^&]*/, 'token=…')}; } catch { return {address: a}; } };
    async function popup(page, control) {
        const [p] = await Promise.all([page.waitForEvent('popup', {timeout: T}), control.click()]);
        for (let i = 0; i < 40 && !ORCID_SITE.test(p.url()); i++) await sleep(250);
        const a = p.url(); await p.close().catch(() => {});
        return oauth(a);
    }
    const orcidLinks = (page, scope = 'body') => page.locator(`${scope} a[href*="orcid"]`).evaluateAll((n) => [...new Set(n.filter((e) => e.getClientRects().length).map((e) => `${e.innerText.replace(/\s+/g, ' ').trim()} -> ${e.getAttribute('href').split('?')[0]}`))]);
    async function profile(page, ctx, name, press = false) {
        await page.goto(app.url(`/index.php/${ctx}/en/user/profile`));
        const f = page.locator('form#identityForm');
        await f.waitFor({timeout: T}); await idle(page);
        await snap(page, name);
        const c = f.locator('.orcid_container');
        const b = f.locator('#connect-orcid-button');
        const out = {block: await c.count(), text: (await c.count()) ? flat(await c.innerText(), 300) : null, visibleOrcidBox: await f.locator('input[name="orcid"]:visible').count(), anyOrcidText: /ORCID/i.test(await f.innerText())};
        if (press && await b.count()) out.popup = await popup(page, b);
        return out;
    }
    async function register(page, ctx, name, press = false) {
        const r = await page.goto(app.url(`/index.php/${ctx}/en/user/register`));
        await idle(page); await snap(page, name);
        const b = page.locator('#connect-orcid-button');
        const out = {status: r && r.status(), form: await page.locator('form#register').count(), button: (await b.count()) ? flat(await b.innerText(), 100) : null, orcidText: /ORCID/i.test(await page.locator('main, body').first().innerText())};
        if (press && await b.count()) out.popup = await popup(page, b);
        return out;
    }
    // Workflow › Publication › Contributors › "Edit" on the named contributor.
    async function contributor(page, ctx, sub, who, name) {
        await page.goto(app.url(`/index.php/${ctx}/en/dashboard/editorial?workflowSubmissionId=${sub.submissionId}`));
        await idle(page);
        const entry = page.locator('[role="dialog"] nav').getByRole('link', {name: 'Contributors', exact: true}).first();
        const group = page.locator('[role="dialog"] nav').getByRole('link', {name: /^(Publication|Preprint)$/}).first();
        await entry.or(group).first().waitFor({timeout: T});
        if (!(await entry.isVisible())) await group.click();
        await entry.click();
        const row = page.locator('.listPanel--contributor li.listPanel__item').filter({hasText: who}).first();
        await row.waitFor({timeout: T}); await idle(page);
        await row.getByRole('button', {name: 'Edit', exact: true}).click();
        const dlg = page.locator('[role="dialog"]:visible').filter({has: page.locator('[id^="contributor-givenName"]')}).last();
        await dlg.locator('[id^="contributor-givenName"]').first().waitFor({timeout: T});
        await idle(page); await sleep(500);
        await snap(page, name);
        const field = dlg.locator('.pkpFormField').filter({has: page.locator('.pkpFormFieldLabel', {hasText: /ORCID/})}).first();
        const labels = (await dlg.locator('.pkpFormFieldLabel').allInnerTexts()).map((x) => flat(x, 60));
        const has = await field.count();
        return {dlg, field, facts: {labels, orcid: has ? {text: flat(await field.innerText(), 400), buttons: (await field.getByRole('button').allInnerTexts()).map((x) => flat(x, 60)), icon: await field.locator('.pkpIcon--inline svg').first().evaluate((el) => { const s = el.querySelector('path, circle'); return s ? getComputedStyle(s).fill : null; }).catch(() => null)} : null}};
    }
    async function requestVerification(page, ctx, sub, who, to, name) {
        const since = new Date();
        const c = await contributor(page, ctx, sub, who, `${name}-form`);
        const btn = c.field.getByRole('button', {name: /^(Request verification|Resend Verification Email)$/}).last();
        const pressed = flat(await btn.innerText(), 60);
        await btn.click();
        const dlg = page.locator('[role="dialog"]:visible').filter({hasText: 'verify their ORCID'}).last();
        await dlg.waitFor({timeout: T});
        const answered = page.waitForResponse((r) => r.url().includes('/orcid/requestAuthorVerification/'), {timeout: T});
        await dlg.getByRole('button', {name: 'Yes', exact: true}).click();
        const r = await answered; await idle(page);
        const s = await snap(page, `${name}-requested`);
        await drainJobs(app);
        const m = await app.mail.find({to, since, timeoutMs: 30_000}).catch((e) => ({error: flat(e.message, 200)}));
        if (m.error) return {pressed, status: r.status(), notices: s.notices, mail: m};
        const full = await app.mail.fullMessage(m.ID);
        const hrefs = [...String(full.HTML || '').matchAll(/href=(["'])([^"']*)\1/g)].map((x) => x[2].replace(/&amp;/g, '&'));
        const auth = hrefs.find((h) => /orcid\.org\/oauth\/authorize/.test(h));
        return {out: {pressed, status: r.status(), notices: s.notices, subject: full.Subject, from: full.From, link: auth ? oauth(auth) : null, about: hrefs.filter((h) => /orcid\/about/.test(h)).map(rel)}, auth};
    }
    const mk = (t, spec = {}) => app.api.createContext({tag: t, ...spec, context: {name: `U04 K1 ${t}`, contactName: 'Paula Contact', contactEmail: `contact-${t}@mail.test`, ...(spec.context || {})}});
    const run = async (p, fn) => { if (!PARTS.includes(p)) return; part = p; cur = 'seed'; const open = []; const B = async (...a) => { const b = await browser(...a); open.push(b); return b.page; }; try { await fn(B); } catch (e) { fact('error', flat(e.stack || e.message, 900)); } finally { for (const b of open) await b.close().catch(() => {}); } };

    // ================================================================================================= access
    await run('access', async (B) => {
        const t = tag('u04v5k1a');
        const roles = [['mg', 'manager'], ...(isOPS ? [] : [['ed', 'editor'], ['pe', 'productionEditor']]), ['se', 'sectionEditor'], ['as', isOPS ? 'editorialBoardMember' : 'copyeditor'], ...(isOPS ? [] : [['rv', 'externalReviewer']]), ...(app.name === 'ojs' ? [['sm', 'subscriptionManager']] : []), ['au', 'author'], ['rd', 'reader']];
        await mk(t, {users: roles.map(([k, r]) => user(`${t}${k}`, r))});
        const page = await B();
        for (const [k, r] of [['out', 'signed out'], ['admin', 'site administrator'], ...roles]) {
            await step(`${k} ${r}`, async () => {
                if (k !== 'out') await signIn(page, k === 'admin' ? 'admin' : `${t}${k}`, k === 'admin' ? {} : {contextPath: t});
                const at = async (url, sel, name) => {
                    const x = await page.goto(app.url(url)); await idle(page);
                    const s = await snap(page, `${k}-${name}`);
                    return {status: x && x.status(), url: rel(page.url()).slice(0, 160), orcidTab: await page.locator(sel).count(), text: flat(s.text && s.text.main, 140)};
                };
                return {journal: await at(`/index.php/${t}/en/management/settings/access`, '#orcidSettings-button', 'journal'), site: await at('/index.php/index/en/admin/settings', '#orcidSiteSettings-button', 'site')};
            });
        }
    });

    // ==================================================================================================== tab
    await run('tab', async (B) => {
        const t = tag('u04v5k1t');
        await mk(t, {users: [user(`${t}mg`, 'manager'), user(`${t}au`, 'author', {givenName: 'Tess'})]});
        const page = await B(), visitor = await B();
        await signIn(page, `${t}mg`, {contextPath: t});
        let panel;
        await step('off', async () => { panel = await openTab(page, t, 'off'); await loc(page, 'journal ORCID tab', page.locator('#orcidSettings-button')); await loc(page, 'journal ORCID panel', panel); return {tabs: (await page.locator('main [role="tab"]').allInnerTexts()).map((x) => flat(x, 60)), rows: ctxRows(t), ...(await read(panel))}; });
        await step('saveUntouched', async () => ({...(await save(page, panel, 'save-untouched')), rows: ctxRows(t)}));
        await step('ticked', async () => { await F(panel, 'orcidEnabled').check(); await sleep(400); await snap(page, 'ticked'); return read(panel); });
        await step('emptySave', async () => ({...(await save(page, panel, 'empty-save')), rows: ctxRows(t)}));
        await step('oneCredential', async () => { await F(panel, 'orcidClientId').fill('APP-ONE'); await sleep(300); const r = await read(panel); return {save: r.save, status: r.status, ...(await panel.getByRole('button', {name: 'Save', exact: true}).isEnabled() ? {then: await save(page, panel, 'one-credential')} : {})}; });
        await step('unsavedTabTrip', async () => {
            await F(panel, 'orcidCity').fill('Unsaved City');
            await page.locator('main').getByRole('tab', {name: 'Roles', exact: true}).click(); await idle(page);
            await page.locator('#orcidSettings-button').click(); await sleep(500);
            await snap(page, 'back-from-tab');
            return {ticked: await F(panel, 'orcidEnabled').isChecked(), city: await F(panel, 'orcidCity').inputValue()};
        });
        await step('unsavedLeave', async () => {
            const d = DIALOGS.length;
            // the side menu's own link to another settings page
            const link = page.locator('nav a[href*="management/settings/context"]').first();
            const seen = await link.isVisible().catch(() => false);
            if (seen) await link.click(); else await page.goto(app.url(`/index.php/${t}/en/management/settings/context`));
            await page.waitForURL(/settings\/context/, {timeout: T}); await idle(page); await sleep(500);
            const s = await snap(page, 'left');
            const left = {byLink: seen, to: rel(page.url()), browserDialogs: DIALOGS.slice(d), pageDialog: flat(s.text && s.text.dialog, 200)};
            panel = await openTab(page, t, 'after-leave');
            return {...left, back: await read(panel), rows: ctxRows(t)};
        });
        const fill = async (o) => { for (const [k, v] of Object.entries(o)) { const c = F(panel, k); if (typeof v === 'boolean') await c.setChecked(v); else if (k === 'orcidApiType' || k === 'orcidLogLevel') await c.selectOption({label: v}); else await c.fill(v); } };
        await step('saved', async () => { await F(panel, 'orcidEnabled').check(); await fill({orcidApiType: 'Public Sandbox', orcidClientId: 'APP-K1', orcidClientSecret: 'k1-secret', orcidCity: 'Burnaby', orcidSendMailToAuthorsOnPublication: true, orcidLogLevel: 'All'}); const s = await save(page, panel, 'saved'); panel = await openTab(page, t, 'saved-reload'); return {...s, reload: await read(panel), rows: ctxRows(t)}; });
        for (const api of ['Public', 'Public Sandbox', 'Member', 'Member Sandbox']) {
            await step(`api ${api}`, async () => {
                const n = api.replace(/ /g, '');
                panel = await openTab(page, t); await fill({orcidApiType: api});
                const s = await save(page, panel, `api-${n}`);
                const out = {save: s.sent.map((x) => x.status), reload: null};
                panel = await openTab(page, t); out.reload = await F(panel, 'orcidApiType').evaluate((e) => e.selectedOptions[0].textContent.trim());
                out.profile = await profile(page, t, `api-${n}-profile`, true);
                out.register = await register(visitor, t, `api-${n}-register`, true);
                await visitor.goto(app.url(`/index.php/${t}/en/orcid/about`)); await idle(visitor); await snap(visitor, `api-${n}-about`);
                out.aboutLinks = await orcidLinks(visitor, 'main, .page');
                out.aboutText = flat(await visitor.locator('.page_message, main').first().innerText(), 900);
                return out;
            });
        }
        await step('untick', async () => { panel = await openTab(page, t); await F(panel, 'orcidEnabled').uncheck(); await sleep(300); const u = await read(panel); const s = await save(page, panel, 'unticked'); panel = await openTab(page, t, 'unticked-reload'); return {unticked: u, ...s, reload: await read(panel), rows: ctxRows(t)}; });
        await step('tickAgain', async () => { await F(panel, 'orcidEnabled').check(); await sleep(300); await snap(page, 'tick-again'); return read(panel); });
        await step('adminOnTab', async () => { await signIn(page, 'admin'); panel = await openTab(page, t, 'admin'); return read(panel); });
    });

    // ==================================================================================================== off
    await run('off', async (B) => {
        const t = tag('u04v5k1o');
        await mk(t, {orcid: {apiType: 'memberSandbox', city: 'Burnaby'}, context: {country: 'CA'}, users: [
            user(`${t}mg`, 'manager'), user(`${t}au`, 'author', {givenName: 'Vera', familyName: 'Verified'}), user(`${t}ua`, 'author', {givenName: 'Ulf', familyName: 'Unproven'}),
            user(`${t}vf`, 'reader', {givenName: 'Vic', orcid: OTHER, orcidIsVerified: true}),
            ...(isOPS ? [] : [user(`${t}r1`, 'externalReviewer', {givenName: 'Rhea', familyName: 'Referee', orcid: VERIFIED, orcidIsVerified: true})]),
        ]});
        const sub = {};
        sub.verified = await app.api.createSubmission({tag: `${t}v`, context: t, submitter: `${t}au`, title: `K1 verified ${t}`, author: {orcid: VERIFIED, orcidIsVerified: true}});
        sub.unauth = await app.api.createSubmission({tag: `${t}u`, context: t, submitter: `${t}ua`, title: `K1 unauth ${t}`, author: {orcid: OTHER, orcidIsVerified: false}});
        sub.pub = await app.api.createSubmission({tag: `${t}p`, context: t, submitter: `${t}au`, title: `K1 published ${t}`, published: true, author: {orcid: VERIFIED, orcidIsVerified: true}});
        if (!isOPS) sub.rev = await app.api.createSubmission({tag: `${t}r`, context: t, submitter: `${t}au`, title: `K1 reviewed ${t}`, decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: `${t}r1`, status: 'completed'}]}]});
        const page = await B(), visitor = await B(), vf = await B();
        await signIn(page, `${t}mg`, {contextPath: t});
        await signIn(vf, `${t}vf`, {contextPath: t});
        const landing = {ojs: 'article', omp: 'catalog/book', ops: 'preprint'}[app.name];
        const stored = () => q(`select a.author_id || ' ' || s.setting_name || '=' || coalesce(s.setting_value,'') from author_settings s join authors a on a.author_id = s.author_id where s.setting_name in ('orcid','orcidIsVerified') and a.publication_id in (${sub.verified.publicationId},${sub.unauth.publicationId}) order by 1`).split('\n').filter(Boolean);
        const look = async (k) => {
            await step(`${k} profile`, async () => ({manager: await profile(page, t, `${k}-profile`), verifiedReader: await profile(vf, t, `${k}-profile-verified`)}));
            await step(`${k} register`, async () => ({journal: await register(visitor, t, `${k}-register`), site: k === 'on' ? await register(visitor, 'index', `${k}-register-site`) : undefined}));
            await step(`${k} contributors`, async () => ({verified: (await contributor(page, t, sub.verified, 'Vera', `${k}-contrib-verified`)).facts, unauth: (await contributor(page, t, sub.unauth, 'Ulf', `${k}-contrib-unauth`)).facts, stored: stored()}));
            await step(`${k} publicPages`, async () => {
                const o = {};
                for (const [n, u] of [['about', 'orcid/about'], ['verify', 'orcid/verify'], ['landing', `${landing}/${app.name === 'ojs' ? 'view/' : app.name === 'ops' ? 'view/' : ''}${sub.pub.submissionId}`]]) {
                    const r = await visitor.goto(app.url(`/index.php/${t}/en/${u}`)); await idle(visitor); const s = await snap(visitor, `${k}-${n}`);
                    o[n] = {status: r && r.status(), text: flat(s.text && s.text.main, 160), links: await orcidLinks(visitor)};
                }
                return o;
            });
            if (!isOPS) await step(`${k} reviewersTable`, async () => {
                await page.goto(app.url(`/index.php/${t}/en/dashboard/editorial?workflowSubmissionId=${sub.rev.submissionId}`)); await idle(page);
                const table = page.locator('[data-cy="reviewer-manager"]').first(); await table.waitFor({timeout: T}); await idle(page);
                const row = table.getByRole('row').filter({hasText: 'Rhea'}).first();
                const text = flat(await row.innerText(), 200);
                await row.getByRole('button', {name: 'More Actions'}).click(); await sleep(500);
                await snap(page, `${k}-reviewers-menu`);
                const icons = await row.locator('svg').count();
                return {row: text, icons, menu: (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 60))};
            });
        };
        await look('on');
        await step('turnOff', async () => { const p = await openTab(page, t); await F(p, 'orcidEnabled').uncheck(); return save(page, p, 'turned-off'); });
        await look('off');
        for (const [k, who] of [['verified', 'Vera'], ['unauth', 'Ulf']]) await step(`saveWhileOff ${k}`, async () => {
            const c = await contributor(page, t, sub[k], who, `while-off-${k}`);
            await c.dlg.locator('input[id^="contributor-familyName"]').first().fill(`Changed${k}`);
            // the seed leaves the required "Country" empty, and an empty one keeps "Save" from sending
            await c.dlg.locator('select[name="country"]').first().selectOption({label: 'Canada'});
            const w = page.waitForResponse((r) => /\/contributors\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
            await c.dlg.getByRole('button', {name: 'Save', exact: true}).click();
            const r = await w; await idle(page); await snap(page, `while-off-${k}-saved`);
            return {status: r.status(), sentKeys: Object.keys((() => { try { return r.request().postDataJSON(); } catch { return Object.fromEntries(new URLSearchParams(r.request().postData() || '')); } })() || {}), stored: stored()};
        });
        await step('turnOn', async () => { const p = await openTab(page, t); await F(p, 'orcidEnabled').check(); await sleep(300); const before = await read(p); return {before, ...(await save(page, p, 'turned-on'))}; });
        await look('again');
    });

    // ==================================================================================================== log
    await run('log', async (B) => {
        const t = tag('u04v5k1l');
        await mk(t, {orcid: {apiType: 'publicSandbox'}, users: [user(`${t}mg`, 'manager'), user(`${t}au`, 'author', {givenName: 'Lea', familyName: 'Logged'}), user(`${t}rd`, 'reader')]});
        const subs = {};
        for (const k of ['Errors', 'All']) subs[k] = await app.api.createSubmission({tag: `${t}${k[0].toLowerCase()}`, context: t, submitter: `${t}au`, title: `K1 log ${k} ${t}`});
        const page = await B(), visitor = await B(), reader = await B();
        await signIn(page, `${t}mg`, {contextPath: t}); await signIn(reader, `${t}rd`, {contextPath: t});
        const dir = path.resolve(REPO, app.root, (fs.readFileSync(path.resolve(REPO, app.configFile), 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1]);
        const f = path.join(dir, 'orcid.log');
        const logs = () => { const o = {}; const walk = (d) => { for (const e of fs.readdirSync(d, {withFileTypes: true})) { if (e.isFile() && /\.log$/.test(e.name)) o[path.join(d, e.name)] = fs.statSync(path.join(d, e.name)).size; else if (e.isDirectory() && /^logs?$/i.test(e.name)) walk(path.join(d, e.name)); } }; walk(dir); return o; };
        // A line is recorded as its level and its opening words only: at "All" the request lines hold values that stay out of every file here.
        const short = (l) => l.replace(/^\S+ \S+ /, '').replace(/(Request (body|headers)[^:]*:).*/, '$1 …').replace(/(Response body:).*/, '$1 …').replace(/(token|code|secret|client_id)=[^&\s]*/gi, '$1=…').slice(0, 200);
        const during = async (fn) => {
            const at = fs.existsSync(f) ? fs.statSync(f).size : 0, l0 = logs();
            const v = await fn(); await sleep(800);
            const lines = fs.existsSync(f) ? fs.readFileSync(f).subarray(at).toString('utf8').split('\n').filter((x) => /^\d{4}-\d\d-\d\d /.test(x)) : [];
            const l1 = logs();
            return {...v, levels: lines.map((x) => x.split(' ')[2]), lines: lines.map(short), otherLogsGrown: Object.keys(l1).filter((x) => x !== f && l1[x] !== l0[x]).map((x) => path.relative(dir, x))};
        };
        const visit = (p, url, name) => async () => { const r = await p.goto(app.url(url)).catch((e) => ({err: e.message})); await idle(p).catch(() => {}); const s = await snap(p, name); return {status: r && r.status ? r.status() : r, text: flat(s.text && s.text.main, 260)}; };
        await step('dir', async () => ({file: path.basename(f), shownOnTab: null}));
        for (const level of ['Errors', 'All']) {
            await step(`${level} saved`, async () => { const p = await openTab(page, t); await F(p, 'orcidLogLevel').selectOption({label: level}); const s = await save(page, p, `${level}-saved`); const p2 = await openTab(page, t, `${level}-reload`); return {sent: s.sent, status: s.statusAtOnce, reload: await F(p2, 'orcidLogLevel').evaluate((e) => e.selectedOptions[0].textContent.trim())}; });
            await step(`${level} noMatch signed out`, () => during(visit(visitor, `/index.php/${t}/orcid/verify?token=none&state=1&author_id=1`, `${level}-nomatch`)));
            await step(`${level} noMatch reader`, () => during(visit(reader, `/index.php/${t}/orcid/verify?token=none&state=1&author_id=1`, `${level}-nomatch-reader`)));
            await step(`${level} about`, () => during(visit(visitor, `/index.php/${t}/orcid/about`, `${level}-about`)));
            await step(`${level} profile`, () => during(() => profile(page, t, `${level}-profile`)));
            let ret = null;
            await step(`${level} request`, () => during(async () => { const r = await requestVerification(page, t, subs[level], 'Lea', `${t}au@mail.test`, `${level}-request`); ret = r.auth ? new URL(r.auth).searchParams.get('redirect_uri').replace(/^https?:\/\/[^/]+/, '') : null; return r.out || r; }));
            if (ret) {
                await step(`${level} returnUnreachable`, () => during(visit(visitor, `${ret}&code=k1notissued`, `${level}-return`)));
                await step(`${level} returnDenied`, () => during(visit(visitor, `${ret}&error=access_denied&error_description=User%20denied%20access`, `${level}-denied`)));
                await step(`${level} returnAfterDeny`, () => during(visit(visitor, `${ret}&code=k1notissued`, `${level}-after-deny`)));
            }
        }
    });

    // ================================================================================================= emails
    await run('emails', async (B) => {
        const t = tag('u04v5k1e');
        await mk(t, {orcid: {}, users: [user(`${t}mg`, 'manager')]});
        const off = `${t}f`; await mk(off, {users: [user(`${off}mg`, 'manager')]});
        const page = await B();
        await signIn(page, `${t}mg`, {contextPath: t});
        const m = new ManageEmailsPage(page, t);
        const open = async (ctx = t) => { await page.goto(app.url(`/index.php/${ctx}/en/management/settings/manageEmails`)); await m.waitForList(); await idle(page); };
        const search = async (w, name) => { await m.search(w); await idle(page); await sleep(800); if (name) await snap(page, name); return {rows: (await m.rowsRead()).map((r) => ({name: r.name, description: r.description, buttons: r.buttons})), noItems: await m.noItems().isVisible().catch(() => false)}; };
        await step('entry', async () => { await page.goto(app.url(`/index.php/${t}/en/management/settings/workflow`)); await idle(page); await page.locator('#emails-button').first().click(); await idle(page); await snap(page, 'workflow-emails'); return {links: await page.locator('main a[href*="manageEmails"]').allInnerTexts()}; });
        await step('list', async () => { await open(); await snap(page, 'list'); return {total: await m.rows().count(), names: await m.rowNames()}; });
        await step('search ORCID', () => search('ORCID', 'search-orcid'));
        await step('search orcid lower', () => search('orcid'));
        await step('search Submission ORCID', () => search('Submission ORCID', 'search-submission'));
        await step('search Requesting', () => search('Requesting', 'search-requesting'));
        await step('search updated', () => search('updated ORCID', 'search-updated'));
        await step('positive control', () => search(isOPS ? 'Discussion' : 'Reviewer', 'search-control'));
        const rows = (await (async () => { await open(); return search('ORCID'); })()).rows;
        for (const [i, r] of rows.entries()) await step(`open ${i} ${r.name}`, async () => {
            await open(); await search('ORCID');
            await m.rows().nth(i).getByRole('button', {name: /^Edit/}).first().click();
            const w = page.locator('[role="dialog"]:visible').last(); await w.waitFor({timeout: T}); await idle(page); await sleep(800);
            const s = await snap(page, `mailable-${i}`);
            const out = {window: flat(s.text && s.text.dialog, 700), buttons: (await w.getByRole('button').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean)};
            const tmpl = w.locator('.listPanel__item').first();
            if (await tmpl.count()) {
                await tmpl.getByRole('button', {name: /^Edit/}).first().click(); await idle(page); await sleep(1200);
                out.templateSnap = flat((await snap(page, `mailable-${i}-template`)).text.dialog, 500);
            }
            const form = page.locator('[role="dialog"]:visible').last();
            const subj = form.locator('input[id*="subject"]').first(); await subj.waitFor({timeout: T});
            out.subject = await subj.inputValue();
            out.body = flat(await page.evaluate(() => { const e = (window.tinymce && window.tinymce.get()) || []; const l = e.filter((x) => x.getContainer() && x.getContainer().offsetParent); return l.length ? l[l.length - 1].getContent({format: 'text'}) : null; }), 900);
            const wanted = `K1 ${i} ${out.subject}`;
            await subj.fill(wanted);
            const w8 = page.waitForResponse((x) => /emailTemplates/.test(x.url()) && x.request().method() !== 'GET', {timeout: T});
            await form.getByRole('button', {name: 'Save', exact: true}).click();
            const x = await w8; out.save = {status: x.status(), url: rel(x.url())};
            await idle(page); await sleep(500); out.afterSave = {notices: (await snap(page, `mailable-${i}-saved`)).notices};
            await open(); await search('ORCID'); await m.rows().nth(i).getByRole('button', {name: /^Edit/}).first().click();
            const w2 = page.locator('[role="dialog"]:visible').last(); await w2.waitFor({timeout: T}); await idle(page); await sleep(800);
            const t2 = w2.locator('.listPanel__item').first(); if (await t2.count()) { await t2.getByRole('button', {name: /^Edit/}).first().click(); await idle(page); await sleep(1000); }
            out.afterReload = await page.locator('[role="dialog"]:visible').last().locator('input[id*="subject"]').first().inputValue();
            await snap(page, `mailable-${i}-reload`);
            out.keyRow = q(`select key || ': ' || subject from email_templates_settings s join email_templates e on e.email_id = s.email_id where setting_name = 'subject' and e.context_id = (select ${app.contextTables.id} from ${app.contextTables.table} where path = '${t}')`.replace("select key || ': ' || subject", "select e.email_key || ': ' || s.setting_value"));
            return out;
        });
        await step('orcid off', async () => { await signIn(page, `${off}mg`, {contextPath: off}); await open(off); return search('ORCID', 'search-orcid-off'); });
        await step('seeded texts', async () => q("select email_key || ' | ' || locale || ' | ' || name || ' | ' || subject from email_templates_default_data where email_key like 'ORCID%' and locale in ('en','fr_CA') order by 1").split('\n'));
    });

    // ================================================================================================= french
    await run('french', async (B) => {
        const t = tag('u04v5k1f');
        await mk(t, {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, orcid: {}, users: [user(`${t}mg`, 'manager')]});
        const page = await B();
        const langs = async () => { await page.locator('[data-cy="app-user-nav"] button').first().click(); await sleep(500); const s = await snap(page, 'user-menu'); const x = flat(await page.locator('[data-cy="app-user-nav"]').innerText(), 300); await page.locator('[data-cy="app-user-nav"] button').first().click().catch(() => {}); return {menu: x, dialog: flat(s.text && s.text.dialog, 200)}; };
        for (const [k, who, sel, url, top] of [['journal', `${t}mg`, '#orcidSettings', `/index.php/${t}/en/management/settings/access`, null], ['site', 'admin', '#orcidSiteSettings', '/index.php/index/en/admin/settings', '#setup-button']]) {
            await signIn(page, who, who === 'admin' ? {} : {contextPath: t});
            for (const l of ['en', 'fr_CA']) await step(`${k} ${l}`, async () => {
                await page.goto(app.url(url)); await idle(page);
                const out = {};
                if (l !== 'en') { out.menu = await langs().catch((e) => flat(e.message, 200)); await switchLanguage(page, l); await idle(page); if (!page.url().includes(l)) { await page.goto(app.url(url.replace('/en/', `/${l}/`))); await idle(page); } }
                out.url = rel(page.url());
                if (top) await page.locator(top).first().click();
                const b = page.locator(`${sel}-button`).first(); out.tab = flat(await b.innerText(), 80);
                await b.click(); const p = page.locator(sel); await F(p, 'orcidEnabled').waitFor({timeout: T}); await idle(page);
                out.siblings = (await page.locator('main [role="tab"]:visible').allInnerTexts()).map((x) => flat(x, 60));
                await snap(page, `${k}-${l}`);
                if (!(await F(p, 'orcidEnabled').isChecked())) { await F(p, 'orcidEnabled').check(); await sleep(400); await snap(page, `${k}-${l}-ticked`); }
                const r = await read(p); out.labels = r.fields.map((f) => f.label || f.text).map((x) => flat(x, 200)); out.boxes = r.fields.flatMap((f) => f.controls).map((c) => c.label).filter(Boolean);
                out.raw = [...new Set((await p.innerText()).match(/##[^#\s]+##/g) || [])];
                return out;
            });
            if (k === 'site') await step('site rows after', async () => siteRows());
            await page.goto(app.url(url)); await idle(page);
        }
    });

    // ================================================================================================ plugins
    await run('plugins', async (B) => {
        const t = tag('u04v5k1p');
        await mk(t, {orcid: {}, users: [user(`${t}mg`, 'manager')]});
        const page = await B();
        for (const [k, who, url, sel] of [['journal', `${t}mg`, `/index.php/${t}/en/management/settings/website`, '#plugins-button'], ['site', 'admin', '/index.php/index/en/admin/settings', '#plugins-button, #sitePlugins-button']]) await step(k, async () => {
            await signIn(page, who, who === 'admin' ? {} : {contextPath: t});
            await page.goto(app.url(url)); await idle(page);
            await page.locator(sel).first().click(); await idle(page);
            await page.locator('tr.gridRow:visible').first().waitFor({timeout: T}); await idle(page);
            await snap(page, k);
            const rows = (await page.locator('tr.gridRow').evaluateAll((n) => n.filter((e) => e.getClientRects().length).map((e) => { const c = e.querySelector('td'); return (c ? c.innerText : e.innerText).replace(/\s+/g, ' ').trim().slice(0, 80); })));
            return {tabs: (await page.locator('main [role="tab"]:visible').allInnerTexts()).map((x) => flat(x, 60)), categories: (await page.locator('tr.category:visible').allInnerTexts()).map((x) => flat(x, 60)), count: rows.length, rows, orcid: rows.filter((x) => /orcid/i.test(x)), orcidAnywhere: /orcid/i.test(await page.locator('main').innerText())};
        });
    });

    // ================================================================================================= riders
    await run('riders', async (B) => {
        const t = tag('u04v5k1r');
        for (const [k, on] of [['n', true], ['f', false]]) {
            const c = `${t}${k}`;
            await mk(c, {...(on ? {orcid: {}} : {}), ...(isOPS ? {} : {review: {reviewerSuggestionEnabled: true}}), users: [user(`${c}mg`, 'manager'), user(`${c}au`, 'author'),
                ...(isOPS ? [] : [user(`${c}rv`, 'externalReviewer', {givenName: 'Vida', familyName: 'Solid', orcid: VERIFIED, orcidIsVerified: true}), user(`${c}ru`, 'externalReviewer', {givenName: 'Hugo', familyName: 'Hollow', orcid: OTHER, orcidIsVerified: false}), user(`${c}rn`, 'externalReviewer', {givenName: 'Nora', familyName: 'Noid'})])]});
            const page = await B();
            await step(`${k} invitation`, async () => {
                const X = {}; const email = `inv-${c}@mail.test`;
                await signIn(page, `${c}mg`, {contextPath: c});
                await page.goto(app.url(`/index.php/${c}/en/management/settings/access`)); await idle(page);
                await page.getByRole('button', {name: 'Invite to a role'}).click();
                await page.getByLabel(/Search for a user by email address/).fill(email);
                await page.getByRole('button', {name: 'Search User', exact: true}).click();
                await page.getByRole('heading', {name: /Enter details/}).waitFor({timeout: T}); await idle(page); await sleep(800);
                const s = await snap(page, `${k}-details`);
                X.detailsOrcid = String((s.text && s.text.main) || '').split('\n').filter((l) => /ORCID/i.test(l)).map((l) => flat(l, 300));
                await page.getByLabel(/^Given Name/).first().fill('Ivy');
                const row = page.getByRole('row').filter({has: page.getByLabel(/^Select a new role/)}).last();
                await row.getByLabel(/^Select a new role/).selectOption({label: 'Author'});
                const d = new Date(), pad = (n) => String(n).padStart(2, '0');
                await row.getByRole('textbox').first().fill(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
                await row.getByRole('combobox').last().selectOption({index: 1}).catch(() => {});
                await page.getByRole('button', {name: 'Save And Continue'}).click();
                await page.getByLabel(/^Subject/).first().waitFor({timeout: T}); await idle(page);
                const since = new Date();
                await page.getByRole('button', {name: 'Invite user to the role'}).click();
                await page.getByRole('dialog').filter({hasText: 'Invitation Sent'}).waitFor({timeout: T});
                await drainJobs(app);
                const m = await app.mail.find({to: email, since, timeoutMs: 30_000}); const full = await app.mail.fullMessage(m.ID);
                const accept = (String(full.HTML).match(/href=['"]([^'"]*\/invitation\/accept\?[^'"]+)['"]/i) || [])[1];
                const v = await B();
                await v.goto(app.url(accept.replace(/&amp;/g, '&').replace(/^https?:\/\/[^/]+/, ''))); await idle(v); await sleep(1500);
                const sv = await snap(v, `${k}-accept`);
                X.accept = flat(sv.text && sv.text.main, 700); X.buttons = (await v.locator('main').getByRole('button').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean);
                if (await v.getByRole('button', {name: /Skip ORCID/i}).count()) { await v.getByRole('button', {name: /Skip ORCID/i}).first().click(); await idle(v); await sleep(800); X.afterSkip = flat((await snap(v, `${k}-accept-skipped`)).text.main, 300); }
                return X;
            });
            if (isOPS) continue;
            await step(`${k} suggestion`, async () => {
                const RS = require('../../../pages/ReviewerSuggestionPages.js');
                const dr = await app.api.createSubmission({tag: `${c}d`, context: c, submitter: `${c}au`, submitted: false});
                await signIn(page, `${c}au`, {contextPath: c});
                await page.goto(app.url(`/index.php/${c}/en/submission?id=${dr.submissionId}`)); await idle(page); await sleep(800);
                const st = new RS.ReviewerSuggestionStep(page);
                for (let i = 0; i < 7 && !(await st.addButton().isVisible().catch(() => false)); i++) { await page.getByRole('button', {name: 'Continue', exact: true}).first().click(); await sleep(1200); await idle(page); }
                const w = await st.openAdd(); await idle(page); await sleep(500); await snap(page, `${k}-suggestion`);
                const X = {labels: (await w.dialog().locator('.pkpFormFieldLabel').allInnerTexts()).map((x) => flat(x, 60)), box: await w.orcid().count()};
                if (X.box) {
                    X.controls = await w.orcid().first().evaluate((e) => ({tag: e.tagName, type: e.type, label: e.closest('.pkpFormField').innerText.replace(/\s+/g, ' ').trim(), buttons: e.closest('.pkpFormField').querySelectorAll('button').length}));
                    await w.fill({givenName: 'Sam', familyName: 'Suggest', email: `sug-${c}@mail.test`, affiliation: 'PKP', reason: 'Knows the field.', orcid: '0000-0002-1825-0097'});
                    // a bare iD first: what the window answers, then the full address
                    const bare = page.waitForResponse((x) => /reviewers\/suggestions/.test(x.url()) && x.request().method() !== 'GET', {timeout: 8000}).catch(() => null);
                    await w.dialog().getByRole('button', {name: 'Save', exact: true}).click(); const b = await bare; await idle(page); await sleep(500);
                    const bs = await snap(page, `${k}-suggestion-bare`);
                    X.bare = {status: b && b.status(), errors: (await page.locator('.pkpFieldError:visible, .pkpFormField__error:visible').allInnerTexts()).map((y) => flat(y, 200)), notices: bs.notices, open: await w.dialog().isVisible()};
                    await w.orcid().first().fill(VERIFIED); await sleep(300);
                    const r = page.waitForResponse((x) => /reviewers\/suggestions/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null);
                    await w.dialog().getByRole('button', {name: 'Save', exact: true}).click(); const x = await r; await idle(page); await sleep(500);
                    const s = await snap(page, `${k}-suggestion-saved`);
                    X.save = {status: x && x.status(), errors: (await page.locator('.pkpFieldError:visible').allInnerTexts()).map((y) => flat(y, 160)), notices: s.notices};
                }
                return X;
            });
            await step(`${k} reviewers`, async () => {
                const s = await app.api.createSubmission({tag: `${c}s`, context: c, submitter: `${c}au`, decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: `${c}ru`, status: 'accepted'}, {username: `${c}rv`, status: 'accepted'}]}]});
                await signIn(page, `${c}mg`, {contextPath: c});
                await page.goto(app.url(`/index.php/${c}/en/dashboard/editorial?workflowSubmissionId=${s.submissionId}`)); await idle(page);
                const table = page.locator('[data-cy="reviewer-manager"]').first(); await table.waitFor({timeout: T}); await idle(page);
                await snap(page, `${k}-reviewers-table`);
                const out = {table: await table.getByRole('row').evaluateAll((n) => n.map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 160), links: [...e.querySelectorAll('a')].map((a) => a.getAttribute('href')), icons: [...e.querySelectorAll('svg')].map((g) => { const p = g.querySelector('path, circle'); return p ? getComputedStyle(p).fill : null; })})))};
                await page.getByRole('button', {name: 'Add Reviewer', exact: true}).first().click();
                const list = page.locator('.listPanel--selectReviewer, .listPanel').filter({hasText: 'Nora'}).last(); await list.waitFor({timeout: T}); await idle(page); await sleep(500);
                await snap(page, `${k}-add-reviewer`);
                out.list = await list.locator('li.listPanel__item, .listPanel__item').evaluateAll((n) => n.map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 220), icons: [...e.querySelectorAll('svg')].map((g) => { const p = g.querySelector('path, circle'); return p ? getComputedStyle(p).fill : null; }), orcid: [...e.querySelectorAll('a[href*="orcid"]')].map((a) => `${a.innerText.trim()} -> ${a.getAttribute('href')}`)})));
                return out;
            });
        }
    });

    // =================================================================================================== site
    await run('site', async (B) => {
        const t = tag('u04v5k1s'); const A = `${t}a`, Z = `${t}b`;
        await mk(A, {orcid: {apiType: 'memberSandbox', clientId: 'APP-JOURNALOWN', clientSecret: 'journal-own-secret', city: 'Burnaby'}, users: [user(`${A}mg`, 'manager'), user(`${A}au`, 'author', {givenName: 'Sita'})]});
        await mk(Z, {users: [user(`${Z}mg`, 'manager'), user(`${Z}au`, 'author', {givenName: 'Zora'})]});
        const sA = await app.api.createSubmission({tag: `${A}s`, context: A, submitter: `${A}au`, title: `K1 site ${A}`});
        const sZ = await app.api.createSubmission({tag: `${Z}s`, context: Z, submitter: `${Z}au`, title: `K1 site ${Z}`});
        const page = await B(), ma = await B(), mz = await B(), visitor = await B();
        const start = siteRows(); fact('rows start', start);
        const addresses = async (k) => ({profile: (await profile(ma, A, `${k}-profile`, true)).popup, register: (await register(visitor, A, `${k}-register`, true)).popup, mail: await requestVerification(ma, A, sA, 'Sita', `${A}au@mail.test`, `${k}-mail`).then((r) => r.out || r)});
        try {
            await signIn(page, 'admin'); await signIn(ma, `${A}mg`, {contextPath: A}); await signIn(mz, `${Z}mg`, {contextPath: Z});
            let p;
            await step('untouched', async () => { p = await openSite(page, 'untouched'); return {topTabs: (await page.locator('main [role="tab"]:visible').allInnerTexts()).map((x) => flat(x, 60)), sideTabs: (await page.locator('#setup [role="tab"]:visible').allInnerTexts()).map((x) => flat(x, 60)), ...(await read(p))}; });
            await step('addresses none', () => addresses('none'));
            await step('unsaved', async () => {
                await F(p, 'orcidEnabled').check(); await F(p, 'orcidCustomRedirectBaseUrl').fill('https://unsaved.example/'); await sleep(300); const ticked = await read(p); await snap(page, 'ticked');
                await page.locator('#setup [role="tab"]:visible').nth(1).click(); await sleep(500); await page.locator('#orcidSiteSettings-button').click(); await sleep(400);
                const back = {ticked: await F(p, 'orcidEnabled').isChecked(), redirect: await F(p, 'orcidCustomRedirectBaseUrl').inputValue()};
                const d = DIALOGS.length; await page.goto(app.url('/index.php/index/en/admin')); await idle(page);
                p = await openSite(page, 'after-leave'); return {ticked, back, dialogs: DIALOGS.slice(d), after: await read(p), rows: siteRows()};
            });
            await step('emptyCredentials', async () => { await F(p, 'orcidEnabled').check(); await F(p, 'orcidClientId').fill(''); await F(p, 'orcidClientSecret').fill(''); await sleep(200); return {...(await save(page, p, 'empty-credentials')), rows: siteRows()}; });
            for (const [k, v] of [['notaurl', 'not a url'], ['nohttp', 'example.com'], ['ftp', 'ftp://example.com/'], ['path', 'https://example.com/journals/'], ['noslash', 'https://example.com'], ['slash', 'https://example.com/'], ['empty', '']]) await step(`redirect ${k}`, async () => {
                p = await openSite(page); await F(p, 'orcidCustomRedirectBaseUrl').fill(v);
                const s = await save(page, p, `redirect-${k}`); const rows = siteRows();
                p = await openSite(page, `redirect-${k}-reload`); const box = await F(p, 'orcidCustomRedirectBaseUrl').inputValue();
                const out = {...s, rows, box};
                if (k === 'noslash') { const j = await openTab(ma, A, 'redirect-journal'); const r = await read(j); out.journalTab = {fields: r.fields.map((f) => [flat(f.label, 40), f.controls.map((c) => c.disabled)]), note: r.fields.some((f) => /configured globally/.test(f.description || f.text || ''))}; }
                if (['ftp', 'path'].includes(k)) out.addresses = {profile: (await profile(ma, A, `redirect-${k}-profile`, true)).popup};
                if (['noslash', 'slash', 'empty'].includes(k)) out.addresses = await addresses(`redirect-${k}`);
                return out;
            });
            await step('wide on', async () => {
                p = await openSite(page); await F(p, 'orcidEnabled').check(); await sleep(200);
                await F(p, 'orcidApiType').selectOption({label: 'Public Sandbox'}); await F(p, 'orcidClientId').fill('APP-SITEWIDE'); await F(p, 'orcidClientSecret').fill('site-wide-secret'); await F(p, 'orcidCustomRedirectBaseUrl').fill('https://example.com');
                const s = await save(page, p, 'wide-on'); p = await openSite(page, 'wide-on-reload'); return {...s, rows: siteRows(), reload: await read(p)};
            });
            await step('wide journalA', async () => { const j = await openTab(ma, A, 'wide-journalA'); return read(j); });
            await step('wide journalA save', async () => { const j = ma.locator('#orcidSettings'); await F(j, 'orcidCity').fill('Surrey'); await F(j, 'orcidSendMailToAuthorsOnPublication').check(); await F(j, 'orcidLogLevel').selectOption({label: 'All'}); const s = await save(ma, j, 'wide-journalA-saved'); const j2 = await openTab(ma, A, 'wide-journalA-reload'); return {...s, reload: await read(j2), rows: ctxRows(A)}; });
            await step('wide journalZ', async () => { const j = await openTab(mz, Z, 'wide-journalZ'); return {...(await read(j)), rows: ctxRows(Z)}; });
            await step('wide profileZ registerZ', async () => ({profile: await profile(mz, Z, 'wide-profileZ', true), register: await register(visitor, Z, 'wide-registerZ', true), profileA: await profile(ma, A, 'wide-profileA', true)}));
            await step('wide register site', () => register(visitor, 'index', 'wide-register-site'));
            await step('wide mailA', () => requestVerification(ma, A, sA, 'Sita', `${A}au@mail.test`, 'wide-mailA').then((r) => r.out || r));
            await step('wide journalZ save', async () => { const j = await openTab(mz, Z); await F(j, 'orcidCity').fill('Delta'); const s = await save(mz, j, 'wide-journalZ-saved'); return {...s, rows: ctxRows(Z)}; });
            await step('wide off', async () => { p = await openSite(page); await F(p, 'orcidEnabled').uncheck(); await F(p, 'orcidCustomRedirectBaseUrl').fill(''); const s = await save(page, p, 'wide-off'); return {...s, rows: siteRows()}; });
            await step('after journalA', async () => { const j = await openTab(ma, A, 'after-journalA'); return {...(await read(j)), rows: ctxRows(A), popup: (await profile(ma, A, 'after-profileA', true)).popup}; });
            await step('after journalZ', async () => { const j = await openTab(mz, Z, 'after-journalZ'); return {...(await read(j)), rows: ctxRows(Z), profile: await profile(mz, Z, 'after-profileZ', true), register: await register(visitor, Z, 'after-registerZ', true), mail: await requestVerification(mz, Z, sZ, 'Zora', `${Z}au@mail.test`, 'after-mailZ').then((r) => r.out || r)}; });
            await step('after journalZ save', async () => { const j = await openTab(mz, Z); await F(j, 'orcidCity').fill('Delta 2'); return save(mz, j, 'after-journalZ-saved'); });
        } finally {
            await step('restore', async () => {
                const p = await openSite(page); const s = {};
                if (await F(p, 'orcidEnabled').isChecked() || await F(p, 'orcidCustomRedirectBaseUrl').inputValue()) { await F(p, 'orcidCustomRedirectBaseUrl').fill(''); await F(p, 'orcidEnabled').uncheck(); Object.assign(s, await save(page, p, 'restore')); }
                // the fresh install holds no ORCID row: take away what the drive left behind once it is off and empty
                const mid = siteRows();
                if (!mid.some((r) => /^orcidEnabled=(1|true)|RedirectBaseUrl=./.test(r)) && !start.length) q("delete from site_settings where setting_name like 'orcid%'");
                return {sent: s.sent, mid, end: siteRows(), start};
            });
        }
    });

    // ================================================================================================= single
    await run('single', async (B) => {
        const {ownServer} = require('../../U01-stable-3_5_0/K4/lib.js');
        const own = await ownServer(app, 'u04k1', 0);
        try {
            // rows other drives left (review assignments, say) hold their context back: on this copy, empty the table that does, with its children
            for (let i = 0; ; i++) {
                try { own.psql(`delete from ${app.contextTables.table} where ${app.contextTables.id} <> (select min(${app.contextTables.id}) from ${app.contextTables.table})`); break; } catch (e) {
                    const m = /constraint "[^"]+" on table "(\w+)"/.exec(`${e.message} ${e.stderr || ''}`); if (!m || i > 9) throw e;
                    own.psql(`truncate ${m[1]} cascade`);
                }
            }
            await own.start();
            const page = await B(own.app);
            await step('contexts', async () => own.psql(`select count(*) from ${app.contextTables.table}`));
            await step('siteTab', async () => {
                await signIn(page, 'admin');
                await page.goto(own.app.url('/index.php/index/en/admin/settings')); await idle(page); await snap(page, 'landing');
                const tops = (await page.locator('main [role="tab"]:visible').allInnerTexts()).map((x) => flat(x, 60));
                const p = await openSite(page, 'orcid', own.app);
                return {tops, side: (await page.locator('#setup [role="tab"]:visible').allInnerTexts()).map((x) => flat(x, 60)), ...(await read(p))};
            });
        } finally { await own.close(); }
    });

    part = 'end';
    record('k1-crashes', {[PARTS.join('+')]: {crashes: CR, dialogs: DIALOGS}}, {merge: true});
    log(`[${app.name}] crashes`, JSON.stringify(CR), 'dialogs', JSON.stringify(DIALOGS));
});
