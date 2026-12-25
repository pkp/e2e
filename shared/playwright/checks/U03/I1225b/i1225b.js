// U03 "User profile" on main, claim check I1225b (2026-12-25): register A16 (the profile's ORCID iD and a new submission's
// first contributor) and A25 (a page left open while the account's password is changed in another browser), with Rule 7.
// OJS, OMP and OPS. Ported from stable-3_5_0's U03-stable-3_5_0 K1/k1.js (contrib, one) and K4/k4.js (stale, ways).
//
//   PROBE_FEATURE=U03 PROBE_AGENT=ccI1225b PROBE_RUN=r1 PART=contrib \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> shared/playwright/checks/U03/I1225b/i1225b.js
// Twice, r1 then r2. PART is a comma list, default all. STEPS=<regex> drives only the steps whose name matches. It reads no
// file another script writes; helpers: lib.js beside it (and SW1/lib.js, SW3/lib.js of this feature).
//   contrib  Rule 7 and A16: Contact and Public saved and reloaded, "Working Languages", the public masthead, then a new
//            submission's first contributor for a verified iD, an unverified one, none (an empty profile), and a manager
//   one      Rule 7: "Working Languages" on a site with one language, on a server of the script's own (basePort + 77)
//   stale    A25, the first press in the other browser: the Profile tabs and "Save", a settings form, the Plugins list,
//            "Record Decision" (one page; two pages {OJS OMP}), the wizard (autosave, "Continue", "Save for Later",
//            "Submit"), a review {OJS OMP}; each with a control where the password is not changed (the steps "…-control")
//   ways     A25, last paragraph: the password changed under Administration, by the emailed reset and at sign-in
// Facts: facts-<part>-<run>-<app>.json; screens beside them. A step that throws is recorded as {FAILED}.
const {forEachApp, signIn, record, note, idle, tag, sql} = require('../../../probe');
const L = require('./lib.js');

const {flat, sleep, strip, P} = L;
const RUN = process.env.PROBE_RUN || 'r1';
const ALL = ['contrib', 'one', 'stale', 'ways'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const ONLY = process.env.STEPS ? new RegExp(process.env.STEPS) : null;
const PASS = 'u03biPass1', NEXT = 'u03biNext2';
const VERIFIED = 'https://orcid.org/0000-0002-1825-0097', UNVERIFIED = 'https://orcid.org/0000-0001-5109-3700';

function facts(app, part) {
    const F = {part, app: app.name, run: RUN, at: new Date().toISOString(), failed: []};
    const save = () => record(`facts-${part}${ONLY ? '-some' : ''}`, F);
    const step = async (k, fn) => {
        if (ONLY && !ONLY.test(k)) return null;
        const t0 = Date.now();
        try { F[k] = await fn(); } catch (e) { F[k] = {FAILED: flat(String(e.stack || e), 700)}; F.failed.push(k); }
        console.log(`[i1225b ${app.name} ${part}] ${k} ${F.failed.includes(k) ? `FAILED ${F[k].FAILED.slice(0, 250)}` : 'done'} ${Math.round((Date.now() - t0) / 1000)}s`);
        save(); return F[k];
    };
    return {F, step, save};
}
const user = (username, roles, extra = {}) => ({username, givenName: 'Kim', familyName: `I${username.slice(-2)}`, roles, password: PASS, ...extra});

// ─────────────────────────────────────────────────────────────────────────── contrib (A16, Rule 7)
async function partContrib(app) {
    const {F, step, save} = facts(app, 'contrib');
    const T = tag('u03bic'), n = (x) => `${T}${x}`;
    await app.api.createContext({tag: T, orcid: {enabled: true}, context: {supportedLocales: ['en', 'fr_CA']}, users: [
        user(n('vf'), ['author', 'editorialBoardMember'], {givenName: 'Pat', familyName: 'Profile', orcid: VERIFIED, orcidIsVerified: true}),
        user(n('bo'), ['editorialBoardMember'], {givenName: 'Una', familyName: 'Unaffiliated'}),
        user(n('un'), ['author'], {givenName: 'Uno', familyName: 'Unverified', orcid: UNVERIFIED, orcidIsVerified: false}),
        user(n('no'), ['author'], {givenName: 'Emma', familyName: 'Empty'}),
        user(n('mg'), ['manager'], {givenName: 'Max', familyName: 'Manager', orcid: 'https://orcid.org/0000-0002-1694-233X', orcidIsVerified: true})]});
    F.seed = T;
    const b = await L.browser(app, 'contrib'), {page} = b;
    const as = (x) => signIn(page, n(x), {password: PASS, contextPath: T});
    const saveTab = async (p, tab, label) => { const r = await b.press(() => p.form(tab).getByRole('button', {name: 'Save', exact: true}).click(), 1200); await idle(page); const s = await L.snap(page, label); return {calls: r.calls, notices: s.notices, dialogs: r.dialogs}; };
    const keys = (id) => ({
        author: sql(app, `select s.setting_name, case when s.setting_name in ('orcid','orcidIsVerified') then s.setting_value else 'set' end from author_settings s join authors a on a.author_id=s.author_id join publications p on p.publication_id=a.publication_id where p.submission_id=${id} and s.setting_name ilike 'orcid%' and coalesce(s.setting_value,'') <> '' order by 1`).split('\n').filter(Boolean)});
    const userKeys = (x) => sql(app, `select s.setting_name, case when s.setting_name in ('orcid','orcidIsVerified') then s.setting_value else 'set' end from user_settings s join users u on u.user_id=s.user_id where u.username='${n(x)}' and s.setting_name ilike 'orcid%' and coalesce(s.setting_value,'') <> '' order by 1`).split('\n').filter(Boolean);
    const start = async (name, label) => {
        const d = await L.beginDraft(app, page, T, `I1225b ${label} ${T}`);
        const steps = await L.continueUntil(page, /Contributors$/);
        return {...d, steps, ...(await L.readContributor(app, page, T, name, `contrib-${label}`)), stored: keys(d.id)};
    };
    const orcidBlock = async () => flat(await page.locator('form#identityForm').getByText(/ORCID/).first().locator('xpath=ancestor::*[self::div or self::li][2]').innerText().catch(() => null), 300);
    try {
        await step('profile', async () => {
            await as('vf'); const o = {stored: userKeys('vf')};
            let p = await L.openProfile(page, T, 'identity'); o.identity = await orcidBlock(); await L.snap(page, 'contrib-identity');
            p = await L.openProfile(page, T, 'contact');
            await p.form('contact').locator('select[name="country"]').selectOption({label: 'Canada'});
            await p.form('contact').locator('input[name="affiliation[en]"]').fill('Profile Institute'); await p.form('contact').locator('input[name="phone"]').fill('555 0144');
            const langs = p.form('contact').locator('input[name="locales[]"]');
            o.languages = await langs.evaluateAll((e) => e.map((x) => `${x.value}=${x.checked} ${(x.closest('label') || x.parentElement).innerText.trim()}`));
            o.heading = await p.form('contact').getByText('Working Languages', {exact: true}).count();
            await p.form('contact').locator('input[name="locales[]"][value="fr_CA"]').check(); o.contact = await saveTab(p, 'contact', 'contrib-contact-saved');
            p = await L.openProfile(page, T, 'contact');
            o.reloaded = {country: await p.form('contact').locator('select[name="country"]').evaluate((e) => e.selectedOptions[0].text), affiliation: await p.form('contact').locator('input[name="affiliation[en]"]').inputValue(),
                phone: await p.form('contact').locator('input[name="phone"]').inputValue(), languages: await langs.evaluateAll((e) => e.map((x) => `${x.value}=${x.checked}`)),
                lang: await page.locator('html').getAttribute('lang'), url: strip(page.url()), tab: flat(await p.tabLink('contact').innerText())};
            p = await L.openProfile(page, T, 'public'); await P.waitEditors(page, 'form#publicProfileForm'); await P.typeEditor(page, 'form#publicProfileForm', 'biography', 'Profile bio.');
            await page.locator('form#publicProfileForm input[name="userUrl"]').fill('https://example.org/profile'); o.public = await saveTab(p, 'public', 'contrib-public-saved');
            await as('vf'); await L.openProfile(page, T, 'contact'); o.signedInAgain = {lang: await page.locator('html').getAttribute('lang'), url: strip(page.url())};
            return o;
        });
        await step('masthead', async () => {
            const v = await L.browser(app, 'visitor'); try {
                const m = await L.mastheadText(v.page, T); await L.snap(v.page, 'contrib-masthead');
                return {status: m.status, text: flat(m.text, 900), orcidLinks: await v.page.locator('a[href*="orcid.org"]').evaluateAll((a) => a.map((x) => x.href))};
            } finally { await v.close(); }
        });
        await step('verified', async () => { await as('vf'); const o = await start('Pat Profile', 'verified');
            await page.reload(); await page.locator('.pkpSteps').waitFor({timeout: 60000}); await idle(page); await L.continueUntil(page, /Contributors$/); o.reloaded = await L.readContributor(app, page, T, 'Pat Profile', 'contrib-verified-reloaded'); return o; });
        await step('unverified', async () => { await as('un'); const o = {profile: userKeys('un')}; await L.openProfile(page, T, 'identity'); o.identity = await orcidBlock(); await L.snap(page, 'contrib-identity-unverified'); return {...o, ...(await start('Uno Unverified', 'unverified'))}; });
        await step('empty', async () => { await as('no'); return start('Emma Empty', 'empty'); });
        await step('manager', async () => { // a Journal Manager starts under that role: is a contributor made at all?
            await as('mg'); const o = {profile: userKeys('mg'), ...(await L.beginDraft(app, page, T, `I1225b manager ${T}`))}; o.steps = await L.continueUntil(page, /Contributors$/); await sleep(1500); await L.snap(page, 'contrib-manager-list');
            o.rows = await page.locator('.listPanel--contributor .listPanel__item').allInnerTexts(); o.panel = flat(await page.locator('.listPanel--contributor').first().innerText({timeout: 5000}).catch(() => null), 400);
            o.contributors = sql(app, `select count(*) from authors a join publications p on p.publication_id=a.publication_id where p.submission_id=${o.id}`); return o; });
    } finally { F.dialogs = b.dialogs; F.scriptErrors = b.errors; save(); await b.close(); }
}

// ─────────────────────────────────────────────────────────────────────────── one (Rule 7: a site with one language)
async function partOne(app) {
    const {F, step, save} = facts(app, 'one');
    const own = await L.ownServer(app), A = own.app, b = await L.browser(A, 'one'), {page} = b;
    const at = async (label, ctx) => { const p = await L.openProfile(page, ctx, 'contact'); await L.snap(page, label); return {url: strip(page.url()), heading: await p.form('contact').getByText('Working Languages', {exact: true}).count(), boxes: await p.form('contact').locator('input[name="locales[]"]').count()}; };
    const PK = app.contextPath;
    try {
        await signIn(page, 'admin');
        await step('two', () => at('one-two-languages', PK));
        await step('french-off', async () => {
            await page.goto(A.url('/index.php/index/en/admin/settings')); await L.settle(page);
            await page.getByRole('tab', {name: 'Site Setup', exact: true}).first().click();
            await page.locator('#languages-button:visible').click();
            const box = page.locator('input[id^="select-cell-fr_CA-enable"]').first(); await box.waitFor({timeout: 30000}); await L.settle(page);
            const before = await box.isChecked(), answered = page.waitForResponse((r) => r.request().method() === 'POST' && /language-grid\//.test(r.url()), {timeout: 120000}).catch(() => null);
            await box.click(); await sleep(1200); const question = await L.dialogText(page), ok = L.topDialog(page).getByRole('button', {name: 'OK', exact: true});
            if (await ok.count()) await ok.click(); const r = await answered; await sleep(1500); await L.settle(page); await L.snap(page, 'one-french-off');
            return {before, question, status: r && r.status(), after: await box.isChecked().catch(() => null), site: own.psql('select primary_locale, supported_locales from site')};
        });
        await step('one-admin', async () => ({context: await at('one-language-admin', PK), site: await at('one-language-admin-site', null)}));
        await step('one-author', async () => { await signIn(page, 'author.alex', {contextPath: PK}); return at('one-language-author', PK); });
    } finally { F.dialogs = b.dialogs; F.scriptErrors = b.errors; save(); await b.close(); own.close(); }
}

// ─────────────────────────────────────────────────────────────────────────── stale (A25)
/** Browser A: the change on the Password tab; A's own next page load. */
async function changeIn(app, T, u) {
    const a = await L.browser(app, 'A');
    try { await signIn(a.page, u, {password: PASS, contextPath: T}); const p = await L.openProfile(a.page, T, 'password'); const r = await L.trySave(a.page, p, PASS, NEXT, NEXT); return {toasts: r.toasts, notice: r.notice, stays: strip((await a.page.reload()).url())}; } finally { await a.close(); }
}
/** Browser B: a full load, then the sign-in it asks for. */
async function back(b, u, url, password = NEXT) {
    const o = {}; await b.page.goto(url, {timeout: 45000}).catch((e) => { o.goto = flat(e.message, 120); });
    o.url = strip(b.page.url()); o.loginForm = await b.page.locator('form#login').count();
    if (o.loginForm) o.after = await L.fillLogin(b.page, u, password);
    return o;
}
async function partStale(app) {
    const {F, step, save} = facts(app, 'stale');
    const T = tag('u03bis'), n = (x) => `${T}${x}`, OPS = app.name === 'ops', A = (x) => user(n(x), ['author']), M = (x) => user(n(x), ['manager']);
    const editors = ['mc', 'md', 'me', 'mf'], writers = ['wa', 'wb', 'wc', 'wd', 'we', 'wf', 'wg'], reviewers = ['ra', 'rb', 'rc', 'rd'];
    await app.api.createContext({tag: T, users: [A('au'), A('at'), A('av'), M('ma'), M('mb'), ...editors.map(M), ...editors.map((x) => A(`x${x[1]}`)), ...writers.map(A), A('xr'), ...(OPS ? [] : reviewers.map((x) => user(n(x), ['externalReviewer'])))],
        ...(OPS ? {} : {reviewForms: [{title: 'I1225b form', elements: [{question: 'What do you think?', type: 'textarea'}]}]})});
    const S = {};
    for (const x of editors) S[x] = (await app.api.createSubmission({tag: `${T}s${x}`, context: T, submitter: n(`x${x[1]}`)})).submissionId;
    for (const x of writers) S[x] = (await app.api.createSubmission({tag: `${T}d${x}`, context: T, submitter: n(x), submitted: false, ...(OPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]})})).submissionId;
    if (!OPS) S.rev = (await app.api.createSubmission({tag: `${T}r`, context: T, submitter: n('xr'), decisions: ['sendExternalReview'], reviewRounds: [{reviewers: reviewers.map((x) => ({username: n(x), ...(x === 'rd' ? {reviewForm: 'I1225b form'} : {})}))}]})).submissionId;
    F.seed = {T, S}; save();
    const withB = async (u, fn, opt = {}) => { const b = await L.browser(app, u); try { await signIn(b.page, n(u), {password: PASS, contextPath: T, ...opt}); const o = await fn(b); o.allDialogs = b.dialogs; o.allErrors = b.errors; return o; } finally { await b.close(); } };

    await step('tabs', () => withB('au', async (b) => {
        const o = {}, p = await L.openProfile(b.page, T, 'identity'); await p.tabLink('contact').click(); await idle(b.page); await p.tabLink('identity').click(); await idle(b.page);
        o.change = await changeIn(app, T, n('au')); o.presses = [];
        for (const t of ['roles', 'contact', 'public', 'password', 'notifications', 'apiKey', 'identity']) {
            const r = await b.press(() => p.tabLink(t).click({timeout: 5000}), 3000);
            o.presses.push({tab: t, ...r, state: await L.profileState(b.page), snap: (await L.snap(b.page, `stale-tab-${t}`, 6000)).file});
        }
        const i = b.page.locator('#identityForm input[name="preferredAvatarInitials"]'); await i.fill('ZQ').catch(() => {});
        o.save = {...(await b.press(() => b.page.locator('#identityForm').getByRole('button', {name: 'Save', exact: true}).click({timeout: 5000}), 4000)), state: await L.profileState(b.page)};
        o.back = await back(b, n('au'), p.url('identity')); o.initials = await b.page.locator('#identityForm input[name="preferredAvatarInitials"]').inputValue({timeout: 15000}).catch((e) => flat(e.message, 80)); return o;
    }));
    await step('tab-opened-before', () => withB('at', async (b) => { // the first press on a tab opened there before the change
        const o = {}, p = await L.openProfile(b.page, T, 'identity'); await p.tabLink('contact').click(); await idle(b.page); await p.tabLink('identity').click(); await idle(b.page);
        o.change = await changeIn(app, T, n('at')); o.first = {...(await b.press(() => p.tabLink('contact').click({timeout: 5000}), 4000)), state: await L.profileState(b.page)}; await L.snap(b.page, 'stale-tab-opened-before', 6000);
        await b.page.reload().catch(() => {}); o.reload = strip(b.page.url()); return o;
    }));
    await step('save', () => withB('av', async (b) => { // "Keep me logged in" unticked; a Contact "Save" as the first request
        const o = {}, p = await L.openProfile(b.page, T, 'contact'), box = b.page.locator('#contactForm input[name="phone"]'), button = p.form('contact').getByRole('button', {name: 'Save', exact: true});
        await box.fill('555 0115'); await b.page.locator('#contactForm select[name="country"]').selectOption({label: 'Canada'}); o.change = await changeIn(app, T, n('av'));
        o.first = {...(await b.press(() => button.click({timeout: 5000}), 6000)), state: await L.profileState(b.page), phone: await box.inputValue({timeout: 2000}).catch(() => null), button: await button.evaluate((e) => ({disabled: e.disabled, cls: e.className})).catch(() => null)};
        await L.snap(b.page, 'stale-save-first', 6000);
        o.thenPublic = {...(await b.press(() => p.tabLink('public').click({timeout: 5000}), 3000)), state: await L.profileState(b.page)};
        o.back = await back(b, n('av'), p.url('contact')); o.phoneStored = await box.inputValue({timeout: 15000}).catch(() => null); return o;
    }, {remember: false}));
    await step('masthead', () => withB('ma', async (b) => {
        const {page} = b, o = {}, url = `/index.php/${T}/en/management/settings/context`;
        await page.goto(url); const box = page.locator('input[id^="masthead-acronym-control-en"]').first(); await box.waitFor({timeout: 60000}); await idle(page);
        const form = page.locator('form.pkpForm').filter({has: box}).first(), country = form.locator('select[id^="masthead-country"]').first(), sv = () => form.getByRole('button', {name: 'Save', exact: true}).first().click({timeout: 5000});
        const watch = async () => { const seen = new Set(); for (let i = 0; i < 25; i++) { const t = flat(await form.locator('.pkpFormPage__status').first().innerText({timeout: 200}).catch(() => ''), 80); if (t) seen.add(t); const m = await L.toastNow(page); if (m) seen.add(`notice: ${m}`); await sleep(200); } return [...seen]; };
        o.before = await box.inputValue(); await box.fill('ZQBI'); if (await country.count() && !(await country.inputValue())) await country.selectOption({index: 5});
        o.change = await changeIn(app, T, n('ma')); let seen;
        o.first = await b.press(async () => { await sv(); seen = await watch(); }, 500); o.statuses = seen; o.box = await box.inputValue(); await L.snap(page, 'stale-masthead', 8000);
        o.second = await b.press(async () => { await sv(); seen = await watch(); }, 500); o.secondStatuses = seen; o.secondDialog = await L.dialogText(page); await L.snap(page, 'stale-masthead-second', 8000);
        o.back = await back(b, n('ma'), url); await box.waitFor({timeout: 30000}).catch(() => {}); o.stored = await box.inputValue({timeout: 5000}).catch(() => null); return o;
    }));
    await step('plugins', () => withB('mb', async (b) => {
        const {WebsitePluginsPage} = require('../../../pages/PluginsPages.js'), pl = new WebsitePluginsPage(b.page, T), o = {};
        await pl.goto(); if (!(await pl.list.filterForm.isVisible())) await pl.list.searchLink.click(); await pl.list.nameBox.fill('zqbi');
        o.change = await changeIn(app, T, n('mb'));
        const read = async () => ({rows: await pl.list.pluginRows.count(), spinning: await b.page.locator('[class*="spinner"]').evaluateAll((e) => e.filter((x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden' && getComputedStyle(x).opacity !== '0').map((x) => x.className)), box: await pl.list.nameBox.inputValue({timeout: 1500}).catch(() => null), toast: await L.toastNow(b.page)});
        o.before = await read();
        o.first = {...(await b.press(() => pl.list.filterButton.click({timeout: 5000}), 6000)), ...(await read())}; await L.snap(b.page, 'stale-plugins', 8000);
        o.second = {...(await b.press(() => pl.list.filterButton.click({timeout: 5000}), 5000)), ...(await read())}; return o;
    }));

    // "Record Decision": the page left open on the decision's (last or first) page
    const decide = (x, {button = 'Decline Submission', change = true, opt = {}} = {}) => withB(x, async (b) => {
        const {page} = b, o = {}, id = S[x], label = `stale-decision-${x}`, to = `${n(`x${x[1]}`)}@mail.test`;
        const db = () => sql(app, `select status, stage_id, (select count(*) from edit_decisions d where d.submission_id=s.submission_id), (select count(*) from event_log e where e.assoc_type=1048585 and e.assoc_id=s.submission_id) from submissions s where submission_id=${id}`);
        const url = `/index.php/${T}/en/dashboard/editorial?workflowSubmissionId=${id}${OPS ? '&workflowMenuKey=workflow_5' : ''}`;
        const act = page.getByRole('button', {name: button, exact: true}).first(), rec = page.getByRole('button', {name: 'Record Decision', exact: true}), next = page.getByRole('button', {name: 'Continue', exact: true});
        await page.goto(url); await idle(page); await act.waitFor({timeout: 60000}); await act.click(); await page.locator('h1.app__pageHeading').waitFor({timeout: 60000}); await rec.or(next).first().waitFor({timeout: 60000});
        await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'detached', timeout: 20000}).catch(() => {}); await idle(page); await sleep(1500);
        o.before = db(); o.heading = flat(await page.locator('h1.app__pageHeading').innerText()); await L.snap(page, `${label}-ready`); if (change) o.change = await changeIn(app, T, n(x));
        o.pages = []; for (let i = 0; i < 4 && !(await rec.isVisible()); i++) o.pages.push({...(await b.press(() => next.click({timeout: 8000}), 3000)), heading: flat(await page.locator('h1.app__pageHeading').innerText().catch(() => null)), window: await L.dialogText(page)});
        const since = new Date(); o.first = await b.press(() => rec.click({timeout: 8000}), 6000); await L.snap(page, label, 10000);
        o.window = await L.dialogText(page); o.recordStill = await rec.isVisible().catch(() => null); o.toast = await L.toastNow(page); o.dbAfter = db();
        const view = L.topDialog(page).getByRole('link').or(L.topDialog(page).getByRole('button')).filter({hasText: /View Submission/}).first();
        if (await view.count()) { o.view = await b.press(() => view.click({timeout: 5000}), 5000); o.viewUrl = strip(page.url()); await L.snap(page, `${label}-view`); }
        o.loginAfterView = await page.locator('form#login').count(); if (o.loginAfterView) { o.signedBackIn = await L.fillLogin(page, n(x), NEXT); await sleep(1500); await L.snap(page, `${label}-signed-in`); }
        o.back = await back(b, n(x), url, change ? NEXT : PASS); await idle(page).catch(() => {}); await sleep(2000); o.stillOffered = await act.isVisible().catch(() => null); await L.snap(page, `${label}-back`);
        o.mailToAuthor = await app.mail.count({to, since}).catch((e) => flat(e.message, 100)); o.dbEnd = db(); return o;
    }, opt);
    await step('decision', () => decide('mc'));
    await step('decision-unticked', () => decide('md', {opt: {remember: false}}));
    if (!OPS) await step('decision-two-pages', () => decide('me', {button: 'Accept and Skip Review'}));
    await step('decision-control', () => decide('mf', {change: false}));

    // the submission wizard
    const TI = 'titleAbstract-title-control-en';
    const wizard = (who, fn, change = true) => withB(who, async (b) => {
        const {waitForEditorReady} = require('../../../support/richtext.js'), {page} = b, id = S[who], o = {id}, url = `/index.php/${T}/en/submission?id=${id}`;
        const W = {o, b, page, id, url,
            stored: () => sql(app, `select (select setting_value from publication_settings ps join publications p on p.publication_id=ps.publication_id where p.submission_id=${id} and setting_name='title' and locale='en'), coalesce(submission_progress,'')||'/'||coalesce(date_submitted::text,'none') from submissions where submission_id=${id}`),
            title: async () => { await waitForEditorReady(page, TI, {timeout: 8000}).catch(() => {}); return page.evaluate((x) => window.tinymce && window.tinymce.get(x) && window.tinymce.get(x).getContent(), TI).catch(() => null); },
            type: async (t) => { await page.frameLocator(`#${TI}_ifr`).locator('body').click(); await page.keyboard.press('Control+A'); await page.keyboard.type(t, {delay: 60}); },
            read: async () => ({step: await L.stepNow(page), footer: flat(await page.locator('.submissionWizard__lastSaved').innerText({timeout: 2000}).catch(() => null), 120), window: await L.dialogText(page), toast: await L.toastNow(page), url: strip(page.url()),
                problems: flat(await page.locator('.submissionWizard__review_errors').first().innerText({timeout: 800}).catch(() => null), 200), submit: await L.footerButton(page, 'Submit').evaluate((e) => (e.disabled ? 'disabled' : 'enabled'), null, {timeout: 800}).catch(() => null)}),
            details: async () => { await page.goto(url); W.t0 = Date.now(); await page.locator('.pkpSteps').waitFor({timeout: 60000}); await idle(page); const r = await L.continueUntil(page, /Details$/); await waitForEditorReady(page, TI); await sleep(1000); return r; },
            change: async () => { o.change = change ? await changeIn(app, T, n(who)) : 'none'; },
            reopen: async () => { o.back = await back(b, n(who), url, change ? NEXT : PASS); await page.locator('.pkpSteps').waitFor({timeout: 60000}).catch(() => {}); await idle(page).catch(() => {}); await sleep(1500); await L.snap(page, `stale-wizard-${who}-back`); o.reopened = await W.read(); o.reopened.title = await W.title(); o.stored = W.stored(); }};
        o.before = W.stored(); await fn(W); return o;
    });
    const minute = (W) => sleep(Math.max(0, W.t0 + 75000 - Date.now())); // the wizard saves by itself once a minute has passed since the last save
    const auto = (who, more, change = true) => wizard(who, async (W) => {
        await W.details(); await W.change(); await minute(W);
        W.o.first = {...(await W.b.press(() => W.type(`Zqbi first ${T}`), 7000)), ...(await W.read()), title: await W.title(), stored: W.stored()}; await L.snap(W.page, `stale-wizard-${who}-first`, 8000);
        if (more) { W.o.second = {...(await W.b.press(() => W.type(`Zqbi second ${T}`), 68000)), ...(await W.read())}; await L.snap(W.page, `stale-wizard-${who}-second`, 8000); }
        await W.reopen();
    }, change);
    await step('autosave-reload', () => auto('wa', false));
    await step('autosave-typed-on', () => auto('wb', true));
    await step('autosave-control', () => auto('wc', false, false));
    const walkOn = (who, change) => wizard(who, async (W) => { // "Continue" straight after typing, on to Review
        await W.details(); await W.change(); await W.type(`Zqbi walked ${T}`); W.o.walk = [];
        for (let i = 0; i < 5 && !/Review$/.test((await L.stepNow(W.page)) || ''); i++) { W.o.walk.push({...(await W.b.press(() => L.footerButton(W.page, 'Continue').click({timeout: 6000}), 6000)), ...(await W.read())}); await L.snap(W.page, `stale-wizard-${who}-walk${i + 1}`, 8000); }
        await sleep(4000); W.o.atReview = await W.read(); await W.reopen();
    }, change);
    await step('wizard-continue', () => walkOn('wd', true));
    await step('wizard-continue-control', () => walkOn('we', false));
    await step('wizard-save-for-later', () => wizard('wf', async (W) => {
        await W.details(); await W.change(); await W.type(`Zqbi later ${T}`);
        W.o.first = {...(await W.b.press(() => L.footerButton(W.page, 'Save for Later').click({timeout: 6000}), 9000)), ...(await W.read())}; await L.snap(W.page, 'stale-wizard-later', 8000); await W.reopen();
    }));
    await step('wizard-submit', () => wizard('wg', async (W) => {
        const {page, o} = W, rel = L.wizardOf(app, page, T).relation; o.steps = await W.details();
        if (rel) { await L.continueUntil(page, /For Readers$/); await rel(); }
        o.steps = await L.continueUntil(page, /Review$/); await sleep(4000); await idle(page); o.ready = await W.read(); await L.snap(page, 'stale-wizard-submit-ready'); await W.change();
        o.open = await W.b.press(() => L.footerButton(page, 'Submit').click({timeout: 6000}), 2000); o.question = await L.dialogText(page);
        o.first = {...(await W.b.press(() => L.topDialog(page).getByRole('button', {name: 'Submit', exact: true}).click({timeout: 6000}), 8000)), ...(await W.read()), loginForm: await page.locator('form#login').count(), stored: W.stored()}; await L.snap(page, 'stale-wizard-submitted', 8000);
        if (o.first.loginForm) { o.signedBackIn = await L.fillLogin(page, n('wg'), NEXT); await sleep(3000); await L.snap(page, 'stale-wizard-submit-signed-in'); o.landed = await W.read(); }
        await W.reopen();
    }));

    // a reviewer's review
    const review = (x, how, change = true) => withB(x, async (b) => {
        const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js'), {page} = b, w = new ReviewWizardPage(page, T), id = S.rev, o = {how}, form = x === 'rd', text = `Zqbi comment of ${x}`;
        const body = form ? page.frameLocator('#reviewStep3Form iframe').first().locator('body') : w.commentsBody;
        await w.goto(id); await w.accept(); await w.continueToStep3Button.click(); await w.expectStep(3); await sleep(1500);
        if (form) { o.boxes = await page.locator('#reviewStep3Form textarea').evaluateAll((e) => e.map((y) => y.name)); const ta = page.locator('#reviewStep3Form textarea[name^="reviewFormResponses"]').first(); if (await page.locator('#reviewStep3Form iframe').count()) await w.typeInto(body, text); else await ta.fill(text); } else await w.typeComments(text);
        if (await w.recommendationSelect.count()) { await w.recommendationSelect.selectOption({index: 1}); o.recommendation = await w.recommendationSelect.evaluate((e) => e.selectedOptions[0].text); }
        const db = () => sql(app, `select step, coalesce(date_completed::text,'open'), (select count(*) from submission_comments c where c.assoc_id=r.review_id), (select count(*) from review_form_responses f where f.review_id=r.review_id) from review_assignments r where submission_id=${id} and reviewer_id=(select user_id from users where username='${n(x)}')`);
        o.before = db(); await L.snap(page, `stale-review-${x}-ready`); if (change) o.change = await changeIn(app, T, n(x));
        const go = async () => { if (how === 'Save for Later') return w.saveForLaterButton.click({timeout: 5000}); await w.submitReviewButton.click({timeout: 5000}); await w.confirmDialog().getByRole('button', {name: 'OK', exact: true}).click({timeout: 8000}); };
        const read = async () => ({url: strip(page.url()), toast: await L.toastNow(page), spinners: await page.locator('.pkp_spinner.is_visible:visible').count(), tab: flat(await page.locator('[role="tab"][aria-selected="true"]').first().innerText({timeout: 1500}).catch(() => null), 40), window: await L.dialogText(page),
            buttons: await page.locator('#reviewStep3Form button:visible').evaluateAll((e) => e.map((y) => `${y.innerText.trim()}${y.disabled ? ' (disabled)' : ''}`)).catch(() => null)});
        o.first = {...(await b.press(go, 3500)), ...(await read())}; o.stillTyped = flat(await body.innerText({timeout: 3000}).catch(() => null), 100); await L.snap(page, `stale-review-${x}`, 8000);
        o.second = {...(await b.press(go, 4000)), ...(await read())}; o.dbAfter = db();
        o.back = await back(b, n(x), w.url(id, 3), change ? NEXT : PASS); await sleep(3500); o.tabBack = (await read()).tab;
        o.text = flat(await body.innerText({timeout: 8000}).catch(() => page.locator('#reviewStep3Form textarea').first().inputValue({timeout: 2000}).catch(() => null)), 200); await L.snap(page, `stale-review-${x}-back`); o.dbEnd = db(); return o;
    });
    if (!OPS) {
        await step('review-later', () => review('ra', 'Save for Later'));
        await step('review-submit', () => review('rb', 'Submit Review'));
        await step('review-control', () => review('rc', 'Save for Later', false));
        await step('review-form', () => review('rd', 'Submit Review'));
    }
}

// ─────────────────────────────────────────────────────────────────────────── ways (A25, last paragraph)
async function partWays(app) {
    const {F, step, save} = facts(app, 'ways');
    const T = tag('u03biw'), n = (x) => `${T}${x}`;
    const ctx = await app.api.createContext({tag: T, users: [user(n('ad'), ['manager']), user(n('re'), ['author']), user(n('fo'), ['author']), user(n('ot'), ['author'])]});
    F.seed = {T, id: ctx.contextId};
    const uid = (x) => `(select user_id from users where username='${n(x)}')`, siteAdmin = '(select user_group_id from user_groups where role_id=1 limit 1)';
    const stale = async (u, change) => { // B on Profile, the change made elsewhere, B's first and second press, a full load
        const b = await L.browser(app, u); try {
            await signIn(b.page, n(u), {password: PASS, contextPath: T}); const p = await L.openProfile(b.page, T, 'identity'), o = {};
            o.change = await change(); o.first = {...(await b.press(() => p.tabLink('contact').click({timeout: 5000}), 4000)), state: await L.profileState(b.page)}; await L.snap(b.page, `ways-${u}-first`, 6000);
            o.second = {...(await b.press(() => p.tabLink('roles').click({timeout: 5000}), 3500)), state: await L.profileState(b.page)}; o.back = await back(b, n(u), p.url('identity')); return o;
        } finally { await b.close(); }
    };
    const as = async (username, password, fn) => { const a = await L.browser(app, 'A'); try { await signIn(a.page, username, {password}); return await fn(a.page); } finally { await a.close(); } };
    try {
        await step('users-roles', () => as(n('ad'), PASS, async (page) => { // Settings › Users & Roles, one's own row: is there a password to change?
            const {UsersListPage} = require('../../../pages/UsersManagementPages.js'), u = new UsersListPage(page, T), o = {};
            await u.goto(); await u.search(n('ad')); const row = page.getByRole('row').filter({hasText: `${n('ad')}@mail.test`}).first(); o.menu = await u.menuLabels(row); await L.snap(page, 'ways-users-roles');
            await u.chooseAction(row, 'Edit').catch((e) => { o.edit = flat(e.message, 150); }); await sleep(2500); await L.settle(page); o.url = strip(page.url()); await L.snap(page, 'ways-users-roles-edit');
            o.passwordBoxes = await page.locator('input[type="password"]').count(); o.passwordText = /password/i.test(await page.locator('main').innerText().catch(() => ''));
            await u.goto(); await u.search(n('ot')); const other = page.getByRole('row').filter({hasText: `${n('ot')}@mail.test`}).first(); o.otherMenu = await u.menuLabels(other); await u.chooseAction(other, 'Edit'); await sleep(2500); await L.settle(page); await L.snap(page, 'ways-users-roles-edit-other'); o.otherPasswordBoxes = await page.locator('input[type="password"]').count(); return o;
        }));
        sql(app, `insert into user_user_groups (user_group_id, user_id, date_start) values (${siteAdmin}, ${uid('ad')}, now() - interval '1 day')`);
        await step('own-row', () => stale('ad', () => as(n('ad'), PASS, (page) => L.wizardPassword(app, page, ctx.contextId, n('ad'), NEXT, 'own'))));
        await step('other-row', () => stale('ot', () => as('admin', undefined, (page) => L.wizardPassword(app, page, ctx.contextId, n('ot'), NEXT, 'other')))); // the control: set by somebody else
        await step('emailed-reset', () => stale('re', async () => { const a = await L.browser(app, 'A'); try { return await L.emailedReset(app, a.page, T, `${n('re')}@mail.test`, NEXT); } finally { await a.close(); } }));
        await step('forced', () => stale('fo', async () => { // the flag put on once B is signed in
            sql(app, `update users set must_change_password=1 where username='${n('fo')}'`); const a = await L.browser(app, 'A'); try { return await L.forcedChange(app, a.page, T, n('fo'), PASS, NEXT); } finally { await a.close(); } }));
    } finally { sql(app, `delete from user_user_groups where user_id=${uid('ad')} and user_group_id=${siteAdmin}`); save(); }
}

forEachApp(async (app) => {
    const run = {contrib: partContrib, one: partOne, stale: partStale, ways: partWays};
    for (const p of PARTS) {
        const t0 = Date.now(); let ok = 'done';
        try { await run[p](app); } catch (e) { ok = 'FAILED'; console.log(`[i1225b ${app.name} ${p}] FAILED ${String(e.stack || e).split('\n').slice(0, 6).join(' | ')}`); }
        console.log(`[i1225b ${app.name} ${p}] ${ok} ${Math.round((Date.now() - t0) / 1000)}s`);
    }
});
void note;
