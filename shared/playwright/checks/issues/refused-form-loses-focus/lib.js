// Helpers of walk.js beside this file (pkp/pkp-lib#12599, a refused Vue form and the keyboard focus).
// Requiring this file runs nothing.
const {idle} = require('../../../probe');

const T = 30_000;
const L = (app) => (app.line && /3_[34]/.test(app.line) ? '' : '/en');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 200) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** What has the keyboard focus, and in which part of the form it stands. */
const focused = (page) => page.evaluate(() => {
    const e = document.activeElement;
    const y = Math.round(window.scrollY);
    if (!e || e === document.body) return {on: 'body', scrollY: y};
    const words = (e.innerText || e.getAttribute('aria-label') || e.getAttribute('name') || e.title || '').replace(/\s+/g, ' ').trim().slice(0, 70);
    const r = e.getBoundingClientRect();
    return {
        on: `${e.tagName.toLowerCase()} "${words}"`,
        part: e.closest('.pkpFormErrors') ? 'the error line'
            : e.closest('.pkpFormPage__footer') ? 'the form\'s foot'
            : e.closest('.pkpForm') ? 'the form' : e.closest('header') ? 'the header' : e.closest('nav') ? 'the side menu' : 'outside the form',
        disabled: !!e.disabled,
        inView: r.bottom > 0 && r.top < window.innerHeight,
        scrollY: y,
    };
});

/** The nodes Chromium's accessibility tree calls focused, the page itself left out. */
async function treeFocus(page) {
    const cdp = await page.context().newCDPSession(page);
    try {
        const {nodes} = await cdp.send('Accessibility.getFullAXTree');
        return nodes.filter((n) => (n.properties || []).some((p) => p.name === 'focused' && p.value.value) && n.role.value !== 'RootWebArea')
            .map((n) => `${n.role.value} "${flat(n.name && n.name.value, 90)}"`);
    } finally {
        await cdp.detach().catch(() => {});
    }
}

/** Press Tab until `there(focus)` holds; the number of presses, or null. */
async function tabTo(page, there, max = 120) {
    for (let i = 1; i <= max; i++) {
        await page.keyboard.press('Tab');
        if (there(await focused(page))) return i;
    }
    return null;
}
const onButton = (name) => (f) => f.on === `button "${name}"`;

/** The form's foot: the error line, the messages in the form, the button. */
const foot = (form, button) => form.evaluate((el, name) => {
    const line = [...el.querySelectorAll('.pkpFormErrors')].find((e) => e.offsetParent);
    const b = [...el.querySelectorAll('.pkpFormPage__footer button')].find((x) => x.textContent.trim() === name);
    return {
        errorLine: line ? line.innerText.replace(/\s+/g, ' ').trim() : null,
        messages: [...el.querySelectorAll('.pkpFieldError')].filter((e) => e.offsetParent).length,
        button: b ? (b.disabled ? 'disabled' : 'enabled') : 'absent',
        status: [...el.querySelectorAll('.pkpFormPage__status')].map((e) => e.textContent.trim()).join(' | ') || null,
    };
}, button);

/** The focus after a press, read at once, then settled; then where Tab and, from the same place, Shift+Tab go. */
async function after(page, form, button, {tree = true, wait = 900} = {}) {
    const out = {atOnce: await focused(page)};
    await sleep(wait);
    out.focus = await focused(page);
    if (tree) out.tree = await treeFocus(page);
    out.foot = await foot(form, button);
    out.lineInView = await form.evaluate((el) => {
        const line = [...el.querySelectorAll('.pkpFormErrors')].find((e) => e.offsetParent);
        if (!line) return null;
        const r = line.getBoundingClientRect();
        return r.bottom > 0 && r.top < window.innerHeight;
    });
    return out;
}

/** "Make a Submission", nothing filled in. */
async function openStart(page, app) {
    await page.goto(app.url(`/index.php/${app.contextPath}${L(app)}/submission`));
    const form = page.locator('form.startSubmissionPage__form');
    await form.getByRole('button', {name: 'Begin Submission'}).waitFor({timeout: T});
    await page.waitForLoadState('load');
    await sleep(1200);
    return form;
}

/** Settings › Journal (Press, Server) › "Contact". */
async function openContact(page, app) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}${L(app)}/management/settings/context#contact`));
    await idle(page).catch(() => {});
    const form = page.locator('#contact form.pkpForm').first();
    await form.locator('input[name="contactName"]').waitFor({timeout: T});
    return form;
}

module.exports = {T, L, sleep, flat, focused, treeFocus, tabTo, onButton, foot, after, openStart, openContact};
