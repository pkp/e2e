// Helpers for walk.js (pkp/pkp-lib#10241). Requiring this file runs nothing.
// saveAndRead, WORDS, fillCreate, pathFacts and openHome come from the U59 A11 report's folder.
const {sql} = require('../../../probe');

const T = 30_000;
const flat = (s, n = 300) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Per-app screen words. */
const WORDS = {
    ojs: {noun: 'Journal', hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal', wizard: {settings: 'Journal Settings', journal: 'Journal'}},
    omp: {noun: 'Press', hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press', wizard: {settings: 'Setup', journal: 'Press'}},
    ops: {noun: 'Server', hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server', wizard: {settings: 'Server Settings', journal: 'Server'}},
};

/**
 * Press a form's "Save" and return what followed: the contexts saves the
 * browser sent and their statuses, the error line and every field's reason.
 * Never throws: a save the browser itself refuses sends nothing.
 *
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} form
 */
async function saveAndRead(page, form) {
    const sent = [];
    const onResponse = (r) => {
        if (r.request().method() === 'POST' && /\/api\/v1\/contexts(\/\d+)?(\?|$)/.test(r.url())) {
            const q = r.request();
            sent.push({
                status: r.status(),
                url: r.url().replace(/^https?:\/\/[^/]+/, ''),
                override: q.headers()['x-http-method-override'] || null,
            });
            if (r.status() >= 400) r.text().then((t) => (sent[sent.length - 1].answer = flat(t))).catch(() => {});
        }
    };
    page.on('response', onResponse);
    try {
        await form.getByRole('button', {name: 'Save', exact: true}).click();
        // A refusal draws its reasons; an accepted save shows "Saved" or leaves for the wizard.
        await Promise.race([
            form.locator('.pkpFieldError').first().waitFor({state: 'visible', timeout: T}),
            page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.status() >= 400, {timeout: T}),
            form.locator('[role="status"]', {hasText: 'Saved'}).waitFor({state: 'visible', timeout: T}),
            page.waitForURL(/\/admin\/wizard\/\d+/, {timeout: T, waitUntil: 'commit'}),
        ]).catch(() => {});
        await page.waitForTimeout(1500);
    } finally {
        page.off('response', onResponse);
    }
    const alive = (await form.count()) > 0;
    return {
        sent,
        dialogs: (await page.getByRole('dialog').allInnerTexts().catch(() => [])).map((x) => flat(x, 400)),
        notices: (await page.locator('.app__notifications, [aria-live="polite"]').allInnerTexts().catch(() => [])).map((x) => flat(x)).filter(Boolean),
        url: page.url().replace(/^https?:\/\/[^/]+/, ''),
        errorLine: alive ? flat(await form.locator('.pkpFormErrors').innerText().catch(() => null)) : null,
        fieldErrors: alive
            ? await form.locator('.pkpFieldError').evaluateAll((els) =>
                  Object.fromEntries(els.map((e) => [e.id, (e.textContent || '').replace(/\s+/g, ' ').trim()]))
              )
            : null,
        saved: alive ? await form.locator('[role="status"]', {hasText: 'Saved'}).isVisible().catch(() => false) : null,
    };
}

/** The paths of the fleet's contexts, in id order (read from its database). */
function paths(app) {
    const {table, id} = app.contextTables;
    const out = sql(app, `SELECT path FROM ${table} ORDER BY ${id}`);
    return out ? out.split('\n') : [];
}

/**
 * Fill "Create Journal" as the Steps say (everything valid, "Iceland" chosen)
 * with `path` in "Path".
 *
 * @param {object} win a ContextFormWindow (pages/HostedJournalsPages.js)
 * @param {string} noun "Journal" | "Press" | "Server"
 * @param {string} path
 */
async function fillCreate(win, noun, path, enable = true) {
    await win.type(win.title('en'), `lt29d ${noun}`);
    await win.type(win.initials('en'), 'LT29D');
    await win.type(win.contactName, 'lt29d Contact');
    await win.type(win.contactEmail, 'lt29d@mailinator.com');
    await win.country.selectOption({label: 'Iceland'});
    await win.type(win.path, path);
    if (await win.languageBox('en').count()) {
        await win.setBox(win.languageBox('en'), true);
        await win.setBox(win.primaryChoice('en'), true);
    }
    if (enable) await win.setBox(win.enableBox, true);
}

/** A save's facts: what was sent, where the page went, the error line, the reason under "Path". */
function pathFacts(res) {
    return {
        sent: res.sent,
        dialogs: res.dialogs,
        notices: res.notices,
        url: res.url,
        errorLine: res.errorLine,
        underPath: res.fieldErrors ? res.fieldErrors['context-urlPath-error'] ?? null : null,
        fieldErrors: res.fieldErrors,
        saved: res.saved,
    };
}

/**
 * Open a context's home page by its path, as a reader types the address,
 * and return the answer's status, the page's title and its heading.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} path
 */
async function openHome(page, path) {
    const r = await page.goto(`/index.php/${path}`, {waitUntil: 'domcontentloaded'}).catch((e) => ({error: String(e)}));
    if (r && r.error) return {path, error: flat(r.error)};
    return {
        path,
        status: r ? r.status() : null,
        url: page.url().replace(/^https?:\/\/[^/]+/, ''),
        title: flat(await page.title().catch(() => null)),
        heading: flat(await page.locator('h1, .pkp_site_name').first().innerText().catch(() => null)),
        bodyClass: await page.locator('body').getAttribute('class').catch(() => null),
        listed: await page.locator('.journals li h3 a, .presses li h3 a, .servers li h3 a')
            .evaluateAll((as) => as.map((a) => [(a.textContent || '').trim(), a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')]))
            .catch(() => null),
    };
}

module.exports = {T, flat, WORDS, saveAndRead, paths, fillCreate, pathFacts, openHome};
