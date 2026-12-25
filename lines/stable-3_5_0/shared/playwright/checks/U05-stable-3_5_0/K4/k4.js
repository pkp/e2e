// U05 on stable-3_5_0, claim check K4 (2026-12-24): the notification emails' footer, their links, the Unsubscribe page.
// Spec: lines/stable-3_5_0/docs/specs/U05-notifications-center-and-email-preferences.md, Actors "Open the Unsubscribe page", Fields "The
// Unsubscribe page", Rules 7 and 8, Side effects "Unsubscribing", Settings "The API secret", register A2 A5 A6 A7 A9 A16, notes td3, td14
// (footer and link), td18, td19. Records; asserts nothing.
//
// Run per app, one or a few PARTs per call, everything twice (PROBE_RUN=s1, then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U05-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=foot bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U05-stable-3_5_0/K4/k4.js        (omp, ops; s2)
// PART (comma list; default all):
//   foot      7a, 7c, td18, A16: a first message, a reply, "Notify", "Assign", the wizard's comments, on submissions with one and two authors:
//             last lines, links, headers, the parts of the email; the footer's links pressed by four kinds of person; Mailpit's "Text" tab
//   anon      7a {OJS OMP}: one discussion with each kind of reviewer (both rounds, a cancelled request); the email of a changed request
//   events    7a, 7b, td14, A7, A16: announcement, {OJS} issue, statistics, new version, {OJS OMP} review, {OPS} posted: footer, link, the
//             task deleted and the link opened again
//   page      Fields, 8a to 8e, A2: the page signed out and as five kinds of person, the broken links, what "Unsubscribe" saves, the
//             result pages, the stale page four ways, "user profile"; the person's tab in a second journal
//   dead      7b, 8a, td19, A7: links before and after replies, an edit, a deletion, "Delete" and "Mark Read" in the Tasks window, leaving
//   closed    the link of a journal whose site asks visitors to sign in
//   collide   7b: a submission deleted whose discussion's number is another submission's number: that other's tasks and links (the number is
//             set by SQL on this part's own rows; a real site reaches it by counting)
// ../K2/lib.js and ../../U21-stable-3_5_0/K4/lib.js hold the helpers; no other script or file is read. Every part seeds its own scratch
// contexts (tag prefix u05v5k4). A9 with the statistics email off is K2's part `stats`. Outputs: .reports/U05-stable-3_5_0/ccK4/facts-<part>-<run>-<app>.json
// and <part>-<person>-<nn>-<name>-<run>-<app>. Run on demand, never in CI.
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, serverLog} = require('../../../probe');
const {helpers, ROW, T, sleep, flat, rel, email, linePage, LINE_ROOT} = require('../K2/lib.js');

const ALL = ['foot', 'anon', 'events', 'page', 'dead', 'closed', 'collide'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

forEachApp(async (app) => {
    const H = helpers(app), {K} = H;
    const {isOJS, isOMP, isOPS, user} = K;
    const {ParticipantsPanel} = linePage('StageParticipantsPages.js');
    const {DiscussionList} = linePage('TasksDiscussionsPages.js');
    const {TasksPanel} = linePage('NotificationsPages.js');
    const log = (...a) => console.log(`[k4 ${process.env.PROBE_RUN} ${app.name}]`, ...a);
    const SE = {ojs: 'Section editor', omp: 'Series editor', ops: 'Moderator'}[app.name];
    const STAGE1 = isOPS ? 'workflow_5' : 'workflow_1', LIST1 = isOPS ? 'Discussions' : 'Pre-Review Discussions';
    const strip = (o, t) => JSON.parse(JSON.stringify(o === undefined ? null : o).split(t).join('{t}').replace(/validate=[\w.-]{20,}/g, 'validate={code}'));
    const people = (list) => (t) => list.map(([k, role, given, family, more = {}]) => user(t, k, [].concat(role), given, family, more));
    const section = isOMP ? {} : {sections: [{abbrev: isOPS ? 'PRE' : 'ART', title: isOPS ? 'Preprints' : 'Articles', ...(isOPS ? {path: 'preprints', wordCount: 0} : {})}]};
    async function context(users, extra = {}) {
        const t = tag('u05v5k4');
        const C = await app.api.createContext({tag: t, users: users(t), ...section, ...extra});
        return {t, ctx: C.path || t, id: C.contextId};
    }

    async function part(name, fn, when = true) {
        if (!PARTS.includes(name) || !when) return;
        const F = {}, open = new Map(), t0 = Date.now(), errors = [], dialogs = [];
        const as = async (u, ctx) => {
            if (!open.has(u)) open.set(u, await K.session(u, ctx, `${name}-${u.startsWith(ctx) ? u.slice(ctx.length) : u.replace(/^u05v5k4\w*(?=\w\w$)/, '')}`));
            const S = open.get(u); S.ctx = ctx; S.url = (p) => app.url(`/index.php/${ctx}${p}`); return S;
        };
        // a browser nobody is signed in to, with the same snapshots
        const visitor = async (label = 'out') => {
            if (open.has(label)) return open.get(label);
            const {page, close} = await launch(app), S = {page, close, dialogs: [], errors: [], n: 0};
            page.on('response', (r) => { if (r.status() >= 500) S.errors.push({status: r.status(), url: rel(r.url())}); });
            page.on('pageerror', (e) => S.errors.push({script: flat(e.message, 300), url: rel(page.url())}));
            page.on('dialog', async (d) => { S.dialogs.push({type: d.type(), message: flat(d.message(), 300)}); await (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); });
            S.snap = async (n, facts) => {
                let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), text: {}}; }
                if (facts) s.facts = facts;
                const id = `${name}-${label}-${String(++S.n).padStart(2, '0')}-${n}`; record(id, s); await shot(page, id).catch(() => {}); return {id, s};
            };
            open.set(label, S); return S;
        };
        const done = async (u) => { const S = open.get(u); if (!S) return; open.delete(u); errors.push(...S.errors.map((d) => ({u, ...d}))); dialogs.push(...S.dialogs.map((d) => ({u, ...d}))); await S.close().catch(() => {}); };
        const step = async (key, f) => {
            const s0 = Date.now();
            try { F[key] = await f(); } catch (e) {
                F[key] = {ERROR: flat(e.stack || e.message, 900)}; log(`${name}.${key} ERROR ${flat(e.message, 300)}`);
                for (const S of open.values()) await S.snap(`ERROR-${key.slice(0, 30).replace(/\W+/g, '-')}`).catch(() => {});
            }
            record(`facts-${name}`, F); log(`${name}.${key} ${Math.round((Date.now() - s0) / 1000)} s`);
        };
        try { await fn({F, as, visitor, done, step}); } catch (e) { F.ERROR = flat(e.stack || e.message, 900); log(`${name} ERROR ${flat(e.message, 400)}`); }
        for (const u of [...open.keys()]) await done(u);
        F.browserDialogs = dialogs; F.crashes = errors;
        record(`facts-${name}`, F);
        note(`k4.js ran part ${name} on ${app.name} (${process.env.PROBE_RUN}), ${Math.round((Date.now() - t0) / 1000)} s`);
    }

    // ---------------------------------------------------------------- mail, one address exactly
    async function mails(u) {
        const to = email(u), out = [];
        const res = await (await fetch(`${app.mail.url}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}&limit=100`)).json();
        for (const m of (res.messages || []).filter((x) => (x.To || []).some((y) => y.Address === to)).sort((a, b) => a.Created.localeCompare(b.Created))) {
            const full = await app.mail.fullMessage(m.ID), html = full.HTML || '', text = full.Text || '';
            const h = await (await fetch(`${app.mail.url}/api/v1/message/${m.ID}/headers`)).json().catch(() => ({}));
            const raw = await (await fetch(`${app.mail.url}/api/v1/message/${m.ID}/raw`)).text();
            const links = [...html.matchAll(/<a\b[^>]*href=(["'])([^"']+)\1[^>]*>([\s\S]*?)<\/a>/gi)].map((x) => ({text: x[3].replace(/<[^>]+>/g, ''), href: x[2].replace(/&amp;/g, '&'), at: x.index}));
            const dash = html.lastIndexOf('—'), un = links.filter((l) => /^unsubscribe$/i.test(l.text.trim())).pop();
            out.push({id: m.ID, subject: m.Subject, from: `${m.From.Name} <${m.From.Address}>`, text, html, links, link: un ? H.here(un.href) : null,
                footer: text.includes('—') ? flat(text.slice(text.lastIndexOf('—')), 900) : null, dashAlone: /(^|\n)—[ \t]*\r?(\n|$)/.test(text), htmlFooter: dash >= 0 ? flat(html.slice(Math.max(0, dash - 12)).replace(/href="[^"]*"/g, 'href'), 500) : null,
                footerLinks: links.filter((l) => dash >= 0 && l.at > dash).map((l) => ({text: l.text, href: rel(l.href)})), ends: flat(text.slice(-260), 260),
                headers: {post: (h['List-Unsubscribe-Post'] || [null])[0], sameAddress: un && h['List-Unsubscribe'] ? h['List-Unsubscribe'][0] === `<${un.href}>` : null, present: !!h['List-Unsubscribe']},
                parts: [...raw.matchAll(/^Content-Type: ([^;\r\n]+)/gim)].map((x) => x[1])});
        }
        return out;
    }
    const foot = (m) => (m ? {subject: m.subject, footer: m.footer, dashAlone: m.dashAlone, htmlFooter: m.htmlFooter, links: m.footerLinks, headers: m.headers, parts: m.parts, ends: m.footer ? undefined : m.ends} : null);
    const mailOf = async (u, re, ms = 30_000) => { for (const t0 = Date.now(); ; await sleep(600)) { const m = (await mails(u)).filter((x) => re.test(`${x.subject}\n${x.text}`)).pop(); if (m || Date.now() - t0 > ms) return m || null; } };

    // ---------------------------------------------------------------- the Unsubscribe page
    const readPage = (p) => p.evaluate(() => {
        const f = (e) => (e ? (e.innerText === undefined ? e.textContent : e.innerText).replace(/\s+/g, ' ').trim() : null);
        const root = document.querySelector('.page_unsubscribe_notifications');
        return {title: document.title, h1: f(document.querySelector('h1')), sentences: root ? [...root.querySelectorAll('p')].map(f).filter(Boolean) : null,
            boxes: root ? [...root.querySelectorAll('input[type=checkbox]')].map((i) => `${i.checked ? '[x]' : '[ ]'} ${f(document.querySelector(`label[for="${i.id}"]`) || i.closest('label'))}`) : null,
            groupHeads: root ? [...root.querySelectorAll('h2,h3,h4,legend')].map(f) : null, links: root ? [...root.querySelectorAll('a')].map((a) => `${f(a)} → ${(a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')}`) : null,
            buttons: root ? [...root.querySelectorAll('button')].map(f) : null, siteHeader: !!document.querySelector('header'), signedInAs: f(document.querySelector('#navigationUserWrapper [data-toggle], #navigationUserWrapper .profile > a, #navigationUser > li > a')), whole: root ? undefined : f(document.body).slice(0, 300)};
    });
    async function visit(S, link, name, {full = false} = {}) {
        const p = S.page; await p.goto('about:blank');
        const r = await p.goto(link); await idle(p).catch(() => {});
        const d = await readPage(p), {id} = await S.snap(name);
        const o = {status: r.status(), url: rel(p.url()), ...d, snap: id};
        return full ? o : {status: o.status, h1: o.h1, sentence: o.sentences && o.sentences[0], boxes: o.boxes && `${o.boxes.filter((b) => b.startsWith('[x]')).length} of ${o.boxes.length} ticked`, signedInAs: o.signedInAs, siteHeader: o.siteHeader, whole: o.whole, ...(o.h1 && o.h1.startsWith('404') ? {} : {url: o.url}), snap: id};
    }
    const boxOf = (p, re) => p.locator('#unsubscribeNotificationForm label').filter({hasText: re}).locator('input[type=checkbox]');
    async function press(S, name) {
        const p = S.page, posted = p.waitForResponse((r) => r.request().method() === 'POST' && /notification\/unsubscribe/.test(r.url()), {timeout: T});
        await p.locator('#unsubscribeNotificationForm').getByRole('button', {name: 'Unsubscribe', exact: true}).click();
        const r = await posted; await p.waitForLoadState('domcontentloaded'); await idle(p).catch(() => {});
        const {id} = await S.snap(name); return {post: r.status(), url: rel(p.url()), ...(await readPage(p)), snap: id};
    }
    // "user profile" pressed; signed in on the Login page when it asks
    async function profile(S, name, who) {
        const p = S.page, o = {}; await p.locator('.page_unsubscribe_notifications').getByRole('link', {name: 'user profile', exact: true}).click(); await p.waitForLoadState('domcontentloaded'); await idle(p).catch(() => {});
        o.first = {url: rel(p.url()), h1: flat(await p.locator('h1').first().innerText().catch(() => null), 80)}; await S.snap(`${name}-first`);
        if (who && (await p.locator('input#password').count())) {
            await p.locator('input#username').fill(who); await p.locator('input#password').evaluate((e) => e.removeAttribute('maxlength')); await p.locator('input#password').fill(`${who}${who}`);
            await Promise.all([p.waitForNavigation({timeout: T}), p.locator('form').filter({has: p.locator('input#username')}).locator('button[type=submit]').first().click()]); await idle(p).catch(() => {}); o.signedIn = true;
        }
        await p.locator('#profileTabs').waitFor({timeout: T}).catch(() => {}); await sleep(400);
        o.lands = {url: rel(p.url()), tab: await p.locator('#profileTabs > ul > li.ui-tabs-active').innerText().then((x) => flat(x)).catch(() => null), username: await p.locator('#profileTabs').innerText().then((x) => (x.match(/Username\s*(\S+)/) || [])[1]).catch(() => null), snap: (await S.snap(`${name}-lands`)).id};
        return o;
    }

    // ---------------------------------------------------------------- discussions, tasks, the workflow
    async function listOf(S, sub, menuKey = STAGE1, heading = LIST1, author = false) { const l = new DiscussionList(S.page, S.ctx, {heading}); await S.page.goto('about:blank'); if (author) await l.gotoAuthor(sub, isOPS ? 'publication_discussions' : menuKey); else await l.gotoEditorial(sub, menuKey); return l; }
    async function add(S, sub, subject, message, tick, {menuKey, heading, snap} = {}) {
        const l = await listOf(S, sub, menuKey, heading), f = await l.openAdd(), o = {offered: await f.participantLabels().evaluateAll((ls) => ls.map((x) => x.textContent.replace(/\s+/g, ' ').trim()))};
        await f.subject().fill(subject); await f.message.type(message); await f.tick(...tick); if (snap) await S.snap(`${snap}-form`); await f.okExpectSaved(); return o;
    }
    async function reply(S, sub, subject, message, opt = {}) { const l = await listOf(S, sub, opt.menuKey, opt.heading, opt.author), w = await l.openDiscussion(subject), f = await w.addMessage(); await f.message.type(message); await f.okExpectSaved(); }
    async function panelAt(S, sub, menuKey = STAGE1) { const p = new ParticipantsPanel(S.page, S.ctx); await S.page.goto('about:blank'); await p.goto(sub, {menuKey}); await idle(S.page); return p; }
    async function tasksWindow(S) { const p = S.page, t = new TasksPanel(p); await p.goto('about:blank'); await p.goto(S.url('/user/profile')); await t.bell().waitFor({timeout: T}); await idle(p); await t.open(); await idle(p); await sleep(300); return t; }
    const says = (t) => t.rows().evaluateAll((trs) => trs.map((tr) => { const f = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : ''); return `${f(tr.querySelector('.message') || tr)} | ${f(tr.querySelector('.submission'))}`; }));
    async function act(S, re, action, name) {
        const t = await tasksWindow(S), before = await says(t), row = t.rows().filter({hasText: re}).first();
        await t.box(row).check(); await t.act(action); await sleep(400); const after = await says(t), {id} = await S.snap(name); await t.close().catch(() => {}); return {action, before, after, snap: id};
    }
    async function flow(S, id) {
        const p = S.page; await p.goto('about:blank'); await p.goto(S.url(`/dashboard/editorial?workflowSubmissionId=${id}`));
        await p.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T}); await p.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'), d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: T}); await idle(p); await sleep(600);
    }
    const region = (p, n) => p.locator(`[data-cy="workflow-${n}"]`);
    async function entry(S, id, label) { await flow(S, id); await S.page.locator('[role="dialog"] nav a:visible').filter({hasText: new RegExp(`^\\s*${esc(label)}\\s*$`)}).last().click(); await idle(S.page); await sleep(1000); await idle(S.page); }
    async function newVersion(S, id, name) {
        const p = S.page; await entry(S, id, 'Title & Abstract'); await region(p, 'controls-right').getByRole('button', {name: 'Create New Version', exact: true}).click(); await sleep(900);
        await p.locator('[data-cy="dialog"]').last().getByRole('button', {name: 'Yes', exact: true}).click(); await idle(p); await sleep(2500); await idle(p); const {id: snap} = await S.snap(`${name}-created`); return {left: flat(await region(p, 'controls-left').innerText().catch(() => null), 120), snap};
    }
    async function post(S, id, name) { // {OPS}
        const p = S.page; await entry(S, id, 'Title & Abstract'); await region(p, 'controls-right').getByRole('button', {name: 'Post', exact: true}).click(); await idle(p); await sleep(1300);
        await p.locator('.pkpWorkflow__publishModal').last().locator('.pkpFormPage__footer button').last().click(); await idle(p); await sleep(2200); await idle(p); return (await S.snap(`${name}-posted`)).id;
    }
    // an address from an email, opened by a person: where it lands and what the page says
    async function land(S, href, name) {
        const p = S.page; await p.goto('about:blank'); const r = await p.goto(H.here(href)); await idle(p).catch(() => {}); await sleep(1500); await idle(p).catch(() => {});
        const {s, id} = await S.snap(name); return {status: r.status(), url: rel(p.url()), title: await p.title(), top: flat(await p.locator('[data-cy="sidemodal-header"]').first().innerText({timeout: 1500}).catch(() => null), 160), h1: flat(await p.locator('h1').first().innerText({timeout: 1500}).catch(() => null), 120), main: flat(s.text.main, 260), snap: id};
    }
    const secondContributor = (pub, address) => { // no key seeds one on this version
        const lines = (q) => String(sql(app, q)).split('\n').filter(Boolean), first = lines(`select author_id from authors where publication_id=${pub} order by seq, author_id`)[0];
        const id = lines(`insert into authors (email, include_in_browse, publication_id, seq, user_group_id) select '${address}', 1, publication_id, 1, user_group_id from authors where author_id=${first} returning author_id`)[0];
        sql(app, `insert into author_settings (author_id, locale, setting_name, setting_value) select ${id}, locale, setting_name, case when setting_name='givenName' then 'Second' when setting_name='familyName' then 'Coauthor' else setting_value end from author_settings where author_id=${first}`);
    };
    const submission = (C, k, title, more = {}) => app.api.createSubmission({tag: `${C.t}${k}`, context: C.ctx, submitter: `${C.t}au`, title: `${title} ${C.t}`, submitted: true, ...more});
    const seat = (C, k, role) => ({username: `${C.t}${k}`, role});

    // ================================================================== foot
    await part('foot', async ({F, as, visitor, step}) => {
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['se', 'sectionEditor', 'Sena', 'Section'], ['q1', 'sectionEditor', 'Quin', 'Assignone'], ['q2', 'sectionEditor', 'Quentin', 'Assigntwo']]));
        const s1 = await submission(C, 'a', 'Solo', {participants: [seat(C, 'se', 'sectionEditor')]}), s2 = await submission(C, 'b', 'Duet', {participants: [seat(C, 'se', 'sectionEditor')]});
        secondContributor(s2.publicationId, `${C.t}x2@mail.test`);
        const ids = {one: s1.submissionId, two: s2.submissionId}; F.seed = {ctx: C.ctx, ids};
        const mg = await as(`${C.t}mg`, C.ctx), se = await as(`${C.t}se`, C.ctx), keep = {};
        for (const [n, id, q, qn] of [['one', ids.one, 'q1', 'Quin Assignone'], ['two', ids.two, 'q2', 'Quentin Assigntwo']]) {
            await step(`${n} author(s): a first message`, async () => {
                await add(mg, id, `Talk ${n}`, `opening ${n}`, ['Ada Author', 'Sena Section'], {snap: `first-${n}`}); const m = await mailOf(`${C.t}au`, new RegExp(`opening ${n}`)); keep[n] = m;
                await flow(mg, id); return strip({number: id, workflowTop: flat(await mg.page.locator('[data-cy="sidemodal-header"]').first().innerText(), 200), snap: (await mg.snap(`workflow-${n}`)).id, author: foot(m), editor: foot(await mailOf(`${C.t}se`, new RegExp(`opening ${n}`)))}, C.t);
            });
            await step(`${n} author(s): a reply`, async () => { await reply(se, id, `Talk ${n}`, `answer ${n}`); return strip(foot(await mailOf(`${C.t}au`, new RegExp(`answer ${n}`))), C.t); });
            await step(`${n} author(s): "Notify"`, async () => { const w = await (await panelAt(mg, id)).openNotify('Ada Author'); await w.typeMessage(`notify ${n}`); await mg.snap(`notify-${n}`); await w.send(); return strip(foot(await mailOf(`${C.t}au`, new RegExp(`notify ${n}`))), C.t); });
            await step(`${n} author(s): "Assign"`, async () => {
                const w = await (await panelAt(mg, id)).openAssign(); await w.chooseRole(SE); await w.search(qn); await w.choosePerson(qn); await w.typeMessage(`assign ${n}`); await mg.snap(`assign-${n}`); await w.ok();
                return strip(foot(await mailOf(`${C.t}${q}`, new RegExp(`assign ${n}`))), C.t);
            });
        }
        await step('the wizard\'s comments', async () => {
            const D = await K.seed(C, 'w', `${C.t}au`, {title: `Wizard ${C.t}`, ...(isOMP ? {} : {section: isOPS ? 'PRE' : 'ART'}), participants: [seat(C, 'se', 'sectionEditor')]});
            const S = await as(`${C.t}au`, C.ctx), p = S.page; await K.openAt(S, D.id, K.ED); await sleep(1500); await K.typeRich(p, K.COMMENTS, 'wizardcomment words'); const held = flat(await K.richValue(p, K.COMMENTS)); await sleep(800);
            await K.toReview2(p, 'Review'); const r = await K.pressSubmit(S, 'wizard');
            const o = {held, complete: r.complete}; for (const k of ['se', 'au']) o[k] = foot(await mailOf(`${C.t}${k}`, /wizardcomment/, 15_000)); o.needsEditor = foot(await mailOf(`${C.t}mg`, /to be assigned/, 8000)); return strip(o, C.t);
        });
        await step('"#{number} {authors}" pressed', async () => { const o = {}, l = keep.two.footerLinks[0]; o.link = l; for (const k of ['mg', 'se', 'au']) o[k] = await land(await as(`${C.t}${k}`, C.ctx), l.href, `sublink-${k}`); o.out = await land(await visitor(), l.href, 'sublink'); return strip(o, C.t); });
        await step('the journal\'s name pressed', async () => { const l = keep.two.footerLinks[keep.two.footerLinks.length - 1]; return strip({link: l, lands: await land(await visitor(), l.href, 'namelink')}, C.t); });
        await step('Mailpit, "Text" and "Headers"', async () => {
            const S = await visitor(), p = S.page, o = {}; await p.goto(`${app.mail.url}/view/${keep.two.id}`); await sleep(2500); o.top = flat(await p.locator('body').innerText(), 500); await S.snap('mailpit-html');
            for (const n of ['Text', 'Headers']) { const b = p.getByRole('tab', {name: n, exact: true}); if (await b.count()) { await b.first().click(); await sleep(800); const {id} = await S.snap(`mailpit-${n}`); const x = await p.locator('.tab-pane.active, .tab-pane.show').first().innerText().catch(() => ''); o[n] = n === 'Text' ? x.slice(-900) : flat((x.match(/List-Unsubscribe[\s\S]{0,300}/) || [])[0], 300); o[`${n}Snap`] = id; } }
            o.unsubscribeControls = await p.getByRole('button', {name: /unsubscribe/i}).count() + await p.getByRole('link', {name: /^unsubscribe$/i}).count(); return strip(o, C.t);
        });
    });

    // ================================================================== anon {OJS OMP}
    await part('anon', async ({F, as, step}) => {
        const rv = [['d1', 'Dora', 'Doubleone'], ['d2', 'Dirk', 'Doubletwo'], ['an', 'Anna', 'Anonrev'], ['op', 'Olga', 'Openrev'], ['cx', 'Carl', 'Cancelled'], ['mx', 'Max', 'Mixedrev']];
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['se', 'sectionEditor', 'Sena', 'Section'], ['e2', 'sectionEditor', 'Emil', 'Second'], ...rv.map(([k, g, f]) => [k, 'externalReviewer', g, f])]));
        const acc = (...ks) => ({reviewers: ks.map((k) => ({username: `${C.t}${k}`, status: 'accepted'}))});
        const sub = await submission(C, 'r', 'Blind', {decisions: ['sendExternalReview'], reviewRounds: [acc('d1', 'mx'), acc('d2', 'an', 'op', 'cx', 'mx')], participants: [seat(C, 'se', 'sectionEditor'), seat(C, 'e2', 'sectionEditor')]});
        secondContributor(sub.publicationId, `${C.t}x2@mail.test`);
        const set = (k, round, what) => sql(app, `update review_assignments set ${what} where submission_id=${sub.submissionId} and round=${round} and reviewer_id=(select user_id from users where username='${C.t}${k}')`);
        set('an', 2, 'review_method=1'); set('op', 2, 'review_method=3'); set('mx', 2, 'review_method=3'); set('cx', 2, 'cancelled=1, date_cancelled=now()');
        F.seed = {ctx: C.ctx, id: sub.submissionId, rows: String(sql(app, `select u.username, r.round, r.review_method, r.cancelled from review_assignments r join users u on u.user_id=r.reviewer_id where r.submission_id=${sub.submissionId} order by 2,1`)).split(C.t).join('{t}').split('\n'), methods: '2 = Anonymous Reviewer/Anonymous Author, 1 = Anonymous Reviewer/Disclosed Author, 3 = Open'};
        const se = await as(`${C.t}se`, C.ctx), at = (n) => ({menuKey: `workflow_3_${sub.reviewRounds[n].id}`, heading: 'Review Discussions'});
        const row = (m) => (m ? {footer: m.footer, link: (m.footerLinks[0] || {}).text, namesAuthor: /Author|Coauthor/.test(m.text.replace(/https?:\S+/g, '')), dashAlone: m.dashAlone} : null);
        for (const [k, g, f] of rv) await step(`${k}, opened by an editor, a second editor in it`, async () => {
            const o = await add(se, sub.submissionId, `With ${k}`, `opening ${k}`, ['Emil Second', `${g} ${f}`], {...at(1), snap: `with-${k}`}); o.reviewer = row(await mailOf(`${C.t}${k}`, new RegExp(`opening ${k}`))); o.secondEditor = row(await mailOf(`${C.t}e2`, new RegExp(`opening ${k}`), 8000)); return strip(o, C.t);
        });
        for (const k of ['d2', 'op']) await step(`${k}, the second editor replies`, async () => { await reply(await as(`${C.t}e2`, C.ctx), sub.submissionId, `With ${k}`, `answer ${k}`, at(1)); return strip({reviewer: row(await mailOf(`${C.t}${k}`, new RegExp(`answer ${k}`))), firstEditor: row(await mailOf(`${C.t}se`, new RegExp(`answer ${k}`), 8000))}, C.t); });
        await step('"#{number} {authors}" pressed by two reviewers', async () => { const o = {}; for (const k of ['d2', 'op']) { const m = await mailOf(`${C.t}${k}`, new RegExp(`opening ${k}`)); o[k] = await land(await as(`${C.t}${k}`, C.ctx), m.footerLinks[0].href, 'sublink'); } return strip(o, C.t); });
        await step('a request changed in its "Edit" window', async () => {
            const {waitForLegacyFormSettled} = require('../../../support/legacy.js'), p = se.page; await flow(se, sub.submissionId);
            await p.getByRole('table', {name: 'Reviewers'}).getByRole('row').filter({hasText: 'Olga Openrev'}).getByRole('button', {name: 'More Actions'}).click(); await sleep(500); await p.getByRole('menuitem', {name: 'Edit', exact: true}).click();
            const d = p.locator('[role="dialog"]').filter({has: p.locator('form#editReviewForm')}).last(), f = d.locator('form#editReviewForm'); await f.waitFor({timeout: T}); await waitForLegacyFormSettled(p, d); await f.locator('input[name="reviewMethod"]:not(:checked)').first().check(); await waitForLegacyFormSettled(p, d); await se.snap('edit-request');
            await f.getByRole('button', {name: 'OK', exact: true}).click(); await f.waitFor({state: 'hidden', timeout: T}); await idle(p); const m = await mailOf(`${C.t}op`, /assignment/i); return strip(foot(m), C.t);
        });
    }, !isOPS);

    // ================================================================== events
    await part('events', async ({F, as, visitor, step}) => {
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['se', 'sectionEditor', 'Sena', 'Section'], ...(isOPS ? [] : [['rv', 'externalReviewer', 'Rex', 'Reviewer']])]), {enableAnnouncements: true});
        const now = new Date(), mid = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15)).toISOString().slice(0, 10), part1 = {participants: [seat(C, 'se', 'sectionEditor')]};
        const pub = isOPS ? await submission(C, 'p', 'Papa', part1) : await submission(C, 'p', 'Papa', {...part1, published: true}); secondContributor(pub.publicationId, `${C.t}x2@mail.test`);
        const rev = isOPS ? null : await submission(C, 'r', 'Romeo', {...part1, decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: `${C.t}rv`, status: 'accepted'}]}]});
        await submission(C, 's', 'Sierra', {dateSubmitted: mid}); F.seed = {ctx: C.ctx, pub: pub.submissionId, rev: rev && rev.submissionId};
        const mg = await as(`${C.t}mg`, C.ctx), keep = {}, see = async (n, u, re) => { const m = await mailOf(`${C.t}${u}`, re); keep[n] = {u, m}; return strip({to: u, ...foot(m)}, C.t); };
        await step('announcement', async () => { await H.announce(mg, `Loud ${C.t}`, true, 'ann'); await H.drain(); return see('announcement', 'au', /Loud/); });
        if (isOJS) await step('issue', async () => { const {createIssue} = require(path.join(LINE_ROOT, 'apps/ojs/playwright/pages/PublicationMetadataPages.js')); await createIssue(mg.page, C.ctx, {volume: '7', number: '3', year: '2026', title: `Issue ${C.t}`}); await H.publishIssue(mg, 'Vol. 7 No. 3 (2026)', true, 'issue'); await H.drain(); return see('issue', 'au', /^Just published/); });
        await step('statistics', async () => { const r = await app.api.runTask({task: 'statisticsReport', context: C.ctx}).catch((e) => ({error: flat(e.message, 200)})); await H.drain(); return {run: r.error || 'ran', ...(await see('statistics', 'mg', /activity for/))}; });
        if (isOPS) await step('posted', async () => { await post(mg, pub.submissionId, 'one'); await H.drain(); const m = await mailOf(`${C.t}au`, /Posted/i, 15_000); return strip({...foot(m), all: (await mails(`${C.t}au`)).map((x) => x.subject), pressedByAuthor: m && m.links[0] ? {links: m.links.map((l) => `${l.text} → ${rel(l.href)}`), first: await land(await as(`${C.t}au`, C.ctx), (m.links.find((l) => /workflowSubmissionId|dashboard/.test(l.href)) || m.links[0]).href, 'posted-link')} : null}, C.t); });
        await step('new version', async () => { const made = await newVersion(mg, pub.submissionId, 'v2'); return {made, author: await see('version', 'au', /new version/i), editor: await see('versionEditor', 'se', /new version/i)}; });
        await step('new version, its other links pressed by the Author', async () => { const m = keep.version.m, l = m.links.filter((x) => /workflowSubmissionId/.test(x.href)); return strip({links: m.links.map((x) => `${x.text} → ${rel(x.href)}`), au: l[0] && await land(await as(`${C.t}au`, C.ctx), l[0].href, 'version-link')}, C.t); });
        if (!isOPS) await step('review complete', async () => {
            const S = await as(`${C.t}rv`, C.ctx), p = S.page, {ReviewWizardPage} = linePage('ReviewerPages.js'), w = new ReviewWizardPage(p, C.ctx); await w.goto(rev.submissionId); await w.accept(); await w.continueToStep3Button.click(); await idle(p); await sleep(800); await w.typeComments('A comment of the K4 check.');
            const rec = p.locator('select[name="recommendation"], select#reviewerRecommendationId').first(); if (await rec.count()) await rec.selectOption({label: 'Accept Submission'}); await w.submitReview(); await idle(p).catch(() => {}); await w.completedHeading.waitFor({timeout: T}); await H.drain(); return see('review', 'se', /^Review complete/);
        });
        const openAll = async (n) => { const o = {}, S = await visitor(); for (const [k, {u, m}] of Object.entries(keep)) o[`${k} (${u})`] = m && m.link ? await visit(S, m.link, `${n}-${k}`) : null; return strip(o, C.t); };
        await step('every link opened', () => openAll('before'));
        await step('the Tasks windows', async () => { const o = {}; for (const u of ['mg', 'au', 'se']) { const S = await as(`${C.t}${u}`, C.ctx), t = await tasksWindow(S); o[u] = await says(t); await S.snap('tasks'); await t.close().catch(() => {}); } return strip(o, C.t); });
        await step('the statistics task and the Author\'s new-version task deleted', async () => strip({mg: await act(mg, /kind reminder/, 'Delete', 'deleted-statistics'), au: await act(await as(`${C.t}au`, C.ctx), /new version/i, 'Delete', 'deleted-version')}, C.t));
        await step('every link opened again', () => openAll('after'));
    });

    // ================================================================== page
    await part('page', async ({F, as, visitor, done, step}) => {
        const ppl = [['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['rd', 'reader', 'Rita', 'Reader'], ['se', 'sectionEditor', 'Sena', 'Section'], ['as', isOPS ? 'editorialBoardMember' : 'copyeditor', 'Alma', 'Assistant'], ...(isOPS ? [] : [['rv', 'externalReviewer', 'Rex', 'Reviewer']])];
        const C = await context((t) => [...people(ppl)(t), {username: `${t}nr`, roles: [], pastRoles: [{role: 'reader'}], givenName: 'Nora', familyName: 'Norole', email: `${t}nr@mail.test`}], {enableAnnouncements: true});
        const B = tag('u05v5k4'); await app.api.createContext({tag: B, users: [{username: `${C.t}au`, roles: ['author']}]});
        const sub = (await submission(C, 'a', 'Paged', {participants: [seat(C, 'se', 'sectionEditor')]})).submissionId; F.seed = {A: C.ctx, B, sub};
        const mg = await as(`${C.t}mg`, C.ctx), out = await visitor(); let link, seen;
        const both = ['Ada Author', 'Sena Section'], tab = async (ctx = C.ctx, k = 'au') => { const S = await as(`${C.t}${k}`, ctx), o = H.rows(await H.openTab(S, ctx)); await S.snap('tab'); return o; };
        await step('the email', async () => { await add(mg, sub, 'Paper talk', 'openpaper words', both); const m = await mailOf(`${C.t}au`, /openpaper/); link = m.link; return strip({link: rel(link), idOnly: /&id=\d+$/.test(link)}, C.t); });
        await step('signed out', async () => { const o = await visit(out, link, 'first', {full: true}); await loc(out.page, 'Unsubscribe page: the button', out.page.locator('#unsubscribeNotificationForm').getByRole('button', {name: 'Unsubscribe', exact: true})); return strip(o, C.t); });
        await step('signed in as others, and as the addressee', async () => { const o = {}; for (const k of ppl.map(([x]) => x).concat('nr', 'admin')) { const u = k === 'admin' ? 'admin' : `${C.t}${k}`, S = await as(u, C.ctx); o[k] = await visit(S, link, 'page'); if (!['mg', 'au', 'se'].includes(k)) await done(u); } return strip(o, C.t); });
        await step('broken links', async () => {
            const o = {}, from = serverLog(app).mark(), cut = {idOnly: link.replace(/validate=[^&]+&/, ''), codeOnly: link.replace(/&id=\d+$/, ''), unknownNumber: link.replace(/id=\d+$/, 'id=999999999'), emptyCode: link.replace(/validate=[^&]+/, 'validate='), codeCutShort: link.replace(/\.[^.&]+&id=/, '&id='), neither: link.replace(/\?.*$/, '')};
            for (const [k, u] of Object.entries(cut)) { const m = serverLog(app).mark(); o[k] = {...(await visit(out, u, `broken-${k}`)), server: serverLog(app).since(m, {only: `/${C.ctx}/`}).slice(0, 3).map((x) => flat(x, 260))}; }
            void from; o.signedIn = await visit(mg, cut.idOnly, 'broken-idOnly'); return strip(o, C.t);
        });
        await step('left with a box unticked', async () => { await visit(out, link, 'to-leave'); const b = boxOf(out.page, /^\s*Discussion added\./); await b.uncheck(); const n = out.dialogs.length; await out.page.goto(app.url(`/index.php/${C.ctx}`)); await idle(out.page).catch(() => {}); const again = await visit(out, link, 'left-and-back', {full: true}); return {asked: out.dialogs.slice(n), boxesOnReturn: again.boxes}; });
        await step('the addressee\'s tab set: one email off, one event off', async () => { const S = await as(`${C.t}au`, C.ctx), o = {ann: await H.setRow(S, ROW.announcement, {noEmail: true}, 'ann-off'), act: await H.setRow(S, ROW.activity, {enable: false}, 'activity-off')}; o.all = await tab(); return strip(o, C.t); });
        await step('an announcement with that email off', async () => { await H.announce(mg, `Quietone ${C.t}`, true, 'ann1'); await H.drain(); return {se: !!(await mailOf(`${C.t}se`, /Quietone/)), au: !!(await mailOf(`${C.t}au`, /Quietone/, 3000))}; });
        await step('A2: only "Discussion added." left ticked, pressed by the Manager', async () => {
            const o = {managerTabBefore: await tab(C.ctx, 'mg'), opens: await visit(mg, link, 'a2-opens', {full: true})}, boxes = mg.page.locator('#unsubscribeNotificationForm input[type=checkbox]');
            for (let i = 0, n = await boxes.count(); i < n; i++) await boxes.nth(i).uncheck(); await boxOf(mg.page, /^\s*Discussion added\./).check(); await mg.snap('a2-boxes'); seen = (await mails(`${C.t}au`)).length;
            o.result = await press(mg, 'a2-result'); o.profileLink = await profile(mg, 'a2-profile'); o.managerTabSame = JSON.stringify(await tab(C.ctx, 'mg')) === JSON.stringify(o.managerTabBefore); delete o.managerTabBefore; o.tab = await tab(); o.mailAfter = `${seen} before, ${(await mails(`${C.t}au`)).length} after`; return strip(o, C.t);
        });
        await step('the next announcement and discussion', async () => {
            await H.announce(mg, `Loudtwo ${C.t}`, true, 'ann2'); await H.drain(); await add(mg, sub, 'Second talk', 'opensecond words', both); const o = {announcement: {se: !!(await mailOf(`${C.t}se`, /Loudtwo/)), au: !!(await mailOf(`${C.t}au`, /Loudtwo/, 6000))}, discussion: {se: !!(await mailOf(`${C.t}se`, /opensecond/)), au: !!(await mailOf(`${C.t}au`, /opensecond/, 3000))}};
            const S = await as(`${C.t}au`, C.ctx), t = await tasksWindow(S); o.authorTasks = await says(t); await S.snap('tasks-after'); await t.close().catch(() => {}); return strip(o, C.t);
        });
        await step('every box as it opens, signed out', async () => { const n = (await mails(`${C.t}au`)).length, o = {opens: (await visit(out, link, 'all-opens')).boxes, result: await press(out, 'all-result')}; o.profileLink = await profile(out, 'all-profile', `${C.t}au`); await sleep(3000); o.confirmingEmails = (await mails(`${C.t}au`)).length - n; o.tab = await tab(); o.tabOfB = await tab(B); await signOut(out.page).catch(() => {}); return strip(o, C.t); });
        await step('no box ticked', async () => { await visit(out, link, 'none-opens'); const b = out.page.locator('#unsubscribeNotificationForm input[type=checkbox]'); for (let i = 0, n = await b.count(); i < n; i++) await b.nth(i).uncheck(); const o = {result: await press(out, 'none-result')}; o.tab = await tab(); return strip(o, C.t); });
        const stale = async (key, start, other, after) => step(`stale: ${key}`, async () => {
            const S = await visitor(`v${key.length}`), p = S.page; if (start) await signIn(p, `${C.t}${start}`, {contextPath: C.ctx});
            const o = {opened: (await visit(S, link, 'stale-page')).signedInAs}, q = await p.context().newPage(); await other(q); await q.close().catch(() => {});
            o.pressed = await press(S, 'stale-result'); if (after) o.after = await after(S); o.afresh = await visit(S, link, 'stale-afresh'); return strip(o, C.t);
        });
        const inTab = (k) => async (q) => { await signIn(q, `${C.t}${k}`, {contextPath: C.ctx}); }, outTab = async (q) => { await q.goto(app.url(`/index.php/${C.ctx}`)); await signOut(q); };
        await stale('signed out in another tab', 'mg', outTab, (S) => profile(S, 'stale-error-profile', `${C.t}au`));
        await stale('cookies cleared', null, async (q) => { await q.context().clearCookies(); }, async (S) => { const l = S.page.locator('.page_unsubscribe_notifications').getByRole('link', {name: 'contact us directly'}); return {contactLink: (await l.count()) ? await l.getAttribute('href') : null}; });
        await stale('a sign-in alone in another tab', null, inTab('rd'));
        await stale('in and out again in another tab, whole', null, async (q) => { await inTab('rd')(q); await outTab(q); });
    });

    // ================================================================== dead
    await part('dead', async ({F, as, visitor, step}) => {
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['se', 'sectionEditor', 'Sena', 'Section'], ['s2', 'sectionEditor', 'Suzy', 'Second'], ...(isOPS ? [] : [['ed', 'editor', 'Edda', 'Editor']])]));
        const sub = (await submission(C, 'd', 'Linked', {participants: [seat(C, 'se', 'sectionEditor'), seat(C, 's2', 'sectionEditor'), ...(isOPS ? [] : [seat(C, 'ed', 'editor')])]})).submissionId; F.seed = {ctx: C.ctx, sub};
        const S = Object.fromEntries(await Promise.all(['mg', 'au', 'se', 's2', ...(isOPS ? [] : ['ed'])].map(async (k) => [k, await as(`${C.t}${k}`, C.ctx)]))), out = await visitor(), L = {}, N = {au: 'Ada Author', se: 'Sena Section', s2: 'Suzy Second', ed: 'Edda Editor'};
        const keep = async (n, k, re) => { const m = await mailOf(`${C.t}${k}`, re); L[n] = m && m.link; };
        const look = async (when, names = Object.keys(L)) => { const o = {}; for (const n of names) { const v = await visit(out, L[n], `${when}-${n.replace(/\W+/g, '-')}`); o[n] = `${v.status} ${v.h1}`; } return o; };
        await step('Alpha opened by the Manager', async () => { await add(S.mg, sub, 'Alpha talk', 'openalpha words', [N.au, N.se, N.s2]); await keep('Alpha first, Author', 'au', /openalpha/); await keep('Alpha first, editor', 'se', /openalpha/); return look('a0'); });
        await step('Alpha, the editor replies', async () => { await reply(S.se, sub, 'Alpha talk', 'replyone words'); await keep('Alpha reply 1, Author', 'au', /replyone/); await keep('Alpha reply 1, second editor', 's2', /replyone/); return look('a1'); });
        await step('Alpha, the second editor replies', async () => { await reply(S.s2, sub, 'Alpha talk', 'replytwo words'); await keep('Alpha reply 2, Author', 'au', /replytwo/); await keep('Alpha reply 2, editor', 'se', /replytwo/); return look('a2'); });
        await step('Alpha, the Author replies', async () => { await reply(S.au, sub, 'Alpha talk', 'replythree words', {author: true}); await keep('Alpha reply 3, editor', 'se', /replythree/); return look('a3'); });
        await step('Alpha, an edit takes the Author off', async () => { const l = await listOf(S.mg, sub), f = await l.openEdit('Alpha talk'); await f.untick(N.au); await S.mg.snap('edit-off'); await f.okExpectSaved(); await sleep(1000); return look('a4'); });
        for (const k of Object.keys(L)) delete L[k];
        await step('Bravo opened, answered, deleted', async () => {
            await add(S.mg, sub, 'Bravo talk', 'openbravo words', [N.au, N.se]); await keep('Bravo first, Author', 'au', /openbravo/); await reply(S.se, sub, 'Bravo talk', 'replybravo words'); await keep('Bravo reply, Author', 'au', /replybravo/); const o = {before: await look('b0')};
            const l = await listOf(S.mg, sub), q = await l.pressDelete('Bravo talk'); await q.ok('delete-query'); await sleep(1200); o.after = await look('b1'); return o;
        });
        for (const k of Object.keys(L)) delete L[k];
        await step('Charlie and Delta: "Mark Read", another\'s "Delete", one\'s own', async () => {
            await add(S.mg, sub, 'Charlie talk', 'opencharlie words', [N.au, N.se]); await add(S.mg, sub, 'Delta talk', 'opendelta words', [N.au, N.se]); for (const [n, k, re] of [['Charlie, Author', 'au', /opencharlie/], ['Charlie, editor', 'se', /opencharlie/], ['Delta, Author', 'au', /opendelta/]]) await keep(n, k, re);
            const o = {before: await look('c0')}; o.read = await act(S.au, /Charlie talk/, 'Mark Read', 'mark-read'); o.afterRead = await look('c1'); o.others = await act(S.se, /Charlie talk/, 'Delete', 'delete-editor'); o.afterOthers = await look('c2'); o.own = await act(S.au, /Charlie talk/, 'Delete', 'delete-author'); o.afterOwn = await look('c3'); o.signedIn = await visit(S.au, L['Charlie, Author'], 'c3-as-author'); return strip(o, C.t);
        });
        for (const k of Object.keys(L)) delete L[k];
        if (!isOPS) await step('Echo: an Editor leaves it', async () => {
            await add(S.mg, sub, 'Echo talk', 'openecho words', [N.au, N.se, N.ed]); await keep('Echo, Editor', 'ed', /openecho/); const o = {before: await look('e0')}, l = await listOf(S.ed, sub), w = await l.openDiscussion('Echo talk'), q = await w.pressLeave(); await S.ed.snap('leave'); await q.ok('leave-query'); await sleep(1500);
            const t = await tasksWindow(S.ed); o.tasks = await says(t); await t.close().catch(() => {}); o.after = await look('e1'); return strip(o, C.t);
        });
    });

    // ================================================================== closed
    await part('closed', async ({F, as, visitor, step}) => {
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['se', 'sectionEditor', 'Sena', 'Section']]), {restrictSiteAccess: true}), sub = (await submission(C, 'c', 'Closed', {participants: [seat(C, 'se', 'sectionEditor')]})).submissionId; F.seed = {ctx: C.ctx, sub};
        const mg = await as(`${C.t}mg`, C.ctx), out = await visitor(); let link;
        await step('the setting', async () => { const p = mg.page; await p.goto(mg.url('/management/settings/access')); await idle(p); await p.getByRole('tab', {name: 'Site Access Options'}).first().click(); await sleep(800); const b = p.getByRole('checkbox', {name: /registered and log in to view the/}).first(); return {box: flat(await b.locator('xpath=ancestor::label[1]').innerText().catch(() => null), 200), ticked: await b.isChecked(), snap: (await mg.snap('setting')).id}; });
        await step('the link, signed out', async () => { await add(mg, sub, 'Closed talk', 'openclosed words', ['Ada Author', 'Sena Section']); link = (await mailOf(`${C.t}au`, /openclosed/)).link; return strip({home: await land(out, `/index.php/${C.ctx}`.replace(/^/, app.baseURL), 'home'), page: await visit(out, link, 'closed-out'), h1: flat(await out.page.locator('h1').first().innerText().catch(() => null))}, C.t); });
        await step('signed in there', async () => {
            const p = out.page, u = `${C.t}au`, o = {asks: await p.locator('input#password').count()}; if (!o.asks) return o;
            await p.locator('input#username').fill(u); await p.locator('input#password').evaluate((e) => e.removeAttribute('maxlength')); await p.locator('input#password').fill(`${u}${u}`); await Promise.all([p.waitForNavigation({timeout: T}), p.locator('form').filter({has: p.locator('input#username')}).locator('button[type=submit]').first().click()]); await idle(p).catch(() => {});
            o.lands = {url: rel(p.url()), ...(await readPage(p)), snap: (await out.snap('closed-signed-in')).id}; return strip(o, C.t);
        });
        await step('the link, signed in as another', async () => strip(await visit(mg, link, 'closed-as-manager'), C.t));
    });

    // ================================================================== collide
    await part('collide', async ({F, as, visitor, step}) => {
        const C = await context(people([['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['a2', 'author', 'Ben', 'Other'], ['se', 'sectionEditor', 'Sena', 'Section']]));
        const p1 = {participants: [seat(C, 'se', 'sectionEditor')]}, kept = await submission(C, 'k', 'Keptone', isOPS ? p1 : {...p1, published: true}), fresh = await submission(C, 'f', 'Freshone', {participants: []});
        const gone = async (k, title) => (await submission(C, k, title, {submitter: `${C.t}a2`, ...p1, decisions: [isOPS ? 'decline' : 'initialDecline'], tasks: [{title: `Talk of ${title}`, creator: `${C.t}mg`, participants: [`${C.t}a2`, `${C.t}se`]}]})).submissionId;
        const plain = await gone('x', 'Goneplain'), g1 = await gone('y', 'Gonekept'), g2 = await gone('z', 'Gonefresh'); F.seed = {ctx: C.ctx, kept: kept.submissionId, fresh: fresh.submissionId, plain, g1, g2};
        const mg = await as(`${C.t}mg`, C.ctx), au = await as(`${C.t}au`, C.ctx), out = await visitor(); let link;
        const move = (sid, to) => { // that submission's one discussion gets the number `to`, with everything that names it
            const q = String(sql(app, `select query_id from queries where assoc_id=${sid}`)).trim(); if (!/^\d+$/.test(q) || String(sql(app, `select count(*) from queries where query_id=${to}`)).trim() !== '0') throw new Error(`cannot move ${q} to ${to}`);
            sql(app, `begin; insert into queries (query_id, assoc_type, assoc_id, stage_id, seq, date_posted, date_modified, closed) select ${to}, assoc_type, assoc_id, stage_id, seq, date_posted, date_modified, closed from queries where query_id=${q}; update query_participants set query_id=${to} where query_id=${q}; update notes set assoc_id=${to} where assoc_type=1048586 and assoc_id=${q}; update notifications set assoc_id=${to} where assoc_type=1048586 and assoc_id=${q}; delete from queries where query_id=${q}; commit;`); return `${q} → ${to}`;
        };
        const del = async (id, name) => {
            if (isOPS) await entry(mg, id, 'Production'); else await flow(mg, id); const p = mg.page; await mg.snap(`${name}-before`); await p.getByRole('button', {name: 'Delete', exact: true}).filter({visible: true}).first().click(); await sleep(900); const q = p.locator('[data-cy="dialog"]').last(), o = {asks: flat(await q.innerText(), 300)};
            await q.getByRole('button').first().click(); await idle(p); await sleep(1500); await mg.snap(`${name}-after`); o.left = String(sql(app, `select count(*) from submissions where submission_id=${id}`)).trim(); return o;
        };
        const look = async (n) => { const o = {}; for (const [k, S] of [['mg', mg], ['au', au]]) { const t = await tasksWindow(S); o[k] = await says(t); await S.snap(`tasks-${n}`); await t.close().catch(() => {}); } o.link = await visit(out, link, `link-${n}`); return strip(o, C.t); };
        await step('0 the kept one posted, a new version', async () => { if (isOPS) await post(mg, kept.submissionId, 'kept'); const v = await newVersion(mg, kept.submissionId, 'kept'); const m = await mailOf(`${C.t}au`, /new version/i); link = m.link; return {v, mail: m.subject.split(C.t).join('{t}')}; });
        await step('1 before', () => look('before'));
        await step('2 one deleted whose discussion has a number of its own', async () => { const o = {assocType: String(sql(app, `select distinct assoc_type from notifications where assoc_id=(select query_id from queries where assoc_id=${plain}) and user_id=(select user_id from users where username='${C.t}a2')`)).trim(), del: await del(plain, 'plain')}; o.look = await look('plain'); return o; });
        await step('3 one deleted whose discussion has the kept submission\'s number', async () => { const o = {moved: move(g1, kept.submissionId), del: await del(g1, 'g1')}; o.look = await look('g1'); return o; });
        await step('4 one deleted whose discussion has the fresh submission\'s number', async () => { const o = {moved: move(g2, fresh.submissionId), del: await del(g2, 'g2')}; o.look = await look('g2'); return o; });
    });
});
