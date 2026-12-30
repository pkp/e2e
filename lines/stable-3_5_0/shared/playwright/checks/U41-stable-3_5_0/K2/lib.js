// Helpers of k2.js (U41 on stable-3_5_0, claim check K2: the contributor form). Requiring this file runs nothing.
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {launch, signIn, shot, record, idle, tag, sql} = kit;
const {waitForEditorReady} = require('../../../support/richtext.js');

const T = 30_000;
const LINE = path.resolve(__dirname, '../../../../..'); // lines/stable-3_5_0
const ROOT = path.resolve(LINE, '../..');
const RUN = process.env.PROBE_RUN || 's0';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 700) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const FORM = /^(Add Contributor|Edit|Ajouter.*|Modifier|Éditer)$/;

// The app's shared lock, taken by the script and let go between screens once held for HOLD seconds, so a waiting fix
// trial gets its turn (the pattern of shared/playwright/checks/U10/I1230/i1230.js).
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

const PEOPLE = {
    m: ['manager', 'Mona', 'Manager'], e: ['editor', 'Edda', 'Editor'], p: ['productionEditor', 'Pia', 'Production'], s: ['sectionEditor', 'Sid', 'Section'],
    c: ['copyeditor', 'Cora', 'Copy'], a: ['author', 'Quilla', 'Brandt'], b: ['author', 'Bo', 'Boxed'],
};

function make(app, part) {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const K = {app, part, isOJS, isOMP, isOPS, LANDING: {ojs: 'article/view', omp: 'catalog/book', ops: 'preprint/view'}[app.name], facts: {run: RUN, app: app.name, part}};
    let n = 0; const sessions = [];
    K.fact = (k, v) => { K.facts[k] = v === undefined ? null : v; record(`${part}-facts`, K.facts); console.log(`[k2 ${RUN} ${app.name}] ${part}.${k}: ${JSON.stringify(v === undefined ? null : v).slice(0, 1600)}`); return v; };
    K.url = (c, p = '', l = 'en') => app.url(`/index.php/${c.t}/${l}${p}`);
    /** One step: its result is a fact; a step that stops is a "… FAILED" fact, its windows closed. */
    K.step = async (key, fn) => {
        const t0 = Date.now();
        try { const v = await fn(); if (v !== undefined) K.fact(key, v); return v; } catch (e) {
            K.fact(`${key} FAILED`, flat(e.stack || e.message, 700));
            for (const S of sessions.filter((x) => x.snap)) await S.snap(`FAILED-${key}`).catch(() => {});
            return null;
        } finally { console.log(`[k2 ${RUN} ${app.name}] ${part}.${key} ${Math.round((Date.now() - t0) / 1000)}s`); }
    };

    // ------------------------------------------------------------------ seeds
    K.context = async (k, {users = ['m', 'a'], context = {}, sections, ...more} = {}) => {
        const t = tag(`u41k2${k}`);
        const body = {tag: t, context: {name: `U41 K2 ${k}`, acronym: 'K2U', ...context}, users: users.map((u) => ({username: `${t}${u}`, roles: [PEOPLE[u][0]], givenName: PEOPLE[u][1], familyName: PEOPLE[u][2], email: `${t}${u}@mail.test`})), ...more};
        if (isOPS) body.sections = [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}];
        const r = await app.api.createContext(body);
        return {t, id: r.contextId || r.id};
    };
    K.TWO = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};
    K.sub = async (c, k, extra = {}) => {
        const r = await app.api.createSubmission({tag: `${c.t}${k}`, context: c.t, submitter: `${c.t}a`, title: `K2 ${k}`, abstract: 'An abstract.', ...extra});
        return {c, id: r.submissionId, pub: r.publicationId || Number(sql(app, `select max(publication_id) from publications where submission_id=${Number(r.submissionId)}`))};
    };
    /** The stored contributors of a publication, beside a screen. */
    K.stored = (pub) => sql(app, `select a.author_id, a.email, a.user_group_id, a.include_in_browse, coalesce((select string_agg(s.setting_name || '[' || s.locale || ']=' || left(coalesce(s.setting_value, 'NULL'), 90), '; ' order by s.setting_name, s.locale) from author_settings s where s.author_id = a.author_id), ''), coalesce((select string_agg(f.author_affiliation_id || ' ' || coalesce(f.ror, 'typed') || ' ' || coalesce((select string_agg(x.locale || '=' || x.setting_value, ',' order by x.locale) from author_affiliation_settings x where x.author_affiliation_id = f.author_affiliation_id and x.setting_name = 'name'), '-'), ' / ' order by f.author_affiliation_id) from author_affiliations f where f.author_id = a.author_id), 'no affiliation') from authors a where a.publication_id = ${Number(pub)} order by a.author_id`).split('\n').filter(Boolean);

    // ------------------------------------------------------------------ a browser with its traffic
    K.session = async (username, c, bag = app) => {
        const {page, close} = await launch(bag);
        const S = {page, asked: [], errors: [], writes: []};
        S.close = async () => { const i = sessions.indexOf(S); if (i >= 0) sessions.splice(i, 1); await close(); };
        sessions.push(S);
        page.on('dialog', async (d) => { S.asked.push({type: d.type(), message: flat(d.message(), 300)}); await (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); });
        page.on('pageerror', (e) => S.errors.push({script: flat(e.message, 300), url: rel(page.url())}));
        page.on('response', async (r) => {
            const m = r.request().method(), u = r.url();
            if (r.status() >= 500) S.errors.push({status: r.status(), method: m, url: rel(u).split('?')[0]});
            if (m === 'GET' || !/\/api\/v1\/|\$\$\$call\$\$\$/.test(u) || /_test\//.test(u)) return;
            const e = {op: r.request().headers()['x-http-method-override'] || m, method: m, url: rel(u).split('?')[0].replace(/^.*\/api\/v1\//, ''), status: r.status()};
            S.writes.push(e);
            if (/\/contributors/.test(u)) e.sent = [...new URLSearchParams(r.request().postData() || '')].map(([k, v]) => `${k}=${flat(v, 60)}`);
            if (r.status() >= 400) e.answer = flat(await r.text().catch(() => ''), 500);
        });
        await page.route('https://api.ror.org/**', (r) => r.fulfill({status: 200, contentType: 'application/json', headers: {'Access-Control-Allow-Origin': '*'}, body: JSON.stringify({number_of_results: 0, items: []})}));
        if (username) { await signIn(page, username, c ? {contextPath: c.t} : {}); await idle(page); }
        S.settle = async (ms = 500) => { await idle(page).catch(() => {}); await sleep(ms); };
        S.go = async (u) => { const r = await page.goto(u); await S.settle(300); return r ? r.status() : null; };
        S.snap = async (name, png = true) => {
            const k = `${part}-${String(++n).padStart(2, '0')}-${name}`; let s;
            try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), text: {}, notices: []}; }
            record(k, s); if (png) await shot(page, k).catch(() => {});
            return {...s, file: k, said: (s.notices || []).map((x) => flat(x.text || x.message || x, 300))};
        };

        // -------------------------------------------------------------- the list
        S.panel = () => page.locator('.listPanel--contributor').first();
        S.rows = () => S.panel().locator('.listPanel__item').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
        S.list = async (sub, {view = 'editorial', l = 'en'} = {}) => {
            await page.goto('about:blank');
            await page.goto(K.url(sub.c, `/dashboard/${view}?workflowSubmissionId=${sub.id}&workflowMenuKey=publication_contributors`, l));
            await S.panel().waitFor({timeout: 45_000}); await S.settle();
        };
        S.wizard = async (sub, {l = 'en'} = {}) => {
            await page.goto('about:blank'); await page.goto(K.url(sub.c, `/submission?id=${sub.id}`, l));
            await page.locator('.pkpSteps__step__label--current').waitFor({timeout: T}); await S.settle(900);
            for (let i = 0; i < 5 && !(await S.panel().isVisible().catch(() => false)); i++) { await page.locator('.submissionWizard__footer').locator('button').last().click(); await S.settle(1300); }
            await S.panel().waitFor({timeout: T}); await S.settle();
        };
        S.preview = async (name) => {
            await S.panel().getByRole('button', {name: /^(Preview|Prévisualiser|Aperçu)$/}).click({timeout: T}); await S.settle(700);
            if (name) await S.snap(name);
            const d = page.getByRole('dialog').filter({has: page.locator('table')}).last();
            const o = await d.locator('tr').evaluateAll((els) => els.map((r) => [...r.children].map((c) => c.textContent.replace(/\s+/g, ' ').trim()).join(' | ')));
            await d.getByRole('button', {name: /^(Close|Fermer)$/}).first().click(); await sleep(900); return o;
        };

        // -------------------------------------------------------------- the form
        S.form = () => page.locator('[data-cy="active-modal"]').filter({has: page.locator('input[name^="givenName"]')}).last();
        S.isOpen = () => S.form().locator('input[name^="givenName"]').first().isVisible().catch(() => false);
        const ready = async () => { const d = S.form(); await d.locator('input[name^="givenName"]').first().waitFor({timeout: T}); await S.settle(800); return d; };
        S.add = async () => { await S.panel().getByRole('button', {name: /^(Add Contributor|Ajouter)/}).click(); return ready(); };
        S.row = (who) => S.panel().locator('.listPanel__item').filter({hasText: who}).first();
        S.edit = async (who) => { await S.row(who).getByRole('button', {name: /^(Edit|Modifier|Éditer)/}).first().click(); return ready(); };
        S.box = (d, name, l = 'en') => d.locator(`input[name="${name}-${l}"]`);
        S.french = async (d) => { await d.locator('.pkpFormLocales button').filter({hasText: /French/}).click(); await sleep(500); };
        S.fill = async (d, x) => {
            const l = x.l || 'en';
            for (const [k, v] of [['givenName', x.given], ['familyName', x.family], ['preferredPublicName', x.preferred]]) if (v !== undefined) await S.box(d, k, l).fill(v);
            if (x.email !== undefined) await d.locator('input[name="email"]').fill(x.email);
            if (x.url !== undefined) await d.locator('input[name="url"]').fill(x.url);
            if (x.country) await d.locator('select[name="country"]').selectOption(x.country);
            if (x.role) await d.locator('label').filter({hasText: new RegExp(`^\\s*${x.role}\\s*$`)}).locator('input[type=radio]').check();
            if (x.affiliation) await S.affiliation(d, x.affiliation);
            if (x.bio !== undefined) await S.rich('biography', x.bio, l);
            if (x.ci !== undefined) await S.rich('competingInterests', x.ci, l);
        };
        S.rich = async (field, text, l = 'en') => {
            const id = `contributor-${field}-control-${l}`; await page.locator(`#${id}_ifr`).waitFor({timeout: T}); await waitForEditorReady(page, id);
            const b = page.frameLocator(`#${id}_ifr`).locator('body'); await b.click();
            await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); if (text) await page.keyboard.type(text); await sleep(400);
        };
        S.richText = (field, l = 'en') => page.evaluate((id) => { const e = window.tinymce && window.tinymce.get(id); return e ? e.getContent() : null; }, `contributor-${field}-control-${l}`);
        S.affiliation = async (d, name) => {
            const f = d.locator('#contributor-affiliations'); const b = f.locator('input.pkpAutosuggest__input'); await b.click(); await b.pressSequentially(name, {delay: 20}); await sleep(900);
            await f.locator('li.autosuggest__results-item').filter({hasText: name}).first().click(); await sleep(400); await f.getByRole('button', {name: 'Add', exact: true}).click(); await S.settle(500);
        };
        S.affiliations = (d) => d.locator('#contributor-affiliations tbody tr').evaluateAll((els) => els.slice(0, -1).map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 100)));
        S.removeAffiliation = async (d, name) => {
            await d.locator('#contributor-affiliations tbody tr').filter({hasText: name}).first().getByRole('button', {name: 'Click to edit or delete'}).click();
            await page.getByRole('menuitem', {name: 'Remove institution', exact: true}).click(); const w = page.getByRole('dialog').filter({hasText: 'will be deleted'}).last();
            await w.getByRole('button', {name: 'Yes', exact: true}).click(); await S.settle(700);
        };
        /** Every field drawn, in order: label as read (with its hidden words), help, controls, values, message. */
        S.read = (d) => d.evaluate((root) => {
            const f = (x) => (x || '').replace(/\s+/g, ' ').trim(); const vis = (e) => !!e && e.getClientRects().length > 0;
            const lab = (i) => f(i.labels && i.labels[0] ? i.labels[0].innerText : '');
            return {
                title: f((root.querySelector('h1, h2, [id^="reka-dialog-title"]') || {}).innerText),
                languages: [...root.querySelectorAll('.pkpFormLocales__locale')].map((x) => `${f(x.innerText)}${/isActive|isPrimary/.test(x.className) ? ' *' : ''}`),
                fields: [...root.querySelectorAll('.pkpFormField')].filter((x) => vis(x) && !x.parentElement.closest('.pkpFormField')).map((x) => {
                    const l = x.querySelector('.pkpFormFieldLabel, legend'); const help = x.querySelector('.pkpFormField__description');
                    const inputs = [...x.querySelectorAll('input:not([type=submit]):not([type=hidden]), select, textarea, iframe')].filter(vis);
                    const err = [...x.querySelectorAll('.pkpFieldError')].filter(vis).map((e) => f(e.innerText));
                    return {label: f(l && l.innerText), help: f(help && help.innerText).slice(0, 260) || undefined,
                        controls: inputs.map((i) => i.tagName === 'IFRAME' ? `rich ${i.id}` : i.tagName === 'SELECT' ? `list ${i.name} "${i.selectedIndex >= 0 ? i.options[i.selectedIndex].text.trim() : ''}" of ${i.options.length}` : ['radio', 'checkbox'].includes(i.type) ? `${i.type} ${i.checked ? '(x)' : '( )'} ${lab(i)}` : `${i.type} ${i.name || i.id} "${i.value}"${i.required ? ' required' : ''}`),
                        progress: f((x.querySelector('.pkpFormField--multilingualProgress, .multilingualProgress, [class*="ultilingualProgress"]') || {}).innerText) || undefined, error: err.length ? err : undefined};
                }),
            };
        });
        S.labels = async (d) => (await S.read(d)).fields.map((x) => x.label);
        /** The foot: its line, the link, the hidden list, "Save"; and each message under a field. */
        S.foot = () => S.form().evaluate((root) => {
            const f = (x) => (x || '').replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length > 0;
            const b = root.querySelector('.pkpFormErrors'); const save = [...root.querySelectorAll('.pkpFormPage__footer button')].find((x) => /^(Save|Enregistrer|Sauvegarder)$/.test(f(x.innerText)));
            const ul = b && b.querySelector('ul'); const r = ul && ul.getBoundingClientRect(); const cs = ul && getComputedStyle(ul);
            const own = b ? f([...b.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent).join(' ')) : null;
            return {line: own, jump: b ? [...b.querySelectorAll('.pkpFormErrors__goTo')].map((x) => f(x.innerText)) : [], list: ul ? [...ul.querySelectorAll('button')].map((x) => f(x.textContent)) : [], listDrawn: ul ? !(r.width <= 1 || r.height <= 1 || cs.clip !== 'auto') : null, saveDisabled: save ? save.disabled : null,
                messages: [...root.querySelectorAll('.pkpFormField')].filter((x) => vis(x) && !x.parentElement.closest('.pkpFormField')).flatMap((x) => [...x.querySelectorAll('.pkpFieldError')].filter(vis).map((e) => `${f((x.querySelector('.pkpFormFieldLabel, legend') || {}).innerText)} → ${f(e.innerText)}${getComputedStyle(e).color ? ` [${getComputedStyle(e).color}]` : ''}`))};
        }).catch((e) => ({error: flat(e.message, 200)}));
        S.saveButton = () => S.form().locator('.pkpFormPage__footer').getByRole('button', {name: /^(Save|Enregistrer|Sauvegarder)$/});
        /** "Save" pressed: what went out, whether the panel stayed, the notices, the foot when it stayed. */
        S.save = async (label, {caret = false} = {}) => {
            const from = S.writes.length; if (!caret) await S.form().locator('h1, h2').first().click().catch(() => {});
            await S.saveButton().click({timeout: 8000});
            await S.form().locator('input[name^="givenName"]').first().waitFor({state: 'detached', timeout: 3000}).catch(() => {}); await S.settle(700);
            const open = await S.isOpen(); const s = await S.snap(label || 'save', Boolean(label));
            return {open, sent: S.writes.slice(from).filter((x) => /contributors/.test(x.url)).map(({sent, ...x}) => ({...x, url: x.url.replace(/\d+/g, 'N')})), body: (S.writes.slice(from).find((x) => /contributors/.test(x.url)) || {}).sent, notices: s.said, ...(open ? {foot: await S.foot()} : {})};
        };
        S.shut = async () => { for (let i = 0; i < 3 && await S.isOpen(); i++) { await S.form().getByRole('button', {name: /^(Close|Fermer)$/}).first().click().catch(() => {}); await sleep(900); } };
        /** Saved or thrown: for a step that only needs the contributor. */
        S.put = async (who, x) => { const d = who ? await S.edit(who) : await S.add(); if (who && !x.country && !(await d.locator('select[name="country"]').inputValue())) await d.locator('select[name="country"]').selectOption('CA'); await S.fill(d, x); if (x.fr) { await S.french(d); await S.fill(d, {l: 'fr_CA', ...x.fr}); } const r = await S.save(); if (r.open) throw new Error(`put ${who || x.given}: ${JSON.stringify(r)}`); return r; };
        /** The values a panel holds (text, choices, rich text, institutions). */
        S.values = async (d) => ({fields: (await S.read(d)).fields.flatMap((x) => x.controls.filter((c) => !/^rich|\( \)/.test(c))), bio: await S.richText('biography'), affiliations: await S.affiliations(d)});
        return S;
    };
    K.errors = (o) => K.fact('errors', Object.fromEntries(Object.entries(o).map(([k, S]) => [k, {errors: S.errors, asked: S.asked}])));
    return K;
}

module.exports = {make, locked, sleep, flat, rel, LINE, ROOT, T, RUN, PEOPLE, FORM};
