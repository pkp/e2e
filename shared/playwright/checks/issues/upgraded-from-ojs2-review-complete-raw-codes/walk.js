// The steps after the upgrade of docs/issues/pkp-lib-13211-upgraded-from-ojs2-review-complete-raw-codes.md, on the install
// old.sh and carry.js made (journal `lr0101d`, its users' passwords their usernames):
//   review    the author submits; the editor, whom the journal assigns by itself, sends the submission for review and adds the reviewer;
//             the reviewer submits the review; the email the editor gets
//   template  the editor's way to the template: the "Review Complete" email as Settings › Workflow › "Emails" shows it
//   wayround  the template written again there with the codes that work, saved; then `review` once more
//   custom    the template saved there as the journal's own copy, still with the two old codes (for the fix's trial on 3.5)
//   MODE=digest  the neighbour of the fix, no screen: a digest of the stored templates, REVIEW_COMPLETE's apart from the
//             others', to compare an upgrade with the fix and one without
//   MODE=nb   on the default dataset (the fleet reset first): `jjanssen` submits the review of submission 12 (OMP: 17, whose
//             editor `dbarnes` assigns first); the email a new install's text gives (the control, and alternative.diff's neighbour)
//             OLD=sql  old-text.sql run first: the report's shortcut; has-fault.sql's rows are printed
//             OLD=own  the two old codes typed into the template by `dbarnes` first: a journal's or press's own copy
//             STEP=<config file>  then the fix's upgrade step run on it
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs <this file>      (PART=review,template narrows)
//   (3.5: PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 and the line's feature in front.)
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {forEachApp, launch, signIn, signOut, screen, shot, record, sql} = require('../../../probe');
const L = require('./lib.js');

const PARTS = (process.env.PART || 'review,template').split(',');
const RECOMMENDATION = 'Accept Submission';

const OWN_COPY = 'To {$editorialContactName}: {$reviewerName} recommends {$recommendation}.';
const file = (name) => fs.readFileSync(path.join(__dirname, name), 'utf8');

const NB = {ojs: {id: 12}, omp: {id: 17, assign: {role: 'Series editor', person: 'David Buskins'}}};

async function neighbour(app) {
    const c = NB[app.name];
    const {page, close} = await launch(app);
    page.on('dialog', (d) => d.accept().catch(() => {}));
    try {
        if (process.env.OLD === 'sql') sql(app, file('old-text.sql'));
        if (process.env.OLD === 'own') {
            await signIn(page, 'dbarnes', {contextPath: app.contextPath});
            await L.openTemplate(page, app);
            await L.writeTemplate(page, OWN_COPY);
            await signOut(page).catch(() => {});
        }
        const fault = sql(app, file('has-fault.sql'));
        if (process.env.STEP) execFileSync('php', ['bin/run-migration.php', app.root, 'PKP\\migration\\upgrade\\v3_5_0\\I13211_ReviewCompleteOldTemplate'], {env: {...process.env, PKP_CONFIG_FILE: path.resolve(process.env.STEP)}});
        if (c.assign) {
            await signIn(page, 'dbarnes', {contextPath: app.contextPath});
            await L.openWorkflow(page, app, c.id);
            await L.assign(page, c.assign);
            await signOut(page).catch(() => {});
        }
        await signIn(page, 'jjanssen', {contextPath: app.contextPath});
        const since = Date.now() - 1000;
        const out = await L.review(page, app, c.id, RECOMMENDATION);
        out.hasFault = {before: fault, now: sql(app, file('has-fault.sql'))};
        out.mail = await L.letters(page, app, 'dbuskins@mailinator.com', 'Julie Janssen', since);
        record('neighbour', out);
        console.log(`[${app.name}] neighbour`, JSON.stringify(out, null, 1));
    } finally {
        await close();
    }
}

function digest(app) {
    const of = (where) => ({
        defaults: sql(app, `select count(*), md5(string_agg(email_key || locale || subject || body, '#' order by email_key, locale)) from email_templates_default_data where email_key ${where} 'REVIEW_COMPLETE'`),
        own: sql(app, `select count(*), md5(coalesce(string_agg(email_id || s.locale || setting_name || setting_value, '#' order by email_id, s.locale, setting_name), '')) from email_templates_settings s join email_templates t using (email_id) where t.email_key ${where} 'REVIEW_COMPLETE'`),
    });
    const out = {app: app.name, others: of('<>'), reviewComplete: of('=')};
    record('digest', out);
    console.log(`[${app.name}] digest`, JSON.stringify(out));
}

forEachApp(async (bag) => {
    if (process.env.MODE === 'digest') return digest(bag);
    if (process.env.MODE === 'nb') return neighbour(bag);
    const app = Object.create(bag, {contextPath: {value: 'lr0101d'}});
    const facts = {app: app.name, line: app.line || 'main'};
    const {page, close} = await launch(app);
    page.on('dialog', (d) => d.accept().catch(() => {}));
    const as = async (who) => {
        await signOut(page).catch(() => {});
        await signIn(page, L.WHO[who], {password: L.WHO[who], contextPath: app.contextPath});
    };
    const part = async (name, fn) => {
        try {
            facts[name] = await fn();
        } catch (e) {
            facts[name] = {failed: String(e.stack || e).split('\n').slice(0, 5).join(' | ')};
            record(`${name}-failed`, await screen(page).catch(() => ({url: page.url()})));
            await shot(page, `${name}-failed`).catch(() => {});
        }
        console.log(`[${app.name}]`, name, JSON.stringify(facts[name], null, 1));
    };
    const round = async (title) => {
        const out = {title};
        await as('author');
        out.id = await L.submit(page, app, title);
        await as('editor');
        await L.openWorkflow(page, app, out.id);
        out.decision = await L.sendForReview(page);
        await L.openWorkflow(page, app, out.id);
        out.request = await L.addReviewer(page, 'Rita Reviewer');
        await as('reviewer');
        const since = Date.now() - 1000;
        Object.assign(out, await L.review(page, app, out.id, RECOMMENDATION));
        record('review-submitted', await screen(page));
        await shot(page, 'review-submitted');
        out.mail = await L.letters(page, app, `${L.WHO.editor}@mailinator.com`, 'Rita Reviewer', since);
        return out;
    };
    try {
        if (PARTS.includes('review')) await part('review', () => round(`Old codes ${process.env.PROBE_RUN || 'r0'} ${Date.now() % 100000}`));
        if (PARTS.includes('template')) {
            await part('template', async () => {
                await as('editor');
                await L.openTemplate(page, app);
                record('template', await screen(page));
                await shot(page, 'template');
                return L.readTemplate(page);
            });
        }
        if (PARTS.includes('custom')) {
            await part('custom', async () => {
                await as('editor');
                await L.openTemplate(page, app);
                return {status: await L.writeTemplate(page, OWN_COPY)};
            });
        }
        if (PARTS.includes('wayround')) {
            await part('wayround', async () => {
                await as('editor');
                await L.openTemplate(page, app);
                const status = await L.writeTemplate(page, 'Dear {$recipientName}, {$reviewerName} reviewed "{$submissionTitle}" and recommends: {$reviewRecommendation}.');
                return {status, ...(await round(`New codes ${process.env.PROBE_RUN || 'r0'} ${Date.now() % 100000}`))};
            });
        }
    } finally {
        record('facts', facts);
        await close();
    }
});
