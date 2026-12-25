// U05 on stable-3_5_0, claim check K2 (2026-12-24): what the boxes of Profile › "Notifications" do, and the settings beside them.
// Spec: lines/stable-3_5_0/docs/specs/U05-notifications-center-and-email-preferences.md, Rule 5, the tab's tables under Fields, Side effects
// (saving the tab), Settings (statistics email, the email boxes, the announcements switch), register A4 A10 A17 A19 A20 OPS1 OPS2, notes
// td2, td8, td9. Records; asserts nothing.
//
// Run per app, each PART in a call of its own, everything twice (PROBE_RUN=s1, then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U05-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=disc bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U05-stable-3_5_0/K2/k2.js        (omp, ops; s2)
// PART (comma list; default every one but siteann):
//   disc     5a, 5b on the two discussion rows: a discussion, a reply, a "Notify" and an "Assign" message to five people whose boxes differ; the
//            rows and emails there before the save; "Enable…" ticked again; the Unsubscribe page's boxes
//   subm     5a, 5b, 5c, A10, A19, A20: three submissions sent in through the wizard, with managers and editors whose boxes differ
//   comment  {OPS} the comments typed on the wizard's "For Readers", before and after its relation question is answered, with three
//            Moderators on the draft whose "Discussion added." boxes differ (`subm` types them before the question alone)
//   review   {OJS OMP} the review row: a submitted review, three assigned editors
//   ann      the announcement row and {OJS} the published-issue row, with and without the email box; the announcements switch off
//   stats    Settings › Workflow › "Emails" › "Editorial statistics" off and on, the tab's row, the monthly run; a tab saved while it is off
//   site     5d: two journals, the site-level tab, its three addresses for five kinds of person, "View Profile" on the site's home page
//   cross    5d, A4: boxes changed in one journal or on the site-level tab, and the events of another journal
//   reg      5e: the Register page's email box unticked and ticked, on the journal's page and on the site's; the same person in a second journal
//   siteann  A4: an announcement of the site with its email box ticked. Changes the site's own "Enable announcements" for a minute and puts
//            it back: run it with `bin/app-lock.sh exclusive <app>`
// The tab's words, groups and rows per role, and the round trip of one row's boxes, are `main`'s kept script, which runs on this version:
//   PART=tab (and PART=effects for the statistics and announcement rows; its OJS review step stops, `review` here takes its place) of
//   shared/playwright/checks/U05/I1215/i1215.js, same environment.
// lib.js beside this file and ../../U21-stable-3_5_0/K4/lib.js hold the helpers; no other script or file is read. Every part seeds its own
// scratch contexts (tag prefix u05v5k2). Outputs: .reports/U05-stable-3_5_0/ccK2/facts-<part>-<run>-<app>.json and
// <part>-<person>-<nn>-<name>-<run>-<app>. Run on demand, never in CI.
const {forEachApp, launch, record, loc, note, idle, tag} = require('../../../probe');
const {helpers, ROW, T, sleep, flat, rel, email, linePage, LINE_ROOT} = require('./lib.js');
const {RELATION_NONE} = require('../../U21-stable-3_5_0/K4/lib.js');
const path = require('path');

const ALL = ['disc', 'subm', 'comment', 'review', 'ann', 'stats', 'site', 'cross', 'reg'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');

forEachApp(async (app) => {
    const H = helpers(app), {K} = H;
    const {isOJS, isOMP, isOPS, user} = K;
    const log = (...a) => console.log(`[k2 ${process.env.PROBE_RUN} ${app.name}]`, ...a);
    const SE = {ojs: 'Section editor', omp: 'Series editor', ops: 'Moderator'}[app.name];
    const strip = (o, t) => JSON.parse(JSON.stringify(o).split(t).join('{t}'));

    async function part(name, fn, when = true) {
        if (!PARTS.includes(name) || !when) return;
        const F = {}, open = new Map(), t0 = Date.now();
        const as = async (u, ctx) => { // one browser per person, kept open for the part
            if (!open.has(u)) open.set(u, await K.session(u, ctx, `${name}-${/^u05v5k2|^u5r/.test(u) ? u.slice(-2) : u}`));
            const S = open.get(u); S.ctx = ctx; S.url = (p) => app.url(`/index.php/${ctx}${p}`); return S;
        };
        const step = async (key, f) => {
            const s0 = Date.now();
            try { F[key] = await f(); } catch (e) {
                F[key] = {ERROR: flat(e.stack || e.message, 900)}; log(`${name}.${key} ERROR ${flat(e.message, 300)}`);
                for (const S of open.values()) await S.snap(`ERROR-${key}`).catch(() => {});
            }
            record(`facts-${name}`, F); log(`${name}.${key} ${Math.round((Date.now() - s0) / 1000)} s`);
        };
        await fn({F, as, step});
        F.browserDialogs = [...open.entries()].flatMap(([u, S]) => S.dialogs.map((d) => ({u, ...d})));
        F.crashes = [...open.entries()].flatMap(([u, S]) => S.errors.map((d) => ({u, ...d})));
        for (const S of open.values()) await S.close().catch(() => {});
        record(`facts-${name}`, F);
        note(`k2.js ran part ${name} on ${app.name} (${process.env.PROBE_RUN}), ${Math.round((Date.now() - t0) / 1000)} s`);
    }
    async function context(users, extra = {}) {
        const t = tag('u05v5k2');
        const C = await app.api.createContext({tag: t, users: users(t), ...extra});
        return {t, ctx: C.path || t, id: C.contextId};
    }
    const people = (list) => (t) => list.map(([k, role, given, family, more = {}]) => user(t, k, [].concat(role), given, family, more));
    // The wizard's comments box. Right after "Continue" the page may still move the focus to the step's first field ("Other license URL" on OPS), and
    // keys typed then land there: wait, type, read the box back, and clear the address if it took them.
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
    // each person's Tasks rows and emails, those whose text holds `mark`
    const reach = async (as, C, ks, marks, name) => {
        const o = {};
        for (const k of ks) {
            const S = await as(`${C.t}${k}`, C.ctx);
            const w = await H.tasks(S, name);
            const m = await H.box(`${C.t}${k}`);
            o[k] = {bell: w.bell};
            for (const mark of marks) o[k][mark] = `${w.rows.filter((r) => r.includes(mark)).length} task, ${m.filter((x) => `${x.subject} ${x.text}`.includes(mark)).length} email`;
            o[k].rows = w.rows; o[k].mails = m.map((x) => x.subject); o[k].snap = w.snap;
        }
        return strip(o, C.t);
    };

    // ================================================================== disc
    await part('disc', async ({F, as, step}) => {
        const five = [['p0', 'Dora', 'Default'], ['pa', 'Adam', 'Addoff'], ['pb', 'Rhea', 'Replyoff'], ['pc', 'Carl', 'Addmail'], ['pd', 'Fern', 'Replymail']];
        const three = [['q0', 'Quin', 'Assigned'], ['qa', 'Abel', 'Assignoff'], ['qc', 'Cleo', 'Assignmail']];
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ...five.concat(three).map(([k, g, f]) => [k, 'sectionEditor', g, f])]));
        const sub = await app.api.createSubmission({tag: `${C.t}d`, context: C.ctx, submitter: `${C.t}au`, title: `K2 discussions ${C.t}`, submitted: true, participants: five.map(([k]) => ({username: `${C.t}${k}`, role: 'sectionEditor'}))});
        const stage = isOPS ? 'workflow_5' : 'workflow_1';
        const {DiscussionList} = linePage('TasksDiscussionsPages.js');
        const {ParticipantsPanel} = linePage('StageParticipantsPages.js');
        const names = five.map(([, g, f]) => `${g} ${f}`), ks = five.map(([k]) => k);
        F.seed = {ctx: C.ctx, submission: sub.submissionId, boxes: 'p0 defaults; pa "Discussion added." Enable off; pb "Discussion activity." Enable off; pc "Discussion added." no email; pd "Discussion activity." no email; q0 defaults, qa as pa, qc as pc'};
        const mg = await as(`${C.t}mg`, C.ctx);
        const list = new DiscussionList(mg.page, C.ctx, {heading: isOPS ? 'Discussions' : 'Pre-Review Discussions'});
        const add = async (subject, message, tick) => {
            await mg.page.goto('about:blank'); await list.gotoEditorial(sub.submissionId, stage);
            await list.addDiscussion({subject, message, tick});
            await mg.snap(`added-${subject.split(' ')[0]}`);
            return {subject, message, tick};
        };
        await step('0 opened with every box at its default', async () => { await add('Zero talk', 'openzero message', names); await H.until(`${C.t}p0`, /Zero talk/); await sleep(1500); return reach(as, C, ks, ['openzero'], 'zero'); });
        await step('the Unsubscribe page', async () => {
            const m = (await H.box(`${C.t}p0`)).find((x) => /Zero talk/.test(x.subject));
            const {page, close} = await launch(app);
            try { const link = H.linkIn(m.html, /^unsubscribe$/i); return strip({link: rel(link).replace(/validate=[^&]+/, 'validate=…'), ...(await H.unsubscribeBoxes(page, link))}, C.t); } finally { await close(); }
        });
        await step('boxes', async () => {
            const o = {};
            o.pa = await H.setRow(await as(`${C.t}pa`, C.ctx), ROW.added, {enable: false}, 'box');
            o.pb = await H.setRow(await as(`${C.t}pb`, C.ctx), ROW.activity, {enable: false}, 'box');
            o.pc = await H.setRow(await as(`${C.t}pc`, C.ctx), ROW.added, {noEmail: true}, 'box');
            o.pd = await H.setRow(await as(`${C.t}pd`, C.ctx), ROW.activity, {noEmail: true}, 'box');
            o.qa = await H.setRow(await as(`${C.t}qa`, C.ctx), ROW.added, {enable: false}, 'box');
            o.qc = await H.setRow(await as(`${C.t}qc`, C.ctx), ROW.added, {noEmail: true}, 'box');
            return o;
        });
        await step('after the saves, nothing new raised', () => reach(as, C, ks, ['openzero'], 'after-save'));
        await step('1 a discussion', async () => { await add('One talk', 'openone message', names); await H.until(`${C.t}p0`, /One talk/); await sleep(1500); return reach(as, C, ks, ['openzero', 'openone'], 'one'); });
        await step('1 a reply', async () => {
            await mg.page.goto('about:blank'); await list.gotoEditorial(sub.submissionId, stage);
            const w = await list.openDiscussion('One talk'); await mg.snap('discussion-window');
            const f = await w.addMessage(); await f.message.type('replyone message'); await f.okExpectSaved();
            await H.until(`${C.t}p0`, /^Re: One talk/); await sleep(1500);
            return reach(as, C, ks, ['openone', 'replyone'], 'reply');
        });
        await step('2 "Notify" to each', async () => {
            const o = {windows: []};
            for (const [k, g, f] of five) {
                const panel = new ParticipantsPanel(mg.page, C.ctx);
                await mg.page.goto('about:blank'); await panel.goto(sub.submissionId, {menuKey: stage}); await idle(mg.page);
                const w = await panel.openNotify(`${g} ${f}`);
                if (k === 'p0') { await loc(mg.page, 'Notify window: "Notify" button', w.notifyButton()); o.templates = await w.templateOptions(); }
                await w.typeMessage(`notifyone to ${k}`); await mg.snap(`notify-${k}`); await w.send();
                o.windows.push(`${k} ${(await mg.snap(`notify-${k}-sent`)).s.notices}`);
            }
            await sleep(2000);
            o.reach = await reach(as, C, ks, ['notifyone'], 'notify');
            return o;
        });
        await step('3 "Assign" with a message', async () => {
            const o = {};
            for (const [k, g, f] of three) {
                const panel = new ParticipantsPanel(mg.page, C.ctx);
                await mg.page.goto('about:blank'); await panel.goto(sub.submissionId, {menuKey: stage}); await idle(mg.page);
                const w = await panel.openAssign();
                await w.chooseRole(SE); await w.search(`${g} ${f}`); await w.choosePerson(`${g} ${f}`);
                await w.typeMessage(`assignone to ${k}`); await mg.snap(`assign-${k}`); await w.ok();
            }
            await sleep(2000);
            o.reach = await reach(as, C, three.map(([k]) => k), ['assignone'], 'assign');
            return o;
        });
        await step('4 "Enable…" ticked again', async () => {
            const o = {box: await H.setRow(await as(`${C.t}pa`, C.ctx), ROW.added, {enable: true}, 'reticked')};
            o.before = await reach(as, C, ['pa'], ['openzero', 'openone', 'notifyone'], 'reticked');
            await add('Two talk', 'opentwo message', names.slice(0, 2));
            await H.until(`${C.t}pa`, /Two talk/); await sleep(1500);
            o.after = await reach(as, C, ['p0', 'pa'], ['openone', 'notifyone', 'opentwo'], 'two');
            return o;
        });
    });

    // ================================================================== subm
    await part('subm', async ({F, as, step}) => {
        const own = isOMP ? {series: ['edited']} : {sections: ['REV']};
        const eds = [['s0', 'sectionEditor', 'Sena', 'Secdefault', own], ['sa', 'sectionEditor', 'Saul', 'Secoff', own], ['sc', 'sectionEditor', 'Suzy', 'Secmail', own]];
        const extra = isOMP ? {series: [{path: 'edited', title: 'Edited'}, {path: 'bare', title: 'Bare'}]}
            : {sections: [{abbrev: isOPS ? 'PRE' : 'ART', title: isOPS ? 'Preprints' : 'Articles', ...(isOPS ? {path: 'preprints', wordCount: 0} : {})}, {abbrev: 'REV', title: 'Reviews', ...(isOPS ? {path: 'reviews', wordCount: 0} : {})}]};
        const C = await context(people([['au', 'author', 'Ada', 'Author'], ['m0', 'manager', 'Mira', 'Mandefault'], ['ma', 'manager', 'Milo', 'Manoff'], ['mc', 'manager', 'Maud', 'Manmail'],
            ['e0', 'sectionEditor', 'Enid', 'Eddefault'], ['ea', 'sectionEditor', 'Evan', 'Edoff'], ['ec', 'sectionEditor', 'Elsa', 'Edmail'], ...eds]), extra);
        F.seed = {ctx: C.ctx, boxes: 'ma, mc: the "needs … to be assigned." row, Enable off / no email; ea, ec: "Discussion added."; sa, sc: "… has been submitted."; m0 e0 s0 defaults'};
        await step('boxes', async () => {
            const o = {};
            for (const [k, re, set] of [['ma', ROW.needs, {enable: false}], ['mc', ROW.needs, {noEmail: true}], ['ea', ROW.added, {enable: false}], ['ec', ROW.added, {noEmail: true}], ['sa', ROW.submitted, {enable: false}], ['sc', ROW.submitted, {noEmail: true}]]) o[k] = await H.setRow(await as(`${C.t}${k}`, C.ctx), re, set, 'box');
            return o;
        });
        const submit = async (k, title, seed, comments) => {
            const D = await K.seed(C, k, `${C.t}au`, {title, ...seed});
            const S = await as(`${C.t}au`, C.ctx);
            await K.openAt(S, D.id, K.ED);
            if (comments) await typeComment(S.page, comments);
            await K.toReview2(S.page, 'Review');
            const r = await K.pressSubmit(S, k);
            return {id: D.id, complete: r.complete, question: r.question, crashes: r.crashes, snap: r.snap};
        };
        const secs = {bare: isOMP ? {series: 'bare'} : {section: isOPS ? 'PRE' : 'ART'}, none: isOMP ? {} : {section: isOPS ? 'PRE' : 'ART'}, edited: isOMP ? {series: 'edited'} : {section: 'REV'}};
        await step('1 nobody assigned automatically, three editors on the draft, a comment typed', async () => {
            const o = {submit: await submit('a', `Alpha ${C.t}`, {...secs.none, participants: ['e0', 'ea', 'ec'].map((k) => ({username: `${C.t}${k}`, role: 'sectionEditor'}))}, 'commentalpha words')};
            await H.until(`${C.t}m0`, /editor to be assigned/); await sleep(2000);
            o.managers = await reach(as, C, ['m0', 'ma', 'mc'], ['Alpha'], 'one');
            o.editors = await reach(as, C, ['e0', 'ea', 'ec'], ['commentalpha'], 'one');
            return o;
        });
        await step('2 editors under "Editorial Assignments"', async () => {
            const o = {submit: await submit('b', `Bravo ${C.t}`, secs.edited)};
            if (!isOPS) await H.until(`${C.t}s0`, /assigned as an editor/); await sleep(2500);
            o.editors = await reach(as, C, ['s0', 'sa', 'sc'], ['Bravo'], 'two');
            o.managers = await reach(as, C, ['m0'], ['Bravo'], 'two');
            const {ParticipantsPanel} = linePage('StageParticipantsPages.js');
            const S = await as(`${C.t}m0`, C.ctx), panel = new ParticipantsPanel(S.page, C.ctx);
            await panel.goto(o.submit.id, {menuKey: isOPS ? 'workflow_5' : 'workflow_1'}); await idle(S.page); await sleep(500);
            o.participants = await panel.rowLines(); await S.snap('participants-two');
            return strip(o, C.t);
        });
        await step('3 the manager ticks "Enable…" again', async () => {
            const o = {box: await H.setRow(await as(`${C.t}ma`, C.ctx), ROW.needs, {enable: true}, 'reticked')};
            o.nothingLate = await reach(as, C, ['ma'], ['Alpha'], 'reticked');
            o.submit = await submit('c', `Charlie ${C.t}`, secs.bare);
            await H.until(`${C.t}ma`, /Charlie/); await sleep(2000);
            o.managers = await reach(as, C, ['m0', 'ma', 'mc'], ['Alpha', 'Charlie'], 'three');
            return o;
        });
    });

    // ================================================================== comment (OPS)
    await part('comment', async ({F, as, step}) => {
        const C = await context(people([['au', 'author', 'Ada', 'Author'], ['m0', 'manager', 'Mira', 'Mandefault'],
            ['e0', 'sectionEditor', 'Enid', 'Eddefault'], ['ea', 'sectionEditor', 'Evan', 'Edoff'], ['ec', 'sectionEditor', 'Elsa', 'Edmail']]), {sections: [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}]});
        F.seed = {ctx: C.ctx};
        await step('boxes', async () => ({ea: await H.setRow(await as(`${C.t}ea`, C.ctx), ROW.added, {enable: false}, 'box'), ec: await H.setRow(await as(`${C.t}ec`, C.ctx), ROW.added, {noEmail: true}, 'box')}));
        const relation = async (p) => { const r = p.getByRole('radio', {name: RELATION_NONE, exact: true}); const n = await r.count(); if (n) await r.first().check(); return n; };
        for (const [name, order] of [['comment then relation', ['c', 'r']], ['relation then comment', ['r', 'c']]]) await step(name, async () => {
            const w = `words${order.join('')}`, o = {}, D = await K.seed(C, order.join(''), `${C.t}au`, {title: `Comment ${order.join('')} ${C.t}`, section: 'PRE', participants: ['e0', 'ea', 'ec'].map((k) => ({username: `${C.t}${k}`, role: 'sectionEditor'}))});
            const S = await as(`${C.t}au`, C.ctx), p = S.page; o.id = D.id;
            await K.openAt(S, D.id, K.ED);
            for (const x of order) {
                if (x === 'c') await typeComment(p, `Comment ${w}`); else o.relation = await relation(p);
                await sleep(1500); o[`box after ${x}`] = await K.richValue(p, K.COMMENTS);
            }
            await S.snap(`${w}-filled`);
            const n0 = S.writes.length;
            await K.next(p); await sleep(1500); o.step = await K.curStep(p);
            o.reviewShows = flat(await p.locator('main').first().innerText(), 9000).includes(w); await S.snap(`${w}-review`);
            o.dialogs = await p.getByRole('dialog').allInnerTexts();
            o.writes = S.since(0).map((x, i) => ({onNext: i >= n0, ...x}));
            if (o.dialogs.length) { await p.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(500); } S.writes.length = 0;
            const r = await K.pressSubmit(S, w); o.complete = r.complete; o.crashes = r.crashes;
            await sleep(3000);
            o.editors = await reach(as, C, ['e0', 'ea', 'ec'], [w], w);
            for (const k of ['e0', 'ea', 'ec']) o[`${k} subjects`] = await H.subjects(`${C.t}${k}`);
            return strip(o, C.t);
        });
        await step('comment then relation, eight more drafts to Review', async () => { // the comment did not always reach the server
            const list = [];
            for (let i = 0; i < 8; i++) {
                const D = await K.seed(C, `n${i}`, `${C.t}au`, {title: `Again ${i} ${C.t}`, section: 'PRE'}), pause = i % 2 ? 1500 : 0;
                const S = await as(`${C.t}au`, C.ctx), p = S.page; await K.openAt(S, D.id, K.ED); const t0 = Date.now();
                await typeComment(p, `Comment again${i}`); await sleep(pause); await relation(p); await sleep(pause);
                await K.next(p); await sleep(2500);
                const shows = flat(await p.locator('main').first().innerText(), 9000).includes(`again${i}`), dialogs = await p.getByRole('dialog').allInnerTexts();
                if (!shows || dialogs.length) await S.snap(`again${i}-review`);
                await sleep(shows ? 0 : 6000);
                list.push({id: D.id, pause, shows, dialogs, writes: S.since(t0)});
            }
            return strip(list, C.t);
        });
    }, isOPS);

    // ================================================================== review
    await part('review', async ({F, as, step}) => {
        const C = await context(people([['au', 'author', 'Ada', 'Author'], ['rv', 'externalReviewer', 'Rex', 'Reviewer'], ['e0', 'sectionEditor', 'Enid', 'Eddefault'], ['ea', 'sectionEditor', 'Evan', 'Edoff'], ['ec', 'sectionEditor', 'Elsa', 'Edmail']]));
        const sub = await app.api.createSubmission({tag: `${C.t}r`, context: C.ctx, submitter: `${C.t}au`, title: `K2 review ${C.t}`, submitted: true, decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: `${C.t}rv`, status: 'accepted'}]}], participants: ['e0', 'ea', 'ec'].map((k) => ({username: `${C.t}${k}`, role: 'sectionEditor'}))});
        F.seed = {ctx: C.ctx, submission: sub.submissionId, boxes: 'the "A reviewer has commented…" row: ea Enable off, ec no email, e0 defaults'};
        await step('boxes', async () => ({ea: await H.setRow(await as(`${C.t}ea`, C.ctx), ROW.review, {enable: false}, 'box'), ec: await H.setRow(await as(`${C.t}ec`, C.ctx), ROW.review, {noEmail: true}, 'box')}));
        await step('a review sent', async () => {
            const S = await as(`${C.t}rv`, C.ctx), p = S.page;
            const {ReviewWizardPage} = linePage('ReviewerPages.js');
            const w = new ReviewWizardPage(p, C.ctx);
            await w.goto(sub.submissionId); await w.accept(); await w.continueToStep3Button.click(); await idle(p); await sleep(800);
            await w.typeComments('A comment of the K2 check.');
            const rec = p.locator('select[name="recommendation"], select#reviewerRecommendationId').first();
            const o = {recommendations: (await rec.count()) ? await rec.locator('option').allInnerTexts() : null};
            if (o.recommendations) await rec.selectOption({label: 'Accept Submission'});
            await S.snap('filled'); await w.submitReview(); await idle(p).catch(() => {});
            o.completed = await w.completedHeading.waitFor({timeout: T}).then(() => true).catch(() => false);
            await S.snap('sent');
            o.drain = await H.drain(); await H.until(`${C.t}e0`, /^Review complete/); await sleep(1500);
            o.reach = await reach(as, C, ['e0', 'ea', 'ec'], ['Review complete'], 'review');
            return o;
        });
    }, !isOPS);

    // ================================================================== ann
    await part('ann', async ({F, as, step}) => {
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['rd', 'reader', 'Rita', 'Default'], ['ra', 'reader', 'Rolf', 'Off'], ['rc', 'reader', 'Rory', 'Nomail'], ['au', 'author', 'Ada', 'Author'], ['se', 'sectionEditor', 'Sena', 'Section']]), {enableAnnouncements: true});
        const all = ['mg', 'rd', 'ra', 'rc', 'au', 'se'];
        const mails = async () => { const o = {}; for (const k of all) o[k] = (await H.subjects(`${C.t}${k}`)).map((s) => s.split(C.t).join('{t}')); return o; };
        const mg = await as(`${C.t}mg`, C.ctx);
        F.seed = {ctx: C.ctx, boxes: 'ra Enable off, rc no email, on the announcement row and {OJS} "An issue has been published."; the others at their defaults'};
        await step('boxes', async () => {
            const o = {};
            for (const [k, set] of [['ra', {enable: false}], ['rc', {noEmail: true}]]) {
                const S = await as(`${C.t}${k}`, C.ctx);
                o[`${k} announcement`] = await H.setRow(S, ROW.announcement, set, 'box-ann');
                if (isOJS) o[`${k} issue`] = await H.setRow(S, ROW.issue, set, 'box-issue');
            }
            return o;
        });
        await step('1 without the email box', async () => ({post: await H.announce(mg, `Quiet ${C.t}`, false, 'quiet'), drain: await H.drain(), mails: await mails()}));
        await step('2 with it', async () => { const o = {post: await H.announce(mg, `Loud ${C.t}`, true, 'loud'), drain: await H.drain()}; await H.until(`${C.t}rd`, /Loud/); o.mails = await mails(); o.reach = await reach(as, C, ['rd', 'ra', 'rc'], ['Loud'], 'loud'); return o; });
        if (isOJS) {
            const {createIssue} = require(path.join(LINE_ROOT, 'apps/ojs/playwright/pages/PublicationMetadataPages.js'));
            for (const [n, loud, word] of [['1', false, 'quietly'], ['2', true, 'loudly']]) await step(`issue ${n} published ${word}`, async () => {
                await createIssue(mg.page, C.ctx, {volume: '1', number: n, year: '2026', title: `Issue ${word} ${C.t}`});
                const o = {publish: await H.publishIssue(mg, `Vol. 1 No. ${n} (2026)`, loud, `issue-${word}`), drain: await H.drain()};
                if (loud) await H.until(`${C.t}rd`, /^Just published/);
                o.mails = await mails();
                if (loud) o.reach = await reach(as, C, ['rd'], ['Just published'], 'issue');
                return o;
            });
        }
        await step('3 "Enable announcements" off', async () => {
            const o = {switch: await H.announcementsSwitch(mg, false, 'off'), post: await H.announce(mg, `Hidden ${C.t}`, true, 'hidden'), drain: await H.drain()};
            await H.until(`${C.t}rd`, /Hidden/); o.mails = await mails();
            const m = (await H.box(`${C.t}rd`)).find((x) => /Hidden/.test(x.subject));
            o.email = m && m.text.split(C.t).join('{t}').slice(0, 600);
            const link = m && H.linkIn(m.html, /full announcement/i);
            const {page, close} = await launch(app);
            try { const r = await page.goto(link); o.link = {url: rel(link), status: r.status(), text: flat(await page.locator('body').innerText(), 200)}; } finally { await close(); }
            const S = await as(`${C.t}rd`, C.ctx); const r = await S.page.goto(link);
            o.linkAsReader = {status: r.status(), text: flat(await S.page.locator('body').innerText(), 200)}; await S.snap('hidden-link');
            return strip(o, C.t);
        });
    });

    // ================================================================== stats
    await part('stats', async ({F, as, step}) => {
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['m2', 'manager', 'Milo', 'Saver'], ['m3', 'manager', 'Mira', 'Presser'], ['se', 'sectionEditor', 'Sena', 'Section'], ['au', 'author', 'Ada', 'Author']]));
        const now = new Date(), mid = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15)).toISOString().slice(0, 10);
        await app.api.createSubmission({tag: `${C.t}s`, context: C.ctx, submitter: `${C.t}au`, title: `K2 statistics ${C.t}`, submitted: true, dateSubmitted: mid});
        const run = async () => { const r = await app.api.runTask({task: 'statisticsReport', context: C.ctx}).catch((e) => ({error: flat(e.message, 200)})); await sleep(1500); return strip({notified: r.notified, mailed: r.mailed, jobs: r.jobs, error: r.error}, C.t); };
        const tab = async (k) => { const S = await as(`${C.t}${k}`, C.ctx); const o = H.rows(await H.openTab(S)).filter((r) => r.startsWith('Editors')); await S.snap('tab'); return o; };
        F.seed = {ctx: C.ctx};
        const mg = await as(`${C.t}mg`, C.ctx);
        await step('0 as a new context arrives', async () => ({setting: await H.statsSetting(mg, null, 'setting'), mg: await tab('mg'), se: await tab('se'), run: await run(), reach: await reach(as, C, ['mg', 'm2', 'se'], ['activity for', 'kind reminder'], 'on')}));
        await step('0 publicknowledge (read only)', async () => { const S = await as('manager.maya', app.contextPath); return H.statsSetting(S, null, 'pk-setting'); });
        await step('1 off', async () => {
            const o = {setting: await H.statsSetting(mg, false, 'off'), mg: await tab('mg'), se: await tab('se'), run: await run()};
            o.reach = await reach(as, C, ['mg', 'se'], ['activity for', 'kind reminder'], 'off');
            const m = (await H.box(`${C.t}se`)).find((x) => /activity for/.test(x.subject));
            const {page, close} = await launch(app);
            try { o.unsubscribe = strip(await H.unsubscribeBoxes(page, H.linkIn(m.html, /^unsubscribe$/i)), C.t); } finally { await close(); }
            return o;
        });
        await step('1 two people save their tab meanwhile', async () => {
            const o = {'m2, one other box changed': await H.setRow(await as(`${C.t}m2`, C.ctx), ROW.announcement, {noEmail: true}, 'saved-while-off')};
            const S = await as(`${C.t}m3`, C.ctx); await H.openTab(S); o['m3, "Save" alone'] = await H.saveTab(S); await S.snap('saved-while-off');
            return o;
        });
        await step('2 on again', async () => {
            const o = {setting: await H.statsSetting(mg, true, 'on-again')};
            for (const k of ['mg', 'se', 'm2', 'm3']) o[k] = await tab(k);
            o.run = await run();
            o.reach = await reach(as, C, ['mg', 'm2', 'm3', 'se'], ['activity for', 'kind reminder'], 'on-again');
            return o;
        });
    });

    // ================================================================== site
    await part('site', async ({F, as, step}) => {
        const A = await context(people([['m1', 'manager', 'Mina', 'Twojournals'], ['m2', 'manager', 'Milo', 'Onejournal'], ['rd', 'reader', 'Rita', 'Onejournal'], ['au', 'author', 'Ada', 'Author'], ['no', [], 'Nora', 'Norole', {roles: [], pastRoles: [{role: 'reader'}]}]]));
        const tb = tag('u05v5k2');
        await app.api.createContext({tag: tb, users: [{username: `${A.t}m1`, roles: ['manager']}]});
        F.seed = {A: A.ctx, B: tb};
        const only = async (S, ctx) => H.rows(await H.openTab(S, ctx)).filter((r) => !/ \| ticked \/ unticked$/.test(r));
        const m1 = await as(`${A.t}m1`, A.ctx);
        await step('three sets', async () => {
            const o = {};
            o.journalA = await H.setRow(m1, ROW.added, {noEmail: true}, 'A', A.ctx);
            o['B and site after A'] = {B: await only(m1, tb), site: await only(m1, 'index')};
            o.site = await H.setRow(m1, ROW.needs, {enable: false}, 'site', 'index');
            o['A and B after site'] = {A: await only(m1, A.ctx), B: await only(m1, tb)};
            o.journalB = await H.setRow(m1, ROW.activity, {noEmail: true}, 'B', tb);
            o['all three'] = {A: await only(m1, A.ctx), B: await only(m1, tb), site: await only(m1, 'index')};
            return o;
        });
        await step('an event of journal A after the site-level box', async () => { // the site-level "needs…" row is off, journal A's on
            await app.api.createSubmission({tag: `${A.t}s`, context: A.ctx, submitter: `${A.t}au`, title: `Delta ${A.t}`, submitted: true});
            return reach(as, A, ['m1', 'm2'], ['Delta'], 'site-off');
        });
        for (const [who, u] of [['a manager in two journals', `${A.t}m1`], ['a manager in one', `${A.t}m2`], ['a reader in one', `${A.t}rd`], ['a user with no role', `${A.t}no`], ['the Site Administrator', 'admin']]) await step(who, async () => {
            const S = await as(u, u === 'admin' ? 'index' : A.ctx), p = S.page, o = {};
            for (const end of ['/notificationSettings', '', '/password']) {
                await p.goto('about:blank');
                const r = await p.goto(app.url(`/index.php/index/user/profile${end}`)); await idle(p);
                const {id} = await S.snap(`address${end.replace('/', '-')}`);
                o[`…/index/user/profile${end}`] = {status: r.status(), landed: rel(p.url()), tab: flat(await p.locator('#profileTabs [role="tab"][aria-selected="true"]').innerText().catch(() => null)), form: await p.locator('form#notificationSettingsForm').count(), snap: id};
                if (end === '/notificationSettings') o.rows = H.rows(await H.readTab(p).catch(() => []));
            }
            const {ReaderHeader} = linePage('NotificationsPages.js');
            await p.goto(app.url('/index.php/index')); await idle(p).catch(() => {});
            const h = new ReaderHeader(p); await h.open(); await S.snap('site-home');
            o.menu = await h.entryTexts();
            await h.entry('View Profile').click(); await p.waitForLoadState('domcontentloaded'); await idle(p);
            o['View Profile'] = {landed: rel(p.url()), tab: flat(await p.locator('#profileTabs [role="tab"][aria-selected="true"]').innerText().catch(() => null))};
            await S.snap('view-profile');
            return strip(o, A.t);
        });
        await step('journal A tab of a user with no role there', async () => { const S = await as(`${A.t}no`, A.ctx); const r = H.rows(await H.openTab(S)); await S.snap('norole-tab'); return r; });
    });

    // ================================================================== cross
    await part('cross', async ({F, as, step}) => {
        const ppl = [['mg', 'manager', 'Mona', 'Manager'], ['m0', 'manager', 'Mira', 'Default'], ['ms', 'manager', 'Milo', 'Sitesave'], ['mn', 'manager', 'Maud', 'Needsoff'], ['mt', 'manager', 'Mark', 'Statsoff'], ['au', 'author', 'Ada', 'Author'],
            ['x0', 'reader', 'Rita', 'Default'], ['xa', 'reader', 'Rolf', 'Amail'], ['xe', 'reader', 'Rory', 'Aenable'], ['xs', 'reader', 'Rhea', 'Smail'], ['xq', 'reader', 'Rex', 'Senable']];
        const A = await context(people(ppl), {enableAnnouncements: true});
        const tb = tag('u05v5k2');
        await app.api.createContext({tag: tb, enableAnnouncements: true, users: ppl.map(([k, r]) => ({username: `${A.t}${k}`, roles: [r]}))});
        const ks = ppl.map(([k]) => k);
        const at = (ctx, set) => async (k, re, name) => H.setRow(await as(`${A.t}${k}`, ctx), re, set, name, ctx);
        const mails = async (re) => { const o = {}; for (const k of ks) o[k] = (await H.subjects(`${A.t}${k}`)).filter((s) => re.test(s)).length; return o; };
        const mg = await as(`${A.t}mg`, tb);
        F.seed = {A: A.ctx, B: tb, boxes: 'everybody holds the same role in both contexts; the boxes are changed in A, or on the site-level tab, never in B; the events are raised in B'};
        await step('0 an announcement of B, every box at its default', async () => { const o = {post: await H.announce(mg, `Prior ${tb}`, true, 'prior'), drain: await H.drain()}; await H.until(`${A.t}x0`, /Prior/); o.emails = await mails(/Prior/); return o; });
        await step('0 the statistics run of B', async () => { const r = await app.api.runTask({task: 'statisticsReport', context: tb}).catch((e) => ({error: flat(e.message, 200)})); return strip({notified: r.notified, mailed: r.mailed, error: r.error}, A.t); });
        await step('boxes', async () => {
            const o = {};
            o['xa, no email on the announcement row of A'] = await at(A.ctx, {noEmail: true})('xa', ROW.announcement, 'A');
            o['xe, Enable off on the announcement row of A'] = await at(A.ctx, {enable: false})('xe', ROW.announcement, 'A');
            if (isOJS) o['xa, no email on the issue row of A'] = await at(A.ctx, {noEmail: true})('xa', ROW.issue, 'A-issue');
            o['xs, no email on the announcement row of the site-level tab'] = await at('index', {noEmail: true})('xs', ROW.announcement, 'site');
            o['xq, Enable off on the announcement row of the site-level tab'] = await at('index', {enable: false})('xq', ROW.announcement, 'site');
            o['mn, Enable off on the "needs" row of A'] = await at(A.ctx, {enable: false})('mn', ROW.needs, 'A');
            o['mt, no email on the statistics row of A'] = await at(A.ctx, {noEmail: true})('mt', ROW.stats, 'A');
            const S = await as(`${A.t}ms`, 'index'); await H.openTab(S, 'index'); o['ms, "Save" alone on the site-level tab'] = await H.saveTab(S); await S.snap('site-saved');
            return o;
        });
        await step('the tab of B', async () => { const o = {}; for (const k of ['xa', 'xe', 'xs', 'xq', 'mn', 'mt', 'ms']) { const S = await as(`${A.t}${k}`, tb); o[k] = H.rows(await H.openTab(S, tb)).filter((r) => !/ \| ticked \/ unticked$/.test(r)); await S.snap('tab-of-B'); } return o; });
        await step('1 an announcement of B', async () => { const o = {post: await H.announce(mg, `Later ${tb}`, true, 'later'), drain: await H.drain()}; await H.until(`${A.t}x0`, /Later/); o.emails = await mails(/Later/); return o; });
        await step('1 the statistics run of B', async () => { const r = await app.api.runTask({task: 'statisticsReport', context: tb}).catch((e) => ({error: flat(e.message, 200)})); await sleep(1500); return {...strip({notified: r.notified, mailed: r.mailed, error: r.error}, A.t), reach: await reach(as, {t: A.t, ctx: tb}, ['m0', 'ms', 'mt'], ['activity for', 'kind reminder'], 'stats')}; });
        if (isOJS) await step('1 an issue of B', async () => {
            const {createIssue} = require(path.join(LINE_ROOT, 'apps/ojs/playwright/pages/PublicationMetadataPages.js'));
            await createIssue(mg.page, tb, {volume: '1', number: '1', year: '2026', title: `Issue of ${tb}`});
            const o = {publish: await H.publishIssue(mg, 'Vol. 1 No. 1 (2026)', true, 'issue'), drain: await H.drain()};
            await H.until(`${A.t}x0`, /^Just published/); o.emails = await mails(/^Just published/); return o;
        });
        await step('1 a submission of B nobody is assigned to', async () => { await app.api.createSubmission({tag: `${tb}s`, context: tb, submitter: `${A.t}au`, title: `Golf ${tb}`, submitted: true}); return reach(as, {t: A.t, ctx: tb}, ['m0', 'mn'], ['Golf'], 'needs'); });
    });

    // ================================================================== reg
    await part('reg', async ({F, as, step}) => {
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager']]), {enableAnnouncements: true});
        F.seed = {ctx: C.ctx};
        const short = `u5r${tag('x').slice(-6)}`; // the Register page's password box stops at 32 characters and the kit signs in with the username twice
        const YES = 'Yes, I would like to be notified of new publications and announcements.';
        const register = async (k, tick, site) => {
            const u = `${short}${k}`, o = {};
            const {page: p, close} = await launch(app);
            try {
                await p.goto(app.url(`/index.php/${site ? 'index' : C.ctx}/user/register`)); await idle(p).catch(() => {});
                const f = p.locator('form#register');
                for (const [n, v] of [['givenName', 'Reg'], ['familyName', `Person ${k}`], ['affiliation', 'PKP'], ['email', email(u)], ['username', u], ['password', `${u}${u}`], ['password2', `${u}${u}`]]) await f.locator(`input[name="${n}"]`).fill(v);
                await f.locator('select[name="country"]').selectOption({label: 'Canada'});
                const yes = f.locator('input[name="emailConsent"]');
                o.label = flat(await yes.locator('xpath=ancestor::label[1]').innerText()); o.sameWords = o.label === YES; o.arrives = await yes.isChecked();
                if (tick) await yes.check();
                if (site) {
                    const block = f.locator('li.context').filter({has: p.locator('.name', {hasText: C.t})}).first();
                    await block.locator('fieldset.roles input[type=checkbox]').first().check();
                    for (const b of await block.locator('input[name^="privacyConsent"]').all()) await b.check();
                    if (await f.locator('input[name="privacyConsent[0]"]').count()) await f.locator('input[name="privacyConsent[0]"]').check();
                } else if (await f.locator('input[name="privacyConsent"]').count()) await f.locator('input[name="privacyConsent"]').check();
                record(`reg-${k}-form`, {text: flat(await f.innerText(), 3000)});
                await f.locator('button.submit').click(); await p.waitForLoadState('domcontentloaded'); await sleep(1500);
                o.landed = {url: rel(p.url()), h1: flat(await p.locator('h1').last().innerText().catch(() => null)), errors: await p.locator('#formErrors li').allInnerTexts()};
            } finally { await close(); }
            const S = await as(u, C.ctx);
            o.rows = H.rows(await H.openTab(S)); await S.snap('tab');
            return strip(o, C.t);
        };
        await step('unticked', () => register('ra', false, false));
        await step('ticked', () => register('rb', true, false));
        await step('unticked, on the site\'s page', () => register('rc', false, true));
        await step('an announcement with its email box', async () => {
            const mg = await as(`${C.t}mg`, C.ctx);
            const o = {post: await H.announce(mg, `Echo ${C.t}`, true, 'echo'), drain: await H.drain()};
            await H.until(`${short}rb`, /Echo/);
            for (const k of ['ra', 'rb', 'rc']) o[k] = (await H.subjects(`${short}${k}`)).map((s) => s.split(C.t).join('{t}'));
            return o;
        });
        await step('an announcement of a second journal both then belong to', async () => {
            const td = tag('u05v5k2');
            await app.api.createContext({tag: td, enableAnnouncements: true, users: [{username: `${C.t}mg`, roles: ['manager']}, {username: `${short}ra`, roles: ['reader']}, {username: `${short}rb`, roles: ['reader']}]});
            const o = {};
            for (const k of ['ra', 'rb']) o[`${k} tab there`] = H.rows(await H.openTab(await as(`${short}${k}`, td), td)).filter((r) => r.startsWith('Public'));
            const mg = await as(`${C.t}mg`, td);
            o.post = await H.announce(mg, `Foxtrot ${td}`, true, 'foxtrot'); o.drain = await H.drain(); await H.until(`${short}rb`, /Foxtrot/);
            for (const k of ['ra', 'rb']) o[k] = (await H.subjects(`${short}${k}`)).filter((s) => /Foxtrot/.test(s)).length;
            return o;
        });
    });

    // ================================================================== siteann (site-wide setting: exclusive lock)
    await part('siteann', async ({F, as, step}) => {
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['rd', 'reader', 'Rita', 'Reader']]), {enableAnnouncements: true});
        F.seed = {ctx: C.ctx};
        const S = await as('admin', 'index'), p = S.page;
        const open = async () => {
            await p.goto('about:blank'); await p.goto(app.url('/index.php/index/admin/settings')); await idle(p);
            await p.getByRole('tab', {name: 'Announcements', exact: true}).first().click();
            const b = p.getByRole('checkbox', {name: /Enable announcements/i}).first(); await b.waitFor({timeout: T}); return b;
        };
        const set = async (on) => {
            const b = await open(); const before = await b.isChecked();
            if (before === on) return {before};
            await b.setChecked(on);
            const saved = p.waitForResponse((r) => /\/api\/v1\/site/.test(r.url()) && /^(PUT|POST)$/.test(r.request().method()), {timeout: T});
            await b.locator('xpath=ancestor::form[1]').getByRole('button', {name: 'Save', exact: true}).click();
            const save = (await saved).status(); return {before, save, reloaded: await (await open()).isChecked()};
        };
        let arrived = false;
        try {
            await step('switch on', async () => { const o = await set(true); arrived = o.before; return o; });
            await step('site announcement', async () => {
                await open(); await S.snap('settings');
                const sub = p.getByRole('tab', {name: 'Announcements', exact: true}).nth(1);
                if (await sub.count()) await sub.click();
                await p.getByRole('button', {name: /Add Announcement/i}).first().click();
                const send = p.getByRole('checkbox', {name: 'Send an email about this to all registered users.'}); await send.waitFor({timeout: T});
                const form = send.locator('xpath=ancestor::form[1]'), title = `Site word ${C.t}`;
                await form.locator('input[name^="title"], input[id^="title"]').first().fill(title);
                const body = form.frameLocator('iframe').first().locator('body'); await body.click(); await body.fill(`Short description of ${title}`);
                await send.check(); await S.snap('form');
                const posted = p.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/announcements/.test(r.url()), {timeout: T});
                await form.getByRole('button', {name: 'Save', exact: true}).click();
                const r = await posted, id = (await r.json().catch(() => ({}))).id; await idle(p);
                const o = {posted: r.status(), url: rel(r.url()), notices: (await S.snap('saved')).s.notices, drain: await H.drain()};
                const mg = await as(`${C.t}mg`, C.ctx); // the control: the same box on the journal's own announcement
                o.control = await H.announce(mg, `Own word ${C.t}`, true, 'own'); o.controlDrain = await H.drain(); await H.until(`${C.t}rd`, /Own word/);
                o.reach = await reach(as, C, ['rd', 'mg'], ['Site word', 'Own word'], 'site');
                o.adminMails = (await H.subjects('admin')).filter((x) => /Site word/.test(x)).length;
                await (await open()).waitFor(); if (await sub.count()) await sub.click(); // take the site's announcement away again
                const row = p.locator('.listPanel__item').filter({hasText: title}).first();
                await row.getByRole('button', {name: /^Delete/}).click(); await p.getByRole('dialog').last().getByRole('button', {name: /^(Yes|Delete|OK)/}).first().click(); await idle(p); await sleep(800);
                o.deleted = !(await p.locator('.listPanel__item').filter({hasText: title}).count()); o.id = id;
                return strip(o, C.t);
            });
        } finally { await step('switch put back', () => set(arrived)); }
    });
});
