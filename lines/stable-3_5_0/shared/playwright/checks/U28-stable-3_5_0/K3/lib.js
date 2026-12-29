// U28 "Reviewer's review" on stable-3_5_0, claim check chunk K3: helpers of k3.js (the entry script, which
// says how to run it). Built on ../K2/lib.js (bookkeeping, browsers, the editor's row, mail); requiring
// either file runs nothing. Here: the scratch journal's people, step 3's boxes typed the way a person
// types them (keys only, no event fired by hand), the save and submit presses with everything the page
// answered, and the editor's "Review: …" window as data.
const path = require('path');
const {screen, shot, record, idle, tag, sql} = require('../../../probe');
const L = require('../K2/lib');
const {P, REPO, flat, sleep, fact, state, tabsOf} = L;
const {legacyTabLoaded, pastLegacyModalCleanup} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/support/legacy.js'));

const R = 'externalReviewer';
/** key → [given, family, roles, extra]; every part takes the ones it names. */
const PEOPLE = {
    mgr: ['Mona', 'Manager', ['manager']], ed: ['Edda', 'Editor', ['editor']], se: ['Sena', 'Section', ['sectionEditor']],
    se2: ['Sven', 'Second', ['sectionEditor']], se3: ['Stella', 'Third', ['sectionEditor']], both: ['Bo', 'Both', ['manager', 'sectionEditor']],
    opt: ['Opal', 'Optout', ['sectionEditor']], fund: ['Fay', 'Funding', ['funding']], au: ['Avery', 'Author', ['author']],
    rv1: ['Rhea', 'Revone', [R]], rv2: ['Robin', 'Revtwo', [R]], rv3: ['Rudy', 'Revthree', [R]],
    ge: ['Gina', 'Guest', ['guestEditor'], 'ojs'],
};
async function journal(app, prefix, keys, extra = {}, userExtra = {}) {
    const J = tag(`u28sk3${prefix}`);
    const u = {}; const n = {}; const users = [];
    for (const k of keys) {
        const [g, f, roles, only] = PEOPLE[k];
        if (only && only !== app.name) continue;
        u[k] = `${J}${k}`; n[k] = `${g} ${f}`;
        users.push({username: u[k], givenName: g, familyName: f, roles, ...(userExtra[k] || {})});
    }
    const {context, ...rest} = extra;
    const ctx = await app.api.createContext({tag: J, context: {contactName: 'Carla Contact', contactEmail: `${J}contact@mail.test`, ...(context || {})}, users, ...rest});
    fact(`context ${prefix}`, {path: J, id: ctx.contextId});
    return {J, id: ctx.contextId, u, n, contact: `${J}contact@mail.test`};
}

// ---------------------------------------------------------------------------------------------------
// Step 3.
const box = (a, which) => (which === 'private' ? a.W.privateCommentsBody : a.W.commentsBody);
async function editorsReady(page) {
    await page.waitForFunction(() => {
        const mce = window.tinymce; const shown = (mce ? mce.get() : []).filter((e) => /^comments/.test(e.id) && e.getContainer() && e.getContainer().getClientRects().length);
        return shown.length >= 2 && shown.every((e) => e.initialized);
    }, null, {timeout: 45000});
    await sleep(600);
}
/** Open the wizard and walk to step 3, whatever is left to press. `form`: the assignment carries a review form. */
async function toStep3(a, id, {form = false, before = null} = {}) {
    await a.W.goto(id);
    const now = await a.page.locator('[role=tab][aria-selected=true]').first().innerText();
    if (/^\s*1\./.test(now)) { await a.W.expectStep(1); if (before) await before(); await a.W.accept(); await a.W.continueToStep3(); }
    else if (/^\s*2\./.test(now)) { await a.W.expectStep(2); await a.W.continueToStep3(); } else await a.W.selectStep(3).catch(() => {});
    await a.W.expectStep(3); await a.W.expectReviewerFilesSettled(); await idle(a.page);
    if (!form) await editorsReady(a.page);
}
/** Step 3 opened by its address (after a loss, a save or a submit). */
async function reopen3(a, id, {form = false} = {}) {
    await a.page.goto(a.W.url(id, 3)); await a.W.expectOpen(); await a.W.expectStep(3); await idle(a.page);
    if (!form) await editorsReady(a.page);
}
/** Keys into a box; `replace` empties it first with the keyboard, `text: ''` leaves it empty. The caret stays in. */
async function typeBox(a, which, text, {replace = false} = {}) {
    await box(a, which).click(); await sleep(150);
    if (replace) { await a.page.keyboard.press('Control+a'); await a.page.keyboard.press('Delete'); } else await a.page.keyboard.press('Control+End');
    if (text) await a.page.keyboard.type(text, {delay: 8});
    await sleep(300);
}
const caretOut = async (a) => { await a.page.locator('main h1, h1').first().click(); await sleep(400); };
async function boxes(a) {
    const rec = a.W.recommendationSelect;
    return {
        ae: flat(await box(a, 'both').innerText({timeout: 8000}).catch(() => '(no box)'), 200).trim(), eo: flat(await box(a, 'private').innerText({timeout: 8000}).catch(() => '(no box)'), 200).trim(),
        rec: (await rec.count()) ? flat(await rec.evaluate((s) => s.selectedOptions[0].text)) : null,
    };
}
const pick = async (a, label) => { if (await a.W.recommendationSelect.count()) await a.W.recommendationSelect.selectOption({label}); };
/** Everything that says "refused" or "saved" on the page: marks, the box under the buttons, spinners, buttons. */
const marks = (page) => page.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const t = (e) => (e.innerText || '').trim().replace(/\s+/g, ' ');
    const f = document.querySelector('#reviewStep3Form') || document;
    const inView = (e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; };
    return {
        errors: [...f.querySelectorAll('label.error')].filter((e) => vis(e) && t(e)).map((e) => ({for: e.getAttribute('for'), text: t(e), inView: inView(e), under: e.previousElementSibling ? e.previousElementSibling.id || e.previousElementSibling.tagName : null})),
        messageBox: [...document.querySelectorAll('#reviewStep3MessageBox')].filter(vis).map(t),
        spinners: [...document.querySelectorAll('.pkp_spinner, .pkpSpinner, .is_visible.pkp_spinner')].filter((e) => vis(e)).map((e) => e.className),
        buttons: [...f.querySelectorAll('button[name=submitFormButton], button[name=saveFormButton], button[id^=submitFormButton], button[id^=saveFormButton]')].filter(vis).map((b) => `${t(b)}${b.disabled ? ' (disabled)' : ''}`),
        notices: [...document.querySelectorAll('.app__notifications .pkpNotification, .ui-pnotify')].filter(vis).map(t),
    };
});
/** The saveStep answers of the page from now on. */
function watch(a) {
    const seen = [];
    const on = async (r) => { if (/reviewer\/saveStep/.test(r.url()) && r.request().method() === 'POST') { const e = {status: r.status(), at: Date.now()}; seen.push(e); const j = await r.json().catch(() => null); e.json = j ? {status: j.status, content: typeof j.content === 'string' ? j.content.slice(0, 120) : j.content, events: j.events} : 'not JSON'; e.type = r.headers()['content-type']; } };
    a.page.on('response', on);
    return {seen, stop: () => a.page.off('response', on)};
}
/** "Save for Later" pressed alone: the answer, the notices while they show, the page right after. */
async function save(a, label, {wait = 1500} = {}) {
    const w = watch(a); const d0 = a.dialogs.length;
    await a.W.saveForLaterButton.click(); await sleep(wait);
    const m = await marks(a.page); await L.snap(a.page, label);
    w.stop();
    return {answers: w.seen.map(({at, ...x}) => x), ...m, tabs: await tabsOf(a.page), boxes: await boxes(a), dialogs: a.dialogs.slice(d0), url: a.page.url().split('index.php')[1]};
}
/** "Submit Review" pressed: the question it asks. */
async function ask(a, label) {
    await a.W.submitReviewButton.click();
    const dlg = a.W.confirmDialog();
    const shown = await dlg.waitFor({timeout: 8000}).then(() => true).catch(() => false);
    if (label) await L.snap(a.page, label);
    return {asked: shown, text: shown ? flat(await dlg.innerText(), 300) : null, buttons: shown ? await dlg.getByRole('button').allInnerTexts() : null, marks: (await marks(a.page)).errors};
}
/** The question answered "OK" and what followed, `wait` ms later. */
async function ok(a, label, {wait = 6000} = {}) {
    const w = watch(a);
    await a.W.confirmDialog().getByRole('button', {name: 'OK', exact: true}).click();
    await a.page.waitForFunction(() => /^\s*4\./.test((document.querySelector('[role=tab][aria-selected=true]') || {}).textContent || ''), null, {timeout: wait}).catch(() => {});
    await sleep(700);
    const m = await marks(a.page); const s = await L.snap(a.page, label);
    w.stop();
    return {answers: w.seen.map(({at, ...x}) => x), ...m, tabs: await tabsOf(a.page), main: flat(s.text.main, 200000).replace(/^.*4\. Completion \| /, '').slice(0, 700)};
}
async function submit(a, label) { const q = await ask(a); if (!q.asked) return {q}; return {q: q.text, ...(await ok(a, label, {wait: 20000}))}; }

// ---------------------------------------------------------------------------------------------------
// The editor's window on a review.
const windowOf = (a) => P.readReviewWindow(a.page);
async function openWindow(a, name, how = 'Review Details') {
    if (how === 'Read Review') await L.rowOf(a, name).getByRole('button', {name: 'Read Review', exact: true}).click();
    else await P.clickRowAction(a.page, L.rowOf(a, name), how);
    const w = windowOf(a);
    await w.getByRole('button', {name: 'Confirm', exact: true}).waitFor({timeout: 45000}); await L.waitForLegacyFormSettled(a.page, w); await idle(a.page);
    await w.locator('#readReviewAttachmentsGridContainer table').first().waitFor({timeout: 20000}).catch(() => {}); await sleep(600);
    return w;
}
async function readWindow(a, name, label, how = 'Review Details', close = 'Cancel') {
    const w = await openWindow(a, name, how);
    await L.snap(a.page, label);
    const d = await L.topWindow(a.page);
    d.rec = await w.locator('select').evaluateAll((s) => s.map((x) => ({name: x.name, value: x.selectedOptions[0] ? x.selectedOptions[0].text.trim() : null, options: [...x.options].map((o) => o.text.trim())})));
    d.rating = await w.locator('input[name=quality]').evaluateAll((s) => s.map((x) => `${x.value}${x.checked ? '*' : ''}`));
    d.files = (await w.locator('#readReviewAttachmentsGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x, 100));
    d.title = flat(await w.locator('h1, h2, .pkpModal__title').first().innerText().catch(() => null), 200);
    if (close) await closeWindow(a, w, close);
    return d;
}
/** The window closed by its own "Cancel" (a link at its foot) or its back arrow, "Close". */
async function closeWindow(a, w, how) {
    if (how === 'Cancel') await w.locator('form#readReviewForm').locator('a.cancelButton, a, button').filter({hasText: /^\s*Cancel\s*$/}).filter({visible: true}).first().click();
    else await w.getByRole('button', {name: 'Close', exact: true}).first().click();
    await w.locator('form#readReviewForm').waitFor({state: 'hidden', timeout: 20000}).catch(() => fact('window still open after', how));
    await sleep(900); await idle(a.page);
}

/** What the server holds on an assignment (the screen's reads come first; this names which half kept what). */
const stored = (app, id, user) => sql(app, `select step, date_completed is not null as done, ${app.name === 'omp' ? "'-'" : 'recommendation'}, (select string_agg((case when viewable=1 then 'both' else 'editor' end) || '=' || comments, ' ; ' order by comment_id) from submission_comments c where c.assoc_id=r.review_id) from review_assignments r where submission_id=${id} and reviewer_id=(select user_id from users where username='${user}')`);
/** The reviewer's or editor's header "Tasks" window. */
async function tasks(a, label, view = 'editorial') {
    const {TasksPanel} = require(path.join(L.PAGES, 'NotificationsPages.js'));
    await a.page.goto(a.app.url(`/index.php/${a.ctx}/dashboard/${view}`)); await idle(a.page);
    const t = new TasksPanel(a.page); await t.open(); await sleep(500); await L.snap(a.page, label);
    const rows = (await t.rows().allInnerTexts()).map((x) => flat(x, 260)); await t.close().catch(() => {}); return rows;
}
/** A page read with no wait for its requests: for a session the server ended (`idle()` hangs there). */
async function raw(a, label) {
    const r = {url: a.page.url().split('index.php')[1], main: flat(await a.page.locator('main').innerText({timeout: 5000}).catch(() => null), 3000), dialogs: (await a.page.locator('[role=dialog]:visible').allInnerTexts().catch(() => [])).map((x) => flat(x, 300)), ...(await marks(a.page)), tabs: await tabsOf(a.page)};
    record(`${state.part}-${label}`, r); await shot(a.page, `${state.part}-${label}`).catch(() => {});
    return r;
}

module.exports = {...L, sql, screen, journal, box, editorsReady, toStep3, reopen3, typeBox, caretOut, boxes, pick, marks, watch, save, ask, ok, submit, windowOf, openWindow, readWindow, closeWindow,
    stored, tasks, raw, legacyTabLoaded, pastLegacyModalCleanup, PEOPLE};
