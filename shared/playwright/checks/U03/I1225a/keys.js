// Parts of i1225a.js (its header says what each drives); from the 3.5 check's K4/k4.js.
const {signIn, record, idle, tag, sql, serverLog} = require('../../../probe');
const L = require('./keys-lib.js');

const {flat, sleep, strip} = L;
const RUN = process.env.PROBE_RUN || 'r1';
const ONLY = process.env.STEPS ? new RegExp(process.env.STEPS) : null;
const PASS = 'u03aidPass';
const NEXT = 'u03aidNext';

function facts(app, part) {
    const F = {part, app: app.name, run: RUN, at: new Date().toISOString(), failed: []};
    const save = () => record(`${part}-facts`, F);
    const step = async (k, fn) => {
        if (ONLY && !ONLY.test(k)) return null;
        try { F[k] = await fn(); } catch (e) { F[k] = {FAILED: flat(String(e.stack || e), 600)}; F.failed.push(k); console.log(`[${app.name} ${part}] FAILED ${k}: ${flat(String(e.message || e), 250)}`); }
        save();
        return F[k];
    };
    return {F, step, save};
}
const user = (username, roles, extra = {}) => ({username, givenName: extra.given || 'Kim', familyName: extra.family || `K${username.slice(-2)}`, roles, password: extra.password || PASS});

// ─────────────────────────────────────────────────────────────────────────── pw
async function partPw(app) {
    const {F, step, save} = facts(app, 'pw');
    const T = tag(`u03aidp${RUN}`);
    const long = 'Longpassword0123456789Longpassword0123456';
    const users = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((x) => user(`${T}${x}`, ['author']));
    users.push(user(`${T}z`, ['author'], {password: long}));
    await app.api.createContext({tag: T, users});
    F.seed = T;
    const b = await L.browser(app, 'pw'), {page} = b;
    const open = (tab = 'password') => L.openProfile(page, T, tab);
    const as = (x, password = PASS) => signIn(page, `${T}${x}`, {password, contextPath: T});
    try {
        await as('a');
        const cases = [ // [name, current, new, repeat]
            ['right-short-mismatch', PASS, 'abc', 'abd'], ['right-mismatch', PASS, 'abcdefgh', 'abcdefgi'], ['right-same', PASS, PASS, PASS],
            ['right-same-mismatch', PASS, PASS, 'otherword'], ['wrong-short', 'wrongpwd', 'abc', 'abc'], ['wrong-three', 'wrongpwd', 'wrongpwd', 'wrongpwd'],
            ['wrong-real-twice', 'wrongpwd', PASS, PASS], ['wrong-good', 'wrongpwd', 'abcdefgh', 'abcdefgh'], ['right-only', PASS, '', ''],
            ['right-no-repeat', PASS, 'abcdefgh', ''], ['right-no-new', PASS, '', 'abcdefgh'], ['no-current', '', 'abcdefgh', 'abcdefgh'],
            ['six-spaces', PASS, '      ', '      '], ['five-and-space', PASS, 'abcde ', 'abcde '],
        ];
        for (const [k, x, y, z] of cases) await step(`case-${k}`, async () => {
            const p = await open(); const r = await L.trySave(page, p, x, y, z);
            r.snap = (await L.snap(page, `pw-${k}`)).file; return r;
        });
        await step('leaked', async () => { const p = await open(); const r = await L.trySave(page, p, PASS, 'qwerty123456', 'qwerty123456'); await L.snap(page, 'pw-leaked'); r.signIn = await L.typedSignIn2(b, app, T, `${T}a`, 'qwerty123456'); return r; });
        await step('outer-spaces', async () => { // spaces before and after the new password
            await as('a', 'qwerty123456'); const p = await open(); const r = await L.trySave(page, p, 'qwerty123456', '  spaced one  ', '  spaced one  ');
            r.without = await L.typedSignIn2(b, app, T, `${T}a`, 'spaced one'); r.with = await L.typedSignIn2(b, app, T, `${T}a`, '  spaced one  '); return r;
        });
        // what a save leaves, after each kind of refusal (a fresh account each)
        const kinds = {b: ['none'], c: ['wrongCurrentOnly', 'wrongpwd', NEXT, NEXT], d: ['tooShort', PASS, 'abc', 'abc'], e: ['browserEmpty', '', '', '']};
        for (const [x, [k, ...bad]] of Object.entries(kinds)) await step(`after-${k}`, async () => {
            await as(x); const p = await open(); const o = {};
            if (bad.length) o.refusal = await L.trySave(page, p, ...bad);
            o.lineBeforeSave = (await L.passwordState(p)).newPasswordLine;
            o.save = await L.trySave(page, p, PASS, NEXT, NEXT);
            await L.snap(page, `pw-after-${k}`);
            if (k === 'none') { // "Save" again with the boxes as they stand; then the next tab
                const again = await L.savePassword(page, p);
                o.saveAgain = {sent: again.requests.length, toasts: again.toasts, notice: again.state.notice, line: again.state.newPasswordLine.text};
                await L.snap(page, 'pw-save-again');
            } else {
                o.nextTab = await b.press(() => p.tabLink('contact').click(), 2500); o.nextTabState = await L.profileState(page);
            }
            return o;
        });
        await step('after-seven-seconds', async () => { // the save comes when the notice has gone by itself
            await as('f'); const p = await open(); const o = {refusal: await L.trySave(page, p, PASS, 'abc', 'abc')};
            await sleep(7500); o.waited = await L.passwordState(p); o.save = await L.trySave(page, p, PASS, NEXT, NEXT); return o;
        });
        await step('enter', async () => { // Enter in the third box
            await as('g'); const p = await open(); await L.typePasswords(p, PASS, NEXT, NEXT);
            const r = await b.press(() => p.form('password').locator('input[name="password2"]').press('Enter'), 2500);
            return {...r, toast: await L.toastNow(page), snap: (await L.snap(page, 'pw-enter')).file};
        });
        await step('longer-than-32', async () => { // an account whose password has 41 characters
            await as('z', long); const p = await open(); const r = await L.trySave(page, p, long, NEXT, NEXT);
            r.snap = (await L.snap(page, 'pw-longer-than-32')).file; r.typedLength = long.length; return r;
        });
    } finally { F.dialogs = b.dialogs; F.scriptErrors = b.errors; save(); await b.close(); }
}


// ─────────────────────────────────────────────────────────────────────────── api
async function partApi(app) {
    const {F, step, save} = facts(app, 'api');
    const T = tag(`u03aida${RUN}`), T2 = tag(`u03aidb${RUN}`), u = `${T}k`;
    await app.api.createContext({tag: T, users: [user(u, ['author'])]});
    await app.api.createContext({tag: T2, users: [{username: u, roles: ['author']}]});
    await app.api.createSubmission({tag: `${T}s`, context: T, submitter: u});
    F.seed = {T, T2};
    const b = await L.browser(app, 'api'), {page} = b;
    const rest = async (token, ctx = T, opt) => { const r = await L.restWith(app, ctx, token, opt); r.body = r.body.slice(0, 220); return r; };
    const keyOf = async (p) => (await L.apiKeyState(p)).value;
    const del = async (pg, p) => { const saved = p.waitForSave(); await p.deleteApiKeyButton().click(); await saved; await idle(pg); };
    const log = serverLog(app), from = log.mark();
    try {
        await signIn(page, u, {password: PASS, contextPath: T});
        const page2 = await b.context.newPage();
        let p = await L.openProfile(page, T, 'apiKey');
        await step('two-windows', async () => {
            const q = await L.openProfile(page2, T, 'apiKey'), o = {opened: [await keyOf(p), await keyOf(q)]};
            await p.createApiKey(); const k1 = await keyOf(p); o.k1 = k1.length; o.k1Rest = await rest(k1);
            o.secondStillShows = await L.apiKeyState(q);
            await q.createApiKey(); const k2 = await keyOf(q); o.k2Differs = k2 !== k1; o.k2Tab = await L.apiKeyState(q); await L.snap(page2, 'api-second-window-created');
            o.k1AfterSecondCreate = await rest(k1); o.k2Rest = await rest(k2); o.firstStillShowsK1 = (await keyOf(p)) === k1;
            b.answer = 'accept'; await del(page, p); // the first window's "Delete", over the second window's key
            o.k2AfterFirstDelete = await rest(k2); o.dialogs = [...b.dialogs]; return o;
        });
        await step('other-tabs', async () => {
            p = await L.openProfile(page, T, 'apiKey'); await p.createApiKey(); const k = await keyOf(p), o = {};
            const q = await L.openProfile(page, T2, 'apiKey'); o.sameInOtherJournal = (await keyOf(q)) === k;
            const s = await L.openProfile(page, null, 'apiKey'); o.sameAtSiteLevel = (await keyOf(s)) === k; o.siteUrl = strip(page.url());
            await L.snap(page, 'api-site-level');
            o.restJournal = await rest(k); o.restOther = await rest(k, T2);
            return o;
        });
        await step('enter', async () => { // Enter in the read-only key box, with a key and without one
            const o = {}; b.answer = 'dismiss'; p = await L.openProfile(page, T, 'apiKey'); await p.apiKeyBox().click();
            o.withKey = await b.press(() => p.apiKeyBox().press('Enter'), 2000); o.withKeyAfter = (await L.apiKeyState(p)).buttons;
            b.answer = 'accept'; await del(page, p); await p.apiKeyBox().click();
            o.none = await b.press(() => p.apiKeyBox().press('Enter'), 2500); const s = await L.apiKeyState(p); o.noneAfter = {length: s.length, buttons: s.buttons}; return o;
        });
        await step('norole', async () => { // Rule 12: an account with no role
            const n = `${T}norole`;
            await app.api.createContext({tag: `${T}n`, users: [user(n, ['reader'])]});
            sql(app, `delete from user_user_groups where user_id=(select user_id from users where username='${n}')`);
            const c = await L.browser(app, 'api-norole');
            try {
                await signIn(c.page, n, {password: PASS, contextPath: T});
                const q = await L.openProfile(c.page, T, 'apiKey'); await q.createApiKey();
                const k = await keyOf(q); await L.snap(c.page, 'api-norole');
                return {keyLength: k.length, state: (await L.apiKeyState(q)).buttons, rest: await rest(k)};
            } finally { await c.close(); }
        });
    } finally { F.scriptErrors = b.errors; F.serverLog = log.since(from, {only: `/${T}/`}).slice(0, 10); save(); await b.close(); }
}

// ─────────────────────────────────────────────────────────────────────────── notif
async function partNotif(app) {
    const {F, step, save} = facts(app, 'notif');
    const T = tag(`u03aidn${RUN}`), T2 = tag(`u03aido${RUN}`), u = `${T}n`;
    await app.api.createContext({tag: T, users: [user(u, ['manager'])]});
    await app.api.createContext({tag: T2, users: [{username: u, roles: ['manager']}]});
    F.seed = {T, T2};
    const b = await L.browser(app, 'notif'), {page} = b;
    const rows = async (p) => (await L.notificationsState(p)).groups.flatMap((g) => g.rows).filter((r) => r.boxes.length === 2);
    const marks = async (p) => (await rows(p)).map((r) => r.boxes.map((x) => (x.checked ? 'x' : '_') + (x.disabled ? 'd' : '')).join(''));
    try {
        await signIn(page, u, {password: PASS, contextPath: T});
        await step('tick-again', async () => {
            let p = await L.openProfile(page, T, 'notifications'); const r = (await rows(p))[1].boxes, o = {start: await marks(p)};
            await page.locator(`#${r[1].id}`).check(); await page.locator(`#${r[0].id}`).uncheck(); o.unticked = await marks(p);
            await page.locator(`#${r[0].id}`).check(); o.tickedAgain = await marks(p);
            await p.save(); o.toasts = await L.watchToasts(page, 1200); p = await L.openProfile(page, T, 'notifications'); o.reopened = await marks(p); return o;
        });
    } finally { F.dialogs = b.dialogs; F.scriptErrors = b.errors; save(); await b.close(); }
}




module.exports = {pw: partPw, api: partApi, notif: partNotif};
