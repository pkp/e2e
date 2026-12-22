// PR review of pkp-lib#14099 (pkp-lib#14100, stable-3_5_0), round 2: the head escapes the menu titles in PHP
// (PKPNavigationMenuService::getDisplayStatus()) and prints them as they are. On PKP's default dataset.
//   MODE=set: titles holding & (en and fr_CA) for "About", "Dashboard" and "Logout", before the menu is first
//     cached (else empty checkouts/stable-3_5_0/<app>/cache/opcache-ds2 first).
//   MODE=read (default): per user and page language, the primary and user menus' texts and badges; the back
//     office's "Edit" form of the primary and user menus (it reads the same menu tree); then, as admin logged in as the
//     author, the status of public pages and the user menu.
//   FORMS=en | en,fr_CA: the context's "Forms" languages set first (the public pages stay in both languages).
// Reset first: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature pr-14100 --dataset 2 --reset
// Run: PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=pr-14100 PROBE_AGENT=s PROBE_RUN=<label> [MODE=set] [FORMS=en] node bin/probe.js all shared/playwright/checks/sync/pkp-lib-14100/titles.js
// Seen 2026-12-22, round 2, OJS, OMP and OPS on 3.5 dataset fleets 2:
//   base 9d0bd86381: every title as typed, badge on "Dashboard"; logged in as: 200, "Logout as <name>"; the form's titles as typed.
//   head 4bfe111589: menus and badge as at the base; logged in as: every public page 500 (item 2: htmlspecialchars()
//     "Argument #2 ($flags) must be of type int, string given", PKPNavigationMenuService.php:208); the form reads
//     `Policies &amp; &quot;Ethics&quot;` and `Politiques &amp; l&#039;éthique` (item 4). FORMS=en: no difference more.
//     AS=dbuskins, their only role changed to Reader in the database: "Login As" itself lands on /index with a 500.
//   head + dashboard-title.patch: all as at the base, plus the count beside the name (U05 A15, pkp-e2e#1034).
// Seen 2026-12-22, round 3, the same fleets, head 99f63af913 (the title escaped in the template, the Dashboard's markup
//   an HtmlString): every title as typed in both menus, both languages and the form, badge on "Dashboard"; logged in
//   as: 200, "Logout as <name>". The user menu's form shows "Dashboard" with its count as an element.
//   FORMS=en: the same, and the count beside the name on the English page, none with fr_CA on (U05 A15, pkp-e2e#1034).
// Seen 2026-12-22, main at the merge 6b9602304c (without PKP_E2E_LINE): the same, but the form reads 404 (main edits
//   menus in the Vue editor).
const {forEachApp, launch, signIn, sql} = require('../../../probe');

// AS=<username>: log in as this user instead of the author, and nothing else (the 500 only)
const AUTHOR = {ojs: 'amwandenga', omp: 'afinkel', ops: 'zwoods'};
const TABLE = {ojs: ['journal_settings', 'journal_id'], omp: ['press_settings', 'press_id'], ops: ['server_settings', 'server_id']};
const TITLES = {
    NMI_TYPE_ABOUT: ['Policies & "Ethics"', "Politiques & l'éthique"],
    NMI_TYPE_USER_DASHBOARD: ['Desk & "Tasks"', "Bureau & l'accueil"],
    NMI_TYPE_USER_LOGOUT: ['Sign off & leave', "Sortir & l'adieu"],
};
const q = (s) => s.replace(/'/g, "''");
const clean = (s) => s.replace(/\s+/g, ' ').trim();

function setTitles(app) {
    for (const [type, [en, fr]] of Object.entries(TITLES)) {
        const id = sql(app, `select i.navigation_menu_item_id from navigation_menu_items i join navigation_menu_item_settings s using (navigation_menu_item_id) where i.type='${type}' and i.context_id=1 and s.setting_name='titleLocaleKey' and s.setting_value not like '{%' order by 1 desc limit 1`).trim();
        for (const [loc, title] of [['en', en], ['fr_CA', fr]]) {
            sql(app, `delete from navigation_menu_item_settings where navigation_menu_item_id=${id} and setting_name='title' and locale='${loc}'`);
            sql(app, `insert into navigation_menu_item_settings (navigation_menu_item_id, locale, setting_name, setting_value, setting_type) values (${id}, '${loc}', 'title', '${q(title)}', 'string')`);
        }
        console.log(`[fact] ${app.name} set ${type} (item ${id}): ${sql(app, `select locale||'='||setting_value from navigation_menu_item_settings where navigation_menu_item_id=${id} and setting_name='title'`).trim().replace(/\n/g, ' ; ')}`);
    }
}

async function menus(app, page, who) {
    for (const lang of ['en', 'fr_CA']) {
        const r = await page.goto(app.url(`/index.php/${app.contextPath}/${lang}/about`));
        const out = {};
        for (const sel of ['#navigationPrimary', '#navigationUserWrapper']) {
            out[sel] = await page.locator(`${sel} a`).evaluateAll((as) => as.map((a) =>
                a.textContent.replace(/\s+/g, ' ').trim() + (a.querySelector('span.task_count') ? ' [badge]' : '')));
        }
        console.log(`[fact] ${app.name} ${who} ${lang} ${r.status()} primary ${JSON.stringify(out['#navigationPrimary'])} user ${JSON.stringify(out['#navigationUserWrapper'])}`);
    }
}

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('titles.js runs on a dataset fleet');
    if (process.env.MODE === 'set') setTitles(app);
    if (process.env.FORMS) {
        const [t, c] = TABLE[app.name];
        sql(app, `update ${t} set setting_value='${JSON.stringify(process.env.FORMS.split(','))}' where ${c}=1 and setting_name='supportedFormLocales'`);
        console.log(`[fact] ${app.name} Forms languages: ${sql(app, `select setting_value from ${t} where ${c}=1 and setting_name='supportedFormLocales'`).trim()}`);
    }
    for (const who of process.env.AS ? [] : ['signed out', 'rvaca', 'dbuskins', AUTHOR[app.name]]) {
        const {page, close} = await launch(app);
        try {
            if (who !== 'signed out') await signIn(page, who, {password: who + who, contextPath: app.contextPath});
            await menus(app, page, who);
            if (who === 'rvaca') {
                for (const [area, lang] of [['primary', 'en'], ['primary', 'fr_CA'], ['user', 'en'], ['user', 'fr_CA']]) {
                    const menu = sql(app, `select navigation_menu_id from navigation_menus where context_id=1 and area_name='${area}'`).trim();
                    await page.goto(app.url(`/index.php/${app.contextPath}/${lang}/about`));
                    const res = await page.request.get(app.url(`/index.php/${app.contextPath}/$$$call$$$/grid/navigation-menus/navigation-menus-grid/edit-navigation-menu?navigationMenuId=${menu}&rowId=${menu}`), {headers: {'X-Requested-With': 'XMLHttpRequest'}, failOnStatusCode: false});
                    const html = (await res.json().catch(() => ({}))).content || '';
                    const items = await page.evaluate((h) => [...new DOMParser().parseFromString(h, 'text/html').querySelectorAll('#pkpNavAssigned .item_title')].map((e) => e.textContent.replace(/\s+/g, ' ').trim() + (e.querySelector('span.task_count') ? ' [badge]' : '')), html);
                    console.log(`[fact] ${app.name} ${area} menu form ${lang} ${res.status()} (${html.length} chars): ${JSON.stringify(items)}`);
                }
            }
        } finally {
            await close();
        }
    }
    const target = process.env.AS || AUTHOR[app.name];
    const {page, close} = await launch(app);
    try {
        await signIn(page, 'admin', {password: 'admin', contextPath: app.contextPath});
        const id = sql(app, `select user_id from users where username='${target}'`).trim();
        const r = await page.goto(app.url(`/index.php/${app.contextPath}/en/login/signInAsUser/${id}`));
        console.log(`[fact] ${app.name} admin logs in as ${target}: ${r.status()} ${page.url().replace(/^https?:\/\/[^/]+/, '')}`);
        for (const where of ['index', 'about', 'about/submissions']) {
            const p = await page.goto(app.url(`/index.php/${app.contextPath}/en/${where}`));
            const user = await page.locator('#navigationUserWrapper a').allTextContents();
            console.log(`[fact] ${app.name} logged in as, ${where}: ${p.status()} user ${JSON.stringify(user.map(clean))} body "${clean(await page.locator('body').innerText()).slice(0, 80)}"`);
        }
    } finally {
        await close();
    }
});
