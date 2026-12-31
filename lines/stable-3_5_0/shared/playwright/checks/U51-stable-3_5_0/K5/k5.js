// U51 claim check K5 on stable-3_5_0: the reader's pages and the "Subscription" block
// (lines/stable-3_5_0/docs/specs/U51-subscriptions.md: Actors "Read the "Subscriptions" page" and "Open "My Subscriptions", buy
// and renew"; Fields from "The "Subscriptions" page" to "The "Subscription" block"; Rules 26 to 33; Side effects "A new
// institution" and "In the server's log"; Settings bullets 4, 12, 13; register A9 to A13, A23 to A26, A34, A35; notes f, k, o, r).
//
// Run (PART=a,b in one process; every part seeds its own scratch journals; twice, PROBE_RUN=s1 and s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U51-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 PART=pages,roles \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U51-stable-3_5_0/K5/k5.js
//   PART=absence runs on omp and ops, every other part on ojs alone.
// The script takes the app's shared lock itself (bin/app-lock.sh) and gives it up between screens every HOLD seconds, so it is
// not run under a bin/app-lock.sh of the caller. The one exception is PART=cache, which presses "Delete Template Cache" and so
// empties a folder every server of the checkout shares: run it alone, NOLOCK=1, under the exclusive lock:
//   PKP_E2E_LINE=stable-3_5_0 bin/app-lock.sh exclusive ojs -- env NOLOCK=1 PART=cache PROBE_FEATURE=… (as above)
// STEPS=a,b narrows a part to the steps named (its seed always runs). Beside it: lib.js (seeds, a reader's page as data); it
// loads ../K3/lib.js (the "Payments" page's lists and windows), and PART=settings loads ../../U08-stable-3_5_0/K1/lib.js and
// K2/lib.js (the navigation menu windows). Output: facts-<part>-<run>-<app>.json and one <part>-<name>… snapshot per screen.
// Every page opened or pressed for carries its redirect chain, notices, questions and the server log's own lines (`server`).
// No assertions: the reader judges.
//
//   pages     ten journals over the axes payments (off, not enabled, no instructions, set up), publishing mode, and types (none,
//             only hidden, only individual, only institutional): every reader page and link, signed out and as a Reader
//   roles     one account per permission level, the Site Administrator with no role and a user of another journal among them: the
//             pages, a purchase, a renewal; the same with payments off
//   buyind    Rule 28: refusals, a purchase, Back, a session that ended; Rule 30: notify, a manager's "Active"; the block per page
//   online    Rule 28 with "Paypal Fee Payment" (an account name alone, typed on screen), on an `ownServer()` whose environment names a
//             dead `https_proxy`: PayPal's library does not read the config's `[proxy]`, so on a fleet server it calls PayPal itself
//   buyinst   Rule 29: refusals, ranges, a domain alone, a second purchase, a membership type (note r), "Cancel", "Institutions"
//   status    Rules 27 and 31, A10, A25: every status, individual and institutional, payments on and off; the buttons pressed
//   reopen    "Purchase" on an active subscription of an institution, of a hidden type; a bought type that asks for membership, made "Active"
//   block     Rule 33, A13, A24, A26: payments on and off, an institution's address, other modes
//   lastday   Rules 17, 27, 33: "Active" subscriptions ending today, yesterday and tomorrow, individual and institutional; not near midnight
//   fee       Rule 30's last sentence: a bought article and a bought issue
//   settings  Settings bullets 4, 12, 13 on a journal made on "Create Journal", each step saved on screen; the header's items
//   log       A34, and A35 on a journal whose templates are compiled
//   cache     A35 right after "Delete Template Cache" (exclusive lock)
//   absence   {OMP OPS} the reader's addresses, the "Sidebar" list
const {spawn} = require('child_process');
const path = require('path');
const kit = require('../../../probe');
const {forEachApp, idle, ownServer} = kit;
const make = require('./lib.js');
const HOLD = 150;
let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    if (process.env.NOLOCK) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: path.resolve(__dirname, '../../../../../../..'), stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const screen = async (...a) => { const s = await kit.screen(...a); if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } return s; };
const parts = {};
const RD = [['mg', 'manager'], ['rd', 'reader']];
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); const z = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
const noAdmin = (L, c) => L.sql(`delete from user_user_groups where user_id = (select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${c.id})`);

// ================================================================================================== pages
parts.pages = async (app, L) => {
    const {step, TY, PAY, INFO, short, HOME} = L;
    const both = [TY.ind, TY.hid, TY.fev, TY.ins, TY.ihd];
    const J = {};
    const seed = {
        off: {...INFO, subscriptionTypes: both}, dis: {payments: {...PAY, enabled: false}, subscriptionTypes: both}, noins: {payments: {currency: 'USD', paymentPluginName: 'ManualPayment'}, subscriptionTypes: both},
        full: {payments: PAY, ...INFO, subscriptionTypes: both}, open: {publishingMode: 'open', payments: PAY, subscriptionTypes: both}, none: {publishingMode: 'none', payments: PAY, ...INFO, subscriptionTypes: both},
        notype: {payments: PAY, ...INFO}, hid: {payments: PAY, subscriptionTypes: [TY.hid, TY.ihd]}, hidoff: {subscriptionTypes: [TY.hid, TY.ihd]},
        ind: {payments: PAY, subscriptionPhone: '+1 555 0199', subscriptionTypes: [TY.ind]}, inst: {payments: PAY, subscriptionMailingAddress: '9 Lone Street', subscriptionTypes: [TY.ins]},
    };
    for (const [k, s] of Object.entries(seed)) J[k] = await L.journal(k, s);
    const S = await L.session(null, J.off);
    try {
        for (const k of Object.keys(J)) for (const who of ['visitor', 'rd']) await step(`${k}-${who}`, async () => {
            const c = J[k]; const o = {}; const n = (x) => `${k}-${who}-${x}`; const see = (f) => ({home: HOME(f, c), ...short(f), paras: f.paras, contact: f.contact, breadcrumb: f.breadcrumb, title: f.title});
            if (who === 'visitor') await S.out(); else await S.as(c.u('rd'), c);
            o.home = see(await S.at(c, '', n('home')));
            o.subscriptions = see(await S.at(c, '/about/subscriptions', n('subscriptions')));
            for (const [x, l] of [['ind', S.newInd], ['inst', S.newInst]]) if (await l.count()) { o[`press-new-${x}`] = see(await S.press(l, n(`subscriptions-press-new-${x}`))); await S.at(c, '/about/subscriptions', n('subscriptions')); }
            o.my = see(await S.at(c, '/user/subscriptions', n('my')));
            if (!o.my.home) {
                const vt = await S.types.count(); o.viewTypes = [];
                for (let i = 0; i < vt; i++) { o.viewTypes.push(see(await S.press(S.types.nth(i), n(`my-press-types-${i}`)))); await S.at(c, '/user/subscriptions', n('my')); }
                for (const [x, l] of [['ind', S.newInd], ['inst', S.newInst]]) if (await l.count()) { o[`my-press-new-${x}`] = see(await S.press(l, n(`my-press-new-${x}`))); if (k === 'hid') o[`hid-save-${x}`] = see(await S.press(S.submit, n(`hid-save-${x}`))); await S.at(c, '/user/subscriptions', n('my')); }
            }
            for (const x of ['individual', 'institutional']) o[`address-${x}`] = see(await S.at(c, `/user/purchaseSubscription/${x}`, n(`address-${x}`)));
            if (k === 'notype' && who === 'rd') for (const x of ['individual', 'institutional']) { await S.at(c, `/user/purchaseSubscription/${x}`, n(`address-${x}`)); o[`save-${x}`] = see(await S.press(S.submit, n(`save-${x}`))); }
            await S.at(c, '', n('home2')); if (await S.blockLink('Learn More').count()) o.learnMore = see(await S.press(S.blockLink('Learn More'), n('press-learn-more')));
            return o;
        }, S);
    } finally { await S.close(); }
};

// ================================================================================================== roles
parts.roles = async (app, L) => {
    const {step, TY, PAY, INFO, short, HOME} = L;
    const LV = [['mg', 'manager'], ['ed', 'editor'], ['se', 'sectionEditor'], ['ce', 'copyeditor'], ['rv', 'externalReviewer'], ['au', 'author'], ['sm', 'subscriptionManager'], ['rd', 'reader']];
    const types = [TY.ind, TY.ins];
    const J = {set: await L.journal('set', {payments: PAY, ...INFO, subscriptionTypes: types}, LV), off: await L.journal('off', {subscriptionTypes: types}, LV),
        ren: await L.journal('ren', {payments: PAY, subscriptionTypes: types, subscriptions: LV.map(([k]) => ({user: k, type: TY.ind.name}))}, LV)};
    const other = await L.journal('els', {}, [['xx', 'reader']]);
    for (const c of Object.values(J)) noAdmin(L, c);
    const S = await L.session(null, J.set);
    try {
        for (const [k] of [...LV, ['admin'], ['xx']]) await step(k, async () => {
            const o = {}; const who = (c) => (k === 'admin' ? 'admin' : k === 'xx' ? other.u('xx') : c.u(k));
            let c = J.off; await S.as(who(c), k === 'xx' ? other : c);
            o['off about'] = HOME(await S.at(c, '/about/subscriptions', `${k}-off-subscriptions`), c); o['off my'] = short(await S.at(c, '/user/subscriptions', `${k}-off-my`));
            o['off buy'] = HOME(await S.at(c, '/user/purchaseSubscription/individual', `${k}-off-buy`), c);
            c = J.set; await S.as(who(c), k === 'xx' ? other : c);
            o.about = short(await S.at(c, '/about/subscriptions', `${k}-subscriptions`)); o.my = short(await S.at(c, '/user/subscriptions', `${k}-my`));
            o.page = short(await S.press(S.newInd, `${k}-new-ind`)); o.paid = short(await S.press(S.submit, `${k}-save`)); o.after = short(await S.at(c, '/user/subscriptions', `${k}-my-after`));
            if (!['admin', 'xx'].includes(k)) { c = J.ren; await S.as(who(c), c); o['ren my'] = short(await S.at(c, '/user/subscriptions', `${k}-ren-my`)); o.renew = short(await S.press(S.btn(S.ind, 'Renew'), `${k}-ren-renew`)); }
            return o;
        }, S);
    } finally { await S.close(); }
};

// ================================================================================================== buyind
parts.buyind = async (app, L) => {
    const {step, TY, PAY, INFO, short, HOME, IND} = L;
    const c = await L.journal('bi', {payments: PAY, ...INFO, issues: L.ISSUE, subscriptionTypes: [TY.ind, TY.hid, TY.mem, TY.fev, TY.ins]},
        [['mg', 'manager'], ['sm', 'subscriptionManager'], ['au', 'author'], ...['r1', 'r2', 'r3', 'r4', 'r5'].map((k) => [k, 'reader'])]);
    const art = await L.article(c); const S = await L.session(null, c); const {page} = S;
    const my = async (n) => short(await S.at(c, '/user/subscriptions', n));
    try {
        await step('page', async () => {
            await S.as(c.u('r1'), c); const o = {}; o.my = await my('r1-my');
            o.page = short(await S.press(S.newInd, 'r1-page')); o.title = await page.title();
            const box = S.form.locator('input[name="membership"]');
            await box.fill(''); await box.pressSequentially('unsaved'); o.leaveCaretIn = short(await S.at(c, '', 'r1-leave-caret-in'));
            await S.at(c, '/user/subscriptions', 'r1-my'); await S.press(S.newInd, 'r1-page-2'); await box.pressSequentially('unsaved'); await box.blur();
            o.leaveCaretOut = short(await S.back('r1-leave-back')); return o;
        }, S);
        await step('no-membership', async () => {
            const o = {}; await S.at(c, '/user/purchaseSubscription/individual', 'r1-again'); o.picked = await S.pick('K5 Member');
            o.save = short(await S.press(S.submit, 'r1-save-no-membership')); o.text = (await page.locator('body').innerText()).includes('requires membership'); o.stored = c.db('r1'); o.my = await my('r1-my-refused');
            return o;
        }, S);
        await step('membership', async () => {
            const o = {}; await S.at(c, '/user/purchaseSubscription/individual', 'r1-third'); await S.pick('K5 Member'); await S.form.locator('input[name="membership"]').fill('ACME');
            o.paid = short(await S.press(S.submit, 'r1-paid')); o.paidText = (await S.read()).text; o.stored = c.db('r1');
            o.back = short(await S.back('r1-paid-back')); if (await S.submit.count()) o.saveAgain = short(await S.press(S.submit, 'r1-paid-back-save')); o.storedAfter = c.db('r1');
            o.my = await my('r1-my-after'); o.address = HOME(await S.at(c, '/user/purchaseSubscription/individual', 'r1-address-with-one'), c);
            o.blocks = {}; const issue = c.issues[0] && c.issues[0].id;
            for (const [k, p] of [['home', ''], ['my subscriptions', '/user/subscriptions'], ['article', `/article/view/${art.id}`], ['issue', `/issue/view/${issue}`], ['archives', '/issue/archive'], ['subscriptions', '/about/subscriptions'], ['about', '/about'], ['search', '/search'], ['another purchase page', '/user/purchaseSubscription/institutional']])
                o.blocks[k] = (await S.at(c, p, `r1-block-${k.replace(/ /g, '-')}`)).block;
            return o;
        }, S);
        await step('plain', async () => {
            const o = {}; await S.as(c.u('r2'), c); await S.at(c, '/about/subscriptions', 'r2-subscriptions'); o.page = short(await S.press(S.newInd, 'r2-page')); await S.form.locator('input[name="membership"]').fill('X-1');
            o.paid = short(await S.press(S.submit, 'r2-paid')); o.stored = c.db('r2'); o.pdfBefore = await S.galley(c, art, 'r2-pdf-before');
            await S.at(c, '/user/subscriptions', 'r2-my'); o.home = short(await S.at(c, '', 'r2-home'));
            return o;
        }, S);
        await step('notify', async () => {
            const o = {}; const since = new Date(); await S.as(c.u('r3'), c); await S.at(c, '/user/subscriptions', 'r3-my'); await S.press(S.newInd, 'r3-page'); await S.pick('K5 Forever');
            o.paid = short(await S.press(S.submit, 'r3-paid')); o.stored = c.db('r3'); o.payPage = await S.read();
            o.notify = short(await S.press(page.getByRole('link', {name: 'Send notification of payment'}), 'r3-notify')); o.text = (await S.read()).text;
            o.mail = await app.mail.find({to: `${c.p}pc@mail.test`, since, timeoutMs: 15000}).then((m) => ({subject: m.Subject, from: m.From && m.From.Address})).catch((e) => String(e.message).slice(0, 100));
            o.my = await my('r3-my-after'); o.home = (await S.at(c, '', 'r3-home')).block; o.storedAfter = c.db('r3'); return o;
        }, S);
        await step('made-active', async () => {
            const o = {}; await S.as(c.u('mg'), c); o.list = await S.list(c, IND); await S.snap('mg-list');
            for (const [u, k] of [['mg', 'r2'], ['sm', 'r1']]) {
                await S.as(c.u(u), c); await S.edit(c, IND, `Kfive${k}`); await S.fill(c, {status: 'Active', start: day(0), end: day(365)}); const s = await S.save(`${u}-makes-${k}-active`);
                o[u] = {said: s.said, open: s.open, stored: c.db(k)}; if (s.open) await S.closeWin();
                await S.as(c.u(k), c); o[k] = {my: await my(`${k}-my-active`), pdf: await S.galley(c, art, `${k}-pdf-active`), block: (await S.at(c, '', `${k}-home-active`)).block};
            }
            return o;
        }, S);
        await step('session-ended', async () => {
            const o = {}; await S.as(c.u('r4'), c); await S.at(c, '/user/subscriptions', 'r4-my'); await S.press(S.newInd, 'r4-page');
            const tab = await page.context().newPage(); await tab.goto(S.url(c, '/login/signOut')); await tab.close();
            o.save = short(await S.press(S.submit, 'r4-save-signed-out')); o.stored = c.db('r4'); S.who = 'visitor';
            await S.as(c.u('r2'), c); await S.at(c, '/user/subscriptions', 'r2-my-3'); const t2 = await page.context().newPage(); await t2.goto(S.url(c, '/login/signOut')); await t2.close();
            const b = S.btn(S.ind, 'Renew'); o.renewThere = await b.count(); if (o.renewThere) o.renew = short(await S.press(b, 'r2-renew-signed-out')); return o;
        }, S);
    } finally { await S.close(); }
};

// ================================================================================================== online
parts.online = async (app, L) => {
    const {step, TY, INFO, short, HOME} = L;
    const c = await L.journal('pp', {payments: {currency: 'USD', paymentPluginName: 'PaypalPayment'}, ...INFO, subscriptionTypes: [TY.ind, TY.fev, TY.ins]}, [['mg', 'manager'], ['rd', 'reader'], ['r2', 'reader'], ['iu', 'reader']]);
    // The server inherits this process's environment: the dead proxy is set for its start alone.
    const DEAD = 'http://127.0.0.1:9'; const keep = {}; for (const k of ['https_proxy', 'HTTPS_PROXY']) { keep[k] = process.env[k]; process.env[k] = DEAD; }
    let own; try { own = await ownServer(app); } finally { for (const k of Object.keys(keep)) if (keep[k] === undefined) delete process.env[k]; else process.env[k] = keep[k]; }
    const M = make(own.app, 'online', screen); const db = c.db; c.db = (k) => { const was = L.sql; L.sql = M.sql; try { return db(k); } finally { L.sql = was; } };
    const S = await M.session(null, c); const {page} = S;
    try {
        await step('online', async () => {
            const o = {}; await S.as(c.u('rd'), c); o.before = HOME(await S.at(c, '/about/subscriptions', 'rd-before'), c);
            await S.as(c.u('mg'), c); await S.go(S.url(c, '/management/settings/distribution#payments')); await page.locator('#payments input[name="accountName"]').fill('K5 desk');
            await page.locator('#payments').getByRole('button', {name: 'Save', exact: true}).click(); await page.locator('#payments [role=status]').filter({hasText: 'Saved'}).waitFor({timeout: 10000}).catch(() => {}); await S.snap('mg-account-name');
            for (const [u, l, t] of [['rd', 'newInd', 'K5 Individual'], ['r2', 'newInd', 'K5 Forever'], ['iu', 'newInst', null]]) {
                await S.as(c.u(u), c); await S.at(c, '/user/subscriptions', `${u}-my`); await S.press(S[l], `${u}-page`); if (t) await S.pick(t); else { await S.form.locator('[name="institutionName"]').fill('PP Uni'); await S.form.locator('[name="ipRanges"]').fill('10.1.1.1'); }
                const x = o[u] = {paid: short(await S.press(S.submit, `${u}-paid`)), text: (await S.read()).text, stored: c.db(u)}; x.my = short(await S.at(c, '/user/subscriptions', `${u}-my-after`)); x.block = (await S.at(c, '', `${u}-home`)).block;
                await S.at(c, '/user/subscriptions', `${u}-my-after`); x.again = short(await S.press(S.btn(page.locator('.pkp_structure_main'), 'Purchase'), `${u}-purchase-again`)); x.storedAfter = c.db(u);
            }
            return o;
        }, S);
    } finally { await S.close(); await own.close(); }
};

// ================================================================================================== buyinst
parts.buyinst = async (app, L) => {
    const {step, TY, PAY, INFO, short, INST, TYPES} = L;
    const c = await L.journal('bn', {payments: PAY, ...INFO, issues: L.ISSUE, subscriptionTypes: [TY.ind, TY.ins, TY.lib, TY.ihd, TY.ife], institutions: [{name: 'Harbour College', ipRanges: ['10.8.8.8']}]},
        [['mg', 'manager'], ['sm', 'subscriptionManager'], ['au', 'author'], ...['i1', 'i2', 'i3', 'i4'].map((k) => [k, 'reader'])]);
    const art = await L.article(c); const S = await L.session(null, c); const {page} = S; const box = (n) => S.form.locator(`[name="${n}"]`);
    const addr = '/user/purchaseSubscription/institutional';
    const inst = () => L.sql(`select i.institution_id, (select setting_value from institution_settings x where x.institution_id=i.institution_id and x.setting_name='name' limit 1), (select string_agg(ip_string, ', ') from institution_ip p where p.institution_id=i.institution_id), (select count(*) from institutional_subscriptions s where s.institution_id=i.institution_id) from institutions i where i.context_id=${c.id} order by 1`);
    const tryIt = async (name, vals) => { await S.at(c, addr, `${name}-a`); for (const [k, v] of Object.entries(vals)) if (k === 'typeId') await S.pick(v); else await box(k).fill(v); return short(await S.press(S.submit, name)); };
    try {
        await step('page', async () => { await S.as(c.u('i1'), c); const o = {}; o.my = short(await S.at(c, '/user/subscriptions', 'i1-my')); o.page = short(await S.press(S.newInst, 'i1-page')); o.title = await page.title(); o.marks = await S.form.locator('.required, abbr, [aria-required]').allInnerTexts(); return o; }, S);
        await step('refusals', async () => {
            const o = {}; const N = 'Tide University';
            for (const [k, v] of Object.entries({empty: {}, 'no-name': {ipRanges: '10.1.1.1'}, 'no-network': {institutionName: N, institutionMailingAddress: '1 Quay'}, 'bad-domain': {institutionName: N, domain: 'not a domain'}, 'domain-localhost': {institutionName: N, domain: 'localhost'},
                'domain-museum': {institutionName: N, domain: 'library.museum'}, 'domain-bad-range-good': {institutionName: N, domain: 'not a domain', ipRanges: '10.1.1.1'}, 'bad-range': {institutionName: N, ipRanges: '999.1.1.1'}, 'bad-second-range': {institutionName: N, ipRanges: '10.1.1.1\nnonsense'}, 'ranges-by-comma': {institutionName: N, ipRanges: '10.1.1.1, 10.1.1.2'}})) o[k] = await tryIt(`i1-refuse-${k}`, v);
            o.institutions = inst(); o.stored = c.db('i1'); return o;
        }, S);
        await step('accepted', async () => {
            const o = {}; o.paid = await tryIt('i1-paid', {typeId: 'K5 Institutional', institutionName: 'Tide University', institutionMailingAddress: '1 Quay', ipRanges: '142.58.103.1\n142.58.103.1 - 142.58.103.4\n142.58.*.*\n142.58.100.0/24'});
            o.stored = c.db('i1'); o.first = inst(); o.back = short(await S.back('i1-paid-back')); if (await S.submit.count()) o.again = short(await S.press(S.submit, 'i1-paid-back-continue')); o.second = inst();
            o.sameNameAsManagers = await tryIt('i1-harbour', {typeId: 'K5 Campus Forever', institutionName: 'Harbour College', ipRanges: '127.0.0.1'}); o.domainOnly = await tryIt('i1-domain-only', {typeId: 'K5 Library', institutionName: 'Dome', domain: 'lib.dome.org'});
            o.institutions = inst(); o.stored2 = c.db('i1'); o.my = short(await S.at(c, '/user/subscriptions', 'i1-my-after')); o.home = (await S.at(c, '', 'i1-home')).block; return o;
        }, S);
        await step('cancel', async () => { const o = {}; for (const [k, blur] of [['caret-in', false], ['caret-out', true]]) { await S.as(c.u('i2'), c); await S.at(c, addr, `i2-${k}`); await box('institutionName').pressSequentially('Unsaved Uni'); if (blur) await box('institutionName').blur(); o[k] = short(await S.press(S.form.getByRole('link', {name: 'Cancel'}), `i2-cancel-${k}`)); } o.institutions = inst().split('\n').length; return o; }, S);
        await step('institutions-page', async () => {
            const o = {}; await S.as(c.u('mg'), c); await S.go(S.url(c, '/management/settings/institutions')); await L.sleep(800); o.list = L.flat(await page.locator('main').first().innerText().catch(() => null), 900); await S.snap('mg-institutions');
            const item = page.locator('li, .listPanel__item').filter({hasText: 'Tide University'}).first(); await item.getByRole('button', {name: 'Edit'}).first().click(); await L.sleep(1200); await idle(page); o.window = L.flat(await S.W().innerText().catch(() => null), 700); o.boxes = await S.W().locator('input[type=text], textarea').evaluateAll((e) => e.map((x) => [x.name, x.value])).catch(() => null); await S.snap('mg-institution-edit'); return o;
        }, S);
        await step('made-active', async () => {
            const o = {}; await S.out(); o.pdfBefore = await S.galley(c, art, 'visitor-pdf-before'); await S.as(c.u('sm'), c); o.list = await S.list(c, INST); await S.snap('sm-list');
            await S.edit(c, INST, 'K5 Campus Forever'); await S.fill(c, {status: 'Active'}); const s = await S.save('sm-makes-active'); o.save = {said: s.said, open: s.open, marks: s.marks}; if (s.open) await S.closeWin();
            await S.out(); o.pdfAfter = await S.galley(c, art, 'visitor-pdf-after'); o.block = (await S.at(c, '', 'visitor-home-after')).block; return o;
        }, S);
        await step('membership-type', async () => {
            const o = {}; await S.as(c.u('mg'), c); await S.payments(c, TYPES); await S.pressAction(S.panel(TYPES), 'K5 Library', 'Edit'); await S.settle(); await S.W().locator('input[name="membership"]').check(); const w = S.W(); await w.getByRole('button', {name: 'Save', exact: true}).first().click(); o.typeSaved = await S.said(3000); await S.snap('mg-type-membership'); await S.closeWin();
            await S.as(c.u('i3'), c); await S.at(c, '/user/subscriptions', 'i3-my'); await S.press(S.newInst, 'i3-page'); await S.pick('K5 Library'); await box('institutionName').fill('Member Uni'); await box('ipRanges').fill('10.2.2.2');
            o.without = short(await S.press(S.submit, 'i3-no-membership')); o.storedNone = c.db('i3'); await box('membership').fill('M-9'); o.with = short(await S.press(S.submit, 'i3-membership')); o.stored = c.db('i3'); o.my = short(await S.at(c, '/user/subscriptions', 'i3-my-after')); return o;
        }, S);
    } finally { await S.close(); }
};

// ================================================================================================== status
const STAT = {act: {}, ne: {type: 'K5 Forever'}, mb: {type: 'K5 Member', membership: 'M-42'}, ex: {dateStart: day(-400), dateEnd: day(-35)}, fu: {dateStart: day(20), dateEnd: day(380)}, ao: {status: 'awaitingOnlinePayment'}, am: {status: 'awaitingManualPayment'}, na: {status: 'needsApproval'}, ni: {status: 'needsInformation'}, ot: {status: 'other'}, no: {status: 'needsApproval', type: 'K5 Forever'}};
parts.status = async (app, L) => {
    const {step, TY, PAY, short} = L; const types = [TY.ind, TY.mem, TY.fev, TY.ins, TY.lib, TY.ife];
    const I = {act: {}, ne: {type: 'K5 Campus Forever'}, lib: {type: 'K5 Library'}, dom: {domain: 'lib.dome.org'}, ex: STAT.ex, fu: STAT.fu, ao: STAT.ao, am: STAT.am, na: STAT.na, ni: STAT.ni, ot: STAT.ot};
    const mk = (key, extra) => L.journal(key, {subscriptionTypes: types, issues: L.ISSUE, ...extra, institutions: [...Object.keys(I).map((k, i) => ({name: `Uni ${k}`, ...(k === 'dom' ? {} : {ipRanges: [`10.9.9.${i + 1}`]})})), {name: 'Uni here', ipRanges: ['127.0.0.1']}],
        subscriptions: [...Object.entries(STAT).map(([k, s]) => ({user: k, type: 'K5 Individual', ...s})), ...Object.entries(I).map(([k, s]) => ({user: 'iu', type: 'K5 Institutional', institution: `Uni ${k}`, ...s})), ...(extra.payments ? [{user: 'ih', type: 'K5 Institutional', institution: 'Uni here'}] : [])]},
    [['mg', 'manager'], ['au', 'author'], ['iu', 'reader'], ['ih', 'reader'], ...Object.keys(STAT).map((k) => [k, 'reader'])]);
    const J = {on: await mk('son', {payments: PAY}), off: await mk('sof', {})}; const c = J.on; const art = await L.article(c); const S = await L.session(null, c);
    const row = (t) => S.inst.locator('tr').filter({hasText: t}); const my = async (n) => short(await S.at(c, '/user/subscriptions', n));
    const inst = () => L.sql(`select i.institution_id, (select setting_value from institution_settings x where x.institution_id=i.institution_id and x.setting_name='name' limit 1), (select string_agg(ip_string, ', ') from institution_ip p where p.institution_id=i.institution_id), (select count(*) from institutional_subscriptions s where s.institution_id=i.institution_id) from institutions i where i.context_id=${c.id} order by 1`);
    try {
        for (const j of ['on', 'off']) await step(`my-${j}`, async () => { const o = {}; for (const k of [...Object.keys(STAT), 'iu']) { await S.as(J[j].u(k), J[j]); const f = await S.at(J[j], '/user/subscriptions', `${j}-${k}-my`); o[k] = {tables: f.tables.filter((t) => !/^Status \| Description/.test(t[0])), links: f.links, block: f.block, heads: f.heads}; } return o; }, S);
        await step('buttons-individual', async () => {
            const o = {};
            await S.as(c.u('ao'), c); await S.at(c, '/user/subscriptions', 'ao-my'); o.aoPurchase = short(await S.press(S.btn(S.ind, 'Purchase'), 'ao-purchase')); o.aoStored = c.db('ao');
            await S.as(c.u('ex'), c); await S.at(c, '/user/subscriptions', 'ex-my'); o.exRenew = short(await S.press(S.btn(S.ind, 'Renew'), 'ex-renew')); o.exStored = c.db('ex');
            await S.as(c.u('mb'), c); await S.at(c, '/user/subscriptions', 'mb-my'); o.mbPage = short(await S.press(S.btn(S.ind, 'Purchase'), 'mb-purchase')); o.mbStored = c.db('mb');
            await S.as(c.u('ne'), c); await S.at(c, '/user/subscriptions', 'ne-my'); o.neePage = short(await S.press(S.btn(S.ind, 'Purchase'), 'ne-purchase'));
            await S.as(c.u('act'), c); o.pdfBefore = await S.galley(c, art, 'act-pdf-before'); await S.at(c, '/user/subscriptions', 'act-my'); o.renew = short(await S.press(S.btn(S.ind, 'Renew'), 'act-renew')); o.storedRenew = c.db('act'); o.pdfRenewed = await S.galley(c, art, 'act-pdf-renewed');
            await S.at(c, '/user/subscriptions', 'act-my-2'); o.page = short(await S.press(S.btn(S.ind, 'Purchase'), 'act-purchase')); o.storedOpened = c.db('act'); o.saved = short(await S.press(S.submit, 'act-purchase-save')); o.stored = c.db('act'); o.my = await my('act-my-after'); o.pdfAfter = await S.galley(c, art, 'act-pdf-after'); return o;
        }, S);
        await step('buttons-institutional', async () => {
            const o = {}; await S.as(c.u('iu'), c); await S.at(c, '/user/subscriptions', 'iu-my'); o.ao = short(await S.press(S.btn(row('Uni ao'), 'Purchase'), 'iu-ao-purchase'));
            await S.at(c, '/user/subscriptions', 'iu-my-2'); o.renew = short(await S.press(S.btn(row('Uni act'), 'Renew'), 'iu-act-renew')); await S.at(c, '/user/subscriptions', 'iu-my-3'); o.page = short(await S.press(S.btn(row('Uni act'), 'Purchase'), 'iu-act-purchase'));
            o.asArrived = short(await S.press(S.submit, 'iu-act-continue-as-arrived')); await S.form.locator('[name="ipRanges"]').fill('10.9.9.1'); o.retyped = short(await S.press(S.submit, 'iu-act-continue-retyped')); o.institutions = inst();
            for (const k of ['lib', 'dom', 'ne']) { await S.at(c, '/user/subscriptions', `iu-my-${k}`); o[`${k} page`] = short(await S.press(S.btn(row(`Uni ${k}`), 'Purchase'), `iu-${k}-purchase`)); o[`${k} arrived`] = short(await S.press(S.submit, `iu-${k}-continue-as-arrived`)); if (await S.form.count()) { await S.form.locator('[name="ipRanges"]').fill(k === 'dom' ? '' : '10.9.9.50'); o[`${k} fixed`] = short(await S.press(S.submit, `iu-${k}-continue-fixed`)); } }
            o.my = await my('iu-my-after'); o.stored = c.db('iu'); return o;
        }, S);
        await step('institution-loses', async () => {
            const o = {}; await S.out(); o.before = await S.galley(c, art, 'here-visitor-before'); await S.as(c.u('ih'), c); await S.at(c, '/user/subscriptions', 'ih-my'); await S.press(S.btn(row('Uni here'), 'Purchase'), 'ih-purchase'); await S.form.locator('[name="ipRanges"]').fill('127.0.0.1'); o.paid = short(await S.press(S.submit, 'ih-continue'));
            await S.out(); o.after = await S.galley(c, art, 'here-visitor-after'); o.block = (await S.at(c, '', 'here-visitor-home')).block; return o;
        }, S);
    } finally { await S.close(); }
};

// ================================================================================================== reopen
parts.reopen = async (app, L) => {
    const {step, TY, PAY, short} = L; const LIM = {...TY.lib, name: 'K5 Lib Member', membership: true};
    const c = await L.journal('ro', {payments: PAY, subscriptionTypes: [TY.ind, TY.fev, TY.hid, TY.ins, LIM, TY.ihd], institutions: ['One', 'Two', 'Three'].map((n, i) => ({name: `Uni ${n}`, ipRanges: [`10.7.7.${i + 1}`]})),
        subscriptions: [{user: 'i1', type: TY.ins.name, institution: 'Uni One'}, {user: 'i2', type: TY.ins.name, institution: 'Uni Two'}, {user: 'i3', type: 'K5 Inst Hidden', institution: 'Uni Three'}, {user: 'fv', type: 'K5 Forever'}, {user: 'hd', type: 'K5 Hidden'}]},
    [['mg', 'manager'], ...['i1', 'i2', 'i3', 'fv', 'hd', 'bm'].map((k) => [k, 'reader'])]);
    const S = await L.session(null, c); const rng = () => S.form.locator('[name="ipRanges"]');
    try {
        await step('bought-membership', async () => {
            const o = {}; await S.as(c.u('bm'), c); await S.at(c, '/user/purchaseSubscription/institutional', 'bm-page'); await S.pick(LIM.name); await S.form.locator('[name="membership"]').fill('M-9'); await S.form.locator('[name="institutionName"]').fill('Bought Uni'); await rng().fill('10.7.7.8'); o.paid = short(await S.press(S.submit, 'bm-paid')); o.stored = c.db('bm');
            await S.as(c.u('mg'), c); await S.edit(c, L.INST, 'Bought Uni'); o.membershipBox = await S.W().locator('[name="membership"]').count(); await S.fill(c, {status: 'Active'}); const r = await S.save('mg-makes-bought-active'); o.save = {said: r.said, open: r.open, marks: r.marks}; if (r.open) await S.closeWin(); o.after = c.db('bm'); return o;
        }, S);
        for (const [k, inst] of [['i1', 1], ['i2', 1], ['i3', 1], ['fv', 0], ['hd', 0]]) await step(k, async () => {
            const o = {before: c.db(k)}; await S.as(c.u(k), c); o.my = short(await S.at(c, '/user/subscriptions', `${k}-my`)); o.page = short(await S.press(S.btn(inst ? S.inst : S.ind, 'Purchase'), `${k}-page`));
            if (k === 'i2') { await S.pick(LIM.name); await rng().fill('10.7.7.2'); o.typeAgain = short(await S.press(S.submit, `${k}-type-again`)); o.between = c.db(k); return o; }
            if (inst) await rng().fill('10.7.7.9'); o.sent = short(await S.press(S.submit, `${k}-sent`)); o.after = c.db(k); o.myAfter = short(await S.at(c, '/user/subscriptions', `${k}-my-after`)); return o;
        }, S);
    } finally { await S.close(); }
};

// ================================================================================================== block
parts.block = async (app, L) => {
    const {step, TY, PAY, short, HOME} = L; const types = [TY.ind, TY.mem, TY.fev, TY.prt, TY.ins]; const ST = {...STAT, pr: {type: 'K5 Paper'}, me: {type: 'K5 Member', membership: 'M-7', dateStart: day(-400), dateEnd: day(-35)}};
    const people = [['mg', 'manager'], ['au', 'author'], ['ow', 'reader'], ['rd', 'reader'], ...Object.keys(ST).map((k) => [k, 'reader'])];
    const subs = Object.entries(ST).map(([k, s]) => ({user: k, type: 'K5 Individual', ...s}));
    const J = {on: await L.journal('bon', {payments: PAY, subscriptionTypes: types, subscriptions: subs, issues: L.ISSUE}, people), off: await L.journal('bof', {subscriptionTypes: types, subscriptions: subs}, people),
        here: await L.journal('bhe', {payments: PAY, subscriptionTypes: types, institutions: [{name: 'K5 Campus', ipRanges: ['127.0.0.1']}], subscriptions: [...subs, {user: 'ow', type: 'K5 Institutional', institution: 'K5 Campus'}]}, people),
        open: await L.journal('bop', {publishingMode: 'open', payments: PAY, subscriptionTypes: types, subscriptions: subs}, people), none: await L.journal('bno', {publishingMode: 'none', payments: PAY, subscriptionTypes: types, subscriptions: subs}, people)};
    const art = await L.article(J.on); const S = await L.session(null, J.on); const {page} = S;
    try {
        for (const j of ['on', 'off', 'here', 'open', 'none']) await step(j, async () => {
            const c = J[j]; const o = {}; const who = ['open', 'none'].includes(j) ? [null, 'act', 'mg'] : [null, 'rd', 'ow', 'mg', ...Object.keys(ST)];
            for (const k of who) { if (k) await S.as(c.u(k), c); else await S.out(); const f = await S.at(c, '', `${j}-${k || 'visitor'}-home`); o[k || 'visitor'] = {block: f.block, links: f.blockLinks, sidebar: await page.locator('.pkp_structure_sidebar .pkp_block').count()};
                if (k && ['ao', 'am', 'na', 'ni', 'ot', 'no'].includes(k)) o[k].onMy = (await S.at(c, '/user/subscriptions', `${j}-${k}-my`)).block;
                if (j === 'on' && ['na', 'ni', 'ot', 'pr', 'fu'].includes(k)) o[k].pdf = await S.galley(c, art, `${j}-${k}-pdf`); }
            return o;
        }, S);
        await step('links', async () => { const o = {}; for (const [j, k, t] of [['on', 'act', 'My Subscriptions'], ['on', 'rd', 'Learn More'], ['off', 'act', 'My Subscriptions'], ['off', 'rd', 'Learn More'], ['here', 'rd', 'My Subscriptions']]) { const c = J[j]; await S.as(c.u(k), c); await S.at(c, '', `press-${j}-${k}-home`); const f = await S.press(S.blockLink(t), `press-${j}-${k}`); o[`${j} ${k}: ${t}`] = {home: HOME(f, c), ...short(f)}; } return o; }, S);
    } finally { await S.close(); }
};

// ================================================================================================== lastday
parts.lastday = async (app, L) => {
    const {step, TY, PAY} = L; const ENDS = {tdy: 0, yst: -1, tmw: 1}; const types = [TY.ind, TY.ins]; const from = day(-300);
    const clock = () => L.sql(`select now()`);
    // One journal for the individual ones (its institutions at addresses nobody has), one per institutional end date, the institution at 127.0.0.1.
    const A = await L.journal('ld', {payments: PAY, subscriptionTypes: types, issues: L.ISSUE, institutions: Object.keys(ENDS).map((k, i) => ({name: `Uni ${k}`, ipRanges: [`10.6.6.${i + 1}`]})),
        subscriptions: [...Object.entries(ENDS).map(([k, n]) => ({user: k, type: TY.ind.name, dateStart: from, dateEnd: day(n)})), {user: 'scr', type: TY.ind.name}, ...Object.entries(ENDS).map(([k, n]) => ({user: 'iu', type: TY.ins.name, institution: `Uni ${k}`, dateStart: from, dateEnd: day(n)}))]},
    [['mg', 'manager'], ['au', 'author'], ['iu', 'reader'], ['rd', 'reader'], ['scr', 'reader'], ...Object.keys(ENDS).map((k) => [k, 'reader'])]);
    const artA = await L.article(A); const I = {};
    for (const [k, n] of Object.entries(ENDS)) { const c = I[k] = await L.journal(`l${k}`, {payments: PAY, subscriptionTypes: types, issues: L.ISSUE, institutions: [{name: `Here ${k}`, ipRanges: ['127.0.0.1']}], subscriptions: [{user: 'iu', type: TY.ins.name, institution: `Here ${k}`, dateStart: from, dateEnd: day(n)}]}, [['mg', 'manager'], ['au', 'author'], ['iu', 'reader'], ['rd', 'reader']]); c.art = await L.article(c); }
    const S = await L.session(null, A); const {page} = S;
    const mine = (f) => ({url: f.url, rows: f.tables.filter((t) => !/^Status \| Description/.test(t[0])), links: f.links, block: f.block});
    const look = async (c, art, n) => { const o = {}; o.my = mine(await S.at(c, '/user/subscriptions', `${n}-my`)); o.home = (await S.at(c, '', `${n}-home`)).block; o.article = (await S.at(c, `/article/view/${art.id}`, `${n}-article`)).block; o.issue = (await S.at(c, `/issue/view/${c.issues[0].id || c.issues[0].issueId}`, `${n}-issue`)).block; o.pdf = await S.galley(c, art, `${n}-pdf`); return o; };
    try {
        await step('clock', async () => ({before: clock(), issue: A.issues}));
        await step('typed-on-screen', async () => { await S.as(A.u('mg'), A); await S.edit(A, L.IND, A.u('scr')); await S.fill(A, {start: from, end: day(0)}); const r = await S.save('mg-types-today'); if (r.open) await S.closeWin(); return {said: r.said, open: r.open, stored: A.db('scr')}; }, S);
        for (const k of [...Object.keys(ENDS), 'scr', 'rd']) await step(`ind-${k}`, async () => { await S.as(A.u(k), A); return {stored: A.db(k), ...await look(A, artA, `ind-${k}`)}; }, S);
        await step('inst-owner-elsewhere', async () => { await S.as(A.u('iu'), A); return {stored: A.db('iu'), ...await look(A, artA, 'inst-owner')}; }, S);
        for (const k of Object.keys(ENDS)) await step(`inst-${k}`, async () => { const c = I[k]; const o = {stored: c.db('iu')}; for (const who of [null, 'rd', 'iu']) { if (who) await S.as(c.u(who), c); else await S.out(); o[who || 'visitor'] = await look(c, c.art, `inst-${k}-${who || 'visitor'}`); } return o; }, S);
        await step('clock-after', async () => ({after: clock()}));
    } finally { await S.close(); }
};

// ================================================================================================== fee
parts.fee = async (app, L) => {
    const {step, TY, PAY, INFO, short} = L; const c = await L.journal('fee', {payments: {...PAY, purchaseArticleFee: 5, purchaseIssueFee: 20}, ...INFO, subscriptionTypes: [TY.ind], issues: [{volume: 1, number: 1, year: 2026, published: true, galleys: [{label: 'PDF', file: 'article.pdf'}]}]}, [['mg', 'manager'], ['au', 'author'], ['ra', 'reader'], ['ri', 'reader']]);
    const art = await L.article(c); const S = await L.session(null, c); const {page} = S;
    try {
        for (const [k, url, link] of [['ra', `/article/view/${art.id}`, '.item.galleys a.obj_galley_link'], ['ri', `/issue/view/${c.issues[0].id}`, '.obj_issue_toc > .galleys a.obj_galley_link']]) await step(k, async () => {
            const o = {}; await S.as(c.u(k), c); await S.at(c, url, `${k}-page`); o.pay = short(await S.press(page.locator(link), `${k}-pay`)); o.payPage = await S.read(); o.notify = short(await S.press(page.getByRole('link', {name: 'Send notification of payment'}), `${k}-notify`)); o.cont = short(await S.press(page.locator('.pkp_structure_main a').filter({hasText: 'Continue'}), `${k}-continue`));
            await S.as(c.u('mg'), c); o.tabs = {}; for (const t of L.TABS) { const p = await S.payments(c, t); o.tabs[t] = L.flat(await p.innerText().catch(() => null), 250); await S.snap(`mg-${k}-${t.replace(/ /g, '-')}`); }
            await S.as(c.u(k), c); await S.at(c, url, `${k}-page-2`); o.again = short(await S.press(page.locator(link), `${k}-pay-again`)); return o;
        }, S);
    } finally { await S.close(); }
};

// ================================================================================================== settings
parts.settings = async (app, L) => {
    const {step, INFO, short, HOME, TYPES, POL} = L; const M = require('../../U08-stable-3_5_0/K1/lib.js'); const I = require('../../U08-stable-3_5_0/K2/lib.js');
    const other = await L.journal('elt', {}, [['xx', 'reader']]); const S = await L.session(null, other); const {page} = S; const p = `u51vk5w${Math.random().toString(36).slice(2, 8)}`; const c = {path: p}; const xx = other.u('xx');
    const tab = async (section, id) => { await page.goto('about:blank'); await S.go(S.url(c, `/management/settings/${section}#${id}`)); await L.sleep(600); };
    const save = async (sel) => { const f = page.locator('form').filter({has: page.locator(sel)}).filter({visible: true}).first(); const w = page.waitForResponse((r) => /\/api\/v1\//.test(r.url()) && r.request().method() !== 'GET', {timeout: 8000}).then((r) => r.status()).catch(() => null); await f.getByRole('button', {name: 'Save', exact: true}).click(); const st = await w; const ok = await f.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 6000}).then(() => true).catch(() => false); return {status: st, saved: ok, errors: await f.locator('.pkpFieldError').allInnerTexts().catch(() => [])}; };
    const pay = async () => page.locator('#payments').evaluate((x) => ({text: x.innerText.replace(/\s+/g, ' ').trim().slice(0, 700), boxes: [...x.querySelectorAll('input[name], select[name], textarea[name]')].filter((e) => e.type !== 'hidden').map((e) => [e.name, /checkbox|radio/.test(e.type) ? e.checked : e.tagName === 'SELECT' ? (e.options[e.selectedIndex] || {}).text : e.value, e.getClientRects().length > 0])})).catch(() => null);
    const read = async (n) => {
        const o = {}; for (const u of [null, xx, 'admin']) { if (u) await S.as(u, u === xx ? other : c); else await S.out(); const k = u === xx ? 'reader' : u || 'visitor'; const h = await I.links(page, app, p); const names = (I.names(h.primary) || []).join(' · '); await S.snap(`${n}-${k}-home`);
            const a = await S.at(c, '/about/subscriptions', `${n}-${k}-subscriptions`); const m = await S.at(c, '/user/subscriptions', `${n}-${k}-my`); o[k] = {header: names, about: HOME(a, c) ? 'home' : short(a), contact: a.contact, my: HOME(m, c) ? 'home' : short(m), myContact: m.contact, block: (await S.at(c, '', `${n}-${k}-home2`)).block}; }
        await S.as('admin', c); const b = await S.payments(c, POL); o.boxes = await b.locator('input[type=checkbox][name*="OnlinePaymentNotification"]').evaluateAll((e) => e.map((x) => (x.disabled ? 'grey' : 'live'))); return o;
    };
    try {
        await step('created', async () => {
            await S.as('admin', other); await S.go(app.url('/index.php/index/en/admin/contexts')); await page.getByRole('link', {name: 'Create Journal', exact: true}).click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: L.T}); await idle(page); await L.sleep(500);
            const g = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); for (const [k, v] of [['name', `K5 made ${p}`], ['acronym', 'KMF'], ['urlPath', p], ['contactName', 'Cora Create'], ['contactEmail', `${p}@mail.test`]]) await g.locator(`[id^="context-${k}-control"]`).first().fill(v);
            await g.locator('select[id^="context-country-control"]').selectOption('CA'); await g.locator('input[name="supportedLocales"][value="en"]').check(); await g.locator('input[name="primaryLocale"][value="en"]').check(); const en = g.locator('input[name="enabled"]'); if (await en.count()) await en.check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: L.T}); await g.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await L.sleep(2000); await idle(page);
            const o = {status: r.status()}; await tab('distribution', 'payments'); o.payments = await pay(); await S.snap('created-payments-tab'); const b = await S.payments(c, POL); o.policies = await b.locator('input:not([type=hidden]), textarea').evaluateAll((e) => e.map((x) => [x.name, /checkbox|radio/.test(x.type) ? x.checked : x.value])); await S.snap('created-policies');
            await tab('website', 'appearance/appearance-setup'); await S.snap('created-appearance-setup'); o.sidebar = await page.locator('input[name="sidebar"]').evaluateAll((e) => e.map((x) => [(x.closest('label') || x.parentElement).innerText.replace(/\s+/g, ' ').trim().split(' Increase')[0], x.checked]));
            await M.openNav(page, app, p); await M.openMenu(page, 'Primary Navigation Menu'); o.menu = M.brief(await M.panels(page)); await S.snap('created-primary-menu'); await M.WAYS.cancel(page); await L.sleep(500); o.read = await read('created'); return o;
        }, S);
        await step('items', async () => {
            const o = {}; await S.as('admin', c); await M.openNav(page, app, p); for (const t of ['Subscriptions', 'My Subscriptions']) o[t] = I.short(await I.add(page, t, t)).notices; await M.openNav(page, app, p); await M.openMenu(page, 'Primary Navigation Menu');
            for (const t of ['Subscriptions', 'My Subscriptions']) o[`drag ${t}`] = (await M.drag(page, t, 'Unassigned', {before: 'Archives'})).landed; o.arranged = M.brief(await M.panels(page)).assigned; o.save = (await M.save(page)).notices.map((x) => x.text); return o;
        }, S);
        await step('mode-and-types', async () => {
            const o = {}; await tab('distribution', 'access'); await page.locator('#access').getByRole('radio', {name: /require subscriptions/}).check(); o.mode = await save('input[name="publishingMode"]'); await S.snap('mode-saved');
            for (const [n, inst] of [['Made Individual', false], ['Made Institutional', true]]) { await S.create(c, TYPES); const w = S.W(); await w.locator('[name="name[en]"]').fill(n); await w.locator('[name="currency"]').selectOption('USD'); await w.locator('[name="cost"]').fill('30'); await w.locator('[name="duration"]').fill('12'); if (inst) await w.locator('input[name="institutional"][value="1"]').check(); await w.getByRole('button', {name: 'Save', exact: true}).first().click(); o[n] = await S.said(3000); await S.closeWin(); }
            o.read = await read('types'); return o;
        }, S);
        await step('block-placed', async () => { const o = {}; await S.as('admin', c); await tab('website', 'appearance/appearance-setup'); const box = page.locator('input[name="sidebar"][value*="ubscription"]').first(); o.found = await box.count(); await box.check(); await page.locator('input[name="sidebar"]').first().waitFor(); o.save = await save('input[name="sidebar"]'); await S.snap('block-saved'); await S.out(); o.visitor = (await S.at(c, '', 'block-visitor-home')).block; await S.as(xx, other); o.reader = (await S.at(c, '', 'block-reader-home')).block; return o; }, S);
        const change = (n, fn) => step(n, async () => { const o = {}; await S.as('admin', c); await tab('distribution', 'payments'); await fn(); await L.sleep(300); o.typed = (await pay()).boxes; o.save = await save('input[name="paymentsEnabled"]'); await S.snap(`${n}-saved`); await tab('distribution', 'payments'); o.stored = (await pay()).boxes; o.read = await read(n); return o; }, S);
        const f = (n) => page.locator(`#payments [name="${n}"]`).first();
        await change('enable-alone', () => f('paymentsEnabled').check());
        await change('currency-and-method', async () => { await f('currency').selectOption({label: 'US Dollar'}); await f('paymentPluginName').selectOption({label: 'Manual Fee Payment'}); });
        await change('instructions', () => f('manualInstructions').fill('Pay K5 by cheque.'));
        await step('policies', async () => { const o = {}; await S.as('admin', c); const b = await S.payments(c, POL); for (const k of ['subscriptionName', 'subscriptionEmail', 'subscriptionMailingAddress']) await b.locator(`[name="${k}"]`).fill(INFO[k]);
            const ed = b.frameLocator('iframe').first().locator('body'); await ed.click(); await page.keyboard.type('Typed information.'); await b.locator('[name="subscriptionName"]').click(); await b.getByRole('button', {name: 'Save', exact: true}).click(); o.said = await S.said(3000); await S.snap('policies-saved'); o.read = await read('policies'); return o; }, S);
        await change('enable-off-again', () => f('paymentsEnabled').uncheck());
    } finally { await S.close(); }
};

// ================================================================================================== log
parts.log = async (app, L) => {
    const {step, TY, PAY, short} = L; const c = await L.journal('log', {payments: PAY, subscriptionTypes: [TY.ind, TY.mem, TY.ins], sidebar: undefined, subscriptions: [{user: 'ac', type: 'K5 Individual'}]}, [['mg', 'manager'], ['r1', 'reader'], ['r2', 'reader'], ['ac', 'reader']]);
    const S = await L.session(null, c); const seen = (f) => ({url: f.url, server: f.server || [], form: f.forms && f.forms[0] && f.forms[0].action});
    try {
        await step('log', async () => {
            const o = {}; await S.as(c.u('r1'), c); o['my, first on a new journal'] = seen(await S.at(c, '/user/subscriptions', 'r1-my')); o['my, again'] = seen(await S.at(c, '/user/subscriptions', 'r1-my-2')); o['pressed'] = seen(await S.press(S.newInd, 'r1-page')); o['reloaded'] = seen(await S.reload('r1-page-reload')); await S.pick('K5 Member'); o['refused Save'] = seen(await S.press(S.submit, 'r1-refused')); await S.form.locator('[name="membership"]').fill('A'); o['Save'] = seen(await S.press(S.submit, 'r1-saved'));
            await S.at(c, '/user/subscriptions', 'r1-my-3'); o.institutional = seen(await S.press(S.newInst, 'r1-inst')); o['refused Continue'] = seen(await S.press(S.submit, 'r1-inst-refused')); for (const u of ['r2', 'mg']) { await S.as(c.u(u), c); o[`${u} my`] = seen(await S.at(c, '/user/subscriptions', `${u}-my`)); o[`${u} address`] = seen(await S.at(c, '/user/purchaseSubscription/individual', `${u}-page`)); }
            await S.as(c.u('ac'), c); await S.at(c, '/user/subscriptions', 'ac-my'); o['existing subscription'] = seen(await S.press(S.btn(S.ind, 'Purchase'), 'ac-page')); return o;
        }, S);
    } finally { await S.close(); }
};

// ================================================================================================== cache
parts.cache = async (app, L) => {
    const {step, TY, PAY} = L; const people = [['r1', 'reader'], ['r2', 'reader']]; const spec = {payments: PAY, subscriptionTypes: [TY.ind, TY.ins], subscriptions: [{user: 'r2', type: 'K5 Individual'}]};
    const A = await L.journal('ca', spec, people); const B = await L.journal('cb', spec, people); const S = await L.session(null, A); const {page} = S; const seen = (f) => ({url: f.url, n: (f.server || []).length, server: [...new Set((f.server || []).map((x) => x.replace(/^\S+ :: /, '').slice(0, 170)))]});
    try {
        await step('cache', async () => {
            const o = {}; await S.as(A.u('r1'), A); o['A before, home (the block)'] = seen(await S.at(A, '', 'a-before-home')); o['A before, home again'] = seen(await S.at(A, '', 'a-before-home-2')); o['A before'] = seen(await S.at(A, '/user/subscriptions', 'a-before'));
            await S.as('admin', A); await S.go(app.url('/index.php/index/en/admin')); await page.getByRole('link', {name: 'Delete Template Cache'}).or(page.getByRole('button', {name: 'Delete Template Cache'})).first().click(); await L.sleep(500); await S.snap('asked'); const ok = page.getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) await ok.first().click(); await L.sleep(2000); await idle(page).catch(() => {}); await S.snap('emptied'); o.asked = S.dialogs.slice(-1);
            await S.as(A.u('r1'), A); o['A after, home'] = seen(await S.at(A, '', 'a-home')); o['A after, first'] = seen(await S.at(A, '/user/subscriptions', 'a-1')); o['A after, second'] = seen(await S.at(A, '/user/subscriptions', 'a-2')); await S.as(A.u('r2'), A); o['A after, a subscriber'] = seen(await S.at(A, '/user/subscriptions', 'a-3'));
            await S.as(B.u('r1'), B); o['B, a new journal, home'] = seen(await S.at(B, '', 'b-home')); o['B, a new journal, first'] = seen(await S.at(B, '/user/subscriptions', 'b-1')); o['B, individual page'] = seen(await S.at(B, '/user/purchaseSubscription/individual', 'b-2')); return o;
        }, S);
    } finally { await S.close(); }
};

// ================================================================================================== absence {OMP OPS}
parts.absence = async (app, L) => {
    const c = {path: app.contextPath}; const S = await L.session(null, c); const {page} = S;
    try {
        await L.step('absence', async () => {
            const o = {}; for (const u of [null, 'reader.rosa', 'manager.maya', 'admin']) { if (u) await S.as(u, c); else await S.out(); const k = u || 'visitor'; o[k] = {}; for (const x of ['/about/subscriptions', '/user/subscriptions', '/user/purchaseSubscription/individual', '/user/purchaseSubscription/institutional']) { const f = await S.at(c, x, `${k.replace('.', '')}${x.replace(/\//g, '-')}`); o[k][x] = [f.chain[f.chain.length - 1], f.text]; } const h = await S.at(c, '', `${k.replace('.', '')}-home`); o[k].home = {block: h.block, header: await page.locator('#navigationPrimary a, #navigationUser a').allTextContents().then((a) => a.map((x) => x.trim()))}; }
            await S.as('manager.maya', c); await S.go(S.url(c, '/management/settings/website#appearance/appearance-setup')); await L.sleep(800); await S.snap('sidebar'); o.sidebar = await page.locator('input[name="sidebar"]').evaluateAll((e) => e.map((x) => (x.closest('label') || x.parentElement).innerText.replace(/\s+/g, ' ').trim().split(' Increase')[0])); return o;
        }, S);
    } finally { await S.close(); }
};

const PARTS = (process.env.PART || '').split(',').filter(Boolean);
for (const p of PARTS) if (!parts[p]) throw new Error(`PART= one or more of ${Object.keys(parts).join(', ')}`);
if (!PARTS.length) throw new Error(`PART= one or more of ${Object.keys(parts).join(', ')}`);
if (PARTS.includes('cache') && !process.env.NOLOCK) throw new Error('PART=cache runs alone, NOLOCK=1, under bin/app-lock.sh exclusive ojs (see the header)');
forEachApp(async (app) => {
    appName = app.name; await take();
    try { for (const p of PARTS) { if ((app.name === 'ojs') === (p === 'absence')) { console.log(`[k5] ${p} is not for ${app.name}`); continue; } console.log(`[k5] === ${p} ${new Date().toISOString()}`); const L = make(app, p, screen); try { await parts[p](app, L); } catch (e) { L.fact('PART.FAILED', String(e.stack || e).slice(0, 900)); } } } finally { await give(); }
});
