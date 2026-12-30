// U35 "Stage participants" on stable-3_5_0, claim check chunk K3: the predefined messages of "Assign" and "Notify",
// what is sent, its email, Tasks row and discussion (the Assign table's two message rows, Rule 5, Side effects "On a
// message sent", Settings "The stage's predefined messages", register A6, A15, A20), on OJS, OMP and OPS.
// Entry script; it reads no other script, only the version's page object EmailsPages.js. No assertions: every screen is
// saved with screen() as <part>-<name>-<run>-<app>.json (and .png), a part's own facts are in <part>-facts-<run>-<app>.json,
// a step that throws leaves a FAILED line and an entry in the part's `failed`, and the process still ends with 0.
//
// Re-run, twice (PROBE_RUN=s1, then s2), the version's probe servers up:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U35-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=seed,letters \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U35-stable-3_5_0/K3/k3.js
// PART (comma separated; the default is every part, in this order). "seed" comes first in every run: it writes the state
// file k3-own-state-<run>-<app>.json, which the other parts read.
//   seed     contexts M (initials UKT), N (no initials), E (its templates and signature are changed), their submissions;
//            the manager's profile "Signature", saved on screen
//   letters  as the manager, on every stage: one message per predefined entry and one on the blank entry from "Assign":
//            the box, notices, the list before and after a reload, each discussion, the log, the email
//   recv     the Tasks panel of each recipient of `letters`
//   levels   the list, and what one entry fills, for every permission level offered "Assign" or "Notify", on every stage
//   ends     letter then blank entry again; letter then text deleted; spaces only; no signature; an assistant as sender;
//            the two boxes of the Notifications tab
//   notice   (OJS OMP) the Copyediting and Production notice box: an assignment without a message, then a message
//   tpl      context E: the journal's signature; "Add Template", "Edit", "Remove" on "Manage Emails", what each does to
//            the lists and to what is sent
//   tags     context E: an added message that holds the recipient's name, put in with "Insert Content"
//   fresh    a journal made on "Create Journal": its "Discussion (…)" windows and its lists
//   down     the kit's ownServer() with a mail server that does not answer
//   slow     A20: a predefined message chosen 0 to 3 s after the list shows, on "3G", "Slow 4G" and an ordinary link
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag, outFile, ownServer} = require('../../../probe');
const {ManageEmailsPage, WorkflowEmailsSettingsPage} = require('../../../../../../../shared/playwright/pages/EmailsPages.js');

const ALL = ['seed', 'letters', 'recv', 'levels', 'ends', 'notice', 'tpl', 'tags', 'fresh', 'down', 'slow'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 45000;
const log = (...a) => console.log(...a);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 400));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Page notices leave after five seconds: every node added in the notices area, with its time.
const NOTICE_WATCH = () => {
    window.__k3n = [];
    const re = /stage assignment has been changed|added as a stage participant|Notification sent|Please ensure|required|not saved|could not|unable to send|mail|error/i;
    const obs = new MutationObserver((muts) => {
        for (const m of muts) for (const n of m.addedNodes) {
            const el = n.nodeType === 1 ? n : n.parentElement;
            if (!el) continue;
            const t = (el.innerText || el.textContent || '').trim();
            if (!t || t.length > 250 || !re.test(t)) continue;
            window.__k3n.push({at: Date.now(), text: t.replace(/\s+/g, ' '), where: el.closest('.app__notifications, [role=status], [role=alert]') ? 'notice' : 'page'});
        }
    });
    const go = () => obs.observe(document.documentElement, {childList: true, subtree: true});
    if (document.documentElement) go(); else document.addEventListener('DOMContentLoaded', go);
};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const sf = outFile('k3-own-state.json');
    const sc = fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : {};
    const save = () => fs.writeFileSync(sf, JSON.stringify(sc, null, 2));
    const SE = isOMP ? 'Series editor' : isOPS ? 'Moderator' : 'Section editor';
    const LETTER = isOPS ? 'Editor Assigned' : 'Assign Editor';
    const D1 = isOPS ? 'Discussion (Production)' : 'Discussion (Submission)';
    const SIG = 'Mira Manager, K3 desk signature';

    // ------------------------------------------------------------------------------------------------ seed
    if (PARTS.includes('seed') && !sc.M) {
        const t = tag('u35k3');
        const people = (x) => {
            const U = (k, roles, g, f) => ({username: `${x}${k}`, roles, givenName: g, familyName: f});
            const list = [U('mgr', ['manager'], 'Mira', 'Manager'), U('au', ['author'], 'Ava', 'Author'), U('se', ['sectionEditor'], 'Sam', 'Section'),
                ...['Ann', 'Ben', 'Cat', 'Dan', 'Eve', 'Fay', 'Gus', 'Hal'].map((g, i) => U(`s${i + 1}`, ['sectionEditor'], g, `Target${'ABCDEFGH'[i]}`)),
                U('nt1', ['sectionEditor'], 'Nora', 'Noenable'), U('nt2', ['sectionEditor'], 'Ned', 'Noemail')];
            if (!isOPS) list.push(U('ed', ['editor'], 'Eddie', 'Editor'), U('pe', ['productionEditor'], 'Pat', 'Production'), U('ce', ['copyeditor'], 'Cora', 'Copy'), U('ce2', ['copyeditor'], 'Cody', 'Copytwo'),
                U('le', ['layoutEditor'], 'Leo', 'Layout'), U('le2', ['layoutEditor'], 'Lea', 'Layouttwo'), U('ix', ['indexer'], 'Ian', 'Indexer'), U('fc', ['funding'], 'Flo', 'Funding'));
            if (isOJS) list.push(U('ge', ['guestEditor'], 'Gil', 'Guest'));
            return list;
        };
        sc.t = t;
        const ctx = async (key, x, extra) => {
            const users = people(x);
            const c = await app.api.createContext({tag: x, context: {name: `U35 K3 ${key} ${t}`, contactName: 'K3 Contact', contactEmail: `${x}contact@mail.test`, ...extra}, ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), users});
            sc[key] = {path: c.path || x, x, name: `U35 K3 ${key} ${t}`, u: Object.fromEntries(users.map((y) => [y.username.slice(x.length), `${y.givenName} ${y.familyName}`])), s: {}};
            save();
        };
        const mk = async (key, name, decisions, more) => {
            const C = sc[key];
            const participants = [['se', 'sectionEditor'], ...(more || [])].map(([k, role]) => ({username: `${C.x}${k}`, role}));
            const title = `K3 ${name} ${t}`;
            const r = await app.api.createSubmission({tag: `${C.x}${name.toLowerCase()}`.slice(0, 32), context: C.path, submitter: `${C.x}au`, title, participants, ...(decisions.length ? {decisions} : {})});
            C.s[name] = {id: r.submissionId, stage: r.stageId, rounds: r.reviewRounds || [], title};
            save(); log(`[seed] ${key}.${name} #${r.submissionId} stage ${r.stageId}`);
        };
        await ctx('M', t, {acronym: 'UKT'});
        await ctx('N', `${t}n`, {});
        await ctx('E', `${t}e`, {acronym: 'UKE'});
        const COPY = ['sendExternalReview', 'accept'], PROD = [isOMP ? 'skipInternalReview' : 'skipExternalReview', ...(isOMP ? ['accept'] : []), 'sendToProduction'];
        const prod = async (key, name, more) => { try { await mk(key, name, PROD, more); } catch (e) { log('[seed prod]', flat(e.message, 200)); await mk(key, name, ['skipExternalReview', 'sendToProduction'], more); } };
        await mk('M', 'S', []); await mk('M', 'Ends', []); await mk('M', 'Down', []);
        await mk('E', 'S', [], isOPS ? [] : []);
        if (!isOPS) {
            await mk('M', 'R', ['sendExternalReview']); if (isOMP) await mk('M', 'I', ['sendInternalReview']);
            await mk('M', 'C', COPY); await prod('M', 'P');
            await mk('M', 'Lv', COPY, [['ce', 'copyeditor'], ['fc', 'funding'], ...(isOJS ? [['ge', 'guestEditor']] : [])]);
            await prod('M', 'LvP', [['le', 'layoutEditor'], ...(isOJS ? [['ge', 'guestEditor']] : [])]);
            for (const n of ['C1', 'C2', 'C3', 'C4']) await mk('M', n, COPY);
            for (const n of ['P1', 'P2', 'P3']) await prod('M', n);
            await mk('N', 'C', COPY); await prod('N', 'P');
            await mk('E', 'C', COPY, [['ce', 'copyeditor']]);
        } else await mk('N', 'S', []);
        record('seed', sc);
    }
    if (!sc.M) { log('[k3] no context; run the seed part first'); return; }

    // ------------------------------------------------------------------------------------------------ helpers
    const stagesOf = (s) => {
        const r = (id) => { const x = (s.rounds || []).find((y) => y.stageId === id); return x ? `workflow_${id}_${x.id}` : null; };
        return isOPS ? {Production: 'workflow_5'} : {Submission: 'workflow_1', ...(isOMP ? {'Internal Review': r(2)} : {}), Review: r(3), Copyediting: 'workflow_4', Production: 'workflow_5'};
    };
    async function browser(bag = app) {
        const {page, context, close} = await launch(bag);
        await context.addInitScript(NOTICE_WATCH);
        const dialogs = [];
        page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: d.message()}); await d.accept().catch(() => {}); });
        return {page, context, close, dialogs, bag};
    }
    const part = async (name, fn, bag) => {
        if (!PARTS.includes(name)) return;
        const F = {part: name, failed: {}};
        const b = await browser(bag);
        const k = {...b, F, who: null,
            step: async (label, f) => { try { const v = await f(); if (v !== undefined) F[label] = v; return v; } catch (e) { log(`[${name} ${label} FAILED]`, flat(e.stack || e, 500)); F.failed[label] = String(e.stack || e).slice(0, 1500); await shot(b.page, `${name}-FAILED-${slug(label)}`).catch(() => {}); return null; } finally { record(`${name}-facts`, F); } },
            snap: async (label, extra) => { let s; try { s = await screen(b.page); } catch (e) { s = {error: flat(e.message)}; } record(`${name}-${label}`, {...s, ...(extra ? {read: extra} : {})}); await shot(b.page, `${name}-${label}`).catch(() => {}); return s; },
            as: async (C, u) => { const n = u === 'admin' ? 'admin' : `${C.x}${u}`; if (k.who === `${C.path}/${n}`) return; await signIn(b.page, n, {contextPath: C.path}); await idle(b.page); k.who = `${C.path}/${n}`; }};
        try { await fn(k); } catch (e) { log(`[${name} FAILED]`, flat(e.stack || e, 500)); F.failed.part = String(e.stack || e).slice(0, 1500); } finally { F.dialogs = b.dialogs; record(`${name}-facts`, F); await b.close(); }
    };
    const url = (k, C, p) => k.bag.url(`/index.php/${C.path}${p}`);
    const wf = (page) => page.locator('[role="dialog"]:visible').first();
    const panel = (page) => page.locator('[data-cy="workflow-secondary-items"]');
    const rowsOf = (page) => panel(page).locator('li').evaluateAll((els) => els.map((e) => e.innerText.split('\n').map((x) => x.trim()).filter(Boolean).slice(1).join(' / '))).catch(() => []);
    const grid = (page) => page.locator('[id^="component-grid-queries-queriesgrid"]').first();
    // The stage's discussions: the list's heading, and each row's cells (name, from, last reply, replies).
    const discussions = (page) => grid(page).evaluate((g) => ({heading: ((g.querySelector('h4') || {}).innerText || '').trim(), rows: [...g.querySelectorAll('tr.gridRow')].filter((r) => r.getClientRects().length).map((r) => [...r.querySelectorAll('td')].map((c) => c.innerText.replace(/Settings/g, '').replace(/\s+/g, ' ').trim()))})).catch(() => null);
    // The stage's notice box: a heading and the paragraph after it.
    const noticeBox = (page) => wf(page).evaluate((d) => [...d.querySelectorAll('h2,h3')].filter((h) => h.getClientRects().length && /Notification|Awaiting|Assign a/i.test(h.textContent)).map((h) => `${h.textContent.trim()} | ${((h.nextElementSibling || {}).innerText || '').replace(/\s+/g, ' ').trim()}`)).catch(() => null);
    async function open(k, C, s, stage, label) {
        const key = stagesOf(s)[stage];
        await k.page.goto('about:blank');
        await k.page.goto(url(k, C, `/dashboard/editorial?workflowSubmissionId=${s.id}${key ? `&workflowMenuKey=${key}` : ''}`)); await idle(k.page);
        await panel(k.page).waitFor({timeout: T}).catch(() => {});
        await grid(k.page).waitFor({timeout: 15000}).catch(() => {});
        await idle(k.page); await sleep(500);
        const o = {rows: await rowsOf(k.page), discussions: await discussions(k.page), notice: await noticeBox(k.page)};
        if (label) await k.snap(label, o);
        return o;
    }
    const assignWin = (page) => page.getByRole('dialog').filter({has: page.locator('select[name="filterUserGroupId"]')}).last();
    const notifyWin = (page) => page.getByRole('dialog').filter({has: page.locator('form#notifyForm')}).last();
    const boxId = (win) => win.locator('textarea[name="message"]').getAttribute('id');
    const ready = async (page, win) => { const id = await boxId(win); await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T}); return id; };
    // "Message" as shown (the box's own text, tags included) and as held (its HTML), with each tag's element.
    const readBox = async (page, win) => {
        const id = await boxId(win);
        return page.evaluate((i) => { const e = window.tinymce && window.tinymce.get(i); if (!e || !e.getBody()) return null; const b = e.getBody(); return {shown: b.innerText.replace(/\u00a0/g, ' ').trim(), html: e.getContent(), tags: [...b.querySelectorAll('[data-symbolic], .pkpTag, [contenteditable="false"]')].map((x) => ({text: x.innerText, holds: x.getAttribute('data-symbolic'), cls: x.className}))}; }, id);
    };
    const options = (win) => win.locator('select[name="template"] option').evaluateAll((o) => o.map((x) => x.text.trim()));
    const chosen = (win) => win.locator('select[name="template"]').evaluate((s) => s.options[s.selectedIndex].text.trim());
    async function choose(page, win, label) {
        await ready(page, win);
        const before = JSON.stringify(await readBox(page, win));
        const answered = page.waitForResponse((r) => /fetch-template-body/i.test(r.url()), {timeout: 20000}).catch(() => null);
        await win.locator('select[name="template"]').selectOption({label});
        const r = await answered; await idle(page);
        for (let i = 0; i < 12 && JSON.stringify(await readBox(page, win)) === before; i++) await sleep(250);
        await sleep(300);
        return {status: r && r.status(), answer: r ? flat(await r.text().catch(() => ''), 160) : null, chosen: await chosen(win), changed: JSON.stringify(await readBox(page, win)) !== before};
    }
    async function type(page, win, text) {
        const id = await ready(page, win);
        await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click();
        await page.keyboard.press('Control+A'); await page.keyboard.press('Delete');
        if (text) await page.keyboard.type(text);
        await sleep(300);
    }
    async function openAssign(k) {
        await panel(k.page).getByRole('button', {name: 'Assign', exact: true}).click();
        const win = assignWin(k.page); await win.locator('select[name="template"]').waitFor({timeout: T}); await ready(k.page, win); await idle(k.page); return win;
    }
    async function openNotify(k, name) {
        const btn = wf(k.page).getByRole('button', {name: `${name} More Actions`, exact: true}).first();
        if (!(await btn.waitFor({timeout: 5000}).then(() => true).catch(() => false))) return {menu: null, win: null, noRow: true};
        await btn.click(); await k.page.getByRole('menuitem').first().waitFor({timeout: 15000});
        const menu = (await k.page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x));
        const item = k.page.getByRole('menuitem', {name: 'Notify', exact: true});
        if (!(await item.count())) { await btn.click(); return {menu, win: null}; }
        await item.click(); const win = notifyWin(k.page); await win.locator('select[name="template"]').waitFor({timeout: T}); await ready(k.page, win); await idle(k.page); return {menu, win};
    }
    async function pick(page, win, role, username, name) {
        await win.locator('select[name="filterUserGroupId"]').selectOption({label: role});
        await win.getByRole('textbox', {name: 'Search User By Name'}).fill(username);
        await win.getByRole('button', {name: 'Search', exact: true}).click(); await idle(page);
        await win.getByRole('row').filter({hasText: name}).locator('input[name="userId"]').check(); await idle(page);
    }
    // Press "OK" (Assign) or "Notify", and read what the page says and shows right after.
    async function send(k, win, how) {
        const page = k.page, t0 = await page.evaluate(() => Date.now()), since = new Date(Date.now() - 1000), d0 = k.dialogs.length;
        const answered = page.waitForResponse((r) => (how === 'OK' ? /save-?participant/i : /send-?notification/i).test(r.url()), {timeout: T}).catch(() => null);
        const button = how === 'OK' ? win.getByRole('button', {name: 'OK', exact: true}) : win.locator('form').getByRole('button', {name: 'Notify', exact: true});
        await button.click();
        const r = await answered;
        await win.waitFor({state: 'hidden', timeout: 15000}).catch(() => {});
        await sleep(2000); await idle(page);
        const notices = await page.evaluate((t) => (window.__k3n || []).filter((x) => x.at >= t).map((x) => `${x.where}: ${x.text} (+${x.at - t} ms)`), t0).catch(() => []);
        return {since, status: r && r.status(), closed: !(await win.isVisible().catch(() => false)), notices: [...new Set(notices)], browserDialogs: k.dialogs.slice(d0), samePage: await discussions(page), noticeBox: await noticeBox(page), rows: await rowsOf(page)};
    }
    async function assign(k, C, u, role, {template, text, then, label, blankAgain, clear} = {}) {
        const win = await openAssign(k); const name = C.u[u];
        await pick(k.page, win, role, `${C.x}${u}`, name);
        const o = {to: name, role, list: await options(win)};
        if (template) { o.chose = await choose(k.page, win, template); o.box = await readBox(k.page, win); }
        if (blankAgain) { o.blank = await choose(k.page, win, ''); o.boxAfterBlank = await readBox(k.page, win); }
        if (clear) await type(k.page, win, '');
        if (text !== undefined) await type(k.page, win, text);
        o.atPress = {chosen: await chosen(win), box: await readBox(k.page, win)};
        if (then) await then(win, o);
        if (label) await k.snap(`${label}-filled`);
        Object.assign(o, await send(k, win, 'OK'));
        if (label) await k.snap(`${label}-after`);
        return o;
    }
    async function notify(k, C, u, {template, text, label, blankAgain, clear} = {}) {
        const {menu, win} = await openNotify(k, C.u[u] || u);
        if (!win) return {menu, offered: false};
        const o = {to: C.u[u], menu, list: await options(win)};
        if (template) { o.chose = await choose(k.page, win, template); o.box = await readBox(k.page, win); }
        if (blankAgain) { o.blank = await choose(k.page, win, ''); o.boxAfterBlank = await readBox(k.page, win); }
        if (clear) await type(k.page, win, '');
        if (text !== undefined) await type(k.page, win, text);
        o.atPress = {chosen: await chosen(win), box: await readBox(k.page, win)};
        if (label) await k.snap(`${label}-filled`);
        Object.assign(o, await send(k, win, 'Notify'));
        if (label) await k.snap(`${label}-after`);
        return o;
    }
    async function cancelAssign(k, win) { await win.locator('form').getByRole('link', {name: 'Cancel', exact: true}).click(); await win.waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await sleep(600); }
    async function closeWin(k, win) { await win.getByRole('button', {name: /^Close/}).first().click(); await win.waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await sleep(600); }
    async function mail(C, u, since, ms = 15000) {
        const to = `${C.x}${u}@mail.test`;
        try {
            const m = await app.mail.find({to, since, timeoutMs: ms}); const f = await app.mail.fullMessage(m.ID);
            const text = flat(f.Text, 6000).replace(/validate=[^\s)&]+/g, 'validate=…');
            return {count: await app.mail.count({to, since}), subject: f.Subject, from: f.From, start: text.slice(0, 160), end: text.slice(-760), text, footers: {automated: (text.match(/This is an automated message from/g) || []).length, reply: (text.match(/Reply to this comment at/g) || []).length, unsubscribe: /unsubscribe/i.test(text)}, unfilled: text.match(/\{\$[^}]+\}|\bNAME\b|\bEDITOR\b|\bUSERNAME\b/g)};
        } catch (e) { return {none: flat(e.message, 200)}; }
    }
    async function noMail(C, u, since) { await sleep(4000); return app.mail.count({to: `${C.x}${u}@mail.test`, since}); }
    // One discussion's window, by its place in the list.
    async function discussion(k, nth, label) {
        const link = grid(k.page).locator('tr.gridRow').nth(nth).locator('a').filter({hasNotText: 'Settings'}).first();
        const name = flat(await link.innerText()); await link.click(); await sleep(1200); await idle(k.page);
        const win = k.page.locator('[role="dialog"]:visible').last(); await win.locator('table').first().waitFor({timeout: 20000}).catch(() => {}); await idle(k.page);
        const text = await win.innerText(); if (label) await k.snap(label);
        const o = {name, title: flat(text.split('\n').filter(Boolean)[1] || '', 200), text: flat(text, 3000)};
        await win.getByRole('button', {name: /^Close/}).first().click(); await sleep(800); await idle(k.page); return o;
    }
    async function activity(k, label, viewEmail) {
        await wf(k.page).getByRole('button', {name: 'Activity Log', exact: true}).first().click(); await sleep(1000);
        const win = k.page.locator('[role="dialog"]:visible').last(); await win.locator('table tbody tr td').first().waitFor({timeout: T}); await idle(k.page);
        const rows = await win.locator('table tbody tr').evaluateAll((els) => els.map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.split('$(function')[0].replace(/Settings/g, '').replace(/\s+/g, ' ').trim())).filter((r) => r.some(Boolean)));
        const o = {rows}; await k.snap(label, rows);
        if (viewEmail) {
            const more = win.locator('tr.gridRow').filter({hasText: 'An email has been sent'}).first().locator('a.show_extras'); if (await more.count()) { await more.click(); await sleep(500); }
            const v = win.getByRole('link', {name: 'View Email', exact: true}).first(); o.viewEmail = {visible: await v.isVisible().catch(() => false)};
            if (o.viewEmail.visible) { await v.click(); await sleep(1500); await idle(k.page); await k.snap(`${label}-view-email`); o.viewEmail.text = flat(await k.page.locator('[role="dialog"]:visible').last().innerText(), 1500); }
        }
        return o;
    }
    async function tasks(k, C, u, label) {
        await k.as(C, u); await k.page.goto(url(k, C, '/user/profile')); await idle(k.page);
        await k.page.getByRole('button', {name: /Tasks/}).first().click();
        const d = k.page.locator('[role="dialog"]:visible').last(); await d.locator('.pkp_controllers_grid').first().waitFor({timeout: T}).catch(() => {}); await idle(k.page); await sleep(600);
        const rows = (await d.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 600)); await k.snap(label, rows); return rows;
    }

    if (PARTS.includes('seed') && !sc.sigSaved) await part('seed', async (k) => {
        for (const key of ['M', 'N', 'E']) await k.step(`signature ${key}`, async () => {
            const C = sc[key]; await k.as(C, 'mgr'); await k.page.goto(url(k, C, '/user/profile/contact')); await idle(k.page);
            const f = k.page.locator('form#contactForm'); await f.waitFor({timeout: T}); await f.locator('select[name="country"]').selectOption({label: 'Canada'});
            const id = await f.locator('textarea[name^="signature"]').first().getAttribute('id');
            await k.page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T});
            await k.page.frameLocator(`[id="${id}_ifr"]`).locator('body').click(); await k.page.keyboard.type(SIG); await sleep(300);
            const w = k.page.waitForResponse((r) => r.request().method() === 'POST' && /saveContact|save-contact/i.test(r.url()), {timeout: T});
            await f.getByRole('button', {name: 'Save', exact: true}).click(); const st = (await w).status(); await sleep(800); await idle(k.page); await k.snap(`signature-${key}`); return st;
        });
        sc.sigSaved = !Object.keys(k.F.failed).length; save();
    });

    // ------------------------------------------------------------------------------------------------ letters
    const PLAN = {'Request Copyedit': ['ce', 'Copyeditor'], 'Ready for Production': ['le', 'Layout Editor'], 'Index Requested': ['ix', 'Indexer']};
    const LETTER_STAGES = isOPS ? [['S', 'Production']] : [['S', 'Submission'], ...(isOMP ? [['I', 'Internal Review']] : []), ['R', 'Review'], ['C', 'Copyediting'], ['P', 'Production']];
    await part('letters', async (k) => {
        const C = sc.M; await k.as(C, 'mgr');
        for (const [key, stage] of LETTER_STAGES) await k.step(stage, async () => {
            const s = C.s[key]; const b = slug(stage); const out = {submission: s.id, sent: {}};
            await open(k, C, s, stage, `${b}-before`);
            const w0 = await openAssign(k); out.list = await options(w0); await loc(k.page, `Assign: predefined-message list (${stage})`, w0.locator('select[name="template"]')); await k.snap(`${b}-window`); await cancelAssign(k, w0);
            let n = 0;
            for (const entry of [...out.list.filter(Boolean), '']) {
                const [u, role] = PLAN[entry] || [`s${++n}`, SE];
                await open(k, C, s, stage);
                const o = await assign(k, C, u, role, {template: entry || undefined, text: entry ? undefined : `Hello from K3 ${key}`, label: `${b}-${slug(entry) || 'blank'}`}).catch((e) => ({failed: flat(e.stack || e, 600)}));
                if (o.failed) { log(`[letters ${stage} ${entry} FAILED]`, o.failed); k.F.failed[`${stage} ${entry}`] = o.failed; }
                o.user = u; if (o.since) o.mail = await mail(C, u, o.since);
                out.sent[entry || '(blank)'] = o;
                log(`[letters ${stage}] ${entry || '(blank)'} -> ${o.mail && (o.mail.subject || o.mail.none)} | same page ${o.samePage && o.samePage.rows.length} | ${JSON.stringify(o.notices)}`);
            }
            const after = await open(k, C, s, stage, `${b}-reloaded`); out.reloaded = after; out.windows = [];
            for (let i = 0; i < after.discussions.rows.length; i++) out.windows.push(await discussion(k, i, i < 2 ? `${b}-discussion-${i}` : null));
            out.log = await activity(k, `${b}-log`, true);
            return out;
        });
        // The list on the same page, away to another entry and back, with no reload.
        await k.step('same page, entry left and opened again', async () => {
            const [key, stage] = LETTER_STAGES[0]; const s = C.s[key]; await open(k, C, s, stage); const before = (await discussions(k.page)).rows.length;
            const o = await notify(k, C, 'au', {text: 'Hello again from K3'}); const r = {before, samePage: o.samePage.rows.length}; await sleep(6000); r.sixSecondsLater = (await discussions(k.page)).rows.length;
            const item = (n) => wf(k.page).locator('nav, [data-cy="workflow-menu"], aside').getByText(n, {exact: true}).first();
            await item('Metadata').click(); await sleep(2000); await idle(k.page); await item(stage).click(); await sleep(2500); await idle(k.page); await k.snap('left-and-back'); r.leftAndBack = (await discussions(k.page) || {rows: []}).rows.length;
            r.reloaded = (await open(k, C, s, stage)).discussions.rows.length; return r;
        });
        // A context with no initials.
        for (const [key, stage, entry, u, role] of isOPS ? [['S', 'Production', LETTER, 's1', SE]] : [['C', 'Copyediting', 'Request Copyedit', 'ce', 'Copyeditor'], ['P', 'Production', 'Ready for Production', 'le', 'Layout Editor']]) await k.step(`no initials ${entry}`, async () => {
            const N = sc.N; await k.as(N, 'mgr'); await open(k, N, N.s[key], stage); const o = await assign(k, N, u, role, {template: entry}); o.mail = await mail(N, u, o.since); o.reloaded = (await open(k, N, N.s[key], stage, `no-initials-${slug(entry)}`)).discussions; return o;
        });
    });

    await part('recv', async (k) => {
        const who = ['s1', 's2', ...(isOPS ? [] : ['s3', 's4', 'ce', 'le']), ...(isOMP ? ['ix', 's5'] : []), 'au'];
        for (const u of who) await k.step(u, () => tasks(k, sc.M, u, `tasks-${u}`));
    });

    // ------------------------------------------------------------------------------------------------ levels
    await part('levels', async (k) => {
        const C = sc.M;
        const people = isOPS ? ['mgr', 'admin', 'se'] : ['mgr', 'admin', 'ed', 'pe', 'se', ...(isOJS ? ['ge'] : []), 'fc', 'ce', 'le'];
        const where = isOPS ? [['Ends', 'Production']] : [['Lv', 'Submission'], ['I', 'Internal Review'], ['Lv', 'Review'], ['Lv', 'Copyediting'], ['LvP', 'Production']].filter(([, x]) => isOMP || x !== 'Internal Review');
        for (const u of people) for (const [key, stage] of where) {
            if ((u === 'ce' || u === 'fc') && key === 'LvP') continue; if (u === 'le' && key !== 'LvP') continue; if (key === 'I' && ['fc', 'ce', 'ge'].includes(u)) continue;
            await k.step(`${u} ${stage}`, async () => {
                await k.as(C, u); const s = C.s[key]; const lab = `${u}-${slug(stage)}`; const st = await open(k, C, s, stage, lab); const o = {rows: st.rows};
                const err = k.page.getByRole('dialog', {name: 'Error', exact: true}); if (await err.count()) { o.error = flat(await err.last().innerText()); return o; }
                const a = panel(k.page).getByRole('button', {name: 'Assign', exact: true}); o.assignOffered = await a.count();
                const readIn = async (win, l) => { const r = {list: await options(win), fills: {}}; for (const e of r.list.filter(Boolean)) { await choose(k.page, win, e); const b = await readBox(k.page, win); r.fills[e] = {start: flat(b.shown, 60), end: flat(b.shown.slice(-80))}; } await k.snap(`${lab}-${l}`); return r; };
                if (o.assignOffered) { const win = await openAssign(k); o.assign = await readIn(win, 'assign'); await cancelAssign(k, win); await open(k, C, s, stage); }
                const n = await openNotify(k, u === 'se' ? C.u.au : C.u.se); o.menu = n.menu; if (n.win) { o.notify = await readIn(n.win, 'notify'); await closeWin(k, n.win); }
                log(`[levels ${u} ${stage}] assign ${JSON.stringify(o.assign && o.assign.list)} notify ${JSON.stringify(o.notify && o.notify.list)}`); return o;
            });
        }
    });

    // ------------------------------------------------------------------------------------------------ ends
    await part('ends', async (k) => {
        const C = sc.M, s = C.s.Ends, st = isOPS ? 'Production' : 'Submission'; const fresh = () => open(k, C, s, st);
        const run = (label, f) => k.step(label, async () => { const o = await f(); log(`[ends ${label}]`, flat(JSON.stringify({m: o.mail && (o.mail.subject || o.mail.none), n: o.notices, c: o.closed}), 400)); return o; });
        for (const [u, box] of [['nt1', 'notificationNewQuery'], ['nt2', 'emailNotificationNewQuery']]) await k.step(`prefs ${u}`, async () => {
            await k.as(C, u); const go = async () => { await k.page.goto(url(k, C, '/user/profile/notificationSettings')); await k.page.locator('form#notificationSettingsForm').waitFor({timeout: T}); await idle(k.page); };
            await go(); const b = k.page.locator(`#${box}`); const before = await b.isChecked(); if (u === 'nt1') await b.uncheck(); else await b.check();
            const row = flat(await b.evaluate((e) => (e.closest('.section') || e.parentElement.parentElement).innerText)); const w = k.page.waitForResponse((r) => r.request().method() === 'POST', {timeout: T}); await k.page.locator('form#notificationSettingsForm').getByRole('button', {name: 'Save', exact: true}).click(); await w; await idle(k.page);
            await go(); await k.snap(`prefs-${u}`); return {row, before, after: await k.page.locator(`#${box}`).isChecked()};
        });
        await k.as(C, 'mgr');
        await run('assign typed over', async () => { await fresh(); return assign(k, C, 's1', SE, {template: LETTER, text: 'K3 own words', label: 'typed-over'}).then(async (o) => ({...o, mail: await mail(C, 's1', o.since)})); });
        await run('assign blank again', async () => { await fresh(); return assign(k, C, 's2', SE, {template: LETTER, blankAgain: true, label: 'blank-again'}).then(async (o) => ({...o, mail: await mail(C, 's2', o.since)})); });
        await run('notify blank again', async () => { await fresh(); return notify(k, C, 'au', {template: LETTER, blankAgain: true, label: 'notify-blank-again'}).then(async (o) => ({...o, mail: await mail(C, 'au', o.since)})); });
        await run('notify untouched', async () => { await fresh(); return notify(k, C, 'au', {text: 'K3 hello', label: 'notify-untouched'}).then(async (o) => ({...o, mail: await mail(C, 'au', o.since)})); });
        await run('notify letter', async () => { await fresh(); return notify(k, C, 's1', {template: LETTER, label: 'notify-letter'}).then(async (o) => ({...o, mail: await mail(C, 's1', o.since)})); });
        await run('assign emptied', async () => { await fresh(); const o = await assign(k, C, 's3', SE, {template: LETTER, clear: true, label: 'emptied'}); return {...o, mails: await noMail(C, 's3', o.since)}; });
        await run('assign spaces', async () => { await fresh(); const o = await assign(k, C, 's4', SE, {text: '   ', label: 'spaces'}); return {...o, mails: await noMail(C, 's4', o.since)}; });
        await run('assign nt1', async () => { await fresh(); const o = await assign(k, C, 'nt1', SE, {text: 'K3 to nt1', label: 'nt1'}); return {...o, mails: await noMail(C, 'nt1', o.since)}; });
        await run('assign nt2', async () => { await fresh(); return assign(k, C, 'nt2', SE, {text: 'K3 to nt2', label: 'nt2'}).then(async (o) => ({...o, mail: await mail(C, 'nt2', o.since)})); });
        await k.step('list and log', async () => { const a = await open(k, C, s, st, 'reloaded'); const w = []; for (let i = 0; i < a.discussions.rows.length; i++) w.push(await discussion(k, i)); return {list: a.discussions, windows: w, log: (await activity(k, 'log')).rows}; });
        // Senders with no signature: the assigned Section Editor, then an assistant.
        await k.as(C, 'se');
        await run('se no signature', async () => { await fresh(); return assign(k, C, 's5', SE, {template: LETTER, label: 'se-letter'}).then(async (o) => ({...o, mail: await mail(C, 's5', o.since)})); });
        if (!isOPS) {
            await run('se request copyedit', async () => { await open(k, C, C.s.Lv, 'Copyediting'); return notify(k, C, 'ce', {template: 'Request Copyedit', label: 'se-request'}).then(async (o) => ({...o, mail: await mail(C, 'ce', o.since)})); });
            await k.as(C, 'ce');
            await run('assistant notify', async () => { await open(k, C, C.s.Lv, 'Copyediting'); const o = await notify(k, C, 'se', {template: 'Request Copyedit', label: 'ce-request'}); o.mail = await mail(C, 'se', o.since); o.reloaded = await open(k, C, C.s.Lv, 'Copyediting', 'ce-reloaded'); return o; });
            await k.as(C, 'mgr'); await k.step('assistant in the log', async () => { await open(k, C, C.s.Lv, 'Copyediting', 'lv-mgr'); return (await activity(k, 'lv-log')).rows; });
        }
        for (const u of ['s1', 's2', 's3', 's4', 'nt1', 'nt2', ...(isOPS ? [] : ['se'])]) await k.step(`tasks ${u}`, () => tasks(k, C, u, `tasks-${u}`));
    });

    // ------------------------------------------------------------------------------------------------ notice
    if (!isOPS) await part('notice', async (k) => {
        const C = sc.M;
        const both = async (s, stage, label) => { const o = {}; for (const u of ['se', 'mgr']) { await k.as(C, u); o[u] = (await open(k, C, s, stage, `${label}-${u}`)).notice; } await k.as(C, 'se'); await open(k, C, s, stage); return o; };
        for (const [stage, x, role, one, two, letter] of [['Copyediting', 'C', 'Copyeditor', 'ce', 'ce2', 'Request Copyedit'], ['Production', 'P', 'Layout Editor', 'le', 'le2', 'Ready for Production']]) {
            await k.step(`${stage}: plain, then a typed message to them`, async () => { const s = C.s[`${x}1`], l = `${x}1`; const o = {before: await both(s, stage, `${l}-before`)}; const a = await assign(k, C, one, role, {}); o.plainSamePage = a.noticeBox; o.plain = await both(s, stage, `${l}-plain`); const n = await notify(k, C, one, {text: 'K3 please start'}); o.messageSamePage = n.noticeBox; o.message = await both(s, stage, `${l}-message`); return o; });
            await k.step(`${stage}: a typed message to the Author, nobody assigned`, async () => { const s = C.s[`${x}2`]; const n = await notify2(s, 'au'); return n; async function notify2(sub, u) { const o = {before: await both(sub, stage, `${x}2-before`)}; const r = await notify(k, C, u, {text: 'K3 for your information'}); o.samePage = r.noticeBox; o.after = await both(sub, stage, `${x}2-after`); return o; } });
            await k.step(`${stage}: assigned with "${letter}"`, async () => { const s = C.s[`${x}3`]; const o = {before: await both(s, stage, `${x}3-before`)}; const a = await assign(k, C, two, role, {template: letter}); o.samePage = a.noticeBox; o.after = await both(s, stage, `${x}3-after`); return o; });
        }
    });

    // ------------------------------------------------------------------------------------------------ tpl
    await part('tpl', async (k) => {
        const C = sc.E, s = C.s.S, st = isOPS ? 'Production' : 'Submission', page = k.page; const E = new ManageEmailsPage(page, C.path);
        E.url = () => url(k, C, '/en/management/settings/manageEmails');
        E.goto = async () => { await page.goto('about:blank'); await page.goto(E.url()); await E.waitForList(); await idle(page); };
        const ADDED = 'K3 Added letter';
        const lists = async (label, copy) => {
            const o = {}; const cs = copy && !isOPS ? C.s.C : s, stage = copy && !isOPS ? 'Copyediting' : st;
            for (const u of ['mgr', 'se', ...(copy && !isOPS ? ['ce'] : [])]) { await k.as(C, u); await open(k, C, cs, stage); o[u] = {}; if (await panel(page).getByRole('button', {name: 'Assign', exact: true}).count()) { const w = await openAssign(k); o[u].assign = await options(w); if (o[u].assign.includes(ADDED)) { o[u].fill = await choose(page, w, ADDED); o[u].box = await readBox(page, w); } await k.snap(`${label}-${u}-assign`); await cancelAssign(k, w); await open(k, C, cs, stage); } const n = await openNotify(k, u === 'se' ? C.u.au : C.u.se); if (n.win) { o[u].notify = await options(n.win); if (o[u].notify.includes(ADDED)) { await choose(page, n.win, ADDED); o[u].notifyBox = await readBox(page, n.win); } await closeWin(k, n.win); } }
            await k.as(C, 'mgr'); return o;
        };
        const windowRows = async (name, label) => { await E.goto(); const {window} = await E.openEmail(name); await idle(page); await k.snap(label); return {window, rows: await E.templateRowsRead(window), paragraphs: await E.windowParagraphs(window)}; };
        await k.as(C, 'mgr');
        await k.step('own signature', async () => { const W = new WorkflowEmailsSettingsPage(page, C.path); await page.goto(url(k, C, '/en/management/settings/workflow')); await idle(page); await W.openTab(); const before = await W.signatureHtml(); const link = W.manageEmailsLink(); const o = {before, link: flat(await link.innerText())}; await W.typeSignature('K3 press office'); await W.save(); await k.snap('signature-saved'); await open(k, C, s, st); const a = await assign(k, C, 's1', SE, {template: LETTER, label: 'own-signature'}); o.box = a.box; o.mail = await mail(C, 's1', a.since); return o; });
        await k.step('way in', async () => { await page.goto(url(k, C, '/en/management/settings/workflow')); await idle(page); await page.locator('#emails-button').click(); await sleep(800); await page.locator('#emails').getByRole('link', {name: 'Add and edit templates', exact: true}).click(); await E.waitForList(); await idle(page); await k.snap('manage-emails'); return {url: page.url().replace(/^.*index\.php/, ''), rows: (await E.rowsRead()).filter((r) => /discussion/i.test(JSON.stringify(r)))}; });
        for (const n of isOPS ? [D1] : ['Discussion (Submission)', 'Discussion (Review)', 'Discussion (Copyediting)', 'Discussion (Production)']) await k.step(`window ${n}`, async () => { const {rows, paragraphs} = await windowRows(n, `window-${slug(n)}`); return {rows, paragraphs}; });
        const form = async () => (await E.templateWindow().locator('.pkpFormField').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 200)))).filter(Boolean);
        const add = (mail_) => async () => { const {window} = await windowRows(mail_, `add-${slug(mail_)}-before`); await E.openAddTemplate(window); const o = {title: flat(await E.templateWindow().locator('h2, h1').first().innerText().catch(() => '')), fields: await form()}; await E.nameBox().fill(ADDED); await E.subjectBox().fill('K3 added subject'); await E.typeBody('K3 added text.'); await k.snap(`add-${slug(mail_)}-form`); const r = await E.pressTemplateSave(); o.status = r.status; o.saved = await r.sawSaved(); await sleep(2000); await idle(page); await k.snap(`add-${slug(mail_)}-saved`); o.rows = await E.templateRowsRead(window); return o; };
        await k.step('add', add(D1)); await k.step('lists with it', () => lists('added'));
        if (!isOPS) { await k.step('add copyediting', add('Discussion (Copyediting)')); await k.step('copyediting lists with it', () => lists('added-copy', true)); }
        await k.step('send added', async () => { await open(k, C, s, st); const a = await assign(k, C, 's2', SE, {template: ADDED, label: 'send-added'}); a.mail = await mail(C, 's2', a.since); await open(k, C, s, st); const n = await notify(k, C, 'au', {template: ADDED, label: 'notify-added'}); n.mail = await mail(C, 'au', n.since); return {assign: a, notify: n, list: (await open(k, C, s, st, 'added-list')).discussions}; });
        await k.step('edit letter', async () => { const {window} = await windowRows(D1, 'edit-before'); await E.openTemplate(window, LETTER); const o = {fields: await form()}; await k.snap('edit-letter'); await E.subjectBox().fill('K3 edited subject'); await E.typeBody('K3 edited letter.'); const r = await E.pressTemplateSave(); o.status = r.status; await sleep(2000); await idle(page); o.rows = await E.templateRowsRead(window); await k.snap('edit-letter-saved'); await open(k, C, s, st); const a = await assign(k, C, 's3', SE, {template: LETTER, label: 'send-edited'}); a.mail = await mail(C, 's3', a.since); o.sent = a; return o; });
        await k.step('edit the default', async () => { const {window} = await windowRows(D1, 'edit-default-before'); await E.openTemplate(window, D1); const o = {fields: await form()}; await k.snap('edit-default'); await E.subjectBox().fill('K3 changed default'); const r = await E.pressTemplateSave(); o.status = r.status; await sleep(2000); await idle(page); o.rows = await E.templateRowsRead(window); await k.snap('edit-default-saved'); await open(k, C, s, st); const a = await assign(k, C, 's4', SE, {text: 'K3 hello default', label: 'send-default'}); a.mail = await mail(C, 's4', a.since); o.sent = a; return o; });
        await k.step('remove', async () => { const o = {}; for (const n of [ADDED, LETTER]) { const {window} = await windowRows(D1, `remove-${slug(n)}-before`); await E.rowButton(E.templateRow(window, n), 'Remove').click(); await sleep(800); await k.snap(`remove-${slug(n)}-ask`); const ask = E.confirmation('Remove Template'); o[n] = {ask: flat(await ask.innerText()), buttons: (await ask.getByRole('button').allInnerTexts()).map((x) => flat(x))}; await ask.getByRole('button').filter({hasText: /Remove|Yes|OK/}).last().click(); await sleep(2000); await idle(page); await k.snap(`remove-${slug(n)}-after`); await E.goto(); const w2 = (await E.openEmail(D1)).window; o[n].rows = await E.templateRowsRead(w2); } return o; });
        await k.step('lists without them', () => lists('removed'));
    });

    // ------------------------------------------------------------------------------------------------ tags
    await part('tags', async (k) => {
        const C = sc.E, s = C.s.S, st = isOPS ? 'Production' : 'Submission', page = k.page; const E = new ManageEmailsPage(page, C.path);
        E.url = () => url(k, C, '/en/management/settings/manageEmails');
        const NAMED = 'K3 Named letter'; await k.as(C, 'mgr');
        await k.step('add', async () => {
            await E.goto(); await idle(page); const {window} = await E.openEmail(D1); await E.openAddTemplate(window); await E.nameBox().fill(NAMED); await E.subjectBox().fill('K3 named subject'); await E.typeBody('Dear ');
            const ins = await E.openInsertContent(); const rows = (await E.insertContentRows(ins)).map((r) => `${r.value} | ${r.description}`); await k.snap('insert-content'); await E.insertPlaceholder(ins, '{$recipientName}').catch(() => E.insertPlaceholder(ins, 'recipientName')); await sleep(800);
            const body = await E.bodyHtml(); await k.snap('add-form'); const r = await E.pressTemplateSave(); await sleep(2000); await idle(page); return {rows, body, status: r.status};
        });
        await k.step('assign', async () => { await open(k, C, s, st); const o = await assign(k, C, 's5', SE, {template: NAMED, label: 'assign'}); o.mail = await mail(C, 's5', o.since); return o; });
        await k.step('notify', async () => { await open(k, C, s, st); const o = await notify(k, C, 'au', {template: NAMED, label: 'notify'}); o.mail = await mail(C, 'au', o.since); return o; });
        await k.step('discussions', async () => { const a = await open(k, C, s, st, 'reloaded'); const o = []; for (let i = 0; i < a.discussions.rows.length; i++) if (/named/.test(a.discussions.rows[i][0])) o.push(await discussion(k, i, `discussion-${i}`)); return o; });
        await k.step('tasks', () => tasks(k, C, 's5', 'tasks-s5'));
    });

    // ------------------------------------------------------------------------------------------------ fresh
    await part('fresh', async (k) => {
        const c = tag('u35k3f'), C = {path: c, x: c, u: {}}, page = k.page;
        await k.step('made on screen', async () => {
            await signIn(page, 'admin'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); await page.locator('#contextGridContainer a[id*="createContext"]').first().click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill(`K3 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c);
            await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const st = (await w).status(); await sleep(2500); await idle(page); k.who = null; return st;
        });
        for (const [stage, d] of isOPS ? [['Production', []]] : [['Submission', []], ...(isOMP ? [['Internal Review', ['sendInternalReview']]] : []), ['Review', ['sendExternalReview']], ['Copyediting', ['sendExternalReview', 'accept']], ['Production', ['skipExternalReview', 'sendToProduction']]]) await k.step(stage, async () => {
            const r = await app.api.createSubmission({tag: `${c}${slug(stage).slice(0, 4)}`, context: c, submitter: 'admin', title: `K3 made ${stage}`, ...(d.length ? {decisions: d} : {})}); const s = {id: r.submissionId, rounds: r.reviewRounds || []};
            await k.as(C, 'admin'); await open(k, C, s, stage); const win = await openAssign(k); const o = {list: await options(win), fills: {}}; for (const e of o.list.filter(Boolean)) { await choose(page, win, e); o.fills[e] = flat((await readBox(page, win)).shown.slice(-140)); } await k.snap(`made-${slug(stage)}`); await cancelAssign(k, win); return o;
        });
    });

    // ------------------------------------------------------------------------------------------------ down
    if (PARTS.includes('down')) {
        const own = await ownServer(app, {config: [['email', 'smtp_server', '127.0.0.1'], ['email', 'smtp_port', '1']]});
        try {
            await part('down', async (k) => {
                const C = sc.M, s = C.s.Down, st = isOPS ? 'Production' : 'Submission'; await k.as(C, 'mgr');
                await k.step('notify', async () => { await open(k, C, s, st, 'before'); const o = await notify(k, C, 'au', {text: 'K3 mail is down', label: 'notify'}); o.mails = await noMail(C, 'au', o.since); return o; });
                await k.step('assign', async () => { await open(k, C, s, st); const o = await assign(k, C, 's6', SE, {text: 'K3 mail is down, assign', label: 'assign'}); o.mails = await noMail(C, 's6', o.since); return o; });
                await k.step('after', async () => { const a = await open(k, C, s, st, 'reloaded'); return {discussions: a.discussions, rows: a.rows, log: (await activity(k, 'log', true))}; });
                await k.step('tasks', async () => ({au: await tasks(k, C, 'au', 'tasks-au'), s6: await tasks(k, C, 's6', 'tasks-s6')}));
                await k.step('server log', async () => flat(fs.readFileSync(own.logFile, 'utf8').split('\n').filter((l) => /mail|smtp|connection could not|Transport/i.test(l)).slice(-6).join(' || '), 2500));
            }, own.app);
        } finally { await own.close(); }
    }

    // ------------------------------------------------------------------------------------------------ slow
    await part('slow', async (k) => {
        const C = sc.M, page = k.page, cdp = await k.context.newCDPSession(page); await cdp.send('Network.enable');
        // Chrome's own presets (DevTools, Network throttling).
        const LINK = {ordinary: {latency: 0, downloadThroughput: -1, uploadThroughput: -1}, slow4g: {latency: 562.5, downloadThroughput: 1.6e6 / 8 * 0.9, uploadThroughput: 750e3 / 8 * 0.9}, g3: {latency: 2000, downloadThroughput: 500e3 / 8 * 0.8, uploadThroughput: 500e3 / 8 * 0.8}};
        const set = async (l) => { await cdp.send('Network.setCacheDisabled', {cacheDisabled: l !== 'ordinary'}); await cdp.send('Network.emulateNetworkConditions', {offline: false, ...LINK[l]}); };
        const s = C.s.Ends, st = isOPS ? 'Production' : 'Submission'; await k.as(C, 'mgr');
        const watch = (choice) => page.evaluate(([label]) => new Promise((done) => {
            const t0 = Date.now(), seen = []; let last = null;
            const id = setInterval(() => {
                const sel = [...document.querySelectorAll('select[name="template"]')].filter((x) => x.getClientRects().length).pop(); const ta = sel && sel.closest('form').querySelector('textarea[name="message"]');
                const e = ta && window.tinymce && window.tinymce.get(ta.id); const fr = ta && document.getElementById(`${ta.id}_ifr`); let shown = null; try { shown = fr ? fr.contentDocument.body.innerText.trim().slice(0, 40) : null; } catch (x) { shown = 'unreadable'; }
                const now = JSON.stringify({list: sel ? sel.options[sel.selectedIndex].text.trim() : null, box: fr ? shown : '(no box)', loaded: !!(e && e.initialized)});
                if (now !== last) { seen.push({ms: Date.now() - t0, ...JSON.parse(now)}); last = now; }
                if (Date.now() - t0 > window.__k3for) { clearInterval(id); done(seen); }
            }, 25);
        }), [choice]);
        const one = async (kind, link, delay, entry) => {
            await set('ordinary'); await open(k, C, s, st); await set(link); await page.evaluate(() => { window.__k3for = 1e9; });
            await page.evaluate(() => { window.__k3for = 60000; }); const seen = watch(entry);
            if (kind === 'Assign') await panel(page).getByRole('button', {name: 'Assign', exact: true}).click();
            else { await wf(page).getByRole('button', {name: `${C.u.se} More Actions`, exact: true}).first().click(); await page.getByRole('menuitem', {name: 'Notify', exact: true}).click(); }
            const win = kind === 'Assign' ? assignWin(page) : notifyWin(page);
            // By the list itself: "Assign Participant" shows it before its list of people, which assignWin() waits for.
            const sel = page.locator('select[name="template"]:visible').last(); await sel.waitFor({timeout: 60000});
            if (delay) await sleep(delay); await sel.selectOption({label: entry}); await sleep(10000);
            await page.evaluate(() => { window.__k3for = 0; }); const states = await seen; const end = states[states.length - 1];
            await k.snap(`${slug(kind)}-${link}-${delay}`, states); await set('ordinary'); if (kind === 'Assign') await cancelAssign(k, win); else await closeWin(k, win);
            const from = states.find((x) => x.list === entry), text = states.find((x) => x.list === entry && x.box && x.box !== '(no box)' && x.box !== ''), gone = text && states.find((x) => x.ms > text.ms && x.box === '');
            const r = {listShownAt: (states.find((x) => x.list !== null) || {}).ms, chosenAt: from && from.ms, loadedAt: (states.find((x) => x.loaded) || {}).ms, textAt: text && text.ms, goneAt: gone && gone.ms, end, states};
            log(`[slow ${kind} ${link} +${delay}]`, JSON.stringify({...r, states: undefined})); return r;
        };
        const links = [['slow4g', [0, 400, 800, 1200, 3000]], ['g3', [0, 1200, 3000]], ['ordinary', [0, 1200]]];
        for (const kind of ['Notify', 'Assign']) for (const [link, delays] of links) for (const d of isOJS ? delays : [delays[0], delays[delays.length - 1]]) await k.step(`${kind} ${link} ${d}`, () => one(kind, link, d, LETTER));
        // The loss itself: chosen at once on a slow link, then a person, then "OK".
        const L2 = isOPS ? [s, st, 's7', SE, LETTER] : [C.s.C4, 'Copyediting', 'ce2', 'Copyeditor', 'Request Copyedit'];
        await k.step('OK after the loss', async () => {
            await k.as(C, 'se'); await set('ordinary'); const before = await open(k, C, L2[0], L2[1], 'loss-before'); await set('slow4g'); await panel(page).getByRole('button', {name: 'Assign', exact: true}).click(); const win = assignWin(page); const sel = page.locator('select[name="template"]:visible').last(); await sel.waitFor({timeout: 60000}); await sel.selectOption({label: L2[4]}); await sleep(6000); await set('ordinary');
            const o = {box: await readBox(page, win), chosen: await chosen(win)}; await pick(page, win, L2[3], `${C.x}${L2[2]}`, C.u[L2[2]]); o.boxAtPress = await readBox(page, win); o.chosenAtPress = await chosen(win); await k.snap('loss-filled'); Object.assign(o, await send(k, win, 'OK')); o.mails = await noMail(C, L2[2], o.since); const a = await open(k, C, L2[0], L2[1], 'loss-after'); o.before = before; o.after = a; return o;
        });
    });
});
