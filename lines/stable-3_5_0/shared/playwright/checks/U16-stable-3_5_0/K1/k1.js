// U16 on stable-3_5_0, claim check chunk K1: the "Categories" tab: the list, the order, the parent, removing, the keyboard
// (spec lines/stable-3_5_0/docs/specs/U16-categories.md: Purpose 10-27; Fields 50-60, 98, 105-110; Rules 1, 2, 2a, 2b, 3, 3a, 7; Side effects
// 386-391; retired A1, A4, A11, A18, A25; notes a, c, e, i, j, td1, td5, td6, td19).
//
// Six scratch contexts per app and run (tag u16vk1<run>…): T and U, English, no category; M, forty categories, the first with twelve
// sub-categories; L, English and French, "Zoology" › "Birds", "Arts",
// "Science" › "Physics", "Astronomy" ("Arts" and "Astronomy" without a French name), the wizard asking for categories, a published item in all six,
// a submitted one and a draft; P and R, seeded trees with published items, for moving and for removing. PART= one or more of (comma separated,
// default all, this order; `seed` writes outFile('k1-seed.json'), which the others read, so a part alone needs a seed of the same PROBE_RUN,
// and a part that has run once needs a new seed to run again):
//   seed      contexts, users, submissions
//   tab       T and U: the list with 0, 1, 2 and more categories, before and after a reload; every arrow; as Site Administrator and Editor
//   keys      T: the keyboard alone, on the names, arrows, strips, "Order" and "Add Category"
//   place     L: the entry page's boxes ticked, saved and emptied; the author's wizard step
//   unasked   P, whose wizard does not ask: the author's steps to "Review"
//   order     L: "Order", what is off meanwhile, drags, "Cancel ordering", "Done", leaving in the middle; every list of categories
//   french    L: every list in French
//   after     L: a set order, then a category added, a sub-category added, a category edited (four rounds each)
//   parent    P: "Parent Category" for each kind of category; moves, with the tab, "Browse" and the item's page after each
//   remove    R: both questions, "Cancel", Escape, "OK"; every list, the address, the item, mail, tasks; a list gone stale in another tab
//
// Run (each app twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U16-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U16-stable-3_5_0/K1/k1.js
// Facts: k1-facts-<run>-<app>.json; each screen k1-<label>-<run>-<app>.json / .png; parts that died: k1-summary. Helpers: lib.js here.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');
const {T, sleep, flat, kit, visitorLists, visit, boxes} = require('./lib');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'tab', 'keys', 'place', 'unasked', 'order', 'french', 'after', 'parent', 'remove'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const ENTRY = isOJS ? 'Issue' : isOMP ? 'Catalog Entry' : 'Preprint entry';
    const seedFile = outFile('k1-seed.json'); const facts = {}; const parts = {};
    let S = !on('seed') && fs.existsSync(seedFile) ? JSON.parse(fs.readFileSync(seedFile)) : null;
    const {page, close} = await launch(app); const guest = await launch(app); const g = guest.page;
    const K = kit(page, app);
    async function sect(name, fn) {
        if (!on(name)) return; const t0 = Date.now(); const o = {};
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 7).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); await K.snap(`zz-failed-${name}`).catch(() => {}); }
        facts[name] = o; console.log(`[k1 ${RUN}] ${app.name} ${name}`, JSON.stringify(parts[name])); record('k1-facts', facts, {merge: true}); record('k1-summary', parts, {merge: true});
    }
    const at = (ctx, p) => app.url(`/index.php/${ctx}${p}`);
    /** The two lists of categories an editor meets: the entry page's boxes and the submission list's "Filters". */
    async function entry(ctx, sub, lang = 'en', name = ENTRY) {
        await page.goto('about:blank'); await page.goto(at(ctx, `/${lang}/dashboard/editorial?workflowSubmissionId=${sub}`)); await idle(page); await sleep(900);
        const d = page.locator('[role="dialog"]:visible').first(); await d.getByRole('link', {name, exact: true}).last().click(); await idle(page); await sleep(1200); return d;
    }
    async function filters(ctx, lang = 'en', name = 'Filters', snapAs = null) {
        await page.goto('about:blank'); await page.goto(at(ctx, `/${lang}/dashboard/editorial?currentViewId=active`)); await idle(page); await page.getByRole('button', {name, exact: true}).first().click(); await sleep(1200); await idle(page);
        const d = page.locator('[role="dialog"]:visible').last(); if (snapAs) await K.snap(snapAs); return (await d.getByText(/^\s*(Categories|Catégories)\s*$/).count()) ? boxes(d) : 'no Categories';
    }
    const tasks = async () => sql(app, `select count(*) from notifications n join users u using (user_id) where u.username like '${S.t}%'`).trim();

    await sect('seed', async (o) => {
        const t = tag(`u16vk1${RUN}`); const m = {username: `${t}m`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}, w = {username: `${t}w`, roles: ['author'], givenName: 'Wim', familyName: 'Writer'}, e = {username: `${t}e`, roles: ['editor'], givenName: 'Edna', familyName: 'Editor'};
        const mk = async (k, x) => { const r = await app.api.createContext({tag: `${t}${k}`, context: {path: `${t}${k}`, ...(x.context || {})}, users: x.users || [], sidebar: ['browseblockplugin'], plugins: {browseblockplugin: {enabled: true}}, ...(isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}]} : {}), ...(x.categories ? {categories: x.categories} : {}), ...(x.asks ? {submitWithCategories: true} : {})}); return {path: r.path, id: r.contextId}; };
        S = {t}; S.T = await mk('t', {users: isOPS ? [m] : [m, e]}); S.U = await mk('u', {users: [{username: `${t}n`, roles: ['manager']}]});
        const leaf = (path, title) => ({path, title}); const two = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
        S.M = await mk('m', {users: [{...m, username: `${t}mm`}], categories: Array.from({length: 40}, (_, i) => ({path: `c${i + 1}`, title: `Topic ${i + 1}`, ...(i === 0 ? {children: Array.from({length: 12}, (__, j) => ({path: `s${j + 1}`, title: `Part ${j + 1}`}))} : {})}))});
        S.L = await mk('l', {context: two, asks: true, users: [{...m, username: `${t}lm`}, {...w, username: `${t}lw`}], categories: [{path: 'zoo', title: {en: 'Zoology', fr_CA: 'Zoologie'}, children: [{path: 'birds', title: {en: 'Birds', fr_CA: 'Oiseaux'}}]}, leaf('arts', 'Arts'), {path: 'sci', title: {en: 'Science', fr_CA: 'Sciences'}, children: [{path: 'phys', title: {en: 'Physics', fr_CA: 'Physique'}}, leaf('astro', 'Astronomy')]}]});
        S.P = await mk('p', {users: [{...m, username: `${t}pm`}, {...w, username: `${t}pw`}], categories: [{...leaf('sci', 'Science'), children: [leaf('phys', 'Physics'), leaf('astro', 'Astronomy')]}, {...leaf('arts', 'Arts'), children: [leaf('paint', 'Painting')]}, leaf('music', 'Music'), leaf('zoo', 'Zoology')]});
        S.R = await mk('r', {users: [{...m, username: `${t}rm`}, {...w, username: `${t}rw`}], categories: [{...leaf('sci', 'Science'), children: [leaf('phys', 'Physics'), leaf('astro', 'Astronomy')]}, leaf('arts', 'Arts'), leaf('music', 'Music'), leaf('bot', 'Botany')]});
        const sub = async (c, k, x) => { const r = await app.api.createSubmission({tag: `${t}${k}`, context: S[c].path, submitter: `${t}${c.toLowerCase()}w`, title: `Item ${k}`, abstract: 'Words.', ...x}); return r.submissionId; };
        S.L.pub = await sub('L', 'lpub', {categories: ['astro', 'phys', 'sci', 'arts', 'birds', 'zoo'], published: true}); S.L.sub = await sub('L', 'lsub', {categories: ['phys', 'arts']}); S.L.draft = await sub('L', 'ldraft', {submitted: false});
        S.P.pub = await sub('P', 'ppub', {categories: ['phys', 'music'], published: true}); S.R.pub = await sub('R', 'rpub', {categories: ['phys', 'arts', 'music'], published: true}); S.R.sub = await sub('R', 'rsub', {categories: ['phys', 'arts', 'music']});
        fs.writeFileSync(seedFile, JSON.stringify(S)); o.seed = S; note(`K1 [${app.name}] ${RUN}: scratch contexts ${t}t, u (no category), l (English and French), p, r`);
    });

    await sect('tab', async (o) => {
        const both = async (c, k) => { const x = {atOnce: await K.read()}; await K.snap(`ta-${k}`); await K.tab(c.path); x.reloaded = await K.read(); x.same = same(x.atOnce, x.reloaded); if (x.same) delete x.atOnce; return x; };
        await signIn(page, `${S.t}m`); await K.tab(S.T.path); o.empty = await K.read(); await K.snap('ta-empty');
        const step = async (c, k, x) => { const r = await K.make(x); o[k] = {ok: {answer: r.answer, closed: r.closed, notices: r.notices, bad: r.bad, rows: r.rows}, ...(await both(c, k))}; o[k].stored = K.stored(c.id); };
        await step(S.T, 'oneTop', {name: 'Zoology', path: 'zoo'}); await step(S.T, 'twoTops', {name: 'Arts', path: 'arts'}); await step(S.T, 'three', {name: 'Science', path: 'sci'}); await step(S.T, 'firstSub', {name: 'Physics', path: 'phys', parent: 'Science'}); await step(S.T, 'secondSub', {name: 'Astronomy', path: 'astro', parent: 'Science'}); await step(S.T, 'lastTop', {name: 'Music', path: 'music'});
        for (const [k, row] of [['childlessTop', K.topRow('Arts')], ['parentTop', K.topRow('Science')], ['sub', K.subRow('Physics')]]) {
            const x = {}; o[k] = x; if (!(await K.arrow(row).count())) { x.arrow = 'none'; continue; } await loc(page, `Categories tab: arrow of a ${k} row`, K.arrow(row));
            await K.arrow(row).click(); await sleep(600); x.open = (await K.read()).lines; await K.snap(`ta-strip-${k}`); await K.arrow(row).click({timeout: 5000}).catch((e) => { x.secondPress = flat(e.message, 120); }); await sleep(600); x.pressedAgain = (await K.read()).lines.filter((l) => l.strip);
        }
        await K.arrow(K.topRow('Arts')).click(); await sleep(500); await K.arrow(K.subRow('Physics')).click(); await sleep(600); o.twoArrows = (await K.read()).lines.filter((l) => l.strip); await K.tab(S.T.path); o.stripsAfterReload = (await K.read()).lines.filter((l) => l.strip);
        await K.topRow('Arts').locator('a.pkp_linkaction_editCategory').click(); await K.ready(); o.nameOpens = flat(await page.locator('[role=dialog]:visible h1').last().innerText()); await K.cancelWindow(); await K.subRow('Physics').getByText('Physics', { exact: true }).click(); await sleep(900); o.subNamePressed = (await page.locator('form#categoryForm:visible').count()) ? 'a window opens' : 'nothing opens';
        const mine = await K.read(); for (const [k, u] of [['admin', 'admin'], ...(isOPS ? [] : [['editor', `${S.t}e`]])]) { await signIn(page, u); await K.tab(S.T.path); const r = await K.read(); o[k] = same(r, mine) ? 'the same list' : r; }
        await loc(page, 'Categories tab: the list', K.box()); await loc(page, 'Categories tab: Order', K.box().getByRole('link', {name: 'Order', exact: true})); await loc(page, 'Categories tab: Add Category', K.box().getByRole('link', {name: 'Add Category', exact: true}));
        await signIn(page, `${S.t}n`); await K.tab(S.U.path); await step(S.U, 'soloTop', {name: 'Solo', path: 'solo'}); await step(S.U, 'soloWithSub', {name: 'Under', path: 'under', parent: 'Solo'}); await signIn(page, `${S.t}mm`); const many = await K.tab(S.M.path); const mr = await K.read(); o.many = {rows: many.length, first: many.slice(0, 14), last: many[many.length - 1], links: mr.topLinks, foot: flat(await K.box().innerText()).slice(-60)};
    });

    await sect('keys', async (o) => {
        await signIn(page, `${S.t}m`); await K.tab(S.T.path);
        const active = () => page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), s = getComputedStyle(e); return `${e.tagName.toLowerCase()} "${e.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)}" ${Math.round(r.width)}x${Math.round(r.height)}${s.outlineStyle !== 'none' || s.boxShadow !== 'none' ? ' marked' : ''}${e.closest('#categoriesContainer') ? '' : ' (outside)'}`; });
        await page.locator('#categories-button').focus(); o.stops = []; for (let i = 0; i < 16; i++) { await page.keyboard.press('Tab'); const a = await active(); o.stops.push(a); if (i && / \(outside\)/.test(a)) break; }
        const focus = async (l) => { await l.focus(); return active(); }; const strips = async () => (await K.read()).lines.filter((l) => l.strip); const windowOpen = async () => { await sleep(1500); await idle(page); return flat(await page.locator('[role=dialog]:visible h1, [data-cy=dialog]:visible h1, [data-cy=dialog]:visible h2').last().innerText({timeout: 1500}).catch(() => 'no window')); };
        const arrow = K.arrow(K.topRow('Arts')); o.arrow = {focus: await focus(arrow)}; await page.keyboard.press('Enter'); await sleep(700); o.arrow.strip = await strips(); o.arrow.focusAfter = await active(); await K.snap('ke-strip', {}, {viewport: true}); await page.keyboard.press('Enter'); await sleep(700); o.arrow.enterAgain = await strips(); await arrow.focus(); await page.keyboard.press('Space'); await sleep(600); o.arrow.space = await strips();
        await K.tab(S.T.path); await K.arrow(K.topRow('Arts')).focus(); await page.keyboard.press('Enter'); await sleep(700); o.toStrip = []; for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); o.toStrip.push(await active()); }
        await K.strip(K.topRow('Arts')).getByRole('link', {name: 'Remove', exact: true}).focus(); await page.keyboard.press('Enter'); o.removeByKey = {window: await windowOpen(), text: flat(await K.question().innerText().catch(() => null)), focus: await active()}; await page.keyboard.press('Escape'); await sleep(900); o.removeByKey.afterEscape = {rows: await K.rows(), focus: await active(), open: await page.locator('[data-cy="dialog"]:visible, [role="dialog"]:visible').count()};
        await K.tab(S.T.path); await K.arrow(K.subRow('Physics')).focus(); await page.keyboard.press('Enter'); await sleep(700); await K.strip(K.subRow('Physics')).getByRole('link', {name: 'Edit', exact: true}).focus(); await page.keyboard.press('Enter'); o.editByKey = await windowOpen(); await K.ready(); await K.cancelWindow();
        await K.topRow('Science').locator('a.pkp_linkaction_editCategory').focus(); await page.keyboard.press('Enter'); o.nameByKey = await windowOpen(); await K.ready(); await K.cancelWindow();
        await K.box().getByRole('link', {name: 'Add Category', exact: true}).focus(); await page.keyboard.press('Enter'); o.addByKey = await windowOpen(); await K.ready(); await K.cancelWindow();
        await K.tab(S.T.path); await K.box().getByRole('link', {name: 'Order', exact: true}).focus(); await page.keyboard.press('Enter'); await sleep(800); o.orderByKey = {finish: (await K.read()).finish, focus: await active(), stops: []}; for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); const a = await active(); o.orderByKey.stops.push(a); if (/ \(outside\)/.test(a)) break; }
        const before = await K.rows(); const cell = K.topRow('Music').locator('td').first(); await cell.evaluate((e) => { e.tabIndex = -1; e.focus(); }); for (const k of ['ArrowUp', 'Space', 'ArrowUp', 'Enter', 'Control+ArrowUp']) await page.keyboard.press(k); await sleep(500); o.orderByKey.moved = same(before, await K.rows()) ? 'nothing moves' : await K.rows();
        await K.box().getByRole('link', {name: 'Cancel ordering', exact: true}).focus(); await page.keyboard.press('Enter'); await sleep(900); o.orderByKey.cancelByKey = (await K.read()).finish; await K.box().getByRole('link', {name: 'Order', exact: true}).focus(); await page.keyboard.press('Enter'); await sleep(700); await K.box().getByRole('link', {name: 'Done', exact: true}).focus(); await page.keyboard.press('Enter'); await sleep(1800); await idle(page); o.orderByKey.doneByKey = {finish: (await K.read()).finish, rowsSame: same(before, await K.rows())};
    });

    await sect('place', async (o) => {
        await signIn(page, `${S.t}lm`); const d = await entry(S.L.path, S.L.sub); o.boxes = await boxes(d); await K.snap('pl-entry'); const field = d.locator('fieldset, .pkpFormField--options').filter({hasText: /^\s*Categories/}).last();
        const save = async () => { const w = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 8000}).catch(() => null); K.badNow(); await d.getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; await idle(page); await sleep(900); const s = await screen(page); return {answer: r ? r.status() : 'nothing sent', notices: s.notices, bad: K.badNow(), foot: flat(await d.locator('.pkpFormPage__footer').last().innerText().catch(() => null))}; };
        const set = async (names) => { for (const l of await field.locator('label').all()) { const want = names.includes(flat(await l.innerText())); const b = l.locator('input'); if ((await b.isChecked()) !== want) await b.click(); } };
        const all = (await boxes(d)).map((x) => x.slice(4)); await set(all); o.all = {save: await save()}; await entry(S.L.path, S.L.sub); o.all.reloaded = await boxes(d); await set([]); o.none = {save: await save()}; await entry(S.L.path, S.L.sub); o.none.reloaded = await boxes(d); await set(['Arts', all.find((x) => /Physics/.test(x))]); o.back = await save();
        const step = () => page.locator('.pkpSteps__step__label--current').innerText().then(flat); await signIn(page, `${S.t}lw`); await page.goto(at(S.L.path, `/en/submission?id=${S.L.draft}`)); await idle(page); await sleep(1200); o.steps = [await step()]; const main = page.locator('main').first();
        for (let i = 0; i < 5; i++) { await page.getByRole('button', {name: 'Continue', exact: true}).click(); await sleep(1500); await idle(page); o.steps.push(await step()); if (/For (the Editors|Readers)/.test(o.steps[o.steps.length - 1])) break; }
        o.wizard = await main.evaluate((m) => { const f = [...m.querySelectorAll('fieldset')].filter((x) => x.getClientRects().length && /^\s*Categories/.test(x.innerText)).pop(); return f ? f.innerText.replace(/\s+/g, ' ').trim() : 'no Categories'; }); await K.snap('pl-wizard'); const pick = main.locator('fieldset:visible').filter({hasText: /^\s*Categories/}).last(); await pick.locator('label', {hasText: /Birds/}).locator('input').check(); await page.getByRole('button', {name: 'Continue', exact: true}).click(); await sleep(2000); await idle(page); const s = await K.snap('pl-review'); o.review = (String(s.text.main).match(/Categories[\s\S]{0,120}/g) || []).map((x) => flat(x, 140));
    });

    await sect('unasked', async (o) => {
        const id = (await app.api.createSubmission({tag: `${S.t}pdraft`, context: S.P.path, submitter: `${S.t}pw`, title: 'Item pdraft', abstract: 'Words.', submitted: false})).submissionId; await signIn(page, `${S.t}pw`); await page.goto(at(S.P.path, `/en/submission?id=${id}`)); await idle(page); await sleep(1200); const step = () => page.locator('.pkpSteps__step__label--current').innerText().then(flat); o.steps = [await step()];
        for (let i = 0; i < 5; i++) { await page.getByRole('button', {name: 'Continue', exact: true}).click(); await sleep(1500); await idle(page); o.steps.push(await step()); const s = await K.snap(`un-${i + 1}`); o[o.steps[o.steps.length - 1]] = /Categories/.test(String(s.text.main)) ? 'Categories' : 'no Categories'; if (/Review/.test(o.steps[o.steps.length - 1])) break; }
    });

    /** Every list of categories on L, as one object. */
    const lists = async (snapAs = null) => { const o = {tab: await K.tab(S.L.path)}; const d = await entry(S.L.path, S.L.sub); o.entry = await boxes(d); o.filters = await filters(S.L.path, 'en', 'Filters', snapAs); Object.assign(o, await visitorLists(g, app, S.L.path, {item: S.L.pub, parent: 'sci'})); return o; };
    await sect('order', async (o) => {
        await signIn(page, `${S.t}lm`); o.before = await lists('or-filters'); await K.tab(S.L.path); await K.arrow(K.topRow('Arts')).click(); await sleep(500); await K.order(); o.mode = await K.read(); await K.snap('or-mode'); o.off = {};
        const windowAfter = async (l) => { K.sentNow(); await l.click({timeout: 3000, force: true}).catch((e) => flat(e.message, 80)); await sleep(1200); const n = await page.locator('form#categoryForm:visible').count(); const r = {window: n > 0, sent: K.sentNow(), strips: (await K.read()).lines.filter((x) => x.strip)}; if (n) { await K.ready(); await K.cancelWindow(); } return r; };
        o.off.addCategory = await windowAfter(K.box().getByText('Add Category', {exact: true})); o.off.name = await windowAfter(K.topRow('Science').locator('a.pkp_linkaction_editCategory')); if (await K.arrow(K.topRow('Arts')).count()) o.off.arrow = await windowAfter(K.arrow(K.topRow('Arts'))); if ((await K.strip(K.topRow('Arts')).locator('a:visible').count())) o.off.remove = await windowAfter(K.strip(K.topRow('Arts')).locator('a').first()); if (await page.locator('[data-cy="dialog"]:visible').count()) { o.off.questionOpened = true; await K.answer('Cancel'); }
        const start = async () => { if (!(await K.read()).finish.length) await K.order(); };
        await K.tab(S.L.path); const r0 = await K.rows(); await start(); o.cancelUndragged = {...(await K.finish('Cancel ordering')), read: (await K.read()).lines.map((l) => l.row || l.line || l)}; await K.tab(S.L.path); await start(); o.drags = {}; o.drags.scienceUp = await K.drag(K.topRow('Science'), K.topRow('Zoology'), {snapAs: 'or-dragging'}); o.drags.astronomyUp = await K.drag(K.subRow('Astronomy'), K.subRow('Physics')); o.drags.physicsToBirds = await K.drag(K.subRow('Physics'), K.subRow('Birds')); o.drags.physicsBelowAll = await K.drag(K.subRow('Physics'), K.topRow('Arts'), {after: true}); await K.snap('or-dragged');
        o.cancel = await K.finish('Cancel ordering'); o.cancel.asBefore = same(o.cancel.rows, r0); o.cancel.read = (await K.read()).lines; await K.snap('or-cancelled'); o.cancel.reloaded = same(await K.tab(S.L.path), r0);
        await start(); await K.drag(K.topRow('Science'), K.topRow('Zoology')); await K.drag(K.subRow('Astronomy'), K.subRow('Physics')); o.set = await K.rows(); o.done = await K.finish('Done'); o.done.read = (await K.read()).lines; await K.snap('or-done'); o.after = await lists(); o.storedAfter = K.stored(S.L.id); o.control = await K.tab(S.L.path);
        await start(); const wanted = await K.rows(); await K.drag(K.topRow('Arts'), K.topRow('Science')); const moved = await K.rows(); K.asked(); await page.locator('#masthead-button').click(); await sleep(900); o.leave = {moved: !same(moved, wanted), otherTab: {asked: K.asked(), question: await page.locator('[data-cy="dialog"]:visible').count()}}; await page.locator('#categories-button').click(); await sleep(900); o.leave.backOnTab = {finish: (await K.read()).finish, rows: await K.rows()}; await page.goto(at(S.L.path, '/management/settings/website')); await idle(page); o.leave.pageLeft = K.asked(); o.leave.then = same(await K.tab(S.L.path), wanted);
    });

    await sect('french', async (o) => {
        await signIn(page, `${S.t}lm`); await K.tab(S.L.path, '/fr_CA'); o.tab = await K.rows(); const fr = await K.read(); o.words = {heading: fr.heading, links: fr.topLinks, columns: fr.columns.map((c) => c.text), lines: fr.lines.slice(0, 4)}; await K.order(); o.words.finish = (await K.read()).finish; await K.snap('fr-tab'); o.english = await K.tab(S.L.path, '/en'); Object.assign(o, await visitorLists(g, app, S.L.path, {lang: 'fr_CA', item: S.L.pub, parent: 'sci'})); await shot(g, 'k1-fr-subcategories');
        await page.goto('about:blank'); await page.goto(at(S.L.path, `/fr_CA/dashboard/editorial?workflowSubmissionId=${S.L.sub}`)); await idle(page); await sleep(900); const d = page.locator('[role="dialog"]:visible').first(); const links = (await d.getByRole('link').allInnerTexts()).map((x) => flat(x)); o.menu = links; const want = links.filter((x) => (isOJS ? /^Numéro$/ : isOMP ? /catalogue/i : /pré(publication|impression)|preprint|entrée/i).test(x)).pop(); if (want) { await d.getByRole('link', {name: want, exact: true}).last().click(); await idle(page); await sleep(1200); o.entry = await boxes(d).catch((e) => flat(e.message, 100)); await K.snap('fr-entry'); }
        await page.goto('about:blank'); await page.goto(at(S.L.path, '/fr_CA/dashboard/editorial?currentViewId=active')); await idle(page); await page.getByRole('button', {name: /^(Filtres|Filters)$/}).first().click(); await sleep(1200); o.filters = await boxes(page.locator('[role="dialog"]:visible').last()).catch((e) => flat(e.message, 100)); await K.snap('fr-filters'); await page.goto(at(S.L.path, '/en/management/settings/context')).catch(() => {});
    });

    await sect('after', async (o) => {
        await page.setViewportSize({width: 1280, height: 1800}); // the last row stays in view for the drag
        await signIn(page, `${S.t}lm`); await K.tab(S.L.path); const browse = async () => (await visitorLists(g, app, S.L.path, {})).browse; const lastUnder = (rows, name, parent) => { const r = [...rows]; if (!parent) return [...r, name]; let i = r.indexOf(parent) + 1; while (r[i] && r[i].startsWith('— ')) i++; r.splice(i, 0, `— ${name}`); return r; };
        const setOrder = async () => { await K.order(); const tops = (await K.rows()).filter((x) => !x.startsWith('— ')); await K.drag(K.topRow(tops[tops.length - 1]), K.topRow(tops[0])); const r = await K.finish('Done'); return r.rows; };
        for (const kind of ['top', 'sub', 'edit']) { o[kind] = []; for (let n = 1; n <= 4; n++) {
            await setOrder(); const before = await K.tab(S.L.path); const seen = await browse(); const x = {before, browseFollows: same(seen, before)}; let rows, want;
            if (kind === 'edit') { const e = await K.edit('Zoology'); await K.form().locator('select[name="sortOption"]').selectOption({index: n % 2}); await K.ok(); want = before; } else { const name = `${kind === 'top' ? 'Added' : 'Under'} ${n}`; await K.make({name, path: `${kind}-${n}`, ...(kind === 'sub' ? {parent: 'Science'} : {})}); want = lastUnder(before, name, kind === 'sub' ? 'Science' : null); }
            rows = await K.tab(S.L.path); x.kept = same(rows, want); if (!x.kept) x.rows = rows; x.newOneLast = kind === 'top' ? rows[rows.length - 1] === `Added ${n}` : kind === 'sub' ? rows[lastUnder(rows.filter((r) => r !== `— Under ${n}`), `Under ${n}`, 'Science').indexOf(`— Under ${n}`)] === `— Under ${n}` : undefined; x.browseAfter = same(await browse(), rows); o[kind].push(x);
        } }
        await K.snap('af-end'); o.summary = Object.fromEntries(['top', 'sub', 'edit'].map((k) => [k, `${o[k].filter((x) => x.kept).length} of ${o[k].length} kept`])); await page.setViewportSize({width: 1280, height: 900});
    });

    await sect('parent', async (o) => {
        await signIn(page, `${S.t}pm`); const look = async () => ({tab: await K.tab(S.P.path), ...(await visitorLists(g, app, S.P.path, {item: S.P.pub, parent: 'arts'}))}); o.start = await look(); await K.add(); o.add = await K.parent(); await K.cancelWindow();
        for (const n of ['Science', 'Music', 'Physics']) { await K.edit(n); o[n] = await K.parent(); if (n === 'Science') await K.snap('pa-science'); await K.cancelWindow(); }
        const move = async (k, name, to, paths) => { await K.tab(S.P.path); await K.edit(name); await K.form().locator('select[name="parentId"]').selectOption({label: to}); const r = await K.ok(); o[k] = {closed: r.closed, notices: r.notices, bad: r.bad, atOnce: r.rows, ...(await look())}; o[k].pages = {}; for (const p of paths) o[k].pages[p] = await visit(g, app, S.P.path, p); await K.snap(`pa-${k}`); o[k].stored = K.stored(S.P.id); };
        await move('subToOther', 'Physics', 'Arts', ['phys', 'sci', 'arts']); await move('subToNone', 'Physics', 'None', ['phys', 'arts']); await move('topUnder', 'Music', 'Science', ['music', 'sci']); await move('subBack', 'Music', 'None', ['music']);
        await K.edit('Painting'); await K.form().locator('select[name="parentId"]').selectOption({label: 'None'}); await K.ok(); await K.tab(S.P.path); await K.edit('Arts'); o.artsWithoutSubs = await K.parent(); await K.cancelWindow(); await K.edit('Physics'); await K.form().locator('select[name="parentId"]').selectOption({label: 'Arts'}); await K.cancelWindow(); o.cancelled = await K.tab(S.P.path);
    });

    await sect('remove', async (o) => {
        const since = new Date(); const n0 = await tasks(); await signIn(page, `${S.t}rm`); await K.tab(S.R.path); const head = async () => flat(await page.locator('header').first().innerText()); o.header = await head(); const stateOf = async () => { const x = {tab: await K.tab(S.R.path)}; x.entry = await boxes(await entry(S.R.path, S.R.sub)); x.filters = await filters(S.R.path); Object.assign(x, await visitorLists(g, app, S.R.path, {item: S.R.pub, parent: 'sci'})); await K.tab(S.R.path); return x; };
        o.before = await stateOf(); o.beforePages = {phys: await visit(g, app, S.R.path, 'phys'), arts: await visit(g, app, S.R.path, 'arts')};
        for (const [k, row, path] of [['sub', K.subRow('Physics'), 'phys'], ['top', K.topRow('Arts'), 'arts']]) {
            const x = {}; o[k] = x; x.question = await K.askRemove(row); await K.snap(`re-${k}-question`); x.cancel = await K.answer('Cancel'); await K.tab(S.R.path); await K.askRemove(row); x.escape = await K.answer('Escape'); await K.tab(S.R.path); x.escapeReloaded = await K.rows();
            x.pageKept = await visit(g, app, S.R.path, path); await K.askRemove(row); x.ok = await K.answer('OK'); await K.snap(`re-${k}-gone`); x.read = (await K.read()).lines; x.page = await visit(g, app, S.R.path, path); if (k === 'sub') await shot(g, 'k1-re-address'); x.after = await stateOf(); x.stored = K.stored(S.R.id);
        }
        o.parentHasNoRemove = await K.arrow(K.topRow('Science')).count(); await K.askRemove(K.subRow('Astronomy')); o.lastSub = await K.answer('OK'); o.scienceThen = (await K.read()).lines; await K.tab(S.R.path); o.scienceReloaded = (await K.read()).lines; o.scienceQuestion = await K.askRemove(K.topRow('Science')); o.scienceGone = await K.answer('OK');
        // A list left open while another tab gives "Botany" a sub-category.
        await K.tab(S.R.path); const p2 = await page.context().newPage(); const K2 = kit(p2, app); await K2.tab(S.R.path); await K2.make({name: 'Roses', path: 'roses', parent: 'Botany'}); await p2.close(); o.stale = {shows: await K.rows(), question: await K.askRemove(K.topRow('Botany')), ok: await K.answer('OK')}; await K.snap('re-stale'); o.stale.reloaded = await K.tab(S.R.path); o.stale.stored = K.stored(S.R.id); o.stale.pages = {bot: (await visit(g, app, S.R.path, 'bot')).http, roses: (await visit(g, app, S.R.path, 'roses')).http};
        // Mail and tasks: nothing after adds, an ordering and removals; a lost password is the control that mail arrives.
        await K.tab(S.R.path); await K.make({name: 'Late', path: 'late'}); if ((await K.rows()).length > 1) { await K.order(); await K.finish('Done'); } o.headerThen = await head(); o.tasks = {before: n0, after: await tasks()}; const mail = async (u) => app.mail.count({to: `${u}@mail.test`, since}); o.mail = {manager: await mail(`${S.t}rm`), author: await mail(`${S.t}rw`), otherManager: await mail(`${S.t}lm`)};
        await g.context().clearCookies(); await g.goto(at(S.R.path, '/en/login/lostPassword')); await idle(g); await g.locator('input[name="email"]').fill(`${S.t}rm@mail.test`); await g.locator('form#lostPasswordForm button[type=submit], form.lost_password button[type=submit], form button.submit').last().click(); await idle(g); await sleep(2500); o.mail.control = await mail(`${S.t}rm`);
    });
    await close().catch(() => {}); await guest.close().catch(() => {});
});
