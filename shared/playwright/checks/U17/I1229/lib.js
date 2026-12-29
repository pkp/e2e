// Helpers of i1229.js (U17, the incidentals of 2026-12-29). Not a script of its own.
const path = require('path');
const {signIn, signOut, screen, shot, record, idle, sql} = require('../../../probe');
const {SectionsTab} = require('../../../pages/SectionsPages.js');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (x) => (x || '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '');
const words = (n) => Array.from({length: n}, (_, i) => `word${i + 1}`).join(' ');

/** The section (series) window as data. */
const FORM = () => {
    const f = document.querySelector('form#sectionForm, form#seriesForm'); const t = (s) => (s || '').replace(/\s+/g, ' ').trim(); const vis = (e) => !!e && e.getClientRects().length > 0;
    if (!f || !vis(f)) return {open: false};
    const v = {}; const boxes = [];
    for (const e of f.querySelectorAll('input, select, textarea')) {
        if (e.type === 'hidden' || e.type === 'file' || !e.name || /\[fr_CA\]/.test(e.name)) continue;
        if (/^subEditors/.test(e.name)) { boxes.push(`${e.checked ? 'x' : '-'} ${t(e.closest('label')?.innerText)}`); continue; }
        const ed = e.tagName === 'TEXTAREA' && window.tinymce && window.tinymce.get(e.id);
        v[e.name] = e.type === 'checkbox' ? e.checked : e.tagName === 'SELECT' ? t(e.options[e.selectedIndex]?.text) : ed ? ed.getContent() : e.value;
    }
    const save = [...f.querySelectorAll('button')].find((b) => t(b.innerText) === 'Save' || b.type === 'submit');
    return {open: true, values: v, assignments: boxes, saveDisabled: save ? save.disabled : null,
        spinner: [...f.querySelectorAll('.pkp_spinner')].some((e) => vis(e) && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).opacity !== '0'),
        marks: [...f.querySelectorAll('label.error, .pkp_form_error')].filter(vis).map((e) => t(e.innerText)),
        cover: f.querySelector('input[type=file]') ? {text: t(f.querySelector('#coverImage')?.innerText), pending: f.querySelector('[name=temporaryFileId]')?.value || '', pictures: [...f.querySelectorAll('#coverImagePreview img')].map((i) => ({shown: vis(i), width: i.naturalWidth}))} : undefined};
};
const PARTICIPANTS = () => {
    const vis = (e) => e.getClientRects().length > 0; const h = [...document.querySelectorAll('h1,h2,h3,h4')].filter(vis).find((x) => /^participants$/i.test(x.textContent.trim())); if (!h) return 'no Participants panel';
    let b = h.parentElement; for (let i = 0; i < 4 && b && !b.querySelector('ul, [role=list]'); i++) b = b.parentElement; return b ? [...b.querySelectorAll('li')].filter(vis).map((li) => li.innerText.split('\n').map((x) => x.trim()).filter(Boolean).join(' / ')) : [];
};

/** The browser side of one page: what it was asked, what failed, and the app's screens. */
function kit(page, app) {
    const isOMP = app.name === 'omp', isOPS = app.name === 'ops', isOJS = app.name === 'ojs';
    const dialogs = []; const answers = [];
    page.on('dialog', async (d) => { const a = answers.shift() || 'accept'; dialogs.push(`${d.type()}: ${flat(d.message(), 300)} [${a}]`); await (a === 'accept' ? d.accept() : d.dismiss()).catch(() => {}); });
    const bad = []; page.on('response', async (r) => { if (r.status() < 400 || /plugin-gallery/.test(r.url())) return; const o = {status: r.status(), url: `${r.request().method()} ${rel(r.url()).slice(0, 200)}`}; bad.push(o); if (/api\/v1/.test(r.url())) o.body = flat(await r.text().catch(() => ''), 260); });
    const at = (ctx, p = '', l = 'en') => app.url(`/index.php/${ctx}/${l}${p}`);
    const K = {
        at, dialogs, answers, taken: () => dialogs.splice(0), badNow: () => bad.splice(0),
        go: async (url) => { const r = await page.goto(url, {waitUntil: 'domcontentloaded'}).catch((e) => ({status: () => flat(e.message, 160)})); await idle(page).catch(() => {}); return r ? r.status() : null; },
        as: async (user, ctx) => { await signIn(page, user, {contextPath: ctx}); await idle(page).catch(() => {}); }, visitor: () => signOut(page).catch(() => {}),
        snap: async (name, extra = {}, png = false) => { const s = await screen(page).catch((e) => ({url: page.url(), error: flat(e.message)})); record(name, {...s, facts: extra}); if (png) await shot(page, name).catch(() => {}); return s; },
        // ---- the table and its window
        tab: (ctx, locale = 'en') => new SectionsTab(page, ctx, isOMP ? {tab: 'Series', addLabel: 'Add Series', locale} : {locale}),
        open: async (ctx, locale = 'en') => { await page.goto('about:blank'); const t = K.tab(ctx, locale); await page.goto(at(ctx, '/management/settings/context', locale)); await idle(page); await page.locator('#sections-button').first().click(); await t.grid().locator('tr.gridRow, tbody.empty').first().waitFor({state: 'attached', timeout: T}); await idle(page); await sleep(500); return t; },
        rows: () => page.locator('#sectionsGridContainer, #seriesGridContainer').first().evaluate((g) => [...g.querySelectorAll('tbody tr.gridRow')].filter((r) => !r.closest('.ui-sortable-helper')).map((tr) => { const c = (s) => (tr.querySelector(`[id$="-${s}"]`)?.innerText || '').replace(/\s+/g, ' ').trim(); return `${c('title')} | ${c('editors')}${tr.querySelector('input[type=checkbox]')?.checked ? ' | inactive' : ''}`; })),
        form: () => page.evaluate(FORM),
        ready: async () => { await page.waitForFunction(() => [...document.querySelectorAll('form#sectionForm textarea, form#seriesForm textarea')].every((e) => window.tinymce?.get(e.id)?.initialized), null, {timeout: T}).catch(() => {}); await idle(page); await sleep(500); },
        edit: async (t, title) => { const w = await t.openEdit(title); await K.ready(); return w; },
        add: async (t) => { const w = await t.openAdd(); await K.ready(); return w; },
        /** "Save" pressed alone; what answers, what shows. */
        save: async (label, png = false) => {
            await screen(page).catch(() => {}); K.badNow(); const n = dialogs.length; const w = page.waitForResponse((r) => r.request().method() === 'POST' && /update-(section|series)/.test(r.url()), {timeout: 9000}).catch(() => null);
            await page.locator('form#sectionForm, form#seriesForm').first().locator('button[type=submit], .submitFormButton').first().click(); const r = await w; await sleep(1800); await idle(page).catch(() => {});
            const f = await K.form(); const s = await K.snap(label, f, png); return {answer: r ? r.status() : 'nothing sent', open: f.open, notices: s.notices, marks: f.marks, saveDisabled: f.saveDisabled, spinner: f.spinner, asked: dialogs.slice(n), failed: K.badNow()};
        },
        cancel: async () => { if (!(await K.form()).open) return 'was closed'; await page.locator('form#sectionForm, form#seriesForm').first().getByRole('link', {name: /^(Cancel|Annuler)$/}).first().click(); await sleep(900); return (await K.form()).open ? 'still open' : 'closed'; },
        /** The ways out of the window. */
        exits: {
            'the back arrow': async (w) => { await w.closeButton().click(); }, Escape: async () => { await page.keyboard.press('Escape'); },
            'the shaded page': async () => { await page.mouse.click(25, 450); }, 'leaving the page': async (w, ctx) => { await page.goto(at(ctx, '/dashboard'), {waitUntil: 'domcontentloaded'}).catch(() => {}); },
        },
        upload: async (f) => { const w = page.waitForResponse((r) => /upload-?image/i.test(r.url()), {timeout: 6000}).catch(() => null); await page.locator('form#seriesForm input[type=file]').first().setInputFiles(f); const r = await w; await sleep(1200); await idle(page); return {answer: r ? `${r.status()} ${flat(await r.text().catch(() => ''), 160)}` : 'nothing sent', cover: (await K.form()).cover}; },
        // ---- the submission wizard
        wizard: async (ctx, id) => { const st = await K.go(at(ctx, `/submission?id=${id}`)); await page.locator('.pkpSteps, h1').first().waitFor({timeout: T}).catch(() => {}); await idle(page); await sleep(1000); return st; },
        toReview: async (id) => {
            const foot = page.locator('.submissionWizard__footer'); const cont = foot.getByRole('button', {name: 'Continue', exact: true}); const o = {steps: []};
            const checked = page.waitForResponse((r) => r.url().includes(`/submissions/${id}/submit`), {timeout: 60_000}).catch(() => null);
            for (let i = 0; i < 8; i++) {
                o.steps.push(flat(await page.locator('.pkpSteps__step__label--current, .pkpStep:visible h2').first().innerText().catch(() => ''), 60)); const n = await page.locator('.pkpFormField--richTextarea__wordLimit:visible').allInnerTexts().catch(() => []); if (n.length) o.countOnTheWay = n.map((x) => flat(x));
                if (!(await cont.count())) { await sleep(2500); if (!(await cont.count())) break; } await cont.click(); await sleep(1500); await idle(page);
            }
            const r = await checked; o.checkAnswer = r && `${r.status()} ${flat(await r.text().catch(() => ''), 300)}`; await page.locator('.submissionWizard__loadingReview').waitFor({state: 'hidden', timeout: 20_000}).catch(() => {}); await sleep(1200);
            const text = flat(await page.locator('.submissionWizard, main').first().innerText().catch(() => ''), 8000); o.long = text.match(/The abstract is too long\.[^.]*\.[^.]*\./g); o.banner = (text.match(/There are one or more problems[^.]*\./) || [])[0] || null; const i = text.lastIndexOf('Abstract'); o.abstractLine = text.slice(i, i + 160);
            const s = foot.getByRole('button', {name: 'Submit', exact: true}); o.submit = (await s.count()) ? ((await s.isEnabled()) ? 'enabled' : 'disabled') : 'absent'; return o;
        },
        submit: async () => { await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Submit', exact: true}).click(); const d = page.getByRole('dialog').last(); await d.waitFor({timeout: T}); await d.getByRole('button', {name: 'Submit', exact: true}).click(); await page.getByRole('heading', {name: /Submission complete/i}).waitFor({timeout: 45_000}); return flat(await page.locator('h1').first().innerText(), 80); },
        clearAbstract: async () => { await K.typeAbstract(''); },
        typeAbstract: async (text) => { const b = page.frameLocator('#titleAbstract-abstract-control-en_ifr').locator('body'); await page.locator('#titleAbstract-abstract-control-en_ifr').waitFor({state: 'visible', timeout: T}); await page.waitForFunction(() => window.tinymce?.get('titleAbstract-abstract-control-en')?.initialized, null, {timeout: T}); await b.click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); if (text) await page.keyboard.type(text); await sleep(900); },
        toDetails: async () => { const f = page.locator('#titleAbstract-abstract-control-en_ifr'); for (let i = 0; i < 3 && !(await f.isVisible().catch(() => false)); i++) { await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click(); await sleep(1500); await idle(page); } },
        // ---- the workflow
        workflow: async (ctx, id, key) => { await page.goto('about:blank'); const st = await K.go(at(ctx, `/dashboard/editorial?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`)); await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T}).catch(() => {}); await idle(page); await sleep(1200); return st; },
        participants: async (ctx, id, label) => { await K.workflow(ctx, id, isOPS ? 'workflow_5' : undefined); await page.waitForFunction(() => [...document.querySelectorAll('h3')].some((x) => /^participants$/i.test(x.textContent.trim())), null, {timeout: 15_000}).catch(() => {}); await sleep(1000); const p = await page.evaluate(PARTICIPANTS); await K.snap(label, p, true); return p; },
        inbox: async (keys, from) => { await sleep(3500); const o = {}; for (const [k, to] of Object.entries(keys)) { const r = await app.mail._search({to, since: from}); o[k] = (r.messages || []).map((m) => flat(m.Subject, 140)); } return o; },
        /** The "Filters" of a statistics page: every filter in its order. */
        statsFilters: async (ctx, p, label) => { await K.go(at(ctx, p)); await page.getByRole('button', {name: 'Filters', exact: true}).first().click({timeout: 10_000}).catch(() => {}); await sleep(900); const o = await page.locator('.pkpFilter').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim())); const h = flat(await page.locator('h1').first().innerText().catch(() => null)); await K.snap(label, o, true); return {page: h, filters: o}; },
        /** A user's row on Settings › Users & Roles: one entry of its menu, "OK" on its question. */
        userAction: async (ctx, name, label) => { const {UsersListPage} = require('../../../pages/UsersManagementPages.js'); const l = new UsersListPage(page, ctx); await l.goto(); await l.search(name); await sleep(800); const row = l.rows().filter({hasText: name}).first(); await l.chooseAction(row, label); await sleep(1500); const d = page.getByRole('dialog').last(); const text = flat(await d.innerText().catch(() => null), 200); await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2000); await idle(page); return text; },
        /** "Remove Role" on the user's own edit page. */
        endRole: async (ctx, name, role) => {
            await K.go(at(ctx, '/management/settings/access')); const {UsersListPage} = require('../../../pages/UsersManagementPages.js'); const l = new UsersListPage(page, ctx); await l.goto(); await l.search(name); await sleep(800); await l.chooseAction(l.rows().filter({hasText: name}).first(), 'Edit'); await page.waitForURL(/settings\/user\/\d+/, {timeout: T}); await idle(page); await sleep(1000);
            const b = page.getByRole('button', {name: /Remove Role/i}); await b.first().waitFor({timeout: T}); await page.locator('tr').filter({hasText: new RegExp(role)}).filter({has: b}).first().getByRole('button', {name: /Remove Role/i}).click(); await sleep(1000);
            const d = page.locator('[role="dialog"]:visible').filter({hasText: /Remove Role/i}).last(); const q = flat(await d.innerText(), 220); await d.getByRole('button', {name: /^Remove Role$/i}).click(); await sleep(1800); await idle(page); return {question: q, now: await page.locator('tr').allInnerTexts().then((x) => x.map((y) => flat(y, 140)))};
        },
    };
    return K;
}

// ---- pictures: a sound 2×3 PNG, the same with the last byte of its picture data's checksum changed, a GIF, an SVG
const SMALL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAEElEQVR4nGP4z8AARAwoFABE0AX7pM/egAAAAABJRU5ErkJggg==', 'base64');
const DAMAGED = (() => { const b = Buffer.from(SMALL); const i = b.indexOf('IDAT'); b[i + 4 + b.readUInt32BE(i - 4) + 3] ^= 0xff; return b; })();
const GIF = Buffer.from('R0lGODlhAQABAPAAAP8AAAAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==', 'base64');
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="60"><rect width="40" height="60" fill="green"/></svg>');

module.exports = {T, sleep, flat, rel, words, kit, SMALL, DAMAGED, GIF, SVG, sql, path};
