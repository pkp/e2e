// U18 on stable-3_5_0, claim check chunk K2: which items a feed lists and in what order: publishing, the number, the
// current issue, nothing to list. Spec: lines/stable-3_5_0/docs/specs/U18-web-feeds.md, Rules 3 to 6 and 17, the settings
// "Display items in current published issue." / "Display a fixed number…" and "Number of publications to display",
// register A1, A5, A8; notes f, td2 to td4, td15, q1, q3 to q5, f-a1, f-a5, f-a8.
//
// PART= one or more of (comma separated; default all, this order). Every part seeds its own scratch journal, press or
// server (tag u18vk2<run>…), so any part runs alone and again:
//   first     "First" submitted before and published after "Second": the order, the number 1 and 30, "Unpublish" and publish
//             again, a new version; "Waiting" through on-screen decisions; a scheduled item; another context's item;
//             {OJS} the scheduled article's issue published and unpublished
//   edit      a published item's title edited and saved: the order, the item's own last change
//   cap       "Late" submitted first, 30 others published, then "Late" published: the new journal's window untouched; 31
//   moment    a draft started before and submitted (wizard) after another item: which moment counts
//   nothing   nothing published: the three addresses, the box's logos, a full Chromium and Firefox, the item published and
//             taken back; {OJS} the current-issue choice with no published issue, with an empty current issue
//   issue     {OJS} the current-issue choice: the number 1, two sections, "Order", an edit, another issue made current,
//             the current issue unpublished while another stays published
//   version   {OJS} a newer version published in another issue; a draft version put in the current issue
//   review    {OJS OMP} "Unassign Reviewer", "Cancel Reviewer", "Reinstate Reviewer" on published and on unpublished items
//   worktype  {OMP} "Monograph" / "Edited Volume" at the top of the workflow
//   language  "Change" beside "Current Submission Language", before publishing
//   bare      a new context with nothing set: the home page's own links to the feeds, the failing one followed, the server's error
//   below     the number 1: a new version and a republication of the item under the cut; {OMP} a refused decision on it
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U18-stable-3_5_0 PROBE_AGENT=ccK2 bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <ojs|omp|ops> lines/stable-3_5_0/shared/playwright/checks/U18-stable-3_5_0/K2/k2.js
//   each app twice, PROBE_RUN s1 then s2. No other script is needed. No assertions: the script records, the reader judges
//   (k2-facts-<run>-<app>.json, and one snapshot per screen).
const path = require('path');
const {chromium, firefox} = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql, serverLog} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['first', 'edit', 'cap', 'moment', 'nothing', 'issue', 'version', 'review', 'worktype', 'language', 'bare', 'below'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const LINE = path.resolve(__dirname, '../../../../..');
const T = 30_000;
const FEEDS = ['atom', 'rss2', 'rss'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const UNPUBLISH = isOPS ? 'Unpost' : 'Unpublish';
    const ISSUE1 = {volume: 1, number: 1, year: 2024}; const ISSUE2 = {volume: 1, number: 2, year: 2025}; const FUTURE = {volume: 9, number: 1, year: 2031};
    const label = (i) => `Vol. ${i.volume} No. ${i.number} (${i.year})`;
    const facts = {}; const parts = {};
    const fact = (k, v) => { facts[k] = v; record('k2-facts', {[k]: v}, {merge: true}); console.log(`[k2 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 700)); };
    const {page, close} = await launch(app); const guest = await launch(app);
    const asked = []; page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const bad = []; page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 160)}`); });
    const snap = async (name, p = page) => { const s = await screen(p).catch((e) => ({error: flat(e.message)})); record(`k2-${name}`, s); await shot(p, `k2-${name}`).catch(() => {}); return s; };
    const wait = async (ms = 700) => { await idle(page); await sleep(ms); await idle(page); };
    async function part(name, fn, when = true) {
        if (!PARTS.includes(name) || !when) return;
        const t0 = Date.now(); const o = {}; const b0 = bad.length; const a0 = asked.length;
        try { await fn(o); parts[name] = {ok: true}; } catch (e) { parts[name] = {ok: false, error: flat(e.stack, 900)}; console.log(`[${name} FAILED]`, parts[name].error); await snap(`zz-failed-${name}`); }
        parts[name].s = Math.round((Date.now() - t0) / 1000); o.bad = bad.slice(b0); o.asked = asked.slice(a0);
        fact(name, o); record('k2-summary', parts, {merge: true});
    }

    // ------------------------------------------------------------------ seeding
    async function world(key, extra = {}) {
        const p = tag(`u18vk2${RUN}${key}`);
        const users = [['mg', 'manager', 'Mona', 'Manager'], ['au', 'author', 'Ada', 'Author'], ['rd', 'reader', 'Rita', 'Reader'],
            ...(isOPS ? [] : [['r1', 'externalReviewer', 'Rolf', 'Invited'], ['r2', 'externalReviewer', 'Rhea', 'Accepted']])];
        const {context = {}, ...rest} = extra;
        const r = await app.api.createContext({tag: p, context: {name: `K2 ${key} ${p}`, ...context}, users: users.map(([k, role, givenName, familyName]) => ({username: `${p}${k}`, roles: [role], givenName, familyName})),
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}, ...(isOJS ? [{title: 'Essays', abbrev: 'ESS', wordCount: 0}] : [])]}), ...rest});
        note(`K2 [${app.name}] ${RUN} ${key}: scratch context ${p} (users mg au rd${isOPS ? '' : ' r1 r2'})`);
        return {path: p, id: r.contextId, subs: {}};
    }
    const READY = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    async function sub(C, key, spec = {}) {
        const n = Object.keys(C.subs).length;
        const r = await app.api.createSubmission({tag: `${C.path}s${n}`, context: C.path, submitter: `${C.path}au`, title: `${key} ${C.path}`, ...spec});
        C.subs[key] = {id: r.submissionId, pub: r.publicationId}; await sleep(1100); // each in a second of its own
        return C.subs[key];
    }
    const live = (issue = ISSUE1) => ({published: true, ...(isOJS ? {issue} : {})});
    const cu = (C, p = '') => app.url(`/index.php/${C.path}${p}`);
    const feedUrl = (C, f) => cu(C, `/gateway/plugin/WebFeedGatewayPlugin/${f}`);
    /** Every submission's stored last change beside its date submitted, in the order made. */
    const stored = (C) => String(sql(app, `select s.submission_id, s.status, s.date_submitted, s.last_modified, p.date_published, p.last_modified from submissions s join publications p on p.publication_id=s.current_publication_id where s.context_id=${C.id} order by s.submission_id`)).split('\n')
        .map((l) => { const [id, ...c] = l.split('|'); return `${(Object.entries(C.subs).find(([, v]) => String(v.id) === id) || [id])[0]}|${c.join('|')}`; });

    // ------------------------------------------------------------------ the feeds
    const one = (b, el) => ((b || '').match(new RegExp(`<${el}(?:\\s[^>]*)?>([\\s\\S]*?)</${el}>`)) || [])[1];
    async function feeds(C, p = guest.page) {
        const out = {};
        for (const f of FEEDS) {
            const r = await p.request.get(feedUrl(C, f)); const body = await r.text(); const at = new Date().toISOString();
            const [head, ...blocks] = body.split(f === 'atom' ? /<entry>/ : /<item[ >]/);
            out[f] = {status: r.status(), size: body.length, titles: blocks.map((b) => flat(one(b, 'title'), 160).replace(` ${C.path}`, ''))};
            if (f === 'atom') Object.assign(out.atom, {at, updated: one(head, 'updated'), dates: blocks.map((b) => `${one(b, 'updated')} / ${one(b, 'published')}`)});
            if (f === 'rss2') out.rss2.pubDate = one(head, 'pubDate');
        }
        return out;
    }
    /** The three feeds in short: one list when they agree. */
    async function order(C, p) {
        const f = await feeds(C, p); const [a, b, c] = FEEDS.map((x) => (f[x].status === 200 ? f[x].titles.join(', ') || '(no item)' : `${f[x].status} size ${f[x].size}`));
        return a === b && b === c ? a : {atom: a, rss2: b, rss: c};
    }
    /** One feed opened in the visitor's browser: page or download, tab title, what the window shows. */
    async function browse(url, name, {click = null, p = guest.page} = {}) {
        const dl = p.waitForEvent('download', {timeout: 8000}).catch(() => null); const answers = []; const on = (r) => { if (/WebFeedGatewayPlugin/.test(r.url())) answers.push(`${r.status()} ${r.headers()['content-type'] || '-'}`); };
        p.on('response', on); let err = null;
        if (click) await click.click().catch((e) => { err = flat(e.message, 160); }); else await p.goto(url).catch((e) => { err = flat(e.message, 160); });
        await sleep(1500); await idle(p).catch(() => {}); const isRss1 = /\/rss$/.test(url); const d = isRss1 ? await dl : null; p.off('response', on);
        const s = await screen(p).catch((e) => ({error: flat(e.message)})); record(`k2-${name}`, s); await shot(p, `k2-${name}`).catch(() => {});
        return {answers, download: d ? d.suggestedFilename() : null, landed: rel(p.url()), tab: await p.title().catch(() => null), body: flat(await p.locator('body').innerText().catch(() => null), 220), err};
    }

    // ------------------------------------------------------------------ the workflow window
    const as = async (C, who) => { await signIn(page, `${C.path}${who}`, {contextPath: C.path}); await idle(page); };
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`);
    const buttons = async (l) => ((await l.count()) ? (await l.first().getByRole('button').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean) : []);
    async function settle() {
        await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: T}).catch(() => {});
        await wait(500);
    }
    async function openWf(C, key) { await page.goto('about:blank'); await page.goto(cu(C, `/dashboard/editorial?workflowSubmissionId=${C.subs[key].id}`)); await settle(); }
    async function entry(name) {
        const l = panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${name.replace(/[&]/g, '\\$&')}\\s*$`)}).last();
        await l.click({timeout: T}); await wait(900);
    }
    const ta = async (C, key) => { await openWf(C, key); await entry('Title & Abstract'); };
    const right = (name) => region('controls-right').getByRole('button', {name, exact: true});
    /** The publishing controls' publish button, {OJS} the issue chosen when asked, the confirmation window confirmed. */
    async function publish(C, key, name, {issue = ISSUE1} = {}) {
        await ta(C, key); const o = {offered: await buttons(region('controls-right'))};
        const n = ['Publish', 'Post', 'Schedule For Publication'].find((x) => o.offered.includes(x)); o.pressed = n; await right(n).click(); await wait(1500);
        const sel = page.locator('select[name="issueId"]').last();
        if (isOJS && await sel.isVisible().catch(() => false)) {
            await sel.selectOption({label: label(issue)}).catch(async () => { const v = await sel.locator('option').evaluateAll((os, x) => (os.find((z) => z.textContent.trim() === x) || {}).value, label(issue)); await sel.selectOption(v); });
            await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500);
        }
        const win = page.locator('.pkpWorkflow__publishModal').last(); await win.waitFor({timeout: T}); o.window = flat(await win.innerText(), 260); await snap(`${name}-window`);
        const resp = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null);
        await win.locator('.pkpFormPage__footer button').last().click(); const r = await resp; o.status = r && r.status(); await wait(1500); await snap(`${name}-after`);
        return o;
    }
    const dialogButton = (name) => page.locator('[data-cy="dialog"]').last().getByRole('button', {name, exact: true});
    async function unpublish(C, key, name) {
        await ta(C, key); await right(UNPUBLISH).click(); await dialogButton(UNPUBLISH).waitFor({timeout: T}); await snap(`${name}-ask`);
        const resp = page.waitForResponse((r) => /\/unpublish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => null);
        await dialogButton(UNPUBLISH).click(); const r = await resp; await wait(1500); await snap(`${name}-after`); return r && r.status();
    }
    async function newVersion(C, key, name) {
        await ta(C, key); await right('Create New Version').click(); await dialogButton('Yes').waitFor({timeout: T}); await dialogButton('Yes').click(); await wait(2500); await ta(C, key); const s = await snap(`${name}-created`);
        return flat(await region('controls-left').innerText(), 200) || flat(s.text && s.text.dialog, 200);
    }
    /** The open "Title & Abstract" page's title: `text` typed at its end, "Save". */
    async function addToTitle(text, name) {
        const f = region('primary-items').frameLocator('iframe[id*="-title-control-en"]').first().locator('body');
        await page.waitForFunction(() => !!window.tinymce && window.tinymce.get().some((e) => /-title-control-en/.test(e.id) && e.initialized), null, {timeout: T}); await sleep(900);
        await f.click(); await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.type(text); await sleep(400); const typed = flat(await f.innerText(), 160);
        const resp = page.waitForResponse((r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await region('primary-items').getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await resp; await wait(1200); await snap(name); return {typed, status: r && r.status()};
    }
    /** A decision taken from the stage entry shown, its steps walked to "Record Decision". */
    async function decide(C, key, stage, name, shotName) {
        await openWf(C, key); if (stage) await entry(stage); const o = {offered: await buttons(region('action-items')), steps: []};
        if (!o.offered.includes(name)) { await snap(`${shotName}-missing`); return o; }
        await region('action-items').getByRole('button', {name, exact: true}).click(); await wait(2000);
        for (let i = 0; i < 9; i++) {
            let hit = null; for (const n of ['Record Decision', 'Skip this email', 'Continue']) { const b = page.getByRole('button', {name: n, exact: true}); if (await b.count() && await b.first().isVisible()) { hit = [n, b.first()]; break; } }
            if (!hit) break; if (hit[0] === 'Record Decision') await snap(shotName); o.steps.push(hit[0]); await hit[1].click(); await wait(2200); if (hit[0] === 'Record Decision') break;
        }
        const s = await snap(`${shotName}-done`); o.done = flat((s.text && (s.text.dialog || s.text.main)) || '', 200); return o;
    }

    // ------------------------------------------------------------------ the plugin's window
    async function openWindow(C) {
        await page.goto('about:blank'); await page.goto(cu(C, '/management/settings/website')); await idle(page);
        await page.locator('#plugins-button').click(); await idle(page); await sleep(600);
        const row = page.locator('#pluginGridContainer tr.gridRow').filter({hasText: 'Web Feed Plugin'}).first(); await row.waitFor({timeout: T});
        await row.locator('a.show_extras').first().click(); await sleep(500);
        await page.locator('#pluginGridContainer tr.row_controls:visible').first().getByRole('link', {name: 'Settings', exact: true}).click();
        await page.locator('input[name="recentItems"]').last().waitFor({timeout: T}); await idle(page); await sleep(400);
    }
    const readWindow = async () => page.evaluate(() => { const f = [...document.querySelectorAll('form')].filter((x) => x.querySelector('input[name="recentItems"]')).pop(); return {
        radios: [...f.querySelectorAll('input[type=radio]')].map((x) => `${x.checked ? '(x)' : '( )'} ${(x.closest('label') || {innerText: ''}).innerText.trim()}`), number: f.querySelector('input[name="recentItems"]').value, identifiers: f.querySelector('input[name="includeIdentifiers"]').checked}; });
    async function setWindow(C, {items, number}, name) {
        await openWindow(C); const o = {before: await readWindow()};
        if (items) await page.locator(`input[name="displayItems"][value="${items}"]`).last().check();
        if (number !== undefined) await page.locator('input[name="recentItems"]').last().fill(String(number));
        const resp = page.waitForResponse((r) => /verb=settings/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
        await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'OK', exact: true}).click(); const r = await resp; await wait(900);
        const s = await snap(name); o.status = r && r.status(); o.notices = s.notices; await openWindow(C); o.reopened = await readWindow(); await snap(`${name}-reopened`); return o;
    }
    const plugin = (C) => String(sql(app, `select setting_name, setting_value, setting_type from plugin_settings where context_id=${C.id} and plugin_name='webfeedplugin' order by 1`)).split('\n');

    // ------------------------------------------------------------------ {OJS} issues
    async function issueAct(C, tabName, issue, action, name) {
        await page.goto('about:blank'); await page.goto(cu(C, '/manageIssues')); await page.getByRole('tab', {name: tabName, exact: true}).click(); await idle(page); await sleep(600);
        const row = page.getByRole('tabpanel', {name: tabName}).locator('tr.gridRow').filter({hasText: label(issue)}).first(); await row.waitFor({timeout: T});
        await row.locator('a.show_extras').click(); await sleep(400); const strip = row.locator('xpath=following-sibling::tr[1]'); const o = {offered: (await strip.getByRole('link').allInnerTexts()).map((x) => flat(x, 40))};
        await strip.getByRole('link', {name: action, exact: true}).click(); const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last(); await ok.waitFor({timeout: T}); await idle(page); await sleep(700);
        const mail = page.locator('input[name="sendIssueNotification"]'); if (await mail.count()) await mail.uncheck(); await snap(`${name}-ask`);
        await ok.click(); await wait(1800); const s = await snap(`${name}-after`); o.notices = s.notices; return o;
    }
    const issueId = (C, i) => sql(app, `select issue_id from issues where journal_id=${C.id} and volume=${i.volume} and number='${i.number}'`);
    async function issuePage(C, i, name) {
        const r = await guest.page.goto(cu(C, `/issue/view/${issueId(C, i)}`)); await idle(guest.page); await snap(name, guest.page);
        return {status: r && r.status(), titles: (await guest.page.locator('.obj_issue_toc .title a').allInnerTexts()).map((x) => flat(x, 160).replace(` ${C.path}`, ''))};
    }
    const current = async (C, name) => { const r = await guest.page.goto(cu(C, '/issue/current')); await idle(guest.page); await snap(name, guest.page); return {status: r && r.status(), landed: rel(guest.page.url()), heading: flat(await guest.page.locator('h1').first().innerText().catch(() => null), 120)}; };
    const seqs = (C) => String(sql(app, `select s.submission_id, p.seq, p.section_id, p.issue_id from submissions s join publications p on p.publication_id=s.current_publication_id where s.context_id=${C.id} order by 1`)).split('\n');

    try {
        await part('first', async (o) => {
            const other = await world('b', isOJS ? {issues: [{...ISSUE1, published: true}]} : {}); await sub(other, 'Elsewhere', {...READY, ...live()});
            const C = await world('a', isOJS ? {issues: [{...ISSUE1, published: true}, FUTURE]} : {});
            await sub(C, 'First', READY); await sub(C, 'Waiting'); await sub(C, 'Second', {...READY, ...live()}); await sub(C, 'Scheduled', {...READY, published: true, ...(isOJS ? {issue: FUTURE} : {datePublished: '2031-05-04'})});
            o.stored0 = stored(C); o.start = await order(C); o.elsewhere = await order(other); o.atom = await browse(feedUrl(C, 'atom'), 'fi-atom');
            await as(C, 'mg'); o.publish = await publish(C, 'First', 'fi-pub'); o.published = await order(C); o.stored1 = stored(C); o.full = await feeds(C);
            o.one = await setWindow(C, {number: 1}, 'fi-one'); o.oneFeeds = await order(C); o.thirty = await setWindow(C, {number: 30}, 'fi-thirty'); o.thirtyFeeds = await order(C);
            o.unpublish = await unpublish(C, 'First', 'fi-unpub'); o.unpublished = await order(C); await sleep(1100);
            o.publishAgain = await publish(C, 'First', 'fi-pub2'); o.publishedAgain = await order(C);
            o.version = await newVersion(C, 'First', 'fi-ver'); o.retitled = await addToTitle(' (version two)', 'fi-ver-title'); o.versionDraft = await order(C);
            o.versionPublish = await publish(C, 'First', 'fi-pub3'); o.versionPublished = await order(C); o.stored2 = stored(C); o.full2 = await feeds(C);
            // decisions, before and after the publication
            if (!isOPS) { o.accept = await decide(C, 'Waiting', 'Submission', 'Accept and Skip Review', 'fi-accept'); o.send = await decide(C, 'Waiting', 'Copyediting', 'Send To Production', 'fi-send'); } else { o.accept = await decide(C, 'Waiting', 'Production', 'Decline Submission', 'fi-decline'); o.send = await decide(C, 'Waiting', 'Production', 'Revert Decline', 'fi-revert'); }
            o.waitingPublish = await publish(C, 'Waiting', 'fi-pub4'); o.waitingPublished = await order(C); o.stored3 = stored(C);
            if (!isOPS) { o.back = await decide(C, 'First', 'Production', 'Back To Copyediting', 'fi-back'); if (!(o.back.steps || []).length) o.back2 = await decide(C, 'First', 'Production', 'Move to Copyediting', 'fi-back2'); o.backOrder = await order(C); }
            if (isOJS) { o.issuePublish = await issueAct(C, 'Future Issues', FUTURE, 'Publish Issue', 'fi-issue'); o.issuePublished = await order(C); o.issueUnpublish = await issueAct(C, 'Back Issues', FUTURE, 'Unpublish Issue', 'fi-issue-un'); o.issueUnpublished = await order(C); }
            o.stored4 = stored(C); await as(C, 'rd'); o.asReader = await order(C, page); await as(C, 'mg'); o.asManager = await order(C, page);
        });

        await part('edit', async (o) => {
            const C = await world('e', isOJS ? {issues: [{...ISSUE1, published: true}]} : {}); await sub(C, 'First', {...READY, ...live()}); await sub(C, 'Second', {...READY, ...live()});
            o.before = await feeds(C); o.stored0 = stored(C); await as(C, 'mg'); await ta(C, 'First'); o.save = await addToTitle(' edited', 'ed-title'); o.after = await feeds(C); o.stored1 = stored(C);
        });

        await part('cap', async (o) => {
            const C = await world('c', isOJS ? {issues: [{...ISSUE1, published: true}]} : {}); await sub(C, 'Late', READY);
            for (let i = 1; i <= 30; i++) await sub(C, `Item ${String(i).padStart(2, '0')}`, {...READY, ...live()});
            const brief = (f) => Object.fromEntries(FEEDS.map((k) => [k, {n: f[k].titles.length, first: f[k].titles[0], last: f[k].titles[f[k].titles.length - 1], late: f[k].titles.indexOf('Late') + 1 || 'not listed', descending: f[k].titles.every((x, i, a) => !i || x === 'Late' || a[i - 1] > x)}]));
            o.plugin0 = plugin(C); await as(C, 'mg'); await openWindow(C); o.window = await readWindow(); await snap('ca-window'); o.thirty = brief(await feeds(C));
            o.publish = await publish(C, 'Late', 'ca-pub'); o.late = brief(await feeds(C)); o.stored = stored(C).slice(0, 3); await browse(feedUrl(C, 'atom'), 'ca-atom');
            o.set31 = await setWindow(C, {number: 31}, 'ca-31'); o.at31 = brief(await feeds(C)); o.set3 = await setWindow(C, {number: 3}, 'ca-3'); o.at3 = await order(C); o.plugin1 = plugin(C);
        });

        await part('moment', async (o) => {
            const C = await world('m', isOJS ? {issues: [{...ISSUE1, published: true}]} : {});
            await sub(C, 'Started first', {submitted: false}); await sub(C, 'Submitted between', {...READY, ...live()}); o.stored0 = stored(C);
            await as(C, 'au'); await page.goto(cu(C, `/submission?id=${C.subs['Started first'].id}`)); await wait(1500); await snap('mo-wizard');
            if (isOJS) {
                const {SubmissionWizardPage} = require(path.join(LINE, 'apps/ojs/playwright/pages/SubmissionWizardPage.js')); const w = new SubmissionWizardPage(page, C.path);
                await w.continueTo('Upload Files'); await w.uploadFile(); await w.continueTo('Contributors'); await w.continueTo('For the Editors'); await w.continueToReview(C.subs['Started first'].id); await snap('mo-review'); await w.submitAndConfirm();
            } else if (isOMP) { const W = require(path.join(LINE, 'apps/omp/playwright/pages/SubmissionWizardPages.js')); await W.completeAndSubmitDraft(page, 'article.pdf'); } else { const W = require(path.join(LINE, 'apps/ops/playwright/pages/SubmissionWizardPages.js')); await W.completeAndSubmitDraft(page, {galley: true}); }
            await snap('mo-submitted'); o.stored1 = stored(C); await as(C, 'mg');
            if (!isOPS) { o.accept = await decide(C, 'Started first', 'Submission', 'Accept and Skip Review', 'mo-accept'); }
            o.publish = await publish(C, 'Started first', 'mo-pub'); o.order = await order(C); o.stored2 = stored(C);
        });

        await part('nothing', async (o) => {
            const box = {plugins: {webfeedplugin: {enabled: true}}, sidebar: ['WebFeedBlockPlugin']};
            const C = await world('n', {...box, ...(isOJS ? {issues: [ISSUE1]} : {})}); await sub(C, 'Unpublished', READY);
            o.start = await order(C); o.full = await feeds(C);
            for (const f of FEEDS) o[`typed-${f}`] = await browse(feedUrl(C, f), `no-typed-${f}`);
            const logos = {atom: 'Atom logo', rss2: 'RSS2 logo', rss: 'RSS1 logo'};
            for (const f of FEEDS) { await guest.page.goto(cu(C)); await idle(guest.page); if (f === 'atom') { await snap('no-home', guest.page); o.discovery = await guest.page.locator('head link[rel="alternate"][href*="WebFeedGatewayPlugin"]').count(); } const l = guest.page.locator('.block_web_feed').getByRole('link', {name: logos[f], exact: true}); await loc(guest.page, `the box: ${logos[f]}`, l); o[`box-${f}`] = await browse(feedUrl(C, f), `no-box-${f}`, {click: l}); }
            // the same empty answer in the browsers people use: the kit's headless shell draws it as a blank tab
            o.fullBrowsers = {};
            for (const [n, start] of Object.entries({chromium: () => chromium.launch({channel: 'chromium'}), firefox: () => firefox.launch()})) {
                const b = await start().catch((e) => { o.fullBrowsers[n] = flat(e.message, 200); return null; }); if (!b) continue;
                try { const p = await (await b.newContext({baseURL: app.baseURL, viewport: {width: 1280, height: 900}})).newPage(); await p.goto(cu(C)); await sleep(800); await p.locator('.block_web_feed').getByRole('link', {name: 'RSS2 logo', exact: true}).click().catch(() => {}); await sleep(2500); o.fullBrowsers[n] = {url: rel(p.url()), tab: await p.title().catch((e) => flat(e.message, 80)), text: flat(await p.locator('body').innerText({timeout: 5000}).catch((e) => e.message), 300)}; await shot(p, `k2-no-full-${n}`).catch(() => {}); } finally { await b.close(); }
            }
            await as(C, 'mg'); o.manager = await order(C, page);
            if (isOJS) { o.setIssue = await setWindow(C, {items: 'issue'}, 'no-issue-choice'); o.issueChoice = await order(C); o.issueChoiceRss2 = await browse(feedUrl(C, 'rss2'), 'no-issue-rss2'); o.issueFull = await feeds(C); o.issuePublish = await issueAct(C, 'Future Issues', ISSUE1, 'Publish Issue', 'no-issue-pub'); o.emptyIssue = await order(C); o.emptyIssueFull = await feeds(C); o.emptyIssueRss2 = await browse(feedUrl(C, 'rss2'), 'no-empty-issue-rss2'); o.setRecent = await setWindow(C, {items: 'recent', number: 30}, 'no-recent-choice'); o.recentAgain = await order(C); }
            o.publish = await publish(C, 'Unpublished', 'no-pub'); o.published = await order(C); o.publishedFull = await feeds(C); o.unpublish = await unpublish(C, 'Unpublished', 'no-unpub'); o.unpublished = await order(C); o.unpublishedRss2 = await browse(feedUrl(C, 'rss2'), 'no-unpub-rss2');
        });

        await part('issue', async (o) => {
            const C = await world('i', {issues: [{...ISSUE1, published: true}, {...ISSUE2, published: true}, FUTURE]});
            await sub(C, 'Back', {...READY, ...live(ISSUE1)}); for (const k of ['One', 'Two', 'Three']) await sub(C, k, {...READY, ...live(ISSUE2)}); for (const k of ['Four', 'Five']) await sub(C, k, {...READY, ...live(ISSUE2), section: 'ESS'});
            await sub(C, 'Gone', {...READY, ...live(ISSUE2)}); await sub(C, 'Scheduled', {...READY, ...live(FUTURE)}); await as(C, 'mg'); o.gone = await unpublish(C, 'Gone', 'is-gone');
            o.recent = await order(C); o.set = await setWindow(C, {items: 'issue', number: 1}, 'is-choice');
            const state = async (n) => ({page: await issuePage(C, ISSUE2, `is-${n}`), feeds: await order(C), again: await order(C), seq: seqs(C)});
            o.unordered = await state('unordered'); o.full = await feeds(C); await browse(feedUrl(C, 'atom'), 'is-atom');
            await ta(C, 'One'); o.edit = await addToTitle(' edited', 'is-edit'); o.edited = await state('edited');
            // "Order" on the issue's "Table of Contents"
            await page.goto(cu(C, '/manageIssues')); await page.getByRole('tab', {name: 'Back Issues', exact: true}).click(); await idle(page); await sleep(500); await page.getByRole('link', {name: label(ISSUE2), exact: true}).first().click();
            const tp = page.locator('[role="dialog"]:visible').last().getByRole('tabpanel', {name: 'Table of Contents'}); const row = (k) => tp.locator('tr.gridRow').filter({hasText: `${k} `}).first(); await row('Three').waitFor({timeout: T}); await idle(page); await sleep(500);
            o.tab = (await tp.locator('tr.gridRow:visible').allInnerTexts()).map((v) => flat(v, 30)); await snap('is-toc-tab');
            const drag = async (src, dst) => {
                const h = row(src).locator('.pkp_helpers_move_handle, .ordering_handle, [class*="move"], [class*="handle"]').first(); const a = await ((await h.count()) ? h : row(src)).boundingBox(); const b = await row(dst).boundingBox(); const x = a.x + Math.min(a.width / 2, 12), y = a.y + a.height / 2, ty = b.y + 4;
                await page.mouse.move(x, y); await page.mouse.down(); for (let i = 1; i <= 15; i++) { await page.mouse.move(x, y + (ty - y) * (i / 15)); await sleep(40); } await sleep(200); await page.mouse.up(); await sleep(500);
            };
            const reorder = async (src, dst, n) => { await tp.getByRole('link', {name: 'Order', exact: true}).click(); await idle(page); await sleep(600); await drag(src, dst); await snap(`${n}-dragged`); const w = page.waitForResponse((r) => /save-sequence|saveSequence/i.test(r.url()), {timeout: T}).catch(() => null); await tp.getByRole('button', {name: 'Done', exact: true}).or(tp.getByRole('link', {name: 'Done', exact: true})).first().click(); const r = await w; await wait(900); await snap(`${n}-tab`); return {done: r && r.status(), rows: (await tp.locator('tr.gridRow:visible').allInnerTexts()).map((v) => flat(v, 30)), ...(await state(n.replace('is-', '')))}; };
            o.threeFirst = await reorder('Three', 'One', 'is-three'); o.twoFirst = await reorder('Two', 'Three', 'is-two');
            await ta(C, 'Three'); o.editOrdered = await addToTitle(' again', 'is-edit2'); o.editedOrdered = await state('edited-ordered');
            // which issue is current
            o.makeCurrent = await issueAct(C, 'Back Issues', ISSUE1, 'Current Issue', 'is-current'); o.currentPage = await current(C, 'is-current-page'); o.otherCurrent = await order(C); o.otherCurrentFull = await feeds(C);
            o.unpublishCurrent = await issueAct(C, 'Back Issues', ISSUE1, 'Unpublish Issue', 'is-unpub'); o.noCurrentPage = await current(C, 'is-no-current-page'); o.noCurrent = await order(C); o.noCurrentRss2 = await browse(feedUrl(C, 'rss2'), 'is-no-current-rss2'); o.issues = String(sql(app, `select volume, number, published from issues where journal_id=${C.id} order by 1,2`)).split('\n');
        }, isOJS);

        await part('version', async (o) => {
            const C = await world('v', {issues: [{...ISSUE1, published: true}, {...ISSUE2, published: true}], plugins: {webfeedplugin: {enabled: true, settings: {displayItems: 'issue'}}}});
            await sub(C, 'A', {...READY, ...live(ISSUE2)}); await sub(C, 'B', {...READY, ...live(ISSUE2)}); await sub(C, 'C', {...READY, ...live(ISSUE1)}); await as(C, 'mg');
            const pubs = () => String(sql(app, `select submission_id, version, status, issue_id from publications where submission_id in (${Object.values(C.subs).map((x) => x.id)}) order by 1,2`)).split('\n');
            const state = async (n) => ({feeds: await order(C), current: await issuePage(C, ISSUE2, `ve-${n}-current`), back: await issuePage(C, ISSUE1, `ve-${n}-back`), pubs: pubs()}); o.ids = {two: issueId(C, ISSUE2), one: issueId(C, ISSUE1)}; o.start = await state('start');
            const move = async (key, issue, n) => {
                await openWf(C, key); await entry('Issue'); const b = region('primary-items').getByRole('button', {name: /^(Assign to Issue|Change Issue)$/}); const r = {button: flat(await b.first().innerText())}; await b.first().click(); await wait(1200);
                const sel = page.locator('select[name="issueId"]').last(); const v = await sel.locator('option').evaluateAll((os, x) => (os.find((z) => z.textContent.trim() === x) || {}).value, label(issue)); await sel.selectOption(v); await snap(`${n}-window`); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click(); await wait(1500); const s = await snap(`${n}-saved`); r.notices = s.notices; return r;
            };
            o.newA = await newVersion(C, 'A', 've-A'); o.titleA = await addToTitle(' (version two)', 've-A-title'); o.draftA = await order(C); o.moveA = await move('A', ISSUE1, 've-A-move'); o.movedDraftA = await state('A-draft'); o.publishA = await publish(C, 'A', 've-A-pub', {issue: ISSUE1}); o.publishedA = await state('A-published');
            const a = await guest.page.goto(cu(C, `/article/view/${C.subs.A.id}`)); await idle(guest.page); await snap('ve-A-article', guest.page); o.articleA = {status: a.status(), h1: flat(await guest.page.locator('h1').first().innerText(), 120)};
            o.newC = await newVersion(C, 'C', 've-C'); o.titleC = await addToTitle(' (draft two)', 've-C-title'); o.moveC = await move('C', ISSUE2, 've-C-move'); o.draftC = await state('C-draft'); o.publishC = await publish(C, 'C', 've-C-pub', {issue: ISSUE2}); o.publishedC = await state('C-published');
        }, isOJS);

        await part('review', async (o) => {
            const C = await world('r', isOJS ? {issues: [{...ISSUE1, published: true}]} : {});
            const round = {decisions: ['sendExternalReview', 'accept', 'sendToProduction'], reviewRounds: [{reviewers: [{username: `${C.path}r1`, status: 'invited'}, {username: `${C.path}r2`, status: 'accepted'}]}]};
            await sub(C, 'Before', round); await sub(C, 'Untouched', round); await sub(C, 'Invited', {...round, ...live()}); await sub(C, 'Accepted', {...round, ...live()}); await sub(C, 'Control', {...READY, ...live()});
            o.start = await order(C); await as(C, 'mg');
            const act = async (key, who, item, n) => {
                await openWf(C, key); const stage = isOMP ? 'External Review' : 'Review'; const nav = panel().locator('nav a').filter({hasText: /^\s*Review Round 1\s*$/}).last(); if (!(await nav.isVisible().catch(() => false))) await entry(stage); await nav.click({timeout: T}); await wait(1200);
                const r = page.getByRole('table', {name: 'Reviewers'}).getByRole('row').filter({hasText: who}).first(); await r.waitFor({timeout: T}); await snap(`${n}-round`); const out = {row: flat(await r.innerText(), 160)};
                await r.getByRole('button', {name: 'More Actions'}).click(); await sleep(500); out.menu = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 40)); if (!item) { await r.getByRole('button', {name: 'More Actions'}).click().catch(() => {}); return out; }
                await page.getByRole('menuitem', {name: item, exact: true}).click(); const f = page.locator('form#unassignReviewerForm, form#cancelReviewForm, form#reinstateReviewerForm, form#resendRequestReviewerForm').last(); await f.waitFor({timeout: T}); await wait(1500); await snap(`${n}-window`); out.form = await f.getAttribute('id');
                const b = f.locator('button[type="submit"], button.submitFormButton').last(); out.pressed = flat(await b.innerText()); await b.click(); await f.waitFor({state: 'hidden', timeout: T}).catch(() => {}); await wait(1200); const s = await snap(`${n}-after`); out.notices = s.notices; out.order = await order(C); return out;
            };
            o.unassign = await act('Invited', 'Rolf Invited', 'Unassign Reviewer', 're-unassign'); await sleep(1100); o.stored1 = stored(C);
            o.cancel = await act('Accepted', 'Rhea Accepted', 'Cancel Reviewer', 're-cancel'); await sleep(1100); o.stored2 = stored(C);
            o.cancelOther = await act('Invited', 'Rhea Accepted', 'Cancel Reviewer', 're-cancel2'); await sleep(1100); o.stored3 = stored(C);
            o.reinstate = await act('Accepted', 'Rhea Accepted', 'Reinstate Reviewer', 're-reinstate'); await sleep(1100); o.stored4 = stored(C);
            o.before = await act('Before', 'Rolf Invited', 'Unassign Reviewer', 're-before'); await sleep(1100);
            o.publishUntouched = await publish(C, 'Untouched', 're-pub-untouched'); o.publishBefore = await publish(C, 'Before', 're-pub-before'); o.end = await order(C); o.stored5 = stored(C);
        }, !isOPS);

        await part('worktype', async (o) => {
            const C = await world('w'); await sub(C, 'Unpublished', READY); await sub(C, 'Older', {...READY, ...live()}); await sub(C, 'Newer', {...READY, ...live()}); o.start = await order(C); await as(C, 'mg');
            const act = async (key, item, n) => {
                await openWf(C, key); const b = panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name: /^(Monograph|Edited Volume)$/}); await b.waitFor({timeout: T}); const r = {button: flat(await b.innerText())}; await b.click(); await sleep(600); r.menu = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); await shot(page, `k2-${n}-menu`, {viewport: true}); await loc(page, 'work type menu item', page.getByRole('menuitem', {name: item, exact: true}));
                const resp = page.waitForResponse((x) => /\/submissions\/\d+$/.test(new URL(x.url()).pathname) && x.request().method() !== 'GET', {timeout: 8000}).catch(() => null); await page.getByRole('menuitem', {name: item, exact: true}).click(); const x = await resp; r.status = x ? x.status() : 'no request'; await wait(1200); const s = await snap(`${n}-after`); r.notices = s.notices; r.after = flat(await b.innerText().catch(() => null)); r.order = await order(C); await sleep(1100); return r;
            };
            o.edited = await act('Older', 'Edited Volume', 'wt-older'); o.stored1 = stored(C); o.same = await act('Newer', 'Monograph', 'wt-newer-same'); o.stored2 = stored(C); o.back = await act('Older', 'Monograph', 'wt-older-back'); o.unpublished = await act('Unpublished', 'Edited Volume', 'wt-unpublished'); o.publish = await publish(C, 'Unpublished', 'wt-pub'); o.end = await order(C); o.stored3 = stored(C);
        }, isOMP);

        await part('language', async (o) => {
            const C = await world('l', {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}, ...(isOJS ? {issues: [{...ISSUE1, published: true}]} : {})});
            await sub(C, 'Changed', READY); await sub(C, 'Untouched', READY); await sub(C, 'Control', {...READY, ...live()}); o.start = await order(C); await as(C, 'mg'); await ta(C, 'Changed'); await snap('la-page');
            const b = panel().getByRole('button', {name: 'Change', exact: true}).or(panel().getByRole('link', {name: 'Change', exact: true})); o.offered = await b.count();
            if (o.offered) {
                await b.first().click(); await wait(1500); const s = await snap('la-window'); o.window = flat(s.text && s.text.dialog, 700); const w = page.getByRole('dialog').last();
                await w.getByRole('radio', {name: /French/}).first().check(); await sleep(1500); await wait(800); await snap('la-window-french');
                const ids = await page.evaluate(() => (window.tinymce ? window.tinymce.get().map((e) => `${e.id}|${!!e.initialized}`) : [])); o.editors = ids;
                const input = w.locator('input[type="text"]:visible'); o.inputs = await input.count(); for (let i = 0; i < o.inputs; i++) if (!(await input.nth(i).inputValue())) await input.nth(i).fill(`Titre ${C.path}`);
                for (const f of await w.locator('iframe').all()) { const body = f.contentFrame().locator('body'); if (await f.isVisible() && !flat(await body.innerText())) { await body.click(); await page.keyboard.type('Texte français'); } } await sleep(500);
                const resp = page.waitForResponse((x) => /changeLocale/.test(x.url()), {timeout: 15000}).catch(() => null); await w.getByRole('button', {name: /^(Save|Confirm|Change Submission Language|Change)$/}).last().click(); const x = await resp; o.status = x ? x.status() : 'no request'; await wait(1500); const s2 = await snap('la-saved'); o.notices = s2.notices; o.left = flat(s2.text && s2.text.dialog, 300);
            }
            o.stored1 = stored(C); await sleep(1100); o.publishUntouched = await publish(C, 'Untouched', 'la-pub-untouched'); o.afterUntouched = await order(C); o.publishChanged = await publish(C, 'Changed', 'la-pub-changed'); o.end = await order(C); o.stored2 = stored(C); await ta(C, 'Changed'); await snap('la-published'); o.offeredPublished = await b.count();
            o.unpublish = await unpublish(C, 'Changed', 'la-unpub'); await ta(C, 'Changed'); await snap('la-unpublished'); o.offeredUnpublished = await b.count();
        });

        await part('bare', async (o) => {
            const C = await world('h'); await guest.page.goto(cu(C)); await idle(guest.page); const h = await snap('ba-home', guest.page); o.home = flat(h.text && h.text.main, 200); o.box = await guest.page.locator('.block_web_feed').count();
            o.links = await guest.page.locator('head link[rel="alternate"]').evaluateAll((l) => l.map((x) => `${x.type} ${x.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`)); o.plugin = plugin(C);
            const log = serverLog(app); const from = log.mark(); o.rss2 = await browse(feedUrl(C, 'rss2'), 'ba-rss2'); await sleep(500); o.log = log.requests(from, {only: `/${C.path}/`}).map((x) => ({...x, lines: (x.lines || []).slice(0, 3).map((l) => flat(l, 300))})); o.order = await order(C);
        });

        await part('below', async (o) => {
            const C = await world('d', isOJS ? {issues: [{...ISSUE1, published: true}]} : {}); await sub(C, 'Old', {...READY, ...live()}); await sub(C, 'New', {...READY, ...live()}); await as(C, 'mg'); o.set = (await setWindow(C, {number: 1}, 'be-one')).reopened.number; o.start = await order(C);
            await newVersion(C, 'Old', 'be-ver'); o.title = await addToTitle(' (version two)', 'be-title'); o.publish = (await publish(C, 'Old', 'be-pub')).status; o.afterVersion = await order(C);
            o.unpublish = await unpublish(C, 'Old', 'be-unpub'); await sleep(1100); o.again = (await publish(C, 'Old', 'be-pub2')).status; o.afterAgain = await order(C); o.set30 = (await setWindow(C, {number: 30}, 'be-thirty')).reopened.number; o.all = await order(C); o.stored = stored(C);
            if (isOMP) { o.back = await decide(C, 'New', 'Production', 'Back To Copyediting', 'be-back'); await openWf(C, 'New'); o.after = flat((await snap('be-back-after')).text.dialog, 200); o.db = String(sql(app, `select status, stage_id from submissions where submission_id=${C.subs.New.id}`)); }
        });
    } finally { record('k2-summary', parts, {merge: true}); console.log(`[k2 ${RUN}] ${app.name} parts`, JSON.stringify(parts)); await guest.close(); await close(); }
});
