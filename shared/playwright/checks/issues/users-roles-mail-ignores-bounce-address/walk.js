// Issue report on pkp/pkp-lib#13753: mail sent from Settings › Users & Roles ("Notify" and a person's
// "Email") does not use the journal's "Bounce Address". Takes the report's Steps on PKP's default test
// dataset (a dataset fleet, harness.md "Dataset fleets"); the kit builds nothing.
//
// Precondition every mode sets, as an administrator would: `allow_envelope_sender = On` in [email] of
// the install's configuration file.
// Default mode, the Steps (OJS, OMP, OPS): bulk email allowed, "Bounce Address" saved, "Notify" to the
//   editors' role, "Email" to one user, and, as the control, "Notify" on a submission's participant;
//   then each mail's Return-Path.
// `rec` (OJS, OMP): `minoue`, who may only recommend, presses "Change decision", then "Recommend Accept"; that mail's Return-Path.
// `nb` (the fix's neighbours; runs alone on a fresh dataset): the two Users & Roles mails with
//   a) no "Bounce Address" saved, the text holding {$contextName}; b) the address saved and the site's own
//   sender forced (force_default_envelope_sender); c) the address saved and allow_envelope_sender off;
//   d) "Notify" with the address saved, its job run from the command line instead of by a page request;
//   e) (the fault again) the address saved and the site's default sender set but not forced.
//
// Reset first:  npm run fleet-prep -- --feature <f> --dataset <n> --reset
// Run:          PROBE_FEATURE=<f> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/users-roles-mail-ignores-bounce-address/walk.js [rec|nb]
//               (3.5: PKP_E2E_LINE=stable-3_5_0 in front)
// Facts: .reports/<feature>/<id>/bounce-<mode>-<app>.json
const {forEachApp, launch, signIn, signOut, screen, shot, record, serverLog, sql, drainJobs} = require('../../../probe');
const L = require('./lib');

const MODE = ['rec', 'nb'].find((m) => process.argv.includes(m)) || 'steps';
const BOUNCE = 'bounces@mailinator.com';
const SITE = 'site-sender@mailinator.com';

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet only (fleet-prep --dataset)');
    if (MODE === 'rec' && !L.WORDS[app.name].rec) return;
    const facts = {app: app.name, line: app.line || 'main', dataset: app.dataset, mode: MODE, steps: {}};
    const fact = (k, v) => {
        facts.steps[k] = v;
        console.log(`[bounce] ${app.name} ${k}: ${JSON.stringify(v)}`);
    };
    const step = async (k, fn) => {
        try {
            fact(k, await fn());
        } catch (e) {
            fact(k, {error: L.flat(e.message, 600)});
        }
        record(`bounce-${MODE}-${k}`, await screen(page).catch((e) => ({error: e.message})));
        await shot(page, `bounce-${MODE}-${k}`).catch(() => {});
    };
    const log = serverLog(app);
    const mark = log.mark();
    const stamp = `${app.name} ${facts.line === 'main' ? 'main' : '3.5'} lt31h ${Date.now().toString(36)}`;
    const address = 'dbuskins@mailinator.com';
    const {page, close} = await launch(app);

    /** The two Users & Roles sends and their mails. */
    const usersAndRoles = async (key, body) => {
        const since = new Date();
        const meeting = `Editorial meeting ${key} ${stamp}`;
        const account = `Your account ${key} ${stamp}`;
        await step(`${key}-notify`, () => L.bulkNotify(page, app, {subject: meeting, body}));
        await step(`${key}-email`, () => L.emailUser(page, app, {address, subject: account, body}));
        await step(`${key}-mails-notify`, () => L.mails(app, page, {subject: meeting, since, want: 3}));
        await step(`${key}-mails-email`, () => L.mails(app, page, {subject: account, since}));
    };

    try {
        L.setConfigValue(app, 'email', 'allow_envelope_sender', 'On');
        fact('contact', sql(app, `SELECT setting_value FROM ${app.contextTables.settings} WHERE setting_name = 'contactEmail'`));
        if (MODE !== 'rec') {
            await signIn(page, 'admin');
            await step('1-bulk-emails', () => L.allowBulkEmail(page, app));
            await signOut(page);
        }
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        if (MODE === 'nb') {
            await step('a-bounce', () => L.bounceAddress(page, app, null));
            await usersAndRoles('a', 'The editors of {$contextName} meet on Friday.');
        }
        await step('2-bounce', () => L.bounceAddress(page, app, BOUNCE));
        if (MODE === 'steps') {
            await usersAndRoles('s', 'The editors meet on Friday.');
            const since = new Date();
            const text = `Please look at this submission ${stamp}`;
            await step('5-control', () => L.notifyParticipant(page, app, {person: 'David Buskins', text}));
            await step('5-mails-control', async () => {
                // This window has no subject box: the mail is found by its text.
                const m = await app.mail.find({to: address, contains: text, since, timeoutMs: 30000});
                return L.mails(app, page, {subject: m.Subject, contains: text, since});
            });
        }
        if (MODE === 'nb') {
            // The queued job run by the job tool, as a server's cron or worker does, not by a page request.
            L.setConfigValue(app, 'queues', 'job_runner', 'Off');
            const since = new Date();
            const subject = `Editorial meeting d ${stamp}`;
            await step('d-notify', () => L.bulkNotify(page, app, {subject, body: 'The editors meet on Friday.'}));
            await step('d-before-jobs', () => L.mails(app, page, {subject, since, timeoutMs: 0}));
            await drainJobs(app);
            await step('d-mails-notify', () => L.mails(app, page, {subject, since, want: 3, timeoutMs: 10000}));
            L.setConfigValue(app, 'queues', 'job_runner', 'On');
            L.setConfigValue(app, 'email', 'default_envelope_sender', SITE);
            await usersAndRoles('e', 'The editors meet on Friday.');
            L.setConfigValue(app, 'email', 'force_default_envelope_sender', 'On');
            await usersAndRoles('b', 'The editors meet on Friday.');
            L.setConfigValue(app, 'email', 'default_envelope_sender', null);
            L.setConfigValue(app, 'email', 'force_default_envelope_sender', null);
            L.setConfigValue(app, 'email', 'allow_envelope_sender', null);
            await usersAndRoles('c', 'The editors meet on Friday.');
        }
        if (MODE === 'rec') {
            await signOut(page);
            await signIn(page, 'minoue', {contextPath: app.contextPath});
            const since = new Date();
            const subject = `Recommendation ${stamp}`;
            await step('r-recommend', () => L.recommend(page, app, subject));
            await step('r-mails', () => L.mails(app, page, {subject, since}));
        }
    } catch (e) {
        fact('error', L.flat(e.stack, 1200));
    } finally {
        fact('server-log', log.since(mark));
        record(`bounce-${MODE}`, facts);
        L.setConfigValue(app, 'email', 'allow_envelope_sender', null);
        await close();
    }
});
