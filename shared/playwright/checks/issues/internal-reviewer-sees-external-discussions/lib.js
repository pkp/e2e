// Helpers of walk.js here (issue report
// docs/issues/U37-omp-internal-reviewer-sees-external-discussions-stable-3_5_0.md). Requiring this file
// runs nothing. Every helper drives the screens a person uses, on PKP's default test dataset:
//  - 3.5: the stage's "Review Discussions" list (`[id^="component-grid-queries-queriesgrid"]`), its
//    "Add discussion" form (`form#queryForm`) and a discussion's window (`#readQueryContainer`);
//  - main: the "Review Tasks & Discussions" panel, through the page objects.
// addReviewer and acceptAndGoToStep3 are copied from ../reviewer-two-review-types-discussion-refused/lib.js;
// the 3.5 form helpers follow lines/stable-3_5_0/shared/playwright/checks/U37-stable-3_5_0/W1/lib.js.
const {idle, screen, record, shot} = require('../../../probe');

const T = 45_000;
const PANEL = 'Review Tasks & Discussions';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const is35 = (app) => /3_5/.test(app.line || '');

async function snap(page, label) {
    record(label, await screen(page));
    await shot(page, label).catch(() => {});
}

/** The editor's dashboard `view`, the book's row, "View": the workflow on the stage it opens on. */
async function openFromDashboard(page, app, {title, view}) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?currentViewId=${view}`));
    const row = page.locator('main table tbody tr').filter({hasText: title}).first();
    await row.waitFor({timeout: T});
    await idle(page);
    await row.getByRole('button', {name: /^View/}).first().click();
    const modal = page.locator('[data-cy="active-modal"]').first();
    await modal.locator('[data-cy="workflow-action-items"]').waitFor({timeout: T});
    await idle(page);
    return modal;
}

const workflowHeading = async (modal) => flat(await modal.getByRole('heading', {name: /^Workflow:/}).first().innerText().catch(() => null), 120);

/** "Add Reviewer", the entry's "Select Reviewer", then "Add Reviewer" with the window as it opens. */
async function addReviewer(page, modal, {search, name}) {
    const out = {name};
    await modal.locator('[data-cy="reviewer-manager"]').getByRole('button', {name: 'Add Reviewer', exact: true}).click();
    const win = page.getByRole('dialog').filter({has: page.locator('.listPanel--selectReviewer')});
    const box = win.locator('.listPanel--selectReviewer input.pkpSearch__input');
    await box.waitFor({timeout: T});
    await box.fill(search);
    await box.press('Enter');
    const item = win.locator('.listPanel--selectReviewer .listPanel__item').filter({hasText: name});
    await item.waitFor({timeout: T});
    await page.waitForFunction(() => {
        const textarea = document.querySelector('#reviewerFormFooter textarea[name="personalMessage"]');
        const mce = window.tinyMCE || window.tinymce;
        return !!(textarea && mce && mce.get(textarea.id) && mce.get(textarea.id).initialized);
    }, undefined, {timeout: T});
    await idle(page);
    const pick = item.getByRole('button', {name: new RegExp(`^(Select|Reassign) ${name}`)});
    for (let i = 0; i < 6 && !(await win.locator('#regularReviewerForm').isVisible().catch(() => false)); i++) {
        await pick.first().click({timeout: 5000}).catch(() => {});
        await win.locator('#regularReviewerForm').waitFor({timeout: 3000}).catch(() => {});
    }
    await idle(page);
    const letter = win.frameLocator('iframe[id^="personalMessage"]').last().locator('body');
    for (let i = 0; i < 60 && !((await letter.innerText().catch(() => '')).trim()); i++) await sleep(500); // the request letter arrives by AJAX
    const saved = page.waitForResponse((r) => /update-reviewer|updateReviewer/i.test(r.url()), {timeout: T}).catch(() => null);
    await win.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
    const s = await saved;
    out.status = s ? s.status() : null;
    const row = modal.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: name});
    await row.first().waitFor({timeout: T}).catch(() => {});
    await idle(page);
    out.row = flat(await row.first().innerText().catch(() => null), 200);
    return out;
}

/** Review Assignments: the book's row, its button: the review page. */
async function openReview(page, app, title) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/reviewAssignments?currentViewId=reviewer-assignments-all`));
    const row = page.locator('main table tbody tr').filter({hasText: title}).first();
    await row.waitFor({timeout: T});
    await idle(page);
    const button = row.locator('td:last-child button').first();
    const out = {button: flat(await button.innerText(), 60)};
    await button.click();
    await page.waitForURL(/\/reviewer\/submission\//, {timeout: T, waitUntil: 'commit'});
    await page.getByRole('heading', {level: 1}).first().waitFor({timeout: T}).catch(() => {});
    await idle(page);
    return out;
}

/** Step 1's "Accept Review, Continue to Step #2" (the consent box ticked when shown), "Continue to Step #3". */
async function acceptAndGoToStep3(page) {
    const accept = page.getByRole('button', {name: /Accept Review, Continue to Step #2/});
    await accept.waitFor({timeout: T});
    const consent = page.locator('input[type="checkbox"][name="privacyConsent"]');
    if (await consent.count()) await consent.check();
    await accept.click();
    const next = page.getByRole('button', {name: 'Continue to Step #3'});
    await next.waitFor({timeout: T});
    await idle(page);
    await next.click();
    await page.getByRole('button', {name: /Submit Review/}).first().waitFor({timeout: T});
    await idle(page);
}

const grid35 = (page) => page.locator('[id^="component-grid-queries-queriesgrid"]:visible').first();
const panelMain = (page) => page.locator('[data-cy="discussion-manager"]:visible').filter({has: page.locator('h3', {hasText: PANEL})}).first();

/** The discussions the screen lists: its text and, on 3.5, the stage its list was asked for. */
async function readList(page, app) {
    const g = is35(app) ? grid35(page) : panelMain(page);
    await g.waitFor({timeout: T});
    await idle(page);
    await sleep(1000);
    return flat(await g.innerText(), 700);
}

/** The stage ids the page asked its 3.5 list for, collected from the browser's own requests. */
function watchListStage(page) {
    const seen = [];
    page.on('request', (r) => {
        const u = new URL(r.url());
        if (/queries-grid\/fetch-grid/.test(u.pathname)) seen.push(`stageId=${u.searchParams.get('stageId')}`);
    });
    return () => seen.splice(0);
}

async function editor35(page, form) {
    const id = await form.locator('textarea[name="comment"]').getAttribute('id');
    await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T});
    return id;
}

/** The open "Add discussion" form: its boxes as "[x] name" lines. */
const boxes35 = (page, form) => form.locator('label').filter({has: page.locator('input[type="checkbox"]')})
    .evaluateAll((ls) => ls.map((l) => `${l.querySelector('input').checked ? '[x]' : '[ ]'} ${l.innerText.replace(/\s+/g, ' ').trim()}`));

/** "OK" on the open 3.5 form: the answer, whether the form stayed, its error. */
async function pressOk35(page, form) {
    const resp = page.waitForResponse((r) => /update-?query/i.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
    await form.locator('button[type="submit"], button.submitFormButton').last().click();
    const r = await resp;
    // a refusal's reason is a notice the form fetches after it is redrawn: every text seen in 8 s
    const seen = new Set();
    let open = true;
    for (let i = 0; i < 32 && open; i++) {
        await sleep(250);
        const texts = await page.locator('form#queryForm:visible [id*="otification"]:visible, form#queryForm:visible .error:visible, .ui-pnotify:visible, .app__notifications:visible').allInnerTexts().catch(() => []);
        texts.map((t) => flat(t)).filter(Boolean).forEach((t) => seen.add(t));
        open = (await page.locator('form#queryForm:visible').count()) > 0;
    }
    await idle(page);
    return {status: r ? r.status() : null, formOpen: open, noticesSeen: [...seen]};
}

/**
 * Add a discussion in the visible list: `tick` ({username, name}) ticked, the other boxes as they
 * stand, "Subject", "Message", "OK" (main: "Name", "Save"; `own`, its creator, is ticked too). When
 * refused and `own` is given (3.5), the form comes back redrawn: `retick` ticked, `own` unticked,
 * "OK" (a discussion needs two people, so `retick` names two). 3.5 only: `also` is ticked and
 * `untick` unticked before the first "OK".
 */
async function addDiscussion(page, app, {subject, message, tick, own = null, retick = [], also = null, untick = null, label}) {
    const out = {subject};
    if (!is35(app)) {
        const TD = require('../../../pages/TasksDiscussionsPages.js');
        await panelMain(page).locator('button').filter({hasText: /^\s*Add\s*$/}).first().click();
        const win = new TD.ItemWindow(page);
        await win.expectReady();
        await win.participantBoxes().first().waitFor({timeout: T});
        await sleep(500);
        await win.nameField().fill(subject);
        for (const u of [tick, own].filter(Boolean)) await win.participantBox(u.username).check();
        out.boxes = (await win.participants()).map((p) => `${p.checked ? '[x]' : '[ ]'} ${p.label}`);
        await win.typeMessage(message);
        await snap(page, `${label}-filled`);
        const answered = page.waitForResponse((r) => /\/tasks(\/\d+)?$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await win.saveButton().click();
        const r = await answered;
        out.first = {status: r ? r.status() : null};
        await sleep(1500);
        await idle(page);
        out.first.formOpen = await win.root.isVisible().catch(() => false);
        await snap(page, `${label}-saved`);
        return out;
    }
    await grid35(page).locator('a.pkp_linkaction_addQuery').first().click();
    const form = page.locator('form#queryForm').last();
    await form.waitFor({timeout: T});
    await idle(page);
    const id = await editor35(page, form);
    out.boxesAsOpened = await boxes35(page, form);
    const box = (name) => form.locator('label', {hasText: name}).locator('input[type="checkbox"]').first();
    await box(tick.name).check();
    if (also) await box(also.name).check();
    if (untick) await box(untick.name).uncheck();
    await form.locator('input[name="subject"]').fill(subject);
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.type(message);
    out.boxes = await boxes35(page, form);
    out.first = await pressOk35(page, form);
    await snap(page, `${label}-ok`);
    if (out.first.formOpen && own) {
        const content = () => page.evaluate((i) => window.tinymce.get(i).getContent({format: 'text'}).trim(), id2);
        const id2 = await editor35(page, page.locator('form#queryForm').last());
        out.redrawn = {boxes: await boxes35(page, form), subject: await form.locator('input[name="subject"]').inputValue(), message: await content()};
        for (const u of retick) await box(u.name).check();
        await box(own.name).uncheck();
        out.second = {boxes: await boxes35(page, form), ...(await pressOk35(page, form))};
        await snap(page, `${label}-ok-own-box-unticked`);
    }
    return out;
}

/** Open the listed discussion and answer it (main: "Add New Message", "Save"; 3.5: "Add Message", "OK"). */
async function reply(page, app, subject, text) {
    if (!is35(app)) {
        const TD = require('../../../pages/TasksDiscussionsPages.js');
        await panelMain(page).locator('button, a').filter({hasText: subject}).first().click();
        const win = new TD.DiscussionWindow(page, subject);
        await win.expectReady();
        await win.addNewMessage();
        await win.typeReply(text);
        await win.saveReply();
        return {saved: true};
    }
    await grid35(page).locator('tr.gridRow a').filter({hasText: subject}).first().click();
    const dlg = page.locator('[role="dialog"]').filter({has: page.locator('#readQueryContainer')}).last();
    await dlg.locator('.openNoteForm a').first().waitFor({timeout: T});
    await idle(page);
    const out = {window: flat(await dlg.innerText(), 400)};
    await dlg.locator('.openNoteForm a').first().click();
    const form = dlg.locator('form#noteForm').last();
    await form.waitFor({timeout: T});
    await idle(page);
    const id = await editor35(page, form);
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.type(text);
    const resp = page.waitForResponse((r) => /insert-?note/i.test(r.url()), {timeout: T}).catch(() => null);
    await form.locator('button[type="submit"], button.submitFormButton').last().click();
    const r = await resp;
    out.status = r ? r.status() : null;
    await sleep(1200);
    await idle(page);
    return out;
}

/**
 * Open a review request of the signed-in reviewer that nobody answered yet and read step 1's consent
 * box; press "Accept Review, Continue to Step #2" without ticking it, and read what the page says.
 */
async function consentBox(page, app, title) {
    const out = {opened: await openReview(page, app, title)};
    const box = page.locator('input[type="checkbox"][name="privacyConsent"]');
    out.count = await box.count();
    if (!out.count) return out;
    out.label = flat(await page.locator('label').filter({has: box}).first().innerText().catch(() => null), 300);
    out.required = await box.getAttribute('required') !== null;
    await page.getByRole('button', {name: /Accept Review, Continue to Step #2/}).click();
    await sleep(2500);
    await idle(page);
    await snap(page, 'after-consent-unticked');
    out.tab = flat(await page.locator('li.ui-tabs-active').first().innerText().catch(() => null), 60);
    out.errors = (await page.locator('#reviewStep1Form .error:visible, #reviewStep1Form [id*="otification"]:visible').allInnerTexts()).map((t) => flat(t)).filter(Boolean);
    return out;
}

/** The links of the newest email to `to` with `subject`: [text, address]. */
async function mailLinks(app, {to, subject}) {
    const m = await app.fleetMail.find({to: `${to}@mailinator.com`, subject});
    const full = await app.mail.fullMessage(m.ID);
    return {created: m.Created, links: [...full.HTML.matchAll(/<a\b[^>]*href=(["'])([^"']+)\1[^>]*>([\s\S]*?)<\/a>/gi)].map((x) => [flat(x[3].replace(/<[^>]+>/g, '')), x[2].replace(/&amp;/g, '&')])};
}

/** An address opened: where it ended, the answer and what the page says. */
async function openAddress(page, url, label) {
    await page.goto('about:blank');
    const r = await page.goto(url);
    await idle(page);
    await sleep(1500);
    await snap(page, label);
    return {opened: url, status: r && r.status(), landed: page.url(), title: await page.title(), text: flat(await page.locator('body').innerText(), 500)};
}

/** The workflow's decision button pressed and its page walked with "Continue" to "Record Decision". */
async function recordDecision(page, modal, label) {
    const out = {buttons: (await modal.locator('[data-cy="workflow-action-items"]').getByRole('button').allInnerTexts()).map((t) => flat(t, 60)), steps: []};
    await modal.locator('[data-cy="workflow-action-items"]').getByRole('button', {name: label, exact: true}).click();
    const done = page.getByText('View Submission Summary');
    const go = page.getByRole('button', {name: /^(Continue|Record (Editorial )?Decision)$/});
    for (let i = 0; i < 8 && !(await done.count()); i++) {
        await go.first().waitFor({timeout: T});
        await idle(page);
        await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: T}).catch(() => {});
        await sleep(1500);
        const last = page.getByRole('button', {name: /^Record (Editorial )?Decision$/});
        out.steps.push(flat(await page.locator('h1').first().innerText().catch(() => null), 100));
        if (await last.count()) {
            await last.first().click();
            await done.first().waitFor({timeout: T});
            break;
        }
        await page.getByRole('button', {name: 'Continue', exact: true}).click();
        await sleep(600);
    }
    await idle(page);
    out.recorded = !!(await done.count());
    return out;
}

/** Step 3: a text in the first box, the recommendation when the page has one, "Submit Review", "OK". */
async function submitReview(page) {
    const id = await page.locator('#reviewStep3Form textarea[name="comments"]').getAttribute('id');
    await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T});
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.type('The book is clear and well argued.');
    const rec = page.locator('#reviewStep3Form select[name="reviewerRecommendationId"]:visible, #reviewStep3Form select[name="recommendation"]:visible');
    if (await rec.count()) await rec.first().selectOption({index: 1});
    await page.getByRole('button', {name: /Submit Review/}).first().click();
    const ok = page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true});
    await ok.waitFor({timeout: T});
    await ok.click();
    const done = await page.getByRole('heading', {name: 'Review Submitted'}).first().waitFor({timeout: T}).then(() => true, () => false);
    await idle(page);
    return {completed: done};
}

module.exports = {T, sleep, flat, is35, snap, openFromDashboard, workflowHeading, addReviewer, openReview, acceptAndGoToStep3, readList, watchListStage, addDiscussion, reply, submitReview, consentBox, mailLinks, openAddress, recordDecision};
