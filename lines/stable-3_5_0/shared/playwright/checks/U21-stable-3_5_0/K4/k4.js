// U21 on stable-3_5_0, claim check K4 (2026-12-23): "Review", what must be complete to submit, "Submit", "Submission complete",
// a disabled account on the draft, "Cancel", a section closed mid-draft. Spec: lines/stable-3_5_0/docs/specs/U21-submission-wizard.md,
// Rules 12 to 17, the Copyright notice setting, register A6 A7 A34 OPS3 OPS4, the retired A5 A35, notes v11, v13. Records; asserts nothing.
//
// Run per app, each PART in a call of its own, everything twice (PROBE_RUN=s1, then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U21-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=review bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U21-stable-3_5_0/K4/k4.js        (omp, ops; s2)
// PART (comma list, default all); the cases of a part run several at once, POOL (default 4) browsers sets:
//   review    Rule 12, 12a, 12b: the check's overlay, the panels in one and in two languages, every panel's "Edit", an empty draft,
//             no contributor (and its submit), the footer while a save cannot go out
//   gates     Rule 13, v11: every item required and an abstract over the limit, filled in one by one; the limit itself; the title emptied; a
//             section that waives the abstract (OMP: a press, no abstract); two required file types
//   submit    Rules 14, 15, A6, A7, A5, OPS4: the copyright box, the question, both answers, the closing screen's links, who opens it, the
//             Activity Log; a double click; a second tab; "Cancel" in the second tab; the section closed while on "Review"; the
//             acknowledgement off; a manager's own submission
//   disabled  Rule 14a, A34, A35, v13: one leg per disabled account, with and without comments
//   cancel    Rule 16, OPS3: the author on "Details" and on "Review", the closing screen, the old address, the mail; a manager; OPS: the
//             "Delete Incomplete Submissions" way
//   closed    Rule 17: the section restricted, then deactivated, on screen; who reopens; an editor's own submit; OMP: the draft's series
// CASES=<case,…> runs those cases of one part and records facts-<part>-<first case>.
// Every part seeds its own scratch contexts (tag prefix u21v5k4). lib.js beside this file holds the helpers; no other script or file is
// read. Outputs: .reports/U21-stable-3_5_0/ccK4/facts-<part>-<run>-<app>.json and <part>-<case>-<nn>-<name>-<run>-<app>.
// Run on demand, never in CI.
const path = require('path');
const {forEachApp, record, loc, note, idle, sql} = require('../../../probe');
const {kit, T, sleep, flat, rel, waitForEditorReady, RELATION_NONE} = require('./lib.js');

const ALL = ['review', 'gates', 'submit', 'disabled', 'cancel', 'closed'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const CASES = process.env.CASES ? process.env.CASES.split(',') : null;
const POOL = Number(process.env.POOL || 4);
const ROOT = path.resolve(__dirname, '../../../../../../..');
const rootPage = (n) => require(path.join(ROOT, 'shared/playwright/pages', n));
const linePage = (n) => require(path.join(ROOT, 'lines/stable-3_5_0/shared/playwright/pages', n));
const FR = {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']};

forEachApp(async (app) => {
    const K = kit(app);
    const {isOJS, isOMP, isOPS, ED, user} = K;
    const log = (...a) => console.log(`[k4 ${process.env.PROBE_RUN} ${app.name}]`, ...a);
    const GENRE = {ojs: 'Article Text', omp: 'Book Manuscript', ops: 'Preprint Text'}[app.name];
    const GENRE2 = {ojs: 'Research Instrument', omp: 'Glossary', ops: 'Research Instrument'}[app.name];
    const SE = {ojs: 'Section editor', omp: 'Series editor', ops: 'Moderator'}[app.name];

    // One part: name → async (sess, o) => facts, POOL at a time, each in browsers of its own.
    async function part(name, cases) {
        if (!PARTS.includes(name)) return;
        const F = {};
        const file = `facts-${name}${CASES ? `-${CASES[0]}` : ''}`;
        const run = async ([k, f]) => {
            const open = [];
            const sess = async (u, ctx) => { const S = await K.session(u, ctx, `${name}-${k}`); S.n = open.length * 30; open.push(S); return S; };
            const t0 = Date.now(), o = {};
            try { Object.assign(o, await f(sess, o)); } catch (e) {
                o.ERROR = flat(e.stack || e.message, 900);
                log(`${name}.${k} ERROR ${flat(e.message, 300)}`);
                for (const S of open) await S.snap('ERROR').catch(() => {});
            }
            o.browserDialogs = open.flatMap((S) => S.dialogs);
            o.crashes = open.flatMap((S) => S.errors);
            for (const S of open) await S.close().catch(() => {});
            F[k] = o;
            record(file, F);
            log(`${name}.${k} ${Math.round((Date.now() - t0) / 1000)} s`);
        };
        const queue = Object.entries(cases).filter(([k, f]) => f && (!CASES || CASES.includes(k)));
        await Promise.all(Array.from({length: Math.min(POOL, queue.length)}, async (_, i) => { await sleep(i * 1500); while (queue.length) await run(queue.shift()); }));
        record(file, F);
        note(`k4.js ran part ${name}${CASES ? ` (cases ${CASES.join(',')})` : ''} on ${app.name} (${process.env.PROBE_RUN})`);
    }
    const people = (t) => [user(t, 'au', ['author'], 'Ada', 'Author'), user(t, 'mg', ['manager'], 'Mona', 'Manager')];
    const comments = async (p, text) => { // typed on the comments' step, the wizard then on "Review"
        await K.toReviewFrom(p, ED);
        await K.typeRich(p, K.COMMENTS, text);
        if (isOPS) await p.getByRole('radio', {name: RELATION_NONE, exact: true}).check();
        await K.next(p);
    };
    K.toReviewFrom = async (p, label) => { for (let i = 0; i < 8 && (await K.curStep(p)) !== label; i++) { if ((await K.curStep(p)) === 'Details') await K.abstractIfEmpty(p); await K.next(p); } };
    const stored = (id) => sql(app, `SELECT submission_progress, date_submitted, stage_id, status FROM submissions WHERE submission_id = ${id}`).trim();
    const logLines = async (S, id) => {
        const p = S.page;
        await p.goto('about:blank');
        await p.goto(S.url(`/dashboard/editorial?workflowSubmissionId=${id}`)); await idle(p); await sleep(1200);
        await p.getByRole('button', {name: 'Activity Log', exact: true}).first().click();
        await p.locator('[role="dialog"] tr.gridRow').first().waitFor({timeout: T}); await idle(p); await sleep(800);
        const lines = await p.locator('[role="dialog"] tr.gridRow').evaluateAll((rows) => rows.map((tr) => { const c = tr.cloneNode(true); c.querySelectorAll('script, a.show_extras').forEach((e) => e.remove()); return [...c.querySelectorAll('td')].map((d) => d.textContent.replace(/\s+/g, ' ').trim()).join(' | '); }));
        const {id: snap} = await S.snap('activity-log');
        return {snap, lines: lines.filter((l) => !/metadata|Revision|uploaded/.test(l))};
    };
    const participants = async (S, id) => {
        const {ParticipantsPanel} = linePage('StageParticipantsPages.js');
        const panel = new ParticipantsPanel(S.page, S.ctx);
        await panel.goto(id); await idle(S.page); await sleep(800);
        return panel;
    };
    const assign = async (S, id, role, name) => {
        const panel = await participants(S, id);
        const w = await panel.openAssign();
        const offered = await w.roleOptions();
        const label = role instanceof RegExp ? offered.find((x) => role.test(x)) : role;
        await w.chooseRole(label); await w.search(''); await w.choosePerson(name); await w.ok();
        const again = await participants(S, id);
        return {role: label, offered, rows: await again.rowLines()};
    };
    const account = async (S, username, name, action) => { // Settings › Users & Roles: "Disable User" / "Enable User", "OK"
        const {UsersListPage, DisableUserWindow} = rootPage('UsersManagementPages.js');
        const list = new UsersListPage(S.page, S.ctx);
        await list.goto(); await list.search(username);
        await list.chooseAction(list.row(name), `${action} User`);
        const win = new DisableUserWindow(S.page, `${action} ${name}`);
        await win.expectOpen().catch(() => {});
        const title = flat(await S.page.getByRole('dialog').last().innerText().catch(() => null), 200);
        await S.page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click();
        await sleep(2000); await idle(S.page);
        return {window: title, disabled: sql(app, `SELECT disabled FROM users WHERE username = '${username}'`).trim()};
    };
    const tasks = async (S, title) => {
        const {TasksPanel} = linePage('NotificationsPages.js');
        await S.page.goto('about:blank');
        await S.page.goto(S.url('/dashboard/editorial')); await idle(S.page);
        const t = new TasksPanel(S.page);
        await t.open(); await sleep(600);
        await S.snap('tasks');
        return (await t.rowTexts()).filter((x) => x.includes(title));
    };
    const listed = async (S, list, view, title) => {
        const p = S.page;
        await p.goto('about:blank');
        await p.goto(S.url(`/dashboard/${list}?currentViewId=${view}`)); await idle(p); await sleep(1000);
        const {id} = await S.snap(`list-${list}-${view}`);
        return {snap: id, h1: flat(await p.locator('h1').first().innerText().catch(() => null), 80), row: (await p.getByRole('row').filter({hasText: title}).allInnerTexts()).map((x) => flat(x, 200))};
    };
    const workflow = async (S, list, id, menu, name) => {
        const p = S.page;
        await p.goto('about:blank');
        await p.goto(S.url(`/dashboard/${list}?workflowSubmissionId=${id}${menu ? `&workflowMenuKey=${menu}` : ''}`)); await idle(p); await sleep(1500);
        const {id: snap, s} = await S.snap(name);
        const text = flat(s.text && s.text.dialog, 5000) || '';
        const i = text.search(/(Pre-Review )?Discussions\s+Add discussion/);
        return {snap, text: flat(text, 260), discussions: i < 0 ? null : text.slice(i, i + 330)};
    };

    // the check's overlay, the panels and "Submit", every change with its time from now
    const watchCheck = (p) => p.evaluate(() => {
            window.__k4 = []; const t0 = Date.now(); let last;
            window.__k4t = setInterval(() => {
                const e = document.querySelector('.submissionWizard__loadingReview');
                const ps = [...document.querySelectorAll('.submissionWizard__reviewPanel')].filter((x) => x.getClientRects().length);
                const r = e && e.getBoundingClientRect(), q = ps[0] && ps[0].getBoundingClientRect();
                const sb = [...document.querySelectorAll('.submissionWizard__footer button')].find((b) => b.innerText.trim() === 'Submit');
                const now = `Submit ${sb ? (sb.disabled ? 'disabled' : 'enabled') : 'absent'}|${e ? e.innerText.trim() : '-'}|panels ${ps.length}|${r && q ? (r.top < q.bottom && r.bottom > q.top ? 'over the first panel' : `overlay ${Math.round(r.top)}-${Math.round(r.bottom)}, first panel ${Math.round(q.top)}-${Math.round(q.bottom)}`) : ''}`;
                if (now !== last) { last = now; window.__k4.push(`${Date.now() - t0} ms ${now}`); }
            }, 30);
    });

    // ================================================================== review
    await part('review', {
        async one(sess) { return panels(sess, false); },
        async two(sess) { return panels(sess, true); },
        async empty(sess, o) { // begun on screen, "Continue" alone
            const C = await K.newContext('re', {users: people});
            const S = await sess(`${C.t}au`, C.ctx), p = S.page;
            Object.assign(o, {id: (await K.start(S, `Empty ${C.t}`)).id});
            await K.loaded(p);
            for (let i = 0; i < 6 && (await K.curStep(p)) !== 'Review'; i++) await K.next(p);
            o.review = await K.readReview(p); o.state = await K.state(p);
            o.snap = (await S.snap('empty-review', o)).id;
            await loc(p, 'Review: the problems banner', p.locator('.submissionWizard__review_errors'));
            await loc(p, 'Review: a panel', p.locator('.submissionWizard__reviewPanel'));
            // a change on a step after a refusal: the flags are gone once put right
            await p.locator('.submissionWizard__reviewPanel').first().getByRole('button', {name: 'Edit'}).click(); await sleep(800);
            o.onDetails = {step: await K.curStep(p), errors: (await p.locator('.pkpStep:not([hidden]) .pkpFormField__error, .pkpStep:not([hidden]) .pkpFieldError').allInnerTexts()).map((x) => flat(x))};
            await S.snap('empty-details-after', o.onDetails);
            return o;
        },
        async nobody(sess, o) { // the author takes themself off the list
            const C = await K.newContext('rn', {users: people});
            const D = await K.seed(C, 'n', `${C.t}au`);
            const S = await sess(`${C.t}au`, C.ctx), p = S.page;
            await K.openAt(S, D.id, 'Contributors');
            const row = p.locator('.listPanel__item').filter({hasText: 'Ada Author'}).first();
            await row.getByRole('button', {name: 'Delete'}).click(); await sleep(700);
            const d = p.getByRole('dialog').last();
            Object.assign(o, {question: flat(await d.innerText(), 300)});
            await d.getByRole('button', {name: /Delete Contributor|Delete|OK|Yes/}).first().click(); await sleep(1500); await idle(p);
            await K.toReview2(p, 'Review');
            o.review = await K.readReview(p); o.state = await K.state(p);
            await S.snap('nobody-review', o);
            o.submitted = await K.pressSubmit(S, 'nobody');
            return o;
        },
        async unchecked(sess, o) { // the check itself: "Submit" while it runs, on a draft with a missing file; and a check that cannot be sent
            const C = await K.newContext('ru', {users: people});
            const D = await K.seed(C, 'u', `${C.t}au`, isOPS ? {galleys: []} : {files: []});
            const S = await sess(`${C.t}au`, C.ctx), p = S.page;
            await K.openAt(S, D.id, ED); if (isOPS) await p.getByRole('radio', {name: RELATION_NONE, exact: true}).check();
            await K.next(p); await K.backTo(p, ED); // saved, reached
            await watchCheck(p);
            await K.footer(p).getByRole('button', {name: 'Continue', exact: true}).click(); await sleep(4000); await idle(p);
            o.running = await p.evaluate(() => { clearInterval(window.__k4t); return window.__k4; });
            o.checked = await K.state(p);
            await K.backTo(p, ED);
            await p.context().setOffline(true);
            await K.footer(p).getByRole('button', {name: 'Continue', exact: true}).click(); await sleep(4000);
            o.offline = await K.state(p); await S.snap('unchecked-offline', o.offline);
            await p.context().setOffline(false);
            const ok = p.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) await ok.click(); await sleep(1500);
            o.afterOk = await K.state(p); await S.snap('unchecked-after-ok', o.afterOk);
            if (/Submit$/.test(o.afterOk.footer.join('|'))) o.submitted = await K.pressSubmit(S, 'unchecked');
            return o;
        },
        async offline(sess, o) { // a change that cannot be sent, "Review" opened, then the connection back
            const C = await K.newContext('ro', {users: people});
            const D = await K.seed(C, 'o', `${C.t}au`);
            const S = await sess(`${C.t}au`, C.ctx), p = S.page;
            await K.openAt(S, D.id, ED);
            await K.typeRich(p, K.COMMENTS, 'Typed before the connection went.');
            await p.context().setOffline(true);
            await K.footer(p).getByRole('button', {name: 'Continue', exact: true}).click(); await sleep(6000);
            o.offline = await K.state(p); await S.snap('offline-review', o.offline);
            await p.context().setOffline(false);
            for (let i = 0; i < 60; i++) { await sleep(1000); if ((await K.submitButton(p).count()) && (await K.submitButton(p).isEnabled())) break; }
            o.online = await K.state(p); await S.snap('offline-back', o.online);
            return o;
        },
    });
    async function panels(sess, two) {
        const C = await K.newContext(two ? 'r2' : 'r1', {users: people, ...(two ? {context: FR} : {}), ...(isOPS ? {} : {review: {reviewerSuggestionEnabled: true}}), copyrightNotice: '<p>Kone terms.</p>'});
        const D = await K.seed(C, 'p', `${C.t}au`, isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}, {label: 'HTML', file: 'preprint.pdf'}]} : isOMP ? {chapters: [{title: 'Chapter one'}]} : {});
        const S = await sess(`${C.t}au`, C.ctx), p = S.page;
        const o = {id: D.id};
        await K.openAt(S, D.id, isOPS ? ED : 'Reviewer Suggestions');
        if (isOPS) await p.getByRole('radio', {name: RELATION_NONE, exact: true}).check();
        await watchCheck(p);
        await K.footer(p).getByRole('button', {name: 'Continue', exact: true}).click();
        await sleep(3500); await idle(p);
        o.overlay = await p.evaluate(() => { clearInterval(window.__k4t); return window.__k4; });
        o.review = await K.readReview(p); o.state = await K.state(p);
        o.headings = await p.locator('.pkpStep:not([hidden])').locator('h2:visible, h3:visible').allInnerTexts();
        o.rail = await K.rail(p);
        o.snap = (await S.snap('review', o)).id;
        o.edit = [];
        const n = o.review.panels.length;
        for (let i = 0; i < n; i++) {
            const panel = p.locator('.submissionWizard__reviewPanel').nth(i);
            const b = panel.getByRole('button', {name: 'Edit'});
            const e = {panel: o.review.panels[i].name, buttons: await b.count()};
            if (e.buttons) {
                const t0 = Date.now();
                await b.first().click(); await sleep(1200); await idle(p);
                Object.assign(e, {step: await K.curStep(p), url: rel(p.url()).replace(/^.*#/, '#'), scriptErrors: S.errors.filter((x) => x.at >= t0)});
                if (e.step !== 'Review') await K.railTo(p, 'Review');
            }
            o.edit.push(e);
        }
        return o;
    }

    // ================================================================== gates
    const complaints = async (p) => { const r = await K.readReview(p); return {banner: !!r.banner, flagged: r.panels.filter((x) => x.problems.length).map((x) => ({panel: x.name, n: x.problems.length, problems: [...new Set(x.problems)], items: x.items, text: x.text})), submit: r.submit}; };
    const fieldAt = (p, label) => p.locator('.pkpStep:not([hidden]) .pkpFormField').filter({has: p.locator('legend, label, .pkpFormFieldLabel').filter({hasText: new RegExp(`^\\s*${label}`)})}).first();
    async function fill(p, label) {
        const f = fieldAt(p, label);
        const auto = f.locator('.pkpAutosuggest__input');
        if (await auto.count()) { await auto.first().click(); await auto.first().pressSequentially('Kone', {delay: 15}); await sleep(900); await auto.first().press('Enter'); await sleep(500); return 'words'; }
        const ta = f.locator('textarea:visible');
        const frame = f.locator('iframe');
        if (await frame.count()) { const id = (await frame.first().getAttribute('id')).replace(/_ifr$/, ''); await K.typeRich(p, id, 'Kone text.'); return 'rich'; }
        if (await ta.count()) { await ta.first().fill('Kone, A. (2020). A reference.'); return 'area'; }
        await f.locator('input[type="text"]').first().fill('Kone'); return 'text';
    }
    const every = (word) => Object.fromEntries(['keywords', 'subjects', 'disciplines', 'agencies', 'coverage', 'rights', 'source', 'type', 'citations', 'dataAvailability'].map((k) => [k, word]));
    const limited = isOMP ? {} : {sections: [{abbrev: 'ALP', title: 'Alpha', ...(isOPS ? {path: 'alpha'} : {}), wordCount: 5}]};
    await part('gates', {
        async all(sess, o) {
            const C = await K.newContext('ga', {users: people, metadata: every('require'), ...limited});
            const D = await K.seed(C, 'g', `${C.t}au`);
            const S = await sess(`${C.t}au`, C.ctx), p = S.page;
            await K.open(S, D.id);
            await K.typeRich(p, K.ABSTRACT(), 'one two three four five six seven');
            await sleep(400);
            o.counter = flat(await fieldAt(p, 'Abstract').innerText(), 200);
            await K.toReview2(p, 'Review');
            o.first = await complaints(p); await S.snap('all-empty', o.first);
            o.steps = [];
            const put = async (step, label, how) => {
                await K.railTo(p, step); await sleep(400);
                const kind = how ? await how() : await fill(p, label);
                await K.railTo(p, 'Review');
                const c = await complaints(p);
                o.steps.push({filled: label, kind, left: c.flagged.map((x) => `${x.panel}: ${x.n} (${x.problems.join(' / ')})`), submit: c.submit, banner: c.banner});
            };
            await put('Details', 'Abstract', async () => { await K.typeRich(p, K.ABSTRACT(), 'one two three four five'); return 'at the limit'; });
            for (const l of ['Keywords', 'References']) await put('Details', l);
            for (const l of ['Subjects', 'Disciplines', 'Supporting Agencies', 'Coverage', 'Rights', 'Source', 'Type', 'Data Availability Statement']) await put(ED, l);
            o.last = await K.readReview(p); await S.snap('all-filled', o.last);
            return o;
        },
        async title(sess, o) {
            const C = await K.newContext('gt', {users: people});
            const D = await K.seed(C, 't', `${C.t}au`);
            const S = await sess(`${C.t}au`, C.ctx), p = S.page;
            await K.open(S, D.id);
            await K.typeRich(p, K.TITLE(), '');
            const t0 = Date.now();
            await K.toReview2(p, 'Review');
            Object.assign(o, {sent: S.brief(t0), ...(await complaints(p)), header: flat(await p.locator('.submissionWizard__submissionDetails').innerText())});
            await S.snap('title-emptied', o);
            return o;
        },
        async waived(sess, o) { // no abstract: a section that waives it and one that does not; a press
            const sections = isOMP ? undefined : [{abbrev: 'ALP', title: 'Alpha', ...(isOPS ? {path: 'alpha'} : {}), abstractsNotRequired: true}, {abbrev: 'BET', title: 'Beta', ...(isOPS ? {path: 'beta'} : {})}];
            const C = await K.newContext('gw', {users: people, ...(sections ? {sections} : {})});
            const S = await sess(`${C.t}au`, C.ctx), p = S.page;
            for (const section of isOMP ? [null] : ['ALP', 'BET']) {
                const D = await K.seed(C, `w${section || ''}`, `${C.t}au`, section ? {section} : {});
                await K.open(S, D.id);
                const label = flat(await fieldAt(p, 'Abstract').locator('legend, label, .pkpFormFieldLabel').first().innerText().catch(() => null), 80);
                await K.typeRich(p, K.ABSTRACT(), '');
                for (let i = 0; i < 6 && (await K.curStep(p)) !== 'Review'; i++) { if (isOPS && (await K.curStep(p)) === ED) await p.getByRole('radio', {name: RELATION_NONE, exact: true}).check(); await K.next(p); }
                o[section || 'press'] = {label, ...(await complaints(p)), configuration: flat(await p.locator('#submission-configuration').innerText({timeout: 1000}).catch(() => null))};
                await S.snap(`no-abstract-${section || 'press'}`, o[section || 'press']);
            }
            if (isOMP) { // the press's own metadata settings: is there an abstract to require?
                const M = await sess(`${C.t}mg`, C.ctx);
                await M.page.goto(M.url('/management/settings/workflow#submission/metadata')); await idle(M.page); await sleep(1500);
                o.settings = (await M.page.locator('[id="metadata"] fieldset, [id="metadata"] .pkpFormField').allInnerTexts()).map((x) => flat(x, 90));
                await M.snap('press-metadata-settings');
            }
            return o;
        },
        async files(sess, o) { // two required types: none there, one there
            const C = await K.newContext('gf', {users: people, components: {[GENRE]: {required: true}, [GENRE2]: {required: true}}});
            const S = await sess(`${C.t}au`, C.ctx), p = S.page;
            for (const k of ['none', 'one']) {
                const D = await K.seed(C, `f${k}`, `${C.t}au`, k === 'none' ? (isOPS ? {galleys: []} : {files: []}) : {});
                await K.openAt(S, D.id, 'Review');
                o[k] = await complaints(p); await S.snap(`files-${k}`, o[k]);
            }
            return o;
        },
    });

    // ================================================================== submit
    const two = () => ({sections: [{abbrev: 'ALP', title: 'Alpha', ...(isOPS ? {path: 'alpha'} : {})}, {abbrev: 'BET', title: 'Beta', ...(isOPS ? {path: 'beta'} : {})}]});
    await part('submit', {
        async full(sess, o) {
            const C = await K.newContext('sf', {copyrightNotice: '<p>Kone terms.</p>', users: (t) => [...people(t), user(t, 'se', ['sectionEditor'], 'Sena', 'Section'), user(t, 'a2', ['author'], 'Other', 'Author')]});
            const D = await K.seed(C, 's', `${C.t}au`, {title: `Kone & sons ${C.t}`, participants: [{username: `${C.t}se`, role: 'sectionEditor'}]});
            const S = await sess(`${C.t}au`, C.ctx), p = S.page; Object.assign(o, {id: D.id, before: stored(D.id)});
            await K.openAt(S, D.id, 'Review');
            const box = p.getByRole('checkbox', {name: /I agree to the copyright statement/});
            o.unticked = await K.state(p); await S.snap('unticked', o.unticked);
            await box.check(); await sleep(500); o.ticked = (await K.state(p)).footer; await S.snap('ticked');
            // the question answered "Cancel"
            await K.submitButton(p).click(); const d = K.confirmDialog(p); await d.waitFor();
            o.question = flat(await d.innerText()); o.bold = await d.locator('strong, b').allInnerTexts(); o.buttons = (await d.getByRole('button').allInnerTexts()).map((x) => flat(x));
            await S.snap('question', {question: o.question});
            const t0 = Date.now();
            await d.getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(1500);
            o.cancelled = {...(await K.state(p)), sent: S.brief(t0), ticked: await box.isChecked(), stored: stored(D.id)};
            // a visit to another step and back: the box
            await K.backTo(p, ED); await K.next(p); o.boxAfterBack = await box.isChecked();
            // and a reload
            await K.openAt(S, D.id, 'Review'); o.boxAfterReload = await box.isChecked();
            await box.check(); await sleep(500);
            const since = new Date();
            o.submitted = await K.pressSubmit(S, 'full'); o.after = stored(D.id); o.now = new Date().toISOString();
            o.links = (await K.visit(S, S.wizard(D.id), 'address-again')).links;
            o.withStep = (({url, text}) => ({url, text}))(await K.visit(S, S.wizard(D.id, '#details'), 'address-again-step'));
            for (const name of ['Review this submission', 'Create a new submission', 'Return to your dashboard']) {
                await p.goto('about:blank'); await p.goto(S.wizard(D.id)); await idle(p);
                const a = p.locator('main').getByRole('link', {name, exact: true});
                if (!(await a.count())) { o[name] = 'absent'; continue; }
                await a.click(); await p.waitForLoadState('load'); await idle(p); await sleep(1500);
                const {id, s} = await S.snap(`link-${name.split(' ')[0]}`);
                o[name] = {snap: id, url: rel(p.url()), title: await p.title(), window: flat(s.text && s.text.dialog, 160), main: flat(s.text && s.text.main, 120)};
            }
            o.list = await listed(S, 'mySubmissions', 'active', D.title.slice(-20));
            await sleep(3000);
            o.mail = {au: await K.mails(`${C.t}au@mail.test`, since), mg: await K.mails(`${C.t}mg@mail.test`, since)};
            // who else opens the wizard's address of the submitted one
            o.viewers = {};
            for (const k of ['mg', 'se', 'admin', 'a2']) {
                const V = await sess(k === 'admin' ? 'admin' : `${C.t}${k}`, C.ctx);
                const v = await K.visit(V, V.wizard(D.id), `viewer-${k}`);
                o.viewers[k] = {status: v.status, text: v.text, links: v.links, cancel: v.cancel};
                const post = V.page.locator('main').getByRole('link', {name: /post your preprint|Review this submission/});
                if (await post.count()) { await post.first().click(); await V.page.waitForLoadState('load'); await idle(V.page); await sleep(1500); const {s} = await V.snap(`viewer-${k}-link`); o.viewers[k].pressed = {url: rel(V.page.url()), window: flat(s.text && s.text.dialog, 160)}; }
                if (k === 'mg') { o.log = await logLines(V, D.id); }
                if (k === 'mg' || k === 'admin') o.viewers[k].stage = (await workflow(V, 'editorial', D.id, null, `viewer-${k}-workflow`)).text;
            }
            return o;
        },
        async dbl(sess, o) {
            const C = await K.newContext('sd', {users: people}); const D = await K.seed(C, 'd', `${C.t}au`);
            const S = await sess(`${C.t}au`, C.ctx);
            await K.openAt(S, D.id, 'Review');
            const since = new Date();
            Object.assign(o, {submitted: await K.pressSubmit(S, 'dbl', {dbl: true}), stored: stored(D.id)});
            await sleep(3000); o.mail = await K.mails(`${C.t}au@mail.test`, since);
            return o;
        },
        async secondtab(sess, o) { // A6; then "Cancel" in a tab left on the wizard of a submitted submission
            const C = await K.newContext('st', {users: people}); const D = await K.seed(C, 't', `${C.t}au`);
            const S = await sess(`${C.t}au`, C.ctx), p = S.page;
            const p2 = await p.context().newPage(); S.attach(p2);
            const p3 = await p.context().newPage(); S.attach(p3);
            for (const q of [p, p2, p3]) { await q.goto(S.wizard(D.id)); await K.loaded(q); await K.toReview2(q, 'Review'); }
            await p.bringToFront(); o.first = (({complete, sent}) => ({complete, sent}))(await K.pressSubmit(S, 'tab1'));
            const since = new Date();
            const S2 = {...S, page: p2, snap: (n, f) => S.snap(n, f, p2)};
            await p2.bringToFront(); o.before = await K.state(p2); o.second = await K.pressSubmit(S2, 'tab2');
            await K.backTo(p2, ED); await K.next(p2); o.backAndContinue = await K.state(p2); await S.snap('tab2-again', o.backAndContinue, p2);
            await p2.reload(); await idle(p2); o.reloaded = flat(await p2.locator('main').first().innerText(), 200);
            await p3.bringToFront(); const t0 = Date.now();
            await p3.locator('#cancelSubmission').click(); await p3.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500); await idle(p3);
            o.cancelInThird = {...(await K.state(p3)), sent: S.brief(t0), stored: stored(D.id)}; await S.snap('tab3-cancel', o.cancelInThird, p3);
            o.stored = stored(D.id); await sleep(2000); o.mail = await K.mails(`${C.t}au@mail.test`, since);
            return o;
        },
        restricted: isOMP ? null : (sess, o) => shutOnReview(sess, 'restricted', o),
        inactive: isOMP ? null : (sess, o) => shutOnReview(sess, 'inactive', o),
        async ackoff(sess, o) {
            const C = await K.newContext('sa', {users: people, submissionAcknowledgement: 'off'}); const D = await K.seed(C, 'a', `${C.t}au`);
            const S = await sess(`${C.t}au`, C.ctx); await K.openAt(S, D.id, 'Review');
            const since = new Date(); Object.assign(o, {submitted: await K.pressSubmit(S, 'ackoff')});
            await sleep(5000); o.mail = {au: await K.mails(`${C.t}au@mail.test`, since), mg: await K.mails(`${C.t}mg@mail.test`, since)};
            return o;
        },
        async editorial(sess, o) { // "Submit As" an editorial role
            const role = {ojs: 'editor', omp: 'editor', ops: 'manager'}[app.name];
            const C = await K.newContext('se', {users: (t) => [...people(t), user(t, 'ea', [role, 'author'], 'Edna', 'Editor')]});
            const S = await sess(`${C.t}ea`, C.ctx), p = S.page;
            const st = await K.start(S, `Editorial ${C.t}`, {role: /editor|manager/i});
            o.offered = st.radios.filter((r) => r.group === 'userGroupId').map((r) => r.label); await K.loaded(p);
            await K.next(p).catch(() => {}); // "Details" → "Upload Files"
            if (isOPS) await K.addGalley(S, 'PDF'); else await K.uploadFile(p);
            await K.railTo(p, 'Details'); await K.toReview2(p, 'Review');
            o.review = await K.readReview(p); const since = new Date();
            o.submitted = await K.pressSubmit(S, 'editorial');
            await sleep(5000); o.mail = {ea: await K.mails(`${C.t}ea@mail.test`, since), mg: await K.mails(`${C.t}mg@mail.test`, since)};
            return o;
        },
    });
    async function shut(M, how, title, series = false) { // on screen, by the manager
        const {SectionsTab} = rootPage('SectionsPages.js');
        const tab = new SectionsTab(M.page, M.ctx, series ? {tab: 'Series'} : {});
        await tab.goto();
        if (how === 'inactive') { const w = await tab.pressInactive(title); const text = flat(await w.root().innerText(), 300); const r = await tab.confirm(w); return {text, status: r.status()}; }
        const w = await tab.openEdit(title);
        const box = w.form().getByRole('checkbox', {name: /can only be submitted by|Only allow|editors and|allow authors to submit directly/i});
        const label = flat(await box.evaluate((b) => (b.labels[0] || {}).innerText));
        await box.setChecked(how === 'restricted'); const r = await w.save(); await sleep(1500);
        return {label, set: how === 'restricted', status: r.status()};
    }
    async function shutOnReview(sess, how, o) {
        const C = await K.newContext(`x${how[0]}`, {users: people, ...two()}); const D = await K.seed(C, 'x', `${C.t}au`, {section: 'ALP'});
        const S = await sess(`${C.t}au`, C.ctx), M = await sess(`${C.t}mg`, C.ctx);
        await K.openAt(S, D.id, 'Review');
        o.shut = await shut(M, how, 'Alpha');
        o.pressed = await K.pressSubmit(S, how);
        o.stored = stored(D.id);
        o.reloaded = (({status, text, links}) => ({status, text, links}))(await K.visit(S, S.wizard(D.id), `${how}-reloaded`));
        return o;
    }

    // ================================================================== disabled
    // who: the account to disable; role: its role in the "Assign" window; first/last: people assigned before and after it.
    const E = (k, role, given, family) => ({k, role, given, family});
    const legs = {
        control: {x: E('x', 'sectionEditor', 'Xena', 'Subject'), label: SE, disable: false, text: true},
        sectionNo: {x: E('x', 'sectionEditor', 'Xena', 'Subject'), label: SE, text: false},
        sectionYes: {x: E('x', 'sectionEditor', 'Xena', 'Subject'), label: SE, text: true, others: ['sectionEditor', SE]},
        enabledAgain: {x: E('x', 'sectionEditor', 'Xena', 'Subject'), label: SE, text: true, enable: true},
        authorYes: {x: E('x', 'author', 'Xena', 'Subject'), label: 'Author', text: true},
        authorNo: {x: E('x', 'author', 'Xena', 'Subject'), label: 'Author', text: false},
        ...(isOPS ? {
            managerYes: {x: E('x', 'manager', 'Xena', 'Subject'), label: /manager/i, text: true},
            managerNo: {x: E('x', 'manager', 'Xena', 'Subject'), label: /manager/i, text: false},
            managerEnabled: {x: E('x', 'manager', 'Xena', 'Subject'), label: /manager/i, text: true, disable: false},
        } : {
            editorYes: {x: E('x', 'editor', 'Xena', 'Subject'), label: /^(Journal|Press) editor/i, text: true},
            editorNo: {x: E('x', 'editor', 'Xena', 'Subject'), label: /^(Journal|Press) editor/i, text: false},
            fundingYes: {x: E('x', 'funding', 'Xena', 'Subject'), label: /Funding/i, text: true, others: ['funding', /Funding/i]},
            fundingNo: {x: E('x', 'funding', 'Xena', 'Subject'), label: /Funding/i, text: false},
            ...(isOJS ? {guestNo: {x: E('x', 'guestEditor', 'Xena', 'Subject'), label: 'Guest editor', text: false}} : {}),
            ownDraft: {x: E('x', 'editor', 'Xena', 'Subject'), own: true, text: true},
        }),
    };
    const legRun = (L) => async (sess, o) => {
        const C = await K.newContext('d', {copyrightNotice: '<p>Kone terms.</p>', users: (t) => [...people(t), user(t, 'x', [L.x.role], L.x.given, L.x.family),
            ...(L.others ? [user(t, 'f', [L.others[0]], 'Fred', 'First'), user(t, 'l', [L.others[0]], 'Lisa', 'Last')] : [])]});
        Object.assign(o, {leg: {role: L.x.role, comments: L.text}});
        const M = await sess(`${C.t}mg`, C.ctx);
        let D, S;
        if (L.own) { // the editor's own draft, made on screen under the editorial role
            const X = await sess(`${C.t}x`, C.ctx);
            D = {id: (await K.start(X, `Own ${C.t}`)).id, title: `Own ${C.t}`}; await K.loaded(X.page); await K.next(X.page).catch(() => {}); await K.uploadFile(X.page); await sleep(1500);
            S = M;
        } else {
            D = await K.seed(C, 'd', `${C.t}au`);
            o.assigned = [];
            if (L.others) o.assigned.push(await assign(M, D.id, L.others[1], 'Fred First'));
            o.assigned.push(await assign(M, D.id, L.label, 'Xena Subject'));
            if (L.others) o.assigned.push(await assign(M, D.id, L.others[1], 'Lisa Last'));
            S = await sess(`${C.t}au`, C.ctx);
        }
        o.id = D.id;
        if (L.disable !== false) o.disable = await account(M, `${C.t}x`, 'Xena Subject', 'Disable');
        o.panelBefore = await (await participants(M, D.id)).rowLines(); await M.snap('participants-before');
        if (L.enable) o.enable = await account(M, `${C.t}x`, 'Xena Subject', 'Enable');
        const p = S.page;
        await K.open(S, D.id);
        if (L.text) await comments(p, 'A note to the editors.'); else await K.toReview2(p, 'Review');
        await p.getByRole('checkbox', {name: /I agree to the copyright statement/}).check(); await sleep(500);
        o.review = (({footer, banner, flagged}) => ({footer, banner, flagged}))(await K.state(p));
        o.commentsStored = sql(app, `SELECT setting_value FROM submission_settings WHERE submission_id = ${D.id} AND setting_name = 'commentsForTheEditors'`).trim();
        const since = new Date(Date.now() - 1000);
        o.submitted = await K.pressSubmit(S, 'submit');
        if (!o.submitted.complete) {
            const t0 = Date.now();
            await K.backTo(p, ED); await K.next(p); o.backAndContinue = {...(await K.state(p)), sent: S.brief(t0)}; await S.snap('back-continue', o.backAndContinue);
        }
        o.again = (({status, url, text}) => ({status, url, text}))(await K.visit(S, S.wizard(D.id), 'address-again'));
        o.stored = stored(D.id);
        o.lists = {au: L.own ? null : await listed(S, 'mySubmissions', 'active', C.t), active: await listed(M, 'editorial', 'active', C.t), needsEditor: await listed(M, 'editorial', 'needs-editor', C.t)};
        o.workflow = await workflow(M, 'editorial', D.id, isOPS ? 'workflow_5' : 'workflow_1', 'workflow');
        o.panelAfter = await (await participants(M, D.id)).rowLines();
        if (!L.own) o.auWorkflow = await workflow(S, 'mySubmissions', D.id, isOPS ? 'publication_discussions' : null, 'au-workflow');
        o.log = await logLines(M, D.id);
        await sleep(3000);
        o.mail = {};
        for (const k of ['au', 'mg', 'x', ...(L.others ? ['f', 'l'] : [])]) o.mail[k] = await K.mails(`${C.t}${k}@mail.test`, since);
        o.tasks = await tasks(M, C.t);
        if (L.others) for (const k of ['f', 'l']) { const V = await sess(`${C.t}${k}`, C.ctx); o[`tasks_${k}`] = await tasks(V, ''); }
        o.rows = sql(app, `SELECT u.username, n.type, n.level FROM notifications n JOIN users u ON u.user_id = n.user_id WHERE u.username LIKE '${C.t}%' ORDER BY n.notification_id`).trim().split('\n').map((x) => x.replace(C.t, ''));
        return o;
    };
    await part('disabled', Object.fromEntries(Object.entries(legs).map(([k, L]) => [k, legRun(L)])));

    // ================================================================== cancel
    const pressCancel = async (S, answer) => {
        const p = S.page, t0 = Date.now();
        await p.locator('#cancelSubmission').click();
        const d = p.getByRole('dialog').last(); await d.waitFor();
        const o = {question: flat(await d.innerText(), 400)};
        await d.getByRole('button', {name: answer, exact: true}).click(); await sleep(2500); await idle(p);
        return {...o, ...(await K.state(p)), sent: S.brief(t0)};
    };
    await part('cancel', {
        async author(sess, o) {
            const C = await K.newContext('ca', {users: people});
            const S = await sess(`${C.t}au`, C.ctx), p = S.page;
            const since = new Date();
            for (const step of ['Details', 'Review']) {
                const D = await K.seed(C, `c${step}`, `${C.t}au`);
                await K.openAt(S, D.id, step);
                await loc(p, 'wizard footer: "Cancel"', p.locator('#cancelSubmission'));
                const x = {link: await p.locator('#cancelSubmission').evaluate((b) => ({text: b.innerText.trim(), classes: b.className, tag: b.tagName}))};
                x.no = await pressCancel(S, 'Cancel'); await S.snap(`${step}-question-cancelled`, x.no);
                if (step === 'Details') { await K.typeRich(p, K.TITLE(), `${D.title} changed`); }
                x.yes = await pressCancel(S, 'OK'); x.snap = (await S.snap(`${step}-ok`, x.yes)).id;
                x.text = flat(await p.locator('main').first().innerText(), 400); x.stored = stored(D.id);
                if (x.stored) { // it survived
                    await sleep(6000); x.later = await K.state(p);
                    if (step === 'Review') { await K.backTo(p, ED); await K.next(p); x.backAndContinue = await K.state(p); await S.snap('review-back-continue', x.backAndContinue); }
                    x.reopened = (({text}) => flat(text, 150))(await K.visit(S, S.wizard(D.id), `${step}-reopened`));
                } else {
                    for (const name of ['Create a new submission', 'Return to your dashboard']) {
                        await p.goto('about:blank'); await p.goto(S.url('/submission/cancelled')); await idle(p);
                        await p.locator('main').getByRole('link', {name, exact: true}).click(); await p.waitForLoadState('load'); await idle(p); await sleep(1000);
                        x[name] = {url: rel(p.url()), title: await p.title()};
                    }
                    const v = await K.visit(S, S.wizard(D.id), `${step}-gone`); x.gone = {status: v.status, title: v.title, text: v.text, links: v.links, designed: v.designed};
                    const v2 = await K.visit(S, S.url(`/submission/saved?id=${D.id}`), `${step}-gone-saved`); x.goneSaved = {status: v2.status, text: flat(v2.text, 200)};
                }
                x.list = (await listed(S, 'mySubmissions', 'incomplete-submissions', D.title)).row;
                o[step] = x;
            }
            // My Submissions › More Actions › "Delete Incomplete Submissions"
            const {MySubmissionsPage} = linePage('MySubmissionsPage.js');
            const D = await K.seed(C, 'cl', `${C.t}au`, {title: `Listed ${C.t}`});
            const L = new MySubmissionsPage(p, C.ctx); await L.goto(); await idle(p);
            const t0 = Date.now(), b = {};
            await L.enterBulkDeleteSelection();
            await p.getByRole('row').filter({hasText: `Listed ${C.t}`}).getByRole('checkbox').check();
            await S.snap('bulk-selected');
            await L.bulkDeleteButton().click(); const d = p.getByRole('dialog').last(); await d.waitFor(); b.question = flat(await d.innerText(), 400);
            await d.getByRole('button').filter({hasText: /Delete|Yes|OK|Confirm/}).first().click(); await sleep(3000); await idle(p);
            const st = await K.state(p); Object.assign(b, {windows: st.windows, notices: st.notices, sent: S.brief(t0), stored: stored(D.id)}); await S.snap('bulk-after', b);
            o.bulk = b;
            await sleep(3000);
            o.mail = {au: await K.mails(`${C.t}au@mail.test`, since), mg: await K.mails(`${C.t}mg@mail.test`, since)};
            return o;
        },
        async manager(sess, o) {
            const C = await K.newContext('cm', {users: (t) => [...people(t), user(t, 'se', ['sectionEditor'], 'Sena', 'Section')]});
             const since = new Date();
            for (const [k, who] of [['mg', `${C.t}mg`], ['admin', 'admin'], ['se', `${C.t}se`]]) {
                const D = await K.seed(C, `m${k}`, `${C.t}au`, {participants: [{username: `${C.t}se`, role: 'sectionEditor'}]});
                const S = await sess(who, C.ctx); await K.openAt(S, D.id, 'Review');
                const x = {footer: (await K.state(S.page)).footer};
                if (await S.page.locator('#cancelSubmission').count()) { x.yes = await pressCancel(S, 'OK'); x.stored = stored(D.id); }
                await S.snap(`${k}-after`, x);
                o[k] = x;
            }
            await sleep(3000); o.mail = {au: await K.mails(`${C.t}au@mail.test`, since), se: await K.mails(`${C.t}se@mail.test`, since)};
            return o;
        },
    });

    // ================================================================== closed
    const roles = {au: ['author'], mg: ['manager'], se: ['sectionEditor', 'author'], ...(isOPS ? {eb: ['editorialBoardMember', 'author']} : {ed: ['editor'], pe: ['productionEditor'], fu: ['funding', 'author']})};
    await part('closed', {
        async section(sess, o) {
            if (isOMP) return {skipped: 'no section on a press'};
            const C = await K.newContext('cs', {...two(), users: (t) => Object.entries(roles).map(([k, r]) => user(t, k, r, `Given${k}`, 'Person'))});
            const M = await sess(`${C.t}mg`, C.ctx); Object.assign(o, {states: {}});
            const drafts = {};
            for (const k of [...Object.keys(roles), 'admin']) drafts[k] = await K.seed(C, `c${k}`, k === 'admin' ? 'admin' : `${C.t}${k}`, {section: 'ALP'});
            for (const how of ['restricted', 'inactive', 'reopened']) {
                const x = {};
                if (how === 'inactive') x.unrestrict = await shut(M, 'open', 'Alpha');
                x.shut = await shut(M, how === 'reopened' ? 'inactive' : how, 'Alpha');
                for (const k of [...Object.keys(roles), 'admin']) {
                    if (how === 'reopened' && k !== 'au') continue;
                    const V = k === 'mg' ? M : await sess(k === 'admin' ? 'admin' : `${C.t}${k}`, C.ctx);
                    const v = await K.visit(V, V.wizard(drafts[k].id), `${how}-${k}`);
                    const w = {status: v.status, title: v.title, text: flat(v.text, 400), links: v.links.filter((l) => /mailto/.test(l)), wizard: await V.page.locator('.pkpSteps').count()};
                    if (w.wizard) { await K.loaded(V.page); await K.toReview2(V.page, 'Review'); w.review = (({banner, flagged, footer}) => ({banner, flagged, footer}))(await K.state(V.page)); await V.snap(`${how}-${k}-review`, w); }
                    x[k] = w;
                    if (k === 'mg') { const a = await K.visit(V, V.wizard(drafts.au.id), `${how}-mg-opens-au`); x.mgOpensAuthors = {status: a.status, text: flat(a.text, 200)}; }
                }
                o.states[how] = x; log(`closed.section ${how} done`);
            }
            return o;
        },
        async ownSubmit(sess, o) { // a manager and a Section Editor submit their own draft in a section (a press: a series) open to editors only
            const seriesOnly = isOMP ? {series: [{path: 'alpha', title: 'Alpha series'}, {path: 'beta', title: 'Beta series'}]} : two();
            const C = await K.newContext('co', {...seriesOnly, users: (t) => [user(t, 'mg', ['manager'], 'Mona', 'Manager'), user(t, 'se', ['sectionEditor', 'author'], 'Sena', 'Section')]});
            const D = {};
            for (const k of ['mg', 'se']) {
                D[k] = await K.seed(C, `o${k}`, `${C.t}${k}`, isOMP ? {} : {section: 'ALP'});
                if (isOMP) { const V = await sess(`${C.t}${k}`, C.ctx); await K.openAt(V, D[k].id, ED); const r = V.page.getByRole('radio', {name: 'Alpha series', exact: true}); if (await r.count()) await r.check(); else await V.page.locator('select[name="seriesId"], select[id*="seriesId"]').first().selectOption({label: 'Alpha series'}); await sleep(300); await K.next(V.page); }
            }
            const M = await sess(`${C.t}mg`, C.ctx);
            o.shut = await shut(M, 'restricted', isOMP ? 'Alpha series' : 'Alpha', isOMP);
            for (const k of ['mg', 'se']) {
                const V = await sess(`${C.t}${k}`, C.ctx), x = o[k] = {};
                const v = await K.visit(V, V.wizard(D[k].id), `own-${k}`); x.text = flat(v.text, 200);
                if (!(await V.page.locator('.pkpSteps').count())) continue;
                await K.openAt(V, D[k].id, 'Review');
                x.submitted = await K.pressSubmit(V, `own-${k}`); x.stored = stored(D[k].id);
            }
            return o;
        },
        async series(sess, o) { // OMP: the draft's series, chosen on "For the Editors", closed afterwards
            if (!isOMP) return {skipped: 'a press only'};
            
            for (const how of ['restricted', 'inactive']) {
                const C = await K.newContext(`cr${how[0]}`, {series: [{path: 'alpha', title: 'Alpha series'}, {path: 'beta', title: 'Beta series'}], users: (t) => [...people(t), user(t, 'ed', ['editor'], 'Edna', 'Editor')]});
                const S = await sess(`${C.t}au`, C.ctx), M = await sess(`${C.t}mg`, C.ctx), p = S.page, x = {};
                const D = await K.seed(C, 'r', `${C.t}au`), N = await K.seed(C, 'n', `${C.t}au`), Q = await K.seed(C, 'q', `${C.t}au`), ME = await K.seed(C, 'm', `${C.t}ed`);
                const pick = async (P, id) => { await K.openAt(P, id, ED); const r = P.page.getByRole('radio', {name: 'Alpha series', exact: true}); if (await r.count()) await r.check(); else await P.page.locator('select[name="seriesId"], select[id*="seriesId"]').first().selectOption({label: 'Alpha series'}); await sleep(300); await K.next(P.page); };
                await pick(S, D.id); x.review = await K.readReview(p); await S.snap(`${how}-series-review`, x.review);
                await pick(S, Q.id); // left on "Review"
                x.shut = await shut(M, how, 'Alpha series', true);
                x.pressed = await K.pressSubmit(S, `${how}-series`); x.pressedStored = stored(Q.id);
                const v = await K.visit(S, S.wizard(D.id), `${how}-series-reopened`); x.reopened = {status: v.status, title: v.title, text: flat(v.text, 400), links: v.links};
                await K.openAt(S, N.id, ED); x.offeredAfter = flat(await p.locator('.pkpStep:not([hidden]) .pkpFormField').filter({hasText: 'Series'}).first().innerText(), 300); await S.snap(`${how}-series-offered`);
                const V = await sess(`${C.t}mg`, C.ctx); const a = await K.visit(V, V.wizard(D.id), `${how}-series-mg`); x.manager = {status: a.status, text: flat(a.text, 300)};
                void ME; o[how] = x;
            }
            return o;
        },
    });
});
