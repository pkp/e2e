// Issue report docs/issues/pkp-lib-9493-untranslated-email-blank-submit-fails.md (pkp/pkp-lib#9493):
// the report's Steps to reproduce, walked through the screens on PKP's default test datasets
// (a dataset fleet, harness.md "Dataset fleets"). The script builds nothing the steps do not say.
//   (default)  OJS and OPS: the section's editors are unticked (OMP: a book in no series has none).
//              `admin` installs Italian (OPS: Catalan); `rvaca` makes it the primary language and
//              leaves "UI" to it alone. The author submits and reloads the page; `rvaca` opens the submission.
//   control    the same with "UI" left ticked for English and French.
//   neighbour  the fix's check: "UI" for that language and French, English off. French has the text, so
//              the email must go out in French, fix or no fix. Also what "Edit Template" shows in Italian.
//   wayround   `rvaca` first writes the Italian text in "Edit Template"; then the steps. Not on OPS, whose
//              "Manage Emails" does not list this email.
//   after      what follows the error: "Submit" pressed a second time without a reload, the author's own list,
//              the lists the submission stands in for `rvaca`, and whether the author's comments are on its page.
//   assigned   OPS only: the section keeps its moderators and the website is in French (Canada) alone, a
//              language in which the email to an assigned editor ("Editor Assigned") has no text on OPS.
//
// Run (main):   npm run fleet-prep -- --feature <feature> --dataset <n> --reset   (before each run)
//               PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/untranslated-email-blank-submit-fails/walk.js [control|neighbour|wayround|after|assigned]
// 3.5: the same with PKP_E2E_LINE=stable-3_5_0 in front.
// Facts: .reports/<feature>/<id>/facts-<mode>[-<run>]-<app>.json
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, serverLog} = require('../../../probe');
const L = require('./lib');

const MODE = process.argv[2] || 'steps';
const COMMENT = 'lt29j comment for the editors';

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset)');
    if (MODE === 'wayround' && app.name === 'ops') return console.log('[wayround] ops: "Manage Emails" does not list this email');
    if (MODE === 'assigned' && app.name !== 'ops') return console.log(`[assigned] ${app.name}: an OPS case`);
    const c = MODE === 'assigned' ? {...L.CASES.ops, lang: 'fr_CA', editors: null} : L.CASES[app.name];
    const fact = (k, v) => {
        record(`facts-${MODE}`, {[k]: v}, {merge: true});
        console.log(`[${MODE}]`, app.name, k, JSON.stringify(v).slice(0, 1800));
    };
    const snap = async (page, name) => {
        record(`${MODE}-${name}`, await screen(page).catch((e) => ({error: String(e)})));
        await shot(page, `${MODE}-${name}`).catch(() => {});
    };
    const {page} = await launch(app);
    const ctx = {contextPath: app.contextPath};
    const ui = {control: [c.lang, 'en', 'fr_CA'], neighbour: [c.lang, 'fr_CA']}[MODE] || [c.lang];
    const prefix = ui.length > 1 ? `/${c.lang}` : '';

    if (MODE !== 'assigned') {
        await signIn(page, 'admin', ctx);
        fact('1 install language', await L.installLanguage(page, c.lang));
        await signOut(page);
    }
    await signIn(page, 'rvaca', ctx);
    if (c.editors) fact('2 section editors off', await L.unassignSectionEditors(page, app));
    if (MODE === 'wayround' || MODE === 'neighbour') {
        // "Edit Template" offers a language once it is under "Forms", which "Primary locale" ticks.
        const {JournalLanguagesTab} = require('../../../pages/LanguagesPages.js');
        const tab = new JournalLanguagesTab(page, app.contextPath, {locale: 'en'});
        await tab.goto();
        await tab.pressWebsite(c.lang, 'contextPrimary');
        await idle(page);
        const write = MODE === 'wayround' ? {subject: 'lt29j oggetto {$submissionTitle}', body: 'lt29j testo della casa.'} : null;
        if (app.name !== 'ops') fact('2b Edit Template', await L.editTemplate(page, app, {write}).catch((e) => ({error: L.flat(e.message)})));
        await snap(page, '2b-template');
    }
    fact('3 languages', await L.setLanguages(page, app, c.lang, ui));
    await snap(page, '3-languages');
    await signOut(page).catch(() => {});

    await page.context().clearCookies();
    await signIn(page, c.author, ctx);
    const title = `Water in dry regions lt29j ${MODE} ${process.env.PROBE_RUN || 'main'} ${app.name}`;
    const {id, heading} = await L.beginSubmission(page, app, {title, locale: prefix.slice(1)});
    fact('4 begun', {id, heading});
    fact('5 wizard', await L.toReview(page, app, {comment: COMMENT}));
    await snap(page, '5-review');
    const log = serverLog(app);
    const from = log.mark();
    const since = new Date();
    fact('6 submit', await L.submit(page, (n) => snap(page, n)));
    fact('6 server log', log.since(from).slice(0, 12));
    if (MODE === 'after') {
        fact('after 1 second press', await L.submit(page, (n) => snap(page, `second-${n}`)));
        fact('after 1 server log', log.since(from).filter((l) => /submit|ERROR|Exception/.test(l)).map((l) => l.slice(0, 200)));
        fact('after 1 submitted at', L.submittedAt(app, id));
    }
    await page.goto(app.url(`/index.php/${app.contextPath}${prefix}/submission?id=${id}`));
    await idle(page).catch(() => {});
    await L.sleep(1500);
    fact('7 reload', await L.readPage(page));
    await snap(page, '7-reload');
    fact('8 mail to the editors', await L.mails(app, L.MANAGERS, since, title));
    fact('8 mail to the author', await L.mails(app, [c.author], since, title));
    if (MODE === 'assigned') {
        fact('8 mail to the moderators', await L.mails(app, ['dbuskins', 'sberardo'], since, title));
        fact('8 "Editor Assigned"', L.editorAssigned(app, id));
    }
    fact('stored', L.stored(app, id));
    if (MODE === 'after') {
        fact('after 2 the author\'s list', await L.lists(page, app, 'mySubmissions', title));
        await snap(page, 'after-author-list');
    }
    await signOut(page).catch(() => {});
    await page.context().clearCookies();
    await signIn(page, 'rvaca', ctx);
    if (MODE === 'after') {
        fact('after 3 lists as rvaca', await L.lists(page, app, 'editorial', title));
        await snap(page, 'after-manager-list');
    }
    const answers = [];
    page.on('response', async (r) => {
        if (/\/api\/v1\/submissions\/\d+/.test(r.url())) answers.push({url: r.url().replace(/^https?:\/\/[^/]+/, ''), comments: (await r.text().catch(() => '')).includes(COMMENT)});
    });
    await page.goto(app.url(`/index.php/${app.contextPath}${prefix}/dashboard/editorial?workflowSubmissionId=${id}`));
    await idle(page).catch(() => {});
    await L.sleep(2500);
    const workflow = await screen(page);
    record(`${MODE}-9-workflow`, workflow);
    await shot(page, `${MODE}-9-workflow`).catch(() => {});
    fact('9 workflow as rvaca', L.flat(workflow.text.dialog, 1500));
    if (MODE === 'after') fact('after 4 the comments', {onThePage: JSON.stringify(workflow).includes(COMMENT), answers, stored: L.storedComments(app, id)});
});
