// U42 on stable-3_5_0, claim check chunk K1: the workflow's "References" page, versions, the Activity Log and
// the "References" setting (lines/stable-3_5_0/docs/specs/U42-citations-and-references.md: Purpose, Actors rows
// 1, 2 and 6, the workflow half of Fields, Rules 1-7 and 9, Side effects bullets 1 and 2, Settings, Cross-feature).
//
// One PART per process; each seeds its own scratch context (tag prefix u42k1), publicknowledge is only read:
//   page      the page top to bottom, a DOI as text, the settings' item list, the data availability box on; the same
//             page in a context that requires references, and an empty save there (td1, td4, half of td3)
//   save      what "Save" stores, line by line; change, move, delete, empty; 250 lines; backslashes; "0" (td2, td3)
//   staff     manager-level roles and section editors on an unpublished and a published item (td5)
//   others    assistants, the Author and other author-level roles, the unassigned, on the same two items (td5)
//   gate      "Permit submission metadata edit." turned round for the Author and the Section Editor (Settings, last lines)
//   unsaved   typed and not saved: every way out, caret in the box and out of it (td6)
//   versions  "Create New Version", "All Versions", both lists, the landing page before and after (td11)
//   levels    the setting's four levels saved on screen, each read in the workflow, the wizard, the landing page (td16)
//   reach     who opens the settings screen; a context made on "Create Journal" (td17, half of td16)
//   admin     a Site Administrator with no manager role in the context, and with no role at all, on the page (td5)
//   log       the Activity Log, emails and notices of a save (td18)
//
// Re-run, twice (PROBE_RUN=s1, s2), per app, the lines side by side through bin/par.sh:
//   PART=<part> PROBE_FEATURE=U42-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PKP_E2E_LINE=stable-3_5_0 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U42-stable-3_5_0/K1/k1.js
// It loads no other script. No assertions: facts-<part>-<run>-<app>.json, one snapshot per screen; a step that
// stopped reads FAILED in the facts file (the exit code stays 0).
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag, sql, waitForSave} = require('../../../probe');

const PART = process.env.PART || 'page';
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');

forEachApp(async (app) => {
    const [ojs, omp, ops] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const facts = {part: PART, app: app.name};
    const browsers = [];
    let main = null;
    const step = async (name, fn) => {
        const t0 = Date.now();
        try { facts[name] = await fn(); } catch (e) { facts[name] = {FAILED: flat(e.message, 700)}; for (const b of browsers) await shot(b.page, `failed-${PART}-${name.replace(/\W+/g, '_')}-${b.name}`).catch(() => {}); }
        console.log(`[${app.name} ${PART}] ${name} (${Math.round((Date.now() - t0) / 1000)}s) ${JSON.stringify(facts[name] ?? null).slice(0, 2500)}`);
        record(`facts-${PART}`, facts);
        return facts[name];
    };

    // ------------------------------------------------------------------ one browser and its reads
    const browser = async (name) => {
        const {page, close} = await launch(app);
        page.setDefaultTimeout(T);
        const b = {name, page, close, asked: [], bad: [], sent: []};
        page.on('dialog', async (d) => { b.asked.push(`${d.type()}: ${flat(d.message(), 160)}`); await d.accept().catch(() => {}); });
        page.on('response', (r) => {
            const q = r.request();
            if (r.status() >= 400) b.bad.push(`${r.status()} ${q.method()} ${rel(r.url()).slice(0, 160)}`);
            if (q.method() !== 'GET' && /\/api\/v1\//.test(r.url())) b.sent.push(`${r.status()} ${q.headers()['x-http-method-override'] || q.method()} ${rel(r.url()).replace(/^.*\/api\/v1/, '').slice(0, 100)}`);
        });
        b.cut = () => ({asked: b.asked.splice(0), bad: b.bad.splice(0), sent: b.sent.splice(0)});
        b.wait = async (ms = 400) => { await idle(page); await sleep(ms); await idle(page); };
        b.snap = async (label) => { const s = await screen(page).catch((e) => ({text: {}, notices: null, error: flat(e.message)})); record(`${PART}-${label}`, s); await shot(page, `${PART}-${label}`).catch(() => {}); return s; };
        b.as = async (user, ctx) => { await signIn(page, user, {contextPath: ctx}); await idle(page); };
        b.panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
        b.region = (n) => b.panel().locator(`[data-cy="workflow-${n}"]`);
        b.box = () => b.panel().locator('textarea[name="citationsRaw"]').first();
        b.saveBtn = () => b.region('primary-items').getByRole('button', {name: 'Save', exact: true}).first();
        b.info = () => page.evaluate(() => {
            const vis = (e) => !!(e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
            const txt = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
            const h = document.querySelector('[data-cy="sidemodal-header"]'); const root = h && h.closest('[role=dialog]');
            const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => txt(d).slice(0, 400));
            if (!root) return {panel: false, others, body: txt(document.body).slice(0, 300)};
            const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
            const p = q('primary-items'), a = p && p.querySelector('textarea[name="citationsRaw"]');
            const by = (id) => document.getElementById(id);
            const btn = (e) => txt(e) + (e.disabled ? ' [disabled]' : '');
            return {panel: true, others, heading: txt(root.querySelector('.pkp-modal-scroll-container h2')), left: txt(q('controls-left')), right: q('controls-right') ? [...q('controls-right').querySelectorAll('button, a')].filter(vis).map(btn) : null,
                menu: [...root.querySelectorAll('nav a')].filter(vis).map((e) => e.textContent.replace(/\s+/g, ' ').trim()),
                primary: p ? txt(p).slice(0, 900) : null,
                controls: p ? [...p.querySelectorAll('button, a, input:not([type=hidden]), select, textarea, table, iframe')].filter(vis).map((e) => `${e.tagName.toLowerCase()}${e.type ? `:${e.type}` : ''} ${e.name || btn(e) || e.id}`) : null,
                box: a && {value: a.value, label: txt(document.querySelector(`label[for="${a.id}"]`)), required: a.required, star: !!a.closest('.pkpFormField').querySelector('.pkpFormFieldLabel__required'), described: (a.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean).map((i) => txt(by(i))), readOnly: a.readOnly, disabled: a.disabled, invalid: a.getAttribute('aria-invalid'), error: txt(a.closest('.pkpFormField').querySelector('.pkpFieldError')), px: a.offsetHeight},
                save: p ? [...p.querySelectorAll('.pkpFormPage__footer button')].filter(vis).map(btn) : null, status: p ? [...p.querySelectorAll('.pkpFormPage__status')].filter(vis).map(txt) : null, foot: p ? [...p.querySelectorAll('.pkpFormPage__footer')].filter(vis).map(txt) : null};
        });
        b.up = async () => {
            const ok = await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 20000}).then(() => true).catch(() => false);
            if (ok) await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 10000}).catch(() => {});
            await b.wait(300); return ok;
        };
        b.open = async (ctx, id, mine = false) => {
            await page.goto('about:blank');
            await page.goto(app.url(`/index.php/${ctx}/en/dashboard/${mine ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${id}`));
            return b.up();
        };
        // One menu entry pressed; a form that was there is waited out (NOTES "A publication page left keeps its form").
        b.entry = async (label) => {
            const l = b.panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`)}).last();
            if (!(await l.count())) return false;
            await l.click({timeout: 10000});
            if (label === 'References') await b.box().waitFor({timeout: 15000}).catch(() => {});
            else await page.waitForFunction(() => !document.querySelector('[data-cy="workflow-primary-items"] textarea[name="citationsRaw"]'), null, {timeout: 15000}).catch(() => {});
            await b.wait(300); return true;
        };
        b.refs = async (ctx, id, mine = false) => { const opened = await b.open(ctx, id, mine); const there = opened && await b.entry('References'); return {opened, there, ...(await b.info())}; };
        b.value = async () => (await b.box().count() ? b.box().inputValue() : null);
        // "Save" pressed: every status text the form shows until it is still, then the box as it stands.
        b.save = async (label) => {
            b.cut();
            const x = {value: await b.value(), disabled: await b.saveBtn().isDisabled()};
            if (x.disabled) return x;
            await page.evaluate(() => {
                const p = document.querySelector('[data-cy="workflow-primary-items"]'); window.__seen = [];
                const read = () => { const s = [...p.querySelectorAll('.pkpFormPage__status')].map((e) => e.innerText.trim()).join(' + '); if (window.__seen[window.__seen.length - 1] !== s) window.__seen.push(s); };
                window.__mo = new MutationObserver(read); window.__mo.observe(p, {subtree: true, childList: true, characterData: true});
            });
            const r = waitForSave(page, '/publications/', {timeout: 20000}).catch(() => null);
            await b.saveBtn().click();
            const a = await r; x.answer = a ? a.status() : 'no request';
            await b.region('primary-items').locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 8000}).catch(() => {});
            x.after = await b.value();
            if (label) { const s = await b.snap(label); x.notices = s.notices; }
            await b.wait(200);
            x.statuses = await page.evaluate(() => { window.__mo.disconnect(); return window.__seen; });
            const i = await b.info(); x.foot = i.foot; x.windows = i.others; Object.assign(x, b.cut());
            return x;
        };
        browsers.push(b); return b;
    };
    // The landing page as a reader gets it.
    const OP = ojs ? '/article/view/' : omp ? '/catalog/book/' : '/preprint/view/';
    const landing = async (g, ctx, id, label, rest = '') => {
        const r = await g.page.goto(app.url(`/index.php/${ctx}/en${OP}${id}${rest}`)); await idle(g.page);
        const o = await g.page.evaluate(() => {
            const i = document.querySelector('.item.references'); const t = (e) => (e.innerText || '').trim();
            return {headings: [...document.querySelectorAll('h1,h2,h3')].map(t).filter((x) => /references/i.test(x)), list: i ? [...i.querySelectorAll('.value p')].map(t) : null, meta: [...document.querySelectorAll('meta[name="citation_reference"]')].map((m) => m.content), version: [...document.querySelectorAll('.versions li')].map(t)};
        });
        if (label) await g.snap(label);
        return {status: r.status(), ...o};
    };
    // ------------------------------------------------------------------ seeding
    const context = async (t, users, extra = {}) => app.api.createContext({tag: t,
        context: {contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`},
        users: Object.entries(users).map(([k, r]) => (k === 'admin' ? {username: 'admin', roles: [r]} : {username: `${t}${k}`, roles: [r], givenName: `G${k}`, familyName: `F${k}`})),
        ...(omp ? {} : {sections: [{title: ops ? 'Preprints' : 'Articles', abbrev: ops ? 'PRE' : 'ART', wordCount: 0}]}),
        ...(ojs ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {}), ...extra});
    const item = (t, k, x = {}) => app.api.createSubmission({tag: `${t}${k}`, context: t, submitter: `${t}au`, title: `${k} k1 ${t}`, ...x}).then((r) => r.submissionId);
    const PROD = ops ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    const LIVE = {...PROD, published: true, ...(ojs ? {issue: {volume: 1, number: 1, year: 2025}} : {})};
    const stored = (id) => sql(app, `select p.version, c.seq, c.raw_citation from citations c join publications p on p.publication_id = c.publication_id where p.submission_id = ${id} order by p.publication_id, c.seq`);

    // ------------------------------------------------------------------ settings
    const metaSettings = async (b, ctx) => {
        await b.page.goto('about:blank');
        const r = await b.page.goto(app.url(`/index.php/${ctx}/en/management/settings/workflow`)); await idle(b.page);
        const o = {status: r.status(), url: rel(b.page.url())};
        o.tab = await b.page.locator('#metadata-button').count();
        if (o.tab) { await b.page.locator('#metadata-button').click(); await b.wait(300); }
        else o.text = flat(await b.page.locator('body').innerText(), 400);
        return o;
    };
    const metaRead = (b) => b.page.evaluate(() => {
        const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null); const vis = (e) => !!e.getClientRects().length;
        const f = document.querySelector('[id="metadata"] form'); if (!f) return null;
        const heads = [...f.querySelectorAll('fieldset > legend, .pkpFormField__heading')].filter(vis).map(t).filter(Boolean);
        const box = [...f.querySelectorAll('.pkpFormField--metadata, fieldset.pkpFormField')].find((x) => /Enable references metadata/.test(x.innerText));
        return {heads, boxes: [...f.querySelectorAll('input[type=checkbox]')].filter(vis).map((c) => t(c.closest('label'))), text: t(box), controls: box ? [...box.querySelectorAll('input')].filter(vis).map((c) => `${c.type} ${c.checked ? '●' : '○'} ${t(c.closest('label'))}`) : null};
    });
    const LEVEL = {enable: 'Do not request references from the author during submission.', request: 'Ask the author to provide references during submission.', require: 'Require the author to provide references before accepting their submission.'};
    const setLevel = async (b, ctx, level) => {
        await metaSettings(b, ctx); const p = b.page; b.cut();
        const box = p.getByRole('checkbox', {name: 'Enable references metadata', exact: true});
        const before = await metaRead(b);
        if (level === 'off') await box.uncheck(); else { await box.check(); await p.getByRole('radio', {name: LEVEL[level], exact: true}).check(); }
        const w = waitForSave(p, '/contexts/', {timeout: 20000}).catch(() => null);
        await p.locator('[id="metadata"] form').getByRole('button', {name: 'Save', exact: true}).click();
        const r = await w; await b.wait(500); await metaSettings(b, ctx); const s = await b.snap(`set-${level}`);
        return {before: before.controls, answer: r ? r.status() : 'no request', afterReload: (await metaRead(b)).controls, notices: s.notices, asked: b.cut().asked};
    };
    // The wizard's "Details" step of a draft: is the References box there, and how is it marked?
    const wizard = async (b, ctx, id, label) => {
        await b.page.goto('about:blank'); await b.page.goto(app.url(`/index.php/${ctx}/en/submission?id=${id}`));
        await b.page.locator('.pkpSteps').waitFor({timeout: T}); await b.wait(500);
        if (label) await b.snap(label);
        return b.page.evaluate(() => {
            const t = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null); const a = document.querySelector('textarea[name="citationsRaw"]');
            return {step: t(document.querySelector('.pkpSteps__step__label--current')), fields: [...document.querySelectorAll('.pkpFormFieldLabel, .pkpFormField__heading')].filter((e) => e.getClientRects().length).map(t).filter(Boolean),
                box: a && a.getClientRects().length ? {value: a.value, required: a.required, label: t(document.querySelector(`label[for="${a.id}"]`)), help: t(a.closest('.pkpFormField').querySelector('.pkpFormField__description'))} : null};
        });
    };

    const parts = {
        // ============================================================== page (td1, td4, td3 at "require")
        async page() {
            const t = tag('u42k1p'), q = tag('u42k1q');
            await context(t, {mg: 'manager', au: 'author'}, {metadata: {dataAvailability: 'request'}});
            await context(q, {mg: 'manager', au: 'author'}, {metadata: {citations: 'require'}});
            const id = await item(t, 'one', {citationsRaw: ['Zulu report 2019', 'Alpha study 2020. https://doi.org/10.1234/abcd', '<em>Nature</em> 5 & <b>more</b>']});
            const draft = await item(t, 'dr', {submitted: false});
            const live = await item(t, 'live', {...LIVE, citationsRaw: ['Live one']});
            const req = await item(q, 'req', {citationsRaw: ['Only one']});
            main = await browser('main'); const g = main;
            await g.as(`${t}mg`, t);
            await step('page', async () => { const o = await g.refs(t, id); await g.snap('refs'); await loc(g.page, 'References page: the box', g.page.getByRole('textbox', {name: /^References/})); await loc(g.page, 'References page: "Save"', g.saveBtn()); return o; });
            await step('publishedPage', async () => { const o = await g.refs(t, live); await g.snap('refs-live'); return o; });
            await step('publicationPages', async () => { const o = {}; for (const e of ['Title & Abstract', 'Metadata']) { await g.entry(e); const i = await g.info(); o[e] = {heading: i.heading, primary: i.primary}; } return o; });
            await step('settingsItems', async () => { const o = await metaSettings(g, t); await g.snap('settings'); return {...o, ...(await metaRead(g))}; });
            await step('wizardFields', async () => { await g.as(`${t}au`, t); return wizard(g, t, draft, 'wizard'); });
            await step('requireContext', async () => {
                await g.as(`${q}mg`, q); const o = {page: (await g.refs(q, req)).box}; await g.snap('require');
                await g.box().fill(''); o.emptySave = await g.save('require-empty'); o.again = (await g.refs(q, req)).box; o.db = stored(req); return o;
            });
        },
        // ============================================================== save (td2, td3)
        async save() {
            const t = tag('u42k1s');
            await context(t, {mg: 'manager', au: 'author'});
            const id = await item(t, 'one'); const two = await item(t, 'two'); const three = await item(t, 'three', LIVE);
            main = await browser('main'); const g = main; const guest = await browser('guest');
            await g.as(`${t}mg`, t);
            const reload = async (x = id) => (await g.refs(t, x)).box;
            await step('sevenLines', async () => {
                const o = {empty: (await g.refs(t, id)).box};
                await g.box().fill(['Alpha  study   2020', '', '  Beta trial 2021  ', '   ', '\t', 'Beta trial 2021', 'C:\\data set', 'Gamma\treport'].join('\n'));
                o.typed = await g.value(); o.save = await g.save('seven-saved');
                await g.entry('Metadata'); await g.entry('References'); o.cameBack = await g.value(); o.reloaded = (await reload()).value; o.db = stored(id); return o;
            });
            await step('changeMoveDelete', async () => {
                await g.box().fill('One 2001\nTwo 2002\nThree 2003'); await g.save();
                await reload(); await g.box().fill('Three 2003\nOne 2001 changed\nFour 2004'); const o = {save: await g.save('moved')}; o.reloaded = (await reload()).value; return o;
            });
            await step('nothingChanged', async () => { const o = {save: await g.save()}; o.reloaded = (await reload()).value; return o; });
            await step('emptied', async () => { await g.box().fill(''); const o = {save: await g.save('emptied')}; o.reloaded = (await reload()).value; o.db = stored(id); return o; });
            await step('oddLines', async () => {
                await reload(two); await g.box().fill(['<script>alert(1)</script> & <em>x</em>', '0', '\\', 'not a reference at all', '😀 Émile ∑', 'z'.repeat(5000), 'last'].join('\n'));
                const o = {save: await g.save('odd')}; for (const k of ['value', 'after']) o.save[k] = o.save[k] && o.save[k].replace(/z{20,}/g, (m) => `z×${m.length}`);
                o.reloaded = ((await reload(two)).value || '').replace(/z{20,}/g, (m) => `z×${m.length}`); return o;
            });
            await step('onlyZero', async () => { await g.box().fill('0'); const o = {save: await g.save()}; o.reloaded = (await reload(two)).value; return o; });
            await step('many', async () => {
                const lines = Array.from({length: 250}, (_, i) => `Reference ${(i * 37) % 250} of many ${2000 + (i % 25)}`);
                await g.box().fill(lines.join('\n')); const s = await g.save('many'); const back = (await reload(two)).value;
                return {answer: s.answer, statuses: s.statuses, sameAfter: s.after === lines.join('\n'), sameReloaded: back === lines.join('\n'), n: back.split('\n').length};
            });
            await step('doubled', async () => {
                await reload(three); await g.box().fill('x\\\\y 2020\nplain 2021'); const o = {save: await g.save('doubled')}; o.reloaded = (await reload(three)).value; o.landing = await landing(guest, t, three, 'doubled-landing');
                o.savedAgain = await g.save(); o.reloaded2 = (await reload(three)).value;
                await g.box().fill(`${await g.value()}\nadded 2022`); o.lineAdded = await g.save(); o.reloaded3 = (await reload(three)).value; return o;
            });
        },
        // ============================================================== staff / others (td5)
        async staff() { await roles(['admin', 'mg', 'ed', 'pe', 'se', 'sr', 'sn', 'su', 'ge']); },
        async others() { await roles(['ce', 'le', 'pr', 'de', 'ix', 'fu', 'mk', 'eb', 'tr', 've', 'ca', 'au', 'a2', 'rv', 'rd']); },
        // ============================================================== gate
        async gate() {
            const t = tag('u42k1g');
            // The Author's box as it is not at install (ticked on a journal and a press, unticked on a preprint server), the Section Editor's unticked.
            await context(t, {mg: 'manager', au: 'author', se: 'sectionEditor'}, {roles: {author: {permitMetadataEdit: !ops}, sectionEditor: {permitMetadataEdit: false}}});
            const id = await item(t, 'one', {citationsRaw: ['One 2001'], participants: [{username: `${t}se`, role: 'sectionEditor'}]});
            const live = await item(t, 'live', {...LIVE, citationsRaw: ['One 2001'], participants: [{username: `${t}se`, role: 'sectionEditor'}]});
            main = await browser('main');
            for (const k of ['au', 'se']) await step(k, async () => { await main.as(`${t}${k}`, t); return {unpublished: await tryOut(t, id, k, 'g-u'), published: await tryOut(t, live, k, 'g-p')}; });
        },
        // ============================================================== unsaved (td6)
        async unsaved() {
            const t = tag('u42k1u');
            await context(t, {mg: 'manager', au: 'author'});
            const id = await item(t, 'one', {...LIVE, citationsRaw: ['Kept 2001']});
            main = await browser('main'); const g = main; await g.as(`${t}mg`, t);
            await step('secondVersion', async () => { await g.refs(t, id); await newVersion(g); await g.refs(t, id); const i = await g.info(); return {left: i.left, value: i.box && i.box.value}; });
            const ways = {
                async otherPage() { await g.entry('Title & Abstract'); const i = await g.info(); return {heading: i.heading, windows: i.others}; },
                async stage() { const l = g.panel().locator('nav a:visible').filter({hasText: /^\s*(Production|Submission)\s*$/}).last(); if (!(await l.count())) return 'no entry'; await l.click(); await g.wait(500); return (await g.info()).heading; },
                async otherVersion() { await choose(g, 1); const i = await g.info(); const o = {left: i.left, value: i.box && i.box.value, windows: i.others}; await choose(g, 2); return o; },
                async close() { await g.panel().getByRole('button', {name: 'Close', exact: true}).first().click(); await g.wait(800); return g.info(); },
                async address() { await g.page.goto(app.url(`/index.php/${t}/en/management/settings/workflow`)); await idle(g.page); return rel(g.page.url()); },
                async reload() { await g.page.reload(); await g.up(); return rel(g.page.url()); },
            };
            for (const [w, go] of Object.entries(ways)) for (const caret of ['in', 'out']) await step(`${w}-${caret}`, async () => {
                await g.refs(t, id); await g.box().click(); await g.page.keyboard.press('Control+End'); await g.page.keyboard.type('\nUnsaved line');
                if (caret === 'out') await g.panel().locator('.pkp-modal-scroll-container h2').first().click();
                const o = {typed: await g.value(), focused: await g.page.evaluate(() => document.activeElement.name || document.activeElement.tagName)}; g.cut();
                o.went = await go(); const s = await g.snap(`leave-${w}-${caret}`); o.notices = s.notices; Object.assign(o, g.cut());
                if (/otherPage|stage|otherVersion/.test(w)) { await g.entry('References'); o.onReturn = await g.value(); }
                o.reopened = ((await g.refs(t, id)).box || {}).value; return o;
            });
            await step('backAndForward', async () => {
                await g.page.goto(app.url(`/index.php/${t}/en/management/settings/workflow`)); await idle(g.page); await g.page.goto(app.url(`/index.php/${t}/en/dashboard/editorial?currentViewId=published`)); await g.wait(500);
                const v = g.page.getByRole('button', {name: /^View/}).first(); if (!(await v.count())) return 'no row'; await v.click(); await g.up(); await g.entry('References');
                await g.box().click(); await g.page.keyboard.press('Control+End'); await g.page.keyboard.type('\nUnsaved line'); g.cut();
                await g.page.goBack(); await g.wait(800); const o = {back: {url: rel(g.page.url()), ...(await g.info()), ...g.cut()}}; await g.snap('back');
                await g.page.goForward(); await g.wait(1200); const f = await g.info(); o.forward = {url: rel(g.page.url()), heading: f.heading, value: f.box && f.box.value, ...g.cut()}; return o;
            });
            await step('publishWithUnsaved', async () => {
                await g.refs(t, id); await g.box().fill('Kept 2001\nUnsaved at publish'); const o = {publish: await publish(g, 'unsaved')}; const i = await g.info(); o.shown = {heading: i.heading, value: i.box && i.box.value}; o.reopened = (await g.refs(t, id)).box; o.db = stored(id); return o;
            });
        },
        // ============================================================== versions (td11)
        async versions() {
            const t = tag('u42k1v');
            await context(t, {mg: 'manager', au: 'author'});
            const FIRST = ['Zulu report 2019', 'Alpha study 2020', 'Beta trial 2021', 'Beta trial 2021', 'Mike 2010', 'Charlie 2011', 'Yankee 2012', 'Delta 2013', 'Xray 2014', 'Echo 2015', 'Whiskey 2016', 'Foxtrot 2017'];
            const id = await item(t, 'one', {...LIVE, citationsRaw: FIRST});
            main = await browser('main'); const g = main; const guest = await browser('guest'); const au = await browser('author');
            await g.as(`${t}mg`, t); await au.as(`${t}au`, t);
            await step('v1', async () => { const o = await g.refs(t, id); return {left: o.left, right: o.right, same: o.box.value === FIRST.join('\n')}; });
            await step('create', async () => { const o = await newVersion(g, 'create'); const r = await g.refs(t, id); await g.snap('v2'); return {...o, left: r.left, right: r.right, copied: r.box.value === FIRST.join('\n'), value: r.box.value}; });
            await step('changeV2', async () => { await g.box().fill([...FIRST.filter((x) => !/^Alpha/.test(x)), 'Gamma report 2022'].join('\n')); const o = {save: await g.save()}; o.landing = await landing(guest, t, id, 'landing-v1-live'); return o; });
            await step('chooseV1', async () => { const now = await choose(g, 1); const i = await g.info(); await g.snap('chose-v1'); return {...now, left: i.left, right: i.right, heading: i.heading, unchanged: i.box && i.box.value === FIRST.join('\n'), save: i.save}; });
            await step('changeV1', async () => { await g.box().fill([...FIRST, 'Late addition to one'].join('\n')); const o = {save: await g.save()}; await choose(g, 2); o.v2 = (await g.info()).box.value; o.landing = await landing(guest, t, id); return o; });
            await step('authorBoth', async () => { const o = {}; const r = await au.refs(t, id, true); o.first = {left: r.left, value: r.box && r.box.value, save: r.save}; const c = await choose(au, 1); const i = await au.info(); o.one = {...c, left: i.left, value: i.box && i.box.value, save: i.save}; return o; });
            await step('publishV2', async () => { await g.refs(t, id); const o = {publish: await publish(g, 'v2')}; o.landing = await landing(guest, t, id, 'landing-v2-live'); const v1 = sql(app, `select publication_id from publications where submission_id=${id} order by publication_id limit 1`).trim(); o.oldVersion = await landing(guest, t, id, 'landing-v1-old', `/version/${v1}`); return o; });
            await step('createFromV1', async () => {
                await g.refs(t, id); await choose(g, 1); const i = await g.info(); const o = {left: i.left, right: i.right}; const from = i.right && i.right.includes('Create New Version'); if (!from) await choose(g, 2);
                o.pressedOn = from ? 1 : 2; Object.assign(o, await newVersion(g)); const r = await g.refs(t, id); o.now = r.left; o.v3 = r.box.value; o.db = stored(id); return o;
            });
        },
        // ============================================================== levels (td16)
        async levels() {
            const t = tag('u42k1l');
            await context(t, {mg: 'manager', au: 'author'});
            const file = ops ? {galleys: [{label: 'PDF', locale: 'en', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]};
            const un = await item(t, 'un', {citationsRaw: ['Stored one 2001', 'Stored two 2002']}); const live = await item(t, 'live', {...LIVE, citationsRaw: ['Stored one 2001', 'Stored two 2002']});
            const draft = await item(t, 'dr', {submitted: false, ...file}); const kept = await item(t, 'kd', {submitted: false, citationsRaw: ['Draft ref 2003']});
            main = await browser('main'); const g = main; const au = await browser('author'); const guest = await browser('guest');
            await g.as(`${t}mg`, t); await au.as(`${t}au`, t);
            const look = async (l) => {
                const o = {}; const m = await g.refs(t, un); await g.snap(`${l}-manager`); o.manager = {there: m.there, menu: m.menu, value: m.box && m.box.value, required: m.box && m.box.required, save: m.save};
                const p = await g.refs(t, live); o.managerPublished = {there: p.there, value: p.box && p.box.value};
                const a = await au.refs(t, un, true); await au.snap(`${l}-author`); o.author = {there: a.there, menu: a.menu, value: a.box && a.box.value, save: a.save};
                o.wizard = await wizard(au, t, draft, `${l}-wizard`); o.wizardWithRefs = (await wizard(au, t, kept)).box; o.landing = await landing(guest, t, live, `${l}-landing`); return o;
            };
            await step('install', async () => { const s = await metaSettings(g, t); const r = await metaRead(g); await g.snap('set-install'); return {...s, text: r.text, controls: r.controls, look: await look('install')}; });
            await step('authorTypes', async () => {
                await wizard(au, t, kept); const b = au.page.locator('textarea[name="citationsRaw"]'); await b.fill('Draft ref 2003\nTyped by the author 2004');
                await au.page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click(); await au.wait(1500); return (await wizard(au, t, kept)).box;
            });
            for (const l of ['enable', 'off', 'enableAgain', 'require']) await step(l, async () => { const s = await setLevel(g, t, l.replace('Again', '')); return {set: s, look: await look(l)}; });
            await step('requireEmptySave', async () => { await g.refs(t, un); await g.box().fill(''); const o = {save: await g.save('require-empty')}; o.reloaded = (await g.refs(t, un)).box; return o; });
            await step('requireReview', async () => {
                await wizard(au, t, draft); const p = au.page; const seen = [];
                for (let i = 0; i < 6; i++) { const c = p.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}); if (!(await c.isVisible().catch(() => false))) break; await c.click(); await au.wait(900); seen.push(flat(await p.locator('.pkpSteps__step__label--current').first().innerText().catch(() => ''))); }
                await p.locator('.submissionWizard__loadingReview').waitFor({state: 'hidden', timeout: 20000}).catch(() => {}); await au.wait(500); await au.snap('require-review');
                const sub = p.locator('.submissionWizard__footer').getByRole('button', {name: 'Submit', exact: true});
                return {steps: seen, submit: await sub.count() ? (await sub.isDisabled() ? 'disabled' : 'enabled') : 'absent', messages: (await p.locator('.pkpNotification--warning:visible, .pkpNotification--error:visible, .submissionWizard__reviewPanel .pkpNotification:visible').allInnerTexts()).map((x) => flat(x, 200)),
                    references: await p.evaluate(() => { const h = [...document.querySelectorAll('.submissionWizard__reviewPanel__item')].find((e) => /^\s*(This field is required\.\s*)?References/.test(e.innerText)); return h ? h.innerText.replace(/\s+/g, ' ').trim() : null; })};
            });
            await step('request', async () => { const s = await setLevel(g, t, 'request'); return {set: s, wizard: (await wizard(au, t, draft)).box}; });
        },
        // ============================================================== reach (td17, a context made on screen)
        async reach() {
            const t = tag('u42k1r'); const x = tag('u42k1x');
            const U = {mg: 'manager', se: 'sectionEditor', au: 'author', rd: 'reader', eb: 'editorialBoardMember', ...(ops ? {} : {ed: 'editor', pe: 'productionEditor', ce: 'copyeditor', rv: 'externalReviewer'}), ...(ojs ? {sm: 'subscriptionManager', ge: 'guestEditor'} : {})};
            await context(t, U); await context(x, {mg: 'manager', au: 'author', admin: ops ? 'editorialBoardMember' : 'copyeditor'});
            main = await browser('main'); const g = main;
            for (const k of [...Object.keys(U), 'admin']) await step(`settings-${k}`, async () => {
                await g.as(k === 'admin' ? 'admin' : `${t}${k}`, t); const o = await metaSettings(g, t); await g.snap(`settings-${k}`);
                if (!o.tab) return o;
                const r = await metaRead(g); const save = g.page.locator('[id="metadata"] form').getByRole('button', {name: 'Save', exact: true});
                const w = waitForSave(g.page, '/contexts/', {timeout: 15000}).catch(() => null); await save.click(); const a = await w;
                return {...o, controls: r && r.controls, saveAnswer: a ? a.status() : 'no request'};
            });
            await step('adminWithoutManagerRole', async () => {
                const c = sql(app, `select ${app.contextTables.id} from ${app.contextTables.table} where path='${x}'`).trim();
                const before = sql(app, `select g.role_id, u.date_end from user_user_groups u join user_groups g on g.user_group_id=u.user_group_id join users s on s.user_id=u.user_id where s.username='admin' and g.context_id=${c}`);
                sql(app, `update user_user_groups set date_end = now() - interval '1 day', date_start = now() - interval '2 day' where user_id=(select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${c} and role_id=16)`);
                const look = async (n) => {
                    await g.as('admin', x); const o = await metaSettings(g, x); await g.snap(`settings-admin-${n}`); if (!o.tab) return o;
                    await g.page.getByRole('radio', {name: LEVEL.enable, exact: true}).check(); const w = waitForSave(g.page, '/contexts/', {timeout: 15000}).catch(() => null);
                    await g.page.locator('[id="metadata"] form').getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; o.saveAnswer = r ? r.status() : 'no request'; await metaSettings(g, x); o.afterReload = (await metaRead(g)).controls; return o;
                };
                const o = {before, otherRole: await look('no-manager')};
                sql(app, `update user_user_groups set date_end = now() - interval '1 day', date_start = now() - interval '2 day' where user_id=(select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${c})`);
                o.noRole = await look('no-role'); return o;
            });
            await step('madeOnScreen', async () => {
                const c = tag('u42k1c'); const p = g.page; await g.as('admin'); await p.goto(app.url('/index.php/index/en/admin/contexts')); await g.wait(500);
                await p.getByRole('link', {name: ojs ? 'Create Journal' : omp ? 'Create Press' : 'Create Server', exact: true}).click(); await p.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await g.wait(500);
                const f = p.locator('form').filter({has: p.locator('[id^="context-urlPath-control"]')}).first();
                await f.locator('[id^="context-name-control"]').first().fill(`K1 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c);
                await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
                await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
                const w = p.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const o = {made: (await w).status()}; await sleep(2500);
                Object.assign(o, await metaSettings(g, c)); const r = await metaRead(g); await g.snap('settings-made'); return {...o, text: r && r.text, controls: r && r.controls};
            });
        },
        // ============================================================== admin (td5)
        async admin() {
            const t = tag('u42k1y'); await context(t, {mg: 'manager', au: 'author', admin: ops ? 'editorialBoardMember' : 'copyeditor'});
            const id = await item(t, 'one', {citationsRaw: ['One 2001']}); main = await browser('main');
            const end = (more) => sql(app, `update user_user_groups set date_end = now() - interval '1 day', date_start = now() - interval '2 day' where user_id=(select user_id from users where username='admin') and user_group_id in (select g.user_group_id from user_groups g join ${app.contextTables.table} j on j.${app.contextTables.id}=g.context_id where j.path='${t}'${more})`);
            await step('otherRole', async () => { end(' and g.role_id=16'); await main.as('admin', t); return {role: 'admin, no manager role', unpublished: await tryOut(t, id, 'admin', 'x')}; });
            await step('noRole', async () => { end(''); await main.as('admin', t); return {role: 'admin, no role', unpublished: await tryOut(t, id, 'admin', 'y')}; });
        },
        // ============================================================== log (td18)
        async log() {
            const t = tag('u42k1o');
            await context(t, {mg: 'manager', au: 'author', se: 'sectionEditor'});
            const id = await item(t, 'one', {participants: [{username: `${t}se`, role: 'sectionEditor'}]}); const live = await item(t, 'live', {...LIVE, participants: [{username: `${t}se`, role: 'sectionEditor'}]});
            main = await browser('main'); const g = main; const since = new Date();
            const rows = async (label) => {
                await g.panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name: 'Activity Log'}).first().click(); await g.page.locator('[role="dialog"] tr.gridRow').first().waitFor({timeout: T}); await g.wait(800); if (label) await g.snap(label);
                const r = (await g.page.locator('[role="dialog"] tr.gridRow').allInnerTexts()).map((x) => flat(x, 240)); await g.page.getByRole('dialog').last().getByRole('button', {name: 'Close', exact: true}).first().click(); await g.wait(1000); return r;
            };
            const uids = `(select user_id from users where username in ('${t}mg','${t}au','${t}se','admin'))`; const ctxId = `(select ${app.contextTables.id} from ${app.contextTables.table} where path='${t}')`;
            const notices = () => sql(app, `select count(*) from notifications where user_id in ${uids} and context_id = ${ctxId}`).trim();
            const run = async (who, x, name) => {
                await g.as(`${t}${who}`, t); await g.refs(t, x); const o = {tasks: flat(await g.page.locator('header').first().innerText().catch(() => ''), 120), notices0: notices()}; const l0 = await rows(); await g.entry('References');
                const read = async () => { const l = await rows(`${name}-log`); await g.entry('References'); return l; };
                await g.box().fill('Logged reference 2020'); o.save1 = (await g.save()).answer; const l1 = await read();
                o.save2 = (await g.save()).answer; const l2 = await read();
                await g.box().fill(''); o.save3 = (await g.save()).answer; const l3 = await read();
                o.lines = [l0, l1, l2, l3].map((l) => l.length); o.top = l3.slice(0, 4); o.notices1 = notices(); return o;
            };
            await step('manager', () => run('mg', id, 'mg')); await step('sectionEditor', () => run('se', id, 'se')); await step('published', () => run('mg', live, 'live'));
            await step('mail', async () => { await sleep(4000); const o = {}; for (const k of ['mg', 'au', 'se', 'pc']) o[k] = await app.mail.count({to: `${t}${k}@mail.test`, since}); return o; });
            await step('tasksPanel', async () => {
                const o = {}; for (const k of ['mg', 'au']) { await g.as(`${t}${k}`, t); await g.page.goto(app.url(`/index.php/${t}/en/dashboard/${k === 'au' ? 'mySubmissions' : 'editorial'}`)); await g.wait(500); const b = g.page.getByRole('button', {name: /^Tasks/}).first(); if (!(await b.count())) { o[k] = 'no Tasks'; continue; } await b.click(); await g.wait(1200); const s = await g.snap(`tasks-${k}`); o[k] = flat(s.text.dialog || s.text.main, 500); } return o;
            });
        },
    };

    // One role's page on one item: the entry, the box, typing, "Save", and the neighbouring page's "Save" as the edit gate's own answer.
    const MINE = ['au', 'a2', 'tr', 've', 'ca'];
    async function tryOut(t, id, k, label) {
        const g = main; const r = await g.refs(t, id, MINE.includes(k)); const o = {opened: r.opened, there: r.there, menu: r.menu, windows: r.others};
        if (!r.there) { await g.snap(`${label}-${k}`); if (!r.opened) o.body = r.body; o.bad = g.cut().bad; return o; }
        Object.assign(o, {heading: r.heading, left: r.left, value: r.box && r.box.value, save: r.save}); await g.snap(`${label}-${k}`);
        if (!r.box) return o;
        await g.box().click(); await g.page.keyboard.press('Control+End'); await g.page.keyboard.type(`\nBy ${k}`); o.typed = await g.value();
        const s = await g.save(`${label}-${k}-save`); o.saved = s.disabled ? 'disabled' : {answer: s.answer, statuses: s.statuses, notices: s.notices, windows: s.windows, bad: s.bad};
        await g.entry('Metadata'); o.metadataSave = (await g.info()).save; o.reloaded = ((await g.refs(t, id, MINE.includes(k))).box || {}).value; return o;
    }
    async function roles(list) {
        const t = tag('u42k1a');
        const ALL = {mg: 'manager', se: 'sectionEditor', sr: 'sectionEditor', sn: 'sectionEditor', su: 'sectionEditor', au: 'author', a2: 'author', eb: 'editorialBoardMember', rd: 'reader',
            ...(ops ? {} : {ed: 'editor', pe: 'productionEditor', ce: 'copyeditor', le: 'layoutEditor', pr: 'proofreader', de: 'designer', ix: 'indexer', fu: 'funding', mk: 'marketing', tr: 'translator', rv: 'externalReviewer'}),
            ...(ojs ? {ge: 'guestEditor'} : {}), ...(omp ? {ve: 'volumeEditor', ca: 'chapterAuthor'} : {})};
        const U = Object.fromEntries(Object.entries(ALL).filter(([k]) => list.includes(k) || ['mg', 'au'].includes(k)));
        // The Editorial Board Member has no stage at install: a preprint server's only assistant level gets one here.
        await context(t, U, U.eb ? {roles: {editorialBoardMember: {stages: {production: true}}}} : {});
        const on = Object.keys(U).filter((k) => !['mg', 'su', 'au', 'a2', 'rd', 'rv', 'ed'].includes(k));
        const participants = on.map((k) => ({username: `${t}${k}`, role: U[k], ...(k === 'sn' ? {canChangeMetadata: false} : {}), ...(k === 'sr' ? {recommendOnly: true} : {})}));
        const citationsRaw = ['First 2001', 'Second 2002'];
        const un = await item(t, 'un', {...(ops ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}), participants, citationsRaw});
        const live = await item(t, 'live', {...LIVE, participants, citationsRaw});
        // Assistants whose role has no Production stage get an item that stands at a stage of theirs.
        const AT = {}; if (!ops && U.ce) { AT.ce = AT.mk = await item(t, 'cp', {decisions: ['skipExternalReview'], participants: participants.filter((x) => /ce$|mk$/.test(x.username)), citationsRaw}); AT.fu = await item(t, 'sb', {participants: participants.filter((x) => /fu$/.test(x.username)), citationsRaw}); }
        main = await browser('main');
        for (const k of list.filter((x) => x === 'admin' || U[x])) await step(k, async () => { await main.as(k === 'admin' ? 'admin' : `${t}${k}`, t); return {role: U[k] || 'site admin', unpublished: await tryOut(t, un, k, 'u'), published: await tryOut(t, live, k, 'p'), ...(AT[k] ? {ownStage: await tryOut(t, AT[k], k, 'o')} : {})}; });
    }
    // "All Versions" › a version; the box straight after the press and once still.
    async function choose(b, n) {
        await b.region('controls-left').getByRole('button', {name: 'All Versions', exact: true}).click(); await sleep(400);
        const items = (await b.page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); await b.page.getByRole('menuitem').nth(n - 1).click();
        await sleep(100); const atOnce = await b.value().catch(() => null); await b.wait(1200); await b.box().waitFor({timeout: 8000}).catch(() => {}); return {items, atOnce, still: await b.value()};
    }
    async function newVersion(b, label) {
        await b.region('controls-right').getByRole('button', {name: 'Create New Version', exact: true}).click(); await sleep(600);
        const d = b.page.locator('[data-cy="dialog"]').last(); const o = {window: flat(await d.innerText())}; if (label) await b.snap(label);
        const w = b.page.waitForResponse((r) => /\/version$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST', {timeout: T}); await d.getByRole('button', {name: 'Yes', exact: true}).click(); o.answer = (await w).status(); await b.wait(1500); return o;
    }
    async function publish(b, label) {
        const right = b.region('controls-right'); const names = ops ? ['Post'] : ['Publish', 'Schedule For Publication']; let btn = null;
        for (const n of names) { const x = right.getByRole('button', {name: n, exact: true}); if (!btn && await x.count()) btn = x.first(); }
        if (!btn) return {missing: names, right: (await b.info()).right};
        const o = {pressed: flat(await btn.innerText())}; b.cut(); await btn.click(); await b.wait(1200); await b.snap(`${label}-publish-window`);
        const m = b.page.locator('.pkpWorkflow__publishModal').last(); o.window = flat(await m.innerText(), 300); await m.locator('.pkpFormPage__footer button').last().click(); await b.wait(2200); Object.assign(o, b.cut()); return o;
    }

    try {
        await parts[PART]();
    } catch (e) { facts.STOPPED = flat(e.stack || e.message, 900); console.log(`[${app.name} ${PART}] STOPPED ${facts.STOPPED}`); }
    finally { record(`facts-${PART}`, facts); for (const b of browsers) await b.close().catch(() => {}); }
});
