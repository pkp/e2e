// U41 on stable-3_5_0, claim check K4: the helpers of k4.js (never run on its own).
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {launch, signIn, shot, record, idle, tag, sql, rawKeys} = kit;
const {waitForEditorReady} = require('../../../support/richtext.js');

const T = 30_000;
const LINE = path.resolve(__dirname, '../../../../..'); // lines/stable-3_5_0
const ROOT = path.resolve(LINE, '../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 700) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');

// The app's shared lock, taken by the script itself and let go between screens once held for HOLD seconds, so a waiting
// fix trial gets its turn (the pattern of shared/playwright/checks/U10/I1230/i1230.js).
const HOLD = 150;
let holder = null, since = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    if (holder) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; since = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const screen = async (page) => {
    const s = await kit.screen(page);
    if (holder && Date.now() - since > HOLD * 1000) { await give(); await take(); }
    return s;
};
const locked = async (app, fn) => { appName = app.name; await take(); try { await fn(); } finally { await give(); } };

const LANGS = ['en'];
const ROR = {id: 'https://ror.org/05k5abc12', status: 'active',
    names: [{lang: 'en', types: ['ror_display', 'label'], value: 'Quayside Harbour Institute'}],
    locations: [{geonames_details: {country_name: 'Canada'}}]};

function make(app, part) {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const run = process.env.PROBE_RUN || 'r0';
    const LANDING = isOJS ? 'article/view' : isOMP ? 'catalog/book' : 'preprint/view';
    const facts = {run, app: app.name, part};
    const fact = (k, v) => { facts[k] = v; record(`${part}-facts`, facts); console.log(`[k4 ${run} ${app.name}] ${part}.${k}: ${JSON.stringify(v).slice(0, 1400)}`); };
    let n = 0;
    const snap = async (page, name, png = true) => {
        const k = `${part}-${String(++n).padStart(2, '0')}-${name}`;
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), text: {}, notices: []}; }
        record(k, s);
        if (png) await shot(page, k).catch(() => {});
        return {...s, file: k};
    };
    const step = async (key, fn) => {
        const t0 = Date.now();
        try { const v = await fn(); if (v !== undefined) fact(key, v); return v; } catch (e) { fact(`${key} FAILED`, flat(e.stack || e.message, 700)); return null; } finally { console.log(`[k4 ${run} ${app.name}] ${part}.${key} ${Math.round((Date.now() - t0) / 1000)}s`); }
    };
    const url = (c, p = '') => app.url(`/index.php/${c}${p}`);
    const user = (t, k, roles, givenName, familyName) => ({username: `${t}${k}`, roles, givenName, familyName, email: `${t}${k}@mail.test`});

    // ---------------------------------------------------------------- seeds
    async function context(k, {users, context: extra = {}, sections, ...more}) {
        const t = tag(`u41k4${k}`);
        const {locales = LANGS, ...ctx} = extra;
        const r = await app.api.createContext({
            tag: t, context: {name: `U41 K4 ${k}`, acronym: 'K4U', supportedLocales: locales, supportedFormLocales: locales, supportedSubmissionLocales: locales, ...ctx},
            users: users(t),
            ...(isOJS ? {sections: sections || [{abbrev: 'ART', title: 'Articles'}], issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {}),
            ...(isOPS ? {sections: (sections || [{abbrev: 'PRE', title: 'Preprints', path: 'preprints'}]).map((s) => ({wordCount: 0, ...s}))} : {}),
            ...more,
        });
        return {t, id: r.contextId || r.id, response: r};
    }
    async function submission(c, k, extra = {}) {
        const pub = extra.published ? {submitted: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {})} : {};
        const r = await app.api.createSubmission({tag: `${c.t}${k}`, context: c.t, submitter: `${c.t}a`, title: `Item ${k}`, abstract: 'An abstract.', ...pub, ...extra});
        return {id: r.submissionId, pub: r.publicationId || Number(sql(app, `select max(publication_id) from publications where submission_id=${Number(r.submissionId)}`)), response: r};
    }
    /** What the database holds for a submission's contributors, beside a screen. */
    const authorsDb = (sid) => sql(app, `select p.publication_id, coalesce(p.primary_contact_id::text,'-'), a.author_id, a.user_group_id, a.seq, a.email from publications p left join authors a on a.publication_id = p.publication_id where p.submission_id=${Number(sid)} order by 1, 5, 3`).split('\n');

    // ---------------------------------------------------------------- browsers
    async function session(username, c) {
        const {page, close} = await launch(app);
        const S = {page, close, asked: [], errors: [], writes: []};
        page.on('dialog', async (d) => { S.asked.push({type: d.type(), message: flat(d.message(), 300)}); if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {}); });
        page.on('pageerror', (e) => S.errors.push({script: flat(e.message, 300), url: rel(page.url())}));
        page.on('response', async (r) => {
            const m = r.request().method();
            if (r.status() >= 500) S.errors.push({status: r.status(), method: m, url: rel(r.url())});
            if (m !== 'GET' && /\/api\/v1\/|\$\$\$call\$\$\$/.test(r.url())) S.writes.push({op: r.request().headers()['x-http-method-override'] || m, url: rel(r.url()).split('?')[0], status: r.status(), body: r.status() >= 400 ? flat(await r.text().catch(() => ''), 400) : undefined});
        });
        await page.route('https://api.ror.org/**', (r) => {
            const q = decodeURIComponent(r.request().url()).toLowerCase();
            return r.fulfill({status: 200, contentType: 'application/json', headers: {'Access-Control-Allow-Origin': '*'}, body: JSON.stringify({items: q.includes('quayside') ? [ROR] : []})});
        });
        if (username) await signIn(page, username, c ? {contextPath: c.t} : {});
        S.go = async (u) => { const r = await page.goto(u); await idle(page).catch(() => {}); return r ? r.status() : null; };
        return S;
    }

    // ---------------------------------------------------------------- the contributors list and its form
    const PANEL = '.contributorsListPanel, .listPanel--contributor';
    const list = (page) => page.locator(PANEL).first();
    const row = (page, name) => list(page).locator('.listPanel__item').filter({hasText: name}).first();
    async function openList(S, c, sid, {locale = 'en', view = 'editorial'} = {}) {
        await S.go(url(c.t, `/${locale}/dashboard/${view}?workflowSubmissionId=${sid}&workflowMenuKey=publication_contributors`));
        await list(S.page).waitFor({timeout: 45_000});
        await idle(S.page); await sleep(500);
    }
    const rows = (page) => list(page).locator('.listPanel__item').evaluateAll((els) => els.map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim()));
    const form = (page) => page.locator('[data-cy="active-modal"]').filter({has: page.locator('input[name^="givenName"]')}).last();
    async function openForm(S, name = null) {
        if (name) await row(S.page, name).getByRole('button', {name: /^(Edit|Modifier|Éditer)/}).first().click();
        else await list(S.page).getByRole('button', {name: /^(Add Contributor|Ajouter)/}).click();
        const d = form(S.page);
        await d.locator('input[name^="givenName"]').first().waitFor({timeout: T});
        await idle(S.page); await sleep(700);
        return d;
    }
    const readForm = (d) => d.evaluate((root) => {
        const f = (x) => (x || '').replace(/\s+/g, ' ').trim();
        const vis = (e) => e.getClientRects().length > 0;
        return [...root.querySelectorAll('.pkpFormField')].filter(vis).map((x) => {
            const l = x.querySelector('legend, .pkpFormFieldLabel, .pkpFormField__heading');
            const o = [...x.querySelectorAll('input[type=radio], input[type=checkbox]')].map((i) => `${i.type}: ${f(i.labels && i.labels[0] ? i.labels[0].innerText : i.closest('label') ? i.closest('label').innerText : '')}${i.checked ? ' *' : ''}`);
            const e = [...x.querySelectorAll('.pkpFieldError')].filter(vis).map((q) => f(q.innerText));
            return {label: f(l && l.innerText).slice(0, 120), ...(o.length ? {options: o} : {}), ...(e.length ? {error: e.join(' | ')} : {})};
        });
    });
    async function rich(page, id, text) {
        await page.locator(`#${id}_ifr`).waitFor({timeout: T});
        await waitForEditorReady(page, id);
        const b = page.frameLocator(`#${id}_ifr`).locator('body');
        await b.click(); await b.fill(text);
    }
    async function affiliation(S, d, name, ror = false) {
        const f = d.locator('.pkpFormField--affiliations, #contributor-affiliations').first();
        const box = f.locator('input.pkpAutosuggest__input');
        await box.click(); await box.pressSequentially(name, {delay: 20});
        const item = ror ? f.locator('li.autosuggest__results-item').filter({has: S.page.locator(`a[href="${ROR.id}"]`)}).first() : f.locator('li.autosuggest__results-item').filter({hasText: name}).first();
        await item.waitFor({timeout: 15_000}); await sleep(500);
        await item.click(ror ? {position: {x: 8, y: 8}} : {}); await sleep(400);
        await f.getByRole('button', {name: 'Add', exact: true}).click();
        await idle(S.page); await sleep(700);
    }
    const affiliationRows = (d) => d.locator('.pkpFormField--affiliations tbody tr, #contributor-affiliations tbody tr').evaluateAll((els) => els.map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 90)));
    async function fill(S, d, x) {
        const box = (nm, l = 'en') => d.locator(`input[name="${nm}-${l}"]`);
        if (x.given) await box('givenName', x.lang).fill(x.given);
        if (x.family) await box('familyName', x.lang).fill(x.family);
        if (x.preferred) await box('preferredPublicName', x.lang).fill(x.preferred);
        if (x.email) await d.locator('input[name="email"]').fill(x.email);
        if (x.country !== null) { const s = d.locator('select[name="country"]'); if (!(await s.inputValue())) await s.selectOption('CA'); }
        for (const a of x.affiliations || []) await affiliation(S, d, a === ROR ? 'Quayside Harbour' : a, a === ROR);
        if (x.role) await d.locator('label').filter({hasText: new RegExp(`^\\s*${x.role}\\s*$`)}).locator('input[type=radio]').check();
        if (x.bio) await rich(S.page, `contributor-biography-control-${x.lang || 'en'}`, x.bio);
        if (x.unlisted) await d.getByRole('checkbox', {name: /Include this contributor when identifying/}).uncheck();
        if (x.volumeEditor !== undefined) await d.locator('input[name="isVolumeEditor"]').setChecked(x.volumeEditor);
    }
    /** "Save" pressed: the answer, whether the window went, and what it shows when it stayed. */
    async function save(S, d) {
        const from = S.writes.length;
        await d.getByRole('button', {name: /^(Save|Enregistrer|Sauvegarder)$/}).click();
        await d.locator('input[name^="givenName"]').first().waitFor({state: 'detached', timeout: 6_000}).catch(() => {});
        await idle(S.page); await sleep(500);
        const open = await form(S.page).locator('input[name^="givenName"]').first().isVisible().catch(() => false);
        return {open, writes: S.writes.slice(from), ...(open ? {errors: (await form(S.page).locator('.pkpFieldError:visible, .pkpFormErrors:visible').allInnerTexts()).map((x) => flat(x))} : {})};
    }
    async function add(S, x) { const d = await openForm(S); await fill(S, d, x); const r = await save(S, d); if (r.open) throw new Error(`add ${x.given}: ${JSON.stringify(r)}`); return r; }
    async function edit(S, name, x) { const d = await openForm(S, name); await fill(S, d, x); const r = await save(S, d); if (r.open) throw new Error(`edit ${name}: ${JSON.stringify(r)}`); return r; }

    // ---------------------------------------------------------------- the reader's pages
    const LINE_SEL = '.obj_article_summary .authors, .obj_monograph_summary .author, .obj_preprint_summary .authors';
    async function landing(S, c, sid, name, {locale = 'en', rest = '', png = true} = {}) {
        const status = await S.go(url(c.t, `/${locale}/${LANDING}/${sid}${rest}`));
        await sleep(300);
        const s = await snap(S.page, name, png);
        const block = S.page.locator('.item.authors').first();
        const o = await S.page.evaluate(() => {
            const f = (x) => (x || '').replace(/\s+/g, ' ').trim();
            const b = document.querySelector('.item.authors');
            if (!b) return {block: null, body: f(document.body.innerText).slice(0, 300)};
            return {
                lang: document.documentElement.lang, heading: f((b.querySelector('h2') || {}).innerText), text: f(b.innerText).slice(0, 1500), textNoHeading: f([...b.childNodes].filter((x) => x.nodeName !== 'H2').map((x) => x.textContent).join('')).slice(0, 1500),
                entries: [...b.querySelectorAll('ul.authors > li, .sub_item')].map((li) => ({
                    name: f((li.querySelector('.name, .label') || {}).innerText), affiliation: li.querySelector('.affiliation') ? li.querySelector('.affiliation').innerText.trim() : null,
                    role: li.querySelector('.userGroup') ? f(li.querySelector('.userGroup').innerText) : null,
                    ror: [...li.querySelectorAll('a[href*="ror.org"]')].map((a) => ({href: a.getAttribute('href'), text: a.innerText.trim(), title: a.title, label: a.getAttribute('aria-label'), svgTitle: (a.querySelector('title') || {}).textContent || null, svg: !!a.querySelector('svg')})),
                    orcid: [...li.querySelectorAll('.orcid')].map((x) => ({text: f(x.innerText), svg: x.querySelector('svg') ? `${x.querySelector('svg').getAttribute('class')} ${x.querySelectorAll('svg path').length} paths` : null, title: (x.querySelector('svg title') || {}).textContent || null})),
                })),
                icons: b.querySelectorAll('svg').length, links: b.querySelectorAll('a').length,
                bioHeading: f((document.querySelector('.author_bios h2') || {}).innerText), bios: [...document.querySelectorAll('.author_bios .label')].filter((x) => x.tagName !== 'H2').map((x) => x.innerText.trim()), bioTexts: [...document.querySelectorAll('.author_bios .value')].map((x) => f(x.innerText)),
                chapters: [...document.querySelectorAll('.item.chapters li')].map((x) => f(x.innerText)), how: f((document.querySelector('.citation_display .value, .item.citation .value') || {}).innerText).slice(0, 300),
            };
        });
        o.aria = (await block.count()) ? flat(await block.ariaSnapshot(), 2500) : null;
        o.raw = await rawKeys(S.page).catch(() => null);
        return {status, url: rel(S.page.url()), file: s.file, ...o};
    }
    async function listings(S, c, name, {locale = 'en', word = null, only = null, png = false} = {}) {
        const pages = isOJS ? {current: '/issue/current', home: '/index', category: '/catalog/category/k4cat'}
            : isOMP ? {catalog: '/catalog', home: '/index', series: '/catalog/series/k4ser', category: '/catalog/category/k4cat', newReleases: '/catalog/newReleases'}
                : {archive: '/preprints', home: '/index', section: '/preprints/section/preprints', category: '/preprints/category/k4cat'};
        if (word) pages.search = `/search?query=${word}`;
        const out = {};
        for (const [k, p] of Object.entries(pages)) {
            if (only && !only.includes(k)) continue;
            const status = await S.go(url(c.t, `/${locale}${p}`));
            await snap(S.page, `${name}-${k}`, png);
            out[k] = {status, lines: (await S.page.locator(LINE_SEL).allInnerTexts()).map((x) => flat(x))};
        }
        return out;
    }

    // ---------------------------------------------------------------- Settings › Users & Roles › "Roles"
    const {RolesTab} = require(path.join(LINE, 'shared/playwright/pages/RolesConfigurationPages.js'));
    const TITLES = 'Show role title in contributor list';
    const LEVEL = 'Author';
    async function roles(S, c) {
        await S.go(url(c.t, '/en/management/settings/access'));
        await S.page.locator('#roles-button').click();
        await S.page.locator('#roleGridContainer tbody tr.gridRow').first().waitFor({timeout: T});
        await idle(S.page); await sleep(400);
        return new RolesTab(S.page, c.t, {stages: []});
    }
    const roleRows = (page) => page.locator('#roleGridContainer tbody tr.gridRow').evaluateAll((els) => els.map((e) => [...e.querySelectorAll('td')].slice(0, 2).map((x) => { const y = x.querySelector('.label') || x; return (y.innerText || '').replace(/\s+/g, ' ').trim(); }).join(' | ')));
    const readRole = (page) => page.evaluate(() => {
        const f = document.querySelector('form#userGroupForm');
        const v = (n) => { const e = f.querySelector(`[name="${n}"]`); return e ? e.value : null; };
        const l = f.querySelector('select[name="roleId"]');
        return {level: l && l.selectedIndex >= 0 ? l.options[l.selectedIndex].text.trim() : null, levelDisabled: l ? l.disabled : null, en: v('name[en]'), fr: v('name[fr_CA]'), abbrevEn: v('abbrev[en]'), abbrevFr: v('abbrev[fr_CA]'),
            options: [...f.querySelectorAll('#userGroupOptionsContainer input[type=checkbox]')].map((i) => `${i.name}: ${i.checked ? 'ticked' : 'unticked'}${i.disabled ? ' (disabled)' : ''}`), titlesLabel: ((f.querySelector('label[for="showTitle"]') || (f.querySelector('#showTitle') || {}).parentElement || {}).innerText || '').replace(/\s+/g, ' ').trim()};
    });
    /** A role's "Edit" with a change made and "OK" pressed. */
    async function changeRole(S, c, name, change) {
        const tab = await roles(S, c);
        const w = await tab.openEdit(name);
        const before = await readRole(S.page);
        if (change.titles !== undefined) await w.optionBox(TITLES).setChecked(change.titles);
        for (const [l, v] of Object.entries(change.name || {})) {
            if (l !== 'en') { await w.nameBox('en').click(); await sleep(400); }
            await w.nameBox(l).fill(v);
        }
        const from = S.writes.length;
        await w.pressOk(); await idle(S.page); await sleep(900);
        const open = await S.page.locator('form#userGroupForm').isVisible().catch(() => false);
        const s = await snap(S.page, `role-${name.replace(/\W/g, '')}-saved`, false);
        return {before, open, notices: s.notices, writes: S.writes.slice(from).map((x) => `${x.op} ${x.url.replace(/.*call\$\$\$/, '')} ${x.status}`), rows: (await roleRows(S.page)).filter((x) => / \| Author$/.test(x))};
    }
    // ---------------------------------------------------------------- the list itself
    /** The header's buttons and each row's title, reserved line, badges and buttons, as drawn. */
    const readList = (page) => list(page).evaluate((el) => {
        const vis = (n) => !!(n.offsetWidth || n.offsetHeight || n.getClientRects().length);
        const f = (x) => (x || '').replace(/\s+/g, ' ').trim();
        const nm = (b) => f(b.getAttribute('aria-label') || b.innerText) + (b.disabled ? ' (disabled)' : '');
        const items = [...el.querySelectorAll('.listPanel__item')];
        const inItem = (b) => items.some((i) => i.contains(b));
        const badge = (i) => [...i.querySelectorAll('.pkpBadge')].filter(vis).map((b) => b.innerText.trim());
        return {
            heading: f((el.querySelector('h2, h3, h4') || {}).innerText), header: [...el.querySelectorAll('button')].filter((b) => vis(b) && !inItem(b)).map(nm),
            empty: items.length ? null : f(el.innerText).slice(0, 200),
            rows: items.filter(vis).map((i) => ({title: [...i.querySelectorAll('.listPanel__itemTitle')].map((x) => f(x.innerText)).join('|'), under: [...i.querySelectorAll('.listPanel__itemSubtitle')].map((x) => f(x.innerText)).join('|'), underLines: i.querySelectorAll('.listPanel__itemSubtitle').length, badges: badge(i), buttons: [...i.querySelectorAll('button')].filter(vis).map(nm)})),
        };
    });
    const names = (l) => l.rows.map((r) => r.title);
    const head = (page, label) => list(page).getByRole('button', {name: label, exact: true});
    async function press(S, label) { const from = S.writes.length; await head(S.page, label).click({timeout: T}); await idle(S.page); await sleep(600); return S.writes.slice(from); }
    async function arrow(S, name, dir, times = 1) { for (let i = 0; i < times; i++) { await row(S.page, name).getByRole('button', {name: `${dir} position of ${name}`, exact: true}).click({timeout: T}); await sleep(250); } }
    /** "Preview" pressed: the window's words and its table; closed by its "Close". */
    async function preview(S, name = null) {
        await head(S.page, 'Preview').click({timeout: T});
        const d = S.page.getByRole('dialog', {name: 'List of Contributors'}).last();
        await d.waitFor({timeout: T}); await idle(S.page); await sleep(400);
        const s = name ? await snap(S.page, name) : null;
        const o = await d.evaluate((e) => ({title: ((e.querySelector('h1, h2') || {}).innerText || '').trim(), words: [...e.querySelectorAll('p')].map((x) => x.innerText.trim()).filter(Boolean).join(' '), rows: [...e.querySelectorAll('tr')].map((r) => [...r.children].map((c) => c.textContent.replace(/\s+/g, ' ').trim()))}));
        await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900);
        return {...o, ...(s ? {file: s.file} : {})};
    }
    /** The list, or the list and "Preview", after a fresh load. */
    async function fresh(S, c, sid, name = null, opts = {}) { await openList(S, c, sid, opts); if (name) await snap(S.page, name); return {list: await readList(S.page), preview: await preview(S, name && `${name}-preview`)}; }
    const deleteDialog = (page) => page.getByRole('dialog').filter({hasText: 'Are you sure you want to remove'}).last();
    async function openDelete(S, name) {
        await row(S.page, name).getByRole('button', {name: 'Delete', exact: true}).click({timeout: T});
        const d = deleteDialog(S.page); await d.waitFor({timeout: T}); await sleep(300);
        return {d, text: flat(await d.innerText()), title: await d.getAttribute('aria-label').catch(() => null), buttons: (await d.getByRole('button').allInnerTexts()).map((x) => flat(x))};
    }
    async function remove(S, name) {
        const x = await openDelete(S, name); const from = S.writes.length;
        await x.d.getByRole('button', {name: 'Delete Contributor', exact: true}).click(); await x.d.waitFor({state: 'detached', timeout: 8_000}).catch(() => {});
        await idle(S.page); await sleep(600);
        return {text: x.text, buttons: x.buttons, writes: S.writes.slice(from), stillOpen: await deleteDialog(S.page).count()};
    }
    async function setPrimary(S, name) { const from = S.writes.length; await row(S.page, name).getByRole('button', {name: 'Set Primary Contact', exact: true}).click({timeout: T}); await idle(S.page); await sleep(700); return S.writes.slice(from); }
    /** Whatever dialog is open on top of the workflow: its words; `ok` presses its "OK". */
    async function topDialog(S, ok = true) {
        const d = S.page.getByRole('dialog').filter({has: S.page.getByRole('button', {name: 'OK', exact: true})}).last();
        if (!(await d.count())) return null;
        const t = flat(await d.innerText()); if (ok) { await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(600); } return t;
    }

    // ---------------------------------------------------------------- the workflow around it
    const {WorkflowPage} = require(path.join(LINE, 'shared/playwright/pages/WorkflowPage.js'));
    const flow = (S, c) => new WorkflowPage(S.page, c.t, {labels: isOPS ? {publicationGroup: 'Preprint'} : {}});
    const PUBLISH = isOJS ? 'Schedule For Publication' : isOMP ? 'Publish' : 'Post';
    /** The publishing window(s) opened from Contributors, read, and closed (or confirmed). */
    async function publishing(S, c, name, {confirm = false, label = PUBLISH} = {}) {
        const f = flow(S, c); const o = {};
        await f.publishingControl(label).click({timeout: T}); await idle(S.page); await sleep(1200);
        const issue = S.page.locator('select[name="issueId"]');
        if (isOJS && await issue.isVisible().catch(() => false)) {
            await issue.selectOption({index: await issue.locator('option').evaluateAll((e) => e.findIndex((x) => /Vol\. 1/.test(x.textContent)))});
            await S.page.locator('[data-cy="active-modal"]').filter({has: issue}).last().getByRole('button', {name: 'Save', exact: true}).click(); await idle(S.page); await sleep(1200);
        }
        const w = f.publishWindow(); await w.waitFor({timeout: T}); await idle(S.page); await sleep(500);
        o.file = (await snap(S.page, name)).file; o.text = flat(await w.innerText(), 900); o.buttons = (await w.getByRole('button').allInnerTexts()).map((x) => flat(x));
        if (confirm) { const from = S.writes.length; await w.locator('.pkpWorkflow__publishModal').getByRole('button', {name: /^(Publish|Post|Schedule For Publication)$/}).click(); await w.waitFor({state: 'detached', timeout: T}).catch(() => {}); await idle(S.page); await sleep(800); o.writes = S.writes.slice(from); } else { await w.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900); }
        return o;
    }
    /** "Activity Log" › "History" as the signed-in person reads it. */
    async function history(S, c, sid, name = null) {
        const {ActivityLogWindow} = require(path.join(LINE, 'shared/playwright/pages/ActivityLogPages.js'));
        const w = new ActivityLogWindow(S.page, flow(S, c)); await w.open();
        if (name) await snap(S.page, name);
        const l = await w.historyLines(); await w.close(); await sleep(400); return l.map((x) => `${x.user}: ${x.event}`);
    }
    /** What the install wrote down: log lines, email-log lines and notifications of the submission's journal. */
    const written = (c, sid) => ({log: Number(sql(app, `select count(*) from event_log where assoc_type=1048585 and assoc_id=${Number(sid)}`)), emails: Number(sql(app, `select count(*) from email_log where assoc_id=${Number(sid)}`)), notifications: Number(sql(app, `select count(*) from notifications where context_id=${Number(c.id)}`))});
    const EXTRA = {readList, names, head, press, arrow, preview, fresh, deleteDialog, openDelete, remove, setPrimary, topDialog, flow, PUBLISH, publishing, history, written};

    return {app, isOJS, isOMP, isOPS, LANDING, fact, facts, snap, step, url, user, context, submission, authorsDb, session, openList, rows, row, list, form, openForm, readForm, affiliationRows, fill, save, add, edit, landing, listings, roles, roleRows, readRole, changeRole, TITLES, LEVEL, ...EXTRA};
}

module.exports = {make, locked, screen, sleep, flat, rel, ROR, LINE, LANGS, T};
