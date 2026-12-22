// PR review check — pkp/pkp-lib#12983, ui-library#1110 (main) and #1111 (stable-3_5_0): the workflow window's side
// menu scrolls by itself, and picking an entry opens its section from the top.
//
//   PROBE_FEATURE=pr12983 PROBE_AGENT=pr node bin/probe.js all shared/playwright/checks/sync/ui-library-1110/side-nav-scroll.js
//   PKP_E2E_LINE=stable-3_5_0 …    the 3.5 fleet
//   BASE=<dir>                     serves <dir>/<app>/build.js and build.css (a build kept from before the change)
//   LEGS=sweep,nested,…            only the named legs
//   CSS='…'                        a style rule added to the page, to try a remedy
//
//   sweep    content scrolled to its end, then every menu entry pressed: the section's scroll position after it
//   nested   windows opened over the workflow (levels 2 and 3), closed again, then the menu used again
//   version  main: "Create New Version" from the menu, its window over the workflow
//   sizes    the menu's box at several window sizes, its last entry reachable by the wheel
//   rtl      the same box with the page's direction turned
//   deep     the window opened by address on an entry low in the menu
//   jump     real mouse, nothing scrolled by the script but the wheel over the menu: does the menu move when an
//            entry is pressed (each press on a freshly opened window)
//   keys     the menu walked with the arrow keys: is the highlighted entry on screen
// No assertions: facts go to result-<app>.json.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, shot, idle, tag, outFile} = require('../../../probe');

const ONLY = (process.env.LEGS || '').split(',').filter(Boolean);
const fold = (s) => (s || '').replace(/\s+/g, ' ').trim();

// Every open side window: its box, its scrolling area, and the menu in it.
const read = (page) => page.evaluate(() => {
    const box = (e) => { const r = e.getBoundingClientRect(); return {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom)}; };
    return [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.getClientRects().length).map((d) => {
        const c = d.querySelector('.pkp-modal-scroll-container');
        const nav = c && c.querySelector('nav');
        const menu = nav && nav.firstElementChild;
        const out = {title: (d.querySelector('h1') || d).innerText.replace(/\s+/g, ' ').trim().slice(0, 60), box: box(d.querySelector('.pointer-events-auto') || d)};
        if (c) out.area = {...box(c), top: Math.round(c.scrollTop), sh: c.scrollHeight, ch: c.clientHeight, sw: c.scrollWidth, cw: c.clientWidth};
        if (menu) {
            const cs = getComputedStyle(nav);
            const act = [...nav.querySelectorAll('a')].find((a) => a.className.includes('bg-selection-dark') && a.getClientRects().length);
            const m = box(menu); const a = c.getBoundingClientRect();
            out.menu = {...m, pos: cs.position, max: nav.style.maxHeight, top: Math.round(menu.scrollTop), sh: menu.scrollHeight, ch: menu.clientHeight};
            if (act) { const r = act.getBoundingClientRect(); const lo = Math.max(a.top, m.y); const hi = Math.min(a.bottom, m.b); out.active = {label: act.innerText.trim(), y: Math.round(r.y), inView: r.top >= lo - 1 && r.bottom <= hi + 1}; }
            const h = c.querySelector('h2'); if (h) { const r = h.getBoundingClientRect(); out.heading = {text: h.innerText.trim(), y: Math.round(r.y), inView: r.top >= a.top - 1 && r.bottom <= a.bottom + 1}; }
        }
        return out;
    });
});
const wf = async (page) => (await read(page)).find((d) => d.menu);
const scrollArea = (page, to) => page.evaluate((t) => { const c = [...document.querySelectorAll('.pkp-modal-scroll-container')].find((x) => x.querySelector('nav')); c.scrollTop = t < 0 ? c.scrollHeight : t; return c.scrollTop; }, to);

forEachApp(async (app) => {
    const T = tag('nav');
    const isOPS = app.name === 'ops';
    const is35 = process.env.PKP_E2E_LINE === 'stable-3_5_0';
    // 3.5's OPS answers 500 on "Title & Abstract" when the section has no abstract word limit.
    const sections = isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints', wordCount: 500}]} : {};
    const U = {mgr: `${T}mgr`, au: `${T}au`, rv: `${T}rv`};
    await app.api.createContext({tag: T, ...sections, users: [
        {username: U.mgr, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'},
        {username: U.au, roles: ['author'], givenName: 'Ann', familyName: 'Author'},
        ...(isOPS ? [] : [{username: U.rv, roles: ['externalReviewer'], givenName: 'Rex', familyName: 'Reviewer'}]),
    ]});
    const sub = await app.api.createSubmission({tag: T, context: T, submitter: U.au, title: `Side menu ${T}`,
        ...(isOPS ? {} : {files: [{file: 'article.pdf'}], decisions: ['sendExternalReview', 'newExternalReviewRound', 'newExternalReviewRound']})});
    const pub = await app.api.createSubmission({tag: `${T}p`, context: T, submitter: U.au, title: `Published ${T}`, published: true});
    const base = process.env.BASE && path.join(process.env.BASE, app.name);
    const R = {app: app.name, line: is35 ? '3.5' : 'main', build: base ? 'base' : 'pr', legs: {}};
    const {page, close} = await launch(app);
    if (base) {
        await page.route(/\/js\/build\.js/, (r) => r.fulfill({path: path.join(base, 'build.js'), contentType: 'text/javascript'}));
        await page.route(/\/styles\/build\.css/, (r) => r.fulfill({path: path.join(base, 'build.css'), contentType: 'text/css'}));
    }
    const errors = [];
    page.on('pageerror', (e) => errors.push(fold(e.message).slice(0, 200)));
    page.on('dialog', (d) => d.accept().catch(() => {}));
    const suffix = `${is35 ? '35' : 'main'}-${R.build}`;
    const open = async (sid, key = '') => {
        await page.goto('about:blank');
        await page.goto(app.url(`/index.php/${T}/dashboard/editorial?workflowSubmissionId=${sid}${key ? `&workflowMenuKey=${key}` : ''}`));
        await page.locator('.pkp-modal-scroll-container nav a').first().waitFor();
        await idle(page);
        if (process.env.CSS) await page.addStyleTag({content: process.env.CSS});
    };
    const nav = () => page.locator('.pkp-modal-scroll-container nav');
    const count = () => page.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.getClientRects().length).length);
    const until = (n, op) => page.waitForFunction(([k, o]) => { const c = [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.getClientRects().length).length; return o === '>' ? c > k : c <= k; }, [n, op], {timeout: 15_000});
    const press = async (label) => { await nav().getByRole('link', {name: label, exact: true}).filter({visible: true}).last().click(); await page.waitForTimeout(300); };
    const closeTop = async () => { const n = await count(); await page.locator('[role="dialog"]').filter({visible: true}).last().locator('.DialogClose, button.pkpModalCloseButton').first().click(); await until(n - 1, '<='); await page.waitForTimeout(300); };
    const leg = async (name, fn) => {
        if (ONLY.length && !ONLY.includes(name)) return;
        const f = {}; const e0 = errors.length;
        try { await page.setViewportSize({width: 1280, height: 720}); await fn(f); } catch (e) { f.error = fold(e.message).slice(0, 400); await shot(page, `${name}-error-${suffix}`, {viewport: true}).catch(() => {}); }
        f.pageErrors = errors.slice(e0);
        R.legs[name] = f;
        console.log(`${R.line} ${app.name} ${R.build} ${name}: ${f.error || 'done'}`);
    };

    try {
        await signIn(page, U.mgr, {contextPath: T});

        await leg('sweep', async (f) => {
            await open(isOPS ? pub.submissionId : sub.submissionId);
            f.start = await wf(page);
            f.rows = [];
            const labels = await nav().locator('a').filter({visible: true}).allInnerTexts();
            f.labels = labels.map(fold);
            // Entries with a submenu fold it when pressed, so they are pressed last, bottom up.
            const isParent = await nav().locator('a').filter({visible: true}).evaluateAll((as) => as.map((a) => !!(a.closest('[aria-expanded]') && a.querySelector('svg'))));
            const order = f.labels.map((l, i) => i).filter((i) => !isParent[i]).concat(f.labels.map((l, i) => i).filter((i) => isParent[i]).reverse());
            for (const i of order) {
                const raw = f.labels[i];
                if (/^(Create New Version|Workflow|Publication|Marketing|Preprint)$/.test(raw)) continue;
                const link = nav().locator('a').filter({visible: true}).nth(i);
                await scrollArea(page, -1);
                await link.scrollIntoViewIfNeeded();
                const b = await wf(page);
                await link.click();
                await idle(page);
                const a = await wf(page);
                f.rows.push({label: raw, selected: a.active && a.active.label, areaBefore: b.area.top, areaMax: b.area.sh - b.area.ch, areaAfter: a.area.top, menuBefore: b.menu.top, menuAfter: a.menu.top, headingInView: a.heading && a.heading.inView, activeInView: a.active && a.active.inView});
            }
            await shot(page, `sweep-end-${suffix}`, {viewport: true});
        });

        await leg('nested', async (f) => {
            await open(sub.submissionId);
            const cases = [
                ['Activity Log', null, /^Activity Log$/],
                ['Library', null, /^(Submission )?Library$/],
                ['Assign participant', isOPS ? 'Production' : 'Copyediting', /^Assign$/],
                ['Contributor', 'Contributors', /^Add Contributor$/],
                ['Discussion', isOPS ? 'Production' : 'Review Round 3', null],
                ['Galley or format', app.name === 'omp' ? 'Publication Formats' : 'Galleys', /^Add (galley|publication format)$/i],
                ...(isOPS ? [] : [['Reviewer', 'Review Round 3', /^Add Reviewer$/]]),
            ];
            for (const [name, entry, button] of cases) {
                const row = (f[name] = {});
                try {
                    if (entry) { await press(entry); await idle(page); }
                    const b = (name === 'Discussion' ? page.locator('button, a').filter({hasText: /^\s*Add( discussion)?\s*$/i}) : page.getByRole('button', {name: button}).or(page.getByRole('link', {name: button}))).filter({visible: true}).last();
                    if (!(await b.waitFor({timeout: 6000}).then(() => true, () => false))) { row.skipped = 'no button'; continue; }
                    await b.scrollIntoViewIfNeeded();
                    const before = await read(page);
                    await b.click(); await until(1, '>'); await idle(page);
                    const during = await read(page);
                    row.opened = during.map((d) => ({title: d.title, box: d.box, area: d.area}));
                    await shot(page, `nested-${name.replace(/ /g, '-')}-${suffix}`, {viewport: true});
                    // The upper window scrolls by itself; the workflow under it stays put.
                    const top = page.locator('.pkp-modal-scroll-container').last();
                    row.upperScroll = await top.evaluate((c) => { c.scrollTop = c.scrollHeight; const t = c.scrollTop; c.scrollTop = 0; return t; });
                    const w = await wf(page);
                    row.workflowUnder = {before: before[0].area.top, during: w.area.top, menuBefore: before[0].menu.top, menuDuring: w.menu.top};
                    if (name === 'Discussion') {
                        const att = page.locator('[role="dialog"]').last().getByRole('button', {name: /Attach/}).filter({visible: true}).first();
                        if (await att.count()) {
                            const n = await count(); await att.click();
                            row.level3 = await until(n, '>').then(async () => { await idle(page); const r = (await read(page)).map((d) => ({title: d.title, box: d.box})); await shot(page, `nested-level3-${suffix}`, {viewport: true}); await closeTop(); return r; }, () => 'no third window');
                        }
                    }
                    while ((await count()) > 1) await closeTop();
                    const after = await wf(page);
                    row.afterClose = {area: after.area.top, menu: after.menu.top, menuBox: `${after.menu.y}-${after.menu.b}`, active: after.active};
                    // The menu used again after the window closed.
                    await scrollArea(page, -1);
                    const scrolled = (await wf(page)).area.top;
                    const next = entry === 'Contributors' ? 'References' : 'Contributors';
                    const target = (await nav().getByRole('link', {name: next, exact: true}).filter({visible: true}).count()) ? next : 'Contributors';
                    await press(target); await idle(page);
                    const n2 = await wf(page);
                    row.thenPicked = {entry: target, from: scrolled, area: n2.area.top, headingInView: n2.heading && n2.heading.inView, active: n2.active};
                } catch (e) { row.error = fold(e.message).slice(0, 250); await shot(page, `nested-${name.replace(/ /g, '-')}-error-${suffix}`, {viewport: true}).catch(() => {}); await open(sub.submissionId); }
            }
        });

        if (!is35) await leg('version', async (f) => {
            await open(pub.submissionId);
            const link = nav().getByRole('link', {name: 'Create New Version', exact: true}).last();
            await scrollArea(page, -1); await link.scrollIntoViewIfNeeded();
            f.before = await wf(page);
            await link.click(); await until(1, '>'); await idle(page);
            f.during = await read(page);
            await shot(page, `version-window-${suffix}`, {viewport: true});
            const d = page.locator('[role="dialog"]').filter({visible: true}).last();
            f.buttons = (await d.getByRole('button').allInnerTexts()).map(fold);
            const sel = d.locator('select'); for (let i = 0; i < await sel.count(); i++) await sel.nth(i).selectOption({index: 1}).catch(() => {});
            await d.getByRole('button', {name: /Confirm|Create|Save|Yes|OK/}).last().click();
            await until(1, '<='); await idle(page); await page.waitForTimeout(1000);
            f.after = await wf(page);
            f.labels = (await nav().locator('a').filter({visible: true}).allInnerTexts()).map(fold);
            await shot(page, `version-after-${suffix}`, {viewport: true});
        });

        await leg('sizes', async (f) => {
            await open(isOPS ? pub.submissionId : sub.submissionId);
            for (const [w, h] of [[1280, 720], [1920, 1080], [1024, 768], [640, 512], [1280, 2000]]) {
                await page.setViewportSize({width: w, height: h}); await page.waitForTimeout(400);
                await scrollArea(page, 0);
                const r = await wf(page);
                const x = Math.min(r.menu.x + 60, w - 5); const y = r.menu.y + Math.min(60, r.menu.h / 2);
                await page.mouse.move(x, y);
                for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 200); await page.waitForTimeout(30); }
                await page.waitForTimeout(200);
                const e = await wf(page);
                const last = await nav().locator('a').filter({visible: true}).last().boundingBox();
                f[`${w}x${h}`] = {area: r.area, menu: r.menu, menuBottomAtTop: r.menu.b <= r.area.b, wheel: {menuTop: e.menu.top, areaTop: e.area.top, menuY: e.menu.y, lastEntryShown: last.y >= e.area.y - 1 && last.y + last.height <= Math.min(e.area.b, e.menu.b) + 1}};
                await shot(page, `sizes-${w}x${h}-${suffix}`, {viewport: true});
            }
        });

        await leg('rtl', async (f) => {
            await open(isOPS ? pub.submissionId : sub.submissionId);
            await page.evaluate(() => { document.documentElement.dir = 'rtl'; }); await page.waitForTimeout(400);
            await scrollArea(page, -1); f.end = await wf(page);
            await shot(page, `rtl-${suffix}`, {viewport: true});
        });

        await leg('deep', async (f) => {
            await open(isOPS ? pub.submissionId : sub.submissionId);
            const last = (await nav().locator('a').filter({visible: true}).allInnerTexts()).map(fold).filter((l) => !/^Create New Version$/.test(l)).pop();
            await press(last); await idle(page);
            const key = new URL(page.url()).searchParams.get('workflowMenuKey');
            await open(isOPS ? pub.submissionId : sub.submissionId, key);
            const r = await wf(page);
            f.entry = last; f.key = key; f.area = r.area.top; f.active = r.active; f.menu = r.menu; f.heading = r.heading;
        });

        await leg('jump', async (f) => {
            const sid = sub.submissionId;
            await open(sid);
            const labels = (await nav().locator('a').filter({visible: true}).allInnerTexts()).map(fold);
            f.rows = [];
            const picks = (process.env.JUMP || 'Copyediting,Production,Audience,Title & Abstract,Contributors,Metadata,Galleys,Publication Formats,Permissions & Disclosure').split(',').filter((l) => labels.includes(l));
            for (const label of picks) {
                await open(sid);
                const link = nav().getByRole('link', {name: label, exact: true}).filter({visible: true}).last();
                const at = async () => { const b = await link.boundingBox(); return {y: Math.round(b.y), h: b.height, x: b.x}; };
                const area = (await wf(page)).area;
                await page.mouse.move(area.x + 100, area.y + 120);
                // Wheel just far enough to bring the entry on screen, as a user would.
                for (let i = 0; i < 20 && (await at()).y + 40 > area.b - 10; i++) { await page.mouse.wheel(0, 40); await page.waitForTimeout(60); }
                const b = await at(); const before = await wf(page);
                await page.mouse.move(b.x + 80, b.y + b.h / 2); await page.waitForTimeout(100);
                await page.mouse.down(); await page.waitForTimeout(60); const mid = await at();
                await page.mouse.up(); await idle(page); await page.waitForTimeout(400);
                const a = await at(); const after = await wf(page);
                f.rows.push({label, selected: after.active && after.active.label, y: [b.y, mid.y, a.y], menu: [before.menu.top, after.menu.top], area: [before.area.top, after.area.top], focus: await page.evaluate(() => { const e = document.activeElement; const r = e.getBoundingClientRect(); return `${e.tagName} ${e.getAttribute('role')} h${Math.round(r.height)}`; })});
                if (/^Title/.test(label)) {
                    // A version (main) or the group folded and unfolded, the content scrolled to its end.
                    const group = nav().locator('a').filter({visible: true, hasText: /^\s*(Unassigned version.*|Publication|Preprint)\s*$/}).last();
                    f.fold = [];
                    for (let k = 0; k < 2; k++) {
                        await scrollArea(page, -1); const g = await group.boundingBox(); const w0 = await wf(page);
                        if (g.y < w0.menu.y) break;
                        await page.mouse.click(g.x + 80, g.y + g.height / 2); await page.waitForTimeout(900);
                        const w1 = await wf(page); const g1 = await group.boundingBox();
                        f.fold.push({area: [w0.area.top, w1.area.top], menu: [w0.menu.top, w1.menu.top], groupY: [Math.round(g.y), Math.round(g1.y)]});
                    }
                }
                if (label === 'Title & Abstract') await shot(page, `jump-after-${suffix}`, {viewport: true});
            }
        });

        await leg('keys', async (f) => {
            await open(isOPS ? pub.submissionId : sub.submissionId);
            await nav().locator('[data-pc-section="header"]').filter({visible: true}).last().focus();
            f.steps = [];
            for (let i = 0; i < 26; i++) {
                await page.keyboard.press('ArrowDown'); await page.waitForTimeout(60);
                f.steps.push(await page.evaluate(() => {
                    const n = document.querySelector('.pkp-modal-scroll-container nav'); const c = n.closest('.pkp-modal-scroll-container').getBoundingClientRect(); const m = n.firstElementChild.getBoundingClientRect();
                    const id = document.activeElement.getAttribute('aria-activedescendant'); const el = (id && document.getElementById(id)) || document.activeElement; const a = el.querySelector('a') || el; const r = a.getBoundingClientRect();
                    return {label: a.innerText.trim().slice(0, 30), shown: r.top >= Math.max(c.top, m.top) - 1 && r.bottom <= Math.min(c.bottom, m.bottom) + 1};
                }));
            }
            await shot(page, `keys-${suffix}`, {viewport: true});
        });
    } finally {
        R.pageErrors = errors;
        fs.writeFileSync(outFile(`result-${app.name}.json`), JSON.stringify(R, null, 1));
        await close();
    }
});
