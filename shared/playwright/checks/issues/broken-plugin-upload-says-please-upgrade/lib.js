// Helpers of the pkp/pkp-lib#9573 walk (docs/issues/pkp-lib-9573-broken-plugin-upload-says-please-upgrade.md).
// Requiring this file runs nothing.
//
// The Steps' plugin is the app's own Google Analytics Plugin (plugins/generic/googleAnalytics, release 1.0.0.0 in the
// three apps, no install migration). The cases about install migrations use the app's own Static Pages Plugin (OJS and
// OMP, 1.2.0.0, whose migration creates its tables without a check) and a scratch theme whose migration does the same.
// The walk breaks and replaces those folders of the app CHECKOUT, which every fleet of the checkout serves: the caller
// holds the exclusive app lock, and `backup()`/`restore()` bracket it.
// `withGallery` and gallery-cache.php are copied from checks/issues/plugin-upgrade-php-error-window-spins/.
const fs = require('fs');
const http = require('http');
const path = require('path');
const {execFileSync} = require('child_process');
const {idle, screen, shot, record, sql} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../..');
/** The plugins: `releases` are the recorded one, an older and a newer; `table` one its install migration creates. */
const PLUGINS = {
    ga: {product: 'googleAnalytics', category: 'generic', display: 'Google Analytics Plugin', rowId: 'googleanalyticsplugin', mainFile: 'GoogleAnalyticsPlugin.php', releases: ['1.0.0.0', '0.9.0.0', '1.0.1.0']},
    sp: {product: 'staticPages', category: 'generic', display: 'Static Pages Plugin', rowId: 'staticpagesplugin', mainFile: 'StaticPagesPlugin.php', releases: ['1.2.0.0', '1.1.0.0', '1.2.1.0'], table: 'static_pages'},
    theme: {product: 'lt29ltheme', category: 'themes', display: 'Lt29l Theme', rowId: 'lt29lthemeplugin', mainFile: 'Lt29lthemePlugin.php', releases: ['1.0.0.0', '0.9.0.0', '1.0.1.0'], table: 'lt29ltheme_items', scratch: true},
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 400) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));

const folder = (app, p) => path.join(path.resolve(app.root), 'plugins', p.category, p.product);
const git = (app, p) => execFileSync('git', ['-C', folder(app, p), 'status', '--porcelain'], {encoding: 'utf8'}).trim();

/** Copy the plugin's folder aside (a scratch one is written there); refuses a folder that is not as git has it. */
function backup(app, p, dir) {
    fs.rmSync(dir, {recursive: true, force: true});
    if (p.scratch) {
        if (fs.existsSync(folder(app, p))) throw new Error(`${folder(app, p)} is there already: not starting`);
        fs.mkdirSync(dir, {recursive: true});
        for (const [rel, body] of Object.entries(themeFiles(p))) fs.writeFileSync(path.join(dir, rel), body);
        return;
    }
    if (!fs.existsSync(path.join(folder(app, p), '.git')) || git(app, p)) throw new Error(`${folder(app, p)} is not clean: not starting`);
    fs.cpSync(folder(app, p), dir, {recursive: true, preserveTimestamps: true});
}
/** Put it back (remove a scratch one); returns git's view of it ('' = exactly as before). */
function restore(app, p, dir) {
    fs.rmSync(folder(app, p), {recursive: true, force: true});
    if (p.scratch) return '';
    fs.cpSync(dir, folder(app, p), {recursive: true, preserveTimestamps: true});
    return git(app, p);
}

/** A small theme whose install migration creates a table without checking for it, as Static Pages' does. */
function themeFiles({product, display, table, mainFile, releases}) {
    const cls = mainFile.replace('.php', '');
    const ns = `APP\\plugins\\themes\\${product}`;
    return {
        'version.xml': `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE version SYSTEM "../../../lib/pkp/dtd/pluginVersion.dtd">
<version>
	<application>${product}</application>
	<type>plugins.themes</type>
	<release>${releases[0]}</release>
	<date>2026-12-29</date>
	<lazy-load>1</lazy-load>
	<class>${cls}</class>
</version>
`,
        [mainFile]: `<?php
namespace ${ns};

use PKP\\plugins\\ThemePlugin;

class ${cls} extends ThemePlugin
{
    public function init()
    {
    }

    public function getDisplayName()
    {
        return '${display}';
    }

    public function getDescription()
    {
        return '${display}';
    }

    public function getInstallMigration()
    {
        return new Lt29lthemeInstallMigration();
    }
}
`,
        'Lt29lthemeInstallMigration.php': `<?php
namespace ${ns};

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

class Lt29lthemeInstallMigration extends Migration
{
    public function up(): void
    {
        Schema::create('${table}', fn (Blueprint $table) => $table->bigIncrements('item_id'));
    }

    public function down(): void
    {
        Schema::dropIfExists('${table}');
    }
}
`,
    };
}

/** The packages, from the backup: the same release, a newer one, and a newer one whose upgrade.xml creates a table. */
function buildPackages(p, from, outDir) {
    const dir = outDir;
    fs.rmSync(dir, {recursive: true, force: true});
    const make = (name, release, extra = {}) => {
        const src = path.join(dir, name);
        const to = path.join(src, p.product);
        fs.cpSync(from, to, {recursive: true, filter: (f) => path.basename(f) !== '.git'});
        const v = path.join(to, 'version.xml');
        fs.writeFileSync(v, fs.readFileSync(v, 'utf8').replace(/<release>[^<]+<\/release>/, `<release>${release}</release>`));
        for (const [rel, body] of Object.entries(extra)) fs.writeFileSync(path.join(to, rel), body);
        const out = path.join(dir, `${name}.tar.gz`);
        execFileSync('tar', ['--format', 'ustar', '-czf', out, '-C', src, p.product]);
        return out;
    };
    const [same, older, newer] = p.releases;
    return {
        same: make(`${p.product}-${same}`, same),
        older: make(`${p.product}-${older}`, older),
        newer: make(`${p.product}-${newer}`, newer),
        newerStep: make(`${p.product}-${newer}-step`, newer, {
            'upgrade.xml': `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE install SYSTEM "../../../lib/pkp/dtd/install.dtd">
<install version="${newer}">
	<migration class="APP\\plugins\\${p.category}\\${p.product}\\Lt29lStep" />
</install>
`,
            'Lt29lStep.php': `<?php
namespace APP\\plugins\\${p.category}\\${p.product};

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

class Lt29lStep extends Migration
{
    public function up(): void
    {
        Schema::create('lt29l_items', fn (Blueprint $table) => $table->bigIncrements('item_id'));
    }

    public function down(): void
    {
        Schema::dropIfExists('lt29l_items');
    }
}
`,
        }),
    };
}

/** Break the plugin the way a mode says. */
function breakPlugin(app, p, how) {
    const main = path.join(folder(app, p), p.mainFile);
    if (how === 'file') fs.rmSync(main);
    else if (how === 'empty') { fs.rmSync(folder(app, p), {recursive: true}); fs.mkdirSync(folder(app, p)); }
    else if (how === 'folder') fs.rmSync(folder(app, p), {recursive: true});
    // Code written for an older application: its class extends one this version no longer has.
    else if (how === 'code') fs.writeFileSync(main, fs.readFileSync(main, 'utf8').replace(/^use PKP\\plugins\\(GenericPlugin|ThemePlugin);$/m, 'use PKP\\plugins\\Lt29lRemovedPlugin as $1;'));
    else throw new Error(how);
}

/** What the install holds: the folder's release and main file, its version rows, its boxes, the step's table, the install migration's. */
function state(app, p) {
    const v = path.join(folder(app, p), 'version.xml');
    const rows = (q) => sql(app, q).split('\n').filter(Boolean);
    return {
        folder: fs.existsSync(folder(app, p)),
        release: fs.existsSync(v) ? (fs.readFileSync(v, 'utf8').match(/<release>([^<]+)</) || [])[1] : null,
        mainFile: fs.existsSync(path.join(folder(app, p), p.mainFile)),
        versions: rows(`SELECT major||'.'||minor||'.'||revision||'.'||build||' current='||current FROM versions WHERE product='${p.product}' ORDER BY major, minor, revision, build`),
        enabled: rows(`SELECT coalesce(context_id::text,'site')||' '||setting_value FROM plugin_settings WHERE plugin_name='${p.rowId}' AND setting_name='enabled'`),
        stepTable: sql(app, "SELECT coalesce(to_regclass('lt29l_items')::text, 'none')").trim(),
        ...(p.table ? {ownTable: sql(app, `SELECT coalesce(to_regclass('${p.table}')::text, 'none')`).trim()} : {}),
    };
}

/** Our row on the list: present, its box, whether its arrow offers "Upgrade". */
async function rowFacts(list, p) {
    const row = list.row(p.rowId);
    if (!(await row.count())) return {present: false};
    const o = {present: true, ticked: await list.box(p.rowId).isChecked().catch(() => null)};
    if (await row.locator('a.show_extras').count()) await list.openArrow(p.rowId).catch(() => {});
    o.links = await list.rowLinks(p.rowId).allInnerTexts().catch(() => null);
    return o;
}

/** Settings › Website › "Plugins"; required inside forEachApp's function. */
async function openWebsitePlugins(page, contextPath) {
    const {WebsitePluginsPage} = require('../../../pages/PluginsPages.js');
    const w = new WebsitePluginsPage(page, contextPath);
    await w.goto();
    return w;
}

async function freshNotices(page, ms = 10_000) {
    const sel = '.app__notifications .pkpNotification:not([data-seen])';
    const end = Date.now() + ms;
    while (Date.now() < end && !(await page.locator(sel).count())) await sleep(150);
    await sleep(300);
    return page.locator(sel).evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').replace(/\s*×?\s*Close\s*$/, '').trim())).catch(() => []);
}

/** Tick the row's box when it is not; the notices. */
async function tick(page, list, p) {
    const P = require('../../../pages/PluginsPages.js');
    if (await list.box(p.rowId).isChecked()) return {already: true};
    await P.markNotices(page);
    const resp = await list.tick(p.rowId);
    return {status: resp.status(), notices: await freshNotices(page, 5000)};
}

/** "Upload A New Plugin" (`via` 'upload') or the row's "Upgrade" with `file`, "Save". Never throws. */
async function send(page, list, via, file, p) {
    const P = require('../../../pages/PluginsPages.js');
    const o = {via, file: path.basename(file)};
    try {
        if (via === 'upgrade' && !(await list.row(p.rowId).count())) return {...o, noRow: true};
        await P.markNotices(page);
        const win = via === 'upload' ? await list.openUpload() : await list.openUpgrade(p.rowId);
        await win.chooseFile(file);
        const resp = await win.save();
        o.status = resp.status();
        o.notices = await freshNotices(page);
        await win.dialog.waitFor({state: 'detached', timeout: 10_000}).catch(() => {});
        o.windowOpen = (await win.dialog.count()) > 0;
        if (!o.windowOpen) await P.pastModalCloseWindow(page);
    } catch (e) {
        o.error = flat(e.message, 300);
    }
    await idle(page).catch(() => {});
    return o;
}

async function snap(page, name) {
    record(name, await screen(page));
    await shot(page, name, {viewport: true}).catch(() => {});
}

/**
 * The test installs do not reach PKP's site: `fn` runs with a gallery list of our own in the fleet's cache
 * (./gallery-cache.php), its package served by this process, and the fleet's dead [proxy] blanked for the download.
 */
async function withGallery(app, p, {file, release, xmlFile}, fn) {
    const cfg = path.isAbsolute(app.configFile) ? app.configFile : path.join(REPO, app.configFile);
    const cfg0 = fs.readFileSync(cfg, 'utf8');
    const php = (...args) => JSON.parse(execFileSync('php', [path.join(__dirname, 'gallery-cache.php'), ...args], {cwd: path.resolve(app.root), env: {...process.env, PKP_CONFIG_FILE: cfg}, encoding: 'utf8'}).trim().split('\n').pop());
    const body = fs.readFileSync(file);
    const server = http.createServer((req, res) => res.writeHead(200, {'Content-Type': 'application/gzip'}).end(body));
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${server.address().port}/${path.basename(file)}`;
    const md5 = require('crypto').createHash('md5').update(body).digest('hex');
    try {
        fs.writeFileSync(cfg, cfg0.replace(/^(\s*https?_proxy\s*=\s*).*$/gm, '$1""'));
        const {app: name, version} = php('get');
        fs.writeFileSync(xmlFile, `<?xml version="1.0"?>
<plugins xmlns="http://pkp.sfu.ca">
	<plugin category="${p.category}" product="${p.product}">
		<name locale="en">${p.display}</name>
		<homepage>https://example.org/ga</homepage>
		<summary locale="en">Google Analytics</summary>
		<description locale="en">Google Analytics</description>
		<maintainer><name>lt29l</name><institution>lt29l</institution><email>lt29l@mail.test</email></maintainer>
		<release date="2026-12-29" version="${release}" md5="${md5}">
			<package>${url}</package>
			<compatibility application="${name}"><version>${version}</version></compatibility>
			<description locale="en">Release ${release}</description>
		</release>
	</plugin>
</plugins>
`);
        php('put', xmlFile);
        return await fn();
    } finally {
        fs.writeFileSync(cfg, cfg0);
        try { php('forget'); } catch { /* the entry lasts 10 minutes */ }
        server.close();
    }
}

module.exports = {PLUGINS, sleep, flat, folder, backup, restore, buildPackages, breakPlugin, state, rowFacts, openWebsitePlugins, freshNotices, tick, send, snap, withGallery};
