// U21 claim check I1224a: the wizard helpers of i1224a.js (never run on its own). Grown from the 3.5 check's K3/lib.js; on
// `main` a draft opens on "Upload Files", so open() goes on to "Details" unless a window is up.
const path = require('path');
const {launch, signIn, screen, shot, record, idle, tag} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const endAnchored = (name) => new RegExp(`${esc(name)}\\s*$`);
const rel = (u) => u.replace(/^https?:\/\/[^/]+/, '');
const RELATION_NONE = 'This preprint has not been published elsewhere.';
const RELATION_PUBLISHED = 'This preprint has been published elsewhere.';
const TITLE = 'titleAbstract-title-control-en';
const ABSTRACT = 'titleAbstract-abstract-control-en';
const COMMENTS = 'commentsForTheEditors-commentsForTheEditors-control';

// Init script: the page load's own time, and every change of the footer's status text with its time.
function watchPage() {
    window.__wizard = {load: Date.now(), footer: []};
    let last = null;
    const read = () => {
        const el = document.querySelector('.submissionWizard__lastSaved');
        const t = el ? el.textContent.replace(/\s+/g, ' ').trim() : null;
        if (t !== last) { last = t; window.__wizard.footer.push({at: Date.now(), text: t}); }
    };
    const start = () => new MutationObserver(read).observe(document.body, {subtree: true, childList: true, characterData: true});
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
}

function kit(app) {
    const A = app.name;
    const isOJS = A === 'ojs', isOMP = A === 'omp', isOPS = A === 'ops';
    const ED = isOPS ? 'For Readers' : 'For the Editors';
    const user = (t, k, roles, givenName, familyName, extra = {}) => ({username: `${t}${k}`, roles, givenName, familyName, email: `${t}${k}@mail.test`, ...extra});
    const basicUsers = (t) => [user(t, 'au', ['author'], 'Ada', 'Author'), user(t, 'mg', ['manager'], 'Mona', 'Manager')];

    async function newContext(k, {users = basicUsers, sections, context = {}, ...extra} = {}) {
        const t = tag(`u21ia${k}`);
        const body = {tag: t, context: {name: `U21 I1224a ${k} ${t}`, contactName: 'Check Contact', contactEmail: `${t}c@mail.test`, ...context}, users: users(t), ...extra};
        if (isOJS) body.sections = sections || [{abbrev: 'ART', title: 'Articles'}];
        if (isOPS) body.sections = (sections || [{abbrev: 'PRE', title: 'Preprints', path: 'preprints'}]).map((s) => ({wordCount: 0, ...s}));
        const C = await app.api.createContext(body);
        return {t, ctx: C.path || t, response: C};
    }
    async function seed(C, k, submitter, extra = {}) {
        const title = extra.title || `Draft ${k} ${C.t}`;
        const files = isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]};
        const D = await app.api.createSubmission({tag: `${C.t}${k}`, context: C.ctx, submitter, title, submitted: false, ...files, ...extra});
        return {id: D.submissionId, title};
    }

    // One signed-in browser: every write with its answer, failed requests, browser dialogs, script errors, footer changes.
    async function session(username, ctx, part) {
        const {page, close} = await launch(app);
        const S = {page, close, ctx, part, writes: [], dialogs: [], errors: [], footer: [], n: 0};
        await page.context().addInitScript(watchPage);
        const seen = new WeakSet();
        S.attach = (p) => {
            if (seen.has(p)) return;
            seen.add(p);
            p.on('request', (r) => {
                if (r.method() === 'GET' || !/\/api\/v1\//.test(r.url()) || /_test\//.test(r.url())) return;
                let sent = r.postData();
                try { sent = decodeURIComponent((sent || '').replace(/\+/g, ' ')); } catch (e) { /* as sent */ }
                S.writes.push({at: Date.now(), op: r.headers()['x-http-method-override'] || r.method(), url: rel(r.url()).replace(/^.*\/api\/v1\//, ''), sent: flat(sent, 700), req: r});
            });
            p.on('response', async (r) => {
                const w = S.writes.find((x) => x.req === r.request());
                if (w) { w.status = r.status(); w.doneAt = Date.now(); if (r.status() >= 400) w.body = flat(await r.text().catch(() => null), 400); }
                if (r.status() >= 500) S.errors.push({at: Date.now(), status: r.status(), url: rel(r.url())});
            });
            p.on('requestfailed', (r) => { const w = S.writes.find((x) => x.req === r); if (w) { w.status = 0; w.doneAt = Date.now(); w.failure = r.failure() && r.failure().errorText; } });
            p.on('pageerror', (e) => S.errors.push({at: Date.now(), script: flat(e.message, 300), url: rel(p.url())}));
            p.on('dialog', async (d) => {
                S.dialogs.push({at: Date.now(), type: d.type(), message: flat(d.message(), 300)});
                if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
            });
        };
        S.attach(page);
        // the writes since t0, in seconds from t0
        S.since = (t0, n = 700) => S.writes.filter((w) => w.at >= t0).map((w) => ({s: Math.round((w.at - t0) / 100) / 10, op: w.op, url: w.url, status: w.status, sent: flat(w.sent, n), body: w.body, failure: w.failure}));
        S.brief = (t0) => S.since(t0, 160).map((w) => `${w.s}s ${w.op} ${w.url} → ${w.status}${w.body ? ` ${w.body}` : ''}`);
        S.errorsSince = (t0) => S.errors.filter((e) => e.at >= t0).map((e) => ({s: Math.round((e.at - t0) / 100) / 10, ...e, at: undefined}));
        S.snap = async (name, facts, p = S.page) => {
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
    const curStep = async (p) => flat(await cur(p).innerText({timeout: 5000}).catch(() => ''), 80).replace(/^\d+\s*/, '');
    const footer = (p) => p.locator('.submissionWizard__footer');
    const lastSaved = async (p) => flat(await p.locator('.submissionWizard__lastSaved').innerText({timeout: 3000}).catch(() => null), 120);
    const loadedAt = (p) => p.evaluate(() => window.__wizard.load);
    const footerLog = (p, t0) => p.evaluate(() => window.__wizard.footer).then((l) => l.map((x) => `${Math.round((x.at - t0) / 100) / 10}s ${x.text}`)).catch(() => null);
    async function loaded(p) {
        await p.locator('.pkpSteps').waitFor({timeout: T});
        await idle(p).catch(() => {});
        await sleep(400);
    }
    async function open(S, id, hash = '', p = S.page) {
        if (p.url() !== 'about:blank') await p.goto('about:blank');
        await p.goto(S.wizard(id, hash));
        await loaded(p);
        const t0 = await loadedAt(p);
        if (!hash) await toDetails(p);
        return t0;
    }
    // "Details" as the author reaches it; left alone while "Unsaved Changes" is up
    async function toDetails(p) {
        if (await unsaved(p).isVisible().catch(() => false)) return;
        if ((await curStep(p)) === 'Upload Files') await goOn(p, 'Details');
    }
    async function pressTo(p, button, label, {settle = true} = {}) {
        const t0 = Date.now();
        for (let i = 0; ; i++) {
            await button.click({timeout: 10_000});
            try { await cur(p).filter({hasText: endAnchored(label)}).waitFor({timeout: 6000}); break; } catch (e) { if (i >= 2) throw e; }
        }
        if (settle) await idle(p).catch(() => {});
        return t0;
    }
    async function nextLabel(p) {
        const labels = await p.locator('.pkpSteps__step__label').evaluateAll((els) => els.map((e) => [e.textContent.replace(/\s+/g, ' ').trim().replace(/^\d+\s*/, ''), e.classList.contains('pkpSteps__step__label--current')]));
        const i = labels.findIndex((l) => l[1]);
        return labels[i + 1] && labels[i + 1][0];
    }
    const next = async (p, o) => pressTo(p, footer(p).getByRole('button', {name: 'Continue', exact: true}), await nextLabel(p), o);
    async function goOn(p, label) {
        for (let i = 0; i < 8 && (await curStep(p)) !== label; i++) {
            if (isOPS && (await curStep(p)) === 'For Readers') { const r = p.getByRole('radio', {name: RELATION_NONE, exact: true}); if (!(await p.locator('input[name="relationStatus"]:checked').count())) { await r.check(); await sleep(200); } }
            await next(p);
        }
        if ((await curStep(p)) !== label) throw new Error(`never reached ${label}`);
    }
    async function railTo(p, label, o) {
        if (await p.locator('.pkpSteps--collapsed').count()) await p.locator('.pkpSteps__controls button').click().catch(() => {});
        return pressTo(p, p.locator('button.pkpSteps__step__label').filter({hasText: endAnchored(label)}).first(), label, o);
    }
    const backTo = (p, label, o) => pressTo(p, footer(p).getByRole('button', {name: 'Back', exact: true}), label, o);

    async function typeRich(p, id, text, {delay = 0} = {}) {
        await p.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
        await waitForEditorReady(p, id);
        await p.frameLocator(`#${id}_ifr`).locator('body').click();
        await p.keyboard.press('Control+A');
        const t0 = Date.now(); // the first change
        await p.keyboard.press('Delete');
        if (text) await p.keyboard.type(text, {delay});
        return t0;
    }
    const rich = (p, id) => p.evaluate((i) => (window.tinymce && window.tinymce.get(i) ? window.tinymce.get(i).getContent({format: 'text'}) : null), id).catch(() => null);
    async function richReady(p, id) { await waitForEditorReady(p, id).catch(() => {}); return rich(p, id); }
    async function addKeyword(p, word) {
        const box = p.locator('.pkpStep:not([hidden]) .pkpAutosuggest__input').first();
        await box.click();
        await box.pressSequentially(word, {delay: 15});
        await sleep(600);
        await box.press('Enter');
        await sleep(400);
        return keywords(p);
    }
    const keywords = (p) => p.locator('.pkpStep:not([hidden]) .pkpAutosuggest').first().locator('.pkpAutosuggest__selection').allInnerTexts().then((l) => l.map((x) => flat(x, 80))).catch(() => null);
    const references = (p) => p.locator('textarea[name="citationsRaw"], textarea[id*="citationsRaw"]').first();

    async function addContributor(p, given, family, email) {
        await p.getByRole('button', {name: 'Add Contributor', exact: true}).click();
        const d = p.locator('[data-cy="active-modal"]').last();
        await d.getByRole('textbox', {name: /^Given Name/}).first().fill(given);
        await d.getByRole('textbox', {name: /^Family Name/}).first().fill(family);
        await d.getByRole('textbox', {name: /^Email/}).fill(email);
        await d.getByRole('combobox', {name: /^Country/}).selectOption({label: 'Canada'});
        const role = d.getByRole('checkbox', {name: 'Author', exact: true}).or(d.getByRole('radio', {name: 'Author', exact: true}));
        if (await role.count()) await role.first().check();
        await d.getByRole('button', {name: 'Save', exact: true}).click();
        await sleep(2500); await idle(p).catch(() => {});
        return {windowStillOpen: await d.getByRole('textbox', {name: /^Given Name/}).first().isVisible().catch(() => false), list: (await p.locator('.pkpStep:not([hidden]) .listPanel__item').allInnerTexts()).map((x) => flat(x, 100))};
    }

    // the buttons, the footer line, and any window that is open
    async function controls(p) {
        return p.evaluate(() => {
            const fold = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const f = document.querySelector('.submissionWizard__footer');
            const all = [...document.querySelectorAll('.submissionWizard__footer button, .submissionWizard .app__pageHeading button')];
            const state = (name, inFooter) => { const b = all.filter((x) => fold(x.innerText) === name && !!x.closest('.submissionWizard__footer') === inFooter)[0]; return b ? (b.disabled ? 'disabled' : 'enabled') : 'absent'; };
            const o = {};
            for (const n of ['Back', 'Cancel', 'Save for Later', 'Continue', 'Submit']) o[n] = state(n, true);
            o['Save for Later (header)'] = state('Save for Later', false);
            const s = document.querySelector('.submissionWizard__lastSaved');
            o.footer = fold(s && s.innerText);
            const c = document.querySelector('.submissionWizard__loadingReview');
            o.checking = c ? fold(c.innerText) : null;
            o.dialogs = [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.getClientRects().length && getComputedStyle(d).visibility !== 'hidden' && fold(d.innerText)).map((d) => fold(d.innerText).slice(0, 600));
            void f;
            return o;
        }).catch((e) => ({error: flat(e.message, 200)}));
    }
    const dialogWith = (p, text) => p.getByRole('dialog').filter({hasText: text}).last();
    const errorDialog = (p) => dialogWith(p, /An unexpected error has occurred/);
    const unsaved = (p) => dialogWith(p, /We found unsaved changes/);
    const pressOk = async (d) => { await d.getByRole('button', {name: 'OK', exact: true}).click({timeout: 5000}); };
    // a second page of the same browser signs out, and (again) signs in afresh
    async function elsewhere(S, username, {again = true} = {}) {
        const token = (p) => p.evaluate(() => (window.pkp && pkp.currentUser ? pkp.currentUser.csrfToken : null)).catch(() => null);
        const before = await token(S.page);
        const p2 = await S.page.context().newPage();
        const o = {};
        if (again) {
            await signIn(p2, username, {contextPath: S.ctx});
            await idle(p2).catch(() => {});
            o.tokenChanged = (await token(p2)) !== before;
        } else {
            await p2.goto(S.url('/login/signOut'));
            await p2.waitForLoadState('load').catch(() => {});
        }
        o.landed = rel(p2.url());
        await p2.close();
        await S.page.bringToFront();
        return o;
    }
    const stored = (p, id) => p.evaluate((i) => { const o = {}; for (let k = 0; k < localStorage.length; k++) { const n = localStorage.key(k); if (/utosave/.test(n) && n.endsWith(String(i))) o[n] = localStorage.getItem(n).slice(0, 1500); } return o; }, id).catch((e) => flat(e.message, 100));

    async function savedForLater(S, which, name) {
        const p = S.page;
        const box = which === 'footer' ? footer(p) : p.locator('.submissionWizard h1');
        const t0 = Date.now();
        await box.getByRole('button', {name: 'Save for Later', exact: true}).click();
        await p.getByRole('heading', {name: 'Saved for Later'}).waitFor({timeout: 45_000});
        await idle(p).catch(() => {});
        const main = p.locator('main').first();
        const o = {pressed: which, sent: S.brief(t0), url: rel(p.url()), text: flat(await main.innerText(), 900),
            links: await main.locator('a').evaluateAll((els) => els.map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href')})))};
        o.snap = (await S.snap(`${name}-saved`, o)).id;
        return o;
    }

    // "Make a Submission" filled and "Begin Submission" pressed.
    async function start(S, title, {role = null, name = 'start'} = {}) {
        const p = S.page;
        await p.goto(S.url('/submission'));
        await idle(p).catch(() => {});
        await S.snap(name);
        await typeRich(p, 'startSubmission-title-control', title);
        for (const box of [p.getByRole('checkbox', {name: /meets all of these requirements/}), p.getByRole('checkbox', {name: /agree to have my data collected/})]) if (await box.count()) await box.check();
        const radios = await p.getByRole('radio').evaluateAll((els) => els.map((e) => ({group: e.name, label: (e.labels && e.labels[0] ? e.labels[0].innerText : '').trim(), checked: e.checked, value: e.value})));
        if (role) await p.locator(`input[type=radio][name="userGroupId"][value="${radios.find((r) => r.group === 'userGroupId' && role.test(r.label)).value}"]`).check();
        for (const g of [...new Set(radios.map((r) => r.group))]) if (!radios.some((r) => r.group === g && r.checked) && !(role && g === 'userGroupId')) await p.locator(`input[type=radio][name="${g}"]`).first().check();
        const t0 = Date.now();
        await p.getByRole('button', {name: 'Begin Submission'}).click();
        await p.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000});
        await loaded(p);
        return {radios, id: Number(new URL(p.url()).searchParams.get('id')), sent: S.brief(t0), step: await curStep(p), named: flat(await p.locator('.submissionWizard__submissionDetails').innerText(), 300), title: await richReady(p, TITLE), controls: await controls(p)};
    }
    const named = async (p) => flat(await p.locator('.submissionWizard__submissionDetails').innerText().catch(() => null), 300);
    const configuration = async (p) => flat(await p.locator('#submission-configuration').innerText({timeout: 2000}).catch(() => null), 300);

    return {toDetails, A, isOJS, isOMP, isOPS, ED, user, basicUsers, newContext, seed, session, cur, curStep, footer, lastSaved, loadedAt, footerLog, loaded, open, next, goOn, railTo, backTo, typeRich, rich, richReady,
        addKeyword, addContributor, keywords, references, controls, dialogWith, errorDialog, unsaved, pressOk, elsewhere, stored, savedForLater, start, named, configuration};
}
module.exports = {kit, T, sleep, flat, esc, rel, endAnchored, waitForEditorReady, RELATION_NONE, RELATION_PUBLISHED, TITLE, ABSTRACT, COMMENTS};
