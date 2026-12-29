// U32 "Copyediting stage" on stable-3_5_0: claim check chunk K4, the two decisions of the stage, where they land, their emails
// and log lines, and the stage once the submission has moved on, is scheduled or published. Spec:
// lines/stable-3_5_0/docs/specs/U32-copyediting-stage.md: Rules 8, 9 (9a, 9b), 10 (10a); Side effects "On "Send To Production""
// and "On "Cancel Copyediting""; register A1, OMP1, the retired A12 and A13; notes td11 to td16.
//
// Run (the version's fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U32-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U32-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 [PART=seed,stp] \
//       bin/app-lock.sh shared <app> -- node bin/probe.js <ojs|omp|ops> \
//       lines/stable-3_5_0/shared/playwright/checks/U32-stable-3_5_0/K4/k4.js
//   then PROBE_RUN=s2 (an independent run: `seed` makes its own scratch journal or press; `publicknowledge` is not touched).
//
// PART (comma list, default all, in this order; every part after `seed` reads outFile('state-<app>.json') of the same PROBE_RUN,
// and each is driven once per seed, since each decides on its own submissions; `off` needs `stp`, `again` needs `cancel`):
//   seed    the scratch context, its accounts and submissions
//   stp     td11: "Send To Production" with one file in each list and the email (PA), with the email skipped and the ticks turned
//           round (PB), with no file, a notice standing, the page's "Cancel" tried first (PC), with no Author on the submission (PN)
//   off     td15: the "Copyediting" entry of PA in Production, from the menu and loaded, as every role; a discussion on each stage
//   cancel  td12, td14: "Cancel Copyediting" after review with the email (BA), never reviewed (BB), with no Author (BN); every role's
//           "Copyediting" entry after it
//   again   td14: BA accepted again with a new revision, BB with "Accept and Skip Review" again: the rows of both lists
//   round   td13: the landing and the round's box for each kind of round (BC to BR; on a press I1, I2, I3)
//   pub     td16: published from Copyediting on the screens, both decisions (P1); scheduled, "Send To Production" (S1), "Cancel
//           Copyediting" (S2)
//   issue   OJS alone, after `pub`: the future issue published on the Issues page, then S1 (in Production) and S2 (back in review) in the
//           workflow and on the article's public page
//   ops     OPS alone: the workflow menu and the typed Copyediting address (the control)
//
// Outputs in .reports/<feature>/<agent>/: facts-<part>-<run>-<app>.json (every read by step), <label>-<run>-<app>.json and .png
// (screen()), the kit's run record. No assertions; a step that stopped has a "FAILED …" key in its facts. No other script is needed;
// the discussion helper is ../../U37-stable-3_5_0/W1/lib.js.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag, outFile} = require('../../../probe');
const L = require('../../U37-stable-3_5_0/W1/lib.js');

const LINE = path.resolve(__dirname, '../../../../..');
const PDF = fs.readFileSync(path.join(LINE, '../../apps/ojs/playwright/fixtures/files/article.pdf'));
const payload = (name) => ({name, mimeType: 'application/pdf', buffer: PDF});
const ALL = ['seed', 'stp', 'off', 'cancel', 'again', 'round', 'pub', 'issue', 'ops'];
const PARTS = process.env.PART && process.env.PART !== 'all' ? process.env.PART.split(',') : ALL;
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const DRAFT = 'Draft Files', COPY = 'Copyedited Files', STP = 'Send To Production', CC = 'Cancel Copyediting';
const FUTURE = '2031-05-04';

forEachApp(async (app) => {
    const isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const on = (p) => PARTS.includes(p) && (isOPS ? ['seed', 'ops'].includes(p) : p !== 'ops' && (p !== 'issue' || !isOMP));
    const stateFile = outFile(`state-${app.name}.json`);
    let S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;
    const {UploadWizard, WIZARD_STEPS} = require(`${LINE}/shared/playwright/pages/SubmissionFilesPages.js`);
    const {ParticipantsPanel} = require(`${LINE}/shared/playwright/pages/StageParticipantsPages.js`);
    const genre = isOMP ? 'Book Manuscript' : 'Article Text';

    let facts = {}, partName = '';
    const fact = (k, v) => { facts[k] = v; record(`facts-${partName}`, facts); console.log(`[${app.name} ${partName}] ${k}: ${JSON.stringify(v).slice(0, 500)}`); };
    let current = null;
    async function step(name, fn) { try { await fn(); } catch (e) { fact(`FAILED ${name}`, String(e.stack || e).slice(0, 900)); if (current) await shot(current, `FAILED-${partName}-${name.replace(/\W+/g, '-')}`).catch(() => {}); } }
    async function part(name, fn) {
        if (!on(name)) return;
        partName = name; facts = {};
        const b = await launch(app); listen(b.page); current = b.page;
        try { await fn(b.page); } catch (e) { fact('FAILED part', String(e.stack || e).slice(0, 900)); } finally { current = null; await b.close(); }
    }
    let asked = [];
    const listen = (page) => page.on('dialog', (d) => { asked.push(`${d.type()}: ${d.message()}`); (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); });
    const asks = () => { const a = asked; asked = []; return a; };
    const snap = async (page, label) => { const s = await screen(page); record(label, s); await shot(page, label).catch(() => {}); return s; };
    const url = (p) => app.url(`/index.php/${S.path}${p}`);
    const ed = (id, key) => url(`/dashboard/editorial?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`);
    const mine = (id, key) => url(`/dashboard/mySubmissions?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`);
    const mail = (k) => `${S.users[k]}@mail.test`;
    const as = async (page, k) => { if (page.signedAs === k) return; await signIn(page, k === 'admin' ? 'admin' : S.users[k], {contextPath: S.path}); await idle(page); page.signedAs = k; };
    const settle = async (page, ms = 600) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    const panel = (page) => page.locator('[role="dialog"]').filter({has: page.locator('[data-cy="sidemodal-header"]')}).first();
    const region = (page, n) => panel(page).locator(`[data-cy="workflow-${n}"]`);
    const topDialog = (page) => page.locator('[role="dialog"]:visible').last();

    // The open workflow as data (CSS alone: a closed older window hides what is behind it from role queries).
    const read = (page) => page.evaluate(() => {
        const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const t = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
        const box = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
        const prim = [...document.querySelectorAll('[data-cy="workflow-primary-items"]')].filter(vis)[0];
        const head = document.querySelector('[data-cy="sidemodal-header"]');
        const root = head ? head.closest('[role=dialog]') : null;
        const out = {key: new URLSearchParams(location.search).get('workflowMenuKey'), title: root ? t([...root.querySelectorAll('h2')].filter(vis).find((h) => /:/.test(h.innerText))) : null};
        const bubble = head && head.querySelector('span[class*="bg-stage-"]');
        out.bubble = bubble && bubble.nextElementSibling ? t(bubble.nextElementSibling) : null;
        out.headings = []; out.boxes = {}; out.lists = {};
        for (const c of prim ? [...prim.children].filter(vis) : []) {
            const h = t([...c.querySelectorAll('h2,h3,h4')].filter(vis)[0]);
            if (!h) continue;
            out.headings.push(h);
            const table = c.querySelector('table');
            if (!table) { out.boxes[h] = t([...c.querySelectorAll('p')].filter(vis)[0]) || t(c); out.boxAt = {...(out.boxAt || {}), [h]: box(c)}; continue; }
            out.lists[h] = {above: [...c.querySelectorAll('button, a')].filter(vis).filter((b) => !table.contains(b)).map((b) => t(b) || b.getAttribute('aria-label')).filter(Boolean),
                rows: [...table.querySelectorAll('tbody tr')].filter(vis).map((r) => t(r).replace(/\d{4}-\d\d-\d\d/g, '')).filter(Boolean)};
        }
        const act = document.querySelector('[data-cy="workflow-action-items"]'), sec = document.querySelector('[data-cy="workflow-secondary-items"]');
        out.actions = act ? [...act.querySelectorAll('button, a')].filter(vis).map(t) : [];
        out.participantsAt = vis(sec) && /participants/i.test(sec.innerText) ? box(sec) : null;
        out.selected = root ? [...root.querySelectorAll('nav a')].filter((a) => /bg-selection-dark/.test(a.className)).map(t) : null;
        out.dialogs = [...document.querySelectorAll('[role=dialog]')].filter(vis).filter((d) => d !== root).map((d) => t(d).slice(0, 400));
        if (!root) out.page = t(document.querySelector('main') || document.body).slice(0, 400);
        return out;
    });
    const ready = async (page) => { await page.locator('[data-cy="workflow-primary-items"], [role="dialog"] button:has-text("OK")').first().waitFor({timeout: 30000}).catch(() => {}); await settle(page); };
    async function press(page, entry, label) {
        const e = panel(page).locator('nav a').filter({hasText: new RegExp(`^\\s*${entry}\\s*$`)}).first();
        if (!(await e.isVisible().catch(() => false))) return {missing: entry};
        await e.click(); await settle(page); if (label) await snap(page, label); return read(page);
    }
    async function open(page, address, label) { await page.goto(address); await idle(page); await ready(page); if (label) await snap(page, label); return read(page); }
    async function reload(page, label) { await page.reload(); await ready(page); if (label) await snap(page, label); return read(page); }
    const files = (r) => ({draft: r.lists[DRAFT] && r.lists[DRAFT].rows, copyedited: r.lists[COPY] && r.lists[COPY].rows});
    const roundKey = (s, stage) => { const r = s.rounds.filter((x) => !stage || x.stageId === stage).pop(); return r && `workflow_${r.stageId}_${r.id}`; };

    // ---- files: the "Upload/Select Files" window, "Upload File", "OK"; the round's "Revisions Uploaded" › "Upload"
    const wrap = (page, list) => panel(page).locator('div').filter({has: page.locator('h3').filter({hasText: new RegExp(`^\\s*${list}\\s*$`)})}).filter({has: page.locator('table')}).last();
    async function wizard(page, title, name) {
        const w = new UploadWizard(page, title); await w.expectOpen();
        await w.chooseComponent(genre); await w.attach(payload(name), name);
        await w.continueTo(WIZARD_STEPS[1]); await w.continueTo(WIZARD_STEPS[2]); await w.complete(); await settle(page, 1000);
    }
    async function put(page, list, name) {
        await wrap(page, list).locator('button').filter({hasText: 'Upload/Select Files'}).click();
        const win = page.locator('[role="dialog"]:visible').filter({has: page.locator('input[name="allStages"]')}).last();
        await win.locator('input[name="allStages"]').waitFor({timeout: 30000}); await settle(page);
        await win.locator('a').filter({hasText: /^\s*Upload File\s*$/}).first().click();
        await wizard(page, list === DRAFT ? 'Upload File' : 'Upload Copyedited File', name);
        await win.getByRole('button', {name: 'OK', exact: true}).click();
        await page.locator('[role="dialog"]:visible input[name="allStages"]').first().waitFor({state: 'hidden', timeout: 20000}).catch(() => {}); await settle(page, 800);
    }
    async function putRevision(page, name) {
        await wrap(page, 'Revisions Uploaded').locator('button').filter({hasText: /^\s*Upload\s*$/}).click(); await settle(page);
        await wizard(page, flat(await page.locator('[role="dialog"]:visible h1').last().innerText()), name);
    }

    // ---- a decision's pages as data, and the walk
    const readPage = (page) => page.evaluate(() => {
        const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const t = (e) => (e ? (e.innerText || '').trim().replace(/\s+/g, ' ') : null);
        const main = document.querySelector('main') || document.body;
        const lists = {};
        for (const l of [...main.querySelectorAll('.listPanel')].filter(vis)) lists[t(l.querySelector('.listPanel__title, h2, h3')) || '?'] = [...l.querySelectorAll('li')].filter(vis).map((li) => { const b = li.querySelector('input[type=checkbox]'); return `${b ? (b.checked ? '[x] ' : '[ ] ') : ''}${t(li)}`; }).concat(l.querySelector('li') ? [] : [t(l)]);
        return {
            tab: document.title, heading: t(main.querySelector('h1')), description: t(main.querySelector('.app__pageDescription')),
            breadcrumb: [...document.querySelectorAll('.app__breadcrumbs li')].filter(vis).map(t),
            steps: [...main.querySelectorAll('.pkpSteps__step, [class*="pkpSteps__"] button')].filter(vis).map(t).filter((x, i, a) => x && a.indexOf(x) === i),
            stepHeads: [...main.querySelectorAll('.decision__stepHeader')].filter(vis).map(t), lists,
            to: [...main.querySelectorAll('.composer__recipients .pkpAutosuggest__selection, [class*="composer"] .pkpBadge')].filter(vis).map(t), subject: (main.querySelector('input[id*="subject"]') || {}).value || null,
            notes: [...main.querySelectorAll('.pkpNotification')].filter(vis).map(t),
            footer: [...main.querySelectorAll('.decision__footer button')].filter(vis).map(t),
        };
    });
    const pageReady = async (page) => { await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'hidden', timeout: 30000}).catch(() => {}); await settle(page); };
    const bodyText = (page) => page.evaluate(() => (window.tinymce ? window.tinymce.get().map((e) => e.getContent({format: 'text'}).replace(/\s+/g, ' ').trim()).filter(Boolean) : null));
    /** From a workflow page: press `button`, walk the pages, "Record Decision", then "View Submission Summary".
     *  `before(page, n, read)` acts on page n; `email`: 'send' | 'skip'. */
    async function decide(page, button, label, {email = 'skip', before, leave = true} = {}) {
        const out = {pages: []};
        const b = region(page, 'action-items').getByRole('button', {name: button, exact: true});
        await loc(page, `Copyediting: "${button}"`, b); await b.click();
        await page.waitForURL(/decision\/record/, {timeout: 60000}); await pageReady(page);
        const rec = page.getByRole('button', {name: 'Record Decision', exact: true});
        for (let i = 1; i <= 8; i++) {
            await pageReady(page); let r = await readPage(page); r.emailText = r.subject ? await bodyText(page) : undefined;
            await snap(page, `${label}-page${i}`);
            if (before) { const extra = await before(page, i, r); if (extra) { r = {...r, extra, then: (await readPage(page)).lists}; await snap(page, `${label}-page${i}-changed`); } }
            out.pages.push(r);
            const skip = page.getByRole('button', {name: 'Skip this email', exact: true});
            const last = await rec.isVisible().catch(() => false);
            if (email === 'skip' && await skip.isVisible().catch(() => false)) {
                await skip.click(); await settle(page);
                if (last) { out.afterSkip = await readPage(page); await snap(page, `${label}-skipped`); break; }
                continue;
            }
            if (last) break;
            await page.getByRole('button', {name: 'Continue', exact: true}).click(); await settle(page);
        }
        await rec.click(); await topDialog(page).waitFor({timeout: 60000}).catch(() => {}); await settle(page);
        const s = await snap(page, `${label}-recorded`);
        out.closing = {window: flat(await topDialog(page).innerText().catch(() => null), 500), notices: s.notices};
        if (!leave) return out;
        await topDialog(page).getByText('View Submission Summary').click();
        await page.locator('[data-cy="workflow-primary-items"]').first().waitFor({timeout: 60000}); await ready(page);
        await snap(page, `${label}-landed`); out.landed = await read(page);
        out.reloaded = await reload(page); out.sameAfterReload = JSON.stringify(out.landed) === JSON.stringify(out.reloaded); if (out.sameAfterReload) delete out.reloaded;
        return out;
    }
    const toggle = async (page, name, to) => page.locator('main li').filter({hasText: name}).locator('input[type="checkbox"]').first().setChecked(to, {force: true});

    // ---- mail and log
    async function mailOf(k, sub, subject) {
        try { const m = await app.mail.find({to: mail(k), contains: sub.title, timeoutMs: 25000, ...(subject ? {subject} : {})}); const f = await app.mail.fullMessage(m.ID); return {subject: f.Subject, from: f.From && f.From.Address, to: (f.To || []).map((x) => x.Address), text: flat(f.Text, 1500)}; } catch (e) { return {none: String(e.message).slice(0, 200)}; }
    }
    async function logLines(page, id, label) {
        await open(page, ed(id)); await panel(page).getByRole('button', {name: 'Activity Log', exact: true}).click();
        await topDialog(page).locator('table tbody tr td').first().waitFor({timeout: 30000}); await settle(page, 1000); await snap(page, label);
        const rows = await topDialog(page).locator('table tbody tr').evaluateAll((els) => els.map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.trim().replace(/\s+/g, ' ')).filter(Boolean).join(' | ')));
        return rows.filter((r) => /(production|copyediting) stage|sent back|Next steps/i.test(r)).map((r) => r.slice(0, 260));
    }

    // ================================================================================================ seed
    if (on('seed') && !S) {
        const t = tag('u32vk4');
        const P = [['mgr', 'Mira', 'Manager', ['manager']], ['ed', 'Edda', 'Editor', ['editor']], ['pe', 'Pat', 'Production', ['productionEditor']], ['se', 'Sid', 'Section', ['sectionEditor']], ['sr', 'Rex', 'Recommending', ['sectionEditor']],
            ['ce', 'Cora', 'Copyeditor', ['copyeditor']], ['au', 'Ava', 'Author', ['author']], ['au2', 'Abel', 'Coauthor', ['author']], ['r1', 'Rowan', 'Reviewer', ['externalReviewer']], ['r2', 'Rita', 'Referee', ['externalReviewer']],
            ...(isOMP ? [['ri', 'Ian', 'Internal', ['internalReviewer']]] : [])];
        const PP = isOPS ? P.filter(([k]) => ['mgr', 'au'].includes(k)) : P;
        const ctx = await app.api.createContext({tag: t, context: {name: `U32 K4 ${t}`, acronym: 'U32K4', contactName: 'K4 Contact', contactEmail: `${t}contact@mail.test`},
            users: PP.map(([k, givenName, familyName, roles]) => ({username: `${t}${k}`, givenName, familyName, roles})),
            ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {}), ...(!isOPS && !isOMP ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]} : {})});
        S = {tag: t, path: ctx.path || t, users: Object.fromEntries(PP.map(([k]) => [k, `${t}${k}`])), subs: {}};
        const u = S.users;
        const sub = async (k, title, spec) => {
            try { const r = await app.api.createSubmission({tag: `${t}${k.toLowerCase()}`, context: S.path, submitter: u.au, title: `${title} ${t}`, ...spec}); S.subs[k] = {id: r.submissionId, title: `${title} ${t}`, stageId: r.stageId, rounds: r.reviewRounds || []}; }
            catch (e) { S.subs[k] = {error: String(e.message).slice(0, 700)}; console.log(`[seed ${k} FAILED]`, S.subs[k].error); }
        };
        const p = (k, role, more) => ({username: u[k], role, ...more});
        if (isOPS) await sub('P', 'Preprint', {});
        else {
            const EXT = isOMP ? 'skipInternalReview' : 'sendExternalReview', viaReview = [EXT, 'accept'], skip = ['skipExternalReview'];
            const E = [p('ed', 'editor'), p('se', 'sectionEditor'), p('ce', 'copyeditor')];
            const rd = (...rs) => [{...(isOMP ? {stage: 'external'} : {}), reviewers: rs}];
            const rv = (k, status, more) => ({username: u[k], status, ...more});
            const conf = (k) => rv(k, 'completed', {confirmed: true});
            await sub('PA', 'To production', {decisions: viaReview, participants: [...E, p('pe', 'productionEditor'), p('au2', 'author')], tasks: [{title: 'Talk on Copyediting', creator: u.ed, participants: [u.ed, u.ce, u.au], stage: 'copyediting'}]});
            await sub('PB', 'Ticks turned round', {decisions: skip, participants: E});
            await sub('PC', 'No file', {decisions: viaReview, participants: E});
            await sub('PN', 'No author to production', {decisions: viaReview, participants: E});
            await sub('BA', 'Back after review', {decisions: viaReview, participants: E});
            await sub('BB', 'Back never reviewed', {decisions: skip, participants: E, files: [{file: 'article.pdf'}]});
            await sub('BN', 'No author back', {decisions: viaReview, participants: E});
            await sub('BC', 'Submitted not confirmed', {decisions: viaReview, participants: E, reviewRounds: rd(rv('r1', 'completed'))});
            await sub('BD', 'All confirmed', {decisions: viaReview, participants: E, reviewRounds: rd(conf('r1'), conf('r2'))});
            await sub('BE', 'Confirmed and invited', {decisions: viaReview, participants: E, reviewRounds: rd(conf('r1'), rv('r2', 'invited'))});
            await sub('BF', 'Two rounds', {decisions: [EXT, 'newExternalReviewRound', 'accept'], participants: E, reviewRounds: rd(conf('r1'))});
            await sub('BG', 'Accepted invitation', {decisions: viaReview, participants: E, reviewRounds: rd(rv('r1', 'accepted'))});
            await sub('BH', 'Round cancelled', {decisions: isOMP ? ['sendInternalReview', 'cancelInternalReviewRound', 'skipExternalReview'] : [EXT, 'cancelReviewRound', 'skipExternalReview'], participants: E});
            await sub('BK', 'All declined', {decisions: viaReview, participants: E, reviewRounds: rd(rv('r1', 'declined'))});
            await sub('BR', 'Confirmed, recommending editor', {decisions: viaReview, participants: [...E, p('sr', 'sectionEditor', {recommendOnly: true})], reviewRounds: rd(conf('r1'))});
            if (isOMP) {
                const int = [{stage: 'internal', reviewers: [conf('ri')]}];
                await sub('I1', 'Internal only', {decisions: ['sendInternalReview', 'acceptFromInternal'], participants: E, reviewRounds: int});
                await sub('I2', 'Internal then external', {decisions: ['sendInternalReview', 'sendExternalReview', 'accept'], participants: E, reviewRounds: [...int, ...rd(conf('r1'))]});
                await sub('I3', 'External cancelled', {decisions: ['sendInternalReview', 'sendExternalReview', 'cancelReviewRound', 'acceptFromInternal'], participants: E, reviewRounds: int});
            }
            for (const [k, n] of [['P1', 'Published'], ['S1', 'Scheduled to production'], ['S2', 'Scheduled back']]) await sub(k, n, {decisions: viaReview, participants: E, reviewRounds: rd(conf('r1'))});
        }
        fs.writeFileSync(stateFile, JSON.stringify(S, null, 2));
        console.log(`[seed ${app.name}]`, S.path, Object.entries(S.subs).map(([k, v]) => `${k}=${v.id || 'ERR'}@${v.stageId}`).join(' '));
    }
    if (!S) { console.log('no state: run PART=seed first under this PROBE_RUN'); return; }
    const sub = S.subs;

    // ================================================================================================ stp
    await part('stp', async (page) => {
        await step('PA', async () => {
            const A = sub.PA; await as(page, 'ed'); await open(page, ed(A.id, 'workflow_4')); await put(page, DRAFT, 'draft-a.pdf'); await open(page, ed(A.id, 'workflow_4')); await put(page, COPY, 'copyed-a.pdf');
            const o = {before: await open(page, ed(A.id, 'workflow_4'), 'stp-PA-before')};
            for (const e of ['Submission', 'Production']) o[`${e} entry before`] = await press(page, e, `stp-PA-before-${e}`);
            o['round before'] = await open(page, ed(A.id, roundKey(A, 3)), 'stp-PA-before-round');
            fact('PA before', o);
            await open(page, ed(A.id, 'workflow_4')); fact('PA "Send To Production", email sent', await decide(page, STP, 'stp-PA', {email: 'send'}));
            fact('PA the first Author\'s email', await mailOf('au', A)); fact('PA the second Author\'s email', await mailOf('au2', A));
            fact('PA the log', await logLines(page, A.id, 'stp-PA-log'));
            fact('PA the Copyediting lists after', files(await open(page, ed(A.id, 'workflow_4'))));
        });
        await step('PB', async () => {
            const B = sub.PB; await as(page, 'se'); await open(page, ed(B.id, 'workflow_4')); await put(page, DRAFT, 'draft-b.pdf'); await open(page, ed(B.id, 'workflow_4')); await put(page, COPY, 'copyed-b1.pdf'); await open(page, ed(B.id, 'workflow_4')); await put(page, COPY, 'copyed-b2.pdf');
            await open(page, ed(B.id, 'workflow_4'));
            fact('PB as Section Editor, email skipped, ticks turned round', await decide(page, STP, 'stp-PB', {before: async (pg, n, r) => {
                if (!Object.keys(r.lists).length) return null;
                await toggle(pg, 'copyed-b1.pdf', false); await toggle(pg, 'copyed-b2.pdf', false); await toggle(pg, 'draft-b.pdf', true); await settle(pg);
                await pg.getByRole('button', {name: 'Previous', exact: true}).click(); await pageReady(pg); const back = await readPage(pg);
                await pg.getByRole('button', {name: 'Continue', exact: true}).click(); await pageReady(pg);
                return {previous: {heading: back.heading, notes: back.notes, footer: back.footer}};
            }}));
            fact('PB the log', await logLines(page, B.id, 'stp-PB-log'));
            let none; try { await app.mail.expectNone({to: mail('au'), contains: B.title, afterControl: {to: mail('au'), contains: sub.PA.title}}); none = 'none, with PA\'s email found'; } catch (e) { none = String(e.message).slice(0, 300); }
            fact('PB the Author\'s email', none);
        });
        await step('PC', async () => {
            const C = sub.PC; await as(page, 'ed'); fact('PC as the assigned Editor before', await open(page, ed(C.id, 'workflow_4'), 'stp-PC-ed-before'));
            await as(page, 'mgr'); await open(page, ed(C.id, 'workflow_4')); const out = {};
            const start = async () => { await region(page, 'action-items').getByRole('button', {name: STP, exact: true}).click(); await page.waitForURL(/decision\/record/, {timeout: 60000}); await pageReady(page); };
            const cancel = async (label) => { asks(); await page.locator('.decision__footer').getByRole('button', {name: 'Cancel', exact: true}).click(); await settle(page); await snap(page, `stp-PC-cancel-${label}`); return {dialog: await page.locator('[role="dialog"]:visible').allInnerTexts().then((x) => x.map((y) => flat(y, 300))), asked: asks(), address: page.url().replace(/^.*index\.php\/[^/]+/, '')}; };
            await start(); out.untouched = await cancel('untouched');
            await topDialog(page).getByRole('button', {name: 'Keep Working', exact: true}).click(); await settle(page); out.keepWorking = (await readPage(page)).heading;
            const subject = page.locator('main input[id*="subject"]').first(); await subject.click(); await page.keyboard.press('End'); await page.keyboard.type(' changed'); out['caret in the box'] = await cancel('caret');
            await topDialog(page).getByRole('button', {name: 'Keep Working', exact: true}).click(); await settle(page); out.subjectKept = await subject.inputValue();
            await cancel('leave'); await topDialog(page).getByRole('button', {name: 'Cancel Decision', exact: true}).click(); await ready(page); await snap(page, 'stp-PC-cancelled'); out.cancelled = await read(page);
            fact('PC the page\'s "Cancel"', out);
            await open(page, ed(C.id, 'workflow_4')); fact('PC as the unassigned Journal Manager, no file, email skipped', await decide(page, STP, 'stp-PC'));
            fact('PC the log', await logLines(page, C.id, 'stp-PC-log'));
            await as(page, 'ed'); fact('PC as the assigned Editor after', {copyediting: await open(page, ed(C.id, 'workflow_4'), 'stp-PC-ed-after'), production: await press(page, 'Production')});
        });
        await step('PN', async () => {
            const N = sub.PN; await as(page, 'ed'); await open(page, ed(N.id, 'workflow_4')); await (await new ParticipantsPanel(page, S.path).openRemove('Ava Author')).ok(); await open(page, ed(N.id, 'workflow_4'), 'stp-PN-before');
            fact('PN no Author on the submission', await decide(page, STP, 'stp-PN'));
        });
    });

    // ================================================================================================ off
    await part('off', async (page) => {
        const A = sub.PA;
        await step('a discussion on Production', async () => {
            await as(page, 'ed'); await open(page, ed(A.id, 'workflow_5')); await press(page, 'Production');
            const d = await L.addDiscussion(page, {tickNames: ['Sid Section', 'Ava Author'], subject: 'Talk on Production', message: 'Seen on Production.'}); fact('the Production discussion saved', {status: d.status, notListed: d.notListed});
        });
        for (const k of ['ed', 'mgr', 'admin', 'pe', 'se', 'ce', 'au']) await step(k, async () => {
            const at = k === 'au' ? mine : ed; await as(page, k); const o = {landing: await open(page, at(A.id), `off-${k}-landing`)};
            o.menu = await press(page, 'Copyediting', `off-${k}-menu`); o.address = page.url().replace(/^.*index\.php\/[^/]+/, '');
            o.reloaded = await reload(page, `off-${k}-reloaded`); o.same = JSON.stringify(o.menu) === JSON.stringify(o.reloaded); if (o.same) delete o.reloaded;
            o.typed = await open(page, at(A.id, 'workflow_4')); if (JSON.stringify(o.typed) === JSON.stringify(o.menu)) o.typed = 'as from the menu';
            o.production = await press(page, 'Production');
            fact(k, o);
        });
    });

    // ================================================================================================ cancel
    await part('cancel', async (page) => {
        await step('BA', async () => {
            const A = sub.BA; await as(page, 'ed'); await open(page, ed(A.id, 'workflow_4')); await put(page, DRAFT, 'draft-ba.pdf'); await open(page, ed(A.id, 'workflow_4')); await put(page, COPY, 'copyed-ba.pdf');
            await open(page, ed(A.id, 'workflow_4'), 'cancel-BA-before'); fact('BA as Editor, after review, email sent', await decide(page, CC, 'cancel-BA', {email: 'send'}));
            fact('BA the Author\'s email', await mailOf('au', A)); fact('BA the log', await logLines(page, A.id, 'cancel-BA-log'));
        });
        await step('BB', async () => {
            const B = sub.BB; await as(page, 'se'); await open(page, ed(B.id, 'workflow_4')); await put(page, DRAFT, 'draft-bb.pdf'); await open(page, ed(B.id, 'workflow_4')); await put(page, COPY, 'copyed-bb.pdf');
            await open(page, ed(B.id, 'workflow_4'), 'cancel-BB-before'); fact('BB as Section Editor, never reviewed, email sent', await decide(page, CC, 'cancel-BB', {email: 'send'}));
            fact('BB the Author\'s email', await mailOf('au', B)); fact('BB the log', await logLines(page, B.id, 'cancel-BB-log'));
            for (const k of ['ed', 'mgr']) { await as(page, k); fact(`BB on Submission, ${k}`, await open(page, ed(B.id), `cancel-BB-submission-${k}`)); }
            const e = isOMP ? 'External Review' : 'Review'; fact('BB the review entry', await press(page, e, 'cancel-BB-review'));
        });
        await step('BN', async () => {
            const N = sub.BN; await as(page, 'ed'); await open(page, ed(N.id, 'workflow_4')); await (await new ParticipantsPanel(page, S.path).openRemove('Ava Author')).ok(); await open(page, ed(N.id, 'workflow_4'));
            fact('BN no Author on the submission', await decide(page, CC, 'cancel-BN')); fact('BN the log', await logLines(page, N.id, 'cancel-BN-log'));
        });
        for (const k of ['ed', 'mgr', 'se', 'ce', 'au']) await step(`the entry as ${k}`, async () => {
            await as(page, k); const at = k === 'au' ? mine : ed; const o = {};
            for (const s of ['BA', 'BB']) { o[`${s} landing`] = await open(page, at(sub[s].id)); o[`${s} menu`] = await press(page, 'Copyediting', `cancel-${s}-entry-${k}`); const r = await reload(page); o[`${s} same after a reload`] = JSON.stringify(r) === JSON.stringify(o[`${s} menu`]) || r; }
            fact(`"Copyediting" after the cancel, ${k}`, o);
        });
    });

    // ================================================================================================ again
    await part('again', async (page) => {
        await step('BA', async () => {
            const A = sub.BA; await as(page, 'ed'); await open(page, ed(A.id, roundKey(A, 3))); await putRevision(page, 'revision-ba.pdf'); fact('BA the round with a revision', await open(page, ed(A.id, roundKey(A, 3)), 'again-BA-round'));
            const d = await decide(page, 'Accept Submission', 'again-BA', {before: async (pg, n, r) => { if (!Object.keys(r.lists).length) return null; await toggle(pg, 'revision-ba.pdf', true); return {ticked: 'revision-ba.pdf'}; }});
            fact('BA accepted again, the revision ticked', {select: d.pages.map((x) => ({heading: x.heading, lists: x.lists, then: x.then})), landed: d.landed, same: d.sameAfterReload, reloaded: d.reloaded});
            await as(page, 'au'); fact('BA the Author after', await open(page, mine(A.id, 'workflow_4'), 'again-BA-au'));
        });
        await step('BB', async () => {
            const B = sub.BB; await as(page, 'ed'); await open(page, ed(B.id, 'workflow_1'));
            const d = await decide(page, 'Accept and Skip Review', 'again-BB', {before: async (pg, n, r) => { if (!Object.keys(r.lists).length) return null; await toggle(pg, 'article.pdf', true); return {ticked: 'article.pdf'}; }});
            fact('BB accepted without review again, the submission file ticked', {select: d.pages.map((x) => ({heading: x.heading, lists: x.lists, then: x.then})), landed: d.landed, same: d.sameAfterReload, reloaded: d.reloaded});
        });
    });

    // ================================================================================================ round
    await part('round', async (page) => {
        await as(page, 'ed');
        for (const k of ['BC', 'BD', 'BE', 'BF', 'BG', 'BH', 'BK', 'BR', ...(isOMP ? ['I1', 'I2', 'I3'] : [])]) await step(k, async () => {
            const X = sub[k]; const o = {title: X.title, rounds: X.rounds.map((r) => `${r.stageId}/${r.round}`)}; const rk = roundKey(X, 3) || roundKey(X);
            if (rk) o.roundBefore = (await open(page, ed(X.id, rk), `round-${k}-before`)).boxes;
            o.copyediting = (await open(page, ed(X.id, 'workflow_4'))).actions;
            const d = await decide(page, CC, `round-${k}`);
            o.page = {heading: d.pages[0].heading, tab: d.pages[0].tab, breadcrumb: d.pages[0].breadcrumb, steps: d.pages[0].steps, heads: d.pages[0].stepHeads, footer: d.pages[0].footer}; o.closing = d.closing.window;
            o.landed = {title: d.landed.title, key: d.landed.key, bubble: d.landed.bubble, boxes: d.landed.boxes, selected: d.landed.selected, actions: d.landed.actions, same: d.sameAfterReload}; if (d.reloaded) o.reloaded = {title: d.reloaded.title, boxes: d.reloaded.boxes, actions: d.reloaded.actions, headings: d.reloaded.headings};
            for (const r of X.rounds.slice(0, -1)) o[`round ${r.stageId}/${r.round}`] = (await open(page, ed(X.id, `workflow_${r.stageId}_${r.id}`), `round-${k}-other-${r.stageId}-${r.round}`)).boxes;
            o.entry = (await press(page, 'Copyediting', `round-${k}-entry`)).boxes;
            fact(k, o);
        });
    });

    // ================================================================================================ pub
    await part('pub', async (page) => {
        const right = async (name) => { await region(page, 'controls-right').getByRole('button', {name, exact: true}).click({timeout: 10000}); await settle(page, 1500); };
        const PUB = isOMP ? 'Publish' : 'Schedule For Publication';
        // A journal: the issue window, then the confirmation; a press: the date on "Catalog Entry" first when `future`.
        async function publish(k, future) {
            const X = sub[k]; const out = {};
            await open(page, ed(X.id));
            if (isOMP && future) { await press(page, 'Catalog Entry'); const f = region(page, 'primary-items').locator('[name="datePublished"]').first(); await f.waitFor({timeout: 20000}); await f.fill(FUTURE); await region(page, 'primary-items').getByRole('button', {name: 'Save', exact: true}).last().click(); await settle(page, 2000); }
            await press(page, 'Title & Abstract'); await right(PUB);
            const sel = topDialog(page).locator('select[name="issueId"]');
            if (await sel.count()) { const v = await sel.locator('option').evaluateAll((os, vol) => (os.find((o) => o.textContent.includes(`Vol. ${vol} `)) || {}).value, future ? '2' : '1'); await sel.selectOption(v); await topDialog(page).getByRole('button', {name: 'Save', exact: true}).click(); await settle(page, 2000); }
            out.window = flat(await topDialog(page).innerText(), 400);
            for (const n of ['Publish', 'Schedule For Publication']) { const b = topDialog(page).locator('.pkpWorkflow__publishModal').getByRole('button', {name: n, exact: true}); if (await b.count()) { out.pressed = n; await b.click(); break; } }
            await settle(page, 2500); out.after = {right: flat(await region(page, 'controls-right').innerText().catch(() => null), 200), left: flat(await region(page, 'controls-left').innerText().catch(() => null), 200)};
            return out;
        }
        const where = async (id, label) => { const o = {landing: await open(page, ed(id), `${label}-landing`)}; o.copyediting = await press(page, 'Copyediting', `${label}-copyediting`); await press(page, 'Title & Abstract', `${label}-ta`); o.publication = {left: flat(await region(page, 'controls-left').innerText().catch(() => null), 200), right: flat(await region(page, 'controls-right').innerText().catch(() => null), 200)}; return o; };
        const readAll = async (id, label) => { const o = {}; for (const k of ['se', 'ed']) { await as(page, k); o[k] = await open(page, ed(id, 'workflow_4'), `${label}-${k}`); } return o; };
        await step('P1', async () => {
            const X = sub.P1; await as(page, 'ed'); fact('P1 published on the screens', await publish('P1', false)); fact('P1 stage, both editors', await readAll(X.id, 'pub-P1'));
            for (const b of [STP, CC]) {
                await open(page, ed(X.id, 'workflow_4')); const d = await decide(page, b, `pub-P1-${b.split(' ')[0]}`, {email: 'send', leave: false}); const o = {pages: d.pages.map((x) => ({heading: x.heading, steps: x.steps, lists: x.lists, footer: x.footer})), answer: d.closing};
                const ok = topDialog(page).getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) { await ok.click(); await settle(page); o.afterOK = {address: page.url().replace(/^.*index\.php\/[^/]+/, ''), page: await readPage(page).catch(() => null)}; await snap(page, `pub-P1-${b.split(' ')[0]}-after-ok`); }
                o.then = await where(X.id, `pub-P1-${b.split(' ')[0]}-then`); fact(`P1 "${b}"`, o);
            }
            fact('P1 the log', await logLines(page, X.id, 'pub-P1-log'));
        });
        for (const [k, b] of [['S1', STP], ['S2', CC]]) await step(k, async () => {
            const X = sub[k]; await as(page, 'ed'); fact(`${k} scheduled on the screens`, await publish(k, true)); fact(`${k} stage, both editors`, await readAll(X.id, `pub-${k}`));
            await open(page, ed(X.id, 'workflow_4')); const d = await decide(page, b, `pub-${k}`, {email: 'send'}); fact(`${k} "${b}"`, {closing: d.closing, landed: d.landed, reloaded: d.reloaded});
            fact(`${k} then`, await where(X.id, `pub-${k}-then`)); fact(`${k} the Author's email`, await mailOf('au', X)); fact(`${k} the log`, await logLines(page, X.id, `pub-${k}-log`));
        });
        await step('P1 mail', async () => { let none; try { await app.mail.expectNone({to: mail('au'), contains: sub.P1.title, afterControl: {to: mail('au'), contains: sub.S1.title}}); none = 'none, with S1\'s email found'; } catch (e) { none = String(e.message).slice(0, 300); } fact('P1 the Author\'s email after the refusals', none); });
    });

    // ================================================================================================ issue
    await part('issue', async (page) => {
        const {IssuesScreen} = require(`${LINE}/apps/ojs/playwright/pages/PublishSchedulePages.js`);
        const visitor = async (id) => { const b = await launch(app); try { const r = await b.page.goto(url(`/article/view/${id}`)); await idle(b.page); return {status: r.status(), heading: flat(await b.page.locator('h1').first().innerText().catch(() => null))}; } finally { await b.close(); } };
        const all = async (when) => { for (const k of ['S1', 'S2']) { const o = await open(page, ed(sub[k].id), `issue-${k}-${when}`); await press(page, 'Title & Abstract', `issue-${k}-${when}-ta`); fact(`${k} ${when}`, {title: o.title, bubble: o.bubble, boxes: o.boxes, actions: o.actions, left: flat(await region(page, 'controls-left').innerText(), 200), right: flat(await region(page, 'controls-right').innerText(), 200), visitor: await visitor(sub[k].id)}); } };
        await as(page, 'mgr'); await step('before', () => all('before the issue is published'));
        await step('publish', async () => { await new IssuesScreen(page, S.path).publish('Vol. 2 No. 1 (2027)'); await snap(page, 'issue-published'); });
        await step('after', () => all('after the issue is published'));
        await step('decision', async () => { await open(page, ed(sub.S2.id)); const d = await decide(page, 'Accept Submission', 'issue-S2-accept', {leave: false}); fact('S2 "Accept Submission" after the issue is published', d.closing); });
    });

    // ================================================================================================ ops
    await part('ops', async (page) => {
        for (const [k, at] of [['mgr', ed], ['au', mine]]) await step(`ops ${k}`, async () => { await as(page, k); for (const key of [null, 'workflow_4', 'workflow_5']) fact(`${k} ${key || 'landing'}`, {...(await open(page, at(sub.P.id, key), `ops-${k}-${key || 'landing'}`)), menu: await panel(page).locator('nav a').allInnerTexts().then((x) => x.map((y) => flat(y)))}); });
    });
});
