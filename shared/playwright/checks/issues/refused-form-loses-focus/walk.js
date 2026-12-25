// Issue report docs/issues/pkp-lib-12599-refused-form-loses-focus.md (pkp/pkp-lib#12599): the
// report's Steps to reproduce, walked through the screens on PKP's default test dataset (a dataset
// fleet, harness.md "Dataset fleets"), context `publicknowledge`. The kit builds nothing.
//
//   steps (default): as an author (OJS `amwandenga`, OMP `aclark`, OPS `ccorino`), "Make a
//      Submission" with nothing filled in: Tab to "Begin Submission", Enter; what has the focus,
//      then Tab, Tab; the same again, then Shift+Tab; the same in Firefox. As `dbarnes`,
//      Settings › Journal (Press, Server) › "Contact", "Name" cleared: Tab to "Save", Enter; the
//      same reads.
//   neighbour (MODE=nb, alone): the other ways the button is disabled while it has the focus, and what the
//      fix must leave alone: a save that succeeds, one the server refuses, one it cannot answer
//      (signed out meanwhile), a refusal by mouse, the focus moved on by the user while the save
//      runs, a file refused by an upload box, a window's form ("Add Highlight") refused then saved,
//      and a refused start form completed ("Begin Submission" opens the wizard).
//   MODE=tab: what Tab does without the fault: from the enabled button of both forms before any
//      refusal, and after a refusal by the server, while its page notice stands after the form.
//   MODE=noline (OJS alone, the only app with this window): a form that shows no error line
//      (`showErrorFooter: false`), submission 5, "Schedule For Publication", "Confirm" refused.
//
// Reset first:  npm run fleet-prep -- --feature issues-lt25g --dataset 7 --reset
// Run (main):   PROBE_FEATURE=issues-lt25g PROBE_AGENT=lt25g node bin/probe.js all shared/playwright/checks/issues/refused-form-loses-focus/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature issues-lt25g-3_5 --dataset 7 --reset
//               PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-lt25g-3_5 PROBE_AGENT=lt25g node bin/probe.js all shared/playwright/checks/issues/refused-form-loses-focus/walk.js
// The fix: fix.diff; fix-pr934.diff is the focus part of pkp/ui-library#934 as it stood on 2026-12-25 (eef55ca).
// Facts: .reports/<feature>/lt25g/facts-<steps|nb|tab|noline>[-<run>]-<app>.json
const path = require('path');
const {firefox} = require('@playwright/test');
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle} = require('../../../probe');
const X = require('./lib.js');

const MODE = process.env.MODE || 'steps';
const AUTHOR = {ojs: 'amwandenga', omp: 'aclark', ops: 'ccorino'};
const BEGIN = 'Begin Submission';
const PDF = path.join(__dirname, '..', '..', '..', '..', '..', 'apps', 'ojs', 'playwright', 'fixtures', 'files', 'article.pdf');

async function tabs(page, keys) {
    const out = [];
    for (const k of keys) {
        await page.keyboard.press(k);
        out.push(`${k}: ${await X.focused(page).then((f) => (f.on === 'body' ? 'body' : `${f.on}, ${f.part}`))}`);
    }
    return out;
}

async function steps(page, app, step) {
    await signIn(page, AUTHOR[app.name]);
    const start = async (p, opts) => {
        const form = await X.openStart(p, app);
        const presses = await X.tabTo(p, X.onButton(BEGIN));
        await p.keyboard.press('Enter');
        return {presses, ...await X.after(p, form, BEGIN, opts)};
    };
    await step('start', async () => {
        const out = await start(page);
        record('start-screen', await screen(page));
        await shot(page, 'start', {viewport: true});
        return {...out, then: await tabs(page, ['Tab', 'Tab'])};
    });
    await step('startShiftTab', async () => {
        await start(page);
        return tabs(page, ['Shift+Tab']);
    });
    await step('startFirefox', async () => {
        const browser = await firefox.launch();
        try {
            const p = await (await browser.newContext({baseURL: app.baseURL, viewport: {width: 1280, height: 900}})).newPage();
            await signIn(p, AUTHOR[app.name]);
            const out = await start(p, {tree: false});
            return {...out, then: await tabs(p, ['Tab', 'Tab'])};
        } finally {
            await browser.close();
        }
    });
    await signOut(page);
    await signIn(page, 'dbarnes');
    await step('contact', async () => {
        const form = await X.openContact(page, app);
        await form.locator('input[name="contactName"]').fill('');
        const presses = await X.tabTo(page, X.onButton('Save'));
        await page.keyboard.press('Enter');
        const out = await X.after(page, form, 'Save');
        await shot(page, 'contact', {viewport: true});
        return {presses, ...out, then: await tabs(page, ['Tab', 'Tab'])};
    });
    await step('contactShiftTab', async () => {
        const form = await X.openContact(page, app);
        await form.locator('input[name="contactName"]').fill('');
        await X.tabTo(page, X.onButton('Save'));
        await page.keyboard.press('Enter');
        await X.sleep(900);
        return tabs(page, ['Shift+Tab']);
    });
}

async function tabOrder(page, app, step) {
    await signIn(page, AUTHOR[app.name]);
    await step('startEnabled', async () => {
        await X.openStart(page, app);
        await X.tabTo(page, X.onButton(BEGIN));
        return {on: await X.focused(page), then: await tabs(page, ['Tab', 'Tab'])};
    });
    await signOut(page);
    await signIn(page, 'dbarnes');
    await step('contactEnabled', async () => {
        await X.openContact(page, app);
        await X.tabTo(page, X.onButton('Save'));
        return {on: await X.focused(page), then: await tabs(page, ['Tab', 'Tab'])};
    });
    await step('noticeAfterForm', async () => {
        const form = await X.openContact(page, app);
        await form.locator('input[name="contactEmail"]').fill('nobody');
        await form.getByRole('button', {name: 'Save', exact: true}).focus();
        await page.keyboard.press('Enter');
        await form.locator('.pkpFormErrors').waitFor({timeout: X.T});
        await X.sleep(600);
        return {on: await X.focused(page), then: await tabs(page, ['Tab', 'Tab'])};
    });
}

async function noLine(page, app, step) {
    const open = (id) => page.goto('about:blank').then(() => page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}&workflowMenuKey=publication_titleAbstract`))).then(() => idle(page));
    const refuse = async (win) => {
        const form = win.locator('form.pkpForm').last();
        const confirm = form.getByRole('button', {name: 'Confirm', exact: true});
        await confirm.waitFor({timeout: X.T});
        await X.sleep(2000);
        const before = await form.locator('select').evaluateAll((els) => els.map((e) => `${e.name}=${e.value}`));
        await confirm.focus();
        await page.keyboard.press('Enter');
        const out = {before, ...await X.after(page, form, 'Confirm', {wait: 1500})};
        out.invalid = await form.locator('[aria-invalid="true"]').evaluateAll((els) => els.map((e) => e.name));
        return {...out, then: await tabs(page, ['Tab'])};
    };
    await signIn(page, 'dbarnes');
    await step('publishWindow', async () => {
        await open(5);
        await page.getByRole('link', {name: 'Title & Abstract', exact: true}).last().click();
        await X.sleep(2500);
        const publish = page.getByRole('button', {name: 'Schedule For Publication', exact: true}).first();
        await publish.waitFor({timeout: X.T});
        const label = await publish.innerText();
        await publish.click();
        await page.getByRole('button', {name: 'Confirm', exact: true}).waitFor({timeout: 15_000}).catch(() => {});
        const out = await refuse(page.getByRole('dialog').last());
        await shot(page, 'publish-window', {viewport: true});
        return {label, ...out};
    });
}

async function neighbour(page, app, step) {
    const press = async (form) => {
        await form.getByRole('button', {name: 'Save', exact: true}).focus();
        await page.keyboard.press('Enter');
    };
    await signIn(page, 'dbarnes');
    await step('saved', async () => {
        const form = await X.openContact(page, app);
        await press(form);
        return {...await X.after(page, form, 'Save', {wait: 3000}), then: await tabs(page, ['Tab'])};
    });
    await step('serverRefuses', async () => {
        const form = await X.openContact(page, app);
        await form.locator('input[name="contactEmail"]').fill('nobody');
        await press(form);
        const out = await X.after(page, form, 'Save', {wait: 3000});
        // Corrected and saved.
        await form.locator('input[name="contactEmail"]').fill('rvaca@mailinator.com');
        out.typing = await X.focused(page);
        await press(form);
        out.corrected = await X.after(page, form, 'Save', {wait: 3000, tree: false});
        return out;
    });
    await step('byMouse', async () => {
        const form = await X.openContact(page, app);
        await form.locator('input[name="contactName"]').fill('');
        await form.getByRole('button', {name: 'Save', exact: true}).click();
        return X.after(page, form, 'Save');
    });
    await step('movedOn', async () => {
        const form = await X.openContact(page, app);
        await form.locator('input[name="contactEmail"]').fill('nobody');
        await page.route(/\/api\/v1\/contexts\/\d+/, async (r) => { await X.sleep(2500); await r.continue(); });
        await press(form);
        await X.sleep(500);
        await form.locator('input[name="supportName"]').focus();
        const out = {meanwhile: await X.focused(page), ...await X.after(page, form, 'Save', {wait: 5000, tree: false})};
        await page.unroute(/\/api\/v1\/contexts\/\d+/);
        return out;
    });
    await step('refusedUpload', async () => {
        await page.goto('about:blank');
        await page.goto(app.url(`/index.php/${app.contextPath}/en/management/settings/website`));
        await idle(page);
        await page.locator('[id="appearance-button"]').first().click();
        await page.locator('[id="appearance-setup-button"]').first().click();
        const button = page.locator('[id^="appearanceSetup-pageHeaderLogoImage-clickable"]').first();
        await button.waitFor({timeout: X.T});
        await idle(page);
        const form = button.locator('xpath=ancestor::form[1]');
        await X.sleep(1500);
        let before; let chooser;
        for (let i = 0; i < 3 && !chooser; i++) {
            await button.focus();
            before = await X.focused(page);
            const opened = page.waitForEvent('filechooser', {timeout: 5000}).catch(() => null);
            await page.keyboard.press('Enter');
            chooser = await opened;
        }
        await chooser.setFiles(PDF);
        const out = {before, ...await X.after(page, form, 'Save', {wait: 1500})};
        out.boxInView = await button.evaluate((e) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; });
        await shot(page, 'refused-upload', {viewport: true});
        return out;
    });
    await step('window', async () => {
        await page.goto('about:blank');
        await page.goto(app.url(`/index.php/${app.contextPath}/en/management/settings/website`));
        await idle(page);
        await page.locator('#setup-button').first().click();
        await page.locator('#setup').first().getByRole('tab', {name: 'Highlights', exact: true}).click();
        const add = page.getByRole('button', {name: 'Add Highlight', exact: true});
        await add.waitFor({timeout: X.T});
        await add.focus();
        await page.keyboard.press('Enter');
        const dialog = page.getByRole('dialog', {name: 'Add Highlight'});
        await dialog.getByRole('button', {name: 'Save', exact: true}).waitFor({timeout: X.T});
        await X.sleep(1500);
        const form = dialog.locator('form.pkpForm').first();
        await press(form);
        const refused = await X.after(page, form, 'Save', {wait: 3000});
        for (const id of ['title', 'description']) {
            await dialog.locator(`#highlight-${id}-control-en_ifr`).contentFrame().locator('body').click();
            await page.keyboard.type(`lt25g ${id}`);
        }
        await dialog.locator('input[name="url"]').fill('https://example.org/lt25g');
        await dialog.locator('input[name="urlText-en"]').fill('Read lt25g');
        await X.sleep(500);
        await press(form);
        await dialog.waitFor({state: 'hidden', timeout: X.T});
        await X.sleep(1500);
        return {refused, closed: await X.focused(page), listed: await page.getByText('lt25g title').count()};
    });
    await step('signedOutMeanwhile', async () => {
        const form = await X.openContact(page, app);
        const other = await page.context().newPage();
        await other.goto(app.url(`/index.php/${app.contextPath}/en/login/signOut`));
        await other.close();
        await press(form);
        const out = await X.after(page, form, 'Save', {wait: 3000});
        out.notices = (await page.locator('.app__notifications .pkpNotification').allInnerTexts()).map((t) => X.flat(t));
        return out;
    });
    await step('completed', async () => {
        await signIn(page, AUTHOR[app.name]);
        const form = await X.openStart(page, app);
        await form.getByRole('button', {name: BEGIN}).focus();
        await page.keyboard.press('Enter');
        await X.sleep(500);
        await page.locator('#startSubmission-title-control_ifr').contentFrame().locator('body').click();
        await page.keyboard.type('lt25g focus');
        for (const name of ['Articles', 'English']) {
            const r = form.getByRole('radio', {name, exact: true});
            if (await r.count()) await r.check();
        }
        for (const b of await form.getByRole('checkbox').all()) await b.check();
        await X.sleep(400);
        const out = {ready: await X.foot(form, BEGIN)};
        await form.getByRole('button', {name: BEGIN}).focus();
        await page.keyboard.press('Enter');
        await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000}).catch(() => {});
        await page.locator('.pkpSteps__step__label--current').waitFor({timeout: X.T}).catch(() => {});
        return {...out, wizard: /[?&]id=\d+/.test(page.url())};
    });
}

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset)');
    const {page, close} = await launch(app);
    const facts = {mode: MODE, line: app.line || 'main', dataset: app.dataset, pageErrors: []};
    page.on('pageerror', (e) => facts.pageErrors.push(X.flat(e.message, 300)));
    const step = async (name, fn) => {
        try {
            facts[name] = await fn();
        } catch (e) {
            facts[name] = {error: X.flat(e.message, 400)};
            await shot(page, `${name}-error`).catch(() => {});
        }
        console.log(`[fact] ${app.name} ${name}: ${JSON.stringify(facts[name])}`);
    };
    try {
        await ({nb: neighbour, tab: tabOrder, noline: noLine}[MODE] || steps)(page, app, step);
    } finally {
        record(`facts-${MODE}`, facts);
        await close();
    }
});
