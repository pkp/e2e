// U31 "Reviewer suggestions" on stable-3_5_0, claim check K4: the list "Select a Reviewer from Reviewer Suggestions" in
// the "Add Reviewer" window, the second window it opens, what turns a suggestion into a reviewer and what undoes it.
// Spec lines/stable-3_5_0/docs/specs/U31-reviewer-suggestions.md: Rules 10, 11, 12; register A3, A8, A9, A10; notes t24
// (the second window's half), t25, t26. The cross-feature line on ORCID is K2's part `orcid`.
// Helpers: ../K3/lib.js (on ../K1/lib.js and what that names); the decision wizard is U26-stable-3_5_0/K2/lib.js; the
// reviewer's own pages are the line's ReviewerPages.js.
//
// Parts (PART=a,b; default all; each seeds its own journal or press, none reads another's files):
//   list     Rule 10: the window's list and its entries by every editorial role, the three kinds of person selected and
//            left; no suggestion, twelve, a reason with formatting, no family name; reviewers already on the round
//            (invited, accepted, declined); the button's name for a screen reader (A8); the setting off and on
//   same     Rule 10, t25: a Reviewer selected in the same window, "Change", the same person from "Locate a Reviewer", added
//   inner    Rule 10, A9: the second window to the end, the gap, the entries left over, the first window's ways out
//   ways     Rule 10, t24: every way out of the second window, nothing changed or one box, the caret in it or out
//   back     A10, t26: "Back to Search" in the second window and everything that can be pressed from there
//   cancel   A10: the ways out of the second window after "Back to Search"
//   match    Rule 11: each route to a reviewer, another address, another person picked, two rounds
//   matched  Rule 12, A3: "Unassign Reviewer", a decline, "Cancel Reviewer"; the person added again
//   press    Rule 10 (OMP alone): Internal Review's window, then External Review
//
// Run (twice, each run its own seeds; one app per process):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U31-stable-3_5_0 PROBE_AGENT=ccK4 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U31-stable-3_5_0/K4/k4.js   (then omp; then PROBE_RUN=s2)
// Facts: <part>-facts-<run>-<app>.json (read every FAILED and PART-FAILED, not the exit code); snapshots <part>-<nnn>-<label>-<run>-<app>.
const {forEachApp} = require('../../../probe');
const makeLib = require('../K3/lib');
const U26 = require('../../U26-stable-3_5_0/K2/lib');

const ALL = ['list', 'same', 'inner', 'ways', 'back', 'cancel', 'match', 'matched', 'press'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;

forEachApp(async (app) => {
    if (app.name === 'ops') { console.log('[k4] a preprint server has none of these screens (K1, part ops)'); return; }
    const isOJS = app.name === 'ojs'; const L = makeLib(app); const {sect, fact, flat, sleep, idle, kit, snap, isOMP, SEND, RR, T, LINE} = L;
    const {ReviewWizardPage} = require(`${LINE}/shared/playwright/pages/ReviewerPages.js`);
    const on = (p) => PARTS.includes(p); const mail = (u) => `${u}@mail.test`;
    const PEOPLE = {
        mg: ['Mira', 'Manager', ['manager']], ed: ['Eve', 'Editor', ['editor']], se: ['Sid', 'Section', ['sectionEditor']], ...(isOJS ? {ge: ['Gus', 'Guest', ['guestEditor']]} : {}), au: ['Ava', 'Author', ['author']],
        rv: ['Rowan', 'Reviewer', ['externalReviewer']], r2: ['Noah', 'Second', ['externalReviewer']], r3: ['Olga', 'Third', ['externalReviewer']], r4: ['Petra', 'Fourth', ['externalReviewer']],
        d1: ['Enid', 'Reader', ['reader']], d2: ['Faye', 'Reader', ['reader']], d3: ['Greta', 'Reader', ['reader']],
    };
    async function context(prefix, extra = {}, people = PEOPLE) {
        const J = kit.tag(`u31vk4${prefix}`); const u = {}, name = {};
        const users = Object.entries(people).map(([k, [g, f, roles]]) => { u[k] = `${J}${k}`; name[k] = `${g} ${f}`; return {username: u[k], givenName: g, familyName: f, roles}; });
        const r = await app.api.createContext({tag: J, context: {name: `K4 ${prefix} ${J}`, acronym: 'KF', contactName: 'Connie Contact', contactEmail: `${J}c@mail.test`}, users, review: {reviewerSuggestionEnabled: true}, ...extra});
        const c = {J, id: r.contextId, u: {...u, admin: 'admin'}, name}; fact(`context-${prefix}`, {J, id: r.contextId}); return c;
    }
    const sug = (givenName, familyName, email, affiliation = 'Some College', suggestionReason = 'Knows the field.') => ({givenName, ...(familyName ? {familyName} : {}), email, affiliation, suggestionReason});
    const fresh = (c, k, given = 'Xavier', family = 'Noaccount') => sug(given, family, `${given.toLowerCase()}${k}.${c.J}@mail.test`, 'Nowhere University');
    const uname = (c, k) => `${k}${c.J}`.toLowerCase().slice(0, 30);
    const sub = (c, k, spec) => L.sub(c, k, {participants: [{username: c.u.se, role: 'sectionEditor'}, ...(c.u.ge ? [{username: c.u.ge, role: 'guestEditor'}] : [])], ...spec});

    // ---- the window and what stands behind it ---------------------------------------------
    const ADD = '#advancedReviewerSearch, form#createReviewerForm, form#enrollExistingReviewerForm';
    const sugs = async (a) => ((await L.windowRead(a)).suggestions || []).map((x) => `${x.text}${x.buttons.length ? '' : ' [no button]'}`);
    /** Every "Add Reviewer" window on the page, the covered ones too: its forms, its list, what is selected. */
    const stack = (a) => a.page.evaluate((sel) => { const f = (x) => (x || '').replace(/\s+/g, ' ').trim(); const vis = (e) => !!e && e.getClientRects().length > 0;
        return [...document.querySelectorAll('[role=dialog]')].filter((d) => vis(d) && d.querySelector(sel) && !d.querySelector('[data-cy="reviewer-manager"]')).map((d) => ({title: f((d.querySelector('h1,h2') || {}).innerText), left: Math.round(d.getBoundingClientRect().left), ariaHidden: !!d.closest('[aria-hidden="true"]') || undefined, headings: [...d.querySelectorAll('h2,h3')].filter(vis).map((h) => f(h.innerText)), forms: [...d.querySelectorAll('form')].filter(vis).map((x) => x.id), suggestions: [...d.querySelectorAll('.reviewer-sugestions-list .listPanel__item')].filter(vis).map((x) => f(x.innerText).slice(0, 70)), selected: [...d.querySelectorAll('.selected_reviewer')].filter(vis).map((x) => f(x.innerText)), reviewerId: [...d.querySelectorAll('input[name="reviewerId"]')].map((x) => x.value), adds: [...d.querySelectorAll('button')].filter(vis).filter((b) => f(b.innerText) === 'Add Reviewer').length})); }, ADD);
    /** The first window's ways out as controls: every visible button or link that reads Close, Cancel or OK. */
    const exits = (a) => L.win(a).evaluate((d) => [...d.querySelectorAll('a, button')].filter((e) => e.getClientRects().length && /^(Close|Cancel|OK|Done)$/.test((e.getAttribute('aria-label') || e.innerText).replace(/\s+/g, ' ').trim())).map((e) => `${e.tagName.toLowerCase()} "${(e.getAttribute('aria-label') || e.innerText).trim()}" at ${Math.round(e.getBoundingClientRect().x)},${Math.round(e.getBoundingClientRect().y)}`));
    /** "Add Reviewer" of the window on top, pressed alone; waits for one window fewer, or for `wait` ms. */
    async function add(a, label, {wait = 12000, top = L.win(a)} = {}) {
        const t0 = Date.now(); const n = await L.windows(a); const url = a.page.url();
        const answered = a.page.waitForResponse((r) => /(update|create|enroll)-?reviewer/i.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
        await top.locator('button').filter({visible: true}).filter({hasText: /^\s*Add Reviewer\s*$/}).last().click(); const r = await answered; const o = {answer: r ? `${r.status()} ${flat(await r.text().catch(() => null), 160)}` : 'no request'};
        const until = Date.now() + wait; while (Date.now() < until && (await L.windows(a).catch(() => 0)) >= n) await sleep(200);
        const s1 = await snap(a, `${label}-a`, {png: false}); await idle(a.page); await sleep(900); await idle(a.page); const s2 = await snap(a, label);
        const x = a.since(t0); Object.assign(o, {windows: [n, await L.windows(a)], left: a.page.url() === url ? undefined : L.rel(a.page.url()), notices: [...new Set([...(s1.notices || []), ...(s2.notices || [])].map((z) => flat(typeof z === 'string' ? z : z.text || JSON.stringify(z), 200)))], dialogs: x.dialogs, bad: L.bad(a, t0), api: L.calls(a, t0), snap: s2.name}); return o;
    }
    /** The round as the workflow shows it after it is opened anew. */
    async function round(a, s, k, label) { const r = await L.openAt(a, s, k, label); return {panel: L.names(r.panel), rows: await L.rowsNow(a), secondary: r.secondary, bad: r.bad, snap: r.snap}; }
    /** ... and what the "Add Reviewer" window lists there. */
    async function offered(a, label) { const w = await L.openAdd2(a, label); const o = {headings: w.headings, suggestions: w.suggestions && w.suggestions.map((x) => x.text), locate: await L.locate(a), snap: w.snap}; await L.leave4(a, 'close', 'accept', `${label}-left`); return o; }
    const stage1 = async (a, s, label) => { const r = await L.openAt(a, s, 'sub', label); return L.names(r.panel); };
    /** The window drawn on top, found by its place in the page: a third one is out of reach of the role queries L.win() uses. */
    const topmost = (a) => a.page.locator('[role=dialog]').filter({has: a.page.locator(ADD)}).filter({visible: true}).last();
    const username = async (a, v, w = L.win(a)) => { const b = w.locator('input[name="username"]'); await b.click(); await b.fill(v); };
    const accounts = (c) => Number(L.db(`select count(*) from users where email like '%${c.J}%'`));
    const onRound = (s) => L.db(`select u.username, ra.review_round_id from review_assignments ra join users u on u.user_id=ra.reviewer_id where ra.submission_id=${s.id} order by 1`).split('\n').filter(Boolean);
    const crashes = (a, t0) => a.errs.filter((x) => x.at >= t0).map((x) => x.text);
    async function actor(c, who) { const a = await L.actor2(c, who); a.errs = []; a.page.on('pageerror', (e) => a.errs.push({at: Date.now(), text: flat(e.message || e, 220)})); return a; }

    // ============================================================================================= list
    if (on('list')) await L.part('list', async () => {
        const c = await context('l');
        const s = await sub(c, 'KINDS', {reviewRounds: [RR({reviewers: [{username: c.u.r2, status: 'invited'}, {username: c.u.r3, status: 'accepted'}, {username: c.u.r4, status: 'declined'}]})], reviewerSuggestions: [
            sug('Rowena', 'Reviver', mail(c.u.rv), 'Typed College', '<p>First line of the reason.</p><p>Second line, with <strong>bold</strong> and <a href="https://pkp.sfu.ca">a link</a>.</p>'), sug('Edna', 'Reeder', mail(c.u.d1), 'Typed Institute'), fresh(c, 'l'), sug('Solo', null, `solo.${c.J}@mail.test`, 'One Name Institute'),
            sug('Noah', 'Second', mail(c.u.r2)), sug('Olga', 'Third', mail(c.u.r3)), sug('Petra', 'Fourth', mail(c.u.r4))]});
        const none = await sub(c, 'NONE', {reviewerSuggestions: []}); const many = await sub(c, 'MANY', {reviewerSuggestions: Array.from({length: 12}, (_, i) => fresh(c, `m${i}`, `Many${String.fromCharCode(65 + i)}`, 'Person'))});
        for (const who of ['mg', 'se', 'ed', 'admin', 'ge']) {
            if (!c.u[who]) continue; const a = await actor(c, who);
            await sect(`${who} list`, async (o) => { const r = await L.openAt(a, s, 'last', `${who}-1`); o.panel = L.names(r.panel); o.window = await L.openAdd2(a, `${who}-2`); o.locate = await L.locate(a); o.exits = await exits(a); o.named = await L.list(a).getByRole('button', {name: 'Select undefined', exact: true}).count(); o.buttons = await L.list(a).getByRole('button').count(); o.locateNamed = await L.lp(a).getByRole('button', {name: 'Select Rowan Reviewer', exact: true}).count(); });
            await sect(`${who} selects each kind`, async (o) => {
                o.noAccount = await L.select(a, 'Xavier Noaccount', `${who}-3`); o.stackNoAccount = await stack(a); o.left1 = await L.leave4(a, 'cancel', 'accept', `${who}-4`);
                o.noRole = await L.select(a, 'Edna Reeder', `${who}-5`); o.group = (await L.form(a)).userGroup; o.left2 = await L.leave4(a, 'cancel', 'accept', `${who}-6`);
                o.reviewer = await L.select(a, 'Rowena Reviver', `${who}-7`); o.stackReviewer = await stack(a); o.left3 = await L.leave4(a, 'cancel', 'accept', `${who}-8`);
            });
            if (who === 'mg') {
                await sect('one name alone', async (o) => { await L.openAt(a, s, 'last', 'solo-1'); await L.openAdd2(a); o.entry = await L.item(a, 'Solo').innerText(); o.select = await L.select(a, 'Solo', 'solo-2'); await L.leave4(a, 'cancel', 'accept', 'solo-3'); });
                await sect('the reason with formatting', async (o) => { await L.openAt(a, s, 'last', 'reason-1'); await L.openAdd2(a); o.html = await L.item(a, 'Rowena Reviver').locator('.listPanel__itemSubtitle').innerHTML(); await L.leave4(a, 'close', 'accept', 'reason-2'); });
                await sect('no suggestion', async (o) => { Object.assign(o, await round(a, none, 'last', 'none-1')); o.window = await L.openAdd2(a, 'none-2'); await L.leave4(a, 'close', 'accept', 'none-3'); });
                await sect('twelve suggestions', async (o) => { await L.openAt(a, many, 'last', 'many-1'); const w = await L.openAdd2(a, 'many-2'); o.count = w.suggestions.length; o.pages = await L.list(a).locator('.pkpPagination, nav').count(); await L.leave4(a, 'close', 'accept', 'many-3'); });
                await sect('the setting off, then on', async (o) => {
                    o.off = (await L.set(a, c.J, {suggest: false}, 'set-off')).after; Object.assign(o, {offRound: await round(a, s, 'last', 'off-1')}); o.offWindow = await L.openAdd2(a, 'off-2'); await L.leave4(a, 'close', 'accept', 'off-3');
                    o.on = (await L.set(a, c.J, {suggest: true}, 'set-on')).after; await L.openAt(a, s, 'last', 'on-1'); const w = await L.openAdd2(a, 'on-2'); o.onWindow = {headings: w.headings, n: w.suggestions && w.suggestions.length}; await L.leave4(a, 'close', 'accept', 'on-3');
                });
            }
            await L.closeAll();
        }
    });

    // ============================================================================================= same
    if (on('same')) await L.part('same', async () => {
        const c = await context('s');
        for (const who of ['mg', 'se']) {
            const s = await sub(c, `SAME${who}`, {reviewerSuggestions: [sug('Rowena', 'Reviver', mail(c.u.rv), 'Typed College'), sug('Nora', 'Seconda', mail(c.u.r2)), fresh(c, who)]}); const a = await actor(c, who);
            await sect(`${who} selected, changed, selected again, added`, async (o) => {
                const t0 = Date.now(); await L.openAt(a, s, 'last', `${who}-1`); await L.openAdd2(a, `${who}-2`); o.fromList = await L.select(a, 'Rowena Reviver', `${who}-3`); o.formList = await L.formRead(a); o.stack1 = await stack(a);
                await L.CHANGE.message(a); await L.win(a).getByText('Change', {exact: true}).click(); await L.lp(a).locator('input.pkpSearch__input').waitFor({timeout: T}); await L.letterReady(a); await idle(a.page); await sleep(900);
                o.changed = await L.windowRead(a, `${who}-4`); o.stack2 = await stack(a); await L.pick(a, 'Rowan Reviewer'); o.fromLocate = await L.formRead(a, `${who}-5`); o.stack3 = await stack(a);
                await L.win(a).getByText('Change', {exact: true}).click(); await L.lp(a).locator('input.pkpSearch__input').waitFor({timeout: T}); await L.letterReady(a); await idle(a.page); await sleep(900);
                o.again = await L.select(a, 'Rowena Reviver', `${who}-6`); o.sent = await add(a, `${who}-7`); o.now = {panel: L.names((await L.read(a)).panel), rows: await L.rowsNow(a)}; o.errors = crashes(a, t0); o.reloaded = await round(a, s, 'last', `${who}-8`); o.offered = await offered(a, `${who}-9`); o.records = L.matched(s);
            });
            await sect(`${who} selected and added at once`, async (o) => { await L.openAt(a, s, 'last', `${who}-10`); await L.openAdd2(a); o.select = await L.select(a, 'Nora Seconda', `${who}-11`); o.sent = await add(a, `${who}-12`); o.now = {panel: L.names((await L.read(a)).panel), rows: await L.rowsNow(a)}; o.mail = (await L.mails(mail(c.u.r2), new Date(Date.now() - 60000), {wait: 2500})).map((m) => m.subject); });
            await L.closeAll();
        }
    });

    // ============================================================================================= inner
    if (on('inner')) await L.part('inner', async () => {
        const c = await context('i'); let i = 0;
        for (const who of ['mg', 'se']) {
            const d = who === 'mg' ? 'd1' : 'd2'; const x = fresh(c, who), y = fresh(c, `${who}y`, 'Yara', 'Pending'); const rv = who === 'mg' ? 'rv' : 'r2';
            const s = await sub(c, `IN${who}`, {files: [{file: 'article.pdf'}], reviewerSuggestions: [x, sug('Edna', 'Reeder', mail(c.u[d])), sug('Rowena', 'Reviver', mail(c.u[rv])), y]}); const a = await actor(c, who);
            await sect(`${who} no account`, async (o) => {
                await L.openAt(a, s, 'last', `${who}-1`); await L.openAdd2(a, `${who}-2`); o.select = await L.select(a, 'Xavier Noaccount', `${who}-3`); o.stack = await stack(a); if (who === 'mg') { o.empty = await add(a, `${who}-4e`, {wait: 2500}); o.emptyErrors = await L.win(a).locator('label.error, .error').evaluateAll((e) => e.filter((z) => z.getClientRects().length && z.innerText.trim()).map((z) => z.innerText.trim())); }
                await username(a, uname(c, `x${who}`)); o.sent = await add(a, `${who}-4`); o.stackAfter = await stack(a); o.list = await L.windowRead(a, `${who}-5`); o.locate = await L.locate(a); o.exits = await exits(a);
                o.gap = await L.list(a).locator('.listPanel__item').evaluateAll((e) => e.map((z) => ({text: z.innerText.trim().slice(0, 30), height: Math.round(z.getBoundingClientRect().height), focusable: z.querySelectorAll('button, a').length})));
            });
            await sect(`${who} an account without the role, next in the same window`, async (o) => { o.select = await L.select(a, 'Edna Reeder', `${who}-6`); o.sent = await add(a, `${who}-7`); o.list = await L.windowRead(a, `${who}-8`); o.locate = await L.locate(a); });
            await sect(`${who} closed and opened again`, async (o) => { o.left = await L.leave4(a, 'close', 'accept', `${who}-9`); o.now = {panel: L.names((await L.read(a)).panel), rows: await L.rowsNow(a)}; const w = await L.openAdd2(a, `${who}-10`); o.list = w.suggestions; o.locate = await L.locate(a); });
            await sect(`${who} one more from the second window, then a Reviewer in the first`, async (o) => {
                await L.select(a, 'Yara Pending', `${who}-11`); await username(a, uname(c, `y${who}`)); o.sentInner = await add(a, `${who}-12`); o.select = await L.select(a, 'Rowena Reviver', `${who}-13`); o.stack = await stack(a); o.sent = await add(a, `${who}-14`);
                o.reloaded = await round(a, s, 'last', `${who}-15`); o.offered = await offered(a, `${who}-16`); o.stage1 = await stage1(a, s, `${who}-17`); o.records = L.matched(s);
            });
            if (who === 'mg') { const w = await sub(c, 'OUT', {reviewerSuggestions: [fresh(c, 'out')]}); for (const how of ['close', 'escape', 'beside']) await sect(`the first window left by ${how}`, async (o) => { await L.openAt(a, w, 'last', `out${++i}-1`); await L.openAdd2(a); o.left = await L.leave4(a, how, 'accept', `out${i}-2`); o.workflowOpen = await a.page.locator('[data-cy="reviewer-manager"]').count(); }); }
            await L.closeAll();
        }
    });

    // ============================================================================================= ways
    if (on('ways')) await L.part('ways', async () => {
        const c = await context('w'); const s = await sub(c, 'WAYS', {reviewerSuggestions: [fresh(c, 'w'), sug('Edna', 'Reeder', mail(c.u.d1))]}); const a = await actor(c, 'mg'); const NEW = 'Xavier Noaccount', ENR = 'Edna Reeder'; const list = [];
        for (const n of [NEW, ENR]) for (const how of ['close', 'cancel', 'escape', 'beside']) list.push([n, {how}]);
        for (const n of [NEW, ENR]) for (const [how, out] of [['close', false], ['close', true], ['cancel', true]]) list.push([n, {change: 'message', how, out}]);
        for (const [n, change] of [[NEW, 'username'], [ENR, 'due']]) for (const [how, out, answer] of [['close', false], ['close', true, 'accept'], ['close', true, 'dismiss'], ['cancel', false], ['cancel', true], ['escape', false], ['escape', true], ['beside', false], ['beside', true]]) list.push([n, {change, how, out, answer}]);
        list.push([NEW, {change: 'suggest', how: 'close'}]); let i = 0;
        for (const [n, w] of list) await sect(`${n.split(' ')[0]}: ${w.change || 'none'}, ${w.out ? 'caret out' : 'caret in'}, ${w.how}${w.answer ? `, ${w.answer}` : ''}`, async (o) => {
            const l = String(++i).padStart(2, '0'); await L.openAt(a, s, 'last', `${l}-0`); await L.openAdd2(a); await L.select(a, n, `${l}-1`); await L.CHANGE[w.change || 'none'](a); if (w.out) await L.blur(a);
            o.held = await L.held(a); o.left = await L.leave4(a, w.how, w.answer, `${l}-2`); const st = await stack(a); o.after = st.map((x) => ({forms: x.forms, suggestions: x.suggestions.length}));
            if (o.left.windows[1] === 1) { await L.select(a, n, `${l}-3`); o.reopened = await L.held(a); } else if (o.left.windows[1] === 2) o.stays = await L.held(a);
        });
        await sect('at the end', async (o) => { Object.assign(o, await round(a, s, 'last', 'end')); });
    });

    // ============================================================================================= back
    if (on('back')) await L.part('back', async () => {
        const c = await context('b'); // "Edna Reeder" stands for d1, who must stay without the role; the one section that adds her takes d3
        const S = (k, edna = 'd1') => sub(c, k, {reviewerSuggestions: [fresh(c, k.toLowerCase()), sug('Edna', 'Reeder', mail(c.u[edna])), sug('Rowena', 'Reviver', mail(c.u.rv))]});
        const back = async (a, label) => { const t0 = Date.now(); await L.win(a).getByText('Back to Search', {exact: true}).first().click(); await L.win(a).locator('#searchGridAndButton input.pkpSearch__input').first().waitFor({timeout: T}); await idle(a.page); await sleep(1500); const w = await L.windowRead(a, label); return {headings: w.headings, stack: await stack(a), errors: crashes(a, t0), asked: a.since(t0).dialogs, snap: w.snap}; };
        const nested = async (a, s, n, label, o) => { await L.openAt(a, s, 'last', `${label}-1`); await L.openAdd2(a); o.select = await L.select(a, n, `${label}-2`); o.links = (await L.formRead(a)).links; o.back = await back(a, `${label}-3`); };
        const pickHere = async (a, name) => { await L.lp(a).locator('.listPanel__item').filter({hasText: name}).first().getByRole('button', {name: /^(Select|Reassign) /}).first().click(); await sleep(1500); await idle(a.page); };
        for (const [who, n, l] of [['mg', 'Xavier Noaccount', 'new'], ['se', 'Edna Reeder', 'enroll']]) {
            const a = await actor(c, who);
            await sect(`${who} ${l}: another reviewer picked there and added`, async (o) => {
                const s = await S(`A${l}`); const n0 = accounts(c); await nested(a, s, n, l, o); const t0 = Date.now(); const since = new Date(Date.now() - 1000); await pickHere(a, 'Noah Second'); o.picked = {stack: await stack(a), snap: (await snap(a, `${l}-4`)).name, errors: crashes(a, t0)};
                const nav = a.page.waitForNavigation({timeout: 12000}).catch(() => null); await L.win(a).getByRole('button', {name: 'Add Reviewer', exact: true}).last().click(); const r = await nav; await sleep(1500);
                o.pressed = {navigated: !!r, status: r && r.status(), type: r && r.headers()['content-type'], url: L.rel(a.page.url()), body: flat(await a.page.locator('body').innerText().catch(() => null), 200), windows: await L.windows(a).catch(() => null), snap: (await snap(a, `${l}-5`)).name};
                o.accounts = [n0, accounts(c)]; o.db = onRound(s); await a.page.goBack().catch(() => {}); await L.settle(a).catch(() => {}); o.browserBack = {url: L.rel(a.page.url()), snap: (await snap(a, `${l}-6`)).name}; o.reloaded = await round(a, s, 'last', `${l}-7`); o.mail = (await L.mails(mail(c.u.r2), since, {wait: 2500, atLeast: 0})).map((m) => m.subject);
                o.role = L.db(`select count(*) from user_user_groups uug join user_groups ug on ug.user_group_id=uug.user_group_id join users u on u.user_id=uug.user_id where u.username='${c.u.d1}' and ug.role_id=4096`);
            });
            await sect(`${who} ${l}: a suggestion chosen again there`, async (o) => {
                const s = await S(`B${l}`, 'd3'); await nested(a, s, n, `${l}b`, o); const err = Date.now(); await L.item(a, n).getByRole('button').first().click(); const w = topmost(a); await w.locator(l === 'new' ? 'form#createReviewerForm input[name="username"]' : 'form#enrollExistingReviewerForm select[name="userGroupId"]').waitFor({timeout: T}); await idle(a.page); await sleep(2000);
                o.stack = await stack(a); o.third = {snap: (await snap(a, `${l}b-4`)).name, exposed: await kit.axExposure(a.page, l === 'new' ? 'form#createReviewerForm' : 'form#enrollExistingReviewerForm').catch((e) => flat(e.message, 200))}; if (l === 'new') await username(a, uname(c, 'third'), w); o.sent = await add(a, `${l}b-5`, {top: w}); o.errors = crashes(a, err); o.after = await stack(a); o.reloaded = await round(a, s, 'last', `${l}b-6`); o.records = L.matched(s);
            });
            await sect(`${who} ${l}: the suggested Reviewer chosen there`, async (o) => {
                const s = await S(`C${l}`); await nested(a, s, n, `${l}c`, o); await L.item(a, 'Rowena Reviver').getByRole('button').first().click(); await sleep(1500); await idle(a.page); o.picked = {stack: await stack(a), snap: (await snap(a, `${l}c-4`)).name};
                o.left = await L.leave4(a, 'close', 'accept', `${l}c-5`); o.firstWindow = await stack(a); if (await L.windows(a)) { o.sent = await add(a, `${l}c-6`, {wait: 6000}); } o.reloaded = await round(a, s, 'last', `${l}c-7`); o.records = L.matched(s); o.db = onRound(s);
            });
            await sect(`${who} ${l}: the second window closed, then the first one used`, async (o) => {
                const s = await S(`D${l}`); await nested(a, s, n, `${l}d`, o); o.left = await L.leave4(a, 'close', 'accept', `${l}d-4`); o.firstWindow = await stack(a); const t0 = Date.now(); await pickHere(a, 'Noah Second'); o.picked = {stack: await stack(a), letter: flat((await L.form(a)).letter, 80), snap: (await snap(a, `${l}d-5`)).name, errors: crashes(a, t0)};
                o.sent = await add(a, `${l}d-6`, {wait: 6000}); o.reloaded = await round(a, s, 'last', `${l}d-7`); o.db = onRound(s);
            });
            await sect(`${who} ${l}: the other links pressed there`, async (o) => {
                const s = await S(`E${l}`); await nested(a, s, n, `${l}e`, o); const was = JSON.stringify(await stack(a)); let k = 3;
                for (const name of ['Create New Reviewer', 'Enroll Existing User', 'Change']) { const t0 = Date.now(); await L.win(a).locator('a:visible').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}).first().click(); await sleep(2500); await idle(a.page); const x = a.since(t0); const now = await stack(a); o[name] = {changed: JSON.stringify(now) !== was, stack: JSON.stringify(now) !== was ? now : undefined, requests: x.net.map((z) => `${z.m} ${z.s} ${L.rel(z.u).slice(-150)}`), asked: x.dialogs, errors: crashes(a, t0), snap: (await snap(a, `${l}e-${++k}`)).name}; }
                o.left = await L.leave4(a, 'cancel', 'accept', `${l}e-8`); o.firstWindow = await stack(a);
            });
            await L.closeAll();
        }
    });

    // ============================================================================================= cancel
    if (on('cancel')) await L.part('cancel', async () => {
        const c = await context('c'); const a = await actor(c, 'mg');
        for (const [n, l] of [['Xavier Noaccount', 'new'], ['Edna Reeder', 'enroll']]) for (const how of ['cancel', 'escape', 'beside', 'close']) await sect(`${l}: "Back to Search", then ${how}`, async (o) => {
            const s = await sub(c, `${l}${how}`, {reviewerSuggestions: [fresh(c, `${l}${how}`), sug('Edna', 'Reeder', mail(c.u.d1))]}); await L.openAt(a, s, 'last', `${l}-${how}-1`); await L.openAdd2(a); await L.select(a, n, `${l}-${how}-2`);
            await L.win(a).getByText('Back to Search', {exact: true}).first().click(); await L.win(a).locator('#searchGridAndButton input.pkpSearch__input').first().waitFor({timeout: T}); await idle(a.page); await sleep(1500);
            o.found = await L.win(a).locator('a, button').filter({hasText: /^\s*Cancel\s*$/}).evaluateAll((es) => es.map((e) => ({tag: e.tagName, id: e.id, seen: e.getClientRects().length > 0})));
            const t0 = Date.now(); o.left = await L.leave4(a, how, 'accept', `${l}-${how}-3`); o.errors = crashes(a, t0); o.stack = (await stack(a)).map((x) => ({forms: x.forms, suggestions: x.suggestions.length, selected: x.selected}));
        });
        await L.closeAll();
    });

    // ============================================================================================= match
    if (on('match')) await L.part('match', async () => {
        const c = await context('m'); const a = await actor(c, 'mg'); const se = await actor(c, 'se');
        const end = async (o, by, s, k, label) => { o.reloaded = await round(by, s, k, `${label}-r`); o.offered = await offered(by, `${label}-o`); o.stage1 = await stage1(by, s, `${label}-s`); o.records = L.matched(s); };
        for (const [who, b] of [['mg', a], ['se', se]]) await sect(`${who} "Locate a Reviewer"`, async (o) => { const s = await sub(c, `LOC${who}`, {reviewerSuggestions: [sug('Rowena', 'Reviver', mail(c.u.rv)), fresh(c, `l${who}`)]}); await L.openAt(b, s, 'last', `loc${who}-1`); await L.openAdd2(b); await L.pick(b, 'Rowan Reviewer'); o.form = await L.formRead(b, `loc${who}-2`); o.sent = await add(b, `loc${who}-3`); o.now = L.names((await L.read(b)).panel); await end(o, b, s, 'last', `loc${who}`); });
        /** One of the window's own two links: a form opened with nothing from a suggestion. */
        const link = async (b, re, id) => { await L.openAdd2(b); await L.win(b).locator('a:visible').filter({hasText: re}).first().click(); await b.page.locator(`form#${id}`).last().waitFor({timeout: T}); await L.letterReady(b); await idle(b.page); await sleep(900); };
        await sect('"Create New Reviewer" with the suggested address typed', async (o) => {
            const x = fresh(c, 'own'); const s = await sub(c, 'OWN', {reviewerSuggestions: [x]}); await L.openAt(a, s, 'last', 'own-1'); await link(a, /Create New Reviewer/, 'createReviewerForm'); const w = L.win(a); await w.locator('input[name^="givenName"]').first().fill('Otto'); await w.locator('input[name^="familyName"]').first().fill('Othername'); await w.locator('input[name="email"]').fill(x.email); await username(a, uname(c, 'own')); o.form = await L.formRead(a, 'own-2'); o.sent = await add(a, 'own-3'); o.now = L.names((await L.read(a)).panel); await end(o, a, s, 'last', 'own');
        });
        await sect('"Enroll Existing User" with the suggested person picked', async (o) => {
            const s = await sub(c, 'ENR', {reviewerSuggestions: [sug('Edna', 'Reeder', mail(c.u.d1)), fresh(c, 'enr')]}); await L.openAt(a, s, 'last', 'enr-1'); await link(a, /Enroll Existing User/, 'enrollExistingReviewerForm'); const g = L.win(a).locator('select[name="userGroupId"]'); const opts = await g.locator('option').allInnerTexts(); await g.selectOption({label: opts.find((z) => /External Reviewer/.test(z)) || opts.find((z) => /Reviewer/.test(z))});
            const b = L.win(a).locator('input[id^="userId_input"]').first(); await b.click(); await b.pressSequentially('Enid', {delay: 60}); const m = a.page.locator('.ui-autocomplete li').filter({visible: true}); await m.first().waitFor({timeout: 10000}); o.found = (await m.allInnerTexts()).map((z) => flat(z, 90)); await m.first().click(); await sleep(400); o.sent = await add(a, 'enr-2'); o.now = L.names((await L.read(a)).panel); await end(o, a, s, 'last', 'enr');
        });
        for (const [k, how] of [['ROWMAIL', 'row'], ['LISTMAIL', 'list']]) await sect(`another address in the form opened from the ${how}`, async (o) => {
            const s = await sub(c, k, {reviewerSuggestions: [fresh(c, k.toLowerCase())]}); const l = k.toLowerCase(); await L.openAt(a, s, 'last', `${l}-1`); if (how === 'row') await L.quickWindow(a, 'Xavier Noaccount'); else { await L.openAdd2(a); await L.select(a, 'Xavier Noaccount', `${l}-2`); }
            await L.win(a).locator('input[name="email"]').fill(`changed.${l}.${c.J}@mail.test`); await username(a, uname(c, `c${how}`)); o.form = await L.formRead(a, `${l}-3`); o.sent = await add(a, `${l}-4`); if (how === 'list') { o.list = await L.windowRead(a, `${l}-5`); o.locate = await L.locate(a); await L.leave4(a, 'close', 'accept', `${l}-6`); } o.now = L.names((await L.read(a)).panel); await end(o, a, s, 'last', l);
        });
        await sect('another person picked in the enroll form opened from the list', async (o) => {
            const s = await sub(c, 'SWAP', {reviewerSuggestions: [sug('Greta', 'Reeder', mail(c.u.d3))]}); await L.openAt(a, s, 'last', 'swap-1'); await L.openAdd2(a); await L.select(a, 'Greta Reeder', 'swap-2'); const b = L.win(a).locator('input[id^="userId_input"]').first(); await b.click(); await b.press('ControlOrMeta+a'); await b.press('Delete'); await b.pressSequentially('Faye', {delay: 60}); const m = a.page.locator('.ui-autocomplete li').filter({visible: true}); await m.first().waitFor({timeout: 10000}); await m.first().click(); await sleep(400);
            o.held = await L.held(a); o.sent = await add(a, 'swap-3'); o.list = await L.windowRead(a, 'swap-4'); o.locate = await L.locate(a); await L.leave4(a, 'close', 'accept', 'swap-5'); await end(o, a, s, 'last', 'swap');
        });
        await sect('two rounds: on the first by a seed, added on the second', async (o) => {
            const s = await sub(c, 'TWOSEED', {reviewRounds: [RR({reviewers: [{username: c.u.r3, status: 'invited'}]}), RR({reviewers: []})], reviewerSuggestions: [sug('Olivia', 'Terza', mail(c.u.r3)), fresh(c, 'ts')]}); o.round1 = await round(a, s, 0, 'ts-1'); o.offered1 = await offered(a, 'ts-2'); o.round2 = await round(a, s, 1, 'ts-3'); await L.openAdd2(a, 'ts-4'); o.list2 = await sugs(a); o.select = await L.select(a, 'Olivia Terza', 'ts-5'); o.letter = flat((await L.form(a)).letter, 120); o.chooser = (await L.form(a)).chooser; o.sent = await add(a, 'ts-6'); o.round1After = await round(a, s, 0, 'ts-7'); await end(o, a, s, 1, 'ts');
        });
        await sect('two rounds: reviewed on the first, chosen on the second from either list', async (o) => {
            const s = await sub(c, 'TWODONE', {reviewRounds: [RR({reviewers: [{username: c.u.r4, status: 'completed', confirmed: true}]}), RR({reviewers: []})], reviewerSuggestions: [sug('Pia', 'Vierte', mail(c.u.r4))]}); await L.openAt(a, s, 1, 'td-1'); o.window = await L.openAdd2(a, 'td-2'); o.locate = await L.locate(a); o.fromList = await L.select(a, 'Pia Vierte', 'td-3'); const f = await L.form(a); o.list = {chooser: f.chooser, letter: flat(f.letter, 160)}; await L.leave4(a, 'cancel', 'accept', 'td-4');
            await L.openAdd2(a); await L.pick(a, 'Petra Fourth'); const g = await L.form(a); o.own = {selected: g.selected, chooser: g.chooser, letter: flat(g.letter, 160)}; await L.leave4(a, 'cancel', 'accept', 'td-5');
        });
        for (const [k, i] of [['FIRST', 0], ['SECOND', 1]]) await sect(`two rounds: added on round ${i + 1}`, async (o) => {
            const s = await sub(c, k, {reviewRounds: [RR({reviewers: []}), RR({reviewers: []})], reviewerSuggestions: [sug('Rowena', 'Reviver', mail(c.u.rv)), fresh(c, k.toLowerCase())]}); await L.openAt(a, s, i, `${k}-1`); await L.openAdd2(a); await L.select(a, 'Rowena Reviver', `${k}-2`); o.sent = await add(a, `${k}-3`); await end(o, a, s, i, `${k}-same`); o.other = {}; await end(o.other, a, s, 1 - i, `${k}-other`);
        });
    });

    // ============================================================================================= matched
    if (on('matched')) await L.part('matched', async () => {
        const c = await context('d'); const a = await actor(c, 'mg');
        const rowMenu = async (b, name) => { await sleep(500); await L.rowOf(b, name).getByRole('button', {name: /More Actions/}).click(); await b.page.getByRole('menuitem').first().waitFor({timeout: 10000}); return (await b.page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 60)); };
        const act = async (b, name, item, label) => { const items = await rowMenu(b, name); const t0 = Date.now(); await b.page.getByRole('menuitem', {name: item, exact: true}).click(); const w = b.page.locator('[role=dialog]:visible').filter({has: b.page.locator('form')}).last(); const press = w.getByRole('button', {name: item, exact: true}).last(); await press.waitFor({timeout: T}); await b.page.waitForFunction(() => { const m = window.tinyMCE || window.tinymce; const f = [...document.querySelectorAll('[role=dialog] form textarea')]; return f.every((z) => { const e = m && m.get(z.id); return !z.classList.contains('richContent') || (e && e.initialized); }); }, null, {timeout: 15000}).catch(() => {}); await idle(b.page); await sleep(700); const form = (await snap(b, `${label}-window`)).name; await press.click(); await press.waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await idle(b.page); await sleep(900); const z = await snap(b, label); return {items, form, notices: z.notices, bad: L.bad(b, t0), snap: z.name}; };
        const look = async (s, label) => { const o = await round(a, s, 'last', `${label}-r`); o.offered = await offered(a, `${label}-o`); o.stage1 = await stage1(a, s, `${label}-s`); o.records = L.matched(s); return o; };
        const reviewer = async (k, s) => { const b = await actor(c, k); const w = new ReviewWizardPage(b.page, c.J); await w.goto(s.id); await idle(b.page); await sleep(500); return {b, w}; };
        const addAgain = async (s, name, label) => { await L.openAt(a, s, 'last', `${label}-1`); await L.openAdd2(a); await L.pick(a, name); const o = {sent: await add(a, `${label}-2`)}; o.after = await round(a, s, 'last', `${label}-3`); o.stage1 = await stage1(a, s, `${label}-4`); o.records = L.matched(s); return o; };
        for (const [k, via] of [['UNLIST', 'list'], ['UNROW', 'row']]) await sect(`unassigned, added from the ${via}`, async (o) => {
            const s = await sub(c, k, {reviewerSuggestions: [sug('Rowena', 'Reviver', mail(c.u.rv)), fresh(c, k.toLowerCase())]}); await L.openAt(a, s, 'last', `${k}-1`); if (via === 'list') { await L.openAdd2(a); await L.select(a, 'Rowena Reviver', `${k}-2`); } else await L.quickWindow(a, 'Rowena Reviver'); o.sent = await add(a, `${k}-3`); o.matched = await round(a, s, 'last', `${k}-4`);
            o.act = await act(a, 'Rowan Reviewer', 'Unassign Reviewer', `${k}-5`); o.now = {panel: L.names((await L.read(a)).panel), rows: await L.rowsNow(a)}; o.after = await look(s, `${k}-6`); if (via === 'list') o.again = await addAgain(s, 'Rowan Reviewer', `${k}-7`);
        });
        await sect('unassigned, the account made from the suggestion', async (o) => { const x = fresh(c, 'made'); const s = await sub(c, 'MADE', {reviewerSuggestions: [x]}); await L.openAt(a, s, 'last', 'made-1'); await L.openAdd2(a); await L.select(a, 'Xavier Noaccount', 'made-2'); await username(a, uname(c, 'made')); o.sent = await add(a, 'made-3'); await L.leave4(a, 'close', 'accept', 'made-4'); await L.openAt(a, s, 'last', 'made-5'); o.act = await act(a, 'Xavier Noaccount', 'Unassign Reviewer', 'made-6'); o.after = await look(s, 'made-7'); });
        await sect('accepted, then cancelled', async (o) => {
            const s = await sub(c, 'CANCEL', {reviewerSuggestions: [sug('Nora', 'Seconda', mail(c.u.r2)), fresh(c, 'can')]}); await L.openAt(a, s, 'last', 'can-1'); await L.openAdd2(a); await L.select(a, 'Nora Seconda', 'can-2'); o.sent = await add(a, 'can-3'); const {b, w} = await reviewer('r2', s); await w.accept(); await snap(b, 'can-4');
            await L.openAt(a, s, 'last', 'can-5'); o.act = await act(a, 'Noah Second', 'Cancel Reviewer', 'can-6'); o.after = await look(s, 'can-7'); await L.openAt(a, s, 'last', 'can-8'); o.menuAfter = await rowMenu(a, 'Noah Second');
        });
        await sect('declined by the reviewer', async (o) => {
            const s = await sub(c, 'DECLINE', {reviewerSuggestions: [sug('Olivia', 'Terza', mail(c.u.r3)), fresh(c, 'dec')]}); await L.openAt(a, s, 'last', 'dec-1'); await L.openAdd2(a); await L.select(a, 'Olivia Terza', 'dec-2'); o.sent = await add(a, 'dec-3'); const {b, w} = await reviewer('r3', s); await w.decline(); await snap(b, 'dec-4'); o.after = await look(s, 'dec-5');
        });
    });

    // ============================================================================================= press
    if (on('press') && isOMP) await L.part('press', async () => {
        const c = await context('p', {}, {...PEOPLE, ir: ['Ingrid', 'Internal', ['internalReviewer']]});
        for (const who of ['mg', 'se']) {
            const s = await sub(c, `INT${who}`, {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: []}], reviewerSuggestions: [sug('Rowena', 'Reviver', mail(c.u.rv)), sug('Inga', 'Interna', mail(c.u.ir)), sug('Edna', 'Reeder', mail(c.u[who === 'mg' ? 'd1' : 'd2'])), fresh(c, `p${who}`), fresh(c, `q${who}`, 'Yara', 'Pending')]}); const a = await actor(c, who);
            await sect(`${who} Internal Review`, async (o) => { Object.assign(o, await round(a, s, 0, `${who}-1`)); o.window = await L.openAdd2(a, `${who}-2`); o.locate = await L.locate(a); await L.leave4(a, 'close', 'accept', `${who}-3`); });
            for (const [n, k] of [['Rowena Reviver', 'ex'], ['Inga Interna', 'in']]) await sect(`${who} ${n} added there`, async (o) => { await L.openAt(a, s, 0, `${who}-${k}-1`); await L.openAdd2(a); o.select = await L.select(a, n, `${who}-${k}-2`); o.sent = await add(a, `${who}-${k}-3`); });
            await sect(`${who} Edna and Xavier added there`, async (o) => { await L.openAt(a, s, 0, `${who}-x-1`); await L.openAdd2(a); o.edna = await L.select(a, 'Edna Reeder', `${who}-x-2`); o.group = (await L.form(a)).userGroup; o.sentEdna = await add(a, `${who}-x-3`); o.xavier = await L.select(a, 'Xavier Noaccount', `${who}-x-4`); o.groupX = (await L.form(a)).userGroup; await username(a, uname(c, `px${who}`)); o.sentXavier = await add(a, `${who}-x-5`); o.list = await L.windowRead(a, `${who}-x-6`); await L.leave4(a, 'close', 'accept', `${who}-x-7`); o.internal = await round(a, s, 0, `${who}-x-8`); o.stage1 = await stage1(a, s, `${who}-x-9`); o.records = L.matched(s); });
            await sect(`${who} External Review after it`, async (o) => { await L.openAt(a, s, 0, `${who}-e-1`); await U26.decide(app, a, 'Send to External Review', `press-${who}-decision`); await sleep(1500); const [stage, id] = L.db(`select stage_id, review_round_id from review_rounds where submission_id=${s.id} and stage_id=3`).split('|'); s.rounds.push({stageId: Number(stage), id: Number(id)}); o.external = await round(a, s, 'last', `${who}-e-2`); o.offered = await offered(a, `${who}-e-3`); o.stage1 = await stage1(a, s, `${who}-e-4`); });
            await L.closeAll();
        }
    });
    kit.note(`k4.js ran ${PARTS.join()} on ${app.name} (${L.RUN})`);
});
