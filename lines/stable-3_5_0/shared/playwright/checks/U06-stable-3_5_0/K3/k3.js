// U06 on stable-3_5_0, claim check chunk K3 (build-out 2026-12-25): the accept wizard and the decline page.
// Spec lines/stable-3_5_0/docs/specs/U06-user-invitations.md: Actors "Accept or decline"; Fields, the accept wizard's
// table; Rules 5, 6, 7, 9, 10, 17, 17a; Settings "ORCID", "Minimum password length", "Privacy Statement"; register
// A4, A13, A18, A19, A21; notes v1, v6, v7. It drives what main's kept scripts do not settle; the rest of the chunk
// rests on those, run on this version (I03A a-c, H13D h13d + rule17, SW22 wrong + orcid, I28, I29, Ks27).
//
// PART= (comma separated; default form,names,rail,cancelled,decline,landings,readers,orcid,langs).
// Each twice, PROBE_RUN=s1, s2:
//   form       "Create … account" refused step by step (consent alone, empty boxes, Pass5, 33 characters), six
//              characters accepted; the consent's "Privacy Statement" link pressed over a filled form, and with the
//              journal's statement emptied; "Enter details" refused empty; the browser's Back and a reload there.
//   names      A18's other ends: names saved before "Back", changed after the review step; an invitation without names.
//   rail       the step list at the top pressed instead of the buttons, with a change unsaved, then the accept.
//   cancelled  the manager cancels the invitation while the recipient is inside the wizard.
//   decline    the decline page left, then confirmed: signed out, signed in as the invitee, as somebody else;
//              a newcomer's accept link opened while somebody is signed in, its window closed with Escape.
//   landings   one existing user per permission level, signed in: "Cancel Invitation Process", then accepting and
//              "View All Submissions"; a newcomer given Reader alone, signing in after the accept.
//   readers    a Reader who opened the link signed out: "Cancel Invitation Process", then signing in there (Author as the
//              control); OJS: a Subscription Manager signed in, cancelling and accepting.
//   orcid      ORCID on: "Verify ORCID iD" pressed (ORCID's site stood in, its return with ORCID out of reach); the
//              return ORCID's success gives (the row written as the callback writes it, the callback's own page text
//              answered in the browser); "Back" to the ORCID step; unverified iD; the Profile with ORCID on and off.
//   langs      a journal with English and French forms, names in French only (A18); a journal with French alone.
//   minimum    EXCLUSIVE lock: the site's "Minimum password length" at 8 and back to 6, on the site's own screen; ORCID
//              turned on for the whole site (rows written by SQL, put back) with the journal's own setting off.
// The slow answer (Rules 5, 7, A21, note v6) is driven by main's kept script on this version, PART=orcid of
// shared/playwright/checks/U60/I3-1223/check.js, with the same environment as below.
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U06-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=form,names \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> <this file>       (minimum: bin/app-lock.sh exclusive)
// Every part seeds its own scratch contexts (tag u06sk3…); no other file is read. Facts k3-<part>-<run>-<app>.json,
// screens <part>-<name>-<run>-<app>.json/.png. No assertions: the script records, the reader judges.
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag, sql, rawKeys} = require('../../../probe');

const PARTS = (process.env.PART || 'form,names,rail,cancelled,decline,landings,readers,orcid,langs').split(',');
const T = 30_000;
const PASS = 'Pass56-nova-key';
const ACR = {ojs: 'OJS', omp: 'OMP', ops: 'OPS'};
const ROLE = {ojs: 'Copyeditor', omp: 'Copyeditor', ops: 'Moderator'};
const ID = 'https://sandbox.orcid.org/0000-0002-1825-0097';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+(\/index\.php)?/, '').replace(/key=[^&#]+/, 'key=…');
const today = () => new Date().toISOString().slice(0, 10);
const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;

forEachApp(async (app) => {
    let part = 'init';
    let trail = [];
    const step = async (name, fn) => {
        let out;
        try {
            out = await fn();
        } catch (e) {
            out = {ERROR: flat(e.stack || e, 700)};
        }
        record(`k3-${part}`, {[name]: out === undefined ? 'done' : out}, {merge: true});
        console.log(`[k3 ${app.name} ${part}] ${name}: ${JSON.stringify(out).slice(0, 900)}`);
        return out;
    };
    const open = [];
    /** A browser of its own; its invitation calls go to `trail`. */
    const browser = async () => {
        const b = await launch(app);
        open.push(b);
        b.page.on('response', async (r) => {
            if (!/\/api\/v1\/invitations\/\d+\/key\//.test(r.url())) return;
            const q = r.request();
            if (q.method() === 'GET') return;
            const body = await r.json().catch(() => null);
            trail.push({call: r.url().split('/').pop(), status: r.status(), errors: body && (body.errors || body.error)});
        });
        return b.page;
    };
    const taken = () => trail.splice(0);
    const snap = async (page, name) => {
        const s = await screen(page);
        record(`${part}-${name}`, s);
        await shot(page, `${part}-${name}`).catch(() => {});
        return s;
    };
    const context = (key, extra = {}) => {
        const t = tag(`u06sk3${key}`);
        const {users = [], ...rest} = extra;
        return app.api.createContext({tag: t, users: [{username: `mgr${t}`, givenName: 'Maya', familyName: 'Manager', roles: ['manager']},
            ...users.map((u) => ({familyName: 'Person', ...u, username: `${u.username}${t}`}))], ...rest}).then((c) => ({...c, t, path: c.path || t}));
    };
    const at = (ctx, p) => app.url(`/index.php/${ctx.path}/en/${p}`);

    // --- the manager's side ---------------------------------------------------------------------------------------
    const access = async (page, ctx) => {
        await page.goto(at(ctx, 'management/settings/access'));
        await page.getByRole('heading', {name: 'Users & Roles'}).waitFor({timeout: T});
        await idle(page);
    };
    /** "Invite to a role" up to "Invitation Sent"; returns the emailed accept and decline links. */
    const invite = async (page, ctx, {to, given, family, givenFr, familyFr, role = ROLE[app.name]}) => {
        await access(page, ctx);
        await page.getByRole('button', {name: 'Invite to a role'}).click();
        await page.getByLabel(/Search for a user by email address/).fill(to);
        await page.getByRole('button', {name: 'Search User', exact: true}).click();
        await page.getByRole('heading', {name: /Enter details/}).waitFor({timeout: T});
        await idle(page);
        if (given) await page.getByLabel(/^Given Name/).first().fill(given);
        if (family) await page.getByLabel(/^Family Name/).first().fill(family);
        if (givenFr) {
            if (!(await page.getByLabel(/Given Name in French/).isVisible().catch(() => false))) await page.locator('main').getByRole('button', {name: 'French', exact: true}).click();
            await page.getByLabel(/Given Name in French/).fill(givenFr);
            if (familyFr) await page.getByLabel(/Family Name in French/).fill(familyFr);
        }
        const rows = page.getByRole('row').filter({has: page.locator('select[name="userGroupId"]')});
        if (!(await rows.count())) await page.getByRole('button', {name: 'Add Another Role'}).click();
        const row = rows.last();
        await row.locator('select[name="userGroupId"]').selectOption({label: role});
        await row.locator('input[name="dateStart"]').fill(today());
        const ms = row.locator('select[name="masthead"]');
        if (await ms.count()) await ms.selectOption({label: 'Does not appear on the masthead'});
        await page.getByRole('button', {name: 'Save And Continue'}).click();
        const subject = page.getByLabel(/^Subject/);
        await subject.waitFor({timeout: T});
        for (let i = 0; i < 60 && !(await subject.inputValue()); i++) await sleep(250);
        await page.locator('.composer__loadingTemplateMask').waitFor({state: 'detached', timeout: T}).catch(() => {});
        await idle(page);
        const marker = `K3 ${tag('m')}`;
        await subject.fill(marker);
        await page.getByRole('button', {name: 'Invite user to the role'}).click();
        await page.getByRole('dialog').filter({hasText: 'Invitation Sent'}).waitFor({timeout: T});
        const m = await app.mail.find({to, contains: marker, timeoutMs: T});
        const html = (await app.mail.fullMessage(m.ID)).HTML || '';
        const link = (op) => (html.match(new RegExp(`href=['"]([^'"]*/invitation/${op}\\?[^'"]+)['"]`, 'i')) || [])[1]?.replace(/&amp;/g, '&');
        return {accept: link('accept'), decline: link('decline'), to};
    };
    const tables = async (page, ctx, email) => {
        await access(page, ctx);
        const rows = async (name) => (await page.getByRole('table', {name}).getByRole('row').filter({hasText: email}).allInnerTexts()).map((x) => flat(x, 200));
        return {invitations: await rows(/Invitations \(/), users: await rows(/Current Users \(/)};
    };

    // --- the recipient's side -------------------------------------------------------------------------------------
    const heading = async (page) => flat(await page.locator('h2').filter({hasText: /^\s*STEP/}).first().innerText({timeout: 4000}).catch(() => null), 80);
    /** Open a link; the invitation's own answer waited for. */
    const visit = async (page, link) => {
        const answered = page.waitForResponse((r) => /\/invitations\/\d+\/key\/[^/?]+(\?.*)?$/.test(r.url()), {timeout: 15_000}).catch(() => null);
        await page.goto(link);
        if (await page.locator('.pkpSteps, h2').first().isVisible().catch(() => false)) await answered;
        await idle(page);
        await sleep(500);
        return heading(page);
    };
    const user = (page) => page.getByLabel(/^Username/);
    const pass = (page) => page.getByLabel(/^Password/);
    const consent = (page) => page.locator('main').getByRole('checkbox').first();
    const forward = async (page) => {
        await page.getByRole('button', {name: 'Save and continue'}).click();
        await idle(page);
        await sleep(600);
        return heading(page);
    };
    const back = async (page) => {
        await page.locator('main').getByRole('button', {name: 'Back', exact: true}).click();
        await idle(page);
        await sleep(500);
        return heading(page);
    };
    /** A step of the list at the top of the wizard, by its name. */
    const rail = async (page, name) => {
        const b = page.locator('.pkpSteps').getByRole('button').filter({hasText: name}).first();
        const out = {there: await b.count(), enabled: await b.isEnabled({timeout: 2000}).catch(() => null)};
        if (!out.there) return out;
        await b.click();
        await idle(page);
        await sleep(500);
        out.heading = await heading(page);
        return out;
    };
    const errors = async (page) => (await page.locator('.pkpFieldError:visible, .pkpFormFieldError:visible').allInnerTexts()).map((x) => flat(x, 200)).filter(Boolean);
    const account = async (page, {username, password = PASS}) => {
        await user(page).fill(username);
        await pass(page).fill(password);
        if (!(await consent(page).isChecked())) await consent(page).check();
        return forward(page);
    };
    const accountHolds = async (page) => ({
        username: await user(page).inputValue({timeout: 3000}).catch(() => null),
        password: (await pass(page).inputValue({timeout: 3000}).catch(() => '')).length,
        consent: await consent(page).isChecked({timeout: 3000}).catch(() => null),
    });
    const details = async (page) => page.locator('main input, main select').evaluateAll((els) => Object.fromEntries(els
        .filter((e) => /givenName|familyName|affiliation|userCountry/.test(e.name || e.id))
        .map((e) => [`${e.name || e.id}${e.getClientRects().length ? '' : ' (hidden)'}`, e.tagName === 'SELECT' ? (e.selectedOptions[0] ? e.selectedOptions[0].text.trim() : '') : e.value])));
    const given = (page) => page.getByLabel(/^Given Name/).first();
    const family = (page) => page.getByLabel(/^Family Name/).first();
    const country = (page) => page.getByLabel(/^Country/).first();
    const reviewText = async (page) => flat((await screen(page)).text.main, 900);
    const accept = async (page, name) => {
        taken();
        await page.getByRole('button', {name: new RegExp(`^Accept And Continue to ${ACR[app.name]}`)}).click();
        const dlg = page.getByRole('dialog').filter({hasText: /assigned a new role/});
        await dlg.waitFor({timeout: 8000}).catch(() => {});
        await idle(page);
        await sleep(400);
        const s = await snap(page, `${name}-accepted`);
        return {calls: taken(), dialog: flat(s.text.dialog, 200), notices: s.notices, errors: await errors(page), heading: await heading(page)};
    };
    const viewAll = async (page, name) => {
        const nav = page.waitForURL((u) => !/invitation\/accept/.test(String(u)), {timeout: T}).catch(() => {});
        await page.getByRole('button', {name: 'View All Submissions'}).click();
        await nav;
        return landed(page, name);
    };
    const landed = async (page, name) => {
        await page.waitForLoadState('load').catch(() => {});
        await idle(page);
        await sleep(400);
        const s = await snap(page, name);
        return {url: rel(page.url()), title: s.title, header: flat(s.text.header, 220), login: await page.locator('form#login').count(), dialog: flat(s.text.dialog, 200), main: flat(s.text.main, 260)};
    };
    const cancelWizard = async (page, name) => {
        await page.locator('main').getByRole('button', {name: 'Cancel', exact: true}).last().click();
        const dlg = page.getByRole('dialog').filter({hasText: 'Cancel Role Invitation Process?'});
        await dlg.waitFor({timeout: 8000});
        const nav = page.waitForURL((u) => !/invitation\/accept/.test(String(u)), {timeout: T}).catch(() => {});
        await dlg.getByRole('button', {name: 'Cancel Invitation Process'}).click();
        await nav;
        return landed(page, name);
    };
    const stored = (email) => sql(app, `select u.username, u.country, (select string_agg(s.setting_name || '[' || s.locale || ']=' || s.setting_value, '; ' order by s.setting_name, s.locale) from user_settings s where s.user_id = u.user_id and s.setting_name in ('givenName','familyName','affiliation')) from users u where lower(u.email) = lower(${lit(email)})`).trim() || null;
    const login = async (page, ctx, username, password) => {
        await signIn(page, username, {password, contextPath: ctx.path});
        await idle(page);
        return rel(page.url());
    };

    const run = {
        // ---------------------------------------------------------------------------------------------------------
        async form() {
            const ctx = await context('f');
            const m = await browser();
            await signIn(m, `mgr${ctx.t}`, {contextPath: ctx.path});
            const inv = await invite(m, ctx, {to: `a${ctx.t}@mail.test`, given: 'Ina', family: 'Nonce'});
            const v = await browser();
            await step('refusals', async () => {
                const o = {first: await visit(v, inv.accept)};
                await snap(v, 'create');
                o.passwordText = flat(await v.locator('.pkpFormField').filter({has: pass(v)}).first().innerText(), 300);
                o.raw = await rawKeys(v);
                await loc(v, 'accept wizard: Username', user(v));
                await loc(v, 'accept wizard: Password', pass(v));
                await loc(v, 'accept wizard: the privacy consent box', consent(v));
                const press = async (key) => {
                    const h = await forward(v);
                    const s = await snap(v, key);
                    o[key] = {heading: h, errors: await errors(v), notices: s.notices, dialog: flat(s.text.dialog, 200), calls: taken()};
                };
                await press('all-empty');
                await user(v).fill(`acc${ctx.t}`);
                await pass(v).fill('Pass56');
                await press('consent-unticked');
                await user(v).fill('');
                await pass(v).fill('');
                await consent(v).check();
                await press('boxes-empty');
                await user(v).fill(`acc${ctx.t}`);
                await press('password-empty');
                await user(v).fill('');
                await pass(v).fill('Pass56');
                await press('username-empty');
                await user(v).fill(`acc${ctx.t}`);
                await pass(v).fill('Pass5');
                await press('pass5');
                await user(v).fill('u'.repeat(33));
                await pass(v).fill('Pass56');
                await press('username-33');
                await user(v).fill(`acc${ctx.t}`);
                await press('pass56');
                return o;
            });
            await step('details-refused', async () => {
                const o = {arrived: await details(v)};
                await given(v).fill('');
                o.heading = await forward(v);
                const s = await snap(v, 'details-empty');
                o.errors = await errors(v);
                o.beside = (await v.locator('main .pkpFormField').filter({has: v.locator('.pkpFieldError:visible, .pkpFormFieldError:visible')}).locator('label').allInnerTexts()).map((x) => flat(x, 60));
                o.notices = s.notices;
                o.calls = taken();
                return o;
            });
            await step('browser-back', async () => {
                const o = {on: await heading(v), url: rel(v.url())};
                await given(v).fill('Ina');
                await country(v).selectOption({label: 'Canada'});
                o.review = await forward(v);
                o.reviewUrl = rel(v.url());
                await v.goBack().catch((e) => { o.error = flat(e.message, 200); });
                await sleep(1200);
                await idle(v);
                await snap(v, 'browser-back-1');
                o.back1 = {heading: await heading(v), url: rel(v.url())};
                await v.goBack().catch(() => {});
                await sleep(1200);
                await snap(v, 'browser-back-2');
                o.back2 = {heading: await heading(v), url: rel(v.url())};
                return o;
            });
            await step('reload-on-details', async () => {
                await visit(v, inv.accept);
                await account(v, {username: `acc${ctx.t}`});
                await family(v).fill('Unsaved');
                await v.reload();
                await idle(v);
                await sleep(800);
                await snap(v, 'details-reloaded');
                const o = {heading: await heading(v), holds: await accountHolds(v)};
                await account(v, {username: `acc${ctx.t}`});
                o.details = await details(v);
                return o;
            });
            await step('consent-link', async () => {
                const f = await browser();
                await visit(f, inv.accept);
                await user(f).fill(`typed${ctx.t}`);
                await pass(f).fill(PASS);
                const a = f.locator('main').getByRole('link', {name: 'Privacy Statement'});
                const o = {count: await a.count(), target: await a.getAttribute('target'), href: rel(await a.getAttribute('href'))};
                const pages = f.context().pages().length;
                await a.click();
                await sleep(1500);
                await idle(f);
                const s = await snap(f, 'privacy-page');
                o.after = {url: rel(f.url()), newTab: f.context().pages().length - pages, title: s.title, main: flat(s.text.main, 260)};
                await f.goBack();
                await sleep(1500);
                await idle(f);
                await snap(f, 'privacy-back');
                o.returned = {url: rel(f.url()), heading: await heading(f), holds: await accountHolds(f)};
                return o;
            });
            await step('no-statement', async () => {
                await m.goto(at(ctx, 'management/settings/website'));
                await idle(m);
                await m.locator('#setup-button').click();
                await m.locator('#privacy-button').click();
                await idle(m);
                const box = m.locator('[id="privacy"] form');
                await box.waitFor({timeout: T});
                await m.waitForFunction(() => (window.tinymce?.get() || []).some((e) => /privacyStatement/.test(e.id) && e.initialized), null, {timeout: T});
                await m.evaluate(() => { const e = window.tinymce.get().find((x) => /privacyStatement/.test(x.id)); e.focus(); e.setContent(''); e.fire('change'); e.fire('blur'); });
                await sleep(500);
                const saved = m.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 10_000}).catch(() => null);
                await box.getByRole('button', {name: 'Save', exact: true}).click();
                const r = await saved;
                const o = {save: r && r.status(), rows: sql(app, `select locale, length(setting_value) from ${app.contextTables.settings} where ${app.contextTables.id} = ${Number(ctx.contextId)} and setting_name = 'privacyStatement'`)};
                const f = await browser();
                await visit(f, inv.accept);
                await snap(f, 'no-statement-create');
                const a = f.locator('main').getByRole('link', {name: 'Privacy Statement'});
                o.link = await a.count();
                if (o.link) {
                    const resp = f.waitForResponse((x) => /about\/privacy/.test(x.url()), {timeout: T}).catch(() => null);
                    await a.click();
                    const x = await resp;
                    await sleep(1000);
                    await idle(f);
                    const s = await snap(f, 'no-statement-page');
                    o.page = {status: x && x.status(), url: rel(f.url()), main: flat(s.text.main, 260)};
                }
                return o;
            });
        },
        // ---------------------------------------------------------------------------------------------------------
        async names() {
            const ctx = await context('n');
            const m = await browser();
            await signIn(m, `mgr${ctx.t}`, {contextPath: ctx.path});
            await step('saved-then-changed', async () => {
                const inv = await invite(m, ctx, {to: `s${ctx.t}@mail.test`, given: 'Ina', family: 'Nonce'});
                const v = await browser();
                await visit(v, inv.accept);
                const o = {details: await account(v, {username: `s${ctx.t}`})};
                await given(v).fill('Sava');
                await family(v).fill('Saved');
                await country(v).selectOption({label: 'Canada'});
                o.review = await forward(v);
                o.reviewText = await reviewText(v);
                await v.locator('main').getByRole('button', {name: 'Edit', exact: true}).click();
                await idle(v);
                await sleep(400);
                o.edit = {heading: await heading(v), holds: await details(v)};
                // "Back" with nothing changed, first
                o.backUnchanged = await back(v);
                o.forwardUnchanged = await forward(v);
                o.unchanged = await details(v);
                await given(v).fill('Typa');
                await family(v).fill('Typed');
                o.back = await back(v);
                o.forward = await forward(v);
                await snap(v, 'saved-then-changed');
                o.after = await details(v);
                o.review2 = await forward(v);
                o.review2Text = await reviewText(v);
                o.backFromReview = await back(v);
                o.forwardAgain = await forward(v);
                o.cancelOnReview = await cancelWizard(v, 'review-cancelled');
                o.rows = await tables(m, ctx, inv.to);
                o.reopened = {heading: await visit(v, inv.accept), holds: await accountHolds(v)};
                o.calls = taken().map((c) => `${c.call} ${c.status}`);
                return o;
            });
            await step('no-names-held', async () => {
                const inv = await invite(m, ctx, {to: `w${ctx.t}@mail.test`});
                const v = await browser();
                await visit(v, inv.accept);
                await account(v, {username: `w${ctx.t}`});
                const o = {arrived: await details(v)};
                await given(v).fill('Kepta');
                await family(v).fill('Keptson');
                o.back = await back(v);
                o.forward = await forward(v);
                await snap(v, 'no-names-held');
                o.after = await details(v);
                await country(v).selectOption({label: 'Canada'});
                o.review = await forward(v);
                o.accepted = await accept(v, 'no-names');
                o.stored = stored(inv.to);
                return o;
            });
        },
        // ---------------------------------------------------------------------------------------------------------
        async rail() {
            const ctx = await context('r');
            const m = await browser();
            await signIn(m, `mgr${ctx.t}`, {contextPath: ctx.path});
            await step('names-over-the-list', async () => {
                const inv = await invite(m, ctx, {to: `r${ctx.t}@mail.test`, given: 'Ina', family: 'Nonce'});
                const v = await browser();
                await visit(v, inv.accept);
                const o = {railOnFirst: (await v.locator('.pkpSteps').getByRole('button').allInnerTexts()).map((x) => flat(x, 60))};
                await account(v, {username: `r${ctx.t}`});
                await loc(v, 'accept wizard: a started step in the list at the top', v.locator('.pkpSteps').getByRole('button'));
                await given(v).fill('Railla');
                o.toCreate = await rail(v, /Create .* account/);
                o.createHolds = await accountHolds(v);
                o.toDetails = await rail(v, /Enter details/);
                await snap(v, 'details-over-the-list');
                o.detailsAfter = await details(v);
                o.callsSoFar = taken().map((c) => `${c.call} ${c.status}`);
                await country(v).selectOption({label: 'Canada'});
                o.review = await forward(v);
                o.reviewText = await reviewText(v);
                await v.locator('main').getByRole('button', {name: 'Edit', exact: true}).click();
                await idle(v);
                await given(v).fill('Unsaved');
                await family(v).fill('Overlist');
                taken();
                o.toReview = await rail(v, /Review & create account/);
                await snap(v, 'review-over-the-list');
                o.review2Text = await reviewText(v);
                o.callsBeforeAccept = taken();
                o.accepted = await accept(v, 'over-the-list');
                o.stored = stored(inv.to);
                o.signIn = await login(v, ctx, `r${ctx.t}`, PASS);
                await v.goto(at(ctx, 'user/profile'));
                await idle(v);
                await snap(v, 'over-the-list-profile');
                o.profile = {given: await v.locator('input[name="givenName[en]"]').inputValue().catch(() => null), family: await v.locator('input[name="familyName[en]"]').inputValue().catch(() => null)};
                o.rows = await tables(m, ctx, inv.to);
                return o;
            });
            await step('account-over-the-list', async () => {
                const inv = await invite(m, ctx, {to: `q${ctx.t}@mail.test`, given: 'Quin', family: 'Nonce'});
                const v = await browser();
                await visit(v, inv.accept);
                await account(v, {username: `q${ctx.t}`});
                await country(v).selectOption({label: 'Canada'});
                const o = {review: await forward(v)};
                o.toCreate = await rail(v, /Create .* account/);
                await user(v).fill(`changed${ctx.t}`.slice(0, 32));
                await pass(v).fill('Another-key-99');
                taken();
                o.toReview = await rail(v, /Review & create account/);
                await snap(v, 'review-other-account');
                o.reviewText = await reviewText(v);
                o.callsBeforeAccept = taken();
                o.accepted = await accept(v, 'other-account');
                o.stored = stored(inv.to);
                // the pair the review step showed and the newcomer typed last, then the pair saved before
                for (const [key, name, word] of [['shownPair', `changed${ctx.t}`.slice(0, 32), 'Another-key-99'], ['savedPair', `q${ctx.t}`, PASS]]) {
                    const w = await browser();
                    await w.goto(at(ctx, 'login'));
                    await w.locator('input#username').fill(name);
                    await w.locator('input#password').fill(word);
                    await w.locator('form#login button[type="submit"]').click();
                    await sleep(1500);
                    o[key] = await landed(w, `other-account-${key}`);
                }
                return o;
            });
        },
        // ---------------------------------------------------------------------------------------------------------
        async cancelled() {
            const ctx = await context('c');
            const m = await browser();
            await signIn(m, `mgr${ctx.t}`, {contextPath: ctx.path});
            const cancelRow = async (email) => {
                await access(m, ctx);
                const row = m.getByRole('table', {name: /Invitations \(/}).getByRole('row').filter({hasText: email});
                await row.getByRole('button', {name: /options/i}).click();
                await m.getByRole('menuitem', {name: 'Cancel Invite'}).click();
                const dlg = m.getByRole('dialog').last();
                await dlg.waitFor({timeout: T});
                await snap(m, `cancel-dialog-${email.split('u06')[0]}`);
                await dlg.getByRole('button', {name: /^Cancel Invit/}).first().click();
                await idle(m);
                await sleep(500);
                return (await tables(m, ctx, email)).invitations;
            };
            for (const [key, on] of [['on-details', 'details'], ['on-review', 'review']]) await step(key, async () => {
                const inv = await invite(m, ctx, {to: `${on}${ctx.t}@mail.test`, given: 'Cana', family: 'Cancelled'});
                const v = await browser();
                await visit(v, inv.accept);
                await account(v, {username: `${on}${ctx.t}`});
                await country(v).selectOption({label: 'Canada'});
                if (on === 'review') await forward(v);
                const o = {on: await heading(v), rowAfterCancel: await cancelRow(inv.to)};
                taken();
                const button = on === 'review' ? new RegExp(`^Accept And Continue to ${ACR[app.name]}`) : 'Save and continue';
                await v.getByRole('button', {name: button}).click();
                await idle(v);
                await sleep(1000);
                const s = await snap(v, key);
                o.after = {heading: await heading(v), dialog: flat(s.text.dialog, 300), notices: s.notices, errors: await errors(v), calls: taken()};
                const ok = v.getByRole('dialog').getByRole('button').first();
                if (await ok.isVisible().catch(() => false)) {
                    o.pressed = flat(await ok.innerText());
                    await ok.click();
                    await sleep(800);
                    await idle(v);
                    const s2 = await snap(v, `${key}-dismissed`);
                    o.dismissed = {url: rel(v.url()), heading: await heading(v), dialog: flat(s2.text.dialog, 200)};
                }
                if (on === 'details' && /Review/.test((await heading(v)) || '')) o.acceptThen = await accept(v, key);
                o.stored = stored(inv.to);
                return o;
            });
        },
        // ---------------------------------------------------------------------------------------------------------
        async decline() {
            const ctx = await context('d', {users: [{username: 'inv', givenName: 'Ivy', roles: ['author']}, {username: 'oth', givenName: 'Otto', roles: ['reader']},
                {username: 'rdr', givenName: 'Ruth', roles: ['reader']}]});
            const m = await browser();
            await signIn(m, `mgr${ctx.t}`, {contextPath: ctx.path});
            const confirm = async (page, name) => {
                await page.getByRole('button', {name: 'Confirm Decline Invitation'}).click();
                await page.waitForLoadState('load').catch(() => {});
                return landed(page, name);
            };
            const both = async (page, inv, name) => {
                const o = {};
                for (const op of ['accept', 'decline']) {
                    const r = await page.goto(inv[op]);
                    await idle(page);
                    const s = await snap(page, `${name}-${op}-after`);
                    o[op] = {status: r.status(), main: flat(s.text.main, 260)};
                }
                return o;
            };
            await step('signed-out', async () => {
                const inv = await invite(m, ctx, {to: `n${ctx.t}@mail.test`, given: 'Dina', family: 'Declines'});
                const v = await browser();
                await v.goto(inv.decline);
                await idle(v);
                const s = await snap(v, 'page');
                const o = {title: s.title, main: flat(s.text.main, 400), controls: (await v.locator('main button, main a, main input[type=submit]').allInnerTexts()).map((x) => flat(x, 60))};
                await loc(v, 'decline page: the button', v.getByRole('button', {name: 'Confirm Decline Invitation'}));
                await v.goto(at(ctx, 'about'));
                o.left = {rows: await tables(m, ctx, inv.to), link: await visit(v, inv.accept)};
                await v.goto(inv.decline);
                await idle(v);
                o.confirmed = await confirm(v, 'signed-out-landed');
                o.after = await both(v, inv, 'signed-out');
                o.rows = await tables(m, ctx, inv.to);
                o.stored = stored(inv.to);
                return o;
            });
            await step('signed-in-invitee', async () => {
                const inv = await invite(m, ctx, {to: `inv${ctx.t}@mail.test`});
                const v = await browser();
                await signIn(v, `inv${ctx.t}`, {contextPath: ctx.path});
                await v.goto(inv.decline);
                await idle(v);
                const o = {confirmed: await confirm(v, 'signed-in-landed')};
                o.after = await both(v, inv, 'signed-in');
                o.rows = await tables(m, ctx, inv.to);
                return o;
            });
            await step('signed-in-reader', async () => {
                const inv = await invite(m, ctx, {to: `rdr${ctx.t}@mail.test`, role: 'Author'});
                const v = await browser();
                await signIn(v, `rdr${ctx.t}`, {contextPath: ctx.path});
                await v.goto(inv.decline);
                await idle(v);
                return {confirmed: await confirm(v, 'signed-in-reader-landed'), rows: await tables(m, ctx, inv.to)};
            });
            await step('signed-in-as-another', async () => {
                const inv = await invite(m, ctx, {to: `y${ctx.t}@mail.test`, given: 'Yara', family: 'Newcomer'});
                const v = await browser();
                await signIn(v, `oth${ctx.t}`, {contextPath: ctx.path});
                await v.goto(inv.decline);
                await idle(v);
                const s = await snap(v, 'another-page');
                return {main: flat(s.text.main, 300), dialog: flat(s.text.dialog, 200)};
            });
            await step('newcomer-link-signed-in', async () => {
                const inv = await invite(m, ctx, {to: `x${ctx.t}@mail.test`, given: 'Xena', family: 'Newcomer'});
                const v = await browser();
                await signIn(v, `oth${ctx.t}`, {contextPath: ctx.path});
                await visit(v, inv.accept);
                const s = await snap(v, 'refused');
                const dlg = v.getByRole('dialog').filter({hasText: 'Invitation not accepted'});
                const o = {behind: await heading(v), dialog: flat(s.text.dialog, 300), buttons: await dlg.getByRole('button').evaluateAll((els) => els.map((e) => (e.getAttribute('aria-label') || e.innerText).trim()))};
                await dlg.press('Escape');
                await sleep(1500);
                o.escaped = await landed(v, 'refused-escaped');
                await visit(v, inv.accept);
                await dlg.getByRole('button', {name: 'Logout'}).click();
                await v.waitForURL(/login/, {timeout: T}).catch(() => {});
                o.loggedOut = await landed(v, 'refused-logout');
                o.reopened = await visit(v, inv.accept);
                o.rows = await tables(m, ctx, inv.to);
                return o;
            });
        },
        // ---------------------------------------------------------------------------------------------------------
        async landings() {
            const LEVELS = {
                ojs: [['man', 'manager'], ['edi', 'editor'], ['sec', 'sectionEditor'], ['ass', 'layoutEditor'], ['rev', 'externalReviewer'], ['aut', 'author'], ['rea', 'reader']],
                omp: [['man', 'manager'], ['edi', 'editor'], ['sec', 'sectionEditor'], ['ass', 'layoutEditor'], ['rev', 'externalReviewer'], ['aut', 'author'], ['rea', 'reader']],
                ops: [['man', 'manager'], ['sec', 'sectionEditor'], ['ass', 'editorialBoardMember'], ['aut', 'author'], ['rea', 'reader']],
            }[app.name];
            const ctx = await context('l', {users: LEVELS.map(([k, role]) => ({username: k, givenName: k.toUpperCase(), roles: [role]}))});
            const m = await browser();
            await signIn(m, `mgr${ctx.t}`, {contextPath: ctx.path});
            const offered = ['Author', 'Reader'];
            for (const [k, role] of LEVELS) await step(`${k}-${role}`, async () => {
                const inv = await invite(m, ctx, {to: `${k}${ctx.t}@mail.test`, role: role === 'author' ? offered[1] : offered[0]});
                const v = await browser();
                const o = {usual: await login(v, ctx, `${k}${ctx.t}`)};
                o.first = await visit(v, inv.accept);
                o.passwordBoxes = await v.locator('input[type=password]').count();
                o.cancel = await cancelWizard(v, `${k}-cancelled`);
                o.rows = await tables(m, ctx, inv.to);
                o.again = await visit(v, inv.accept);
                o.accepted = await accept(v, k);
                o.viewAll = await viewAll(v, `${k}-view-all`);
                return o;
            });
            await step('newcomer-reader', async () => {
                const inv = await invite(m, ctx, {to: `new${ctx.t}@mail.test`, given: 'Rea', family: 'Newcomer', role: 'Reader'});
                const v = await browser();
                await visit(v, inv.accept);
                await account(v, {username: `new${ctx.t}`});
                await country(v).selectOption({label: 'Canada'});
                await forward(v);
                const o = {accepted: await accept(v, 'newcomer-reader')};
                o.viewAll = await viewAll(v, 'newcomer-reader-view-all');
                // the sign-in form it landed on
                await v.locator('input#username').fill(`new${ctx.t}`);
                await v.locator('input#password').fill(PASS);
                await v.locator('form#login button[type="submit"]').click();
                await v.waitForURL((u) => !/\/login/.test(String(u)), {timeout: T}).catch(() => {});
                o.signedIn = await landed(v, 'newcomer-reader-signed-in');
                return o;
            });
        },
        // ---------------------------------------------------------------------------------------------------------
        async readers() {
            const people = [['rdo', 'reader'], ['auo', 'author'], ...(app.name === 'ojs' ? [['sub', 'subscriptionManager']] : [])];
            const ctx = await context('q', {users: people.map(([k, role]) => ({username: k, givenName: k.toUpperCase(), roles: [role], password: PASS}))});
            const m = await browser();
            await signIn(m, `mgr${ctx.t}`, {contextPath: ctx.path});
            for (const k of ['rdo', 'auo']) await step(`${k}-signed-out`, async () => {
                const inv = await invite(m, ctx, {to: `${k}${ctx.t}@mail.test`});
                const v = await browser();
                const o = {first: await visit(v, inv.accept)};
                o.cancel = await cancelWizard(v, `${k}-cancelled`);
                await v.locator('input#username').fill(`${k}${ctx.t}`);
                await v.locator('input#password').fill(PASS);
                await v.locator('form#login button[type="submit"]').click();
                await v.waitForURL((u) => !/\/login/.test(String(u)), {timeout: T}).catch(() => {});
                o.signedIn = await landed(v, `${k}-signed-in`);
                return o;
            });
            if (app.name === 'ojs') await step('sub-subscriptionManager', async () => {
                const inv = await invite(m, ctx, {to: `sub${ctx.t}@mail.test`, role: 'Reader'});
                const v = await browser();
                const o = {usual: await login(v, ctx, `sub${ctx.t}`, PASS)};
                o.first = await visit(v, inv.accept);
                o.cancel = await cancelWizard(v, 'sub-cancelled');
                o.again = await visit(v, inv.accept);
                o.accepted = await accept(v, 'sub');
                o.viewAll = await viewAll(v, 'sub-view-all');
                return o;
            });
        },
        // ---------------------------------------------------------------------------------------------------------
        async orcid() {
            const on = await context('o', {orcid: {}, users: [{username: 'unv', givenName: 'Una', roles: ['author'], orcid: ID, orcidIsVerified: false}]});
            const off = await context('p', {users: [{username: 'mem', givenName: 'Mem', roles: ['author']}, {username: 'ver', givenName: 'Vera', roles: ['author'], orcid: ID, orcidIsVerified: true}]});
            const m = await browser();
            await signIn(m, `mgr${on.t}`, {contextPath: on.path});
            const inv = await invite(m, on, {to: `o${on.t}@mail.test`, given: 'Ora', family: 'Newcomer'});
            const id = Number(inv.accept.match(/id=(\d+)/)[1]);
            const v = await browser();
            const popup = async (name, onReturn) => {
                const o = {};
                await v.context().unroute(/orcid\.org\//).catch(() => {});
                await v.context().route(/^https:\/\/(sandbox\.)?orcid\.org\//, (route) => {
                    const u = new URL(route.request().url());
                    const to = u.searchParams.get('redirect_uri');
                    if (!to) return route.fulfill({status: 200, contentType: 'text/html', body: ''});
                    o.asked = {host: u.host, path: u.pathname, scope: u.searchParams.get('scope'), params: [...u.searchParams.keys()], back: rel(to).replace(/invitationNonce=[^&]+/, 'invitationNonce=…')};
                    const back = app.url(to.replace(/^https?:\/\/[^/]+/, ''));
                    return route.fulfill({status: 200, contentType: 'text/html', body: `<!doctype html><title>ORCID stand-in</title><a id="authorize" href="${`${back}${back.includes('?') ? '&' : '?'}code=k3code`.replace(/&/g, '&amp;')}">Authorize access</a>`});
                });
                const opened = v.context().waitForEvent('page', {timeout: 10_000});
                await v.locator('main').getByRole('button', {name: 'Verify ORCID iD'}).last().click();
                const p = await opened;
                await p.locator('#authorize').waitFor({timeout: T});
                o.title = await p.title();
                o.wizardBehind = await heading(v);
                if (onReturn) await onReturn(p);
                const answer = p.waitForResponse((r) => /authorizeOrcid/.test(r.url()), {timeout: T}).catch(() => null);
                await p.locator('#authorize').click();
                const r = await answer;
                o.returnStatus = r && r.status();
                await sleep(2500);
                o.popupClosed = p.isClosed();
                if (!p.isClosed()) {
                    o.popupText = flat(await p.locator('body').innerText().catch(() => null), 300);
                    await p.close();
                }
                await idle(v);
                const s = await snap(v, name);
                o.wizard = {heading: await heading(v), notices: s.notices, dialog: flat(s.text.dialog, 200)};
                return o;
            };
            await step('verify-out-of-reach', async () => {
                const o = {first: await visit(v, inv.accept), buttons: (await v.locator('main').getByRole('button').allInnerTexts()).map((x) => flat(x, 60))};
                Object.assign(o, await popup('verify-out-of-reach'));
                return o;
            });
            await step('back-to-orcid', async () => {
                await v.getByRole('button', {name: 'Skip ORCID verification'}).click();
                await sleep(400);
                const o = {skipped: await heading(v)};
                await user(v).fill(`typed${on.t}`);
                await pass(v).fill(PASS);
                await consent(v).check();
                o.back = await back(v);
                await v.getByRole('button', {name: 'Skip ORCID verification'}).click();
                await sleep(400);
                o.again = await heading(v);
                o.holds = await accountHolds(v);
                return o;
            });
            await step('verified', async () => {
                await visit(v, inv.accept);
                const o = {};
                Object.assign(o, await popup('verified', async (p) => {
                    // the payload as AuthorizeUserData writes it on success, and the page it prints then
                    sql(app, `update invitations set payload = (payload::jsonb || '{"orcid": "${ID}", "orcidIsVerified": true}'::jsonb)::text::${sql(app, "select data_type from information_schema.columns where table_name = 'invitations' and column_name = 'payload'").trim()} where invitation_id = ${id}`);
                    await p.route(/authorizeOrcid/, (r) => r.fulfill({status: 200, contentType: 'text/html', body: '<html><body><script type="text/javascript">opener.pkp.eventBus.$emit("orcidAddedToInvitation");window.close();</script></body></html>'}));
                }));
                o.details = await account(v, {username: `o${on.t}`});
                await snap(v, 'verified-details');
                o.line = flat(await v.locator('main h4').filter({hasText: /^\s*ORCID iD\s*$/}).first().locator('xpath=..').innerText(), 300);
                await country(v).selectOption({label: 'Canada'});
                o.review = await forward(v);
                o.reviewText = await reviewText(v);
                await snap(v, 'verified-review');
                o.reopened = await visit(v, inv.accept);
                o.reopenedButtons = (await v.locator('main').getByRole('button').allInnerTexts()).map((x) => flat(x, 60));
                await snap(v, 'verified-reopened');
                return o;
            });
            await step('unverified-member', async () => {
                const u = await invite(m, on, {to: `unv${on.t}@mail.test`});
                const w = await browser();
                const o = {first: await visit(w, u.accept)};
                await w.getByRole('button', {name: 'Skip ORCID verification'}).click();
                await sleep(500);
                o.review = await heading(w);
                o.reviewText = await reviewText(w);
                await snap(w, 'unverified-review');
                o.icon = await w.locator('main .pkpIcon--Orcid, main svg[class*="rcid"], main [class*="icon"] svg').count();
                o.back = await back(w);
                return o;
            });
            await step('profile-on', async () => {
                const w = await browser();
                await signIn(w, `unv${on.t}`, {contextPath: on.path});
                await w.goto(at(on, 'user/profile'));
                await idle(w);
                await sleep(500);
                const s = await snap(w, 'profile-on');
                return {orcid: (s.text.main.match(/[^\n]*ORCID[^\n]*/g) || []).slice(0, 6)};
            });
            await signIn(m, `mgr${off.t}`, {contextPath: off.path});
            for (const k of ['mem', 'ver']) await step(`off-${k}`, async () => {
                const u = await invite(m, off, {to: `${k}${off.t}@mail.test`});
                const w = await browser();
                await signIn(w, `${k}${off.t}`, {contextPath: off.path});
                const o = {first: await visit(w, u.accept), text: await reviewText(w)};
                await snap(w, `off-${k}-review`);
                o.accepted = await accept(w, `off-${k}`);
                await viewAll(w, `off-${k}-view-all`);
                await w.goto(at(off, 'user/profile'));
                await w.locator('input[name^="givenName"]').first().waitFor({timeout: T});
                await idle(w);
                const s = await snap(w, `off-${k}-profile`);
                o.profile = {orcid: s.text.main.match(/[^\n]*ORCID[^\n]*/g), given: await w.locator('input[name^="givenName"]').first().inputValue().catch(() => null)};
                return o;
            });
        },
        // ---------------------------------------------------------------------------------------------------------
        async langs() {
            const two = await context('t', {context: {name: {en: 'Letters Two', fr_CA: 'Lettres Deux'}, supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}});
            const fr = await context('g', {context: {name: {en: 'Letters French', fr_CA: 'Lettres'}, primaryLocale: 'fr_CA', supportedLocales: ['fr_CA', 'en'], supportedFormLocales: ['fr_CA']}});
            const m = await browser();
            const language = async (page) => page.locator('.pkpFormLocales button').evaluateAll((els) => els.map((e) => `${e.innerText.replace(/\s+/g, ' ').trim()}${/isActive|active/i.test(e.className) || e.getAttribute('aria-pressed') === 'true' ? ' (on)' : ''}`));
            await signIn(m, `mgr${two.t}`, {contextPath: two.path});
            await step('french-only-names', async () => {
                const inv = await invite(m, two, {to: `t${two.t}@mail.test`, givenFr: 'Nadine', familyFr: 'Plume'});
                const v = await browser();
                await visit(v, inv.accept);
                await account(v, {username: `t${two.t}`});
                await snap(v, 'french-only-arrived');
                const o = {arrived: await details(v), languages: await language(v)};
                await given(v).fill('Typeda');
                await family(v).fill('Typedson');
                o.typed = await details(v);
                o.back = await back(v);
                o.forward = await forward(v);
                await snap(v, 'french-only-after-back');
                o.after = await details(v);
                o.calls = taken().map((c) => `${c.call} ${c.status}`);
                return o;
            });
            await signIn(m, `mgr${fr.t}`, {contextPath: fr.path});
            await step('french-journal', async () => {
                const inv = await invite(m, fr, {to: `g${fr.t}@mail.test`, given: 'Aline', family: 'Encre'});
                const v = await browser();
                const o = {link: rel(inv.accept)};
                await v.goto(inv.accept);
                await idle(v);
                await sleep(800);
                const s = await snap(v, 'french-journal-arrived');
                o.main = flat(s.text.main, 700);
                // every untranslated key of the wizard and the decline page in French
                o.raw = {};
                const keys = async (key) => { o.raw[key] = await rawKeys(v); await snap(v, `french-${key}`); };
                const primary = async () => { await v.locator('main').getByRole('button').last().click(); await idle(v); await sleep(700); };
                await keys('create');
                await v.locator('input[name="username"]').fill(`g${fr.t}`);
                await v.locator('input[name="password"]').fill(PASS);
                await consent(v).check();
                await primary();
                await keys('details');
                await v.locator('select[name="userCountry"]').selectOption('CA');
                await primary();
                await keys('review');
                const dialog = await v.goto(inv.decline);
                o.raw.declineStatus = dialog.status();
                await idle(v);
                await keys('decline');
                // the same page in English, as the visitor's language link opens it
                await v.goto(inv.accept.replace(`/${fr.path}/`, `/${fr.path}/en/`).replace('/en/en/', '/en/').replace('/fr_CA/', '/'));
                await idle(v);
                await sleep(800);
                o.english = await heading(v);
                await account(v, {username: `g${fr.t}`});
                await snap(v, 'french-journal-details');
                o.arrived = await details(v);
                o.languages = await language(v);
                await country(v).selectOption({label: 'Canada'});
                o.review = await forward(v);
                await snap(v, 'french-journal-review');
                o.reviewText = await reviewText(v);
                o.accepted = await accept(v, 'french-journal');
                o.stored = stored(inv.to);
                return o;
            });
        },
        // ---------------------------------------------------------------------------------------------------------
        async minimum() {
            const {SiteSettingsPage} = require('../../../pages/SiteSettingsPages.js');
            const ctx = await context('m', {users: [{username: 'mem', givenName: 'Mem', roles: ['author']}]});
            const m = await browser();
            const min = () => sql(app, 'select min_password_length from site').trim();
            await signIn(m, `mgr${ctx.t}`, {contextPath: ctx.path});
            const inv = await invite(m, ctx, {to: `m${ctx.t}@mail.test`, given: 'Mina', family: 'Minimum'});
            const mem = await invite(m, ctx, {to: `mem${ctx.t}@mail.test`});
            const a = await browser();
            await signIn(a, 'admin');
            const set = async (n, name) => {
                await a.goto('about:blank');
                const site = new SiteSettingsPage(a);
                await site.goto();
                await site.openTop('Site Setup');
                const f = await site.settings();
                const o = {tabs: (await site.sideTabs('Site Setup').allInnerTexts()).map((x) => flat(x, 40)), opened: await f.minPasswordLength.inputValue(), title: flat(await a.locator('h1').first().innerText().catch(() => null), 60),
                    label: flat(await a.locator('label[for^="siteConfig-minPasswordLength-control"]').first().innerText().catch(() => null))};
                await f.siteName().fill('K3 Site');
                await f.minPasswordLength.fill(String(n));
                const r = await f.pressSave();
                await snap(a, name);
                o.save = r && r.status ? r.status() : r;
                o.stored = min();
                return o;
            };
            const orcidRows = ['orcidEnabled', 'orcidApiType', 'orcidClientId', 'orcidClientSecret'];
            const had = sql(app, `select count(*) from site_settings where setting_name in (${orcidRows.map(lit).join(',')})`).trim();
            try {
                await step('before', async () => ({min: min(), siteOrcidRows: had}));
                await step('set-8', () => set(8, 'site-settings-8'));
                await step('at-8', async () => {
                    const v = await browser();
                    const o = {first: await visit(v, inv.accept)};
                    o.passwordText = flat(await v.locator('.pkpFormField').filter({has: pass(v)}).first().innerText(), 300);
                    for (const p of ['Pass5', 'Pass567']) {
                        const h = await account(v, {username: `m${ctx.t}`, password: p});
                        const s = await snap(v, `at-8-${p}`);
                        o[p] = {heading: h, errors: await errors(v), notices: s.notices, calls: taken()};
                    }
                    o.Pass5678 = {heading: await account(v, {username: `m${ctx.t}`, password: 'Pass5678'}), errors: await errors(v)};
                    return o;
                });
                await step('site-orcid', async () => {
                    const o = {before: {}, during: {}, after: {}};
                    const look = async (into) => {
                        const v = await browser();
                        into.newcomer = await visit(v, inv.accept);
                        await snap(v, `site-orcid-newcomer-${into === o.during ? 'on' : 'off'}`);
                        into.member = await visit(v, mem.accept);
                    };
                    await look(o.before);
                    const names = `(${orcidRows.map(lit).join(',')})`;
                    const held = sql(app, `select setting_name || '=' || coalesce(setting_value, '') from site_settings where setting_name in ${names}`).split('\n').filter(Boolean).map((x) => x.split('='));
                    const write = (rows) => sql(app, `delete from site_settings where setting_name in ${names}; ${rows.length ? `insert into site_settings (setting_name, locale, setting_value) values ${rows.map(([k, v]) => `(${lit(k)}, '', ${lit(v)})`).join(', ')}` : ''}`);
                    write([['orcidEnabled', '1'], ['orcidApiType', 'publicSandbox'], ['orcidClientId', 'APP-0000000000000000'], ['orcidClientSecret', '00000000-0000-0000-0000-000000000000']]);
                    o.journal = sql(app, `select setting_value from ${app.contextTables.settings} where ${app.contextTables.id} = ${Number(ctx.contextId)} and setting_name = 'orcidEnabled'`).trim() || 'no row';
                    try {
                        await look(o.during);
                    } finally {
                        write(held);
                    }
                    await look(o.after);
                    return o;
                });
            } finally {
                await step('back-to-6', () => set(6, 'site-settings-6'));
                if (min() !== '6') sql(app, 'update site set min_password_length = 6');
                await app.api.setSite({title: ''});
                await step('left', async () => ({min: min(), title: sql(app, "select count(*) from site_settings where setting_name = 'title'").trim(), orcid: sql(app, "select string_agg(setting_name || '=' || coalesce(setting_value, ''), ', ' order by setting_name) from site_settings where setting_name like 'orcid%'").trim()}));
            }
        },
    };
    for (const p of PARTS) {
        part = p;
        try {
            await run[p]();
        } catch (e) {
            await step('PART', async () => ({ERROR: flat(e.stack || e, 900)}));
        }
        for (const b of open.splice(0)) await b.close().catch(() => {});
        taken();
    }
});
