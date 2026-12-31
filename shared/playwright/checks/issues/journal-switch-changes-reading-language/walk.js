// pkp/pkp-lib#13182: a link to another journal takes its language from the journal the page belongs to.
//
//   steps (default): the report's steps: French chosen on the dataset's journal, the header's journals button to an
//                    English-only journal and back; then the control in a new window, where the English-only journal
//                    is opened by its address instead.
//   others:          the reach and the neighbour check, on the same install, each trip in a window of its own: the same
//                    trip as an editor of both journals; a journal in English and German; the "Administration" link;
//                    a trip where both journals offer the language; the first journal's own links and "Change Language".
//                    It creates what it needs when it is not there yet, so it runs alone or after `steps`.
//
// On an install freshly loaded from PKP's default dataset (main or stable-3_5_0):
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/journal-switch-changes-reading-language/walk.js [others]
const {forEachApp, launch, signIn, screen, shot, record, switchLanguage, serverLog, sql} = require('../../../probe');
const {flat, WORDS, createContext, giveRole, trip, switchTo} = require('./lib');

const mode = process.argv[2] || 'steps';
const DASH = 'dashboard/editorial';

forEachApp(async (app) => {
    const A = app.contextPath;
    const noun = WORDS[app.name].noun;
    const one = {name: `lt31l ${noun}`, initials: 'LTA', path: 'lt31l', email: 'lt31l@mailinator.com'};
    const two = {name: `lt31l German ${noun}`, initials: 'LTB', path: 'lt31lde', email: 'lt31lde@mailinator.com', languages: ['en', 'de']};
    const exists = (path) => sql(app, `SELECT count(*) FROM ${app.contextTables.table} WHERE path = '${path}'`).trim() !== '0';
    const facts = {line: app.line || 'main', mode};
    const log = serverLog(app);

    /** A new window: signed in on the first journal, its submissions open in `lang`. */
    const inWindow = async (key, fn, {user = 'admin', lang = 'fr_CA'} = {}) => {
        const {page, close} = await launch(app);
        const from = log.mark();
        try {
            await signIn(page, user, {contextPath: A});
            await page.goto(app.url(`/index.php/${A}/en/${DASH}`));
            if (lang !== 'en') await switchLanguage(page, lang);
            facts[key] = {start: await trip(page, app, async () => {})};
            await fn(page, facts[key]);
        } catch (e) {
            facts[key] = {...facts[key], error: flat(e.message, 600)};
        } finally {
            facts[key].log = log.since(from).map((l) => flat(l, 160)).slice(0, 12);
            await close();
        }
    };

    if (!exists(one.path) || (mode === 'others' && !exists(two.path))) {
        const {page, close} = await launch(app);
        try {
            await signIn(page, 'admin', {contextPath: A});
            if (!exists(one.path)) facts.created = await createContext(page, app, one);
            if (mode === 'others') {
                const id = sql(app, `SELECT ${app.contextTables.id} FROM ${app.contextTables.table} WHERE path = '${one.path}'`).trim();
                await page.goto(app.url(`/index.php/index/en/admin/wizard/${id}`));
                await giveRole(page, app, {username: 'dbarnes', role: WORDS[app.name].editor}).catch((e) => { facts.roleError = flat(e.message); });
                const {SiteLanguagesList} = require('../../../pages/LanguagesPages.js');
                await new SiteLanguagesList(page).install(['de']);
                facts.createdTwo = await createContext(page, app, two);
            }
        } finally {
            await close();
        }
    }

    if (mode === 'steps') {
        await inWindow('steps', async (page, f) => {
            f.toOne = await switchTo(page, app, one.path);
            record('steps-one', await screen(page));
            await shot(page, 'steps-one', {viewport: true});
            f.back = await switchTo(page, app, A);
            record('steps-back', await screen(page));
            await shot(page, 'steps-back', {viewport: true});
            f.reader = await trip(page, app, () => page.goto(app.url(`/index.php/${A}`)));
        });
        await inWindow('control', async (page, f) => {
            f.typed = await trip(page, app, () => page.goto(app.url(`/index.php/${one.path}/${DASH}`)));
            f.back = await switchTo(page, app, A);
            await shot(page, 'control-back', {viewport: true});
        });
    } else {
        await inWindow('editor', async (page, f) => {
            f.toOne = await switchTo(page, app, one.path);
            f.back = await switchTo(page, app, A);
        }, {user: 'dbarnes'});
        await inWindow('german-from-french', async (page, f) => {
            f.toTwo = await switchTo(page, app, two.path);
            f.back = await switchTo(page, app, A);
        });
        await inWindow('german-from-english', async (page, f) => {
            f.toTwo = await switchTo(page, app, two.path);
            await switchLanguage(page, 'de');
            f.back = await switchTo(page, app, A);
        }, {lang: 'en'});
        await inWindow('site', async (page, f) => {
            const admin = () => page.locator('nav a[href*="/admin"], .app__nav a[href*="/admin"]').first();
            const go = async () => {
                const href = (await admin().getAttribute('href')).replace(app.baseURL, '');
                return {href, ...(await trip(page, app, () => page.goto(app.url(href))))};
            };
            f.fromFrench = await go();
            await page.goto(app.url(`/index.php/${one.path}/${DASH}`));
            f.fromOne = await go();
            f.backFromSite = await switchTo(page, app, A);
        });
        await inWindow('own', async (page, f) => {
            const hrefs = await page.locator('a[href*="/index.php/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
            const own = hrefs.filter((h) => h.includes(`/index.php/${A}`));
            f.ownLinks = own.length;
            f.ownWithoutFrench = own.filter((h) => !h.includes(`/index.php/${A}/fr_CA`)).map((h) => h.replace(app.baseURL, ''));
            await switchLanguage(page, 'en');
            f.toEnglish = await trip(page, app, async () => {});
            f.reader = await trip(page, app, () => page.goto(app.url(`/index.php/${A}/en`)));
            const reader = await page.locator('a[href*="/index.php/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
            f.readerWithoutLanguage = reader.filter((h) => h.includes(`/index.php/${A}`) && !/\/(en|fr_CA)([/?#]|$)/.test(h)).map((h) => h.replace(app.baseURL, ''));
            f.siteHome = await trip(page, app, () => page.goto(app.url('/index.php/index/en')));
            const site = await page.locator('a[href*="/index.php/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
            f.siteLinks = [...new Set(site)].map((h) => h.replace(app.baseURL, '')).slice(0, 40);
        });
    }
    record(`facts-${mode}`, facts);
    console.log(JSON.stringify(facts, null, 1));
});
