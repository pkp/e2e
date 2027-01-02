// U62 on stable-3_5_0, claim check, chunk K3: scratch plugin packages of our own (no third-party code), built at run time.
// Requiring this runs nothing. build(dir, spec) writes an archive and returns its path; spec:
//   product   folder and product name (letters and digits)        cat   generic | themes | blocks | reports | paymethod | oaiMetadataFormats | gateways | metadata | importexport
//   version   '1.0.0.0'      name, desc   what the list shows     on    its code reports it enabled
//   step      its own installation step (getInstallMigration()): 'ok' makes the table <product>_t; 'fail' makes it and then writes to
//             a table that is not there; 'error' makes it and then calls a method PHP does not know (a PHP Error, not an Exception);
//             'rows' makes the table when it is missing and adds one row every time it runs
//   marker    a file every run of the step appends a JSON line to  filter  carries an empty filter/filterConfig.xml
//   installXml, upgradeXml   the text of those files               locale  ships locale/en/locale.po and reads its name from it
//   less      a colour: a theme's own .less sheet                  override  'home' | 'header': a theme that replaces that page part with one
//             that includes a template only the theme has (appRoot needed)
//   root      files at the archive's root, no folder               deep   the plugin's folder one folder further down
//   as        the archive's file name (default <product>-<version>.tar.gz); .zip, .tgz and .tar are packed as such
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');

const BASE = {
    generic: ['PKP\\plugins\\GenericPlugin', ''],
    themes: ['PKP\\plugins\\ThemePlugin', ''],
    blocks: ['PKP\\plugins\\BlockPlugin', ''],
    reports: ['PKP\\plugins\\ReportPlugin', '    public function display($args, $request) {}\n'],
    paymethod: ['PKP\\plugins\\PaymethodPlugin', '    public function getPaymentForm($context, $queuedPayment) { return null; }\n    public function saveSettings(string $hookName, array $args) {}\n    public function handle($args, $request) {}\n'],
    gateways: ['PKP\\plugins\\GatewayPlugin', '    public function fetch($args, $request) { return false; }\n'],
    metadata: ['PKP\\plugins\\MetadataPlugin', '    public function supportsFormat($format) { return false; }\n    public function getSchemaObject($format) { return null; }\n'],
    importexport: ['PKP\\plugins\\ImportExportPlugin', '    public function executeCLI($scriptName, &$args) {}\n    public function usage($scriptName) {}\n'],
    oaiMetadataFormats: ['PKP\\plugins\\OAIMetadataFormatPlugin', '    public static function getMetadataPrefix() { return "k3x"; }\n    public static function getSchema() { return "http://example.org/k3.xsd"; }\n    public static function getNamespace() { return "http://example.org/k3"; }\n    public function getFormatClass() { return \\PKP\\oai\\OAIMetadataFormat::class; }\n'],
};
const classOf = (product) => `${product.charAt(0).toUpperCase()}${product.slice(1)}Plugin`;
const idOf = (product) => classOf(product).toLowerCase();
const versionXml = ({product, cat = 'generic', version = '1.0.0.0', type}) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE version SYSTEM "../../../lib/pkp/dtd/pluginVersion.dtd">
<version>
	<application>${product}</application>
	<type>${type || `plugins.${cat}`}</type>
	<release>${version}</release>
	<date>2027-01-02</date>
	<lazy-load>1</lazy-load>
	<class>${classOf(product)}</class>
</version>
`;

function files(s) {
    const {product, cat = 'generic', version = '1.0.0.0', name, desc = `Scratch plugin of the U62 K3 check, version ${version}.`} = s;
    const cls = classOf(product), ns = `APP\\plugins\\${cat}\\${product}`, [base, extra] = BASE[cat];
    const named = !['generic', 'themes', 'blocks', 'paymethod'].includes(cat); // no getName() of their own
    const out = {'version.xml': versionXml(s), 'index.php': `<?php\nrequire_once __DIR__ . '/${cls}.php';\nreturn new \\${ns}\\${cls}();\n`};
    out[`${cls}.php`] = `<?php
namespace ${ns};

${s.step ? `require_once __DIR__ . '/${cls}Migration.php';\n` : ''}
class ${cls} extends \\${base}
{
${cat === 'themes' ? `    public function init()\n    {\n        $this->setParent('defaultthemeplugin');\n${s.less ? `        $this->addStyle('${product}style', 'styles/k3.less');\n` : ''}    }\n` : ''}${named ? `    public function getName() { return '${idOf(product)}'; }\n` : ''}${s.on ? '    public function getEnabled($contextId = null) { return true; }\n' : ''}${extra}    public function getDisplayName()
    {
        return ${s.locale ? `__('plugins.${cat}.${product}.name')` : `'${name}'`};
    }

    public function getDescription()
    {
        return '${desc}';
    }
${s.step ? `\n    public function getInstallMigration()\n    {\n        return new ${cls}Migration();\n    }\n` : ''}}
`;
    if (s.step) {
        out[`${cls}Migration.php`] = `<?php
namespace ${ns};

use Illuminate\\Support\\Facades\\DB;
use Illuminate\\Support\\Facades\\Schema;

class ${cls}Migration extends \\Illuminate\\Database\\Migrations\\Migration
{
    private function mark(string $what, string $message = ''): void
    {
        file_put_contents(${JSON.stringify(s.marker)}, json_encode(['product' => '${product}', 'what' => $what, 'message' => substr($message, 0, 200)]) . "\\n", FILE_APPEND);
    }

    public function up(): void
    {
        $this->mark('up');
        try {
${s.step === 'rows' ? `            if (!Schema::hasTable('${product}_t')) {
                Schema::create('${product}_t', fn ($table) => $table->bigIncrements('id'));
            }
            DB::statement('INSERT INTO ${product}_t DEFAULT VALUES');
` : `            Schema::create('${product}_t', fn ($table) => $table->bigIncrements('id'));
            $this->mark('created');
`}${s.step === 'fail' ? `            DB::statement('INSERT INTO ${product}_t_missing (id) VALUES (1)');\n` : ''}${s.step === 'error' ? '            $this->noSuchMethod();\n' : ''}            $this->mark('done');
        } catch (\\Throwable $e) {
            $this->mark('threw', get_class($e) . ': ' . $e->getMessage());
            throw $e;
        }
    }

    public function down(): void {}
}
`;
    }
    if (s.filter) out['filter/filterConfig.xml'] = '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE filterConfig SYSTEM "../../../../lib/pkp/dtd/filterConfig.dtd">\n<filterConfig>\n</filterConfig>\n';
    if (s.installXml) out['install.xml'] = s.installXml;
    if (s.upgradeXml) out['upgrade.xml'] = s.upgradeXml;
    if (s.locale) out['locale/en/locale.po'] = `msgid ""\nmsgstr ""\n"Language: en\\n"\n"Content-Type: text/plain; charset=UTF-8\\n"\n\nmsgid "plugins.${cat}.${product}.name"\nmsgstr "${name}"\n`;
    if (s.less) out['styles/k3.less'] = `@k3: ${s.less};\nbody { border-top: 9px solid @k3; }\n`;
    if (s.override) {
        const rel = {home: {ojs: 'frontend/pages/indexJournal.tpl', omp: 'frontend/pages/index.tpl', ops: 'frontend/pages/indexServer.tpl'}[s.app], header: 'frontend/components/header.tpl'}[s.override];
        const src = [path.join(s.appRoot, 'templates', rel), path.join(s.appRoot, 'lib/pkp/templates', rel)].find((f) => fs.existsSync(f));
        const own = `frontend/components/${product}Only.tpl`;
        out[`templates/${rel}`] = fs.readFileSync(src, 'utf8').replace(s.override === 'home' ? /(\{include file="frontend\/components\/header\.tpl"[^}]*\})/ : /(<body[^>]*>)/, `$1\n{include file="${own}"}`);
        out[`templates/${own}`] = `<p class="k3own">K3 own ${s.override}</p>\n`;
    }
    return out;
}
const write = (root, tree) => { for (const [rel, body] of Object.entries(tree)) { const f = path.join(root, rel); fs.mkdirSync(path.dirname(f), {recursive: true}); fs.writeFileSync(f, body); } };
/** Pack what `dir` holds into `out`, by its ending. */
function pack(out, dir, entries = fs.readdirSync(dir)) {
    fs.rmSync(out, {force: true});
    if (/\.zip$/i.test(out)) {
        execFileSync('python3', ['-I', '-c', 'import sys,os,zipfile\nz=zipfile.ZipFile(sys.argv[1],"w",zipfile.ZIP_DEFLATED)\nos.chdir(sys.argv[2])\nfor r,d,f in os.walk("."):\n  [z.write(os.path.join(r,x)) for x in f]\nz.close()', out, dir]);
    } else execFileSync('tar', ['--format', 'ustar', /\.tar$/i.test(out) ? '-cf' : '-czf', out, '-C', dir, ...entries]);
    return out;
}
let n = 0;
function build(dir, s) {
    const src = path.join(dir, `src-${++n}-${s.product}`), v = s.version || '1.0.0.0';
    fs.rmSync(src, {recursive: true, force: true});
    write(s.root ? src : path.join(src, ...(s.deep ? ['outer'] : []), s.product), files(s));
    return pack(path.join(dir, s.as || `${s.product}-${v}.tar.gz`), src);
}
/** A tree of any files, packed. */
function buildTree(dir, as, tree) { const src = path.join(dir, `src-${++n}-tree`); fs.rmSync(src, {recursive: true, force: true}); write(src, tree); return pack(path.join(dir, as), src); }

module.exports = {build, buildTree, pack, versionXml, classOf, idOf};
