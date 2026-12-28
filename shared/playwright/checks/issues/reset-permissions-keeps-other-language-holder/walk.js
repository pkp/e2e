// Walk of docs/issues/pkp-lib-10475-reset-permissions-keeps-other-language-holder.md on PKP's default test dataset:
// sign in as rvaca; Settings › Distribution › "License": Copyright Holder "Author", a license, "Save";
// Tools › "Permissions" › reset, OK; read a published item's page in English and in French, and the item's
// "Permissions & Disclosure" with the French box shown.
// MODE (each on a freshly reset dataset):
//   walk      the Steps, then the way round: the item's French box emptied and saved
//   custom    "Custom copyright statement" typed in English only, reset; then typed in both languages, reset
//   nb        the neighbour a fix must leave alone: an own holder typed on the item in both languages, then
//             Copyright Holder "Journal" ("Press", "Server"), reset: both names back, every other text untouched
//   french    OJS, items whose own language is not the primary one: article 17 unpublished, changed to French and
//             published again (it keeps the journal's name in both languages); "Author" chosen; submission 15
//             changed to French and published for the first time; reset. Reads each page and MARC record
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:          MODE=walk PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js all shared/playwright/checks/issues/reset-permissions-keeps-other-language-holder/walk.js
// Facts: .reports/<feature>/<agent>/holder-<mode>[-<run>]-<app>.json
const {forEachApp, launch, signIn, record} = require('../../../probe');
const L = require('./lib');

const MODE = process.env.MODE || 'walk';
const ITEMS = {
    ojs: {id: 17, path: 'article/view/17', context: 'Journal'},
    omp: {id: 5, path: 'catalog/book/5', context: 'Press'},
    ops: {id: 2, path: 'preprint/view/2', context: 'Server'},
};

forEachApp(async (app) => {
    const it = ITEMS[app.name];
    const f = {app: app.name, line: app.line || 'main', mode: MODE, item: it.id};
    const {page, close} = await launch(app);
    page.setDefaultTimeout(20_000);
    const step = async (key, fn) => {
        try { f[key] = await fn(); } catch (e) { f[key] = {error: L.flat(e.message, 400)}; }
        await L.snap(page, `${MODE}-${key}`, f[key]);
    };
    const look = async (key) => {
        await step(`${key}-en`, () => L.readerPage(app, page, 'en', it.path));
        await step(`${key}-fr`, () => L.readerPage(app, page, 'fr_CA', it.path));
        await step(`${key}-form`, async () => (await L.openPermissions(app, page, it.id)).facts);
        f[`${key}-stored`] = L.stored(app, it.id);
    };
    try {
        await signIn(page, 'rvaca', {contextPath: app.contextPath});                         // 1
        await look('before');
        if (MODE === 'walk') {
            await step('license', () => L.setLicense(app, page, 'Author'));                  // 2
            await step('reset', () => L.resetPermissions(app, page));                        // 3
            await look('after');                                                             // 4, 5
            await step('feed', async () => ({en: await L.feedRights(app, page, 'en'), fr: await L.feedRights(app, page, 'fr_CA')}));
            await step('again', () => L.resetPermissions(app, page));                        // a second reset
            f['again-stored'] = L.stored(app, it.id);
            await step('wayround', () => L.saveHolder(app, page, it.id, {fr_CA: ''}));       // the way round
            await look('corrected');
        } else if (MODE === 'custom') {
            await step('license', () => L.setLicense(app, page, 'Custom copyright statement', {en: 'Example Society'}));
            await step('reset', () => L.resetPermissions(app, page));
            await look('english-only');
            await step('license2', () => L.setLicense(app, page, 'Custom copyright statement', {en: 'Example Society', fr_CA: 'Société exemple'}));
            await step('reset2', () => L.resetPermissions(app, page));
            await look('both');
        } else if (MODE === 'french') {
            const titles = {17: 'Antimicrobial', 15: 'Yam diseases'};
            const outputs = async (key, id) => {
                await step(`${key}-page`, () => L.readerPage(app, page, 'fr_CA', `article/view/${id}`));
                await step(`${key}-marc`, () => L.marcRights(app, page, id));
            };
            await step('republished', () => L.publishInFrench(app, page, 17, titles[17], true));
            await outputs('old', 17);
            await step('license', () => L.setLicense(app, page, 'Author'));
            await step('first', () => L.publishInFrench(app, page, 15, titles[15], false));
            await outputs('first', 15);
            await step('reset', () => L.resetPermissions(app, page));
            await outputs('after', 17);
            await outputs('first-after', 15);
            f.stored = {17: L.stored(app, 17).item, 15: L.stored(app, 15).item};
        } else {
            await step('own', () => L.saveHolder(app, page, it.id, {en: 'Own Holder', fr_CA: 'Titulaire propre'}));
            f['own-stored'] = L.stored(app, it.id);
            await step('license', () => L.setLicense(app, page, it.context));
            await step('reset', () => L.resetPermissions(app, page));
            await look('after');
        }
    } catch (e) {
        f.error = L.flat(e.stack, 900);
        await L.snap(page, `${MODE}-error`).catch(() => {});
    } finally {
        record(`holder-${MODE}`, f);
        console.log(`[${MODE}] ${app.name} ${f.line}\n` + Object.entries(f).map(([k, v]) => `  ${k}: ${JSON.stringify(v)}`).join('\n'));
        await close();
    }
});
