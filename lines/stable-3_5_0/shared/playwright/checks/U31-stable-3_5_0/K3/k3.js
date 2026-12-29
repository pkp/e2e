// U31 "Reviewer suggestions" on stable-3_5_0, claim check K3: the editors' panel "Reviewers Suggested by Author", the
// row's "Add Reviewer" and the window it opens, what each step leaves in mail, log and tasks. Spec
// lines/stable-3_5_0/docs/specs/U31-reviewer-suggestions.md: Rules 8 to 8c, 9, Side effects; register A12, OMP1; notes
// t23, t24. Rule 8d (the setting off and on) is K1's part `setting`.
// Helpers: ./lib.js (on ../K1/lib.js, itself on U29-stable-3_5_0/K2/lib.js and what that names); the decision wizard is
// U26-stable-3_5_0/K2/lib.js.
//
// Parts (PART=a,b; default all; each seeds its own journal or press, none reads another's files):
//   panel    Rules 8, 8a, 8b: the rows and where the panel stands, at every stage a submission can have reached, after a
//            decline, after a return from Copyediting, on both of two rounds; nothing suggested
//   modes    Rule 9 and Side effects 2: the three forms to the end, by five editorial roles; 8a and 8c; mail, log, tasks
//   kinds    Rule 9: whose address it is: another journal's reviewer, a former reviewer, a disabled account, the author,
//            a reviewer assigned to the submission, an internal reviewer (OMP), no family name; another person picked
//   taken    Rule 9, A12: the person already on the round, two editors on one suggestion, a panel gone stale
//   ways     Rule 9 (t24): every way out of the window, nothing changed or one box changed, the caret in it or out
//   inner    Rule 9 (t24): the same ways out of the second window, opened from the list's "Select Reviewer"
//   search   Rule 9: "Back to Search" and what the window does from there
//   side     Side effects 1: the author adds, edits, deletes; then the final "Submit"
//   press    OMP1 (OMP alone): Internal Review, its window, then External Review
//
// Run (twice, each run its own seeds; one app per process):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U31-stable-3_5_0 PROBE_AGENT=ccK3 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U31-stable-3_5_0/K3/k3.js   (then omp; then PROBE_RUN=s2)
// Facts: <part>-facts-<run>-<app>.json (read every FAILED and PART-FAILED, not the exit code); snapshots <part>-<nnn>-<label>-<run>-<app>.
const {forEachApp} = require('../../../probe');
const makeLib = require('./lib');
const U26 = require('../../U26-stable-3_5_0/K2/lib');

const ALL = ['panel', 'modes', 'kinds', 'taken', 'ways', 'inner', 'search', 'side', 'press'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;

forEachApp(async (app) => {
    if (app.name === 'ops') { console.log('[k3] a preprint server has none of these screens (K1, part ops)'); return; }
    const isOJS = app.name === 'ojs'; const L = makeLib(app);
    const {sect, fact, flat, sleep, idle, kit, snap, isOMP, SEND, RR, T} = L;
    const on = (p) => PARTS.includes(p); const mail = (u) => `${u}@mail.test`;
    const PEOPLE = {
        mg: ['Mira', 'Manager', ['manager']], ed: ['Eve', 'Editor', ['editor']], se: ['Sid', 'Section', ['sectionEditor']], ...(isOJS ? {ge: ['Gus', 'Guest', ['guestEditor']]} : {}),
        au: ['Ava', 'Author', ['author']], rv: ['Rowan', 'Reviewer', ['externalReviewer']], r2: ['Noah', 'Second', ['externalReviewer']], r3: ['Olga', 'Third', ['externalReviewer']],
        ...Object.fromEntries(['mg', 'se', 'ed', 'admin', 'ge'].map((k) => [`d${k}`, [`Enid${k}`, 'Reader', ['reader']]])),
    };
    const team = (c) => [{username: c.u.se, role: 'sectionEditor'}, ...(c.u.ge ? [{username: c.u.ge, role: 'guestEditor'}] : [])];
    const sug = (givenName, familyName, email, affiliation = 'Some College', suggestionReason = 'Knows the field.') => ({givenName, ...(familyName ? {familyName} : {}), email, affiliation, suggestionReason});
    const fresh = (c, k, given = 'Xavier', family = 'Noaccount') => sug(given, family, `${given.toLowerCase()}${k}.${c.J}@mail.test`, 'Nowhere University');
    const uname = (c, k) => `${k}${c.J}`.toLowerCase().slice(0, 30);
    const sub = (c, k, spec) => L.sub(c, k, {participants: team(c), ...spec});

    // ============================================================================================= panel
    if (on('panel')) await L.part('panel', async () => {
        const c = await L.context('p', PEOPLE);
        const three = (k) => [sug('Rowan', 'Reviewer', mail(c.u.rv), 'Reviewer College', '<p>First line of the reason.</p><p>Second line, with <strong>bold</strong> and <a href="https://pkp.sfu.ca">a link</a>.</p>'), sug('Solo', null, `solo${k}.${c.J}@mail.test`, 'One Name Institute'), fresh(c, k)];
        const S = {};
        const seed = async (k, spec) => { try { S[k] = await sub(c, k, {reviewerSuggestions: three(k.toLowerCase()), ...spec}); } catch (e) { fact(`seed-${k}-FAILED`, flat(e.message, 500)); } };
        const one = {reviewRounds: [RR({reviewers: []})]};
        await seed('SUB', {decisions: []}); await seed('REV', {}); await seed('COPY', {decisions: [...SEND, 'accept'], ...one}); await seed('PROD', {decisions: [...SEND, 'accept', 'sendToProduction'], ...one});
        await seed('BACK', {decisions: [...SEND, 'accept', 'backFromCopyediting'], ...one}); await seed('DECL', {decisions: [...SEND, 'decline'], ...one}); await seed('SKIP', {decisions: ['skipExternalReview'], reviewRounds: []});
        await seed('TWO', {reviewRounds: [RR({reviewers: []}), RR({reviewers: []})]}); await seed('NONE', {reviewerSuggestions: []}); await seed('NONESUB', {decisions: [], reviewerSuggestions: []});
        for (const who of ['mg', 'se']) {
            const a = await L.actor2(c, who);
            for (const k of Object.keys(S)) await sect(`${who} ${k}`, async (o) => {
                o.sub = L.slim3(await L.openAt(a, S[k], 'sub', `${who}-${k}-sub`));
                for (let i = 0; i < S[k].rounds.length; i++) { const r = await L.openAt(a, S[k], i, `${who}-${k}-r${i + 1}`); o[`round${i + 1}`] = {...L.slim3(r), reviewersPanelAdds: await a.page.locator('[data-cy="reviewer-manager"]').getByRole('button', {name: 'Add Reviewer', exact: true}).count()}; }
                if (['COPY', 'PROD', 'SKIP'].includes(k)) o.landed = L.slim3(await L.openAt(a, S[k], null, `${who}-${k}-land`));
            });
            await sect(`${who} rows`, async (o) => {
                for (const [k, key] of [['SUB', 'sub'], ['REV', 'last']]) {
                    await L.openAt(a, S[k], key, `${who}-${k}-rows`); const p = a.page.locator('[data-cy="reviewer-suggestion-manager"]');
                    o[k] = await p.evaluate((d) => { const f = (x) => (x || '').replace(/\s+/g, ' ').trim(); const prev = d.previousElementSibling || (d.parentElement && d.parentElement.previousElementSibling); return {heading: f(d.querySelector('h3').textContent), above: prev ? f((prev.querySelector('h3') || prev).textContent).slice(0, 60) : null, rows: [...d.querySelectorAll('li')].map((l) => ({lines: l.innerText.split('\n').map(f).filter(Boolean), links: [...l.querySelectorAll('a')].map((x) => x.href), buttons: [...l.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || f(b.innerText)), email: /@/.test(l.innerText)}))}; });
                    await kit.loc(a.page, `${k}: the suggestions panel`, p);
                }
            });
            if (who === 'mg') await sect('added from the first of two rounds', async (o) => {
                await L.openAt(a, S.TWO, 0, 'two-1'); o.window = await L.rowWindow(a, 'Rowan Reviewer', 'two-2'); o.sent = await L.submit3(a, 'two-3');
                const r1 = await L.openAt(a, S.TWO, 0, 'two-4'); o.round1 = {panel: L.names(r1.panel), rows: await L.rowsNow(a)}; const r2 = await L.openAt(a, S.TWO, 1, 'two-5'); o.round2 = {panel: L.names(r2.panel), rows: await L.rowsNow(a)};
            });
            if (who === 'mg') await sect('added on a declined submission', async (o) => { await L.openAt(a, S.DECL, 'last', 'decl-1'); o.window = await L.rowWindow(a, 'Rowan Reviewer', 'decl-2'); o.left = await L.leave4(a, 'cancel', 'accept', 'decl-3'); });
            await L.closeAll();
        }
    });

    // ============================================================================================= modes
    if (on('modes')) await L.part('modes', async () => {
        const c = await L.context('m', PEOPLE); const all = {...Object.fromEntries(Object.entries(c.u).filter(([k]) => k !== 'admin').map(([k, u]) => [k, mail(u)]))};
        for (const who of ['mg', 'se', 'ed', 'admin', 'ge']) {
            if (!c.u[who]) continue; const d = `d${who}`; const x = fresh(c, who);
            // the account "Rowan Reviewer" is suggested as "Rowena Reviver", "Enid… Reader" as "Edna Reeder" (t23)
            const s = await sub(c, `M${who}`, {reviewerSuggestions: [sug('Rowena', 'Reviver', mail(c.u.rv), 'Typed College'), sug('Edna', 'Reeder', mail(c.u[d]), 'Typed Institute'), x]});
            const a = await L.actor2(c, who); const full = ['mg', 'se'].includes(who); const to = {...all, x: x.email}; let before = L.counts(c, s);
            const after = async (o, since, label) => { const n = L.counts(c, s); o.added = Object.fromEntries(Object.keys(n).map((k) => [k, n[k] - before[k]])); before = n; o.mails = await L.mailTo(to, since, {text: who === 'mg'}); o.records = L.matched(s); if (full) o.log = await L.log3(a, s, `${label}-log`); };
            await sect(`${who} a Reviewer's account`, async (o) => {
                o.before = L.slim3(await L.openAt(a, s, 'last', `${who}-1`)); o.window = await L.rowWindow(a, 'Rowena Reviver', `${who}-2`);
                if (who === 'se') { await L.CHANGE.message(a); await L.CHANGE.type(a); await L.type3(a, 'add', 'reviewDueDate', L.day(50)); o.changed = await L.held(a); }
                o.sent = await L.submit3(a, `${who}-3`); await after(o, o.sent.since, `${who}-4`); const r = await L.openAt(a, s, 'last', `${who}-5`); o.reloaded = {panel: L.names(r.panel), rows: await L.rowsNow(a)};
                if (who === 'se') { o.markerInMail = (await L.mails(mail(c.u.rv), o.sent.since, {wait: 3000})).some((m) => /K3 marker line/.test(m.text + m.html)); o.db = L.db1(s.id, c.u.rv); }
            });
            await sect(`${who} an account without the role`, async (o) => {
                o.window = await L.rowWindow(a, 'Edna Reeder', `${who}-6`); o.sent = await L.submit3(a, `${who}-7`); await after(o, o.sent.since, `${who}-8`); const r = await L.openAt(a, s, 'last', `${who}-9`); o.reloaded = {panel: L.names(r.panel), rows: await L.rowsNow(a)};
                o.roles = L.db(`select ug.role_id, us.setting_value from user_user_groups uug join user_groups ug on ug.user_group_id=uug.user_group_id join user_group_settings us on us.user_group_id=ug.user_group_id and us.setting_name='name' and us.locale='en' join users u on u.user_id=uug.user_id where u.username='${c.u[d]}'`);
            });
            await sect(`${who} no account`, async (o) => {
                o.window = await L.rowWindow(a, 'Xavier Noaccount', `${who}-10`);
                if (full) { o.empty = await L.submit3(a, `${who}-11`, {expectFail: true}); }
                if (who === 'se') { await L.CHANGE.suggest(a); o.suggested = (await L.held(a)).username; } else await L.win(a).locator('input[name="username"]').fill(uname(c, `x${who}`));
                o.sent = await L.submit3(a, `${who}-12`); await after(o, o.sent.since, `${who}-13`); const r = await L.openAt(a, s, 'last', `${who}-14`); o.reloaded = {panel: r.panel, rows: await L.rowsNow(a)}; o.submissionStage = L.slim3(await L.openAt(a, s, 'sub', `${who}-15`));
            });
            await L.closeAll();
        }
        await sect('tasks', async (o) => { for (const k of ['mg', 'au', 'rv']) o[k] = await L.tasks(c, k, `tasks-${k}`); });
    });

    // ============================================================================================= kinds
    if (on('kinds')) await L.part('kinds', async () => {
        const c = await L.context('k', {...PEOPLE, former: ['Fern', 'Former', ['reader'], {pastRoles: [{role: 'externalReviewer'}]}], off: ['Dora', 'Disabled', ['externalReviewer'], {disabled: true}], dual: ['Dina', 'Dual', ['sectionEditor', 'externalReviewer']], ...(isOMP ? {ir: ['Ingrid', 'Internal', ['internalReviewer']]} : {})});
        const s = await sub(c, 'KINDS', {participants: [...team(c), {username: c.u.dual, role: 'sectionEditor'}], reviewerSuggestions: [sug('Julia', 'Elsewhere', 'reviewer.julia@mail.test'), sug('Fern', 'Former', mail(c.u.former)), sug('Dora', 'Disabled', mail(c.u.off)), sug('Ava', 'Author', mail(c.u.au)), sug('Dina', 'Dual', mail(c.u.dual)), ...(isOMP ? [sug('Ingrid', 'Internal', mail(c.u.ir))] : []), sug('Solo', null, `solo.${c.J}@mail.test`), sug('Edna', 'Reeder', mail(c.u.dmg))]});
        const a = await L.actor2(c, 'mg');
        await sect('panel', async (o) => { Object.assign(o, L.slim3(await L.openAt(a, s, 'last', '1'))); await L.openAdd(a); o.locate = await L.locate(a); o.snapList = (await snap(a, '1-list')).name; });
        const go = async (name, label, act) => sect(name, async (o) => { await L.openAt(a, s, 'last', `${label}-0`); o.window = await L.rowWindow(a, name, `${label}-1`); await act(o, label); const r = await L.openAt(a, s, 'last', `${label}-9`); o.reloaded = {panel: L.names(r.panel), rows: await L.rowsNow(a)}; });
        const look = async (o, l) => { o.left = await L.leave4(a, 'cancel', 'accept', `${l}-2`); }; const add = async (o, l) => { o.sent = await L.submit3(a, `${l}-2`); };
        await go('Julia Elsewhere', 'julia', look); await go('Ava Author', 'author', look); await go('Fern Former', 'former', add); await go('Dina Dual', 'dual', add); if (isOMP) await go('Ingrid Internal', 'internal', add);
        await go('Solo', 'solo', async (o, l) => { await L.CHANGE.suggest(a); o.suggested = (await L.held(a)).username; await L.win(a).locator('input[name="username"]').fill(uname(c, 'solo')); await add(o, l); });
        await go('Dora Disabled', 'disabled', async (o, l) => { await L.win(a).locator('input[name="username"]').fill(uname(c, 'dora')); o.sent = await L.submit3(a, `${l}-2`, {expectFail: true}); o.held = await L.held(a); o.left = await L.leave4(a, 'close', 'accept', `${l}-3`); });
        await go('Edna Reeder', 'swap', async (o, l) => { await L.CHANGE.user(a); const b = L.win(a).locator('input[id^="userId_input"]').first(); await b.press('ControlOrMeta+a'); await b.press('Delete'); await b.pressSequentially('Enidse', {delay: 60}); const m = a.page.locator('.ui-autocomplete li').filter({visible: true}); await m.first().waitFor({timeout: 10000}); o.offered = (await m.allInnerTexts()).map((x) => flat(x, 90)); await m.first().click(); await sleep(400); o.picked = (await L.held(a)).user; o.sent = await L.submit3(a, `${l}-2`); });
        fact('records', L.matched(s));
    });

    // ============================================================================================= taken
    if (on('taken')) await L.part('taken', async () => {
        const c = await L.context('t', PEOPLE); const accounts = () => Number(L.db(`select count(*) from users where email like '%${c.J}%'`));
        const mg = await L.actor2(c, 'mg'); const log = kit.serverLog(app);
        /** The refused press, what the window still does, the two ways out of it. */
        const refused = async (o, a, s, label) => {
            const from = log.mark(); const n = accounts(); o.sent = await L.submit3(a, `${label}-sent`, {expectFail: true}); o.serverLog = log.since(from, {only: `/${c.J}/`}).map((x) => flat(x, 220)).slice(0, 4); o.accounts = [n, accounts()];
            if (o.sent.windowOpen) { if (!(o.sent.button || {}).disabled) o.again = await L.submit3(a, `${label}-again`, {expectFail: true}); await sleep(5000); o.later = await L.win(a).evaluate((w) => ({greyed: [...w.querySelectorAll('button')].filter((b) => b.innerText.trim() === 'Add Reviewer' && b.disabled).length, spinner: [...w.querySelectorAll('.pkp_spinner')].filter((x) => x.getClientRects().length && getComputedStyle(x).opacity !== '0').length})); o.left = await L.leave4(a, 'close', 'accept', `${label}-left`); if (await L.windows(a)) o.left2 = await L.leave4(a, 'cancel', 'accept', `${label}-left2`); }
            const r = await L.openAt(a, s, 'last', `${label}-reloaded`); o.reloaded = {panel: L.names(r.panel), rows: await L.rowsNow(a)};
        };
        await sect('on the round, never through the window', async (o) => { const s = await sub(c, 'SEEDED', {reviewRounds: [RR({reviewers: [{username: c.u.rv}]})], reviewerSuggestions: [sug('Rowan', 'Reviewer', mail(c.u.rv)), fresh(c, 'a')]}); o.before = L.slim3(await L.openAt(mg, s, 'last', 'a-1')); o.window = await L.rowWindow(mg, 'Rowan Reviewer', 'a-2'); await refused(o, mg, s, 'a'); });
        await sect('address in other capitals, added from "Locate a Reviewer"', async (o) => { const s = await sub(c, 'CAPS', {reviewerSuggestions: [sug('Rowan', 'Reviewer', mail(c.u.rv).toUpperCase())]}); await L.openAt(mg, s, 'last', 'b-1'); await L.openAdd(mg); await L.pick(mg, 'Rowan Reviewer'); o.first = await L.submit3(mg, 'b-2'); o.after = L.slim3(await L.openAt(mg, s, 'last', 'b-3')); if (o.after.panel) { o.window = await L.rowWindow(mg, 'Rowan Reviewer', 'b-4'); await refused(o, mg, s, 'b'); } });
        await sect('address in other capitals, added from its row', async (o) => { const s = await sub(c, 'CAPSROW', {reviewerSuggestions: [sug('Rowan', 'Reviewer', mail(c.u.rv).toUpperCase())]}); await L.openAt(mg, s, 'last', 'c-1'); await L.quickWindow(mg, 'Rowan Reviewer'); o.sent = await L.submit3(mg, 'c-2'); const r = await L.openAt(mg, s, 'last', 'c-3'); o.reloaded = {panel: L.names(r.panel), rows: await L.rowsNow(mg)}; });
        const se = await L.actor2(c, 'se');
        const three = (k) => [sug('Rowan', 'Reviewer', mail(c.u.rv)), sug('Edna', 'Reeder', mail(c.u[k === 'win' ? 'dmg' : 'dse'])), fresh(c, k)]; const username = async (a, n, k) => { if (n.startsWith('Xavier')) await L.win(a).locator('input[name="username"]').fill(uname(c, k)); };
        for (const [i, n] of ['Rowan Reviewer', 'Edna Reeder', 'Xavier Noaccount'].entries()) await sect(`two editors, both windows open: ${n}`, async (o) => {
            const s = await sub(c, `WIN${i}`, {reviewerSuggestions: [three('win')[i] ? {...three('win')[i], ...(i === 2 ? {email: `xavierwin${i}.${c.J}@mail.test`} : {})} : null]}); await L.openAt(mg, s, 'last', `w${i}-1`); await L.openAt(se, s, 'last', `w${i}-2`); await L.quickWindow(mg, n); await L.quickWindow(se, n); await username(mg, n, `wm${i}`); await username(se, n, `ws${i}`);
            o.first = await L.submit3(mg, `w${i}-3`); await refused(o, se, s, `w${i}`);
        });
        for (const [i, n] of ['Rowan Reviewer', 'Edna Reeder', 'Xavier Noaccount'].entries()) await sect(`two editors, the second's panel stale: ${n}`, async (o) => {
            const s = await sub(c, `STALE${i}`, {reviewerSuggestions: [three('stale')[i]]}); await L.openAt(mg, s, 'last', `s${i}-1`); o.stale = L.slim3(await L.openAt(se, s, 'last', `s${i}-2`)); await L.quickWindow(mg, n); await username(mg, n, `sm${i}`); o.first = await L.submit3(mg, `s${i}-3`);
            const from = log.mark(); const t0 = Date.now(); o.menu = await L.press(se, n); await sleep(6000); await idle(se.page); const z = await snap(se, `s${i}-4`); const x = se.since(t0);
            o.pressed = {dialogs: await se.page.locator('[role=dialog]:visible').evaluateAll((e) => e.map((d) => d.innerText.replace(/\s+/g, ' ').trim().slice(-160))), asked: x.dialogs, bad: x.net.filter((e) => e.s >= 400), notices: z.notices, snap: z.name}; o.serverLog = log.since(from, {only: `/${c.J}/`}).map((y) => flat(y, 220)).slice(0, 4);
            if (await L.quick(se)) o.behind = {dialogs: await se.page.locator('[role=dialog]:visible').evaluateAll((e) => e.map((d) => d.innerText.replace(/\s+/g, ' ').trim().slice(-160))), snap: (await snap(se, `s${i}-4b`)).name};
            const top = se.page.getByRole('dialog', {name: /Add Reviewer/i}).last(); if (await top.count()) { await top.getByRole('button', {name: 'Close', exact: true}).first().click({timeout: 6000}).catch((e) => { o.closeFailed = flat(e.message, 160); }); await sleep(1500); await idle(se.page); o.closed = L.slim3(await L.state(se, t0, `s${i}-5`)); }
            const r = await L.openAt(se, s, 'last', `s${i}-6`); o.reloaded = {panel: L.names(r.panel), rows: await L.rowsNow(se)};
        });
        await sect('one editor, two tabs', async (o) => {
            const s = await sub(c, 'TABS', {reviewerSuggestions: [sug('Rowan', 'Reviewer', mail(c.u.rv))]}); await L.openAt(mg, s, 'last', 'd-1'); await L.quickWindow(mg, 'Rowan Reviewer');
            const page = await mg.page.context().newPage(); page.setDefaultTimeout(T); const tab = {...mg, page, net: [], native: []}; page.on('dialog', async (d) => { tab.native.push({at: Date.now(), type: d.type(), message: flat(d.message(), 300), answered: 'accept'}); await d.accept().catch(() => {}); }); page.on('response', (r) => { const u = r.url().replace(/^https?:\/\/[^/]+/, ''); if (/\/api\/|\$\$\$call\$\$\$/.test(u) || r.status() >= 400) tab.net.push({at: Date.now(), m: r.request().method(), s: r.status(), u: decodeURIComponent(u).slice(0, 260)}); });
            tab.since = (t0) => ({net: tab.net.filter((x) => x.at >= t0).map(({at, ...x}) => x), dialogs: tab.native.filter((x) => x.at >= t0).map(({at, ...x}) => x)});
            await L.openAt(tab, s, 'last', 'd-2'); await L.quickWindow(tab, 'Rowan Reviewer'); o.first = await L.submit3(mg, 'd-3'); await refused(o, tab, s, 'd');
        });
    });

    // ============================================================================================= ways
    if (on('ways')) await L.part('ways', async () => {
        const c = await L.context('w', PEOPLE); const s = await sub(c, 'WAYS', {files: [{file: 'article.pdf'}], reviewerSuggestions: [sug('Rowan', 'Reviewer', mail(c.u.rv)), sug('Edna', 'Reeder', mail(c.u.dmg)), fresh(c, 'w')]});
        const a = await L.actor2(c, 'mg'); const SEL = 'Rowan Reviewer', ENR = 'Edna Reeder', NEW = 'Xavier Noaccount';
        const rowsOf = [];
        for (const n of [SEL, NEW, ENR]) for (const how of ['close', 'cancel', 'escape', 'beside']) rowsOf.push([n, {how}]);
        for (const n of [SEL, NEW]) for (const [how, out] of [['close', false], ['close', true], ['cancel', false], ['escape', true], ['beside', false], ['beside', true]]) rowsOf.push([n, {change: 'message', how, out}]);
        rowsOf.push([ENR, {change: 'message', how: 'close', out: false}]);
        for (const [n, change] of [[SEL, 'due'], [SEL, 'type'], [SEL, 'skip'], [NEW, 'username'], [NEW, 'family'], [ENR, 'due'], [ENR, 'user']]) for (const [how, out, answer] of [['close', false, 'accept'], ['close', true, 'accept'], ['close', true, 'dismiss'], ['cancel', false], ['cancel', true]]) rowsOf.push([n, {change, how, out, answer}]);
        for (const [n, change] of [[SEL, 'due'], [NEW, 'username']]) for (const how of ['escape', 'beside']) for (const out of [false, true]) rowsOf.push([n, {change, how, out}]);
        rowsOf.push([NEW, {change: 'suggest', how: 'close'}], [NEW, {change: 'suggest', how: 'cancel'}], [SEL, {change: 'message', how: 'away', out: true}], [SEL, {change: 'due', how: 'away', out: true}], [NEW, {change: 'username', how: 'away', out: true}], [NEW, {change: 'username', how: 'away', out: false}]);
        let i = 0;
        for (const [n, w] of rowsOf) await sect(`${n.split(' ')[0]}: ${w.change || 'none'}, ${w.out ? 'caret out' : 'caret in'}, ${w.how}${w.answer ? `, ${w.answer}` : ''}`, async (o) => { Object.assign(o, await L.way(a, s, n, w, `${String(++i).padStart(2, '0')}`)); });
        await sect('at the end', async (o) => { const r = await L.openAt(a, s, 'last', 'end'); o.panel = L.names(r.panel); o.rows = await L.rowsNow(a); });
    });

    // ============================================================================================= inner
    if (on('inner')) await L.part('inner', async () => {
        const c = await L.context('n', PEOPLE); const s = await sub(c, 'INNER', {files: [{file: 'article.pdf'}], reviewerSuggestions: [sug('Edna', 'Reeder', mail(c.u.dmg)), fresh(c, 'n')]}); const a = await L.actor2(c, 'mg'); let i = 0;
        const rowsOf = []; for (const [n, change] of [['Xavier Noaccount', 'username'], ['Edna Reeder', 'due']]) { for (const how of ['close', 'cancel']) rowsOf.push([n, 'none', how], [n, 'message', how]); for (const [how, answer] of [['close', 'accept'], ['close', 'dismiss'], ['cancel', 'accept']]) rowsOf.push([n, change, how, answer]); }
        for (const [n, change, how, answer] of rowsOf) await sect(`${n.split(' ')[0]}: ${change}, ${how}${answer ? `, ${answer}` : ''}`, async (o) => {
            const l = String(++i).padStart(2, '0'); await L.openAt(a, s, 'last', `${l}-0`); await L.openAdd(a); await L.select(a, n, `${l}-1`); await L.CHANGE[change](a); if (change !== 'message' && change !== 'none') await L.blur(a);
            o.held = await L.held(a); o.left = await L.leave4(a, how, answer || 'accept', `${l}-2`); if (answer === 'dismiss') o.stays = await L.held(a); else if (o.left.windows[1]) { o.outer = await L.windowRead(a, `${l}-3`); await L.select(a, n, `${l}-4`); o.reopened = await L.held(a); }
        });
        await sect('at the end', async (o) => { const r = await L.openAt(a, s, 'last', 'end'); o.panel = L.names(r.panel); o.rows = await L.rowsNow(a); });
    });

    // ============================================================================================= search
    if (on('search')) await L.part('search', async () => {
        const c = await L.context('b', PEOPLE); const s = await sub(c, 'SEARCH', {reviewerSuggestions: [sug('Rowan', 'Reviewer', mail(c.u.rv)), sug('Edna', 'Reeder', mail(c.u.dmg)), fresh(c, 'b')]}); const a = await L.actor2(c, 'mg');
        const back = async (label) => { const t0 = Date.now(); await L.win(a).getByText('Back to Search', {exact: true}).first().click(); await L.lp(a).locator('input.pkpSearch__input').waitFor({timeout: T}); await L.letterReady(a); await idle(a.page); await sleep(700); const w = await L.windowRead(a, label); return {...w, asked: a.since(t0).dialogs, windows: await L.windows(a), locate: await L.locate(a)}; };
        await sect('Selected Reviewer', async (o) => { await L.openAt(a, s, 'last', 'a-1'); o.window = await L.rowWindow(a, 'Rowan Reviewer', 'a-2'); o.left = await L.leave4(a, 'cancel', 'accept', 'a-3'); });
        for (const [n, l] of [['Xavier Noaccount', 'b'], ['Edna Reeder', 'c']]) await sect(n, async (o) => {
            await L.openAt(a, s, 'last', `${l}-1`); o.window = await L.rowWindow(a, n, `${l}-2`); if (l === 'b') { await L.CHANGE.username(a); await L.blur(a); } else await L.type3(a, 'add', 'reviewDueDate', L.day(44));
            o.back = await back(`${l}-3`); o.left = await L.leave4(a, 'close', 'accept', `${l}-4`);
        });
        await sect('own window beside it', async (o) => { await L.openAt(a, s, 'last', 'd-1'); o.window = await L.openAdd2(a, 'd-2'); await L.leave4(a, 'close', 'accept', 'd-3'); });
        await sect('Create New Reviewer pressed from the search', async (o) => { await L.openAt(a, s, 'last', 'e-1'); await L.quickWindow(a, 'Xavier Noaccount'); await back('e-2'); await L.win(a).locator('a:visible').filter({hasText: /Create New Reviewer/}).first().click(); await a.page.locator('form#createReviewerForm').last().waitFor({timeout: T}); await L.letterReady(a); await idle(a.page); await sleep(900); o.form = await L.formRead(a, 'e-3'); o.left = await L.leave4(a, 'cancel', 'accept', 'e-4'); });
        await sect('another reviewer added from the search', async (o) => { await L.openAt(a, s, 'last', 'f-1'); await L.quickWindow(a, 'Xavier Noaccount'); await back('f-2'); await L.pick(a, 'Noah Second'); o.form = await L.formRead(a, 'f-3'); o.sent = await L.submit3(a, 'f-4'); const r = await L.openAt(a, s, 'last', 'f-5'); o.reloaded = {panel: L.names(r.panel), rows: await L.rowsNow(a)}; });
        await sect('the suggestion chosen again from the search', async (o) => { await L.openAt(a, s, 'last', 'g-1'); await L.quickWindow(a, 'Edna Reeder'); await back('g-2'); o.select = await L.select(a, 'Xavier Noaccount', 'g-3'); await L.win(a).locator('input[name="username"]').fill(uname(c, 'gx')); o.sent = await L.submit3(a, 'g-4', {expectFail: true}); if (await L.windows(a)) o.left = await L.leave4(a, 'close', 'accept', 'g-5'); const r = await L.openAt(a, s, 'last', 'g-6'); o.reloaded = {panel: L.names(r.panel), rows: await L.rowsNow(a)}; });
    });

    // ============================================================================================= side
    if (on('side')) await L.part('side', async () => {
        const c = await L.context('s', PEOPLE); const to = Object.fromEntries(Object.entries(c.u).filter(([k]) => k !== 'admin').map(([k, u]) => [k, mail(u)])); const zed = `zed.${c.J}@mail.test`; to.zed = zed; to.zed2 = `second.${c.J}@mail.test`; to.contact = `${c.J}c@mail.test`;
        const s = await sub(c, 'DRAFT', {decisions: [], submitted: false, files: [{file: 'article.pdf'}]}); const mg = await L.actor2(c, 'mg'); const au = await L.actor2(c, 'au');
        await sect('add, edit, delete', async (o) => {
            await L.landedStep(au, c, s.id); o.logBefore = await L.log3(mg, s, '1-log'); o.tasksBefore = {mg: await L.tasks(c, 'mg', '1-tasks-mg'), au: await L.tasks(c, 'au', '1-tasks-au')}; const since = new Date(Date.now() - 1000); const t0 = Date.now(); o.counts = {before: L.counts(c, s)};
            o.add = await L.add(au, {givenName: 'Zed', familyName: 'Sideeffect', email: zed, affiliation: 'Side College', reason: 'Typed on the step.'}); o.counts.added = L.counts(c, s);
            const w = await L.step(au).openEdit(L.step(au).entry(zed)); await w.affiliation().fill('Side College (edited)'); await w.email().fill(to.zed2); o.edit = await L.answered(au, async () => { await w.saveButton().click(); await w.expectClosed(); }); o.counts.edited = L.counts(c, s); o.listed = await L.entries(au);
            const d = await L.step(au).openDelete(L.step(au).entry(to.zed2)); o.delete = await L.answered(au, () => d.getByRole('button', {name: 'Delete Reviewer Suggestion', exact: true}).click()); o.counts.deleted = L.counts(c, s); const z = await snap(au, '2-deleted'); o.notices = z.notices; o.asked = au.since(t0).dialogs;
            o.mails = await L.mailTo(to, since, {wait: 6000}); o.logAfter = await L.log3(mg, s, '3-log'); o.tasksAfter = {mg: await L.tasks(c, 'mg', '3-tasks-mg'), au: await L.tasks(c, 'au', '3-tasks-au')};
        });
        await sect('Submit', async (o) => {
            await L.add(au, {givenName: 'Wren', familyName: 'Kept', email: `wren.${c.J}@mail.test`, affiliation: 'Kept College', reason: 'Kept for the log.'}); to.wren = `wren.${c.J}@mail.test`; const since = new Date(Date.now() - 1000); o.met = await L.walkTo(au, 'Review'); await sleep(1500); await idle(au.page);
            await au.page.locator('.submissionWizard__footer').getByRole('button', {name: 'Submit', exact: true}).click(); await sleep(700); const q = au.page.locator('[role=dialog]:visible').last(); await q.getByRole('button', {name: 'Submit', exact: true}).click(); await au.page.getByText('Submission complete').first().waitFor({timeout: T}).catch(() => {}); await idle(au.page); o.done = flat((await snap(au, '4-submitted')).s.text.main, 300);
            o.mails = await L.mailTo(to, since, {wait: 6000}); o.named = {}; for (const [k, t] of Object.entries(to)) { const m = await L.mails(t, since, {wait: 0, atLeast: 0}); if (m.some((x) => /Wren|Kept/.test(x.text))) o.named[k] = true; } o.log = await L.log3(mg, s, '5-log'); o.tasks = await L.tasks(c, 'mg', '5-tasks-mg'); o.panel = L.slim3(await L.openAt(mg, s, 'sub', '6-stage'));
        });
    });

    // ============================================================================================= press
    if (on('press') && isOMP) await L.part('press', async () => {
        const c = await L.context('i', {...PEOPLE, ir: ['Ingrid', 'Internal', ['internalReviewer']], i2: ['Ivor', 'Inside', ['internalReviewer']]});
        for (const who of ['mg', 'se']) {
            const s = await sub(c, `INT${who}`, {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: []}], reviewerSuggestions: [sug('Rowan', 'Reviewer', mail(c.u.rv)), sug('Ingrid', 'Internal', mail(c.u.ir)), sug('Edna', 'Reeder', mail(c.u[`d${who}`])), fresh(c, `i${who}`), fresh(c, `j${who}`, 'Yara', 'Pending')]}); const a = await L.actor2(c, who); const round1 = s.rounds[0];
            await sect(`${who} Internal Review`, async (o) => { o.landed = L.slim3(await L.openAt(a, s, null, `${who}-1`)); o.internal = L.slim3(await L.openAt(a, s, 0, `${who}-2`)); o.submissionStage = L.slim3(await L.openAt(a, s, 'sub', `${who}-3`)); o.external = L.slim3(await L.openAt(a, s, 'workflow_3', `${who}-4`)); });
            await sect(`${who} its window`, async (o) => { await L.openAt(a, s, 0, `${who}-5`); o.window = await L.openAdd2(a, `${who}-6`); o.locate = await L.locate(a); o.left = await L.leave4(a, 'close', 'accept', `${who}-7`); });
            for (const [n, l] of [['Ingrid Internal', 'in'], ['Rowan Reviewer', 'ex']]) await sect(`${who} ${n} added there`, async (o) => { await L.openAt(a, s, 0, `${who}-${l}-1`); await L.openAdd2(a); o.select = await L.select(a, n, `${who}-${l}-2`); o.sent = await L.submit3(a, `${who}-${l}-3`); });
            await sect(`${who} Xavier added there`, async (o) => { await L.openAt(a, s, 0, `${who}-x-1`); await L.openAdd2(a); o.select = await L.select(a, 'Xavier Noaccount', `${who}-x-2`); o.form = await L.formRead(a); await L.win(a).locator('input[name="username"]').fill(uname(c, `ix${who}`)); o.sent = await L.submit3(a, `${who}-x-3`, {expectFail: true}); o.left = await L.leave4(a, 'close', 'accept', `${who}-x-4`); const r = await L.openAt(a, s, 0, `${who}-x-5`); o.internal = {panel: L.names(r.panel), rows: await L.rowsNow(a)}; o.submissionStage = L.slim3(await L.openAt(a, s, 'sub', `${who}-x-6`)); o.records = L.matched(s); });
            await sect(`${who} External Review after it`, async (o) => {
                await L.openAt(a, s, 0, `${who}-d-1`); o.steps = await U26.decide(app, a, 'Send to External Review', `press-${who}-decision`); await sleep(1500);
                const [stage, id] = L.db(`select stage_id, review_round_id from review_rounds where submission_id=${s.id} and stage_id=3`).split('|'); s.rounds.push({stageId: Number(stage), id: Number(id)});
                const r = await L.openAt(a, s, 'last', `${who}-d-2`); o.external = {...L.slim3(r), rows: await L.rowsNow(a)}; o.window = await L.openAdd2(a, `${who}-d-3`); await L.leave4(a, 'close', 'accept', `${who}-d-4`); s.rounds[0] = round1; o.internal = L.slim3(await L.openAt(a, s, 0, `${who}-d-5`)); o.submissionStage = L.slim3(await L.openAt(a, s, 'sub', `${who}-d-6`));
            });
            await sect(`${who} added in External Review`, async (o) => { await L.openAt(a, s, 'last', `${who}-e-1`); o.window = await L.rowWindow(a, 'Edna Reeder', `${who}-e-2`); o.sent = await L.submit3(a, `${who}-e-3`); });
            await L.closeAll();
        }
    });
    kit.note(`k3.js ran ${PARTS.join()} on ${app.name} (${L.RUN})`);
});
