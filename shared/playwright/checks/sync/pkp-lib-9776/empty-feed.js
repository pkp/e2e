// PR review of pkp/pkp-lib#9776: the web feeds of a journal, press or server with nothing published.
// Its Atom feed's own <updated>, which Atom requires, held the current time before the PRs (an empty
// date read as "now"). Run on a dataset fleet, as walk.js; seconds per app.
const {forEachApp, launch, signIn, record, sql, lineScratchContext} = require('../../../probe');
forEachApp(async (app) => {
    const {page, close} = await launch(app);
    try {
        await signIn(page, 'admin');
        const name = `empty${Date.now() % 100000}`;
        // lineScratchContext also makes a manager through a tool only 3.4 and 3.3 mount: not needed here.
        await lineScratchContext(app, page, {path: name}).catch(() => {});
        const [table, id] = {ojs: ['journals', 'journal_id'], omp: ['presses', 'press_id'], ops: ['servers', 'server_id']}[app.name];
        const ctx = sql(app, `select ${id} from ${table} where path='${name}'`);
        sql(app, `insert into plugin_settings (plugin_name, context_id, setting_name, setting_value, setting_type) select plugin_name, ${ctx}, setting_name, setting_value, setting_type from plugin_settings where plugin_name='webfeedplugin' and context_id=1 on conflict do nothing`);
        sql(app, `update plugin_settings set setting_value='1' where plugin_name='webfeedplugin' and context_id=${ctx} and setting_name='enabled'`);
        const out = {app: app.name, line: app.line || 'main', ctx};
        for (const kind of ['atom', 'rss', 'rss2']) {
            const r = await page.request.get(app.url(`/index.php/${name}/en/gateway/plugin/WebFeedGatewayPlugin/${kind}`));
            const text = await r.text();
            out[kind] = {status: r.status(), dates: text.match(/<(updated|pubDate|lastBuildDate|dc:date)>[^<]*<\/\1>/g), head: text.slice(0, 420).replace(/\s+/g, ' ')};
        }
        record('empty-feed', out);
        console.log(JSON.stringify(out, null, 1));
    } finally {
        await close();
    }
});
