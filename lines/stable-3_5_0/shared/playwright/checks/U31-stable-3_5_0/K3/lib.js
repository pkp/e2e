// U31 "Reviewer suggestions" on stable-3_5_0, claim check K3: helpers of k3.js (the entry script, which says how to
// run it). On top of ../K1/lib.js (a workflow stage read as data with its "Reviewers Suggested by Author" panel, the
// "Add Reviewer" window's list of suggestions). Here: a stage opened by round, the row's "…" menu and the window it
// opens in its three forms, one box changed, the window's ways out, what a step leaves in mail, log and tasks.
// Nothing here asserts.
const make = require('../K1/lib');

module.exports = (app) => {
    const B = make(app);
    const {T, flat, sleep, idle, kit, snap, fact, db} = B;

    async function context(prefix, people, extra = {}) {
        const J = kit.tag(`u31vk3${prefix}`); const u = {}, name = {};
        const users = Object.entries(people).map(([k, [g, f, roles, more]]) => { u[k] = `${J}${k}`; name[k] = [g, f].filter(Boolean).join(' '); return {username: u[k], givenName: g, ...(f ? {familyName: f} : {}), roles, ...(more || {})}; });
        const {context: cx, ...rest} = extra;
        const r = await app.api.createContext({tag: J, context: {name: `K3 ${prefix} ${J}`, acronym: 'KT', contactName: 'Connie Contact', contactEmail: `${J}c@mail.test`, ...(cx || {})}, users, review: {reviewerSuggestionEnabled: true}, ...rest});
        const c = {J, id: r.contextId, u: {...u, admin: 'admin'}, name}; fact(`context-${prefix}`, {J, id: r.contextId}); return c;
    }

    // ---- a stage, by round ------------------------------------------------------------
    /** `key`: 'sub', a number (the round, from 0), 'last', or a menu key as the address carries it. */
    const keyOf = (s, k) => { if (k === 'sub') return 'workflow_1'; const r = k === 'last' ? s.rounds[s.rounds.length - 1] : typeof k === 'number' ? s.rounds[k] : null; return r ? `workflow_${r.stageId}_${r.id}` : k; };
    async function open(a, s, k, label) {
        await a.page.goto(`/index.php/${s.ctx}/user/profile`).catch(() => {}); const t0 = Date.now();
        await a.page.goto(`/index.php/${s.ctx}/dashboard/editorial?workflowSubmissionId=${s.id}${k !== null ? `&workflowMenuKey=${keyOf(s, k)}` : ''}`); await B.settle(a); return B.state(a, t0, label);
    }
    const names = (p) => (p ? p.map((x) => `${x.text.split(' | ')[1]}${x.menu.length ? ` [${x.menu.join()}]` : ''}`) : p);
    const slim = (r) => ({stage: r.stage, panel: names(r.panel), secondary: r.secondary, error: r.error || undefined, bad: r.bad, notices: r.notices, snap: r.snap});
    const rows = async (a) => (await B.rows(a) || []).map((x) => flat(x, 110));

    // ---- the row's menu and the window it opens ---------------------------------------
    const windows = (a) => a.page.locator('[role=dialog]').filter({has: a.page.locator('#advancedReviewerSearch, form#createReviewerForm, form#enrollExistingReviewerForm')}).filter({visible: true}).count();
    const boxes = (f) => (f.controls || []).filter((c) => /givenName|familyName|email|affiliation|username|userId/i.test(c.name || '')).map((c) => `${c.label || '?'} (${c.name})=${c.value}`);
    /** The window on top as data: which form, what stands beside "Selected Reviewer", its boxes, dates, letter, links. */
    async function formRead(a, label) {
        const f = await B.form(a); const w = B.win(a);
        const headings = (await w.locator('h1,h2,h3,h4').filter({visible: true}).allInnerTexts()).map((x) => flat(x, 80));
        const links = (await w.locator('a').filter({visible: true}).allInnerTexts()).map((x) => flat(x, 40)).filter((x) => /Back to Search|Change|Create|Enroll|Cancel/.test(x));
        return {headings, selected: f.selected, boxes: boxes(f), group: f.userGroup, chooser: f.chooser, letter: flat(f.letter, 130), dates: f.dates, types: f.types, masthead: f.masthead, noFiles: f.noFiles && f.noFiles.visible, files: f.files, links, lines: f.lines.slice(f.lines.indexOf('Add Reviewer'), f.lines.indexOf('Add Reviewer') + 16), snap: label ? (await snap(a, label)).name : undefined};
    }
    /** "Locate a Reviewer": each entry's name, notice or lock, buttons as seen. */
    const locate = (a) => B.lp(a).locator('.listPanel__item').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => { const f = (x) => (x ? x.textContent.replace(/\s+/g, ' ').trim() : ''); return [f(e.querySelector('.listPanel__itemTitle')), ...[...e.querySelectorAll('.listPanel__item--reviewer__notice')].map(f), `[${[...e.querySelectorAll('button')].map((b) => f(b.querySelector('.-screenReader')) || f(b)).join(', ')}]`].join(' | ').slice(0, 330); }));
    async function formUp(a) {
        await B.win(a).locator('#regularReviewerForm, form#createReviewerForm input[name="username"], form#enrollExistingReviewerForm select[name="userGroupId"]').filter({visible: true}).first().waitFor({timeout: T});
        await B.letterReady(a); await idle(a.page); await sleep(900);
    }
    /** The row's "…", its items, then "Add Reviewer". `wait: false` for a press that may open nothing. */
    async function press(a, name) {
        await sleep(500); const more = a.page.locator('[data-cy="reviewer-suggestion-manager"]').getByRole('button', {name: `${name} More Actions`, exact: true}); await more.click(); await a.page.getByRole('menuitem').first().waitFor({timeout: 10000});
        const items = (await a.page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 60)); await a.page.getByRole('menuitem', {name: 'Add Reviewer', exact: true}).click(); return items;
    }
    async function rowWindow(a, name, label) { const items = await press(a, name); await formUp(a); return {menu: items, ...(await formRead(a, label))}; }
    const quickWindow = async (a, name) => { await press(a, name); await formUp(a); };
    /** The window's own "Add Reviewer" pressed alone; the panel and the round's rows right after, no reload. */
    async function submit(a, label, o = {}) {
        const {t0, ...r} = await B.submit(a, label, o); const now = await B.read(a);
        return {answer: r.answer, notices: [...(r.notices || []), ...(r.notices2 || [])], dialogs: r.dialogs, bad: r.bad, windowOpen: r.windowOpen, windows: await windows(a), button: r.button, spinner: r.spinner, errors: r.errors, panelAtOnce: names(now.panel), rowsAtOnce: (r.rows || []).map((x) => flat(x, 110)), snap: r.snap, snap2: r.snap2, since: t0};
    }

    // ---- one box changed -------------------------------------------------------------------
    const title = (a) => B.win(a).getByRole('heading').first();
    const blur = async (a) => { await title(a).click(); await a.page.locator('#ui-datepicker-div').waitFor({state: 'hidden', timeout: 5000}).catch(() => {}); await sleep(400); };
    const CHANGE = {
        none: async () => {},
        message: async (a) => { const b = B.win(a).frameLocator('iframe:visible').first().locator('body'); await b.click(); await a.page.keyboard.press('Control+End'); await a.page.keyboard.type(' K3 marker line.'); },
        due: async (a) => { const b = B.win(a).locator('input[name="reviewDueDate-removed"]').first(); await b.click(); await b.press('ControlOrMeta+a'); await b.press('Delete'); await b.pressSequentially(B.day(40), {delay: 25}); },
        type: async (a) => { await B.win(a).getByRole('radio', {name: 'Open', exact: true}).check(); },
        skip: async (a) => { await B.win(a).locator('input[name="skipEmail"]').check(); },
        username: async (a) => { const b = B.win(a).locator('input[name="username"]'); await b.click(); await b.pressSequentially('typedname', {delay: 20}); },
        suggest: async (a) => { await B.win(a).getByRole('button', {name: 'Suggest', exact: true}).click(); await sleep(900); await idle(a.page); },
        family: async (a) => { const b = B.win(a).locator('input[name^="familyName"]').first(); await b.click(); await b.press('End'); await b.pressSequentially('x'); },
        user: async (a) => { const b = B.win(a).locator('input[id^="userId_input"]').first(); await b.click(); await b.press('ControlOrMeta+a'); await b.press('Delete'); await b.pressSequentially('zz', {delay: 40}); },
    };
    const held = async (a) => { const f = await B.form(a).catch(() => null); return f && {username: (f.controls.find((c) => c.name === 'username') || {}).value, user: (f.controls.find((c) => /userId_input/.test(c.name || '')) || {}).value, due: f.dates.reviewDueDate, type: f.types.find((x) => x[0] === '*'), marker: /K3 marker/.test(f.letter || '')}; };
    /** The window left one way; what asked, whether it went, the panel right after. */
    async function leave(a, how, answer, label) {
        const t0 = Date.now(); const before = await windows(a); a.answer = answer || 'accept'; const w = B.win(a);
        if (how === 'cancel') await w.locator('a.cancelButton, a, button').filter({visible: true}).filter({hasText: /^\s*Cancel\s*$/}).last().click();
        else if (how === 'close') await w.getByRole('button', {name: 'Close', exact: true}).first().click();
        else if (how === 'escape') await a.page.keyboard.press('Escape'); // on purpose: a window's way out
        else if (how === 'beside') { const x = await w.boundingBox(); await a.page.mouse.click(Math.max(5, x.x - 60), 450); }
        else { await a.page.goto(`/index.php/${a.ctx}/user/profile`).catch((e) => flat(e.message, 100)); }
        await sleep(1700); await idle(a.page); const r = await B.read(a); const s = await snap(a, label, {png: false}); const x = a.since(t0); a.answer = 'accept';
        return {asked: x.dialogs.map((d) => `${d.type}: ${d.message} -> ${d.answered}`), windows: [before, await windows(a)], posts: x.net.filter((e) => e.m === 'POST').map((e) => `${e.s} ${e.u.slice(-60)}`), bad: x.net.filter((e) => e.s >= 400), panel: names(r.panel), notices: s.notices, snap: s.name};
    }
    /** One way out from start to end, on a workflow opened anew. */
    async function way(a, s, name, {change = 'none', out = false, how, answer}, label) {
        await open(a, s, 'last', `${label}-0`); await quickWindow(a, name); await CHANGE[change](a); if (out) await blur(a);
        const o = {held: await held(a), left: await leave(a, how, answer, `${label}-1`)};
        if (how !== 'away' && o.left.windows[1]) { o.stays = await held(a); await leave(a, 'cancel', 'accept', `${label}-2`); if (await windows(a)) await open(a, s, 'last', `${label}-3`); }
        else if (how !== 'away') { await quickWindow(a, name); o.reopened = await held(a); await leave(a, 'cancel', 'accept', `${label}-4`); }
        return o;
    }

    // ---- what a step leaves behind -----------------------------------------------------------
    const counts = (c, s) => ({log: Number(db(`select count(*) from event_log where assoc_type=1048585 and assoc_id=${s.id}`)), mailLog: Number(db(`select count(*) from email_log where assoc_id=${s.id}`)), notifications: Number(db(`select count(*) from notifications where context_id=${c.id}`))});
    async function activityLog(a, s, label) {
        await open(a, s, 'sub', `${label}-stage`); await B.quick(a); await a.page.getByRole('button', {name: 'Activity Log', exact: true}).first().click();
        const d = a.page.getByRole('dialog').filter({hasText: 'Activity Log'}).last(); await d.locator('tr.gridRow').first().waitFor({timeout: 15000}).catch(() => {}); await idle(a.page); await sleep(500);
        const r = (await d.locator('tr.gridRow').evaluateAll((e) => e.map((x) => [...x.querySelectorAll('td')].map((y) => y.innerText.replace(/\s+/g, ' ').trim()).join(' | ')))).map((x) => flat(x, 220)); return {rows: r, snap: (await snap(a, label)).name};
    }
    /** Everyone's mail since a moment: {who: [subjects]}, only those who got any; `text` of each kept short. */
    async function mailTo(addresses, since, {wait = 2500, text = false} = {}) {
        await sleep(wait); const o = {}; for (const [k, to] of Object.entries(addresses)) { const m = await B.mails(to, since, {wait: 0, atLeast: 0}); if (m.length) o[k] = m.map((x) => (text ? {subject: x.subject, from: x.from && x.from.Address, text: flat(x.text, 420)} : x.subject)); } return o;
    }
    const matched = (s) => db(`select r.email, r.approved_at is not null, ru.username, au.username from reviewer_suggestions r left join users ru on ru.user_id=r.reviewer_id left join users au on au.user_id=r.approver_id where r.submission_id=${s.id} order by 1`).split('\n').filter(Boolean);
    async function tasks(c, who, label) { const r = await B.tasksOf(c.u[who], c.J, label); await r.a.close(); return {rows: r.rows, snap: r.snap}; }

    return {...B, context, keyOf, openAt: open, names, slim3: slim, rowsNow: rows, locate, windows, formRead, formUp, press, rowWindow, quickWindow, submit3: submit, blur, CHANGE, held, leave4: leave, way, counts, log3: activityLog, mailTo, matched, tasks};
};
