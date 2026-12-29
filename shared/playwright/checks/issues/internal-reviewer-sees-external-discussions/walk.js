// Issue walk of docs/issues/U37-omp-internal-reviewer-sees-external-discussions-stable-3_5_0.md: on a
// press on 3.5, step 3 of an Internal Review reviewer's form shows the External Review's discussions
// and not their own. On PKP's default test dataset (a dataset fleet, harness.md "Dataset fleets"). The
// kit builds nothing. No assertions: every step is recorded, and a step that throws is kept as `threw`.
//
// MODE=steps (default; OMP), the report's Steps, on book 6 "The Information Literacy User's
//   Guide", which has three editors and no reviewer:
//   1-3 dbuskins (its Series Editor): "Add Reviewer" Julie Janssen on Internal Review, then a
//       discussion "Chapter order ir1229b" with her (main: she accepts first, since its "Add" window
//       offers only reviewers who accepted);
//   4   jjanssen: accepts, step 3, the list; when it lists the discussion (main, or the fix in), a reply;
//   5-6 "Add discussion" "Missing figure ir1229b" with David Buskins, own box as it stands; when
//       refused, David Buskins and Daniel Barnes ticked, own box unticked, "OK" again; the list;
//   7   dbuskins: the Internal Review's list, then the External Review page;
//   8   jjanssen: "Submit Review"; the list the page then shows.
// MODE=nb (OMP, OJS), the neighbour the fix must leave alone: a reviewer of the External Review (a
//   journal's Review) finds the editor's discussion on step 3, answers it, and starts one. OMP book 16
//   with gfavio, OJS submission 12 with phudson; the editor is dbarnes.
// MODE=after (OMP), on the fleet MODE=steps just left, with no reset between:
//   the link of the discussion's email opened as jjanssen, signed in and signed out; step 1's consent
//   box on another request (book 17); (3.5) after "Submit Review", where the list is the right one, a
//   discussion she saves without ticking herself; "Send to External Review" by dbuskins and that
//   stage's list as he sees it.
//
// Reset first: PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature <f> --dataset <n> --apps omp --reset
// Run: PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=<f> PROBE_AGENT=<id> node bin/probe.js omp \
//        shared/playwright/checks/issues/internal-reviewer-sees-external-discussions/walk.js
// (main: without PKP_E2E_LINE). Facts: .reports/<f>/<id>/facts-<mode>[-<run>]-omp.json
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, serverLog, sql} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'steps';
const BOOK = {id: 6, title: 'The Information Literacy User'};
const SE = {username: 'dbuskins', name: 'David Buskins'};
const ED2 = {username: 'dbarnes', name: 'Daniel Barnes'}; // the book's other editor
const RV = {username: 'jjanssen', name: 'Julie Janssen', search: 'Janssen'};
const NB = {
    omp: {id: 16, title: "A Designer's Log", rv: {username: 'gfavio', name: 'Gonzalo Favio'}},
    ojs: {id: 12, title: 'Sodium butyrate', rv: {username: 'phudson', name: 'Paul Hudson'}},
};
const ED = ED2;
const ASKED = 'Chapter order ir1229b';
const OWN = 'Missing figure ir1229b';
const UNTICKED = 'Own box unticked ir1229b';

forEachApp(async (app) => {
    if (MODE !== 'nb' ? app.name !== 'omp' : !NB[app.name]) { console.log(`[${app.name}] no such surface: not walked`); return; }
    const o = {app: app.name, line: app.line || 'main', mode: MODE};
    const since = new Date();
    const log = serverLog(app);
    const {page, close} = await launch(app);
    page.on('dialog', (d) => d.accept().catch(() => {}));
    const stages = L.watchListStage(page);
    const has = (list) => ({[ASKED]: !!list && list.includes(ASKED), [OWN]: !!list && list.includes(OWN)});
    const step = async (key, fn) => {
        const from = log.mark();
        try { o[key] = await fn(); } catch (e) {
            o[key] = {threw: L.flat(e.message, 500)};
            record(`${MODE}-${key}-threw`, await screen(page).catch(() => ({url: page.url()})));
            await shot(page, `${MODE}-${key}-threw`).catch(() => {});
        }
        const lines = log.since(from, {only: `/${app.contextPath}/`});
        if (lines && lines.length) o[`${key}_serverLog`] = lines.slice(0, 20);
        record(`facts-${MODE}`, o);
        console.log(`[${app.name} ${MODE}] ${key}`, JSON.stringify(o[key]).slice(0, 2500));
    };
    const readStep3 = async (label) => {
        const list = await L.readList(page, app);
        await L.snap(page, label);
        return {list, lists: has(list), askedFor: stages()};
    };
    try {
        if (MODE === 'nb') {
            const c = NB[app.name];
            await step('editorAsks', async () => {
                await signIn(page, ED.username, {contextPath: app.contextPath});
                const modal = await L.openFromDashboard(page, app, {title: c.title, view: 'active'});
                const heading = await L.workflowHeading(modal);
                await L.readList(page, app);
                const d = await L.addDiscussion(page, app, {subject: ASKED, message: 'Is the order of the chapters right?', tick: c.rv, own: L.is35(app) ? null : ED, label: 'nb-editor'});
                const list = await L.readList(page, app);
                await signOut(page);
                return {heading, ...d, list};
            });
            await step('reviewerStep3', async () => {
                await signIn(page, c.rv.username, {contextPath: app.contextPath});
                const opened = await L.openReview(page, app, c.title);
                await L.acceptAndGoToStep3(page);
                return {opened, ...(await readStep3('nb-reviewer-step3'))};
            });
            await step('reviewerAnswers', () => L.reply(page, app, ASKED, 'Yes, the order is right.'));
            return;
        }
        if (MODE === 'after') {
            let link = null;
            await step('mail', async () => {
                const asked = await L.mailLinks(app, {to: RV.username, subject: ASKED});
                link = (asked.links.find((l) => l[0].startsWith('#')) || [])[1];
                const out = {asked};
                for (const u of L.is35(app) ? [SE, ED2] : [SE]) out[u.username] = await L.mailLinks(app, {to: u.username, subject: OWN});
                return out;
            });
            await step('linkSignedOut', async () => {
                const out = await L.openAddress(page, link, 'after-link-signed-out');
                await page.locator('input[name="username"]').first().fill(RV.username);
                await page.locator('input[name="password"]').first().fill(`${RV.username}${RV.username}`);
                await page.locator('form#login button[type="submit"], form.cmp_form.login button[type="submit"], form[action*="signIn"] button[type="submit"]').first().click();
                await page.waitForLoadState();
                await idle(page);
                await L.sleep(1500);
                await L.snap(page, 'after-link-signed-out-then-in');
                return {...out, then: {landed: page.url(), title: await page.title(), text: L.flat(await page.locator('body').innerText(), 500)}};
            });
            await step('linkSignedIn', async () => {
                await signOut(page);
                await signIn(page, RV.username, {contextPath: app.contextPath});
                return L.openAddress(page, link, 'after-link-signed-in');
            });
            await step('consent', () => L.consentBox(page, app, 'Open Development'));
            if (!L.is35(app)) return;
            await step('completedPageUnticked', async () => {
                await L.openReview(page, app, BOOK.title);
                const before = await L.readList(page, app);
                const d = await L.addDiscussion(page, app, {subject: UNTICKED, message: 'Saved without ticking myself.', tick: SE, also: ED2, untick: RV, label: 'after-unticked'});
                const list = await L.readList(page, app);
                await L.openReview(page, app, BOOK.title);
                return {before, ...d, list, listReopened: await L.readList(page, app), askedFor: stages()};
            });
            await step('externalReview', async () => {
                await signOut(page);
                await signIn(page, SE.username, {contextPath: app.contextPath});
                let modal = await L.openFromDashboard(page, app, {title: BOOK.title, view: 'assigned-to-me'});
                const internal = await L.readList(page, app);
                const decision = await L.recordDecision(page, modal, 'Send to External Review');
                modal = await L.openFromDashboard(page, app, {title: BOOK.title, view: 'assigned-to-me'});
                stages();
                const list = await L.readList(page, app);
                await L.snap(page, 'after-external-review');
                return {internal, decision, heading: await L.workflowHeading(modal), list};
            });
            await step('stored', async () => sql(app, `select q.query_id, q.stage_id, n.title, string_agg(u.username, ',') from queries q join notes n on n.assoc_id = q.query_id and n.assoc_type = 1048586 join query_participants p on p.query_id = q.query_id join users u on u.user_id = p.user_id where q.assoc_id = ${BOOK.id} and n.title is not null group by 1, 2, 3 order by 1`));
            return;
        }
        await step('s1to3_editor', async () => {
            await signIn(page, SE.username, {contextPath: app.contextPath});
            const modal = await L.openFromDashboard(page, app, {title: BOOK.title, view: 'assigned-to-me'});
            const heading = await L.workflowHeading(modal);
            const added = await L.addReviewer(page, modal, RV);
            if (!L.is35(app)) { // main's "Add" window offers a reviewer only once they accepted
                await signOut(page);
                await signIn(page, RV.username, {contextPath: app.contextPath});
                await L.openReview(page, app, BOOK.title);
                await L.acceptAndGoToStep3(page);
                await signOut(page);
                await signIn(page, SE.username, {contextPath: app.contextPath});
                await L.openFromDashboard(page, app, {title: BOOK.title, view: 'assigned-to-me'});
            }
            await L.readList(page, app);
            const d = await L.addDiscussion(page, app, {subject: ASKED, message: 'Is the order of the chapters right?', tick: RV, own: L.is35(app) ? null : SE, label: 's3-editor'});
            const list = await L.readList(page, app);
            await L.snap(page, 's3-editor-list');
            await signOut(page);
            return {heading, added, ...d, list, askedFor: stages()};
        });
        await step('s4_reviewerStep3', async () => {
            await signIn(page, RV.username, {contextPath: app.contextPath});
            const opened = await L.openReview(page, app, BOOK.title);
            if (L.is35(app)) await L.acceptAndGoToStep3(page);
            return {opened, ...(await readStep3('s4-reviewer-step3'))};
        });
        if (o.s4_reviewerStep3.lists && o.s4_reviewerStep3.lists[ASKED]) {
            await step('s4_reply', () => L.reply(page, app, ASKED, 'Yes, the order is right.'));
            await step('s4_reopen', async () => {
                await L.openReview(page, app, BOOK.title);
                return readStep3('s4-reviewer-after-reply');
            });
        }
        await step('s5to6_reviewerAdds', async () => {
            const d = await L.addDiscussion(page, app, {subject: OWN, message: 'Figure 3 is missing. Can you send it?', tick: SE, own: RV, retick: [SE, ED2], label: 's5-reviewer'});
            return {...d, after: await readStep3('s6-reviewer-list')};
        });
        await step('s7_editorReads', async () => {
            await signOut(page);
            await signIn(page, SE.username, {contextPath: app.contextPath});
            const modal = await L.openFromDashboard(page, app, {title: BOOK.title, view: 'assigned-to-me'});
            const out = {heading: await L.workflowHeading(modal), ...(await readStep3('s7-editor-internal'))};
            await modal.getByRole('navigation').getByText('External Review', {exact: true}).first().click();
            await idle(page);
            await L.sleep(1000);
            await L.snap(page, 's7-editor-external');
            out.external = {heading: await L.workflowHeading(modal), text: L.flat(await modal.innerText(), 900), askedFor: stages()};
            await signOut(page);
            return out;
        });
        await step('s8_reviewerSubmits', async () => {
            await signIn(page, RV.username, {contextPath: app.contextPath});
            await L.openReview(page, app, BOOK.title);
            const onStep3 = await readStep3('s8-reviewer-step3-again');
            const done = await L.submitReview(page);
            return {onStep3, ...done, ...(await readStep3('s8-reviewer-completed'))};
        });
        if (L.is35(app)) await step('stored', async () => sql(app, `select q.query_id, q.stage_id, n.title from queries q join notes n on n.assoc_id = q.query_id and n.assoc_type = 1048586 where q.assoc_id = ${BOOK.id} and n.title is not null order by q.query_id`));
        await step('mail', async () => {
            const out = {};
            for (const [who, subj] of [[RV, ASKED], [SE, OWN]]) {
                const m = await app.fleetMail.find({to: `${who.username}@mailinator.com`, since, subject: subj}).catch((e) => ({none: L.flat(e.message, 200)}));
                out[subj] = m && m.none ? m : {subject: m.Subject || m.subject, text: L.flat(m.Snippet, 700)};
            }
            return out;
        });
    } finally {
        record(`facts-${MODE}`, o);
        await idle(page).catch(() => {});
        await close();
    }
});
