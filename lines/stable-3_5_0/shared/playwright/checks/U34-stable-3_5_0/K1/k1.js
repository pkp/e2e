// U34 on stable-3_5_0, claim check chunk K1: the decision wizard's page, which pages each decision has, who opens it and when.
// Spec lines/stable-3_5_0/docs/specs/U34-editorial-decision-recording.md: Purpose, Actors & permissions, Rules 1, 2 and 12,
// Cross-feature interactions; register A1, A2, A6, A11, OPS1; notes v1, v2, v3, v4, v16, v17.
//
// One scratch context per app and run (tag u34vk1<run>…; on a journal a second one that charges a publication fee). Phases
// (PHASES=…, default all, in this order). `seed` writes outFile('k1-seed.json'), which every other phase reads, so a phase
// alone needs a seed of the same PROBE_RUN; each phase seeds its own submissions, so one can be run again:
//   seed      the context and its accounts, one or more per permission level
//   gates     every account at the wizard's typed address, one submission per stage; the editors' decision buttons there
//   roles     each deciding account records "Decline Submission" by its button; an assigned Production Editor "Send To Production"
//   page      Rule 1: heading, rail, breadcrumb, narrow window, the ways out with a changed letter
//   pages     Rule 2: every decision button of every stage, walked
//   reviewers "Notify Reviewers" by the state of the round's one reviewer
//   noauthor  A2: no Author assigned, or a disabled one
//   refuse    Rule 12's refusals, by address, and a page reopened after the submission moved on
//   pub       published and scheduled submissions (v3), unknown numbers (v4)
//   revert    A6: Back, reload, second tab, never declined, a revisions request dropped
//   round     A11: decisions typed with a past round's number, recorded
//   stale     v16: the password changed in another browser
//   limited   v17 (OPS), and an editor limited to recommendations on "Send for Review" (OJS, OMP)
//   disc      v1: the discussion windows
//   out       Actors "Read the outcome": a revision decision and a recommendation, read by who gets them
//   fee       (OJS) "Request Payment"
//   letter    Actors rows "To", "Skip", "Attach files…", "Choose the files" as every kind of deciding account
//   extra     what the gates left open, recorded: a manager who is the submission's Author pressing a decision button; a
//             past round's "Request Revisions" as its Author sees it; a deciding editor's typed "Recommend Accept"
//
// Run (each app twice, on the scenario fleet; PROBE_RUN=s1, then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U34-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U34-stable-3_5_0/K1/k1.js
// Facts: k1-facts-<run>-<app>.json; each screen <phase>-<label>-<run>-<app>.json / .png; phases that died: k1-summary.
// Reads lib.js beside it; no assertions.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, record, note, idle, tag, outFile, sql} = require('../../../probe');
const {REPO, PDF, MD, D, flat, strip, wfInfo, wizInfo, windows, tools} = require('./lib.js');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'gates', 'roles', 'page', 'pages', 'reviewers', 'noauthor', 'refuse', 'pub', 'revert', 'round', 'stale', 'limited', 'disc', 'out', 'fee', 'letter', 'extra'];
const PHASES = process.env.PHASES ? process.env.PHASES.split(',') : ALL;
const on = (p) => PHASES.includes(p);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const facts = {}, summary = {};
    const fact = (k, v) => { facts[k] = v; record('k1-facts', {[k]: v}, {merge: true}); console.log(`[k1 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 420)); };
    async function sect(name, fn) {
        const t0 = Date.now();
        try { await fn(); summary[name] = {ok: true}; } catch (e) { summary[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 5).join(' | ').slice(0, 900)}; console.log(`[${name} FAILED]`, summary[name].error); }
        summary[name].s = Math.round((Date.now() - t0) / 1000); record('k1-summary', {[name]: summary[name]}, {merge: true});
    }
    const seedFile = outFile('k1-seed.json');
    // key: [scenario role keys, given name, family name]; the key is the username's ending
    const PEOPLE = isOPS ? {mg: [['manager'], 'Mira', 'Manager'], ma: [['manager', 'author'], 'Manu', 'Both'], se: [['sectionEditor'], 'Sela', 'Deciding'], sn: [['sectionEditor'], 'Nils', 'Unassigned'], sr: [['sectionEditor'], 'Rec', 'Recommender'], eb: [['editorialBoardMember'], 'Eb', 'Board'], au: [['author'], 'Ava', 'Author'], a2: [['author'], 'Bea', 'Other'], dz: [['author'], 'Dora', 'Disabled'], rd: [['reader'], 'Ro', 'Reader']}
        : {mg: [['manager'], 'Mira', 'Manager'], ma: [['manager', 'author'], 'Manu', 'Both'], ed: [['editor'], 'Edda', 'Editor'], ea: [['editor'], 'Eamon', 'Assigned'], el: [['editor'], 'Elia', 'Limited'], pe: [['productionEditor'], 'Pete', 'Production'], pa: [['productionEditor'], 'Pam', 'Prodassigned'],
            se: [['sectionEditor'], 'Sela', 'Deciding'], sn: [['sectionEditor'], 'Nils', 'Unassigned'], sr: [['sectionEditor'], 'Rec', 'Recommender'], ...(isOJS ? {ge: [['guestEditor'], 'Gus', 'Guest'], gn: [['guestEditor'], 'Gail', 'Guestaway'], gl: [['guestEditor'], 'Glen', 'Guestlimited'], sm: [['subscriptionManager'], 'Sam', 'Subs']} : {ve: [['volumeEditor'], 'Val', 'Volume'], ca: [['chapterAuthor'], 'Cho', 'Chapter'], i1: [['internalReviewer'], 'Ivo', 'Internal'], i2: [['internalReviewer'], 'Ina', 'Second']}),
            ce: [['copyeditor'], 'Cora', 'Copy'], le: [['layoutEditor'], 'Leo', 'Layout'], pr: [['proofreader'], 'Pia', 'Proof'], fc: [['funding'], 'Fay', 'Funding'], ix: [['indexer'], 'Ike', 'Index'], ds: [['designer'], 'Des', 'Design'], mk: [['marketing'], 'Max', 'Market'], eb: [['editorialBoardMember'], 'Eb', 'Board'],
            au: [['author'], 'Ava', 'Author'], a2: [['author'], 'Bea', 'Other'], dz: [['author'], 'Dora', 'Disabled'], tr: [['translator'], 'Tia', 'Translate'], rd: [['reader'], 'Ro', 'Reader'], r1: [['externalReviewer'], 'Rae', 'Reviewer'], r2: [['externalReviewer'], 'Rob', 'Refereed']};
    if (on('seed')) await sect('seed', async () => {
        const t = tag(`u34vk1${RUN}`);
        const users = Object.entries(PEOPLE).map(([k, [roles, givenName, familyName]]) => ({username: `${t}${k}`, roles, givenName, familyName, ...(k === 'dz' ? {disabled: true} : {})}));
        const base = {tag: t, context: {name: `Wizard ${t}`, acronym: 'WIZ', contactName: 'K1 Contact', contactEmail: `${t}c@mail.test`}, users, ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}), ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]} : {})};
        await app.api.createContext(base); const st = {t};
        if (isOJS) { const f = `${t}fee`; await app.api.createContext({tag: f, context: {name: `Fee ${f}`, acronym: 'FEE', contactName: 'K1 Contact', contactEmail: `${f}c@mail.test`}, users: [{username: `${f}ed`, roles: ['editor'], givenName: 'Fee', familyName: 'Editor'}, {username: `${f}au`, roles: ['author'], givenName: 'Fia', familyName: 'Author'}], payments: {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Pay by transfer.', publicationFee: 100}}); st.fee = f; }
        fs.writeFileSync(seedFile, JSON.stringify(st, null, 2)); fact('seed', st);
        note(`ccK1 [${app.name}] ${RUN}: scratch context ${t}`);
    });
    const {t, fee} = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    if (PHASES.length === 1 && on('seed')) return;
    const u = (k) => (k === 'admin' ? 'admin' : `${t}${k}`), nm = (k) => PEOPLE[k].slice(1).join(' '), mailOf = (k) => `${u(k)}@mail.test`;
    const ROLE = {se: 'sectionEditor', sr: 'sectionEditor', ge: 'guestEditor', gl: 'guestEditor', ea: 'editor', el: 'editor', pa: 'productionEditor', ce: 'copyeditor', le: 'layoutEditor', pr: 'proofreader', fc: 'funding', ix: 'indexer', ds: 'designer', mk: 'marketing', dz: 'author'};
    const P = (...keys) => keys.filter((k) => PEOPLE[k]).map((k) => ({username: u(k), role: ROLE[k], ...(['sr', 'gl', 'el'].includes(k) ? {recommendOnly: true} : {})}));
    let n = 0;
    /** One submission; `key` names it on screen (its title starts with it). */
    async function mk(key, spec = {}, ctx = t, who = 'au') {
        const title = `${cap(key)} study ${t}${++n}`;
        const r = await app.api.createSubmission({tag: `${t}${key}${n}`.toLowerCase(), context: ctx, submitter: ctx === t ? u(who) : `${ctx}${who}`, title, participants: ctx === t ? P('se') : [], ...spec});
        return {id: r.submissionId, title, rounds: (r.reviewRounds || []).map((x) => x.id)};
    }
    const EXT = 'sendExternalReview', SKIP = 'skipExternalReview', PROD = 'sendToProduction';
    const round = (...rv) => ({reviewers: rv.map(([k, status = 'completed', more = {}]) => ({username: u(k), status, ...more}))});
    const iss = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {};
    const db = (id) => ({submission: sql(app, `select stage_id, status from submissions where submission_id=${id}`), decisions: sql(app, `select decision, coalesce(review_round_id,0), stage_id from edit_decisions where submission_id=${id} order by edit_decision_id`).split('\n').filter(Boolean), rounds: isOPS ? [] : sql(app, `select review_round_id, stage_id, round, status from review_rounds where submission_id=${id} order by review_round_id`).split('\n').filter(Boolean)});
    const mails = (k, title, since) => app.mail.count({to: mailOf(k), contains: title, ...(since ? {since} : {})}).catch((e) => flat(e.message, 120));

    const {page, close} = await launch(app);
    const bad = [], sent = [], asked = [];
    const watch = (p) => {
        p.on('response', (r) => { const q = r.request(); if (r.status() >= 400) bad.push(`${r.status()} ${q.method()} ${strip(r.url())}`); if (q.method() !== 'GET' && /\/api\/v1\//.test(r.url())) sent.push(`${r.status()} ${q.headers()['x-http-method-override'] || q.method()} ${strip(r.url()).replace(/^.*\/api\/v1/, '')}`); });
        p.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    };
    watch(page);
    const sees = {mark: () => [bad.length, sent.length, asked.length], since: ([b, s, a]) => ({bad: bad.slice(b), sent: sent.slice(s), asked: asked.slice(a)})};
    const T = tools(app, page, t, sees);

    if (on('gates')) await sect('gates', async () => {
        const all = P('se', 'sr', 'ge', 'gl', 'ea', 'el', 'pa', 'ce', 'le', 'pr', 'fc', 'ix', 'ds', 'mk');
        const S = isOPS ? {prod: {s: await mk('prod', {participants: all}), d: D.INITIAL_DECLINE, key: 'workflow_5'}} : {
            sub: {s: await mk('sub', {participants: all}), d: D.INITIAL_DECLINE}, rev: {s: await mk('rev', {participants: all, decisions: [EXT], reviewRounds: [round(['r1'])]}), d: D.DECLINE},
            copy: {s: await mk('copy', {participants: all, decisions: [SKIP]}), d: D.SEND_TO_PRODUCTION}, prod: {s: await mk('prod', {participants: all, decisions: [SKIP, PROD]}), d: D.BACK_FROM_PRODUCTION}};
        const mine = {s: await mk('own', {participants: []}, t, 'ma'), d: D.INITIAL_DECLINE};
        const alone = isOPS ? null : {s: await mk('alone', {participants: P('sr'), decisions: [EXT], reviewRounds: [round(['r1'])]}), d: D.RECOMMEND_ACCEPT};
        fact('gates:subs', {S, mine, alone});
        const editors = ['admin', 'mg', 'ed', 'ea', 'el', 'pe', 'pa', 'se', 'sn', 'sr', 'ge', 'gn', 'gl'];
        for (const k of ['admin', ...Object.keys(PEOPLE).filter((x) => x !== 'dz')]) {
            const o = {}; await T.as(u(k));
            for (const [name, x] of Object.entries(S)) {
                const r = await T.typed(x.s.id, x.d, name === 'rev' ? x.s.rounds[0] : null, `gates-${k}-${name}`); o[name] = r.wizard ? `WIZARD ${r.h1}` : `${r.status} ${r.sentence}`;
                if (editors.includes(k)) { const i = await T.open(x.s.id, `gates-${k}-${name}-workflow`, x.key); o[`${name} buttons`] = i.panel ? i.actions : null; if (!i.panel || i.others.length) o[`${name} window`] = (i.others || []).map((w) => w.slice(0, 200)); if (k === 'sr' || k === 'el' || k === 'gl') o[`${name} recommendation`] = i.recommendation; }
            }
            if (editors.includes(k) && !isOPS) { const r = await T.typed(S.rev.s.id, D.RECOMMEND_ACCEPT, S.rev.s.rounds[0], `gates-${k}-recommend`); o.recommend = r.wizard ? `WIZARD ${r.h1}` : `${r.status} ${r.sentence}`; }
            if (k === 'sr' && alone) { const i = await T.open(alone.s.id, 'gates-sr-alone-workflow'); const r = await T.typed(alone.s.id, D.RECOMMEND_ACCEPT, alone.s.rounds[0], 'gates-sr-alone-typed'); o.alone = {buttons: i.actions, recommendation: i.recommendation, typed: `${r.status} ${r.h1 || r.sentence}`}; }
            if (k === 'ma') { const r = await T.typed(mine.s.id, mine.d, null, 'gates-ma-own'); const i = await T.open(mine.s.id, 'gates-ma-own-workflow', isOPS ? 'workflow_5' : 'workflow_1'); o.own = {typed: r.wizard ? `WIZARD ${r.h1}` : r.sentence, buttons: i.actions, windows: i.others}; }
            fact(`gates:${k}`, o);
        }
        if (isOMP) for (const k of ['sr', 'se']) { await T.as(u(k)); for (const [nm2, d] of [['Send to Internal Review', D.INTERNAL_REVIEW], ['Send to External Review', D.SKIP_INTERNAL_REVIEW], ['Accept and Skip Review', D.SKIP_EXTERNAL_REVIEW]]) { const r = await T.typed(S.sub.s.id, d, null, `gates-${k}-press-${d}`); fact(`gates:${k}:${nm2}`, r.wizard ? `WIZARD ${r.h1}` : r.sentence); } }
        if (isOJS) { await T.as(u('sr')); for (const [nm2, d] of [['Send for Review', D.EXTERNAL_REVIEW], ['Accept and Skip Review', D.SKIP_EXTERNAL_REVIEW]]) { const r = await T.typed(S.sub.s.id, d, null, `gates-sr-typed-${d}`); fact(`gates:sr:${nm2}`, r.wizard ? `WIZARD ${r.h1}` : r.sentence); } }
    });

    if (on('roles')) await sect('roles', async () => {
        for (const k of ['admin', 'mg', 'ed', 'ea', 'pe', 'se', 'ge'].filter((x) => x === 'admin' || PEOPLE[x])) {
            const s = await mk(`role${k}`, {participants: P(...(['ea', 'se', 'ge'].includes(k) ? [k] : []))}); await T.as(u(k)); await T.open(s.id, `roles-${k}-workflow`, isOPS ? 'workflow_5' : null);
            const p = await T.press('Decline Submission', `roles-${k}`); const o = {pressed: p.pressed || p, url: p.url}; if (p.url) o.recorded = await T.record(`roles-${k}`); await T.open(s.id, `roles-${k}-reopened`, isOPS ? 'workflow_5' : null); const i = await wfInfo(page); o.reopened = {header: i.header, actions: i.actions}; o.db = db(s.id); fact(`roles:${k}`, o);
        }
        if (isOPS) return;
        const s = await mk('rolepa', {participants: P('pa'), decisions: [SKIP]}); await T.as(u('pa')); await T.open(s.id, 'roles-pa-workflow'); const p = await T.press('Send To Production', 'roles-pa'); const o = {p}; if (p.url) o.recorded = await T.record('roles-pa'); o.db = db(s.id); fact('roles:pa', o);
    });

    if (on('page')) await sect('page', async () => {
        const long = `Page study with a title that runs on well past the fifty characters of the breadcrumb ${t}`;
        const s = await mk('page', {title: long, ...(isOPS ? {} : {decisions: [EXT], reviewRounds: [round(['r1'], ['r2'])]})}); const key = isOPS ? 'workflow_5' : null; const btn = isOPS ? 'Decline Submission' : 'Accept Submission';
        await T.as(u('se')); await T.open(s.id, 'page-workflow', key); const from = strip(page.url()); const p = await T.press(btn, 'page'); const w = await T.read('page-first'); const o = {from, pressed: p.url, first: w};
        delete o.first.text; o.dialogOpen = await page.locator('[role=dialog]:visible').count();
        if (!isOPS) {
            const plain = page.locator('ol.pkpSteps__buttons > li').filter({hasText: 'Select Files'}).locator('.pkpSteps__step__label').first(); await plain.click({timeout: 5000}).catch((e) => { o.plainClick = flat(e.message, 160); }); await page.waitForTimeout(500); o.afterPlainClick = (await wizInfo(page)).h1;
            await page.getByRole('button', {name: 'Continue', exact: true}).click(); const b = await T.read('page-second'); o.second = {h1: b.h1, rail: b.rail, footer: b.footer, panel: b.panel};
            await page.getByRole('button', {name: 'Skip this email', exact: true}).click(); await page.waitForTimeout(500); const c = await T.read('page-after-skip'); o.afterSkip = {h1: c.h1, rail: c.rail, footer: c.footer, panel: c.panel};
            await page.locator('ol.pkpSteps__buttons > li').filter({hasText: 'Notify Authors'}).getByRole('button').click(); await page.waitForTimeout(500); const d = await T.read('page-back-by-rail'); o.byRail = {h1: d.h1, rail: d.rail, footer: d.footer};
            for (const px of [800, 480]) {
                await page.setViewportSize({width: px, height: 900}); await page.waitForTimeout(900); const e = await T.read(`page-narrow-${px}`), unfold = page.locator('.pkpSteps__controls button'); o[`narrow ${px}`] = {rail: e.rail, count: e.count, unfold: await unfold.count()};
                if (await unfold.count()) { await unfold.first().click(); await page.waitForTimeout(500); const f = await T.read(`page-narrow-${px}-unfolded`); o[`unfolded ${px}`] = {rail: f.rail, count: f.count}; await unfold.first().click(); }
            }
            await page.setViewportSize({width: 1280, height: 900}); await page.waitForTimeout(900); o.wideAgain = (await wizInfo(page)).rail;
        } else { await page.setViewportSize({width: 480, height: 900}); await page.waitForTimeout(900); const e = await T.read('page-narrow'); o.narrow = {rail: e.rail, count: e.count}; await page.setViewportSize({width: 1280, height: 900}); await page.waitForTimeout(700); }
        // the ways out, the subject changed and unsaved each time
        const subject = () => page.locator('.pkpStep:not([hidden]) input[id*="ubject"]').first(); const change = async (caret) => { await subject().click(); await subject().pressSequentially(' changed'); if (!caret) await page.locator('main h1').first().click(); await page.waitForTimeout(300); };
        const again = async (l) => { if (!T.isWizard()) { await T.open(s.id, `page-${l}-workflow`, key); await T.press(btn, `page-${l}`); } };
        o.ways = {};
        for (const [l, caret, go] of [['breadcrumb Dashboard', false, () => page.locator('nav.app__breadcrumbs a').first().click()], ['breadcrumb submission', true, () => page.locator('nav.app__breadcrumbs a').nth(1).click()], ['Back', false, () => page.goBack()], ['reload', true, () => page.reload()], ['side menu', false, async () => { const a = page.getByRole('link', {name: /Assigned to me/}).first(); if (!(await a.isVisible().catch(() => false))) await page.getByText('Editor Dashboard', {exact: true}).first().click({timeout: 8000}); await a.click({timeout: 8000}); }]]) {
            await again(l.replace(/ /g, '')); await change(caret); const m = sees.mark(); await go().catch((e) => { o.ways[`${l} error`] = flat(e.message, 160); }); await page.waitForTimeout(1200); await idle(page).catch(() => {}); const i = await wizInfo(page);
            o.ways[l] = {asked: sees.since(m).asked, windows: (await windows(page)).map((x) => `${x.name}`), url: strip(page.url()), h1: i.h1, subject: T.isWizard() ? await subject().inputValue().catch(() => null) : undefined}; await T.snap(`page-way-${l.replace(/ /g, '-')}`);
        }
        await again('cancel'); await change(true); o.cancel = await T.cancel('page'); o.db = db(s.id); fact('page', o);
    });

    /** Each button of the open stage pressed and walked; `list` is [button, choice]. */
    async function buttons(label, id, list, key) {
        const o = {}; const i = await T.open(id, `${label}-workflow`, key); o.actions = i.actions; o.header = i.header; o.tables = i.tables;
        for (const [b, choice] of list) { const l = `${label}-${b.toLowerCase().replace(/[^a-z]+/g, '')}${choice == null ? '' : choice}`; await T.open(id, `${l}-workflow`, key); const p = await T.press(b, l, choice); o[`${b}${choice == null ? '' : ` › ${choice + 1}`}`] = T.isWizard() ? {...p, pages: await T.walk(l), cancel: (await T.cancel()).landed} : p; }
        return o;
    }
    const REVIEW = [['Accept Submission'], ['Request Revisions', 0], ['Request Revisions', 1], ['Create New Review Round'], ['Decline Submission']];
    if (on('pages')) await sect('pages', async () => {
        if (isOPS) {
            const q = await mk('queued'), x = await mk('declined', {decisions: ['decline']}); await T.as(u('mg'));
            fact('pages:queued', await buttons('pages-queued', q.id, [['Decline Submission']], 'workflow_5')); fact('pages:declined', await buttons('pages-declined', x.id, [['Revert Decline']], 'workflow_5'));
            await T.press('Decline Submission', 'pages-attach'); await T.open(q.id, 'pages-attach-workflow', 'workflow_5'); await T.press('Decline Submission', 'pages-attach'); await page.getByRole('button', {name: 'Attach Files', exact: true}).first().click(); await page.waitForTimeout(900); const w = (await windows(page)).pop(); await T.snap('pages-attach-window'); fact('pages:attach', w); return;
        }
        const files = [{file: 'article.pdf'}, {file: 'notes.md'}]; const first = isOMP ? 'Send to External Review' : 'Send for Review';
        const s = await mk('sub', {files}); await T.as(u('se')); fact('pages:submission', await buttons('pages-sub', s.id, [[first], ...(isOMP ? [['Send to Internal Review']] : []), ['Accept and Skip Review'], ['Decline Submission']]));
        const x = await mk('declined', {decisions: ['initialDecline']}); fact('pages:declined', await buttons('pages-declined', x.id, [['Revert Decline']]));
        const r = await mk('review', {decisions: [EXT], reviewRounds: [round(['r1'])], participants: P('se', 'sr')}); await T.open(r.id, 'pages-review-files'); await T.panel().getByRole('button', {name: 'Upload', exact: true}).first().click(); await T.upload(MD); fact('pages:review', await buttons('pages-review', r.id, REVIEW));
        const xr = await mk('revdeclined', {decisions: [EXT, 'decline'], reviewRounds: [round(['r1'])]}); fact('pages:review declined', await buttons('pages-revdeclined', xr.id, [['Revert Decline']]));
        const e = await mk('copy', {decisions: [SKIP]}); await T.open(e.id, 'pages-copy-files'); await T.uploadInto(0, MD).catch((err) => fact('pages:copy upload 0 error', flat(err.message, 300))); await T.open(e.id, 'pages-copy-files1'); await T.uploadInto(1, PDF).catch((err) => fact('pages:copy upload 1 error', flat(err.message, 300))); fact('pages:copyediting', await buttons('pages-copy', e.id, [['Send To Production'], ['Cancel Copyediting']]));
        const pd = await mk('prod', {decisions: [SKIP, PROD]}); fact('pages:production', await buttons('pages-prod', pd.id, [['Back To Copyediting']]));
        await T.as(u('sr')); fact('pages:recommend', await buttons('pages-rec', r.id, [['Recommend Accept'], ['Recommend Decline'], ['Recommend Revisions', 0], ['Recommend Revisions', 1]]));
        if (!isOMP) return;
        const v = await mk('internal', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', ...round(['i1'])}], participants: P('se', 'sr')}); await T.as(u('sr'));
        fact('pages:internal recommend', await buttons('pages-irec', v.id, [['Recommend Accept'], ['Recommend Decline'], ['Recommend Revisions'], ['Recommend Send to External Review']]));
        await T.as(u('se')); await T.open(v.id, 'pages-internal-request-workflow'); await T.press('Request Revisions', 'pages-internal-request'); fact('pages:internal request recorded', await T.record('pages-internal-request'));
        await T.as(u('au')); const i = await T.open(v.id, 'pages-internal-author', null, 'mySubmissions'); fact('pages:internal author before', {actions: i.actions, tables: i.tables}); await T.panel().getByRole('button', {name: 'Upload revisions', exact: true}).first().click(); await T.upload(MD); await page.reload(); await T.settlePanel(); const j = await T.readPanel('pages-internal-author-after'); fact('pages:internal author after', {tables: j.tables});
        await T.as(u('se')); fact('pages:internal', await buttons('pages-internal', v.id, [['Send to External Review'], ['Accept Submission'], ['Request Revisions'], ['Create New Review Round'], ['Decline Submission']]));
        const w = await mk('internalopen', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', ...round(['i1', 'invited'])}]}); fact('pages:internal open', await buttons('pages-iopen', w.id, [['Accept Submission'], ['Cancel Review Round']]));
        const y = await mk('internaldeclined', {decisions: ['sendInternalReview', 'declineInternal'], reviewRounds: [{stage: 'internal', ...round(['i1'])}]}); fact('pages:internal declined', await buttons('pages-ideclined', y.id, [['Revert Decline']]));
    });

    if (on('reviewers') && !isOPS) await sect('reviewers', async () => {
        const {ReadReviewWindow} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/pages/ReadReviewPages.js'));
        await T.as(u('se')); const one = {none: [], invited: [['r1', 'invited']], accepted: [['r1', 'accepted']], declined: [['r1', 'declined']], completed: [['r1']], viewed: [['r1']], confirmed: [['r1', 'completed', {confirmed: true}]], thanked: [['r1', 'completed', {confirmed: true}]], unassigned: [['r1', 'invited']], cancelled: [['r1', 'accepted']], 'invited and completed': [['r1', 'invited'], ['r2']], 'invited and declined': [['r1', 'invited'], ['r2', 'declined']]};
        for (const [k, rv] of Object.entries(one)) {
            const l = `reviewers-${k.replace(/ /g, '')}`, s = await mk(k.replace(/ /g, ''), {decisions: [EXT], reviewRounds: [round(...rv)]}); let i = await T.open(s.id, `${l}-before`); const o = {rowBefore: (i.tables.find((x) => /Reviewers/.test(x.name)) || {}).rows};
            const row = () => T.panel().locator('tr').filter({hasText: nm('r1')}).first();
            if (k === 'viewed') { await row().getByRole('button', {name: 'Read Review', exact: true}).click(); const w = new ReadReviewWindow(page); await w.dialog().waitFor({timeout: 30000}); await idle(page); await page.waitForTimeout(800); await w.dialog().locator('a:visible').filter({hasText: /^\s*Cancel\s*$/}).first().click(); await page.waitForTimeout(900); }
            if (k === 'thanked') { await row().getByRole('button', {name: 'Thank Reviewer', exact: true}).click(); const f = page.locator('form#sendThankYouForm'); await f.locator('.tox-tinymce').waitFor({timeout: 30000}); await idle(page); await page.waitForTimeout(1200); await f.getByRole('button', {name: 'Thank Reviewer', exact: true}).click(); await page.waitForTimeout(1500); await idle(page); }
            if (k === 'unassigned' || k === 'cancelled') { await row().getByRole('button', {name: /More Actions/}).first().click(); await page.waitForTimeout(400); o.menu = await page.getByRole('menuitem').allInnerTexts(); await page.getByRole('menuitem', {name: /^\s*(Unassign|Cancel) Reviewer/}).first().click(); const f = page.locator('form#unassignReviewerForm'); await f.waitFor({timeout: 30000}); await idle(page); await page.waitForTimeout(1200); await f.getByRole('button', {name: /^(Unassign|Cancel) Reviewer$/}).last().click(); await page.waitForTimeout(1500); await idle(page); }
            i = await T.open(s.id, `${l}-workflow`); o.row = (i.tables.find((x) => /Reviewers/.test(x.name)) || {}).rows; o.actions = i.actions;
            for (const b of ['Accept Submission', 'Decline Submission', 'Cancel Review Round']) { if (!i.actions.includes(b)) { o[b] = 'no button'; if (b === 'Cancel Review Round') { const r = await T.typed(s.id, D.CANCEL_REVIEW_ROUND, s.rounds[0], `${l}-cancel-typed`); o['Cancel Review Round typed'] = r.wizard ? r.rail : `${r.status} ${r.h1 || r.sentence}`; } continue; } await T.open(s.id, `${l}-w`); await T.press(b, l); const w = await T.read(`${l}-${b.split(' ')[0].toLowerCase()}`); o[b] = w.rail; }
            await T.open(s.id, `${l}-w`); await T.press('Request Revisions', l, 0); o['Request Revisions'] = (await T.read(`${l}-request`)).rail; fact(`reviewers:${k}`, o);
        }
    });

    if (on('noauthor')) await sect('noauthor', async () => {
        const st = isOPS ? [['decline', {}, [['Decline Submission'], ['Revert Decline']]]] : [['decline', {}, [['Decline Submission'], ['Revert Decline']]], ['copy', {decisions: [SKIP]}, [['Cancel Copyediting']]], ['prod', {decisions: [SKIP, PROD]}, [['Back To Copyediting']]]];
        const key = isOPS ? 'workflow_5' : null; await T.as(u('mg'));
        for (const why of ['removed', 'disabled']) for (const [k, spec, list] of st) {
            const s = await mk(`${why}${k}`, spec, t, why === 'disabled' ? 'dz' : 'au'); const o = {}; await T.open(s.id, `noauthor-${why}-${k}-workflow`, key); if (why === 'removed') o.removed = await T.removeParticipant(nm('au'));
            const since = new Date(); for (const [b] of list) { const l = `noauthor-${why}-${k}-${b.split(' ')[0].toLowerCase()}`; const i = await T.open(s.id, `${l}-workflow`, key); o.participants = i.participants; const p = await T.press(b, l); const w = await T.read(`${l}-page`); o[b] = {pressed: p, h1: w.h1, sentence: w.sentence, rail: w.rail, footer: w.footer, panel: w.panel, text: w.text, recorded: await T.record(l)}; }
            const i = await T.open(s.id, `noauthor-${why}-${k}-after`, key); o.after = {header: i.header, actions: i.actions}; o.log = await T.log(`noauthor-${why}-${k}-log`); o.db = db(s.id); o.mail = await mails(why === 'disabled' ? 'dz' : 'au', s.title, since); o.mailEver = await mails(why === 'disabled' ? 'dz' : 'au', s.title); fact(`noauthor:${why}:${k}`, o);
        }
        if (isOPS) return;
        const s = await mk('noauthorreview', {decisions: [EXT], reviewRounds: [round(['r1'])]}); await T.open(s.id, 'noauthor-review-workflow'); await T.removeParticipant(nm('au')); await T.open(s.id, 'noauthor-review-workflow2'); fact('noauthor:review', await buttons('noauthor-review', s.id, [['Accept Submission'], ['Create New Review Round'], ['Decline Submission']]));
    });

    if (on('refuse')) await sect('refuse', async () => {
        const o = {}; const say = (r) => (r.wizard ? `WIZARD ${r.h1}` : `${r.status} ${r.h1 || ''} ${r.sentence} [${r.url.slice(-120)}]`);
        if (isOPS) {
            const s = await mk('refuse'); for (const k of ['mg', 'se']) { await T.as(u(k)); for (const d of [1, 2, 3, 6, 7, 9, 12, 15, 17, 29, 30, 33, 34, 35, 99, 0]) o[`${k} ${d}`] = say(await T.typed(s.id, d, null, `refuse-${k}-${d}`)); o[`${k} no number`] = await page.goto(T.url(`/decision/record/${s.id}`)).then(async (r) => `${r.status()} ${flat(await page.locator('body').innerText(), 300)}`); o[`${k} revert on queued`] = say(await T.typed(s.id, D.REVERT_INITIAL_DECLINE, null, `refuse-${k}-16`)); } fact('refuse', o); return;
        }
        const s = await mk('refuse', {decisions: [EXT], reviewRounds: [round(['r1']), round(['r2', 'invited'])]}), other = await mk('other', {decisions: [EXT], reviewRounds: [round(['r1'])]}), sb = await mk('stage'), mv = await mk('moved');
        await T.as(u('mg'));
        for (const [name, id, d, r] of [['accept, no round', s.id, D.ACCEPT], ['accept, missing round', s.id, D.ACCEPT, 999999], ["accept, another submission's round", s.id, D.ACCEPT, other.rounds[0]], ['decline (review), no round', s.id, D.DECLINE], ['new round, no round', s.id, D.NEW_EXTERNAL_ROUND], ['recommend, no round', s.id, D.RECOMMEND_ACCEPT], ['cancel round, round 1 of 2 (review completed)', s.id, D.CANCEL_REVIEW_ROUND, s.rounds[0]], ['submission-stage decline in review', s.id, D.INITIAL_DECLINE], ['send to production in review', s.id, D.SEND_TO_PRODUCTION], ['accept in submission', sb.id, D.ACCEPT, s.rounds[0]], ['back to copyediting in submission', sb.id, D.BACK_FROM_PRODUCTION], ['revert (review) on an active round', s.id, D.REVERT_DECLINE, s.rounds[1]], ['0', sb.id, 0], ['33', sb.id, 33], ['99', sb.id, 99]]) o[name] = say(await T.typed(id, d, r, `refuse-${name.replace(/[^a-z0-9]+/gi, '-')}`));
        o['no decision in the address'] = await page.goto(T.url(`/decision/record/${sb.id}`)).then(async (r) => `${r.status()} ${flat(await page.locator('body').innerText(), 300)}`); o['no such submission'] = say(await T.typed(99999999, D.INITIAL_DECLINE, null, 'refuse-nosub'));
        // the past round's entry, and the number a manager reads off a pressed button
        const i = await T.open(s.id, 'refuse-rounds-workflow'); o.round2 = {actions: i.actions, menu: i.menu}; let r1 = await T.entry('Review Round 1', 'refuse-round1'); if (r1.missing) r1 = await T.entry('Round 1', 'refuse-round1b'); o.round1 = {missing: r1.missing, actions: r1.actions, status: r1.status, headings: r1.headings, url: strip(page.url())};
        await T.open(s.id, 'refuse-rounds-press-workflow'); o.pressed = (await T.press('Accept Submission', 'refuse-rounds-press')).url; o.roundIds = s.rounds;
        // the page open while another tab moves the submission on: reload, and "Record Decision" on it
        const first = isOMP ? 'Send to External Review' : 'Send for Review'; await T.open(mv.id, 'refuse-moved-workflow'); await T.press('Decline Submission', 'refuse-moved'); const held = page.url(); const tab = await page.context().newPage(); const T2 = tools(app, tab, t); await T2.open(mv.id, 'refuse-moved-tab2'); await T2.press(first, 'refuse-moved-tab2'); await T2.record('refuse-moved-tab2'); await tab.close();
        o['moved on, Record Decision'] = await T.record('refuse-moved', {leave: null}); await page.goto(held); await idle(page); o['moved on, reloaded'] = flat(await page.locator('body').innerText(), 500); await T.snap('refuse-moved-reloaded'); fact('refuse', o);
    });

    if (on('pub')) await sect('pub', async () => {
        await T.as(u('mg'));
        const one = async (label, s, go) => { const o = {}; const before = db(s.id), since = new Date(); await go(o); if (T.isWizard()) { const w = await wizInfo(page); o.wizard = {h1: w.h1, footer: w.footer, rail: w.rail}; o.recorded = await T.record(`pub-${label}`); } o.db = {before, after: db(s.id)}; const i = await T.open(s.id, `pub-${label}-reopened`, isOPS ? 'workflow_5' : null); o.reopened = {header: i.header, actions: i.actions}; o.mail = await mails('au', s.title, since); o.log = (await T.log(`pub-${label}-log`)).slice(0, 4); fact(`pub:${label}`, o); };
        const press = (s, stage, b, label) => async (o) => { const i = await T.open(s.id, `pub-${label}-workflow`); o.landed = {header: i.header, actions: i.actions}; const e = await T.entry(stage, `pub-${label}-stage`); o.stage = {actions: e.actions, header: e.header}; o.pressed = await T.press(b, `pub-${label}`); if (o.pressed.absent) return; };
        const typed = (s, d, label) => async (o) => { o.typed = await T.typed(s.id, d, null, `pub-${label}`); };
        const numbers = async (label, s) => { const o = {}; for (const k of ['mg', 'admin']) { await T.as(u(k)); for (const d of [33, 34, 35]) { const r = await T.typed(s.id, d, null, `pub-${label}-${k}-${d}`); o[`${k} ${d}`] = r.wizard ? `WIZARD ${r.h1}` : `${r.status} ${r.sentence}`; } } await T.as(u('mg')); fact(`pub:numbers:${label}`, o); };
        if (isOPS) {
            const s = await mk('posted', {published: true}); const i = await T.open(s.id, 'pub-posted-workflow', 'workflow_5'); fact('pub:posted buttons', {header: i.header, actions: i.actions, headings: i.headings});
            await one('decline', s, typed(s, D.INITIAL_DECLINE, 'decline')); await one('revert', s, typed(s, D.REVERT_INITIAL_DECLINE, 'revert')); await numbers('posted', s); await numbers('queued', await mk('queuedn')); return;
        }
        const pc = await mk('pubcopy', {decisions: [SKIP], published: true, ...iss}), pc2 = await mk('pubcopy2', {decisions: [SKIP], published: true, ...iss}), pp = await mk('pubprod', {decisions: [SKIP, PROD], published: true, ...iss});
        await one('send', pc, press(pc, 'Copyediting', 'Send To Production', 'send')); await one('cancel', pc2, press(pc2, 'Copyediting', 'Cancel Copyediting', 'cancel')); await one('back', pp, press(pp, 'Production', 'Back To Copyediting', 'back')); await one('back-typed', pp, typed(pp, D.BACK_FROM_PRODUCTION, 'back-typed'));
        const sc = await mk('scheduled', {decisions: [SKIP], published: true, ...(isOJS ? {issue: {volume: 2, number: 1, year: 2027}} : {datePublished: '2031-05-04'})}); await one('scheduled', sc, press(sc, 'Copyediting', 'Send To Production', 'scheduled'));
        await numbers('production', await mk('prodn', {decisions: [SKIP, PROD]})); await numbers('published', pp);
    });

    if (on('revert')) await sect('revert', async () => {
        const N = D.REVERT_INITIAL_DECLINE, key = isOPS ? 'workflow_5' : null; await T.as(u('mg')); const o = {};
        const s = await mk('reverted', {decisions: [isOPS ? 'decline' : 'initialDecline']}), since = new Date(); await T.open(s.id, 'revert-workflow', key); const tab = await page.context().newPage(); const T2 = tools(app, tab, t);
        await T2.open(s.id, 'revert-tab2-workflow', key); await T2.press('Revert Decline', 'revert-tab2'); await T.press('Revert Decline', 'revert'); const held = strip(page.url()); o.first = await T.record('revert-first'); await page.goBack(); await page.waitForTimeout(1500); if (!T.isWizard()) { o.backOnce = strip(page.url()); await page.goBack(); await page.waitForTimeout(1500); }
        await T.settle().catch(() => {}); let w = await wizInfo(page); o.back = {url: strip(page.url()), held, h1: w.h1, footer: w.footer, windows: (await windows(page)).map((x) => x.name)}; await T.snap('revert-back'); if (T.isWizard()) o.second = await T.record('revert-second', {leave: null});
        await page.reload(); await T.settle(); w = await wizInfo(page); o.reload = {url: strip(page.url()), h1: w.h1, footer: w.footer}; o.third = await T.record('revert-third'); o.tab2 = await T2.record('revert-tab2'); await tab.close(); const i = await T.open(s.id, 'revert-after', key); o.actions = i.actions; o.log = await T.log('revert-log'); await app.mail.find({to: mailOf('au'), contains: s.title, timeoutMs: 20000}).catch(() => {}); await page.waitForTimeout(3000); o.mails = await mails('au', s.title, since); o.db = db(s.id); fact('revert:after a reversal', o);
        const q = await mk('neverdeclined'), a = {typed: await T.typed(q.id, N, null, 'revert-never')}, sq = new Date(); a.recorded = await T.record('revert-never'); const j = await T.open(q.id, 'revert-never-after', key); a.after = {header: j.header, actions: j.actions}; a.log = (await T.log('revert-never-log')).slice(0, 4); await page.waitForTimeout(2000); a.mails = await mails('au', q.title, sq); a.db = db(q.id); fact('revert:never declined', a);
        if (isOPS) return;
        const r = await mk('awaiting', {decisions: [EXT, 'requestRevisions'], reviewRounds: [round(['r1'])]}), b = {db0: db(r.id)}; const author = async (l) => { const A = await launch(app); try { const TA = tools(app, A.page, t); await TA.as(u('au')); const x = await TA.open(r.id, `revert-awaiting-author-${l}`, null, 'mySubmissions'); await A.page.getByRole('button', {name: /^Tasks( \d+)?$/}).first().click().catch(() => {}); await A.page.waitForTimeout(1500); await idle(A.page); const tk = (await windows(A.page)).pop(); await TA.snap(`revert-awaiting-tasks-${l}`); return {actions: x.actions, status: x.status, notifications: x.notifications, tasks: tk && tk.text.includes(r.title) ? (tk.text.match(new RegExp(`[^.]{0,60}\\.? ?${r.title}`)) || [''])[0] : 'no task for it'}; } finally { await A.close(); } };
        b.author0 = await author('before'); const e0 = await T.open(r.id, 'revert-awaiting-before'); b.editor0 = {status: e0.status, actions: e0.actions}; const sr = new Date(); b.typed = await T.typed(r.id, D.REVERT_DECLINE, r.rounds[0], 'revert-awaiting'); b.recorded = await T.record('revert-awaiting'); const e1 = await T.open(r.id, 'revert-awaiting-after'); b.editor1 = {status: e1.status, actions: e1.actions, header: e1.header}; b.db1 = db(r.id); b.author1 = await author('after'); b.mails = await mails('au', r.title, sr);
        await T.press('Request Revisions', 'revert-awaiting-again', 0); b.again = await T.record('revert-awaiting-again'); b.author2 = await author('again'); b.db2 = db(r.id); fact('revert:awaiting revisions', b);
    });

    if (on('round') && !isOPS) await sect('round', async () => {
        await T.as(u('mg'));
        for (const [k, d, more] of [['accept', D.ACCEPT], ['request', D.PENDING_REVISIONS], ['newround', D.NEW_EXTERNAL_ROUND], ['decline', D.DECLINE]]) {
            const s = await mk(`past${k}`, {decisions: [EXT], reviewRounds: [{...round(['r1']), files: [{file: 'article.pdf'}]}, round(['r2'])], ...(more || {})}), o = {rounds: s.rounds, db0: db(s.id)}, l = `round-${k}`;
            const status = async (when) => { const x = {}; const i = await T.open(s.id, `${l}-${when}`); x.header = i.header; x.actions = i.actions; x.menu = i.menu; for (const e of ['Review Round 1', 'Review Round 2', 'Review Round 3', 'Copyediting']) { const y = await T.entry(e, `${l}-${when}-${e.replace(/ /g, '').toLowerCase()}`); x[e] = y.missing ? 'no entry' : {status: y.status, actions: y.actions, tables: y.tables}; } return x; };
            // a revision in round 1 and another in round 2, so "Select Files" tells the rounds apart
            const up = async (e, f) => { await T.open(s.id, `${l}-up`); await T.entry(e, `${l}-up-${e.slice(-1)}`); const b = T.panel().getByRole('button', {name: 'Upload', exact: true}).first(); if (!(await b.count())) return 'no "Upload"'; await b.click(); await T.upload(f); return 'uploaded'; };
            o.up2 = await up('Review Round 2', MD).catch((e) => flat(e.message, 200)); o.up1 = await up('Review Round 1', PDF).catch((e) => flat(e.message, 200)); o.before = await status('before'); const since = new Date();
            const w = await T.typed(s.id, d, s.rounds[0], `${l}-typed`); o.typed = w; if (T.isWizard()) { o.pages = await T.walk(l); o.recorded = await T.record(l); } o.db1 = db(s.id); o.after = await status('after'); await T.open(s.id, `${l}-logs`); o.log = (await T.log(`${l}-log`)).slice(0, 6); await page.waitForTimeout(1500); o.mail = {author: await mails('au', s.title, since), r1: await mails('r1', s.title, since), r2: await mails('r2', s.title, since)}; fact(`round:${k}`, o);
        }
    });

    if (on('stale')) await sect('stale', async () => {
        const S3 = require(path.join(REPO, 'shared/playwright/checks/U03/SW3/lib.js')); const next = `Zz9${t}new`, o = {}, key = isOPS ? 'workflow_5' : null; const who = isOPS ? 'sn' : 'sn';
        const s = await mk('stale', {participants: [{username: u(who), role: 'sectionEditor'}]}); await T.as(u(who)); await T.open(s.id, 'stale-workflow', key); await T.press('Decline Submission', 'stale'); o.before = db(s.id); const A = await launch(app);
        try { await signIn(A.page, u(who), {contextPath: t}); const p = await S3.openProfile(A.page, t, 'password'); await p.form('password').locator('input[maxlength]').evaluateAll((e) => e.forEach((x) => x.removeAttribute('maxlength'))); await S3.typePasswords(p, `${u(who)}${u(who)}`, next); const r = await S3.savePassword(A.page, p); o.change = {toasts: r.toasts, notice: r.state && r.state.notice}; } finally { await A.close(); }
        const since = new Date(), m = sees.mark(); await T.rec().click(); await page.waitForTimeout(6000); await T.snap('stale-recorded').catch(() => {}); const w = (await windows(page)).pop(); o.window = w && {name: w.name, text: w.text, controls: w.controls}; o.traffic = sees.since(m); o.after = db(s.id); const v = T.top().locator('a:visible').filter({hasText: 'View Submission'}).first(); if (await v.count()) { await v.click(); await page.waitForTimeout(3500); o.view = {url: strip(page.url()), text: flat(await page.locator('body').innerText(), 300)}; await T.snap('stale-view').catch(() => {}); }
        await T.as(u('mg')); const i = await T.open(s.id, 'stale-other-editor', key); o.other = {header: i.header, actions: i.actions}; o.log = (await T.log('stale-log')).slice(0, 4); o.mail = await mails('au', s.title, since); fact('stale', o);
    });

    if (on('limited')) await sect('limited', async () => {
        if (!isOPS) {
            const s = await mk('sendreview', {participants: P('se', 'sr')}), b = isOMP ? 'Send to Internal Review' : 'Send for Review'; await T.as(u('sr')); const i = await T.open(s.id, 'limited-send-workflow'), o = {actions: i.actions, header: i.header}; await T.press(b, 'limited-send'); o.pages = await T.walk('limited-send'); o.recorded = await T.record('limited-send'); const j = await T.open(s.id, 'limited-send-after'); o.after = {header: j.header, actions: j.actions, recommendation: j.recommendation}; o.log = (await T.log('limited-send-log')).slice(0, 4); o.db = db(s.id); fact('limited:send', o); return;
        }
        const subs = {queued: await mk('limq', {participants: P('se', 'sr')}), declined: await mk('limd', {participants: P('se', 'sr'), decisions: ['decline']}), posted: await mk('limp', {participants: P('se', 'sr'), published: true})};
        for (const k of ['sr', 'se']) for (const [name, s] of Object.entries(subs)) {
            await T.as(u(k)); const o = {}; const i = await T.open(s.id, `limited-${k}-${name}-address`); o.byAddress = {header: i.header, windows: i.others, headings: i.headings, notices: i.notices}; const e = await T.entry('Production', `limited-${k}-${name}-production`); o.production = {actions: e.actions, recommendation: e.recommendation, headings: e.headings, windows: e.others};
            if (name === 'posted') { await page.goto(T.url('/dashboard/editorial?currentViewId=published')); await idle(page); await page.waitForTimeout(800); const v = page.locator('tr').filter({hasText: s.title}).getByRole('button', {name: 'View'}).first(); o.listed = await v.count(); if (o.listed) { await v.click(); await T.settlePanel(); const x = await T.readPanel(`limited-${k}-posted-from-list`); o.fromList = {header: x.header, windows: x.others}; } }
            for (const d of [8, 9, 16]) { const r = await T.typed(s.id, d, null, `limited-${k}-${name}-${d}`); o[`typed ${d}`] = r.wizard ? `WIZARD ${r.h1}` : `${r.status} ${r.sentence}`; } fact(`limited:${k}:${name}`, o);
        }
    });

    if (on('disc')) await sect('disc', async () => {
        const s = await mk('disc', {participants: P('se', isOPS ? 'sr' : 'ce'), ...(isOPS ? {} : {decisions: [EXT], reviewRounds: [round(['r1'])]})}), key = isOPS ? 'workflow_5' : null, o = {}; await T.as(u('se')); const i = await T.open(s.id, 'disc-workflow', key); o.controls = {actions: i.actions, headings: i.headings, primary: i.primary, response: /response/i.test(`${i.primary} ${i.secondary}`)};
        const win = async (name) => { const f = T.top(); await f.locator('.tox-tinymce').first().waitFor({timeout: 30000}).catch(() => {}); await idle(page); await page.waitForTimeout(1200); const w = (await windows(page)).pop(); await T.snap(name); return {name: w.name, text: w.text, controls: w.controls, toolbar: await f.locator('.tox-tbtn:visible, .tox-toolbar button:visible').evaluateAll((e) => e.map((b) => b.getAttribute('aria-label') || b.innerText)), attached: flat(await f.locator('[id*="queryNoteFiles" i], [id*="querynotefiles" i]').first().innerText({timeout: 3000}).catch(() => null), 200)}; };
        await T.panel().getByRole('link', {name: 'Add discussion', exact: true}).first().click(); o.add = await win('disc-add'); const f = T.top(); await f.locator('label').filter({hasText: /Ava Author, Author/}).first().click(); await idle(page); await f.locator('input[name="subject"]').fill('K1 question'); o.boxes = (await windows(page)).pop().radios; o.subject = await f.locator('input[name="subject"]').inputValue();
        await page.evaluate(() => { const e = window.tinymce.get().filter((x) => x.getContainer() && x.getContainer().getClientRects().length).pop(); e.setContent('<p>K1 discussion text</p>'); e.save(); e.fire('change'); }); await f.getByRole('button', {name: 'OK', exact: true}).last().click(); await page.waitForTimeout(1800); await idle(page); await T.open(s.id, 'disc-saved', key);
        await T.panel().getByRole('link', {name: 'K1 question'}).first().click(); await page.waitForTimeout(1500); await idle(page); o.open = (await windows(page)).pop().controls; const a = T.top().locator('a:visible, button:visible').filter({hasText: /^\s*Add Message\s*$/}).first(); if (await a.count()) { await a.click(); o.message = await win('disc-message'); }
        await T.as(u('au')); const x = await T.open(s.id, 'disc-author', null, 'mySubmissions'); o.author = {actions: x.actions, headings: x.headings, primary: x.primary, response: /response/i.test(`${x.primary} ${x.secondary}`)}; fact('disc', o);
    });

    if (on('out')) await sect('out', async () => {
        const o = {}; const tasks = async (l, title) => { await page.getByRole('button', {name: /^Tasks( \d+)?$/}).first().click(); await page.waitForTimeout(1800); await idle(page); const w = (await windows(page)).pop(); await T.snap(l); await T.close(); const i = w.text.indexOf(title); return i < 0 ? 'no row for it' : w.text.slice(Math.max(0, i - 80), i + title.length); };
        if (isOPS) { const s = await mk('outd'); await T.as(u('se')); await T.open(s.id, 'out-workflow', 'workflow_5'); await T.press('Decline Submission', 'out'); o.recorded = await T.record('out'); const since = await app.mail.find({to: mailOf('au'), contains: s.title}).catch((e) => ({Subject: flat(e.message, 100)})); o.mail = since.Subject; await T.open(s.id, 'out-editor', 'workflow_5'); o.log = (await T.log('out-log')).slice(0, 3); await T.as(u('au')); const x = await T.open(s.id, 'out-author', null, 'mySubmissions'); o.author = {header: x.header, headings: x.headings, notifications: x.notifications}; fact('out', o); return; }
        const s = await mk('outcome', {decisions: [EXT], reviewRounds: [round(['r1'])], participants: P('se', 'sr')}); await T.as(u('sr')); await T.open(s.id, 'out-sr-workflow'); await T.press('Recommend Accept', 'out-rec'); o.recommended = await T.record('out-rec'); const m = await app.mail.find({to: mailOf('se'), contains: s.title}).catch((e) => ({Subject: flat(e.message, 100)})); o.mailToDeciding = m.Subject;
        await T.as(u('se')); const i = await T.open(s.id, 'out-se-after'); o.deciding = {recommendation: i.recommendation, discussions: i.tables.map((x) => x.rows).flat().filter((x) => /ecommend/i.test(x)), secondary: i.secondary}; o.decidingTask = await tasks('out-se-tasks', s.title); await T.open(s.id, 'out-se-log-workflow'); o.log1 = (await T.log('out-se-log')).slice(0, 3);
        await T.press('Request Revisions', 'out-req', 0); o.requested = await T.record('out-req'); const n2 = await app.mail.find({to: mailOf('au'), contains: s.title}).catch((e) => ({Subject: flat(e.message, 100)})); o.mailToAuthor = n2.Subject; await T.open(s.id, 'out-se-log2-workflow'); o.log2 = (await T.log('out-se-log2')).slice(0, 3); await T.as(u('au')); const x = await T.open(s.id, 'out-author', null, 'mySubmissions'); o.author = {status: x.status, notifications: x.notifications, actions: x.actions}; o.authorTask = await tasks('out-author-tasks', s.title); fact('out', o);
    });

    if (on('fee') && isOJS) await sect('fee', async () => {
        const F = tools(app, page, fee, sees); await F.as(`${fee}ed`); const o = {}; const s = await mk('feesub', {}, fee), r = await mk('feerev', {decisions: [EXT], reviewRounds: [{reviewers: []}]}, fee);
        for (const [l, id, b] of [['skip', s.id, 'Accept and Skip Review'], ['accept', r.id, 'Accept Submission'], ['send', s.id, 'Send for Review'], ['declinesub', s.id, 'Decline Submission'], ['newround', r.id, 'Create New Review Round']]) { await F.open(id, `fee-${l}-workflow`); await F.press(b, `fee-${l}`); o[b] = await F.walk(`fee-${l}`); await F.cancel(); } fact('fee', o);
    });

    if (on('letter')) await sect('letter', async () => {
        const kinds = isOPS ? ['admin', 'mg', 'se'] : ['admin', 'mg', 'ed', 'pe', 'se', ...(isOJS ? ['ge'] : [])]; const s = await mk('letter', {participants: P('se', 'ge', ...(isOPS ? [] : ['sr'])), ...(isOPS ? {} : {decisions: [EXT], reviewRounds: [round(['r1'], ['r2'])]})}); const key = isOPS ? 'workflow_5' : null;
        const composer = async (l) => { const w = await wizInfo(page), o = {h1: w.h1, chips: w.chips, removeChip: w.removeChip, toolbar: w.toolbar, footer: w.footer, templates: w.templates}; const step = page.locator('.pkpStep:not([hidden])').first();
            const find = step.locator('.composer__templates__search input').first(); if (await find.count()) { const m = sees.mark(); await find.click(); await find.pressSequentially('Copyedit', {delay: 30}); await page.waitForTimeout(1500); await idle(page); const x = await wizInfo(page); const y = await T.snap(`${l}-find`); o.find = {bad: sees.since(m).bad, templates: x.templates, notices: y.notices, windows: (await windows(page)).map((z) => z.text.slice(0, 200))}; if (o.find.windows.length) { await T.top().getByRole('button', {name: 'OK', exact: true}).click().catch(() => {}); await page.waitForTimeout(700); } }
            for (const b of ['Attach Files', 'Insert Content']) { await step.getByRole('button', {name: b, exact: true}).first().click().catch((e) => { o[b] = flat(e.message, 120); }); await page.waitForTimeout(1000); await idle(page); const z = (await windows(page)).pop(); o[b] = o[b] || (z && {name: z.name, controls: z.controls.slice(0, 16)}); await T.snap(`${l}-${b.split(' ')[0].toLowerCase()}`); if (z) await T.close(); } return o; };
        for (const k of kinds) { const o = {}; await T.as(u(k)); await T.open(s.id, `letter-${k}-workflow`, key); const p = await T.press(isOPS ? 'Decline Submission' : 'Accept Submission', `letter-${k}`); if (!p.url) { fact(`letter:${k}`, p); continue; } o.authors = await composer(`letter-${k}-authors`);
            if (!isOPS) { await page.getByRole('button', {name: 'Continue', exact: true}).click(); await T.settle(); o.reviewers = await composer(`letter-${k}-reviewers`); const c = page.locator('.pkpStep:not([hidden]) .pkpAutosuggest__selection button').first(); if (await c.count()) { await c.click(); await page.waitForTimeout(500); o.chipsAfterRemove = (await wizInfo(page)).chips; } await page.getByRole('button', {name: 'Continue', exact: true}).click(); await T.settle(); const f = await T.read(`letter-${k}-files`); o.files = {h1: f.h1, footer: f.footer, panels: f.panels}; }
            await page.getByRole('button', {name: 'Previous', exact: true}).click({timeout: 3000}).catch(() => {}); await T.settle(); const y = page.getByRole('button', {name: 'Skip this email', exact: true}).first(); if (await y.count()) { await y.click(); await page.waitForTimeout(600); const w = await T.read(`letter-${k}-skipped`); o.skipped = {h1: w.h1, rail: w.rail, footer: w.footer, panel: w.panel}; } o.cancel = await T.cancel(); fact(`letter:${k}`, o); }
        if (!isOPS) { await T.as(u('sr')); await T.open(s.id, 'letter-sr-workflow'); await T.press('Recommend Accept', 'letter-sr'); fact('letter:sr', await composer('letter-sr')); await T.cancel(); }
    });

    if (on('extra')) await sect('extra', async () => {
        const own = await mk('ownpress', {participants: []}, t, 'ma'); await T.as(u('ma')); const oi = await T.open(own.id, 'extra-ma-workflow', isOPS ? 'workflow_5' : 'workflow_1');
        const op = await T.press('Decline Submission', 'extra-ma'); await T.snap('extra-ma-pressed'); fact('extra:manager who is the author', {participants: oi.participants, buttons: oi.actions, press: op, page: T.isWizard() ? `WIZARD ${(await wizInfo(page)).h1}` : flat(await page.locator('body').innerText(), 400), db: db(own.id)});
        if (isOPS) return;
        // the author's side of "Request Revisions" recorded from a past round's address; the round's button is the control
        const pr = await mk('pastauthor', {participants: P('se'), decisions: [EXT], reviewRounds: [round(['r1']), round(['r2'])]}); const ao = {}; const rounds = async (when) => { await T.as(u('au')); const x = {}; await T.open(pr.id, `extra-past-author-${when}`, null, 'mySubmissions'); for (const e of ['Review Round 1', 'Review Round 2']) { const y = await T.entry(e, `extra-past-author-${when}-${e.slice(-1)}`); x[e] = y.missing ? y : {status: y.status, actions: y.actions, notifications: y.notifications, primary: y.primary}; } return x; };
        ao.before = await rounds('before'); await T.as(u('se')); ao.typed = await T.typed(pr.id, D.PENDING_REVISIONS, pr.rounds[0], 'extra-past-typed'); if (T.isWizard()) ao.recorded = await T.record('extra-past'); ao.db = db(pr.id); ao.after = await rounds('after'); await page.getByRole('button', {name: /Tasks/}).first().click().catch(() => {}); await page.waitForTimeout(1500); await idle(page); ao.tasks = (await windows(page)).map((w) => w.text.slice(0, 500)); await T.snap('extra-past-author-tasks'); fact('extra:past round, the author', ao);
        for (const k of ['se', 'mg']) {
            const s = await mk(`decrec${k}`, {participants: P('se', 'sr'), decisions: [EXT], reviewRounds: [round(['r1'])]}); await T.as(u(k)); const since = new Date(); const i = await T.open(s.id, `extra-rec-${k}-before`);
            const o = {buttons: i.actions, db0: db(s.id)}; o.typed = await T.typed(s.id, D.RECOMMEND_ACCEPT, s.rounds[0], `extra-rec-${k}-typed`); if (T.isWizard()) { o.pages = await T.walk(`extra-rec-${k}`); o.recorded = await T.record(`extra-rec-${k}`); }
            o.db1 = db(s.id); const a = await T.open(s.id, `extra-rec-${k}-after`); o.after = {header: a.header, actions: a.actions, status: a.status, recommendation: a.recommendation, tables: a.tables}; o.log = (await T.log(`extra-rec-${k}-log`)).slice(0, 4); await page.waitForTimeout(1500); o.mail = {se: await mails('se', s.title, since), sr: await mails('sr', s.title, since), au: await mails('au', s.title, since)}; fact(`extra:deciding editor recommends:${k}`, o);
        }
    });
    await close();
    const failed = Object.entries(summary).filter(([, v]) => !v.ok).map(([k]) => k); console.log(`[k1 ${RUN}] ${app.name} phases:`, JSON.stringify(summary).slice(0, 1500), failed.length ? `FAILED ${failed}` : 'all ran');
});
