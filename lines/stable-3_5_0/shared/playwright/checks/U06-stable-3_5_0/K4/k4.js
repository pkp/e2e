// U06 on stable-3_5_0, claim check, chunk K4: the emails, the links' landing and the dates. Spec: Actors "Edit the stored
// invitation email template", Rules 2, 4, 8, Side effects (but the removal bullet), Settings "Invitation lifetime" and
// "Invitation email template", Cross-feature "Invitation-link landing", "Emails management", "Languages", register A2,
// A7, A11, A16, A20, OPS1, retired A5 and A10, questions v4 and v8. Holds what main's kept scripts (Ks27, SW22, I28,
// H13D of shared/playwright/checks/U06/), run on this version, and K1's own (../K1/k1.js) leave open.
// Needs: ../K1/lib.js (the send wizard's steps), ../../U02-stable-3_5_0/K2/lib.js (the Register form), the root's
// shared/playwright/checks/issues/{invitation-wizard-typos,reviewer-link-dead-after-second-request}/lib.js.
//
// PART=… (default all but cleanup, in this order):
//   onsend    the invitation email whole: who it is from and to, how many, two roles, held roles, a Reviewer with the
//             reviewers' listing off and on, a name with "&"; the manager's inbox and tasks after an acceptance and a
//             decline; the deadline of an edited invitation
//   landing   both links after accepted, declined, cancelled, expired; "Login" and "Register" pressed, also with
//             registration closed; mangled links; the deadline passing while the wizard is open; declined twice
//   others    the other invitations through the same landing: an email change, an account validation (the +90 server),
//             the reviewer's one-click link {OJS OMP}
//   dates     A16: past start dates on invitations sent two days ago (the row's dates moved back), a future one before
//             and on its day
//   langs     v8, A20: French and English journals, both screen languages; the manager named in one language
//   emails    v4, OPS1: Manage Emails per permission level, the searches, the full list, with and without ORCID; the
//             stored template edited; what the compose step then holds and sends
//   copy      A7: "a {role}", the masthead confirmation and its email, the Activity Log, the hidden Tab stops
//   unlisted  A11: which roles the masthead lists; an Author who chose "Appear"; "Consider role in masthead list"
//   lifetime  Administration › System Information and Site Settings read for the invitation lifetime
//   drafts    A2: the drafts a wizard left before its send, or taken Back to Search for another person, leaves behind
//   cleanup   A2, the daily cleanup: ONLY on a dataset fleet (it runs the scheduled task, which removes every draft and
//             every expired invitation of the install)
//
// Run (per app; twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U06-stable-3_5_0 PROBE_AGENT=ccK4 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U06-stable-3_5_0/K4/k4.js
// cleanup: PKP_E2E_DATASET=4 PROBE_FEATURE=U06d-stable-3_5_0 PROBE_NOTES_FEATURE=U06-stable-3_5_0 PART=cleanup in front.
// Facts: k4-<part>-<run>-<app>.json; snapshots <part>-<label>-<run>-<app>.json. Records, asserts nothing.
const path = require('path');
const {forEachApp, launch, signIn, signOut, record, idle, tag, sql, cli, drainJobs, serverLog} = require('../../../probe');
const L = require('../K1/lib.js');
const {T, flat, rel, sleep, today, invTable, usersTable, rowsOf, newRow, snap, access, wiz, dialogOf, open, press, search, fillRow, toCompose, invite, land, rowMenu, editInvitation} = L;

const HERE = path.resolve(__dirname, '../../../../..');
const ROOT = path.resolve(HERE, '../..');
// The page objects of the version driven: without PKP_E2E_LINE this script drives `main` (shared/playwright/checks/U06/I1229/).
const LINE = /^stable/.test(process.env.PKP_E2E_LINE || '') ? HERE : ROOT;
const page_ = (f) => require(path.join(LINE, 'shared/playwright/pages', f));
const issue = (f) => require(path.join(ROOT, 'shared/playwright/checks/issues', f, 'lib.js'));
const ACR = {ojs: 'OJS', omp: 'OMP', ops: 'OPS'};
const ROLE = {ojs: 'Copyeditor', omp: 'Copyeditor', ops: 'Moderator'};
const ROLE2 = {ojs: 'Proofreader', omp: 'Proofreader', ops: 'Editorial Board Member'};
const SUB = {ojs: 'Section editor', omp: 'Series editor', ops: 'Moderator'};
const REVIEWER = {ojs: 'Reviewer', omp: 'External Reviewer', ops: null};
const APPEAR = 'Appear on the masthead', HIDE = 'Does not appear on the masthead';
const INVITATION = 'User Invited to Role Notification';
const day = (n) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
const lastButton = async (page) => { await page.locator('main button').last().click(); await sleep(700); await idle(page); };
const lines = (s) => String(s || '').split('\n').filter(Boolean);

/** An email whole: headers, the text line by line, the links. */
async function mail(app, to, marker) {
    const hit = await app.mail.find({to, contains: marker, timeoutMs: T});
    const m = await app.mail.fullMessage(hit.ID);
    const grab = (op) => { const x = (m.HTML || '').match(new RegExp(`href=['"]([^'"]*/invitation/${op}\\?[^'"]+)['"]`, 'i')); return x ? x[1].replace(/&amp;/g, '&') : null; };
    const text = lines((m.Text || '').replace(/\r/g, '').replace(/key=\S+/g, 'key=…')).map((l) => l.trim()).filter(Boolean);
    return {from: m.From, replyTo: m.ReplyTo, to: m.To, cc: m.Cc, bcc: m.Bcc, subject: m.Subject, text, accept: grab('accept'), decline: grab('decline')};
}
const shown = (m) => ({...m, accept: m.accept && rel(m.accept), decline: m.decline && rel(m.decline)});
const inbox = async (app, to) => ((await app.mail._search({to})).messages || []).map((m) => m.Subject).sort();
const composeBody = (page) => page.evaluate(() => { const e = window.tinymce.get().find((x) => x.initialized && x.getContent()); return e ? e.getContent({format: 'text'}) : null; });

/** One invitation with any number of role rows. */
async function send(page, ctx, {to, given, family, rows, marker, loc = '', name}) {
    await open(page, ctx, loc);
    await search(page, to);
    if (given) await page.locator('input[name^="givenName"]').first().fill(given);
    if (family) await page.locator('input[name^="familyName"]').first().fill(family);
    for (let i = 0; i < rows.length; i++) {
        if (i) await press(page, 'Add Another Role');
        await fillRow(page, rows[i], i);
    }
    if (name) await snap(page, `${name}-details`);
    await toCompose(page);
    if (name) await snap(page, `${name}-compose`);
    return invite(page, marker);
}
/** The accept link of somebody with an account, accepted. */
async function acceptMember(page, app, link, name) {
    await page.goto(link);
    const b = page.getByRole('button', {name: new RegExp(`^Accept And Continue to ${ACR[app.name]}`)});
    await b.waitFor({timeout: T});
    await idle(page);
    const before = await snap(page, `${name}-review`);
    await b.click();
    await page.getByRole('dialog').last().waitFor({timeout: T});
    await snap(page, `${name}-accepted`);
    return {review: flat(before.text.main, 700), dialog: await dialogOf(page)};
}
/** A newcomer's accept link walked to the review step. */
async function newcomer(page, link, username) {
    await page.goto(link);
    await page.locator('input[name="username"]').waitFor({timeout: T});
    await idle(page);
    await sleep(500);
    await page.locator('input[name="username"]').fill(username);
    await page.locator('input[name="password"]').fill(username + username);
    await page.locator('main input[type="checkbox"]').first().check();
    await lastButton(page);
    await page.locator('select[name="userCountry"]').waitFor({timeout: T});
    await idle(page);
    const g = page.locator('input[name^="givenName"]').first();
    if (!(await g.inputValue())) await g.fill('Nova');
    await page.locator('select[name="userCountry"]').selectOption('CA');
}
const row = async (page, ctx, email) => { await access(page, ctx); return (await rowsOf(usersTable(page))).filter((r) => r.includes(email)); };
async function editRows(page, ctx, email, name) {
    await access(page, ctx);
    await rowMenu(page, usersTable(page).locator('tbody tr').filter({hasText: email}).first(), /^Edit$/);
    await page.waitForURL(/management\/settings\/user\/\d+/, {timeout: T});
    await page.locator('main tbody tr').first().waitFor({timeout: T});
    await idle(page);
    if (name) await snap(page, name);
    return (await wiz(page)).rows;
}
async function about(page, ctx, name) {
    await page.goto(`/index.php/${ctx}/about/editorialMasthead`);
    await idle(page);
    return flat((await snap(page, name)).text.main, 900);
}
async function masthead(page, ctx, fn, name) {
    const w = new (page_('AppearancePages.js').WebsiteSettings)(page, ctx);
    await w.goto();
    const form = await w.open('appearance-masthead');
    await fn(form);
    const answered = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await form.saveButton.click();
    const r = await answered;
    await idle(page);
    await snap(page, name);
    return r.status();
}

const PARTS = {
    async onsend(app, F, S, t) {
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, givenName: 'Mona', familyName: 'Manager', roles: ['manager']},
            {username: `mem${t}`, givenName: 'Mira', familyName: 'Member', roles: ['author', 'reader', ...(REVIEWER[app.name] ? ['externalReviewer'] : [])], masthead: {reader: false}}]});
        const p = await S.page();
        const v = await S.page('visitor');
        await signIn(p, `mgr${t}`);
        const mem = `mem${t}@mail.test`, mgr = `mgr${t}@mail.test`;
        const M = {};
        const tasks = async () => { await access(p, t); return {pending: await rowsOf(invTable(p)).catch(() => []), inbox: await inbox(app, mgr), header: flat(await p.locator('header, [role="banner"]').first().innerText(), 120), rows: Number(sql(app, `select count(*) from notifications n join users u on u.user_id = n.user_id where u.username = 'mgr${t}'`))}; };
        await S.step('member', async () => {
            F.managerBefore = await tasks();
            await open(p, t);
            await search(p, mem);
            await fillRow(p, {role: ROLE[app.name], masthead: APPEAR}, 0);
            await press(p, 'Add Another Role');
            await fillRow(p, {role: ROLE2[app.name], date: day(60), masthead: HIDE}, 1);
            await snap(p, 'onsend-member-details');
            await toCompose(p);
            const s = await snap(p, 'onsend-member-compose');
            F.compose = {body: await composeBody(p), subject: await p.locator('input[name="subject"]').inputValue(), main: flat(s.text.main, 700)};
            F.sentDialog = await invite(p, `Mem${t}`);
            M.mem = await mail(app, mem, `Mem${t}`);
            F.member = {...shown(M.mem), count: (await inbox(app, mem)).length};
        });
        await S.step('newcomer', async () => {
            const to = `amp${t}@mail.test`;
            await send(p, t, {to, given: 'Ann & Co', family: 'O\'Neil', rows: [{role: 'Author', masthead: APPEAR}, {role: 'Reader', masthead: HIDE}], marker: `Amp${t}`});
            M.amp = await mail(app, to, `Amp${t}`);
            F.newcomer = {...shown(M.amp), count: (await inbox(app, to)).length};
        });
        if (REVIEWER[app.name]) for (const k of ['off', 'on']) await S.step(`reviewer-${k}`, async () => {
            if (k === 'on') F.reviewersSaved = await masthead(p, t, (f) => f.reviewersBox.check(), 'onsend-reviewers-on');
            const to = `rev${k}${t}@mail.test`;
            await send(p, t, {to, rows: [{role: REVIEWER[app.name], masthead: null}], marker: `Rev${k}${t}`, name: `onsend-reviewer-${k}`});
            F[`reviewer-${k}`] = (await mail(app, to, `Rev${k}${t}`)).text;
        });
        await S.step('accept', async () => {
            await signOut(v).catch(() => {});
            F.accepted = await acceptMember(v, app, M.mem.accept, 'onsend-accept');
            F.memberRow = await row(p, t, mem);
            F.managerAfterAccept = await tasks();
            F.memberInbox = await inbox(app, mem);
        });
        await S.step('decline', async () => {
            await v.goto(M.amp.decline);
            await v.getByRole('button', {name: 'Confirm Decline Invitation'}).click();
            await v.waitForURL(/\/login/, {timeout: T, waitUntil: 'commit'}).catch(() => {});
            await idle(v);
            F.managerAfterDecline = await tasks();
            F.newcomerInbox = await inbox(app, `amp${t}@mail.test`);
        });
        await S.step('later', async () => {
            await send(p, t, {to: mem, rows: [{role: 'Editorial Board Member', masthead: APPEAR}], marker: `Later${t}`}).catch(async () => { // OPS: held already
                await send(p, t, {to: mem, rows: [{role: 'Preprint Server manager', masthead: APPEAR}], marker: `Later${t}`});
            });
            F.later = (await mail(app, mem, `Later${t}`)).text;
        });
        await S.step('deadline', async () => {
            const to = `ddl${t}@mail.test`;
            const read = () => lines(sql(app, `select invitation_id, status, created_at, updated_at, expiry_date from invitations where email = '${to}' order by invitation_id`));
            await send(p, t, {to, given: 'Dee', rows: [{role: 'Author', masthead: HIDE}], marker: `Dl1${t}`});
            sql(app, `update invitations set created_at = created_at - interval '2 days', updated_at = updated_at - interval '2 days', expiry_date = expiry_date - interval '2 days' where email = '${to}'`);
            const o = F.deadline = {first: read()};
            await editInvitation(p, t, to);
            await toCompose(p);
            await invite(p, `Dl2${t}`);
            o.edited = read();
        });
    },

    async landing(app, F, S, t) {
        const C = `${t}c`;
        const users = [{username: `mgr${t}`, roles: ['manager']}, {username: `mem${t}`, givenName: 'Mira', familyName: 'Member', roles: ['author']}];
        await app.api.createContext({tag: t, users});
        await app.api.createContext({tag: C, users: users.slice(0, 1)});
        const p = await S.page();
        const v = await S.page('visitor');
        await signIn(p, `mgr${t}`);
        const M = {};
        const get = async (k, ctx = t, to = `${k}${t}@mail.test`) => { await send(p, ctx, {to, ...(k === 'mem' ? {} : {given: 'Nova', family: k}), rows: [{role: ROLE[app.name], masthead: APPEAR}], marker: `L${k}${t}`}); M[k] = await mail(app, to, `L${k}${t}`); };
        const both = async (b, k, name = k) => ({accept: await land(b, M[k].accept, `landing-${name}-accept`), decline: await land(b, M[k].decline, `landing-${name}-decline`)});
        const pressed = async (b, link, label, name) => {
            await b.goto(link);
            await idle(b);
            await b.locator('main').getByRole('link', {name: label, exact: true}).click();
            await b.waitForLoadState('load');
            await idle(b);
            const s = await snap(b, name);
            return {url: rel(s.url), title: s.title, text: flat(s.text.main, 200)};
        };
        await S.step('send', async () => { for (const k of ['mem', 'dec', 'can', 'exp', 'pen', 'mid', 'rev', 'two']) await get(k); });
        await S.step('settle', async () => {
            await signOut(v).catch(() => {});
            F.accept = await acceptMember(v, app, M.mem.accept, 'landing-member');
            await v.goto(M.dec.decline);
            await v.getByRole('button', {name: 'Confirm Decline Invitation'}).click();
            await v.waitForURL(/\/login/, {timeout: T, waitUntil: 'commit'});
            await idle(v);
            await access(p, t);
            await rowMenu(p, invTable(p).locator('tbody tr').filter({hasText: `can${t}@`}), 'Cancel Invite').catch(async () => {
                await p.locator('main').getByRole('button', {name: /^Next/}).first().click();
                await sleep(1200);
                await idle(p);
                await rowMenu(p, invTable(p).locator('tbody tr').filter({hasText: `can${t}@`}), 'Cancel Invite');
            });
            await p.getByRole('dialog').last().getByRole('button', {name: 'Cancel Invitation', exact: true}).click();
            await sleep(1500);
            await idle(p);
            sql(app, `update invitations set expiry_date = now() at time zone 'utc' - interval '1 hour' where email = 'exp${t}@mail.test'`);
        });
        for (const k of ['mem', 'dec', 'can', 'exp']) await S.step(`links-${k}`, async () => { F[k] = await both(v, k); });
        await S.step('page', async () => {
            await v.goto(M.dec.accept);
            await idle(v);
            F.page = {text: flat(await v.locator('main').innerText(), 500), links: await v.locator('main a').evaluateAll((a) => a.map((x) => `${x.innerText.trim()} → ${x.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`))};
            F.login = await pressed(v, M.dec.accept, 'Login', 'landing-press-login');
            F.register = await pressed(v, M.dec.accept, 'Register', 'landing-press-register');
        });
        await S.step('signedIn', async () => {
            F.signedInManager = await both(p, 'exp', 'signed-in-exp');
            F.signedInLogin = await pressed(p, M.exp.accept, 'Login', 'landing-signed-in-login');
            F.signedInRegister = await pressed(p, M.exp.accept, 'Register', 'landing-signed-in-register');
        });
        await S.step('closed', async () => {
            await get('clo', C);
            sql(app, `update invitations set expiry_date = now() at time zone 'utc' - interval '1 hour' where email = 'clo${t}@mail.test'`);
            const {RolesTab, SiteAccessTab} = page_('RolesConfigurationPages.js');
            const site = new SiteAccessTab(p, C);
            await site.goto();
            await site.panel.locator('input[name="disableUserReg"][value="true"]').check();
            F.closedSave = flat(String(await site.save().catch((e) => e.message)), 200);
            await snap(p, 'landing-registration-closed');
            F.closedSetting = sql(app, `select setting_value from ${app.contextTables.settings} s join ${app.contextTables.table} c on c.${app.contextTables.id} = s.${app.contextTables.id} where c.path = '${C}' and setting_name = 'disableUserReg'`);
            F.closed = {page: await land(v, M.clo.accept, 'landing-closed'), register: await pressed(v, M.clo.accept, 'Register', 'landing-closed-register')};
        });
        await S.step('mangled', async () => {
            const o = F.mangled = {};
            const a = M.pen.accept, key = a.match(/key=([^&]+)/)[1], id = a.match(/id=(\d+)/)[1], base = a.replace(/\?.*/, ''), other = M.mid.accept.match(/id=(\d+)/)[1];
            o.sample = {url: rel(a), keyLength: key.length};
            const swap = (k) => (k[0] === 'A' ? 'B' : 'A') + k.slice(1);
            const tries = {oneCharacterChanged: `${base}?id=${id}&key=${swap(key)}`, keyCut: `${base}?id=${id}&key=${key.slice(0, -2)}`, keyEmpty: `${base}?id=${id}&key=`, keyGone: `${base}?id=${id}`, cutAfterId: `${base}?id=`, cutAtQuestionMark: `${base}?`,
                idGone: `${base}?key=${key}`, idWord: `${base}?id=abc&key=${key}`, idOther: `${base}?id=${other}&key=${key}`, idUnknown: `${base}?id=99999999&key=${key}`, entity: `${base}?id=${id}&amp;key=${key}`, trailingDot: `${a}.`, trailingBracket: `${a}>`, cutBeforeAccept: base.replace(/\/accept$/, '')};
            const log = serverLog(app);
            for (const [k, u] of Object.entries(tries)) {
                const from = log.mark();
                o[k] = await land(v, u, `landing-mangled-${k}`);
                o[k].log = log.since(from, {only: `/${t}/`}).map((l) => flat(l, 260)).slice(0, 4);
            }
            o.declineKeyChanged = await land(v, M.pen.decline.replace(key, swap(key)), 'landing-mangled-decline-key');
            o.declineKeyGone = await land(v, `${base.replace(/accept$/, 'decline')}?id=${id}`, 'landing-mangled-decline-gone');
            o.control = await land(v, a, 'landing-mangled-control');
        });
        await S.step('deadlinePasses', async () => {
            const o = F.deadlinePasses = {};
            const expire = (k) => sql(app, `update invitations set expiry_date = now() at time zone 'utc' - interval '1 hour' where email = '${k}${t}@mail.test'`);
            await newcomer(v, M.mid.accept, `mid${t}`);
            expire('mid');
            await lastButton(v);
            await sleep(1500);
            await snap(v, 'landing-expired-on-details');
            o.onDetails = {dialog: await dialogOf(v), wiz: (await wiz(v)).step, errors: (await wiz(v)).errors};
            await newcomer(v, M.rev.accept, `rev${t}`);
            await lastButton(v);
            await v.getByRole('button', {name: /^Accept And Continue/}).waitFor({timeout: T});
            expire('rev');
            await v.getByRole('button', {name: /^Accept And Continue/}).click();
            await sleep(2500);
            await idle(v);
            await snap(v, 'landing-expired-on-review');
            o.onReview = {dialog: await dialogOf(v), step: (await wiz(v)).step};
            o.accounts = sql(app, `select count(*) from users where username in ('mid${t}', 'rev${t}')`);
        });
        await S.step('declinedTwice', async () => {
            const w = await S.page('second');
            await v.goto(M.two.decline);
            await w.goto(M.two.decline);
            const go = async (b, name) => { await b.getByRole('button', {name: 'Confirm Decline Invitation'}).click(); await sleep(1500); await b.waitForLoadState('load'); await idle(b); const s = await snap(b, name); return {url: rel(s.url), title: s.title, main: flat(s.text.main, 200)}; };
            F.declinedTwice = {first: await go(v, 'landing-declined-first'), second: await go(w, 'landing-declined-second')};
            await w.goBack().catch(() => {});
            await idle(w);
            F.declinedTwice.back = {url: rel(w.url()), main: flat(await w.locator('body').innerText(), 200)};
        });
    },

    async others(app, F, S, t) {
        await app.api.createContext({tag: t, context: {contactName: 'Ursula Contact', contactEmail: `con${t}@mail.test`}, supportName: 'Sue Support', supportEmail: `sup${t}@mail.test`,
            ...(app.name === 'ojs' ? {sections: [{abbrev: 'ART', title: 'Articles'}]} : {}), ...(app.name === 'ops' ? {} : {review: {reviewerAccessKeysEnabled: true}}),
            users: [{username: `mgr${t}`, roles: ['manager']}, {username: `aut${t}`, givenName: 'Una', familyName: 'Mover', roles: ['author']}, ...(app.name === 'ops' ? [] : [{username: `rev${t}`, givenName: 'Rita', familyName: 'Reviewer', roles: ['externalReviewer']}])]});
        const p = await S.page();
        const v = await S.page('visitor');
        const tried = async (link, k) => ({changed: await land(v, link.replace(/key=(.)/, (m, c) => `key=${c === 'A' ? 'B' : 'A'}`), `others-${k}-changed`)});
        await S.step('email', async () => {
            const o = F.email = {};
            await signIn(p, `aut${t}`, {contextPath: t});
            const form = p.locator('form#contactForm');
            await p.goto(`/index.php/${t}/user/profile/contact`);
            await form.waitFor({state: 'visible', timeout: T});
            await idle(p);
            await form.locator('[name="country"]').selectOption('CA');
            await form.locator('[name="email"]').fill(`new${t}@mail.test`);
            await form.getByRole('button', {name: 'Save', exact: true}).click();
            await sleep(1500);
            await idle(p);
            let m = null;
            for (const to of [`aut${t}@mail.test`, `new${t}@mail.test`]) { const s = await app.mail.find({to, contains: 'invitation/accept', timeoutMs: 8000}).catch(() => null); if (s) { o.mailedTo = to; m = await mail(app, to, 'invitation/accept'); break; } }
            o.mail = m && shown(m);
            o.mangled = await tried(m.accept, 'email');
            o.accept = await land(v, m.accept, 'others-email-accept');
            const go = v.locator('main').getByRole('button').or(v.locator('main').getByRole('link')).filter({hasText: /confirm|accept|update|login/i});
            o.offers = (await go.allInnerTexts()).map((x) => flat(x));
            o.stored = sql(app, `select email from users where username = 'aut${t}'`);
            o.again = await land(v, m.accept, 'others-email-again');
            o.declineAfter = await land(v, m.decline, 'others-email-decline-after');
        });
        await S.step('validation', async () => {
            const R = require(path.join(HERE, 'shared/playwright/checks/U02-stable-3_5_0/K2/lib.js'));
            const o = F.validation = {}, VO = app.variant('validation'), since = new Date();
            const who = {username: `reg${t}`, password: `reg${t}reg${t}`.slice(0, 32), email: `reg${t}@mail.test`, given: 'Reg', family: 'Istered'};
            const w = await S.page('registrant');
            await w.goto(`${VO}/index.php/${t}/user/register`);
            await R.fill(w, who);
            o.press = await R.press(w);
            await app.mail.find({to: who.email, since, contains: 'invitation/accept', timeoutMs: T});
            const m = await mail(app, who.email, 'invitation/accept');
            o.mail = shown(m);
            o.mangled = await tried(m.accept, 'validation');
            o.accept = await land(v, m.accept, 'others-validation-accept');
            const b = v.locator('main, .pkp_structure_main').first().getByText('Activate Account', {exact: true}).last();
            if (await b.count()) { await b.click(); await sleep(1500); await idle(v); const s = await snap(v, 'others-validation-activated'); o.activated = {url: rel(s.url), text: flat(s.text.main, 200)}; }
            o.again = await land(v, m.accept, 'others-validation-again');
        });
        if (app.name !== 'ops') await S.step('oneclick', async () => {
            const R = issue('reviewer-link-dead-after-second-request');
            const o = F.oneclick = {}, since = new Date();
            const sub = await app.api.createSubmission({tag: `${t}r`, context: t, submitter: `aut${t}`, title: `K4 Review ${t}`, abstract: 'Abstract.', decisions: ['sendExternalReview']});
            await signIn(p, `mgr${t}`);
            o.added = await R.addReviewer(p, await R.openWorkflow(p, {...app, contextPath: t}, sub.submissionId), 'Rita Reviewer');
            const ms = await R.mailsTo(app, `rev${t}@mail.test`, since);
            const link = ms[0].link;
            o.mail = {subject: ms[0].subject, link: rel(link)};
            o.mangled = await tried(link, 'oneclick');
            await signOut(v).catch(() => {});
            o.opened = await land(v, link, 'others-oneclick-opened');
            const w = await S.page('later');
            o.again = await land(w, link, 'others-oneclick-again');
            sql(app, `update invitations set expiry_date = now() at time zone 'utc' - interval '1 hour' where invitation_id = ${link.match(/id=(\d+)/)[1]}`);
            const x = await S.page('expired');
            o.expired = await land(x, link, 'others-oneclick-expired');
        });
    },

    async dates(app, F, S, t) {
        const sub = SUB[app.name];
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, ...['pa', 'se', 'to', 'fu', 'hi'].map((k) => ({username: `${k}${t}`, givenName: `Name${k}`, familyName: 'Dated', roles: ['reader']}))]});
        const p = await S.page();
        const v = await S.page('visitor');
        await signIn(p, `mgr${t}`);
        F.today = today();
        F.clock = sql(app, 'select now()');
        const D = {pa: '2026-10-01', se: day(-2), to: today(), fu: day(60), hi: today()};
        for (const k of Object.keys(D)) await S.step(k, async () => {
            const o = F[k] = {typed: D[k]}, to = `${k}${t}@mail.test`;
            await send(p, t, {to, rows: [{role: sub, date: D[k], masthead: k === 'hi' ? HIDE : APPEAR}], marker: `D${k}${t}`});
            const m = await mail(app, to, `D${k}${t}`);
            o.mail = m.text.filter((l) => /Starting from/.test(l));
            const where = `where type = 'userRoleAssignment' and user_id = (select user_id from users where username = '${k}${t}')`;
            const stored = () => sql(app, `select status, created_at, updated_at, expiry_date from invitations ${where}`);
            // sent two days ago: the invitation's own dates moved back, which no screen does
            if (!['fu', 'hi'].includes(k)) sql(app, `update invitations set created_at = created_at - interval '2 days', updated_at = updated_at - interval '2 days', expiry_date = expiry_date - interval '2 days' ${where}`);
            o.stored = stored();
            await access(p, t);
            o.pendingRow = (await rowsOf(invTable(p))).filter((r) => r.includes(to));
            await signOut(v).catch(() => {});
            const a = await acceptMember(v, app, m.accept, `dates-${k}`);
            o.review = a.review;
            o.dialog = a.dialog;
            await v.getByRole('button', {name: 'View All Submissions'}).click();
            await v.waitForLoadState('load');
            await idle(v);
            o.leads = rel(v.url());
            o.row = await row(p, t, to);
            o.edit = await editRows(p, t, to, `dates-${k}-edit`);
            o.stored2 = sql(app, `select g.role_id, uug.date_start, uug.date_end, uug.masthead from user_user_groups uug join user_groups g on g.user_group_id = uug.user_group_id where uug.user_id = (select user_id from users where username = '${k}${t}')`);
        });
        await S.step('masthead', async () => { F.masthead = await about(v, t, 'dates-masthead'); });
        await S.step('future', async () => {
            const o = F.future = {};
            const look = async (k) => {
                await signIn(v, `fu${t}`);
                const r = await v.goto(`/index.php/${t}/dashboard/editorial`);
                await idle(v);
                const s = await snap(v, `dates-future-${k}`);
                const e = {status: r.status(), url: rel(s.url), text: flat(s.text.main, 200)};
                await v.goto(`/index.php/${t}/user/profile/roles`).catch(() => {});
                await idle(v);
                return e;
            };
            o.before = await look('before');
            o.mastheadBefore = await about(v, t, 'dates-future-masthead-before');
            sql(app, `update user_user_groups set date_start = now() at time zone 'utc' - interval '1 day' where user_id = (select user_id from users where username = 'fu${t}') and date_start > now()`);
            o.onItsDay = await look('on-its-day');
            o.mastheadOnItsDay = await about(v, t, 'dates-future-masthead-on-its-day');
        });
    },

    async langs(app, F, S, t) {
        const E = `${t}e`, FRJ = `${t}f`;
        const name = {en: `English name ${t}`, fr_CA: `Nom francais ${t}`};
        const users = (x) => [{username: `mgr${x}`, givenName: 'Mona', familyName: 'Manager', roles: ['manager']}, {username: `mem${x}`, givenName: 'Mira', familyName: 'Member', roles: ['author']}];
        await app.api.createContext({tag: E, context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], name}, users: users(E)});
        await app.api.createContext({tag: FRJ, context: {supportedLocales: ['en', 'fr_CA'], primaryLocale: 'fr_CA', supportedFormLocales: ['fr_CA', 'en'], name}, users: users(FRJ)});
        const p = await S.page();
        const names = (u) => lines(sql(app, `select s.setting_name || ' ' || s.locale || ' ' || s.setting_value from user_settings s join users u on u.user_id = s.user_id where u.username = '${u}' and s.setting_name in ('givenName', 'familyName') order by 1`));
        F.managerNames = {[E]: names(`mgr${E}`), [FRJ]: names(`mgr${FRJ}`)};
        for (const [key, ctx, loc] of [['frJournalEnScreens', FRJ, '/en'], ['frJournalFrScreens', FRJ, '/fr_CA'], ['enJournalFrScreens', E, '/fr_CA'], ['enJournalEnScreens', E, '/en']]) for (const who of ['newcomer', 'member']) await S.step(`${key}-${who}`, async () => {
            await signIn(p, `mgr${ctx}`);
            const to = who === 'member' ? `mem${ctx}@mail.test` : `n${key.toLowerCase()}${t}@mail.test`;
            await open(p, ctx, '/en');
            await search(p, to);
            const id = await newRow(p).locator('select[name="userGroupId"] option').filter({hasText: new RegExp(`^\\s*${SUB[app.name]}\\s*$`)}).getAttribute('value').catch(() => null)
                || await newRow(p).locator('select[name="userGroupId"] option').nth(3).getAttribute('value');
            await open(p, ctx, loc);
            await p.locator('input[name="search"]').fill(to);
            await lastButton(p);
            await p.locator('select[name="userGroupId"]').first().waitFor({timeout: T});
            await idle(p);
            if (who === 'newcomer') for (const [l, val] of [['en', 'Nova'], ['fr_CA', 'Noemie']]) {
                const box = p.locator(`input[name="givenName-${l}"]`);
                if (!(await box.isVisible().catch(() => false))) await p.locator('main .pkpFormLocales button').first().click();
                await box.fill(val);
            }
            await newRow(p).locator('select[name="userGroupId"]').selectOption(id);
            await newRow(p).locator('input[name="dateStart"]').fill(today());
            await newRow(p).locator('select[name="masthead"]').selectOption({index: await newRow(p).locator('select[name="masthead"] option').count() - 2});
            await lastButton(p);
            // with the screens in French the email step arrives empty: no waiting for a text there
            const fr = loc === '/fr_CA';
            await p.locator('input[name="subject"]').waitFor({timeout: T});
            await p.waitForFunction(() => window.tinymce?.get()?.some((e) => e.initialized), null, {timeout: T});
            if (!fr) await p.waitForFunction(() => document.querySelector('input[name="subject"]')?.value && window.tinymce.get().some((e) => e.initialized && e.getContent()), null, {timeout: T});
            else await sleep(5000);
            await idle(p);
            await snap(p, `langs-${key}-${who}-compose`);
            const read = async () => ({subject: await p.locator('input[name="subject"]').inputValue(), body: flat(await composeBody(p), 300), buttons: (await wiz(p)).buttons});
            const o = F[`${key}-${who}`] = {arrives: await read()};
            if (fr && who === 'member') {
                await p.locator('main').getByRole('button', {name: 'anglais', exact: true}).click();
                await p.getByRole('dialog').getByRole('button', {name: 'Passer à anglais'}).click();
                await sleep(2500);
                await idle(p);
                await snap(p, `langs-${key}-${who}-switched`);
                o.switched = await read();
            }
            // on French screens the newcomer's goes out as the step stands, untouched
            const untouched = fr && who === 'newcomer';
            if (!untouched) await p.locator('input[name="subject"]').fill(`${(o.switched || o.arrives).subject} ${t}${key}${who}`);
            await lastButton(p);
            await sleep(1500);
            await idle(p);
            await snap(p, `langs-${key}-${who}-sent`);
            o.sent = await dialogOf(p);
            const m = await mail(app, to, untouched ? 'invitation/accept' : `${t}${key}${who}`);
            o.mailSubject = m.subject;
            Object.assign(o, {from: m.from, to: m.to, text: m.text});
        });
        await S.step('managerFrenchOnly', async () => {
            // the manager's account named in French alone (Profile › Identity holds a box per language)
            sql(app, `update user_settings set locale = 'fr_CA' where setting_name in ('givenName', 'familyName') and user_id = (select user_id from users where username = 'mgr${E}')`);
            const o = F.managerFrenchOnly = {names: names(`mgr${E}`)};
            await signIn(p, `mgr${E}`);
            const to = `mf${t}@mail.test`;
            await send(p, E, {to, loc: '/en', rows: [{role: 'Author', masthead: HIDE}], marker: `Mf${t}`});
            const m = await mail(app, to, `Mf${t}`);
            Object.assign(o, {from: m.from, start: m.text.slice(0, 5)});
        });
    },

    async emails(app, F, S, t) {
        const levels = {ojs: ['manager', 'productionEditor', 'editor', 'guestEditor', 'sectionEditor', 'copyeditor', 'externalReviewer', 'author', 'reader', 'subscriptionManager'], omp: ['manager', 'productionEditor', 'editor', 'sectionEditor', 'copyeditor', 'externalReviewer', 'author', 'reader'], ops: ['manager', 'sectionEditor', 'editorialBoardMember', 'author', 'reader']}[app.name];
        await app.api.createContext({tag: t, orcid: {}, users: levels.map((r) => ({username: `${r.toLowerCase().slice(0, 8)}${t}`, roles: [r]}))});
        await app.api.createContext({tag: `${t}n`, users: [{username: `manager${t}`, roles: ['manager']}]});
        const user = (r) => `${r.toLowerCase().slice(0, 8)}${t}`;
        const p = await S.page();
        const {ManageEmailsPage} = page_('EmailsPages.js');
        F.levels = {};
        for (const r of ['admin', ...levels, 'signed out']) await S.step(`level-${r}`, async () => {
            const b = r === 'signed out' ? await S.page('visitor') : p;
            if (r !== 'signed out') await signIn(b, r === 'admin' ? 'admin' : user(r));
            const o = F.levels[r] = await land(b, `/index.php/${t}/management/settings/manageEmails`, `emails-level-${r.replace(' ', '-')}`);
            const m = new ManageEmailsPage(b, t);
            if (await m.searchBox().count()) { await m.search(INVITATION); await sleep(700); o.rows = await m.rowsRead(); o.noItems = await m.noItems().isVisible(); }
        });
        const NAMES = [INVITATION, 'User Role Ended Notification', 'User Role Masthead Visibility Update Notification', 'Change Email Address Invitation', 'Submission Saved for Later', 'Submission Needs Editor', 'ORCID', 'orcidRequestAuthorAuthorization', 'orcidCollectAuthorId', 'orcidRequestUpdateScope'];
        await signIn(p, user('manager'));
        const m = new ManageEmailsPage(p, t);
        await S.step('via', async () => {
            const w = new (page_('EmailsPages.js').WorkflowEmailsSettingsPage)(p, t);
            await w.goto();
            await snap(p, 'emails-workflow-tab');
            await w.openManageEmails();
            F.via = rel(p.url());
        });
        await S.step('searches', async () => {
            F.searches = {};
            await m.goto();
            for (const n of NAMES) { await m.search(n); await sleep(700); await idle(p); F.searches[n] = {rows: (await m.rowsRead()).map((r) => `${r.name} [${r.buttons}]`), noItems: await m.noItems().isVisible()}; await snap(p, `emails-search-${n.replace(/\W+/g, '-')}`); }
        });
        await S.step('lists', async () => {
            for (const [k, ctx] of [['orcidOn', t], ['orcidOff', `${t}n`]]) { const x = new ManageEmailsPage(p, ctx); await x.goto(); await idle(p); await snap(p, `emails-list-${k}`); F[k] = await x.rowNames(); }
        });
        const compose = async (key) => {
            await open(p, t);
            await search(p, `c${key.toLowerCase()}${t}@mail.test`);
            await fillRow(p, {role: 'Author'});
            await toCompose(p);
            const finder = p.locator('main').getByRole('list', {name: 'Search Results'}).getByRole('button');
            const o = {subject: await p.locator('input[name="subject"]').inputValue(), body: flat(await composeBody(p), 400), templates: (await finder.allInnerTexts()).map((x) => flat(x, 120))};
            await snap(p, `emails-compose-${key}`);
            return o;
        };
        await S.step('default', async () => { F.default = await compose('Default'); });
        if (app.name !== 'ops') await S.step('stored', async () => {
            const o = F.stored = {};
            for (const n of [INVITATION, 'User Role Ended Notification', 'User Role Masthead Visibility Update Notification']) {
                await m.goto();
                // main's OMP lists the masthead email, but "Edit" fails: no stored template (U06 OMP1)
                const w = await m.openEmail(n).catch((e) => ({failed: flat(e.message, 200)}));
                if (w.failed) { o[n] = {failed: w.failed}; await snap(p, 'emails-window-failed'); continue; }
                const s = await snap(p, `emails-window-${n.replace(/\W+/g, '-')}`);
                o[n] = {kind: w.kind, text: flat(s.text.dialog, 500), rows: w.kind === 'several' ? await m.templateRowsRead(w.window) : null};
                await m.closeWindow(w.window).catch(() => {});
            }
            await m.goto();
            let w = await m.openEmail(INVITATION);
            const form = w.kind === 'several' ? await m.openTemplate(w.window, INVITATION) : w.window;
            await m.subjectBox('en').fill(`Stored subject ${t}`);
            await m.typeBody(`Stored words ${t}. `, {keep: true});
            await snap(p, 'emails-edited');
            await m.save(form);
            o.afterEdit = await compose('Edited');
            await invite(p, `${o.afterEdit.subject}`);
            o.mail = shown(await mail(app, `cedited${t}@mail.test`, t));
            if (w.kind === 'several') {
                await m.goto();
                w = await m.openEmail(INVITATION);
                await m.addTemplate(w.window, {name: `Second ${t}`, subject: `Second subject ${t}`, bodyHtml: '<p>Second body {$recipientName} {$acceptUrl}</p>'});
                o.rowsAfterAdd = await m.templateRowsRead(w.window);
                o.withSecond = await compose('Second');
                await p.locator('main').getByRole('list', {name: 'Search Results'}).getByRole('button').filter({hasText: `Second ${t}`}).click();
                await sleep(1500);
                await idle(p);
                o.picked = {dialog: await dialogOf(p), subject: await p.locator('input[name="subject"]').inputValue(), body: flat(await composeBody(p), 200)};
                await snap(p, 'emails-second-picked');
            }
        });
        else await S.step('opsSend', async () => {
            await invite(p, `Ops${t}`);
            F.opsMail = shown(await mail(app, `cdefault${t}@mail.test`, `Ops${t}`));
            F.opsTemplates = lines(sql(app, `select email_key || ' ' || name from email_templates_default_data where locale = 'en' and email_key in ('USER_ROLE_ASSIGNMENT_INVITATION', 'USER_ROLE_END', 'USER_ROLE_MASTHEAD_UPDATE') order by 1`));
        });
    },

    async copy(app, F, S, t) {
        await app.api.createContext({tag: t, ...(app.name === 'ojs' ? {sections: [{abbrev: 'ART', title: 'Articles'}]} : app.name === 'ops' ? {sections: [{abbrev: 'PRE', title: 'Preprints'}]} : {}),
            users: [{username: `mgr${t}`, givenName: 'Mona', familyName: 'Manager', roles: ['manager']}, {username: `mem${t}`, givenName: 'Mira', familyName: 'Member', roles: ['author']}, {username: `aut${t}`, givenName: 'Alan', familyName: 'Authored', roles: ['author']}]});
        const p = await S.page();
        const v = await S.page('visitor');
        const W = issue('invitation-wizard-typos');
        /** Enter on each Tab stop inside the hidden steps line: does the page change? */
        const enterHidden = async (b, stops) => {
            const out = {};
            for (const [i, s] of stops.entries()) {
                if (!s.insideScreenReaderOnly) continue;
                const before = flat(await b.locator('main').innerText(), 3000);
                await W.tabStops(b, i + 1);
                const outline = await b.evaluate(() => { const c = getComputedStyle(document.activeElement); return `${c.outlineStyle} ${c.outlineWidth}`; });
                await b.keyboard.press('Enter');
                await sleep(800);
                const st = await W.stepsFacts(b);
                out[s.text] = {same: before === flat(await b.locator('main').innerText(), 3000), outline, url: rel(b.url()), collapsed: st && st.collapsed, rowHidden: st && st.rowScreenReaderOnly};
            }
            return out;
        };
        await signIn(p, `mgr${t}`);
        await S.step('masthead', async () => {
            const o = F.masthead = {};
            await editRows(p, t, `mem${t}@mail.test`);
            o.columns = (await wiz(p)).columns;
            await p.locator('select[name="masthead"]').first().selectOption({label: HIDE});
            await p.getByRole('dialog').last().waitFor({timeout: T});
            await snap(p, 'copy-masthead-dialog');
            o.dialog = await dialogOf(p);
            await p.getByRole('dialog').last().getByRole('button', {name: 'Confirm', exact: true}).click();
            await sleep(1500);
            await idle(p);
            o.after = await dialogOf(p);
            await snap(p, 'copy-masthead-after');
            const m = await app.mail.find({to: `mem${t}@mail.test`, subject: 'masthead', timeoutMs: 15000}).then((s) => app.mail.fullMessage(s.ID)).catch((e) => ({error: flat(e.message, 200)}));
            o.mail = {subject: m.Subject, text: lines(m.Text), error: m.error};
        });
        await S.step('accept', async () => {
            const o = F.accept = {};
            await send(p, t, {to: `mem${t}@mail.test`, rows: [{role: 'Editorial Board Member', masthead: APPEAR}], marker: `Cp${t}`});
            const m = await mail(app, `mem${t}@mail.test`, `Cp${t}`);
            o.sentences = m.text.filter((l) => /^Your name/.test(l));
            await signOut(v).catch(() => {});
            await W.openAccept(v, m.accept);
            await snap(v, 'copy-accept');
            o.steps = await W.stepsFacts(v);
            o.stops = await W.tabStops(v, 9);
            o.enter = await enterHidden(v, o.stops);
        });
        await S.step('newcomerSteps', async () => {
            const to = `nst${t}@mail.test`;
            await send(p, t, {to, given: 'Nova', rows: [{role: 'Author', masthead: HIDE}], marker: `Ns${t}`});
            await W.openAccept(v, (await mail(app, to, `Ns${t}`)).accept);
            F.newcomerSteps = {steps: await W.stepsFacts(v), stops: await W.tabStops(v, 9)};
        });
        await S.step('log', async () => {
            const o = F.log = {};
            const sub = await app.api.createSubmission({tag: `${t}s`, context: t, submitter: `aut${t}`, title: `Copy ${t}`, abstract: 'Abstract.', submitted: true});
            F.submission = sub.submissionId;
            const {ParticipantsPanel} = page_('StageParticipantsPages.js');
            const panel = new ParticipantsPanel(p, t);
            await panel.goto(sub.submissionId);
            const win = await panel.openAssign();
            o.roles = await win.roleOptions();
            await win.chooseRole('Author');
            await win.search();
            await win.choosePerson('Mira Member');
            await win.ok();
            await panel.reland();
            const d = await panel.frame.openActivityLog();
            await snap(p, 'copy-activity-log');
            o.lines = (await d.getByRole('row').allInnerTexts()).map((x) => flat(x, 200));
        });
        await S.step('decision', async () => {
            const o = F.decision = {};
            const {WorkflowPage} = page_('WorkflowPage.js');
            const w = new WorkflowPage(p, t);
            await w.gotoEditorial(F.submission);
            o.actions = await w.actionButtonLabels();
            await p.locator('[role="dialog"]:visible').first().getByRole('button', {name: /^Decline Submission$/}).first().click();
            await p.waitForURL(/\/decision\/record\//, {timeout: T});
            await p.locator('.pkpSteps').first().waitFor({timeout: T});
            await idle(p);
            await sleep(1500);
            await snap(p, 'copy-decision');
            o.steps = await W.stepsFacts(p);
            o.stops = await W.tabStops(p, 26);
            o.enter = await enterHidden(p, o.stops);
        });
    },

    async unlisted(app, F, S, t) {
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, {username: `mem${t}`, givenName: 'Mira', familyName: 'Member', roles: ['sectionEditor']}, {username: `au2${t}`, givenName: 'Ada', familyName: 'Early', roles: ['reader']}]});
        const p = await S.page();
        const v = await S.page('visitor');
        await signIn(p, `mgr${t}`);
        F.groups = lines(sql(app, `select s.setting_value || ' | role ' || g.role_id || ' | ' || g.masthead from user_groups g join user_group_settings s on s.user_group_id = g.user_group_id and s.setting_name = 'name' and s.locale = 'en' where g.context_id = (select ${app.contextTables.id} from ${app.contextTables.table} where path = '${t}') order by g.user_group_id`));
        await S.step('before', async () => { F.before = await about(v, t, 'unlisted-before'); });
        const offered = app.name === 'ops' ? ['Author', 'Reader'] : ['Author', 'Reader', 'Copyeditor'];
        await S.step('offer', async () => {
            const o = F.offer = {};
            await open(p, t);
            await search(p, `mem${t}@mail.test`);
            const sel = newRow(p).locator('select[name="masthead"]');
            o.preselected = await sel.evaluate((s) => ({index: s.selectedIndex, text: s.selectedIndex >= 0 ? s.options[s.selectedIndex].textContent.trim() : null}));
            for (let i = 0; i < offered.length; i++) { if (i) await press(p, 'Add Another Role'); await fillRow(p, {role: offered[i]}, i); }
            await toCompose(p);
            o.compose = await composeBody(p);
            await invite(p, `Un${t}`);
            const m = await mail(app, `mem${t}@mail.test`, `Un${t}`);
            o.mail = m.text;
            await signOut(v).catch(() => {});
            await acceptMember(v, app, m.accept, 'unlisted');
            F.after = await about(v, t, 'unlisted-after');
        });
        await S.step('again', async () => {
            await send(p, t, {to: `mem${t}@mail.test`, rows: [{role: 'Editorial Board Member', masthead: HIDE}], marker: `Ag${t}`});
            F.again = (await mail(app, `mem${t}@mail.test`, `Ag${t}`)).text;
        });
        await S.step('consider', async () => {
            const {RolesTab} = page_('RolesConfigurationPages.js');
            const flip = async (on) => { const tab = new RolesTab(p, t, {stages: []}); await tab.goto(); const w = await tab.openEdit('Author'); const b = w.optionBox('Consider role in masthead list'); const before = await b.isChecked(); await b.setChecked(on); await snap(p, `unlisted-role-${on}`); return {before, status: (await w.save()).status()}; };
            F.ticked = await flip(true);
            F.mastheadTicked = await about(v, t, 'unlisted-ticked');
            F.unticked = await flip(false);
            F.mastheadUnticked = await about(v, t, 'unlisted-unticked');
        });
    },

    async lifetime(app, F, S) {
        const p = await S.page();
        await signIn(p, 'admin');
        await S.step('systemInfo', async () => {
            await p.goto('/index.php/index/en/admin/systemInfo');
            await idle(p);
            const s = await snap(p, 'lifetime-system-info');
            F.systemInfo = (s.text.main.match(/[^\n]*expiration_days[^\n]*(\n[^\n]*){0,2}/) || [null])[0];
            F.inputs = await p.locator('main input:not([type="hidden"]), main select, main textarea').count();
        });
        await S.step('settings', async () => {
            await p.goto('/index.php/index/en/admin/settings');
            await idle(p);
            const s = await snap(p, 'lifetime-site-settings');
            F.siteSettings = {tabs: await p.locator('main [role="tab"]').allInnerTexts(), mentions: /invitation|expir/i.test(await p.locator('main').textContent())};
            F.siteSettings.words = flat(s.text.main, 200);
        });
        F.config = ['config.TEMPLATE.inc.php'].map((f) => (require('fs').readFileSync(path.join(app.root, f), 'utf8').match(/\[invitations\][\s\S]{0,140}expiration_days[^\n]*/) || [])[0]);
    },

    async drafts(app, F, S, t) {
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}]});
        const p = await S.page();
        await signIn(p, `mgr${t}`);
        const stored = () => lines(sql(app, `select split_part(email, 'u06', 1), status, expiry_date is null from invitations where email like '%${t}@mail.test' order by invitation_id`));
        const table = async () => { await access(p, t); return rowsOf(invTable(p)); };
        await S.step('leave', async () => {
            await open(p, t);
            await search(p, `lv${t}@mail.test`);
            await fillRow(p, {role: 'Author', masthead: HIDE});
            await toCompose(p);
            F.leave = {table: await table(), stored: stored()};
        });
        await S.step('back', async () => {
            await open(p, t);
            await search(p, `fst${t}@mail.test`);
            await fillRow(p, {role: 'Author', masthead: HIDE});
            await toCompose(p);
            await press(p, 'Back');
            await press(p, 'Back');
            await search(p, `snd${t}@mail.test`);
            // the first person's role row is still there, filled
            F.row = await p.locator('main tbody tr').filter({has: p.locator('select')}).evaluateAll((l) => l.map((r) => [...r.querySelectorAll('select, input')].map((e) => (e.selectedOptions ? e.selectedOptions[0]?.text : e.value || '').trim()).join(' | ')));
            await toCompose(p);
            F.back = {onSecondCompose: stored()};
            await press(p, 'Invite user to the role');
            await p.getByRole('button', {name: 'View All Users'}).waitFor({timeout: T});
            Object.assign(F.back, {table: await table(), stored: stored()});
            await snap(p, 'drafts-table');
        });
    },

    async cleanup(app, F, S, t) {
        if (!app.dataset) throw new Error('cleanup runs on a dataset fleet only');
        const J = 'publicknowledge';
        const p = await S.page();
        const v = await S.page('visitor');
        await signIn(p, 'rvaca', {contextPath: J});
        const M = {};
        const to = (k) => `${k}${t}@mail.test`;
        const rows = () => lines(sql(app, `select split_part(email, 'u06', 1), status, expiry_date from invitations where email like '%${t}@mail.test' order by invitation_id`));
        const total = () => lines(sql(app, 'select type, status, expiry_date is null as draft, count(*) from invitations group by 1, 2, 3 order by 1, 2, 3'));
        await S.step('arrange', async () => {
            for (const k of ['exp', 'dec', 'pen']) { await send(p, J, {to: to(k), given: 'Nova', family: k, rows: [{role: 'Author', masthead: HIDE}], marker: `C${k}${t}`, loc: '/en'}); M[k] = await mail(app, to(k), `C${k}${t}`); }
            await v.goto(M.dec.decline);
            await v.getByRole('button', {name: 'Confirm Decline Invitation'}).click();
            await v.waitForURL(/\/login/, {timeout: T, waitUntil: 'commit'});
            await idle(v);
            sql(app, `update invitations set expiry_date = expiry_date - interval '4 days' where email in ('${to('exp')}', '${to('dec')}')`);
            F.linksBefore = {exp: await land(v, M.exp.accept, 'cleanup-exp-before'), dec: await land(v, M.dec.accept, 'cleanup-dec-before')};
            // the manager half-way: the email step open, nothing sent
            await open(p, J, '/en');
            await search(p, to('mid'));
            await fillRow(p, {role: 'Author', masthead: HIDE});
            await toCompose(p);
            await snap(p, 'cleanup-compose-open');
            const q = await S.page('details');
            await signIn(q, 'rvaca', {contextPath: J});
            await open(q, J, '/en');
            await search(q, to('det'));
            await fillRow(q, {role: 'Author', masthead: HIDE});
            await toCompose(q);
            await press(q, 'Back');
            F.before = rows();
            F.totalBefore = total();
        });
        await S.step('run', async () => {
            const list = cli(app, 'lib/pkp/tools/scheduler.php', ['list']);
            F.scheduled = lines(list.stdout).filter((l) => /Invitation/.test(l)).map((l) => flat(l));
            const r = cli(app, 'lib/pkp/tools/scheduler.php', ['test', '--name=PKP\\task\\RemoveExpiredInvitations']);
            F.ran = {code: r.code, out: flat(r.stdout), err: flat(r.stderr)};
            F.queued = lines(sql(app, "select queue, left(payload, 160) from jobs where payload like '%Invitations%'"));
            const a = await S.page('admin');
            await signIn(a, 'admin');
            await a.goto('/index.php/index/en/admin/jobs');
            await idle(a);
            F.jobsPage = flat((await snap(a, 'cleanup-jobs-page')).text.main, 400);
            F.drained = flat(JSON.stringify(await drainJobs(app)), 200);
            F.after = rows();
            F.totalAfter = total();
        });
        await S.step('midWizard', async () => {
            const o = F.midWizard = {};
            await p.locator('input[name="subject"]').fill(`Mid${t}`);
            await p.locator('main').getByRole('button', {name: 'Invite user to the role', exact: true}).click();
            await sleep(3500);
            await idle(p);
            const s = await snap(p, 'cleanup-compose-sent');
            o.compose = {dialog: await dialogOf(p), notices: s.notices, step: (await wiz(p)).step, buttons: (await wiz(p)).buttons, mails: await inbox(app, to('mid'))};
            const q = await S.page('details');
            await q.locator('main').getByRole('button', {name: 'Save And Continue', exact: true}).click();
            await sleep(3500);
            await idle(q);
            const d = await snap(q, 'cleanup-details-continued');
            o.details = {dialog: await dialogOf(q), notices: d.notices, step: (await wiz(q)).step, buttons: (await wiz(q)).buttons, rows: (await wiz(q)).rows};
        });
        await S.step('links', async () => {
            F.linksAfter = {};
            for (const k of ['exp', 'dec', 'pen']) F.linksAfter[k] = {accept: await land(v, M[k].accept, `cleanup-${k}-after`), decline: await land(v, M[k].decline, `cleanup-${k}-after-decline`)};
            F.end = rows();
        });
    },
};

forEachApp(async (app) => {
    const parts = process.env.PART ? process.env.PART.split(',') : Object.keys(PARTS).filter((x) => x !== 'cleanup');
    for (const part of parts) {
        const t = tag('u06sk4');
        const F = {app: app.name, run: process.env.PROBE_RUN || null, tag: t, errors: {}};
        const open_ = {};
        const S = {
            async page(name = 'manager') { if (!open_[name]) open_[name] = await launch(app); return open_[name].page; },
            async step(name, fn) {
                try { await fn(); } catch (e) {
                    F.errors[name] = String(e.message || e).split('\n').slice(0, 3).join(' ').slice(0, 400);
                    console.log(`[${app.name}] ${part}/${name} FAILED: ${F.errors[name]}`);
                    for (const [k, b] of Object.entries(open_)) await snap(b.page, `${part}-failed-${name}-${k}`).catch(() => {});
                }
                record(`k4-${part}`, F);
            },
        };
        try { await PARTS[part](app, F, S, t); } catch (e) { F.errors.top = String(e.stack || e).slice(0, 800); console.log(`[${app.name}] ${part} FAILED: ${e.message}`); }
        finally { record(`k4-${part}`, F); for (const b of Object.values(open_)) await b.close().catch(() => {}); }
        console.log(`[${app.name}] ${part} done, errors: ${Object.keys(F.errors).join(', ') || 'none'}`);
    }
});
