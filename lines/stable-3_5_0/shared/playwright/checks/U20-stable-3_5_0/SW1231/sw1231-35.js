// U20 on stable-3_5_0, drift sweep of 2026-12-31: what the version's kept K1 to K5 left open of the corrections main's spec took
// that day (main's scripts: shared/playwright/checks/U20/SW1231/sw1.js and sw1231.js).
// Spec: lines/stable-3_5_0/docs/specs/U20-search-engine-metadata-and-analytics.md, Fields ("What the sitemap lists", the two tag
// tables), Rules 4 and 12.
//
// PART= one or both (comma separated; default both), each on a scratch context of its own:
//   renamed  an item published under the name "Old Tides" and the initials "OTD", its page's tags read signed out ({OMP} its PDF file's
//            view page too); on Settings > "Masthead" the name "New Tides", the initials "NTD" ({OJS} "Journal Abbreviation" "New Td." and
//            "Print ISSN" 0378-5955 too), saved on screen; the same pages read again. main keeps the old values (pkp/pkp-lib#7527)
//   files    the sitemap's entries of one published item, each followed signed out: {OJS OPS} the galleys PDF, HTML, Word and Remote;
//            {OMP} the formats PDF, HTML, Notes (Markdown), Sale (a priced PDF) and Remote; and the file tags and the links of its page
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r1 PROBE_FEATURE=<feature> PROBE_AGENT=cc35 bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <ojs|omp|ops> lines/stable-3_5_0/shared/playwright/checks/U20-stable-3_5_0/SW1231/sw1231-35.js
// No other script is needed. No assertions: the script records, the reader judges (sw35-facts-<run>-<app>.json, a snapshot per screen).
const {forEachApp, launch, signIn, screen, shot, record, note, idle, tag} = require('../../../probe');

const PARTS = (process.env.PART || 'renamed,files').split(',');
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/127[^/]+/, '').replace(/^\/index\.php\//, '');

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const fact = (k, v) => { record('sw35-facts', {[k]: v}, {merge: true}); console.log(`[sw35 ${app.name}] ${k}`, JSON.stringify(v).slice(0, 4000)); };
    await app.api.bootstrapProbe(app.contextPath);
    const {page, close} = await launch(app); const guest = await launch(app); const g = guest.page;
    const snap = async (name, p) => { record(`sw35-${name}`, await screen(p).catch((e) => ({error: flat(e.message)}))); await shot(p, `sw35-${name}`).catch(() => {}); };
    const part = async (name, fn) => { if (!PARTS.includes(name)) return; const o = {}; try { await fn(o); } catch (e) { o.FAILED = flat(e.stack, 900); await snap(`zz-failed-${name}`, page); } fact(name, o); };
    const issue = {volume: 1, number: 1, year: 2024};
    const world = async (p, name) => { await app.api.createContext({tag: p, context: {name, acronym: 'OTD', country: 'CA'}, users: [{username: `${p}mg`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}, {username: `${p}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author'}],
        ...(isOJS ? {issues: [{...issue, published: true}]} : {}), ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {})}); note(`sw35 [${app.name}]: scratch context ${p}`); };
    const item = (p, title, extra) => app.api.createSubmission({tag: `${p}s`, context: p, submitter: `${p}au`, title, ...(isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}), published: true, ...(isOJS ? {issue} : {}), ...extra});
    const cu = (p, x = '') => app.url(`/index.php/${p}${x}`);
    const itemUrl = (p, id) => cu(p, `${isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/'}${id}`);

    /** A page as the signed-out visitor gets it: the tags of its source that match, and its links to files. */
    const read = async (name, url, re) => {
        const r = await g.goto(url); const html = await r.text(); await idle(g).catch(() => {}); await snap(name, g);
        const tags = [...(html.match(/<head[\s\S]*?<\/head>/i) || [''])[0].matchAll(/<meta name="([^"]+)"[^>]*? content="([^"]*)"/g)].map((m) => `${m[1]}=${rel(m[2])}`).filter((x) => re.test(x));
        const links = await g.locator('a[href]').evaluateAll((l) => l.map((a) => [a.innerText.replace(/\s+/g, ' ').trim().slice(0, 50), a.href]));
        return {status: r.status(), landed: rel(g.url()), h1: flat(await g.locator('h1').first().innerText({timeout: 1500}).catch(() => null), 100), tags, links: links.filter(([, h]) => /\/(article|preprint|catalog)\/(view|download)\/|example\.org/.test(h)).map(([t, h]) => `${t} -> ${rel(h)}`)};
    };

    await part('renamed', async (o) => {
        const RE = /^(citation_(title|journal_title|journal_abbrev|issn|publisher)|DC\.Source(\.ISSN)?)=/;
        const p = tag('sw35r'); o.path = p; await world(p, 'Old Tides');
        const s = await item(p, 'Old One', isOMP ? {publicationFormats: [{name: 'PDF', file: 'article.pdf'}]} : {});
        const both = async (when) => { const x = {item: await read(`renamed-${when}`, itemUrl(p, s.submissionId), RE)}; const f = isOMP && x.item.links.map((l) => l.split(' -> ')[1]).find((l) => /\/catalog\/view\//.test(l)); if (f) x.file = await read(`renamed-${when}-file`, app.url(`/index.php/${f}`), RE); return x; };
        o.before = await both('1-before');
        await signIn(page, `${p}mg`, {contextPath: p}); await page.goto(cu(p, '/management/settings/context')); await idle(page);
        await page.locator('[id="masthead-button"]').first().click(); await idle(page); await sleep(900);
        o.filled = {};
        for (const [id, v] of Object.entries({'name-control-en': 'New Tides', 'acronym-control-en': 'NTD', ...(isOJS ? {'abbreviation-control-en': 'New Td.', 'printIssn-control': '0378-5955'} : {})})) {
            const box = page.locator(`[id="masthead-${id}"]`).last(); if (!(await box.count())) { o.filled[id] = 'no such box'; continue; }
            await box.fill(v); o.filled[id] = v;
        }
        const form = page.locator('form').filter({has: page.locator('[id="masthead-name-control-en"]')}).first();
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\//.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
        await form.getByRole('button', {name: 'Save', exact: true}).click(); o.saved = (await w).status(); await idle(page); await sleep(800);
        o.errors = await form.locator('.pkpFieldError').allInnerTexts(); await snap('renamed-2-masthead-saved', page);
        o.after = await both('3-after');
    });

    await part('files', async (o) => {
        const p = tag('sw35f'); o.path = p; await world(p, 'File Tides'); const x = isOPS ? 'preprint' : 'article';
        const s = await item(p, 'Filed One', isOMP
            ? {publicationFormats: [{name: 'PDF', file: 'article.pdf'}, {name: 'HTML', file: 'article.html'}, {name: 'Notes', file: 'notes.md'}, {name: 'Sale', file: 'replacement.pdf', price: '25'}, {name: 'Remote', urlRemote: 'https://example.org/remote-book'}]}
            : {galleys: [{label: 'PDF', file: `${x}.pdf`}, {label: 'HTML', file: `${x}.html`}, {label: 'Word', file: `${x}.docx`}, {label: 'Remote', urlRemote: 'https://example.org/remote.pdf'}]});
        o.item = await read('files-item', itemUrl(p, s.submissionId), /_url=/);
        const xml = await (await g.request.get(cu(p, '/sitemap'))).text(); o.entries = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => rel(m[1]).replace(p, ''));
        o.followed = [];
        for (const e of o.entries.filter((l) => /\/(article|preprint|catalog)\/(view|download|book)\//.test(l))) {
            // each answer on its own, so nothing is asked of example.org
            const hops = []; let u = cu(p, e);
            for (let i = 0; i < 5 && u; i++) {
                if (!u.startsWith(app.url('/').replace(/\/$/, ''))) { hops.push(`leads to ${u}`); break; }
                const r = await g.request.get(u, {maxRedirects: 0}); const h = r.headers();
                hops.push(`${r.status()} ${(h['content-type'] || '').split(';')[0]}${h['content-disposition'] ? ` [${h['content-disposition']}]` : ''} ${rel(u)}`);
                u = h.location ? new URL(h.location, u).href : null;
            }
            o.followed.push({entry: e, hops});
        }
    });
    await guest.close(); await close();
});
