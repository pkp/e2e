// U59 on stable-3_5_0, claim check, chunk K2: a row's "Edit" window, one set of values, "Path", enabled publicly,
// "Order", "Remove" and what it leaves.
// Spec: lines/stable-3_5_0/docs/specs/U59-hosted-journals.md, Rules 8 to 15; Side effects (enabling, removing, no
// email); Settings 1; register A2, A5, A7, A8, A9, A10, A15; open questions q4, q5, q10, q11.
// Records only; the reader judges.
//
// Run twice per app (PROBE_RUN=s1, then s2), one part per call, one app per process, under the slot's lock:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U59-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=edit \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U59-stable-3_5_0/K2/k2.js
// Every part seeds its own scratch contexts (tag prefix u59k2), so the parts run in any order or side by side
// (bin/par.sh), "order" excepted: two "order" runs never at the same time. PART= a comma list, default all:
//   edit     Rule 8, A2, A7, A14's "Edit" half: the window, its languages, the saves, the ways out, the quick "Close"
//   values   Rule 9: a save in "Edit", on the journal's Settings and on the wizard, read in the other two
//   path     Rule 10, A5, q10: "Path" changed in "Edit"; the addresses and the default texts' links before and after
//   wizard   Rule 10's wizard half (A4)
//   public   Rule 11, A8, A9, q11, Settings 1: the box unticked and ticked; signed out and one account per level
//   order    Rules 12, 13: the fleet's own order, only this part's rows moved, put back at the end
//   remove   Rules 14, 15, Side effects, A10, A15, q4, q5: "Remove" on each kind of journal, and the accounts
//   mail     Side effects, last bullet: every action of these screens, then the mail catcher, with its control
// Facts: k2-facts-<part>-<run>-<app>.json; screens k2-<part>-<name>-<run>-<app>.json/.png.
// Reads from the repo root: shared/playwright/checks/issues/{journal-form-quick-close-script-error,
// wizard-saves-fail-after-path-change}/lib.js (helpers only). Never in CI.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signOut, screen, shot, record, loc, note, idle, tag, sql, users} = require('../../../probe');

const ROOT = path.resolve(__dirname, '../../../../../../..');
const QC = require(path.join(ROOT, 'shared/playwright/checks/issues/journal-form-quick-close-script-error/lib.js'));
const A4 = require(path.join(ROOT, 'shared/playwright/checks/issues/wizard-saves-fail-after-path-change/lib.js'));
const ALL = ['edit', 'values', 'path', 'wizard', 'public', 'order', 'remove', 'mail'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
// A server error's own text is never kept (../pkp-e2e-sec/security_policy.md).
const INTERNALS = /SQLSTATE|Stack trace|\.php(:| on line )\d+/;
const scrub = (v) => Array.isArray(v) ? v.map(scrub)
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, scrub(x)]))
    : typeof v === 'string' && INTERNALS.test(v) ? '(server error text; not kept)' : v;

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const {HostedJournalsPage, SettingsWizardPage, SiteJournalsList} = require(path.join(app.suiteDir, '../../../shared/playwright/pages/HostedJournalsPages.js'));
    const {SettingsPages} = require(path.join(app.suiteDir, '../../../shared/playwright/pages/ContextIdentityPages.js'));
    const W = A4.WORDS[app.name];
    const CT = app.contextTables;
    const cu = (p, rest = '') => app.url(`/index.php/${p}${rest}`);
    const itemRest = (C, loc = '/en') => isOJS ? `${loc}/article/view/${C.item.id}` : isOMP ? `${loc}/catalog/book/${C.item.id}` : `${loc}/preprint/view/${C.item.id}`;
    let part = '', out = {};
    const save = () => record(`k2-facts-${part}`, scrub(out));
    const step = async (name, fn) => {
        const t0 = Date.now();
        try { out[name] = await fn(); } catch (e) { out[name] = {FAILED: flat(e && e.message, 400)}; console.log(`[k2] ${app.name} ${part} FAILED ${name}: ${flat(e && e.message, 200)}`); }
        console.log(`[k2] ${app.name} ${part} ${name} ${Math.round((Date.now() - t0) / 100) / 10}s`);
        save();
        return out[name];
    };

    // ---- a browser with its own helpers
    const browser = async () => {
        const {page, close} = await launch(app);
        const errors = QC.watchErrors(page);
        const dialogs = [];
        page.on('dialog', (d) => { dialogs.push({type: d.type(), message: flat(d.message(), 200)}); d.accept().catch(() => {}); });
        const hosted = new HostedJournalsPage(page, W);
        const snap = async (name) => {
            const s = await screen(page).catch((e) => ({screenError: flat(e.message, 200), text: {}, notices: []}));
            const n = `k2-${part}-${name}`;
            if (INTERNALS.test(JSON.stringify(s))) record(n, {url: s.url, title: s.title, notices: s.notices, withheld: 'server error text; not kept'});
            else { record(n, s); await shot(page, n).catch(() => {}); }
            return s;
        };
        // where an address leads: the chain of the page's own navigations
        const visit = async (url, name) => {
            const chain = [];
            const on = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) chain.push(`${r.status()} ${rel(r.url())}`); } catch { /* gone */ } };
            page.on('response', on);
            await page.goto(url).catch((e) => chain.push(`error ${flat(e.message, 120)}`));
            await idle(page).catch(() => {});
            page.off('response', on);
            const s = name ? await snap(name) : {title: await page.title(), notices: []};
            const body = flat(await page.locator('body').innerText().catch(() => ''), 20_000) || '';
            return {asked: rel(url), chain, landed: rel(page.url()), title: s.title, h1: flat(await page.locator('h1').first().innerText().catch(() => ''), 120),
                loginForm: await page.locator('form#login').count(), denied: /does not have access to this operation/.test(body), notFound: /404 Not Found/.test(body), body};
        };
        const brief = (v) => { const {body, ...x} = v; return x; };
        const go = async (url) => { await page.goto(url); await idle(page).catch(() => {}); };
        const fillLogin = async (u) => {
            await page.locator('input#username').fill(u);
            await page.locator('input#password').evaluate((el) => el.removeAttribute('maxlength'));
            await page.locator('input#password').fill(users.getPassword(u));
            const chain = [];
            const on = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) chain.push(`${r.status()} ${rel(r.url())}`); } catch { /* gone */ } };
            page.on('response', on);
            await page.locator('form#login button[type="submit"]').click();
            await page.waitForURL((x) => !/\/login/.test(x.pathname), {timeout: 15_000, waitUntil: 'commit'}).catch(() => {});
            await idle(page).catch(() => {}); await sleep(300);
            page.off('response', on);
            return {landed: rel(page.url()), title: await page.title(), chain};
        };
        const as = async (u, ctxPath = 'index') => { await signOut(page).catch(() => {}); await page.goto(cu(ctxPath, '/en/login')); return fillLogin(u); };
        return {page, close, errors, dialogs, hosted, snap, visit, brief, go, fillLogin, as};
    };
    // a signed-out visitor, in a browser of its own, closed after
    const visitor = async (fn) => { const V = await browser(); try { return await fn(V); } finally { await V.close(); } };
    const siteList = async (names, snapName) => visitor(async (V) => {
        await V.go(app.url('/index.php/index/en')); if (snapName) await V.snap(snapName);
        return new SiteJournalsList(V.page, {table: W.table}).orderOf(names);
    });
    const registerList = async (names, snapName) => visitor(async (V) => {
        await V.go(app.url('/index.php/index/en/user/register')); if (snapName) await V.snap(snapName);
        return (await new SiteJournalsList(V.page, {table: W.table}).registerNames()).filter((n) => names.includes(n));
    });
    const oai = async (C) => {
        const key = isOJS ? `article/${C.item.id}` : isOMP ? `publicationFormat/${(C.item.formats || [])[0]}` : `preprint/${C.item.id}`;
        return visitor(async (V) => {
            const get = async (q) => { const r = await V.page.request.get(app.url(`/index.php/index/oai?${q}`)); return {status: r.status(), body: await r.text()}; };
            const repo = ((await get('verb=Identify')).body.match(/<repositoryIdentifier>([^<]+)</) || [])[1];
            const r = await get(`verb=GetRecord&metadataPrefix=oai_dc&identifier=${encodeURIComponent(`oai:${repo}:${key}`)}`);
            return {id: `oai:${repo}:${key}`, status: r.status, deleted: /status="deleted"/.test(r.body), live: /<metadata>/.test(r.body), error: (r.body.match(/<error code="([^"]+)"/) || [])[1] || null, stamp: (r.body.match(/<datestamp>([^<]*)/) || [])[1] || null};
        });
    };
    const mailSince = async (since, mine) => {
        const res = await app.mail._get('/api/v1/messages', {limit: '250'});
        return (res.messages || []).filter((m) => new Date(m.Created) >= since).map((m) => ({at: m.Created, subject: m.Subject, to: (m.To || []).map((x) => x.Address), snippet: flat(m.Snippet, 120)})).filter((m) => !mine || m.to.some((x) => x.includes(mine)) || (m.snippet || '').includes(mine) || (m.subject || '').includes(mine));
    };

    // ---- seeds
    const issue = {volume: 1, number: 1, year: 2026};
    const mk = async (t, k, {context = {}, people = {}, extra = {}, withIssue = false} = {}) => {
        const p = `${t}${k.toLowerCase()}`;
        const us = Object.entries(people).map(([s, roles]) => ({username: `${t}${s}`, roles}));
        const spec = {tag: p, context: {name: `${t} ${k}`, acronym: `K2${k}`.slice(0, 8), country: 'CA', contactName: `K2 Contact ${k}`, contactEmail: `${p}c@mail.test`, ...context}, users: us, ...extra};
        if (isOJS && withIssue) spec.issues = [{...issue, published: true}];
        const r = await app.api.createContext(spec);
        return {key: k, path: p, id: r.contextId || r.id, name: typeof spec.context.name === 'string' ? spec.context.name : Object.values(spec.context.name)[0]};
    };
    const mkItem = async (C, submitter, {file = true, remote = false, published = true, more = {}} = {}) => {
        const spec = {tag: `${C.path}s`, context: C.path, submitter, title: `${C.key} item ${C.path}`, ...(published ? {published: true} : {submitted: true}), ...more};
        if (isOJS && published) spec.issue = issue;
        if (isOMP) spec.publicationFormats = [file ? {name: 'PDF', file: 'article.pdf'} : {name: 'PDF'}];
        else if (remote) spec.galleys = [{label: 'PDF', urlRemote: 'https://example.org/k2.pdf'}];
        else if (file) spec.galleys = [{label: 'PDF', file: isOJS ? 'article.pdf' : 'preprint.pdf'}];
        if (isOMP && more.chapters === undefined && published) spec.chapters = [{title: 'Chapter One', page: true, authors: [submitter]}];
        const r = await app.api.createSubmission(spec);
        C.item = {id: r.submissionId, pub: r.publicationId, formats: (r.publicationFormats || []).map((f) => f.id), title: spec.title};
        return C.item;
    };
    // the Site Administrator with no role in the journal (every scratch context enrols admin as a manager)
    const dropAdmin = (C) => sql(app, `delete from user_user_groups where user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${C.id})`);
    const giveAdmin = (C) => sql(app, `insert into user_user_groups (user_id, user_group_id, date_start) select u.user_id, g.user_group_id, now() - interval '1 day' from users u, user_groups g where u.username = 'admin' and g.context_id = ${C.id} and g.role_id = 16 order by g.user_group_id limit 1`);
    const rolesIn = (id) => sql(app, `select count(*) from user_groups where context_id = ${id}`);

    // ---- the form, as read
    const readForm = (form) => form.evaluate((f) => {
        const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
        const fields = [...f.querySelectorAll('.pkpFormField')].filter((x) => !(x.parentElement && x.parentElement.closest('.pkpFormField'))).map((ff) => ({
            label: clean((ff.querySelector('.pkpFormFieldLabel, legend') || {}).innerText), shown: ff.offsetParent !== null,
            desc: clean((ff.querySelector('.pkpFormField__description') || {}).innerText), err: clean([...ff.querySelectorAll('.pkpFieldError')].map((e) => e.innerText).join(' | ')),
            vals: [...ff.querySelectorAll('input:not([type=submit]), select, textarea')].map((i) => i.type === 'checkbox' || i.type === 'radio' ? `${i.name}=${i.value}:${i.checked}` : i.tagName === 'SELECT' ? (i.selectedOptions[0] ? clean(i.selectedOptions[0].text) : '') : (window.tinymce && i.id && window.tinymce.get(i.id)) ? window.tinymce.get(i.id).getContent() : i.value),
        }));
        const b = [...f.querySelectorAll('button')].find((x) => clean(x.innerText) === 'Save');
        return {fields, languages: [...f.querySelectorAll('.pkpFormLocales button')].map((x) => clean(x.innerText)), foot: clean((f.querySelector('.pkpFormErrors') || {}).innerText), saveDisabled: b ? b.disabled : null};
    });
    const shownOnly = (r) => ({...r, fields: r.fields.filter((f) => f.shown).map((f) => `${f.label} = ${flat(f.vals.join(' ; '), 160)}${f.err ? ` !! ${f.err}` : ''}`)});
    const rowText = async (B, id) => B.page.locator(`#contextGridContainer tr.gridRow[id$="-row-${id}"]`).first().locator('td').evaluateAll((tds) => tds.map((td) => { const c = td.cloneNode(true); c.querySelectorAll('a, script').forEach((e) => e.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); }));
    // "Save" in the window, with what showed beside the button and when the window went
    const saveWindow = async (B, win, ms = 4_500) => {
        const calls = []; const on = (r) => { if (r.request().method() !== 'GET' && /\/api\/v1\/contexts/.test(r.url())) calls.push(`${r.status()} ${r.request().headers()['x-http-method-override'] || r.request().method()} ${rel(r.url())}`); };
        B.page.on('response', on);
        await win.saveButton.click();
        const t0 = Date.now(), tl = [];
        while (Date.now() - t0 < ms) {
            const open = await win.root.count();
            const st = open ? (await win.form.locator('.pkpFormPage__status, [role="status"]').evaluateAll((es) => [...new Set(es.map((e) => e.innerText.trim()).filter(Boolean))]).catch(() => [])).join(' / ') : '';
            const l = tl[tl.length - 1];
            if (!l || l.open !== open || l.status !== st) tl.push({ms: Date.now() - t0, open, status: st});
            await sleep(60);
        }
        B.page.off('response', on);
        return {timeline: tl, calls, open: await win.root.count()};
    };
    const closeQuiet = async (win) => { if (await win.root.count()) await win.close().catch(() => {}); };
    // a journal made on "Create Journal"
    const createOnScreen = async (B, t, k, {enable = false} = {}) => {
        await B.hosted.goto();
        const win = await B.hosted.openCreate();
        const box = {enabledAtOpen: await win.enableBox.isChecked()};
        const C = {key: k, path: `${t}${k.toLowerCase()}`, name: `${t} ${k}`};
        await win.title().fill(C.name); await win.initials().fill('K2S'); await win.contactName.fill('K2 Screen'); await win.contactEmail.fill(`${C.path}c@mail.test`);
        await win.country.selectOption({label: 'Canada'}); await win.path.fill(C.path);
        if (await win.languageBox('en').count()) { await win.setBox(win.languageBox('en'), true); await win.primaryChoice('en').check(); }
        if (enable) await win.setBox(win.enableBox, true);
        const r = await win.pressSave(); box.status = r.status();
        await B.page.waitForURL(/admin\/wizard\/\d+/, {timeout: T});
        await idle(B.page).catch(() => {});
        C.id = Number((B.page.url().match(/wizard\/(\d+)/) || [])[1]); C.made = box;
        return C;
    };

    const P = {};

    // =================================================================== edit (Rule 8, A2, A7, A14's "Edit" half)
    P.edit = async () => {
        const t = tag('u59k2e');
        const S = {}; const B = await browser(); const {page, hosted} = B;
        try {
            await step('seed', async () => {
                S.E = await mk(t, 'E');
                S.F = await mk(t, 'F', {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}});
                S.N = await mk(t, 'N', {context: {country: undefined}});
                S.G = await mk(t, 'G', {context: {name: {fr_CA: `${t} G`}, acronym: {fr_CA: 'K2G'}, primaryLocale: 'fr_CA', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['fr_CA', 'en']}});
                S.L = await mk(t, 'L', {context: {name: {fr_CA: `${t} L`}, acronym: {fr_CA: 'K2L'}, primaryLocale: 'fr_CA', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['fr_CA']}});
                dropAdmin(S.E); return S;
            });
            await B.as('admin');
            await step('created on screen', async () => (S.C = await createOnScreen(B, t, 'C')));
            for (const k of ['E', 'F', 'N', 'G', 'C']) await step(`window ${k}`, async () => {
                await hosted.goto(); const win = await hosted.openEdit(S[k].path).catch(async (e) => { await B.snap(`window-${k}`); throw e; });
                await B.snap(`window-${k}`);
                const r = await readForm(win.form); const heading = flat(await win.heading.innerText());
                const langs = {languages: await win.languageBoxes.count(), primary: await win.primaryChoices.count()};
                let french = null; if (r.languages.length) { const b = win.form.locator('.pkpFormLocales button').last(); const label = flat(await b.innerText()); await b.click(); await sleep(400); french = {pressed: label, ...shownOnly(await readForm(win.form))}; }
                const asked = await win.close(); return {heading, ...langs, ...shownOnly(r), descs: r.fields.filter((f) => f.desc).map((f) => `${f.label}: ${f.desc}`), french, asked};
            });
            await step('window L raw', async () => { // the per-language boxes absent: the page object's ready() waits for the title box, so read past it
                await hosted.goto(); const c = await hosted.rowControls(S.L.path); await c.getByRole('link', {name: 'Edit', exact: true}).click();
                const root = page.getByRole('dialog').filter({has: page.locator('#context-urlPath-control')}); await root.locator('#context-urlPath-control').waitFor({timeout: T}); await idle(page); await sleep(800);
                const s = await B.snap('window-L-raw'); const form = root.locator('form').first(); const r = shownOnly(await readForm(form));
                await form.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2_500); const after = await root.count() ? shownOnly(await readForm(form)) : 'window gone'; const s2 = await B.snap('window-L-saved');
                return {dialog: flat(s.text.dialog, 900), form: r, afterSave: after, notices: s2.notices, dialogAfter: flat(s2.text.dialog, 900)};
            });
            await step('G save', async () => { // both languages under "Forms", the site's one empty
                await hosted.goto(); const win = await hosted.openEdit(S.G.path); await win.saveButton.click(); await sleep(2_000);
                const refused = shownOnly(await readForm(win.form)); const s = await B.snap('G-refused');
                await win.title('en').fill(`${t} G en`); await win.initials('en').fill('K2GE'); const filled = await saveWindow(B, win); await B.snap('G-saved');
                return {refused, notices: s.notices, filled};
            });
            await step('pk', async () => { await hosted.goto(); const win = await hosted.openEdit(app.contextPath); await B.snap('window-publicknowledge'); const r = shownOnly(await readForm(win.form)); const country = await win.countryChosen(); await win.close(); return {country, enabled: r.fields.filter((f) => /enabled/.test(f)), fields: r.fields}; });
            // ways out with a change unsaved, caret in the box and out of it
            for (const way of ['Close', 'Escape', 'outside']) for (const caret of ['in', 'out']) await step(`out ${way} caret ${caret}`, async () => {
                await hosted.goto(); const win = await hosted.openEdit(S.E.path); await sleep(1_000); const before = await win.title().inputValue();
                await win.title().click(); await win.title().press('End'); await page.keyboard.type(' UNSAVED'); if (caret === 'out') await win.title().blur();
                const d0 = B.dialogs.length; B.errors.take();
                if (way === 'Close') await win.closeButton.click(); else if (way === 'Escape') await page.keyboard.press('Escape'); else await page.mouse.click(8, 450);
                await sleep(1_200); const gone = !(await win.root.count()); const s = await B.snap(`out-${way}-${caret}`);
                const res = {before, gone, dialogs: B.dialogs.slice(d0), windowText: gone ? null : flat(s.text.dialog, 200), notices: s.notices, errors: B.errors.take()};
                if (!gone) { await hosted.goto(); res.leftByReload = true; }
                const w2 = await hosted.openEdit(S.E.path); res.reopened = await w2.title().inputValue(); await w2.close(); await hosted.goto(); res.row = await rowText(B, S.E.id); return res;
            });
            await step('out reload', async () => { await hosted.goto(); const win = await hosted.openEdit(S.E.path); await win.title().fill('UNSAVED'); const d0 = B.dialogs.length; await page.reload(); await hosted.expectOpen(); return {dialogs: B.dialogs.slice(d0), row: await rowText(B, S.E.id)}; });
            // an accepted save; the row; the "Remove" question; the reload (A2)
            await step('rename', async () => {
                await hosted.goto(); const before = await rowText(B, S.E.id); const win = await hosted.openEdit(S.E.path); await win.title().fill(`${t} E renamed`);
                const r = await saveWindow(B, win); const same = await rowText(B, S.E.id); await B.snap('renamed-row'); await pause(600);
                const d = await hosted.openRemove(S.E.path); const q = flat(await d.root.innerText()); await B.snap('renamed-remove-question'); await hosted.cancelRemove(d);
                const again = await hosted.openEdit(S.E.path); const inWindow = await again.title().inputValue(); await again.close();
                await hosted.goto(); const after = await rowText(B, S.E.id); const d2 = await hosted.openRemove(S.E.path); const q2 = flat(await d2.root.innerText()); await hosted.cancelRemove(d2);
                return {before, save: r, rowSamePage: same, removeAsks: q, editReopened: inWindow, rowAfterReload: after, removeAsksAfterReload: q2};
            });
            await step('path in the row', async () => { await hosted.goto(); const win = await hosted.openEdit(S.F.path); await win.path.fill(`${S.F.path}x`); const r = await saveWindow(B, win); const same = await rowText(B, S.F.id); await hosted.goto(); return {save: r, same, after: await rowText(B, S.F.id)}; });
            await step('no country', async () => {
                await hosted.goto(); const win = await hosted.openEdit(S.N.path); await win.setBox(win.enableBox, false); const r = await saveWindow(B, win, 2_500); const s = await B.snap('no-country'); const f = shownOnly(await readForm(win.form));
                await win.country.selectOption({label: 'Iceland'}); const disabled = await win.saveButton.isDisabled(); const r2 = await saveWindow(B, win); return {refused: r, form: f, notices: s.notices, disabledAfterPick: disabled, saved: r2};
            });
            for (const [k, box, v] of [['emptyTitle', 'title', ''], ['badEmail', 'contactEmail', 'not-an-email'], ['badPath', 'path', 'bad path!'], ['takenPath', 'path', 'publicknowledge'], ['zeros', 'path', '000']]) await step(`refused ${k}`, async () => {
                await hosted.goto(); const win = await hosted.openEdit(S.E.path); const b = box === 'title' ? win.title() : win[box]; const was = await b.inputValue(); await b.fill(v);
                const r = await saveWindow(B, win, 2_000); const s = await B.snap(`refused-${k}`); const f = shownOnly(await readForm(win.form)); await b.fill(`${was}`); await b.blur(); await sleep(300);
                const f2 = shownOnly(await readForm(win.form)); await win.close(); await hosted.goto(); return {save: r, errors: f.fields.filter((x) => / !! /.test(x)), foot: f.foot, disabled: f.saveDisabled, notices: s.notices, afterChange: {foot: f2.foot, disabled: f2.saveDisabled, errors: f2.fields.filter((x) => / !! /.test(x))}, row: await rowText(B, S.E.id)};
            });
            // A7: "Close" a set time after the form shows
            for (const kind of ['edit', 'create']) await step(`quick close ${kind}`, async () => {
                const rows = []; await hosted.goto();
                for (const delayMs of [0, 100, 200, 300, 400, 500, 700, 1_200]) {
                    if (kind === 'edit') { const c = await hosted.rowControls(S.E.path); await c.getByRole('link', {name: 'Edit', exact: true}).click(); } else await hosted.createLink.click();
                    const r = await QC.closeAndWatch(page, B.errors, {quick: true, delayMs}); rows.push({delayMs, ...r});
                }
                await B.snap(`quick-close-${kind}`); return rows;
            });
        } finally { await B.close(); }
    };
    const pause = sleep;

    // =================================================================== values (Rule 9)
    P.values = async () => {
        const t = tag('u59k2v'); const S = {}; const B = await browser(); const {page, hosted} = B;
        const readAll = async (who, key) => {
            const r = {};
            await B.as('admin'); await hosted.goto(); const win = await hosted.openEdit(S.V.path); r.edit = shownOnly(await readForm(win.form)).fields; await B.snap(`${key}-edit`); await win.close();
            const wiz = new SettingsWizardPage(page, W.wizard); await wiz.goto(S.V.id); const wf = await wiz.journalForm(); r.wizard = shownOnly(await readForm(wf.form)).fields; await B.snap(`${key}-wizard`);
            await B.as(`${t}mgr`, S.V.path); const st = new SettingsPages(page, S.V.path, {locale: 'en'});
            const m = await st.openJournalTab('Masthead'); r.masthead = shownOnly(await readForm(m.form)).fields; await B.snap(`${key}-masthead`);
            const c = await st.openJournalTab('Contact'); r.contact = shownOnly(await readForm(c.form)).fields; await B.snap(`${key}-contact`);
            return r;
        };
        try {
            await step('seed', async () => (S.V = await mk(t, 'V', {people: {mgr: ['manager']}})));
            await step('before', () => readAll('x', 'before'));
            await step('save in Edit', async () => {
                await B.as('admin'); await hosted.goto(); const win = await hosted.openEdit(S.V.path);
                await win.title().fill(`${t} EDIT`); await win.initials().fill('EDT'); if (await win.abbreviation().count()) await win.abbreviation().fill('Edt Abb');
                await win.country.selectOption({label: 'Iceland'}); await win.contactName.fill('Edit Contact'); await win.contactEmail.fill(`${t}edit@mail.test`); await win.typeRich(win.descriptionId(), 'Described in Edit');
                return saveWindow(B, win);
            });
            await step('after Edit', () => readAll('x', 'afterEdit'));
            await step('save in Settings', async () => {
                await B.as(`${t}mgr`, S.V.path); const st = new SettingsPages(page, S.V.path, {locale: 'en'}); const r = {};
                const m = await st.openJournalTab('Masthead'); await m.control('masthead-name-control').fill(`${t} MAST`); await m.control('masthead-acronym-control').fill('MST');
                if (await m.control('masthead-abbreviation-control').count()) await m.control('masthead-abbreviation-control').fill('Mst Abb');
                await m.control('masthead-country-control').selectOption({label: 'Norway'}); await m.typeRich('masthead-description-control', 'Described on Masthead');
                r.masthead = (await m.pressSave()).status(); await sleep(1_500); await B.snap('masthead-saved');
                const c = await st.openJournalTab('Contact'); await c.control('contact-contactName-control').fill('Settings Contact'); await c.control('contact-contactEmail-control').fill(`${t}settings@mail.test`);
                await c.control('contact-supportName-control').fill('Settings Support'); await c.control('contact-supportEmail-control').fill(`${t}support@mail.test`);
                r.contact = (await c.pressSave()).status(); await sleep(1_500); await B.snap('contact-saved'); return r;
            });
            await step('after Settings', () => readAll('x', 'afterSettings'));
            await step('save in wizard', async () => {
                await B.as('admin'); const wiz = new SettingsWizardPage(page, W.wizard); await wiz.goto(S.V.id); const f = await wiz.journalForm();
                await f.title().fill(`${t} WIZ`); await f.initials().fill('WIZ'); const ab = f.form.locator('[id="context-abbreviation-control-en"]'); if (await ab.count()) await ab.fill('Wiz Abb');
                await f.form.locator('#context-country-control').selectOption({label: 'Chile'}); await f.contactName.fill('Wizard Contact'); await f.form.locator('#context-contactEmail-control').fill(`${t}wiz@mail.test`); await f.typeRich(f.descriptionId(), 'Described in wizard');
                const r = await f.pressSave(); await sleep(1_500); await B.snap('wizard-saved'); return r.status();
            });
            await step('after wizard', () => readAll('x', 'afterWizard'));
        } finally { await B.close(); }
    };

    // =================================================================== path (Rule 10, A5, q10)
    P.path = async () => {
        const t = tag('u59k2p'); const S = {}; const B = await browser(); const {page, hosted} = B;
        const PAGES = {readers: '/en/information/readers', authors: '/en/information/authors', librarians: '/en/information/librarians', submissions: '/en/about/submissions', about: '/en/about', privacy: '/en/about/privacy', contact: '/en/about/contact'};
        const bodyLinks = (V) => V.page.locator('.pkp_structure_main').first().locator('a[href]').evaluateAll((as) => as.map((a) => ({text: a.textContent.replace(/\s+/g, ' ').trim(), href: a.href})));
        const readPages = (C, p, key, old) => visitor(async (V) => {
            const r = {home: V.brief(await V.visit(cu(p, '/en'), `${key}-home`))};
            if (C.item) r.item = V.brief(await V.visit(cu(p, itemRest(C)), `${key}-item`));
            for (const [k, sub] of Object.entries(PAGES)) { const v = V.brief(await V.visit(cu(p, sub), `${key}-${k}`)); const links = v.notFound ? [] : await bodyLinks(V); r[k] = {...v, links: links.filter((l) => l.href.includes(`/index.php/`)).map((l) => ({text: l.text, href: rel(l.href), old: new RegExp(`/index\\.php/${old}([/?#]|$)`).test(l.href)}))}; }
            return r;
        });
        try {
            await step('seed', async () => { S.P = await mk(t, 'P', {people: {au: ['author'], mgr: ['manager']}, withIssue: true}); await mkItem(S.P, `${t}au`); return S.P; });
            await B.as('admin');
            await step('created on screen', async () => (S.C = await createOnScreen(B, t, 'C', {enable: true})));
            for (const k of ['P', 'C']) {
                const C = S[k]; if (!C) continue; const old = C.path, neu = `${C.path}new`;
                await step(`${k} before`, () => readPages(C, old, `${k}-before`, old));
                await step(`${k} change`, async () => { await hosted.goto(); const win = await hosted.openEdit(old); const f = (await readForm(win.form)).fields.find((x) => /^Path/.test(x.label)); await win.path.fill(neu); await B.snap(`${k}-path-typed`); const typed = flat(await win.path.locator('xpath=ancestor::div[contains(@class,"pkpFormField")][1]').innerText()); const r = await saveWindow(B, win); C.path = neu; return {field: f, typed, save: r}; });
                await step(`${k} old address`, () => visitor(async (V) => { const r = {}; for (const [n, sub] of [['home', ''], ['home en', '/en'], ['about', '/en/about'], ['login', '/en/login'], ['readers', PAGES.readers], ...(C.item ? [['item', itemRest(C)]] : [])]) r[n] = V.brief(await V.visit(cu(old, sub), n === 'home' ? `${k}-old-home` : null)); return r; }));
                const after = await step(`${k} after`, () => readPages(C, neu, `${k}-after`, old));
                // every link of the default texts to the old address, pressed
                await step(`${k} old links pressed`, () => visitor(async (V) => {
                    const r = [];
                    for (const pg of Object.keys(PAGES)) for (const l of ((after[pg] || {}).links || []).filter((x) => x.old)) {
                        await V.go(cu(neu, PAGES[pg])); const a = V.page.locator('.pkp_structure_main').first().locator(`a[href$="${l.href}"]`).first(); await a.click(); await V.page.waitForLoadState('load').catch(() => {}); await idle(V.page).catch(() => {});
                        const body = await V.page.locator('body').innerText().catch(() => ''); r.push({page: pg, text: l.text, to: l.href, landed: rel(V.page.url()), title: await V.page.title(), notFound: /404 Not Found/.test(body)});
                        if (/Register/i.test(l.text)) await V.snap(`${k}-old-register-pressed-${pg}`);
                    } return r;
                }));
            }
            if (!isOPS) await step('P text edited by the manager', async () => {
                await B.as(`${t}mgr`, S.P.path); const st = new SettingsPages(page, S.P.path, {locale: 'en'}); const f = await st.openWebsiteSetupTab('information'); await B.snap('information-form');
                const was = flat(await f.richContent('information-readerInformation-control'), 900); await f.typeRich('information-readerInformation-control', 'Edited by the manager'); const r = (await f.pressSave()).status(); await sleep(1_500);
                const now = await visitor(async (V) => { const v = await V.visit(cu(S.P.path, PAGES.readers), 'P-readers-edited'); return {body: flat(v.body, 800), old: (await bodyLinks(V)).filter((l) => l.href.includes(`/${t}p/`)).length}; }); return {was, status: r, now};
            });
            // every stored text that still names the old address, and the screens that show two more of them
            await step('P old address elsewhere', async () => {
                const old = S.P.path.replace(/new$/, ''); const stored = sql(app, `select setting_name || ' ' || coalesce(locale, '') from ${CT.settings} where ${CT.id} = ${S.P.id} and setting_value ~ '/${old}([/"?#<]|$)' order by 1`).split('\n').filter(Boolean);
                await B.as(`${t}au`, S.P.path); await B.go(cu(S.P.path, '/en/submission')); await B.snap('P-wizard-start'); const wizardLinks = (await page.locator('main a[href]').evaluateAll((as) => as.map((a) => ({text: a.textContent.trim(), href: a.href})))).filter((l) => l.href.includes(`/${old}/`)).map((l) => ({text: l.text, href: rel(l.href)}));
                await B.as(`${t}mgr`, S.P.path); await B.go(cu(S.P.path, '/en/management/settings/workflow#emails')); await page.locator('#emails-button').first().click().catch(() => {}); await sleep(1_500); await idle(page); await B.snap('P-emails'); const signature = await page.evaluate(() => { const e = ((window.tinymce && window.tinymce.get()) || []).find((x) => /emailSignature/.test(x.id)); return e ? e.getContent() : null; });
                return {stored, wizardLinks, signature: flat(signature, 500)};
            });
            await step('manager signs in at the new path', async () => { const r = await B.as(`${t}mgr`, S.P.path); await B.snap('manager-at-new-path'); return r; });
        } finally { await B.close(); }
    };

    // =================================================================== wizard (Rule 10's second half, A4)
    P.wizard = async () => {
        const t = tag('u59k2w'); const S = {}; const B = await browser(); const {page} = B; const w = A4.watch(page, app.baseURL);
        const acts = async (key, n) => {
            const r = {};
            const sub = async (k, fn) => { try { r[k] = await fn(); } catch (e) { r[k] = {FAILED: flat(e.message, 200)}; } const s = await B.snap(`${key}-${k}`); r[k].notices = s.notices; };
            await sub('title', async () => { const f = await A4.openForm(page, 'context'); await A4.statusGone(page, f); await f.locator('[id="context-name-control-en"]').fill(`${t} W ${n}`); return A4.saveForm(page, f, w); });
            await sub('appearance', async () => { const f = await A4.openForm(page, 'appearance'); return A4.saveForm(page, f, w); });
            await sub('indexing', async () => { const f = await A4.openForm(page, 'indexing'); await f.locator('[id*="searchDescription-control"]').first().fill(`k2 ${n}`); return A4.saveForm(page, f, w); });
            await sub('language', async () => { await page.locator('#setup-button').first().click(); await page.locator('#languages-button').first().click(); await idle(page); const heads = await page.locator('#languageGridContainer h4, #languageGridContainer .header').allInnerTexts().catch(() => []); const g = await A4.gridBox(page, '#languageGridContainer', /Fran|French/, 'Forms'); const x = await A4.pressBox(page, g.box, w, idle); const g2 = await A4.gridBox(page, '#languageGridContainer', /Fran|French/, 'Forms'); return {heading: flat(heads[0], 80), ...x, after: await g2.box.isChecked().catch(() => null)}; });
            await sub('plugin', async () => { await page.locator('#plugins-button').first().click(); await page.locator('#installed-button').first().click().catch(() => {}); await idle(page); const g = await A4.gridBox(page, '#pluginGridContainer', /Developed By/, 'Enabled'); const x = await A4.pressBox(page, g.box, w, idle); const g2 = await A4.gridBox(page, '#pluginGridContainer', /Developed By/, 'Enabled'); return {...x, after: await g2.box.isChecked().catch(() => null)}; });
            await sub('addUser', () => A4.pressAddUser(page, w, idle));
            r.stored = {name: sql(app, `select setting_value from ${CT.settings} where ${CT.id}=${S.W.id} and setting_name='name' and locale='en'`), search: sql(app, `select setting_value from ${CT.settings} where ${CT.id}=${S.W.id} and setting_name='searchDescription' and locale='en'`), forms: sql(app, `select setting_value from ${CT.settings} where ${CT.id}=${S.W.id} and setting_name='supportedFormLocales'`), plugin: sql(app, `select setting_value from plugin_settings where context_id=${S.W.id} and plugin_name='developedbyblockplugin' and setting_name='enabled'`)};
            return r;
        };
        try {
            await step('seed', async () => { S.W = await mk(t, 'W', {context: {supportedLocales: ['en', 'fr_CA']}}); dropAdmin(S.W); return S.W; });
            await B.as('admin'); const wiz = new SettingsWizardPage(page, W.wizard); await wiz.goto(S.W.id); await idle(page);
            await step('path save', async () => { const f = await A4.openForm(page, 'context'); await f.locator('#context-urlPath-control').fill(`${S.W.path}z`); const r = await A4.saveForm(page, f, w); const s = await B.snap('path-saved'); return {...r, notices: s.notices}; });
            await step('after path save', () => acts('stale', 'one'));
            await wiz.goto(S.W.id); await page.reload(); await idle(page);
            await step('after reload', () => acts('fresh', 'two'));
            // the "Enabled" box again once the Site Administrator holds the journal's manager role (the drive above is without one)
            await step('plugin box with a manager role', async () => {
                giveAdmin(S.W); await B.as('admin'); await wiz.goto(S.W.id); await idle(page); await page.locator('#plugins-button').first().click(); await page.locator('#installed-button').first().click().catch(() => {}); await idle(page);
                const g = await A4.gridBox(page, '#pluginGridContainer', /Developed By/, 'Enabled'); const x = await A4.pressBox(page, g.box, w, idle); const g2 = await A4.gridBox(page, '#pluginGridContainer', /Developed By/, 'Enabled'); const s = await B.snap('fresh-plugin-manager'); return {...x, after: await g2.box.isChecked().catch(() => null), notices: s.notices};
            });
            await step('unsaved, then another tab and another page', async () => {
                const f = await A4.openForm(page, 'context'); await f.locator('[id="context-acronym-control-en"]').fill('UNS'); const d0 = B.dialogs.length; await page.locator('#appearance-button').first().click(); await sleep(600); await page.locator('#context-button').first().click(); await sleep(400);
                const kept = await f.locator('[id="context-acronym-control-en"]').inputValue(); await B.go(app.url('/index.php/index/en/admin/contexts')); return {keptAcrossTabs: kept, dialogs: B.dialogs.slice(d0), stored: sql(app, `select setting_value from ${CT.settings} where ${CT.id}=${S.W.id} and setting_name='acronym' and locale='en'`)};
            });
        } finally { await B.close(); }
    };

    // =================================================================== public (Rule 11, A8, A9, q11, Settings 1)
    P.public = async () => {
        const t = tag('u59k2q'); const S = {}; const B = await browser(); const {page, hosted} = B;
        const people = {mgr: ['manager'], sub: ['sectionEditor'], au: ['author'], rd: ['reader'], ...(isOPS ? {bd: ['editorialBoardMember']} : {rv: ['externalReviewer'], cp: ['copyeditor']})};
        const levels = Object.keys(people);
        const addresses = async (C) => { // as its manager: the links the item page shows
            await B.as(`${t}mgr`, C.path); await B.go(cu(C.path, itemRest(C))); const links = await page.locator('a[href]').evaluateAll((as) => as.map((a) => a.href));
            const a = {home: cu(C.path, '/en'), about: cu(C.path, '/en/about'), item: cu(C.path, itemRest(C)), file: links.find((h) => /\/(article|preprint)\/view\/\d+\/\d+|\/catalog\/view\/\d+\//.test(h)), archive: isOJS ? cu(C.path, '/en/issue/archive') : isOMP ? cu(C.path, '/en/catalog') : cu(C.path, '/en/preprints')};
            if (isOJS) a.issue = links.find((h) => /\/issue\/view\/\d+/.test(h)); if (isOMP) { a.version = cu(C.path, `/en/catalog/book/${C.item.id}/version/${C.item.pub}`); a.chapter = links.find((h) => /\/chapter\/\d+/.test(h)); }
            return Object.fromEntries(Object.entries(a).filter(([, v]) => v));
        };
        const signedOut = (C, key) => visitor(async (V) => { const r = {}; for (const [k, u] of Object.entries(C.addr)) { const v = V.brief(await V.visit(u, `${key}-out-${k}`)); r[k] = {...v, sourceField: await V.page.locator('form#login input[name="source"]').inputValue({timeout: 500}).catch(() => null)}; } return r; });
        const signInFrom = (C, key, from, who) => visitor(async (V) => { const u = from === 'direct' ? cu(C.path, '/en/login') : C.addr[from]; const v = V.brief(await V.visit(u)); const r = await V.fillLogin(`${t}${who}`); const s = await V.snap(`${key}-in-${from}-${who}`); return {asked: rel(u), login: v.landed, landed: r.landed, title: s.title, chain: r.chain, back: rel(u) === r.landed}; });
        // the Login page's own links, each pressed alone, each from a fresh Login page
        const loginLinks = (C, key) => visitor(async (V) => {
            const r = {};
            const L = {
                'Register in the header': () => V.page.locator('#navigationUser').getByRole('link', {name: 'Register', exact: true}),
                'Register under the form': () => V.page.locator('form#login').getByRole('link', {name: 'Register', exact: true}),
                'Home in the trail': () => V.page.locator('.cmp_breadcrumbs').getByRole('link', {name: 'Home', exact: true}),
                'Forgot your password?': () => V.page.locator('form#login').getByRole('link', {name: 'Forgot your password?', exact: true}),
            };
            for (const [n, f] of Object.entries(L)) {
                const v = V.brief(await V.visit(key === 'enabled' ? cu(C.path, '/en/login') : C.addr ? C.addr.home : cu(C.path, '/en'))); const a = f(); const c = await a.count(); if (c !== 1) { r[n] = {matches: c, on: v.landed}; continue; }
                await loc(V.page, `Login page: "${n}"`, a); await a.click(); await V.page.waitForLoadState('load').catch(() => {}); await idle(V.page).catch(() => {}); const s = await V.snap(`${key}-login-${n.replace(/\W+/g, '-')}`);
                r[n] = {from: v.landed, landed: rel(V.page.url()), title: s.title, h1: flat(await V.page.locator('h1').first().innerText().catch(() => ''), 80), notices: s.notices, loginForm: await V.page.locator('form#login').count(), registerForm: await V.page.locator('form#register').count()};
            } return r;
        });
        const setEnabled = async (C, on) => { await B.as('admin'); await hosted.goto(); const win = await hosted.openEdit(C.path); await win.setBox(win.enableBox, on); return saveWindow(B, win); };
        try {
            await step('seed', async () => {
                S.D = await mk(t, 'D', {people, withIssue: true}); await mkItem(S.D, `${t}au`);
                S.R = await mk(t, 'R', {people: {mgr: ['manager'], au: ['author'], rd: ['reader']}, withIssue: true, extra: {restrictSiteAccess: true}}); await mkItem(S.R, `${t}au`);
                S.X = await mk(t, 'X', {}); return S;
            });
            await step('addresses', async () => { S.D.addr = await addresses(S.D); S.R.addr = await addresses(S.R); return {D: S.D.addr, R: S.R.addr}; });
            const names = () => [S.D.name, S.R.name, S.X.name];
            await step('ticked', async () => ({site: await siteList(names(), 'ticked-site'), register: await registerList(names(), 'ticked-register'), oai: await oai(S.D), visitor: await signedOut(S.D, 'ticked')}));
            await step('untick', () => setEnabled(S.D, false));
            await step('row, Edit and wizard while unticked', async () => {
                await hosted.goto(); await B.snap('unticked-hosted'); const row = await rowText(B, S.D.id); const win = await hosted.openEdit(S.D.path); const box = await win.enableBox.isChecked(); await win.initials().fill('K2DD'); const saved = await saveWindow(B, win);
                await hosted.goto(); const wiz = await hosted.openWizard(S.D.path, W.wizard); await idle(page); await B.snap('unticked-wizard'); const f = await wiz.journalForm(); const initials = await f.initials().inputValue(); await f.initials().fill('K2DW'); const ws = (await f.pressSave()).status(); return {row, box, saved, wizard: {url: rel(page.url()), initials, save: ws}};
            });
            await step('unticked', async () => ({site: await siteList(names(), 'unticked-site'), register: await registerList(names(), 'unticked-register'), oai: await oai(S.D), visitor: await signedOut(S.D, 'unticked')}));
            await step('unticked sign-ins', async () => { const r = {}; for (const who of levels) { r[`${who} direct`] = await signInFrom(S.D, 'unticked', 'direct', who); r[`${who} item`] = await signInFrom(S.D, 'unticked', 'item', who); } for (const a of ['about', 'file']) if (S.D.addr[a]) r[`rd ${a}`] = await signInFrom(S.D, 'unticked', a, 'rd'); return r; });
            await step('unticked signed in', async () => { const r = {}; for (const who of [...levels, 'admin']) { await B.as(who === 'admin' ? 'admin' : `${t}${who}`); r[who] = {}; for (const a of ['home', 'item']) r[who][a] = B.brief(await B.visit(S.D.addr[a], `unticked-${who}-${a}`)); } return r; });
            await step('unticked login links', () => loginLinks(S.D, 'unticked'));
            await step('reset there', () => visitor(async (V) => { // "an account can be reset there"
                const since = new Date(Date.now() - 1_000); await V.visit(S.D.addr.home); await V.page.locator('form#login').getByRole('link', {name: 'Forgot your password?', exact: true}).click(); await idle(V.page);
                await V.page.locator('input[name="email"]').fill(`${t}rd@mail.test`); await V.page.locator('form#lostPasswordForm button[type="submit"], .page_lost_password button[type="submit"]').first().click(); await idle(V.page); const s = await V.snap('unticked-reset-asked'); let m = null;
                for (let i = 0; i < 20 && !m; i++) { await sleep(500); m = (await mailSince(since, `${t}rd`))[0]; } if (!m) return {page: flat(s.text.main, 400), mail: null};
                const list = await app.mail._get('/api/v1/messages', {limit: '100'}); const id = (list.messages || []).find((x) => x.Subject === m.subject && (x.To || []).some((y) => y.Address === `${t}rd@mail.test`)).ID; const full = await app.mail._get(`/api/v1/message/${id}`, {}); const url = ((full.HTML || full.Text || '').match(/https?:\/\/[^"'\s<]*resetPassword[^"'\s<]*/) || [])[0];
                const v = url ? V.brief(await V.visit(url.replace(/&amp;/g, '&'), 'unticked-reset-link')) : null; return {page: flat(s.text.main, 400), subject: m.subject, link: v ? {landed: v.landed.replace(/confirm=[^&]*|token=[^&]*|\/[0-9a-f]{20,}/g, '…'), title: v.title, h1: v.h1} : null, passwordBoxes: await V.page.locator('input[type="password"]').count()};
            }));
            await step('control restrictSiteAccess', async () => ({visitor: await signedOut(S.R, 'closed'), mgr: await signInFrom(S.R, 'closed', 'item', 'mgr'), rdAbout: await signInFrom(S.R, 'closed', 'about', 'rd'), rdFile: S.R.addr.file ? await signInFrom(S.R, 'closed', 'file', 'rd') : null}));
            await step('control closed login links', () => loginLinks(S.R, 'closed'));
            await step('control enabled login links', () => loginLinks(S.X, 'enabled'));
            await step('tick again', async () => { const s = await setEnabled(S.D, true); return {save: s, site: await siteList(names(), 'again-site'), register: await registerList(names()), oai: await oai(S.D), visitor: await signedOut(S.D, 'again')}; });
            await step('created on screen, left unticked', async () => { await B.as('admin'); S.C = await createOnScreen(B, t, 'C'); return {made: S.C.made, site: await siteList([S.C.name]), register: await registerList([S.C.name]), home: await visitor(async (V) => V.brief(await V.visit(cu(S.C.path, '/en'), 'created-unticked-home'))), links: await loginLinks(S.C, 'created')}; });
        } finally { await B.close(); }
    };

    // =================================================================== order (Rules 12, 13)
    P.order = async () => {
        const t = tag('u59k2o'); const S = {}; const B = await browser(); const {page, hosted} = B; let ps = [];
        const switcher = async () => { const sw = page.locator('header .app__contexts').first(); if (!(await sw.count())) return null; await sw.locator('button').first().click(); await sleep(600); const l = await sw.locator('a').evaluateAll((as) => as.filter((a) => a.offsetParent !== null).map((a) => a.textContent.replace(/\s+/g, ' ').trim())); await sw.locator('button').first().click().catch(() => {}); return l.filter((x) => x.startsWith(t)); };
        const mode = () => page.evaluate(() => { const g = document.querySelector('#contextGridContainer'); const vis = (e) => e.offsetParent !== null; const clean = (e) => e.innerText.replace(/\s+/g, ' ').trim(); return {headerLinks: [...g.querySelectorAll('.header a')].filter(vis).map((a) => ({text: clean(a), disabled: a.getAttribute('disabled'), cls: a.className})), finish: [...g.querySelectorAll('.order_finish_controls a, .order_finish_controls button')].filter(vis).map(clean), rows: g.querySelectorAll('tr.gridRow').length, handles: g.querySelectorAll('tr.gridRow.ui-sortable-handle, tr.gridRow.ui-sortable-helper').length, arrows: [...g.querySelectorAll('tr.gridRow a.show_extras')].filter(vis).length, moveIcons: [...g.querySelectorAll('tr.gridRow .pkp_linkaction_moveItem')].filter(vis).length}; });
        const everywhere = async (key) => { const n = [S.A.name, S.B.name, S.C.name]; await hosted.goto(); const r = {table: await hosted.orderOf(ps), site: await siteList(n, `${key}-site`), register: await registerList(n, `${key}-register`), adminSwitcher: await switcher()}; await B.as(`${t}two`, S.A.path); await B.go(cu(S.A.path, '/en/submissions')); r.ownSwitcher = await switcher(); await B.snap(`${key}-own-switcher`); await B.as('admin'); return r; };
        try {
            await step('seed', async () => { for (const k of ['A', 'B', 'C']) S[k] = await mk(t, k, {people: k === 'A' ? {two: ['manager']} : {}, extra: {}}); ps = ['A', 'B', 'C'].map((k) => S[k].path); return S; });
            await step('seed the same account in all three', async () => { for (const k of ['B', 'C']) sql(app, `insert into user_user_groups (user_id, user_group_id, date_start) select u.user_id, g.user_group_id, now() - interval '1 day' from users u, user_groups g where u.username = '${t}two' and g.context_id = ${S[k].id} and g.role_id = 16 order by g.user_group_id limit 1`); return sql(app, `select count(*) from user_user_groups x join users u using (user_id) where u.username = '${t}two'`); });
            await B.as('admin');
            await step('before', () => everywhere('before'));
            await step('order mode', async () => {
                await hosted.goto(); const before = await mode(); await hosted.startOrdering(); await B.snap('mode'); const during = await mode(); await loc(page, '"Done" under the table', hosted.doneControl); await loc(page, '"Cancel ordering" under the table', hosted.cancelOrderingControl);
                const press = {}; for (const [n, l] of [['Create', hosted.createLink], ['Order', hosted.orderLink]]) { let err = null; await l.click({timeout: 5_000}).catch((e) => (err = flat(e.message, 120))); await sleep(1_200); press[n] = {err, windows: await page.locator('[role="dialog"]:visible').count(), stillOrdering: await hosted.doneControl.isVisible()}; }
                const s = await B.snap('mode-pressed'); await hosted.cancelOrdering(); return {before, during, press, notices: s.notices, after: await mode()};
            });
            await step('drag and Done', async () => { await hosted.goto(); await hosted.startOrdering(); await hosted.drag(ps[2], ps[0]); await sleep(500); const dragged = await hosted.orderOf(ps); const r = await hosted.done(); const same = await hosted.orderOf(ps); await B.snap('done'); return {dragged, status: r.status(), samePage: same, mode: await mode()}; });
            await step('after Done', () => everywhere('done'));
            await step('drag and Cancel', async () => { await hosted.goto(); await hosted.startOrdering(); await hosted.drag(ps[0], ps[2]); await sleep(500); const dragged = await hosted.orderOf(ps); await hosted.cancelOrdering(); await B.snap('cancelled'); const same = await hosted.orderOf(ps); const m = await mode(); await hosted.goto(); return {dragged, samePage: same, mode: m, reloaded: await hosted.orderOf(ps)}; });
            await step('drag and reload', async () => { await hosted.startOrdering(); await hosted.drag(ps[0], ps[2]); await sleep(500); const dragged = await hosted.orderOf(ps); const d0 = B.dialogs.length; await page.reload(); await hosted.expectOpen(); return {dragged, dialogs: B.dialogs.slice(d0), reloaded: await hosted.orderOf(ps)}; });
            await step('drag and leave, then Back', async () => { await B.go(app.url('/index.php/index/en/admin')); await hosted.main.getByRole('link', {name: W.hosted, exact: true}).click(); await hosted.expectOpen(); await hosted.startOrdering(); await hosted.drag(ps[0], ps[2]); await sleep(500); const d0 = B.dialogs.length; await hosted.trail.getByRole('link', {name: 'Administration'}).click(); await page.waitForURL(/\/admin\/?$/); await page.goBack(); await hosted.expectOpen(); return {dialogs: B.dialogs.slice(d0), back: await hosted.orderOf(ps), mode: await mode()}; });
            await step('put back', async () => { await hosted.goto(); await hosted.startOrdering(); await hosted.drag(ps[0], ps[2]); await sleep(300); await hosted.drag(ps[1], ps[2]); await sleep(300); await hosted.done(); await hosted.goto(); return hosted.orderOf(ps); });
        } finally { await B.close(); }
    };

    // =================================================================== remove (Rules 14, 15, Side effects, A10, A15, q4, q5)
    P.remove = async () => {
        const t = tag('u59k2r'); const S = {}; const B = await browser(); const {page, hosted} = B;
        const filesDir = (C) => { const d = path.join(path.dirname(app.root), 'files'); const hit = fs.existsSync(d) ? fs.readdirSync(d).filter((x) => x.startsWith(app.name) && !/-ds\d/.test(x)).map((x) => path.join(d, x, isOJS ? 'journals' : isOMP ? 'presses' : 'contexts', String(C.id))).filter((x) => fs.existsSync(x)) : []; return hit.length; };
        // every table with a column naming the context, and its rows for this one
        const counts = (C) => { const cols = sql(app, `select table_name || '.' || column_name from information_schema.columns where table_schema = 'public' and column_name in ('context_id', '${CT.id}') order by 1`).split('\n').filter(Boolean); const r = {}; for (const c of cols) { const [tb, co] = c.split('.'); const n = sql(app, `select count(*) from "${tb}" where ${co} = ${C.id}`); if (n !== '0') r[c] = Number(n); } return r; };
        const subCounts = (C) => C.item ? {submission_files: sql(app, `select count(*) from submission_files where submission_id = ${C.item.id}`), publications: sql(app, `select count(*) from publications where submission_id = ${C.item.id}`), authors: sql(app, `select count(*) from authors where publication_id = ${C.item.pub}`), stage_assignments: sql(app, `select count(*) from stage_assignments where submission_id = ${C.item.id}`)} : null;
        const look = (C, key) => visitor(async (V) => { // signed out
            const r = {home: V.brief(await V.visit(cu(C.path, '/en'), `${C.key}-${key}-home`))}; r.menu = await V.page.locator('#navigationPrimary a').evaluateAll((as) => as.map((a) => a.textContent.trim())).catch(() => []); r.userMenu = await V.page.locator('#navigationUser a').evaluateAll((as) => as.map((a) => a.textContent.trim())).catch(() => []);
            r.about = V.brief(await V.visit(cu(C.path, '/en/about'))); r.login = V.brief(await V.visit(cu(C.path, '/en/login'))); r.register = V.brief(await V.visit(cu(C.path, '/en/user/register'), `${C.key}-${key}-register`));
            if (C.item) { const v = await V.visit(cu(C.path, itemRest(C)), `${C.key}-${key}-item`); r.item = V.brief(v); r.contributors = await V.page.locator('.authors .name, .item.authors li .name').allInnerTexts().catch(() => []); const f = await V.page.locator('a.obj_galley_link, a.cmp_download_link').first().getAttribute('href').catch(() => null); C.file = C.file || f; if (C.file) { r.fileView = V.brief(await V.visit(C.file, `${C.key}-${key}-file`)); const dl = await V.page.request.get(C.file.replace('/view/', '/download/')); r.fileDownload = {status: dl.status(), type: dl.headers()['content-type'], size: (await dl.body().catch(() => Buffer.alloc(0))).length}; } }
            return r;
        });
        const asAdmin = async (C, key) => { await B.as('admin'); const r = {}; for (const [k, sub] of [['settings', '/en/management/settings/context'], ['website', '/en/management/settings/website'], ['access', '/en/management/settings/access'], ['submissions', '/en/submissions'], ['home', '/en']]) r[k] = B.brief(await B.visit(cu(C.path, sub), `${C.key}-${key}-admin-${k}`)); return r; };
        // "Remove" › "OK": the window while it lasts, its ways out, the row
        const press = async (C, key, {watchMs = 15_000, escape = false} = {}) => {
            await B.as('admin'); await hosted.goto(); const d = await hosted.openRemove(C.path); await sleep(600); const s0 = await B.snap(`${C.key}-${key}-confirm`); const r = {question: flat(s0.text.dialog, 400)}; await loc(page, '"Remove" window "OK"', d.button('OK'));
            B.errors.take(); const d0 = B.dialogs.length; const answered = page.waitForResponse((x) => /delete-context/.test(x.url()), {timeout: 60_000}).catch(() => null);
            await d.button('OK').click(); const t0 = Date.now(); const tl = []; const a = await answered; r.status = a ? a.status() : null; r.answeredMs = Date.now() - t0;
            while (Date.now() - t0 < r.answeredMs + watchMs) { const open = await d.root.count(); const st = open ? {open, ok: await d.button('OK').isDisabled().catch(() => null), cancel: await d.button('Cancel').isDisabled().catch(() => null), close: await d.root.getByRole('button', {name: 'Close'}).count()} : {open}; const l = tl[tl.length - 1]; if (!l || JSON.stringify(l.st) !== JSON.stringify(st)) tl.push({ms: Date.now() - t0, st}); if (!open) break; await sleep(200); }
            r.timeline = tl; const s = await B.snap(`${C.key}-${key}-after-ok`); r.windowText = flat(s.text.dialog, 400); r.notices = s.notices; r.errors = B.errors.take(); await sleep(1_500); r.rowSamePage = await hosted.orderOf([C.path]);
            if (await d.root.count()) { const c = d.button('Cancel'); r.cancelPress = await c.click({timeout: 3_000}).then(() => 'pressed').catch((e) => flat(e.message, 100)); await sleep(700); r.afterCancel = await d.root.count(); if (escape || true) { await page.keyboard.press('Escape'); await sleep(900); r.afterEscape = await d.root.count(); await page.mouse.click(8, 450); await sleep(900); r.afterOutside = await d.root.count(); await B.snap(`${C.key}-${key}-after-escape`); } }
            r.dialogs = B.dialogs.slice(d0); await hosted.goto(); r.rowAfterReload = await hosted.orderOf([C.path]); await B.snap(`${C.key}-${key}-reloaded`); return r;
        };
        const profileRoles = async (u) => { const r = await B.as(u); const s = await B.snap(`profile-landing-${u.replace(t, '')}`); const o = {landed: r.landed, title: r.title, loginForm: await page.locator('form#login').count(), body: flat(s.text.main, 200)}; await B.go(app.url('/index.php/index/en/user/profile')); await page.getByRole('tab', {name: 'Roles', exact: true}).or(page.getByRole('link', {name: 'Roles', exact: true})).first().click(); await sleep(900); const q = await B.snap(`profile-roles-${u.replace(t, '')}`); const txt = q.text.main || ''; o.names = Object.values(S).filter((C) => txt.includes(C.name)).map((C) => C.key); o.text = flat(txt, 700); o.ticked = await page.locator('input[type="checkbox"]:checked').evaluateAll((es) => es.map((e) => (e.closest('label') || e.parentElement).innerText.replace(/\s+/g, ' ').trim())); return o; };
        const tasks = async (key) => { await B.as('admin'); await B.go(app.url('/index.php/index/en/admin')); const b = page.locator('header').getByRole('button', {name: /Tasks/}).first(); const label = flat(await b.innerText()); await b.click(); await sleep(1_200); const s = await B.snap(`tasks-${key}`); return {label, lines: Object.values(S).filter((C) => C.item && (s.text.dialog || '').includes(C.item.title)).map((C) => C.key), head: flat(s.text.dialog, 500)}; };
        // (the seed key navigationMenuItems with a menu answers 500 on stable-3_5_0, 2027-01-01; every journal has its default menus)
        const full = {enableAnnouncements: true, announcements: [{title: 'K2 announcement'}], highlights: [{title: 'K2 highlight', url: 'https://example.org/', urlText: 'Open'}], emailTemplates: [{alternateTo: 'DISCUSSION_NOTIFICATION_PRODUCTION', name: 'K2 tpl', subject: 'K2 subject', body: 'K2 body'}], components: {'K2 Component': {}}, plugins: {webfeedplugin: {enabled: true}}, libraryFiles: undefined, ...(isOPS ? {} : {reviewForms: [{title: 'K2 form', elements: [{question: 'Q', type: 'textarea'}]}]}),
            ...(isOJS ? {institutions: [{name: 'K2 Library', ipRanges: ['10.8.8.0/24']}], payments: {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'pay'}, subscriptionTypes: [{name: 'K2 type', cost: 10, currency: 'USD', duration: 12}]} : {}), ...(isOMP ? {series: [{title: 'K2 Series', path: 'k2-series'}]} : {})};
        delete full.libraryFiles;
        try {
            await step('seed', async () => {
                S.K = await mk(t, 'K', {people: {both: ['author']}}); // the journal that stays
                S.F = await mk(t, 'F', {people: {mgr: ['manager'], au: ['author'], both: ['author'], rd: ['reader']}, withIssue: true, extra: {...full, ...(isOJS ? {subscriptions: [{user: `${t}rd`, type: 'K2 type'}]} : {})}}); await mkItem(S.F, `${t}au`, {file: !isOJS}); // everything a journal holds; {OJS} no galley file
                S.Z = await mk(t, 'Z'); // nothing in it
                S.T = await mk(t, 'T', {people: {tau: ['author']}}); await mkItem(S.T, `${t}tau`, {file: false, published: false, more: isOMP ? {publicationFormats: undefined} : {}}); // a task of the Site Administrator
                if (isOJS) { S.G = await mk(t, 'G', {people: {gmgr: ['manager'], gau: ['author'], both: ['author'], grd: ['reader']}, withIssue: true}); await mkItem(S.G, `${t}gau`, {file: true}); // (1) a published PDF galley
                    S.U = await mk(t, 'U', {people: {uau: ['author']}}); await mkItem(S.U, `${t}uau`, {file: true, published: false}); // (2) an unpublished one
                    S.M = await mk(t, 'M', {people: {mau: ['author']}, withIssue: true}); await mkItem(S.M, `${t}mau`, {file: false, remote: true}); // (3) a remote address
                } else S.I = await mk(t, 'I', {people: {gmgr: ['manager'], gau: ['author'], grd: ['reader']}, extra: {institutions: [{name: 'K2 Library', ipRanges: ['10.8.8.0/24']}]}}); // holds an institution
                if (S.I) await mkItem(S.I, `${t}gau`, {file: true});
                return S;
            });
            await step('tasks before', () => tasks('before'));
            await step('Cancel', async () => { await B.as('admin'); await hosted.goto(); const d = await hosted.openRemove(S.Z.path); await hosted.cancelRemove(d); const same = await hosted.orderOf([S.Z.path]); await hosted.goto(); return {same, reloaded: await hosted.orderOf([S.Z.path]), home: await visitor(async (V) => V.brief(await V.visit(cu(S.Z.path, '/en'))))}; });
            for (const k of isOJS ? ['F', 'Z', 'T', 'M', 'G', 'U'] : ['F', 'Z', 'T', 'I']) {
                const C = S[k]; if (!C) { out[`${k} skipped`] = true; continue; }
                await step(`${k} before`, async () => ({visitor: await look(C, 'before'), counts: counts(C), sub: subCounts(C), filesDir: filesDir(C), oai: C.item && (k === 'F' || k === 'G') ? await oai(C) : null, asManager: k === 'G' || k === 'I' ? await (async () => { const r = await B.as(`${t}gmgr`, C.path); await B.snap(`${k}-before-manager`); return r; })() : null}));
                const r = await step(`${k} remove`, () => press(C, 'first', {escape: true}));
                const stays = (r.rowAfterReload || []).length > 0; C.stays = stays;
                await step(`${k} after`, async () => ({stays, visitor: await look(C, 'after'), counts: counts(C), sub: subCounts(C), filesDir: filesDir(C), oai: C.item && (k === 'F' || k === 'G') ? await oai(C) : null, admin: await asAdmin(C, 'after'), site: await siteList([C.name]), register: await registerList([C.name])}));
                if (stays) {
                    await step(`${k} what its row still does`, async () => { const x = {}; await hosted.goto(); const win = await hosted.openEdit(C.path); x.edit = shownOnly(await readForm(win.form)).fields.length; await B.snap(`${k}-half-edit`); await win.close(); await hosted.goto(); const wiz = await hosted.openWizard(C.path, W.wizard); await idle(page); await B.snap(`${k}-half-wizard`); x.wizard = {url: rel(page.url()), h1: flat(await wiz.heading.innerText())}; await page.locator('#users-button').first().click().catch(() => {}); await sleep(900); const s = await B.snap(`${k}-half-wizard-users`); x.users = flat(s.text.main, 500); return x; });
                    await step(`${k} its people sign in`, async () => { const x = {}; for (const u of ['gmgr', 'gau', 'grd', 'uau'].filter((u) => k === 'U' ? u === 'uau' : u !== 'uau')) { x[u] = await B.as(`${t}${u}`, C.path); await B.snap(`${k}-half-${u}`); x[u].settings = u === 'gmgr' ? B.brief(await B.visit(cu(C.path, '/en/management/settings/context'), `${k}-half-gmgr-settings`)) : undefined; } return x; });
                    await step(`${k} second Remove`, () => press(C, 'second'));
                    if (k === 'G') await step('G at the harvesting address', () => visitor(async (V) => { const r = await V.page.request.get(app.url(`/index.php/index/oai?verb=ListRecords&metadataPrefix=oai_dc`)); const b = await r.text(); const id = new RegExp(`<header( status="deleted")?>\\s*<identifier>[^<]*:article/${C.item.id}<`, 'g'); return {status: r.status(), headers: [...b.matchAll(id)].map((m) => (m[1] ? 'deleted' : 'live')), token: /<resumptionToken/.test(b)}; }));
                }
            }
            await step('tasks after', () => tasks('after'));
            await step('accounts', async () => ({only: await profileRoles(`${t}au`), both: await profileRoles(`${t}both`), bothAtKeeper: B.brief(await B.visit(cu(S.K.path, '/en/submissions'), 'both-at-keeper')), manager: await profileRoles(`${t}mgr`), stored: sql(app, `select count(*) from users where username like '${t}%'`)}));
            await step('unused', async () => ({switcher: null}));
        } finally { await B.close(); }
    };

    // =================================================================== mail (Side effects, last bullet)
    P.mail = async () => {
        const t = tag('u59k2m'); const S = {}; const B = await browser(); const {page, hosted} = B; let since;
        const notes = () => sql(app, `select count(*) from notifications where context_id in (${[S.M, S.C].filter(Boolean).map((C) => C.id).join(',')})`);
        try {
            await step('seed', async () => { S.M = await mk(t, 'M', {people: {mgr: ['manager'], au: ['author'], rd: ['reader']}, withIssue: true}); await mkItem(S.M, `${t}au`, {file: false}); await sleep(2_500); since = new Date(Date.now() - 500); return {...S.M, notifications: notes()}; });
            await step('actions', async () => {
                const r = {}; await B.as('admin'); S.C = await createOnScreen(B, t, 'C', {enable: true}); r.created = S.C.made;
                const edit = async (C, fn) => { await hosted.goto(); const win = await hosted.openEdit(C.path); await fn(win); return (await saveWindow(B, win)).calls; };
                r.rename = await edit(S.M, (w) => w.title().fill(`${t} M renamed`)); r.disable = await edit(S.M, (w) => w.setBox(w.enableBox, false)); r.enable = await edit(S.M, (w) => w.setBox(w.enableBox, true)); r.path = await edit(S.M, (w) => w.path.fill(`${S.M.path}n`)); S.M.path = `${S.M.path}n`; r.contact = await edit(S.M, (w) => w.contactEmail.fill(`${t}newcontact@mail.test`));
                await hosted.goto(); await hosted.startOrdering(); await hosted.drag(S.C.path, S.M.path); await sleep(300); r.order = (await hosted.done()).status(); await hosted.goto(); await hosted.startOrdering(); await hosted.drag(S.M.path, S.C.path); await sleep(300); await hosted.done(); r.notificationsNow = notes();
                for (const k of ['C', 'M']) { await hosted.goto(); const d = await hosted.openRemove(S[k].path); r[`remove ${k}`] = (await hosted.confirmRemove(d)).status(); } return r;
            });
            await step('mail', async () => { await sleep(4_000); const all = await mailSince(since); return {mine: await mailSince(since, t), toAdmin: all.filter((m) => m.to.includes('admin@mail.test')), total: all.length}; });
            await step('tasks', async () => { await B.as('admin'); await B.go(app.url('/index.php/index/en/admin')); const b = page.locator('header').getByRole('button', {name: /Tasks/}).first(); await b.click(); await sleep(1_200); const s = await B.snap('tasks'); return {mine: (s.text.dialog || '').includes(t), head: flat(s.text.dialog, 400)}; });
            await step('control', () => visitor(async (V) => { const c = new Date(Date.now() - 500); await V.go(app.url('/index.php/index/en/login/lostPassword')); await V.page.locator('input[name="email"]').fill(`${t}mgr@mail.test`); await V.page.getByRole('button', {name: /Reset Password/i}).click(); await idle(V.page); await sleep(3_000); return mailSince(c, `${t}mgr`); }));
        } finally { await B.close(); }
    };

    for (const p of PARTS) { part = p; out = {at: new Date().toISOString()}; console.log(`[k2] ${app.name} ${p}`); await P[p](); save(); }
});
