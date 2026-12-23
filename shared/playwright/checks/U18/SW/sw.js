// U18 drift sweep, chunk SW: what the kept chunks K1, K2 and K3 leave open.
// Spec: docs/specs/U18-web-feeds.md — Rule 4 (a saved edit of a published item), Rule 5a (the order an editor gave,
// {OJS}), Rules 11 and 12 (the public pages K2 does not visit), Rules 16a and 16c (values that start with a sign, a
// zero or an exponent, and one past the largest whole number).
//
//   PROBE_RUN=r1 PROBE_FEATURE=U18 PROBE_AGENT=ccSW bin/app-lock.sh shared <app> -- node bin/probe.js <ojs|omp|ops> shared/playwright/checks/U18/SW/sw.js
//   twice, PROBE_RUN r1 and r2. PART=edges,edit,pages,order narrows it (default all; order is OJS only). Every run
//   seeds afresh. No other script or variable is needed: the sweep's other checks are K1, K2, K3 and reports/rep.js.
//
// Scratch contexts per app (tag prefix u18sw), each with a manager (mg) and an author (au):
//   E  one published item, the plugin untouched                         (edges)
//   U  "First" then "Second" published, a second apart                  (edit)
//   H  the box placed, "…homepage…" chosen; one item in a category      (pages)
//   A  the same with "…on all application pages."                       (pages)
//   T  {OJS} an issue with "One", "Two", "Three" in one section, "Display items in current published issue."   (order)
// No assertions: the script records, the reader judges.
const {forEachApp, launch, signIn, signOut, screen, shot, record, note, idle, tag, sql} = require('../../../probe');

const T = 30_000;
const PARTS = (process.env.PART || 'edges,edit,pages,order').split(',');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const FEEDS = ['atom', 'rss2', 'rss'];

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs';
    const fact = (k, v) => { record('facts', {[k]: v}, {merge: true}); console.log(`[sw ${app.name}] ${k} ${JSON.stringify(v).slice(0, 1800)}`); };
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);
    const strip = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
    await app.api.bootstrapProbe(app.contextPath);
    const {page, close} = await launch(app);
    const reader = await launch(app); // the signed-out visitor
    const t = tag('u18sw');
    const go = async (p, url) => { const r = await p.goto(url); await idle(p).catch(() => {}); return r ? r.status() : null; };
    const snap = async (p, name, extra = {}) => { const s = await screen(p).catch((e) => ({error: flat(e.message)})); record(name, {...s, ...extra}); await shot(p, name).catch(() => {}); return s; };
    const part = async (name, fn) => {
        if (!PARTS.includes(name)) return;
        try { await fn(); } catch (e) { fact(`${name}.FAILED`, flat(e.stack, 700)); await snap(page, `zz-failed-${name}`).catch(() => {}); }
    };
    const mk = async (key, extra = {}) => {
        const p = `${t}${key}`;
        const r = await app.api.createContext({tag: p, context: {name: `SW ${key} ${t}`}, users: [
            {username: `${p}mg`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'},
            {username: `${p}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author'}], ...extra});
        return {path: r.path, id: r.contextId, issues: r.issues};
    };
    const sub = (C, key, spec) => app.api.createSubmission({tag: `${C.path}${key}`.slice(0, 32), context: C.path, submitter: `${C.path}au`, published: true, ...spec});

    /** The three feeds without a session: status, titles in order, each Atom item's own "updated". */
    async function feeds(ctx) {
        const out = {};
        for (const f of FEEDS) {
            const r = await reader.page.request.get(cu(ctx, `/gateway/plugin/WebFeedGatewayPlugin/${f}`));
            const body = await r.text();
            const [head, ...blocks] = body.split(f === 'atom' ? /<entry>/ : /<item[ >]/);
            const one = (b, el) => (b.match(new RegExp(`<${el}[^>]*>([\\s\\S]*?)</${el}>`)) || [])[1];
            out[f] = {status: r.status(), titles: blocks.map((b) => flat(one(b, 'title'), 80))};
            if (f === 'atom') { out.atom.channelUpdated = one(head, 'updated'); out.atom.updated = blocks.map((b) => one(b, 'updated')); }
        }
        return out;
    }

    const dialog = () => page.locator('[role="dialog"]:visible').last();
    async function openWindow(ctx) {
        await go(page, cu(ctx, '/management/settings/website'));
        await page.locator('#plugins-button').click(); await idle(page); await sleep(600);
        const row = page.locator('#pluginGridContainer tr.gridRow').filter({hasText: 'Web Feed Plugin'}).first();
        await row.waitFor({timeout: T});
        await row.locator('a.show_extras').first().click(); await sleep(500);
        await page.locator('#pluginGridContainer tr.row_controls:visible').first().getByRole('link', {name: 'Settings', exact: true}).click();
        await dialog().locator('input[name="recentItems"]').waitFor({timeout: T});
        await idle(page); await sleep(400);
    }

    try {
        // ---------------------------------------------------------------- Rules 16a, 16c: the number box's edges
        await part('edges', async () => {
            const E = await mk('e');
            await sub(E, 'i', {title: `Only item ${t}`});
            await signIn(page, `${E.path}mg`, {contextPath: E.path});
            const out = {};
            for (const [i, v] of ['+5', '1e3', '0.5', '007', '9'.repeat(20)].entries()) {
                await openWindow(E.path);
                const box = dialog().locator('input[name="recentItems"]');
                await box.fill(v);
                const w = page.waitForResponse((r) => r.request().method() === 'POST' && /manage/.test(r.url()), {timeout: T}).catch(() => null);
                await dialog().getByRole('button', {name: 'OK', exact: true}).click();
                const resp = await w; await sleep(1000); await idle(page);
                const open = (await page.locator('[role="dialog"]:visible').count()) > 0;
                const s = await snap(page, `e-${i}-after-ok`, {typed: v});
                const o = {post: resp && resp.status(), stillOpen: open, notices: s.notices, dialog: open ? flat(s.text && s.text.dialog, 300) : null};
                await openWindow(E.path); // a fresh load of the page, so nothing carried over
                o.reopened = await dialog().locator('input[name="recentItems"]').inputValue();
                await snap(page, `e-${i}-reopened`, {typed: v});
                o.stored = sql(app, `select setting_value, setting_type from plugin_settings where plugin_name='webfeedplugin' and context_id=${E.id} and setting_name='recentItems'`);
                o.feeds = await feeds(E.path);
                out[v] = o;
            }
            fact('edges', out);
        });

        // ---------------------------------------------------------------- Rule 4: does a saved edit of a published item count as a change?
        await part('edit', async () => {
            const U = await mk('u');
            const first = await sub(U, 'a', {title: `First ${t}`});
            await sleep(1500);
            const second = await sub(U, 'b', {title: `Second ${t}`});
            const stored = () => sql(app, `select s.submission_id, s.last_modified, p.last_modified from submissions s join publications p on p.publication_id=s.current_publication_id where s.submission_id in (${first.submissionId},${second.submissionId}) order by 1`);
            const out = {before: await feeds(U.path), storedBefore: stored()};
            await sleep(1500);
            await signIn(page, `${U.path}mg`, {contextPath: U.path});
            await go(page, cu(U.path, `/dashboard/editorial?workflowSubmissionId=${first.submissionId}&workflowMenuKey=publication_${first.publicationId}_titleAbstract`));
            const ed = 'titleAbstract-title-control-en';
            await page.waitForFunction((id) => !!(window.tinymce && window.tinymce.get(id) && window.tinymce.get(id).initialized), ed, {timeout: T});
            await sleep(800);
            await page.frameLocator(`#${ed}_ifr`).locator('body').click();
            await page.keyboard.press('ControlOrMeta+End');
            await page.keyboard.type(' edited');
            await sleep(400);
            const save = page.locator('[role="dialog"]:visible').first().getByRole('button', {name: 'Save', exact: true}).last();
            out.saveEnabled = await save.isEnabled().catch(() => null);
            const w = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await save.click();
            const resp = await w; await sleep(1200);
            out.save = resp && resp.status();
            await snap(page, 'u-1-title-saved');
            out.after = await feeds(U.path);
            out.storedAfter = stored();
            fact('edit', out);
        });

        // ---------------------------------------------------------------- Rules 11, 12: the public pages K2 leaves out
        await part('pages', async () => {
            const out = {};
            for (const [key, displayPage] of [['h', 'homepage'], ['a', 'all']]) {
                const C = await mk(key, {enableAnnouncements: true, categories: [{path: 'swcat', title: 'SW Category'}],
                    plugins: {webfeedplugin: {enabled: true, settings: {displayPage}}}, sidebar: ['WebFeedBlockPlugin']});
                await sub(C, 'i', {title: `Item ${key} ${t}`, categories: ['swcat']});
                const list = {home: '', announcements: '/announcement', submissions: '/about/submissions', masthead: '/about/editorialMasthead', contact: '/about/contact',
                    privacy: '/about/privacy', register: '/user/register', lostPassword: '/login/lostPassword', category: {ojs: '/catalog/category/swcat', omp: '/catalog/category/swcat', ops: '/preprints/category/swcat'}[app.name],
                    ...(app.name === 'ops' ? {archives: '/preprints'} : {})};
                out[displayPage] = {};
                for (const [n, p] of Object.entries(list)) {
                    const status = await go(reader.page, cu(C.path, p));
                    const d = await reader.page.evaluate(() => ({box: document.querySelectorAll('.block_web_feed').length, boxLinks: document.querySelectorAll('.block_web_feed a').length,
                        discovery: document.querySelectorAll('head link[rel="alternate"][href*="WebFeedGatewayPlugin"]').length, sidebar: !!document.querySelector('.pkp_structure_sidebar')}));
                    await snap(reader.page, `p-${displayPage}-${n}`, d);
                    out[displayPage][n] = {status, url: strip(reader.page.url()), title: flat(await reader.page.title(), 60), ...d};
                }
            }
            fact('pages', out);
        });

        // ---------------------------------------------------------------- Rule 5a {OJS}: the order an editor gave
        if (isOJS) await part('order', async () => {
            const issue = {volume: 1, number: 1, year: 2024};
            const C = await mk('t', {issues: [{...issue, published: true}], plugins: {webfeedplugin: {enabled: true, settings: {displayItems: 'issue'}}}});
            const ids = {};
            for (const k of ['One', 'Two', 'Three']) { ids[k] = (await sub(C, k.toLowerCase(), {title: `${k} ${t}`, issue})).submissionId; await sleep(1200); }
            const issueId = sql(app, `select issue_id from issues where journal_id=${C.id}`);
            const seq = () => sql(app, `select s.submission_id, p.seq from submissions s join publications p on p.publication_id=s.current_publication_id where s.context_id=${C.id} order by p.seq, 1`);
            const toc = async (name) => { await go(reader.page, cu(C.path, `/issue/view/${issueId}`)); await snap(reader.page, name); return (await reader.page.locator('.obj_issue_toc .title a').allInnerTexts()).map((x) => flat(x, 60)); };
            const out = {ids, before: {toc: await toc('t-1-page-before'), feeds: await feeds(C.path), seq: seq()}};
            await signIn(page, `${C.path}mg`, {contextPath: C.path});
            await go(page, cu(C.path, '/manageIssues'));
            await page.getByRole('tab', {name: 'Back Issues', exact: true}).click(); await idle(page); await sleep(500);
            await page.getByRole('link', {name: 'Vol. 1 No. 1 (2024)', exact: true}).first().click();
            const tp = dialog().getByRole('tabpanel', {name: 'Table of Contents'});
            const row = (k) => tp.locator('tr.gridRow').filter({hasText: `${k} ${t}`}).first();
            await row('Three').waitFor({timeout: T}); await idle(page); await sleep(500);
            /** "Order", drag `src` above `dst`, "Done". */
            const reorder = async (src, dst, name) => {
                await tp.getByRole('link', {name: 'Order', exact: true}).click(); await idle(page); await sleep(600);
                const h = row(src).locator('.pkp_helpers_move_handle, .ordering_handle, [class*="move"], [class*="handle"]').first();
                const a = await ((await h.count()) ? h : row(src)).boundingBox(); const b = await row(dst).boundingBox();
                const x = a.x + a.width / 2, y = a.y + a.height / 2, ty = b.y + 4;
                await page.mouse.move(x, y); await page.mouse.down();
                for (let i = 1; i <= 15; i++) { await page.mouse.move(x, y + (ty - y) * (i / 15)); await sleep(40); }
                await sleep(200); await page.mouse.up(); await sleep(500);
                const w = page.waitForResponse((r) => /save-sequence|saveSequence/i.test(r.url()), {timeout: T}).catch(() => null);
                await tp.getByRole('button', {name: 'Done', exact: true}).or(tp.getByRole('link', {name: 'Done', exact: true})).first().click();
                const r = await w; await idle(page); await sleep(700);
                await snap(page, `${name}-window`);
                return {done: r && r.status(), rows: (await tp.locator('tr.gridRow:visible').allInnerTexts()).map((v) => flat(v, 60)), toc: await toc(`${name}-page`), feeds: await feeds(C.path), again: await feeds(C.path), seq: seq()};
            };
            out.threeFirst = await reorder('Three', 'One', 't-2-three-first');
            out.twoFirst = await reorder('Two', 'Three', 't-3-two-first');
            fact('order', out);
        });
        await signOut(page).catch(() => {});
        note(`SW ${app.name}: scratch prefix ${t} (e number box, u edited item, h/a public pages at each choice${isOJS ? ', t an ordered issue' : ''}); the plugin row's window through #plugins-button, tr.gridRow "Web Feed Plugin", a.show_extras, "Settings"`);
    } finally {
        await reader.close();
        await close();
    }
});
