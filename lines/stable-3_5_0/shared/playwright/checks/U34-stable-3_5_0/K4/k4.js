// U34 on stable-3_5_0, claim check chunk K4: recommendations, the choice before "Request Revisions", the minimum-reviews
// question, "Request Payment", who gets the author's letter and who its copy, "Assignment privileges", the settings' defaults.
// Spec lines/stable-3_5_0/docs/specs/U34-editorial-decision-recording.md: Rules 13 to 16; Side effects "The author's email",
// "A recommendation", "The publication fee"; Settings "Notify All Authors", "Minimum Confirmed Reviews Required", Payments,
// "Assignment privileges"; register A4, A14, A15, A16, OJS1; notes v11, v12.
//
// Per app and run, scratch contexts of its own: C (no minimum; recommendations, choices, privileges), M (minimum 2), F (fees,
// {OJS OMP}), E (co-authors, two accounts disabled on the way). PART=a,b narrows (default all, in this order); a later part
// reads outFile('k4-seed.json') of the same PROBE_RUN:
//   seed    the contexts
//   boxes   {OJS OMP} two deciding editors set their "Discussion added." boxes on their own profile (`rec` needs it)
//   rec     {OJS OMP; OMP on both review stages} "Recommend Accept" with a file, both sides of it, mail and Tasks per choice, a
//           discussion from the panel as the control, a reply, then "Change decision" › "Recommend Decline"
//   message {OJS OMP} A15's last sentence: the Participants panel's "Notify" window to the three deciding editors `boxes` set
//   two     {OJS OMP} a Section Editor and an Editor (manager level) both limited, on one round
//   choice  {OJS OMP; both stages} "Request Revisions" and "Recommend Revisions": the window, its close, both options
//   min     {OJS OMP; both stages} v12: the question per button, "Cancel", "Yes, Continue", confirmed, thanked; the setting on screen
//   pay     {OJS} payments set on screen; fee and waive, by both accept decisions, two Authors; the submission's "Payments" menu
//   publish {OJS} after `pay`: publishing a charged and a waived article, before and after "Waived" is saved in that menu
//   paypress {OMP OPS} payments on (a press), the addresses and the tabs
//   copies  the copy of a decision letter: disabled, second address, no account; the setting's other end; one Author; skipped
//   only    A16: the only Author disabled with the page open, "Decline Submission" twice, {OJS OMP} "Send for Review"
//   onlyfile {OJS OMP} A16 with a submission file ticked on "Select Files"; the control is the same press with the account enabled
//   priv    "Edit Assignment": the box, the row, the buttons, {OJS} for a Guest Editor too
//   newj    the four settings on a context made with "Create Journal", on publicknowledge (read only) and on C
//
// Run (each app twice, PROBE_RUN=s1, then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U34-stable-3_5_0 PROBE_AGENT=ccK4 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U34-stable-3_5_0/K4/k4.js
// Facts: k4-facts-<run>-<app>.json; screens <part>-<label>-<run>-<app>.json / .png; parts that died: k4-summary.
// Reads K1/lib.js of this folder's parent; no assertions.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, record, note, idle, tag, outFile, sql, loc, serverLog} = require('../../../probe');
const {PDF, flat, strip, wfInfo, wizInfo, windows, tools} = require('../K1/lib.js');

const LINE = path.resolve(__dirname, '../../../../..');
const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'boxes', 'rec', 'message', 'two', 'choice', 'min', 'pay', 'publish', 'paypress', 'copies', 'only', 'onlyfile', 'priv', 'newj'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const pages = (f) => require(path.join(LINE, 'shared/playwright/pages', f));
    const own = (f) => require(path.join(LINE, `apps/${app.name}/playwright/pages`, f));
    const {TasksPanel} = pages('NotificationsPages.js');
    const summary = {};
    const fact = (k, v) => { record('k4-facts', {[k]: v}, {merge: true}); console.log(`[k4 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 300)); };
    async function sect(name, fn) {
        const t0 = Date.now(), o = {};
        try { await fn(o); summary[name] = {ok: true}; } catch (e) { summary[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 7).join(' | ').slice(0, 1100)}; console.log(`[${name} FAILED]`, summary[name].error); await T0.snap(`${name}-FAILED`).catch(() => {}); }
        fact(name, o); summary[name].s = Math.round((Date.now() - t0) / 1000); record('k4-summary', {[name]: summary[name]}, {merge: true});
    }
    const person = (role, givenName, familyName) => [[role], givenName, familyName];
    const PEOPLE = {
        mg: person('manager', 'Mira', 'Manager'), se: person('sectionEditor', 'Sela', 'Deciding'), sx: person('sectionEditor', 'Stella', 'Notasks'), sy: person('sectionEditor', 'Silas', 'Nomail'),
        sr: person('sectionEditor', 'Rena', 'Recommender'), au: person('author', 'Ava', 'Author'), co: person('author', 'Cora', 'Coauthor'),
        ...(isOPS ? {} : {ed: person('editor', 'Edda', 'Editor'), r1: person('externalReviewer', 'Rae', 'Readyone'), r2: person('externalReviewer', 'Rob', 'Readytwo'), r3: person('externalReviewer', 'Ron', 'Invited')}),
        ...(isOJS ? {ge: person('guestEditor', 'Gus', 'Guest')} : {}),
        ...(isOMP ? {i1: person('internalReviewer', 'Ivo', 'Readyone'), i2: person('internalReviewer', 'Ina', 'Readytwo'), i3: person('internalReviewer', 'Ian', 'Invited')} : {}),
    };
    const COPY = {mg: person('manager', 'Mira', 'Manager'), se: person('sectionEditor', 'Sela', 'Deciding'), ada: person('author', 'Ada', 'Alpha'), ben: person('author', 'Ben', 'Beta'), cat: person('author', 'Cat', 'Gamma'), eve: person('author', 'Eve', 'Epsilon'), fay: person('author', 'Fay', 'Phi'), sola: person('author', 'Sola', 'Single'), solb: person('author', 'Solb', 'Sender')};
    const users = (t, list) => Object.entries(list).map(([k, [roles, givenName, familyName]]) => ({username: `${t}${k}`, roles, givenName, familyName}));
    const context = (t, name, list, more = {}) => app.api.createContext({tag: t, context: {name: `${name} ${t}`, acronym: 'REC', contactName: 'Paula Principal', contactEmail: `${t}c@mail.test`}, users: users(t, list), ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}), ...more});

    if (on('seed')) {
        const t = tag(`u34vk4${RUN}`), st = {C: t, M: `${t}m`, F: `${t}f`, E: `${t}e`};
        await context(st.C, 'Council', PEOPLE);
        if (!isOPS) {
            await context(st.M, 'Minimum', PEOPLE, {review: {numReviewsPerSubmission: 2}});
            await context(st.F, 'Fees', PEOPLE, isOJS ? {issues: [{volume: 1, number: '1', year: 2026, published: true}]} : {payments: {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Pay by transfer.'}});
        }
        await context(st.E, 'Copies', COPY);
        fs.writeFileSync(outFile('k4-seed.json'), JSON.stringify(st)); fact('seed', st); note(`ccK4 [${app.name}] ${RUN}: scratch contexts ${Object.values(st).join(', ')}`);
    }
    const st = JSON.parse(fs.readFileSync(outFile('k4-seed.json'), 'utf8'));

    const {page, close} = await launch(app);
    const bad = [], sent = [], asked = [];
    page.on('response', (r) => { const q = r.request(); if (r.status() >= 400) bad.push(`${r.status()} ${q.method()} ${strip(r.url())}`); if (q.method() !== 'GET' && /\/api\/v1\//.test(r.url())) sent.push(`${r.status()} ${q.headers()['x-http-method-override'] || q.method()} ${strip(r.url()).replace(/^.*\/api\/v1/, '')}`); });
    page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const sees = {mark: () => [bad.length, sent.length, asked.length], since: ([b, s, a]) => ({bad: bad.slice(b), sent: sent.slice(s), asked: asked.slice(a)})};
    const T0 = tools(app, page, st.C, sees);
    const TT = {C: T0, M: tools(app, page, st.M, sees), F: tools(app, page, st.F, sees), E: tools(app, page, st.E, sees)};
    const sleep = (ms) => page.waitForTimeout(ms);
    const step = () => page.locator('.pkpStep:not([hidden])').first();
    const KEY = isOPS ? 'workflow_5' : null;
    const nm = (k, x = 'C') => (x === 'E' ? COPY : PEOPLE)[k].slice(1).join(' '), u = (k, x = 'C') => `${st[x]}${k}`, mailOf = (k, x = 'C') => `${u(k, x)}@mail.test`;
    const ROLE = {se: 'sectionEditor', sx: 'sectionEditor', sy: 'sectionEditor', sr: 'sectionEditor', ed: 'editor', ge: 'guestEditor'};
    let n = 0;
    /** A submission of `au`; `limited` are the participants limited to recommendations. */
    async function mk(x, key, {people = ['se'], limited = [], ...spec} = {}) {
        n += 1; const title = `${cap(key)} essay ${Math.random().toString(36).slice(2, 7)}${n}`;
        const participants = people.map((k) => ({username: u(k, x), role: ROLE[k] || 'author', ...(limited.includes(k) ? {recommendOnly: true} : {})}));
        const r = await app.api.createSubmission({tag: `${st[x]}${key}${n}`.toLowerCase(), context: st[x], submitter: u(x === 'E' ? 'ada' : 'au', x), title, participants, ...spec});
        return {id: r.submissionId, title, stage: r.stageId, rounds: r.reviewRounds || [], x};
    }
    const EXTERNAL = isOMP ? ['skipInternalReview'] : ['sendExternalReview'];
    const round = (x, stage, list) => ({decisions: stage === 'int' ? ['sendInternalReview'] : EXTERNAL, reviewRounds: [{...(isOMP ? {stage: stage === 'int' ? 'internal' : 'external'} : {}), reviewers: list.map(([k, status]) => ({username: u(k, x), status}))}]});
    const rk = (s) => `workflow_${s.rounds[0].stageId}_${s.rounds[0].id}`;
    const stages = isOMP ? ['ext', 'int'] : ['ext'];
    const rv = (stage, i) => `${stage === 'int' ? 'i' : 'r'}${i}`;
    const db = (s) => ({submission: sql(app, `select stage_id, status from submissions where submission_id=${s.id}`).trim(), rounds: sql(app, `select round, status from review_rounds where submission_id=${s.id} order by review_round_id`).trim()});
    const actions = async () => (await wfInfo(page)).actions;
    const plain = (f) => flat((f.HTML || f.Text || '').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<br\s*\/?>|<\/p>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'"), 1700);
    /** Every message to an address that holds `words`, oldest first, read whole. */
    async function box(address, words) {
        const out = []; for (const m of (((await app.mail._search({to: address, contains: words})).messages) || []).slice().reverse()) { const f = await app.mail.fullMessage(m.ID); const to = (f.To || []).map((a) => a.Address); if (![...to, ...(f.Cc || []).map((a) => a.Address)].includes(address)) continue; const text = plain(f); out.push({subject: f.Subject, from: f.From && `${f.From.Name} <${f.From.Address}>`, to, files: (f.Attachments || []).map((a) => a.FileName), unsubscribe: /unsubscribe/i.test(text), text}); }
        return out;
    }
    const brief = (list) => list.map(({text, ...m}) => ({...m, opens: text.slice(0, 260), ends: text.slice(-90)}));
    /** The person's header Tasks window: the rows about `words`. */
    async function tasks(k, words, name, x = 'C') {
        await TT[x].as(u(k, x)); await page.goto(TT[x].url(`/dashboard/${/^(au|co)$/.test(k) ? 'mySubmissions' : 'editorial'}`)); await idle(page);
        const p = new TasksPanel(page); await p.open(); await p.expectSettled(); await sleep(500); await TT[x].snap(name);
        return (await p.rowTexts()).filter((r) => r.includes(words)).map((r) => flat(r, 260));
    }
    /** The stage's discussions list as data: heading, columns, rows. */
    const discussions = () => page.locator('[id^="queriesGrid"]:visible, [id*="queries-queriesgrid"]:visible').first().evaluate((g) => {
        const root = g.closest('.pkp_controllers_grid') || g, tx = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        return {heading: tx(root.querySelector('h4')), columns: [...root.querySelectorAll('thead th')].map(tx), rows: [...root.querySelectorAll('tbody:not(.empty) tr.gridRow')].filter((r) => r.getClientRects().length).map((r) => [...r.querySelectorAll('td')].map((d) => tx(d).replace(/^Settings\s*/, ''))), empty: [...root.querySelectorAll('tbody.empty')].filter((e) => e.getClientRects().length).map(tx)[0] || null};
    }).catch((e) => ({error: flat(e.message, 160)}));
    /** Press a discussion's name (the nth of that name) and read its window; `reply` adds a message. */
    async function readDiscussion(T, title, nth, name, reply) {
        const {DiscussionWindow} = pages('TasksDiscussionsPages.js');
        await page.locator('tr.gridRow a:visible').filter({hasText: new RegExp(`^\\s*${title}\\s*$`)}).nth(nth).click();
        const w = new DiscussionWindow(page, title); await w.expectOpen();
        const o = {title: flat(await w.title().innerText()), participants: (await w.participants().allInnerTexts()).map((x) => flat(x)), columns: (await w.columnHeads().allInnerTexts()).map((x) => flat(x)), messages: (await w.messages().evaluateAll((r) => r.map((e) => [...e.querySelectorAll('td')].map((d) => d.innerText.replace(/\s+/g, ' ').trim())))), files: (await w.fileLinks(w.messages().first()).allInnerTexts()).map((x) => flat(x)), controls: await w.controls()};
        await T.snap(name);
        if (reply) { const f = await w.addMessage(); await f.message.type(reply); await f.okExpectSaved().catch(async (e) => { o.replyError = flat(e.message, 200); }); await sleep(800); await idle(page); await T.snap(`${name}-reply`); o.list = await discussions(); }
        if (await page.locator('#readQueryContainer:visible').count()) await w.close(); return o; // a saved reply closes the window by itself
    }
    /** "Attach Files" › "Upload File" with the PDF on the page shown. */
    async function attach() {
        await step().getByRole('button', {name: 'Attach Files', exact: true}).first().click(); await sleep(600); await idle(page);
        const top = page.locator('[role="dialog"]:visible').last(); await top.getByRole('button', {name: 'Upload File', exact: true}).click(); await sleep(500);
        await top.locator('input[type="file"]').first().setInputFiles(PDF); await top.getByText('article.pdf').first().waitFor({timeout: 30000}); await sleep(800); await idle(page);
        await top.getByRole('button', {name: /^Attach (Files|Selected)$/}).last().click(); await sleep(900); await idle(page);
        return step().locator('.composer__attachment').evaluateAll((e) => e.map((c) => c.innerText.replace(/\s+/g, ' ').trim()));
    }
    const subject = () => step().getByRole('textbox', {name: 'Subject:', exact: true}).first();
    /** The box beside the workflow's buttons, and what stands under the round's heading. */
    const sides = async (T, s, name) => { const i = await T.open(s.id, name, rk(s)); return {header: i.header, box: i.recommendation, actions: i.actions, status: i.status, participants: i.participants, discussions: await discussions()}; };
    /** A press on an action button: what it opened (a question, the choice window, the wizard, nothing). */
    async function hit(T, label, name) {
        const b = T.panel().locator('[data-cy="workflow-action-items"]').getByRole('button', {name: label, exact: true}).first(); if (!(await b.count())) return {absent: label};
        const k = (await windows(page)).length; await b.click();
        await page.waitForFunction((m) => /decision\/record/.test(location.href) || [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).length > m, k, {timeout: 20000}).catch(() => {});
        if (T.isWizard()) { await T.settle(); await T.snap(name); const w = await wizInfo(page); return {wizard: w.h1, page: w.panel && w.panel.heading, rail: w.rail, url: strip(page.url())}; }
        await idle(page); await sleep(500); await T.snap(name); const w = (await windows(page)).pop();
        const styles = await T.top().locator('button:visible').evaluateAll((e) => e.map((x) => `${x.innerText.trim()} :: ${x.className.slice(0, 200)}`).filter((x) => /^(Yes|Cancel|Next)/.test(x))).catch(() => []);
        const wrap = await T.top().evaluate((d) => (d.outerHTML.match(/(negative|warnable|attention)[\w-]*/g) || []).slice(0, 6)).catch(() => []);
        return {window: w && {name: w.name, text: w.text, controls: w.controls, radios: w.radios}, styles, wrap};
    }
    const answer = async (T, label) => { await T.top().getByRole('button', {name: label, exact: true}).first().click(); await sleep(900); await idle(page); if (T.isWizard()) { await T.settle(); return {wizard: (await wizInfo(page)).h1}; } const w = await windows(page); return {windows: w.length, top: w.length ? w[w.length - 1].name : null, radios: w.length ? w[w.length - 1].radios : null, url: strip(page.url())}; };

    // ================================================================ parts
    if (on('boxes') && !isOPS) await sect('boxes', async (o) => {
        const {ProfilePage} = pages('ProfilePage.js');
        for (const [k, which] of [['sx', 'enable'], ['sy', 'email']]) {
            await T0.as(u(k)); const p = new ProfilePage(page, st.C); await p.goto('notifications'); const pair = p.notificationPair('notificationNewQuery');
            const label = async () => flat(await pair.allow.locator('xpath=ancestor::ul[1]/..').innerText().catch(() => ''), 300);
            const arrived = [await pair.allow.isChecked(), await pair.email.isChecked()]; if (which === 'enable') await pair.allow.uncheck(); else await pair.email.check(); await p.save(); await p.goto('notifications'); await T0.snap(`boxes-${k}`);
            o[k] = {row: await label(), arrived, now: [await pair.allow.isChecked(), await pair.email.isChecked()]};
        }
    });

    if (on('rec') && !isOPS) for (const stage of stages) await sect(`rec-${stage}`, async (o) => {
        const T = T0, P = `rec-${stage}`, s = await mk('C', `rec${stage}`, {people: ['se', 'sx', 'sy', 'sr'], limited: ['sr'], ...round('C', stage, [[rv(stage, 1), 'completed']])}); o.s = s; o.dbBefore = db(s);
        await T.as(u('se')); o.seBefore = await sides(T, s, `${P}-se-before`);
        await T.as(u('sr')); o.srBefore = await sides(T, s, `${P}-sr-before`);
        const p = await T.press('Recommend Accept', P); o.address = p.url; const w = await T.read(`${P}-page`);
        o.page = {h1: w.h1, sentence: w.sentence, rail: w.rail, panel: w.panel, footer: w.footer, chips: w.chips, template: w.templates, letter: w.bodies, subject: await subject().inputValue(), skip: /skip this email/i.test(w.text), toolbar: w.toolbar}; o.guidance = flat(await step().locator('h2').first().locator('xpath=following-sibling::*[1]').innerText().catch(() => ''), 500);
        o.attached = await attach(); await page.locator('main h1').first().click(); const r = await T.record(P); o.closing = r.window; o.sent = r.traffic; o.landed = r.after; o.dbAfter = db(s);
        o.srAfter = await sides(T, s, `${P}-sr-after`); o.srTasks = await tasks('sr', s.title, `${P}-sr-tasks`); o.srMail = brief(await box(mailOf('sr'), s.title));
        await T.as(u('se')); o.seAfter = await sides(T, s, `${P}-se-after`); o.window = await readDiscussion(T, 'Editor Recommendation', 0, `${P}-se-window`);
        await app.mail.find({to: mailOf('se'), contains: s.title, timeoutMs: 20000}).catch(() => {}); await sleep(3000);
        for (const k of ['se', 'sx', 'sy']) o[`${k}Mail`] = brief(await box(mailOf(k), s.title)); for (const k of ['se', 'sx', 'sy']) o[`${k}Tasks`] = await tasks(k, s.title, `${P}-${k}-tasks`);
        // the control: a discussion a manager starts from the stage's list, with the same three
        await T.as(u('mg')); o.mgAfter = await sides(T, s, `${P}-mg-after`);
        const {DiscussionForm} = pages('TasksDiscussionsPages.js'); await page.getByRole('link', {name: 'Add discussion', exact: true}).first().click(); const f = new DiscussionForm(page, {isNew: true}); await f.expectOpen(); o.offered = (await f.participantLabels().allInnerTexts()).map((x) => flat(x));
        await f.tick(...['se', 'sx', 'sy'].map((k) => nm(k))); const words = `Panel words ${s.title}`; await f.subject().fill(`Panel ${s.title}`); await f.message.type(words); await f.okExpectSaved(); await app.mail.find({to: mailOf('se'), contains: words, timeoutMs: 20000}).catch(() => {}); await sleep(3000);
        o.control = {}; for (const k of ['se', 'sx', 'sy']) o.control[k] = {mail: brief(await box(mailOf(k), words)), tasks: (await tasks(k, s.title, `${P}-${k}-tasks-control`))};
        // a reply from the deciding editor, and what the recommending editor gets of it
        await T.as(u('se')); await T.open(s.id, `${P}-se-reply`, rk(s)); o.reply = await readDiscussion(T, 'Editor Recommendation', 0, `${P}-se-window-2`, `Reply words ${s.title}`); await sleep(3000);
        o.srReply = {mail: brief(await box(mailOf('sr'), `Reply words ${s.title}`)), tasks: await tasks('sr', s.title, `${P}-sr-tasks-2`)}; await T.as(u('sr')); o.srList = (await sides(T, s, `${P}-sr-after-reply`)).discussions;
        // the second recording
        const c = T.panel().getByRole('button', {name: 'Change decision', exact: true}); await loc(page, 'the "Recommendation" box: "Change decision"', c); await c.click(); await sleep(500); await T.snap(`${P}-changed`); const i = await wfInfo(page); o.changed = {box: i.recommendation, actions: i.actions};
        await T.press('Recommend Decline', `${P}-2`); const w2 = await T.read(`${P}-2-page`); o.page2 = {h1: w2.h1, letter: w2.bodies}; o.closing2 = (await T.record(`${P}-2`)).window; o.srEnd = await sides(T, s, `${P}-sr-end`);
        await T.as(u('se')); o.seEnd = await sides(T, s, `${P}-se-end`); o.dbEnd = db(s); o.seTasksEnd = await tasks('se', s.title, `${P}-se-tasks-end`);
        await T.as(u('mg')); await T.open(s.id, `${P}-mg-end`, rk(s)); o.log = await T.log(`${P}-log`);
    });

    if (on('message') && !isOPS) await sect('message', async (o) => {
        const {ParticipantsPanel} = pages('StageParticipantsPages.js'); const s = await mk('C', 'message', {people: ['se', 'sx', 'sy']}); await T0.as(u('mg')); const p = new ParticipantsPanel(page, st.C); await p.goto(s.id, {menuKey: 'workflow_1'});
        for (const k of ['se', 'sx', 'sy']) { const words = `Message words ${k} ${s.title}`; const w = await p.openNotify(nm(k)); await T0.snap(`message-${k}-window`); await w.typeMessage(words); await w.notifyButton().click(); await sleep(2000); await idle(page); await T0.snap(`message-${k}-sent`); await app.mail.find({to: mailOf(k), contains: words, timeoutMs: 15000}).catch(() => {}); o[k] = {mail: brief(await box(mailOf(k), words))}; }
        for (const k of ['se', 'sx', 'sy']) o[k].tasks = await tasks(k, s.title, `message-${k}-tasks`);
    });

    if (on('two') && !isOPS) await sect('two', async (o) => {
        const T = T0, s = await mk('C', 'two', {people: ['se', 'sr', 'ed'], limited: ['sr', 'ed'], ...round('C', 'ext', [['r1', 'completed']])});
        for (const [k, b] of [['ed', 'Recommend Accept'], ['sr', 'Recommend Decline']]) { await T.as(u(k)); o[`${k}Before`] = await sides(T, s, `two-${k}-before`); await T.press(b, `two-${k}`); o[`${k}Chips`] = (await wizInfo(page)).chips; o[`${k}Closing`] = (await T.record(`two-${k}`)).window; o[`${k}After`] = await sides(T, s, `two-${k}-after`); o[`${k}Tasks`] = await tasks(k, s.title, `two-${k}-tasks`); }
        await T.as(u('se')); o.se = await sides(T, s, 'two-se'); await T.as(u('ed')); o.edEnd = await sides(T, s, 'two-ed-end'); if (o.edEnd.discussions.rows && o.edEnd.discussions.rows.length) o.edWindow = await readDiscussion(T, 'Editor Recommendation', 0, 'two-ed-window');
    });

    if (on('choice') && !isOPS) for (const stage of stages) await sect(`choice-${stage}`, async (o) => {
        const T = T0, P = `choice-${stage}`, s = await mk('C', `choice${stage}`, {people: ['se', 'sr'], limited: ['sr'], ...round('C', stage, [[rv(stage, 1), 'completed']])});
        for (const [k, b] of [['se', 'Request Revisions'], ['sr', 'Recommend Revisions']]) {
            await T.as(u(k)); const r = o[k] = {}; r.round = (await sides(T, s, `${P}-${k}-round`)).actions; r.first = await hit(T, b, `${P}-${k}-window`); if (r.first.wizard) continue;
            await T.top().locator('input[type=radio]').nth(1).check({force: true}); const from = sees.mark(); await T.close(); r.closed = {windows: (await windows(page)).length, url: strip(page.url()), actions: await actions(), ...sees.since(from)}; await T.snap(`${P}-${k}-closed`);
            r.again = (await hit(T, b, `${P}-${k}-window-2`)).window; await T.top().locator('input[type=radio]').nth(0).check({force: true}); r.next1 = await answer(T, 'Next'); r.address1 = strip(page.url()); r.page1 = await T.read(`${P}-${k}-option1`).then((w) => ({h1: w.h1, sentence: w.sentence, letter: w.bodies})); await T.cancel(`${P}-${k}-1`);
            await T.open(s.id, `${P}-${k}-round-2`, rk(s)); await hit(T, b, `${P}-${k}-window-3`); await T.top().locator('input[type=radio]').nth(1).check({force: true}); r.next2 = await answer(T, 'Next'); r.page2 = await T.read(`${P}-${k}-option2`).then((w) => ({h1: w.h1, sentence: w.sentence, letter: w.bodies}));
        }
    });

    if (on('min') && !isOPS) for (const stage of stages) await sect(`min-${stage}`, async (o) => {
        const T = TT.M, P = `min-${stage}`; const {ReadReviewWindow} = pages('ReadReviewPages.js');
        const s = await mk('M', `min${stage}`, {people: ['se', 'sr'], limited: ['sr'], ...round('M', stage, [[rv(stage, 1), 'completed'], [rv(stage, 2), 'completed']])}), v = await mk('M', `inv${stage}`, {people: ['se', 'sr'], limited: ['sr'], ...round('M', stage, [[rv(stage, 3), 'invited']])});
        const rows = async () => page.locator('[data-cy="reviewer-manager"] tbody tr').allInnerTexts().then((l) => l.map((x) => flat(x, 200)));
        const row = (k) => page.locator('[data-cy="reviewer-manager"] tbody tr').filter({hasText: nm(k)}).first();
        const confirm = async (k) => { const w = new ReadReviewWindow(page); await w.openFromRow(row(k)); await w.confirm(); await sleep(900); await idle(page); };
        const every = async (x, name, list) => { const r = {}; for (const b of list) { await T.open(x.id, `${P}-round`, rk(x)); const h = r[b] = await hit(T, b, `${P}-${name}-${b.toLowerCase().replace(/\W+/g, '-')}`); if (h.window && /Proceed Without/.test(h.window.name || h.window.text)) { h.cancelled = await answer(T, 'Cancel'); h.after = await actions(); await hit(T, b, `${P}-again`); h.yes = await answer(T, 'Yes, Continue'); await T.snap(`${P}-${name}-${b.toLowerCase().replace(/\W+/g, '-')}-yes`); } } return r; };
        const DECIDE = ['Request Revisions', 'Accept Submission', 'Create New Review Round', 'Decline Submission', 'Cancel Review Round', ...(stage === 'int' ? ['Send to External Review'] : [])], RECOMMEND = ['Recommend Revisions', 'Recommend Accept', 'Recommend Decline', ...(stage === 'int' ? ['Recommend Send to External Review'] : [])];
        await T.as(u('se', 'M')); await T.open(s.id, `${P}-start`, rk(s)); o.rows0 = await rows(); o.status0 = (await wfInfo(page)).status; await confirm(rv(stage, 1)); await T.open(s.id, `${P}-one`, rk(s)); o.rows1 = await rows(); o.status1 = (await wfInfo(page)).status;
        o.one = await every(s, 'one', DECIDE); o.invited = await every(v, 'invited', ['Cancel Review Round', 'Accept Submission']);
        await T.as(u('sr', 'M')); o.recommend = await every(s, 'recommend', RECOMMEND);
        await T.as(u('se', 'M')); await T.open(s.id, `${P}-one-again`, rk(s)); await confirm(rv(stage, 2)); await T.open(s.id, `${P}-both`, rk(s)); o.rows2 = await rows(); o.status2 = (await wfInfo(page)).status; o.both = await every(s, 'both', ['Accept Submission', 'Request Revisions', 'Create New Review Round']);
        await T.open(s.id, `${P}-thank`, rk(s)); await row(rv(stage, 1)).getByRole('button', {name: 'Thank Reviewer', exact: true}).click(); await sleep(900); await idle(page); await T.snap(`${P}-thank-window`); o.thankWindow = (await windows(page)).pop().controls; await sleep(800);
        await T.top().locator('button:visible, a:visible').filter({hasText: /^\s*(Thank Reviewer|Send|OK|Save)\s*$/}).last().click(); await sleep(1500); await idle(page); await T.open(s.id, `${P}-thanked`, rk(s)); o.rows3 = await rows(); o.thanked = await every(s, 'thanked', ['Accept Submission']);
        // the setting itself: three asks again with two reviews in, zero never asks
        const set = async (value) => { await T.as(u('mg', 'M')); await page.goto(T.url('/management/settings/workflow')); await idle(page); await page.locator('#review-button').click(); await sleep(600); await idle(page); const b = page.getByLabel(/Minimum Confirmed Reviews Required/).first(); await b.waitFor({timeout: 20000}); const was = await b.inputValue(); await b.fill(value); await page.locator('#reviewSetup, #review').getByRole('button', {name: 'Save', exact: true}).first().click(); await sleep(1500); await idle(page); await T.snap(`${P}-setting-${value}`); await page.reload(); await idle(page); if (!(await b.isVisible().catch(() => false))) await page.locator('#review-button').click(); await sleep(500); return {was, now: await b.inputValue()}; };
        o.set3 = await set('3'); await T.as(u('se', 'M')); o.three = await every(s, 'three', ['Accept Submission']); o.set0 = await set('0'); await T.as(u('se', 'M')); o.zero = await every(v, 'zero', ['Accept Submission', 'Request Revisions', 'Create New Review Round']); o.set2 = await set('2');
    });

    if (on('pay') && isOJS) await sect('pay', async (o) => {
        const T = TT.F, both = {people: ['se', 'co']};
        const sub = {fee: await mk('F', 'fee', {...both, ...round('F', 'ext', [['r1', 'completed']])}), waive: await mk('F', 'waive', {...both, ...round('F', 'ext', [['r1', 'completed']])}), skipfee: await mk('F', 'skipfee', both), skipwaive: await mk('F', 'skipwaive', both)}; o.sub = sub;
        const accept = async (k, name) => { const s = sub[k], skip = /^skip/.test(k); await T.open(s.id, `${name}-round`, skip ? 'workflow_1' : rk(s)); return hit(T, skip ? 'Accept and Skip Review' : 'Accept Submission', name); };
        await T.as(u('se', 'F')); o.off = await accept('fee', 'pay-off');
        // payments on, no fee yet
        await T.as(u('mg', 'F')); await page.goto(T.url('/management/settings/distribution')); await idle(page); await page.locator('#payments-button').click(); await sleep(600); await idle(page); await T.snap('pay-settings-arrived'); const panel = page.locator('#payments'), enable = panel.getByRole('checkbox').first(); o.arrived = {enabled: await enable.isChecked(), text: flat(await panel.innerText(), 400)}; o.menuBefore = await page.locator('nav a:visible').allInnerTexts().then((l) => l.map((x) => x.trim()).filter((x) => /Payments/.test(x)));
        await enable.check(); await sleep(400); await panel.locator('select[name="currency"]').selectOption({label: 'US Dollar'}); await panel.locator('select[name="paymentPluginName"]').selectOption({label: 'Manual Fee Payment'}); await sleep(400); await panel.locator('textarea[name="manualInstructions"]').fill('Pay by bank transfer.'); await panel.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await idle(page); await T.snap('pay-settings-saved');
        await T.as(u('se', 'F')); o.noFee = await accept('fee', 'pay-nofee');
        await T.as(u('mg', 'F')); await page.goto(T.url('/payments')); await idle(page); await page.locator('a[name="paymentTypes"]').click(); await sleep(800); await idle(page); const fee = page.locator('input[name="publicationFee"]'); await fee.waitFor({timeout: 20000}); o.feeArrived = await fee.inputValue(); o.feeLabels = (await page.locator('#paymentTypesForm label').allInnerTexts()).map((x) => flat(x)); await fee.fill('100'); await page.locator('#paymentTypesForm').getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1200); await idle(page); await T.snap('pay-types-saved');
        const WAY = {fee: 'se', waive: 'ed', skipfee: 'se', skipwaive: 'mg'};
        for (const k of ['fee', 'waive', 'skipfee', 'skipwaive']) {
            const s = sub[k], r = o[k] = {by: WAY[k]}; await T.as(u(WAY[k], 'F')); r.opened = await accept(k, `pay-${k}`); r.radios = (await wizInfo(page)).inputs.map((i) => `${i.checked ? '(x)' : '( )'} ${i.label}`); r.legend = flat(await step().locator('legend').first().innerText().catch(() => null));
            if (/waive/.test(k)) { await step().getByLabel('Waive', {exact: true}).check({force: true}); r.chosen = (await wizInfo(page)).inputs.map((i) => `${i.checked ? '(x)' : '( )'} ${i.label}`); await T.snap(`pay-${k}-chosen`); }
            const x = await T.record(`pay-${k}`); r.closing = x.window; r.sent = x.traffic; r.landed = x.after; await app.mail.find({to: mailOf('au', 'F'), contains: s.title, timeoutMs: 20000}).catch(() => {}); await sleep(3000);
            for (const a of ['au', 'co']) { r[`${a}Mail`] = brief(await box(mailOf(a, 'F'), s.title)); r[`${a}Tasks`] = await tasks(a, s.title, `pay-${k}-${a}-tasks`, 'F'); }
            r.stored = {queued: sql(app, `select count(*) from queued_payments where payment_data like '%"assocId";i:${s.id};%'`).trim(), completed: sql(app, `select count(*) from completed_payments where assoc_id='${s.id}'`).trim()};
        }
        // where the waived Author's task leads
        await T.as(u('au', 'F')); await page.goto(T.url('/dashboard/mySubmissions')); await idle(page); const p = new TasksPanel(page); await p.open(); await p.expectSettled(); await p.row(sub.waive.title).filter({hasText: 'publication fee'}).locator('a').first().click(); await sleep(1500); await idle(page); await T.snap('pay-waive-followed'); o.followed = {url: strip(page.url()), text: flat(await page.locator('body').innerText(), 600)};
        // the editor's side of the waived one: the "Payments" menu, publishing before and after
        await T.as(u('ed', 'F')); const s = sub.waive; const menu = async (name) => { await T.panel().getByRole('button', {name: 'Payments', exact: true}).first().click(); await sleep(900); await idle(page); await T.snap(name); return page.locator('.pkpWorkflow__submissionPayments').first().evaluate((d) => ({text: d.innerText.replace(/\s+/g, ' ').trim(), radios: [...d.querySelectorAll('input[type=radio]')].map((r) => `${r.checked ? '(x)' : '( )'} ${(r.closest('label') || r.parentElement).innerText.trim()}`)})); };
        await T.open(s.id, 'pay-menu-open'); o.menu = await menu('pay-menu'); const box1 = page.locator('.pkpWorkflow__submissionPayments').first(); await box1.locator('input[type=radio]').evaluateAll((l) => l.map((e) => e.value)).then((v) => { o.menuValues = v; });
        await box1.getByText(/Waive/i).first().click(); await box1.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await idle(page); await T.snap('pay-menu-saved'); o.waiveStored = sql(app, `select count(*) from completed_payments where assoc_id='${s.id}'`).trim();
        o.auTasksEnd = await tasks('au', s.title, 'pay-au-end', 'F');
    });

    // needs the charge `pay` sets on context F: publishing a waived and a charged article, before and after "Waived" is saved
    if (on('publish') && isOJS) await sect('publish', async (o) => {
        const T = TT.F; const {WorkflowPage} = pages('WorkflowPage.js');
        const step1 = async (s, name) => {
            const wf = new WorkflowPage(page, st.F), r = {}; await T.open(s.id, `${name}-open`); await wf.selectPage('Issue').catch(() => {}); await sleep(800); await idle(page);
            const b = T.panel().getByRole('button', {name: 'Schedule For Publication', exact: true}).first(); if (!(await b.count())) { await T.snap(name); return {absent: true, header: (await wfInfo(page)).header}; }
            await b.click(); await sleep(1500); await idle(page); const pick = T.top().locator('select').first();
            if (await pick.count()) { await pick.selectOption({label: 'Vol. 1 No. 1 (2026)'}); await T.snap(`${name}-issue`); await T.top().getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2000); await idle(page); }
            await T.snap(name); const w = (await windows(page)).pop(); r.window = w && {text: w.text.slice(-500), controls: w.controls.slice(-5)}; r.bad = bad.slice(-3); return r;
        };
        for (const k of ['fee', 'waive']) {
            const s = await mk('F', `pub${k}`, round('F', 'ext', [['r1', 'completed']])), r = o[k] = {id: s.id};
            await T.as(u('ed', 'F')); await T.open(s.id, `publish-${k}-round`, rk(s)); await hit(T, 'Accept Submission', `publish-${k}-accept`); if (k === 'waive') await step().getByLabel('Waive', {exact: true}).check({force: true}); r.closing = (await T.record(`publish-${k}`)).window; await sleep(1500);
            r.before = await step1(s, `publish-${k}-before`);
            await T.open(s.id, `publish-${k}-menu-open`); await T.panel().getByRole('button', {name: 'Payments', exact: true}).first().click(); await sleep(900); await idle(page); const m = page.locator('.pkpWorkflow__submissionPayments').first(); await m.getByText(/Waive/i).first().click(); await m.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await idle(page); await T.snap(`publish-${k}-waived`);
            r.after = await step1(s, `publish-${k}-after`);
        }
    });

    if (on('paypress') && !isOJS) await sect('paypress', async (o) => {
        const x = isOMP ? 'F' : 'C', T = TT[x]; await T.as(u('mg', x)); await page.goto(T.url('/management/settings/distribution')); await idle(page); o.tabs = (await page.locator('[role="tab"]:visible').allInnerTexts()).map((v) => v.trim()); await T.snap('paypress-distribution');
        if (isOMP) { await page.locator('#payments-button').click(); await sleep(600); await idle(page); await T.snap('paypress-tab'); o.tab = {text: flat(await page.locator('#payments').innerText(), 500), enabled: await page.locator('#payments').getByRole('checkbox').first().isChecked()}; }
        o.menu = (await page.locator('nav a').allInnerTexts()).map((v) => v.trim()).filter((v) => /payment/i.test(v));
        const r = await page.goto(T.url('/payments')).catch(() => null); await T.snap('paypress-address'); o.address = {status: r && r.status(), text: flat(await page.locator('body').innerText(), 160)};
        if (isOMP) { await T.as(u('se', 'F')); for (const stage of stages) { const s = await mk('F', `press${stage}`, round('F', stage, [[rv(stage, 1), 'completed']])); await T.open(s.id, `paypress-${stage}-round`, rk(s)); o[stage] = await hit(T, 'Accept Submission', `paypress-${stage}`); } const s = await mk('F', 'pressskip'); await T.open(s.id, 'paypress-skip-round', 'workflow_1'); o.skip = await hit(T, 'Accept and Skip Review', 'paypress-skip'); }
    });

    // ---------------------------------------------------------------- the copies
    const E = TT.E, cu = (k) => u(k, 'E'), cm = (k) => mailOf(k, 'E');
    const SEND = isOMP ? 'Send to External Review' : 'Send for Review';
    const second = (key) => `${st.E}second${key}@mail.test`, nina = (key) => `${st.E}nina${key}@mail.test`;
    /** The people added on the submission's "Contributors" page, by the manager. */
    async function contributors(s, list) {
        await E.as(cu('mg')); await E.open(s.id, 'copies-contributors-open', KEY); const {WorkflowPage} = pages('WorkflowPage.js'); await new WorkflowPage(page, st.E, isOPS ? {labels: {publicationGroup: 'Preprint'}} : {}).selectPage('Contributors'); await idle(page);
        const X = own('ContributorPages.js'), C = new (X.ContributorsPanel || X.ContributorsScreen)(page); for (const [given, family, email] of list) { await C.addContributor({given, family, email, country: 'Canada', role: 'Author'}); await sleep(700); }
        await E.snap(`copies-contributors-${s.key}`); return (await page.locator('.listPanel--contributor li.listPanel__item, .listPanel__item').allInnerTexts()).map((x) => flat(x, 80));
    }
    const withList = (key) => [['Ben', 'Beta', cm('ben')], ['Cat', 'Gamma', second(key)], ['Eve', 'Epsilon', cm('eve')], ['Nina', 'Noaccount', nina(key)]];
    const CO = ['ben', 'cat', 'eve', 'fay'];
    async function essay(key, submitter, co) { n += 1; const title = `${cap(key)} letter ${Math.random().toString(36).slice(2, 7)}${n}`; const r = await app.api.createSubmission({tag: `${st.E}${key}`, context: st.E, submitter: cu(submitter), title, participants: [{username: cu('se'), role: 'sectionEditor'}, ...co.map((k) => ({username: cu(k), role: 'author'}))]}); return {id: r.submissionId, title, key}; }
    async function account(k, action) {
        const {UsersListPage, DisableUserWindow} = pages('UsersManagementPages.js'); const b = await launch(app); try { await signIn(b.page, cu('mg'), {contextPath: st.E}); const l = new UsersListPage(b.page, st.E); await l.goto(); const r = l.row(cm(k)); await l.chooseAction(r, `${action} User`); const w = new DisableUserWindow(b.page, `${action} ${nm(k, 'E')}`); await w.expectForm(); if (action === 'Disable') await w.reason.fill('Left the project'); await w.ok(); } finally { await b.close(); }
        return sql(app, `select coalesce(disabled,0) from users where username='${cu(k)}'`).trim();
    }
    /** One decision: opened as `who`, `between` run with the page open, its subject marked, recorded; the page and the answer read. */
    async function letter(s, who, decision, {between, file, skip} = {}) {
        const o = {}; await E.as(cu(who)); await E.open(s.id, `copies-${s.key}-stage`, KEY); await E.press(decision, `copies-${s.key}`); let w = await E.read(`copies-${s.key}-page`); o.page = {h1: w.h1, rail: w.rail, chips: w.chips, panel: w.panel, footer: w.footer}; if (between) o.between = await between(); s.mark = `Verdict ${s.title}`;
        if (skip) { await page.getByRole('button', {name: 'Skip this email', exact: true}).first().click(); await sleep(500); await E.snap(`copies-${s.key}-skipped`); }
        else if (w.chips.length) { await subject().fill(s.mark); if (file) o.file = await attach(); await page.locator('main h1').first().click(); }
        o.recorded = await E.record(`copies-${s.key}`, {leave: null}); return o;
    }
    /** Who was mailed about the submission, and how. */
    async function received(s, extra = {}) {
        await app.mail.find({contains: s.title, timeoutMs: 15000}).catch(() => {}); await sleep(5000); const o = {seen: {}, mails: {}}; const list = {ada: cm('ada'), ben: cm('ben'), cat: cm('cat'), catSecond: second(s.key), eve: cm('eve'), fay: cm('fay'), nina: nina(s.key), ...extra};
        for (const [k, a] of Object.entries(list)) { const m = (await box(a, s.title)).map((x) => ({...x, kind: /The following email was sent to/.test(x.text) ? 'copy' : 'letter'})); o.seen[k] = m.map((x) => x.kind); o.mails[k] = m; }
        const all = Object.values(o.mails).flat(), l = all.find((x) => x.kind === 'letter'), c = all.find((x) => x.kind === 'copy'); o.letter = l && {...l, text: l.text.slice(0, 300)}; o.copy = c && {...c, text: c.text.slice(0, 900)}; record(`copies-${s.key}-mails`, o.mails); delete o.mails; return o;
    }
    if (on('copies')) await sect('copies', async (o) => {
        const keys = ['midway', 'decline', ...(isOPS ? [] : ['review']), 'assigned', 'skipped'], S = {}; for (const k of keys) S[k] = await essay(k, 'ada', CO); S.one = await essay('one', 'ada', []); o.lists = {};
        for (const k of keys) o.lists[k] = await contributors(S[k], withList(k)); o.lists.one = await contributors(S.one, [['Nina', 'Noaccount', nina('one')]]); fact('copies-lists', o.lists);
        const pass = async (k, ...a) => { o[k] = await letter(S[k], ...a); Object.assign(o[k], await received(S[k])); fact(`copies-${k}`, o[k]); };
        await pass('midway', 'se', 'Decline Submission', {between: async () => [await account('ben', 'Disable'), await account('fay', 'Disable')]});
        await pass('decline', 'se', 'Decline Submission', {file: true}); if (!isOPS) await pass('review', 'mg', SEND, {file: true}); await pass('skipped', 'se', 'Decline Submission', {skip: true}); await pass('one', 'se', 'Decline Submission');
        // the assigned Authors' screens
        for (const k of isOPS ? ['decline'] : ['decline', 'review']) for (const who of ['ada', 'cat']) { await E.as(cu(who)); const i = await E.open(S[k].id, `copies-${k}-${who}-screen`, null, 'mySubmissions'); o[`${k}Screen_${who}`] = {header: i.header, headings: i.headings, notifications: i.notifications, menu: i.menu, others: i.others}; }
        await E.as(cu('mg')); await E.open(S.decline.id, 'copies-decline-end', KEY); o.log = await E.log('copies-decline-log');
        // the setting's other end
        const set = async (value) => { await E.as(cu('mg')); await page.goto(E.url('/management/settings/workflow')); await idle(page); const tab = page.getByRole('tab', {name: 'Emails', exact: true}); await tab.click(); await sleep(400); const all = page.locator('input[name="notifyAllAuthors"]'); const read = () => all.evaluateAll((l) => l.map((e) => `${e.checked ? '(x)' : '( )'} ${(document.querySelector(`label[for="${e.id}"]`) || e.closest('label')).innerText.trim()}`)); const was = await read(); await page.locator(`input[name="notifyAllAuthors"][value="${value}"]`).check(); await page.getByRole('tabpanel', {name: 'Emails', exact: true}).getByRole('button', {name: 'Save', exact: true}).first().click(); await sleep(1500); await idle(page); const saved = await read(); await E.snap(`copies-setting-${value}`); await page.reload(); await idle(page); await tab.click(); await sleep(300); return {was, saved, reloaded: await read()}; };
        o.setting = await set('false'); await pass('assigned', 'se', 'Decline Submission'); o.back = await set('true');
    });

    if (on('only')) await sect('only', async (o) => {
        const a = await essay('only', 'sola', []), b = isOPS ? null : await essay('onlysend', 'solb', []); await contributors(a, [['Nina', 'Noaccount', nina('only')]]); if (b) await contributors(b, [['Nina', 'Noaccount', nina('onlysend')]]);
        const log = serverLog(app), from = log.mark();
        for (const [s, k, d, twice] of [[a, 'sola', 'Decline Submission', true], ...(b ? [[b, 'solb', SEND, false]] : [])]) {
            const r = o[s.key] = await letter(s, 'se', d, {between: () => account(k, 'Disable')}); const ok = E.top().getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) { await ok.click(); await sleep(800); await idle(page); } r.after = {url: strip(page.url()), h1: (await wizInfo(page)).h1, footer: (await wizInfo(page)).footer, windows: (await windows(page)).length}; await E.snap(`copies-${s.key}-after-ok`);
            if (!E.isWizard()) { r.left = true; } else { r.again = await E.record(`copies-${s.key}-again`, {leave: null, walk: false}); const o2 = E.top().getByRole('button', {name: 'OK', exact: true}); if (await o2.count()) { await o2.click(); await sleep(500); } } void twice;
            Object.assign(r, await received(s, {author: cm(k)})); await E.as(cu('mg')); const i = await E.open(s.id, `copies-${s.key}-end`, d === 'Decline Submission' ? KEY : null); r.end = {header: i.header, status: i.status, actions: i.actions, headings: i.headings, tables: i.tables, db: db(s), decisions: sql(app, `select decision from edit_decisions where submission_id=${s.id} order by edit_decision_id`).split('\n').filter(Boolean).join(' ')}; r.log = await E.log(`copies-${s.key}-log`);
        }
        o.serverLog = log.since(from, {only: `/${st.E}/`}).slice(0, 8).map((x) => flat(x, 300));
        // the page opened once the account is off
        const c = await essay('onlyoff', 'sola', []); await contributors(c, [['Nina', 'Noaccount', nina('onlyoff')]]); o.onlyoff = await letter(c, 'se', 'Decline Submission'); Object.assign(o.onlyoff, await received(c, {author: cm('sola')}));
    });

    if (on('onlyfile') && !isOPS) await sect('onlyfile', async (o) => {
        const make = async (key, submitter) => { n += 1; const title = `${cap(key)} letter ${Math.random().toString(36).slice(2, 7)}${n}`; const r = await app.api.createSubmission({tag: `${st.E}${key}`, context: st.E, submitter: cu(submitter), title, participants: [{username: cu('se'), role: 'sectionEditor'}], files: [{file: 'article.pdf'}]}); return {id: r.submissionId, title, key}; };
        const S = {filefail: await make('filefail', 'eve'), filectl: await make('filectl', 'ada')};
        for (const [k, between] of [['filectl', undefined], ['filefail', () => account('eve', 'Disable')]]) {
            const r = o[k] = await letter(S[k], 'se', SEND, {between}); const ok = E.top().getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) { await ok.click(); await sleep(800); await idle(page); }
            const w = await E.read(`onlyfile-${k}-files-page`).catch(() => null); r.selectFiles = w && {h1: w.h1, ticks: (w.inputs || []).map((i) => `${i.checked ? '[x]' : '[ ]'} ${i.label}`)};
            await E.as(cu('mg')); const i = await E.open(S[k].id, `onlyfile-${k}-end`); r.end = {header: i.header, tables: i.tables};
        }
    });

    if (on('priv')) await sect('priv', async (o) => {
        const T = T0; const {ParticipantsPanel, EditAssignmentWindow} = pages('StageParticipantsPages.js'); const who = isOJS ? ['se', 'ge'] : ['se']; const s = await mk('C', 'priv', {people: who}), r = isOPS ? null : await mk('C', 'privround', {people: [...who, 'sx'], ...round('C', 'ext', [['r1', 'completed']])});
        const key = isOPS ? 'workflow_5' : 'workflow_1', at = [[s, key, 'stage'], ...(r ? [[r, rk(r), 'round']] : [])]; void EditAssignmentWindow;
        for (const k of who) for (const [x, menuKey, name] of at) {
            const v = o[`${k}-${name}`] = {}; await T.as(u(k)); v.before = (await T.open(x.id, `priv-${k}-${name}-before`, menuKey)).actions;
            await T.as(u('mg')); const p = new ParticipantsPanel(page, st.C); await p.goto(x.id, {menuKey}); const w = await p.openEdit(nm(k)); v.form = flat(await w.form().innerText(), 700); v.arrived = await w.recommendOnlyBox().isChecked(); await w.recommendOnlyBox().check(); await T.snap(`priv-${k}-${name}-window`); await w.ok(); await p.goto(x.id, {menuKey}); v.rows = await p.rowLines(); await T.snap(`priv-${k}-${name}-rows`);
            await T.as(u(k)); const i = await T.open(x.id, `priv-${k}-${name}-after`, menuKey); v.after = i.actions; v.box = i.recommendation;
        }
        // the older "Assign" window's own box
        await T.as(u('mg')); const p = new ParticipantsPanel(page, st.C); await p.goto(s.id, {menuKey: key}); const w = await p.openAssign(); await w.chooseRole({ojs: 'Section editor', omp: 'Series editor', ops: 'Moderator'}[app.name]); await w.search(''); await w.choosePerson(nm('sy')); await sleep(500); await T.snap('priv-assign'); o.assign = {box: await w.recommendOnlyBox().isChecked().catch(() => null)}; await w.cancel().catch(() => {});
    });

    if (on('newj')) await sect('newj', async (o) => {
        const {HostedJournalsPage} = pages('HostedJournalsPages.js'), t = tag('u34vk4n'); const w = {ojs: ['Hosted Journals', 'Journals', 'Create Journal'], omp: ['Hosted Presses', 'Presses', 'Create Press'], ops: ['Hosted Servers', 'Servers', 'Create Server']}[app.name];
        await signIn(page, 'admin', {contextPath: 'publicknowledge'}); await idle(page); const H = new HostedJournalsPage(page, {hosted: w[0], table: w[1], create: w[2]}); await H.goto(); const f = await H.openCreate();
        if (await f.languageBox('en').count()) await f.setBox(f.languageBox('en'), true); if (await f.primaryChoice('en').count()) await f.primaryChoice('en').check(); await f.type(f.title(), `New ${t}`); await f.type(f.initials(), 'NEW'); if (await f.abbreviation().count()) await f.type(f.abbreviation(), 'New'); await f.type(f.contactName, 'Nora New'); await f.type(f.contactEmail, `${t}@mail.test`); if (await f.country.count()) await f.country.selectOption({label: 'Canada'}); await f.type(f.path, t); o.saved = (await f.pressSave()).status(); await idle(page); await sleep(1500);
        for (const [name, c] of [['created', t], ['publicknowledge', 'publicknowledge'], ['scratch', st.C]]) {
            const r = o[name] = {}; const go = async (p) => { await page.goto(app.url(`/index.php/${c}/en/management/settings/${p}`)); await idle(page); };
            await go('workflow'); await page.getByRole('tab', {name: 'Emails', exact: true}).click(); await sleep(500); r.notify = await page.locator('input[name="notifyAllAuthors"]').evaluateAll((l) => l.map((e) => `${e.checked ? '(x)' : '( )'} ${(document.querySelector(`label[for="${e.id}"]`) || e.closest('label')).innerText.trim()}`)); r.notifyText = flat(await page.locator('fieldset, .pkpFormField').filter({has: page.locator('input[name="notifyAllAuthors"]')}).last().innerText(), 500); await T0.snap(`newj-${name}-emails`);
            r.tabs = (await page.locator('[role="tab"]:visible').allInnerTexts()).map((v) => v.trim()); const rt = page.locator('#review-button'); if (await rt.count()) { await rt.click(); await sleep(600); await idle(page); r.reviewTabs = (await page.locator('[role="tab"]:visible').allInnerTexts()).map((v) => v.trim()); r.min = await page.getByLabel(/Minimum Confirmed Reviews Required/).first().inputValue().catch(() => null); await T0.snap(`newj-${name}-review`); }
            await go('distribution'); const pt = page.locator('#payments-button'); r.paymentsTab = await pt.count(); if (r.paymentsTab) { await pt.click(); await sleep(600); await idle(page); r.payments = await page.locator('#payments').getByRole('checkbox').first().isChecked(); await T0.snap(`newj-${name}-payments`); }
        }
    });
    await close();
});
