// U04 claim check I1228: the shared half of i1228.js. `bench(app, …)` starts the check's own copy of the install (the kit's
// ownServer(): the fleet's database copied, [proxy] at orcid-stub.js, job_runner Off, its queue emptied) and returns the helpers
// that drive it. Seeds go in through the fleet's test API before the copy is made, so no other agent's queue run, and no other
// agent's contexts, touch what is read here. Not run on its own.
const fs = require('fs');
const path = require('path');
const {spawn, spawnSync} = require('child_process');
const {launch, signIn, screen, shot, record, idle, sql, outFile, ownServer} = require('../../../probe');
const {setKey} = require('../../../probe/own-server.js');
const {ensureCa} = require('../../sync/pkp-lib-13493/orcid-token-stub');

const REPO = path.resolve(__dirname, '../../../../..');
const T = 30_000;
const N1 = '0000-0002-1825-0097', N2 = '0000-0001-5109-3700';
const ID1 = `https://sandbox.orcid.org/${N1}`, ID2 = `https://sandbox.orcid.org/${N2}`;
const ORCID_SITE = /^https:\/\/([a-z]+\.)*orcid\.org\//;
const DENIAL = 'error=access_denied&error_description=User%20denied%20access';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 600) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/127\.0\.0\.1(:\d+)?/, '');
const hide = (u) => rel(u).replace(/token=[^&]+/g, 'token=…').replace(/invitationNonce=[^&]+/g, 'invitationNonce=…').replace(/key=[^&#]+/g, 'key=…');
const lines = (s) => String(s || '').split('\n').filter(Boolean);
const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;

/** The seeds, on the fleet, before the copy. */
function seeds(app) {
    const isOPS = app.name === 'ops';
    const q = (s) => sql(app, s);
    const user = (u, role, x = {}) => ({username: u, roles: [].concat(role), givenName: 'Una', familyName: 'Person', ...x});
    const mk = (t, spec = {}) => app.api.createContext({tag: t, ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), ...spec,
        context: {name: `U04 I1228 ${t}`, contactName: 'Paula Contact', contactEmail: `contact-${t}@mail.test`, ...(spec.context || {})}});
    /** What ORCID's sign-in leaves on a contributor, written as rows: no key gives a contributors[] entry an iD. */
    const setOrcid = (aid, state, {id = ID1, scope = '/activities/update'} = {}) => {
        if (state === 'none') return;
        const live = state === 'live';
        const rows = {orcid: id, orcidIsVerified: live ? '1' : '0', ...(live ? {orcidAccessToken: `i1228-token-${aid}`, orcidAccessScope: scope, orcidRefreshToken: `i1228-refresh-${aid}`, orcidAccessExpiresOn: '2046-12-24 10:00:00'} : {})};
        q(`delete from author_settings where author_id=${aid} and setting_name like 'orcid%'`);
        q(`insert into author_settings (author_id, locale, setting_name, setting_value) values ${Object.entries(rows).map(([k, v]) => `(${aid}, '', ${lit(k)}, ${lit(v)})`).join(', ')}`);
    };
    /** people: [given, family, state, {id, scope}]; each address is <ctx><key><given>@mail.test. */
    const mkSub = async (ctx, key, submitter, spec = {}, people = []) => {
        const mail = (g) => `${ctx}${key}${g}@mail.test`.toLowerCase();
        const s = await app.api.createSubmission({tag: `${ctx}${key}`, context: ctx, submitter, title: `I1228 ${key} ${ctx}`, ...spec,
            ...(people.length ? {contributors: people.map(([givenName, familyName]) => ({givenName, familyName, email: mail(givenName)}))} : {})});
        s.first = lines(q(`select author_id from authors where publication_id=${s.publicationId} order by author_id`))[0];
        s.ids = {}; s.mail = {};
        for (const [g, , state = 'none', o = {}] of people) {
            s.mail[g] = mail(g);
            s.ids[g] = lines(q(`select author_id from authors where publication_id=${s.publicationId} and email=${lit(mail(g))}`))[0];
            setOrcid(s.ids[g], state, o);
        }
        // the submitter's own entry has no country, which the form wants
        q(`insert into author_settings (author_id, locale, setting_name, setting_value) select ${s.first}, '', 'country', 'CA' where not exists (select 1 from author_settings where author_id=${s.first} and setting_name='country')`);
        return s;
    };
    return {user, mk, mkSub, setOrcid, q};
}

async function bench(fleet, {run}) {
    const STUB_DIR = path.resolve(REPO, process.env.STUB_DIR || '.reports/U04/orcid-stub');
    ensureCa(STUB_DIR);
    process.env.PHP_INI_SCAN_DIR = `:${STUB_DIR}/php`; // the own server and this process's queue runs trust the stand-in
    const port = fleet.basePort + 85;
    const jsonFile = outFile(`orcid-requests-${process.env.PART ? process.env.PART.replace(/,/g, '_') : 'all'}.jsonl`);
    fs.writeFileSync(jsonFile, '');
    const stub = spawn(process.execPath, [path.join(__dirname, 'orcid-stub.js'), '--dir', STUB_DIR, '--port', String(port), '--json', jsonFile], {stdio: ['ignore', 'pipe', 'pipe']});
    process.on('exit', () => stub.kill());
    await new Promise((ok, no) => {
        stub.stdout.on('data', (d) => /listening/.test(String(d)) && ok());
        stub.stderr.on('data', (d) => no(new Error(flat(String(d), 300))));
        setTimeout(() => no(new Error('the stand-in did not start')), 15_000).unref();
    });
    const proxy = (p) => [['proxy', 'http_proxy', `"http://127.0.0.1:${p}"`], ['proxy', 'https_proxy', `"http://127.0.0.1:${p}"`]];
    const own = await ownServer(fleet, {config: [...proxy(port), ['queues', 'job_runner', 'Off']]});
    const app = own.app;
    const q = (s) => sql(app, s);
    q('delete from jobs'); q('delete from failed_jobs'); // the copy's: other agents' waiting work
    const setConfig = async (keys) => {
        let text = fs.readFileSync(app.configFile, 'utf8');
        for (const [s, k, v] of keys) text = setKey(text, s, k, v);
        fs.writeFileSync(app.configFile, text); await sleep(1200);
    };
    const reach = (on) => setConfig(proxy(on ? port : 9)); // ORCID answered by the stand-in, or out of reach
    const runner = (on) => setConfig([['queues', 'job_runner', on ? 'On' : 'Off']]);
    const answer = async (o = {}) => { await fetch(`http://127.0.0.1:${port}/__stub/answer?${new URLSearchParams({token: 'ok', record: 'full', work: 'ok', review: 'ok', scope: 'public', orcid: N1, ...o})}`); };
    const got = (n = 0) => lines(fs.readFileSync(jsonFile, 'utf8')).map((l) => JSON.parse(l)).slice(n);
    const gotShort = (n) => got(n).map((x) => `${x.method} ${x.host}${x.path} ${x.status}${x.title ? ` "${x.title}"` : ''}${x.body !== undefined ? ` body(${x.chars}): ${x.body}` : ''}`);

    // ---------------------------------------------------------------- facts
    const state = {part: 'init', cur: 'init', crashes: [], dialogs: []};
    const T0 = Date.now();
    const fact = (k, v) => { const x = v === undefined ? null : v; record(`facts-${state.part}`, {[k]: x}, {merge: true}); console.log(`[${run} ${app.name} ${state.part} +${Math.round((Date.now() - T0) / 1000)}s] ${k}:`, JSON.stringify(x).slice(0, 1500)); return v; };
    const step = async (k, fn) => { state.cur = k; let v; try { v = await fn(); } catch (e) { v = {error: flat(e.stack || e.message, 700)}; for (const l of open) await shot(l.page, `${state.part}-ERROR-${k}`).catch(() => {}); } return fact(k, v); };
    const open = [];
    /** ORCID's site stood in for in the browser: its two answers send the browser where ORCID does. */
    const consent = (route) => {
        const u = new URL(route.request().url());
        if (u.pathname.endsWith('/userStatus.json')) { const cb = u.searchParams.get('callback') || ''; return route.fulfill({status: 200, contentType: 'application/javascript', body: /^[\w$.]+$/.test(cb) ? `${cb}({"loggedIn":false});` : ''}); }
        const back = u.searchParams.get('redirect_uri'); const to = back ? app.url(new URL(back).pathname + new URL(back).search) : ''; const join = to.includes('?') ? '&' : '?'; const e = (x) => x.replace(/&/g, '&amp;');
        return route.fulfill({status: 200, contentType: 'text/html', body: `<!doctype html><title>ORCID stand-in</title><p>stand-in</p>${to ? `<a id="authorize" href="${e(to + join)}code=i1228code">Authorize access</a> <a id="deny" href="${e(to + join + DENIAL)}">Deny access</a>` : ''}`});
    };
    async function B() {
        const l = await launch(app); open.push(l); l.page.setDefaultTimeout(T);
        const hook = (p) => {
            p.on('pageerror', (e) => state.crashes.push(`[${state.part}.${state.cur}] script ${flat(e.message || e, 200)}`));
            p.on('dialog', (d) => { state.dialogs.push(`[${state.part}.${state.cur}] ${d.type()}: ${flat(d.message(), 200)}`); d.accept().catch(() => {}); });
        };
        hook(l.page); l.page.context().on('page', hook);
        l.page.context().on('response', (r) => { if (r.status() >= 500 && !/plugin-gallery-grid/.test(r.url())) state.crashes.push(`[${state.part}.${state.cur}] server ${r.status()} ${r.request().method()} ${hide(r.url()).slice(0, 220)}`); });
        await l.page.context().route(ORCID_SITE, consent);
        return l.page;
    }
    const closeAll = async () => { for (const l of open.splice(0)) await l.close().catch(() => {}); };
    async function snap(page, name) {
        let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), notices: []}; }
        record(`${state.part}-${name}`, s); await shot(page, `${state.part}-${name}`).catch(() => {});
        return s;
    }
    const part = async (name, fn) => {
        state.part = name; state.cur = 'start';
        try { await answer(); await fn(); } catch (e) { fact('error', flat(e.stack || e.message, 900)); } finally {
            await closeAll(); fact('crashes', state.crashes.filter((x) => x.startsWith(`[${name}.`))); fact('dialogs', state.dialogs.filter((x) => x.startsWith(`[${name}.`)));
            await reach(true); await runner(false);
        }
    };
    const enter = async (page, u, ctx) => { await signIn(page, u, ctx ? {contextPath: ctx} : {}); await page.waitForLoadState('networkidle', {timeout: 15_000}).catch(() => {}); };

    // ---------------------------------------------------------------- the queue, the mail, the rows
    const mark = () => ({jobs: Number(q('select coalesce(max(id),0) from jobs')) || 0, failed: Number(q('select coalesce(max(id),0) from failed_jobs')) || 0, orcid: got().length, at: new Date(Date.now() - 1500)});
    const NAME = `regexp_replace(substring(payload from '"displayName":"([^"]+)"'), '^.*\\\\', '')`;
    const queued = (m) => lines(q(`select ${NAME} from jobs where id > ${m.jobs} order by id`));
    const failed = (m) => lines(q(`select id || ' ' || ${NAME} || ' | ' || left(regexp_replace(coalesce(substring(exception from '"message":"(([^"\\\\]|\\\\.)*)"'), exception), '\\s+', ' ', 'g'), 240) from failed_jobs where id > ${m.failed} order by id`));
    /** A worker, as an install runs it: `jobs.php work` until nothing is left, a job put back for another try included. */
    async function work(m) {
        const out = [];
        for (let i = 0; i < 8; i++) {
            const r = spawnSync('php', ['lib/pkp/tools/jobs.php', 'work', '--stop-when-empty=1'], {cwd: app.root, env: {...process.env, PKP_CONFIG_FILE: app.configFile}, encoding: 'utf8', timeout: 300_000, maxBuffer: 1 << 26});
            out.push(flat(`${r.stdout || ''}${r.stderr || ''}`, 200));
            if (!Number(q('select count(*) from jobs'))) break;
            await sleep(6000);
        }
        await sleep(1200);
        return {left: queued(m), failed: failed(m), orcid: gotShort(m.orcid), passes: out.length};
    }
    async function mails(to, m, {body = false} = {}) {
        const r = await app.mail._search({to, since: m.at}).catch(() => ({})); const out = [];
        for (const x of (r.messages || []).slice().reverse()) {
            if (!(x.To || []).some((y) => y.Address.toLowerCase() === to.toLowerCase())) continue;
            const full = await app.mail.fullMessage(x.ID);
            const link = ([...String(full.HTML || '').matchAll(/href=(["'])([^"']*)\1/g)].map((h) => h[2].replace(/&amp;/g, '&')).find((h) => /oauth\/authorize/.test(h))) || null;
            out.push({subject: x.Subject, to: x.To.map((y) => `${y.Name} <${y.Address}>`).join(), greeting: flat((full.Text || '').match(/Dear [^\n]*/), 80), link, ...(body ? {text: flat(full.Text, 900)} : {})});
        }
        return out;
    }
    const brief = (l) => l.map((x) => `${x.subject} | ${x.to} | ${x.greeting} | ${x.link ? 'link' : 'no link'}`);
    const orcidRows = (table, id, who) => lines(q(`select setting_name || '=' || case when setting_name ~ '(Token)$' then '(set)' else left(coalesce(setting_value,'<null>'),60) end from ${table} where ${id}=${who} and setting_name like 'orcid%' order by 1`));
    const authorOrcid = (a) => orcidRows('author_settings', 'author_id', a);
    const userOrcid = (u) => orcidRows('user_settings', 'user_id', `(select user_id from users where username=${lit(u)})`);
    const authorNow = (a) => q(`select coalesce((select string_agg(setting_name || '=' || setting_value, ', ' order by setting_name) from author_settings where author_id=${a} and locale='en' and setting_name in ('givenName','familyName')) || ' ' || (select coalesce(email,'') from authors where author_id=${a}), '(no such contributor)')`);

    // ---------------------------------------------------------------- the workflow's Contributors list and its form
    const wf = (ctx, sub, key, dash = 'editorial') => app.url(`/index.php/${ctx}/en/dashboard/${dash}?workflowSubmissionId=${sub.submissionId}${key ? `&workflowMenuKey=${key}` : ''}`);
    const list = (page) => page.locator('.listPanel--contributor').first();
    const rows = (page) => page.locator('.listPanel--contributor li.listPanel__item');
    const listFacts = async (page) => ({
        header: (await list(page).locator('.listPanel__header').first().getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x, 40)),
        rows: await rows(page).evaluateAll((n) => n.map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 120), buttons: [...e.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => (b.getAttribute('aria-label') || b.innerText).replace(/\s+/g, ' ').trim())}))),
    });
    async function openList(page, ctx, sub, {dash = 'editorial'} = {}) {
        await page.goto('about:blank');
        const r = await page.goto(wf(ctx, sub, `publication_${sub.publicationId}_contributors`, dash)); await idle(page);
        const there = await rows(page).first().waitFor({timeout: 20_000}).then(() => true, () => false);
        await idle(page); await sleep(300);
        return {status: r && r.status(), list: there, ...(there ? await listFacts(page) : {text: flat(await page.locator('body').innerText().catch(() => ''), 300)})};
    }
    const form = (page) => page.locator('[role="dialog"]:visible').filter({has: page.locator('[id^="contributor-givenName"]')}).last();
    const fieldOf = (dlg) => dlg.locator('.pkpFormField').filter({has: dlg.page().locator('.pkpFormFieldLabel', {hasText: /^\s*ORCID iD\s*$/})}).first();
    async function ready(page) { const d = form(page); await d.locator('[id^="contributor-givenName"]').first().waitFor({timeout: T}); await idle(page); await sleep(500); return d; }
    async function openEdit(page, who) { await rows(page).filter({hasText: who}).first().getByRole('button', {name: 'Edit', exact: true}).click(); return ready(page); }
    async function read(dlg) {
        const f = fieldOf(dlg);
        if (!(await f.count())) return {present: false};
        return f.evaluate((el) => { const t = (e) => e.innerText.replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length > 0;
            return {present: true, links: [...el.querySelectorAll('a')].filter(vis).map(t), buttons: [...el.querySelectorAll('button')].filter(vis).map((b) => `${t(b)}${b.disabled ? ' [disabled]' : ''}`).filter(Boolean), note: [...el.querySelectorAll('.pkpFormField__description')].filter(vis).map(t).join(' | ') || null}; });
    }
    const windows = (page) => page.locator('[role="dialog"]:visible').evaluateAll((n) => n.filter((e) => !e.querySelector('[id^="contributor-givenName"]') && !e.querySelector('nav')).map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 400), buttons: [...e.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => b.innerText.replace(/\s+/g, ' ').trim() || b.getAttribute('aria-label'))})));
    /** One control of the ORCID iD field pressed and its question answered. */
    async function press(page, dlg, control, reply, name) {
        const m = mark(); const sent = [];
        const on = (r) => { if (r.request().method() !== 'GET' && /\/api\/v1\//.test(r.url())) sent.push(r.text().catch(() => '').then((b) => `${r.status()} ${rel(r.url()).replace(/^.*\/api\/v1/, '')} ${r.status() >= 400 ? flat(b, 260) : ''}`.trim())); };
        const btn = fieldOf(dlg).getByRole('button', {name: control, exact: true});
        if (!(await btn.count())) return {absent: control, field: await read(dlg), m};
        await btn.click();
        const w = page.locator('[role="dialog"]:visible').filter({hasText: control === 'Delete' ? /remove this ORCID/ : /verify their ORCID/}).last();
        await w.waitFor({timeout: T}); await sleep(300);
        const out = {pressed: control, question: flat(await w.innerText(), 300)};
        page.on('response', on);
        await w.getByRole('button', {name: reply, exact: true}).click();
        await w.waitFor({state: 'hidden', timeout: T}).catch(() => { out.questionStayed = true; });
        await idle(page).catch(() => {}); await sleep(600); page.off('response', on);
        out.sent = await Promise.all(sent); out.windows = await windows(page); out.field = await read(dlg);
        if (name) out.notices = (await snap(page, name)).notices;
        out.m = m; return out;
    }
    const okAll = async (page) => { const said = []; for (let i = 0; i < 6; i++) { const w = page.locator('[role="dialog"]:visible').filter({has: page.getByRole('button', {name: 'OK', exact: true})}).last(); if (!(await w.count())) break; said.push(flat(await w.innerText().catch(() => ''), 260)); await w.getByRole('button', {name: 'OK', exact: true}).last().click().catch(() => {}); await sleep(500); } return said; };
    const fill = async (dlg, o) => { if (o.given !== undefined) await dlg.locator('input[name="givenName-en"]').fill(o.given); if (o.family !== undefined) await dlg.locator('input[name="familyName-en"]').fill(o.family); if (o.email !== undefined) await dlg.locator('input[name="email"]').fill(o.email); };
    async function saveForm(page, dlg, name) {
        const sent = []; const on = (r) => { if (r.request().method() !== 'GET' && /\/contributors/.test(r.url())) sent.push(r.text().catch(() => '').then((b) => `${r.status()} ${r.request().headers()['x-http-method-override'] || r.request().method()} ${rel(r.url()).replace(/^.*\/api\/v1/, '')} ${r.status() >= 400 ? flat(b, 260) : ''}`.trim())); };
        page.on('response', on); await dlg.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(900); await idle(page).catch(() => {}); await sleep(600); page.off('response', on);
        const s = await snap(page, name); const stays = (await form(page).count()) > 0;
        return {sent: await Promise.all(sent), formStays: stays, notices: s.notices, windows: await windows(page), ...(stays ? {errors: (await dlg.locator('.pkpFieldError:visible').allInnerTexts()).map((x) => flat(x, 140)), foot: (await dlg.locator('.pkpFormPage__status:visible, .pkpFormErrors:visible').allInnerTexts()).map((x) => flat(x, 200)).filter(Boolean), saveEnabled: await dlg.getByRole('button', {name: 'Save', exact: true}).isEnabled()} : {})};
    }
    async function closeForm(page, dlg) { await dlg.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(700); await idle(page).catch(() => {}); return {formStays: (await form(page).count()) > 0, windows: await windows(page)}; }
    /** The list row's own "Delete" and its question answered. */
    async function removeContributor(page, who) {
        await rows(page).filter({hasText: who}).first().getByRole('button', {name: 'Delete', exact: true}).click();
        const w = page.locator('[role="dialog"]:visible').filter({hasText: /Delete Contributor/}).last(); await w.waitFor({timeout: T}); const said = flat(await w.innerText(), 200);
        await w.getByRole('button', {name: 'Delete Contributor', exact: true}).last().click(); await sleep(1000); await idle(page);
        return {said, left: (await listFacts(page)).rows.map((x) => x.text)};
    }

    // ---------------------------------------------------------------- the settings tab
    async function openTab(page, ctx) {
        await page.goto('about:blank'); await page.goto(app.url(`/index.php/${ctx}/en/management/settings/access`)); await idle(page);
        await page.locator('#orcidSettings-button').first().click(); const p = page.locator('#orcidSettings'); await p.locator('[name="orcidEnabled"]').waitFor({timeout: T}); await idle(page); await sleep(300); return p;
    }
    const tabRead = (p) => p.evaluate((el) => { const vis = (e) => e.getClientRects().length > 0; const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        return {fields: [...el.querySelectorAll('.pkpFormField')].filter(vis).map((f) => ({label: t(f.querySelector('.pkpFormFieldLabel, legend')), values: [...f.querySelectorAll('input, select')].filter(vis).filter((c) => c.type !== 'radio' || c.checked).map((c) => (c.type === 'checkbox' ? c.checked : c.type === 'password' ? `(${c.value.length} characters)` : c.tagName === 'SELECT' ? t(c.selectedOptions[0]) : c.value))})), text: t(el).slice(0, 700)}; });
    async function setOrcidOn(page, ctx, on, name) {
        const p = await openTab(page, ctx); const box = p.locator('[name="orcidEnabled"]'); if (on) await box.check(); else await box.uncheck(); await sleep(400);
        const before = await tabRead(p); await snap(page, `${name}-ticked`);
        const w = page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await p.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await idle(page); await snap(page, name);
        const again = await tabRead(await openTab(page, ctx));
        return {status: r.status(), afterPress: before, afterReload: again};
    }

    // ---------------------------------------------------------------- decisions and publishing
    async function decide(page, ctx, sub, label, name) {
        await page.goto('about:blank'); await page.goto(wf(ctx, sub)); await idle(page); await sleep(800);
        const btn = page.getByRole('button', {name: label, exact: true}).first(); await snap(page, `${name}-workflow`);
        const buttons = (await page.locator('[data-cy="workflow-action-items"] button, [data-cy="workflow-primary-items"] button, [data-cy="workflow-secondary-items"] button').allInnerTexts().catch(() => [])).map((x) => flat(x, 50)).filter(Boolean);
        if (!(await btn.waitFor({timeout: 15_000}).then(() => true, () => false))) return {absent: label, buttons};
        await btn.click(); const out = {label, buttons, steps: []};
        for (let i = 0; i < 8; i++) {
            await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'detached', timeout: T}).catch(() => {}); await idle(page); await sleep(700);
            const rec = page.getByRole('button', {name: /^Record (Editorial )?Decision$/}).first();
            if (await rec.isVisible().catch(() => false)) {
                const st = await snap(page, `${name}-step`); out.orcidOnPage = /orcid/i.test((st.text && st.text.main) || '');
                const w = page.waitForResponse((r) => /\/decisions/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000}).catch(() => null);
                await rec.click(); const r = await w; out.status = r && r.status(); await sleep(1500); await idle(page).catch(() => {});
                const s = await snap(page, `${name}-recorded`); out.after = flat((s.text && (s.text.dialog || s.text.main)) || '', 260); out.notices = s.notices;
                out.stage = q(`select stage_id from submissions where submission_id=${sub.submissionId}`); return out;
            }
            out.steps.push(flat(await page.locator('h1, h2').first().innerText().catch(() => null), 80));
            await page.getByRole('button', {name: 'Continue', exact: true}).first().click();
        }
        return {...out, error: 'no Record Decision'};
    }
    const pubStatus = (sub) => lines(q(`select publication_id || ':' || status from publications where submission_id=${sub.submissionId} order by 1`)).join(' ');
    /** Published on screen: OJS through "Review Publishing Details" and "Vol. 1 No. 1", OMP "Publish", OPS "Post". */
    async function publish(page, ctx, sub, name) {
        await page.goto('about:blank'); await page.goto(wf(ctx, sub, `publication_${sub.publicationId}_titleAbstract`)); await idle(page); await sleep(600);
        let dlg, button = 'Publish';
        if (app.name === 'ojs') {
            const {PublicationScreen} = require(path.join(fleet.suiteDir, 'pages', 'PublicationMetadataPages.js'));
            const ps = new PublicationScreen(page, ctx); const panel = await ps.openPublishPanel(); await ps.fillVersionDetails(panel);
            if ((await ps.issueAssignmentGroup(panel).count()) > 0) { await ps.awaitAssignmentPreselected(panel).catch(() => {}); await panel.getByRole('radio', {name: 'Assign To Current/Back Issue'}).check(); await ps.selectIssueOption(panel, /Vol\. 1 No\. 1/); }
            await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
            dlg = page.getByRole('dialog').filter({hasText: /Are you sure you want to publish this\?|will be published/}).last();
        } else if (app.name === 'omp') {
            await page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: 'Publish', exact: true}).click();
            dlg = page.getByRole('dialog', {name: /Schedule For Publication/}).last();
        } else {
            await page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: 'Post', exact: true}).first().click();
            dlg = page.getByRole('dialog').filter({hasText: 'Are you sure you want to post this?'}).last(); button = 'Post';
        }
        await dlg.waitFor({timeout: T}); await idle(page); await sleep(700); const w = await snap(page, `${name}-window`);
        await dlg.getByRole('button', {name: button, exact: true}).last().click(); await sleep(2500); await idle(page).catch(() => {});
        const a = await snap(page, `${name}-after`);
        return {status: pubStatus(sub), notices: [...(w.notices || []), ...(a.notices || [])], window: flat(w.text && w.text.dialog, 300)};
    }
    async function unpublish(page, ctx, sub) {
        const l = app.name === 'ops' ? 'Unpost' : 'Unpublish';
        await page.goto('about:blank'); await page.goto(wf(ctx, sub, `publication_${sub.publicationId}_titleAbstract`)); await idle(page); await sleep(600);
        await page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: l, exact: true}).click(); await sleep(700);
        await page.getByRole('dialog').getByRole('button', {name: l, exact: true}).last().click(); await sleep(2000); await idle(page); return pubStatus(sub);
    }
    /** Administration › "View Failed Jobs", as the Site Administrator. */
    async function failedScreen(name) {
        const a = await B(); await enter(a, 'admin'); await a.goto(app.url('/index.php/index/en/admin')); await idle(a);
        await a.getByRole('link', {name: 'View Failed Jobs', exact: true}).first().click(); await idle(a); await sleep(1200); await snap(a, name);
        return {heading: flat(await a.locator('h1').first().innerText(), 60), rows: (await a.locator('table tbody tr').allInnerTexts()).map((r) => flat(r, 160))};
    }
    /** The emailed link followed to ORCID and answered there, signed out. */
    async function follow(page, link, reply, name) {
        await page.goto(link); const answered = page.waitForResponse((r) => /\/orcid\/(verify|updateScope)/.test(r.url()), {timeout: T});
        await page.locator(`#${reply}`).click({noWaitAfter: true}); const r = await answered; await page.waitForLoadState('load').catch(() => {}); await idle(page); const s = await snap(page, name);
        return {status: r.status(), at: hide(r.url()), title: s.title, text: flat(s.text && s.text.main, 420)};
    }
    const close = async () => { await closeAll(); stub.kill(); own.close(); };
    return {app, own, q, reach, runner, answer, got, gotShort, state, fact, step, part, B, snap, enter, mark, queued, failed, work, mails, brief, authorOrcid, userOrcid, authorNow, wf, list, rows, listFacts, openList, form, fieldOf, openEdit, read, windows, press, okAll, fill, saveForm, closeForm, removeContributor, openTab, tabRead, setOrcidOn, decide, pubStatus, publish, unpublish, failedScreen, follow, setConfig, close};
}

module.exports = {REPO, T, N1, N2, ID1, ID2, ORCID_SITE, DENIAL, sleep, flat, rel, hide, lines, lit, seeds, bench};
