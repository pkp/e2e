// U21 A19 issue walk: after a save the server refuses, the submission wizard hangs on "Saving".
// Steps (docs/issues/U21-A19-wizard-refused-save-hangs-saving.md), on the default dataset. Each app has its own refused
// save (REFUSAL, defaulting per app; a required plain language summary refuses no wizard save since pkp-lib#13585):
//   OJS (REFUSAL=wordlimit): dbarnes enables the plain language summary ("Ask") and gives "Articles" a word count of
//     10; ccorino: Make a Submission, Continue past Upload Files, on "Details" an abstract and a 20-word summary,
//     Continue (refused); OK; Back, a short summary, Continue; on to Review; reload.
//   OPS (REFUSAL=vordoi): ccorino, "For Readers", "This preprint has been published elsewhere." with a DOI typed
//     without its web address, Continue (refused); OK; Back, the DOI as https://doi.org/…, Continue; on to Review; reload.
//   OPS (REFUSAL=license, run alone): the same, with "Other license URL" given text that is not a web address.
//   OMP (REFUSAL=chapter): admin gives skumar (a Proofreader) "Chapter Author", a role without the Submission stage;
//     skumar submits; every save of "Details" is refused (U21 OMP4). "Details" takes the title and the
//     abstract, the step after the refusal a new abstract; the reload is answered "Yes".
// MODE=waiting (OJS main wordlimit, OPS vordoi and REFUSAL=license): another change waits. The author adds a file and an
//   abstract, fills the refused box and then a box of the same step that is saved apart from it (OJS the references;
//   OPS "Comments for the Moderator"; for the license the relation status), Continue, OK, on to Review, Submit; dbarnes
//   reads the submission. On OJS the abstract is saved first ("Continue", "Back"): the refused form would lose it. ORDER=before types that other box first.
// MODE=later: the refused change sent by the footer's "Save for Later" (FIRST=continue: by "Continue", then "Save for
//   Later"); with a fix that leaves the button enabled, pressed again with nothing changed, then with the field
//   corrected (the Chapter Author, whose every change is refused, reloads and presses it).
// MODE=slow (OPS): a refused "Continue", "Back", then the correction typed key by key more than 60 s after the last
//   accepted save, "OK" pressed whenever a window opens; counts the refusals and the windows. For a fix only.
// MODE=gateway: the first two saves of a "Continue" on "Details" answered 503 and 504 by a route (fault injection: the
//   server never sees them), as a proxy in front of a busy server does.
// MODE=retry (OPS, for a fix): the bare DOI's save answered 503 twice by a route; meanwhile "Back", the DOI corrected and
//   "Continue"; then the retried first save reaches the server and is refused, with the correction waiting behind it.
// MODE=chapter-other (OMP): the Chapter Author's file, contributor and "Cover Note to Editor".
// MODE=neighbour: the path a fix must leave alone, no precondition. The author (ccorino, OMP aclark) types an abstract
//   on "Details" and presses Continue with the browser offline (a lost connection), then online again:
//   "Reconnecting", the retry, "Last saved". Then "Save for Later" offline ("Disconnected") and online ("Saved for Later").
//
//   npm run fleet-prep -- --feature issues-hk25b --dataset 3 --reset
//   PROBE_FEATURE=issues-hk25b PROBE_AGENT=hk25b node bin/probe.js all shared/playwright/checks/issues/wizard-refused-save-hangs-saving/walk.js
//   (MODE=<mode> in front for another mode; PKP_E2E_LINE=stable-3_5_0 and the line's fleet for 3.5)
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'walk';
const DEFAULT_REFUSAL = {ojs: 'wordlimit', omp: 'chapter', ops: 'vordoi'};
const BARE_DOI = '10.1234/u21ir23';
const DOI_URL = 'https://doi.org/10.1234/u21ir23';
const BAD_LICENSE = 'u21ir23 licence of the author';
const LICENSE_URL = 'https://example.org/u21ir23-licence';
const ABSTRACT = 'u21ir23 abstract typed by the author.';
const SUMMARY = 'u21ir23 summary typed after the refusal.';
const LONG_SUMMARY = 'u21ir23 this plain language summary runs past the section word limit of ten words so the server refuses it.';
const ABS_ID = 'titleAbstract-abstract-control-en';
const TITLE_ID = 'titleAbstract-title-control-en';
const ABSTRACT_AFTER = 'u21ir23 abstract typed after the refusal.';
const COMMENTS_ID = 'commentsForTheEditors-commentsForTheEditors-control';
// Today's text, then the texts a fix may show for a refusal (the server's own, or "form.errors").
const ERROR_TEXT = /An unexpected error has occurred|The form was not saved because|You don't currently have access to that stage/;
const ORDER = process.env.ORDER || 'after';
const REFERENCE = 'u21ir23 Reference typed on the same step. 2026.';
const COMMENT = 'u21ir23 comment for the moderators.';
const PLS_ID = 'titleAbstract-plainLanguageSummary-control-en';

forEachApp(async (app) => {
    const REFUSAL = process.env.REFUSAL || DEFAULT_REFUSAL[app.name];
    if (REFUSAL === 'chapter' && app.name !== 'omp') return;
    if (MODE === 'waiting' && app.name === 'omp') return; // both forms of a Chapter Author's "Details" are refused
    if (MODE === 'chapter-other' && app.name !== 'omp') return;
    const author = REFUSAL === 'chapter' && MODE !== 'neighbour' ? 'skumar' : app.name === 'omp' ? 'aclark' : 'ccorino';
    const o = {app: app.name, line: app.line || 'main', mode: MODE, author};
    const {page, close} = await launch(app);
    await page.addInitScript(L.watchFooter);
    const traffic = [];
    const errs = [];
    page.on('response', async (r) => {
        const u = r.url();
        if (!/\/api\/v1\//.test(u) || r.request().method() === 'GET') return;
        const e = {at: Date.now(), op: r.request().headers()['x-http-method-override'] || r.request().method(), url: u.replace(/^https?:\/\/[^/]+/, '').split('?')[0], status: r.status()};
        traffic.push(e);
        if (r.status() >= 400) e.body = L.flat(await r.text().catch(() => null), 300);
    });
    page.on('requestfailed', (r) => {
        if (!/\/api\/v1\//.test(r.url())) return;
        traffic.push({at: Date.now(), op: r.headers()['x-http-method-override'] || r.method(), url: r.url().replace(/^https?:\/\/[^/]+/, '').split('?')[0], status: 0});
    });
    page.on('pageerror', (e) => errs.push({at: Date.now(), text: L.flat(e.message, 200)}));
    page.on('dialog', async (d) => { if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {}); });
    let t0 = Date.now();
    const rel = (x) => Math.round((x - t0) / 100) / 10;
    const writes = (from) => traffic.filter((x) => x.at >= from && !/_test\//.test(x.url)).map((x) => ({op: x.op, url: x.url, status: x.status, atS: rel(x.at), body: x.body}));
    const footerLog = async (from) => (await page.evaluate(() => window.__footer || []).catch(() => [])).filter((x) => x.at >= from).map((x) => ({atS: rel(x.at), text: x.text}));
    const errsSince = (from) => errs.filter((x) => x.at >= from).map((x) => ({atS: rel(x.at), text: x.text}));
    let n = 0;
    const snap = async (name, facts) => {
        const s = await screen(page).catch((e) => ({url: page.url(), error: L.flat(e.message)}));
        if (facts) s.facts = facts;
        const id = `${MODE}${MODE === 'waiting' ? '-' + ORDER : ''}${MODE === 'neighbour' ? '' : '-' + REFUSAL}-${String(++n).padStart(2, '0')}-${name}`;
        record(id, s);
        await shot(page, id).catch(() => {});
        return s;
    };
    const errDialog = () => page.getByRole('dialog').filter({hasText: ERROR_TEXT});
    const richText = (id) => page.evaluate((i) => (window.tinymce && window.tinymce.get(i) ? window.tinymce.get(i).getContent({format: 'text'}) : null), id).catch(() => null);
    try {
        // Preconditions.
        o.refusal = MODE === 'neighbour' ? null : REFUSAL;
        if (REFUSAL === 'wordlimit' && MODE !== 'neighbour') {
            await signIn(page, 'dbarnes');
            o.plsSetting = await L.enablePlainLanguageSummary(page, app);
            await snap('metadata-settings', o.plsSetting);
            if (o.plsSetting.absent) { o.stopped = 'no plain language summary on this line'; return; }
            o.wordCount = await L.setSectionWordCount(page, app, app.name === 'ops' ? 'Preprints' : 'Articles', 10);
            await snap('section-word-count', o.wordCount);
            await signOut(page);
        }
        if (REFUSAL === 'chapter' && MODE !== 'neighbour') {
            await signIn(page, 'admin');
            o.roleRow = await L.giveRole(page, app, 'skumar', 'Chapter Author');
            await snap('chapter-author-given');
            await signOut(page);
        }

        // 1-3: the author starts a submission.
        await signIn(page, author);
        o.submissionId = await L.beginSubmission(page, app, {title: 'u21ir23 refused save', section: 'Articles'});
        o.firstStep = await L.currentStep(page);
        o.startWrites = writes(0);
        o.heading = L.flat(await page.locator('main h1, .pkpHeader__title, h1').first().innerText().catch(() => null), 160);
        // 4: past "Upload Files".
        const cover = () => page.locator(`#${COMMENTS_ID}_ifr`);
        const until = async (visible) => { for (let i = 0; i < 6 && !(await visible().isVisible().catch(() => false)) && !L.endAnchored('Review').test(await L.currentStep(page)); i++) await L.pressContinue(page); };
        if (MODE === 'chapter-other') {
            for (let i = 0; i < 3 && !/Upload Files\s*$/.test(await L.currentStep(page)); i++) await L.pressContinue(page); // 3.5: the second step
            t0 = Date.now();
            await page.locator('.submissionFilesListPanel input[type="file"]').first().setInputFiles({name: 'u21ir23-chapter.txt', mimeType: 'text/plain', buffer: Buffer.from('Chapter u21ir23')});
            await L.sleep(6000);
            o.file = {step: await L.currentStep(page), writes: writes(t0), panel: L.flat(await page.locator('.submissionFilesListPanel').first().innerText().catch(() => null), 400), dialogs: await L.dialogTexts(page), controls: await L.readControls(page), pageErrors: errsSince(t0)};
            await snap('file', o.file);
            await L.pressOk(page);
            const add = () => page.getByRole('button', {name: 'Add Contributor', exact: true});
            await until(add);
            t0 = Date.now();
            await add().click();
            const w = page.locator('[data-cy="active-modal"]').last();
            await w.getByRole('textbox', {name: /^Given Name/}).first().fill('Nina');
            await w.getByRole('textbox', {name: /^Family Name/}).first().fill('Added');
            await w.getByRole('textbox', {name: /^Email/}).fill('u21ir23nina@mailinator.com');
            await w.getByRole('combobox', {name: /^Country/}).selectOption({label: 'Canada'});
            const role = w.getByRole('checkbox', {name: 'Author', exact: true}).or(w.getByRole('radio', {name: 'Author', exact: true}));
            if (await role.count()) await role.first().check();
            await w.getByRole('button', {name: 'Save', exact: true}).click();
            await L.sleep(6000);
            o.contributor = {writes: writes(t0), windowOpen: await w.isVisible().catch(() => false), dialogs: await L.dialogTexts(page), controls: await L.readControls(page), pageErrors: errsSince(t0)};
            await snap('contributor', o.contributor);
            await page.goto(app.url(`/index.php/${app.contextPath}${app.line && /3_[34]/.test(app.line) ? '' : '/en'}/submission?id=${o.submissionId}`));
            await page.locator('.pkpSteps__step__label--current').waitFor({timeout: L.T});
            await idle(page);
            await until(cover);
            await L.typeRich(page, COMMENTS_ID, COMMENT);
            t0 = Date.now();
            await L.pressContinue(page);
            await L.sleep(8000);
            o.coverNote = {writes: writes(t0), dialogs: await L.dialogTexts(page), controls: await L.readControls(page), footer: await footerLog(t0), pageErrors: errsSince(t0)};
            await snap('cover-note', o.coverNote);
            return;
        }
        if (MODE === 'waiting' && /Upload Files\s*$/.test(o.firstStep)) await L.uploadFile(app, page);
        if (/Upload Files\s*$/.test(o.firstStep)) await L.pressContinue(page); // 3.5 opens on "Details"
        o.detailsStep = await L.currentStep(page);
        const references = page.locator('textarea[name="citationsRaw"], textarea[id*="citationsRaw"]').first();
        const notPublished = page.getByRole('radio', {name: 'This preprint has not been published elsewhere.', exact: true});
        // Continue until the box shows; on 3.5 "Upload Files" comes after "Details", so the file goes in on the way.
        const onTo = async (box) => {
            for (let i = 0; i < 4 && !(await box.isVisible().catch(() => false)); i++) {
                await L.pressContinue(page);
                if (MODE === 'waiting' && /Upload Files\s*$/.test(await L.currentStep(page))) await L.uploadFile(app, page);
            }
        };
        const fillOther = async (when) => {
            if (MODE !== 'waiting' || ORDER !== when) return;
            if (REFUSAL === 'wordlimit') { await references.fill(REFERENCE); await references.blur(); }
            else if (REFUSAL === 'vordoi') await L.typeRich(page, COMMENTS_ID, COMMENT);
            else await notPublished.check();
        };
        if (REFUSAL === 'chapter' && MODE !== 'neighbour') await L.typeRich(page, TITLE_ID, 'u21ir23 refused save');
        await L.typeRich(page, ABS_ID, ABSTRACT);
        if (MODE === 'gateway') {
            const answers = [503, 504];
            await page.route((u) => /\/publications\/\d+$/.test(u.pathname), (route) => (route.request().method() === 'POST' && answers.length
                ? route.fulfill({status: answers.shift(), contentType: 'text/html', body: '<h1>Service Unavailable</h1>'}) : route.continue()));
            t0 = Date.now();
            await L.pressContinue(page);
            const dialogs = await L.watchDialogs(page, 20_000);
            o.gateway = {dialogs, writes: writes(t0), footer: await footerLog(t0), controls: await L.readControls(page), pageErrors: errsSince(t0)};
            await snap('gateway', o.gateway);
            return;
        }
        if (MODE === 'neighbour') {
            await page.context().setOffline(true);
            t0 = Date.now();
            await L.pressContinue(page);
            await page.waitForFunction(() => /Reconnecting/.test((document.querySelector('.submissionWizard__lastSaved') || {}).textContent || ''), null, {timeout: 10_000}).catch(() => {});
            o.offline = {controls: await L.readControls(page), errorDialog: await errDialog().isVisible().catch(() => false)};
            await snap('offline');
            await L.sleep(3000);
            await page.context().setOffline(false);
            await page.waitForFunction(() => /Last saved/.test((document.querySelector('.submissionWizard__lastSaved') || {}).textContent || ''), null, {timeout: 45_000}).catch(() => {});
            await L.sleep(1000);
            o.online = {writes: writes(t0), footer: await footerLog(t0), controls: await L.readControls(page), pageErrors: errsSince(t0)};
            await snap('back-online', o.online);
            await page.reload();
            await idle(page);
            const unsaved = page.getByRole('dialog').filter({hasText: /Unsaved Changes/});
            o.reloadUnsavedDialog = await unsaved.waitFor({timeout: 4000}).then(() => true).catch(() => false);
            await page.locator('button.pkpSteps__step__label').filter({hasText: L.endAnchored('Details')}).first().click().catch(() => {});
            await page.locator(`#${ABS_ID}_ifr`).waitFor({timeout: L.T}).catch(() => {});
            await L.sleep(1500);
            o.readBack = {abstract: await richText(ABS_ID)};
            await snap('read-back', o.readBack);
            // "Save for Later" with the connection lost, then back.
            for (let i = 0; i < 3 && !(await page.locator(`#${ABS_ID}_ifr`).isVisible().catch(() => false)); i++) await L.pressContinue(page); // a reload opens the first step
            await L.typeRich(page, ABS_ID, ABSTRACT_AFTER);
            const later = () => L.footer(page).getByRole('button', {name: 'Save for Later', exact: true});
            await page.context().setOffline(true);
            t0 = Date.now();
            await later().click();
            o.laterOffline = {dialogs: await L.watchDialogs(page, 3000), step: await L.currentStep(page)};
            await snap('later-offline', o.laterOffline);
            await L.pressOk(page);
            await page.context().setOffline(false);
            await page.waitForFunction(() => /Last saved/.test((document.querySelector('.submissionWizard__lastSaved') || {}).textContent || ''), null, {timeout: 45_000}).catch(() => {});
            await L.sleep(1000);
            o.laterOnline = {writes: writes(t0), controls: await L.readControls(page), pageErrors: errsSince(t0)};
            // "Save for Later" with a change the server accepts.
            await L.typeRich(page, ABS_ID, ABSTRACT);
            const t3 = Date.now();
            await later().click();
            o.laterAccepted = {savedForLater: await page.getByRole('heading', {name: 'Saved for Later'}).waitFor({timeout: 20_000}).then(() => true).catch(() => false), writes: writes(t3)};
            await snap('later-accepted', o.laterAccepted);
            return;
        }

        if (REFUSAL === 'wordlimit' && MODE === 'waiting') {
            // The abstract is the summary's form, and "Articles" requires one: saved first, so that "Submit" can be offered.
            await L.pressContinue(page);
            await L.sleep(2000);
            await L.pressBack(page, 'Details');
            await fillOther('before');
        }
        if (REFUSAL === 'wordlimit') {
            await loc(page, 'Details: the Plain Language Summary editor', page.locator(`#${PLS_ID}_ifr`));
            await L.typeRich(page, PLS_ID, LONG_SUMMARY);
        }
        const published = page.getByRole('radio', {name: 'This preprint has been published elsewhere.', exact: true});
        const doiBox = page.getByRole('textbox', {name: 'DOI of the published preprint'});
        const otherLicense = page.locator('label.pkpFormField--options__option', {hasText: 'Other license URL'});
        if (REFUSAL === 'license') {
            await onTo(otherLicense);
            o.relationStep = await L.currentStep(page);
            await loc(page, 'For Readers: the "Other license URL" option', otherLicense);
            await fillOther('before');
            await otherLicense.locator('input[type="radio"]').check();
            await otherLicense.locator('input[type="text"]').fill(BAD_LICENSE);
        }
        if (REFUSAL === 'vordoi') {
            await onTo(published);
            o.relationStep = await L.currentStep(page);
            await fillOther('before');
            await published.check();
            await doiBox.fill(BARE_DOI);
        }
        await fillOther('after');
        const refusedStep = (await L.currentStep(page)).replace(/^\d+\s*/, '');

        const correct = async () => {
            if (REFUSAL === 'vordoi') await doiBox.fill(DOI_URL);
            else if (REFUSAL === 'license') await otherLicense.locator('input[type="text"]').fill(LICENSE_URL);
            else if (REFUSAL === 'chapter') await L.typeRich(page, ABS_ID, ABSTRACT_AFTER);
            else if (REFUSAL === 'wordlimit') await L.typeRich(page, PLS_ID, SUMMARY);
        };
        if (MODE === 'later') {
            const later = () => L.footer(page).getByRole('button', {name: 'Save for Later', exact: true});
            const address = () => page.url().replace(/^https?:\/\/[^/]+/, '');
            const saved = () => page.getByRole('heading', {name: 'Saved for Later'}).isVisible().catch(() => false);
            if (process.env.FIRST === 'continue') {
                t0 = Date.now();
                await L.pressContinue(page);
                o.continued = {dialogs: await L.watchDialogs(page, 5500), writes: writes(t0), controls: await L.readControls(page)};
                await L.pressOk(page);
            }
            const press = async (name) => {
                const t = Date.now();
                await later().click();
                const e = {dialogs: await L.watchDialogs(page, 3500), savedForLater: await saved(), step: (await saved()) ? null : await L.currentStep(page), address: address(), writes: writes(t)};
                await snap(name, e);
                await L.pressOk(page);
                return e;
            };
            if (process.env.FIRST !== 'continue') {
                t0 = Date.now();
                o.later = await press('later-refused');
                await page.waitForTimeout(Math.max(0, t0 + 20_000 - Date.now()));
                Object.assign(o.later, {footer: await footerLog(t0), controls: await L.readControls(page), pageErrors: errsSince(t0), addressAt20s: address()});
                await snap('later-20s', o.later);
            }
            if (((await L.readControls(page)).saveForLater || []).includes('enabled')) {
                o.laterUnchanged = await press('later-unchanged');
                if (o.laterUnchanged.savedForLater) return;
                if (REFUSAL === 'chapter') {
                    await page.reload();
                    await idle(page);
                    o.afterReload = {dialogs: await L.watchDialogs(page, 3000), step: await L.currentStep(page)};
                } else {
                    if (!L.endAnchored(refusedStep).test(await L.currentStep(page))) await L.pressBack(page, refusedStep);
                    await correct();
                }
                o.laterAgain = await press('later-again');
            }
            return;
        }
        if (MODE === 'retry') {
            let left = 2;
            await page.route((u) => /\/publications\/\d+$/.test(u.pathname), (route) => {
                const body = decodeURIComponent(route.request().postData() || '');
                return left > 0 && body.includes(BARE_DOI) && !body.includes(DOI_URL) ? (left--, route.fulfill({status: 503, contentType: 'text/html', body: '<h1>Service Unavailable</h1>'})) : route.continue();
            });
            t0 = Date.now();
            await L.pressContinue(page);
            await L.sleep(1000);
            if (!L.endAnchored(refusedStep).test(await L.currentStep(page))) await L.pressBack(page, refusedStep);
            await correct();
            await L.pressContinue(page);
            o.correctedAtS = (Date.now() - t0) / 1000;
            o.retry = {dialogs: await L.watchDialogs(page, 25_000), step: await L.currentStep(page), writes: writes(t0), footer: await footerLog(t0), controls: await L.readControls(page), pageErrors: errsSince(t0)};
            const rv = await snap('retry-settled', o.retry);
            const main = (rv && rv.text && rv.text.main) || await page.locator('main, .app__page').first().innerText().catch(() => '');
            o.retry.relation = L.flat((String(main).match(/Relation status[\s\S]{0,160}/) || [])[0], 200);
            await L.pressBack(page, refusedStep).catch(() => {});
            await L.sleep(500);
            o.retryBack = {step: await L.currentStep(page), box: await doiBox.inputValue().catch(() => null), fieldErrors: await page.locator('.pkpFormFieldError:visible, .pkpFieldError:visible').allInnerTexts().catch(() => null)};
            await snap('retry-back', o.retryBack);
            await L.pressContinue(page).catch((e) => { o.retryBack.continueError = L.flat(e.message, 200); });
            await L.sleep(2000);
            o.retryBack.then = await L.currentStep(page);
            return;
        }
        if (MODE === 'slow') {
            const lastOk = Math.max(...traffic.filter((x) => x.status === 200).map((x) => x.at));
            t0 = Date.now();
            await L.pressContinue(page);
            o.refused = {dialogs: await L.watchDialogs(page, 2500), writes: writes(t0)};
            await L.pressOk(page);
            if (!L.endAnchored(refusedStep).test(await L.currentStep(page))) await L.pressBack(page, refusedStep);
            await page.waitForTimeout(Math.max(0, Math.max(lastOk, t0) + 65_000 - Date.now()));
            const from = Date.now();
            let windows = 0;
            const closeWindow = async () => { if ((await L.dialogTexts(page)).length) { windows++; await L.pressOk(page); await L.sleep(300); } };
            await doiBox.fill('');
            for (const ch of DOI_URL) {
                await closeWindow();
                await doiBox.press('End');
                await page.keyboard.type(ch);
                await L.sleep(350);
            }
            await L.sleep(2000);
            await closeWindow();
            o.slow = {typedForS: Math.round((Date.now() - from) / 1000), windows, refusals: traffic.filter((x) => x.at >= from && x.status >= 400).length, writes: writes(from), box: await doiBox.inputValue(), pageErrors: errsSince(from)};
            await snap('slow-typed', o.slow);
            const t1 = Date.now();
            await L.pressContinue(page);
            await L.sleep(4000);
            o.slowContinue = {writes: writes(t1), step: await L.currentStep(page), dialogs: await L.dialogTexts(page), controls: await L.readControls(page)};
            await snap('slow-continue', o.slowContinue);
            return;
        }
        // 5: Continue: the server refuses the save.
        t0 = Date.now();
        o.step5next = await L.pressContinue(page);
        o.errorDialog = await errDialog().waitFor({timeout: 10_000}).then(() => true).catch(() => false);
        o.errorDialogText = o.errorDialog ? L.flat(await errDialog().innerText().catch(() => null), 200) : null;
        await snap('refused', {writes: writes(t0)});
        await page.waitForTimeout(Math.max(0, t0 + 10_000 - Date.now()));
        o.at10s = {footer: await footerLog(t0), controls: await L.readControls(page), pageErrors: errsSince(t0)};
        // 6: OK, then wait.
        if (o.errorDialog) await errDialog().getByRole('button', {name: 'OK', exact: true}).click().catch(() => {});
        await page.waitForTimeout(Math.max(0, t0 + 25_000 - Date.now()));
        o.at25s = {writes: writes(t0), footer: await footerLog(t0), controls: await L.readControls(page), pageErrors: errsSince(t0)};
        await snap('after-ok-25s', o.at25s);
        if (MODE === 'waiting') {
            for (let i = 0; i < 6 && !L.endAnchored('Review').test(await L.currentStep(page)); i++) { await L.pressContinue(page); await L.sleep(1000); await L.pressOk(page); }
            await L.sleep(8000);
            o.heldOn = await L.currentStep(page);
            await snap('waiting-review');
            o.review = {panels: await page.locator('.submissionWizard__reviewPanel').allInnerTexts().then((l) => l.map((x) => L.flat(x, 500))), controls: await L.readControls(page), checking: await page.locator('.submissionWizard__loadingReview').isVisible().catch(() => null), pageErrors: errsSince(t0), writes: writes(t0), dialogs: await L.dialogTexts(page)};
            if (o.review.controls.submit !== 'enabled') return;
            await L.footer(page).getByRole('button', {name: 'Submit', exact: true}).click();
            await L.sleep(800);
            await page.getByRole('dialog').last().getByRole('button', {name: 'Submit', exact: true}).click();
            o.complete = await page.getByRole('heading', {name: 'Submission complete'}).waitFor({timeout: 45_000}).then(() => true).catch(() => false);
            await snap('submitted', {complete: o.complete});
            // The editor's view of what went in.
            await signOut(page);
            await signIn(page, 'dbarnes');
            await page.goto(app.url(`/index.php/${app.contextPath}${app.line && /3_[34]/.test(app.line) ? '' : '/en'}/dashboard/editorial?workflowSubmissionId=${o.submissionId}`));
            await page.locator('[data-cy="sidemodal-header"]').waitFor({timeout: L.T}).catch(() => {});
            await idle(page).catch(() => {});
            await page.getByRole('navigation').getByRole('link', {name: REFUSAL === 'license' ? 'Permissions & Disclosure' : 'Title & Abstract', exact: true}).first().click().catch((e) => { o.editorLink = L.flat(e.message, 200); });
            await L.sleep(4000);
            if (REFUSAL === 'vordoi') { await page.getByRole('button', {name: 'Relations', exact: true}).first().click().catch((e) => { o.relationsButton = L.flat(e.message, 200); }); await L.sleep(1000); }
            o.editor = await page.evaluate(() => {
                const shown = (sel) => [...document.querySelectorAll(sel)].filter((r) => r.getClientRects().length);
                return {ticked: shown('input[type="radio"]:checked').map((r) => (r.closest('label') || r.parentElement).innerText.trim()),
                    doi: shown('input[name="vorDoi"]').map((r) => r.value), licence: shown('input[name="licenseUrl"]').map((r) => r.value),
                    rich: (window.tinymce ? window.tinymce.get() : []).map((e) => ({id: e.id, text: e.getContent({format: 'text'}).slice(0, 200)}))};
            }).catch((e) => ({err: L.flat(e.message, 200)}));
            await snap('editor-view', o.editor);
            return;
        }
        // 7: Back to the refused step, the field corrected, Continue.
        await L.pressBack(page, refusedStep);
        await correct();
        const t1 = Date.now();
        await L.pressContinue(page);
        await L.sleep(8000);
        o.step7 = {writes: writes(t1), controls: await L.readControls(page), pageErrors: errsSince(t1), footer: await footerLog(t1)};
        o.step7.errorDialog = await errDialog().isVisible().catch(() => false);
        await snap('summary-continue', o.step7);
        // With a fix in, a save refused again opens the dialog again: OK it, as the author would.
        const okDialog = async () => { if (await errDialog().isVisible().catch(() => false)) await errDialog().getByRole('button', {name: 'OK', exact: true}).click().catch(() => {}); };
        await okDialog();
        // 8: on to Review.
        for (let i = 0; i < 6 && !L.endAnchored('Review').test(await L.currentStep(page)); i++) { await L.pressContinue(page); await L.sleep(1500); await okDialog(); }
        o.reviewStep = await L.currentStep(page);
        await L.sleep(8000);
        const rv = await snap('review');
        const main = (rv.text && rv.text.main) || '';
        o.review = {checking: /Checking your submission/.test(main), problems: /one or more problems/.test(main), controls: await L.readControls(page)};
        // 9: reload.
        const t2 = Date.now();
        await page.reload();
        await idle(page);
        const unsaved = page.getByRole('dialog').filter({hasText: /Unsaved Changes/});
        o.reload = {unsavedDialog: await unsaved.waitFor({timeout: 5000}).then(() => true).catch(() => false)};
        if (o.reload.unsavedDialog) {
            o.reload.dialogText = L.flat(await unsaved.innerText().catch(() => null), 300);
            await snap('reload-unsaved');
            await unsaved.getByRole('button', {name: 'Yes', exact: true}).click().catch(() => {});
            await L.sleep(6000);
        }
        o.reload.writes = writes(t2);
        o.reload.pageErrors = errsSince(t2);
        if (await errDialog().isVisible().catch(() => false)) {
            o.reload.errorDialog = true;
            await errDialog().getByRole('button', {name: 'OK', exact: true}).click().catch(() => {});
        }
        await page.locator('button.pkpSteps__step__label').filter({hasText: L.endAnchored('Details')}).first().click().catch(() => {});
        await page.locator(`#${ABS_ID}_ifr`).waitFor({timeout: L.T}).catch(() => {});
        await L.sleep(1500);
        o.reload.readBack = {abstract: await richText(ABS_ID), summary: REFUSAL === 'wordlimit' ? await richText(PLS_ID) : undefined, title: REFUSAL === 'chapter' ? await richText(TITLE_ID) : undefined, controls: await L.readControls(page), footer: await footerLog(t2)};
        if (REFUSAL === 'vordoi') {
            await page.locator('button.pkpSteps__step__label').filter({hasText: L.endAnchored(refusedStep)}).first().click().catch(() => {});
            await L.sleep(1500);
            o.reload.readBack.published = await published.isChecked().catch(() => null);
            o.reload.readBack.doi = await doiBox.inputValue().catch(() => null);
        }
        await snap('read-back', o.reload);
    } catch (e) {
        o.error = L.flat(e.stack || e.message, 800);
        await snap('error').catch(() => {});
    } finally {
        o.allWrites = writes(0);
        o.allPageErrors = errs.map((x) => x.text);
        record(`facts-${MODE}${MODE === 'waiting' ? '-' + ORDER : ''}${MODE === 'neighbour' ? '' : '-' + REFUSAL}`, o);
        console.log(`[a19 ${app.name} ${MODE} ${o.refusal}]`, JSON.stringify(o).slice(0, 3000));
        await close();
    }
});
