// Helpers of i1225.js (U02 incidentals of 2026-12-24 driven on main): the sweep's SW2/lib.js plus what the
// stable-3_5_0 claim check added to it. Requiring this file runs nothing.
const fs = require('fs');
const base = require('../SW2/lib.js');
const {idle} = require('../../../probe');

const {T, flat, rel, sleep} = base;

/** Where the page sits and what has focus, as data; `field` names the box a refusal link aims at. */
async function where(page, field = null) {
    return page.evaluate((field) => {
        const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
        const desc = (el) => {
            if (!el || el === document.body) return el ? 'body' : null;
            return `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.name ? `[name=${el.name}]` : ''}${el.getAttribute('href') ? `[href=${el.getAttribute('href')}]` : ''}`;
        };
        const out = {scrollY: Math.round(window.scrollY), hash: location.hash, focus: desc(document.activeElement), focusText: t((document.activeElement && document.activeElement !== document.body && (document.activeElement.closest('label') || document.activeElement).innerText) || '').slice(0, 80)};
        const list = document.querySelector('#formErrors');
        if (list) out.listTop = Math.round(list.getBoundingClientRect().top);
        if (field) {
            const el = document.getElementById(field);
            out.fieldHasId = !!el;
            if (el) {
                const r = el.getBoundingClientRect();
                out.fieldTop = Math.round(r.top);
                out.inView = r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
            }
        }
        return out;
    }, field);
}

/** Every line of the refusal list followed: clicked, then focused and Enter; where the page and the cursor end. */
async function followAll(page) {
    const links = page.locator('#formErrors li a');
    const out = [];
    const n = await links.count();
    for (let i = 0; i < n; i++) {
        const link = links.nth(i);
        const href = await link.getAttribute('href');
        const field = (href || '').replace(/^#/, '');
        const back = async () => {
            await page.evaluate(() => {
                location.hash = 'formErrors';
            });
            await sleep(250);
        };
        await back();
        const row = {text: flat(await link.innerText()), href};
        await link.click();
        await sleep(350);
        row.clicked = await where(page, field);
        await back();
        await link.focus();
        await page.keyboard.press('Enter');
        await sleep(350);
        row.enter = await where(page, field);
        out.push(row);
    }
    return out;
}

/** A context's profile tab (null: the profile already open), by its name and its form. */
async function profileTab(page, app, contextPath, tabName, formSelector) {
    if (contextPath !== null) await page.goto(app.url(`/index.php/${contextPath}/en/user/profile`));
    await page.locator('#profileTabs').waitFor({timeout: T});
    await idle(page);
    await page.locator('#profileTabs').getByRole('tab', {name: tabName, exact: true}).click();
    await page.locator(formSelector).waitFor({state: 'visible', timeout: T});
    await idle(page);
}

/** Administration › Site Settings › "Site Setup" › "Information": the form behind `anchor`. */
async function siteInformation(page, app, anchor) {
    const {SettingsForm} = require('../../../pages/ContextIdentityPages.js');
    await page.goto(app.url('/index.php/index/en/admin/settings'));
    await page.getByRole('main').getByRole('tab', {name: 'Information', exact: true}).first().click();
    const form = new SettingsForm(page, anchor);
    await form.ready();
    return form;
}

/** Press that form's "Save": the answer's status and whether "Saved" showed. */
async function saveSite(page, form) {
    const answer = page.waitForResponse((r) => /\/index\/api\/v1\/site(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
    await form.saveButton.click();
    const status = (await answer).status();
    const saved = await form.savedStatus.waitFor({state: 'visible', timeout: T}).then(() => true, () => false);
    return {status, saved};
}

/** The site's "Privacy Statement" typed ('' empties it) and saved. */
async function setSiteStatement(page, app, text) {
    const id = 'siteInfo-privacyStatement-control-en';
    const form = await siteInformation(page, app, '[id^="siteInfo-privacyStatement-control"]');
    const before = flat(await form.richContent(id), 160);
    await form.typeRich(id, text);
    return {before, ...(await saveSite(page, form))};
}

/** The site's principal contact's "Email" typed and saved; resolves with what it held. */
async function setSiteContact(page, app, email) {
    const form = await siteInformation(page, app, '[id^="siteInfo-contactEmail-control"]');
    const box = page.locator('[id^="siteInfo-contactEmail-control"]').first();
    const before = await box.inputValue();
    await box.fill(email);
    return {before, ...(await saveSite(page, form))};
}

/** A PHP server's log file read as base.variantLog() reads the validation variant's. */
function logOf(file) {
    const mark = () => (fs.existsSync(file) ? fs.statSync(file).size : 0);
    const since = (from = 0) => (fs.existsSync(file) ? fs.readFileSync(file).subarray(from).toString('utf8').split('\n').filter((x) => x && /error|exception|fatal|warning|\[5\d\d\]/i.test(x)).map((x) => flat(x, 400)) : []);
    return {file, mark, since};
}

module.exports = {...base, logOf, where, followAll, profileTab, setSiteStatement, setSiteContact};
