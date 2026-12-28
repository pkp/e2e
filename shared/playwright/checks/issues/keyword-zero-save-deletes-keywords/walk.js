// Issue report docs/issues/pkp-lib-14130-keyword-zero-save-deletes-keywords.md (pkp/pkp-lib#14130):
// a keyword "0", or one with an empty name, comes back as null; the next save of the item answers a
// server error and deletes every keyword, and each OAI-PMH harvest until then logs a PHP warning.
//
// On PKP's default test dataset, `publicknowledge`, through the screens (the kit builds nothing):
//   1  the Dublin Core list asked for as a harvester does; the PHP lines the server wrote (none)
//   2  dbarnes: the published item (OJS 17, OMP 5, OPS 6) › "Metadata" › "Keywords": "research", "0", "Save"
//   3  "Metadata" opened again: the terms
//   4  step 1's address again; the item's public page
//   5  "Title & Abstract" › "Save", nothing changed
//   6  "Metadata" again, the public page and step 1's address
// MODE=round  steps 2 and 3, then the way round ("Remove null", "Save") and step 5; alone, on a reset fleet.
// MODE=empty  the same with the name emptied in the database after step 2 (SQL; the state an import of an
//             empty <name> stores), then steps 3 to 6 by way of "Metadata" › "Save"; alone, on a reset fleet.
// MODE=nb     what a fix must leave as it is; alone, on a reset fleet: "<i>Zea mays</i>" and "maize" added,
//             "Title & Abstract" saved; the terms, and every format through stripAssocArray(), the journal's
//             address and the site's: a hash of each answer.
// MODE=publish  alone, on a reset fleet: an unpublished item (OJS 5, OMP 4, OPS 1) given the same two keywords, then
//             "Publish" ("Schedule For Publication", "Post"); the answer, the item reopened, its public page; then the way
//             back: "Unpublish" ("Unpost"), a keyword typed again, published again, the public page.
// MODE=version  alone, on a reset fleet: the same two keywords on the published item, "Create New Version"; what is stored.
// MODE=import   OJS, alone, on a reset fleet: article 8 exported and imported with "Native XML Plugin": with "research"
//             (the control), with "0" added, then that file with its one keyword typed as "0" and as nothing.
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/keyword-zero-save-deletes-keywords/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=<the line's feature> … the same command
// Fix trial:    bin/try-fix.js with fix.diff, or with pr-14133.diff (that pull request's change), beside this file
// Facts: .reports/<feature>/<id>/facts-<mode>[-<run>]-<app>.json
const {forEachApp, launch, signIn, record, sql} = require('../../../probe');
const L = require('./lib');

const mode = process.env.MODE || 'steps';

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset)');
    const facts = {app: app.name, line: app.line || 'main', mode};
    const step = async (k, fn) => {
        try { facts[k] = await fn(); } catch (e) { facts[k] = {error: L.flat(e.message, 500)}; }
        console.log(`[fact] ${app.name} ${k}: ${L.flat(JSON.stringify(facts[k]), 1300)}`);
    };
    const {id} = L.CASES[app.name];
    const {page, close} = await launch(app);
    page.setDefaultTimeout(L.T);
    page.setDefaultNavigationTimeout(90_000);
    try {
        if (mode === 'steps') await step('1 list', () => L.harvest(app));
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        if (mode === 'nb') {
            await step('nb keywords', () => L.addKeywords(page, app, id, ['<i>Zea mays</i>', 'maize'], 'nb-added'));
            await step('nb title saved', () => L.saveUnchanged(page, app, id, 'Title & Abstract', 'nb-title'));
            await step('nb terms', () => L.readKeywords(page, app, id, 'nb-terms'));
            for (const ctx of ['publicknowledge', 'index']) {
                for (const f of L.FORMATS[app.name]) await step(`nb ${ctx} ${f}`, () => L.harvest(app, ctx, f));
            }
            return;
        }
        if (mode === 'publish') {
            const it = L.UNPUBLISHED[app.name];
            await step('publish keywords', () => L.addKeywords(page, app, it, ['research', '0'], 'publish-saved'));
            await step('publish answer', () => L.publish(page, app, it, 'publish-answer'));
            await step('publish reopened', () => L.publishState(page, app, it, 'publish-reopened'));
            await step('publish terms', () => L.readKeywords(page, app, it, 'publish-terms'));
            await step('publish public page', () => L.publicKeywords(app, it));
            await step('back unpublished', () => L.unpublish(page, app, it));
            await step('back keywords', () => L.addKeywords(page, app, it, ['maize'], 'back-saved'));
            await step('back published', () => L.publish(page, app, it, 'back-answer'));
            await step('back reopened', () => L.publishState(page, app, it, 'back-reopened'));
            await step('back public page', () => L.publicKeywords(app, it));
            return;
        }
        if (mode === 'version') {
            await step('version keywords', () => L.addKeywords(page, app, id, ['research', '0'], 'version-saved'));
            await step('version answer', () => L.newVersion(page, app, id, 'version-answer'));
            return;
        }
        if (mode === 'import') {
            if (app.name !== 'ojs') return;
            const {id: art, title} = L.EXPORTED;
            let file = null;
            const exported = async () => { const {xml, ...rest} = await L.exportArticle(page, app, art, title); file = xml; return rest; };
            await step('import control keyword', () => L.addKeywords(page, app, art, ['research'], 'import-control-saved'));
            await step('import control export', exported);
            await step('import control import', () => L.importArticle(page, app, file, 'import-control'));
            await step('import zero keyword', () => L.addKeywords(page, app, art, ['0'], 'import-zero-saved'));
            await step('import zero export', exported);
            await step('import zero import', () => L.importArticle(page, app, file, 'import-zero'));
            const keyed = (n) => file.replace(/(<name>)research(<\/name>)/, `$1${n}$2`).replace(/<keyword>\s*<name\s*(\/>|>\s*<\/name>)\s*<\/keyword>/, '');
            await step('import typed zero', () => L.importArticle(page, app, keyed('0'), 'import-typed-zero'));
            await step('import typed empty', () => L.importArticle(page, app, keyed(''), 'import-typed-empty'));
            return;
        }
        await step('2 keywords', () => L.addKeywords(page, app, id, ['research', '0'], '2-saved'));
        if (mode === 'empty') {
            await step('2 name emptied (SQL)', async () => sql(app, "update controlled_vocab_entry_settings set setting_value = '' where setting_name = 'name' and setting_value = '0' returning controlled_vocab_entry_id, locale"));
        }
        await step('3 terms', () => L.readKeywords(page, app, id, '3-terms'));
        if (mode === 'round') {
            await step('round removed', () => L.removeNull(page, app, id, 'round-removed'));
        } else {
            await step('4 list', () => L.harvest(app));
            await step('4 public page', () => L.publicKeywords(app, id));
        }
        await step('5 saved', () => L.saveUnchanged(page, app, id, mode === 'empty' ? 'Metadata' : 'Title & Abstract', '5-saved'));
        await step('6 terms', () => L.readKeywords(page, app, id, '6-terms'));
        await step('6 public page', () => L.publicKeywords(app, id));
        await step('6 list', () => L.harvest(app));
    } finally {
        record(`facts-${mode}`, facts);
        await close();
    }
});
