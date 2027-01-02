// @ts-check
/**
 * @file playwright/tests/serial/U62-plugins-management.spec.js
 *
 * Plugins management — OPS suite: scenarios 1–6 (all common), on scratch
 * preprint servers ("journal" in the spec's scenario titles).
 * Spec: lines/stable-3_5_0/docs/specs/U62-plugins-management.md
 *
 * Serial folder (PRINCIPLES A7, A9): S3 ticks plugins on the site's list
 * and places a block in the site's "Sidebar", which every test shares; S4
 * and S5 upload, upgrade and delete plugins, which land in
 * `plugins/<category>/<name>` of the app checkout that every worker server
 * reads, so every server's and the site's list shows them; S6 puts a
 * gallery list into the application's cache, which every test of the app
 * reads. The four carry `@solo` and run alone in the `ops-solo` project
 * (harness.md "Project chain"; spec footnote sc). S1 and S2 read and tick
 * on scratch servers of their own and run in `ops-serial`; S2 leaves its
 * first server with "Default Theme" unticked, which no other test reads.
 * S3 puts back the site's "Sidebar", then the site's ticks, in a `finally`
 * (in that order: "Setup" refuses a save while a placed block's plugin is
 * off); S4 and S5 remove what they uploaded through the row's "Delete",
 * and the `afterAll` removes any folder their own packages created that is
 * still there, the empty `plugins/reports` included (the application ships
 * no report plugin, so S4's upload makes that folder). S6 forgets its
 * gallery list in a `finally`.
 *
 * Not covered here, by register ID: A1, A2, A3, A4, A5, A6, A7, A8, A9,
 * A10, A11, A12, A13, A14, A15, A16, A17, A19, A20, A21, A22, A23, A24,
 * A25, A26, A27, A29, A30, A31, A32 (the spec's Coverage section is the
 * record of the rest).
 *
 * Seeding (footnote sc): scratch preprint servers from `POST
 * scenarios/context` with a throwaway Preprint Server manager (the
 * username twice as password); the Site Administrator is `admin`, enrolled
 * as a manager in every scratch server; every actor is opened through
 * `asUser`. S2's style sheet has no seed key: the Preprint Server manager
 * uploads it under "Appearance" › "Advanced" before the scenario starts.
 * The plugin packages are built at run time by
 * `shared/playwright/support/pluginPackages.js`, each plugin under a
 * product name carrying the test's own run tag (spec A5: the installation
 * keeps a plugin's recorded version); S5's 1.0.1.0 package with its
 * upgrade step and its "Harbour Table Plugin" by the local helpers below,
 * ported from the kept claim checks `shared/playwright/checks/U62/I27C`
 * (`upgradeFiles()`) and `I05B/pkg.js` (tests never import a check). The
 * test reads the step's file and asks the database for the table through
 * the app's own schema facade in a CLI call (`hasTable()`, footnote x's
 * table read without the PostgreSQL function, PRINCIPLES D8). The table
 * stays in the test database (Rule 21), under the run-tagged product name.
 * S5's command-line leg (Rule 18b; footnotes sc, y) puts the plugin's
 * 1.0.2.0 files (`buildCliVersion()`, after `buildMigrationPlugin()` in
 * `shared/playwright/checks/U62/I62/i62.js`) over its folder in the app
 * checkout and runs `php lib/pkp/tools/installPluginVersion.php` there
 * with the worker's environment (its `PKP_CONFIG_FILE`, the test config
 * the worker server reads), as that script's part `cli` does; the
 * recorded version is read through the app's query builder
 * (`versionsOf()`); the 1.0.2.0 table stays in the test database too.
 * S6's gallery list is a gallery XML the test writes
 * (`shared/playwright/support/pluginGallery.js`), put into the
 * application's cache by the kept script
 * `shared/playwright/checks/U62/I07B/gallery-cache.php` before the page
 * opens and forgotten in the teardown (footnotes sc, td22); its product
 * names carry the run tag, so none is installed and every "Status" is
 * empty; "Install" is never pressed (the test installs cannot download a
 * package).
 */
const fs = require('fs');
const path = require('path');
const {execFileSync, spawnSync} = require('child_process');
const {test, expect} = require('../../support/fixtures.js');
const {
    WebsitePluginsPage,
    SitePluginsPage,
    WizardPluginsPage,
    markNotices,
    expectFreshNotice,
    pastModalCloseWindow,
} = require('../../../../../shared/playwright/pages/PluginsPages.js');
const {WebsiteSettings, PublicLook} = require('../../../../../shared/playwright/pages/AppearancePages.js');
const {SitePublicPage} = require('../../../../../shared/playwright/pages/SiteSettingsPages.js');
const {
    pluginNames,
    buildPlugin,
    buildEmptyFile,
    buildNoVersion,
    buildNotAPlugin,
    removePluginFolders,
} = require('../../../../../shared/playwright/support/pluginPackages.js');
const {
    LONG_DESCRIPTION,
    LONG_DESCRIPTION_END,
    galleryApplication,
    galleryXml,
    stageGallery,
    forgetGallery,
} = require('../../../../../shared/playwright/support/pluginGallery.js');

const T = 30_000;

// ---- the OPS words ------------------------------------------------------------------
/** The category headings, top to bottom (Fields). */
const HEADINGS = [
    'Metadata Plugins',
    'Block Plugins',
    'Gateway Plugins',
    'Generic Plugins',
    'Import/Export Plugins',
    'OAI Metadata Format Plugins',
    'Payment Plugins',
    'Public Identifier Plugins',
    'Report Plugins',
    'Theme Plugins',
];
/** The headings that read "No Items" on a new preprint server, in list order (Rule 4). */
const EMPTY_HEADINGS = ['Gateway Plugins', 'Payment Plugins', 'Public Identifier Plugins', 'Report Plugins'];
const INNER_TABS = ['Installed Plugins', 'Plugin Gallery'];
const COLUMNS = ['Name', 'Description', 'Enabled'];
/** The header's "Search" link (its text carries white space around the word). */
const SEARCH = /^\s*Search\s*$/;

/** Shipped plugins by the id the list gives their row, and their names. */
const WEB_FEED = {id: 'webfeedplugin', name: 'Web Feed Plugin'};
const GA = {id: 'googleanalyticsplugin', name: 'Google Analytics Plugin'};
const USAGE = {id: 'usageeventplugin', name: 'Usage event'};
const TINYMCE = {id: 'tinymceplugin', name: 'TinyMCE Plugin'};
const CBM = {id: 'customblockmanagerplugin', name: 'Custom Block Manager'};
const THEME = {id: 'defaultthemeplugin', name: 'Default Theme'};
const DEVELOPED_BY = {id: 'developedbyblockplugin', name: '"Developed By" Block'};
/** The link the block shows (S3). */
const APP_NAME = 'Open Preprint Systems';

/** S2's "Server style sheet": one rule, every heading red. */
const RED = 'rgb(255, 0, 0)';
const RED_RULE = {
    name: 'red-headings.css',
    mimeType: 'text/css',
    buffer: Buffer.from('h1, h2, h3, h4, h5, h6 { color: rgb(255, 0, 0); }\n'),
};
const ABOUT = 'About the Server';

// ---- the notices and windows --------------------------------------------------------
const ENABLED = (name) => `The plugin "${name}" has been enabled.`;
const DISABLED = (name) => `The plugin "${name}" has been disabled.`;
const DISABLE_TEXT = 'Are you sure you want to disable this plugin?';
const INSTALLED = (version) => `Successfully installed version ${version}`;
const UPGRADED = (version) => `Successfully upgraded to version ${version}`;
const NO_FILE = 'Please ensure a file was selected for upload.';
const FILE_SIZE_ERROR = 'File size error.';
const UP_TO_DATE = 'Plugin already installed and up-to-date.';
const PLEASE_UPGRADE = 'Plugin already exists, but is newer than installed version. Please upgrade instead';
const NO_FOLDER = 'The uploaded plugin archive does not contain a folder that corresponds to the plugin name.';
const INVALID = 'version.xml in plugin directory contains invalid data.';
const WRONG_CATEGORY = 'The uploaded plugin does not fit the category of the upgraded plugin.';
const WRONG_NAME = 'The version.xml in the uploaded plugin contains a plugin name that does not fit the name of the upgraded plugin.';
const UPGRADE_LINE = 'This form allows you to upgrade a plugin.  Please ensure the plugin is compressed as a .tar.gz file.';
const DOWNGRADE = (product, from, to) =>
    `You are trying to downgrade the product "${product}" from version [${from}] to version [${to}]. Downgrades are not supported.`;
const DELETE_TEXT = 'Are you sure you wish to delete this plugin from the system?';
/** A test package's description, naming its version (footnote sc). */
const DESCRIBED = (version) => `A scratch plugin of the U62 tests, version ${version}.`;
/** The Delete notice, either spelling of "successfully" (A7 left unasserted either way). */
const DELETED = (name) => new RegExp(`^\\s*Plugin "${esc(name)}" successfu(l)?ly deleted\\s*(×\\s*)?(Close\\s*)?$`);

/** The scenario's own plugins (Given of S4 and S5). */
const HARBOUR_TEST = 'Harbour Test Plugin';
const HARBOUR_ROOT = 'Harbour Root Plugin';
const HARBOUR_REPORT = 'Harbour Report Plugin';
const HARBOUR_BLOCK = 'Harbour Block Plugin';
const HARBOUR_OTHER = 'Harbour Other Plugin';
const HARBOUR_TABLE = 'Harbour Table Plugin';

/** S6's gallery: its three plugins (Given of S6). */
const BEACON = 'Beacon Gallery Plugin';
const LANTERN = 'Lantern Gallery Plugin';
const ANCHOR = 'Anchor Gallery Plugin';
const GALLERY_COLUMNS = ['Name', 'Description', 'Status'];
const NOT_INSTALLED = 'The plugin has not yet been installed.';

/** Every product name a package of this run may have installed (the afterAll's list). */
const products = [];

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u62s${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for `createContext`'s `users[]`. */
function manager(username) {
    return {username, givenName: 'Mara', familyName: 'Scratchmanager', roles: ['manager']};
}

/** The default name of a scratch server. */
const scratchName = (tag) => `Scratch context ${tag}`;

/** A signed-in page for an actor (a fresh `asUser` context). */
async function signedIn(asUser, username) {
    return (await asUser(username)).newPage();
}

/** Escape a string for a RegExp. */
function esc(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** A whole text, white space around it allowed. */
const exact = (s) => new RegExp(`^\\s*${esc(s)}\\s*$`);

/** A list outline with each category's names sorted (the grid's order is not the claim). */
const sorted = (outline) => outline.map((c) => ({...c, names: [...c.names].sort()}));

// ---- S5's own packages (local helpers, footnote sc) ---------------------------------
/** `tar -czf out -C src folder`, without macOS metadata files. */
function tgz(out, src, folder) {
    execFileSync('tar', ['--format', 'ustar', '-czf', out, '-C', src, folder], {env: {...process.env, COPYFILE_DISABLE: '1'}});
    return out;
}

/**
 * The plugin's 1.0.1.0 package whose `upgrade.xml` holds one `<code>` step
 * outside any `<upgrade>` range: it appends `line` to `stepFile`, an
 * absolute path baked into the package, since a step run in a web request
 * reads no environment of ours (after `upgradeFiles()` in
 * shared/playwright/checks/U62/I27C/i27c.js).
 *
 * @param {string} dir the test's own folder
 * @param {{product: string, displayName: string, stepFile: string, line: string}} spec
 */
function buildUpgradeWithStep(dir, {product, displayName, stepFile, line}) {
    buildPlugin(dir, {product, version: '1.0.1.0', displayName});
    const src = path.join(dir, `src-${product}-1.0.1.0`);
    const cls = `${product.charAt(0).toUpperCase()}${product.slice(1)}Step`;
    fs.writeFileSync(
        path.join(src, product, 'upgrade.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE install SYSTEM "../../../lib/pkp/dtd/install.dtd">
<install version="1.0.1.0">
	<code file="plugins/generic/${product}/${cls}.php" class="${cls}" function="append" />
</install>
`,
    );
    fs.writeFileSync(
        path.join(src, product, `${cls}.php`),
        `<?php
/** A U62 test's upgrade step: appends one line to a file on the server. */
class ${cls}
{
    public static function append($installer, $attr)
    {
        file_put_contents(${JSON.stringify(stepFile)}, ${JSON.stringify(line)} . "\\n", FILE_APPEND);
        return true;
    }
}
`,
    );
    return tgz(path.join(dir, `${product}-1.0.1.0.tar.gz`), src, product);
}

/**
 * A generic plugin at 1.0.0.0 whose installation step makes the table
 * `<product>_t` and returns (after `build()` with `fail: false` in
 * shared/playwright/checks/U62/I05B/pkg.js).
 *
 * @param {string} dir
 * @param {{product: string, displayName: string}} spec
 */
function buildTablePlugin(dir, {product, displayName}) {
    const {className} = pluginNames(product);
    const ns = `APP\\plugins\\generic\\${product}`;
    const mig = `${className}Migration`;
    const src = path.join(dir, `src-${product}-table`);
    fs.rmSync(src, {recursive: true, force: true});
    const files = {
        'version.xml': `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE version SYSTEM "../../../lib/pkp/dtd/pluginVersion.dtd">
<version>
	<application>${product}</application>
	<type>plugins.generic</type>
	<release>1.0.0.0</release>
	<date>2026-11-12</date>
	<lazy-load>1</lazy-load>
	<class>${className}</class>
</version>
`,
        [`${className}.php`]: `<?php
namespace ${ns};

require_once __DIR__ . '/${mig}.php';

use PKP\\plugins\\GenericPlugin;

class ${className} extends GenericPlugin
{
    public function getDisplayName()
    {
        return '${displayName}';
    }

    public function getDescription()
    {
        return 'A scratch plugin of the U62 tests: its installation step makes a table.';
    }

    public function getInstallMigration()
    {
        return new ${mig}();
    }
}
`,
        [`${mig}.php`]: `<?php
namespace ${ns};

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

class ${mig} extends Migration
{
    public function up(): void
    {
        Schema::create('${product}_t', function (Blueprint $table) {
            $table->bigIncrements('id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('${product}_t');
    }
}
`,
        'index.php': `<?php
require_once __DIR__ . '/${className}.php';
return new \\${ns}\\${className}();
`,
    };
    for (const [rel, body] of Object.entries(files)) {
        const file = path.join(src, product, rel);
        fs.mkdirSync(path.dirname(file), {recursive: true});
        fs.writeFileSync(file, body);
    }
    return tgz(path.join(dir, `${product}-1.0.0.0-table.tar.gz`), src, product);
}

/**
 * Whether the installation's database has a table, through the app's own
 * schema facade in a CLI call on the worker's install (driver-agnostic,
 * PRINCIPLES D8; `PKP_CONFIG_FILE` points it at the test config).
 *
 * @param {string} table lower-case letters, digits and "_"
 */
function hasTable(table) {
    if (!/^[a-z0-9_]+$/.test(table)) throw new Error(`hasTable: unexpected name ${table}`);
    const out = execFileSync(
        'php',
        ['-r', `require 'tools/bootstrap.php'; echo \\Illuminate\\Support\\Facades\\Schema::hasTable('${table}') ? 'yes' : 'no';`],
        {cwd: process.env.PKP_APP_ROOT, env: process.env, encoding: 'utf8', timeout: 60_000},
    );
    const answer = out.trim().split('\n').pop();
    if (answer !== 'yes' && answer !== 'no') throw new Error(`hasTable(${table}): unexpected output ${out}`);
    return answer === 'yes';
}

/**
 * The plugin's 1.0.2.0 files, put in its folder by hand for the
 * command-line tool (Rule 18b; footnote sc): the plugin built like its
 * other versions (its description "A scratch plugin of the U62 tests,
 * version 1.0.2.0."), with an installation step that makes the table
 * `<product>_cli` (after `buildMigrationPlugin()` in
 * shared/playwright/checks/U62/I62/i62.js). Returns the folder that holds
 * the plugin's files.
 *
 * @param {string} dir the test's own folder
 * @param {{product: string, displayName: string}} spec
 */
function buildCliVersion(dir, {product, displayName}) {
    const {className} = pluginNames(product);
    const ns = `APP\\plugins\\generic\\${product}`;
    const mig = `${className}Migration`;
    const src = path.join(dir, `src-${product}-1.0.2.0-cli`);
    fs.rmSync(src, {recursive: true, force: true});
    const files = {
        'version.xml': `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE version SYSTEM "../../../lib/pkp/dtd/pluginVersion.dtd">
<version>
	<application>${product}</application>
	<type>plugins.generic</type>
	<release>1.0.2.0</release>
	<date>2026-11-30</date>
	<lazy-load>1</lazy-load>
	<class>${className}</class>
</version>
`,
        [`${className}.php`]: `<?php
namespace ${ns};

require_once __DIR__ . '/${mig}.php';

use PKP\\plugins\\GenericPlugin;

class ${className} extends GenericPlugin
{
    public function getDisplayName()
    {
        return '${displayName}';
    }

    public function getDescription()
    {
        return 'A scratch plugin of the U62 tests, version 1.0.2.0.';
    }

    public function getInstallMigration()
    {
        return new ${mig}();
    }
}
`,
        [`${mig}.php`]: `<?php
namespace ${ns};

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

class ${mig} extends Migration
{
    public function up(): void
    {
        Schema::create('${product}_cli', function (Blueprint $table) {
            $table->bigIncrements('id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('${product}_cli');
    }
}
`,
        'index.php': `<?php
require_once __DIR__ . '/${className}.php';
return new \\${ns}\\${className}();
`,
    };
    for (const [rel, body] of Object.entries(files)) {
        const file = path.join(src, product, rel);
        fs.mkdirSync(path.dirname(file), {recursive: true});
        fs.writeFileSync(file, body);
    }
    return path.join(src, product);
}

/**
 * A plugin's recorded versions, oldest first, as `1.0.1.0 current=1`,
 * through the app's own query builder in a CLI call on the worker's
 * install (footnote x's `versions` read, PRINCIPLES D8).
 *
 * @param {string} product lower-case letters and digits
 */
function versionsOf(product) {
    if (!/^[a-z0-9]+$/.test(product)) throw new Error(`versionsOf: unexpected name ${product}`);
    const out = execFileSync(
        'php',
        [
            '-r',
            `require 'tools/bootstrap.php'; echo json_encode(\\Illuminate\\Support\\Facades\\DB::table('versions')->where('product', '${product}')->orderBy('major')->orderBy('minor')->orderBy('revision')->orderBy('build')->get(['major', 'minor', 'revision', 'build', 'current']));`,
        ],
        {cwd: process.env.PKP_APP_ROOT, env: process.env, encoding: 'utf8', timeout: 60_000},
    );
    const rows = JSON.parse(out.trim().split('\n').pop() || 'null');
    if (!Array.isArray(rows)) throw new Error(`versionsOf(${product}): unexpected output ${out}`);
    return rows.map((r) => `${r.major}.${r.minor}.${r.revision}.${r.build} current=${Number(r.current)}`);
}

/** A file's lines (none when it does not exist). */
const linesOf = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean) : []);

/** Press a box and read the notice it shows (marked first). */
async function tickWithNotice(list, id, name) {
    await markNotices(list.page);
    await list.tick(id);
    await expectFreshNotice(list.page, ENABLED(name));
}

/** Untick a box, "OK" in "Disable", and read the notice. */
async function untickWithNotice(list, id, name) {
    await list.pressTicked(id);
    await markNotices(list.page);
    await list.confirmDisable(id);
    await expectFreshNotice(list.page, DISABLED(name));
}

test.describe('plugins management', () => {
    test.afterAll(() => {
        // Any folder a package of this worker created that the test's own
        // "Delete" did not remove (a failure midway).
        removePluginFolders(process.env.PKP_APP_ROOT || '', products);
    });

    test("S1: a journal's installed plugins", async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag(1, testInfo);
        const mgr = `m${tag}`;
        await opsApi.createContext({tag, users: [manager(mgr)]});
        const mp = await signedIn(asUser, mgr);
        const website = new WebsitePluginsPage(mp, tag);
        const list = website.list;

        // The tab: two inner tabs, "Installed Plugins" open; the list's title,
        // "Search" alone at its right, the columns (Rule 1; Fields).
        await website.goto();
        await expect(website.innerTabs).toHaveText(INNER_TABS);
        await expect(website.innerTabs.nth(0)).toHaveAttribute('aria-selected', 'true');
        await expect(website.innerTabs.nth(1)).toHaveAttribute('aria-selected', 'false');
        await expect(list.title).toHaveText('Plugins');
        await expect(list.headerLinks).toHaveText([SEARCH]);
        await expect(list.columns).toHaveText(COLUMNS);

        // The headings, in order; "No Items" under "Gateway Plugins",
        // "Payment Plugins", "Public Identifier Plugins" and "Report Plugins"
        // alone; no "Usage event" under "Generic Plugins" (Rules 4, 6).
        await expect(list.headings).toHaveText(HEADINGS);
        const landing = await list.outline();
        expect(landing.filter((c) => c.empty !== null).map((c) => [c.heading, c.empty])).toEqual(
            EMPTY_HEADINGS.map((h) => [h, 'No Items']),
        );
        await expect(list.rowIn('Generic Plugins', WEB_FEED.id)).toBeVisible();
        await expect(list.row(USAGE.id)).toHaveCount(0);

        // Boxes that cannot be pressed: "TinyMCE Plugin", every "Metadata
        // Plugins" and "Import/Export Plugins" row; a pressable one as the
        // control (Rule 10). Each heading bold, followed by the number of
        // its rows, "(0)" over "No Items" (Rule 4).
        const rows = await list.read();
        expect(rows.map((c) => [c.heading, c.count, c.bold])).toEqual(rows.map((c) => [c.heading, String(c.rows.length), true]));
        await expect(list.box(TINYMCE.id)).toBeChecked();
        await expect(list.box(TINYMCE.id)).toBeDisabled();
        for (const heading of ['Metadata Plugins', 'Import/Export Plugins']) {
            const inCategory = rows.find((c) => c.heading === heading).rows;
            expect(inCategory.length, `${heading} has rows`).toBeGreaterThan(0);
            expect(inCategory.filter((r) => !(r.ticked && r.locked)).map((r) => r.name), `${heading}: unlocked or unticked rows`).toEqual([]);
        }
        await expect(list.box(GA.id)).toBeEnabled();
        await expect(list.box(GA.id)).not.toBeChecked();

        // The arrow opens a line with "Settings" and closes again (Rule 13).
        await expect(list.box(WEB_FEED.id)).toBeChecked();
        await list.openArrow(WEB_FEED.id);
        await expect(list.rowLinks(WEB_FEED.id)).toHaveText(['Settings']);
        await list.closeArrow(WEB_FEED.id);

        // Searching by text: the filter above the list; only "feed" rows,
        // every heading kept, its number counting the rows left, "No Items"
        // under the emptied ones, the filter hidden again (Rule 7; Fields).
        await expect(list.filterForm).toBeHidden();
        await list.openFilter();
        await expect(list.categorySelect.locator('option:checked')).toHaveText('All Categories');
        await expect(list.nameBox).toBeVisible();
        await expect(list.filterButton).toBeVisible();
        const formBox = await list.filterForm.boundingBox();
        const tableBox = await list.grid.locator('table').first().boundingBox();
        expect(formBox && tableBox && formBox.y + formBox.height <= tableBox.y + 1, 'the filter stands above the list').toBe(true);
        const feedOnly = sorted(
            landing.map((c) => {
                const names = c.names.filter((n) => /feed/i.test(n));
                return {heading: c.heading, empty: names.length ? null : 'No Items', names};
            }),
        );
        await list.search({text: 'feed'});
        await expect.poll(async () => sorted(await list.outline()), {timeout: T}).toEqual(feedOnly);
        expect(feedOnly.find((c) => c.heading === 'Generic Plugins').names).toContain(WEB_FEED.name);
        const counted = await list.read();
        expect(counted.map((c) => [c.heading, c.count])).toEqual(counted.map((c) => [c.heading, String(c.rows.length)]));
        await expect(list.filterForm).toBeHidden();

        // The filter opened again still holds "feed"; capitals and Enter: the
        // same rows (Rule 7).
        await list.openFilter();
        await expect(list.nameBox).toHaveValue('feed');
        await list.search({text: 'FEED', enter: true});
        await expect.poll(async () => sorted(await list.outline()), {timeout: T}).toEqual(feedOnly);

        // Searching by category: "Block Plugins" alone, with its rows; then
        // Quokka in that category: "No Items"; then everything back (Rule 7).
        await list.search({text: '', category: 'Block Plugins'});
        const blocks = landing.find((c) => c.heading === 'Block Plugins');
        expect(blocks.names.length).toBeGreaterThan(0);
        await expect.poll(async () => sorted(await list.outline()), {timeout: T}).toEqual(sorted([blocks]));
        await list.openFilter();
        await expect(list.categorySelect.locator('option:checked')).toHaveText('Block Plugins');
        await list.search({text: 'Quokka'});
        await expect
            .poll(async () => sorted(await list.outline()), {timeout: T})
            .toEqual([{heading: 'Block Plugins', empty: 'No Items', names: []}]);
        await list.search({text: '', category: 'All Categories'});
        await expect.poll(async () => sorted(await list.outline()), {timeout: T}).toEqual(sorted(landing));

        // Control: no "Delete" or "Upgrade" on the line, no "Upload A New
        // Plugin" at the title (Actors rows 7, 8).
        await list.openArrow(WEB_FEED.id);
        await expect(list.rowLinks(WEB_FEED.id)).toHaveText(['Settings']);
        await expect(list.rowLink(WEB_FEED.id, 'Delete')).toHaveCount(0);
        await expect(list.rowLink(WEB_FEED.id, 'Upgrade')).toHaveCount(0);
        await expect(list.headerLinks).toHaveText([SEARCH]);
        await expect(list.uploadLink).toHaveCount(0);
    });

    test("S2: switching a journal's plugin on and off", async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag(2, testInfo);
        const second = `${tag}b`;
        const mgr = `m${tag}`;
        await opsApi.createContext({tag, users: [manager(mgr)]});
        await opsApi.createContext({tag: second, users: [manager(`m${second}`)]});
        const mp = await signedIn(asUser, mgr);
        const ap = await signedIn(asUser, 'admin');
        const website = new WebsitePluginsPage(mp, tag);
        const list = website.list;

        // Given: the first server's "Server style sheet" of one rule
        // (footnote sc; no seed key).
        const settings = new WebsiteSettings(mp, tag);
        await settings.goto();
        const advanced = await settings.open('advanced');
        expect(await advanced.styleSheet.choose(RED_RULE)).toBe(200);
        await advanced.save();

        // Ticking: nothing asks, the enabled notice; ticked after a reload (Rule 8).
        await website.goto();
        await tickWithNotice(list, GA.id, GA.name);
        await expect(list.disableWindow).toHaveCount(0);
        await website.reload();
        await expect(list.box(GA.id)).toBeChecked();

        // The second server and the site: still unticked (Rule 11).
        const other = new WebsitePluginsPage(ap, second);
        await other.goto();
        await expect(other.list.box(GA.id)).not.toBeChecked();
        await expect(other.list.box(WEB_FEED.id)).toBeChecked();
        const site = new SitePluginsPage(ap);
        await site.goto();
        await expect(site.list.box(GA.id)).not.toBeChecked();
        await expect(site.list.row(WEB_FEED.id)).toBeVisible();

        // Unticking: "Disable" asks; "OK", the disabled notice; unticked
        // after a reload (Rule 9).
        const win = await list.pressTicked(GA.id);
        await expect(win.getByRole('heading')).toHaveText('Disable');
        await expect(win).toContainText(DISABLE_TEXT);
        await expect(win.getByRole('button')).toHaveText(['OK', 'Cancel']);
        await markNotices(mp);
        await list.confirmDisable(GA.id);
        await expectFreshNotice(mp, DISABLED(GA.name));
        await website.reload();
        await expect(list.box(GA.id)).not.toBeChecked();

        // The theme in use, unticked: "Default Theme" under "Theme Plugins",
        // "OK" in "Disable" (A8: its notice and the missing styling left
        // unasserted); the heading of "About the Server" is red by the
        // server's own style sheet (Rule 12).
        await expect(list.rowIn('Theme Plugins', THEME.id)).toBeVisible();
        await expect(list.rowName(THEME.id)).toHaveText(THEME.name);
        await list.pressTicked(THEME.id);
        await list.confirmDisable(THEME.id);
        const look = new PublicLook(mp, tag);
        await look.goto('/about');
        expect(await look.headingColour(ABOUT)).toBe(RED);

        // "The home page, the theme unticked" is {OJS}: not run on a
        // preprint server.

        // Control: ticked again, then "Cancel" in "Disable": the window
        // closes, nothing is sent, the box stays ticked, also after a
        // reload (Rule 9).
        await website.goto();
        await tickWithNotice(list, GA.id, GA.name);
        await list.pressTicked(GA.id);
        expect(await list.cancelDisable()).toEqual([]);
        await expect(list.box(GA.id)).toBeChecked();
        await website.reload();
        await expect(list.box(GA.id)).toBeChecked();
    });

    test("S3: the site's plugins @solo", async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag(3, testInfo);
        await opsApi.createContext({tag});
        const ap = await signedIn(asUser, 'admin');
        const site = new SitePluginsPage(ap);
        const list = site.list;
        try {
            // The tab: two inner tabs, "Installed Plugins" open; "Search" and
            // "Upload A New Plugin"; "Gateway Plugins" reads "No Items" (Rules 2, 4).
            await site.goto();
            await expect(site.innerTabs).toHaveText(INNER_TABS);
            await expect(site.innerTabs.nth(0)).toHaveAttribute('aria-selected', 'true');
            await expect(site.innerTabs.nth(1)).toHaveAttribute('aria-selected', 'false');
            await expect(list.title).toHaveText('Plugins');
            await expect(list.headerLinks).toHaveText([SEARCH, 'Upload A New Plugin']);
            await expect(list.emptyLine('Gateway Plugins')).toHaveText('No Items');
            await expect(list.emptyLine('Generic Plugins')).toBeHidden();
            await expect(list.box(GA.id)).not.toBeChecked();
            await expect(list.box(CBM.id)).not.toBeChecked();
            await expect(list.box(DEVELOPED_BY.id)).not.toBeChecked();

            // "Usage event": ticked, cannot be pressed; "Delete" and
            // "Upgrade" alone (Rules 10, 14).
            await expect(list.box(USAGE.id)).toBeChecked();
            await expect(list.box(USAGE.id)).toBeDisabled();
            await list.openArrow(USAGE.id);
            await expect(list.rowLinks(USAGE.id)).toHaveText(['Delete', 'Upgrade']);
            await list.closeArrow(USAGE.id);

            // "Custom Block Manager": "Delete" and "Upgrade" alone; ticked,
            // the notice and "Manage Custom Blocks" first (Rules 8, 13, 14).
            await list.openArrow(CBM.id);
            await expect(list.rowLinks(CBM.id)).toHaveText(['Delete', 'Upgrade']);
            await list.closeArrow(CBM.id);
            await tickWithNotice(list, CBM.id, CBM.name);
            await list.openArrow(CBM.id);
            await expect(list.rowLinks(CBM.id)).toHaveText(['Manage Custom Blocks', 'Delete', 'Upgrade']);
            await list.closeArrow(CBM.id);

            // Unticked again: "OK" in "Disable", the notice, "Delete" and
            // "Upgrade" alone again (Rules 9, 14).
            await untickWithNotice(list, CBM.id, CBM.name);
            await list.openArrow(CBM.id);
            await expect(list.rowLinks(CBM.id)).toHaveText(['Delete', 'Upgrade']);
            await list.closeArrow(CBM.id);

            // "Google Analytics Plugin": ticked, the notice; ticked after a
            // reload (Rule 8).
            await tickWithNotice(list, GA.id, GA.name);
            await site.reload();
            await expect(list.box(GA.id)).toBeChecked();

            // A sidebar block: the site's home page has no sidebar block
            // (Given; the read's control); ticked under "Block Plugins", the
            // notice; after a reload "Appearance" › "Setup" offers it in
            // "Sidebar"; ticked there and saved, the home page's sidebar shows
            // the block with its link (Rules 8, 14).
            const home = new SitePublicPage(ap);
            await home.goto();
            await expect(home.contextList).toBeVisible();
            expect(await home.sidebarBlocks()).toEqual([]);
            await site.goto();
            await expect(list.rowIn('Block Plugins', DEVELOPED_BY.id)).toBeVisible();
            await expect(list.rowName(DEVELOPED_BY.id)).toHaveText(DEVELOPED_BY.name);
            await tickWithNotice(list, DEVELOPED_BY.id, DEVELOPED_BY.name);
            await site.reload();
            await expect(list.box(DEVELOPED_BY.id)).toBeChecked();
            const setup = await site.site.appearanceSetup();
            await expect(setup.sidebar.row(DEVELOPED_BY.name)).toBeVisible();
            await expect(setup.sidebar.box(DEVELOPED_BY.name)).not.toBeChecked();
            await setup.sidebar.box(DEVELOPED_BY.name).check();
            await setup.save();
            await home.goto();
            await expect.poll(() => home.sidebarBlocks(), {timeout: T}).toEqual(['block_developed_by']);
            await expect(home.sidebar.locator('.block_developed_by').getByRole('link', {name: APP_NAME, exact: true})).toBeVisible();

            // Control: the scratch server's box is unticked (Rule 11).
            const server = new WebsitePluginsPage(ap, tag);
            await server.goto();
            await expect(server.list.box(GA.id)).not.toBeChecked();
            await expect(server.list.box(WEB_FEED.id)).toBeChecked();
        } finally {
            // Put back the site's "Sidebar" first, then the ticks through the
            // site's own list (footnote sc: "Setup" refuses a save while a
            // placed block's plugin is off).
            await site.site.gotoFromAdministration();
            const setup = await site.site.appearanceSetup();
            const placed = (await setup.sidebar.read()).some((row) => row.label === DEVELOPED_BY.name && row.checked);
            if (placed) {
                await setup.sidebar.box(DEVELOPED_BY.name).uncheck();
                await setup.save();
            }
            await site.goto();
            for (const plugin of [DEVELOPED_BY, GA, CBM]) {
                if (await list.box(plugin.id).isChecked()) {
                    await list.pressTicked(plugin.id);
                    await list.confirmDisable(plugin.id);
                }
            }
        }
    });

    test('S4: a new plugin uploaded @solo', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag(4, testInfo);
        const run = tag.slice(-6);
        const mgr = `m${tag}`;
        await opsApi.createContext({tag, users: [manager(mgr)]});

        // The packages, as files on the computer (Given; footnote sc).
        const dir = testInfo.outputPath('packages');
        fs.mkdirSync(dir, {recursive: true});
        const testPlugin = pluginNames(`u62s4test${run}`);
        const rootPlugin = pluginNames(`u62s4root${run}`);
        const reportPlugin = pluginNames(`u62s4report${run}`);
        const nover = `u62s4nover${run}`;
        const notPlugin = `u62s4bad${run}`;
        products.push(testPlugin.product, rootPlugin.product, reportPlugin.product, nover, notPlugin);
        const pkg = {
            test100: buildPlugin(dir, {product: testPlugin.product, version: '1.0.0.0', displayName: HARBOUR_TEST}),
            test101: buildPlugin(dir, {product: testPlugin.product, version: '1.0.1.0', displayName: HARBOUR_TEST}),
            root: buildPlugin(dir, {product: rootPlugin.product, version: '1.0.0.0', displayName: HARBOUR_ROOT, enabled: true, atRoot: true}),
            report: buildPlugin(dir, {
                product: reportPlugin.product,
                version: '1.0.0.0',
                displayName: HARBOUR_REPORT,
                category: 'reports',
                packing: 'zip',
            }),
            empty: buildEmptyFile(dir),
            nover: buildNoVersion(dir, nover),
            notPlugin: buildNotAPlugin(dir, notPlugin),
        };

        const ap = await signedIn(asUser, 'admin');
        const mp = await signedIn(asUser, mgr);
        const website = new WebsitePluginsPage(ap, tag);
        const list = website.list;

        // The Site Administrator's list: "Upload A New Plugin" beside
        // "Search"; "Usage event" ticked and locked under "Generic Plugins";
        // "Web Feed Plugin": "Settings", "Delete", "Upgrade" (Rules 6, 13).
        await website.goto();
        await expect(list.headerLinks).toHaveText([SEARCH, 'Upload A New Plugin']);
        await expect(list.rowIn('Generic Plugins', USAGE.id)).toBeVisible();
        await expect(list.rowName(USAGE.id)).toHaveText(USAGE.name);
        await expect(list.box(USAGE.id)).toBeChecked();
        await expect(list.box(USAGE.id)).toBeDisabled();
        await list.openArrow(WEB_FEED.id);
        await expect(list.rowLinks(WEB_FEED.id)).toHaveText(['Settings', 'Delete', 'Upgrade']);
        await list.closeArrow(WEB_FEED.id);

        // "Upload A New Plugin", "Cancel": the window's parts; the list as
        // it was (Rule 15; Fields). The missing line is A2's, unasserted.
        const before = await list.outline();
        let win = await list.openUpload();
        await expect(win.heading).toHaveText('Upload A New Plugin');
        await expect(win.fieldLabel).toHaveText(/^\s*Select plugin file\s*\*\s*$/);
        await expect(win.dropText).toBeVisible();
        await expect(win.uploadButton).toBeVisible();
        await expect(win.cancelLink).toBeVisible();
        await expect(win.saveButton).toBeVisible();
        await expect(win.requiredLine).toBeVisible();
        const saveBox = await win.saveButton.boundingBox();
        const lineBox = await win.requiredLine.boundingBox();
        expect(saveBox && lineBox && lineBox.y >= saveBox.y + saveBox.height - 1, 'the asterisk line stands under "Save"').toBe(true);
        await win.cancelLink.click();
        await expect(win.dialog).toHaveCount(0);
        await pastModalCloseWindow(ap);
        expect(await list.outline()).toEqual(before);

        // An empty file: "File size error.", the button still "Upload File",
        // nothing sent; "Save" asks for a file; "Cancel" (Fields).
        win = await list.openUpload();
        expect(await win.chooseRefused(pkg.empty, FILE_SIZE_ERROR)).toEqual([]);
        await markNotices(ap);
        await win.save();
        await expectFreshNotice(ap, NO_FILE);
        await win.cancelLink.click();
        await expect(win.dialog).toHaveCount(0);
        await pastModalCloseWindow(ap);

        // No file chosen: the window stays, the refusal notice (Rule 17).
        win = await list.openUpload();
        await markNotices(ap);
        await win.save();
        await expect(win.heading).toBeVisible();
        const noFile = await expectFreshNotice(ap, NO_FILE);
        await expect(noFile).toHaveClass(/pkpNotification--warning/);

        // The new plugin: "Change File", "Save": the window closes, the
        // notice, listed under "Generic Plugins", unticked (Rule 16).
        await win.chooseFile(pkg.test100);
        await markNotices(ap);
        await win.save();
        await expect(win.dialog).toHaveCount(0);
        await expectFreshNotice(ap, INSTALLED('1.0.0.0'));
        await expect(list.rowIn('Generic Plugins', testPlugin.id)).toBeVisible({timeout: T});
        await expect(list.rowName(testPlugin.id)).toHaveText(HARBOUR_TEST);
        await expect(list.box(testPlugin.id)).not.toBeChecked();
        await pastModalCloseWindow(ap);

        // Every list: the site's, and the Settings Wizard's (Rules 3, 16).
        const site = new SitePluginsPage(ap);
        await site.goto();
        await expect(site.list.rowIn('Generic Plugins', testPlugin.id)).toBeVisible();
        await expect(site.list.box(testPlugin.id)).not.toBeChecked();
        const wizard = new WizardPluginsPage(ap);
        await wizard.goto(scratchName(tag));
        await expect(wizard.innerTabs).toHaveText(INNER_TABS);
        await expect(wizard.list.rowIn('Generic Plugins', testPlugin.id)).toBeVisible();
        await expect(wizard.list.rowName(testPlugin.id)).toHaveText(HARBOUR_TEST);
        await expect(wizard.list.box(testPlugin.id)).not.toBeChecked();

        // Already installed: the same version, then a newer one; still
        // listed once, unticked (Rule 17).
        await website.goto();
        await markNotices(ap);
        await list.upload(pkg.test100);
        await expectFreshNotice(ap, UP_TO_DATE);
        await markNotices(ap);
        await list.upload(pkg.test101);
        await expectFreshNotice(ap, PLEASE_UPGRADE);
        await expect(list.row(testPlugin.id)).toHaveCount(1);
        await expect(list.box(testPlugin.id)).not.toBeChecked();

        // Not a plugin package: no "version.xml", then one naming no
        // plugin; no row added (Rule 17).
        const count = await list.pluginRows.count();
        expect(count).toBeGreaterThan(0);
        await markNotices(ap);
        await list.upload(pkg.nover);
        await expectFreshNotice(ap, NO_FOLDER);
        await markNotices(ap);
        await list.upload(pkg.notPlugin);
        await expectFreshNotice(ap, INVALID);
        await expect(list.pluginRows).toHaveCount(count);

        // Files at the archive's root: installed, listed ticked (Rule 16; Fields).
        await markNotices(ap);
        await list.upload(pkg.root);
        await expectFreshNotice(ap, INSTALLED('1.0.0.0'));
        await expect(list.rowIn('Generic Plugins', rootPlugin.id)).toBeVisible({timeout: T});
        await expect(list.rowName(rootPlugin.id)).toHaveText(HARBOUR_ROOT);
        await expect(list.box(rootPlugin.id)).toBeChecked();

        // A report plugin, packed as ".zip": "Report Plugins", empty until
        // now, lists it with a ticked box that cannot be pressed (Rules 10,
        // 16; Fields).
        await expect(list.emptyLine('Report Plugins')).toHaveText('No Items');
        await markNotices(ap);
        await list.upload(pkg.report);
        await expectFreshNotice(ap, INSTALLED('1.0.0.0'));
        await expect(list.rowIn('Report Plugins', reportPlugin.id)).toBeVisible({timeout: T});
        await expect(list.rowName(reportPlugin.id)).toHaveText(HARBOUR_REPORT);
        await expect(list.box(reportPlugin.id)).toBeChecked();
        await expect(list.box(reportPlugin.id)).toBeDisabled();

        // Deleted while ticked, then uploaded again: the row leaves the list,
        // then is listed, ticked this time (Rules 16, 21).
        await list.tick(testPlugin.id);
        await list.openDelete(testPlugin.id);
        await list.confirmDelete();
        await expect(list.row(testPlugin.id)).toHaveCount(0, {timeout: T});
        await expect(list.rowIn('Generic Plugins', rootPlugin.id)).toBeVisible();
        await pastModalCloseWindow(ap);
        await markNotices(ap);
        await list.upload(pkg.test100);
        await expectFreshNotice(ap, INSTALLED('1.0.0.0'));
        await expect(list.rowIn('Generic Plugins', testPlugin.id)).toBeVisible({timeout: T});
        await expect(list.rowName(testPlugin.id)).toHaveText(HARBOUR_TEST);
        await expect(list.box(testPlugin.id)).toBeChecked();

        // Control: the Preprint Server manager's list shows the three, all
        // ticked, and no "Upload A New Plugin" (Rule 10; Side effects
        // bullet 2; Actors row 8).
        const mine = new WebsitePluginsPage(mp, tag);
        await mine.goto();
        await expect(mine.list.rowIn('Generic Plugins', testPlugin.id)).toBeVisible();
        await expect(mine.list.box(testPlugin.id)).toBeChecked();
        await expect(mine.list.rowIn('Generic Plugins', rootPlugin.id)).toBeVisible();
        await expect(mine.list.box(rootPlugin.id)).toBeChecked();
        await expect(mine.list.rowIn('Report Plugins', reportPlugin.id)).toBeVisible();
        await expect(mine.list.box(reportPlugin.id)).toBeChecked();
        await expect(mine.list.headerLinks).toHaveText([SEARCH]);
        await expect(mine.list.uploadLink).toHaveCount(0);

        // Put back: the three plugins deleted through their rows (footnote sc).
        for (const plugin of [testPlugin, rootPlugin, reportPlugin]) {
            await list.openDelete(plugin.id);
            await list.confirmDelete();
            await expect(list.row(plugin.id)).toHaveCount(0, {timeout: T});
            await pastModalCloseWindow(ap);
        }
    });

    test('S5: a plugin upgraded, then deleted @solo', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag(5, testInfo);
        const run = tag.slice(-6);
        await opsApi.createContext({tag});

        // The packages (Given; footnote sc).
        const dir = testInfo.outputPath('packages');
        fs.mkdirSync(dir, {recursive: true});
        const testPlugin = pluginNames(`u62s5test${run}`);
        const blockPlugin = pluginNames(`u62s5block${run}`);
        const otherPlugin = pluginNames(`u62s5other${run}`);
        const tablePlugin = pluginNames(`u62s5table${run}`);
        products.push(testPlugin.product, blockPlugin.product, otherPlugin.product, tablePlugin.product);
        // The file the 1.0.1.0 upgrade step appends its line to (footnote sc).
        const stepFile = path.join(dir, 'upgrade-step.txt');
        const stepLine = `Harbour upgrade step ${testPlugin.product}`;
        fs.rmSync(stepFile, {force: true});
        const pkg = {
            test100: buildPlugin(dir, {product: testPlugin.product, version: '1.0.0.0', displayName: HARBOUR_TEST}),
            test101: buildUpgradeWithStep(dir, {product: testPlugin.product, displayName: HARBOUR_TEST, stepFile, line: stepLine}),
            block: buildPlugin(dir, {product: blockPlugin.product, version: '1.0.0.0', displayName: HARBOUR_BLOCK, category: 'blocks'}),
            other: buildPlugin(dir, {product: otherPlugin.product, version: '1.0.0.0', displayName: HARBOUR_OTHER}),
            table: buildTablePlugin(dir, {product: tablePlugin.product, displayName: HARBOUR_TABLE}),
        };

        const ap = await signedIn(asUser, 'admin');
        const website = new WebsitePluginsPage(ap, tag);
        const list = website.list;

        // Given: "Harbour Test Plugin" 1.0.0.0 installed and ticked on the
        // scratch server's list (footnote sc).
        await website.goto();
        await markNotices(ap);
        await list.upload(pkg.test100);
        await expectFreshNotice(ap, INSTALLED('1.0.0.0'));
        await expect(list.rowIn('Generic Plugins', testPlugin.id)).toBeVisible({timeout: T});
        await list.tick(testPlugin.id);

        // "Upgrade Plugin": the line ends with "Delete" and "Upgrade"; the
        // window's line above the file field; "Close" (Rules 15, 18).
        await website.reload();
        await list.openArrow(testPlugin.id);
        await expect(list.rowLinks(testPlugin.id)).toHaveText(['Delete', 'Upgrade']);
        let win = await list.openUpgrade(testPlugin.id);
        await expect(win.heading).toHaveText('Upgrade Plugin');
        expect(await win.formText()).toMatch(new RegExp(`^${esc(UPGRADE_LINE.replace(/\s+/g, ' '))} Select plugin file`));
        await win.closeButton.click();
        await expect(win.dialog).toHaveCount(0);
        await pastModalCloseWindow(ap);
        await expect(list.box(testPlugin.id)).toBeChecked();
        await expect(list.rowName(testPlugin.id)).toHaveText(HARBOUR_TEST);

        // Another category's plugin, then another plugin: refused, still
        // ticked (Rule 19).
        await markNotices(ap);
        await list.upgrade(testPlugin.id, pkg.block);
        await expectFreshNotice(ap, WRONG_CATEGORY);
        await expect(list.box(testPlugin.id)).toBeChecked();
        await markNotices(ap);
        await list.upgrade(testPlugin.id, pkg.other);
        await expectFreshNotice(ap, WRONG_NAME);
        await expect(list.box(testPlugin.id)).toBeChecked();
        await expect(list.row(otherPlugin.id)).toHaveCount(0);
        await expect(list.row(blockPlugin.id)).toHaveCount(0);
        // Neither refused upgrade ran a step: the step's file is not there yet.
        expect(linesOf(stepFile), 'the step file before the 1.0.1.0 upgrade').toEqual([]);

        // The newer version: upgraded, still ticked (Rule 18).
        await markNotices(ap);
        await list.upgrade(testPlugin.id, pkg.test101);
        await expectFreshNotice(ap, UPGRADED('1.0.1.0'));
        await expect(list.box(testPlugin.id)).toBeChecked();

        // The upgrade's own step: its file holds its line, once (Rule 18;
        // footnote sc). The upgrade's answer came before the notice, so the
        // file is settled.
        expect(linesOf(stepFile), 'the step file after the 1.0.1.0 upgrade').toEqual([stepLine]);

        // From the server's command line: the 1.0.2.0 files put in the
        // plugin's folder in place of the 1.0.1.0 ones, then
        // `installPluginVersion.php` from the app's directory against the
        // worker's test config; the recorded version reads 1.0.2.0 and the
        // 1.0.2.0 installation step's table is there (1.0.1.0 current and
        // no table before the run, the reads' controls); a reload: the
        // row's description reads 1.0.2.0's
        // (Rule 18b; footnotes sc, x, y). No description is read before the
        // tool: the spec claims none there, and the recorded version is the
        // before-read's control.
        const appRoot = process.env.PKP_APP_ROOT || '';
        const folder = path.join(appRoot, 'plugins', 'generic', testPlugin.product);
        const cliTable = `${testPlugin.product}_cli`;
        expect(versionsOf(testPlugin.product).filter((v) => v.endsWith('current=1')), 'the current version before the tool').toEqual([
            '1.0.1.0 current=1',
        ]);
        expect(hasTable(cliTable), 'no 1.0.2.0 table before the tool').toBe(false);
        const v102 = buildCliVersion(dir, {product: testPlugin.product, displayName: HARBOUR_TEST});
        expect(fs.existsSync(path.join(folder, 'version.xml')), 'the plugin folder the upload made').toBe(true);
        fs.rmSync(folder, {recursive: true, force: true});
        fs.cpSync(v102, folder, {recursive: true});
        const cli = spawnSync('php', ['lib/pkp/tools/installPluginVersion.php', `plugins/generic/${testPlugin.product}/version.xml`], {
            cwd: appRoot,
            env: process.env,
            encoding: 'utf8',
            timeout: 120_000,
        });
        expect(cli.status, `installPluginVersion.php: ${cli.stdout}${cli.stderr}`).toBe(0);
        const recorded = versionsOf(testPlugin.product);
        expect(recorded.filter((v) => v.endsWith('current=1')), 'the current version after the tool').toEqual(['1.0.2.0 current=1']);
        expect(recorded, 'the versions recorded after the tool').toContain('1.0.2.0 current=1');
        expect(hasTable(cliTable), 'the 1.0.2.0 table after the tool').toBe(true);
        // The reload, repeated until the worker server compiles the new
        // files: a server with OPcache on (CI's `php -S` workers) rechecks a
        // PHP file at most every 2 s (`opcache.revalidate_freq`), so a reload
        // sent within that window of the swap still runs the 1.0.1.0 class
        // (CI run 46362352804). The exact text is the claim and its negative
        // at once: 1.0.2.0's description, not 1.0.1.0's.
        await expect(async () => {
            await website.reload();
            await expect(list.rowIn('Generic Plugins', testPlugin.id)).toBeVisible();
            await expect(list.rowName(testPlugin.id)).toHaveText(HARBOUR_TEST);
            await expect(list.rowDescription(testPlugin.id)).toHaveText(DESCRIBED('1.0.2.0'), {timeout: 1_000});
        }).toPass({intervals: [1_000, 2_000], timeout: T});

        // "Delete", "Cancel": the window, nothing sent, the row stays (Rule 21).
        let confirm = await list.openDelete(testPlugin.id);
        await expect(confirm.getByRole('heading')).toHaveText('Delete');
        await expect(confirm).toContainText(DELETE_TEXT);
        await expect(confirm.getByRole('button')).toHaveText(['OK', 'Cancel']);
        const sent = [];
        const onRequest = (r) => {
            if (/delete-plugin/.test(r.url())) sent.push(r.url());
        };
        ap.on('request', onRequest);
        await confirm.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(list.deleteWindow).toHaveCount(0);
        await expect(list.row(testPlugin.id)).toBeVisible();
        ap.off('request', onRequest);
        expect(sent).toEqual([]);
        await pastModalCloseWindow(ap);

        // "Delete", "OK": the notice, the row gone (Rule 21; A7 either spelling).
        confirm = await list.openDelete(testPlugin.id);
        await markNotices(ap);
        await list.confirmDelete();
        await expectFreshNotice(ap, DELETED(HARBOUR_TEST));
        await expect(list.row(testPlugin.id)).toHaveCount(0, {timeout: T});

        // An older version, after "Delete": the downgrade refused, no row
        // added; "Google Analytics Plugin" as the control (Rule 17).
        await pastModalCloseWindow(ap);
        await markNotices(ap);
        await list.upload(pkg.test101);
        await expectFreshNotice(ap, DOWNGRADE(testPlugin.product, '1.0.2.0', '1.0.1.0'));
        await expect(list.rowIn('Generic Plugins', GA.id)).toBeVisible();
        await expect(list.row(testPlugin.id)).toHaveCount(0);

        // A plugin's table, after "Delete": "Harbour Table Plugin" uploaded
        // only now (footnote sc: every later install runs its step again),
        // installed and listed under "Generic Plugins"; its table there (none
        // before the upload, the read's control); "Delete", "OK": the row
        // leaves the list, the table stays (Rule 21; footnotes sc, x).
        const table = `${tablePlugin.product}_t`;
        expect(hasTable(table), 'no table before the upload').toBe(false);
        await markNotices(ap);
        await list.upload(pkg.table);
        await expectFreshNotice(ap, INSTALLED('1.0.0.0'));
        await expect(list.rowIn('Generic Plugins', tablePlugin.id)).toBeVisible({timeout: T});
        await expect(list.rowName(tablePlugin.id)).toHaveText(HARBOUR_TABLE);
        expect(hasTable(table), 'the table after the install').toBe(true);
        await list.openDelete(tablePlugin.id);
        await markNotices(ap);
        await list.confirmDelete();
        await expectFreshNotice(ap, DELETED(HARBOUR_TABLE));
        await expect(list.row(tablePlugin.id)).toHaveCount(0, {timeout: T});
        await expect(list.rowIn('Generic Plugins', GA.id)).toBeVisible();
        expect(hasTable(table), 'the table after "Delete"').toBe(true);

        // The site's list: no row; "Google Analytics Plugin" as the control
        // (Rule 21; Side effects bullet 2).
        const site = new SitePluginsPage(ap);
        await site.goto();
        await expect(site.list.rowIn('Generic Plugins', GA.id)).toBeVisible();
        await expect(site.list.row(testPlugin.id)).toHaveCount(0);

        // Control: the scratch server's list after a reload (Rule 21).
        await website.goto();
        await expect(list.rowIn('Generic Plugins', GA.id)).toBeVisible();
        await expect(list.row(testPlugin.id)).toHaveCount(0);
    });

    test('S6: the Plugin Gallery with a list in place @solo', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag(6, testInfo);
        const mgr = `m${tag}`;
        await opsApi.createContext({tag, users: [manager(mgr)]});

        // The gallery's list (footnotes sc, td22): two plugins with a release
        // for this application's version, one with a release for 3.1.0.0
        // alone; product names of this run, so none is installed. Every
        // maintainer carries an address and an institution: without one the
        // details answer 500 (T-ojs-2).
        const {application, version} = galleryApplication();
        const release = (compatible, notes) => [{version: '1.0.0.0', date: '2026-12-07', compatible, notes}];
        const xml = galleryXml(application, [
            {
                category: 'generic',
                product: `beacon${tag}`,
                name: BEACON,
                homepage: 'https://beacon.example.org',
                summary: 'Sends a beacon.',
                description: 'A plugin of the gallery tests.',
                maintainer: {name: 'Beacon Maintainer', institution: 'Harbour Institute', email: 'beacon@mail.test'},
                releases: release(version, 'First release.'),
            },
            {
                category: 'blocks',
                product: `lantern${tag}`,
                name: LANTERN,
                homepage: 'https://lantern.example.org',
                summary: 'Lights a lantern.',
                description: LONG_DESCRIPTION,
                maintainer: {name: 'Lantern Maintainer', institution: 'Harbour Institute', email: 'lantern@mail.test'},
                releases: release(version, 'The first lantern release.'),
            },
            {
                category: 'generic',
                product: `anchor${tag}`,
                name: ANCHOR,
                homepage: 'https://anchor.example.org',
                summary: 'Drops an anchor.',
                description: 'An old plugin of the gallery tests.',
                maintainer: {name: 'Anchor Maintainer', institution: 'Harbour Institute', email: 'anchor@mail.test'},
                releases: release('3.1.0.0', 'An old release.'),
            },
        ]);
        try {
            stageGallery(testInfo.outputPath('gallery'), xml);
            const ap = await signedIn(asUser, 'admin');
            const website = new WebsitePluginsPage(ap, tag);

            // The list: the "Plugin Gallery" tab; the filter above the list
            // titled "Plugin Gallery"; the columns; "Beacon Gallery Plugin"
            // with its summary, "Lantern Gallery Plugin", each with an empty
            // "Status"; "Anchor Gallery Plugin" not listed (Rule 22; Fields).
            await website.goto();
            const gallery = await website.openGallery();
            await expect(website.innerTabs).toHaveText(INNER_TABS);
            await expect(gallery.title).toHaveText('Plugin Gallery');
            // The filter is hidden at first behind the list's "Search"
            // (T-ojs-1, the "Installed Plugins" shape); "Search" shows it.
            await expect(gallery.headerLinks).toHaveText([SEARCH]);
            await expect(gallery.filterForm).toBeHidden();
            await gallery.openFilter();
            await expect(gallery.categorySelect.locator('option:checked')).toHaveText('All Categories');
            await expect(gallery.textBox).toBeVisible();
            await expect(gallery.filterButton).toBeVisible();
            const formBox = await gallery.filterForm.boundingBox();
            const tableBox = await gallery.table.boundingBox();
            expect(formBox && tableBox && formBox.y + formBox.height <= tableBox.y + 1, 'the filter stands above the list').toBe(true);
            await expect(gallery.columns).toHaveText(GALLERY_COLUMNS);
            await expect(gallery.row(BEACON)).toBeVisible();
            await expect(gallery.rowDescription(BEACON)).toHaveText(exact('Sends a beacon.'));
            await expect(gallery.rowStatus(BEACON)).toHaveText(/^\s*$/);
            await expect(gallery.row(LANTERN)).toBeVisible();
            await expect(gallery.rowStatus(LANTERN)).toHaveText(/^\s*$/);
            // The absence, bounded by the list the same fetch drew (M4).
            await expect(gallery.row(ANCHOR)).toHaveCount(0);
            await expect.poll(async () => (await gallery.names.allInnerTexts()).map((n) => n.trim()).sort(), {timeout: T}).toEqual([BEACON, LANTERN]);

            // Searching by text: LANTERN leaves "Lantern Gallery Plugin" alone
            // (Rule 24).
            await gallery.search({text: 'LANTERN'});
            await expect(gallery.names).toHaveText([exact(LANTERN)]);
            await expect(gallery.filterForm).toBeHidden();

            // A long description: cut short with "Read More" under it, its last
            // sentence out of sight; "Read More" shows it to its end (Rule 25;
            // Fields).
            const lantern = await gallery.openDetails(LANTERN);
            await expect(lantern.readMoreButton).toBeVisible();
            expect(await lantern.descriptionShows(LONG_DESCRIPTION.slice(0, 20)), 'the description starts in sight').toBe(true);
            expect(await lantern.descriptionShows(LONG_DESCRIPTION_END), 'its end is cut off').toBe(false);
            await lantern.readMore();
            expect(await lantern.descriptionShows(LONG_DESCRIPTION_END), 'its end after "Read More"').toBe(true);
            await lantern.close();

            // Searching by category: "Search" again, the box (still LANTERN,
            // T-ojs-1) cleared, "Generic Plugins" leaves
            // "Beacon Gallery Plugin" alone (Rule 24).
            await gallery.openFilter();
            await expect(gallery.textBox).toHaveValue('LANTERN');
            await gallery.search({text: '', category: 'Generic Plugins'});
            await expect(gallery.names).toHaveText([exact(BEACON)]);

            // A plugin's details: the window headed with the name; at its left
            // the maintainer, the home page as a link and the description; in
            // a box at its right "Install" where a status sentence would be,
            // then the release line with its notes under it. "Install" is not
            // pressed (Rules 25, 26; Fields).
            const details = await gallery.openDetails(BEACON);
            await expect(details.heading).toHaveText(BEACON);
            await expect(details.installButton).toBeVisible();
            await expect(details.statusSentence).toHaveCount(0);
            await expect(details.release).toHaveText(exact('v1.0.0.0 released on 2026-12-07'));
            await expect(details.releaseNotes).toHaveText(exact('First release.'));
            const [installTop, releaseTop, notesTop] = await details.tops([details.installButton, details.release, details.releaseNotes]);
            expect(installTop < releaseTop && releaseTop < notesTop, '"Install" first, then the release line, its notes under it').toBe(true);
            await expect(details.maintainer).toHaveText(exact('Beacon Maintainer'));
            await expect(details.homepage).toHaveText(exact('https://beacon.example.org'));
            await expect(details.homepage).toHaveAttribute('href', 'https://beacon.example.org');
            await expect(details.description).toHaveText(exact('A plugin of the gallery tests.'), {useInnerText: true});
            const [box] = await details.places([details.statusBlock]);
            for (const part of await details.textPlaces([details.maintainer, details.homepage, details.description])) {
                expect(part.x + part.width, 'the words at the left end before the box at the right').toBeLessThanOrEqual(box.x + 1);
            }
            await details.close();

            // Control: the scratch server's Preprint Server manager reads the
            // status sentence in the box at the right of the same plugin's
            // details, where "Install" stood, and is offered no "Install"
            // (Rules 25, 26; Actors row 10).
            const mp = await signedIn(asUser, mgr);
            const managerSite = new WebsitePluginsPage(mp, tag);
            await managerSite.goto();
            const managerGallery = await managerSite.openGallery();
            await expect(managerGallery.row(BEACON)).toBeVisible();
            const managerDetails = await managerGallery.openDetails(BEACON);
            await expect(managerDetails.heading).toHaveText(BEACON);
            await expect(managerDetails.statusSentence).toHaveText(exact(NOT_INSTALLED));
            await expect(managerDetails.installButton).toHaveCount(0);
            await expect(managerDetails.dialog.getByText('Install', {exact: true})).toHaveCount(0);
            const [sentenceTop, managerReleaseTop] = await managerDetails.tops([managerDetails.statusSentence, managerDetails.release]);
            expect(sentenceTop < managerReleaseTop, 'the status sentence above the release line').toBe(true);
            const [managerBox] = await managerDetails.places([managerDetails.statusBlock]);
            const [author] = await managerDetails.textPlaces([managerDetails.maintainer]);
            expect(author.x + author.width, 'the box stands at the right').toBeLessThanOrEqual(managerBox.x + 1);
        } finally {
            forgetGallery();
        }
    });
});
