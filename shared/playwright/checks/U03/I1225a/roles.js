// Parts of i1225a.js (its header says what each drives); from the 3.5 check's K3/k3.js and T1/*.js.
const {launch, signIn, signOut, record, idle, tag, sql, serverLog, outFile} = require('../../../probe');
const L = require('./roles-lib.js');

const {flat, sleep, rel, REG} = L;
const RUN = process.env.PROBE_RUN || 'r1';
const PASS = 'u03aicPass1';
const page0 = (f) => require(`../../../pages/${f}`);
const uid = (app, u) => sql(app, `select user_id from users where username='${u}'`).trim();
const boxesOf = (r) => r.sections.filter((s) => !s.inFold && s.boxes.length).map((s) => s.boxes.map((b) => b.label + (b.checked ? ' [x]' : ''))).flat();
const held = (app, u) => sql(app, `select ug.context_id, ug.user_group_id, coalesce((select setting_value from user_group_settings s where s.user_group_id=ug.user_group_id and s.setting_name='name' and s.locale='en'),''), uug.date_start, uug.date_end from user_user_groups uug join user_groups ug on ug.user_group_id=uug.user_group_id where uug.user_id=${uid(app, u)} order by 1,2,4`).split('\n').filter(Boolean);

function facts(app, part) {
    const F = {};
    const step = async (k, fn) => {
        try { F[k] = await fn(); } catch (e) { F[k] = {FAILED: flat(e.stack || e, 700)}; console.log(`${app.name} ${part} ${k} FAILED`, F[k].FAILED); }
        record(`${part}-facts`, F);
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
    /** Row 1 point 4: a word still being typed at "Save", its tag filling the line or not (3.5's T1/save-press.js). */
    async press(app, {step}, list) {
        if (app.name === 'ops') return;
        const r4 = Math.random().toString(36).slice(2, 6);
        const sets = {long: ['marine sedimentology', 'dendrochronology', 'comparative literature', 'science communication'], four: ['public health policy', 'health economics', 'epidemiology', 'infectious diseases', 'vaccination'], short: ['algae', 'moss']};
        for (const [label, words0] of Object.entries(sets)) for (const width of [1280, 1000]) await step(`${label}-${width}`, async () => {
            const words = words0.map((w, i) => (i === words0.length - 1 ? `${w}` : w)), t = tag(`u03aicp${RUN}`), u = `${t}rd`;
            words[0] = `${words[0]} ${r4}`.slice(0, words[0].length + 5);
            await app.api.createContext({tag: t, users: [{username: u, givenName: 'Rae', familyName: 'Scratch', roles: ['reader']}]});
            const B = await open(app, list), {page} = B;
            await page.setViewportSize({width, height: 720});
            await signIn(page, u, {contextPath: t});
            const p = await L.openProfile(page, t, 'roles');
            const last = label === 'short' ? `${words[words.length - 1]}${r4}${width}` : `${words[words.length - 1].slice(0, -3)}${Math.random().toString(36).replace(/[^a-z]/g, 'e').slice(3, 6)}`; // new to the site each time: a known one is being suggested, which is part `suggested`
            for (const w of words.slice(0, -1)) await p.addInterest(w);
            await p.interestsInput().click();
            await p.interestsInput().pressSequentially(last, {delay: 20});
            await sleep(1200); await idle(page);
            const suggested = await p.interestSuggestions().filter({visible: true}).allInnerTexts();
            const at = () => page.evaluate(() => { const b = [...document.querySelectorAll('#rolesForm button')].pop().getBoundingClientRect(); return {box: Math.round(document.querySelector('#interests ul.tagit').getBoundingClientRect().height), save: Math.round(b.top)}; });
            await p.saveButton().scrollIntoViewIfNeeded();
            const before = await at();
            const press = async () => { let n = 0; const on = (r) => { if (r.method() === 'POST' && /save-roles/.test(r.url())) n++; }; page.on('request', on); await p.saveButton().click(); const toasts = await L.watchToasts(page, 2500); page.off('request', on); return {posts: n, toasts}; };
            const first = await press();
            await L.snap(page, `press-${label}-${width}`);
            const o = {typed: last, suggested, before, first, after: await at(), chips: await p.interestChips().allInnerTexts(), dialogs: B.d.seen.length};
            if (!first.posts) o.second = await press();
            await page.reload(); await p.expectOpen('roles'); await idle(page);
            o.reloaded = await p.interestChips().allInnerTexts();
            await B.close(); list.splice(list.indexOf(B), 1);
            return o;
        });
    },

    /** Row 1 point 5: a word the site already holds, still being typed at "Save" (3.5's T1/suggested.js); a part of it too. */
    async suggested(app, {step}, list) {
        if (app.name === 'ops') return;
        const t = tag(`u03aics${RUN}`), w = `lichens${t.slice(-5)}`;
        await app.api.createContext({tag: t, users: ['a', 'b', 'c', 'd', 'e'].map((x) => ({username: `${t}${x}`, givenName: 'Una', familyName: x.toUpperCase(), roles: ['reader']}))});
        const B = await open(app, list), {page} = B;
        await page.setViewportSize({width: 1280, height: 720});
        const go = (who, name, fn) => step(name, async () => {
            await signIn(page, `${t}${who}`, {contextPath: t});
            const p = await L.openProfile(page, t, 'roles');
            await fn(p); await sleep(1200); await idle(page);
            const list1 = await p.interestSuggestions().filter({visible: true}).allInnerTexts();
            await L.snap(page, `suggested-${name}-before`);
            const save = await L.pressSave(page, p, B.d);
            const o = {suggested: list1, bodies: save.requests.map((r) => r.body), toasts: save.toasts, stillTyped: await p.interestsInput().inputValue(), chips: await p.interestChips().allInnerTexts()};
            await L.snap(page, `suggested-${name}-after`);
            if (name === 'known-word') { const s2 = await L.pressSave(page, p, B.d); o.secondSave = {bodies: s2.requests.map((r) => r.body), toasts: s2.toasts, stillTyped: await p.interestsInput().inputValue()}; }
            await page.reload(); await p.expectOpen('roles'); await idle(page);
            o.reloaded = await p.interestChips().allInnerTexts();
            return o;
        });
        await go('a', 'new-word', (p) => p.typeInterest(w));
        await go('b', 'known-word', (p) => p.typeInterest(w));
        await go('c', 'part-of-known-word', (p) => p.typeInterest(w.slice(0, 7)));
        await go('d', 'known-word-then-enter', async (p) => { await p.typeInterest(w); await sleep(1200); await p.interestsInput().press('Enter'); });
        await go('e', 'known-word-then-comma', async (p) => { await p.typeInterest(w); await sleep(1200); await p.interestsInput().pressSequentially(','); });
    },

    async interests(app, {step}, list) {
        if (app.name === 'ops') return; // no interests box there
        const t = tag(`u03aici${RUN}`), t2 = tag(`u03aicj${RUN}`), sfx = t.slice(-5);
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
        const t = tag(`u03aicr${RUN}`), sfx = t.slice(-5), name = `U03 K3 ${t}`;
        const words = [`glacier${sfx}`, `ethics${sfx}`];
        await app.api.createContext({tag: t, context: {name}, users: [{username: `${t}mg`, givenName: 'Mia', familyName: 'Manager', roles: ['manager']}]});
        const V = await open(app, list), M = await open(app, list), page = V.page;
        await signIn(M.page, `${t}mg`, {contextPath: t});
        const copies = () => words.map((x) => `${x}: ${sql(app, `select count(*) from controlled_vocab_entry_settings where setting_name='name' and setting_value='${x}'`).trim()}`);
        const more = async (who) => (await REG.readManagerEdit(M.page, {...app, contextPath: t}, who, words)).aroundInterests;
        const visitor = async (who, typed, ctx = null) => {
            await signOut(page).catch(() => {});
            const at = await REG.openRegister(page, app, ctx);
            await REG.fillNewcomer(page, {givenName: 'Vic', familyName: `Visitor ${who.slice(-2)}`, affiliation: 'u03aic', country: 'Canada', email: `${who}@mail.test`, username: who, password: PASS});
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
        if (app.name !== 'ops') await step('v1 removes and re-adds', async () => {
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
        if (app.name !== 'ops') await step('v6 journal page', () => visitor(`${t}v6`, `${words[1]}, ${words[0]}`, t));
        else await step('v6 site page', () => visitor(`${t}v6`, `${words[1]}, ${words[0]}`));
    },

    async roles(app, {step}, list) {
        const W = L.WORDS[app.name];
        const t = tag(`u03aico${RUN}`), t2 = tag(`u03aicp${RUN}`), th = tag(`u03aich${RUN}`);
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
            for (const n of [W.sectionEditor, W.manager, 'Copyeditor', 'Translator', 'Reader'].filter((x) => names.slice(1).includes(x))) windows.push(await look(n)); // the first row has no arrow (RolesConfigurationPages.js, FirstRowError)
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
    },

    async public(app, {step}, list) {
        const t = tag(`u03aicb${RUN}`), au = `${t}au`, se = `${t}se`;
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
    },

};

async function run(app, part) {
    const K = facts(app, part), list = [], log = serverLog(app), from = log.mark();
    try { await parts[part](app, K, list); } catch (e) { K.F.FAILED = flat(e.stack || e, 900); console.log(`[${app.name} ${part}] FAILED`, K.F.FAILED); }
    for (const b of list) await b.close().catch(() => {});
    K.F.serverLog = log.since(from).filter((x) => /u03aic|Fatal|exception/i.test(x)).map((x) => flat(x, 300));
    record(`${part}-facts`, K.F);
}
module.exports = Object.fromEntries(Object.keys(parts).map((p) => [p, (app) => run(app, p)]));
