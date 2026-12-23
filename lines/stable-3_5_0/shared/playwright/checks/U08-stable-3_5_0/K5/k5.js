// U08 "Navigation menus & site chrome" on stable-3_5_0, claim check chunk K5: the section "Settings
// that modify behavior" (bullets 1-16) and register OPS2, on OJS, OMP and OPS. Entry script; needs the
// helper files ../K1/lib.js, ../K2/lib.js and ../K4/lib.js (not run by themselves) and no other script.
// No assertions: every screen is saved with screen() as <part>-<name>-<run>-<app>.json, and what a part
// read is in facts-<part>-<run>-<app>.json; a step that fails is under `errors` and the part goes on.
// Each part makes its own scratch context (tag prefix u35k5) and reads no other part's file.
//
// Re-run, one part per call, each part twice (PROBE_RUN=s1, then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U08-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 PART=<part> \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U08-stable-3_5_0/K5/k5.js
// PART (comma-separated; the default is all but inst):
//   header  1, 3, 4, 5: announcements, contact, privacy statement, registration
//   mode    2, OPS2: "Publishing Mode" / "Posting Mode", every choice, the content opened by visitor and Reader
//   pay     6: "Enable" alone, a method without and with its instructions, subscriptions required [OJS; a control elsewhere]
//   subs    7: "Disable Submissions": side menus of manager, Author, Reader
//   dois    8: defaults, off, on with no kind, no prefix
//   roles   10: every manager-level role's form, unticked roles, a role made on screen
//   langs   11, 12: French ticked under "UI", then under "Forms", and back
//   block   13, 15: the "Developed By" block, "Page Footer", the logo
//   lists   14: "Items per page" and "Page links" at both ends
//   theme   16: the theme list, the areas of the menu window
//   inst    9: ticks the SITE's institutional statistics for about a minute and unticks it: run it alone,
//           under bin/app-lock.sh exclusive
const path = require('path');
const {forEachApp, launch, signOut, screen, shot, record, idle, tag, sql} = require('../../../probe');
const M = require('../K1/lib.js');
const I = require('../K2/lib.js');
const N = require('../K4/lib.js');

const ALL = ['header', 'mode', 'pay', 'subs', 'dois', 'roles', 'langs', 'block', 'lists', 'theme'];
const PARTS = (process.env.PART || ALL.join(',')).split(',').map((s) => s.trim()).filter(Boolean);
const {sleep, ctxUrl, as, hd} = M;
const T = 20_000;
const flat = (s, n = 400) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const PRIMARY = 'Primary Navigation Menu';

forEachApp(async (app) => {
    const ojs = app.name === 'ojs', omp = app.name === 'omp', ops = app.name === 'ops';
    const parts = {};

    for (const part of PARTS) {
        const {page, close} = await launch(app);
        const facts = {part, errors: []};
        const dialogs = [];
        page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: d.message(), url: rel(page.url())}); await d.accept().catch(() => {}); });
        const snap = async (name, extra = {}, png = true) => { const s = await screen(page); record(`${part}-${name}`, {...s, extra}); if (png) await shot(page, `${part}-${name}`).catch(() => {}); return s; };
        const step = async (name, fn) => {
            try { facts[name] = await fn(); } catch (e) { facts.errors.push({step: name, error: flat(e.message, 300)}); console.log(`[k5] ${app.name} ${part} STEP FAILED ${name}: ${flat(e.message, 300)}`); await snap(`failed-${name}`).catch(() => {}); }
            console.log(`[k5] ${app.name} ${part} ${name} ${JSON.stringify(facts[name] ?? null).slice(0, 1200)}`);
        };

        // ---- readers ----
        /** Every radio and checkbox of a name, with its label. */
        const boxes = (name) => page.locator(`input[name="${name}"]`).evaluateAll((els) => els.map((e) => ({value: e.value, checked: e.checked, disabled: e.disabled, label: ((e.closest('label') || (e.labels && e.labels[0]) || e.parentElement).innerText || '').trim()})));
        const tabs = () => page.locator('[role="tab"]:visible').allInnerTexts().then((a) => a.map((x) => x.trim()));
        /** Press the form's "Save" alone: what was sent, answered, shown. */
        const save = async (sel) => {
            const form = page.locator('form').filter({has: page.locator(sel)}).first();
            const sent = [];
            const on = async (r) => { if (/\/api\/v1\//.test(r.url()) && r.request().method() !== 'GET') { const o = {status: r.status(), path: rel(r.url()).replace(/^.*\/api/, '/api'), body: (r.request().postData() || '').slice(0, 300)}; sent.push(o); const b = await r.json().catch(() => null); if (b && typeof b === 'object') o.returned = {publishingMode: 'publishingMode' in b ? b.publishingMode : '<absent>'}; } };
            page.on('response', on);
            const btn = form.getByRole('button', {name: 'Save', exact: true});
            await btn.click({timeout: 10_000});
            const saved = await page.locator('[role="status"]').filter({hasText: /^\s*Saved\s*$/}).first().waitFor({timeout: 6000}).then(() => true, () => false);
            await idle(page); await sleep(400);
            page.off('response', on);
            return {saved, sent, errors: (await form.locator('.pkpFieldError').allInnerTexts()).map((e) => flat(e, 160)), foot: flat(await form.locator('.pkpFormPage__footer, .pkpFormPages__footer').first().innerText().catch(() => ''), 200)};
        };
        const settings = (ctx, section, top, side) => I.settings(page, app, ctx, section, top, side);
        const nav = async (ctx) => { await page.goto(ctxUrl(app, ctx, '/user/profile')); await idle(page); return N.navLine(await N.sideNav(page)); };
        const top = async (ctx) => { const h = hd(await M.header(page, app, ctx)); return {primary: h.primary, user: h.user}; };
        /** The header (and the side menu) as each account sees it; null is the signed-out visitor. */
        const read = async (S, whos) => {
            const o = {};
            for (const w of whos) {
                if (w === 'out') await signOut(page).catch(() => {}); else await as(page, S[w], S.path);
                o[w] = await top(S.path);
                if (w !== 'out') o[w].nav = await nav(S.path);
            }
            return o;
        };
        const seed = async (users, extra = {}) => {
            const t = tag(`u35k5${part.slice(0, 2)}`);
            const c = await app.api.createContext({tag: t, users: Object.entries(users).map(([k, r]) => ({username: t + k, roles: [].concat(r)})), ...extra});
            return {path: c.path, t, ...Object.fromEntries(Object.keys(users).map((k) => [k, t + k]))};
        };
        const land = async () => ({...(await N.classify(page)), h1: (await page.locator('h1').allInnerTexts()).map((x) => flat(x, 80))});

        parts.header = async () => {
            const S = await seed({mgr: 'manager', rd: 'reader'});
            await step('start', () => read(S, ['out', 'rd', 'mgr']));
            // 1 announcements
            const ann = async (tick) => {
                await as(page, S.mgr, S.path);
                await settings(S.path, 'website', 'setup', 'Announcements');
                const o = {address: rel(page.url()), before: await boxes('enableAnnouncements')};
                await snap(`announcements-tab-${tick ? 'before' : 'ticked'}`);
                const b = page.locator('input[name="enableAnnouncements"]').first();
                if (tick) await b.check({force: true}); else await b.uncheck({force: true});
                o.save = await save('input[name="enableAnnouncements"]');
                o.navSamePage = N.navLine(await N.sideNav(page));
                await snap(`announcements-tab-saved-${tick}`);
                return o;
            };
            await step('announcements-on', () => ann(true));
            await step('announcements-on-read', () => read(S, ['out', 'rd', 'mgr']));
            await step('announcements-off', () => ann(false));
            await step('announcements-off-read', () => read(S, ['out', 'mgr']));
            // 3 contact
            const f = (n) => page.locator(`form [name="${n}"]`).first();
            const contact = async (vals, name) => {
                await as(page, S.mgr, S.path);
                await settings(S.path, 'context', 'contact');
                const o = {address: rel(page.url()), was: {name: await f('contactName').inputValue(), mailing: await f('mailingAddress').inputValue()}};
                await f('supportName').fill('Support K5'); await f('supportEmail').fill('supportk5@mail.test');
                for (const [k, v] of Object.entries(vals)) await f(k).fill(v);
                o.save = await save('[name="contactName"]');
                await snap(`contact-${name}`, o);
                await settings(S.path, 'context', 'contact');
                o.afterReload = {name: await f('contactName').inputValue(), mailing: await f('mailingAddress').inputValue()};
                await signOut(page).catch(() => {});
                o.header = (await top(S.path)).primary;
                return o;
            };
            await step('contact-address-filled', () => contact({mailingAddress: '1 K5 Road'}, 'address'));
            await step('contact-name-emptied', () => contact({contactName: ''}, 'name-emptied'));
            await step('contact-both-emptied', () => contact({contactName: '', mailingAddress: ''}, 'both-emptied'));
            await step('contact-address-emptied', () => contact({mailingAddress: ''}, 'address-emptied'));
            // the state the tab refuses, made in the database: neither name nor address
            await step('contact-neither-stored', async () => {
                const C = app.contextTables;
                const id = String(await sql(app, `select ${C.id} from ${C.table} where path = '${S.path}'`)).trim();
                const was = String(await sql(app, `select setting_value from ${C.settings} where ${C.id} = ${id} and setting_name = 'contactName'`)).trim();
                await sql(app, `delete from ${C.settings} where ${C.id} = ${id} and setting_name in ('contactName', 'mailingAddress')`);
                await signOut(page).catch(() => {});
                const o = {header: (await top(S.path)).primary};
                await snap('contact-neither-home');
                await sql(app, `insert into ${C.settings} (${C.id}, locale, setting_name, setting_value) values (${id}, '', 'contactName', '${was}')`);
                o.back = (await top(S.path)).primary;
                return o;
            });
            // 4 privacy statement
            const priv = async (html, name) => {
                await as(page, S.mgr, S.path);
                await settings(S.path, 'website', 'setup', 'Privacy Statement');
                const id = await page.waitForFunction(() => { const e = window.tinymce && window.tinymce.get().find((x) => /privacyStatement/.test(x.id) && x.initialized); return e ? e.id : null; }, null, {timeout: T}).then((h) => h.jsonValue());
                const o = {address: rel(page.url()), was: flat(await page.evaluate((i) => window.tinymce.get(i).getContent(), id), 160)};
                await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click();
                await page.keyboard.press('Control+a'); await page.keyboard.press('Delete');
                if (html) await page.keyboard.type(html);
                await sleep(400);
                o.save = await save(`[id="${id}"]`);
                await snap(`privacy-${name}`, o);
                await signOut(page).catch(() => {});
                o.header = (await top(S.path)).primary;
                await as(page, S.rd, S.path); o.reader = (await top(S.path)).primary;
                return o;
            };
            await step('privacy-emptied', () => priv('', 'emptied'));
            await step('privacy-filled', () => priv('K5 privacy', 'filled'));
            // 5 registration
            const reg = async (value) => {
                await as(page, S.mgr, S.path);
                await settings(S.path, 'access', null, null);
                const o = {tabs: await tabs()};
                await page.getByRole('tab', {name: 'Site Access Options', exact: true}).first().click(); await idle(page); await sleep(500);
                o.before = await boxes('disableUserReg');
                await page.locator(`input[name="disableUserReg"][value="${value}"]`).first().check({force: true});
                o.save = await save('input[name="disableUserReg"]');
                await snap(`registration-${value}`, o);
                await signOut(page).catch(() => {});
                o.header = (await top(S.path)).user;
                await page.goto(ctxUrl(app, S.path, '/user/register')); await idle(page);
                o.registerAddress = await land();
                return o;
            };
            await step('registration-off', () => reg('true'));
            await step('registration-on', () => reg('false'));
            // a changed, unsaved form left through a side tab, a top tab and the side menu
            await step('unsaved', async () => {
                await as(page, S.mgr, S.path);
                await settings(S.path, 'website', 'setup', 'Announcements');
                const b = page.locator('input[name="enableAnnouncements"]').first();
                await b.check({force: true});
                const n0 = dialogs.length;
                await page.getByRole('tab', {name: 'Lists', exact: true}).filter({visible: true}).first().click(); await idle(page);
                await page.getByRole('tab', {name: 'Announcements', exact: true}).filter({visible: true}).first().click(); await idle(page);
                const o = {backOnSideTab: await b.isChecked()};
                await page.goto(ctxUrl(app, S.path, '/management/settings/workflow')); await idle(page);
                await settings(S.path, 'website', 'setup', 'Announcements');
                o.afterLeaving = await b.isChecked(); o.asked = dialogs.slice(n0);
                return o;
            });
        };

        parts.mode = async () => {
            const S = await seed({mgr: 'manager', rd: 'reader', au: 'author'}, ojs ? {issues: [{volume: 5, number: '1', year: 2021, published: true}]} : {});
            if (omp) {
                await step('press-tabs', async () => { await as(page, S.mgr, S.path); await settings(S.path, 'distribution'); const o = {tabs: await tabs(), choices: await boxes('publishingMode')}; await snap('press-distribution'); return o; });
                return;
            }
            const file = ojs ? 'article.pdf' : 'preprint.pdf';
            const sub = await app.api.createSubmission({tag: `${S.t}i`, context: S.path, submitter: S.au, title: `K5 item ${S.t}`, published: true, galleys: [{label: 'PDF', locale: 'en', file}], ...(ojs ? {issue: {volume: 5, number: '1', year: 2021}} : {})});
            const id = sub.id || sub.submissionId;
            const list = ojs ? '/issue/archive' : '/preprints';
            const item = `${ojs ? '/article' : '/preprint'}/view/${id}`;
            /** The list, the item from the list, its PDF, as one account. */
            const content = async (w, name) => {
                if (w === 'out') await signOut(page).catch(() => {}); else await as(page, S[w], S.path);
                const o = {header: (await top(S.path)).primary};
                await page.goto(ctxUrl(app, S.path, list)); await idle(page);
                o.list = {url: rel(page.url()), h1: (await page.locator('h1').allInnerTexts()).map((x) => flat(x)), text: flat(await page.locator('.pkp_structure_main').innerText().catch(() => page.locator('body').innerText()), 200)};
                await snap(`${name}-${w}-list`);
                await page.goto(ctxUrl(app, S.path, item)); await idle(page);
                o.item = {url: rel(page.url()), h1: (await page.locator('h1').allInnerTexts()).map((x) => flat(x)), text: flat(await page.locator('.pkp_structure_main').innerText().catch(() => page.locator('body').innerText()), 160), pdfLinks: await page.locator('a.obj_galley_link').count()};
                await snap(`${name}-${w}-item`);
                if (o.item.pdfLinks) {
                    const pdf = [];
                    const on = (r) => { if (/pdf/i.test(r.headers()['content-type'] || '') || /\/download\//.test(r.url())) pdf.push(`${r.status()} ${r.headers()['content-type']}`); };
                    page.on('response', on);
                    await page.locator('a.obj_galley_link').first().click();
                    await page.waitForLoadState('load').catch(() => {}); await idle(page).catch(() => {}); await sleep(1500);
                    page.off('response', on);
                    o.pdf = {url: rel(page.url()), title: await page.title(), served: pdf};
                    await snap(`${name}-${w}-pdf`);
                }
                return o;
            };
            const choose = async (value, name) => {
                await as(page, S.mgr, S.path);
                await settings(S.path, 'distribution', 'access');
                const o = {address: rel(page.url()), tabs: await tabs(), before: await boxes('publishingMode')};
                await snap(`${name}-before`);
                await page.locator(`input[name="publishingMode"][value="${value}"]`).check({force: true});
                o.save = await save('input[name="publishingMode"]');
                o.samePage = await boxes('publishingMode');
                await snap(`${name}-saved`);
                await settings(S.path, 'distribution', 'access');
                o.reloaded = await boxes('publishingMode');
                await snap(`${name}-reloaded`);
                o.managerHeader = (await top(S.path)).primary;
                return o;
            };
            for (const w of ['out', 'rd']) await step(`arrival-${w}`, () => content(w, 'arrival'));
            await step('none', () => choose('2', 'none'));
            for (const w of ['out', 'rd']) await step(`none-${w}`, () => content(w, 'none'));
            await step('open', () => choose('0', 'open'));
            for (const w of ['out', 'rd']) await step(`open-${w}`, () => content(w, 'open'));
            if (ojs) {
                await step('subscriptions', () => choose('1', 'subscriptions'));
                await step('subscriptions-out', () => content('out', 'subscriptions'));
            }
        };

        parts.pay = async () => {
            const S = await seed({mgr: 'manager', rd: 'reader', ...(ojs ? {sm: 'subscriptionManager'} : {})});
            const whos = ['out', 'rd', 'mgr'];
            if (ojs) {
                await step('items-placed', async () => {
                    await as(page, S.mgr, S.path);
                    await M.openNav(page, app, S.path);
                    const o = {};
                    for (const t of ['Subscriptions', 'My Subscriptions']) o[t] = I.short(await I.add(page, t, t)).notices;
                    await M.openNav(page, app, S.path);
                    await M.openMenu(page, PRIMARY);
                    for (const t of ['Subscriptions', 'My Subscriptions']) o[`drag ${t}`] = await M.drag(page, t, 'Unassigned', {before: 'Archives'});
                    o.arranged = M.brief(await M.panels(page)).assigned;
                    o.save = (await M.save(page)).notices.map((x) => x.text);
                    return o;
                });
            }
            await step('off-read', () => read(S, whos));
            const fields = () => page.locator('form').filter({has: page.locator('input[name="paymentsEnabled"]')}).first().evaluate((fm) => [...fm.querySelectorAll('input[name], select[name], textarea[name]')].filter((e) => e.getClientRects().length || e.type === 'checkbox').map((e) => ({name: e.name, value: e.type === 'checkbox' ? e.checked : e.tagName === 'SELECT' ? (e.options[e.selectedIndex] || {}).text ?? null : e.value})));
            const pay = async (name, fn) => {
                await as(page, S.mgr, S.path);
                await settings(S.path, 'distribution');
                const o = {tabs: await tabs()};
                if (!(await page.locator('[id="payments-button"]').count())) { await snap('no-payments-tab'); return o; }
                await settings(S.path, 'distribution', 'payments');
                o.address = rel(page.url()); o.before = await fields();
                await snap(`${name}-before`);
                await fn(); await sleep(500);
                o.typed = await fields();
                o.save = await save('input[name="paymentsEnabled"]');
                o.navSamePage = N.navLine(await N.sideNav(page));
                await snap(`${name}-saved`);
                await settings(S.path, 'distribution', 'payments');
                o.reloaded = await fields();
                return o;
            };
            const enable = () => page.locator('input[name="paymentsEnabled"]').first();
            await step('enable-alone', () => pay('enable', () => enable().check({force: true})));
            if (ops) return;
            await step('enable-alone-read', () => read(S, ojs ? [...whos, 'sm'] : whos));
            await step('method-no-instructions', () => pay('method', async () => {
                await page.locator('select[name="currency"]').first().selectOption({label: 'US Dollar'});
                await page.locator('select[name="paymentPluginName"]').first().selectOption({label: 'Manual Fee Payment'});
            }));
            await step('method-no-instructions-read', () => read(S, whos));
            await step('method-instructions', () => pay('instructions', async () => { await page.locator('textarea[name*="manualInstructions"], input[name*="manualInstructions"]').first().fill('K5 instructions'); }));
            await step('method-instructions-read', () => read(S, whos));
            if (!ojs) return;
            const paypal = (vals) => async () => { await page.locator('select[name="paymentPluginName"]').first().selectOption({label: 'Paypal Fee Payment'}); await sleep(400); for (const [k, v] of Object.entries(vals)) await page.locator(`input[name="${k}"]`).first().fill(v); };
            await step('paypal-empty', () => pay('paypal-empty', paypal({})));
            await step('paypal-empty-read', () => read(S, ['out']));
            await step('paypal-filled', () => pay('paypal-filled', paypal({accountName: 'k5@mail.test', clientId: 'k5client', secret: 'k5secret'})));
            await step('paypal-filled-read', () => read(S, ['out']));
            await step('manual-again', () => pay('manual-again', () => page.locator('select[name="paymentPluginName"]').first().selectOption({label: 'Manual Fee Payment'})));
            const mode = async (v) => { await as(page, S.mgr, S.path); await settings(S.path, 'distribution', 'access'); await page.locator(`input[name="publishingMode"][value="${v}"]`).check({force: true}); return save('input[name="publishingMode"]'); };
            await step('subscriptions-required', () => mode('1'));
            await step('subscriptions-required-read', () => read(S, whos));
            await step('payments-off', () => pay('off', () => enable().uncheck({force: true})));
            await step('payments-off-read', () => read(S, whos));
            await step('not-published', async () => { const o = {on: await pay('on-again', () => enable().check({force: true}))}; o.mode = await mode('2'); o.read = await read(S, ['out', 'rd']); return o; });
        };

        parts.subs = async () => {
            const S = await seed({mgr: 'manager', au: 'author', rd: 'reader'});
            const lines = async () => { const o = {}; for (const w of ['mgr', 'au', 'rd']) { await as(page, S[w], S.path); await page.goto(ctxUrl(app, S.path, '/user/profile')); await idle(page); o[w] = (await N.sideNav(page)).map((p) => `${p.label}${p.items.length ? ' › … ' + p.items[p.items.length - 1].label : ''}`); await snap(`side-${w}-${Object.keys(facts).length}`, {}, false); } return o; };
            const flip = async (tick) => {
                await as(page, S.mgr, S.path);
                await settings(S.path, 'workflow', 'submission');
                const o = {tabs: await tabs()};
                const b = page.locator('input[name="disableSubmissions"]').first();
                if (!(await b.isVisible().catch(() => false))) { await page.getByRole('tab', {name: 'Disable Submissions', exact: true}).filter({visible: true}).first().click(); await sleep(400); }
                o.address = rel(page.url()); o.before = await boxes('disableSubmissions');
                if (tick) await b.check({force: true}); else await b.uncheck({force: true});
                o.save = await save('input[name="disableSubmissions"]'); await snap(`tab-${tick}`, o);
                return o;
            };
            await step('open', lines);
            await step('disable', () => flip(true));
            await step('disabled', lines);
            await step('enable', () => flip(false));
            await step('open-again', lines);
        };

        parts.dois = async () => {
            const S = await seed({mgr: 'manager', ...(ops ? {} : {ed: 'editor'})});
            const kinds = () => boxes('enabledDoiTypes');
            const tab = async (name, fn) => {
                await as(page, S.mgr, S.path);
                await settings(S.path, 'distribution', 'dois');
                const o = {address: rel(page.url()), before: {on: (await boxes('enableDois')).map((b) => b.checked), kinds: await kinds().then((k) => k.map((b) => `${b.label}:${b.checked}`)), prefix: await page.locator('input[name="doiPrefix"]').first().inputValue().catch(() => null)}};
                await snap(`${name}-before`);
                if (fn) { await fn(); await sleep(400); o.save = await save('input[name="enableDois"]'); await snap(`${name}-saved`); await settings(S.path, 'distribution', 'dois'); o.reloaded = {on: (await boxes('enableDois')).map((b) => b.checked), kinds: await kinds().then((k) => k.map((b) => `${b.label}:${b.checked}`)), prefix: await page.locator('input[name="doiPrefix"]').first().inputValue().catch(() => null)}; }
                o.nav = await nav(S.path);
                if (S.ed) { await as(page, S.ed, S.path); o.navEditor = await nav(S.path); }
                return o;
            };
            const on = () => page.locator('input[name="enableDois"]').first();
            const kindBoxes = page.locator('input[name="enabledDoiTypes"]');
            const untickAll = async () => { for (let i = 0; i < await kindBoxes.count(); i++) await kindBoxes.nth(i).uncheck({force: true}); };
            const prefix = page.locator('input[name="doiPrefix"]').first();
            await step('arrival', () => tab('arrival'));
            await step('no-kind-no-prefix', () => tab('no-kind-no-prefix', untickAll));
            await step('off-no-prefix', () => tab('off-no-prefix', () => on().uncheck({force: true})));
            await step('on-no-prefix', () => tab('on-no-prefix', async () => { await on().check({force: true}); await sleep(400); }));
            await step('no-kind', () => tab('no-kind', async () => { if (!(await on().isChecked())) { await on().check({force: true}); await sleep(400); } await untickAll(); await prefix.fill('10.12345'); }));
            await step('last-kind', () => tab('last-kind', () => kindBoxes.last().check({force: true})));
            await step('off', () => tab('off', () => on().uncheck({force: true})));
            await step('on-again', () => tab('on-again', async () => { await on().check({force: true}); await sleep(400); await prefix.fill('10.12345'); }));
        };

        parts.roles = async () => {
            const S = await seed(ops ? {mgr: 'manager', cu: 'reader'} : {mgr: 'manager', ed: 'editor', pe: 'productionEditor', cu: 'reader'});
            const openRoles = async () => { await as(page, S.mgr, S.path); await settings(S.path, 'access'); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await idle(page); await sleep(600); };
            const row = (n) => page.locator('tr.gridRow').filter({hasText: new RegExp(`^\\s*(Settings\\s*)?${n}\\b`, 'i')}).first();
            const form = page.locator('#userGroupForm');
            const permit = () => form.getByRole('checkbox', {name: 'Permit changes to Settings'});
            const openRole = async (n) => {
                await openRoles();
                const r = row(n);
                const o = {arrow: await r.locator('a.show_extras').count()};
                if (!o.arrow) return o;
                await r.locator('a.show_extras').first().click(); await sleep(400);
                const ctl = r.locator('xpath=following-sibling::tr[1]');
                o.links = (await ctl.locator('a:visible').allInnerTexts()).map((x) => x.trim()).filter(Boolean);
                if (!o.links.includes('Edit')) return o;
                await ctl.getByRole('link', {name: 'Edit', exact: true}).click();
                await form.waitFor({timeout: T}); await idle(page); await sleep(600);
                o.permit = {boxes: await permit().count(), checked: await permit().isChecked().catch(() => null), disabled: await permit().isDisabled().catch(() => null)};
                o.fields = await form.evaluate((f) => [...f.querySelectorAll('input[name], select[name]')].filter((e) => e.type !== 'hidden' && e.getClientRects().length).map((e) => `${e.name}${e.type === 'checkbox' ? '=' + e.checked : '=' + (e.tagName === 'SELECT' ? (e.options[e.selectedIndex] || {}).text : e.value)}${e.disabled ? ' (disabled)' : ''}`));
                return o;
            };
            const ok = async () => { const w = page.waitForResponse((r) => /update-user-group/.test(r.url()), {timeout: 15_000}).then(async (r) => ({http: r.status(), status: await r.json().then((j) => j.status).catch(() => null)})).catch(() => null); await form.getByRole('button', {name: 'OK', exact: true}).click(); const r = await w; await idle(page); await sleep(800); return r; };
            await step('grid', async () => { await openRoles(); const o = (await page.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 80)); await snap('grid'); return o; });
            const mgrRole = ojs ? 'Journal manager' : omp ? 'Press manager' : 'Preprint Server manager';
            await step('manager-role', async () => { const o = await openRole(mgrRole); await snap('manager-role-form', o); return o; });
            for (const n of ops ? ['Moderator'] : ['Section editor', 'Series editor'].slice(omp ? 1 : 0, omp ? 2 : 1)) await step(`role-${n}`, async () => { const o = await openRole(n); await snap(`role-form-${n.replace(/\W/g, '')}`, o); return o; });
            /** What a user of the role gets: side menu, Navigation tab, "Edit" on About and where it leads. */
            const gets = async (w, name) => {
                await as(page, S[w], S.path);
                const o = {nav: await nav(S.path)};
                await page.goto('about:blank');
                await page.goto(ctxUrl(app, S.path, '/management/settings/website#setup/navigationMenus')); await idle(page); await sleep(700);
                o.tab = {...(await land()), tables: await page.locator('table[id^="component-grid-navigationmenus-"]').count()};
                await snap(`${name}-navigation-tab`, o.tab);
                await page.goto(ctxUrl(app, S.path, '/about')); await idle(page);
                o.edit = await page.locator('a.cmp_edit_link').evaluateAll((a) => a.map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
                await snap(`${name}-about`);
                if (o.edit.length) { await page.locator('a.cmp_edit_link').first().click(); await page.waitForLoadState('load'); await idle(page); await sleep(600); o.editLeads = await land(); await snap(`${name}-edit-pressed`); }
                return o;
            };
            for (const [w, n] of ops ? [] : [['ed', ojs ? 'Journal editor' : 'Press editor'], ['pe', 'Production editor']]) {
                await step(`${w}-ticked`, () => gets(w, `${w}-ticked`));
                await step(`${w}-untick`, async () => { const o = await openRole(n); await permit().uncheck(); await snap(`${w}-role-form`, o); o.ok = await ok(); o.reopened = (await openRole(n)).permit; return o; });
                await step(`${w}-unticked`, () => gets(w, `${w}-unticked`));
            }
            await step('new-role', async () => {
                const name = `K5 custom ${S.t.slice(-6)}`;
                await openRoles();
                await page.getByRole('link', {name: 'Create New Role', exact: true}).first().click();
                await form.waitFor({timeout: T}); await idle(page); await sleep(500);
                const levels = (await form.locator('select[name="roleId"] option').allInnerTexts()).map((x) => x.trim());
                await form.locator('select[name="roleId"]').selectOption({label: levels.find((l) => /anager$/.test(l) && !/Subscription/.test(l))}); await sleep(400);
                await form.locator('input[name^="name["]').first().fill(name);
                await form.locator('input[name^="abbrev["]').first().fill('K5C');
                const o = {levels, atOpen: {checked: await permit().isChecked(), disabled: await permit().isDisabled()}};
                if (o.atOpen.checked) await permit().uncheck();
                await snap('new-role-form', o);
                o.ok = await ok();
                const gid = String(await sql(app, `select user_group_id from user_group_settings where setting_name = 'name' and setting_value = '${name}' limit 1`)).trim();
                const uid = String(await sql(app, `select user_id from users where username = '${S.cu}'`)).trim();
                await sql(app, `insert into user_user_groups (user_group_id, user_id, date_start) values (${gid}, ${uid}, now() - interval '1 day')`);
                o.gets = await gets('cu', 'new-role');
                return o;
            });
            // "OK" in the manager role's window with nothing changed, last and on a context of its own:
            // it takes the Settings pages from that journal's managers. Then the Site Administrator, whose
            // access does not hang on a role, opens the same window, ticks the box and saves.
            await step('manager-role-ok', async () => {
                const Z = await seed({mgr: 'manager', mg2: 'manager', ...(ops ? {} : {two: ['manager', 'editor']})});
                const was = {path: S.path, mgr: S.mgr};
                try {
                    S.path = Z.path; S.mgr = Z.mgr;
                    const o = {before: {nav: await (as(page, Z.mgr, Z.path).then(() => nav(Z.path)))}};
                    if (Z.two) { S.mgr = Z.two; o.twoRoles = (await openRole(mgrRole)).permit; await snap('manager-role-form-two-roles', o); S.mgr = Z.mgr; }
                    o.form = (await openRole(mgrRole)).permit;
                    o.ok = await ok();
                    o.notices = (await snap('manager-role-saved')).notices;
                    o.navNow = await nav(Z.path);
                    await page.goto(ctxUrl(app, Z.path, '/management/settings/access')); await idle(page);
                    o.settingsAddress = await land(); await snap('manager-role-refused');
                    await as(page, Z.mg2, Z.path); o.otherManager = await nav(Z.path);
                    S.mgr = 'admin';
                    o.adminForm = (await openRole(mgrRole)).permit; await snap('manager-role-form-admin', o);
                    if (!o.adminForm.checked) await permit().check();
                    o.adminOk = await ok();
                    await as(page, Z.mgr, Z.path); o.navBack = await nav(Z.path);
                    return o;
                } finally { Object.assign(S, was); }
            });
        };

        parts.langs = async () => {
            const S = await seed({mgr: 'manager', rd: 'reader'});
            const grid = () => page.locator('#languageGridContainer').first().evaluate((c) => ({columns: [...c.querySelectorAll('thead th')].map((t) => t.innerText.trim()), rows: [...c.querySelectorAll('tbody tr.gridRow')].map((r) => `${r.innerText.trim().replace(/\s+/g, ' ')} | ${[...r.querySelectorAll('input')].map((b) => `${b.type}:${/uiLocale/.test(b.id) ? 'UI' : /formLocale/.test(b.id) ? 'Forms' : 'other'}=${b.checked}`).join(' ')}`)}));
            const openLangs = async () => { await as(page, S.mgr, S.path); await settings(S.path, 'website', 'setup', 'Languages'); await page.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: T}); await idle(page); };
            const box = (kind) => page.locator('#languageGridContainer tr.gridRow').filter({hasText: 'fr_CA'}).first().locator(`input[type="checkbox"][id*="${kind}"]`).first();
            const flip = async (kind, name) => {
                await openLangs();
                const o = {address: rel(page.url()), before: await grid()};
                await snap(`${name}-before`);
                const w = page.waitForResponse((r) => r.request().method() === 'POST' && /language/i.test(r.url()), {timeout: T}).then((r) => r.status()).catch(() => null);
                await box(kind).click({noWaitAfter: true, timeout: 8000});
                o.status = await w; await sleep(1500); await idle(page);
                o.notices = (await snap(`${name}-pressed`)).notices;
                await openLangs(); o.after = await grid();
                return o;
            };
            const initials = async (w, name) => { await as(page, S[w], S.path); await page.goto(ctxUrl(app, S.path, '/user/profile')); await idle(page); const o = await N.openInitials(page); await snap(name); return o.text; };
            const window = async (name) => {
                await as(page, S.mgr, S.path); await M.openNav(page, app, S.path); await I.open(page);
                const types = (await I.state(page)).options; const o = {types, boxes: {}};
                for (const t of types.slice(1)) {
                    await I.setType(page, t); const s = await I.state(page);
                    const vis = [...new Set(s.boxes.map((b) => b.name).filter((n) => n !== 'menuItemType'))];
                    const tail = vis.filter((n) => !/^title/.test(n));
                    const key = `${tail.join(', ') || 'no other box'}`;
                    (o.boxes[key] = o.boxes[key] || []).push(t);
                    if (/Custom Page|Remote URL/.test(t)) { await I.field(page, t === 'Custom Page' ? 'path' : 'remoteUrl[en]').click().catch(() => {}); await sleep(500); o[t] = {visible: vis, everyLanguageBox: s.langBoxes, labels: s.labels}; await snap(`${name}-${t.replace(/\W/g, '')}`); }
                }
                await I.field(page, 'title[en]').click(); await sleep(600);
                o.titleFocused = (await I.state(page)).boxes.map((b) => b.name).filter((n) => /^title/.test(n));
                await snap(`${name}-title-focused`);
                return o;
            };
            await step('one-initials', async () => ({mgr: await initials('mgr', 'one-initials-mgr'), rd: await initials('rd', 'one-initials-rd')}));
            await step('one-window', () => window('one-window'));
            await step('tick-ui', () => flip('uiLocale', 'tick-ui'));
            await step('ui-initials', async () => ({mgr: await initials('mgr', 'ui-initials-mgr'), rd: await initials('rd', 'ui-initials-rd')}));
            await step('ui-window', () => window('ui-window'));
            await step('tick-forms', () => flip('formLocale', 'tick-forms'));
            await step('forms-window', () => window('forms-window'));
            await step('untick-forms', () => flip('formLocale', 'untick-forms'));
            await step('untick-ui', () => flip('uiLocale', 'untick-ui'));
            await step('back-initials', () => initials('mgr', 'back-initials'));
            await step('back-window', () => window('back-window'));
            await step('seeded', async () => { await as(page, 'manager.maya', 'publicknowledge'); await settings('publicknowledge', 'website', 'setup', 'Languages'); await page.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: T}); await idle(page); const g = await grid(); await page.goto(ctxUrl(app, 'publicknowledge', '/user/profile')); await idle(page); return {grid: g, initials: (await N.openInitials(page)).text}; });
            // French ticked under "Forms" alone
            await step('forms-only', () => flip('formLocale', 'forms-only'));
            await step('forms-only-read', async () => ({initials: await initials('mgr', 'forms-only-initials'), window: await window('forms-only-window')}));
        };

        parts.block = async () => {
            const S = await seed({mgr: 'manager'});
            const pub = async (name) => {
                await signOut(page).catch(() => {});
                const o = {};
                for (const [k, p] of [['home', ''], ['about', '/about'], ['search', '/search']]) {
                    await page.goto(ctxUrl(app, S.path, p)); await idle(page);
                    o[k] = await page.evaluate(() => { const t = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null); const a = document.querySelector('.pkp_site_name a'), i = a && a.querySelector('img'); return {blocks: [...document.querySelectorAll('.pkp_structure_sidebar .pkp_block')].map((b) => `${t(b.querySelector('h2'))}${b.querySelector('h2.pkp_screen_reader') ? ' (screen readers)' : ''}: ${[...b.querySelectorAll('a')].map((x) => `${t(x)} -> ${x.href}`).join(', ')}`), footer: t(document.querySelector('.pkp_footer_content')), name: i ? {logo: i.getAttribute('src').split('/').pop(), alt: i.getAttribute('alt'), drawn: i.naturalWidth > 0} : t(a)}; });
                    if (k !== 'search') await snap(`${name}-${k}`);
                }
                return o;
            };
            const setup = async () => { await as(page, S.mgr, S.path); await settings(S.path, 'website', 'appearance'); await page.locator('#appearance').getByRole('tab', {name: 'Setup', exact: true}).click(); await idle(page); await sleep(700); };
            const side = () => page.locator('input[name="sidebar"]').evaluateAll((els) => els.map((e) => `${e.closest('label') ? e.closest('label').innerText.split('\n')[0] : e.value}:${e.checked}`));
            await step('start', async () => { const o = {public: await pub('start')}; await setup(); o.sidebar = await side(); o.footer = await page.evaluate(() => { const e = window.tinymce && window.tinymce.get().find((x) => /pageFooter/.test(x.id)); return e ? e.getContent() : null; }); await snap('start-setup'); return o; });
            await step('plugin', async () => {
                await as(page, S.mgr, S.path); await settings(S.path, 'website', 'plugins');
                const o = {tabs: await tabs()};
                const r = page.locator('tr.gridRow').filter({hasText: '"Developed By" Block'}).first();
                await r.waitFor({timeout: T});
                const b = r.locator('input[type="checkbox"]').first();
                o.row = flat(await r.innerText(), 160); o.was = await b.isChecked();
                await snap('plugin-before');
                await b.click({noWaitAfter: true}); await sleep(1500); await idle(page);
                o.notices = (await snap('plugin-enabled')).notices; o.now = await r.locator('input[type="checkbox"]').first().isChecked();
                return o;
            });
            await step('enabled-not-placed', () => pub('enabled'));
            await step('place', async () => { await setup(); const o = {list: await side()}; await page.locator('input[name="sidebar"][value="developedbyblockplugin"]').check({force: true}); o.save = await save('input[name="sidebar"]'); await snap('place-saved'); return o; });
            await step('placed', () => pub('placed'));
            await step('footer-logo', async () => {
                await setup();
                const id = await page.waitForFunction(() => { const e = window.tinymce && window.tinymce.get().find((x) => /pageFooter/.test(x.id) && x.initialized); return e ? e.id : null; }, null, {timeout: T}).then((h) => h.jsonValue());
                await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click(); await page.keyboard.type('K5 footer text');
                const up = page.waitForResponse((r) => /temporaryFiles/.test(r.url()), {timeout: T}).then((r) => r.status()).catch(() => null);
                await page.locator('input[type=file][id*="pageHeaderLogoImage"]').first().setInputFiles(path.join(__dirname, '../../../../../apps/ojs/playwright/fixtures/files/profile-image-400.png'));
                const o = {upload: await up}; await sleep(800);
                const alt = page.locator('input[id*="pageHeaderLogoImage"][id*="ltText"]').first();
                if (await alt.count()) await alt.fill('K5 logo');
                o.save = await save('input[name="sidebar"]'); await snap('footer-logo-saved');
                return o;
            });
            await step('footer-logo-public', () => pub('footer-logo'));
        };

        parts.lists = async () => {
            const S = await seed({mgr: 'manager', au: 'author'}, ojs ? {issues: [1, 2, 3, 4].map((n) => ({volume: 7, number: String(n), year: 2020, published: true}))} : {});
            if (!ojs) for (let i = 1; i <= 4; i++) await app.api.createSubmission({tag: `${S.t}i${i}`, context: S.path, submitter: S.au, title: `K5 item ${i} ${S.t}`, published: true});
            const p = ojs ? '/issue/archive' : omp ? '/catalog' : '/preprints';
            const set = async (n, links, name) => {
                await as(page, S.mgr, S.path); await settings(S.path, 'website', 'setup', 'Lists');
                const a = page.locator('input[name="itemsPerPage"]').first(), b = page.locator('input[name="numPageLinks"]').first();
                const o = {address: rel(page.url()), was: [await a.inputValue(), await b.inputValue()], text: flat(await page.locator('form').filter({has: a}).first().innerText(), 300)};
                await a.fill(n); await b.fill(links); o.save = await save('input[name="itemsPerPage"]'); await snap(`tab-${name}`, o);
                return o;
            };
            const walk = async (name) => { await signOut(page).catch(() => {}); await page.goto(ctxUrl(app, S.path, p)); await idle(page); const o = []; for (let i = 0; i < 5; i++) { await snap(`${name}-page${i + 1}`, {}, i === 0); o.push(flat(await page.locator('.cmp_pagination').innerText().catch(() => 'no page links'))); const n = page.locator('.cmp_pagination a.next'); if (!(await n.count())) break; await n.click(); await idle(page); } return o; };
            await step('arrival', () => walk('arrival'));
            for (const [n, l] of [['1', '10'], ['1', '1'], ['3', '1'], ['25', '10']]) { await step(`set-${n}-${l}`, () => set(n, l, `${n}-${l}`)); await step(`read-${n}-${l}`, () => walk(`at-${n}-${l}`)); }
        };

        parts.theme = async () => {
            const S = await seed({mgr: 'manager'});
            await step('theme-tab', async () => { await as(page, S.mgr, S.path); await settings(S.path, 'website', 'appearance'); await page.locator('#appearance').getByRole('tab', {name: 'Theme', exact: true}).click(); await idle(page); await sleep(600); const o = {address: rel(page.url()), sideTabs: await tabs(), select: await page.locator('select[name="themePluginPath"]').first().evaluate((s) => ({chosen: s.options[s.selectedIndex].text, options: [...s.options].map((x) => x.text)})).catch(() => null)}; await snap('tab'); return o; });
            await step('theme-plugins', async () => { await settings(S.path, 'website', 'plugins'); await page.locator('tr.gridRow:visible').first().waitFor({timeout: T}); await idle(page); const o = (await page.locator('tr.gridRow:visible').allInnerTexts()).map((x) => flat(x, 120)).filter((x) => /theme/i.test(x)); await snap('plugins'); return o; });
            await step('areas', async () => { await M.openNav(page, app, S.path); await M.openMenu(page, PRIMARY); const o = (await M.winState(page)).area; await snap('menu-window'); await M.WAYS.cancel(page); return o; });
        };

        parts.inst = async () => {
            const S = await seed({mgr: 'manager'});
            const B = 'enableInstitutionUsageStats';
            const site = async (tick, name) => {
                await as(page, 'admin');
                await page.goto(app.url('/index.php/index/admin/settings')); await idle(page);
                await page.getByRole('tab', {name: 'Statistics', exact: true}).first().click(); await idle(page); await sleep(500);
                const o = {address: rel(page.url()), before: await boxes(B)};
                const b = page.locator(`input[name="${B}"]`).first();
                if (tick) await b.check({force: true}); else await b.uncheck({force: true});
                o.save = await save(`input[name="${B}"]`); await snap(name, o);
                return o;
            };
            const ctx = async (tick, name) => {
                await as(page, S.mgr, S.path); await settings(S.path, 'distribution', 'statistics');
                const o = {boxes: await boxes(B)};
                await snap(`${name}-tab`);
                if (tick !== null && o.boxes.length) { const b = page.locator(`input[name="${B}"]`).first(); if (tick) await b.check({force: true}); else await b.uncheck({force: true}); o.save = await save(`input[name="${B}"]`); o.navSamePage = N.navLine(await N.sideNav(page)); }
                o.nav = await nav(S.path);
                return o;
            };
            await step('site-off', () => ctx(null, 'site-off'));
            try {
                await step('site-tick', () => site(true, 'site-ticked'));
                await step('site-on', () => ctx(null, 'site-on'));
                await step('journal-ticked', () => ctx(true, 'journal-ticked'));
            } finally { await step('site-untick', () => site(false, 'site-unticked')); }
            await step('site-off-journal-ticked', () => ctx(null, 'site-off-again'));
        };

        try { if (!parts[part]) throw new Error(`no part ${part}`); await parts[part](); }
        catch (e) { facts.errors.push({step: 'part', error: flat(e.message, 400)}); console.log(`[k5] ${app.name} ${part} PART FAILED ${e.stack}`); }
        finally { facts.dialogs = dialogs; record(`facts-${part}`, facts); await close(); }
    }
});
