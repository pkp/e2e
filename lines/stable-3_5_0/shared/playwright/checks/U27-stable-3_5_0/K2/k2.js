// U27 "Reviewer assignment & management" on stable-3_5_0: claim check chunk K2, the Add Reviewer window (list,
// search, filters, locks, the three add modes). Spec: lines/stable-3_5_0/docs/specs/U27-reviewer-assignment-and-management.md:
// Actors rows "Add a reviewer" and "Create New Reviewer / Enroll Existing User"; Fields "Add Reviewer window", "Create New
// Reviewer mode", "Enroll Existing User mode", "Closing the enroll form" (without the due-date row, chunk K3); Rules 5 to 8, 10,
// 11 at add time; Side effects "Adding a reviewer", "Creating", "Enrolling", "Adding a suggested reviewer"; Settings "Default
// review type", "Review forms", "Reviewer suggestions enabled"; register A5, A14, A18, A19, A28, A36, A50, A51, OMP2; v3, v9.
//
// Run (the version's fleets up: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U27-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U27-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 [PARTS=list,page] \
//       bin/app-lock.sh shared <app> -- node bin/probe.js <ojs|omp|ops> \
//       lines/stable-3_5_0/shared/playwright/checks/U27-stable-3_5_0/K2/k2.js
//   then PROBE_RUN=s2 (an independent run: every part seeds its own scratch journal or press; nothing on publicknowledge).
//
// PARTS (comma list, default all; about one to five minutes each per app). Needs Mailpit. No other script or file is read.
//   list      Rules 5, 6, 7, the author list, A28, A36, ORCID off (v9), by role: ed, mg, se, ge {OJS}, admin, fc (A51)
//   dim       Rule 7's "dimmed": the colors of an entry on the round, declined, cancelled and free, side by side
//   hours     A36: reviewers assigned 5, 30, 47 and 49 hours ago (run it in the first hours of a UTC day, when 47 hours is two calendar days)
//   orcid     v9's other end: the same iDs with ORCID on, and the Reviewers table's row
//   page      Rule 5's page bar: 30 reviewers and 31, ed and fc
//   form      Fields "Add Reviewer window", v3, the ways out, "Change", Rule 11, A18, A19, Side effects "Adding a reviewer"
//   settings  Rule 10 and Settings: default review type (three ends), review forms, the section's form {OJS}, one-click access
//   create    Fields "Create New Reviewer mode", Side effects "Creating a new reviewer"
//   groups    two reviewer roles and the masthead settings: the role select and the "masthead" box in both modes
//   masthead  Side effects "its masthead list": the public masthead page after a reviewer is created and one enrolled, by setting
//   enroll    Fields "Enroll Existing User mode", "Closing the enroll form", A14, A50
//   rounds    Rule 8 (list, button, letter and email per add mode on Round 2), a past round's add (ed, fc)
//   templates A5, A19's other end: alternate templates of both request emails, by role and mode
//   suggest   Side effects "Adding a suggested reviewer", Settings "Reviewer suggestions enabled"
//   made      a journal or press made on "Create Journal" / "Create Press": chooser, masthead box, empty list
//   int       {OMP} the Internal Review stage: OMP1, OMP2, the three modes there
//   poolpage  {OMP} the list's pages with both stages' reviewers interleaved, 20 + 20 and 32 + 32, walked forward and back on both stages
//   ops       {OPS} the control: a preprint's workflow has no "Reviewers" panel and no "Add Reviewer"
//
// Outputs in .reports/<feature>/<agent>/: <part>-facts-<run>-<app>.json (every read, keyed by step), <part>-NNN-<label>-<run>-<app>.json
// and .png (screen() of each screen), the kit's run record. No assertions. Helpers: ./lib.js.
const {forEachApp, loc, note} = require('../../../probe');
const makeLib = require('./lib');

const ALL = ['list', 'dim', 'hours', 'orcid', 'page', 'form', 'settings', 'create', 'groups', 'masthead', 'enroll', 'rounds', 'templates', 'suggest', 'made', 'int', 'poolpage', 'ops'];
const PARTS = process.env.PARTS && process.env.PARTS !== 'all' ? process.env.PARTS.split(',') : ALL;

forEachApp(async (app) => {
    const L = makeLib(app);
    const {isOMP, A, T, SEND, RR, PDF, state, db, fact, sect, part, actor, snap, context, submission, mail, openWf, heading, rows, rowsReloaded, win, isOpen, lp, openAdd, entries, entry, names, expand,
        emptyText, listNet, type, pick, form, submit, errors, leave, typeDate, day, mails, brief, tasksOf, activityLog, sleep, flat, idle, log, LINE} = L;
    const on = (p) => PARTS.includes(p) && (A === 'ops' ? p === 'ops' : p !== 'ops' && (!['int', 'poolpage'].includes(p) || isOMP));
    const page_ = (f) => require(`${LINE}/shared/playwright/pages/${f}`);
    const STAFF = {mg: ['Mona', 'Manager', ['manager']], ed: ['Edda', 'Editorly', ['editor']], se: ['Sena', 'Sectionly', ['sectionEditor']], fc: ['Fern', 'Fundly', ['funding']],
        ...(isOMP ? {} : {ge: ['Gina', 'Guestly', ['guestEditor']]}), au: ['Avery', 'Authorly', ['author'], {affiliation: 'Harbour University'}]};
    const PART = (c) => [{username: c.u.ed, role: 'editor'}, {username: c.u.se, role: 'sectionEditor'}, {username: c.u.fc, role: 'funding'}, ...(isOMP ? [] : [{username: c.u.ge, role: 'guestEditor'}])];
    const rev = (g, f, more) => [g, f, ['externalReviewer'], more];
    const file = (f = PDF) => ({file: f});
    const grants = (sid, uname) => db(`select count(*) from review_files rf join review_assignments ra on ra.review_id=rf.review_id join users u on u.user_id=ra.reviewer_id where ra.submission_id=${sid} and u.username='${uname}'`);
    const assignment = (sid, uname) => db(`select ra.round, ra.stage_id, ra.review_method, ra.review_form_id, ra.date_due::date, ra.date_response_due::date from review_assignments ra join users u on u.user_id=ra.reviewer_id where ra.submission_id=${sid} and u.username='${uname}'`);
    const link = (a, re) => win(a).locator('a:visible').filter({hasText: re}).first();
    async function mode(a, which) {
        await link(a, which === 'create' ? /Create New Reviewer/ : /Enroll Existing User/).click();
        await a.page.locator(which === 'create' ? 'form#createReviewerForm' : 'form#enrollExistingReviewerForm').last().waitFor({timeout: T});
        await L.letterReady(a); await idle(a.page); await sleep(900);
    }

    // ========================================================================================= list
    if (on('list')) await part('list', async () => {
        const c = await context('l', {...STAFF,
            rNew: rev('Nadia', 'Never'), rOrc: rev('Olga', 'Orcid', {affiliation: 'harbour UNIVERSITY', orcid: 'https://orcid.org/0000-0002-1825-0097', orcidIsVerified: false}),
            rVer: rev('Vera', 'Verified', {affiliation: 'Other Institute', orcid: 'https://orcid.org/0000-0001-5109-3700', orcidIsVerified: true}),
            rTod: rev('Tom', 'Today'), rOne: rev('Owen', 'Oneday'), rTwo: rev('Tara', 'Twoday'), rOld: rev('Oscar', 'Oldtimer'), rDec: rev('Dora', 'Declined'), rBusy: rev('Bea', 'Busy'), rRate: rev('Rita', 'Rated'),
            rHere: rev('Hana', 'Here'), rHereDec: rev('Hugo', 'Heredeclined'),
            rEdi: ['Edgar', 'Editorrev', ['editor', 'externalReviewer'], {affiliation: 'Harbour University'}], rSe: ['Sela', 'Sectionrev', ['sectionEditor', 'externalReviewer']], rFc: ['Filip', 'Fundrev', ['funding', 'externalReviewer']], rSeFree: ['Sami', 'Sectionfree', ['sectionEditor', 'externalReviewer']],
            rAu: ['Abel', 'Authorrev', ['author', 'externalReviewer']], rAuFree: ['Aida', 'Authorfree', ['author', 'externalReviewer']]}, {admin: ['externalReviewer']});
        const s0 = await submission(c, 'x', {reviewRounds: [RR({reviewers: [{username: c.u.rTod}, {username: c.u.rBusy, status: 'accepted'}, {username: c.u.rDec, status: 'declined'},
            {username: c.u.rOne, status: 'completed', dateCompleted: day(-1)}, {username: c.u.rTwo, status: 'completed', dateCompleted: day(-2)}, {username: c.u.rOld, status: 'completed', dateCompleted: day(-40)}, {username: c.u.rRate, status: 'completed'}]})]});
        await submission(c, 'y', {reviewRounds: [RR({reviewers: [{username: c.u.rBusy}]})]});
        const s = await submission(c, 's', {participants: [...PART(c), {username: c.u.rSe, role: 'sectionEditor'}, {username: c.u.rAu, role: 'author'}, {username: c.u.rFc, role: 'funding'}], reviewRounds: [RR({reviewers: [{username: c.u.rHere}, {username: c.u.rHereDec, status: 'declined'}]})]});
        // States no seed key gives, stored as their screens store them: a rating, an accepted date, Editorial Notes, a biography.
        db(`update review_assignments set quality=4, date_rated=now() where submission_id=${s0.id} and reviewer_id=(select user_id from users where username='${c.u.rRate}')`);
        db(`update users set gossip='<p>Prompt and thorough.</p>' where username='${c.u.rOrc}'`);
        db(`insert into user_settings (user_id, locale, setting_name, setting_value) select user_id, 'en', 'biography', '<p>Olga studies tides.</p>' from users where username='${c.u.rOrc}'`);
        await sect('interests', async (o) => {
            const a = await actor(c.u.rOrc, c.J);
            const {ProfilePage} = page_('ProfilePage.js'); const p = new ProfilePage(a.page, c.J);
            await p.goto('roles'); const box = p.interestsInput();
            for (const w of ['tides', 'estuaries']) { await box.click(); await box.pressSequentially(w, {delay: 20}); await box.press('Enter'); await sleep(500); }
            o.chips = await p.interestChips().allInnerTexts();
            const w = a.page.waitForResponse((r) => /save-roles/.test(r.url()), {timeout: T}); await a.page.locator('#profileTabs form:visible').getByRole('button', {name: 'Save', exact: true}).click(); o.status = (await w).status();
            await idle(a.page); await a.close();
        });
        const ed = await actor(c.u.ed, c.J);
        await sect('authors', async (o) => {
            // Rule 6: the submission's authors above the list, at one, four, five and six names
            const read = async (label) => {
                await openWf(ed, s); await openAdd(ed);
                const box = win(ed).locator('.pkpAdvancedSearchReviewerContainer');
                const r = {lines: (await box.innerText()).split('\n').map((x) => flat(x)).filter(Boolean), bold: await box.locator('strong').allInnerTexts(), toggles: await box.locator('.show_authors_action').evaluateAll((e) => e.map((x) => ({text: x.innerText.trim(), tag: x.tagName, tabindex: x.getAttribute('tabindex'), role: x.getAttribute('role')})))};
                const t = box.locator('.show_authors_action');
                if (await t.count()) {
                    await t.click(); await sleep(300); r.opened = {lines: (await box.innerText()).split('\n').map((x) => flat(x)).filter(Boolean), bold: await box.locator('strong').allInnerTexts()};
                    await snap(ed, `authors-${label}-all`); await t.click(); await sleep(300); r.folded = (await box.innerText()).split('\n').map((x) => flat(x)).filter(Boolean);
                }
                r.snap = (await snap(ed, `authors-${label}`)).name; return r;
            };
            o.one = await read('one');
            const {WorkflowPage} = page_('WorkflowPage.js'); const CP = require(`${LINE}/apps/${A}/playwright/pages/ContributorPages.js`); const ContributorsPanel = CP.ContributorsPanel || CP.ContributorsScreen;
            const add = async (people) => {
                await ed.page.goto(`/index.php/${c.J}/user/profile`); const w = new WorkflowPage(ed.page, c.J, isOMP ? {labels: {reviewStage: 'External Review'}} : {}); await w.gotoEditorial(s.id); await w.selectPage('Contributors');
                const p = new ContributorsPanel(ed.page);
                for (const [g, f] of people) {
                    const d = await p.openAdd(); await (p.fillPerson || p.fillPersonFields).call(p, d, {given: g, family: f, email: `${c.J}${g.toLowerCase()}@mail.test`, country: 'Canada'});
                    await d.getByRole('radio', {name: 'Author', exact: true}).check(); await p.savePanel(d); await idle(ed.page); await sleep(1200);
                }
            };
            await add([['Bruno', 'Second'], ['Carla', 'Third'], ['Dario', 'Fourth']]); o.four = await read('four');
            await add([['Elena', 'Fifth']]); o.five = await read('five');
            await add([['Felix', 'Sixth']]); o.six = await read('six');
        });
        await sect('list', async (o) => {
            await openWf(ed, s); o.heading = await heading(ed); o.table = await rows(ed); o.tableOrcid = await ed.page.locator('[data-cy="reviewer-manager"]').innerText().then((x) => /orcid/i.test(x));
            await openAdd(ed); const sn = await snap(ed, 'list-opening'); o.snap = sn.name; o.dialogTitle = await win(ed).locator('h1, h2').first().innerText().catch(() => null);
            await loc(ed.page, 'Add Reviewer: an entry of "Locate a Reviewer"', entry(ed, c.name.rNew));
            o.entries = await entries(ed); o.links = (await form(ed)).controls.filter((x) => x.tag === 'a').map((x) => x.text);
            o.requestFormHidden = !(await win(ed).locator('#regularReviewerForm').isVisible()); o.submitVisible = await win(ed).getByRole('button', {name: 'Add Reviewer', exact: true}).isVisible();
            o.footers = await win(ed).locator('a:visible, button:visible').allInnerTexts().then((x) => x.map((y) => flat(y)).filter(Boolean).slice(-6));
        });
        await sect('expanded', async (o) => {
            for (const k of ['rNew', 'rOrc', 'rVer', 'rTod', 'rOne', 'rTwo', 'rOld', 'rDec', 'rBusy', 'rRate', 'rHere', 'rEdi']) o[k] = await expand(ed, c.name[k]);
            o.snap = (await snap(ed, 'list-expanded')).name;
            await entry(ed, c.name.rNew).getByRole('button', {name: /details about/}).click(); await sleep(300); o.foldedAgain = !(await entry(ed, c.name.rNew).locator('.listPanel__itemExpanded').count());
        });
        await sect('unlock', async (o) => {
            const e = async (k) => (await entries(ed)).find((x) => x.title.includes(c.name[k]));
            o.before = await e('rEdi'); await entry(ed, c.name.rEdi).getByRole('button', {name: 'Unlock', exact: true}).click(); await sleep(400); o.after = await e('rEdi'); o.otherStillLocked = await e('rSe'); o.snap = (await snap(ed, 'unlocked')).name;
            await pick(ed, c.name.rEdi); const f = await form(ed); o.formSelected = f.selected; o.formShown = await win(ed).locator('#regularReviewerForm').isVisible();
            await link(ed, /^\s*Change\s*$/).click(); await lp(ed).locator('input.pkpSearch__input').waitFor({timeout: T}); await idle(ed.page); await sleep(600);
            o.afterChange = await e('rEdi'); o.snap2 = (await snap(ed, 'after-change')).name;
        });
        await sect('search', async (o) => {
            o.typed = await type(ed, 'Never'); o.enter = await type(ed, 'Never', {enter: true}); o.upper = await type(ed, 'NADIA'); o.full = await type(ed, 'Nadia Never'); o.part = await type(ed, 'Nad');
            o.byEmail = await type(ed, mail(c.u.rNew)); o.byInterest = await type(ed, 'estuaries'); o.byAffiliation = await type(ed, 'Harbour'); o.nobody = await type(ed, 'Zqxwvu'); o.snap = (await snap(ed, 'search-nobody')).name;
            const clear = lp(ed).getByRole('button', {name: 'Clear search phrase', exact: true}); o.clearOffered = await clear.isVisible(); const t0 = Date.now(); await clear.click(); await sleep(1200); await idle(ed.page);
            o.cleared = {names: await names(ed), box: await lp(ed).locator('input.pkpSearch__input').inputValue(), requests: listNet(ed.since(t0))};
        });
        const FILTERS = ['Rated at least', 'Reviews completed', 'Days since last review assigned', 'Active reviews currently assigned', 'Average days to complete review'];
        const filterBox = (a, t) => lp(a).locator('.pkpFilter--slider').filter({hasText: t}).first();
        const filterRead = (a, t) => filterBox(a, t).evaluate((e) => ({sliders: [...e.querySelectorAll('input[type=range]')].map((i) => ({min: i.min, max: i.max, value: i.value, disabled: i.disabled})), value: (e.querySelector('.pkpFilter__value') || {innerText: null}).innerText, stars: e.querySelectorAll('.pkpFilter__value--stars svg').length, buttons: [...e.querySelectorAll('button')].map((b) => b.textContent.replace(/\s+/g, ' ').trim())}));
        await sect('filters', async (o) => {
            await lp(ed).getByRole('button', {name: 'Filters', exact: true}).click(); await sleep(400);
            o.sidebar = (await lp(ed).locator('.pkpFilter__inputTitle').allInnerTexts()).map((x) => flat(x)); o.snap = (await snap(ed, 'filters-open')).name; o.unfiltered = await names(ed);
            for (const t of FILTERS) {
                const f = {before: await filterRead(ed, t)}; let t0 = Date.now();
                await filterBox(ed, t).getByRole('button', {name: `Add filter: ${t}`, exact: true}).click(); await sleep(1300); await idle(ed.page);
                f.on = await filterRead(ed, t); f.onRequests = listNet(ed.since(t0)); f.onNames = await names(ed); f.onEmpty = await emptyText(ed); f.snap = (await snap(ed, `filter-${FILTERS.indexOf(t) + 1}-on`)).name;
                const sl = filterBox(ed, t).locator('input[type=range]').first();
                t0 = Date.now(); await sl.focus(); await sl.press('Home'); await sleep(1500); await idle(ed.page);
                f.lowest = await filterRead(ed, t); f.lowestRequests = listNet(ed.since(t0)); f.lowestNames = await names(ed); f.lowestEmpty = await emptyText(ed);
                f.searchNever = await type(ed, c.name.rNew); f.searchSnap = (await snap(ed, `filter-${FILTERS.indexOf(t) + 1}-search`, {png: false})).name; f.searchSeen = await type(ed, c.name.rTwo);
                await type(ed, c.name.rNew);
                t0 = Date.now(); await filterBox(ed, t).getByRole('button', {name: `Clear filter: ${t}`, exact: true}).click(); await sleep(1300); await idle(ed.page);
                f.off = await filterRead(ed, t); f.offRequests = listNet(ed.since(t0)); f.offNamesWithSearch = await names(ed);
                await lp(ed).getByRole('button', {name: 'Clear search phrase', exact: true}).click(); await sleep(1200); await idle(ed.page); f.offNames = await names(ed);
                o[t] = f; fact(`filter: ${t}`, f);
            }
        });
        await sect('left-with-filter', async (o) => { await type(ed, 'Never'); o.close = await leave(ed, 'close'); await openAdd(ed); o.reopened = {names: await names(ed), box: await lp(ed).locator('input.pkpSearch__input').inputValue()}; });
        await ed.close();
        for (const k of ['mg', 'se', ...(isOMP ? [] : ['ge']), 'admin']) await sect(`role-${k}`, async (o) => {
            const a = await actor(k === 'admin' ? 'admin' : c.u[k], c.J); await openWf(a, s); await openAdd(a); o.names = await names(a); o.links = (await form(a)).controls.filter((x) => x.tag === 'a').map((x) => x.text);
            o.orcExpanded = await expand(a, c.name.rOrc); o.search = await type(a, 'Never'); await lp(a).getByRole('button', {name: 'Clear search phrase', exact: true}).click(); await sleep(1200); await idle(a.page);
            await lp(a).getByRole('button', {name: 'Filters', exact: true}).click(); const t0 = Date.now(); await filterBox(a, 'Rated at least').getByRole('button', {name: /^Add filter/}).click(); await sleep(1300); await idle(a.page);
            o.filter = {names: await names(a), requests: listNet(a.since(t0))}; o.snap = (await snap(a, `role-${k}`)).name; o.locked = (await entries(a)).length; await a.close();
        });
        await sect('role-fc', async (o) => {
            const a = await actor(c.u.fc, c.J); await openWf(a, s); await openAdd(a); o.names = await names(a); o.links = (await form(a)).controls.filter((x) => x.tag === 'a').map((x) => x.text); o.orcExpanded = await expand(a, c.name.rOrc); o.snap = (await snap(a, 'fc-opening')).name;
            const err = () => a.page.locator('[data-cy="dialog"]').filter({visible: true}).allInnerTexts().then((x) => x.map((y) => flat(y, 200)));
            const ok = async () => { const b = a.page.locator('[data-cy="dialog"]').getByRole('button', {name: 'OK', exact: true}).first(); if (await b.isVisible().catch(() => false)) { await b.click(); await sleep(700); } };
            const step = async (label, fn) => { const t0 = Date.now(); await fn(); await sleep(1500); await idle(a.page); const r = {dialogs: await err(), requests: listNet(a.since(t0)), notices: (await snap(a, `fc-${label}`)).notices}; await ok(); r.after = {names: await names(a), box: await lp(a).locator('input.pkpSearch__input').inputValue()}; o[label] = r; };
            const box = lp(a).locator('input.pkpSearch__input');
            await step('typed', async () => { await box.click(); await box.pressSequentially('Never', {delay: 20}); });
            await step('enter', async () => { await box.click(); await box.press('Enter'); });
            await step('cleared', async () => lp(a).getByRole('button', {name: 'Clear search phrase', exact: true}).click());
            await lp(a).getByRole('button', {name: 'Filters', exact: true}).click(); await sleep(300);
            for (const t of ['Rated at least', 'Active reviews currently assigned']) { await step(`add ${t}`, async () => filterBox(a, t).getByRole('button', {name: `Add filter: ${t}`, exact: true}).click()); o[`state ${t}`] = await filterRead(a, t); await step(`clear ${t}`, async () => filterBox(a, t).getByRole('button', {name: `Clear filter: ${t}`, exact: true}).click()); }
            await pick(a, c.name.rNew); const f = await form(a); o.form = {selected: f.selected, lines: f.lines, chooser: f.chooser}; o.added = await submit(a, 'fc-add'); o.reloaded = await rowsReloaded(a, s); await a.close();
        });
        await sect('after-add', async (o) => { // the other end of Rule 7's first lock and of "Yesterday": the reviewer just added on screen
            const a = await actor(c.u.ed, c.J); await openWf(a, s); await openAdd(a); o.here = (await entries(a)).filter((e) => [c.name.rNew, c.name.rHere, c.name.rHereDec].some((x) => e.title.includes(x)));
            await a.close(); const s2 = await submission(c, 'z', {participants: PART(c), reviewRounds: [RR({reviewers: []})]}); const b = await actor(c.u.ed, c.J); await openWf(b, s2); await openAdd(b);
            o.elsewhere = (await entries(b)).filter((e) => [c.name.rNew, c.name.rHere, c.name.rHereDec].some((x) => e.title.includes(x))); o.expanded = await expand(b, c.name.rNew); o.snap = (await snap(b, 'after-add-elsewhere')).name;
            o.lockedHere = (await entries(b)).filter((e) => e.notices.length).map((e) => ({title: e.title, notices: e.notices, buttons: e.buttons}));
        });
    });

    // ========================================================================================= dim
    if (on('dim')) await part('dim', async () => {
        const c = await context('d', {...STAFF, rFree: rev('Fay', 'Free'), rHere: rev('Hana', 'Here'), rDec: rev('Hugo', 'Declined'), rCan: rev('Cato', 'Cancelled')});
        const s = await submission(c, 's', {participants: PART(c), reviewRounds: [RR({reviewers: [{username: c.u.rHere}, {username: c.u.rDec, status: 'declined'}, {username: c.u.rCan, status: 'accepted'}]})]});
        db(`update review_assignments set cancelled=1, date_cancelled=now() where submission_id=${s.id} and reviewer_id=(select user_id from users where username='${c.u.rCan}')`); // as "Cancel Reviewer" on an accepted row stores it
        await sect('looks', async (o) => {
            const a = await actor(c.u.ed, c.J); await openWf(a, s); o.rows = await rows(a); await openAdd(a);
            for (const k of ['rFree', 'rHere', 'rDec', 'rCan']) o[k] = await entry(a, c.name[k]).evaluate((e) => { const q = (x) => { const n = x && getComputedStyle(x); return n && {color: n.color, opacity: n.opacity, background: n.backgroundColor}; }; let op = 1; for (let n = e; n; n = n.parentElement) op *= Number(getComputedStyle(n).opacity); return {text: e.innerText.replace(/\s+/g, ' ').trim(), item: q(e), title: q(e.querySelector('.listPanel__itemTitle')), notice: q(e.querySelector('.listPanel__item--reviewer__notice')), effectiveOpacity: op}; });
            await entry(a, c.name.rFree).scrollIntoViewIfNeeded(); o.snap = (await snap(a, 'looks')).name; await a.close();
        });
    });

    // ========================================================================================= hours
    if (on('hours')) await part('hours', async () => {
        const H = {h5: 5, h30: 30, h47: 47, h49: 49}; const people = {...STAFF}; for (const k in H) people[k] = rev(`Hour${H[k]}`, 'Backly');
        const c = await context('b', people); const x = await submission(c, 'x', {reviewRounds: [RR({reviewers: Object.keys(H).map((k) => ({username: c.u[k]}))})]}); const s = await submission(c, 's', {participants: PART(c), reviewRounds: [RR({reviewers: []})]});
        for (const k in H) db(`update review_assignments set date_assigned=(now() at time zone 'utc') - interval '${H[k]} hours', date_notified=(now() at time zone 'utc') - interval '${H[k]} hours' where submission_id=${x.id} and reviewer_id=(select user_id from users where username='${c.u[k]}')`);
        await sect('read', async (o) => { o.now = new Date().toISOString(); o.stored = db(`select u.username, ra.date_assigned from review_assignments ra join users u on u.user_id=ra.reviewer_id where ra.submission_id=${x.id} order by 2`); const a = await actor(c.u.ed, c.J); await openWf(a, s); await openAdd(a); o.last = (await entries(a)).map((e) => `${e.title}: ${e.last}`); for (const k in H) o[k] = (await expand(a, c.name[k])).find((l) => /Days since/.test(l)); o.snap = (await snap(a, 'read')).name; await a.close(); });
    });

    // ========================================================================================= orcid
    if (on('orcid')) await part('orcid', async () => {
        const c = await context('o', {...STAFF, rOrc: rev('Olga', 'Orcid', {orcid: 'https://orcid.org/0000-0002-1825-0097', orcidIsVerified: false}), rVer: rev('Vera', 'Verified', {orcid: 'https://orcid.org/0000-0001-5109-3700', orcidIsVerified: true}), rNo: rev('Nico', 'Noid'), rOn: rev('Ona', 'Onround', {orcid: 'https://orcid.org/0000-0002-1694-233X', orcidIsVerified: true})}, {orcid: {enabled: true}});
        const s = await submission(c, 's', {participants: PART(c), reviewRounds: [RR({reviewers: [{username: c.u.rOn}]})]});
        await sect('on', async (o) => { const a = await actor(c.u.ed, c.J); await openWf(a, s); o.table = await rows(a); o.panelHtmlOrcid = await a.page.locator('[data-cy="reviewer-manager"]').innerHTML().then((x) => /orcid/i.test(x)); o.tableSnap = (await snap(a, 'table')).name; await openAdd(a); o.entries = (await entries(a)).map((e) => ({title: e.title, orcid: e.orcid})); o.snap = (await snap(a, 'list')).name; });
    });

    // ========================================================================================= page
    if (on('page')) await part('page', async () => {
        for (const count of [30, 31]) {
            const people = {ed: STAFF.ed, fc: STAFF.fc, au: STAFF.au}; for (let i = 1; i <= count; i++) people[`p${String(i).padStart(2, '0')}`] = rev(`Pat${String(i).padStart(2, '0')}`, 'Pagerly');
            const c = await context(`p${count}`, people); const s = await submission(c, 's', {participants: [{username: c.u.ed, role: 'editor'}, {username: c.u.fc, role: 'funding'}], reviewRounds: [RR({reviewers: []})]});
            const nav = (a) => lp(a).locator('nav').evaluateAll((els) => els.map((e) => ({label: e.getAttribute('aria-label'), text: e.innerText.replace(/\s+/g, ' ').trim(), buttons: [...e.querySelectorAll('button')].map((b) => ({t: b.innerText.trim(), aria: b.getAttribute('aria-label'), current: b.getAttribute('aria-current'), disabled: b.disabled}))})));
            for (const k of ['ed', 'fc']) await sect(`${count}-${k}`, async (o) => {
                const a = await actor(c.u[k], c.J); await openWf(a, s); await openAdd(a); const l = await names(a); o.count = l.length; o.ends = [l[0], l[l.length - 1]]; o.nav = await nav(a); o.snap = (await snap(a, `${count}-${k}`)).name;
                const next = lp(a).locator('nav').getByRole('button', {name: /Next/}).first();
                if (await next.count()) {
                    const t0 = Date.now(); await next.click(); await sleep(1500); await idle(a.page); o.next = {requests: listNet(a.since(t0)), names: await names(a), nav: await nav(a), dialogs: await a.page.locator('[data-cy="dialog"]').filter({visible: true}).allInnerTexts().then((x) => x.map((y) => flat(y, 200)))}; await snap(a, `${count}-${k}-next`);
                    const ok = a.page.locator('[data-cy="dialog"]').getByRole('button', {name: 'OK', exact: true}).first(); if (await ok.isVisible().catch(() => false)) { await ok.click(); await sleep(700); o.afterOk = {count: (await names(a)).length, first: (await names(a))[0], nav: await nav(a)}; await snap(a, `${count}-${k}-ok`); }
                    if (k === 'fc') { const t1 = Date.now(); await lp(a).locator('input.pkpSearch__input').click(); await lp(a).locator('input.pkpSearch__input').pressSequentially('Pat31', {delay: 20}); await sleep(1500); o.search31 = {requests: listNet(a.since(t1)), names: (await names(a)).filter((x) => /31/.test(x))}; }
                }
                await a.close();
            });
        }
    });

    // ========================================================================================= form
    if (on('form')) await part('form', async () => {
        const people = {...STAFF}; for (const [k, g] of [['rA', 'Ada'], ['rB', 'Ben'], ['rC', 'Cleo'], ['rD', 'Dina'], ['rE', 'Eli'], ['rF', 'Faye'], ['rG', 'Gus'], ['rH', 'Hal']]) people[k] = rev(g, 'Reviewly');
        const c = await context('f', people);
        const s = await submission(c, 's', {participants: PART(c), reviewRounds: [RR({files: [file(), file('notes.md')], reviewers: []})]});
        const s0 = await submission(c, 'n', {participants: PART(c), reviewRounds: [RR({reviewers: []})]});
        const ed = await actor(c.u.ed, c.J);
        const fresh = async (k) => { await openWf(ed, s); await openAdd(ed); await pick(ed, c.name[k]); };
        await sect('labels', async (o) => {
            await fresh('rA'); o.form = await form(ed); o.snap = (await snap(ed, 'request-form')).name; o.emailInSelected = /@/.test(o.form.selected); o.publicOption = o.form.lines.filter((x) => /public/i.test(x)); o.listHidden = !(await win(ed).locator('#searchGridAndButton').isVisible());
            await loc(ed.page, 'Add Reviewer: "Selected Reviewer" name', win(ed).locator('#selectedReviewerName'));
        });
        await sect('files', async (o) => {
            const a = win(ed).locator('#filesAccordian a:visible').first(); o.linkBefore = flat(await a.innerText()); await a.click(); await sleep(900); await idle(ed.page); const f1 = await form(ed); o.open = {files: f1.files, noFiles: f1.noFiles, links: f1.filesOpen}; o.snap = (await snap(ed, 'files-open')).name;
            for (const b of await win(ed).locator('input[name^="selectedFiles"]').all()) await b.uncheck(); await sleep(900); const f2 = await form(ed); o.unticked = {files: f2.files, noFiles: f2.noFiles}; o.snap2 = (await snap(ed, 'files-unticked')).name;
            o.close = await leave(ed, 'close', 'dismiss', 'files-changed-close'); if (o.close.stillOpen) o.close2 = await leave(ed, 'close', 'accept');
        });
        // the ways out, one change at a time (axis: nothing but the pick; each field; the caret in the box and out of it)
        const ways = {pickOnly: async () => {}, date: async () => typeDate(ed, 'reviewDueDate', day(40)), dateCaretIn: async () => typeDate(ed, 'reviewDueDate', day(41), {blur: false}), type: async () => win(ed).locator('input[name="reviewMethod"]').last().check(), skip: async () => win(ed).locator('input[name="skipEmail"]').check(),
            letter: async () => { const b = win(ed).frameLocator('iframe[id^="personalMessage"]').locator('body'); await b.click(); await b.press('End'); await b.pressSequentially(' Added words.', {delay: 15}); await win(ed).locator('.selected_reviewer .label').click(); await sleep(400); }, letterCaretIn: async () => { const b = win(ed).frameLocator('iframe[id^="personalMessage"]').locator('body'); await b.click(); await b.pressSequentially('More words. ', {delay: 15}); }};
        for (const [k, change] of Object.entries(ways)) await sect(`way-${k}`, async (o) => {
            await fresh('rB'); o.change = (await change()) || null; o.close = await leave(ed, 'close', 'dismiss', `way-${k}-close`);
            if (o.close.stillOpen) { const f = await form(ed); o.kept = {dates: f.dates, types: f.types, letter: f.letter && f.letter.slice(-120)}; o.close2 = await leave(ed, 'close', 'accept', `way-${k}-close-ok`); }
            o.rows = await rows(ed); await fresh('rB'); await change(); o.cancel = await leave(ed, 'cancel', 'dismiss', `way-${k}-cancel`); o.rowsAfterCancel = await rows(ed); if (k === 'date' || k === 'pickOnly') o.reloaded = await rowsReloaded(ed, s);
        });
        await sect('change', async (o) => {
            await fresh('rA'); const b = win(ed).frameLocator('iframe[id^="personalMessage"]').locator('body'); await b.click(); await b.press('End'); await b.pressSequentially(' Kept words.', {delay: 15}); await typeDate(ed, 'reviewDueDate', day(50)); const before = await form(ed); o.before = {selected: before.selected, dates: before.dates}; const t0 = Date.now(); ed.answer = 'accept';
            await link(ed, /^\s*Change\s*$/).click(); await lp(ed).locator('input.pkpSearch__input').waitFor({timeout: T}); await idle(ed.page); await sleep(700); o.asked = ed.since(t0).dialogs; o.formHidden = !(await win(ed).locator('#regularReviewerForm').isVisible()); o.snap = (await snap(ed, 'changed-back')).name;
            await pick(ed, c.name.rC); const f = await form(ed); o.after = {selected: f.selected, dates: f.dates, letter: f.letter && [f.letter.slice(0, 80), f.letter.slice(-80)], chooser: f.chooser}; o.snap2 = (await snap(ed, 'changed-other')).name; await leave(ed, 'cancel');
        });
        await ed.close();
        await sect('add-se', async (o) => { // Side effects: the whole add, as the assigned Section Editor
            const a = await actor(c.u.se, c.J); await openWf(a, s); await openAdd(a); o.links = (await form(a)).controls.filter((x) => x.tag === 'a').map((x) => x.text); await pick(a, c.name.rA); const f = await form(a); o.form = {dates: f.dates, types: f.types, letter: f.letter}; o.result = await submit(a, 'add-se'); o.assignment = assignment(s.id, c.u.rA); o.grants = grants(s.id, c.u.rA);
            const m = await mails(mail(c.u.rA), o.result.t0); o.mails = brief(m); o.mailLinks = m.map((x) => (x.html.match(/href="[^"]*"/g) || []).slice(0, 6)); o.reloaded = await rowsReloaded(a, s); await a.close();
            const t = await tasksOf(c.u.rA, c.J, 'reviewer-tasks'); o.tasks = {rows: t.rows, snap: t.snap}; await t.a.close();
            const m1 = await actor(c.u.mg, c.J); o.log = await activityLog(m1, s, 'activity-log'); await m1.close();
        });
        await sect('add-skip-nofiles', async (o) => {
            const a = await actor(c.u.ed, c.J); await openWf(a, s); await openAdd(a); await pick(a, c.name.rB); await win(a).locator('#filesAccordian a:visible').first().click(); await sleep(900); for (const b of await win(a).locator('input[name^="selectedFiles"]').all()) await b.uncheck(); await win(a).locator('input[name="skipEmail"]').check();
            o.result = await submit(a, 'add-skip'); o.grants = grants(s.id, c.u.rB); await sleep(2500); o.mails = (await mails(mail(c.u.rB), o.result.t0, {wait: 3000})).length; o.reloaded = await rowsReloaded(a, s); await a.close();
            const t = await tasksOf(c.u.rB, c.J, 'skip-reviewer-tasks'); o.tasks = t.rows; await t.a.close();
        });
        await sect('no-file-round', async (o) => { const a = await actor(c.u.ed, c.J); await openWf(a, s0); await openAdd(a); await pick(a, c.name.rA); const f = await form(a); o.noFiles = f.noFiles; o.files = f.files; o.links = f.filesOpen; o.snap = (await snap(a, 'no-file-round')).name; o.result = await submit(a, 'no-file-add'); o.reloaded = await rowsReloaded(a, s0); await a.close(); });
        const empty = async (a) => { const b = win(a).frameLocator('iframe[id^="personalMessage"]').locator('body'); await b.click(); await b.press('ControlOrMeta+a'); await b.press('Delete'); await win(a).locator('.selected_reviewer .label:visible, form h3:visible').first().click(); await sleep(500); return (await form(a)).letterHtmlLength; };
        await sect('a18', async (o) => {
            const a = await actor(c.u.ed, c.J); await openWf(a, s); await openAdd(a); await pick(a, c.name.rC); o.letterLength = await empty(a); await snap(a, 'a18-before'); o.result = await submit(a, 'a18', {expectFail: true}); o.leaving = await leave(a, 'close', 'accept', 'a18-close'); o.rowsSamePage = await rows(a); o.reloaded = await rowsReloaded(a, s); o.snap = (await snap(a, 'a18-reloaded')).name;
            o.grants = grants(s.id, c.u.rC); o.assignment = assignment(s.id, c.u.rC); const m = await mails(mail(c.u.rC), o.result.t0); o.mails = m.map((x) => ({subject: x.subject, text: x.text, html: x.html})); o.log = db(`select count(*) from email_log where assoc_id=${s.id} and recipients like '%${c.u.rC}%'`); o.controlLog = db(`select count(*) from email_log where assoc_id=${s.id} and recipients like '%${c.u.rA}%'`); await a.close();
        });
        await sect('a18-skip', async (o) => { const a = await actor(c.u.ed, c.J); await openWf(a, s); await openAdd(a); await pick(a, c.name.rD); await empty(a); await win(a).locator('input[name="skipEmail"]').check(); o.result = await submit(a, 'a18-skip'); o.grants = grants(s.id, c.u.rD); o.reloaded = await rowsReloaded(a, s); await a.close(); });
        if (!isOMP) await sect('add-ge', async (o) => { const a = await actor(c.u.ge, c.J); await openWf(a, s); await openAdd(a); await type(a, 'Eli'); await pick(a, c.name.rE); o.result = await submit(a, 'add-ge'); await a.close(); });
        await sect('add-fc', async (o) => { const a = await actor(c.u.fc, c.J); await openWf(a, s); await openAdd(a); await pick(a, c.name.rF); o.form = (await form(a)).lines; o.result = await submit(a, 'add-fc'); o.grants = grants(s.id, c.u.rF); o.mails = brief(await mails(mail(c.u.rF), o.result.t0)); o.reloaded = await rowsReloaded(a, s); await a.close(); });
        await sect('add-mg', async (o) => { const a = await actor(c.u.mg, c.J); await openWf(a, s); await openAdd(a); await pick(a, c.name.rG); await win(a).locator('input[name="reviewMethod"]').last().check(); o.result = await submit(a, 'add-mg'); o.assignment = assignment(s.id, c.u.rG); await a.close(); });
    });

    // ========================================================================================= settings
    if (on('settings')) await part('settings', async () => {
        const FORMS = [{title: 'Short form', elements: [{question: 'Is it sound?', type: 'textarea'}]}, {title: 'Long form', elements: [{question: 'Is it new?', type: 'textarea'}]}, {title: 'Retired form', active: false, elements: [{question: 'Old?', type: 'textarea'}]}];
        const variants = {unset: {}, anonymous: {review: {defaultReviewMode: 'anonymous'}, reviewForms: FORMS}, double: {review: {defaultReviewMode: 'doubleAnonymous'}}, open: {review: {defaultReviewMode: 'open', reviewerAccessKeysEnabled: true}}};
        for (const [k, extra] of Object.entries(variants)) await sect(`type-${k}`, async (o) => {
            const c = await context(`t${k.slice(0, 2)}`, {...STAFF, rA: rev('Ada', 'Reviewly'), rB: rev('Ben', 'Reviewly'), rC: rev('Cleo', 'Reviewly')}, extra); const s = await submission(c, 's', {participants: PART(c), reviewRounds: [RR({files: [file()], reviewers: k === 'anonymous' ? [{username: c.u.rB, status: 'completed'}] : []})]});
            const a = await actor(c.u.ed, c.J); await openWf(a, s); await openAdd(a); await pick(a, c.name.rA); let f = await form(a); o.search = {types: f.types, reviewForm: f.reviewForm, lines: f.lines}; o.snap = (await snap(a, `type-${k}`)).name;
            await leave(a, 'cancel'); for (const m of ['create', 'enroll']) { await openAdd(a); await mode(a, m); f = await form(a); o[m] = {types: f.types, reviewForm: f.reviewForm}; await leave(a, 'cancel'); }
            if (k === 'anonymous') {
                const editRead = async (name) => { const row = a.page.locator('[data-cy="reviewer-manager"] tbody tr').filter({hasText: name}); await row.getByRole('button', {name: /More Actions/}).click(); await a.page.getByRole('menuitem', {name: 'Edit', exact: true}).click(); const w = a.page.getByRole('dialog').filter({has: a.page.locator('form#editReviewForm')}).last(); await w.locator('input[name="reviewMethod"]').first().waitFor({timeout: T}); await idle(a.page); await sleep(800); const r = {text: flat(await w.innerText(), 900), select: await w.locator('select[name="reviewFormId"]').evaluateAll((e) => e.map((x) => [...x.options].map((z) => `${z.selected ? '*' : ''}${z.textContent.trim()}`))), snap: (await snap(a, `edit-${name.split(' ')[0]}`)).name}; await w.locator('a:visible').filter({hasText: /Cancel/}).last().click(); await sleep(1500); return r; };
                await openAdd(a); await pick(a, c.name.rA); await win(a).locator('select[name="reviewFormId"]').selectOption({label: 'Long form'}); o.withForm = await submit(a, 'with-form'); o.assignment = assignment(s.id, c.u.rA); await openWf(a, s); o.editInvited = await editRead(c.name.rA); await openWf(a, s); o.editSubmitted = await editRead(c.name.rB);
                if (!isOMP) { // Rule 10, Settings: the section's own default form, chosen in the section's window's column
                    const fid = db(`select rf.review_form_id from review_forms rf join review_form_settings rs on rs.review_form_id=rf.review_form_id where rf.assoc_id=${c.id} and rs.setting_name='title' and rs.setting_value='Short form'`); db(`update sections set review_form_id=${fid} where journal_id=${c.id}`);
                    await openWf(a, s); await openAdd(a); await pick(a, c.name.rC); o.sectionForm = (await form(a)).reviewForm; o.sectionSnap = (await snap(a, 'section-form')).name; await leave(a, 'cancel'); for (const m of ['create', 'enroll']) { await openAdd(a); await mode(a, m); o[`sectionForm-${m}`] = (await form(a)).reviewForm; await leave(a, 'cancel'); }
                }
            }
            if (k === 'open' || k === 'unset') { // one-click access on, and off as the control: what the emailed link opens for someone signed out
                await openWf(a, s); await openAdd(a); await pick(a, c.name.rC); o.letter = (await form(a)).letter; o.keyed = await submit(a, `keyed-${k}`); const m = (await mails(mail(c.u.rC), o.keyed.t0))[0]; const href = m && (m.html.match(/href="([^"]*)"/g) || []).map((x) => x.slice(6, -1).replace(/&amp;/g, '&')); o.mail = m && {subject: m.subject, text: m.text, links: href.map((x) => x.replace(/(key|token|invitation)[=/][^&/]*/gi, '$1=…'))};
                const target = (href || []).find((x) => /reviewer\/submission|invitation|key=/.test(x)); if (target) { const v = await actor(null, c.J); await v.page.goto(target); await idle(v.page); await sleep(800); const sn = await snap(v, `keyed-landing-${k}`); o.landing = {url: sn.s.url.replace(/(key|token)[=/][^&/]*/gi, '$1=…'), h1: await v.page.locator('h1').allInnerTexts(), snap: sn.name}; await v.close(); }
            }
            await a.close();
        });
    });

    // ========================================================================================= create
    const fillNew = async (a, {given, family, username, email, affiliation} = {}) => {
        const w = win(a); const put = async (sel, v) => { if (v === undefined) return; const b = w.locator(sel).first(); await b.click(); await b.fill(v); await b.press('Tab'); };
        await put('input[name="givenName[en]"]', given); await put('input[name="familyName[en]"]', family); await put('input[name="username"]', username); await put('input[name="email"]', email); await put('input[name="affiliation[en]"]', affiliation); await sleep(500);
    };
    if (on('create')) await part('create', async () => {
        const c = await context('c', {...STAFF, rA: rev('Ada', 'Reviewly')}, {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}});
        const s = await submission(c, 's', {participants: PART(c), reviewRounds: [RR({files: [file()], reviewers: []})]});
        const a = await actor(c.u.ed, c.J);
        await sect('words', async (o) => { // a stored interest, for the suggestions
            const r = await actor(c.u.rA, c.J); const {ProfilePage} = page_('ProfilePage.js'); const p = new ProfilePage(r.page, c.J); await p.goto('roles'); const b = p.interestsInput(); await b.click(); await b.pressSequentially('limnology', {delay: 20}); await b.press('Enter'); await sleep(500);
            const w = r.page.waitForResponse((x) => /save-roles/.test(x.url()), {timeout: T}); await r.page.locator('#profileTabs form:visible').getByRole('button', {name: 'Save', exact: true}).click(); o.saved = (await w).status(); await r.close();
        });
        const again = async () => { await openWf(a, s); await openAdd(a); await mode(a, 'create'); };
        await sect('labels', async (o) => { await again(); o.form = await form(a); o.heading = await win(a).locator('h3').allInnerTexts(); o.snap = (await snap(a, 'create-form')).name; o.masthead = o.form.masthead; o.userGroup = o.form.userGroup; await loc(a.page, 'Create New Reviewer: given name', win(a).locator('input[name="givenName[en]"]')); });
        await sect('empty', async (o) => { o.result = await submit(a, 'create-empty', {expectFail: true}); });
        const U = `${c.J}new`; const good = {given: 'Petra', family: 'Fresh', username: U, email: `${U}@mail.test`, affiliation: 'Lake Institute'};
        const refusals = {noGiven: {...good, given: ''}, badUsername: {...good, username: 'Bad Name!'}, upperUsername: {...good, username: 'PetraFresh'}, takenUsername: {...good, username: c.u.rA}, badEmail: {...good, email: 'not-an-address'}, takenEmail: {...good, email: mail(c.u.rA)}, noUsername: {...good, username: ''}, noEmail: {...good, email: ''}};
        for (const [k, v] of Object.entries(refusals)) await sect(`refused-${k}`, async (o) => { await again(); await fillNew(a, v); o.errorsBefore = await errors(a); o.result = await submit(a, `refused-${k}`, {expectFail: true}); o.kept = {given: await win(a).locator('input[name="givenName[en]"]').first().inputValue().catch(() => null), letter: ((await form(a)).letter || '').length}; });
        await sect('retry', async (o) => { // the same window after a refusal, corrected
            await again(); await fillNew(a, {...good, username: c.u.rA}); o.refused = await submit(a, 'retry-refused', {expectFail: true}); const b = win(a).getByRole('button', {name: 'Add Reviewer', exact: true}); o.disabledAfterRefusal = await b.isDisabled(); await fillNew(a, {username: `${U}x`}); o.disabledAfterEdit = await b.isDisabled(); await leave(a, 'close', 'accept');
        });
        await sect('french-family', async (o) => { await again(); await fillNew(a, {...good, family: ''}); const f = win(a).locator('input[name="familyName[en]"]').first(); await f.click(); await sleep(500); const fr = win(a).locator('input[name="familyName[fr_CA]"]').first(); o.frenchVisible = await fr.isVisible(); await fr.fill('Nouvelle'); await win(a).locator('h3').first().click(); await sleep(500); o.snap = (await snap(a, 'french-family')).name; o.result = await submit(a, 'french-family', {expectFail: true}); });
        await sect('suggest', async (o) => {
            await again(); const b = win(a).locator('#suggestUsernameButton, button:has-text("Suggest"), input[value="Suggest"]').first(); let t0 = Date.now(); await b.click(); await sleep(1500); o.noName = {dialogs: a.since(t0).dialogs, value: await win(a).locator('input[name="username"]').inputValue(), page: await a.page.locator('[data-cy="dialog"]').filter({visible: true}).allInnerTexts()}; o.snapNoName = (await snap(a, 'suggest-no-name')).name;
            const okb = a.page.locator('[data-cy="dialog"]').getByRole('button', {name: 'OK', exact: true}).first(); if (await okb.isVisible().catch(() => false)) { await okb.click(); await sleep(700); }
            for (const [k, v] of Object.entries({givenOnly: {given: 'Petra', family: ''}, both: {given: 'Petra', family: 'Fresh'}, accents: {given: 'Zoë Ann', family: 'O’Hara'}})) { await win(a).locator('input[name="username"]').fill(''); await fillNew(a, v); t0 = Date.now(); await b.click(); await sleep(1800); o[k] = {value: await win(a).locator('input[name="username"]').inputValue(), requests: a.since(t0).net.map((x) => `${x.s} ${x.u.slice(-90)} ${JSON.stringify(x.content || '')}`)}; }
        });
        await sect('interests', async (o) => {
            const b = win(a).locator('ul.tagit li.tagit-new input').first(); const lists = () => a.page.locator('ul.ui-autocomplete:visible li').allInnerTexts(); await b.click(); let t0 = Date.now(); await b.pressSequentially('limn', {delay: 60}); await sleep(1500); o.part = {offered: await lists(), requests: a.since(t0).net.map((x) => `${x.s} ${x.u.slice(-80)}`)}; await snap(a, 'interests-part'); t0 = Date.now(); await b.pressSequentially('ology', {delay: 60}); await sleep(1500); o.whole = {offered: await lists(), requests: a.since(t0).net.map((x) => `${x.s} ${x.u.slice(-80)}`)}; o.snap = (await snap(a, 'interests-whole')).name;
        });
        await sect('leave', async (o) => {
            o.cancelTyped = await leave(a, 'cancel', 'dismiss', 'create-cancel-typed'); await again(); o.closeUntouched = await leave(a, 'close', 'dismiss', 'create-close-untouched'); if (o.closeUntouched.stillOpen) await leave(a, 'close', 'accept'); await again(); await fillNew(a, {given: 'Petra'}); o.closeTyped = await leave(a, 'close', 'dismiss', 'create-close-typed');
            if (o.closeTyped.stillOpen) { const t0 = Date.now(); o.backLink = await win(a).locator('.action_links a:visible').allInnerTexts(); await win(a).locator('.action_links a:visible').first().click(); await sleep(1500); await idle(a.page); o.back = {asked: a.since(t0).dialogs, listShown: await lp(a).isVisible().catch(() => false), snap: (await snap(a, 'create-back')).name}; }
        });
        await sect('save', async (o) => {
            await again(); await fillNew(a, good); const b = win(a).locator('ul.tagit li.tagit-new input').first(); await b.click(); await b.pressSequentially('plankton', {delay: 30}); await b.press('Enter'); await sleep(400); const f = await form(a); o.form = {chooser: f.chooser, letter: f.letter, types: f.types}; o.result = await submit(a, 'create-save'); o.assignment = assignment(s.id, U); o.grants = grants(s.id, U); o.reloaded = await rowsReloaded(a, s);
            const m = await mails(`${U}@mail.test`, o.result.t0, {atLeast: 2}); o.mails = brief(m); o.groups = db(`select ugs.setting_value, uug.masthead, uug.date_start::date, uug.date_end from user_user_groups uug join user_group_settings ugs on ugs.user_group_id=uug.user_group_id and ugs.setting_name='name' and ugs.locale='en' join users u on u.user_id=uug.user_id where u.username='${U}'`); o.must = db(`select must_change_password from users where username='${U}'`);
            const reg = m.find((x) => /Registration/i.test(x.subject)); const pw = reg && (reg.text.match(/Password:\s*(\S+)/i) || [])[1]; o.passwordInMail = !!pw; o.usernameInMail = !!reg && reg.text.includes(U);
            if (pw) { const v = await actor(null, c.J); await v.page.goto(`/index.php/${c.J}/login`); await v.page.locator('input[name="username"]').fill(U); await v.page.locator('input[name="password"]').fill(pw); await v.page.locator('form#login button[type=submit], form.login button[type=submit], form button.submit').first().click(); await idle(v.page); await sleep(800); const sn = await snap(v, 'first-sign-in'); o.firstSignIn = {url: sn.s.url, h1: await v.page.locator('h1').allInnerTexts()}; await v.close(); }
            const mg = await actor(c.u.mg, c.J); await mg.page.goto(`/index.php/${c.J}/management/settings/access`); await idle(mg.page); await sleep(1000); o.usersRow = (await mg.page.getByRole('row').filter({hasText: 'Petra Fresh'}).allInnerTexts()).map((x) => flat(x, 300)); await snap(mg, 'users-list'); await mg.close();
            const s2 = await submission(c, 'e', {participants: PART(c), reviewRounds: [RR({reviewers: []})]}); await openWf(a, s2); await openAdd(a); o.entry = (await entries(a)).find((e) => e.title.includes('Petra Fresh')); o.expanded = await expand(a, 'Petra Fresh'); o.entrySnap = (await snap(a, 'created-entry')).name;
        });
        await sect('save-skip', async (o) => { await again(); const u = `${c.J}skip`; await fillNew(a, {given: 'Skipper', family: '', username: u, email: `${u}@mail.test`}); await win(a).locator('input[name="skipEmail"]').check(); o.result = await submit(a, 'create-skip'); await sleep(2500); o.mails = brief(await mails(`${u}@mail.test`, o.result.t0, {wait: 3000})); o.must = db(`select must_change_password from users where username='${u}'`); o.reloaded = await rowsReloaded(a, s); });
        await sect('emptied-letter', async (o) => { // A18's shape in the other mode
            await again(); const u = `${c.J}void`; await fillNew(a, {given: 'Vida', family: 'Void', username: u, email: `${u}@mail.test`}); const b = win(a).frameLocator('iframe[id^="personalMessage"]').locator('body'); await b.click(); await b.press('ControlOrMeta+a'); await b.press('Delete'); await win(a).locator('h3').first().click(); await sleep(500); o.result = await submit(a, 'create-void', {expectFail: true}); o.leave = await leave(a, 'close', 'accept'); o.reloaded = await rowsReloaded(a, s); o.account = db(`select count(*) from users where username='${u}'`); o.mails = (await mails(`${u}@mail.test`, o.result.t0)).map((x) => ({subject: x.subject, text: x.text.slice(0, 200)}));
        });
        await a.close();
        await sect('roles', async (o) => { for (const k of ['mg', 'se', ...(isOMP ? [] : ['ge']), 'admin']) { const b = await actor(k === 'admin' ? 'admin' : c.u[k], c.J); await openWf(b, s); await openAdd(b); await mode(b, 'create'); const u = `${c.J}by${k}`; await fillNew(b, {given: `By${k}`, family: 'Made', username: u, email: `${u}@mail.test`}); await win(b).locator('input[name="skipEmail"]').check(); const r = await submit(b, `create-by-${k}`); o[k] = {answer: r.answer, notices: r.notices, row: (r.rows || []).filter((x) => x.includes(`By${k}`))}; await b.close(); } });
    });

    // ========================================================================================= groups
    if (on('groups')) await part('groups', async () => {
        const two = {customRoles: [{key: 'second', level: 'reviewer', name: 'Data Reviewer', abbrev: 'DR', stages: ['review']}]};
        const variants = {both: {enableEnrollmentMasthead: true, enableEnrollmentMastheadReviewers: true, ...two}, enrollmentOnly: {enableEnrollmentMasthead: true, enableEnrollmentMastheadReviewers: false}, reviewersOnly: {enableEnrollmentMasthead: false, enableEnrollmentMastheadReviewers: true}};
        for (const [k, extra] of Object.entries(variants)) await sect(k, async (o) => {
            let c; try { c = await context(`g${k[0]}`, {...STAFF, xU: ['Uma', 'Userly', ['reader']]}, extra); } catch (e) { o.seedRefused = flat(e.message, 400); return; }
            const s = await submission(c, 's', {participants: PART(c), reviewRounds: [RR({reviewers: []})]}); const a = await actor(c.u.ed, c.J); await openWf(a, s);
            for (const m of ['create', 'enroll']) { await openAdd(a); await mode(a, m); const f = await form(a); o[m] = {userGroup: f.userGroup, masthead: f.masthead, lines: f.lines.slice(0, 45)}; o[m].snap = (await snap(a, `${k}-${m}`)).name; await leave(a, 'cancel'); }
            if (k === 'both') { await openAdd(a); await mode(a, 'create'); const u = `${c.J}two`; await fillNew(a, {given: 'Dana', family: 'Datarev', username: u, email: `${u}@mail.test`}); await win(a).locator('select[name="userGroupId"]').selectOption({label: 'Data Reviewer'}); await win(a).locator('input[name="skipEmail"]').check(); o.saved = await submit(a, 'second-role'); o.groups = db(`select ugs.setting_value, uug.masthead from user_user_groups uug join user_group_settings ugs on ugs.user_group_id=uug.user_group_id and ugs.setting_name='name' and ugs.locale='en' join users u on u.user_id=uug.user_id where u.username='${u}'`); }
            await a.close();
        });
    });

    // ========================================================================================= enroll
    const enrollBox = (a) => win(a).locator('input[id^="userId_input"], input.ui-autocomplete-input').first();
    const lookup = async (a, text) => { const b = enrollBox(a); await b.click(); await b.press('ControlOrMeta+a'); await b.press('Delete'); const t0 = Date.now(); await b.pressSequentially(text, {delay: 40}); await sleep(1800); return {offered: await a.page.locator('ul.ui-autocomplete:visible li').allInnerTexts(), requests: a.since(t0).net.map((x) => `${x.s} ${JSON.stringify(x.content || '').slice(0, 300)}`)}; };
    const choose = async (a, re) => { await a.page.locator('ul.ui-autocomplete:visible li').filter({hasText: re}).first().click(); await sleep(500); };
    const boxes = async (a) => ({box: await enrollBox(a).inputValue(), posts: await win(a).locator('input[type=hidden][name="userId"]').first().inputValue().catch(() => null), errors: await errors(a)});
    if (on('masthead')) await part('masthead', async () => {
        for (const [k, extra] of Object.entries({on: {enableEnrollmentMasthead: true, enableEnrollmentMastheadReviewers: true}, off: {}})) await sect(k, async (o) => {
            const c = await context(`h${k}`, {...STAFF, rOld: rev('Rhea', 'Seeded'), rDone: rev('Dora', 'Finished'), xU: ['Uma', 'Userly', ['reader']]}, extra); const s = await submission(c, 's', {participants: PART(c), reviewRounds: [RR({reviewers: [{username: c.u.rDone, status: 'completed', confirmed: true, dateCompleted: day(-365)}]})]}); const a = await actor(c.u.ed, c.J); await openWf(a, s);
            await openAdd(a); await mode(a, 'create'); const u = `${c.J}cr`; await fillNew(a, {given: 'Cora', family: 'Created', username: u, email: `${u}@mail.test`}); await win(a).locator('input[name="skipEmail"]').check(); o.created = (await submit(a, `mast-${k}-create`)).notices;
            await openWf(a, s); await openAdd(a); await mode(a, 'enroll'); await lookup(a, 'Uma'); await choose(a, /Uma Userly/); await win(a).locator('input[name="skipEmail"]').check(); o.enrolled = (await submit(a, `mast-${k}-enroll`)).notices; await a.close();
            const v = await actor(null, c.J); await v.page.goto(`/index.php/${c.J}/about/editorialMasthead`); await idle(v.page); const t = await v.page.locator('main, .pkp_structure_main').first().innerText(); o.page = t.split('\n').map((x) => flat(x)).filter(Boolean); o.snap = (await snap(v, `mast-${k}`)).name; await v.close();
        });
    });

    if (on('enroll')) await part('enroll', async () => {
        const other = await context('z', {out: ['Otto', 'Outsider', ['reader']]});
        const c = await context('e', {...STAFF, xA: ['Uma', 'Userly', ['reader']], xB: ['Ugo', 'Userly', ['copyeditor']], xC: ['Ursa', 'Userly', ['reader']], xD: ['Udo', 'Userly', ['reader']], rA: rev('Ada', 'Reviewly'), rI: isOMP ? ['Ivan', 'Internal', ['internalReviewer']] : ['Ivan', 'Internal', ['reader', 'externalReviewer']], ...(isOMP ? {} : {xG: ['Gwen', 'Userly', ['reader']]})});
        const s = await submission(c, 's', {participants: PART(c), reviewRounds: [RR({files: [file()], reviewers: []})]});
        const a = await actor(c.u.ed, c.J); const again = async () => { await openWf(a, s); await openAdd(a); await mode(a, 'enroll'); };
        await sect('labels', async (o) => { await again(); o.form = await form(a); o.heading = await win(a).locator('h3').allInnerTexts(); o.snap = (await snap(a, 'enroll-form')).name; await loc(a.page, 'Enroll Existing User: "Search By Name" box', enrollBox(a)); });
        await sect('empty', async (o) => { // A14, in one window: refused, then a user picked, then the save
            o.refused = await submit(a, 'enroll-empty', {expectFail: true}); o.where = await win(a).evaluate((el) => { const e = [...el.querySelectorAll('label.error')].find((x) => x.getClientRects().length), b = [...el.querySelectorAll('input.ui-autocomplete-input')][0], l = [...el.querySelectorAll('label')].find((x) => /Search By Name/.test(x.textContent)); const y = (x) => (x ? Math.round(x.getBoundingClientRect().top) : null); return {box: y(b), error: y(e), label: y(l), text: e && e.innerText}; });
            const l = await lookup(a, 'Uma'); o.lookup = l; await choose(a, /Uma Userly/); o.picked = await boxes(a); await snap(a, 'enroll-picked'); o.saved = await submit(a, 'enroll-save'); o.reloaded = await rowsReloaded(a, s); o.grants = grants(s.id, c.u.xA);
            await sleep(2000); o.mails = brief(await mails(mail(c.u.xA), o.saved.t0, {atLeast: 1})); o.groups = db(`select ugs.setting_value, uug.masthead, uug.date_end from user_user_groups uug join user_group_settings ugs on ugs.user_group_id=uug.user_group_id and ugs.setting_name='name' and ugs.locale='en' join users u on u.user_id=uug.user_id where u.username='${c.u.xA}'`);
        });
        await sect('unpicked', async (o) => { await again(); o.lookup = await lookup(a, 'Ugo'); await win(a).locator('h3').first().click(); await sleep(900); o.afterBlur = await boxes(a); o.refused = await submit(a, 'enroll-unpicked', {expectFail: true}); o.lookup2 = await lookup(a, 'Ugo'); await choose(a, /Ugo Userly/); o.picked = await boxes(a); });
        await sect('finds', async (o) => { await again(); for (const [k, t] of Object.entries({reviewer: 'Ada', internal: 'Ivan', outsider: 'Otto', nobody: 'Zqxwvu', editor: 'Sena', email: c.u.xC, family: 'Userly', admin: 'admin'})) { o[k] = await lookup(a, t); await win(a).locator('h3').first().click(); await sleep(500); } });
        for (const how of ['click', 'keys']) await sect(`a50-${how}`, async (o) => {
            await again(); o.lookup = await lookup(a, how === 'click' ? 'Zqxwvu' : 'Ada'); if (how === 'click') await choose(a, /No Matches/); else { await enrollBox(a).press('ArrowDown'); await enrollBox(a).press('Enter'); await sleep(500); } o.picked = await boxes(a); await win(a).locator('h3').first().click(); await sleep(600); o.left = await boxes(a);
            o.result = await submit(a, `a50-${how}`, {expectFail: true}); o.leave = await leave(a, how === 'click' ? 'close' : 'cancel', 'accept'); o.reloaded = await rowsReloaded(a, s); });
        await sect('enter', async (o) => { // Enter in the box: on nothing, and on a name typed with no suggestion open
            for (const [k, t] of [['nothing', ''], ['typed', 'Ugo']]) { await again(); await sleep(800); const t0 = Date.now(); await enrollBox(a).click(); if (t) await enrollBox(a).pressSequentially(t, {delay: 15}); await enrollBox(a).press('Enter'); await sleep(2500); const sn = await snap(a, `enter-${k}`); o[k] = {...(await boxes(a).catch(() => ({}))), notices: sn.notices, snap: sn.name, open: await isOpen(a), net: a.since(t0).net.map((x) => `${x.m} ${x.s} ${x.u.slice(-90)}`), rows: await rows(a)}; }
        });
        const outs = {typedClose: ['close', async () => lookup(a, 'Ugo')], typedCaretClose: ['close', async () => { await enrollBox(a).click(); await enrollBox(a).pressSequentially('U', {delay: 20}); }], pickedClose: ['close', async () => { await lookup(a, 'Ugo'); await choose(a, /Ugo Userly/); }], typedCancel: ['cancel', async () => lookup(a, 'Ugo')], pickedCancel: ['cancel', async () => { await lookup(a, 'Ugo'); await choose(a, /Ugo Userly/); }], untouchedClose: ['close', async () => {}], dateClose: ['close', async () => typeDate(a, 'reviewDueDate', day(44))]};
        for (const [k, [how, act]] of Object.entries(outs)) await sect(`out-${k}`, async (o) => { await again(); await act(); o.first = await leave(a, how, 'dismiss', `out-${k}`); if (o.first.stillOpen) { o.kept = await boxes(a); o.second = await leave(a, how, 'accept', `out-${k}-ok`); } o.rows = await rows(a); });
        await sect('role-kept', async (o) => { // the role stays after the reviewer is unassigned
            await openWf(a, s); const row = a.page.locator('[data-cy="reviewer-manager"] tbody tr').filter({hasText: 'Uma Userly'}); await row.getByRole('button', {name: /More Actions/}).click(); await a.page.getByRole('menuitem', {name: /^(Unassign|Cancel) Reviewer$/}).click(); const w = a.page.getByRole('dialog').filter({has: a.page.locator('form#unassignReviewerForm')}).last(); await w.waitFor({timeout: T}); await idle(a.page); await sleep(1200); await w.getByRole('button', {name: /^(Unassign|Cancel) Reviewer$/}).last().click(); await sleep(2500); await idle(a.page); o.rows = await rows(a);
            await openAdd(a); o.listed = (await entries(a)).find((e) => e.title.includes('Uma Userly')) || null; o.search = await type(a, 'Uma'); await leave(a, 'cancel'); await openAdd(a); await mode(a, 'enroll'); o.lookup = await lookup(a, 'Uma'); });
        await a.close();
        await sect('roles', async (o) => { for (const [k, x] of [['mg', 'xB'], ['se', 'xC'], ['admin', 'xD'], ...(isOMP ? [] : [['ge', 'xG']])]) { const b = await actor(k === 'admin' ? 'admin' : c.u[k], c.J); await openWf(b, s); await openAdd(b); await mode(b, 'enroll'); await lookup(b, c.name[x].split(' ')[0]); await choose(b, new RegExp(c.name[x])); const r = await submit(b, `enroll-by-${k}`); o[k] = {answer: r.answer, notices: r.notices, row: (r.rows || []).filter((y) => y.includes(c.name[x]))}; await b.close(); } });
        fact('other', other.J);
    });

    // ========================================================================================= rounds
    if (on('rounds')) await part('rounds', async () => {
        const c = await context('r', {...STAFF, rZ: rev('Aaron', 'Firstborn'), rNew: rev('Nadia', 'Never'), rDec: rev('Dora', 'Declined'), rInv: rev('Ines', 'Invited'), rDone: rev('Dave', 'Done'), rDone2: rev('Zoe', 'Donetoo'), rP: rev('Paz', 'Pastly'), rQ: rev('Quin', 'Pastly'), xA: ['Uma', 'Userly', ['reader']]});
        const s = await submission(c, 's', {participants: PART(c), reviewRounds: [RR({files: [file()], reviewers: [{username: c.u.rDone, status: 'completed'}, {username: c.u.rDone2, status: 'completed', confirmed: true}, {username: c.u.rDec, status: 'declined'}, {username: c.u.rInv}]}), RR({files: [file()], reviewers: []})]});
        const [r1, r2] = s.rounds; const a = await actor(c.u.ed, c.J); const readForm = async () => { const f = await form(a); return {selected: f.selected, chooser: f.chooser, templateHidden: f.templateHidden, letter: f.letter && f.letter.slice(0, 420)}; };
        await sect('list', async (o) => { await openWf(a, s, r2); o.heading = await heading(a); await openAdd(a); o.entries = (await entries(a)).map((e) => ({title: e.title, notices: e.notices, buttons: e.buttons, last: e.last})); o.snap = (await snap(a, 'round2-list')).name; o.search = await type(a, 'Done'); o.searched = (await entries(a)).map((e) => ({title: e.title, notices: e.notices, buttons: e.buttons})); await type(a, 'Nadia'); o.searchOther = (await entries(a)).map((e) => ({title: e.title, notices: e.notices})); });
        const drive = {reassign: async (o) => { await openAdd(a); await pick(a, c.name.rDone2); o.form = await readForm(); o.to = mail(c.u.rDone2); }, submittedOnly: async (o) => { await openAdd(a); await pick(a, c.name.rDone); o.form = await readForm(); o.to = mail(c.u.rDone); }, selectNew: async (o) => { await openAdd(a); await pick(a, c.name.rNew); o.form = await readForm(); o.to = mail(c.u.rNew); }, selectDeclined: async (o) => { await openAdd(a); await pick(a, c.name.rDec); o.form = await readForm(); o.to = mail(c.u.rDec); }, create: async (o) => { await openAdd(a); await mode(a, 'create'); const u = `${c.J}cr`; await fillNew(a, {given: 'Cora', family: 'Created', username: u, email: `${u}@mail.test`}); o.form = await readForm(); o.to = `${u}@mail.test`; }, enroll: async (o) => { await openAdd(a); await mode(a, 'enroll'); await lookup(a, 'Uma'); await choose(a, /Uma Userly/); o.form = await readForm(); o.to = mail(c.u.xA); }};
        for (const [k, act] of Object.entries(drive)) await sect(`r2-${k}`, async (o) => { await openWf(a, s, r2); await act(o); o.snap = (await snap(a, `r2-${k}`)).name; o.result = await submit(a, `r2-${k}`); o.mails = brief(await mails(o.to, o.result.t0, {atLeast: k === 'create' ? 2 : 1})); });
        await sect('past-ed', async (o) => { await openWf(a, s, r1); o.heading = await heading(a); o.offered = await a.page.locator('[data-cy="reviewer-manager"]').getByRole('button', {name: 'Add Reviewer', exact: true}).isVisible(); await openAdd(a); o.entries = (await entries(a)).map((e) => ({title: e.title, notices: e.notices})); o.search = await type(a, 'Paz'); await pick(a, c.name.rP); o.form = await readForm(); o.result = await submit(a, 'past-ed'); o.assignment = assignment(s.id, c.u.rP); o.mails = brief(await mails(mail(c.u.rP), o.result.t0)); o.reloaded = await rowsReloaded(a, s, r1); });
        await a.close();
        await sect('past-fc', async (o) => { const b = await actor(c.u.fc, c.J); await openWf(b, s, r1); o.heading = await heading(b); await openAdd(b); const t0 = Date.now(); await lp(b).locator('input.pkpSearch__input').click(); await lp(b).locator('input.pkpSearch__input').pressSequentially('Quin', {delay: 20}); await sleep(1500); o.search = {requests: listNet(b.since(t0)), dialogs: (await b.page.locator('[data-cy="dialog"]').filter({visible: true}).allInnerTexts()).map((x) => flat(x, 200))}; await b.page.locator('[data-cy="dialog"]').getByRole('button', {name: 'OK', exact: true}).first().click().catch(() => {}); await sleep(700); await pick(b, c.name.rQ); o.result = await submit(b, 'past-fc'); o.assignment = assignment(s.id, c.u.rQ); o.reloaded = await rowsReloaded(b, s, r1); });
    });

    // ========================================================================================= templates
    if (on('templates')) await part('templates', async () => {
        const c = await context('t', {...STAFF, rA: rev('Ada', 'Reviewly'), rB: rev('Ben', 'Reviewly'), rC: rev('Cleo', 'Reviewly'), rDone: rev('Dave', 'Done'), xA: ['Uma', 'Userly', ['reader']]});
        const s = await submission(c, 's', {participants: PART(c), reviewRounds: [RR({reviewers: []})]}); const s2 = await submission(c, 'q', {participants: PART(c), reviewRounds: [RR({reviewers: [{username: c.u.rDone, status: 'completed', confirmed: true}]}), RR({reviewers: []})]});
        await sect('made', async (o) => { const m = await actor(c.u.mg, c.J); const E = page_('EmailsPages.js'); const M = new E.ManageEmailsPage(m.page, c.J); for (const [mailable, name] of [['Review Request', 'Alt first letter'], ['Review Request Subsequent', 'Alt later letter']]) { await M.goto(); const w = await M.openMailable(mailable); await M.addTemplate(w, {name, subject: `${name} subject`, bodyHtml: `<p>Dear reviewer, the ${name} says hello.</p>`}); o[mailable] = await M.templateRowsRead(w); await snap(m, `made-${mailable.replace(/ /g, '-')}`); } await m.close(); });
        for (const k of ['ed', 'mg', 'se', 'fc']) await sect(`r1-${k}`, async (o) => { const a = await actor(c.u[k], c.J); await openWf(a, s); await openAdd(a); await pick(a, c.name[k === 'ed' ? 'rA' : 'rC']); let f = await form(a); o.search = {chooser: f.chooser, letter: f.letter && f.letter.slice(0, 120)}; o.snap = (await snap(a, `r1-${k}`)).name; const sel = win(a).locator('select[name="template"]'); for (const l of ['Alt first letter', 'Alt later letter']) if (f.chooser && f.chooser.some((x) => x.includes(l))) { const t0 = Date.now(); await sel.selectOption({label: l}); await sleep(1800); o[l] = (await form(a)).letter; o[`${l} net`] = a.since(t0).net.map((x) => `${x.m} ${x.s} ${x.u.slice(-90)}`); if (!(o[l] || '').includes(l)) { await sleep(6000); o[`${l} later`] = ((await form(a)).letter || '').slice(0, 120); } } if (k === 'ed') { await sel.selectOption({label: 'Alt first letter'}); await sleep(1800); o.sent = await submit(a, 'alt-sent'); o.mails = brief(await mails(mail(c.u.rA), o.sent.t0)); } else await leave(a, 'cancel');
            if (k !== 'fc') for (const m of ['create', 'enroll']) { await openAdd(a); await mode(a, m); f = await form(a); o[m] = {chooser: f.chooser, letter: f.letter && f.letter.slice(0, 120)}; await snap(a, `r1-${k}-${m}`, {png: false}); await leave(a, 'cancel'); } await a.close(); });
        await sect('r2-ed', async (o) => { const a = await actor(c.u.ed, c.J); for (const [k, x] of [['reassign', 'rDone'], ['new', 'rB']]) { await openWf(a, s2, s2.rounds[1]); await openAdd(a); await pick(a, c.name[x]); const f = await form(a); o[k] = {chooser: f.chooser, letter: f.letter && f.letter.slice(0, 160)}; await snap(a, `r2-${k}`); await leave(a, 'cancel'); } });
    });

    // ========================================================================================= suggest
    if (on('suggest')) await part('suggest', async () => {
        const c = await context('s', {...STAFF, rSug: rev('Sue', 'Suggested'), rPlain: rev('Pia', 'Plainadd'), xU: ['Uma', 'Userly', ['reader']], xE: ['Ernie', 'Enrolly', ['reader']], rOther: rev('Otis', 'Other')}, {review: {reviewerSuggestionEnabled: true}});
        const sug = (g, f, e) => ({givenName: g, familyName: f, email: e, affiliation: `${g} College`, suggestionReason: `Knows ${g}'s field.`}); const N = `${c.J}sugnew`;
        const s = await submission(c, 's', {participants: PART(c), reviewerSuggestions: [sug('Sue', 'Suggested', mail(c.u.rSug)), sug('Uma', 'Userly', mail(c.u.xU)), sug('Nell', 'Newcomer', `${N}@mail.test`), sug('Pia', 'Plainadd', mail(c.u.rPlain)), sug('Ernie', 'Enrolly', mail(c.u.xE)), sug('Cyd', 'Createdbyhand', `${N}2@mail.test`)], reviewRounds: [RR({files: [file()], reviewers: []})]});
        const a = await actor(c.u.ed, c.J); const {SuggestedReviewersPanel} = page_('ReviewerSuggestionPages.js'); let P; const open = async () => { P = new SuggestedReviewersPanel(a.page); await openWf(a, s); await sleep(600); }; const listed = async () => (await a.page.getByText('Reviewers Suggested by Author', {exact: true}).count() ? (await P.rows().allInnerTexts()).map((x) => flat(x, 160)) : 'no panel');
        const approved = () => db(`select rs.email, (rs.approved_at is not null) , rs.reviewer_id is not null from reviewer_suggestions rs where rs.submission_id=${s.id} order by 1`);
        await sect('panel', async (o) => { await open(); o.listed = await listed(); o.snap = (await snap(a, 'panel')).name; await openAdd(a); o.windowList = (await win(a).innerText()).split('\n').map((x) => flat(x)).filter(Boolean).slice(0, 60); o.windowSnap = (await snap(a, 'window-with-suggestions')).name; await leave(a, 'cancel'); });
        const viaPanel = async (o, name) => { await open(); await P.openMenu(name); o.menu = await a.page.getByRole('menuitem').allInnerTexts(); await a.page.getByRole('menuitem', {name: 'Add Reviewer', exact: true}).click(); await win(a).waitFor({timeout: T}); await L.letterReady(a); await idle(a.page); await sleep(1500); const f = await form(a); o.form = {lines: f.lines, selected: f.selected, controls: f.controls.filter((x) => x.value), chooser: f.chooser, letter: f.letter && f.letter.slice(0, 100)}; o.boxes = await win(a).locator('input[type=text]:visible, input[type=email]:visible').evaluateAll((e) => e.map((x) => `${x.name}=${x.value}`)); o.snap = (await snap(a, `from-${name.split(' ')[0]}`)).name; };
        await sect('existing', async (o) => { await viaPanel(o, 'Sue Suggested'); o.result = await submit(a, 'sug-existing'); o.samePage = await listed(); await open(); o.reloaded = await listed(); o.approved = approved(); });
        await sect('user', async (o) => { await viaPanel(o, 'Uma Userly'); o.picked = await boxes(a).catch(() => null); o.result = await submit(a, 'sug-user'); o.samePage = await listed(); await open(); o.reloaded = await listed(); o.approved = approved(); });
        await sect('newcomer', async (o) => { await viaPanel(o, 'Nell Newcomer'); await fillNew(a, {username: N}); o.result = await submit(a, 'sug-new'); o.samePage = await listed(); await open(); o.reloaded = await listed(); o.approved = approved(); });
        // the same three people reached from the panel's own "Add Reviewer", not from their suggestion
        await sect('matched-search', async (o) => { await open(); await openAdd(a); await type(a, 'Pia'); await pick(a, c.name.rPlain); o.result = await submit(a, 'match-search'); o.samePage = await listed(); await open(); o.reloaded = await listed(); o.approved = approved(); });
        await sect('matched-enroll', async (o) => { await open(); await openAdd(a); await mode(a, 'enroll'); await lookup(a, 'Ernie'); await choose(a, /Ernie Enrolly/); o.result = await submit(a, 'match-enroll'); o.samePage = await listed(); await open(); o.reloaded = await listed(); o.approved = approved(); });
        await sect('matched-create', async (o) => { await open(); await openAdd(a); await mode(a, 'create'); await fillNew(a, {given: 'Cyd', family: 'Createdbyhand', username: `${N}2`, email: `${N}2@mail.test`}); o.result = await submit(a, 'match-create'); o.samePage = await listed(); await open(); o.reloaded = await listed(); o.approved = approved(); o.snap = (await snap(a, 'panel-end')).name; });
        await sect('unrelated', async (o) => { await openAdd(a); await pick(a, c.name.rOther); o.result = await submit(a, 'unrelated'); o.approved = approved(); });
    });

    // ========================================================================================= made
    if (on('made')) await part('made', async () => {
        const word = isOMP ? 'Press' : 'Journal'; const J = L.kit.tag('u27vk2m'); const a = await actor('admin', null); let s = null;
        await sect('create', async (o) => {
            await a.page.goto('/index.php/index/en/admin/contexts'); await a.page.getByRole('link', {name: `Create ${word}`, exact: true}).click(); await a.page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(a.page); await sleep(500);
            const f = a.page.locator('form').filter({has: a.page.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill(`K2 made ${J}`); await f.locator('[id^="context-acronym-control"]').first().fill('KM'); await f.locator('[id^="context-urlPath-control"]').fill(J); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${J}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = a.page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.status = (await w).status(); await sleep(2500);
            const r = await app.api.createSubmission({tag: `${J}s`, context: J, submitter: 'admin', title: `Study ${J}`, decisions: SEND, reviewRounds: [RR({reviewers: []})]}); s = {id: r.submissionId, rounds: r.reviewRounds, ctx: J}; o.sub = r.submissionId;
        });
        await sect('window', async (o) => {
            await openWf(a, s); o.heading = await heading(a); await openAdd(a); o.emptyList = {text: await emptyText(a), names: await names(a), lines: (await form(a)).lines}; o.snap = (await snap(a, 'made-list')).name;
            await mode(a, 'enroll'); let f = await form(a); o.enroll = {masthead: f.masthead, userGroup: f.userGroup, chooser: f.chooser, types: f.types, dates: f.dates, reviewForm: f.reviewForm, lines: f.lines}; await leave(a, 'cancel');
            await openAdd(a); await mode(a, 'create'); f = await form(a); o.create = {masthead: f.masthead, userGroup: f.userGroup, chooser: f.chooser, types: f.types, lines: f.lines}; o.snap2 = (await snap(a, 'made-create')).name; await fillNew(a, {given: 'Mia', family: 'Madely', username: `${J}r`, email: `${J}r@mail.test`}); o.result = await submit(a, 'made-add'); o.mails = brief(await mails(`${J}r@mail.test`, o.result.t0, {atLeast: 2}));
            const r = await app.api.createSubmission({tag: `${J}q`, context: J, submitter: 'admin', title: `Study two ${J}`, decisions: SEND, reviewRounds: [RR({reviewers: []})]}); const s2 = {id: r.submissionId, rounds: r.reviewRounds, ctx: J}; await openWf(a, s2); await openAdd(a); o.listed = await entries(a); await pick(a, 'Mia Madely'); f = await form(a); o.search = {chooser: f.chooser, types: f.types, selected: f.selected}; o.snap3 = (await snap(a, 'made-search-form')).name;
        });
    });

    // ========================================================================================= int
    if (on('int')) await part('int', async () => {
        const c = await context('i', {...STAFF, iA: ['Ivan', 'Internal', ['internalReviewer']], iB: ['Iris', 'Internal', ['internalReviewer']], iC: ['Ike', 'Internal', ['internalReviewer']], rA: rev('Xena', 'External'), rB: rev('Xavier', 'External'), both: ['Bobby', 'Both', ['internalReviewer', 'externalReviewer']], xA: ['Uma', 'Userly', ['reader']], xB: ['Ugo', 'Userly', ['reader']]});
        const s = await submission(c, 's', {decisions: ['sendInternalReview'], participants: PART(c), reviewRounds: [{stage: 'internal', files: [file()], reviewers: []}]}); const e = await submission(c, 'e', {participants: PART(c), reviewRounds: [RR({files: [file()], reviewers: []})]});
        const a = await actor(c.u.ed, c.J); const lists = async (o, x) => { await openWf(a, x); o.heading = await heading(a); await openAdd(a); o.opening = await names(a); o.entry = (await entries(a)).slice(0, 2); o.snap = (await snap(a, `opening-${x === s ? 'int' : 'ext'}`)).name; for (const n of ['Ivan', 'Xena', 'Bobby']) o[`search ${n}`] = await type(a, n); await lp(a).getByRole('button', {name: 'Clear search phrase', exact: true}).click(); await sleep(1300); await idle(a.page); o.clearedList = await names(a); await leave(a, 'close'); };
        await sect('internal-list', (o) => lists(o, s)); await sect('external-list', (o) => lists(o, e));
        const other = async (o, x, k, label) => { await openWf(a, x); await openAdd(a); await pick(a, c.name[k]); o.result = await submit(a, label); o.reloaded = await rowsReloaded(a, x); o.assignment = assignment(x.id, c.u[k]); o.grants = grants(x.id, c.u[k]); o.mails = brief(await mails(mail(c.u[k]), o.result.t0)); const r = await actor(c.u[k], c.J); await r.page.goto(`/index.php/${c.J}/dashboard/reviewAssignments`); await idle(r.page); await sleep(1000); o.hisList = (await r.page.getByRole('row').allInnerTexts()).map((y) => flat(y, 200)); await snap(r, `${label}-his-list`); await r.page.goto(`/index.php/${c.J}/reviewer/submission/${x.id}`); await idle(r.page); o.hisReview = (await snap(r, `${label}-his-review`)).s.title; o.h1 = await r.page.locator('h1').allInnerTexts(); await r.close(); };
        await sect('external-on-internal', (o) => other(o, s, 'rA', 'ext-on-int')); await sect('internal-on-external', (o) => other(o, e, 'iA', 'int-on-ext')); await sect('internal-own', (o) => other(o, s, 'iB', 'int-own'));
        await sect('int-modes', async (o) => {
            await openWf(a, s); await openAdd(a); await pick(a, c.name.iC); let f = await form(a); o.form = {lines: f.lines, chooser: f.chooser, types: f.types, letter: f.letter, noFiles: f.noFiles}; o.snap = (await snap(a, 'int-form')).name; await leave(a, 'cancel');
            await openAdd(a); await mode(a, 'create'); f = await form(a); o.create = {userGroup: f.userGroup, masthead: f.masthead, lines: f.lines.slice(0, 30)}; const u = `${c.J}cr`; await fillNew(a, {given: 'Cora', family: 'Created', username: u, email: `${u}@mail.test`}); o.created = await submit(a, 'int-create'); o.createdMails = brief(await mails(`${u}@mail.test`, o.created.t0, {atLeast: 2}));
            await openAdd(a); await mode(a, 'enroll'); f = await form(a); o.enroll = {userGroup: f.userGroup, masthead: f.masthead}; for (const n of ['Xavier', 'Ike', 'Uma']) o[`enroll ${n}`] = await lookup(a, n); await choose(a, /Uma Userly/); o.enrolled = await submit(a, 'int-enroll'); o.roles = db(`select u.username, ugs.setting_value from user_user_groups uug join user_group_settings ugs on ugs.user_group_id=uug.user_group_id and ugs.setting_name='name' and ugs.locale='en' join users u on u.user_id=uug.user_id where u.username in ('${u}','${c.u.xA}')`);
            await openWf(a, e); await openAdd(a); await mode(a, 'enroll'); o.extEnrollIke = await lookup(a, 'Ike'); o.extGroup = (await form(a)).userGroup;
        });
        await a.close(); await sect('int-fc', async (o) => { const b = await actor(c.u.fc, c.J); await openWf(b, s); await openAdd(b); o.links = (await form(b)).controls.filter((x) => x.tag === 'a').map((x) => x.text); const t0 = Date.now(); await lp(b).locator('input.pkpSearch__input').click(); await lp(b).locator('input.pkpSearch__input').pressSequentially('Ike', {delay: 20}); await sleep(1500); o.search = {requests: listNet(b.since(t0)), dialogs: (await b.page.locator('[data-cy="dialog"]').filter({visible: true}).allInnerTexts()).map((x) => flat(x, 200))}; await b.page.locator('[data-cy="dialog"]').getByRole('button', {name: 'OK', exact: true}).first().click().catch(() => {}); await sleep(700); await pick(b, c.name.iC); o.result = await submit(b, 'int-fc'); });
    });

    // ========================================================================================= poolpage
    if (on('poolpage')) await part('poolpage', async () => {
        for (const each of [20, 32]) {
            const people = {ed: STAFF.ed, fc: STAFF.fc, au: STAFF.au}; const no = (i) => String(i).padStart(2, '0');
            for (let i = 1; i <= each; i++) { people[`i${no(i)}`] = [`In${no(i)}`, 'Poolly', ['internalReviewer']]; people[`x${no(i)}`] = [`Ex${no(i)}`, 'Poolly', ['externalReviewer']]; }
            const c = await context(`q${each}`, people); const team = [{username: c.u.ed, role: 'editor'}, {username: c.u.fc, role: 'funding'}];
            const subs = {internal: await submission(c, 'i', {decisions: ['sendInternalReview'], participants: team, reviewRounds: [{stage: 'internal', reviewers: []}]}), external: await submission(c, 'e', {participants: team, reviewRounds: [RR({reviewers: []})]})};
            const nav = (a) => lp(a).locator('nav').evaluateAll((els) => els.map((e) => [...e.querySelectorAll('button')].map((b) => `${b.innerText.trim()}${b.getAttribute('aria-current') === 'true' ? '*' : ''}${b.disabled ? ' (off)' : ''}`)));
            const a = await actor(c.u.ed, c.J);
            for (const [stage, x] of Object.entries(subs)) await sect(`${each}-${stage}`, async (o) => {
                const own = Array.from({length: each}, (_, i) => `${stage === 'internal' ? 'In' : 'Ex'}${no(i + 1)} Poolly`);
                const read = async (label) => { const n = await names(a); return {count: n.length, own: n.filter((y) => own.includes(y)).length, other: n.filter((y) => !own.includes(y)).length, names: n, empty: await emptyText(a), nav: await nav(a), snap: (await snap(a, `${each}-${stage}-${label}`)).name}; };
                const go = async (name) => { const t0 = Date.now(); await lp(a).locator('nav').getByRole('button', {name}).first().click(); await sleep(1500); await idle(a.page); return listNet(a.since(t0)); };
                await openWf(a, x); o.heading = await heading(a); await openAdd(a); o.opening = await read('opening');
                o.pages = []; for (let i = 0; i < 4; i++) { const next = lp(a).locator('nav').getByRole('button', {name: /Next/}).first(); if (!(await next.count()) || await next.isDisabled()) break; const requests = await go(/Next/); o.pages.push({requests, ...(await read(`next-${i + 1}`))}); }
                const seen = new Set([o.opening, ...o.pages].flatMap((y) => y.names)); o.ownOnNoPage = own.filter((y) => !seen.has(y));
                const one = lp(a).locator('nav').getByRole('button', {name: 'Go to Page 1', exact: true}); if (await one.count()) { const requests = await go('Go to Page 1'); o.backToOne = {requests, ...(await read('back'))}; } else o.backToOne = 'no page bar';
                if (o.ownOnNoPage.length) o.searchMissing = await type(a, o.ownOnNoPage[0]);
                await leave(a, 'close'); await openAdd(a); if (o.ownOnNoPage.length) { o.searchMissingFresh = await type(a, o.ownOnNoPage[0]); }
            });
            await a.close();
        }
    });

    // ========================================================================================= ops
    if (on('ops')) await part('ops', async () => {
        const c = await context('w', {mg: STAFF.mg, se: ['Sena', 'Sectionly', ['sectionEditor']], au: STAFF.au}); const r = await app.api.createSubmission({tag: `${c.J}s`, context: c.J, submitter: c.u.au, title: `Study ${c.J}`}); const s = {id: r.submissionId, rounds: [], ctx: c.J};
        for (const k of ['mg', 'se', 'admin']) await sect(k, async (o) => { const a = await actor(k === 'admin' ? 'admin' : c.u[k], c.J); await a.page.goto(L.wfUrl(s)); await idle(a.page); await sleep(1000); const sn = await snap(a, `workflow-${k}`); o.snap = sn.name; const t = await a.page.locator('body').innerText(); o.has = {addReviewer: /Add Reviewer/.test(t), reviewers: /Reviewers/.test(t), review: /\bReview\b/.test(t)}; o.heading = await heading(a); await a.close(); });
    });
    note(`k2.js ${PARTS.join(',')} run ${process.env.PROBE_RUN} done on ${A}`);
});
