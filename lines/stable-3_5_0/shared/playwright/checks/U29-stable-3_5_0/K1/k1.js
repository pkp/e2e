// U29 "Review setup & review forms" on stable-3_5_0: claim check chunk K1, the screen and the "Setup" form. Spec:
// lines/stable-3_5_0/docs/specs/U29-review-setup-and-review-forms.md: Purpose; Actors; Fields, the "Setup" tab; Rules 1, 2
// and 4; Side effects "Saving"; Settings "The app's review stages", "A role's settings access"; Cross-feature "Submission
// intake configuration"; register A4, A10; notes td1 to td5.
//
// Run (the version's fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U29-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U29-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 [PART=screen,reload] \
//       bin/app-lock.sh shared <app> -- node bin/probe.js <ojs|omp|ops> \
//       lines/stable-3_5_0/shared/playwright/checks/U29-stable-3_5_0/K1/k1.js
//   then PROBE_RUN=s2 (an independent run: every part seeds its own scratch journal, press or server; `publicknowledge` is read only).
//
// STEP=response,seeded narrows a part to the steps starting with those words, on a context of its own and in files named
// <part>.<step>…; such runs may be open together, a second or more apart.
//
// PART (comma list, default all the app has; OPS runs screen, reload and levels, its control). No other script's output is read.
//   screen  Purpose, Rule 1, td1: top tabs, side tabs, addresses, every panel; what the other Settings pages say of reviews
//   reload  Rules 1a, 1b, A4: a reload on every tab, by four accounts; after a save; typed addresses; Back and Forward
//   fields  Fields: every label, help, option and default on a seeded journal, on publicknowledge and on one made on "Create
//           Journal"; every radio and box saved both ways; what each number box takes, on the page and after a reload
//   slider  Fields' reminder row, td4: keys, track, drag, the box beside it, both ends, the save, the reload
//           (steps box, keys, mouse, drag, again, retry, save; again and retry: a handle that stops following the mouse)
//   refuse  Rule 2's refusal, A10, td5: the badge, the foot, "Jump to next error", what gives "Save" back
//   enter   Rule 2's sweep: the Enter key in a box, with "Save" live and greyed out; "Jump to next error" by mouse and keys
//   save    Rule 2, Side effects: the save's own signs on both forms, no email, unsaved edits through the tabs, a reload, a link
//   levels  Actors rows 1 and 2, td2, Settings "A role's settings access": one account per permission level, on a scratch
//           context and on publicknowledge; the administrator with no role, or one that is not the manager's (roles ended or
//           removed in the database); "Permit changes to Settings" both ways
//   forms   Actors rows 3 and 4: the "Review Forms" list and a form's items, worked by each manager-level account
//   public  Rule 4, td3, Purpose: "Add Reviewer" and "Edit" read for a public-review box; the dates an emptied, a 0 and a huge
//           deadline give there (STEP=huge ends in the window's server error, which the run record lists as a crash); the
//           reviewer's step 3 with and without a review form
//
// Outputs in .reports/<feature>/<agent>/: <part>-facts-<run>-<app>.json (every read, keyed by step), <part>-NNN-<label>-<run>-<app>.json
// and .png (screen() of each screen), the kit's run record. No assertions: the reader judges; a step that stopped has a FAILED
// key in the facts. Helpers: ./lib.js, on U27-stable-3_5_0/K3/lib.js and K2/lib.js (whose log lines say "k2").
const {forEachApp} = require('../../../probe');
const makeLib = require('./lib');

const ALL = ['screen', 'reload', 'fields', 'slider', 'refuse', 'enter', 'save', 'levels', 'forms', 'public'];
const PARTS = process.env.PART && process.env.PART !== 'all' ? process.env.PART.split(',') : ALL;
const MODES = ['Anonymous Reviewer/Anonymous Author', 'Anonymous Reviewer/Disclosed Author', 'Open'];

forEachApp(async (app) => {
    const K = makeLib(app);
    const {isOMP, T, SEND, RR, kit, db, fact, sect: sect0, part: part0, actor, snap, submission, openWf, openAdd, pick, form, open, read, leave, leave3, reviewer, rows, flat, sleep, idle, LINE, WORD, SLIDERS, ReviewSettingsPage,
        context, wf, tabs, short, goWf, press, reload, openSetup, reopenSetup, landed, setup, num, mode, saveBtn, formValues, foot, save, refused, handle, wrap, readout, sliderAll, navOf, settingsHead} = K;
    const isOPS = app.name === 'ops';
    // STEP=a,b narrows a part to the steps whose name starts with one of the words; each open run then seeds its own context.
    const STEP = process.env.STEP ? process.env.STEP.split(',') : null;
    const wants = (n) => !STEP || STEP.some((x) => n.startsWith(x));
    const only = (names) => names.some(wants);
    const sect = (n, f) => (wants(n) ? sect0(n, f) : null);
    const on = (p) => PARTS.includes(p) && (!isOPS || ['screen', 'reload', 'levels'].includes(p));
    const PK = app.contextPath;
    const part = (n, f) => part0(STEP ? `${n}.${STEP.join('_').replace(/\W+/g, '')}` : n, f); // so runs open together never share a file
    const MG = {mg: ['Mona', 'Manager', ['manager']]};
    const {RolesTab} = require(`${LINE}/shared/playwright/pages/RolesConfigurationPages.js`);

    // ========================================================================================= screen
    if (on('screen')) await part('screen', async () => {
        const c = await context('a', MG); const a = await actor(c.u.mg, c.J);
        await sect('landing', async (o) => {
            await a.page.goto(`/index.php/${c.J}/dashboard/editorial`); await idle(a.page);
            const s = settingsHead(a); o.settingsExpandedBefore = await s.getAttribute('aria-expanded').catch(() => null);
            o.workflowVisibleBefore = await a.page.getByRole('link', {name: 'Workflow', exact: true}).isVisible().catch(() => false);
            await s.click(); await sleep(500); o.settingsExpandedAfter = await s.getAttribute('aria-expanded').catch(() => null);
            await a.page.getByRole('link', {name: 'Workflow', exact: true}).click(); await a.page.waitForURL(/settings\/workflow/, {timeout: T}); await landed(a);
            o.url = a.page.url(); o.heading = await a.page.locator('main h1').allInnerTexts(); o.tabs = await tabs(a); o.snap = (await snap(a, 'landing')).name;
        });
        await sect('side', async (o) => {
            for (const top of (await tabs(a)).ids.top) {
                await goWf(a, c.J); await press(a, top); const t = await tabs(a); o[top] = {address: t.hash, side: t.side, sides: {}, snap: (await snap(a, `top-${top}`)).name};
                for (const side of t.ids.side) {
                    await press(a, side); const x = await tabs(a);
                    const text = flat(await a.page.locator(`[id="${side}"]`).innerText().catch(() => ''), 2500);
                    o[top].sides[side] = {address: x.hash, selected: short(x), text, snap: (await snap(a, `side-${side}`)).name};
                }
            }
        });
        if (!isOPS) await sect('guidance', async (o) => {
            await goWf(a, c.J); await press(a, 'review'); await press(a, 'reviewerGuidance');
            o.labels = (await a.page.locator('#reviewerGuidance .pkpFormField').allInnerTexts()).map((x) => flat(x, 160)); o.boxes = await a.page.locator('#reviewerGuidance iframe').count();
        });
        if (!isOPS) await sect('keys', async (o) => {
            await goWf(a, c.J); await press(a, 'review'); await a.page.locator('#reviewSetup-button').focus(); await a.page.keyboard.press('ArrowDown'); await sleep(500); o.down = short(await tabs(a));
            await a.page.keyboard.press('End'); await sleep(500); o.end = short(await tabs(a)); await a.page.locator('#review-button').focus(); await a.page.keyboard.press('ArrowRight'); await sleep(500); o.right = short(await tabs(a));
        });
        await sect('elsewhere', async (o) => { // what the other Settings pages, and "Manage Emails", say of reviews and recommendations
            for (const p of ['context', 'website', 'workflow', 'distribution', 'access', 'manageEmails']) {
                await a.page.goto(`/index.php/${c.J}/management/settings/${p}`); await idle(a.page); await sleep(500);
                o[p] = await a.page.evaluate(() => {
                    const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const m = document.querySelector('main');
                    const lines = [...new Set([...m.querySelectorAll('*')].filter((e) => !['SCRIPT', 'STYLE'].includes(e.tagName)).flatMap((e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => f(n.textContent))).filter(Boolean))];
                    return {heading: f((m.querySelector('h1') || {}).innerText), tabs: [...m.querySelectorAll('[role=tab]')].map((t) => f(t.textContent)), review: lines.filter((l) => /review/i.test(l)).map((l) => l.slice(0, 140)), recommend: lines.filter((l) => /recommend/i.test(l)).map((l) => l.slice(0, 140))};
                });
                o[p].snap = (await snap(a, `settings-${p}`, {png: false})).name;
            }
        });
    });

    // ========================================================================================= reload
    if (on('reload')) await part('reload', async () => {
        const c = await context('b', {...MG, ...(isOPS ? {} : {ed: ['Edda', 'Editorly', ['editor']], pe: ['Petra', 'Production', ['productionEditor']]})});
        let a = only(['manager', 'away', 'typed', 'afterSave', 'back']) ? await actor(c.u.mg, c.J) : null;
        const cell = async (ctx, top, side) => {
            await goWf(a, ctx); if (top) await press(a, top); if (side) await press(a, side);
            const o = {pressed: short(await tabs(a))}; o.asked = await reload(a); o.reloaded = short(await tabs(a));
            if (top === 'review' && side) { await press(a, 'review'); o.thenReview = short(await tabs(a)); }
            return o;
        };
        await sect('manager', async (o) => {
            await goWf(a, c.J); const tops = (await tabs(a)).ids.top;
            for (const top of tops) {
                o[top] = await cell(c.J, top); const sides = await (async () => { await goWf(a, c.J); await press(a, top); return (await tabs(a)).ids.side; })();
                for (const side of sides) { o[`${top}/${side}`] = await cell(c.J, top, side); if (['reviewSetup', 'metadata'].includes(side)) o[`${top}/${side}`].snap = (await snap(a, `reload-${side}`)).name; }
            }
        });
        await sect('away', async (o) => { // Rule 1b, and the "Submission" side tab after another tab and back
            const other = isOPS ? 'library' : 'submission';
            for (const [top, side] of [...(isOPS ? [] : [['review', 'reviewForms'], ['review', 'reviewerGuidance'], ['review', 'reviewSetup']]), ['submission', 'metadata'], ['submission', 'components']]) {
                const via = top === 'submission' ? (isOPS ? 'library' : 'review') : other;
                await goWf(a, c.J); await press(a, top); await press(a, side); await press(a, via); const x = {away: short(await tabs(a))}; await press(a, top); x.back = short(await tabs(a)); await reload(a); x.reloaded = short(await tabs(a)); o[`${top}/${side} via ${via}`] = x;
            }
            if (!isOPS) { await goWf(a, c.J); await press(a, 'review'); await press(a, 'reviewerGuidance'); await press(a, 'reviewSetup'); o.backToSetup = {pressed: short(await tabs(a))}; await reload(a); o.backToSetup.reloaded = short(await tabs(a)); }
        });
        await sect('typed', async (o) => {
            for (const h of ['#submission/metadata', '#metadata', '#library', '#emails', ...(isOPS ? ['#review', '#reviewSetup', '#review/reviewSetup'] : ['#review', '#reviewSetup', '#review/reviewSetup', '#review/reviewerGuidance', '#review/reviewForms'])]) { await goWf(a, c.J, h); o[h] = {landed: short(await tabs(a))}; await reload(a); o[h].reloaded = short(await tabs(a)); }
        });
        if (!isOPS) await sect('afterSave', async (o) => {
            await openSetup(a, c.J); await num(a, 'response').fill('6'); o.save = await save(a, {ms: 2500}); o.address = short(await tabs(a)); o.asked = await reload(a); o.reloaded = short(await tabs(a)); o.snap = (await snap(a, 'after-save-reload')).name; await press(a, 'review'); o.thenReview = short(await tabs(a)); o.value = await num(a, 'response').inputValue();
        });
        await sect('back', async (o) => { // Back and Forward, the page reached from the side menu
            await a.page.goto(`/index.php/${c.J}/dashboard/editorial`); await idle(a.page); const s = settingsHead(a); if ((await s.getAttribute('aria-expanded')) !== 'true') await s.click(); await a.page.getByRole('link', {name: 'Workflow', exact: true}).click(); await a.page.waitForURL(/settings\/workflow/, {timeout: T}); await landed(a);
            const first = isOPS ? ['submission', 'metadata'] : ['review', 'reviewerGuidance'];
            o.start = short(await tabs(a)); await press(a, first[0]); o.p1 = short(await tabs(a)); await press(a, first[1]); o.p2 = short(await tabs(a)); await press(a, 'emails'); o.p3 = short(await tabs(a));
            for (const k of ['back1', 'back2', 'back3', 'back4', 'back5']) { await a.page.goBack().catch(() => null); await landed(a); o[k] = /settings\/workflow/.test(a.page.url()) ? short(await tabs(a)) : new URL(a.page.url()).pathname; if (!/settings\/workflow/.test(a.page.url())) break; }
            await a.page.goForward().catch(() => null); await landed(a); o.forward = /settings\/workflow/.test(a.page.url()) ? short(await tabs(a)) : a.page.url(); o.snap = (await snap(a, 'back-forward')).name;
        });
        if (a) await a.close();
        for (const [who, ctx] of [...(isOPS ? [] : [[c.u.ed, c.J], [c.u.pe, c.J]]), ['admin', c.J], ['manager.maya', PK]]) await sect(`level ${who.replace(c.J, '')}`, async (o) => {
            a = await actor(who, ctx); o.metadata = await cell(ctx, 'submission', 'metadata'); if (!isOPS) { o.review = await cell(ctx, 'review'); o.guidance = await cell(ctx, 'review', 'reviewerGuidance'); o.setup = await cell(ctx, 'review', 'reviewSetup'); } await a.close();
        });
    });

    // ========================================================================================= fields
    const formRead = (a) => setup(a).evaluate((p) => {
        const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        return {lines: p.innerText.split('\n').map(f).filter(Boolean),
            fields: [...p.querySelectorAll('.pkpFormField')].map((e) => ({text: f(e.innerText), help: [...e.querySelectorAll('.pkpFormField__description')].map((d) => f(d.innerText)), required: /\*/.test(f((e.querySelector('.pkpFormFieldLabel, legend') || {}).innerText)), tooltip: !!e.querySelector('.tooltipButton, [class*=ooltip]')})),
            controls: [...p.querySelectorAll('input, [role=slider], button, a')].filter((e) => vis(e) && e.type !== 'submit').map((e) => (e.getAttribute('role') === 'slider' ? {slider: f((document.getElementById(e.getAttribute('aria-labelledby')) || {}).innerText), text: e.getAttribute('aria-valuetext'), min: e.getAttribute('aria-valuemin'), max: e.getAttribute('aria-valuemax')} : e.tagName === 'INPUT' ? {input: e.type, name: e.name, label: e.closest('label') ? f(e.closest('label').innerText) : null, checked: ['radio', 'checkbox'].includes(e.type) ? e.checked : undefined, value: e.type === 'text' ? e.value : undefined} : {control: e.tagName, text: f(e.innerText)}))};
    });
    if (on('fields')) await part('fields', async () => {
        const c = await context('f', MG); const a = await actor(c.u.mg, c.J);
        await sect('seeded', async (o) => { await openSetup(a, c.J); Object.assign(o, await formRead(a)); o.readouts = await sliderAll(a); o.ends = await wrap(a, 0).locator('.justify-between > div').allInnerTexts(); o.snap = (await snap(a, 'seeded')).name; });
        await sect('publicknowledge', async (o) => { const m = await actor('manager.maya', PK); await openSetup(m, PK); o.values = await formValues(m); o.lines = (await formRead(m)).lines; o.snap = (await snap(m, 'publicknowledge')).name; await m.close(); });
        await sect('made', async (o) => {
            const m = await actor('admin', null); const J = kit.tag('u29vk1m'); await m.page.goto('/index.php/index/en/admin/contexts'); await m.page.getByRole('link', {name: `Create ${WORD}`, exact: true}).click(); await m.page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(m.page); await sleep(500);
            const f = m.page.locator('form').filter({has: m.page.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill(`K1 made ${J}`); await f.locator('[id^="context-acronym-control"]').first().fill('KM'); await f.locator('[id^="context-urlPath-control"]').fill(J); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${J}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = m.page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.status = (await w).status(); await sleep(2500);
            await openSetup(m, J); o.tabs = await tabs(m); o.values = await formValues(m); o.lines = (await formRead(m)).lines; o.snap = (await snap(m, 'made')).name;
            await press(m, 'reviewerGuidance'); o.guidance = flat(await m.page.locator('#reviewerGuidance').innerText(), 900); o.anonymise = await m.page.locator('#reviewerGuidance input[name="showEnsuringLink"]').first().isChecked(); o.editors = await m.page.evaluate(() => (window.tinymce || window.tinyMCE).get().filter((e) => /reviewerGuidance/.test(e.id)).map((e) => [e.id, e.getContent()]));
            await press(m, 'reviewForms'); await idle(m.page); o.forms = flat(await m.page.locator('#reviewForms').innerText(), 400); await m.close();
        });
        await sect('choices', async (o) => { // each radio, each box, saved and reloaded
            await openSetup(a, c.J);
            for (const m of [MODES[1], MODES[2], MODES[0]]) { await mode(a, m).check(); const s = await save(a, {ms: 1500}); await reopenSetup(a); o[m] = {http: s.http, reloaded: (await formValues(a)).mode}; }
            for (const n of ['restrictReviewerFileAccess', 'reviewerAccessKeysEnabled', 'reviewerSuggestionEnabled']) { const b = setup(a).locator(`input[name="${n}"]`); await b.check(); const s = await save(a, {ms: 1500}); await reopenSetup(a); const v = {http: s.http, on: (await formValues(a)).ticked}; await b.uncheck(); await save(a, {ms: 1500}); await reopenSetup(a); v.off = (await formValues(a)).ticked; o[n] = v; }
        });
        for (const k of ['response', 'completion', 'minimum']) await sect(`${k} number`, async (o) => {
            await openSetup(a, c.J);
            for (const v of ['3', 'abc', '2.5', '-1', '0', '1e2', ' 5 ', '99999999999999999999', '', '2']) {
                await num(a, k).fill(v); const s = await save(a, {ms: 1500, label: ['abc', '-1', ''].includes(v) ? `${k}-${v || 'empty'}` : null}); const t = await foot(a);
                const x = {http: s.http, notices: s.notices, reasons: t.reasons.map((r) => r.text), samePage: await num(a, k).inputValue()}; await reopenSetup(a); x.reloaded = await num(a, k).inputValue(); o[v === '' ? '(empty)' : v] = x;
            }
            o.db = db(`select setting_name || '=' || coalesce(setting_value,'NULL') from ${app.contextTables.settings} where ${app.contextTables.id}=${c.id} and setting_name in ('numWeeksPerResponse','numWeeksPerReview','numReviewsPerSubmission')`);
        });
    });

    // ========================================================================================= slider
    if (on('slider')) await part('slider', async () => {
        const c = await context('s', MG); const a = await actor(c.u.mg, c.J); await openSetup(a, c.J);
        const one = async (i) => ({text: await readout(a, i), now: await handle(a, i).getAttribute('aria-valuenow')});
        await sect('box', async (o) => {
            o.before = await sliderAll(a); const b = wrap(a, 0).locator('.w-48'); o.tag = await b.evaluate((e) => ({tag: e.tagName, editable: e.isContentEditable, inputs: e.querySelectorAll('input').length, inputsInField: e.closest('.max-w-lg').querySelectorAll('input').length}));
            await b.click(); await a.page.keyboard.type('9'); await sleep(300); o.afterTyping = await sliderAll(a); o.focus = await a.page.evaluate(() => document.activeElement.tagName); o.snap = (await snap(a, 'box-typed')).name;
        });
        for (const i of [0, 1, 2, 3]) await sect(`keys ${i}`, async (o) => {
            o.name = SLIDERS[i]; o.rest = await one(i); await handle(a, i).focus(); const seq = [];
            for (const k of ['ArrowRight', 'ArrowRight', 'PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'End', 'ArrowRight', 'PageUp', 'Home', 'ArrowLeft', 'PageDown', 'PageUp', 'Home']) { await a.page.keyboard.press(k); await sleep(120); seq.push(`${k} → ${(await one(i)).text}`); }
            o.seq = seq; await a.page.keyboard.press('7'); await sleep(120); o.typed7 = await one(i);
        });
        for (const i of [0, 1, 2, 3]) await sect(`mouse ${i}`, async (o) => {
            const track = wrap(a, i).locator('.px-2 > *').first(); await wrap(a, i).scrollIntoViewIfNeeded(); let b = await track.boundingBox();
            for (const x of [0.5, 0.21, 0.98, 0.01]) { await a.page.mouse.click(b.x + b.width * x, b.y + b.height / 2); await sleep(200); o[`click ${x}`] = (await one(i)).text; }
            const drag = async (n) => { const h = await handle(a, i).boundingBox(); await a.page.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await a.page.mouse.down(); await a.page.mouse.move(b.x + (b.width * n) / 14, b.y + b.height / 2, {steps: 20}); const during = await readout(a, i); await a.page.mouse.up(); await sleep(150); return `${during} / released ${await readout(a, i)}`; };
            o.dragTo3 = await drag(3); o.dragTo14 = await drag(14); o.dragPast = await drag(20); o.dragTo0 = await drag(0); o.ends = await wrap(a, i).locator('.justify-between > div').allInnerTexts(); o.track = b;
        });
        for (const i of [0, 3]) await sect(`drag ${i}`, async (o) => { // from every start, each on a freshly opened page: what lies under the pointer, the value half way and at the end
            for (const [from, to] of [[14, 0], [14, 7], [0, 14], [0, 7], [7, 0], [7, 14], [1, 0], [13, 0]]) {
                await reopenSetup(a); await wrap(a, i).scrollIntoViewIfNeeded(); await handle(a, i).focus(); await a.page.keyboard.press('Home');
                if (from === 14) await a.page.keyboard.press('End'); else for (let n = 0; n < from; n++) await a.page.keyboard.press('ArrowRight');
                await a.page.waitForTimeout(400); const start = await readout(a, i); // the handle slides to its place
                const t = await wrap(a, i).locator('.px-2 > *').first().boundingBox(); const h = await handle(a, i).boundingBox(); const x = h.x + h.width / 2; const y = h.y + h.height / 2;
                const under = await a.page.evaluate(([px, py]) => { const e = document.elementFromPoint(px, py); return e ? `${e.tagName} role=${e.getAttribute('role')} ${String(e.className).slice(0, 50)}` : null; }, [x, y]);
                await a.page.mouse.move(x, y); await a.page.mouse.down(); const tx = t.x + (t.width * to) / 14;
                await a.page.mouse.move((x + tx) / 2, y, {steps: 10}); const half = await readout(a, i); await a.page.mouse.move(tx, y, {steps: 10}); const end = await readout(a, i); await a.page.mouse.up(); await a.page.waitForTimeout(200);
                o[`${from} to ${to}`] = {start, under, handleAt: Math.round(((x - t.x) / t.width) * 1000) / 1000, half, end, released: await readout(a, i)};
            }
            o.snap = (await snap(a, `dragged-${i}`)).name;
        });
        for (const i of [0, 3]) await sect(`again ${i}`, async (o) => { // several drags one after another with no reload between, the pointer let go on the track's end or beyond it
            for (const [k, stops] of Object.entries({'on the end': [14, 0, 7], 'past the end': [20, 0, 7], 'past None': [7, -4, 7, 0]})) {
                await reopenSetup(a); await wrap(a, i).scrollIntoViewIfNeeded(); const t = await wrap(a, i).locator('.px-2 > *').first().boundingBox(); const y = t.y + t.height / 2; o[k] = [];
                await a.page.evaluate(() => { window.__ev = []; for (const e of ['dragstart', 'mousedown', 'pointercancel']) document.addEventListener(e, (x) => window.__ev.push(`${e} ${x.target.tagName || x.target.nodeName}`), true); });
                for (const n of stops) {
                    const h = await handle(a, i).boundingBox(); await a.page.mouse.move(h.x + h.width / 2, y); await a.page.waitForTimeout(400); await a.page.mouse.down(); await a.page.mouse.move(t.x + (t.width * n) / 14, y, {steps: 20}); const during = await readout(a, i); await a.page.mouse.up(); await a.page.waitForTimeout(400);
                    o[k].push({to: n, during, released: await readout(a, i), selected: await a.page.evaluate(() => String(window.getSelection()).slice(0, 60)), events: await a.page.evaluate(() => window.__ev.splice(0))});
                }
            }
            o.snap = (await snap(a, `again-${i}`)).name;
        });
        for (const i of [0, 3]) await sect(`retry ${i}`, async (o) => { // drags along the track, then what makes a handle that no longer follows the mouse follow it again
            const t = async () => wrap(a, i).locator('.px-2 > *').first().boundingBox();
            const drag = async (n) => { const b = await t(); const y = b.y + b.height / 2; const h = await handle(a, i).boundingBox(); await a.page.mouse.move(h.x + h.width / 2, y); await a.page.waitForTimeout(400); await a.page.mouse.down(); await a.page.mouse.move(b.x + (b.width * n) / 14, y, {steps: 20}); await a.page.mouse.up(); await a.page.waitForTimeout(400); return `to ${n}: ${await readout(a, i)}`; };
            const stuck = async () => { await reopenSetup(a); await wrap(a, i).scrollIntoViewIfNeeded(); return [await drag(20), await drag(7)]; };
            await reopenSetup(a); await wrap(a, i).scrollIntoViewIfNeeded(); o.along = []; for (const n of [3.5, 8.5, 5.5, 11.5, 2.5, 9.5]) o.along.push(await drag(n));
            o.dragAgain = [...(await stuck()), await drag(7)];
            o.afterTrackClick = await stuck(); { const b = await t(); await a.page.mouse.click(b.x + (b.width * 5.5) / 14, b.y + b.height / 2); await a.page.waitForTimeout(400); o.afterTrackClick.push(`click 5.5: ${await readout(a, i)}`, await drag(9.5)); }
            o.afterClickElsewhere = await stuck(); await wrap(a, i).locator('.justify-between > div').first().click(); await a.page.waitForTimeout(300); o.afterClickElsewhere.push(await drag(7.5));
            o.afterKey = await stuck(); await handle(a, i).focus(); await a.page.keyboard.press('ArrowLeft'); o.afterKey.push(`ArrowLeft: ${await readout(a, i)}`, await drag(7.5));
        });
        await sect('save', async (o) => {
            await reopenSetup(a); o.fresh = await sliderAll(a); o.untouched = (await save(a, {ms: 1500})).http; o.untouchedSamePage = await sliderAll(a); await reopenSetup(a); o.untouchedReloaded = await sliderAll(a);
            for (const i of [0, 1, 2, 3]) { await handle(a, i).focus(); await a.page.keyboard.press('Home'); for (let n = 0; n < 3; n++) await a.page.keyboard.press('ArrowRight'); }
            o.set3 = await sliderAll(a); o.saved = await save(a, {label: 'saved-3'}); o.samePage = await sliderAll(a); await handle(a, 0).focus(); await a.page.keyboard.press('ArrowRight'); o.rightAfterSave = await one(0); await a.page.keyboard.press('ArrowLeft'); o.leftAfterSave = await one(0);
            await reopenSetup(a); o.reloaded = await sliderAll(a); o.snap = (await snap(a, 'reloaded-3')).name; await handle(a, 0).focus(); await a.page.keyboard.press('ArrowRight'); o.rightAfterReload = await one(0); await a.page.keyboard.press('PageDown'); o.pageDownAfterReload = await one(0);
            for (const i of [0, 1, 2, 3]) { await handle(a, i).focus(); await a.page.keyboard.press(i % 2 ? 'End' : 'Home'); } o.savedEnds = (await save(a, {ms: 1500})).http; await reopenSetup(a); o.endsReloaded = await sliderAll(a);
        });
    });

    // ========================================================================================= refuse
    if (on('refuse')) await part('refuse', async () => {
        const c = await context('r', MG); const a = await actor(c.u.mg, c.J); await openSetup(a, c.J);
        const btn = async () => ((await saveBtn(a).isDisabled()) ? 'grey' : 'live'); const press0 = (t) => a.page.locator('main h1').first().click();
        const typeIn = async (k, v) => { const b = num(a, k); await b.click(); await b.press('ControlOrMeta+a'); await b.press('Delete'); const first = `emptied: ${await btn()}`; await b.pressSequentially(v, {delay: 30}); await sleep(150); return `${first}; typed "${v}", caret in: ${await btn()}`; };
        await sect('one', async (o) => {
            await mode(a, 'Open').check(); await num(a, 'completion').fill('6'); await num(a, 'response').fill('abc'); o.refusal = await refused(a, 'one-refused');
            o.scroll = await a.page.evaluate(() => window.scrollY); const j = setup(a).getByRole('button', {name: 'Jump to next error'}); await j.scrollIntoViewIfNeeded(); const where = () => num(a, 'response').evaluate((e) => ({scrollY: Math.round(window.scrollY), boxTop: Math.round(e.getBoundingClientRect().top), inView: e.getBoundingClientRect().top >= 0 && e.getBoundingClientRect().bottom <= window.innerHeight, focused: document.activeElement === e}));
            o.beforeJump = await where(); await j.click(); await sleep(1200); o.afterJump = await where(); o.snapJump = (await snap(a, 'one-jumped')).name;
            await sleep(5500); o.noticeAfter5s = await a.page.locator('.pkpNotification').filter({visible: true}).count(); o.later = await foot(a); o.samePage = await formValues(a);
            const t0 = Date.now(); await saveBtn(a).click({force: true}).catch((e) => flat(e.message, 80)); await sleep(1200); o.greyPressed = a.since(t0).net.length;
            await press(a, 'reviewerGuidance'); await press(a, 'reviewSetup'); o.throughSideTab = {...(await foot(a)), values: await formValues(a)}; await press(a, 'submission'); await press(a, 'review'); o.throughTopTab = {btn: await btn(), reasons: (await foot(a)).reasons.length, values: await formValues(a)};
            o.asked = await reopenSetup(a); o.reloaded = await formValues(a); o.reloadedBtn = await btn();
        });
        await sect('td5', async (o) => {
            await num(a, 'response').fill('abc'); await num(a, 'minimum').fill('-1'); o.refusal = await refused(a, 'two-refused');
            o.unrefused = await typeIn('completion', '5'); await press0(); o.unrefusedLeft = await btn(); await mode(a, 'Open').check(); o.unrefusedRadio = await btn();
            o.first = await typeIn('response', '3'); await press0(); o.firstLeft = {btn: await btn(), ...(await foot(a))}; o.snapFirst = (await snap(a, 'two-first-corrected')).name;
            o.second = await typeIn('minimum', '1'); await press0(); o.secondLeft = {btn: await btn(), ...(await foot(a))}; o.snapSecond = (await snap(a, 'two-both-corrected')).name;
            o.save = await save(a, {label: 'two-saved'}); o.samePage = await formValues(a); await reopenSetup(a); o.reloaded = await formValues(a);
        });
        await sect('another', async (o) => { // a refused value changed to another refused one, and put back as it was
            await num(a, 'response').fill('abc'); o.refusal = (await refused(a)).summary; o.typed = await typeIn('response', '2.5'); o.foot = await foot(a); o.again = await refused(a, 'another-refused'); o.sameAgain = await typeIn('response', '2.5'); o.andSave = (await refused(a)).summary; o.good = await typeIn('response', '4'); o.saved = (await save(a, {ms: 1500})).http; await reopenSetup(a); o.reloaded = await formValues(a);
        });
        await sect('three', async (o) => { for (const k of ['response', 'completion', 'minimum']) await num(a, k).fill('x'); o.refusal = await refused(a, 'three-refused'); const j = setup(a).getByRole('button', {name: 'Jump to next error'}); const at = []; for (let i = 0; i < 4; i++) { await j.scrollIntoViewIfNeeded(); await j.click(); await sleep(900); at.push(await setup(a).evaluate((p) => [...p.querySelectorAll('input[type=text]')].map((e) => `${e.name} ${Math.round(e.getBoundingClientRect().top)}`).join(', '))); } o.jumps = at; await reopenSetup(a); o.reloaded = await formValues(a); });
    });

    // ========================================================================================= enter
    if (on('enter')) await part('enter', async () => {
        const c = await context('e', MG); const a = await actor(c.u.mg, c.J); await openSetup(a, c.J);
        const enter = async (k) => { const t0 = Date.now(); await num(a, k).focus(); await a.page.keyboard.press('Enter'); await sleep(1800); await idle(a.page); const r = a.since(t0); return {puts: r.net.filter((x) => /api\/v1\/contexts/.test(x.u)).map((x) => `${x.m} ${x.s}`), dialogs: r.dialogs, ...(await foot(a))}; };
        await sect('good', async (o) => { await num(a, 'response').fill('8'); o.enter = await enter('response'); o.snap = (await snap(a, 'enter-good')).name; await reopenSetup(a); o.reloaded = await num(a, 'response').inputValue(); });
        await sect('refused', async (o) => { await num(a, 'response').fill('abc'); await num(a, 'minimum').fill('x'); o.enter = await enter('response'); o.again = await enter('response'); o.snap = (await snap(a, 'enter-refused')).name; await num(a, 'response').fill('6'); o.greyBefore = await saveBtn(a).isDisabled(); o.oneLeft = await enter('response'); await num(a, 'minimum').fill('2'); await reopenSetup(a); o.reloaded = await formValues(a); });
        await sect('greyEnter', async (o) => { // "Save" grey for one refused box, Enter pressed in another box once the values are good on the server's side only
            await num(a, 'minimum').fill('x'); o.refusal = (await refused(a)).summary; await num(a, 'completion').fill('9'); o.enter = await enter('completion'); await reopenSetup(a); o.reloaded = await formValues(a); });
        await sect('jump', async (o) => {
            await num(a, 'response').fill('x'); await num(a, 'minimum').fill('x'); await refused(a); const j = setup(a).getByRole('button', {name: 'Jump to next error'}); const y = () => a.page.evaluate(() => Math.round(window.scrollY)); const tops = () => setup(a).evaluate((p) => [...p.querySelectorAll('input[type=text]')].map((e) => Math.round(e.getBoundingClientRect().top)));
            await a.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await sleep(300); await j.focus(); o.before = await y(); await a.page.keyboard.press('Enter'); await sleep(1500); o.afterEnter = await y(); await a.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await sleep(300); await j.focus(); await a.page.keyboard.press('Space'); await sleep(1500); o.afterSpace = [await y(), await tops()];
            await a.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await sleep(300); await j.click(); await sleep(1500); o.click1 = [await y(), await tops()]; await a.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await sleep(300); await j.click(); await sleep(1500); o.click2 = [await y(), await tops()]; o.snap = (await snap(a, 'jump')).name;
        });
    });

    // ========================================================================================= save
    if (on('save')) await part('save', async () => {
        const c = await context('v', {...MG, ed: ['Edda', 'Editorly', ['editor']], au: ['Avery', 'Authorly', ['author']], rA: ['Ada', 'Reviewly', ['externalReviewer']]}); const s = await submission(c, 's', {reviewRounds: [RR({reviewers: [{username: c.u.rA}]})]});
        const a = await actor(c.u.mg, c.J); const since = new Date(); const R = new ReviewSettingsPage(a.page, c.J);
        const editors = () => a.page.evaluate(() => (window.tinymce || window.tinyMCE).get().filter((e) => /reviewerGuidance/.test(e.id)).map((e) => e.getContent({format: 'text'}).trim()));
        const toGuidance = async () => { await press(a, 'review'); await press(a, 'reviewerGuidance'); await sleep(800); };
        const box = () => a.page.locator('#reviewerGuidance input[name="showEnsuringLink"]').first();
        await sect('setup', async (o) => { await openSetup(a, c.J); o.unchanged = await save(a); await num(a, 'response').fill('7'); await mode(a, 'Open').check(); o.changed = await save(a, {label: 'setup-saved'}); o.samePage = await formValues(a); o.asked = await reopenSetup(a); o.reloaded = await formValues(a); });
        await sect('guidance', async (o) => { await openSetup(a, c.J); await press(a, 'reviewerGuidance'); o.unchanged = await save(a, {panel: 'reviewerGuidance'}); await R.guidance.typeInto('reviewGuidelines', 'Read the whole text.'); await box().check(); o.changed = await save(a, {panel: 'reviewerGuidance', label: 'guidance-saved'}); o.samePage = await editors(); o.asked = await reload(a); await toGuidance(); o.reloaded = {editors: await editors(), box: await box().isChecked()}; });
        await sect('unsavedSetup', async (o) => {
            await openSetup(a, c.J); const t0 = Date.now(); await num(a, 'response').fill('9'); await setup(a).locator('input[name="restrictReviewerFileAccess"]').check(); await handle(a, 1).focus(); await a.page.keyboard.press('End');
            await press(a, 'reviewerGuidance'); await press(a, 'reviewSetup'); o.sideTab = await formValues(a); await press(a, 'submission'); await press(a, 'review'); o.topTab = {at: short(await tabs(a)), ...(await formValues(a))}; await press(a, 'emails'); await press(a, 'review'); o.emailsTab = await formValues(a); o.snap = (await snap(a, 'unsaved-setup')).name; o.asked = a.since(t0).dialogs; o.askedOnReload = await reopenSetup(a); o.reloaded = await formValues(a);
        });
        await sect('unsavedGuidance', async (o) => {
            await goWf(a, c.J); await toGuidance(); const t0 = Date.now(); await R.guidance.typeInto('competingInterests', 'Unsaved words.'); await box().uncheck(); await press(a, 'reviewSetup'); await press(a, 'reviewerGuidance'); o.sideTab = {editors: await editors(), box: await box().isChecked()}; await press(a, 'submission'); await press(a, 'review'); o.topTab = {at: short(await tabs(a)), editors: await editors(), box: await box().isChecked()}; o.asked = a.since(t0).dialogs; o.snap = (await snap(a, 'unsaved-guidance')).name;
            await press(a, 'reviewSetup'); await num(a, 'response').fill('8'); o.setupSaved = (await save(a, {ms: 1500})).http; await press(a, 'reviewerGuidance'); o.afterSetupSave = {editors: await editors(), box: await box().isChecked()}; o.askedOnReload = await reload(a); await toGuidance(); o.reloaded = {editors: await editors(), box: await box().isChecked()}; await press(a, 'reviewSetup'); o.setupReloaded = await num(a, 'response').inputValue();
        });
        for (const caret of ['in', 'out']) await sect(`leave caret ${caret}`, async (o) => { // the page left by a side-menu link with a change unsaved, then Back
            await a.page.goto(`/index.php/${c.J}/dashboard/editorial`); await idle(a.page); await a.page.goto(wf(c.J)); await idle(a.page); await sleep(700); await press(a, 'review'); await num(a, 'response').click(); await a.page.keyboard.press('ControlOrMeta+a'); await a.page.keyboard.type('11'); if (caret === 'out') await a.page.locator('main h1').first().click();
            const t0 = Date.now(); const st = settingsHead(a); if ((await st.getAttribute('aria-expanded')) !== 'true') await st.click(); await a.page.getByRole('link', {name: 'Distribution', exact: true}).click(); await a.page.waitForURL(/settings\/distribution/, {timeout: T}); await idle(a.page); o.asked = a.since(t0).dialogs; await a.page.goBack(); await idle(a.page); await sleep(900); o.back = short(await tabs(a)); await press(a, 'review'); await press(a, 'reviewSetup'); o.value = await num(a, 'response').inputValue();
        });
        await sect('mail', async (o) => { await sleep(2000); for (const x of [...Object.values(c.u), `${c.J}c`]) o[x.replace(c.J, '')] = await app.mail.count({to: `${x}@mail.test`, since}); o.jobs = db('select count(*) from jobs'); o.sub = s.id; });
    });

    // ========================================================================================= levels
    if (on('levels')) await part('levels', async () => {
        const people = {...MG, se: ['Sena', 'Sectionly', ['sectionEditor']], au: ['Avery', 'Authorly', ['author']], rd: ['Rory', 'Readerly', ['reader']], eb: ['Ebba', 'Boardly', ['editorialBoardMember']], np: ['Nico', 'Nopermit', ['kd']],
            ...(isOPS ? {} : {ed: ['Edda', 'Editorly', ['editor']], pe: ['Petra', 'Production', ['productionEditor']], fc: ['Fern', 'Fundly', ['funding']], cp: ['Cole', 'Copyly', ['copyeditor']], rA: ['Ada', 'Reviewly', ['externalReviewer']]}), ...(isOMP ? {ir: ['Ines', 'Internal', ['internalReviewer']]} : {}), ...(app.name === 'ojs' ? {ge: ['Gina', 'Guestly', ['guestEditor']], sm: ['Sam', 'Subsly', ['subscriptionManager']]} : {})};
        const c = await context('l', people, {customRoles: [{key: 'kd', level: 'manager', name: 'Desk manager', abbrev: 'DM'}]});
        const ok = async (o, a, key) => { const d = a.page.getByRole('dialog').filter({hasText: 'does not have access'}); if (await d.count()) { o[key] = flat(await d.first().innerText(), 200); await d.first().getByRole('button', {name: 'OK', exact: true}).click(); await d.first().waitFor({state: 'hidden', timeout: T}); await sleep(400); } }; // the "Error" window an administrator with a Reader role alone meets
        async function look(o, a, ctx, label, {saves = false} = {}) {
            o.landing = new URL(a.page.url()).pathname + new URL(a.page.url()).search;
            await a.page.goto(`/index.php/${ctx}/user/profile`); await idle(a.page); await sleep(400); o.menu = await navOf(a); o.snapMenu = (await snap(a, `${label}-menu`)).name; await ok(o, a, 'errorOnProfile');
            const s = settingsHead(a); o.settingsHead = await s.count();
            if (o.settingsHead) {
                const link = a.page.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link', {name: 'Workflow', exact: true}); o.collapsed = !(await link.isVisible().catch(() => false)); if (o.collapsed) { await s.click(); await sleep(500); }
                o.opened = await a.page.evaluate(() => { const b = [...document.querySelectorAll('nav [aria-controls]')].find((e) => /^\s*Settings\s*$/.test(e.innerText)); const r = b && document.getElementById(b.getAttribute('aria-controls')); return r ? r.innerText.split('\n').map((x) => x.trim()).filter(Boolean) : null; });
                await link.click(); await a.page.waitForLoadState('domcontentloaded'); await idle(a.page); await sleep(900);
            } else { await a.page.goto(wf(ctx)); await idle(a.page); }
            await ok(o, a, 'errorOnWorkflow');
            o.at = new URL(a.page.url()).pathname + new URL(a.page.url()).search; const t = await tabs(a).catch(() => null); o.tabs = t && t.top; if (!t || !t.top.length) o.says = flat(await a.page.locator('main').last().innerText().catch(() => ''), 500).slice(-140); o.snap = (await snap(a, `${label}-workflow`)).name;
            if (t && t.ids.top.includes('review')) {
                await press(a, 'review'); o.side = (await tabs(a)).side; o.saveOffered = {setup: await saveBtn(a).isEnabled()}; if (saves) o.setupSaved = await save(a, {ms: 1800});
                await press(a, 'reviewerGuidance'); o.saveOffered.guidance = await saveBtn(a, 'reviewerGuidance').isEnabled(); if (saves) o.guidanceSaved = await save(a, {panel: 'reviewerGuidance', ms: 1800});
                await press(a, 'reviewForms'); o.create = await a.page.locator('#reviewForms').getByRole('link', {name: 'Create Review Form', exact: true}).count(); o.snapForms = (await snap(a, `${label}-forms`)).name;
            }
        }
        for (const k of Object.keys(people)) await sect(`scratch ${k}`, async (o) => { const a = await actor(c.u[k], c.J); await look(o, a, c.J, k, {saves: ['mg', 'ed', 'pe'].includes(k)}); if (!o.settingsHead) { await goWf(a, c.J, '#review/reviewSetup').catch(() => {}); o.typedWithTab = new URL(a.page.url()).pathname; } await a.close(); });
        await sect('scratch admin', async (o) => { const a = await actor('admin', c.J); await look(o, a, c.J, 'admin', {saves: true}); await a.close(); });
        for (const u of ['manager.maya', 'admin', ...(isOPS ? [] : ['editor.diana', 'reviewer.julia']), 'sectioneditor.ana', 'assistant.rita', 'author.alex', 'reader.rosa']) await sect(`seeded ${u}`, async (o) => { const a = await actor(u, PK); await look(o, a, PK, `pk-${u}`); await a.close(); });
        // the administrator with no role in the context, and with a manager-level role that is not the Journal Manager
        for (const [k, role] of [['none', 'reader'], ['norow', 'reader'], ['rd', 'reader'], ['se', 'sectionEditor'], ...(isOPS ? [] : [['pe', 'productionEditor']])]) await sect(`admin only ${k}`, async (o) => { // none: every role ended; norow: never had one; rd, se, pe: that role alone
            const x = await context(`x${k}`, MG, {admin: [role]}); const uid = `(select user_id from users where username='admin')`;
            db(`update user_user_groups set date_end = now() - interval '1 day' where user_id = ${uid} and user_group_id in (select ug.user_group_id from user_groups ug join user_group_settings s on s.user_group_id = ug.user_group_id and s.setting_name = 'nameLocaleKey' where ug.context_id = ${Number(x.id)} and ug.role_id = 16 and s.setting_value = 'default.groups.name.manager')`);
            if (k === 'none') db(`update user_user_groups set date_end = now() - interval '1 day' where user_id = ${uid} and user_group_id in (select user_group_id from user_groups where context_id = ${Number(x.id)})`);
            if (k === 'norow') db(`delete from user_user_groups where user_id = ${uid} and user_group_id in (select user_group_id from user_groups where context_id = ${Number(x.id)})`);
            o.roles = db(`select ug.role_id || ' end=' || coalesce(uug.date_end::text, 'open') from user_user_groups uug join user_groups ug using (user_group_id) where uug.user_id = ${uid} and ug.context_id = ${Number(x.id)}`);
            const a = await actor('admin', x.J); await look(o, a, x.J, `admin-${k}`, {saves: true}); await a.close();
        });
        // "New Submission" for a Reader while submissions are closed
        await sect('reader closed', async (o) => { const x = await context('k', {rd: people.rd}, {disableSubmissions: true}); const a = await actor(x.u.rd, x.J); await look(o, a, x.J, 'reader-closed'); await a.close(); });
        // "Permit changes to Settings": given to the desk manager, taken from the Production Editor, on Users & Roles
        await sect('permit', async (o) => {
            const a = await actor(c.u.mg, c.J); const STAGES = isOPS ? ['Production'] : isOMP ? ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'] : ['Submission', 'Review', 'Copyediting', 'Production'];
            const tab = new RolesTab(a.page, c.J, {stages: STAGES}); const PE = isOPS ? null : (await (async () => { await tab.goto(); return tab.rowNames(); })()).find((n) => /^Production editor$/i.test(n)); o.pe = PE;
            const set = async (name, value, label) => { await tab.goto(); const w = await tab.openEdit(name); const b = w.optionBox('Permit changes to Settings'); const before = await b.isChecked(); await b.setChecked(value); await snap(a, label); const r = await w.save(); return {before, now: value, http: r.status()}; };
            const visit = async (k, label) => { const x = {}; const p = await actor(c.u[k], c.J); await look(x, p, c.J, label); await p.close(); return x; };
            o.given = await set('Desk manager', true, 'permit-given'); o.desk = await visit('np', 'np-given'); o.taken = await set('Desk manager', false, 'permit-taken'); o.deskTaken = await visit('np', 'np-taken');
            if (PE) { o.peTaken = await set(PE, false, 'pe-taken'); o.peOff = await visit('pe', 'pe-off'); o.peGiven = await set(PE, true, 'pe-given'); o.peOn = await visit('pe', 'pe-on'); }
        });
    });

    // ========================================================================================= forms
    if (on('forms')) await part('forms', async () => {
        const Q = (t) => [{question: `${t} question`, type: 'textarea'}];
        const c = await context('o', {...MG, ed: ['Edda', 'Editorly', ['editor']], pe: ['Petra', 'Production', ['productionEditor']], au: ['Avery', 'Authorly', ['author']], rA: ['Ada', 'Accepted', ['externalReviewer']], rB: ['Ben', 'Declined', ['externalReviewer']], rC: ['Cleo', 'Invited', ['externalReviewer']], rD: ['Dan', 'Completed', ['externalReviewer']]},
            {reviewForms: [{title: 'Accepted form', elements: Q('A')}, {title: 'Declined form', elements: Q('B')}, {title: 'Invited form', elements: Q('C')}, {title: 'Completed form', elements: Q('D')}, {title: 'Free form', elements: Q('E')}, {title: 'Inactive form', active: false, elements: Q('F')}]});
        await submission(c, 's', {reviewRounds: [RR({reviewers: [{username: c.u.rA, status: 'accepted', reviewForm: 'Accepted form'}, {username: c.u.rB, status: 'declined', reviewForm: 'Declined form'}, {username: c.u.rC, reviewForm: 'Invited form'}, {username: c.u.rD, status: 'completed', reviewForm: 'Completed form'}]})]});
        const list = async (F) => {
            const out = []; for (let i = 0; i < (await F.rows().count()); i++) {
                const r = F.rows().nth(i); const cells = (await r.locator('td').allInnerTexts()).map((x) => flat(x, 60)); const ctl = await F.rowControls(r); const b = F.activeBox(r);
                out.push({cells, actions: (await ctl.locator('a').filter({visible: true}).allInnerTexts()).map((x) => flat(x, 40)).filter(Boolean), active: (await b.count()) ? {ticked: await b.isChecked(), enabled: await b.isEnabled()} : null});
            } return out;
        };
        for (const who of ['mg', 'ed', 'pe', 'admin']) await sect(who, async (o) => {
            const a = await actor(who === 'admin' ? 'admin' : c.u[who], c.J); const R = new ReviewSettingsPage(a.page, c.J); const F = R.forms; const w = `Walk ${who}`; const did = o.did = [];
            const step = async (n, f) => { const t0 = Date.now(); try { const v = await f(); await idle(a.page); await sleep(700); did.push(`${n}: ${v === undefined ? 'done' : JSON.stringify(v)}${a.since(t0).dialogs.length ? ` dialogs ${JSON.stringify(a.since(t0).dialogs)}` : ''}`); } catch (e) { did.push(`${n}: FAILED ${flat(e.message, 260)}`); await snap(a, `${who}-${n.replace(/\W+/g, '-')}-FAILED`); await goForms(); } };
            const goForms = async () => { await a.page.goto(`/index.php/${c.J}/user/profile`); await R.goto('Review Forms'); await idle(a.page); await F.rows().first().waitFor({timeout: T}); };
            const yes = async () => { const d = a.page.getByRole('dialog').last(); await d.getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: 10000}); const t = flat(await d.innerText(), 200); await d.getByRole('button', {name: 'OK', exact: true}).click(); await d.waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); return t; };
            const seen = async () => (await F.pageNotices().allInnerTexts()).map((x) => flat(x, 80));
            const ctl = async (title, name) => F.control(await F.rowControls(F.row(title).first()), name).click();
            await goForms(); o.list = await list(F); o.top = (await F.panel.locator('.pkp_linkactions a, .actions a').filter({visible: true}).allInnerTexts()).map((x) => flat(x, 40)); o.snap = (await snap(a, `${who}-list`)).name;
            await step('preview a form in use', async () => { await goForms(); await ctl('Accepted form', 'Preview'); await F.formWindow().locator('#editReviewFormTabs li').first().waitFor({timeout: T}); await idle(a.page); const t = await F.formWindow().locator('#editReviewFormTabs li').evaluateAll((x) => x.map((e) => `${e.innerText.trim()}${e.getAttribute('aria-disabled') === 'true' || e.classList.contains('ui-state-disabled') ? ' (grey)' : ''}${e.getAttribute('aria-selected') === 'true' ? ' (open)' : ''}`)); await snap(a, `${who}-preview-in-use`); await F.closeWindow(); return t; });
            await step('create', async () => { await goForms(); await F.createForm(w); return {notices: await seen(), row: flat(await F.row(w).first().innerText(), 60)}; });
            await step('edit', async () => { await ctl(w, 'Edit'); await F.formWindow().locator('#editReviewFormTabs li').first().waitFor({timeout: T}); await F.openWindowTab('Form Items'); await snap(a, `${who}-items`); return F.formWindow().locator('#editReviewFormTabs li').evaluateAll((x) => x.map((e) => e.innerText.trim())); });
            for (const q of ['First', 'Second']) await step(`add item ${q}`, async () => { await F.openCreateItem(); await F.saveItem({question: `${q} ${who}`, type: 'Extended text box'}); return seen(); });
            await step('edit item', async () => { const r = F.itemRow(`First ${who}`); await F.control(await F.rowControls(r), 'Edit').click(); await F.itemForm.waitFor({timeout: T}); await F.itemRequiredBox.check(); await F.saveOpenItem(); return {controls: (await (await F.rowControls(F.itemRow(`First ${who}`))).locator('a').allInnerTexts()).map((x) => flat(x, 30))}; });
            const order = async (grid, one, two) => { await grid.locator('.pkp_linkaction_orderItems').first().click(); await sleep(500); const m = await two.boundingBox(); const t = await one.boundingBox(); await a.page.mouse.move(m.x + 40, m.y + m.height / 2); await a.page.mouse.down(); await a.page.mouse.move(m.x + 40, m.y + m.height / 2 - 6, {steps: 4}); await a.page.mouse.move(t.x + 40, t.y + 4, {steps: 20}); await a.page.mouse.move(t.x + 40, t.y - 6, {steps: 6}); await sleep(200); await a.page.mouse.up(); await sleep(500); await grid.locator('.order_finish_controls a').filter({hasText: 'Done'}).first().click(); await idle(a.page); await sleep(600); };
            await step('order items', async () => { const b = (await F.itemRows().allInnerTexts()).map((x) => flat(x, 40)); await order(F.itemsGrid(), F.itemRow(`First ${who}`), F.itemRow(`Second ${who}`)); return {before: b, after: (await F.itemRows().allInnerTexts()).map((x) => flat(x, 40)), notices: await seen()}; });
            await step('delete item', async () => { await F.control(await F.rowControls(F.itemRow(`Second ${who}`)), 'Delete').click(); const t = await yes(); await idle(a.page); await sleep(600); return {asked: t, left: (await F.itemRows().allInnerTexts()).map((x) => flat(x, 40))}; });
            await step('close', async () => { await F.closeWindow(); });
            await step('copy', async () => { await goForms(); const n = await F.row(w).count(); await ctl(w, 'Copy'); const t = await yes(); await idle(a.page); await sleep(800); return {asked: t, rows: [n, await F.row(w).count()], notices: await seen()}; });
            for (const to of ['activate', 'deactivate']) await step(to, async () => { const b = F.activeBox(F.row(w).first()); const was = await b.isChecked(); await b.click(); const t = await yes(); await idle(a.page); await sleep(800); return {was, asked: t, now: await F.activeBox(F.row(w).first()).isChecked(), notices: await seen()}; });
            await step('order forms', async () => { await goForms(); const t = () => F.rows().locator('td:first-child').allInnerTexts().then((x) => x.map((y) => flat(y, 40))); const b = await t(); await order(F.grid, F.rows().nth(0), F.rows().nth(1)); const n = await t(); await goForms(); return {before: b.slice(0, 3), after: n.slice(0, 3), reloaded: (await t()).slice(0, 3)}; });
            await step('delete', async () => { await goForms(); const n = await F.row(w).count(); await ctl(w, 'Delete'); const t = await yes(); await idle(a.page); await sleep(800); return {asked: t, rows: [n, await F.row(w).count()], notices: await seen()}; });
            o.end = (await snap(a, `${who}-end`)).name; await a.close();
        });
    });

    // ========================================================================================= public
    if (on('public')) await part('public', async () => {
        const c = await context('p', {...MG, ed: ['Edda', 'Editorly', ['editor']], se: ['Sena', 'Sectionly', ['sectionEditor']], au: ['Avery', 'Authorly', ['author']], rA: ['Ada', 'Formly', ['externalReviewer']], rB: ['Ben', 'Freely', ['externalReviewer']], rC: ['Cleo', 'Spare', ['externalReviewer']], rD: ['Dan', 'Spareto', ['externalReviewer']]}, {reviewForms: [{title: 'One form', elements: [{question: 'Is it sound?', type: 'textarea'}]}]});
        const s = await submission(c, 's', {participants: [{username: c.u.ed, role: 'editor'}, {username: c.u.se, role: 'sectionEditor'}], reviewRounds: [RR({reviewers: [{username: c.u.rA, status: 'accepted', reviewForm: 'One form'}, {username: c.u.rB, status: 'accepted'}]})]});
        const pub = (lines) => lines.filter((l) => /public|visible/i.test(l));
        for (const [k, set] of [['ed', null], ['se', null], ['mg', 'Open']]) await sect(`windows ${k}`, async (o) => { // read by an Editor and a Section Editor at the default mode, by the manager with "Open" as the default
            const a = await actor(c.u[k], c.J); if (set) { await openSetup(a, c.J); await mode(a, set).check(); o.saved = (await save(a, {ms: 1500})).http; }
            await openWf(a, s); o.rows = await rows(a); await openAdd(a); await pick(a, c.name.rC); const f = await form(a); o.add = {types: f.types, lines: f.lines, boxes: f.controls.filter((x) => /checkbox|radio/.test(x.tag)), public: pub(f.lines), snap: (await snap(a, `${k}-add`)).name}; await leave(a, 'close', 'accept', `${k}-add-left`);
            await openAdd(a); await a.page.getByRole('dialog').last().getByRole('link', {name: /Create New Reviewer/}).or(a.page.getByRole('dialog').last().getByRole('button', {name: /Create New Reviewer/})).first().click(); await a.page.locator('form#createReviewerForm').last().waitFor({timeout: T}); await idle(a.page); await sleep(900); const g = await form(a); o.create = {public: pub(g.lines), boxes: g.controls.filter((x) => /checkbox|radio/.test(x.tag)).map((x) => x.label), snap: (await snap(a, `${k}-create`)).name}; await leave(a, 'close', 'accept', `${k}-create-left`);
            await openWf(a, s); await open(a, c.name.rB, 'edit'); const e = await read(a, 'edit'); o.edit = {title: e.title, lines: e.lines, boxes: e.controls.filter((x) => /checkbox|radio/.test(x.tag)), public: pub(e.lines), snap: (await snap(a, `${k}-edit`)).name}; await leave3(a, 'edit', 'cancel', null, `${k}-edit-left`); await a.close();
        });
        await sect('deadlines', async (o) => { // what an emptied, a 0 and a 3-week deadline give in "Add Reviewer"
            const a = await actor(c.u.mg, c.J); o.today = new Date().toISOString().slice(0, 10); for (const v of ['', '0', '3']) { await openSetup(a, c.J); await num(a, 'response').fill(v); await num(a, 'completion').fill(v); const h = (await save(a, {ms: 1500})).http; await reopenSetup(a); const x = {http: h, reloaded: [await num(a, 'response').inputValue(), await num(a, 'completion').inputValue()]}; await openWf(a, s); await openAdd(a); await pick(a, c.name.rD); x.dates = (await form(a)).dates; x.snap = (await snap(a, `dates-${v || 'empty'}`)).name; await leave(a, 'close', 'accept', `dates-${v || 'empty'}-left`); o[v || '(empty)'] = x; } await a.close();
        });
        for (const v of ['5000', '100000', '500000', '10000000', '99999999999999999999']) await sect(`huge ${v}`, async (o) => { // the same with numbers past any use, up to one the window cannot make a date of
            const a = await actor(c.u.mg, c.J); await openSetup(a, c.J); await num(a, 'response').fill(v); await num(a, 'completion').fill(v); o.http = (await save(a, {ms: 1500})).http; await reopenSetup(a); o.reloaded = [await num(a, 'response').inputValue(), await num(a, 'completion').inputValue()];
            await openWf(a, s); const t0 = Date.now(); const answer = a.page.waitForResponse((r) => /show-reviewer-form/.test(r.url()), {timeout: T}); await a.page.getByRole('button', {name: 'Add Reviewer', exact: true}).or(a.page.getByRole('link', {name: 'Add Reviewer', exact: true})).first().click(); o.window = (await answer).status(); await idle(a.page); await sleep(1500);
            o.dialog = flat(await a.page.getByRole('dialog').last().innerText().catch(() => ''), 260); o.dialogs = await a.page.getByRole('dialog').count(); o.told = a.since(t0); o.snap = (await snap(a, `huge-${v}`)).name;
            if (o.window === 200) { await pick(a, c.name.rD); o.dates = (await form(a)).dates; } await a.close();
        });
        for (const k of ['rA', 'rB']) await sect(`step 3 ${k}`, async (o) => {
            const a = await reviewer(c, k, s); const W = a.wizard; o.menu = await navOf(a); const at = async () => flat(await a.page.locator('[role=tab][aria-selected=true]').first().innerText().catch(() => ''), 40);
            for (let i = 0; i < 3 && !/^3/.test(await at()); i++) { await a.page.getByRole('button', {name: /Save and continue|Continue to Step #3|Accept Review, Continue/}).filter({visible: true}).first().click(); await idle(a.page); await sleep(1500); }
            await W.expectStep(3); await idle(a.page); o.at = await at(); o.text = flat(await W.tabPanel(3).innerText(), 1800); o.recommendations = await a.page.locator('select#recommendation option').allInnerTexts(); o.editors = await a.page.evaluate(() => (window.tinymce || window.tinyMCE).get().filter((e) => e.getContainer() && e.getContainer().getClientRects().length).map((e) => e.id.replace(/-.*$/, ''))); o.snap = (await snap(a, `step3-${k}`)).name; await a.close();
        });
    });
});
