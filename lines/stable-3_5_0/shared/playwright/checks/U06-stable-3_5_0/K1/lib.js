// Helpers of k1.js (U06 on stable-3_5_0, chunk K1): the send wizard's steps, the Invitations table, the server
// log's PHP messages per request, the invitation email. Requiring this file runs nothing.
const fs = require('fs');
const {screen, record, idle} = require('../../../probe');

const T = 30_000;
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/key=[^&#]+/, 'key=…');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const today = () => new Date().toISOString().slice(0, 10);

const invTable = (page) => page.getByRole('table', {name: /^Invitations \(/});
const usersTable = (page) => page.getByRole('table', {name: /^Current Users \(/});
const rowsOf = async (table) => (await table.locator('tbody tr').allInnerTexts()).map((t) => flat(t, 240));
const roleSelect = (page, n = 0) => page.locator('select[name="userGroupId"]').nth(n);
const newRow = (page, n = 0) => page.locator('main tbody tr').filter({has: page.locator('select[name="userGroupId"]')}).nth(n);

async function snap(page, name) {
    const s = await screen(page);
    record(name, s);
    return s;
}

async function access(page, ctx, loc = '') {
    await page.goto(`/index.php/${ctx}${loc}/management/settings/access`);
    await page.locator('main table tbody tr').first().waitFor({timeout: T});
    await idle(page);
}

/** The wizard as shown: step, messages, boxes, language buttons, role rows, buttons. */
async function wiz(page) {
    return page.evaluate(() => {
        const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
        const vis = (e) => !!(e && e.getClientRects().length) && getComputedStyle(e).visibility !== 'hidden';
        const main = document.querySelector('main') || document.body;
        const opt = (s) => (s && s.selectedIndex >= 0 ? f(s.options[s.selectedIndex].textContent) : '');
        return {
            url: location.pathname + location.hash,
            h1: f(main.querySelector('h1')?.innerText),
            step: f([...main.querySelectorAll('h2')].filter(vis).map((h) => h.innerText).join(' | ')),
            message: f([...main.querySelectorAll('p.text-negative, p.text-success')].filter(vis).map((p) => p.innerText).join(' | ')),
            boxes: [...main.querySelectorAll('input:not([type="hidden"])')].filter(vis).filter((i) => !i.closest('table')).map((i) => `${f([...(i.labels || [])].map((l) => l.innerText).join(' / ')) || i.name}=${i.value}`),
            readOnly: [...main.querySelectorAll('h4')].filter(vis).map((h) => `${f(h.innerText)}=${f(h.nextElementSibling?.innerText)}`),
            languages: [...main.querySelectorAll('.pkpFormLocales button, .pkpFormLocales__locale')].filter(vis).map((b) => `${f(b.innerText)}${/isActive/.test(b.className) ? ' [selected]' : ''}${b.tagName === 'BUTTON' ? '' : ` <${b.tagName.toLowerCase()}>`}`),
            completed: [...main.querySelectorAll('*')].filter((e) => !e.children.length && /languages completed/.test(e.textContent)).map((e) => f(e.textContent)),
            rows: [...main.querySelectorAll('tbody tr')].map((r) => { const g = r.querySelector('select[name="userGroupId"]'), d = r.querySelector('input[name="dateStart"]'), m = r.querySelector('select[name="masthead"]'); return g ? `new: ${opt(g)} | ${d.value} | ${m ? opt(m) : 'no select'} | ${f([...r.querySelectorAll('td')].slice(2).map((c) => c.innerText).join(' / ')).slice(0, 160)}` : `held: ${f([...r.cells].slice(0, 3).map((c) => c.innerText).join(' | '))} | ${m ? opt(m) : 'no select'}`; }),
            columns: [...main.querySelectorAll('thead th')].map((h) => f(h.innerText)),
            errors: [...main.querySelectorAll('.pkpFieldError, .pkpFormErrors, [class*="FieldError"]')].filter(vis).map((e) => f(e.innerText)),
            buttons: [...main.querySelectorAll('button')].filter(vis).map((b) => `${f(b.innerText)}${b.disabled ? ' [off]' : ''}`),
        };
    });
}
const dialogOf = async (page) => { const d = page.getByRole('dialog').last(); return (await d.count()) && (await d.isVisible()) ? {text: flat(await d.innerText(), 600), buttons: (await d.getByRole('button').allInnerTexts()).map((b) => flat(b))} : null; };

async function open(page, ctx, loc = '') {
    await page.goto(`/index.php/${ctx}${loc}/invitation/create/userRoleAssignment`);
    await page.locator('input[name="search"]').waitFor({timeout: T});
    await idle(page);
}
/** The step's own primary button (the last of the row under the steps), whatever the language. */
const nextButton = (page) => page.locator('main .pkpButton--isPrimary, main button[class*="isPrimary"]').last();

async function press(page, name) {
    await page.locator('main').getByRole('button', {name, exact: true}).last().click();
    await sleep(700);
    await idle(page);
}
async function search(page, text, button = 'Search User') {
    await page.locator('input[name="search"]').fill(text);
    await page.locator('main').getByRole('button', {name: button, exact: true}).last().click();
    await page.locator('select[name="userGroupId"], select[name="masthead"]').first().waitFor({timeout: T});
    await idle(page);
}
async function fillRow(page, {role, date = today(), masthead = 'Appear on the masthead'}, n = 0) {
    const row = newRow(page, n);
    if (role) await row.locator('select[name="userGroupId"]').selectOption({label: role});
    if (date !== null) await row.locator('input[name="dateStart"]').fill(date);
    const m = row.locator('select[name="masthead"]');
    if (masthead && (await m.count())) await m.selectOption({label: masthead});
}
async function toCompose(page, button = 'Save And Continue') {
    await page.locator('main').getByRole('button', {name: button, exact: true}).click();
    await page.locator('input[name="subject"]').waitFor({timeout: T});
    await page.waitForFunction(() => document.querySelector('input[name="subject"]')?.value && window.tinymce?.get()?.some((e) => e.initialized && e.getContent()), null, {timeout: T});
    await idle(page);
}
async function invite(page, marker, button = 'Invite user to the role') {
    await page.locator('input[name="subject"]').fill(marker);
    await page.locator('main').getByRole('button', {name: button, exact: true}).click();
    const d = page.getByRole('dialog').last();
    await d.waitFor({timeout: T});
    const text = flat(await d.innerText(), 400);
    await idle(page);
    return text;
}
/** A newcomer or a member invited in one go from the wizard's address. */
async function send(page, ctx, {to, given, family, role, marker, masthead, date}) {
    await open(page, ctx);
    await search(page, to);
    if (given) await page.locator('input[name^="givenName"]').first().fill(given);
    if (family) await page.locator('input[name^="familyName"]').first().fill(family);
    await fillRow(page, {role, masthead, date});
    await toCompose(page);
    return invite(page, marker);
}
async function mailOf(app, to, marker) {
    const summary = await app.mail.find({to, contains: marker, timeoutMs: T});
    const full = await app.mail.fullMessage(summary.ID);
    const grab = (op) => { const m = (full.HTML || '').match(new RegExp(`href=['"]([^'"]*/invitation/${op}\\?[^'"]+)['"]`, 'i')); return m ? m[1].replace(/&amp;/g, '&') : null; };
    const text = (full.Text || '').replace(/\r/g, '');
    return {to: full.To, subject: full.Subject, greeting: (text.match(/Dear[^\n]*/) || [null])[0], roles: flat((text.match(/Newly assigned roles[\s\S]*?On accepting/) || [''])[0], 500), body: flat(text, 2500), accept: grab('accept'), decline: grab('decline')};
}
const shown = (m) => ({...m, accept: m.accept && rel(m.accept), decline: m.decline && rel(m.decline), body: undefined});

/** Where a link lands: status, address, headings, start of the text, buttons. */
async function land(page, url, name) {
    const r = await page.goto(url);
    await idle(page);
    const s = await snap(page, name);
    return {status: r && r.status(), url: rel(s.url), headings: (s.aria.main.match(/heading "[^"]*"/g) || []).slice(0, 4), main: flat(s.text.main, 260), dialog: flat(s.text.dialog, 300)};
}
/** A row's menu ("Options") and an item of it. */
async function rowMenu(page, row, item) {
    await row.getByRole('button').last().click();
    const items = page.getByRole('menuitem');
    await items.first().waitFor({timeout: T});
    const names = (await items.allInnerTexts()).map((x) => flat(x));
    if (item) await page.getByRole('menuitem', {name: item}).first().click();
    return names;
}
async function editInvitation(page, ctx, to, name) {
    await access(page, ctx);
    const items = await rowMenu(page, invTable(page).locator('tbody tr').filter({hasText: to}).first(), /^Edit$/);
    const d = page.getByRole('dialog').last();
    await d.waitFor({timeout: T});
    if (name) await snap(page, `${name}-warning`);
    await d.getByRole('button', {name: 'Edit Invitation', exact: true}).click();
    await page.waitForURL(/invitation\/edit\/\d+/, {timeout: T});
    await page.locator('select[name="userGroupId"]').first().waitFor({timeout: T});
    await idle(page);
    return items;
}
/** The PHP messages the server wrote since `from`, for requests naming `only`. */
function phpSince(log, from, only) {
    if (!fs.existsSync(log.file)) return [];
    const out = [];
    let pending = [];
    for (const l of fs.readFileSync(log.file).subarray(from).toString('utf8').split('\n')) {
        if (/PHP (Warning|Notice|Deprecated|Fatal|Parse)/.test(l)) { pending.push(l.replace(/^\[[^\]]+\]\s*/, '').replace(/ in \S*\/(\w+\.php)(?: on line |:)(\d+)/, ' [$1:$2]')); continue; }
        const m = l.match(/\[(\d{3})\]: (\w+) (\S+)/);
        if (m) { if (m[3].includes(`/${only}`) && pending.length) { const t = {}; for (const w of pending) t[w] = (t[w] || 0) + 1; out.push({request: `${m[1]} ${m[2]} ${rel(m[3]).replace(/\?.*/, '')}`, warnings: t}); } pending = []; }
    }
    return out;
}
module.exports = {T, flat, rel, sleep, today, invTable, usersTable, rowsOf, roleSelect, newRow, snap, access, wiz, dialogOf, open, nextButton, press, search, fillRow, toCompose, invite, send, mailOf, shown, land, rowMenu, editInvitation, phpSince};
