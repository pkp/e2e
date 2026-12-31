// Issue report docs/issues/U09-A19-static-page-content-change-lost-on-close.md (U09 A19):
// the same fault in a section's window (OJS "Articles", OPS "Preprints") and a series' (OMP
// "History"), the report's steps 58 to 65, walked through the screens on PKP's default test
// dataset (a dataset fleet). The kit builds nothing. Fact keys follow the steps:
//   58–59. `dbarnes`, Settings › Journal (Press, Server) › "Sections" ("Series"), the row's "Edit"
//   60–61. text typed at the end of "Section Policy" (OMP "Description") only, the back arrow; "Edit" again
//   62.    the same text, then a press on the shaded page; Escape with the caret out of the box; another address
//   63–65. (OMP) a picture picked as "Cover Image" only, the back arrow; "Edit" again; then another address
//   c.     the control: a word typed in "Abbreviation" (OMP "Subtitle"), the box left, the back arrow ("Cancel")
// `neighbour` as the script's argument, alone on a fresh reset (the fix's reach; nothing may ask):
//   n1–n3  the window untouched: the back arrow, Escape, another address
//   n4–n6  text typed and saved; the saved text clicked into, arrow keys pressed, left: the back arrow; another address
//   n7–n8  (OMP) a picture picked and saved; the window with the saved picture untouched, the back arrow
//   n9–n10 (OJS) an issue's "Cover Image" picked alone, the back arrow (with the fix it asks); picked and saved
//
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/static-page-content-change-lost-on-close/section.js [neighbour]
// Run (3.5):    the same with PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front
// Facts: .reports/<feature>/<id>/section-facts[-<run>]-<app>.json (section-neighbour…)
const {forEachApp, launch, signIn, screen, shot, record, idle} = require('../../../probe');
const L = require('./lib');

const {T, sleep, flat} = L;
const NEIGHBOUR = process.argv[2] === 'neighbour';
const TEXT = 'ir1231d a text typed and not saved';
const W = {
    ojs: {title: 'Articles', rich: 'policy', plain: 'abbrev[en]'},
    omp: {title: 'History', rich: 'description', plain: 'subtitle[en]', tab: {tab: 'Series', addLabel: 'Add Series'}},
    ops: {title: 'Preprints', rich: 'policy', plain: 'abbrev[en]'},
};
const PNG = {name: 'cover.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAEElEQVR4nGP4z8AARAwoFABE0AX7pM/egAAAAABJRU5ErkJggg==', 'base64')};

forEachApp(async (app) => {
    const {SectionsTab} = require('../../../pages/SectionsPages.js');
    const w = W[app.name];
    const RICH = `${w.rich}[en]`;
    const fact = (k, v) => { record(NEIGHBOUR ? 'section-neighbour' : 'section-facts', {[k]: v}, {merge: true}); console.log('[section]', app.name, k, JSON.stringify(v).slice(0, 500)); };
    const snap = async (name) => { record(name, await screen(page)); await shot(page, name).catch(() => {}); };
    const {page} = await launch(app);
    const errs = L.scriptErrors(page);
    const elsewhere = app.url(`/index.php/${app.contextPath}/en/submissions`);

    await signIn(page, 'dbarnes');                                                    // 58
    const tab = new SectionsTab(page, app.contextPath, {...(w.tab || {}), locale: 'en'});
    /** The table opened afresh, then the row's "Edit". */
    const edit = async () => { await page.goto('about:blank'); await tab.goto(); const win = await tab.openEdit(w.title); await win.richTextId(RICH); await idle(page); return win; };
    const text = async (win) => flat(await (await win.richTextBody(RICH)).innerText());
    const typeRich = async (win) => { await (await win.richTextBody(RICH)).click(); await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.type(` ${TEXT}`); await sleep(300); return text(win); };
    const out = (win) => win.heading().click();
    const cover = (win) => win.form().locator('#coverImagePreview img').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.naturalWidth));
    const pick = async (root) => {
        const answer = page.waitForResponse((r) => /upload/i.test(r.url()) && r.request().method() === 'POST', {timeout: T});
        await root.locator('input[type=file]').first().setInputFiles(PNG);
        const r = await answer;
        await sleep(800);
        return {status: r.status(), pending: !!(await root.locator('[name=temporaryFileId]').first().inputValue())};
    };
    /** Leave by `how`: the question answered "Cancel" first, then what was kept, then "OK". */
    const leave = async (win, how) => {
        const go = {
            arrow: (answer) => L.closeWindow(page, win.closeButton(), win.form(), {answer}),
            shade: (answer) => L.pressBeside(page, win.form(), {answer}),
            escape: async (answer) => {
                let asked = null;
                const h = async (d) => { asked = d.message(); if (answer === 'ok') await d.accept(); else await d.dismiss(); };
                page.on('dialog', h);
                await page.keyboard.press('Escape');
                await sleep(1500);
                page.off('dialog', h);
                return {asked, closed: !(await win.form().isVisible().catch(() => false))};
            },
        }[how];
        const r = await go('cancel');
        if (r.asked && !r.closed) { r.kept = await text(win); r.ok = await go('ok'); }
        return r;
    };

    if (!NEIGHBOUR) {
        let win = await edit();                                                       // 59
        const before = await text(win);
        fact('59-before', {heading: flat(await win.heading().innerText()), text: before});
        fact('60-typed', await typeRich(win));                                        // 60
        await snap('a19s-60-typed');
        fact('60-arrow', await leave(win, 'arrow'));
        win = await edit();                                                           // 61
        fact('61-again', {text: await text(win), asBefore: (await text(win)) === before});
        await typeRich(win);                                                          // 62
        fact('62-shade', await leave(win, 'shade'));
        win = await edit();
        await typeRich(win);
        await out(win);
        fact('62-escape-caret-out', await leave(win, 'escape'));
        win = await edit();
        await typeRich(win);
        await out(win);
        fact('62-address', await L.leavePage(page, elsewhere));
        win = await edit();
        fact('62-again', {asBefore: (await text(win)) === before});
        if (app.name === 'omp') {
            fact('63-cover-before', await cover(win));                                // 63
            fact('63-picked', await pick(win.form()));
            await snap('a19s-63-picked');
            fact('63-arrow', await leave(win, 'arrow'));
            win = await edit();                                                       // 64
            fact('64-cover-again', await cover(win));
            await pick(win.form());                                                   // 65
            await out(win);
            fact('65-address', await L.leavePage(page, elsewhere));
            win = await edit();
        }
        await win.box(w.plain).click();                                               // control
        await page.keyboard.type(' x');
        await out(win);
        fact('c-plain-arrow', await L.closeWindow(page, win.closeButton(), win.form(), {answer: 'cancel'}));
        fact('c-kept', await win.box(w.plain).inputValue().catch(() => null));
        fact('scriptErrors-all', errs);
        return;
    }

    let win = await edit();
    fact('n1-untouched-arrow', await leave(win, 'arrow'));
    win = await edit();
    await out(win);
    fact('n2-untouched-escape', await leave(win, 'escape'));
    win = await edit();
    fact('n3-untouched-address', await L.leavePage(page, elsewhere));
    const save = async (go, form) => {
        const asked = [];
        const h = async (d) => { asked.push(d.message()); await d.accept(); };
        page.on('dialog', h);
        await go();
        await form.waitFor({state: 'hidden', timeout: T}).catch(() => {});
        await sleep(600);
        page.off('dialog', h);
        return {asked, closed: !(await form.isVisible().catch(() => false))};
    };
    win = await edit();
    await typeRich(win);
    await out(win);
    fact('n4-save', await save(() => win.saveButton().click(), win.form()));
    fact('n4-address-after', await L.leavePage(page, elsewhere));
    win = await edit();
    fact('n5-saved', await text(win));
    await (await win.richTextBody(RICH)).click();
    for (const k of ['ArrowLeft', 'ArrowRight', 'End']) await page.keyboard.press(k);
    await out(win);
    fact('n5-arrow-keys-arrow', await leave(win, 'arrow'));
    win = await edit();
    await (await win.richTextBody(RICH)).click();
    await out(win);
    fact('n6-clicked-address', await L.leavePage(page, elsewhere));
    if (app.name === 'omp') {
        win = await edit();
        await pick(win.form());
        await out(win);
        fact('n7-cover-save', await save(() => win.saveButton().click(), win.form()));
        win = await edit();
        fact('n8-cover-saved', await cover(win));
        fact('n8-untouched-arrow', await leave(win, 'arrow'));
    }
    if (app.name === 'ojs') {
        const I = require('../issue-description-tab-switch-no-question/lib');
        const openData = async () => { const iw = await I.openIssueWindow(page); return {iw, form: await I.openIssueData(iw)}; };
        const root = page.locator('form#issueForm').first();
        let {iw} = await openData();
        fact('n9-issue-picked', await pick(root));
        let r = await I.closeIssueWindow(page, iw, {answer: 'cancel'});
        fact('n9-issue-arrow', r);
        if (!r.closed) await I.closeIssueWindow(page, iw);
        const again = await openData();
        await pick(root);
        fact('n10-issue-save', await save(() => again.form.saveButton().click(), again.iw.dialog));
    }
    fact('scriptErrors-all', errs);
});
