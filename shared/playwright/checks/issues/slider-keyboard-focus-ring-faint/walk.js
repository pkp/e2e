// Kept walk of docs/issues/pkp-lib-13838-slider-keyboard-focus-ring-faint.md (pkp/pkp-lib#13838).
// On PKP's default test dataset the editor `dbarnes` reaches the sliders with the Tab key: the four
// reminder sliders of Settings › Workflow › Review › "Setup" (OJS, OMP) and "Days since last activity"
// in the dashboard's "Filters" (all three). Per handle it records role, name and value, what the arrow
// keys do, and how far the focus mark stands out, measured on the rendered pixels. Nothing is saved.
//   PROBE_FEATURE=issues PROBE_AGENT=walk node bin/probe.js all shared/playwright/checks/issues/slider-keyboard-focus-ring-faint/walk.js
// `walk.js neighbour` alone: the handle at rest and under the mouse, the focus of a radio button or
// checkbox and of a slider's number box in the same form, the skip link, and the "Filters" window's
// title and "Close" button. `walk.js firefox`: the first slider in Firefox.
// `walk.js forced`: the first slider in forced colours (Windows High Contrast), in Chromium and in
// Firefox: at rest, pressed with the mouse, focused with Tab, pressed again.
// PKP_E2E_LINE=stable-3_5_0 in front for 3.5.
const fs = require('fs');
const crypto = require('crypto');
const {forEachApp, launch, signIn, screen, shot, record, idle, outFile} = require('../../../probe');
const K = require('./lib.js');

const MODE = process.argv.slice(2).find((a) => ['neighbour', 'firefox', 'forced'].includes(a)) || process.env.WALK || 'steps';
const REMINDERS = [
    'Review Request Response - Before Due Date',
    'Review Request Response - After Due Date',
    'Review Submission - Before Due Date',
    'Review Submission - After Due Date',
];
const DAYS = 'Days since last activity';
const isSlider = (f) => f.role === 'slider';

async function openReviewSetup(page, app) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/settings/workflow`));
    await page.getByRole('tab', {name: 'Review', exact: true}).click();
    await page.locator('#reviewSetup-button').click();
    await page.getByRole('slider', {name: REMINDERS[0], exact: true}).waitFor();
    await idle(page);
}

async function openFilters(page, app) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial`));
    const button = page.getByRole('button', {name: 'Filters', exact: true});
    await button.waitFor();
    await idle(page);
    await button.focus();
    await page.keyboard.press('Enter');
    await page.getByRole('slider', {name: DAYS, exact: true}).waitFor();
    await idle(page);
}

/** Tab to the slider of this name and measure its focus mark; the handle is pictured before the Tab too. */
async function measure(page, app, name, file, go) {
    const handle = page.getByRole('slider', {name, exact: true});
    const clip = await K.clipOf(handle);
    const box = await handle.boundingBox();
    const before = await K.picture(page, clip);
    const walked = await go();
    const moved = await handle.boundingBox();
    if (moved.y !== box.y || moved.x !== box.x) walked.scrolled = {from: box, to: moved};
    const after = await K.picture(page, clip);
    fs.writeFileSync(outFile(`${file}-rest.png`), before);
    fs.writeFileSync(outFile(`${file}-focus.png`), after);
    return {name, size: `${box.width} x ${box.height}`, ...walked, mark: await K.focusMark(page.context(), before, after, clip, box)};
}

async function keys(page) {
    const read = async () => {
        const f = await K.focused(page);
        return `${f.now} / ${f.text}`;
    };
    const out = {start: await read()};
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    out['Right Arrow x3'] = await read();
    await page.keyboard.press('ArrowLeft');
    out['Left Arrow'] = await read();
    await page.keyboard.press('End');
    out.End = await read();
    await page.keyboard.press('Home');
    out.Home = await read();
    return out;
}

async function steps(app, page, facts) {
    if (app.name !== 'ops') {
        await openReviewSetup(page, app);
        const heading = page.getByText('Set Reminders for Review', {exact: true}).first();
        await heading.scrollIntoViewIfNeeded();
        facts.reminders = [];
        for (const [i, name] of REMINDERS.entries()) {
            facts.reminders.push(
                await measure(page, app, name, `reminder-${i + 1}`, async () => {
                    if (i === 0) await heading.click();
                    return K.tabTo(page, (f) => isSlider(f) && f.name.startsWith(name));
                })
            );
            if (i === 0) {
                await shot(page, 'review-setup-first-slider-focused', {viewport: true});
                facts.reminderKeys = await keys(page);
            }
        }
        record('review-setup', await screen(page));
    }
    await openFilters(page, app);
    facts.days = await measure(page, app, DAYS, 'days', () => K.tabTo(page, (f) => isSlider(f)));
    await shot(page, 'filters-slider-focused', {viewport: true});
    facts.daysKeys = await keys(page);
    record('filters', await screen(page));
}

const sha = (png) => crypto.createHash('sha1').update(png).digest('hex').slice(0, 12);

/** The focus mark of whatever `go` brings the focus to, against the same spot without the focus. */
async function markOf(page, go, file) {
    await go();
    const at = await K.focused(page);
    const el = page.locator(':focus');
    const clip = await K.clipOf(el);
    const box = await el.boundingBox();
    const after = await K.picture(page, clip);
    fs.writeFileSync(outFile(`${file}-focus.png`), after);
    // The same spot with the mark alone taken off: the element stays where it is, focused or not.
    await el.evaluate((e) => {
        e.dataset.was = e.getAttribute('style') || '';
        e.style.setProperty('box-shadow', 'none', 'important');
        e.style.setProperty('outline', 'none', 'important');
    });
    const before = await K.picture(page, clip);
    await el.evaluate((e) => {
        e.setAttribute('style', e.dataset.was);
        delete e.dataset.was;
    });
    return {at, mark: await K.focusMark(page.context(), before, after, clip, box)};
}

async function neighbour(app, page, facts) {
    if (app.name !== 'ops') {
        await openReviewSetup(page, app);
        const handle = page.getByRole('slider', {name: REMINDERS[0], exact: true});
        const clip = await K.clipOf(handle);
        const rest = await K.picture(page, clip);
        facts.handleAtRest = sha(rest);
        // Pressed with the mouse, then the pointer moved away: no focus mark belongs here.
        const box = await handle.boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.up();
        await page.mouse.move(5, 5);
        const f = await K.focused(page);
        facts.handleAfterMouse = {focused: f && f.role, focusVisible: f && f.focusVisible, now: f && f.now, sameAsAtRest: sha(await K.picture(page, clip)) === sha(rest)};
        // A radio button or checkbox of the same form, reached backwards from the first slider.
        await page.getByText('Set Reminders for Review', {exact: true}).first().click();
        facts.radio = await markOf(page, () => K.tabTo(page, (x) => ['radio', 'checkbox'].includes(x.type), {key: 'Shift+Tab'}), 'radio');
        // The number box beside the slider (main only), one Tab further than the handle.
        if (await page.getByRole('spinbutton', {name: REMINDERS[0], exact: true}).count()) {
            await page.getByText('Set Reminders for Review', {exact: true}).first().click();
            facts.numberBox = await markOf(page, () => K.tabTo(page, (x) => x.type === 'number'), 'number-box');
        }
    }
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial`));
    await page.getByRole('button', {name: 'Filters', exact: true}).waitFor();
    await idle(page);
    facts.skipLink = await markOf(page, () => page.keyboard.press('Tab'), 'skip-link');
    await openFilters(page, app);
    facts.filtersTitle = await markOf(page, async () => {}, 'filters-title');
    facts.filtersClose = await markOf(page, () => page.keyboard.press('Shift+Tab'), 'filters-close');
}

/** A Firefox window with the session of `page`. */
async function openFirefox(app, page) {
    const {firefox} = require('@playwright/test');
    const browser = await firefox.launch();
    const context = await browser.newContext({baseURL: app.baseURL, viewport: {width: 1280, height: 900}, reducedMotion: 'reduce', storageState: await page.context().storageState()});
    const fx = await context.newPage();
    fx.setDefaultTimeout(60_000);
    return {fx, browser};
}

const outlineOf = (handle) =>
    handle.evaluate((e) => {
        const s = getComputedStyle(e);
        return `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor} offset ${s.outlineOffset}`;
    });

/** The first slider of the page in forced colours. */
async function forced(app, page, prefix) {
    await page.emulateMedia({forcedColors: 'active', reducedMotion: 'reduce'});
    const ops = app.name === 'ops';
    await (ops ? openFilters : openReviewSetup)(page, app);
    const name = ops ? DAYS : REMINDERS[0];
    const handle = page.getByRole('slider', {name, exact: true});
    const clip = await K.clipOf(handle);
    const box = await handle.boundingBox();
    const start = () => (ops ? page.locator('[data-cy="sidemodal-header"] h1') : page.getByText('Set Reminders for Review', {exact: true}).first()).click();
    await start();
    const rest = await K.picture(page, clip);
    const out = {active: await page.evaluate(() => matchMedia('(forced-colors: active)').matches), restOutline: await outlineOf(handle), rest: sha(rest)};
    fs.writeFileSync(outFile(`${prefix}-rest.png`), rest);
    const press = async () => {
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.up();
        await page.mouse.move(5, 5);
        const f = await K.focused(page);
        return {focused: f && f.role, focusVisible: f && f.focusVisible, now: f && f.now, outline: await outlineOf(handle), sameAsAtRest: sha(await K.picture(page, clip)) === out.rest};
    };
    out.mouse = await press();
    await start();
    out.walked = await K.tabTo(page, isSlider);
    const after = await K.picture(page, clip);
    fs.writeFileSync(outFile(`${prefix}-focus.png`), after);
    out.focusOutline = await outlineOf(handle);
    out.mark = await K.focusMark(page.context(), rest, after, clip, box);
    // Pressed again once the keyboard has been used on the page: the browser may count this as :focus-visible.
    await start();
    out.mouseAfterKeyboard = await press();
    return out;
}

forEachApp(async (app) => {
    const facts = {app: app.name, mode: MODE};
    const {page, close} = await launch(app);
    try {
        await signIn(page, 'dbarnes');
        if (MODE === 'forced') {
            facts.chromium = await forced(app, page, 'forced-chromium');
            const {fx, browser} = await openFirefox(app, page);
            facts.firefox = await forced(app, fx, 'forced-firefox');
            await browser.close();
        } else if (MODE === 'firefox') {
            const {fx, browser} = await openFirefox(app, page);
            facts.browser = `Firefox ${browser.version()}`;
            if (app.name === 'ops') {
                await openFilters(fx, app);
                facts.days = await measure(fx, app, DAYS, 'fx-days', () => K.tabTo(fx, isSlider));
            } else {
                await openReviewSetup(fx, app);
                const heading = fx.getByText('Set Reminders for Review', {exact: true}).first();
                facts.reminder = await measure(fx, app, REMINDERS[0], 'fx-reminder', async () => {
                    await heading.click();
                    return K.tabTo(fx, isSlider);
                });
            }
            facts.keys = await keys(fx);
            await browser.close();
        } else {
            await (MODE === 'neighbour' ? neighbour : steps)(app, page, facts);
        }
    } catch (error) {
        facts.stopped = String(error).slice(0, 600);
        await shot(page, `stopped-${MODE}`, {viewport: true}).catch(() => {});
        process.exitCode = 1;
    } finally {
        record(`facts-${MODE}`, facts);
        console.log(JSON.stringify(facts, null, 1));
        await close();
    }
});
