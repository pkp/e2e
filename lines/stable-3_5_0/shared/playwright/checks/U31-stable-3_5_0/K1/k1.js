// U31 "Reviewer suggestions" on stable-3_5_0, claim check K1: who sees and does what, the setting on and off, the
// Funding Coordinator, a preprint server's absence. Spec lines/stable-3_5_0/docs/specs/U31-reviewer-suggestions.md:
// Purpose, Actors, Rule 8d, Settings bullet 1; register A1, A5; notes t18, t19, t20, t22.
// Helpers: ./lib.js (on U29-stable-3_5_0/K2/lib.js, itself on U29's K1 and U27's K2 to K4 lib.js).
//
// Parts (PART=a,b; default all; each seeds its own contexts, none reads another's files):
//   who       Actors rows 2 to 4: every role on a submission at Submission, in review, moved to Copyediting, and an
//             Internal Review round (OMP); the row's menu, the Reviewers panel's window and its list
//   adds      rows 3 and 4: each editorial role adds one person from the row and one from the list, to the end
//   draft     Actors row 1 (t18): every role on another account's draft, by the dashboard and by its address; add, edit,
//             delete; the address after the final "Submit"
//   fc        t19, A1: the "Error" dialog step by step; the windows whose closing brings it back
//   fcint     A1 on a press's Internal Review round: the second window closed there, a listed reviewer added there (OMP)
//   fcsel     t20, A5: "Select Reviewer" on a reviewer, on nobody's address, on an account without the role
//   setting   Rule 8d, Settings bullet 1 (t22): off, on, off, on; the draft, the panel, the list, the coordinator; "Submit"
//   newctx    Settings bullet 1: a journal made on "Create Journal", the Site Administrator with a role in it, and the
//             seeded journal (read-only)
//   adm       Actors, terms and rows 1 to 4: the Site Administrator whose manager role in the journal has been ended
//             (ended in the database), left with Reader, and left with Section Editor (assigned, and not)
//   roles     Actors, terms: the Roles list's stage boxes
//   ops       Purpose, the preprint server's absence (OPS alone; the other parts skip OPS)
//
// Run (twice, each run its own contexts; one app per process):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U31-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U31-stable-3_5_0/K1/k1.js   (then omp, ops; then PROBE_RUN=s2)
// Facts: <part>-facts-<run>-<app>.json (read every FAILED and PART-FAILED, not the exit code); snapshots <part>-<nnn>-<label>-<run>-<app>.
const {forEachApp} = require('../../../probe');
const makeLib = require('./lib');

const ALL = ['who', 'adds', 'draft', 'fc', 'fcint', 'fcsel', 'setting', 'newctx', 'adm', 'roles', 'ops'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;

forEachApp(async (app) => {
    const isOPS = app.name === 'ops'; const isOJS = app.name === 'ojs';
    const L = makeLib(app);
    const {sect, fact, flat, sleep, idle, kit, snap, short, isOMP, SEND, RR, LINE, T} = L;
    const on = (p) => PARTS.includes(p) && isOPS === (p === 'ops');
    const ON = {review: {reviewerSuggestionEnabled: true}};
    const PEOPLE = {
        mg: ['Mira', 'Manager', ['manager']], ed: ['Eve', 'Editor', ['editor']], pe: ['Pip', 'Production', ['productionEditor']], pa: ['Pam', 'Prodassigned', ['productionEditor']],
        se: ['Sid', 'Section', ['sectionEditor']], rc: ['Rex', 'Recommend', ['sectionEditor']], su: ['Sue', 'Unassigned', ['sectionEditor']], ...(isOJS ? {ge: ['Gus', 'Guest', ['guestEditor']], gu: ['Gil', 'Guestfree', ['guestEditor']]} : {}),
        fc: ['Fay', 'Funding', ['funding']], fu: ['Fred', 'Fundfree', ['funding']], ce: ['Cy', 'Copy', ['copyeditor']], le: ['Lou', 'Layout', ['layoutEditor']],
        au: ['Ava', 'Author', ['author']], a2: ['Bo', 'Other', ['author']], rv: ['Rowan', 'Reviewer', ['externalReviewer']], r2: ['Noah', 'Second', ['externalReviewer']], rd: ['Enid', 'Reader', ['reader']],
    };
    const ROLE = {se: 'sectionEditor', rc: 'sectionEditor', ge: 'guestEditor', fc: 'funding', ce: 'copyeditor', le: 'layoutEditor', pa: 'productionEditor'};
    const team = (c, keys) => keys.filter((k) => c.u[k]).map((k) => ({username: c.u[k], role: ROLE[k], ...(k === 'rc' ? {recommendOnly: true} : {})}));
    const mail = (u) => `${u}@mail.test`;
    // Rowan and Noah hold a Reviewer role, Enid an account without one, Xavier no account.
    const S = {
        rowan: (c) => ({givenName: 'Rowan', familyName: 'Reviewer', email: mail(c.u.rv), affiliation: 'Reviewer U', suggestionReason: 'Has reviewed for us before.'}),
        noah: (c) => ({givenName: 'Noah', familyName: 'Second', email: mail(c.u.r2), affiliation: 'Second U', suggestionReason: 'Knows the corpus.'}),
        enid: (c) => ({givenName: 'Enid', familyName: 'Reader', email: mail(c.u.rd), affiliation: 'Reader U', suggestionReason: 'Reads everything.'}),
        xavier: (c, k = '') => ({givenName: 'Xavier', familyName: 'Noaccount', email: `xavier${k}.${c.J}@mail.test`, affiliation: 'Nowhere U', suggestionReason: 'Knows the field.'}),
    };
    const four = (c, k) => [S.rowan(c), S.noah(c), S.enid(c), S.xavier(c, k)];
    const accounts = (c) => Number(L.db(`select count(*) from users where email like '%${c.J}%'`));

    // ============================================================================================= who
    if (on('who')) await L.part('who', async () => {
        const c = await L.context('w', PEOPLE, ON); const all = team(c, Object.keys(ROLE));
        const s = {S: await L.sub(c, 'S', {decisions: [], participants: all, reviewerSuggestions: four(c, 's')}), R: await L.sub(c, 'R', {participants: all, reviewerSuggestions: four(c, 'r')}), C: await L.sub(c, 'C', {decisions: [...SEND, 'accept'], reviewRounds: [RR({reviewers: []})], participants: all, reviewerSuggestions: four(c, 'c')}),
            ON_ROUND: await L.sub(c, 'ONROUND', {participants: all, reviewRounds: [RR({reviewers: [{username: c.u.rv}]})], reviewerSuggestions: [S.rowan(c), S.xavier(c, 'o')]}), NONE: await L.sub(c, 'NONE', {participants: all}), NONES: await L.sub(c, 'NONES', {decisions: [], participants: all})};
        if (isOMP) s.I = await L.sub(c, 'I', {decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: []}], participants: all, reviewerSuggestions: four(c, 'i')});
        for (const who of ['mg', 'admin', 'ed', 'pe', 'pa', 'se', 'rc', 'ge', 'su', 'gu', 'fc', 'fu', 'ce', 'le']) {
            if (!c.u[who]) continue;
            const a = await L.actor2(c, who);
            await sect(who, async (o) => {
                o.S = short(await L.open(a, s.S, 'sub', `${who}-S`)); if (await L.quick(a)) o.S.okd = true;
                const r = await L.open(a, s.R, 'rev', `${who}-R`); o.R = short(r);
                if (await L.quick(a)) o.R.afterOk = short(await L.state(a, Date.now(), `${who}-R-ok`));
                if (r.panel && r.panel.some((x) => x.menu.length)) {
                    const more = a.page.getByRole('button', {name: 'Rowan Reviewer More Actions', exact: true}); await kit.loc(a.page, 'panel row menu', more); await more.click(); await a.page.getByRole('menuitem').first().waitFor({timeout: 10000});
                    o.menu = (await a.page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 60)); await a.page.getByRole('menuitem', {name: 'Add Reviewer', exact: true}).click();
                    await L.win(a).locator('#regularReviewerForm').waitFor({timeout: T}); await L.letterReady(a); await idle(a.page); await sleep(700); const f = await L.form(a);
                    o.rowWindow = {selected: f.selected, lines: f.lines.slice(5, 14), snap: (await snap(a, `${who}-row-window`)).name}; o.rowLeft = await L.leave2(a, 'cancel', `${who}-row-left`);
                }
                const btn = a.page.locator('[data-cy="reviewer-manager"]').getByRole('button', {name: 'Add Reviewer', exact: true});
                if (await btn.count()) { await L.open(a, s.R, 'rev', `${who}-R2`); await L.quick(a); o.window = await L.openAdd2(a, `${who}-window`); o.windowLeft = await L.leave2(a, 'close', `${who}-window-left`); await L.quick(a); } else o.noAddReviewer = true;
                o.R_sub = short(await L.entry(a, 'Submission', `${who}-R-sub`)); await L.quick(a);
                o.C_rev = short(await L.open(a, s.C, 'rev', `${who}-C-rev`)); await L.quick(a);
                o.C_land = short(await L.open(a, s.C, null, `${who}-C-land`)); await L.quick(a);
                if (['mg', 'se', 'fc'].includes(who)) {
                    await L.open(a, s.ON_ROUND, 'rev', `${who}-onround`); await L.quick(a); o.onRound = {panel: (await L.read(a)).panel, window: await L.openAdd2(a, `${who}-onround-window`)};
                    o.NONE = short(await L.open(a, s.NONE, 'rev', `${who}-none`)); await L.quick(a); o.noneWindow = await L.openAdd2(a, `${who}-none-window`); o.NONES = short(await L.open(a, s.NONES, 'sub', `${who}-nones`)); await L.quick(a);
                }
                if (isOMP) { o.I = short(await L.open(a, s.I, 'rev', `${who}-I`)); await L.quick(a); if (['mg', 'fc'].includes(who)) o.I_window = await L.openAdd2(a, `${who}-I-window`); }
            });
            await L.closeAll();
        }
        const au = await L.actor2(c, 'au');
        await sect('au', async (o) => {
            for (const k of Object.keys(s)) { o[`${k}_land`] = short(await L.open(au, s[k], null, `au-${k}`, {author: true})); await L.quick(au); if (s[k].rounds.length) { o[`${k}_rev`] = short(await L.open(au, s[k], 'rev', `au-${k}-rev`, {author: true})); await L.quick(au); } o[`${k}_sub`] = short(await L.open(au, s[k], 'sub', `au-${k}-sub`, {author: true})); await L.quick(au); }
            o.editorialAddress = short(await L.open(au, s.R, 'rev', 'au-editorial'));
        });
        await L.closeAll();
        for (const who of ['a2', 'rv', 'rd']) { const a = await L.actor2(c, who); await sect(who, async (o) => { o.editorial = short(await L.open(a, s.R, 'rev', `${who}-editorial`)); o.my = short(await L.open(a, s.R, 'rev', `${who}-my`, {author: true})); }); await L.closeAll(); }
    });

    // ============================================================================================= adds
    if (on('adds')) await L.part('adds', async () => {
        const c = await L.context('a', PEOPLE, ON);
        for (const who of ['mg', 'admin', 'ed', 'pe', 'se', 'rc', 'ge']) {
            if (!c.u[who]) continue; const s = await L.sub(c, `R${who}`, {participants: team(c, ['se', 'rc', 'ge', 'fc']), reviewerSuggestions: four(c, who)}); const a = await L.actor2(c, who);
            await sect(`${who} row`, async (o) => {
                await L.open(a, s, 'rev', `${who}-1`); await a.page.getByRole('button', {name: 'Rowan Reviewer More Actions', exact: true}).click(); await a.page.getByRole('menuitem', {name: 'Add Reviewer', exact: true}).click();
                await L.win(a).locator('#regularReviewerForm').waitFor({timeout: T}); await L.letterReady(a); await idle(a.page); await sleep(900);
                o.sent = await L.submit2(a, `${who}-row`); o.now = (await L.read(a)).panel; const r = await L.open(a, s, 'rev', `${who}-2`); o.reloaded = r.panel; o.reviewers = await L.rows(a);
            });
            await sect(`${who} list`, async (o) => {
                await L.open(a, s, 'rev', `${who}-3`); o.window = (await L.openAdd2(a, `${who}-list`)).suggestions; o.select = await L.select(a, 'Noah Second', `${who}-list-selected`);
                o.sent = await L.submit2(a, `${who}-list`); const r = await L.open(a, s, 'rev', `${who}-4`); o.reloaded = r.panel; o.reviewers = await L.rows(a);
                const b = await L.entry(a, 'Submission', `${who}-5`); o.submissionStage = b.panel;
            });
            await L.closeAll();
        }
    });

    // ============================================================================================= draft
    if (on('draft')) await L.part('draft', async () => {
        const c = await L.context('d', PEOPLE, ON);
        const draft = (k, spec) => L.sub(c, k, {decisions: [], submitted: false, ...spec});
        const D = {}; for (const k of ['mg', 'ed', 'pe', 'admin']) D[k] = await draft(`D${k}`, {reviewerSuggestions: [S.rowan(c)]});
        D.se = await draft('Dse', {reviewerSuggestions: [S.rowan(c)]}); D.seeded = await draft('Dshared', {participants: team(c, ['rc', 'ge', 'fc']), reviewerSuggestions: [S.rowan(c)]});
        const DONE = await L.sub(c, 'DONE', {decisions: [], participants: team(c, ['se', 'fc']), reviewerSuggestions: [S.rowan(c)]});
        const {EditorialDashboardPage} = require(`${LINE}/shared/playwright/pages/EditorialDashboardPage.js`);
        /** Every view of the lists a role is offered: the drafts' rows with their buttons. */
        async function views(a, who) {
            const o = {}; const r = await a.page.goto(`/index.php/${c.J}/dashboard/editorial`); await idle(a.page); await sleep(700); o.landed = {status: r && r.status(), url: L.rel(a.page.url())};
            o.nav = (await a.page.getByRole('navigation', {name: 'Site Navigation'}).locator('a, button').filter({visible: true}).allInnerTexts().catch(() => [])).map((x) => flat(x, 60)).filter(Boolean); o.snap = (await snap(a, `${who}-dashboard`)).name; o.rows = {};
            for (const v of ['assigned-to-me', 'active', 'needs-editor', 'initial-review', 'incomplete-submissions']) {
                await a.page.goto('about:blank'); await a.page.goto(`/index.php/${c.J}/dashboard/editorial?currentViewId=${v}`); await idle(a.page); await sleep(600);
                const rows = await a.page.locator('main tbody tr').evaluateAll((e) => e.map((x) => ({t: x.innerText.replace(/\s+/g, ' ').trim(), b: [...x.querySelectorAll('button')].filter((y) => y.getClientRects().length).map((y) => (y.innerText || y.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim())}))).catch(() => []);
                o.rows[v] = {h1: flat(await a.page.locator('main h1').first().innerText({timeout: 1500}).catch(() => null), 80), rows: rows.map((x) => `${flat(x.t, 110)} [${x.b.join(', ')}]`)};
            }
            return o;
        }
        for (const who of ['mg', 'ed', 'pe', 'admin']) {
            const a = await L.actor2(c, who);
            await sect(who, async (o) => {
                o.views = await views(a, who); const dash = new EditorialDashboardPage(a.page, c.J); await dash.goto(); await dash.viewLink('All in submission stage').click(); await idle(a.page); await sleep(700);
                const row = a.page.locator('main tbody tr').filter({hasText: D[who].title}).first(); o.row = {n: await row.count(), text: flat(await row.innerText().catch(() => null), 160), buttons: (await row.getByRole('button').allInnerTexts()).map((x) => flat(x)), snap: (await snap(a, `${who}-view`)).name};
                const b = row.getByRole('button', {name: 'Complete submission', exact: true}); await kit.loc(a.page, 'dashboard: a draft\'s "Complete submission"', b); await b.click(); await a.page.locator('.pkpSteps').first().waitFor({timeout: T}); await idle(a.page); await sleep(500);
                o.opened = {url: L.rel(a.page.url()), rail: await L.rail(a), met: await L.walkTo(a, 'Reviewer Suggestions')}; await L.step(a).addButton().waitFor({timeout: T}); o.step = await L.addEditDelete(a, c, D[who].id, who);
                o.address = await L.landed(a, L.wizardPath(c, D[who].id), `${who}-address`); o.submitted = await L.landed(a, L.wizardPath(c, DONE.id), `${who}-submitted-address`);
            });
            await L.closeAll();
        }
        // the Section Editor put on the draft by the manager, on the draft's own workflow screen
        const mg = await L.actor2(c, 'mg');
        await sect('mg assigns se', async (o) => {
            const r = await L.open(mg, D.se, null, 'mg-draft-workflow'); o.workflow = r; const b = mg.page.locator('[data-cy="workflow-secondary-items"]').getByText('Assign', {exact: true}).first(); o.assignOffered = await b.count();
            if (o.assignOffered) {
                const {ParticipantsPanel} = require(`${LINE}/shared/playwright/pages/StageParticipantsPages.js`); const p = new ParticipantsPanel(mg.page, c.J); const w = await p.openAssign(); await w.chooseRole(isOMP ? 'Series editor' : 'Section editor'); await w.search(); o.people = await w.peopleNames(); await w.choosePerson(c.name.se); await snap(mg, 'assign-window'); await w.ok(); await sleep(1200); await idle(mg.page);
                o.after = (await L.read(mg)).secondary; o.participants = flat(await mg.page.locator('[data-cy="workflow-secondary-items"]').innerText().catch(() => null), 300);
            }
            o.db = L.db(`select u.username from stage_assignments sa join users u on u.user_id=sa.user_id where sa.submission_id=${D.se.id}`).split('\n');
        });
        await L.closeAll();
        for (const [who, d] of [['se', D.se], ['rc', D.seeded], ['ge', D.seeded]]) {
            if (!c.u[who]) continue; const a = await L.actor2(c, who);
            await sect(`${who} assigned`, async (o) => { o.views = await views(a, who); o.address = await L.landed(a, L.wizardPath(c, d.id), `${who}-address`); if (o.address.steps.length) { o.met = await L.landedStep(a, c, d.id); o.step = await L.addEditDelete(a, c, d.id, who); } if (who === 'se') o.submitted = await L.landed(a, L.wizardPath(c, DONE.id), 'se-submitted-address'); o.otherDraft = await L.landed(a, L.wizardPath(c, D.mg.id), `${who}-other-draft`); });
            await L.closeAll();
        }
        for (const who of ['su', 'gu', 'fc', 'fu', 'ce', 'a2', 'rv', 'rd']) {
            if (!c.u[who]) continue; const a = await L.actor2(c, who);
            await sect(`${who} refused`, async (o) => {
                if (['su', 'gu', 'fc', 'fu', 'ce'].includes(who)) o.views = await views(a, who); else o.dash = await L.landed(a, `/index.php/${c.J}/dashboard/editorial`, `${who}-editorial`);
                o.my = await L.landed(a, `/index.php/${c.J}/dashboard/mySubmissions`, `${who}-my`); if (who === 'rv') o.assignments = await L.landed(a, `/index.php/${c.J}/dashboard/reviewAssignments`, `${who}-assignments`);
                o.address = await L.landed(a, L.wizardPath(c, D.seeded.id), `${who}-address`); if (who === 'fc') o.workflow = short(await L.open(a, D.seeded, null, 'fc-draft-workflow'));
                if (who === 'fc') { await a.page.goto(`/index.php/${c.J}/dashboard/editorial`); await idle(a.page); await sleep(700); const b = a.page.locator('main tbody tr').filter({hasText: D.seeded.title}).getByRole('button', {name: 'Complete submission', exact: true}); await kit.loc(a.page, 'coordinator list: a draft\'s "Complete submission"', b); await b.click(); await sleep(1500); await idle(a.page); const z = await snap(a, 'fc-complete-pressed'); o.pressed = {url: L.rel(a.page.url()), text: flat(z.s.text.main, 260), snap: z.name}; }
            });
            await L.closeAll();
        }
        const au = await L.actor2(c, 'au');
        await sect('au', async (o) => { o.mine = await L.landed(au, `/index.php/${c.J}/dashboard/mySubmissions`, 'au-my'); await L.landedStep(au, c, D.mg.id); o.step = await L.addEditDelete(au, c, D.mg.id, 'au'); o.submitted = await L.landed(au, L.wizardPath(c, DONE.id), 'au-submitted-address'); });
    });

    // ============================================================================================= fc
    if (on('fc')) await L.part('fc', async () => {
        const c = await L.context('f', PEOPLE, ON); const p = {participants: team(c, ['se', 'fc'])}; const file = {files: [{file: 'article.pdf'}]};
        const s = {R: await L.sub(c, 'R', {...p, ...file, reviewerSuggestions: four(c, 'r')}), NONE: await L.sub(c, 'NONE', p), C: await L.sub(c, 'C', {...p, decisions: [...SEND, 'accept'], reviewRounds: [RR({reviewers: []})], reviewerSuggestions: four(c, 'c')})};
        if (isOMP) s.I = await L.sub(c, 'I', {...p, decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: []}], reviewerSuggestions: four(c, 'i')});
        const a = await L.actor2(c, 'fc');
        for (const k of ['R', 'NONE']) await sect(`entries ${k}`, async (o) => {
            o.landed = short(await L.open(a, s[k], null, `${k}-1`)); o.ok1 = short(await L.ok(a, `${k}-1-ok`)); o.submission = short(await L.entry(a, 'Submission', `${k}-2`)); o.ok2 = short(await L.ok(a, `${k}-2-ok`));
            o.round = short(await L.entry(a, 'Review Round 1', `${k}-3`)); o.ok3 = short(await L.ok(a, `${k}-3-ok`)); o.copyediting = short(await L.entry(a, 'Copyediting', `${k}-4`)); await L.quick(a); o.production = short(await L.entry(a, 'Production', `${k}-5`)); await L.quick(a);
            o.title = short(await L.entry(a, 'Title & Abstract', `${k}-6`)); o.titleOk = await L.quick(a); o.roundAgain = short(await L.entry(a, 'Review Round 1', `${k}-7`)); await L.quick(a);
        });
        await sect('dashboard View', async (o) => {
            await a.page.goto(`/index.php/${c.J}/dashboard/editorial`); await idle(a.page); await sleep(800); const row = a.page.locator('main tbody tr').filter({hasText: s.R.title}).first(); o.row = flat(await row.innerText().catch(() => null), 200); const t0 = Date.now();
            await row.getByRole('button', {name: /^View/}).first().click(); await L.settle(a); o.opened = short(await L.state(a, t0, 'view-pressed')); o.ok = short(await L.ok(a, 'view-ok')); await a.page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]').getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1200); o.closed = {url: L.rel(a.page.url()), dialogs: await a.page.locator('[role=dialog]:visible').count()};
        });
        await sect('window closed with nothing done', async (o) => { await L.open(a, s.R, 'rev', 'w-1'); await L.quick(a); o.window = await L.openAdd2(a, 'w-2'); o.left = await L.leave2(a, 'close', 'w-3'); o.ok = short(await L.ok(a, 'w-4')); o.again = (await L.openAdd2(a, 'w-5')).headings; o.left2 = await L.leave2(a, 'close', 'w-6'); });
        await sect('window closed by Cancel', async (o) => { await L.open(a, s.R, 'rev', 'x-1'); await L.quick(a); await L.openAdd2(a); await L.pick(a, 'Noah Second'); o.left = await L.leave2(a, 'cancel', 'x-2'); });
        await sect('a listed reviewer added', async (o) => { await L.open(a, s.R, 'rev', 'y-1'); await L.quick(a); await L.openAdd2(a); await L.pick(a, 'Rowan Reviewer'); o.sent = await L.submit2(a, 'y-2'); o.now = short(await L.state(a, Date.now(), 'y-3')); o.ok = short(await L.ok(a, 'y-4')); o.rows = await L.rows(a); });
        // the other windows of the stage: does their closing bring the dialog back?
        await sect('other windows', async (o) => {
            const via = async (name, press, label) => { try { await L.open(a, s.R, 'rev', `${label}-0`); await L.quick(a); const t0 = Date.now(); await press(); await sleep(1200); await idle(a.page); const opened = {dialogs: (await a.page.locator('[role=dialog]:visible h1, [role=dialog]:visible h2').allInnerTexts()).map((x) => flat(x, 60)).slice(-3), snap: (await snap(a, `${label}-1`)).name};
                const t1 = Date.now(); await a.page.locator('[role=dialog]:visible').last().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1500); await idle(a.page); o[name] = {opened, after: short(await L.state(a, t1, `${label}-2`)), asked: a.since(t0).dialogs}; } catch (e) { o[name] = {FAILED: flat(e.message, 260)}; } };
            const region = (cy) => a.page.locator(`[data-cy="${cy}"]`);
            await via('Upload/Select Files', () => a.page.getByRole('button', {name: 'Upload/Select Files', exact: true}).first().click(), 'z-files');
            await via('Edit of a reviewer', async () => { await region('reviewer-manager').locator('tbody tr').filter({hasText: 'Rowan'}).getByRole('button', {name: /More Actions/}).click(); await a.page.getByRole('menuitem', {name: 'Edit', exact: true}).click(); }, 'z-edit');
            await via('Add discussion', () => region('workflow-primary-items').getByText('Add discussion', {exact: true}).first().click(), 'z-disc');
            await via('Library', () => a.page.getByRole('button', {name: 'Library', exact: true}).first().click(), 'z-lib');
            await via('Notify', async () => { await a.page.getByRole('button', {name: 'Ava Author More Actions', exact: true}).click(); await a.page.getByRole('menuitem', {name: 'Notify', exact: true}).click(); }, 'z-notify');
        });
        await sect('Copyediting', async (o) => { o.landed = short(await L.open(a, s.C, null, 'c-1')); await L.quick(a); o.submission = short(await L.entry(a, 'Submission', 'c-2')); await L.quick(a); o.round = short(await L.entry(a, 'Review Round 1', 'c-3')); if (o.round.absent) { o.review = short(await L.entry(a, isOMP ? 'External Review' : 'Review', 'c-4')); await L.quick(a); o.round = short(await L.entry(a, 'Review Round 1', 'c-5')); } o.ok = short(await L.ok(a, 'c-6')); });
        if (isOMP) await sect('Internal Review', async (o) => { o.landed = short(await L.open(a, s.I, null, 'i-1')); await L.quick(a); o.window = await L.openAdd2(a, 'i-2'); o.left = await L.leave2(a, 'close', 'i-3'); o.submission = short(await L.entry(a, 'Submission', 'i-4')); await L.quick(a); o.back = short(await L.entry(a, 'Review Round 1', 'i-5')); });
        // the control: the Section Editor beside the coordinator
        const se = await L.actor2(c, 'se'); await sect('se control', async (o) => { o.R = short(await L.open(se, s.R, 'rev', 'se-1')); o.NONE = short(await L.open(se, s.NONE, 'rev', 'se-2')); });
    });

    // ============================================================================================= fcsel
    if (on('fcsel')) await L.part('fcsel', async () => {
        const c = await L.context('s', PEOPLE, ON); const s = await L.sub(c, 'R', {participants: team(c, ['se', 'fc']), reviewerSuggestions: four(c, 'r')}); const n0 = accounts(c);
        const a = await L.actor2(c, 'fc'); const start = async (l) => { await L.open(a, s, 'rev', l); await L.quick(a); return L.openAdd2(a, `${l}-window`); };
        await sect('list', async (o) => { o.window = await start('1'); });
        await sect('reviewer', async (o) => { o.select = await L.select(a, 'Rowan Reviewer', '2-selected'); o.sent = await L.submit2(a, '2'); o.error = (await L.read(a)).error; await L.quick(a); o.rows = await L.rows(a); o.reopened = await start('3'); });
        for (const [who, how] of [['Xavier Noaccount', 'cancel'], ['Xavier Noaccount', 'close'], ['Enid Reader', 'cancel'], ['Enid Reader', 'close']]) await sect(`${who} ${how}`, async (o) => {
            const l = `${who.split(' ')[0].toLowerCase()}-${how}`; await start(l); o.select = await L.select(a, who, `${l}-form`);
            if (who.startsWith('Xavier')) { await L.win(a).locator('input[name="username"]').fill(`x${c.J}`.slice(0, 30)); }
            o.sent = await L.submit2(a, l, {expectFail: true}); o.kept = (await L.form(a)).controls.filter((x) => /username|userId_input|givenName|email/.test(x.name || '')).map((x) => `${x.name}=${x.value}`);
            o.left = await L.leave2(a, how, `${l}-left`); o.ok = await L.quick(a); o.under = await L.windowRead(a, `${l}-under`).catch((e) => flat(e.message, 200)); o.outer = await L.leave2(a, 'close', `${l}-outer`); await L.quick(a); o.rows = await L.rows(a); o.accounts = [n0, accounts(c)];
        });
        await sect('left unsent', async (o) => { await start('u'); await L.select(a, 'Xavier Noaccount', 'u-form'); o.left = await L.leave2(a, 'cancel', 'u-left'); });
        await L.closeAll();
        const mg = await L.actor2(c, 'mg'); await sect('mg control', async (o) => { const r = await L.open(mg, s, 'rev', 'm-1'); o.panel = r.panel; o.window = await L.openAdd2(mg, 'm-2'); o.select = await L.select(mg, 'Xavier Noaccount', 'm-3'); await L.win(mg).locator('input[name="username"]').fill(`m${c.J}`.slice(0, 30)); o.sent = await L.submit2(mg, 'm-4'); o.after = await L.windowRead(mg, 'm-5').catch((e) => flat(e.message, 200)); const r2 = await L.open(mg, s, 'rev', 'm-6'); o.rows = await L.rows(mg); o.panelAfter = r2.panel; o.accounts = [n0, accounts(c)]; });
    });

    // ============================================================================================= setting
    if (on('setting')) await L.part('setting', async () => {
        const c = await L.context('t', PEOPLE); const p = {participants: team(c, ['se', 'fc'])}; const mg = await L.actor2(c, 'mg'); let s = {};
        const d = await L.sub(c, 'DRAFT', {decisions: [], submitted: false, files: [{file: 'article.pdf'}]}); const bare = await L.sub(c, 'BARE', p);
        async function eyes(o, l) {
            const au = await L.actor2(c, 'au'); o.draft = await L.landed(au, L.wizardPath(c, d.id), `${l}-draft`); o.headings = await L.walkTo(au, 'Review');
            o.reviewStep = {headings: (await au.page.locator('main h2, main h3').filter({visible: true}).allInnerTexts()).map((x) => flat(x, 60)), block: await L.step(au).reviewBlock().count() ? flat(await L.step(au).reviewBlock().first().innerText(), 300) : null, snap: (await snap(au, `${l}-review-step`)).name};
            if (o.draft.steps.some((x) => /Reviewer Suggestions/.test(x))) { await L.landedStep(au, c, d.id); o.stepEntries = await L.entries(au); }
            await au.close();
            for (const who of ['mg2', 'se', 'fc']) { const a = await L.actor2(c, who === 'mg2' ? 'mg' : who); const e = {}; for (const [k, x] of Object.entries(s)) { e[`${k}_sub`] = short(await L.open(a, x, 'sub', `${l}-${who}-${k}-sub`)); await L.quick(a); if (x.rounds.length) { e[`${k}_rev`] = short(await L.open(a, x, 'rev', `${l}-${who}-${k}-rev`)); await L.quick(a); } }
                const x = s.R || bare; await L.open(a, x, 'rev', `${l}-${who}-w0`); await L.quick(a); e.window = await L.openAdd2(a, `${l}-${who}-window`); o[who] = e; await a.close(); }
        }
        await sect('off, new', async (o) => { await L.openSetup(mg, c.J); o.form = await L.formValues(mg); o.snap = (await snap(mg, 'off1-setup')).name; const box = L.setup(mg).locator('input[name="reviewerSuggestionEnabled"]'); await kit.loc(mg.page, 'Review › "Setup": the box', box); o.group = flat(await box.locator('xpath=ancestor::fieldset[1]').innerText().catch(() => null), 400); await eyes(o, 'off1'); });
        await sect('changed and left', async (o) => { await L.openSetup(mg, c.J); await L.setup(mg).locator('input[name="reviewerSuggestionEnabled"]').check(); await L.press(mg, 'library').catch(async () => { await mg.page.locator('main [role=tab]').first().click(); await sleep(800); }); o.tabs = await L.tabs(mg); o.dialogs = await mg.page.locator('[role=dialog]:visible').count(); o.asked = await L.reopenSetup(mg); o.reloaded = (await L.formValues(mg)).ticked; });
        await sect('on', async (o) => {
            o.set = await L.set(mg, c.J, {suggest: true}, 'on1-setup'); const au = await L.actor2(c, 'au'); await L.landedStep(au, c, d.id); o.empty = await L.entries(au);
            o.added = [await L.add(au, {givenName: 'Kay', familyName: 'Suggested', email: `kay.${c.J}@mail.test`, affiliation: 'Kay U', reason: 'Knows the matter.'}), await L.add(au, {givenName: 'Lee', familyName: 'Second', email: `lee.${c.J}@mail.test`, affiliation: 'Lee U', reason: 'Knows the corpus.'})]; o.entries = await L.entries(au);
            s = {S: await L.sub(c, 'S', {...p, decisions: [], reviewerSuggestions: four(c, 's')}), R: await L.sub(c, 'R', {...p, reviewerSuggestions: four(c, 'r')})}; await eyes(o, 'on1');
        });
        await sect('off again', async (o) => { o.set = await L.set(mg, c.J, {suggest: false}, 'off2-setup'); await eyes(o, 'off2'); });
        await sect('on again', async (o) => { o.set = await L.set(mg, c.J, {suggest: true}, 'on2-setup'); await eyes(o, 'on2'); });
        await sect('submitted', async (o) => {
            const au = await L.actor2(c, 'au'); await au.page.goto(L.wizardPath(c, d.id)); await idle(au.page); await sleep(700); o.met = await L.walkTo(au, 'Review'); await sleep(1500); await idle(au.page); o.review = (await snap(au, 'sub-1')).name;
            await au.page.locator('.submissionWizard__footer').getByRole('button', {name: 'Submit', exact: true}).click(); await sleep(700); const q = au.page.locator('[role=dialog]:visible').last(); o.question = flat(await q.innerText(), 260); await q.getByRole('button', {name: 'Submit', exact: true}).click(); await au.page.getByText('Submission complete').first().waitFor({timeout: T}).catch(() => {}); await idle(au.page); const z = await snap(au, 'sub-2'); o.done = {url: L.rel(au.page.url()), text: flat(z.s.text.main, 500), snap: z.name};
            const x = {id: d.id, rounds: [], ctx: c.J}; o.author = short(await L.open(au, x, null, 'sub-3-author', {author: true})); o.address = await L.landed(au, L.wizardPath(c, d.id), 'sub-4-address'); o.manager = short(await L.open(mg, x, 'sub', 'sub-5-manager'));
        });
    });

    // ============================================================================================= newctx
    if (on('newctx')) await L.part('newctx', async () => {
        const path = kit.tag('u31vk1n'); const a = await L.actor('admin'); const {page} = a;
        await sect('created on screen', async (o) => {
            await page.goto('/index.php/index/en/admin/contexts'); await idle(page); await sleep(800); await page.getByRole('link', {name: isOJS ? 'Create Journal' : 'Create Press', exact: true}).click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(600);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); const fill = (n, v) => f.locator(`[id^="context-${n}-control"]`).first().fill(v);
            await fill('name', `K1 n ${path}`); await fill('acronym', 'KN'); await fill('urlPath', path); await fill('contactName', 'Cora Create'); await fill('contactEmail', `${path}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: 60000}).catch(() => null); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; o.save = r && r.status(); await sleep(2500); await idle(page);
            await L.openSetup(a, path); o.form = await L.formValues(a); o.snap = (await snap(a, 'new-setup')).name;
            o.adminRoles = L.db(`select g.role_id from user_user_groups uug join user_groups g on g.user_group_id=uug.user_group_id join users u on u.user_id=uug.user_id where u.username='admin' and g.context_id=(select ${app.contextTables.id} from ${app.contextTables.table} where path='${path}')`).split('\n');
            o.on = await L.set(a, path, {suggest: true}, 'new-on'); const c = {J: path, u: {au: 'author.alex', admin: 'admin'}};
            const s = await L.sub(c, 'S', {decisions: [], reviewerSuggestions: [S.xavier(c)]}); const r2 = await L.sub(c, 'R', {reviewerSuggestions: [S.xavier(c, 'r')]}); o.S = short(await L.open(a, s, 'sub', 'new-S')); o.R = short(await L.open(a, r2, 'rev', 'new-R')); o.window = (await L.openAdd2(a, 'new-window')).suggestions;
        });
        await L.closeAll(); const mm = await L.actor('manager.maya', 'publicknowledge'); await sect('seeded journal, read-only', async (o) => { await L.openSetup(mm, 'publicknowledge'); o.form = await L.formValues(mm); o.snap = (await snap(mm, 'pk-setup')).name; });
    });

    // ============================================================================================= fcint
    if (on('fcint') && isOMP) await L.part('fcint', async () => {
        const c = await L.context('i', PEOPLE, ON); const s = await L.sub(c, 'I', {participants: team(c, ['se', 'fc']), decisions: ['sendInternalReview'], reviewRounds: [{stage: 'internal', reviewers: []}], reviewerSuggestions: four(c, 'i')}); const a = await L.actor2(c, 'fc');
        await sect('second window left', async (o) => { o.landed = short(await L.open(a, s, 'rev', 'int-1')); o.window = (await L.openAdd2(a, 'int-2')).suggestions; o.form = await L.select(a, 'Xavier Noaccount', 'int-3'); o.left = await L.leave2(a, 'cancel', 'int-4'); await L.quick(a); o.outer = await L.leave2(a, 'close', 'int-5'); });
        await sect('a listed reviewer added', async (o) => { await L.open(a, s, 'rev', 'int-6'); await L.quick(a); await L.openAdd2(a); await L.pick(a, 'Rowan Reviewer'); o.sent = await L.submit2(a, 'int-7'); o.now = short(await L.state(a, Date.now(), 'int-8')); o.rows = await L.rows(a); });
    });

    // ============================================================================================= adm
    if (on('adm')) await L.part('adm', async () => {
        for (const [k, role] of [['reader', 'reader'], ['section', 'sectionEditor']]) {
            const c = await L.context(`a${k[0]}`, {au: PEOPLE.au, rv: PEOPLE.rv, r2: PEOPLE.r2, rd: PEOPLE.rd}, {...ON, admin: [role]}); const mine = k === 'section' ? [{username: 'admin', role}] : [];
            const s = {R: await L.sub(c, 'R', {reviewerSuggestions: four(c, 'r')}), D: await L.sub(c, 'D', {decisions: [], submitted: false, reviewerSuggestions: [S.rowan(c)]})};
            if (k === 'section') { s.RA = await L.sub(c, 'RA', {participants: mine, reviewerSuggestions: four(c, 'ra')}); s.DA = await L.sub(c, 'DA', {decisions: [], submitted: false, participants: mine, reviewerSuggestions: [S.rowan(c)]}); }
            const groups = `(select user_group_id from user_groups where role_id=16 and context_id=${Number(c.id)})`; const uid = `(select user_id from users where username='admin')`;
            await sect(`${k}, manager still`, async (o) => { const a = await L.actor2(c, 'admin'); o.R = short(await L.open(a, s.R, 'rev', `${k}-0-R`)); o.D = await L.landed(a, L.wizardPath(c, s.D.id), `${k}-0-D`); });
            await L.closeAll(); L.db(`update user_user_groups set date_end = now() - interval '1 day' where user_id=${uid} and user_group_id in ${groups}`);
            await sect(`${k} left`, async (o) => {
                o.roles = L.db(`select g.role_id || ' end=' || coalesce(uug.date_end::text, 'open') from user_user_groups uug join user_groups g using (user_group_id) where uug.user_id=${uid} and g.context_id=${Number(c.id)}`).split('\n');
                const a = await L.actor2(c, 'admin'); o.list = await L.landed(a, `/index.php/${c.J}/dashboard/editorial`, `${k}-1-list`); o.rows = (await a.page.locator('main tbody tr').allInnerTexts().catch(() => [])).map((x) => flat(x, 120)); await L.quick(a);
                for (const n of Object.keys(s)) {
                    if (n[0] === 'R') { const r = await L.open(a, s[n], 'rev', `${k}-${n}-rev`); o[`${n}_rev`] = {...short(r), headerOnly: r.workflow !== false && !r.stage}; o[`${n}_errorClosed`] = await L.quick(a); const b = await L.open(a, s[n], 'sub', `${k}-${n}-sub`); o[`${n}_sub`] = short(b); await L.quick(a);
                        await L.open(a, s[n], 'rev', `${k}-${n}-rev2`); await L.quick(a); o[`${n}_window`] = (await a.page.locator('[data-cy="reviewer-manager"]').getByRole('button', {name: 'Add Reviewer', exact: true}).count()) ? (await L.openAdd2(a, `${k}-${n}-window`)).suggestions : 'no "Add Reviewer"'; }
                    else { o[n] = await L.landed(a, L.wizardPath(c, s[n].id), `${k}-${n}-address`); if (o[n].steps.length) { await L.landedStep(a, c, s[n].id); o[`${n}_step`] = await L.addEditDelete(a, c, s[n].id, 'admin'); } }
                }
                o.console = a.since(0).console ? a.since(0).console.map((x) => flat(x.text || x.message || JSON.stringify(x), 200)).slice(0, 12) : undefined;
            });
            await L.closeAll();
        }
    });

    // ============================================================================================= roles
    if (on('roles')) await L.part('roles', async () => {
        const c = await L.context('r', {mg: PEOPLE.mg}); const a = await L.actor2(c, 'mg'); const {RolesTab} = require(`${LINE}/shared/playwright/pages/RolesConfigurationPages.js`);
        await sect('list', async (o) => { const R = new RolesTab(a.page, c.J, {stages: isOMP ? ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'] : ['Submission', 'Review', 'Copyediting', 'Production']}); await R.goto(); o.columns = await R.columns(); o.paging = await R.pagingLine(); o.rows = {}; for (const n of await R.rowNames()) o.rows[n] = `${flat(await R.level(n).first().innerText().catch(() => null))}: ${Object.entries(await R.boxStates(n)).map(([k, b]) => `${k}${b && b.checked ? ' x' : ' -'}`).join(', ')}`; o.snap = (await snap(a, 'list')).name; });
    });

    // ============================================================================================= ops
    if (on('ops')) await L.part('ops', async () => {
        const c = await L.context('p', {mg: ['Mira', 'Manager', ['manager']], se: ['Sid', 'Moderator', ['sectionEditor']], au: ['Ava', 'Author', ['author']]}, {sections: [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}]});
        const q = {participants: team(c, ['se'])}; const s = {S: await L.sub(c, 'S', {decisions: [], ...q}), PU: await L.sub(c, 'PU', {decisions: [], published: true, ...q})}; const d = await L.sub(c, 'D', {decisions: [], submitted: false});
        const settings = async (a, ctx, l) => {
            const o = {}; await L.goWf(a, ctx); o.tabs = await L.tabs(a); o.boxes = await a.page.locator('input[name="reviewerSuggestionEnabled"]').count(); o.snap = (await snap(a, `${l}-workflow`)).name; o.text = /suggest(ed)? reviewer|reviewer suggestion|potential reviewer/i.test(await a.page.evaluate(() => document.body.textContent)); o.sideTabs = {};
            for (const top of o.tabs.ids.top) { await L.press(a, top); const t = await L.tabs(a); for (const id of t.ids.side) { await L.press(a, id); o.sideTabs[`${top}/${id}`] = (await a.page.locator(`[id="${id}"] label, [id="${id}"] legend`).filter({visible: true}).allInnerTexts()).map((x) => flat(x, 50)); if (/uidance/.test(id)) o.guidance = (await snap(a, `${l}-guidance`)).name; } }
            await L.goWf(a, ctx, '#review'); o.typedReview = await L.tabs(a); await L.goWf(a, ctx, '#review/reviewSetup'); o.typedSetup = await L.tabs(a); return o;
        };
        const mg = await L.actor2(c, 'mg'); await sect('settings, scratch', async (o) => Object.assign(o, await settings(mg, c.J, 'scratch')));
        const ad = await L.actor('admin'); await sect('settings, admin', async (o) => Object.assign(o, await settings(ad, c.J, 'admin')));
        const mm = await L.actor('manager.maya', 'publicknowledge'); await sect('settings, seeded server', async (o) => Object.assign(o, await settings(mm, 'publicknowledge', 'pk')));
        await sect('settings, created on screen', async (o) => {
            const {page} = ad; const path = kit.tag('u31vk1n'); await page.goto('/index.php/index/en/admin/contexts'); await idle(page); await sleep(800); await page.getByRole('link', {name: 'Create Server', exact: true}).click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(600);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); const fill = (n, v) => f.locator(`[id^="context-${n}-control"]`).first().fill(v);
            await fill('name', `K1 n ${path}`); await fill('acronym', 'KN'); await fill('urlPath', path); await fill('contactName', 'Cora Create'); await fill('contactEmail', `${path}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: 60000}).catch(() => null); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; o.save = r && r.status(); await sleep(2500); await idle(page); Object.assign(o, await settings(ad, path, 'new'));
        });
        const se = await L.actor2(c, 'se'), au = await L.actor2(c, 'au');
        for (const [n, a] of [['au', au], ['mg', mg]]) await sect(`wizard ${n}`, async (o) => { o.landed = await L.landed(a, L.wizardPath(c, d.id), `${n}-wizard`); o.met = await L.walkTo(a, 'Review'); await sleep(1000); await idle(a.page); o.headings = (await a.page.locator('main h2, main h3').filter({visible: true}).allInnerTexts()).map((x) => flat(x, 60)); o.snap = (await snap(a, `${n}-review-step`)).name; });
        for (const [n, a] of [['mg', mg], ['se', se], ['admin', ad], ['au', au]]) await sect(`workflow ${n}`, async (o) => {
            for (const k of ['S', 'PU']) { const r = await L.open(a, s[k], null, `${n}-${k}`, {author: n === 'au'}); o[k] = {...short(r), primary: r.primary, secondary: r.secondary, menu: r.menu}; if (await L.quick(a)) o[k].okd = true; const e = await L.entry(a, 'Production', `${n}-${k}-production`); o[`${k}_production`] = {...short(e), primary: e.primary, secondary: e.secondary}; await L.quick(a); const b = await L.open(a, s[k], 'sub', `${n}-${k}-typed`, {author: n === 'au'}); o[`${k}_typedSubmissionStage`] = {...short(b), secondary: b.secondary}; await L.quick(a); }
        });
    });
});
