// Issue report docs/issues/U21-A32-A33-begin-submission-fails-during-native-import.md (U21 A32, A33; U40 A27):
// on MariaDB and MySQL, "Begin Submission" and a first French title wait for a running Native XML import and fail
// after 50 seconds.
//
// Modes (first argument):
//   steps (default)  the report's Steps: a manager exports two submissions and imports them repeated TIMES times.
//                    During one import a user with two roles presses "Begin Submission" with "Submit As" on the
//                    form; then the draft that is left: the user's lists, the manager's list, "Complete
//                    submission", "Delete Incomplete Submissions". During a second one an editor saves a first
//                    French title on the submission imported last. PART=begin or PART=title takes one of the two;
//                    PART=keyword and PART=category save a first keyword (all apps) or category (OJS) there instead;
//                    a list (PART=begin,title,keyword,category) walks each with an import of its own.
//                    FIELD=subtitle types a first English "Subtitle" instead (goes through on MySQL).
//   author           an author without "Submit As" presses "Begin Submission" during an import.
//   nb               what a fix must leave alone, no import running (runs alone): emptied fields are removed again
//                    (a subtitle, a license URL and copyright year, an announcement's short description), a kept
//                    title stays, keywords and (OJS) categories are added, removed and kept, and "Begin
//                    Submission" opens the wizard.
//
// Seeded through the kit, as the Steps' preconditions: a journal (press, server) of its own in English and French,
// four users, two submissions to export, and a third one for nb. The rest goes through the screens. Two people at
// once need two servers, since `php -S` answers one request at a time: the manager works on the probe server, the
// other person on the reauth variant, a second server on the same database. A dataset fleet has no variant: start
// its server with PHP_CLI_SERVER_WORKERS=3 and both work there.
//
// Env: TIMES, how often the two items are repeated (default: ojs 600, omp 110, ops 600); DELAY, seconds between
// "Import" and the save (default 3); OTHER=1 with PART=begin, "Begin Submission" in a second journal of the
// install; TERMS=1, the two exported submissions carry a keyword and (OJS) a category. On the mysql and mariadb
// lines the waiting statements are read from the server as root while a save waits.
//
//   PKP_E2E_LINE=mariadb PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js <app|all> \
//     shared/playwright/checks/issues/begin-submission-fails-during-native-import/walk.js [steps|author|nb]
//   (PKP_E2E_LINE=mysql likewise; without a line on PostgreSQL). One import at a time on an install.
// Fix trial: PROBE_RUN=fix (steps), nb-in / nb-out (nb), with fix.diff applied or not.
// Facts: .reports/<feature>/<id>/u21i-facts-<mode>[-<run>]-<app>.json
const {forEachApp, launch, signIn, screen, shot, record, sql, tag, idle} = require('../../../probe');
const L = require('./lib');

const MODE = process.argv.slice(2).find((a) => /^(steps|author|nb)$/.test(a)) || process.env.WALK_MODE || 'steps';
const PARTS = (process.env.PART || 'begin,title').split(',');
const TERMS = Boolean(process.env.TERMS);
const FIRST = 'Un premier titre';

forEachApp(async (app) => {
    const line = app.line || 'main';
    const times = Number(process.env.TIMES || {ojs: 600, omp: 110, ops: 600}[app.name]);
    const facts = {mode: MODE, app: app.name, line, dataset: app.dataset || null, load0: L.load()};
    const fact = (k, v) => { facts[k] = v; record(`u21i-facts-${MODE}`, facts); console.log(`[${MODE} ${line} ${app.name} ${process.env.PROBE_RUN || ''}] ${k}: ${JSON.stringify(v).slice(0, 2600)}`); };
    const snap = async (page, name) => { const s = await screen(page); record(`u21i-${MODE}-${name}`, s); await shot(page, `u21i-${MODE}-${name}`).catch(() => {}); return s; };

    // ------------------------------------------------------------ the preconditions
    const t = tag('i');
    const editorial = app.name === 'ops' ? 'manager' : 'editor';
    const C = await app.api.createContext({
        tag: t, enableAnnouncements: true, ...(app.name === 'ojs' ? {categories: [{path: 'first', title: 'First Category'}, {path: 'second', title: 'Second Category'}]} : {}), context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']},
        users: [
            {username: `${t}m`, roles: ['manager']}, {username: `${t}e`, roles: [editorial]},
            {username: `${t}a`, roles: ['author'], givenName: 'Quilla', familyName: 'Brandt'},
            {username: `${t}b`, roles: [editorial, 'author'], givenName: 'Bo', familyName: 'Lind'},
        ],
    });
    const ctx = C.path || t;
    const mk = async (key, title, terms = {}) => {
        const s = await app.api.createSubmission({context: ctx, tag: `${t}${key}`, submitter: `${t}a`, title: `${title} ${t}`, ...terms,
            contributors: [{givenName: 'Sven', familyName: 'Holm', email: `${t}${key}@mail.test`, country: 'CA'}]});
        return {id: s.submissionId, title: `${title} ${t}`, pub: Number(sql(app, `select max(publication_id) from publications where submission_id = ${s.submissionId}`))};
    };
    const carried = TERMS ? {keywords: ['imported'], ...(app.name === 'ojs' ? {categories: ['second']} : {})} : {};
    const one = await mk('s1', 'Source One', carried);
    const two = await mk('s2', 'Source Two', carried);
    const newest = await mk('n', 'Newest');
    fact('seed', {ctx, one, two, newest});

    const base = (origin) => `${origin}/index.php/${ctx}/en`;
    const BA = base(app.baseURL);
    const OB = app.dataset ? app.baseURL : app.variant('reauth');
    const BB = base(OB);
    const settings = (table, key, id) => sql(app, `select setting_name, locale, setting_value from ${table} where ${key} = ${id} order by setting_name, locale`).split('\n').filter(Boolean).map((x) => L.flat(x, 160));

    const A = await launch(app);
    const a = A.page;
    const B = await launch(app);
    const b = B.page;
    const calls = [];
    const started = new Map();
    B.context.on('request', (r) => { if (r.method() !== 'GET') started.set(r, Date.now()); });
    B.context.on('response', (r) => {
        const q = r.request();
        if (!started.has(q)) return;
        const c = {at: started.get(q), op: q.headers()['x-http-method-override'] || q.method(), url: r.url().replace(/^https?:\/\/[^/]+/, '').split('?')[0], status: r.status(), seconds: L.sec(Date.now() - started.get(q))};
        calls.push(c);
        if (r.status() >= 400) r.text().then((x) => { c.answer = L.flat(x, 400); }).catch(() => {});
    });

    /** The other person signs in afresh as `user`. */
    const signInB = async (user) => { await B.context.clearCookies(); await signIn(b, user, {contextPath: ctx, origin: OB}); };
    /** Press, wait for the last answer; with an import, press DELAY s after "Import". */
    async function timed(name, press, run = null) {
        const t0 = Date.now();
        const stop = L.sampler(line);
        let error = null;
        const result = await press().catch((e) => { error = L.flat(e.message, 300); return null; });
        const out = {result, seconds: L.sec(Date.now() - t0), error};
        if (run) Object.assign(out, {pressedAfterImport: L.sec(t0 - run.start), importStillRunning: run.end === null});
        Object.assign(out, await stop());
        const s = await snap(b, name);
        out.notices = s.notices;
        out.url = s.url.replace(OB, '');
        out.requests = calls.filter((c) => c.at >= t0 - 50).map(({at, ...c}) => ({sentAt: L.sec(at - t0), ...c}));
        out.load = L.load();
        fact(name, out);
        return out;
    }
    async function runImport(file) {
        await L.openNative(a, BA);
        const upload = await L.chooseFile(a, file.file);
        const run = await L.pressImport(a);
        await L.sleep(1000 * Number(process.env.DELAY || 3));
        return Object.assign(run, {upload});
    }
    const importFact = async (name, run) => { await run.done; fact(name, {upload: run.upload, status: run.status, seconds: L.sec(run.end - run.start), text: run.text, error: run.error}); };

    try {
        if (MODE === 'nb') {
            // an editor stores a subtitle, then empties it
            await signInB(`${t}e`);
            for (const text of ['A first subtitle', '']) {
                await L.openPublication(b, BB, newest, 'titleAbstract');
                await L.typeRich(b, L.SUBTITLE, text);
                const saved = await L.savePublication(b);
                await idle(b);
                await L.openPublication(b, BB, newest, 'titleAbstract');
                fact(text ? 'subtitle typed' : 'subtitle emptied', {saved, title: await L.rich(b, L.TITLE), subtitle: await L.rich(b, L.SUBTITLE), stored: settings('publication_settings', 'publication_id', newest.pub)});
            }
            // a license URL and a copyright year, then emptied
            const field = (n) => b.locator(`input[name="${n}"]`);
            for (const [url, year] of [['https://example.org/license', '2020'], ['', '']]) {
                await L.openPublication(b, BB, newest, 'license');
                await field('licenseUrl').waitFor({state: 'attached', timeout: L.T});
                for (const [n, v] of [['licenseUrl', url], ['copyrightYear', year]]) {
                    if (!(await field(n).isEnabled())) await b.locator('.pkpFormField').filter({has: field(n)}).getByRole('button', {name: 'Override'}).click();
                    await field(n).fill(v);
                }
                const saved = await L.savePublication(b);
                await idle(b);
                await L.openPublication(b, BB, newest, 'license');
                fact(url ? 'license typed' : 'license emptied', {saved, licenseUrl: await field('licenseUrl').inputValue(), copyrightYear: await field('copyrightYear').inputValue(), stored: settings('publication_settings', 'publication_id', newest.pub)});
            }
            await snap(b, 'license-emptied');
            // keywords (and on OJS categories): two added, the first removed, then "Save" with nothing changed
            const terms = () => [sql(app, `select s.setting_value from controlled_vocabs v join controlled_vocab_entries e on e.controlled_vocab_id = v.controlled_vocab_id join controlled_vocab_entry_settings s on s.controlled_vocab_entry_id = e.controlled_vocab_entry_id and s.setting_name = 'name' where v.symbolic = 'submissionKeyword' and v.assoc_id = ${newest.pub} order by e.seq`),
                sql(app, `select c.path from publication_categories p join categories c on c.category_id = p.category_id where p.publication_id = ${newest.pub} order by c.path`)].map((x) => x.split('\n').filter(Boolean).join(', '));
            for (const [screenKey, add, names] of [['metadata', L.typeKeyword, ['Alpha', 'Beta']], ...(app.name === 'ojs' ? [['issue', L.pickCategory, ['First Category', 'Second Category']]] : [])]) {
                for (const step of ['two added', 'the first removed', 'saved unchanged', 'the last removed']) {
                    await L.openPublication(b, BB, newest, screenKey);
                    if (step === 'two added') for (const n of names) await add(b, n);
                    if (step === 'the first removed') await L.removeChip(b, names[0]);
                    if (step === 'the last removed') await L.removeChip(b, names[1]);
                    const saved = await L.savePublication(b);
                    await idle(b);
                    await L.openPublication(b, BB, newest, screenKey);
                    fact(`${screenKey}, ${step}`, {saved, chips: await L.chips(b), stored: terms()});
                }
            }
            // an announcement's short description, then emptied (an Eloquent model, the trait's other user)
            const SHORT = 'announcement-descriptionShort-control-en';
            const listAt = async () => { await b.goto(`${BB}/management/settings/announcements`); await idle(b); };
            const saveAnnouncement = async () => { const r = b.waitForResponse((x) => /\/announcements(\/\d+)?$/.test(x.url().split('?')[0]) && x.request().method() !== 'GET', {timeout: L.T}); await b.getByRole('dialog').getByRole('button', {name: 'Save', exact: true}).last().click(); return (await r).status(); };
            await signInB(`${t}m`);
            await listAt();
            await b.getByRole('button', {name: 'Add Announcement', exact: true}).click();
            await b.locator('input[name="title-en"]').waitFor({timeout: L.T});
            await idle(b);
            await b.locator('input[name="title-en"]').fill(`Notice ${t}`);
            await L.typeRich(b, SHORT, 'Short text');
            const announcement = () => Number(sql(app, `select max(announcement_id) from announcement_settings where setting_name = 'title' and setting_value = 'Notice ${t}'`));
            const added = await saveAnnouncement();
            await idle(b);
            fact('announcement added', {saved: added, stored: settings('announcement_settings', 'announcement_id', announcement())});
            await listAt();
            await b.locator('.listPanel__item').filter({hasText: `Notice ${t}`}).first().getByRole('button', {name: 'Edit'}).click();
            await b.locator('input[name="title-en"]').waitFor({timeout: L.T});
            await idle(b);
            await L.typeRich(b, SHORT, '');
            const emptied = await saveAnnouncement();
            await idle(b);
            fact('announcement emptied', {saved: emptied, stored: settings('announcement_settings', 'announcement_id', announcement())});
            // "Begin Submission" with "Submit As", no import
            await signInB(`${t}b`);
            fact('start form', await L.fillStart(b, BB, `Quiet ${t}`, 'editorial'));
            await timed('begin, no import', () => L.begin(b));
            return;
        }

        // ------------------------------------------------------------ the import file
        await signIn(a, `${t}m`, {contextPath: ctx});
        await L.openNative(a, BA);
        const file = L.repeatItems(await L.exportItems(app, a, [one.title, two.title]), times);
        fact('import file', file);

        if (MODE === 'author' || PARTS.includes('begin')) {
            const user = MODE === 'author' ? `${t}a` : `${t}b`;
            const title = `Begun ${t}`;
            // OTHER=1: the user and their submission are another journal's on the same install
            const other = process.env.OTHER ? await app.api.createContext({tag: `${t}o`, users: [{username: `${t}bo`, roles: [editorial, 'author']}]}) : null;
            if (other) { await B.context.clearCookies(); await signIn(b, `${t}bo`, {contextPath: other.path || `${t}o`, origin: OB}); } else await signInB(user);
            fact('start form', await L.fillStart(b, other ? BB.replace(ctx, other.path || `${t}o`) : BB, title, MODE === 'author' ? null : 'editorial'));
            await snap(b, 'start-form');
            const run = await runImport(file);
            const press = await timed('begin', () => L.begin(b), run);
            await importFact('import 1', run);
            if (other) return;
            const left = sql(app, `select s.submission_id, s.current_publication_id, (select count(*) from publications p where p.submission_id = s.submission_id), (select count(*) from stage_assignments x where x.submission_id = s.submission_id) from submissions s where s.context_id = ${C.contextId} and s.submission_progress <> '' order by 1`).split('\n').filter(Boolean);
            fact('unfinished submissions [id, publication, publications, participants]', left);
            const id = left.length ? left[left.length - 1].split('|')[0] : null;
            const rows = async (page) => (await page.locator('table tbody tr').allInnerTexts()).map((x) => L.flat(x, 200));
            const list = async (page, address, name) => { await page.goto(address); await page.locator('table tbody tr').first().waitFor({timeout: L.T}).catch(() => {}); await idle(page); const s = await snap(page, name); return {heading: L.flat(s.text.main, 60), rows: (await rows(page)).slice(0, 5)}; };
            fact('my submissions', await list(b, `${BB}/dashboard/mySubmissions`, 'my-submissions'));
            fact('my incomplete submissions', await list(b, `${BB}/dashboard/mySubmissions?currentViewId=incomplete-submissions`, 'my-incomplete'));
            if (MODE === 'steps' && id) {
                const errors = [];
                const watch = (e) => errors.push(L.flat(e.message, 200));
                a.on('pageerror', watch);
                a.on('console', (m) => { if (m.type() === 'error') errors.push(L.flat(m.text(), 200)); });
                const find = async (name) => {
                    await list(a, `${BA}/dashboard/editorial?currentViewId=active`, `${name}-whole`);
                    const box = a.getByRole('searchbox', {name: /Search submissions, ID/}).last();
                    await box.fill(String(id));
                    await box.press('Enter');
                    await L.sleep(2500);
                    await snap(a, name);
                    return {id, rows: await rows(a), errors: [...new Set(errors)].slice(0, 5)};
                };
                fact('active submissions, the manager', await find('active-manager'));
                if (/^refused/.test(press.result || '')) {
                    const row = a.locator('table tbody tr').filter({hasText: id}).first();
                    const answer = a.waitForResponse((r) => /\/submission\?id=/.test(r.url()), {timeout: L.T}).catch(() => null);
                    await row.getByText('Complete submission', {exact: true}).first().click();
                    const r = await answer;
                    await L.sleep(2500);
                    const s = await snap(a, 'complete-submission');
                    fact('complete submission, the manager', {status: r && r.status(), url: a.url().replace(app.baseURL, ''), text: L.flat(s.text.main || s.text.body, 300)});
                    // Delete Incomplete Submissions
                    await find('before-delete');
                    await a.getByRole('button', {name: 'More Actions', exact: true}).first().click();
                    await a.getByRole('menuitem', {name: 'Delete Incomplete Submissions'}).click();
                    await L.sleep(800);
                    const box = row.getByRole('checkbox');
                    const boxes = await box.count();
                    if (boxes) {
                        await box.first().locator('xpath=..').click(); // the drawn box covers the input
                        await a.getByRole('button', {name: 'Delete Incomplete Submissions', exact: true}).click();
                        const d = a.getByRole('dialog').filter({hasText: 'Confirm Delete of Incomplete Submissions'});
                        await d.waitFor({timeout: L.T});
                        const removed = a.waitForResponse((x) => /\/submissions/.test(x.url()) && x.request().method() !== 'GET', {timeout: L.T}).catch(() => null);
                        await d.getByRole('button').filter({hasText: /Delete|Confirm|OK|Yes/}).first().click();
                        const x = await removed;
                        await L.sleep(2500);
                        fact('delete incomplete submissions', {status: x && x.status(), request: x && `${x.request().method()} ${x.url().replace(app.baseURL, '')}`, after: await find('after-delete'), stored: sql(app, `select count(*) from submissions where submission_id = ${id}`)});
                    } else fact('delete incomplete submissions', {boxes, row: L.flat(await row.innerText().catch(() => null), 200)});
                }
            }
        }

        // the editor fills in a field of the submission imported last for the first time, and saves during an import
        const FIELDS = {
            title: {screen: 'titleAbstract', type: async () => { await L.showFrench(b); await L.typeRich(b, L.FIELD, FIRST); }, read: async () => { await L.showFrench(b); return L.rich(b, L.FIELD); }},
            keyword: {screen: 'metadata', type: () => L.typeKeyword(b, 'First keyword'), read: () => L.chips(b)},
            category: {screen: 'issue', type: () => L.pickCategory(b, 'First Category'), read: () => L.chips(b)},
        };
        for (const part of MODE === 'steps' ? PARTS.filter((p) => FIELDS[p]) : []) {
            const f = FIELDS[part];
            const last = sql(app, `select submission_id, current_publication_id from submissions where context_id = ${C.contextId} and submission_progress = '' order by submission_id desc limit 1`).trim().split('|');
            const target = {id: Number(last[0]), pub: Number(last[1])};
            await signInB(`${t}e`);
            await L.openPublication(b, BB, target, f.screen);
            await f.type();
            await snap(b, `${part}-typed`);
            const run = await runImport(file);
            await timed(`${part} save`, () => L.savePublication(b), run);
            fact(`${part}, on the page`, {target, value: await f.read()});
            await importFact(`import, ${part}`, run);
            await L.openPublication(b, BB, target, f.screen);
            fact(`${part}, after a reload`, {value: await f.read(), ...(part === 'title' ? {title: await L.rich(b, L.TITLE), stored: settings('publication_settings', 'publication_id', target.pub)} : {})});
            await snap(b, `${part}-reloaded`);
        }
    } catch (e) {
        fact('ERROR', L.flat(e.stack || e.message, 1500));
        await snap(b, 'error').catch(() => {});
        await snap(a, 'error-manager').catch(() => {});
        process.exitCode = 1;
    } finally {
        await A.close();
        await B.close();
    }
});
