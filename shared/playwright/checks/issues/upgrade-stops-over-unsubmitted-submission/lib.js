// Helpers of walk.js here. Requiring this file runs nothing.
const fs = require('fs');
const path = require('path');
const {spawnSync, execFileSync} = require('child_process');
const {idle} = require('../../../probe');
const D = require('../../../dataset.js');
const {patchIni} = require('../../../ini.js');

const T = 45_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const WORDS = {
    ojs: {author: 'ccorino', section: 'Articles'},
    omp: {author: 'aclark', section: null},
    ops: {author: 'ckwantes', section: 'Preprints'},
};

/** Dataset fleet n of an app on another line (`main`, `stable-3_3_0`, …). */
function fleetOf(name, n, line) {
    const out = execFileSync('node', ['-e', `console.log(JSON.stringify(require(${JSON.stringify(require.resolve('../../../dataset.js'))}).datasetFleet(${JSON.stringify(name)}, ${Number(n)})))`], {
        env: {...process.env, PKP_E2E_LINE: line === 'main' ? '' : line, PKP_E2E_DATASET_BRANCH: ''}, encoding: 'utf8',
    });
    return JSON.parse(out.trim().split('\n').pop());
}

const setConfig = (fleet, patches) => fs.writeFileSync(fleet.configFile, patchIni(fs.readFileSync(fleet.configFile, 'utf8'), patches));

/**
 * "Put the other version's code in place": the database, files, public files and `app_key` of install
 * `src`, copied under the install `dst`, whose code is the other version's.
 */
function copyInstall(src, dst, {keepLogs = false} = {}) {
    const role = D.campaignCredentials(dst);
    const env = {...process.env, PGPASSWORD: role.password || ''};
    const conn = ['-h', role.host || '127.0.0.1', '-U', role.username];
    D.dropDatabase(dst.db, role);
    execFileSync('createdb', [...conn, dst.db], {env});
    const r = spawnSync('bash', ['-c', 'set -o pipefail; pg_dump --no-owner --no-privileges "$1" | psql -X -q -v ON_ERROR_STOP=1 "${@:3}" -d "$2" >/dev/null', 'copy', src.db, dst.db, ...conn], {encoding: 'utf8', env});
    if (r.status !== 0) throw new Error(r.stderr);
    for (const [a, b] of [[src.filesDir, dst.filesDir], [path.join(src.root, src.publicDir), path.join(dst.root, dst.publicDir)]]) {
        fs.rmSync(b, {recursive: true, force: true});
        fs.mkdirSync(b, {recursive: true});
        if (fs.existsSync(a)) fs.cpSync(a, b, {recursive: true});
    }
    // The 3.4 pre-flight check refuses usage event logs written under another address.
    if (!keepLogs) D.dropStaleUsageLogs(dst);
    const key = (fs.readFileSync(src.configFile, 'utf8').match(/^app_key\s*=\s*(\S.*)$/m) || [])[1];
    if (key) setConfig(dst, {general: {app_key: key}});
}

/** `php tools/upgrade.php upgrade` by the install's code, its output kept in `log`. */
function upgrade(fleet, log) {
    const started = Date.now();
    const r = spawnSync('php', ['tools/upgrade.php', 'upgrade'], {cwd: fleet.root, env: {...process.env, PKP_CONFIG_FILE: fleet.configFile}, encoding: 'utf8', maxBuffer: 64 << 20});
    const text = `${r.stdout || ''}${r.stderr || ''}`;
    fs.writeFileSync(log, text);
    const lines = text.split('\n');
    const at = lines.findIndex((l) => /revert migration/.test(l));
    return {
        exit: r.status, seconds: Math.round((Date.now() - started) / 1000), log: path.basename(log),
        lastMigration: lines.slice(0, at < 0 ? undefined : at).filter((l) => /migration: /.test(l)).pop(),
        said: lines.filter((l) => /Successfully upgraded|Upgrade failed|revert migration|unsupported|not supported|error while|Fallback|pre-flight|Check and correct/i.test(l)).map((l) => flat(l, 420)),
    };
}

const q = (fleet, sql) => D.query(fleet, sql);
const hasCreatedAt = (fleet) => q(fleet, `select 1 from information_schema.columns where table_schema = 'public' and table_name = 'publications' and column_name = 'created_at'`).length > 0;

const hasRoundVersion = (fleet) => q(fleet, `select 1 from information_schema.columns where table_schema = 'public' and table_name = 'review_rounds' and column_name = 'publication_id'`).length > 0;

/** The version the install says it is, its submissions without a submission date, and every version's dates. */
function state(fleet) {
    const created = hasCreatedAt(fleet);
    return {
        version: q(fleet, `select major || '.' || minor || '.' || revision || '.' || build from versions where current = 1 and product_type = 'core'`).map((r) => r[0]).join(', '),
        createdAtColumn: created,
        submissions: Number(q(fleet, 'select count(*) from submissions')[0][0]),
        noSubmissionDate: q(fleet, `select s.submission_id, 'progress=' || coalesce(s.submission_progress::text, 'NULL'), 'status=' || s.status, 'submission last_modified=' || coalesce(s.last_modified::text, 'NULL'), 'publication last_modified=' || coalesce(p.last_modified::text, 'NULL') from submissions s left join publications p using (submission_id) where s.date_submitted is null order by 1`).map((r) => r.join(' | ')),
        rounds: q(fleet, `select r.submission_id, r.stage_id, r.round, ${hasRoundVersion(fleet) ? 'r.publication_id' : "'no publication_id column'"} from review_rounds r where (select count(*) from publications p where p.submission_id = r.submission_id) > 1 order by 1, 2, 3`).map((r) => r.join(' | ')),
        ...(created ? {dates: q(fleet, `select s.submission_id, p.publication_id, p.created_at, coalesce(s.date_submitted::text, 'NULL'), coalesce(p.last_modified::text, 'NULL') from publications p join submissions s using (submission_id) order by 1, 2`).map((r) => r.join(' | '))} : {}),
    };
}

/** 3.3: the author's first page of "New Submission", filled in and sent on; nothing after it. */
async function begin33(page, app) {
    const w = WORDS[app.name];
    await page.goto(app.url(`/index.php/${app.contextPath}/submissions`));
    await idle(page);
    await page.locator('a:visible', {hasText: 'New Submission'}).first().click();
    await page.locator('#submitStep1Form').waitFor({timeout: T});
    await idle(page);
    const section = page.locator('select#sectionId');
    if (await section.count()) await section.selectOption({label: w.section});
    const mono = page.locator('input#isEditedVolume-0');
    if (await mono.count()) await mono.check();
    for (const b of await page.locator('#submitStep1Form input[type="checkbox"]').all()) await b.check();
    await page.locator('#submitStep1Form button.submitFormButton').click();
    await page.locator('#submitStep2Form').waitFor({timeout: T});
    await idle(page);
    return flat(await page.locator('.ui-tabs-active').first().innerText(), 80);
}

/** 3.4 and 3.5: "Make a Submission", the first page filled in, "Begin Submission"; nothing after it. */
async function begin34(page, app, title) {
    const w = WORDS[app.name];
    await page.goto(app.url(`/index.php/${app.contextPath}${app.line === 'stable-3_4_0' ? '' : '/en'}/submission`));
    await page.getByRole('heading', {name: /Make a Submission/}).first().waitFor({timeout: T});
    await idle(page);
    await page.locator('iframe[id^="startSubmission-title-control"]').waitFor({timeout: T});
    await sleep(1500);
    await page.frameLocator('iframe[id^="startSubmission-title-control"]').locator('body').click();
    await page.keyboard.type(title);
    for (const name of [w.section, 'English']) {
        const r = name && page.getByRole('radio', {name, exact: true});
        if (r && (await r.count())) await r.check();
    }
    const type = page.getByRole('radio', {name: /^Monograph/});
    if (await type.count()) await type.first().check();
    for (const name of [/meets all of these requirements/, /agree to have my data collected/]) {
        const b = page.getByRole('checkbox', {name});
        if (await b.count()) await b.check();
    }
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    await page.waitForURL(/[?&]id=\d+|\/submission\/\d+/, {waitUntil: 'commit', timeout: T});
    await page.locator('.pkpSteps__step__label--current').waitFor({timeout: T});
    await idle(page);
    return flat(await page.locator('.pkpSteps__step__label--current').innerText(), 80);
}

/** 3.4 and 3.5, OJS: Tools › "QuickSubmit Plugin" opened, nothing typed, the page left by the side menu or the address. */
async function openQuickSubmitAndLeave(page, app) {
    const base = app.url(`/index.php/${app.contextPath}${app.line === 'stable-3_4_0' ? '' : '/en'}`);
    await page.goto(`${base}/management/tools`);
    await idle(page);
    await page.getByRole('link', {name: 'QuickSubmit Plugin'}).first().click();
    await page.locator('#quickSubmitForm').waitFor({timeout: T});
    await idle(page);
    const heading = flat(await page.locator('h1').first().innerText().catch(() => null), 100);
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await page.goto(`${base}/management/tools`);
    await idle(page);
    return heading;
}

/** 3.3: Submissions › the author's incomplete submission › its arrow › "Delete" › "Yes". */
async function delete33(page, app) {
    await page.goto(app.url(`/index.php/${app.contextPath}/submissions`));
    await idle(page);
    const row = page.locator('.listPanel__item:visible', {hasText: 'Incomplete'}).first();
    await row.waitFor({timeout: T});
    await row.getByRole('button', {name: /^Show more details/}).click();
    await row.getByRole('button', {name: 'Delete', exact: true}).click();
    const ask = page.getByRole('dialog').last();
    await ask.waitFor({timeout: T});
    const asked = flat(await ask.innerText(), 300);
    await ask.getByRole('button', {name: 'Yes', exact: true}).click();
    await row.waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
    return asked;
}

/** 3.5: "Active submissions" › More Actions › "Delete Incomplete Submissions", the row ticked, the button, the confirmation. */
async function delete35(page, app, id) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?currentViewId=active`));
    await idle(page);
    await page.getByRole('button', {name: 'More Actions'}).first().click();
    await page.getByRole('menuitem', {name: 'Delete Incomplete Submissions'}).click();
    await page.getByRole('row', {name: new RegExp(`\\b${id}\\b`)}).getByRole('checkbox').first().check();
    await page.getByRole('button', {name: 'Delete Incomplete Submissions', exact: true}).click();
    const ask = page.getByRole('dialog').last();
    await ask.waitFor({timeout: T});
    const asked = flat(await ask.innerText(), 300);
    await ask.getByRole('button').filter({hasText: /Delete|Yes|Confirm|OK/}).first().click();
    await sleep(2500);
    await idle(page);
    return asked;
}

/** 3.3 press: Settings › Press › "Categories" › "Add Category", which the CSV tool needs one of. */
async function addCategory33(page, app, name, slug) {
    await page.goto(app.url(`/index.php/${app.contextPath}/management/settings/context`));
    await idle(page);
    await page.locator('#categories-button').click();
    await page.getByRole('link', {name: 'Add Category'}).first().click();
    const form = page.locator('form#categoryForm');
    await form.waitFor({timeout: T});
    await idle(page);
    await form.locator('input[name="name[en_US]"]').fill(name);
    await form.locator('input[name="path"]').fill(slug);
    await form.locator('button.submitFormButton').click();
    await form.waitFor({state: 'hidden', timeout: T});
    await idle(page);
}

/** 3.3 press: one book through `php tools/importExport.php CSVImportExportPlugin <file> <username>`. */
function importCsv33(fleet, dir, {title, category}) {
    fs.mkdirSync(dir, {recursive: true});
    fs.copyFileSync(path.join(__dirname, '../../../../../apps/ojs/playwright/fixtures/files/article.pdf'), path.join(dir, 'book.pdf'));
    const head = fs.readFileSync(path.join(fleet.root, 'plugins/importexport/csv/sample.csv'), 'utf8').split('\n')[0];
    const row = {pressPath: 'publicknowledge', authorString: '"Given1,Family1,given1.family1@example.com"', title, abstract: 'Abstract text', year: '2024', isEditedVolume: '1', locale: 'en_US', filename: 'book.pdf', categories: category, genreName: 'MANUSCRIPT'};
    const file = path.join(dir, 'books.csv');
    fs.writeFileSync(file, `${head}\n${head.trim().split(',').map((k) => row[k] ?? '').join(',')}\n`);
    const r = spawnSync('php', ['tools/importExport.php', 'CSVImportExportPlugin', file, 'admin'], {cwd: fleet.root, env: {...process.env, PKP_CONFIG_FILE: fleet.configFile}, encoding: 'utf8'});
    return {exit: r.status, said: flat(`${r.stdout}${r.stderr}`, 600)};
}

/** One of the version's own command-line tools, by the install's code. */
function tool(fleet, args) {
    const r = spawnSync('php', args, {cwd: fleet.root, env: {...process.env, PKP_CONFIG_FILE: fleet.configFile}, encoding: 'utf8'});
    return {ran: `php ${args.join(' ')}`, exit: r.status, said: flat(`${r.stdout}${r.stderr}`, 600)};
}

/**
 * 3.3 press, over the imported book (published, never reviewed): an editor assigned, Submission › "Change decision" ›
 * "Send to Internal Review", then Publication › "Create New Version".
 */
async function roundAndVersion33(page, app, id, editor) {
    const said = [];
    const wf = (stage) => app.url(`/index.php/${app.contextPath}/workflow/index/${id}/${stage}`);
    await page.goto(wf(1));
    await idle(page);
    await page.getByRole('link', {name: 'Assign', exact: true}).first().click();
    const form = page.locator('form#addParticipantForm');
    await form.waitFor({timeout: T});
    await idle(page);
    const group = page.locator('#userSelectGridContainer select[name="filterUserGroupId"]');
    await group.selectOption({label: 'Press editor'});
    await page.locator('#userSelectGridContainer').getByRole('button', {name: 'Search'}).click();
    await idle(page);
    await page.locator('#userSelectGridContainer tr.gridRow', {hasText: editor}).locator('input[type="radio"]').first().check();
    await form.getByRole('button', {name: 'OK', exact: true}).click();
    await form.waitFor({state: 'detached', timeout: T});
    await page.goto(wf(1));
    await idle(page);
    await page.locator('.pkp_workflow_change_decision').first().click();
    said.push(flat(await page.locator('.pkp_workflow_decided').first().innerText(), 200));
    await page.locator('.pkp_workflow_decided_actions a', {hasText: 'Send to Internal Review'}).first().click();
    const ask = page.locator('form#initiateReview');
    await ask.waitFor({timeout: T});
    await idle(page);
    await ask.getByRole('button', {name: 'Send to Internal Review', exact: true}).click();
    await ask.waitFor({state: 'detached', timeout: T});
    await idle(page);
    await page.goto(`${wf(5)}#publication`);
    await idle(page);
    await page.getByRole('button', {name: 'Create New Version', exact: true}).click();
    const sure = page.getByRole('dialog').last();
    await sure.waitFor({timeout: T});
    said.push(flat(await sure.innerText(), 200));
    await sure.getByRole('button', {name: 'Yes', exact: true}).click();
    await sleep(3000);
    await idle(page);
    return said;
}

module.exports = {tool, roundAndVersion33, T, WORDS, sleep, flat, fleetOf, setConfig, copyInstall, upgrade, state, q, begin33, begin34, openQuickSubmitAndLeave, delete33, delete35, addCategory33, importCsv33};
