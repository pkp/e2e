// U62 on stable-3_5_0, claim check, chunk K4: scratch plugin packages of our own (no third-party code), built at run time in as many
// releases as a drive needs. Requiring this runs nothing. build(dir, spec) writes <product>-<version>.tar.gz and returns its path; spec:
//   product   folder and product name (lower-case letters and digits)   cat   generic | blocks | themes | reports   version   '1.0.0.0'
//   name      what the list shows (default: "K4 <product> plugin")       marker  a file every step that runs appends a JSON line to
//   install   its installation step: null | 'old' makes table <p>_t when missing | 'new' the same and, through a method of its own,
//             extra(), <p>_n | 'plain' makes <p>_t without looking whether it is there, so a second run fails
//   upgrade   null (no upgrade.xml) or a list, in order, of: 'ranges' (RANGES: a marker step each) | 'same' (names the installation
//             step) | 'made' (makes <p>_u) | 'extra' (calls the installation step's extra(), which an 'old' one lacks: a PHP error) |
//             'php' (calls a function PHP does not know) | 'db' (makes <p>_u, then writes to a missing table) | 'exception' |
//             'false' (reports failure, no message) | 'abort' (the installer's own abort, with a message)
//   names     the version upgrade.xml names (default: the package's)     index  ships an index.php
//   less, css a colour: a theme's own .less sheet (the page's top border) and plain .css sheet (its bottom border)
//   own       a theme with a home page of its own, which includes a template only the theme has (app, appRoot needed)
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');

const BASE = {generic: 'GenericPlugin', blocks: 'BlockPlugin', themes: 'ThemePlugin', reports: 'ReportPlugin'};
/** A step's range as the upgrade file writes it: [name, minversion, maxversion]. */
const RANGES = [['no range', null, null], ['plugin 1.0.0.0-1.0.0.9', '1.0.0.0', '1.0.0.9'], ['up to 1.0.0.9', null, '1.0.0.9'], ['from 3.0', '3.0.0.0', null], ['3.0-3.99', '3.0.0.0', '3.99.99.99'],
    ['from 1.0', '1.0.0.0', null], ['plugin 4.0.0.0-4.0.0.9', '4.0.0.0', '4.0.0.9'], ['from 4.0', '4.0.0.0', null], ['up to 3.4', null, '3.4.9.9']];
const HOME = {ojs: 'frontend/pages/indexJournal.tpl', omp: 'frontend/pages/index.tpl', ops: 'frontend/pages/indexServer.tpl'};
const classOf = (p) => `${p[0].toUpperCase()}${p.slice(1)}Plugin`;
const idOf = (p) => classOf(p).toLowerCase();

function files(s) {
    const {product: p, cat = 'generic', version = '1.0.0.0', name = `K4 ${p} plugin`, marker = '/dev/null', install = null, upgrade = null} = s;
    const C = `${p[0].toUpperCase()}${p.slice(1)}`, ns = `APP\\plugins\\${cat}\\${p}`, out = {};
    const mark = (what, more = '') => `file_put_contents(${JSON.stringify(marker)}, json_encode(['product' => '${p}', 'what' => '${what}', 'release' => '${version}'${more}]) . "\\n", FILE_APPEND);`;
    const table = (t) => `if (!Schema::hasTable('${t}')) {\n            Schema::create('${t}', fn ($table) => $table->bigIncrements('id'));\n        }`;
    const php = (cls, body) => `<?php\nnamespace ${ns};\n\nuse Illuminate\\Support\\Facades\\DB;\nuse Illuminate\\Support\\Facades\\Schema;\n\nclass ${cls}\n{\n${body}\n}\n`;
    const migration = (cls, body, more = '') => php(`${cls} extends \\Illuminate\\Database\\Migrations\\Migration`, `    public function up(): void\n    {\n        ${body}\n    }\n${more}\n    public function down(): void {}`);
    out['version.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE version SYSTEM "../../../lib/pkp/dtd/pluginVersion.dtd">\n<version>\n\t<application>${p}</application>\n\t<type>plugins.${cat}</type>\n\t<release>${version}</release>\n\t<date>2027-01-02</date>\n\t<lazy-load>1</lazy-load>\n\t<class>${C}Plugin</class>\n</version>\n`;
    const init = cat === 'themes' ? `    public function init()\n    {\n        $this->setParent('defaultthemeplugin');\n${s.less ? `        $this->addStyle('${p}less', 'styles/k4.less');\n` : ''}${s.css ? `        $this->addStyle('${p}css', 'styles/k4.css');\n` : ''}    }\n` : '';
    const report = cat === 'reports' ? `    public function getName() { return '${idOf(p)}'; }\n    public function display($args, $request) {}\n` : '';
    out[`${C}Plugin.php`] = php(`${C}Plugin extends \\PKP\\plugins\\${BASE[cat]}`, `${init}${report}    public function getDisplayName() { return '${name}'; }\n    public function getDescription() { return 'Scratch plugin of the U62 K4 check, version ${version}.'; }${install ? `\n    public function getInstallMigration() { return new ${C}Migration(); }` : ''}`);
    if (install) out[`${C}Migration.php`] = migration(`${C}Migration`, `${mark('installation step')}\n        ${install === 'plain' ? `Schema::create('${p}_t', fn ($table) => $table->bigIncrements('id'));\n        ${mark('installation step done')}` : table(`${p}_t`)}${install === 'new' ? '\n        $this->extra();' : ''}`,
        install === 'new' ? `\n    public function extra(): void\n    {\n        ${mark('extra')}\n        ${table(`${p}_n`)}\n    }\n` : '');
    if (upgrade) {
        const body = {made: table(`${p}_u`), extra: `(new ${C}Migration())->extra();`, php: 'k4_no_such_function();', db: `${table(`${p}_u`)}\n        DB::statement('INSERT INTO ${p}_missing (id) VALUES (1)');`, exception: "throw new \\Exception('K4 upgrade step failed');"};
        const code = (fn, step) => `<code class="${ns}\\${C}Steps" function="${fn}" step="${step}"/>`, x = [];
        for (const k of upgrade) {
            if (k === 'ranges') for (const [n, min, max] of RANGES) x.push(min || max ? `<upgrade${min ? ` minversion="${min}"` : ''}${max ? ` maxversion="${max}"` : ''}>${code('mark', n)}</upgrade>` : code('mark', n));
            else if (k === 'same') x.push(`<migration class="${ns}\\${C}Migration"/>`);
            else if (k === 'false') x.push(code('no', 'false'));
            else if (k === 'abort') x.push('<code function="abort" message="K4 upgrade step stopped"/>');
            else { const cls = `${C}Up${k[0].toUpperCase()}${k.slice(1)}`; x.push(`<migration class="${ns}\\${cls}"/>`); out[`${cls}.php`] = migration(cls, `${mark(`upgrade step ${k}`)}\n        ${body[k]}`); }
        }
        out[`${C}Steps.php`] = php(`${C}Steps`, `    public static function mark($installer, $attr): bool\n    {\n        ${mark('range', ", 'step' => $attr['step'], 'seen' => $installer->getCurrentVersion()->getVersionString(false)")}\n        return true;\n    }\n    public static function no($installer, $attr): bool { return false; }`);
        out['upgrade.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE install SYSTEM "../../../lib/pkp/dtd/install.dtd">\n<install version="${s.names || version}">\n\t${x.join('\n\t')}\n</install>\n`;
    }
    if (s.index) out['index.php'] = `<?php\nrequire_once __DIR__ . '/${C}Plugin.php';\nreturn new \\${ns}\\${C}Plugin();\n`;
    if (cat === 'blocks') out['templates/block.tpl'] = `<div class="pkp_block k4block"><div class="content">K4 block ${version}</div></div>\n`;
    if (s.less) out['styles/k4.less'] = `@k4: ${s.less};\nbody { border-top: 9px solid @k4; }\n`;
    if (s.css) out['styles/k4.css'] = `body { border-bottom: 7px solid ${s.css}; }\n`;
    if (s.own) {
        const rel = HOME[s.app], src = [path.join(s.appRoot, 'templates', rel), path.join(s.appRoot, 'lib/pkp/templates', rel)].find((f) => fs.existsSync(f)), own = `frontend/components/${p}Only.tpl`;
        const was = fs.readFileSync(src, 'utf8'), now = was.replace(/(\{include file="frontend\/components\/header\.tpl"[^}]*\})/, `$1\n{include file="${own}"}`);
        if (now === was) throw new Error(`no place for our line in ${rel}`);
        out[`templates/${rel}`] = now; out[`templates/${own}`] = '<p class="k4own">K4 own home</p>\n';
    }
    return out;
}
const write = (root, tree) => { for (const [rel, body] of Object.entries(tree)) { const f = path.join(root, rel); fs.mkdirSync(path.dirname(f), {recursive: true}); fs.writeFileSync(f, body); } };
function build(dir, s) {
    const v = s.version || '1.0.0.0', src = path.join(dir, `src-${s.product}-${v}`), file = path.join(dir, `${s.product}-${v}.tar.gz`);
    fs.rmSync(src, {recursive: true, force: true}); write(path.join(src, s.product), files(s));
    execFileSync('tar', ['--format', 'ustar', '-czf', file, '-C', src, s.product]);
    return file;
}
/** Put a release's files in the plugin's folder by hand, as a server administrator would: the old folder out, the new one in. */
function place(root, s) { const d = path.join(root, 'plugins', s.cat || 'generic', s.product); fs.rmSync(d, {recursive: true, force: true}); write(d, files(s)); return d; }

module.exports = {build, place, classOf, idOf, RANGES};
