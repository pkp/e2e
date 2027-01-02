// U62 on stable-3_5_0, claim check K5: generic plugin packages of our own (no third-party code), built at run time.
// build(dir, {product, version, displayName, install, upgrade}) writes <product>-<version>.tar.gz and returns {file, md5}.
//   install   'none' (no installation step) | 'table' (creates <product>_t; a release above 1.0.0.0 also creates
//             <product>_n through a method, extra(), that 1.0.0.0 lacks) | 'exception' | 'error' (the step throws a
//             PHP Exception, or a PHP Error: a call to a method that does not exist)
//   upgrade   none (no upgrade.xml) | 'extra' (one step that calls the installation step's extra(), f-a14's package)
//             | 'exception' (one step that throws an Exception)
// Requiring this runs nothing.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');

const names = (product) => {
    const C = `${product[0].toUpperCase()}${product.slice(1)}`;
    return {C, id: `${C}Plugin`.toLowerCase(), ns: `APP\\plugins\\generic\\${product}`};
};

const migration = (ns, cls, body, more = '') => `<?php
namespace ${ns};

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

class ${cls} extends Migration
{
    public function up(): void
    {
${body}
    }
${more}
    public function down(): void
    {
    }
}
`;
const table = (name) => `        if (!Schema::hasTable('${name}')) {
            Schema::create('${name}', function (Blueprint $table) {
                $table->bigIncrements('id');
            });
        }`;

function build(dir, {product, version, displayName, install = 'none', upgrade = null}) {
    const {C, ns} = names(product);
    const src = path.join(dir, `src-${product}-${version}`);
    fs.rmSync(src, {recursive: true, force: true});
    const newer = version !== '1.0.0.0';
    const files = {
        'version.xml': `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE version SYSTEM "../../../lib/pkp/dtd/pluginVersion.dtd">
<version>
	<application>${product}</application>
	<type>plugins.generic</type>
	<release>${version}</release>
	<date>2027-01-02</date>
	<lazy-load>1</lazy-load>
	<class>${C}Plugin</class>
</version>
`,
        [`${C}Plugin.php`]: `<?php
namespace ${ns};

use PKP\\plugins\\GenericPlugin;

class ${C}Plugin extends GenericPlugin
{
    public function getDisplayName()
    {
        return '${displayName}';
    }

    public function getDescription()
    {
        return 'U62 K5 scratch plugin, version ${version}.';
    }
${install === 'none' ? '' : `
    public function getInstallMigration()
    {
        return new ${C}Migration();
    }
`}}
`,
    };
    if (install !== 'none') {
        const body = {
            table: `${table(`${product}_t`)}${newer ? '\n        $this->extra();' : ''}`,
            exception: '        throw new \\Exception(\'U62 K5 installation step failed\');',
            error: '        $this->noSuchMethodOfK5();',
        }[install];
        files[`${C}Migration.php`] = migration(ns, `${C}Migration`, body, install === 'table' && newer ? `
    public function extra(): void
    {
${table(`${product}_n`)}
    }
` : '');
    }
    if (upgrade) {
        files[`${C}UpgradeMigration.php`] = migration(ns, `${C}UpgradeMigration`, {
            extra: `        (new ${C}Migration())->extra();`,
            exception: '        throw new \\Exception(\'U62 K5 upgrade step failed\');',
        }[upgrade]);
        files['upgrade.xml'] = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE install SYSTEM "../../../lib/pkp/dtd/install.dtd">
<install version="${version}">
	<migration class="${ns}\\${C}UpgradeMigration" />
</install>
`;
    }
    for (const [rel, body] of Object.entries(files)) {
        const f = path.join(src, product, rel);
        fs.mkdirSync(path.dirname(f), {recursive: true});
        fs.writeFileSync(f, body);
    }
    const file = path.join(dir, `${product}-${version}.tar.gz`);
    execFileSync('tar', ['--format', 'ustar', '-czf', file, '-C', src, product], {env: {...process.env, COPYFILE_DISABLE: '1'}});
    return {file, md5: execFileSync('md5sum', [file], {encoding: 'utf8'}).split(' ')[0]};
}

module.exports = {names, build};
