// U20 drift sweep 2026-12-31, chunk SW2: what the kept K3, I1221 and INC1204 scripts did not reach on the tags of a
// published item's page. Spec: docs/specs/U20-search-engine-metadata-and-analytics.md, the two tag tables of Fields and
// Rules 12, 14, 16, 17. Nothing is read from another script; every part seeds its own scratch context.
//
//   PART=identity (three apps)  the journal's name, initials or abbreviation and ISSNs in the tags, before and after the
//        Masthead is changed on screen (pkp/pkp-lib#7527's stamp). Two contexts: V0 (DOI Versioning "No") and V1 ("Yes",
//        the default of a preprint server). In each: "Old One" and "Old Two" published under the old name; the Masthead
//        renamed (OJS: abbreviation and "Print ISSN" too; OPS: abbreviation); both read again; "New Three" published after
//        the save and read; OJS "Online ISSN" saved, "New Four" published and read. Then on screen a new MAJOR version of
//        "Old One" and a new MINOR version of "Old Two", each published and read.
//   PART=edge (three apps)  on an unpublished item: its page's tags as the manager previews it; an "Organization or group"
//        and an "Anonymous" contributor added on screen; "Prefix" typed; published on screen; read signed out. OJS: "Pages"
//        "5", then "ii-ix, 9, 15-18", then emptied, beside "Article Number" "e7". OJS, OPS: a galley at a remote address.
//   PART=chapfile (OMP)  a chapter file's view page and the chapter's page with chapter dates on, then off.
//   PART=press (OMP)  an edited volume on a press that gives books DOIs and chapters none: a chapter on its own page with a
//        "License URL" of its own and an HTML file, a chapter without its own page holding a PDF file, a whole-book PDF with
//        an ISBN; the tags of each page, and each address of a file tag opened signed out. Then a press with "Users must be
//        registered and log in to view open access content.": the book's tags and each file address opened signed out.
//   PART=filedoi (OMP)  a press giving DOIs to books, chapters and files, and one giving them to books and chapters alone:
//        the identifier tags of the book's, the chapters' and the files' pages, the formats having "URL Path"s. Then, on
//        the second press, a second PDF file uploaded into the format that has an ISBN: "citation_isbn" and the file tags.
//   PART=chapdoi (OMP)  a chapter that has a DOI: its "Show this chapter on its own page…" box unticked and saved, the window
//        reopened, the sitemap and the chapter's page read signed out. A series with a "Print ISSN" alone: the ISSN tags of
//        the book's and the file's pages. A press that asks readers to log in for open access content: a file as its Reader.
// PART= narrows (default all). Run twice, each run seeds afresh:
//   PROBE_FEATURE=sweep-1231 PROBE_AGENT=ccSW2 PROBE_RUN=r1 bin/app-lock.sh shared ojs -- node bin/probe.js ojs shared/playwright/checks/U20/SW1231/sw1231.js
//   (the same for omp and ops, then PROBE_RUN=r2)
// Outputs: sw2-facts-<app>.json and sw2-<part>-<nn>-<step>-<app>.json under the run's output folder.
// No assertions: the script records, the reader judges.
const {forEachApp, launch, signIn, screen, shot, record, note, idle, tag} = require('../../../probe');

const PARTS = (process.env.PART || 'identity,edge,chapfile,press,filedoi,chapdoi').split(',');
const T = 30_000;
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php\//, '');

/** The tags of the page source's head, in source order, as "name[lang]=content". */
function headTags(html) {
    const head = (html.match(/<head[\s\S]*?<\/head>/i) || [''])[0];
    const out = [];
    for (const m of head.matchAll(/<(meta|link)\b[^>]*>/gi)) {
        const attr = (n) => { const x = m[0].match(new RegExp(`\\s${n}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i')); return x ? (x[2] ?? x[3]) : null; };
        const name = attr('name'), rel = attr('rel');
        if (m[1].toLowerCase() === 'meta' && name && /^(citation_|gs_|DC\.|robots$)/i.test(name)) out.push(`${name}${attr('xml:lang') ? `[${attr('xml:lang')}]` : ''}=${attr('content')}`);
        if (m[1].toLowerCase() === 'link' && rel && /^(schema\.DC|canonical)$/i.test(rel)) out.push(`link:${rel}=${attr('href')}`);
    }
    return out;
}
const IDENT = /^(citation_(title|publisher|journal_title|journal_abbrev|issn)|DC\.Source(\.ISSN)?)=/;

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const log = (...a) => console.log(`[sw2 ${app.name} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    const fact = (k, v) => { record('sw2-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 3500)); };
    await app.api.bootstrapProbe(app.contextPath);
    const M = await launch(app), V = await launch(app);
    const page = M.page;
    const bad = [], pageErrors = [];
    for (const pg of [M.page, V.page]) {
        pg.on('response', (r) => { if (r.status() >= 500) bad.push({at: Date.now(), status: r.status(), m: r.request().method(), url: strip(r.url()).slice(0, 180)}); });
        pg.on('pageerror', (e) => pageErrors.push({at: Date.now(), text: flat(e.message, 200), url: strip(pg.url())}));
        pg.on('dialog', async (d) => { await d.accept().catch(() => {}); });
    }
    let N = 0;
    const snap = async (name, facts, {pg = page, png = false} = {}) => {
        let s;
        try { s = await screen(pg); } catch (e) { s = {url: pg.url(), screenError: flat(e.message, 200)}; }
        if (facts) s.facts = facts;
        const n = `sw2-${String(++N).padStart(3, '0')}-${name}`;
        record(n, s);
        if (png) await shot(pg, n).catch(() => {});
        return n;
    };
    const step = async (name, fn) => {
        const o = {}, t0 = Date.now();
        log('==', name);
        try { await fn(o); } catch (e) { o.FAILED = flat(e.stack || e, 1200); await snap(`zz-failed-${name}`, null, {png: true}).catch(() => {}); }
        const since = (a) => a.filter((x) => x.at >= t0).map(({at, ...x}) => x);
        if (since(bad).length || since(pageErrors).length) o.crashes = {server: since(bad), script: since(pageErrors)};
        fact(name, o);
        return o;
    };
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);
    const itemPath = (id) => (isOJS ? `/article/view/${id}` : isOMP ? `/catalog/book/${id}` : `/preprint/view/${id}`);
    /** The address opened in a browser (the signed-out one by default); the navigation's own answer is the page source. */
    async function source(name, url, {pg = V.page, png = false} = {}) {
        const resp = await pg.goto(url).catch((e) => ({err: flat(e.message, 200)}));
        await idle(pg).catch(() => {});
        const tags = headTags(resp && resp.text ? await resp.text().catch(() => '') : '');
        const names = await pg.locator('.item.authors .name, .authors .name, .item.authors li').allInnerTexts().then((a) => a.map((x) => flat(x, 120))).catch(() => []);
        const links = await pg.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim().slice(0, 60), href: a.getAttribute('href')})).filter((a) => /\/catalog\/view\/|\/chapter\/|obj_galley|\/(article|preprint)\/view\/.+\/\d+$/.test(a.href))).catch(() => []);
        const o = {status: resp && resp.status ? resp.status() : resp, landed: strip(pg.url()), h1: flat(await pg.locator('h1').first().innerText({timeout: 1500}).catch(() => ''), 160), names, tags, links};
        o.snap = await snap(name, {source: o}, {pg, png});
        return o;
    }
    const ident = (o) => ({status: o.status, h1: o.h1, ident: o.tags.filter((t) => IDENT.test(t)), snap: o.snap});

    // ------------------------------------------------------------------ workflow helpers (K3's)
    const wf = () => page.locator('[role="dialog"]:visible').first();
    const controls = () => page.locator('[data-cy="workflow-controls-right"]');
    async function openPub(ctx, sid, pub, entry) {
        await page.goto(cu(ctx, `/dashboard/editorial?workflowSubmissionId=${sid}&workflowMenuKey=publication_${pub}_titleAbstract`)).catch(() => {});
        await idle(page).catch(() => {});
        await wf().waitFor({timeout: T}).catch(() => {});
        await page.waitForFunction(() => !document.body.innerText.includes('Loading'), null, {timeout: 15_000}).catch(() => {});
        await sleep(900);
        if (entry) {
            const l = wf().getByRole('link', {name: entry, exact: true}).last();
            await l.waitFor({state: 'visible', timeout: T});
            await l.click();
            await idle(page); await sleep(900);
        }
    }
    async function save(form) {
        const r = page.waitForResponse((x) => /\/api\/v1\//.test(x.url()) && ['POST', 'PUT'].includes(x.request().method()), {timeout: T}).catch(() => null);
        await form.getByRole('button', {name: 'Save', exact: true}).last().click();
        const resp = await r;
        await page.locator('[role="status"]:has-text("Saved")').first().waitFor({state: 'visible', timeout: 10_000}).catch(() => {});
        await sleep(500); await idle(page);
        return {status: resp ? resp.status() : null, errors: await page.locator('.pkpFieldError').allInnerTexts().catch(() => [])};
    }
    const fillVersion = async (scope, minor) => {
        const stage = scope.locator('select[name="versionStage"]');
        if (await stage.isVisible().catch(() => false) && !(await stage.inputValue())) await stage.selectOption(isOPS ? 'AO' : 'VoR').catch(() => {});
        const kind = scope.locator('select[name="versionIsMinor"]');
        if (await kind.isVisible().catch(() => false)) { if (minor !== undefined || !(await kind.inputValue())) await kind.selectOption(String(!!minor)).catch(() => {}); }
        return scope.locator('select').evaluateAll((els) => els.map((s) => `${s.name}: ${s.selectedOptions[0] ? s.selectedOptions[0].innerText.trim() : ''}`)).catch(() => []);
    };
    async function newVersion(name, minor) {
        const link = page.getByRole('link', {name: 'Create New Version', exact: true}).or(page.getByRole('button', {name: 'Create New Version', exact: true})).first();
        await link.waitFor({state: 'visible', timeout: T}); await sleep(1200);
        await link.click();
        const w = page.getByRole('dialog').filter({has: page.locator('select[name="versionStage"]')}).last();
        await w.locator('select[name="versionStage"]').waitFor({state: 'visible', timeout: T});
        await idle(page); await sleep(800);
        const chosen = await fillVersion(w, minor);
        await snap(`${name}-window`, {chosen});
        const r = page.waitForResponse((x) => /\/publications\/\d+\/version/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null);
        await w.getByRole('button', {name: 'Confirm', exact: true}).click();
        const resp = await r;
        const body = resp ? await resp.json().catch(() => ({})) : {};
        await w.waitFor({state: 'detached', timeout: T}).catch(() => {});
        await idle(page);
        return {chosen, status: resp && resp.status(), id: body.id, number: `${body.versionStage || ''} ${body.versionMajor}.${body.versionMinor}`};
    }
    async function publish(name) {
        const button = controls().getByRole('button', {name: /^(Schedule For Publication|Publish|Post)$/}).first();
        await button.waitFor({state: 'visible', timeout: T}); await sleep(900);
        await button.click();
        const panel = page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).last();
        const confirm = page.getByRole('dialog').filter({hasText: /Are you sure you want to|make this catalog entry public|requirements have been met/}).last();
        // the panel's own wrapper has no size: its boxes tell that it is open
        const boxes = panel.locator('select[name="versionStage"], input[name="assignment"]').first();
        await boxes.or(confirm).first().waitFor({state: 'visible', timeout: T});
        await idle(page); await sleep(1500);
        if (await boxes.isVisible().catch(() => false)) {
            await fillVersion(panel);
            if (isOJS) {
                const none = panel.getByRole('radio', {name: "Don't Assign To An Issue"});
                if (await none.isVisible().catch(() => false)) await none.check();
            }
            await sleep(400);
            await snap(`${name}-panel`);
            await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
            await confirm.waitFor({state: 'visible', timeout: T});
        }
        await idle(page); await sleep(600);
        const w = page.waitForResponse((r) => /\/publications\/\d+\/publish/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await confirm.getByRole('button', {name: /^(Publish|Post)$/}).last().click();
        const r = await w;
        await controls().getByRole('button', {name: /^(Unpublish|Unpost|Unschedule)$/}).first().waitFor({timeout: T}).catch(() => {});
        await idle(page);
        return {status: r ? r.status() : null, snap: await snap(`${name}-published`, null, {png: true})};
    }
    const users = (p) => [
        {username: `${p}mg`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'},
        {username: `${p}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author'},
    ];

    // ================================================================== identity
    if (PARTS.includes('identity')) {
        for (const [key, versioning] of [['V0', false], ['V1', true]]) {
            const p = tag(`sw2${key.toLowerCase()}`);
            const S = {path: p, items: {}};
            const seedItem = async (k, title) => {
                const r = await app.api.createSubmission({tag: `${p}${k}`, context: p, submitter: `${p}au`, title, published: true,
                    ...(isOMP ? {publicationFormats: [{name: 'PDF', file: 'article.pdf'}]} : {})});
                S.items[k] = {id: r.submissionId, pub: r.publicationId};
            };
            const read = async (k, when) => {
                const o = await source(`${key}-${when}-${k}`, cu(p, itemPath(S.items[k].id)));
                const out = ident(o);
                if (isOMP) {
                    const link = o.links.find((l) => /\/catalog\/view\//.test(l.href));
                    if (link) out.filePage = ident(await source(`${key}-${when}-${k}-file`, new URL(link.href, app.url('/')).href)).ident;
                }
                return out;
            };
            const s = await step(`identity-${key}-seed`, async (o) => {
                const c = await app.api.createContext({tag: p, context: {name: `Old Tides ${key}`, acronym: 'OTD', contactName: 'Paula Principal', contactEmail: `${p}pc@mail.test`}, users: users(p), doiPrefix: '10.1234', doiVersioning: versioning});
                S.path = c.path;
                await seedItem('one', 'Old One'); await seedItem('two', 'Old Two');
                o.path = S.path; o.versioning = versioning; o.items = S.items;
                o.one = await read('one', '1-before'); o.two = await read('two', '1-before');
            });
            if (s.FAILED) continue;
            await signIn(page, `${p}mg`, {contextPath: p}); await idle(page).catch(() => {});
            const masthead = async (name, vals) => {
                await page.goto(cu(p, '/management/settings/context')); await idle(page);
                await page.getByRole('tab', {name: 'Masthead', exact: true}).first().click(); await idle(page); await sleep(900);
                const country = page.locator('[id="masthead-country-control"]');
                if (await country.count() && !(await country.inputValue())) await country.selectOption({label: 'Canada'});
                const filled = {};
                for (const [id, v] of Object.entries(vals)) {
                    const box = page.locator(`[id="masthead-${id}"]`);
                    if (!(await box.count())) { filled[id] = 'no such box'; continue; }
                    await box.fill(v); filled[id] = v;
                }
                const r = await save(page.locator('form').filter({has: page.locator('[id="masthead-name-control-en"]')}).first());
                return {filled, ...r, snap: await snap(`${key}-${name}`)};
            };
            await step(`identity-${key}-renamed`, async (o) => {
                o.save = await masthead('masthead-renamed', {'name-control-en': `New Tides ${key}`, 'acronym-control-en': 'NTD', ...(isOMP ? {} : {'abbreviation-control-en': 'New Td.'}), ...(isOJS ? {'printIssn-control': '0378-5955'} : {})});
                o.one = await read('one', '2-renamed'); o.two = await read('two', '2-renamed');
                await seedItem('three', 'New Three');
                o.three = await read('three', '2-renamed');
            });
            if (isOJS) {
                await step(`identity-${key}-online`, async (o) => {
                    o.save = await masthead('masthead-online', {'onlineIssn-control': '2049-3630'});
                    o.three = await read('three', '3-online');
                    await seedItem('four', 'New Four');
                    o.four = await read('four', '3-online');
                });
            }
            for (const [k, minor] of [['one', false], ['two', true]]) {
                await step(`identity-${key}-${minor ? 'minor' : 'major'}`, async (o) => {
                    await openPub(p, S.items[k].id, S.items[k].pub);
                    o.version = await newVersion(`${key}-${k}`, minor);
                    await openPub(p, S.items[k].id, o.version.id);
                    o.publish = await publish(`${key}-${k}`);
                    o.read = await read(k, '4-version');
                });
            }
            note(`sw2 [${app.name}]: SW1231 identity ${key} context ${p}`);
        }
    }

    // ================================================================== edge
    if (PARTS.includes('edge')) {
        const p = tag('sw2e');
        const S = {};
        const s = await step('edge-seed', async (o) => {
            await app.api.createContext({tag: p, context: {name: 'Edge Tides', acronym: 'EDG', contactName: 'Paula Principal', contactEmail: `${p}pc@mail.test`}, users: users(p)});
            const r = await app.api.createSubmission({tag: `${p}x`, context: p, submitter: `${p}au`, title: 'Salt & <em>sea</em>', abstract: 'Edge abstract.',
                ...(isOJS ? {articleNumber: 'e7'} : {}),
                ...(isOMP ? {} : {galleys: [{label: 'PDF', file: isOJS ? 'article.pdf' : 'preprint.pdf'}, {label: 'Remote PDF', urlRemote: 'https://example.org/remote.pdf'}]})});
            S.id = r.submissionId; S.pub = r.publicationId; o.path = p; o.item = S;
        });
        if (!s.FAILED) {
            await signIn(page, `${p}mg`, {contextPath: p}); await idle(page).catch(() => {});
            await step('edge-preview', async (o) => {
                o.manager = await source('edge-preview-manager', cu(p, itemPath(S.id)), {pg: page, png: true});
                o.visitor = await source('edge-preview-visitor', cu(p, itemPath(S.id)));
            });
            for (const type of ['Organization or group', 'Anonymous']) {
                await step(`edge-contributor-${type.split(' ')[0]}`, async (o) => {
                    await openPub(p, S.id, S.pub, 'Contributors');
                    await wf().getByRole('button', {name: 'Add Contributor', exact: true}).first().click();
                    const d = page.getByRole('dialog').filter({hasText: 'Contributor Type'}).last();
                    await d.getByRole('radio', {name: type, exact: true}).waitFor({timeout: T});
                    await d.getByRole('radio', {name: type, exact: true}).check();
                    await sleep(700);
                    const org = d.locator('[id="contributor-organizationName-control-en"], [id="contributor-organizationName-control"]').first();
                    if (await org.isVisible().catch(() => false)) await org.fill('Tide Collective');
                    const country = d.locator('[id="contributor-country-control"]');
                    if (await country.isVisible().catch(() => false)) await country.selectOption({label: 'Canada'}).catch(() => {});
                    const role = d.locator('input[name="contributorRoles"]').first();
                    if (await role.isVisible().catch(() => false)) await role.check();
                    await snap(`edge-contributor-${type.split(' ')[0]}-form`, null, {png: true});
                    const r = page.waitForResponse((x) => x.url().includes('/contributors') && x.request().method() === 'POST', {timeout: T}).catch(() => null);
                    await d.getByRole('button', {name: 'Save', exact: true}).last().click();
                    const resp = await r;
                    o.status = resp ? resp.status() : null;
                    if (resp && resp.status() >= 400) o.body = flat(await resp.text().catch(() => ''), 500);
                    await idle(page); await sleep(900);
                    o.snap = await snap(`edge-contributor-${type.split(' ')[0]}-saved`, null, {png: true});
                });
            }
            await step('edge-publish', async (o) => {
                await openPub(p, S.id, S.pub);
                await page.locator('[id="titleAbstract-prefix-control-en"]').fill('The');
                o.save = await save(page.locator('form').filter({has: page.locator('[id="titleAbstract-prefix-control-en"]')}).first());
                await openPub(p, S.id, S.pub);
                o.publish = await publish('edge');
                o.read = await source('edge-published', cu(p, itemPath(S.id)), {png: true});
            });
            if (isOJS) {
                for (const [k, pages] of [['one', '5'], ['ranges', 'ii-ix, 9, 15-18'], ['none', '']]) {
                    await step(`edge-pages-${k}`, async (o) => {
                        await openPub(p, S.id, S.pub, 'Publication Settings');
                        const box = page.locator('[id$="-pages-control"]').first();
                        await box.fill(pages);
                        o.save = await save(page.locator('form').filter({has: page.locator('[id$="-pages-control"]')}).first());
                        const r = await source(`edge-pages-${k}`, cu(p, itemPath(S.id)));
                        o.pages = pages; o.tags = r.tags.filter((x) => /page|articleNumber|citation_date|citation_volume/i.test(x)); o.snap = r.snap;
                    });
                }
            }
        }
    }

    // ================================================================== chapfile (OMP)
    if (PARTS.includes('chapfile') && isOMP) {
        const p = tag('sw2c');
        await step('chapfile', async (o) => {
            await app.api.createContext({tag: p, context: {name: 'Chapter Tides', acronym: 'CTD'}, users: users(p)});
            const r = await app.api.createSubmission({tag: `${p}x`, context: p, submitter: `${p}au`, title: 'Tide Book', abstract: 'The book abstract.', published: true, datePublished: '2025-03-15', enableChapterPublicationDates: true,
                publicationFormats: [{name: 'PDF', file: 'article.pdf'}, {name: 'Chapter PDF', file: 'article.pdf'}],
                chapters: [{title: 'Chapter One Tides', abstract: 'The chapter abstract.', page: true, pages: '5-9', authors: [`${p}au`], datePublished: '2025-04-01', files: ['publicationFormats.1']}]});
            const RE = /^(DC\.(Date\.created|Title|Description|Creator|Type|Identifier)|citation_(title|publication_date|abstract))/;
            const reads = async (when) => {
                const book = await source(`chapfile-${when}-book`, cu(p, itemPath(r.submissionId)));
                const out = {book: book.tags.filter((t) => RE.test(t))};
                for (const [k, re] of [['chapterPage', /\/chapter\//], ['wholeFile', new RegExp(`/view/\\d+/${r.publicationFormats[0].id}/`)], ['chapterFile', new RegExp(`/view/\\d+/${r.publicationFormats[1].id}/`)]]) {
                    const l = book.links.find((x) => re.test(x.href));
                    out[k] = l ? (await source(`chapfile-${when}-${k}`, new URL(l.href, app.url('/')).href)).tags.filter((t) => RE.test(t)) : `no link among ${JSON.stringify(book.links)}`;
                }
                return out;
            };
            o.path = p; o.on = await reads('on');
            await signIn(page, `${p}mg`, {contextPath: p}); await idle(page).catch(() => {});
            await page.goto(cu(p, `/dashboard/editorial?workflowSubmissionId=${r.submissionId}&workflowMenuKey=marketing_publicationDates`)); await idle(page); await sleep(1500);
            const radio = wf().getByRole('radio', {name: 'All chapters will use the publication date of the monograph.'});
            await radio.waitFor({timeout: T}); await radio.check();
            o.save = await save(wf().locator('form').filter({has: page.locator('input[name="enableChapterPublicationDates"]')}).first());
            await snap('chapfile-dates-off-saved');
            o.off = await reads('off');
        });
    }

    // ================================================================== press (OMP)
    if (PARTS.includes('press') && isOMP) {
        /** The address opened by a visitor in a fresh page: every hop, and the file saved if one is. */
        const open = async (url) => {
            const pg = await V.page.context().newPage(); const hops = []; let saved = null;
            pg.on('response', (r) => { if (r.request().isNavigationRequest() && r.frame() === pg.mainFrame()) hops.push(`${r.status()} ${strip(r.url())}`); });
            pg.on('download', (d) => { saved = d.suggestedFilename(); d.cancel().catch(() => {}); });
            await pg.goto(url).catch(() => {}); await sleep(1500);
            const o = {url: strip(url), hops, saved, landed: strip(pg.url()), title: flat(await pg.title().catch(() => ''), 120)};
            await pg.close(); return o;
        };
        const fileTags = (t) => t.filter((x) => /^citation_(pdf|fulltext_html)_url=/.test(x));
        const RE = /^(citation_(title|doi|isbn|pdf_url|fulltext_html_url|publisher)|DC\.(Rights|Identifier|Type|Title|Source))/;
        await step('press-volume', async (o) => {
            const p = tag('sw2p'); o.path = p;
            await app.api.createContext({tag: p, context: {name: 'Volume Tides', acronym: 'VTD'}, users: users(p), enableDois: true, doiPrefix: '10.1234', enabledDoiTypes: ['publication'], doiCreationTime: 'publication'});
            const r = await app.api.createSubmission({tag: `${p}x`, context: p, submitter: `${p}au`, title: 'Tide Volume', abstract: 'The book abstract.', published: true, workType: 'editedVolume',
                publicationFormats: [{name: 'PDF', file: 'article.pdf', identificationCodes: [{type: 'ISBN-13 (15)', value: '9780306406157'}]}, {name: 'HTML', file: 'article.html'}, {name: 'Chapter HTML', file: 'article.html'}, {name: 'Second PDF', file: 'replacement.pdf'}],
                chapters: [{title: 'Licensed Tides', page: true, authors: [`${p}au`], licenseUrl: 'https://creativecommons.org/licenses/by/4.0', files: ['publicationFormats.2']}, {title: 'Pageless Tides', authors: [`${p}au`], files: ['publicationFormats.3']}]});
            o.formats = r.publicationFormats;
            const book = await source('press-volume-book', cu(p, itemPath(r.submissionId)), {png: true});
            o.book = book.tags.filter((t) => RE.test(t)); o.links = book.links;
            for (const l of book.links.filter((x) => /\/chapter\/|\/catalog\/view\//.test(x.href))) {
                const x = await source(`press-volume-${l.text.replace(/\W+/g, '') || 'link'}`, new URL(l.href, app.url('/')).href);
                (o.pages = o.pages || {})[`${l.text} ${strip(l.href)}`] = {status: x.status, h1: x.h1, tags: x.tags.filter((t) => RE.test(t))};
            }
            const all = [...fileTags(o.book), ...Object.values(o.pages || {}).flatMap((x) => fileTags(x.tags))];
            o.opened = []; for (const t of [...new Set(all)]) o.opened.push({tag: t.split('=')[0], ...(await open(t.slice(t.indexOf('=') + 1).replace(/&amp;/g, '&')))});
        });
        await step('press-login', async (o) => {
            const p = tag('sw2r'); o.path = p;
            await app.api.createContext({tag: p, context: {name: 'Closed Tides', acronym: 'CLT'}, users: users(p), restrictMonographAccess: true});
            const r = await app.api.createSubmission({tag: `${p}x`, context: p, submitter: `${p}au`, title: 'Closed Book', abstract: 'The book abstract.', published: true, publicationFormats: [{name: 'PDF', file: 'article.pdf'}, {name: 'HTML', file: 'article.html'}]});
            const book = await source('press-login-book', cu(p, itemPath(r.submissionId)), {png: true});
            o.status = book.status; o.landed = book.landed; o.book = book.tags.filter((t) => RE.test(t));
            o.opened = []; for (const t of fileTags(o.book)) o.opened.push({tag: t.split('=')[0], ...(await open(t.slice(t.indexOf('=') + 1).replace(/&amp;/g, '&')))});
            o.linkOpened = []; for (const l of book.links.filter((x) => /\/catalog\/view\//.test(x.href))) o.linkOpened.push({text: l.text, ...(await open(new URL(l.href, app.url('/')).href))});
        });
    }

    // ================================================================== filedoi (OMP)
    if (PARTS.includes('filedoi') && isOMP) {
        const {PublicationFormatsPage} = require('../../../../../apps/omp/playwright/pages/PublicationFormatPages.js');
        const RE = /^(citation_(doi|isbn|pdf_url|issn)|DC\.(Identifier|Title|Source\.ISSN)|DC\.Type)/;
        for (const [key, types] of [['F3', ['publication', 'chapter', 'file']], ['F2', ['publication', 'chapter']]]) {
            const p = tag(`sw2${key.toLowerCase()}`);
            const S = {};
            const readAll = async (when) => {
                const out = {}; const book = await source(`${key}-${when}-book`, cu(p, itemPath(S.id)));
                out.book = book.tags.filter((t) => RE.test(t)); out.links = book.links.map((l) => `${l.text} ${strip(l.href)}`);
                for (const l of book.links) out[`${l.text} ${strip(l.href)}`] = (await source(`${key}-${when}-${l.text.replace(/\W+/g, '') || 'link'}`, new URL(l.href, app.url('/')).href)).tags.filter((t) => RE.test(t));
                return out;
            };
            const s = await step(`filedoi-${key}`, async (o) => {
                await app.api.createContext({tag: p, context: {name: `Number Tides ${key}`, acronym: 'NUT'}, users: users(p), enableDois: true, doiPrefix: '10.1234', enabledDoiTypes: types, doiCreationTime: 'publication',
                    series: [{path: 'both', title: 'Both Series', onlineIssn: '2049-3630', printIssn: '0378-5955'}]});
                const r = await app.api.createSubmission({tag: `${p}x`, context: p, submitter: `${p}au`, title: 'Numbered Book', abstract: 'The book abstract.', published: true, series: 'both',
                    publicationFormats: [{name: 'PDF', file: 'article.pdf', urlPath: 'whole', genre: 'Book Manuscript', identificationCodes: [{type: 'ISBN-13 (15)', value: '9780306406157'}]}, {name: 'Chapter PDF', file: 'article.pdf', urlPath: 'part', genre: 'Chapter Manuscript'}],
                    chapters: [{title: 'Numbered Chapter', page: true, authors: [`${p}au`], files: ['publicationFormats.1']}]});
                S.id = r.submissionId; S.pub = r.publicationId; o.path = p; o.types = types; o.formats = r.publicationFormats;
                o.read = await readAll('1');
            });
            if (s.FAILED || key !== 'F2') continue;
            await step('filedoi-second-file', async (o) => {
                await signIn(page, `${p}mg`, {contextPath: p}); await idle(page).catch(() => {});
                const pf = new PublicationFormatsPage(page, p);
                await pf.gotoEditorial(S.id, S.pub);
                await pf.uploadWithChangeFile('PDF', require('path').resolve(__dirname, '../../../../../apps/omp/playwright/fixtures/files/replacement.pdf'));
                const terms = await pf.openTerms('PDF', 'replacement.pdf'); await terms.choose('openAccess'); await terms.save();
                await snap('filedoi-second-file-uploaded', null, {png: true});
                o.read = await readAll('2');
            });
        }
    }

    // ================================================================== chapdoi (OMP)
    if (PARTS.includes('chapdoi') && isOMP) {
        const {ChaptersPage} = require('../../../../../apps/omp/playwright/pages/ChapterPages.js');
        const RE = /^(citation_(title|doi|issn)|DC\.(Identifier|Title|Source\.ISSN)|DC\.Type|robots)/;
        await step('chapdoi', async (o) => {
            const p = tag('sw2d'); o.path = p;
            await app.api.createContext({tag: p, context: {name: 'Boxed Tides', acronym: 'BXT'}, users: users(p), enableDois: true, doiPrefix: '10.1234', enabledDoiTypes: ['publication', 'chapter'], doiCreationTime: 'publication',
                series: [{path: 'print', title: 'Print Series', printIssn: '0378-5955'}]});
            const r = await app.api.createSubmission({tag: `${p}x`, context: p, submitter: `${p}au`, title: 'Boxed Book', abstract: 'The book abstract.', published: true, series: 'print',
                publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: 'Book Manuscript'}], chapters: [{title: 'Boxed Chapter', page: true, authors: [`${p}au`]}]});
            const chapterUrl = cu(p, `/catalog/book/${r.submissionId}/chapter/${r.chapters[0].id}`);
            const read = async (when) => {
                const book = await source(`chapdoi-${when}-book`, cu(p, itemPath(r.submissionId))); const ch = await source(`chapdoi-${when}-chapter`, chapterUrl);
                const map = await (await V.page.context().request.get(cu(p, '/sitemap'))).text().catch((e) => flat(e.message, 200));
                return {book: book.tags.filter((t) => RE.test(t)), links: book.links.map((l) => `${l.text} ${strip(l.href)}`), chapter: {status: ch.status, tags: ch.tags.filter((t) => RE.test(t))}, sitemap: [...String(map).matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => strip(m[1])).filter((x) => /catalog\/book/.test(x))};
            };
            o.before = await read('1');
            const file = o.before.links.find((l) => /^PDF /.test(l)); if (file) o.file = (await source('chapdoi-file', cu('', '').replace(/\/$/, '') + `/${file.replace(/^PDF /, '')}`)).tags.filter((t) => RE.test(t));
            await signIn(page, `${p}mg`, {contextPath: p}); await idle(page).catch(() => {});
            const pg = new ChaptersPage(page, p); await pg.gotoEditorial(r.submissionId, r.publicationId);
            let w = await pg.list.openEdit('Boxed Chapter'); o.tickedBefore = await w.chapterPageBox().isChecked();
            await snap('chapdoi-window', null, {png: true}); await w.chapterPageBox().uncheck(); await w.save();
            o.after = await read('2');
            await pg.gotoEditorial(r.submissionId, r.publicationId); w = await pg.list.openEdit('Boxed Chapter'); o.tickedReopened = await w.chapterPageBox().isChecked(); await snap('chapdoi-window-reopened', null, {png: true});
        });
        await step('closed-as-reader', async (o) => {
            const p = tag('sw2q'); o.path = p;
            await app.api.createContext({tag: p, context: {name: 'Closed Tides', acronym: 'CLT'}, users: [...users(p), {username: `${p}rd`, roles: ['reader'], givenName: 'Rita', familyName: 'Reader'}], restrictMonographAccess: true});
            const r = await app.api.createSubmission({tag: `${p}x`, context: p, submitter: `${p}au`, title: 'Closed Book', abstract: 'The book abstract.', published: true, publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: 'Book Manuscript'}]});
            await signIn(page, `${p}rd`, {contextPath: p}); await idle(page).catch(() => {});
            const book = await source('closed-reader-book', cu(p, itemPath(r.submissionId)), {pg: page}); const url = book.tags.find((t) => /^citation_pdf_url=/.test(t)).slice('citation_pdf_url='.length);
            const [d] = await Promise.all([page.waitForEvent('download', {timeout: 15_000}).catch(() => null), page.goto(url).catch(() => null)]);
            o.url = strip(url); o.saved = d && d.suggestedFilename(); o.landed = strip(page.url());
        });
    }
    await M.close(); await V.close();
});
