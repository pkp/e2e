// Claim check I3 of the incidentals of 2026-12-23 (settings, administration and invitation rows):
//   orcid     U06 Rules 5, 7, 17: the emailed accept link's "Verify ORCID iD", "Skip ORCID verification" pressed
//             before the page's own GET invitations/{id}/key/{key} has answered; the answer held back by a set
//             time, or the browser's network slowed (Chrome's "Slow 4G" preset; every request 2 s late); a newcomer, a member
//             without an iD, and a newcomer of a context with ORCID off (what was typed on the first step).
//   indexing  U20 Fields and Rule 24, U59 A14: the Settings Wizard's "Search Indexing" beside Settings ›
//             Distribution › "Search Indexing", on four scratch contexts (primary and "Forms" languages).
//   emails    U56 "Who may", Rules 1, 6: "Emails" and "Manage Emails" as the Site Administrator with and without
//             a manager-level role in the context (taken off with one SQL statement on the scratch context).
//   pwseed    U60 Rules 10, 11: accounts, an invitation and a reset link for `password` (state in pw-state.json).
//   password  the same: with "Check passwords against compromised password databases" ticked and a local word
//             list, one listed password on every form that sets one: Profile, Register, "Reset Password", the
//             invitation (controls), the forced "Change Password" page, "Add User", "Edit User". Changes the
//             SITE's setting and writes lib/pkp/registry/blacklistedPasswords.txt; puts both back. Reads the
//             file `pwseed` of the same PROBE_RUN wrote; one use only (re-seed before a second drive).
//   rest      the lines around those: U06 Rule 17's "Cancel" with ORCID on and off, U60 Rule 10's five-character
//             password, U20's fields and saves on Settings › Distribution.
//   emailstab U56 Rule 1: a refused "Copy to Specific Address", and a change left unsaved, on the "Emails" tab.
//   minimum   U60 Rules 10, 11: the forced page, "Add User", "Edit User" and Register with the site's minimum at 9,
//             then the check on with no local list (it asks the service online). EXCLUSIVE; puts the settings back.
//   forcedpage U01 Rules 11, 11a and the form's fields: the flag set on "Edit User", the page at a journal's Login
//             and the site's, its refusals, where it lands, the account's other session.
//   who       U56 "Who may" with one seeded account per permission level (read-only), and Rule 6's switched-off email.
// The install page (U61) is install.js beside this file. Helpers: lib.js.
//
// Run, per app and per run (r1, then r2), from the repo root; PART takes a comma list, default the first four:
//   PROBE_RUN=r1 PROBE_FEATURE=incid-1223 PROBE_AGENT=ccI3 PART=orcid,indexing,emails,pwseed \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> shared/playwright/checks/U60/I3-1223/check.js
//   PROBE_RUN=r1 PROBE_FEATURE=incid-1223 PROBE_AGENT=ccI3 PART=password,minimum \
//     bin/app-lock.sh exclusive <app> -- node bin/probe.js <app> shared/playwright/checks/U60/I3-1223/check.js
// No assertions: <part>-facts-<run>-<app>.json holds what was read, <part>-<nn>-<name>-<run>-<app>.json/png the screens.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, idle, tag, loc, sql, settled, waitForSave, outFile} = require('../../../probe');
const L = require('./lib.js');

const PARTS = (process.env.PART || 'orcid,indexing,emails,pwseed').split(',');
const {T, sleep, flat, rel, WORDS, recorder} = L;

// ---------------------------------------------------------------------------------------------
/** Written into the page: every step heading as it appears and every button pressed, in ms since the page opened. */
function stepClock() {
    window.__steps = [];
    const at = () => Math.round(performance.now());
    let last = null;
    const look = () => {
        const h = [...document.querySelectorAll('h2')].map((e) => e.textContent.trim()).find((t) => /^STEP/.test(t)) || null;
        if (h && h !== last) window.__steps.push({at: at(), step: h});
        if (h) last = h;
    };
    new MutationObserver(look).observe(document, {subtree: true, childList: true, characterData: true});
    document.addEventListener('click', (e) => {
        const b = e.target.closest && e.target.closest('button');
        if (b) window.__steps.push({at: at(), press: b.innerText.trim()});
    }, true);
}
const OWN_GET = /\/api\/v1\/invitations\/\d+\/key\/[^/?]+(\?.*)?$/;
const NETS = { // Chrome DevTools' "Slow 4G" preset; and a fast line to a far or slow server (every request 2 s late)
    slow4g: {offline: false, latency: 562.5, downloadThroughput: (1.6 * 1000 * 1000 / 8) * 0.9, uploadThroughput: (750 * 1000 / 8) * 0.9},
    late2s: {offline: false, latency: 2000, downloadThroughput: -1, uploadThroughput: -1},
};

async function orcid(app) {
    const R = recorder('orcid'), W = WORDS[app.name], t = tag('i23i3o');
    const on = await app.api.createContext({tag: t, orcid: {}, users: [
        {username: `mgr${t}`, roles: ['manager']}, {username: `mem${t}`, givenName: 'Mira', familyName: 'Member', roles: ['author']}]});
    const off = await app.api.createContext({tag: `${t}n`, users: [{username: `mgr${t}n`, roles: ['manager']}]});
    R.facts.contexts = {on: on.path, off: off.path};
    const m = await launch(app);
    await signIn(m.page, `mgr${t}`, {contextPath: on.path});
    const newcomer = await L.invite(app, m.page, on.path, {to: `new${t}@mail.test`, given: 'Nova', role: W.role, marker: `Inv${t}a`});
    const member = await L.invite(app, m.page, on.path, {to: `mem${t}@mail.test`, existing: true, role: W.role, marker: `Inv${t}b`});
    await signIn(m.page, `mgr${t}n`, {contextPath: off.path});
    const plain = await L.invite(app, m.page, off.path, {to: `off${t}@mail.test`, given: 'Orla', role: W.role, marker: `Inv${t}c`});
    await m.close();

    /**
     * One visit in a browser of its own. hold: ms the answer is held; net: a preset; press: ms between the button
     * showing and the press, or 'answered' to press a second after the answer.
     */
    const visit = async (key, link, {hold = 0, net = null, press = 0, act = null, first = /Skip ORCID verification/} = {}) => {
        const b = await launch(app), {page} = b;
        try {
            await page.addInitScript(stepClock);
            let answeredAt = null;
            const mark = () => page.evaluate(() => Math.round(performance.now())).catch(() => null);
            page.on('response', async (r) => { if (OWN_GET.test(r.url()) && r.request().method() === 'GET') { await r.finished().catch(() => {}); answeredAt = await mark(); } });
            if (hold) await page.route(OWN_GET, async (route) => { if (route.request().method() === 'GET') await sleep(hold); await route.continue().catch(() => {}); });
            if (net) {
                const cdp = await b.context.newCDPSession(page);
                await cdp.send('Network.enable');
                await cdp.send('Network.emulateNetworkConditions', NETS[net]);
            }
            await page.goto(link, {waitUntil: 'commit'});
            const button = page.getByRole('button', {name: first}).first();
            await button.waitFor({timeout: 90_000});
            const shownAt = await mark();
            if (press === 'answered') { while (answeredAt === null) await sleep(50); await sleep(1000); } else await sleep(press);
            const out = {hold, net, press, shownAt};
            if (act) Object.assign(out, await act(page, () => answeredAt));
            else {
                await button.click();
                await sleep(150);
                out.afterPress = flat(await page.locator('h2').filter({hasText: /^\s*STEP/}).first().innerText().catch(() => null), 80);
                out.glance = await R.glance(page, `${key}-pressed`);
            }
            for (let i = 0; i < 1200 && answeredAt === null; i++) await sleep(50);
            await sleep(700);
            const s = await R.snap(page, `${key}-settled`);
            out.answeredAt = answeredAt;
            out.steps = await page.evaluate(() => window.__steps);
            out.ends = flat(await page.locator('h2').filter({hasText: /^\s*STEP/}).first().innerText().catch(() => null), 80);
            out.address = rel(page.url()).replace(/\?.*?(#|$)/, '$1');
            out.notices = s.notices;
            out.dialog = flat(s.data.text.dialog, 200);
            out.file = s.file;
            return {out, page, b};
        } catch (error) {
            await b.close();
            throw error;
        }
    };
    const plainVisit = (key, link, opts) => R.step(key, async () => { const v = await visit(key, link, opts); await v.b.close(); return v.out; });

    await plainVisit('new-natural-at-once', newcomer, {press: 0});
    await plainVisit('new-natural-1s', newcomer, {press: 1000});
    for (const [hold, press] of [[250, 0], [500, 0], [500, 1000], [1000, 500], [1500, 1000], [3000, 1000]]) {
        await plainVisit(`new-hold${hold}-press${press}`, newcomer, {hold, press});
    }
    await plainVisit('new-hold3000-pressAfterAnswer', newcomer, {hold: 3000, press: 'answered'});
    for (const [net, press] of [['slow4g', 0], ['slow4g', 1000], ['late2s', 500], ['late2s', 1000]]) await plainVisit(`new-${net}-press${press}`, newcomer, {net, press});
    await plainVisit('member-natural-1s', member, {press: 1000});
    await plainVisit('member-hold2000-press500', member, {hold: 2000, press: 500});

    // The newcomer goes on to type before the answer: what the drop back leaves, and the second press.
    await R.step('new-typed', async () => {
        const v = await visit('new-typed', newcomer, {hold: 6000, press: 500, act: async (page, answered) => {
            await page.getByRole('button', {name: /Skip ORCID verification/}).click();
            await page.getByLabel(/^Username/).fill(`typed${t}`);
            await page.getByLabel(/^Password/).fill('typed-password');
            await page.getByRole('checkbox').first().check();
            const o = {typedBeforeAnswer: answered() === null, username: await page.getByLabel(/^Username/).inputValue(), glance: await R.glance(page, 'new-typed-before')};
            return o;
        }});
        const {page, out} = v;
        await page.getByRole('button', {name: /Skip ORCID verification/}).click();
        await page.getByLabel(/^Username/).waitFor({timeout: T});
        await sleep(500);
        out.secondPress = {file: (await R.snap(page, 'new-typed-second-press')).file,
            step: flat(await page.locator('h2').filter({hasText: /^\s*STEP/}).first().innerText(), 80),
            username: await page.getByLabel(/^Username/).inputValue(), passwordLength: (await page.getByLabel(/^Password/).inputValue()).length,
            consent: await page.getByRole('checkbox').first().isChecked()};
        await v.b.close();
        return out;
    });
    // ORCID off: "Create … account" is the first step; typed before the answer.
    await R.step('off-typed', async () => {
        const v = await visit('off-typed', plain, {hold: 6000, press: 500, first: /Save and continue/, act: async (page, answered) => {
            await page.getByLabel(/^Username/).fill(`typed${t}`);
            await page.getByLabel(/^Password/).fill('typed-password');
            await page.getByRole('checkbox').first().check();
            return {typedBeforeAnswer: answered() === null, glance: await R.glance(page, 'off-typed-before')};
        }});
        const {page, out} = v;
        out.left = {username: await page.getByLabel(/^Username/).inputValue(), passwordLength: (await page.getByLabel(/^Password/).inputValue()).length,
            consent: await page.getByRole('checkbox').first().isChecked()};
        await v.b.close();
        return out;
    });
}

// ---------------------------------------------------------------------------------------------
async function indexing(app) {
    const {SettingsWizardPage} = require('../../../pages/HostedJournalsPages.js');
    const F = require('../../issues/wizard-forms-site-primary-language/lib.js');
    const R = recorder('indexing'), W = WORDS[app.name];
    const {page, close} = await launch(app);
    const dialogs = [];
    page.on('dialog', (d) => { dialogs.push(`${d.type()}: ${d.message()}`); d.accept().catch(() => {}); });
    await signIn(page, 'admin');
    const wizard = new SettingsWizardPage(page, {settings: W.settings, journal: W.noun});
    const read = async (panel) => {
        const form = panel.locator('form.pkpForm').first();
        await form.waitFor({timeout: T});
        await idle(page);
        const boxes = await panel.locator('input[type="text"], textarea').evaluateAll((els) => els.map((e) => ({
            id: e.id, shown: !!e.getClientRects().length, value: e.value, label: ((document.querySelector(`label[for="${e.id}"]`) || {}).innerText || '').replace(/\s+/g, ' ').trim()})));
        return {bar: await F.languageBar(form), boxes, buttons: (await panel.getByRole('button').allInnerTexts()).map((x) => flat(x, 40)), text: flat(await panel.innerText(), 400)};
    };
    const inWizard = async (ctx) => {
        await page.goto('about:blank');
        await wizard.goto(ctx.contextId);
        await wizard.openSide(W.settings, 'Search Indexing');
        return page.getByRole('tabpanel', {name: 'Search Indexing', exact: true});
    };
    const inDistribution = async (ctx) => {
        await page.goto('about:blank');
        await page.goto(app.url(`/index.php/${ctx.path}/en/management/settings/distribution`));
        await page.getByRole('tab', {name: 'Search Indexing', exact: true}).click();
        return page.getByRole('tabpanel', {name: 'Search Indexing', exact: true});
    };
    const save = async (panel) => {
        const sent = waitForSave(page, '/contexts/', {timeout: 8000}).catch(() => null);
        await panel.getByRole('button', {name: 'Save', exact: true}).click();
        await sleep(300);
        const early = (await panel.locator('[role="status"]').allInnerTexts()).map((x) => flat(x, 60));
        const r = await sent;
        await sleep(400);
        return {status: r ? r.status() : 'nothing sent', line: [...early, ...(await panel.locator('[role="status"], .pkpFormPage__status, .pkpFormErrors').allInnerTexts())].map((x) => flat(x, 200)).filter(Boolean)};
    };
    const stored = (ctx) => sql(app, `select locale, setting_name, setting_value from ${app.contextTables.settings} where ${app.contextTables.id} = ${Number(ctx.contextId)} and setting_name in ('searchDescription','customHeaders') order by 1, 2`).split('\n').filter(Boolean);
    const CASES = {
        // the site's primary language is English
        frOnly: {primaryLocale: 'fr_CA', supportedLocales: ['fr_CA', 'en'], supportedFormLocales: ['fr_CA']},
        frAndEn: {primaryLocale: 'fr_CA', supportedLocales: ['fr_CA', 'en'], supportedFormLocales: ['fr_CA', 'en']},
        enAndFr: {primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
        enOnly: {primaryLocale: 'en', supportedLocales: ['en'], supportedFormLocales: ['en']},
    };
    for (const [key, context] of Object.entries(CASES)) await R.step(key, async () => {
        const t = tag('i23i3x');
        const ctx = await app.api.createContext({tag: t, context: {name: {en: `Letters ${t}`, fr_CA: `Lettres ${t}`}, ...context}, users: [{username: `mgr${t}`, roles: ['manager']}]});
        const out = {context: ctx.path};
        const d = await inDistribution(ctx);
        out.distribution = await read(d);
        out.distributionFile = (await R.snap(page, `${key}-distribution`)).file;
        if (out.distribution.boxes.length) {
            await d.locator('input[id*="searchDescription-control"]:visible').first().fill(`From distribution ${key}`);
            out.distributionSave = await save(d);
        }
        const w = await inWizard(ctx);
        out.wizard = await read(w);
        out.wizardFile = (await R.snap(page, `${key}-wizard`)).file;
        out.topTabs = (await wizard.topTabs.allInnerTexts()).map((x) => flat(x, 40));
        if (key === 'enOnly') await loc(page, 'Settings Wizard › "Search Indexing": the form', w.locator('form.pkpForm'));
        const box = w.locator('input[id*="searchDescription-control"]:visible').first();
        if (await box.count()) {
            // A change left unsaved: the side tab and back, then a reload.
            const before = await box.inputValue();
            await box.fill('Not saved');
            await wizard.openSide(W.settings, W.noun);
            await wizard.openSide(W.settings, 'Search Indexing');
            const back = await box.inputValue();
            await page.reload();
            await wizard.expectOpen();
            await wizard.openSide(W.settings, 'Search Indexing');
            await idle(page);
            out.unsaved = {before, afterOtherTab: back, afterReload: await box.inputValue(), dialogs: dialogs.splice(0)};
            await box.fill(`From wizard ${key}`);
        }
        out.wizardSave = await save(w);
        out.wizardSavedFile = (await R.snap(page, `${key}-wizard-saved`)).file;
        out.stored = stored(ctx);
        const again = await inDistribution(ctx);
        out.distributionAfter = (await read(again)).boxes;
        await R.snap(page, `${key}-distribution-after`);
        return out;
    });
    await close();
}

// ---------------------------------------------------------------------------------------------
async function emails(app) {
    const R = recorder('emails');
    for (const [name, extra] of [['reader', ['reader']], ['noRole', null]]) await R.step(name, async () => {
        const t = tag('i23i3e');
        const ctx = await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, ...(extra ? [{username: 'admin', roles: extra}] : [])]});
        const id = Number(ctx.contextId);
        const held = () => sql(app, `select string_agg(ug.role_id::text, ',' order by ug.role_id) from user_user_groups uug join user_groups ug on ug.user_group_id = uug.user_group_id join users u on u.user_id = uug.user_id where u.username = 'admin' and ug.context_id = ${id}`);
        const look = async (page, label) => {
            const out = {};
            const url = (p) => app.url(`/index.php/${ctx.path}/en/${p}`);
            // the "Error" window of U08 A22, which covers every editorial page until "OK"
            const said = page.getByRole('dialog').filter({hasText: 'The current role does not have access'}).last();
            const dismiss = async () => {
                if (!(await said.isVisible().catch(() => false))) return null;
                const text = flat(await said.innerText(), 160);
                await said.getByRole('button', {name: 'OK', exact: true}).click();
                await said.waitFor({state: 'hidden', timeout: T});
                await sleep(400);
                return text;
            };
            const go = async (p, file) => {
                const r = await page.goto(url(p));
                await idle(page);
                await sleep(400);
                const s = await R.snap(page, `${name}-${label}-${file}`);
                const window = file === 'dashboard' ? undefined : await dismiss();
                return {window, status: r && r.status(), landed: rel(page.url()), h1: (await page.locator('h1').allInnerTexts()).map((x) => flat(x, 80)), refused: /The current role does not have access to this operation/.test(s.data.text.main || await page.locator('body').innerText()), file: s.file};
            };
            out.dashboard = await go('dashboard/editorial', 'dashboard');
            out.dashboardWindow = await dismiss();
            if (out.dashboardWindow) {
                await idle(page);
                out.dashboardAfterOk = (await R.snap(page, `${name}-${label}-dashboard-after-ok`)).file;
            }
            out.sideMenu = (await page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('button').or(page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link')).allInnerTexts()).map((x) => flat(x, 40)).filter(Boolean);
            const settings = page.locator('nav').getByRole('button', {name: 'Settings', exact: true}).or(page.locator('nav').getByRole('link', {name: 'Settings', exact: true}));
            out.settingsInMenu = await page.locator('a[href*="management/settings/"]').evaluateAll((els) => els.map((e) => `${e.textContent.replace(/\s+/g, ' ').trim()} → ${e.getAttribute('href').replace(/^.*index\.php/, '')}`));
            if (await settings.count()) {
                if ((await settings.first().getAttribute('aria-expanded')) !== 'true') await settings.first().click();
                const wf = page.locator('a[href*="management/settings/workflow"]').first();
                await wf.waitFor({state: 'visible', timeout: 8000}).catch(() => {});
                if (await wf.isVisible()) {
                    await wf.click();
                    await page.waitForURL(/settings\/workflow/, {timeout: T}).catch(() => {});
                    await idle(page);
                    const s = await R.snap(page, `${name}-${label}-menu-workflow`);
                    out.menuWorkflow = {landed: rel(page.url()), text: flat(s.data.text.main, 160), file: s.file};
                }
            }
            out.workflow = await go('management/settings/workflow', 'workflow');
            const tab = page.locator('#emails-button');
            if (await tab.count()) {
                await tab.click();
                const link = page.getByRole('link', {name: 'Add and edit templates'}).or(page.getByRole('button', {name: 'Add and edit templates'})).first();
                await link.waitFor({timeout: T});
                await idle(page);
                out.emailsTab = (await R.snap(page, `${name}-${label}-emails-tab`)).file;
                const panel = page.locator('#emails');
                const saved = waitForSave(page, '/contexts/', {timeout: 10_000}).catch(() => null);
                await panel.getByRole('button', {name: 'Save', exact: true}).first().click();
                const r = await saved;
                out.emailsTabSave = {status: r && r.status(), line: (await panel.locator('[role="status"]').allInnerTexts()).map((x) => flat(x, 80))};
                await link.click();
                await page.waitForURL(/manageEmails/, {timeout: T}).catch(() => {});
                await idle(page);
                await sleep(400);
                out.pressed = {window: await dismiss(), landed: rel(page.url()), rows: await page.locator('.manageEmails__listPanel .listPanel__item').count()};
            }
            out.manageEmails = await go('management/settings/manageEmails', 'manage-emails');
            out.rows = await page.locator('.manageEmails__listPanel .listPanel__item').count();
            if (out.rows) {
                const row = page.locator('.manageEmails__listPanel .listPanel__item').filter({hasText: 'Submission Declined'}).first();
                await row.getByRole('button').last().click();
                const dialog = page.getByRole('dialog').last();
                await dialog.waitFor({timeout: T});
                await idle(page);
                await sleep(600);
                out.email = {file: (await R.snap(page, `${name}-${label}-email`)).file, title: flat(await dialog.locator('h1, h2').first().innerText().catch(() => ''), 80)};
                await dialog.getByRole('button', {name: /^Edit/}).first().click();
                const subject = page.locator('input[name="subject-en"]').last();
                await settled(page, subject);
                await subject.fill(`Subject ${label}`);
                const sent = page.waitForResponse((x) => /emailTemplates/.test(x.url()) && x.request().method() !== 'GET', {timeout: 10_000}).catch(() => null);
                await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click();
                const r = await sent;
                out.templateSave = {status: r && r.status(), stored: sql(app, `select s.setting_value from email_templates e join email_templates_settings s on s.email_id = e.email_id where e.context_id = ${id} and s.setting_name = 'subject'`)};
            }
            return out;
        };
        const out = {context: ctx.path, before: held()};
        const a = await launch(app);
        await signIn(a.page, 'admin', {contextPath: ctx.path});
        out.asManager = await look(a.page, 'asManager');
        await a.close();
        sql(app, `delete from user_user_groups where user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${id} and role_id = 16)`);
        out.after = held();
        const b = await launch(app);
        await signIn(b.page, 'admin', {contextPath: ctx.path});
        out.without = await look(b.page, 'without');
        await b.close();
        return out;
    });
}

// ---------------------------------------------------------------------------------------------
const stateFile = () => outFile('pw-state.json');
const LISTED = 'marlin-kettle-7421'; // made up; on the word list only while `password` runs
const FINE = 'osprey-lantern-8832';

async function resetLink(app, page, ctxPath, email) {
    const since = new Date(Date.now() - 1000);
    await page.goto(app.url(`/index.php/${ctxPath}/en/login/lostPassword`));
    await page.locator('input[name="email"]').fill(email);
    await page.locator('form:has(input[name="email"])').last().locator('button[type="submit"], button.submit').first().click();
    const m = await app.mail.find({to: email, since, timeoutMs: T});
    const full = await app.mail.fullMessage(m.ID);
    return (full.Text.match(/https?:\/\/\S+resetPassword\/\S+/) || [null])[0];
}

async function pwseed(app) {
    const R = recorder('pwseed'), W = WORDS[app.name], t = tag('i23i3p');
    const u = (k) => ({username: `${k}${t}`, givenName: k.toUpperCase(), familyName: 'Password', roles: ['author']});
    const ctx = await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, u('pf'), u('rs'), u('ed'), u('fz')]});
    const st = {t, path: ctx.path, contextId: ctx.contextId};
    const {page, close} = await launch(app);
    await R.step('invitation', async () => {
        await signIn(page, `mgr${t}`, {contextPath: ctx.path});
        st.accept = await L.invite(app, page, ctx.path, {to: `new${t}@mail.test`, given: 'Nova', role: W.role, marker: `Inv${t}`});
    });
    await R.step('flag', async () => {
        await signIn(page, 'admin');
        const form = await L.openEditUser(app, page, ctx.contextId, `fz${t}`);
        await form.locator('input[name="mustChangePassword"]').check();
        await form.getByRole('button', {name: 'OK', exact: true}).click();
        await form.waitFor({state: 'hidden', timeout: T});
        st.flagged = sql(app, `select must_change_password from users where username = 'fz${t}'`);
        return st.flagged;
    });
    await close();
    const b = await launch(app);
    await R.step('reset', async () => { st.reset = await resetLink(app, b.page, ctx.path, `rs${t}@mail.test`); return Boolean(st.reset); });
    await b.close();
    fs.writeFileSync(stateFile(), JSON.stringify(st, null, 2));
}

async function password(app) {
    const {SiteSettingsPage} = require('../../../pages/SiteSettingsPages.js');
    const R = recorder('password'), st = JSON.parse(fs.readFileSync(stateFile(), 'utf8')), {t} = st;
    const list = path.join(app.root, 'lib/pkp/registry/blacklistedPasswords.txt');
    const madeFolder = !fs.existsSync(path.dirname(list));
    const site = () => sql(app, `select setting_value from site_settings where setting_name = 'passwordUncompromisedEnabled'`);
    const hash = (name) => sql(app, `select password from users where username = '${name}'`);
    if (fs.existsSync(list)) throw new Error(`${list} exists: not this script's, left alone`);
    const adm = await launch(app);
    const setBox = async (on) => {
        const pageObject = new SiteSettingsPage(adm.page);
        await pageObject.goto('#security');
        const form = await pageObject.security();
        await form.compromisedCheck.setChecked(on);
        const r = await form.pressSave();
        return {status: r && r.status ? r.status() : null, stored: site()};
    };
    R.facts.before = {site: site(), list: fs.existsSync(list), folder: !madeFolder};
    const fresh = async (fn) => { const b = await launch(app); try { return await fn(b.page); } finally { await b.close(); } };
    const said = async (page, scope, file) => { const s = await R.snap(page, file); return {file: s.file, url: rel(page.url()), reasons: await L.reasons(scope), notices: s.notices}; };
    try {
        await signIn(adm.page, 'admin');
        // The suites' own leaked password stays refused while the local list stands in for the online service.
        if (madeFolder) fs.mkdirSync(path.dirname(list)); // a stock install has no lib/pkp/registry folder
        fs.writeFileSync(list, `# i23i3, removed by the script\n${LISTED}\nqwerty123456\nqwerty654321\npassword1234\n`);
        await R.step('tick', () => setBox(true));
        // ── controls: the screens of Rule 10 ──
        await R.step('profile', () => fresh(async (page) => {
            const name = `pf${t}`;
            await signIn(page, name, {contextPath: st.path});
            await page.goto(app.url(`/index.php/${st.path}/en/user/profile/changePassword`));
            const form = page.locator('form#changePasswordForm');
            await form.waitFor({timeout: T});
            await idle(page);
            const was = hash(name);
            const out = {};
            for (const [k, pw] of [['listed', LISTED], ['fine', FINE]]) {
                await L.twice(form, name + name, ['oldPassword']);
                await L.twice(form, pw);
                await form.getByRole('button', {name: 'Save', exact: true}).click();
                await sleep(1200);
                await idle(page);
                out[k] = {...await said(page, form, `profile-${k}`), changed: hash(name) !== was};
            }
            return out;
        }));
        await R.step('register', () => fresh(async (page) => {
            const out = {};
            for (const [k, pw] of [['listed', LISTED], ['fine', FINE]]) {
                const name = `rg${k[0]}${t}`;
                await page.goto(app.url(`/index.php/${st.path}/en/user/register`));
                await idle(page);
                const f = page.locator('form#register');
                for (const [n, v] of Object.entries({givenName: 'Rae', familyName: 'Registrant', affiliation: 'PKP', email: `${name}@mail.test`, username: name})) await f.locator(`input[name="${n}"]`).fill(v);
                await f.locator('select[name="country"]').selectOption('CA');
                await L.twice(f, pw);
                const consent = f.locator('input[name="privacyConsent"]');
                if (await consent.count()) await consent.check();
                await f.locator('button.submit').click();
                await page.waitForLoadState('load').catch(() => {});
                await idle(page);
                out[k] = {...await said(page, page.locator('body'), `register-${k}`), account: sql(app, `select count(*) from users where username = '${name}'`)};
            }
            return out;
        }));
        await R.step('reset', () => fresh(async (page) => {
            await page.goto(st.reset);
            const form = page.locator('form#updateResetPassword');
            await form.waitFor({timeout: T});
            const was = hash(`rs${t}`);
            await L.twice(form, LISTED);
            await form.locator('button[type="submit"]').first().click();
            await page.waitForLoadState('load').catch(() => {});
            await idle(page);
            return {...await said(page, page.locator('body'), 'reset-listed'), changed: hash(`rs${t}`) !== was};
        }));
        await R.step('invitation', () => fresh(async (page) => {
            await page.goto(st.accept);
            await page.getByText('Loaded', {exact: true}).waitFor({state: 'attached', timeout: T});
            await page.getByLabel(/^Username/).fill(`nw${t}`);
            await page.getByLabel(/^Password/).fill(LISTED);
            await page.getByRole('checkbox').first().check();
            await page.getByRole('button', {name: 'Save and continue'}).click();
            await sleep(1000);
            await idle(page);
            return {...await said(page, page.locator('main, body').first(), 'invitation-listed'), step: flat(await page.locator('h2').filter({hasText: /STEP/}).first().innerText(), 80)};
        }));
        // ── the forced page, "Edit User", "Add User" ──
        await R.step('forced', () => fresh(async (page) => {
            const name = `fz${t}`;
            const out = {login: await L.login(app, page, st.path, name, name + name)};
            for (const [k, pw] of [['short', 'abcde'], ['listed', LISTED]]) {
                const form = page.locator('form#loginChangePassword');
                await form.waitFor({timeout: T});
                if (k === 'short') await loc(page, 'Forced "Change Password": the form', form);
                const was = hash(name);
                await L.twice(form, name + name, ['oldPassword']);
                await L.twice(form, pw);
                await form.getByRole('button', {name: 'OK', exact: true}).click();
                await sleep(1200);
                await page.waitForLoadState('load').catch(() => {});
                await idle(page).catch(() => {});
                out[k] = {...await said(page, page.locator('body'), `forced-${k}`), changed: hash(name) !== was, mustChange: sql(app, `select must_change_password from users where username = '${name}'`)};
            }
            return out;
        }));
        await R.step('forcedSignIn', () => fresh((page) => L.login(app, page, st.path, `fz${t}`, LISTED)));
        await R.step('editUser', async () => {
            const out = {}, name = `ed${t}`, {page} = adm;
            const form = await L.openEditUser(app, page, st.contextId, name);
            for (const [k, pw] of [['short', 'abcde'], ['listed', LISTED]]) {
                const was = hash(name);
                await L.twice(form, pw);
                await R.snap(page, `edit-${k}-typed`);
                await form.getByRole('button', {name: 'OK', exact: true}).click();
                await sleep(1500);
                await idle(page);
                out[k] = {...await said(page, page.locator('body'), `edit-${k}`), open: await form.isVisible(), changed: hash(name) !== was};
            }
            return out;
        });
        await R.step('editUserSignIn', () => fresh((page) => L.login(app, page, st.path, `ed${t}`, LISTED)));
        await R.step('addUser', async () => {
            const out = {}, name = `ad${t}`, {page} = adm;
            const form = await L.openAddUser(app, page, st.contextId);
            for (const [n, v] of Object.entries({'givenName[en]': 'Ada', 'familyName[en]': 'Added', username: name, email: `${name}@mail.test`})) await form.locator(`input[name="${n}"]`).fill(v);
            for (const [k, pw] of [['short', 'abcde'], ['listed', LISTED]]) {
                await L.twice(form, pw);
                await form.getByRole('button', {name: 'OK', exact: true}).click();
                await sleep(1500);
                await idle(page);
                out[k] = {...await said(page, page.locator('body'), `add-${k}`), step2: await page.locator('form#userRoleForm:visible').count(), account: sql(app, `select count(*) from users where username = '${name}'`)};
            }
            const step2 = page.locator('form#userRoleForm').last();
            if (await step2.isVisible().catch(() => false)) {
                await step2.locator('input[name="userGroupIds[]"]').last().check();
                await step2.getByRole('button', {name: /^(OK|Save)$/}).first().click();
                await sleep(1500);
                await idle(page);
                out.saved = await said(page, page.locator('body'), 'add-saved');
            }
            return out;
        });
        // The new account arrives flagged ("Change Password" ticked), so its first sign-in meets the forced page.
        await R.step('addUserSignIn', () => fresh((page) => L.login(app, page, st.path, `ad${t}`, LISTED)));
    } finally {
        fs.rmSync(list, {force: true});
        if (madeFolder) fs.rmdirSync(path.dirname(list));
        await R.step('untick', () => setBox(false));
        if (site() !== '0') { sql(app, `update site_settings set setting_value = '0' where setting_name = 'passwordUncompromisedEnabled'`); R.facts.forcedRestore = true; }
        await R.step('restored', async () => ({site: site(), list: fs.existsSync(list), folder: fs.existsSync(path.dirname(list))}));
        await adm.close();
    }
}

// ---------------------------------------------------------------------------------------------
async function rest(app) {
    const R = recorder('rest'), W = WORDS[app.name], t = tag('i23i3r');
    const u = (k, given) => ({username: `${k}${t}`, givenName: given, familyName: 'Rest', roles: ['author']});
    const on = await app.api.createContext({tag: t, orcid: {}, context: {name: {en: `Letters ${t}`}, supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
        users: [{username: `mgr${t}`, roles: ['manager']}, u('mem', 'Mira'), u('pf', 'Paul'), u('rs', 'Rosa')]});
    const off = await app.api.createContext({tag: `${t}n`, users: [{username: `mgr${t}n`, roles: ['manager']}, u('mof', 'Milo')]});
    const fresh = async (fn) => { const b = await launch(app); try { return await fn(b.page); } finally { await b.close(); } };
    const m = await launch(app);
    const mail = (k) => `${k}${t}@mail.test`;
    const links = {};
    await R.step('invitations', async () => {
        await signIn(m.page, `mgr${t}`, {contextPath: on.path});
        links.newcomer = await L.invite(app, m.page, on.path, {to: mail('new'), given: 'Nova', role: W.role, marker: `Inv${t}a`});
        links.member = await L.invite(app, m.page, on.path, {to: mail('mem'), existing: true, role: W.role, marker: `Inv${t}b`});
        await signIn(m.page, `mgr${t}n`, {contextPath: off.path});
        links.offNew = await L.invite(app, m.page, off.path, {to: mail('ofn'), given: 'Orla', role: W.role, marker: `Inv${t}c`});
        links.offMember = await L.invite(app, m.page, off.path, {to: mail('mof'), existing: true, role: W.role, marker: `Inv${t}d`});
    });
    const row = async (ctx, who, email) => {
        await signIn(m.page, who, {contextPath: ctx.path});
        await m.page.goto(app.url(`/index.php/${ctx.path}/en/management/settings/access`));
        await idle(m.page);
        return (await m.page.getByRole('row').filter({hasText: email}).allInnerTexts()).map((x) => flat(x, 160));
    };
    const roles = (name) => sql(app, `select count(*) from user_user_groups uug join users u on u.user_id = uug.user_id where u.username = '${name}'`);
    const step = async (page) => flat(await page.locator('h2').filter({hasText: /^\s*STEP/}).first().innerText().catch(() => null), 80);
    const open = async (page, link) => {
        const answer = page.waitForResponse((r) => OWN_GET.test(r.url()) && r.request().method() === 'GET', {timeout: T});
        await page.goto(link);
        await answer;
        await sleep(700);
        await idle(page);
        return step(page);
    };
    const buttons = async (page) => (await page.locator('main').getByRole('button').allInnerTexts()).map((x) => flat(x, 40)).filter(Boolean);
    const cancel = async (page, file) => {
        const calls = [];
        const see = (r) => { if (/\/invitations\//.test(r.url())) calls.push(`${r.method()} ${rel(r.url()).replace(/key\/.*/, 'key/…')}`); };
        await page.locator('main').getByRole('button', {name: 'Cancel', exact: true}).click();
        const box = page.getByRole('dialog').last();
        await box.waitFor({timeout: T});
        await sleep(300);
        const out = {dialog: flat((await R.snap(page, `${file}-dialog`)) && await box.innerText(), 500)};
        await box.getByRole('button', {name: 'Go Back', exact: true}).click();
        await box.waitFor({state: 'hidden', timeout: T});
        out.afterGoBack = await step(page);
        await page.locator('main').getByRole('button', {name: 'Cancel', exact: true}).click();
        page.on('request', see);
        await Promise.all([page.waitForURL((x) => !/invitation\/accept/.test(String(x)), {timeout: T}), page.getByRole('dialog').last().getByRole('button', {name: 'Cancel Invitation Process', exact: true}).click()]);
        await idle(page);
        page.off('request', see);
        out.landed = rel(page.url());
        out.calls = calls;
        out.file = (await R.snap(page, `${file}-landed`)).file;
        return out;
    };
    const account = async (page, name) => {
        await page.getByLabel(/^Username/).fill(name);
        await page.getByLabel(/^Password/).fill('typed-password');
        await page.getByRole('checkbox').first().check();
    };
    const accountHeld = async (page) => ({username: await page.getByLabel(/^Username/).inputValue(), passwordLength: (await page.getByLabel(/^Password/).inputValue()).length, consent: await page.getByRole('checkbox').first().isChecked()});
    const skip = async (page) => { await page.getByRole('button', {name: /Skip ORCID verification/}).click(); await page.getByLabel(/^Username/).waitFor({timeout: T}); await sleep(300); };

    // ── U06 Rules 5, 7, 17 ──
    await R.step('newcomerOrcid', () => fresh(async (page) => {
        const out = {first: await open(page, links.newcomer), buttons: await buttons(page), stepper: flat(await page.locator('main').innerText(), 300)};
        out.cancel = await cancel(page, 'newcomer-orcid');
        out.row = await row(on, `mgr${t}`, mail('new'));
        out.reopened = await open(page, links.newcomer);
        await skip(page);
        await account(page, `nov${t}`);
        await page.getByRole('button', {name: /Save and continue/i}).click();
        await page.getByLabel(/^Given Name/).first().waitFor({timeout: T});
        await idle(page);
        out.details = {step: await step(page), buttons: await buttons(page), cancel: await cancel(page, 'newcomer-details')};
        out.reopenedAfterDetails = await open(page, links.newcomer);
        await skip(page);
        out.held = await accountHeld(page);
        out.heldFile = (await R.snap(page, 'newcomer-held')).file;
        return out;
    }));
    await R.step('memberOrcidSignedOut', () => fresh(async (page) => {
        const before = roles(`mem${t}`);
        const out = {first: await open(page, links.member), cancel: await cancel(page, 'member-out')};
        await page.locator('input#username').fill(`mem${t}`);
        await page.locator('input#password').evaluate((el) => el.removeAttribute('maxlength'));
        await page.locator('input#password').fill(`mem${t}mem${t}`);
        await Promise.all([page.waitForNavigation({timeout: T}).catch(() => {}), page.locator('form#login button[type="submit"]').click()]);
        await idle(page);
        out.signedInThere = {url: rel(page.url()), h1: flat(await page.locator('h1').first().innerText().catch(() => ''), 80)};
        out.row = await row(on, `mgr${t}`, mail('mem'));
        // the same person, now signed in
        out.signedIn = {first: await open(page, links.member), cancel: await cancel(page, 'member-in')};
        out.roles = [before, roles(`mem${t}`)];
        out.reopened = await open(page, links.member);
        return out;
    }));
    await R.step('newcomerPlain', () => fresh(async (page) => {
        const out = {first: await open(page, links.offNew)};
        await account(page, `orl${t}`);
        await page.goto(app.url(`/index.php/${off.path}/en/about`));
        out.reopened = await open(page, links.offNew);
        out.held = await accountHeld(page);
        // U60 Rule 10, a five-character password on the invitation
        await page.getByLabel(/^Username/).fill(`orl${t}`);
        await page.getByLabel(/^Password/).fill('abcde');
        await page.getByRole('checkbox').first().check();
        await page.getByRole('button', {name: /Save and continue/i}).click();
        await sleep(1500);
        await idle(page);
        const s = await R.snap(page, 'invitation-short');
        out.short = {file: s.file, step: await step(page), reasons: await L.reasons(page.locator('main'))};
        return out;
    }));
    await R.step('memberPlain', () => fresh(async (page) => {
        const out = {first: await open(page, links.offMember), buttons: await buttons(page)};
        out.cancel = await cancel(page, 'member-plain');
        out.reopened = await open(page, links.offMember);
        const before = roles(`mof${t}`);
        await page.locator('main').getByRole('button', {name: /^Accept/}).click();
        const box = page.getByRole('dialog').last();
        await box.waitFor({timeout: T});
        out.accepted = flat(await box.innerText(), 200);
        out.roles = [before, roles(`mof${t}`)];
        out.file = (await R.snap(page, 'member-accepted')).file;
        return out;
    }));

    // ── U60 Rule 10: five characters on the other screens, the minimum at 6 ──
    await R.step('short', async () => {
        const out = {};
        await fresh(async (page) => {
            await signIn(page, `pf${t}`, {contextPath: on.path});
            await page.goto(app.url(`/index.php/${on.path}/en/user/profile/changePassword`));
            const form = page.locator('form#changePasswordForm');
            await form.waitFor({timeout: T});
            await idle(page);
            await L.twice(form, `pf${t}pf${t}`, ['oldPassword']);
            await L.twice(form, 'abcde');
            await form.getByRole('button', {name: 'Save', exact: true}).click();
            await sleep(1200);
            const s = await R.snap(page, 'short-profile');
            out.profile = {file: s.file, reasons: await L.reasons(form), notices: s.notices};
        });
        await fresh(async (page) => {
            await page.goto(app.url(`/index.php/${on.path}/en/user/register`));
            await idle(page);
            const f = page.locator('form#register'), name = `rgs${t}`;
            for (const [n, v] of Object.entries({givenName: 'Rae', familyName: 'Registrant', affiliation: 'PKP', email: `${name}@mail.test`, username: name})) await f.locator(`input[name="${n}"]`).fill(v);
            await f.locator('select[name="country"]').selectOption('CA');
            await L.twice(f, 'abcde');
            const consent = f.locator('input[name="privacyConsent"]');
            if (await consent.count()) await consent.check();
            await f.locator('button.submit').click();
            await page.waitForLoadState('load').catch(() => {});
            await idle(page);
            const s = await R.snap(page, 'short-register');
            out.register = {file: s.file, reasons: await L.reasons(page.locator('body'))};
        });
        await fresh(async (page) => {
            await page.goto(await resetLink(app, page, on.path, mail('rs')));
            const form = page.locator('form#updateResetPassword');
            await form.waitFor({timeout: T});
            await L.twice(form, 'abcde');
            await form.locator('button[type="submit"]').first().click();
            await page.waitForLoadState('load').catch(() => {});
            await idle(page);
            const s = await R.snap(page, 'short-reset');
            out.reset = {file: s.file, reasons: await L.reasons(page.locator('body'))};
        });
        return out;
    });

    // ── U20 Fields and Rule 24 on Settings › Distribution ──
    const page = m.page;
    const dialogs = [];
    page.on('dialog', (d) => { dialogs.push(`${d.type()}: ${d.message()}`); d.accept().catch(() => {}); });
    await R.step('searchIndexing', async () => {
        await signIn(page, `mgr${t}`, {contextPath: on.path});
        const at = async () => {
            await page.goto('about:blank');
            await page.goto(app.url(`/index.php/${on.path}/en/management/settings/distribution`));
            await page.getByRole('tab', {name: 'Search Indexing', exact: true}).click();
            const p = page.getByRole('tabpanel', {name: 'Search Indexing', exact: true});
            await p.locator('form.pkpForm').waitFor({timeout: T});
            await idle(page);
            return p;
        };
        let p = await at();
        const link = p.getByRole('link', {name: 'sitemap'});
        const out = {link: {target: await link.getAttribute('target'), href: rel(await link.getAttribute('href'))}};
        const [popup] = await Promise.all([page.waitForEvent('popup', {timeout: T}), link.click()]);
        await popup.waitForLoadState('load').catch(() => {});
        out.link.opened = rel(popup.url());
        out.link.answer = await popup.evaluate(() => document.documentElement.outerHTML.slice(0, 160)).catch((e) => flat(e.message, 100));
        await popup.close();
        out.help = await p.locator('form.pkpForm').evaluate((f) => [...f.querySelectorAll('[id*="tooltip" i], .-screenReader')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()).filter((x) => x.length > 30));
        const desc = (lang = 'en') => p.locator(`input[id*="searchDescription-control-${lang}"]`).first();
        const tags = (lang = 'en') => p.locator(`textarea[id*="customHeaders-control-${lang}"], [id*="customHeaders-control-${lang}"]`).first();
        out.frenchBefore = await desc('fr_CA').isVisible().catch(() => null);
        await p.getByRole('button', {name: 'French', exact: true}).click();
        await sleep(300);
        out.frenchBoxes = (await p.locator('label:visible').allInnerTexts()).map((x) => flat(x, 60));
        out.frenchFile = (await R.snap(page, 'indexing-french')).file;
        // a change left unsaved: another tab of Distribution and back, then a reload
        await desc().fill('Left unsaved');
        const other = page.getByRole('tab').filter({hasNotText: 'Search Indexing'}).filter({visible: true}).first();
        out.otherTab = flat(await other.innerText(), 40);
        await other.click();
        await page.getByRole('tab', {name: 'Search Indexing', exact: true}).click();
        out.keptAcrossTabs = await desc().inputValue();
        p = await at();
        out.afterLeaving = {value: await desc().inputValue(), dialogs: dialogs.splice(0)};
        const home = async () => fresh(async (v) => {
            await v.goto(app.url(`/index.php/${on.path}/en`));
            return v.evaluate(() => ({description: (document.querySelector('meta[name="description"]') || {}).content || null, extra: (document.querySelector('meta[name="i23i3"]') || {}).content || null}));
        });
        const press = async () => {
            const sent = waitForSave(page, '/contexts/', {timeout: 10_000}).catch(() => null);
            await p.getByRole('button', {name: 'Save', exact: true}).click();
            const r = await sent;
            await p.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 5000}).catch(() => {});
            return {status: r && r.status(), line: (await p.locator('[role="status"]').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean)};
        };
        out.saves = {};
        const stored = () => sql(app, `select setting_name, length(setting_value) from ${app.contextTables.settings} where ${app.contextTables.id} = ${Number(on.contextId)} and locale = 'en' and setting_name in ('searchDescription','customHeaders') order by 1`).split('\n').filter(Boolean);
        for (const [k, d, h] of [
            ['twenty', 'x'.repeat(20), '<meta name="i23i3" content="one">'], ['fourHundred', 'y'.repeat(400), 'plain words'],
            ['marks', `Quote's <b>markup</b>`, `<meta name="i23i3" content="two">`], ['empty', '', '']]) {
            await desc().fill(d);
            await tags().fill(h);
            out.saves[k] = {...await press(), stored: stored(), home: await home()};
            out.saves[k].home.descriptionLength = (out.saves[k].home.description || '').length;
            if (k === 'fourHundred') { out.saves[k].home.description = null; out.saves[k].file = (await R.snap(page, 'indexing-400')).file; }
            p = await at();
            out.saves[k].reread = [(await desc().inputValue()).length, (await tags().inputValue()).length];
        }
        return out;
    });

    await m.close();
}

// ---------------------------------------------------------------------------------------------
async function emailstab(app) {
    const R = recorder('emailstab'), t = tag('i23i3m');
    const on = await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}]});
    const {page, close} = await launch(app);
    const dialogs = [];
    page.on('dialog', (d) => { dialogs.push(`${d.type()}: ${d.message()}`); d.accept().catch(() => {}); });
    await signIn(page, `mgr${t}`, {contextPath: on.path});
    // ── U56 Rule 1 ──
    await R.step('emailsTab', async () => {
        const at = async () => {
            await page.goto('about:blank');
            await page.goto(app.url(`/index.php/${on.path}/en/management/settings/workflow`));
            await page.locator('#emails-button').click();
            await page.locator('#emails form.pkpForm').waitFor({timeout: T});
            await idle(page);
            return page.locator('#emails');
        };
        let p = await at();
        const copy = () => p.locator('input[name="copySubmissionAckAddress"]');
        const stats = (on) => p.locator(`input[name="editorialStatsEmail"][value="${on}"]`);
        const stored = () => sql(app, `select setting_name, setting_value from ${app.contextTables.settings} where ${app.contextTables.id} = ${Number(on.contextId)} and setting_name in ('copySubmissionAckAddress','editorialStatsEmail') order by 1`).split('\n').filter(Boolean);
        const out = {boxes: (await p.locator('label:visible, legend:visible').allInnerTexts()).map((x) => flat(x, 60)), before: stored()};
        const was = await stats(true).isChecked();
        await stats(!was).check();
        await copy().fill('not-an-address');
        const sent = waitForSave(page, '/contexts/', {timeout: 10_000}).catch(() => null);
        await p.getByRole('button', {name: 'Save', exact: true}).last().click();
        const r = await sent;
        await sleep(600);
        out.refused = {status: r && r.status(), text: flat(await p.locator('.pkpFormPage__footer, .pkpFormPage__status, [role="status"]').last().innerText().catch(() => ''), 200), field: (await p.locator('.pkpFormField__error:visible, .pkpFieldError:visible').allInnerTexts()).map((x) => flat(x, 120)), stored: stored(), file: (await R.snap(page, 'emails-refused')).file};
        out.refusedLines = (await p.innerText()).split('\n').map((x) => x.trim()).filter((x) => /correct|valid/i.test(x));
        // the change across the page's tabs, then off the page
        await page.getByRole('tab').filter({visible: true}).first().click();
        await page.locator('#emails-button').click();
        out.keptAcrossTabs = {copy: await copy().inputValue(), stats: await stats(true).isChecked()};
        p = await at();
        out.afterLeaving = {copy: await copy().inputValue(), stats: await stats(true).isChecked(), dialogs: dialogs.splice(0)};
        await stats(!was).check();
        const ok = waitForSave(page, '/contexts/', {timeout: 10_000}).catch(() => null);
        await p.getByRole('button', {name: 'Save', exact: true}).last().click();
        const g = await ok;
        await p.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 5000}).catch(() => {});
        out.saved = {status: g && g.status(), line: (await p.locator('[role="status"]').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean), stored: stored()};
        return out;
    });
    await close();
}

// ---------------------------------------------------------------------------------------------
async function minimum(app) {
    const {SiteSettingsPage} = require('../../../pages/SiteSettingsPages.js');
    const R = recorder('minimum'), t = tag('i23i3n');
    const u = (k) => ({username: `${k}${t}`, givenName: k.toUpperCase(), familyName: 'Password', roles: ['author']});
    const ctx = await app.api.createContext({tag: t, users: [u('ed'), u('fz'), u('fo')]});
    const setting = (name) => name === 'minPasswordLength' ? sql(app, 'select min_password_length from site') : sql(app, `select setting_value from site_settings where setting_name = '${name}'`);
    const hash = (name) => sql(app, `select password from users where username = '${name}'`);
    const {page, close} = await launch(app);
    const fresh = async (fn) => { const b = await launch(app); try { return await fn(b.page); } finally { await b.close(); } };
    const said = async (p, file) => { const s = await R.snap(p, file); return {file: s.file, url: rel(p.url()), reasons: await L.reasons(p.locator('body')), notices: s.notices}; };
    const set = async ({min, on}) => {
        const o = new SiteSettingsPage(page);
        await o.goto('#security');
        const form = await o.security();
        await form.form.locator('input[name="minPasswordLength"]').fill(String(min));
        await form.compromisedCheck.setChecked(on);
        const r = await form.pressSave();
        return {status: r && r.status ? r.status() : null, min: setting('minPasswordLength'), check: setting('passwordUncompromisedEnabled')};
    };
    const before = {min: setting('minPasswordLength'), check: setting('passwordUncompromisedEnabled'), folder: fs.existsSync(path.join(app.root, 'lib/pkp/registry'))};
    R.facts.before = before;
    const forced = (name, tries) => fresh(async (p) => {
        const out = {login: await L.login(app, p, ctx.path, name, name + name)};
        for (const [k, pw] of tries) {
            const form = p.locator('form#loginChangePassword');
            await form.waitFor({timeout: T});
            const was = hash(name);
            await L.twice(form, name + name, ['oldPassword']);
            await L.twice(form, pw);
            await form.getByRole('button', {name: 'OK', exact: true}).click();
            await sleep(1200);
            await p.waitForLoadState('load').catch(() => {});
            await idle(p).catch(() => {});
            out[k] = {...await said(p, `forced-${k}`), changed: hash(name) !== was};
        }
        return out;
    });
    const register = (key, name, pw) => fresh(async (p) => {
        await p.goto(app.url(`/index.php/${ctx.path}/en/user/register`));
        await idle(p);
        const f = p.locator('form#register');
        for (const [n, v] of Object.entries({givenName: 'Rae', familyName: 'Registrant', affiliation: 'PKP', email: `${name}@mail.test`, username: name})) await f.locator(`input[name="${n}"]`).fill(v);
        await f.locator('select[name="country"]').selectOption('CA');
        await L.twice(f, pw);
        const consent = f.locator('input[name="privacyConsent"]');
        if (await consent.count()) await consent.check();
        await f.locator('button.submit').click();
        await p.waitForLoadState('load').catch(() => {});
        await idle(p);
        return {...await said(p, `register-${key}`), account: sql(app, `select count(*) from users where username = '${name}'`)};
    });
    try {
        await signIn(page, 'admin');
        await R.step('flags', async () => {
            for (const k of ['fz', 'fo']) {
                const form = await L.openEditUser(app, page, ctx.contextId, `${k}${t}`);
                await form.locator('input[name="mustChangePassword"]').check();
                await form.getByRole('button', {name: 'OK', exact: true}).click();
                await form.waitFor({state: 'hidden', timeout: T});
            }
        });
        // the minimum at 9, the check off
        await R.step('nine', () => set({min: 9, on: false}));
        await R.step('forcedAtNine', () => forced(`fz${t}`, [['eight', 'abcd-123'], ['nine', 'abcd-1234']]));
        await R.step('editAtNine', async () => {
            const out = {}, name = `ed${t}`, form = await L.openEditUser(app, page, ctx.contextId, name);
            for (const [k, pw] of [['eight', 'abcd-123'], ['nine', 'abcd-1234']]) {
                const was = hash(name);
                await L.twice(form, pw);
                await form.getByRole('button', {name: 'OK', exact: true}).click();
                await sleep(1500);
                await idle(page);
                out[k] = {...await said(page, `edit-${k}`), open: await form.isVisible(), changed: hash(name) !== was};
            }
            return out;
        });
        await R.step('addAtNine', async () => {
            const out = {}, name = `ad${t}`, form = await L.openAddUser(app, page, ctx.contextId);
            for (const [n, v] of Object.entries({'givenName[en]': 'Ada', 'familyName[en]': 'Added', username: name, email: `${name}@mail.test`})) await form.locator(`input[name="${n}"]`).fill(v);
            for (const [k, pw] of [['eight', 'abcd-123'], ['nine', 'abcd-1234']]) {
                await L.twice(form, pw);
                await form.getByRole('button', {name: 'OK', exact: true}).click();
                await sleep(1500);
                await idle(page);
                out[k] = {...await said(page, `add-${k}`), account: sql(app, `select count(*) from users where username = '${name}'`)};
            }
            return out;
        });
        await R.step('registerAtNine', () => register('eight', `rge${t}`, 'abcd-123'));
        // the check on, no local list: the stock install, which asks the service online
        await R.step('online', () => set({min: 6, on: true}));
        await R.step('registerOnline', () => register('online', `rgo${t}`, 'qwerty123456'));
        await R.step('forcedOnline', () => forced(`fo${t}`, [['online', 'qwerty123456']]));
    } finally {
        await R.step('restored', async () => ({saved: await set({min: Number(before.min) || 6, on: before.check === '1'}), before}));
        if (setting('minPasswordLength') !== before.min) sql(app, `update site set min_password_length = ${Number(before.min)}`);
        if (setting('passwordUncompromisedEnabled') !== before.check) sql(app, `update site_settings set setting_value = '${before.check === '1' ? 1 : 0}' where setting_name = 'passwordUncompromisedEnabled'`);
        await close();
    }
}

// ---------------------------------------------------------------------------------------------
async function forcedpage(app) {
    const R = recorder('forcedpage'), t = tag('i23i3f');
    const u = (k, roles) => ({username: `${k}${t}`, givenName: k.toUpperCase(), familyName: 'Forced', roles});
    const reviewer = app.name === 'ops' ? 'author' : 'externalReviewer';
    const ctx = await app.api.createContext({tag: t, users: [u('rv', [reviewer]), u('st', ['author']), u('ub', ['author'])]});
    const flag = (name) => sql(app, `select must_change_password from users where username = '${name}'`);
    const {page, close} = await launch(app);
    await signIn(page, 'admin');
    const other = await launch(app); // the reviewer's other session, open before the flag
    await signIn(other.page, `rv${t}`, {contextPath: ctx.path});
    const alive = async () => { await other.page.goto(app.url(`/index.php/${ctx.path}/en/user/profile`)); await idle(other.page); return rel(other.page.url()); };
    await R.step('flag', async () => {
        const out = {};
        for (const k of ['rv', 'st', 'ub']) {
            const form = await L.openEditUser(app, page, ctx.contextId, `${k}${t}`);
            const box = form.locator('input[name="mustChangePassword"]');
            out[k] = {opensTicked: await box.isChecked()};
            await box.check();
            await form.getByRole('button', {name: 'OK', exact: true}).click();
            await form.waitFor({state: 'hidden', timeout: T});
            out[k].flag = flag(`${k}${t}`);
        }
        out.otherSessionAfterFlag = await alive();
        // opened again on a flagged account, and saved as it opens (A10)
        const form = await L.openEditUser(app, page, ctx.contextId, `ub${t}`);
        out.again = {opensTicked: await form.locator('input[name="mustChangePassword"]').isChecked(), file: (await R.snap(page, 'edit-flagged')).file};
        await form.getByRole('button', {name: 'OK', exact: true}).click();
        await form.waitFor({state: 'hidden', timeout: T});
        out.again.flagAfter = flag(`ub${t}`);
        return out;
    });
    const visit = (key, name, where) => R.step(key, async () => {
        const b = await launch(app), p = b.page, out = {};
        try {
            await p.goto(app.url(where));
            await p.locator('input#username').fill(name);
            await p.locator('input#password').evaluate((el) => el.removeAttribute('maxlength'));
            await p.locator('input#password').fill(name + name);
            await Promise.all([p.waitForNavigation({timeout: T}).catch(() => {}), p.locator('form#login button[type="submit"]').click()]);
            await idle(p);
            const form = () => p.locator('form#loginChangePassword');
            await form().waitFor({timeout: T});
            out.page = {url: rel(p.url()), title: await p.title(), text: flat(await p.locator('main').innerText().catch(() => p.locator('body').innerText()), 700),
                login: await form().locator('input[name="username"]').inputValue(), file: (await R.snap(p, `${key}-page`)).file};
            const send = async (old, one, two) => {
                await L.twice(form(), old, ['oldPassword']);
                await L.twice(form(), one, ['password']);
                await L.twice(form(), two, ['password2']);
                await form().getByRole('button', {name: 'OK', exact: true}).click();
                await sleep(1200);
                await p.waitForLoadState('load').catch(() => {});
                await idle(p).catch(() => {});
            };
            for (const [k, ...a] of [['wrongCurrent', 'not-this-one', FINE, FINE], ['mismatch', name + name, FINE, `${FINE}x`]]) {
                await send(...a);
                out[k] = {reasons: await L.reasons(p.locator('body')), title: await p.title(), file: (await R.snap(p, `${key}-${k}`)).file, flag: flag(name)};
            }
            await send(name + name, FINE, FINE);
            out.done = {url: rel(p.url()), h1: (await p.locator('h1').allInnerTexts()).map((x) => flat(x, 80)), flag: flag(name), file: (await R.snap(p, `${key}-done`)).file};
        } finally { await b.close(); }
        return out;
    });
    await visit('journalLogin', `rv${t}`, `/index.php/${ctx.path}/en/login`);
    await R.step('otherSessionAfterChange', async () => ({url: await alive(), file: (await R.snap(other.page, 'other-session')).file}));
    await visit('siteLogin', `st${t}`, '/index.php/index/en/login');
    await other.close();
    await close();
}

// ---------------------------------------------------------------------------------------------
async function who(app) {
    const R = recorder('who'), t = tag('i23i3w');
    const rows = (page) => page.locator('.manageEmails__listPanel .listPanel__item').count();
    // read-only, the seeded context: one account per permission level
    const accounts = app.name === 'ops' ? ['manager.maya', 'sectioneditor.ana', 'author.alex', 'reader.rosa'] : ['manager.maya', 'editor.diana', 'sectioneditor.ana', 'copyeditor.carla', 'assistant.rita', 'reviewer.julia', 'author.alex', 'reader.rosa'];
    for (const name of [...accounts, null]) await R.step(name || 'signedOut', async () => {
        const b = await launch(app), out = {};
        try {
            if (name) await signIn(b.page, name);
            for (const [k, p] of [['workflow', 'management/settings/workflow'], ['manageEmails', 'management/settings/manageEmails']]) {
                await b.page.goto(app.url(`/index.php/${app.contextPath}/en/${p}`));
                await idle(b.page);
                const s = await R.snap(b.page, `${name || 'signed-out'}-${k}`, {picture: false});
                out[k] = {landed: rel(b.page.url()).replace(/\?.*/, ''), emailsTab: await b.page.locator('#emails-button').count(), rows: await rows(b.page), refused: /The current role does not have access to this operation/.test(JSON.stringify(s.data.text)), file: s.file};
            }
        } finally { await b.close(); }
        return out;
    });
    // Rule 6: an email switched off on the "Emails" tab leaves the list (scratch)
    await R.step('switchedOff', async () => {
        const ctx = await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}]});
        const {page, close} = await launch(app);
        await signIn(page, `mgr${t}`, {contextPath: ctx.path});
        const names = async () => {
            await page.goto(app.url(`/index.php/${ctx.path}/en/management/settings/manageEmails`));
            await idle(page);
            return page.locator('.manageEmails__listPanel .listPanel__item').evaluateAll((els) => els.map((e) => (e.querySelector('.listPanel__itemTitle, h2, h3') || e).textContent.replace(/\s+/g, ' ').trim()));
        };
        const before = await names();
        await page.goto(app.url(`/index.php/${ctx.path}/en/management/settings/workflow`));
        await page.locator('#emails-button').click();
        const p = page.locator('#emails');
        await p.locator('form.pkpForm').waitFor({timeout: T});
        await idle(page);
        await p.locator('input[name="editorialStatsEmail"][value="false"]').check();
        const sent = waitForSave(page, '/contexts/', {timeout: 10_000});
        await p.getByRole('button', {name: 'Save', exact: true}).last().click();
        const r = await sent;
        const after = await names();
        await R.snap(page, 'switched-off');
        await close();
        return {status: r.status(), before: before.length, after: after.length, gone: before.filter((x) => !after.includes(x))};
    });
}

// ---------------------------------------------------------------------------------------------
const ALL = {orcid, indexing, emails, pwseed, password, rest, emailstab, minimum, forcedpage, who};
forEachApp(async (app) => {
    for (const part of PARTS) {
        console.log(`== ${app.name} ${part} ${new Date().toISOString()}`);
        try { await ALL[part](app); } catch (error) { console.log(`[${part}] STOPPED ${error.stack || error}`); process.exitCode = 1; }
    }
});
