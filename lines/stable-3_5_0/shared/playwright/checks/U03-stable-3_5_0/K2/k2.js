// U03 "User profile" on stable-3_5_0: claim check, chunk K2, the email change (2026-12-24). Rule 6, the two Actors
// rows on it, Side effects' first two bullets, A8, A10, A18, A21, A23, A28, OPS2, note td7: the lines main's kept
// scripts do not settle. Those scripts are part of the chunk's evidence and run beside this one:
//   shared/playwright/checks/U03/SW1/sw1.js PHASES=email,extra,xfeat · shared/playwright/checks/U03/SW3/sw3.js email
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U03-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=links \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/K2/k2.js
// Runs s1 and s2. PART is a comma list, default all; every part seeds its own scratch contexts. Helpers: lib.js.
//
//   levels    one scratch account per permission level asks for a change on its journal's Contact tab, and cancels
//   links     a used "confirm" and a used "reject"; "reject" by another account; the button pressed a second time from
//             the Back page; the "reject" link in the shape mailed before pkp/pkp-lib#13181, for a journal with fewer
//             interface languages than the site and for one with as many, then the "confirm" of the same message (A28)
//   clash     two accounts ask for the same free address and both confirm, so it is taken by the second "confirm";
//             the account's own address in other letter case; another account's address in capitals
//   tab       the pending tab: Phone saved while pending; "Cancel" with an unsaved Phone; leaving with one unsaved;
//             a stale second page's "Cancel"; the stored lifetime; a request with an hour left and one an hour over
//   sessions  a second browser with "Keep me logged in" unticked and one with it ticked, Profile open in both, while
//             the first saves a change: every tab press, "Save", the reload
//   multi     td7: a one-journal Author at index/user/profile/roles; an account with roles in two journals: the ways
//             to the site-level profile, its request, "confirm" and
//             "reject" of it and of a journal's, signed in and out; a manager of two journals; an account with no role
//   admin     a scratch account made Site Administrator with sql() (the row deleted at the end): Administration ›
//             "Edit Profile", the request, the message (A10)
//   template  the template's row and window as the manager; reworded, then a request on the journal's and on the
//             site-level profile and in another journal; on a preprint server the list and its search (OPS2)
//   dated     a manager's "Invite to a role" with a start date nine days on, accepted from the mailed link: the banner on
//             the invitee's Profile (Rule 13, Cross-feature "User invitations"); the control starts today
//   french    a two-language journal: the tab, the message and the link pages for a user whose interface is French
const {forEachApp, signIn, record, loc, note, idle, tag, sql, rawKeys, switchLanguage} = require('../../../probe');
const L = require('./lib.js');

const {flat, sleep, rel, shown} = L;
const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['levels', 'links', 'clash', 'tab', 'sessions', 'multi', 'admin', 'template', 'dated', 'french'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const mailOf = (u) => `${u}@mail.test`;
const pw = (u) => `${u}${u}`;

async function sect(F, name, fn) {
    try {
        F[name] = await fn();
    } catch (e) {
        F[name] = {FAILED: String(e.stack || e).split('\n').slice(0, 5).join(' | ')};
        console.log(`[k2 ${RUN}] ${name} FAILED`, F[name].FAILED);
    }
}
const userId = (u) => `(select user_id from users where username='${u}')`;
const dbEmail = (app, u) => sql(app, `select email from users where username='${u}'`);
const invites = (app, u) => sql(app, `select status, expiry_date, created_at from invitations where type='changeProfileEmail' and user_id=${userId(u)} order by invitation_id`);

const parts = {
    async levels(app, F, open) {
        const roles = {
            ojs: ['reader', 'author', 'externalReviewer', 'copyeditor', 'sectionEditor', 'editor', 'manager', 'subscriptionManager'],
            omp: ['reader', 'author', 'externalReviewer', 'internalReviewer', 'copyeditor', 'sectionEditor', 'editor', 'manager'],
            ops: ['reader', 'author', 'editorialBoardMember', 'sectionEditor', 'manager'],
        }[app.name];
        const t = tag(`u03sk2l${RUN}`);
        await app.api.createContext({tag: t, context: {contactName: 'Ursula Contactk2'}, users: roles.map((r, i) => ({username: `${t}${i}`, givenName: 'Lev', familyName: `Number${i}`, roles: [r]}))});
        const b = await open('levels');
        for (const [i, r] of roles.entries()) {
            await sect(F, r, async () => {
                const u = `${t}${i}`;
                const since = new Date(Date.now() - 2000);
                await signIn(b.page, u, {contextPath: t});
                b.takeFailures();
                const request = await L.requestChange(app, b, t, `${u}n@mail.test`, {label: `levels-${r}-requested`});
                const m = await L.changeMail(app, {to: mailOf(u), contains: `${u}n@mail.test`, since});
                await L.cancelButton(b.page).click();
                await sleep(1200);
                await idle(b.page);
                return {request, mail: {from: m.from, to: m.to, signOff: m.signOff}, cancelled: await L.contactState(b.page), failures: b.takeFailures()};
            });
        }
    },

    async links(app, F, open) {
        const since = new Date(Date.now() - 2000);
        const one = tag(`u03sk2o${RUN}`);
        const two = tag(`u03sk2w${RUN}`);
        const U = {a: `${one}a`, x: `${one}x`, w: `${two}a`};
        await app.api.createContext({tag: one, users: [
            {username: U.a, givenName: 'Una', familyName: 'Linker', roles: ['author']}, {username: U.x, givenName: 'Xav', familyName: 'Other', roles: ['author']},
        ]});
        await app.api.createContext({tag: two, context: {supportedLocales: ['en', 'fr_CA']}, users: [{username: U.w, givenName: 'Wim', familyName: 'Bilingual', roles: ['author']}]});
        const b = await open('una');
        await signIn(b.page, U.a, {contextPath: one});
        let current = mailOf(U.a);
        let k = 0;
        const ask = async () => {
            const to = `${U.a}n${++k}@mail.test`;
            await L.requestChange(app, b, one, to);
            return {...(await L.changeMail(app, {to: current, contains: to, since})), to};
        };
        await sect(F, 'usedConfirm', async () => {
            const m = await ask();
            const first = await L.follow(app, b, m.confirm, 'links-01-confirm');
            current = m.to;
            return {mail: shown(m), first, again: await L.follow(app, b, m.confirm, 'links-02-confirm-again'), rejectAfter: await L.follow(app, b, m.reject, 'links-03-reject-after-confirm'), db: dbEmail(app, U.a)};
        });
        await sect(F, 'rejectTwice', async () => {
            const m = await ask();
            const page1 = await L.follow(app, b, m.reject, 'links-04-decline-page');
            const reload = await L.land(app, b, () => b.page.reload(), 'links-05-decline-page-reloaded');
            const pendingAfterOpening = invites(app, U.a);
            const done = await L.confirmDecline(app, b, 'links-06-declined');
            const back = await L.land(app, b, () => b.page.goBack(), 'links-07-back');
            const second = await L.confirmDecline(app, b, 'links-08-second-press');
            return {page1, reload, pendingAfterOpening, done, back, second, usedReject: await L.follow(app, b, m.reject, 'links-09-used-reject')};
        });
        await sect(F, 'rejectByOther', async () => {
            const m = await ask();
            const o = await open('xav');
            await signIn(o.page, U.x, {contextPath: one});
            const page1 = await L.follow(app, o, m.reject, 'links-10-other-decline-page');
            const done = await L.confirmDecline(app, o, 'links-11-other-declined');
            await sleep(500);
            // what the account whose request it was sees next
            const owner = await L.land(app, b, () => b.page.goto(app.url(`/index.php/${one}/user/profile/identity`)), 'links-12-owner-next-page');
            return {page1, done, invites: invites(app, U.a), owner, xavEmail: dbEmail(app, U.x)};
        });
        await sect(F, 'confirmByOther', async () => {
            const m = await ask();
            const o = await open('xav2');
            await signIn(o.page, U.x, {contextPath: one});
            const landed = await L.follow(app, o, m.confirm, 'links-13-other-confirm');
            const owner = await L.land(app, b, () => b.page.goto(app.url(`/index.php/${one}/user/profile/identity`)), 'links-14-owner-next-page');
            current = m.to;
            return {landed, owner, db: dbEmail(app, U.a), xavEmail: dbEmail(app, U.x)};
        });
        // the shape mailed before pkp/pkp-lib#13181: the journal's path where the link now reads "index"
        const old = (url, cp) => url.replace(/\/index\.php\/index\/(?:[a-z]{2}(?:_[A-Za-z]+)?\/)?invitation\//, `/index.php/${cp}/invitation/`);
        await sect(F, 'oldRejectOneLanguage', async () => {
            const m = await ask();
            const page1 = await L.follow(app, b, old(m.reject, one), 'links-20-old-reject');
            const done = await L.confirmDecline(app, b, 'links-21-old-reject-pressed');
            await L.openTab(app, b, one);
            const tab = await L.contactState(b.page);
            await L.snap(b.page, 'links-22-contact-after-old-reject');
            const confirm = await L.follow(app, b, old(m.confirm, one), 'links-23-old-confirm');
            if (dbEmail(app, U.a) === m.to) current = m.to;
            return {opened: L.mask(rel(app, old(m.reject, one))), page1, done, tab, confirm, db: dbEmail(app, U.a)};
        });
        await sect(F, 'oldRejectThenCancel', async () => {
            const m = await ask();
            await L.follow(app, b, old(m.reject, one), 'links-24-old-reject');
            const done = await L.confirmDecline(app, b, 'links-25-old-reject-pressed');
            await L.openTab(app, b, one);
            await L.cancelButton(b.page).click();
            await sleep(1200);
            await idle(b.page);
            return {done: {url: done.url, failures: done.failures}, cancelled: await L.contactState(b.page), invites: invites(app, U.a)};
        });
        await sect(F, 'oldRejectTwoLanguages', async () => {
            const w = await open('wim');
            await signIn(w.page, U.w, {contextPath: two});
            await L.requestChange(app, w, two, `${U.w}n1@mail.test`);
            const m = await L.changeMail(app, {to: mailOf(U.w), contains: `${U.w}n1@mail.test`, since});
            const page1 = await L.follow(app, w, old(m.reject, two), 'links-26-old-reject-two-languages');
            const done = await L.confirmDecline(app, w, 'links-27-old-reject-two-languages-pressed');
            await L.openTab(app, w, two);
            return {page1, done, tab: await L.contactState(w.page)};
        });
    },

    async clash(app, F, open) {
        const since = new Date(Date.now() - 2000);
        const t = tag(`u03sk2c${RUN}`);
        const U = {a: `${t}a`, b: `${t}b`, c: `${t}c`};
        await app.api.createContext({tag: t, users: [
            {username: U.a, givenName: 'Ada', familyName: 'First', roles: ['author']}, {username: U.b, givenName: 'Ben', familyName: 'Second', roles: ['author']},
            {username: U.c, givenName: 'Cam', familyName: 'Case', roles: ['author']},
        ]});
        const a = await open('ada');
        const b = await open('ben');
        await sect(F, 'sameAddress', async () => {
            const x = `${t}same@mail.test`;
            await signIn(a.page, U.a, {contextPath: t});
            await signIn(b.page, U.b, {contextPath: t});
            const ra = await L.requestChange(app, a, t, x);
            const rb = await L.requestChange(app, b, t, x, {label: 'clash-01-second-request'});
            const ma = await L.changeMail(app, {to: mailOf(U.a), contains: x, since});
            const mb = await L.changeMail(app, {to: mailOf(U.b), contains: x, since});
            const first = await L.follow(app, a, ma.confirm, 'clash-02-first-confirm');
            const second = await L.follow(app, b, mb.confirm, 'clash-03-second-confirm');
            const again = await L.follow(app, b, mb.confirm, 'clash-04-second-confirm-again');
            await L.openTab(app, b, t);
            await L.snap(b.page, 'clash-05-second-contact');
            return {ra, rb, first, second, again, tab: await L.contactState(b.page), db: [dbEmail(app, U.a), dbEmail(app, U.b)], invites: invites(app, U.b)};
        });
        await sect(F, 'letterCase', async () => {
            const c = await open('cam');
            await signIn(c.page, U.c, {contextPath: t});
            const upper = mailOf(U.c).replace(/^./, (x) => x.toUpperCase());
            const request = await L.requestChange(app, c, t, upper, {label: 'clash-06-letter-case'});
            const same = await (async () => {
                if (await L.cancelButton(c.page).count()) { await L.cancelButton(c.page).click(); await sleep(1200); await idle(c.page); }
                return L.requestChange(app, c, t, mailOf(U.c), {phone: '555 0101'});
            })();
            const taken = await L.requestChange(app, c, t, mailOf(U.b).toUpperCase(), {label: 'clash-07-taken-in-capitals'});
            return {upper, request, same, taken, invites: invites(app, U.c)};
        });
    },

    async tab(app, F, open) {
        const since = new Date(Date.now() - 2000);
        const t = tag(`u03sk2t${RUN}`);
        const u = `${t}a`;
        await app.api.createContext({tag: t, users: [{username: u, givenName: 'Tab', familyName: 'Holder', roles: ['author']}]});
        const b = await open('tab');
        await signIn(b.page, u, {contextPath: t});
        const n = (i) => `${u}n${i}@mail.test`;
        await sect(F, 'whilePending', async () => {
            const request = await L.requestChange(app, b, t, n(1), {phone: '555 0201', label: 'tab-01-requested'});
            await loc(b.page, 'Profile › Contact, change pending: "Cancel" beside the notice', L.cancelButton(b.page));
            const lifetime = invites(app, u);
            await L.box(b.page, 'phone').fill('555 0202');
            const saved = await L.save(b);
            await sleep(2500);
            const mails = await app.mail.count({to: mailOf(u), since});
            await L.openTab(app, b, t);
            return {request, lifetime, saved, mails, reloaded: await L.contactState(b.page), invites: invites(app, u)};
        });
        await sect(F, 'leaveUnsaved', async () => {
            await L.box(b.page, 'phone').fill('555 0203');
            await L.box(b.page, 'phone').blur();
            b.takeSeen();
            b.mode = 'dismiss';
            await L.tabLink(b.page, 'identity').click();
            await sleep(1000);
            const kept = {dialogs: b.takeSeen(), tab: await L.selectedTab(b.page), state: await L.contactState(b.page)};
            b.mode = 'accept';
            return kept;
        });
        await sect(F, 'cancelWithUnsaved', async () => {
            // Phone still reads 555 0203, unsaved
            b.takeSeen();
            const before = await L.contactState(b.page);
            await L.cancelButton(b.page).click();
            await sleep(1200);
            await idle(b.page);
            const s = await L.snap(b.page, 'tab-02-cancelled-with-unsaved-phone');
            const after = await L.contactState(b.page);
            await L.openTab(app, b, t);
            return {before, dialogs: b.takeSeen(), notices: s.notices, after, reloaded: await L.contactState(b.page), invites: invites(app, u)};
        });
        await sect(F, 'staleCancel', async () => {
            // the tab open on request 2 in one page, cancelled and asked again (3) in another page of the same browser
            await L.requestChange(app, b, t, n(2));
            const page2 = await b.context.newPage();
            const b2 = {...b, page: page2, saves: []};
            page2.on('request', (r) => { if (r.method() === 'POST' && /save-/.test(r.url())) b2.saves.push(1); });
            await L.openTab(app, b2, t);
            await L.cancelButton(page2).click();
            await sleep(1200);
            await idle(page2);
            await L.requestChange(app, b2, t, n(3));
            await L.cancelButton(b.page).click();
            await sleep(1200);
            await idle(b.page);
            await L.snap(b.page, 'tab-03-stale-cancel');
            const out = {stale: await L.contactState(b.page), invites: invites(app, u)};
            await page2.close();
            return out;
        });
        await sect(F, 'lapse', async () => {
            const shift = (h) => sql(app, `update invitations set expiry_date = now() + interval '${h} hour' where type='changeProfileEmail' and status='PENDING' and user_id=${userId(u)}`);
            await L.openTab(app, b, t);
            if (!(await L.cancelButton(b.page).count())) await L.requestChange(app, b, t, n(4));
            const pending = (await L.contactState(b.page)).notice.match(/"([^"]+)"/)[1];
            const m = await L.changeMail(app, {to: mailOf(u), contains: pending, since});
            shift(1);
            await L.openTab(app, b, t);
            const hourLeft = {tab: await L.contactState(b.page), reject: await L.follow(app, b, m.reject, 'tab-04-hour-left-reject')};
            shift(-1);
            await L.openTab(app, b, t);
            await L.snap(b.page, 'tab-05-lapsed');
            const over = {tab: await L.contactState(b.page), confirm: await L.follow(app, b, m.confirm, 'tab-06-lapsed-confirm'), reject: await L.follow(app, b, m.reject, 'tab-07-lapsed-reject')};
            const fresh = await L.requestChange(app, b, t, n(5));
            return {hourLeft, over, fresh, invites: invites(app, u)};
        });
    },

    async sessions(app, F, open) {
        const t = tag(`u03sk2s${RUN}`);
        const u = `${t}a`;
        await app.api.createContext({tag: t, users: [{username: u, givenName: 'Ses', familyName: 'Sion', roles: ['author']}]});
        const first = await open('first');
        await signIn(first.page, u, {contextPath: t});
        const unticked = await open('unticked');
        await signIn(unticked.page, u, {contextPath: t, remember: false});
        const ticked = await open('ticked');
        await signIn(ticked.page, u, {contextPath: t});
        const count = () => sql(app, `select count(*) from sessions where user_id=${userId(u)}`);
        const press = async (b, name) => {
            b.takeSeen();
            await L.tabLink(b.page, name).click();
            await sleep(1500);
            return {
                pressed: name, dialogs: b.takeSeen(), marked: await L.selectedTab(b.page),
                shown: await b.page.locator('#profileTabs form:visible').evaluateAll((f) => f.map((x) => x.id)).catch(() => null),
                url: rel(app, b.page.url()), toasts: await L.toasts(b.page),
            };
        };
        await sect(F, 'others', async () => {
            for (const b of [unticked, ticked]) {
                await L.openTab(app, b, t, 'contact');
                await L.tabLink(b.page, 'identity').click();
                await L.waitForm(b.page, 'identity');
            }
            const out = {sessionsBefore: count()};
            out.request = await L.requestChange(app, first, t, `${u}n1@mail.test`);
            out.sessionsAfter = count();
            out.unticked = [];
            for (const name of ['contact', 'publicProfile', 'identity']) out.unticked.push(await press(unticked, name));
            await L.snap(unticked.page, 'sessions-01-unticked-pressed');
            unticked.takeSeen();
            await L.panel(unticked.page).getByRole('button', {name: 'Save', exact: true}).click({timeout: 5000}).catch((e) => { out.saveError = String(e.message).slice(0, 120); });
            await sleep(1500);
            out.untickedSave = {dialogs: unticked.takeSeen(), toasts: await L.toasts(unticked.page)};
            out.untickedReload = await L.land(app, unticked, () => unticked.page.reload(), 'sessions-02-unticked-reloaded');
            out.ticked = [await press(ticked, 'contact'), await press(ticked, 'publicProfile')];
            await L.snap(ticked.page, 'sessions-03-ticked-pressed');
            out.tickedReload = await L.land(app, ticked, () => ticked.page.reload(), 'sessions-04-ticked-reloaded');
            out.firstStillIn = await L.land(app, first, () => first.page.reload(), 'sessions-05-first-reloaded');
            return out;
        });
        // the other end: a Contact save with no address change leaves the other session alone
        await sect(F, 'phoneOnly', async () => {
            await signIn(unticked.page, u, {contextPath: t, remember: false});
            await L.openTab(app, unticked, t, 'identity');
            await L.openTab(app, first, t);
            await L.cancelButton(first.page).click();
            await sleep(1200);
            await idle(first.page);
            await L.box(first.page, 'phone').fill('555 0301');
            const saved = await L.save(first);
            return {saved, unticked: await press(unticked, 'contact')};
        });
    },

    async multi(app, F, open) {
        const since = new Date(Date.now() - 2000);
        const one = tag(`u03sk2m${RUN}`);
        const two = tag(`u03sk2n${RUN}`);
        const U = {s: `${one}s`, m: `${one}m`, g: `${one}g`, d: `${one}d`};
        await app.api.createContext({tag: one, users: [
            {username: U.s, givenName: 'Sol', familyName: 'Single', roles: ['author']}, {username: U.m, givenName: 'Mia', familyName: 'Multi', roles: ['author']},
            {username: U.g, givenName: 'Gil', familyName: 'Manager', roles: ['manager']}, {username: U.d, givenName: 'Dua', familyName: 'Double', roles: ['author']},
        ]});
        await app.api.createContext({tag: two, users: [{username: U.m, roles: ['author']}, {username: U.g, roles: ['manager']}, {username: U.d, roles: ['author']}]});
        await sect(F, 'single', async () => {
            const b = await open('sol');
            await signIn(b.page, U.s, {contextPath: one});
            const roles = await L.follow(app, b, app.url('/index.php/index/user/profile/roles'), 'multi-01-single-site-roles');
            const contact = await L.follow(app, b, app.url('/index.php/index/user/profile/contact'), 'multi-02-single-site-contact');
            await L.requestChange(app, b, one, `${U.s}n1@mail.test`);
            const m1 = await L.changeMail(app, {to: mailOf(U.s), contains: `${U.s}n1@mail.test`, since});
            const confirm = await L.follow(app, b, m1.confirm, 'multi-03-single-confirm');
            await L.requestChange(app, b, one, `${U.s}n2@mail.test`);
            const m2 = await L.changeMail(app, {to: `${U.s}n1@mail.test`, contains: `${U.s}n2@mail.test`, since});
            await L.follow(app, b, m2.reject, 'multi-04-single-decline-page');
            return {roles, contact, confirm, reject: await L.confirmDecline(app, b, 'multi-05-single-declined'), links: shown(m2)};
        });
        await sect(F, 'twoJournals', async () => {
            const b = await open('mia-journal');
            await signIn(b.page, U.d, {contextPath: one});
            const request = await L.requestChange(app, b, one, `${U.d}n1@mail.test`);
            const m1 = await L.changeMail(app, {to: mailOf(U.d), contains: `${U.d}n1@mail.test`, since});
            const confirm = await L.follow(app, b, m1.confirm, 'multi-20-two-confirm');
            await L.requestChange(app, b, one, `${U.d}n2@mail.test`);
            const m2 = await L.changeMail(app, {to: `${U.d}n1@mail.test`, contains: `${U.d}n2@mail.test`, since});
            const page1 = await L.follow(app, b, m2.reject, 'multi-21-two-decline-page');
            const reject = await L.confirmDecline(app, b, 'multi-22-two-declined');
            // the site-level profile's own request, rejected signed in; then a journal's, confirmed signed out
            const site = await L.requestChange(app, b, null, `${U.d}n3@mail.test`);
            const m3 = await L.changeMail(app, {to: `${U.d}n1@mail.test`, contains: `${U.d}n3@mail.test`, since});
            const sitePage = await L.follow(app, b, m3.reject, 'multi-23-site-decline-page');
            const siteReject = await L.confirmDecline(app, b, 'multi-24-site-declined');
            await L.requestChange(app, b, one, `${U.d}n4@mail.test`);
            const m4 = await L.changeMail(app, {to: `${U.d}n1@mail.test`, contains: `${U.d}n4@mail.test`, since});
            const o = await open('mia-out');
            const signedOut = await L.follow(app, o, m4.confirm, 'multi-25-signed-out-confirm');
            signedOut.dbBeforeSignIn = dbEmail(app, U.d);
            const {LoginPage} = require('../../../pages/LoginPage.js');
            const afterSignIn = await L.land(app, o, () => new LoginPage(o.page).signIn(U.d, pw(U.d)), 'multi-26-signed-out-after-sign-in');
            return {request, confirm, page1, reject, site: {request: site, mail: shown(m3), page1: sitePage, reject: siteReject}, signedOut, afterSignIn, links: shown(m1)};
        });
        await sect(F, 'site', async () => {
            const b = await open('mia');
            await signIn(b.page, U.m);
            // the site's own home page: the header's entry to the profile
            await b.page.goto(app.url('/index.php/index/en/index'));
            await idle(b.page);
            await L.snap(b.page, 'multi-06-site-home');
            const links = await b.page.locator('#navigationUser a').evaluateAll((as) => as.map((a) => ({text: a.textContent.replace(/\s+/g, ' ').trim(), href: (a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')})));
            const target = await b.page.locator('#navigationUser a[href*="user/profile"]').first().getAttribute('href').catch(() => null);
            const opened = target ? await L.follow(app, b, target, 'multi-07-site-profile') : null;
            const request = await L.requestChange(app, b, null, `${U.m}n1@mail.test`, {label: 'multi-08-site-requested'});
            const m1 = await L.changeMail(app, {to: mailOf(U.m), contains: `${U.m}n1@mail.test`, since});
            // the same pending request seen on a journal's own Contact tab
            await L.openTab(app, b, one);
            const onJournal = await L.contactState(b.page);
            const confirm = await L.follow(app, b, m1.confirm, 'multi-09-site-confirm');
            return {links, opened, request, mail: shown(m1), onJournal, confirm, db: dbEmail(app, U.m)};
        });
        await sect(F, 'manager', async () => {
            const b = await open('gil');
            await signIn(b.page, U.g, {contextPath: one});
            await L.requestChange(app, b, one, `${U.g}n1@mail.test`);
            const m1 = await L.changeMail(app, {to: mailOf(U.g), contains: `${U.g}n1@mail.test`, since});
            const confirm = await L.follow(app, b, m1.confirm, 'multi-10-manager-confirm');
            await L.requestChange(app, b, two, `${U.g}n2@mail.test`);
            const m2 = await L.changeMail(app, {to: `${U.g}n1@mail.test`, contains: `${U.g}n2@mail.test`, since});
            await L.follow(app, b, m2.reject, 'multi-11-manager-decline-page');
            return {confirm, reject: await L.confirmDecline(app, b, 'multi-12-manager-declined'), signOffs: [m1.signOff, m2.signOff]};
        });
        // registered on the site-level Register page with no journal ticked: no role anywhere
        await sect(F, 'noRole', async () => {
            const b = await open('norole');
            const u = `${one}nr`;
            await b.page.goto(app.url('/index.php/index/en/user/register'));
            await idle(b.page);
            const f = b.page.locator('form#register');
            for (const [n, v] of Object.entries({givenName: 'Nor', familyName: 'Ole', affiliation: 'PKP', email: mailOf(u), username: u, password: pw(u).slice(0, 30), password2: pw(u).slice(0, 30)})) await f.locator(`input[name="${n}"]`).fill(v);
            await f.locator('select[name="country"]').selectOption('CA');
            const consent = f.locator('input[name="privacyConsent"]');
            if (await consent.count()) await consent.check();
            await f.locator('button.submit').click();
            await b.page.waitForLoadState('load');
            await idle(b.page);
            const roles = sql(app, `select count(*) from user_user_groups where user_id=${userId(u)}`);
            const request = await L.requestChange(app, b, null, `${u}n1@mail.test`, {label: 'multi-13-norole-requested'});
            const m = await L.changeMail(app, {to: mailOf(u), contains: `${u}n1@mail.test`, since});
            return {roles, request, mail: shown(m), confirm: await L.follow(app, b, m.confirm, 'multi-14-norole-confirm')};
        });
    },

    async admin(app, F, open) {
        const since = new Date(Date.now() - 2000);
        const t = tag(`u03sk2a${RUN}`);
        const u = `${t}a`;
        await app.api.createContext({tag: t, users: [{username: u, givenName: 'Sia', familyName: 'Admin', roles: ['reader']}]});
        const group = 'select user_group_id from user_groups where role_id = 1 limit 1';
        F.siteContact = sql(app, `select locale || '=' || setting_value from site_settings where setting_name = 'contactName'`);
        sql(app, `insert into user_user_groups (user_group_id, user_id, date_start) values ((${group}), ${userId(u)}, now() - interval '1 day')`);
        try {
            await sect(F, 'administrator', async () => {
                const b = await open('sia');
                await signIn(b.page, u);
                const administration = await L.follow(app, b, app.url('/index.php/index/en/admin'), 'admin-01-administration');
                await b.page.locator('[data-cy="app-user-nav"] button').first().click();
                const entry = b.page.locator('[data-cy="app-user-nav"]').getByRole('link', {name: 'Edit Profile', exact: true});
                await entry.waitFor({timeout: 10000});
                const profile = await L.land(app, b, () => entry.click().then(() => b.page.waitForURL(/user\/profile/)), 'admin-02-edit-profile');
                const request = await L.requestChange(app, b, null, `${u}n1@mail.test`, {label: 'admin-03-requested'});
                const m = await L.changeMail(app, {to: mailOf(u), contains: `${u}n1@mail.test`, since});
                const confirm = await L.follow(app, b, m.confirm, 'admin-04-confirm');
                return {administration, profile, request, mail: shown(m), confirm};
            });
        } finally {
            sql(app, `delete from user_user_groups where user_id=${userId(u)} and user_group_id in (${group})`);
            F.adminRowsLeft = sql(app, `select count(*) from user_user_groups where user_id=${userId(u)} and user_group_id in (${group})`);
        }
    },

    async template(app, F, open) {
        const {ManageEmailsPage} = require('../../../pages/EmailsPages.js');
        const NAME = 'Change Email Address Invitation';
        const since = new Date(Date.now() - 2000);
        const t = tag(`u03sk2e${RUN}`);
        const t2 = tag(`u03sk2f${RUN}`);
        const U = {g: `${t}g`, a: `${t}a`};
        await app.api.createContext({tag: t, context: {contactName: 'Ursula Contactk2'}, users: [
            {username: U.g, givenName: 'Gia', familyName: 'Manager', roles: ['manager']}, {username: U.a, givenName: 'Abe', familyName: 'Asker', roles: ['author']},
        ]});
        await app.api.createContext({tag: t2, users: [{username: U.a, roles: ['author']}]});
        const g = await open('gia');
        const me = new ManageEmailsPage(g.page, t);
        await sect(F, 'list', async () => {
            await signIn(g.page, U.g, {contextPath: t});
            await g.page.goto(app.url(`/index.php/${t}/management/settings/workflow#emails`));
            await idle(g.page);
            await L.snap(g.page, 'template-00-workflow-emails');
            const link = g.page.getByRole('link', {name: 'Add and edit templates'});
            const via = {links: await link.count(), href: rel(app, await link.first().getAttribute('href').catch(() => null))};
            await me.goto();
            await L.snap(g.page, 'template-01-manage-emails');
            const names = await me.rowNames();
            const row = (await me.rowsRead()).filter((r) => r.name === NAME);
            await me.search('Change Email');
            await sleep(1500);
            await idle(g.page);
            await L.snap(g.page, 'template-02-searched');
            return {via, count: names.length, names, row, searched: await me.rowNames(), noItems: await me.noItems().count()};
        });
        const a = await open('abe');
        await signIn(a.page, U.a, {contextPath: t});
        const n = (i) => `${U.a}n${i}@mail.test`;
        const askAndCancel = async (cp, i, subject) => {
            const st = await L.requestChange(app, a, cp, n(i));
            const m = await L.changeMail(app, {to: mailOf(U.a), contains: n(i), since, subject});
            await L.cancelButton(a.page).click();
            await sleep(1200);
            await idle(a.page);
            return {notice: st.notice, mail: shown(m)};
        };
        await sect(F, 'default', () => askAndCancel(t, 1));
        if (!(F.list.row || []).length) return;
        await sect(F, 'reworded', async () => {
            await me.goto();
            const {kind, window: win} = await me.openEmail(NAME);
            const s = await L.snap(g.page, 'template-03-edit-window');
            if (kind === 'several') return {kind, window: flat(await win.innerText(), 600)};
            const before = {subject: await me.subjectBox().inputValue(), body: flat(await me.bodyHtml(), 1500), dialog: flat(s.text.dialog, 800)};
            await me.subjectBox().fill('Reworded k2 address change');
            await me.typeBody('Reworded k2 line. ', {keep: true});
            const saved = await me.pressTemplateSave();
            await sleep(1500);
            return {kind, before, saved};
        });
        await sect(F, 'afterRewording', async () => ({
            journal: await askAndCancel(t, 2, 'Reworded k2 address change'),
            site: await askAndCancel(null, 3),
            otherJournal: await askAndCancel(t2, 4),
        }));
    },

    async dated(app, F, open) {
        const since = new Date(Date.now() - 2000);
        const t = tag(`u03sk2d${RUN}`);
        const t2 = tag(`u03sk2h${RUN}`);
        const U = {g: `${t}g`, late: `${t2}l`, now: `${t2}n`};
        await app.api.createContext({tag: t, users: [{username: U.g, givenName: 'Gus', familyName: 'Manager', roles: ['manager']}]});
        await app.api.createContext({tag: t2, users: [{username: U.late, givenName: 'Lia', familyName: 'Later', roles: ['reader']}, {username: U.now, givenName: 'Ned', familyName: 'Now', roles: ['reader']}]});
        const g = await open('gus');
        await signIn(g.page, U.g, {contextPath: t});
        const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
        for (const [who, start] of [['late', day(9)], ['now', day(0)]]) {
            await sect(F, who, async () => {
                const {page} = g;
                const footer = page.locator('.buttonRow');
                await page.goto(app.url(`/index.php/${t}/management/settings/access`));
                await idle(page);
                await page.getByRole('button', {name: 'Invite to a role'}).click();
                await page.getByLabel(/Search for a user by email address/).fill(mailOf(U[who]));
                await footer.getByRole('button', {name: 'Search User', exact: true}).click();
                const row = page.getByRole('row').filter({has: page.locator('select[name="userGroupId"]')}).last();
                await row.waitFor({timeout: 30000});
                await row.locator('select[name="userGroupId"]').selectOption({label: 'Author'});
                await row.locator('input[name="dateStart"]').fill(start);
                await row.locator('select[name="masthead"]').selectOption({label: 'Does not appear on the masthead'});
                await idle(page);
                await L.snap(page, `dated-${who}-01-details`);
                await footer.getByRole('button', {name: 'Save And Continue', exact: true}).click();
                await page.getByLabel('Subject').waitFor({timeout: 30000});
                await page.waitForFunction(() => !document.querySelector('.composer__loadingTemplateMask'));
                await idle(page);
                await footer.getByRole('button', {name: 'Invite user to the role', exact: true}).click();
                await page.locator('[data-cy="dialog"]').filter({hasText: 'Invitation Sent'}).waitFor({timeout: 30000});
                const mail = await app.mail.fullMessage((await app.mail.find({to: mailOf(U[who]), since, timeoutMs: 40000})).ID);
                const link = (mail.HTML || '').match(/href=['"]([^'"]*\/invitation\/accept[^'"]+)['"]/i);
                const b = await open(who);
                await signIn(b.page, U[who], {contextPath: t2});
                await b.page.goto(link[1].replace(/&amp;/g, '&'));
                await idle(b.page);
                const accept = b.page.locator('.buttonRow').getByRole('button', {name: /^Accept And Continue/});
                await accept.waitFor({timeout: 30000});
                await L.snap(b.page, `dated-${who}-02-accept`);
                await accept.click();
                await b.page.locator('[data-cy="dialog"]').waitFor({timeout: 30000});
                const said = flat(await b.page.locator('[data-cy="dialog"]').last().innerText(), 300);
                await L.openTab(app, b, t, 'identity');
                const s = await L.snap(b.page, `dated-${who}-03-profile`);
                return {start, subject: mail.Subject, said, roles: sql(app, `select date_start, date_end from user_user_groups where user_id=${userId(U[who])} order by 1`), banner: flat(s.text.main, 260), headings: await b.page.getByRole('heading').allInnerTexts()};
            });
        }
    },

    async french(app, F, open) {
        const since = new Date(Date.now() - 2000);
        const t = tag(`u03sk2r${RUN}`);
        const u = `${t}a`;
        await app.api.createContext({tag: t, context: {supportedLocales: ['en', 'fr_CA']}, users: [{username: u, givenName: 'Fay', familyName: 'French', roles: ['author']}]});
        const b = await open('fay');
        await sect(F, 'french', async () => {
            await signIn(b.page, u, {contextPath: t});
            await L.openTab(app, b, t);
            await switchLanguage(b.page, 'fr_CA');
            await idle(b.page);
            await L.openTab(app, b, `${t}/fr_CA`);
            await L.box(b.page, 'country').selectOption('CA');
            await L.box(b.page, 'email').fill(`${u}n1@mail.test`);
            const saveButton = L.panel(b.page).locator('button[type="submit"], button.submitFormButton').last();
            const label = flat(await saveButton.innerText());
            await saveButton.click();
            await sleep(1500);
            await idle(b.page);
            const s = await L.snap(b.page, 'french-01-requested');
            const f = b.page.locator('form#contactForm');
            const tab = {label, text: flat(await f.innerText(), 500), keys: await rawKeys(b.page).catch((e) => String(e.message)), readonly: await L.box(b.page, 'email').evaluate((i) => i.readOnly), notices: s.notices};
            const m = await L.changeMail(app, {to: mailOf(u), contains: `${u}n1@mail.test`, since, subject: null});
            const decline = await L.follow(app, b, m.reject, 'french-02-decline-page');
            decline.keys = await rawKeys(b.page).catch((e) => String(e.message));
            decline.buttons = await b.page.getByRole('button').allInnerTexts();
            await b.page.locator('form[method="post"] button, form[method="post"] input[type="submit"]').last().click();
            await b.page.waitForLoadState('load');
            await idle(b.page);
            const after = await L.snap(b.page, 'french-03-declined');
            const used = await L.follow(app, b, m.confirm, 'french-04-unavailable');
            used.keys = await rawKeys(b.page).catch((e) => String(e.message));
            return {tab, mail: shown(m), decline, after: {url: rel(app, b.page.url()), landed: rel(app, after.url), notices: after.notices}, used};
        });
    },
};

forEachApp(async (app) => {
    for (const p of PARTS) {
        const F = {};
        const browsers = [];
        const open = async (label) => { const b = await L.browserFor(app, label); browsers.push(b); return b; };
        const t0 = Date.now();
        try {
            await parts[p](app, F, open);
        } catch (e) {
            F.FAILED = String(e.stack || e).split('\n').slice(0, 5).join(' | ');
        } finally {
            for (const b of browsers) await b.close().catch(() => {});
        }
        record(`facts-${p}`, F);
        console.log(`[k2 ${RUN}] ${app.name} ${p} ${Math.round((Date.now() - t0) / 1000)}s failed: ${Object.entries(F).filter(([k, v]) => k === 'FAILED' || (v && v.FAILED)).map(([k]) => k).join(',') || 'none'}`);
    }
    note(`k2 (${RUN}): PART ${PARTS.join(',')} of checks/U03-stable-3_5_0/K2/k2.js; facts-<part>-${RUN}-${app.name}.json in ccK2/`);
});
