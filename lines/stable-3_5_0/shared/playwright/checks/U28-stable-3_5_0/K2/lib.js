// U28 "Reviewer's review" on stable-3_5_0, claim check chunk K2: helpers of k2.js (the entry script,
// which says how to run it). Bookkeeping, one browser per account, scratch journals and presses, and the
// reads the parts share: the wizard's step 1, a window's content, the editor's row, a file link's answer.
const fs = require('fs');
const path = require('path');
const {launch, signIn, screen, shot, record, idle, settled, tag} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../../../..');
const PAGES = path.join(REPO, 'lines/stable-3_5_0/shared/playwright/pages');
const {ReviewWizardPage, ReviewerAssignmentsPage} = require(path.join(PAGES, 'ReviewerPages.js'));
const {ReviewSettingsPage} = require(path.join(PAGES, 'ReviewSettingsPages.js'));
const P = require(path.join(REPO, 'lines/stable-3_5_0/apps/ojs/playwright/pages/ReviewStagePages.js'));
const {waitForLegacyFormSettled} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/support/legacy.js'));

const flat = (s, n = 1500) => String(s === null || s === undefined ? s : s).replace(/\s*\n+\s*/g, ' | ').replace(/[ \t]+/g, ' ').slice(0, n);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const state = {part: '', facts: {}};

/** One fact of the part: printed, and kept in `<part>-facts`. */
function fact(key, value) {
    state.facts[key] = value;
    console.log(`FACT ${state.part}.${key} = ${typeof value === 'string' ? value : JSON.stringify(value)}`);
}
/** A stretch whose failure is recorded and does not end the part. */
async function sect(name, fn) {
    const t0 = Date.now();
    try { await fn(); } catch (e) { fact(`${name} FAILED`, flat(String(e && e.message), 700)); }
    console.log(`  (${name}: ${Math.round((Date.now() - t0) / 1000)} s)`);
}
async function part(name, fn) {
    state.part = name; state.facts = {};
    console.log(`\n== part ${name}`);
    try { await fn(); } catch (e) { fact('PART FAILED', flat(String((e && e.stack) || e), 900)); }
    await closeActors();
    record(`${name}-facts`, state.facts);
}
async function snap(page, name) {
    const s = await screen(page);
    record(`${state.part}-${name}`, s);
    await shot(page, `${state.part}-${name}`).catch(() => {});
    return s;
}

const actors = [];
/** A browser signed in as `user` (null: signed out) through the journal's own login page. */
async function actor(app, user, ctx, opts = {}) {
    const b = await launch(app, opts.launch || {});
    const dialogs = [];
    // Every browser question is recorded; `answers` is accept unless a stretch sets it.
    const a = {...b, user, ctx, app, dialogs, answer: 'accept', W: new ReviewWizardPage(b.page, ctx, {privateBoxLabel: app.name === 'omp' ? 'For editor only' : 'For editor'}), L: new ReviewerAssignmentsPage(b.page, ctx)};
    b.page.on('dialog', async (d) => {
        dialogs.push({type: d.type(), message: d.message()});
        await (a.answer === 'accept' ? d.accept() : d.dismiss()).catch(() => {});
    });
    if (user) { await signIn(b.page, user, {contextPath: ctx}); await idle(b.page); }
    actors.push(a);
    return a;
}
async function closeActor(a) { const i = actors.indexOf(a); if (i >= 0) actors.splice(i, 1); await a.close().catch(() => {}); }
async function closeActors() { while (actors.length) await actors.pop().close().catch(() => {}); }

/** The accounts of a scratch journal or press: key → [given, family, role, extra]. */
const PEOPLE = {
    mgr: ['Mona', 'Manager', 'manager'], ed: ['Edda', 'Editor', 'editor'],
    se: ['Sena', 'Section', 'sectionEditor'], se2: ['Sven', 'Second', 'sectionEditor'],
    dis: ['Dina', 'Disabled', 'sectionEditor', {disabled: true}],
    fund: ['Fay', 'Funding', 'funding'], fund2: ['Fred', 'Funding', 'funding'], cop: ['Cora', 'Copy', 'copyeditor'],
    au: ['Avery', 'Author', 'author'], au2: ['Blake', 'Author', 'author'], rd: ['Rosa', 'Reader', 'reader'],
    rv0: ['Zoe', 'Unasked', 'externalReviewer'], rv1: ['Rhea', 'Revone', 'externalReviewer'],
    rv2: ['Robin', 'Revtwo', 'externalReviewer'], rv3: ['Rudy', 'Revthree', 'externalReviewer'],
    rv4: ['Ruth', 'Revfour', 'externalReviewer'], ge: ['Gina', 'Guest', 'guestEditor', {only: 'ojs'}],
    irv: ['Ines', 'Internal', 'internalReviewer', {only: 'omp'}], sm: ['Sam', 'Subscription', 'subscriptionManager', {only: 'ojs'}],
};
async function journal(app, prefix, extra = {}, keys = Object.keys(PEOPLE)) {
    const J = tag(`u28sk2${prefix}`);
    const u = {}; const n = {}; const users = [];
    for (const k of keys) {
        const [g, f, role, x = {}] = PEOPLE[k];
        if (x.only && x.only !== app.name) continue;
        u[k] = `${J}${k}`; n[k] = `${g} ${f}`;
        users.push({username: u[k], givenName: g, familyName: f, roles: [role], ...(x.disabled ? {disabled: true} : {})});
    }
    const {context, ...rest} = extra;
    const ctx = await app.api.createContext({
        tag: J, context: {contactName: 'Carla Contact', contactEmail: `${J}contact@mail.test`, ...(context || {})}, users, ...rest,
    });
    fact('context', {path: J, id: ctx.contextId});
    return {J, id: ctx.contextId, u, n, contact: `${J}contact@mail.test`};
}
/** A submission in external review (OMP `internal: true`: Internal Review). */
async function seed(app, j, key, {reviewers = [], files, participants = [], internal = false, rounds, ...rest} = {}) {
    const isOMP = app.name === 'omp';
    const send = isOMP ? (internal ? 'sendInternalReview' : 'skipInternalReview') : 'sendExternalReview';
    const stage = isOMP ? {stage: internal ? 'internal' : 'external'} : {};
    const t = `${j.J}${key}`;
    const rr = rounds || [{reviewers, ...(files ? {files} : {})}];
    const r = await app.api.createSubmission({
        tag: t, context: j.J, submitter: j.u.au, title: `Study ${key.toUpperCase()} ${t}`, submitted: true, decisions: [send],
        reviewRounds: rr.map((x) => ({...stage, ...x})), participants, ...rest,
    });
    return {key, id: r.submissionId, tag: t, title: `Study ${key.toUpperCase()} ${t}`, assignments: r.reviewAssignments, rounds: r.reviewRounds};
}

// ---------------------------------------------------------------------------------------------------
// The reviewer's wizard.
const tabsOf = (page) => page.getByRole('tab').evaluateAll((els) => els.map((e) =>
    `${e.textContent.trim()}${e.getAttribute('aria-selected') === 'true' ? ' [selected]' : ''}${e.getAttribute('aria-disabled') === 'true' ? ' [disabled]' : ''}`));
/** Step 1 read as data once its panel and its file list are in. */
async function readStep1(a, label) {
    const {page, W} = a;
    await W.expectOpen(); await W.expectStep(1); await idle(page);
    if (await page.locator('#reviewFilesStep1').count()) await W.expectReviewFilesSettled(1).catch(() => {});
    await snap(page, label);
    const d = await page.locator('#reviewStep1Form').evaluate((f) => {
        const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const t = (e) => (e.innerText || e.value || '').trim().replace(/\s+/g, ' ');
        return {
            text: f.innerText,
            links: [...f.querySelectorAll('a')].filter(vis).map(t).filter(Boolean),
            buttons: [...f.querySelectorAll('button')].filter(vis).map(t).filter(Boolean),
            readonly: [...f.querySelectorAll('input[type=text]')].filter(vis).map((i) => ({name: i.name, value: i.value, readonly: i.readOnly, label: i.labels && i.labels[0] && i.labels[0].innerText.trim()})),
            radios: [...f.querySelectorAll('input[type=radio]')].map((i) => ({value: i.value, checked: i.checked, disabled: i.disabled, label: i.labels && i.labels[0] && i.labels[0].innerText.trim()})),
            consent: [...f.querySelectorAll('input[name=privacyConsent]')].map((i) => ({checked: i.checked, required: i.required, label: i.labels && i.labels[0] && i.labels[0].innerText.trim()})),
            files: [...f.querySelectorAll('#reviewFilesStep1 tbody tr')].filter(vis).map(t),
            filesBlock: !!f.querySelector('#reviewFilesStep1'),
            statementShown: [...f.querySelectorAll('iframe[id^="reviewerCompetingInterests"]')].some(vis),
        };
    });
    d.text = flat(d.text, 3000); d.tabs = await tabsOf(page); d.url = page.url(); d.heading = flat(await page.locator('h1').first().innerText());
    record(`${state.part}-${label}-data`, d);
    return d;
}
/** The window on top read as data. */
const topWindow = (page) => page.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0;
    const t = (e) => (e.innerText || e.textContent || '').trim().replace(/\s+/g, ' ');
    const d = [...document.querySelectorAll('[role=dialog]')].filter(vis).pop();
    if (!d) return null;
    return {
        headings: [...d.querySelectorAll('h1,h2,h3,h4')].filter(vis).map((h) => `${h.tagName.toLowerCase()}:${t(h)}`),
        tables: d.querySelectorAll('table').length,
        rows: [...d.querySelectorAll('table tr')].filter(vis).map((r) => [...r.querySelectorAll('th,td')].map(t)),
        buttons: [...d.querySelectorAll('button')].filter(vis).map((b) => t(b) || b.getAttribute('aria-label')),
        links: [...d.querySelectorAll('a')].filter(vis).map(t),
        inputs: [...d.querySelectorAll('input,textarea,select')].filter(vis).length,
        text: d.innerText.replace(/\s*\n+\s*/g, ' | '),
    };
});
/** "View All Submission Details": opened, read, closed by its own "Close". */
async function readDetails(a, label) {
    await a.W.viewAllDetailsLink.click();
    const dlg = a.page.getByRole('dialog').filter({has: a.page.locator('#viewSubmissionMetadata')});
    await dlg.waitFor({timeout: 30000}); await idle(a.page);
    await settled(a.page, a.page.locator('#viewSubmissionMetadata')).catch(() => {});
    await snap(a.page, label);
    const d = await topWindow(a.page);
    await dlg.getByRole('button', {name: 'Close', exact: true}).first().click();
    await dlg.waitFor({state: 'hidden', timeout: 15000}).catch(() => {});
    await sleep(700);
    return d;
}

// ---------------------------------------------------------------------------------------------------
// The editor's side.
async function openRound(a, s, round = 'Review Round 1') {
    await a.page.goto(a.app.url(`/index.php/${a.ctx}/user/profile`)).catch(() => {});
    await a.page.goto(a.app.url(`/index.php/${a.ctx}/dashboard/editorial?workflowSubmissionId=${s.id}`));
    await a.page.getByRole('heading', {name: /^Workflow:/}).first().waitFor({timeout: 45000});
    await idle(a.page);
    if (round) {
        const link = a.page.getByRole('link', {name: round, exact: true}).filter({visible: true});
        if (await link.count()) { await link.first().click(); await idle(a.page); }
    }
    await a.page.getByRole('table', {name: 'Reviewers', exact: true}).waitFor({timeout: 30000}).catch(() => {});
    await idle(a.page);
}
const rowOf = (a, name) => a.page.getByRole('table', {name: 'Reviewers', exact: true}).getByRole('row').filter({hasText: name}).first();
const rowText = async (a, name) => flat(await rowOf(a, name).innerText(), 400);
async function rowMenu(a, name) {
    const menu = await P.openRowMenu(a.page, rowOf(a, name));
    const items = (await menu.getByRole('menuitem').allTextContents()).map((x) => x.trim());
    await P.closeRowMenu(a.page, rowOf(a, name)).catch(() => {});
    return items;
}
/** The row's "Edit" window, open and settled. */
async function openEdit(a, name) {
    await P.clickRowAction(a.page, rowOf(a, name), 'Edit');
    const m = P.legacyModal(a.page, 'editReviewForm');
    await m.locator('input[name="reviewMethod"]').first().waitFor({timeout: 30000});
    await waitForLegacyFormSettled(a.page, m);
    return m;
}
const REVIEW_TYPES = {1: 'Anonymous Reviewer/Disclosed Author', 2: 'Anonymous Reviewer/Anonymous Author', 3: 'Open'};
async function editRequest(a, name, {type, untick, responseDue, reviewDue} = {}, label) {
    const m = await openEdit(a, name);
    const types = await m.locator('input[name="reviewMethod"]').evaluateAll((els) => els.map((e) => ({value: e.value, checked: e.checked, label: e.labels[0] && e.labels[0].innerText.trim()})));
    if (type) await m.getByRole('radio', {name: REVIEW_TYPES[type], exact: true}).check();
    // Picked in the calendar: with two date boxes side by side a typed date's Tab opens the second box's.
    if (reviewDue) await P.pickDate(a.page, m, 'reviewDueDate', new Date(`${reviewDue}T12:00:00`));
    if (responseDue) await P.pickDate(a.page, m, 'responseDueDate', new Date(`${responseDue}T12:00:00`));
    if (untick) await P.setEditReviewFile(a.page, m, untick, false);
    if (label) await snap(a.page, label);
    await P.saveEditReview(a.page, m);
    await idle(a.page);
    return types;
}
/** "Cancel Reviewer" on an answered request: on this version the window is form#unassignReviewerForm. */
async function cancelReviewer(a, name) {
    await P.clickRowAction(a.page, rowOf(a, name), 'Cancel Reviewer');
    const m = P.legacyModal(a.page, 'unassignReviewerForm');
    await m.locator('.tox-tinymce').waitFor({timeout: 30000}); await waitForLegacyFormSettled(a.page, m); await sleep(800);
    await m.locator('form#unassignReviewerForm').getByRole('button', {name: 'Cancel Reviewer', exact: true}).click();
    await m.locator('form#unassignReviewerForm').waitFor({state: 'hidden', timeout: 30000}); await idle(a.page);
}
async function history(a, name, label) {
    const m = await P.openReviewHistory(a.page, rowOf(a, name));
    await snap(a.page, label);
    const lines = await P.historyLines(m);
    await P.closeSideWindow(m).catch(() => {});
    await sleep(700);
    return lines;
}
/** The Activity Log's rows. */
async function activityLog(a, label) {
    const m = await P.openActivityLog(a.page);
    await m.locator('tbody tr.gridRow').first().waitFor({timeout: 30000}).catch(() => {});
    await idle(a.page);
    await snap(a.page, label);
    const rows = await m.locator('tbody tr.gridRow').evaluateAll((r) => r.map((x) => x.innerText.trim().replace(/\s+/g, ' ')));
    await P.closeSideWindow(m).catch(() => {});
    await sleep(700);
    return rows;
}

// ---------------------------------------------------------------------------------------------------
/** The messages to `to` since `since` that carry `contains`, whole. */
async function mailTo(app, to, {contains, since, wait = 0}) {
    if (wait) await app.mail.find({to, contains, since, timeoutMs: wait}).catch(() => null);
    const res = await app.mail._search({to, contains, since});
    const out = [];
    for (const m of res.messages || []) {
        const f = await app.mail.fullMessage(m.ID);
        out.push({subject: f.Subject, from: f.From, to: (f.To || []).map((x) => x.Address), replyTo: f.ReplyTo, text: flat(f.Text, 1500), html: (f.HTML || '').slice(0, 4000)});
    }
    return out;
}
/** An address opened: what the browser got, and whether a file came down. */
async function openLink(page, href) {
    const dl = page.waitForEvent('download', {timeout: 6000}).catch(() => null);
    let resp = null; let err = null;
    const seen = [];
    const on = (r) => { if (r.url().split('?')[0] === href.split('?')[0]) seen.push({status: r.status(), type: r.headers()['content-type'], disposition: r.headers()['content-disposition']}); };
    page.on('response', on);
    try { resp = await page.goto(href, {waitUntil: 'commit'}); } catch (e) { err = flat(e.message, 120); }
    const d = await dl;
    page.off('response', on);
    return {
        file: d ? d.suggestedFilename() : null, bytes: d ? await d.path().then((p) => p && fs.statSync(p).size).catch(() => null) : null,
        answer: seen[0] || null, address: page.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 200),
        body: d ? null : flat(await page.locator('body').innerText().catch(() => ''), 400), headers: d ? null : await page.locator('header, nav').count().catch(() => null),
        gotoError: d ? null : err, resp: !!resp,
    };
}
/** A page a role is refused (or gets): its address, heading, text and whether it has the reader-side header. */
async function openPage(a, address, label) {
    const r = await a.page.goto(a.app.url(address)).catch((e) => ({error: flat(e.message, 100)}));
    await idle(a.page).catch(() => {});
    const s = await snap(a.page, label);
    return {
        status: r && r.status ? r.status() : r, address: a.page.url().replace(/^https?:\/\/[^/]+\/index\.php\//, '').slice(0, 220), title: s.title,
        h1: (await a.page.locator('h1').allInnerTexts()).map((x) => flat(x, 120)), text: flat(s.text.main, 260),
        publicHeader: await a.page.locator('header.pkp_structure_head').count(), backend: await a.page.locator('.app__header').count(),
    };
}

module.exports = {
    P, REPO, PAGES, ReviewSettingsPage, flat, sleep, state, fact, sect, part, snap, actor, closeActor, closeActors, journal, seed, tabsOf, readStep1,
    topWindow, readDetails, openRound, rowOf, rowText, rowMenu, openEdit, editRequest, cancelReviewer, REVIEW_TYPES, history, activityLog, mailTo, openLink, openPage,
    waitForLegacyFormSettled,
};
