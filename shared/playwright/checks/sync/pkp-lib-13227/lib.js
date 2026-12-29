// Helpers of title-abstract.js beside this file. Requiring it runs nothing; every helper drives the screens a person uses.
// The wizard helpers are copied from checks/issues/section-editors-not-assigned-second-journal/lib.js and
// checks/issues/wizard-refused-save-hangs-saving/lib.js, so this folder stands alone. OPS only.
const path = require('path');
const {idle} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 3000) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Administration > Hosted Servers > "Create Server", filled, enabled, saved. Returns the save's status. */
async function createServer(page, app, {name, initials, path: urlPath, email}) {
    const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');
    const hosted = new HostedJournalsPage(page, {noun: 'Server', hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'});
    await page.goto(app.url('/index.php/index/en/admin/contexts'));
    await hosted.expectOpen();
    const win = await hosted.openCreate();
    await win.type(win.title('en'), name);
    await win.type(win.initials('en'), initials);
    await win.type(win.contactName, name);
    await win.type(win.contactEmail, email);
    await win.country.selectOption({label: 'Canada'});
    await win.type(win.path, urlPath);
    if (await win.languageBox('en').count()) {
        await win.setBox(win.languageBox('en'), true);
        await win.setBox(win.primaryChoice('en'), true);
    }
    await win.setBox(win.enableBox, true);
    const r = await win.pressSave();
    await page.waitForURL(/\/admin\/wizard\/\d+/, {timeout: T}).catch(() => {});
    return r.status();
}

async function typeRich(page, id, text) {
    await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
    await waitForEditorReady(page, id);
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    await page.keyboard.type(text);
}

const current = (page) => page.locator('.pkpSteps__step__label--current');
const currentStep = async (page) => flat(await current(page).innerText().catch(() => ''), 80);

async function pressContinue(page) {
    const labels = (await page.locator('.pkpSteps__step__label').allInnerTexts()).map((x) => flat(x));
    const k = labels.indexOf(await currentStep(page));
    const next = k >= 0 && labels[k + 1] ? labels[k + 1].replace(/^\d+\s*/, '') : null;
    await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click({timeout: 10_000});
    if (next) await current(page).filter({hasText: new RegExp(`${esc(next)}\\s*$`)}).waitFor({timeout: 10_000}).catch(() => {});
}

/** "Make a Submission" on server `ctx`, every step, "Submit". Returns {id, problems, complete}. */
async function submitPreprint(page, app, ctx, {title, abstract}) {
    const W = require(path.join(app.suiteDir, 'pages', 'SubmissionWizardPages.js'));
    await page.goto(app.url(`/index.php/${ctx}/en/submission`));
    await page.getByRole('heading', {name: /Make a Submission/}).first().waitFor({timeout: T});
    await typeRich(page, 'startSubmission-title-control', title);
    for (const role of ['Preprints', 'English']) {
        const r = page.getByRole('radio', {name: role, exact: true});
        if (await r.count()) await r.check();
    }
    for (const name of [/meets all of these requirements/, /agree to have my data collected/]) {
        const b = page.getByRole('checkbox', {name});
        if (await b.count()) await b.check();
    }
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000});
    await current(page).waitFor({timeout: T});
    await idle(page);
    const id = Number(new URL(page.url()).searchParams.get('id'));
    const done = new Set();
    for (let i = 0; i < 10; i++) {
        const step = (await currentStep(page)).replace(/^\d+\s*/, '');
        if (/(^|\s)Review$/.test(step)) break;
        if (!done.has(step)) {
            done.add(step);
            if (step === 'Upload Files') await W.addGalleyFile(page, {label: 'PDF'});
            else if (step === 'Details') await typeRich(page, 'titleAbstract-abstract-control-en', abstract);
            else if (step === 'For Readers') await W.setRelationStatus(page);
        }
        await pressContinue(page);
        await idle(page);
        await sleep(500);
    }
    await page.locator('.submissionWizard__loadingReview').waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
    const problems = flat(await page.locator('.submissionWizard__review_errors').innerText({timeout: 3000}).catch(() => ''), 600);
    if (!problems) await W.confirmSubmit(page, {message: ''});
    return {id, steps: [...done], problems, complete: await page.getByRole('heading', {name: 'Submission complete'}).isVisible().catch(() => false)};
}

/** Every answer to the "Title & Abstract" form's request from now on: `list()` gives [{url, status, body}] and empties. */
function watchForm(page) {
    const seen = [];
    page.on('response', (r) => {
        if (!/_components\/titleAbstract/.test(r.url())) return;
        const row = {url: r.url().replace(/^https?:\/\/[^/]+/, ''), status: r.status()};
        if (r.status() >= 400) row.reading = r.text().then((t) => { row.body = flat(t, 500); }).catch(() => {});
        seen.push(row);
    });
    return async () => {
        const rows = seen.splice(0);
        await Promise.all(rows.map((r) => r.reading));
        return rows.map(({reading, ...r}) => r);
    };
}

/** From a dashboard list, "View" of the row holding `title`; falls back to the address the row's "View" writes, and says so. */
async function openFromList(page, app, ctx, {list, view, title, id}) {
    await page.goto(app.url(`/index.php/${ctx}/en/dashboard/${list}`));
    await idle(page).catch(() => {});
    if (view) {
        await page.getByRole('navigation').getByRole('link').filter({hasText: view}).first().click({timeout: 10_000}).catch(() => {});
        await idle(page).catch(() => {});
        await sleep(1000);
    }
    const b = page.getByRole('row').filter({hasText: title}).getByRole('button', {name: /^View/}).first();
    let by = 'the row\'s "View"';
    try { await b.click({timeout: 10_000}); } catch {
        by = 'the address';
        await page.goto(app.url(`/index.php/${ctx}/en/dashboard/${list}?workflowSubmissionId=${id}`));
    }
    await page.getByRole('dialog').first().waitFor({timeout: T});
    await idle(page).catch(() => {});
    await sleep(2000);
    return by;
}

/** Press "Title & Abstract" in the open workflow's side menu. An "Error" window on top is dismissed first. */
async function pressTitleAbstract(page) {
    await page.getByRole('dialog').getByText('Title & Abstract', {exact: true}).first().click({timeout: T});
    await idle(page).catch(() => {});
    await sleep(2000);
}

const errorWindow = (page) => page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'OK', exact: true})}).last();

/** What stands on the page: the address's menu key, the "Error" window's text (null when none), the form's labels and word-count line. */
async function readPage(page) {
    const err = errorWindow(page);
    const open = await err.isVisible().catch(() => false);
    return {
        menuKey: new URL(page.url()).searchParams.get('workflowMenuKey'),
        error: open ? flat(await err.innerText(), 600) : null,
        ...(await page.evaluate(() => {
            const t = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim();
            const vis = (e) => e.getClientRects().length > 0;
            return {
                headings: [...document.querySelectorAll('[role="dialog"] h1, [role="dialog"] h2')].filter(vis).map(t),
                formLabels: [...document.querySelectorAll('[role="dialog"] form .pkpFormFieldLabel')].filter(vis).map(t),
                wordLimit: [...document.querySelectorAll('.pkpFormField--richTextarea__wordLimit')].filter(vis).map(t),
                fieldErrors: [...document.querySelectorAll('.pkpFieldError')].filter(vis).map(t),
                buttons: [...document.querySelectorAll('[role="dialog"] form button')].filter(vis).map(t).filter(Boolean),
            };
        })),
    };
}

/** Press "OK" on the "Error" window when one is open; true when it was. */
async function pressOk(page) {
    if (!(await errorWindow(page).isVisible().catch(() => false))) return false;
    await errorWindow(page).getByRole('button', {name: 'OK', exact: true}).click();
    await sleep(1000);
    return true;
}

/** Settings > Server > "Sections": "Preprints" > "Edit", the "Word Count" box read, typed when `wordCount` is given, "Save". */
async function saveSection(page, ctx, {wordCount = null} = {}) {
    const {SectionsTab} = require('../../../pages/SectionsPages.js');
    const tab = new SectionsTab(page, ctx, {tab: 'Sections', addLabel: 'Create Section', locale: 'en'});
    await tab.goto();
    const win = await tab.openEdit('Preprints');
    const box = page.locator('form#sectionForm input[name="wordCount"]');
    const before = await box.inputValue();
    if (wordCount !== null) await box.fill(String(wordCount));
    const r = await win.saveAndClose();
    return {before, typed: wordCount, status: r.status()};
}

module.exports = {T, sleep, flat, createServer, submitPreprint, watchForm, openFromList, pressTitleAbstract, readPage, pressOk, saveSection};
