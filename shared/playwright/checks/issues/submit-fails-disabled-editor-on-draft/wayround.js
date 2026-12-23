// The ways round named in docs/issues/U21-A34-submit-fails-disabled-editor-on-draft.md, on PKP's default dataset:
//   kept     after a failed "Submit": is the author's comment on the pages the workflow's top menu entries open for
//            the manager, on the submission's own address, or in the API's answer?
//   enabled  the manager enables the account again before the author presses "Submit"
// On a freshly reset dataset install (or after walk.js and own.js), OJS or OMP, from the repo root:
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs,omp shared/playwright/checks/issues/submit-fails-disabled-editor-on-draft/wayround.js
// Records facts, asserts nothing.
const {forEachApp, launch, signIn, screen, shot, record, idle} = require('../../../probe');
const L = require('./lib.js');

forEachApp(async (app) => {
    const w = L.WORDS[app.name], facts = {app: app.name, line: app.line || 'main'};
    const fact = (name, value) => {
        facts[name] = value;
        record('wayround-facts', facts);
        console.log(`[${app.name}] wayround ${name}: ${JSON.stringify(value)}`);
    };
    const a = await launch(app), m = await launch(app);
    try {
        await signIn(a.page, w.author, {contextPath: app.contextPath});
        await signIn(m.page, 'rvaca', {contextPath: app.contextPath});
        for (const leg of ['kept', 'enabled']) {
            const title = `Way round ${leg} hk23d`, words = `Wordsonlyhere${leg}`;
            await L.enableUser(m.page, app, 'Minoti Inoue'); // walk.js, or the first leg, left the account disabled
            const id = await L.beginAndLeave(a.page, app, title);
            await L.openWorkflow(m.page, app, id);
            fact(`${leg}-assign`, await L.assign(m.page, w.role, 'Minoti Inoue'));
            await L.openWorkflow(m.page, app, id);
            fact(`${leg}-participants-before`, await L.participants(m.page));
            await L.disableUser(m.page, app, 'Minoti Inoue');
            await L.openWorkflow(m.page, app, id);
            fact(`${leg}-participants-disabled`, await L.participants(m.page));
            if (leg === 'enabled') {
                fact('enabled-again', await L.enableUser(m.page, app, 'Minoti Inoue'));
                await L.openWorkflow(m.page, app, id);
                fact(`${leg}-participants-enabled`, await L.participants(m.page));
            }
            const since = new Date();
            await L.resumeDraft(a.page, app, title);
            await L.fillToReview(a.page, app, `${words}.`);
            fact(`${leg}-submit`, await L.submit(a.page));
            await L.sleep(3000);
            if (leg === 'kept') {
                // every entry of the workflow's side menu, then the submission's own address, then the API
                await L.openWorkflow(m.page, app, id);
                const pages = {};
                const menu = m.page.locator('[data-cy="active-modal"] nav a, [data-cy="active-modal"] nav button');
                const n = await menu.count();
                for (let i = 0; i < n; i++) {
                    const name = L.flat(await menu.nth(i).innerText().catch(() => ''), 60);
                    if (!(await menu.nth(i).isVisible().catch(() => false))) continue;
                    await menu.nth(i).click().catch(() => {});
                    await idle(m.page);
                    await L.sleep(700);
                    pages[`${i} ${name}`] = JSON.stringify(await screen(m.page)).includes(words);
                }
                fact('kept-workflow-pages', pages);
                await m.page.goto('about:blank');
                await m.page.goto(app.url(`${L.base(app)}/submission?id=${id}`));
                await L.sleep(1500);
                fact('kept-address', {text: L.flat((await screen(m.page)).text.main, 160), words: JSON.stringify(await screen(m.page)).includes(words)});
                const r = await m.page.request.get(app.url(`/index.php/${app.contextPath}/api/v1/submissions/${id}`));
                fact('kept-api', {status: r.status(), commentsForTheEditors: (await r.json()).commentsForTheEditors});
            } else {
                await L.openWorkflow(m.page, app, id);
                fact('enabled-discussions', await L.discussions(m.page));
                const mail = {};
                for (const u of [w.author, 'minoue', 'dbuskins']) mail[u] = await L.mails(app, u, since, [words]);
                fact('enabled-mail', mail);
            }
            await shot(m.page, `wayround-${leg}`).catch(() => {});
        }
    } finally {
        await a.close();
        await m.close();
    }
});
