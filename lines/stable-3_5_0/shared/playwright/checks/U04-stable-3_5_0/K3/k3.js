// U04 on stable-3_5_0, claim check chunk K3 (build-out 2026-12-24): the contributor's "ORCID iD" field in the workflow,
// the submission wizard and the author's list, the request emails, the automatic author emails.
// Spec lines/stable-3_5_0/docs/specs/U04-orcid-integration.md: Actors "Request a contributor's verification" and "Remove
// a contributor's iD", the contributor field's states, Rules 4 (v2), 8, 8a, 8b, 13, 14, 14a, Side effects, register A5,
// A6, A20, A21, A24, A25, OPS1; notes v1, v2, v4, v10.
//
// PART= (one or more, comma separated; default: every one but runner). Run each twice, PROBE_RUN=s1 then s2:
//   field    v1: the form's fields in order, every "Contributor's role" choice; the three states; both questions
//            answered "No" and "Yes"; adding a contributor with the request pressed, abandoned and saved; the refused save.
//   roles    one account per permission level: the list, "Request verification", "Delete"; the wizard; the author's list.
//   refused  v10: each refusal of A5 (signed out, session gone, ORCID off, contributor gone, right to edit lost).
//   off      v2: ORCID off, both contributors saved, ORCID on.
//   accept   Rule 13, v4 (4), OPS1: Accept and Skip Review under both APIs, toggle on and off; {OMP} the internal round.
//   publish  A6 {OJS OMP}: publishing with the email toggle on (a preprint's posting is in accept).
//   emails   Rule 14, 14a, A21: each request email whole; a customized one; the re-authorization email, then corrected.
//   queue    A24, A25: a resend before and after the queue is worked; no email; an edit made while the email waits.
//   runner   EXCLUSIVE lock: job_runner On and [proxy] at orcid-stub.js (config put back in the same script): emails and
//            A20's cancellation without a worker, a second email's effect on the first link, and the upgrade step that
//            rewrites customized ORCID emails (I13283_RestoreDegradedOrcidFunctionality) run on a scratch journal.
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U04-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=field \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> <this file>          (runner: bin/app-lock.sh exclusive)
//   runner needs the probe server started with the stand-in's CA trusted (PHP_INI_SCAN_DIR=:<STUB_DIR>/php), STUB_DIR
//   default .reports/U04-stable-3_5_0/orcid-stub; ports 8680 ojs, 8681 omp, 8682 ops.
// Every part seeds its own scratch contexts (tag u04v5k3…). Facts k3-<part>-facts-<run>-<app>.json; screens
// <part>-<name>-<run>-<app>.json/.png, the field alone <part>-<name>-field-….png. The script records, the reader judges.
// States only ORCID's sign-in or an old install creates (an iD, a token, an empty email) are written by SQL on scratch rows.
const fs = require('fs');
const path = require('path');
const {spawn, spawnSync} = require('child_process');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, drainJobs, outFile} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../../../..');
const RUN = process.env.PROBE_RUN || 's0';
const PARTS = (process.env.PART || 'field,roles,refused,off,accept,publish,emails,queue').split(',');
const STUB_DIR = path.resolve(REPO, process.env.STUB_DIR || '.reports/U04-stable-3_5_0/orcid-stub');
const T = 30_000;
const T0 = Date.now();
const ID1 = 'https://sandbox.orcid.org/0000-0002-1825-0097';
const ID2 = 'https://sandbox.orcid.org/0000-0001-5109-3700';
const ORCID_SITE = /^https:\/\/([a-z]+\.)*orcid\.org\//;
const Q_REQUEST = /verify their ORCID/;
const Q_DELETE = /remove this ORCID/;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 600) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/127\.0\.0\.1(:\d+)?/, '');
const lines = (s) => String(s || '').split('\n').filter(Boolean);
const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const {ManageEmailsPage} = require('../../../pages/EmailsPages.js');
    const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js');
    const ctxT = app.contextTables;
    let part = 'init', cur = 'init';
    const q = (s) => sql(app, s);
    const fact = (k, v) => { record(`k3-${part}-facts`, {[k]: v === undefined ? null : v}, {merge: true}); console.log(`[k3 ${RUN} +${Math.round((Date.now() - T0) / 1000)}s] [${app.name} ${part} ${k}]`, JSON.stringify(v === undefined ? null : v).slice(0, 1600)); return v; };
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
        l.page.context().on('response', (r) => { if (r.status() >= 500 && !/plugin-gallery-grid/.test(r.url())) CR.push(`[${part}.${cur}] server ${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 200)}`); });
        await l.page.context().route(ORCID_SITE, (r) => r.fulfill({status: 200, contentType: 'text/html', body: '<!doctype html><title>ORCID stand-in</title><p>stand-in</p>'}));
        return l.page;
    }
    async function snap(page, name) {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), notices: []}; }
        record(`${part}-${name}`, s);
        await shot(page, `${part}-${name}`).catch(() => {});
        return s;
    }

    // The page a sign-in lands on loads to its end first: left early, its request counts as open for good and every idle() waits 5 s.
    const enter = async (page, ...a) => { await signIn(page, ...a); await page.waitForLoadState('networkidle', {timeout: 15_000}).catch(() => {}); };

    // ------------------------------------------------------------------------------------------------ data
    const user = (u, role, x = {}) => ({username: u, roles: [role], givenName: 'Una', familyName: 'Person', ...x});
    const mk = (t, spec = {}) => app.api.createContext({tag: t, ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), ...spec, context: {name: `U04 K3 ${t}`, contactName: 'Paula Contact', contactEmail: `contact-${t}@mail.test`, ...(spec.context || {})}});
    const mkSub = async (ctx, key, submitter, spec = {}) => {
        const s = await app.api.createSubmission({tag: `${ctx}${key}`, context: ctx, submitter, title: `K3 ${key} ${ctx}`, ...spec});
        q(`insert into author_settings (author_id, locale, setting_name, setting_value) select a.author_id, '', 'country', 'CA' from authors a where a.publication_id=${s.publicationId} and not exists (select 1 from author_settings x where x.author_id=a.author_id and x.setting_name='country')`);
        q(`update authors set user_group_id=(select ug.user_group_id from user_groups ug where ug.role_id=65536 and ug.context_id=(select context_id from submissions where submission_id=${s.submissionId}) order by 1 limit 1) where user_group_id is null and publication_id=${s.publicationId}`);
        s.first = lines(q(`select author_id from authors where publication_id=${s.publicationId} order by author_id`))[0];
        return s;
    };
    const setOrcid = (aid, state, {id = ID1, scope = '/activities/update'} = {}) => {
        q(`delete from author_settings where author_id=${aid} and setting_name like 'orcid%'`);
        if (state === 'none') return;
        const live = state === 'live' || state === 'expired';
        const rows = {orcid: id, orcidIsVerified: live ? '1' : '0', ...(live ? {orcidAccessToken: `k3-token-${aid}`, orcidAccessScope: scope, orcidRefreshToken: `k3-refresh-${aid}`, orcidAccessExpiresOn: state === 'live' ? '2046-12-24 10:00:00' : '2025-01-02 10:00:00'} : {})};
        q(`insert into author_settings (author_id, locale, setting_name, setting_value) values ${Object.entries(rows).map(([k, v]) => `(${aid}, '', ${lit(k)}, ${lit(v)})`).join(', ')}`);
    };
    // A further contributor of a seeded submission, copied from its first one.
    const addAuthor = (s, given, family, email, state = 'none', o = {}) => {
        const id = lines(q(`insert into authors (email, include_in_browse, publication_id, seq, user_group_id) select ${lit(email)}, include_in_browse, publication_id, (select max(seq) + 1 from authors where publication_id=${s.publicationId}), user_group_id from authors where author_id=${s.first} returning author_id`))[0].trim();
        q(`insert into author_settings (author_id, locale, setting_name, setting_value) values (${id}, 'en', 'givenName', ${lit(given)}), (${id}, 'en', 'familyName', ${lit(family)}), (${id}, '', 'country', 'CA')`);
        if (state !== 'none') setOrcid(id, state, o);
        return id;
    };
    const stored = (aid) => q(`select coalesce(string_agg(setting_name || '=' || left(coalesce(setting_value,'<null>'), 48), ', ' order by setting_name), '(none)') from author_settings where author_id=${aid} and setting_name like 'orcid%'`);
    const nameOf = (aid) => q(`select coalesce(string_agg(setting_name || '=' || coalesce(setting_value,''), ', ' order by setting_name), '(no such contributor)') from author_settings where author_id=${aid} and setting_name in ('givenName','familyName') and locale='en'`);
    const mark = () => ({jobs: Number(q('select coalesce(max(id),0) from jobs')) || 0, failed: Number(q('select coalesce(max(id),0) from failed_jobs')) || 0, at: new Date(Date.now() - 1500)});
    // The queued and failed jobs that name this scratch context (another agent's never do).
    const NAME = `regexp_replace(substring(payload from '"displayName":"([^"]+)"'), '^.*\\\\', '')`;
    const queued = (m, ctx) => lines(q(`select ${NAME} from jobs where id > ${m.jobs} and payload like ${lit(`%${ctx}%`)} order by id`));
    const failed = (m, ctx) => lines(q(`select ${NAME} || ' | ' || left(regexp_replace(exception, '\\s+', ' ', 'g'), 200) from failed_jobs where id > ${m.failed} and payload like ${lit(`%${ctx}%`)} order by id`));
    const drain = async (m, ctx) => { const d = await drainJobs(app, {passes: 4}); return {counts: d.counts, left: queued(m, ctx), failed: failed(m, ctx)}; };
    const oauth = (a) => { try { const u = new URL(a), r = new URL(u.searchParams.get('redirect_uri')); return {host: u.origin + u.pathname, scope: u.searchParams.get('scope'), returnsTo: `${rel(r.origin + r.pathname)}?${[...r.searchParams.keys()].join('&')}`, token: r.searchParams.get('token')}; } catch (e) { return a; } };
    async function mails(to, m, {body = false} = {}) {
        const r = await app.mail._search({to, since: m.at}); const out = [];
        for (const x of (r.messages || []).reverse()) {
            if (!(x.To || []).some((y) => y.Address.toLowerCase() === to.toLowerCase())) continue;
            const full = await app.mail.fullMessage(x.ID);
            const hrefs = [...String(full.HTML || '').matchAll(/<a[^>]*href=(["'])([^"']*)\1[^>]*>([\s\S]*?)<\/a>/g)].map((h) => ({text: flat(h[3].replace(/<[^>]+>/g, ''), 80), href: h[2].replace(/&amp;/g, '&')}));
            const auth = hrefs.find((h) => /oauth\/authorize/.test(h.href));
            out.push({subject: x.Subject, from: x.From && `${x.From.Name} <${x.From.Address}>`, ...(auth ? {auth: oauth(auth.href), authText: auth.text} : {}), ...(body ? {text: flat(full.Text, 1800), about: hrefs.filter((h) => /orcid\/about/.test(h.href)).map((h) => `${h.text} -> ${rel(h.href)}`)} : {}), link: auth && auth.href});
        }
        return out;
    }
    const brief = (l) => l.map((x) => ({subject: x.subject, token: x.auth && x.auth.token && x.auth.token.slice(0, 6)}));

    // ------------------------------------------------------------------------------------------------ screens
    const list = (page) => page.locator('.listPanel--contributor').first();
    const rows = (page) => page.locator('.listPanel--contributor li.listPanel__item');
    async function openList(page, ctx, sub, {dash = 'editorial'} = {}) {
        await page.goto('about:blank');
        const r = await page.goto(app.url(`/index.php/${ctx}/en/dashboard/${dash}?workflowSubmissionId=${sub.submissionId}`));
        await idle(page); await sleep(500);
        const nav = page.locator('[role="dialog"] nav');
        const entry = nav.getByRole('link', {name: 'Contributors', exact: true}).first();
        const group = nav.getByRole('link', {name: /^(Publication|Preprint)$/}).first();
        if (!(await entry.or(group).first().waitFor({timeout: 15_000}).then(() => true, () => false))) return {status: r && r.status(), url: rel(page.url()), list: false, windows: await windows(page)};
        if (!(await entry.isVisible())) await group.click();
        if (!(await entry.waitFor({timeout: 8000}).then(() => true, () => false))) return {status: r && r.status(), list: false, menu: (await nav.getByRole('link').allInnerTexts()).map((x) => flat(x, 40)).filter(Boolean)};
        await entry.click();
        const there = await rows(page).first().waitFor({timeout: 15_000}).then(() => true, () => false);
        await idle(page); await sleep(300);
        return {status: r && r.status(), list: there, ...(there ? await listFacts(page) : {windows: await windows(page)})};
    }
    const listFacts = async (page) => ({
        header: (await list(page).locator('.listPanel__header').first().getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x, 40)),
        rows: await rows(page).evaluateAll((n) => n.map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 120), buttons: [...e.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => (b.getAttribute('aria-label') || b.innerText).replace(/\s+/g, ' ').trim())}))),
    });
    const form = (page) => page.locator('[role="dialog"]:visible').filter({has: page.locator('[id^="contributor-givenName"]')}).last();
    const fieldOf = (dlg) => dlg.locator('.pkpFormField').filter({has: dlg.page().locator('.pkpFormFieldLabel', {hasText: /^\s*ORCID iD\s*$/})}).first();
    async function ready(page) { const d = form(page); await d.locator('[id^="contributor-givenName"]').first().waitFor({timeout: T}); await idle(page); await sleep(400); return d; }
    async function openEdit(page, who) { await rows(page).filter({hasText: who}).first().getByRole('button', {name: 'Edit', exact: true}).click(); return ready(page); }
    async function openAdd(page) { await list(page).getByRole('button', {name: 'Add Contributor', exact: true}).click(); return ready(page); }
    // The ORCID iD field as data: what stands in it, each control and whether it can be pressed.
    async function read(dlg) {
        const f = fieldOf(dlg);
        if (!(await f.count())) return {present: false};
        return {present: true, ...(await f.evaluate((el) => {
            const t = (e) => e.innerText.replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length > 0;
            return {
                note: [...el.querySelectorAll('.pkpFormField__description')].filter(vis).map(t).join(' | ') || null,
                links: [...el.querySelectorAll('a')].filter(vis).map((a) => `${t(a)} -> ${a.getAttribute('href')} [${a.target}]`),
                icons: [...el.querySelectorAll('.pkpIcon--inline svg, svg')].filter(vis).map((s) => `${s.getAttribute('viewBox')} paths ${s.querySelectorAll('path,circle').length} fills ${[...new Set([...s.querySelectorAll('[fill]')].map((p) => p.getAttribute('fill')))].join('/')}`),
                buttons: [...el.querySelectorAll('button')].filter(vis).map((b) => `${t(b) || b.getAttribute('aria-label') || '(no name)'}${b.disabled ? ' [disabled]' : ''}`),
            };
        }))};
    }
    async function fieldShot(dlg, name) { const f = fieldOf(dlg); if (await f.count()) await f.screenshot({path: outFile(`${part}-${name}-field.png`)}).catch(() => {}); }
    // Every small window open over the form: its heading, text, buttons.
    const windows = (page) => page.locator('[role="dialog"]:visible').evaluateAll((n) => n.filter((e) => !e.querySelector('[id^="contributor-givenName"]') && !e.querySelector('nav')).map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 400), buttons: [...e.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => b.innerText.replace(/\s+/g, ' ').trim() || b.getAttribute('aria-label'))})));
    /** One control of the field pressed, its question read and answered. */
    async function press(page, dlg, control, answer, name) {
        const m = mark(); const sent = [];
        // the body is read the moment the answer lands: later, a second reading can differ from what the page got
        const on = (r) => { if (r.request().method() !== 'GET' && /\/api\/v1\//.test(r.url())) sent.push(r.text().catch(() => '').then((b) => `${r.status()} ${rel(r.url()).replace(/^.*\/api\/v1/, '')} ${r.status() >= 400 ? flat(b, 200) : ''}`.trim())); };
        const btn = fieldOf(dlg).getByRole('button', {name: control, exact: true});
        if (!(await btn.count())) return {absent: control, field: await read(dlg)};
        await btn.click();
        const w = page.locator('[role="dialog"]:visible').filter({hasText: control === 'Delete' ? Q_DELETE : Q_REQUEST}).last();
        await w.waitFor({timeout: T}); await sleep(300);
        const out = {pressed: control, question: flat(await w.innerText(), 400), buttons: (await w.getByRole('button').allInnerTexts()).map((x) => flat(x, 30))};
        if (name) await snap(page, `${name}-question`);
        page.on('response', on);
        await w.getByRole('button', {name: answer, exact: true}).click();
        await w.waitFor({state: 'hidden', timeout: T}).catch(() => { out.questionStayed = true; });
        await idle(page).catch(() => {}); await sleep(500);
        page.off('response', on);
        out.answer = answer;
        out.sent = await Promise.all(sent);
        out.windows = await windows(page);
        out.field = await read(dlg);
        if (name) { const s = await snap(page, `${name}-answered`); out.notices = s.notices; await fieldShot(dlg, name); }
        out.m = m;
        return out;
    }
    const okAll = async (page) => { const said = []; for (let i = 0; i < 6; i++) { const w = page.locator('[role="dialog"]:visible').filter({has: page.getByRole('button', {name: 'OK', exact: true})}).last(); if (!(await w.count())) break; said.push(flat(await w.innerText().catch(() => ''), 260)); await w.getByRole('button', {name: 'OK', exact: true}).last().click().catch(() => {}); await sleep(500); } return said; };
    async function fill(dlg, o) {
        if (o.given !== undefined) await dlg.locator('input[name="givenName-en"]').fill(o.given);
        if (o.family !== undefined) await dlg.locator('input[name="familyName-en"]').fill(o.family);
        if (o.email !== undefined) await dlg.locator('input[name="email"]').fill(o.email);
        if (o.country !== undefined) await dlg.locator('select[name="country"]').selectOption({label: o.country});
    }
    /** "Save" of the contributor's form alone. */
    async function saveForm(page, dlg, name) {
        const sent = []; const on = (r) => { if (r.request().method() !== 'GET' && /\/contributors/.test(r.url())) sent.push(r); };
        page.on('response', on);
        await dlg.getByRole('button', {name: 'Save', exact: true}).click();
        await sleep(700); await idle(page).catch(() => {}); await sleep(500); page.off('response', on);
        const s = name ? await snap(page, name) : null;
        const stays = await form(page).count();
        const out = {sent: [], formStays: !!stays, notices: s && s.notices, windows: await windows(page)};
        for (const r of sent) out.sent.push(`${r.status()} ${rel(r.url()).replace(/^.*\/api\/v1/, '')} ${r.status() >= 400 ? flat(await r.text().catch(() => ''), 260) : ''}`.trim());
        if (stays) { out.errors = (await dlg.locator('.pkpFieldError').allInnerTexts()).map((x) => flat(x, 120)); out.foot = (await dlg.locator('.pkpFormPage__status, .pkpFormErrors').allInnerTexts()).map((x) => flat(x, 200)).filter(Boolean); out.field = await read(dlg); }
        return out;
    }
    async function closeForm(page, dlg, name) {
        await dlg.getByRole('button', {name: 'Close', exact: true}).first().click();
        await sleep(700); await idle(page).catch(() => {});
        if (name) await snap(page, name);
        return {formStays: (await form(page).count()) > 0, windows: await windows(page)};
    }
    /** The journal's ORCID tab, changed and saved. */
    async function orcidTab(page, ctx, fn) {
        await page.goto(app.url(`/index.php/${ctx}/en/management/settings/access`)); await idle(page);
        await page.locator('#orcidSettings-button').first().click();
        const p = page.locator('#orcidSettings'); await p.locator('[name="orcidEnabled"]').waitFor({timeout: T}); await idle(page);
        await fn(p); await sleep(300);
        const w = page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
        await p.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await idle(page);
        return {status: r.status(), stored: lines(q(`select setting_name || '=' || coalesce(setting_value,'') from ${ctxT.settings} where setting_name in ('orcidEnabled','orcidApiType') and ${ctxT.id}=(select ${ctxT.id} from ${ctxT.table} where path=${lit(ctx)}) order by 1`))};
    }
    /** A decision's button in the workflow, its steps, "Record Decision". */
    async function decide(page, ctx, sub, label, name) {
        await page.goto('about:blank'); await page.goto(app.url(`/index.php/${ctx}/en/dashboard/editorial?workflowSubmissionId=${sub.submissionId}`)); await idle(page); await sleep(800);
        const btn = page.getByRole('button', {name: label, exact: true}).first();
        const s0 = await snap(page, `${name}-workflow`);
        if (!(await btn.waitFor({timeout: 15_000}).then(() => true, () => false))) return {absent: label, text: flat(s0.text && s0.text.dialog, 500)};
        const buttons = (await page.locator('[data-cy="workflow-primary-items"], [data-cy="workflow-secondary-items"]').getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x, 50)).filter(Boolean);
        await btn.click(); const out = {label, buttons, steps: []};
        for (let i = 0; i < 8; i++) {
            await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'detached', timeout: T}).catch(() => {});
            await idle(page); await sleep(700);
            const rec = page.getByRole('button', {name: /^Record (Editorial )?Decision$/}).first();
            if (await rec.isVisible().catch(() => false)) {
                const st = await snap(page, `${name}-step`); out.orcidOnPage = /orcid/i.test((st.text && st.text.main) || '');
                const w = page.waitForResponse((r) => /\/decisions/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000}).catch(() => null);
                await rec.click(); const r = await w; out.status = r && r.status(); await sleep(1500); await idle(page).catch(() => {});
                const s = await snap(page, `${name}-recorded`); out.after = flat((s.text && (s.text.dialog || s.text.main)) || '', 240); out.notices = s.notices;
                return out;
            }
            out.steps.push(flat(await page.locator('h1, h2').first().innerText().catch(() => null), 80));
            await page.getByRole('button', {name: 'Continue', exact: true}).first().click();
        }
        return {...out, error: 'no Record Decision'};
    }
    /** The publish button, {OJS} the issue it asks for, the last window's own button. */
    async function publish(page, ctx, sub, name) {
        const BTN = /^(Publish|Post|Schedule For Publication)$/;
        await openList(page, ctx, sub);
        await page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: BTN}).first().click();
        const sel = page.locator('select[name="issueId"]:visible'), modal = page.locator('.pkpWorkflow__publishModal').last();
        await sel.or(modal).first().waitFor({timeout: T});
        if (await sel.count()) { await sleep(400); await sel.selectOption(await sel.locator('option').evaluateAll((o) => (o.find((x) => /Vol\. 1/.test(x.textContent)) || {}).value)); await page.getByRole('button', {name: 'Save', exact: true}).last().click(); }
        await modal.waitFor({timeout: T}); await sleep(700); await modal.getByRole('button', {name: BTN}).last().click();
        await modal.waitFor({state: 'hidden', timeout: 90_000}).catch(() => {}); await sleep(1200); const s = await snap(page, name);
        return {status: q(`select status from publications where publication_id=${sub.publicationId}`), notices: s.notices};
    }
    /** Manage Emails › the ORCID email with that internal name › its template, body or subject changed, saved. */
    async function editTemplate(page, ctx, internal, change, name) {
        await page.goto(app.url(`/index.php/${ctx}/en/management/settings/manageEmails`));
        const m = new ManageEmailsPage(page, ctx); await m.waitForList(); await idle(page); await m.search('ORCID'); await idle(page); await sleep(800);
        const row = m.rows().filter({hasText: internal}).first();
        if (!(await row.count())) return {noRow: internal, rows: await m.rows().count()};
        await row.getByRole('button', {name: /^Edit/}).first().click(); await page.locator('[role="dialog"]:visible').last().waitFor({timeout: T}); await idle(page); await sleep(800);
        const tmpl = page.locator('[role="dialog"]:visible').last().locator('.listPanel__item').first();
        if (await tmpl.count()) { await tmpl.getByRole('button', {name: /^Edit/}).first().click(); await idle(page); await sleep(1200); }
        const dlg = page.locator('[role="dialog"]:visible').last(); await dlg.locator('input[id*="subject"]').first().waitFor({timeout: T});
        const body = await page.evaluate((src) => {
            const e = window.tinymce.get().filter((x) => x.getContainer() && x.getContainer().offsetParent).pop();
            const before = e.getContent(); const next = new Function('b', `return (${src})(b)`)(before); // eslint-disable-line no-new-func
            e.setContent(next); e.fire('change'); return {before, next: e.getContent()};
        }, change.toString());
        await snap(page, `${name}-edited`);
        const w = page.waitForResponse((x) => /emailTemplates/.test(x.url()) && x.request().method() !== 'GET', {timeout: T});
        await dlg.getByRole('button', {name: 'Save', exact: true}).click(); const x = await w; await idle(page);
        return {status: x.status(), changed: body.before !== body.next, body: flat(body.next, 700)};
    }
    const run = async (p, fn) => {
        if (!PARTS.includes(p)) return;
        part = p; cur = 'seed';
        try { await fn(); } catch (e) { fact('error', flat(e.stack || e.message, 900)); } finally {
            fact('crashes', CR.filter((x) => x.startsWith(`[${p}.`))); fact('dialogs', DIALOGS.filter((x) => x.startsWith(`[${p}.`)));
            while (open.length) await open.pop().close().catch(() => {});
        }
    };

    // ==================================================================================================== field
    await run('field', async () => {
        const t = tag('u04v5k3f');
        await mk(t, {orcid: {apiType: 'publicSandbox'}, users: [user(`${t}mg`, 'manager'), user(`${t}au`, 'author', {givenName: 'Nia', familyName: 'Noid'})], ...(isOPS ? {customRoles: [{key: 'co', level: 'author', name: 'Co-writer', abbrev: 'CW'}]} : {})});
        const sub = await mkSub(t, 'a', `${t}au`);
        const E = (k) => `${t}${k}@mail.test`;
        addAuthor(sub, 'Ulf', 'Unproven', E('ulf'), 'unauth', {id: ID2}); addAuthor(sub, 'Vera', 'Verified', E('vera'), 'live');
        const pub = await mkSub(t, 'p', `${t}au`, {published: true});
        const page = await B(); await enter(page, `${t}mg`, {contextPath: t});
        const labels = async (dlg) => ({labels: (await dlg.locator('.pkpFormFieldLabel, .pkpFormField legend').allInnerTexts()).map((x) => flat(x.replace(/\*?\s*Required/i, ''), 60)), contributorType: await dlg.getByText('Contributor Type').count()});
        const roleSweep = async (dlg) => {
            const g = dlg.locator('fieldset, .pkpFormField').filter({hasText: "Contributor's role"}).last(); const radios = g.locator('input[type="radio"]'); const out = {choices: await radios.count(), seen: []};
            for (let i = 0; i < out.choices; i++) { await radios.nth(i).check(); await sleep(250); out.seen.push({role: flat(await g.locator('label').nth(i).innerText(), 40), orcidField: (await read(dlg)).present}); }
            if (out.choices) await radios.first().check();
            return out;
        };
        await step('list', async () => { const l = await openList(page, t, sub); await snap(page, 'list'); await loc(page, 'Contributors list row', rows(page).first()); return l; });
        await step('add form', async () => {
            const d = await openAdd(page); await snap(page, 'add'); await fieldShot(d, 'add'); await loc(page, 'contributor form, ORCID iD field', fieldOf(d));
            const out = {...(await labels(d)), field: await read(d), tooltip: flat(await fieldOf(d).locator('.-screenReader').first().innerText().catch(() => null), 500), roles: await roleSweep(d)};
            const tip = fieldOf(d).locator('.tooltipButton, .v-popper button, button[aria-hidden]').first();
            if (await tip.count()) { await tip.hover().catch(() => {}); await sleep(600); await snap(page, 'add-tooltip'); }
            return out;
        });
        await step('add asked no', async () => press(page, form(page), 'Request verification', 'No', 'add-no'));
        await step('add asked yes', async () => { const r = await press(page, form(page), 'Request verification', 'Yes', 'add-yes'); return {...r, queued: queued(r.m, t)}; });
        await step('add resend before save', async () => press(page, form(page), 'Resend Verification Email', 'Yes', 'add-resend'));
        await step('add abandoned', async () => {
            const d = form(page); await fill(d, {given: 'Gone', family: 'Away', email: E('gone')});
            const c = await closeForm(page, d, 'add-abandoned'); const l = await openList(page, t, sub); return {...c, rowsAfterReload: l.rows, mails: (await mails(E('gone'), mark())).length};
        });
        const m1 = mark();
        await step('add refused without email', async () => {
            const d = await openAdd(page); await fill(d, {given: 'Newt', family: 'Newcomer', country: 'Canada'});
            const ask = await press(page, d, 'Request verification', 'Yes', null); const s = await saveForm(page, d, 'add-no-email'); return {askedField: ask.field, ...s};
        });
        await step('add saved', async () => {
            const d = form(page); await fill(d, {email: E('newt')}); const s = await saveForm(page, d, 'add-saved');
            const q1 = queued(m1, t); const l = await listFacts(page); const e = await openEdit(page, 'Newt'); const f = await read(e); await snap(page, 'add-saved-reopened'); await closeForm(page, e);
            return {...s, queued: q1, rows: l.rows, reopened: f};
        });
        await step('edit no iD', async () => {
            await openList(page, t, sub); const d = await openEdit(page, 'Nia'); await snap(page, 'noid'); await fieldShot(d, 'noid'); return {...(await labels(d)), field: await read(d), roles: await roleSweep(d)};
        });
        await step('request no', async () => press(page, form(page), 'Request verification', 'No', 'noid-no'));
        const m2 = mark();
        await step('request yes, other box changed and left', async () => {
            const d = form(page); await fill(d, {family: 'Changed'}); const r = await press(page, d, 'Request verification', 'Yes', 'noid-yes'); const f2 = await d.locator('input[name="familyName-en"]').inputValue();
            const c = await closeForm(page, d, 'noid-left'); await openList(page, t, sub); const e = await openEdit(page, 'Nia'); await snap(page, 'noid-reloaded'); await fieldShot(e, 'noid-reloaded');
            return {...r, familyInFormAfter: f2, close: c, queued: queued(m2, t), reloaded: await read(e), familyAfterReload: await e.locator('input[name="familyName-en"]').inputValue(), stored: stored(sub.first)};
        });
        await step('drain, resend', async () => {
            const d1 = await drain(m1, t); const first = {nia: brief(await mails(E('au'), m1)), newt: brief(await mails(E('newt'), m1)), gone: (await mails(E('gone'), m1)).length};
            const m3 = mark(); const r = await press(page, form(page), 'Resend Verification Email', 'Yes', 'noid-resend'); const d2 = await drain(m3, t);
            return {d1, first, resend: r, d2, after: brief(await mails(E('au'), m1))};
        });
        for (const [who, aid, k] of [['Ulf', null, 'unauth'], ['Vera', null, 'verified']]) {
            await step(`${k}`, async () => { await openList(page, t, sub); const d = await openEdit(page, who); await snap(page, k); await fieldShot(d, k); return read(d); });
            await step(`${k} delete no`, async () => press(page, form(page), 'Delete', 'No', `${k}-delete-no`));
            await step(`${k} delete yes`, async () => {
                const id = q(`select a.author_id from authors a where a.email=${lit(E(who.toLowerCase()))}`); const r = await press(page, form(page), 'Delete', 'Yes', `${k}-delete-yes`);
                const was = queued(r.m, t); await closeForm(page, form(page)); await openList(page, t, sub); const e = await openEdit(page, who); await snap(page, `${k}-deleted-reloaded`);
                return {...r, queued: was, reloaded: await read(e), stored: stored(id)};
            });
        }
        await step('email emptied', async () => {
            await openList(page, t, sub); const d = await openEdit(page, 'Vera'); await fill(d, {email: ''}); const s = await saveForm(page, d, 'edit-no-email');
            const c = await closeForm(page, d, 'edit-no-email-left'); return {...s, close: c, storedEmail: q(`select count(*) from authors where email=${lit(E('vera'))}`)};
        });
        await step('published version', async () => { const l = await openList(page, t, pub); await snap(page, 'published-list'); if (!l.rows || !l.rows[0].buttons.includes('Edit')) return l; await openEdit(page, 'Nia'); await snap(page, 'published-form'); return {...l, press: await press(page, form(page), 'Request verification', 'Yes', 'published')}; });
        if (isOPS) await step('one role', async () => {
            const o = `${t}o`; await mk(o, {orcid: {}, users: [user(`${o}mg`, 'manager'), user(`${o}au`, 'author')]}); const s = await mkSub(o, 'a', `${o}au`); await enter(page, `${o}mg`, {contextPath: o});
            await openList(page, o, s); const d = await openAdd(page); await snap(page, 'one-role-add'); const a = {...(await labels(d)), roles: await roleSweep(d), field: await read(d)}; await closeForm(page, d); const e = await openEdit(page, 'Una'); return {add: a, edit: {...(await labels(e)), roles: await roleSweep(e), field: await read(e)}};
        });
    });

    // ==================================================================================================== roles
    await run('roles', async () => {
        const t = tag('u04v5k3r'); const asst = isOPS ? 'editorialBoardMember' : 'copyeditor';
        const people = [['mg', 'manager'], ...(isOPS ? [] : [['ed', 'editor'], ['pe', 'productionEditor']]), ['se', 'sectionEditor'], ['sn', 'sectionEditor'], ['sx', 'sectionEditor'], ['as', asst], ['an', asst], ['au', 'author'], ['ax', 'author'], ...(isOPS ? [] : [['rv', 'externalReviewer']]), ['rd', 'reader']];
        await mk(t, {orcid: {apiType: 'memberSandbox'}, users: people.map(([k, r]) => user(`${t}${k}`, r, {givenName: `P${k}`, familyName: 'Person'})), ...(isOPS ? {roles: {editorialBoardMember: {stages: {production: true}}}} : {})});
        const parts = [{username: `${t}se`, role: 'sectionEditor'}, {username: `${t}sn`, role: 'sectionEditor', canChangeMetadata: false}, {username: `${t}as`, role: asst, canChangeMetadata: true}, {username: `${t}an`, role: asst, canChangeMetadata: false}];
        const dec = isOPS ? {} : {decisions: ['skipExternalReview']};
        const sub = await mkSub(t, 'm', `${t}au`, {participants: parts, ...dec});
        const two = addAuthor(sub, 'Ivo', 'Withid', `${t}ivo@mail.test`, 'live', {id: ID2});
        const granted = await mkSub(t, 'g', `${t}au`, {participants: [{username: `${t}au`, role: 'author', canChangeMetadata: true}], ...dec}); const g2 = addAuthor(granted, 'Ivo', 'Withid', `${t}ivog@mail.test`, 'live', {id: ID2});
        const ungranted = await mkSub(t, 'u', `${t}au`, {participants: [{username: `${t}au`, role: 'author', canChangeMetadata: false}], ...dec}); addAuthor(ungranted, 'Ivo', 'Withid', `${t}ivou@mail.test`, 'unauth');
        const fresh = await mkSub(t, 'n', `${t}au`); const f2 = addAuthor(fresh, 'Ivo', 'Withid', `${t}ivon@mail.test`, 'live', {id: ID2});
        const pub = await mkSub(t, 'p', `${t}au`, {published: true}); addAuthor(pub, 'Ivo', 'Withid', `${t}ivop@mail.test`, 'live', {id: ID2});
        const draft = await mkSub(t, 'd', `${t}au`, {submitted: false}); const d2 = addAuthor(draft, 'Ivo', 'Withid', `${t}ivod@mail.test`, 'live', {id: ID2});
        const page = await B();
        const both = async (first, second, name, email) => {
            const out = {}; const m = mark();
            const d = await openEdit(page, 'Pau'); out.noId = await read(d); out.request = await press(page, d, 'Request verification', 'Yes', `${name}-request`); await okAll(page); await closeForm(page, d);
            const e = await openEdit(page, 'Ivo'); out.withId = await read(e); out.delete = await press(page, e, 'Delete', 'Yes', `${name}-delete`); await okAll(page); await closeForm(page, e);
            out.queued = queued(m, t); out.stored = {pau: stored(first), ivo: stored(second)}; out.drain = await drain(m, t); out.mails = brief(await mails(email, m));
            setOrcid(first, 'none'); setOrcid(second, 'live', {id: ID2}); return out;
        };
        const as = async (k) => { await signOut(page).catch(() => {}); await enter(page, k === 'admin' ? 'admin' : `${t}${k}`, k === 'admin' ? {} : {contextPath: t}); };
        for (const [k, r] of [['admin', 'site administrator'], ...people.filter(([x]) => !['au', 'ax'].includes(x))]) await step(`${k} ${r}`, async () => {
            await as(k); const l = await openList(page, t, sub); await snap(page, `${k}-list`);
            if (!l.rows || !l.rows.some((x) => x.buttons.includes('Edit'))) return l;
            return {...l, ...(await both(sub.first, two, k, `${t}au@mail.test`))};
        });
        await as('au');
        for (const [k, s, second] of [['submitted', fresh, f2], ['granted', granted, g2], ['ungranted', ungranted, null], ['published', pub, null]]) await step(`author ${k}`, async () => {
            const l = await openList(page, t, s, {dash: 'mySubmissions'}); await snap(page, `author-${k}-list`);
            if (!l.rows || !l.rows.some((x) => x.buttons.includes('Edit'))) return l;
            return {...l, ...(await both(s.first, second || lines(q(`select author_id from authors where publication_id=${s.publicationId} order by author_id`))[1], `author-${k}`, `${t}au@mail.test`))};
        });
        await step('foreign author', async () => { await as('ax'); const l = await openList(page, t, fresh, {dash: 'mySubmissions'}); await snap(page, 'foreign-author'); return l; });
        await step('author wizard', async () => {
            await as('au'); await page.goto(app.url(`/index.php/${t}/en/submission?id=${draft.submissionId}`)); await idle(page); await sleep(800);
            for (let i = 0; i < 5 && !(await rows(page).first().isVisible().catch(() => false)); i++) { await page.getByRole('button', {name: 'Continue', exact: true}).first().click(); await sleep(1200); await idle(page); }
            await snap(page, 'wizard-contributors'); const l = await listFacts(page); return {step: flat(await page.locator('.pkpSteps__step__label--current').first().innerText().catch(() => null), 40), ...l, ...(await both(draft.first, d2, 'wizard', `${t}au@mail.test`))};
        });
        await step('author wizard add', async () => {
            const m = mark(); const d = await openAdd(page); await fill(d, {given: 'Coco', family: 'Author', email: `${t}coco@mail.test`, country: 'Canada'}); const a = await press(page, d, 'Request verification', 'Yes', 'wizard-add'); const s = await saveForm(page, d, 'wizard-add-saved');
            const dr = await drain(m, t); return {asked: a, save: s, drain: dr, mails: brief(await mails(`${t}coco@mail.test`, m))};
        });
    });

    // ==================================================================================================== refused
    await run('refused', async () => {
        const t = tag('u04v5k3x');
        await mk(t, {orcid: {apiType: 'publicSandbox'}, users: [user(`${t}mg`, 'manager'), user(`${t}m2`, 'manager', {givenName: 'Mona'}), user(`${t}se`, 'sectionEditor', {givenName: 'Sela', familyName: 'Edits'}), user(`${t}au`, 'author', {givenName: 'Ada', familyName: 'Author'})]});
        const page = await B(), other = await B();
        await enter(other, `${t}m2`, {contextPath: t});
        const changes = {
            signedOut: {who: 'mg', change: async () => { const tab = await page.context().newPage(); await tab.goto(app.url(`/index.php/${t}/en/dashboard/editorial`)); await idle(tab); await signOut(tab); const at = rel(tab.url()); await tab.close(); return at; }},
            sessionGone: {who: 'mg', change: async () => `sessions ended: ${lines(q(`delete from sessions where user_id=(select user_id from users where username=${lit(`${t}mg`)}) returning 1`)).filter((x) => x === '1').length}`},
            orcidOff: {who: 'mg', change: async () => orcidTab(other, t, (p) => p.locator('[name="orcidEnabled"]').uncheck()), undo: async () => orcidTab(other, t, (p) => p.locator('[name="orcidEnabled"]').check())},
            removed: {who: 'mg', change: async (s, who) => {
                await openList(other, t, s); await rows(other).filter({hasText: who}).first().getByRole('button', {name: 'Delete', exact: true}).click();
                const w = other.locator('[role="dialog"]:visible').filter({hasText: /Delete Contributor/}).last(); await w.waitFor({timeout: T}); const said = flat(await w.innerText(), 200); await w.getByRole('button', {name: 'Delete Contributor', exact: true}).last().click(); await sleep(1000); await idle(other); return {said, left: (await listFacts(other)).rows.map((x) => x.text)};
            }},
            rightLost: {who: 'se', change: async (s) => { const p = new ParticipantsPanel(other, t); await p.goto(s.submissionId); const d = await p.openRemove('Sela Edits'); await d.ok(); return `assigned: ${q(`select count(*) from stage_assignments where submission_id=${s.submissionId} and user_id=(select user_id from users where username=${lit(`${t}se`)})`)}`; }},
        };
        for (const [k, c] of Object.entries(changes)) for (const what of ['request', 'delete']) await step(`${k} ${what}`, async () => {
            const s = await mkSub(t, `${k.slice(0, 2)}${what[0]}`, `${t}au`, {participants: [{username: `${t}se`, role: 'sectionEditor'}]});
            const aid = what === 'request' ? addAuthor(s, 'Rory', 'Noid', `${t}${k.slice(0, 2)}r@mail.test`.toLowerCase()) : addAuthor(s, 'Rory', 'Withid', `${t}${k.slice(0, 2)}d@mail.test`.toLowerCase(), 'live');
            await enter(page, `${t}${c.who}`, {contextPath: t}); await openList(page, t, s); const d = await openEdit(page, 'Rory');
            const out = {before: await read(d)};
            out.change = await c.change(s, 'Rory'); await sleep(500);
            out.strayWindows = await okAll(page);
            out.press = await press(page, d, what === 'request' ? 'Request verification' : 'Delete', 'Yes', `${k}-${what}`);
            out.ok = await okAll(page); out.fieldAfterOk = await read(d); await snap(page, `${k}-${what}-ok`); await fieldShot(d, `${k}-${what}-ok`);
            out.queued = queued(out.press.m, t); out.stored = `${stored(aid)} · ${nameOf(aid)}`;
            if (k === 'removed') { await fill(d, {family: 'Saved'}); out.saveAfter = await saveForm(page, d, `${k}-${what}-save`); await okAll(page); }
            if (c.undo) out.undo = await c.undo();
            if (k !== 'removed') { const r = k === 'rightLost' ? other : page; if (r === page) await enter(page, `${t}${c.who}`, {contextPath: t}); await openList(r, t, s); const e = await openEdit(r, 'Rory'); out.openedAgain = await read(e); await snap(r, `${k}-${what}-again`); }
            else out.openedAgain = (await openList(page, t, s)).rows;
            if (k === 'rightLost') { out.herOwnList = await openList(page, t, s); }
            const dr = await drain(out.press.m, t); out.drain = dr; out.mails = (await mails(`${t}${k.slice(0, 2)}${what[0]}@mail.test`.toLowerCase(), out.press.m)).length;
            return out;
        });
    });

    // ==================================================================================================== off
    await run('off', async () => {
        const t = tag('u04v5k3o');
        await mk(t, {orcid: {apiType: 'publicSandbox'}, users: [user(`${t}mg`, 'manager'), user(`${t}au`, 'author', {givenName: 'Nia', familyName: 'Noid'})]});
        const s = await mkSub(t, 'a', `${t}au`); const ids = {Vera: addAuthor(s, 'Vera', 'Verified', `${t}vera@mail.test`, 'live'), Ulf: addAuthor(s, 'Ulf', 'Unproven', `${t}ulf@mail.test`, 'unauth', {id: ID2}), Nia: s.first};
        const page = await B(); await enter(page, `${t}mg`, {contextPath: t});
        const see = async (k) => { const o = {}; for (const w of Object.keys(ids)) { await openList(page, t, s); const d = await openEdit(page, w); await snap(page, `${k}-${w}`); o[w] = {field: await read(d), stored: stored(ids[w])}; } return o; };
        await step('on', () => see('on'));
        await step('turn off', () => orcidTab(page, t, (p) => p.locator('[name="orcidEnabled"]').uncheck()));
        await step('off', () => see('off'));
        for (const w of ['Vera', 'Ulf']) await step(`saved while off ${w}`, async () => { await openList(page, t, s); const d = await openEdit(page, w); await fill(d, {family: `${w}saved`}); return {...(await saveForm(page, d, `off-saved-${w}`)), stored: stored(ids[w]), name: nameOf(ids[w])}; });
        await step('turn on', () => orcidTab(page, t, (p) => p.locator('[name="orcidEnabled"]').check()));
        await step('on again', () => see('again'));
    });

    // ==================================================================================================== accept
    await run('accept', async () => {
        const cast = (t, s, k) => { const E = (x) => `${t}${k}${x}@mail.test`; addAuthor(s, 'Noemail', 'Nobody', ''); addAuthor(s, 'Ulf', 'Unproven', E('ulf'), 'unauth', {id: ID2}); addAuthor(s, 'Vera', 'Livefull', E('vera'), 'live'); addAuthor(s, 'Pia', 'Livepublic', E('pia'), 'live', {scope: '/authenticate'}); addAuthor(s, 'Exa', 'Expired', E('exa'), 'expired'); return {first: `${t}au@mail.test`, ulf: E('ulf'), vera: E('vera'), pia: E('pia'), exa: E('exa')}; };
        for (const [k, orcid] of [['p', {apiType: 'publicSandbox', sendMailToAuthorsOnPublication: true}], ['m', {apiType: 'memberSandbox', sendMailToAuthorsOnPublication: true}], ['f', {apiType: 'publicSandbox', sendMailToAuthorsOnPublication: false}]]) {
            const t = tag(`u04v5k3a${k}`); await mk(t, {orcid, users: [user(`${t}mg`, 'manager'), user(`${t}au`, 'author', {givenName: 'Nia', familyName: 'Noid'})]});
            const page = await B(); await enter(page, `${t}mg`, {contextPath: t});
            const go = async (name, spec, label, act) => step(`${k} ${name}`, async () => {
                const m0 = mark(); const s = await mkSub(t, name, `${t}au`, spec); const seededJobs = queued(m0, t); const to = cast(t, s, name); await drain(m0, t);
                const m = mark(); const d = act ? await act(page, t, s, `${k}-${name}`) : await decide(page, t, s, label, `${k}-${name}`); const jobs = queued(m, t); const dr = await drain(m, t);
                const got = {}; for (const [w, e] of Object.entries(to)) got[w] = brief(await mails(e, m)); return {orcidJobsOfSeed: seededJobs.filter((x) => /Orcid|AuthorMail/.test(x)), decision: d, queued: jobs, drain: dr, mails: got};
            });
            if (isOPS) { if (k !== 'f') { await go('post', {}, null, async (p, c, s, n) => publish(p, c, s, n)); await go('decline', {}, 'Decline Submission'); } continue; }
            await go('review', {decisions: ['sendExternalReview'], reviewRounds: [{}]}, 'Accept Submission');
            await go('skip', {}, 'Accept and Skip Review');
            if (k === 'p') await go('send', {}, isOMP ? 'Send to External Review' : 'Send for Review');
            if (k === 'p') await go('production', {decisions: ['skipExternalReview']}, 'Send To Production');
            if (isOMP && k !== 'f') await go('internal', {decisions: ['sendInternalReview'], reviewRounds: [{}]}, 'Accept Submission');
        }
    });

    // ==================================================================================================== publish
    if (!isOPS) await run('publish', async () => {
        const t = tag('u04v5k3pu'); await mk(t, {orcid: {apiType: 'publicSandbox', sendMailToAuthorsOnPublication: true}, users: [user(`${t}mg`, 'manager'), user(`${t}au`, 'author', {givenName: 'Nia', familyName: 'Noid'})], ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {})});
        const m0 = mark(); const s = await mkSub(t, 'a', `${t}au`, {decisions: ['skipExternalReview', 'sendToProduction']}); addAuthor(s, 'Ulf', 'Unproven', `${t}ulf@mail.test`, 'unauth', {id: ID2}); await drain(m0, t);
        const page = await B(); await enter(page, `${t}mg`, {contextPath: t}); const m = mark();
        await step('published with the email toggle on', async () => { const p = await publish(page, t, s, 'toggle-on'); const jobs = queued(m, t); const dr = await drain(m, t); return {publish: p, queued: jobs, drain: dr, nia: brief(await mails(`${t}au@mail.test`, m)), ulf: brief(await mails(`${t}ulf@mail.test`, m)), stored: stored(s.first)}; });
    });

    // ==================================================================================================== emails
    await run('emails', async () => {
        for (const [k, apiType] of [['p', 'publicSandbox'], ['m', 'memberSandbox']]) {
            const t = tag(`u04v5k3e${k}`); await mk(t, {orcid: {apiType}, users: [user(`${t}mg`, 'manager'), user(`${t}au`, 'author', {givenName: 'Nia', familyName: 'Noid'})]});
            const s = await mkSub(t, 'a', `${t}au`, {title: `Salt & "tides" of ${t}`}); const page = await B(); await enter(page, `${t}mg`, {contextPath: t});
            const ask = async (sub, name, to = `${t}au@mail.test`) => { await openList(page, t, sub); const d = await openEdit(page, 'Nia'); const r = await press(page, d, (await read(d)).buttons.some((b) => /^Request verification/.test(b)) ? 'Request verification' : 'Resend Verification Email', 'Yes', name); const dr = await drain(r.m, t); return {pressed: r.pressed, sent: r.sent, drain: dr, mails: await mails(to, r.m, {body: true})}; };
            await step(`${k} request`, () => ask(s, `${k}-request`));
            await step(`${k} customize`, () => editTemplate(page, t, k === 'p' ? 'orcidCollectAuthorId' : 'orcidRequestAuthorAuthorization', (b) => '<p>Hello {$recipientName}, K3 journal wording. <a href="{$authorOrcidUrl}">Connect</a></p><p>{$contextSignature}</p>', `${k}-customize`));
            await step(`${k} request customized`, () => ask(s, `${k}-request-customized`));
        }
        // A21: contributors verified under the public API, the member API chosen on the tab, their works published.
        const t = tag('u04v5k3eu'); await mk(t, {orcid: {apiType: 'publicSandbox'}, users: [user(`${t}mg`, 'manager'), user(`${t}au`, 'author', {givenName: 'Nia', familyName: 'Noid'})], ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {})});
        const spec = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}; const S = [];
        for (const k of ['a', 'b', 'c']) { const s = await mkSub(t, k, `${t}au`, spec); addAuthor(s, 'Pia', 'Livepublic', `${t}pia${k}@mail.test`, 'live', {scope: '/authenticate'}); addAuthor(s, 'Ulf', 'Unproven', `${t}ulf${k}@mail.test`, 'unauth', {id: ID2}); S.push([k, s]); }
        const page = await B(); await enter(page, `${t}mg`, {contextPath: t});
        const pubOne = async (i) => { const [k, s] = S[i]; const m = mark(); const p = await publish(page, t, s, `scope-${k}`); const jobs = queued(m, t); await drain(m, t); return {publish: p, queued: jobs, pia: await mails(`${t}pia${k}@mail.test`, m, {body: true}), ulf: brief(await mails(`${t}ulf${k}@mail.test`, m)), nia: brief(await mails(`${t}au@mail.test`, m))}; };
        await step('scope published under the public API', () => pubOne(0));
        await step('scope to member', () => orcidTab(page, t, (p) => p.locator('[name="orcidApiType"]').selectOption({label: 'Member Sandbox'})));
        await step('scope published under the member API', () => pubOne(1));
        await step('scope corrected', () => editTemplate(page, t, 'orcidRequestUpdateScope', (b) => b.replace('updateded', 'updated'), 'scope-corrected'));
        await step('scope published after the correction', () => pubOne(2));
    });

    // ==================================================================================================== queue
    await run('queue', async () => {
        const t = tag('u04v5k3q'); await mk(t, {orcid: {apiType: 'publicSandbox'}, users: [user(`${t}mg`, 'manager'), user(`${t}au`, 'author', {givenName: 'Nia', familyName: 'Noid'})]});
        const s = await mkSub(t, 'a', `${t}au`); const E = (x) => `${t}${x}@mail.test`; const ID = {}; for (const w of ['Early', 'Late', 'Edited', 'Gone']) ID[w] = addAuthor(s, w, 'Queue', E(w.toLowerCase())); ID.Blank = addAuthor(s, 'Blank', 'Queue', '');
        const page = await B(); await enter(page, `${t}mg`, {contextPath: t}); const m0 = mark();
        const ask = async (who, name, control = 'Request verification') => { await openList(page, t, s); const d = await openEdit(page, who); const r = await press(page, d, control, 'Yes', name); const c = await closeForm(page, d); return {pressed: r.pressed, question: r.question, sent: r.sent, windows: r.windows, notices: r.notices, field: r.field, queued: queued(m0, t).length, close: c}; };
        await step('resend while the first waits', async () => { const a = await ask('Early', 'early-request'); const b = await ask('Early', 'early-resend', 'Resend Verification Email'); return {a, b}; });
        await step('first of the resend after', () => ask('Late', 'late-request'));
        await step('edit while the request waits', async () => { const a = await ask('Edited', 'edited-request'); const d = await openEdit(page, 'Edited'); await fill(d, {family: 'Rewritten', email: E('rewritten')}); const sv = await saveForm(page, d, 'edited-saved'); return {a, save: sv, name: nameOf(ID.Edited), email: q(`select email from authors where author_id=${ID.Edited}`)}; });
        await step('removed while the request waits', async () => { const a = await ask('Gone', 'gone-request'); await rows(page).filter({hasText: 'Gone'}).first().getByRole('button', {name: 'Delete', exact: true}).click(); await page.getByRole('button', {name: 'Delete Contributor', exact: true}).last().click(); await sleep(1000); await idle(page); return {a, rows: (await listFacts(page)).rows.map((x) => x.text)}; });
        await step('no email, save', async () => { await openList(page, t, s); const d = await openEdit(page, 'Blank'); await fill(d, {family: 'Still'}); const r = await saveForm(page, d, 'blank-save'); await closeForm(page, d); return r; });
        await step('no email, request', async () => { const a = await ask('Blank', 'blank-request'); await openList(page, t, s); const e = await openEdit(page, 'Blank'); await snap(page, 'blank-reopened'); return {a, reopened: await read(e), stored: stored(ID.Blank)}; });
        await step('drain', async () => ({drain: await drain(m0, t), early: brief(await mails(E('early'), m0)), late: brief(await mails(E('late'), m0)), edited: brief(await mails(E('edited'), m0)), rewritten: brief(await mails(E('rewritten'), m0)), gone: brief(await mails(E('gone'), m0)), editedNow: `${nameOf(ID.Edited)} · ${q(`select email from authors where author_id=${ID.Edited}`)}`, goneNow: nameOf(ID.Gone)}));
        await step('edited, as the list shows it', async () => { const l = await openList(page, t, s); await snap(page, 'edited-after-drain'); const e = await openEdit(page, 'Edited'); return {rows: l.rows.map((x) => x.text), family: await e.locator('input[name="familyName-en"]').inputValue(), email: await e.locator('input[name="email"]').inputValue()}; });
        await step('resend after the first went out', async () => { const m = mark(); const a = await ask('Late', 'late-resend', 'Resend Verification Email'); const d = await drain(m, t); return {a, drain: d, late: brief(await mails(E('late'), m0)), stored: stored(ID.Late)}; });
        await step('failed jobs screen', async () => {
            const ids = lines(q(`select id from failed_jobs where id > ${m0.failed} and payload like ${lit(`%${t}%`)}`)); const a = await B(); await enter(a, 'admin'); await a.goto(app.url('/index.php/index/en/admin')); await idle(a); await a.getByRole('link', {name: 'View Failed Jobs', exact: true}).first().click(); await idle(a); await sleep(1200); const x = await snap(a, 'failed-jobs');
            return {ids, heading: flat(await a.locator('h1').first().innerText(), 60), rows: (await a.locator('table tbody tr').allInnerTexts()).map((r) => flat(r, 200)).filter((r) => ids.some((i) => r.startsWith(`${i} `) || r.includes(` ${i} `))), text: flat(x.text && x.text.main, 300)};
        });
    });

    // ==================================================================================================== runner
    await run('runner', async () => {
        const configFile = path.resolve(REPO, app.configFile); const original = fs.readFileSync(configFile, 'utf8');
        const port = 8680 + ['ojs', 'omp', 'ops'].indexOf(app.name); const jsonFile = outFile('orcid-requests.jsonl'); fs.writeFileSync(jsonFile, '');
        const restore = () => { if (fs.readFileSync(configFile, 'utf8') !== original) fs.writeFileSync(configFile, original); };
        const stub = spawn(process.execPath, [path.join(__dirname, 'orcid-stub.js'), '--dir', STUB_DIR, '--port', String(port), '--json', jsonFile], {stdio: ['ignore', 'pipe', 'pipe']});
        process.on('exit', () => { restore(); stub.kill(); }); for (const g of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(g, () => { restore(); stub.kill(); process.exit(130); });
        try {
            await new Promise((ok, no) => { stub.stdout.on('data', (d) => /listening/.test(String(d)) && ok()); stub.stderr.on('data', (d) => no(new Error(flat(String(d), 300)))); setTimeout(() => no(new Error('the stand-in did not start')), 15_000).unref(); });
            const got = () => lines(fs.readFileSync(jsonFile, 'utf8')).map((l) => JSON.parse(l));
            const t = tag('u04v5k3j'); await mk(t, {orcid: {apiType: 'publicSandbox'}, users: [user(`${t}mg`, 'manager'), user(`${t}au`, 'author', {givenName: 'Nia', familyName: 'Noid'})]});
            const s = await mkSub(t, 'a', `${t}au`); const E = (x) => `${t}${x}@mail.test`; const ID = {Vera: addAuthor(s, 'Vera', 'Verified', E('vera'), 'live'), Ulf: addAuthor(s, 'Ulf', 'Unproven', E('ulf'), 'unauth', {id: ID2}), Blank: addAuthor(s, 'Blank', 'Queue', ''), Edited: addAuthor(s, 'Edited', 'Queue', E('edited'))};
            await drain(mark(), t);
            const page = await B(); await enter(page, `${t}mg`, {contextPath: t});
            const next = original.replace(/^(https?_proxy)\s*=.*$/gm, `$1 = "http://127.0.0.1:${port}"`).replace(/^job_runner = \w+$/m, 'job_runner = On'); fs.writeFileSync(configFile, next); await sleep(1500);
            fact('config', (next.match(/^(https_proxy|job_runner) = .*$/gm) || []).join('; '));
            const m0 = mark(); let first = null;
            await step('request', async () => { await openList(page, t, s); const d = await openEdit(page, 'Nia'); const r = await press(page, d, 'Request verification', 'Yes', 'request'); await sleep(2500); first = (await mails(E('au'), m0))[0]; return {sent: r.sent, field: r.field, left: queued(m0, t), mails: brief(await mails(E('au'), m0))}; });
            const land = async (link, name) => { const v = await B(); const u = new URL(new URL(link).searchParams.get('redirect_uri')); await v.context().unroute(ORCID_SITE); await v.context().route(ORCID_SITE, (r) => r.fulfill({status: 302, headers: {location: `${app.url(u.pathname + u.search)}&error=access_denied&error_description=User%20denied%20access`}})); await v.goto(link); await idle(v); const x = await snap(v, name); return {at: rel(v.url()).replace(/token=[^&]+/, 'token=…'), text: flat(x.text && x.text.main, 400)}; };
            await step('resend at once', async () => { const r = await press(page, form(page), 'Resend Verification Email', 'Yes', 'resend'); await sleep(2500); const l = await mails(E('au'), m0); return {sent: r.sent, left: queued(m0, t), mails: brief(l), stored: stored(s.first), firstLink: first && first.link ? await land(first.link, 'first-link-denied') : null, secondLink: l[1] ? await land(l[1].link, 'second-link-denied') : null, storedAfter: stored(s.first)}; });
            await step('edit after the request', async () => { await openList(page, t, s); let d = await openEdit(page, 'Edited'); await press(page, d, 'Request verification', 'Yes', null); await fill(d, {family: 'Rewritten'}); const sv = await saveForm(page, d, 'edited-saved'); await sleep(2500); await openList(page, t, s); return {save: sv, name: nameOf(ID.Edited), rows: (await listFacts(page)).rows.map((x) => x.text), stored: stored(ID.Edited), mails: brief(await mails(E('edited'), m0))}; });
            await step('no email', async () => { const m = mark(); await openList(page, t, s); const d = await openEdit(page, 'Blank'); const r = await press(page, d, 'Request verification', 'Yes', 'blank'); await sleep(9000); await openList(page, t, s); await sleep(7000); await openList(page, t, s); await sleep(3000); return {sent: r.sent, windows: r.windows, field: r.field, left: queued(m, t), failed: failed(m, t)}; });
            for (const w of ['Vera', 'Ulf']) await step(`delete ${w}`, async () => { const n = got().length; const m = mark(); const was = stored(ID[w]); await openList(page, t, s); const d = await openEdit(page, w); const r = await press(page, d, 'Delete', 'Yes', `delete-${w}`); await sleep(3000); return {was, sent: r.sent, notices: r.notices, field: r.field, left: queued(m, t), failed: failed(m, t), orcidGot: got().slice(n)}; });
            // Rule 14a's last sentence: a body still written with the old variables, then the upgrade's own step.
            await step('upgrade of a customized email', async () => {
                const old = 'Dear {$authorName},<br>K3 journal wording. <a href="{$authorOrcidUrl}">Connect</a><br>{$principalContactSignature}'; let saved;
                if (isOPS) { const id = lines(q(`insert into email_templates (email_key, context_id) values ('ORCID_COLLECT_AUTHOR_ID', (select ${ctxT.id} from ${ctxT.table} where path=${lit(t)})) returning email_id`))[0].trim(); q(`insert into email_templates_settings (email_id, locale, setting_name, setting_value) values (${id}, 'en', 'name', 'k3'), (${id}, 'en', 'subject', 'Submission ORCID'), (${id}, 'en', 'body', ${lit(old)})`); saved = 'written by SQL'; } else saved = await editTemplate(page, t, 'orcidCollectAuthorId', `function () { return ${JSON.stringify(old)}; }`, 'upgrade-old');
                const askOnce = async (n) => { const m = mark(); await openList(page, t, s); const d = await openEdit(page, 'Nia'); await press(page, d, 'Resend Verification Email', 'Yes', n); await sleep(2500); return (await mails(E('au'), m, {body: true})).map((x) => ({subject: x.subject, text: x.text})); };
                const before = await askOnce('upgrade-before'); const php = outFile('upgrade-step.php');
                fs.writeFileSync(php, `<?php\ndefine('APP_ROOT', getcwd());\nrequire_once APP_ROOT . '/tools/bootstrap.php';\nnew class () extends PKP\\cliTool\\CommandLineTool {};\n$c = new ReflectionClass(PKP\\migration\\upgrade\\v3_5_0\\I13283_RestoreDegradedOrcidFunctionality::class);\n$c->newInstanceWithoutConstructor()->up();\necho "up done\\n";\n`);
                const u = spawnSync('php', [php], {cwd: app.root, env: {...process.env, PKP_CONFIG_FILE: app.configFile}, encoding: 'utf8', timeout: 120_000});
                return {saved, before, step: {code: u.status, out: flat(`${u.stdout}${u.stderr}`, 300)}, storedBody: flat(q(`select setting_value from email_templates_settings where setting_name='body' and locale='en' and email_id=(select email_id from email_templates where email_key='ORCID_COLLECT_AUTHOR_ID' and context_id=(select ${ctxT.id} from ${ctxT.table} where path=${lit(t)}))`), 400), after: await askOnce('upgrade-after')};
            });
        } finally { restore(); stub.kill(); fact('config-restored', fs.readFileSync(configFile, 'utf8') === original); }
    });

    // ------------------------------------------------------------------------------------------------ screen notes
    note('After signIn() wait for networkidle before the next goto() (enter() in K3/k3.js): a landing page cut short leaves one request counted as open, and every later idle() on that page then takes its full 5 s.');
    note('Contributor form (3.5): the ORCID field is one block with the label "ORCID iD"; "Request verification", "Resend Verification Email" and "Delete" act at once, without the form\'s "Save". Each asks in a window of its own ("Yes"/"No"). Read the field again after closing and reopening the form: after a refused request it shows what did not happen.');
    note('Closing the contributor form with unsaved changes asks nothing.');
    note('Who gets "Edit" on the Contributors list follows the assignment\'s "Permissions" box (seed key canChangeMetadata), for a Section Editor, an assistant and an author alike; managers and the Site Administrator always have it.');
    note('ORCID\'s answer for "Deny" needs both error=access_denied and error_description: without the second, which ORCID always sends, the app fails with a blank page.');
    if (!isOPS) note('The acceptance emails are queued jobs: read the queue before draining, and drain before reading Mailpit. A contributor without an email leaves one failed SendAuthorMail each time.');
});
