// U05 on stable-3_5_0, claim check, chunk K1: the bell, the Tasks window, where a task leads, the reader-side count,
// toasts. Spec: Purpose, Actors rows 1 to 3, Fields "The Tasks panel", Rules 2, 3, 4, 9, the matching Side effects and
// Settings, register A3, A12, A13, A15, A18, OPS3, open questions td1, td5, td6, td7. One script, no state file; every
// part seeds its own scratch context (tag u05v5k1…) and changes nothing site-wide.
//
// PART=… (default all, in this order):
//   menu    td1, Actors 1 and 3, A3, Rules 2a, 4a, 4b: per role the editorial page, the bell, the initials' menu, "Edit
//           Profile", the reader-side header at 1280 and 800 px, its "Dashboard" pressed; Users & Roles › "Roles"; the
//           bell of an account with no role here and with no role anywhere; admin on the journal's home page
//   window  Rules 2a, 2b, 2d, 3, Side effects, td5: five kinds of task in one window, initials with a second journal (as
//           manager and as reader there), a task raised while the page is open, the bell while the window is open, Mark
//           Read / Mark New / Delete, another manager's rows, the window from three places, the empty list, 26 rows and
//           the pager, the "Initials" label on the site's Create Journal form
//   land    Rule 2c, A18, OPS3, td6, td7: a discussion's and a reply's task pressed as the Author, a Section Editor
//           and a Journal Manager for every stage; the new-version task; the "needs an editor" task
//   count   Rules 4a to 4d, A13, A15: French under "Forms" as seeded, unticked, ticked; pages read in French; a second
//           journal; the site's home page
//   order   A12: seeded pairs, two Authors' "Submit" at once; OPS3: the "needs a moderator" email and its link, with
//           the email box ticked for a second manager
//   toast   Rule 9: the three looks, stacking, its own going, the pointer, "×", over two open windows, the "Password"
//           and "Identity" tabs
//   leave   Rule 3: a box ticked and the window left by "Close", Escape and a reload; Rule 2c: the parts of a row that are
//           not the link; Side effects: a task deleted, then its email's Unsubscribe link; Rules 4a, 4b, 4d: the header at
//           993, 992 and 991 px and the site's home page as a manager of one journal; Settings: the "Forms" column of a
//           journal made on the site's form (it stays, not public)
//
// Run (per app; twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U05-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U05-stable-3_5_0/K1/k1.js
// Facts: k1-<part>-<run>-<app>.json; snapshots <part>-<label>-<run>-<app>.{json,png}. Records, asserts nothing.
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['menu', 'window', 'land', 'count', 'order', 'toast', 'leave'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const LINE = path.resolve(__dirname, '../../../../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); // sampling and jQuery teardown, never a wait for state
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');

// ---------------------------------------------------------------- the bell and the window
const bell = (page) => page.getByRole('button', {name: /^Tasks/});
async function bellState(page) {
    const b = bell(page);
    if (!(await b.count())) return {present: false};
    return b.first().evaluate((el) => {
        const badge = [...el.querySelectorAll('span')].find((s) => !s.classList.contains('-screenReader') && /^\d+$/.test(s.textContent.trim()));
        const st = getComputedStyle(el);
        return {present: true, name: el.textContent.replace(/\s+/g, ' ').trim(), badge: badge ? badge.textContent.trim() : null,
            badgeColor: badge ? getComputedStyle(badge).backgroundColor : null, disabled: el.disabled, color: st.color, opacity: st.opacity, cursor: st.cursor};
    });
}
/** The page's own bell under the open window (the window's top bar draws a second one, which bellState() reads). */
const bellBehind = (page) => page.evaluate(() => {
    const el = [...document.querySelectorAll('header button, .app__header button, button')].find((b) => /^\s*Tasks/.test(b.textContent));
    if (!el) return null;
    const st = getComputedStyle(el);
    return {text: el.textContent.replace(/\s+/g, ' ').trim(), disabled: el.disabled, color: st.color, opacity: st.opacity};
});
const win = (page) => page.getByRole('dialog').filter({has: page.getByRole('heading', {name: 'Tasks', exact: true})});
async function openWindow(page) {
    await bell(page).first().click();
    await win(page).locator('table').first().waitFor({timeout: 30000});
    await idle(page);
}
async function closeWindow(page) {
    await win(page).getByRole('button', {name: 'Close', exact: true}).first().click();
    await win(page).waitFor({state: 'detached', timeout: 15000}).catch(() => {});
    await sleep(500);
}
const rowsOf = (page) => win(page).locator('tr.gridRow').evaluateAll((trs) => trs.map((tr) => {
    const q = (s) => tr.querySelector(s);
    const t = (s) => (q(s) ? q(s).innerText.replace(/\s+/g, ' ').trim() : null);
    const m = q('.task .message');
    return {id: tr.id.replace(/^.*-row-/, ''), unread: !!q('div.task.unread'), weight: m ? getComputedStyle(m).fontWeight : null,
        sentence: t('.task .message'), initials: t('.task .details .acronym'), title: t('.task .details .submission'),
        ticked: q('input[type=checkbox]') ? q('input[type=checkbox]').checked : null};
}));
const rowFor = (page, text) => win(page).locator('tr.gridRow').filter({hasText: text});
async function act(page, label) {
    await win(page).getByRole('link', {name: label, exact: true}).click();
    await idle(page);
    await sleep(400);
}

// ---------------------------------------------------------------- the workflow panel (it is a dialog itself)
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    if (!root) return {panel: false};
    const nav = root.querySelector('nav');
    return {panel: true, header: txt(header), headerLines: header.innerText.split('\n').map((x) => x.trim()).filter(Boolean),
        heading: txt(root.querySelector('.pkp-modal-scroll-container h2')),
        menu: nav ? [...nav.querySelectorAll('a')].filter(vis).map((a) => `${(a.textContent || '').trim().replace(/\s+/g, ' ')}${/bg-selection-dark/.test(a.className) ? ' [sel]' : ''}`) : [],
        lists: [...root.querySelectorAll('h4')].filter(vis).map(txt), version: txt(root.querySelector('[data-cy="workflow-controls-left"]')), text: txt(root)};
}).catch((e) => ({panel: false, error: String(e.message).slice(0, 200)}));
async function settlePanel(page) {
    await page.waitForFunction(() => {
        const h = document.querySelector('[data-cy="sidemodal-header"]');
        const d = h && h.closest('[role=dialog]');
        return d && d.querySelector('nav a') && !/Loading|Refreshing data/.test(d.innerText);
    }, null, {timeout: 15000}).catch(() => {});
    await idle(page); await sleep(900); await idle(page);
}

// ---------------------------------------------------------------- the reader-side header
const HEADER = () => {
    const f = (s) => String(s || '').replace(/\s+/g, ' ').trim();
    const count = (el) => { const c = el.querySelector('.task_count'); return c ? {text: f(c.textContent), shown: c.getClientRects().length > 0 && c.checkVisibility()} : null; };
    const top = document.querySelector('#navigationUser > li > a');
    if (!top) return {name: null};
    return {name: f(top.innerText), nameSource: f(top.textContent), nameCount: count(top),
        entries: [...document.querySelectorAll('#navigationUser > li > ul a')].map((a) => ({shown: f(a.innerText), source: f(a.textContent), count: count(a), href: a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}))};
};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const {WorkflowPage} = require(path.join(LINE, 'shared/playwright/pages/WorkflowPage.js'));
    const {DiscussionList} = require(path.join(LINE, 'shared/playwright/pages/TasksDiscussionsPages.js'));
    const {ProfilePage} = require(path.join(LINE, 'shared/playwright/pages/ProfilePage.js'));
    const NEEDS = isOJS ? 'A new article has been submitted to which an editor needs to be assigned.'
        : isOMP ? 'A new monograph has been submitted to which an editor needs to be assigned.'
            : 'A new preprint has been submitted to which a moderator needs to be assigned.';
    const CTX = {...(isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}]} : {}),
        ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2028}]} : {})};
    const NOW = isOJS ? {published: true, issue: {volume: 1, number: 1, year: 2025}} : {published: true};
    const LATER = isOJS ? {published: true, issue: {volume: 2, number: 1, year: 2028}} : {published: true, datePublished: '2028-05-05'};
    const REV = {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: []}]};
    const users = (t, list) => list.map(([k, role, given, family]) => ({username: `${t}${k}`, roles: [].concat(role), givenName: given || k.toUpperCase(), familyName: family || 'Probe'}));

    async function part(name, fn) {
        if (!PARTS.includes(name)) return;
        const out = {run: RUN, errors: []};
        const t0 = Date.now();
        const {page, close} = await launch(app);
        out.dialogs = [];
        page.on('dialog', async (d) => { out.dialogs.push({type: d.type(), message: flat(d.message(), 200)}); await d.accept().catch(() => {}); });
        const S = {
            page, out,
            step: async (label, f) => {
                try { const v = await f(); if (v !== undefined) out[label] = v; console.log(`[${app.name} ${name}] ${label}: ${JSON.stringify(v === undefined ? 'ok' : v).slice(0, 900)}`); return v; } catch (e) {
                    out.errors.push({label, error: flat(e.stack || e, 700)}); console.log(`[${app.name} ${name}] ${label} FAILED ${flat(e.message, 300)}`);
                    await shot(page, `${name}-ERR-${label.replace(/[^a-z0-9]+/gi, '-').slice(0, 40)}`).catch(() => {});
                } finally { record(`k1-${name}`, out); }
            },
            snap: async (label, extra) => { const s = await screen(page).catch((e) => ({error: flat(e.message, 200)})); record(`${name}-${label}`, extra ? {...s, extra} : s); await shot(page, `${name}-${label}`).catch(() => {}); return s; },
        };
        try { await fn(S); } catch (e) { out.errors.push({label: 'part', error: flat(e.stack || e, 900)}); console.log(`[${app.name} ${name}] PART FAILED ${flat(e.message, 400)}`); } finally {
            out.seconds = Math.round((Date.now() - t0) / 1000); record(`k1-${name}`, out); await close();
            console.log(`[${app.name}] ${name}: ${out.errors.length} errors, ${out.seconds}s`);
        }
    }
    const at = (ctx, p) => app.url(`/index.php/${ctx}${p}`);
    const dash = async (page, ctx, who) => { await page.goto(at(ctx, `/en/dashboard/${who === 'author' ? 'mySubmissions' : 'editorial'}`)); await idle(page); };

    /** The reader-side header at a width; `press` opens the user menu as a person does. */
    async function header(S, url, width, label) {
        const {page} = S;
        await page.setViewportSize({width, height: 900});
        await page.goto(url);
        await page.locator('header.pkp_structure_head').waitFor({timeout: 30000});
        await idle(page);
        let openMenu = null;
        if (width < 992) {
            const b = page.locator('button.pkp_site_nav_toggle');
            openMenu = await b.isVisible() ? flat(await b.innerText()) : null;
            if (openMenu) await b.click();
        } else {
            const top = page.locator('#navigationUser > li > a').first();
            if (await top.count()) await top.click();
        }
        await sleep(400);
        const data = {width, openMenu, ...(await page.evaluate(HEADER))};
        if (label) await S.snap(label, data);
        return data;
    }
    const brief = (h) => ({...(h.openMenu ? {openMenu: h.openMenu} : {}), name: h.name, src: h.nameSource, list: (h.entries || []).map((e) => e.shown + (e.shown !== e.source ? ` {source: ${e.source}}` : '')), dash: ((h.entries || [])[0] || {}).href});

    // =========================================================== menu
    await part('menu', async (S) => {
        const {page, out} = S;
        const t = tag('u05v5k1m');
        const list = [['mg', 'manager'], ['se', 'sectionEditor'], ['au', 'author'], ['rd', 'reader'], ['eb', 'editorialBoardMember'],
            ...(isOPS ? [] : [['ed', 'editor'], ['pe', 'productionEditor'], ['ce', 'copyeditor'], ['fc', 'funding'], ['rv', 'externalReviewer'], ['tr', 'translator']]),
            ...(isOJS ? [['ge', 'guestEditor'], ['sm', 'subscriptionManager']] : []), ...(isOMP ? [['ve', 'volumeEditor'], ['ir', 'internalReviewer'], ['ca', 'chapterAuthor']] : [])];
        await app.api.createContext({tag: t, users: users(t, list), ...CTX});
        const t2 = tag('u05v5k1mx');
        await app.api.createContext({tag: t2, users: users(t2, [['rd', 'reader']])});
        // A Journal Manager's role works on no stage, so the discussion window has no box for one: theirs is the "needs an
        // editor" task; everybody else's is a discussion's.
        const talkers = ['se', 'au', ...(isOPS ? [] : ['ed', 'fc']), ...(isOJS ? ['ge'] : [])];
        const roleOf = Object.fromEntries(list);
        await app.api.createSubmission({tag: `${t}s`, context: t, submitter: `${t}au`, title: `Count ${t}`,
            participants: talkers.filter((k) => k !== 'au').map((k) => ({username: `${t}${k}`, role: roleOf[k]})),
            tasks: [{title: 'Menu talk', creator: `${t}au`, participants: talkers.map((k) => `${t}${k}`), message: 'Words of the menu talk.'},
                {title: 'Second talk', creator: `${t}se`, participants: [`${t}au`, `${t}se`], message: 'Words of the second talk.'}]});
        for (const [k] of list) {
            await S.step(`role ${k}`, async () => {
                await signIn(page, `${t}${k}`, {contextPath: t});
                await page.setViewportSize({width: 1280, height: 900});
                await page.goto(at(t, '/en/dashboard')); await idle(page);
                const o = {role: roleOf[k], dashboardLands: rel(page.url()).replace(`/index.php/${t}`, '')};
                if (!(await bell(page).count())) { await page.goto(at(t, '/en/user/profile')); await idle(page); o.bellReadOn = 'user/profile'; }
                o.bell = await bellState(page);
                const top = page.locator('header').first();
                o.header = flat(await top.innerText().catch(() => null), 200);
                o.headerButtons = await page.locator('header button:visible, header a:visible').evaluateAll((els) => els.map((e) => `${e.tagName.toLowerCase()}: ${e.textContent.replace(/\s+/g, ' ').trim()} @${Math.round(e.getBoundingClientRect().x)}`));
                const initials = page.locator('header button').last();
                await initials.click(); await sleep(500);
                o.menu = await page.locator('header a:visible, [role=menu] a:visible, .pkpDropdown__content a:visible, .app__headerActions a:visible').evaluateAll((els) => [...new Set(els.map((e) => `${e.textContent.replace(/\s+/g, ' ').trim()} -> ${(e.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')}`))]);
                await S.snap(`${k}-initials-menu`, o);
                const edit = page.getByRole('link', {name: 'Edit Profile'}).or(page.getByRole('menuitem', {name: 'Edit Profile'})).first();
                if (await edit.count()) { await edit.click(); await page.waitForLoadState('load'); await idle(page); o.editProfile = {url: rel(page.url()).replace(`/index.php/${t}`, ''), h1: flat(await page.locator('h1').first().innerText().catch(() => null), 80), bell: (await bellState(page)).name}; }
                if (['mg', 'au', 'rd'].includes(k)) await S.snap(`${k}-edit-profile`);
                const wide = await header(S, at(t, '/en/index'), 1280, `${k}-home-1280`);
                o.wide = brief(wide);
                const d = page.locator('#navigationUser > li > ul a').first();
                if (await d.isVisible().catch(() => false)) { await d.click(); await page.waitForLoadState('load'); await idle(page); o.publicDashboardLands = rel(page.url()).replace(`/index.php/${t}`, ''); }
                o.narrow = brief(await header(S, at(t, '/en/index'), 800, `${k}-home-800`));
                await page.setViewportSize({width: 1280, height: 900});
                await signOut(page);
                return o;
            });
        }
        await S.step('admin on the journal home page', async () => {
            await signIn(page, 'admin', {contextPath: t});
            await dash(page, t);
            const b = await bellState(page);
            const o = {bell: b.name, wide: brief(await header(S, at(t, '/en/index'), 1280, 'admin-home-1280')), narrow: brief(await header(S, at(t, '/en/index'), 800, 'admin-home-800'))};
            await page.setViewportSize({width: 1280, height: 900});
            await signOut(page); return o;
        });
        await S.step('roles grid', async () => {
            await signIn(page, `${t}mg`, {contextPath: t});
            await page.goto(at(t, '/en/management/settings/access')); await idle(page);
            await page.locator('#roles-button').click(); await idle(page);
            await page.locator('#roles tr.gridRow').first().waitFor({timeout: 20000}).catch(() => {});
            await S.snap('roles-grid');
            return {heads: await page.locator('#roles th').allInnerTexts(), rows: await page.locator('#roles tr.gridRow').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ')))};
        });
        await signOut(page).catch(() => {});
        await S.step('no role in this journal', async () => {
            await signIn(page, `${t2}rd`, {contextPath: t2});
            await page.goto(at(t, '/en/user/profile')); await idle(page);
            const o = {url: rel(page.url()), bell: (await bellState(page)).name};
            await openWindow(page); await S.snap('norole-here-window'); o.window = flat(await win(page).innerText(), 300);
            await closeWindow(page); await signOut(page); return o;
        });
        await S.step('no role anywhere', async () => {
            const u = `${t}nr`;
            await page.goto(at('index', '/en/user/register'));
            await page.locator('#username').waitFor({timeout: 30000});
            for (const [id, v] of [['givenName', 'Nora'], ['familyName', 'Norole'], ['affiliation', 'Scratch'], ['email', `${u}@mail.test`], ['username', u]]) await page.locator(`#${id}`).fill(v).catch(() => {});
            await page.locator('#country').selectOption('CZ').catch(() => {});
            for (const id of ['#password', '#password2']) { await page.locator(id).evaluate((e) => e.removeAttribute('maxlength')); await page.locator(id).fill(`${u}${u}`); }
            await page.getByRole('button', {name: 'Register', exact: true}).click();
            await page.waitForLoadState('load'); await idle(page);
            const o = {title: await page.title()};
            await page.goto(at('index', '/en/user/profile')); await idle(page);
            o.url = rel(page.url()); o.bell = (await bellState(page)).name;
            await openWindow(page); await S.snap('norole-anywhere-window'); o.window = flat(await win(page).innerText(), 300);
            await closeWindow(page); await signOut(page); return o;
        });
    });

    // =========================================================== window
    await part('window', async (S) => {
        const {page, out} = S;
        const a = tag('u05v5k1w'), b = tag('u05v5k1x');
        await app.api.createContext({tag: a, users: users(a, [['mm', ['manager', 'sectionEditor'], 'Mia', 'Manager'], ['m2', 'manager', 'Moe', 'Second'], ['mr', 'manager', 'Mel', 'Mixed'], ['se', 'sectionEditor', 'Sue', 'Section'], ['au', 'author', 'Ann', 'Author']]),
            context: {acronym: {en: 'AJK'}}, ...CTX});
        await app.api.createContext({tag: b, users: [{username: `${a}mm`, roles: ['manager']}, {username: `${a}mr`, roles: ['reader']}, {username: `${b}au`, roles: ['author']}], context: {acronym: {en: 'BJK'}}, ...CTX});
        const mk = (n, spec = {}, ctx = a, by = `${a}au`) => app.api.createSubmission({tag: `${ctx}${n}`, context: ctx, submitter: by, title: `${n} work ${ctx}`, ...spec});
        const one = await mk('One'); await sleep(1100);
        const talk = await mk('Talk', {participants: [{username: `${a}se`, role: 'sectionEditor'}, {username: `${a}mm`, role: 'sectionEditor'}], tasks: [{title: 'Window talk', creator: `${a}se`, participants: ['se', 'mm', 'au'].map((k) => a + k), message: 'First words.'}]}); await sleep(1100);
        const pub = await mk('Pub', {...NOW, participants: [{username: `${a}se`, role: 'sectionEditor'}, {username: `${a}mm`, role: 'sectionEditor'}]}); await sleep(1100);
        await mk('Bee', {}, b, `${b}au`);
        out.seed = {a, b, one: one.submissionId, talk: talk.submissionId, pub: pub.submissionId};

        await S.step('Create Journal form: the initials label', async () => {
            await signIn(page, 'admin');
            await page.goto(at('index', '/en/admin/contexts')); await idle(page);
            await page.getByRole('link', {name: /^(Create Journal|Create Press|Create Server|Add Server)/}).first().click();
            await page.locator('[id^="context-acronym"]').first().waitFor({timeout: 30000}); await idle(page);
            await S.snap('create-context-form');
            const labels = await page.locator('form label.pkpFormFieldLabel, form .pkpFormFieldLabel').allInnerTexts();
            await page.goto('about:blank'); await signOut(page).catch(() => {});
            return labels.map((x) => flat(x, 60)).filter((x) => /initial|abbrev|title|name/i.test(x));
        });
        await S.step('a reply by the Author on screen', async () => {
            await signIn(page, `${a}au`, {contextPath: a});
            const l = new DiscussionList(page, a, {heading: ''});
            await page.goto(at(a, `/en/dashboard/mySubmissions?workflowSubmissionId=${talk.submissionId}${isOPS ? '&workflowMenuKey=publication_discussions' : '&workflowMenuKey=workflow_1'}`));
            await settlePanel(page); await S.snap('author-discussions');
            const w = await l.openDiscussion('Window talk');
            const f = await w.addMessage(); await f.message.type('The reply words.'); await f.okExpectSaved();
            await signOut(page);
        });
        await S.step('a new version by the second manager', async () => {
            await signIn(page, `${a}m2`, {contextPath: a});
            const wf = new WorkflowPage(page, a, isOPS ? {labels: {publicationGroup: 'Preprint'}} : {});
            await wf.gotoEditorial(pub.submissionId); await settlePanel(page);
            await wf.selectPage('Title & Abstract'); await settlePanel(page);
            await wf.createNewVersion(); await settlePanel(page); await S.snap('new-version-made'); await signOut(page);
        });
        await S.step('the statistics task', async () => (await app.api.runTask({task: 'statisticsReport', context: a})).notified);

        await S.step('five kinds of task', async () => {
            await signIn(page, `${a}mm`, {contextPath: a});
            await dash(page, a);
            const o = {bell: await bellState(page)};
            await S.snap('editorial-page');
            await openWindow(page);
            await S.snap('five-kinds');
            o.bellInWindow = await bellState(page); o.bellBehind = await bellBehind(page); o.rows = await rowsOf(page);
            const w = win(page);
            o.text = flat(await w.innerText(), 1600);
            o.heads = await w.locator('th').evaluateAll((e) => e.map((x) => `${x.innerText.trim()} [${x.querySelectorAll('input').length} boxes]`));
            // Which headings a sighted person sees: the column heads' boxes beside the panel's and the table's own title.
            o.headBoxes = await w.locator('th, thead, h1, h4').evaluateAll((e) => e.map((x) => { const r = x.getBoundingClientRect(), c = getComputedStyle(x); return `${x.tagName} "${x.innerText.trim()}" ${Math.round(r.width)}x${Math.round(r.height)} ${c.position} clip:${c.clip} ${x.className}`; }));
            o.typeable = await w.locator('input:visible, textarea:visible').evaluateAll((e) => e.filter((x) => x.type !== 'checkbox').map((x) => x.type));
            const box = await w.locator('..').first().boundingBox().catch(() => null); o.box = {dialog: await w.boundingBox(), box, view: page.viewportSize()};
            const beforeEsc = await rowsOf(page);
            await page.keyboard.press('Escape'); await sleep(800);
            o.escapeClosed = !(await w.isVisible().catch(() => false)); o.bellAfterEscape = await bellState(page); o.count = beforeEsc.length;
            await loc(page, 'editorial header: the bell', bell(page)); return o;
        });
        const same = async (label, url) => S.step(`the window from ${label}`, async () => {
            await page.goto(url); await idle(page);
            const o = {url: rel(page.url()), bell: (await bellState(page)).name};
            await openWindow(page); await S.snap(`from-${label.replace(/ /g, '-')}`); o.rows = (await rowsOf(page)).map((r) => `${r.id} ${r.initials} ${r.title}`);
            await closeWindow(page); return o;
        });
        await same('the second journal', at(b, '/en/dashboard/editorial'));
        await same('the site profile', at('index', '/en/user/profile'));
        await S.step('a task raised while the page is open', async () => {
            await dash(page, a);
            const o = {before: (await bellState(page)).name};
            await mk('Live');
            const seen = []; for (let i = 0; i < 6; i++) { await sleep(1500); seen.push((await bellState(page)).name); }
            o.samples = seen; await page.reload(); await idle(page); o.afterReload = (await bellState(page)).name; return o;
        });
        await S.step('mark read, mark new, delete', async () => {
            await dash(page, a); const o = {start: (await bellState(page)).name};
            await openWindow(page);
            const all = await rowsOf(page); o.rows = all.map((r) => `${r.id} ${r.unread ? 'unread' : 'read'} ${r.title}`);
            const boxOf = (id) => win(page).locator(`tr.gridRow[id$="-row-${id}"] input[type=checkbox]`);
            const state = async () => (await rowsOf(page)).map((r) => `${r.id}:${r.unread ? 'U' : 'r'}${r.weight}${r.ticked ? '*' : ''}`);
            for (const l of ['Mark Read', 'Mark New', 'Delete']) { const s0 = JSON.stringify(await state()); await act(page, l); o[`none ticked, ${l}`] = {unchanged: JSON.stringify(await state()) === s0}; }
            const [x, y, z] = all.slice(0, 3).map((r) => r.id);
            const bellNow = async () => { await closeWindow(page); const n = (await bellState(page)).name; await openWindow(page); return n; };
            const go = async (label, ids) => { for (const i of ids) await boxOf(i).check(); await S.snap(`ticked-${label.replace(' ', '')}`); await act(page, label); const st = await state(); await S.snap(`after-${label.replace(' ', '')}-${ids.length}`); return {state: st, bell: await bellNow()}; };
            o.read = await go('Mark Read', [x, y]); o.new = await go('Mark New', [x]);
            const d0 = out.dialogs.length;
            o.deleteRead = await go('Delete', [y]); o.deleteUnread = await go('Delete', [z]);
            o.dialogsOnDelete = out.dialogs.slice(d0);
            await closeWindow(page); await page.reload(); await idle(page); o.afterReload = (await bellState(page)).name;
            o.public = brief(await header(S, at(a, '/en/index'), 1280, 'public-after-delete'));
            await dash(page, a); await openWindow(page); o.left = await state(); await closeWindow(page); await signOut(page); return o;
        });
        await S.step('the second manager', async () => {
            await signIn(page, `${a}m2`, {contextPath: a}); await dash(page, a);
            const o = {bell: (await bellState(page)).name}; await openWindow(page); await S.snap('second-manager'); o.rows = (await rowsOf(page)).map((r) => ({s: r.sentence.slice(0, 60), i: r.initials, t: r.title, unread: r.unread}));
            const n = o.rows.length; for (let i = 0; i < n; i++) await win(page).locator('tr.gridRow input[type=checkbox]').nth(i).check();
            await act(page, 'Delete'); await S.snap('emptied'); o.emptied = flat(await win(page).innerText(), 300);
            for (const l of ['Mark New', 'Mark Read', 'Delete']) await act(page, l);
            o.pressedOnEmpty = flat(await win(page).innerText(), 300);
            await closeWindow(page); o.bellAfter = (await bellState(page)).name; await signOut(page); return o;
        });
        await S.step('manager here, reader in the other journal', async () => {
            await signIn(page, `${a}mr`, {contextPath: a}); await dash(page, a); await openWindow(page); await S.snap('mixed-roles');
            const o = (await rowsOf(page)).map((r) => ({s: r.sentence.slice(0, 50), i: r.initials, t: r.title})); await closeWindow(page); await signOut(page); return o;
        });
        await S.step('26 rows and the pager', async () => {
            const p = tag('u05v5k1p');
            await app.api.createContext({tag: p, users: users(p, [['pg', 'manager'], ['au', 'author'], ['se', 'sectionEditor', 'Ned', 'Section']]), ...CTX});
            let last; for (let i = 1; i <= 26; i++) last = await mk(`N${String(i).padStart(2, '0')}`, {}, p, `${p}au`);
            const id = sql(app, `select user_id from users where username='${p}pg'`).trim();
            const o = {raised: sql(app, `select notification_id||'@'||to_char(date_created,'MI:SS') from notifications where user_id=${id} and level=3 order by 1`).split('\n')};
            await signIn(page, `${p}pg`, {contextPath: p}); await dash(page, p); o.bell = (await bellState(page)).name;
            await openWindow(page); await S.snap('pager-25');
            const foot = async () => flat((await win(page).locator('.gridPaging, .pkp_helpers_text_right').allInnerTexts()).join(' '), 300) || flat(await win(page).innerText(), 9000).slice(-120);
            const sel = win(page).locator('select').first();
            const read = async () => ({rows: (await rowsOf(page)).length, foot: await foot(), size: await sel.inputValue()});
            o.first = await read(); o.sizes = await sel.locator('option').allInnerTexts(); o.order = (await rowsOf(page)).map((r) => `${r.id}`);
            await win(page).getByRole('link', {name: '>', exact: true}).click(); await idle(page); await S.snap('pager-page2'); o.next = await read();
            await win(page).getByRole('link', {name: '<<', exact: true}).click(); await idle(page);
            await win(page).getByRole('link', {name: '>>', exact: true}).click(); await idle(page); o.lastPage = await read();
            await sel.selectOption('10'); await idle(page); o.ten = await read();
            await closeWindow(page); await openWindow(page); o.reopened = await read();
            const r0 = win(page).locator('tr.gridRow').first(); const cell = await r0.locator('td').last().boundingBox(); const link = await r0.locator('a').first().boundingBox(); const box = await r0.locator('td').first().boundingBox();
            const u0 = page.url();
            await page.mouse.click(cell.x + cell.width - 4, cell.y + cell.height - 4); await sleep(1200);
            await page.mouse.click(box.x + 4, box.y + 4); await sleep(1200);
            o.blank = {cell, link, box, sameAddress: page.url() === u0, open: await win(page).isVisible(), row: (await rowsOf(page))[0]};
            const wide = link.x + link.width - 30; await page.mouse.click(wide, link.y + 10); await page.waitForURL((u) => u.href !== u0, {timeout: 15000}).catch(() => {});
            await settlePanel(page); await S.snap('beside-text-pressed'); o.beside = {x: wide, url: rel(page.url()), windowOpen: await win(page).isVisible().catch(() => false)};
            await signOut(page); o.last = last.submissionId; return o;
        });
    });

    // =========================================================== land
    await part('land', async (S) => {
        const {page, out} = S;
        const t = tag('u05v5k1l');
        await app.api.createContext({tag: t, users: users(t, [['mgr', 'manager', 'Mona', 'Manager'], ['m2', 'manager', 'Olga', 'Opener'], ['se', 'sectionEditor', 'Sena', 'Section'], ['au', 'author', 'Aura', 'Author'], ...(isOPS ? [] : [['ed', 'editor', 'Edna', 'Editor']])]), ...CTX});
        // The window offers no Journal Manager but the one who opens the discussion (m2), so a manager's discussion task is
        // the reply to their own; the manager-level Editor (ed; not on OPS) is offered once assigned.
        const who = ['m2', 'se', 'au', ...(isOPS ? [] : ['ed'])].map((k) => t + k);
        const TK = (title, stage) => ({title, creator: `${t}m2`, participants: who, message: `Message of ${title}.`, stage});
        const toC = {decisions: [...REV.decisions, 'accept'], reviewRounds: REV.reviewRounds}, toP = {...toC, decisions: [...toC.decisions, 'sendToProduction']};
        const cases = isOPS ? [
            ['Unposted', {}, [['Unposted now', 'production']]], ['Posted', NOW, [['Posted now', 'production']]], ['Scheduled', LATER, [['Scheduled now', 'production']]], ['Version', NOW, []], ['Bare', null, []], ['Bare2', null, []],
        ] : [
            ['Desk', {}, [['Desk now', 'submission']]], ['Review', REV, [['Review now', null], ['Review earlier', 'submission']]],
            ['Copy', toC, [['Edit now', 'copyediting'], ['Edit earlier', 'submission']]], ['Prod', toP, [['Make now', 'production'], ['Make earlier', 'copyediting']]],
            ['PubProd', {...toP, ...NOW}, [['PubProd now', 'production'], ['PubProd earlier', 'copyediting']]], ['PubCopy', {...toC, ...NOW}, [['PubCopy now', 'copyediting'], ['PubCopy earlier', 'submission']]],
            ['SchProd', {...toP, ...LATER}, [['SchProd now', 'production']]], ['SchCopy', {...toC, ...LATER}, [['SchCopy now', 'copyediting']]],
            ['VerProd', {...toP, ...NOW}, []], ['VerCopy', {...toC, ...NOW}, []], ['Bare', null, []], ['Bare2', null, []],
        ];
        // No talk's name is part of another's: a row is found, and a discussion read as listed, by its name.
        const ids = {}; const talks = [];
        for (const [k, spec, tk] of cases) {
            await S.step(`seed ${k}`, async () => {
                const base = {tag: `${t}${k}`, context: t, submitter: `${t}au`, title: `${k} work ${t}`};
                const extra = spec === null ? {} : {...spec, participants: [{username: `${t}se`, role: 'sectionEditor'}, ...(isOPS ? [] : [{username: `${t}ed`, role: 'editor'}])]};
                const tasks = tk.map(([n, st]) => { const x = TK(n, st); if (!st) delete x.stage; return x; });
                ids[k] = (await app.api.createSubmission({...base, ...extra, ...(tasks.length ? {tasks} : {})})).submissionId;
                for (const [n] of tk) talks.push(n); return ids[k];
            });
        }
        const press = async (key, pattern, label, what = 'sentence') => S.step(`${key} · ${label}`, async () => {
            await dash(page, t, key === 'au' ? 'author' : null);
            const bellBefore = (await bellState(page)).name;
            await openWindow(page);
            const row = rowFor(page, pattern).first();
            if (!(await row.count())) { const r = (await rowsOf(page)).map((x) => `${flat(x.sentence, 80)} | ${x.title}`); await closeWindow(page); return {listed: false, rows: r.slice(0, 8)}; }
            const [r] = (await rowsOf(page)).filter((x) => (typeof pattern === 'string' ? `${x.sentence} ${x.title}`.includes(pattern) : pattern.test(`${x.sentence} ${x.title}`)));
            const u0 = page.url();
            await row.locator(what === 'title' ? '.details .submission' : 'span.message').first().click();
            await page.waitForURL((u) => u.href !== u0, {timeout: 20000}).catch(() => {});
            await page.waitForLoadState('load'); await settlePanel(page);
            const s = await S.snap(`${key}-${label.replace(/[^A-Za-z0-9]+/g, '-')}`);
            const i = await wfInfo(page);
            const o = {sentence: r.sentence, title: r.title, wasUnread: r.unread, bellBefore, url: rel(page.url()).replace(`/index.php/${t}`, ''), windowGone: !(await win(page).isVisible().catch(() => false)),
                ...(i.panel ? {behind: flat(s.text && s.text.main, 40), headerLines: i.headerLines.slice(0, 4), heading: i.heading, version: i.version, selected: i.menu.filter((x) => /\[sel\]/.test(x)), lists: i.lists, listed: talks.filter((n) => (i.text || '').includes(n))} : {page: flat(s.text && s.text.main, 200) || flat(await page.locator('body').innerText(), 300)})};
            await dash(page, t, key === 'au' ? 'author' : null); o.bellAfter = (await bellState(page)).name;
            await openWindow(page); const again = (await rowsOf(page)).find((x) => x.id === r.id); o.after = again ? (again.unread ? 'still unread' : 'read') : 'gone'; await closeWindow(page);
            return o;
        });
        const act2 = isOPS ? [['Unposted', 'Unposted now', 5], ['Posted', 'Posted now', 5]] : [['Desk', 'Desk now', 1], ['Copy', 'Edit earlier', 1], ['PubProd', 'PubProd now', 5]];
        for (const key of ['au', 'se', ...(isOPS ? [] : ['ed']), 'mgr']) {
            await signIn(page, `${t}${key}`, {contextPath: t});
            if (key !== 'mgr') for (const n of talks) await press(key, n, n);
            if (key === 'mgr') { await press(key, `Bare work ${t}`, 'needs-editor sentence'); await press(key, `Bare2 work ${t}`, 'needs-editor title', 'title'); }
            if (key === 'au') await S.step('au · the menu after the landing', async () => {
                await page.goto(at(t, `/en/dashboard/mySubmissions?workflowSubmissionId=${ids[isOPS ? 'Unposted' : 'Copy']}`)); await settlePanel(page);
                const i = await wfInfo(page); const o = {menu: i.menu, heading: i.heading};
                if (isOPS) { await page.locator('[role=dialog] nav a').filter({hasText: /^\s*Discussions\s*$/}).last().click(); } else { await page.locator('[role=dialog] nav a').filter({hasText: /^\s*Submission\s*$/}).first().click(); }
                await settlePanel(page); const j = await wfInfo(page); await S.snap('au-found-in-the-menu'); o.after = {url: rel(page.url()), heading: j.heading, listed: talks.filter((n) => (j.text || '').includes(n))}; return o;
            });
            await signOut(page);
        }
        await signIn(page, `${t}m2`, {contextPath: t});
        for (const [k, n, stage] of act2) await S.step(`m2 replies · ${n}`, async () => {
            const l = new DiscussionList(page, t, {heading: ''});
            await page.goto(at(t, `/en/dashboard/editorial?workflowSubmissionId=${ids[k]}&workflowMenuKey=workflow_${stage}`)); await settlePanel(page);
            const w = await l.openDiscussion(n); const f = await w.addMessage(); await f.message.type(`Reply in ${n}`); await f.okExpectSaved(); await S.snap(`m2-replied-${k}`);
        });
        for (const k of Object.keys(ids).filter((x) => /^Ver/.test(x))) await S.step(`m2 makes a version · ${k}`, async () => {
            const wf = new WorkflowPage(page, t, isOPS ? {labels: {publicationGroup: 'Preprint'}} : {});
            await wf.gotoEditorial(ids[k]); await settlePanel(page); await wf.selectPage('Title & Abstract'); await settlePanel(page);
            await wf.createNewVersion(); await settlePanel(page); const i = await wfInfo(page); await S.snap(`m2-version-${k}`); return {url: rel(page.url()), heading: i.heading, version: i.version};
        });
        await signOut(page);
        for (const key of ['au', 'se', ...(isOPS ? [] : ['ed'])]) {
            await signIn(page, `${t}${key}`, {contextPath: t});
            for (const [, n] of act2) await press(key, `replied to ${n}`, `reply in ${n}`);
            for (const k of Object.keys(ids).filter((x) => /^Ver/.test(x))) await press(key, new RegExp(`new version[\\s\\S]*${k} work`), `new version ${k}`);
            await S.step(`${key} · the rows at the end`, async () => { await dash(page, t, key === 'au' ? 'author' : null); await openWindow(page); await S.snap(`${key}-window-end`); const r = (await rowsOf(page)).map((x) => `${x.sentence} | ${x.title}`); await closeWindow(page); return r; });
            await signOut(page);
        }
        await signIn(page, `${t}au`, {contextPath: t});
        for (const [k, n, stage] of act2) await S.step(`au replies · ${n}`, async () => {
            const l = new DiscussionList(page, t, {heading: ''});
            await page.goto(at(t, `/en/dashboard/mySubmissions?workflowSubmissionId=${ids[k]}&workflowMenuKey=${isOPS ? 'publication_discussions' : `workflow_${stage}`}`)); await settlePanel(page);
            const f = await (await l.openDiscussion(n)).addMessage(); await f.message.type(`The Author in ${n}`); await f.okExpectSaved();
        });
        await signOut(page);
        await signIn(page, `${t}m2`, {contextPath: t});
        for (const [, n] of act2) await press('m2', `replied to ${n}`, `the Author's reply in ${n}`);
        await S.step('m2 · the rows at the end', async () => { await dash(page, t); await openWindow(page); const r = (await rowsOf(page)).map((x) => `${x.sentence} | ${x.title}`); await closeWindow(page); return r; });
        await signOut(page);
    });

    // =========================================================== count
    await part('count', async (S) => {
        const {page, out} = S;
        const t = tag('u05v5k1c'), t2 = tag('u05v5k1d');
        const list = [['mgr', 'manager'], ['se', 'sectionEditor'], ['au', 'author'], ['as', isOPS ? 'editorialBoardMember' : 'copyeditor'], ['rd', 'reader'], ...(isOPS ? [] : [['ed', 'editor'], ['rv', 'externalReviewer']])];
        const both = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
        await app.api.createContext({tag: t, users: users(t, list), context: both, ...CTX});
        await app.api.createContext({tag: t2, users: [{username: `${t}mgr`, roles: ['manager']}], context: {supportedLocales: ['en', 'fr_CA']}, ...CTX});
        const p = ['se', 'au', ...(isOPS ? [] : ['ed'])].map((k) => t + k);
        await app.api.createSubmission({tag: `${t}s`, context: t, submitter: `${t}au`, title: `Count ${t}`, participants: [{username: `${t}se`, role: 'sectionEditor'}, ...(isOPS ? [] : [{username: `${t}ed`, role: 'editor'}])],
            tasks: [{title: 'Count talk', creator: `${t}au`, participants: p, message: 'Words.'}, {title: 'Answer talk', creator: `${t}se`, participants: [`${t}se`, `${t}au`], message: 'Words.'}]});
        const pk = app.contextPath;
        const both2 = async (user, ctx, label, langs = ['en']) => S.step(label, async () => {
            await signIn(page, user, ctx === 'index' ? {} : {contextPath: ctx});
            const o = {};
            await page.setViewportSize({width: 1280, height: 900});
            await page.goto(at(ctx, '/en/user/profile')); await idle(page); o.bell = (await bellState(page)).name;
            for (const l of langs) for (const w of [1280, 800]) o[`${l} ${w}`] = brief(await header(S, at(ctx, `/${l}`), w, `${label.replace(/[^A-Za-z0-9]+/g, '-')}-${l}-${w}`));
            await page.setViewportSize({width: 1280, height: 900}); return o;
        });
        for (const [u, k] of [['manager.maya', 'mgr'], ['author.alex', 'au'], ['sectioneditor.ana', 'se'], ['reader.rosa', 'rd']]) await both2(u, pk, `English forms, ${k}`, ['en', 'fr_CA']);
        for (const [k] of list) await both2(`${t}${k}`, t, `French forms, ${k}`, k === 'mgr' || k === 'au' ? ['en', 'fr_CA'] : ['en']);
        await both2(`${t}mgr`, t2, 'second journal, mgr');
        const press = async (label) => S.step(label, async () => {
            await signIn(page, `${t}mgr`, {contextPath: t});
            const open = async () => {
                await page.goto('about:blank'); await page.goto(at(t, '/en/management/settings/website')); await idle(page);
                await page.locator('#setup-button').first().click(); await idle(page);
                await page.locator('#languages-button').first().click(); await idle(page);
                const r = page.locator('tr.gridRow').filter({hasText: 'fr_CA'}).first(); await r.waitFor({timeout: 30000}); return r.locator('input[type="checkbox"][id*="formLocale"]').first();
            };
            const box = await open(); const before = await box.isChecked();
            const w = page.waitForResponse((r) => /save-language-setting/.test(r.url()), {timeout: 30000});
            await box.click({noWaitAfter: true}); const res = await w; await idle(page); const s = await S.snap(label.replace(/[^A-Za-z0-9]+/g, '-'));
            return {before, status: res.status(), notices: s.notices, afterReload: await (await open()).isChecked()};
        });
        await press('French unticked');
        for (const [k] of list) await both2(`${t}${k}`, t, `French unticked, ${k}`);
        await press('French ticked again');
        for (const k of ['mgr', 'au']) await both2(`${t}${k}`, t, `French again, ${k}`);
        await both2('admin', 'index', 'site home, admin', ['en', 'fr_CA']);
        await both2(`${t}mgr`, 'index', 'site home, mgr of two');
        await signOut(page).catch(() => {});
    });

    // =========================================================== order
    await part('order', async (S) => {
        const {page, out} = S;
        const t = tag('u05v5k1o');
        const c = await app.api.createContext({tag: t, users: users(t, [['om', 'manager'], ['off', 'manager'], ['a1', 'author'], ['a2', 'author']]), ...CTX});
        const omId = c.users.find((u) => u.username === `${t}om`).id;
        const raised = () => sql(app, `select notification_id||' '||to_char(date_created,'HH24:MI:SS')||' sub '||assoc_id from notifications where user_id=${omId} and level=3 order by notification_id`).split('\n').filter(Boolean);
        for (let i = 1; i <= 3; i++) await S.step(`seeded pair ${i}`, async () => (await Promise.all(['A', 'B'].map((x, j) => app.api.createSubmission({tag: `${t}p${i}${x}`, context: t, submitter: `${t}a${j + 1}`, title: `Seed ${i}${x}`})))).map((r) => r.submissionId));
        const order = async (label) => S.step(label, async () => {
            const o = {raised: raised(), reads: []};
            await signIn(page, `${t}om`, {contextPath: t});
            for (let i = 0; i < 3; i++) { await dash(page, t); await openWindow(page); o.reads.push((await rowsOf(page)).map((r) => `${r.id} ${r.title}`)); if (!i) await S.snap(label.replace(/ /g, '-')); await closeWindow(page); }
            await signOut(page); return o;
        });
        await order('the seeded pairs');
        await S.step('off ticks "Do not send me an email"', async () => {
            await signIn(page, `${t}off`, {contextPath: t});
            const pr = new ProfilePage(page, t); await pr.goto('notifications');
            const pair = pr.notificationPair('notificationEditorAssignmentRequired'); await pair.email.check(); await pr.save();
            await pr.goto('notifications'); await S.snap('off-box'); const v = {allow: await pair.allow.isChecked(), noEmail: await pair.email.isChecked()}; await signOut(page); return v;
        });
        const since = new Date();
        const A = await launch(app), B = await launch(app);
        try {
            const toSubmit = async (P, user, title) => {
                await signIn(P, user, {contextPath: t});
                const W = require(path.join(LINE, 'apps', app.name, 'playwright/pages', isOJS ? 'SubmissionWizardPage.js' : 'SubmissionWizardPages.js'));
                if (isOJS) {
                    const st = new W.StartSubmissionPage(P, t); await st.goto(); await st.fillTitle(title);
                    for (const b of [st.checklistBox(), st.privacyBox()]) if (await b.count()) await b.check();
                    await st.begin(); const w = new W.SubmissionWizardPage(P, t); await w.expectStep('Details');
                    const id = Number(new URL(P.url()).searchParams.get('id'));
                    await w.fillRichText('titleAbstract-abstract-control-en', `Abstract of ${title}`); await w.continueTo('Upload Files'); await w.uploadFile(); await w.continueTo('Contributors'); await w.continueTo('For the Editors'); await w.continueToReview(id);
                    return {id, button: (await w.pressSubmit()).getByRole('button', {name: 'Submit', exact: true})};
                }
                await P.goto(at(t, '/en/submission'));
                await W.beginSubmission(P, {title}); const id = Number(new URL(P.url()).searchParams.get('id'));
                if (isOMP) {
                    await W.fillRichText(P, 'titleAbstract-abstract-control-en', `Abstract of ${title}`).catch(() => {});
                    await W.continueTo(P, W.EN.steps.files); await W.uploadWizardFile(P, `ms${id}.txt`); await W.continueTo(P, W.EN.steps.contributors); await W.continueTo(P, W.EN.steps.editors); await W.openReview(P);
                    await W.submitButton(P).click(); const d = P.getByRole('dialog').filter({hasText: W.EN.submitQuestion}); await d.waitFor({timeout: 20000});
                    return {id, button: d.getByRole('button', {name: W.EN.submit, exact: true})};
                }
                await W.fillRichText(P, 'titleAbstract-abstract-control-en', `Abstract of ${title}`).catch(() => {});
                await W.walkToReview(P, {galley: true});
                return {id, button: (await W.pressSubmit(P)).getByRole('button', {name: 'Submit', exact: true})};
            };
            await S.step('two Authors press "Submit" at once', async () => {
                const [x, y] = await Promise.all([toSubmit(A.page, `${t}a1`, `Hand A ${t}`), toSubmit(B.page, `${t}a2`, `Hand B ${t}`)]);
                await Promise.all([x.button.click(), y.button.click()]);
                await Promise.all([A.page, B.page].map((P) => P.getByRole('heading', {name: 'Submission complete'}).waitFor({timeout: 60000})));
                record('order-submitted', await screen(A.page)); return [x.id, y.id];
            });
        } finally { await A.close(); await B.close(); }
        await order('the pair by hand');
        await S.step('the email and its link', async () => {
            const o = {};
            const m = await app.mail.find({to: `${t}om@mail.test`, contains: `Hand A ${t}`, since, timeoutMs: 30000});
            const full = await app.mail.fullMessage(m.ID); const text = full.HTML || full.Text || '';
            o.subject = m.Subject; o.links = [...new Set(text.match(/https?:\/\/[^\s"'<>)]+/g) || [])].map((x) => x.replace(/&amp;/g, '&')).slice(0, 8);
            await sleep(4000); o.managerWithoutEmails = await app.mail.count({to: `${t}off@mail.test`, since}).catch((e) => flat(e.message, 200));
            await signIn(page, `${t}off`, {contextPath: t}); await dash(page, t); await openWindow(page); o.offRows = (await rowsOf(page)).length; await closeWindow(page); await signOut(page);
            const link = o.links.find((l) => /workflow|dashboard/.test(l)); await signIn(page, `${t}om`, {contextPath: t});
            if (link) { await page.goto(app.url(rel(link))); await settlePanel(page); await S.snap('email-link'); const i = await wfInfo(page); o.landing = {url: rel(page.url()), panel: i.panel, header: i.header, heading: i.heading}; }
            await signOut(page); return o;
        });
    });

    // =========================================================== toast
    await part('toast', async (S) => {
        const {page} = S;
        const t = tag('u05v5k1t');
        await app.api.createContext({tag: t, users: users(t, [['tm', 'manager', 'Tia', 'Manager'], ['tse', 'sectionEditor', 'Ned', 'Notified'], ['tau', 'author', 'Ari', 'Author']]), ...CTX});
        const sub = await app.api.createSubmission({tag: `${t}s`, context: t, submitter: `${t}tau`, title: `Toast ${t}`, participants: [{username: `${t}tse`, role: 'sectionEditor'}]});
        const T = page.locator('.app__notifications .pkpNotification');
        const info = () => page.evaluate(() => [...document.querySelectorAll('.app__notifications .pkpNotification')].map((n) => { const r = n.getBoundingClientRect(), s = getComputedStyle(n); return {text: n.innerText.replace(/\s+/g, ' ').trim(), cls: n.className.replace(/pkpNotification\b\s?/, ''), edge: s.borderLeftColor, edgeWidth: s.borderLeftWidth, bg: s.backgroundColor, top: Math.round(r.top), fromRight: Math.round(innerWidth - r.right)}; }));
        const gone = async (l, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (!(await l.isVisible().catch(() => false))) return Date.now() - t0; await sleep(100); } return null; };
        const windows = () => page.locator('[role=dialog]:visible').count();
        await signIn(page, `${t}tm`, {contextPath: t});
        await S.step('success, stack, its own going, the pointer, ×', async () => {
            const pr = new ProfilePage(page, t); await pr.goto('notifications'); await page.mouse.move(5, 850);
            const save = pr.saveButton(); const o = {};
            await save.click(); await T.first().waitFor(); o.look = await info(); await S.snap('success'); o.closeName = await T.first().getByRole('button').evaluate((b) => b.textContent.replace(/\s+/g, ' ').trim());
            await gone(T.first(), 15000);
            await save.click(); await T.first().waitFor(); o.goesByItselfMs = await gone(T.first(), 15000);
            await save.click(); await T.first().waitFor(); await sleep(700); await save.click(); await T.nth(1).waitFor({timeout: 10000}).catch(() => {}); o.stack = await info(); await S.snap('stack'); await gone(T.first(), 20000);
            await save.click(); await T.first().waitFor(); await T.first().hover(); o.goneUnderPointerMs = await gone(T.first(), 9000); await page.mouse.move(5, 850); o.goneAfterLeavingMs = await gone(T.first(), 9000);
            await save.click(); await T.first().waitFor(); await T.first().getByRole('button', {name: 'Close'}).click(); o.goneAfterXMs = await gone(T.first(), 3000);
            return o;
        });
        await S.step('the Password tab, a wrong current password', async () => {
            const pr = new ProfilePage(page, t); await pr.goto('password');
            const f = pr.form('password'); for (const [n, v] of [['oldPassword', 'wrongwrong1'], ['password', 'Newpassword12345'], ['password2', 'Newpassword12345']]) await f.locator(`input[name="${n}"]`).fill(v);
            await f.getByRole('button', {name: 'Save', exact: true}).click(); const n = page.locator('.notifyFormError:visible').first(); await n.waitFor({timeout: 15000});
            const t0 = Date.now(); const text = flat(await page.locator('form#changePasswordForm, #profileTabs').first().innerText(), 250); const toasts = await info(); await S.snap('password-refused'); const g = await gone(n, 15000); return {text, toasts, noticeGoneAfterMs: g === null ? null : Date.now() - t0, fieldErrors: await page.locator('label.error:visible').allInnerTexts()};
        });
        await S.step('the Identity tab', async () => { const pr = new ProfilePage(page, t); await pr.goto('identity'); await pr.saveButton().click(); await page.locator('#profileTabs').getByText('Your changes have been saved.').first().waitFor({timeout: 15000}); const o = {toasts: await info()}; await S.snap('identity-saved'); return o; });
        await S.step('Custom Block Manager ticked', async () => {
            await page.goto(at(t, '/en/management/settings/website')); await idle(page); await page.locator('#plugins-button').click(); await idle(page);
            const box = page.locator('tr.gridRow').filter({hasText: 'Custom Block Manager'}).first().locator('input[type=checkbox]').first(); await box.waitFor({timeout: 30000}); await box.click(); await T.first().waitFor({timeout: 15000}); const o = await info(); await S.snap('plugin-enabled'); return o;
        });
        const overWindow = async (re, again) => {
            const l = T.filter({hasText: re}).first(); await l.waitFor({timeout: 15000}); const o = {look: (await info()).filter((x) => re.test(x.text)), windows: await windows()};
            await l.hover(); o.goneUnderPointerMs = await gone(l, 8000); await page.mouse.move(640, 890); o.goneAfterLeavingMs = await gone(l, 9000); o.windowsAfterGoing = await windows();
            await again(); await l.waitFor({timeout: 15000}); await l.getByRole('button').click({timeout: 5000}); o.goneAfterXMs = await gone(l, 3000); o.windowsAfterX = await windows(); return o;
        };
        await S.step('over the "Notify" side panel', async () => {
            await page.goto(at(t, `/en/dashboard/editorial?workflowSubmissionId=${sub.submissionId}&workflowMenuKey=workflow_${isOPS ? 5 : 1}`)); await settlePanel(page);
            await page.getByRole('button', {name: 'Ned Notified More Actions', exact: true}).first().click(); await page.getByRole('menuitem', {name: 'Notify', exact: true}).click();
            const send = page.getByRole('dialog').filter({has: page.locator('form select[name="template"]')}).last().getByRole('button', {name: 'Notify', exact: true}); await send.waitFor({timeout: 30000}); await idle(page); await sleep(800);
            await send.click(); await T.first().waitFor({timeout: 15000}); await S.snap('notify-warning'); if (!(await T.count())) await send.click();
            const o = await overWindow(/Please ensure that you have filled out/, () => send.click()); await S.snap('notify-after-x'); return {...o, sideWindowStillOpen: await send.isVisible()};
        });
        await S.step('over "Add a Component"', async () => {
            await page.goto('about:blank'); await page.goto(at(t, '/en/management/settings/workflow')); await idle(page); await page.getByRole('tab', {name: 'Components'}).first().click(); await idle(page);
            await page.getByRole('link', {name: /Add a Component/}).first().click(); await idle(page); const d = page.getByRole('dialog').last(); await d.getByLabel(/^Name/).first().fill('Survey Forms'); await d.getByLabel(/^Key/).first().fill('-survey');
            const save = d.getByRole('button', {name: 'Save'}).last(); await save.click(); await T.first().waitFor({timeout: 15000}); await S.snap('component-warning'); if (!(await T.count())) await save.click();
            const o = await overWindow(/The key can contain only/, () => save.click()); await S.snap('component-after-x'); return {...o, windowStillOpen: await save.isVisible()};
        });
        await signOut(page).catch(() => {});
    });
    // =========================================================== leave
    await part('leave', async (S) => {
        const {page} = S;
        const t = tag('u05v5k1n');
        await app.api.createContext({tag: t, users: users(t, [['mgr', 'manager'], ['au', 'author'], ['se', 'sectionEditor']]), ...CTX});
        for (const n of ['One', 'Two']) { await app.api.createSubmission({tag: `${t}${n}`, context: t, submitter: `${t}au`, title: `${n} work ${t}`}); await sleep(1100); }
        await S.step('a box ticked, the window left', async () => {
            await signIn(page, `${t}mgr`, {contextPath: t});
            await dash(page, t); const o = {bell: (await bellState(page)).name};
            const tick = async () => { await openWindow(page); await win(page).locator('tr.gridRow input[type="checkbox"]').first().check(); return (await rowsOf(page)).map((r) => r.ticked); };
            const again = async () => { await openWindow(page); const r = (await rowsOf(page)).map((x) => `${x.ticked} ${x.unread}`); await closeWindow(page); return r; };
            o.ticked = await tick(); await S.snap('ticked'); await closeWindow(page); o.afterClose = await again();
            await tick(); await page.keyboard.press('Escape'); await idle(page); o.afterEscape = await again();
            await tick(); await page.reload(); await idle(page); o.afterReload = await again(); o.bellAfter = (await bellState(page)).name; return o;
        });
        await S.step('the strips of a row that are not the link', async () => {
            const o = {};
            for (const where of ['above the link', 'under the link', 'beside the box']) {
                await dash(page, t); await openWindow(page); const u0 = page.url();
                const row = win(page).locator('tr.gridRow').first();
                const link = row.locator('a').filter({has: page.locator('span.message')}).first();
                const [r, l, c, b] = [await row.boundingBox(), await link.boundingBox(), await row.locator('td').first().boundingBox(), await row.locator('input[type="checkbox"]').boundingBox()];
                const [x, y] = where === 'above the link' ? [l.x + 60, (r.y + l.y) / 2] : where === 'under the link' ? [l.x + 60, (l.y + l.height + r.y + r.height) / 2] : [c.x + c.width / 2, (b.y + b.height + c.y + c.height) / 2];
                const hit = await page.evaluate(([a, d]) => { const e = document.elementFromPoint(a, d); return `${e.tagName}${e.closest('a') ? ' in a link' : ''}`; }, [x, y]);
                await page.mouse.click(x, y); await sleep(1500); await idle(page);
                const open = await win(page).isVisible().catch(() => false); const n = open ? (await rowsOf(page))[0] : null;
                o[where] = {row: r, link: l, box: b, x, y, hit, sameAddress: page.url() === u0, open, ticked: n && n.ticked, unread: n && n.unread};
            }
            await dash(page, t); return o;
        });
        await S.step('a deleted task and the link of its email', async () => {
            const title = `Talk work ${t}`;
            const id = (await app.api.createSubmission({tag: `${t}Talk`, context: t, submitter: `${t}au`, title, participants: [{username: `${t}se`, role: 'sectionEditor'}],
                tasks: [{title: 'Leave talk', creator: `${t}au`, participants: [`${t}au`, `${t}se`], message: 'First words.'}]})).submissionId;
            await signOut(page).catch(() => {}); await signIn(page, `${t}se`, {contextPath: t});
            const since = new Date();
            const l = new DiscussionList(page, t, {heading: ''});
            await page.goto(at(t, `/en/dashboard/editorial?workflowSubmissionId=${id}&workflowMenuKey=workflow_${isOPS ? 5 : 1}`)); await settlePanel(page);
            const f = await (await l.openDiscussion('Leave talk')).addMessage(); await f.message.type('The reply words.'); await f.okExpectSaved(); await signOut(page);
            const m = await app.mail.find({to: `${t}au@mail.test`, contains: 'The reply words.', since, timeoutMs: 30000});
            const html = (await app.mail.fullMessage(m.ID)).HTML || '';
            const link = [...html.matchAll(/<a[^>]*href=["']([^"']+)["'][^>]*>([^<]*)</g)].filter((x) => /unsubscribe/i.test(x[1] + x[2])).map((x) => x[1].replace(/&amp;/g, '&'))[0];
            const o = {subject: m.Subject, link: Boolean(link)};
            const visit = async (label) => { const r = await page.goto(app.url(rel(link))); await idle(page); const s = await S.snap(label); return {status: r && r.status(), title: await page.title(), h1: await page.locator('h1').allInnerTexts(), boxes: await page.locator('input[type="checkbox"]').count(), text: flat(s.text && s.text.main, 200)}; };
            if (link) o.before = await visit('link-before');
            await signIn(page, `${t}au`, {contextPath: t}); await dash(page, t, 'author'); await openWindow(page);
            o.rows = (await rowsOf(page)).map((x) => flat(x.sentence, 80));
            await rowFor(page, 'replied to').first().locator('input[type="checkbox"]').check(); await win(page).getByRole('link', {name: 'Delete', exact: true}).click(); await idle(page); await sleep(400);
            o.rowsAfter = (await rowsOf(page)).map((x) => flat(x.sentence, 80)); await closeWindow(page);
            if (link) o.afterSignedIn = await visit('link-after-signed-in');
            await signOut(page); if (link) o.afterSignedOut = await visit('link-after-signed-out');
            await signIn(page, `${t}mgr`, {contextPath: t}); return o;
        });
        await S.step('site home, mgr of one', async () => {
            const o = {};
            for (const w of [1280, 800]) o[w] = brief(await header(S, at('index', '/en'), w, `site-home-one-${w}`));
            await page.setViewportSize({width: 1280, height: 900}); await signOut(page); return o;
        });
        await S.step('the width the number leaves the name at', async () => {
            const o = {}; await signIn(page, `${t}mgr`, {contextPath: t});
            for (const w of [993, 992, 991]) o[w] = brief(await header(S, at(t, '/en'), w, `home-${w}`));
            await page.setViewportSize({width: 1280, height: 900}); await signOut(page); return o;
        });
        await S.step('a journal made on the form, both languages ticked', async () => {
            const {ContextFormWindow} = require(path.join(LINE, 'shared/playwright/pages/HostedJournalsPages.js'));
            const c = tag('u05v5k1f');
            await signIn(page, 'admin');
            await page.goto(at('index', '/en/admin/contexts')); await idle(page);
            const a = page.locator('#contextGridContainer .header a[id*="createContext"]'); const heading = flat(await a.innerText()); await a.click();
            const f = new ContextFormWindow(page, {heading}); await f.ready();
            await f.type(f.title(), `Made ${c}`); await f.type(f.initials(), 'MFK'); await f.type(f.path, c); await f.country.selectOption('CA').catch(() => {});
            await f.type(f.contactName, 'Mia Made'); await f.type(f.contactEmail, `${c}@mail.test`);
            for (const l of ['en', 'fr_CA']) await f.setBox(f.languageBox(l), true); await f.setBox(f.primaryChoice('en'), true);
            await S.snap('made-form'); const status = (await f.pressSave()).status(); await idle(page); await sleep(1500);
            await page.goto('about:blank'); await page.goto(at(c, '/en/management/settings/website')); await idle(page);
            await page.locator('#setup-button').first().click(); await idle(page); await page.locator('#languages-button').first().click(); await idle(page);
            const r = page.locator('tr.gridRow').filter({has: page.locator('input[id*="formLocale"]')}); await r.first().waitFor({timeout: 30000}); await S.snap('made-languages');
            const langs = await r.evaluateAll((trs) => trs.map((tr) => ({row: tr.innerText.replace(/\s+/g, ' ').trim().slice(0, 60), boxes: [...tr.querySelectorAll('input')].map((x) => `${(x.id.match(/(primary|uiLocale|formLocale|submissionLocale|defaultSubmission\w*|submissionMetadata\w*)/i) || [x.id])[0]}=${x.checked}`)})));
            const o = {heading, status, langs, admin: brief(await header(S, at(c, '/en'), 1280, 'made-home'))};
            await signOut(page); return o;
        });
    });
    note(`K1 [${app.name}] ${RUN}: parts ${PARTS.join(',')} recorded in ccK1/k1-<part>-${RUN}-${app.name}.json`);
});
