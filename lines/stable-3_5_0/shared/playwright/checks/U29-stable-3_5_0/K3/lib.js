// U29 "Review setup & review forms" on stable-3_5_0, claim check chunk K3: helpers of k3.js (the entry
// script, which says how to run it); requiring this file runs nothing. Built on U28's K3/lib.js (bookkeeping,
// browsers, the wizard, the editor's window). Here: this chunk's scratch journal, the "Reviewer Guidance" form
// as data, the upload windows a stage offers, the tour of a Settings page's tabs.
const path = require('path');
const {tag, idle} = require('../../../probe');
const L = require('../../U28-stable-3_5_0/K3/lib');
const {REPO, flat, sleep, fact, snap, topWindow} = L;
const {waitForEditorReady, editorIdOf} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/support/richtext.js'));

const WINDOW = 'How to ensure all files are anonymized';
const SIX = ['Accept Submission', 'Revisions Required', 'Resubmit for Review', 'Resubmit Elsewhere', 'Decline Submission', 'See Comments'];
const X = 'externalReviewer';
/** key → [given, family, role, the one app that has it] */
const PEOPLE = {
    mgr: ['Mona', 'Manager', 'manager'], ed: ['Edda', 'Editor', 'editor'], se: ['Sena', 'Section', 'sectionEditor'], fund: ['Fay', 'Funding', 'funding'],
    ce: ['Cora', 'Copy', 'copyeditor'], au: ['Avery', 'Author', 'author'], rv1: ['Rhea', 'Revone', X], rv2: ['Robin', 'Revtwo', X],
    rv3: ['Rudy', 'Revthree', X], rv4: ['Ruth', 'Revfour', X], irv: ['Ines', 'Internal', 'internalReviewer', 'omp'],
};
async function journal(app, prefix, extra = {}, keys = Object.keys(PEOPLE)) {
    const J = tag(`u29vk3${prefix}`); const u = {}; const n = {}; const users = [];
    for (const k of keys) {
        const [g, f, role, only] = PEOPLE[k];
        if (only && only !== app.name) continue;
        u[k] = `${J}${k}`; n[k] = `${g} ${f}`; users.push({username: u[k], givenName: g, familyName: f, roles: [role]});
    }
    const {context, ...rest} = extra;
    const ctx = await app.api.createContext({tag: J, context: {contactName: 'Carla Contact', contactEmail: `${J}contact@mail.test`, ...(context || {})}, users, ...rest});
    fact(`context ${prefix}`, {path: J, id: ctx.contextId});
    return {J, id: ctx.contextId, u, n};
}
const asks = (j, status, ...ks) => ks.map((k) => ({username: j.u[k], status}));
const team = (j, ...ks) => ks.map((k) => ({username: j.u[k], role: {ed: 'editor', fund: 'funding', ce: 'copyeditor'}[k] || 'sectionEditor'}));

/** Polls a read of the screen until it holds; says what did not come. */
async function until(read, what, ms = 15000) {
    for (const end = Date.now() + ms; ;) { if (await read().catch(() => false)) return; if (Date.now() > end) throw new Error(`not on screen within ${ms} ms: ${what}`); await sleep(50); }
}
/** The app keeps a closed window's slot for 450 ms and drops a press inside it (patterns.md pitfall 4f): its own timer, on the page's clock. */
const pastSlot = (a) => a.page.evaluate(() => new Promise((ok) => setTimeout(ok, 500)));
const filled = (d, n = 20) => until(async () => (await d.innerText()).trim().length > n, 'the window\'s text');

// ---------------------------------------------------------------------------------------------------
// "Reviewer Guidance"
async function guidance(a, {ctx = a.ctx, tab = 'Reviewer Guidance'} = {}) {
    const S = new L.ReviewSettingsPage(a.page, ctx);
    await a.page.goto(a.app.url(`/index.php/${ctx}/user/profile`));   // a hash-only address would not reload the page
    await S.goto(tab); await idle(a.page);
    if (tab === 'Reviewer Guidance') await ready(a);
    return S;
}
async function reopen(a, S) { await S.reloadAndOpen('Reviewer Guidance'); await idle(a.page); await ready(a); }
/** Every box in view has its editor started. */
async function ready(a) {
    await a.page.waitForFunction(() => {
        const f = [...document.querySelectorAll('#reviewerGuidance iframe')].filter((i) => i.getClientRects().length);
        return f.length > 0 && f.every((i) => { const e = window.tinymce && window.tinymce.get(i.id.replace(/_ifr$/, '')); return e && e.initialized; });
    }, null, {timeout: 45000});
}
const frameOf = (a, setting, locale = 'en') => a.page.locator(`iframe[id^="reviewerGuidance-${setting}-control"][id*="${locale}"]`).first();
/** Keys into a box, as a person types them: click, select all, Delete, the text. The caret stays in. */
async function type(a, setting, text, {locale = 'en', keep = false} = {}) {
    const f = frameOf(a, setting, locale); await waitForEditorReady(a.page, await editorIdOf(f));
    const body = f.contentFrame().locator('body'); await body.click();
    if (!keep) { await a.page.keyboard.press('Control+a'); await a.page.keyboard.press('Delete'); }
    if (text) await a.page.keyboard.type(text, {delay: 8});
    if (!keep) await until(async () => (await body.innerText()).trim() === text.trim(), `"${text}" in ${setting}`);
}
const caretOut = async (a) => { await a.page.getByRole('heading', {name: 'Workflow Settings'}).click(); await a.page.waitForFunction(() => document.activeElement.tagName !== 'IFRAME', null, {timeout: 5000}); };
/** The form as data, top to bottom. */
const form = (a) => a.page.locator('#reviewerGuidance').evaluate((root) => {
    const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const t = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    return {
        switch: [...root.querySelectorAll('.pkpFormLocales > *')].filter(vis).map((e) => `${e.tagName}:${t(e)}${/isActive/.test(e.className) ? ' (pressed)' : ''}`),
        boxes: [...root.querySelectorAll('.pkpFormGroup__locale, .pkpFormField--options')].filter(vis).map((g) => ({
            text: t(g).slice(0, 200), help: [...g.querySelectorAll('.pkpFormField__description')].filter(vis).map(t),
            frames: [...g.querySelectorAll('iframe')].filter(vis).map((i) => `${i.id.replace(/^reviewerGuidance-|_ifr$/g, '')} = ${i.contentDocument.body.innerText.trim().replace(/\s+/g, ' ')}`),
            tools: [...g.querySelectorAll('.tox-toolbar__primary button')].map((b) => b.getAttribute('aria-label') || b.title), other: [...g.querySelectorAll('textarea, input:not([type=checkbox])')].filter(vis).map((e) => e.outerHTML.slice(0, 80)),
        })),
        ticks: [...root.querySelectorAll('input[type=checkbox]')].map((b) => ({name: b.name, checked: b.checked})),
        buttons: [...root.querySelectorAll('button')].filter((b) => vis(b) && !b.closest('.tox')).map((b) => `${t(b)}${b.disabled ? ' (greyed)' : ''}`),
        foot: [...root.querySelectorAll('.pkpFormPage__status')].map(t).filter(Boolean),
    };
});
/** "Save" pressed alone: the request, what the foot said, the notices. */
async function save(a, S, label) {
    const w = a.page.waitForResponse((r) => /\/api\/v1\/contexts\//.test(r.url()) && r.request().method() !== 'GET', {timeout: 30000}).catch(() => null);
    await S.guidance.saveButton.click(); const r = await w;
    const said = await S.guidance.savedStatus.first().waitFor({timeout: 15000}).then(() => true).catch(() => false);
    const s = await snap(a.page, label);
    return {status: r && r.status(), saved: said, foot: (await form(a)).foot, notices: s.notices};
}

// ---------------------------------------------------------------------------------------------------
// The upload windows of whatever stage is on screen
const wizard = (a) => a.page.locator('[role=dialog]').filter({has: a.page.locator('div[id^="fileUploadWizard"]')}).last();
async function wizardReady(a) {
    const box = wizard(a).locator('.pkp_controller_fileUpload').first(); const refused = a.page.getByText('You are not allowed to add and edit these files.').filter({visible: true});
    await box.or(refused).first().waitFor({state: 'attached', timeout: 30000}); await idle(a.page);
}
async function readWizard(a, label) {
    await wizardReady(a); await snap(a.page, label);
    const w = wizard(a);
    if (!(await w.count())) { const d = a.page.locator('[role=dialog]:visible').last(); return {refused: flat(await d.getByText('You are not allowed').first().innerText(), 100), title: flat(await d.locator('h1').first().innerText(), 80)}; }
    return {title: flat(await w.locator('h1').first().innerText().catch(() => null), 100), link: await w.getByRole('link', {name: WINDOW, exact: true}).count(), any: await w.locator('a, button').filter({hasText: /anonymi/i}).count()};
}
/** The link pressed: its window, then `answer`, and what is left on screen. */
async function pressLink(a, label, answer) {
    await wizard(a).getByRole('link', {name: WINDOW, exact: true}).click();
    const d = a.page.getByRole('dialog', {name: WINDOW}).last(); await d.waitFor({timeout: 15000}); await filled(d);
    await snap(a.page, label); const t = await topWindow(a.page);
    await d.getByRole('button', {name: answer, exact: true}).click(); await d.waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await pastSlot(a); await idle(a.page);
    return {buttons: t.buttons, headings: t.headings, text: t.text, after: {window: await d.count(), wizard: await wizard(a).isVisible().catch(() => false), title: flat(await wizard(a).locator('h1').first().innerText().catch(() => null), 80)}};
}
async function leaveWizard(a) {
    const w = wizard(a); if (!(await w.count())) { await a.page.locator('[role=dialog]:visible').last().getByRole('button', {name: 'Close', exact: true}).first().click(); await pastSlot(a); return; }
    await w.locator('a, button').filter({hasText: /^\s*Cancel\s*$/}).filter({visible: true}).first().click();
    await w.waitFor({state: 'hidden', timeout: 20000}).catch(() => {}); await pastSlot(a); await idle(a.page);
}
/** Every "Upload" and "Upload/Select Files" button of the open stage, pressed one after another; the select window's own upload link too. */
async function uploads(a, label) {
    const out = [];
    const list = () => a.page.getByRole('button', {name: /^(Upload|Upload\/Select Files|Upload File)$/}).filter({visible: true});
    const n = await list().count(); const names = await list().allInnerTexts();
    for (let i = 0; i < n; i++) {
        const e = {button: names[i].trim(), panel: await list().nth(i).evaluate((b) => { let p = b; while (p && !(p.querySelector && p.querySelector('table, h3'))) p = p.parentElement; const h = p && p.querySelector('h3, caption, [class*=heading]'); return h ? h.innerText.trim().slice(0, 60) : null; })};
        try {
            await list().nth(i).click();
            if (/Select/.test(e.button)) {
                const win = a.page.locator('[role=dialog]').filter({has: a.page.locator('.pkp_controllers_grid')}).last(); const up = win.getByRole('link', {name: /^\s*Upload /}).first(); await up.waitFor({timeout: 30000}); await idle(a.page);
                e.inWindow = `${flat(await win.locator('h1').first().innerText().catch(() => ''), 80)} › ${flat(await up.innerText())}`;
                await up.click(); Object.assign(e, await readWizard(a, `${label}-${i}`)); await leaveWizard(a);
                await a.page.locator('[role=dialog]:visible').last().getByRole('button', {name: 'Close', exact: true}).first().click(); await win.waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await pastSlot(a); await idle(a.page);
            } else { Object.assign(e, await readWizard(a, `${label}-${i}`)); await leaveWizard(a); }
        } catch (err) { e.FAILED = flat(err.message, 250); await snap(a.page, `${label}-${i}-failed`).catch(() => {}); out.push(e); break; }
        out.push(e);
    }
    return out;
}
/** A submission's workflow at its current stage; `stage` presses a side-menu entry first. */
async function workflow(a, s, {author = false, stage} = {}) {
    await a.page.goto(a.app.url(`/index.php/${a.ctx}/user/profile`));
    await a.page.goto(a.app.url(`/index.php/${a.ctx}/dashboard/${author ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${s.id}`));
    await a.page.getByRole('heading', {name: /^(Workflow|Publication|Preprint):/}).first().waitFor({timeout: 45000}).catch(() => {});
    await a.page.locator('[role=dialog] table').filter({visible: true}).first().waitFor({timeout: 30000}).catch(() => {}); await idle(a.page);
    if (stage) { const l = a.page.getByRole('link', {name: stage, exact: true}).filter({visible: true}).first(); if (await l.count()) { await l.click(); await idle(a.page); } }
}

// ---------------------------------------------------------------------------------------------------
/** Every tab and side tab of a Settings page, pressed in turn; which of them show a recommendation. */
async function tour(a, address, label) {
    await a.page.goto(a.app.url(address)); await idle(a.page); const out = [];
    // The first tab strip in view inside `scope`, so a side tab is never taken for a top one.
    const tabs = (scope) => a.page.evaluate((sel) => {
        const vis = (e) => e.getClientRects().length > 0; const root = sel ? document.getElementById(sel) : document.querySelector('main'); const strip = root && [...root.querySelectorAll('[role=tablist]')].find(vis);
        return strip ? [...strip.querySelectorAll('[role=tab]')].filter(vis).map((x) => ({id: x.id, panel: x.getAttribute('aria-controls'), name: x.innerText.trim().replace(/\s+/g, ' ')})) : [];
    }, scope);
    const read = async (where) => {
        const s = await snap(a.page, `${label}-${String(out.length).padStart(2, '0')}`); const main = s.text.main || '';
        const values = await a.page.locator('main input, main option, main textarea').evaluateAll((e) => e.map((x) => (x.tagName === 'OPTION' ? x.text : x.value)).join('\n'));
        out.push({where, six: SIX.filter((x) => main.includes(x) || values.includes(x)), word: (main.match(/.{0,60}recommend.{0,60}/gi) || []).map((x) => x.trim())});
    };
    const walk = async (trail, scope, depth) => {
        const here = depth < 3 ? await tabs(scope) : [];
        if (!here.length) return read(trail);
        for (const t of here) {
            const tab = a.page.locator(`[role=tab][id="${t.id}"]`).filter({visible: true}).first(); await tab.click();
            await until(async () => (await tab.getAttribute('aria-selected')) === 'true', `the tab "${t.name}" open`); await idle(a.page);
            if (t.panel) await walk(`${trail} › ${t.name}`, t.panel, depth + 1); else await read(`${trail} › ${t.name}`);
        }
    };
    await walk(label, null, 0);
    return out;
}
const summary = (rows) => ({screens: rows.length, visited: rows.map((r) => r.where), hits: rows.filter((r) => r.six.length || r.word.length)});

/** Lists and quotes as the browser draws them inside `sel`. */
const drawn = (page, sel) => page.locator(sel).last().evaluate((root) => ({
    parts: [...root.querySelectorAll('ul, ol, blockquote, p')].filter((e) => e.getClientRects().length).map((e) => { const c = getComputedStyle(e); const li = e.querySelector('li'); return {tag: e.tagName, text: e.innerText.trim().slice(0, 40), listStyle: li ? getComputedStyle(li).listStyleType : null, indent: `${c.marginLeft}/${c.paddingLeft}`, gap: `${c.marginTop}/${c.marginBottom}`}; }),
}));

module.exports = {...L, until, pastSlot, filled, WINDOW, SIX, journal, asks, team, guidance, reopen, ready, frameOf, type, caretOut, form, save, wizard, wizardReady, readWizard, pressLink, leaveWizard, uploads, workflow, tour, summary, drawn};
