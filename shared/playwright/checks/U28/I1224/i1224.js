// U28 claim check, chunk I1224 (housekeeping 2026-12-24): four rows of docs/tracking/incidentals.md, first seen on
// 3.5 or read in the code, asked of `main`. Entry script; records facts and screens, asserts nothing: the reader judges.
//
// PART (comma-separated; default html,review,revisions; `lang` needs a dataset fleet, below):
//   html       U69, the HTML view page: a book's HTML file (article.html, which names article.css and figure.png)
//              with neither uploaded (B1) and with figure.png as a media file (B2); a visitor, a Reader, the manager;
//              the missing file's own address typed. OJS and OPS: the same file as a galley (the control).
//   review     U28 Side effects "Submitting", OJS and OMP: a reviewer submits while an assigned editor's account is
//              disabled (S1: ed, sd disabled, ed2, in that order; accepted on screen first), presses "Submit Review"
//              again, reloads; S2 the control without the disabled editor; S4 the same editors, a decline.
//   revisions  U26 Side effects "Author uploads a revised file", OJS and OMP: "Upload revisions" with R1 (ed + sd
//              disabled, no earlier notice), R2 (the same after a first upload made while sd was enabled: the
//              control and the earlier notice in one), R3 (sd alone, no earlier notice).
//   lang       U57 Rule 20, three apps, on a dataset fleet's own config: "Change Language" by the Journal manager
//              (Settings › Workflow) and an Author (Profile) with the journal's own address in config.inc.php: none,
//              the full /index.php/<path> form, a host of its own, a path of its own. A small proxy in this
//              process does the web server's rewrite; the config file is put back at the end.
// `review` and `revisions` disable the account on screen (Users & Roles, "Disable User").
//
//   PROBE_RUN=r1 PROBE_FEATURE=U28 PROBE_AGENT=ccI1224 bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     shared/playwright/checks/U28/I1224/i1224.js                                       (then PROBE_RUN=r2)
//   npm run fleet-prep -- --feature U28-I1224 --dataset <n> --reset --notes U28            (first, for `lang`: a dataset
//     fleet needs a feature name of its own; outputs then go to .reports/U28-I1224/ccI1224/)
//   PART=lang PKP_E2E_DATASET=<n> PROBE_FEATURE=U28-I1224 PROBE_AGENT=ccI1224 PROBE_RUN=r1 bin/app-lock.sh exclusive <app> -- …
// 2026-12-24 runs: r1, r2 on all three apps (r1 on OJS lost S2, S4 and the disabling to a loaded machine), r3 PART=html
// on OJS and OPS, r4 PART=review,revisions on OJS; lang r1, r2 on all three.
// Libraries only, nothing runs first: ../../issues/submit-fails-disabled-editor-on-draft/lib.js,
// ../../issues/author-revisions-upload-offered-then-refused/lib.js,
// ../../issues/site-pages-sign-in-language-base-url-index/lib.js.
const fs = require('fs');
const http = require('http');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle, tag, sql, serverLog, usageLog} = require('../../../probe');
const L = require('../../issues/submit-fails-disabled-editor-on-draft/lib.js');
const A = require('../../issues/author-revisions-upload-offered-then-refused/lib.js');
const {setAddresses} = require('../../issues/site-pages-sign-in-language-base-url-index/lib.js');

const PARTS = (process.env.PART || 'html,review,revisions').split(',');
const flat = (s, n = 500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

forEachApp(async (app) => {
    const isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const facts = {app: app.name, parts: PARTS};
    const save = () => record(`facts-${PARTS.join('_')}`, facts);
    const fact = (k, v) => { facts[k] = v; save(); console.log(`[${app.name}] ${k}: ${JSON.stringify(v).slice(0, 1400)}`); };
    let page, close;
    const snap = async (name) => {
        const s = await screen(page).catch((e) => ({url: page.url(), error: flat(e.message, 200), text: {}, notices: []}));
        record(`u28i24-${name}`, s);
        await shot(page, `u28i24-${name}`).catch(() => {});
        return s;
    };
    const step = async (name, fn) => {
        try { await fn(); } catch (e) { fact(`${name}-FAILED`, flat(e.stack || e.message, 900)); await snap(`${name}-failed`).catch(() => {}); }
    };
    const fresh = async (options) => { if (close) await close(); ({page, close} = await launch(app, options)); };

    // ── html ────────────────────────────────────────────────────────────────────────────────
    const html = async () => {
        await fresh();
        const t = tag('u28i24h');
        const c = await app.api.createContext({tag: t, users: [
            {username: `${t}mgr`, roles: ['manager']}, {username: `${t}rdr`, roles: ['reader']}, {username: `${t}au`, roles: ['author']}]});
        const file = isOPS ? 'preprint.html' : 'article.html';
        const books = {};
        for (const [k, media] of [['B1', []], ['B2', [{file: 'figure.png'}]]]) {
            const s = await app.api.createSubmission({tag: `${t}${k.toLowerCase()}`, context: t, submitter: `${t}au`, title: `${k} ${t}`, published: true, mediaFiles: media,
                ...(isOMP ? {publicationFormats: [{name: 'HTML', file}]} : {galleys: [{label: 'HTML', file}]})});
            books[k] = s.submissionId;
        }
        fact('html-seed', {t, books, file});
        const log = serverLog(app);
        const dir = isOMP ? 'catalog/book' : isOPS ? 'preprint/view' : 'article/view';
        for (const who of [null, 'rdr', 'mgr']) {
            for (const k of ['B1', 'B2']) await step(`html-${who || 'visitor'}-${k}`, async () => {
                if (who) await signIn(page, `${t}${who}`, {contextPath: t}); else await signOut(page).catch(() => {});
                await page.goto(app.url(`/index.php/${t}/en/${dir}/${books[k]}`)); await idle(page);
                const got = [], from = log.mark(), use = usageLog(app, {contextId: c.contextId}), useFrom = use.mark();
                const on = (r) => { if (/\.(css|png)(\?|$)/.test(r.url()) && !/\/(plugins|lib|styles|templates|public)\//.test(r.url())) got.push({status: r.status(), url: r.url(), type: r.headers()['content-type']}); };
                page.on('response', on);
                await page.locator('a.obj_galley_link, a.cmp_download_link').filter({hasText: 'HTML'}).first().click();
                await page.waitForLoadState('load').catch(() => {}); await idle(page); await sleep(1500);
                const s = await snap(`html-${who || 'visitor'}-${k}`);
                const frames = [];
                for (const f of page.frames().slice(1)) frames.push({url: f.url(), text: flat(await f.locator('body').innerText().catch(() => null), 200),
                    images: await f.locator('img').evaluateAll((i) => i.map((x) => ({src: x.getAttribute('src'), width: x.naturalWidth}))).catch(() => null)});
                page.off('response', on);
                const out = {url: page.url(), title: s.title, frames, got, visits: await Promise.resolve(use.since(useFrom)).then((v) => v.map((x) => flat(JSON.stringify(x), 420)), (e) => flat(e.message, 200)), serverLog: log.since(from, {only: `/${t}/`}).slice(0, 6).map((x) => flat(x, 260))};
                const missing = got.find((g) => g.status >= 400 || /html/.test(g.type || ''));
                if (missing) {
                    const r = await page.goto(missing.url); await idle(page).catch(() => {});
                    const m = await snap(`html-${who || 'visitor'}-${k}-missing-typed`);
                    out.typed = {url: missing.url, status: r && r.status(), title: m.title, body: flat(await page.locator('body').innerText().catch(() => null), 250)};
                }
                fact(`html-${who || 'visitor'}-${k}`, out);
            });
        }
    };

    // ── shared by review and revisions: a scratch context, the disabling, the mail ────────────
    const people = {mgr: ['Mona', 'Managerson', 'manager'], ed: ['Eda', 'Firstson', 'editor'], sd: ['Sid', 'Offson', 'sectionEditor'], ed2: ['Sue', 'Lastson', 'sectionEditor'],
        au: ['Alex', 'Authorson', 'author'], rv: ['Rhea', 'Reviewson', 'externalReviewer']};
    const makeContext = async (t) => app.api.createContext({tag: t, context: {contactName: `Contact ${t}`, contactEmail: `${t}c@mail.test`},
        users: Object.entries(people).map(([k, [givenName, familyName, role]]) => ({username: t + k, roles: [role], givenName, familyName}))});
    const send = isOMP ? ['skipInternalReview'] : ['sendExternalReview'];
    const stage = isOMP ? {stage: 'external'} : {};
    const seed = async (t, k, editors, {decisions = [], status}) => {
        const title = `${k} ${t}`;
        const s = await app.api.createSubmission({tag: `${t}${k.toLowerCase()}`, context: t, submitter: `${t}au`, title, files: [{file: 'article.pdf'}],
            decisions: [...send, ...decisions], reviewRounds: [{...stage, files: [{file: 'notes.md'}], reviewers: [{username: `${t}rv`, status}]}],
            participants: editors.map((e) => ({username: t + e, role: people[e][2]}))});
        const order = sql(app, `SELECT u.username FROM stage_assignments sa JOIN users u ON u.user_id = sa.user_id WHERE sa.submission_id = ${s.submissionId} ORDER BY sa.stage_assignment_id`).split('\n').map((x) => x.replace(t, ''));
        return {id: s.submissionId, title, order};
    };
    const disableSid = async (t) => {
        await signIn(page, `${t}mgr`, {contextPath: t});
        // On a loaded machine the window outlives the page object's wait: what is stored decides.
        const out = await L.disableUser(page, {...app, contextPath: t}, people.sd.slice(0, 2).join(' ')).catch((e) => ({slow: flat(e.message, 120)}));
        await snap('disabled');
        return {...out, stored: sql(app, `SELECT disabled FROM users WHERE username = '${t}sd'`).trim()};
    };
    /** Subjects of the mail each editor of the scratch context got since `since`. */
    const mail = async (t, since) => {
        await sleep(1500);
        const out = {};
        for (const k of ['ed', 'sd', 'ed2']) {
            const res = await app.mail._search({to: `${t}${k}@mail.test`, since}).catch(() => ({messages: []}));
            out[k] = (res.messages || []).map((m) => m.Subject);
        }
        return out;
    };
    /** The workflow as `who` sees it, then its "Activity Log" rows. */
    const workflow = async (t, who, s, name) => {
        await fresh();
        await signIn(page, t + who, {contextPath: t});
        await page.goto(app.url(`/index.php/${t}/en/dashboard/editorial?workflowSubmissionId=${s.id}`));
        await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 60_000}); await idle(page);
        await page.getByText('Refreshing data').first().waitFor({state: 'hidden', timeout: 60_000}).catch(() => {}); await sleep(800);
        const sn = await snap(name);
        const out = {text: flat(sn.text.dialog, 900)};
        await page.getByRole('button', {name: 'Activity Log', exact: true}).first().click(); await page.getByText('Date', {exact: true}).last().waitFor({timeout: 45_000}).catch(() => {}); await idle(page); await sleep(1500);
        out.log = flat((await snap(`${name}-log`)).text.dialog, 900);
        return out;
    };

    // ── review ──────────────────────────────────────────────────────────────────────────────
    const review = async () => {
        await fresh();
        const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js');
        const t = tag('u28i24r');
        await makeContext(t);
        const S = {S1: await seed(t, 'S1', ['ed', 'sd', 'ed2'], {status: 'invited'}), S2: await seed(t, 'S2', ['ed', 'ed2'], {status: 'invited'}), S4: await seed(t, 'S4', ['ed', 'sd', 'ed2'], {status: 'invited'})};
        fact('review-seed', {t, S});
        fact('review-disabled', await disableSid(t));
        const log = serverLog(app);
        const stored = (s) => sql(app, `SELECT date_confirmed IS NOT NULL, declined, date_completed IS NOT NULL, step FROM review_assignments WHERE submission_id = ${s.id}`).trim();
        const watch = () => {
            const seen = [], on = (r) => { if (r.request().method() === 'POST' && /reviewer/i.test(r.url())) seen.push({status: r.status(), url: r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 160)}); };
            page.on('response', on);
            return () => { page.off('response', on); return seen; };
        };
        let w;
        const press = async (key, s) => {
            const since = new Date(), from = log.mark(), stop = watch();
            await w.pressSubmitReview().catch((e) => fact(`${key}-press-error`, flat(e.message, 300)));
            await w.answerSubmitConfirm('OK').catch((e) => fact(`${key}-confirm-error`, flat(e.message, 300)));
            await sleep(5000);
            const sn = await snap(key);
            fact(key, {posts: stop(), url: page.url(), tab: flat(await page.locator('[role=tab][aria-selected=true]').innerText().catch(() => null), 60), notices: sn.notices,
                submitShown: await page.getByRole('button', {name: 'Submit Review', exact: true}).isVisible().catch(() => false),
                submitEnabled: await page.getByRole('button', {name: 'Submit Review', exact: true}).isEnabled({timeout: 1000}).catch(() => null),
                screen: flat(sn.text.main, 700), log: log.since(from, {only: `/${t}/`}).slice(0, 5).map((x) => flat(x, 300)), stored: stored(s), mail: await mail(t, since)});
        };
        for (const k of ['S1', 'S2']) await step(`review-${k}`, async () => {
            const s = S[k];
            await fresh(); w = new ReviewWizardPage(page, t);
            await signIn(page, `${t}rv`, {contextPath: t});
            let since = new Date(), from = log.mark(), stop = watch();
            await w.goto(s.id);
            await w.accept();
            fact(`${k}-accept`, {posts: stop(), stored: stored(s), log: log.since(from, {only: `/${t}/`}).slice(0, 4).map((x) => flat(x, 300)), mail: await mail(t, since)});
            await w.continueToStep3();
            await w.typeComments(`Comments for ${k}.`);
            if (!isOMP) await w.chooseRecommendation((await w.recommendationOptions()).find((o) => /Accept/.test(o)));
            await snap(`${k}-step3`);
            await press(`${k}-submit`, s);
            if (k === 'S1' && facts['S1-submit'] && facts['S1-submit'].submitEnabled) await press('S1-submit-again', s);
            await page.goto(app.url(`/index.php/${t}/en/reviewer/submission/${s.id}`)); await idle(page);
            const re = await snap(`${k}-reloaded`);
            fact(`${k}-reloaded`, {tab: flat(await page.locator('[role=tab][aria-selected=true]').innerText().catch(() => null), 60), screen: flat(re.text.main, 500), stored: stored(s)});
            await page.goto(app.url(`/index.php/${t}/en/dashboard/reviewAssignments`)); await idle(page);
            fact(`${k}-list`, flat((await snap(`${k}-list`)).text.main, 600));
            await page.getByRole('button', {name: /^Tasks/}).first().click().catch(() => {}); await idle(page); await sleep(1500);
            fact(`${k}-reviewer-tasks`, flat((await snap(`${k}-reviewer-tasks`)).text.dialog, 400));
            for (const who of ['ed', 'ed2', 'mgr']) await step(`${k}-editor-${who}`, async () => fact(`${k}-editor-${who}`, await workflow(t, who, s, `${k}-editor-${who}`)));
        });
        await step('review-S4', async () => {
            const s = S.S4;
            await fresh(); w = new ReviewWizardPage(page, t);
            await signIn(page, `${t}rv`, {contextPath: t});
            const since = new Date(), from = log.mark(), stop = watch();
            await w.goto(s.id);
            await w.decline().catch((e) => fact('S4-decline-error', flat(e.message, 300)));
            await idle(page).catch(() => {}); await sleep(1500);
            const sn = await snap('S4-declined');
            fact('S4-decline', {posts: stop(), url: page.url(), title: sn.title, stored: stored(s), log: log.since(from, {only: `/${t}/`}).slice(0, 4).map((x) => flat(x, 300)), mail: await mail(t, since)});
        });
    };

    // ── revisions ───────────────────────────────────────────────────────────────────────────
    const revisions = async () => {
        await fresh();
        const t = tag('u28i24v');
        await makeContext(t);
        const opts = {decisions: ['requestRevisions'], status: 'completed'};
        const S = {R1: await seed(t, 'R1', ['ed', 'sd'], opts), R2: await seed(t, 'R2', ['ed', 'sd'], opts), R3: await seed(t, 'R3', ['sd'], opts)};
        fact('revisions-seed', {t, S});
        const log = serverLog(app), appx = {...app, contextPath: t}, comp = isOMP ? 'Book Manuscript' : 'Article Text';
        // One upload by the author, step 1 of the window, and what is left after it.
        const upload = async (key, s) => step(key, async () => {
            await fresh();
            await signIn(page, `${t}au`, {contextPath: t});
            await A.openWorkflow(page, appx, s.id, {author: true});
            const before = await A.offers(page);
            const since = new Date(), from = log.mark(), posts = [];
            const on = async (r) => { if (r.request().method() === 'POST' && /upload-file/.test(r.url())) posts.push({status: r.status(), body: flat(await r.text().catch(() => null), 160)}); };
            page.on('response', on);
            await A.uploadRevisionsButton(page).first().click();
            const win = page.getByRole('dialog').filter({has: page.locator('.pkp_controller_fileUpload')}).last();
            await win.locator('select[id^="genreId"]').waitFor({timeout: 30_000}); await idle(page);
            await win.locator('select[id^="genreId"]').selectOption({label: comp});
            const answered = page.waitForResponse((r) => /upload-file/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000});
            await win.locator('input[type="file"]').first().setInputFiles({name: `${key}.txt`, mimeType: 'text/plain', buffer: Buffer.from(`revised ${key}\n`)});
            await answered; await sleep(3000);
            const sn = await snap(`${key}-attached`);
            const go = win.getByRole('button', {name: 'Continue', exact: true});
            const out = {before, posts, window: flat(await win.innerText().catch(() => null), 500), notices: sn.notices, continueEnabled: await go.isEnabled({timeout: 1000}).catch(() => null),
                log: log.since(from, {only: `/${t}/`}).slice(0, 5).map((x) => flat(x, 300))};
            if (out.continueEnabled) {
                await go.click(); await sleep(2500);
                out.afterContinue = flat(await page.locator('[role="dialog"]:visible').last().innerText().catch(() => null), 400);
                await snap(`${key}-continued`);
            }
            page.off('response', on);
            await A.openWorkflow(page, appx, s.id, {author: true});
            const re = await snap(`${key}-reopened`);
            out.after = {...(await A.offers(page)), round: A.storedRounds(app, s.id), text: flat(re.text.dialog, 500)};
            out.mail = await mail(t, since);
            fact(key, out);
        });
        await upload('R2-first', S.R2);           // everyone enabled: the control, and the earlier notice
        fact('revisions-disabled', await disableSid(t));
        await upload('R1-first', S.R1);
        await upload('R2-second', S.R2);
        await upload('R3-first', S.R3);
        for (const k of ['R1', 'R2']) await step(`${k}-editor`, async () => fact(`${k}-editor`, await workflow(t, 'ed', S[k], `${k}-editor`)));
        await step('R3-manager', async () => fact('R3-manager', await workflow(t, 'mgr', S.R3, 'R3-manager')));
    };

    // ── lang ────────────────────────────────────────────────────────────────────────────────
    const lang = async () => {
        if (!app.dataset) throw new Error('lang rewrites the config: run it on a dataset fleet (PKP_E2E_DATASET)');
        const CTX = 'publicknowledge', base = app.baseURL, port = Number(new URL(base).port) + 20000;
        const root = path.resolve(app.root), target = new URL(base);
        const original = fs.readFileSync(app.configFile, 'utf8');
        // The web server's rewrite: `<host of its own>/x` and `site.test/publicknowledge/x` reach /index.php/publicknowledge/x.
        const proxy = http.createServer((req, res) => {
            const host = (req.headers.host || '').replace(/:\d+$/, '');
            let url = req.url;
            if (host === 'site.test') url = url.replace(new RegExp(`^/${CTX}(?=[/?]|$)`), '') || '/';
            const file = path.join(root, decodeURIComponent(url.split('?')[0]));
            const isFile = file !== `${root}/` && file.startsWith(root) && fs.existsSync(file) && fs.statSync(file).isFile();
            if (!isFile && !url.startsWith('/index.php')) url = `/index.php/${CTX}${url === '/' ? '' : url}`;
            const up = http.request({host: target.hostname, port: target.port, method: req.method, path: url, headers: req.headers}, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
            up.on('error', (e) => { res.writeHead(502); res.end(String(e)); });
            req.pipe(up);
        });
        await new Promise((r) => proxy.listen(port, '127.0.0.1', r));
        const cases = {none: [null, `${base}/index.php/${CTX}`], full: [`${base}/index.php/${CTX}`, `${base}/index.php/${CTX}`],
            host: [`http://pkjournal.test:${port}`, `http://pkjournal.test:${port}`], path: [`http://site.test:${port}/${CTX}`, `http://site.test:${port}/${CTX}`]};
        const hosts = ['site.test', `site.test:${port}`, 'pkjournal.test', `pkjournal.test:${port}`];
        const author = isOMP ? 'aclark' : 'ccorino';
        const mark = async () => ({url: page.url(), title: await page.title(), lang: await page.locator('html').getAttribute('lang'), h1: (await page.locator('h1').allInnerTexts()).map((x) => flat(x, 80))});
        try {
            for (const [name, [override, J]] of Object.entries(cases)) {
                fs.writeFileSync(app.configFile, original);
                if (override) setAddresses(app, {overrides: {[CTX]: override}, hosts});
                for (const [user, where] of [['rvaca', '/en/management/settings/workflow'], [author, '/en/user/profile']]) await step(`lang-${name}-${user}`, async () => {
                    await fresh({args: ['--host-resolver-rules=MAP site.test 127.0.0.1, MAP pkjournal.test 127.0.0.1']});
                    await page.goto(`${J}/en/login`);
                    await page.locator('form#login input[name="username"]').fill(user);
                    await page.locator('form#login input[name="password"]').fill(user + user);
                    await Promise.all([page.waitForEvent('load'), page.locator('form#login button[type="submit"]').click()]);
                    await idle(page);
                    await page.goto(`${J}${where}`); await idle(page);
                    const before = await mark();
                    await snap(`lang-${name}-${user}-before`);
                    const hops = [], on = (r) => { if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) hops.push(`${r.status()} ${r.url().slice(0, 220)}`); };
                    page.on('response', on);
                    await page.locator('[data-cy="app-user-nav"] button').first().click();
                    const link = page.locator('a[href*="/user/setLocale/fr_CA"]').first();
                    await link.waitFor({state: 'visible'});
                    const pressed = {text: flat(await link.innerText()), href: await link.getAttribute('href')};
                    await Promise.all([page.waitForEvent('load'), link.click()]); await idle(page);
                    page.off('response', on);
                    const after = await mark();
                    await snap(`lang-${name}-${user}-after`);
                    await page.goto(`${J}${where.replace('/en/', '/')}`); await idle(page);
                    fact(`lang-${name}-${user}`, {override, before, pressed, hops, after, reopened: await mark()});
                });
            }
        } finally {
            fs.writeFileSync(app.configFile, original);
            proxy.close();
        }
    };

    const all = {html, review, revisions, lang};
    try {
        for (const p of PARTS) {
            if (isOPS && (p === 'review' || p === 'revisions')) continue;
            await step(`part-${p}`, all[p]);
        }
    } finally {
        save();
        if (close) await close();
    }
});
