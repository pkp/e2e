// I4 of the incidentals of 2026-12-23 (U49 row): `php tools/upgrade.php upgrade` to `main` on an install holding one
// unfinished submission. Three paths, `direct` and `own` beside a control without the submission:
//   PART=direct   started on 3.3, upgraded from 3.3 straight to `main`
//   PART=own      started on 3.4 / on 3.5, upgraded from that version to `main`
//   PART=carried  started on 3.3, the install upgraded to 3.4 / to 3.5 first, then to `main`; from 3.5 also the
//                 upgrade page (`/index/en/install/upgrade`) and 3.5's code put back after the failed upgrade
//   shared/playwright/checks/U49/I4-1223/code.sh <dir> <app>        copies the four versions' code, each under its own lock
//   PROBE_FEATURE=<id> PROBE_AGENT=<id> PROBE_RUN=r1 CODE=<dir> node bin/probe.js <app> shared/playwright/checks/U49/I4-1223/check.js
// A successful upgrade's task and discussion templates are read too, their titles by language and as Settings lists them in English and in French.
// All parts by default (PART=direct,own,carried); KEEP=1 leaves the databases and folders in place.
// lib.js here builds the installs: databases `i23i4_<run>_<app>_*`, ports 17730 to 17762, folders under the run's output.
// It needs the datasets of the three stable branches (`npm run fetch-datasets -- --line stable-3_4_0 --line stable-3_3_0`),
// their checkouts and php8.2. Without CODE it runs the checkouts themselves, so it then needs the lock of `main` and of
// the three lines at once.
const {forEachApp, launch, screen, shot, record, idle} = require('../../../probe');
const L = require('./lib.js');

const PARTS = (process.env.PART || 'direct,own,carried').split(',');
const short = ({columns, ...rest}) => rest;
const differ = (a, b) => ({added: b.columns.filter((c) => !a.columns.includes(c)), gone: a.columns.filter((c) => !b.columns.includes(c))});

forEachApp(async (app) => {
    const out = {app: app.name};
    const say = (what, r) => { record('upgrade', out); console.log(app.name, what, `exit ${r.exit}`, JSON.stringify(r.said)); };

    /** Serve the install and run fn(page) on it. */
    const drive = async (i, name, fn) => {
        const stop = await L.serve(i);
        try {
            const {page, close} = await launch(L.bag(app, i));
            try {
                return await fn(page);
            } catch (e) {
                await shot(page, `error-${name}`).catch(() => {});
                return {error: L.flat(e.message, 400), at: page.url()};
            } finally {
                await close();
            }
        } finally {
            await stop();
        }
    };
    const start = (i, name) => drive(i, name, async (page) => {
        await L.signIn(page, i, L.WORDS[app.name].author);
        const leftOn = await L.startDraft(page, i, `Unfinished i23i4 ${name}`);
        record(`draft-${name}`, await screen(page));
        return leftOn;
    });
    /** Copy `from`, upgrade the copy with `code`; `again` also runs the tool a second and, the submission deleted, a third time. */
    const upgradeCopy = (from, version, key, {code = 'main', again = false} = {}) => {
        const to = L.install(app, version, key, code);
        L.copy(from, to);
        const before = L.state(to);
        const r = {before: short(before), first: L.upgrade(to, 'first')};
        const after = L.state(to);
        r.after = short(after);
        if (r.first.exit !== 0) r.columns = differ(before, after);
        if (code === 'main' && r.first.exit === 0) r.templateTitles = L.templateTitles(to);
        say(key, r.first);
        if (again) {
            r.second = L.upgrade(to, 'second');
            say(`${key} second`, r.second);
            // "Check and correct the error and try the upgrade again.": in the database, no screen being served now.
            L.q(to, 'delete from submissions where date_submitted is null');
            r.third = L.upgrade(to, 'third');
            say(`${key} third, the submission deleted`, r.third);
            r.afterThird = short(L.state(to));
        }
        return {to, r};
    };

    /** The manager's Settings › Workflow › "Tasks and Discussions" on an upgraded install, in each language. */
    const shownTemplates = (i, name) => drive(i, name, async (page) => {
        const seen = {};
        await L.signIn(page, i, 'rvaca');
        for (const lang of ['en', 'fr_CA']) {
            await page.goto(`${i.baseURL}/index.php/publicknowledge/${lang}/management/settings/workflow`);
            await idle(page);
            // `main`'s French has no word for this tab yet and prints its key
            await page.getByRole('tab', {name: /^Tasks and Discussions$|tasksAndDiscussions|^T[âa]ches et discussions$/}).first().click({timeout: 20_000});
            await page.locator('[role="tabpanel"]:visible tbody th, [role="tabpanel"]:visible tbody td').first().waitFor({timeout: 20_000});
            await idle(page);
            record(`${name}-${lang}`, await screen(page));
            await shot(page, `${name}-${lang}`);
            seen[lang] = L.flat(await page.locator('[role="tabpanel"]:visible table').last().innerText(), 900);
        }
        return seen;
    });

    try {
        let src33 = null;
        if (PARTS.includes('direct') || PARTS.includes('carried')) {
            src33 = L.install(app, '3.3', '33src');
            L.load(src33);
            if (PARTS.includes('direct')) {
                const c = upgradeCopy(src33, '3.3', '33control');
                out.direct = {control: c.r, shownTemplates: await shownTemplates(c.to, 'templates-from-33')};
            }
            out.started33 = {leftOn: await start(src33, '33'), state: short(L.state(src33))};
            if (PARTS.includes('direct')) out.direct.draft = upgradeCopy(src33, '3.3', '33draft', {again: true}).r;
        }

        if (PARTS.includes('own')) {
            for (const v of ['3.4', '3.5']) {
                const k = v.replace('.', '');
                const src = L.install(app, v, `${k}src`);
                L.load(src);
                const c = upgradeCopy(src, v, `${k}control`);
                const o = ((out.own ??= {})[v] = {control: c.r, shownTemplates: await shownTemplates(c.to, `templates-from-${k}`)});
                o.leftOn = await start(src, k);
                o.state = short(L.state(src));
                o.draft = upgradeCopy(src, v, `${k}draft`).r;
            }
        }

        if (PARTS.includes('carried')) {
            for (const v of ['3.4', '3.5']) {
                const k = v.replace('.', '');
                const o = ((out.carried ??= {})[v] = {});
                const mid = upgradeCopy(src33, '3.3', `33to${k}`, {code: v});
                o.toMid = mid.r;
                if (mid.r.first.exit !== 0) continue;
                o.authorOnMid = await drive(mid.to, `mid-${k}`, async (page) => {
                    await L.signIn(page, mid.to, L.WORDS[app.name].author);
                    await page.goto(`${mid.to.baseURL}/index.php/publicknowledge${mid.to.locale}/${v === '3.4' ? 'submissions' : 'dashboard/mySubmissions'}`);
                    await idle(page);
                    record(`mid-${k}-author`, await screen(page));
                    await shot(page, `mid-${k}-author`);
                    return L.flat(await page.locator('main, .app__page, body').first().innerText(), 500);
                });
                o.toMain = upgradeCopy(mid.to, '3.3', `33via${k}`, {again: true}).r;
                if (v !== '3.5') continue;

                // 3.5's code put back on what the failed upgrade left
                const b = upgradeCopy(mid.to, '3.3', '33back');
                const old = L.install(app, '3.3', '33back', '3.5');
                L.writeConfig(old, {keyOf: mid.to});
                o.back = {upgradeExit: b.r.first.exit, ...(await drive(old, 'back', async (page) => {
                    const seen = {};
                    const open = async (name, p) => {
                        const r = await page.goto(`${old.baseURL}/index.php/publicknowledge/en${p}`);
                        await idle(page);
                        seen[name] = {status: r.status(), text: L.flat(await page.locator('body').innerText(), 300)};
                        record(`back-${name}`, await screen(page));
                    };
                    await open('home', '');
                    await open('login', '/login');
                    try {
                        await L.signIn(page, old, L.WORDS[app.name].author);
                        await open('mySubmissions', '/dashboard/mySubmissions');
                    } catch (e) {
                        seen.signIn = L.flat(e.message, 200);
                    }
                    await shot(page, 'back');
                    return seen;
                }))};

                // the upgrade page
                const w = L.install(app, '3.3', '33web', 'main');
                L.copy(mid.to, w, {installed: 'Off'});
                o.web = await drive(w, 'web', async (page) => {
                    await page.goto(`${w.baseURL}/index.php/index/en/install/upgrade`);
                    await idle(page);
                    record('web-page', await screen(page));
                    const button = page.locator('form:not([role="search"]) button[type="submit"]').first();
                    const seen = {heading: L.flat(await page.locator('h1').first().innerText(), 100), button: L.flat(await button.innerText(), 80)};
                    page.setDefaultNavigationTimeout(300_000);
                    const [answer] = await Promise.all([
                        page.waitForResponse((r) => /installUpgrade/.test(r.url()) && r.request().method() === 'POST', {timeout: 300_000}),
                        button.click({noWaitAfter: true}),
                    ]);
                    seen.status = answer.status();
                    await page.waitForLoadState('load', {timeout: 300_000});
                    await idle(page);
                    seen.says = L.flat(await page.locator('body').innerText(), 1500);
                    record('web-answer', await screen(page));
                    await shot(page, 'web-answer');
                    return seen;
                });
                o.webAfter = short(L.state(w));
            }
        }
    } finally {
        record('upgrade', out);
        if (process.env.KEEP !== '1') L.cleanup(app);
        console.log(app.name, 'done');
    }
});
