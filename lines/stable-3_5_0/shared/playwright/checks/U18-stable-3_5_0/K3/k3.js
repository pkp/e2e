// U18 on stable-3_5_0, claim check chunk K3: the "Web Feed Plugin" settings window, the "Latest publications" box, the discovery links.
// Spec: lines/stable-3_5_0/docs/specs/U18-web-feeds.md: Actors rows 2, 3 and 5; Fields (the settings window, its closing, its four fields);
// Rules 11, 12, 16 (16a-16d); Side effects; Settings 2, 6; Cross-feature (Appearance & theming); register A4; notes d, e, td10, td11, td15, q7, q8, f-a4.
//
// Run (each app twice, PROBE_RUN=s1 then s2; 20 to 30 minutes an app; nothing but the kit and the fleet is needed):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U18-stable-3_5_0 PROBE_AGENT=ccK3 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U18-stable-3_5_0/K3/k3.js
// PART= one or more of (comma separated, default all). Each part seeds its own scratch context (tag u18vk3<run><part>), so any part runs alone:
//   roles     every permission level: the Settings address, the plugin's window opened and saved, the box ticked in "Sidebar" and saved;
//             the plugin disabled: what its row offers
//   window    the window as a new context has it; refused and kept numbers; {OJS} the unchecked box; one "OK" for every setting, the feeds and
//             the links before and after; what the save leaves behind (notices, mail, notifications, log)
//   closing   "Cancel", the arrow at the top, Escape, a press outside, a reload; unchanged, changed (each field, caret in or out), after a refusal
//   box       the box placed on screen (left unsaved once), read on every public page at every "Display web feed links…" choice, signed out and as
//             a Reader; its three links pressed; unticked again
//   empty     nothing published, box and choice seeded: the box and the links
//   announce  {OJS} the announcement feed's box beside this one, at two choices of its own window (register A4)
// Facts: k3-facts-<run>-<app>.json, one key per part; screens k3-<part>-<label>. No assertions: the script records, the reader judges.
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const PARTS = (process.env.PART || 'roles,window,closing,box,empty,announce').split(',');
const T = 30_000;
const FEEDS = ['atom', 'rss2', 'rss'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const cu = (C, p = '') => app.url(`/index.php/${C.path}${p}`);
    const {page, close} = await launch(app);
    const guest = await launch(app);
    // every browser question on the staff page: recorded; a confirm() is answered with `answer`, the page-leave question always accepted
    const asked = []; let answer = true;
    page.on('dialog', (d) => { asked.push({type: d.type(), message: d.message(), answered: d.type() === 'beforeunload' ? true : answer}); (d.type() === 'beforeunload' || answer ? d.accept() : d.dismiss()).catch(() => {}); });

    const fact = (k, v) => { record('k3-facts', {[k]: v}, {merge: true}); console.log(`[k3 ${app.name}] ${k} ${JSON.stringify(v).slice(0, 700)}`); };
    let label = '';
    async function snap(name, extra = {}, p = page, pic = true) {
        const s = await screen(p).catch((e) => ({error: flat(e.message)}));
        record(`k3-${label}-${name}`, {...s, ...extra}); if (pic) await shot(p, `k3-${label}-${name}`).catch(() => {});
        return s;
    }
    async function part(name, fn) {
        if (!PARTS.includes(name)) return;
        label = name; const t0 = Date.now();
        try { await fn(); } catch (e) { fact(`${name}.FAILED`, flat(e.stack, 900)); await snap('zz-failed'); }
        console.log(`[k3 ${app.name}] part ${name} ${Math.round((Date.now() - t0) / 1000)} s`);
    }

    // ------------------------------------------------------------------ seeds
    async function world(key, extra = {}, {users = ['mg', 'au', 'rd']} = {}) {
        const p = tag(`u18vk3${RUN}${key}`);
        const U = {mg: ['manager', 'Mona', 'Manager'], ed: ['editor', 'Eddy', 'Editor'], pe: ['productionEditor', 'Pat', 'Producer'], se: ['sectionEditor', 'Sonia', 'Section'],
            as: [isOPS ? 'editorialBoardMember' : 'copyeditor', 'Asa', 'Assistant'], rv: ['externalReviewer', 'Rae', 'Reviewer'], au: ['author', 'Ada', 'Author'], rd: ['reader', 'Rex', 'Reader']};
        const r = await app.api.createContext({tag: p, context: {name: `K3 ${key} ${p}`}, users: users.map((k) => ({username: `${p}${k}`, roles: [U[k][0]], givenName: U[k][1], familyName: U[k][2]})), ...extra});
        note(`K3 [${app.name}] ${RUN} ${key}: scratch context ${r.path} (users ${users.join(' ')})`);
        return {path: r.path, id: r.contextId, raw: r, u: (k) => `${p}${k}`};
    }
    const sub = (C, key, spec = {}) => app.api.createSubmission({tag: `${C.path}${key}`.slice(-32), context: C.path, submitter: C.u('au'), title: `K3 ${key}`, abstract: `Abstract of ${key}.`, submitted: true, published: true, ...spec});
    const as = async (C, k) => { await signIn(page, k === 'admin' ? 'admin' : C.u(k), {contextPath: C.path}); await idle(page); };
    const stored = (C) => sql(app, `select setting_name||'='||coalesce(setting_value,'')||' '||setting_type from plugin_settings where plugin_name='webfeedplugin' and context_id=${C.id} order by 1`).split('\n');

    // ------------------------------------------------------------------ the plugins list and the window
    const form = () => page.locator('#webFeedSettingsForm');
    const win = () => page.locator('[role="dialog"]:visible').last();
    const box = () => form().locator('input[name="recentItems"]');
    const okButton = () => win().getByRole('button', {name: 'OK', exact: true});
    const cancelLink = () => win().getByRole('link', {name: 'Cancel', exact: true});
    const arrow = () => win().getByRole('button', {name: 'Close', exact: true});
    const row = () => page.locator('#pluginGridContainer tr.gridRow').filter({hasText: 'Web Feed Plugin'}).first();
    const isOpen = async () => (await page.locator('#webFeedSettingsForm:visible').count()) > 0;

    async function plugins(C) {
        await page.goto('about:blank'); await page.goto(cu(C, '/management/settings/website'));
        await page.locator('#plugins-button').click(); await row().waitFor({timeout: T}); await idle(page); await sleep(400);
    }
    async function expand() { const a = row().locator('a.show_extras'); if (await a.count()) { await a.first().click(); await sleep(400); } }
    const controls = () => row().locator('xpath=following-sibling::tr[1]');
    /** The row's "Settings" pressed on the page as it is. */
    async function pressSettings() {
        await expand();
        await controls().getByRole('link', {name: 'Settings', exact: true}).click();
        await box().waitFor({timeout: T}); await idle(page); await sleep(500);
    }
    async function open(C) { await plugins(C); await pressSettings(); }
    const read = async () => ((await isOpen()) ? form().evaluate((f) => {
        const v = (n) => (f.querySelector(`input[name="${n}"]:checked`) || {}).value ?? null;
        const b = f.querySelector('input[name="recentItems"]');
        return {displayPage: v('displayPage'), displayItems: v('displayItems'), number: b.value, identifiers: f.querySelector('input[name="includeIdentifiers"]').checked,
            boxLabel: (f.querySelector(`label[for="${b.id}"]`) || {}).innerText ?? null};
    }) : null);
    /** Only what is on screen: the text above the description, the messages, the lines. */
    const seen = () => win().evaluate((d) => d.innerText.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim());
    async function set({page: dp, items, number, identifiers} = {}) {
        if (dp) await form().locator(`input[name="displayPage"][value="${dp}"]`).check();
        if (items) await form().locator(`input[name="displayItems"][value="${items}"]`).check();
        if (identifiers !== undefined) await form().locator('input[name="includeIdentifiers"]').setChecked(identifiers);
        if (number !== undefined) { await box().click(); await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Delete'); if (number !== '') await page.keyboard.type(number); }
    }
    /** "OK": did a request leave, did the window close, what was said. */
    async function ok(name, pic = true) {
        await sleep(200); await snap(`${name}-before-ok`, {}, page, false); // also empties the notices shown so far
        const sent = []; const onReq = (r) => { if (r.method() === 'POST' && /\/manage\b|manage\?/.test(r.url())) sent.push(rel(r.url()).slice(0, 160)); };
        page.on('request', onReq);
        await okButton().click(); await sleep(1200); await idle(page); await sleep(300);
        page.off('request', onReq);
        const stillOpen = await isOpen(); const s = await snap(name, {}, page, pic);
        return {requests: sent.length, stillOpen, notices: s.notices, ...(stillOpen ? {state: await read(), text: flat(await seen(), 900)} : {})};
    }

    // ------------------------------------------------------------------ the public pages
    const bits = (p) => p.evaluate(() => {
        const b = document.querySelector('.block_web_feed'); const r = b && b.getBoundingClientRect();
        return {sidebar: !!document.querySelector('.pkp_structure_sidebar'), frames: document.querySelectorAll('iframe').length,
            box: b ? {heading: b.querySelector('.title')?.innerText, shown: r.width > 0 && r.height > 0, links: [...b.querySelectorAll('a')].map((a) => `${a.querySelector('img')?.alt} ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`)} : null,
            otherBoxes: [...document.querySelectorAll('.pkp_structure_sidebar .pkp_block')].map((x) => x.className.replace(/pkp_block /, '')),
            discovery: [...document.head.querySelectorAll('link[rel="alternate"]')].map((l) => `${l.type} ${l.href.replace(/^https?:\/\/[^/]+/, '')}`)};
    });
    async function look(p, url, name, pic = false) {
        const r = await p.goto(url).catch((e) => ({err: flat(e.message, 160)})); await idle(p).catch(() => {});
        const b = await bits(p).catch((e) => ({err: flat(e.message)}));
        const o = {status: r && r.status ? r.status() : (r && r.err) || null, url: rel(p.url()), title: await p.title(), h1: flat((await p.locator('h1').allInnerTexts().catch(() => [])).join(' | '), 100), ...b};
        if (name) await snap(name, o, p, pic);
        return o;
    }
    const short = (o) => `${o.status} ${o.box ? `box${o.box.shown ? '' : ' hidden'}/${o.box.links.length}` : o.sidebar ? 'sidebar, no box' : 'no sidebar'} links/${(o.discovery || []).filter((x) => /WebFeedGatewayPlugin/.test(x)).length}`;
    async function feed(C, type) {
        const r = await guest.page.request.get(cu(C, `/gateway/plugin/WebFeedGatewayPlugin/${type}`)); const body = await r.text();
        const items = [...body.matchAll(/<(entry|item)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g)].map((m) => m[2]);
        return {status: r.status(), items: items.map((x) => flat((x.match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1], 60)), summary: items.map((x) => flat((x.match(/<(?:summary|description)[^>]*>([\s\S]*?)<\/(?:summary|description)>/) || [])[1], 160))};
    }

    // ------------------------------------------------------------------ Appearance › Setup › "Sidebar"
    const sideBox = () => page.locator('#appearance-setup input[name="sidebar"][value="WebFeedBlockPlugin"]').first();
    async function setup(C) {
        await page.goto('about:blank'); await page.goto(cu(C, '/management/settings/website')); await page.locator('#appearance-button').click(); await idle(page);
        await page.locator('#appearance').getByRole('tab', {name: 'Setup', exact: true}).click(); await sideBox().waitFor({timeout: T}); await idle(page); await sleep(400);
    }
    const sideList = () => page.locator('#appearance-setup input[name="sidebar"]').evaluateAll((els) => els.map((e) => `${e.checked ? '[x]' : '[ ]'} ${(e.closest('label') || e.parentElement).innerText.replace(/\s+/g, ' ').trim()} (${e.value})`));
    async function saveSetup() {
        const f = page.locator('#appearance-setup form').first();
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await f.getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w;
        const said = await f.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 8000}).then(() => 'Saved').catch(() => null);
        return {status: r && r.status(), said};
    }

    try {
        // ================================================================ roles
        await part('roles', async () => {
            const levels = isOPS ? ['mg', 'se', 'as', 'au', 'rd'] : ['mg', 'ed', 'pe', 'se', 'as', 'rv', 'au', 'rd'];
            const C = await world('r', {}, {users: levels}); await sub(C, 'one');
            const R = isOPS ? null : await world('n', {roles: {editor: {permitSettings: false}}}, {users: ['ed']});
            const out = {context: C.path}; let n = 10;
            for (const [k, X] of [...levels.map((l) => [l, C]), ['admin', C], ...(R ? [['ed', R]] : [])]) {
                const name = X === R ? 'ed-nopermit' : k; const o = out[name] = {};
                await as(X, k); await page.goto(cu(X, '/management/settings/website')); await idle(page);
                o.url = rel(page.url()); o.settingsMenu = await page.locator('nav').getByText('Settings', {exact: true}).count();
                o.denied = flat(((await page.locator('body').innerText()).match(/The current role does not have access to this operation\./) || [])[0]);
                await snap(`${name}-website`, {}, page, false);
                if (await page.locator('#plugins-button').count()) {
                    n += 1; await plugins(X); await expand(); o.rowOffers = (await controls().locator('a:visible').allInnerTexts()).map((x) => flat(x));
                    await snap(`${name}-row`, {}, page, k === 'admin' || k === 'mg');
                    await pressSettings(); await set({number: String(n)}); o.ok = await ok(`${name}-ok`, false);
                    await pressSettings(); o.samePage = (await read()).number; await cancelLink().click(); await sleep(600);
                    await setup(X); o.sidebarBefore = await sideList(); const was = await sideBox().isChecked();
                    await sideBox().setChecked(!was); o.sidebarSave = await saveSetup(); await snap(`${name}-sidebar`, {}, page, false);
                    await page.reload(); await idle(page); await page.locator('#appearance').getByRole('tab', {name: 'Setup', exact: true}).click(); await sideBox().waitFor({timeout: T}); await idle(page);
                    o.sidebar = {was, now: await sideBox().isChecked()}; const h = await look(guest.page, cu(X)); o.home = short(h);
                }
            }
            // the plugin disabled: what the row offers the manager and the administrator
            for (const k of ['mg', 'admin']) {
                await as(C, k); await plugins(C); const cb = row().getByRole('checkbox');
                if (await cb.isChecked()) {
                    await cb.click({noWaitAfter: true}); await sleep(900); const d = page.locator('[role="dialog"]:visible').last(); out.disableAsks = flat(await d.innerText().catch(() => null));
                    await d.getByRole('button', {name: 'OK', exact: true}).click(); await idle(page); await sleep(900);
                }
                out[`disabled-same-page-${k}`] = {ticked: await row().getByRole('checkbox').isChecked(), arrow: await row().locator('a.show_extras, a.hide_extras').count(), offers: (await controls().locator('a').allInnerTexts()).map((x) => flat(x))};
                await plugins(C); if (await row().locator('a.show_extras').count()) await expand();
                out[`disabled-reloaded-${k}`] = {ticked: await row().getByRole('checkbox').isChecked(), arrow: await row().locator('a.show_extras, a.hide_extras').count(), next: await controls().getAttribute('class').catch(() => null), offers: (await controls().locator('a:visible').allInnerTexts()).map((x) => flat(x))};
                await snap(`${k}-row-disabled`);
            }
            fact('roles', out);
        });

        // ================================================================ window
        await part('window', async () => {
            const C = await world('w', {categories: [{path: 'cat', title: 'Cat One'}]});
            await sub(C, 'first', {categories: ['cat'], keywords: ['tides']}); await sleep(1200); await sub(C, 'second', {categories: ['cat'], keywords: ['reefs']});
            const out = {context: C.path, storedNew: stored(C)};
            await as(C, 'mg'); await open(C);
            out.fresh = {state: await read(), text: await seen(), aria: await win().ariaSnapshot(),
                radios: await form().locator('input[type=radio]').evaluateAll((els) => els.map((e) => `${e.name}=${e.value} "${(document.querySelector(`label[for="${e.id}"]`) || e.closest('label')).innerText.trim()}"${e.checked ? ' chosen' : ''}`)),
                buttons: await win().getByRole('button').evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => e.getAttribute('aria-label') || e.innerText.trim())),
                closeButtons: await win().getByRole('button', {name: /close|×/i}).count(), times: await win().getByText('×').count(),
                asterisks: await win().evaluate((d) => { const o = []; const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const e = w.currentNode.parentElement; if (/\*/.test(w.currentNode.data) && e.offsetParent && !/SCRIPT|STYLE/.test(e.tagName)) o.push(w.currentNode.data.trim()); } return o; })};
            await snap('fresh');
            await loc(page, 'the "Web Feed Plugin" window\'s form', form()); await loc(page, 'the window\'s "Close" (arrow at the top)', arrow());
            await loc(page, 'the window\'s "Cancel"', cancelLink()); await loc(page, 'the window\'s "OK"', okButton()); await loc(page, 'the number box', box());
            await cancelLink().click(); await sleep(600);

            // 16a, 16b: each value on a window freshly opened, two other controls changed
            out.refused = {};
            const other = {page: 'all', identifiers: true};
            for (const [i, v] of ['', ' ', '0', '-3', 'abc', '0.5', '-0.5', 'x5'].entries()) {
                await open(C); await set({...other, number: v}); const o = out.refused[JSON.stringify(v)] = {first: await ok(`refused-${i}`, i < 5)};
                if (o.first.stillOpen) {
                    if (i === 0 || i === 4) {
                        o.label = await form().evaluate((f) => { const b = f.querySelector('input[name="recentItems"]'); return {label: f.querySelector(`label[for="${b.id}"]`)?.innerText, numberWords: /Number of publications to display/.test(f.innerText)}; });
                        o.again = await ok(`refused-${i}-again`); o.fieldError = await form().locator('label.error:visible, .error:visible').allInnerTexts();
                    }
                    await cancelLink().click(); await sleep(600);
                }
                await pressSettings(); o.samePage = await read(); await cancelLink().click(); await sleep(400);
                await open(C); o.reloaded = await read(); o.stored = stored(C); await cancelLink().click(); await sleep(400);
            }
            // a refusal, then a good number in the same window
            await open(C); await set({...other, number: 'abc'}); const mend = out.mended = {refused: (await ok('mended-refused', false)).stillOpen};
            await box().click(); await page.keyboard.type('12'); mend.ok = await ok('mended-ok'); await open(C); mend.reloaded = await read(); await cancelLink().click(); await sleep(400);

            // 16c: kept numbers; read on the same page and after a reload
            out.kept = {};
            for (const [i, v] of ['3abc', '2.5', '+5', '007', '1e3', '1000000', '1,000', '1 000', ' 8', '1', '9'.repeat(20)].entries()) {
                await open(C); await set({number: v}); const o = out.kept[v] = {ok: await ok(`kept-${i}`, false)};
                await pressSettings(); o.samePage = (await read()).number; await cancelLink().click(); await sleep(400);
                await open(C); o.reloaded = (await read()).number; o.stored = stored(C).filter((x) => /recentItems/.test(x))[0]; await cancelLink().click(); await sleep(400);
            }

            // 16d {OJS}
            if (isOJS) {
                out.unchecked = {};
                for (const [i, v] of ['', 'abc', '-3', '0', '0.5', '4', '6abc'].entries()) {
                    await open(C); await set({items: 'issue', number: v}); const o = out.unchecked[JSON.stringify(v)] = {ok: await ok(`unchecked-${i}`, i < 2)};
                    await pressSettings(); o.samePage = await read(); await cancelLink().click(); await sleep(400);
                    await open(C); o.reloaded = await read(); o.stored = stored(C); await cancelLink().click(); await sleep(400);
                }
                // back to "a fixed number" over a stored 0
                await open(C); await set({items: 'issue', number: ''}); await ok('zero-stored', false);
                await open(C); await set({items: 'recent'}); out.recentOverZero = await ok('recent-over-zero'); if (await isOpen()) { await cancelLink().click(); await sleep(400); }
                // refused first, then the current issue chosen in the same window with the box left empty
                await open(C); await set({items: 'recent', number: 'abc'}); const o = out.issueAfterRefusal = {refused: await ok('issue-after-refusal-1', false)};
                await set({items: 'issue'}); o.ok = await ok('issue-after-refusal-2');
                if (await isOpen()) { await set({number: 'abc'}); o.okAbc = await ok('issue-after-refusal-3'); if (await isOpen()) { await cancelLink().click(); await sleep(400); } }
                await open(C); o.reloaded = await read(); await cancelLink().click(); await sleep(400);
            }

            // Rule 16: every setting with one "OK"; the feeds and the links at their next load
            const who = `'${C.u('mg')}'`;
            const trace = async () => ({mailManager: await app.mail.count({to: `${C.u('mg')}@mail.test`}), mailAuthor: await app.mail.count({to: `${C.u('au')}@mail.test`}), mailReader: await app.mail.count({to: `${C.u('rd')}@mail.test`}),
                notifications: sql(app, `select count(*) from notifications where context_id=${C.id}`), kept: sql(app, `select n.type, count(*) from notifications n join users u on u.user_id=n.user_id where u.username=${who} group by 1 order by 1`),
                submissionLog: sql(app, `select count(*) from event_log e join submissions s on s.submission_id=e.assoc_id where s.context_id=${C.id}`), emailLog: sql(app, `select count(*) from email_log e join submissions s on s.submission_id=e.assoc_id where s.context_id=${C.id}`)});
            const now = async (k) => ({home: short(await look(guest.page, cu(C))), about: short(await look(guest.page, cu(C, '/about'), `${k}-about`)), atom: await feed(C, 'atom'), rss2: await feed(C, 'rss2'), rss: await feed(C, 'rss')});
            await open(C); await set({page: 'homepage', number: '30', identifiers: false, ...(isOJS ? {items: 'recent'} : {})}); await ok('together-0', false);
            const tg = out.together = {before: await now('together-before'), traceBefore: await trace()};
            await open(C); await set({page: 'all', number: '1', identifiers: true}); tg.ok = await ok('together-1'); await sleep(1500);
            tg.after = await now('together-after'); await open(C); tg.reloaded = await read(); await cancelLink().click(); await sleep(400);
            if (isOJS) { await open(C); await set({page: 'issue', items: 'issue', number: '9'}); tg.ok2 = await ok('together-2'); tg.after2 = await now('together-after2'); await open(C); tg.reloaded2 = await read(); await cancelLink().click(); }
            tg.traceAfter = await trace(); tg.stored = stored(C);
            fact('window', out);
        });

        // ================================================================ closing
        await part('closing', async () => {
            const C = await world('c'); await as(C, 'mg');
            const out = {context: C.path}; const outHow = {
                cancel: async () => { await cancelLink().click(); },
                arrow: async () => { await arrow().click(); },
                escape: async () => { await page.keyboard.press('Escape'); },
                outside: async () => { await page.mouse.click(60, 700); },
                leave: async () => { await page.goto(cu(C, '/management/settings/workflow')).catch(() => {}); await idle(page).catch(() => {}); },
                reload: async () => { await page.reload().catch(() => {}); await idle(page).catch(() => {}); },
            };
            const change = {
                none: async () => {},
                typed: async () => { await box().click(); await page.keyboard.press('End'); await page.keyboard.type('7'); }, // the caret stays in the box
                typedOut: async () => { await box().click(); await page.keyboard.press('End'); await page.keyboard.type('7'); await win().getByRole('heading', {name: 'Settings', exact: true}).click(); await sleep(200); },
                round: async () => { await form().locator('input[name="displayPage"][value="all"]').check(); },
                tick: async () => { await form().locator('input[name="includeIdentifiers"]').check(); },
                everything: async () => { await set({page: 'all', number: '7', identifiers: true, ...(isOJS ? {items: 'issue'} : {})}); },
            };
            const refuse = {
                refused: async () => { await set({number: 'abc'}); await ok('refuse', false); },
                refusedEmpty: async () => { await set({number: 'abc'}); await ok('refuse', false); await okButton().click(); await sleep(600); }, // "This field is required."
                refusedTyped: async () => { await set({number: 'abc'}); await ok('refuse', false); await box().click(); await page.keyboard.type('4'); },
                refusedTypedOut: async () => { await set({number: 'abc'}); await ok('refuse', false); await box().click(); await page.keyboard.type('4'); await win().getByRole('heading', {name: 'Settings', exact: true}).click(); await sleep(200); },
                refusedRound: async () => { await set({number: 'abc'}); await ok('refuse', false); await change.round(); },
                roundRefused: async () => { await set({page: 'all', identifiers: true, number: 'abc'}); await ok('refuse', false); }, // other changes kept in the window, then refused
            };
            async function one(what, how, ans = true) {
                const name = `${what}-${how}${ans ? '' : '-stay'}`; await open(C); const before = await read(); await ({...change, ...refuse})[what]();
                const at = asked.length; const typed = await read(); answer = ans; await snap(`${name}-before`, {}, page, false); await outHow[how](); await sleep(1100);
                const pageDialogs = (await page.locator('[role="dialog"]:visible').filter({hasNot: page.locator('#webFeedSettingsForm')}).allInnerTexts()).map((x) => flat(x, 200));
                const o = {asked: asked.slice(at).map((d) => `${d.type}: ${d.message}${d.type === 'confirm' ? (d.answered ? ' > OK' : ' > Cancel') : ''}`), open: await isOpen(), pageDialogs, before, typed, url: rel(page.url())};
                if (o.open) o.stillHolds = await read();
                await snap(name, {asked: o.asked}, page, ['arrow', 'escape'].includes(how));
                answer = true;
                if (o.open) { await cancelLink().click(); await sleep(600); }
                else if (!['leave', 'reload'].includes(how)) { await sleep(2000); await pressSettings(); o.samePage = await read(); await cancelLink().click(); await sleep(500); }
                await open(C); o.reloaded = await read(); await cancelLink().click(); await sleep(500);
                out[name] = o; console.log(`[k3 ${app.name}] closing ${name} ${JSON.stringify({asked: o.asked, open: o.open, same: JSON.stringify(o.reloaded) === JSON.stringify(before)})}`);
            }
            for (const w of ['none', 'everything', 'typed']) await one(w, 'cancel');
            for (const w of ['none', 'typed', 'typedOut', 'round', 'tick', 'refused', 'refusedEmpty', 'refusedTyped', 'refusedTypedOut', 'refusedRound', 'roundRefused']) await one(w, 'arrow');
            for (const w of ['typed', 'round']) await one(w, 'arrow', false);
            for (const w of ['none', 'typed', 'typedOut', 'round', 'tick', 'refused', 'refusedTyped', 'refusedTypedOut', 'roundRefused']) await one(w, 'leave');
            for (const w of ['typed', 'round']) await one(w, 'reload');
            for (const w of ['none', 'typed', 'typedOut', 'round', 'refused']) await one(w, 'escape');
            for (const w of ['none', 'typed', 'typedOut', 'round', 'refused']) await one(w, 'outside');
            out.stored = stored(C); fact('closing', out);
        });

        // ================================================================ box
        await part('box', async () => {
            const files = isOMP ? {publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: 'Book Manuscript'}, {name: 'HTML', file: 'article.html', genre: 'Book Manuscript'}], chapters: [{title: 'Chapter One', page: true}], series: 'ser'}
                : {galleys: [{label: 'PDF', locale: 'en', file: isOPS ? 'preprint.pdf' : 'article.pdf'}, {label: 'HTML', locale: 'en', file: isOPS ? 'preprint.html' : 'article.html'}]};
            const C = await world('b', {enableAnnouncements: true, announcements: [{title: 'News One'}], categories: [{path: 'cat', title: 'Cat One'}], navigationMenuItems: [{title: 'Notes', path: 'reader-notes', content: 'Some notes.'}],
                ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2024, published: true, galleys: [{label: 'PDF', file: 'article.pdf'}]}, {volume: 2, number: 1, year: 2025, published: true}, {volume: 3, number: 1, year: 2026}]} : {}), ...(isOMP ? {series: [{path: 'ser', title: 'Series One'}]} : {})});
            const s = await sub(C, 'item', {categories: ['cat'], ...files, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2024}} : {})}); const id = s.submissionId;
            const iss = isOJS ? C.raw.issues : []; const galleys = isOMP ? [] : sql(app, `select g.galley_id from publication_galleys g join publications p on p.publication_id=g.publication_id where p.submission_id=${id} order by 1`).split('\n');
            const formats = isOMP ? sql(app, `select f.publication_format_id||'/'||sf.submission_file_id from publication_formats f join publications p on p.publication_id=f.publication_id join submission_files sf on sf.assoc_id=f.publication_format_id and sf.assoc_type=521 where p.submission_id=${id} order by 1`).split('\n').filter(Boolean) : [];
            const pub = isOMP ? 'catalog/category/cat' : isOPS ? 'preprints/category/cat' : 'catalog/category/cat';
            const pages = {home: '', index: '/index', about: '/about', submissions: '/about/submissions', masthead: '/about/editorialMasthead', history: '/about/editorialHistory', contact: '/about/contact', privacy: '/about/privacy', aboutSystem: '/about/aboutThisPublishingSystem',
                announcements: '/announcement', announcement: `/announcement/view/${C.raw.announcements[0].id}`, custom: '/reader-notes', category: `/${pub}`, search: '/search', searchFor: '/search?query=item', login: '/login', register: '/user/register', lostPassword: '/login/lostPassword', notFound: '/no-such-page',
                ...(isOJS ? {archive: '/issue/archive', issueBare: '/issue', current: '/issue/current', issue1: `/issue/view/${iss[0].id}`, issue2: `/issue/view/${iss[1].id}`, issueGalley: `/issue/view/${iss[0].id}/${iss[0].galleys[0].id}`, issueUnpublished: `/issue/view/${iss[2].id}`,
                    article: `/article/view/${id}`, articlePdf: `/article/view/${id}/${galleys[0]}`, articleHtml: `/article/view/${id}/${galleys[1]}`, readers: '/information/readers'} : {}),
                ...(isOMP ? {catalog: '/catalog', newReleases: '/catalog/newReleases', series: '/catalog/series/ser', book: `/catalog/book/${id}`, readers: '/information/readers'} : {}),
                ...(isOPS ? {archives: '/preprints', preprint: `/preprint/view/${id}`, preprintPdf: `/preprint/view/${id}/${galleys[0]}`, preprintHtml: `/preprint/view/${id}/${galleys[1]}`} : {})};
            if (isOMP) formats.forEach((f, i) => { pages[`file${i + 1}`] = `/catalog/view/${id}/${f}`; });
            const out = {context: C.path, item: id, galleys, formats};

            await as(C, 'mg'); await setup(C); out.sidebarNew = await sideList(); await snap('sidebar-new');
            await loc(page, 'Appearance › Setup: the "Sidebar" box "Web Feed Plugin"', sideBox());
            out.homeUnplaced = short(await look(guest.page, cu(C), 'home-unplaced', true)); out.aboutUnplaced = short(await look(guest.page, cu(C, '/about')));
            // ticked and left unsaved
            await sideBox().check(); let at = asked.length; await page.locator('#appearance').getByRole('tab', {name: 'Theme', exact: true}).click(); await sleep(700);
            await page.locator('#appearance').getByRole('tab', {name: 'Setup', exact: true}).click(); await sleep(500); out.unsavedAfterTab = {asked: asked.slice(at), ticked: await sideBox().isChecked()};
            at = asked.length; await page.goto(cu(C, '/management/settings/workflow')); await idle(page); out.unsavedLeft = {asked: asked.slice(at)}; await setup(C); out.unsavedLeft.ticked = await sideBox().isChecked();
            // ticked and saved
            await sideBox().check(); out.save = await saveSetup(); await snap('sidebar-saved'); await setup(C); out.sidebarSaved = await sideList();

            const round = async (key, pics) => { const o = {}; for (const [k, p] of Object.entries(pages)) o[k] = await look(guest.page, cu(C, p), `${key}-${k}`, pics && ['home', 'about', 'archive', 'catalog', 'archives', 'article', 'articlePdf', 'preprintPdf'].includes(k)); out[key] = Object.fromEntries(Object.entries(o).map(([k, v]) => [k, `${short(v)} · ${v.title} · ${v.url}`])); return o; };
            const arrive = await round('arrival', true);
            out.boxOnHome = arrive.home.box; out.boxSame = Object.entries(arrive).filter(([, v]) => v.box && JSON.stringify(v.box) !== JSON.stringify(arrive.home.box)).map(([k]) => k); out.discoveryOnHome = arrive.home.discovery;
            if (isOJS) out.archiveNames = {title: arrive.archive.title, h1: arrive.archive.h1, menu: await (async () => { await look(guest.page, cu(C)); return guest.page.locator('#navigationPrimary a[href$="/issue/archive"]').allInnerTexts(); })(), sidebar: arrive.archive.otherBoxes};
            for (const c of ['all', ...(isOJS ? ['issue'] : []), 'homepage']) {
                await as(C, 'mg'); await open(C); await set({page: c}); out[`set-${c}`] = await ok(`set-${c}`, false);
                await round(`choice-${c}`, false);
            }
            // signed in as a Reader, at the last choice ("…homepage…")
            await signIn(guest.page, C.u('rd'), {contextPath: C.path}); const rd = out.reader = {};
            for (const k of ['home', 'about', 'search', ...(isOJS ? ['archive', 'issue1', 'article'] : isOMP ? ['catalog', 'book'] : ['archives', 'preprint'])]) { const v = await look(guest.page, cu(C, pages[k]), `reader-${k}`); rd[k] = short(v); }
            { const v = await look(guest.page, cu(C, '/user/profile'), 'reader-profile'); rd.profile = `${short(v)} ${v.url}`; }
            await signOut(guest.page).catch(() => {});
            // the three links pressed, one by one
            out.pressed = {};
            for (const n of ['Atom logo', 'RSS2 logo', 'RSS1 logo']) {
                await guest.page.goto(cu(C, '/about')); await idle(guest.page); const l = guest.page.getByRole('link', {name: n, exact: true}); await loc(guest.page, `the box's "${n}"`, l);
                const dl = guest.page.waitForEvent('download', {timeout: 7000}).then((d) => d.suggestedFilename()).catch(() => null);
                await l.click({noWaitAfter: true}).catch(() => {}); const file = await dl; const u = rel(guest.page.url());
                out.pressed[n] = {count: 1, file, url: u, text: flat(await guest.page.locator('body').innerText().catch(() => null), 160)}; await snap(`pressed-${n.split(' ')[0]}`, {}, guest.page);
            }
            // unticked again
            await as(C, 'mg'); await setup(C); await sideBox().uncheck(); out.unplaced = await saveSetup(); out.afterUnplaced = {home: short(await look(guest.page, cu(C), 'home-unticked')), about: short(await look(guest.page, cu(C, '/about')))};
            fact('box', out);
        });

        // ================================================================ empty
        await part('empty', async () => {
            const out = {};
            for (const c of ['homepage', 'all']) {
                const C = await world(`e${c[0]}`, {plugins: {webfeedplugin: {enabled: true, settings: {displayPage: c}}}, sidebar: ['WebFeedBlockPlugin']}, {users: ['mg']}); const o = out[c] = {context: C.path};
                for (const [k, p] of Object.entries({home: '', about: '/about', login: '/login', ...(isOJS ? {archive: '/issue/archive', current: '/issue/current'} : isOMP ? {catalog: '/catalog'} : {archives: '/preprints'})})) { const v = await look(guest.page, cu(C, p), `${c}-${k}`); o[k] = short(v); if (k === 'home') o.box = v.box; }
            }
            fact('empty', out);
        });

        // ================================================================ announce {OJS}
        if (isOJS) await part('announce', async () => {
            const C = await world('a', {enableAnnouncements: true, announcements: [{title: 'News One'}], issues: [{volume: 1, number: 1, year: 2024, published: true}],
                plugins: {webfeedplugin: {enabled: true}, announcementfeedplugin: {enabled: true, settings: {displayPage: 'homepage'}}}, sidebar: ['WebFeedBlockPlugin', 'AnnouncementFeedBlockPlugin']});
            const list = {home: '', about: '/about', archive: '/issue/archive', announcements: '/announcement', search: '/search', login: '/login'}; const out = {context: C.path};
            const walk = async (key) => { out[key] = {}; for (const [k, p] of Object.entries(list)) { const v = await look(guest.page, cu(C, p), `${key}-${k}`); out[key][k] = {boxes: v.otherBoxes, discovery: v.discovery.length}; } };
            await walk('homepage');
            for (const c of ['announcement', 'all']) {
                await as(C, 'mg'); await page.goto(cu(C, '/management/settings/website')); await page.locator('#plugins-button').click();
                const r = page.locator('#pluginGridContainer tr.gridRow').filter({hasText: 'Announcement Feed Plugin'}).first(); await r.waitFor({timeout: T}); await idle(page); await r.locator('a.show_extras').click(); await sleep(400);
                await r.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Settings', exact: true}).click(); const f = page.locator('#announcementFeedSettingsForm'); await f.waitFor({timeout: T}); await idle(page); await sleep(400);
                if (c === 'announcement') { out.window = flat(await f.innerText(), 900); await snap('window'); }
                await f.locator(`input[name="displayPage"][value="${c}"]`).check(); if (!(await f.locator('input[name="recentItems"]').inputValue())) await f.locator('input[name="recentItems"]').fill('5');
                await win().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1200); await idle(page); out[`${c}-notices`] = (await snap(`set-${c}`, {}, page, false)).notices; await walk(c);
            }
            fact('announce', out);
        });
    } finally {
        await guest.close(); await close();
    }
});
