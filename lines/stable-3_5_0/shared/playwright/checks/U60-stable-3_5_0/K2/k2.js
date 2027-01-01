// U60 on stable-3_5_0, claim check, chunk K2: the Site Settings page (who opens it, its tabs, their addresses, the number of
// journals), saving and refusals on "Information", languages, "Information" and "Bulk Emails" and what they change, French.
// Spec: lines/stable-3_5_0/docs/specs/U60-site-settings.md: Purpose, Actors, Fields "Information" and "Bulk Emails", Rules
// 1-5, 13-16 and 23, Settings 7-10, register A7, retired A2, open questions q1-q4 (the texts), q8 and q12, and the
// footnotes they cite. Records only; the reader judges.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U60-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=<part> \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U60-stable-3_5_0/K2/k2.js      (then PROBE_RUN=s2)
//
// PART (one per run; each seeds its own scratch contexts, tag u60vk2, so parts go side by side through bin/par.sh):
//   page     the way in and whether a password is asked again; every tab; each tab reloaded, typed and reached with Back;
//            one account per permission level at the site's address and at a journal's
//   count    two journals, one of them hidden, one journal (public, hidden, made on "Create Journal"), none
//   info     the fields, a tab's own save, every refusal with its line, notice and button, addresses, leaving unsaved
//   texts    "About the Site", "Page Footer" and "Privacy Statement" in no language, English, French, both; Register's consent;
//            the site's About address; the site's statement beside a journal without one
//   contact  the sender of the site's reset and validation emails and the harvesting address, in both languages
//   bulk     the list's boxes and labels in both interfaces; "Notify" gained and lost; leaving unsaved
//   french   the page in French, tab by tab, with the refusals
// No bin/app-lock.sh in front: ../K1/lib.js (copyOf) takes the app's shared lock for the seeding and the copy alone, and
// everything is driven on the kit's ownServer(), whose site record it first puts in its installed state. Helpers: ../K1/lib.js
// and ../../U59-stable-3_5_0/K1/lib.js (Hosted Journals). No file of another run is read.
// Output: facts-<part>-<run>-<app>.json (a step that stopped holds "FAILED"), snapshots <part>-*.
const L = require('../K1/lib.js');
const H = require('../../U59-stable-3_5_0/K1/lib.js');
const {kit, T, sleep, flat, strip, siteTab, readForm, save, land, askReset, mailTo, typeLogin} = L;
const {forEachApp, idle, loc, tag, rawKeys, switchLanguage, signIn} = kit;

const PK = 'publicknowledge';
const SITE = (l = 'en') => `/index.php/index/${l}/admin/settings`;
const box = (field, l = 'en') => `[id="siteInfo-${field}-control-${l}"]`;
const rows = (q, names) => q(`select setting_name || '[' || coalesce(locale, '') || ']=' || coalesce(setting_value, '(null)') from site_settings where setting_name in (${names.map((n) => `'${n}'`).join(', ')}) order by 1`).split('\n').filter(Boolean);
const INFO = ['about', 'contactName', 'contactEmail', 'privacyStatement'];
const bulkRow = (q) => q(`select setting_value from site_settings where setting_name = 'enableBulkEmails'`);

// ── the page's tabs ─────────────────────────────────────────────────────────────────────────────
async function fresh(page, app, address) { await page.goto('about:blank'); await page.goto(app.url(address)); await idle(page); await sleep(500); }
const chosen = (page) => page.evaluate(() => [...document.querySelectorAll('[role="tab"][aria-selected="true"]')].filter((x) => x.getClientRects().length).map((x) => x.innerText.trim()).join(' › '));
const topTabs = (page) => page.evaluate(() => { const l = document.querySelector('main [role="tablist"], [role="tablist"]'); return l ? [...l.querySelectorAll('[role="tab"]')].filter((t) => t.closest('[role="tablist"]') === l).map((t) => ({text: t.innerText.trim(), panel: t.getAttribute('aria-controls')})) : []; });
const top = (page, panel) => page.locator(`[role="tab"][aria-controls="${panel}"]`).first();
const sides = (page, panel) => page.locator(`[role="tabpanel"]#${panel}`).first().locator('[role="tab"]');
/** Every top tab and the side tabs under it, as they read. */
async function readTabs(page) {
    const out = [];
    for (const t of await topTabs(page)) {
        await top(page, t.panel).click(); await sleep(350);
        out.push({top: t.text, panel: t.panel, side: await sides(page, t.panel).evaluateAll((els) => els.filter((x) => x.getClientRects().length).map((x) => x.innerText.trim()))});
    }
    return out;
}

// ── a form's refusal, as it is seen ─────────────────────────────────────────────────────────────
/** The line beside "Save" without what only a screen reader hears, and the errors that are drawn. */
const seen = (panel) => panel.evaluate((p) => {
    const foot = p.querySelector('.pkpFormPage__footer'), c = foot && foot.cloneNode(true);
    if (c) c.querySelectorAll('.-screenReader').forEach((e) => e.remove());
    const txt = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null), on = (e) => !!e.getClientRects().length;
    return {
        foot: txt(c), jump: !!(foot && foot.querySelector('.pkpFormErrors__goTo')),
        errors: [...p.querySelectorAll('.pkpFieldError')].filter(on).map((e) => `${txt(e.closest('.pkpFormField')?.querySelector('.pkpFormFieldLabel, legend'))} > ${txt(e)}`),
        save: [...p.querySelectorAll('button')].filter((b) => /^(Save|Enregistrer)$/.test(b.innerText.trim())).map((b) => (b.disabled ? 'grey' : 'on')).join(),
    };
});
const SAVES = (r) => /\/api\/v1\/site/.test(r.url()) && r.request().method() !== 'GET';
/** "Save" pressed alone: what went out, the answer, what is seen, the page notices. */
async function press(page, ev, panel, snap, name) {
    const btn = panel.getByRole('button', {name: /^(Save|Enregistrer)$/}).first();
    if (await btn.isDisabled()) return {pressed: false, ...(await seen(panel))};
    const from = ev.saves.length, answer = page.waitForResponse(SAVES, {timeout: 5000}).catch(() => null);
    await btn.click();
    const r = await answer;
    if (r && r.status() < 300) await panel.locator('.pkpFormPage__status').filter({hasText: /^\s*(Saved|Enregistré|Sauvegardé)\s*$/}).first().waitFor({timeout: 6000}).catch(() => {});
    if (!r || r.status() >= 300) await sleep(700); // "Saving" fades out
    const now = await seen(panel), s = await snap(page, name);
    return {sent: ev.saves.slice(from), status: r ? r.status() : null, answer: r && r.status() >= 400 ? flat(await r.text().catch(() => ''), 400) : undefined, ...now, notices: s.notices, dialogs: ev.dialogs.splice(0)};
}

// ── the formatted boxes ─────────────────────────────────────────────────────────────────────────
const edId = (field, l, form = 'siteInfo') => `${form}-${field}-control-${l}`;
async function rich(page, id, text, {bold} = {}) {
    await page.waitForFunction((i) => { const e = window.tinymce && window.tinymce.get(i); return !!(e && e.initialized); }, id, {timeout: T});
    await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click();
    await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Delete');
    if (bold) await page.locator(`.pkpFormField:has([id="${id}"]) button[aria-label="Bold"], .pkpFormField:has([id="${id}"]) button[title="Bold"]`).first().click();
    if (text) await page.keyboard.type(text);
    await sleep(400);
    return richValue(page, id);
}
const richValue = (page, id) => page.waitForFunction((i) => { const e = window.tinymce && window.tinymce.get(i); return !!(e && e.initialized); }, id, {timeout: T}).then(() => page.evaluate((i) => window.tinymce.get(i).getContent(), id)).catch(() => null);
const openFrench = async (page, panel, probe) => { if (!(await panel.locator(probe).first().isVisible().catch(() => false))) { await panel.locator('.pkpFormLocales button').filter({hasText: /^(French|English|français|anglais)/i}).first().click(); await sleep(500); } };

/** "Administration › Hosted …" › "Remove" › "OK". */
async function removeJournal(page, app, id, snap, name) {
    await H.landList(page, app);
    const {ctl} = await H.openRow(page, id);
    await ctl.getByRole('link', {name: 'Remove', exact: true}).click();
    const d = page.getByRole('dialog').last(), ok = d.getByRole('button', {name: 'OK', exact: true});
    await ok.waitFor({timeout: T}); await snap(page, name);
    await ok.click(); await sleep(1500); await idle(page); await H.settleList(page);
}

const PARTS = {
    // ─────────────────────────────────────────────────────────────────────────────────────────
    async page(fleet) {
        const t = tag('u60vk2p'), OPS = fleet.name === 'ops', u = (k) => `${t}${k}`;
        const level = {mg: 'manager', se: 'sectionEditor', ...(OPS ? {} : {ed: 'editor', as: 'copyeditor', rv: 'externalReviewer'}), eb: 'editorialBoardMember', ...(fleet.name === 'ojs' ? {sm: 'subscriptionManager'} : {}), au: 'author', rd: 'reader'};
        const {app, q, own} = await L.copyOf(fleet, async (api) => api.createContext({tag: t, context: {name: `Page ${t}`}, users: Object.entries(level).map(([k, r]) => ({username: u(k), roles: [r]}))}));
        const B = L.bench(app, 'page'), {step, snap, open, visitor} = B;
        try {
            const {page, ev} = await open('admin');
            const asks = (p) => p.locator('input[type="password"]').count();
            await step('wayIn', async () => {
                const out = {};
                await fresh(page, app, `/index.php/${t}/en/submissions`); await snap(page, 'way-dashboard');
                const link = page.getByRole('link', {name: 'Administration', exact: true}).first();
                out.links = await page.getByRole('link', {name: 'Administration', exact: true}).count(); await link.click(); await page.waitForLoadState('load'); await idle(page);
                const s = await snap(page, 'way-admin'); out.admin = {url: strip(page.url()), title: s.title, passwordBoxes: await asks(page), main: flat(s.text.main, 900)};
                const ss = page.locator('main').getByRole('link', {name: 'Site Settings', exact: true}); await loc(page, 'Administration: "Site Settings"', ss); await ss.click(); await page.waitForLoadState('load'); await idle(page);
                const s2 = await snap(page, 'way-settings'); out.settings = {url: strip(page.url()), title: s2.title, h1: flat(await page.locator('h1').first().innerText()), passwordBoxes: await asks(page), crumbs: flat(await page.locator('nav.app__breadcrumbs').first().innerText().catch(() => null))};
                const p = await siteTab(page, app, 'info'); out.save = await press(page, ev, p, snap, 'way-saved'); out.afterSave = {url: strip(page.url()), passwordBoxes: await asks(page)};
                out.confirm = await land(page, app, '/index.php/index/en/admin/confirmAccess', 'way-confirm', snap); return out;
            });
            await step('tabs', async () => { await fresh(page, app, SITE()); await snap(page, 'tabs'); return readTabs(page); });
            await step('addresses', async () => {
                const out = []; await fresh(page, app, SITE()); const all = await readTabs(page);
                for (const x of all) for (let i = -1; i < x.side.length; i++) {
                    await fresh(page, app, SITE()); await top(page, x.panel).click(); await sleep(300);
                    if (i >= 0) { await sides(page, x.panel).nth(i).click(); await sleep(400); }
                    const url = strip(page.url()), before = await chosen(page);
                    await page.reload(); await idle(page); await sleep(700); const reload = await chosen(page);
                    await fresh(page, app, '/index.php/index/en/admin'); await page.goto(app.url(url)); await idle(page); await sleep(700);
                    out.push({tab: `${x.top}${i >= 0 ? ` › ${x.side[i]}` : ''}`, url: url.replace(/.*#/, '#'), before, reload, typed: await chosen(page)});
                }
                return out;
            });
            await step('typedForms', async () => { const out = {}; for (const h of ['setup/settings', 'setup/info', 'setup/bulkEmails', 'appearance/theme', 'appearance/setup', 'announcements/announcement-items', 'plugins/pluginGallery', 'nosuch']) { await fresh(page, app, `${SITE()}#${h}`); out[h] = await chosen(page); } return out; });
            await step('back', async () => { // arrived by links, left by a link, Back
                const out = {}, arrive = async () => { await fresh(page, app, '/index.php/index/en/admin'); await page.locator('main').getByRole('link', {name: 'Site Settings', exact: true}).click(); await page.waitForLoadState('load'); await idle(page); await sleep(300); };
                for (const [k, panel, i] of [['Information', 'setup', 1], ['Theme', 'appearance', 0], ['Appearance › Setup', 'appearance', 1], ['Announcements', 'announcements', 1], ['Plugin Gallery', 'plugins', 1]]) {
                    await arrive(); await top(page, panel).click(); await sleep(300); await sides(page, panel).nth(i).click(); await sleep(500); const before = await chosen(page);
                    await page.locator('nav.app__breadcrumbs a').first().click(); await page.waitForLoadState('load'); await idle(page); const away = strip(page.url());
                    await page.goBack(); await idle(page); await sleep(900); out[k] = {before, away, url: strip(page.url()), back: await chosen(page)}; if (k === 'Appearance › Setup') await snap(page, 'back-setup');
                }
                await arrive(); const walk = []; for (const [panel, i] of [['setup', 1], ['appearance', null], ['appearance', 1], ['announcements', null], ['announcements', 1]]) { if (i === null) await top(page, panel).click(); else await sides(page, panel).nth(i).click(); await sleep(500); walk.push([await chosen(page), strip(page.url()).replace(/.*#/, '#')]); }
                const backs = []; for (let i = 0; i < 6; i++) { await page.goBack(); await idle(page); await sleep(700); backs.push([await chosen(page), strip(page.url())]); if (!/admin\/settings/.test(page.url())) break; }
                out.withinPage = {walk, backs};
                await arrive(); await top(page, 'setup').click(); await page.locator('#info-button').first().click(); await sleep(300); await top(page, 'announcements').click(); await sleep(300); await top(page, 'setup').click(); await sleep(400); // back on "Site Setup" from another top tab
                const ret = {shown: await chosen(page), url: strip(page.url()).replace(/.*#/, '#')}; await page.reload(); await idle(page); await sleep(700); out.returned = {...ret, reload: await chosen(page)}; return out;
            });
            await step('journalPages', async () => { // the same reload on a journal's Settings pages
                const out = {}; for (const pg of ['website', 'context', 'workflow']) { await fresh(page, app, `/index.php/${t}/en/management/settings/${pg}`); const all = await topTabs(page); const r = []; for (const x of all.slice(0, 2)) { await top(page, x.panel).click(); await sleep(300); if ((await sides(page, x.panel).count()) > 1) { await sides(page, x.panel).nth(1).click(); await sleep(400); } const before = await chosen(page), url = strip(page.url()).replace(/.*#/, '#'); await page.reload(); await idle(page); await sleep(700); r.push({before, url, reload: await chosen(page)}); } out[pg] = r; } return out;
            });
            const PLACES = {site: SITE(), siteNoLanguage: '/index.php/index/admin/settings', siteAdmin: '/index.php/index/en/admin', journal: `/index.php/${t}/en/admin/settings`, journalAdmin: `/index.php/${t}/en/admin`, seeded: `/index.php/${PK}/en/admin/settings`};
            const see = async (p, name) => { const out = {}; for (const [k, a] of Object.entries(PLACES)) { const r = await land(p, app, a, `who-${name}-${k}`, snap); out[k] = `${r.status} ${r.url} | ${r.login ? 'the Login page' : flat(await p.locator('main, .pkp_structure_main').first().innerText().catch(() => ''), 130)}`; } return out; };
            await step('admin', () => see(page, 'admin'));
            await step('adminWithoutRole', async () => { const n = q(`delete from user_user_groups where user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = (select ${app.contextTables.id} from ${app.contextTables.table} where path = '${t}')) returning user_group_id`); return {rolesEnded: n.split('\n').length, ...(await see(page, 'admin-norole'))}; });
            for (const [k, r] of Object.entries(level)) await step(`level ${r}`, () => visitor(u(k), async (p) => {
                const dash = await land(p, app, `/index.php/${t}/en/${r === 'reader' ? 'user/profile' : 'submissions'}`, `who-${r}-home`, snap); const links = await p.getByRole('link', {name: /Administration|Site Settings/}).count();
                return {home: dash.url, adminLinks: links, ...(await see(p, r))};
            }, {ctx: t}));
            await step('signedOut', () => visitor(null, async (p) => {
                const out = await see(p, 'signedout');
                await p.goto(app.url(SITE())); await idle(p); await typeLogin(p, 'admin', 'admin'); await sleep(300); out.adminSignsInThere = {url: strip(p.url()), h1: flat(await p.locator('h1').first().innerText().catch(() => null))}; return out;
            }));
            await step('signedOutManager', () => visitor(null, async (p) => { await p.goto(app.url(SITE())); await idle(p); await typeLogin(p, u('mg'), `${u('mg')}${u('mg')}`); await snap(p, 'manager-from-login'); return {url: strip(p.url()), text: flat(await p.locator('main, .pkp_structure_main').first().innerText().catch(() => ''), 130)}; }));
            await step('reauthServer', async () => { // the fleet's second server, with a password timeout configured
                const origin = fleet.variant('reauth'); const b = await open(null, {on: fleet}); await signIn(b.page, 'admin', {origin}); await b.page.goto(`${origin}/index.php/index/en/admin`); await idle(b.page); const out = {admin: strip(b.page.url()), boxes: await asks(b.page)};
                await b.page.locator('main').getByRole('link', {name: 'Site Settings', exact: true}).click(); await b.page.waitForLoadState('load'); await idle(b.page); await snap(b.page, 'reauth'); out.settings = {url: strip(b.page.url()), h1: flat(await b.page.locator('h1').first().innerText()), boxes: await asks(b.page)}; await b.done(); return out;
            });
        } finally { await B.closeAll(); own.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async count(fleet) {
        const t = tag('u60vk2n'), {table, id: ID} = fleet.contextTables;
        const {app, q, own} = await L.copyOf(fleet, async (api) => api.createContext({tag: t, context: {name: `Second ${t}`, acronym: 'K2S', country: 'CA'}}));
        const B = L.bench(app, 'count'), {step, snap, open, visitor} = B;
        q(`truncate submissions cascade; delete from ${table} where path not in ('${t}', '${PK}')`);
        q(`update ${table} set enabled = 1`);
        const idOf = (p) => q(`select ${ID} from ${table} where path = '${p}'`);
        const list = () => q(`select path || ' ' || case when enabled = 1 then 'public' else 'hidden' end from ${table} order by 1`);
        try {
            const {page, ev} = await open('admin'); const lev = H.watch(page);
            const look = async (name, {each = false} = {}) => {
                const out = {journals: list().split('\n').filter(Boolean)};
                await fresh(page, app, '/index.php/index/en/admin'); out.adminPage = flat(await page.locator('main').innerText(), 500);
                await page.locator('main').getByRole('link', {name: 'Site Settings', exact: true}).click(); await page.waitForLoadState('load'); await idle(page); await sleep(400);
                const s = await snap(page, name); out.h1 = flat(await page.locator('h1').first().innerText()); out.opens = await chosen(page); out.notices = s.notices;
                out.tabs = (await readTabs(page)).map((x) => `${x.top}: ${x.side.join(', ')}`);
                out.fields = {siteName: await page.locator('[id^="siteConfig-title-control"]').count(), redirect: await page.locator('#siteConfig-redirectContextId-control').count(), minimum: await page.locator('#siteConfig-minPasswordLength-control').count(), contact: await page.locator('[id^="siteInfo-contactName-control"]').count(), footer: await page.locator('[id^="siteAppearance-pageFooter"]').count()};
                out.boxes = await page.locator('input[name="enableBulkEmails"]').evaluateAll((els) => els.map((e) => e.closest('label').innerText.trim()));
                if (each) {
                    out.sides = {}; for (const el of await sides(page, 'setup').evaluateAll((els) => els.map((e) => e.getAttribute('aria-controls')))) { await fresh(page, app, `${SITE()}#${el}`); const at = await chosen(page); await page.reload(); await idle(page); await sleep(500); const x = await snap(page, `${name}-${el}`); out.sides[el] = {at, reload: await chosen(page), text: flat(await page.locator(`[role="tabpanel"]#${el}`).first().innerText().catch(() => ''), 260), notices: x.notices}; }
                    out.hiddenTyped = {}; for (const h of ['settings', 'info', 'nav', 'highlights', 'appearance', 'announcements', 'plugins']) { await fresh(page, app, `${SITE()}#${h}`); out.hiddenTyped[h] = await chosen(page); }
                }
                return out;
            };
            const bulkSave = async (name) => { await fresh(page, app, `${SITE()}#bulkEmails`); const p = page.locator('[role="tabpanel"]#bulkEmails').first(); const b = p.locator('input[name="enableBulkEmails"]').first(); if (await b.count()) await b.click(); const r = await press(page, ev, p, snap, name); const stored = bulkRow(q); if (await b.count()) { await b.click(); await press(page, ev, p, snap, `${name}-back`); } return {r, stored, after: bulkRow(q)}; };
            const hide = async (p, name) => { const cf = await H.openEdit(page, app, idOf(p)); if (!(await cf.locator('select[name="country"]').inputValue())) await H.pickCountry(cf); await H.box(cf, 'enabled', 'true').uncheck(); const r = await H.pressSave(page, cf, lev, snap, name); return {status: r.status, errors: r.errors}; };
            await step('two', () => look('two'));
            await step('twoOneHidden', async () => ({hide: await hide(t, 'hide-second'), ...(await look('two-hidden'))}));
            await step('bothHidden', async () => ({hide: await hide(PK, 'hide-first'), ...(await look('both-hidden'))}));
            await step('oneHidden', async () => { await removeJournal(page, app, idOf(t), snap, 'remove-second'); return look('one-hidden', {each: true}); });
            await step('onePublic', async () => { q(`update ${table} set enabled = 1`); const r = await look('one-public', {each: true}); r.bulk = await bulkSave('one-bulk'); r.home = await visitor(null, (p) => land(p, app, '/index.php/index/en', 'one-home', snap)); return r; });
            await step('none', async () => { await removeJournal(page, app, idOf(PK), snap, 'remove-first'); const r = await look('none'); r.bulkPanel = await (async () => { await fresh(page, app, `${SITE()}#bulkEmails`); const s = await snap(page, 'none-bulk'); return flat(s.text.main, 900); })(); r.bulk = await bulkSave('none-bulk-saved'); r.home = await visitor(null, async (p) => ({...(await land(p, app, '/index.php/index/en', 'none-home', snap)), text: flat(await p.locator('.page_index_site').innerText().catch(() => null), 200)})); return r; });
            const make = async (k) => { const cf = await H.openCreate(page, app); await H.fill(page, cf, {path: `${t}${k}`, name: `Made ${k} ${t}`, acronym: 'MK', contactName: 'Made Contact', contactEmail: `${t}${k}@mail.test`, country: 'Canada', langs: ['en'], primary: 'en', enabled: true}); const r = await H.pressSave(page, cf, lev, snap, `made-${k}`); return {status: r.status, url: r.url, errors: r.errors}; };
            await step('oneMade', async () => ({made: await make('a'), ...(await look('one-made'))}));
            await step('twoMade', async () => ({made: await make('b'), ...(await look('two-made'))}));
        } finally { await B.closeAll(); own.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async info(fleet) {
        const t = tag('u60vk2i');
        const {app, q, own} = await L.copyOf(fleet, async (api) => api.createContext({tag: t, context: {name: `Info ${t}`}, users: ['r0', 'r1', 'r2', 'r3', 'r4', 'r5'].map((k) => ({username: `${t}${k}`, roles: ['reader']}))}));
        const B = L.bench(app, 'info'), {step, snap, open, visitor} = B;
        const db = () => rows(q, INFO);
        try {
            const {page, ev} = await open('admin');
            const tab = () => siteTab(page, app, 'info');
            const values = async (p) => Object.fromEntries(await Promise.all(['contactName', 'contactEmail'].flatMap((f) => ['en', 'fr_CA'].map(async (l) => [`${f} ${l}`, await p.locator(box(f, l)).inputValue().catch(() => null)]))));
            const jump = async (p) => { const b = p.locator('.pkpFormErrors__goTo'); await page.evaluate(() => { const m = document.scrollingElement; m.scrollTop = m.scrollHeight; }); await b.click(); await sleep(900); return page.evaluate(() => ({focus: document.activeElement.id || document.activeElement.className || document.activeElement.tagName, drawnFields: [...document.querySelectorAll('#info .pkpFormField')].filter((f) => f.getClientRects().length).map((f) => `${(f.querySelector('.pkpFormFieldLabel') || f).innerText.replace(/\s+/g, ' ').trim().slice(0, 60)} @${Math.round(f.getBoundingClientRect().top)}`)})); };
            await step('fields', async () => {
                const p = await tab(); await snap(page, 'fresh'); const english = await readForm(p); await openFrench(page, p, box('contactName', 'fr_CA')); await snap(page, 'fresh-french'); const both = await readForm(p);
                for (const [k, s] of [['"Name of principal contact"', box('contactName')], ['"Email of principal contact"', box('contactEmail')], ['the language button', '.pkpFormLocales button']]) await loc(page, `Site Setup › Information: ${k}`, p.locator(s));
                return {db: db(), english, both: both.fields.map((f) => f.label), values: await values(p), toolbar: await p.locator('.tox-tinymce').first().locator('button').evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label') || b.getAttribute('title') || b.innerText)), languages: await p.locator('.pkpFormLocales').innerText()};
            });
            await step('ownFieldsOnly', async () => {
                const p = await siteTab(page, app, 'settings'); await p.locator(L.MIN).fill('9'); await page.locator('#info-button').first().click(); const i = page.locator('[role="tabpanel"]#info').first(); await i.locator(box('contactName')).fill('K2 Own Tab');
                const r = await press(page, ev, i, snap, 'own-saved'); const place = await i.evaluate((e) => { const s = e.querySelector('.pkpFormPage__status'), b = [...e.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Save'); return s && b ? {saved: [Math.round(s.getBoundingClientRect().left), Math.round(s.getBoundingClientRect().top)], button: [Math.round(b.getBoundingClientRect().left), Math.round(b.getBoundingClientRect().top)]} : null; });
                await sleep(6500); const later = await seen(i); await page.locator('#settings-button').first().click(); const other = await p.locator(L.MIN).inputValue(); const min = q('select min_password_length from site');
                const s2 = await siteTab(page, app, 'settings'); return {r, place, later, settingsBoxAfter: other, minimumStored: min, minimumAfterReload: await s2.locator(L.MIN).inputValue(), db: db()};
            });
            await step('badEmail', async () => {
                const out = {}; let p = await tab(); await rich(page, edId('about', 'en'), 'K2 refused about'); await p.locator(box('contactName')).fill('K2 Refused'); await p.locator(box('contactEmail')).fill('not-an-address');
                out.r = await press(page, ev, p, snap, 'bad-email'); out.db = db(); out.jump = await jump(p);
                await p.locator(box('contactName')).fill('K2 Refused again'); out.anotherFieldChanged = await seen(p);
                await p.locator(box('contactEmail')).fill('still-not-an-address'); out.flaggedFieldChanged = await seen(p); out.again = await press(page, ev, p, snap, 'bad-email-again');
                out.samePage = {...(await values(p)), about: await richValue(page, edId('about', 'en'))};
                p = await tab(); out.reload = {...(await values(p)), about: await richValue(page, edId('about', 'en')), ...(await seen(p))}; return out;
            });
            await step('bothEmpty', async () => {
                const out = {}; let p = await tab(); await p.locator(box('contactName')).fill(''); await p.locator(box('contactEmail')).fill(''); out.beforePress = await seen(p);
                out.r = await press(page, ev, p, snap, 'both-empty'); out.jump1 = await jump(p); await snap(page, 'both-empty-jumped'); out.jump2 = await jump(p); out.db = db();
                await p.locator(box('contactName')).fill('K2 Filled'); out.oneChanged = await seen(p); await p.locator(box('contactEmail')).fill('k2filled@mail.test'); out.bothChanged = await seen(p);
                p = await tab(); out.reload = await values(p); return out;
            });
            await step('oneEmpty', async () => { const out = {}; for (const f of ['contactName', 'contactEmail']) { const p = await tab(); await p.locator(box(f)).fill(''); out[f] = await press(page, ev, p, snap, `empty-${f}`); } out.db = db(); return out; });
            await step('emptyNameBadEmail', async () => { const p = await tab(); await p.locator(box('contactName')).fill(''); await p.locator(box('contactEmail')).fill('not-an-address'); const out = {first: await press(page, ev, p, snap, 'mixed-1')}; await p.locator(box('contactName')).fill('K2 Mixed'); out.nameBack = await seen(p); out.second = await press(page, ev, p, snap, 'mixed-2'); out.db = db(); return out; });
            await step('frenchAlone', async () => { const out = {}; for (const f of ['contactName', 'contactEmail']) { const p = await tab(); await openFrench(page, p, box(f, 'fr_CA')); await p.locator(box(f)).fill(''); await p.locator(box(f, 'fr_CA')).fill(f === 'contactName' ? 'Le contact' : 'fr@mail.test'); out[f] = await press(page, ev, p, snap, `french-alone-${f}`); } out.db = db(); return out; });
            await step('badFrench', async () => {
                const out = {}; let p = await tab(); await openFrench(page, p, box('contactEmail', 'fr_CA')); await p.locator(box('contactEmail', 'fr_CA')).fill('pas-une-adresse');
                out.open = await press(page, ev, p, snap, 'bad-french'); await p.locator(box('contactEmail')).fill('not-an-address'); await p.locator(box('contactEmail', 'fr_CA')).fill('toujours-pas'); out.both = await press(page, ev, p, snap, 'bad-both');
                p = await tab(); await openFrench(page, p, box('contactEmail', 'fr_CA')); await p.locator(box('contactEmail', 'fr_CA')).fill('pas-une-adresse'); await p.locator('.pkpFormLocales button').first().click(); await sleep(500); out.closed = await p.locator(box('contactEmail', 'fr_CA')).isVisible().catch(() => false);
                out.hidden = await press(page, ev, p, snap, 'bad-french-hidden'); if (out.hidden.jump) { out.jump = await jump(p); out.afterJump = {frenchShown: await p.locator(box('contactEmail', 'fr_CA')).isVisible(), ...(await seen(p))}; await snap(page, 'bad-french-jumped'); } out.db = db(); return out;
            });
            await step('shapes', async () => {
                const out = {}; for (const [f, v] of [['contactEmail', 'admin@localhost'], ['contactEmail', 'a@b'], ['contactEmail', ' padded@mail.test '], ['contactEmail', 'Name <x@mail.test>'], ['contactEmail', 'one@mail.test, two@mail.test'], ['contactEmail', 'élan@mail.test'], ['contactEmail', '   '], ['contactName', '   '], ['contactName', 'K2 Women\'s "Arts" & <b>Letters</b>'], ['contactName', 'x'.repeat(300)]]) {
                    let p = await tab(); await p.locator(box(f)).fill(v); const r = await press(page, ev, p, snap, `shape-${Object.keys(out).length}`); p = await tab(); out[`${f} "${v.slice(0, 50)}"`] = {status: r.status, foot: r.foot, errors: r.errors, notices: r.notices, db: db().filter((x) => x.startsWith(`${f}[en]`)).map((x) => x.slice(0, 90)), reload: (await p.locator(box(f)).inputValue()).slice(0, 60)};
                    if (!(await p.locator(box(f)).inputValue()).trim()) { await p.locator(box(f)).fill(f === 'contactName' ? 'K2 Name' : 'k2@mail.test'); await press(page, ev, p, snap, 'shape-back'); }
                }
                return out;
            });
            await step('spaces', async () => { // spaces alone in each required box, and what the site's emails then do
                const out = {}, reset = (k, where) => visitor(null, async (v, e) => { const r = await askReset(v, app, `${t}${k}@mail.test`, where); await snap(v, `spaces-reset-${k}`); const m = await mailTo(app, `${t}${k}@mail.test`, r.since, 6000); return {status: r.status, url: r.url, text: flat(r.text, 160), mail: m && {from: m.from, subject: m.subject}, refused: e.bad}; });
                const put = async (f, v, name) => { const p = await tab(); await p.locator(box(f)).fill(v); const r = await press(page, ev, p, snap, name); return {sent: r.sent.length, status: r.status, foot: r.foot, errors: r.errors, db: db()}; };
                out.control = await reset('r0', 'index'); out.name = await put('contactName', '   ', 'spaces-name'); out.nameReset = await reset('r1', 'index'); out.nameBack = await put('contactName', 'K2 Name', 'spaces-name-back');
                out.email = await put('contactEmail', '   ', 'spaces-email'); { const p = await tab(); await snap(page, 'spaces-email-reload'); out.emailBox = await p.locator(box('contactEmail')).inputValue(); } out.emailResetSite = await reset('r2', 'index'); out.emailResetJournal = await reset('r3', t);
                out.emailBack = await put('contactEmail', 'k2@mail.test', 'spaces-email-back'); out.resetAfter = await reset('r4', 'index');
                const p = await siteTab(page, app, 'settings'); await p.locator(L.TITLE).fill('   '); const r = await press(page, ev, p, snap, 'spaces-site-name'); out.siteName = {sent: r.sent.length, status: r.status, foot: r.foot, errors: r.errors, db: rows(q, ['title'])}; return out;
            });
            await step('frenchEmptied', async () => { const out = {}; let p = await tab(); await p.locator(box('contactName')).fill('K2 English'); await openFrench(page, p, box('contactName', 'fr_CA')); await p.locator(box('contactName', 'fr_CA')).fill(''); out.r = await press(page, ev, p, snap, 'french-emptied'); out.db = db(); p = await tab(); out.reload = await values(p); return out; });
            await step('unsaved', async () => {
                const out = {}; ev.dialogs.splice(0); const read = async (p) => `${await p.locator(box('contactName')).inputValue()} | ${await richValue(page, edId('about', 'en'))}`; const type = async (caret) => { const p = await tab(); await rich(page, edId('about', 'en'), 'K2 unsaved about'); await p.locator(box('contactName')).fill(''); await p.locator(box('contactName')).click(); await page.keyboard.type('K2 unsaved'); if (caret === 'out') await p.locator(box('contactName')).blur(); return p; };
                for (const caret of ['in', 'out']) {
                    const r = {}; let p = await type(caret); await page.locator('#bulkEmails-button').first().click(); await sleep(400); await page.locator('#info-button').first().click(); await sleep(400); r.sideTab = await read(p);
                    await page.locator('#announcements-button').first().click(); await sleep(400); await page.locator('#setup-button').first().click(); await sleep(400); r.topTab = [await chosen(page), await read(p)];
                    await page.reload(); await idle(page); await sleep(800); r.reload = [await chosen(page), await read(page.locator('[role="tabpanel"]#info').first())];
                    await type(caret); await page.locator('nav.app__breadcrumbs a').first().click(); await page.waitForLoadState('load'); await idle(page); r.left = strip(page.url());
                    await page.goBack(); await idle(page); await sleep(900); r.back = [await chosen(page), await read(page.locator('[role="tabpanel"]#info').first())];
                    await type(caret); await page.locator('nav.app__breadcrumbs a').first().click(); await page.waitForLoadState('load'); await idle(page); await page.locator('main').getByRole('link', {name: 'Site Settings', exact: true}).click(); await page.waitForLoadState('load'); await idle(page); await page.locator('#info-button').first().click(); await sleep(600); r.byLink = await read(page.locator('[role="tabpanel"]#info').first()); r.dialogs = ev.dialogs.splice(0); out[`caret ${caret}`] = r;
                }
                out.db = db(); return out;
            });
        } finally { await B.closeAll(); own.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async texts(fleet) {
        const t = tag('u60vk2t'), u = (k) => `${t}${k}`;
        const {S, app, q, own} = await L.copyOf(fleet, async (api) => api.createContext({tag: t, context: {name: `Texts ${t}`, supportedLocales: ['en', 'fr_CA']}, users: [{username: u('mg'), roles: ['manager']}, {username: u('au'), roles: ['author']}, {username: u('rd'), roles: ['reader']}]}));
        const B = L.bench(app, 'texts'), {step, snap, open, visitor} = B, {settings: CS, id: ID} = app.contextTables;
        q(`delete from site_settings where setting_name = 'styleSheet'`);
        try {
            const {page, ev} = await open('admin');
            const consent = async (p) => ({boxes: await p.locator('input[name="privacyConsent[0]"]').evaluateAll((els) => els.map((e) => ({text: e.closest('label').innerText.replace(/\s+/g, ' ').trim(), links: [...e.closest('label').querySelectorAll('a')].map((a) => `${a.innerText.trim()} → ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`)}))), all: await p.locator('input[name^="privacyConsent"]').count()});
            /** The site's public pages in both languages, as `who` sees them. */
            const pages = (k, who = null) => visitor(who, async (p) => {
                const out = {};
                for (const l of ['en', 'fr_CA']) {
                    const r = out[l] = {}; const h = await land(p, app, `/index.php/index/${l}`, `${k}-home-${l}`, snap);
                    r.home = {status: h.status, about: await p.locator('.about_site').evaluateAll((els) => els.map((e) => e.innerHTML.replace(/\s+/g, ' ').trim())), order: await p.locator('.page_index_site').evaluate((e) => [...e.children].map((c) => c.className || c.tagName)).catch(() => null)};
                    const foot = () => p.locator('.pkp_footer_content').allInnerTexts().then((x) => x.map((y) => flat(y, 200))); r.homeFooter = await foot();
                    const v = await land(p, app, `/index.php/index/${l}/about/privacy`, `${k}-privacy-${l}`, snap); r.privacy = {status: v.status, h1: v.h1, body: v.status === 200 ? flat(await p.locator('.page_privacy, .pkp_structure_main').first().innerText().catch(() => ''), 300) : undefined};
                    if (!who) { await land(p, app, `/index.php/index/${l}/login`, `${k}-login-${l}`, snap); r.loginFooter = await foot(); await land(p, app, `/index.php/index/${l}/user/register`, `${k}-register-${l}`, snap); r.register = await consent(p); }
                }
                return out;
            });
            const put = async (en, fr, name, {bold} = {}) => {
                const out = {}; let p = await siteTab(page, app, 'info'); await openFrench(page, p, box('contactName', 'fr_CA'));
                for (const [f, w] of [['about', 'about'], ['privacyStatement', 'privacy']]) { out[`${f} en`] = await rich(page, edId(f, 'en'), en && `K2 ${en} ${w}`, {bold: bold && en}); out[`${f} fr`] = await rich(page, edId(f, 'fr_CA'), fr && `K2 ${fr} ${w}`); }
                out.save = await press(page, ev, p, snap, `${name}-info`); out.samePage = [await richValue(page, edId('about', 'en')), await richValue(page, edId('about', 'fr_CA'))]; p = await siteTab(page, app, 'info'); out.reload = [await richValue(page, edId('about', 'en')), await richValue(page, edId('about', 'fr_CA'))];
                await page.goto('about:blank'); await page.goto(app.url(SITE())); await idle(page); await top(page, 'appearance').click(); await sleep(300); await sides(page, 'appearance').nth(1).click(); await sleep(400);
                const sp = page.locator('.pkpForm, form').filter({has: page.locator('[id="siteAppearance-pageFooter-control-en"]')}).first(); await openFrench(page, sp, '[id="siteAppearance-pageFooter-control-fr_CA_ifr"]');
                await rich(page, edId('pageFooter', 'en', 'siteAppearance'), en && `K2 ${en} footer`); await rich(page, edId('pageFooter', 'fr_CA', 'siteAppearance'), fr && `K2 ${fr} footer`); out.footer = await press(page, ev, sp, snap, `${name}-footer`); out.db = rows(q, ['about', 'privacyStatement', 'pageFooter']); return out;
            };
            await step('installed', () => pages('installed'));
            await step('aboutAddress', async () => { const out = {}; for (const [k, who] of Object.entries({'signed out': null, admin: 'admin', manager: u('mg'), author: u('au'), reader: u('rd')})) out[k] = await visitor(who, async (p) => { const r = await land(p, app, '/index.php/index/en/about', `about-${k.replace(' ', '')}`, snap); return {url: r.url, status: r.status, login: r.login, text: flat(await p.locator('.pkp_structure_main, main').first().innerText().catch(() => ''), 200), ...(k === 'signed out' ? {after: await (async () => { await typeLogin(p, 'admin', 'admin'); return strip(p.url()); })()} : {})}; }, who && who !== 'admin' ? {ctx: t} : {}); return out; });
            await step('english', async () => ({put: await put('English', '', 'english', {bold: true}), visitor: await pages('english'), reader: await pages('english-reader', u('rd')), admin: await pages('english-admin', 'admin')}));
            await step('registerAsked', () => visitor(null, async (p) => { // the box left alone, its link, then ticked
                const out = {}, nm = u(`r${Date.now() % 1000}`), fillIn = async () => { await p.goto(app.url('/index.php/index/en/user/register')); await idle(p); const f = p.locator('form#register'); for (const [n, v] of Object.entries({givenName: 'K2', familyName: 'Consent', affiliation: 'PKP', email: `${nm}@mail.test`, username: nm, password: `${nm}1`, password2: `${nm}1`})) await f.locator(`input[name="${n}"]`).fill(v); await f.locator('select[name="country"]').selectOption({label: 'Canada'}); return f; };
                let f = await fillIn(); await f.locator('button.submit').click(); await sleep(1500); await idle(p).catch(() => {}); await snap(p, 'consent-left'); out.left = {url: strip(p.url()), required: await p.locator('input[name="privacyConsent[0]"]').evaluate((e) => ({required: e.required, message: e.validationMessage})).catch(() => null), errors: await L.reasons(p), account: q(`select count(*) from users where username = '${nm}'`)};
                f = await fillIn(); const a = f.locator('input[name="privacyConsent[0]"]').locator('xpath=ancestor::label[1]').locator('a').first(); const [pop] = await Promise.all([p.waitForEvent('popup', {timeout: 3000}).catch(() => null), a.click()]); const lp = pop || p; await lp.waitForLoadState('load'); out.link = {popup: !!pop, url: strip(lp.url()), h1: flat(await lp.locator('h1').first().innerText().catch(() => null))}; if (pop) await pop.close();
                f = await fillIn(); await f.locator('input[name="privacyConsent[0]"]').check(); await f.locator('button.submit').click(); await p.waitForLoadState('load'); await idle(p).catch(() => {}); await sleep(800); await snap(p, 'consent-given'); out.ticked = {url: strip(p.url()), text: flat(await p.locator('.pkp_structure_main, main').first().innerText(), 200), account: q(`select count(*) from users where username = '${nm}'`)}; return out;
            }));
            await step('journalWithout', async () => { // the description names author submission: a journal with no statement of its own, and one with its own
                const out = {}; const read = async (k) => { const r = {}; r.visitor = await visitor(null, async (p) => { const v = await land(p, app, `/index.php/${t}/en/about/privacy`, `${k}-j-privacy`, snap); const g = await land(p, app, `/index.php/${t}/en/user/register`, `${k}-j-register`, snap); return {privacy: [v.status, v.h1, v.status === 200 ? flat(await p.locator('.pkp_structure_main').first().innerText(), 250) : null], register: [g.status, await p.locator('input[name^="privacyConsent"]').evaluateAll((els) => els.map((e) => `${e.name}: ${e.closest('label').innerText.trim()}`))]}; }); r.author = await visitor(u('au'), async (p) => { await land(p, app, `/index.php/${t}/en/submission`, `${k}-j-submit`, snap); return flat(await p.locator('main').innerText(), 4000); }, {ctx: t}); return r; };
                out.own = await read('own'); q(`delete from ${CS} where setting_name = 'privacyStatement' and ${ID} = ${S.contextId}`); out.without = await read('without'); return out;
            });
            await step('french', async () => ({put: await put('', 'français', 'french'), visitor: await pages('french')}));
            await step('both', async () => ({put: await put('English', 'français', 'both'), visitor: await pages('both')}));
            await step('emptied', async () => ({put: await put('', '', 'emptied'), visitor: await pages('emptied')}));
        } finally { await B.closeAll(); own.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async contact(fleet) {
        const t = tag('u60vk2c'), u = (k) => `${t}${k}`;
        const {app, q, own} = await L.copyOf(fleet, async (api) => api.createContext({tag: t, context: {name: `Contact ${t}`, supportedLocales: ['en', 'fr_CA'], contactName: 'Journal Contact', contactEmail: `${t}journal@mail.test`}, users: ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7'].map((k) => ({username: u(k), roles: ['reader']}))}), {config: [['email', 'require_validation', 'On']]});
        const B = L.bench(app, 'contact'), {step, snap, open, visitor} = B;
        const db = () => rows(q, ['contactName', 'contactEmail']);
        const oai = (p) => p.request.get(app.url('/index.php/index/oai?verb=Identify')).then((r) => r.text()).then((x) => ({admin: (x.match(/<adminEmail>([^<]*)/g) || []).map((y) => y.slice(12)), name: (x.match(/<repositoryName>([^<]*)/) || [])[1]}));
        const reset = (k, l, where = 'index') => visitor(null, async (p) => { await p.goto(app.url(`/index.php/${where}/${l}/login/lostPassword`)); await idle(p); const since = new Date(); await p.locator('input#email').fill(`${u(k)}@mail.test`); await p.locator('form#lostPasswordForm button[type="submit"]').click(); await p.waitForLoadState('load'); await idle(p); await snap(p, `reset-${k}`); const m = await mailTo(app, `${u(k)}@mail.test`, since); return m && {from: m.from, subject: m.subject, text: flat(m.text, 200)}; });
        const register = (k, l) => visitor(null, async (p) => {
            const nm = u(k); await p.goto(app.url(`/index.php/index/${l}/user/register`)); await idle(p); const f = p.locator('form#register'); for (const [n, v] of Object.entries({givenName: 'K2', familyName: 'Registrant', affiliation: 'PKP', email: `${nm}@mail.test`, username: nm, password: `${nm}1`, password2: `${nm}1`})) await f.locator(`input[name="${n}"]`).fill(v); await f.locator('select[name="country"]').selectOption('CA');
            const since = new Date(); await f.locator('button.submit').click(); await p.waitForLoadState('load'); await idle(p); await sleep(700); await snap(p, `register-${k}`); const m = await mailTo(app, `${nm}@mail.test`, since); return {h1: flat(await p.locator('h1').first().innerText().catch(() => null)), mail: m && {from: m.from, subject: m.subject, text: flat(m.text, 200)}};
        });
        try {
            const {page, ev} = await open('admin');
            const store = async (v, name) => { const p = await siteTab(page, app, 'info'); await openFrench(page, p, box('contactName', 'fr_CA')); for (const [k, x] of Object.entries(v)) { const [f, l] = k.split(' '); await p.locator(box(f, l)).fill(x); } const r = await press(page, ev, p, snap, name); return {status: r.status, foot: r.foot, db: db()}; };
            await step('installed', async () => { const p = await siteTab(page, app, 'info'); await openFrench(page, p, box('contactName', 'fr_CA')); await snap(page, 'installed'); return {db: db(), boxes: (await readForm(p)).fields.map((f) => `${f.label} = ${f.value}`), oai: await oai(page), reset: await reset('r1', 'en'), register: await register('n1', 'en')}; });
            await step('english', async () => ({store: await store({'contactName en': 'K2 Site Contact', 'contactEmail en': `${t}site@mail.test`, 'contactName fr_CA': ''}, 'store-en'), oai: await oai(page), oaiPage: await visitor(null, async (p) => { await p.goto(app.url('/index.php/index/oai?verb=Identify')); await idle(p).catch(() => {}); await snap(p, 'oai-page'); return flat(await p.locator('body').innerText(), 500); }), reset: await reset('r2', 'en'), resetFrench: await reset('r3', 'fr_CA'), resetAtJournal: await reset('r4', 'en', t), register: await register('n2', 'en'), registerFrench: await register('n3', 'fr_CA')}));
            await step('bothLanguages', async () => ({store: await store({'contactName fr_CA': 'K2 Contact du site', 'contactEmail fr_CA': `${t}sitefr@mail.test`}, 'store-fr'), oai: await oai(page), reset: await reset('r5', 'en'), resetFrench: await reset('r6', 'fr_CA'), registerFrench: await register('n4', 'fr_CA')}));
            await step('markup', async () => ({store: await store({'contactName en': `K2 Women's "Arts", <b>Letters</b> & Co`}, 'store-markup'), reset: await reset('r7', 'en')}));
        } finally { await B.closeAll(); own.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async bulk(fleet) {
        const t = tag('u60vk2b'), u = (k) => `${t}${k}`, two = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
        const {S, app, q, own} = await L.copyOf(fleet, async (api) => {
            const c = {}; c.A = await api.createContext({tag: `${t}a`, context: {name: {en: `K2 Women's Arts & "Letters" ${t}`, fr_CA: `K2 Arts des femmes ${t}`}, ...two}, users: [{username: u('ma'), roles: ['manager']}]});
            c.D = await api.createContext({tag: `${t}d`, context: {name: `K2 Hidden ${t}`, enabled: false}, users: [{username: u('md'), roles: ['manager']}]});
            c.F = await api.createContext({tag: `${t}f`, context: {name: {en: `K2 French first ${t}`, fr_CA: `K2 Français d'abord ${t}`}, primaryLocale: 'fr_CA', ...two}}); return c;
        });
        const B = L.bench(app, 'bulk'), {step, snap, open} = B, {table, id: ID} = app.contextTables;
        q(`delete from site_settings where setting_name = 'enableBulkEmails'`);
        try {
            const {page, ev} = await open('admin'), lev = H.watch(page);
            await step('made', async () => { const cf = await H.openCreate(page, app); await H.fill(page, cf, {path: `${t}g`, name: `K2 English name alone ${t}`, acronym: 'K2G', contactName: 'K2 G', contactEmail: `${t}g@mail.test`, country: 'France', langs: ['en', 'fr_CA'], primary: 'fr_CA', enabled: true}); const r = await H.pressSave(page, cf, lev, snap, 'made'); return {status: r.status, url: r.url}; });
            const ids = {A: S.A.contextId, D: S.D.contextId, F: S.F.contextId, G: +q(`select ${ID} from ${table} where path = '${t}g'`)}; B.F.ids = ids;
            const boxes = (p) => p.locator('input[name="enableBulkEmails"]').evaluateAll((els) => els.map((e) => ({id: +e.value, on: e.checked, label: e.closest('label').innerText.trim()})));
            const pick = (all) => Object.fromEntries(Object.entries({...ids, PK: +q(`select ${ID} from ${table} where path = '${PK}'`)}).map(([k, i]) => [k, all.find((b) => b.id === i) || null]));
            await step('labels', async () => {
                const out = {}; for (const l of ['en', 'fr_CA']) { const p = await siteTab(page, app, 'bulkEmails', {loc: l}); const all = await boxes(p); await p.locator(`input[value="${ids.G}"]`).scrollIntoViewIfNeeded(); await snap(page, `labels-${l}`); const f = await readForm(p); await H.landList(page, app, l); const hosted = (await H.readList(page)).rows; out[l] = {boxes: all.length, journals: +q(`select count(*) from ${table}`), ticked: all.filter((b) => b.on).length, mine: pick(all), hosted: Object.fromEntries(Object.entries(ids).map(([k, i]) => [k, (hosted.find((r) => r.id === String(i)) || {cells: null}).cells])), label: f.fields[0].label, desc: f.fields[0].desc}; }
                return out;
            });
            await step('link', async () => { const p = await siteTab(page, app, 'bulkEmails'); const a = p.locator('.pkpFormField__description a').first(); await loc(page, 'Site Setup › Bulk Emails: the description\'s link', a); const text = await a.innerText(); const [pop] = await Promise.all([page.waitForEvent('popup', {timeout: 2500}).catch(() => null), a.click()]); await page.waitForLoadState('load'); await idle(page); return {text, popup: !!pop, url: strip(page.url()), title: await page.title()}; });
            const M = {A: await open(u('ma'), {ctx: `${t}a`}), D: await open(u('md'), {ctx: `${t}d`})};
            const notify = async (k, name) => { const p = M[k].page; await fresh(p, app, `/index.php/${t}${k.toLowerCase()}/en/management/settings/access`); await snap(p, `${name}-${k}`); const r = {tabs: (await p.locator('[role="tab"]:visible').allInnerTexts()).map((x) => flat(x))}; const n = p.getByRole('tab', {name: 'Notify', exact: true}); if (await n.count()) { await n.click(); await idle(p); await sleep(500); await snap(p, `${name}-${k}-notify`); r.panel = flat(await p.locator('[role="tabpanel"]:visible').last().innerText(), 250); } return r; };
            await step('before', async () => ({A: await notify('A', 'before'), D: await notify('D', 'before')}));
            await step('ticked', async () => { let p = await siteTab(page, app, 'bulkEmails'); for (const k of ['A', 'D', 'G']) await p.locator(`input[value="${ids[k]}"]`).check(); const r = await press(page, ev, p, snap, 'ticked'); const same = pick(await boxes(p)); p = await siteTab(page, app, 'bulkEmails'); return {r, same, reload: pick(await boxes(p)), db: bulkRow(q), A: await notify('A', 'ticked'), D: await notify('D', 'ticked')}; });
            await step('others', async () => { await fresh(page, app, `/index.php/${t}f/en/management/settings/access`); const F = (await page.locator('[role="tab"]:visible').allInnerTexts()).map((x) => flat(x)); await fresh(page, app, `/index.php/${t}g/en/management/settings/access`); await snap(page, 'ticked-G'); return {untickedF: F, tickedG: (await page.locator('[role="tab"]:visible').allInnerTexts()).map((x) => flat(x))}; });
            await step('oneUnticked', async () => { let p = await siteTab(page, app, 'bulkEmails'); await p.locator(`input[value="${ids.A}"]`).uncheck(); const r = await press(page, ev, p, snap, 'unticked'); p = await siteTab(page, app, 'bulkEmails'); return {r, reload: pick(await boxes(p)), db: bulkRow(q), A: await notify('A', 'unticked'), D: await notify('D', 'unticked')}; });
            await step('allUnticked', async () => { let p = await siteTab(page, app, 'bulkEmails'); for (const k of ['D', 'G']) await p.locator(`input[value="${ids[k]}"]`).uncheck(); const r = await press(page, ev, p, snap, 'all-unticked'); p = await siteTab(page, app, 'bulkEmails'); return {r, reload: pick(await boxes(p)), db: bulkRow(q), D: await notify('D', 'all-unticked')}; });
            await step('unsaved', async () => {
                const out = {}; ev.dialogs.splice(0); const b = () => page.locator(`[role="tabpanel"]#bulkEmails input[value="${ids.A}"]`).first(); await siteTab(page, app, 'bulkEmails'); await b().check(); await page.locator('#info-button').first().click(); await sleep(400); await page.locator('#bulkEmails-button').first().click(); await sleep(400); out.sideTab = await b().isChecked();
                await page.reload(); await idle(page); await sleep(700); out.reload = await b().isChecked(); await b().check(); await page.locator('nav.app__breadcrumbs a').first().click(); await page.waitForLoadState('load'); await idle(page); await page.goBack(); await idle(page); await sleep(900); out.back = [await chosen(page), await b().isChecked()]; await siteTab(page, app, 'bulkEmails'); out.opened = await b().isChecked(); out.dialogs = ev.dialogs.splice(0); out.db = bulkRow(q); return out;
            });
        } finally { await B.closeAll(); own.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async french(fleet) {
        const t = tag('u60vk2f');
        const {app, q, own} = await L.copyOf(fleet, async (api) => api.createContext({tag: t, context: {name: `French ${t}`}}));
        const B = L.bench(app, 'french'), {step, snap, open} = B;
        try {
            const {page, ev} = await open('admin');
            const walk = async (l) => {
                const out = {}; await fresh(page, app, SITE(l)); out.h1 = flat(await page.locator('h1').first().innerText()); out.title = await page.title(); const all = await readTabs(page); out.tabs = all.map((x) => `${x.top}: ${x.side.join(', ')}`);
                out.outside = (await rawKeys(page)).filter((x) => !/tabpanel/.test(x)); out.sides = {};
                for (const x of all) for (let i = 0; i < x.side.length; i++) {
                    await top(page, x.panel).click(); await sleep(250); await sides(page, x.panel).nth(i).click(); await idle(page); await sleep(700); const pid = await sides(page, x.panel).nth(i).getAttribute('aria-controls');
                    const name = `${x.panel}-${pid}`; await snap(page, `${l}-${name}`); const scope = `#${x.panel} [role="tabpanel"]#${pid}`;
                    out.sides[name] = {side: x.side[i], codes: await rawKeys(page, {scope}), seenCodes: [...new Set(((await page.locator(scope).first().innerText().catch(() => '')).match(/##[^#\s]+##/g) || []))]};
                    if (['setup-settings', 'setup-info', 'setup-bulkEmails', 'appearance-theme', 'appearance-setup'].includes(name)) { const rf = await page.locator(scope).first().evaluate((p) => [...p.querySelectorAll('.pkpFormField')].filter((e) => e.getClientRects().length).map((f) => ({label: (f.querySelector('.pkpFormFieldLabel, legend') || {innerText: ''}).innerText.replace(/\s+/g, ' ').trim(), desc: (f.querySelector('.pkpFormField__description') || {innerText: ''}).innerText.replace(/\s+/g, ' ').trim().slice(0, 200), options: [...f.querySelectorAll('label')].filter((z) => z.querySelector('input')).map((z) => z.innerText.trim()).slice(0, 6)}))).catch(() => null); out.sides[name].fields = rf || await readForm(page.locator(scope).first()).then((z) => z.fields).catch((e) => flat(e.message, 200)); }
                }
                return out;
            };
            await step('byTheMenu', async () => { await fresh(page, app, SITE()); await switchLanguage(page, 'fr_CA'); await sleep(400); await snap(page, 'by-menu'); return {url: strip(page.url()), chosen: await chosen(page), h1: flat(await page.locator('h1').first().innerText())}; });
            await step('fr', () => walk('fr_CA'));
            await step('refusals', async () => {
                const out = {}; const tab = () => siteTab(page, app, 'info', {loc: 'fr_CA'}); let p = await tab(); await p.locator(box('contactEmail')).fill('not-an-address'); out.bad = await press(page, ev, p, snap, 'fr-bad'); p = await tab(); await p.locator(box('contactName')).fill(''); await p.locator(box('contactEmail')).fill(''); out.empty = await press(page, ev, p, snap, 'fr-empty');
                p = await tab(); await p.locator(box('contactName')).fill('K2 Nom'); out.saved = await press(page, ev, p, snap, 'fr-saved'); out.codes = (await rawKeys(page)).slice(0, 20); out.db = rows(q, ['contactName', 'contactEmail']); return out;
            });
            await step('en', () => walk('en')); // the control
        } finally { await B.closeAll(); own.close(); }
    },
};

forEachApp(async (fleet) => {
    const part = PARTS[process.env.PART];
    if (!part) throw new Error(`PART is one of ${Object.keys(PARTS).join(', ')}`);
    await part(fleet);
});
