// U50 "Issues" on stable-3_5_0, claim check K3: "Order" in an issue's "Table of Contents" and all it saves (Rules 10 to
// 10c, A21, A22, A29, A31; notes td27, td28), the "Open Access" tick (Rule 13), Settings bullets 1, 2 and 4.
//
//   PART=<part> PROBE_RUN=s1 PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U50-stable-3_5_0 PROBE_AGENT=ccK3 \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U50-stable-3_5_0/K3/k3.js        (then PROBE_RUN=s2)
//
// No `bin/app-lock.sh` in front: the script takes the app's shared lock itself, and gives it up and asks again after a
// screen once it has held it 150 s, so that a waiting fix trial gets its turn. Every part seeds its own scratch journal,
// so the parts run side by side (bin/par.sh). Each part and run keeps its own files, <name>-<run>.<part>-<app>; the answers
// are in facts-*, a stopped step reads FAILED there. No other script is needed.
//
// Parts (OJS unless said):
//   order    Rules 10, 10a, 10b: what "Order" offers; section headings and articles dragged, "Done" and "Cancel ordering";
//            a future issue; the Editor, the Production Editor and the Site Administrator; one article; no article
//   journal  A21: the journal's "Sections" reordered after issues were put in order; "Order" pressed on one again
//   gap      A21: "Done" with no heading moved, on an issue that lacks sections of the journal; then the journal reordered
//   leave    Rule 10: every way out of the tab with a section or an article dragged and not saved
//   later    Rules 10b, 10c, A29, A31 (td28): articles added, removed, moved to another section, given new versions
//   never    A22: never-ordered issues read again and again
//   access   Rule 13: "Open Access" ticked and unticked, what a visitor's link then does, a tick while ordering
//   modes    Settings 1: a journal made on "Create Journal", the three "Publishing Mode" choices on screen
//   none     Settings 1, third choice: every role on five pages; "Publish Issue"'s email box
//   delayed  Settings 2: "Delayed Open Access" at "Disabled" and at a number of months
//   hide     Settings 4: a section's "Omit the title of this section…"
//   apps     {OMP OPS} the same settings and addresses there, read only
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, drainJobs} = kit;

const PART = process.env.PART;
const PARTS = ['order', 'journal', 'gap', 'leave', 'later', 'never', 'access', 'modes', 'none', 'delayed', 'hide', 'apps'];
if (!PARTS.includes(PART)) throw new Error(`PART= one of ${PARTS.join(', ')}`);
process.env.PROBE_RUN = `${process.env.PROBE_RUN || 's1'}.${PART}`;

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

// ---- the app lock
const HOLD = 150;
let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    if (holder) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: path.join(__dirname, '../../../../../../..'), stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const yieldLock = async () => { if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } };

forEachApp(async (app) => {
    appName = app.name;
    if ((app.name === 'ojs') === (PART === 'apps')) return;
    await take();
    try { await main(app); } finally { await give(); }
});

async function main(app) {
    const {IssuesAdmin, IssueReader} = require('../../../pages/IssuesPages.js');
    const {SectionsTab} = require('../../../pages/SectionsPages.js');
    const {AccessSettings, SUBSCRIPTIONS_TEXT: MODE} = require('../../../pages/SubscriptionsPages.js');
    const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');

    const fact = (k, v) => { record('facts', {[k]: v}, {merge: true}); console.log(`[k3 ${PART}] ${k}: ${JSON.stringify(v).slice(0, 900)}`); };
    const rows = (q) => sql(app, q).split('\n').filter(Boolean);

    // The driver's browser and a visitor's, who never signs in.
    const D = await launch(app);
    const V = await launch(app);
    const page = D.page;
    const dialogs = [];
    page.on('dialog', async (d) => { dialogs.push({type: d.type(), message: d.message()}); await d.accept().catch(() => {}); });
    const saves = [];
    page.on('response', (r) => { if (r.request().method() === 'POST' && /save-sequence|set-access-status/.test(r.url())) saves.push(`${r.url().split('/').pop().replace(/\?.*/, '')} ${r.status()}`); });

    async function snap(p, name, extra = {}) {
        let s;
        try { s = await screen(p); } catch (e) { s = {url: p.url(), screenError: flat(e.message)}; }
        Object.assign(s, extra);
        record(name, s);
        await shot(p, name, {viewport: true}).catch(() => {});
        await yieldLock();
        return s;
    }
    async function step(k, fn) {
        let v;
        const d0 = dialogs.length;
        try { v = (await fn()) ?? 'done'; } catch (e) {
            v = {FAILED: flat(e.stack || e.message, 900)};
            await page.mouse.up().catch(() => {});
            await snap(page, `failed-${k.replace(/\W+/g, '-')}`).catch(() => {});
        }
        if (dialogs.length > d0 && v && typeof v === 'object' && !Array.isArray(v)) v.browserQuestions = dialogs.slice(d0);
        fact(k, v);
        return v;
    }

    // ---- the scratch journal
    let J = null, t = null, issues = {}, subs = {};
    let who = null;
    const as = async (user, cp = J) => { if (who === `${user}@${cp}`) return; await signIn(page, user, {contextPath: cp}); await idle(page); who = `${user}@${cp}`; };
    const label = (k) => `Vol. ${issues[k].volume} No. ${issues[k].number} (${issues[k].year})`;
    const listTab = (k) => (issues[k].published ? 'Back Issues' : 'Future Issues');
    const SEC = [{abbrev: 'ART', title: 'Articles'}, {abbrev: 'REV', title: 'Reviews'}, {abbrev: 'ESS', title: 'Essays'}];

    /** A journal with the issues `list` ({key: published?}) and, unless said, a manager and an author. */
    async function journal(list, {sections = SEC, users = [], ...extra} = {}) {
        t = tag('u50k3');
        const wanted = Object.entries(list).map(([k, v], i) => [k, {volume: i + 1, number: '1', year: 2026, ...(v === true ? {published: true} : v || {})}]);
        const c = await app.api.createContext({
            tag: t, context: {name: `Order Review ${t}`, acronym: 'OR', contactName: 'Mia Manager', contactEmail: `${t}c@mail.test`}, sections,
            users: [{username: `${t}mg`, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'}, {username: `${t}au`, roles: ['author'], givenName: 'Ada', familyName: 'Alpha'}, ...users.map(([k, role]) => ({username: `${t}${k}`, roles: [role], givenName: k.toUpperCase(), familyName: 'Person'}))],
            issues: wanted.map(([, v]) => v), ...extra,
        });
        J = c.path;
        for (const [k, v] of wanted) issues[k] = {...v, id: (c.issues || []).find((i) => String(i.volume) === String(v.volume)).id};
        fact('journal', {path: J, id: c.contextId, issues});
        return c;
    }
    /** An article titled `short`: published (scheduled in a future issue) into issue `k`, or left in Production. */
    async function article(short, section, k, extra = {}) {
        const {volume, number, year} = k ? issues[k] : {};
        const r = await app.api.createSubmission({
            context: J, submitter: `${t}au`, tag: `${t}${short.replace(/\W/g, '')}`, title: short, section, decisions: ['skipExternalReview', 'sendToProduction'],
            ...(k ? {published: true, issue: {volume, number, year}} : {}), ...extra,
        });
        subs[short] = r.submissionId;
        return r;
    }
    /** `n` articles a section in issue `k`: "<k> a1", "<k> r1", "<k> e1". */
    async function fill(k, {a = 0, r = 0, e = 0}, extra) {
        for (const [key, n, abbrev] of [['a', a, 'ART'], ['r', r, 'REV'], ['e', e, 'ESS']]) for (let i = 1; i <= n; i++) await article(`${k} ${key}${i}`, abbrev, k, extra);
    }

    // ---- reads
    const admin = () => new IssuesAdmin(page, J);
    async function openToc(k) {
        const a = admin();
        await a.goto(listTab(k));
        const win = await a.openManagement(listTab(k), label(k));
        await win.openTab('Table of Contents');
        await idle(page);
        await sleep(300);
        return win;
    }
    const tocDom = (win) => win.tocGrid().evaluate((root) => [...root.querySelectorAll('tbody')].filter((tb) => tb.getClientRects().length).map((tb) =>
        [...tb.querySelectorAll('tr.gridRow')].filter((tr) => tr.getClientRects().length).map((tr) => ((tr.classList.contains('has_extras') ? '' : '# ') + ((tr.querySelector('td .gridCellContainer') || tr).textContent || '').replace(/\s+/g, ' ').trim()))).filter((b) => b.length));
    const blocks = async (win) => (await tocDom(win)).map((b) => b.join(' | '));
    const pageBlocks = async (p) => {
        const out = [];
        for (const x of await new IssueReader(p, J).tocOutline()) { if (x.startsWith('# ') || !out.length) out.push(x); else out[out.length - 1] += ` | ${x}`; }
        return out;
    };
    async function issuePage(k, name) {
        const p = issues[k].published ? V.page : page;   // a future issue's page opens for the editors only
        await p.goto(app.url(`/index.php/${J}/issue/view/${issues[k].id}`));
        await idle(p);
        const b = await pageBlocks(p).catch((e) => [`FAILED ${flat(e.message, 120)}`]);
        if (name) await snap(p, name, {blocks: b});
        return b;
    }
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    /** The tab (a fresh load) and the issue's page, with the places stored (evidence only). */
    async function read(k, name) {
        const tab = await blocks(await openToc(k));
        await snap(page, `${name}-tab`, {blocks: tab});
        const pg = await issuePage(k, `${name}-page`);
        return {tab, page: same(tab, pg) ? 'as the tab' : pg, stored: stored(k)};
    }
    const stored = (k) => {
        const sec = Object.fromEntries(rows(`select section_id, setting_value from section_settings where setting_name='title' and locale='en' and section_id in (select section_id from sections where journal_id=(select journal_id from journals where path='${J}'))`).map((l) => l.split('|')));
        const short = Object.fromEntries(Object.entries(subs).map(([a, id]) => [String(id), a]));
        return {
            sections: rows(`select section_id, seq from custom_section_orders where issue_id=${issues[k].id} order by seq, section_id`).map((l) => { const [i, s] = l.split('|'); return `${sec[i]} ${s}`; }).join(', '),
            articles: rows(`select submission_id, publication_id, version, seq, status, section_id from publications where issue_id=${issues[k].id} order by section_id, seq, submission_id, publication_id`).map((l) => { const [s, , v, q, st, se] = l.split('|'); return `${short[s] || s} v${v} seq ${q} status ${st} ${sec[se]}`; }),
        };
    };

    // ---- "Order"
    const head = (win, title) => win.tocGrid().locator('tr.gridRow:not(.has_extras)').filter({hasText: title}).first();
    const art = (win, title) => win.articleRow(title);
    /** A mouse drag: pressed 40 px into the row, moved in steps, released past the target's top or bottom edge, or on its middle. */
    async function drag(moving, target, where) {
        await moving.scrollIntoViewIfNeeded();
        const from = await moving.boundingBox();
        const to = await target.boundingBox();
        if (!from || !to) throw new Error('drag: a row has no box');
        const x = from.x + 40, y0 = from.y + from.height / 2;
        const dir = where === 'above' ? -1 : where === 'below' ? 1 : Math.sign(to.y - from.y) || 1;
        await page.mouse.move(x, y0);
        await page.mouse.down();
        await page.mouse.move(x, y0 + dir * 6, {steps: 4});
        if (where === 'onto') await page.mouse.move(x, to.y + to.height / 2, {steps: 25});
        else { const edge = where === 'above' ? to.y + 4 : to.y + to.height - 4; await page.mouse.move(x, edge, {steps: 25}); await page.mouse.move(x, edge + dir * 12, {steps: 6}); }
        await sleep(250);
        const held = await page.evaluate(() => { const h = document.querySelector('.ui-sortable-helper'); return h ? {tag: h.tagName.toLowerCase(), rows: h.tagName === 'TBODY' ? [...h.querySelectorAll('tr.gridRow')].length : 1} : null; });
        await page.mouse.up();
        await sleep(600);
        return held;
    }
    /** One go at "Order": the drags, then "Done" or "Cancel ordering"; the list after each, then a fresh tab and the page. */
    async function round(name, k, drags, end = 'done') {
        const win = await openToc(k);
        const o = {before: await blocks(win), drags: []};
        await win.tocOrdering().start();
        await sleep(400);
        for (const [what, moving, target, where] of drags) {
            const to = await target(win);
            if (!to) { o.drags.push({what, skipped: 'there already'}); continue; }
            const held = await drag(await moving(win), to, where);
            o.drags.push({what, held, dropped: await blocks(win)});
        }
        await snap(page, `${name}-1-dropped`, {blocks: o.drags});
        const n = saves.length;
        if (end === 'done') { const r = await win.tocOrdering().done(); o.done = r.status(); } else await win.tocOrdering().cancel();
        await idle(page);
        await sleep(700);
        o.sent = saves.slice(n);
        o.sameTabAfter = await blocks(win);
        o.orderingAfter = await win.tocOrdering().doneLink().isVisible().catch(() => null);
        o.notices = (await snap(page, `${name}-2-${end}`, {blocks: o.sameTabAfter})).notices;
        Object.assign(o, {fresh: await read(k, `${name}-3`)});
        return o;
    }
    /** Settings › Journal › "Sections" put into `order` by drags, then "Done". */
    async function journalSections(order, name) {
        const tab = new SectionsTab(page, J);
        await tab.goto();
        const titles = async () => (await tab.titleCells().allInnerTexts()).map((x) => flat(x, 60));
        const o = {before: await titles()};
        await tab.startOrdering();
        await sleep(400);
        for (let i = 0; i < order.length; i++) { const now = await titles(); if (now[i] !== order[i]) { await tab.drag(order[i], now[i]); await sleep(600); } }
        o.dropped = await titles();
        o.done = (await tab.done()).status();
        await tab.reload();
        o.after = await titles();
        await snap(page, name, o);
        return o;
    }
    /** A seeded journal stores its sections at 0, 2, 3; the screen's own places are 0, 1, 2 (seed-facts). */
    const normal = () => step('sections put in the screen\'s own places', async () => { await as(`${t}mg`); await journalSections(['Reviews', 'Articles', 'Essays'], 'norm-1'); return journalSections(['Articles', 'Reviews', 'Essays'], 'norm-2'); });

    // ---- the workflow
    const PublishScreen = () => { const C = require(path.join(app.suiteDir, 'pages', 'PublishSchedulePages.js')).PublishScreen; return new C(page, J); };
    async function issueEntry(short) {
        const w = PublishScreen();
        await w.gotoEditorial(subs[short]);
        await w.openIssuePage();
        await idle(page);
        await sleep(700);
        return w;
    }
    const buttons = async (w) => (await w.controlsRight().getByRole('button').allInnerTexts()).map((x) => flat(x, 40));
    /** The header's publish button, the issue picked where it is asked for, the confirmation. */
    async function publish(short, k) {
        const w = await issueEntry(short);
        const o = {buttons: await buttons(w)};
        await w.controlsRight().getByRole('button', {name: /^(Publish|Schedule For Publication)$/}).first().click();
        const deadline = Date.now() + T;
        while (!(await w.issueWindow().isVisible().catch(() => false)) && !(await w.publishWindow().isVisible().catch(() => false))) { if (Date.now() > deadline) throw new Error('no publish window'); await sleep(200); }
        if (await w.issueWindow().isVisible().catch(() => false)) { await w.expectIssueWindow(); await sleep(500); await w.pickIssue(label(k)); await w.saveIssueWindow(); o.issue = `picked ${label(k)}`; }
        await w.confirmationBody().waitFor({timeout: T});
        await sleep(500);
        o.says = flat(await w.confirmationBody().innerText(), 300);
        await w.confirmPublishing(await w.confirmationBody().getByRole('button', {name: /^(Publish|Schedule For Publication)$/}).last().innerText().then((x) => x.trim()));
        await idle(page);
        const s = await snap(page, `publish-${short.replace(/\W+/g, '-')}`);
        o.notices = s.notices;
        o.buttonsAfter = await buttons(w);
        return o;
    }
    async function newVersion(short) { const w = await issueEntry(short); await w.createNewVersion(); await idle(page); await sleep(800); return 'made'; }
    async function unpublish(short) { const w = await issueEntry(short); await w.unpublish(); await idle(page); await sleep(500); return 'unpublished'; }
    async function setSection(short, to) {
        const name = `section-${short.replace(/\W+/g, '-')}-${to}`;
        let w = await issueEntry(short);
        const select = () => w.primaryColumn().locator('select[name="sectionId"]');
        const chosen = async () => flat(await select().locator('option:checked').innerText());
        const o = {shown: await chosen(), greyed: await select().isDisabled(), saveOffered: await w.pageSave().isVisible(), saveEnabled: await w.pageSave().isEnabled(), headerButtons: await buttons(w)};
        await snap(page, `${name}-1`);
        await select().selectOption({label: to});
        await sleep(300);
        const answer = page.waitForResponse((r) => r.request().method() !== 'GET' && /\/submissions\/\d+\/publications\/\d+$/.test(new URL(r.url()).pathname), {timeout: T});
        await w.pageSave().click();
        o.save = (await answer).status();
        await idle(page);
        const s = await snap(page, `${name}-2-saved`);
        Object.assign(o, {notices: s.notices, footer: flat(await w.primaryColumn().locator('.pkpFormPage__footer').innerText().catch(() => null), 100), afterSave: await chosen()});
        w = await issueEntry(short);
        o.afterReload = await chosen();
        return o;
    }
    async function remove(k, title) {
        const win = await openToc(k);
        const dlg = await win.openRemove(title);
        const answered = page.waitForResponse((r) => /remove-article/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
        await dlg.getByRole('button', {name: 'OK', exact: true}).click();
        const r = await answered;
        await idle(page);
        await sleep(600);
        return {status: r.status(), sameTabAfter: await blocks(win)};
    }
    const put = (title, target, where) => [`"${title}" ${where} "${target}"`, (w) => art(w, title), (w) => art(w, target), where];
    /** The first article of the section that holds `title` (null when that is `title` itself). */
    const topOf = (title) => async (w) => { const b = (await tocDom(w)).find((x) => x.includes(title)) || []; const first = b.find((x) => !x.startsWith('# ')); return first && first !== title ? art(w, first) : null; };
    /** Drags that put a section's articles into `order`: each to the top in turn, the last one first. */
    const into = (order) => [...order].reverse().map((title) => [`"${title}" to the top of its section`, (w) => art(w, title), topOf(title), 'above']);

    const run = {
        // ================================================================ Rules 10, 10a, 10b
        async order() {
            await journal({i1: true, i2: true, i3: true, i4: true, one: true, none: true, fut: null}, {users: [['ed', 'editor'], ['pe', 'productionEditor']]});
            for (const k of ['i1', 'i2', 'i3', 'i4', 'fut']) await fill(k, {a: 3, r: 2, e: 1});
            await fill('one', {a: 1});
            await normal();
            await step('what "Order" offers', async () => {
                const win = await openToc('i1');
                const g = win.tocGrid();
                const seen = async () => ({
                    links: (await g.locator('a:visible, button:visible').allInnerTexts()).map((x) => flat(x, 40)).filter(Boolean),
                    list: await blocks(win), arrows: await g.locator('a.show_extras:visible').count(),
                    moveIcons: await g.locator('tr.gridRow').evaluateAll((trs) => trs.filter((r) => r.getClientRects().length).map((r) => { const m = r.querySelector('.pkp_linkaction_moveItem'); return `${(r.querySelector('td .gridCellContainer') || r).textContent.replace(/\s+/g, ' ').trim()}: ${m && m.getClientRects().length ? `icon, ${getComputedStyle(m).cursor}` : 'none'}`; })),
                    finishBelowList: await g.evaluate((r) => { const f = r.querySelector('.order_finish_controls'); const tb = r.querySelector('table'); return f && f.getClientRects().length ? f.getBoundingClientRect().top >= tb.getBoundingClientRect().bottom - 1 : null; }),
                });
                const o = {};
                await snap(page, 'offer-1-list'); o.list = await seen();
                await loc(page, 'Table of Contents: "Order"', win.tocOrdering().orderLink());
                await win.tocOrdering().start(); await sleep(400);
                await snap(page, 'offer-2-ordering'); o.ordering = await seen();
                await loc(page, 'Table of Contents, ordering: "Done"', win.tocOrdering().doneLink());
                await loc(page, 'Table of Contents, ordering: "Cancel ordering"', win.tocOrdering().cancelLink());
                await loc(page, 'Table of Contents, ordering: a section heading', head(win, 'Reviews'));
                await win.tocOrdering().orderLink().click(); await sleep(800);
                o.orderPressedAgain = await seen();
                return o;
            });
            const H = (what, a, b, where) => [what, (w) => head(w, a), (w) => (b.startsWith('#') ? head(w, b.slice(1)) : art(w, b)), where];
            await step('second heading above the first, Done', () => round('sec-up', 'i1', [H('"Reviews" above "Articles"', 'Reviews', '#Articles', 'above')]));
            await step('the journal and another issue after it', async () => { const tab = new SectionsTab(page, J); await tab.goto(); await snap(page, 'sec-up-4-journal'); return {journal: (await tab.titleCells().allInnerTexts()).map((x) => flat(x, 60)), i2: await read('i2', 'sec-up-5-i2')}; });
            await step('first heading below the last row, Done', () => round('sec-down', 'i1', [H('first heading below "i1 e1"', 'Reviews', 'i1 e1', 'below')]));
            await step('last heading above the first, Cancel ordering', () => round('sec-cancel', 'i1', [H('"Reviews" (last) above "Articles"', 'Reviews', '#Articles', 'above')], 'cancel'));
            await step('headings released in their own sections, Done', () => round('sec-own', 'i2', [H('"Articles" on its last article', 'Articles', 'i2 a3', 'onto'), H('"Reviews" on its first article', 'Reviews', 'i2 r1', 'onto'), H('"Essays" below its article', 'Essays', 'i2 e1', 'below')]));
            await step('an article within its section, Cancel ordering', () => round('art-cancel', 'i3', [['last of "Articles" above the first', (w) => w.tocGrid().locator('tr.gridRow.has_extras').nth(2), (w) => w.tocGrid().locator('tr.gridRow.has_extras').nth(0), 'above']], 'cancel'));
            await step('an article within its section, Done', () => round('art-done', 'i3', into(['i3 a3', 'i3 a1', 'i3 a2'])));
            await step('the middle place, Done', () => round('art-mid', 'i3', [put('i3 a3', 'i3 a1', 'onto')]));
            await step('articles toward other sections, Done', () => round('art-out', 'i3', [
                ['last of "Articles" below the "Reviews" heading', (w) => w.tocGrid().locator('tr.gridRow.has_extras').nth(2), (w) => head(w, 'Reviews'), 'below'],
                ['first of "Articles" below the last row of the list', (w) => w.tocGrid().locator('tr.gridRow.has_extras').nth(0), (w) => art(w, 'i3 e1'), 'below'],
                ['first of "Reviews" above the first article', (w) => w.tocGrid().locator('tr.gridRow.has_extras').nth(3), (w) => w.tocGrid().locator('tr.gridRow.has_extras').nth(0), 'above'],
                put('i3 e1', 'i3 r2', 'above')]));
            await step('their "Section" after it', async () => { const o = {}; for (const s of ['i3 a1', 'i3 a2', 'i3 a3', 'i3 r1', 'i3 e1']) { const w = await issueEntry(s); o[s] = flat(await w.primaryColumn().locator('select[name="sectionId"] option:checked').innerText()); } return o; });
            await step('articles above their own heading, Done', () => round('art-head', 'i3', [
                ['last of "Articles" above the "Articles" heading (the top of the list)', (w) => w.tocGrid().locator('tr.gridRow.has_extras').nth(2), (w) => head(w, 'Articles'), 'above'],
                ['last of "Reviews" above the "Reviews" heading', (w) => w.tocGrid().locator('tr.gridRow.has_extras').nth(4), (w) => head(w, 'Reviews'), 'above']]));
            await step('future issue: last heading above the first, Done', () => round('fut', 'fut', [H('"Essays" above "Articles"', 'Essays', '#Articles', 'above'), ['last of "Articles" above the first', (w) => w.tocGrid().locator('tr.gridRow.has_extras').nth(3), (w) => w.tocGrid().locator('tr.gridRow.has_extras').nth(1), 'above']]));
            await step('one article: "Order"', async () => {
                const win = await openToc('one');
                const o = {orderShown: await win.tocOrdering().orderLink().isVisible().catch(() => false)};
                await snap(page, 'one-1');
                if (o.orderShown) Object.assign(o, await round('one', 'one', []));
                return o;
            });
            await step('no article: "Order"', async () => {
                const win = await openToc('none');
                const s = await snap(page, 'none-1');
                const o = {orderShown: await win.tocOrdering().orderLink().isVisible().catch(() => false), text: flat(s.text.dialog, 300)};
                if (o.orderShown) { await win.tocOrdering().orderLink().click(); await sleep(1000); const s2 = await snap(page, 'none-2-ordering'); o.pressed = flat(s2.text.dialog, 300); o.doneShown = await win.tocOrdering().doneLink().isVisible().catch(() => false); if (o.doneShown) { const n = saves.length; await win.tocOrdering().doneLink().click(); await sleep(2500); o.sent = saves.slice(n); o.doneStillShown = await win.tocOrdering().doneLink().isVisible(); const s3 = await snap(page, 'none-3-done'); o.notices = s3.notices; } }
                return o;
            });
            for (const [k, name] of [[`${t}ed`, 'Editor'], [`${t}pe`, 'Production Editor'], ['admin', 'Site Administrator']]) {
                await step(`as the ${name}`, async () => { await as(k); return round(`role-${name.replace(/ .*/, '').toLowerCase()}`, 'i4', [['the second heading above the first', (w) => w.tocGrid().locator('tr.gridRow:not(.has_extras)').nth(1), (w) => w.tocGrid().locator('tr.gridRow:not(.has_extras)').nth(0), 'above'], ['the list\'s second article above its first', (w) => w.tocGrid().locator('tr.gridRow.has_extras').nth(1), (w) => w.tocGrid().locator('tr.gridRow.has_extras').nth(0), 'above']]); });
            }
        },

        // ================================================================ A21
        async journal() {
            await journal({all: true, part: true, done: true, never: true, fut: null});
            for (const k of Object.keys(issues)) await fill(k, {a: 2, r: 1, e: 1});
            await normal();
            const H = (a, b) => [`"${a}" above "${b}"`, (w) => head(w, a), (w) => head(w, b), 'above'];
            await step('all: every section moved, two "Done"s', async () => [await round('all-1', 'all', [H('Reviews', 'Articles')]), await round('all-2', 'all', [H('Essays', 'Reviews')])]);
            // Dropped above the second heading a section lands first in the list, so the second is taken below the last row instead.
            await step('part: "Reviews" below the last row, "Articles" left first', () => round('part', 'part', [['"Reviews" below "part e1"', (w) => head(w, 'Reviews'), (w) => art(w, 'part e1'), 'below']]));
            await step('done: "Done" with no section moved', () => round('done', 'done', []));
            await step('fut: "Essays" above "Reviews" on a future issue', () => round('fut', 'fut', [H('Essays', 'Reviews')]));
            const all = async (n) => { const o = {}; for (const k of Object.keys(issues)) o[k] = await read(k, `${n}-${k}`); return o; };
            await step('before', () => all('before'));
            await step('the journal\'s sections reordered', () => journalSections(['Reviews', 'Essays', 'Articles'], 'sections-1'));
            await step('after', () => all('after'));
            await step('part: ordered again', () => round('again', 'part', [['"Articles" above the first heading', (w) => head(w, 'Articles'), (w) => w.tocGrid().locator('tr.gridRow:not(.has_extras)').first(), 'above']]));
            await step('the journal\'s sections reordered again', () => journalSections(['Essays', 'Reviews', 'Articles'], 'sections-2'));
            await step('after the second reorder', () => all('after2'));
        },

        // ================================================================ A21, an issue that lacks sections of the journal
        async gap() {
            await journal({done: true, never: true}, {sections: [...SEC, {abbrev: 'NOT', title: 'Notes'}]});
            for (const k of ['done', 'never']) { await article(`${k} a1`, 'ART', k); await article(`${k} a2`, 'ART', k); await article(`${k} n1`, 'NOT', k); }
            await step('the four sections put in the screen\'s own places', async () => { await as(`${t}mg`); await journalSections(['Reviews', 'Articles', 'Essays', 'Notes'], 'gap-norm-1'); return journalSections(['Articles', 'Reviews', 'Essays', 'Notes'], 'gap-norm-2'); });
            const both = async (n) => ({done: await read('done', `${n}-done`), never: await read('never', `${n}-never`)});
            await step('gap: before', () => both('gap-0'));
            await step('done: an article dragged, no heading touched, "Done"', () => round('gap-done', 'done', into(['done a2', 'done a1'])));
            await step('gap: after "Done"', () => both('gap-1'));
            await step('the journal\'s sections reordered, "Articles" still above "Notes"', () => journalSections(['Reviews', 'Essays', 'Articles', 'Notes'], 'gap-sections'));
            await step('gap: after the journal\'s reorder', () => both('gap-2'));
        },

        // ================================================================ Rule 10: the ways out
        async leave() {
            await journal({i1: true, i2: true}, {sections: SEC.slice(0, 2)});
            await fill('i1', {a: 3, r: 1});
            await as(`${t}mg`);
            await step('one order saved, so that a drag that is lost shows', () => round('base', 'i1', into(['i1 a1', 'i1 a2', 'i1 a3'])));
            const what = {
                section: (w) => drag(head(w, 'Reviews'), head(w, 'Articles'), 'above'),
                article: (w) => drag(art(w, 'i1 a3'), art(w, 'i1 a1'), 'above'),
            };
            const ways = {
                'the "Issue Data" tab': async (w) => { await w.tab('Issue Data').click(); await sleep(1500); await idle(page); const s = await snap(page, 'way-tab-on-issue-data'); await w.openTab('Table of Contents'); await sleep(800); return {notices: s.notices, listBack: await blocks(w), stillOrdering: await w.tocOrdering().doneLink().isVisible().catch(() => null)}; },
                'the "Issue Galleys" tab': async (w) => { await w.tab('Issue Galleys').click(); await sleep(1500); await idle(page); await w.openTab('Table of Contents'); await sleep(800); return {listBack: await blocks(w), stillOrdering: await w.tocOrdering().doneLink().isVisible().catch(() => null)}; },
                '"Close"': async (w) => { await w.dialog.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(2000); return {windowStillOpen: await w.dialog.isVisible().catch(() => false)}; },
                'Escape': async (w) => { await page.keyboard.press('Escape'); await sleep(2000); return {windowStillOpen: await w.dialog.isVisible().catch(() => false)}; },
                'a press beside the window': async (w) => { await page.mouse.click(8, 450); await sleep(2000); return {windowStillOpen: await w.dialog.isVisible().catch(() => false)}; },
                'another address': async () => { await page.goto(app.url(`/index.php/${J}/management/settings/context`)); return {}; },
                'reload': async () => { await page.reload(); return {}; },
                'the browser\'s Back': async () => { await page.goBack(); await sleep(1500); return {landed: page.url().replace(/^https?:\/\/[^/]+/, '')}; },
            };
            for (const [dragged, move] of Object.entries(what)) for (const [way, go] of Object.entries(ways)) {
                await step(`${dragged} dragged, ${way}`, async () => {
                    if (/Back/.test(way)) { await page.goto(app.url(`/index.php/${J}/dashboard/editorial`)); await idle(page); }
                    let win;
                    if (/Back/.test(way)) { await page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link', {name: 'Issues', exact: true}).first().click(); await page.waitForURL(/manageIssues/); await admin().showTab('Back Issues'); win = await admin().openManagement('Back Issues', label('i1')); await win.openTab('Table of Contents'); await idle(page); } else win = await openToc('i1');
                    const o = {before: await blocks(win)};
                    await win.tocOrdering().start(); await sleep(400);
                    await move(win);
                    o.dropped = await blocks(win);
                    const d0 = dialogs.length, n = saves.length;
                    Object.assign(o, await go(win));
                    await idle(page);
                    const s = await snap(page, `way-${dragged}-${way.replace(/\W+/g, '-')}`);
                    Object.assign(o, {questions: dialogs.slice(d0), notices: s.notices, sent: saves.slice(n)});
                    const again = await openToc('i1');
                    o.reopened = await blocks(again);
                    o.lost = same(o.reopened, o.before);
                    return o;
                });
            }
            await step('Escape: in "Order" with nothing dragged, on the tab out of "Order", and with the focus on "Close"', async () => {
                const open = (w) => w.dialog.isVisible().catch(() => false); const o = {};
                const focus = () => page.evaluate(() => { const e = document.activeElement; return `${e.tagName.toLowerCase()} ${(e.className || '').toString().slice(0, 60)} ${(e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30)}`; });
                let w = await openToc('i1'); await w.tocOrdering().start(); await sleep(400); o.focusInOrder = await focus(); await page.keyboard.press('Escape'); await sleep(1500); o.inOrder = await open(w); o.stillOrdering = await w.tocOrdering().doneLink().isVisible().catch(() => null);
                await snap(page, 'escape-in-order');
                w = await openToc('i1'); o.focusOnTab = await focus(); await page.keyboard.press('Escape'); await sleep(1500); o.onTab = await open(w);
                w = await openToc('i1'); await w.dialog.getByRole('button', {name: 'Close', exact: true}).first().focus(); await page.keyboard.press('Escape'); await sleep(1500); o.onClose = await open(w);
                return o;
            });
            await step('the issue\'s page at the end', () => read('i1', 'end'));
        },

        // ================================================================ Rules 10b, 10c (td28)
        async later() {
            await journal({add: true, move: true, wait: true, keep: true, raw: true, fut: null, sec: true});
            for (const k of ['add', 'move', 'wait', 'keep', 'raw', 'fut']) await fill(k, {a: 3, r: 3});
            await fill('sec', {a: 1, r: 1});
            for (const [s, a] of [['new a1', 'ART'], ['new a2', 'ART'], ['new f1', 'ART'], ['new e1', 'ESS']]) await article(s, a, null);
            await normal();
            const both = (k) => [...into([`${k} r3`, `${k} r1`, `${k} r2`]), ...into([`${k} a3`, `${k} a1`, `${k} a2`])];
            const order = (k) => step(`${k}: put in order 3, 1, 2 in both sections`, () => round(`${k}-order`, k, both(k)));
            // (1) articles that join afterwards
            await order('add');
            await step('add (1): "new a1" published into it', () => publish('new a1', 'add')); await step('add (1): read', () => read('add', 'add-1'));
            await step('add (1): "new a2" published into it', () => publish('new a2', 'add')); await step('add (1): read after the second', () => read('add', 'add-1b'));
            await step('add: "Order", the new ones dragged last, "Done"', () => round('add-fix', 'add', [put('new a1', 'add a2', 'below'), put('new a2', 'new a1', 'below')]));
            // (2) "Remove", then published again
            await step('add (2): "Remove" the second of "Reviews"', () => remove('add', 'add r1')); await step('add (2): read without it', () => read('add', 'add-2'));
            await step('add (2): "add r1" published again', () => publish('add r1', 'add')); await step('add (2): read', () => read('add', 'add-2b'));
            // (3) "Section" changed on a published article
            await order('move');
            await step('move (3): "move r1" (second) to "Articles"', () => setSection('move r1', 'Articles')); await step('move (3): read', () => read('move', 'move-3'));
            await step('move (3): back to "Reviews"', () => setSection('move r1', 'Reviews')); await step('move (3): read back', () => read('move', 'move-3b'));
            await step('move (3): to "Essays", which the issue lacks', () => setSection('move r1', 'Essays')); await step('move (3): read "Essays"', () => read('move', 'move-3c'));
            await step('move (3): the section\'s other articles to "Essays"', async () => [await setSection('move r2', 'Essays'), await setSection('move r3', 'Essays')]); await step('move (3): read with "Reviews" empty', () => read('move', 'move-3d'));
            // (4) a version waiting at "Done"
            await step('wait (4): a new version of "wait a2", left unpublished', () => newVersion('wait a2'));
            await order('wait');
            await step('wait (4): that version published', () => publish('wait a2', 'wait')); await step('wait (4): read', () => read('wait', 'wait-4'));
            // (5) a version made after "Done"; unpublished and published again
            await order('keep');
            await step('keep (5): a new version of "keep a2" made and published', async () => { await newVersion('keep a2'); return publish('keep a2', 'keep'); }); await step('keep (5): read', () => read('keep', 'keep-5'));
            await step('keep (5): "keep r1" unpublished', () => unpublish('keep r1')); await step('keep (5): read without it', () => read('keep', 'keep-5b'));
            await step('keep (5): "keep r1" published again', () => publish('keep r1', 'keep')); await step('keep (5): read again', () => read('keep', 'keep-5c'));
            // (6) never put in order
            await step('raw (6): read', () => read('raw', 'raw-6'));
            await step('raw (6): "raw r2" to "Articles"', () => setSection('raw r2', 'Articles')); await step('raw (6): read moved', () => read('raw', 'raw-6b'));
            await step('raw (6): back to "Reviews"', () => setSection('raw r2', 'Reviews')); await step('raw (6): read back', () => read('raw', 'raw-6c'));
            // the same on a future issue
            await order('fut');
            await step('fut: "new f1" scheduled into it', () => publish('new f1', 'fut')); await step('fut: read', () => read('fut', 'fut-1'));
            await step('fut: "fut r1" (second) to "Articles"', () => setSection('fut r1', 'Articles')); await step('fut: read moved', () => read('fut', 'fut-2'));
            // a section that joins an issue whose sections were put in order
            await step('sec: "Reviews" above "Articles", "Done"', () => round('sec-order', 'sec', [['"Reviews" above "Articles"', (w) => head(w, 'Reviews'), (w) => head(w, 'Articles'), 'above']]));
            await step('sec: "new e1" ("Essays") published into it', () => publish('new e1', 'sec')); await step('sec: read', () => read('sec', 'sec-1'));
        },

        // ================================================================ A22
        async never() {
            await journal({v1: true, v2: true, v3: true, fut: null}, {sections: SEC.slice(0, 2)});
            for (const k of Object.keys(issues)) await fill(k, {a: 4});
            await as(`${t}mg`);
            const look = (k, name) => step(name, async () => {
                const pages = [], tabs = [];
                for (let i = 0; i < 4; i++) pages.push((await issuePage(k)).join(' '));
                for (let i = 0; i < 2; i++) tabs.push((await blocks(await openToc(k))).join(' '));
                await snap(page, `never-${name.replace(/\W+/g, '-')}`, {pages, tabs});
                return {page: [...new Set(pages)], tab: [...new Set(tabs)], agree: new Set([...pages, ...tabs]).size === 1};
            });
            for (const k of ['v1', 'v3', 'fut']) await look(k, `${k} at the start`);
            await step('v2: "Done" pressed', () => round('v2', 'v2', into(['v2 a4', 'v2 a1', 'v2 a2', 'v2 a3'])));
            for (const k of ['v1', 'v3', 'fut']) await look(k, `${k} after "Done" on v2`);
            for (const n of [1, 2]) {
                await step(`v3: article ${n} unpublished and published again`, async () => { await unpublish(`v3 a${n}`); return publish(`v3 a${n}`, 'v3'); });
                for (const k of ['v1', 'v3']) await look(k, `${k} after round ${n} on v3`);
            }
            await step('v3: "Done" on the list as it stands', () => round('v3-done', 'v3', []));
            await look('v3', 'v3 after its own "Done"');
            await step('v3: article 3 unpublished and published again, after "Done"', async () => { await unpublish('v3 a3'); return publish('v3 a3', 'v3'); });
            await look('v3', 'v3 after that round'); await look('v2', 'v2 at the end'); await look('v1', 'v1 at the end');
        },

        // ================================================================ Rule 13
        async access() {
            await journal({sub: true, open: {published: true, accessStatus: 'open'}, fut: null}, {sections: SEC.slice(0, 2), publishingMode: 'subscription', users: [['rd', 'reader'], ['ed', 'editor'], ['pe', 'productionEditor']]});
            const pdf = {galleys: [{label: 'PDF', locale: 'en', file: 'article.pdf'}]};
            await fill('sub', {a: 4}, pdf); await fill('open', {a: 1}, pdf); await fill('fut', {a: 1}, pdf);
            await as(`${t}mg`);
            const boxes = async (win) => win.tocGrid().locator('tr.gridRow.has_extras').evaluateAll((trs) => trs.filter((r) => r.getClientRects().length).map((r) => { const b = r.querySelector('input[type="checkbox"]'); return `${r.querySelector('.gridCellContainer').textContent.replace(/\s+/g, ' ').trim()}: ${b ? (b.checked ? 'ticked' : 'unticked') : 'no box'}`; }).sort());
            const columns = async (win) => (await win.tocColumns().allInnerTexts()).map((x) => flat(x, 40));
            const visitor = async (short) => {
                await V.page.goto(app.url(`/index.php/${J}/issue/view/${issues[short.split(' ')[0]].id}`)); await idle(V.page);
                const link = V.page.locator('.obj_article_summary').filter({hasText: short}).locator('a.obj_galley_link').first();
                const o = {link: flat(await link.innerText())};
                await snap(V.page, `visitor-${short.replace(/\W+/g, '-')}-${Date.now() % 10000}`);
                await link.click(); await V.page.waitForLoadState(); await sleep(500);
                o.opens = V.page.url().replace(/^https?:\/\/[^/]+/, ''); return o;
            };
            await step('the columns', async () => { const o = {}; for (const k of Object.keys(issues)) { const w = await openToc(k); o[k] = {columns: await columns(w), boxes: await boxes(w), tabs: await w.tabNames()}; await snap(page, `columns-${k}`); if (k === 'sub') await loc(page, 'Table of Contents: an article\'s "Open Access" box', w.openAccessBox('sub a1')); } return o; });
            await step('a visitor before', () => visitor('sub a1'));
            const tick = async (k, title, name) => { const w = await openToc(k); const n = saves.length; const r = await w.tickOpenAccess(title); await sleep(800); const s = await snap(page, name); const o = {status: r.status(), sent: saves.slice(n), notices: s.notices, sameTab: await boxes(w)}; o.reopened = await boxes(await openToc(k)); return o; };
            await step('"sub a1" ticked', () => tick('sub', 'sub a1', 'tick-1')); await step('a visitor after the tick', () => visitor('sub a1')); await step('a visitor, another article', () => visitor('sub a2'));
            await step('"sub a1" unticked', () => tick('sub', 'sub a1', 'tick-2')); await step('a visitor after the untick', () => visitor('sub a1'));
            await step('ticked with the Space key', async () => { const w = await openToc('sub'); const n = saves.length; await w.openAccessBox('sub a1').focus(); await page.keyboard.press('Space'); await sleep(2500); await idle(page); const o = {sent: saves.slice(n), sameTab: await boxes(w)}; o.reopened = await boxes(await openToc('sub')); return o; });
            await step('a future issue\'s article ticked', () => tick('fut', 'fut a1', 'tick-3'));
            for (const [u, name] of [['ed', 'Editor'], ['pe', 'Production Editor']]) await step(`"sub a2" pressed as the ${name}`, async () => { await as(`${t}${u}`); return tick('sub', 'sub a2', `tick-${u}`); });
            await as(`${t}mg`);
            await step('a tick while ordering, an article dragged and not saved', async () => {
                await round('acc-base', 'sub', into(['sub a1', 'sub a2', 'sub a3', 'sub a4']));
                const w = await openToc('sub'); await w.tocOrdering().start(); await sleep(400);
                await drag(art(w, 'sub a4'), art(w, 'sub a1'), 'above');
                const o = {dropped: await blocks(w), boxes: await boxes(w)}; const n = saves.length, d0 = dialogs.length;
                await w.openAccessBox('sub a2').click(); await sleep(2500); await idle(page);
                const s = await snap(page, 'tick-while-ordering');
                Object.assign(o, {sent: saves.slice(n), questions: dialogs.slice(d0), notices: s.notices, listAfter: await blocks(w), boxesAfter: await boxes(w), stillOrdering: await w.tocOrdering().doneLink().isVisible().catch(() => null)});
                if (o.stillOrdering) { const r = await w.tocOrdering().done().catch((e) => ({status: () => flat(e.message, 200)})); o.done = r.status(); }
                o.reopened = await read('sub', 'tick-while-ordering-after'); return o;
            });
        },

        // ================================================================ Settings 1
        async modes() {
            const made = tag('u50k3m');
            await step('"Create Journal"', async () => {
                await signIn(page, 'admin'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page);
                const f = await new HostedJournalsPage(page, {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'}).openCreate();
                await f.type(f.title(), `Made ${made}`); await f.type(f.initials(), 'MADE'); await f.type(f.path, made); await f.country.selectOption('CA'); await f.type(f.contactName, 'Mia Made'); await f.type(f.contactEmail, `${made}@mail.test`);
                await f.languageBox('en').check(); await f.primaryChoice('en').check(); await f.setBox(f.enableBox, true);
                const r = await f.pressSave(); await idle(page); await sleep(1500);
                return {status: r.status(), path: made};
            });
            J = made; t = made; who = `admin@${made}`;
            const mode = async (choice, name) => {
                const a = new AccessSettings(page, J); await a.goto(); await idle(page);
                const o = {};
                const state = async () => ({radios: await a.modeRadios().evaluateAll((els) => els.map((e) => `${(e.closest('label') || e.parentElement).textContent.replace(/\s+/g, ' ').trim()}: ${e.checked ? 'chosen' : 'not'}`)), delayedShown: await a.delayedList().isVisible().catch(() => false), delayed: await a.delayedList().locator('option:checked').innerText({timeout: 1500}).then((x) => flat(x)).catch(() => null)});
                o.before = await state();
                if (choice) { await a.modeRadio(choice).check(); await sleep(400); o.chosen = await state(); o.save = (await a.save()).status(); }
                await snap(page, name); return o;
            };
            let n = 0;
            const create = async (name) => {
                const a = admin(); await a.goto('Future Issues'); const {form} = await a.openCreate();
                n += 1; await form.volumeBox().fill(String(n)); await form.numberBox().fill('1'); await form.yearBox().fill('2026'); await form.setShowBoxes({Title: false});
                const r = await form.save(); await sleep(700); await snap(page, `${name}-created`);
                const k = `m${n}`; issues[k] = {volume: n, number: '1', year: 2026, id: rows(`select issue_id from issues where volume=${n} and journal_id=(select journal_id from journals where path='${J}')`)[0]};
                return {key: k, status: r.status(), stored: rows(`select access_status from issues where issue_id=${issues[k].id}`)[0]};
            };
            const window = async (k, name) => {
                const w = await openToc(k); const o = {tabs: await w.tabNames(), columns: (await w.tocColumns().allInnerTexts()).map((x) => flat(x, 40)), list: await blocks(w)};
                await snap(page, `${name}-toc`);
                if (o.tabs.includes('Access')) { const f = await w.openAccess(); await sleep(500); o.accessStatus = flat(await f.locator('select[name="accessStatus"] option:checked').innerText()); o.openAccessDate = await f.locator('input[name^="openAccessDate"]').evaluateAll((els) => els.map((e) => e.value)); await snap(page, `${name}-access`); }
                return o;
            };
            await step('"Access" on the new journal', () => mode(null, 'mode-0'));
            await step('nothing chosen: an issue created', async () => ({...await create('mode-0')}));
            await step('nothing chosen: an article scheduled into it', async () => { subs = {}; const r = await app.api.createSubmission({context: J, submitter: 'admin', tag: `${t}x`, title: 'made a1', decisions: ['skipExternalReview', 'sendToProduction'], published: true, issue: {volume: 1, number: '1', year: 2026}}); subs['made a1'] = r.submissionId; return r.submissionId; });
            await step('nothing chosen: its window', () => window('m1', 'mode-0'));
            await step('"open access" chosen', () => mode(MODE.modeOpen, 'mode-open'));
            await step('open: an issue created', () => create('mode-open')); await step('open: its window', () => window('m2', 'mode-open'));
            await step('"subscriptions" chosen', () => mode(MODE.modeSubscription, 'mode-sub'));
            await step('subscription: an issue created', () => create('mode-sub'));
            for (const k of ['m1', 'm2', 'm3']) await step(`subscription: the window of ${k}`, () => window(k, `mode-sub-${k}`));
            await step('subscription: m1 set to "Subscription", its table of contents', async () => {
                const w = await openToc('m1'); const f = await w.openAccess(); await f.locator('select[name="accessStatus"]').selectOption({label: 'Subscription'});
                const saved = page.waitForResponse((r) => /update-access/.test(r.url()) && r.request().method() === 'POST'); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await saved; await sleep(1200);
                return {save: r.status(), ...await window('m1', 'mode-sub-m1-changed')};
            });
            await step('"not used to publish" chosen', () => mode(MODE.modeNone, 'mode-none'));
            await step('none: an issue created', () => create('mode-none')); await step('none: its window', () => window('m4', 'mode-none')); await step('none: the window of m1', () => window('m1', 'mode-none-m1'));
            await step('subscriptions chosen again', () => mode(MODE.modeSubscription, 'mode-sub2')); await step('the issue made under none', () => window('m4', 'mode-sub2-m4'));
        },

        // ================================================================ Settings 1, "OJS will not be used…"
        async none() {
            const people = [['mg', 'manager'], ['ed', 'editor'], ['pe', 'productionEditor'], ['se', 'sectionEditor'], ['ge', 'guestEditor'], ['ce', 'copyeditor'], ['ds', 'designer'], ['fc', 'funding'], ['ix', 'indexer'], ['le', 'layoutEditor'], ['mk', 'marketing'], ['pr', 'proofreader'], ['eb', 'editorialBoardMember'], ['sm', 'subscriptionManager'], ['au', 'author'], ['tr', 'translator'], ['rv', 'externalReviewer'], ['rd', 'reader']];
            const extra = people.filter(([k]) => !['mg', 'au'].includes(k));
            const set = {};
            for (const m of ['open', 'none']) {
                issues = {}; subs = {};
                await journal({pub: true, fut: null}, {sections: SEC.slice(0, 1), publishingMode: m, users: extra});
                await fill('pub', {a: 1}); await fill('fut', {a: 1});
                set[m] = {J, t, issues, subs};
            }
            const use = (m) => { ({J, t, issues, subs} = set[m]); };
            const visit = async (p, name) => {
                const o = {};
                for (const [k, tail] of [['home', 'index'], ['current', 'issue/current'], ['archives', 'issue/archive'], ['issue', `issue/view/${issues.pub.id}`], ['article', `article/view/${subs['pub a1']}`]]) {
                    const r = await p.goto(app.url(`/index.php/${J}/${tail}`)); await idle(p);
                    const head = (await p.locator('.pkp_navigation_primary a').allTextContents()).map((x) => flat(x, 40));
                    o[k] = {status: r && r.status(), at: p.url().replace(/^https?:\/\/[^/]+\/index\.php\/[^/]+/, ''), h1: flat(await p.locator('h1').first().textContent().catch(() => null), 80), says: flat(await p.locator('.pkp_structure_main').innerText().catch(() => null), 160), header: head.filter((x) => /Current|Archives/.test(x)), ...(k === 'home' ? {currentIssue: await p.getByRole('heading', {name: 'Current Issue', exact: true}).count(), headerAll: head} : {})};
                    if (['home', 'issue', 'article'].includes(k)) await snap(p, `visit-${name}-${k}`);
                }
                return o;
            };
            use('open'); await step('control, open access: signed out', () => visit(V.page, 'open-out')); await as(`${t}mg`); await step('control, open access: manager', () => visit(page, 'open-mg'));
            use('none'); await step('none: signed out', () => visit(V.page, 'none-out'));
            for (const [k, role] of people) await step(`none: ${role}`, async () => { await as(`${t}${k}`); return visit(page, `none-${k}`); });
            await step('none: site administrator', async () => { await as('admin'); return visit(page, 'none-admin'); });
            for (const m of ['none', 'open']) {
                use(m);
                await step(`${m}: "Publish Issue"`, async () => {
                    await as(`${t}mg`); const since = new Date(); const a = admin(); await a.goto('Future Issues'); const d = await a.openPublish(label('fut'));
                    const o = {window: await d.outline()}; await snap(page, `publish-${m}-1`); await d.ok(); await sleep(1500); o.notices = (await snap(page, `publish-${m}-2`)).notices;
                    await drainJobs(app);
                    const id = rows(`select journal_id from journals where path='${J}'`)[0];
                    o.mail = {}; for (const k of ['rd', 'au', 'ed']) o.mail[k] = await app.mail.count({to: `${t}${k}@mail.test`, since});
                    o.notifications = rows(`select type, count(*) from notifications where context_id=${id} group by type order by type`);
                    o.published = rows(`select published from issues where issue_id=${issues.fut.id}`)[0]; return o;
                });
            }
            use('open'); await step('open: the reader\'s mail', async () => { const m = await app.mail.find({to: `${t}rd@mail.test`, timeoutMs: 30_000}); return {subject: m.Subject}; });
            use('none'); await step('none: mail after the control came', async () => { const o = {}; for (const k of ['rd', 'au', 'ed']) o[k] = await app.mail.count({to: `${t}${k}@mail.test`}); return o; });
        },

        // ================================================================ Settings 2
        async delayed() {
            await journal({a1: null, a2: {accessStatus: 'open'}, b1: null, b2: {accessStatus: 'open'}, c1: null}, {sections: SEC.slice(0, 1), publishingMode: 'subscription'});
            await as(`${t}mg`);
            const choose = async (text, name) => {
                const a = new AccessSettings(page, J); await a.goto(); await idle(page);
                const o = {arrives: flat(await a.delayedList().locator('option:checked').innerText().catch(() => null)), choices: (await a.delayedList().locator('option').allInnerTexts()).map((x) => flat(x, 30))};
                if (name === 'delay-0') { o.shownFor = {}; for (const m of [MODE.modeOpen, MODE.modeNone, MODE.modeSubscription]) { await a.modeRadio(m).check(); await sleep(400); o.shownFor[m] = await a.delayedList().isVisible().catch(() => false); } }
                if (text) { await a.delayedList().selectOption({label: text}); o.save = (await a.save()).status(); await a.goto(); o.afterReload = flat(await a.delayedList().locator('option:checked').innerText()); }
                await snap(page, name); return o;
            };
            const access = async (k, name) => { const w = await openToc(k); const f = await w.openAccess(); await sleep(500); const o = {status: flat(await f.locator('select[name="accessStatus"] option:checked').innerText()), date: await f.locator('input[name^="openAccessDate"]').evaluateAll((els) => els.map((e) => `${e.type} ${e.value}`)), stored: rows(`select open_access_date from issues where issue_id=${issues[k].id}`)[0]}; await snap(page, name); return o; };
            const go = async (k) => step(`${k} published`, async () => { const o = {before: await access(k, `${k}-before`)}; const a = admin(); await a.goto('Future Issues'); const d = await a.openPublish(label(k)); await d.mailBox().uncheck(); await d.ok(); issues[k].published = true; o.after = await access(k, `${k}-after`); o.now = new Date().toISOString(); return o; });
            await step('the list as it arrives', () => choose(null, 'delay-0')); await go('a1'); await go('a2');
            await step('"6 Months"', () => choose('6 Months', 'delay-6')); await go('b1'); await go('b2');
            await step('"2 Months"', () => choose('2 Months', 'delay-2')); await go('c1');
            await step('a1 and a2 after the change', async () => ({a1: await access('a1', 'a1-later'), a2: await access('a2', 'a2-later')}));
        },

        // ================================================================ Settings 4
        async hide() {
            await journal({pub: true, fut: null}, {sections: SEC.slice(0, 2)});
            await fill('pub', {a: 2, r: 1}); await fill('fut', {a: 1, r: 1});
            await as(`${t}mg`);
            const form = async (title, tick, name) => {
                const s = new SectionsTab(page, J); await s.goto(); const w = await s.openEdit(title);
                const read = async () => w.form().locator('input[type="checkbox"]').evaluateAll((els) => els.map((e) => `${(e.closest('label') || e.parentElement).textContent.replace(/\s+/g, ' ').trim()}: ${e.checked ? 'ticked' : 'unticked'}`));
                const o = {boxes: await read()}; await snap(page, `${name}-1`);
                if (tick === undefined) { await w.cancel(); return o; }
                await loc(page, 'section window: "Omit the title of this section…"', w.form().locator('input[name="hideTitle"]'));
                await w.form().locator('input[name="hideTitle"]').setChecked(tick); o.save = (await w.saveAndClose()).status(); o.notices = (await snap(page, `${name}-2-saved`)).notices; return o;
            };
            const look = async (name) => {
                const o = await read('pub', `${name}-pub`); const fut = await read('fut', `${name}-fut`);
                await V.page.goto(app.url(`/index.php/${J}/index`)); await idle(V.page); await snap(V.page, `${name}-home`);
                return {pub: o, fut, home: await V.page.locator('.current_issue, .obj_issue_toc').first().evaluate((e) => [...e.querySelectorAll('h2, h3, h4')].map((x) => `${x.tagName} ${x.textContent.replace(/\s+/g, ' ').trim()}`))};
            };
            await step('the boxes as they arrive', async () => ({Articles: (await form('Articles', undefined, 'form-articles')).boxes, Reviews: (await form('Reviews', undefined, 'form-reviews')).boxes}));
            await step('unticked', () => look('off'));
            await step('"Reviews" ticked', () => form('Reviews', true, 'tick')); await step('ticked', () => look('on')); await step('the box after a reload', async () => (await form('Reviews', undefined, 'form-again')).boxes);
            await step('ticked: "Order", "Reviews" above "Articles", Done', () => round('hidden-order', 'pub', [['"Reviews" above "Articles"', (w) => head(w, 'Reviews'), (w) => head(w, 'Articles'), 'above']]));
            await step('"Articles" ticked too', () => form('Articles', true, 'tick2')); await step('both ticked', () => look('both'));
            await step('both unticked', async () => [await form('Reviews', false, 'untick'), await form('Articles', false, 'untick2')]); await step('unticked again', () => look('off2'));
        },

        // ================================================================ OMP and OPS: read only
        async apps() {
            J = app.contextPath; await as('manager.maya');
            await step('Distribution\'s tabs', async () => { await page.goto(app.url(`/index.php/${J}/management/settings/distribution`)); await idle(page); const s = await snap(page, 'distribution'); return {tabs: (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x, 40)), publishingMode: /Publishing Mode/.test(s.text.main || '')}; });
            await step('the "Access" tab', async () => { const tab = page.getByRole('tab', {name: 'Access', exact: true}); if (!(await tab.count())) return 'no such tab'; await tab.click(); await idle(page); const s = await snap(page, 'access'); return flat(s.text.main, 700); });
            await step('a section\'s (series\') window', async () => {
                const omp = app.name === 'omp'; const s = new SectionsTab(page, J, omp ? {tab: 'Series', addLabel: 'Add Series'} : {}); await s.goto(); const title = flat(await s.titleCells().first().innerText()); const w = await s.openEdit(title);
                const o = {title, boxes: await w.form().locator('input[type="checkbox"]').evaluateAll((els) => els.map((e) => (e.closest('label') || e.parentElement).textContent.replace(/\s+/g, ' ').trim()))}; await snap(page, 'section-window'); await w.cancel(); return o;
            });
            await step('the Issues address', async () => { const r = await page.goto(app.url(`/index.php/${J}/manageIssues`)); await idle(page); const s = await snap(page, 'manage-issues'); return {status: r && r.status(), at: page.url().replace(/^https?:\/\/[^/]+/, ''), says: flat(s.text.main || s.aria, 200)}; });
        },
    };

    const start = Date.now();
    try { await run[PART](); } catch (e) { fact('part FAILED', flat(e.stack || e.message, 1200)); await snap(page, 'part-failed').catch(() => {}); } finally {
        fact('browser questions, all', dialogs);
        console.log(`[k3 ${PART}] ${app.name} took ${Math.round((Date.now() - start) / 1000)} s`);
        await D.close(); await V.close();
    }
}
