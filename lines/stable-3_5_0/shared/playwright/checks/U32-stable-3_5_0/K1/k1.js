// U32 "Copyediting stage" on stable-3_5_0: claim check chunk K1, the stage's screen. Spec:
// lines/stable-3_5_0/docs/specs/U32-copyediting-stage.md: Purpose; Actors (who opens the stage, the panels row, the two
// decision rows); Rule 1 (what the screen shows); Rule 2 (how a submission arrives); Cross-feature interactions;
// register A5; notes td1, td2, td3, td5.
//
// Run (the version's fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U32-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U32-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 [PART=roles,arrive] \
//       bin/app-lock.sh shared <app> -- node bin/probe.js <ojs|omp|ops> \
//       lines/stable-3_5_0/shared/playwright/checks/U32-stable-3_5_0/K1/k1.js
//   then PROBE_RUN=s2 (an independent run: `seed` makes its own scratch journal or press; `publicknowledge` is not touched).
//
// PART (comma list, default all, in this order; every part after `seed` reads outFile('state.json') of the same PROBE_RUN):
//   seed     the scratch context, its accounts and submissions
//   roles    td2, td3: submission A's "Copyediting" entry as every role, assigned and not: the panels, the buttons, or the refusal
//   screen   td1: order, place and colours; "Schedule For Publication" on Submission, Copyediting and Production
//   a5       a recommend-only editor on Copyediting and on review, with and without a deciding editor beside them
//   arrive   (once per seed, after `screen`: it moves its submissions on) td5: "Accept Submission" with and without a revision,
//            "Accept and Skip Review", a press's Internal Review, "Send To Production" then "Back To Copyediting", "Cancel
//            Copyediting"; the Copyeditor's upload and the Author's reply
//   asgn     (once per seed) a Journal Manager assigned as the submission's Copyeditor presses each decision button; an unassigned
//            Production editor records "Send To Production"
//   sweep    the header's buttons, a participant's menu, "Add discussion" left with something typed, per permission level
//   created  the Roles list's default stage boxes, on the scratch context and on one made on "Create Journal" ("Create Press")
//   admin    the site administrator holding Copyeditor or Section Editor there, with and without Journal Manager (contexts of its own)
//   turned   an assigned Designer and Indexer on the "Copyediting" entry (a context of its own)
//   ops      OPS alone: a preprint's menu and the typed Copyediting address (the control)
//
// Outputs in .reports/<feature>/<agent>/: facts-<part>-<run>-<app>.json (every read by step), <label>-<run>-<app>.json and .png
// (screen()), the kit's run record. No assertions; a step that stopped has a "FAILED …" key in its facts. No other script is needed.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, sql, screen, shot, record, loc, idle, tag, outFile} = require('../../../probe');

const LINE = path.resolve(__dirname, '../../../../..');
const PDF = path.join(LINE, '../../apps/ojs/playwright/fixtures/files/article.pdf');
const MD = path.join(LINE, '../../apps/ojs/playwright/fixtures/files/notes.md');
const ALL = ['seed', 'roles', 'screen', 'a5', 'arrive', 'asgn', 'sweep', 'created', 'admin', 'turned', 'ops'];
const PARTS = process.env.PART && process.env.PART !== 'all' ? process.env.PART.split(',') : ALL;
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

forEachApp(async (app) => {
    const isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const on = (p) => PARTS.includes(p) && (isOPS ? ['seed', 'ops'].includes(p) : p !== 'ops');
    const stateFile = outFile(`state-${app.name}.json`);
    let S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;
    const {DiscussionList} = require(`${LINE}/shared/playwright/pages/TasksDiscussionsPages.js`);
    const {RolesTab} = require(`${LINE}/shared/playwright/pages/RolesConfigurationPages.js`);
    const {HostedJournalsPage} = require(`${LINE}/shared/playwright/pages/HostedJournalsPages.js`);

    let facts = {}, partName = '';
    const fact = (k, v) => { facts[k] = v; record(`facts-${partName}`, facts); console.log(`[${app.name} ${partName}] ${k}: ${JSON.stringify(v).slice(0, 700)}`); };
    async function step(name, fn) {
        try { await fn(); } catch (e) { fact(`FAILED ${name}`, String(e.stack || e).slice(0, 900)); }
    }
    async function part(name, fn) {
        if (!on(name)) return;
        partName = name; facts = {};
        const b = await launch(app);
        try { await fn(b.page); } catch (e) { fact('FAILED part', String(e.stack || e).slice(0, 900)); } finally { await b.close(); }
    }
    const snap = async (page, label) => { const s = await screen(page); record(label, s); await shot(page, label).catch(() => {}); return s; };
    const url = (p) => app.url(`/index.php/${S.path}${p}`);
    const ed = (id, key) => url(`/dashboard/editorial?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`);
    const mine = (id, key) => url(`/dashboard/mySubmissions?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`);
    const who = (k) => (k === 'admin' ? 'admin' : S.users[k]);
    let current = null;
    const as = async (page, k) => { if (current && current.page === page && current.k === k) return; await signIn(page, who(k), {contextPath: S.path}); await idle(page); current = {page, k}; };
    const panel = (page) => page.locator('[role="dialog"]').filter({has: page.locator('[data-cy="sidemodal-header"]')}).first();
    const entry = (page, label) => panel(page).getByRole('navigation').getByRole('link', {name: label, exact: true});

    // The open workflow as data: header, menu, main column top to bottom, action buttons, right-hand column, and any dialog on top.
    const read = async (page) => { await idle(page); return page.evaluate(() => {
        const vis = (e) => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const t = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
        const box = (e) => { const r = e.getBoundingClientRect(); return {x: Math.round(r.x), y: Math.round(r.y)}; };
        const q = (c) => [...document.querySelectorAll(`[data-cy="${c}"]`)].filter(vis)[0];
        const head = q('sidemodal-header'), prim = q('workflow-primary-items'), act = q('workflow-action-items'), sec = q('workflow-secondary-items');
        const root = (head || prim || document.body).closest('[role=dialog]') || document.body;
        const btn = (b) => { const c = getComputedStyle(b); return {text: t(b) || b.getAttribute('aria-label'), ...box(b), color: c.color, background: c.backgroundColor, border: c.borderColor, disabled: b.disabled || undefined}; };
        const blocks = prim ? [...prim.children].filter(vis).map((c) => ({
            ...box(c), headings: [...c.querySelectorAll('h2,h3,h4')].filter(vis).map(t), paragraph: t([...c.querySelectorAll('p')].filter(vis)[0]),
            buttons: [...c.querySelectorAll('button, a.pkp_button, .actions a')].filter(vis).map((b) => t(b) || b.getAttribute('aria-label')).slice(0, 12),
            rows: [...c.querySelectorAll('tbody tr')].filter(vis).map(t).slice(0, 8), text: t(c).slice(0, 260)})) : [];
        const status = blocks.filter((b) => b.headings.some((h) => /Status$/.test(h))).map((b) => b.paragraph || b.text);
        const notice = blocks.filter((b) => b.headings.includes('Notification')).map((b) => b.paragraph || b.text);
        return {
            url: location.pathname + location.search, header: head ? t(head) : null,
            headerButtons: head ? [...head.querySelectorAll('button, a')].filter(vis).map((b) => t(b) || b.getAttribute('aria-label')).filter(Boolean) : [],
            title: t([...root.querySelectorAll('h2')].filter(vis).find((h) => /:/.test(h.innerText))),
            menu: [...root.querySelectorAll('nav a')].filter(vis).map((a) => t(a) + (/bg-selection-dark/.test(a.outerHTML) ? ' *' : '') + (/!border-s-8/.test(a.outerHTML) ? ' |' : '')).filter(Boolean),
            blocks, status, notice, actions: act ? [...act.querySelectorAll('button')].filter(vis).map(btn) : [],
            right: sec ? {...box(sec), text: t(sec).slice(0, 700), headings: [...sec.querySelectorAll('h2,h3')].filter(vis).map((h) => ({text: t(h), ...box(h)})), buttons: [...sec.querySelectorAll('button')].filter(vis).map((b) => t(b) || b.getAttribute('aria-label'))} : null,
            schedule: [...root.querySelectorAll('button, a')].filter(vis).map(t).filter((x) => /Schedule|^Publish$/.test(x || '')),
            dialogs: [...document.querySelectorAll('[role=dialog]')].filter(vis).filter((d) => d !== root).map((d) => t(d).slice(0, 400)),
            page: head ? null : t(document.querySelector('main') || document.body).slice(0, 500),
        };
    }); };
    const brief = (r) => ({title: r.title, header: r.header, headings: r.blocks.map((b) => b.headings.join('+')).filter(Boolean), text: r.blocks.some((b) => b.headings.length) ? undefined : r.blocks.map((b) => b.text), files: Object.fromEntries(r.blocks.filter((b) => /Files$/.test(b.headings[0] || '')).map((b) => [b.headings[0], b.rows])),
        actions: r.actions.map((a) => a.text), assign: !!r.right && r.right.buttons.includes('Assign'), right: r.right && r.right.headings.map((h) => h.text), notice: r.notice, status: r.status, schedule: r.schedule, dialogs: r.dialogs, page: r.page});
    // Open by address, then press the "Copyediting" entry (or `label`); an "Error" dialog or a refusal page is read as it stands.
    async function openAt(page, address, label, name, {press = true} = {}) {
        await page.goto(address); await idle(page);
        await page.locator('[data-cy="workflow-primary-items"], [role="dialog"] button:has-text("OK")').first().waitFor({timeout: 15000}).catch(() => {});
        const e = entry(page, label);
        const landed = brief(await read(page));
        if (press && !landed.dialogs.length && await e.count()) { await e.click(); await idle(page); await page.waitForTimeout(500); }
        const r = await read(page);
        await snap(page, name);
        return {...brief(r), full: r, landed: {title: landed.title, dialogs: landed.dialogs}};
    }
    const slim = ({full, ...r}) => r;
    const topDialog = (page) => page.locator('[role="dialog"]:visible').last();

    // The older three-step upload wizard, already open: the journal's helper, which a press's wizard takes too (its component is `genre`).
    const {uploadViaWizard} = isOPS ? {} : require(`${LINE}/apps/ojs/playwright/pages/ReviewStagePages.js`);
    const genre = isOMP ? 'Book Manuscript' : 'Article Text';

    // A decision's pages: email pages skipped, "Select Files" read (boxes, group), `untick` applied there; then recorded and landed.
    async function decide(page, button, name, {untick} = {}) {
        const out = {pages: []};
        const b = panel(page).getByRole('button', {name: button, exact: true});
        await loc(page, `${name}: "${button}"`, b);
        await b.click();
        await page.waitForURL(/decision\/record/, {timeout: 60000}); await idle(page);
        const rec = page.getByRole('button', {name: 'Record Decision', exact: true});
        const pageRead = async () => {
            await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: 30000}).catch(() => {});
            await idle(page);
            const p = await page.evaluate(() => { const v = (e) => e.getClientRects().length > 0; const m = document.querySelector('main') || document.body;
                return {headings: [...m.querySelectorAll('h1,h2,h3,legend')].filter(v).map((e) => e.innerText.trim()), files: [...m.querySelectorAll('input[type=checkbox]')].filter(v).map((i) => `${i.checked ? '[x]' : '[ ]'} ${(i.closest('label') || i.parentElement).innerText.trim().replace(/\s+/g, ' ')}`), text: m.innerText.replace(/\s+/g, ' ').slice(0, 900)}; });
            out.pages.push(p); await snap(page, `${name}-p${out.pages.length}`);
        };
        for (let i = 0; i < 7; i++) {
            await pageRead();
            if (await rec.isVisible().catch(() => false)) break;
            const skip = page.getByRole('button', {name: 'Skip this email', exact: true});
            if (await skip.isVisible().catch(() => false)) await skip.click(); else await page.getByRole('button', {name: 'Continue', exact: true}).click();
            await idle(page); await page.waitForTimeout(400);
        }
        if (untick) { await page.locator('main label, main tr, main li').filter({hasText: untick}).locator('input[type=checkbox]').first().uncheck(); out.unticked = untick; }
        await rec.click();
        const done = page.locator('[role="dialog"]:visible').filter({has: page.getByRole('link', {name: 'View Submission Summary'}).or(page.getByRole('button', {name: 'View Submission Summary'}))}).first();
        await done.waitFor({timeout: 60000}); await idle(page);
        out.done = flat(await done.innerText()); await snap(page, `${name}-done`);
        await done.getByText('View Submission Summary').click();
        await page.locator('[data-cy="workflow-primary-items"]').first().waitFor({timeout: 60000}); await page.waitForTimeout(500);
        out.landed = brief(await read(page)); await snap(page, `${name}-landed`);
        await page.reload(); await idle(page); await page.locator('[data-cy="workflow-primary-items"]').first().waitFor({timeout: 30000}).catch(() => {});
        out.reloaded = brief(await read(page));
        return out;
    }
    // Participants › the person's menu › "Edit" › the recommend-only box ticked › "OK".
    async function tickRecommendOnly(page, person, name) {
        const row = panel(page).locator('[data-cy="workflow-secondary-items"] li').filter({hasText: person});
        await row.getByRole('button', {name: /More Actions/}).click(); await idle(page);
        const items = (await page.locator('[role="menuitem"]:visible').allInnerTexts()).map((x) => x.trim());
        await page.getByRole('menuitem', {name: 'Edit', exact: true}).click();
        const form = page.getByRole('dialog').filter({has: page.locator('input[name="recommendOnly"]')}).last();
        const box = form.locator('input[name="recommendOnly"]'); await box.waitFor({timeout: 30000}); await idle(page);
        const label = flat(await box.evaluate((i) => (i.closest('li') || i.parentElement).innerText));
        await box.check(); await form.getByRole('button', {name: 'OK', exact: true}).click();
        await form.waitFor({state: 'hidden', timeout: 30000}); await idle(page);
        return {menu: items, label, name};
    }

    // ================================================================================================ seed
    if (on('seed') && !S) {
        const t = tag('u32vk1');
        const P = [['mgr', 'Mira', 'Manager', ['manager']], ['mgrle', 'Mona', 'Layoutassigned', ['manager', 'layoutEditor']], ['mgrce', 'Max', 'Copyassigned', ['manager', 'copyeditor']],
            ['mgrau', 'Moe', 'Authorassigned', ['manager', 'author']], ['mgrse', 'Mel', 'Recommending', ['manager', 'sectionEditor']],
            ['ed', 'Edda', 'Editor', ['editor']], ['ed2', 'Emil', 'Freeeditor', ['editor']], ['pe', 'Pat', 'Production', ['productionEditor']], ['pe2', 'Per', 'Freeproduction', ['productionEditor']],
            ['se', 'Sid', 'Section', ['sectionEditor']], ['se2', 'Sol', 'Unassigned', ['sectionEditor']], ['ce', 'Cora', 'Copyeditor', ['copyeditor']], ['ce2', 'Cleo', 'Freecopy', ['copyeditor']],
            ['mk', 'Mark', 'Marketing', ['marketing']], ['le', 'Leo', 'Layout', ['layoutEditor']], ['pr', 'Pia', 'Proof', ['proofreader']], ['fu', 'Fay', 'Funding', ['funding']],
            ['au', 'Ava', 'Author', ['author']], ['tr', 'Tia', 'Translator', ['translator']], ['rev', 'Rowan', 'Reviewer', ['externalReviewer', ...(isOMP ? ['internalReviewer'] : [])]],
            ...(isOMP ? [['ve', 'Vic', 'Volume', ['volumeEditor']], ['ca', 'Cal', 'Chapter', ['chapterAuthor']]] : [['ge', 'Gus', 'Guest', ['guestEditor']], ['ge2', 'Gil', 'Freeguest', ['guestEditor']]])];
        const PP = isOPS ? [['mgr', 'Mira', 'Manager', ['manager']], ['se', 'Milo', 'Moderator', ['sectionEditor']], ['au', 'Ava', 'Author', ['author']]] : P;
        const ctx = await app.api.createContext({tag: t, context: {name: `U32 K1 ${t}`, acronym: 'U32K1', contactName: 'K1 Contact', contactEmail: `${t}contact@mail.test`},
            users: PP.map(([k, g, f, roles]) => ({username: `${t}${k}`, givenName: g, familyName: f, roles})), ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {})});
        S = {tag: t, path: ctx.path || t, users: Object.fromEntries(PP.map(([k]) => [k, `${t}${k}`])), names: Object.fromEntries(PP.map(([k, g, f]) => [k, `${g} ${f}`])), subs: {}};
        const u = S.users;
        const sub = async (k, title, spec) => {
            try { const r = await app.api.createSubmission({tag: `${t}${k}`, context: S.path, submitter: u.au, title: `${title} ${t}`, ...spec}); S.subs[k] = {id: r.submissionId, title: `${title} ${t}`, stageId: r.stageId, rounds: r.reviewRounds || []}; }
            catch (e) { S.subs[k] = {error: String(e.message).slice(0, 700)}; console.log(`[seed ${k} FAILED]`, S.subs[k].error); }
        };
        const part_ = (k, role, more) => ({username: u[k], role, ...more});
        if (isOPS) await sub('P', 'Preprint', {participants: [part_('se', 'sectionEditor')]});
        else {
            const toReview = isOMP ? ['skipInternalReview', 'sendExternalReview'] : ['sendExternalReview'];
            const toCopy = isOMP ? ['skipInternalReview', 'accept'] : ['sendExternalReview', 'accept'];
            const round = {files: [{file: 'article.pdf'}], reviewers: [{username: u.rev, status: 'completed'}]};
            await sub('A', 'Every role', {decisions: toCopy, participants: [part_('ed', 'editor'), part_('pe', 'productionEditor'), part_('mgrle', 'layoutEditor'), part_('mgrce', 'copyeditor'), part_('mgrau', 'author'), part_('se', 'sectionEditor'), part_('ce', 'copyeditor'),
                part_('mk', 'marketing'), part_('le', 'layoutEditor'), part_('pr', 'proofreader'), part_('fu', 'funding'), part_('tr', 'translator'), ...(isOMP ? [part_('ve', 'volumeEditor'), part_('ca', 'chapterAuthor')] : [part_('ge', 'guestEditor')])]});
            await sub('SUBM', 'At submission', {files: [{file: 'article.pdf'}, {file: 'notes.md'}], participants: [part_('ed', 'editor')]});
            await sub('PROD', 'At production', {decisions: ['skipExternalReview', 'sendToProduction'], participants: [part_('ed', 'editor'), part_('se', 'sectionEditor')]});
            await sub('R1', 'Recommend alone', {decisions: toCopy, participants: [part_('se', 'sectionEditor')]});
            await sub('R2', 'Recommend beside', {decisions: toCopy, participants: [part_('se', 'sectionEditor'), part_('ed', 'editor'), part_('mgrse', 'sectionEditor', {recommendOnly: true}), ...(isOMP ? [] : [part_('ge', 'guestEditor', {recommendOnly: true})])]});
            await sub('R3', 'Recommend review beside', {decisions: toReview, reviewRounds: [round], participants: [part_('se', 'sectionEditor', {recommendOnly: true}), part_('ed', 'editor')]});
            await sub('R4', 'Recommend review alone', {decisions: toReview, reviewRounds: [round], participants: [part_('se', 'sectionEditor', {recommendOnly: true})]});
            await sub('REV', 'With a revision', {decisions: toReview, reviewRounds: [round], participants: [part_('ed', 'editor')]});
            await sub('NOREV', 'Without a revision', {decisions: toReview, reviewRounds: [round], participants: [part_('ed', 'editor')]});
            await sub('FLOW', 'There and back', {decisions: toCopy, participants: [part_('ed', 'editor'), part_('ce', 'copyeditor')], tasks: [{title: 'A question', creator: u.ed, participants: [u.ed, u.au], stage: 'copyediting', message: 'Is the table right?'}]});
            await sub('ASGN', 'Manager as Copyeditor', {decisions: toCopy, participants: [part_('mgrce', 'copyeditor'), part_('ed', 'editor')]});
            if (isOMP) await sub('INT', 'Internal review', {decisions: ['sendInternalReview'], reviewRounds: [round], participants: [part_('ed', 'editor')]});
        }
        fs.writeFileSync(stateFile, JSON.stringify(S, null, 2));
        console.log(`[seed ${app.name}]`, JSON.stringify(S.subs).slice(0, 1500));
    }
    if (!S) { console.log('no state: run PART=seed first under this PROBE_RUN'); return; }
    const sub = S.subs;
    const roundKey = (s, stage = 3) => { const r = s.rounds.filter((x) => x.stageId === stage).pop(); return `workflow_${r.stageId}_${r.id}`; };

    // ================================================================================================ roles
    await part('roles', async (page) => {
        const editorial = ['admin', 'mgr', 'mgrle', 'mgrce', 'mgrau', 'ed', 'ed2', 'pe', 'pe2', 'se', 'se2', ...(isOMP ? [] : ['ge', 'ge2']), 'ce', 'ce2', 'mk', 'le', 'pr', 'fu', 'rev'];
        for (const k of editorial) await step(`editorial ${k}`, async () => {
            await as(page, k);
            fact(`editorial ${k}`, slim(await openAt(page, ed(sub.A.id), 'Copyediting', `roles-${k}`)));
            // the same entry typed with its menu key
            if (['mgr', 'se', 'le', 'ce'].includes(k)) fact(`typed ${k}`, slim(await openAt(page, ed(sub.A.id, 'workflow_4'), 'Copyediting', `roles-${k}-typed`, {press: false})));
        });
        for (const k of ['au', 'tr', ...(isOMP ? ['ve', 'ca'] : [])]) await step(`author-level ${k}`, async () => {
            await as(page, k);
            fact(`dashboard address ${k}`, slim(await openAt(page, ed(sub.A.id, 'workflow_4'), 'Copyediting', `roles-${k}-editorial-address`, {press: false})));
            // My Submissions › the row's "View" › "Copyediting"
            await page.goto(url('/dashboard/mySubmissions')); await idle(page);
            const row = page.locator('main tr').filter({hasText: sub.A.title});
            await row.first().waitFor({timeout: 30000});
            const listed = (await page.locator('main tbody tr').allInnerTexts()).map((x) => flat(x, 120));
            await row.first().getByRole('button', {name: /^View/}).click(); await idle(page);
            await page.locator('[data-cy="workflow-primary-items"]').first().waitFor({timeout: 30000});
            await entry(page, 'Copyediting').click(); await idle(page); await page.waitForTimeout(500);
            const r = await read(page); await snap(page, `roles-${k}`);
            fact(`author view ${k}`, {listed, ...brief(r), blocks: r.blocks, headerButtons: r.headerButtons});
        });
    });

    // ================================================================================================ screen
    await part('screen', async (page) => {
        for (const k of ['ed', 'mgr']) {
            await as(page, k);
            await step(`copyediting ${k}`, async () => {
                await page.goto(url('/dashboard/editorial?currentViewId=active')); await idle(page);
                await page.locator('main tr').filter({hasText: sub.A.title}).first().getByRole('button', {name: /^View/}).click(); await idle(page);
                await page.locator('[data-cy="workflow-primary-items"]').first().waitFor({timeout: 30000});
                const landed = await read(page);
                await entry(page, 'Submission').click(); await idle(page);
                await entry(page, 'Copyediting').click(); await idle(page); await page.waitForTimeout(500);
                const r = await read(page); await snap(page, `screen-copyediting-${k}`);
                fact(`copyediting ${k}`, {landedOn: landed.title, ...r});
                for (const b of ['Send To Production', 'Cancel Copyediting', 'Assign']) await loc(page, `Copyediting (${k}): "${b}"`, panel(page).getByRole('button', {name: b, exact: true}));
            });
            await step(`submission ${k}`, async () => { const r = await openAt(page, ed(sub.SUBM.id), 'Submission', `screen-submission-${k}`); fact(`submission ${k}`, {...slim(r), menu: r.full.menu, actionsFull: r.full.actions}); });
            await step(`production ${k}`, async () => {
                const r = await openAt(page, ed(sub.PROD.id), 'Production', `screen-production-${k}`); fact(`production ${k}`, {...slim(r), menu: r.full.menu, actionsFull: r.full.actions});
                // the Copyediting entry once the submission has moved on: no longer the active stage
                const c = await openAt(page, ed(sub.PROD.id), 'Copyediting', `screen-past-copyediting-${k}`); fact(`copyediting of a submission in production ${k}`, slim(c));
            });
        }
    });

    // ================================================================================================ a5
    await part('a5', async (page) => {
        await as(page, 'se');
        for (const s of ['R1', 'R2']) await step(`${s} before`, async () => fact(`${s} se before the box is ticked`, slim(await openAt(page, ed(sub[s].id), 'Copyediting', `a5-${s}-se-before`))));
        await as(page, 'mgr');
        for (const s of ['R1', 'R2']) await step(`${s} tick`, async () => { await openAt(page, ed(sub[s].id), 'Copyediting', `a5-${s}-mgr`); fact(`${s} box ticked`, await tickRecommendOnly(page, S.names.se, s)); });
        for (const k of ['se', 'mgrse', ...(isOMP ? [] : ['ge'])]) {
            await as(page, k);
            for (const s of k !== 'se' ? ['R2'] : ['R1', 'R2']) await step(`${s} ${k}`, async () => {
                const r = await openAt(page, ed(sub[s].id), 'Copyediting', `a5-${s}-${k}`); fact(`${s} ${k} recommend-only`, {...slim(r), rightText: r.full.right && r.full.right.text, landed: r.landed});
                await panel(page).getByRole('button', {name: 'Assign', exact: true}).click();
                const form = page.getByRole('dialog').filter({has: page.locator('select[name="filterUserGroupId"]')}).last();
                await form.waitFor({timeout: 30000}); await idle(page); await snap(page, `a5-${s}-${k}-assign`);
                fact(`${s} ${k} "Assign" opens`, {roles: (await form.locator('select[name="filterUserGroupId"] option').allInnerTexts()).map((x) => x.trim())});
                await form.getByRole('link', {name: 'Cancel', exact: true}).last().click(); await idle(page);
            });
        }
        await as(page, 'se');
        for (const s of ['R3', 'R4']) await step(`${s} round`, async () => { const r = await openAt(page, ed(sub[s].id, roundKey(sub[s])), 'Copyediting', `a5-${s}-se-round`, {press: false}); fact(`${s} se on the review round`, {...slim(r), rightText: r.full.right && r.full.right.text, actionText: flat(await page.locator('[data-cy="workflow-action-items"]').first().innerText().catch(() => ''))}); });
        await as(page, 'ed');
        await step('R2 ed', async () => fact('R2 ed, the deciding editor beside them', slim(await openAt(page, ed(sub.R2.id), 'Copyediting', 'a5-R2-ed'))));
    });

    // ================================================================================================ arrive
    await part('arrive', async (page) => {
        await as(page, 'ed');
        await step('accept with a revision', async () => {
            await openAt(page, ed(sub.REV.id, roundKey(sub.REV)), 'Copyediting', 'arrive-REV-before', {press: false});
            const up = panel(page).getByRole('button', {name: 'Upload', exact: true}); await loc(page, 'review round: "Revisions Uploaded" › "Upload"', up);
            await up.click(); await uploadViaWizard(page, {genre, file: MD});
            fact('accept with a revision: before', slim(await openAt(page, ed(sub.REV.id, roundKey(sub.REV)), 'Copyediting', 'arrive-REV-uploaded', {press: false})));
            fact('accept with a revision', await decide(page, 'Accept Submission', 'arrive-REV'));
        });
        await step('accept without a revision', async () => {
            fact('accept without a revision: before', slim(await openAt(page, ed(sub.NOREV.id, roundKey(sub.NOREV)), 'Copyediting', 'arrive-NOREV-before', {press: false})));
            fact('accept without a revision', await decide(page, 'Accept Submission', 'arrive-NOREV'));
        });
        await step('accept and skip review', async () => {
            fact('skip review: before', slim(await openAt(page, ed(sub.SUBM.id), 'Submission', 'arrive-SUBM-before')));
            fact('accept and skip review, one of two files unticked', await decide(page, 'Accept and Skip Review', 'arrive-SUBM', {untick: 'notes.md'}));
        });
        if (isOMP) await step('accept from internal review', async () => {
            const key = roundKey(sub.INT, 2);
            await openAt(page, ed(sub.INT.id, key), 'Copyediting', 'arrive-INT-before', {press: false});
            await panel(page).getByRole('button', {name: 'Upload', exact: true}).click(); await uploadViaWizard(page, {genre, file: MD});
            fact('internal: before', slim(await openAt(page, ed(sub.INT.id, key), 'Copyediting', 'arrive-INT-uploaded', {press: false})));
            fact('accept from internal review', await decide(page, 'Accept Submission', 'arrive-INT'));
        });
        await step('the Copyeditor uploads', async () => {
            await as(page, 'ce');
            await openAt(page, ed(sub.FLOW.id), 'Copyediting', 'arrive-FLOW-ce-before');
            await panel(page).getByRole('button', {name: 'Upload/Select Files', exact: true}).last().click();
            const win = page.getByRole('dialog').filter({has: page.locator('form#manageCopyeditFilesForm, form[id*="opyedit"]')}).last();
            await win.waitFor({timeout: 30000}); await idle(page); await snap(page, 'arrive-FLOW-ce-window');
            await win.getByRole('link', {name: 'Upload File', exact: true}).click(); await uploadViaWizard(page, {genre, file: MD});
            await win.locator('tr').filter({hasText: 'notes.md'}).first().waitFor({timeout: 30000}); await idle(page);
            await win.getByRole('button', {name: 'OK', exact: true}).click(); await win.waitFor({state: 'hidden', timeout: 30000}); await idle(page);
            fact('the Copyeditor after the upload', slim(await openAt(page, ed(sub.FLOW.id), 'Copyediting', 'arrive-FLOW-ce-after')));
        });
        await step('the Author reads and replies', async () => {
            await as(page, 'au');
            const r = await openAt(page, mine(sub.FLOW.id), 'Copyediting', 'arrive-FLOW-au'); fact('the Author on the same submission', {...slim(r), blocks: r.full.blocks});
            const list = new DiscussionList(page, S.path, {heading: 'Copyediting Discussions'});
            const w = await list.openDiscussion('A question'); await snap(page, 'arrive-FLOW-au-discussion');
            const f = await w.addMessage(); await f.message.type('Yes, it is.'); await f.okExpectSaved();
            const again = await openAt(page, mine(sub.FLOW.id), 'Copyediting', 'arrive-FLOW-au-replied'); fact('the discussion after the Author\'s reply', again.full.blocks.filter((b) => b.headings.includes('Copyediting Discussions')));
        });
        await step('send to production and back', async () => {
            await as(page, 'ed');
            fact('there and back: before', slim(await openAt(page, ed(sub.FLOW.id), 'Copyediting', 'arrive-FLOW-ed-before')));
            fact('send to production', await decide(page, 'Send To Production', 'arrive-FLOW-send'));
            fact('the Production entry', slim(await openAt(page, ed(sub.FLOW.id), 'Production', 'arrive-FLOW-production')));
            fact('back to copyediting', await decide(page, 'Back To Copyediting', 'arrive-FLOW-back'));
        });
        await step('back to copyediting, never reviewed', async () => {
            await openAt(page, ed(sub.PROD.id), 'Production', 'arrive-PROD-before');
            fact('back to copyediting, never reviewed', await decide(page, 'Back To Copyediting', 'arrive-PROD-back'));
        });
        await step('cancel copyediting', async () => {
            await as(page, 'ed');
            await openAt(page, ed(sub.NOREV.id), 'Copyediting', 'arrive-NOREV-cancel-before');
            fact('cancel copyediting', await decide(page, 'Cancel Copyediting', 'arrive-NOREV-cancel'));
        });
    });

    // ================================================================================================ asgn
    // A Journal Manager assigned to the submission as its Copyeditor: each decision button pressed, and what the press lands on.
    await part('asgn', async (page) => {
        const plain = async () => ({url: page.url().replace(/^.*index.php/, ''), title: await page.title(), text: flat(await page.locator('body').innerText(), 700), dialogs: (await page.locator('[role="dialog"]:visible').allInnerTexts()).map((x) => flat(x, 300))});
        await as(page, 'mgrce');
        for (const b of ['Send To Production', 'Cancel Copyediting']) await step(b, async () => {
            fact(`before "${b}"`, slim(await openAt(page, ed(sub.ASGN.id), 'Copyediting', `asgn-${b.split(' ')[0]}-before`)));
            await panel(page).getByRole('button', {name: b, exact: true}).click(); await page.waitForTimeout(6000);
            fact(`"${b}" pressed`, await plain()); await snap(page, `asgn-${b.split(' ')[0]}-pressed`);
        });
        fact('the stage afterwards', slim(await openAt(page, ed(sub.ASGN.id), 'Copyediting', 'asgn-after')));
        await as(page, 'mgr');
        await step('control', async () => {
            await openAt(page, ed(sub.ASGN.id), 'Copyediting', 'asgn-control-before');
            await panel(page).getByRole('button', {name: 'Send To Production', exact: true}).click(); await page.waitForTimeout(6000);
            fact('control: an unassigned Journal Manager presses "Send To Production"', await plain());
        });
        await as(page, 'pe2');
        await step('unassigned Production editor', async () => {
            fact('an unassigned Production editor: before', slim(await openAt(page, ed(sub.ASGN.id), 'Copyediting', 'asgn-pe2-before')));
            fact('an unassigned Production editor records "Send To Production"', await decide(page, 'Send To Production', 'asgn-pe2'));
        });
    });

    // ================================================================================================ sweep
    await part('sweep', async (page) => {
        for (const k of ['admin', 'mgr', 'ed', 'se', 'ce', 'mk', 'le', 'au', 'tr']) {
            await as(page, k);
            const author = ['au', 'tr'].includes(k);
            const open = () => openAt(page, (author ? mine : ed)(sub.A.id), 'Copyediting', `sweep-${k}`);
            await step(`header ${k}`, async () => {
                const first = await open();
                const out = {offered: first.full.headerButtons, menu: first.full.menu};
                for (const b of ['Preview', 'Activity Log', 'Library']) {
                    await open();
                    const c = panel(page).locator('[data-cy="sidemodal-header"]').locator('xpath=ancestor::*[@role="dialog"]').locator('button, a').filter({hasText: new RegExp(`^\\s*${b}\\s*$`)}).first();
                    if (!(await c.isVisible().catch(() => false))) { out[b] = 'absent'; continue; }
                    if (b === 'Preview') {
                        const answered = page.waitForResponse((r) => r.request().isNavigationRequest() && r.status() < 300 | r.status() >= 400, {timeout: 20000}).catch(() => null);
                        await c.click(); const a = await answered; await page.waitForTimeout(1500);
                        out[b] = {url: page.url(), status: a && a.status(), h1: flat(await page.locator('h1').first().innerText().catch(() => null)), pages: page.context().pages().length}; await snap(page, `sweep-${k}-preview`);
                        await page.goBack().catch(() => {}); await idle(page); out['Preview, then Back'] = {title: (await read(page)).title, url: page.url().replace(/^.*index.php/, '')};
                    } else { await c.click(); await page.waitForTimeout(1000); await idle(page); out[b] = flat(await topDialog(page).innerText(), 500); await snap(page, `sweep-${k}-${b.replace(' ', '')}`); }
                }
                fact(`header ${k}`, out);
            });
            if (!author && k !== 'le') await step(`participants ${k}`, async () => {
                await open();
                const rows = panel(page).locator('[data-cy="workflow-secondary-items"] li'); const out = [];
                for (const person of ['Sid Section', 'Cora Copyeditor', 'Ava Author']) {
                    const b = rows.filter({hasText: person}).getByRole('button', {name: /More Actions/});
                    if (!(await b.count())) { out.push({person, menu: (await rows.filter({hasText: person}).count()) ? 'no menu' : 'no row'}); continue; }
                    await b.click(); await idle(page); out.push({person, menu: (await page.locator('[role="menuitem"]:visible').allInnerTexts()).map((x) => x.trim())});
                    await page.locator('[role="menu"]:visible').press('Escape'); await page.waitForTimeout(300);
                }
                fact(`participants ${k}`, out);
            });
            if (['mgr', 'ce', 'au'].includes(k)) await step(`unsaved ${k}`, async () => {
                const asked = []; const listen = (d) => { if (d.type() === 'beforeunload') { d.accept().catch(() => {}); return; } asked.push(`${d.type()}: ${d.message()}`); d.dismiss().catch(() => {}); };
                page.on('dialog', listen);
                try {
                    for (const caret of ['in the box', 'out of it']) {
                        await open(); asked.length = 0;
                        const list = new DiscussionList(page, S.path, {heading: 'Copyediting Discussions'});
                        const f = await list.openAdd(); await f.subject().click(); await f.subject().pressSequentially('Half a thought');
                        if (caret === 'out of it') { await f.title().click(); await page.waitForTimeout(300); }
                        await f.closeButton().click(); await page.waitForTimeout(1500); await idle(page);
                        const stays = await f.form().isVisible().catch(() => false);
                        fact(`"Add discussion" left by "Close", caret ${caret}, ${k}`, {asked: [...asked], stays}); await snap(page, `sweep-${k}-unsaved-${caret.split(' ')[0]}`);
                    }
                } finally { page.off('dialog', listen); }
                const list = await openAt(page, (author ? mine : ed)(sub.A.id), 'Copyediting', `sweep-${k}-after-unsaved`);
                fact(`discussions after leaving, ${k}`, list.full.blocks.filter((b) => b.headings.includes('Copyediting Discussions')).map((b) => b.rows));
            });
        }
    });

    // ================================================================================================ created
    await part('created', async (page) => {
        const W = isOMP ? {hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'} : {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'};
        const stages = isOMP ? ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'] : ['Submission', 'Review', 'Copyediting', 'Production'];
        const roles = async (p, label) => {
            const tab = new RolesTab(page, p, {stages}); await tab.goto(); const out = {columns: await tab.columns()};
            for (const n of await tab.rowNames()) { const st = await tab.boxStates(n); out[n] = {level: flat(await tab.level(n).innerText().catch(() => null)), stages: Object.entries(st).filter(([, v]) => v && v.checked).map(([s]) => s), boxes: Object.values(st).filter(Boolean).length}; }
            await snap(page, `created-roles-${label}`); return out;
        };
        await as(page, 'mgr'); await step('scratch', async () => fact('roles, scratch context', await roles(S.path, 'scratch')));
        await as(page, 'admin');
        await step('created', async () => {
            const h = new HostedJournalsPage(page, W); await h.goto(); const w = await h.openCreate(); const p = tag('u32vk1c');
            await w.type(w.title(), `U32 created ${p}`); await w.type(w.initials(), 'UC'); await w.type(w.contactName, 'Cleo Contact'); await w.type(w.contactEmail, `${p}@mail.test`); await w.type(w.path, p);
            await w.country.selectOption('CA'); if (!(await w.languageBox('en').isChecked())) await w.languageBox('en').check(); await w.primaryChoice('en').check();
            const a = await w.pressSave(); fact('created', {path: p, status: a.status()}); await idle(page); await page.waitForTimeout(1500);
            fact('roles, created on screen', await roles(p, 'created'));
        });
    });

    // ================================================================================================ admin
    // The site administrator left with a role other than Journal Manager (the manager role ended in the database, as their "Edit" page ends it).
    await part('admin', async (page) => {
        for (const role of ['copyeditor', 'sectionEditor']) await step(`admin as ${role}`, async () => {
            const t = tag('u32vk1a');
            const c = await app.api.createContext({tag: t, context: {name: `U32 K1 admin ${t}`, acronym: 'U32A', contactName: 'K1 Contact', contactEmail: `${t}contact@mail.test`}, users: [{username: 'admin', roles: [role]}, {username: `${t}au`, givenName: 'Ava', familyName: 'Author', roles: ['author']}]});
            const cp = c.path || t;
            const mk = async (n, participants) => (await app.api.createSubmission({tag: `${t}${n}`, context: cp, submitter: `${t}au`, title: `Admin ${n} ${t}`, decisions: isOMP ? ['skipInternalReview', 'accept'] : ['sendExternalReview', 'accept'], participants})).submissionId;
            const free = await mk('free', []), assigned = await mk('assigned', [{username: 'admin', role}]);
            const at = (id) => app.url(`/index.php/${cp}/dashboard/editorial?workflowSubmissionId=${id}`);
            await signIn(page, 'admin', {contextPath: cp}); await idle(page); current = null;
            fact(`${role} beside Journal Manager, not assigned`, slim(await openAt(page, at(free), 'Copyediting', `admin-${role}-before`)));
            sql(app, `update user_user_groups set date_end = now() - interval '1 day' where date_end is null and user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where role_id = 16 and context_id = (select ${app.contextTables.id} from ${app.contextTables.table} where path = '${cp}'))`);
            await signIn(page, 'admin', {contextPath: cp}); await idle(page);
            fact(`${role} alone, not assigned`, slim(await openAt(page, at(free), 'Copyediting', `admin-${role}-free`)));
            fact(`${role} alone, assigned`, slim(await openAt(page, at(assigned), 'Copyediting', `admin-${role}-assigned`)));
        });
    });

    // ================================================================================================ turned
    await part('turned', async (page) => {
        const t = tag('u32vk1d');
        const c = await app.api.createContext({tag: t, context: {name: `U32 K1 turned ${t}`, acronym: 'U32D', contactName: 'K1 Contact', contactEmail: `${t}contact@mail.test`}, users: [{username: `${t}de`, givenName: 'Dee', familyName: 'Designer', roles: ['designer']}, {username: `${t}in`, givenName: 'Ina', familyName: 'Indexer', roles: ['indexer']}, {username: `${t}au`, givenName: 'Ava', familyName: 'Author', roles: ['author']}]});
        const cp = c.path || t;
        const id = (await app.api.createSubmission({tag: `${t}s`, context: cp, submitter: `${t}au`, title: `Turned ${t}`, decisions: isOMP ? ['skipInternalReview', 'accept'] : ['sendExternalReview', 'accept'], participants: [{username: `${t}de`, role: 'designer'}, {username: `${t}in`, role: 'indexer'}]})).submissionId;
        for (const k of ['de', 'in']) await step(`turned ${k}`, async () => { await signIn(page, `${t}${k}`, {contextPath: cp}); await idle(page); current = null; fact(k, slim(await openAt(page, app.url(`/index.php/${cp}/dashboard/editorial?workflowSubmissionId=${id}`), 'Copyediting', `turned-${k}`))); });
    });

    // ================================================================================================ ops
    await part('ops', async (page) => {
        for (const k of ['mgr', 'se', 'au']) await step(`ops ${k}`, async () => {
            await as(page, k);
            const a = k === 'au' ? mine : ed;
            for (const key of [null, 'workflow_4', 'workflow_5']) { await page.goto(a(sub.P.id, key)); await idle(page); await page.waitForTimeout(1000); const r = await read(page); await snap(page, `ops-${k}-${key || 'landing'}`); fact(`${k} ${key || 'landing'}`, {...brief(r), menu: r.menu, url: r.url}); }
        });
    });
});
