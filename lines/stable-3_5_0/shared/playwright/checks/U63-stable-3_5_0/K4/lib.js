// Helpers of k4.js (U63 on stable-3_5_0, claim check K4: the Users XML Plugin). Cut from ../K3/lib.js. Requiring this file runs nothing.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const kit = require('../../../probe');
const {launch, signIn, screen, shot, record, idle, tag, sql, outFile, serverLog} = kit;

const T = 30_000;
const RUN = process.env.PROBE_RUN || 's0';
const LINE = path.resolve(__dirname, '../../../../..'); // lines/stable-3_5_0
const ROOT = path.resolve(LINE, '../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 700) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const USERS = '/management/importexport/plugin/UserImportExportPlugin';
const bcrypt = (pw, cost) => execFileSync('php', ['-r', `echo password_hash($argv[1], PASSWORD_BCRYPT, ["cost" => ${cost}]);`, pw]).toString().trim();
const md5 = (s) => require('crypto').createHash('md5').update(s).digest('hex');

// ---------------------------------------------------------------------- a users file by hand, in the order the format asks for
const NS = 'xmlns="http://pkp.sfu.ca" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://pkp.sfu.ca pkp-users.xsd"';
/** A role definition; `omit` leaves elements out. */
const group = (name, {role = 1048576, abbrev = 'Xx', omit = []} = {}) => {
    const e = (k, v) => (omit.includes(k) ? '' : `\t\t\t<${k}>${v}</${k}>\n`);
    return `\t\t<user_group>\n${e('role_id', role)}${e('context_id', 1)}${e('is_default', false)}${e('show_title', true)}${e('permit_self_registration', false)}${e('permit_metadata_edit', false)}\t\t\t<name locale="en">${name}</name>\n\t\t\t<abbrev locale="en">${abbrev}</abbrev>\n\t\t\t<stage_assignments></stage_assignments>\n${e('masthead', false)}\t\t</user_group>\n`;
};
/** One user: pw null (none) | {plain} | {enc, hash}; roles [{ref, start, end, masthead}], masthead null = left out; registered null = left out. */
function user({username, given = 'Given', family = 'Family', email, pw, roles = [], registered = '2020-01-02 03:04:05', affiliation, bio, orcid, interests}) {
    const t = '\t\t\t';
    const p = pw === null ? '' : pw && pw.enc ? `${t}<password is_disabled="false" must_change="false" encryption="${pw.enc}"><value>${pw.hash}</value></password>\n` : `${t}<password is_disabled="false" must_change="false"><value>${pw ? pw.plain : `${username}pw12`}</value></password>\n`;
    const r = roles.map((x) => `${t}<user_user_group>\n${t}\t<user_group_ref>${x.ref}</user_group_ref>\n${x.start !== undefined ? `${t}\t<date_start>${x.start}</date_start>\n` : ''}${x.end !== undefined ? `${t}\t<date_end>${x.end}</date_end>\n` : ''}${x.masthead === null ? '' : `${t}\t<masthead>${x.masthead === false ? 'false' : 'true'}</masthead>\n`}${t}</user_user_group>\n`).join('');
    return `\t\t<user>\n${t}<givenname locale="en">${given}</givenname>\n${t}<familyname locale="en">${family}</familyname>\n${affiliation ? `${t}<affiliation>${affiliation.map(([l, n]) => `<name locale="${l}">${n}</name>`).join('')}</affiliation>\n` : ''}${t}<email>${email || `${username}@mail.test`}</email>\n${orcid ? `${t}<orcid>${orcid}</orcid>\n` : ''}${bio ? `${t}<biography locale="en">${bio}</biography>\n` : ''}${t}<username>${username}</username>\n${p}${registered === null ? '' : `${t}<date_registered>${registered}</date_registered>\n`}${r}${interests ? `${t}<review_interests>${interests}</review_interests>\n` : ''}\t\t</user>\n`;
}
const file = (users, groups = [group('Reader')]) => `<?xml version="1.0" encoding="UTF-8"?>\n<PKPUsers ${NS}>\n\t<user_groups>\n${groups.join('')}\t</user_groups>\n\t<users>\n${users.join('')}\t</users>\n</PKPUsers>\n`;
/** What a users file holds, its passwords left out. */
const parse = (xml) => {
    const one = (x, k) => (x.match(new RegExp(`<${k}[^>]*>([^<]*)</${k}>`)) || [])[1];
    return {roles: [...xml.matchAll(/<user_group>([\s\S]*?)<\/user_group>/g)].map((m) => one(m[1], 'name')),
        users: [...xml.matchAll(/<user>([\s\S]*?)<\/user>/g)].map(([, u]) => `${one(u, 'username')}: ${[...u.matchAll(/<user_user_group>([\s\S]*?)<\/user_user_group>/g)].map(([, g]) => `${one(g, 'user_group_ref')} ${one(g, 'date_start') || '-'}..${one(g, 'date_end') || '-'} masthead ${one(g, 'masthead')}`).join('; ')}`)};
};

function make(app, part) {
    const isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const CT = {ojs: ['journals', 'journal_id'], omp: ['presses', 'press_id'], ops: ['servers', 'server_id']}[app.name];
    const SE = {ojs: 'Section editor', omp: 'Series editor', ops: 'Moderator'}[app.name];
    const JM = {ojs: 'Journal manager', omp: 'Press manager', ops: 'Preprint Server manager'}[app.name];
    const K = {app, part, isOMP, isOPS, SE, JM, CT, group, user, file, parse, facts: {run: RUN, app: app.name, part}};
    let n = 0;
    K.fact = (k, v) => { K.facts[k] = v === undefined ? null : v; record(`facts-${part}`, K.facts); console.log(`[k4 ${RUN} ${app.name}] ${part}.${k}: ${JSON.stringify(v === undefined ? null : v).slice(0, 1800)}`); return v; };
    K.q = (s) => sql(app, s).split('\n').filter(Boolean);
    K.context = async (k, users = {}, {context = {}, ...more} = {}) => {
        const t = tag(`u63vk4${k}`);
        const list = Object.entries({m: {roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}, ...users}).filter(([, u]) => u).map(([key, u]) => (u.username ? u : {username: `${t}${key}`, email: `${t}${key}@mail.test`, ...u}));
        const r = await app.api.createContext({tag: t, context: {name: `U63 K4 ${k} ${t}`, acronym: `K4${k}`.toUpperCase().slice(0, 8), contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`, ...context}, users: list, ...more});
        return {t, id: r.contextId || r.id, m: `${t}m`, u: (x) => `${t}${x}`};
    };
    /** An account's roles in a context, as stored. */
    K.roles = (c, username, a = app) => sql(a, `select (select min(setting_value) from user_group_settings s where s.user_group_id=x.user_group_id and s.setting_name='name' and s.locale='en') || ' ' || coalesce(to_char(x.date_start,'YYYY-MM-DD HH24:MI:SS'),'-') || '..' || coalesce(to_char(x.date_end,'YYYY-MM-DD HH24:MI:SS'),'-') || ' masthead ' || coalesce(x.masthead::text,'null') from user_user_groups x join user_groups g on g.user_group_id=x.user_group_id join users u on u.user_id=x.user_id where u.username='${username}' and g.context_id=${c.id} order by x.user_group_id, x.date_start nulls first`).split('\n').filter(Boolean);
    K.account = (username, a = app) => sql(a, `select u.email || ' | ' || coalesce((select setting_value from user_settings s where s.user_id=u.user_id and setting_name='givenName' and locale='en'),'') || ' | must change ' || coalesce(must_change_password::text,'-') || ' | registered ' || date_registered from users u where username='${username}'`) || null;
    K.accounts = (t, a = app) => sql(a, `select username from users where username like '${t}%' order by user_id`).split('\n').filter(Boolean).map((x) => x.slice(t.length));
    K.write = (name, text) => { const f = outFile(`${part}-${name}.xml`); fs.writeFileSync(f, text); return f; };
    K.mails = async (username, since) => app.mail.count({to: `${username}@mail.test`, since}).catch((e) => flat(e.message, 100));
    K.mail = async (to, since) => {
        try {
            const m = await app.mail.find({to, since, timeoutMs: 20_000}); const f = await app.mail.fullMessage(m.ID); const text = f.Text || '';
            const o = {subject: m.Subject, from: `${(m.From || {}).Name} <${(m.From || {}).Address}>`, replyTo: (f.ReplyTo || []).map((x) => `${x.Name} <${x.Address}>`), text: flat(text.replace(/(Password:\s*)\S+/i, '$1…'), 500)};
            Object.defineProperty(o, 'password', {value: (text.match(/Password:\s*(\S+)/i) || [])[1] || null, enumerable: false});
            Object.defineProperty(o, 'html', {value: f.HTML || '', enumerable: false});
            return o;
        } catch (e) { return {none: flat(e.message, 150)}; }
    };

    K.session = async (username, c, a = app) => {
        const {page, close, context} = await launch(a);
        page.setDefaultTimeout(T);
        const S = {page, context, close, asked: [], errors: [], a};
        page.on('dialog', async (d) => { S.asked.push({type: d.type(), message: flat(d.message(), 300)}); await (d.type() === 'beforeunload' || S.accept ? d.accept() : d.dismiss()).catch(() => {}); });
        page.on('pageerror', (e) => S.errors.push({script: flat(e.message, 300), url: rel(page.url())}));
        page.on('response', (r) => { if (r.status() >= 500) S.errors.push({status: r.status(), method: r.request().method(), url: rel(r.url()).split('?')[0]}); });
        S.cu = (ctx, p = '') => a.url(`/index.php/${ctx.t || ctx}/en${p}`);
        S.as = async (u, ctx) => { await signIn(page, u, {contextPath: ctx.t || ctx}); await idle(page).catch(() => {}); };
        if (username) await S.as(username, c);
        S.settle = async (ms = 500) => { await idle(page).catch(() => {}); await sleep(ms); };
        S.go = async (u) => { await page.goto('about:blank'); const r = await page.goto(u); await S.settle(300); return r ? r.status() : null; };
        S.snap = async (name, {png = true} = {}) => {
            const k = `${part}-${String(++n).padStart(2, '0')}-${name}`; let s;
            try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), text: {}, notices: []}; }
            record(k, s); if (png) await shot(page, k).catch(() => {});
            return {...s, file: k, said: (s.notices || []).map((x) => flat(x.text || x.message || x, 300))};
        };
        S.step = async (key, fn) => {
            const t0 = Date.now(), e0 = S.errors.length; let v;
            try { v = await fn(); } catch (e) { v = {FAILED: flat(e.stack || e.message, 700)}; console.log(`[k4 ${RUN} ${app.name}] ${part}.${key} FAILED`); await S.snap(`FAILED-${key.replace(/\W+/g, '-')}`).catch(() => {}); }
            if (S.errors.length > e0 && v && typeof v === 'object' && !Array.isArray(v)) v.crash = S.errors.slice(e0);
            K.fact(key, v); console.log(`[k4 ${RUN} ${app.name}] ${part}.${key} ${Math.round((Date.now() - t0) / 1000)}s`);
            return v;
        };

        // -------------------------------------------------------------- the tool page
        const X = S.x = {};
        X.form = () => page.locator('#importXmlForm');
        X.tabs = () => page.locator('#importExportTabs > ul [role="tab"]').evaluateAll((ts) => ts.map((t) => `${t.innerText.replace(/\s+/g, ' ').trim()}${t.getAttribute('aria-selected') === 'true' ? '*' : ''}`));
        X.tab = (name, i = 0) => page.locator('#importExportTabs > ul [role="tab"]').filter({hasText: new RegExp(`^\\s*${name}(\\s*Close)?\\s*$`)}).nth(i);
        X.panel = () => page.locator('#importExportTabs > [role="tabpanel"]:visible').first();
        X.text = async (m = 3000) => flat(await X.panel().innerText().catch(() => null), m);
        X.lines = async () => (await X.panel().locator('li').allInnerTexts().catch(() => [])).map((x) => flat(x, 500));
        /** What lies on top at the left edge, middle and right edge of each results tab's "Close": "Close" itself, or the tab drawn over it. */
        X.covered = () => page.locator('#importExportTabs > ul li a.close').evaluateAll((x) => x.map((e) => { const b = e.getBoundingClientRect(); return [b.left + 2, (b.left + b.right) / 2, b.right - 2].map((l) => { const h = document.elementFromPoint(l, (b.top + b.bottom) / 2); return h === e ? 'Close' : h ? `${h.tagName} ${h.innerText.trim().slice(0, 20)}` : null; }).join(' | '); }));
        X.resultsTab = (i) => page.locator('#importExportTabs > ul li').nth(2 + i);
        /** What `act` sends to the import's address, as answers. */
        X.during = async (act) => { const reqs = []; const on = (r) => { if (/UserImportExportPlugin\/import\b/.test(r.url())) reqs.push(r.status()); }; page.on('response', on); await act(); await S.settle(1200); page.off('response', on); return reqs; };
        /** A key on the focused "Close" of the i-th results tab. */
        X.keyClose = (i, key = 'Enter') => X.during(async () => { const l = X.resultsTab(i).locator('a.close'); await l.focus(); await l.press(key); });
        /** The mouse pressed in the middle of the i-th results tab's "Close", whatever lies on top there: it closes the last tab only. */
        X.mouseClose = (i) => X.during(async () => { const b = await X.resultsTab(i).locator('a.close').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); });
        X.ready = async () => { await X.form().waitFor({timeout: T}); await page.locator('#import-tab .pkp_controller_fileUpload:not(.loading)').waitFor({state: 'attached', timeout: 15_000}).catch(() => {}); await S.settle(500); };
        X.open = async (ctx) => { const st = await S.go(S.cu(ctx, USERS)); await X.ready(); return st; };
        X.openFromMenu = async (ctx) => {
            await S.go(S.cu(ctx, '/dashboard/editorial'));
            await page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link', {name: 'Tools', exact: true}).first().click();
            await page.waitForURL(/management\/tools/, {timeout: T}); await S.settle(500);
            await page.getByRole('link', {name: 'Users XML Plugin', exact: true}).first().click(); await X.ready();
        };
        X.box = () => X.form().evaluate((f) => {
            const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const vis = (e) => !!(e && (e.offsetWidth || e.offsetHeight));
            const add = f.querySelector('.pkp_uploader_button_add'), change = f.querySelector('.pkp_uploader_button_change'), err = f.querySelector('.pkpUploaderError'), name = f.querySelector('.pkpUploaderFilename');
            return {error: vis(err) ? t(err) : null, file: vis(name) ? t(name) : null, button: vis(change) ? t(change) : vis(add) ? t(add) : null, held: !!(f.querySelector('[name=temporaryFileId]') || {}).value};
        }).catch(() => null);
        X.choose = async (f) => {
            const up = page.waitForResponse((r) => r.url().includes('uploadImportXML'), {timeout: 30_000}).catch(() => null);
            const fcP = page.waitForEvent('filechooser', {timeout: 10_000}).catch(() => null);
            await X.form().locator('.pkp_uploader_button:visible').first().click({force: true}).catch(() => {});
            const fc = await fcP;
            if (fc) await fc.setFiles(f); else await X.form().locator('input[type=file]').first().setInputFiles(f);
            const r = await up; await S.settle(500);
            return {via: fc ? 'file picker' : 'input', upload: r ? r.status() : 'nothing sent', ...(await X.box())};
        };
        /** "Import Users" pressed; the tab it adds as read. */
        X.press = async () => {
            const before = (await X.tabs()).length, a0 = S.asked.length, seen = [];
            const onResp = (r) => { const m = r.url().match(/UserImportExportPlugin\/(importBounce|import)\b/); if (m) seen.push(`${m[1]} ${r.status()}`); };
            page.on('response', onResp);
            await X.form().getByRole('button', {name: 'Import Users', exact: true}).click();
            for (let i = 0; i < 180; i++) { await sleep(400); if (seen.some((x) => /^import \d/.test(x)) && (await X.tabs()).length > before) break; }
            await S.settle(600); page.off('response', onResp);
            const tabs = await X.tabs();
            return {requests: seen, tabs, tabsAdded: tabs.length - before, text: await X.text(4000), lines: await X.lines(), asked: S.asked.slice(a0)};
        };
        /** A file (its text) imported from a freshly opened page. */
        X.import = async (ctx, name, xml, {open = true, png = true} = {}) => {
            const f = K.write(name, xml); const log = serverLog(a), from = log.mark();
            if (open) await X.open(ctx); else await X.tab('Import Users').click();
            const up = await X.choose(f); const p = await X.press(); const s = await S.snap(name, {png});
            fs.writeFileSync(f, xml.replace(/<value>\$2y[^<]*<\/value>/g, '<value>…</value>'));
            return {up: up.held ? undefined : up, ...p, notices: s.said.length ? s.said : undefined, asked: p.asked.length ? p.asked : undefined, screen: s.file,
                log: log.since(from, {only: `/${ctx.t}/`}).map((l) => flat(l.replace(/csrfToken=\w+/g, 'csrfToken=…'), 260)).filter((l) => !/Deprecated/.test(l)).slice(0, 4)};
        };

        // -------------------------------------------------------------- "Export Users"
        const E = S.e = {};
        E.grid = () => page.locator('#usersGridContainer .pkp_controllers_grid').first();
        E.show = async () => { await X.tab('Export Users').click(); await E.grid().locator('tr.gridRow, tbody.empty').first().waitFor({state: 'attached', timeout: T}).catch(() => {}); await S.settle(500); };
        E.open = async (ctx) => { await X.open(ctx); await E.show(); };
        E.read = () => E.grid().evaluate((g) => {
            const t = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : null); const vis = (el) => !!(el && el.offsetParent !== null);
            const form = g.querySelector('form#userSearchForm, form.filter'); const p = [...g.querySelectorAll('.gridPaging, [class*="aging"]')].filter(vis)[0];
            return {title: t(g.querySelector('.header h4, h4')), links: [...g.querySelectorAll('.header a')].filter(vis).map(t), cols: [...g.querySelectorAll('thead th')].filter(vis).map(t),
                rows: [...g.querySelectorAll('tbody tr.gridRow')].filter(vis).map((tr) => `${(tr.querySelector('input[type=checkbox]') || {}).checked ? '[x] ' : ''}${[...tr.querySelectorAll('td')].map(t).filter(Boolean).join(' | ')}`),
                empty: [...g.querySelectorAll('tbody.empty')].filter(vis).map(t).join() || undefined, paging: t(p), filter: vis(form) ? {boxes: [...form.querySelectorAll('input:not([type=hidden])')].filter(vis).map((i) => `${i.type} "${i.value}"`), list: [...form.querySelectorAll('select')].filter(vis).map((s) => s.options[s.selectedIndex].text.trim()), options: [...form.querySelectorAll('select option')].map((o) => o.text.trim()), buttons: [...form.querySelectorAll('button')].filter(vis).map(t)} : 'hidden'};
        });
        /** The list in short: who is on it. */
        E.who = async (t) => { const r = await E.read(); return {paging: r.paging, rows: r.rows.map((x) => { const c = x.split(' | '); return (c[2] || x).replace(t, ''); }), empty: r.empty, filter: r.filter === 'hidden' ? 'hidden' : 'shown'}; };
        E.searchLink = () => E.grid().locator('a.pkp_linkaction_search').first();
        E.filter = () => E.grid().locator('form#userSearchForm');
        E.search = async (words, role) => {
            if (!(await E.filter().isVisible().catch(() => false))) { await E.searchLink().click(); await sleep(500); }
            if (words != null) await E.filter().locator('input[name="search"]').fill(words);
            if (role) await E.filter().locator('select[name="userGroup"]').selectOption({label: role});
            const rs = page.waitForResponse((r) => /exportable-users-grid/i.test(r.url()), {timeout: 15_000}).catch(() => null);
            await E.filter().getByRole('button', {name: 'Search'}).click(); await rs; await S.settle(800);
        };
        E.row = (u) => E.grid().locator('tr.gridRow').filter({hasText: u}).first();
        E.button = () => page.locator('#exportXmlForm').getByRole('button', {name: 'Export Users', exact: true});
        /** What a press downloads: the file as parsed, its passwords never kept. */
        E.download = async (fn, {name = 'x', ms = 20_000} = {}) => {
            const dlP = page.waitForEvent('download', {timeout: ms}).catch(() => null);
            const rsP = page.waitForResponse((r) => /UserImportExportPlugin\/(export|exportAllUsers)/.test(r.url()), {timeout: ms}).catch(() => null);
            await fn(); const [d, r] = await Promise.all([dlP, rsP]);
            const o = {status: r ? r.status() : 'nothing sent', file: d ? d.suggestedFilename() : 'nothing downloaded'};
            if (d) { const f = outFile(`${part}-dl-${name}.xml`); await d.saveAs(f); const raw = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, raw.replace(/\s*<password[^>]*>[\s\S]*?<\/password>/g, '')); const p = parse(raw); Object.assign(o, {n: p.users.length, users: p.users, roles: p.roles.length}); Object.defineProperty(o, 'raw', {value: raw, enumerable: false}); } else { o.url = rel(page.url()); o.body = flat(await page.locator('body').innerText().catch(() => null), 200); }
            return o;
        };
        /** The ticked accounts of the list exported. */
        E.exportThese = async (ctx, names, name) => { await E.open(ctx); for (const u of names) await E.row(u).locator('input[type=checkbox]').check(); return E.download(() => E.button().click(), {name}); };
        E.confirm = () => page.locator('[role="dialog"]').filter({hasText: 'export all users'}).last();
        E.confirmState = async () => { const d = E.confirm(); const open = await d.isVisible().catch(() => false); return open ? {open, text: flat(await d.innerText(), 300), buttons: await d.locator('button').evaluateAll((bs) => bs.filter((b) => b.offsetParent !== null).map((b) => `${(b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim()}${b.disabled ? ' (disabled)' : ''}`))} : {open}; };
        E.exportAll = async (name) => { await E.grid().locator('a.pkp_linkaction_exportAllUsers').first().click(); await E.confirm().waitFor({timeout: T}); await sleep(400); return E.download(() => E.confirm().getByRole('button', {name: 'OK', exact: true}).click(), {name}); };

        // -------------------------------------------------------------- the screens that show what an import left
        /** Settings › Users & Roles › "Users", every page: the rows of this tag. */
        S.users = async (ctx, name) => {
            await S.go(S.cu(ctx, '/management/settings/access')); const table = page.getByRole('table', {name: /Current Users/}).first(); await table.locator('tbody tr').filter({hasText: '@'}).first().waitFor({timeout: T}).catch(() => {}); await S.settle(900);
            const o = {heading: flat(await page.getByRole('heading', {name: /Current Users/}).first().innerText().catch(() => null), 80), rows: []};
            for (let i = 0; i < 6; i++) {
                o.rows.push(...await table.locator('tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td, th')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | '))).catch(() => []));
                if (i === 0 && name) o.screen = (await S.snap(name)).file;
                const next = page.locator('main .pkpPagination').getByRole('button', {name: /Next/}).first(); if (!(await next.count()) || await next.isDisabled().catch(() => true)) break;
                await next.click(); await S.settle(900);
            }
            return o;
        };
        /** An account's roles page ("Edit" on its row), each role's cells, the list boxes by what they show. */
        S.rolesPage = async (ctx, username, name) => {
            const id = sql(a, `select user_id from users where username='${username}'`).trim(); if (!id) return 'no account';
            await S.go(S.cu(ctx, `/management/settings/user/${id}`)); await page.locator('main table tbody tr').first().waitFor({timeout: T}).catch(() => {}); await S.settle(900);
            if (name) await S.snap(name);
            return page.locator('main table tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td, th')].map((c) => { const s = c.querySelector('select'); return s ? `list: ${(s.options[s.selectedIndex] || {}).text}` : c.innerText.replace(/\s+/g, ' ').trim(); }).filter(Boolean).join(' | ')));
        };
        S.publicPage = async (ctx, p, name) => { await S.go(S.cu(ctx, p)); if (name) await S.snap(name); return flat(await page.locator('.pkp_structure_main').first().innerText().catch(() => null), 2500); };
        return S;
    };
    /** A sign-in through the context's login form in a browser of its own: where it lands, what it says. */
    K.login = async (c, username, password, a = app, then) => {
        const {page, close} = await launch(a);
        try {
            await page.goto(a.url(`/index.php/${c.t}/en/login`)); await page.locator('input#username').fill(username);
            const pw = page.locator('input#password'); await pw.evaluate((el) => el.removeAttribute('maxlength')); await pw.fill(password);
            await Promise.all([page.waitForNavigation({timeout: 20_000}).catch(() => {}), page.locator('form#login button[type="submit"]').click()]);
            await idle(page).catch(() => {}); await sleep(400);
            const url = rel(page.url()).replace(`/index.php/${c.t}`, ''), err = flat(await page.locator('form#login .pkp_form_error, form#login [role="alert"], .pkp_page_login .pkp_form_error').first().innerText({timeout: 800}).catch(() => null), 200);
            const o = {signedIn: !/\/login(\/signIn)?\/?(\?|$)/.test(url), url, error: err || undefined, heading: flat(await page.locator('h1').first().innerText({timeout: 800}).catch(() => null), 80)};
            if (then) o.then = await then(page);
            return o;
        } catch (e) { return {FAILED: flat(e.message, 200)}; } finally { await close(); }
    };
    return K;
}

module.exports = {make, T, RUN, LINE, ROOT, USERS, sleep, flat, rel, bcrypt, md5, group, user, file, parse};
