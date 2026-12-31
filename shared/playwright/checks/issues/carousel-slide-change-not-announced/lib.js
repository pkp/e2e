// Helpers of walk.js here. Requiring this file runs nothing.
const {idle} = require('../../../probe');
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Settings › Website › one top tab, then one of its side tabs. */
async function openWebsite(page, app, top, side) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/settings/website`));
    await idle(page);
    const tab = page.locator(`#${top}-button`).first();
    await tab.waitFor({timeout: T});
    if ((await tab.getAttribute('aria-selected')) !== 'true') await tab.click();
    if (side) await page.locator(`#${top}`).first().getByRole('tab', {name: side, exact: true}).click();
    await idle(page);
}

/** "Add Highlight" on the open Highlights tab; returns the save's status. */
async function addHighlight(page, {title, url, label}) {
    await page.locator('.highlightsListPanel').getByRole('button', {name: 'Add Highlight', exact: true}).click();
    const d = page.getByRole('dialog', {name: 'Add Highlight'});
    const save = d.getByRole('button', {name: 'Save', exact: true});
    await save.waitFor({timeout: T});
    await idle(page);
    const body = d.locator('#highlight-title-control-en_ifr').contentFrame().locator('body[contenteditable="true"]');
    await body.waitFor({timeout: T});
    await body.click();
    await page.keyboard.type(title, {delay: 20});
    await d.locator('#highlight-url-control').fill(url);
    await d.locator('#highlight-urlText-control-en').fill(label);
    const saved = page.waitForResponse((r) => /\/api\/v1\/highlights/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await save.click();
    const status = (await saved).status();
    await d.waitFor({state: 'hidden', timeout: T});
    await page.locator('.highlightsListPanel').getByText(title, {exact: true}).first().waitFor({timeout: T});
    await sleep(600); // the closed window still counts as open for 450 ms (patterns.md 4f)
    return status;
}

/** Plugins: tick "Eidos"; Appearance › "Theme": choose it, "Save"; tick its home page
 * blocks "Highlights" and "Recent issues", "Save". Empties the checkout's compiled templates: exclusive lock. */
async function useEidos(page, app) {
    await openWebsite(page, app, 'plugins');
    const box = page.locator('tr.gridRow').filter({hasText: 'Eidos'}).locator('input[type=checkbox]').first();
    await box.waitFor({timeout: T});
    if (!(await box.isChecked())) { await box.click(); await idle(page); }
    await openWebsite(page, app, 'appearance', 'Theme');
    const panel = page.locator('#theme');
    const save = async () => {
        const saved = page.waitForResponse((r) => /\/theme$/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
        await panel.getByRole('button', {name: 'Save', exact: true}).click();
        const status = (await saved).status();
        await idle(page);
        return status;
    };
    await panel.locator('select').first().selectOption({label: 'Eidos'});
    const out = {theme: await save()};
    // The theme's own options show once it is the saved theme.
    await openWebsite(page, app, 'appearance', 'Theme');
    for (const block of ['highlights', 'recent-issues']) {
        const tick = panel.locator(`input[type=checkbox][value$="homepage-blocks.${block}"], input[type=checkbox][value="${block}"]`).first();
        await tick.waitFor({timeout: T});
        if (!(await tick.isChecked())) await tick.check();
    }
    out.blocks = await save();
    return out;
}

/** OJS: publishes the dataset's issue 2 and adds three published issues, so "Recent Issues" has five slides. Takes up where a stopped run left. */
async function addIssues(page, app) {
    const {IssuesAdmin} = require('../../../pages/IssuesPages.js');
    const issues = new IssuesAdmin(page, app.contextPath);
    const listed = async (tab, name) => {
        await issues.goto(tab);
        return (await issues.rows(tab).getByRole('link', {name, exact: true}).count()) > 0;
    };
    const publish = async (name) => {
        if (!(await listed('Future Issues', name))) return;
        const win = await issues.openPublish(name);
        await win.mailBox().uncheck();
        await win.ok();
    };
    await publish('Vol. 2 No. 1 (2015)');
    for (const number of [1, 2, 3]) {
        const title = `lt31e ${number}`, name = `Vol. 3 No. ${number} (2016): ${title}`;
        if (!(await listed('Back Issues', name)) && !(await listed('Future Issues', name))) {
            const {form} = await issues.openCreate();
            await form.volumeBox().fill('3');
            await form.numberBox().fill(String(number));
            await form.yearBox().fill('2016');
            await form.titleBox().fill(title);
            await form.save();
            await sleep(500);
        }
        await publish(name);
    }
}

/** From the top of the page, Tab as a person does until the focus is on `selector`; every stop in the carousel. */
async function tabTo(page, scope, selector) {
    const stops = [];
    for (let i = 0; i < 60; i++) {
        await page.keyboard.press('Tab');
        await sleep(400);
        const at = await page.evaluate(([sc, sel]) => {
            const el = document.activeElement, root = document.querySelector(sc);
            if (!root.contains(el)) return null;
            const box = root.querySelector('.swiper').getBoundingClientRect();
            const shown = [...root.querySelectorAll('li.swiper-slide')].filter((s) => { const r = s.getBoundingClientRect(), mid = (r.left + r.right) / 2; return mid > box.left && mid < box.right; });
            const slide = el.closest('li.swiper-slide');
            return {on: slide ? `${slide.querySelector('h3').textContent.trim()}: ${el.textContent.trim()}` : el.getAttribute('aria-label'),
                shown: shown.map((s) => s.querySelector('h3').textContent.trim()), nextDisabled: root.querySelector('.swiper-button-next').disabled, there: el.matches(sel)};
        }, [scope, selector]);
        if (!at) { if (stops.length) return {reached: false, stops}; continue; }
        const {there, ...stop} = at;
        stops.push(stop);
        if (there) return {reached: true, stops};
    }
    return {reached: false, stops};
}

/**
 * Logs, from here on, every change of text or nodes inside a live region (what a screen reader is given to
 * read out) in window.liveLog. Changes of attributes and styles are counted apart: they are not read out.
 */
const watchLiveRegions = (page) => page.evaluate(() => {
    const LIVE = '[aria-live]:not([aria-live="off"]), [role=status], [role=alert], [role=log]';
    window.liveLog = [];
    window.liveAttributeChanges = 0;
    new MutationObserver((list) => {
        for (const m of list) {
            const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
            const region = el && el.closest(LIVE);
            if (!region) continue;
            if (m.type === 'attributes') { window.liveAttributeChanges++; continue; }
            window.liveLog.push({region: `${region.tagName.toLowerCase()}.${region.className} (${region.getAttribute('aria-live') || region.getAttribute('role')})`,
                text: region.textContent.replace(/\s+/g, ' ').trim().slice(0, 200)});
        }
    }).observe(document.body, {subtree: true, childList: true, characterData: true, attributes: true});
});

/** The carousel as it stands, and what the live regions were given since the last read. */
const read = (page, scope) => page.evaluate((sel) => {
    const flat = (t) => t.replace(/\s+/g, ' ').trim();
    const root = document.querySelector(sel);
    const box = root.querySelector('.swiper').getBoundingClientRect();
    const slides = [...root.querySelectorAll('li.swiper-slide')];
    const inView = (s) => { const r = s.getBoundingClientRect(), mid = (r.left + r.right) / 2; return mid > box.left && mid < box.right; };
    const el = document.activeElement;
    const arrow = (c) => { const b = root.querySelector(c); return {name: b.getAttribute('aria-label'), disabled: b.disabled, ariaDisabled: b.getAttribute('aria-disabled'), shown: getComputedStyle(b).display !== 'none'}; };
    const out = {
        inView: slides.filter(inView).map((s) => flat(s.querySelector('h3').textContent)),
        active: slides.filter((s) => s.classList.contains('swiper-slide-active')).map((s) => flat(s.querySelector('h3').textContent)),
        slideNames: slides.map((s) => s.getAttribute('aria-label')),
        hiddenSlides: slides.filter((s) => s.closest('[aria-hidden=true], [inert], [hidden]') || getComputedStyle(s).visibility === 'hidden').length,
        prev: arrow('.swiper-button-prev'), next: arrow('.swiper-button-next'),
        focus: !el || el === document.body ? 'body' : `${el.tagName.toLowerCase()} "${flat(el.getAttribute('aria-label') || el.textContent).slice(0, 60)}"`,
        regions: [...document.querySelectorAll('[aria-live], [role=status], [role=alert], [role=log]')].map((r) =>
            `${r.tagName.toLowerCase()}.${r.className} ${r.getAttribute('aria-live') || r.getAttribute('role')}: "${flat(r.textContent).slice(0, 160)}"`),
        announced: window.liveLog ? window.liveLog.splice(0) : null,
        attributeChangesInRegions: window.liveAttributeChanges,
    };
    window.liveAttributeChanges = 0;
    return out;
}, scope);

module.exports = {T, sleep, openWebsite, addHighlight, useEidos, addIssues, tabTo, watchLiveRegions, read};
