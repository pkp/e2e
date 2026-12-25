// Issue report check: docs/issues/pkp-lib-12983-workflow-menu-opens-section-scrolled-down.md (pkp/pkp-lib#12983)
//
// Takes the report's Steps on PKP's default test dataset (a dataset fleet), in a window of 1280 x 720:
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/workflow-menu-opens-section-scrolled-down/walk.js
//   PKP_E2E_LINE=stable-3_5_0 in front for 3.5.
// The fix's neighbour check, run alone with the fix in and out:
//   MODE=nb     a window opened over a section and closed, a menu group folded, the arrow keys and Enter, the
//               main navigation, one entry
//   MODE=more   the menu's other clicks (the open entry, a version group, "Create New Version") and the main
//               navigation: a group folded and unfolded, a low entry, the arrow keys
// The fix: fix.diff on main, fix-stable-3_5_0.diff on 3.5 (bin/try-fix.js apply | revert <diff> <apps>).
// No assertions: the facts go to walk-<app>.json and nb-<app>.json, each screen to a PNG.
const {forEachApp, launch, signIn, screen, shot, record, idle} = require('../../../probe');
const {CASES, menu, entry, read, box, wheel, toTop, press, openPublished} = require('./lib');

const line = (r) => `${r.pressed}: scrolled ${r.before.scrolledDown} -> ${r.after.scrolledDown}, heading in sight ${r.after.headingInSight}, entry moved ${r.entryMovedBy}, menu scrolled ${r.before.menuScrolled} -> ${r.after.menuScrolled}`;

async function steps(app, page, c) {
    const R = {};
    await openPublished(page, app, c, idle);
    R.step1 = await read(page);
    await shot(page, '1-opened', {viewport: true});

    R.step2 = await press(page, 'Contributors', idle);
    R.step2.screen = await screen(page);
    await shot(page, '2-contributors', {viewport: true});

    await toTop(page);
    R.step3 = await press(page, 'Title & Abstract', idle);
    R.step3.screen = await screen(page);
    await shot(page, '3-title', {viewport: true});

    await toTop(page);
    const last = entry(page, c.last);
    await wheel(page, 'section', 40, async () => (await read(page)).scrolledDown >= 200 && (await box(page, last)).inSight);
    await shot(page, '4-before', {viewport: true});
    R.step4 = await press(page, c.last, idle);
    R.step4.screen = await screen(page);
    await shot(page, '4-last', {viewport: true});

    for (const k of ['step2', 'step3', 'step4']) console.log(`${app.name} ${k} ${line(R[k])}`);
    record('walk', R);
}

async function neighbour(app, page, c) {
    const R = {};
    const part = async (name, fn) => {
        try { R[name] = await fn(); } catch (e) { R[name] = {error: e.message.slice(0, 300)}; }
        console.log(`${app.name} ${name} ${JSON.stringify(R[name])}`);
    };
    await openPublished(page, app, c, idle);

    // A window opened over the section and closed again leaves the section where the user had scrolled it.
    await part('windowOver', async () => {
        await toTop(page);
        await wheel(page, 'section', 100, async () => (await read(page)).scrolledDown >= 300);
        const before = (await read(page)).scrolledDown;
        await page.getByRole('button', {name: 'Activity Log', exact: true}).click();
        await page.locator('[role="dialog"]').nth(1).waitFor();
        await idle(page);
        await page.locator('[role="dialog"]').last().locator('.DialogClose, .pkpModalCloseButton').first().click();
        await page.waitForTimeout(1500);
        return {before, after: (await read(page)).scrolledDown};
    });

    // The menu's last group folded with the section scrolled to its end: the section stays.
    await part('fold', async () => {
        await wheel(page, 'section', 400, async () => { const r = await read(page); return r.scrolledDown >= r.canScroll - 1; });
        const group = menu(page).getByRole('link', {name: /^(Publication|Preprint)$/}).filter({visible: true}).last();
        // Where the menu scrolls by itself, roll it to the group; elsewhere the wheel moves the section, already at its end.
        for (const step of [40, -40]) await wheel(page, 'menu', step, async () => (await box(page, group)).inSight || step < 0 && (await read(page)).menuScrolled === 0);
        const b = await box(page, group);
        const before = await read(page);
        if (!b.inSight) return {groupInSight: false, scrolledDown: before.scrolledDown};
        await page.mouse.click(b.x + 80, b.y + b.h / 2);
        await page.waitForTimeout(1500);
        const after = await read(page);
        const out = {groupInSight: true, scrolledDown: [before.scrolledDown, after.scrolledDown], canScroll: [before.canScroll, after.canScroll]};
        const b2 = await box(page, group);
        await page.mouse.click(b2.x + 80, b2.y + b2.h / 2);
        await page.waitForTimeout(1500);
        return out;
    });

    // The menu walked with the arrow keys, top to bottom, keeps the highlighted entry in sight at three window
    // heights; Enter then opens the last entry's section.
    await part('keys', async () => {
        const out = {};
        for (const height of [720, 600, 500]) {
            await page.setViewportSize({width: 1280, height});
            await toTop(page);
            await menu(page).locator('[data-pc-section="header"]').filter({visible: true}).first().focus();
            const lost = new Set();
            const first = await page.evaluate(() => document.activeElement.id);
            let steps = 0;
            for (let last = null; steps < 45; steps++) {
                await page.keyboard.press('ArrowDown');
                await page.waitForTimeout(120);
                const at = await page.evaluate(() => {
                    const on = document.activeElement;
                    const id = on.getAttribute('aria-activedescendant');
                    const item = (id && document.getElementById(id)) || on;
                    const a = item.querySelector('a') || item;
                    const r = a.getBoundingClientRect();
                    const area = a.closest('.pkp-modal-scroll-container').getBoundingClientRect();
                    const box = a.closest('nav').firstElementChild.getBoundingClientRect();
                    return {id: item.id, entry: a.innerText.trim(), inSight: r.top >= Math.max(area.top, box.top) - 1 && r.bottom <= Math.min(area.bottom, box.bottom) + 1};
                });
                if (at.id === first || at.id === last) break;   // round again, or at the end
                last = at.id;
                if (!at.inSight) lost.add(at.entry);
            }
            out[height] = {steps, outOfSight: [...lost]};
        }
        await page.setViewportSize({width: 1280, height: 720});
        await page.keyboard.press('ArrowUp');
        await page.waitForTimeout(150);
        await page.keyboard.press('Enter');
        await idle(page);
        await page.waitForTimeout(600);
        const r = await read(page);
        out.enter = {section: r.section, headingInSight: r.headingInSight, scrolledDown: r.scrolledDown};
        return out;
    });
    await shot(page, 'nb-keys', {viewport: true});

    // The main navigation is the same component: its entry opens the view, the page and the menu stay put.
    await part('dashboard', async () => {
        await page.setViewportSize({width: 1280, height: 500});
        await page.goto(app.url('/index.php/publicknowledge/en/dashboard/editorial'));
        await idle(page);
        const at = () => page.evaluate(() => ({page: Math.round(window.scrollY), menu: Math.round(document.querySelector('#app-nav').firstElementChild.scrollTop)}));
        const link = page.locator('#app-nav').getByRole('link', {name: /Published$/}).filter({visible: true}).first();
        await page.mouse.move(100, 300);
        for (let i = 0; i < 40; i++) {
            const b = await link.boundingBox();
            if (b.y + b.height <= 495) break;
            await page.mouse.wheel(0, 40);
            await page.waitForTimeout(60);
        }
        const before = await at();
        const b = await link.boundingBox();
        await page.mouse.click(b.x + 80, b.y + b.height / 2);
        await idle(page);
        await page.waitForTimeout(600);
        return {before, after: await at(), view: new URL(page.url()).searchParams.get('currentViewId')};
    });
    record('nb', R);
}

// The main navigation in a low window: how far the page and the menu are scrolled.
const navAt = (page) => page.evaluate(() => ({page: Math.round(window.scrollY), menu: Math.round(document.querySelector('#app-nav').firstElementChild.scrollTop)}));

async function more(app, page, c) {
    const R = {};
    const part = async (name, fn) => {
        try { R[name] = await fn(); } catch (e) { R[name] = {error: e.message.slice(0, 300)}; }
        console.log(`${app.name} ${name} ${JSON.stringify(R[name])}`);
    };
    const click = async (target) => {
        const b = await box(page, target);
        const before = await read(page);
        await page.mouse.click(b.x + 80, b.y + b.h / 2);
        await idle(page);
        await page.waitForTimeout(1300);
        const after = await read(page);
        const e = await target.count() ? await box(page, target) : null;   // under a window opened by the click
        return {inSight: b.inSight, windows: await page.locator('[role="dialog"]').count(), scrolledDown: [before.scrolledDown, after.scrolledDown], menuScrolled: [before.menuScrolled, after.menuScrolled], entryY: [b.y, e && e.y], section: [before.section, after.section]};
    };
    await openPublished(page, app, c, idle);

    await part('openEntryAgain', async () => {
        await wheel(page, 'section', 40, async () => (await read(page)).scrolledDown >= 200);
        return click(entry(page, 'Title & Abstract'));
    });
    const group = entry(page, /^Version of Record 1\.0$/);
    if (await group.count()) {
        for (const name of ['versionOpened', 'versionFolded']) {
            await part(name, async () => { await toTop(page); return click(group); });
        }
        await part('createNewVersion', async () => {
            await toTop(page);
            const target = entry(page, 'Create New Version');
            await wheel(page, 'menu', 40, async () => (await box(page, target)).inSight);
            return click(target);
        });
        await shot(page, 'more-create-version', {viewport: true});
    }

    await page.setViewportSize({width: 1280, height: 500});
    await page.goto(app.url('/index.php/publicknowledge/en/dashboard/editorial'));
    await idle(page);
    const nav = page.locator('#app-nav');
    const roll = async (target) => {
        await page.mouse.move(100, 300);
        for (let i = 0; i < 60; i++) {
            const b = await target.boundingBox();
            if (b.y >= 48 && b.y + b.height <= 498) break;
            await page.mouse.wheel(0, b.y < 48 ? -40 : 40);
            await page.waitForTimeout(60);
        }
    };
    const navClick = async (target) => {
        await roll(target);
        const b = await target.boundingBox();
        const before = await navAt(page);
        const entries = () => nav.getByRole('link').filter({visible: true}).count();
        const shown = await entries();
        await page.mouse.click(b.x + 80, b.y + b.height / 2);
        await idle(page);
        await page.waitForTimeout(1300);
        const e = await target.boundingBox();
        return {entriesShown: [shown, await entries()], before, after: await navAt(page), entryY: [Math.round(b.y), Math.round(e.y)]};
    };
    const settings = nav.getByRole('link', {name: 'Settings', exact: true}).filter({visible: true}).first();
    await part('navGroupFirst', () => navClick(settings));
    await part('navGroupSecond', () => navClick(settings));
    await part('navLowEntry', () => navClick(nav.getByRole('link', {name: /Declined$/}).filter({visible: true}).first()));
    await part('navKeys', async () => {
        await nav.locator('[data-pc-section="header"]').filter({visible: true}).first().focus();
        const first = await page.evaluate(() => document.activeElement.id);
        const lost = new Set();
        let steps = 0;
        for (let last = null; steps < 80; steps++) {
            await page.keyboard.press('ArrowDown');
            await page.waitForTimeout(120);
            const at = await page.evaluate(() => {
                const on = document.activeElement;
                const id = on.getAttribute('aria-activedescendant');
                const item = (id && document.getElementById(id)) || on;
                const a = item.querySelector('a') || item;
                const r = a.getBoundingClientRect();
                return {id: item.id, entry: a.innerText.replace(/\s+/g, ' ').trim(), inSight: r.top >= 47 && r.bottom <= window.innerHeight + 1};
            });
            if (at.id === first || at.id === last) break;
            last = at.id;
            if (!at.inSight) lost.add(at.entry);
        }
        return {steps, outOfSight: [...lost], at: await navAt(page)};
    });
    record('more', R);
}

forEachApp(async (app) => {
    const {page, close} = await launch(app);
    try {
        await page.setViewportSize({width: 1280, height: 720});
        await signIn(page, 'dbarnes', {contextPath: 'publicknowledge'});
        await ({nb: neighbour, more}[process.env.MODE] || steps)(app, page, CASES[app.name]);
    } finally {
        await close();
    }
});
