// Helpers of k1.js (U57 on stable-3_5_0, chunk K1): the site's "Languages" list and its windows, a journal's two lists,
// "Make a Submission" and the publication page as far as languages go, and the lock. Requiring this file runs nothing.
// Adapted from main's checks/U57/K1/k1.js and from K2/lib.js beside this folder.
const {launch, signIn, screen, shot, record, idle, sql, ownServer} = require('../../../probe');
const K2 = require('../K2/lib.js'); // the lock (take, give), the page's log (watch), the journal's two lists (openLists, grids, press, addRemove)

const T = 30_000;
const SITE_CHANGE = 540_000;
const {sleep, flat, settle} = K2;
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '').replace(/[?&]csrfToken=[^&]+/, '');
const words = (list) => (list || []).map((n) => flat(typeof n === 'string' ? n : n.text || JSON.stringify(n), 260));

/** The screen saved under `name`, its notices in short. */
async function snap(page, name, extra = {}) {
    const s = await K2.snap(page, name, extra);
    return {...s, notices: words(s.notices)};
}

/** Seed under the shared lock, copy the fleet, give the lock back: `{S, own}` with the copy's bag in `own.app`. */
async function seedAndCopy(app, seed) {
    K2.lock.app = app.name; K2.lock.off = false;
    await K2.take();
    try { const S = await seed(); return {S, own: await ownServer(app)}; } finally { await K2.give(); K2.lock.off = true; }
}

// ------------------------------------------------------------------ the site's "Languages" list
function site(app, page, ev) {
    const url = (l = 'en') => app.url(`/index.php/index${l ? `/${l}` : ''}/admin/settings`);
    const C = '#languageGridContainer';
    async function land(l = 'en') {
        await page.goto('about:blank');
        const r = await page.goto(url(l)); await settle(page, 200);
        await K2.topTab(page, 'setup'); await K2.sideTab(page, 'languages');
        await page.locator(`${C} tr.gridRow`).first().waitFor({timeout: 60_000}); await settle(page, 400);
        return r && r.status();
    }
    const read = () => page.evaluate((sel) => {
        const c = document.querySelector(sel); if (!c) return null;
        const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const box = (b) => (b ? (b.checked ? 'X' : '-') + (b.disabled ? '(gray)' : '') : null);
        return {title: t(c.querySelector('h4')), columns: [...c.querySelectorAll('thead th')].map(t),
            above: [...c.querySelectorAll('.header a')].filter((a) => a.getClientRects().length).map(t),
            under: c.innerText.split('\n').map((s) => s.trim()).filter((s) => /incomplete|incomplets/i.test(s)),
            buttons: [...(document.querySelector('#languages') || c).querySelectorAll('button')].filter((b) => b.getClientRects().length).map(t).filter(Boolean),
            rows: [...c.querySelectorAll('tbody tr.gridRow')].map((r) => {
                const td = [...r.querySelectorAll('td')]; const ctl = document.getElementById(`${r.id}-control-row`);
                return {code: r.id.replace(/^.*-row-/, ''), locale: t(td[1]), codeCell: t(td[2]), enable: box(r.querySelector('input[id*="-enable"]')), primary: box(r.querySelector('input[id*="-sitePrimary"]')),
                    arrow: !!r.querySelector('a.show_extras, a.hide_extras'), actions: ctl ? [...ctl.querySelectorAll('a')].map(t).filter(Boolean) : []};
            })};
    }, C);
    const line = (s) => (s ? s.rows.map((r) => `${r.code} "${r.locale}" E${r.enable} P${r.primary}${r.arrow ? ` >${r.actions.join('/')}` : ''}`).join(' | ') : 'no list');
    const cell = (code, col) => page.locator(`${C} input[id^="select-cell-${code}-${col}"]`).first();
    const row = (code) => page.locator(`${C} tr.gridRow[id$="-row-${code}"]`).first();
    /** The question on top: its words, then `answer` ('OK', 'Cancel', 'Escape', null leaves it). */
    async function question(answer, name) {
        const d = page.locator('[role=dialog]:visible').last();
        if (!(await d.waitFor({timeout: 8000}).then(() => true).catch(() => false))) return {asked: false};
        await sleep(600);
        const q = {asked: true, title: flat(await d.getByRole('heading').first().innerText().catch(() => null)), text: flat(await d.innerText(), 700),
            buttons: (await d.locator('button, a').evaluateAll((b) => b.filter((x) => x.getClientRects().length).map((x) => x.innerText.trim() || x.getAttribute('aria-label')))).filter(Boolean)};
        if (name) await snap(page, `${name}-question`);
        if (answer === 'Escape') await page.keyboard.press('Escape');
        else if (answer) await d.getByRole('button', {name: answer, exact: true}).or(d.getByRole('link', {name: answer, exact: true})).first().click();
        return q;
    }
    /** Press a control of the list, answer its question, read the list on the same page and after a reload. */
    async function act(name, press, {answer = 'OK', asks = true} = {}) {
        await screen(page).catch(() => {}); ev.cut();
        const w = page.waitForResponse((r) => r.request().method() === 'POST' && /admin-language-grid/.test(r.url()), {timeout: SITE_CHANGE}).catch(() => null);
        const t0 = Date.now(); await press();
        const q = asks ? await question(answer, name) : null;
        let r = null;
        if (!asks || answer === 'OK') r = await w; else await sleep(1500);
        const ms = Date.now() - t0; await settle(page, 1000);
        const same = await read(); const s = await snap(page, `${name}-same`, {question: q});
        const o = {question: q, request: r && rel(r.url()).replace(/^.*admin-language-grid\//, ''), status: r && r.status(), ms, notices: s.notices, windowGone: !(await page.locator('[role=dialog]:visible').count()), ...ev.cut(), same: line(same)};
        await land(); const re = await read(); await snap(page, `${name}-reload`); o.reload = line(re);
        return o;
    }
    async function arrow(code, name) {
        await land(); const a = row(code).locator('a.show_extras').first(); const o = {arrow: await a.count()};
        if (o.arrow) { await a.click(); await sleep(500); o.links = (await page.locator(`${C} tr[id$="-row-${code}-control-row"] a:visible`).allInnerTexts()).map((x) => flat(x)); }
        await snap(page, name, o); return o;
    }
    async function remove(code, name, answer = 'OK') {
        await land(); await row(code).locator('a.show_extras').first().click(); await sleep(500);
        return act(name, () => page.locator(`${C} tr[id$="-row-${code}-control-row"] a`).filter({hasText: /^\s*Remove\s*$/}).first().click(), {answer});
    }
    const enable = async (code, name, opt) => { await land(); return act(name, () => cell(code, 'enable').click(), opt); };
    const primary = async (code, name, opt) => { await land(); return act(name, () => cell(code, 'sitePrimary').click(), opt); };
    /** "Install Locale": the window as read; `form` is its form. */
    async function openInstall(name) {
        await page.locator(`${C} .header a:visible`).first().click();
        const form = page.locator('form#installLanguageForm').first(); await form.waitFor({timeout: T}); await settle(page, 500);
        const d = page.locator('[role=dialog]:visible').last();
        const labels = await form.locator('input[type=checkbox]').evaluateAll((b) => b.map((x) => (document.querySelector(`label[for="${x.id}"]`) || x.closest('label') || x.parentElement).innerText.replace(/\s+/g, ' ').trim()));
        const info = {title: flat(await d.getByRole('heading').first().innerText().catch(() => null)), boxes: labels.length,
            words: (await form.innerText()).split('\n').map((s) => s.trim()).filter((s) => s && !labels.includes(s)), buttons: (await d.locator('button:visible, a:visible').evaluateAll((b) => b.map((x) => x.innerText.trim() || x.getAttribute('aria-label') || x.getAttribute('title')))).filter(Boolean)};
        await snap(page, name, {...info, labels});
        return {form, info, labels};
    }
    const closeInstall = async () => { await page.locator('form#installLanguageForm').getByRole('button', {name: 'Cancel', exact: true}).or(page.locator('form#installLanguageForm').getByRole('link', {name: 'Cancel', exact: true})).first().click().catch(() => {}); await sleep(900); };
    async function saveInstall(form, codes, name) {
        for (const c of codes) await form.locator(`input[type=checkbox][value="${c}"]`).first().check();
        await screen(page).catch(() => {}); ev.cut();
        const w = page.waitForResponse((r) => /save-install-locale/.test(r.url()), {timeout: SITE_CHANGE}).catch(() => null);
        const t0 = Date.now(); await form.getByRole('button', {name: 'Save', exact: true}).first().click(); const r = await w; const ms = Date.now() - t0;
        await settle(page, 1200); const same = await read(); const s = await snap(page, `${name}-same`);
        const o = {status: r && r.status(), ms, notices: s.notices, windowGone: !(await form.isVisible().catch(() => false)), ...ev.cut(), same: line(same)};
        await land(); const re = await read(); await snap(page, `${name}-reload`); o.reload = line(re); o.list = re;
        return o;
    }
    const install = async (codes, name) => { await land(); const {form} = await openInstall(`${name}-window`); return saveInstall(form, codes, name); };
    return {url, land, read, line, cell, row, question, act, arrow, remove, enable, primary, openInstall, closeInstall, saveInstall, install};
}

// ------------------------------------------------------------------ a person in a browser of their own
async function visit(app, address, name, {accept} = {}) {
    const b = await launch(app);
    try {
        if (accept) await b.context.setExtraHTTPHeaders({'Accept-Language': accept});
        const r = await b.page.goto(app.url(address)).catch((e) => ({error: flat(e.message)})); await settle(b.page, 300);
        const o = await b.page.evaluate(() => ({lang: document.documentElement.lang, title: document.title, h1: (document.querySelector('h1') || {}).innerText || null,
            block: [...document.querySelectorAll('.block_language li')].map((l) => l.innerText.trim()), contexts: [...document.querySelectorAll('.journals h3, .presses h3, .servers h3, .page_index_site h3')].map((h) => h.innerText.trim()),
            body: document.body.innerText.replace(/\s+/g, ' ').trim().slice(0, 220)})).catch((e) => ({error: flat(e.message)}));
        const s = await snap(b.page, name, o);
        return {status: r.status ? r.status() : r, url: rel(b.page.url()), ...o, notices: s.notices};
    } finally { await b.close(); }
}
async function changeLanguage(page) {
    const m = page.locator('[data-cy="app-user-nav"]:visible').last(); if (!(await m.count())) return null;
    await m.locator('button').first().click(); await sleep(700);
    const o = await m.locator('nav a[href*="setLocale"]').evaluateAll((as) => as.map((a) => a.textContent.replace(/\s+/g, ' ').trim() + (a.querySelector('svg') ? ' [tick]' : '')));
    await m.locator('button').first().click().catch(() => {}); await sleep(300);
    return o;
}
/** "Make a Submission": whether the page asks for the language and which. */
async function startPage(app, page, path, name) {
    const r = await page.goto(app.url(`/index.php/${path}/submission`)); await settle(page, 800);
    const o = {status: r && r.status(), url: rel(page.url()), languages: await page.locator('input[type=radio][name="locale"]').evaluateAll((els) => els.map((e) => `${e.value} ${e.closest('label').innerText.trim()}${e.checked ? ' X' : ''}`))};
    o.asked = o.languages.length > 0; await snap(page, name, o); return o;
}
/** On the open "Make a Submission": title, section or kind, boxes, the language when asked, "Begin Submission"; the wizard's first step as read. */
async function begin(app, page, ev, {title, language, name}) {
    const f = page.frameLocator('iframe[id*="title"]').first().locator('body'); await f.click(); await page.keyboard.type(title);
    if (language) await page.locator(`input[name="locale"][value="${language}"]`).check();
    for (const n of ['sectionId', 'workType']) { const x = page.locator(`input[type=radio][name="${n}"]`).first(); if (await x.count()) await x.check(); }
    for (const b of await page.locator('form input[type=checkbox]').all()) await b.check();
    ev.cut(); await page.getByRole('button', {name: 'Begin Submission'}).click();
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000}); await page.locator('.pkpSteps__step__label--current').waitFor({timeout: T}); await settle(page, 1200);
    const id = Number(new URL(page.url()).searchParams.get('id'));
    const o = {id, stored: sql(app, `select locale from submissions where submission_id=${id}`).trim(), ...(await wizardRead(page, name)), ...ev.cut()};
    return o;
}
async function wizardRead(page, name) {
    const o = await page.evaluate(() => {
        const t = (e) => e.innerText.replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length;
        return {step: t(document.querySelector('.pkpSteps__step__label--current') || document.body).slice(0, 60),
            line: [...document.querySelectorAll('.submissionWizard__submissionDetails, .submissionWizard__submissionConfiguration, .app__pageHeading ~ *')].filter(vis).map(t).slice(0, 2).map((x) => x.slice(0, 260)),
            languageButtons: [...document.querySelectorAll('.pkpFormLocales')].filter(vis).map(t), titleBoxes: [...document.querySelectorAll('[id*="-title-control-"]')].map((e) => `${e.id.replace(/_ifr$/, '')}${vis(e) ? '' : ' (hidden)'}`).filter((v, i, a) => a.indexOf(v) === i),
            changeButtons: [...document.querySelectorAll('button')].filter((b) => vis(b) && /Change/.test(b.innerText)).map(t)};
    });
    const c = page.getByRole('button', {name: 'Change', exact: true}).first();
    if (await c.count()) {
        await c.click(); await sleep(1500);
        const d = page.locator('[role=dialog]:visible').last();
        o.change = {title: flat(await d.getByRole('heading').first().innerText().catch(() => null)), languages: await d.locator('input[type=radio][name="locale"]').evaluateAll((els) => els.map((e) => `${e.value} ${e.closest('label').innerText.trim()}${e.checked ? ' X' : ''}`)).catch((e) => flat(e.message, 100))};
        if (name) await snap(page, `${name}-change`, o.change);
        await d.getByRole('button', {name: /^(Close|Cancel)$/}).first().click().catch(() => {}); await sleep(900);
    }
    if (name) await snap(page, name, o);
    return o;
}
/** The workflow's "Title & Abstract" (or another panel of the publication, by its name and key) as the editor opens it: its language buttons, its "Current Submission Language" line, its boxes. */
async function titleAbstract(app, page, ev, path, id, name, panel = 'Title & Abstract', key = 'titleAbstract') {
    ev.cut(); await page.goto(app.url(`/index.php/${path}/dashboard/editorial?workflowSubmissionId=${id}&workflowMenuKey=publication_${key}`)); await settle(page, 2500);
    const d = page.locator('[role=dialog]:visible').first();
    const entry = d.getByRole('link', {name: panel, exact: true}).or(d.getByRole('button', {name: panel, exact: true})).first();
    if (await entry.count()) { await entry.click().catch(() => {}); await settle(page, 2000); }
    const o = await page.evaluate(() => {
        const d = [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length); const all = d.map((e) => e.innerText.replace(/\s+/g, ' ').trim());
        const vis = (e) => e.getClientRects().length;
        return {language: ((all[0] || '').match(/Current Submission Language:.{0,40}/) || [null])[0], dialogs: d.length, top: d.length > 1 ? all[d.length - 1].slice(0, 200) : undefined,
            languageButtons: [...document.querySelectorAll('.pkpFormLocales button')].filter(vis).map((b) => b.innerText.trim()), boxes: [...document.querySelectorAll('[id*="itleAbstract-"][id*="-control"]')].map((e) => e.id.replace(/_ifr$/, '')).filter((v, i, a) => a.indexOf(v) === i)};
    });
    o.entry = await entry.count(); const s = await snap(page, name, o); return {...o, notices: s.notices, ...ev.cut()};
}

module.exports = {T, sleep, flat, rel, settle, words, snap, seedAndCopy, site, visit, changeLanguage, startPage, begin, wizardRead, titleAbstract,
    watch: K2.watch, openLists: K2.openLists, grids: K2.grids, press: K2.press, addRemove: K2.addRemove, lists: K2.lists, signIn, record, shot, idle, sql, launch};
