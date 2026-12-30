// Helpers of k1.js beside it (U34 on stable-3_5_0, claim check chunk K1): the workflow panel and the decision wizard read
// as data, a decision pressed, walked, recorded or cancelled. Requiring this file runs nothing; it only reads, never asserts.
const path = require('path');
const {signIn, screen, shot, record, loc, idle} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../../../..');
const PDF = path.join(REPO, 'apps/ojs/playwright/fixtures/files/article.pdf');
const MD = path.join(REPO, 'apps/ojs/playwright/fixtures/files/notes.md');
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').slice(0, 260);
const D = {INTERNAL_REVIEW: 1, ACCEPT: 2, EXTERNAL_REVIEW: 3, PENDING_REVISIONS: 4, RESUBMIT: 5, DECLINE: 6, SEND_TO_PRODUCTION: 7, INITIAL_DECLINE: 8, RECOMMEND_ACCEPT: 9, NEW_EXTERNAL_ROUND: 14, REVERT_DECLINE: 15, REVERT_INITIAL_DECLINE: 16, SKIP_EXTERNAL_REVIEW: 17, SKIP_INTERNAL_REVIEW: 18, ACCEPT_INTERNAL: 19, DECLINE_INTERNAL: 22, RECOMMEND_ACCEPT_INTERNAL: 23, BACK_FROM_PRODUCTION: 29, BACK_FROM_COPYEDITING: 30, CANCEL_REVIEW_ROUND: 31, CANCEL_INTERNAL_REVIEW_ROUND: 32};

/** The workflow panel (the first dialog) as data; `others` are the windows over it. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? (e.innerText || '').trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => txt(d).slice(0, 700));
    if (!root) return {panel: false, others, text: txt(document.body).slice(0, 600)};
    const act = root.querySelector('[data-cy="workflow-action-items"]');
    const prim = root.querySelector('[data-cy="workflow-primary-items"]');
    const sec = root.querySelector('[data-cy="workflow-secondary-items"]');
    const names = (e) => (e ? [...e.querySelectorAll('button')].filter(vis).map(txt).filter(Boolean) : []);
    const by = (re) => { const h = [...root.querySelectorAll('h2,h3,h4')].filter(vis).find((x) => re.test(x.innerText.trim())); return h ? txt(h.closest('div.border') || h.parentElement).slice(0, 500) : null; };
    const tables = [...root.querySelectorAll('table')].filter(vis).map((t) => ({name: t.getAttribute('aria-label') || (t.getAttribute('aria-labelledby') && txt(document.getElementById(t.getAttribute('aria-labelledby')))) || null, rows: [...t.querySelectorAll('tbody tr')].filter(vis).map((r) => txt(r).slice(0, 200))}));
    return {panel: true, header: txt(header).slice(0, 220), actions: names(act), status: by(/Status$/), recommendation: by(/^Recommendation$/i), notifications: by(/^Notifications$/i), participants: by(/^Participants$/i), primary: txt(prim) && txt(prim).slice(0, 1200), secondary: txt(sec) && txt(sec).slice(0, 700), tables, headings: [...root.querySelectorAll('h1,h2,h3,h4')].filter(vis).map(txt).filter(Boolean), menu: [...root.querySelectorAll('nav a')].filter(vis).map(txt), others};
}).catch((e) => ({error: String(e.message).slice(0, 200)}));

/** The decision page as data; the composer reads are kept to the page shown (visited pages stay mounted, hidden). */
const wizInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? (e.innerText || '').trim().replace(/\s+/g, ' ') : null);
    const main = document.querySelector('main') || document.body;
    const step = [...main.querySelectorAll('.pkpStep')].find((s) => !s.hidden && vis(s)) || null;
    const rail = main.querySelector('ol.pkpSteps__buttons, .pkpSteps ol');
    const items = rail ? [...rail.children].map((li) => { const c = li.querySelector('button.pkpSteps__step__label, span.pkpSteps__step__label') || li.querySelector('button, span'); const cl = c ? c.className : ''; return `${txt(li)} <${c ? c.tagName.toLowerCase() : '-'}>${/--current/.test(cl) ? ' current' : ''}${/--completed/.test(cl) ? ' check' : ''}${li.getBoundingClientRect().width < 5 || /-screenReader/.test(cl) ? ' hidden' : ''}${li.querySelector('svg') ? ' icon' : ''}`; }) : [];
    const foot = main.querySelector('.decision__footer');
    const h2 = step && step.querySelector('h2');
    const inputs = step ? [...step.querySelectorAll('input, textarea, select')].filter((i) => vis(i) || i.type === 'checkbox' || i.type === 'radio').map((i) => ({type: i.type, label: txt((i.id && document.querySelector(`label[for="${i.id}"]`)) || i.closest('label')) || i.getAttribute('aria-label') || i.placeholder, value: String(i.value).slice(0, 160), checked: /checkbox|radio/.test(i.type) ? i.checked : undefined})).slice(0, 40) : [];
    const panels = step ? [...step.querySelectorAll('.listPanel')].filter(vis).map((p) => ({title: txt(p.querySelector('.listPanel__title, h2, h3')), items: [...p.querySelectorAll('.listPanel__item')].map((i) => `${i.querySelector('input[type=checkbox]') ? (i.querySelector('input[type=checkbox]').checked ? '[x]' : '[ ]') : ''} ${txt(i).slice(0, 140)}`), empty: /No items found/i.test(p.innerText) ? 'No items found.' : null})) : [];
    const eds = window.tinymce ? (window.tinymce.get() || []) : [];
    const crumbs = [...document.querySelectorAll('nav.app__breadcrumbs li')].filter(vis).map((li) => ({text: txt(li).replace(/\s*\/$/, ''), href: (li.querySelector('a') || {getAttribute: () => null}).getAttribute('href')}));
    return {url: location.href.replace(/^https?:\/\/[^/]+/, ''), title: document.title, h1: txt(main.querySelector('h1')), sentence: txt(main.querySelector('.app__pageDescription')), crumbs, railName: rail && (rail.getAttribute('aria-label') || txt(document.getElementById(rail.getAttribute('aria-labelledby') || '-'))), rail: items, count: (main.innerText.match(/\d+\s*\/\s*\d+ steps/) || [null])[0],
        panel: h2 && {heading: txt(h2), guidance: txt(h2.nextElementSibling) && txt(h2.nextElementSibling).slice(0, 260)}, footer: foot ? [...foot.querySelectorAll('button, a')].filter(vis).map((b) => `${txt(b)}${b.disabled ? ' (greyed)' : ''}`) : null,
        chips: step ? [...step.querySelectorAll('.pkpAutosuggest__selection')].filter(vis).map(txt) : [], removeChip: step ? [...step.querySelectorAll('.pkpAutosuggest__selection button')].filter(vis).length : 0, templates: step ? [...step.querySelectorAll('button.composer__template')].filter(vis).map((b) => txt(b).slice(0, 110)) : [], toolbar: step ? [...step.querySelectorAll('.tox-tbtn, .tox-toolbar button')].filter(vis).map((b) => b.getAttribute('aria-label') || txt(b)) : [], switchTo: step && (step.innerText.match(/Switch to[^\n]*/) || [null])[0],
        inputs, panels, bodies: eds.map((e) => { try { return e.getContent({format: 'text'}).replace(/\s+/g, ' ').slice(0, 260); } catch { return null; } }), banner: [...main.querySelectorAll('.decision__error, [role=alert]')].filter(vis).map(txt), text: main.innerText.replace(/\s+/g, ' ').slice(0, 1500)};
}).catch((e) => ({error: String(e.message).slice(0, 200)}));

const windows = (page) => page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').evaluateAll((els) => els.map((d) => ({
    name: d.getAttribute('aria-label') || (d.getAttribute('aria-labelledby') && (document.getElementById(d.getAttribute('aria-labelledby')) || {}).innerText) || null,
    text: (d.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 1600),
    controls: [...d.querySelectorAll('button, a, input[type=submit]')].filter((b) => b.getClientRects().length).map((b) => (b.innerText || b.getAttribute('aria-label') || b.value || '').replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 40),
    links: [...d.querySelectorAll('a[href]')].filter((b) => b.getClientRects().length).map((a) => [a.innerText.trim(), (a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')]).slice(0, 10),
    radios: [...d.querySelectorAll('input[type=radio], input[type=checkbox]')].map((i) => `${i.checked ? '[x]' : '[ ]'} ${((i.id && document.querySelector(`label[for="${i.id}"]`)) || i.closest('label') || {innerText: ''}).innerText.replace(/\s+/g, ' ').trim().slice(0, 120)}`),
}))).catch(() => []);

/** One app's tools over one page. `ctx` is {t: context path}. */
function tools(app, page, t, sees) {
    const url = (p) => app.url(`/index.php/${t}${p}`);
    const T = {
        url,
        wf: (id, key, view = 'editorial') => url(`/dashboard/${view}?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`),
        address: (id, decision, round) => url(`/decision/record/${id}?decision=${decision}${round ? `&reviewRoundId=${round}` : ''}`),
        as: async (u) => { await signIn(page, u, {contextPath: t}); await idle(page); },
        top: () => page.locator('[role="dialog"]:visible').last(),
        panel: () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]'),
        rec: () => page.getByRole('button', {name: 'Record Decision', exact: true}).first(),
        isWizard: () => /\/decision\/record\//.test(page.url()),
        async snap(name, extra) {
            const s = await screen(page).catch((e) => ({url: page.url(), error: flat(e.message, 200)}));
            record(name, {...s, ...(extra || {})}); await shot(page, name).catch(() => {});
            return s;
        },
        /** The workflow by its address; the panel read once its buttons have stopped arriving. */
        async open(id, name, key, view) {
            await page.goto(T.wf(id, key, view)); await T.settlePanel();
            return T.readPanel(name);
        },
        async settlePanel() {
            await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 30000}).catch(() => {});
            await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 20000}).catch(() => {});
            await idle(page); await page.waitForTimeout(600); await idle(page);
        },
        async readPanel(name) { const s = await T.snap(name); const i = await wfInfo(page); record(name, {info: i}, {merge: true}); return {...i, notices: s.notices}; },
        /** A menu entry of the workflow panel by its exact text (the last one shown under that text). */
        async entry(label, name) {
            const a = T.panel().locator('nav a').filter({hasText: new RegExp(`^\\s*${label}\\s*$`)}).locator('visible=true').last();
            if (!(await a.count())) return {missing: label, menu: (await wfInfo(page)).menu};
            await a.click(); await idle(page); await page.waitForTimeout(700); await idle(page);
            return T.readPanel(name);
        },
        /** The decision page once its letter is in. */
        async settle() {
            await page.locator('main h1, h1').first().waitFor({timeout: 30000}).catch(() => {});
            await idle(page);
            for (const m of await page.locator('.composer__loadingTemplateMask').all()) await m.waitFor({state: 'hidden', timeout: 20000}).catch(() => {});
            await page.waitForFunction(() => { const s = [...document.querySelectorAll('.pkpStep')].find((x) => !x.hidden); if (!s || !s.querySelector('.composer')) return true; const i = [...s.querySelectorAll('input[type=text]')].find((x) => /subject/i.test(x.id + x.name)); return !i || i.value.length > 0; }, null, {timeout: 15000}).catch(() => {});
            await idle(page); await page.waitForTimeout(300);
        },
        async read(name) { await T.settle(); await T.snap(name); const w = await wizInfo(page); record(name, {wiz: w}, {merge: true}); return w; },
        /** Press one decision button of the open workflow; answer the choice window ("Next") or the minimum-reviews question; land on the wizard. */
        async press(button, name, choice) {
            const b = T.panel().locator('[data-cy="workflow-action-items"]').getByRole('button', {name: button, exact: true}).first();
            if (!(await b.count())) return {absent: button, actions: (await wfInfo(page)).actions};
            await loc(page, `workflow: "${button}"`, b);
            const n = (await windows(page)).length;
            await b.click(); const o = {pressed: button};
            await page.waitForFunction((k) => /decision\/record/.test(location.href) || [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).length > k, n, {timeout: 20000}).catch(() => {});
            if (!T.isWizard()) {
                await idle(page); const w = (await windows(page)).pop(); o.window = w; await T.snap(`${name}-window`);
                if (choice != null) await T.top().locator('input[type=radio]').nth(choice).check({force: true});
                const next = T.top().getByRole('button', {name: /^(Next|Yes, Continue)$/}).first();
                if (await next.count()) { await next.click(); await page.waitForURL(/decision\/record/, {timeout: 20000}).catch(() => {}); }
            }
            if (T.isWizard()) await T.settle();
            o.url = strip(page.url()); return o;
        },
        /** Walk the wizard with "Continue", each page read. */
        async walk(name) {
            const out = [];
            for (let n = 1; n < 7; n++) {
                const w = await T.read(`${name}-p${n}`);
                out.push({h1: w.h1, sentence: n === 1 ? w.sentence : undefined, crumbs: n === 1 ? w.crumbs.map((c) => c.text) : undefined, rail: w.rail, panel: w.panel, footer: w.footer, chips: w.chips, removeChip: w.removeChip, templates: w.templates, files: w.panels, payment: (w.inputs || []).filter((i) => i.type === 'radio').map((i) => `${i.checked ? '(x)' : '( )'} ${i.label}`)});
                if (await T.rec().isVisible().catch(() => false)) break;
                const c = page.getByRole('button', {name: 'Continue', exact: true}).first();
                if (!(await c.isVisible().catch(() => false))) break;
                await c.click(); await page.waitForTimeout(400);
            }
            return out;
        },
        /** "Record Decision" on the last page (the pages before are passed with "Continue"); then the window, and its way out. */
        async record(name, {leave = 'first', walk = true} = {}) {
            for (let i = 0; walk && i < 6 && !(await T.rec().isVisible().catch(() => false)); i++) { const c = page.getByRole('button', {name: 'Continue', exact: true}).first(); if (!(await c.count())) break; await c.click(); await T.settle(); }
            const m = sees ? sees.mark() : null, before = (await windows(page)).length;
            await T.rec().click({timeout: 15000}); const o = {};
            await page.waitForFunction((k) => [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).length > k || document.querySelector('.decision__error'), before, {timeout: 30000}).catch(() => {});
            await idle(page); await page.waitForTimeout(700);
            const s = await T.snap(`${name}-recorded`); const w = (await windows(page)).pop();
            o.window = w ? {name: w.name, text: w.text, controls: w.controls, links: w.links} : null; o.notices = s.notices; o.banner = (await wizInfo(page)).banner; o.url = strip(page.url());
            if (sees) o.traffic = sees.since(m);
            if (w && leave) {
                const b = T.top().locator('a:visible, button:visible').filter({hasText: /\S/}); const c = leave === 'first' ? b.first() : b.filter({hasText: leave}).first();
                o.left = flat(await c.innerText(), 60); await c.click(); await page.waitForTimeout(900);
                if (T.isWizard()) { await idle(page); const i = await wizInfo(page); o.after = {url: strip(page.url()), h1: i.h1, footer: i.footer, banner: i.banner, windows: (await windows(page)).map((x) => x.text.slice(0, 160))}; await T.snap(`${name}-after`); }
                else { await T.settlePanel(); const i = await T.readPanel(`${name}-after`); o.after = {url: strip(page.url()), header: i.header, actions: i.actions, others: i.others}; }
            }
            return o;
        },
        /** "Cancel" › "Cancel Decision". */
        async cancel(name) {
            const c = page.locator('.decision__footer').getByRole('button', {name: 'Cancel', exact: true}); if (!(await c.count())) return {absent: true};
            await c.click(); await page.waitForTimeout(500); const w = (await windows(page)).pop(); if (name) await T.snap(`${name}-cancel`);
            await T.top().getByRole('button', {name: 'Cancel Decision', exact: true}).click(); await page.waitForTimeout(800); await idle(page);
            return {asked: w && w.text, landed: strip(page.url())};
        },
        /** A decision's address typed: the wizard, the access-denied page, or the 404. */
        async typed(id, decision, round, name) {
            const r = await page.goto(T.address(id, decision, round)).catch(() => null);
            const o = {status: r && r.status()};
            if (T.isWizard() && o.status === 200) await T.settle(); else await idle(page);
            const s = await T.snap(name); const w = await wizInfo(page);
            o.url = strip(page.url()); o.h1 = w.h1; o.notices = s.notices;
            if (T.isWizard() && w.footer) Object.assign(o, {wizard: true, rail: w.rail, footer: w.footer});
            else { o.wizard = false; o.sentence = flat(await page.locator('.pkp_structure_main, [role="main"], main').first().innerText({timeout: 2000}).catch(async () => page.locator('body').innerText()), 300); }
            return o;
        },
        async log(name) {
            await T.panel().getByRole('button', {name: /Activity Log/}).first().click();
            await T.top().locator('table tbody tr td').first().waitFor({timeout: 30000}).catch(() => {}); await idle(page); await page.waitForTimeout(400);
            const rows = await T.top().locator('table tbody tr.gridRow').evaluateAll((e) => e.map((r) => r.innerText.replace(/\s+/g, ' ').trim().replace(/^Settings\s*/, '').slice(0, 200))).catch(() => []);
            await T.snap(name, {rows}); await T.close(); return rows;
        },
        async close() {
            const c = T.top().getByRole('button', {name: /^(Close|Close Panel)$/}).first();
            if (await c.count()) await c.click().catch(() => {}); else await T.top().locator('a:visible, button:visible').filter({hasText: /^\s*(Cancel|Close)\s*$/}).last().click({timeout: 5000}).catch(() => {});
            await page.waitForTimeout(700); await idle(page);
        },
        /** Participants: the row menu of <name> › item. */
        async participant(name, item) {
            const row = T.panel().locator('li').filter({hasText: name}).filter({has: page.locator('button')}).last();
            await row.getByRole('button', {name: /More Actions|Options/}).first().click(); await page.waitForTimeout(400);
            await page.getByRole('menuitem', {name: new RegExp(`^\\s*${item}`)}).first().click(); await idle(page); await page.waitForTimeout(700); await idle(page);
        },
        async removeParticipant(name) {
            await T.participant(name, 'Remove'); const w = (await windows(page)).pop();
            await T.top().getByRole('button', {name: /^(OK|Remove|Yes)$/}).last().click(); await page.waitForTimeout(900); await idle(page);
            return {asked: w && w.text.slice(0, 200), participants: (await wfInfo(page)).participants};
        },
        /** The older upload wizard already open: component, file, "Continue" twice, "Complete". */
        async upload(file) {
            const w = page.getByRole('dialog').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last(); await w.waitFor({timeout: 30000});
            const input = w.locator('input[type="file"]'); await input.waitFor({state: 'attached', timeout: 30000}); const g = w.locator('select[id^="genreId"]');
            if (await g.count()) { const v = await g.locator('option').evaluateAll((e) => (e.find((x) => x.value) || {}).value); if (v) await g.selectOption(v); }
            const cont = w.getByRole('button', {name: 'Continue', exact: true});
            await input.setInputFiles(file); await cont.waitFor({timeout: 30000}); await page.waitForTimeout(800); await idle(page); await cont.click(); await page.waitForTimeout(1200); await idle(page); await cont.click(); await page.waitForTimeout(800); await idle(page);
            await w.getByRole('button', {name: 'Complete', exact: true}).click(); await w.waitFor({state: 'hidden', timeout: 30000}).catch(() => {}); await idle(page); await page.waitForTimeout(700);
        },
        /** "Upload/Select Files" number <nth> of the stage: "Upload File", then the window's own "OK" with the new row ticked. */
        async uploadInto(nth, file) {
            await page.getByRole('button', {name: 'Upload/Select Files', exact: true}).nth(nth).click(); await idle(page);
            const w = page.getByRole('dialog').filter({has: page.locator('input[name="allStages"]')}).last(); await w.waitFor({timeout: 30000}); const up = w.getByRole('link', {name: /Upload File/}).first(); await up.waitFor({timeout: 30000}); await idle(page); await up.click(); await idle(page);
            await T.upload(file); await page.waitForTimeout(800); await idle(page);
            const box = T.top().locator(`tr:has-text("${path.basename(file)}") input[type=checkbox]`).first(); if (await box.count() && !(await box.isChecked().catch(() => true))) await box.check({force: true}).catch(() => {});
            await T.top().locator('button:visible, a:visible').filter({hasText: /^\s*(Save|OK)\s*$/}).last().click(); await page.waitForTimeout(900); await idle(page);
        },
    };
    return T;
}
module.exports = {REPO, PDF, MD, D, flat, strip, wfInfo, wizInfo, windows, tools};
