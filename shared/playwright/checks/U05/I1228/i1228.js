// U05 housekeeping claim check I1228 (2026-12-28): the U05 rows of docs/tracking/incidentals.md first seen on 3.5, driven on `main`.
// Spec: docs/specs/U05-notifications-center-and-email-preferences.md, Rules 1, 2b, 5d, 6, 7a, 8a, 8c, 8d; register A2 A3 A4 A12 A16.
// Records; asserts nothing.
//
// Run per app, a PART per call (one run per app settles what the three apps show in shared code; PROBE_RUN=r2 repeats an app's own fact):
//   PROBE_FEATURE=U05 PROBE_AGENT=ccI1228 PROBE_RUN=r1 PART=closed bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs shared/playwright/checks/U05/I1228/i1228.js        (omp, ops)
// PART (comma list, default all):
//   closed   8a: the emailed link of a journal that asks visitors to sign in, signed out, signed in there, signed in as another person
//   disc     2b: Tasks rows of discussions with short and long names, and a long submission title, at three widths
//   page     8c, 8d, A2: one email off, every box of the Unsubscribe page unticked, "Unsubscribe", the tab and the next announcement
//   cross    5d, A4: choices made in journal A, on the site-level tab or on A's Unsubscribe page, and the emails of journal B
//   own      5d, the control of `cross`: the "needs an editor" and "Discussion added." rows turned off in A or on the site-level tab, B's events
//   order    2b, A12: tasks of one second, read three times, then after each of three later tasks
//   needs    Rules 1, 6: which "Assign" takes the "needs an editor" task away; the only editor removed again
//   subm     Rule 6: editors on the draft whose boxes on the "has been submitted" row differ, the Author submits in the wizard
//   review   {OJS OMP} A16, 6, 7a: discussion emails to three kinds of reviewer, their link pressed; who gets "Review complete"; the email
//            of a changed request
//   count    {OJS} A3: the reader-side count of a Subscription Manager with a task unread, "Dashboard" pressed
// Helpers come from ../SW3/lib.js, ../../U21/I1224a/lib-submit.js (the wizard) and the suites' page objects; no other script is run and no
// file of another script is read. Every part seeds its own scratch contexts (tag prefix u05i1228).
// Outputs: .reports/U05/ccI1228/facts-<part>-<run>-<app>.json and <part>-<person>-<nn>-<name>-<run>-<app>. On demand, never in CI.
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, drainJobs} = require('../../../probe');
const SW3 = require('../SW3/lib.js');
const {kit} = require('../../U21/I1224a/lib-submit.js');

const ROOT = path.resolve(__dirname, '../../../../..');
const ALL = ['closed', 'disc', 'page', 'cross', 'own', 'order', 'needs', 'subm', 'review', 'count'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const T = 45_000;
const OPEN_MAX = 4;
const {flat} = SW3;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const email = (u) => `${u}@mail.test`;
const page_ = (f) => require(path.join(ROOT, 'shared/playwright/pages', f));
const ROW = {announcement: /^(A new announcement|New announcement)/, issue: /^An issue has been published/, stats: /^Statistics report/, submitted: /has been submitted\.$/, added: /^Discussion added/, needs: /to be assigned\.$/};

forEachApp(async (app) => {
    const A = app.name, isOJS = A === 'ojs', isOMP = A === 'omp', isOPS = A === 'ops';
    const {TasksPanel, ReaderHeader} = page_('NotificationsPages.js');
    const {ParticipantsPanel} = page_('StageParticipantsPages.js');
    const {ItemWindow} = page_('TasksDiscussionsPages.js');
    const {ReviewWizardPage} = page_('ReviewerPages.js');
    const W = kit(app);
    const STAGE1 = isOPS ? 'workflow_5' : 'workflow_1';
    const log = (...a) => console.log(`[i1228 ${process.env.PROBE_RUN || ''} ${A}]`, ...a);
    const strip = (o, t) => JSON.parse(JSON.stringify(o === undefined ? null : o).split(t).join('{t}').replace(/validate=[\w.-]{20,}/g, 'validate={code}'));
    const people = (t, list) => list.map(([k, role, given, family]) => ({username: `${t}${k}`, roles: [].concat(role), givenName: given, familyName: family, email: email(`${t}${k}`)}));
    const section = isOMP ? {} : {sections: [{abbrev: isOPS ? 'PRE' : 'ART', title: isOPS ? 'Preprints' : 'Articles', ...(isOPS ? {path: 'preprints', wordCount: 0} : {})}]};
    async function context(list, extra = {}) {
        const t = tag('u05i1228');
        const C = await app.api.createContext({tag: t, users: people(t, list), ...section, ...extra});
        return {t, ctx: C.path || t, id: C.contextId};
    }
    const submission = (C, k, title, more = {}) => app.api.createSubmission({tag: `${C.t}${k}`, context: C.ctx, submitter: `${C.t}au`, title, submitted: true, ...more});
    const seat = (C, k, role, more = {}) => ({username: `${C.t}${k}`, role, ...more});

    // ---------------------------------------------------------------- a part: browsers per person, steps, facts
    async function part(name, fn, when = true) {
        if (!PARTS.includes(name) || !when) return;
        const F = {}, open = new Map(), t0 = Date.now(), dialogs = [], counts = {};
        const make = async (label) => {
            const {page, close} = await launch(app);
            page.setDefaultTimeout(T);
            const S = {page, close, label};
            page.on('dialog', async (d) => { dialogs.push({label, type: d.type(), message: flat(d.message(), 300)}); await (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); });
            S.snap = async (n, facts) => {
                counts[label] = (counts[label] || 0) + 1;
                let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), text: {}}; }
                if (facts) s.facts = facts;
                const id = `${name}-${label}-${String(counts[label]).padStart(2, '0')}-${n}`;
                record(id, s); await shot(page, id, {viewport: true}).catch(() => {}); return {id, s};
            };
            open.set(label, S);
            while (open.size > OPEN_MAX) { const [k, x] = open.entries().next().value; open.delete(k); await x.close().catch(() => {}); }
            return S;
        };
        const as = async (u, ctx) => {
            const label = u.replace(/^u05i1228\w*?(?=[a-z][a-z0-9]$)/, '');
            let S = open.get(label);
            if (S) { open.delete(label); open.set(label, S); } else { S = await make(label); await signIn(S.page, u, {contextPath: ctx}); await idle(S.page).catch(() => {}); }
            S.ctx = ctx; S.url = (p) => app.url(`/index.php/${S.ctx}${p}`); return S;
        };
        const visitor = async (label = 'out') => { const S = open.get(label); if (S) { open.delete(label); open.set(label, S); return S; } return make(label); };
        const step = async (key, f) => {
            const s0 = Date.now();
            try { F[key] = await f(); } catch (e) {
                F[key] = {ERROR: flat(e.stack || e.message, 900)}; log(`FAILED ${name}.${key} ${flat(e.message, 300)}`);
                for (const S of open.values()) await S.snap(`ERROR-${key.slice(0, 30).replace(/\W+/g, '-')}`).catch(() => {});
            }
            F.dialogs = dialogs; record(`facts-${name}`, F); log(`${name}.${key} ${Math.round((Date.now() - s0) / 1000)} s`);
        };
        try { await fn({F, as, visitor, step}); } catch (e) { F.ERROR = flat(e.stack || e.message, 900); log(`FAILED ${name} ${flat(e.message, 400)}`); }
        for (const S of open.values()) await S.close().catch(() => {});
        F.seconds = Math.round((Date.now() - t0) / 1000); record(`facts-${name}`, F);
    }

    // ---------------------------------------------------------------- mail, one address exactly
    async function mails(u) {
        const to = email(u), out = [];
        const res = await (await fetch(`${app.mail.url}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}&limit=100`)).json();
        for (const m of (res.messages || []).filter((x) => (x.To || []).some((y) => y.Address === to)).sort((a, b) => a.Created.localeCompare(b.Created))) {
            const full = await app.mail.fullMessage(m.ID), html = full.HTML || '', text = full.Text || '';
            const links = [...html.matchAll(/<a\b[^>]*href=(["'])([^"']+)\1[^>]*>([\s\S]*?)<\/a>/gi)].map((x) => ({text: x[3].replace(/<[^>]+>/g, ''), href: x[2].replace(/&amp;/g, '&')}));
            const un = links.filter((l) => /^unsubscribe$/i.test(l.text.trim())).pop(), work = links.filter((l) => /^#\d+/.test(l.text.trim())).pop();
            out.push({subject: m.Subject, text, footer: text.includes('—') ? flat(text.slice(text.lastIndexOf('—')), 700) : null, ends: flat(text.slice(-200), 200), link: un ? SW3.onProbeServer(app, un.href) : null, work: work ? {text: work.text, href: SW3.onProbeServer(app, work.href)} : null});
        }
        return out;
    }
    const subjects = async (u) => (await mails(u)).map((m) => m.subject);
    async function mailOf(u, re, ms = 30_000) { for (const t0 = Date.now(); ; await pause(700)) { const m = (await mails(u)).filter((x) => re.test(`${x.subject}\n${x.text}`)).pop(); if (m || Date.now() - t0 > ms) return m || null; } }
    const drain = () => drainJobs(app).then((d) => ({passes: d.passes})).catch((e) => ({error: flat(e.message, 200)}));
    const foot = (m) => (m ? {subject: m.subject, footer: m.footer, workLink: m.work && {text: m.work.text, href: rel(m.work.href)}, unsubscribe: m.link && rel(m.link), ends: m.footer ? undefined : m.ends} : null);

    // ---------------------------------------------------------------- the tab, the Tasks window
    const tab = async (S, ctx, name) => { const r = await SW3.openTab(S.page, app, ctx); if (name) await S.snap(name); return SW3.tabShort(r); };
    const off = (rows) => rows.filter((r) => !r.startsWith('E- '));
    async function setRow(S, ctx, re, {enable, noEmail}, name) {
        const p = S.page, rows = await SW3.openTab(p, app, ctx), r = rows.find((x) => re.test(x.sentence || ''));
        if (!r) throw new Error(`no row ${re}: ${rows.map((x) => x.sentence)}`);
        if (noEmail !== undefined) await p.locator(`input#${r.emailId}`).setChecked(noEmail);
        if (enable !== undefined) await p.locator(`input#${r.enableId}`).setChecked(enable);
        const saved = await SW3.saveTab(p); await S.snap(`${name}-saved`);
        return {row: r.sentence, saved, offAfterReload: off(await tab(S, ctx, `${name}-reloaded`))};
    }
    async function tasks(S, name) {
        const p = S.page; await p.goto('about:blank'); await p.goto(S.url('/user/profile'));
        const t = new TasksPanel(p); await t.bell().waitFor({timeout: T}); await idle(p); const bell = await t.count(); await t.open(); await idle(p);
        const rows = await t.rowTexts(), {id} = await S.snap(name); return {t, bell, rows, snap: id};
    }
    const rowsOf = async (S, name) => { const {bell, rows, snap} = await tasks(S, name); return {bell, rows: rows.map((r) => flat(r, 170)), snap}; };

    // ---------------------------------------------------------------- a discussion opened on screen, an address opened
    async function discuss(S, sub, name, message, users, {menuKey = STAGE1, snap = 'discussion'} = {}) {
        const p = S.page; await p.goto('about:blank'); await p.goto(S.url(`/dashboard/editorial?workflowSubmissionId=${sub}&workflowMenuKey=${menuKey}`));
        const panel = p.locator('[data-cy="discussion-manager"]').first(); await panel.waitFor({timeout: T}); await idle(p);
        await panel.getByRole('button', {name: 'Add', exact: true}).click();
        const w = new ItemWindow(p); await w.expectReady(); await w.nameField().fill(name); for (const u of users) await w.tick(u); await w.typeMessage(message);
        const {id} = await S.snap(`${snap}-form`), offered = (await w.participants()).map((x) => `${x.checked ? '[x]' : '[ ]'} ${x.label}`), typed = (await w.nameField().inputValue()).length;
        const r = await w.saveAndAnswer(); await w.root.waitFor({state: 'hidden', timeout: T}).catch(() => {}); await idle(p); return {status: r.status(), nameLength: typed, offered, snap: id};
    }
    async function land(S, href, name) {
        const p = S.page; await p.goto('about:blank'); const r = await p.goto(href); await idle(p).catch(() => {});
        if (/workflowSubmissionId/.test(p.url())) await p.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 15_000}).catch(() => {});
        const {s, id} = await S.snap(name); return {status: r && r.status(), url: rel(p.url()), workflow: flat(await p.locator('[data-cy="sidemodal-header"]').first().innerText({timeout: 1000}).catch(() => null), 160), main: flat((s.text && s.text.main) || await p.locator('body').innerText().catch(() => ''), 260), snap: id};
    }
    async function announce(S, ctx, title, name) {
        const p = S.page; await p.goto('about:blank'); await p.goto(app.url(`/index.php/${ctx}/management/settings/announcements`)); await idle(p);
        await p.getByRole('button', {name: /Add Announcement/i}).first().click();
        const send = p.getByRole('checkbox', {name: 'Send an email about this to all registered users.'}); await send.waitFor({timeout: T});
        const f = send.locator('xpath=ancestor::form[1]'); await f.locator('input[name^="title"], input[id^="title"]').first().fill(title);
        const b = f.frameLocator('iframe').first().locator('body'); await b.click(); await b.fill(`Words of ${title}`); if (!(await send.isChecked())) await send.check();
        await S.snap(`${name}-form`); const posted = p.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/announcements/.test(r.url()), {timeout: T});
        await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await posted; await f.waitFor({state: 'hidden', timeout: T}).catch(() => {}); await idle(p); return {status: r.status(), drain: await drain()};
    }
    async function panelAt(S, sub, menuKey = STAGE1) { const p = new ParticipantsPanel(S.page, S.ctx); await S.page.goto('about:blank'); await p.goto(sub, {menuKey}); await idle(S.page); return p; }
    async function assign(S, sub, role, person, name) {
        const w = await (await panelAt(S, sub)).openAssign(), roles = await w.roleOptions(), label = roles.find((x) => role.test(x));
        if (!label) throw new Error(`no role ${role} in ${roles}`);
        await w.chooseRole(label); await w.search(person); await w.choosePerson(person); await S.snap(`${name}-assign`); await w.ok(); await idle(S.page);
        const {s, id} = await S.snap(`${name}-assigned`); return {role: label, roles, notices: s.notices, participants: await (await panelAt(S, sub)).rowLines(), snap: id};
    }

    // ================================================================== closed
    await part('closed', async ({F, as, visitor, step}) => {
        const C = await context([['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['se', 'sectionEditor', 'Sena', 'Section']], {restrictSiteAccess: true});
        const sub = (await submission(C, 'c', 'Closed paper', {participants: [seat(C, 'se', 'sectionEditor')]})).submissionId; F.seed = {ctx: C.ctx, sub};
        const mg = await as(`${C.t}mg`, C.ctx), out = await visitor(); let link;
        await step('the setting', async () => { const p = mg.page; await p.goto(mg.url('/management/settings/access')); await idle(p); await p.getByRole('tab', {name: 'Site Access Options'}).first().click(); const b = p.getByRole('checkbox', {name: /registered and log in to view the/}).first(); await b.waitFor({timeout: T}); return {box: flat(await b.locator('xpath=ancestor::label[1]').innerText().catch(() => null), 200), ticked: await b.isChecked(), snap: (await mg.snap('setting')).id}; });
        await step('the email', async () => { const o = await discuss(mg, sub, 'Closed talk', 'openclosed words', [`${C.t}au`, `${C.t}se`]); const m = await mailOf(`${C.t}au`, /openclosed/); link = m.link; return strip({...o, mail: foot(m)}, C.t); });
        await step('the link, signed out', async () => { const home = await land(out, app.url(`/index.php/${C.ctx}`), 'home'); const v = await SW3.visitUnsubscribe(out.page, link, 'closed-link-out'); await out.snap('link'); return strip({home: home.url, status: v.status, h1: v.h1, url: rel(out.page.url()), boxes: (v.boxes || []).length, loginForm: await out.page.locator('input#password').count(), says: v.bodyText}, C.t); });
        await step('signed in there', async () => {
            const p = out.page, u = `${C.t}au`; await p.locator('input#username').fill(u); await p.locator('input#password').evaluate((e) => e.removeAttribute('maxlength')); await p.locator('input#password').fill(`${u}${u}`);
            await Promise.all([p.waitForNavigation({timeout: T}), p.locator('form').filter({has: p.locator('input#username')}).locator('button[type=submit]').first().click()]); await idle(p).catch(() => {});
            const d = await SW3.readUnsubscribe(p); const {id} = await out.snap('signed-in'); return strip({url: rel(p.url()), h1: d.h1, first: d.paragraphs[0], boxes: SW3.boxesShort(d).length, snap: id}, C.t);
        });
        await step('the link, signed in as the Manager', async () => { const d = await SW3.visitUnsubscribe(mg.page, link, 'closed-link-manager'); return strip({url: rel(mg.page.url()), h1: d.h1, first: d.paragraphs[0]}, C.t); });
    });

    // ================================================================== disc
    await part('disc', async ({F, as, step}) => {
        const words = (n, w) => { let s = ''; for (let i = 1; s.length < n; i++) s += `${w}${String(i).padStart(3, '0')} `; return `${s.slice(0, n - 1)}.`; };
        const C = await context([['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['se', 'sectionEditor', 'Sena', 'Section']]);
        const p1 = {participants: [seat(C, 'se', 'sectionEditor')]}, talk = (n, m) => ({title: words(n, `n${n}x`), creator: `${C.t}mg`, participants: [`${C.t}au`, `${C.t}se`], message: words(m, `m${n}x`)});
        const sub = (await submission(C, 'd', 'Talked paper', {...p1, tasks: [talk(20, 60), talk(20, 300), talk(100, 300), talk(200, 300)]})).submissionId;
        const long = (await submission(C, 'l', words(240, 'title'), {...p1, tasks: [talk(30, 300)]})).submissionId; F.seed = {ctx: C.ctx, sub, long};
        const mg = await as(`${C.t}mg`, C.ctx), au = await as(`${C.t}au`, C.ctx);
        await step('a name of 200 characters typed on screen', async () => strip(await discuss(mg, sub, words(200, 'typed'), words(180, 'typedm'), [`${C.t}au`, `${C.t}se`], {snap: 'long-name'}), C.t));
        const read = (p) => p.evaluate(() => [...document.querySelectorAll('tr.gridRow')].filter((r) => r.querySelector('.task .message')).map((r) => {
            const f = (s) => s.replace(/\s+/g, ' ').trim(), cut = (el) => { // the characters whose box lies inside the element's own box
                const b = el.getBoundingClientRect(), w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let seen = '', n;
                while ((n = w.nextNode())) for (let i = 0; i < n.data.length; i++) { const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1); const c = g.getBoundingClientRect(); if (c.width && (c.top + c.bottom) / 2 < b.bottom && (c.left + c.right) / 2 < b.right) seen += n.data[i]; else if (!c.width) seen += ' '; }
                const s = getComputedStyle(el); return {whole: f(el.textContent).length, shown: f(seen).length, shownEnds: f(seen).slice(-24), boxHeight: Math.round(b.height), textHeight: el.scrollHeight, boxWidth: Math.round(b.width), textWidth: el.scrollWidth, overflow: s.overflow, textOverflow: s.textOverflow, tooltip: el.title || (el.closest('a') || {}).title || null};
            };
            const m = r.querySelector('.task .message'), t = r.querySelector('.task .submission'), all = f(m.textContent), at = all.search(/m\d+x001|typedm001/); const a = cut(m);
            return {starts: all.slice(0, 60), nameEndsAt: at, messageShown: at < 0 ? null : Math.max(0, a.shown - at), message: a, title: t ? cut(t) : null, controls: [...r.querySelectorAll('button, [aria-expanded]')].length};
        }));
        for (const w of [1280, 1920, 800]) await step(`the Author's window at ${w} pixels`, async () => { await au.page.setViewportSize({width: w, height: 900}); const {snap} = await tasks(au, `tasks-${w}`); return strip({rows: await read(au.page), snap}, C.t); });
        await step('the longest row pressed', async () => {
            await au.page.setViewportSize({width: 1280, height: 900}); const {t} = await tasks(au, 'before-press'); await t.openTask(t.row('n200x001').first()); await au.page.waitForURL(/workflowSubmissionId/, {timeout: T}); await au.page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T}).catch(() => {}); await idle(au.page);
            const {id} = await au.snap('pressed'); return strip({url: rel(au.page.url()), listed: await au.page.locator('[data-cy="discussion-manager"]').first().innerText({timeout: 8000}).then((x) => /n200x001/.test(x)).catch(() => 'no panel on the page'), snap: id}, C.t);
        });
        await loc(au.page, 'Tasks window: a row\'s sentence (cut at two lines)', au.page.locator('tr.gridRow .task .message'));
    });

    // ================================================================== page
    await part('page', async ({F, as, visitor, step}) => {
        const C = await context([['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['se', 'sectionEditor', 'Sena', 'Section']], {enableAnnouncements: true});
        const sub = (await submission(C, 'a', 'Paged paper', {participants: [seat(C, 'se', 'sectionEditor')]})).submissionId; F.seed = {ctx: C.ctx, sub};
        const mg = await as(`${C.t}mg`, C.ctx), au = await as(`${C.t}au`, C.ctx), out = await visitor(); let link;
        await step('the email', async () => { await discuss(mg, sub, 'Paper talk', 'openpaper words', [`${C.t}au`, `${C.t}se`]); link = (await mailOf(`${C.t}au`, /openpaper/)).link; return {found: !!link}; });
        await step('two emails turned off on the tab', async () => ({announcement: await setRow(au, C.ctx, ROW.announcement, {noEmail: true}, 'ann'), added: await setRow(au, C.ctx, ROW.added, {noEmail: true}, 'added')}));
        await step('an announcement while it is off', async () => { await announce(mg, C.ctx, `Quietone ${C.t}`, 'ann1'); return {editor: !!(await mailOf(`${C.t}se`, /Quietone/)), author: !!(await mailOf(`${C.t}au`, /Quietone/, 2000))}; });
        await step('the page as it opens', async () => { const d = await SW3.visitUnsubscribe(out.page, link, 'page-opens'); return strip({h1: d.h1, paragraphs: d.paragraphs, boxes: SW3.boxesShort(d)}, C.t); });
        await step('every box unticked, "Unsubscribe"', async () => {
            const b = out.page.locator('#unsubscribeNotificationForm input[type=checkbox]'); for (let i = 0, n = await b.count(); i < n; i++) await b.nth(i).uncheck(); await out.snap('all-unticked');
            const d = await SW3.pressUnsubscribe(out.page, 'page-none-result'); return strip({post: d.postStatus, h1: d.h1, paragraphs: d.paragraphs}, C.t);
        });
        await step('the tab after', async () => { const r = await tab(au, C.ctx, 'tab-after'); return {off: off(r), rows: r}; });
        await step('the next announcement', async () => { await announce(mg, C.ctx, `Loudtwo ${C.t}`, 'ann2'); return {editor: !!(await mailOf(`${C.t}se`, /Loudtwo/)), author: !!(await mailOf(`${C.t}au`, /Loudtwo/, 15_000))}; });
    });

    // ================================================================== cross
    await part('cross', async ({F, as, visitor, step}) => {
        const list = [['mg', 'manager', 'Mona', 'Manager'], ['m0', 'manager', 'Mira', 'Default'], ['mt', 'manager', 'Mark', 'Statsoff'], ['ms', 'manager', 'Milo', 'Sitesave'], ['x0', 'reader', 'Rita', 'Default'], ['xa', 'reader', 'Rolf', 'Amail'], ['xe', 'reader', 'Rory', 'Aenable'], ['xu', 'reader', 'Ruth', 'Unsub'], ['xs', 'reader', 'Rhea', 'Smail'], ...(isOJS ? [['xi', 'reader', 'Rene', 'Issue']] : [])];
        const J = await context(list, {enableAnnouncements: true}), b = tag('u05i1228');
        await app.api.createContext({tag: b, enableAnnouncements: true, users: list.map(([k, r]) => ({username: `${J.t}${k}`, roles: [r]}))}); F.seed = {A: J.ctx, B: b, note: 'everybody holds the same role in both; boxes are changed in A or on the site-level tab, never in B; the events are B\'s'};
        const ks = list.map(([k]) => k), u = (k) => `${J.t}${k}`, got = async (re) => { const o = {}; for (const k of ks) o[k] = (await subjects(u(k))).filter((s) => re.test(s)).length; return o; };
        await step('0 an announcement of A, every box at its default', async () => { const o = await announce(await as(u('mg'), J.ctx), J.ctx, `Prior ${J.t}`, 'prior'); await mailOf(u('x0'), /Prior/); o.emails = await got(/Prior/); return o; });
        await step('0 A\'s Unsubscribe page, every box ticked as it opens', async () => { const S = await visitor(), m = await mailOf(u('xu'), /Prior/); await SW3.visitUnsubscribe(S.page, m.link, 'cross-page'); const d = await SW3.pressUnsubscribe(S.page, 'cross-page-result'); return strip({h1: d.h1, paragraphs: d.paragraphs}, J.t); });
        await step('the boxes', async () => {
            const o = {};
            o.xa = await setRow(await as(u('xa'), J.ctx), J.ctx, ROW.announcement, {noEmail: true}, 'A');
            o.xe = await setRow(await as(u('xe'), J.ctx), J.ctx, ROW.announcement, {enable: false}, 'A');
            o.xs = await setRow(await as(u('xs'), J.ctx), 'index', ROW.announcement, {noEmail: true}, 'site');
            o.mt = await setRow(await as(u('mt'), J.ctx), J.ctx, ROW.stats, {noEmail: true}, 'A');
            if (isOJS) o.xi = await setRow(await as(u('xi'), J.ctx), J.ctx, ROW.issue, {noEmail: true}, 'A');
            const S = await as(u('ms'), J.ctx); const before = await tab(S, 'index', 'site-before'); o.ms = {siteRows: before, saved: await SW3.saveTab(S.page)}; await S.snap('site-saved'); return o;
        });
        await step('their tabs in B', async () => { const o = {}; for (const k of ks.filter((x) => !['mg', 'm0', 'x0'].includes(x))) o[k] = {off: off(await tab(await as(u(k), J.ctx), b, 'tab-of-B'))}; return o; });
        await step('1 an announcement of B', async () => { const o = await announce(await as(u('mg'), J.ctx), b, `Later ${b}`, 'later'); await mailOf(u('x0'), /Later/); o.emails = await got(/Later/); return o; });
        if (isOJS) await step('1 an issue of B', async () => {
            const S = await as(u('mg'), J.ctx), p = S.page, {createIssue} = require(path.join(ROOT, 'apps/ojs/playwright/pages/PublicationMetadataPages.js'));
            await createIssue(p, b, {volume: '1', number: '1', year: '2026', title: `Issue of ${b}`}); await p.goto(app.url(`/index.php/${b}/manageIssues`)); await idle(p);
            const r = p.locator('tr.gridRow').filter({hasText: 'Vol. 1 No. 1 (2026)'}).first(); await r.locator('a.show_extras').click(); await idle(p); await p.getByRole('link', {name: 'Publish Issue'}).click();
            const d = p.getByRole('dialog').filter({hasText: 'Are you sure you want to publish the new issue?'}), box = d.locator('input[type="checkbox"]').first(); await box.waitFor({timeout: T}); if (!(await box.isChecked())) await box.check(); await S.snap('issue-dialog');
            await d.getByRole('button', {name: 'OK', exact: true}).click(); await d.waitFor({state: 'hidden', timeout: T}); await idle(p); const o = {drain: await drain()}; await mailOf(u('x0'), /^Just published/); o.emails = await got(/^Just published/); return o;
        });
        await step('1 the statistics run of B', async () => {
            const r = await app.api.runTask({task: 'statisticsReport', context: b}).catch((e) => ({error: flat(e.message, 200)})), o = {notified: r.notified, mailed: r.mailed, error: r.error}; o.emails = await got(/activity for/);
            for (const k of ['m0', 'mt', 'ms']) o[`${k} Tasks`] = (await rowsOf(await as(u(k), J.ctx), 'stats-tasks')).rows; return strip(o, J.t);
        });
    });

    // ================================================================== own
    await part('own', async ({F, as, step}) => {
        const list = [['mg', 'manager', 'Mona', 'Manager'], ['ma', 'manager', 'Maud', 'Needsoff'], ['ms', 'manager', 'Milo', 'Siteoff'], ['au', 'author', 'Ada', 'Author'], ['a2', 'author', 'Amy', 'Talkoff'], ['a3', 'author', 'Ann', 'Sitetalkoff']];
        const J = await context(list), b = tag('u05i1228'), u = (k) => `${J.t}${k}`; await app.api.createContext({tag: b, ...section, users: list.map(([k, r]) => ({username: u(k), roles: [r]}))}); F.seed = {A: J.ctx, B: b};
        await step('the boxes', async () => ({ma: await setRow(await as(u('ma'), J.ctx), J.ctx, ROW.needs, {enable: false}, 'A'), ms: await setRow(await as(u('ms'), J.ctx), 'index', ROW.needs, {enable: false}, 'site'), a2: await setRow(await as(u('a2'), J.ctx), J.ctx, ROW.added, {enable: false}, 'A'), a3: await setRow(await as(u('a3'), J.ctx), 'index', ROW.added, {enable: false}, 'site')}));
        await step('a submission and a discussion of B', async () => {
            const B = {t: J.t, ctx: b}, seats = ['a2', 'a3'].map((k) => seat(B, k, 'author')), sub = (await app.api.createSubmission({tag: `${b}s`, context: b, submitter: u('au'), title: 'Golf paper', submitted: true, participants: seats})).submissionId;
            const o = {form: await discuss(await as(u('mg'), b), sub, 'Golf talk', 'opengolf words', ['au', 'a2', 'a3'].map(u))}; await mailOf(u('au'), /opengolf/);
            for (const k of ['ma', 'ms', 'au', 'a2', 'a3']) o[k] = {tasks: (await rowsOf(await as(u(k), J.ctx), 'tasks')).rows, emails: await subjects(u(k))}; return strip(o, J.t);
        });
    });

    // ================================================================== order
    await part('order', async ({F, as, step}) => {
        const C = await context([['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['se', 'sectionEditor', 'Sena', 'Section']]);
        const talks = 'ABCDEFGH'.split('').map((x) => ({title: `Talk ${x}`, creator: `${C.t}mg`, participants: [`${C.t}au`, `${C.t}se`], message: 'Words.'}));
        const sub = await submission(C, 'o', 'Ordered paper', {participants: [seat(C, 'se', 'sectionEditor')], tasks: talks}); F.seed = {ctx: C.ctx, sub: sub.submissionId};
        const raised = () => sql(app, `select to_char(n.date_created,'HH24:MI:SS')||' '||coalesce(t.title,'') from notifications n left join edit_tasks t on t.edit_task_id=n.assoc_id and n.assoc_type=1048586 where n.user_id=(select user_id from users where username='${C.t}au') and n.level=3 order by n.notification_id`).split('\n').filter(Boolean);
        const read = async (S, name) => { const {rows, snap} = await tasks(S, name); return {order: rows.map((r) => (r.match(/Talk (\w+)/) || [r, flat(r, 40)])[1]).join(' '), snap}; };
        const au = await as(`${C.t}au`, C.ctx);
        await step('raised', async () => { try { return raised(); } catch (e) { return sql(app, `select to_char(date_created,'HH24:MI:SS')||' '||assoc_id from notifications where user_id=(select user_id from users where username='${C.t}au') and level=3 order by notification_id`).split('\n'); } });
        await step('three reads', async () => [await read(au, 'read1'), await read(au, 'read2'), await read(au, 'read3')]);
        for (const n of [1, 2, 3]) await step(`after later task ${n}`, async () => { await submission(C, `n${n}`, `Later paper ${n}`, {participants: [seat(C, 'se', 'sectionEditor')], tasks: [{title: `Talk new${n}`, creator: `${C.t}mg`, participants: [`${C.t}au`, `${C.t}se`], message: 'Words.'}]}); return read(au, `later${n}`); });
        await step('one row marked read', async () => { const {t} = await tasks(au, 'before-mark'); await t.box(t.row('Talk C').first()).check(); await t.act('Mark Read'); return read(au, 'marked'); });
    });

    // ================================================================== needs
    await part('needs', async ({F, as, step}) => {
        const C = await context([['mg', 'manager', 'Mona', 'Manager'], ['m2', 'manager', 'Milo', 'Second'], ['se', 'sectionEditor', 'Sena', 'Section'], ['au', 'author', 'Ada', 'Author'], isOPS ? ['ax', 'author', 'Otto', 'Other'] : ['ax', 'funding', 'Otto', 'Other'], ...(isOPS ? [] : [['ed', 'editor', 'Edda', 'Editor']]), ...(isOJS ? [['ge', 'guestEditor', 'Gus', 'Guest']] : [])]);
        const subs = {}; for (const [k, title] of [['a', 'Alpha'], ['o', 'Other'], ['c', 'Control'], ...(isOPS ? [] : [['e', 'Edited']]), ...(isOJS ? [['g', 'Guested']] : [])]) subs[k] = (await submission(C, k, title)).submissionId; F.seed = {ctx: C.ctx, subs};
        const mg = await as(`${C.t}mg`, C.ctx), left = async (name) => { const o = {}; for (const k of ['mg', 'm2']) { const w = await rowsOf(await as(`${C.t}${k}`, C.ctx), name); o[k] = w.rows.map((r) => r.split(' | ').pop()); o.snap = w.snap; } return o; };
        await step('0 as raised', () => left('zero'));
        const go = (key, k, role, person) => step(key, async () => strip({win: await assign(await as(`${C.t}mg`, C.ctx), subs[k], role, person, k), left: await left(k)}, C.t));
        await go('1 a Section Editor', 'a', /^(Section|Series) editor$|^Moderator$/i, 'Sena Section');
        await go('2 no editor at all', 'o', isOPS ? /^Author$/ : /Funding/i, 'Otto Other');
        if (!isOPS) await go('3 an Editor', 'e', /^((Journal|Press) )?editor$/i, 'Edda Editor');
        if (isOJS) await go('4 a Guest Editor', 'g', /^Guest editor$/i, 'Gus Guest');
        if (isOPS) await go('4 a Preprint Server Manager', 'c', /manager$/i, 'Milo Second');
        await step('5 the only editor of 1 removed', async () => {
            const S = await as(`${C.t}mg`, C.ctx), sent = (await subjects(`${C.t}mg`)).length, d = await (await panelAt(S, subs.a)).openRemove('Sena Section'); await S.snap('remove-asks'); await d.ok(); await idle(S.page); const {s} = await S.snap('removed');
            const rows = await (await panelAt(S, subs.a)).rowLines(); const {id} = await S.snap('workflow-after'); return strip({notices: s.notices, participants: rows, left: await left('removed'), newEmails: (await subjects(`${C.t}mg`)).length - sent, workflow: id, says: flat(await S.page.locator('[role=dialog]').last().innerText().catch(() => null), 500)}, C.t);
        });
        void mg;
    });

    // ================================================================== subm
    await part('subm', async ({F, as, step}) => {
        const C = await context([['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['e0', 'sectionEditor', 'Eve', 'Default'], ['ea', 'sectionEditor', 'Eli', 'Enableoff'], ['ec', 'sectionEditor', 'Eco', 'Mailoff'], ['e9', 'sectionEditor', 'Eno', 'Notondraft']]);
        await step('the boxes', async () => ({ea: await setRow(await as(`${C.t}ea`, C.ctx), C.ctx, ROW.submitted, {enable: false}, 'box'), ec: await setRow(await as(`${C.t}ec`, C.ctx), C.ctx, ROW.submitted, {noEmail: true}, 'box')}));
        const D = await W.seed(C, 's', `${C.t}au`, {title: 'Sentin paper', participants: ['e0', 'ea', 'ec'].map((k) => seat(C, k, 'sectionEditor'))}); F.seed = {ctx: C.ctx, id: D.id};
        await step('the Author submits', async () => { const S = await as(`${C.t}au`, C.ctx); S.wizard = (id, h = '') => S.url(`/submission?id=${id}${h}`); S.since = () => []; S.brief = () => []; S.dialogs = []; S.errors = []; await W.openAt(S, D.id, 'Review'); const r = await W.pressSubmit(S, 'submit'); return strip({complete: r.complete, question: r.question, snap: r.snap}, C.t); });
        await step('who is told', async () => { await drain(); await mailOf(`${C.t}mg`, /editor to be assigned|moderator to be assigned|needs/i, 10_000); const o = {}; for (const k of ['e0', 'ea', 'ec', 'e9', 'mg']) { const m = await mails(`${C.t}${k}`); o[k] = {emails: m.map((x) => x.subject), footers: m.map((x) => x.footer || x.ends), tasks: (await rowsOf(await as(`${C.t}${k}`, C.ctx), 'tasks')).rows}; } return strip(o, C.t); });
    });

    // ================================================================== review {OJS OMP}
    await part('review', async ({F, as, visitor, step}) => {
        const rv = [['d2', 'Dora', 'Double'], ['an', 'Anna', 'Anonrev'], ['op', 'Olga', 'Openrev']];
        const C = await context([['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['se', 'sectionEditor', 'Sena', 'Section'], ['ed', 'editor', 'Edda', 'Editor'], ['ro', 'sectionEditor', 'Remy', 'Recommender'], ['un', 'sectionEditor', 'Suzy', 'Unassigned'], ...rv.map(([k, g, f]) => [k, 'externalReviewer', g, f]), ['rv', 'externalReviewer', 'Rex', 'Reviewer'], ...(isOJS ? [['ge', 'guestEditor', 'Gus', 'Guest']] : [])]);
        const sub = await submission(C, 'r', 'Judged paper', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: ['d2', 'an', 'op', 'rv'].map((k) => ({username: `${C.t}${k}`, status: 'accepted'}))}], participants: [seat(C, 'se', 'sectionEditor'), seat(C, 'ed', 'editor'), seat(C, 'ro', 'sectionEditor', {recommendOnly: true}), ...(isOJS ? [seat(C, 'ge', 'guestEditor')] : [])]});
        const id = sub.submissionId, set = (k, m) => sql(app, `update review_assignments set review_method=${m} where submission_id=${id} and reviewer_id=(select user_id from users where username='${C.t}${k}')`); set('d2', 2); set('an', 1); set('op', 3);
        const round = (sub.reviewRounds && sub.reviewRounds[0] && sub.reviewRounds[0].id) || String(sql(app, `select review_round_id from review_rounds where submission_id=${id} order by round desc limit 1`)).trim(), at = {menuKey: `workflow_3_${round}`}; F.seed = {ctx: C.ctx, id, round, methods: '2 = Anonymous Reviewer/Anonymous Author, 1 = Anonymous Reviewer/Disclosed Author, 3 = Open'};
        for (const [k] of rv) await step(`${k}: a discussion of the Section Editor's, the email's link pressed`, async () => {
            const o = await discuss(await as(`${C.t}se`, C.ctx), id, `With ${k}`, `opening ${k} words`, [`${C.t}${k}`, `${C.t}ed`], {...at, snap: `with-${k}`}), m = await mailOf(`${C.t}${k}`, new RegExp(`opening ${k}`)); if (!m) return strip({...o, mail: null}, C.t);
            o.mail = foot(m); o.pressed = await land(await as(`${C.t}${k}`, C.ctx), m.work.href, `link-${k}`); return strip(o, C.t);
        });
        await step('controls: the same link pressed by the assigned Editor and by the Manager', async () => { const m = await mailOf(`${C.t}ed`, /opening op/), o = {mail: foot(m)}; for (const k of ['ed', 'mg']) o[k] = await land(await as(`${C.t}${k}`, C.ctx), m.work.href, `link-${k}`); return strip(o, C.t); });
        await step('the Author: a discussion, the link pressed', async () => { await discuss(await as(`${C.t}se`, C.ctx), id, 'With the Author', 'opening author words', [`${C.t}au`, `${C.t}ed`], {...at, snap: 'with-au'}); const m = await mailOf(`${C.t}au`, /opening author/); return strip({mail: foot(m), pressed: await land(await as(`${C.t}au`, C.ctx), m.work.href, 'link-au')}, C.t); });
        await step('a request changed in its "Edit" window', async () => {
            const S = await as(`${C.t}ed`, C.ctx), p = S.page; await p.goto('about:blank'); await p.goto(S.url(`/dashboard/editorial?workflowSubmissionId=${id}&workflowMenuKey=${at.menuKey}`)); await idle(p);
            const row = p.getByRole('table', {name: 'Reviewers'}).getByRole('row').filter({hasText: 'Olga Openrev'}); await row.waitFor({timeout: T}); await row.getByRole('button', {name: 'More Actions'}).click(); await p.getByRole('menuitem', {name: 'Edit', exact: true}).click();
            const d = p.getByRole('dialog').filter({has: p.locator('form#editReviewForm')}).last(), f = d.locator('form#editReviewForm'); await f.locator('input[name="reviewMethod"]').first().waitFor({timeout: T}); await idle(p); await f.locator('input[name="reviewMethod"]:not(:checked)').first().check(); await S.snap('edit-request');
            await d.getByRole('button', {name: 'OK', exact: true}).click(); await f.waitFor({state: 'hidden', timeout: T}); await idle(p); await drain(); const m = await mailOf(`${C.t}op`, /assignment/i, 15_000), o = {mail: foot(m)};
            if (m && m.link) { const v = await SW3.visitUnsubscribe((await visitor()).page, m.link, 'review-changed-link'); o.link = {status: v.status, h1: v.h1}; } o.all = await subjects(`${C.t}op`); return strip(o, C.t);
        });
        await step('a review sent', async () => {
            const S = await as(`${C.t}rv`, C.ctx), w = new ReviewWizardPage(S.page, C.ctx); await w.goto(id); await w.accept(); await w.continueToStep3(); await w.typeComments('A comment of the check.'); if (await w.recommendationSelect.count()) await w.chooseRecommendation('Accept Submission'); await S.snap('filled'); await w.submitReview(); await w.expectCompleted(); await S.snap('sent'); await drain();
            await mailOf(`${C.t}se`, /^Review complete/); const o = {}; for (const k of ['ed', 'se', 'ro', ...(isOJS ? ['ge'] : []), 'mg', 'un', 'au']) o[k] = (await mails(`${C.t}${k}`)).filter((m) => /^Review complete/.test(m.subject)).map((m) => `${m.subject} ‖ ${m.footer}`); return strip(o, C.t);
        });
        await step('participants', async () => strip(await (await panelAt(await as(`${C.t}mg`, C.ctx), id, at.menuKey)).rowLines(), C.t));
    }, !isOPS);

    // ================================================================== count {OJS}
    await part('count', async ({F, as, step}) => {
        const C = await context([['sm', 'subscriptionManager', 'Sam', 'Subscriber'], ['s2', ['subscriptionManager', 'author'], 'Sue', 'Both'], ['ce', 'copyeditor', 'Cora', 'Copy'], ['se', 'sectionEditor', 'Sena', 'Section'], ['mg', 'manager', 'Mona', 'Manager']]), b = tag('u05i1228');
        await app.api.createContext({tag: b, ...section, users: ['sm', 's2', 'ce', 'se'].map((k) => ({username: `${C.t}${k}`, roles: ['author']})).concat([{username: `${C.t}mg`, roles: ['manager']}])});
        for (const k of ['sm', 's2', 'ce', 'se']) await app.api.createSubmission({tag: `${b}${k}`, context: b, submitter: `${C.t}${k}`, title: `Paper of ${k}`, submitted: true, tasks: [{title: `Talk ${k}`, creator: `${C.t}mg`, participants: [`${C.t}${k}`, `${C.t}mg`], message: 'Words.'}]});
        F.seed = {A: C.ctx, B: b, note: 'in A each holds the role named; in B each is an Author with one unread discussion task'};
        for (const k of ['sm', 's2', 'ce', 'se']) await step(k, async () => {
            const S = await as(`${C.t}${k}`, C.ctx), p = S.page, h = new ReaderHeader(p), o = {}, name = async () => flat(await h.nameLink().first().innerText(), 80); await p.setViewportSize({width: 1280, height: 900});
            await p.goto(S.url('/user/profile')); await idle(p); o.bell = flat(await new TasksPanel(p).bell().innerText(), 30);
            for (const [j, x] of [['A', C.ctx], ['B', b]]) { await p.goto(app.url(`/index.php/${x}`)); await idle(p); await h.open(); o[`${j}, 1280 px`] = {name: await name(), entries: await h.entryTexts(), snap: (await S.snap(`home-${j}`)).id}; }
            await p.setViewportSize({width: 800, height: 900}); await h.gotoNarrowAndOpenMenu(app.url(`/index.php/${C.ctx}`)); o['A, 800 px'] = {name: await name(), entries: await h.narrowEntryTexts(), snap: (await S.snap('home-A-800')).id}; await p.setViewportSize({width: 1280, height: 900});
            await p.goto(app.url(`/index.php/${C.ctx}`)); await idle(p); await h.open(); await h.entry('Dashboard').click(); await p.waitForLoadState('domcontentloaded'); await idle(p); o['"Dashboard" in A opens'] = {url: rel(p.url()), title: await p.title(), snap: (await S.snap('dashboard')).id}; return strip(o, C.t);
        });
    }, isOJS);
    note(`i1228.js ran ${PARTS.join(',')} on ${A} (${process.env.PROBE_RUN || '-'})`);
});
