// Helpers for the U62 A23 walk (issue report docs/issues/U62-A23-plugin-upgrade-php-error-window-spins.md).
// Requiring this file runs nothing.
//
// The packages, generic plugins built at run time (`buildPackages`):
//   h24ctest  "H24c Test Plugin": 1.0.0.0; three newer releases that differ in their upgrade step only:
//             main101  the report's: the migration calls a class the package does not hold (a PHP Error);
//             db101    the migration alters a table that does not exist (an Exception, reported today);
//             ok101    the migration creates h24ctest_items (a step that works).
//   h24cstep  "H24c Two Steps Plugin": 1.0.1.0's first migration creates h24cstep_items (its down() drops it), its
//             second fails as main101's: is the first one undone?
//   h24ccode  "H24c Code Step Plugin": 1.0.1.0's first migration creates h24ccode_items, then a <code> step names a
//             function that does not exist (a PHP Error outside any migration).
// Every walk writes the app checkout's own plugins/generic/h24c*: the caller holds the app's lock exclusive, and
// `cleanup()` removes them. `freshNotices`, `rowFacts`, `openWebsitePlugins`, `snap`, `tgz` and `versionXml` are
// copied from the U62 A14 walk's lib.js (plugin-upgrade-runs-replaced-install-step).
const fs = require('fs');
const http = require('http');
const path = require('path');
const {execFileSync} = require('child_process');
const {idle, screen, shot, record, sql} = require('../../../probe');

const REPO = path.join(__dirname, '../../../../..');
const TEST = 'h24ctest';
const STEP = 'h24cstep';
const CODE = 'h24ccode';
const ALL = [TEST, STEP, CODE];
const DISPLAY = {[TEST]: 'H24c Test Plugin', [STEP]: 'H24c Two Steps Plugin', [CODE]: 'H24c Code Step Plugin'};
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 400) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const cap = (s) => `${s[0].toUpperCase()}${s.slice(1)}`;
const rowId = (product) => `${product}plugin`;
const ns = (product) => `APP\\plugins\\generic\\${product}`;

const versionXml = (product, version) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE version SYSTEM "../../../lib/pkp/dtd/pluginVersion.dtd">
<version>
	<application>${product}</application>
	<type>plugins.generic</type>
	<release>${version}</release>
	<date>2026-12-24</date>
	<lazy-load>1</lazy-load>
	<class>${cap(product)}Plugin</class>
</version>
`;

const pluginPhp = (product, version) => `<?php
namespace ${ns(product)};

use PKP\\plugins\\GenericPlugin;

class ${cap(product)}Plugin extends GenericPlugin
{
    public function getDisplayName()
    {
        return '${DISPLAY[product]}';
    }

    public function getDescription()
    {
        return '${DISPLAY[product]}, version ${version}.';
    }
}
`;

const upgradeXml = (steps) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE install SYSTEM "../../../lib/pkp/dtd/install.dtd">
<install version="1.0.1.0">
${steps.map((s) => `	${s}`).join('\n')}
</install>
`;

const migrationPhp = (product, name, up, down = '') => `<?php
namespace ${ns(product)};

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

class ${name} extends Migration
{
    public function up(): void
    {
        ${up}
    }

    public function down(): void
    {
        ${down}
    }
}
`;

const createItems = (product) => `Schema::create('${product}_items', function (Blueprint $table) {
            $table->bigIncrements('item_id');
        });`;

function tgz(dir, product, file, files) {
    const src = path.join(dir, `src-${file}`);
    fs.rmSync(src, {recursive: true, force: true});
    for (const [rel, body] of Object.entries(files)) {
        const f = path.join(src, product, rel);
        fs.mkdirSync(path.dirname(f), {recursive: true});
        fs.writeFileSync(f, body);
    }
    const out = path.join(dir, file);
    execFileSync('tar', ['--format', 'ustar', '-czf', out, '-C', src, product], {env: {...process.env, COPYFILE_DISABLE: '1'}});
    return out;
}

/** Every package, as absolute paths, built into `<outDir>/pkg`. */
function buildPackages(outDir) {
    const dir = path.join(outDir, 'pkg');
    fs.mkdirSync(dir, {recursive: true});
    const base = (product, version) => ({
        'version.xml': versionXml(product, version),
        'index.php': `<?php\nrequire_once __DIR__ . '/${cap(product)}Plugin.php';\nreturn new \\${ns(product)}\\${cap(product)}Plugin();\n`,
        [`${cap(product)}Plugin.php`]: pluginPhp(product, version),
    });
    const old = (product) => tgz(dir, product, `${product}-1.0.0.0.tar.gz`, base(product, '1.0.0.0'));
    const newer = (product, file, extra) => tgz(dir, product, file, {...base(product, '1.0.1.0'), ...extra});
    const M = 'H24ctestUpgradeMigration';
    const one = (up, down) => ({
        'upgrade.xml': upgradeXml([`<migration class="${ns(TEST)}\\${M}" />`]),
        [`${M}.php`]: migrationPhp(TEST, M, up, down),
    });
    return {
        test100: old(TEST),
        main101: newer(TEST, 'h24ctest-1.0.1.0.tar.gz', one('(new H24ctestNotes())->addNotes();')),
        db101: newer(TEST, 'h24ctest-1.0.1.0-db.tar.gz', one("Schema::table('h24ctest_missing', function (Blueprint $table) {\n            $table->string('note')->nullable();\n        });")),
        ok101: newer(TEST, 'h24ctest-1.0.1.0-ok.tar.gz', one(createItems(TEST), "Schema::dropIfExists('h24ctest_items');")),
        step100: old(STEP),
        step101: newer(STEP, 'h24cstep-1.0.1.0.tar.gz', {
            'upgrade.xml': upgradeXml([`<migration class="${ns(STEP)}\\H24cstepFirstMigration" />`, `<migration class="${ns(STEP)}\\H24cstepSecondMigration" />`]),
            'H24cstepFirstMigration.php': migrationPhp(STEP, 'H24cstepFirstMigration', createItems(STEP), "Schema::dropIfExists('h24cstep_items');"),
            'H24cstepSecondMigration.php': migrationPhp(STEP, 'H24cstepSecondMigration', '(new H24cstepNotes())->addNotes();'),
        }),
        code100: old(CODE),
        code101: newer(CODE, 'h24ccode-1.0.1.0.tar.gz', {
            'upgrade.xml': upgradeXml([`<migration class="${ns(CODE)}\\H24ccodeFirstMigration" />`, '<code function="h24cNoSuchStep" />']),
            'H24ccodeFirstMigration.php': migrationPhp(CODE, 'H24ccodeFirstMigration', createItems(CODE), "Schema::dropIfExists('h24ccode_items');"),
        }),
    };
}

const rows = (app, q) => sql(app, q).split('\n').filter(Boolean);
const tables = (app) => rows(app, "SELECT table_name FROM information_schema.tables WHERE table_name LIKE 'h24c%' ORDER BY 1");
function folderRelease(app, product) {
    const dir = path.join(path.resolve(app.root), 'plugins/generic', product);
    if (!fs.existsSync(dir)) return null;
    const m = fs.readFileSync(path.join(dir, 'version.xml'), 'utf8').match(/<release>([^<]+)<\/release>/);
    return m ? m[1] : '?';
}
/** What the installation holds of a plugin: its folder's release, its version rows, its boxes, our tables. */
const state = (app, product) => ({
    folder: folderRelease(app, product),
    versions: rows(app, `SELECT major||'.'||minor||'.'||revision||'.'||build||' current='||current FROM versions WHERE product='${product}' ORDER BY date_installed, build`),
    enabled: rows(app, `SELECT coalesce(context_id::text,'site')||' '||setting_value FROM plugin_settings WHERE plugin_name='${rowId(product)}' AND setting_name='enabled'`),
    tables: tables(app),
});

/** Put the checkout and the database back (not a step). */
function cleanup(app) {
    for (const p of ALL) {
        fs.rmSync(path.join(path.resolve(app.root), 'plugins/generic', p), {recursive: true, force: true});
        sql(app, `DELETE FROM versions WHERE product='${p}'`);
        sql(app, `DELETE FROM plugin_settings WHERE plugin_name='${rowId(p)}'`);
    }
    for (const t of tables(app)) sql(app, `DROP TABLE IF EXISTS ${t}`);
    return {gitPlugins: execFileSync('git', ['-C', path.resolve(app.root), 'status', '--short', '--', 'plugins'], {encoding: 'utf8'}).trim()};
}

async function rowFacts(list, product) {
    const row = list.row(rowId(product));
    if (!(await row.count())) return {present: false};
    return {present: true, ticked: await list.box(rowId(product)).isChecked().catch(() => null), text: flat(await row.innerText().catch(() => null), 200)};
}

/** Settings › Website › "Plugins" of a context; required inside forEachApp's function. */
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

/** A window as the person sees it: open, its text, the buttons greyed out, the spinners turning. */
async function windowFacts(dialog) {
    if (!(await dialog.count())) return {open: false};
    return {
        open: true,
        text: flat(await dialog.innerText().catch(() => null), 300),
        buttons: await dialog.locator('button:visible, a.cancelButton:visible').evaluateAll((els) => els.map((e) => `${(e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim()}${e.disabled ? ' (greyed out)' : ''}`)).catch(() => null),
        spinners: await dialog.locator('.pkp_spinner, .pkpSpinner').evaluateAll((els) => els.filter((e) => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).opacity !== '0').length).catch(() => null),
    };
}

/** "Upload A New Plugin" or a row's "Upgrade" with `file`, "Save"; the window is left as it stands. Never throws. */
async function send(page, list, via, file, product, {wait = 10_000} = {}) {
    const P = require('../../../pages/PluginsPages.js');
    const o = {via, file: path.basename(file)};
    let win = null;
    try {
        await P.markNotices(page);
        win = via === 'upload' ? await list.openUpload() : await list.openUpgrade(rowId(product));
        await win.chooseFile(file);
        const resp = await win.save();
        o.status = resp.status();
        o.url = resp.url().replace(/^https?:\/\/[^/]+/, '').replace(/\?.*$/, '');
        o.bodyLength = (await resp.text().catch(() => '')).length;
        o.notices = await freshNotices(page, wait);
        await win.dialog.waitFor({state: 'detached', timeout: 3000}).catch(() => {});
        o.window = await windowFacts(win.dialog);
    } catch (e) {
        o.error = flat(e.message, 300);
    }
    await sleep(500);
    o.rowAtOnce = await rowFacts(list, product).catch(() => null);
    return {o, win};
}

async function snap(page, name) {
    record(name, await screen(page));
    await shot(page, name, {viewport: true}).catch(() => {});
}

// ------------------------------------------------------------------ the Plugin Gallery, staged
/**
 * The test installs do not reach PKP's site, so `fn` runs with a gallery list of our own in the fleet's cache
 * (./gallery-cache.php), its package served by this process, and the fleet's dead [proxy] blanked for the download.
 */
async function withGallery(app, {product, file, xmlFile}, fn) {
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
	<plugin category="generic" product="${product}">
		<name locale="en">${DISPLAY[product]}</name>
		<homepage>https://example.org/${product}</homepage>
		<summary locale="en">A test plugin</summary>
		<description locale="en">A test plugin</description>
		<maintainer><name>H24c</name><institution>H24c</institution><email>h24c@mail.test</email></maintainer>
		<release date="2026-12-24" version="1.0.1.0" md5="${md5}">
			<package>${url}</package>
			<compatibility application="${name}"><version>${version}</version></compatibility>
			<description locale="en">Release 1.0.1.0</description>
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

module.exports = {TEST, STEP, CODE, DISPLAY, rowId, sleep, flat, buildPackages, tables, state, cleanup, rowFacts, openWebsitePlugins, freshNotices, windowFacts, send, snap, withGallery};
