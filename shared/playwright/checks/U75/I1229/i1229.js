// U75 incidental of 2026-12-29, claim check chunk IK4: the workflow's "Relations" panel after a refused bare DOI, on scratch contexts.
// Spec docs/specs/U75-preprint-relations.md: Rules 3, 5a, 5b, A3, A7. OPS drives; OJS and OMP are the read-only control (no control there).
// No assertions: the script records, the reader judges. One preprint per case, each opened by one account:
//   none-<level>     "published elsewhere", a bare DOI, "Save" (refused); then "not published elsewhere", "Save"; as the manager, the
//                    Moderator assigned, the Author and the Site Administrator
//   unknown-manager  the same with "relations have not been entered" as the second answer
//   valid-manager    the other end: a full address saved, then "not published elsewhere", "Save"
//   unsaved-manager  a bare DOI typed and never sent, then "not published elsewhere", "Save"
// After the second refusal: what the panel names and shows, "Go to …" and "Jump to next error" pressed, the ways out (the first answer
// ticked again and the box corrected or emptied), the panel after a reload.
// Run twice (PROBE_RUN=r1, r2):
//   PROBE_RUN=r1 PROBE_FEATURE=inc-1229 PROBE_AGENT=ccIK4 bin/app-lock.sh shared ops -- node bin/probe.js ops shared/playwright/checks/U75/I1229/i1229.js
// Facts: u75-facts-<run>-<app>.json; screens u75-<label>-<run>-<app>.json / .png.
const {forEachApp, launch, signIn, screen, shot, record, note, idle, tag, loc} = require('../../../probe');
const {RELATIONS_TEXT: R} = require('../../../pages/PreprintRelationsPages.js');

const RUN = process.env.PROBE_RUN || 'r0';
const BARE = '10.1234/ik4', FULL = 'https://doi.org/10.1234/ik4';
const flat = (s, n = 500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

forEachApp(async (app) => {
    const t = tag(`ik4r${RUN}`); const isOPS = app.name === 'ops';
    const fact = (k, v) => { record('u75-facts', {[k]: v}, {merge: true}); console.log(`[u75 ${RUN} ${app.name}] ${k}`, JSON.stringify(v).slice(0, 300)); };
    await app.api.createContext({tag: t, context: {name: `IK4 R ${t}`, acronym: 'IKR', country: 'CA'}, ...(app.name === 'omp' ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART'}]}),
        users: [{username: `${t}mg`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}, {username: `${t}mo`, roles: ['sectionEditor'], givenName: 'Mo', familyName: 'Moderator'}, {username: `${t}au`, roles: ['author'], givenName: 'Ada', familyName: 'Author'}]});
    note(`[${app.name}] ${RUN}: U75 scratch context ${t}`);
    const {page, close} = await launch(app);
    const sent = [];
    page.on('response', async (r) => { const q = r.request(); if (q.method() !== 'GET' && /\/publications\/\d+/.test(r.url())) { const e = {at: Date.now(), status: r.status(), data: flat(decodeURIComponent(q.postData() || ''), 400), answer: null}; sent.push(e); if (r.status() >= 400) e.answer = flat(await r.text().catch(() => null), 300); } });
    const seed = (k) => app.api.createSubmission({tag: `${t}${k}`, context: t, submitter: `${t}au`, title: `Preprint ${k} ${t}`, submitted: true, participants: [{username: `${t}mo`, role: 'sectionEditor'}]});
    const open = async (s, dash) => {
        await page.goto('about:blank'); await page.goto(app.url(`/index.php/${t}/en/dashboard/${dash}?workflowSubmissionId=${s.submissionId}&workflowMenuKey=publication_${s.publicationId}_titleAbstract`));
        await page.locator('[data-cy="workflow-controls-left"]').first().waitFor({timeout: 45_000}); await idle(page); await sleep(800);
    };
    try {
        if (!isOPS) {
            const s = await seed('c'); await signIn(page, `${t}mg`, {contextPath: t}); await open(s, 'editorial');
            record('u75-control', await screen(page)); fact('control', {controls: flat(await page.locator('[data-cy="workflow-controls-left"]').first().innerText()), relations: await page.getByRole('button', {name: 'Relations'}).count()});
            return;
        }
        const panel = page.locator('.pkpWorkflow__publicationRelation .pkpDropdown__content');
        const openPanel = async () => { await page.getByRole('button', {name: 'Relations', exact: true}).first().click(); await panel.waitFor({timeout: 15_000}); await sleep(500); };
        const radio = (name) => panel.getByRole('radio', {name, exact: true});
        const doi = panel.locator('input[name="vorDoi"]');
        const read = async () => ({ticked: await panel.locator('input[name="relationStatus"]:checked').evaluateAll((l) => l.map((e) => e.closest('label').innerText.trim())), doiShown: await doi.isVisible().catch(() => false), doi: (await doi.count()) ? await doi.inputValue() : null, text: flat(await panel.innerText(), 700),
            saveGrayed: await panel.getByRole('button', {name: 'Save', exact: true}).isDisabled(), buttons: await panel.locator('button').evaluateAll((l) => l.map((b) => ({text: b.innerText.replace(/\s+/g, ' ').trim(), w: Math.round(b.getBoundingClientRect().width)}))), fieldErrors: (await panel.locator('.pkpFieldError').allInnerTexts()).map((x) => flat(x))});
        const save = async (label) => {
            const n = sent.length; const b = panel.getByRole('button', {name: 'Save', exact: true}); if (await b.isDisabled()) return {grayed: true, ...(await read())};
            const w = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
            await b.click(); await w; await sleep(900); const s = await screen(page); record(`u75-${label}`, s); await shot(page, `u75-${label}`, {viewport: true}).catch(() => {});
            return {sent: sent.slice(n).map(({at, ...x}) => x), notices: s.notices, ...(await read())};
        };
        const LEVEL = {manager: [`${t}mg`, 'editorial'], moderator: [`${t}mo`, 'editorial'], author: [`${t}au`, 'mySubmissions'], admin: ['admin', 'editorial']};
        for (const [kind, level] of [['none', 'manager'], ['none', 'moderator'], ['none', 'author'], ['none', 'admin'], ['unknown', 'manager'], ['valid', 'manager'], ['unsaved', 'manager']]) {
            const k = `${kind}-${level}`; const o = {}; const [who, dash] = LEVEL[level]; const other = kind === 'unknown' ? R.unknown : R.none;
            try {
                const s = await seed(k.replace('-', '')); await signIn(page, who, {contextPath: t}); await open(s, dash); await openPanel(); o.arrival = await read();
                await radio(R.published).check(); await sleep(300); await doi.fill(kind === 'valid' ? FULL : BARE);
                if (kind !== 'unsaved') o.first = await save(`${k}-1-published`);
                await radio(other).check(); await sleep(400); o.changed = await read(); record(`u75-${k}-2-changed`, await screen(page));
                o.second = await save(`${k}-3-other`);
                if (o.second.fieldErrors && o.second.text && /Please correct/.test(o.second.text)) {
                    const jump = panel.getByRole('button', {name: R.nextError, exact: true}); await loc(page, 'Relations panel: "Jump to next error"', jump);
                    if (await jump.count()) { await jump.click().catch((e) => { o.jumpError = flat(e.message, 200); }); await sleep(600); o.afterJump = {...(await read().catch(() => ({panel: 'closed'}))), focus: await page.evaluate(() => (document.activeElement ? document.activeElement.outerHTML.slice(0, 160) : null))}; }
                    // closed and opened again
                    await page.getByRole('button', {name: 'Relations', exact: true}).first().click(); await sleep(1500); if (!(await panel.count())) await openPanel(); o.reopened = await read();
                    // the way out on the panel
                    await radio(R.published).check(); await sleep(400); o.publishedAgain = await read(); await doi.fill(level === 'manager' ? '' : FULL); await sleep(300); await radio(other).check(); await sleep(300); o.corrected = await save(`${k}-4-corrected`);
                }
                await page.reload(); await page.locator('[data-cy="workflow-controls-left"]').first().waitFor({timeout: 45_000}); await idle(page); await sleep(800); await openPanel(); o.reloaded = await read(); record(`u75-${k}-5-reloaded`, await screen(page));
                if (kind === 'none' && level === 'manager') { // the reload as the way out, straight after the second refusal
                    const s2 = await seed('nmr'); await open(s2, dash); await openPanel(); await radio(R.published).check(); await doi.fill(BARE); await save(`${k}-6-first`); await radio(other).check(); await sleep(300); await save(`${k}-7-second`);
                    await page.reload(); await page.locator('[data-cy="workflow-controls-left"]').first().waitFor({timeout: 45_000}); await idle(page); await sleep(800); await openPanel(); const r = {reloaded: await read()}; await radio(other).check(); r.save = await save(`${k}-8-after-reload`); o.reloadWayOut = r;
                }
            } catch (e) { o.error = flat(e.stack, 600); await shot(page, `u75-err-${k}`).catch(() => {}); }
            fact(k, o);
        }
    } finally { await close(); }
});
