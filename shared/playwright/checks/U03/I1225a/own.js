// Part `own` of i1225a.js: the states no fleet holds, on an installation of this script's own (a site with one journal, a site
// with one language, one journal alone open to registrations, a Privacy Statement written for the site, no API secret).
// ownServer(): a copy of the app's files (without node_modules, .git, cache), of the fleet's database and of its configuration
// file, under the agent's output folder, served by a `php -S` on basePort + 79. Nothing is written under checkouts/ and the
// fleet's own database and configuration are only read. close() removes the server, the database, the configuration and the
// copied files; it runs in `finally`, and again from the process's exit and signal handlers when something ends it early.
const fs = require('fs');
const net = require('net');
const http = require('http');
const path = require('path');
const {spawn, execFileSync} = require('child_process');
const {launch, signIn, record, idle, tag, sql, outFile} = require('../../../probe');
const R = require('./roles-lib.js');
const K = require('./keys-lib.js');
const P = require('./profile-lib.js');
const PRIV = require('../../issues/site-profile-privacy-link-not-found/lib.js');

const {flat, sleep, rel} = R;
const RUN = process.env.PROBE_RUN || 'r1';
const REPO = path.resolve(__dirname, '../../../../..');
const PK = 'publicknowledge';

function setKey(text, section, key, value) {
    const lines = text.split('\n');
    const from = lines.findIndex((l) => l.trim() === `[${section}]`);
    let to = lines.findIndex((l, i) => i > from && /^\[[a-z0-9_]+\]\s*$/i.test(l.trim()));
    if (to < 0) to = lines.length;
    const at = lines.findIndex((l, i) => i > from && i < to && new RegExp(`^\\s*${key}\\s*=`).test(l));
    if (at >= 0) lines[at] = `${key} = ${value}`; else lines.splice(from + 1, 0, `${key} = ${value}`);
    return lines.join('\n');
}
const taken = (port) => new Promise((ok) => { const s = net.connect(port, '127.0.0.1', () => { s.destroy(); ok(true); }); s.on('error', () => ok(false)); });

async function ownServer(app) {
    const port = app.basePort + 79, origin = `http://127.0.0.1:${port}`, src = path.resolve(REPO, app.root);
    const db = `${app.db}_u03i1225a_${RUN}`.toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (db === app.db) throw new Error('the copy would be the fleet\'s own database');
    if (await taken(port)) throw new Error(`port ${port} is taken`);
    const dir = path.resolve(REPO, outFile('own-install.d').replace(/\/?$/, '')), tree = path.join(dir, 'app'), cfg = path.join(dir, 'config.inc.php');
    let child = null, closed = false;
    const close = () => {
        if (closed) return;
        closed = true;
        if (child) try { process.kill(-child.pid, 'SIGKILL'); } catch { /* gone */ }
        try { execFileSync('dropdb', ['--if-exists', '--force', db]); } finally { fs.rmSync(dir, {recursive: true, force: true}); }
    };
    process.once('exit', close);
    for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(s, () => { close(); process.exit(1); });
    try {
        fs.rmSync(dir, {recursive: true, force: true});
        for (const d of [tree, path.join(dir, 'files'), path.join(dir, 'cache')]) fs.mkdirSync(d, {recursive: true});
        const skip = ['node_modules', '.git', '/cache/*', '/cypress', '/public-ds*', '/config.*'].flatMap((x) => ['--exclude', x]);
        execFileSync('rsync', ['-a', ...skip, `${src}/`, `${tree}/`]);
        for (const d of ['t_cache', 't_config', 't_compile', '_db', 'opcache']) fs.mkdirSync(path.join(tree, 'cache', d), {recursive: true});
        execFileSync('dropdb', ['--if-exists', '--force', db]);
        execFileSync('createdb', [db]);
        execFileSync('bash', ['-c', `set -o pipefail; pg_dump --no-owner -d "${app.db}" | psql -X -q -v ON_ERROR_STOP=1 -d "${db}" >/dev/null`]);
        let text = fs.readFileSync(path.resolve(REPO, app.configFile), 'utf8');
        for (const [s, k, v] of [['general', 'base_url', `"${origin}"`], ['database', 'name', db], ['cache', 'path', path.join(dir, 'cache')], ['files', 'files_dir', path.join(dir, 'files')]]) text = setKey(text, s, k, v);
        const write = (t) => fs.writeFileSync(cfg, t);
        write(text);
        const fd = fs.openSync(path.resolve(REPO, outFile('own-server.log')), 'a');
        child = spawn('php', ['-d', 'max_execution_time=120', '-S', `127.0.0.1:${port}`, '-t', tree],
            {cwd: tree, detached: true, env: {...process.env, PHP_CLI_SERVER_WORKERS: '4', PKP_CONFIG_FILE: cfg, TEST_API_KEY: app.testApiKey}, stdio: ['ignore', fd, fd]});
        fs.closeSync(fd);
        const up = () => new Promise((ok) => { const r = http.get(`${origin}/README.md`, (x) => { x.resume(); ok(true); }); r.on('error', () => ok(false)); });
        let ready = false;
        for (let i = 0; i < 60 && !(ready = await up()); i++) await sleep(250);
        if (!ready) throw new Error('the script\'s own server did not start');
        return {
            origin, db, close, app: {...app, baseURL: origin, port, db, url: (p) => `${origin}${p}`},
            psql: (q) => execFileSync('psql', ['-X', '-tA', '-F', '|', '-d', db, '-c', q], {encoding: 'utf8'}).trim(),
            /** The API secret emptied, or put back, in the copied configuration. */
            secret: (on) => write(on ? text : setKey(text, 'security', 'api_key_secret', '""')),
            left: async () => ({port: await taken(port), database: execFileSync('psql', ['-X', '-tA', '-d', 'postgres', '-c', `select count(*) from pg_database where datname='${db}'`], {encoding: 'utf8'}).trim(), folder: fs.existsSync(dir)}),
        };
    } catch (e) { close(); throw e; }
}

const held = (o, u) => sql(o, `select ug.context_id, coalesce((select setting_value from user_group_settings s where s.user_group_id=ug.user_group_id and s.setting_name='name' and s.locale='en'),''), uug.date_start, uug.date_end from user_user_groups uug join user_groups ug on ug.user_group_id=uug.user_group_id where uug.user_id=(select user_id from users where username='${u}') order by 1,2,3`).split('\n').filter(Boolean);
const boxesOf = (r) => r.sections.filter((s) => !s.inFold && s.boxes.length).map((s) => s.boxes.map((b) => b.label + (b.checked ? ' [x]' : ''))).flat();

async function own(app) {
    const F = {app: app.name, run: RUN}, c = app.contextTables, W = R.WORDS[app.name], ops = app.name === 'ops', list = [];
    const step = async (k, fn) => { try { F[k] = await fn(); } catch (e) { F[k] = {FAILED: flat(e.stack || e, 700)}; console.log(`[${app.name} own] FAILED ${k}`, F[k].FAILED); } record('own-facts', F); };
    const tc = tag(`u03aiec${RUN}`), to = tag(`u03aieo${RUN}`), n = (x) => `${to}${x}`, PASS = 'u03aiePass';
    const mgr = {username: n('mg'), givenName: 'Mia', familyName: 'Manager', roles: ['manager']};
    await app.api.createContext({tag: tc, context: {name: `U03 closed ${tc}`}, users: [{username: n('cu'), givenName: 'Cleo', familyName: 'Closed', roles: ['reader']}, mgr]});
    await app.api.createContext({tag: to, context: {name: `U03 open ${to}`}, users: [
        {username: n('cu'), givenName: 'Cleo', familyName: 'Closed', roles: ops ? ['reader', 'author'] : ['reader', 'author', 'externalReviewer', 'copyeditor']}, mgr,
        ...['k', 'm'].map((x) => ({username: n(x), givenName: 'Kim', familyName: `Key ${x}`, roles: ['author'], password: PASS}))]});
    const S = await ownServer(app), o = S.app;
    const open = async () => { const b = await launch(o); b.d = R.dialogRecorder(b.page); list.push(b); return b; };
    const bootstrapUser = (page, u) => signIn(page, u, {contextPath: to, ...(/[km]$/.test(u) ? {password: PASS} : {})});
    const at = async (page, url, label) => {
        await page.goto('about:blank');
        await page.goto(o.url(url));
        await page.locator('#profileTabs form').first().waitFor({timeout: 45000}).catch(() => {});
        await idle(page); await sleep(500);
        await R.snap(page, label);
        const f = (await P.tabFacts(page)) || {inputs: []};
        return {url: rel(page.url()), title: await page.title(), tab: await P.selectedTab(page), workingLanguages: (f.labels || []).includes('Working Languages'), boxes: f.inputs.map((i) => `${i.name}${i.visible ? '' : ' (hidden)'}`)};
    };
    try {
        const A = await open(), U = await open(), page = U.page;
        await signIn(A.page, 'admin');
        await step('noSecret', async () => { // Rule 12d
            const r = {}, rest = async (k) => { const x = await K.restWith(o, to, k); x.body = x.body.slice(0, 260); return x; };
            const read = async (pg, ctx, label) => { const p = await R.openProfile(pg, ctx, 'apiKey'); const toasts = await R.watchToasts(pg, 2500); const s = await K.apiKeyState(p); await R.snap(pg, label); return {...s, toasts, controls: await R.controls(pg, 'form#apiProfileForm')}; };
            await bootstrapUser(page, n('k'));
            const p = await R.openProfile(page, to, 'apiKey');
            await p.createApiKey();
            const k = (await K.apiKeyState(p)).value;
            r.keyLength = k.length; r.before = await rest(k);
            S.secret(false); await sleep(2500);
            r.withKey = await read(page, to, 'own-no-secret-with-key');
            await bootstrapUser(page, n('m')); r.withoutKey = await read(page, to, 'own-no-secret-without-key');
            r.admin = await read(A.page, null, 'own-no-secret-admin');
            r.request = await rest(k); r.madeUp = await rest('abc');
            S.secret(true); await sleep(2500);
            await bootstrapUser(page, n('k'));
            const q = await R.openProfile(page, to, 'apiKey');
            r.sameKeyBack = (await K.apiKeyState(q)).value === k; r.after = await rest(k);
            return r;
        });
        await step('sitePrivacy', async () => { // Rule 14, A14
            await signIn(page, n('cu'), {contextPath: to});
            const link = async (ctx, tab = 'identity') => { const {profile} = await PRIV.openProfile(page, o, ctx); if (tab !== 'identity') await profile.open(tab); return {sentence: (await PRIV.readPrivacy(page, profile, tab)).sentence, opened: await PRIV.openPrivacyLink(page, profile, tab)}; };
            const before = await link(null);
            const set = await PRIV.setSitePrivacy(A.page, 'U03 site statement.');
            await R.snap(A.page, 'own-site-privacy');
            return {before, set, after: await link(null), afterRoles: await link(null, 'roles'), journal: await link(to)};
        });
        const review = ops ? null : 'reviewer';
        await step('oneOpen', async () => { // A4, Rules 8a-8c
            S.psql(`delete from ${c.settings} where setting_name='disableUserReg'`);
            S.psql(`insert into ${c.settings} (${c.id}, locale, setting_name, setting_value) select ${c.id}, '', 'disableUserReg', '1' from ${c.table} where path <> '${to}'`);
            await signIn(page, n('cu'), {contextPath: to});
            const tab = async (ctx, label) => { const p = await R.openProfile(page, ctx, 'roles'); await R.snap(page, label); const r = await R.readRoles(page); return {p, r: {boxes: boxesOf(r), foldLink: r.foldLink, listed: r.sections.filter((s) => s.ulLabel).map((s) => `${s.ulLabel}: ${s.boxes.map((b) => b.label).join(', ')}`).slice(0, 12)}}; };
            const x = {contexts: S.psql(`select count(*) from ${c.table}`), held: held(o, n('cu'))};
            x.openOwn = (await tab(to, 'own-one-open-own-tab')).r;
            x.siteLevel = (await tab(null, 'own-one-open-site-level')).r;
            const closed = await tab(tc, 'own-one-open-closed-tab');
            x.closedOwn = closed.r;
            x.save = await R.pressSave(page, closed.p, U.d);
            await R.snap(page, 'own-one-open-closed-saved');
            x.heldAfter = held(o, n('cu'));
            x.openOwnAfter = (await tab(to, 'own-one-open-own-tab-after')).r;
            // the control: a second journal open, the same Save
            const again = await tab(to, 'own-one-open-retick');
            for (const b of ['Reader', 'Author', ...(review ? [W.reviewer] : [])]) await again.p.roleBox(b).check();
            await R.pressSave(page, again.p, U.d);
            S.psql(`delete from ${c.settings} where setting_name='disableUserReg' and ${c.id}=(select ${c.id} from ${c.table} where path='${PK}')`);
            const two = await tab(tc, 'own-two-open-closed-tab');
            x.twoOpen = {closed: two.r, save: (await R.pressSave(page, two.p, U.d)).toasts, held: held(o, n('cu'))};
            S.psql(`delete from ${c.settings} where setting_name='disableUserReg'`);
            return x;
        });
        await step('oneJournal', async () => { // Rule 3
            const many = {contexts: S.psql(`select count(*) from ${c.table}`), roles: await at(A.page, '/index.php/index/en/user/profile/roles', 'own-many-admin-roles')};
            S.psql(`truncate submissions cascade; delete from ${c.table} where path <> '${PK}'`);
            return {many, contexts: S.psql(`select count(*) from ${c.table}`), plain: await at(A.page, '/index.php/index/en/user/profile', 'own-single-admin'),
                roles: await at(A.page, '/index.php/index/en/user/profile/roles', 'own-single-admin-roles'), contact: await at(A.page, '/index.php/index/user/profile/contact', 'own-single-admin-contact')};
        });
        await step('oneLanguage', async () => { // Rule 7, Fields "Working Languages"
            const x = {before: await at(A.page, `/index.php/${PK}/en/user/profile/contact`, 'own-two-languages-contact')};
            const {SiteLanguagesList} = require('../../../pages/LanguagesPages.js');
            const langs = new SiteLanguagesList(A.page);
            await langs.goto();
            const box = langs.enableBox('fr_CA');
            x.ticked = await box.isChecked();
            await box.click();
            await langs.question('Disable').waitFor();
            x.question = flat(await langs.question('Disable').innerText());
            await langs.answer('Disable', 'OK');
            await sleep(2500); await idle(A.page);
            await R.snap(A.page, 'own-french-off');
            x.site = S.psql('select primary_locale, supported_locales, installed_locales from site');
            x.adminContact = await at(A.page, `/index.php/${PK}/user/profile/contact`, 'own-one-language-admin-contact');
            await signIn(page, 'author.alex', {contextPath: PK});
            x.authorContact = await at(page, `/index.php/${PK}/user/profile/contact`, 'own-one-language-author-contact');
            x.authorIdentity = await at(page, `/index.php/${PK}/user/profile/identity`, 'own-one-language-author-identity');
            return x;
        });
    } finally {
        F.dialogs = list.flatMap((b) => b.d.seen.map((d) => `${d.type}: ${d.message}`));
        for (const b of list) await b.close().catch(() => {});
        S.close();
        await sleep(500);
        F.leftBehind = await S.left();
        record('own-facts', F);
        console.log(`[${app.name} own] left behind: ${JSON.stringify(F.leftBehind)}`);
    }
}
module.exports = {own};
