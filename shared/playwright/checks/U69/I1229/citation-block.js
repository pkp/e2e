// U69 and U13 claim check, chunk I1229 (incidentals of 2026-12-25), OJS, OMP and OPS: the "How to Cite"
// block on an article's, a book's, a chapter's and a preprint's page, "Citation Style Language" on.
// Spec: docs/specs/U13-article-landing-page-and-reading.md Rules 15, 15a; docs/specs/U69-monograph-landing-page.md Rule 19.
//
//   live   the citation's live region: its attributes and what Chromium's accessibility tree says of it, before
//          and after "Chicago" is chosen by keyboard; {OJS} Eidos's own "Cite" window, the same read
//   look   "More Citation Formats", a format and a download of the list, each unfocused and reached with Tab:
//          the computed look, whether one pixel of the element or 6 px around it changes, and a clip of each;
//          the control is the page's other controls reached on the way (their look compared the same way)
//
// This is the only script of the two rows; it seeds its own scratch contexts and reads no other file. No screen
// reader runs here: what one says is not settled by it. Run per app, twice (PROBE_RUN=r1, r2):
//   PROBE_FEATURE=inc-1229 PROBE_AGENT=ccIK1 PROBE_RUN=r1 bin/app-lock.sh shared ojs -- node bin/probe.js ojs shared/playwright/checks/U69/I1229/citation-block.js
// No assertions: facts in citation-facts[-<run>]-<app>.json, the reader judges.
const {forEachApp, launch, screen, shot, record, loc, idle, tag} = require('../../../probe');

const BUTTON = 'button[aria-controls="cslCitationFormats"]';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 200) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

const lookOf = (loc_) => loc_.evaluate((e) => {
    const pick = (s) => Object.fromEntries(['color', 'backgroundColor', 'outlineStyle', 'outlineWidth', 'outlineColor', 'boxShadow', 'textDecorationLine', 'borderTopColor', 'borderBottomColor'].map((k) => [k, s[k]]));
    return {self: pick(getComputedStyle(e)), box: pick(getComputedStyle(e.closest('.citation_formats') || e)), focused: document.activeElement === e, focusVisible: e.matches(':focus-visible')};
});

/** The element's own pixels and 6 px around it, as PNG bytes. */
async function clip(page, el) {
    const b = await el.boundingBox();
    if (!b) return null;
    return page.screenshot({clip: {x: Math.max(0, b.x - 6), y: Math.max(0, b.y - 6), width: b.width + 12, height: b.height + 12}});
}

async function liveNodes(page) {
    const cdp = await page.context().newCDPSession(page);
    try {
        const {nodes} = await cdp.send('Accessibility.getFullAXTree');
        return nodes.filter((n) => (n.properties || []).some((p) => p.name === 'live')).map((n) => ({
            role: n.role && n.role.value, name: flat(n.name && n.name.value, 80),
            live: n.properties.find((p) => p.name === 'live').value.value,
            atomic: (n.properties.find((p) => p.name === 'atomic') || {value: {}}).value.value,
        }));
    } finally {
        await cdp.detach().catch(() => {});
    }
}
const region = (page) => page.locator('#citationOutput').evaluate((e) => ({
    role: e.getAttribute('role'), live: e.getAttribute('aria-live'), atomic: e.getAttribute('aria-atomic'), label: e.getAttribute('aria-label') || e.getAttribute('aria-labelledby'),
    text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 160),
}));

/** Tab from the page's top until `hit` is the focused element; what was passed on the way. */
async function tabTo(page, sel, max = 120) {
    const passed = [];
    for (let i = 1; i <= max; i++) {
        await page.keyboard.press('Tab');
        const at = await page.evaluate((s) => {
            const e = document.activeElement;
            return {hit: e.matches(s), what: `${e.tagName.toLowerCase()} "${(e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40)}"`};
        }, sel);
        if (at.hit) return {tabs: i, passed};
        passed.push(at.what);
    }
    return {tabs: null, passed};
}

forEachApp(async (app) => {
    const facts = {};
    const {page, close} = await launch(app);
    const step = async (name, fn) => {
        try { facts[name] = (await fn()) ?? 'done'; } catch (e) {
            facts[name] = {FAILED: String(e.message || e).slice(0, 500)};
            await shot(page, `citation-${name}-failed`).catch(() => {});
        }
        record('citation-facts', {[name]: facts[name]}, {merge: true});
        console.log(`[${app.name}] ${name}: ${JSON.stringify(facts[name]).slice(0, 700)}`);
    };

    const t = tag('ik1cit');
    const users = [{username: `${t}au`, roles: ['author'], givenName: 'Ada', familyName: 'Alpha'}];
    const plugins = {citationstylelanguageplugin: {enabled: true}};
    const issue = {volume: 1, number: '1', year: 2026};
    const seedOne = async (path, k) => {
        const spec = {tag: `${t}${k}`, context: path, submitter: `${t}au`, title: `Tidal Patterns ${t}`, published: true};
        if (app.name === 'ojs') spec.issue = issue;
        if (app.name === 'omp') spec.chapters = [{title: `Chapter One ${t}`, authors: [`${t}au`], page: true}];
        return app.api.createSubmission(spec).catch(async (e) => {
            if (app.name !== 'omp') throw e;
            record('citation-chapter-seed-refused', {error: String(e.message).slice(0, 600)});
            delete spec.chapters;
            return app.api.createSubmission(spec);
        });
    };
    const ctx = await app.api.createContext({tag: t, users, plugins, ...(app.name === 'ojs' ? {issues: [{...issue, published: true}]} : {})});
    const J = ctx.path || t;
    const sub = await seedOne(J, 's');
    record('citation-seed', {J, sub});
    const item = {ojs: `article/view/${sub.submissionId}`, omp: `catalog/book/${sub.submissionId}`, ops: `preprint/view/${sub.submissionId}`}[app.name];
    const pages = {item: app.url(`/index.php/${J}/en/${item}`)};

    try {
        if (app.name === 'omp') {
            await step('chapterAddress', async () => {
                await page.goto(pages.item);
                await idle(page);
                const href = await page.locator('a[href*="/chapter/"]').first().getAttribute('href', {timeout: 5000}).catch(() => null);
                if (href) pages.chapter = href;
                return href ? new URL(href).pathname : 'no chapter link on the page';
            });
        }
        for (const [name, address] of Object.entries(pages)) {
            await step(`${name}-live`, async () => {
                await page.goto(address);
                await idle(page);
                record(`citation-${name}`, await screen(page));
                await loc(page, `${name} page: "More Citation Formats"`, page.locator(BUTTON));
                await loc(page, `${name} page: the citation's live region`, page.locator('#citationOutput'));
                const out = {before: await region(page), treeBefore: await liveNodes(page)};
                await tabTo(page, BUTTON);
                await page.keyboard.press('Enter');
                await sleep(300);
                await tabTo(page, '#cslCitationFormats a[href*="/chicago"]', 20);
                const answered = page.waitForResponse((r) => /citationstylelanguage\/get\/chicago/.test(r.url()), {timeout: 20_000});
                await page.keyboard.press('Enter');
                out.status = (await answered).status();
                await sleep(800);
                out.after = await region(page);
                out.treeAfter = await liveNodes(page);
                out.focusAfter = await page.evaluate(() => document.activeElement.tagName.toLowerCase());
                record(`citation-${name}-chicago`, await screen(page));
                return out;
            });
            await step(`${name}-look`, async () => {
                await page.goto(address);
                await idle(page);
                const button = page.locator(BUTTON);
                await button.scrollIntoViewIfNeeded();
                await page.mouse.move(2, 2);
                const out = {};
                const compare = async (key, el, reach) => {
                    await el.scrollIntoViewIfNeeded();
                    await sleep(200);
                    const y0 = await page.evaluate(() => window.scrollY);
                    const before = await lookOf(el);
                    const pic0 = await clip(page, el);
                    const way = await reach();
                    await sleep(300);
                    await page.evaluate((y) => window.scrollTo(0, y), y0);
                    await sleep(200);
                    const after = await lookOf(el);
                    const pic1 = await clip(page, el);
                    const changed = {};
                    for (const part of ['self', 'box']) for (const k of Object.keys(before[part])) if (before[part][k] !== after[part][k]) changed[`${part}.${k}`] = [before[part][k], after[part][k]];
                    out[key] = {focused: after.focused, focusVisible: after.focusVisible, changed, pixelsChanged: Buffer.compare(pic0, pic1) !== 0, tabs: way && way.tabs, outline: after.self.outlineStyle};
                    await shot(page, `citation-${name}-look-${key}`, {viewport: true});
                };
                // the control: the first link of the main content, reached the same way
                const first = page.locator('.pkp_structure_main a[href]:visible').first();
                await first.evaluate((e) => e.setAttribute('data-ik1', 'first'));
                await compare('control-first-link', first, () => tabTo(page, '[data-ik1="first"]'));
                await compare('button', button, () => tabTo(page, BUTTON));
                await page.keyboard.press('Enter');
                await sleep(400);
                await compare('format', page.locator('#cslCitationFormats a[href*="/chicago"]').first(), () => tabTo(page, '#cslCitationFormats a[href*="/chicago"]', 20));
                await compare('download', page.locator('#cslCitationFormats a[href*="/ris"]').first(), () => tabTo(page, '#cslCitationFormats a[href*="/ris"]', 20));
                return out;
            });
        }
        if (app.name === 'ojs') {
            await step('eidos', async () => {
                const e = `${t}e`;
                await app.api.createContext({tag: e, users: [{username: `${e}au`, roles: ['author'], givenName: 'Ada', familyName: 'Alpha'}], plugins: {...plugins, eidostheme: {enabled: true}}, theme: 'eidos', issues: [{...issue, published: true}]});
                const s = await app.api.createSubmission({tag: `${e}s`, context: e, submitter: `${e}au`, title: `Reef Notes ${e}`, published: true, issue});
                await page.goto(app.url(`/index.php/${e}/en/article/view/${s.submissionId}`));
                await idle(page);
                const out = {defaultRegion: await page.locator('#citationOutput').count(), liveBefore: await liveNodes(page), attrs: await page.locator('[aria-live]').evaluateAll((els) => els.map((x) => x.outerHTML.slice(0, 160)))};
                const cite = page.getByRole('button', {name: /^Cite/}).first();
                await cite.click();
                await sleep(1200);
                await idle(page);
                record('citation-eidos-window', await screen(page));
                await shot(page, 'citation-eidos-window', {viewport: true});
                const select = page.getByRole('dialog').locator('select').first();
                out.selects = await select.count();
                if (out.selects) {
                    const opt = (await select.locator('option').allInnerTexts()).map((x) => flat(x));
                    out.options = opt;
                    await select.selectOption({label: opt.find((x) => /Chicago/.test(x)) || opt[1]});
                    await sleep(1200);
                    out.windowText = flat(await page.getByRole('dialog').last().innerText(), 400);
                }
                out.liveInWindow = await liveNodes(page);
                out.attrsInWindow = await page.locator('[aria-live]').evaluateAll((els) => els.map((x) => x.outerHTML.slice(0, 160)));
                return out;
            });
        }
    } finally {
        await close();
    }
});
