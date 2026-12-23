// Issue report docs/issues/pkp-lib-10579-review-emails-dates-day-early-east-of-utc.md (pkp/pkp-lib#10579):
// on an install whose time zone is east of UTC, the emails to a reviewer name each due date a day early.
// Takes the report's Steps on PKP's default test dataset, on OJS and OMP, with `time_zone` in the install's
// config set to ZONE (default Europe/Paris) for the length of the walk and put back at the end:
//   request:  dbarnes adds Aisla McCrae as a reviewer, her email is read, then her own page of the request
//   reminder: Julie Janssen's "Response Due Date" moved to a past day in "Edit" (a reminder is offered only
//             on an overdue row), her email about the change, then the row's "Send Reminder" and its email
// WALK_MODE=neighbour is the fix trial's neighbour check, alone: a request sent under UTC and one under
// America/Vancouver (zones where the email is right today), and the "Send Reminder" window of a request
// that holds no review due date (set by SQL; the column is nullable), which must keep "{$reviewDueDate}".
// Reset first: npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run: PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs,omp shared/playwright/checks/issues/review-emails-dates-day-early-east-of-utc/walk.js
const {forEachApp, launch, signIn, signOut, record, sql} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.WALK_MODE || 'steps';
const ZONE = process.env.ZONE || 'Europe/Paris';

forEachApp(async (app) => {
    const c = L.CASES[app.name];
    if (!c) return; // a preprint server has no review
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    const facts = {app: app.name, line: app.line || 'main', mode: MODE};
    const step = async (key, fn) => {
        try {
            facts[key] = await fn();
        } catch (e) {
            facts[key] = {error: L.flat(e.message, 400)};
        }
        console.log(`[fact] ${app.name} ${key}: ${JSON.stringify(facts[key], (k, v) => (k === 'text' ? undefined : v))}`);
    };
    const zoneAtStart = L.readZone(app);
    const {page, close} = await launch(app);
    try {
        if (MODE === 'neighbour') {
            for (const [zone, who] of [['UTC', c.nb.first], ['America/Vancouver', c.nb.second]]) {
                L.writeZone(app, zone);
                await signIn(page, 'dbarnes');
                const since = new Date();
                await step(`${zone} add`, () => L.addReviewer(page, app, c.nb.id, who));
                await step(`${zone} email`, () => L.mail(app, who, since, 'review'));
                await step(`${zone} stored`, () => L.stored(app, c.nb.id, who));
                await signOut(page);
            }
            L.writeZone(app, ZONE);
            await signIn(page, 'dbarnes');
            sql(app, `update review_assignments set date_due = null, date_response_due = current_date - 3 where submission_id = ${c.id} and reviewer_id = (select user_id from users where username = '${c.remind.user}')`);
            await step('no due date: stored', () => L.stored(app, c.id, c.remind));
            await step('no due date: reminder window', () => L.reminderWindow(page, app, c.id, c.remind, {send: false, label: 'nb-no-due-date'}));
        } else {
            L.writeZone(app, ZONE);
            facts.zone = L.readZone(app);
            await signIn(page, 'dbarnes');
            let since = new Date();
            await step('add', () => L.addReviewer(page, app, c.addOn, c.add, 's3-add-window'));
            await step('request email', () => L.mail(app, c.add, since, 'review'));
            await step('request stored', () => L.stored(app, c.addOn, c.add));
            await signOut(page);
            await signIn(page, c.add.user);
            await step('reviewer page', () => L.reviewerPage(page, app, c.addOn, 's5-reviewer-page'));
            await signOut(page);
            await signIn(page, 'dbarnes');
            since = new Date();
            await step('edit', () => L.editWindow(page, app, c.id, c.remind, L.day(-3), 's6-edit-window'));
            await step('edit email', () => L.mail(app, c.remind, since, 'changed'));
            await step('edit stored', () => L.stored(app, c.id, c.remind));
            since = new Date();
            await step('reminder window', () => L.reminderWindow(page, app, c.id, c.remind, {send: true, label: 's7-reminder-window'}));
            await step('reminder email', () => L.mail(app, c.remind, since, 'reminder'));
        }
    } finally {
        L.writeZone(app, zoneAtStart);
        record(`facts-${MODE}`, facts);
        await close();
    }
});
