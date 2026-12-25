// Helpers of walk.js beside this file (pkp/pkp-lib#12645, the skip links of the public pages).
// Requiring this file runs nothing. enableAnnouncements and addAnnouncement are cut-down copies of
// ../sitemap-lists-expired-announcements/lib.js, so this folder stands alone.
const {idle} = require('../../../probe');

const T = 30_000;
const CTX = '/index.php/publicknowledge';
const flat = (s, n = 90) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

// What holds the keyboard focus (through SkipTo.js's shadow root when the pull request is in), and the part of
// the page it is in.
const focused = (page) => page.evaluate(() => {
    let e = document.activeElement;
    while (e && e.shadowRoot && e.shadowRoot.activeElement) e = e.shadowRoot.activeElement;
    const r = e.getBoundingClientRect();
    const words = (e.innerText || e.getAttribute('aria-label') || e.getAttribute('alt') || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    const part = !e.closest ? null
        : e.closest('.cmp_skip_to_content') ? 'the skip links'
        : e.closest('.pkp_site_nav_menu') ? 'the navigation menu'
        : e.closest('section.homepage_about') ? 'about the context'
        : e.closest('section.cmp_announcements') ? 'the announcements'
        : e.closest('section.current_issue') ? 'the current issue'
        : e.closest('.pkp_structure_main, #app-main') ? 'the main content'
        : e.closest('.pkp_structure_footer_wrapper') ? 'the footer'
        : e.closest('header') ? 'the header' : 'none of them';
    return {
        element: e.tagName.toLowerCase() + (e.id ? `#${e.id}` : '') + (e === document.body ? '' : e.className && typeof e.className === 'string' ? `.${e.className.split(' ')[0]}` : ''),
        words: e === document.body ? '' : words,
        part: e === document.body ? 'none (the page itself)' : part,
        top: Math.round(r.top), scrollY: Math.round(window.scrollY),
        tabindexLeft: [...document.querySelectorAll('[tabindex="-1"]')].filter((x) => x.closest('.pkp_structure_page')).length,
    };
});

// The browser's accessibility tree: the nodes it calls focused, the page itself left out.
async function treeFocus(page) {
    const cdp = await page.context().newCDPSession(page);
    try {
        const {nodes} = await cdp.send('Accessibility.getFullAXTree');
        return nodes.filter((n) => (n.properties || []).some((p) => p.name === 'focused' && p.value.value) && n.role.value !== 'RootWebArea')
            .map((n) => `${n.role.value} "${flat(n.name && n.name.value)}"`);
    } finally {
        await cdp.detach().catch(() => {});
    }
}

// How the tree lists the empty anchor a link leads to.
async function anchorInTree(page, id) {
    const cdp = await page.context().newCDPSession(page);
    try {
        const {root} = await cdp.send('DOM.getDocument', {depth: 0});
        const {nodeId} = await cdp.send('DOM.querySelector', {nodeId: root.nodeId, selector: `#${id}`});
        if (!nodeId) return 'no such element';
        const {nodes} = await cdp.send('Accessibility.getPartialAXTree', {nodeId, fetchRelatives: false});
        return nodes[0].ignored ? 'left out of the tree' : `${nodes[0].role.value} "${flat(nodes[0].name && nodes[0].name.value)}"`;
    } finally {
        await cdp.detach().catch(() => {});
    }
}

// From the top of a freshly opened page: Tab until the link reads `words`, Enter, read the focus, Tab, read it again.
// With SkipTo.js in, the one button and its menu stand in for the links: `item` is the menu's entry.
async function follow(page, address, words, item, {shots, file, prepare} = {}) {
    await page.goto(address);
    await idle(page).catch(() => {});
    await page.waitForTimeout(400);
    if (prepare) await prepare();
    const seen = [];
    for (let i = 0; i < 8; i++) {
        await page.keyboard.press('Tab');
        await page.waitForTimeout(100);
        const f = await focused(page);
        seen.push(f.words);
        if (f.part === 'none of them' && /skip/i.test(f.element + f.words)) {
            await page.keyboard.press('Enter');
            await page.waitForTimeout(400);
            const menu = await page.evaluate(() => {
                const host = [...document.querySelectorAll('*')].find((e) => e.shadowRoot && e.shadowRoot.querySelector('[role^="menuitem"]'));
                return host ? [...host.shadowRoot.querySelectorAll('[role="menu"] [role^="menuitem"], [role="menu"] [role="separator"]')].map((e) => (e.getAttribute('role') === 'separator' ? '-- ' : '') + e.textContent.replace(/\s+/g, ' ').trim()) : null;
            });
            if (shots) await shots(`${file}-menu`, {viewport: true});
            const out = {link: null, button: f.words, menu};
            const at = (menu || []).filter((m) => !m.startsWith('-- ')).findIndex((m) => item.test(m));
            if (at < 0) return {...out, missing: String(item)};
            for (let k = 0; k < at; k++) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(60); }
            out.pressed = (await focused(page)).words;
            await page.keyboard.press('Enter');
            await page.waitForTimeout(2500);   // its highlight runs first
            return {...out, ...await after(page, shots, file)};
        }
        if (words.test(f.words)) {
            await page.keyboard.press('Enter');
            await page.waitForTimeout(900);
            return {link: f.words, ...await after(page, shots, file)};
        }
        if (f.part !== 'the skip links') break;
    }
    return {link: null, seen};
}

async function after(page, shots, file) {
    const out = {focus: await focused(page), tree: await treeFocus(page), address: page.url().split('#')[1] || ''};
    if (shots) await shots(file, {viewport: true});
    await page.keyboard.press('Tab');
    await page.waitForTimeout(150);
    out.nextTab = await focused(page);
    return out;
}

// A mouse press on a line in the middle of the text (links before it and after it), then Tab: the next link
// should come after the press.
const LINES = 'h1, h2, h3, .author, .date';
async function pressThenTab(page) {
    const at = await page.evaluate((LINES) => {
        const main = document.querySelector('.pkp_structure_main');
        const links = [...main.querySelectorAll('a[href]')].filter((a) => a.getClientRects().length);
        const heads = [...main.querySelectorAll(LINES)];
        const side = (h, bit) => links.filter((a) => h.compareDocumentPosition(a) & bit).length;
        return heads.map((h, i) => ({i, ok: h.getClientRects().length && h.offsetHeight > 5 && !h.querySelector('a, button') && !h.closest('a, button') && h.innerText.trim() && side(h, 2) && side(h, 4)})).filter((x) => x.ok).pop();
    }, LINES);
    const heading = page.locator('.pkp_structure_main').locator(LINES).nth(at.i);
    await heading.scrollIntoViewIfNeeded();
    const b = await heading.boundingBox();
    const y0 = b.y + await page.evaluate(() => window.scrollY);
    await page.mouse.click(b.x + 10, b.y + b.height / 2);
    await page.waitForTimeout(150);
    const onPress = await focused(page);
    await page.keyboard.press('Tab');
    await page.waitForTimeout(150);
    const f = await focused(page);
    return {pressed: flat(await heading.innerText()), focusOnPress: onPress.element, tab: f.words, movedOn: f.top + f.scrollY > y0};
}

async function enableAnnouncements(app, page) {
    await page.goto(app.url(`${CTX}/en/management/settings/website#setup/announcements`));
    await idle(page).catch(() => {});
    const setupTab = page.locator('#setup-button').first();
    await setupTab.waitFor({state: 'visible', timeout: T});
    if ((await setupTab.getAttribute('aria-selected')) !== 'true') await setupTab.click();
    await page.locator('#setup').first().getByRole('tab', {name: 'Announcements', exact: true}).click();
    const panel = page.locator('#setup').first().locator('[role="tabpanel"]:visible').first();
    await panel.getByRole('checkbox', {name: 'Enable announcements', exact: true}).check();
    const onHome = panel.locator('input[name="numAnnouncementsHomepage"]');
    if (await onHome.count()) await onHome.fill('2');
    await panel.getByRole('button', {name: 'Save', exact: true}).click();
    await panel.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({state: 'visible', timeout: T});
}

async function addAnnouncement(app, page, title) {
    await page.goto(app.url(`${CTX}/en/management/settings/announcements`));
    await idle(page).catch(() => {});
    const list = page.locator('main .listPanel').first();
    await list.getByRole('button', {name: 'Add Announcement', exact: true}).click();
    const dialog = page.getByRole('dialog', {name: 'Add Announcement'});
    await dialog.locator('input[name="title-en"]').fill(title);
    await dialog.getByRole('button', {name: 'Save', exact: true}).click();
    await dialog.waitFor({state: 'detached', timeout: T});
}

// Settings › Website › "Appearance" › "Theme": "Show the journal (press, server) summary on the homepage."
async function showSummary(app, page) {
    await page.goto(app.url(`${CTX}/en/management/settings/website`));
    await idle(page).catch(() => {});
    const top = page.locator('#appearance-button');
    if ((await top.getAttribute('aria-selected')) !== 'true') await top.click();
    await page.locator('#appearance').first().getByRole('tab', {name: 'Theme', exact: true}).click();
    const panel = page.locator('#appearance').first().locator('[role="tabpanel"]:visible').first();
    await panel.getByRole('checkbox', {name: /^Show the (journal|press|server) summary on the homepage\.$/}).check();
    await panel.getByRole('button', {name: 'Save', exact: true}).click();
    await panel.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({state: 'visible', timeout: T});
}

module.exports = {CTX, flat, focused, treeFocus, anchorInTree, follow, pressThenTab, enableAnnouncements, addAnnouncement, showSummary};
