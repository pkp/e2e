// U42 on stable-3_5_0, claim check chunk K2 (2026-12-30): the wizard's References box, the published page's "References"
// block, the Reviewer's screens, what travels outward, register A24 A27 A30.
// Spec: lines/stable-3_5_0/docs/specs/U42-citations-and-references.md (Actors rows 3-5, Fields' wizard half, Rules 8, 10, 10a,
// 10b, 11, Side effects bullets 1 (wizard), 3, 4; notes td7-td10, td12-td15, td18 (wizard), td19). Records; asserts nothing.
//
// Run per app, every part twice (PROBE_RUN=s1, then s2), side by side through bin/par.sh (each part seeds its own contexts):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U42-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=wiz bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U42-stable-3_5_0/K2/k2.js
// PART (comma list, default all the app has):
//   wiz     td7: "Details" at the defaults, "Continue", the rail, "Save for Later", leaving unsaved, submit, the manager's page and log
//   back    td7: the browser's Back out of the wizard, arrived from My Submissions, and Forward again
//   tidy    td8, td14: "None provided", the text as typed and as stored, on "Review", back on "Details", after a reload
//   timer   the save on the wizard's timer (about 100 s)
//   quiet   the timer's other end: typing begun after a quiet minute, and what a fresh open shows (about 100 s)
//   assigned  Actors row 3: the draft opened by a Section Editor assigned to it, and from the manager's "Active submissions"
//   req     td9, A24, A27: "Require…" with an empty box, the foot's buttons by mouse, Enter and space, the start form's foot
//   langs   td10: a draft in English and one in French on a context taking both
//   gate    the setting off and at "Do not request…"; the draft's address typed by each role
//   land    td12-td14, A30: the published block signed out, no references, every link pressed, HTML, citation_reference
//   landset td12: a reference added on the published version, HTML in the box, the setting unticked and ticked again
//   rev     td15 {OJS OMP}: every review step and "View All Submission Details" under the three review types
//   xml     td19: the Native XML export and its import
//   jats    td19 {OJS}: "JATS XML" and the PubMed export
//   doi     td19 {OJS OPS}: "Export DOIs" with Crossref and DataCite, and the registration XML read by doi-xml.php beside this file
// Outputs: .reports/U42-stable-3_5_0/ccK2/facts-<part>-<run>-<app>.json, <part>-<nn>-<name>-<run>-<app>.{json,png}.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, outFile} = require('../../../probe');

const ALL = ['wiz', 'back', 'tidy', 'timer', 'quiet', 'assigned', 'req', 'langs', 'gate', 'land', 'landset', 'rev', 'xml', 'jats', 'doi'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const ONLY = {rev: ['ojs', 'omp'], jats: ['ojs'], doi: ['ojs', 'ops']};
const REPO = path.resolve(__dirname, '../../../../../../..');
const T = 30_000;
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/(127\.0\.0\.1|localhost):\d+/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const LINKS = [
    "Kilo https://example.org/kilo's-page", 'Quote https://example.org/a"b', 'Percent https://example.org/a%22b',
    'Semi https://example.org/s; and https://example.org/c: then', 'Round (https://doi.org/10.1234/f8).', 'Square [https://example.org/sq].',
    'Angle <https://example.org/ang> end', 'Stop https://example.org/stop.', 'Comma https://example.org/comma, 2020', 'Dots https://example.org/dots...',
    'File ftp://ftp.example.org/beta', 'Plain http://example.org/h', 'Upper HTTPS://example.org/up', 'Mixed https://example.org/mixed., 2021', 'Port https://example.org:8080/p',
    'Local http://localhost/page', 'Accent https://exämple.org/x', 'Query https://example.org/q?a=1&b=2#frag', 'Why https://example.org/why? yes',
    'Bare www.example.org/page', 'Id doi:10.1234/abc',
];
const HTML = [
    '<em>Nature</em> 5, H<sub>2</sub>O', '<span>Plain</span> report 2019', 'See <a href="https://example.org/one">one</a> and https://example.org/two',
    'Other <a target="_blank" href="https://example.org/three">three</a> and https://example.org/four', '<Smith> 2020', 'Less a < b & c 2016',
    '<strong>Bold</strong> and <div>Block</div> 2015', 'Five <a href="https://example.org/five" target="_blank">five</a> 2013', 'Six <a class="ref" href="https://example.org/six">six</a> 2012', '<script>var k2=1;</script>Script report 2018', '<em>Open https://example.org/open</em> 2014',
];

forEachApp(async (app) => {
    const A = app.name;
    const isOJS = A === 'ojs', isOMP = A === 'omp', isOPS = A === 'ops';
    const PUB = isOPS ? 'Preprint' : 'Publication';
    const log = (...a) => console.log(`[k2 ${process.env.PROBE_RUN} ${A} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);

    async function newContext(k, extra = {}) {
        const t = tag(`u42k2${k}`);
        const {users = [], context = {}, ...rest} = extra;
        const U = (key, roles, givenName) => ({username: `${t}${key}`, roles, givenName, familyName: 'Checker'});
        const body = {tag: t, context: {contactName: 'K2 Contact', contactEmail: `${t}c@mail.test`, ...context},
            users: [U('au', ['author'], 'Ada'), U('mg', ['manager'], 'Mona'), ...users.map((x) => U(...x))], ...rest};
        if (isOPS) body.sections = [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}];
        const C = await app.api.createContext(body);
        return {t, ctx: C.path, id: C.contextId};
    }
    async function seed(C, k, extra = {}) {
        const spec = {tag: `${C.t}${k}`, context: C.ctx, submitter: `${C.t}au`, title: `K2 ${k} ${C.t}`, ...extra};
        if (isOPS) spec.galleys = [{label: 'PDF', file: 'preprint.pdf'}]; else spec.files = [{file: 'article.pdf'}];
        const D = await app.api.createSubmission(spec);
        return {id: D.submissionId, title: spec.title};
    }

    // One browser (signed in unless `username` is null) with its writes, dialogs and failures.
    async function session(username, C, part) {
        const {page, close} = await launch(app);
        page.setDefaultTimeout(T);
        const S = {page, close, writes: [], dialogs: [], errors: [], n: 0, C};
        page.on('response', async (r) => {
            const m = r.request().method();
            if (r.status() >= 500) S.errors.push({status: r.status(), url: rel(r.url())});
            if (m === 'GET' || !/\/api\/v1\//.test(r.url())) return;
            S.writes.push({at: Date.now(), op: r.request().headers()['x-http-method-override'] || m, url: rel(r.url()).replace(/^.*\/api\/v1\//, ''), status: r.status(),
                sent: flat(decodeURIComponent((r.request().postData() || '').replace(/\+/g, ' ').replace(/%(?![0-9A-F]{2})/gi, '%25')), 1200)});
        });
        page.on('pageerror', (e) => S.errors.push({script: flat(e.message, 300), url: rel(page.url())}));
        page.on('dialog', async (d) => {
            S.dialogs.push({type: d.type(), message: flat(d.message(), 300)});
            await d.accept().catch(() => {});
        });
        S.since = (i) => S.writes.slice(i).map((w) => `${w.op} ${w.url} ${w.status}${/citationsRaw/.test(w.sent) ? ` refs=${JSON.stringify((w.sent.match(/citationsRaw=([^&]*)/) || [])[1])}` : ''}`);
        S.detailsPuts = () => S.writes.filter((w) => /citationsRaw/.test(w.sent) && w.status === 200).length;
        S.publicationPuts = () => S.writes.filter((w) => /publications\/\d+$/.test(w.url) && w.status === 200).length;
        S.snap = async (name, facts) => {
            let s;
            try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), text: {}}; }
            if (facts) s.facts = facts;
            const id = `${part}-${String(++S.n).padStart(2, '0')}-${name}`;
            record(id, s);
            await shot(page, id).catch(() => {});
            return s;
        };
        S.url = (p) => app.url(`/index.php/${C.ctx}${p}`);
        if (username) { await signIn(page, username, {contextPath: C.ctx}); await idle(page).catch(() => {}); }
        return S;
    }

    // ---- the wizard
    const box = (p) => p.locator('main textarea[name="citationsRaw"]');
    const cur = (p) => p.locator('.pkpSteps__step__label--current');
    const curStep = async (p) => flat(await cur(p).innerText().catch(() => ''), 80).replace(/^\d+\s*/, '');
    const foot = (p) => p.locator('.submissionWizard__footer');
    const footText = async (p) => flat(await foot(p).innerText().catch(() => null), 200);
    const submitBtn = (p) => foot(p).getByRole('button', {name: 'Submit', exact: true});
    async function openWizard(S, id) {
        const p = S.page;
        const r = await p.goto(S.url(`/submission?id=${id}`));
        await p.locator('.pkpSteps').waitFor({timeout: 15_000}).catch(() => {});
        await idle(p); await sleep(400);
        return r ? r.status() : null;
    }
    async function pressTo(p, button, label, settle = true) {
        for (let i = 0; ; i++) {
            await button.click({timeout: 10_000});
            try { await cur(p).filter({hasText: new RegExp(`${esc(label)}\\s*$`)}).waitFor({timeout: 6000}); break; } catch (e) { if (i >= 2) throw e; }
        }
        if (settle) await settleStep(p);
    }
    // The step's own save (picked up within half a second) and "Review"'s check are over.
    async function settleStep(p) {
        await sleep(900);
        for (let i = 0; i < 80; i++) {
            const t = await p.locator('main').innerText().catch(() => '');
            if (!/Checking your submission|\bSaving\b/.test(t)) break;
            await sleep(250);
        }
        await idle(p); await sleep(300);
    }
    async function goOn(p, label, settle = true) {
        const names = () => p.locator('.pkpSteps__step__label').evaluateAll((els) => els.map((e) => [e.textContent.replace(/\s+/g, ' ').trim().replace(/^\d+\s*/, ''), e.classList.contains('pkpSteps__step__label--current')]));
        for (let i = 0; i < 8; i++) {
            const l = await names(); const at = l.findIndex((x) => x[1]);
            if (l[at][0] === label) return;
            if (l[at][0] === 'For Readers') { const r = p.getByRole('radio', {name: 'This preprint has not been published elsewhere.', exact: true}); if (await r.count()) await r.check(); }
            const nextName = l[at + 1][0];
            await pressTo(p, foot(p).getByRole('button', {name: 'Continue', exact: true}), nextName, settle || nextName !== label);
        }
    }
    const rail = (p, label, settle = true) => pressTo(p, p.locator('button.pkpSteps__step__label').filter({hasText: new RegExp(`${esc(label)}\\s*$`)}).first(), label, settle);
    async function append(p, text) { await box(p).click(); await p.keyboard.press('Control+End'); await p.keyboard.press('Enter'); await p.keyboard.type(text); }
    const readBox = (p) => box(p).inputValue({timeout: 3000}).catch(() => null);
    async function boxFacts(p) {
        const n = await box(p).count();
        if (!n) return {box: 0};
        return box(p).evaluate((e) => {
            const f = e.closest('.pkpFormField'); const t = (x) => (x ? x.innerText.replace(/\s+/g, ' ').trim() : null);
            const vis = (x) => !!x && x.getClientRects().length > 0 && getComputedStyle(x).visibility !== 'hidden';
            const step = [...document.querySelectorAll('.pkpStep')].find((x) => !x.hidden && x.getClientRects().length) || document.querySelector('main');
            const err = f.querySelector('.pkpFieldError');
            return {
                box: 1, tag: e.tagName, label: t(f.querySelector('label')), help: t(f.querySelector('.pkpFormField__description')), required: e.required, ariaRequired: e.getAttribute('aria-required'),
                invalid: e.getAttribute('aria-invalid'), describedby: (e.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean).map((i) => [i, t(document.getElementById(i))]),
                error: err ? {text: t(err), visible: vis(err), id: err.id, live: err.getAttribute('aria-live') || (err.closest('[aria-live]') || {getAttribute: () => null}).getAttribute('aria-live')} : null, disabled: e.disabled, readOnly: e.readOnly,
                fields: [...step.querySelectorAll('.pkpFormField')].filter((x) => vis(x) && !x.parentElement.closest('.pkpFormField')).map((x) => t(x.querySelector('.pkpFormFieldLabel, legend, label'))),
                buttons: [...step.querySelectorAll('button')].filter(vis).map(t).filter(Boolean),
            };
        });
    }
    const review = (p) => p.evaluate(() => {
        const t = (x) => (x ? x.innerText.replace(/\s+/g, ' ').trim() : null);
        const vis = (x) => x.getClientRects().length > 0;
        const main = document.querySelector('main') || document.body;
        return {
            panels: [...main.querySelectorAll('.submissionWizard__reviewPanel')].filter(vis).map((x) => ({name: t(x.querySelector('h3')), items: [...x.querySelectorAll('h4')].map(t)})),
            references: [...main.querySelectorAll('.submissionWizard__reviewPanel__item')].filter((x) => vis(x) && /^\s*References\s*$/.test((x.querySelector('h4') || {}).innerText || '')).map((x) => ({
                panel: t(x.closest('.submissionWizard__reviewPanel').querySelector('h3')), text: x.innerText.split('\n').map((l) => l.trim()).filter(Boolean),
                lines: [...x.querySelectorAll('.submissionWizard__reviewPanel__citation')].map((l) => l.textContent.trim()), problems: [...x.querySelectorAll('.pkpNotification')].map(t),
            })),
            banner: t(main.querySelector('.submissionWizard__review_errors')), checking: /Checking your submission/.test(main.innerText),
            submit: [...document.querySelectorAll('.submissionWizard__footer button')].filter((b) => /^\s*Submit\s*$/.test(b.innerText)).map((b) => ({disabled: b.disabled})),
        };
    });
    async function submitNow(S, name) {
        const p = S.page;
        const o = {disabled: await submitBtn(p).isDisabled().catch(() => null)};
        if (o.disabled !== false) return o;
        await submitBtn(p).click();
        const d = p.getByRole('dialog').filter({has: p.getByRole('button', {name: 'Submit', exact: true})}).last();
        await d.waitFor({timeout: 10_000});
        await S.snap(`${name}-confirm`);
        await d.getByRole('button', {name: 'Submit', exact: true}).click();
        o.completed = await p.getByRole('heading', {name: 'Submission complete'}).waitFor({timeout: 45_000}).then(() => true).catch(() => false);
        await S.snap(`${name}-complete`);
        return o;
    }

    // ---- the workflow
    const wf = (p) => p.locator('[role="dialog"]:visible').first();
    const wfBox = (p) => wf(p).locator('textarea[name="citationsRaw"]');
    async function openPage(S, id, name) {
        const p = S.page;
        await p.goto('about:blank');
        await p.goto(S.url(`/dashboard/editorial?workflowSubmissionId=${id}`));
        await idle(p);
        const entry = wf(p).getByRole('link', {name, exact: true}).first();
        await wf(p).getByRole('link', {name: new RegExp(`^${PUB}$`)}).first().waitFor({timeout: T});
        if (!(await entry.isVisible().catch(() => false))) { await wf(p).getByRole('link', {name: new RegExp(`^${PUB}$`)}).first().click(); await sleep(600); }
        if (!(await entry.isVisible().catch(() => false))) return false;
        await entry.click();
        await wf(p).getByRole('heading', {name: new RegExp(`${PUB}: +${esc(name)}`, 'i')}).first().waitFor({timeout: T});
        await idle(p); await sleep(300);
        return true;
    }
    async function openRefs(S, id) {
        const ok = await openPage(S, id, 'References');
        if (ok) { await wfBox(S.page).waitFor({timeout: T}); await sleep(500); }
        return ok;
    }
    async function saveRefs(S, text) {
        const p = S.page;
        await wfBox(p).fill(text);
        const w = p.waitForResponse((r) => /\/publications\/\d+$/.test(r.url().split('?')[0]) && r.request().method() !== 'GET', {timeout: T});
        await wf(p).getByRole('button', {name: 'Save', exact: true}).click();
        const r = await w;
        const o = {status: r.status()};
        o.saved = await wf(p).locator('.pkpFormPage__status').filter({hasText: 'Saved'}).waitFor({timeout: 10_000}).then(() => true).catch(() => false);
        await idle(p);
        o.box = await wfBox(p).inputValue();
        return o;
    }
    async function history(S, id) {
        const p = S.page;
        await p.goto('about:blank');
        await p.goto(S.url(`/dashboard/editorial?workflowSubmissionId=${id}`)); await idle(p);
        await wf(p).getByRole('button', {name: 'Activity Log', exact: true}).click();
        const lg = p.getByRole('dialog').filter({has: p.locator('.pkp_controllers_informationCenter')}).last();
        await lg.locator('tr.gridRow').first().waitFor({timeout: T});
        await idle(p); await sleep(400);
        return lg.locator('tr.gridRow').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td')].map((c) => c.innerText.replace(/\s+/g, ' ').trim()).join(' | ')));
    }

    // ---- the published page
    const landing = (id) => (isOJS ? `/article/view/${id}` : isOMP ? `/catalog/book/${id}` : `/preprint/view/${id}`);
    async function readLanding(S, id, name) {
        const p = S.page;
        const r = await p.goto(S.url(landing(id))); await idle(p);
        const o = await p.evaluate(() => {
            const t = (x) => x.innerText.replace(/\s+/g, ' ').trim();
            const heads = [...document.querySelectorAll('h1,h2,h3,h4')].filter((h) => /^\s*references\s*$/i.test(h.textContent));
            const sec = heads[0] && (heads[0].closest('.references') || heads[0].parentElement);
            return {
                headings: heads.map((h) => `${h.tagName} ${h.textContent.trim()}`),
                paragraphs: sec ? [...sec.querySelectorAll('.value > p')].map((x) => ({text: x.innerText.trim(), html: x.innerHTML.trim(), links: [...x.querySelectorAll('a')].map((a) => ({text: a.innerText, href: a.getAttribute('href'), target: a.getAttribute('target')})),
                    em: [...x.querySelectorAll('em')].map((e) => [t(e), getComputedStyle(e).fontStyle]), sub: [...x.querySelectorAll('sub')].map((e) => [t(e), (({verticalAlign, position, bottom, fontSize}) => [verticalAlign, position, bottom, fontSize])(getComputedStyle(e))])})) : null,
                blockText: sec ? sec.innerText : null,
                meta: [...document.querySelectorAll('meta[name="citation_reference"]')].map((m) => m.content),
                anyMention: /References/.test(document.body.innerText),
            };
        });
        o.status = r ? r.status() : null;
        if (name) await S.snap(name);
        return o;
    }

    // ---- Settings › Workflow › Submission › "Metadata"
    async function setReferences(S, checked) {
        const p = S.page;
        await p.goto('about:blank');
        await p.goto(S.url('/management/settings/workflow')); await idle(p);
        await p.locator('#metadata-button').click(); await idle(p);
        const b = p.getByRole('checkbox', {name: 'Enable references metadata', exact: true});
        const form = p.locator('form').filter({has: b});
        const was = await b.isChecked();
        await b.setChecked(checked);
        const w = p.waitForResponse((r) => /\/api\/v1\/contexts\/\d+$/.test(r.url().split('?')[0]) && r.request().method() !== 'GET', {timeout: T});
        await form.getByRole('button', {name: 'Save', exact: true}).click();
        const r = await w; await idle(p);
        return {was, now: checked, status: r.status()};
    }

    async function part(name, fn) {
        if (!PARTS.includes(name) || (ONLY[name] && !ONLY[name].includes(A))) return;
        const F = {}; const open = [];
        const sess = async (u, C) => { const S = await session(u, C, `${name}${open.length ? open.length + 1 : ''}`); open.push(S); return S; };
        const step = async (k, f) => {
            const t0 = Date.now();
            try { F[k] = await f(); } catch (e) {
                F[k] = {ERROR: flat(e.stack || e.message, 700)};
                log(`${name}.${k} ERROR ${flat(e.message, 250)}`);
                if (open.length) await open[open.length - 1].snap(`${k}-ERROR`).catch(() => {});
            }
            record(`facts-${name}`, F);
            log(`${name}.${k} ${Date.now() - t0} ms`);
            return F[k];
        };
        try { await fn({F, sess, step}); } catch (e) { F.ERROR = flat(e.stack || e.message, 700); log(`${name} ERROR ${flat(e.message, 250)}`); }
        F.dialogs = open.flatMap((S) => S.dialogs); F.crashes = open.flatMap((S) => S.errors);
        record(`facts-${name}`, F);
        for (const S of open) await S.close().catch(() => {});
    }

    // ==================================================================== wiz
    await part('wiz', async ({sess, step}) => {
        const C = await newContext('w');
        const D = await seed(C, 'w', {submitted: false});
        const lines0 = Number(sql(app, `select count(*) from event_log where assoc_id=${D.id} and message='submission.event.general.metadataUpdated'`));
        const S = await sess(`${C.t}au`, C); const p = S.page;
        await step('details', async () => {
            await openWizard(S, D.id);
            const o = {step: await curStep(p), ...(await boxFacts(p)), footer: await foot(p).getByRole('button').allInnerTexts()};
            await S.snap('details'); await loc(p, 'Wizard, "Details": the References box', box(p));
            return o;
        });
        await step('continue', async () => {
            const m = S.writes.length;
            await box(p).click(); await p.keyboard.type('Alpha study 2020'); await p.keyboard.press('Enter'); await p.keyboard.type('Beta trial 2021');
            const before = S.since(m);
            await foot(p).getByRole('button', {name: 'Continue', exact: true}).click();
            await cur(p).filter({hasText: /Upload Files\s*$/}).waitFor(); await settleStep(p);
            const afterContinue = S.since(m);
            await goOn(p, 'Review');
            const r = await review(p); await S.snap('review-after-continue');
            return {before, afterContinue, review: r};
        });
        await step('rail', async () => {
            await rail(p, 'Details'); const back = await readBox(p);
            await append(p, 'Gamma report 2022'); const m = S.writes.length; const t0 = Date.now();
            await rail(p, 'Review', false);
            const seen = [];
            for (let i = 0; i < 60; i++) {
                const r = await review(p); const k = JSON.stringify([r.references.map((x) => x.lines), r.checking, r.submit, (await footText(p)).replace(/ago.*/, '')]);
                if (!seen.length || seen[seen.length - 1][1] !== k) seen.push([Date.now() - t0, k]);
                if (!r.checking && r.references[0] && r.references[0].lines.length === 3 && i > 12) break;
                await sleep(100);
            }
            await settleStep(p); await S.snap('review-after-rail');
            return {back, seen, writes: S.since(m), review: await review(p)};
        });
        await step('saveForLater', async () => {
            await rail(p, 'Details'); await append(p, 'Delta note 2023'); const m = S.writes.length;
            await foot(p).getByRole('button', {name: 'Save for Later', exact: true}).click();
            await p.getByRole('heading', {name: 'Saved for Later'}).waitFor({timeout: 45_000}); await idle(p);
            const o = {writes: S.since(m)};
            await S.snap('saved-for-later');
            await p.locator('main a[href*="submission?id="], main a[href*="submission/"]').first().click();
            await p.locator('.pkpSteps').waitFor(); await idle(p); await sleep(400);
            o.reopenedOn = await curStep(p); if (o.reopenedOn !== 'Details') await rail(p, 'Details');
            o.box = await readBox(p); await S.snap('details-reopened');
            return o;
        });
        const STORED = 'Alpha study 2020\nBeta trial 2021\nGamma report 2022\nDelta note 2023';
        await step('leave', async () => {
            const o = {};
            const way = async (k, leave, caret) => {
                await openWizard(S, D.id); if ((await curStep(p)) !== 'Details') await rail(p, 'Details');
                await append(p, `Lost ${k} 2024`); if (!caret) await p.locator('h1').first().click();
                const m = S.writes.length; const d = S.dialogs.length;
                await leave(); await idle(p); await sleep(1500);
                const at = rel(p.url()); const asked = {browser: S.dialogs.slice(d), windows: await p.getByRole('dialog').count()};
                await S.snap(`left-${k}`);
                const writes = S.since(m);
                await openWizard(S, D.id); if ((await curStep(p)) !== 'Details') await rail(p, 'Details');
                const b = await readBox(p);
                o[k] = {at, asked, writes, box: b, kept: b === STORED};
            };
            await way('address', () => p.goto(S.url('/dashboard/mySubmissions')), true);
            await way('address-blurred', () => p.goto(S.url('/dashboard/mySubmissions')), false);
            await way('reload', () => p.reload(), true);
            o.links = await p.locator('header a:visible, nav a:visible').evaluateAll((els) => els.map((a) => `${a.innerText.trim()} → ${a.getAttribute('href')}`));
            await way('context-link', async () => { await p.locator('header a:visible').filter({hasText: /Scratch/}).first().click(); await sleep(1500); }, true);
            await way('side-menu', async () => {
                await p.locator('nav a:visible').filter({hasText: 'My Submissions as Author'}).first().click(); await sleep(700);
                if (/\/submission\?/.test(p.url())) { o.menuEntries = (await p.locator('nav a:visible').allInnerTexts()).map((x) => flat(x, 60)); const l = p.locator('nav a:visible').filter({hasText: /^\s*(\d+\s*)?(Active submissions|Incomplete submissions)/i}).first(); if (await l.count()) { await l.click(); await sleep(1500); } }
            }, true);
            // the browser's Back inside the wizard (this draft reopens on "Review"), arrived from My Submissions
            await p.goto(S.url('/dashboard/mySubmissions')); await idle(p);
            const b = p.getByRole('button', {name: 'Complete submission'}).first();
            if (await b.count()) {
                await b.click(); await p.locator('.pkpSteps').waitFor(); await idle(p); if ((await curStep(p)) !== 'Details') await rail(p, 'Details');
                await append(p, 'Lost back 2024'); const m = S.writes.length; const d = S.dialogs.length;
                await p.goBack().catch(() => {}); await idle(p); await sleep(1500);
                o.back = {at: rel(p.url()), step: await curStep(p), asked: S.dialogs.slice(d), writes: S.since(m)};
                await S.snap('left-back');
                await p.goto(S.url('/dashboard/mySubmissions'));
                await openWizard(S, D.id); if ((await curStep(p)) !== 'Details') await rail(p, 'Details'); o.back.box = await readBox(p);
            } else o.back = 'no "Complete submission" button';
            return o;
        });
        // A draft never saved for later opens on "Details": there the browser's Back leaves the wizard.
        await step('back', async () => {
            const E = await seed(C, 'wb', {submitted: false, citationsRaw: 'Seed line 2019'});
            await p.goto(S.url('/dashboard/mySubmissions')); await idle(p);
            const row = p.getByRole('row').filter({hasText: E.title}).first(); await row.getByRole('button', {name: 'Complete submission'}).click();
            await p.locator('.pkpSteps').waitFor(); await idle(p); await sleep(400);
            const o = {openedOn: await curStep(p)}; await append(p, 'Lost back 2024'); const m = S.writes.length; const d = S.dialogs.length;
            await p.goBack(); await idle(p); await sleep(1500); o.at = rel(p.url()); o.step = await curStep(p); o.asked = S.dialogs.slice(d); o.windows = await p.getByRole('dialog').count(); await S.snap('left-back-details');
            await p.goForward(); await p.locator('.pkpSteps').waitFor(); await idle(p); await sleep(600); o.afterForward = {at: rel(p.url()), box: await readBox(p)};
            await openWizard(S, E.id); o.box = await readBox(p); o.writes = S.since(m); return o;
        });
        // Abstract and references changed in one stay on the step: how many saves, how many log lines.
        await step('both', async () => {
            await openWizard(S, D.id); if ((await curStep(p)) !== 'Details') await rail(p, 'Details');
            const n = () => Number(sql(app, `select count(*) from event_log where assoc_id=${D.id} and message='submission.event.general.metadataUpdated'`));
            const {waitForEditorReady} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/support/richtext.js'));
            const id = 'titleAbstract-abstract-control-en'; await waitForEditorReady(p, id);
            await p.frameLocator(`#${id}_ifr`).locator('body').click(); await p.keyboard.press('Control+End'); await p.keyboard.type(' More.');
            await append(p, 'Both 2024'); const m = S.writes.length; const b = n();
            await rail(p, 'Review'); return {writes: S.writes.slice(m).map((w) => `${w.op} ${w.url} ${w.status} ${w.sent.slice(0, 80)}`), linesAdded: n() - b};
        });
        await step('submit', async () => {
            await openWizard(S, D.id); if ((await curStep(p)) !== 'Details') await rail(p, 'Details');
            await box(p).fill(`${STORED}\nEpsilon last 2025`);
            await rail(p, 'Review').catch(() => goOn(p, 'Review')); const m = S.writes.length;
            return {review: (await review(p)).references, submit: await submitNow(S, 'submit'), writes: S.since(m)};
        });
        await step('manager', async () => {
            const puts = S.detailsPuts();
            const M = await sess(`${C.t}mg`, C);
            await openRefs(M, D.id); const o = {box: await wfBox(M.page).inputValue()}; await M.snap('manager-references');
            const h = await history(M, D.id); await M.snap('manager-history');
            const lines = Number(sql(app, `select count(*) from event_log where assoc_id=${D.id} and message='submission.event.general.metadataUpdated'`));
            return {...o, detailsPuts: puts, publicationPuts: S.publicationPuts(), metadataLinesFromTheWalk: lines - lines0, before: lines0, history: h};
        });
    });

    // =================================================================== back
    await part('back', async ({sess, step}) => {
        const C = await newContext('b');
        const E = await seed(C, 'b', {submitted: false, citationsRaw: 'Seed line 2019'});
        const S = await sess(`${C.t}au`, C); const p = S.page;
        await step('back', async () => {
            await p.goto(S.url('/dashboard/mySubmissions')); await idle(p);
            await p.getByRole('row').filter({hasText: E.title}).first().getByRole('button', {name: 'Complete submission'}).click();
            await p.locator('.pkpSteps').waitFor(); await idle(p); await sleep(400); await append(p, 'Lost back 2024');
            const o = {presses: []};
            for (let i = 0; i < 3 && /\/submission\?/.test(p.url()); i++) { await p.goBack(); await idle(p); await sleep(1200); o.presses.push(rel(p.url())); }
            o.windows = await p.getByRole('dialog').count(); await S.snap('left-by-back');
            await p.goForward(); await p.locator('.pkpSteps').waitFor(); await idle(p); await sleep(800); o.forward = {at: rel(p.url()), box: await readBox(p)};
            await openWizard(S, E.id); o.box = await readBox(p); o.writes = S.since(0); return o;
        });
    });

    // =================================================================== tidy
    await part('tidy', async ({sess, step}) => {
        const C = await newContext('t');
        const D = await seed(C, 't', {submitted: false});
        const S = await sess(`${C.t}au`, C); const p = S.page;
        const TYPED = 'Beta trial 2021\n  Alpha   study 2020 \n    \n\nBeta trial 2021\n<em>Nature</em> 5, H<sub>2</sub>O\nC:\\data set\nGamma\treport\nx\\\\y';
        await step('empty', async () => { await openWizard(S, D.id); await goOn(p, 'Review'); await S.snap('review-empty'); return review(p); });
        await step('typed', async () => {
            await rail(p, 'Details'); await box(p).fill(TYPED); const m = S.writes.length;
            await rail(p, 'Review'); await S.snap('review-typed');
            const o = {review: await review(p), writes: S.since(m)};
            await rail(p, 'Details'); o.boxAfterRail = await readBox(p); o.asTyped = o.boxAfterRail === TYPED; await S.snap('details-back');
            const m2 = S.writes.length; await rail(p, 'Review'); o.untouchedMoveWrites = S.since(m2);
            const back = foot(p).getByRole('button', {name: 'Back', exact: true});
            for (let i = 0; i < 6 && (await curStep(p)) !== 'Details'; i++) { await back.click(); await sleep(500); }
            o.boxAfterBack = (await readBox(p)) === TYPED ? 'as typed' : await readBox(p);
            await p.reload(); await p.locator('.pkpSteps').waitFor(); await idle(p);
            o.stepAfterReload = await curStep(p); o.boxAfterReload = await readBox(p); await S.snap('details-reloaded');
            return o;
        });
        await step('emptied', async () => {
            await box(p).fill(''); await goOn(p, 'Review'); await S.snap('review-emptied');
            const o = {review: await review(p)};
            await openWizard(S, D.id); o.box = await readBox(p); return o;
        });
    });

    // ================================================================== timer
    await part('timer', async ({sess, step}) => {
        const C = await newContext('a');
        const D = await seed(C, 'a', {submitted: false, citationsRaw: 'Seed line 2019'});
        const S = await sess(`${C.t}au`, C); const p = S.page;
        await step('timer', async () => {
            await openWizard(S, D.id); const t0 = await p.evaluate(() => performance.timeOrigin); const o = {footerAtOpen: await footText(p), seen: []};
            await sleep(Math.max(0, t0 + 30_000 - Date.now()));
            await append(p, 'Timer line 2020'); const typedAt = Date.now() - t0;
            const m = S.writes.length;
            for (let i = 0; i < 160 && S.writes.length === m; i++) { const f = (await footText(p)).replace(/Cancel.*/, ''); if (!o.seen.length || o.seen[o.seen.length - 1][1] !== f) o.seen.push([Date.now() - t0, f]); await sleep(500); }
            await sleep(3500);
            Object.assign(o, {typedAtMs: typedAt, savedAtMs: S.writes[m] ? S.writes[m].at - t0 : null, writes: S.since(m), step: await curStep(p), footerAfter: await footText(p), box: await readBox(p)});
            await S.snap('after-timer');
            await openWizard(S, D.id); o.boxAfterReload = await readBox(p);
            return o;
        });
    });

    // ================================================================== quiet
    await part('quiet', async ({sess, step}) => {
        const C = await newContext('u');
        const D = await seed(C, 'u', {submitted: false, citationsRaw: 'Seed line 2019'});
        const S = await sess(`${C.t}au`, C); const p = S.page;
        await step('quiet', async () => {
            await openWizard(S, D.id); const t0 = await p.evaluate(() => performance.timeOrigin); await sleep(Math.max(0, t0 + 66_000 - Date.now()));
            const o = {footer: await footText(p)}; const start = Date.now();
            await box(p).click(); await p.keyboard.press('Control+End'); await p.keyboard.press('Enter'); await p.keyboard.type('Quiet line typed slowly 2020', {delay: 120});
            o.typedForMs = Date.now() - start; await sleep(4000);
            o.saves = S.writes.map((w) => ({afterMs: w.at - start, sent: w.sent.slice(0, 200)})); o.footerAfter = await footText(p); o.box = await readBox(p); await S.snap('after-quiet');
            await p.goto(S.url('/dashboard/mySubmissions')); await idle(p); await openWizard(S, D.id); o.boxOnFreshOpen = await readBox(p); return o;
        });
    });

    // =============================================================== assigned
    await part('assigned', async ({sess, step}) => {
        const C = await newContext('d', {users: [['se', ['sectionEditor'], 'Sid']]});
        const D = await seed(C, 'd', {submitted: false, citationsRaw: ['Alpha study 2020'], participants: [{username: `${C.t}se`, role: 'sectionEditor'}]});
        await step('sectionEditor', async () => {
            const S = await sess(`${C.t}se`, C); const p = S.page; const o = {status: await openWizard(S, D.id), url: rel(p.url()), box: await box(p).count()}; await S.snap('assigned-editor');
            if (o.box) { await append(p, 'Typed by se 2024'); await goOn(p, 'Upload Files'); o.writes = S.since(0); } return o;
        });
        await step('manager', async () => {
            const S = await sess(`${C.t}mg`, C); const p = S.page; await p.goto(S.url('/dashboard/editorial?currentViewId=active')); await idle(p); await sleep(800);
            const row = p.getByRole('row').filter({hasText: D.title}).first(); const o = {row: flat(await row.innerText()), buttons: await row.getByRole('button').allInnerTexts()}; await S.snap('manager-active');
            await row.getByRole('button').last().click(); await sleep(2500); await idle(p); o.at = rel(p.url()); o.box = await box(p).count(); if (o.box) o.value = await readBox(p); await S.snap('manager-opened'); return o;
        });
    });

    // ==================================================================== req
    await part('req', async ({sess, step}) => {
        const C = await newContext('q', {metadata: {citations: 'require'}});
        const D = await seed(C, 'q', {submitted: false});
        const S = await sess(`${C.t}au`, C); const p = S.page;
        const cdp = await p.context().newCDPSession(p);
        const ax = async () => {
            const {root} = await cdp.send('DOM.getDocument', {depth: 0});
            const {nodeId} = await cdp.send('DOM.querySelector', {nodeId: root.nodeId, selector: 'main textarea[name="citationsRaw"]'});
            const {nodes} = await cdp.send('Accessibility.getPartialAXTree', {nodeId, fetchRelatives: false});
            const n = nodes[0];
            return {role: n.role && n.role.value, name: n.name && n.name.value, description: n.description ? n.description.value : null, props: Object.fromEntries((n.properties || []).filter((x) => /invalid|required|describedby|errormessage/.test(x.name)).map((x) => [x.name, x.value.value || (x.value.relatedNodes || []).map((y) => y.idref)]))};
        };
        const footer = () => p.evaluate(() => {
            const vis = (x) => x.getClientRects().length > 0 && getComputedStyle(x).visibility !== 'hidden';
            return [...document.querySelectorAll('main .pkpFormErrors')].filter((e) => e.closest('form').querySelector('[name="citationsRaw"]') || vis(e)).map((e) => ({
                form: e.closest('form').id || null, visible: vis(e), hiddenBy: (() => { for (let x = e; x; x = x.parentElement) if (getComputedStyle(x).display === 'none') return x.className; return null; })(),
                text: e.innerText.replace(/\s+/g, ' ').trim(), textContent: e.textContent.replace(/\s+/g, ' ').trim(), buttons: [...e.querySelectorAll('button')].map((b) => ({text: b.textContent.trim(), visible: vis(b), w: b.getBoundingClientRect().width})),
            }));
        });
        await step('details', async () => { await openWizard(S, D.id); const o = {...(await boxFacts(p)), ax: await ax(), foot: await footer()}; await S.snap('details'); return o; });
        await step('review', async () => {
            await goOn(p, 'Review', false); const t0 = Date.now(); const seen = [];
            for (let i = 0; i < 60; i++) { const r = await review(p); const k = JSON.stringify([r.checking, r.submit, r.references.map((x) => x.text)]); if (!seen.length || seen[seen.length - 1][1] !== k) seen.push([Date.now() - t0, k]); if (!r.checking && i > 8) break; await sleep(120); }
            await settleStep(p); await S.snap('review-empty');
            return {seen, review: await review(p)};
        });
        await step('back', async () => {
            await rail(p, 'Details'); await S.snap('details-refused');
            await loc(p, 'Wizard, "Details" refused: "Jump to next error"', p.locator('main').getByRole('button', {name: 'Jump to next error'}));
            return {...(await boxFacts(p)), ax: await ax(), foot: await footer(), aria: flat(await p.locator('main').ariaSnapshot(), 3500)};
        });
        await step('jump', async () => {
            const o = [];
            await p.setViewportSize({width: 1280, height: 420});
            const form = p.locator('main form').filter({has: box(p)});
            const press = async (what, btn, how) => {
                if (!(await btn.count())) { o.push({what, how, count: 0}); return; }
                await box(p).evaluate((e) => e.blur());
                const pre = {};
                if (how === 'mouse') { if (!(await btn.isVisible())) { o.push({what, how, visible: false}); return; } await btn.evaluate((e) => e.scrollIntoView({block: 'end'})); pre.boxInView = await inView(); await btn.click({timeout: 5000}); }
                else { await btn.focus({timeout: 5000}).catch((e) => { pre.focusError = flat(e.message, 120); }); await btn.evaluate((e) => e.scrollIntoView({block: 'end'})).catch(() => {}); pre.focused = await active(); pre.boxInView = await inView(); await p.keyboard.press(how, {delay: 100}); }
                await sleep(1500);
                o.push({what, how, pre, focus: await active(), boxInView: await inView()});
            };
            const active = () => p.evaluate(() => { const a = document.activeElement; return `${a.tagName} ${(a.getAttribute('name') || a.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80)}`; });
            const inView = () => box(p).evaluate((e) => { const r = e.getBoundingClientRect(); return {top: Math.round(r.top), bottom: Math.round(r.bottom), h: innerHeight, some: r.bottom > 0 && r.top < innerHeight}; });
            const jump = form.getByRole('button', {name: 'Jump to next error', exact: true}), go = form.getByRole('button', {name: /^Go to References/});
            for (const how of ['mouse', 'Enter', 'Space']) await press('Jump to next error', jump, how);
            for (const how of ['Enter', 'Space']) await press('Go to References', go, how);
            await S.snap('after-jumps');
            await p.setViewportSize({width: 1280, height: 900});
            return o;
        });
        await step('spaces', async () => { await box(p).fill('   \n  '); await rail(p, 'Review'); await S.snap('review-spaces'); const o = {review: await review(p)}; await rail(p, 'Details'); o.details = await boxFacts(p); return o; });
        await step('filled', async () => {
            await box(p).click(); await p.keyboard.press('Control+A'); await p.keyboard.type('Alpha study 2020'); await sleep(500);
            const o = {whileTyping: {...(await boxFacts(p)), foot: await footer()}}; await S.snap('details-typed');
            await rail(p, 'Review'); o.review = await review(p); await S.snap('review-filled');
            await rail(p, 'Details'); o.detailsAfter = await boxFacts(p); await rail(p, 'Review');
            o.submit = await submitNow(S, 'submit'); return o;
        });
        // The same foot on another form: "Make a Submission" pressed empty.
        await step('startForm', async () => {
            await p.goto(S.url('/submission')); await idle(p); await sleep(800);
            await p.getByRole('button', {name: 'Begin Submission'}).click(); await sleep(1500);
            const o = {foot: await footer(), invalid: await p.locator('main [aria-invalid="1"], main [aria-invalid="true"]').evaluateAll((els) => els.map((e) => ({name: e.name || e.id, tag: e.tagName, describedby: (e.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean)}))),
                errors: await p.locator('main .pkpFieldError').evaluateAll((els) => els.map((e) => ({id: e.id, text: e.innerText.trim()})))};
            await S.snap('start-refused');
            const act = () => p.evaluate(() => { const a = document.activeElement; return `${a.tagName} ${(a.getAttribute('name') || a.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80)}`; });
            const j = p.getByRole('button', {name: 'Jump to next error', exact: true}); if (await j.count()) { await j.click(); await sleep(1500); o.jumpMouse = await act(); }
            const g = p.getByRole('button', {name: /^Go to /}).first(); if (await g.count()) { o.goName = flat(await g.innerText()); await g.focus(); await p.keyboard.press('Space', {delay: 100}); await sleep(1500); o.goSpace = await act(); }
            return o;
        });
    });

    // ================================================================== langs
    await part('langs', async ({sess, step}) => {
        const L = ['en', 'fr_CA'];
        const C = await newContext('l', {context: {primaryLocale: 'en', supportedLocales: L, supportedSubmissionLocales: L, supportedFormLocales: L}});
        for (const l of L) {
            await step(l, async () => {
                const D = await seed(C, `l${l.slice(0, 2)}`, {submitted: false, locale: l, citationsRaw: ['Alpha study 2020']});
                const S = await sess(`${C.t}au`, C); const p = S.page;
                await openWizard(S, D.id); const o = {details: await boxFacts(p)}; await S.snap(`${l}-details`);
                await goOn(p, 'Review'); o.review = await review(p); await S.snap(`${l}-review`); return o;
            });
        }
    });

    // =================================================================== gate
    await part('gate', async ({sess, step}) => {
        for (const word of ['off', 'enable']) {
            await step(word, async () => {
                const C = await newContext(`g${word[0]}`, {metadata: {citations: word}});
                const D = await seed(C, 'g', {submitted: false, citationsRaw: ['Alpha study 2020']});
                const S = await sess(`${C.t}au`, C); const p = S.page;
                await openWizard(S, D.id); const o = {box: await box(p).count(), fields: await p.locator('.pkpStep:visible .pkpFormFieldLabel').allInnerTexts()}; await S.snap(`${word}-details`);
                await goOn(p, 'Review'); o.review = await review(p); await S.snap(`${word}-review`); return o;
            });
        }
        const C = await newContext('gw', {users: [['se', ['sectionEditor'], 'Sid'], ['a2', ['author'], 'Otto'], ['rd', ['reader'], 'Rea']]});
        const D = await seed(C, 'gw', {submitted: false, citationsRaw: ['Alpha study 2020']});
        for (const u of ['au', 'mg', 'se', 'a2', 'rd', 'admin']) {
            await step(`who-${u}`, async () => {
                const S = await sess(u === 'admin' ? 'admin' : `${C.t}${u}`, C); const p = S.page;
                const o = {status: await openWizard(S, D.id), url: rel(p.url()), h1: flat(await p.locator('h1').first().innerText().catch(() => null)), box: await box(p).count()};
                if (o.box) o.enabled = await box(p).isEditable();
                await S.snap(`who-${u}`);
                if (['mg', 'admin'].includes(u)) {
                    await append(p, `Typed by ${u} 2024`); const m = S.writes.length; await goOn(p, 'Upload Files'); o.writes = S.since(m);
                    await p.goto(S.url('/dashboard/editorial')); await idle(p); o.views = (await p.locator('nav a:visible').allInnerTexts()).map((x) => flat(x, 60));
                    const inc = p.locator('nav a:visible').filter({hasText: /Incomplete/i}).first();
                    if (await inc.count()) { await inc.click(); await idle(p); await sleep(800); const row = p.getByRole('row').filter({hasText: D.title}).first(); o.row = (await row.count()) ? {text: flat(await row.innerText()), buttons: await row.getByRole('button').allInnerTexts()} : null; await S.snap(`who-${u}-incomplete`); }
                }
                o.text = flat(await p.locator('main, body').first().innerText().catch(() => null), 250); return o;
            });
        }
    });

    // =================================================================== land
    await part('land', async ({sess, step}) => {
        const C = await newContext('p');
        const [PA, PN, PL, PH] = [await seed(C, 'pa', {published: true, citationsRaw: ['Zulu report 2019', 'Alpha study 2020 https://example.org/alpha']}), await seed(C, 'pn', {published: true}),
            await seed(C, 'pl', {published: true, citationsRaw: LINKS}), await seed(C, 'ph', {published: true, citationsRaw: HTML})];
        const S = await sess(null, C); const p = S.page;
        const hits = [];
        await p.context().route(/example\.org|exämple|xn--|doi\.org|^http:\/\/localhost\/page/, (r) => { hits.push(r.request().url()); return r.fulfill({status: 200, contentType: 'text/html', body: '<h1>Stub</h1>'}); });
        await step('two', () => readLanding(S, PA.id, 'two-references'));
        await step('none', () => readLanding(S, PN.id, 'no-references'));
        await step('links', () => readLanding(S, PL.id, 'links'));
        await step('html', () => readLanding(S, PH.id, 'html'));
        await step('press', async () => {
            const o = [];
            for (const t of ["kilo's-page", 'a"b', 'f8)', 'kilo']) {
                await readLanding(S, PL.id); const a = p.locator('.references a').filter({hasText: t}).first(); const n = p.context().pages().length; const h = hits.length;
                await a.click(); await sleep(1200); o.push({link: t, sameTab: p.context().pages().length === n, at: p.url(), asked: hits.slice(h)});
            }
            // the two HTML links whose tag does not open with href, pressed
            for (const t of ['three', 'six']) {
                await readLanding(S, PH.id); const a = p.locator('.references a').filter({hasText: t}).first(); const n = p.context().pages().length; const h = hits.length;
                await a.click().catch((e) => o.push({link: t, error: flat(e.message, 150)})); await sleep(1500); const ps = p.context().pages(); o.push({link: t, text: await a.innerText({timeout: 2000}).catch(() => null), sameTab: ps.length === n, at: rel(ps[ps.length - 1].url()), asked: hits.slice(h)});
                while (p.context().pages().length > 1) await p.context().pages().pop().close();
            }
            await loc(p, 'Published page: the "References" block', p.locator('.references')); return o;
        });
        for (const u of ['au', 'mg']) await step(`as-${u}`, async () => { const R = await sess(`${C.t}${u}`, C); return (await readLanding(R, PA.id, `two-as-${u}`)).blockText; });
    });

    // ================================================================ landset
    await part('landset', async ({sess, step}) => {
        const C = await newContext('s');
        const P = await seed(C, 's', {published: true, citationsRaw: ['Zulu report 2019', 'Alpha study 2020 https://example.org/alpha']});
        const M = await sess(`${C.t}mg`, C); const R = await sess(null, C);
        const texts = async (n) => { const l = await readLanding(R, P.id, n); return l.paragraphs && l.paragraphs.map((x) => x.text); };
        await step('before', () => texts('before'));
        await step('add', async () => { await openRefs(M, P.id); const o = await saveRefs(M, 'Zulu report 2019\nAlpha study 2020 https://example.org/alpha\nMike added 2022'); await M.snap('added'); o.landing = await texts('after-add'); return o; });
        await step('off', async () => { const o = {set: await setReferences(M, false)}; await M.snap('setting-off'); o.landing = await texts('setting-off'); o.entry = await openPage(M, P.id, 'References'); await M.snap('workflow-off'); return o; });
        await step('on', async () => { const o = {set: await setReferences(M, true)}; await openRefs(M, P.id); o.box = await wfBox(M.page).inputValue(); o.landing = await texts('setting-on'); return o; });
        await step('html', async () => { const o = await saveRefs(M, HTML.join('\n')); o.asTyped = o.box === HTML.join('\n'); await M.snap('html-saved'); await openRefs(M, P.id); o.afterReload = await wfBox(M.page).inputValue() === HTML.join('\n'); o.landing = await texts('html'); return o; });
        await step('emptied', async () => { const o = await saveRefs(M, ''); const l = await readLanding(R, P.id, 'emptied'); return {...o, headings: l.headings, mention: l.anyMention}; });
    });

    // ==================================================================== rev
    await part('rev', async ({sess, step}) => {
        const {ReviewWizardPage} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/pages/ReviewerPages.js'));
        const REF = 'Alphareference study 2020';
        for (const mode of ['anonymous', 'doubleAnonymous', 'open', ...(isOMP ? ['internal'] : [])]) { // internal: an Internal Reviewer in a press's internal round
            await step(mode, async () => {
                const inner = mode === 'internal'; const RV = [inner ? 'internalReviewer' : 'externalReviewer'];
                const C = await newContext(`r${mode[0]}`, {users: [['r1', RV, 'Rolf'], ['r2', RV, 'Rita']], review: {defaultReviewMode: inner ? 'anonymous' : mode}});
                const D = await seed(C, 'r', {citationsRaw: [REF], decisions: [inner ? 'sendInternalReview' : 'sendExternalReview'], reviewRounds: [{reviewers: [{username: `${C.t}r1`, status: 'invited'}, {username: `${C.t}r2`, status: 'completed'}]}]});
                const S = await sess(`${C.t}r1`, C); const p = S.page; const W = new ReviewWizardPage(p, C.ctx); const o = {};
                const look = async (k) => { const s = await S.snap(`${mode}-${k}`); const t = `${s.text.main}\n${s.text.dialog || ''}`; o[k] = {url: rel(p.url()), references: /references?/i.test(t.replace(/Alphareference/g, '')), text: t.includes('Alphareference'), html: (await p.content()).includes('Alphareference'), shows: flat(s.text.dialog || s.text.main, 700)}; };
                await p.goto(S.url(`/reviewer/submission/${D.id}`)); await idle(p); await W.expectStep(1); await look('step1');
                const d = await W.openSubmissionDetails(); await idle(p); await sleep(400); await look('window');
                o.windowHeadings = await d.locator('h1,h2,h3,h4,label,legend').allInnerTexts();
                await W.closeDialog(d); await W.accept(); await look('step2'); await W.continueFrom(2); await look('step3');
                await W.selectStep(1); o.linkAfterAccept = await W.viewAllDetailsLink.count(); if (o.linkAfterAccept) { await W.openSubmissionDetails(); await idle(p); await look('window-accepted'); }
                const S2 = await sess(`${C.t}r2`, C); await S2.page.goto(S2.url(`/reviewer/submission/${D.id}`)); await idle(S2.page); await sleep(1500);
                const s2 = await S2.snap(`${mode}-completed`); o.completed = {text: s2.text.main.includes('Alphareference'), shows: flat(s2.text.main, 300)};
                return o;
            });
        }
    });

    // ==================================================================== xml
    await part('xml', async ({sess, step}) => {
        const {NativeXmlPage} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/pages/ImportExportPages.js'));
        const labels = {ojs: {exportTab: 'Export Articles', exportButton: 'Export Articles', importResults: 'Import Results'}, omp: {exportTab: 'Export', exportButton: 'Export Submissions', importResults: 'Results'}, ops: {exportTab: 'Export Preprints', exportButton: 'Export Preprints', importResults: 'Import Results'}}[A];
        const REFS = ['Alpha study 2020', 'Beta trial 2021 https://doi.org/10.1234/efgh', '<em>Nature</em> & more 5'];
        const C = await newContext('x'); const P = await seed(C, 'x', {published: true, citationsRaw: REFS});
        const M = await sess(`${C.t}mg`, C); const N = new NativeXmlPage(M.page, C.ctx, labels); let xml = null;
        await step('export', async () => { xml = await N.exportXml(P.title); fs.writeFileSync(outFile('native.xml'), xml); await M.snap('exported'); return {citations: (xml.match(/<citations>[\s\S]*?<\/citations>/g) || [])}; });
        await step('import', async () => {
            const panel = await N.importXml(xml, [P.title]).catch(async (e) => { await M.snap('import-refused'); throw e; });
            const t = flat(await panel.innerText(), 600); await M.snap('imported'); const id = Number((t.match(/"(\d+)" - "/) || [])[1]);
            await openRefs(M, id); await M.snap('imported-references'); return {results: t, id, was: P.id, box: await wfBox(M.page).inputValue()};
        });
        await step('meta', async () => (await readLanding(await sess(null, C), P.id, 'landing')).meta);
    });

    // =================================================================== jats
    await part('jats', async ({sess, step}) => {
        const C = await newContext('j', {onlineIssn: '0378-5955', publisherInstitution: 'K2 Publisher'}); const REFS = ['Alpha study 2020', 'Beta trial 2021 https://doi.org/10.1234/efgh', '<em>Nature</em> & more 5'];
        const P = await seed(C, 'j', {published: true, citationsRaw: REFS}); const N = await seed(C, 'jn', {published: true});
        const M = await sess(`${C.t}mg`, C); const p = M.page;
        for (const [k, it] of [['jats', P], ['jatsNone', N]]) {
            await step(k, async () => {
                const got = p.waitForResponse((r) => /\/publications\/\d+\/jats/.test(r.url()) && r.request().method() === 'GET', {timeout: 60_000});
                const ok = await openPage(M, it.id, 'JATS XML').catch(() => null); const j = await (await got).json(); await idle(p); await sleep(800); await M.snap(k);
                const x = j.jatsContent || ''; return {ok, keys: Object.keys(j), length: x.length, refList: (x.match(/<ref-list>[\s\S]*?<\/ref-list>/) || [null])[0], onScreen: flat(await wf(p).innerText(), 6000).includes('Alpha study 2020')};
            });
        }
        for (const [k, it] of [['pubmed', P], ['pubmedNone', N]]) {
            await step(k, async () => {
                await p.goto('about:blank'); await p.goto(M.url('/management/importexport/plugin/PubMedExportPlugin')); await idle(p);
                await p.getByRole('tab').getByRole('link', {name: /^Export Articles$/}).click(); await idle(p);
                await p.locator('#exportSubmissions-tab').getByRole('checkbox', {name: it.title}).check(); await M.snap(k);
                const dl = p.waitForEvent('download', {timeout: T}).catch(() => null);
                await p.locator('#exportSubmissions-tab').getByRole('button', {name: 'Export Articles', exact: true}).click();
                const d = await dl; if (!d) { await idle(p); await M.snap(`${k}-no-download`); return {download: false, url: rel(p.url()), text: flat(await p.locator('body').innerText().catch(() => null))}; }
                const x = fs.readFileSync(await d.path(), 'utf8'); return {name: d.suggestedFilename(), length: x.length, references: (x.match(/<ReferenceList>[\s\S]*?<\/ReferenceList>/) || [null])[0], head: flat(x, 300)};
            });
        }
    });

    // ==================================================================== doi
    await part('doi', async ({sess, step}) => {
        const REFS = ['Alphareference study 2020', 'Betareference trial 2021 https://doi.org/10.1234/efgh'];
        const agencies = isOPS ? ['crossref'] : ['crossref', 'datacite'];
        for (const ag of agencies) {
            await step(ag, async () => {
                const settings = ag === 'crossref' ? {depositorName: 'Dep Ositor', depositorEmail: 'depositor@mail.test'} : {username: 'K2.TEST', password: 'k2pass'};
                const C = await newContext(`d${ag[0]}`, {enableDois: true, doiPrefix: '10.1234', enabledDoiTypes: ['publication'], doiCreationTime: 'publication', plugins: {[`${ag}plugin`]: {enabled: true, settings}}, registrationAgency: `${ag}plugin`,
                    ...(isOJS ? {publisherInstitution: 'K2 Publisher', onlineIssn: '0378-5955'} : {})});
                const P = await seed(C, 'd', {published: true, citationsRaw: REFS}); const M = await sess(`${C.t}mg`, C); const p = M.page; const o = {id: P.id};
                await p.goto(M.url('/dois')); await idle(p); await sleep(800);
                const row = p.locator('.listPanel__item').filter({hasText: P.title}).first(); await row.waitFor({timeout: T}); o.row = flat(await row.innerText(), 300);
                await row.locator('input[type="checkbox"]').first().check(); await p.getByRole('button', {name: 'Bulk Actions'}).click(); await sleep(400); await M.snap(`${ag}-bulk`);
                o.offers = (await p.locator('.pkpDropdown__action:visible').allInnerTexts()).map((x) => x.trim());
                await p.locator('.pkpDropdown__action:visible').filter({hasText: /^\s*Export DOIs\s*$/}).click(); const d = p.getByRole('dialog').last(); await d.waitFor(); await M.snap(`${ag}-export-window`);
                const dl = p.waitForEvent('download', {timeout: 20_000}).catch(() => null); const m = M.writes.length;
                await d.getByRole('button', {name: 'Export DOIs', exact: true}).click(); await sleep(1500); await idle(p); await M.snap(`${ag}-after-export`);
                o.writes = M.since(m); const f = await dl;
                if (f) { const x = fs.readFileSync(await f.path(), 'utf8'); o.file = {name: f.suggestedFilename(), length: x.length, alpha: x.includes('Alphareference'), beta: x.includes('10.1234/efgh'), title: x.includes(P.title)}; }
                const root = path.resolve(REPO, app.root); const cfg = path.isAbsolute(app.configFile) ? app.configFile : path.resolve(REPO, app.configFile);
                try {
                    const x = execFileSync('php', [path.join(__dirname, 'doi-xml.php'), root, C.ctx, String(P.id)], {env: {...process.env, PKP_CONFIG_FILE: cfg}, encoding: 'utf8', timeout: 120_000, cwd: root});
                    fs.writeFileSync(outFile(`${ag}-registration.xml`), x); o.xml = {length: x.length, title: x.includes(P.title), alpha: x.includes('Alphareference'), beta: x.includes('10.1234/efgh'), citationElements: (x.match(/<[a-z_:]*(citation|reference|relatedIdentifier)[^>]*>/gi) || []), head: flat(x, 300)};
                } catch (e) { o.xml = {error: flat(`${e.message} ${e.stdout || ''}`, 600)}; }
                return o;
            });
        }
    });
    void note;
});
