// U51 claim check K4 on stable-3_5_0: the subscription emails, the scheduled tasks, the mail server down
// (lines/stable-3_5_0/docs/specs/U51-subscriptions.md: Actors "Receive the subscription emails"; Side effects but for "In the
// server's log"; Settings bullets 9, 10, 11 and 14; register A8, A27, A29, A36, retired A31; notes g, n, s, t, u, td28, td29).
//
// Run (PART=a,b in one process; every part seeds its own scratch journals; twice, PROBE_RUN=s1 and s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U51-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=notify,down \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U51-stable-3_5_0/K4/k4.js
//   PART=absence runs on ojs, omp and ops, every other part on ojs alone.
// Every OJS part but `absence` seeds on the fleet, copies it (the kit's ownServer()) and drives the copy: the tasks run for the
// whole site, so in the copy the queue is emptied and the other journals are switched off. The script takes the app's shared lock
// itself for the seeding and the copy alone, so it is not run under a bin/app-lock.sh of the caller. STEPS=a,b narrows a part to
// the steps named (its seed always runs). Beside it: days.php (the two tasks on another day; this script runs it); it loads
// ../K3/lib.js (the "Payments" page's lists and windows). Output: facts-<part>-<run>-<app>.json and one <part>-<name>… snapshot
// per screen in .reports/<PROBE_FEATURE>/<PROBE_AGENT>/. No assertions: the reader judges.
//
//   notify     the email box of the subscription window: "Create", "Edit", individual and institutional, ticked and not, by every role
//              that may; then everything said to be silent (types, policies, renew, delete, the mode, a purchase, "Renew")
//   down       the same window with the SMTP port closed (A36), and with a mail server that takes the connection and never answers
//   reminders  the reminder task: the schedule, by the command line (A27), then by the site's own page-driven runner, from the site's
//              home page and from a journal's, one reminder list at a time, with end dates on the day, beside it, and not "Active"
//   openaccess the open-access email: every role, each choice on Profile › "Notifications", a disabled account, an ended role, five
//              kinds of issue, three journals that must send nothing; the links in it
//   days       A8, A29: a year of runs by days.php, and the real emails of 1 to 3 March, 1 May and 29 February
//   uzbek      A31: the subscription screens in Uzbek (Latin)
//   absence    the scheduler's list, "Manage Emails" and Profile › "Notifications" on the three apps
const {spawn} = require('child_process');
const fs = require('fs');
const net = require('net');
const path = require('path');
const kit = require('../../../probe');
const {forEachApp, idle, ownServer, cli, tag, outFile} = kit;
const make = require('../K3/lib.js');

let holder = null, appName = null;
const take = () => new Promise((resolve, reject) => {
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: path.resolve(__dirname, '../../../../../../..'), stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const parts = {};
const PAY = {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Send a cheque to the K4 desk.'};
const TYPE = {name: 'K4 Online', cost: 40, currency: 'USD', duration: 12};
const CAMPUS = {name: 'K4 Campus', cost: 300, currency: 'USD', duration: 12, institutional: true};
const EXPIRY = 'SubscriptionExpiryReminder', OPENACC = 'OpenAccessNotification';
const OABOX = 'enableOpenAccessNotification', OATEXT = 'An issue has been made open access.';
const NOISE = /PHP |Fatal|Uncaught|exception|SQLSTATE|failed|could not|timed out/i;

/** K3's helpers bound to `app`, with this chunk's seeds and mail. */
function helpers(app, part) {
    const L = make(app, part, kit.screen);
    const {flat, sleep} = L;
    L.fact = (k, v) => { kit.record(`facts-${part}`, {[k]: v}, {merge: true}); console.log(`[k4 ${part} ${k}]`, JSON.stringify(v).slice(0, 900)); };
    L.q = (query) => kit.sql(app, query);
    L.journal = async (key, spec = {}, people = [['mg', 'manager']]) => {
        const p = tag('u51vk4') + key; const s = typeof spec === 'function' ? spec(p) : spec; const {context, ...rest} = s;
        const r = await app.api.createContext({tag: p, publishingMode: 'subscription', ...rest,
            context: {name: `U51 K4 ${key} ${p.slice(-6)}`, acronym: 'KFOUR', contactName: 'K4 Principal', contactEmail: `${p}pc@mail.test`, ...(context || {})},
            users: people.map(([k, role, more]) => ({username: `${p}${k}`, roles: [].concat(role), givenName: k.toUpperCase(), familyName: `Kfour${k}`, ...(more || {})}))});
        const c = {key, p, path: r.path || p, id: r.contextId, name: `U51 K4 ${key} ${p.slice(-6)}`, users: Object.fromEntries((r.users || []).map((u) => [u.username.slice(p.length), u.id])), issues: r.issues || []};
        c.u = (k) => (k === 'admin' ? 'admin' : `${p}${k}`); c.at = (k) => (k === 'admin' ? 'admin@mail.test' : `${p}${k}@mail.test`);
        return c;
    };
    /** Every message to an address, oldest first; `about` keeps those naming a text (admin's mailbox is everybody's). */
    L.mails = async (to, {about, subject} = {}) => {
        const list = ((await app.mail._search({to, contains: about, subject})).messages || []).reverse(); const out = [];
        for (const m of list) { const f = await app.mail.fullMessage(m.ID); out.push({subject: f.Subject, from: `${f.From.Name} <${f.From.Address}>`, to: (f.To || []).map((x) => x.Address), cc: (f.Cc || []).map((x) => x.Address), text: flat(f.Text, 900), links: ((f.HTML || '').match(/<a [^>]*href=["'][^"']+["'][^>]*>.*?<\/a>/gs) || []).map((x) => flat(x.replace(/<a [^>]*href=["']([^"']+)["'][^>]*>(.*?)<\/a>/s, '$2 -> $1').replace(/<[^>]+>/g, ''), 300))}); }
        return out;
    };
    L.subjects = async (c, keys, about) => { const o = {}; for (const k of keys) o[k] = (await L.mails(c.at(k), about ? {about} : {})).map((m) => m.subject); return o; };
    /** Run the copy's queue until nothing is left (the kit's drainJobs() counts the fleet's). */
    L.drain = () => { const r = cli(app, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']); return {jobs: (r.stdout.match(/Processed|DONE/g) || []).length, left: L.q('select count(*) from jobs'), failed: L.q('select count(*) from failed_jobs'), noise: flat(r.stderr, 400) || undefined}; };
    L.task = (name) => { const t0 = Date.now(); const r = cli(app, 'lib/pkp/tools/scheduler.php', ['test', `--name=APP\\tasks\\${name}`]); return {code: r.code, ms: Date.now() - t0, out: flat(r.stdout, 500), err: flat(r.stderr, 900)}; };
    L.days = (...args) => { const r = cli(app, path.join(__dirname, 'days.php'), args.map(String), {timeoutMs: 1_500_000}); try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch (e) { return {code: r.code, out: flat(r.stdout, 600), err: flat(r.stderr, 900)}; } };
    /** Payments › "Subscription Policies": set boxes and lists on screen, "Save", read again after a reload. */
    L.policies = async (S, c, {text = {}, lists = {}, ticks = {}} = {}, name) => {
        const {page} = S; const read = async (p) => p.evaluate((r) => Object.fromEntries([...r.querySelectorAll('input[type=text], input[type=email], input[type=checkbox], select')].filter((e) => e.name && /ubscription|enable/.test(e.name)).map((e) => [e.name, e.tagName === 'SELECT' ? e.options[e.selectedIndex].text.trim() : e.type === 'checkbox' ? (e.disabled ? 'greyed ' : '') + e.checked : e.value])));
        let p = await S.payments(c, L.POL); const o = {before: await read(p)};
        for (const [k, v] of Object.entries(text)) await p.locator(`[name="${k}"]`).first().fill(v);
        for (const [k, v] of Object.entries(lists)) await p.locator(`select[name="${k}"]`).selectOption({label: v});
        for (const [k, v] of Object.entries(ticks)) await p.locator(`input[type=checkbox][name="${k}"]`).setChecked(v);
        await p.getByRole('button', {name: 'Save', exact: true}).click(); o.said = await S.said(2500); await idle(page).catch(() => {});
        p = await S.payments(c, L.POL); o.after = await read(p); if (name) await S.snap(name, {policies: o}); return o;
    };
    /** The issue's window, its "Access" tab: read, or set and saved. */
    L.access = async (S, c, issue, {status, date} = {}, name) => {
        const {page} = S; await page.goto(S.url(c, '/manageIssues')); await idle(page); await page.getByRole('tab', {name: 'Back Issues', exact: true}).click(); await idle(page);
        await page.getByRole('tabpanel', {name: 'Back Issues'}).getByRole('link', {name: issue, exact: true}).first().click(); await S.W().getByRole('tab', {name: 'Access', exact: true}).waitFor({timeout: L.T}); await idle(page); await sleep(400);
        await S.W().getByRole('tab', {name: 'Access', exact: true}).click(); await idle(page); const f = S.W().getByRole('tabpanel', {name: 'Access'}).locator('form').first(); await f.locator('select').first().waitFor({timeout: L.T}); await sleep(300);
        const read = () => f.evaluate((x) => ({status: (() => { const s = x.querySelector('select'); return s.options[s.selectedIndex].text; })(), box: (x.querySelector('input[name="openAccessDate-removed"]') || {}).value, sends: (x.querySelector('input[name="openAccessDate"]') || {}).value})); const o = {before: await read()};
        if (status) await f.locator('select').first().selectOption({label: status});
        if (date) { await f.locator('input[name="openAccessDate-removed"]').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(date, {delay: 15}); await page.keyboard.press('Escape'); await sleep(300); }
        o.set = await read(); if (name) await S.snap(name, {access: o});
        await f.getByRole('button', {name: 'Save', exact: true}).click(); o.said = await S.said(2000); await idle(page).catch(() => {}); if (await S.W().count()) await S.closeWin(); return o;
    };
    /** Profile › "Notifications", the open-access row: read, or change one box and save. */
    L.wish = async (S, c, who, mode, name) => {
        const {page} = S; await S.as(c.u(who), c); const row = async () => { await page.goto(S.url(c, '/user/profile/notificationSettings')); await idle(page); await page.locator('form#notificationSettingsForm').waitFor({timeout: L.T}); return ['notificationOpenAccess', 'emailNotificationOpenAccess'].map((id) => page.locator(`input[id="${id}"]`)); };
        const read = async ([a, b]) => ({row: flat(await a.locator('xpath=ancestor::li[2]|ancestor::ul[1]').first().innerText().catch(() => null), 300), enabled: await a.isChecked(), noEmail: await b.isChecked()});
        let r = await row(); const o = {before: await read(r)}; if (mode === 'off') await r[0].uncheck(); if (mode === 'noEmail') await r[1].check();
        if (mode) { await page.locator('form#notificationSettingsForm').getByRole('button', {name: 'Save', exact: true}).click(); o.said = await S.said(1500); r = await row(); o.after = await read(r); }
        if (name) await S.snap(name, {wish: o}); return o;
    };
    return L;
}

/** Seed on the fleet, copy it, give the lock back, silence the rest of the site in the copy; then `drive(M, S, own, J)`. */
async function onCopy(app, part, {config = [], seed}, drive) {
    await take(); let J, own;
    try { J = await seed(helpers(app, part)); own = await ownServer(app, {config}); } finally { await give(); }
    try {
        const M = helpers(own.app, part); const ids = Object.values(J).filter((c) => c && c.id).map((c) => c.id).join(',');
        M.q('delete from jobs'); M.q(`update journals set enabled = 0 where journal_id not in (${ids})`);
        M.logMark = () => fs.statSync(own.logFile).size;
        M.logSince = (from) => fs.readFileSync(own.logFile, 'utf8').slice(from).split('\n').filter((l) => NOISE.test(l) && !/Accepted|Closing/.test(l)).map((l) => M.flat(l.replace(/^\[[^\]]*\]\s*/, ''), 400)).slice(0, 12);
        const S = await M.session(null, Object.values(J)[0]);
        try { await drive(M, S, own, J); } finally { await S.close(); }
    } finally { await own.close(); }
}
const near = (n) => { const d = new Date(); d.setDate(d.getDate() + n); const z = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
const plus = (day, n) => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// ================================================================================================== notify
parts.notify = (app) => onCopy(app, 'notify', {seed: async (L) => ({n: await L.journal('nt', {payments: PAY, subscriptionTypes: [TYPE, {...TYPE, name: 'K4 Spare', cost: 5}, CAMPUS], institutions: [{name: 'K4 Library', ipRanges: ['10.9.9.9']}, {name: 'K4 College', ipRanges: ['10.9.9.10']}]},
    [['mg', 'manager'], ['ed', 'editor'], ['pe', 'productionEditor'], ['sm', 'subscriptionManager'], ...Array.from({length: 12}, (_, i) => [`r${i + 1}`, 'reader'])])})}, async (M, S, own, {n: c}) => {
    const {IND, INST, TYPES, step, sleep, flat} = M; const {page} = S; const span = {start: near(-10), end: near(200)};
    const everyone = [...['mg', 'ed', 'pe', 'sm', 'desk', 'pc'], ...Array.from({length: 12}, (_, i) => `r${i + 1}`)];
    const counts = async () => Object.fromEntries(Object.entries(await M.subjects(c, everyone)).filter(([, v]) => v.length));
    await step('policies', async () => { await S.as(c.u('mg'), c); return M.policies(S, c, {text: {subscriptionName: 'K4 Subs Desk', subscriptionEmail: c.at('desk'), subscriptionMailingAddress: '1 K4 Street'}, ticks: {enableSubscriptionOnlinePaymentNotificationPurchaseIndividual: true, enableSubscriptionOnlinePaymentNotificationPurchaseInstitutional: true, enableSubscriptionOnlinePaymentNotificationRenewIndividual: true, enableSubscriptionOnlinePaymentNotificationRenewInstitutional: true}}, 'policies-saved'); }, S);
    await step('create-ticked', async () => { const r = await S.attempt(c, IND, {user: 'r1', type: 'K4 Online', status: 'Active', ...span, notify: true}, 'create-ticked'); await sleep(1200); return {said: r.said, open: r.open, mail: await M.mails(c.at('r1')), all: await counts()}; }, S);
    await step('create-unticked', async () => { await S.attempt(c, IND, {user: 'r2', type: 'K4 Online', status: 'Active', ...span}, 'create-unticked'); await sleep(1200); return counts(); }, S);
    await step('edits', async () => {
        const o = {}; for (const [k, spec] of [['unticked', {ref: 'REF1'}], ['ticked', {ref: 'REF2', notify: true}], ['ticked again, nothing else changed', {notify: true}], ['ticked, a status that opens nothing', {status: 'Needs Information', notify: true}]]) {
            await S.edit(c, IND, 'R1 Kfour'); const arrives = await S.W().locator('[name="notifyEmail"]').isChecked(); await S.fill(c, spec); const r = await S.save(`edit-${k.replace(/[^a-z]+/g, '-')}`); await sleep(1200); o[k] = {arrives, said: r.said, open: r.open, r1: (await M.subjects(c, ['r1'])).r1.length}; }
        return o;
    }, S);
    await step('institutional', async () => {
        const o = {}; for (const [k, u, notify, inst] of [['ticked', 'r3', true, 'K4 Library'], ['unticked', 'r4', false, 'K4 College']]) { const r = await S.attempt(c, INST, {user: u, type: 'K4 Campus', status: 'Active', institution: inst, ...span, notify}, `institutional-${k}`); await sleep(1200); o[k] = {said: r.said, open: r.open, mail: await M.mails(c.at(u))}; }
        await S.edit(c, INST, 'K4 Library'); await S.fill(c, {ref: 'INSTREF', notify: true}); const r = await S.save('institutional-edit-ticked'); await sleep(1200); o.edit = {said: r.said, open: r.open, r3: (await M.subjects(c, ['r3'])).r3.length}; return o;
    }, S);
    await step('roles', async () => { const o = {}; for (const [k, u] of [['ed', 'r5'], ['pe', 'r6'], ['sm', 'r7'], ['admin', 'r8']]) { await S.as(c.u(k), c); const r = await S.attempt(c, IND, {user: u, type: 'K4 Online', ...span, notify: true}, `by-${k}`); await sleep(1200); o[k] = {said: r.said, open: r.open, mail: (await M.mails(c.at(u))).map((m) => [m.subject, m.from, m.to, m.cc])}; } return o; }, S);
    // what sends nothing: each press on screen, the queue run after, every address of the journal counted
    await step('silent', async () => {
        await S.as(c.u('mg'), c); M.drain(); const before = await counts(); const o = {}; const ask = async () => { const w = S.W(); await w.getByRole('button', {name: 'OK', exact: true}).or(w.getByRole('link', {name: 'OK', exact: true})).first().click(); await sleep(900); await idle(page).catch(() => {}); };
        await S.payments(c, IND); await S.pressAction(S.panel(IND), 'R2 Kfour', 'Renew'); o.renewAsked = await S.winText(300); await ask(); await S.snap('silent-renewed');
        await S.payments(c, IND); await S.pressAction(S.panel(IND), 'R5 Kfour', 'Delete'); o.deleteAsked = await S.winText(300); await ask(); await S.snap('silent-deleted'); o.list = await S.list(c, IND);
        await S.create(c, TYPES); const w = S.W(); await w.locator('[name="name[en]"]').fill('K4 Made'); await w.locator('[name="currency"]').selectOption('USD'); await w.locator('[name="cost"]').fill('5'); o.type = (await S.save('silent-type-made')).said;
        await S.edit(c, TYPES, 'K4 Made'); await S.W().locator('[name="cost"]').fill('6'); o.typeEdit = (await S.save('silent-type-edited')).said; await S.payments(c, TYPES); await S.pressAction(S.panel(TYPES), 'K4 Made', 'Delete'); await ask(); o.types = await S.list(c, TYPES);
        o.policies = (await M.policies(S, c, {text: {subscriptionPhone: '555 0100'}}, 'silent-policies')).said;
        const mode = async (re, n) => { await page.goto(S.url(c, '/management/settings/distribution#access')); await idle(page); const p = page.locator('#access'); await p.getByRole('radio', {name: re}).check(); await p.getByRole('button', {name: 'Save', exact: true}).click(); const s = await S.said(1500); await S.snap(n); return s; };
        o.modeOpen = await mode(/will provide open access/, 'silent-mode-open'); o.modeBack = await mode(/will require subscriptions/, 'silent-mode-subscriptions');
        o.queue = M.drain(); await sleep(1000); const after = await counts(); o.same = JSON.stringify(after) === JSON.stringify(before); o.before = before; o.after = after; return o;
    }, S);
    // Rule 30's method: a purchase and a renewal with all four boxes ticked
    await step('manual', async () => {
        const o = {}; const main = page.locator('.pkp_structure_main'); const press = async (l, n) => { const nav = page.waitForNavigation({timeout: 15_000}).catch(() => null); await l.first().click(); await nav; await idle(page).catch(() => {}); await S.snap(n); return flat(await main.innerText().catch(() => null), 300); };
        o.boxes = (await (async () => { await S.as(c.u('mg'), c); return M.policies(S, c, {}, 'manual-boxes'); })()).after;
        await S.as(c.u('r9'), c); await S.go(S.url(c, '/user/purchaseSubscription/individual')); o.pay = await press(page.locator('form#subscriptionForm button.submit'), 'manual-bought'); o.sent = await press(page.getByRole('link', {name: 'Send notification of payment'}), 'manual-notified');
        await S.as(c.u('r2'), c); await S.go(S.url(c, '/user/subscriptions')); o.renew = await press(main.locator('a.cmp_button').filter({hasText: /^\s*Renew\s*$/}), 'manual-renew'); o.renewSent = await press(page.getByRole('link', {name: 'Send notification of payment'}), 'manual-renew-notified');
        o.queue = M.drain(); await sleep(1000); o.desk = await M.mails(c.at('desk')); o.principal = (await M.mails(c.at('pc'))).map((m) => [m.subject, m.from, m.text.slice(0, 300)]); o.r9 = await M.mails(c.at('r9')); o.stored = M.q(`select user_id, status, date_end from subscriptions where journal_id=${c.id} and user_id in (${c.users.r9}, ${c.users.r2})`); return o;
    }, S);
});

// ================================================================================================== down
parts.down = async (app) => {
    const seed = (k) => async (L) => ({d: await L.journal(k, (p) => ({payments: PAY, subscriptionName: 'K4 Down Desk', subscriptionEmail: `${p}desk@mail.test`, subscriptionMailingAddress: '1 K4 Street', subscriptionTypes: [TYPE, CAMPUS], institutions: [{name: 'K4 Library', ipRanges: ['10.9.9.9']}]}),
        [['mg', 'manager'], ['sm', 'subscriptionManager'], ...['r1', 'r2', 'r3', 'r4'].map((k2) => [k2, 'reader'])])});
    const span = {start: near(-10), end: near(200)};
    const drive = (label) => async (M, S, own, {d: c}) => {
        const {IND, INST, step, sleep} = M; const {page} = S;
        const run = async (tab, open, spec, name, who, meanwhile) => {
            const from = M.logMark(); await open(); await S.fill(c, spec); const w = S.W(); const t0 = Date.now(); const seen = new Set();
            await w.getByRole('button', {name: 'Save', exact: true}).first().click();
            const mid = meanwhile ? await meanwhile(w, name) : undefined;
            while (Date.now() - t0 < 150_000) { for (const x of await S.said(300)) seen.add(x); if (!(await S.isOpen())) break; }
            const o = {closedAfterMs: Date.now() - t0, meanwhile: mid}; for (const x of await S.said(5500)) seen.add(x); o.said = [...seen]; o.open = await S.isOpen(); await idle(page).catch(() => {}); await S.snap(`${label}-${name}`, {down: o});
            if (o.open) await S.closeWin(); o.rows = await S.list(c, tab); o.mail = (await M.mails(c.at(who))).length; o.log = M.logSince(from); return o;
        };
        /** Six seconds into a "Save" that hangs: what the window shows and whether its button can be pressed. */
        const waiting = (again) => async (w, name) => {
            await sleep(6000); const b = w.getByRole('button', {name: 'Save', exact: true}).first(); const o = {disabled: await b.isDisabled().catch(() => null), spinner: await w.locator('.pkp_spinner, .is_visible, .pkpSpinner').filter({visible: true}).count(), text: M.flat(await w.innerText().catch(() => null), 200), listed: M.q(`select count(*) from subscriptions where journal_id=${c.id}`)};
            await kit.shot(page, `down-${label}-${name}-waiting`, {viewport: true}).catch(() => {}); if (again) o.secondPress = await b.click({timeout: 4000}).then(() => 'pressed').catch((e) => M.flat(e.message, 160)); return o;
        };
        await step(`${label}`, async () => {
            await S.as(c.u('mg'), c); const o = {};
            o.createTicked = await run(IND, () => S.create(c, IND), {user: 'r1', type: 'K4 Online', status: 'Active', ...span, notify: true}, 'create-ticked', 'r1', label === 'silent' ? waiting(false) : null);
            // the same with "Save" pressed a second time while the first one hangs
            if (label === 'silent') { o.pressedTwice = await run(IND, () => S.create(c, IND), {user: 'r2', type: 'K4 Online', status: 'Active', ...span, notify: true}, 'pressed-twice', 'r2', waiting(true)); return o; }
            o.createUnticked = await run(IND, () => S.create(c, IND), {user: 'r2', type: 'K4 Online', status: 'Active', ...span}, 'create-unticked', 'r2');
            o.editTicked = await run(IND, () => S.edit(c, IND, 'R2 Kfour'), {ref: 'DOWNREF', notify: true}, 'edit-ticked', 'r2');
            o.institutionalTicked = await run(INST, () => S.create(c, INST), {user: 'r3', type: 'K4 Campus', status: 'Active', institution: 'K4 Library', ...span, notify: true}, 'institutional-ticked', 'r3');
            o.institutionalEdit = await run(INST, () => S.edit(c, INST, 'K4 Library'), {ref: 'DOWNINST', notify: true}, 'institutional-edit-ticked', 'r3');
            await S.as(c.u('sm'), c); o.bySubscriptionManager = await run(IND, () => S.create(c, IND), {user: 'r4', type: 'K4 Online', status: 'Active', ...span, notify: true}, 'by-sm', 'r4');
            o.dialogs = S.dialogs; await sleep(100); return o;
        }, S);
    };
    await onCopy(app, 'down', {config: [['email', 'smtp_server', '127.0.0.1'], ['email', 'smtp_port', '1']], seed: seed('dn')}, drive('closed'));
    // the other end of "cannot be reached": the port takes the connection and says nothing
    const mute = net.createServer(() => {}); await new Promise((r) => mute.listen(0, '127.0.0.1', r));
    try { await onCopy(app, 'down', {config: [['email', 'smtp_server', '127.0.0.1'], ['email', 'smtp_port', String(mute.address().port)]], seed: seed('dm')}, drive('silent')); } finally { mute.close(); mute.unref(); }
};

// ================================================================================================== reminders
parts.reminders = async (app) => {
    const today = near(0); const [y, m, d] = today.split('-').map(Number); const z = (n) => String(n).padStart(2, '0'); const ym = (n) => { const t = new Date(Date.UTC(y, m - 1 + n, 1)); return `${t.getUTCFullYear()}-${z(t.getUTCMonth() + 1)}`; };
    // The end date each list looks for on the run's day: the months are chosen so that the month has this day and is not December (A8).
    const has = (n) => { const t = new Date(Date.UTC(y, m - 1 + n, d)); return t.getUTCDate() === d && !(n > 0 && t.getUTCMonth() === 11); };
    const mb = [1, 2, 3].find((n) => has(n)), ma = [1, 2, 3].find((n) => has(-n)); const wb = [1, 2, 3].find((n) => !plus(today, 7 * n).endsWith('31'));
    const LISTS = {monthsBefore: ['numMonthsBeforeSubscriptionExpiryReminder', `${mb} Months`, `${ym(mb)}-${z(d)}`], weeksBefore: ['numWeeksBeforeSubscriptionExpiryReminder', `${wb} Weeks`, plus(today, 7 * wb)],
        weeksAfter: ['numWeeksAfterSubscriptionExpiryReminder', '1 Weeks', plus(today, -7)], monthsAfter: ['numMonthsAfterSubscriptionExpiryReminder', `${ma} Months`, `${ym(-ma)}-${z(d)}`]};
    const K = {monthsBefore: 'mb', weeksBefore: 'wb', weeksAfter: 'wa', monthsAfter: 'ma'}; const readers = Object.values(K).flatMap((k) => [`${k}on`, `${k}no`, `${k}up`, `${k}ni`, `${k}in`]);
    const subs = (p) => Object.entries(LISTS).flatMap(([l, [, , end]]) => { const k = K[l]; const s = {dateStart: `${y - 1}-02-01`}; return [
        {user: `${p}${k}on`, type: 'K4 Online', ...s, dateEnd: end}, {user: `${p}${k}no`, type: 'K4 Online', ...s, dateEnd: plus(end, -1)}, {user: `${p}${k}up`, type: 'K4 Online', ...s, dateEnd: plus(end, 1)},
        {user: `${p}${k}ni`, type: 'K4 Online', ...s, dateEnd: end, status: 'needsInformation'}, {user: `${p}${k}in`, type: 'K4 Campus', ...s, dateEnd: end, institution: `Lib ${k}`}]; });
    const spec = (p) => ({subscriptionName: 'K4 Reminder Desk', subscriptionEmail: `${p}desk@mail.test`, subscriptionMailingAddress: '1 K4 Street', subscriptionTypes: [TYPE, CAMPUS], institutions: Object.values(K).map((k, i) => ({name: `Lib ${k}`, ipRanges: [`10.9.8.${i + 1}`]})), subscriptions: subs(p)});
    await onCopy(app, 'reminders', {config: [['schedule', 'task_runner', 'On'], ['schedule', 'task_runner_interval', '1']], seed: async (L) => ({
        r: await L.journal('rm', spec, [['mg', 'manager'], ...readers.map((k) => [k, 'reader'])]), o: await L.journal('ro', (p) => ({...spec(p), subscriptions: [subs(p)[0]]}), [['mg', 'manager'], ['mbon', 'reader']]), x: await L.journal('rx', {}, [['mg', 'manager']])})}, async (M, S, own, {r: c, o: other, x}) => {
        const {step, sleep, flat} = M; const {page} = S; const all = [...readers, 'mg', 'desk', 'pc'];
        const off = Object.fromEntries(Object.values(LISTS).map(([n]) => [n, 'Disabled']));
        const got = async (j = c, keys = all) => Object.fromEntries(Object.entries(await M.subjects(j, keys)).filter(([, v]) => v.length));
        const logs = () => { const dir = path.join(fs.readFileSync(own.app.configFile, 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+)/m)[1].trim(), 'scheduledTaskLogs'); return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /ubscription/.test(f)).slice(-1).map((f) => flat(fs.readFileSync(path.join(dir, f), 'utf8'), 600)) : []; };
        const last = () => flat(M.q(`select setting_value from site_settings where setting_name='taskRunnerLastRunSummary'`), 1500);
        /** The site's own runner, as if the last monthly run had been missed: the stored time of the last run put back, then one page opened by a visitor. */
        const byPage = async (url, name) => {
            const rec = JSON.parse(M.q(`select setting_value from site_settings where setting_name='taskRunnerLastRunSummary'`)); const e = rec.find((t) => t.taskName.endsWith(EXPIRY)); const back = e.lastRun = Math.floor(Date.now() / 1000) - 40 * 86400;
            M.q(`update site_settings set setting_value='${JSON.stringify(rec)}' where setting_name='taskRunnerLastRunSummary'`); await sleep(2300); const from = M.logMark(); const r = await S.go(url); await sleep(3500); await S.snap(name);
            const now = JSON.parse(M.q(`select setting_value from site_settings where setting_name='taskRunnerLastRunSummary'`)).find((t) => t.taskName.endsWith(EXPIRY)).lastRun; return {status: r.status, url: r.url, taskRan: now !== back, log: M.logSince(from), taskLog: logs()};
        };
        M.fact('dates', {today, LISTS});
        await step('schedule', async () => flat(cli(own.app, 'lib/pkp/tools/scheduler.php', ['list']).stdout.split('\n').filter((l) => /tasks/.test(l)).join(' || '), 2500), S);
        await step('cli-none-set', async () => { await S.as(c.u('mg'), c); return {policies: await M.policies(S, c, {}, 'policies-none'), run: M.task(EXPIRY), log: logs(), mail: await got()}; }, S);
        await step('cli-open-journal', async () => { // a journal that provides open access, its lists set
            await S.as(other.u('mg'), other); const o = {set: (await M.policies(S, other, {lists: {[LISTS.monthsBefore[0]]: LISTS.monthsBefore[1]}}, 'open-journal-policies')).after};
            await page.goto(S.url(other, '/management/settings/distribution#access')); await idle(page); await page.locator('#access').getByRole('radio', {name: /will provide open access/}).check(); await page.locator('#access').getByRole('button', {name: 'Save', exact: true}).click(); await S.said(1500); o.run = M.task(EXPIRY); o.mail = await got(other, ['mbon', 'desk', 'mg']); return o;
        }, S);
        for (const l of Object.keys(LISTS)) await step(`cli-${l}`, async () => { await S.as(c.u('mg'), c); const [n, label] = LISTS[l]; const p = await M.policies(S, c, {lists: {...off, [n]: label}}, `policies-${l}`); const run = M.task(EXPIRY); M.drain(); await sleep(1000); return {after: p.after, run, log: logs(), mail: await got()}; }, S);
        await step('cli-two-journals', async () => { // the other journal back on subscriptions: neither is served
            M.q(`update journal_settings set setting_value='1' where journal_id=${other.id} and setting_name='publishingMode'`); const run = M.task(EXPIRY); await sleep(800); return {run, r: await got(), other: await got(other, ['mbon'])};
        }, S);
        M.q(`update journals set enabled = 0 where journal_id = ${other.id}`);
        await step('page-first', async () => { await S.out(); await sleep(2000); const r = await S.go(S.url(c, '')); await sleep(2500); return {status: r.status, stored: last()}; }, S);
        await step('page-site', async () => ({...(await byPage(own.app.url('/index.php/index'), 'page-site')), mail: await got()}), S);
        for (const l of Object.keys(LISTS)) await step(`page-${l}`, async () => {
            await S.as(c.u('mg'), c); const [n, label] = LISTS[l]; await M.policies(S, c, {lists: {...off, [n]: label}}); await S.out(); const before = await got(); const o = await byPage(S.url(c, ''), `page-${l}`); const k = K[l];
            o.before = before; o.mail = await got(); o.letter = await M.mails(c.at(`${k}on`)); return o;
        }, S);
        await step('page-all-lists', async () => { // every list set at once: how far the run gets
            await S.as(c.u('mg'), c); await M.policies(S, c, {lists: Object.fromEntries(Object.values(LISTS).map(([n, label]) => [n, label]))}, 'policies-all'); await S.out(); const before = await got(); const o = await byPage(S.url(c, ''), 'page-all'); o.before = before; o.mail = await got(); return o;
        }, S);
        await step('page-other-journal', async () => { await S.out(); const before = await got(); const o = await byPage(S.url(x, ''), 'page-other-journal'); o.before = before; o.mail = await got(); return o; }, S);
        await step('page-two-journals', async () => { // two journals with a list set, one page opened: whose subscribers hear
            M.q(`update journals set enabled = 1 where journal_id = ${other.id}`); await S.out(); const keys = ['mbon']; const o = {before: {r: await got(), other: await got(other, keys)}, order: M.q(`select journal_id, seq from journals where enabled = 1 order by seq, journal_id`), ids: [c.id, other.id]};
            Object.assign(o, await byPage(S.url(c, ''), 'page-two-journals')); o.after = {r: await got(), other: await got(other, keys)}; return o;
        }, S);
        await step('subscriber-side', async () => { const o = {}; await S.as(c.u('mbon'), c); o.my = (await S.go(S.url(c, '/user/subscriptions'))).url; await S.snap('subscriber-my'); await S.as(c.u('mg'), c); o.manager = (await M.policies(S, c, {}, 'manager-after')).after; return o; }, S);
    });
};

// ================================================================================================== openaccess
const ROLES = [['mg', 'manager'], ['ed', 'editor'], ['pe', 'productionEditor'], ['se', 'sectionEditor'], ['ge', 'guestEditor'], ['ce', 'copyeditor'], ['au', 'author'], ['tr', 'translator'], ['rv', 'externalReviewer'], ['sm', 'subscriptionManager'], ['rd', 'reader']];
parts.openaccess = async (app) => {
    const Y = new Date().getFullYear(); const I = (number, more) => ({volume: 7, number, year: Y, published: true, accessStatus: 'subscription', ...more}); const nameOf = (n) => `Vol. 7 No. ${n} (${Y})`;
    const desk = (p) => ({subscriptionName: 'K4 OA Desk', subscriptionEmail: `${p}desk@mail.test`, subscriptionMailingAddress: '1 K4 Street'});
    await onCopy(app, 'openaccess', {config: [['schedule', 'task_runner', 'On'], ['schedule', 'task_runner_interval', '1']], seed: async (L) => {
        const J = {}; J.m = await L.journal('om', (p) => ({...desk(p), issues: [I(1), I(2), I(3), I(4, {openAccessDate: near(-1)}), I(5, {openAccessDate: near(1)}), I(6, {published: false, openAccessDate: near(0)}), I(8, {accessStatus: 'open', openAccessDate: near(0)})]}),
            [...ROLES, ['off', 'reader'], ['ne', 'reader'], ['dis', 'reader', {disabled: true}], ['past', [], {pastRoles: [{role: 'reader'}]}], ['xo', 'reader'], ['xe', 'reader']]);
        J.un = await L.journal('ou', (p) => ({...desk(p), issues: [I(1, {openAccessDate: near(0)})]}), [['mg', 'manager'], ['rd', 'reader']]);
        J.op = await L.journal('oo', (p) => ({...desk(p), issues: [I(1, {openAccessDate: near(0)})]}), [['mg', 'manager'], ['rd', 'reader']]);
        // the second journal of two readers of the first, who turn the row off here
        const p = tag('u51vk4') + 'o2'; const r = await L.app.api.createContext({tag: p, publishingMode: 'subscription', context: {name: `U51 K4 o2 ${p.slice(-6)}`, acronym: 'KFOUR', contactName: 'K4 Principal', contactEmail: `${p}pc@mail.test`}, users: [{username: `${p}mg`, roles: ['manager']}, {username: J.m.u('xo'), roles: ['reader']}, {username: J.m.u('xe'), roles: ['reader']}]});
        J.o2 = {key: 'o2', p, path: r.path || p, id: r.contextId, u: J.m.u, at: J.m.at};
        for (const [k, n] of [['a1', 1], ['a3', 3], ['a5', 5]]) J.m[k] = await L.article(J.m, k, {submitter: J.m.u('au'), issue: {volume: 7, number: n, year: Y}, title: `K4 article ${n} ${J.m.p}`});
        return J;
    }}, async (M, S, own, {m: c, un, op, o2}) => {
        const {step, sleep, flat} = M; const {page} = S; const keys = [...ROLES.map(([k]) => k), 'off', 'ne', 'dis', 'past', 'xo', 'xe', 'desk', 'pc'];
        const free = async (j, ks) => { const o = {}; for (const k of ks) { const l = await M.mails(j.at(k), {about: j.name}); if (l.length) o[k] = l.map((x) => x.subject); } return o; }; const got = () => free(c, [...keys, 'admin']);
        await step('wishes', async () => ({fresh: await M.wish(S, c, 'rd', null, 'wish-default'), off: await M.wish(S, c, 'off', 'off', 'wish-off'), noEmail: await M.wish(S, c, 'ne', 'noEmail', 'wish-no-email'),
            offElsewhere: await M.wish(S, o2, 'xo', 'off', 'wish-off-in-the-other'), noEmailElsewhere: await M.wish(S, o2, 'xe', 'noEmail', 'wish-no-email-in-the-other'), hereXo: await M.wish(S, c, 'xo', null, 'wish-here-xo'), hereXe: await M.wish(S, c, 'xe', null, 'wish-here-xe')}), S);
        await step('screens', async () => {
            await S.as(c.u('mg'), c); const o = {policies: await M.policies(S, c, {ticks: {[OABOX]: true}}, 'policies-ticked')}; o.dated = await M.access(S, c, nameOf(1), {date: near(0)}, 'issue-dated-today'); o.opened = await M.access(S, c, nameOf(2), {status: 'Open access'}, 'issue-opened');
            await page.goto(S.url(c, '/manageIssues')); await idle(page); await page.getByRole('tab', {name: 'Back Issues', exact: true}).click(); await idle(page); await page.getByRole('tabpanel', {name: 'Back Issues'}).getByRole('link', {name: nameOf(3), exact: true}).first().click(); await S.W().locator('tr.gridRow input[type=checkbox]').first().waitFor({timeout: M.T}); await idle(page); await S.W().locator('tr.gridRow input[type=checkbox]').first().click(); await sleep(800); await idle(page); o.box = await S.W().locator('tr.gridRow input[type=checkbox]').first().isChecked(); await S.snap('article-box'); await S.closeWin();
            await S.as(op.u('mg'), op); o.openJournal = (await M.policies(S, op, {ticks: {[OABOX]: true}}, 'open-journal-ticked')).after[OABOX]; await page.goto(S.url(op, '/management/settings/distribution#access')); await idle(page); await page.locator('#access').getByRole('radio', {name: /will provide open access/}).check(); await page.locator('#access').getByRole('button', {name: 'Save', exact: true}).click(); o.openMode = await S.said(1500);
            o.stored = M.q(`select issue_id, number, access_status, open_access_date, published from issues where journal_id=${c.id} order by issue_id`); o.queue = M.drain(); await sleep(800); o.mail = await got(); return o;
        }, S);
        await step('run', async () => { const o = {task: M.task(OPENACC)}; o.beforeTheJobs = await got(); o.queue = M.drain(); await sleep(1500); o.mail = await got(); o.untickedJournal = await free(un, ['mg', 'rd', 'pc']); o.openJournal = await free(op, ['mg', 'rd', 'pc']); o.letter = await M.mails(c.at('rd'), {about: c.name}); o.letterManager = (await M.mails(c.at('mg'), {about: c.name}))[0];
            o.rows = M.q(`select user_id, count(*) from notifications where type=${0x300000B} and context_id=${c.id} group by user_id`).split('\n').length; o.users = c.users; return o; }, S);
        await step('listed', async () => { const o = {}; for (const k of ['rd', 'au', 'mg']) { await S.as(c.u(k), c); const see = async (p, n) => { await S.go(S.url(c, p)); await S.snap(`listed-${k}-${n}`); const t = await page.locator('body').innerText(); return {url: M.strip(page.url()), names: t.includes(OATEXT) || /made open access/i.test(t)}; }; o[k] = {home: await see('', 'home'), profile: await see('/user/profile', 'profile')}; if (k !== 'rd') o[k].dashboard = await see(k === 'mg' ? '/dashboard/editorial' : '/dashboard/mySubmissions', 'dashboard');
            const b = page.getByRole('button', {name: /Tasks/}).or(page.getByRole('link', {name: /Tasks/})).first(); if (await b.count()) { await b.click(); await sleep(1500); await idle(page).catch(() => {}); await S.snap(`listed-${k}-tasks`); o[k].tasks = flat(await S.W().innerText().catch(() => null), 500); } } return o; }, S);
        await step('links', async () => { const o = {}; const l = (await M.mails(c.at('rd'), {about: c.name}))[0]; await S.out(); const href = (re) => ((l.links.find((x) => re.test(x)) || '').split(' -> ')[1] || '').replace(/&amp;/g, '&'); const here = (u) => u.replace(/^https?:\/\/[^/]+/, own.app.baseURL); o.hrefs = l.links; o.issue = await S.go(here(href(/^Vol\. 7/))); await S.snap('link-issue'); o.pdf = await S.pdf(c, c.a1, 'link-issue-pdf'); o.pdfOfTomorrow = await S.pdf(c, c.a5, 'tomorrow-pdf'); o.unsubscribe = await S.go(here(href(/^Unsubscribe/i))); await S.snap('link-unsubscribe'); return o; }, S);
        await step('by-page', async () => { // the site's own runner, a day missed: a second round, by a page a visitor opens
            const sel = `select setting_value from site_settings where setting_name='taskRunnerLastRunSummary'`; const before = await got(); await sleep(2000); await S.go(S.url(c, '')); await sleep(2000); const rec = JSON.parse(M.q(sel)); rec.find((t) => t.taskName.endsWith(OPENACC)).lastRun -= 2 * 86400; M.q(`update site_settings set setting_value='${JSON.stringify(rec)}' where setting_name='taskRunnerLastRunSummary'`);
            await sleep(2300); const from = M.logMark(); await S.go(own.app.url('/index.php/index')); await sleep(3500); const o = {log: M.logSince(from), queue: M.drain()}; await sleep(1200); o.before = before; o.mail = await got(); return o; }, S);
    });
};

// ================================================================================================== days
parts.days = async (app) => {
    const Y = new Date().getFullYear() + 1; const DATES = [`${Y}-03-01`, `${Y}-03-02`, `${Y}-03-03`, `${Y}-04-01`, `${Y}-05-01`, `${Y + 1}-02-29`, `${Y + 1}-03-01`]; const I = (d, i) => ({volume: 9, number: i + 1, year: Y, published: true, accessStatus: 'subscription', openAccessDate: d});
    await onCopy(app, 'days', {seed: async (L) => { const c = await L.journal('dy', (p) => ({subscriptionName: 'K4 Days Desk', subscriptionEmail: `${p}desk@mail.test`, subscriptionMailingAddress: '1 K4 Street', issues: DATES.map(I)}), [['mg', 'manager'], ['au', 'author'], ['rd', 'reader'], ['ne', 'reader']]);
        for (const [k, n] of [['a2', 2], ['a3', 3]]) c[k] = await L.article(c, k, {issue: {volume: 9, number: n, year: Y}}); return {c}; }}, async (M, S, own, {c}) => {
        const {step, sleep} = M; const name = (i) => `Vol. 9 No. ${i + 1} (${Y})`;
        await step('policies', async () => { const o = {ne: (await M.wish(S, c, 'ne', 'noEmail')).after}; await S.as(c.u('mg'), c); o.set = (await M.policies(S, c, {ticks: {[OABOX]: true}}, 'policies')).after[OABOX]; return o; }, S);
        await step('emails', async () => { // which emails each person holds after each run
            const o = {issues: Object.fromEntries(DATES.map((d, i) => [name(i), d]))}; const seen = {rd: 0, mg: 0, ne: 0};
            for (const day of [DATES[0], DATES[1], DATES[2], DATES[3], DATES[4], DATES[5], DATES[6]]) { const run = M.days('openaccess-day', day); const q = M.drain(); await sleep(1200); o[day] = {run, queue: q}; for (const k of ['rd', 'mg', 'ne']) { const l = await M.mails(c.at(k)); o[day][k] = l.slice(seen[k]).map((x) => x.subject); seen[k] = l.length; } } return o; }, S);
        await step('still-restricted', async () => { const o = {}; await S.as(c.u('rd'), c); for (const k of ['a2', 'a3']) o[k] = await S.pdf(c, c[k], `early-${k}`); return o; }, S);
        const ids = M.q(`select issue_id from issues where journal_id=${c.id} order by issue_id`).split('\n');
        for (const y of [Y, Y + 1, Y + 2, Y + 3]) await step(`openaccess-${y}`, async () => M.days('openaccess-year', y, ...ids), S);
        for (const [w, n] of [['months', 1], ['months', 3], ['months', 12], ['weeks', 1], ['weeks', 3], ['weeks-after', 1], ['months-after', 1]]) await step(`reminder-${w}-${n}`, async () => M.days('reminder-year', Y, w, n), S);
    });
};

// ================================================================================================== uzbek
parts.uzbek = async (app) => onCopy(app, 'uzbek', {seed: async (L) => { const c = await L.journal('uz', (p) => ({payments: PAY, sidebar: ['subscriptionblockplugin'], subscriptionName: 'K4 Desk', subscriptionEmail: `${p}desk@mail.test`, subscriptionMailingAddress: '1 K4 Street', subscriptionTypes: [TYPE, CAMPUS], institutions: [{name: 'K4 Library', ipRanges: ['10.9.9.9']}],
    subscriptions: [{user: `${p}r1`, type: 'K4 Online', dateStart: near(-10), dateEnd: near(90)}, {user: `${p}r2`, type: 'K4 Online', dateStart: near(-400), dateEnd: near(-10)}, {user: `${p}r3`, type: 'K4 Campus', dateStart: near(-10), dateEnd: near(90), institution: 'K4 Library'}]}), [['mg', 'manager'], ['r1', 'reader'], ['r2', 'reader'], ['r3', 'reader'], ['r4', 'reader']]); return {c}; }}, async (M, S, own, {c}) => {
    const {step, flat, sleep} = M; const {page} = S; const UZ = 'uz_Latn';
    const see = async (p, name, w) => { if (p !== null) { await S.go(S.url(c, p)); await sleep(400); } const t = await (w ? S.W() : page.locator('body')).evaluate((b) => b.innerText + '\n' + [...b.querySelectorAll('option')].map((o) => o.textContent).join('\n')); await S.snap(name); return {url: M.strip(page.url()), lang: await page.locator('html').getAttribute('lang'), raw: t.match(/.{0,40}\{\s*\$[^}]*\}.{0,20}/g) || [], keys: t.match(/##[^#]+##/g) || [], values: t.match(/[^\n]*(\d{4}-\d\d-\d\d|40\.00|300\.00|\b1 oy|1 hafta|USD)[^\n]*/g)?.slice(0, 14).map((x) => flat(x, 120))}; };
    await step('language', async () => { M.q(`update site set installed_locales='["en","fr_CA","${UZ}"]', supported_locales='["en","fr_CA","${UZ}"]'`); M.q(`update journal_settings set setting_value='["en","${UZ}"]' where journal_id=${c.id} and setting_name in ('supportedLocales','supportedFormLocales')`); return M.q(`select setting_name, setting_value from journal_settings where journal_id=${c.id} and setting_name like '%ocales'`); }, S);
    await step('reader', async () => { const o = {}; for (const k of ['r1', 'r2', 'r3', 'r4']) { await S.as(c.u(k), c); o[k] = {my: await see(`/${UZ}/user/subscriptions`, `my-${k}`), home: await see(`/${UZ}`, `home-${k}`)}; } o.subscriptions = await see(`/${UZ}/about/subscriptions`, 'subscriptions'); o.buy = await see(`/${UZ}/user/purchaseSubscription/individual`, 'purchase'); o.buyInst = await see(`/${UZ}/user/purchaseSubscription/institutional`, 'purchase-institutional'); return o; }, S);
    await step('manager', async () => { const o = {}; await S.as(c.u('mg'), c); await S.go(S.url(c, `/${UZ}/payments`)); const tabs = page.getByRole('main').getByRole('tab'); const n = await tabs.count(); for (let i = 0; i < n; i++) { await tabs.nth(i).click(); await idle(page); await sleep(900); o[`tab-${i}`] = {name: flat(await tabs.nth(i).innerText(), 80), ...(await see(null, `payments-${i}`))}; }
        await tabs.nth(0).click(); await idle(page); await sleep(500); await page.getByRole('main').locator('a[id*="addSubscription"]').filter({visible: true}).first().click(); await S.settle(); o.window = await see(null, 'window', true); return o; }, S);
});

// ================================================================================================== absence {OJS control, OMP OPS}
parts.absence = async (app) => {
    await take(); try {
        const L = helpers(app, 'absence'); const {step, flat, sleep} = L; const p = tag('u51vk4') + 'ab';
        const r = await app.api.createContext({tag: p, context: {name: `U51 K4 absence`, acronym: 'KFOUR', contactName: 'K4', contactEmail: `${p}pc@mail.test`}, users: [{username: `${p}mg`, roles: ['manager']}, {username: `${p}rd`, roles: ['reader']}]}); const c = {path: r.path || p, u: (k) => `${p}${k}`};
        const S = await L.session(null, c); const {page} = S; const MONEY = /subscri|open access|payment|expir|purchase|renew/i;
        try {
            await step('tasks', async () => cli(app, 'lib/pkp/tools/scheduler.php', ['list']).stdout.split('\n').filter((l) => /tasks/.test(l)).map((l) => flat(l, 160)), S);
            await step('notifications', async () => { const o = {}; for (const k of ['rd', 'mg']) { await S.as(c.u(k), c); await S.go(S.url(c, '/user/profile/notificationSettings')); await page.locator('form#notificationSettingsForm').waitFor({timeout: L.T}); const t = flat(await page.locator('form#notificationSettingsForm').innerText(), 6000); await S.snap(`notifications-${k}`); o[k] = {openAccess: t.includes(OATEXT), rows: t.match(/[^.?]*\b(open access|subscri|payment)[^.?]*[.?]/gi)}; } return o; }, S);
            await step('templates', async () => { await S.as(c.u('mg'), c); await S.go(S.url(c, '/management/settings/manageEmails')); await page.locator('.manageEmails__listPanel .listPanel__item').first().waitFor({timeout: L.T}); await sleep(800); const all = (await page.locator('.manageEmails__listPanel .listPanel__item').allInnerTexts()).map((x) => flat(x, 260)); await S.snap('manage-emails'); return {count: all.length, about: all.filter((x) => MONEY.test(x))}; }, S);
        } finally { await S.close(); }
    } finally { await give(); }
};

const PARTS = (process.env.PART || '').split(',').filter(Boolean);
if (!PARTS.length || PARTS.some((p) => !parts[p])) throw new Error(`PART= one or more of ${Object.keys(parts).join(', ')}`);
forEachApp(async (app) => {
    appName = app.name;
    for (const p of PARTS) {
        if (app.name !== 'ojs' && p !== 'absence') { console.log(`[k4] ${p} is not for ${app.name}`); continue; }
        try { await parts[p](app); } catch (e) { helpers(app, p).fact('PART.FAILED', String(e.stack || e).slice(0, 1200)); }
    }
});
