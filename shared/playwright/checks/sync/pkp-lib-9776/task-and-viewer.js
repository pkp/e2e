// PR review of pkp/pkp-lib#9776: a task's due and start dates (main only: the list's column, the task
// opened to read) in English and French, and the "outdated version" notice over an older version's PDF.
// Run on a dataset fleet, as walk.js; under a minute per app.
const {forEachApp, launch, signIn, record, note, idle, shot, sql, apiAs} = require('../../../probe');
const flat = (s, n = 400) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
forEachApp(async (app) => {
    const out = {app: app.name, line: app.line || 'main'};
    const step = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = {error: flat(e.message)}; note(`${k}: ${flat(e.message, 150)}`); } };
    const {page, close} = await launch(app);
    try {
        await signIn(page, 'dbarnes');
        await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial`));
        await idle(page);
        const sub = {ojs: 7, omp: 2, ops: 1}[app.name];
        if (app.line !== 'stable-3_5_0') {
            await step('create', async () => {
                const uid = Number(sql(app, "select user_id from users where username='dbarnes'"));
                const r = await apiAs(page, 'POST', `submissions/${sub}/tasks`, {type: 2, title: 'Dated task', stageId: Number(sql(app, `select stage_id from submissions where submission_id=${sub}`)), dateDue: '2027-02-05', description: '<p>x</p>', participants: [{userId: uid, isResponsible: true}]});
                const body = await r.json().catch(() => ({}));
                out.task = body.id;
                return {status: r.status(), dateDue: body.dateDue, errors: r.ok() ? undefined : body};
            });
            await step('start', async () => { const r = await apiAs(page, 'PUT', `submissions/${sub}/tasks/${out.task}/start`); const b = await r.json().catch(() => ({})); return {status: r.status(), dateStarted: b.dateStarted}; });
            for (const l of ['en', 'fr_CA']) {
                await step(`task-${l}`, async () => {
                    await page.goto(app.url(`/index.php/${app.contextPath}/${l}/dashboard/editorial?workflowSubmissionId=${sub}`));
                    await idle(page);
                    const row = page.getByRole('row').filter({hasText: 'Dated task'}).first();
                    await row.waitFor({timeout: 20_000});
                    const res = {row: flat(await row.innerText())};
                    await row.getByText('Dated task').first().click();
                    await page.waitForTimeout(2500);
                    await shot(page, `task-${l}`);
                    res.open = (await page.locator('[role="dialog"]').last().innerText()).split('\n').filter((t) => /202[67]|\b0?5\b/.test(t)).map((t) => flat(t, 80)).slice(0, 8);
                    return res;
                });
            }
        }
        if (app.name === 'omp') {
            await step('outdated-notice', async () => {
                // a later published version of book 14, by copying its publication row, so version 14 reads as older
                const f = sql(app, 'select pf.publication_format_id, sf.submission_file_id from publication_formats pf join submission_files sf on sf.assoc_id=pf.publication_format_id and sf.assoc_type=521 where pf.publication_id=14 limit 1').split('|');
                const cols = sql(app, "select string_agg(quote_ident(column_name), ',') from information_schema.columns where table_name='publications' and column_name<>'publication_id'");
                const id = sql(app, `insert into publications (${cols}) select ${cols} from publications where publication_id=14 returning publication_id`).split('\n')[0];
                sql(app, `insert into publication_settings (publication_id, locale, setting_name, setting_value) select ${id}, locale, setting_name, setting_value from publication_settings where publication_id=14`);
                sql(app, `update submissions set current_publication_id=${id} where submission_id=14`);
                const res = {};
                for (const l of ['en', 'fr_CA']) {
                    const r = await page.request.get(app.url(`/index.php/${app.contextPath}/${l}/catalog/view/14/version/14/${f[0]}/${f[1]}`));
                    const t = await r.text();
                    res[l] = {status: r.status(), notice: flat((t.match(/role="alert">([\s\S]*?)<\/div>/) || [])[1], 260)};
                }
                return res;
            });
        }
        record('task-and-viewer', out);
        console.log(JSON.stringify(out, null, 1));
    } finally { await close(); }
});
