// U05 on stable-3_5_0, claim check K3 (2026-12-24): the roster: who is told of each event, by task and by email.
// Spec: lines/stable-3_5_0/docs/specs/U05-notifications-center-and-email-preferences.md, Rule 1, Rule 6 (the table and the list of
// emails no box governs), Actors "Receive a task or a notification email", Side effects "Emails", Cross-feature, register A8 A19 A20 and
// the retired A11, notes td4, td10 to td17. Records; asserts nothing.
//
// Run per app, one or a few PARTs per call, everything twice (PROBE_RUN=s1, then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U05-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=roles bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U05-stable-3_5_0/K3/k3.js        (omp, ops; s2)
// PART (comma list; default all):
//   roles      one account per role of the app, one without a role, `admin`: an announcement, {OJS} an issue, a submission sent in through
//              the wizard, the monthly statistics run: everybody's Tasks window and mailbox
//   needs      Rule 1, td4: what takes the "needs an editor" row away: "Assign" in five roles, a removal, a decline, a deleted submission
//   auto       td10, td11: editors under a section (series) and {OJS OMP} a category, people already on the draft, the wizard's comments
//   disc       td12, td13, td4: rows and emails word for word, the cut at 200, an edit, "Notify", replies, a deletion
//   own        U37 Rule 15a: an editor adds themselves to a discussion by an edit, their own box the first of the ticked, or the last
//   toast      Rule 1's last lines: a manager with every "Enable…" unticked saves the tab again and assigns somebody
//   revise     td4 {OJS OMP}: the Author's "Revision required." task, both kinds of request, with every "Enable…" box unticked
//   publish    td14, td17, {OPS} td15: publish, schedule, new versions, the new-version email's Unsubscribe page
//   posted     td15 {OPS}: the acknowledgements with every email box ticked, and with "Preprint Posted" at "Do not send an email."
//   recommend  td16 {OJS OMP}: a recommendation, three deciding editors with other boxes
//   review     {OJS OMP}: a submitted review, everybody on the panel and two unassigned managers; the reviewer's "Review assignment
//              updated." against the reviewer's boxes; the roles "Assign" offers
//   templates  Cross-feature: the templates behind the notification emails, read for the footer's words
// Helpers: ../K2/lib.js and ../../U21-stable-3_5_0/K4/lib.js; no other script or file is read. Every part seeds its own scratch context
// (tag prefix u05v5k3); nothing site-wide changes. Outputs in .reports/U05-stable-3_5_0/ccK3/: facts-<part>-<run>-<app>.json and
// <part>-<person>-<nn>-<name>-<run>-<app>.{json,png}. Run on demand, never in CI.
const path = require('path');
const {forEachApp, launch, record, note, idle, tag, sql} = require('../../../probe');
const {helpers, ROW, T, sleep, flat, rel, email, linePage, LINE_ROOT} = require('../K2/lib.js');

const ALL = ['roles', 'needs', 'auto', 'disc', 'own', 'toast', 'revise', 'publish', 'posted', 'recommend', 'review', 'templates'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const FAR = '2030-01-01';
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// words whose cut can be read: "w001 w002 …", exactly n characters, no space at either end
const ruler = (n, w = 'w') => { let s = ''; for (let i = 1; s.length < n; i++) s += `${w}${String(i).padStart(3, '0')} `; s = s.slice(0, n); return s.endsWith(' ') ? `${s.slice(0, -1)}x` : s; };

forEachApp(async (app) => {
    const H = helpers(app), {K} = H;
    const {isOJS, isOMP, isOPS, user} = K;
    const P = require(path.join(LINE_ROOT, 'apps/ojs/playwright/pages/ReviewStagePages.js')); // the screens are lib/pkp's: a press shares them
    const {ParticipantsPanel} = linePage('StageParticipantsPages.js');
    const {DiscussionList} = linePage('TasksDiscussionsPages.js');
    const {TasksPanel} = linePage('NotificationsPages.js');
    const log = (...a) => console.log(`[k3 ${process.env.PROBE_RUN} ${app.name}]`, ...a);
    const SE = {ojs: 'Section editor', omp: 'Series editor', ops: 'Moderator'}[app.name], ED = {ojs: 'Journal editor', omp: 'Press editor'}[app.name];
    const STAGE1 = isOPS ? 'workflow_5' : 'workflow_1', LIST1 = isOPS ? 'Discussions' : 'Pre-Review Discussions';
    const strip = (o, t) => JSON.parse(JSON.stringify(o === undefined ? null : o).split(t).join('{t}'));
    const people = (list) => (t) => list.map(([k, role, given, family, more = {}]) => user(t, k, [].concat(role), given, family, more));
    const section = isOMP ? {} : {sections: [{abbrev: isOPS ? 'PRE' : 'ART', title: isOPS ? 'Preprints' : 'Articles', ...(isOPS ? {path: 'preprints', wordCount: 0} : {})}]};
    async function context(users, extra = {}) {
        const t = tag('u05v5k3');
        const C = await app.api.createContext({tag: t, users: users(t), ...section, ...extra});
        return {t, ctx: C.path || t, id: C.contextId};
    }

    async function part(name, fn, when = true) {
        if (!PARTS.includes(name) || !when) return;
        const F = {}, open = new Map(), t0 = Date.now(), errors = [], dialogs = [];
        const as = async (u, ctx) => {
            if (!open.has(u)) open.set(u, await K.session(u, ctx, `${name}-${u.startsWith(ctx) ? u.slice(ctx.length) : u}`));
            const S = open.get(u); S.ctx = ctx; S.url = (p) => app.url(`/index.php/${ctx}${p}`); return S;
        };
        const done = async (u) => { const S = open.get(u); if (!S) return; open.delete(u); errors.push(...S.errors.map((d) => ({u, ...d}))); dialogs.push(...S.dialogs.map((d) => ({u, ...d}))); await S.close().catch(() => {}); };
        const step = async (key, f) => {
            const s0 = Date.now();
            try { F[key] = await f(); } catch (e) {
                F[key] = {ERROR: flat(e.stack || e.message, 900)}; log(`${name}.${key} ERROR ${flat(e.message, 300)}`);
                for (const S of open.values()) await S.snap(`ERROR-${key.slice(0, 30).replace(/\W+/g, '-')}`).catch(() => {});
            }
            record(`facts-${name}`, F); log(`${name}.${key} ${Math.round((Date.now() - s0) / 1000)} s`);
        };
        try { await fn({F, as, done, step}); } catch (e) { F.ERROR = flat(e.stack || e.message, 900); log(`${name} ERROR ${flat(e.message, 400)}`); }
        for (const u of [...open.keys()]) await done(u);
        F.browserDialogs = dialogs; F.crashes = errors;
        record(`facts-${name}`, F);
        note(`k3.js ran part ${name} on ${app.name} (${process.env.PROBE_RUN}), ${Math.round((Date.now() - t0) / 1000)} s`);
    }

    // ---------------------------------------------------------------- one person's Tasks window and mailbox
    async function win(S, name) {
        const p = S.page;
        await p.goto('about:blank'); await p.goto(app.url(`/index.php/${S.ctx}/user/profile`));
        const t = new TasksPanel(p);
        await t.bell().waitFor({timeout: T}); await idle(p);
        const o = {bell: await t.count()};
        await t.open(); await idle(p); await sleep(300);
        o.rows = await t.rows().evaluateAll((trs) => trs.map((tr) => {
            const f = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
            const m = tr.querySelector('span.message, .message') || tr;
            return {says: f(m), title: f(tr.querySelector('.submission')), unread: Number(getComputedStyle(m).fontWeight) >= 600};
        }));
        o.snap = (await S.snap(`tasks-${name}`)).id;
        await t.close().catch(() => {});
        return o;
    }
    const mail = (m) => ({subject: m.subject, from: m.from, opens: m.text.slice(0, 160), length: m.text.length, ends: m.text.slice(-260), footerLink: m.footerLink, headers: m.listUnsubscribe});
    // rows and emails that hold `mark`; every row's sentence and every subject beside them
    const reach = async (as, C, ks, mark, name, {full = false} = {}) => {
        const o = {}, hit = (s) => (mark instanceof RegExp ? mark.test(s) : s.includes(mark));
        for (const k of ks) {
            const u = k === 'admin' ? 'admin' : `${C.t}${k}`, S = await as(u, C.ctx);
            const w = await win(S, name), all = await mailbox(k, C);
            const rows = w.rows.filter((r) => hit(`${r.says} ${r.title}`)), mails = all.filter((m) => hit(`${m.subject} ${m.text}`));
            o[k] = {count: `${rows.length} task, ${mails.length} email`, bell: w.bell, rows, mails: full ? mails.map(mail) : mails.map((m) => m.subject), allRows: w.rows.map((r) => `${flat(r.says, 120)} | ${r.title}`), allMails: all.map((m) => m.subject), snap: w.snap};
        }
        return strip(o, C.t);
    };
    async function mailbox(k, C) {
        if (k !== 'admin') return H.box(`${C.t}${k}`);
        const r = await (await fetch(`${app.mail.url}/api/v1/search?query=${encodeURIComponent(`to:"admin@mail.test" "${C.t}"`)}&limit=50`)).json(); // the one address every test mails
        const out = [];
        for (const m of (r.messages || []).filter((x) => (x.To || []).some((y) => y.Address === 'admin@mail.test'))) out.push({subject: m.Subject, from: m.From.Address, text: flat((await app.mail.fullMessage(m.ID)).Text, 4000), html: ''});
        return out;
    }
    const rowsOnly = async (as, C, ks, mark, name) => { const r = await reach(as, C, ks, mark, name); return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, {count: v.count, rows: v.rows.map((x) => flat(x.says, 160)), snap: v.snap}])); };

    // every row's box of one kind pressed on the tab, "Save"
    async function setAll(S, which, name) {
        const p = S.page, f = p.locator('form#notificationSettingsForm'), tab = await H.openTab(S), o = {};
        for (const r of tab.flatMap((g) => g.rows)) await f.locator(`input#${r.boxes[which === 'enable' ? 0 : 1].id}`).setChecked(which !== 'enable');
        o.save = await H.saveTab(S);
        const {s, id} = await S.snap(`${name}-saved`); o.notices = s.notices; o.snap = id;
        o.reloaded = H.rows(await H.openTab(S));
        return o;
    }

    // ---------------------------------------------------------------- the wizard, sent in by the Author
    async function typeComment(p, text) {
        await sleep(1500);
        for (let i = 0; i < 3; i++) {
            await K.typeRich(p, K.COMMENTS, text);
            if (flat(await K.richValue(p, K.COMMENTS)) === text) return;
            const url = p.locator('input[name="licenseUrl"]:not([type="radio"])'); if (await url.count()) await url.first().fill('');
            await sleep(1000);
        }
        throw new Error('the comments box never took the text');
    }
    async function sendIn(as, C, k, title, seed = {}, {comment, category} = {}) {
        const D = await K.seed(C, k, `${C.t}au`, {title, ...(isOMP ? {} : {section: isOPS ? 'PRE' : 'ART'}), ...seed});
        const S = await as(`${C.t}au`, C.ctx), p = S.page;
        await K.openAt(S, D.id, K.ED);
        if (category) { await sleep(1200); await p.getByRole('checkbox', {name: category, exact: true}).check(); }
        if (comment) await typeComment(p, comment);
        await K.toReview2(p, 'Review');
        const r = await K.pressSubmit(S, k);
        await sleep(1500);
        return {id: D.id, complete: r.complete, crashes: r.crashes, snap: r.snap};
    }

    // ---------------------------------------------------------------- the workflow
    async function flow(S, id) {
        const p = S.page;
        await p.goto('about:blank'); await p.goto(S.url(`/dashboard/editorial?workflowSubmissionId=${id}`));
        await p.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T});
        await p.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: T});
        await idle(p); await sleep(600);
    }
    const region = (p, n) => p.locator(`[data-cy="workflow-${n}"]`);
    async function entry(S, id, label) {
        await flow(S, id);
        await S.page.locator('[role="dialog"] nav a:visible').filter({hasText: new RegExp(`^\\s*${esc(label)}\\s*$`)}).last().click();
        await idle(S.page); await sleep(1000); await idle(S.page);
    }
    const top = (p) => p.getByRole('dialog').last();
    async function publish(S, id, name, {vol = 1} = {}) {
        const p = S.page, o = {};
        await entry(S, id, 'Title & Abstract');
        let b = region(p, 'controls-right').getByRole('button', {name: isOPS ? 'Post' : 'Publish', exact: true});
        if (!(await b.count()) && isOJS) b = region(p, 'controls-right').getByRole('button', {name: 'Schedule For Publication', exact: true});
        o.pressed = flat(await b.first().innerText()); await b.first().click(); await idle(p); await sleep(1300);
        const issue = top(p).locator('select[name="issueId"]');
        if (isOJS && (await issue.count())) {
            const v = await issue.locator('option').evaluateAll((os, x) => (os.find((e) => e.textContent.includes(`Vol. ${x} `)) || {}).value, String(vol));
            await issue.selectOption(v); await top(p).locator('.pkpFormPage__footer button').last().click(); await idle(p); await sleep(2200);
        }
        const w = p.locator('.pkpWorkflow__publishModal').last();
        o.window = flat(await w.innerText(), 300); await S.snap(`${name}-window`);
        await w.locator('.pkpFormPage__footer button').last().click(); await idle(p); await sleep(2200); await idle(p);
        const {s, id: snap} = await S.snap(`${name}-after`); o.notices = s.notices; o.snap = snap;
        o.left = flat(await region(p, 'controls-left').innerText().catch(() => null), 120);
        return o;
    }
    async function schedule(S, id, name) {
        if (isOJS) return publish(S, id, name, {vol: 2});
        const p = S.page;
        await entry(S, id, isOMP ? 'Catalog Entry' : 'Preprint entry');
        const f = region(p, 'primary-items').locator('[name="datePublished"]').first(); await f.fill(FAR); await f.blur();
        await region(p, 'primary-items').locator('.pkpFormPage__footer button').last().click(); await idle(p); await sleep(1800);
        return publish(S, id, name);
    }
    async function newVersion(S, id, name) {
        const p = S.page;
        await entry(S, id, 'Title & Abstract');
        await region(p, 'controls-right').getByRole('button', {name: 'Create New Version', exact: true}).click(); await sleep(900);
        const q = p.locator('[data-cy="dialog"]').last(), o = {asks: flat(await q.innerText(), 300)};
        await q.getByRole('button', {name: 'Yes', exact: true}).click(); await idle(p); await sleep(2500); await idle(p);
        o.left = flat(await region(p, 'controls-left').innerText().catch(() => null), 120);
        const {s, id: snap} = await S.snap(`${name}-created`); o.notices = s.notices; o.snap = snap;
        return o;
    }
    async function finishDecision(S, name) {
        const p = S.page, d = new P.DecisionPage(p), steps = [];
        await p.waitForURL(/decision\/record/, {timeout: 45_000}); await p.getByRole('heading', {level: 1}).first().waitFor({timeout: 45_000}); await idle(p);
        for (let i = 0; i < 6; i++) {
            await d.awaitComposerLoaded(); steps.push(flat(await p.getByRole('heading', {level: 1}).first().innerText())); await S.snap(`${name}-step${i + 1}`);
            if (await d.recordButton.isVisible()) break;
            await d.continueButton.click(); await idle(p);
        }
        await d.record().catch((e) => { if (!isOPS) throw e; }); await idle(p); await S.snap(`${name}-recorded`); // OPS lands on "Preprint: …", a heading record() does not know
        return steps;
    }
    async function assign(S, id, menuKey, role, name, message, snap) {
        const panel = new ParticipantsPanel(S.page, S.ctx), o = {};
        await S.page.goto('about:blank'); await panel.goto(id, {menuKey}); await idle(S.page);
        const w = await panel.openAssign(); o.roles = await w.roleOptions();
        await w.chooseRole(role); await w.search(name); await w.choosePerson(name);
        if (message) await w.typeMessage(message);
        await S.snap(`${snap}-assign`); await w.ok(); await idle(S.page);
        o.after = (await S.snap(`${snap}-assigned`)).s.notices; o.participants = await panel.rowLines();
        return o;
    }

    // ================================================================== roles
    await part('roles', async ({F, as, done, step}) => {
        const keys = isOPS ? ['manager', 'sectionEditor', 'author', 'reader', 'editorialBoardMember']
            : ['manager', 'editor', 'productionEditor', 'sectionEditor', ...(isOJS ? ['guestEditor', 'subscriptionManager'] : ['volumeEditor', 'chapterAuthor', 'internalReviewer']), 'copyeditor', 'designer', 'funding', 'indexer', 'layoutEditor', 'marketing', 'proofreader', 'author', 'translator', 'externalReviewer', 'reader', 'editorialBoardMember'];
        const id = (r) => (r === 'author' ? 'au' : `z${r.toLowerCase().slice(0, 10)}`);
        const C = await context((t) => [...keys.map((r, i) => user(t, id(r), [r], `Per${i}`, `Role${r}`)), {username: `${t}norole`, roles: [], pastRoles: [{role: 'reader'}], givenName: 'Nora', familyName: 'Norole', email: `${t}norole@mail.test`}], {enableAnnouncements: true});
        const now = new Date(), mid = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15)).toISOString().slice(0, 10);
        const ks = [...keys.map(id), 'norole', 'admin'];
        F.seed = {ctx: C.ctx, accounts: Object.fromEntries(keys.map((r) => [id(r), r]))};
        const mg = await as(`${C.t}zmanager`, C.ctx);
        await step('an announcement with its email box', async () => { const o = {post: await H.announce(mg, `Loud ${C.t}`, true, 'ann'), drain: await H.drain()}; await H.until(`${C.t}zreader`, /Loud/); return strip(o, C.t); });
        if (isOJS) await step('an issue with its email box', async () => {
            const {createIssue} = require(path.join(LINE_ROOT, 'apps/ojs/playwright/pages/PublicationMetadataPages.js'));
            await createIssue(mg.page, C.ctx, {volume: '1', number: '1', year: '2026', title: `Issue ${C.t}`});
            const o = {publish: await H.publishIssue(mg, 'Vol. 1 No. 1 (2026)', true, 'issue'), drain: await H.drain()}; await H.until(`${C.t}zreader`, /^Just published/); return strip(o, C.t);
        });
        await step('a submission nobody is assigned to', async () => { const o = await sendIn(as, C, 'n', `Needy ${C.t}`); await H.until(`${C.t}zmanager`, /editor to be assigned/); return strip(o, C.t); });
        await step('the statistics run', async () => {
            await app.api.createSubmission({tag: `${C.t}s`, context: C.ctx, submitter: `${C.t}au`, title: `Oldone ${C.t}`, submitted: true, dateSubmitted: mid});
            const r = await app.api.runTask({task: 'statisticsReport', context: C.ctx}).catch((e) => ({error: flat(e.message, 300)})); await sleep(1500);
            return strip({notified: r.notified, mailed: r.mailed, error: r.error}, C.t);
        });
        await step('everybody', async () => {
            const o = {}, re = {announcement: /Loud/, issue: /^Just published/, needs: /to be assigned.*Needy|Needy/, stats: /activity for/};
            for (const k of ks) {
                const u = k === 'admin' ? 'admin' : `${C.t}${k}`, S = await as(u, C.ctx), w = await win(S, 'end'), box = await mailbox(k, C);
                o[k] = {role: F.seed.accounts[k] || k, bell: w.bell, rows: w.rows.filter((r) => k !== 'admin' || /Needy|Oldone|kind reminder/.test(`${r.says} ${r.title}`)).map((r) => `${r.says} | ${r.title}`), mails: Object.fromEntries(Object.entries(re).map(([n, x]) => [n, box.filter((m) => x.test(m.subject)).length])), subjects: box.map((m) => m.subject), snap: w.snap};
                if (k !== 'zmanager') await done(u);
            }
            return strip(o, C.t);
        });
        await step('the emails', async () => strip((await H.box(`${C.t}zmanager`)).map(mail), C.t));
        await step('attachment of the statistics email', async () => {
            const r = await (await fetch(`${app.mail.url}/api/v1/search?query=${encodeURIComponent(`to:"${email(`${C.t}zmanager`)}" subject:"activity for"`)}`)).json(); if (!r.messages.length) return null;
            return ((await app.mail.fullMessage(r.messages[0].ID)).Attachments || []).map((a) => a.FileName);
        });
        await step('the statistics row pressed', async () => {
            const p = mg.page, t = new TasksPanel(p); await p.goto('about:blank'); await p.goto(mg.url('/user/profile')); await idle(p); await t.open();
            await t.row('kind reminder').first().locator('a').first().click(); await p.waitForURL(/stats/, {timeout: T}).catch(() => {}); await idle(p);
            const {id: snap} = await mg.snap('stats-row-pressed'); return {url: strip(rel(p.url()), C.t), h1: flat(await p.locator('h1').first().innerText()), snap};
        });
    });

    // ================================================================== needs
    await part('needs', async ({F, as, step}) => {
        const other = isOPS ? ['ax', 'author', 'Otto', 'Otherauthor'] : ['ax', 'funding', 'Otto', 'Funder'];
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['m2', isOPS ? 'manager' : 'editor', 'Milo', 'Second'], ['se', 'sectionEditor', 'Sena', 'Section'], ['s2', 'sectionEditor', 'Suzy', 'Seeded'], ['au', 'author', 'Ada', 'Author'], other,
            ...(isOPS ? [] : [['ed', 'editor', 'Edda', 'Editor']]), ...(isOJS ? [['ge', 'guestEditor', 'Gus', 'Guest']] : [])]));
        const subs = {}, mk = async (k, title, more = {}) => { subs[k] = (await app.api.createSubmission({tag: `${C.t}${k}`, context: C.ctx, submitter: `${C.t}au`, title: `${title} ${C.t}`, submitted: true, ...more})).submissionId; };
        await mk('a', 'Alpha'); await mk('o', 'Other'); await mk('c', 'Control'); await mk('d', 'Dropped'); await mk('w', 'Withed', {participants: [{username: `${C.t}s2`, role: 'sectionEditor'}]});
        if (!isOPS) await mk('e', 'Edited'); if (isOJS) await mk('g', 'Guested');
        F.seed = {ctx: C.ctx, subs};
        const mg = await as(`${C.t}mg`, C.ctx), left = async (name) => { const o = {}; for (const k of ['mg', 'm2']) { const w = await win(await as(`${C.t}${k}`, C.ctx), name); o[k] = {rows: w.rows.map((r) => `${flat(r.says, 60)} | ${r.title.replace(` ${C.t}`, '')}`), snap: w.snap}; } return o; };
        await step('0 as raised', () => left('zero'));
        await step(`1 "Assign", ${SE}`, async () => ({win: strip(await assign(mg, subs.a, STAGE1, SE, 'Sena Section', 'assignalpha message', 'a'), C.t), left: await left('a'), se: await reach(as, C, ['se'], /./, 'a')}));
        await step(`2 "Assign", ${isOPS ? 'Author' : 'Funding coordinator'}, no editor there`, async () => ({win: strip(await assign(mg, subs.o, STAGE1, isOPS ? 'Author' : 'Funding coordinator', isOPS ? 'Otto Otherauthor' : 'Otto Funder', null, 'o'), C.t), left: await left('o')}));
        await step(`3 the same role, a ${SE} already on the draft`, async () => ({win: strip(await assign(mg, subs.w, STAGE1, isOPS ? 'Author' : 'Funding coordinator', isOPS ? 'Otto Otherauthor' : 'Otto Funder', null, 'w'), C.t), left: await left('w')}));
        if (!isOPS) await step(`4 "Assign", ${ED}`, async () => ({win: strip(await assign(mg, subs.e, STAGE1, ED, 'Edda Editor', null, 'e'), C.t), left: await left('e')}));
        if (isOJS) await step('5 "Assign", Guest editor', async () => ({win: strip(await assign(mg, subs.g, STAGE1, 'Guest editor', 'Gus Guest', null, 'g'), C.t), left: await left('g')}));
        await step(`6 the ${SE} of 1 removed again`, async () => {
            const panel = new ParticipantsPanel(mg.page, C.ctx); await mg.page.goto('about:blank'); await panel.goto(subs.a, {menuKey: STAGE1}); await idle(mg.page);
            await (await panel.openRemove('Sena Section')).ok(); await idle(mg.page); await mg.snap('removed'); return left('removed');
        });
        await step('7 declined', async () => {
            await flow(mg, subs.d); const b = mg.page.getByRole('button', {name: 'Decline Submission', exact: true}); await b.first().click();
            return {steps: await finishDecision(mg, 'decline'), left: await left('declined')};
        });
        await step('8 the declined one deleted', async () => {
            await flow(mg, subs.d); const p = mg.page; if (isOPS) { await p.goto('about:blank'); await p.goto(mg.url(`/dashboard/editorial?workflowSubmissionId=${subs.d}&workflowMenuKey=${STAGE1}`)); await idle(p); await sleep(1500); } await mg.snap('before-delete'); await p.getByRole('button', {name: 'Delete', exact: true}).filter({visible: true}).first().click(); await sleep(900);
            const q = p.locator('[data-cy="dialog"]').last(), o = {asks: flat(await q.innerText(), 300)}; await q.getByRole('button').first().click(); await idle(p); await sleep(1500); await mg.snap('deleted');
            o.left = await left('deleted'); return strip(o, C.t);
        });
    });

    // ================================================================== auto
    await part('auto', async ({F, as, step}) => {
        const own = isOMP ? {series: ['edited']} : {sections: ['REV']};
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['s1', 'sectionEditor', 'Sena', 'Section', own], ['ds', 'sectionEditor', 'Dora', 'Draftsection'],
            ...(isOPS ? [] : [['c1', 'sectionEditor', 'Cleo', 'Category', {categories: ['cata']}], ['de', 'editor', 'Drew', 'Drafteditor'], ['fc', 'funding', 'Fern', 'Funder']])]), {
            ...(isOMP ? {series: [{path: 'edited', title: 'Edited'}, {path: 'bare', title: 'Bare'}]} : {sections: [...section.sections, {abbrev: 'REV', title: 'Reviews', ...(isOPS ? {path: 'reviews', wordCount: 0} : {})}]}),
            categories: [{path: 'cata', title: 'Category A'}], submitWithCategories: true});
        const ks = isOPS ? ['s1', 'ds', 'mg', 'au'] : ['s1', 'c1', 'ds', 'de', 'fc', 'mg', 'au'];
        const draft = {participants: [{username: `${C.t}ds`, role: 'sectionEditor'}, ...(isOPS ? [] : [{username: `${C.t}de`, role: 'editor'}, {username: `${C.t}fc`, role: 'funding'}])]};
        const edited = isOMP ? {series: 'edited'} : {section: 'REV'};
        const run = async (k, word, seed, more, until) => {
            const o = {submit: await sendIn(as, C, k, `${word} ${C.t}`, seed, more)};
            for (const u of until) await H.until(`${C.t}${u}`, new RegExp('assigned as an editor|to be assigned|Comments for|Cover Note'), 15_000); await sleep(2500);
            o.reach = await reach(as, C, ks, new RegExp(word), k, {full: true});
            for (const u of ks) o.reach[u].commentEmails = strip((await H.box(`${C.t}${u}`)).filter((m) => m.text.includes(`comment${word}`)).map(mail), C.t);
            const mg = await as(`${C.t}mg`, C.ctx), panel = new ParticipantsPanel(mg.page, C.ctx); await mg.page.goto('about:blank'); await panel.goto(o.submit.id, {menuKey: STAGE1}); await idle(mg.page); o.participants = await panel.rowLines(); await mg.snap(`${k}-participants`);
            const seen = {}; for (const u of ks) seen[u] = (await H.box(`${C.t}${u}`)).length; o.boxes = seen;
            return strip(o, C.t);
        };
        F.seed = {ctx: C.ctx, who: 's1 ticked under the section (series), c1 under the category, ds de fc on the draft'};
        await step('1 the section (series) that has an editor, people on the draft, comments', () => run('a', 'Alpha', {...edited, ...draft}, {comment: 'commentAlpha words'}, isOPS ? ['ds'] : ['s1', 'ds']));
        if (!isOPS) await step('2 a category that has an editor, nothing else', () => run('b', 'Bravo', isOMP ? {series: 'bare'} : {}, {category: 'Category A'}, ['c1']));
        await step('3 nobody ticked anywhere, people on the draft', () => run('c', 'Charlie', {...(isOMP ? {series: 'bare'} : {}), ...draft}, {}, ['mg']));
        await step('4 nobody ticked, nobody on the draft, comments', () => run('d', 'Delta', isOMP ? {series: 'bare'} : {}, {comment: 'commentDelta words'}, ['mg']));
    });

    // ================================================================== disc
    await part('disc', async ({F, as, step}) => {
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['se', 'sectionEditor', 'Sena', 'Section'], ['s2', 'sectionEditor', 'Suzy', 'Second'], ['s3', 'sectionEditor', 'Sten', 'Late'], ['ed', isOPS ? 'manager' : 'editor', 'Edda', 'Editor']]));
        const sub = (await app.api.createSubmission({tag: `${C.t}d`, context: C.ctx, submitter: `${C.t}au`, title: `Talked ${C.t}`, submitted: true, participants: [{username: `${C.t}ed`, role: isOPS ? 'manager' : 'editor'}, ...['se', 's2', 's3'].map((k) => ({username: `${C.t}${k}`, role: 'sectionEditor'}))]})).submissionId;
        F.seed = {ctx: C.ctx, submission: sub};
        const all = ['au', 'se', 's2', 's3', 'mg'], NAME = {au: 'Ada Author', se: 'Sena Section', s2: 'Suzy Second', s3: 'Sten Late', mg: 'Mona Manager', ed: 'Edda Editor'};
        const listOf = async (k) => {
            const S = await as(`${C.t}${k}`, C.ctx), l = new DiscussionList(S.page, C.ctx, {heading: LIST1}); await S.page.goto('about:blank');
            if (k === 'au') await l.gotoAuthor(sub, isOPS ? 'publication_discussions' : STAGE1); else await l.gotoEditorial(sub, STAGE1);
            return {S, l};
        };
        const add = async (k, subject, message, tick, snap) => {
            const {S, l} = await listOf(k), f = await l.openAdd();
            const o = {offered: await f.participantLabels().evaluateAll((ls) => ls.map((x) => `${x.querySelector('input').checked ? '[x]' : '[ ]'} ${x.textContent.replace(/\s+/g, ' ').trim()}`))};
            await f.subject().fill(subject); await f.message.type(message); await f.tick(...tick.map((x) => NAME[x])); await S.snap(`${snap}-form`); await f.okExpectSaved(); await S.snap(`${snap}-saved`); return o;
        };
        const reply = async (k, subject, message, snap) => { const {S, l} = await listOf(k), w = await l.openDiscussion(subject), f = await w.addMessage(); await f.message.type(message); await f.okExpectSaved(); await S.snap(snap); };
        await step('1 a manager opens one with the Author and an editor', async () => { const o = await add('mg', 'First talk', 'firstword opening', ['au', 'se'], 'first'); await H.until(`${C.t}au`, /First talk/); await sleep(1500); o.reach = await reach(as, C, all, /First talk/, 'first', {full: true}); return strip(o, C.t); });
        await step('2 an edit adds a third', async () => {
            const {S, l} = await listOf('mg'), f = await l.openEdit('First talk'); await f.tick(NAME.s2); await S.snap('edit-add'); await f.okExpectSaved(); await H.until(`${C.t}s2`, /First talk/); await sleep(1500);
            return reach(as, C, all, /First talk/, 'edit-add');
        });
        await step('3 an edit takes the editor off', async () => { const {S, l} = await listOf('mg'), f = await l.openEdit('First talk'); await f.untick(NAME.se); await S.snap('edit-off'); await f.okExpectSaved(); await sleep(1500); return rowsOnly(as, C, all, /First talk/, 'edit-off'); });
        await step('4 "Notify" to the Author', async () => {
            const S = await as(`${C.t}mg`, C.ctx), panel = new ParticipantsPanel(S.page, C.ctx); await S.page.goto('about:blank'); await panel.goto(sub, {menuKey: STAGE1}); await idle(S.page);
            const w = await panel.openNotify(NAME.au); await w.typeMessage('notifyword message'); await S.snap('notify'); await w.send(); await sleep(2500); return reach(as, C, all, /notifyword/, 'notify', {full: true});
        });
        await step('5 three people: a reply, a second, the first writer again', async () => {
            const o = {}; await add('mg', 'Second talk', 'secondword opening', ['au', 'se', 's2'], 'second'); await add('mg', 'Bystander talk', 'bystander opening', ['au', 'se'], 'by');
            for (const [n, k, w] of [['one', 'au', 'replyone words'], ['two', 'se', 'replytwo words'], ['three', 'au', 'replythree words']]) {
                await reply(k, 'Second talk', w, `reply-${n}`); await H.until(`${C.t}s2`, new RegExp('^Re: Second talk')); await sleep(2000);
                o[`${n}, by ${k}`] = await reach(as, C, ['au', 'se', 's2', 'mg'], /Second talk|Bystander talk/, `reply-${n}`, {full: n === 'one'});
            }
            return o;
        });
        await step('6 the cut', async () => {
            const o = {};
            for (const [i, s, m] of [[1, 199, 197], [2, 200, 198], [3, 201, 199], [4, 250, 300], [5, 20, 200]]) await add('mg', ruler(s, `s${i}`), ruler(m, `m${i}`), ['au'], `cut-${i}`);
            await reply('mg', ruler(199, 's1'), ruler(199, 'r1'), 'cut-reply'); await sleep(2500);
            const w = await win(await as(`${C.t}au`, C.ctx), 'cut');
            o.rows = w.rows.map((r) => r.says).filter((x) => /[sr]\d{4} /.test(x)).map((x) => { const m = x.match(/^(.*?(?:started a discussion|replied to):?) (.*): (.*)$/); return m ? {lead: m[1], subject: m[2].length, subjectEnds: m[2].slice(-8), message: m[3].length, messageEnds: m[3].slice(-8)} : x; });
            o.mails = (await H.box(`${C.t}au`)).filter((x) => /s\d\d\d\d /.test(x.subject)).map((x) => ({subject: x.subject.length, opens: x.subject.slice(0, 12), wholeMessage: [197, 198, 199, 200, 300].filter((n) => [1, 2, 3, 4, 5].map((i) => ruler(n, `m${i}`)).concat(ruler(n, 'r1')).some((r) => x.text.includes(r)))}));
            o.snap = w.snap; return o;
        });
        await step('7 the opener whose own box is first, and one whose box is not', async () => {
            const o = {}; o.first = await add('se', 'Own first', 'ownfirst opening', ['au', 's2'], 'own-first'); o.second = await add('s2', 'Own later', 'ownlater opening', ['au', 'se'], 'own-later'); await sleep(2500);
            o.reachFirst = await reach(as, C, ['se', 's2', 'au'], /Own first/, 'own'); o.reachLater = await reach(as, C, ['se', 's2', 'au'], /Own later/, 'own'); return o;
        });
        await step('8 one deleted', async () => { const {S, l} = await listOf('mg'), q = await l.pressDelete('Second talk'); await S.snap('delete-asks'); await q.ok('delete-query'); await sleep(1500); await S.snap('deleted'); return rowsOnly(as, C, ['au', 'se', 's2'], /Second talk|Bystander talk/, 'deleted'); });
    });

    // ================================================================== own
    await part('own', async ({F, as, step}) => { // the boxes stand in the order the accounts were made
        const C = await context(people([['ed', isOPS ? 'manager' : 'editor', 'Edda', 'Editor'], ['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['se', 'sectionEditor', 'Sena', 'Section'], ['s2', 'sectionEditor', 'Suzy', 'Second']]));
        const sub = (await app.api.createSubmission({tag: `${C.t}o`, context: C.ctx, submitter: `${C.t}au`, title: `Owned ${C.t}`, submitted: true, participants: [{username: `${C.t}ed`, role: isOPS ? 'manager' : 'editor'}, ...['se', 's2'].map((k) => ({username: `${C.t}${k}`, role: 'sectionEditor'}))]})).submissionId;
        F.seed = {ctx: C.ctx, submission: sub}; const NAME = {ed: 'Edda Editor', mg: 'Mona Manager', s2: 'Suzy Second'};
        const listOf = async (k) => { const S = await as(`${C.t}${k}`, C.ctx), l = new DiscussionList(S.page, C.ctx, {heading: LIST1}); await S.page.goto('about:blank'); await l.gotoEditorial(sub, STAGE1); return {S, l}; };
        const labels = (f) => f.participantLabels().evaluateAll((ls) => ls.map((x) => `${x.querySelector('input').checked ? '[x]' : '[ ]'} ${x.textContent.replace(/\s+/g, ' ').trim()}`));
        for (const [k, w] of [['ed', 'Edit first'], ['mg', 'Edit later']]) await step(`${w}: ${NAME[k]} adds themselves`, async () => {
            const a = await listOf('se'), g = await a.l.openAdd(); await g.subject().fill(w); await g.message.type(`${w} opening`); await g.tick(NAME.s2); await g.okExpectSaved(); await sleep(1500);
            const {S, l} = await listOf(k), f = await l.openEdit(w), o = {before: await labels(f)}; await f.tick(NAME[k]); o.saved = await labels(f); await S.snap(`${k}-edit`); await f.okExpectSaved(); await sleep(4000);
            o.reach = await reach(as, C, ['ed', 'mg', 's2', 'se'], new RegExp(w), `${k}-edited`); return o;
        });
    });

    // ================================================================== toast
    await part('toast', async ({F, as, step}) => {
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['se', 'sectionEditor', 'Sena', 'Section'], ['au', 'author', 'Ada', 'Author']]));
        const sub = (await app.api.createSubmission({tag: `${C.t}o`, context: C.ctx, submitter: `${C.t}au`, title: `Toasted ${C.t}`, submitted: true})).submissionId; F.seed = {ctx: C.ctx, submission: sub};
        const mg = await as(`${C.t}mg`, C.ctx);
        await step('every "Enable…" of a manager unticked', async () => setAll(mg, 'enable', 'boxes'));
        await step('the tab saved once more', async () => { await H.openTab(mg); const o = {save: await H.saveTab(mg)}; o.notices = (await mg.snap('saved-again')).s.notices; return o; });
        await step('"Assign" with a message', async () => { const o = await assign(mg, sub, STAGE1, SE, 'Sena Section', 'toast message', 'toast'); return {notices: o.after, participants: o.participants}; });
    });

    // ================================================================== revise {OJS OMP}
    await part('revise', async ({F, as, step}) => {
        const C = await context(people([['ed', 'editor', 'Edda', 'Editor'], ['mg', 'manager', 'Mona', 'Manager'], ['se', 'sectionEditor', 'Sena', 'Section'], ['au', 'author', 'Ada', 'Author'], ['rv', 'externalReviewer', 'Rex', 'Reviewer']]));
        const mk = async (k, title) => (await app.api.createSubmission({tag: `${C.t}${k}`, context: C.ctx, submitter: `${C.t}au`, title: `${title} ${C.t}`, submitted: true, decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: `${C.t}rv`, status: 'accepted'}]}], participants: [{username: `${C.t}ed`, role: 'editor'}, {username: `${C.t}se`, role: 'sectionEditor'}]})).submissionId;
        const ids = {same: await mk('a', 'Samer'), round: await mk('b', 'Rounder'), still: await mk('c', 'Stiller')};
        F.seed = {ctx: C.ctx, ids};
        await step('every "Enable…" box of the Author unticked', async () => setAll(await as(`${C.t}au`, C.ctx), 'enable', 'boxes'));
        const ask = async (k, again) => {
            const S = await as(`${C.t}ed`, C.ctx), p = S.page; await flow(S, ids[k]); await p.getByRole('button', {name: 'Request Revisions', exact: true}).click();
            const m = p.getByRole('dialog').filter({hasText: 'Require New Review Round'}); await m.getByRole('radio').first().waitFor({timeout: T});
            await m.getByRole('radio', {name: again ? 'Revisions will be subject to a new round of peer reviews.' : 'Revisions will not be subject to a new round of peer reviews.'}).check(); await S.snap(`ask-${k}`); await m.getByRole('button', {name: 'Next', exact: true}).click();
            return finishDecision(S, `ask-${k}`);
        };
        await step('asked three times', async () => ({same: await ask('same', false), round: await ask('round', true), still: await ask('still', false)}));
        const read = (n) => rowsOnly(as, C, ['au', 'ed', 'se', 'mg'], C.t, n);
        await step('before the upload', async () => { const S = await as(`${C.t}au`, C.ctx), o = await read('before'); await S.page.goto('about:blank'); await S.page.goto(S.url(`/dashboard/mySubmissions?workflowSubmissionId=${ids.same}`)); await idle(S.page); await sleep(1200); const {s, id} = await S.snap('status-box'); o.statusBox = {says: flat((s.text.dialog || '').match(/[^\n]*Status[\s\S]{0,200}/), 260), snap: id}; o.mails = strip((await H.box(`${C.t}au`)).map(mail), C.t); return o; });
        for (const [k, w] of [['same', 'Samer'], ['round', 'Rounder']]) await step(`the Author uploads a revised file (${w})`, async () => {
            const S = await as(`${C.t}au`, C.ctx), p = S.page; await p.goto('about:blank'); await p.goto(S.url(`/dashboard/mySubmissions?workflowSubmissionId=${ids[k]}`)); await idle(p); await sleep(1200);
            await p.getByRole('button', {name: 'Upload revisions', exact: true}).click(); await P.uploadViaWizard(p, {genre: isOMP ? 'Book Manuscript' : 'Article Text'}); await idle(p); await S.snap(`uploaded-${k}`); return read(`after-${k}`);
        });
    }, !isOPS);

    // ================================================================== publish
    const secondContributor = (pub, address) => { // no key seeds one on this version
        const lines = (q) => String(sql(app, q)).split('\n').filter(Boolean), first = lines(`select author_id from authors where publication_id=${pub} order by seq, author_id`)[0];
        const id = lines(`insert into authors (email, include_in_browse, publication_id, seq, user_group_id) select '${address}', 1, publication_id, 1, user_group_id from authors where author_id=${first} returning author_id`)[0];
        sql(app, `insert into author_settings (author_id, locale, setting_name, setting_value) select ${id}, locale, setting_name, case when setting_name='givenName' then 'Second' else setting_value end from author_settings where author_id=${first}`);
    };
    const READY = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    await part('publish', async ({F, as, step}) => {
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['se', 'sectionEditor', 'Sena', 'Section'], ['s2', 'sectionEditor', 'Suzy', 'Unassigned'], ['au', 'author', 'Ada', 'Author'], ...(isOPS ? [] : [['ed', 'editor', 'Edda', 'Editor'], ['le', 'layoutEditor', 'Leo', 'Layout'], ['ce', 'copyeditor', 'Carl', 'Copy']])]),
            isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]} : {});
        const participants = [{username: `${C.t}se`, role: 'sectionEditor'}, ...(isOPS ? [] : [{username: `${C.t}ed`, role: 'editor'}, {username: `${C.t}le`, role: 'layoutEditor'}])];
        const mk = async (k, title) => { const r = await app.api.createSubmission({tag: `${C.t}${k}`, context: C.ctx, submitter: `${C.t}au`, title: `${title} ${C.t}`, submitted: true, ...READY, participants}); secondContributor(r.publicationId, `${C.t}x2@mail.test`); return r.submissionId; };
        const pid = await mk('p', 'Papa'), qid = await mk('q', 'Quebec');
        F.seed = {ctx: C.ctx, pid, qid, assigned: 'au, se, {OJS OMP} ed le; not assigned: mg s2 {OJS OMP} ce; x2: a second contributor without an account'};
        const ks = ['au', 'se', 'mg', 's2', ...(isOPS ? [] : ['ed', 'le', 'ce'])], mg = await as(`${C.t}mg`, C.ctx);
        const read = async (n, full) => { const o = await reach(as, C, ks, /Papa|Quebec/, n, {full}); o.x2 = (await H.subjects(`${C.t}x2`)).map((s) => s.split(C.t).join('{t}')); return o; };
        await step('0 before', () => read('before'));
        await step('1 version 1 published', async () => { const o = {did: await publish(mg, pid, 'pub1'), drain: await H.drain()}; await sleep(1500); o.reach = await read('pub1', isOPS); return strip(o, C.t); });
        await step('2 another scheduled', async () => { const o = {did: await schedule(mg, qid, 'sched'), drain: await H.drain()}; await sleep(1500); o.reach = await read('sched'); return strip(o, C.t); });
        await step('3 a new version, by a manager who is not assigned', async () => { const o = {did: await newVersion(mg, pid, 'v2')}; await H.until(`${C.t}au`, /new version/); await sleep(2000); o.reach = await read('v2', true); return strip(o, C.t); });
        await step('4 the Author unsubscribes from everything, the editor unticks every "Enable…"', async () => {
            const m = (await H.box(`${C.t}au`)).find((x) => /new version was created/i.test(x.subject)), {page, close} = await launch(app), o = {};
            try {
                o.page = await H.unsubscribeBoxes(page, H.linkIn(m.html, /unsubscribe/i));
                await page.locator('form#unsubscribeNotificationForm').getByRole('button', {name: 'Unsubscribe', exact: true}).click(); await idle(page); await sleep(800); o.after = flat(await page.locator('main, body').first().innerText(), 500);
            } finally { await close(); }
            const S = await as(`${C.t}au`, C.ctx); o.authorsTab = H.rows(await H.openTab(S)); await S.snap('tab-after-unsubscribe');
            o.editor = await setAll(await as(`${C.t}se`, C.ctx), 'enable', 'boxes'); return strip(o, C.t);
        });
        await step('5 version 2 published', async () => { const o = {did: await publish(mg, pid, 'pub2'), drain: await H.drain()}; if (isOPS) o.waited = await H.until(`${C.t}au`, /New Version Posted/); await sleep(2500); o.reach = await read('pub2'); return strip(o, C.t); });
        await step('6 a third version, {OJS OMP} by the assigned Editor, {OPS} by the manager', async () => { const o = {did: await newVersion(isOPS ? mg : await as(`${C.t}ed`, C.ctx), pid, 'v3')}; await sleep(4000); o.reach = await read('v3'); return strip(o, C.t); });
    });

    // ================================================================== posted {OPS}
    await part('posted', async ({F, as, step}) => {
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['se', 'sectionEditor', 'Sena', 'Section'], ['au', 'author', 'Ada', 'Author']]));
        const mk = async (k, title) => { const r = await app.api.createSubmission({tag: `${C.t}${k}`, context: C.ctx, submitter: `${C.t}au`, title: `${title} ${C.t}`, submitted: true, participants: [{username: `${C.t}se`, role: 'sectionEditor'}]}); secondContributor(r.publicationId, `${C.t}x2@mail.test`); return r.submissionId; };
        const on = await mk('a', 'Onpost'), off = await mk('b', 'Offpost'); F.seed = {ctx: C.ctx, on, off};
        const mg = await as(`${C.t}mg`, C.ctx), subjects = async (w) => { const o = {}; for (const k of ['au', 'x2', 'se', 'mg']) o[k] = (await H.box(`${C.t}${k}`)).filter((m) => `${m.subject} ${m.text}`.includes(w)).map(mail); o.everySubject = {au: await H.subjects(`${C.t}au`), x2: await H.subjects(`${C.t}x2`)}; return strip(o, C.t); }; // "New Version Posted…" does not name the title
        const field = async (press) => {
            const p = mg.page; await p.goto('about:blank'); await p.goto(mg.url('/management/settings/workflow')); await idle(p); await p.locator('#emails-button').click(); const f = p.locator('fieldset.pkpFormField').filter({has: p.locator('input[name="postedAcknowledgement"]')}).first(); await f.waitFor({timeout: T});
            const read = () => f.locator('input').evaluateAll((e) => e.map((i) => `${i.checked ? '(x)' : '( )'} ${i.closest('label').innerText.replace(/\s+/g, ' ').trim()}`)), o = {legend: flat(await f.innerText(), 400), arrives: await read()};
            if (press) { await f.getByRole('radio', {name: press, exact: true}).check(); await f.locator('xpath=ancestor::form[1]').getByRole('button', {name: 'Save', exact: true}).click(); await idle(p); await sleep(1500); o.saved = await read(); }
            o.snap = (await mg.snap(press ? 'setting-off' : 'setting')).id; return o;
        };
        await step('every email box of the Author ticked', async () => setAll(await as(`${C.t}au`, C.ctx), 'noEmail', 'boxes'));
        await step('the setting as it arrives', () => field(null));
        await step('version 1 posted', async () => { const o = {did: await publish(mg, on, 'on1'), drain: await H.drain()}; await sleep(1500); o.mails = await subjects('Onpost'); return strip(o, C.t); });
        await step('version 2 posted', async () => { const o = {v: await newVersion(mg, on, 'on2'), did: await publish(mg, on, 'on2'), drain: await H.drain()}; o.waited = await H.until(`${C.t}au`, /New Version Posted/); await sleep(2500); o.mails = await subjects('Onpost'); return strip(o, C.t); });
        await step('"Do not send an email."', () => field('Do not send an email.'));
        await step('version 1 and version 2 posted with it', async () => { const o = {one: await publish(mg, off, 'off1'), v: await newVersion(mg, off, 'off2'), two: await publish(mg, off, 'off2'), drain: await H.drain()}; await sleep(15_000); o.mails = await subjects('Offpost'); return strip(o, C.t); });
    }, isOPS);

    // ================================================================== recommend {OJS OMP}
    await part('recommend', async ({F, as, step}) => {
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['d0', 'sectionEditor', 'Dana', 'Default'], ['da', 'sectionEditor', 'Dirk', 'Enableoff'], ['dc', 'sectionEditor', 'Dina', 'Mailoff'], ['de', 'editor', 'Drew', 'Chief'], ['rc', 'sectionEditor', 'Remy', 'Recommender'], ['fc', 'funding', 'Fern', 'Funder'], ['au', 'author', 'Ada', 'Author'], ['rv', 'externalReviewer', 'Rex', 'Reviewer']]));
        const id = (await app.api.createSubmission({tag: `${C.t}r`, context: C.ctx, submitter: `${C.t}au`, title: `Recom ${C.t}`, submitted: true, decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: `${C.t}rv`, status: 'accepted'}]}],
            participants: [...['d0', 'da', 'dc'].map((k) => ({username: `${C.t}${k}`, role: 'sectionEditor'})), {username: `${C.t}de`, role: 'editor'}, {username: `${C.t}rc`, role: 'sectionEditor', recommendOnly: true}, {username: `${C.t}fc`, role: 'funding'}]})).submissionId;
        F.seed = {ctx: C.ctx, id};
        await step('boxes', async () => ({da: await H.setRow(await as(`${C.t}da`, C.ctx), ROW.added, {enable: false}, 'box'), dc: await H.setRow(await as(`${C.t}dc`, C.ctx), ROW.added, {noEmail: true}, 'box')}));
        await step('recommended', async () => {
            const S = await as(`${C.t}rc`, C.ctx); await flow(S, id); await S.snap('before'); await S.page.getByRole('button', {name: 'Recommend Accept', exact: true}).click();
            const o = {steps: await finishDecision(S, 'rec'), drain: await H.drain()}; await H.until(`${C.t}d0`, /Recommendation/i); await sleep(2000);
            o.reach = await reach(as, C, ['d0', 'da', 'dc', 'de', 'rc', 'fc', 'mg', 'au'], /./, 'rec', {full: true}); return strip(o, C.t);
        });
    }, !isOPS);

    // ================================================================== review {OJS OMP}
    await part('review', async ({F, as, step}) => {
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['mx', 'manager', 'Max', 'Seated'], ['ed', 'editor', 'Edda', 'Editor'], ['e2', 'editor', 'Emil', 'Unassigned'], ['se', 'sectionEditor', 'Sena', 'Section'], ['s2', 'sectionEditor', 'Suzy', 'Unassigned'], ['ro', 'sectionEditor', 'Remy', 'Recommender'], ['fc', 'funding', 'Fern', 'Funder'], ['au', 'author', 'Ada', 'Author'],
            ['rv', 'externalReviewer', 'Rex', 'Reviewer'], ['r0', 'externalReviewer', 'Rhea', 'Default'], ['ra', 'externalReviewer', 'Rolf', 'Enableoff'], ['rc', 'externalReviewer', 'Rory', 'Mailoff'], ...(isOJS ? [['ge', 'guestEditor', 'Gus', 'Guest']] : [])]));
        const seat = (k, role, more = {}) => ({username: `${C.t}${k}`, role, ...more});
        const id = (await app.api.createSubmission({tag: `${C.t}r`, context: C.ctx, submitter: `${C.t}au`, title: `Judged ${C.t}`, submitted: true, decisions: ['sendExternalReview'], reviewRounds: [{reviewers: ['rv', 'r0', 'ra', 'rc'].map((k) => ({username: `${C.t}${k}`, status: 'accepted'}))}],
            participants: [seat('mx', 'manager'), seat('ed', 'editor'), seat('se', 'sectionEditor'), seat('ro', 'sectionEditor', {recommendOnly: true}), seat('fc', 'funding'), ...(isOJS ? [seat('ge', 'guestEditor')] : [])]})).submissionId;
        F.seed = {ctx: C.ctx, id, note: 'mx is seated as a Journal (Press) Manager by the seed, which no window does'};
        await step('the roles "Assign" offers', async () => {
            const S = await as(`${C.t}mg`, C.ctx), p = S.page, panel = new ParticipantsPanel(p, C.ctx); await flow(S, id); const o = {participants: await panel.rowLines()};
            const w = await panel.openAssign(); o.roles = await w.roleOptions(); await S.snap('assign-window'); await w.cancel(); return o;
        });
        await step('a review sent', async () => {
            const S = await as(`${C.t}rv`, C.ctx), p = S.page, {ReviewWizardPage} = linePage('ReviewerPages.js'), w = new ReviewWizardPage(p, C.ctx);
            await w.goto(id); await w.accept(); await w.continueToStep3Button.click(); await idle(p); await sleep(800); await w.typeComments('A comment of the K3 check.');
            const rec = p.locator('select[name="recommendation"]').first(), o = {recommendations: (await rec.count()) ? await rec.locator('option').allInnerTexts() : null}; if (o.recommendations) await rec.selectOption({label: 'Accept Submission'});
            await S.snap('filled'); await w.submitReview(); await idle(p).catch(() => {}); await w.completedHeading.waitFor({timeout: T}); await S.snap('sent'); o.drain = await H.drain(); await H.until(`${C.t}se`, /^Review complete/); await sleep(1500);
            o.reach = await reach(as, C, ['ed', 'se', 'ro', ...(isOJS ? ['ge'] : []), 'fc', 'mx', 'mg', 'e2', 's2', 'au', 'rv'], /Review complete/, 'review', {full: true}); return strip(o, C.t);
        });
        await step('two reviewers\' boxes', async () => ({ra: await setAll(await as(`${C.t}ra`, C.ctx), 'enable', 'boxes'), rc: await setAll(await as(`${C.t}rc`, C.ctx), 'noEmail', 'boxes')}));
        await step('each request edited', async () => {
            const S = await as(`${C.t}ed`, C.ctx), p = S.page, {waitForLegacyFormSettled} = require('../../../support/legacy.js'), o = {};
            for (const n of ['Rhea Default', 'Rolf Enableoff', 'Rory Mailoff']) {
                await flow(S, id); await p.getByRole('table', {name: 'Reviewers'}).getByRole('row').filter({hasText: n}).getByRole('button', {name: 'More Actions'}).click(); await sleep(500); await p.getByRole('menuitem', {name: 'Edit', exact: true}).click();
                const d = p.locator('[role="dialog"]').filter({has: p.locator('form#editReviewForm')}).last(), f = d.locator('form#editReviewForm'); await f.waitFor({timeout: T}); await waitForLegacyFormSettled(p, d);
                await f.locator('input[name="reviewMethod"]:not(:checked)').first().check(); await waitForLegacyFormSettled(p, d); await S.snap(`edit-${n.split(' ')[1]}`); await f.getByRole('button', {name: 'OK', exact: true}).click(); await f.waitFor({state: 'hidden', timeout: T}); await idle(p); await sleep(800);
                o[n] = (await S.snap(`edited-${n.split(' ')[1]}`)).s.notices;
            }
            await sleep(2000); o.reach = await reach(as, C, ['r0', 'ra', 'rc'], /./, 'edited', {full: true}); return strip(o, C.t);
        });
    }, !isOPS);

    // ================================================================== templates
    await part('templates', async ({F, as, step}) => {
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager']])), S = await as(`${C.t}mg`, C.ctx), p = S.page, {ManageEmailsPage} = linePage('EmailsPages.js'), M = new ManageEmailsPage(p, C.ctx);
        F.seed = {ctx: C.ctx}; await M.goto(); F.names = await M.rowNames(); await S.snap('list');
        const want = [/^New Announcement$/, /^Issue Published Notify$/, isOPS ? /^Discussion \(Production\)$/ : /^Discussion \(Submission\)$/, /^New Version Created$/, /^Statistics Report Notification$/, /Needs (an )?(Editor|Moderator)|Unassigned/i, /(Editor|Moderator) Assigned \(Auto\)/, /^Review Complete/];
        for (const n of F.names.filter((x) => want.some((r) => r.test(x)))) await step(n, async () => {
            await M.goto(); const w = await M.openEmail(n); if (w.kind === 'several') { const t = (await M.templateRowsRead(w.window)).map((x) => x.name); await M.openTemplate(w.window, t[0]); }
            await sleep(600); const html = await M.bodyHtml(), {s, id} = await S.snap(`template-${n.replace(/\W+/g, '-')}`);
            return {kind: w.kind, body: flat(html.replace(/<[^>]+>/g, ' '), 900), saysUnsubscribe: /unsubscribe/i.test(html), windowSaysUnsubscribe: /unsubscribe/i.test(s.text.dialog || ''), window: flat(s.text.dialog, 500), snap: id};
        });
    });
});
