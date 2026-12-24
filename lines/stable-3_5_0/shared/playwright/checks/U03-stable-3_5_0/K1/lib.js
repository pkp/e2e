// Helpers of k1.js beside it (the Profile-page reads started from main's checks/U03/SW1/lib.js). Requiring this file runs
// nothing; no assertions, only reads.
// ownServer(): an installation of the script's own for the two states no fleet holds (a site with one language, a site with
// one journal): a copy of the fleet's database, a copy of its configuration file and a `php -S` on basePort + 76.
const fs = require('fs');
const net = require('net');
const http = require('http');
const path = require('path');
const {spawn, execFileSync} = require('child_process');
const {launch, screen, shot, record, idle, outFile} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../../../..');

const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TABS = ['identity', 'contact', 'roles', 'publicProfile', 'changePassword', 'notificationSettings', 'apiSettings'];
const FORMS = {
    identity: 'identityForm', contact: 'contactForm', roles: 'rolesForm', publicProfile: 'publicProfileForm',
    changePassword: 'changePasswordForm', notificationSettings: 'notificationSettingsForm', apiSettings: 'apiProfileForm',
};
const SAVED = 'Your changes have been saved.';
const QUESTION = 'The data on this form has changed. Do you wish to continue without saving?';
const SUBJECT = 'Confirm account contact email change request';

/**
 * A browser with the script's own dialog listener: `b.mode` ('accept' | 'dismiss') answers confirm()/alert(),
 * a page-leave question is always accepted; every dialog is kept in `b.seen`.
 */
async function browserFor(app, label) {
    const b = await launch(app);
    b.label = label;
    b.mode = 'accept';
    b.seen = [];
    b.page.on('dialog', async (d) => {
        const answer = d.type() === 'beforeunload' ? 'accept' : b.mode;
        b.seen.push({type: d.type(), message: d.message(), answered: answer, url: b.page.url(), at: new Date().toISOString()});
        if (answer === 'accept') await d.accept().catch(() => {});
        else await d.dismiss().catch(() => {});
    });
    b.since = (n) => b.seen.slice(n).map((d) => ({type: d.type, message: d.message, answered: d.answered}));
    // main-frame document responses: a redirect chain as data
    b.chain = [];
    b.page.on('response', (res) => {
        try {
            if (res.request().resourceType() !== 'document' || res.frame() !== b.page.mainFrame()) return;
            b.chain.push(`${res.request().method()} ${res.status()} ${res.url().replace(app.baseURL, '').replace(/key=[^&]+/, 'key=…')}`);
        } catch { /* frame gone */ }
    });
    b.takeChain = () => b.chain.splice(0, b.chain.length);
    // the profile tabs' requests
    b.saves = [];
    b.tabLoads = [];
    b.page.on('request', (r) => {
        const u = r.url();
        if (r.method() === 'POST' && /\/profile-tab\/save-/.test(u)) b.saves.push(u.replace(app.baseURL, ''));
        if (r.method() === 'GET' && /\/profile-tab\/[a-z-]+/i.test(u)) b.tabLoads.push(u.replace(app.baseURL, '').replace(/\?.*$/, ''));
    });
    return b;
}

async function snap(page, name, extra) {
    let s;
    try { s = await screen(page); } catch (e) { s = {url: page.url(), error: String(e.message).slice(0, 300)}; }
    if (extra) s.extra = extra;
    record(name, s);
    await shot(page, name).catch(() => {});
    return s;
}

const tabLink = (page, t) => page.locator(`#profileTabs > ul > li > a[name="${t}"]`);
const panel = (page) => page.locator('#profileTabs [role="tabpanel"][aria-hidden="false"]');
const formOf = (page, t) => page.locator(`form#${FORMS[t]}`);

async function waitForm(page, t, timeout = 30000) {
    await formOf(page, t).first().waitFor({state: 'visible', timeout});
    await idle(page);
}

/** Press a tab as a person does and wait for its form (or for nothing, when a question kept the old tab). */
async function pressTab(page, t, {expectForm = true} = {}) {
    await tabLink(page, t).click();
    await sleep(800);
    await idle(page);
    if (expectForm) await waitForm(page, t).catch(() => {});
}

async function selectedTab(page) {
    return page.locator('#profileTabs > ul > li[aria-selected="true"] > a').getAttribute('name').catch(() => null);
}

/** What the open tab offers, read from the DOM. */
async function tabFacts(page) {
    return page.evaluate(() => {
        const p = document.querySelector('#profileTabs [role="tabpanel"][aria-hidden="false"]');
        if (!p) return null;
        const vis = (e) => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);
        const txt = (e) => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim();
        const all = txt(p);
        return {
            buttons: [...p.querySelectorAll('button, input[type=submit], input[type=button]')].filter(vis).map((b) => txt(b) || b.value),
            links: [...p.querySelectorAll('a')].filter(vis).map((a) => ({text: txt(a), href: (a.getAttribute('href') || '').trim(), target: a.getAttribute('target')})),
            labels: [...p.querySelectorAll('label, legend')].filter(vis).map(txt).filter(Boolean),
            legend: all.includes('Required fields are marked with an asterisk: *'),
            privacy: all.includes('Your data is stored in accordance with our privacy statement.'),
            endsWithPrivacy: /Your data is stored in accordance with our privacy statement\.$/.test(all),
            tail: all.slice(-160),
            inputs: [...p.querySelectorAll('input, select, textarea')].filter((i) => i.type !== 'hidden').map((i) => ({
                tag: i.tagName, type: i.type, name: i.name, maxlength: i.getAttribute('maxlength'), readonly: i.readOnly,
                disabled: i.disabled, required: i.required || i.classList.contains('required'), visible: vis(i), value: i.type === 'password' ? null : (i.value || '').slice(0, 80),
                checked: i.type === 'checkbox' ? i.checked : undefined,
            })),
            editors: [...p.querySelectorAll('.tox-tinymce')].map((ed) => ({
                visible: vis(ed),
                toolbar: [...ed.querySelectorAll('.tox-toolbar__group button, .tox-toolbar__group [role=button], .tox-tbtn')].map((b) => b.getAttribute('aria-label') || b.title).filter(Boolean),
                height: ed.getBoundingClientRect().height,
            })),
            descriptions: [...p.querySelectorAll('.description, .pkp_helpers_form_input_title_text, span.sub_label, label.sub_label, p')].filter(vis).map(txt).filter(Boolean).slice(0, 40),
            fieldErrors: [...p.querySelectorAll('label.error')].filter(vis).map(txt).filter(Boolean),
            inTabNotice: [...p.querySelectorAll('[id$="Notification"], .pkp_notification')].filter(vis).map(txt).filter(Boolean),
        };
    });
}

/** The page notices (toasts) visible now. */
async function toasts(page) {
    return page.locator('.app__notifications .pkpNotification').allInnerTexts().then((a) => a.map((t) => flat(t, 200))).catch(() => []);
}

/** The top-right user button: its accessible text (initials + username). */
async function userButton(page) {
    const b = page.locator('[data-cy="app-user-nav"] > button').first();
    return {
        text: flat(await b.innerText().catch(() => null), 120),
        aria: await b.getAttribute('aria-label').catch(() => null),
        name: flat(await b.evaluate((e) => e.textContent).catch(() => null), 120),
    };
}

/** Open the user menu and list its entries. */
async function userMenu(page) {
    await page.locator('[data-cy="app-user-nav"] > button').first().click();
    await sleep(500);
    const items = await page.locator('[data-cy="app-user-nav"] nav a, [data-cy="app-user-nav"] nav button').allInnerTexts().catch(() => []);
    return items.map((t) => flat(t, 80));
}

/** Read an editor's content by the textarea name prefix inside a form. */
function editorIn(page, formSel, prefix) {
    return page.evaluate(([f, n]) => {
        const tas = [...document.querySelectorAll(`${f} textarea`)].filter((t) => (t.getAttribute('name') || '').startsWith(n));
        return tas.map((ta) => {
            const e = window.tinymce && window.tinymce.get(ta.id);
            return {id: ta.id, name: ta.getAttribute('name'), init: !!(e && e.initialized), text: e && e.getBody() ? e.getBody().innerText.trim() : null};
        });
    }, [formSel, prefix]);
}

async function waitEditors(page, formSel) {
    await page.waitForFunction((f) => {
        const tas = [...document.querySelectorAll(`${f} textarea`)];
        const eds = tas.map((ta) => window.tinymce && window.tinymce.get(ta.id)).filter(Boolean);
        return eds.length === 0 || eds.every((e) => e.initialized);
    }, formSel, {timeout: 30000}).catch(() => {});
}

async function typeEditor(page, formSel, prefix, text) {
    const [ed] = await editorIn(page, formSel, prefix);
    const body = page.frameLocator(`[id="${ed.id}_ifr"]`).locator('body');
    await body.click();
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Delete');
    await page.keyboard.type(text, {delay: 10});
    await sleep(300);
}

/** The first change-email message to `to` naming `contains`, with its links, sender and body lines. */
async function changeMail(app, {to, contains, since}) {
    const summary = await app.mail.find({to, contains, subject: SUBJECT, since, timeoutMs: 40000});
    const full = await app.mail.fullMessage(summary.ID);
    const grab = (op) => {
        const m = (full.HTML || '').match(new RegExp(`href=['"]([^'"]*/invitation/${op}\\?[^'"]+)['"]`, 'i'));
        return m ? m[1].replace(/&amp;/g, '&') : null;
    };
    const text = full.Text || '';
    return {
        id: summary.ID, subject: full.Subject,
        from: full.From, to: (full.To || []).map((t) => `${t.Name} <${t.Address}>`),
        confirm: grab('accept'), reject: grab('decline'),
        dear: (text.split('\n').find((l) => /^Dear /.test(l.trim())) || '').trim(),
        signOff: flat(text.slice(text.lastIndexOf('Kind regards')), 120),
        namesNew: text.includes(contains) || (full.HTML || '').includes(contains),
        text: flat(text, 1200),
    };
}
const mask = (u) => (u || '').replace(/key=[^&]+/, 'key=…');

/** Users & Roles: search a user and return the row text. */
async function usersRow(page, app, cp, username, email, locale) {
    const seg = locale ? `/${locale}` : '';
    await page.goto(app.url(`/index.php/${cp}${seg}/management/settings/access`));
    await idle(page);
    const search = page.getByRole('searchbox').first();
    await search.waitFor({timeout: 30000});
    await search.fill(username);
    await search.press('Enter');
    const row = page.getByRole('row').filter({hasText: email});
    await row.first().waitFor({timeout: 30000}).catch(() => {});
    await idle(page);
    return flat(await row.first().innerText().catch(() => null), 300);
}

// ---------------------------------------------------------------------------------- the submission wizard (3.5's pages)
/** "Make a Submission" filled and begun; `language` presses that Submission Language. Returns the draft's id. */
async function beginDraft(app, page, cp, title, language) {
    const pages = '../../../../../apps';
    await page.goto(app.url(`/index.php/${cp}/submission`));
    await idle(page);
    if (language) await page.getByRole('radio', {name: new RegExp(language)}).check();
    if (app.name === 'ojs') {
        const {StartSubmissionPage} = require(`${pages}/ojs/playwright/pages/SubmissionWizardPage.js`);
        const start = new StartSubmissionPage(page, cp);
        await start.heading().waitFor({timeout: 30000});
        await start.fillTitle(title);
        if (await start.checklistBox().count()) await start.checklistBox().check();
        if (await start.privacyBox().count()) await start.privacyBox().check();
        await start.begin();
    } else {
        const W = require(`${pages}/${app.name}/playwright/pages/SubmissionWizardPages.js`);
        await W.beginSubmission(page, {title});
    }
    await idle(page);
    return Number(new URL(page.url()).searchParams.get('id'));
}

/** "Continue" until the rail's open step is "Contributors". Returns the steps passed. */
async function toContributors(page) {
    const steps = [];
    const current = async () => flat(await page.locator('.pkpSteps__step__label--current').first().innerText().catch(() => ''));
    await page.locator('.pkpSteps').waitFor({timeout: 30000});
    for (let i = 0; i < 5; i++) {
        steps.push(await current());
        if (/Contributors$/.test(steps[steps.length - 1])) break;
        const before = steps[steps.length - 1];
        await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click();
        for (let n = 0; n < 40 && (await current()) === before; n++) await sleep(250);
        await idle(page);
        await sleep(500);
    }
    return steps;
}

/** The open wizard's contributor list and the first contributor's "Edit" window as data; the window closed again. */
async function readFirstContributor(page, label) {
    const items = page.locator('.listPanel--contributor .listPanel__item, #contributors .listPanel__item');
    await items.first().waitFor({timeout: 30000});
    await sleep(500);
    await snap(page, `${label}-list`);
    const list = {text: flat(await items.first().innerText(), 300), icons: await items.first().locator('svg, img').count(),
        orcidLinks: await items.first().locator('a[href*="orcid.org"], [class*="orcid" i]').count()};
    await items.first().getByRole('button', {name: 'Edit', exact: true}).click();
    const modal = page.locator('[data-cy="active-modal"]').filter({has: page.locator('[id^="contributor-givenName"]')});
    await modal.locator('[id^="contributor-givenName"]').first().waitFor({timeout: 30000});
    await sleep(1500);
    await idle(page);
    await snap(page, `${label}-edit`);
    const edit = await modal.evaluate((m) => {
        const vis = (e) => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);
        const t = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim();
        const inputs = {};
        for (const i of m.querySelectorAll('input[name], select[name]')) if (!['hidden', 'checkbox', 'radio'].includes(i.type)) inputs[i.name] = i.value;
        const editors = (window.tinymce ? window.tinymce.get() : []).filter((e) => m.contains(e.getElement()) || m.contains(e.getContainer()))
            .map((e) => ({id: e.id, text: e.getBody() ? e.getBody().innerText.trim() : null}));
        const orcid = [...m.querySelectorAll('.pkpFormField')].find((f) => /ORCID/.test(t(f)));
        return {inputs, editors, affiliations: [...m.querySelectorAll('#contributor-affiliations, [id*="affiliations"]')].filter(vis).map(t).slice(0, 2),
            orcid: orcid ? {text: t(orcid), buttons: [...orcid.querySelectorAll('button')].filter(vis).map(t), links: [...orcid.querySelectorAll('a')].map((a) => a.getAttribute('href')), images: orcid.querySelectorAll('img, svg').length} : null};
    });
    await modal.getByRole('button', {name: 'Close', exact: true}).first().click();
    await sleep(800);
    return {list, edit};
}

// ---------------------------------------------------------------------------------- an installation of the script's own
function setKey(text, section, key, value) {
    const lines = text.split('\n');
    const from = lines.findIndex((l) => l.trim() === `[${section}]`);
    let to = lines.findIndex((l, i) => i > from && /^\[[a-z0-9_]+\]\s*$/i.test(l.trim()));
    if (to < 0) to = lines.length;
    const at = lines.findIndex((l, i) => i > from && i < to && new RegExp(`^\\s*${key}\\s*=`).test(l));
    if (at >= 0) lines[at] = `${key} = ${value}`; else lines.splice(from + 1, 0, `${key} = ${value}`);
    return lines.join('\n');
}

async function ownServer(app) {
    const port = app.basePort + 76, origin = `http://127.0.0.1:${port}`, root = path.resolve(REPO, app.root);
    const db = `${app.db}_u03k1_${process.env.PROBE_RUN || 'x'}`.toLowerCase().replace(/[^a-z0-9_]/g, '');
    const cfg = outFile('own-config.inc.php'), logFile = outFile('own-server.log'), cache = outFile('own-cache.d').replace(/\/?$/, '');
    if (await new Promise((ok) => { const s = net.connect(port, '127.0.0.1', () => { s.destroy(); ok(true); }); s.on('error', () => ok(false)); })) throw new Error(`port ${port} is taken`);
    const psql = (q) => execFileSync('psql', ['-X', '-tA', '-F', '|', '-d', db, '-c', q], {encoding: 'utf8'}).trim();
    execFileSync('dropdb', ['--if-exists', '--force', db]);
    execFileSync('createdb', [db]);
    execFileSync('bash', ['-c', `set -o pipefail; pg_dump --no-owner -d "${app.db}" | psql -X -q -v ON_ERROR_STOP=1 -d "${db}" >/dev/null`]);
    fs.mkdirSync(cache, {recursive: true});
    let text = fs.readFileSync(path.resolve(REPO, app.configFile), 'utf8');
    for (const [s, k, v] of [['general', 'base_url', `"${origin}"`], ['database', 'name', db], ['cache', 'path', cache]]) text = setKey(text, s, k, v);
    fs.writeFileSync(cfg, text);
    const fd = fs.openSync(logFile, 'a');
    const child = spawn('php', ['-d', 'max_execution_time=120', '-S', `127.0.0.1:${port}`, '-t', root],
        {cwd: root, detached: true, env: {...process.env, PHP_CLI_SERVER_WORKERS: '4', PKP_CONFIG_FILE: cfg, TEST_API_KEY: app.testApiKey}, stdio: ['ignore', fd, fd]});
    const up = () => new Promise((ok) => { const r = http.get(`${origin}/README.md`, (x) => { x.resume(); ok(true); }); r.on('error', () => ok(false)); });
    for (let i = 0; i < 60 && !(await up()); i++) await sleep(250);
    return {
        origin, db, psql, app: {...app, baseURL: origin, port, db, url: (p) => `${origin}${p}`},
        close() {
            try { process.kill(-child.pid, 'SIGTERM'); } catch { /* gone */ }
            fs.closeSync(fd);
            execFileSync('dropdb', ['--if-exists', '--force', db]);
            for (const f of [cfg, cache]) fs.rmSync(f, {force: true, recursive: true});
        },
    };
}

module.exports = {
    beginDraft, toContributors, readFirstContributor, ownServer,
    flat, sleep, TABS, FORMS, SAVED, QUESTION, SUBJECT, browserFor, snap, tabLink, panel, formOf, waitForm, pressTab,
    selectedTab, tabFacts, toasts, userButton, userMenu, editorIn, waitEditors, typeEditor, changeMail, mask, usersRow,
};
