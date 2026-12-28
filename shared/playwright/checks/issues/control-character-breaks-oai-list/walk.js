// Issue report docs/issues/pkp-lib-10996-control-character-breaks-oai-list.md (pkp/pkp-lib#10996):
// a control character pasted into a published item's title is saved, and the OAI-PMH list that holds the
// item is no longer XML a harvester can read; the web feeds and the list of sets fail the same way.
//
// On PKP's default test dataset, `publicknowledge`, through the screens (the kit builds nothing):
//   1  the Dublin Core list asked for as a harvester does (no session): well-formed
//   2  "Antimicrobial resis<U+0002>tance" on the clipboard (the Steps' `copy()` in the console)
//   3  dbarnes: the published item (OJS 17, OMP 5, OPS 6) › "Title & Abstract": Ctrl+A, Ctrl+V in "Title", "Save"
//   4  step 1's address again, as a harvester and in the browser; every other format; another item's record
//   5  the Atom and RSS addresses
// MODE=fields  after the steps, no reset: the same character in the abstract and in a keyword
// MODE=set     no reset needed: the same in a section's (OMP: series') title, a legacy form; then ListSets
// MODE=resave  after the steps, no reset: "Title & Abstract" › "Save", nothing changed; the list again
// MODE=look    after the steps, no reset: dbarnes's landing view and "Published", the title box as drawn, and
//              the list and the Atom feed opened in Firefox
// MODE=author  no reset needed: an author starts a submission with the pasted title; the title that is stored
// MODE=nb      what a fix must leave as it is; alone, on a reset fleet: a title with markup, accents, an
//              emoji and a joiner, an abstract of two paragraphs, a keyword and a section title with the
//              same letters; the values the server answers with and a hash of each list
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/control-character-breaks-oai-list/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=<the line's feature> … the same command
// Fix trial:    bin/try-fix.js with fix.diff beside this file
// Facts: .reports/<feature>/<id>/facts-<mode>[-<run>]-<app>.json
const {forEachApp, launch, signIn, record} = require('../../../probe');
const L = require('./lib');

const mode = process.env.MODE || 'steps';

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset)');
    const facts = {app: app.name, line: app.line || 'main', mode};
    const step = async (k, fn) => {
        try { facts[k] = await fn(); } catch (e) { facts[k] = {error: L.flat(e.message, 500)}; }
        console.log(`[fact] ${app.name} ${k}: ${L.flat(JSON.stringify(facts[k]), 1500)}`);
    };
    const c = L.CASES[app.name];
    const {page, close} = await launch(app);
    page.setDefaultTimeout(L.T);
    page.setDefaultNavigationTimeout(90_000);
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {origin: new URL(app.baseURL).origin});
    const lists = async (n) => {
        for (const f of c.formats) await step(`${n} ${f}`, () => L.list(page, app, f));
    };
    try {
        if (mode === 'steps') {
            await lists('1');
            await step('1 browser', () => L.browserList(page, app, '1-browser'));
            await step('1 atom', () => L.feed(page, app, 'atom'));
        }
        await signIn(page, mode === 'author' ? L.AUTHOR[app.name] : 'dbarnes', {contextPath: app.contextPath});
        if (mode === 'steps') {
            await step('3 title', () => L.pasteTitle(page, app, c.id, L.TITLE, '3-saved'));
            await lists('4');
            await step('4 browser', () => L.browserList(page, app, '4-browser'));
            if (c.other) await step('4 another record', () => L.readXml(page, app, `/index.php/publicknowledge/oai?verb=GetRecord&metadataPrefix=oai_dc&identifier=${c.other}`));
            for (const k of ['atom', 'rss', 'rss2']) await step(`5 ${k}`, () => L.feed(page, app, k));
        }
        if (mode === 'fields') {
            await step('fields clean title', () => L.pasteTitle(page, app, c.id, 'Antimicrobial resistance', 'fields-title'));
            await step('fields list with the title corrected', () => L.list(page, app));
            await step('fields abstract', async () => {
                await L.openEntry(page, app, c.id, 'Title & Abstract');
                const box = await L.pasteRich(page, 'abstract', 'Plas\u0002mid profile');
                return {box, save: await L.save(page, 'fields-abstract')};
            });
            await step('fields keyword', () => L.pasteKeyword(page, app, c.id, 'coli\u0002form', 'fields-keyword'));
            await step('fields list', () => L.list(page, app));
        }
        if (mode === 'set') {
            await step('set before', () => L.sets(page, app));
            await step('set title', () => L.pasteSectionTitle(page, app, c.set, `${c.set.row}\u0002 lr1228g`, 'set-saved'));
            await step('set after', () => L.sets(page, app));
        }
        if (mode === 'look') {
            await step('look way in', () => L.fromPublished(page, app, c.id, 'look'));
            await step('look firefox list', () => L.inFirefox(app, '/index.php/publicknowledge/oai?verb=ListRecords&metadataPrefix=oai_dc', 'look-firefox-list'));
            await step('look firefox atom', () => L.inFirefox(app, '/index.php/publicknowledge/gateway/plugin/WebFeedGatewayPlugin/atom', 'look-firefox-atom'));
        }
        if (mode === 'author') await step('author submission', () => L.submitPasted(page, app, L.TITLE, 'author-begun'));
        if (mode === 'resave') {
            await step('resave before', () => L.list(page, app));
            await step('resave', async () => {
                await L.openEntry(page, app, c.id, 'Title & Abstract');
                return L.save(page, 'resave-saved');
            });
            await step('resave after', () => L.list(page, app));
        }
        if (mode === 'nb') {
            const text = 'Résumé ünïcode 数据 \u{1F600} می\u200cخواهم & co';
            await step('nb title', () => L.pasteTitle(page, app, c.id, text, 'nb-title'));
            await step('nb abstract', async () => {
                await L.openEntry(page, app, c.id, 'Title & Abstract');
                const box = await L.pasteRich(page, 'abstract', `First\tparagraph ${text}\n\nSecond paragraph`);
                return {box, save: await L.save(page, 'nb-abstract')};
            });
            await step('nb keyword', () => L.pasteKeyword(page, app, c.id, text, 'nb-keyword'));
            await step('nb section title', () => L.pasteSectionTitle(page, app, c.set, `${c.set.row} ${text}`, 'nb-section'));
            await lists('nb');
            await step('nb sets', () => L.sets(page, app));
            await step('nb atom', () => L.feed(page, app, 'atom'));
        }
    } finally {
        record(`facts-${mode}`, facts);
        await close();
    }
});
