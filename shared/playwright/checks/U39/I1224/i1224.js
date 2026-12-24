// U39 A11 (housekeeping 2026-12-24): the library tab's "Add a file" window after an "OK" refused for want of a
// file, closed by its close button, Escape and a press beside it, and the page left, per state of the boxes: is
// the text kept, asked about or lost? Asked by U08 A18, whose window shares the form code
// (../../U08/I1224/i1224.js, part `leave`). No assertions: facts in facts-leave-<run>-<app>.json, screens of the
// closings nobody asked about. One scratch context per run (tag prefix u39i24).
//
// Re-run, twice (PROBE_RUN=r1, r2):
//   PROBE_FEATURE=U39 PROBE_AGENT=ccI1224 PROBE_RUN=r1 bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <app> shared/playwright/checks/U39/I1224/i1224.js
const {forEachApp, launch, signIn, screen, shot, record, idle, tag} = require('../../../probe');

const LABEL = {ojs: 'Publisher Library', omp: 'Press Library', ops: 'Publisher Library'};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 300) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

forEachApp(async (app) => {
    const {PublisherLibraryTab} = require('../../../pages/LibraryPages.js');
    const t = tag('u39i24');
    const c = await app.api.createContext({tag: t, users: [{username: `${t}mgr`, roles: ['manager']}]});
    const {page, close} = await launch(app);
    page.setDefaultTimeout(45_000);
    const seen = [];
    let answer = 'accept';
    page.on('dialog', async (d) => {
        seen.push(`${d.type()}: ${flat(d.message())}`);
        if (d.type() === 'beforeunload' || answer === 'accept') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
    });
    const facts = {context: c.path, errors: []};
    const abs = (p) => app.url(p);
    try {
        await signIn(page, `${t}mgr`);
        await page.goto(abs(`/index.php/${c.path}/management/settings/workflow`));
        await idle(page);
        facts.tabs = (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x));
        const label = facts.tabs.find((x) => /Library$/.test(x)) || LABEL[app.name];
        const lib = new PublisherLibraryTab(page, c.path, label);
        lib.contextUrl = (ctx, p) => abs(`/index.php/${ctx}${p}`);

        const type = async (w, text) => { await w.nameBox().click(); await page.keyboard.press('End'); await page.keyboard.type(text); };
        const states = {
            typedAndLeft: async (w) => { await type(w, 'I24 kept'); await page.keyboard.press('Tab'); },
            typedCaret: async (w) => { await type(w, 'I24 kept'); },
            refused: async (w) => { await type(w, 'I24 kept'); await w.chooseType('Other'); await w.okRefused(); },
            refusedThenLeftBox: async (w) => { await states.refused(w); await type(w, ' more'); await page.keyboard.press('Tab'); },
            refusedThenCaret: async (w) => { await states.refused(w); await type(w, ' more'); },
        };
        const ways = {
            close: (w) => w.closeButton().click({timeout: 8000}),
            escape: () => page.keyboard.press('Escape'),
            beside: () => page.mouse.click(30, 450),
        };
        const step = async (name, fn) => {
            try { facts[name] = await fn(); } catch (e) { facts.errors.push({name, error: flat(e.message)}); }
            console.log(`[${app.name}] ${name} ${JSON.stringify(facts[name] ?? null)}`);
            record('facts-leave', facts);
        };
        for (const st of Object.keys(states)) {
            for (const way of Object.keys(ways)) {
                await step(`${st} / ${way}`, async () => {
                    const r = {};
                    for (const a of ['dismiss', 'accept']) {
                        await lib.goto();
                        const w = await lib.list().openAdd();
                        await states[st](w);
                        await sleep(500);
                        seen.splice(0); answer = a;
                        await ways[way](w);
                        await sleep(1200);
                        const open = await w.nameBox().isVisible().catch(() => false);
                        r[a] = {asked: seen.splice(0), open, name: open ? await w.nameBox().inputValue() : null};
                        if (!r[a].asked.length) { record(`${st}-${way}-unasked`, await screen(page)); await shot(page, `${st}-${way}-unasked`).catch(() => {}); break; }
                    }
                    answer = 'accept';
                    return r;
                });
            }
            await step(`${st} / leave the page`, async () => {
                await lib.goto();
                const w = await lib.list().openAdd();
                await states[st](w);
                await sleep(500);
                seen.splice(0);
                await page.goto(abs(`/index.php/${c.path}/management/settings/website`));
                await idle(page);
                return {asked: seen.splice(0)};
            });
        }
        await step('rows at the end', async () => { await lib.goto(); return flat(await lib.panel().innerText(), 400); });
    } finally {
        record('facts-leave', facts);
        await close();
    }
});
