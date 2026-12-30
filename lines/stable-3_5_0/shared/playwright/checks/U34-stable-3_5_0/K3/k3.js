// U34 on stable-3_5_0, claim check chunk K3: "Attach Files", "Select Files", the footer, cancelling and finishing, and what a
// recording leaves (Activity Log, idle days, the author's task and notices, the stage notices, the copied files).
// Spec lines/stable-3_5_0/docs/specs/U34-editorial-decision-recording.md: Rules 6, 9, 10, 11; Side effects "The decision is
// recorded", the table of the author's letters, "The author's task", "The stage notices", "Promoted files"; register A5, A12;
// notes v3 (a press of its own; K1 has the rest), v7, v8, v10, v13, v14, v15.
//
// Per app and run one scratch context C (tag u34vk3<run>…; open reviews by default, empty Publisher Library) and a second, L,
// with a Publisher Library file. Every part seeds its own submissions; PART=a,b narrows (default all, in this order), a later
// part reads outFile('k3-seed.json') of the same PROBE_RUN:
//   seed      the two contexts
//   attach    Submission stage (a preprint server's Production): every source of "Attach Files", the upload slowed, two files at once,
//             chips and crosses; then a page left with "Back" and "Close"
//   library   context L: both libraries, one file from each source attached and sent; a library file deleted after attaching
//   round     {OJS OMP; OMP a second time on Internal Review} a round with an unsubmitted and a submitted reviewer's file: the review
//             source, revisions, a confirmed open review, the decisions of a round recorded one after another, the logs
//   chain     {OJS OMP} "Accept and Skip Review" → "Send To Production" (none ticked) → "Back To Copyediting" → "Send To Production"
//             (one ticked; read while the closing window is open) → back → "Cancel Copyediting" → "Send for Review" (one unticked) →
//             "Cancel Review Round" → "Decline Submission" → "Revert Decline"; OMP "Send to Internal Review"
//             {OPS} "Decline Submission" and "Revert Decline" recorded
//   back      {OJS OMP} "Cancel Copyediting" on a submission that came from a review round
//   cancelr   {OJS OMP} v10: "Cancel Review Round" by round and by the reviewer's state
//   refuse    every refusal of "Record Decision", "View Error", the banners; the recording slowed, pressed twice
//   stale     a wizard whose submission moved on; the same decision recorded in another tab
//   leave     "Cancel" both ways, the breadcrumb, Escape on the windows
//   recommend {OJS OMP} the recommendations' sentences and log lines
//   login     v13: a decision under "Login As", read in the log by a manager
//   days      v14: 40 idle days before a decision; the control decisions; the filter
//   tasks     {OJS OMP} v15: one and two Authors, each revision decision, the later decision
//   taskkept  {OJS OMP} the task after a later "Cancel Review Round" (a round with no reviewer), and after "Create New Review Round"
//   notices   A5 and the stage notices: after every decision, what the Author's screens say; the editors' notice boxes
//   posted    {OPS} v3: a posted preprint's typed decisions
//
// Run (each app twice, PROBE_RUN=s1, then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U34-stable-3_5_0 PROBE_AGENT=ccK3 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U34-stable-3_5_0/K3/k3.js
// Facts: k3-facts-<run>-<app>.json; screens <part>-<label>-<run>-<app>.json / .png; parts that died: k3-summary.
// Reads lib.js beside it; no assertions.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, record, note, idle, tag, outFile, sql, loc} = require('../../../probe');
const {REPO, PDF, MD, D, flat, strip, wfInfo, wizInfo, windows, tools} = require('./lib.js');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'attach', 'library', 'round', 'chain', 'back', 'cancelr', 'refuse', 'stale', 'leave', 'recommend', 'login', 'days', 'tasks', 'taskkept', 'notices', 'posted'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const NOTICES = /Submission accepted\.|Submission declined\.|External review process started\.|Internal review process started\.|A new round of reviews was initiated\.|Declined submission reactivated\.|Production process started\.|Latest editor decision/g;

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const TXT = path.join(REPO, `apps/${app.name}/playwright/fixtures/files/not-an-image.txt`), MAIN = isOPS ? path.join(REPO, 'apps/ops/playwright/fixtures/files/preprint.pdf') : PDF;
    const summary = {};
    const fact = (k, v) => { record('k3-facts', {[k]: v}, {merge: true}); console.log(`[k3 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 260)); };
    async function sect(name, fn) {
        const t0 = Date.now();
        try { await fn(); summary[name] = {ok: true}; } catch (e) { summary[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 6).join(' | ').slice(0, 1000)}; console.log(`[${name} FAILED]`, summary[name].error); }
        summary[name].s = Math.round((Date.now() - t0) / 1000); record('k3-summary', {[name]: summary[name]}, {merge: true});
    }
    const PEOPLE = isOPS ? {mg: [['manager'], 'Mira', 'Manager'], se: [['sectionEditor'], 'Sela', 'Deciding'], se2: [['sectionEditor'], 'Sol', 'Second'], sn: [['sectionEditor'], 'Nils', 'Unassigned'], au: [['author'], 'Ava', 'Author'], co: [['author'], 'Cora', 'Coauthor']}
        : {mg: [['manager'], 'Mira', 'Manager'], ed: [['editor'], 'Edda', 'Editor'], ea: [['editor'], 'Eamon', 'Assigned'], se: [['sectionEditor'], 'Sela', 'Deciding'], se2: [['sectionEditor'], 'Sol', 'Second'], sr: [['sectionEditor'], 'Rec', 'Recommender'], au: [['author'], 'Ava', 'Author'], co: [['author'], 'Cora', 'Coauthor'],
            r1: [['externalReviewer'], 'Rae', 'Unsubmitted'], r2: [['externalReviewer'], 'Rob', 'Submitted'], r3: [['externalReviewer'], 'Ron', 'Invited'], ...(isOMP ? {i1: [['internalReviewer'], 'Ivo', 'Unsubmitted'], i2: [['internalReviewer'], 'Ina', 'Submitted'], i3: [['internalReviewer'], 'Ian', 'Invited']} : {})};
    const usersOf = (t) => Object.entries(PEOPLE).map(([k, [roles, givenName, familyName]]) => ({username: `${t}${k}`, roles, givenName, familyName}));
    if (on('seed')) await sect('seed', async () => {
        const t = tag(`u34vk3${RUN}`), l = `${t}lib`;
        const base = (x, name) => ({tag: x, context: {name: `${name} ${x}`, acronym: 'WIZ', contactName: 'K3 Contact', contactEmail: `${x}c@mail.test`}, users: usersOf(x), ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}), ...(isOPS ? {} : {review: {defaultReviewMode: 'open'}})});
        await app.api.createContext(base(t, 'Outcome')); await app.api.createContext({...base(l, 'Library'), libraryFiles: [{name: 'Style guide', type: 'Marketing'}, {name: 'Permission form', type: 'Permissions'}]});
        fs.writeFileSync(outFile('k3-seed.json'), JSON.stringify({t, l})); fact('seed', {t, l}); note(`ccK3 [${app.name}] ${RUN}: scratch context ${t}, ${l}`);
    });
    const {t, l: L} = JSON.parse(fs.readFileSync(outFile('k3-seed.json'), 'utf8'));
    const u = (k, x = t) => (k === 'admin' ? 'admin' : `${x}${k}`), nm = (k) => PEOPLE[k].slice(1).join(' '), mailOf = (k, x = t) => `${u(k, x)}@mail.test`;
    const ROLE = {se: 'sectionEditor', se2: 'sectionEditor', sr: 'sectionEditor', ea: 'editor', co: 'author'};
    const P = (...keys) => keys.map((k) => ({username: u(k), role: ROLE[k], ...(k === 'sr' ? {recommendOnly: true} : {})}));
    let n = 0;
    async function mk(key, spec = {}, x = t) {
        const title = `${cap(key)} study ${t}${++n}`;
        const r = await app.api.createSubmission({tag: `${t}${key}${n}`.toLowerCase(), context: x, submitter: u('au', x), title, participants: P('se').map((p) => ({...p, username: u('se', x)})), ...spec});
        return {id: r.submissionId, title, rounds: (r.reviewRounds || []).map((y) => y.id)};
    }
    const EXT = 'sendExternalReview', INT = 'sendInternalReview', SKIP = 'skipExternalReview', PROD = 'sendToProduction';
    const rnd = (list, more = {}) => ({reviewers: list.map(([k, status = 'completed', y = {}]) => ({username: u(k), status, ...y})), ...more});
    const two = isOPS ? {} : {files: [{file: 'article.pdf'}, {file: 'notes.md'}]};
    const db = (id) => ({submission: sql(app, `select stage_id, status from submissions where submission_id=${id}`), decisions: sql(app, `select decision, coalesce(review_round_id,0) from edit_decisions where submission_id=${id} order by edit_decision_id`).split('\n').filter(Boolean).join(' '), rounds: isOPS ? '' : sql(app, `select review_round_id, stage_id, round, status from review_rounds where submission_id=${id} order by review_round_id`).split('\n').filter(Boolean).join(' ')});
    const rows = (id, k) => sql(app, `select type, level from notifications where assoc_id=${id} and user_id=(select user_id from users where username='${u(k)}') order by notification_id`).split('\n').filter(Boolean).join(' ');
    const mailSeen = async (k, title, x = t) => { const m = await app.mail.find({to: mailOf(k, x), contains: title, timeoutMs: 8000}).catch(() => null); if (!m) return null; const f = await app.mail.fullMessage(m.ID).catch(() => ({})); return {subject: m.Subject, from: f.From && `${f.From.Name} <${f.From.Address}>`, files: (f.Attachments || []).map((a) => a.FileName), text: flat(f.Text || '', 600), unfilled: /\{\$/.test(`${f.Subject || ''}${f.Text || ''}${f.HTML || ''}`)}; };
    const mails = (k, title) => app.mail.count({to: mailOf(k), contains: title}).catch((e) => flat(e.message, 100));
    const KEY = isOPS ? 'workflow_5' : null;

    const {page, close} = await launch(app);
    const bad = [], sent = [], asked = [];
    const watch = (p) => {
        p.on('response', (r) => { const q = r.request(); if (r.status() >= 400) bad.push(`${r.status()} ${q.method()} ${strip(r.url())}`); if (q.method() !== 'GET' && /\/api\/v1\//.test(r.url())) sent.push(`${r.status()} ${q.headers()['x-http-method-override'] || q.method()} ${strip(r.url()).replace(/^.*\/api\/v1/, '')}`); });
        p.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    };
    watch(page);
    const sees = {mark: () => [bad.length, sent.length, asked.length], since: ([b, s, a]) => ({bad: bad.slice(b), sent: sent.slice(s), asked: asked.slice(a)})};
    const T = tools(app, page, t, sees), TL = tools(app, page, L, sees);
    const sleep = (ms) => page.waitForTimeout(ms);
    const step = () => page.locator('.pkpStep:not([hidden])').first();
    const button = (name) => page.getByRole('button', {name, exact: true}).first();

    // ---------------------------------------------------------------- the windows of "Attach Files"
    /** The window on top: title, group heading, rows, buttons with their state, the drop zone. */
    const win = () => page.locator('[role="dialog"]:visible').last().evaluate((d) => {
        const vis = (e) => !!(e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'), tx = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
        const lab = d.getAttribute('aria-labelledby') && document.getElementById(d.getAttribute('aria-labelledby'));
        const all = tx(d), at = all.indexOf(' Close '), z = d.querySelector('.fileAttacherUpload__wrapper');
        return {title: tx(lab), text: all.slice(at < 0 ? 0 : at + 7).slice(0, 900), headings: [...d.querySelectorAll('h1,h2,h3')].filter(vis).map(tx), rows: [...d.querySelectorAll('.selectSubmissionFileListItem')].filter(vis).map((r) => `${r.querySelector('input').checked ? '[x]' : '[ ]'} ${tx(r)}`),
            buttons: [...d.querySelectorAll('button, a.pkpButton, a[role=button]')].filter(vis).map((b) => `${tx(b) || b.getAttribute('aria-label')}${b.disabled ? ' (greyed)' : ''}`).filter((b) => !/^(Help|Tasks|Close)|^[A-Z]{2} /.test(b)), zone: z ? {border: getComputedStyle(z).borderStyle, inner: [...z.querySelectorAll('*')].map((e) => getComputedStyle(e).borderStyle).filter((x) => /dashed/.test(x)).length} : null};
    }).catch((e) => ({error: flat(e.message, 200)}));
    const chips = () => step().locator('.composer__attachment').evaluateAll((e) => e.map((c) => c.innerText.replace(/\s+/g, ' ').trim())).catch(() => []);
    const winCount = async () => (await windows(page)).length;
    const press = async (name) => { await T.top().getByRole('button', {name, exact: true}).first().click(); await sleep(700); await idle(page); };
    const openAttach = async (name) => { await step().getByRole('button', {name: 'Attach Files', exact: true}).first().click(); await sleep(700); await idle(page); if (name) await T.snap(name); return win(); };
    /** Every source of the decision page on screen read once; each second window left by "Back". */
    async function sources(name) {
        const o = {first: await openAttach(`${name}-attach`)};
        for (const [b, k] of [['Upload File', 'upload'], ['Attach Review Files', 'review'], ['Attach Submission Files', 'submission'], ['Attach Library Files', 'library']]) {
            if (!(await T.top().getByRole('button', {name: b, exact: true}).count())) { o[k] = 'not offered'; continue; }
            await press(b); await T.snap(`${name}-attach-${k}`); o[k] = await win();
            const other = T.top().getByRole('button', {name: /^Other Files/}).first();
            if (await other.count()) {
                await other.click(); await sleep(400); const list = page.locator('.pkpDropdown__action:visible'); o[k].groups = (await list.allInnerTexts()).map((x) => x.trim()); await T.snap(`${name}-attach-${k}-groups`);
                await list.last().click(); await sleep(700); await idle(page); await T.snap(`${name}-attach-${k}-second`); const w = await win(); o[k].second = {headings: w.headings, rows: w.rows, text: w.text.slice(0, 200)};
            }
            await press('Back'); o[`${k}Back`] = (await win()).title;
        }
        await T.close(); o.windowsLeft = await winCount(); return o;
    }
    /** Tick rows of a source by a text they contain, "Attach Selected". */
    async function attachFrom(b, texts, name) {
        await openAttach(); await press(b); const o = {before: await win()};
        for (const x of texts) await T.top().locator('.selectSubmissionFileListItem').filter({hasText: x}).locator('input').first().check({force: true}); await sleep(200);
        o.ticked = (await win()).buttons; if (name) await T.snap(name); await press('Attach Selected'); o.windowsLeft = await winCount(); o.chips = await chips(); return o;
    }
    const fieldErrors = () => step().locator('.pkpFieldError, [class*="FieldError"], [class*="fieldError"]').evaluateAll((e) => e.filter((x) => x.getClientRects().length).map((x) => `${x.id.replace(/^.*?-(?=\w+-?error)/i, '')}: ${x.innerText.replace(/\s+/g, ' ').trim()}`)).catch(() => []);
    /** Press, walk (each page read), record, leave; what the table of Rule 11 and of the author's letters needs, and where it lands. */
    async function decide(b, name, {choice, attach, files, before, extra} = {}) {
        const p = await T.press(b, name, choice); if (!p.url || !T.isWizard()) return {pressed: p}; const o = {heading: null, address: p.url, window: p.window && p.window.text.slice(-420)};
        const pages = []; for (let i = 1; i < 6; i++) {
            const w = await T.read(`${name}-p${i}`); if (i === 1) { o.heading = w.h1; o.sentence = w.sentence; if (attach) o.attach = await sources(`${name}-p1`); if (before) o.before = await before(); }
            pages.push({h1: w.h1, footer: w.footer, step: w.panel, chips: w.chips, template: (w.templates || [])[0], subject: (w.inputs.find((x) => /subject/i.test(x.label || '')) || {}).value, files: w.panels});
            if (w.panels.length && files) o.unticked = await files();
            if (await T.rec().isVisible().catch(() => false)) break; await button('Continue').click(); await sleep(400);
        }
        o.pages = pages; if (extra) { const r = await T.record(name, {leave: null, walk: false}); o.whileOpen = await extra(); o.closing = r.window && {title: r.window.name, text: r.window.text, controls: r.window.controls, links: r.window.links}; o.sent = r.traffic; await T.top().locator('a:visible').first().click(); await sleep(900); await T.settlePanel(); const i = await T.readPanel(`${name}-after`); o.landed = {url: strip(page.url()), header: i.header, actions: i.actions, tables: i.tables}; return o; }
        const r = await T.record(name, {walk: false}); o.closing = r.window && {title: r.window.name, text: r.window.text, controls: r.window.controls, links: r.window.links}; o.sent = r.traffic; o.banner = r.banner; const i = await wfInfo(page); o.landed = {...(r.after || {}), notifications: i.notifications, tables: i.tables}; return o;
    }
    const untick = (x) => async () => { await step().locator('.selectSubmissionFileListItem').filter({hasText: x}).locator('input').first().uncheck({force: true}); await sleep(200); const w = await wizInfo(page); return w.panels; };
    const none = async () => { for (const b of await step().locator('.selectSubmissionFileListItem input').all()) await b.uncheck({force: true}); await sleep(200); return (await wizInfo(page)).panels; };
    const tickOne = async () => { await step().locator('.selectSubmissionFileListItem input').first().check({force: true}); await sleep(200); return (await wizInfo(page)).panels; };
    const log = async (id, name, key = KEY) => { await T.open(id, `${name}-workflow`, key); return T.log(name); };
    /** The header's Tasks window: the rows about one title, and where a press on its row goes. */
    async function tasks(name, title, follow) {
        await page.getByRole('button', {name: /^Tasks( \d+)?$/}).first().click(); await sleep(1500); await idle(page); await T.snap(name);
        const o = {rows: await T.top().locator('tr').evaluateAll((e, x) => e.filter((r) => r.innerText.includes(x) && r.getClientRects().length).map((r) => r.innerText.replace(/\s+/g, ' ').trim()), title), all: (await win()).text.slice(0, 500)};
        if (follow && o.rows.length) { await T.top().locator('tr').filter({hasText: title}).locator('a:visible').first().click(); await sleep(1500); await idle(page); await T.settlePanel(); o.opens = strip(page.url()); await T.snap(`${name}-opened`); o.header = (await wfInfo(page)).header; } else await T.close();
        return o;
    }
    /** Every reviewer page up to an uploaded file; `submit` sends the review. */
    async function review(k, id, file, submit, name) {
        await T.as(u(k)); await page.goto(T.url(`/reviewer/submission/${id}`)); await idle(page);
        const vis = (x) => page.getByRole('button', {name: x}).filter({visible: true}); const s1 = vis(/Accept Review, Continue to Step #2|^Save and continue$/), s2 = vis('Continue to Step #3'), s3 = vis('Submit Review');
        await s1.or(s2).or(s3).first().waitFor({timeout: 30000}); if (await s1.count()) { const c = page.locator('input[name="privacyConsent"]').filter({visible: true}); if (await c.count()) await c.check(); await s1.first().click(); await idle(page); }
        await s2.or(s3).first().waitFor({timeout: 30000}); if (await s2.count()) { await s2.first().click(); await idle(page); } await s3.waitFor({timeout: 30000}); await sleep(800); await idle(page);
        await page.locator('a:visible').filter({hasText: /^\s*Upload File\s*$/}).first().click(); await T.upload(file); await T.snap(`${name}-uploaded`);
        if (!submit) return 'uploaded, not submitted';
        await page.waitForFunction(() => window.tinymce && window.tinymce.get().some((e) => /comments/i.test(e.id) && e.initialized), null, {timeout: 15000}).catch(() => {});
        await page.evaluate(() => { for (const e of window.tinymce.get()) if (/comments/i.test(e.id)) { e.setContent('<p>Words for the author.</p>'); e.save(); } });
        const rec = page.locator('select#recommendation:visible, select[name="recommendation"]:visible').first(); if (await rec.count()) await rec.selectOption({index: 1});
        await s3.click(); await sleep(900); await T.top().getByRole('button', {name: 'OK', exact: true}).click(); await page.getByText(/Review Submitted|has been submitted/i).first().waitFor({timeout: 30000}).catch(() => {}); await idle(page); await T.snap(`${name}-submitted`);
        return flat(await page.locator('main').first().innerText().catch(() => ''), 200);
    }
    /** The author's side of a round: the reviews offered, the files in each "Read Review" window. */
    async function authorReviews(id, name) {
        const i = await T.open(id, name, null, 'mySubmissions'); const o = {header: i.header, status: i.status, reviewers: i.tables.filter((x) => /Reviewers/i.test(x.name || '')).map((x) => x.rows)}; const b = T.panel().getByRole('button', {name: /Read Review/}); o.offered = await b.count();
        for (let k = 0; k < o.offered; k++) { await b.nth(k).click(); await sleep(1500); await idle(page); await T.snap(`${name}-review${k + 1}`); (o.windows = o.windows || []).push((await win()).text.slice(0, 500)); await T.close(); } return o;
    }

    // ================================================================ parts
    if (on('attach')) await sect('attach', async () => {
        const s = await mk('attach', two), o = {}; await T.as(u('se')); await T.open(s.id, 'attach-workflow', KEY); await T.press('Decline Submission', 'attach'); await T.read('attach-p1');
        await loc(page, 'the letter toolbar: "Attach Files"', step().getByRole('button', {name: 'Attach Files', exact: true}).first()); o.sources = await sources('attach');
        // the upload, slowed: progress, two files at once, "Remove", "Attach Files"
        await page.route(/temporaryFiles/, async (r) => { await new Promise((x) => setTimeout(x, 2500)); await r.continue().catch(() => {}); });
        await openAttach(); await press('Upload File'); const [chooser] = await Promise.all([page.waitForEvent('filechooser', {timeout: 8000}).catch(() => null), T.top().getByRole('button', {name: 'Add Files', exact: true}).click()]); o.addFiles = chooser ? `opens the computer's file window, several at once: ${chooser.isMultiple()}` : 'no file window';
        await T.top().locator('input[type=file]').first().setInputFiles([MAIN, TXT]); await sleep(900); o.uploading = await win(); await page.screenshot({path: outFile('attach-uploading.png')}).catch(() => {}); await page.unrouteAll({behavior: 'wait'}); await T.top().getByRole('button', {name: /^Remove/}).nth(1).waitFor({timeout: 30000}).catch(() => {}); await idle(page); await sleep(500);
        o.uploaded = await win(); await T.snap('attach-uploaded'); await T.top().getByRole('button', {name: /^Remove/}).first().click(); await sleep(400); o.afterRemove = await win(); await T.snap('attach-uploaded-removed');
        // left without "Attach Files": "Back", then the upload window again; then "Close"
        await press('Back'); o.backOn = (await win()).title; await press('Upload File'); o.reopened = await win(); await T.top().locator('input[type=file]').first().setInputFiles([TXT]); await T.top().getByRole('button', {name: /^Remove/}).first().waitFor({timeout: 30000}).catch(() => {}); await sleep(500); await T.close(); o.closedWith = {windows: await winCount(), title: (await winCount()) ? (await win()).title : null, chips: await chips()}; for (let i = 0; i < 3 && await winCount(); i++) await T.close();
        await openAttach(); await press('Upload File'); await T.top().locator('input[type=file]').first().setInputFiles([MAIN, TXT]); await T.top().getByRole('button', {name: /^Remove/}).nth(1).waitFor({timeout: 30000}).catch(() => {}); await sleep(500); await press('Attach Files'); o.attached = {windows: await winCount(), chips: await chips()}; await T.snap('attach-chips');
        await step().locator('.composer__attachment').first().getByRole('button').click(); await sleep(400); o.crossed = await chips(); await T.snap('attach-chip-removed');
        if (!isOPS) { o.submission = await attachFrom('Attach Submission Files', ['notes.md'], 'attach-submission-ticked'); await step().locator('.composer__attachment').last().getByRole('button').click(); await sleep(400); o.submissionCrossed = await chips(); }
        o.cancel = await T.cancel('attach'); fact('attach', o);
        if (!isOPS) { await T.open(s.id, 'attach-send-workflow'); await T.press(isOJS ? 'Send for Review' : 'Send to External Review', 'attach-send'); await T.settle(); fact('attach:send to review', await sources('attach-send')); await T.cancel(); }
    });

    if (on('library')) await sect('library', async () => {
        const lf = {libraryFiles: [{name: 'Signed agreement', type: 'Other'}, {name: 'Spare agreement', type: 'Reports'}]}; const s = await mk('library', {...two, ...lf}, L), o = {}; await TL.as(u('se', L)); await TL.open(s.id, 'library-workflow', KEY); await TL.press('Decline Submission', 'library'); await TL.settle();
        o.window = await attachFrom('Attach Library Files', ['Style guide', 'Signed agreement'], 'library-ticked'); if (!isOPS) o.submission = await attachFrom('Attach Submission Files', ['notes.md']); await openAttach(); await press('Upload File'); await T.top().locator('input[type=file]').first().setInputFiles([TXT]); await T.top().getByRole('button', {name: /^Remove/}).first().waitFor({timeout: 30000}).catch(() => {}); await sleep(400); await press('Attach Files'); o.chips = await chips(); await T.snap('library-chips');
        const r = await TL.record('library'); o.recorded = r.window && r.window.name; o.landed = r.after; o.mail = await mailSeen('au', s.title, L); fact('library', o);
        // a file attached, then deleted in another tab
        const x = await mk('gonefile', {...two, ...lf}, L), g = {}; await TL.open(x.id, 'gone-workflow', KEY); await TL.press('Decline Submission', 'gone'); await TL.settle(); g.chips = (await attachFrom('Attach Library Files', ['Signed agreement', 'Spare agreement'])).chips;
        const p2 = await page.context().newPage(); try { await p2.goto(TL.wf(x.id, KEY)); await idle(p2); await p2.getByRole('button', {name: 'Library', exact: true}).first().click(); const w = p2.locator('[role="dialog"]:visible').last(); await w.getByText('Signed agreement').first().waitFor({timeout: 30000}); await idle(p2); const row = w.locator('tr.gridRow').filter({hasText: 'Signed agreement'}).first(); await row.locator('a.show_extras').click(); await p2.waitForTimeout(500); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Delete', exact: true}).click(); await p2.waitForTimeout(700); await p2.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'OK', exact: true}).click(); await p2.waitForTimeout(1200); await idle(p2); g.libraryAfter = flat(await w.innerText().catch(() => ''), 300); } catch (e) { g.deleteFailed = flat(e.message, 300); } await p2.close();
        const q = await TL.record('gone', {leave: null}); g.refused = {window: q.window && q.window.text, banner: q.banner, notices: q.notices, traffic: q.traffic, errors: await fieldErrors()}; await T.snap('gone-refused'); g.db = db(x.id);
        await step().locator('.composer__attachment').filter({hasText: /OTH/}).getByRole('button').click(); await sleep(500); g.afterCross = {banner: (await wizInfo(page)).banner, errors: await fieldErrors(), chips: await chips()}; const z = await TL.record('gone2'); g.recorded = z.window && z.window.name; g.mail = await mailSeen('au', x.title, L); fact('library:deleted', g);
    });

    if (on('round') && !isOPS) for (const kind of isOMP ? ['external', 'internal'] : ['external']) await sect(`round-${kind}`, async () => {
        const int = kind === 'internal', [a, b, c] = int ? ['i1', 'i2', 'i3'] : ['r1', 'r2', 'r3'], l = (x) => `round-${kind}-${x}`, F = (x, v) => fact(`round:${kind}:${x}`, v), ch = int ? undefined : 0;
        const s = await mk(`round${kind}`, {...two, decisions: [int ? INT : EXT], participants: P('se'), reviewRounds: [rnd([[a, 'accepted'], [b, 'accepted'], [c, 'invited']], {files: [{file: 'article.pdf'}], ...(int ? {stage: 'internal'} : {})})]});
        F('reviews', {a: await review(a, s.id, TXT, false, l('unsubmitted')), b: await review(b, s.id, MD, true, l('submitted'))});
        await T.as(u('se')); await T.open(s.id, l('workflow')); let picked;
        const req = await decide('Request Revisions', l('request'), {choice: ch, attach: true, before: async () => { picked = await attachFrom('Attach Review Files', [nm(a), nm(b)], l('request-ticked')); return picked; }}); F('request', req); F('request mail', await mailSeen('au', s.title));
        await T.as(u('au')); F('author after request', await authorReviews(s.id, l('author'))); F('task after request', await tasks(l('task-request'), s.title));
        await T.open(s.id, l('author-upload'), null, 'mySubmissions'); await T.panel().getByRole('button', {name: 'Upload revisions', exact: true}).first().click(); await T.upload(TXT); await T.open(s.id, l('author-uploaded'), null, 'mySubmissions');
        // the editor confirms the submitted review; the author reads again
        await T.as(u('se')); await T.open(s.id, l('before-confirm')); const rr = T.panel().getByRole('button', {name: /Read Review/}).first(); if (await rr.count()) { await rr.click(); await sleep(1500); await idle(page); await T.snap(l('editor-review')); await T.top().getByRole('button', {name: 'Confirm', exact: true}).click().catch(() => {}); await sleep(1500); await idle(page); const i = await T.open(s.id, l('confirmed')); F('confirmed', i.tables.filter((x) => /Reviewers/i.test(x.name || ''))); }
        await T.as(u('au')); F('author after confirm', await authorReviews(s.id, l('author-confirmed')));
        await T.as(u('se')); await T.open(s.id, l('accept-workflow')); await T.press('Accept Submission', l('accept-look')); await T.settle(); const at = await sources(l('accept-look')); const walk = await T.walk(l('accept-look')); F('accept looked at', {attach: at, walk}); await T.cancel();
        if (int) { await T.open(s.id, l('ext-workflow')); await T.press('Send to External Review', l('ext-look')); F('send to external looked at', await T.walk(l('ext-look'))); await T.cancel(); }
        await T.open(s.id, l('newround-workflow')); F('new round', await decide('Create New Review Round', l('newround'), {attach: true})); const r1 = await T.open(s.id, l('round1'), `workflow_${int ? 2 : 3}_${s.rounds[0]}`); F('round 1 after', r1.tables);
        await T.open(s.id, l('decline-workflow')); F('decline', await decide('Decline Submission', l('decline'), {attach: true})); F('revert', await decide('Revert Decline', l('revert'), {attach: true}));
        await T.open(s.id, l('cancel-workflow')); F('cancel round 2', await decide('Cancel Review Round', l('cancelround'), {attach: true})); if (!int) { await T.open(s.id, l('resubmit-workflow')); F('resubmit', await decide('Request Revisions', l('resubmit'), {choice: 1, attach: true})); }
        await T.open(s.id, l('accept-workflow2')); const acc = await decide('Accept Submission', l('accept')); F('accept', acc); F('log', await log(s.id, l('log')));
        if (int) { const x = await mk('extfromint', {...two, decisions: [INT], reviewRounds: [rnd([['i2']], {stage: 'internal'})]}); await T.open(x.id, l('sendext-workflow')); F('send to external', await decide('Send to External Review', l('sendext'), {attach: true})); F('send to external log', await log(x.id, l('sendext-log'))); F('send to external mail', await mailSeen('au', x.title)); }
    });

    if (on('chain') && !isOPS) await sect('chain', async () => {
        const s = await mk('chain', two), F = (k, v) => fact(`chain:${k}`, v); await T.as(u('se')); await T.open(s.id, 'chain-workflow');
        F('skip review', await decide('Accept and Skip Review', 'chain-skip', {attach: true})); F('production, none', await decide('Send To Production', 'chain-prod', {attach: true, files: none})); F('production lists', (await T.open(s.id, 'chain-prod-stage', 'workflow_5')).tables); F('production mail', await mailSeen('au', s.title));
        F('back to copyediting, no file', await decide('Back To Copyediting', 'chain-back', {attach: true})); F('back mail', await mailSeen('au', s.title));
        F('production, one', await decide('Send To Production', 'chain-prod2', {files: tickOne, extra: async () => { const p2 = await page.context().newPage(); try { await p2.goto(T.wf(s.id, 'workflow_5')); await p2.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 30000}); await idle(p2); await p2.waitForTimeout(1200); await idle(p2); const i = await wfInfo(p2); return {tables: i.tables, header: i.header}; } finally { await p2.close(); } }}));
        F('copyediting lists', (await T.open(s.id, 'chain-copy-stage', 'workflow_4')).tables); await T.open(s.id, 'chain-back2-workflow'); F('back to copyediting, a file', await decide('Back To Copyediting', 'chain-back2', {attach: true}));
        await T.open(s.id, 'chain-cancelcopy-workflow', 'workflow_4'); F('cancel copyediting', await decide('Cancel Copyediting', 'chain-cancelcopy', {attach: true})); F('cancel copyediting mail', await mailSeen('au', s.title)); F('cancel copyediting db', db(s.id));
        await T.open(s.id, 'chain-send-workflow'); F('send to review, one unticked', await decide(isOJS ? 'Send for Review' : 'Send to External Review', 'chain-send', {files: untick('notes.md')})); F('round lists', (await T.open(s.id, 'chain-round')).tables); F('submission lists', (await T.open(s.id, 'chain-submission', 'workflow_1')).tables);
        await T.open(s.id, 'chain-cancelround-workflow'); F('cancel round 1', await decide('Cancel Review Round', 'chain-cancelround', {attach: true})); await T.open(s.id, 'chain-decline-workflow'); F('decline', await decide('Decline Submission', 'chain-decline', {attach: true})); F('revert', await decide('Revert Decline', 'chain-revert', {attach: true}));
        if (isOMP) { await T.open(s.id, 'chain-internal-workflow'); F('send to internal', await decide('Send to Internal Review', 'chain-internal', {attach: true})); F('internal lists', (await T.open(s.id, 'chain-internal-round')).tables); F('cancel internal round', await decide('Cancel Review Round', 'chain-internal-cancel')); }
        F('log', await log(s.id, 'chain-log')); F('db', db(s.id));
    });

    if (on('chain') && isOPS) await sect('chain', async () => {
        const s = await mk('chain'), F = (k, v) => fact(`chain:${k}`, v); await T.as(u('se')); await T.open(s.id, 'chain-workflow', KEY); F('decline', await decide('Decline Submission', 'chain-decline', {attach: true})); F('decline mail', await mailSeen('au', s.title)); await T.open(s.id, 'chain-declined', KEY); F('revert', await decide('Revert Decline', 'chain-revert', {attach: true})); F('revert mail', await mailSeen('au', s.title)); F('log', await log(s.id, 'chain-log')); F('db', db(s.id));
    });

    if (on('back') && !isOPS) await sect('back', async () => {
        const s = await mk('backround', {...two, decisions: [EXT, 'accept'], reviewRounds: [rnd([['r2']])]}); await T.as(u('se')); await T.open(s.id, 'back-workflow'); fact('back:from a round', {...(await decide('Cancel Copyediting', 'back-cancelcopy')), db: db(s.id)});
        if (isOMP) { const x = await mk('backinternal', {...two, decisions: [INT, 'acceptFromInternal'], reviewRounds: [rnd([['i2']], {stage: 'internal'})]}); await T.open(x.id, 'back-int-workflow'); fact('back:from an internal round', {...(await decide('Cancel Copyediting', 'back-int')), db: db(x.id)}); }
        const e = await mk('emptydraft', {decisions: [SKIP]}); await T.open(e.id, 'back-empty-workflow'); await T.press('Cancel Copyediting', 'back-empty'); await T.settle(); fact('back:no draft file', await sources('back-empty')); await T.cancel();
    });

    if (on('cancelr') && !isOPS) await sect('cancelr', async () => {
        await T.as(u('se')); const st = {none: [], invited: [['r3', 'invited']], accepted: [['r1', 'accepted']], declined: [['r3', 'declined']], completed: [['r2']], 'invited and declined': [['r1', 'invited'], ['r3', 'declined']]}, o = {};
        for (const [k, list] of Object.entries(st)) { const x = await mk(`cr${k.replace(/ /g, '')}`, {decisions: [EXT], reviewRounds: [rnd(list)]}); const y = await mk(`crr${k.replace(/ /g, '')}`, {decisions: [EXT], reviewRounds: [rnd([['r2']]), rnd(list)]}); const a = await T.open(x.id, `cancelr-1-${k}`), b = await T.open(y.id, `cancelr-2-${k}`); o[k] = {round1: a.actions.includes('Cancel Review Round'), round2: b.actions.includes('Cancel Review Round')}; if (k === 'invited') { for (const [z, w] of [[x, '1'], [y, '2']]) { await T.open(z.id, `cancelr-${w}-press`); if ((await wfInfo(page)).actions.includes('Cancel Review Round')) { fact(`cancelr:round ${w} recorded`, {...(await decide('Cancel Review Round', `cancelr-${w}`)), mail: await mailSeen('r3', w === '1' ? x.title : y.title), db: db(z.id)}); fact(`cancelr:round ${w} log`, await log(z.id, `cancelr-${w}-log`)); } } } }
        fact('cancelr:offered', o);
    });

    if (on('refuse')) await sect('refuse', async () => {
        const o = {}, s = isOPS ? await mk('refuse') : await mk('refuse', {...two, decisions: [EXT], reviewRounds: [rnd([['r2'], ['r1']])]}); await T.as(u('se')); await T.open(s.id, 'refuse-workflow', KEY); await T.press(isOPS ? 'Decline Submission' : 'Accept Submission', 'refuse'); await T.settle();
        const subject = () => step().getByLabel(/^Subject/).first(); const body = async (txt) => { const f = step().frameLocator('iframe').first().locator('body'); await f.click(); await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); if (txt) await page.keyboard.type(txt); await sleep(400); }; const go = async (i) => { await page.locator('.pkpSteps button.pkpSteps__step__label').nth(i).click(); await T.settle(); };
        const state = async (name) => { await T.snap(name); const w = await wizInfo(page); return {h1: w.h1, footer: w.footer, banner: w.banner, errors: await fieldErrors(), windows: (await windows(page)).map((x) => x.text.slice(0, 200))}; };
        const last = async () => { for (let i = 0; i < 5 && !(await T.rec().isVisible().catch(() => false)); i++) { await button('Continue').click(); await T.settle(); } }; const rec = async (name) => { await last(); await T.rec().click(); await sleep(1500); await idle(page); return state(name); };
        o.p1 = await state('refuse-p1'); await subject().fill(''); o.emptied = await state('refuse-p1-emptied');
        if (!isOPS) { await button('Continue').click(); await T.settle(); o.p2 = await state('refuse-p2'); for (let i = 0; i < 4 && await step().getByRole('button', {name: /^Remove /}).count(); i++) { await step().getByRole('button', {name: /^Remove /}).first().click(); await sleep(300); } await button('Continue').click(); await T.settle(); o.p3 = await state('refuse-p3'); await button('Previous').click(); await T.settle(); o.previous = (await wizInfo(page)).h1; }
        o.refused1 = await rec('refuse-1'); o.position = await page.evaluate(() => { const b = document.querySelector('.decision__error'), r = document.querySelector('.pkpSteps'), h = document.querySelector('h1'); return b && r && {bannerUnderHeading: b.getBoundingClientRect().y > h.getBoundingClientRect().y, bannerAboveRail: b.getBoundingClientRect().y < r.getBoundingClientRect().y}; });
        await page.locator('.decision__error').first().getByRole('button', {name: 'View Error', exact: true}).click(); await sleep(500); o.viewError1 = await state('refuse-1-view1'); if (!isOPS) { await page.locator('.decision__error').nth(1).getByRole('button', {name: 'View Error', exact: true}).click(); await sleep(500); o.viewError2 = await state('refuse-1-view2'); await go(0); }
        o.again = await rec('refuse-again'); await go(0).catch(() => {}); await subject().fill('Outcome of your work'); await sleep(400); o.subjectFixed = await state('refuse-subject-fixed');
        await step().getByRole('button', {name: 'Add CC/BCC', exact: true}).click(); await sleep(300); await step().getByLabel(/^CC/).first().fill('not-an-address'); await step().getByLabel(/^BCC/).first().fill('good@mail.test, bad@'); await body(''); o.refused2 = await rec('refuse-2'); await go(0).catch(() => {}); o.refused2p1 = await state('refuse-2-p1');
        await step().getByLabel(/^CC/).first().fill(''); await step().getByLabel(/^BCC/).first().fill(''); await sleep(300); o.addressesFixed = await state('refuse-addresses-fixed'); await body(`Dear author, a decision on ${s.title}.`); o.bodyFixed = await state('refuse-body-fixed');
        if (!isOPS) { await go(1); const to = step().locator('.pkpAutosuggest input').first(); await to.click(); await to.pressSequentially('Rob', {delay: 60}); await sleep(700); await page.locator('[class*="utosuggest__results"] li, .autosuggest__results-item').locator('visible=true').first().click(); await sleep(500); o.reviewerBack = await state('refuse-reviewer-back'); }
        o.dbBefore = db(s.id); o.mailBefore = await mails('au', s.title);
        // recorded with the answer slowed: a double click, a third press while it runs
        await page.route(/\/submissions\/\d+\/decisions/, async (r) => { await new Promise((x) => setTimeout(x, 2500)); await r.continue().catch(() => {}); }); await last(); const m = sees.mark(); await T.rec().dblclick(); await sleep(400); o.running = await page.evaluate(() => { const f = document.querySelector('.decision__footer'); const v = (e) => e.getClientRects().length > 0; return {spinner: [...f.querySelectorAll('.pkpSpinner, [class*="pinner"]')].filter(v).length, buttons: [...f.querySelectorAll('button')].filter(v).map((x) => `${x.innerText.trim()}${x.disabled ? ' (greyed)' : ''}`)}; }); await page.screenshot({path: outFile('refuse-running.png')}).catch(() => {}); await page.mouse.move(5, 5); await T.rec().click({force: true, timeout: 800}).catch(() => {});
        await page.waitForFunction(() => [...document.querySelectorAll('[role=dialog]')].some((e) => e.getClientRects().length), null, {timeout: 40000}).catch(() => {}); await page.unrouteAll({behavior: 'wait'}); await idle(page); await T.snap('refuse-recorded'); o.closing = (await windows(page)).pop(); o.traffic = sees.since(m); o.db = db(s.id); o.mail = await mails('au', s.title); fact('refuse', o); fact('refuse:log', await log(s.id, 'refuse-log'));
    });

    if (on('stale')) await sect('stale', async () => {
        await T.as(u('se')); const p2 = await page.context().newPage(); watch(p2); const T2 = tools(app, p2, t, sees);
        const pair = async (key, first, second, spec = {}, choice) => {
            const s = await mk(key, spec), o = {tab1: first, tab2: second}; await T.open(s.id, `stale-${key}-workflow`, KEY); await T.press(first, `stale-${key}`, 0); await T.settle(); await T2.open(s.id, `stale-${key}-tab2-workflow`, KEY); await T2.press(second, `stale-${key}-tab2`, choice || 0); const r2 = await T2.record(`stale-${key}-tab2`); o.second = r2.window && r2.window.text; o.db2 = db(s.id);
            const r = await T.record(`stale-${key}`, {leave: null}); o.first = {window: r.window, banner: r.banner, notices: r.notices, traffic: r.traffic}; if (r.window) { await T.top().locator('a:visible, button:visible').first().click(); await sleep(900); if (T.isWizard()) { const w = await wizInfo(page); o.after = {h1: w.h1, footer: w.footer, windows: await winCount()}; } else { await T.settlePanel(); o.after = {header: (await wfInfo(page)).header, url: strip(page.url())}; } } await T.snap(`stale-${key}-after`); o.db = db(s.id); o.mails = await mails('au', s.title); o.log = (await log(s.id, `stale-${key}-log`)).filter((x) => /declin|review|skipp|revis|accept/i.test(x)); fact(`stale:${key}`, o);
        };
        await pair('twice', 'Decline Submission', 'Decline Submission');
        if (!isOPS) { const send = isOJS ? 'Send for Review' : 'Send to External Review'; await pair('moved', 'Accept and Skip Review', send, two); await pair('movedreview', 'Accept Submission', 'Decline Submission', {decisions: [EXT], reviewRounds: [rnd([['r2']])]}); await pair('acceptedboth', 'Decline Submission', 'Accept Submission', {decisions: [EXT], reviewRounds: [rnd([['r2']])]}); await pair('newround', 'Accept Submission', 'Create New Review Round', {decisions: [EXT], reviewRounds: [rnd([['r2']])]}); }
        await p2.close();
    });

    if (on('leave')) await sect('leave', async () => {
        const s = await mk('leave', two), o = {}; await T.as(u('se')); await T.open(s.id, 'leave-workflow', KEY); await T.press('Decline Submission', 'leave'); await T.settle(); const subj = () => step().getByLabel(/^Subject/).first(); await subj().fill('Typed and not sent');
        await page.locator('.decision__footer').getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(600); await T.snap('leave-cancel-window'); o.window = (await windows(page)).pop(); o.warning = await T.top().getByRole('button', {name: 'Cancel Decision', exact: true}).evaluate((b) => `${b.className.match(/negative|warnable/gi) || ''} ${getComputedStyle(b).color}`).catch(() => null); o.footerCancel = await page.locator('.decision__footer button').filter({hasText: /^\s*Cancel\s*$/}).evaluate((b) => `${b.className.match(/negative|warnable/gi) || ''} ${getComputedStyle(b).color}`).catch(() => null);
        await T.top().getByRole('button', {name: 'Keep Working', exact: true}).click(); await sleep(700); o.kept = {url: strip(page.url()), subject: await subj().inputValue(), windows: await winCount()};
        await page.locator('.decision__footer').getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(600); await page.keyboard.press('Escape'); await sleep(800); o.escape = {wizard: T.isWizard(), windows: await winCount(), subject: T.isWizard() ? await subj().inputValue() : null}; if (T.isWizard()) { if (await winCount()) await T.top().getByRole('button', {name: 'Cancel Decision', exact: true}).click(); else await T.cancel(); await sleep(900); } await T.settlePanel(); const i = await T.readPanel('leave-cancelled'); o.cancelled = {url: strip(page.url()), header: i.header, actions: i.actions, db: db(s.id), mails: await mails('au', s.title)};
        await T.press('Decline Submission', 'leave2'); await T.settle(); o.reopened = await subj().inputValue(); await subj().fill('Typed and not sent'); await page.locator('nav.app__breadcrumbs a').filter({hasText: 'Dashboard'}).first().click(); await sleep(1500); await idle(page); await T.snap('leave-breadcrumb'); o.breadcrumb = {url: strip(page.url()), asked: [...asked], windows: (await windows(page)).map((x) => x.text.slice(0, 200))};
        await T.open(s.id, 'leave-workflow3', KEY); await T.press('Decline Submission', 'leave3'); o.again = {subject: (await T.settle(), await subj().inputValue())}; const r = await T.record('leave3', {leave: null}); o.closing = r.window; await page.keyboard.press('Escape'); await sleep(1500); await idle(page); await T.settlePanel(); const j = await T.readPanel('leave3-escape'); o.closingEscape = {url: strip(page.url()), header: j.header, wizard: T.isWizard()};
        // a wizard opened by its address, with no page to go back to
        await T.typed(s.id, D.REVERT_INITIAL_DECLINE, null, 'leave-typed'); const q = await T.record('leave-typed'); o.typed = {window: q.window, after: q.after}; fact('leave', o);
    });

    if (on('recommend') && !isOPS) await sect('recommend', async () => {
        for (const kind of isOMP ? ['external', 'internal'] : ['external']) {
            const s = await mk(`rec${kind}`, {decisions: [kind === 'internal' ? INT : EXT], participants: P('se', 'sr'), reviewRounds: [rnd([[kind === 'internal' ? 'i2' : 'r2']], kind === 'internal' ? {stage: 'internal'} : {})]}), o = {}; await T.as(u('sr'));
            const list = [['Recommend Accept'], ['Recommend Decline'], ['Recommend Revisions', 0], ...(kind === 'internal' ? [['Recommend Send to External Review']] : [['Recommend Revisions', 1]])];
            for (const [b, c] of list) { const k = `${b}${c == null ? '' : ` ${c}`}`; await T.open(s.id, `recommend-${kind}-workflow`); const first = (await wfInfo(page)).actions; const again = first.includes('Change decision'); if (again) { await T.panel().getByRole('button', {name: 'Change decision', exact: true}).click(); await sleep(800); await idle(page); await T.snap(`recommend-${kind}-change`); } o[k] = {buttons: (await wfInfo(page)).actions, ...(await decide(b, `recommend-${kind}-${b.split(' ').slice(1).join('')}${c == null ? '' : c}`, {choice: c}))}; }
            await T.as(u('se')); o.log = await log(s.id, `recommend-${kind}-log`); fact(`recommend:${kind}`, o);
        }
    });

    if (on('login')) await sect('login', async () => {
        const s = await mk('loginas', two), o = {}; await T.as('admin'); await T.open(s.id, 'login-admin-workflow', KEY); await T.participant(nm('se'), 'Login As'); await T.snap('login-window'); o.asks = (await windows(page)).pop().text.slice(0, 300); await T.top().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500); await idle(page); await T.open(s.id, 'login-as-workflow', KEY);
        o.recorded = await decide(isOPS ? 'Decline Submission' : isOJS ? 'Send for Review' : 'Send to External Review', 'login-as'); await page.goto(T.url('/login/signOutAsUser')); await idle(page); await T.as(u('mg')); await T.open(s.id, 'login-mg-workflow', KEY); await T.log('login-mg-log'); await T.panel().getByRole('button', {name: /Activity Log/}).first().click(); await T.top().locator('table tbody tr td').first().waitFor({timeout: 30000}); await sleep(900); await idle(page);
        o.columns = await T.top().locator('table thead th').allInnerTexts().catch(() => []); o.rows = await T.top().locator('table tbody tr.gridRow').evaluateAll((e) => e.map((r) => [...r.querySelectorAll('td')].map((c) => c.innerText.replace(/\s+/g, ' ').trim()))); await T.close(); o.mail = await mailSeen('au', s.title);
        if (!isOPS) { await T.open(s.id, 'login-ea-workflow'); } fact('login', o);
    });

    if (on('days')) await sect('days', async () => {
        const o = {}; const age = (id) => sql(app, `update submissions set date_last_activity = now() - interval '40 days', last_modified = now() - interval '40 days', date_submitted = now() - interval '45 days' where submission_id = ${id}`), stamp = (id) => sql(app, `select round(extract(epoch from (now() - date_last_activity))/86400) from submissions where submission_id=${id}`);
        const cell = async (view, title, name) => { await page.goto(T.url(`/dashboard/editorial?currentViewId=${view}`)); await idle(page); await sleep(900); await idle(page); await T.snap(name); const x = await page.locator('main table').first().evaluate((tb, q) => { const h = [...tb.querySelectorAll('thead th')].map((c) => c.innerText.trim()), r = [...tb.querySelectorAll('tbody tr')].find((e) => e.innerText.includes(q)); return r ? Object.fromEntries([...r.children].map((c, i) => [h[i] || i, c.innerText.replace(/\s+/g, ' ').trim().slice(0, 120)])) : `no row; columns ${h}`; }, title).catch((e) => flat(e.message, 100)); return x; };
        const acts = isOPS ? [['decline', 'Decline Submission', 'declined', {}]] : [['decline', 'Decline Submission', 'declined', {}], ['send', isOJS ? 'Send for Review' : 'Send to External Review', 'active', {}], ['request', 'Request Revisions', 'active', {decisions: [EXT], reviewRounds: [rnd([['r2']])]}], ['newround', 'Create New Review Round', 'active', {decisions: [EXT], reviewRounds: [rnd([['r2']])]}], ['prod', 'Send To Production', 'active', {decisions: [SKIP]}]]; const subs = {}; await T.as(u('se'));
        const reader = u(isOPS ? 'mg' : 'ed'); await T.as(reader); for (const [k, b, , spec] of acts) { const s = subs[k] = await mk(`days${k}`, spec); age(s.id); o[k] = {button: b, before: await cell('active', s.title, `days-${k}-before`), stampBefore: stamp(s.id)}; }
        await T.as(u('se')); for (const [k, b] of acts) { const s = subs[k]; await T.open(s.id, `days-${k}-workflow`, KEY); await T.press(b, `days-${k}`, 0); const r = await T.record(`days-${k}`); o[k].closing = r.window && r.window.name; o[k].stampAfter = stamp(s.id); }
        await T.as(reader); for (const [k, , view] of acts) o[k].after = await cell(view, subs[k].title, `days-${k}-after`);
        const w = () => page.locator('[role="dialog"]:visible').last(); for (const view of isOPS ? ['declined'] : ['declined', 'active']) { await page.goto(T.url(`/dashboard/editorial?currentViewId=${view}`)); await idle(page); await page.locator('main').first().getByRole('button', {name: 'Filters', exact: true}).first().click(); await w().getByRole('button', {name: 'Apply Filters', exact: true}).waitFor({timeout: 30000}); await idle(page); await sleep(500); const sl = w().getByRole('slider'); await sl.focus(); await sl.press('Home'); for (let i = 0; i < 30; i++) await sl.press('ArrowRight'); const at = await sl.getAttribute('aria-valuenow'); await w().getByRole('button', {name: 'Apply Filters', exact: true}).click(); await sleep(1500); await idle(page); await T.snap(`days-filter-${view}`); const text = await page.locator('main').first().innerText(); o[`filter ${view}`] = {days: at, listed: Object.entries(subs).filter(([, s]) => text.includes(s.title)).map(([k]) => k)}; }
        fact('days', o);
    });

    if (on('tasks') && !isOPS) await sect('tasks', async () => {
        for (const kind of isOMP ? ['external', 'internal'] : ['external']) for (const who of [1, 2]) for (const [ask, choice] of kind === 'internal' ? [['request', undefined]] : [['request', 0], ['resubmit', 1]]) {
            const int = kind === 'internal', l = `tasks-${kind}-${ask}-${who}`, o = {}; const s = await mk(`task${kind}${ask}${who}`, {decisions: [int ? INT : EXT], participants: P('se', ...(who === 2 ? ['co'] : [])), reviewRounds: [rnd([[int ? 'i2' : 'r2']], int ? {stage: 'internal'} : {})]}); const authors = who === 2 ? ['au', 'co'] : ['au'];
            await T.as(u('se')); await T.open(s.id, `${l}-workflow`); await T.press('Request Revisions', l, choice); const r = await T.record(l); o.recorded = r.window && r.window.name; for (const k of authors) { await T.as(u(k)); o[k] = {...(await tasks(`${l}-${k}`, s.title, true)), db: rows(s.id, k)}; }
            await T.as(u('se')); await T.open(s.id, `${l}-later-workflow`); await T.press('Accept Submission', `${l}-later`); const q = await T.record(`${l}-later`); o.later = q.window && q.window.name; for (const k of authors) { await T.as(u(k)); await page.goto(T.url('/dashboard/mySubmissions')); await idle(page); o[`${k} later`] = {...(await tasks(`${l}-${k}-later`, s.title)), db: rows(s.id, k)}; } fact(`tasks:${kind}:${ask}:${who}`, o);
        }
    });

    if (on('taskkept') && !isOPS) await sect('taskkept', async () => {
        for (const [ask, choice] of [['request', 0], ['resubmit', 1]]) for (const later of ['Cancel Review Round', 'Create New Review Round']) {
            const l = `taskkept-${ask}-${later.split(' ')[0]}`, o = {}, s = await mk(`kept${ask}${later.split(' ')[0]}`, {decisions: [EXT], reviewRounds: [rnd([])]});
            await T.as(u('se')); await T.open(s.id, `${l}-workflow`); await T.press('Request Revisions', l, choice); const r = await T.record(l); o.recorded = r.window && r.window.name; await T.as(u('au')); o.before = {...(await tasks(`${l}-au`, s.title)), db: rows(s.id, 'au')};
            await T.as(u('se')); o.offered = (await T.open(s.id, `${l}-later-workflow`)).actions; if (!o.offered.includes(later)) { fact(`taskkept:${ask}:${later}`, o); continue; } await T.press(later, `${l}-later`); const q = await T.record(`${l}-later`); o.later = q.window && q.window.name;
            await T.as(u('au')); const i = await T.open(s.id, `${l}-au-workflow`, null, 'mySubmissions'); o.header = i.header; o.status = i.status; await page.goto(T.url('/dashboard/mySubmissions')); await idle(page); o.after = {...(await tasks(`${l}-au-later`, s.title, true)), db: rows(s.id, 'au')}; fact(`taskkept:${ask}:${later}`, o);
        }
    });

    if (on('notices')) await sect('notices', async () => {
        const s = await mk('notices', {...two, participants: isOPS ? P('se', 'se2') : P('se', 'ea', 'sr')}), o = {}; const boxes = (i) => ({header: i.header, box: (i.primary || '').match(/Notification .{0,200}/i), primary: (i.primary || '').slice(0, 220), notices: i.notices});
        const author = async (k) => { await T.as(u('au')); const txt = []; const i = await T.open(s.id, `notices-${k}-author`, null, 'mySubmissions'); txt.push(await page.locator('body').innerText()); const first = i.header; for (const e of await T.panel().locator('nav a').filter({hasText: /^\s*(Submission|Copyediting|Production|Discussions|Galleys|Contributors|Internal Review|Review Round \d)\s*$/}).locator('visible=true').allInnerTexts()) { await T.entry(e.trim(), `notices-${k}-author-${e.trim().replace(/\W+/g, '')}`); txt.push(await page.locator('body').innerText()); const w = T.top().getByRole('button', {name: 'OK', exact: true}); if (await winCount() > 1 && await w.count()) await w.first().click(); } const q = await tasks(`notices-${k}-tasks`, s.title); txt.push(q.all); await page.goto(T.url('/dashboard/mySubmissions')); await idle(page); await sleep(700); await T.snap(`notices-${k}-list`); txt.push(await page.locator('body').innerText()); return {header: first, entries: txt.length - 3, task: q.rows, sentences: [...new Set(txt.join('\n').match(NOTICES) || [])], db: rows(s.id, 'au')}; };
        const steps = isOPS ? ['Decline Submission', 'Revert Decline'] : [...(isOMP ? ['Send to Internal Review'] : []), isOJS ? 'Send for Review' : 'Send to External Review', 'Create New Review Round', 'Decline Submission', 'Revert Decline', 'Accept Submission', 'Send To Production'];
        for (const b of steps) { const k = b.replace(/\W+/g, ''); await T.as(u('se')); await T.open(s.id, `notices-${k}-workflow`, KEY); const p = await T.press(b, `notices-${k}`, 0); if (!p.url) { o[b] = p; continue; } const r = await T.record(`notices-${k}`); const a = {closing: r.window && r.window.name, author: await author(k)};
            if (/Accept|Production/.test(b)) for (const e of ['se', 'ea', 'sr', 'ed', 'mg']) { await T.as(u(e)); a[e] = boxes(await T.open(s.id, `notices-${k}-${e}`, /Accept/.test(b) ? 'workflow_4' : 'workflow_5')); a[e].db = rows(s.id, e); } o[b] = a; }
        fact('notices', o);
    });

    if (on('posted') && isOPS) await sect('posted', async () => {
        const s = await mk('posted', {published: true}), o = {}; await T.as(u('mg')); const i = await T.open(s.id, 'posted-workflow', 'workflow_5'); o.buttons = i.actions; for (const d of [D.INITIAL_DECLINE, D.REVERT_INITIAL_DECLINE]) { await T.typed(s.id, d, null, `posted-${d}`); if (T.isWizard()) o[d] = (await T.record(`posted-${d}`, {leave: null})).window; } o.db = db(s.id); fact('posted', o);
    });

    await close();
});
