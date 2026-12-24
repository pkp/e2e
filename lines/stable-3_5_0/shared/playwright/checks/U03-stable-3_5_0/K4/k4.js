// U03 "User profile" on stable-3_5_0: claim check, chunk K4 (2026-12-24): Password, Notifications, API Key; register A7, A11,
// A12, A22, A25, A27; notes td3, td5. It holds the lines main's kept scripts do not settle; those are part of the chunk's
// evidence and run beside this one:
//   shared/playwright/checks/U03/SW3/sw3.js levels|password|apikey|notif   ·   shared/playwright/checks/U03/SW2/sw2.js settings
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U03-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=pw \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/K4/k4.js
// Runs s1 and s2. PART is a comma list, default all; every part seeds its own scratch contexts. Helpers: lib.js; the parts
// `ways` and `own` also use checks/U01-stable-3_5_0/K2/lib.js (the emailed reset, the forced change, the wizard's "Users").
// STEPS=<regex> drives only the steps whose name matches.
//
//   pw      td3: every pair of failing checks, spaces, a password in the leaked lists; what the line under "New password" and
//           the boxes show after a save that follows each kind of refusal; "Save" pressed again; another tab after the save;
//           Enter in a box; an account whose password is longer than 32 characters
//   levels  one scratch account per permission level (and one with no role): password changed, Notifications saved, API key
//           created, used and deleted
//   api     two windows both open on "None"; the key on another journal's and the site-level tab;
//           Enter in the key box; keys the server cannot decode (A27)
//   notif   the greyed box ticked again; the site-level set saved, read in both journals and back
//   stale   A25: the first and the next press in the other browser after a password change: the Profile tabs and "Save", a
//           settings form, the Plugins list, "Record Decision", the submission wizard's autosave, a review form {OJS OMP};
//           the other browser signed in with "Keep me logged in" unticked
//   ways    on a server of its own (lib.js ownServer(), basePort + 78): the other ways a password changes (the wizard's
//           "Users" on one's own row, "Reset Password", the forced change) and the first tab press after each
//   own     on a server of its own: td5 (the minimum at 8, 7 and 8 characters, back to 6; a site with one journal); the Site
//           Administrator's own password and key; no API secret (Rule 12d), with and without a stored key, and put back
// Facts: facts-<part>-<run>-<app>.json; screens beside them.
const {forEachApp, signIn, signOut, record, note, idle, tag, sql, serverLog} = require('../../../probe');
const L = require('./lib.js');

const {flat, sleep, strip} = L;
const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['pw', 'levels', 'api', 'notif', 'stale', 'ways', 'own'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const ONLY = process.env.STEPS ? new RegExp(process.env.STEPS) : null;
const PASS = 'u03sk4Pass';
const NEXT = 'u03sk4Next';
const linePage = (f) => require(`../../../pages/${f}`);

function facts(app, part) {
    const F = {part, app: app.name, run: RUN, at: new Date().toISOString(), failed: []};
    const save = () => record(`facts-${part}`, F);
    const step = async (k, fn) => {
        if (ONLY && !ONLY.test(k)) return null;
        try { F[k] = await fn(); } catch (e) { F[k] = {FAILED: flat(String(e.stack || e), 600)}; F.failed.push(k); console.log(`[k4 ${app.name} ${part}] FAILED ${k}: ${flat(String(e.message || e), 250)}`); }
        save();
        return F[k];
    };
    return {F, step, save};
}
const user = (username, roles, extra = {}) => ({username, givenName: extra.given || 'Kim', familyName: extra.family || `K${username.slice(-2)}`, roles, password: extra.password || PASS});

// ─────────────────────────────────────────────────────────────────────────── pw
async function partPw(app) {
    const {F, step, save} = facts(app, 'pw');
    const T = tag(`u03sk4p${RUN}`);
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

// ─────────────────────────────────────────────────────────────────────────── levels
async function partLevels(app) {
    const {F, step, save} = facts(app, 'levels');
    const T = tag(`u03sk4l${RUN}`);
    const roles = {reader: ['reader'], author: ['author'], ...(app.name === 'ops' ? {assistant: ['editorialBoardMember']} : {reviewer: ['externalReviewer'], assistant: ['funding'], copyeditor: ['copyeditor']}),
        sectionEditor: ['sectionEditor'], editor: app.name === 'ops' ? ['manager'] : ['editor'], manager: ['manager']};
    await app.api.createContext({tag: T, users: [...Object.entries(roles).map(([k, r]) => user(`${T}${k.toLowerCase()}`, r)), user(`${T}norole`, ['reader'])]});
    sql(app, `delete from user_user_groups where user_id=(select user_id from users where username='${T}norole')`);
    F.seed = T;
    for (const k of [...Object.keys(roles), 'norole']) await step(k, async () => {
        const u = `${T}${k.toLowerCase()}`, b = await L.browser(app, k), {page} = b, o = {};
        try {
            await signIn(page, u, {password: PASS, contextPath: T});
            let p = await L.openProfile(page, T, 'password');
            const r = await L.trySave(page, p, PASS, NEXT, NEXT); o.password = {toasts: r.toasts, notice: r.notice, boxes: r.boxes, line: r.line};
            p = await L.openProfile(page, T, 'notifications');
            const s0 = await L.notificationsState(p), box = s0.groups[0].rows[0].boxes[1];
            o.groups = s0.groups.map((g) => `${g.group}: ${g.rows.map((x) => x.sentence).filter(Boolean).join(' | ')}`);
            await page.locator(`#${box.id}`).check(); await p.save(); o.notifToast = await L.watchToasts(page, 1200);
            p = await L.openProfile(page, T, 'notifications'); o.notifKept = await page.locator(`#${box.id}`).isChecked();
            p = await L.openProfile(page, T, 'apiKey'); o.before = (await L.apiKeyState(p)).value;
            await p.createApiKey(); const s1 = await L.apiKeyState(p); o.created = {length: s1.length, buttons: s1.buttons, inTab: s1.inTab};
            await L.snap(page, `lv-${k}-key`);
            o.rest = {own: await L.restWith(app, T, s1.value), users: await L.restWith(app, T, s1.value, {endpoint: 'users'})};
            for (const x of Object.values(o.rest)) x.body = x.body.slice(0, 120);
            const saved = p.waitForSave(); await p.deleteApiKeyButton().click(); await saved; await idle(page);
            const s2 = await L.apiKeyState(p); o.deleted = {value: s2.value, buttons: s2.buttons, inTab: s2.inTab};
            o.restAfter = await L.restWith(app, T, s1.value);
            o.dialogs = b.dialogs; o.scriptErrors = b.errors;
            await signOut(page); o.signIn = await L.typedSignIn(page, app, T, u, NEXT); return o;
        } finally { await b.close(); }
    });
    save();
}

// ─────────────────────────────────────────────────────────────────────────── api
async function partApi(app) {
    const {F, step, save} = facts(app, 'api');
    const T = tag(`u03sk4a${RUN}`), T2 = tag(`u03sk4b${RUN}`), u = `${T}k`;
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
        await step('undecodable', async () => { // A27: the shapes the entry names, then the other ends
            p = await L.openProfile(page, T, 'apiKey'); const k = await keyOf(p), [h, y, s] = k.split('.'), o = {};
            const flip = s[0] === 'A' ? 'B' : 'A';
            const shapes = {valid: k, 'two parts': `${h}.${y}`, 'made up': 'abc', 'made up, long': 'not-an-api-token-0123456789abcdef', 'one part': h, 'four parts': `${k}.x`, 'payload no base64': `${h}.!!!!.${s}`, 'signature changed': `${h}.${y}.${flip}${s.slice(1)}`, 'end cut by 10': k.slice(0, -10), 'space around': ` ${k} `};
            for (const [n, t] of Object.entries(shapes)) o[n] = await rest(t);
            for (const n of ['valid', 'two parts', 'made up']) o[`${n}, in the address`] = await rest(shapes[n], T, {how: 'param'});
            return o;
        });
        await step('enter', async () => { // Enter in the read-only key box, with a key and without one
            const o = {}; b.answer = 'dismiss'; p = await L.openProfile(page, T, 'apiKey'); await p.apiKeyBox().click();
            o.withKey = await b.press(() => p.apiKeyBox().press('Enter'), 2000); o.withKeyAfter = (await L.apiKeyState(p)).buttons;
            b.answer = 'accept'; await del(page, p); await p.apiKeyBox().click();
            o.none = await b.press(() => p.apiKeyBox().press('Enter'), 2500); const s = await L.apiKeyState(p); o.noneAfter = {length: s.length, buttons: s.buttons}; return o;
        });
    } finally { F.scriptErrors = b.errors; F.serverLog = log.since(from, {only: `/${T}/`}).slice(0, 10); save(); await b.close(); }
}

// ─────────────────────────────────────────────────────────────────────────── notif
async function partNotif(app) {
    const {F, step, save} = facts(app, 'notif');
    const T = tag(`u03sk4n${RUN}`), T2 = tag(`u03sk4o${RUN}`), u = `${T}n`;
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
        await step('site-level', async () => {
            const o = {}; let s = await L.openProfile(page, null, 'notifications'); o.url = strip(page.url()); o.start = await marks(s);
            const r = (await rows(s)), last = r[r.length - 1].boxes; o.lastRow = r[r.length - 1].sentence;
            await page.locator(`#${last[0].id}`).uncheck(); await s.save(); o.toasts = await L.watchToasts(page, 1200);
            await L.snap(page, 'notif-site-saved');
            o.journal = await marks(await L.openProfile(page, T, 'notifications')); o.other = await marks(await L.openProfile(page, T2, 'notifications'));
            s = await L.openProfile(page, null, 'notifications'); o.siteReopened = await marks(s); return o;
        });
    } finally { F.dialogs = b.dialogs; F.scriptErrors = b.errors; save(); await b.close(); }
}

// ─────────────────────────────────────────────────────────────────────────── stale (A25)
async function changeIn(app, T, u, from = PASS, to = NEXT) { // browser A: the change on the Password tab
    const a = await L.browser(app, 'A');
    try { await signIn(a.page, u, {password: from, contextPath: T}); const p = await L.openProfile(a.page, T, 'password'); const r = await L.trySave(a.page, p, from, to, to); return {toasts: r.toasts, notice: r.notice, stays: strip((await a.page.reload()).url())}; } finally { await a.close(); }
}
async function back(b, T, u, url, to = NEXT) { // B: a full load, then the sign-in it asks for
    const o = {}; await b.page.goto(url, {timeout: 30000}).catch((e) => { o.goto = flat(e.message, 120); });
    o.url = strip(b.page.url()); o.loginForm = await b.page.locator('form#login').count();
    if (o.loginForm) {
        await b.page.locator('input#username').fill(u); await b.page.locator('input#password').fill(to); await b.page.locator('form#login button[type="submit"]').click();
        await b.page.waitForURL((x) => !/\/login/.test(x.pathname), {timeout: 30000}).catch(() => {}); await idle(b.page).catch(() => {}); o.after = strip(b.page.url());
    }
    return o;
}
async function partStale(app) {
    const {F, step, save} = facts(app, 'stale');
    const T = tag(`u03sk4s${RUN}`), n = (x) => `${T}${x}`, OPS = app.name === 'ops';
    await app.api.createContext({tag: T, users: [user(n('au'), ['author']), user(n('av'), ['author']), user(n('aw'), ['author']), user(n('ax'), ['author']), user(n('ay'), ['author']), user(n('ma'), ['manager']), user(n('mb'), ['manager']), user(n('mc'), ['manager']),
        ...(OPS ? [] : [user(n('ra'), ['externalReviewer']), user(n('rb'), ['externalReviewer'])])]});
    const sub = await app.api.createSubmission({tag: `${T}s`, context: T, submitter: n('ax')});
    const draft = await app.api.createSubmission({tag: `${T}d`, context: T, submitter: n('aw'), submitted: false});
    const draft2 = await app.api.createSubmission({tag: `${T}e`, context: T, submitter: n('ay'), submitted: false});
    const rev = OPS ? null : await app.api.createSubmission({tag: `${T}r`, context: T, submitter: n('ax'), decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: n('ra')}, {username: n('rb')}]}]});
    F.seed = {T, sub: sub.submissionId, draft: draft.submissionId, rev: rev && rev.submissionId}; save();
    const withB = async (u, fn, opt = {}) => { const b = await L.browser(app, u); try { await signIn(b.page, n(u), {password: PASS, contextPath: T, ...opt}); return await fn(b); } finally { await b.close(); } };

    await step('tabs', () => withB('au', async (b) => {
        const o = {}, p = await L.openProfile(b.page, T, 'identity'); await p.open('contact'); await p.open('identity');
        o.change = await changeIn(app, T, n('au')); o.presses = [];
        for (const t of ['roles', 'contact', 'public', 'password', 'notifications', 'apiKey', 'identity']) {
            const r = await b.press(() => p.tabLink(t).click({timeout: 5000}), 3500);
            o.presses.push({tab: t, ...r, state: await L.profileState(b.page), snap: (await L.snap(b.page, `stale-tab-${t}`, 6000)).file});
        }
        const i = b.page.locator('#identityForm input[name="preferredAvatarInitials"]'); await i.fill('ZQ').catch(() => {});
        o.save = {...(await b.press(() => b.page.locator('#identityForm').getByRole('button', {name: 'Save', exact: true}).click({timeout: 5000}), 4000)), state: await L.profileState(b.page)};
        o.back = await back(b, T, n('au'), p.url('identity')); o.initials = await b.page.locator('#identityForm input[name="preferredAvatarInitials"]').inputValue({timeout: 15000}).catch((e) => flat(e.message, 80)); return o;
    }));
    await step('save', () => withB('av', async (b) => { // "Keep me logged in" unticked; a Contact "Save" as the first request
        const o = {}, p = await L.openProfile(b.page, T, 'contact'), box = b.page.locator('#contactForm input[name="phone"]');
        await box.fill('555 0115'); await b.page.locator('#contactForm select[name="country"]').selectOption({label: 'Canada'}); o.change = await changeIn(app, T, n('av'));
        const sv = () => p.form('contact').getByRole('button', {name: 'Save', exact: true}).click({timeout: 5000});
        o.first = {...(await b.press(sv, 6000)), state: await L.profileState(b.page), phone: await box.inputValue({timeout: 2000}).catch(() => null),
            button: await p.form('contact').getByRole('button', {name: 'Save', exact: true}).evaluate((e) => ({disabled: e.disabled, cls: e.className})).catch(() => null)};
        await L.snap(b.page, 'stale-save-first', 6000);
        o.second = {...(await b.press(sv, 4000)), state: await L.profileState(b.page)};
        for (const t of ['public', 'identity']) o[`then-${t}`] = {...(await b.press(() => p.tabLink(t).click({timeout: 5000}), 3000)), state: await L.profileState(b.page)}; // a tab after the dropped "Save"
        o.back = await back(b, T, n('av'), p.url('contact')); o.phoneStored = await box.inputValue({timeout: 15000}).catch(() => null); return o;
    }, {remember: false}));
    await step('masthead', () => withB('ma', async (b) => {
        const {page} = b, o = {}, url = `/index.php/${T}/en/management/settings/context`;
        await page.goto(url); const box = page.locator('input[id^="masthead-acronym-control-en"]').first(); await box.waitFor({timeout: 60000}); await idle(page);
        const form = page.locator('form.pkpForm').filter({has: box}).first(), country = form.locator('select[id^="masthead-country"]').first();
        o.before = await box.inputValue(); await box.fill('ZQK4'); if (await country.count() && !(await country.inputValue())) await country.selectOption({index: 5});
        o.change = await changeIn(app, T, n('ma')); const seen = new Set();
        o.first = await b.press(async () => { await form.getByRole('button', {name: 'Save', exact: true}).first().click({timeout: 5000}); for (let i = 0; i < 25; i++) { const t = flat(await form.locator('.pkpFormPage__status').first().innerText({timeout: 200}).catch(() => ''), 80); if (t) seen.add(t); const m = await L.toastNow(page); if (m) seen.add(`notice: ${m}`); await sleep(200); } }, 500);
        o.statuses = [...seen]; o.box = await box.inputValue(); await L.snap(page, 'stale-masthead', 8000);
        o.second = await b.press(() => form.getByRole('button', {name: 'Save', exact: true}).first().click({timeout: 5000}), 4000);
        o.secondStatus = [flat(await form.locator('.pkpFormPage__status').first().innerText({timeout: 500}).catch(() => ''), 200), await L.toastNow(page), flat(await form.locator('.pkpFormPage__footer, .pkpFormPages__buttons').first().innerText({timeout: 500}).catch(() => ''), 300)]; o.secondDialog = flat(await page.locator('[role="dialog"]:visible').last().innerText({timeout: 1500}).catch(() => null), 300); await L.snap(page, 'stale-masthead-second', 8000);
        o.back = await back(b, T, n('ma'), url); await box.waitFor({timeout: 30000}).catch(() => {}); o.stored = await box.inputValue({timeout: 5000}).catch(() => null); return o;
    }));
    await step('plugins', () => withB('mb', async (b) => {
        const {WebsitePluginsPage} = require(`${L.REPO}/shared/playwright/pages/PluginsPages.js`), pl = new WebsitePluginsPage(b.page, T), o = {};
        await pl.goto(); if (!(await pl.list.filterForm.isVisible())) await pl.list.searchLink.click(); await pl.list.nameBox.fill('zqk4'); o.rows = await pl.list.pluginRows.count();
        o.change = await changeIn(app, T, n('mb'));
        const read = async () => ({rows: await pl.list.pluginRows.count(), spinners: await b.page.locator('.pkp_spinner.is_visible:visible, .pkp_loading:visible').count(), spinning: await b.page.locator('[class*="spinner"]').evaluateAll((e) => e.filter((x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden' && getComputedStyle(x).opacity !== '0').map((x) => x.className)), box: await pl.list.nameBox.inputValue({timeout: 1500}).catch(() => null), toast: await L.toastNow(b.page)});
        o.before = await read();
        o.first = {...(await b.press(() => pl.list.filterButton.click({timeout: 5000}), 6000)), ...(await read())}; await L.snap(b.page, 'stale-plugins', 8000);
        o.second = {...(await b.press(() => pl.list.filterButton.click({timeout: 5000}), 5000)), ...(await read())}; return o;
    }));
    await step('decision', () => withB('mc', async (b) => {
        const {page} = b, o = {}, id = sub.submissionId, db = () => sql(app, `select status, stage_id, (select count(*) from edit_decisions d where d.submission_id=s.submission_id) from submissions s where submission_id=${id}`);
        const url = `/index.php/${T}/en/dashboard/editorial?workflowSubmissionId=${id}`;
        await page.goto(url); await idle(page); const act = page.getByRole('button', {name: 'Decline Submission', exact: true}).first();
        await act.waitFor({timeout: 60000}); await act.click(); const rec = page.getByRole('button', {name: 'Record Decision', exact: true}); await rec.waitFor({timeout: 60000});
        await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'detached', timeout: 20000}).catch(() => {}); await idle(page); await sleep(1500);
        o.before = db(); o.url = strip(page.url()); await L.snap(page, 'stale-decision-ready'); o.change = await changeIn(app, T, n('mc'));
        const since = new Date(); o.first = await b.press(() => rec.click({timeout: 8000}), 6000); await L.snap(page, 'stale-decision', 10000);
        o.window = flat(await page.locator('[role="dialog"]:visible').last().innerText({timeout: 2000}).catch(() => null), 400); o.recordButton = await rec.count(); o.dbAfter = db();
        o.buttons = await page.locator('[role="dialog"]:visible').last().locator('a, button').allInnerTexts().catch(() => null);
        const view = page.locator('[role="dialog"]:visible').last().getByRole('link', {name: 'View Submission', exact: true}).or(page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'View Submission', exact: true}));
        if (await view.count()) { o.view = await b.press(() => view.first().click({timeout: 5000}), 4000); o.viewUrl = strip(page.url()); }
        o.back = await back(b, T, n('mc'), url); await idle(page).catch(() => {}); await sleep(1500); o.stillOffered = await act.isVisible().catch(() => null); await L.snap(page, 'stale-decision-back');
        o.mailToAuthor = await app.mail.count({to: `${n('ax')}@mail.test`, since}).catch(() => null); o.dbEnd = db(); return o;
    }));
    // the autosave as the first request; then a second one (aw), or a reload at once (ay)
    for (const [who, D] of [['aw', draft], ['ay', draft2]]) await step(`autosave-${who}`, () => withB(who, async (b) => {
        const {waitForEditorReady} = require('../../../support/richtext.js'), {page} = b, o = {}, TI = 'titleAbstract-title-control-en', url = `/index.php/${T}/en/submission?id=${D.submissionId}`;
        const title = async () => { await waitForEditorReady(page, TI).catch(() => {}); return page.evaluate((x) => window.tinymce && window.tinymce.get(x) && window.tinymce.get(x).getContent(), TI).catch(() => null); };
        const type = async (t) => { await page.frameLocator(`#${TI}_ifr`).locator('body').click(); await page.keyboard.press('Control+A'); await page.keyboard.type(t, {delay: 60}); };
        const read = async () => ({footer: flat(await page.locator('.submissionWizard__lastSaved').innerText({timeout: 2000}).catch(() => null), 120), window: flat(await page.locator('[role="dialog"]:visible').last().innerText({timeout: 1500}).catch(() => null), 300), title: await title()});
        await page.goto(url); const t0 = Date.now(); await page.locator('.pkpSteps').waitFor({timeout: 60000}); await idle(page); o.step = flat(await page.locator('.pkpSteps__step__label--current').first().innerText().catch(() => null)); o.before = await read();
        o.change = await changeIn(app, T, n(who)); await sleep(Math.max(0, t0 + 75000 - Date.now()));
        o.first = {...(await b.press(() => type(`Zqk4 first ${T}`), 7000)), ...(await read())}; await L.snap(page, `stale-autosave-${who}-first`, 8000);
        if (who === 'aw') o.second = {...(await b.press(() => type(`Zqk4 second ${T}`), 68000)), ...(await read())}; await L.snap(page, `stale-autosave-${who}-second`, 8000);
        o.back = await back(b, T, n(who), url); await page.locator('.pkpSteps').waitFor({timeout: 60000}).catch(() => {}); await idle(page).catch(() => {}); o.reopened = await read(); await L.snap(page, `stale-autosave-${who}-back`);
        o.stored = sql(app, `select setting_value from publication_settings ps join publications p on p.publication_id=ps.publication_id where p.submission_id=${D.submissionId} and setting_name='title' and locale='en'`); return o;
    }));
    for (const [x, how] of OPS ? [] : [['ra', 'Save for Later'], ['rb', 'Submit Review']]) await step(`review-${x}`, () => withB(x, async (b) => {
        const M = linePage('ReviewerPages.js'), {page} = b, o = {how}, W = M.ReviewWizardPage || M.ReviewerWizardPage || Object.values(M).find((c) => typeof c === 'function' && c.prototype && c.prototype.typeComments), w = new W(page, T), id = rev.submissionId;
        await w.goto(id); await w.accept(); await w.continueToStep3Button.click(); await w.expectStep(3); await w.typeComments(`Zqk4 comment of ${x}`);
        if (app.name === 'ojs') { const r = page.locator('select[name="recommendation"]'); await r.selectOption({label: 'Accept Submission'}); o.recommendation = await r.evaluate((e) => e.selectedOptions[0].text); }
        const db = () => sql(app, `select step, date_completed, (select count(*) from submission_comments c where c.assoc_id=r.review_id) from review_assignments r where submission_id=${id} and reviewer_id=(select user_id from users where username='${n(x)}')`);
        o.before = db(); o.change = await changeIn(app, T, n(x));
        const go = async () => { if (how === 'Save for Later') return w.saveForLaterButton.click({timeout: 5000}); await w.submitReviewButton.click({timeout: 5000}); await w.confirmDialog().getByRole('button', {name: 'OK', exact: true}).click({timeout: 8000}); };
        const read = async () => ({url: strip(page.url()), toast: await L.toastNow(page), spinners: await page.locator('.pkp_spinner:visible').count(), h2: await page.locator('main h2:visible').allInnerTexts().catch(() => null), step: flat(await page.locator('#reviewTabs li[aria-selected="true"], .ui-tabs-active').first().innerText({timeout: 1500}).catch(() => null), 40)});
        o.first = {...(await b.press(go, 6000)), ...(await read())}; await L.snap(page, `stale-review-${x}`, 8000);
        o.second = {...(await b.press(go, 4000)), ...(await read())}; o.dbAfter = db();
        o.back = await back(b, T, n(x), w.url(id, 3)); await sleep(3000); o.comments = flat(await w.commentsBody.innerText({timeout: 15000}).catch(() => null), 200); await L.snap(page, `stale-review-${x}-back`); return o;
    }));
}

// ─────────────────────────────────────────────────────────────────────────── ways (A25, last paragraph)
async function partWays(app) {
    const {F, step, save} = facts(app, 'ways');
    const T = tag(`u03sk4w${RUN}`), n = (x) => `${T}${x}`;
    const ctx = await app.api.createContext({tag: T, users: [user(n('ad'), ['manager']), user(n('re'), ['author']), user(n('fo'), ['author']), user(n('ot'), ['author'])]});
    F.seed = {T, id: ctx.contextId};
    const own = await L.ownServer(app), A = own.app;
    const K = require('../../U01-stable-3_5_0/K2/lib.js').toolkit(A, 'ways');
    const g = own.psql('select user_group_id from user_groups where role_id=1 limit 1');
    own.psql(`insert into user_user_groups (user_group_id, user_id, date_start) values (${g}, (select user_id from users where username='${n('ad')}'), now() - interval '1 day')`);
    const stale = async (u, change) => { // B on Profile, the change made elsewhere, B's first and second press, a full load
        const b = await L.browser(A, u); try {
            await signIn(b.page, n(u), {password: PASS, contextPath: T}); const p = await L.openProfile(b.page, T, 'identity'), o = {};
            o.change = await change(); o.first = {...(await b.press(() => p.tabLink('contact').click({timeout: 5000}), 4000)), state: await L.profileState(b.page)}; await L.snap(b.page, `ways-${u}-first`, 6000);
            o.second = {...(await b.press(() => p.tabLink('roles').click({timeout: 5000}), 3500)), state: await L.profileState(b.page)}; o.back = await back(b, T, n(u), p.url('identity')); return o;
        } finally { await b.close(); }
    };
    const setPassword = async (page, username, name) => { // the wizard's "Users" › "Edit User": a new password typed twice
        const form = await K.openEdit(page, ctx.contextId, username);
        const boxes = await form.locator('input[type="password"]').evaluateAll((e) => e.map((x) => x.name)); await K.fill(form, {password: NEXT, password2: NEXT});
        await L.snap(page, `ways-${name}-typed`); return {boxes, ...(await K.pressOK(page, form)), toast: await L.toastNow(page), snap: (await L.snap(page, `ways-${name}-saved`)).file};
    };
    const admin = async (username, password, fn) => { const a = await K.browser(); try { await signIn(a.page, username, {password}); return await fn(a.page); } finally { await a.close(); } };
    try {
        await step('own-row', () => stale('ad', () => admin(n('ad'), PASS, (page) => setPassword(page, n('ad'), 'own'))));
        await step('other-row', () => stale('ot', () => admin('admin', undefined, (page) => setPassword(page, n('ot'), 'other')))); // the control the entry does not name
        await step('emailed-reset', () => stale('re', async () => { const a = await K.browser(); try { const r = await K.askReset(a.page, T, `${n('re')}@mail.test`, 'reset-asked'); const m = await K.resetMail(`${n('re')}@mail.test`, r.since); await a.page.goto(m.link); await K.settle(a.page); const s = await K.saveReset(a.page, NEXT, NEXT, 'reset-saved'); return {url: s.url, text: s.text}; } finally { await a.close(); } }));
        await step('forced', async () => { const flagged = await admin('admin', undefined, (page) => K.flag(page, ctx.contextId, n('fo'))).catch((e) => flat(e.message, 200));
            own.psql(`update users set must_change_password=0 where username='${n('fo')}'`); // B signs in first, then the flag is put back
            const r = await stale('fo', async () => { own.psql(`update users set must_change_password=1 where username='${n('fo')}'`); const a = await K.browser(); try { await K.login(a, T, n('fo'), PASS, 'forced-divert'); const c = await K.change(a.page, PASS, NEXT, NEXT, 'forced-changed'); return {url: c.url, h1: c.h1}; } finally { await a.close(); } }); return {flagged, ...r}; });
    } finally { F.toolkit = {crashes: K.facts.crashes, dialogs: K.facts.dialogs}; save(); own.close(); }
}

// ─────────────────────────────────────────────────────────────────────────── own (td5, Rule 12d, the Site Administrator)
async function partOwn(app) {
    const {F, step, save} = facts(app, 'own');
    const T = tag(`u03sk4c${RUN}`), n = (x) => `${T}${x}`;
    await app.api.createContext({tag: T, users: [user(n('p'), ['author']), user(n('k'), ['author']), user(n('m'), ['author'])]});
    F.seed = T;
    const own = await L.ownServer(app), A = own.app, {table} = app.contextTables;
    const D = await L.browser(A, 'admin'), U = await L.browser(A, 'user');
    const {SiteSettingsPage} = linePage('SiteSettingsPages.js');
    const site = new SiteSettingsPage(D.page), min = () => own.psql('select min_password_length from site');
    const top = async () => { await D.page.goto('about:blank'); await site.goto(); await site.openTop('Site Setup'); return (await site.sideTabs('Site Setup').allInnerTexts()).map((x) => flat(x, 60)); };
    const press = (f) => D.press(() => f.form.getByRole('button', {name: 'Save', exact: true}).first().click({timeout: 8000}), 3000);
    const hint = async (label) => { const p = await L.openProfile(U.page, T, 'password'); const s = await L.passwordState(p); await L.snap(U.page, label); return s.newPasswordLine.text; };
    const rest = async (k) => { const r = await L.restWith(A, T, k); r.body = r.body.slice(0, 260); return r; };
    try {
        await signIn(D.page, 'admin'); await signIn(U.page, n('p'), {password: PASS, contextPath: T});
        await step('policy', async () => {
            const o = {journals: own.psql(`select count(*) from ${table}`), sideTabs: await top()}; let f = await site.settings();
            o.number = await f.minPasswordLength.inputValue(); o.label = flat(await D.page.locator('label[for^="siteConfig-minPasswordLength-control"]').first().innerText().catch(() => null)); o.name = await f.siteName().inputValue(); await L.snap(D.page, 'own-settings');
            o.hint6 = await hint('own-hint-6');
            await f.minPasswordLength.fill('8'); o.saveNameless = await press(f); o.namelessShown = flat(await f.form.innerText(), 700); await L.snap(D.page, 'own-settings-nameless'); o.minNameless = min();
            await f.siteName().fill('K4 Site'); const fr = f.siteName('fr_CA'); if (await fr.count()) { const lb = f.languageButton('French'); if (!(await fr.isVisible()) && await lb.count()) await lb.click(); await fr.fill('K4 Site fr').catch(() => {}); }
            o.save = await press(f); o.min = min(); o.hint8 = await hint('own-hint-8');
            let p = await L.openProfile(U.page, T, 'password'); o.seven = await L.trySave(U.page, p, PASS, 'abcdefg', 'abcdefg'); await L.snap(U.page, 'own-seven');
            p = await L.openProfile(U.page, T, 'password'); o.sevenMismatch = await L.trySave(U.page, p, PASS, 'abcdefg', 'abcdefh');
            p = await L.openProfile(U.page, T, 'password'); o.eight = await L.trySave(U.page, p, PASS, 'abcdefgh', 'abcdefgh'); await L.snap(U.page, 'own-eight');
            await top(); f = await site.settings(); o.reopened = await f.minPasswordLength.inputValue(); await f.minPasswordLength.fill('6'); await press(f); o.minBack = min(); o.hintBack = await hint('own-hint-back');
            p = await L.openProfile(U.page, T, 'password'); o.sixAgain = await L.trySave(U.page, p, 'abcdefgh', 'abcdef', 'abcdef'); return o;
        });
        await step('admin', async () => { // the Site Administrator's own password and key, at the site level
            const o = {}; let p = await L.openProfile(D.page, null, 'apiKey'); o.url = strip(D.page.url()); await p.createApiKey(); const s = await L.apiKeyState(p); o.created = {length: s.length, buttons: s.buttons, inTab: s.inTab}; await L.snap(D.page, 'own-admin-key');
            o.rest = await rest(s.value); const saved = p.waitForSave(); await p.deleteApiKeyButton().click(); await saved; await idle(D.page); o.deleted = (await L.apiKeyState(p)).value; o.restAfter = await rest(s.value);
            p = await L.openProfile(D.page, null, 'password'); o.password = await L.trySave(D.page, p, 'admin', NEXT, NEXT); o.stays = strip((await D.page.reload()).url()); return o;
        });
        await step('no-secret', async () => { // one account with a stored key, one without
            const o = {}, read = async (u, label) => { await signIn(U.page, n(u), {password: PASS, contextPath: T}); const p = await L.openProfile(U.page, T, 'apiKey'); const toasts = await L.watchToasts(U.page, 2500); const s = await L.apiKeyState(p); await L.snap(U.page, label); return {...s, toasts}; };
            await signIn(U.page, n('k'), {password: PASS, contextPath: T}); let p = await L.openProfile(U.page, T, 'apiKey'); await p.createApiKey(); const k = (await L.apiKeyState(p)).value; o.restBefore = await rest(k);
            own.secret(false); await sleep(2500);
            o.withKey = await read('k', 'own-no-secret-key'); o.withoutKey = await read('m', 'own-no-secret-none'); { const q = await L.openProfile(D.page, null, 'apiKey'); o.admin = await L.apiKeyState(q); await L.snap(D.page, 'own-no-secret-admin'); }
            o.tabPress = await U.press(async () => { const q = await L.openProfile(U.page, T, 'identity'); await q.tabLink('apiKey').click(); }, 2500); o.tabPressToast = await L.toastNow(U.page);
            o.rest = await rest(k); o.restMadeUp = await rest('abc'); own.secret(true); await sleep(2500);
            await signIn(U.page, n('k'), {password: PASS, contextPath: T}); p = await L.openProfile(U.page, T, 'apiKey'); o.sameKeyBack = (await L.apiKeyState(p)).value === k; o.restBack = await rest(k); return o;
        });
        await step('one-journal', async () => {
            own.psql(`truncate submissions cascade; delete from ${table} where path <> '${T}'`); const o = {journals: own.psql(`select count(*) from ${table}`), sideTabs: await top()}; await L.snap(D.page, 'own-one-journal');
            o.lengthBox = await D.page.locator('[id^="siteConfig-minPasswordLength-control"]').count(); await signIn(U.page, n('m'), {password: PASS, contextPath: T}); o.hint = await hint('own-one-journal-hint'); return o;
        });
    } finally { F.dialogs = [...D.dialogs, ...U.dialogs]; F.scriptErrors = [...D.errors, ...U.errors]; save(); await D.close(); await U.close(); own.close(); }
}

forEachApp(async (app) => {
    const run = {pw: partPw, levels: partLevels, api: partApi, notif: partNotif, stale: partStale, ways: partWays, own: partOwn};
    for (const p of PARTS) {
        const t0 = Date.now(); let ok = 'done';
        try { await run[p](app); } catch (e) { ok = 'FAILED'; console.log(`[k4 ${app.name} ${p}] FAILED ${String(e.stack || e).split('\n').slice(0, 6).join(' | ')}`); }
        console.log(`[k4 ${app.name} ${p}] ${ok} ${Math.round((Date.now() - t0) / 1000)}s`);
        note(`k4 (${RUN}): PART ${p} of checks/U03-stable-3_5_0/K4/k4.js; facts-${p}-${RUN}-${app.name}.json in ccK4/`);
    }
});
