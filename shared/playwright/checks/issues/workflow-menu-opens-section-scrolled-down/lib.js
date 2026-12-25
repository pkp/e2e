// Helpers of the walk beside it; runs nothing when required.

// The published submission of the default dataset with the longest menu, and the menu's last long section.
const CASES = {
    ojs: {id: 1, title: 'Signalling Theory Dividends', last: /^(Publication Settings|Issue)$/},
    omp: {id: 5, title: 'Bomb Canada', last: /^Catalog Entry$/},
    ops: {id: 3, title: 'Computer Skill Requirements', last: /^Preprint entry$/i},
};

const menu = (page) => page.locator('.pkp-modal-scroll-container nav').first();
const entry = (page, name) => menu(page).getByRole('link', {name, exact: true}).filter({visible: true}).last();

// Where the submission window stands: how far its scrolling area and its menu are scrolled, and whether the
// section's heading is in sight.
const read = (page) => page.evaluate(() => {
    const area = document.querySelector('.pkp-modal-scroll-container');
    const a = area.getBoundingClientRect();
    const h = area.querySelector('h2');
    const r = h.getBoundingClientRect();
    const nav = area.querySelector('nav');
    const list = nav.firstElementChild;
    const on = [...nav.querySelectorAll('a')].find((x) => x.className.includes('bg-selection-dark') && x.getClientRects().length);
    return {
        section: h.innerText.trim(),
        headingInSight: r.top >= a.top - 1 && r.bottom <= a.bottom + 1,
        scrolledDown: Math.round(area.scrollTop),
        canScroll: area.scrollHeight - area.clientHeight,
        areaHeight: area.clientHeight,
        menuHeight: Math.round(nav.getBoundingClientRect().height),
        menuScrolled: Math.round(list.scrollTop),
        selected: on && on.innerText.trim(),
        focus: `${document.activeElement.tagName} ${document.activeElement.getAttribute('role') || ''}`.trim(),
    };
});

const box = async (page, target) => {
    const b = await target.boundingBox();
    const a = await page.locator('.pkp-modal-scroll-container').first().boundingBox();
    return b && {x: b.x, y: Math.round(b.y), h: b.height, inSight: b.y >= a.y - 1 && b.y + b.height <= a.y + a.height + 1, area: a};
};

// The mouse wheel over the menu or over the section, a notch at a time, until `done` says so.
async function wheel(page, over, step, done) {
    const a = await page.locator('.pkp-modal-scroll-container').first().boundingBox();
    await page.mouse.move(a.x + (over === 'menu' ? 100 : a.width - 40), a.y + 150);
    for (let i = 0; i < 80 && !(await done()); i++) {
        await page.mouse.wheel(0, step);
        await page.waitForTimeout(60);
    }
}
const toTop = (page) => wheel(page, 'section', -200, async () => (await read(page)).scrolledDown === 0);

// Presses a menu entry with the mouse where it stands, scrolling over the menu first only when it is out of sight.
async function press(page, name, idle) {
    const target = entry(page, name);
    await wheel(page, 'menu', 40, async () => (await box(page, target)).inSight);
    const before = await read(page);
    const b = await box(page, target);
    await page.mouse.click(b.x + 80, b.y + b.h / 2);
    await idle(page);
    await page.waitForTimeout(600);
    const after = await read(page);
    const e = await box(page, target);
    return {pressed: await target.innerText(), before, after, entryY: [b.y, e.y], entryMovedBy: e.y - b.y};
}

// Dashboard, the "Published" view, "View" in the submission's row.
async function openPublished(page, app, c, idle) {
    await page.goto(app.url('/index.php/publicknowledge/en/dashboard/editorial'));
    await idle(page);
    await page.locator('#app-nav').getByRole('link', {name: /Published$/}).filter({visible: true}).first().click();
    await idle(page);
    const row = page.getByRole('row').filter({hasText: c.title}).first();
    await row.getByRole('button', {name: /^View/}).or(row.getByRole('link', {name: /^View/})).first().click();
    await entry(page, 'Contributors').waitFor();
    await idle(page);
    await page.waitForTimeout(800);
}

module.exports = {CASES, menu, entry, read, box, wheel, toTop, press, openPublished};
