// U31 "Reviewer suggestions" on stable-3_5_0, claim check K1: helpers of k1.js (the entry script, which says how to
// run it). On top of ../../U29-stable-3_5_0/K2/lib.js (one browser per role, the "Setup" form set on screen, the
// submission wizard's walk, the "Add Reviewer" window). Here: a context of this chunk, a workflow stage read as data
// with its "Reviewers Suggested by Author" panel and its "Error" dialog, the suggestions list, a draft's step used
// from end to end. Nothing here asserts.
const make = require('../../U29-stable-3_5_0/K2/lib');

module.exports = (app) => {
    const K = make(app);
    const {T, flat, sleep, idle, kit, snap, fact, LINE, isOMP, SEND, RR} = K;
    const P = require(`${LINE}/shared/playwright/pages/ReviewerSuggestionPages.js`);
    const rel = (u) => String(u).replace(/^https?:\/\/[^/]+\/index\.php/, '').replace(/^\/(en\/)?u31vk1\w+/, '/{ctx}');

    async function context(prefix, people, extra = {}) {
        const J = kit.tag(`u31vk1${prefix}`); const u = {}, name = {};
        const users = Object.entries(people).map(([k, [g, f, roles]]) => { u[k] = `${J}${k}`; name[k] = `${g} ${f}`; return {username: u[k], givenName: g, familyName: f, roles}; });
        const {context: cx, admin, ...rest} = extra; if (admin) users.push({username: 'admin', roles: admin});
        const r = await app.api.createContext({tag: J, context: {name: `K1 ${prefix} ${J}`, acronym: 'KS', contactName: 'Connie Contact', contactEmail: `${J}c@mail.test`, ...(cx || {})}, users, ...rest});
        const c = {J, id: r.contextId, u: {...u, admin: 'admin'}, name}; fact(`context-${prefix}`, {J, id: r.contextId}); return c;
    }
    const actor = (c, who) => K.actor(c.u[who], c.J);
    /** decisions: [] = Submission stage; null = in external review, one round without reviewers. */
    async function sub(c, key, {decisions = null, ...spec} = {}) {
        const t = `${c.J}${key}`; const review = decisions === null;
        const r = await app.api.createSubmission({tag: t, context: c.J, submitter: c.u.au, title: `${key} ${c.J}`, decisions: review ? SEND : decisions, ...(review && !spec.reviewRounds ? {reviewRounds: [RR({reviewers: []})]} : {}), ...spec});
        const s = {id: r.submissionId, rounds: r.reviewRounds || [], ctx: c.J, title: `${key} ${c.J}`}; fact(`seed-${key}`, {id: s.id, stage: r.stageId, rounds: s.rounds, suggestions: r.reviewerSuggestions}); return s;
    }

    // ---- the workflow screen ------------------------------------------------------
    const read = (a) => a.page.evaluate(() => {
        const f = (s, n = 200) => (s || '').replace(/\s+/g, ' ').trim().slice(0, n);
        const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const head = document.querySelector('[data-cy="sidemodal-header"]'); const root = head && (head.closest('[role=dialog]') || head.parentElement);
        const dialogs = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root);
        const err = dialogs.find((d) => /^\s*Error/.test(d.innerText));
        const o = {error: err ? {text: f(err.innerText, 300), buttons: [...err.querySelectorAll('button')].filter(vis).map((b) => f(b.innerText) || b.getAttribute('aria-label'))} : null, otherDialogs: dialogs.filter((d) => d !== err).length || undefined};
        if (!root) return {workflow: false, h1: f((document.querySelector('h1') || {}).innerText), body: f((document.querySelector('main') || document.body).innerText, 300), ...o};
        const sec = root.querySelector('[data-cy="workflow-secondary-items"]'); const pri = root.querySelector('[data-cy="workflow-primary-items"]');
        const heads = (e) => (e ? [...e.querySelectorAll('h3,h4')].filter(vis).map((h) => f(h.textContent, 80)) : null);
        const h = [...root.querySelectorAll('h1,h2,h3,h4,h5,span,div')].find((e) => vis(e) && !e.children.length && e.textContent.trim() === 'Reviewers Suggested by Author');
        let rows = null;
        if (h) { const ul = document.evaluate('following::ul[1]', h, null, 9, null).singleNodeValue; rows = ul ? [...ul.querySelectorAll(':scope > li')].map((li) => ({text: li.innerText.split('\n').map((x) => f(x, 160)).filter(Boolean).join(' | '), menu: [...li.querySelectorAll('button')].filter(vis).map((b) => b.getAttribute('aria-label') || f(b.innerText))})) : []; }
        const nav = root.querySelector('nav');
        return {stage: f((root.querySelector('.pkp-modal-scroll-container h2') || {}).textContent, 90), panel: rows, primary: heads(pri), secondary: heads(sec),
            noAccess: /You don't currently have access to that stage of the workflow\./.test(root.innerText) || undefined, menu: nav ? [...nav.querySelectorAll('a')].filter(vis).map((x) => f(x.textContent, 40)) : [],
            actions: [...root.querySelectorAll('[data-cy="workflow-action-items"] button')].filter(vis).map((b) => f(b.innerText)), ...o};
    });
    async function settle(a) {
        await idle(a.page);
        await a.page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a') && !/Loading|Refreshing data/.test(d.innerText); }, null, {timeout: 9000}).catch(() => {});
        await idle(a.page); await sleep(500); await idle(a.page);
    }
    const calls = (a, t0) => a.since(t0).net.filter((x) => /reviewers\/suggestions/.test(x.u)).map((x) => `${x.m} ${x.s} ${x.u.replace(/^.*\/submissions/, '/submissions')}`);
    const bad = (a, t0) => { const b = a.since(t0).net.filter((x) => x.s >= 400).map((x) => `${x.m} ${x.s} ${rel(x.u).slice(0, 140)}`); return b.length ? b : undefined; };
    async function state(a, t0, label) { const r = await read(a); const s = await snap(a, label); return {url: rel(a.page.url()), ...r, api: calls(a, t0), bad: bad(a, t0), notices: s.notices && s.notices.length ? s.notices : undefined, snap: s.name}; }
    /** A submission's workflow opened by its address on a stage; `key`: 'sub', 'rev' or null (where it lands by itself). */
    async function open(a, s, key, label, {author = false} = {}) {
        await a.page.goto(`/index.php/${s.ctx}/user/profile`).catch(() => {}); const t0 = Date.now(); const r = s.rounds[s.rounds.length - 1];
        const k = key === 'sub' ? '&workflowMenuKey=workflow_1' : key === 'rev' && r ? `&workflowMenuKey=workflow_${r.stageId}_${r.id}` : '';
        await a.page.goto(`/index.php/${s.ctx}/dashboard/${author ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${s.id}${k}`); await settle(a);
        return state(a, t0, label);
    }
    /** A press on an entry of the workflow's side menu (the last of that name, or the one under `under`). */
    async function entry(a, name, label) {
        const l = a.page.locator('[role=dialog] nav a').filter({visible: true}).filter({hasText: new RegExp(`^\\s*${name.replace(/[&/()]/g, '\\$&')}\\s*$`)}).last();
        if (!(await l.count())) return {absent: name}; const t0 = Date.now(); await l.click({timeout: 8000}); await settle(a); return state(a, t0, label);
    }
    const errorDialog = (a) => a.page.locator('[role=dialog]:visible, [role=alertdialog]:visible').filter({hasText: /^\s*Error/}).last();
    /** Press "OK" on the "Error" dialog; what stands there after it. */
    async function ok(a, label) { const d = errorDialog(a); if (!(await d.count())) return null; const t0 = Date.now(); await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(800); await idle(a.page); return state(a, t0, label); }
    const quick = async (a) => { if (await errorDialog(a).count()) { await errorDialog(a).getByRole('button', {name: 'OK', exact: true}).click(); await sleep(800); await idle(a.page); return true; } return false; };
    const short = (r) => (r ? {stage: r.stage, h1: r.workflow === false ? r.h1 : undefined, body: r.workflow === false ? r.body : undefined, url: r.workflow === false ? r.url : undefined, panel: r.panel, error: r.error, noAccess: r.noAccess, api: r.api, bad: r.bad, notices: r.notices, snap: r.snap, absent: r.absent} : r);

    // ---- the "Add Reviewer" window's own list of suggestions ------------------------------
    const win = (a) => K.win(a);
    const list = (a) => win(a).locator('.listPanel').filter({hasText: 'Select a Reviewer from Reviewer Suggestions'}).first();
    const item = (a, name) => list(a).locator('.listPanel__item').filter({hasText: name}).first();
    async function windowRead(a, label) {
        const headings = (await win(a).locator('h1,h2,h3,h4').filter({visible: true}).allInnerTexts()).map((x) => flat(x, 80));
        const has = await list(a).count();
        const items = has ? await list(a).locator('.listPanel__item').evaluateAll((els) => els.map((e) => ({text: e.innerText.split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | '), buttons: [...e.querySelectorAll('button')].map((b) => b.innerText.replace(/\s+/g, ' ').trim())}))) : null;
        const links = (await win(a).locator('a').filter({visible: true}).allInnerTexts()).map((x) => flat(x, 60)).filter((x) => /Create|Enroll/.test(x));
        return {headings, suggestions: items, links, snap: label ? (await snap(a, label)).name : undefined};
    }
    const openAdd = async (a, label) => { await K.openAdd(a); return windowRead(a, label); };
    /** "Select Reviewer" on a suggestion: what opens. */
    async function select(a, name, label) {
        const t0 = Date.now(); const dialogsBefore = await a.page.locator('[role=dialog]:visible').count();
        await item(a, name).getByRole('button').first().click(); await sleep(900); await idle(a.page);
        await win(a).locator('#regularReviewerForm, form#createReviewerForm input[name="username"], form#enrollExistingReviewerForm select[name="userGroupId"]').filter({visible: true}).first().waitFor({timeout: T}).catch(() => {});
        await K.letterReady(a); await idle(a.page); await sleep(900);
        const forms = await win(a).evaluate((d) => [...d.querySelectorAll('form')].map((f) => f.id)); const f = await K.form(a).catch((e) => ({failed: flat(e.message, 200)}));
        return {windows: [dialogsBefore, await a.page.locator('[role=dialog]:visible').count()], forms, selected: f.selected || undefined, lines: (f.lines || []).slice(5, 26), boxes: (f.controls || []).filter((c) => /givenName|familyName|email|affiliation|username|userId|userGroupId/.test(c.name || '')).map((c) => `${c.name}=${c.value !== undefined ? c.value : (c.options || []).join('/')}`), bad: bad(a, t0), snap: (await snap(a, label)).name};
    }
    /** The window's (topmost) own "Add Reviewer", pressed alone. */
    const submit = async (a, label, o) => { const r = await K.submit(a, label, o); const {t0, ...x} = r; return x; };
    /** Leave the topmost "Add Reviewer" window; what stands over the rest afterwards. */
    async function leave(a, how, label, answer = 'accept') {
        const t0 = Date.now(); const before = await a.page.locator('[role=dialog]').filter({has: a.page.locator('#advancedReviewerSearch, form#createReviewerForm, form#enrollExistingReviewerForm')}).filter({visible: true}).count(); a.answer = answer;
        const w = win(a);
        if (how === 'cancel') await w.locator('a.cancelButton, a, button').filter({visible: true}).filter({hasText: /^\s*Cancel\s*$/}).last().click(); else await w.getByRole('button', {name: 'Close', exact: true}).first().click();
        await sleep(1800); await idle(a.page); const r = await state(a, t0, label); a.answer = 'accept';
        const after = await a.page.locator('[role=dialog]').filter({has: a.page.locator('#advancedReviewerSearch, form#createReviewerForm, form#enrollExistingReviewerForm')}).filter({visible: true}).count();
        return {how, asked: a.since(t0).dialogs.map((d) => `${d.type}: ${d.message} -> ${d.answered}`), addWindows: [before, after], error: r.error, api: r.api, bad: r.bad, panel: r.panel, snap: r.snap};
    }

    // ---- a draft --------------------------------------------------------------------
    const step = (a) => new P.ReviewerSuggestionStep(a.page);
    const entries = async (a) => (await step(a).entries().allInnerTexts()).map((x) => flat(x, 160));
    async function landed(a, path, label) {
        const t0 = Date.now(); const r = await a.page.goto(path); await idle(a.page); await sleep(500);
        const s = await snap(a, label); return {status: r && r.status(), url: rel(a.page.url()), h1: flat(await a.page.locator('h1').first().innerText({timeout: 1500}).catch(() => null), 120), text: flat(s.s.text && s.s.text.main, 260), steps: await rail(a), dialog: (await errorDialog(a).count()) ? flat(await errorDialog(a).innerText(), 160) : undefined, bad: bad(a, t0), snap: s.name};
    }
    const rail = (a) => a.page.locator('.pkpSteps__step__label').evaluateAll((e) => [...new Set(e.map((x) => x.textContent.replace(/\s+/g, ' ').trim()))]);
    const wizardPath = (c, id) => `/index.php/${c.J}/submission?id=${id}`;
    async function answered(a, press) { const w = a.page.waitForResponse((r) => /reviewers\/suggestions/.test(r.url()) && r.request().method() !== 'GET', {timeout: 20000}).catch(() => null); await press(); const r = await w; await sleep(500); await idle(a.page); return r ? `${r.request().headers()['x-http-method-override'] || r.request().method()} ${r.status()}` : 'no request'; }
    async function add(a, p) { const w = await step(a).openAdd(); await w.fill(p); return answered(a, async () => { await w.saveButton().click(); await w.expectClosed(); }); }
    /** On the step: one entry added, edited and deleted; the list after each and after a reload. */
    async function addEditDelete(a, c, id, who) {
        const o = {before: await entries(a)}; const email = `${who}.x.${c.J}@mail.test`;
        o.offered = {add: await step(a).addButton().count(), edit: await step(a).panel().getByRole('button', {name: 'Edit', exact: true}).count(), delete: await step(a).panel().getByRole('button', {name: 'Delete', exact: true}).count()};
        o.add = await add(a, {givenName: 'Tess', familyName: `By ${who}`, email, affiliation: 'First College', reason: 'Typed on the step.'}); o.added = await entries(a);
        await landedStep(a, c, id); o.addedReloaded = await entries(a);
        const w = await step(a).openEdit(step(a).entry(email)); await w.affiliation().fill('Second College'); o.edit = await answered(a, async () => { await w.saveButton().click(); await w.expectClosed(); }); o.edited = await entries(a);
        const d = await step(a).openDelete(step(a).entry(email)); o.question = flat(await d.innerText(), 200);
        o.delete = await answered(a, () => d.getByRole('button', {name: 'Delete Reviewer Suggestion', exact: true}).click()); o.deleted = await entries(a);
        await landedStep(a, c, id); o.deletedReloaded = await entries(a); o.snap = (await snap(a, `${who}-step-end`)).name; return o;
    }
    /** The draft's wizard walked to its "Reviewer Suggestions" step. */
    async function landedStep(a, c, id) { await a.page.goto('about:blank'); await a.page.goto(wizardPath(c, id)); await idle(a.page); await a.page.locator('.pkpSteps').first().waitFor({timeout: T}); await sleep(600); await quick(a); const met = await K.walkTo(a, 'Reviewer Suggestions'); await step(a).addButton().waitFor({timeout: 15000}); return met; }

    return {...K, P, rel, context, actor2: actor, sub, open, entry, ok, quick, short, read, state, settle, errorDialog, windowRead, openAdd2: openAdd, select, submit2: submit, leave2: leave, list, item, step, entries, landed, rail, wizardPath, add, addEditDelete, landedStep, answered, bad, calls};
};
