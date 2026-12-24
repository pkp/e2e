// U03 "User profile" on stable-3_5_0: claim check, chunk K3 (2026-12-24): the Roles tab, the Public tab, the banner of a role
// not yet started, the privacy link; register A2, A4, A5, A6, A9, A14, A20, OMP1, OPS1; notes td1, td2. It holds the lines
// main's kept scripts do not settle. Those scripts are part of the chunk's evidence and run beside this one:
//   shared/playwright/checks/U03/SW2/sw2.js levels|roles|public|banner|closed|exactone|settings (exactone: exclusive lock, after closed)
//   shared/playwright/checks/U03/SW3/sw3.js roles · U03/I07/i07.js · U03/I28/i28.js (PHASES=l70,lv) · K2/k2.js beside this folder, PART=dated
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U03-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=interests \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U03-stable-3_5_0/K3/k3.js
// Runs s1 and s2. PART is a comma list, default all; every part seeds its own scratch contexts. Helpers: lib.js.
//
//   interests  td1, td2: a saved interest looked up by part, by all but its last letter, in full, in other letter case, by a
//              user of the journal, of another journal; an unsaved one; Save unchanged twice, a chip removed, the manager's
//              "View more details" at each state; a word typed and not ended, then "Save"; a chip added or removed only, then
//              another tab; an interest with "&"
//   register   A20: visitors on the site-wide Register page with the list typed with and without the space, the known word
//              first and second, then the first visitor's Roles "Save"; the journal's own Register page
//   roles      the "Allow user self-registration" box on an editorial role and on a new role of level Author; a journal not
//              public in the fold and on the site-level list; a reviewer with an open request who gives "Reviewer" up; an
//              author's submission address after giving "Author" up; Save with a waiting role (row set with sql())
//   public     pictures wider or taller than 150 on one side; a file dropped on the upload area; the refused .gif over a .gif and
//              over a .png with both addresses opened after; an upload and "Delete" with an unsaved homepage and bio typed;
//              the "Editorial History" page
//   own        on a copy of the fleet's database with its own server (lib.js ownServer(), basePort + 77): one journal open to
//              registrations beside a closed one: both tabs, the Save on the closed one (A4), the review request after it;
//              "Reader" and the reviewer role with self-registration off: Register page and profile; the site's Privacy Statement
//              written, the site-level link before and after (A14); a journal's emptied statement and its link (Rule 14)
const {forEachApp, launch, signIn, signOut, record, note, idle, tag, sql, serverLog, outFile} = require('../../../probe');
const L = require('./lib.js');

const {flat, sleep, rel, REG, A4, PRIV} = L;
const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['interests', 'register', 'roles', 'public', 'own'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const PASS = 'u03sk3Pass1';
const page0 = (f) => require(`../../../pages/${f}`);
const uid = (app, u) => sql(app, `select user_id from users where username='${u}'`).trim();
const boxesOf = (r) => r.sections.filter((s) => !s.inFold && s.boxes.length).map((s) => s.boxes.map((b) => b.label + (b.checked ? ' [x]' : ''))).flat();
const held = (app, u) => sql(app, `select ug.context_id, ug.user_group_id, coalesce((select setting_value from user_group_settings s where s.user_group_id=ug.user_group_id and s.setting_name='name' and s.locale='en'),''), uug.date_start, uug.date_end from user_user_groups uug join user_groups ug on ug.user_group_id=uug.user_group_id where uug.user_id=${uid(app, u)} order by 1,2,4`).split('\n').filter(Boolean);

function facts(app, part) {
    const F = {};
    const step = async (k, fn) => {
        try { F[k] = await fn(); } catch (e) { F[k] = {FAILED: flat(e.stack || e, 700)}; console.log(`[k3 ${RUN}] ${app.name} ${part} ${k} FAILED`, F[k].FAILED); }
        record(`facts-${part}`, F);
        return F[k];
    };
    return {F, step};
}
/** A browser with main's dialog recorder; everything it answered is `b.d.seen`. */
async function open(app, list) {
    const b = await launch(app);
    b.d = L.dialogRecorder(b.page);
    list.push(b);
    return b;
}
const since = (d, n) => d.seen.slice(n).map((x) => `${x.type}: ${x.message} -> ${x.answered}`);

const parts = {
    async interests(app, {step}, list) {
        const t = tag(`u03sk3i${RUN}`), t2 = tag(`u03sk3j${RUN}`), sfx = t.slice(-5);
        const w = {low: `glaciology${sfx}`, two: `river ecology ${sfx}`, cap: `Zoology${sfx}`, amp: `R&D ${sfx}`, unsaved: `unsaved${sfx}`, loose: `loose${sfx}`, late: `late${sfx}`};
        const U = {au: `${t}au`, mg: `${t}mg`, rd: `${t}rd`, ot: `${t2}ot`};
        await app.api.createContext({tag: t, users: [{username: U.au, givenName: 'Ada', familyName: 'Interest', roles: ['author']}, {username: U.mg, givenName: 'Mia', familyName: 'Manager', roles: ['manager']}, {username: U.rd, givenName: 'Rod', familyName: 'Reader', roles: ['reader']}]});
        await app.api.createContext({tag: t2, users: [{username: U.ot, givenName: 'Ola', familyName: 'Other', roles: ['reader']}]});
        const A = await open(app, list), M = await open(app, list);
        await signIn(M.page, U.mg, {contextPath: t});
        await signIn(A.page, U.au, {contextPath: t});
        const chips = (p) => p.interestChips().allInnerTexts();
        const more = async (name) => {
            const r = await REG.readManagerEdit(M.page, {...app, contextPath: t}, U.au, [w.low, w.two, w.cap, w.amp]);
            await L.snap(M.page, name, {png: false});
            return r.aroundInterests || r;
        };
        let p = await L.openProfile(A.page, t, 'roles');
        await step('start', async () => { await L.snap(A.page, 'i01-start'); const r = await L.readRoles(A.page); return {boxes: boxesOf(r), interests: r.interests, formTail: r.formTail, manager: await more('i02-manager-start')}; });
        await step('unsavedLookup', async () => {
            await p.addInterest(w.unsaved);
            const mp = await L.openProfile(M.page, t, 'roles');
            const r = await L.suggest(M.page, mp, w.unsaved);
            await L.removeChip(A.page, w.unsaved);
            return {inFull: r, ownChips: await chips(p)};
        });
        await step('save', async () => {
            await p.addInterest(w.low); await p.addInterest(w.two, {terminator: ','}); await p.addInterest(w.cap); await p.addInterest(w.amp);
            const save = await L.pressSave(A.page, p, A.d);
            const same = await chips(p);
            p = await L.openProfile(A.page, t, 'roles'); await A.page.reload(); await p.expectOpen('roles'); await idle(A.page);
            await L.snap(A.page, 'i03-saved-reloaded');
            return {save, same, reloaded: await chips(p), manager: await more('i04-manager-saved')};
        });
        await step('saveUnchanged', async () => {
            const save = await L.pressSave(A.page, p, A.d);
            const same = await chips(p);
            await A.page.reload(); await p.expectOpen('roles'); await idle(A.page);
            return {save, same, reloaded: await chips(p), manager: await more('i05-manager-unchanged')};
        });
        const lookups = async (page, prof, label) => {
            const out = [];
            const forms = [w.low.slice(0, 4), w.low.slice(0, -1), w.low, w.low.replace('g', 'G'), w.low.toUpperCase(), `${w.low} `, 'river', w.two, w.cap.toLowerCase(), w.cap, w.amp];
            for (const typed of forms) out.push(await L.suggest(page, prof, typed, typed === w.low ? {after: async () => L.snap(page, `i06-${label}-in-full`)} : typed === w.low.slice(0, 4) ? {after: async () => L.snap(page, `i06-${label}-part`)} : {}));
            return out;
        };
        await step('managerLookups', async () => lookups(M.page, await L.openProfile(M.page, t, 'roles'), 'manager'));
        await step('managerPick', async () => {
            const mp = await L.openProfile(M.page, t, 'roles');
            const r = await L.suggest(M.page, mp, w.low, {pick: true});
            const save = await L.pressSave(M.page, mp, M.d);
            await M.page.reload(); await mp.expectOpen('roles'); await idle(M.page);
            return {r, toasts: save.toasts, body: save.requests.map((x) => x.body), reloaded: await chips(mp), entries: sql(app, `select count(*) from controlled_vocab_entry_settings where setting_name='name' and setting_value='${w.low}'`)};
        });
        await step('otherJournalAndReader', async () => {
            const O = await open(app, list);
            await signIn(O.page, U.ot, {contextPath: t2});
            const op = await L.openProfile(O.page, t2, 'roles');
            const other = [await L.suggest(O.page, op, w.low.slice(0, 4)), await L.suggest(O.page, op, w.low)];
            await signIn(O.page, U.rd, {contextPath: t});
            const rp = await L.openProfile(O.page, t, 'roles');
            return {other, reader: [await L.suggest(O.page, rp, w.low.slice(0, 4)), await L.suggest(O.page, rp, w.low)]};
        });
        await step('removeOne', async () => {
            p = await L.openProfile(A.page, t, 'roles');
            await L.removeChip(A.page, w.two);
            const save = await L.pressSave(A.page, p, A.d);
            await A.page.reload(); await p.expectOpen('roles'); await idle(A.page);
            return {toasts: save.toasts, reloaded: await chips(p), manager: await more('i07-manager-removed')};
        });
        await step('typedNotEnded', async () => {
            await p.typeInterest(w.loose);
            const save = await L.pressSave(A.page, p, A.d);
            const same = await chips(p);
            await A.page.reload(); await p.expectOpen('roles'); await idle(A.page);
            return {bodies: save.requests.map((x) => x.body), toasts: save.toasts, same, reloaded: await chips(p)};
        });
        await step('leaveWithChipOnly', async () => {
            const n = A.d.seen.length;
            await p.addInterest(w.late);
            const left = await L.pressTab(A.page, p, A.d, 'identity', {answer: 'accept'});
            await L.pressTab(A.page, p, A.d, 'roles', {answer: 'accept'});
            const back = await chips(p);
            await L.snap(A.page, 'i08-back-after-chip');
            await L.removeChip(A.page, w.cap);
            const left2 = await L.pressTab(A.page, p, A.d, 'identity', {answer: 'accept'});
            await L.pressTab(A.page, p, A.d, 'roles', {answer: 'accept'});
            const back2 = await chips(p);
            await p.addInterest(w.late);
            const n2 = A.d.seen.length;
            await A.page.reload(); await p.expectOpen('roles'); await idle(A.page);
            return {left, back, left2, back2, reloadDialogs: since(A.d, n2), afterReload: await chips(p), all: since(A.d, n)};
        });
    },

    async register(app, {step}, list) {
        const t = tag(`u03sk3r${RUN}`), sfx = t.slice(-5), name = `U03 K3 ${t}`;
        const words = [`glacier${sfx}`, `ethics${sfx}`];
        await app.api.createContext({tag: t, context: {name}, users: [{username: `${t}mg`, givenName: 'Mia', familyName: 'Manager', roles: ['manager']}]});
        const V = await open(app, list), M = await open(app, list), page = V.page;
        await signIn(M.page, `${t}mg`, {contextPath: t});
        const copies = () => words.map((x) => `${x}: ${sql(app, `select count(*) from controlled_vocab_entry_settings where setting_name='name' and setting_value='${x}'`).trim()}`);
        const more = async (who) => (await REG.readManagerEdit(M.page, {...app, contextPath: t}, who, words)).aroundInterests;
        const visitor = async (who, typed, ctx = null) => {
            await signOut(page).catch(() => {});
            const at = await REG.openRegister(page, app, ctx);
            await REG.fillNewcomer(page, {givenName: 'Vic', familyName: `Visitor ${who.slice(-2)}`, affiliation: 'u03sk3', country: 'Canada', email: `${who}@mail.test`, username: who, password: PASS});
            const out = {at};
            if (ctx) {
                out.reviewer = await REG.tick(page.locator('form#register input[name^="reviewerGroup"]'));
                out.consent = await REG.tick(page.locator('form#register input[name="privacyConsent"]'));
            } else {
                const block = REG.contextBlock(page, name);
                out.reader = await REG.tick(block.getByRole('checkbox', {name: 'Reader', exact: true}));
                out.reviewer = await REG.tick(block.locator('input[name^="reviewerGroup"]'));
                out.consent = await REG.tick(block.locator('.context_privacy input[type="checkbox"]'));
                out.siteConsent = await REG.tick(REG.siteConsent(page));
            }
            const box = page.locator('form#register input[name="interests"]').first();
            out.box = await box.isVisible().catch(() => false);
            out.prompt = flat(await page.locator('form#register .reviewer_nocontext_interests, form#register #reviewerInterests').first().innerText().catch(() => null), 160);
            if (out.box) { await box.click(); await box.pressSequentially(typed); }
            await L.snap(page, `g-${who.slice(-2)}-filled`, {png: false});
            const r = await REG.pressRegister(page);
            return {...out, typed, h1: r.h1, errors: r.errors, copies: copies(), moreDetails: r.h1 === 'Registration complete' ? await more(who) : null};
        };
        const V1 = `${t}v1`;
        await step('v1 first, space', () => visitor(V1, `${words[0]}, ${words[1]}`));
        await step('v2 no space', () => visitor(`${t}v2`, `${words[0]},${words[1]}`));
        await step('v3 known second word alone, first in the list', () => visitor(`${t}v3`, words[1]));
        await step('v4 space', () => visitor(`${t}v4`, `${words[0]}, ${words[1]}`));
        const save = async (label) => {
            await signIn(page, V1, {contextPath: t, password: PASS});
            const before = await more(V1);
            const p = await L.openProfile(page, t, 'roles');
            const chips = await p.interestChips().allInnerTexts();
            const s = await L.pressSave(page, p, V.d);
            const same = await p.interestChips().allInnerTexts();
            await page.reload(); await p.expectOpen('roles'); await idle(page);
            await L.snap(page, `g-save-${label}`);
            const after = await more(V1);
            await L.snap(M.page, `g-save-${label}-manager`);
            return {before, chips, toasts: s.toasts, body: s.requests.map((x) => x.body), same, reloaded: await p.interestChips().allInnerTexts(), after};
        };
        await step('v1 saves', () => save('one'));
        await step('v5 space again', () => visitor(`${t}v5`, `${words[0]}, ${words[1]}`));
        await step('v1 saves again', () => save('two'));
        await step('v1 removes and re-adds', async () => {
            await signIn(page, V1, {contextPath: t, password: PASS});
            const p = await L.openProfile(page, t, 'roles');
            const chips = () => p.interestChips().allInnerTexts();
            await sleep(2500);
            const start = await chips();
            await L.removeChip(page, words[1]);
            await sleep(2500);
            const removed = await chips();
            const s1 = await L.pressSave(page, p, V.d);
            const same = await chips();
            await page.reload(); await p.expectOpen('roles'); await idle(page);
            const reloaded = await chips();
            await L.snap(page, 'g-removed');
            const without = await more(V1);
            if (!reloaded.includes(words[1])) await p.addInterest(words[1]);
            await L.pressSave(page, p, V.d);
            return {start, removed, body: s1.requests.map((x) => x.body), toasts: s1.toasts, same, reloaded, without, withAgain: await more(V1), copies: copies()};
        });
        await step('v6 journal page', () => visitor(`${t}v6`, `${words[1]}, ${words[0]}`, t));
    },

    async roles(app, {step}, list) {
        const W = L.WORDS[app.name];
        const t = tag(`u03sk3o${RUN}`), t2 = tag(`u03sk3p${RUN}`), th = tag(`u03sk3h${RUN}`);
        const U = {mg: `${t}mg`, au: `${t}au`, rv: `${t}rv`, wt: `${t2}wt`};
        await app.api.createContext({tag: t, context: {name: `U03 K3 ${t}`}, users: [
            {username: U.mg, givenName: 'Mia', familyName: 'Manager', roles: ['manager']}, {username: U.au, givenName: 'Ari', familyName: 'Author', roles: ['author']},
            ...(app.name === 'ops' ? [] : [{username: U.rv, givenName: 'Rev', familyName: 'Asked', roles: ['externalReviewer']}])]});
        await app.api.createContext({tag: t2, context: {name: `U03 K3 ${t2}`}, users: [{username: U.wt, givenName: 'Wes', familyName: 'Waiting', roles: ['reader']}]});
        await app.api.createContext({tag: th, context: {name: `U03 K3 ${th}`, enabled: false}, users: [{username: U.au, givenName: 'Ari', familyName: 'Author', roles: ['reader']}, {username: U.wt, givenName: 'Wes', familyName: 'Waiting', roles: ['reader']}]});
        const A = await open(app, list), M = await open(app, list);
        await signIn(M.page, U.mg, {contextPath: t});
        await signIn(A.page, U.au, {contextPath: t});
        await step('flag', async () => {
            const {RolesTab} = page0('RolesConfigurationPages.js');
            const tab = new RolesTab(M.page, `${t}/en`, {stages: []});
            await tab.goto();
            const names = await tab.rowNames();
            const look = async (n) => {
                const win = await tab.openEdit(n);
                const b = win.optionBox('Allow user self-registration');
                const label = win.form.locator('li, label').filter({hasText: 'Allow user self-registration'}).first();
                const r = {role: n, level: await win.levelLabel(), present: await b.count(), shown: await b.isVisible(), labelShown: await label.isVisible().catch(() => false), enabled: await b.isEnabled().catch(() => null), ticked: await b.isChecked().catch(() => null)};
                await L.snap(M.page, `o-window-${n.replace(/\W/g, '')}`);
                await win.cancel();
                return r;
            };
            const windows = [];
            for (const n of [W.sectionEditor, W.manager, 'Copyeditor', 'Translator', 'Reader'].filter((x) => names.includes(x))) windows.push(await look(n));
            const win = await tab.openCreate();
            const levels = await win.levelOptions();
            await win.nameBox().fill('Field Correspondent'); await win.abbrevBox().fill('FC');
            await win.chooseLevel('Author');
            const b = win.optionBox('Allow user self-registration');
            const shown = await b.isVisible();
            if (!(await b.isChecked())) await b.check();
            const status = (await win.save()).status();
            const p = await L.openProfile(A.page, t, 'roles');
            const r = await L.readRoles(A.page);
            await L.snap(A.page, 'o-new-role-box');
            await p.roleBox('Field Correspondent').check();
            const save = await L.pressSave(A.page, p, A.d);
            return {names, windows, create: {levels, shown, status}, boxes: boxesOf(r), save: save.toasts, held: held(app, U.au), row: await L.usersRow(M.page, t, U.au)};
        });
        await step('notPublicJournal', async () => {
            const p = await L.openProfile(A.page, t, 'roles');
            await p.toggleOtherContexts(); await sleep(600);
            const f = await L.readRoles(A.page);
            await signIn(A.page, 'admin');
            await L.openProfile(A.page, null, 'roles');
            const s = await L.readRoles(A.page);
            const n = (x) => x.sections.some((y) => y.ulLabel === `U03 K3 ${th}`);
            const c = (x) => x.sections.some((y) => y.ulLabel === `U03 K3 ${t2}`);
            const out = {inFold: n(f), controlInFold: c(f), siteLevel: n(s), controlSiteLevel: c(s)};
            await signIn(A.page, U.au, {contextPath: t});
            return out;
        });
        await step('authorSubmissionAddress', async () => {
            const sub = await app.api.createSubmission({tag: `${t}s`, context: t, submitter: U.au});
            const {MySubmissionsPage} = page0('MySubmissionsPage.js');
            const ms = new MySubmissionsPage(A.page, t);
            const at = async (u, label) => { await A.page.goto(u); await idle(A.page).catch(() => {}); await sleep(800); const s = await L.snap(A.page, label); return {url: s.url, text: flat(await A.page.locator('body').innerText(), 1200).slice(-260)}; };
            const address = app.url(`/index.php/${t}/en/dashboard/mySubmissions?workflowSubmissionId=${sub.submissionId}`);
            const before = await at(address, 'o-author-before');
            let p = await L.openProfile(A.page, t, 'roles');
            const had = boxesOf(await L.readRoles(A.page));
            await p.roleBox('Author').uncheck();
            if (await p.roleBox('Field Correspondent').count()) await p.roleBox('Field Correspondent').uncheck();
            const save = await L.pressSave(A.page, p, A.d);
            const after = {list: await at(ms.url(), 'o-author-list-after'), address: await at(address, 'o-author-address-after')};
            p = await L.openProfile(A.page, t, 'roles');
            const profile = {boxes: boxesOf(await L.readRoles(A.page)), url: rel(A.page.url())};
            await p.roleBox('Author').check();
            await L.pressSave(A.page, p, A.d);
            return {had, before, save, after, profile, restored: await at(address, 'o-author-restored')};
        });
        if (app.name !== 'ops') await step('reviewerWithRequest', async () => {
            const sub = await app.api.createSubmission({tag: `${t}v`, context: t, submitter: U.au, title: `K3 asked ${t}`, decisions: ['sendExternalReview'], reviewRounds: [{...(app.name === 'omp' ? {stage: 'external'} : {}), reviewers: [{username: U.rv}]}]});
            const R = await open(app, list);
            await signIn(R.page, U.rv, {contextPath: t});
            const at = async (u, label) => { await R.page.goto(app.url(u)); await idle(R.page).catch(() => {}); const s = await L.snap(R.page, label); return {url: s.url, text: flat(await R.page.locator('main, body').first().innerText(), 260)}; };
            const review = `/index.php/${t}/en/reviewer/submission/${sub.submissionId}`, listAt = `/index.php/${t}/en/dashboard/reviewAssignments`;
            const before = {review: await at(review, 'o-reviewer-before'), list: await at(listAt, 'o-reviewer-list-before')};
            let p = await L.openProfile(R.page, t, 'roles');
            await p.roleBox(W.reviewer).uncheck();
            const save = await L.pressSave(R.page, p, R.d);
            const after = {review: await at(review, 'o-reviewer-after'), list: await at(listAt, 'o-reviewer-list-after')};
            const row = await L.usersRow(M.page, t, U.rv);
            p = await L.openProfile(R.page, t, 'roles');
            await p.roleBox(W.reviewer).check();
            await L.pressSave(R.page, p, R.d);
            return {before, save, after, row, restored: await at(review, 'o-reviewer-restored')};
        });
        await step('waitingRole', async () => {
            const c = app.contextTables;
            const group = (path, role) => sql(app, `select ug.user_group_id from user_groups ug join ${c.table} j on j.${c.id}=ug.context_id where j.path='${path}' and ug.role_id=${role} order by 1 limit 1`).trim();
            const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
            // the later start is stored first: the date shown must not follow the order they were given in
            sql(app, `insert into user_user_groups (user_group_id, user_id, date_start, masthead) values (${group(t, 65536)}, ${uid(app, U.wt)}, '${day(40)} 00:00:00', 1)`);
            sql(app, `insert into user_user_groups (user_group_id, user_id, date_start, masthead) values (${group(app.contextPath, 65536)}, ${uid(app, U.wt)}, '${day(12)} 00:00:00', 1)`);
            const B = await open(app, list);
            await signIn(B.page, U.wt, {contextPath: t2});
            const banner = async () => flat(await B.page.locator('main').getByText(/scheduled to begin/).first().innerText({timeout: 1500}).catch(() => null), 200);
            const p = await L.openProfile(B.page, t, 'roles');
            const s = await L.snap(B.page, 'o-waiting-roles');
            const r = await L.readRoles(B.page);
            const start = {banner: await banner(), expected: day(12), boxes: boxesOf(r), notices: s.notices};
            const save = await L.pressSave(B.page, p, B.d);
            const rows1 = held(app, U.wt);
            await B.page.reload(); await p.expectOpen('roles');
            const again = await banner();
            await p.roleBox('Author').check();
            const save2 = await L.pressSave(B.page, p, B.d);
            const sameScreen = await banner();
            await B.page.reload(); await p.expectOpen('roles'); await idle(B.page);
            await L.snap(B.page, 'o-waiting-taken');
            const taken = {banner: await banner(), boxes: boxesOf(await L.readRoles(B.page)), rows: held(app, U.wt), row: await L.usersRow(M.page, t, U.wt)};
            await p.roleBox('Author').uncheck();
            await L.pressSave(B.page, p, B.d);
            await B.page.reload(); await p.expectOpen('roles'); await idle(B.page);
            const dropped = {banner: await banner(), rows: held(app, U.wt)};
            sql(app, `delete from user_user_groups where user_id=${uid(app, U.wt)} and user_group_id=${group(app.contextPath, 65536)}`);
            return {start, save: save.toasts, rows1, again, save2: save2.toasts, sameScreen, taken, dropped};
        });
    },

    async public(app, {step}, list) {
        const t = tag(`u03sk3b${RUN}`), au = `${t}au`, se = `${t}se`;
        await app.api.createContext({tag: t, users: [{username: au, givenName: 'Pia', familyName: 'Public', roles: ['author']}, {username: se, givenName: 'Seth', familyName: 'Masthead', roles: ['sectionEditor']}]});
        const B = await open(app, list), {page} = B;
        await page.goto(app.url('/index.php/index/en'));
        const f = await L.shapes(page, outFile('files'));
        const id = Number(uid(app, au));
        B.d.answer = 'accept';
        await signIn(page, au, {contextPath: t});
        let p = await L.openProfile(page, t, 'public');
        const up = async (file) => { const u = await L.upload(page, file, B.d); return {...u, image: await L.readImage(page), stored: L.profileFiles(app, id)}; };
        await step('wide400x100', async () => { const r = await up(f.flatPng); await L.snap(page, 'b-wide'); return r; });
        await step('tall100x400', async () => { const r = await up(f.tallJpg); await L.snap(page, 'b-tall'); return r; });
        await step('dropped', async () => {
            const before = await L.readImage(page), url = page.url(), n = B.d.seen.length;
            const loaded = page.waitForEvent('load', {timeout: 12000}).then(() => true, () => false);
            const area = await L.dropFile(page, f.okPng);
            const reloaded = await loaded;
            await p.expectOpen('public'); await idle(page);
            await L.snap(page, 'b-dropped');
            return {area, before: before.rendered, reloaded, urlChanged: page.url() !== url, after: await L.readImage(page), dialogs: since(B.d, n)};
        });
        const refuse = async (label) => {
            const before = await L.readImage(page);
            const u = await L.upload(page, f.bigGif, B.d);
            await L.snap(page, `b-${label}-refused`);
            const now = await L.readImage(page);
            await page.reload(); await p.expectOpen('public'); await idle(page);
            const reloaded = await L.readImage(page);
            await L.snap(page, `b-${label}-reloaded`);
            const served = {};
            const tab = await page.context().newPage();
            for (const a of [before.src, `/public/site/profileImage-${id}.gif`]) { const r = await tab.goto(app.url(a.replace(/\?.*/, ''))); served[a.replace(/\d+\./, 'N.')] = {status: r.status(), type: r.headers()['content-type'], bytes: Number(r.headers()['content-length'] || 0)}; }
            await tab.close();
            return {before: before.src, outcome: u.outcome, area: u.uploadArea, alerts: u.alerts, sent: u.sent, now, reloaded, served, stored: L.profileFiles(app, id)};
        };
        await step('refusedOverPng', () => refuse('png'));
        await step('smallGif', () => up(f.okGif));
        await step('refusedOverGif', () => refuse('gif'));
        await step('goodAfterRefusedNoReload', async () => { await L.upload(page, f.bigGif, B.d); const mid = await L.readImage(page); const r = await up(f.okPng); return {mid: mid.uploadAreaError, area: r.image.uploadAreaError, picture: r.image.rendered, del: r.image.deleteButton}; });
        const typed = async (home, bio) => { await L.typeBio(page, p, bio); await L.retype(p.homepage(), home); await p.homepage().blur(); };
        const state = async () => { await p.expectBioEditorReady().catch(() => {}); return {homepage: (await L.homepageState(page)).value, bio: await L.bioText(page)}; };
        await step('uploadWithUnsaved', async () => {
            await typed('https://example.org/kept', 'Kept bio.');
            await L.pressSave(page, p, B.d);
            await typed('https://example.org/unsaved', 'Unsaved bio.');
            const n = B.d.seen.length;
            const u = await L.upload(page, f.tallJpg, B.d);
            await L.snap(page, 'b-upload-unsaved');
            return {outcome: u.outcome, dialogs: since(B.d, n), left: await state()};
        });
        await step('deleteWithUnsaved', async () => {
            await typed('https://example.org/unsaved', 'Unsaved bio.');
            const n = B.d.seen.length;
            const loaded = page.waitForEvent('load', {timeout: 20000}).then(() => true, () => false);
            await p.deleteImageButton().click();
            const l = await loaded;
            await p.expectOpen('public'); await idle(page);
            await L.snap(page, 'b-delete-unsaved');
            return {reloaded: l, dialogs: since(B.d, n), left: await state(), image: await L.readImage(page)};
        });
        await step('historyPage', async () => {
            await signIn(page, se, {contextPath: t});
            p = await L.openProfile(page, t, 'public');
            await L.upload(page, f.okPng, B.d);
            await L.typeBio(page, p, 'Seth bio.'); await L.retype(p.homepage(), 'https://example.org/seth');
            await L.pressSave(page, p, B.d);
            await signOut(page);
            const out = {};
            for (const x of ['editorialMasthead', 'editorialHistory']) {
                const r = await page.goto(app.url(`/index.php/${t}/en/about/${x}`)); await idle(page).catch(() => {});
                await L.snap(page, `b-${x}`);
                const html = await page.content();
                out[x] = {status: r.status(), text: flat(await page.locator('main, .pkp_structure_main').first().innerText(), 400), image: /profileImage/.test(html), homepage: /example\.org/.test(html), bio: /Seth bio/.test(html)};
            }
            return out;
        });
    },

    async own(app, {step}, list) {
        const W = L.WORDS[app.name], c = app.contextTables, ops = app.name === 'ops';
        const tc = tag(`u03sk3c${RUN}`), to = tag(`u03sk3n${RUN}`);
        const cu = `${to}cu`, mg = `${to}mg`, au = `${to}au`;
        const cuRoles = ops ? ['reader', 'author'] : ['reader', 'author', 'externalReviewer', 'copyeditor'];
        const mgr = {username: mg, givenName: 'Mia', familyName: 'Manager', roles: ['manager']};
        await app.api.createContext({tag: tc, context: {name: `U03 K3 ${tc}`}, users: [{username: cu, givenName: 'Cleo', familyName: 'Closed', roles: ['reader']}, mgr]});
        await app.api.createContext({tag: to, context: {name: `U03 K3 ${to}`}, users: [{username: cu, givenName: 'Cleo', familyName: 'Closed', roles: cuRoles}, mgr, {username: au, givenName: 'Ari', familyName: 'Author', roles: ['author']}]});
        const sub = ops ? null : await app.api.createSubmission({tag: `${to}v`, context: to, submitter: au, title: `K3 own ${to}`, decisions: ['sendExternalReview'], reviewRounds: [{...(app.name === 'omp' ? {stage: 'external'} : {}), reviewers: [{username: cu}]}]});
        const own = await L.ownServer(app);
        const o = own.app;
        try {
            own.psql(`delete from ${c.settings} where setting_name='disableUserReg'`);
            own.psql(`insert into ${c.settings} (${c.id}, locale, setting_name, setting_value) select ${c.id}, '', 'disableUserReg', '1' from ${c.table} where path <> '${to}'`);
            const A = await open(o, list), M = await open(o, list), page = A.page;
            await signIn(M.page, mg, {contextPath: to});
            await signIn(page, cu, {contextPath: to});
            const review = async (label) => { if (ops) return null; await page.goto(o.url(`/index.php/${to}/en/reviewer/submission/${sub.submissionId}`)); await idle(page).catch(() => {}); const s = await L.snap(page, label); return {url: s.url, text: flat(await page.locator('main, body').first().innerText(), 220)}; };
            const tab = async (ctx, label) => { const p = await L.openProfile(page, ctx, 'roles'); await L.snap(page, label); const r = await L.readRoles(page); return {p, r: {boxes: boxesOf(r), foldLink: r.foldLink, text: flat(r.text, 300)}}; };
            await step('exactlyOneOpen', async () => {
                const before = {openJournals: own.psql(`select count(*) from ${c.table} j where enabled=1 and not exists (select 1 from ${c.settings} s where s.${c.id}=j.${c.id} and s.setting_name='disableUserReg')`), contexts: own.psql(`select count(*) from ${c.table}`), held: held(o, cu), review: await review('w-review-before')};
                const opened = (await tab(to, 'w-open-own')).r;
                const closed = await tab(tc, 'w-closed-own');
                const save = await L.pressSave(page, closed.p, A.d);
                const heldAfter = held(o, cu);
                await L.snap(page, 'w-closed-saved');
                return {before, opened, closed: closed.r, save, heldAfter, openedAfter: (await tab(to, 'w-open-own-after')).r, reviewAfter: await review('w-review-after'), row: await L.usersRow(M.page, to, cu)};
            });
            await step('tickedAgain', async () => {
                const {p} = await tab(to, 'w-retick');
                for (const b of ops ? ['Reader', 'Author'] : ['Reader', 'Author', W.reviewer]) await p.roleBox(b).check();
                const save = await L.pressSave(page, p, A.d);
                return {save: save.toasts, held: held(o, cu), review: await review('w-review-again')};
            });
            await step('readerAndReviewerOff', async () => {
                const off = await A4.turnOffSelfRegistration(M.page, o, to, ops ? ['Reader'] : ['Reader', W.reviewer]);
                const own2 = (await tab(to, 'w-flags-own')).r;
                await signOut(page);
                const site = await A4.readSiteRegister(page, o, [`U03 K3 ${to}`]);
                await L.snap(page, 'w-flags-site-register');
                await signIn(page, cu, {contextPath: to});
                await L.openProfile(page, null, 'roles');
                const lvl = await L.readRoles(page);
                return {off, own: own2, register: (site.items || []).filter((i) => i.name === `U03 K3 ${to}`), siteLevel: {url: rel(page.url()), foldLink: lvl.foldLink, listed: lvl.sections.filter((s) => s.ulLabel && s.ulLabel.startsWith(`U03 K3 ${to}`)).map((s) => s.boxes.map((b) => b.label))}};
            });
            await step('sitePrivacy', async () => {
                const link = async (ctx) => { const p = await L.openProfile(page, ctx, 'identity'); return L.pressPrivacy(page, p); };
                const before = await link(null);
                const G = await open(o, list);
                await signIn(G.page, 'admin');
                const set = await PRIV.setSitePrivacy(G.page, 'K3 site statement.');
                await L.snap(G.page, 'w-site-privacy');
                const {profile} = await PRIV.openProfile(page, o, null);
                return {before, set, after: await PRIV.openPrivacyLink(page, profile, 'identity'), journalStill: await link(to)};
            });
            await step('journalPrivacyEmptied', async () => {
                const set = await PRIV.emptyContextPrivacy(M.page, to);
                await L.snap(M.page, 'w-journal-privacy');
                const {profile} = await PRIV.openProfile(page, o, to);
                const sentence = await PRIV.readPrivacy(page, profile, 'roles').catch(() => null) || await PRIV.readPrivacy(page, profile, 'identity');
                return {set, stored: own.psql(`select locale, length(setting_value) from ${c.settings} s join ${c.table} j on j.${c.id}=s.${c.id} where j.path='${to}' and setting_name='privacyStatement'`), sentence, opened: await PRIV.openPrivacyLink(page, profile, 'identity')};
            });
        } finally {
            for (const b of list.splice(0)) await b.close().catch(() => {});
            own.close();
        }
    },
};

forEachApp(async (app) => {
    for (const part of PARTS) {
        const K = facts(app, part), list = [], t0 = Date.now(), log = serverLog(app), from = log.mark();
        try { await parts[part](app, K, list); } catch (e) { K.F.FAILED = flat(e.stack || e, 900); console.log(`[k3 ${RUN}] ${app.name} ${part} FAILED`, K.F.FAILED); }
        for (const b of list) await b.close().catch(() => {});
        K.F.serverLog = log.since(from).filter((x) => /u03sk3|Fatal|exception/i.test(x)).map((x) => flat(x, 300));
        record(`facts-${part}`, K.F);
        console.log(`[k3 ${RUN}] ${app.name} ${part} ${Math.round((Date.now() - t0) / 1000)}s failed: ${Object.entries(K.F).filter(([k, v]) => k === 'FAILED' || (v && v.FAILED)).map(([k]) => k).join(', ') || 'none'}`);
    }
    note(`k3 (${RUN}): PART ${PARTS.join(',')} of checks/U03-stable-3_5_0/K3/k3.js; facts-<part>-${RUN}-${app.name}.json in ccK3/`);
});
