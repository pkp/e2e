// pkp/pkp-lib#12030: an author cannot finish a submission they started, because their edits are refused.
// The report's Steps. MODE picks the part:
//   MODE=upgrade  part B, on an install upgraded from 3.3 (draft33.js, then carry.js): the author reopens the
//                 submission left unfinished on 3.3, types the title and abstract, "Continue".
//   MODE=role     part A, on the default dataset: the author starts a submission and saves it for later, a manager
//                 switches the Author role's "Permit submission metadata edit." on and off (OPS: off), the author goes on.
//   MODE=nb       neighbour, read only, after MODE=role: with the box off, the author of a submission already sent in
//                 opens its "Title & Abstract".
//   MODE=round    after MODE=role: the manager ticks the box again, the author goes on.
//   PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=<id> MODE=role node bin/probe.js all <this file>
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle, sql} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'role';
const TITLE_ID = 'titleAbstract-title-control-en';
const ABS_ID = 'titleAbstract-abstract-control-en';

forEachApp(async (app) => {
    const w = L.WORDS[app.name];
    const o = {app: app.name, line: app.line || 'main', mode: MODE, author: w.author};
    const {page, close} = await launch(app);
    const writes = [];
    page.on('response', async (r) => {
        const u = r.url();
        if (!/\/api\/v1\//.test(u) || r.request().method() === 'GET') return;
        const e = {op: r.request().headers()['x-http-method-override'] || r.request().method(), url: u.replace(/^https?:\/\/[^/]+/, '').split('?')[0], status: r.status()};
        writes.push(e);
        if (r.status() >= 400) e.body = L.flat(await r.text().catch(() => null), 300);
    });
    page.on('dialog', async (d) => { if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {}); });
    const since = (n) => writes.slice(n);
    const snap = async (name) => { record(`${MODE}-${name}`, await screen(page)); await shot(page, `${MODE}-${name}`).catch(() => {}); };

    /** The author opens the unfinished submission, types a title and an abstract on "Details", "Continue"; then a contributor; then the end. */
    const goOn = async (id, prefix, {finish = true} = {}) => {
        const r = {stored: L.flag(app, id)};
        r.open = await L.completeSubmission(page, app, id);
        await snap(`${prefix}-1-reopened`);
        r.details = await L.gotoStep(page, 'Details');
        await L.typeRich(page, TITLE_ID, `${prefix} ${L.TAG} title`);
        await L.typeRich(page, ABS_ID, `${prefix} ${L.TAG} abstract`);
        await loc(page, 'Details: Continue', L.footer(page).getByRole('button', {name: 'Continue', exact: true}));
        let n = writes.length;
        r.afterContinue = await L.pressContinue(page);
        r.continueWrites = since(n);
        await snap(`${prefix}-2-after-continue`);
        await L.closeError(page);
        r.afterOk = await L.readPage(page);
        // the page read again: what was kept
        await page.reload();
        await idle(page);
        await L.gotoStep(page, 'Details');
        await L.sleep(1500);
        r.keptAfterReload = await page.evaluate(([a, b]) => [a, b].map((i) => (window.tinymce && window.tinymce.get(i) ? window.tinymce.get(i).getContent({format: 'text'}) : null)), [TITLE_ID, ABS_ID]).catch(() => null);
        await snap(`${prefix}-3-reloaded`);
        // the contributor's own window
        r.contributorsStep = await L.gotoStep(page, 'Contributors');
        const item = page.locator('.listPanel__item:visible').first();
        n = writes.length;
        if (await item.count()) {
            r.contributorButtons = (await item.getByRole('button').allInnerTexts()).map((t) => L.flat(t, 40));
            const edit = item.getByRole('button', {name: 'Edit', exact: true});
            if (await edit.count()) {
                await edit.click();
                const modal = page.locator('[data-cy="active-modal"]').filter({has: page.locator('[id^="contributor-givenName"]')});
                await modal.locator('input[name="preferredPublicName-en"]').fill(`${prefix} ${L.TAG}`, {timeout: L.T});
                await modal.getByRole('button', {name: 'Save', exact: true}).click();
                await L.sleep(3000);
                r.contributorSave = {writes: since(n), page: await L.readPage(page)};
                await snap(`${prefix}-4-contributor`);
                await L.closeError(page);
                if (await modal.count()) await modal.getByRole('button', {name: 'Close', exact: true}).first().click({timeout: 5000}).catch(() => {});
                await L.sleep(1000);
            }
        }
        if (!finish) return r;
        r.reviewStep = await L.gotoStep(page, 'Review');
        await L.sleep(3000);
        await idle(page);
        r.review = {
            problems: await page.getByText('There are one or more problems that need to be fixed before you can submit.').count(),
            required: await page.getByText('This field is required.', {exact: true}).count(),
            submit: await L.footer(page).getByRole('button', {name: 'Submit', exact: true}).isEnabled({timeout: 3000}).catch(() => null),
        };
        await snap(`${prefix}-5-review`);
        if (r.review.submit) {
            r.submitted = await L.submit(page).catch((e) => L.flat(e.message, 300));
            await snap(`${prefix}-6-submitted`);
        }
        return r;
    };

    try {
        if (MODE === 'upgrade') {
            const id = Number(sql(app, `select max(submission_id) from submissions where submission_progress <> ''`));
            o.id = id;
            await signIn(page, w.author, {contextPath: app.contextPath});
            o.a = await goOn(id, 'upgrade');
        }
        if (MODE === 'role') {
            await signIn(page, w.author, {contextPath: app.contextPath});
            o.id = await L.beginSubmission(page, app, L.TITLE.role);
            o.storedAtStart = L.flag(app, o.id);
            o.uploaded = await L.uploadFile(page, app);
            // the control: the same step saves before the box is touched (the title alone; the abstract is still to come)
            o.detailsBefore = await L.gotoStep(page, 'Details');
            await L.typeRich(page, TITLE_ID, `${L.TITLE.role} 2`);
            const n = writes.length;
            o.saveBefore = await L.pressContinue(page);
            o.writesBefore = since(n);
            await L.footer(page).getByRole('button', {name: 'Save for Later', exact: true}).click();
            await page.getByRole('heading', {name: 'Saved for Later'}).waitFor({timeout: 45_000});
            await signOut(page);
            await signIn(page, 'dbarnes', {contextPath: app.contextPath});
            o.box = [];
            if (app.name !== 'ops') o.box.push(await L.setAuthorBox(page, app, true));
            o.storedTicked = L.flag(app, o.id);
            o.box.push(await L.setAuthorBox(page, app, false));
            await snap('b2-roles');
            await signOut(page);
            await signIn(page, w.author, {contextPath: app.contextPath});
            o.b = await goOn(o.id, 'role');
        }
        if (MODE === 'round') {
            const id = Number(sql(app, `select max(submission_id) from submissions where submission_progress <> ''`));
            o.id = id;
            await signIn(page, 'dbarnes', {contextPath: app.contextPath});
            o.box = await L.setAuthorBox(page, app, true);
            await signOut(page);
            await signIn(page, w.author, {contextPath: app.contextPath});
            o.c = await goOn(id, 'round');
        }
        if (MODE === 'nb') {
            await signIn(page, w.sent.user, {contextPath: app.contextPath});
            o.sent = await L.readSent(page, app, w.sent.id);
            await snap('sent-title-abstract');
            // the walk's own submission, once it was submitted
            const own = Number(sql(app, `select max(submission_id) from submissions`));
            if (/\|$/.test(L.flag(app, own))) {
                await signOut(page);
                await signIn(page, w.author, {contextPath: app.contextPath});
                o.own = await L.readSent(page, app, own);
                await snap('own-title-abstract');
            }
        }
    } catch (e) {
        o.error = L.flat(e.stack, 900);
        await shot(page, `${MODE}-error`).catch(() => {});
    } finally {
        record(`${MODE}-facts`, o);
        console.log(JSON.stringify(o, null, 1));
        await close();
    }
});
