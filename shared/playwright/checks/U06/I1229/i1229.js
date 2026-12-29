// U06 on main, incidentals of 2026-12-29 (inc-1229), chunk IK3: what `stable-3_5_0`'s fold of 2026-12-25 found beside
// main's text, driven on `main`. Most of it is driven by the version's own kept scripts, run WITHOUT PKP_E2E_LINE (they
// then take main's page objects):
//   D=lines/stable-3_5_0/shared/playwright/checks/U06-stable-3_5_0
//   $D/K1/k1.js      PART=roles,search,rows,nav,states,lang,logs,settings,change,again
//   $D/K1/steps-line.js   (no PART)
//   $D/K2/k2.js      PART=levels,member,propose,search,disabled,reviewer,unlisted,self,stale,regrant,lang
//   $D/K3/k3.js      PART=form,names,rail,cancelled,decline,landings,readers,orcid,langs
//   $D/K4/k4.js      PART=onsend,landing,others,dates,langs,emails,copy,unlisted,lifetime,drafts
// and here, on a server of the script's own (ownServer), what would change the whole site, PART=… (default all three):
//   site      the site's "Minimum password length" at 8 and what "Create … account" then says; ORCID turned on for the
//             whole site with the journal's own setting off
//   cleanup   A2, Rule 4a: the daily cleanup run while a manager is on the compose step and another on "Enter details";
//             the links of an expired, a declined and a pending invitation before and after
//   days      Settings "Invitation lifetime": `expiration_days` at 7: System Information, a new invitation's deadline
// and on the probe server, PART=tick only (not in the default): the list of steps after "Enter details" is reloaded and a
// new search made: the finished step's number or tick, beside a wizard not reloaded, and the sent invitation
// Run (per app; twice, PROBE_RUN=r1 then r2):
//   PROBE_RUN=r1 PROBE_FEATURE=inc-1229 PROBE_AGENT=ccIK3 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs shared/playwright/checks/U06/I1229/i1229.js
// Facts i1229-<part>-<run>-<app>.json; snapshots <part>-<label>-<run>-<app>.json. Records, asserts nothing.
const path = require('path');
const {forEachApp, launch, signIn, record, idle, tag, sql, cli, drainJobs, ownServer} = require('../../../probe');
const ROOT = path.resolve(__dirname, '../../../../..');
const L = require(path.join(ROOT, 'lines/stable-3_5_0/shared/playwright/checks/U06-stable-3_5_0/K1/lib.js'));
const {T, flat, rel, sleep, snap, access, wiz, dialogOf, open, press, search, fillRow, toCompose, send, mailOf, land, invTable, rowsOf} = L;

const ROLE = {ojs: 'Copyeditor', omp: 'Copyeditor', ops: 'Moderator'};
const OFF = 'Does not appear on the masthead';
const lines = (s) => String(s || '').split('\n').filter(Boolean);
const errors = async (p) => (await p.locator('.pkpFieldError:visible, .pkpFormFieldError:visible').allInnerTexts()).map((x) => flat(x, 200));
const step = (p) => p.locator('h2').filter({hasText: /^\s*STEP/}).first().innerText({timeout: 5000}).then((x) => flat(x, 80)).catch(() => null);
/** An emailed link's address on the server of the script's own. */
const on = (own, link) => link.replace(/^https?:\/\/[^/]+/, own.baseURL);

const PARTS = {
    async site(app, own, F, S, t, seed) {
        const p = await S.page();
        const a = await S.page('admin');
        await signIn(p, `mgr${t}`);
        F.sent = [await send(p, t, {to: `new${t}@mail.test`, given: 'Mina', role: ROLE[app.name], marker: `S1${t}`}), await send(p, t, {to: `mem${t}@mail.test`, role: ROLE[app.name], marker: `S2${t}`})];
        const link = {newcomer: on(own, (await mailOf(app, `new${t}@mail.test`, `S1${t}`)).accept), member: on(own, (await mailOf(app, `mem${t}@mail.test`, `S2${t}`)).accept)};
        await S.step('minimum', async () => {
            const {SiteSettingsPage} = require(path.join(ROOT, 'shared/playwright/pages/SiteSettingsPages.js'));
            await signIn(a, 'admin');
            const site = new SiteSettingsPage(a);
            await site.goto();
            const f = await site.security();
            const o = F.minimum = {opened: await f.minPasswordLength.inputValue()};
            await f.minPasswordLength.fill('8');
            const r = await f.pressSave();
            o.save = r && r.status ? r.status() : r;
            o.stored = sql(own, 'select min_password_length from site').trim();
            await snap(a, 'site-minimum-8');
            const v = await S.page('visitor');
            o.link = await land(v, link.newcomer, 'site-create-at-8');
            o.fieldText = flat(await v.locator('.pkpFormField').filter({has: v.locator('input[name="password"]')}).first().innerText(), 300);
            for (const w of ['Pass5', 'Pass567', 'Pass5678']) {
                await v.locator('input[name="username"]').fill(`new${t}`);
                await v.locator('input[name="password"]').fill(w);
                await v.locator('main input[type="checkbox"]').first().check();
                await v.getByRole('button', {name: 'Save and continue'}).click();
                await sleep(900);
                await idle(v);
                await snap(v, `site-at-8-${w}`);
                o[w] = {step: await step(v), errors: await errors(v)};
            }
        });
        await S.step('siteOrcid', async () => {
            const o = F.siteOrcid = {};
            const look = async (k) => { const v = await S.page(`orcid-${k}`); await land(v, link.newcomer, `site-orcid-${k}-newcomer`); await sleep(800); const n = await step(v); await land(v, link.member, `site-orcid-${k}-member`); await sleep(800); o[k] = {newcomer: n, member: await step(v)}; };
            await look('off');
            sql(own, `delete from site_settings where setting_name like 'orcid%'; insert into site_settings (setting_name, locale, setting_value) values ('orcidEnabled', '', '1'), ('orcidApiType', '', 'publicSandbox'), ('orcidClientId', '', 'APP-0000000000000000'), ('orcidClientSecret', '', '00000000-0000-0000-0000-000000000000')`);
            o.journal = sql(own, `select setting_value from ${app.contextTables.settings} where ${app.contextTables.id} = ${Number(seed.contextId)} and setting_name = 'orcidEnabled'`).trim() || 'no row';
            await look('on');
        });
    },

    async cleanup(app, own, F, S, t) {
        const p = await S.page(), q = await S.page('details'), v = await S.page('visitor');
        await signIn(p, `mgr${t}`);
        await signIn(q, `mgr${t}`);
        const M = {}, to = (k) => `${k}${t}@mail.test`;
        const rows = () => lines(sql(own, `select split_part(email, '${t}', 1), status, expiry_date from invitations where email like '%${t}@mail.test' order by invitation_id`));
        await S.step('arrange', async () => {
            for (const k of ['exp', 'dec', 'pen']) { await send(p, t, {to: to(k), given: 'Nova', role: 'Author', masthead: OFF, marker: `C${k}${t}`}); const m = await mailOf(app, to(k), `C${k}${t}`); M[k] = {accept: on(own, m.accept), decline: on(own, m.decline)}; }
            await v.goto(M.dec.decline);
            await v.getByRole('button', {name: 'Confirm Decline Invitation'}).click();
            await v.waitForURL(/\/login/, {timeout: T, waitUntil: 'commit'});
            await idle(v);
            sql(own, `update invitations set expiry_date = expiry_date - interval '4 days' where email in ('${to('exp')}', '${to('dec')}')`);
            F.linksBefore = {exp: await land(v, M.exp.accept, 'cleanup-exp-before'), dec: await land(v, M.dec.accept, 'cleanup-dec-before')};
            for (const [b, k] of [[p, 'mid'], [q, 'det']]) { await open(b, t); await search(b, to(k)); await fillRow(b, {role: 'Author', masthead: OFF}); await toCompose(b); }
            await press(q, 'Back');
            F.before = rows();
        });
        await S.step('run', async () => {
            const r = cli(own, 'lib/pkp/tools/scheduler.php', ['test', '--name=PKP\\task\\RemoveExpiredInvitations']);
            F.ran = {code: r.code, out: flat(r.stdout), err: flat(r.stderr)};
            F.drained = flat(JSON.stringify(await drainJobs(own)), 200);
            F.after = rows();
        });
        await S.step('midWizard', async () => {
            await p.locator('input[name="subject"]').fill(`Mid${t}`);
            await p.locator('main').getByRole('button', {name: 'Invite user to the role', exact: true}).click();
            await sleep(3500);
            await idle(p);
            const s = await snap(p, 'cleanup-compose-sent');
            F.compose = {dialog: await dialogOf(p), notices: s.notices, step: (await wiz(p)).step, mails: ((await app.mail._search({to: to('mid')})).messages || []).length};
            await q.locator('main').getByRole('button', {name: 'Save And Continue', exact: true}).click();
            await sleep(3500);
            await idle(q);
            const d = await snap(q, 'cleanup-details-continued');
            F.details = {dialog: await dialogOf(q), notices: d.notices, step: (await wiz(q)).step};
        });
        await S.step('links', async () => {
            F.linksAfter = {};
            for (const k of ['exp', 'dec', 'pen']) F.linksAfter[k] = await land(v, M[k].accept, `cleanup-${k}-after`);
            await access(p, t);
            F.table = await rowsOf(invTable(p));
        });
    },

    async tick(app, own, F, S, t) {
        const p = await S.page();
        await signIn(p, `mgr${t}`);
        const list = () => p.locator('.pkpSteps__step').evaluateAll((els) => els.map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim(), icon: e.querySelectorAll('svg').length, button: e.querySelectorAll('button').length})));
        await S.step('plain', async () => {
            await open(p, t);
            await search(p, `ta${t}@mail.test`);
            F.plain = {step: await step(p), list: await list()};
            await snap(p, 'tick-plain');
        });
        await S.step('reloaded', async () => {
            await p.reload();
            await idle(p);
            F.afterReload = {step: await step(p), list: await list()};
            await search(p, `tb${t}@mail.test`);
            F.searchedAgain = {step: await step(p), list: await list()};
            await snap(p, 'tick-after-reload');
            await fillRow(p, {role: ROLE[app.name]});
            await toCompose(p);
            F.onCompose = {step: await step(p), list: await list()};
            await p.locator('main').getByRole('button', {name: 'Invite user to the role', exact: true}).click();
            await p.getByRole('dialog').last().waitFor({timeout: T});
            F.sent = await dialogOf(p);
        });
    },

    async days(app, own, F, S, t) {
        const p = await S.page();
        await signIn(p, 'admin');
        await p.goto('/index.php/index/en/admin/systemInfo');
        await idle(p);
        const s = await snap(p, 'days-system-info');
        F.systemInfo = flat((s.text.main.match(/[^\n]*expiration_days[^\n]*(\n[^\n]*){0,2}/) || [null])[0]);
        F.boxes = await p.locator('main input:not([type="hidden"]), main select, main textarea').count();
        await signIn(p, `mgr${t}`);
        await send(p, t, {to: `day${t}@mail.test`, role: ROLE[app.name], marker: `D${t}`});
        F.stored = sql(own, `select expiry_date - created_at from invitations where email = 'day${t}@mail.test'`);
    },
};

forEachApp(async (app) => {
    const parts = process.env.PART ? process.env.PART.split(',') : Object.keys(PARTS).filter((k) => k !== 'tick');
    for (const part of parts) {
        const t = tag(`ik3${part[0]}`);
        const F = {app: app.name, run: process.env.PROBE_RUN || null, tag: t, errors: {}};
        const open_ = {};
        const seed = await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, {username: `mem${t}`, givenName: 'Mem', familyName: 'Ber', roles: ['author']}]});
        const server = part === 'tick' ? {app, close: async () => {}} : await ownServer(app, part === 'days' ? {config: [['invitations', 'expiration_days', '7']]} : {});
        const own = server.app;
        const S = {
            async page(name = 'manager') { if (!open_[name]) open_[name] = await launch(own); return open_[name].page; },
            async step(name, fn) {
                try { await fn(); } catch (e) {
                    F.errors[name] = flat(e.message || e, 400);
                    console.log(`[${app.name}] ${part}/${name} FAILED: ${F.errors[name]}`);
                    for (const [k, b] of Object.entries(open_)) await snap(b.page, `${part}-failed-${name}-${k}`).catch(() => {});
                }
                record(`i1229-${part}`, F);
            },
        };
        try { await PARTS[part](app, own, F, S, t, seed); } catch (e) { F.errors.top = flat(e.stack || e, 800); console.log(`[${app.name}] ${part} FAILED: ${e.message}`); }
        finally { record(`i1229-${part}`, F); for (const b of Object.values(open_)) await b.close().catch(() => {}); await server.close(); }
        console.log(`[${app.name}] ${part} done, errors: ${Object.keys(F.errors).join(', ') || 'none'}`);
    }
});
