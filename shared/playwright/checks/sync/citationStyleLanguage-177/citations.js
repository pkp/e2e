// PR review of pkp/pkp-lib#14117 (pkp/citationStyleLanguage#177, stable-3_5_0): getCitation() falls back to the
// submission's own context when the request has none, and builds the citation's address from that context's path.
// The CLI worker's half is checks/sync/pkp-lib-10744/cli-worker.js; this one drives what else calls getCitation():
//   seed     one published item per app in a scratch context (OMP: with a chapter that has its own page)
//   capture  its landing page's citation block, every style of citationstylelanguage/get and the two downloads
//            (OMP: the book's and the chapter's), over HTTP; written to citations-<RUN>-<app>.json, to be compared
//            between the base and the head (the same seed, so byte for byte)
//   runner   (OJS, OPS) the ORCID citation a queued search job builds when it runs at the end of a web request
//            (`[queues] job_runner = On`, the shipped default): a request of the item's own context, of another
//            context, of the site's own page, and by the command-line worker (one job)
// No assertions: the script records, the reader judges.
//
//   PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature <f> --reset --apps ojs,omp,ops
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=<f> PROBE_AGENT=<id> RUN=<base|head> [PHASES=seed,capture,runner] \
//     node bin/probe.js all shared/playwright/checks/sync/citationStyleLanguage-177/citations.js
const fs = require('fs');
const path = require('path');
const {forEachApp, record, tag, sql, cli, outDir} = require('../../../probe');

const RUN = process.env.RUN || 'base';
const PHASES = (process.env.PHASES || 'seed,capture,runner').split(',');
const STYLES = ['acm-sig-proceedings', 'acs-nano', 'apa', 'associacao-brasileira-de-normas-tecnicas', 'chicago-author-date',
    'harvard-cite-them-right', 'ieee', 'modern-language-association', 'turabian-fullnote-bibliography', 'vancouver', 'ama'];

const flat = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const get = async (url) => {
    const r = await fetch(url);
    return {status: r.status, body: await r.text()};
};

forEachApp(async (app) => {
    const isOMP = app.name === 'omp';
    const stateFile = path.join(outDir(), `citations-state-${app.name}.json`);
    const S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
    const orcid = isOMP ? {} : {orcid: {enabled: true, apiType: 'memberSandbox', city: 'Vancouver'}};
    const item = (key, extra = {}) => app.api.createSubmission({
        tag: `${S.t}${key}`, context: S.a, submitter: `${S.t}au`, title: `Lanterns ${key} & tides`, published: true,
        ...(app.name === 'ojs' ? {issue: {volume: 1, number: 1, year: 2026}} : {}), ...extra,
    });

    if (PHASES.includes('seed') && !S.a) {
        S.t = tag('csl177');
        const plugins = {citationstylelanguageplugin: {enabled: true}};
        const a = await app.api.createContext({tag: `${S.t}a`, context: {name: `Alpha ${S.t}`}, plugins, ...orcid,
            users: [{username: `${S.t}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author'}],
            ...(app.name === 'ojs' ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {})});
        const b = await app.api.createContext({tag: `${S.t}b`, context: {name: `Beta ${S.t}`}, plugins, ...orcid});
        S.a = a.path || `${S.t}a`;
        S.b = b.path || `${S.t}b`;
        const r = await item('one', isOMP ? {chapters: [{title: 'Tides', authors: [`${S.t}au`], page: true}]} : {});
        S.one = {id: r.submissionId, pub: r.publicationId, chapters: r.chapters || null};
        fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
        console.log(`[seed] ${app.name}`, JSON.stringify(S));
    }

    if (PHASES.includes('capture')) {
        if (isOMP) {
            // the 3.5 seed leaves the contributor without a role; a chapter's citation needs a "Chapter Author"
            sql(app, `update authors set user_group_id=(select g.user_group_id from user_groups g join user_group_settings n on n.user_group_id=g.user_group_id and n.setting_name='nameLocaleKey' and n.setting_value='default.groups.name.chapterAuthor' join presses p on p.press_id=g.context_id where p.path='${S.a}') where publication_id=${S.one.pub}`);
        }
        // OJS answers 404 to a citation request that names no issue
        const issue = app.name === 'ojs' ? `&issueId=${sql(app, `select setting_value from publication_settings where publication_id=${S.one.pub} and setting_name='issueId' union select issue_id::text from publications where publication_id=${S.one.pub} and issue_id is not null`).split('\n')[0]}` : '';
        const out = {};
        const root = app.url(`/index.php/${S.a}`);
        const view = app.name === 'ojs' ? 'article/view' : app.name === 'ops' ? 'preprint/view' : 'catalog/book';
        const chapter = S.one.chapters && S.one.chapters[0] && S.one.chapters[0].id;
        const pages = {item: `${root}/${view}/${S.one.id}`, ...(chapter ? {chapter: `${root}/${view}/${S.one.id}/chapter/${chapter}`} : {})};
        for (const [k, url] of Object.entries(pages)) {
            const p = await get(url);
            const m = /<div[^>]*id="citationOutput"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/.exec(p.body);
            out[`page:${k}`] = {status: p.status, citation: m ? flat(m[0]) : null};
        }
        for (const c of chapter ? ['', `&chapterId=${chapter}`] : ['']) {
            const q = `submissionId=${S.one.id}&publicationId=${S.one.pub}${issue}${c}`;
            for (const s of STYLES) {
                const r = await get(`${root}/citationstylelanguage/get/${s}?${q}&return=json`);
                out[`get:${s}${c}`] = {status: r.status, body: flat(r.body)};
            }
            for (const s of ['ris', 'bibtex']) {
                const r = await get(`${root}/citationstylelanguage/download/${s}?${q}`);
                out[`download:${s}${c}`] = {status: r.status, body: r.body};
            }
        }
        record(`citations-${RUN}`, out);
        const statuses = Object.values(out).map((x) => x.status);
        console.log(`[capture ${RUN}] ${app.name}: ${statuses.length} reads, statuses ${[...new Set(statuses)].join(',')}`, JSON.stringify(out[`page:item`]).slice(0, 700));
        console.log(out['download:bibtex'].body.slice(0, 700));
        if (chapter) console.log(out[`download:ris&chapterId=${chapter}`].body.slice(0, 700));
    }

    if (PHASES.includes('runner') && !isOMP) {
        const configFile = path.isAbsolute(app.configFile) ? app.configFile : path.join(app.root, app.configFile);
        const original = fs.readFileSync(configFile, 'utf8');
        const jobs = () => Number(sql(app, 'select count(*) from jobs').trim());
        const out = {};
        for (const [where, url] of Object.entries({
            own: app.url(`/index.php/${S.a}/about`), other: app.url(`/index.php/${S.b}/about`), site: app.url('/index.php/index/en/index'), worker: null,
        })) {
            sql(app, 'delete from jobs'); // the scratch fleet's queue: only this item's jobs run
            const s = await item(`${RUN}${where}`, {author: {orcid: 'https://orcid.org/0000-0002-1825-0097', orcidIsVerified: false}});
            sql(app, `update authors set user_group_id=(select user_group_id from authors where user_group_id is not null limit 1) where publication_id=${s.publicationId} and user_group_id is null`);
            const maxFailed = Number(sql(app, 'select coalesce(max(id),0) from failed_jobs').trim());
            const list = `select id, substring(payload from '"displayName":"([^"]+)"') from`;
            // verified only after the publish, so that the one deposit is the search job's: the deposit job is unique
            // per author, and the publish's own, still queued, would swallow it
            sql(app, `delete from author_settings where setting_name='orcidIsVerified' and author_id in (select author_id from authors where publication_id=${s.publicationId})`);
            sql(app, `insert into author_settings (author_id, locale, setting_name, setting_value) select a.author_id, '', v.n, v.v from authors a, (values ('orcidIsVerified','1'), ('orcidAccessToken','test-token'), ('orcidRefreshToken','test-refresh'), ('orcidAccessScope','/activities/update'), ('orcidAccessExpiresOn','2046-12-22 00:00:00')) as v(n, v) where a.publication_id=${s.publicationId}`);
            const queued = sql(app, `${list} jobs order by id`).split('\n').filter(Boolean);
            const statuses = [];
            if (!url) {
                cli(app, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1', '--max-jobs=1']);
            } else try {
                fs.writeFileSync(configFile, original.replace(/^job_runner\s*=.*$/m, 'job_runner = On\njob_runner_max_jobs = 1'));
                // one job per request: the search job runs, the deposit it queues is left to be read
                const searchLeft = () => Number(sql(app, `select count(*) from jobs where payload like '%UpdateSubmissionSearchJob%'`).trim());
                for (let i = 0; i < 12 && searchLeft() > 0; i++) {
                    statuses.push((await get(url)).status);
                    await new Promise((r) => setTimeout(r, 1000));
                }
            } finally {
                fs.writeFileSync(configFile, original);
            }
            out[where] = {
                submission: s.submissionId, queued, statuses, left: jobs(),
                failed: sql(app, `${list} failed_jobs where id > ${maxFailed} order by id`).split('\n').filter(Boolean),
                errors: sql(app, `select distinct left(exception, 90) from failed_jobs where id > ${maxFailed}`).split('\n').filter(Boolean),
                works: sql(app, `select replace(replace(payload, E'\\n', ' '), '\\/', '/') from jobs where payload like '%DepositOrcidSubmission%' order by id`)
                    .split('\n').filter(Boolean).map((p) => ({
                        address: (/s:3:[\\"]+url[\\"]+;s:\d+:[\\"]+(https?:[^"\\]+)/.exec(p) || [])[1],
                        citation: (/@[a-z]+\{[\s\S]*?month=\{[^}]*\}/.exec(p) || [''])[0],
                    })),
            };
            console.log(`[runner ${RUN}] ${app.name} ${where}: ${JSON.stringify(out[where]).slice(0, 2500)}`);
        }
        record(`runner-${RUN}`, out);
    }
});
