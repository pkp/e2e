// Claim check I3 of the incidentals of 2026-12-23: the install page's "Database Settings" (OJS, OMP, OPS) when the
// database server listens on another port than the usual one and config.inc.php names it (`port` under [database]).
// It never touches a fleet: it copies the app's checkout to a folder of its own under the system's temp folder,
// starts a PostgreSQL server of its own (ports 17990 to 17992) and a `php -S` of its own (17900 to 17902), fills
// the page as a server administrator does, and removes all of it at the end.
//   first    the page as it opens; every box filled, the database host "127.0.0.1"; "Install …" pressed
//   hosted   the same with "127.0.0.1:<port>" typed as the host
//   control  the same form as `first`, the PHP server started with PGPORT set to the port (libpq's own default,
//            nothing of the app's): shows that the port was all that was missing; then the new administrator's sign-in
// "Beacon" is unticked and the config's [proxy] is dead, so the new install contacts nobody.
// Needs PostgreSQL's server programs (PGBIN, default /usr/lib/postgresql/18/bin) and rsync.
// Run, per app and per run (r1, r2), from the repo root:
//   PROBE_RUN=r1 PROBE_FEATURE=incid-1223 PROBE_AGENT=ccI3 bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <app> shared/playwright/checks/U60/I3-1223/install.js
// Facts: install-facts-<run>-<app>.json. No assertions. KEEP=1 leaves the folder (servers stopped).
const fs = require('fs');
const os = require('os');
const path = require('path');
const {execFileSync, spawn} = require('child_process');
const {forEachApp, launch, idle, loc} = require('../../../probe');
const {T, sleep, flat, rel, recorder} = require('./lib.js');

const PGBIN = process.env.PGBIN || '/usr/lib/postgresql/18/bin';
const OFFSET = {ojs: 0, omp: 1, ops: 2};

forEachApp(async (app) => {
    const R = recorder('install');
    const web = 17900 + OFFSET[app.name], port = 17990 + OFFSET[app.name];
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), `i23i3-${app.name}-`));
    const code = path.join(dir, 'www'), files = path.join(dir, 'files'), data = path.join(dir, 'pg');
    const config = path.join(code, 'config.inc.php');
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(PKP_|TEST_API_KEY|PG|PROBE_)/.test(k)));
    const run = (cmd, args) => execFileSync(cmd, args, {encoding: 'utf8', env, cwd: dir, stdio: ['ignore', 'pipe', 'pipe']});
    const psql = (db, q) => run('psql', ['-h', '127.0.0.1', '-p', String(port), '-U', 'i23super', '-d', db, '-tA', '-c', q]).trim();
    let php = null;
    const serve = async (extra = {}) => {
        if (php) { php.kill('SIGTERM'); await sleep(800); }
        const log = fs.openSync(path.join(dir, 'php.log'), 'a');
        php = spawn('php', ['-S', `127.0.0.1:${web}`, '-t', code], {cwd: code, env: {...env, ...extra}, stdio: ['ignore', log, log]});
        for (let i = 0; i < 50; i++) { await sleep(200); if (await fetch(`http://127.0.0.1:${web}/favicon.ico`).then(() => true, () => false)) return; }
        throw new Error('php -S did not answer');
    };
    const section = () => { // [database] and `installed` of the config file, comments left out
        const text = fs.readFileSync(config, 'utf8');
        const lines = text.split(/^\[database\]/m)[1].split(/^\[/m)[0].split('\n').filter((l) => /^\w+\s*=/.test(l) && !/^password/.test(l));
        return {installed: (text.match(/^installed\s*=\s*(.*)$/m) || [])[1], database: lines.map((l) => l.trim())};
    };
    try {
        run('rsync', ['-a', '--exclude=/node_modules', '--exclude=/lib/ui-library', '--exclude=node_modules', '--exclude=.git', '--exclude=/.env*', '--exclude=/config.inc.php', '--exclude=/config.test*',
            '--exclude=/cache/*', '--exclude=/files*', '--exclude=/public/*', '--exclude=/test-results', path.resolve(app.root) + '/', code + '/']);
        fs.mkdirSync(files);
        for (const d of ['cache/t_cache', 'cache/t_compile', 'cache/_db', 'public']) fs.mkdirSync(path.join(code, d), {recursive: true});
        // The file as shipped, with the port set as its own comment says ("Set the non-standard port … if used"),
        // this server's address, and outgoing web requests switched off as on the fleets.
        fs.writeFileSync(config, fs.readFileSync(path.join(code, 'config.TEMPLATE.inc.php'), 'utf8')
            .replace(/^; port = 3306$/m, `port = ${port}`)
            .replace(/^base_url = .*$/m, `base_url = "http://127.0.0.1:${web}"`)
            .replace(/^; http_proxy = .*$/m, 'http_proxy = "http://127.0.0.1:9"').replace(/^; https_proxy = .*$/m, 'https_proxy = "http://127.0.0.1:9"'));
        run(path.join(PGBIN, 'initdb'), ['-D', data, '-U', 'i23super', '--auth=trust', '-E', 'UTF8', '--no-sync']);
        run(path.join(PGBIN, 'pg_ctl'), ['-D', data, '-w', '-l', path.join(dir, 'pg.log'), '-o', `-p ${port} -c listen_addresses=127.0.0.1 -c unix_socket_directories=''`, 'start']);
        psql('postgres', `create role i23app login password 'i23app'`);
        psql('postgres', `create database i23install owner i23app`);
        await serve();
        R.facts.setup = {configBefore: section(), databasePort: port};

        const {page, close} = await launch({...app, baseURL: `http://127.0.0.1:${web}`});
        const fill = async (host) => {
            await page.goto(`http://127.0.0.1:${web}/`);
            const form = page.locator('form#installForm, form[action*="install"]').first();
            await form.waitFor({timeout: 60_000});
            await idle(page);
            const set = (n, v) => form.locator(`input[name="${n}"]`).first().fill(v);
            await set('adminUsername', 'admin'); await set('adminPassword', 'admin-pass-1'); await set('adminPassword2', 'admin-pass-1');
            await set('adminEmail', 'admin@mail.test'); await set('filesDir', files);
            await form.locator('select[name="databaseDriver"]').selectOption('postgres9');
            await set('databaseHost', host); await set('databaseUsername', 'i23app'); await set('databasePassword', 'i23app'); await set('databaseName', 'i23install');
            await form.locator('input[name="enableBeacon"]').uncheck().catch(() => {});
            return form;
        };
        const press = async (form, key) => {
            const button = form.locator('button[type="submit"], input[type="submit"]').last();
            const label = flat(await button.innerText().catch(() => ''), 60);
            await Promise.all([page.waitForNavigation({timeout: 180_000}).catch(() => {}), button.click()]);
            await page.waitForLoadState('load').catch(() => {});
            await idle(page).catch(() => {});
            const s = await R.snap(page, key);
            return {pressed: label, url: page.url().replace(/^https?:\/\/[^/]+/, ''), h1: flat(await page.locator('h1').first().innerText().catch(() => ''), 100), error: (await page.locator('#installError, .pkp_form_error, .error:visible, .pkp_notification:visible').allInnerTexts().catch(() => [])).map((x) => flat(x, 500)),
                text: flat(s.data.text.main || await page.locator('body').innerText(), 700), config: section(), tables: psql('i23install', `select count(*) from information_schema.tables where table_schema = 'public'`), file: s.file};
        };
        await R.step('first', async () => {
            const form = await fill('127.0.0.1');
            const open = await R.snap(page, 'page-filled');
            await loc(page, 'Install page: the form', form);
            const boxes = await form.locator('input:visible, select:visible').evaluateAll((els) => els.map((e) => ({name: e.name, type: e.type, label: ((document.querySelector(`label[for="${CSS.escape(e.id)}"]`) || {}).innerText || '').replace(/\s+/g, ' ').trim()})));
            const area = page.locator('#databaseSettingsFormArea');
            return {file: open.file, url: page.url().replace(/^https?:\/\/[^/]+/, ''), boxes, databaseSettings: flat(await area.innerText().catch(() => null), 1500), portInDatabaseSettings: /\bport\b/i.test(await area.innerText()), outcome: await press(form, 'first-pressed')};
        });
        await R.step('hosted', async () => press(await fill(`127.0.0.1:${port}`), 'hosted-pressed'));
        await R.step('control', async () => { await serve({PGPORT: String(port)}); return press(await fill('127.0.0.1'), 'control-pressed'); });
        await R.step('installed', async () => {
            await serve(); // PGPORT gone: from here the app reads the config file's port, or fails
            await page.goto(`http://127.0.0.1:${web}/index.php/index/en/login`);
            await page.locator('input#username').fill('admin');
            await page.locator('input#password').fill('admin-pass-1');
            await Promise.all([page.waitForNavigation({timeout: T}).catch(() => {}), page.locator('form#login button[type="submit"]').click()]);
            await idle(page).catch(() => {});
            const s = await R.snap(page, 'installed-signed-in');
            return {url: rel(page.url()), text: flat(s.data.text.main || await page.locator('body').innerText(), 200), file: s.file};
        });
        await close();
        R.facts.phpLog = fs.readFileSync(path.join(dir, 'php.log'), 'utf8').split('\n').filter((l) => /error|exception|fatal|\[5\d\d\]/i.test(l)).map((l) => l.slice(0, 300)).slice(-20);
        await R.step('end', async () => 'ok');
    } finally {
        if (php) php.kill('SIGTERM');
        try { run(path.join(PGBIN, 'pg_ctl'), ['-D', data, '-m', 'immediate', 'stop']); } catch { /* never started */ }
        if (!process.env.KEEP) fs.rmSync(dir, {recursive: true, force: true});
    }
});
