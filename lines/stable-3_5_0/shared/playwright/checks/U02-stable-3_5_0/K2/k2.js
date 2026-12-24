// U02 "Registration & account validation" on stable-3_5_0: claim check K2 (2026-12-24).
// The site-level Register page, email validation, the validation email and the configuration file: spec lines
// 55-70 (site level), 100-109, 207-221, 251-303, 323-329, 333-339, 375-383, register A1-A4, A6, OMP1, OMP2, OPS1,
// open questions td1, td3, td5, td6 of lines/stable-3_5_0/docs/specs/U02-registration-and-account-validation.md.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U02-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=site,refuse,blocks,notify \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U02-stable-3_5_0/K2/k2.js
//   … PART=valid,dead,admin … (the same, shared)
//   … PART=sitecfg … (site-wide settings, changed and put back: `bin/app-lock.sh exclusive <app>`)
//
// PROBE_RUN names the run (s1, then s2); every part seeds its own scratch contexts and throwaway accounts, so
// the parts run alone or together, in any order. No other script or file is read; helpers are in ./lib.js.
//   site     from the site's homepage: the blocks, a consent line in and out of view, roles in two contexts, two
//            interests typed by two visitors, the profile's Roles tab, the manager's "View more details" before
//            and after a Roles "Save", nothing ticked, the page left with something typed
//   refuse   td1: every fault at once on the site-level page and on a context's own; the lines' order; each
//            line's link clicked and entered; one context line for two contexts; the values kept
//   blocks   which contexts are listed and with what: role flags off and on, a second reviewer role, an emptied
//            Privacy Statement, registration closed, a disabled context, one that requires sign-in; the
//            profile's Roles tab beside it; the consent line's "privacy statement" link
//   notify   A3: a site-level registration with the notification box left unticked, and ticked, beside a
//            context-level one with it unticked: the profile's Notifications tab
//   valid    the validation-variant server: waiting page, the Login page's box (td5), the email, the activation
//            pages (td6), a dead link, the button's address again, sign-in; site level the same; A6 with no
//            technical support contact; "Enable User" by a manager and by the site administrator
//   dead     a link expired by time (the pending row's expiry date moved back with sql(), no screen does it), a
//            mail the mail server refuses (the support contact's address is one it will not take as a sender), a
//            reviewer's landing after activation, a context created on Hosted Journals
//   admin    the two templates on the Emails screen, the Administration page, the configuration keys
//   reset    the page after "Forgot your password?" (A2's contrast: a one-message page that carries a title)
//   single   a site with one context (A3's last paragraph, OPS1's last sentence): run it on a freshly reset fleet,
//            before any scratch context exists. Seeds nothing; records `contexts` and drives on only when it is 1
//   notes    no screen: writes this chunk's screen notes (one app is enough)
//   sitecfg  a site Privacy Statement (td1's second half, OMP1's site line), a Site Name in the email
// Nothing is asserted: every screen is recorded with screen(), the facts go to facts-<part>.
const {forEachApp, launch, signIn, signOut, shot, record, loc, note, idle, tag, sql} = require('../../../probe');
const L = require('./lib.js');

const {flat, rel, sleep, W, T} = L;
const PHASES = (process.env.PART || 'site,refuse,blocks,notify,valid,dead,admin').split(',');

forEachApp(async (app) => {
    const w = W[app.name];
    const seededPath = app.contextPath;
    const t = tag('u02v5k2');
    const sfx = t.slice(-6);
    const VO = app.variant('validation');
    const vapp = {...app, baseURL: VO, url: (p) => `${VO}${p}`};
    const u = (p) => app.url(`/index.php/${p}`);
    const facts = {};
    const errors = [];
    const person = (suffix, family) => ({username: `${t}${suffix}`, email: `${t}${suffix}@mail.test`, password: `Pw9${sfx}${suffix}`, given: 'Sweep', family: family || `V${suffix}${sfx}`});
    const ctxA = {path: `${t}a`, name: `K2 A ${sfx}`, manager: `${t}amg`};
    const ctxB = {path: `${t}b`, name: `K2 B ${sfx}`, manager: `${t}bmg`};
    const ctxN = {path: `${t}n`, name: `K2 N ${sfx}`, manager: `${t}nmg`};
    const words = [`glacier${sfx}`, `ethics${sfx}`];
    const typed = `${words[0]}, ${words[1]}`; // as a person types it: a comma and a space
    const q = (query) => {
        try {
            return sql(app, query).split('\n').filter(Boolean);
        } catch (e) {
            return [`error: ${flat(e.message, 200)}`];
        }
    };
    const userRow = (username) => q(`select username, disabled, coalesce(disabled_reason, ''), date_validated is not null as validated, date_last_login is not null as signed_in from users where username = '${username}'`);
    const rolesOf = (username) => q(`select ug.context_id, ugs.setting_value from user_user_groups uug join users u on u.user_id = uug.user_id join user_groups ug on ug.user_group_id = uug.user_group_id left join user_group_settings ugs on ugs.user_group_id = ug.user_group_id and ugs.setting_name = 'name' and ugs.locale = 'en' where u.username = '${username}' order by 1, 2`);
    const stored = () => ({
        entries: q(`select s.controlled_vocab_entry_id, s.setting_value from controlled_vocab_entry_settings s where s.setting_name = 'name' and s.setting_value in (${words.map((x) => `'${x}'`).join(',')}) order by 1`),
        links: q(`select u.username, ui.controlled_vocab_entry_id from user_interests ui join users u on u.user_id = ui.user_id where u.username like '${t}%' order by 1, 2`),
    });

    const step = async (name, fn) => {
        try {
            await fn();
        } catch (error) {
            errors.push({step: name, error: String(error.message || error).split('\n').slice(0, 3).join(' | ')});
            console.error(`[k2] ${app.name} ${name} FAILED: ${String(error.message || error).split('\n')[0]}`);
        }
    };
    const phase = async (name, fn) => {
        if (!PHASES.includes(name)) return;
        const started = Date.now();
        facts[name] = {};
        try {
            await fn(facts[name]);
        } catch (error) {
            errors.push({phase: name, error: String(error.stack || error).split('\n').slice(0, 4).join(' | ')});
            console.error(`[k2] ${app.name} phase ${name} FAILED: ${String(error.message || error).split('\n')[0]}`);
        }
        record(`facts-${name}`, {run: {app: app.name, tag: t, contexts: [ctxA.path, ctxB.path, ctxN.path]}, ...facts[name], errors: errors.slice()});
        console.log(`[k2] ${app.name} phase ${name}: ${Math.round((Date.now() - started) / 1000)} s, ${errors.length} step failures so far`);
    };
    /** A browser of its own for one person; closed whatever happens. */
    const visitor = async (bag, fn) => {
        const b = await launch(bag);
        try {
            return await fn(b.page, b);
        } finally {
            await b.close();
        }
    };

    /** Settings › Journal › Contact as the context's manager: Save as it stands, then with the support contact typed. */
    const setSupport = async (ctx, contact, label) =>
        visitor(app, async (page) => {
            await signIn(page, ctx.manager, {contextPath: ctx.path});
            const {SettingsPages} = require('../../../pages/ContextIdentityPages.js');
            const settings = new SettingsPages(page, ctx.path);
            const form = await settings.openJournalTab('Contact');
            const out = {before: {name: await form.control('contact-supportName-control').inputValue(), email: await form.control('contact-supportEmail-control').inputValue(), principal: await form.control('contact-contactEmail-control').inputValue().catch(() => null)}};
            // "Save" with no support contact typed
            let sent = 0;
            const onReq = (r) => {
                if (r.method() === 'POST' && /\/api\/v1\/contexts\/\d+/.test(r.url())) sent++;
            };
            page.on('request', onReq);
            await form.saveButton.click();
            await sleep(1500);
            await idle(page).catch(() => {});
            page.off('request', onReq);
            const s = await L.snap(page, `valid-${label}-contact-save-empty`);
            out.emptySave = {requests: sent, notices: s.notices, errors: (await form.form.locator('.pkpFieldError, .pkpFormErrors, .pkpFormField__error').allInnerTexts().catch(() => [])).map((x) => flat(x, 200))};
            await form.control('contact-supportName-control').fill(contact.name);
            await form.control('contact-supportEmail-control').fill(contact.email);
            const res = await form.pressSave();
            out.saved = {status: res.status(), shown: await form.savedStatus.waitFor({state: 'visible', timeout: T}).then(() => true, () => false)};
            return out;
        });

    if (PHASES.some((p) => ['site', 'blocks', 'valid', 'notify', 'sitecfg'].includes(p))) {
        for (const c of [ctxA, ctxB, ctxN]) {
            await app.api.createContext({tag: c.path, context: {name: c.name, acronym: 'K2', country: 'CA'}, users: [{username: c.manager, roles: ['manager']}]});
        }
    }

    // ================================================================================================
    // site: the site-level Register page with validation off (Rule 8, scenario 6, OMP2, OPS1)
    // ================================================================================================
    await phase('site', async (f) => {
        const names = [w.seeded, ctxA.name];
        const v1 = person('v1');
        const v2 = person('v2');
        const v3 = person('v3');
        const v4 = person('v4');
        const second = w.reviewer || 'Reader'; // the role ticked under the scratch context
        f.people = {v1: v1.username, v2: v2.username, v3: v3.username, v4: app.name === 'ops' ? v4.username : null, words, typed};
        const since = new Date();
        f.since = since.toISOString();

        /** Tick a role under a context and that context's consent line; what the ticks did. */
        const tickRole = async (page, name, label) => {
            const blk = L.block(page, name);
            const box = L.roleBox(blk, label);
            const out = {block: await blk.count(), box: await box.count()};
            if (!out.box) return out;
            await box.check();
            await sleep(250);
            const consent = blk.locator('.context_privacy input[type="checkbox"]');
            out.consentBoxes = await consent.count();
            if (out.consentBoxes) {
                out.consentShown = await blk.locator('.context_privacy').evaluate((el) => ({cls: el.className, left: Math.round(el.getBoundingClientRect().left)}));
                await consent.check();
            }
            return out;
        };

        // --- the first visitor: the site homepage, "Register", roles in two contexts, two interests
        await visitor(app, async (page) => {
            await step('site.home', async () => {
                await page.goto(u('index'));
                const s = await L.snap(page, 'site-01-home');
                f.home = {url: rel(s.url), title: s.title, header: await L.header(page)};
                await page.locator('#navigationUser').getByRole('link', {name: 'Register', exact: true}).click();
                await page.waitForURL(/user\/register/, {timeout: T});
                const r = await L.snap(page, 'site-02-register');
                await shot(page, 'site-02-register');
                f.register = {url: rel(r.url), title: r.title, h1: flat(await page.locator('h1').first().innerText()), header: await L.header(page), form: await L.formFacts(page, {names})};
                await loc(page, 'site-level Register: the form', page.locator('form#register'));
                await loc(page, 'site-level Register: a context block by its name', L.block(page, w.seeded));
                await loc(page, 'site-level Register: "Reader" under a context', L.roleBox(L.block(page, w.seeded), 'Reader'));
                await loc(page, "site-level Register: a context's consent line", L.block(page, w.seeded).locator('.context_privacy'));
                await loc(page, 'site-level Register: the interests box', page.locator('form#register .reviewer_nocontext_interests input[name="interests"]'));
                await loc(page, "site-level Register: the site's own consent box", page.locator('form#register input[name="privacyConsent[0]"]'));
                await loc(page, 'site-level Register: the notification box', page.locator('form#register input[name="emailConsent"]'));
            });

            // --- a consent line ticked into view and out again (Rule 5, OMP2: both ends)
            await step('site.consentToggle', async () => {
                const blk = L.block(page, w.seeded);
                const line = blk.locator('.context_privacy');
                const read = async () => (await line.count() ? line.evaluate((el) => ({cls: el.className, left: Math.round(el.getBoundingClientRect().left), text: el.innerText.replace(/\s+/g, ' ').trim()})) : null);
                const before = await read();
                await L.roleBox(blk, 'Reader').check();
                await sleep(300);
                const ticked = await read();
                await L.snap(page, 'site-03-reader-ticked');
                await L.roleBox(blk, 'Reader').uncheck();
                await sleep(300);
                const unticked = await read();
                f.consentToggle = {before, ticked, unticked, formAfter: (await L.formFacts(page, {names})).contexts};
            });

            // --- the roles, the consent lines, the interests, "Register" (scenario 6)
            await step('site.v1', async () => {
                f.v1 = {ticks: {seeded: await tickRole(page, w.seeded, 'Reader'), scratch: await tickRole(page, ctxA.name, second)}};
                const box = page.locator('form#register .reviewer_nocontext_interests input[name="interests"]');
                f.v1.interestsBox = {count: await box.count(), visible: await box.first().isVisible().catch(() => false), valueBefore: await box.first().inputValue().catch(() => null)};
                if (app.name !== 'ops' && (await box.count())) {
                    await box.first().click();
                    await box.first().pressSequentially(typed);
                    f.v1.interestsBox.typed = await box.first().inputValue();
                }
                await L.fill(page, v1);
                f.v1.formBefore = await L.formFacts(page, {names});
                await L.snap(page, 'site-04-v1-filled');
                f.v1.press = await L.press(page);
                const s = await L.snap(page, 'site-05-v1-complete');
                await shot(page, 'site-05-v1-complete');
                f.v1.complete = await L.completeFacts(page);
                f.v1.notices = s.notices;
                f.v1.account = {row: userRow(v1.username), roles: rolesOf(v1.username)};
                f.v1.stored = stored();
                await loc(page, 'Registration complete: the links', page.locator('ul.registration_complete_actions a'));
            });

            // --- "Edit My Profile" › Roles
            await step('site.v1.roles', async () => {
                await page.locator('ul.registration_complete_actions').getByRole('link', {name: 'Edit My Profile', exact: true}).click();
                await page.locator('#profileTabs').waitFor({timeout: T});
                f.v1.profileLanded = rel(page.url());
                await L.openRoles(page, app, null);
                await L.snap(page, 'site-06-v1-roles');
                await shot(page, 'site-06-v1-roles');
                f.v1.roles = await L.rolesFacts(page, names);
                await loc(page, 'Profile Roles tab: the interest chips', page.locator('form#rolesForm #interests .tagit-label'));
                await loc(page, 'Profile Roles tab: a ticked role box', page.locator('form#rolesForm input[type="checkbox"]:checked'));
            });

            // --- the completion page once more, "Continue Browsing"
            await step('site.v1.continue', async () => {
                await page.goto(u('index/user/register'));
                await idle(page);
                f.v1.completeAgain = await L.completeFacts(page);
                await page.locator('ul.registration_complete_actions').getByRole('link', {name: 'Continue Browsing', exact: true}).click();
                await page.waitForLoadState('load');
                await idle(page);
                f.v1.continueLanded = {url: rel(page.url()), title: await page.title(), h1: flat(await page.locator('h1').first().innerText({timeout: 3000}).catch(() => null), 120)};
            });
        });

        // --- a second visitor types the same interests (Rule 8); on a preprint server a further one too
        const typists = app.name === 'ops' ? [v2, v4] : [v2];
        for (const who of typists) {
            const key = who === v2 ? 'v2' : 'v4';
            await visitor(app, async (page) => {
                await step(`site.${key}`, async () => {
                    await page.goto(u('index/user/register'));
                    await idle(page);
                    f[key] = {ticks: {reader: await tickRole(page, ctxA.name, 'Reader')}};
                    if (w.reviewer) f[key].ticks.reviewer = await tickRole(page, ctxA.name, w.reviewer);
                    const box = page.locator('form#register .reviewer_nocontext_interests input[name="interests"]');
                    await box.first().click();
                    await box.first().pressSequentially(typed);
                    f[key].typed = await box.first().inputValue();
                    await L.fill(page, who);
                    await L.snap(page, `site-07-${key}-filled`);
                    f[key].press = await L.press(page);
                    const s = await L.snap(page, `site-08-${key}-complete`);
                    f[key].notices = s.notices;
                    f[key].complete = await L.completeFacts(page);
                    f[key].stored = stored();
                    f[key].account = {row: userRow(who.username), roles: rolesOf(who.username)};
                    await L.openRoles(page, app, ctxA.path);
                    await L.snap(page, `site-09-${key}-roles`);
                    f[key].roles = await L.rolesFacts(page, [ctxA.name]);
                });
            });
        }

        // --- the first typist's Roles tab, the manager's "View more details", a Roles "Save", both again
        const first = app.name === 'ops' ? v2 : v1;
        const managerRead = async (label) =>
            visitor(app, async (page) => {
                await signIn(page, ctxA.manager, {contextPath: ctxA.path});
                const r = await L.managerEditRead(page, ctxA.path, first.username, words);
                await L.snap(page, `site-${label}`);
                return r;
            });
        await step('site.managerBefore', async () => {
            f.managerBefore = await managerRead('10-manager-before');
        });
        await visitor(app, async (page) => {
            await step('site.rolesSave', async () => {
                await signIn(page, first.username, {contextPath: ctxA.path, password: first.password});
                await L.openRoles(page, app, ctxA.path);
                f.rolesBeforeSave = await L.rolesFacts(page, [ctxA.name]);
                await L.snap(page, 'site-11-first-roles-before-save');
                const sent = [];
                const onReq = (r) => {
                    if (r.method() === 'POST' && /profile-tab\/save-roles/.test(r.url())) sent.push(r);
                };
                page.on('request', onReq);
                await page.locator('form#rolesForm').getByRole('button', {name: 'Save', exact: true}).click();
                await sleep(1500);
                await idle(page).catch(() => {});
                page.off('request', onReq);
                const posts = [];
                for (const r of sent) {
                    const res = await r.response().catch(() => null);
                    const sentFields = decodeURIComponent((r.postData() || '').replace(/\+/g, ' ')).split('&').filter((x) => /interest|keyword/i.test(x));
                    posts.push({status: res ? res.status() : null, interestFields: sentFields.slice(0, 12)});
                }
                const s = await L.snap(page, 'site-12-first-roles-saved');
                f.rolesSave = {posts, notices: s.notices, stored: stored()};
                await page.reload();
                await L.openRoles(page, app, null);
                f.rolesAfterSave = await L.rolesFacts(page, [ctxA.name]);
                await L.snap(page, 'site-13-first-roles-after-reload');
            });
        });
        await step('site.managerAfter', async () => {
            f.managerAfter = await managerRead('14-manager-after');
        });
        // --- "either of them": the later typist's own Roles "Save"
        const later = app.name === 'ops' ? v4 : v2;
        await step('site.laterSave', async () => {
            const read = async (label) =>
                visitor(app, async (page) => {
                    await signIn(page, ctxA.manager, {contextPath: ctxA.path});
                    const r = await L.managerEditRead(page, ctxA.path, later.username, words);
                    await L.snap(page, `site-${label}`);
                    return r;
                });
            f.later = {managerBefore: await read('14a-later-manager-before')};
            await visitor(app, async (page) => {
                await signIn(page, later.username, {contextPath: ctxA.path, password: later.password});
                await L.openRoles(page, app, ctxA.path);
                await page.locator('form#rolesForm').getByRole('button', {name: 'Save', exact: true}).click();
                await page.locator('.pkpNotification').filter({hasText: 'Your changes have been saved.'}).first().waitFor({timeout: T});
                await page.reload();
                await L.openRoles(page, app, null);
                f.later.chipsAfterReload = (await L.rolesFacts(page, [])).chips;
            });
            f.later.managerAfter = await read('14b-later-manager-after');
        });

        // --- a visitor with nothing ticked (Rule 5, Rule 8, scenario 6)
        await visitor(app, async (page) => {
            const dialogs = [];
            page.on('dialog', (d) => {
                dialogs.push({type: d.type(), message: d.message().slice(0, 200)});
                d.accept().catch(() => {});
            });
            await step('site.v3.leave', async () => {
                // the page left with something typed and nothing sent: what asks on the way out
                await page.goto(u('index/user/register'));
                await idle(page);
                await page.locator('form#register input[name="givenName"]').fill('Left unsaved');
                await page.locator('form#register input[name="email"]').fill(v3.email);
                await page.locator('form#register input[name="email"]').blur();
                await page.locator('form#register a.login, form#register a').filter({hasText: /^\s*Login\s*$/}).first().click();
                await page.waitForLoadState('load');
                await idle(page);
                f.v3leave = {landed: rel(page.url()), h1: flat(await page.locator('h1').first().innerText({timeout: 3000}).catch(() => null), 120), dialogs: dialogs.slice()};
                await L.snap(page, 'site-15-left-for-login');
            });
            await step('site.v3', async () => {
                await page.goto(u('index/user/register'));
                await idle(page);
                await L.fill(page, v3);
                const form = await L.formFacts(page, {names});
                f.v3 = {
                    formBefore: {siteConsent: form.siteConsent, contexts: form.contexts, checkedBoxes: await page.locator('form#register input[type="checkbox"]:checked').count(), emailConsent: (form.controls.find((c) => c.name === 'emailConsent') || {}).checked},
                };
                await L.snap(page, 'site-16-v3-filled');
                f.v3.press = await L.press(page);
                const s = await L.snap(page, 'site-17-v3-complete');
                f.v3.notices = s.notices;
                f.v3.complete = await L.completeFacts(page);
                f.v3.account = {row: userRow(v3.username), roles: rolesOf(v3.username)};
                await L.openRoles(page, app, seededPath);
                await L.snap(page, 'site-18-v3-roles');
                f.v3.roles = await L.rolesFacts(page, names);
            });
            await step('site.v3.rolesLeave', async () => {
                // the Roles tab left with a box ticked and not saved
                const before = dialogs.length;
                const box = page.locator('form#rolesForm input[type="checkbox"]').first();
                await box.check();
                await box.blur();
                await page.locator('#profileTabs').getByRole('tab', {name: 'Identity', exact: true}).click();
                await sleep(1500);
                await idle(page).catch(() => {});
                const s = await L.snap(page, 'site-19-v3-roles-left');
                f.v3.rolesLeft = {dialogs: dialogs.slice(before), notices: s.notices, activeTab: flat(await page.locator('#profileTabs > ul > li.ui-tabs-active').innerText().catch(() => null), 40), rolesAfter: rolesOf(v3.username)};
            });
        });
    });

    // ================================================================================================
    // flags: what decides a context's boxes on the site-level page (Rule 8, Settings)
    // ================================================================================================
    await phase('blocks', async (f) => {
        const {RolesTab} = require('../../../pages/ContextIdentityPages.js');
        const {SettingsPages} = require('../../../pages/ContextIdentityPages.js');
        const {SiteAccessTab} = require('../../../pages/RolesConfigurationPages.js');
        const FLAG = 'Allow user self-registration';
        const reader = await launch(app); // the signed-out visitor
        const mgr = await launch(app); // the scratch context's manager
        const dis = {path: `${t}d`, name: `K2 D ${sfx}`};
        const restr = {path: `${t}r`, name: `K2 R ${sfx}`};
        const names = [ctxB.name, dis.name, restr.name];
        const read = async (label) => {
            await reader.page.goto(u('index/user/register'));
            await idle(reader.page);
            const form = await L.formFacts(reader.page, {names});
            await L.snap(reader.page, `flags-${label}`, {block: form.contexts.named});
            return {block: form.contexts.named.find((b) => b.name === ctxB.name) || null, others: form.contexts.named.filter((b) => b.name !== ctxB.name), missing: form.contexts.missing};
        };
        try {
            await app.api.createContext({tag: dis.path, context: {name: dis.name, acronym: 'K2', country: 'CA', enabled: false}});
            await app.api.createContext({tag: restr.path, context: {name: restr.name, acronym: 'K2', country: 'CA'}, restrictSiteAccess: true});
            await signIn(mgr.page, ctxB.manager, {contextPath: ctxB.path});
            // what the profile's Roles tab lists for a user of another context (A4's last sentences)
            const rolesTab = async (label) =>
                visitor(app, async (page) => {
                    await signIn(page, ctxA.manager, {contextPath: ctxA.path});
                    await L.openRoles(page, app, ctxA.path);
                    await L.snap(page, `flags-${label}-profile-roles`);
                    const r = await L.rolesFacts(page, names);
                    return {named: r.named, titles: await page.locator('form#rolesForm .section > label, form#rolesForm .section > span.label, form#rolesForm legend').allInnerTexts().then((a) => a.map((x) => flat(x)).filter((x) => names.includes(x))), text: await page.locator('form#rolesForm').evaluate((el, ns) => ns.filter((n) => (el.textContent || '').includes(n)), names)};
                });
            const roles = new RolesTab(mgr.page, ctxB.path);
            await step('flags.start', async () => {
                f.start = await read('01-start');
                await roles.goto();
                await roles.openRoleWindow('Reader');
                f.roleWindow = {text: flat(await roles.roleWindow.innerText(), 900), flag: {count: await roles.box(FLAG).count(), checked: await roles.box(FLAG).isChecked().catch(() => null)}};
                await L.snap(mgr.page, 'flags-02-reader-role-window');
                await loc(mgr.page, 'Roles › "Edit": "Allow user self-registration"', roles.box(FLAG));
            });
            await step('flags.readerClosed', async () => {
                await roles.setRoleBox('Reader', FLAG, false);
                f.readerClosed = await read('03-reader-closed');
            });
            if (w.reviewer) {
                await step('flags.reviewerClosed', async () => {
                    await roles.setRoleBox(w.reviewer, FLAG, false);
                    f.reviewerClosed = await read('04-reviewer-closed');
                });
            }
            if (w.second) {
                await step('flags.secondOpen', async () => {
                    await roles.setRoleBox(w.second, FLAG, true);
                    f.secondOpen = await read('05-second-reviewer-open');
                });
            }
            await step('flags.authorClosed', async () => {
                f.rolesTabAuthorOpen = await rolesTab('05a');
                await roles.setRoleBox('Author', FLAG, false);
                if (app.name === 'omp') await roles.setRoleBox('Chapter Author', FLAG, false);
                if (w.second) await roles.setRoleBox(w.second, FLAG, false);
                f.authorClosed = await read('05b-author-closed-too');
                f.rolesTabAuthorClosed = await rolesTab('05c');
                await roles.setRoleBox('Author', FLAG, true);
                if (app.name === 'omp') await roles.setRoleBox('Chapter Author', FLAG, true);
            });
            await step('flags.restored', async () => {
                await roles.setRoleBox('Reader', FLAG, true);
                if (w.reviewer) await roles.setRoleBox(w.reviewer, FLAG, true);
                f.restored = await read('06-restored');
            });
            await step('flags.closedWithStatement', async () => {
                // closed while its Privacy Statement stands: is the consent line there (A4, OMP2)? Then open again.
                const tab = new SiteAccessTab(mgr.page, ctxB.path);
                await tab.goto();
                await tab.radio(w.closeChoice).check();
                await tab.save();
                f.closedWithStatement = await read('06a-closed-with-statement');
                await tab.reload();
                await tab.radio(`Visitors can register a user account with the ${w.noun}.`).check();
                await tab.save();
                f.openedAgain = await read('06b-open-again');
            });
            await step('flags.statementEmptied', async () => {
                const settings = new SettingsPages(mgr.page, ctxB.path);
                const form = await settings.openWebsiteSetupTab('privacy');
                const before = flat(await form.richContent('privacy-privacyStatement-control'), 160);
                await form.typeRich('privacy-privacyStatement-control', '');
                const res = await form.pressSave();
                await form.savedStatus.waitFor({state: 'visible', timeout: T}).catch(() => {});
                f.statementEmptied = {before, saveStatus: res.status(), page: await read('07-statement-emptied')};
                // a role ticked under it: no line comes
                const blk = L.block(reader.page, ctxB.name);
                await L.roleBox(blk, 'Reader').check();
                await sleep(300);
                f.statementEmptied.afterTick = (await L.formFacts(reader.page, {names: [ctxB.name]})).contexts.named[0];
            });
            // the consent line's "privacy statement" link, pressed: a context open to readers, then the one that
            // requires sign-in, on the site-level page and on that context's own
            for (const [key, name, own] of [['open', ctxA.name, null], ['signInRequired', restr.name, null], ['signInRequiredOwnPage', null, restr.path]]) {
                await step(`flags.consentLink.${key}`, async () => {
                    const page = reader.page;
                    await page.goto(u(`${own || 'index'}/user/register`));
                    await idle(page);
                    if (name) {
                        await L.roleBox(L.block(page, name), 'Reader').check();
                        await sleep(300);
                    }
                    const link = name ? L.block(page, name).locator('.context_privacy').getByRole('link') : page.locator('form#register label').filter({has: page.locator('input[name="privacyConsent"]')}).getByRole('link');
                    const out = {text: flat(await link.innerText()), href: rel(await link.getAttribute('href')), target: await link.getAttribute('target')};
                    const popup = page.waitForEvent('popup', {timeout: 8000}).catch(() => null);
                    await link.click();
                    const tab = (await popup) || page;
                    await tab.waitForLoadState('load').catch(() => {});
                    await L.snap(tab, `flags-08a-consent-link-${key}`);
                    out.opened = {newTab: tab !== page, ...(await L.pageFacts(tab))};
                    if (tab !== page) await tab.close();
                    (f.consentLink = f.consentLink || {})[key] = out;
                });
            }
            await step('flags.closed', async () => {
                const tab = new SiteAccessTab(mgr.page, ctxB.path);
                await tab.goto();
                f.accessOptions = flat(await tab.panel.innerText(), 900);
                await L.snap(mgr.page, 'flags-08-site-access-options');
                await tab.radio(w.closeChoice).check();
                const res = await tab.save();
                f.closed = {saveStatus: res.status(), page: await read('09-registration-closed')};
                f.closed.rolesTab = await rolesTab('09a');
                await shot(reader.page, 'flags-09-registration-closed');
            });
        } finally {
            await reader.close();
            await mgr.close();
        }
    });

    // ================================================================================================
    // valid: email validation on the variant server (Rules 11-14, scenario 7, A1, A2, A6)
    // ================================================================================================
    await phase('valid', async (f) => {
        const w1 = person('w1', `W1${sfx}`);
        const w2 = person('w2', `W2${sfx}`);
        const n1 = person('n1', `N1${sfx}`);
        const n2 = person('n2', `N2${sfx}`);
        const n3 = person('n3', `N3${sfx}`);
        const support = {name: `Support ${sfx}`, email: `${t}support@mail.test`};
        const supportN = {name: `Support N ${sfx}`, email: `${t}nsupport@mail.test`};
        const vlog = L.variantLog(app);
        f.people = {w1: w1.username, w2: w2.username, n1: n1.username, n2: n2.username, n3: n3.username};
        f.variant = VO;
        f.config = {variant: L.configKeys(app.validationConfigFile), fleet: L.configKeys(app.configFile), template: L.configKeys(require('path').join(app.root, 'config.TEMPLATE.inc.php'))};
        f.site = {title: q(`select locale, setting_value from site_settings where setting_name = 'title'`), contact: q(`select setting_name, locale, setting_value from site_settings where setting_name in ('contactName', 'contactEmail') order by 1, 2`)};

        await step('valid.support', async () => {
            f.support = await setSupport(ctxA, support, '00');
        });

        const registerUrl = (ctx) => `${VO}/index.php/${ctx}/user/register`;
        /** Register on a context-level page of the variant server; the press's facts. */
        const registerOn = async (page, ctxPath, who) => {
            await page.goto(registerUrl(ctxPath));
            await page.locator('form#register').waitFor({state: 'visible', timeout: T});
            await L.fill(page, who);
            return L.press(page);
        };

        // --- a browser without JavaScript (scenario 7; Fields "Spam check")
        const sinceW1 = new Date();
        await step('valid.noscript', async () => {
            const b = await launch(vapp);
            const ctx = await b.browser.newContext({baseURL: VO, javaScriptEnabled: false, viewport: {width: 1280, height: 900}});
            try {
                const page = await ctx.newPage();
                const res = await page.goto(registerUrl(ctxA.path));
                const form = page.locator('form#register');
                await form.waitFor({state: 'visible', timeout: T});
                await L.fill(page, w1);
                const answer = page.waitForResponse((r) => r.request().method() === 'POST' && /user\/register/.test(r.url()), {timeout: 60_000}).catch(() => null);
                await form.locator('button.submit').click();
                const post = await answer;
                await page.waitForLoadState('load').catch(() => {});
                f.noscript = {
                    opened: res && res.status(),
                    postStatus: post ? post.status() : null,
                    url: rel(page.url()),
                    h1: flat(await page.locator('h1').first().innerText({timeout: 3000}).catch(() => null), 120),
                    errors: await L.errorsOf(page),
                    values: await L.valuesOf(page),
                    widget: await page.locator('altcha-widget').count(),
                    account: userRow(w1.username),
                };
                await L.snap(page, 'valid-01-noscript-refused');
            } finally {
                await ctx.close().catch(() => {});
                await b.close();
            }
        });

        // --- the same visitor with JavaScript on: the waiting page, the same again, sign-in refused
        await visitor(vapp, async (page) => {
            await step('valid.w1.register', async () => {
                await page.goto(registerUrl(ctxA.path));
                await page.locator('form#register').waitFor({state: 'visible', timeout: T});
                f.w1 = {form: {altcha: await page.locator('altcha-widget').count(), widgetText: flat(await page.locator('altcha-widget').first().innerText().catch(() => null), 120)}};
                await L.fill(page, w1);
                f.w1.press = await L.press(page);
                const s = await L.snap(page, 'valid-02-awaiting');
                await shot(page, 'valid-02-awaiting');
                f.w1.awaiting = await L.pageFacts(page);
                f.w1.awaiting.notices = s.notices;
                f.w1.account = {row: userRow(w1.username), roles: rolesOf(w1.username)};
                f.w1.invitation = q(`select i.type, i.status, i.context_id is not null as has_context, round(extract(epoch from (i.expiry_date - i.created_at)) / 86400.0, 3) as days, i.expiry_date > now() as live from invitations i join users u on u.user_id = i.user_id where u.username = '${w1.username}' order by i.invitation_id`);
                await loc(page, 'Registration awaiting verification: the heading', page.locator('h1'));
            });
            await step('valid.w1.loginBox', async () => {
                f.w1.headerAwaiting = await L.header(page);
                await page.locator('#navigationUser').getByRole('link', {name: 'Login', exact: true}).click();
                await page.waitForURL(/\/login/, {timeout: T});
                await L.snap(page, 'valid-02a-login-after-awaiting');
                f.w1.loginBoxAfterAwaiting = {url: rel(page.url()), box: await L.loginBox(page), header: await L.header(page)};
            });
            await step('valid.w1.again', async () => {
                f.w1.again = await registerOn(page, ctxA.path, w1);
                f.w1.againValues = await L.valuesOf(page);
                await L.snap(page, 'valid-03-same-again');
            });
            await step('valid.w1.loginBefore', async () => {
                f.w1.loginBefore = await L.loginTry(page, VO, ctxA.path, w1);
                await L.snap(page, 'valid-04-login-before-activating');
            });
        });
        await step('valid.w1.mail', async () => {
            f.w1.mail = await L.validationMail(app, w1.email, sinceW1, VO);
        });

        // --- the emailed link, an altered key, "Activate Account", Back, the button's address, sign-in
        await visitor(vapp, async (page, b) => {
            const link = f.w1 && f.w1.mail && f.w1.mail.link;
            if (!link) {
                errors.push({step: 'valid.w1.activate', error: 'no activation link in the email'});
                return;
            }
            let activateAddress = null;
            await step('valid.w1.link', async () => {
                const res = await page.goto(link);
                const s = await L.snap(page, 'valid-05-activation-page');
                await shot(page, 'valid-05-activation-page');
                f.w1.activation = await L.pageFacts(page, res);
                f.w1.activation.notices = s.notices;
                const btn = page.getByRole('link', {name: 'Activate Account', exact: true});
                f.w1.activation.control = await btn.evaluateAll((els) => els.map((e) => ({tag: e.tagName.toLowerCase(), cls: e.className, href: e.getAttribute('href'), inForm: !!e.closest('form')})));
                activateAddress = f.w1.activation.control[0] ? new URL(f.w1.activation.control[0].href, page.url()).toString() : null;
                await loc(page, 'Activation page: "Activate Account"', btn);
            });
            await step('valid.w1.altered', async () => {
                const other = await b.context.newPage();
                try {
                    const last = link.slice(-1);
                    const altered = link.slice(0, -1) + (last === 'a' ? 'b' : 'a');
                    const res = await other.goto(altered);
                    await L.snap(other, 'valid-06-altered-key');
                    await shot(other, 'valid-06-altered-key');
                    f.w1.altered = await L.pageFacts(other, res);
                } finally {
                    await other.close();
                }
            });
            await step('valid.w1.activate', async () => {
                const answer = page.waitForResponse((r) => /user\/activateUser/.test(r.url()), {timeout: T}).catch(() => null);
                await page.getByRole('link', {name: 'Activate Account', exact: true}).click();
                const res = await answer;
                const s = await L.snap(page, 'valid-07-activated');
                await shot(page, 'valid-07-activated');
                f.w1.activated = await L.pageFacts(page, res);
                f.w1.activated.notices = s.notices;
                f.w1.activated.account = userRow(w1.username);
                f.w1.activated.invitation = q(`select i.status from invitations i join users u on u.user_id = i.user_id where u.username = '${w1.username}' order by i.invitation_id`);
            });
            await step('valid.w1.loginFromThanks', async () => {
                const other = await b.context.newPage();
                await other.goto(`${VO}/index.php/${ctxA.path}/login`);
                await idle(other).catch(() => {});
                f.w1.loginBoxAfterActivating = {box: await L.loginBox(other), header: await L.header(other)};
                await other.close();
            });
            await step('valid.w1.back', async () => {
                const res = await page.goBack();
                const s = await L.snap(page, 'valid-08-back-button');
                await shot(page, 'valid-08-back-button');
                f.w1.back = await L.pageFacts(page, res);
                f.w1.back.notices = s.notices;
                await loc(page, 'Invitation Unavailable: the landing', page.locator('.page_invitation_unavailable'));
                // the landing's two buttons, pressed in turn
                f.w1.unavailableButtons = {};
                for (const name of ['Login', 'Register']) {
                    const control = page.locator('.page_invitation_unavailable').getByRole('link', {name, exact: true}).or(page.locator('.page_invitation_unavailable').getByRole('button', {name, exact: true}));
                    if (!(await control.count())) {
                        f.w1.unavailableButtons[name] = {present: false};
                        continue;
                    }
                    await control.first().click();
                    await page.waitForLoadState('load');
                    await idle(page).catch(() => {});
                    f.w1.unavailableButtons[name] = {present: true, landed: rel(page.url()), h1: flat(await page.locator('h1').first().innerText({timeout: 3000}).catch(() => null), 120)};
                    await page.goto(link);
                    await idle(page).catch(() => {});
                }
            });
            await step('valid.w1.activateAgain', async () => {
                const res = await page.goto(activateAddress);
                const s = await L.snap(page, 'valid-09-button-address-again');
                f.w1.activateAgain = await L.pageFacts(page, res);
                f.w1.activateAgain.notices = s.notices;
                f.w1.activateAgain.address = rel(activateAddress).replace(/invitationKey=[^&]+/, 'invitationKey=…');
            });
            await step('valid.w1.loginAfter', async () => {
                f.w1.loginAfter = await L.loginTry(page, VO, ctxA.path, w1);
                await L.snap(page, 'valid-10-signed-in');
                f.w1.accountAfterLogin = userRow(w1.username);
            });
            await step('valid.w1.buttonSignedIn', async () => {
                const res = await page.goto(activateAddress);
                await L.snap(page, 'valid-10a-button-address-signed-in');
                const p = await L.pageFacts(page, res);
                f.w1.buttonAddressSignedIn = {url: p.url, title: p.title, h1: p.h1, header: p.header, text: flat(p.text, 200)};
            });
            await step('valid.w1.linkAgain', async () => {
                const res = await page.goto(link);
                await L.snap(page, 'valid-11-link-once-more');
                f.w1.linkAgain = await L.pageFacts(page, res);
                f.w1.mailCountAtEnd = await app.mail.count({to: w1.email, since: sinceW1});
            });
        });

        // --- the second visitor on the site-level page of the variant server
        const sinceW2 = new Date();
        await visitor(vapp, async (page) => {
            await step('valid.w2.register', async () => {
                await page.goto(`${VO}/index.php/index/user/register`);
                await page.locator('form#register').waitFor({state: 'visible', timeout: T});
                const blk = L.block(page, w.seeded);
                await L.roleBox(blk, 'Reader').check();
                await sleep(250);
                await blk.locator('.context_privacy input[type="checkbox"]').check();
                await L.fill(page, w2);
                await L.snap(page, 'valid-12-site-filled');
                f.w2 = {press: await L.press(page)};
                const s = await L.snap(page, 'valid-13-site-awaiting');
                f.w2.awaiting = await L.pageFacts(page);
                f.w2.awaiting.notices = s.notices;
                f.w2.account = {row: userRow(w2.username), roles: rolesOf(w2.username)};
                f.w2.mail = await L.validationMail(app, w2.email, sinceW2, VO);
            });
            await step('valid.w2.loginBox', async () => {
                f.w2.headerAwaiting = await L.header(page);
                await page.locator('#navigationUser').getByRole('link', {name: 'Login', exact: true}).click();
                await page.waitForURL(/\/login/, {timeout: T});
                await L.snap(page, 'valid-13a-site-login-after-awaiting');
                f.w2.loginBoxAfterAwaiting = {url: rel(page.url()), box: await L.loginBox(page), header: await L.header(page)};
                f.w2.loginBefore = await L.loginTry(page, VO, 'index', w2);
                await L.snap(page, 'valid-13b-site-login-refused');
            });
            await step('valid.w2.activate', async () => {
                const res = await page.goto(f.w2.mail.link);
                await L.snap(page, 'valid-14-site-activation-page');
                f.w2.activation = await L.pageFacts(page, res);
                await page.getByRole('link', {name: 'Activate Account', exact: true}).click();
                await L.snap(page, 'valid-15-site-activated');
                f.w2.activated = await L.pageFacts(page);
                // the same browser, straight after "Activate Account": the header's "Login" and its box
                await page.locator('#navigationUser').getByRole('link', {name: 'Login', exact: true}).click();
                await page.waitForURL(/\/login/, {timeout: T});
                await idle(page).catch(() => {});
                f.w2.loginBoxAfterActivating = {url: rel(page.url()), box: await L.loginBox(page), header: await L.header(page)};
            });
        });
        await visitor(vapp, async (page) => {
            await step('valid.control.loginBox', async () => {
                await page.goto(`${VO}/index.php/${ctxA.path}/login`);
                await idle(page).catch(() => {});
                f.freshBrowserLoginBox = await L.loginBox(page);
            });
            await step('valid.w2.login', async () => {
                f.w2.login = await L.loginTry(page, VO, 'index', w2);
                await L.snap(page, 'valid-16-site-signed-in');
                f.w2.landing = await L.pageFacts(page);
            });
        });

        // --- a context with no technical support contact (A6)
        const sinceN = new Date();
        await visitor(vapp, async (page) => {
            for (const [key, who] of [['n1', n1], ['n2', n2]]) {
                await step(`valid.${key}.register`, async () => {
                    const from = vlog.mark();
                    const press = await registerOn(page, ctxN.path, who);
                    const s = await L.snap(page, `valid-17-${key}-no-support-contact`);
                    if (key === 'n1') await shot(page, 'valid-17-n1-no-support-contact');
                    f[key] = {press, page: await L.pageFacts(page), notices: s.notices, log: vlog.since(from).slice(0, 6), account: {row: userRow(who.username), roles: rolesOf(who.username)}};
                });
            }
            await step('valid.n1.again', async () => {
                f.n1.again = await registerOn(page, ctxN.path, n1);
                await L.snap(page, 'valid-18-n1-same-again');
            });
        });
        await visitor(vapp, async (page) => {
            await step('valid.n1.loginRefused', async () => {
                f.n1.loginRefused = await L.loginTry(page, VO, ctxN.path, n1);
                await L.snap(page, 'valid-19-n1-login-refused');
            });
        });
        await step('valid.n.support', async () => {
            f.supportN = await setSupport(ctxN, supportN, '20');
        });
        await visitor(vapp, async (page) => {
            await step('valid.n3.register', async () => {
                const since = new Date();
                f.n3 = {press: await registerOn(page, ctxN.path, n3)};
                await L.snap(page, 'valid-21-n3-awaiting');
                f.n3.mail = await L.validationMail(app, n3.email, since, VO);
                // the control has arrived: the two stranded addresses, read after it
                f.n1.mailCount = await app.mail.count({to: n1.email, since: sinceN});
                f.n2.mailCount = await app.mail.count({to: n2.email, since: sinceN});
            });
        });
        await visitor(vapp, async (page) => {
            await step('valid.n1.loginStillRefused', async () => {
                f.n1.loginStillRefused = await L.loginTry(page, VO, ctxN.path, n1);
            });
        });
        // "Enable User": the context's manager for one account, the site administrator for the other
        for (const [key, who, actor] of [['n1', n1, ctxN.manager], ['n2', n2, 'admin']]) {
            await visitor(app, async (page) => {
                await step(`valid.${key}.enable`, async () => {
                    await signIn(page, actor, actor === 'admin' ? {} : {contextPath: ctxN.path});
                    f[key].enable = {by: actor, ...(await L.enableUser(page, ctxN.path, {search: who.username, email: who.email, fullName: `${who.given} ${who.family}`}, async () => {
                        await L.snap(page, `valid-22-${key}-enable-window`);
                    }))};
                    await L.snap(page, `valid-23-${key}-enabled`);
                    f[key].enable.account = userRow(who.username);
                });
            });
            await visitor(vapp, async (page) => {
                await step(`valid.${key}.loginEnabled`, async () => {
                    f[key].loginEnabled = await L.loginTry(page, VO, ctxN.path, who);
                    await L.snap(page, `valid-24-${key}-signed-in`);
                });
            });
        }

        // --- no mail to the accounts registered with validation off (Side effects), read after the mails above
        if (facts.site && facts.site.people) {
            await step('valid.noWelcomeMail', async () => {
                const p = facts.site.people;
                const since = facts.site.since;
                facts.site.mail = {};
                for (const name of [p.v1, p.v2, p.v3, p.v4].filter(Boolean)) {
                    facts.site.mail[name] = await app.mail.count({to: `${name}@mail.test`, since});
                }
                facts.site.mail.control = f.n3 && f.n3.mail ? {to: n3.email, found: f.n3.mail.found} : null;
                record('facts-site', {mail: facts.site.mail}, {merge: true});
            });
        }
    });

    // ================================================================================================
    // refuse: every fault at once (td1), at the site level and on a context's own page
    // ================================================================================================
    await phase('refuse', async (f) => {
        // contexts of its own: the blocks part closes registration on ctxB
        const ctxA = {path: `${t}j`, name: `K2 J ${sfx}`};
        const ctxB = {path: `${t}k`, name: `K2 K ${sfx}`};
        for (const c of [ctxA, ctxB]) await app.api.createContext({tag: c.path, context: {name: c.name, acronym: 'K2', country: 'CA'}});
        const fresh = person('q');
        const bad = {...fresh, username: 'reader.rosa', email: 'reader.rosa@mail.test', password: 'abc'};
        const pwd = async (page, a, b) => {
            await page.locator('form#register input[name="password"]').fill(a);
            await page.locator('form#register input[name="password2"]').fill(b);
        };
        /** Press, then the list, where the page sits, every line followed, the values kept. */
        const drive = async (page, name) => {
            const press = await L.press(page);
            const at = await L.where(page);
            await L.snap(page, `refuse-${name}`);
            await shot(page, `refuse-${name}`, {viewport: true});
            const values = await L.valuesOf(page);
            return {press, at, values, follow: await L.followAll(page)};
        };
        const open = async (page, ctxPath) => {
            await page.goto(u(`${ctxPath}/user/register`));
            await idle(page);
        };
        await visitor(app, async (page) => {
            await step('refuse.site.all', async () => {
                await open(page, 'index');
                for (const c of [ctxA, ctxB]) await L.roleBox(L.block(page, c.name), 'Reader').check();
                await L.fill(page, bad);
                await page.locator('form#register input[name="interests"]').fill('kept words');
                await page.locator('form#register input[name="emailConsent"]').check();
                f.siteAll = await drive(page, '01-site-all');
                const form = await L.formFacts(page, {names: [ctxA.name, ctxB.name]});
                f.siteAll.blocksAfter = form.contexts.named.map((b) => ({name: b.name, roles: b.roles, privacy: b.privacy && {onScreen: b.privacy.onScreen, checked: b.privacy.checked}}));
            });
            await step('refuse.site.oneTicked', async () => {
                // the first context's line ticked, the second's left: one line again, for the other box
                await L.block(page, ctxA.name).locator('.context_privacy input').check();
                await pwd(page, `${fresh.password}x`, `${fresh.password}y`);
                f.siteOneTicked = await drive(page, '02-site-second-line-and-mismatch');
            });
            await step('refuse.site.format', async () => {
                await L.block(page, ctxB.name).locator('.context_privacy input').check();
                await page.locator('form#register input[name="username"]').fill('Not_Allowed.Name');
                await page.locator('form#register input[name="email"]').fill('two..dots@mail.test');
                await pwd(page, fresh.password, fresh.password);
                f.siteFormat = await drive(page, '03-site-formats');
            });
            await step('refuse.site.good', async () => {
                await page.locator('form#register input[name="username"]').fill(fresh.username);
                await page.locator('form#register input[name="email"]').fill(fresh.email);
                await pwd(page, fresh.password, fresh.password);
                f.siteGood = await L.press(page);
                await L.snap(page, 'refuse-04-site-corrected');
                f.siteGoodRoles = rolesOf(fresh.username);
            });
        });
        await visitor(app, async (page) => {
            await step('refuse.context.all', async () => {
                await open(page, ctxA.path);
                await L.fill(page, bad, {consent: false});
                f.contextAll = await drive(page, '05-context-all');
            });
        });
    });

    // ================================================================================================
    // notify: the notification box at the site level and on a context's own page (A3)
    // ================================================================================================
    await phase('notify', async (f) => {
        for (const [key, where, tick] of [['siteUnticked', 'index', false], ['siteTicked', 'index', true], ['contextUnticked', ctxA.path, false], ['contextTicked', ctxA.path, true]]) {
            await visitor(app, async (page) => {
                await step(`notify.${key}`, async () => {
                    const who = person(`m${['siteUnticked', 'siteTicked', 'contextUnticked', 'contextTicked'].indexOf(key)}`);
                    await page.goto(u(`${where}/user/register`));
                    await idle(page);
                    const box = page.locator('form#register input[name="emailConsent"]');
                    const onLoad = await box.isChecked();
                    if (where === 'index') {
                        const blk = L.block(page, ctxA.name);
                        await L.roleBox(blk, 'Reader').check();
                        await sleep(250);
                        await blk.locator('.context_privacy input').check();
                    }
                    await L.fill(page, who);
                    await box.setChecked(tick);
                    const label = flat(await page.locator('form#register label').filter({has: page.locator('input[name="emailConsent"]')}).innerText({timeout: 5000}).catch(() => null));
                    const press = await L.press(page);
                    await L.profileTab(page, app, ctxA.path, 'Notifications', 'form#notificationSettingsForm');
                    await L.snap(page, `notify-${key}`);
                    f[key] = {label, onLoad, press, notifications: await L.notificationFacts(page)};
                });
            });
        }
    });

    // ================================================================================================
    // dead: an expired link, a mail the server refuses, a reviewer's landing, a context made on Hosted Journals
    // ================================================================================================
    await phase('dead', async (f) => {
        const vlog = L.variantLog(app);
        const ctxD = {path: `${t}e`, name: `K2 E ${sfx}`, manager: `${t}emg`};
        const ctxM = {path: `${t}m`, name: `K2 M ${sfx}`, manager: `${t}mmg`};
        await app.api.createContext({tag: ctxD.path, context: {name: ctxD.name, acronym: 'K2', country: 'CA'}, supportName: 'Support E', supportEmail: `${t}esup@mail.test`, users: [{username: ctxD.manager, roles: ['manager']}]});
        await app.api.createContext({tag: ctxM.path, context: {name: ctxM.name, acronym: 'K2', country: 'CA'}, users: [{username: ctxM.manager, roles: ['manager']}]});
        const register = async (page, ctxPath, who, before = async () => {}) => {
            await page.goto(`${VO}/index.php/${ctxPath}/user/register`);
            await page.locator('form#register').waitFor({state: 'visible', timeout: T});
            await L.fill(page, who);
            await before();
            return L.press(page);
        };
        const d1 = person('d1', `D1${sfx}`);
        await visitor(vapp, async (page) => {
            await step('dead.expired', async () => {
                const since = new Date();
                f.expired = {press: await register(page, ctxD.path, d1), mail: await L.validationMail(app, d1.email, since, VO)};
                f.expired.days = q(`select round(extract(epoch from (i.expiry_date - i.created_at)) / 86400.0, 3) from invitations i join users u on u.user_id = i.user_id where u.username = '${d1.username}'`);
                q(`update invitations set expiry_date = now() - interval '1 hour' where user_id = (select user_id from users where username = '${d1.username}')`);
                const res = await page.goto(f.expired.mail.link);
                const s = await L.snap(page, 'dead-01-expired-link');
                await shot(page, 'dead-01-expired-link');
                f.expired.page = {...(await L.pageFacts(page, res)), notices: s.notices};
                f.expired.main = flat(s.text.main, 500);
                for (const name of ['Login', 'Register']) {
                    await page.goto(f.expired.mail.link);
                    await idle(page).catch(() => {});
                    const control = page.locator('.page_invitation_unavailable').getByRole('link', {name, exact: true});
                    f.expired[`press${name}`] = {count: await control.count()};
                    if (await control.count()) {
                        await control.click();
                        await page.waitForLoadState('load');
                        await idle(page).catch(() => {});
                        f.expired[`press${name}`].landed = rel(page.url());
                    }
                }
                f.expired.again = await register(page, ctxD.path, d1);
                f.expired.login = await L.loginTry(page, VO, ctxD.path, d1);
                await L.snap(page, 'dead-02-expired-sign-in');
                f.expired.account = userRow(d1.username);
            });
        });
        // --- the mail server refuses the message: the support contact's address is one it takes from nobody
        const m1 = person('mx1', `Mx1${sfx}`);
        await step('dead.refusedSupport', async () => {
            f.refused = {support: await setSupport(ctxM, {name: 'Support M', email: '"a>b"@mail.test'}, 'dead')};
        });
        await visitor(vapp, async (page) => {
            await step('dead.refused', async () => {
                const since = new Date();
                const from = vlog.mark();
                f.refused.press = await register(page, ctxM.path, m1);
                const s = await L.snap(page, 'dead-03-mail-refused');
                await shot(page, 'dead-03-mail-refused');
                f.refused.page = {...(await L.pageFacts(page)), notices: s.notices};
                f.refused.log = vlog.since(from).slice(0, 8);
                f.refused.account = {row: userRow(m1.username), roles: rolesOf(m1.username)};
                await sleep(5000);
                f.refused.mailCount = await app.mail.count({to: m1.email, since});
                f.refused.again = await register(page, ctxM.path, m1);
                f.refused.login = await L.loginTry(page, VO, ctxM.path, m1);
                await L.snap(page, 'dead-04-mail-refused-sign-in');
            });
        });
        await visitor(app, async (page) => {
            await step('dead.refused.enable', async () => {
                await signIn(page, ctxM.manager, {contextPath: ctxM.path});
                f.refused.enable = await L.enableUser(page, ctxM.path, {search: m1.username, email: m1.email, fullName: `${m1.given} ${m1.family}`});
            });
        });
        await visitor(vapp, async (page) => {
            await step('dead.refused.loginEnabled', async () => {
                f.refused.loginEnabled = await L.loginTry(page, VO, ctxM.path, m1);
                const s = await L.snap(page, 'dead-05-mail-refused-enabled');
                f.refused.loginEnabled.notices = s.notices;
            });
        });
        // --- who lands where after activating: a Reviewer on the context's Login page, on the site's
        if (w.reviewer) {
            const r1 = person('r1', `R1${sfx}`);
            await visitor(vapp, async (page) => {
                await step('dead.reviewer', async () => {
                    const since = new Date();
                    f.reviewer = {press: await register(page, ctxD.path, r1, async () => page.locator('form#register #reviewerOptinGroup input[type="checkbox"], form#register input[name^="reviewerGroup"]').first().check()), mail: await L.validationMail(app, r1.email, since, VO)};
                    f.reviewer.roles = rolesOf(r1.username);
                    await page.goto(f.reviewer.mail.link);
                    await page.getByRole('link', {name: 'Activate Account', exact: true}).click();
                    await idle(page).catch(() => {});
                    f.reviewer.login = await L.loginTry(page, VO, ctxD.path, r1);
                    await L.snap(page, 'dead-06-reviewer-signed-in');
                });
            });
            await visitor(vapp, async (page) => {
                await step('dead.reviewer.site', async () => {
                    f.reviewer.siteLogin = await L.loginTry(page, VO, 'index', r1);
                });
            });
        }
        // --- a context created under Administration › Hosted Journals: its Contact settings, a registration there
        const ctxH = {path: `${t}h`, name: `K2 H ${sfx}`};
        const h1 = person('h1', `H1${sfx}`);
        await visitor(app, async (page) => {
            await step('dead.hosted', async () => {
                await signIn(page, 'admin');
                await page.goto(u('index/en/admin/contexts'));
                await idle(page);
                await page.locator('#contextGridContainer a[id*="createContext"]').click();
                const box = (id) => page.locator(`[id="context-${id}"]`);
                await box('name-control-en').waitFor({state: 'visible', timeout: T});
                await box('name-control-en').fill(ctxH.name);
                await box('acronym-control-en').fill('K2');
                if (await box('contactName-control').count()) {
                    await box('contactName-control').fill('Principal H');
                    await box('contactEmail-control').fill(`${t}hpc@mail.test`);
                }
                await box('urlPath-control').fill(ctxH.path);
                if (await box('country-control').count()) await box('country-control').selectOption('CA');
                await page.locator('input[name="supportedLocales"][value="en"]').check();
                await page.locator('input[name="primaryLocale"][value="en"]').check();
                await page.locator('input[name="enabled"]').check();
                await L.snap(page, 'dead-07-create-context');
                const answer = page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/contexts(\?|$)/.test(r.url()), {timeout: T});
                await page.getByRole('dialog').getByRole('button', {name: 'Save', exact: true}).click();
                const made = await answer;
                f.hosted = {create: made.status(), refusal: made.ok() ? null : flat(await made.text(), 400)};
                await sleep(2500);
                await idle(page).catch(() => {});
                f.hosted.landed = rel(page.url());
                const {SettingsPages} = require('../../../pages/ContextIdentityPages.js');
                const form = await new SettingsPages(page, ctxH.path).openJournalTab('Contact');
                f.hosted.contact = {};
                for (const id of ['contactName', 'contactEmail', 'supportName', 'supportEmail']) f.hosted.contact[id] = await form.control(`contact-${id}-control`).inputValue();
                await L.snap(page, 'dead-08-created-context-contact');
            });
        });
        await visitor(vapp, async (page) => {
            await step('dead.hosted.register', async () => {
                const from = vlog.mark();
                f.hosted.press = await register(page, ctxH.path, h1);
                await L.snap(page, 'dead-09-created-context-register');
                f.hosted.page = await L.pageFacts(page);
                f.hosted.log = vlog.since(from).slice(0, 6);
                f.hosted.account = userRow(h1.username);
            });
        });
    });

    // ================================================================================================
    // admin: the Emails screen's two templates, the Administration page, the configuration keys
    // ================================================================================================
    await phase('admin', async (f) => {
        const ctx = {path: `${t}t`, name: `K2 T ${sfx}`, manager: `${t}tmg`};
        await app.api.createContext({tag: ctx.path, context: {name: ctx.name, acronym: 'K2', country: 'CA'}, users: [{username: ctx.manager, roles: ['manager']}]});
        // --- the two validation email templates on the Emails screen
        await visitor(app, async (page) => {
            await step('admin.emails', async () => {
                const {ManageEmailsPage} = require('../../../pages/EmailsPages.js');
                await signIn(page, ctx.manager, {contextPath: ctx.path});
                const emails = new ManageEmailsPage(page, ctx.path);
                await emails.goto();
                await emails.search('Validate');
                await sleep(1200);
                await idle(page).catch(() => {});
                const s = await L.snap(page, 'admin-01-emails-validate');
                f.emails = {url: rel(page.url()), rows: await emails.rowNames(), items: (await emails.rows().allInnerTexts()).map((x) => flat(x, 260)), notices: s.notices};
            });
        });

        await visitor(app, async (page) => {
            await step('admin.emails.edit', async () => {
                const {ManageEmailsPage} = require('../../../pages/EmailsPages.js');
                await signIn(page, ctx.manager, {contextPath: ctx.path});
                const emails = new ManageEmailsPage(page, ctx.path);
                await emails.goto();
                await emails.search('Validate');
                await sleep(1200);
                f.emailWindows = {};
                for (const name of await emails.rowNames()) {
                    await emails.editButton(name).click();
                    await page.getByRole('dialog').first().waitFor({state: 'visible', timeout: T});
                    await sleep(800);
                    const s = await L.snap(page, `admin-02-${name.replace(/\W+/g, '-').slice(0, 40)}`);
                    f.emailWindows[name] = flat(s.text.dialog, 500);
                    await page.getByRole('dialog').first().getByRole('button', {name: 'Close', exact: true}).first().click();
                    await sleep(800);
                }
            });
        });
        await visitor(app, async (page) => {
            await step('admin.page', async () => {
                await signIn(page, 'admin');
                await page.goto(u('index/en/admin'));
                const s = await L.snap(page, 'admin-03-administration');
                f.administration = {links: await page.locator('main a').evaluateAll((as) => as.map((a) => (a.innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean)), mentionsValidation: /valid|unvalidated|scheduled/i.test(s.text.main || '') ? flat(s.text.main, 1500) : false};
                await page.goto(u('index/en/admin/systemInfo'));
                await L.snap(page, 'admin-04-system-info');
                const text = await page.locator('main').innerText();
                f.systemInfo = Object.fromEntries(['require_validation', 'validation_timeout', 'user_validation_period', 'expiration_days', 'sitewide_privacy_statement'].map((k) => [k, flat((text.match(new RegExp(`${k}[^\\n]*(\\n[^\\n]*)?`)) || [])[0] || null, 80)]));
            });
        });
        f.config = {variant: L.configKeys(app.validationConfigFile), fleet: L.configKeys(app.configFile), template: L.configKeys(require('path').join(app.root, 'config.TEMPLATE.inc.php'))};
    });

    // ================================================================================================
    // single: a site with one context: where the site's home page and its "Register" lead
    // ================================================================================================
    await phase('single', async (f) => {
        f.contexts = q(`select path from ${{ojs: 'journals', omp: 'presses', ops: 'servers'}[app.name]}`);
        if (f.contexts.length !== 1) return;
        const registerLinks = (page) => page.locator('a[href*="user/register"]').evaluateAll((as) => as.map((a) => ({text: a.textContent.replace(/\s+/g, ' ').trim(), href: a.href, inHeader: !!a.closest('header')})));
        const look = async (page, name, res) => {
            const s = await L.snap(page, `single-${name}`);
            void s;
            const p = await L.pageFacts(page, res);
            return {status: res ? res.status() : null, url: rel(page.url()), title: p.title, h1: p.h1, header: p.header, registerLinks: await registerLinks(page)};
        };
        await visitor(app, async (page) => {
            for (const [key, address] of [['homeRoot', ''], ['homeIndex', 'index.php/index'], ['homeIndexIndex', 'index.php/index/index']]) {
                await step(`single.${key}`, async () => {
                    const res = await page.goto(app.url(`/${address}`));
                    await idle(page).catch(() => {});
                    f[key] = {address: `/${address}`, ...(await look(page, key, res))};
                });
            }
            await step('single.headerRegister', async () => {
                await page.goto(app.url('/'));
                await idle(page).catch(() => {});
                await page.locator('#navigationUser').getByRole('link', {name: 'Register', exact: true}).click();
                await page.locator('form#register').waitFor({state: 'visible', timeout: T});
                f.headerRegister = {...(await look(page, 'header-register', null)), blocks: await page.locator('form#register li.context').count(), siteInterests: await page.locator('.reviewer_nocontext_interests').count()};
            });
            await step('single.headerLogin', async () => {
                await page.goto(app.url('/'));
                await idle(page).catch(() => {});
                await page.locator('#navigationUser').getByRole('link', {name: 'Login', exact: true}).click();
                await page.locator('form#login').waitFor({state: 'visible', timeout: T});
                f.headerLogin = await look(page, 'header-login', null);
            });
            // every link of the journal's home page that leads into the site level (index/…)
            await step('single.siteLinks', async () => {
                await page.goto(app.url('/'));
                await idle(page).catch(() => {});
                f.siteLinks = await page.locator('a[href*="/index.php/index"]').evaluateAll((as) => as.map((a) => ({text: a.textContent.trim(), href: a.href})));
            });
            // the site-wide page, its address typed
            await step('single.typed', async () => {
                const res = await page.goto(u('index/user/register'));
                await idle(page).catch(() => {});
                f.typed = {...(await look(page, 'site-register-typed', res)), blocks: await page.locator('form#register li.context').count(), siteInterests: flat(await page.locator('.reviewer_nocontext_interests').innerText({timeout: 5000}).catch(() => null), 200)};
            });
        });
    });

    if (PHASES.includes('notes')) {
        for (const n of [
            'Site-level Register (`index/user/register`): a context is `form#register li.context` filtered by `.name`; its role boxes are `getByRole(checkbox, {name: "Reader", exact: true})` inside it, its consent line `.context_privacy input`. The list holds every enabled context of the fleet, so scope every read to the block by name.',
            'Site-level Register: "Request the following roles." is a legend clipped to one pixel; innerText prints it, a person does not see it. The consent line on OJS and OPS is parked at left -9759 px until a role is ticked: read its box, `toBeVisible()` passes on it either way.',
            'Site-level Register left with something typed: no leave dialog. The profile\'s Roles tab left with an unsaved tick asks "The data on this form has changed. Do you wish to continue without saving?" (confirm).',
            'Register on the validation variant: the ALTCHA widget solves itself; wait for it before pressing "Register" (lib.js `press`), or the answer is the validation-check refusal.',
            'Settings › Journal › Contact: "Save" with an empty support contact sends no request and shows "This field is required." twice; a context made by the test API or on Hosted Journals has no support contact, so on the variant server it answers "Register" with a 500 and an empty page until one is saved.',
            'Validation variant, a mail the mail server refuses: save `"a>b"@mail.test` as the support contact\'s email; the form takes it, Mailpit answers 501, and the app sees a TransportException. No server or chaos switch is needed.',
            'Create journal on Hosted Journals: "Country" carries no required mark, yet Save without it answered 400 in this drive; select one (`#context-country-control`).',
            'The emailed activation link: open it with `page.goto` on the variant\'s own origin (the mail carries it); "Activate Account" is a link styled as a button, not a button. The page after "Activate Account" has an empty `h1`, so wait on its text.',
            'Site Settings › Information › Privacy Statement is a TinyMCE box (`siteInfo-privacyStatement-control-en`): lib.js `setSiteStatement` types, saves and reads the row back; run it under the exclusive lock and empty it again.',
        ]) note(n);
    }

    // ================================================================================================
    // reset: the one-message page A2 compares the activation pages with
    // ================================================================================================
    await phase('reset', async (f) => {
        const ctx = {path: `${t}z`, name: `K2 Z ${sfx}`, manager: `${t}zmg`};
        await app.api.createContext({tag: ctx.path, context: {name: ctx.name, acronym: 'K2', country: 'CA'}, users: [{username: ctx.manager, roles: ['manager']}]});
        await visitor(app, async (page) => {
            for (const where of [ctx.path, 'index']) {
                await step(`reset.${where === 'index' ? 'site' : 'context'}`, async () => {
                    await page.goto(u(`${where}/login/lostPassword`));
                    await idle(page);
                    await page.locator('form#lostPasswordForm input[name="email"]').fill(`${ctx.manager}@mail.test`);
                    await page.locator('form#lostPasswordForm').getByRole('button').click();
                    await page.waitForURL(/requestResetPassword/, {timeout: T});
                    await idle(page).catch(() => {});
                    await L.snap(page, `reset-${where === 'index' ? 'site' : 'context'}`);
                    f[where === 'index' ? 'site' : 'context'] = await L.pageFacts(page);
                });
            }
        });
    });

    // ================================================================================================
    // sitecfg: the site's own record, changed and put back
    // ================================================================================================
    await phase('sitecfg', async (f) => {
        const names = [w.seeded, ctxA.name];
        const statement = `K2 site statement ${sfx}`;
        const title = `K2 Site ${sfx}`;
        const c1 = person('c1');
        const c2 = person('c2');
        const siteRows = () => q(`select setting_name, locale, left(setting_value, 60) from site_settings where setting_name in ('title', 'privacyStatement') order by 1, 2`);
        f.before = siteRows();
        const admin = await launch(app);
        try {
            await signIn(admin.page, 'admin');
            const setStatement = async (text) => ({...(await L.setSiteStatement(admin.page, app, text)), rows: siteRows()});
            try {
                await step('sitecfg.statement', async () => {
                    f.statementSet = await setStatement(statement);
                    await L.snap(admin.page, 'cfg-01-site-information-saved');
                    await visitor(app, async (page) => {
                        await page.goto(u('index/user/register'));
                        await idle(page);
                        const form = await L.formFacts(page, {names});
                        const s = await L.snap(page, 'cfg-02-site-register-with-site-statement');
                        await shot(page, 'cfg-02-site-register-with-site-statement');
                        f.withStatement = {siteConsent: form.siteConsent, contexts: form.contexts, controls: form.controls.filter((c) => c.type === 'checkbox')};
                        await loc(page, "site-level Register: the site's own consent box (site statement set)", page.locator('form#register input[name="privacyConsent[0]"]'));
                        // a role and its context's line ticked, the site's box left unticked
                        const blk = L.block(page, w.seeded);
                        await L.roleBox(blk, 'Reader').check();
                        await sleep(250);
                        f.withStatement.contextLineAfterTick = (await L.formFacts(page, {names})).contexts.named[0];
                        await blk.locator('.context_privacy input[type="checkbox"]').check();
                        await L.fill(page, c1);
                        f.withStatement.refused = await L.press(page);
                        await L.snap(page, 'cfg-03-site-consent-missing');
                        f.withStatement.account = userRow(c1.username);
                        f.withStatement.follow = await L.followAll(page);
                        // td1's second half: every fault with both consents left
                        await page.goto(u('index/user/register'));
                        await idle(page);
                        await L.roleBox(L.block(page, ctxA.name), 'Reader').check();
                        await L.fill(page, {...c1, username: 'reader.rosa', email: 'reader.rosa@mail.test', password: 'abc'});
                        f.withStatement.bothRefused = await L.press(page);
                        await L.snap(page, 'cfg-03a-both-consents-missing');
                        await shot(page, 'cfg-03a-both-consents-missing', {viewport: true});
                        f.withStatement.bothFollow = await L.followAll(page);
                        // nothing but the site's box missing, no role ticked
                        await page.goto(u('index/user/register'));
                        await idle(page);
                        await L.fill(page, c1);
                        f.withStatement.siteOnlyRefused = await L.press(page);
                        // the statement's own page, from the box's link, pressed
                        const link = page.locator('form#register label').filter({has: page.locator('input[name="privacyConsent[0]"]')}).getByRole('link');
                        f.withStatement.link = {count: await link.count(), href: rel(await link.first().getAttribute('href')), target: await link.first().getAttribute('target')};
                        const popup = page.waitForEvent('popup', {timeout: 8000}).catch(() => null);
                        await link.first().click();
                        const tab = (await popup) || page;
                        await tab.waitForLoadState('load').catch(() => {});
                        await L.snap(tab, 'cfg-04-site-privacy-page');
                        f.withStatement.statementPage = {newTab: tab !== page, ...(await L.pageFacts(tab))};
                        void s;
                    });
                });
            } finally {
                await step('sitecfg.statementBack', async () => {
                    f.statementCleared = await setStatement('');
                    await visitor(app, async (page) => {
                        await page.goto(u('index/user/register'));
                        await idle(page);
                        f.afterClear = {siteConsent: (await L.formFacts(page, {names})).siteConsent};
                        await L.snap(page, 'cfg-05-site-register-statement-cleared');
                    });
                });
            }
        } finally {
            await admin.close();
        }

        // --- a Site Name: the validation email of a site-level registration names it
        try {
            await step('sitecfg.title', async () => {
                f.titleSet = await app.api.setSite({title});
                const since = new Date();
                await visitor(vapp, async (page) => {
                    await page.goto(`${VO}/index.php/index/user/register`);
                    await page.locator('form#register').waitFor({state: 'visible', timeout: T});
                    f.titled = {pageTitle: await page.title(), siteName: flat(await page.locator('.pkp_site_name').first().innerText().catch(() => null), 120)};
                    const blk = L.block(page, w.seeded);
                    await L.roleBox(blk, 'Reader').check();
                    await sleep(250);
                    await blk.locator('.context_privacy input[type="checkbox"]').check();
                    await L.fill(page, c2);
                    f.titled.press = await L.press(page);
                    await L.snap(page, 'cfg-06-titled-site-awaiting');
                });
                f.titled.mail = await L.validationMail(app, c2.email, since, VO);
            });
        } finally {
            await step('sitecfg.titleBack', async () => {
                f.titleCleared = await app.api.setSite({title: ''});
                f.after = siteRows();
            });
        }
    });

    if (errors.length) console.error(`[k2] ${app.name}: ${errors.length} step failures: ${JSON.stringify(errors).slice(0, 1500)}`);
    void note;
});
