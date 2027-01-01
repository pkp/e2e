// The walk of docs/issues/U34-A16-decision-error-though-recorded-disabled-author.md (U34 A16): an editor has a decision
// page open when a manager disables the account of the person its email goes to; "Record Decision" shows a mail error
// though the decision is recorded. On PKP's default test dataset (harness.md "Dataset fleets"), OJS, OMP and OPS.
// The kit builds nothing. Helpers: ./lib.js. Records facts, asserts nothing.
//
// MODE=steps (default)  the report's Steps, then the way out the page leaves (on fixed code: the refusal, then
//                       "Skip this email" or the reviewer taken off "To", and the decision recorded)
// MODE=removed          OJS: the only Author taken off "Participants" instead of disabled, with the page open
// MODE=cancel           OJS: "Cancel Review Round" with a reviewer on "To" disabled while the page is open
// MODE=skipped          OJS: "Notify Authors" skipped, then a refusal about "Notify Reviewers": an emptied "Subject:",
//                       then a reviewer disabled: the page the message shows on
// MODE=fee              OJS, a publication fee on, "Accept and Skip Review": PART=a the only Author disabled with the
//                       page open, PART=b one of two disabled before it opens, PART=c the only one disabled before
// MODE=nb               the neighbour, runs alone: one of two assigned Authors disabled with the page open, then (OJS,
//                       OMP) a decision that emails the author and the reviewers with every account enabled
//
// Reset before each:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):  MODE=steps PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/decision-error-though-recorded-disabled-author/walk.js
// Run (3.5):   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front, with the 3.5 fleet's feature.
// Facts: .reports/<feature>/<id>/facts-<mode>[-<run>]-<app>.json
const {forEachApp, launch, signIn, screen, shot, record, serverLog, sql} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'steps', part = process.env.PART; // PART: one part of MODE=steps (decline, other, reviewer) or of MODE=fee (a, b, c)
const CASES = {
    ojs: {
        decline: {id: 4, title: 'Computer Skill Requirements', author: 'Craig Montgomerie', box: ['cmontgomerie', 'mirvine']},
        other: {id: 8, title: 'Traditions and Trends', label: 'Send for Review', author: 'Elinor Ostrom', box: ['eostrom', 'fvanlaerhoven']},
        reviewer: {id: 10, title: 'Condensing Water Availability', name: 'Adela Gallego', box: ['jnovak', 'amccrae', 'agallego']},
        removed: {id: 11, title: 'Learning Sustainable Design', author: 'Karim Al-Khafaji', box: ['kalkhafaji', 'mmorse']},
        nb: {id: 14, title: 'Towards Designing an Intercultural Curriculum', second: 'Carlo Corino', box: ['pdaniel', 'ccorino']},
        cancel: {id: 12, title: 'Sodium butyrate improves', name: 'Paul Hudson', box: ['lchristopher', 'jjanssen', 'phudson']},
        fee: {
            a: {id: 8, title: 'Traditions and Trends', author: 'Elinor Ostrom', box: ['eostrom', 'fvanlaerhoven']},
            b: {id: 14, title: 'Towards Designing an Intercultural Curriculum', second: 'Carlo Corino', box: ['pdaniel', 'ccorino']},
            c: {id: 16, title: 'Influence of long-term nutrition', author: 'Rosanna Rossi', box: ['rrossi']},
        },
    },
    omp: {
        decline: {id: 3, title: 'The Political Economy of Workplace Injury', author: 'Bob Barnetson', box: ['bbarnetson']},
        other: {id: 10, title: 'Lost Tracks', label: 'Send to External Review', author: 'Jennifer Brower', box: ['jbrower']},
        reviewer: {id: 16, title: "A Designer's Log", name: 'Adela Gallego', box: ['mpower', 'agallego']},
        nb: {id: 3, title: 'The Political Economy of Workplace Injury', second: 'Arthur Clark', box: ['bbarnetson', 'aclark']},
    },
    ops: {
        decline: {id: 1, title: 'The influence of lactation', author: 'Carlo Corino', box: ['ccorino']},
        other: {id: 4, title: 'Genetic transformation', label: 'Revert Decline', menu: 'Production', author: 'Diaga Diouf', box: ['ddiouf']},
        nb: {id: 1, title: 'The influence of lactation', second: 'Catherine Kwantes', box: ['ccorino', 'ckwantes']},
    },
};

forEachApp(async (app) => {
    const c = CASES[app.name];
    const o = {app: app.name, line: app.line || 'main', mode: MODE};
    const E = await launch(app), M = await launch(app); // the editor's browser and the manager's
    const page = E.page;
    for (const p of [E.page, M.page]) p.on('dialog', (d) => d.accept().catch(() => {}));
    const log = serverLog(app);
    let n = 0;
    const step = async (key, fn, on = page) => {
        const from = log.mark();
        try { o[key] = await fn(); } catch (e) { o[key] = {threw: L.flat(e.message, 500)}; }
        const id = `${MODE}-${String(++n).padStart(2, '0')}-${key}`;
        record(id, await screen(on).catch((e) => ({url: on.url(), error: L.flat(e.message)})));
        await shot(on, id, {viewport: true}).catch(() => {});
        const lines = log.since(from).filter((x) => /exception|fatal|\[5\d\d\]/i.test(x)).map((x) => L.flat(x, 330)).slice(0, 5);
        if (lines.length) o[`${key}-serverLog`] = lines;
        record(`facts-${MODE}`, o);
        console.log(`[${app.name} ${o.line} ${MODE}] ${key}: ${JSON.stringify(o[key]).slice(0, 1800)}${lines.length ? `\n    log: ${lines[0]}` : ''}`);
        return o[key];
    };
    // what the database holds: the decisions of the submission, its stage and status, its review files
    const stored = (id) => ({
        decisions: sql(app, `select decision, stage_id, date_decided from edit_decisions where submission_id = ${id} order by edit_decision_id`).split('\n'),
        submission: sql(app, `select stage_id, status from submissions where submission_id = ${id}`),
        reviewFiles: sql(app, `select count(*) from submission_files where submission_id = ${id} and file_stage = 4`),
    });
    const after = (key, s, since) => step(`${key}-after`, async () => {
        const workflow = await L.openWorkflow(page, app, s.id);
        return {workflow, history: (await L.history(page)).slice(0, 6), mail: await L.mails(app, s.box, since, s.title), ...stored(s.id)};
    });
    // "Record Decision" twice with an "OK" between; on a refusal shown on the page: its "View", then `wayOut`
    const twice = async (key, wayOut) => {
        const first = await step(`${key}-record`, () => L.recordDecision(page));
        if (first.threw) return;
        if (first.window && first.status >= 400) {
            await step(`${key}-ok`, () => L.okError(page));
            await step(`${key}-again`, () => L.recordDecision(page));
        } else if (first.status === 400) {
            o[`${key}-storedAtRefusal`] = stored((key === 'reviewer' ? c.reviewer : c[key] || c.decline).id);
            await step(`${key}-view`, async () => { await page.locator('.decision__error button').first().click(); await L.sleep(500); return L.stepState(page); });
            await step(`${key}-wayout`, wayOut);
            await step(`${key}-again`, () => L.recordDecision(page));
        }
    };
    const skip = async () => {
        await L.button(page, 'Skip this email').click();
        await L.sleep(500);
        return L.stepState(page);
    };
    const open = async (key, s, label) => { await step(`${key}-before`, async () => ({workflow: await L.openWorkflow(page, app, s.id, s.menu), ...stored(s.id)})); await step(`${key}-page`, () => L.openDecision(page, label)); };
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        await signIn(M.page, 'rvaca', {contextPath: app.contextPath});

        if (MODE === 'steps') {
            let since = new Date();
            if (!part || part === 'decline') {
                await open('decline', c.decline, 'Decline Submission');
                await step('decline-disable', () => L.disableUser(M.page, app, c.decline.author), M.page);
                await twice('decline', skip);
                await after('decline', c.decline, since);
            }

            if (!part || part === 'other') {
                since = new Date();
                await open('other', c.other, c.other.label);
                await step('other-disable', () => L.disableUser(M.page, app, c.other.author), M.page);
                if (app.name !== 'ops') await step('other-continue', () => L.press(page, 'Continue'));
                await twice('other', skip);
                await after('other', c.other, since);
                if (app.name === 'ojs' && o['other-after'].reviewFiles === '0') {
                    await step('other-files', async () => { await L.openWorkflow(page, app, c.other.id); return {...(await L.selectFiles(page)), ...stored(c.other.id)}; });
                }
            }

            if (c.reviewer && (!part || part === 'reviewer')) {
                since = new Date();
                await open('reviewer', c.reviewer, 'Decline Submission');
                await step('reviewer-continue', () => L.press(page, 'Continue'));
                await step('reviewer-disable', () => L.disableUser(M.page, app, c.reviewer.name), M.page);
                await twice('reviewer', async () => {
                    if (app.name === 'omp') return skip(); // the only reviewer on "To"
                    await page.getByRole('button', {name: `Remove ${c.reviewer.name}`}).first().click();
                    await L.sleep(500);
                    return L.stepState(page);
                });
                await after('reviewer', c.reviewer, since);
            }
        }

        if (MODE === 'removed' && c.removed) {
            const since = new Date();
            await open('removed', c.removed, 'Decline Submission');
            await step('removed-remove', async () => { await L.openWorkflow(M.page, app, c.removed.id); return L.removeParticipant(M.page, c.removed.author); }, M.page);
            await twice('removed', skip);
            await after('removed', c.removed, since);
        }

        if (MODE === 'cancel' && c.cancel) {
            const since = new Date(), s = c.cancel;
            const round = () => ({rounds: sql(app, `select review_round_id, stage_id, round, status from review_rounds where submission_id = ${s.id}`), assignments: sql(app, `select review_id, reviewer_id, cancelled, date_notified from review_assignments where submission_id = ${s.id} order by review_id`).split('\n')});
            o['cancel-roundBefore'] = round();
            await open('cancel', s, 'Cancel Review Round');
            await step('cancel-continue', () => L.press(page, 'Continue'));
            await step('cancel-disable', () => L.disableUser(M.page, app, s.name), M.page);
            await step('cancel-record', () => L.recordDecision(page));
            if (o['cancel-record'].window && o['cancel-record'].status >= 400) {
                await step('cancel-ok', () => L.okError(page));
                await step('cancel-again', () => L.recordDecision(page));
            }
            await after('cancel', s, since);
            o['cancel-roundAfter'] = round();
            await step('cancel-review', () => L.openWorkflow(page, app, s.id, 'Review'));
            await step('cancel-submission', () => L.openWorkflow(page, app, s.id, 'Submission'));
            await step('cancel-send', async () => {
                const first = await L.openDecision(page, 'Send for Review');
                return {first, second: await L.press(page, 'Continue'), recorded: await L.recordDecision(page), workflow: await L.openWorkflow(page, app, s.id), ...round()};
            });
        }

        if (MODE === 'skipped' && app.name === 'ojs') {
            const since = new Date(), s = c.reviewer;
            await open('skipped', s, 'Decline Submission');
            await step('skipped-skip', skip);
            const subject = page.locator('main').getByRole('textbox', {name: 'Subject:', exact: true}).last();
            const text = await subject.inputValue();
            await step('skipped-subject', async () => { await subject.fill(''); return L.recordDecision(page); });
            await step('skipped-subject-view', async () => { await page.locator('.decision__error button').first().click(); await L.sleep(500); return L.stepState(page); });
            await step('skipped-return', async () => { const out = await L.press(page, 'Continue').catch(() => L.stepState(page)); await subject.fill(text); return out; });
            await step('skipped-disable', () => L.disableUser(M.page, app, s.name), M.page);
            await step('skipped-record', () => L.recordDecision(page));
            await step('skipped-view', async () => { await page.locator('.decision__error button').first().click({timeout: 5000}); await L.sleep(500); return L.stepState(page); });
            await after('skipped', s, since);
        }

        if (MODE === 'fee' && c.fee) {
            await step('fee-setup', () => L.setUpFee(page, app, 50));
            for (const [k, s] of Object.entries(c.fee).filter(([x]) => !part || part === x)) {
                const key = `fee-${k}`, since = new Date();
                if (s.second) await step(`${key}-assign`, async () => { await L.openWorkflow(page, app, s.id); return L.assign(page, 'Author', s.second); });
                if (k !== 'a') await step(`${key}-disable`, () => L.disableUser(M.page, app, s.second || s.author), M.page);
                await open(key, s, 'Accept and Skip Review');
                await step(`${key}-next`, () => L.press(page, 'Continue'));
                if (k === 'a') await step(`${key}-disable`, () => L.disableUser(M.page, app, s.author), M.page);
                if (k !== 'c') await step(`${key}-next2`, () => L.press(page, 'Continue'));
                await step(`${key}-record`, () => L.recordDecision(page));
                if (o[`${key}-record`].status === 400) {
                    await step(`${key}-view`, async () => { await page.locator('.decision__error button').first().click(); await L.sleep(500); return L.stepState(page); });
                    await step(`${key}-wayout`, skip);
                    await step(`${key}-again`, () => L.recordDecision(page));
                } else if (o[`${key}-record`].status >= 400) {
                    await step(`${key}-ok`, () => L.okError(page));
                    await step(`${key}-again`, () => L.recordDecision(page));
                }
                await after(key, s, since);
                o[`${key}-copyedit`] = sql(app, `select file_stage, count(*) from submission_files where submission_id = ${s.id} group by 1 order by 1`);
                o[`${key}-tasks`] = sql(app, `select u.username, n.level from notifications n join users u using (user_id) where n.type = 16777256 and n.assoc_id in (select queued_payment_id from queued_payments) order by n.notification_id`);
            }
        }

        if (MODE === 'nb') {
            let since = new Date();
            await step('nb-assign', async () => { await L.openWorkflow(page, app, c.nb.id); return L.assign(page, 'Author', c.nb.second); });
            await open('nb', c.nb, 'Decline Submission');
            await step('nb-disable', () => L.disableUser(M.page, app, c.nb.second), M.page);
            await step('nb-record', () => L.recordDecision(page));
            await after('nb', c.nb, since);
            if (c.reviewer) {
                since = new Date();
                await open('nbr', c.reviewer, 'Decline Submission');
                await step('nbr-continue', () => L.press(page, 'Continue'));
                await step('nbr-record', () => L.recordDecision(page));
                await after('nbr', c.reviewer, since);
            }
        }
    } finally {
        record(`facts-${MODE}`, o);
        await E.close();
        await M.close();
    }
});
