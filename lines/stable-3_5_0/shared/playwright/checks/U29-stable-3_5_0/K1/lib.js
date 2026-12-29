// U29 "Review setup & review forms" on stable-3_5_0, claim check K1: helpers of k1.js (the entry script, which says how
// to run it). On top of U27-stable-3_5_0/K3/lib.js (one browser per role, sections whose failure is recorded, the "Add
// Reviewer" and "Edit" windows as data): the Workflow Settings tabs, the "Setup" form and its foot, the reminder sliders,
// the side menu. Nothing here asserts.
const makeBase = require('../../U27-stable-3_5_0/K3/lib');

const SLIDERS = ['Review Request Response - Before Due Date', 'Review Request Response - After Due Date', 'Review Submission - Before Due Date', 'Review Submission - After Due Date'];
const NUM = {response: 'numWeeksPerResponse', completion: 'numWeeksPerReview', minimum: 'numReviewsPerSubmission'};

module.exports = (app) => {
    const L = makeBase(app);
    const {T, flat, sleep, idle, kit, snap, fact} = L;
    const WORD = {ojs: 'Journal', omp: 'Press', ops: 'Server'}[app.name];
    const {ReviewSettingsPage} = require(`${L.LINE}/shared/playwright/pages/ReviewSettingsPages.js`);

    /** A scratch context: people {key: [given, family, [roles]]}. */
    async function context(prefix, people, extra = {}) {
        const J = kit.tag(`u29vk1${prefix}`);
        const u = {}, name = {};
        const users = Object.entries(people).map(([k, [g, f, roles, more]]) => {
            u[k] = `${J}${k.toLowerCase()}`; name[k] = `${g} ${f}`;
            return {username: u[k], givenName: g, familyName: f, roles, ...(more || {})};
        });
        const {context: cx, admin, ...rest} = extra;
        if (admin) users.push({username: 'admin', roles: admin});
        const r = await app.api.createContext({tag: J, context: {name: `K1 ${prefix} ${J}`, acronym: 'KO', country: 'CA', contactName: 'Connie Contact', contactEmail: `${J}c@mail.test`, ...(cx || {})}, users, ...rest});
        fact(`context-${prefix}`, {J, id: r.contextId});
        return {J, id: r.contextId, u, name};
    }

    // ---- Workflow Settings: the tabs --------------------------------------------
    const wf = (ctx, hash = '') => `/index.php/${ctx}/management/settings/workflow${hash}`;
    /** Address, every top tab, the side tabs on screen, which are selected. */
    async function tabs(a) {
        const all = await a.page.locator('main [role="tab"]').evaluateAll((els) => els.map((e) => ({
            id: e.id.replace(/-button$/, ''), text: e.innerText.replace(/\s+/g, ' ').trim(), sel: e.getAttribute('aria-selected') === 'true',
            top: !e.parentElement.closest('[role="tabpanel"]'), vis: e.getClientRects().length > 0})));
        const top = all.filter((t) => t.top), side = all.filter((t) => !t.top && t.vis);
        return {hash: new URL(a.page.url()).hash, top: top.map((t) => `${t.sel ? '*' : ''}${t.text}`), side: side.map((t) => `${t.sel ? '*' : ''}${t.text}`), ids: {top: top.map((t) => t.id), side: side.map((t) => t.id)}};
    }
    const short = (t) => `${t.hash || '(none)'} ${t.top.filter((x) => x[0] === '*').join()} › ${t.side.filter((x) => x[0] === '*').join()}`;
    async function goWf(a, ctx, hash = '') {
        await a.page.goto(`/index.php/${ctx}/user/profile`); // another screen first: a change of the hash alone loads nothing
        await a.page.goto(wf(ctx, hash)); await landed(a);
    }
    /** Settled: requests quiet, a tab selected, and address and tabs the same over three reads 200 ms apart (the address follows a press by 100 ms). */
    async function landed(a) {
        await idle(a.page); await a.page.locator('main [role="tab"][aria-selected="true"]').first().waitFor({timeout: 15000}).catch(() => {});
        let last = null; let same = 0;
        for (let i = 0; i < 40 && same < 2; i++) { const now = JSON.stringify(await tabs(a).catch(() => null)); same = now === last ? same + 1 : 0; last = now; if (same < 2) await sleep(200); }
        await idle(a.page);
    }
    async function press(a, id) { const b = a.page.locator(`main [id="${id}-button"]`).first(); await b.click(); await a.page.waitForFunction((x) => { const e = document.getElementById(`${x}-button`); return e && e.getAttribute('aria-selected') === 'true' && location.hash === `#${x}`; }, id, {timeout: 4000}).catch(() => {}); await landed(a); }
    async function reload(a) { const t0 = Date.now(); await a.page.reload(); await landed(a); return a.since(t0).dialogs; }
    async function openSetup(a, ctx) { await goWf(a, ctx); await press(a, 'review'); await press(a, 'reviewSetup'); await setup(a).locator('input[name="numWeeksPerResponse"]').waitFor({timeout: T}); }
    /** Reload, then "Review" and "Setup" again. */
    async function reopenSetup(a) { const d = await reload(a); await press(a, 'review'); await press(a, 'reviewSetup'); return d; }

    // ---- the "Setup" form ---------------------------------------------------------
    const setup = (a) => a.page.locator('#reviewSetup');
    const num = (a, k) => setup(a).locator(`input[name="${NUM[k]}"]`);
    const mode = (a, label) => setup(a).getByRole('radio', {name: label, exact: true});
    const saveBtn = (a, panel = 'reviewSetup') => a.page.locator(`#${panel}`).getByRole('button', {name: 'Save', exact: true});
    /** The form's values. */
    const values = (a) => setup(a).evaluate((p, SL) => {
        const lab = (e) => (e.closest('label') ? e.closest('label').innerText.trim() : null);
        const o = {mode: [...p.querySelectorAll('input[type=radio]')].filter((r) => r.checked).map(lab).join() || null, ticked: [...p.querySelectorAll('input[type=checkbox]')].filter((c) => c.checked).map((c) => c.name)};
        for (const n of ['numWeeksPerResponse', 'numWeeksPerReview', 'numReviewsPerSubmission']) o[n] = p.querySelector(`input[name="${n}"]`).value;
        o.sliders = [...p.querySelectorAll('[role=slider]')].map((s) => s.getAttribute('aria-valuetext'));
        return o;
    }, SLIDERS);
    /** A panel's form after a press on "Save": reasons, foot, the button. */
    const foot = (a, panel = 'reviewSetup') => a.page.locator(`#${panel}`).evaluate((p) => {
        const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
        const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.-screenReader');
        const save = [...p.querySelectorAll('button')].find((b) => f(b.innerText) === 'Save');
        const y = (e) => Math.round(e.getBoundingClientRect().top + window.scrollY);
        const act = document.activeElement;
        return {
            reasons: [...p.querySelectorAll('.pkpFieldError')].filter(vis).map((e) => {
                const box = (e.closest('.pkpFormField') || p).querySelector('input'); const c = getComputedStyle(e);
                return {text: f(e.innerText), under: box ? box.name : null, value: box ? box.value : null, belowBox: box ? y(e) >= y(box) : null, color: c.color, background: c.backgroundColor, invalid: box ? box.getAttribute('aria-invalid') : null};
            }),
            summary: [...p.querySelectorAll('.pkpFormErrors')].filter(vis).map((e) => [...e.childNodes].map((n) => (n.nodeType === 3 ? n.textContent : n.classList && n.classList.contains('-screenReader') ? '' : n.innerText || '')).join(' ').replace(/\s+/g, ' ').trim()),
            summaryY: [...p.querySelectorAll('.pkpFormErrors')].filter(vis).map(y), saveY: save ? y(save) : null, firstFieldY: p.querySelector('.pkpFormField') ? y(p.querySelector('.pkpFormField')) : null,
            jump: [...p.querySelectorAll('button')].filter(vis).map((b) => f(b.innerText)).filter((t) => /Jump/.test(t)),
            status: [...p.querySelectorAll('.pkpFormPage__status')].map((e) => f(e.innerText)).filter(Boolean),
            saveDisabled: save ? save.disabled : null, focus: act ? `${act.tagName.toLowerCase()}${act.name ? `[${act.name}]` : ''} ${f(act.innerText).slice(0, 30)}` : null,
        };
    });
    const isPut = (r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() === 'POST';
    /** Press a panel's own "Save" and watch the page for `ms`: the request, the foot as it changes, the notices. */
    async function save(a, {panel = 'reviewSetup', ms = 7500, label = null} = {}) {
        const page = a.page; const t0 = Date.now();
        const answered = page.waitForResponse(isPut, {timeout: 15000}).catch(() => null);
        await saveBtn(a, panel).click({timeout: 8000});
        const line = []; let last = null; const notices = new Set(); let done = 0;
        while (Date.now() - t0 < ms && !(ms <= 2500 && done > 5)) { // a full watch (ms 7500) sees "Saved" go; a short one ends 0.6 s after the outcome shows
            const s = await page.evaluate((id) => {
                const p = document.getElementById(id);
                return {status: [...p.querySelectorAll('.pkpFormPage__status')].filter((e) => e.getClientRects().length).map((e) => e.innerText.trim()).join(' + '),
                    disabled: ([...p.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Save') || {}).disabled,
                    notices: [...document.querySelectorAll('.pkpNotification')].filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim())};
            }, panel).catch(() => null);
            if (s) { s.notices.forEach((n) => notices.add(n)); const k = `${s.status}|${s.disabled}`; if (k !== last) { line.push(`${Date.now() - t0} ms: "${s.status}" save ${s.disabled ? 'grey' : 'live'}`); last = k; } if (/Saved/.test(s.status) || (s.disabled && !/Saving/.test(s.status) && s.notices.length)) done++; }
            await sleep(100);
        }
        const r = await answered; const o = {http: r ? r.status() : 'no request', line, notices: [...notices], dialogs: a.since(t0).dialogs};
        if (r && r.status() >= 400) o.answer = flat(await r.text().catch(() => ''), 300);
        if (label) { const s = await snap(a, label); o.snap = s.name; o.screenNotices = s.notices; }
        return o;
    }
    /** Press "Save" for a refusal and read what stands there once the reasons are in. */
    async function refused(a, label) {
        const t0 = Date.now(); const answered = a.page.waitForResponse(isPut, {timeout: 15000}).catch(() => null);
        await saveBtn(a).click({timeout: 8000}); const r = await answered;
        await setup(a).locator('.pkpFieldError').first().waitFor({timeout: 8000}).catch(() => {}); await sleep(300);
        const live = await a.page.locator('.pkpNotification').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
        const o = {http: r ? r.status() : 'no request', noticesOnScreen: live, ...(await foot(a))};
        if (label) { const s = await snap(a, label); o.snap = s.name; o.notices = s.notices; }
        o.dialogs = a.since(t0).dialogs;
        return o;
    }

    // ---- the reminder sliders ------------------------------------------------------
    const handle = (a, i) => setup(a).getByRole('slider', {name: SLIDERS[i], exact: true});
    const wrap = (a, i) => setup(a).locator('div.max-w-lg').filter({has: a.page.getByRole('slider', {name: SLIDERS[i], exact: true})});
    const readout = async (a, i) => flat(await wrap(a, i).locator('.w-48').innerText(), 80);
    const sliderAll = async (a) => Promise.all([0, 1, 2, 3].map((i) => readout(a, i)));

    // ---- the side menu ---------------------------------------------------------------
    const navOf = (a) => a.page.locator('nav').filter({visible: true}).evaluateAll((ns) => ns.map((n) => ({
        name: n.getAttribute('aria-label'), entries: [...n.querySelectorAll('a, button, [role=button], [role=treeitem]')].filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)})).filter((n) => n.entries.length));
    const settingsHead = (a) => a.page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('button', {name: 'Settings', exact: true});

    return {...L, WORD, SLIDERS, ReviewSettingsPage, context, wf, tabs, short, landed, goWf, press, reload, openSetup, reopenSetup, setup, num, mode, saveBtn, formValues: values, foot, save, refused, handle, wrap, readout, sliderAll, navOf, settingsHead};
};
