// Helpers of k3.js (U41 on stable-3_5_0, claim check K3: affiliations). Requiring this file runs nothing.
const {launch, signIn, screen, shot, record, idle, tag, sql} = require('../../../probe');

const T = 30_000;
const RUN = process.env.PROBE_RUN || 's0';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 800) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const CORS = {'Access-Control-Allow-Origin': '*'};
const FORM = /^(Add Contributor|Edit)$/;

/** A ROR id of the registry's pattern that no organization is known to hold here: fresh for each run. */
const rorId = () => {
    const abc = 'abcdefghjkmnpqrstvwxyz0123456789';
    return `https://ror.org/0${Array.from({length: 6}, () => abc[Math.floor(Math.random() * abc.length)]).join('')}${String(Math.floor(Math.random() * 100)).padStart(2, '0')}`;
};
/** A registry record as api.ror.org gives it. names: [[lang, value, ...types]] */
const org = (names, country = 'Canada', id = rorId()) => ({id, status: 'active', names: names.map(([lang, value, ...types]) => ({lang, value, types: types.length ? types : ['label']})), locations: [{geonames_id: 1, geonames_details: {country_name: country}}]});
/** The same record without what the scenario key does not know. */
const seedable = (o) => ({id: o.id, status: o.status, names: o.names});

function kit(app) {
    const A = app.name;
    const K = {A, isOJS: A === 'ojs', isOMP: A === 'omp', isOPS: A === 'ops', LANDING: {ojs: 'article/view', omp: 'catalog/book', ops: 'preprint/view'}[A]};
    K.published = K.isOMP ? {decisions: ['skipExternalReview', 'sendToProduction'], published: true} : {published: true};

    // ------------------------------------------------------------------ seeding
    const PEOPLE = {
        mg: ['manager', 'Mona', 'Manager'], se: ['sectionEditor', 'Sid', 'Subeditor'], as: ['copyeditor', 'Asa', 'Assistant'],
        au: ['author', 'Ada', 'Author'], rd: ['reader', 'Rae', 'Reader'],
    };
    K.context = async (k, {locales = ['en', 'fr_CA'], ui = locales.filter((l) => ['en', 'fr_CA'].includes(l)), users = ['mg', 'au'], forms} = {}) => {
        const t = tag(`u41k3${k}`);
        const body = {
            tag: t,
            context: {name: `U41 K3 ${k} ${t}`, supportedLocales: ui, supportedSubmissionLocales: locales, ...(forms ? {supportedFormLocales: forms} : {})},
            users: users.map((u) => ({username: `${t}${u}`, roles: [PEOPLE[u][0]], givenName: PEOPLE[u][1], familyName: PEOPLE[u][2], email: `${t}${u}@mail.test`})),
        };
        if (K.isOPS) body.sections = [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}];
        const c = await app.api.createContext(body);
        const out = {t, path: c.path || t, locales};
        for (const u of users) out[u] = `${t}${u}`;
        return out;
    };
    K.sub = async (C, key, extra = {}) => {
        const s = await app.api.createSubmission({tag: `${C.t}${key}`, context: C.path, submitter: C.au, title: `K3 ${key} ${C.t}`, ...extra});
        return {id: s.submissionId, pub: s.publicationId, ctx: C.path};
    };
    K.seedRor = (...orgs) => app.api.setSite({rors: orgs.map(seedable)});

    /** The stored contributors of a publication with their affiliations, in id order (a read beside the screen). */
    K.stored = (pub, bag = app) =>
        sql(bag, `select a.author_id, coalesce((select string_agg(s.locale || '=' || s.setting_value, ';' order by s.locale) from author_settings s where s.author_id = a.author_id and s.setting_name = 'givenName'), '-'),
            coalesce((select string_agg('[' || f.author_affiliation_id || ' ' || coalesce(f.ror, 'typed') || ' ' || coalesce((select string_agg(x.locale || '=' || x.setting_value, ';' order by x.locale) from author_affiliation_settings x where x.author_affiliation_id = f.author_affiliation_id and x.setting_name = 'name'), 'no name') || ']', ' ' order by f.author_affiliation_id) from author_affiliations f where f.author_id = a.author_id), 'none')
            from authors a where a.publication_id = ${Number(pub)} order by a.author_id`).split('\n').filter(Boolean);
    K.copyHas = (id, bag = app) => sql(bag, `select r.ror, r.display_locale, r.is_active, (select string_agg(s.locale || '=' || s.setting_value, ';' order by s.locale) from ror_settings s where s.ror_id = r.ror_id and s.setting_name = 'name') from rors r where r.ror = '${id}'`);

    // ------------------------------------------------------------------ facts
    let part = '', facts = {}, n = 0;
    K.fact = (k, v) => { facts[k] = v === undefined ? null : v; record(`facts-${part}`, facts); console.log(`[k3 ${RUN} ${A} ${part}] ${k}: ${flat(JSON.stringify(v), 1500)}`); return v; };
    K.begin = (name) => { part = name; facts = {}; n = 0; };

    // ------------------------------------------------------------------ a browser with its traffic
    /** One signed-in (or signed-out) browser. ror: {mode: 'stub'|'pass'|'abort'|<status>, orgs, hits}. */
    K.open = async (bag = app) => {
        const {page, close} = await launch(bag);
        const S = {page, close, bag, ror: {mode: 'stub', orgs: [], hits: []}, writes: [], dialogs: [], rorReads: []};
        S.url = (ctx, p = '', loc = 'en') => bag.url(`/index.php/${ctx}/${loc}${p}`);
        page.on('dialog', async (d) => { S.dialogs.push({type: d.type(), message: flat(d.message(), 300)}); await (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); });
        await page.route('https://api.ror.org/**', async (route) => {
            const u = new URL(route.request().url());
            S.ror.hits.push({at: Date.now(), mode: S.ror.mode, method: route.request().method(), address: `${u.origin}${u.pathname}`, query: u.searchParams.get('query')});
            if (S.ror.mode === 'pass') return route.continue();
            if (S.ror.mode === 'abort') return route.abort('failed');
            if (typeof S.ror.mode === 'number') return route.fulfill({status: S.ror.mode, contentType: 'application/json', headers: CORS, body: '{}'});
            const q = (u.searchParams.get('query') || '').toLowerCase();
            const items = S.ror.orgs.filter((o) => o.names.some((x) => x.value.toLowerCase().includes(q)));
            return route.fulfill({status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify({number_of_results: items.length, items})});
        });
        page.on('response', async (r) => {
            const u = r.url(), m = r.request().method();
            if (!/\/api\/v1\//.test(u) || /_test\//.test(u)) return;
            const short = u.split('?')[0].replace(/^.*\/api\/v1\//, '');
            if (m === 'GET') { if (/^rors/.test(short)) S.rorReads.push(short); return; }
            const e = {at: Date.now(), op: r.request().headers()['x-http-method-override'] || m, url: short, status: r.status()};
            S.writes.push(e);
            if (r.status() >= 400 || /^rors/.test(short)) e.answer = flat(await r.text().catch(() => ''), 500);
        });
        S.since = (t0) => S.writes.filter((w) => w.at >= t0).map(({at, ...x}) => x);
        S.hitsSince = (t0) => S.ror.hits.filter((w) => w.at >= t0).map(({at, ...x}) => ({after: at - t0, ...x}));
        S.asks = () => S.dialogs.splice(0);
        S.snap = async (name) => {
            const id = `${part}-${String(++n).padStart(2, '0')}-${name}`;
            let s;
            try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), text: {}, notices: []}; }
            record(id, s); await shot(page, id).catch(() => {});
            return s;
        };
        S.as = async (user, ctx) => { await signIn(page, user, ctx ? {contextPath: ctx} : {}); await idle(page); };
        S.settle = async (ms = 500) => { await idle(page).catch(() => {}); await sleep(ms); };

        // -------------------------------------------------------------- the list
        S.panel = () => page.locator('.listPanel--contributor').first();
        S.rows = () => S.panel().locator('.listPanel__item').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
        S.list = async (sub, {mine = false, loc = 'en'} = {}) => {
            await page.goto('about:blank');
            await page.goto(S.url(sub.ctx, `/dashboard/${mine ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${sub.id}&workflowMenuKey=publication_contributors`, loc));
            await S.settle(600);
            if (!(await S.panel().isVisible().catch(() => false))) {
                const menu = page.getByRole('dialog').first().locator('nav');
                const entry = menu.locator('a, button').filter({hasText: /^\s*(Contributors|Contributeurs[^\n]*|Collaborateurs[^\n]*)\s*$/}).first();
                if (!(await entry.isVisible().catch(() => false))) await menu.locator('a, button').filter({hasText: /^\s*(Publication|Preprint|Prépublication)\s*$/}).first().click().catch(() => {});
                await entry.click({timeout: 8000});
            }
            await S.panel().waitFor({timeout: T});
            await S.settle();
        };
        /** The author's draft in the wizard, on "Contributors". */
        S.wizard = async (sub) => {
            await page.goto('about:blank');
            await page.goto(S.url(sub.ctx, `/submission?id=${sub.id}`));
            const cur = page.locator('.pkpSteps__step__label--current');
            await cur.waitFor({timeout: T}); await S.settle();
            for (let i = 0; i < 5 && !/Contributors/.test(await cur.innerText()); i++) {
                const was = await cur.innerText();
                await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click();
                for (let j = 0; j < 40 && (await cur.innerText()) === was; j++) await sleep(250);
                await S.settle();
            }
            await S.panel().waitFor({timeout: T});
        };

        // -------------------------------------------------------------- the form
        S.form = () => page.getByRole('dialog', {name: FORM});
        const formReady = async (name) => {
            const d = page.getByRole('dialog', {name, exact: true});
            await d.locator('#contributor-affiliations').waitFor({timeout: T});
            await S.settle(600);
            return d;
        };
        S.edit = async (who = 'Ada Author', nth = 0) => {
            await S.panel().locator('.listPanel__item').filter({hasText: who}).nth(nth).getByRole('button', {name: 'Edit', exact: true}).click();
            const d = await formReady('Edit');
            const c = d.locator('select[name="country"]');
            S.countryWasEmpty = !(await c.inputValue());
            if (S.countryWasEmpty) await c.selectOption({label: 'Canada'}); // a seeded submitter has none
            return d;
        };
        S.add = async (given, family = 'Added') => {
            await S.panel().getByRole('button', {name: 'Add Contributor', exact: true}).click();
            const d = await formReady('Add Contributor');
            await d.locator('input[name^="givenName"]:visible').first().fill(given);
            await d.locator('input[name^="familyName"]:visible').first().fill(family);
            await d.locator('input[name="email"]').fill(`${given.toLowerCase()}@mail.test`);
            await d.locator('select[name="country"]').selectOption({label: 'Canada'});
            return d;
        };
        /** "Save": what was sent, whether the panel stayed, and the refusal as shown. */
        S.save = async (d, label) => {
            const t0 = Date.now();
            const answered = page.waitForResponse((r) => /\/contributors(\/\d+)?(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: 6000}).catch(() => null);
            await d.getByRole('button', {name: 'Save', exact: true}).click({timeout: 8000});
            await answered; await S.settle(900);
            const stays = (await S.form().count()) > 0;
            const s = label ? await S.snap(label) : null;
            const out = {sent: S.since(t0), staysOpen: stays, notices: s ? s.notices : undefined};
            if (stays) out.refusal = await S.refusal(d);
            return out;
        };
        S.refusal = (d) => d.evaluate((el) => {
            const f = (x) => (x || '').replace(/\s+/g, ' ').trim();
            const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden'; };
            const box = el.querySelector('.pkpFormErrors');
            const save = [...el.querySelectorAll('button')].find((b) => f(b.innerText) === 'Save');
            return {
                messages: [...el.querySelectorAll('.pkpFieldError, .pkpFormFieldError, [id$="-error"]')].filter(shown).map((e) => f(e.innerText)).filter(Boolean),
                foot: box ? {buttons: [...box.querySelectorAll('button')].filter((b) => !b.closest('ul')).map((b) => f(b.innerText)), all: f(box.textContent).slice(0, 400)} : null,
                goTo: box ? [...box.querySelectorAll('ul button, ul a')].map((b) => { const c = getComputedStyle(b.closest('ul')); const r = b.closest('ul').getBoundingClientRect(); return {text: f(b.textContent), listIsDrawn: !(c.position === 'absolute' && (r.width <= 1 || r.height <= 1 || c.clip !== 'auto'))}; }) : [],
                saveDisabled: save ? save.disabled : null,
            };
        }).catch((e) => ({error: flat(e.message, 200)}));
        S.closeForm = async (d) => { await d.getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {}); await sleep(900); return {formOpen: (await S.form().count()) > 0, asked: S.asks(), windows: await S.windows()}; };
        /** Every window's title now open. */
        S.windows = () => page.locator('[role="dialog"]:visible').evaluateAll((ds) => ds.map((d) => (d.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 120)));

        // -------------------------------------------------------------- the Affiliations field
        S.aff = (d) => d.locator('#contributor-affiliations');
        S.box = (d) => S.aff(d).locator('input.pkpAutosuggest__input');
        S.type = async (d, text, {delay = 20, wait = 900} = {}) => { await S.box(d).click(); await S.box(d).pressSequentially(text, {delay}); await sleep(wait); await idle(page).catch(() => {}); };
        S.options = (d) => S.aff(d).locator('li.autosuggest__results-item');
        S.pickTyped = async (d, text) => { await S.options(d).filter({hasText: text}).filter({hasNot: page.locator('a')}).first().click(); await sleep(400); };
        S.pickOrg = async (d, o) => { await S.options(d).filter({has: page.locator(`a[href="${o.id}"]`)}).first().click(); await sleep(400); };
        S.addButton = (d) => S.aff(d).getByRole('button', {name: 'Add', exact: true});
        S.addTyped = async (d, text) => { await S.type(d, text); await S.pickTyped(d, text); await S.addButton(d).click(); await sleep(500); };
        /** Search, pick and "Add" a registry record; the copy request, the "Error" dialog if one opens. */
        S.addOrg = async (d, o, {label, search} = {}) => {
            await S.type(d, search || o.names[0].value);
            await S.options(d).filter({has: page.locator(`a[href="${o.id}"]`)}).first().waitFor({timeout: T});
            await S.pickOrg(d, o);
            const t0 = Date.now();
            const answered = page.waitForResponse((r) => /\/api\/v1\/rors/.test(r.url()) && r.request().method() === 'POST', {timeout: 15_000}).catch(() => null);
            await S.addButton(d).click();
            await answered; await sleep(900);
            const out = {sent: S.since(t0)};
            if (label) await S.snap(label);
            out.dialog = await S.dismiss();
            return out;
        };
        /** The small dialog on top (not a side panel): its text and buttons; "OK" pressed. */
        S.dismiss = async (button = 'OK') => {
            const w = page.locator('[role="dialog"]:visible').filter({has: page.getByRole('button', {name: button, exact: true})}).last();
            if (!(await w.count())) return null;
            const out = {text: flat(await w.innerText(), 400), buttons: (await w.getByRole('button').allInnerTexts()).map((x) => flat(x, 60))};
            await w.getByRole('button', {name: button, exact: true}).click();
            await sleep(700);
            return out;
        };
        S.read = (d) => S.aff(d).evaluate((f) => {
            const fold = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const vis = (e) => e.getClientRects().length > 0;
            const drawn = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
            const name = (b) => fold(b.getAttribute('aria-label') || b.innerText || b.textContent);
            const box = f.querySelector('input.pkpAutosuggest__input');
            const trs = [...f.querySelectorAll('tbody tr')].filter(vis);
            const boxes = (r) => [...r.querySelectorAll('input[name="name"]')].filter(vis).map((i) => ({label: fold((i.closest('.pkpFormField') || r).querySelector('label') && (i.closest('.pkpFormField') || r).querySelector('label').innerText), value: i.value, id: i.id}));
            const search = trs[trs.length - 1];
            return {
                entries: trs.slice(0, -1).map((r) => ({text: fold(r.innerText).slice(0, 400), cells: [...r.children].map((c) => fold(c.innerText).slice(0, 160)), red: [...r.querySelectorAll('.text-negative')].map((x) => fold(x.innerText)), links: [...r.querySelectorAll('a[href]')].map((a) => `${fold(a.innerText) || '(mark)'} → ${a.getAttribute('href')} ${a.target}`), rorMark: r.children[0] ? r.children[0].querySelectorAll('a svg').length : 0, buttons: [...r.querySelectorAll('button')].filter(vis).map(name), boxes: boxes(r)})),
                search: {label: fold(search.children[0].querySelector('span') && search.children[0].querySelector('span').innerText), value: box && box.value, disabled: box && box.disabled, picked: [...search.querySelectorAll('.pkpAutosuggest__selection')].map((x) => fold(x.innerText)), selectedWord: [...search.querySelectorAll('.-screenReader')].map((x) => ({text: fold(x.textContent), drawn: drawn(x)})).slice(0, 3), beside: fold(search.children[1].innerText).slice(0, 300), links: [...search.children[1].querySelectorAll('a[href]')].map((a) => a.getAttribute('href')), buttons: [...search.querySelectorAll('button')].filter(vis).map((b) => ({name: name(b) || fold(b.textContent), disabled: b.disabled})), boxes: boxes(search)},
                options: [...f.querySelectorAll('li.autosuggest__results-item')].filter(vis).map((li) => ({text: fold(li.innerText), links: [...li.querySelectorAll('a')].map((a) => `${fold(a.textContent)} → ${a.getAttribute('href')} ${a.target}`), marks: li.querySelectorAll('svg').length})).slice(0, 8),
                errors: [...f.querySelectorAll('.pkpFieldError')].filter(vis).map((e) => fold(e.innerText)),
            };
        }).catch((e) => ({error: flat(e.message, 200)}));
        S.entry = (d, text) => S.aff(d).locator('tbody tr').filter({hasText: text}).first();
        S.menu = async (d, text, press) => {
            const r = typeof text === 'number' ? S.aff(d).locator('tbody tr').nth(text) : S.entry(d, text);
            await r.getByRole('button', {name: 'Click to edit or delete'}).click();
            await page.getByRole('menuitem').first().waitFor({timeout: 8000});
            const items = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x));
            if (press) await page.getByRole('menuitem', {name: press, exact: true}).click();
            else await page.locator('[role="menu"]:visible').press('Escape');
            await sleep(500);
            return items;
        };
        S.nameBoxes = (d) => S.aff(d).locator('input[name="name"]:visible');
        S.confirmText = async () => { const w = page.locator('[role="dialog"]:visible').filter({hasText: 'will be deleted'}).last(); return {text: flat(await w.innerText().catch(() => null), 300), buttons: await w.getByRole('button').allInnerTexts().catch(() => [])}; };
        /** Role, name and description Chromium's accessibility tree computes for each element of a locator. */
        S.ax = async (locator) => {
            const cdp = await page.context().newCDPSession(page); const out = [];
            try {
                for (const h of await locator.elementHandles()) {
                    await h.evaluate((el) => { window.__ax = el; });
                    const {result} = await cdp.send('Runtime.evaluate', {expression: 'window.__ax'});
                    const {nodes} = await cdp.send('Accessibility.getPartialAXTree', {objectId: result.objectId, fetchRelatives: false});
                    const x = nodes[0] || {}; out.push({role: x.role && x.role.value, name: x.name && x.name.value, id: await h.getAttribute('id')});
                }
            } finally { await cdp.detach().catch(() => {}); }
            return out;
        };
        /** The published item's page as a reader gets it: each author's block and every ROR link. */
        S.readerPage = async (sub, label, loc = 'en') => {
            const r = await page.goto(S.url(sub.ctx, `/${K.LANDING}/${sub.id}`, loc)); await S.settle();
            if (label) await S.snap(label);
            return {status: r && r.status(), ...(await page.evaluate(() => {
                const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
                const block = document.querySelector('.item.authors, ul.authors, .authors');
                return {
                    authors: block ? f(block.innerText).slice(0, 700) : null,
                    affiliations: [...document.querySelectorAll('.affiliation')].map((a) => ({text: f(a.innerText), marks: a.querySelectorAll('a[href*="ror.org"]').length})),
                    rorLinks: [...document.querySelectorAll('a[href*="ror.org"]')].map((a) => ({href: a.getAttribute('href'), text: f(a.textContent).slice(0, 80), drawn: a.getBoundingClientRect().width > 2})),
                };
            }))};
        };
        return S;
    };
    return K;
}

module.exports = {T, RUN, sleep, flat, org, rorId, kit};
