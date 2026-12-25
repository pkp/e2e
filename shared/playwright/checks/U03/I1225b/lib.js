// Helpers of i1225b.js beside it. Requiring this file runs nothing; no assertions, only reads.
// Ported from stable-3_5_0's checks/U03-stable-3_5_0/K4/lib.js, K1/lib.js and U01-stable-3_5_0/K2/lib.js; the Password
// tab and Profile page reads are checks/U03/SW3/lib.js, the page reads checks/U03/SW1/lib.js.
// ownServer(): an installation of the script's own (a copy of the fleet's database and of its configuration file, a
// `php -S` on basePort + 77), for a site with one language, which no fleet holds.
const fs = require('fs');
const net = require('net');
const http = require('http');
const path = require('path');
const {spawn, execFileSync} = require('child_process');
const {launch, screen, shot, record, idle, outFile} = require('../../../probe');
const S = require('../SW3/lib.js');
const P = require('../SW1/lib.js');

const REPO = path.resolve(__dirname, '../../../../..');
const {sleep, flat} = S;
const strip = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').slice(0, 220);

/** A browser whose dialogs are answered OK and whose dialogs, script errors and requests are kept. */
async function browser(app, label) {
    const b = await launch(app);
    Object.assign(b, {label, dialogs: [], errors: [], calls: []});
    const hook = (page) => {
        page.on('dialog', async (d) => { b.dialogs.push(`${d.type()}: ${flat(d.message(), 200)}`); await d.accept().catch(() => {}); });
        page.on('pageerror', (e) => b.errors.push(flat(e.message || String(e), 200)));
        page.on('console', (m) => { if (m.type() === 'error' && /^(Uncaught )?[A-Z]\w*Error\b/.test(m.text())) b.errors.push(`console: ${flat(m.text(), 200)}`); });
    };
    hook(b.page);
    b.context = b.page.context();
    b.context.on('page', hook);
    b.context.on('response', (r) => {
        if (!/\$\$\$call\$\$\$|\/api\/v1\/|\/login|\/user\/profile|\/reviewer\//.test(r.url()) || /\.(js|css|png|svg|woff2?)(\?|$)|\/page\/css/.test(r.url())) return;
        const q = r.request(), over = q.headers()['x-http-method-override'];
        b.calls.push(`${q.method()}${over ? `(${over})` : ''} ${r.status()} ${strip(r.url())}${r.status() >= 300 && r.status() < 400 ? ` -> ${strip(r.headers().location).slice(0, 90)}` : ''} [${(r.headers()['content-type'] || '').split(';')[0]}]`);
    });
    /** Run one press and read what came with it in `ms`, never waiting for jQuery (an ended session may never settle). */
    b.press = async (fn, ms = 5000) => {
        const m = [b.dialogs.length, b.errors.length, b.calls.length];
        let error = null;
        try { await fn(); } catch (e) { error = flat(String(e.message || e), 250); }
        await sleep(ms);
        return {error, dialogs: b.dialogs.slice(m[0]), scriptErrors: b.errors.slice(m[1]), calls: b.calls.slice(m[2]).slice(0, 10)};
    };
    return b;
}

/** screen() + PNG, bounded: a page whose script is stuck still gets its text and its PNG. */
async function snap(page, name, ms = 12000) {
    let s = await Promise.race([screen(page).catch((e) => ({url: page.url(), error: flat(String(e), 200)})), sleep(ms).then(() => null)]);
    if (!s) s = {url: page.url(), unsettled: true, text: {main: await page.locator('main').first().innerText({timeout: 3000}).catch(() => null)}};
    record(name, s);
    await shot(page, name).catch(() => {});
    return {file: name, notices: s.notices, unsettled: s.unsettled || undefined};
}
const settle = (page) => Promise.race([idle(page).catch(() => {}), sleep(20000)]);
const topDialog = (page) => page.locator('[role="dialog"]:visible').last();
const dialogText = async (page) => flat(await topDialog(page).innerText({timeout: 1500}).catch(() => null), 500);

/** The Profile page as it stands: open tab, its form, text, spinner, page notice (bounded reads). */
async function profileState(page) {
    const panel = page.locator('#profileTabs .ui-tabs-panel[aria-hidden="false"]').first();
    return {
        url: strip(page.url()),
        openTab: flat(await page.locator('#profileTabs > ul > li[aria-selected="true"] > a').first().innerText({timeout: 1500}).catch(() => null), 40),
        forms: await panel.locator('form').evaluateAll((f) => f.map((x) => x.id)).catch(() => null),
        text: flat(await panel.innerText({timeout: 1500}).catch(() => null), 140),
        spinners: await page.locator('#profileTabs .pkp_spinner.is_visible:visible').count().catch(() => null),
        toast: await S.toastNow(page),
        loginForm: await page.locator('form#login').count().catch(() => null),
    };
}

/** The Password tab: the three boxes typed and "Save" pressed. */
async function trySave(page, profile, a, b, c) {
    await S.typePasswords(profile, a, b, c);
    const r = await S.savePassword(page, profile);
    return {sent: r.requests.length, toasts: r.toasts, notice: r.state.notice};
}

/** Sign in on the Login page the browser stands on. */
async function fillLogin(page, username, password) {
    await page.locator('input#password').evaluate((el) => el.removeAttribute('maxlength'));
    await page.locator('input#username').fill(username);
    await page.locator('input#password').fill(password);
    await page.locator('form#login button[type="submit"]').click();
    await page.waitForURL((x) => !/\/login/.test(x.pathname), {timeout: 45000}).catch(() => {});
    await settle(page);
    return strip(page.url());
}

/** "Forgot your password?", the emailed link, a new password saved. */
async function emailedReset(app, page, ctx, address, next) {
    await page.goto(app.url(`/index.php/${ctx}/en/login`));
    await page.locator('form#login a[href*="lostPassword"]').click();
    await page.waitForURL(/lostPassword/, {timeout: 30000}); await settle(page);
    const since = new Date(Date.now() - 1000), form = page.locator('form#lostPasswordForm');
    await form.locator('input[name="email"]').fill(address);
    await form.locator('button[type="submit"]').click(); await sleep(2500); await settle(page);
    await snap(page, 'ways-reset-asked');
    const m = await app.mail.find({to: address, since, timeoutMs: 30000}), full = await app.mail.fullMessage(m.ID);
    const raw = (full.HTML || '').replace(/&amp;/g, '&').match(/https?:\/\/[^"'\s<>)]*resetPassword[^"'\s<>)]*/);
    await page.goto(raw[0].replace(/^https?:\/\/[^/]+/, app.baseURL)); await settle(page);
    const set = page.locator('form#updateResetPassword');
    for (const n of ['password', 'password2']) await set.locator(`input[name="${n}"]`).fill(next);
    await set.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(2500); await settle(page);
    const s = await snap(page, 'ways-reset-saved');
    return {subject: m.Subject, url: strip(page.url()), notices: s.notices, text: flat(await page.locator('body').innerText().catch(() => null), 300)};
}

/** The change asked for at sign-in ("Change Password"). */
async function forcedChange(app, page, ctx, username, old, next) {
    await page.goto(app.url(`/index.php/${ctx}/en/login`)); await fillLogin(page, username, old);
    const form = page.locator('form#loginChangePassword'); await form.waitFor({timeout: 30000});
    const o = {url: strip(page.url())}; await snap(page, 'ways-forced-page');
    for (const [n, v] of [['oldPassword', old], ['password', next], ['password2', next]]) {
        await form.locator(`input[name="${n}"]`).evaluate((el) => el.removeAttribute('maxlength'));
        await form.locator(`input[name="${n}"]`).fill(v);
    }
    await form.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(3000); await settle(page);
    o.after = strip(page.url()); await snap(page, 'ways-forced-changed'); return o;
}

/** Administration › Hosted … › "Settings wizard" › "Users" › a row's "Edit User": a new password typed twice, "OK". */
async function wizardPassword(app, page, ctxId, username, next, name) {
    await page.goto(app.url(`/index.php/index/en/admin/wizard/${ctxId}`)); await settle(page);
    await page.getByRole('tab', {name: 'Users', exact: true}).first().click();
    const panel = page.locator('[role="tabpanel"]:visible').filter({has: page.locator('.pkp_controllers_grid')}).last();
    await panel.locator('tr.gridRow').first().waitFor({timeout: 30000}); await settle(page); await sleep(500);
    const row = panel.locator('tr.gridRow').filter({hasText: username}).first();
    await row.locator('a.show_extras').click();
    const link = row.locator('xpath=following-sibling::tr[1]').locator('a').filter({hasText: /^\s*Edit User\s*$/}).first();
    await link.waitFor({timeout: 15000}); await link.click();
    const form = page.locator('form#userDetailsForm').last(); await form.waitFor({timeout: 30000}); await settle(page); await sleep(800);
    const boxes = await form.locator('input[type="password"]:visible').evaluateAll((e) => e.map((x) => x.name));
    for (const n of ['password', 'password2']) await form.locator(`input[name="${n}"]`).fill(next);
    await snap(page, `ways-${name}-typed`);
    await form.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500); await settle(page);
    const s = await snap(page, `ways-${name}-saved`);
    return {boxes, windowOpen: await form.isVisible().catch(() => false), notices: s.notices, url: strip(page.url())};
}

// ---------------------------------------------------------------------------------- the submission wizard
/** The app's own wizard page objects behind one shape. */
function wizardOf(app, page, cp) {
    const root = '../../../../../apps';
    if (app.name === 'ojs') {
        const {StartSubmissionPage, SubmissionWizardPage} = require(`${root}/ojs/playwright/pages/SubmissionWizardPage.js`);
        const w = new SubmissionWizardPage(page, cp), s = new StartSubmissionPage(page, cp);
        return {
            async fillStart(title) { await s.heading().waitFor({timeout: 30000}); await s.fillTitle(title); await s.checklistBox().check(); await s.privacyBox().check(); },
            openEdit: (n) => w.openContributorEdit(n), close: (m) => w.closeContributorEdit(m), item: (n) => w.contributorItem(n),
        };
    }
    const W = require(`${root}/${app.name}/playwright/pages/SubmissionWizardPages.js`);
    return {
        fillStart: (title) => W.fillStartForm(page, {title}),
        openEdit: (n) => W.openContributorEdit(page, n), close: (m) => W.closeContributorEdit(m), item: (n) => W.contributorItem(page, n),
        relation: app.name === 'ops' ? () => W.setRelationStatus(page) : null,
    };
}
/** "Make a Submission" filled and "Begin Submission" pressed; the draft's id. */
async function beginDraft(app, page, cp, title) {
    await page.goto(app.url(`/index.php/${cp}/en/submission`)); await idle(page);
    const w = wizardOf(app, page, cp); await w.fillStart(title);
    const as = page.getByRole('group', {name: /^Submit As/}), out = {submitAs: null};
    if (await as.count()) {
        out.submitAs = (await as.getByRole('radio').evaluateAll((e) => e.map((x) => `${x.checked ? '*' : ''}${(x.closest('label') || x.parentElement).innerText.trim()}`)));
        const author = as.getByRole('radio', {name: 'Author', exact: true}); if (await author.count()) await author.check();
    }
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 60000}); await page.locator('.pkpSteps').waitFor({timeout: 60000}); await idle(page);
    out.id = Number(new URL(page.url()).searchParams.get('id')); return out;
}
const stepNow = async (page) => flat(await page.locator('.pkpSteps__step__label--current').first().innerText({timeout: 3000}).catch(() => null), 60);
const footerButton = (page, name) => page.locator('.submissionWizard__footer').getByRole('button', {name, exact: true});
/** "Continue" until the open step's name matches. Returns the steps passed. */
async function continueUntil(page, re, wait = true) {
    const steps = [await stepNow(page)];
    for (let i = 0; i < 6 && !re.test(steps[steps.length - 1]); i++) {
        const was = steps[steps.length - 1];
        await footerButton(page, 'Continue').click({timeout: 10000});
        for (let n = 0; n < 40 && (await stepNow(page)) === was; n++) await sleep(250);
        if (wait) await idle(page); await sleep(700);
        steps.push(await stepNow(page));
    }
    return steps;
}
/** The open Contributors step: the named row, and its "Edit" window as data; the window closed again. */
async function readContributor(app, page, cp, name, label) {
    const w = wizardOf(app, page, cp), row = w.item(name).first();
    await row.waitFor({timeout: 30000}); await sleep(500); await snap(page, `${label}-list`);
    const list = {text: flat(await row.innerText(), 300), orcid: await row.locator('a[href*="orcid.org"], [class*="orcid" i], svg[aria-label*="ORCID" i]').count()};
    const modal = await w.openEdit(name); await sleep(1500); await idle(page); await snap(page, `${label}-edit`);
    const edit = await modal.evaluate((m) => {
        const vis = (e) => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length), t = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim(), inputs = {};
        for (const i of m.querySelectorAll('input[name], select[name]')) if (!['hidden', 'checkbox', 'radio'].includes(i.type)) inputs[i.name] = i.value;
        const editors = (window.tinymce ? window.tinymce.get() : []).filter((e) => m.contains(e.getElement()) || m.contains(e.getContainer())).map((e) => ({id: e.id, text: e.getBody() ? e.getBody().innerText.trim() : null}));
        const o = [...m.querySelectorAll('.pkpFormField')].find((f) => /ORCID/.test(t(f)));
        return {inputs, editors, affiliations: [...m.querySelectorAll('#contributor-affiliations')].filter(vis).map(t),
            orcid: o ? {text: t(o), buttons: [...o.querySelectorAll('button')].filter(vis).map(t), links: [...o.querySelectorAll('a')].map((a) => a.getAttribute('href')), icons: o.querySelectorAll('img, svg').length} : null};
    });
    await w.close(modal); await sleep(600);
    return {list, edit};
}

// ---------------------------------------------------------------------------------- an installation of the script's own
function setKey(text, section, key, value) {
    const lines = text.split('\n'), from = lines.findIndex((l) => l.trim() === `[${section}]`);
    let to = lines.findIndex((l, i) => i > from && /^\[[a-z0-9_]+\]\s*$/i.test(l.trim()));
    if (to < 0) to = lines.length;
    const at = lines.findIndex((l, i) => i > from && i < to && new RegExp(`^\\s*${key}\\s*=`).test(l));
    if (at >= 0) lines[at] = `${key} = ${value}`; else lines.splice(from + 1, 0, `${key} = ${value}`);
    return lines.join('\n');
}
async function ownServer(app) {
    const port = app.basePort + 77, origin = `http://127.0.0.1:${port}`, root = path.resolve(REPO, app.root);
    const db = `${app.db}_u03i1225b_${process.env.PROBE_RUN || 'x'}`.toLowerCase().replace(/[^a-z0-9_]/g, '');
    const cfg = outFile('own-config.inc.php'), logFile = outFile('own-server.log'), cache = outFile('own-cache.d');
    if (await new Promise((ok) => { const s = net.connect(port, '127.0.0.1', () => { s.destroy(); ok(true); }); s.on('error', () => ok(false)); })) throw new Error(`port ${port} is taken`);
    const psql = (q) => execFileSync('psql', ['-X', '-tA', '-F', '|', '-d', db, '-c', q], {encoding: 'utf8'}).trim();
    execFileSync('dropdb', ['--if-exists', '--force', db]); execFileSync('createdb', [db]);
    execFileSync('bash', ['-c', 'set -o pipefail; pg_dump --no-owner -d "$0" | psql -X -q -v ON_ERROR_STOP=1 -d "$1" >/dev/null', app.db, db]);
    fs.mkdirSync(cache, {recursive: true});
    let text = fs.readFileSync(path.resolve(REPO, app.configFile), 'utf8');
    for (const [s, k, v] of [['general', 'base_url', `"${origin}"`], ['database', 'name', db], ['cache', 'path', cache]]) text = setKey(text, s, k, v);
    fs.writeFileSync(cfg, text);
    const fd = fs.openSync(logFile, 'a');
    const child = spawn('php', ['-d', 'max_execution_time=120', '-S', `127.0.0.1:${port}`, '-t', root], {cwd: root, detached: true, env: {...process.env, PHP_CLI_SERVER_WORKERS: '4', PKP_CONFIG_FILE: cfg, TEST_API_KEY: app.testApiKey}, stdio: ['ignore', fd, fd]});
    const up = () => new Promise((ok) => { const r = http.get(`${origin}/README.md`, (x) => { x.resume(); ok(true); }); r.on('error', () => ok(false)); });
    for (let i = 0; i < 60 && !(await up()); i++) await sleep(250);
    return {origin, db, psql, app: {...app, baseURL: origin, port, db, url: (p) => `${origin}${p}`},
        close() {
            try { process.kill(-child.pid, 'SIGTERM'); } catch { /* gone */ }
            fs.closeSync(fd); execFileSync('dropdb', ['--if-exists', '--force', db]);
            for (const f of [cfg, cache]) fs.rmSync(f, {force: true, recursive: true});
        }};
}

module.exports = {...S, P, REPO, strip, browser, snap, settle, topDialog, dialogText, profileState, trySave, fillLogin, emailedReset, forcedChange,
    wizardPassword, wizardOf, beginDraft, stepNow, footerButton, continueUntil, readContributor, ownServer, idle};
