// PART=zone of check.js: the site's `time_zone` at UTC, west of it (America/Vancouver) and east of it
// (Pacific/Auckland), each a server of its own on the fleet's database with a copy of its config.
//   dates  "Add Reviewer" (a listed reviewer, "Create New Reviewer", "Enroll Existing User") and "Resend Review
//          Request": the two proposed dates against the site's day plus the weeks set (3 and 5); one reviewer added, then
//          the row, "Edit", the stored dates, the request email and the reviewer's step 1.      (OJS, OMP)
//   lists  one file per hour of one day (the stored change time set by SQL to 00:30 … 23:30 site time, the upload five days earlier at the same hours) in the
//          older lists: "Files To Be Reviewed" of "Add Reviewer" and "Edit", the reviewer's "Review Files" on
//          steps 1 and 3, "Dependent Files" of "Edit a file" (OPS and OJS: of a galley's "Edit" window), and as
//          the control the workflow's own list ("Date uploaded"); a file uploaded there and then by the
//          reviewer ("Reviewer Files") on each server.
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const {launch, signIn, idle, tag, sql, outDir, loc} = require('../../../probe');
const {phpServerCommand, phpServerEnv, phpServerStatus} = require('../../../php-server.js');
const L = require('./lib.js');

const ZONES = [['utc', 'UTC'], ['west', 'America/Vancouver'], ['east', 'Pacific/Auckland'], ['near', 'America/Sao_Paulo']];
// `near` (UTC-3) only by ZONES=near: run it between 03:00 and 24:00 UTC, when the day there is UTC's own.
const WANTED = (process.env.ZONES || 'utc,west,east').split(',');
const BASE = {ojs: 17801, omp: 17811, ops: 17821};
const HOURS = ['00:30', '09:00', '12:30', '16:30', '17:30', '23:30'];
// Vancouver is UTC-7 all year since 2026: its files turn a day late at 17:00, not 16:00.
const DAY = '2026-12-10', UPLOADED = '2026-12-05'; // changed on, uploaded on: the two lists date a file by different ones
const dayIn = (zone, plus = 0) => {
    const [y, m, d] = new Intl.DateTimeFormat('en-CA', {timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date()).split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d + plus)).toISOString().slice(0, 10);
};
const clockIn = (zone) => new Intl.DateTimeFormat('en-CA', {timeZone: zone, dateStyle: 'short', timeStyle: 'short', hour12: false}).format(new Date());

async function startServer(app, key, zone, port) {
    if ((await phpServerStatus(port)) !== null) throw new Error(`port ${port} is taken`);
    const configFile = path.join(outDir(), `config-${key}-${process.env.PROBE_RUN || 'r0'}-${app.name}.inc.php`);
    let text = fs.readFileSync(app.configFile, 'utf8');
    text = text.replace(/^time_zone\s*=.*$/m, `time_zone = "${zone}"`).replace(/^base_url\s*=.*$/m, `base_url = "http://127.0.0.1:${port}"`);
    fs.writeFileSync(configFile, text);
    const logFile = path.join(outDir(), `server-${port}.log`);
    const child = spawn('sh', ['-c', phpServerCommand({appRoot: app.root, port, logFile})], {
        cwd: app.root, detached: true, stdio: 'ignore', env: {...process.env, ...phpServerEnv({configFile, testApiKey: app.testApiKey})}});
    for (let i = 0; i < 60 && (await phpServerStatus(port)) === null; i++) await L.sleep(500);
    const baseURL = `http://127.0.0.1:${port}`;
    return {
        zone, key,
        bag: {...app, port, baseURL, configFile, url: (p) => `${baseURL}${p}`},
        stop: () => { try { process.kill(-child.pid, 'SIGTERM'); } catch (e) { /* gone */ } fs.rmSync(configFile, {force: true}); },
    };
}

/** The rows of a legacy grid, one line each. */
const gridRows = (grid) => grid.locator('tr.gridRow').evaluateAll((trs) => trs.map((tr) => tr.innerText.replace(/\s+/g, ' ').trim()));

module.exports = async function zone(app) {
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp';
    const R = L.recorder(app, 'zone');
    const P = require('../../../../../apps/ojs/playwright/pages/ReviewStagePages.js');
    const F = require('../../../pages/SubmissionFilesPages.js');
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js');
    const {GalleyManager} = require('../../../pages/GalleysPages.js');
    const t = tag('i23i2z');
    const u = {mgr: `mgr${t}`, se: `se${t}`, au: `au${t}`, rd: `rd${t}`, ra: `ra${t}`, en: `en${t}`};
    const spare = {utc: ['Uma', 'Utc'], west: ['Wes', 'West'], east: ['Eve', 'East'], near: ['Nia', 'Near']};
    const rv = ['externalReviewer'];
    const ctx = await app.api.createContext({tag: t, context: {name: `I2 zone ${t}`}, ...(isOPS ? {} : {review: {numWeeksPerResponse: 3, numWeeksPerReview: 5}}), users: [
        {username: u.mgr, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'},
        {username: u.au, roles: ['author'], givenName: 'Aura', familyName: 'Author'},
        ...(isOPS ? [] : [
            {username: u.se, roles: ['sectionEditor'], givenName: 'Sena', familyName: 'Sectioned'},
            {username: u.rd, roles: rv, givenName: 'Dora', familyName: 'Declined'},
            {username: u.ra, roles: rv, givenName: 'Alma', familyName: 'Accepted'},
            {username: u.en, roles: ['reader'], givenName: 'Enid', familyName: 'Enrollable'},
            ...Object.entries(spare).map(([k, [givenName, familyName]]) => ({username: `${k}${t}`, roles: rv, givenName, familyName})),
        ]),
    ]});
    // The seed dates each role in UTC: on the server west of it the role would start hours from now.
    sql(app, `update user_user_groups set date_start = now() - interval '2 days' where user_id in (select user_id from users where username like '%${t}')`);
    const filesOf = (sid) => sql(app, `select submission_file_id from submission_files where submission_id = ${Number(sid)} order by 1`).split('\n').filter(Boolean);
    const stamp = (id, name, at) => {
        if (name) sql(app, `update submission_file_settings set setting_value = '${name}' where setting_name = 'name' and submission_file_id = ${Number(id)}`);
        sql(app, `update submission_files set updated_at = '${at}', created_at = '${at.replace(DAY, UPLOADED)}' where submission_file_id = ${Number(id)}`);
    };
    let review = null, html = null, galley = null;
    if (!isOPS) {
        review = await app.api.createSubmission({tag: `${t}r`, context: ctx.path, submitter: u.au, submitted: true, title: `I2 zone review ${t}`, participants: [{username: u.se, role: 'sectionEditor'}], decisions: ['sendExternalReview'],
            reviewRounds: [{files: HOURS.map(() => ({file: 'article.pdf'})), reviewers: [{username: u.rd, status: 'declined'}, {username: u.ra, status: 'accepted'}]}]});
        filesOf(review.submissionId).forEach((id, i) => stamp(id, `at-${HOURS[i].replace(':', '')}.pdf`, `${DAY} ${HOURS[i]}:00`));
        html = await app.api.createSubmission({tag: `${t}h`, context: ctx.path, submitter: u.au, submitted: true, title: `I2 zone html ${t}`, files: [{file: 'article.html'}]});
    }
    if (!isOMP) galley = await app.api.createSubmission({tag: `${t}g`, context: ctx.path, submitter: u.au, submitted: true, title: `I2 zone galley ${t}`,
        decisions: isOPS ? [] : ['skipExternalReview', 'sendToProduction'], galleys: [{label: 'HTML', locale: 'en', file: isOPS ? 'preprint.html' : 'article.html'}]});
    R.facts.seed = {context: ctx.path, review: review && review.submissionId, html: html && html.submissionId, galley: galley && galley.submissionId, storedAt: `${DAY} ${HOURS.join(', ')} site time`};

    const dates = (win) => win.evaluate((d) => Object.fromEntries(['responseDueDate', 'reviewDueDate'].map((n) => {
        const box = [...d.querySelectorAll(`input.datepicker[id^="${n}"]`)].pop(), alt = [...d.querySelectorAll(`input[type="hidden"][name="${n}"]`)].pop();
        return [n, {shown: box && box.value, sent: alt && alt.value}];
    })));

    for (const [i, [key, zone]] of ZONES.entries()) {
        if (!WANTED.includes(key)) continue;
        let S = null, session = null;
        try {
            S = await startServer(app, key, zone, BASE[app.name] + i);
            session = await launch(S.bag);
            const {page} = session;
            const step = (name, fn) => R.step(`${key} ${name}`, fn);
            const lab = {appContext: app.appContext, labels: isOPS ? {publicationGroup: 'Preprint'} : {}};
            const frame = new WorkflowPage(page, ctx.path, lab);
            await signIn(page, u.mgr);
            R.facts[`${key} clock`] = {zone, now: clockIn(zone), utc: clockIn('UTC'), today: dayIn(zone), plus3weeks: dayIn(zone, 21), plus5weeks: dayIn(zone, 35)};
            if (!isOPS) {
                const wf = async () => { await page.goto('about:blank'); await frame.gotoEditorial(review.submissionId); await page.locator('[data-cy="reviewer-manager"]').waitFor({timeout: L.T}); await idle(page); };
                const row = (name) => page.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: name}).first();
                const filesGrid = (win) => win.locator('#limitReviewFilesGrid');
                const who = spare[key], name = who.join(' ');
                await wf();
                await step('workflow list, the control', async () => {
                    const list = new F.FileList(page, frame, 'Files for Review');
                    await list.rows().first().waitFor({timeout: L.T});
                    return {snap: (await R.snap(page, `${key}-workflow`)).file, rows: (await list.rows().allInnerTexts()).map((x) => L.flat(x))};
                });
                await step('Add Reviewer › Create New Reviewer', async () => {
                    const win = await P.openAddReviewerModal(page);
                    await win.getByRole('link', {name: 'Create New Reviewer', exact: true}).or(win.getByRole('button', {name: 'Create New Reviewer', exact: true})).first().click();
                    const w = P.legacyModal(page, 'createReviewerForm');
                    await w.locator('input.datepicker').first().waitFor({timeout: L.T}); await idle(page);
                    return {snap: (await R.snap(page, `${key}-create`)).file, ...(await dates(w.locator('form#createReviewerForm')))};
                });
                await wf();
                await step('Add Reviewer › Enroll Existing User', async () => {
                    const win = await P.openAddReviewerModal(page);
                    await win.getByRole('link', {name: 'Enroll Existing User', exact: true}).or(win.getByRole('button', {name: 'Enroll Existing User', exact: true})).first().click();
                    const w = P.legacyModal(page, 'enrollExistingReviewerForm');
                    await w.locator('input.datepicker').first().waitFor({timeout: L.T}); await idle(page);
                    return {snap: (await R.snap(page, `${key}-enroll`)).file, ...(await dates(w.locator('form#enrollExistingReviewerForm')))};
                });
                await wf();
                await step('Resend Review Request', async () => {
                    await P.clickRowAction(page, row('Dora Declined'), 'Resend Review Request');
                    const w = P.legacyModal(page, 'resendRequestReviewerForm');
                    await w.locator('input.datepicker').first().waitFor({timeout: L.T}); await idle(page);
                    return {snap: (await R.snap(page, `${key}-resend`)).file, ...(await dates(w.locator('form#resendRequestReviewerForm')))};
                });
                await wf();
                await step('Add Reviewer', async () => {
                    const win = await P.openAddReviewerModal(page);
                    await P.selectReviewer(page, win, name);
                    const proposed = await dates(win);
                    const more = win.locator('#filesAccordian h3, .ui-accordion-header, a:has-text("Files To Be Reviewed"), h3:has-text("Files To Be Reviewed")').first();
                    await more.click().catch(() => {});
                    await idle(page);
                    const list = await gridRows(filesGrid(win));
                    const snap = (await R.snap(page, `${key}-add`)).file;
                    const since = new Date();
                    await win.getByRole('button', {name: 'Add Reviewer', exact: true}).last().click();
                    await win.waitFor({state: 'hidden', timeout: L.T});
                    await idle(page);
                    const m = await app.mail.find({to: `${key}${t}@mail.test`, since, timeoutMs: L.T}).catch(() => null);
                    const text = m ? (await app.mail.fullMessage(m.ID)).Text : '';
                    return {snap, proposed, 'Files To Be Reviewed': list, emailDates: [...text.matchAll(/\d{4}-\d{2}-\d{2}/g)].map((x) => x[0]),
                        stored: sql(app, `select r.date_assigned, r.date_response_due, r.date_due from review_assignments r join users u on u.user_id = r.reviewer_id where r.submission_id = ${Number(review.submissionId)} and u.username = '${key}${t}'`)};
                });
                await wf();
                await step('the row, then Edit', async () => {
                    const rowText = L.flat(await row(name).innerText());
                    const w = await P.openEditReview(page, row(name));
                    await idle(page);
                    const out = {row: rowText, ...(await dates(w.locator('form#editReviewForm')))};
                    out['Files To Be Reviewed'] = await gridRows(filesGrid(w));
                    out.snap = (await R.snap(page, `${key}-edit`)).file;
                    return out;
                });
                // ---- "Dependent Files" of "Edit a file"
                await step('Edit a file › Dependent Files', async () => {
                    await page.goto('about:blank');
                    await frame.gotoEditorial(html.submissionId);
                    const list = new F.FileList(page, frame, 'Submission Files');
                    await list.choose(list.row('article.html'), 'Update File Details');
                    const ed = new F.EditFileWindow(page);
                    await ed.expectOpen();
                    return dependents(page, ed.dialog(), html.submissionId, key);
                });
                // ---- the same dates for the assigned Section Editor
                await signIn(page, u.se);
                await step('Section Editor, Add Reviewer › Create New Reviewer', async () => {
                    await wf();
                    const win = await P.openAddReviewerModal(page);
                    await win.getByText('Create New Reviewer', {exact: true}).first().click();
                    const w = P.legacyModal(page, 'createReviewerForm');
                    await w.locator('input.datepicker').first().waitFor({timeout: L.T}); await idle(page);
                    return {snap: (await R.snap(page, `${key}-se-create`)).file, ...(await dates(w.locator('form#createReviewerForm')))};
                });
                // ---- the reviewer
                await signIn(page, `${key}${t}`);
                await step('the new reviewer, step 1', async () => {
                    const w = new ReviewWizardPage(page, ctx.path);
                    await w.goto(review.submissionId); await w.expectReviewFilesSettled(1); await idle(page);
                    const s = await R.snap(page, `${key}-reviewer-step1`);
                    return {snap: s.file, boxes: await page.locator('input[id^="dateNotified"], input[id^="responseDue"], input[id^="dateDue"]').evaluateAll((els) => els.filter((e) => e.type !== 'hidden').map((e) => `${e.id.replace(/-.*/, '')} ${e.value}`)),
                        'Review Files': await gridRows(w.reviewFilesGrid(1))};
                });
                await signIn(page, u.ra);
                await step('the accepted reviewer, step 3', async () => {
                    const w = new ReviewWizardPage(page, ctx.path);
                    await w.goto(review.submissionId); await w.expectStep(1).catch(() => {});
                    if (await w.saveAndContinueButton.isVisible().catch(() => false)) { await w.saveAndContinueButton.click(); await w.expectStep(2); await w.continueToStep3(); }
                    await w.expectReviewFilesSettled(3); await w.expectReviewerFilesSettled(); await idle(page);
                    await w.uploadReviewerFile(`now-${key}.txt`);
                    const s = await R.snap(page, `${key}-reviewer-step3`);
                    return {snap: s.file, 'Review Files': await gridRows(w.reviewFilesGrid(3)), 'Reviewer Files': await gridRows(w.reviewerFilesGrid)};
                });
                await signIn(page, u.mgr);
            }
            if (!isOMP) await step("a galley's Edit window › Dependent Files", async () => {
                const gm = new GalleyManager(page, frame);
                await gm.open(galley.submissionId, galley.publicationId);
                const win = await gm.openEdit('HTML');
                return dependents(page, win.dialog(), galley.submissionId, `${key}-galley`);
            });
        } catch (e) {
            R.facts.errors.push({step: key, error: L.flat(e.message, 500)});
            console.log(`[zone ${app.name}] ${key}: ERROR ${L.flat(e.message, 500)}`);
        } finally {
            if (session) await session.close().catch(() => {});
            if (S) S.stop();
            R.save();
        }
    }

    /** On the first server: two dependent files uploaded in the window, stamped 00:30 and 23:30; each server uploads one more, dated now. */
    async function dependents(page, dialog, submissionId, label) {
        const grid = dialog.locator('[id^="component-grid-files-dependent"]').first();
        await grid.waitFor({timeout: L.T});
        await idle(page);
        const upload = async (name) => {
            await grid.getByRole('link', {name: 'Upload File', exact: true}).click();
            const wiz = new F.UploadWizard(page, 'Upload a Dependent File');
            await wiz.expectOpen();
            await wiz.uploadOne({component: 'Image', file: {name, mimeType: 'image/png', buffer: fs.readFileSync(path.join(app.suiteDir, 'fixtures', 'files', 'figure.png'))}, name});
            await grid.getByText(name).first().waitFor({timeout: L.T});
            await idle(page);
        };
        const have = await gridRows(grid);
        if (!have.some((r) => /early/.test(r))) {
            await upload('early.png'); await upload('late.png');
            const ids = filesOf(submissionId).slice(-2);
            stamp(ids[0], null, `${DAY} 00:30:00`); stamp(ids[1], null, `${DAY} 23:30:00`);
        }
        await upload(`now-${label}.png`); // the grid redraws with every row's date
        const s = await R.snap(page, `${label}-dependent`);
        await loc(page, '"Dependent Files" grid', grid);
        return {snap: s.file, rows: await gridRows(grid)};
    }
};
