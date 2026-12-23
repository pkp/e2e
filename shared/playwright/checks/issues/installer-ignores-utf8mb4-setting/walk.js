// Issue report for pkp-lib#11563 (docs/issues/pkp-lib-11563-installer-ignores-utf8mb4-setting.md): on MySQL and
// MariaDB the installer ignores the character set and collation set in config.inc.php before the install,
// creates every table as utf8mb3, and writes `connection_charset = utf8` back.
//
// The script makes an install of its own (lib.js newInstall): an empty database and a config.inc.php copied from
// config.TEMPLATE.inc.php. No fleet, no dataset and no reset is needed; it cleans up behind itself.
// MODE=both (Steps, "Both settings"): 1 `collation = utf8mb4_unicode_ci` and `connection_charset = utf8mb4` in
//   config.inc.php; 2 the install page, filled in and sent; 3 config.inc.php read again; 4 the tables; 5 "login";
//   6 when the site does not open, `connection_charset = utf8mb4` put back and the site opened again; 7 the Site
//   Administrator saves a "Site Name" holding four-byte characters; 8 (the way round) when that is refused, every
//   table converted to utf8mb4 with SQL and the name saved again.
// MODE=charset (Steps, "Only the character set"): the same with `connection_charset = utf8mb4` alone.
// MODE=wayround (Impact, "Way round", second case): MODE=charset, then the character set alone put back
//   (facts.charsetAlone: the site goes down), then the collation too (facts.bothBack), the conversion, the name again.
// MODE=oldconfig (Proposed fix, the lone setting): MODE=charset on today's template whatever the fix does to it, so
//   with the fix in it is a config.inc.php from before the fix with `connection_charset = utf8mb4` and no collation.
// MODE=nb (the fix trial's neighbour): a config.inc.php as today's template has it (utf8, no collation), nothing
//   edited, whatever the fix does to the template; the tables stay utf8, the site opens, a plain "Site Name" is kept.
//
//   PKP_E2E_LINE=<mysql|mariadb> bin/app-lock.sh exclusive ojs,omp,ops -- env MODE=<both|charset|wayround|oldconfig|nb> \
//       PROBE_FEATURE=<f> PROBE_AGENT=<agent> node bin/probe.js all shared/playwright/checks/issues/installer-ignores-utf8mb4-setting/walk.js
// (without PKP_E2E_LINE: the PostgreSQL control)
//
// Reads fixed when, on MySQL and MariaDB, facts.tables names only utf8mb4_unicode_ci, facts.siteOpens is true
// before any repair and facts.nameKept is true.
const {launch, signIn, screen, shot, record, idle} = require('../../../probe');
const {newInstall, cleanUp, editConfig, configLine, fillInstallForm, tables, convertTables, serverLines, logSize} = require('./lib');

const MODE = process.env.MODE || 'both';
const FOUR_BYTE = 'lt23f 𠮷野 Library 😀';
const PLAIN = 'lt23f Library';
const flat = (t, n = 600) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));

async function walk(name) {
    const inst = await newInstall(name, {template: ['nb', 'oldconfig'].includes(MODE) ? 'today' : 'code'});
    const facts = {line: inst.line, database: inst.database.kind, mode: MODE};
    const settings = () => ({collation: configLine(inst.configFile, 'collation'), connection_charset: configLine(inst.configFile, 'connection_charset')});
    const snap = async (page, label) => {
        const s = await screen(page);
        record(`${MODE}-${label}`, s);
        await shot(page, `${MODE}-${label}`);
        return s;
    };
    process.env.PKP_APP_NAME = inst.name;
    process.env.PKP_APP_ROOT = inst.root;
    process.env.PKP_SUITE_DIR = inst.suiteDir;
    process.env.PLAYWRIGHT_BASE_PORT = String(inst.basePort);
    const {page, close} = await launch(inst);
    try {
        // 1
        facts.settingsAsShipped = settings();
        if (MODE !== 'nb') {
            editConfig(inst.configFile, {i18n: {connection_charset: 'utf8mb4'}, ...(MODE === 'both' ? {database: {collation: 'utf8mb4_unicode_ci'}} : {})});
        }
        facts.settingsBefore = settings();
        // 2
        const first = await page.goto(inst.url('/'));
        await idle(page);
        facts.installPage = {status: first.status(), url: page.url(), title: await page.title()};
        await fillInstallForm(page, inst);
        await snap(page, '2-install-form');
        const button = page.locator('form#installForm button[type="submit"]').last();
        facts.button = flat(await button.innerText());
        await Promise.all([page.waitForEvent('load', {timeout: 300_000}), button.click({noWaitAfter: true})]);
        const done = await snap(page, '2-installed');
        facts.afterInstall = {url: done.url, title: done.title, main: flat(done.text.main)};
        // 3, 4
        facts.settingsAfter = settings();
        facts.tables = tables(inst);
        // 5
        const open = async (label) => {
            const from = logSize(inst);
            const answer = await page.goto(inst.url('/index.php/index/en/login'));
            const s = await snap(page, label);
            const loginForm = await page.locator('input[name="username"]').count();
            return {status: answer.status(), title: s.title, loginForm, text: loginForm ? undefined : flat(s.text.main), log: serverLines(inst, from).slice(0, 4)};
        };
        const link = page.locator('main a[href*="/login"], .app__contentPanel a[href*="/login"]').first();
        facts.loginLink = (await link.count()) ? await link.getAttribute('href') : null;
        facts.login = await open('5-login');
        const home = await page.goto(inst.url('/'));
        facts.homeStatus = home.status();
        facts.siteOpens = facts.login.loginForm > 0;
        // 6
        if (!facts.siteOpens) {
            editConfig(inst.configFile, {i18n: {connection_charset: 'utf8mb4'}});
            facts.settingsRepaired = settings();
            facts.loginRepaired = await open('6-login-repaired');
        }
        // 7
        const text = MODE === 'nb' ? PLAIN : FOUR_BYTE;
        await signIn(page, 'admin', {password: 'adminadmin'});
        const {SiteSettingsPage} = require('../../../pages/SiteSettingsPages.js');
        const site = new SiteSettingsPage(page);
        await site.goto();
        const form = await site.settings();
        await form.siteName().fill(text);
        const from = logSize(inst);
        const answer = await form.pressSave();
        facts.save = {status: answer.status(), body: flat(await answer.text().catch(() => ''), 500)};
        const saved = await snap(page, '7-site-name');
        facts.save.notices = saved.notices;
        facts.save.dialog = flat(saved.text.dialog);
        facts.save.log = serverLines(inst, from).slice(0, 4);
        const reread = async (label) => {
            await site.goto();
            const shown = await (await site.settings()).siteName().inputValue();
            await snap(page, label);
            return shown;
        };
        facts.nameShown = await reread('7-reloaded');
        facts.nameKept = facts.nameShown === text;
        // 8
        if (MODE === 'wayround' && !facts.nameKept) {
            editConfig(inst.configFile, {i18n: {connection_charset: 'utf8mb4'}});
            facts.charsetAlone = {settings: settings(), login: await open('8-charset-alone')};
            editConfig(inst.configFile, {database: {collation: 'utf8mb4_unicode_ci'}});
            facts.bothBack = {settings: settings(), status: (await page.goto(inst.url('/'))).status()};
        }
        if (['both', 'wayround'].includes(MODE) && !facts.nameKept && inst.database.kind !== 'pgsql') {
            facts.converted = {error: convertTables(inst, 'utf8mb4', 'utf8mb4_unicode_ci'), tables: tables(inst)};
            await reread('8-converted');
            const again = await site.settings();
            await again.siteName().fill(text);
            facts.converted.save = (await again.pressSave()).status();
            facts.converted.nameKept = (await reread('8-reloaded')) === text;
        }
    } finally {
        record(`facts-${MODE}`, facts);
        console.log(JSON.stringify(facts, null, 1));
        await close();
        await cleanUp(inst);
    }
}

(async () => {
    for (const name of (process.env.PROBE_APPS || 'ojs').split(',')) {
        await walk(name).catch((e) => {
            console.error(`[walk] ${name} FAILED: ${e.stack}`);
            process.exitCode = 1;
        });
    }
})();
