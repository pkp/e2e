// Helpers of k2.js beside this file (U40 on stable-3_5_0, chunk K2). Requiring it runs nothing.
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
const {screen, shot, record, idle, outFile, signIn, launch, sql} = kit;

const T = 30_000;
const ROOT = path.join(__dirname, '../../../../../../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1200) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

// ---- the app lock: taken here, given up between screens once held for HOLD seconds (U10's i1230.js has the pattern)
const HOLD = 150;
let holder = null, since = 0, lockApp = null;
const take = () => new Promise((resolve, reject) => {
    if (holder) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', lockApp, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; since = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const locked = (fn) => kit.forEachApp(async (app) => { lockApp = app.name; await take(); try { await fn(app); } finally { await give(); } });
const yieldLock = async () => { if (holder && Date.now() - since > HOLD * 1000) { await give(); await take(); } };

/** facts file, `step()` that records a failure and goes on, `snap()`. */
function book(app, part) {
    const facts = {app: app.name, line: app.line || 'main', part};
    const file = outFile(`facts-${part}.json`);
    const fact = (k, v) => { facts[k] = v; fs.writeFileSync(file, JSON.stringify(facts, null, 1)); console.log(`[${app.name}] ${k}`, JSON.stringify(v).slice(0, 700)); };
    async function snap(page, name) {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), screenError: flat(e.message, 300)}; }
        record(`${part}-${name}`, s);
        await shot(page, `${part}-${name}`, {viewport: true}).catch(() => {});
        await yieldLock();
        return s;
    }
    async function step(page, name, fn) {
        try { const v = await fn(); if (v !== undefined) fact(name, v); return v; } catch (e) {
            fact(`${name}.FAILED`, flat(e.stack || e.message, 700));
            await snap(page, `${name}-FAILED`).catch(() => {});
            return null;
        }
    }
    return {facts, fact, snap, step};
}

/** A signed-in browser of its own for one account: {page, wf, dialogs, close}. */
async function as(app, ctx, username) {
    const {page, close} = await launch(app);
    const dialogs = [];
    page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: flat(d.message(), 200)}); if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {}); });
    await signIn(page, username, {contextPath: ctx});
    const wf = new WorkflowPage(page, `${ctx}/en`, {labels: app.name === 'ops' ? {publicationGroup: 'Preprint'} : {}, appContext: {capabilities: {hasInternalReview: app.name === 'omp'}}});
    return {app, ctx, page, wf, dialogs, close, username};
}

/** Open a publication page of a submission by address and menu entry, and wait until its form stands. */
async function openPage(u, id, label = 'Title & Abstract', {author = false, form = true} = {}) {
    await u.page.goto('about:blank');
    if (author) await u.wf.gotoAuthor(id); else await u.wf.gotoEditorial(id);
    await u.wf.selectPage(label);
    if (form) await u.wf.primaryColumn().locator('.pkpForm').first().waitFor({timeout: T});
    if (label === 'Title & Abstract') {
        for (const f of ['title', 'subtitle', 'abstract']) await u.page.waitForFunction((x) => [...(window.tinymce ? window.tinymce.get() : [])].some((e) => e.id.startsWith(`titleAbstract-${x}-control-`) && e.initialized), f, {timeout: T});
    }
    await idle(u.page);
    await sleep(1300); // the counter is drawn a second after the box
}

/** What the open form shows, field by field. */
const readForm = (page) => page.evaluate(() => {
    const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
    const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const col = document.querySelector('[data-cy="workflow-primary-items"]') || document.querySelector('.submissionWizard') || document.body;
    const forms = [...col.querySelectorAll('.pkpForm')].filter(vis);
    return {
        heading: t([...document.querySelectorAll('[role="dialog"] h2')].filter(vis)[0]),
        header: t(document.querySelector('[data-cy="sidemodal-header"] p')),
        controlsLeft: t(document.querySelector('[data-cy="workflow-controls-left"]')),
        controlsRight: t(document.querySelector('[data-cy="workflow-controls-right"]')),
        above: [...col.children].filter(vis).map((c) => t(c).slice(0, 160)),
        bar: [...col.querySelectorAll('.pkpFormLocales')].filter(vis).map((b) => [...b.children].map((c) => `${c.tagName.toLowerCase()}:${t(c)}${/isActive/.test(c.className) ? '*' : ''}`)),
        fields: forms.flatMap((f) => [...f.querySelectorAll('.pkpFormField')].filter(vis).map((x) => ({
            label: t(x.querySelector('.pkpFormFieldLabel')),
            aria: (x.querySelector('.pkpFormFieldLabel') || {}).textContent ? x.querySelector('.pkpFormFieldLabel').textContent.replace(/\s+/g, ' ').trim() : null,
            required: !!x.querySelector('.pkpFormFieldLabel__required'),
            description: t(x.querySelector('.pkpFormField__description')),
            id: (x.querySelector('[id*="-control"]') || {}).id || null,
            languages: t(x.querySelector('.multilingualProgress, [id*="multilingualProgress"]')),
            languagesA11y: [...x.querySelectorAll('.multilingualProgress *, [id*="multilingualProgress"] *')].map((e) => e.textContent.trim()).filter(Boolean)[0] || null,
            counter: t(x.querySelector('.pkpFormField--richTextarea__wordLimit')),
            mark: x.querySelector('.pkpFormField--richTextarea__wordLimit svg') ? {title: x.querySelector('.pkpFormField--richTextarea__wordLimit svg').getAttribute('class'), color: getComputedStyle(x.querySelector('.pkpFormField--richTextarea__wordLimit svg')).color} : null,
            error: t(x.querySelector('.pkpFieldError')),
        }))),
        footer: [...col.querySelectorAll('.pkpFormPage__footer')].filter(vis).map(t),
        errorLines: [...col.querySelectorAll('.pkpFormErrors li button')].map((b) => b.textContent.replace(/\s+/g, ' ').trim()),
        save: [...col.querySelectorAll('.pkpFormPage__footer button')].filter((b) => t(b) === 'Save').map((b) => ({disabled: b.disabled})),
    };
});

const ready = (page, id) => page.waitForFunction((i) => Boolean(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T});
const readBox = (page, id) => page.evaluate((i) => { const e = window.tinymce && window.tinymce.get(i); return e ? {html: e.getContent(), body: e.getBody().innerHTML} : null; }, id);
const boxBody = (page, id) => page.frameLocator(`[id="${id}_ifr"]`).locator('body');
const A = (l = 'en') => `titleAbstract-abstract-control-${l}`;
const TI = (l = 'en') => `titleAbstract-title-control-${l}`;
const SU = (l = 'en') => `titleAbstract-subtitle-control-${l}`;

/** Click into a formatted-text box, empty it (keys), type. A "\n" is Enter, a "\v" Shift+Enter. */
async function typeBox(page, id, text, {clear = true, delay = 15} = {}) {
    await ready(page, id);
    await boxBody(page, id).click();
    if (clear) { await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Delete'); } else await page.keyboard.press('ControlOrMeta+End');
    for (const piece of text.split(/(\n|\v)/)) {
        if (piece === '\n') await page.keyboard.press('Enter'); else if (piece === '\v') await page.keyboard.press('Shift+Enter'); else if (piece) await page.keyboard.type(piece, {delay});
    }
    await sleep(700);
    return (await readBox(page, id)).html;
}

/** The toolbar buttons drawn for one box, in order, by their names. */
const toolbar = (page, id) => page.evaluate((i) => {
    const ifr = document.getElementById(`${i}_ifr`); const box = ifr && ifr.closest('.tox-tinymce');
    if (!box) return null;
    const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    return {shown: [...box.querySelectorAll('.tox-toolbar__group .tox-tbtn, .tox-toolbar__primary .tox-tbtn')].filter(vis).map((b) => b.getAttribute('aria-label') || b.innerText), inPage: [...box.querySelectorAll('.tox-tbtn')].map((b) => b.getAttribute('aria-label') || b.innerText)};
}, id);

/** Press "Save" on the open form: what was sent, what the button's note read on the way, what stands after. */
async function pressSave(u) {
    const {page} = u;
    await page.evaluate(() => {
        window.__st = [];
        const read = () => { const s = [...document.querySelectorAll('[data-cy="workflow-primary-items"] .pkpFormPage__status, .pkpFormPage__footer .pkpFormPage__status')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).join('+'); if (window.__st[window.__st.length - 1] !== s) window.__st.push(s); };
        window.__stI = setInterval(read, 20); read();
    });
    const sent = [];
    const onReq = (r) => { if (r.method() !== 'GET' && /\/publications\/\d+$/.test(r.url().split('?')[0])) sent.push(r); };
    page.on('request', onReq);
    const nFrom = u.dialogs.length;
    await u.wf.primaryColumn().getByRole('button', {name: 'Save', exact: true}).click({timeout: 8000});
    await sleep(400);
    let status = 'no request', body = null;
    for (let i = 0; i < 8 && !sent.length; i++) await sleep(250);
    if (sent.length) { const r = await sent[0].response(); status = r ? r.status() : 'no answer'; if (r && status >= 400) body = flat(await r.text().catch(() => null), 500); }
    page.off('request', onReq);
    await sleep(900);
    const toasts = (await page.locator('.app__notifications .pkpNotification').allInnerTexts()).map((x) => flat(x));
    const f = await readForm(page);
    const note = await page.evaluate(() => { clearInterval(window.__stI); return window.__st; });
    return {status, body, note, toasts, footer: f.footer, errorLines: f.errorLines, save: f.save, errors: f.fields.filter((x) => x.error).map((x) => ({label: x.label, id: x.id, error: x.error})), counters: f.fields.filter((x) => x.counter).map((x) => `${x.id}: ${x.counter}${x.mark ? ` MARK ${x.mark.color}` : ''}`), dialogs: u.dialogs.slice(nFrom)};
}

const focusNow = (page) => page.evaluate(() => { const e = document.activeElement; const f = e && e.closest('.pkpFormField'); return {tag: e && e.tagName, id: e && e.id, field: f ? f.querySelector('.pkpFormFieldLabel').innerText.replace(/\s+/g, ' ').trim() : null, scroll: [...document.querySelectorAll('.pkp-modal-scroll-container, [data-cy="active-modal"] *')].filter((x) => x.scrollTop > 0).map((x) => Math.round(x.scrollTop)).slice(0, 3)}; });

/** Rows of publication_settings of one publication for the given names. */
const stored = (app, pub, names) => sql(app, `select setting_name, locale, setting_value from publication_settings where publication_id = ${pub} and setting_name in (${names.map((n) => `'${n}'`).join(',')}) order by 1, 2`).split('\n').filter(Boolean);

module.exports = {kit, T, sleep, flat, locked, yieldLock, book, as, openPage, readForm, ready, readBox, boxBody, A, TI, SU, typeBox, toolbar, pressSave, focusNow, stored, WorkflowPage};
