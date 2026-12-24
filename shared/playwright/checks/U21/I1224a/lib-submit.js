// U21 claim check I1224a: the submit and cancel helpers of submit.js (never run on its own). Grown from the 3.5 check's K4/lib.js.
const path = require('path');
const {launch, signIn, screen, shot, record, idle, tag} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');

const T = 30_000;
const RUN = process.env.PROBE_RUN || 'r1';
const ROOT = path.resolve(__dirname, '../../../../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const endAnchored = (name) => new RegExp(`${esc(name)}\\s*$`);
const rel = (u) => u.replace(/^https?:\/\/[^/]+/, '');
const RELATION_NONE = 'This preprint has not been published elsewhere.';

function kit(app) {
    const A = app.name;
    const isOJS = A === 'ojs', isOMP = A === 'omp', isOPS = A === 'ops';
    const ED = isOPS ? 'For Readers' : 'For the Editors';
    const FIX = path.join(ROOT, `apps/${A}/playwright/fixtures/files/${isOPS ? 'preprint' : 'article'}.pdf`);
    const user = (t, k, roles, givenName, familyName, extra = {}) => ({username: `${t}${k}`, roles, givenName, familyName, email: `${t}${k}@mail.test`, ...extra});
    async function newContext(k, {users, sections, context = {}, ...extra}) {
        const t = tag(`u21ia${k}`);
        const body = {tag: t, context: {name: `U21 I1224a ${k} ${t}`, contactName: 'Check Contact', contactEmail: `${t}c@mail.test`, ...context}, users: users(t), ...extra};
        if (isOJS) body.sections = sections || [{abbrev: 'ART', title: 'Articles'}];
        if (isOPS) body.sections = sections || [{abbrev: 'PRE', title: 'Preprints', path: 'preprints'}];
        if (isOPS) body.sections = body.sections.map((s) => ({wordCount: 0, ...s})); // the section window stores 0 for an empty limit; with none stored, as a new server's own default section, the workflow's "Title & Abstract" answers 500
        const C = await app.api.createContext(body);
        return {t, ctx: C.path || t};
    }
    async function seed(C, k, submitter, extra = {}) {
        const title = extra.title || `Draft ${k} ${C.t}`;
        const D = await app.api.createSubmission({tag: `${C.t}${k}`, context: C.ctx, submitter, title, submitted: false, ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]}), ...extra});
        return {id: D.submissionId, title};
    }

    // One signed-in browser with everything a line is judged by: writes, dialogs, script errors, answers of 500 and more.
    async function session(username, ctx, part) {
        const {page, close} = await launch(app);
        const S = {page, close, ctx, part, writes: [], dialogs: [], errors: [], n: 0};
        S.attach = (p) => {
            p.on('request', (r) => {
                if (r.method() === 'GET' || !/\/api\/v1\/|\$\$\$call\$\$\$/.test(r.url())) return;
                S.writes.push({at: Date.now(), op: r.headers()['x-http-method-override'] || r.method(), url: rel(r.url()).split('&')[0].replace(/^.*\/api\/v1\//, ''), sent: flat(r.postData(), 300), req: r});
            });
            p.on('response', async (r) => {
                const w = S.writes.find((x) => x.req === r.request());
                if (w) { w.status = r.status(); if (r.status() >= 400) w.body = flat(await r.text().catch(() => null), 500); }
                if (r.status() >= 500) S.errors.push({at: Date.now(), status: r.status(), url: rel(r.url())});
            });
            p.on('pageerror', (e) => S.errors.push({at: Date.now(), script: flat(e.message, 300), url: rel(p.url())}));
            p.on('dialog', async (d) => {
                S.dialogs.push({at: Date.now(), type: d.type(), message: flat(d.message(), 300)});
                if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
            });
        };
        S.attach(page);
        S.since = (t0) => S.writes.filter((w) => w.at >= t0).map((w) => ({afterMs: w.at - t0, op: w.op, url: w.url, status: w.status, sent: w.sent, body: w.body}));
        S.brief = (t0) => S.since(t0).map((w) => `${w.op} ${w.url} ${flat(w.sent, 160) || ''} → ${w.status}${w.body ? ` ${w.body}` : ''}`);
        S.snap = async (name, facts, p = page) => {
            let s;
            try { s = await screen(p); } catch (e) { s = {url: p.url(), error: flat(e.message, 300), text: {}}; }
            if (facts) s.facts = facts;
            const id = `${part}-${String(++S.n).padStart(2, '0')}-${name}`;
            record(id, s);
            await shot(p, id).catch(() => {});
            return {id, s};
        };
        S.url = (p) => app.url(`/index.php/${ctx}${p}`);
        S.wizard = (id, hash = '') => S.url(`/submission?id=${id}${hash}`);
        await signIn(page, username, {contextPath: ctx});
        await idle(page).catch(() => {});
        return S;
    }

    // ---- the wizard
    const cur = (p) => p.locator('.pkpSteps__step__label--current');
    const curStep = async (p) => flat(await cur(p).innerText().catch(() => ''), 80).replace(/^\d+\s*/, '');
    const footer = (p) => p.locator('.submissionWizard__footer');
    const lastSaved = async (p) => flat(await p.locator('.submissionWizard__lastSaved').innerText().catch(() => null), 120);
    // "1 Details*" = the open step, "[Details]" = can be pressed, "Review" = plain text
    const rail = (p) => p.locator('.pkpSteps__step__label').evaluateAll((els) => els.map((e) => {
        const x = e.textContent.replace(/\s+/g, ' ').trim();
        return `${e.tagName === 'BUTTON' ? `[${x}]` : x}${e.classList.contains('pkpSteps__step__label--current') ? '*' : ''}`;
    }));
    async function loaded(p) {
        await p.locator('.pkpSteps').waitFor({timeout: T});
        await idle(p).catch(() => {});
        await sleep(400);
        return where(p);
    }
    async function where(p) {
        return {step: await curStep(p), url: rel(p.url()), tab: await p.title(), rail: await rail(p), back: await footer(p).getByRole('button', {name: 'Back', exact: true}).count()};
    }
    async function open(S, id, hash = '', p = S.page) {
        await p.goto('about:blank');
        await p.goto(S.wizard(id, hash));
        return loaded(p);
    }
    async function pressTo(p, button, label) {
        for (let i = 0; ; i++) {
            await button.click({timeout: 10_000});
            try { await cur(p).filter({hasText: endAnchored(label)}).waitFor({timeout: 6000}); break; } catch (e) { if (i >= 2) throw e; }
        }
        if (label === 'Review') await p.locator('.submissionWizard__loadingReview').waitFor({state: 'hidden', timeout: T}).catch(() => {});
        await idle(p).catch(() => {});
    }
    async function nextLabel(p) {
        const labels = (await p.locator('.pkpSteps__step__label').evaluateAll((els) => els.map((e) => [e.textContent.replace(/\s+/g, ' ').trim().replace(/^\d+\s*/, ''), e.classList.contains('pkpSteps__step__label--current')])));
        const i = labels.findIndex((l) => l[1]);
        return labels[i + 1] && labels[i + 1][0];
    }
    async function next(p) {
        const label = await nextLabel(p);
        await pressTo(p, footer(p).getByRole('button', {name: 'Continue', exact: true}), label);
        return label;
    }
    async function goOn(p, label) { for (let i = 0; i < 8 && (await curStep(p)) !== label; i++) await next(p); if ((await curStep(p)) !== label) throw new Error(`never reached ${label}`); }
    const railTo = async (p, label) => { // a row too narrow for its steps is folded: "Show all steps" first
        const hidden = () => p.locator('.pkpSteps--collapsed li').filter({hasText: endAnchored(label)}).first().evaluate((li) => li.classList.contains('-screenReader') || !!li.closest('.-screenReader'), null, {timeout: 500}).catch(() => false);
        for (let i = 0; i < 3 && (await hidden()); i++) { await p.locator('.pkpSteps__controls button').first().focus(); await p.keyboard.press('Enter'); await sleep(500); }
        return pressRail(p, label);
    };
    const pressRail = (p, label) => pressTo(p, p.locator('button.pkpSteps__step__label').filter({hasText: endAnchored(label)}).first(), label);
    const backTo = (p, label) => pressTo(p, footer(p).getByRole('button', {name: 'Back', exact: true}), label);

    async function readReview(p) {
        return p.evaluate(() => {
            const fold = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const banner = document.querySelector('.submissionWizard__review_errors');
            return {
                banner: banner ? fold(banner.innerText) : null,
                panels: [...document.querySelectorAll('.submissionWizard__reviewPanel')].map((x) => ({
                    name: fold((x.querySelector('h3') || {}).innerText),
                    items: [...x.querySelectorAll('h4')].map((h) => fold(h.innerText)),
                    text: fold(x.innerText).slice(0, 900),
                    problems: [...x.querySelectorAll('.pkpNotification')].map((n) => fold(n.innerText)),
                })),
                submit: [...document.querySelectorAll('.submissionWizard__footer button')].filter((b) => /^Submit$/.test(fold(b.innerText))).map((b) => ({disabled: b.disabled})),
            };
        });
    }

    async function typeRich(p, id, text) {
        await p.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
        await waitForEditorReady(p, id);
        await p.frameLocator(`#${id}_ifr`).locator('body').click();
        await p.keyboard.press('Control+A');
        await p.keyboard.press('Delete');
        if (text) await p.keyboard.type(text);
    }
    const richValue = (p, id) => p.evaluate((i) => (window.tinymce && window.tinymce.get(i) ? window.tinymce.get(i).getContent({format: 'text'}) : null), id).catch(() => null);
    const TITLE = (loc = 'en') => `titleAbstract-title-control-${loc}`;
    const ABSTRACT = (loc = 'en') => `titleAbstract-abstract-control-${loc}`;
    const COMMENTS = 'commentsForTheEditors-commentsForTheEditors-control';

    // "Make a Submission": what it offers; the title typed, every group answered, "Begin Submission" pressed.
    async function start(S, title, {role = null, name = 'start', begin = true} = {}) {
        const p = S.page;
        await p.goto(S.url('/submission'));
        await idle(p).catch(() => {});
        const o = {url: rel(p.url()), h1: flat(await p.locator('h1').first().innerText().catch(() => null), 120)};
        o.radios = await p.getByRole('radio').evaluateAll((els) => els.map((e) => ({group: e.name, label: (e.labels && e.labels[0] ? e.labels[0].innerText : '').trim(), checked: e.checked, value: e.value})));
        o.snap = (await S.snap(name, null)).id;
        if (!begin) return o;
        await typeRich(p, 'startSubmission-title-control', title);
        for (const box of [p.getByRole('checkbox', {name: /meets all of these requirements/}), p.getByRole('checkbox', {name: /agree to have my data collected/})]) if (await box.count()) await box.check();
        if (role) await p.locator(`input[type=radio][name="userGroupId"][value="${o.radios.find((r) => r.group === 'userGroupId' && role.test(r.label)).value}"]`).check();
        for (const g of [...new Set(o.radios.map((r) => r.group))]) if (!o.radios.some((r) => r.group === g && r.checked) && !(role && g === 'userGroupId')) await p.locator(`input[type=radio][name="${g}"]`).first().check();
        const posted = p.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/submissions(\?|$)/.test(r.url()), {timeout: T});
        await p.getByRole('button', {name: 'Begin Submission'}).click();
        const r = await posted;
        const j = await r.json().catch(() => null);
        o.answer = {status: r.status(), id: j && j.id, dateSubmitted: j && j.dateSubmitted, submissionProgress: j && j.submissionProgress};
        await p.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000});
        o.landedAt = Date.now();
        o.id = Number(new URL(p.url()).searchParams.get('id'));
        return o;
    }

    // ---- files
    async function uploadFile(p) {
        await p.locator('.submissionFilesListPanel input[type="file"]').first().setInputFiles(FIX);
        const ask = p.locator('.listPanel--submissionFiles__setGenre');
        await ask.first().waitFor({timeout: T});
        const o = {asks: flat(await ask.first().innerText(), 400)};
        await ask.getByRole('button', {name: isOMP ? 'Book Manuscript' : 'Article Text', exact: true}).click();
        await p.locator('.listPanel--submissionFiles__itemGenre').first().waitFor({timeout: T});
        await idle(p).catch(() => {});
        o.row = flat(await p.locator('.listPanel__item--submissionFile').first().innerText().catch(() => null), 200);
        return o;
    }
    // the abstract, typed on "Details" where the app asks for one and it is empty
    async function abstractIfEmpty(p) {
        if (!(await p.locator(`#${ABSTRACT()}_ifr`).count())) return;
        await waitForEditorReady(p, ABSTRACT()).catch(() => {});
        if (!flat(await richValue(p, ABSTRACT()))) await typeRich(p, ABSTRACT(), 'An abstract typed by the check.');
    }
    // the footer's buttons and status line, any open window, the banner and the problems flagged on the panels
    async function state(p) {
        const r = await readReview(p).catch(() => ({}));
        const f = await p.evaluate(() => {
            const fold = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
            return {
                url: location.pathname.replace(/^.*index\.php/, '') + location.search + location.hash,
                h1: fold((document.querySelector('h1') || {}).innerText),
                footer: [...document.querySelectorAll('.submissionWizard__footer button')].map((b) => `${fold(b.innerText)}${b.disabled ? ' (disabled)' : ''}`),
                status: fold((document.querySelector('.submissionWizard__lastSaved') || {}).innerText),
                windows: [...document.querySelectorAll('[role="dialog"]')].filter((d) => vis(d) && fold(d.innerText)).map((d) => fold(d.innerText).slice(0, 500)),
                notices: [...document.querySelectorAll('.app__notifications .pkpNotification')].map((n) => fold(n.innerText)),
            };
        });
        const onReview = (r.panels || []).length && (await curStep(p)) === 'Review';
        return {...f, step: await curStep(p), banner: onReview ? r.banner : undefined, flagged: onReview ? r.panels.filter((x) => x.problems.length).map((x) => ({panel: x.name, problems: x.problems})) : undefined, submit: onReview ? r.submit : undefined};
    }
    const submitButton = (p) => footer(p).getByRole('button', {name: 'Submit', exact: true});
    const confirmDialog = (p) => p.getByRole('dialog').filter({has: p.getByRole('button', {name: 'Submit', exact: true})}).last();
    // "Submit", its question, "Submit" there; what the screen holds at once and, when it did not complete, 10 s later
    async function pressSubmit(S, name, {dbl = false} = {}) {
        const p = S.page, o = {t0: new Date()};
        const t0 = Date.now();
        await submitButton(p).click({timeout: 15_000});
        const d = confirmDialog(p);
        await d.waitFor({timeout: 15_000});
        o.question = flat(await d.innerText(), 600);
        const b = d.getByRole('button', {name: 'Submit', exact: true});
        if (dbl) await b.dblclick(); else await b.click();
        o.complete = await p.getByRole('heading', {name: 'Submission complete'}).waitFor({timeout: 12_000}).then(() => true).catch(() => false);
        await idle(p).catch(() => {});
        o.at = await state(p);
        o.snap = (await S.snap(`${name}-pressed`, o.at)).id;
        o.text = o.complete ? flat(await p.locator('main').first().innerText().catch(() => null), 800) : undefined;
        if (!o.complete) { await sleep(10_000); o.later = await state(p); await S.snap(`${name}-10s`, o.later); }
        o.sent = S.brief(t0);
        o.browserDialogs = S.dialogs.filter((x) => x.at >= t0);
        o.crashes = S.errors.filter((x) => x.at >= t0);
        return o;
    }
    async function openAt(S, id, label = 'Review') { // the wizard's address, "Continue" to the step
        const w = await open(S, id);
        if (label) { const r = await toReview2(S.page, label); return {...w, path: r}; }
        return w;
    }
    async function toReview2(p, label) {
        const path = [];
        for (let i = 0; i < 8; i++) {
            const c = await curStep(p); path.push(c);
            if (c === label) return path;
            if (c === 'Details') await abstractIfEmpty(p);
            if (c === 'For Readers') { const r = p.getByRole('radio', {name: RELATION_NONE, exact: true}); if (await r.count()) { await r.check(); await sleep(300); } }
            await next(p);
        }
        throw new Error(`never reached ${label}: ${path}`);
    }
    // the page an address answers with
    async function visit(S, url, name) {
        const p = S.page;
        await p.goto('about:blank');
        const r = await p.goto(url).catch((e) => ({status: () => flat(e.message, 200)}));
        await idle(p).catch(() => {}); await sleep(800);
        const {id, s} = await S.snap(name);
        return {status: r && r.status(), url: rel(p.url()), title: await p.title(), snap: id, text: flat((s.text && (s.text.main || s.text.body)) || await p.locator('body').innerText().catch(() => ''), 900), dialog: flat(s.text && s.text.dialog, 400),
            links: await p.locator('main').first().locator('a').evaluateAll((els) => els.map((a) => `${a.innerText.replace(/\s+/g, ' ').trim()} → ${(a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')}`).slice(0, 12)).catch(() => []), cancel: await p.locator('#cancelSubmission').count(), designed: await p.locator('.pkp_structure_page, .pkp_structure_head, #app, .app').count()};
    }
    async function mails(to, since) {
        const res = await app.mail._search({to, since});
        const out = [];
        for (const m of (res.messages || []).slice().reverse()) out.push({subject: m.Subject, from: m.From && m.From.Address, opens: flat((await app.mail.fullMessage(m.ID)).Text, 160)});
        return out;
    }
    return {toReview2, state, submitButton, confirmDialog, pressSubmit, openAt, visit, mails, A, isOJS, isOMP, isOPS, ED, FIX, user, newContext, seed, session, cur, curStep, footer, lastSaved, rail, loaded, where, open, next, goOn, railTo, backTo,
        readReview, typeRich, richValue, TITLE, ABSTRACT, COMMENTS, start, uploadFile, abstractIfEmpty};
}
module.exports = {kit, T, RUN, sleep, flat, esc, rel, endAnchored, waitForEditorReady, RELATION_NONE};
