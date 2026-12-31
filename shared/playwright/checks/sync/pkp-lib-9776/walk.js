// PR review of pkp/pkp-lib#9776 (localized dates; empty dates stay empty): pkp-lib#14152 with
// ui-library#1119, ojs#6350, omp#2706 on main, #14151/#1118/#6351/#2705 on 3.5. What each surface
// prints in English and French once the journal has date formats of its own, and what prints with no
// date at all. On PKP's default test dataset (a freshly loaded dataset fleet):
//   PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=<id> node bin/probe.js ojs|omp|ops \
//     shared/playwright/checks/sync/pkp-lib-9776/walk.js
// (PKP_E2E_LINE=stable-3_5_0 in front for 3.5). About a minute per app.
const {forEachApp, launch, signIn, record, note, idle, shot, sql, apiAs, lineScratchContext} = require('../../../probe');

const flat = (s, n = 300) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const FORMATS = {dateFormatShort: {en: 'd/m/Y', fr_CA: 'j F Y'}, dateFormatLong: {en: 'l, j F Y', fr_CA: 'l j F Y'}};
const CTX = {ojs: ['journal', 'journal_id'], omp: ['press', 'press_id'], ops: ['server', 'server_id']};

forEachApp(async (app) => {
    const facts = {app: app.name, line: app.line || 'main'};
    const step = async (key, fn) => {
        try {
            facts[key] = await fn();
        } catch (e) {
            facts[key] = {error: flat(e.message, 400)};
            note(`${app.name}: ${key} failed: ${flat(e.message, 200)}`);
        }
    };
    const P = `/index.php/${app.contextPath}`;
    const {page, close} = await launch(app);
    const get = async (url) => {
        const r = await page.request.get(app.url(url));
        return {status: r.status(), text: await r.text()};
    };
    const tags = (xml, re) => [...xml.matchAll(re)].map((m) => flat(m[0], 160)).slice(0, 6);
    try {
        await signIn(page, 'admin');
        await page.goto(app.url(`${P}/en/management/settings/website`));
        await idle(page);
        await step('formats', async () => (await apiAs(page, 'PUT', 'contexts/1', {...FORMATS, enableAnnouncements: true, numAnnouncementsHomepage: 3})).status());
        await step('announce', async () => {
            const r = await apiAs(page, 'POST', 'announcements', {title: {en: 'Workshop', fr_CA: 'Atelier'}, descriptionShort: {en: 'Short', fr_CA: 'Court'}, description: {en: 'Text', fr_CA: 'Texte'}});
            sql(app, "update announcements set date_posted='2026-02-05 23:30:00'");
            return r.status();
        });
        const date = (sel) => page.locator(sel).allInnerTexts().then((a) => a.map((t) => flat(t, 80)).slice(0, 4));
        for (const l of ['en', 'fr_CA']) {
            await step(`announcements-${l}`, async () => {
                const out = {};
                await page.goto(app.url(`${P}/${l}/announcement`));
                out.list = await date('.obj_announcement_summary .date, .announcement-summary-date');
                await page.goto(app.url(`${P}/${l}/announcement/view/${sql(app, 'select max(announcement_id) from announcements')}`));
                out.full = await date('.obj_announcement_full .date, .announcement-date, .date');
                await page.goto(app.url(`${P}/${l}/index`));
                out.home = await date('.announcement-summary-date, .obj_announcement_summary .date, .cmp_announcements .date');
                return out;
            });
            await step(`search-months-${l}`, async () => {
                await page.goto(app.url(`${P}/${l}/search`));
                return (await page.locator('select[name="dateFromMonth"] option').allInnerTexts()).map((t) => t.trim()).join(' ');
            });
        }
        await step('webfeed-atom', async () => {
            const r = await get(`${P}/fr_CA/gateway/plugin/WebFeedGatewayPlugin/atom`);
            return {status: r.status, dates: tags(r.text, /<(updated|published)>[^<]*<\/\1>/g)};
        });
        await step('webfeed-empty-context', async () => {
            const c = await lineScratchContext(app, page, {});
            sql(app, `insert into plugin_settings (plugin_name, context_id, setting_name, setting_value, setting_type) select plugin_name, ${c.contextId}, setting_name, setting_value, setting_type from plugin_settings where plugin_name='webfeedplugin' and context_id=1`);
            const out = {};
            for (const kind of ['atom', 'rss', 'rss2']) {
                const r = await get(`/index.php/${c.path}/en/gateway/plugin/WebFeedGatewayPlugin/${kind}`);
                out[kind] = {status: r.status, dates: tags(r.text, /<(updated|pubDate|lastBuildDate|dc:date|prism:publicationDate)>[^<]*<\/\1>/g)};
            }
            return out;
        });
        for (const l of ['en', 'fr_CA']) {
            await step(`stats-${l}`, async () => {
                await page.goto(app.url(`${P}/${l}/stats/publications/publications?dateStart=2026-10-01&dateEnd=2026-12-15`));
                await idle(page);
                await page.waitForTimeout(1500);
                await shot(page, `stats-${l}`);
                const t = await page.locator('main, .app__main, body').first().innerText();
                return {range: (t.match(/.*(2026|octobre|October).*/gi) || []).map((x) => flat(x, 120)).slice(0, 6)};
            });
        }
        if (app.name === 'ojs') {
            sql(app, "insert into plugin_settings (plugin_name, context_id, setting_name, setting_value, setting_type) values ('announcementfeedplugin',1,'enabled','1','bool'),('announcementfeedplugin',1,'displayPage','all','string')");
            for (const kind of ['atom', 'rss', 'rss2']) {
                await step(`announcement-feed-${kind}`, async () => {
                    const r = await get(`${P}/fr_CA/gateway/plugin/AnnouncementFeedGatewayPlugin/${kind}`);
                    return {status: r.status, dates: tags(r.text, /<(updated|published|pubDate|dc:date)>[^<]*<\/\1>/g)};
                });
            }
            for (const f of ['oai_marc', 'marcxml']) {
                await step(`oai-${f}`, async () => {
                    const r = await get(`${P}/oai?verb=ListRecords&metadataPrefix=${f}`);
                    return {status: r.status, dates: tags(r.text, /<(fixfield id|controlfield tag)="008">[^<]*</g).slice(0, 2)};
                });
            }
            sql(app, "insert into subscription_types (journal_id,cost,currency_code_alpha,duration,format,institutional,membership,disable_public_display,seq) values (1,10,'USD',12,1,0,0,0,1)");
            sql(app, "insert into subscriptions (journal_id,user_id,type_id,date_start,date_end,status) select 1,user_id,(select max(type_id) from subscription_types),d::date,e::timestamp,1 from (values ('dbarnes','2026-02-05','2027-02-05'),('rvaca',null,null)) v(u,d,e) join users on username=u");
            for (const l of ['en', 'fr_CA']) {
                await step(`grids-${l}`, async () => {
                    const out = {};
                    await page.goto(app.url(`${P}/${l}/payments`));
                    await idle(page);
                    out.subscriptions = (await page.locator('tr.gridRow').allInnerTexts()).map((t) => flat(t, 160)).slice(0, 3);
                    await page.goto(app.url(`${P}/${l}/manageIssues#backIssues`));
                    await idle(page);
                    out.issues = (await page.locator('tr.gridRow').allInnerTexts()).map((t) => flat(t, 120)).slice(0, 3);
                    return out;
                });
            }
        }
        if (app.name === 'omp') {
            sql(app, "insert into publication_dates (publication_format_id,role,date_format,date) values (2,'01','00','20260205'),(2,'01','05','2026'),(2,'01','01','202602'),(2,'01','06','2026020120260301'),(2,'01','13','20260205T1530')");
            for (const l of ['en', 'fr_CA']) {
                await step(`book-${l}`, async () => {
                    await page.goto(app.url(`${P}/${l}/catalog/book/5`));
                    const t = await page.locator('main, .pkp_structure_main').first().innerText();
                    return (t.match(/.*(20[23]\d).*/g) || []).map((x) => flat(x, 120)).slice(0, 14);
                });
            }
        }
        record('summary', facts);
        console.log(JSON.stringify(facts, null, 1));
    } finally {
        await close();
    }
});
