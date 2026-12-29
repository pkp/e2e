// U19 drift sweep, chunk SW19 (2026-12-29): what the other kept checks (../K1 to ../K5) and the report walks do not reach.
// Spec: docs/specs/U19-oai-pmh.md. No assertions: the script records, the reader judges.
//
//   PROBE_RUN=r1 PROBE_FEATURE=U19 PROBE_AGENT=ccSW19 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs shared/playwright/checks/U19/SW19/sw19.js      (omp, ops the same; r2 the second run)
//   PART=closed,versions,config (default: all). Each part seeds what it reads; no state file, no other script.
//
//   closed    Rules 16b, 18, Coverage "Rarely met" (all apps): a public context with P1, P2, P3 published; P2 unpublished
//             on screen; "Enable this … to appear publicly" unticked on screen; its own address signed out (Login) and
//             signed in as manager, reader, admin and a user of no role: the lists, GetRecord, Identify; P3 unpublished
//             while it is closed; the box ticked again, everything read once more, P2 and P3 still deleted.
//   versions  Rules 20, 20a, 20b, A27 {OJS}: DOI Versioning on; 1.0, a minor 1.1 and a major 2.0 published on screen;
//             the lists and records; the earlier version unpublished on screen, then the current one.
//   config    Rule 24, Settings bullet 14, Rule 13 / A4 (all apps), on the kit's ownServer(): `oai = Off` (signed out,
//             signed in; the context's and the site's address; System Information), then `repository_id` and
//             `oai_max_records = 1` changed (identifiers, the paged lists and their last part in the browser).
// Every OAI answer is read raw, as a harvester does (OaiPages readOai: no session), or through the signed-in page's
// own cookies; the browser view is recorded with screen(). Scratch contexts, tag prefix u19sw.
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, tag, note, ownServer} = require('../../../probe');

const PARTS = (process.env.PART || 'closed,versions,config').split(',');
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T = 30_000;

forEachApp(async (app) => {
    const {OaiRepository, parseOai, HostedContextEditWindow, SITE_PATH} = require('../../../pages/OaiPages.js');
    const A = app.name;
    const isOMP = A === 'omp', isOPS = A === 'ops', isOJS = A === 'ojs';
    const fact = (k, v) => { record('sw19-facts', {[k]: v}, {merge: true}); console.log(`[fact] ${A} ${k}: ${JSON.stringify(v).slice(0, 1800)}`); };
    const labels = {hostedLabel: isOJS ? 'Hosted Journals' : isOMP ? 'Hosted Presses' : 'Hosted Servers'};
    const failed = async (name, page, e) => { fact(`FAILED ${name}`, flat(e.stack || e.message, 900)); if (page) await shot(page, `failed-${name}`).catch(() => {}); };

    const line = (r) => `${r.header.deleted ? 'DELETED ' : ''}${r.header.identifier} ${r.header.datestamp} [${r.header.setSpecs.join(',')}]${r.dc ? ` "${r.dc.title[0]}"` : ''}`;
    const brief = (a) => ({status: a.status, url: a.url && a.url.replace(/^https?:\/\/[^/]+/, '').slice(0, 160), errors: a.errors,
        records: ((a.records || []).length ? a.records.filter((r) => r.header) : (a.headers || []).map((header) => ({header}))).map(line), token: a.token || null,
        earliest: a.identify ? a.identify.earliestDatestamp : undefined, name: a.identify ? a.identify.repositoryName : undefined});
    // an answer read with a page's own session
    const signedIn = async (page, base, ctx, params) => {
        const q = new URLSearchParams(params).toString();
        const r = await page.request.get(`${base}/index.php/${ctx}/oai?${q}`, {failOnStatusCode: false});
        const body = await r.text();
        return {...parseOai(body), status: r.status(), url: r.url()};
    };
    const seedItem = async (ctx, au, key, extra = {}) => {
        const r = await app.api.createSubmission({context: ctx, submitter: au, tag: `${ctx}${key.toLowerCase()}`, title: `${key} ${ctx}`, published: true,
            ...(isOMP ? {publicationFormats: [{name: 'PDF', file: 'article.pdf'}]} : {}), ...extra});
        return {id: r.submissionId, pub: r.publicationId, n: isOMP ? r.publicationFormats[0].id : r.submissionId, title: `${key} ${ctx}`};
    };
    const word = isOPS ? 'Unpost' : 'Unpublish';
    const openVersion = async (page, ctx, it, pub) => {
        await page.goto(app.url(`/index.php/${ctx}/dashboard/editorial?workflowSubmissionId=${it.id}&workflowMenuKey=publication_${pub}_titleAbstract`));
        await idle(page); await sleep(1000);
    };
    const unpublish = async (page, ctx, it, pub, name) => {
        await openVersion(page, ctx, it, pub);
        const b = page.getByRole('button', {name: word, exact: true}).first();
        const offered = await b.waitFor({state: 'visible', timeout: 15_000}).then(() => true).catch(() => false);
        record(`${name}-before`, await screen(page));
        if (!offered) return {offered};
        await b.click();
        const d = page.getByRole('dialog').filter({hasText: /Are you sure you don't want this to be (published|posted)\?/}).last();
        await d.waitFor({state: 'visible', timeout: T});
        const w = page.waitForResponse((r) => /\/unpublish/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
        await d.getByRole('button', {name: word, exact: true}).last().click();
        const r = await w;
        await idle(page); await sleep(1000);
        record(`${name}-after`, await screen(page));
        return {offered, status: r ? r.status() : null, at: new Date().toISOString()};
    };

    // ================================================================ closed
    if (PARTS.includes('closed')) {
        const t = tag('u19sw'), ctx = `${t}n`, out = `${t}x`;
        const u = {mg: `${ctx}mg`, rd: `${ctx}rd`, au: `${ctx}au`, no: `${out}rd`};
        let page, close;
        try {
            await app.api.createContext({tag: ctx, context: {name: `Closed ${t}`, acronym: 'CL', country: 'CA'},
                users: [{username: u.mg, roles: ['manager']}, {username: u.rd, roles: ['reader']}, {username: u.au, roles: ['author']}]});
            await app.api.createContext({tag: out, users: [{username: u.no, roles: ['reader']}]});
            const [p1, p2, p3] = [await seedItem(ctx, u.au, 'One'), await seedItem(ctx, u.au, 'Two'), await seedItem(ctx, u.au, 'Three')];
            const own = new OaiRepository(app.baseURL, ctx), site = new OaiRepository(app.baseURL, SITE_PATH);
            const listed = await own.listAll('ListRecords');
            fact('closed seeded', brief(listed));
            const idOf = (it) => (listed.records.find((r) => r.dc && r.dc.title[0] === it.title) || {header: {}}).header.identifier;
            const ids = {p1: idOf(p1), p2: idOf(p2), p3: idOf(p3)};
            const reads = async (label, pg = null) => {
                const get = (params) => (pg ? signedIn(pg, app.baseURL, ctx, params) : own.read(params));
                const o = {records: brief(await get({verb: 'ListRecords', metadataPrefix: 'oai_dc'})),
                    identifiers: brief(await get({verb: 'ListIdentifiers', metadataPrefix: 'oai_dc'})), identify: brief(await get({verb: 'Identify'}))};
                for (const [k, id] of Object.entries(ids)) o[k] = brief(await get({verb: 'GetRecord', metadataPrefix: 'oai_dc', identifier: id}));
                if (pg) {
                    await pg.goto(app.url(`/index.php/${ctx}/oai?verb=ListRecords&metadataPrefix=oai_dc`)); await idle(pg);
                    record(`closed-${label}-view`, await screen(pg));
                }
                fact(`closed ${label}`, o);
            };
            const siteReads = async (label) => {
                const o = {set: brief(await site.listAll('ListRecords', {set: ctx}))};
                for (const [k, id] of Object.entries(ids)) o[k] = brief(await site.getRecord(id));
                fact(`closed site-wide ${label}`, o);
            };
            ({page, close} = await launch(app));
            const box = async (want, label) => {
                await signOut(page).catch(() => {});
                await signIn(page, 'admin');
                const edit = new HostedContextEditWindow(page, labels);
                await edit.open(ctx);
                await edit.publicBox.setChecked(want);
                record(`closed-box-${label}`, await screen(page));
                const r = await edit.save();
                await edit.publicBox.waitFor({state: 'hidden', timeout: T}).catch(() => {});
                fact(`closed box ${label}`, {status: r.status()});
            };
            await signIn(page, u.mg, {contextPath: ctx});
            fact('closed unpublish p2', await unpublish(page, ctx, p2, p2.pub, 'closed-p2'));
            await reads('1 public, signed out'); await siteReads('1 public');
            await box(false, 'unticked');
            await reads('2 off, signed out'); await siteReads('2 off');
            for (const [k, name] of [['mg', u.mg], ['rd', u.rd], ['no', u.no], ['admin', 'admin']]) {
                await signOut(page).catch(() => {});
                await signIn(page, name);
                await reads(`2 off, as ${k}`, page);
            }
            await signOut(page).catch(() => {});
            await signIn(page, u.mg, {contextPath: ctx});
            fact('closed unpublish p3 while off', await unpublish(page, ctx, p3, p3.pub, 'closed-p3'));
            await reads('3 off, p3 unpublished, as mg', page); await siteReads('3 off, p3 unpublished');
            await box(true, 'ticked again');
            await reads('4 public again, signed out'); await siteReads('4 public again');
        } catch (e) { await failed('closed', page, e); } finally { if (close) await close(); }
    }

    // ================================================================ versions {OJS}
    if (PARTS.includes('versions') && isOJS) {
        const ctx = `${tag('u19sw')}v`;
        const mg = `${ctx}mg`, au = `${ctx}au`;
        let page, close;
        try {
            await app.api.createContext({tag: ctx, context: {name: `Versions ${ctx}`}, doiPrefix: '10.1234', doiVersioning: true,
                users: [{username: mg, roles: ['manager']}, {username: au, roles: ['author']}]});
            const it = await seedItem(ctx, au, 'Tides', {galleys: [{label: 'PDF', file: 'article.pdf'}]});
            const own = new OaiRepository(app.baseURL, ctx), site = new OaiRepository(app.baseURL, SITE_PATH);
            const plain = (await own.listAll('ListRecords')).headers[0].identifier;
            const read = async (label) => {
                const o = {list: brief(await own.listAll('ListRecords')), identifiers: brief(await own.listAll('ListIdentifiers')), site: brief(await site.listAll('ListRecords', {set: ctx}))};
                for (const id of [plain, `${plain}/version/VoR/1`, `${plain}/version/VoR/2`]) {
                    const a = await own.getRecord(id);
                    const dc = a.records[0] && a.records[0].dc;
                    o[id.replace(plain, 'plain')] = {...brief(a), title: dc && dc.title, date: dc && dc.date, identifier: dc && dc.identifier, relation: dc && dc.relation};
                }
                fact(`versions ${label}`, o);
            };
            const {PublishScreen} = require(`${app.suiteDir}/pages/PublishSchedulePages.js`);
            ({page, close} = await launch(app));
            await signIn(page, mg, {contextPath: ctx});
            const pub = new PublishScreen(page, ctx);
            const newVersion = async (minor, label) => {
                await pub.gotoWorkflow(it.id);
                await pub.versionMenuItem('Version of Record 1.0').waitFor({timeout: T}).catch(() => {});
                const dialog = await pub.openCreateVersionDialog();
                await dialog.locator('select[name="versionStage"]').selectOption('VoR');
                await dialog.locator('select[name="versionIsMinor"]').selectOption(minor ? 'true' : 'false');
                record(`versions-${label}-window`, await screen(page));
                const w = page.waitForResponse((x) => /\/publications\/\d+\/version/.test(x.url()) && x.request().method() === 'POST', {timeout: T});
                await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
                const id = (await (await w).json()).id;
                await idle(page); await sleep(1200);
                await openVersion(page, ctx, it, id);
                // the title of this version, so its record is told from the others
                const title = page.frameLocator('iframe[id*="titleAbstract-title-control"]').locator('body');
                if (await title.count().catch(() => 0)) { await title.first().click(); await page.keyboard.press('End'); await page.keyboard.type(` ${label}`); }
                const save = page.getByRole('button', {name: 'Save', exact: true}).first();
                const saved = page.waitForResponse((x) => /\/publications\/\d+$/.test(x.url()) && x.request().method() !== 'GET', {timeout: 10_000}).catch(() => null);
                await save.click(); await saved; await idle(page); await sleep(800);
                const button = page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: /^(Schedule For Publication|Publish)$/});
                await button.waitFor({state: 'visible', timeout: T}); await button.click();
                const panel = page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).last();
                const confirm = page.getByRole('dialog').filter({hasText: 'Are you sure you want to publish this?'});
                const first = await Promise.race([panel.waitFor({state: 'visible', timeout: T}).then(() => 'panel'), confirm.waitFor({state: 'visible', timeout: T}).then(() => 'confirm')]).catch(() => null);
                if (first === 'panel' || await panel.locator('input[name="assignment"], select[name="versionStage"]').first().isVisible().catch(() => false)) {
                    await sleep(800);
                    const none = panel.getByRole('radio', {name: "Don't Assign To An Issue"});
                    if (await none.isVisible().catch(() => false)) await none.check();
                    record(`versions-${label}-panel`, await screen(page));
                    await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
                    await confirm.waitFor({state: 'visible', timeout: T});
                }
                const done = page.waitForResponse((x) => /\/publications\/\d+\/publish/.test(x.url()) && x.request().method() !== 'GET', {timeout: T});
                await confirm.getByRole('button', {name: 'Publish', exact: true}).click();
                const status = (await done).status();
                await idle(page); await sleep(1500);
                record(`versions-${label}-published`, await screen(page));
                return {id, status, first};
            };
            await read('1.0');
            const v11 = await newVersion(true, 'minor'); fact('versions minor published', v11);
            await read('1.0 and 1.1');
            const v20 = await newVersion(false, 'major'); fact('versions major published', v20);
            await read('1.0, 1.1 and 2.0');
            fact('versions unpublish 1.1 (earlier)', await unpublish(page, ctx, it, v11.id, 'versions-unpub-11'));
            await read('1.1 unpublished');
            fact('versions unpublish 1.0 (earlier)', await unpublish(page, ctx, it, it.pub, 'versions-unpub-10'));
            await read('1.0 and 1.1 unpublished');
            fact('versions unpublish 2.0 (current, the last)', await unpublish(page, ctx, it, v20.id, 'versions-unpub-20'));
            await read('all unpublished');
        } catch (e) { await failed('versions', page, e); } finally { if (close) await close(); }
    }

    // ================================================================ config (Rule 24, Settings 14, Rule 13, A4)
    if (PARTS.includes('config')) {
        const ctx = `${tag('u19sw')}c`;
        const mg = `${ctx}mg`, au = `${ctx}au`;
        try {
            await app.api.createContext({tag: ctx, context: {name: `Config ${ctx}`}, users: [{username: mg, roles: ['manager']}, {username: au, roles: ['author']}]});
            for (const k of ['One', 'Two', 'Three']) await seedItem(ctx, au, k);
            fact('config control, the fleet\'s server', brief(await new OaiRepository(app.baseURL, ctx).listRecords()));
        } catch (e) { await failed('config seed', null, e); }
        for (const [name, config] of [['off', [['oai', 'oai', 'Off']]], ['paged', [['oai', 'repository_id', 'sw19.example'], ['oai', 'oai_max_records', '1']]]]) {
            let server, page, close;
            try {
                server = await ownServer(app, {config});
                const S = server.app;
                ({page, close} = await launch(S));
                const land = async (path, label) => {
                    const r = await page.goto(S.url(path)).catch((e) => ({err: flat(e.message)}));
                    await idle(page);
                    const s = await screen(page);
                    record(`config-${name}-${label}`, s);
                    return {status: r && r.status ? r.status() : r, at: page.url().replace(S.baseURL, ''), title: s.title, main: flat(s.text && s.text.main, 260)};
                };
                if (name === 'off') {
                    const o = {};
                    o.ctxOut = await land(`/index.php/${ctx}/oai?verb=Identify`, 'context-signed-out');
                    o.siteOut = await land('/index.php/index/oai?verb=Identify', 'site-signed-out');
                    await signIn(page, mg, {contextPath: ctx});
                    o.ctxManager = await land(`/index.php/${ctx}/oai?verb=Identify`, 'context-manager');
                    o.siteManager = await land('/index.php/index/oai?verb=Identify', 'site-manager');
                    await signOut(page); await signIn(page, 'admin');
                    o.ctxAdmin = await land(`/index.php/${ctx}/oai?verb=Identify`, 'context-admin');
                    const info = await land('/index.php/index/admin/systemInfo', 'system-information');
                    const s = await screen(page);
                    o.info = {at: info.at, rows: String((s.text && s.text.main) || '').split('\n').filter((l) => /oai|repository_id/i.test(l))};
                    fact('config off', o);
                } else {
                    const own = new OaiRepository(S.baseURL, ctx);
                    const id = await own.identify();
                    fact('config paged identify', id.identify);
                    fact('config paged first part', brief(await own.listRecords()));
                    fact('config paged ListIdentifiers', brief(await own.listIdentifiers()));
                    const all = await own.listAll('ListRecords');
                    fact('config paged whole', {parts: all.parts, records: brief(all).records});
                    const steps = [];
                    for (const verb of ['ListRecords&metadataPrefix=oai_dc', 'ListSets']) {
                        steps.push([verb, await land(`/index.php/${ctx}/oai?verb=${verb}`, `${verb.slice(0, 8)}-1`)]);
                        for (let i = 2; i < 7; i++) {
                            const resume = page.getByRole('link', {name: 'Resume', exact: true});
                            const more = await page.getByText('There are more results.', {exact: true}).count();
                            const table = await page.locator('table.values').last().innerText().catch(() => null);
                            const err = await page.getByRole('heading', {name: 'OAI Error(s)', exact: true}).count();
                            steps.push([`${verb.slice(0, 8)} part ${i - 1}`, {more, resume: await resume.count(), error: err, last: flat(table, 300)}]);
                            if (!(await resume.count()) || err) break;
                            await resume.first().click(); await idle(page);
                            record(`config-paged-${verb.slice(0, 8)}-${i}`, await screen(page));
                        }
                    }
                    fact('config paged browser', steps);
                }
            } catch (e) { await failed(`config ${name}`, page, e); } finally { if (close) await close(); if (server) server.close(); }
        }
    }
    note(`SW19 sw19.js (${A}): HostedContextEditWindow.open(path) and save() work on a scratch context seeded with country and acronym; `
        + 'readOai() follows the redirect to Login, whose page parses to no record: read `url` for where it landed.');
});
