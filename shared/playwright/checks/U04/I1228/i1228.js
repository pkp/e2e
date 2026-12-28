// U04 claim check, housekeeping chunk I1228 (2026-12-28): seven incidentals rows sighted on `stable-3_5_0` (the build-out's
// checks lines/stable-3_5_0/shared/playwright/checks/U04-stable-3_5_0/K1..K4 and U06-stable-3_5_0/K3), settled on `main` in OJS,
// OMP and OPS. Spec docs/specs/U04-orcid-integration.md: Actors, Fields, Rules 1, 4, 5, 6b, 6c, 7, 8, 9, 11, 12, 13, 15; register
// A1, A5, A8, A14, A18, A19, A29; the contributor form of U41. Report .reports/U04/cc-I1228.md.
//
// Every part seeds its own scratch contexts (tag u04i1228…) on the fleet, then drives them on the check's own copy of the install
// (lib.js `bench`: the kit's ownServer(), its [proxy] at orcid-stub.js, job_runner Off, an empty queue), so no other agent's queue
// run, contexts or site settings are touched. Beside this file: lib.js (helpers), orcid-stub.js (ORCID's stand-in, started here).
// PART= (comma separated; default: all). Run each twice, PROBE_RUN=r1 then r2, one app per call, in the background:
//   PROBE_FEATURE=U04 PROBE_AGENT=ccI1228 PROBE_RUN=r1 PART=queue,revoked bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <app> shared/playwright/checks/U04/I1228/i1228.js
//   queue     the request email waiting: a contributor corrected, one removed; the same with page requests working the queue;
//             the first of two links; "View Failed Jobs".
//   revoked   member API, ORCID refusing the work with 401 (invalid_token): publish, publish again; {OJS} a review.
//   popup     the profile's sign-in: completed, over an unsaved change, "Deny" with and without an iD, credentials refused;
//             "Delete" with "Given Name" empty.
//   register  the Register page's sign-in over typed boxes (full record, name-only record, empty boxes), "Deny", record refused,
//             the form back with a mistake (with and without the sign-in), then registered.
//   review    {OJS OMP} "Send Review To ORCID" per level; ORCID off; {OJS} with and without "Online ISSN"; the reviewer's
//             re-authorization email answered "Deny" and "Authorize", each link opened again.
//   accept    {OJS OMP} "Accept Submission" ({OMP} Internal and External), "Accept and Skip Review", the email toggle on and off;
//             a contributor corrected while that email waits.
//   roles     the Contributors list per level, with and without the "Permissions" box; an Author given it; request and removal kept
//             without "Save".
//   refused   the five refusals of "Request verification" and "Delete"; "Save" on a contributor removed meanwhile, ORCID on and off.
//   off       ORCID off and on again: the settings, the contributor form, the item's page, "Add Reviewer", the Reviewers table, the
//             two public pages.
//   redirect  Administration › Site Settings › "ORCID" › "Custom Redirect Base URL": ftp://, no scheme, https://.
//   wizard    the invitation's "Verify ORCID iD" with ORCID out of reach, failing, refusing, denied, and answering.
//   locales   a read of lib/pkp/locale/*/user.po: the languages of A8's line and of A29's image (each address requested once).
// Facts: .reports/U04/ccI1228/facts-<part>-<run>-<app>.json; screens <part>-<name>-<run>-<app>.json/.png; what the stand-in got
// orcid-requests-<parts>-<run>-<app>.jsonl. The script records, the reader judges.
const fs = require('fs');
const path = require('path');
const {forEachApp, screen, loc, idle, tag, signOut} = require('../../../probe');
const L = require('./lib.js');

const {T, ID1, ID2, N2, ORCID_SITE, sleep, flat, rel, hide, lines, lit} = L;
const ALL = ['queue', 'revoked', 'popup', 'register', 'review', 'accept', 'roles', 'refused', 'off', 'redirect', 'wizard', 'locales'];
const PARTS = (process.env.PART || ALL.join(',')).split(',');
const RUN = process.env.PROBE_RUN || 'r0';

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const S = L.seeds(app); const {user, mk, mkSub} = S;
    const want = (p) => PARTS.includes(p) && !(isOPS && ['review', 'accept'].includes(p));
    const D = {}; // part → its seeds
    const author = (t, x = {}) => user(`${t}au`, 'author', {givenName: 'Nia', familyName: 'Noid', ...x});
    const issue = isOJS ? {issues: [{volume: 1, number: '1', year: 2026, published: true}]} : {};
    const t_ = (k) => tag(`u04i1228${k}`);

    // ================================================================================================ seeds
    if (want('queue')) {
        const t = t_('q'); await mk(t, {orcid: {apiType: 'publicSandbox'}, users: [user(`${t}mg`, 'manager'), author(t)]});
        D.queue = {t, s: await mkSub(t, 'a', `${t}au`, {}, [['Edited', 'Queue'], ['Gone', 'Queue'], ['Twice', 'Queue'], ['Late', 'Queue'], ['Leaver', 'Queue']])};
    }
    if (want('revoked')) {
        const t = t_('v'); const live = {author: {orcid: ID1, orcidIsVerified: true}};
        await mk(t, {orcid: {apiType: 'memberSandbox', city: 'Burnaby'}, context: {country: 'CA'}, ...issue, ...(isOJS ? {onlineIssn: '0378-5955', publisherInstitution: 'I1228'} : {}),
            users: [user(`${t}mg`, 'manager'), author(t), ...(isOPS ? [] : [user(`${t}rv`, 'externalReviewer', {givenName: 'Vera', orcid: ID2, orcidIsVerified: true})])]});
        D.revoked = {t, s: await mkSub(t, 'a', `${t}au`, live), ok: await mkSub(t, 'b', `${t}au`, live)};
        if (isOJS) D.revoked.r = await mkSub(t, 'r', `${t}au`, {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: `${t}rv`, status: 'completed'}]}]});
    }
    if (want('popup')) {
        const t = t_('p'); const noid = ['ok', 'typed', 'deny', 'refused']; const v = {orcid: ID1, orcidIsVerified: true};
        await mk(t, {orcid: {apiType: 'publicSandbox'}, users: [...noid.map((k) => user(`${t}${k}`, 'reader', {givenName: 'Nia'})), user(`${t}udeny`, 'author', {givenName: 'Ulf', orcid: ID1, orcidIsVerified: false}),
            user(`${t}empty`, 'reader', {givenName: 'Vera', ...v}), user(`${t}full`, 'reader', {givenName: 'Vera', ...v})]});
        D.popup = {t};
    }
    if (want('register')) { const t = t_('g'); await mk(t, {orcid: {apiType: 'publicSandbox'}, users: [user(`${t}mg`, 'manager')]}); D.register = {t}; }
    const REV = (t) => [{username: `${t}rv`, status: 'completed'}, {username: `${t}ri`, status: 'accepted'}, {username: `${t}rn`, status: 'completed'}];
    const cast = (t) => [user(`${t}mg`, 'manager'), user(`${t}ed`, 'editor'), user(`${t}se`, 'sectionEditor'), user(`${t}sb`, ['sectionEditor', 'externalReviewer']), user(`${t}fu`, 'funding'), user(`${t}fb`, ['funding', 'externalReviewer']), author(t),
        user(`${t}rv`, 'externalReviewer', {givenName: 'Vera', orcid: ID1, orcidIsVerified: true}), user(`${t}ri`, 'externalReviewer', {givenName: 'Ivo', orcid: ID2, orcidIsVerified: true}), user(`${t}rn`, 'externalReviewer', {givenName: 'Nell'})];
    const member = {apiType: 'memberSandbox', city: 'Burnaby'};
    if (want('review')) {
        D.review = {};
        const j = async (k, {issn = true, orcid = member} = {}) => { const t = t_(k); await mk(t, {orcid, context: {country: 'CA'}, ...(isOJS ? {publisherInstitution: 'I1228 Institute', ...(issn ? {onlineIssn: '0378-5955'} : {})} : {}), users: cast(t)});
            const s = await mkSub(t, 'a', `${t}au`, {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: REV(t)}], participants: [{username: `${t}se`, role: 'sectionEditor'}, {username: `${t}sb`, role: 'sectionEditor'}, {username: `${t}fu`, role: 'funding'}, {username: `${t}fb`, role: 'funding'}]}); return {t, s}; };
        D.review.levels = await j('l'); D.review.off = await j('o');
        if (isOJS) {
            D.review.noissn = await j('n', {issn: false});
            for (const k of ['deny', 'authorize']) { const x = await j(k[0]); S.q(`update user_settings set setting_value='/authenticate' where setting_name='orcidAccessScope' and user_id=(select user_id from users where username='${x.t}rv')`); D.review[k] = x; }
        }
    }
    if (want('accept')) {
        D.accept = [];
        for (const [k, on] of [['on', true], ['off', false]]) {
            const t = t_(on ? 'c' : 'f'); await mk(t, {orcid: {apiType: 'publicSandbox', sendMailToAuthorsOnPublication: on}, users: [user(`${t}mg`, 'manager'), author(t)]});
            const people = [['Cora', 'Noid'], ['Ulf', 'Unproven', 'unauth', {id: ID2}], ['Vera', 'Verified', 'live']];
            const c = {k, t, subs: []}; const add = async (name, label, spec) => c.subs.push({name, label, s: await mkSub(t, name, `${t}au`, spec, people)});
            if (isOMP) await add('internal', 'Accept Submission', {decisions: ['sendInternalReview'], reviewRounds: [{}]});
            await add('external', 'Accept Submission', {decisions: ['sendExternalReview'], reviewRounds: [{}]});
            await add('skip', 'Accept and Skip Review', {});
            D.accept.push(c);
        }
    }
    if (want('roles')) {
        const t = t_('r'); const asst = isOPS ? 'editorialBoardMember' : 'copyeditor';
        const people = [['mg', 'manager'], ...(isOPS ? [] : [['ed', 'editor'], ['pe', 'productionEditor']]), ['se', 'sectionEditor'], ['sn', 'sectionEditor'], ['sx', 'sectionEditor'], ['as', asst], ['an', asst], ['au', 'author'], ['ax', 'author'], ...(isOPS ? [] : [['rv', 'externalReviewer']]), ['rd', 'reader']];
        await mk(t, {orcid: {apiType: 'publicSandbox'}, users: people.map(([k, r]) => user(`${t}${k}`, r, {givenName: `P${k}`})), ...(isOPS ? {roles: {editorialBoardMember: {stages: {production: true}}}} : {})});
        const participants = [{username: `${t}se`, role: 'sectionEditor'}, {username: `${t}sn`, role: 'sectionEditor', canChangeMetadata: false}, {username: `${t}as`, role: asst, canChangeMetadata: true}, {username: `${t}an`, role: asst, canChangeMetadata: false}];
        const dec = isOPS ? {} : {decisions: ['skipExternalReview']}; const two = [['Rory', 'Noid'], ['Ivo', 'Withid', 'live', {id: ID2}]];
        D.roles = {t, people, s: await mkSub(t, 'm', `${t}au`, {participants, ...dec}, two), plain: await mkSub(t, 'n', `${t}au`, {}, two),
            granted: await mkSub(t, 'g', `${t}au`, {participants: [{username: `${t}au`, role: 'author', canChangeMetadata: true}]}, two), ungranted: await mkSub(t, 'u', `${t}au`, {participants: [{username: `${t}au`, role: 'author', canChangeMetadata: false}]}, two)};
    }
    if (want('refused')) {
        const t = t_('x'), f = t_('y'); const people = (u) => [user(`${u}mg`, 'manager'), user(`${u}m2`, 'manager', {givenName: 'Mona'}), user(`${u}se`, 'sectionEditor', {givenName: 'Sela', familyName: 'Edits'}), author(u)];
        await mk(t, {orcid: {apiType: 'publicSandbox'}, users: people(t)}); await mk(f, {users: people(f)});
        D.refused = {t, f, subs: {}};
        for (const k of ['signedOut', 'sessionGone', 'orcidOff', 'removed', 'rightLost']) for (const what of ['request', 'delete']) {
            D.refused.subs[`${k}-${what}`] = await mkSub(t, `${k.slice(0, 2).toLowerCase()}${what[0]}`, `${t}au`, {participants: [{username: `${t}se`, role: 'sectionEditor'}]}, [['Rory', 'Person', what === 'request' ? 'none' : 'live']]);
        }
        D.refused.save = await mkSub(t, 'sv', `${t}au`, {}, [['Rory', 'Person']]); D.refused.saveOff = await mkSub(f, 'sv', `${f}au`, {}, [['Rory', 'Person']]);
    }
    if (want('off')) {
        const t = t_('z'); const v = {orcid: ID1, orcidIsVerified: true};
        await mk(t, {orcid: {apiType: 'memberSandbox', city: 'Burnaby', sendMailToAuthorsOnPublication: true}, context: {country: 'CA'}, ...issue, users: [user(`${t}mg`, 'manager'), author(t, {givenName: 'Vera', familyName: 'Verified'}),
            ...(isOPS ? [] : [user(`${t}rv`, 'externalReviewer', {givenName: 'Rhea', familyName: 'Referee', ...v}), user(`${t}ru`, 'externalReviewer', {givenName: 'Uma', familyName: 'Unproven', orcid: ID2, orcidIsVerified: false}), user(`${t}rn`, 'externalReviewer', {givenName: 'Nell', familyName: 'Noid'}), user(`${t}ra`, 'externalReviewer', {givenName: 'Rhona', familyName: 'Seated', ...v})])]});
        D.off = {t, w: await mkSub(t, 'w', `${t}au`, {}, [['Vic', 'Withid', 'live'], ['Ulf', 'Unproven', 'unauth', {id: ID2}]]), pub: await mkSub(t, 'p', `${t}au`, {published: true, author: v, ...(isOJS ? {issue: {volume: 1, number: '1', year: 2026}} : {})})};
        if (!isOPS) D.off.rev = await mkSub(t, 'r', `${t}au`, {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: `${t}ra`, status: 'completed'}]}]});
    }
    if (want('redirect')) { const t = t_('b'); await mk(t, {orcid: {apiType: 'publicSandbox'}, users: [user(`${t}rd`, 'reader')]}); D.redirect = {t}; }
    if (want('wizard')) { const t = t_('w'); await mk(t, {orcid: {}, users: [user(`${t}mg`, 'manager', {givenName: 'Maya'}), user(`${t}nov`, 'author', {givenName: 'Noah', familyName: 'Noorcid'})]}); D.wizard = {t}; }

    const K = await L.bench(app, {run: RUN}); const own = K.app;
    const {q, B, snap, enter, step, fact, mark, work, mails, brief, answer, openList, openEdit, read, press, fill, saveForm, closeForm} = K;
    const at = (ctx, p) => own.url(`/index.php/${ctx}/en/${p}`);
    const go = async (p, fn) => { if (want(p)) await K.part(p, () => fn(D[p])); };
    try {
        const {openMenu} = require('../../../support/menus.js');
        const manager = (page) => page.locator('[data-cy="reviewer-manager"]').first();
        // ============================================================================================ queue
        await go('queue', async ({t, s}) => {
            const page = await B(), v = await B(); await enter(page, `${t}mg`, t); const m0 = mark();
            const ask = async (who, control = 'Request verification') => { await openList(page, t, s); const d = await openEdit(page, who); const r = await press(page, d, control, 'Yes', `${who}-asked`); await closeForm(page, d); return {sent: r.sent, field: r.field, windows: r.windows, notices: r.notices, waiting: K.queued(m0).length}; };
            const correct = async (who, family, email) => { const d = await openEdit(page, who); await fill(d, {family, email}); return saveForm(page, d, `${who}-corrected`); };
            const shown = async (who, name) => { const l = await openList(page, t, s); const o = {rows: l.rows.map((x) => x.text)}; const has = l.rows.some((x) => x.text.includes(who)); if (has) { const e = await openEdit(page, who); await snap(page, name); o.family = await e.locator('input[name="familyName-en"]').inputValue(); o.email = await e.locator('input[name="email"]').inputValue(); await closeForm(page, e); } return o; };
            await step('corrected while it waits', async () => ({ask: await ask('Edited'), save: await correct('Edited', 'Rewritten', `${t}new@mail.test`), rows: (await K.listFacts(page)).rows.map((x) => x.text), stored: K.authorNow(s.ids.Edited), reload: await shown('Edited', 'Edited-before')}));
            await step('removed while it waits', async () => ({ask: await ask('Gone'), removed: await K.removeContributor(page, 'Gone'), stored: K.authorNow(s.ids.Gone)}));
            await step('the queue worked', async () => ({work: await work(m0), oldAddress: brief(await mails(s.mail.Edited, m0)), newAddress: brief(await mails(`${t}new@mail.test`, m0)), removed: brief(await mails(s.mail.Gone, m0)), edited: K.authorNow(s.ids.Edited), gone: K.authorNow(s.ids.Gone), screen: await shown('Edited', 'Edited-after'), goneRow: (await K.listFacts(page)).rows.map((x) => x.text)}));
            await step('failed jobs screen', () => K.failedScreen('failed-jobs'));
            await step('two emails', async () => { const m = mark(); await ask('Twice'); await work(m); const second = await ask('Twice', 'Resend Verification Email'); await work(m); const l = await mails(s.mail.Twice, m); return {second: second.sent, mails: brief(l), first: l[0] && await K.follow(v, l[0].link, 'authorize', 'first-link'), afterFirst: K.authorOrcid(s.ids.Twice), newest: l[1] && await K.follow(v, l[1].link, 'authorize', 'newest-link'), afterNewest: K.authorOrcid(s.ids.Twice)}; });
            // the other end: the queue worked by page requests, as out of the box
            await step('page requests work the queue', async () => {
                await K.runner(true); const m = mark(); const settle = async () => { for (let i = 0; i < 15 && Number(q('select count(*) from jobs')); i++) { await page.request.get(at(t, 'about')).catch(() => {}); await sleep(1500); } return Number(q('select count(*) from jobs')); };
                const late = await ask('Late'); const left1 = await settle(); const save = await correct('Late', 'Rewritten', `${t}late2@mail.test`); await settle();
                const leaver = await ask('Leaver'); const left2 = await settle(); const removed = await K.removeContributor(page, 'Leaver'); await settle();
                const o = {late, left1, save, leaver, left2, removed, lateNow: K.authorNow(s.ids.Late), lateScreen: await shown('Late', 'Late-after'), mails: {late: brief(await mails(s.mail.Late, m)), leaver: brief(await mails(s.mail.Leaver, m))}, failed: K.failed(m)}; await K.runner(false); return o;
            });
        });

        // ============================================================================================ revoked
        await go('revoked', async ({t, s, ok, r}) => {
            const page = await B(); await enter(page, `${t}mg`, t); const who = (x) => K.authorOrcid(x.first);
            await step('control: ORCID takes the work', async () => { const m = mark(); const p = await K.publish(page, t, ok, 'ok'); const queued = K.queued(m); return {p, queued, work: await work(m), after: who(ok)}; });
            await answer({work: '401', review: '401'});
            await step('published, refused', async () => { const m = mark(); const p = await K.publish(page, t, s, 'refused'); const queued = K.queued(m); return {before: who(s), p, queued, work: await work(m), after: who(s)}; });
            await step('unpublished and published again', async () => { const m0 = mark(); const off = await K.unpublish(page, t, s); const w0 = await work(m0); const m = mark(); const p = await K.publish(page, t, s, 'refused-again'); const queued = K.queued(m); return {off, w0, p, queued, work: await work(m), after: who(s)}; });
            if (r) for (const n of [1, 2]) await step(`review sent, refused ${n}`, async () => { const x = await sendReview(page, t, r, 'Vera', `review-${n}`); const w = await work(x.m); delete x.m; return {...x, work: w, reviewer: K.userOrcid(`${t}rv`)}; });
            await step('failed jobs screen', () => K.failedScreen('failed-jobs'));
            await answer({work: 'ok', review: 'ok'});
        });

        // ============================================================================================ popup
        const idForm = (page) => page.locator('form#identityForm');
        async function identity(page, ctx, name) { await page.goto(at(ctx, 'user/profile')); await idForm(page).waitFor({timeout: T}); await idle(page); if (name) await snap(page, name); return block(page); }
        const block = (page) => idForm(page).evaluate((f) => { const vis = (e) => e.getClientRects().length > 0; const t = (e) => e.innerText.replace(/\s+/g, ' ').trim(); const b = f.querySelector('.orcid_container');
            return {present: !!b && vis(b), text: b ? t(b) : null, buttons: b ? [...b.querySelectorAll('button')].filter(vis).map(t) : [], givenName: (f.querySelector('input[name^="givenName"]') || {}).value, errors: [...f.querySelectorAll('.error, label.error, .pkp_form_error')].filter(vis).map(t).filter(Boolean)}; });
        /** A control that opens ORCID's sign-in pressed, ORCID's page answered, the return read. */
        async function orcid(page, control, reply, name) {
            const [pop] = await Promise.all([page.waitForEvent('popup', {timeout: T}), control.click()]);
            for (let i = 0; i < 40 && !ORCID_SITE.test(pop.url()); i++) await sleep(250);
            await pop.locator(`#${reply}`).waitFor({timeout: T}); const errors = []; pop.on('pageerror', (e) => errors.push(flat(e.message, 200)));
            const landed = page.context().waitForEvent('response', {predicate: (r) => /\/orcid\/authorizeOrcid/.test(r.url()), timeout: 60_000}).catch(() => null); const n = K.got().length;
            await pop.locator(`#${reply}`).click({noWaitAfter: true}).catch(() => {}); const r = await landed;
            for (let i = 0; i < 12 && !pop.isClosed(); i++) await sleep(500);
            const out = {reply, status: r && r.status(), popup: pop.isClosed() ? 'closed' : 'open'};
            if (!pop.isClosed()) { out.popupText = flat(await pop.locator('body').innerText().catch(() => null), 200); out.popupScript = errors; }
            await idle(page); await sleep(1500); out.notices = (await snap(page, name)).notices; out.orcidGot = K.gotShort(n);
            if (!pop.isClosed()) await pop.close().catch(() => {});
            return out;
        }
        const connect = (scope) => scope.locator('#connect-orcid-button');
        await go('popup', async ({t}) => {
            const page = await B(); const given = () => idForm(page).locator('input[name^="givenName"]').first();
            const signin = (who, reply, o, {typed} = {}) => step(`${who}: ${reply}`, async () => { await answer(o); await enter(page, `${t}${who}`, t); const was = await identity(page, t); if (typed) { await given().fill(typed); await page.keyboard.press('Tab'); } const d = K.state.dialogs.length; const r = await orcid(page, connect(idForm(page)), reply, who); const tab = await block(page); return {was: was.text, ...r, asked: K.state.dialogs.slice(d), tab, reload: await identity(page, t, `${who}-reload`), stored: K.userOrcid(`${t}${who}`)}; });
            await signin('ok', 'authorize', {}); await signin('typed', 'authorize', {}, {typed: 'NiaChanged'});
            await signin('deny', 'deny', {}); await signin('udeny', 'deny', {}); await signin('refused', 'authorize', {token: '401'});
            await answer();
            for (const [who, name] of [['empty', ''], ['full', null]]) await step(`Delete, given name ${name === '' ? 'empty' : 'as stored'}`, async () => {
                await enter(page, `${t}${who}`, t); const was = await identity(page, t); if (name !== null) { await given().fill(name); await page.keyboard.press('Tab'); }
                await loc(page, 'Identity tab: "Delete" beside a verified iD', idForm(page).locator('#deleteOrcidButton'));
                await idForm(page).locator('#deleteOrcidButton').click(); const w = page.getByRole('dialog').filter({hasText: 'Are you sure you want to remove this ORCID?'}).last(); await w.waitFor({timeout: T}); await sleep(300); const m = mark(); const posts = []; const on = (r) => { if (r.request().method() === 'POST') posts.push(`${r.status()} ${hide(r.url()).slice(0, 120)}`); }; page.on('response', on);
                await w.getByRole('button', {name: 'OK', exact: true}).click(); await idle(page); await sleep(1500); page.off('response', on); const s = await snap(page, `delete-${who}`);
                return {was: was.text, posts, notices: s.notices, windows: await K.windows(page), tab: await block(page), queued: K.queued(m), reload: await identity(page, t, `delete-${who}-reload`), stored: K.userOrcid(`${t}${who}`)};
            });
        });

        // ============================================================================================ register
        await go('register', async ({t}) => {
            let page = await B(); const reg = () => page.locator('form#register');
            const open = async () => { await page.goto(at(t, 'user/register')); await reg().waitFor({timeout: T}); await idle(page); };
            const see = () => reg().evaluate((f) => { const vis = (e) => e.getClientRects().length > 0; const t = (e) => e.innerText.replace(/\s+/g, ' ').trim(); const v = (n) => { const e = f.querySelector(`[name="${n}"]`); return e ? e.value : '(no field)'; }; const fs0 = f.querySelector('fieldset');
                return {connect: [...f.querySelectorAll('#connect-orcid-button')].map((b) => (vis(b) ? t(b) : '(hidden)')), linksAbove: [...f.querySelectorAll('a')].filter((a) => fs0 && (a.compareDocumentPosition(fs0) & 4)).map((a) => `"${t(a)}" ${vis(a) ? 'shown' : 'not visible'} -> ${a.getAttribute('href').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '')}`), orcid: v('orcid'), givenName: v('givenName'), familyName: v('familyName'), affiliation: v('affiliation'), country: v('country'), email: v('email'), errors: [...f.querySelectorAll('.pkp_form_error, #formErrors li, .error')].filter(vis).map(t)}; });
            const put = async (o) => { for (const [k, v] of Object.entries(o)) { const c = reg().locator(`[name="${k}"]`); if (k === 'country') await c.selectOption(v); else await c.fill(v); } const p = reg().locator('input[name="privacyConsent"]'); if (await p.count()) await p.check(); };
            const submit = async (name) => { await reg().getByRole('button', {name: 'Register', exact: true}).click(); await page.waitForLoadState('load').catch(() => {}); await idle(page); await snap(page, name); return {at: rel(page.url()), form: (await reg().count()) ? await see() : null, headings: (await page.locator('h1, h2').allInnerTexts()).map((x) => flat(x, 80)).filter(Boolean)}; };
            const TYPED = {givenName: 'Typed', familyName: 'Visitor', email: `typed-${t}@mail.test`, affiliation: 'Typed Place', country: 'DE'};
            for (const [k, o, reply, typed] of [['full over typed', {}, 'authorize', TYPED], ['name-only over typed', {record: 'sparse'}, 'authorize', TYPED], ['full over empty', {}, 'authorize', null], ['deny', {}, 'deny', TYPED], ['record refused', {record: '404'}, 'authorize', TYPED], ['credentials refused', {token: '401'}, 'authorize', TYPED]])
                await step(k, async () => { await answer(o); await open(); if (typed) await put(typed); const before = await see(); const p = await orcid(page, connect(reg()), reply, k.replace(/ /g, '-')); return {before, ...p, after: await see()}; });
            await step('registered after the sign-in, no mistake', async () => { await answer({record: 'sparse', orcid: N2}); page = await B(); await open(); await orcid(page, connect(reg()), 'authorize', 'straight-signin'); const u = `${t}c`; await put({...TYPED, email: `${u}@mail.test`, username: u, password: `Pass${u}`, password2: `Pass${u}`}); const done = await submit('straight-done'); return {done: {at: done.at, headings: done.headings, form: done.form}, stored: K.userOrcid(u), profile: await identity(page, t, 'straight-profile')}; });
            for (const [k, signedIn] of [['mistake after the sign-in', true], ['mistake without a sign-in', false]]) await step(k, async () => { page = await B();
                await answer({record: 'sparse', orcid: N2}); await open(); if (signedIn) await orcid(page, connect(reg()), 'authorize', `mistake-${signedIn}-signin`);
                const u = `${t}${signedIn ? 'a' : 'b'}`; const mine = {...TYPED, email: `${u}@mail.test`, username: u}; await put({...mine, password: `Pass${u}`, password2: 'Different1'}); const back = await submit(`mistake-${signedIn}-back`);
                await put({password: `Pass${u}`, password2: `Pass${u}`}); const done = await submit(`mistake-${signedIn}-done`); return {back, done: {at: done.at, headings: done.headings}, stored: K.userOrcid(u), profile: await identity(page, t, `mistake-${signedIn}-profile`)};
            });
            await answer();
        });

        // ============================================================================================ review
        async function openReviewers(page, ctx, s) { await page.goto('about:blank'); await page.goto(K.wf(ctx, s)); const there = await manager(page).waitFor({timeout: T}).then(() => true, () => false); await idle(page); await sleep(700); return there; }
        async function rowMenu(page, n) { const row = manager(page).getByRole('row').filter({hasText: n}).first(); const text = flat(await row.innerText(), 160); const more = row.getByRole('button', {name: 'More Actions'}); if (!(await more.count())) return {row: text, entries: null}; await more.click(); await openMenu(page).waitFor({timeout: T}); await sleep(200); const entries = (await openMenu(page).getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 60)); await openMenu(page).press('Escape'); await sleep(300); return {row: text, entries}; }
        async function sendReview(page, ctx, s, n, name) {
            await openReviewers(page, ctx, s); const m = mark(); const calls = []; const on = (r) => { if (/sendToOrcid/i.test(r.url())) calls.push(r.text().catch(() => '').then((b) => `${r.status()} ${flat(b, 160)}`)); }; page.on('response', on);
            await manager(page).getByRole('row').filter({hasText: n}).first().getByRole('button', {name: 'More Actions'}).click(); await openMenu(page).waitFor({timeout: T}); const item = openMenu(page).getByRole('menuitem', {name: 'Send Review To ORCID', exact: true}); if (!(await item.count())) { page.off('response', on); return {offered: false, m}; } await item.click();
            const w = page.getByRole('dialog', {name: 'Send Review To ORCID'}).last(); await w.waitFor({timeout: T}); await sleep(300); const question = flat(await w.innerText(), 200); await w.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1200); await idle(page); const a = await snap(page, name); const windows = await K.windows(page); await K.okAll(page); await sleep(4500); const b = await screen(page); page.off('response', on);
            return {offered: true, question, calls: await Promise.all(calls), windows, notices: [...(a.notices || []), ...(b.notices || [])], queued: K.queued(m), m};
        }
        const finish = async (x) => { const m = x.m; delete x.m; return {...x, work: await work(m)}; };
        await go('review', async (R) => {
            const page = await B(), v = await B(); const {t, s} = R.levels;
            for (const [k, u] of [['admin', 'admin'], ['manager', `${t}mg`], ['editor', `${t}ed`], ['sectionEditor', `${t}se`], ['sectionEditorAndReviewer', `${t}sb`], ['assistant', `${t}fu`], ['assistantAndReviewer', `${t}fb`]]) await step(k, async () => {
                await enter(page, u, t); if (!(await openReviewers(page, t, s))) return {panel: false, text: flat((await snap(page, `${k}-none`)).text.dialog, 300)}; await snap(page, `${k}-table`);
                const menus = {}; for (const n of ['Vera', 'Ivo', 'Nell']) menus[n] = await rowMenu(page, n); return {menus, complete: await finish(await sendReview(page, t, s, 'Vera', `${k}-sent`)), incomplete: await finish(await sendReview(page, t, s, 'Ivo', `${k}-sent-incomplete`))};
            });
            await step('ORCID off', async () => { const o = R.off; await enter(page, `${o.t}mg`, o.t); const off = (await K.setOrcidOn(page, o.t, false, 'off-tab')).status; await openReviewers(page, o.t, o.s); return {off, menu: await rowMenu(page, 'Vera'), sent: await finish(await sendReview(page, o.t, o.s, 'Vera', 'off-sent'))}; });
            if (!isOJS) return;
            await step('no Online ISSN', async () => { const o = R.noissn; await enter(page, `${o.t}mg`, o.t); return finish(await sendReview(page, o.t, o.s, 'Vera', 'noissn-sent')); });
            for (const reply of ['deny', 'authorize']) await step(`re-authorization, ${reply}`, async () => {
                await answer({scope: 'member'}); const o = R[reply]; await enter(page, `${o.t}mg`, o.t); const sent = await sendReview(page, o.t, o.s, 'Vera', `scope-${reply}-sent`); const m = sent.m; const out = {sent: await finish(sent)}; const l = await mails(`${o.t}rv@mail.test`, m, {body: true}); out.mail = l.map((x) => ({subject: x.subject, text: x.text}));
                const link = (l.find((x) => x.link) || {}).link; if (!link) return out; out.before = K.userOrcid(`${o.t}rv`); let m2 = mark(); out.first = await K.follow(v, link, reply, `scope-${reply}-first`).catch((e) => ({error: flat(e.message, 200)})); out.afterFirst = {rows: K.userOrcid(`${o.t}rv`), work: await work(m2)};
                m2 = mark(); out.second = await K.follow(v, link, 'authorize', `scope-${reply}-second`).catch((e) => ({error: flat(e.message, 200)})); out.afterSecond = {rows: K.userOrcid(`${o.t}rv`), work: await work(m2)}; await answer(); return out;
            });
        });

        // ============================================================================================ accept
        await go('accept', async (list) => {
            for (const c of list) {
                const page = await B(); await enter(page, `${c.t}mg`, c.t);
                for (const x of c.subs) await step(`toggle ${c.k}: ${x.name}`, async () => {
                    const m = mark(); const decision = await K.decide(page, c.t, x.s, x.label, `${c.k}-${x.name}`); const queued = K.queued(m); const out = {decision, queued};
                    if (c.k === 'on' && x.name === 'external') { await openList(page, c.t, x.s); const d = await openEdit(page, 'Cora'); await fill(d, {family: 'Rewritten'}); out.corrected = {save: (await saveForm(page, d, 'accept-corrected')).sent, stored: K.authorNow(x.s.ids.Cora)}; }
                    out.work = await work(m); const to = {...x.s.mail, submitter: `${c.t}au@mail.test`}; out.mails = {}; for (const [k, e] of Object.entries(to)) out.mails[k] = brief(await mails(e, m)).filter((y) => /ORCID/.test(y)); if (out.corrected) out.corrected.after = K.authorNow(x.s.ids.Cora); return out;
                });
            }
        });

        // ============================================================================================ roles
        await go('roles', async ({t, people, s, plain, granted, ungranted}) => {
            const page = await B(); const as = async (u) => { await signOut(page).catch(() => {}); await enter(page, u === 'admin' ? 'admin' : `${t}${u}`, u === 'admin' ? null : t); };
            const reset = (sub) => { q(`delete from author_settings where author_id in (${sub.ids.Rory},${sub.ids.Ivo}) and setting_name like 'orcid%'`); q(`insert into author_settings (author_id, locale, setting_name, setting_value) values (${sub.ids.Ivo},'','orcid',${lit(ID2)}),(${sub.ids.Ivo},'','orcidIsVerified','1'),(${sub.ids.Ivo},'','orcidAccessToken','i1228-again')`); };
            const both = async (sub, name, dash) => {
                const l = await openList(page, t, sub, {dash}); await snap(page, `${name}-list`); if (!l.rows || !l.rows.some((x) => x.buttons.includes('Edit'))) return l;
                const m = mark(); const d = await openEdit(page, 'Rory'); await fill(d, {family: 'Unsaved'}); const a = await press(page, d, 'Request verification', 'Yes', `${name}-request`); await K.okAll(page); const c1 = await closeForm(page, d);
                const e = await openEdit(page, 'Ivo'); const b = await press(page, e, 'Delete', 'Yes', `${name}-delete`); await K.okAll(page); await closeForm(page, e);
                await openList(page, t, sub, {dash}); const f = await openEdit(page, 'Rory'); const ra = {field: await read(f), family: await f.locator('input[name="familyName-en"]').inputValue()}; await closeForm(page, f); const g = await openEdit(page, 'Ivo'); const rb = await read(g); await closeForm(page, g);
                const out = {list: l, request: a.sent, requestField: a.field, windows: [...(a.windows || []), ...(b.windows || [])], notices: [...(a.notices || []), ...(b.notices || [])], closed: c1, delete: b.sent, deleteField: b.field, reopened: {rory: ra, ivo: rb}, queued: K.queued(m), stored: {rory: K.authorOrcid(sub.ids.Rory), ivo: K.authorOrcid(sub.ids.Ivo)}}; await work(m); reset(sub); return out;
            };
            for (const [k] of [['admin'], ...people.filter(([x]) => !['au', 'ax'].includes(x))]) await step(`${k} ${(people.find(([x]) => x === k) || [])[1] || 'site administrator'}`, async () => { await as(k); return both(s, k, 'editorial'); });
            await as('au'); for (const [k, sub] of [['plain', plain], ['granted', granted], ['ungranted', ungranted]]) await step(`author ${k}`, () => both(sub, `author-${k}`, 'mySubmissions'));
            await step('foreign author', async () => { await as('ax'); return both(plain, 'foreign-author', 'mySubmissions'); });
        });

        // ============================================================================================ refused
        await go('refused', async ({t, f, subs, save, saveOff}) => {
            const page = await B(), other = await B(); await enter(other, `${t}m2`, t); const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js');
            const change = {
                signedOut: async () => { const tab = await page.context().newPage(); await tab.goto(at(t, 'user/profile')); await idle(tab); await signOut(tab); const u = rel(tab.url()); await tab.close(); return u; },
                sessionGone: async () => lines(q(`delete from sessions where user_id=(select user_id from users where username=${lit(`${t}mg`)}) returning 1`)).filter((x) => x === '1').length,
                orcidOff: async () => (await K.setOrcidOn(other, t, false, 'orcid-off')).status,
                removed: async (s) => { await openList(other, t, s); return K.removeContributor(other, 'Rory'); },
                rightLost: async (s) => { const p = new ParticipantsPanel(other, t); await p.goto(s.submissionId); const d = await p.openRemove('Sela Edits'); await d.ok(); return `assignments left: ${q(`select count(*) from stage_assignments where submission_id=${s.submissionId} and user_id=(select user_id from users where username=${lit(`${t}se`)})`)}`; },
            };
            for (const [k, fn] of Object.entries(change)) for (const what of ['request', 'delete']) await step(`${k} ${what}`, async () => {
                const s = subs[`${k}-${what}`]; await enter(page, `${t}${k === 'rightLost' ? 'se' : 'mg'}`, t); await openList(page, t, s); const d = await openEdit(page, 'Rory'); const out = {before: await read(d)}; out.change = await fn(s);
                if (['signedOut', 'sessionGone'].includes(k)) { for (let i = 0; i < 12 && !(await K.windows(page)).length; i++) await sleep(500); out.dashboardsOwn = await K.okAll(page); } // the dashboard asks the server again by itself and may answer first
                const p = await press(page, d, what === 'request' ? 'Request verification' : 'Delete', 'Yes', `${k}-${what}`); out.sent = p.sent; out.windows = p.windows; out.notices = p.notices; out.fieldBehind = p.field; out.ok = await K.okAll(page); out.fieldAfterOk = await read(d); await snap(page, `${k}-${what}-ok`); out.queued = K.queued(p.m); out.stored = K.authorOrcid(s.ids.Rory);
                if (k === 'orcidOff') out.undo = (await K.setOrcidOn(other, t, true, 'orcid-on')).status;
                if (k === 'removed') { await fill(d, {family: 'Changed'}); out.save = await saveForm(page, d, `${k}-${what}-save`); out.ok2 = await K.okAll(page); await sleep(500); out.formLeft = await K.form(page).count(); }
                await work(p.m); return out;
            });
            for (const [k, ctx, s] of [['ORCID on', t, save], ['ORCID off', f, saveOff]]) await step(`removed elsewhere, Save, ${k}`, async () => {
                await enter(page, `${ctx}mg`, ctx); if (ctx !== t) await enter(other, `${ctx}m2`, ctx); await openList(page, ctx, s); const d = await openEdit(page, 'Rory'); await fill(d, {family: 'Changed'}); await openList(other, ctx, s); const gone = await K.removeContributor(other, 'Rory');
                const sv = await saveForm(page, d, `save-removed-${ctx === t ? 'on' : 'off'}`); const ok = await K.okAll(page); const after = {form: await K.form(page).count(), list: (await K.listFacts(page)).rows.map((x) => x.text)}; const c = (await K.form(page).count()) ? await closeForm(page, d) : null; const now = (await K.listFacts(page)).rows.map((x) => x.text); return {gone: gone.left, save: sv, ok, after, close: c, listAfterClose: now, reload: (await openList(page, ctx, s)).rows.map((x) => x.text)};
            });
        });

        // ============================================================================================ off
        await go('off', async ({t, w, pub, rev}) => {
            const page = await B(), v = await B(); await enter(page, `${t}mg`, t); const landing = {ojs: 'article/view/', omp: 'catalog/book/', ops: 'preprint/view/'}[app.name];
            const look = async (k) => {
                await step(`${k}: contributor form`, async () => { const o = {}; for (const n of ['Vic', 'Ulf']) { await openList(page, t, w); const d = await openEdit(page, n); await snap(page, `${k}-form-${n}`); o[n] = await read(d); await closeForm(page, d); } o.stored = {Vic: K.authorOrcid(w.ids.Vic), Ulf: K.authorOrcid(w.ids.Ulf)}; return o; });
                await step(`${k}: signed-out pages`, async () => { const o = {}; for (const [n, p] of [['item', `${landing}${pub.submissionId}`], ['about', 'orcid/about'], ['verify', 'orcid/verify'], ['register', 'user/register']]) { const r = await v.goto(at(t, p)); await idle(v); const s = await snap(v, `${k}-${n}`); o[n] = {status: r.status(), title: s.title, orcidLinks: await v.locator('a[href*="orcid.org/0"]').evaluateAll((a) => a.map((e) => `${e.innerText.trim()} ${e.href} ${e.getClientRects().length ? 'shown' : 'hidden'}`)), connect: await v.locator('#connect-orcid-button').count(), text: flat(s.text && s.text.main, 200)}; } return o; });
                if (!isOPS) await step(`${k}: Reviewers table and Add Reviewer`, async () => {
                    await openReviewers(page, t, rev); await snap(page, `${k}-reviewers`); const row = manager(page).getByRole('row').filter({hasText: 'Rhona'}).first(); const o = {row: flat(await row.innerText(), 200), svg: await row.locator('svg').count(), orcidLinks: await row.locator('a[href*="orcid"]').count(), anyOrcidText: /orcid/i.test(await manager(page).innerText()), menu: (await rowMenu(page, 'Rhona')).entries};
                    await page.getByRole('button', {name: 'Add Reviewer', exact: true}).first().click(); const items = page.locator('.listPanel--selectReviewer .listPanel__item'); await items.first().waitFor({timeout: T}); await idle(page); await sleep(500); await snap(page, `${k}-add-reviewer`);
                    o.list = await items.evaluateAll((n) => n.map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 160), orcid: [...e.querySelectorAll('a[href*="orcid"]')].map((a) => `${a.innerText.trim()} -> ${a.href}`)}))); return o;
                });
            };
            await step('tab at first', async () => K.tabRead(await K.openTab(page, t))); await look('on');
            await step('turned off', () => K.setOrcidOn(page, t, false, 'turned-off')); await look('off');
            await step('saved while off', async () => { await openList(page, t, w); const d = await openEdit(page, 'Vic'); await fill(d, {family: 'Savedoff'}); return {...(await saveForm(page, d, 'saved-off')), stored: K.authorOrcid(w.ids.Vic), now: K.authorNow(w.ids.Vic)}; });
            await step('turned on again', () => K.setOrcidOn(page, t, true, 'turned-on')); await look('again');
        });

        // ============================================================================================ redirect
        await go('redirect', async ({t}) => {
            const page = await B(), v = await B(); await enter(page, 'admin'); await enter(v, `${t}rd`, t);
            const site = async () => { await page.goto('about:blank'); await page.goto(own.url('/index.php/index/en/admin/settings')); await idle(page); await page.locator('#setup-button').first().click(); await page.locator('#orcidSiteSettings-button').first().click(); const p = page.locator('#orcidSiteSettings'); await p.locator('input[name="orcidCustomRedirectBaseUrl"]').waitFor({timeout: T}); await idle(page); return p; };
            for (const [k, value] of [['ftp', 'ftp://example.com/'], ['noscheme', 'example.com'], ['https', 'https://example.com/'], ['mailto', 'mailto:someone@example.com'], ['empty', '']]) await step(`${k}: ${value}`, async () => {
                const p = await site(); await p.locator('input[name="orcidCustomRedirectBaseUrl"]').fill(value); const sent = page.waitForResponse((r) => /\/api\/v1\/site/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await p.getByRole('button', {name: 'Save', exact: true}).click(); const r = await sent; let status = null; for (let i = 0; i < 30 && !status; i++) { status = (await p.locator('.pkpFormPage__status, [role="status"]').allInnerTexts()).map((x) => flat(x, 80)).find((x) => /Saved|error/i.test(x)) || null; await sleep(150); } await idle(page); const s = await snap(page, k);
                const errors = (await p.locator('.pkpFieldError:visible').allInnerTexts()).map((x) => flat(x, 120)); const reload = await (await site()).locator('input[name="orcidCustomRedirectBaseUrl"]').inputValue();
                await identity(v, t); const [pop] = await Promise.all([v.waitForEvent('popup', {timeout: T}), connect(idForm(v)).click()]); for (let i = 0; i < 40 && !ORCID_SITE.test(pop.url()); i++) await sleep(250); const u = new URL(pop.url()); await pop.close();
                return {answer: r && `${r.status()} ${r.status() >= 400 ? flat(await r.text(), 200) : ''}`, status, errors, notices: s.notices, reload, stored: q("select setting_value from site_settings where setting_name='orcidCustomRedirectBaseUrl'"), redirect_uri: u.searchParams.get('redirect_uri')};
            });
        });

        // ============================================================================================ wizard
        await go('wizard', async ({t}) => {
            const m = await B(); await enter(m, `${t}mg`, t); const ROLE = {ojs: 'Copyeditor', omp: 'Copyeditor', ops: 'Moderator'}[app.name];
            const invite = async (to, given) => {
                await m.goto(at(t, 'management/settings/access')); await m.getByRole('button', {name: 'Invite to a role'}).click({timeout: T}); await m.getByLabel(/Search for a user by email address/).fill(to); await m.getByRole('button', {name: 'Search User', exact: true}).click(); await m.getByRole('heading', {name: /Enter details/}).waitFor({timeout: T}); await idle(m);
                if (given) await m.getByLabel(/^Given Name/).first().fill(given); const rows = m.getByRole('row').filter({has: m.getByLabel(/^Select a new role/)}); if (!(await rows.count())) await m.getByRole('button', {name: 'Add Another Role'}).click(); const row = rows.last(); await row.getByLabel(/^Select a new role/).selectOption({label: ROLE}); await row.getByRole('textbox').fill(new Date().toISOString().slice(0, 10)); const ms = row.getByRole('combobox').last(); if (await ms.isEnabled()) await ms.selectOption({label: 'Does not appear on the masthead'}).catch(() => {});
                await m.getByRole('button', {name: 'Save And Continue'}).click(); const subject = m.getByLabel(/^Subject/); await subject.waitFor({timeout: T}); for (let i = 0; i < 60 && !(await subject.inputValue()); i++) await sleep(250); await idle(m); await sleep(500); const marker = `I1228 ${t} ${to.slice(0, 40)}`; await subject.fill(marker); await m.getByRole('button', {name: 'Invite user to the role'}).click(); await m.getByRole('dialog').filter({hasText: 'Invitation Sent'}).waitFor({timeout: T});
                const x = await own.mail.find({to, contains: marker, timeoutMs: T}); const html = (await own.mail.fullMessage(x.ID)).HTML || ''; return (html.match(/href=['"]([^'"]*\/invitation\/accept\?[^'"]+)['"]/i) || [])[1].replace(/&amp;/g, '&');
            };
            const heading = async (p) => flat(await p.locator('h2').filter({hasText: /^\s*STEP/}).first().innerText({timeout: 5000}).catch(() => null), 80);
            for (const [who, to, given] of [['newcomer', `${t}new@mail.test`, 'Ora'], ['member', `${t}nov@mail.test`, null]]) {
                let link; await step(`${who} invited`, async () => { link = await invite(to, given); return hide(link); }); if (!link) continue; const v = await B();
                for (const [k, dead, o, reply] of [['out of reach', true, {}, 'authorize'], ['failing', false, {token: '500'}, 'authorize'], ['refusing', false, {token: '401'}, 'authorize'], ['denied', false, {}, 'deny'], ['answering', false, {}, 'authorize']]) {
                    if (who === 'member' && ['failing', 'refusing'].includes(k)) continue;
                    await step(`${who}: ORCID ${k}`, async () => {
                        await K.reach(!dead); await answer(o); await v.goto(link); await idle(v); await sleep(800); const out = {opened: await heading(v)}; const btn = v.locator('main').getByRole('button', {name: 'Verify ORCID iD', exact: true}).last(); const name = `${who}-${k.replace(/ /g, '-')}`;
                        Object.assign(out, await orcid(v, btn, reply, name)); out.wizard = await heading(v); out.dialog = flat(await v.locator('[role="dialog"]:visible').last().innerText({timeout: 500}).catch(() => null), 200); out.mainText = flat(await v.locator('main').innerText(), 500);
                        if (k !== 'answering') { await v.getByRole('button', {name: 'Skip ORCID verification'}).click(); await idle(v); await sleep(700); out.skipped = await heading(v); await snap(v, `${name}-skipped`); } return out;
                    });
                }
            }
        });

        // ============================================================================================ locales
        await go('locales', async () => {
            const dir = path.join(L.REPO, 'checkouts', app.name, 'lib/pkp/locale'); const contact = {}; const icons = {};
            const po = (file, id) => { const x = fs.readFileSync(file, 'utf8'); const m = x.match(new RegExp(`((?:^#.*\\n)*)^msgid "${id.replace(/\./g, '\\.')}"\\nmsgstr ((?:"(?:[^"\\\\]|\\\\.)*"\\n?)+)`, 'm')); return m ? {fuzzy: /fuzzy/.test(m[1]), text: m[2].split('\n').filter(Boolean).map((l) => JSON.parse(l.trim().replace(/\t/g, ' '))).join('')} : null; };
            for (const l of fs.readdirSync(dir)) { const file = path.join(dir, l, 'user.po'); if (!fs.existsSync(file)) continue; const c = po(file, 'orcid.failure.contact'); if (c && c.text) contact[l] = `${c.fuzzy ? '(fuzzy) ' : ''}${c.text}`; const a = po(file, 'orcid.about.display'); const u = a && a.text.match(/src\s*=\s*["']([^"']+)["']/); if (u) (icons[u[1]] = icons[u[1]] || []).push(l); }
            await step('contact line', async () => ({languages: Object.keys(contact).length, contact})); await step('icon', async () => { const o = {}; for (const [u, l] of Object.entries(icons)) { const r = await fetch(u).catch((e) => ({status: String(e.message), headers: new Map()})); o[u] = `${r.status} ${r.headers.get('content-type')}: ${l.length} ${l.join(' ')}`; } return o; });
        });
    } finally { await K.close(); }
});
