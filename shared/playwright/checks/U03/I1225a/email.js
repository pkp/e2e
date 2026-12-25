// Parts of i1225a.js (its header says what each drives); from the 3.5 check's K2/k2.js.
const {record, loc, idle, tag, sql, signIn} = require('../../../probe');
const L = require('./email-lib.js');

const {flat, sleep, rel, shown} = L;
const RUN = process.env.PROBE_RUN || 'r1';
const mailOf = (u) => `${u}@mail.test`;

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

    async links(app, F, open) {
        const since = new Date(Date.now() - 2000);
        const one = tag(`u03aibo${RUN}`);
        const U = {a: `${one}a`, x: `${one}x`};
        await app.api.createContext({tag: one, users: [
            {username: U.a, givenName: 'Una', familyName: 'Linker', roles: ['author']}, {username: U.x, givenName: 'Xav', familyName: 'Other', roles: ['author']},
        ]});
        const b = await open('una');
        await signIn(b.page, U.a, {contextPath: one});
        let current = mailOf(U.a);
        let k = 0;
        const ask = async () => {
            const to = `${U.a}n${++k}@mail.test`;
            await L.requestChange(app, b, one, to);
            return {...(await L.changeMail(app, {to: current, contains: to, since})), to};
        };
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
    },

    async clash(app, F, open) {
        const since = new Date(Date.now() - 2000);
        const t = tag(`u03aibc${RUN}`);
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
        const t = tag(`u03aibt${RUN}`);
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
    },






};

async function run(app, p) {
    const F = {}, browsers = [];
    const open = async (label) => { const b = await L.browserFor(app, label); browsers.push(b); return b; };
    try { await parts[p](app, F, open); } catch (e) { F.FAILED = String(e.stack || e).split('\n').slice(0, 5).join(' | '); }
    for (const b of browsers) await b.close().catch(() => {});
    record(`${p}-facts`, F);
}
module.exports = Object.fromEntries(Object.keys(parts).map((p) => [p, (app) => run(app, p)]));
