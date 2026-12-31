// Issue report docs/issues/pkp-lib-13765-closed-window-editor-resize-error.md: a window closed, or its
// form switched, while its text box still loads leaves an editor behind that fails on every resize.
//   node bin/probe.js all <this file>              the report's steps, then the control without throttling
//   MODE=neighbour node bin/probe.js all <file>    what the fix must leave alone
//   MODE=toolbar node bin/probe.js all <file>      a later text box's toolbar, with and without the editor left behind
// Starts from a freshly loaded default dataset; neighbour adds a reviewer (OJS, OMP), a participant and a bio.
const {forEachApp, launch, signIn, record, screen, shot, idle} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'steps';

/** One browser on the submission's workflow, signed in as dbarnes; `errors` collects the page's script errors. */
async function start(app) {
    const {page, close} = await launch(app);
    const errors = [];
    page.on('pageerror', (e) => errors.push(`${e.name}: ${e.message}`));
    await signIn(page, 'dbarnes', {contextPath: app.contextPath});
    await L.openWorkflow(page, app);
    return {page, close, errors, cdp: await page.context().newCDPSession(page)};
}

async function closing(app, {slow}) {
    const {page, close, errors, cdp} = await start(app);
    const out = {slow};
    try {
        if (slow) await L.throttle(page, cdp, true);
        await L.pressAssign(page);
        await L.fieldShown(page, 'message');
        if (!slow) await L.editorsReady(page);
        out.atClose = await L.editors(page);
        // the window may ask about unsaved data although nothing was typed: "OK" leaves
        const leave = async (d) => {
            out.asked = d.message();
            await d.accept();
        };
        page.once('dialog', leave);
        await L.closeAssign(page);
        page.off('dialog', leave);
        await L.editorsAtRest(page);
        if (slow) await L.throttle(page, cdp, false);
        out.afterClose = await L.editors(page);
        out.loadErrors = [...errors];
        out.resize = await L.resizeTwice(page, errors);
        // the page goes on: the same window opened again
        const again = await L.pressAssign(page);
        await again.expectOpen();
        await L.editorsReady(page);
        out.reopened = await L.editors(page);
        out.resizeReopened = await L.resizeTwice(page, errors);
        await shot(page, `closing-${slow ? 'slow' : 'control'}`);
        // leaving the page ends it
        page.once('dialog', (d) => d.accept());
        await L.openWorkflow(page, app);
        out.resizeAfterReload = await L.resizeTwice(page, errors);
    } finally {
        await close();
    }
    return out;
}

async function switching(app, {slow}) {
    const {page, close, errors, cdp} = await start(app);
    const out = {slow};
    try {
        if (slow) await L.throttle(page, cdp, true);
        await L.pressAddReviewer(page);
        await L.fieldShown(page, 'personalMessage');
        if (!slow) await L.editorsReady(page);
        out.atPress = await L.editors(page);
        await L.pressCreateNewReviewer(page);
        await L.editorsAtRest(page);
        if (slow) await L.throttle(page, cdp, false);
        await L.editorsReady(page);
        out.afterSwitch = await L.editors(page);
        out.loadErrors = [...errors];
        out.message = L.flat(await L.editorText(page, 'personalMessage'), 80);
        out.resize = await L.resizeTwice(page, errors);
        record(`switching-${slow ? 'slow' : 'control'}-screen`, await screen(page));
        await shot(page, `switching-${slow ? 'slow' : 'control'}`);
    } finally {
        await close();
    }
    return out;
}

/** The toolbar of the text box opened after the closed window, in a wide and a narrow browser window. */
async function toolbar(app, {slow}) {
    const {page, close, errors, cdp} = await start(app);
    const out = {slow};
    try {
        if (slow) await L.throttle(page, cdp, true);
        await L.pressAssign(page);
        await L.fieldShown(page, 'message');
        if (!slow) await L.editorsReady(page);
        const leave = (d) => d.accept();
        page.once('dialog', leave);
        await L.closeAssign(page);
        page.off('dialog', leave);
        await L.editorsAtRest(page);
        if (slow) await L.throttle(page, cdp, false);
        await L.pressAssign(page);
        await L.fieldShown(page, 'message');
        await L.editorsReady(page);
        await idle(page);
        const bar = page.locator('.tox-tinymce:visible').first();
        const more = bar.getByRole('button', {name: 'Reveal or hide additional toolbar items'});
        const place = async (block) => {
            // 'end' puts the toolbar itself at the window's bottom edge, where the "..." row has no room below
            await bar.evaluate((e, b) => (b === 'end' ? e.querySelector('.tox-editor-header') : e).scrollIntoView({block: b}), block);
            return bar.locator('button:visible').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
        };
        // what TinyMCE passes on to this later editor when the window's size changes
        await page.evaluate(() => {
            const id = document.querySelector('textarea.richContent[name="message"]').id;
            window.lateEditorEvents = {ResizeWindow: 0, ResizeContent: 0};
            for (const type of Object.keys(window.lateEditorEvents)) window.tinymce.get(id).on(type, () => window.lateEditorEvents[type]++);
        });
        out.wide = await place('center');
        await L.resizeTo(page, 500);
        out.narrow = await place('center');
        const byHand = (out.belowButtonAfterEventByHand = {});
        for (const block of ['center', 'end']) {
            await place(block);
            await more.click();
            await page.locator('.tox-toolbar__overflow:visible').waitFor();
            const at = [];
            for (const width of [500, 440]) {
                await L.resizeTo(page, width);
                const b = await more.boundingBox();
                const o = await page.locator('.tox-toolbar__overflow').boundingBox().catch(() => null);
                at.push({width, belowButton: o && Math.round(o.y - b.y), rightOfButton: o && Math.round(o.x - b.x), height: o && Math.round(o.height), bottom: o && Math.round(o.y + o.height)});
            }
            out[`moreRow-${block}`] = at;
            // the event the later editor missed, given to it by hand: does the row move to the control's place?
            await page.evaluate(() => {
                const id = document.querySelector('textarea.richContent[name="message"]').id;
                window.tinymce.get(id).dispatch('ResizeWindow', new UIEvent('resize'));
                window.lateEditorEvents.ResizeWindow--;
            });
            await page.evaluate(() => new Promise((r) => setTimeout(r, 300)));
            const b = await more.boundingBox();
            const o = await page.locator('.tox-toolbar__overflow').boundingBox().catch(() => null);
            byHand[block] = o && Math.round(o.y - b.y);
            await shot(page, `toolbar-${block}-${slow ? 'slow' : 'control'}`, {viewport: true});
            await more.click().catch(() => {});
            await L.resizeTo(page, 500);
        }
        await L.resizeTo(page, 1280);
        out.wideAgain = await place('center');
        out.events = await page.evaluate(() => window.lateEditorEvents);
        out.errors = errors.length;
        out.error = errors[0] || null;
    } finally {
        await close();
    }
    return out;
}

async function neighbour(app, out) {
    const stamp = `lt31i${app.name}`;

    // 1. "<" answered "Cancel" on unsaved text keeps the window, its editor and its text; "OK" then assigns
    {
        const {page, close, errors} = await start(app);
        try {
            const o = (out.assign = {});
            const win = await L.pressAssign(page);
            await win.expectOpen();
            await L.editorsReady(page);
            await L.typeInEditor(page, 'message', 'First words');
            await win.title().click();
            let asked = null;
            page.once('dialog', async (d) => {
                asked = d.message();
                await d.dismiss();
            });
            await win.closeControl().click();
            await idle(page);
            o.asked = asked;
            o.stillOpen = await win.roleSelect().isVisible();
            await L.typeInEditor(page, 'message', ' and more');
            o.text = await L.editorText(page, 'message');
            // a journal's review stage lists nobody under the first role
            if (!(await win.peopleNames()).length) {
                await win.chooseRole('Section editor');
                await win.search();
            }
            o.person = (await win.peopleNames())[0];
            await win.choosePerson(o.person);
            await win.ok();
            await idle(page);
            o.panelNamesPerson = await page.locator('[data-cy="workflow-secondary-items"]').innerText().then((t) => t.includes(o.person));
            o.editorsAfter = await L.editors(page);
            o.errors = [...errors];
        } finally {
            await close();
        }
    }

    // 2. "Create New Reviewer" refused by the server comes back with the typed message; corrected, it adds the reviewer
    if (L.CASES[app.name].review) {
        const {page, close, errors} = await start(app);
        try {
            const o = (out.create = {});
            const {ReviewerRequestWindow} = require('../../../pages/ReviewerSuggestionPages.js');
            await L.pressAddReviewer(page);
            await L.fieldShown(page, 'personalMessage');
            await L.editorsReady(page);
            await L.pressCreateNewReviewer(page);
            await L.editorsReady(page);
            const win = new ReviewerRequestWindow(page);
            await win.createGivenName().fill('Nadia');
            await win.createFamilyName().fill(stamp);
            await win.username().fill('dbarnes');
            await win.createEmail().fill(`${stamp}@mailinator.com`);
            await L.typeInEditor(page, 'personalMessage', ` Typed ${stamp}.`);
            o.firstStatus = (await win.submit()).status();
            await idle(page);
            o.formBack = await win.username().isVisible();
            if (o.formBack) {
                await L.editorsReady(page);
                const refused = await screen(page);
                record('create-refused', refused);
                o.refusal = L.flat(JSON.stringify(refused), 200_000).match(/The selected username[^."]*\./)?.[0] || null;
                o.keptMessage = ((await L.editorText(page, 'personalMessage')) || '').includes(`Typed ${stamp}.`);
                o.editorsBack = await L.editors(page);
                await win.username().fill(`${stamp}rev`);
                const since = new Date();
                o.secondStatus = (await win.submit()).status();
                await win.dialog().waitFor({state: 'detached', timeout: L.T});
                await idle(page);
                o.row = await page.locator('[data-cy="reviewer-manager"]').innerText().then((t) => t.includes(`Nadia ${stamp}`));
                const mail = await app.mail.find({to: `${stamp}@mailinator.com`, contains: `Typed ${stamp}`, since}).catch((e) => ({error: e.message}));
                o.mailWithMessage = mail.Subject || mail.error;
            }
            o.editorsAfter = await L.editors(page);
            o.errors = [...errors];
        } finally {
            await close();
        }
    }

    // 3. Profile: leave the "Public" tab, come back, type a bio and save it
    {
        const {page, close, errors} = await start(app);
        try {
            const o = (out.profile = {});
            const {ProfilePage} = require('../../../pages/ProfilePage.js');
            const p = new ProfilePage(page, app.contextPath);
            await p.goto('public');
            await L.editorsReady(page);
            o.first = await L.editors(page);
            await p.open('contact');
            await L.editorsReady(page);
            o.contact = await L.editors(page);
            await p.open('public');
            await L.editorsReady(page);
            o.back = await L.editors(page);
            await p.bioEditorBody('en').click();
            await page.keyboard.type(`Bio ${stamp}`);
            // leave the box, whose panel for the other language covers "Save"
            await p.heading.click();
            await page.locator('.localization_popover:visible').first().waitFor({state: 'hidden', timeout: 5000}).catch(() => {});
            await p.save();
            o.resize = await L.resizeTwice(page, errors);
            await p.goto('public');
            await L.editorsReady(page);
            o.saved = L.flat(await p.bioEditorBody('en').innerText());
            o.errors = [...errors];
        } finally {
            await close();
        }
    }
}

forEachApp(async (app) => {
    const out = {};
    const run = async (name, fn) => {
        try {
            out[name] = await fn();
        } catch (e) {
            out[name] = {failed: L.flat(e.message, 600)};
        }
    };
    if (MODE === 'neighbour') {
        await run('done', () => neighbour(app, out).then(() => true));
    } else if (MODE === 'toolbar') {
        await run('slow', () => toolbar(app, {slow: true}));
        await run('control', () => toolbar(app, {slow: false}));
        const strip = (o) => JSON.stringify({...o, slow: null, errors: null, error: null, events: null});
        out.same = strip(out.slow) === strip(out.control);
    } else {
        await run('closing', () => closing(app, {slow: true}));
        await run('closingControl', () => closing(app, {slow: false}));
        if (L.CASES[app.name].review) {
            await run('switching', () => switching(app, {slow: true}));
            await run('switchingControl', () => switching(app, {slow: false}));
        }
    }
    record(MODE, out);
    console.log(`${app.name} ${JSON.stringify(out, null, 1)}`);
});
