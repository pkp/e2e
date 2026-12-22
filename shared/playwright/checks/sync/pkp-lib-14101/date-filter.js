// PR review check — pkp/pkp-lib#10417 (pkp-lib#14101, ui-library#1109, ojs#6314, omp#2692, ops#1621): the
// submission lists filtered by "Submitted from" and "Submitted until".
//
//   PROBE_FEATURE=pr10417 PROBE_AGENT=<id> node bin/probe.js <app> shared/playwright/checks/sync/pkp-lib-14101/date-filter.js
//   LEGS=range,reversed,…    only the named legs
//
//   range     manager: both days counted, one side only, chips, address, reload, reopened panel, a chip's X, clearing
//   reversed  the range typed the wrong way round, on a view of every submission and on a review view
//   search    the search view with a date as its only filter, then dropped
//   author    the author's own list
//   reviewer  the reviewer's window (OJS, OMP)
//   east      a browser in Sydney early in the morning: can today be picked
//   address   a cut, an all-digit and a full date in the address
//   api       the list endpoints with good, bad and reversed dates
// No assertions: facts go to result-<app>.json.
const fs = require('fs');
const {forEachApp, launch, signIn, shot, idle, tag, outFile} = require('../../../probe');

const ONLY = (process.env.LEGS || '').split(',').filter(Boolean);
const fold = (s) => (s || '').replace(/\s+/g, ' ').trim();
const DAYS = ['2026-01-31', '2026-02-01', '2026-02-15', '2026-02-28', '2026-03-01'];

forEachApp(async (app) => {
    const T = tag('dsub');
    const U = {mgr: `${T}mgr`, au: `${T}au`, rv: `${T}rv`};
    const isOPS = app.name === 'ops';
    await app.api.createContext({tag: T, users: [
        {username: U.mgr, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'},
        {username: U.au, roles: ['author'], givenName: 'Ann', familyName: 'Author'},
        ...(isOPS ? [] : [{username: U.rv, roles: ['externalReviewer'], givenName: 'Rex', familyName: 'Reviewer'}]),
    ]});
    for (const d of DAYS) {
        await app.api.createSubmission({tag: `${T}${d.replace(/-/g, '')}`, context: T, submitter: U.au, title: `Sub ${d}`, dateSubmitted: d, ...(!isOPS && d === '2026-02-15' ? {files: [{file: 'article.pdf'}], decisions: ['sendExternalReview']} : {})});
    }
    await app.api.createSubmission({tag: `${T}now`, context: T, submitter: U.au, title: 'Sub today'});
    const R = {app: app.name, legs: {}};

    const open = async (user, opts = {}) => {
        const b = await launch(app, opts);
        b.errors = [];
        b.calls = [];
        b.page.on('pageerror', (e) => b.errors.push(fold(e.message).slice(0, 200)));
        b.page.on('response', (r) => { if (/_submissions(\/(assigned|reviews|reviewerAssignments))?\?/.test(r.url())) b.calls.push(`${r.status()} ${decodeURIComponent(r.url().split('/_submissions')[1]).replace(/&(offset|count|page|perPage)=\d+/g, '')}`); });
        await signIn(b.page, user);
        return b;
    };
    const go = async (page, path) => { await page.goto(app.url(`/index.php/${T}/dashboard/${path}`)); await idle(page); await page.waitForTimeout(600); };
    const panel = (page) => page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'Apply Filters', exact: true})});
    const openPanel = async (page) => { await page.getByRole('button', {name: 'Filters', exact: true}).first().click(); await panel(page).waitFor(); await page.waitForTimeout(400); };
    const F = (page, l) => panel(page).getByLabel(l, {exact: true});
    // The way a person types a date in an English (US) browser: month, day, year.
    const type = async (page, label, iso) => { const [y, m, d] = iso.split('-'); const f = F(page, label); await f.focus(); await f.press('Home').catch(() => {}); await f.pressSequentially(`${m}${d}${y}`, {delay: 40}); await page.waitForTimeout(150); };
    const apply = async (page) => { await panel(page).getByRole('button', {name: 'Apply Filters', exact: true}).click(); await idle(page); await page.waitForTimeout(900); };
    const state = async (page) => ({
        heading: fold(await page.locator('h1').first().innerText().catch(() => '')),
        rows: await page.evaluate(() => [...document.querySelectorAll('table tbody tr')].map((r) => (r.innerText.match(/Sub (\d{4}-\d\d-\d\d|today)|No Items/) || ['?'])[0])),
        chips: (await page.locator('div.bg-selection-light').allInnerTexts()).map(fold),
        address: decodeURIComponent(page.url().split('/dashboard/')[1] || page.url()),
        dialog: fold(await page.getByRole('dialog').filter({visible: true}).last().innerText({timeout: 300}).catch(() => '')).slice(0, 300),
    });
    const fields = async (page) => { const o = {}; for (const l of ['Submitted from', 'Submitted until']) { const f = F(page, l); o[l] = await f.evaluate((e) => ({value: e.value, min: e.min, max: e.max, type: e.type})).catch((e) => fold(e.message).slice(0, 80)); } return o; };
    const leg = async (name, fn) => {
        if (ONLY.length && !ONLY.includes(name)) return;
        const f = {};
        try { await fn(f); } catch (e) { f.error = fold(e.message).slice(0, 400); }
        R.legs[name] = f;
        fs.writeFileSync(outFile(`result-${app.name}.json`), JSON.stringify(R, null, 1));
    };

    const legs = [
        () => leg('range', async (f) => {
            const b = await open(U.mgr); const {page} = b;
            await go(page, 'editorial?currentViewId=active');
            f.before = await state(page);
            await openPanel(page);
            f.panelText = fold(await panel(page).innerText());
            f.empty = await fields(page);
            await shot(page, `panel-empty-${app.name}`);
            await type(page, 'Submitted from', '2026-02-01');
            f.afterFrom = await fields(page);
            await type(page, 'Submitted until', '2026-02-28');
            f.afterBoth = await fields(page);
            await shot(page, `panel-filled-${app.name}`);
            await apply(page);
            f.both = await state(page);
            await shot(page, `list-both-${app.name}`);
            await page.reload(); await idle(page); await page.waitForTimeout(900);
            f.reloaded = await state(page);
            await openPanel(page);
            f.reopened = await fields(page);
            await panel(page).getByRole('button', {name: 'Clear Filters', exact: true}).click();
            await page.waitForTimeout(200);
            f.panelCleared = await fields(page);
            await type(page, 'Submitted from', '2026-02-28');
            await apply(page);
            f.fromOnly = await state(page);
            await page.locator('div.bg-selection-light').filter({hasText: 'Submitted from'}).getByRole('button').click();
            await idle(page); await page.waitForTimeout(900);
            f.chipDropped = await state(page);
            await openPanel(page);
            await type(page, 'Submitted until', '2026-01-31');
            await apply(page);
            f.untilOnly = await state(page);
            await openPanel(page);
            await type(page, 'Submitted from', '2026-01-31');
            await panel(page).getByRole('button', {name: 'Clear Filters', exact: true}).click();
            await apply(page);
            f.clearedAndApplied = await state(page);
            f.calls = b.calls; f.errors = b.errors;
            await b.close();
        }),
        () => leg('reversed', async (f) => {
            const b = await open(U.mgr); const {page} = b;
            for (const view of ['active', ...(isOPS ? [] : ['needs-reviews'])]) {
                b.calls.length = 0;
                await go(page, `editorial?currentViewId=${view}`);
                const g = f[view] = {before: await state(page)};
                await openPanel(page);
                await type(page, 'Submitted from', '2026-03-01');
                await type(page, 'Submitted until', '2026-02-01');
                g.fields = await fields(page);
                await shot(page, `reversed-panel-${view}-${app.name}`);
                await apply(page);
                g.after = await state(page);
                await shot(page, `reversed-list-${view}-${app.name}`);
                g.calls = [...b.calls];
            }
            f.errors = b.errors;
            await b.close();
        }),
        () => leg('search', async (f) => {
            const b = await open(U.mgr); const {page} = b;
            await go(page, 'editorial?currentViewId=search&searchPhrase=Sub&dateSubmittedStart=2026-02-28');
            f.phraseAndDate = await state(page);
            await page.locator('div.bg-selection-light').filter({hasText: 'Search:'}).getByRole('button').click();
            await idle(page); await page.waitForTimeout(900);
            f.dateAlone = await state(page);
            await page.locator('div.bg-selection-light').filter({hasText: 'Submitted from'}).getByRole('button').click();
            await idle(page); await page.waitForTimeout(900);
            f.nothingLeft = await state(page);
            f.calls = b.calls; f.errors = b.errors;
            await b.close();
        }),
        () => leg('author', async (f) => {
            const b = await open(U.au); const {page} = b;
            await go(page, 'mySubmissions');
            f.before = await state(page);
            await openPanel(page);
            f.panelText = fold(await panel(page).innerText());
            await type(page, 'Submitted from', '2026-02-01');
            await type(page, 'Submitted until', '2026-02-15');
            await apply(page);
            f.after = await state(page);
            await openPanel(page);
            await type(page, 'Submitted until', '2026-01-01');
            f.reversedFields = await fields(page);
            await apply(page);
            f.reversed = await state(page);
            await shot(page, `author-reversed-${app.name}`);
            f.calls = b.calls; f.errors = b.errors;
            await b.close();
        }),
        () => leg('reviewer', async (f) => {
            if (isOPS) { f.skipped = 'no reviewers'; return; }
            const b = await open(U.rv); const {page} = b;
            await go(page, 'reviewAssignments');
            await openPanel(page);
            f.panelText = fold(await panel(page).innerText());
            f.errors = b.errors;
            await b.close();
        }),
        () => leg('address', async (f) => {
            const b = await open(U.mgr); const {page} = b;
            for (const v of ['2026', '20260201', '2026-02-01']) {
                b.errors.length = 0;
                await go(page, `editorial?currentViewId=active&dateSubmittedStart=${v}`);
                f[v] = {...await state(page), errors: [...b.errors]};
            }
            await b.close();
        }),
        () => leg('api', async (f) => {
            const b = await open(U.mgr); const {page} = b;
            await go(page, 'editorial?currentViewId=active');
            for (const ep of ['_submissions', '_submissions/reviews', 'submissions']) {
                for (const q of ['', 'dateSubmittedStart=2026-02-01&dateSubmittedEnd=2026-02-28', 'dateSubmittedEnd=2026-02-01', 'dateSubmittedStart=2026-03-01&dateSubmittedEnd=2026-02-01', 'dateSubmittedStart=2026-02-30', 'dateSubmittedStart[]=2026-02-01', 'dateSubmittedStart=&dateSubmittedEnd=']) {
                    f[`${ep}?${q}`] = await page.evaluate(async (u) => { const r = await fetch(u, {headers: {Accept: 'application/json'}}); const j = await r.json().catch(() => null); return `${r.status} ${j && j.itemsMax !== undefined ? `itemsMax ${j.itemsMax}` : JSON.stringify(j)}`.slice(0, 220); }, app.url(`/index.php/${T}/api/v1/${ep}?${q}`));
                }
            }
            await b.close();
        }),
    ];
    legs.push(() => leg('east', async (f) => {
        const b = await launch(app);
        const ctx = await b.page.context().browser().newContext({baseURL: app.baseURL, timezoneId: 'Australia/Sydney', viewport: {width: 1280, height: 900}});
        const page = await ctx.newPage();
        await signIn(page, U.mgr);
        // 08:30 on 22 December in Sydney is 21:30 on the 21st in UTC.
        await page.clock.setFixedTime(new Date('2026-12-21T21:30:00Z'));
        await go(page, 'editorial?currentViewId=active');
        await openPanel(page);
        f.browserToday = await page.evaluate(() => new Date().toDateString());
        f.fields = await fields(page);
        await ctx.close(); await b.close();
    }));
    // Two browsers at a time: one php -S answers both, and idle() waits its answers out.
    const lane = async () => { while (legs.length) await legs.shift()(); };
    await Promise.all([lane(), lane()]);
    console.log(app.name, Object.entries(R.legs).map(([k, v]) => `${k}${v.error ? `: ${v.error}` : ' ok'}`).join(' | '));
});
