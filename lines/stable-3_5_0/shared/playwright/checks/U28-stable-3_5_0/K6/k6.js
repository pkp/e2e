// U28 "Reviewer's review" on stable-3_5_0: claim check chunk K6, one-click review links and the preprint
// server (spec Rule 16, the Actors row "Open a one-click review link", Purpose's OPS paragraph, the Settings
// bullet "One-click Reviewer Access", the Cross-feature lines, register A9, A10, OPS1).
// Spec: lines/stable-3_5_0/docs/specs/U28-reviewers-review.md.
//
// Run, the 3.5 fleets up (PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U28-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U28-stable-3_5_0 PROBE_AGENT=ccK6 PROBE_RUN=s1 PART=life \
//       bin/app-lock.sh shared ojs -- node bin/probe.js ojs \
//       lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K6/k6.js
//
// OJS and OMP with PART=life, kill, window, off, groups; OPS with PART=ops; then all again as PROBE_RUN=s2 (each run
// seeds contexts of its own; `publicknowledge` and the roster are only read). PART is a comma list, default
// all of the app's:
//   life    a request's link: opened twice, as the reviewer, as every other kind of account (A10, in a full
//           Chromium too), after accepting, after a save, after the submit; after a decline, and the
//           "Resend Review Request" email
//   kill    A9: a request on a second submission, on another journal; "Send Reminder" opened and cancelled,
//           then sent; "Add Reviewer" cancelled; a round 2 request; {OMP} a request on Internal Review
//   window  A9: the link opened while the "Review Reminder" window stands open, before anything is pressed in it
//   off     the setting switched off and on again under a live link; a request and a reminder with it off
//   groups  the sidebar groups and the landing page of a reviewer with other roles; Profile › Notifications
//   ops     Purpose's OPS paragraph and OPS1: every account level and a signed-out visitor at both addresses;
//           an account with a created Reviewer-level role, alone, beside Author, beside Moderator; that role
//           ended by a manager
// Two more scripts settle lines of this chunk: shared/playwright/checks/U28/I30/i30.js (OPS1 on screen, the
// role created and accepted there) and shared/playwright/checks/U28/INC1202/upgrade-key.js (A21; its header
// has the dataset fleet it needs).
// Outputs: .reports/U28-stable-3_5_0/ccK6/<part>-<screen>-<run>-<app>.json (+ .png), the part's answers in
// `<part>-facts-<run>-<app>.json`; link keys are masked in both. Needs Mailpit. Helpers: ../K3/lib.js, ../K2/lib.js.
const {forEachApp, loc, note, idle, tag, serverLog, outFile} = require('../../../probe');
const L = require('../K3/lib');
const {P, flat, sleep, fact, sect, part, snap, actor, closeActor, seed, tabsOf, openRound, rowText, rowMenu, editRequest, toStep3, typeBox, pick, save, submit} = L;

const SETTING = 'Include a secure link in the email invitation to reviewers.';
const mask = (s) => String(s == null ? '' : s).replace(/^https?:\/\/[^/]+(\/index\.php)?/, '').replace(/(key(?:=|%3D))[^&%\s"]+/gi, '$1…');
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const REV = 'externalReviewer';

async function context(app, prefix, people, extra = {}) {
    const J = tag(`u28sk6${prefix}`); const u = {}; const n = {}; const users = [];
    for (const [k, [g, f, roles]] of Object.entries(people)) {
        u[k] = `${J}${k}`; n[k] = `${g} ${f}`; users.push({username: u[k], givenName: g, familyName: f, roles});
    }
    const ctx = await app.api.createContext({tag: J, context: {contactName: 'Carla Contact', contactEmail: `${J}contact@mail.test`}, ...extra, users: [...users, ...(extra.users || [])]});
    fact(`context ${prefix}`, {path: J, id: ctx.contextId});
    return {J, id: ctx.contextId, u, n, contact: `${J}contact@mail.test`, users: ctx.users};
}
const STAFF = {mgr: ['Mona', 'Manager', ['manager']], ed: ['Edda', 'Editor', ['editor']], se: ['Sena', 'Section', ['sectionEditor']], au: ['Avery', 'Author', ['author']]};

/** The reviewer's newest message about `s` since `since`: subject, sender, its links (keys masked) and the review link. */
async function letter(app, to, s, since, {subject = null, wait = 30000} = {}) {
    const end = Date.now() + wait; let hit = null;
    for (;;) {
        const found = (await app.mail._search({to, contains: s.tag, since})).messages || [];
        hit = found.find((m) => !subject || subject.test(m.Subject));
        if (hit || Date.now() > end) break;
        await sleep(500);
    }
    if (!hit) return {none: true, link: null};
    const f = await app.mail.fullMessage(hit.ID);
    const links = [...(f.HTML || '').matchAll(/href=(['"])(.*?)\1/g)].map((x) => x[2].replace(/&amp;/g, '&'));
    const link = links.find((h) => /\/invitation\/accept/.test(h)) || links.find((h) => /\/reviewer\/submission/.test(h)) || null;
    return {link, facts: {subject: f.Subject, from: f.From && f.From.Address, links: links.map(mask), text: flat(f.Text, 900).replace(/(key=)[^\s&)]+/g, '$1…')}};
}
const count = async (app, to, s, since) => ((await app.mail._search({to, contains: s.tag, since})).messages || []).length;

/** The link opened in a browser of its own: signed out, or signed in as `as` first. `keep` leaves it open. */
async function open(app, j, label, link, {as = null, keep = false} = {}) {
    const a = await actor(app, as, j.J);
    const hops = []; const on = (r) => { if (r.request().isNavigationRequest() && r.frame() === a.page.mainFrame()) hops.push(`${r.status()} ${mask(r.url())}`); };
    a.page.on('response', on);
    const log = serverLog(app); const from = log.mark();
    const r = await a.page.goto(link).catch((e) => ({error: flat(e.message, 120)}));
    await idle(a.page).catch(() => {});
    a.page.off('response', on);
    const o = await look(a, label);
    o.status = r && r.status ? r.status() : r; o.hops = hops;
    if (o.status === 500 || !o.text) o.bytes = r && r.body ? (await r.body().catch(() => Buffer.from(''))).length : null;
    if (o.status >= 500) o.log = log.since(from, {only: `/${j.J}/`}).map((l) => flat(typeof l === 'string' ? l : JSON.stringify(l), 260).replace(/(key=)[^\s&]+/g, '$1…')).slice(0, 4);
    fact(label, o);
    if (keep) return a;
    await closeActor(a);
    return o;
}
/** The page an address led to, as data. */
async function look(a, label) {
    const s = await snap(a.page, label.replace(/[^\w]+/g, '-'));
    const text = flat(await a.page.locator('body').innerText().catch(() => ''), 100000);
    return {
        address: mask(a.page.url()), title: s.title, h1: (await a.page.locator('h1').allInnerTexts().catch(() => [])).map((x) => flat(x, 120)),
        wizard: /\/reviewer\/submission/.test(a.page.url()) && (await a.page.locator('#reviewTabs').count()) > 0, tabs: await tabsOf(a.page).catch(() => []),
        login: (await a.page.locator('form#login').count()) > 0, text: text.slice(0, 420), notices: s.notices,
        controls: await a.page.evaluate(() => [...document.querySelectorAll('main a, main button, .pkp_structure_main a, .pkpPage a, .app__page a')].filter((e) => e.getClientRects().length).map((e) => (e.innerText || '').trim().replace(/\s+/g, ' ')).filter(Boolean).slice(0, 12)).catch(() => []),
    };
}
/** The Login page the browser stands on, filled and "Login" pressed. */
async function logIn(a, user, label) {
    await a.page.locator('input#username').fill(user);
    const pw = a.page.locator('input#password'); await pw.evaluate((e) => e.removeAttribute('maxlength')); await pw.fill(user + user);
    await loc(a.page, 'Login page: "Login"', a.page.locator('form#login button[type=submit]'));
    await Promise.all([a.page.waitForURL((u) => !/\/login($|\/|\?)/.test(u.pathname), {timeout: 30000}).catch(() => {}), a.page.locator('form#login button[type=submit]').first().click()]);
    await idle(a.page).catch(() => {});
    fact(label, await look(a, label));
}
/** The editor's "Add Reviewer": the request goes out; its letter. */
async function ask(app, se, j, s, k, round, name = j.n[k]) {
    const since = new Date(Date.now() - 1500);
    await openRound(se, s, round); await P.addReviewer(se.page, name); await sleep(300); await idle(se.page);
    return letter(app, `${j.u[k]}@mail.test`, s, since);
}
async function overdue(se, s, name) { await openRound(se, s); await editRequest(se, name, {responseDue: day(-2)}); }
/** The row's "Send Reminder" window: read, then left by "Cancel" or sent. */
async function reminder(se, s, name, how, label) {
    await openRound(se, s);
    const row = L.rowOf(se, name); const before = await rowText(se, name);
    await loc(se.page, 'Reviewers row: "Send Reminder"', row.getByRole('button', {name: 'Send Reminder', exact: true}));
    const win = await P.openSendReminder(se.page, row);
    await win.locator('.tox-tinymce').first().waitFor({timeout: 30000}); await idle(se.page); await sleep(500);
    if (label) await snap(se.page, label);
    const body = flat(await win.frameLocator('iframe[id^="message"]').first().locator('body').innerText().catch(() => null), 700);
    if (how === 'Cancel') {
        await win.locator('form#sendReminderForm').locator('a, button').filter({hasText: /^\s*Cancel\s*$/}).filter({visible: true}).first().click();
        await win.locator('form#sendReminderForm').waitFor({state: 'hidden', timeout: 30000});
    } else await P.submitSendReminder(se.page, win);
    await sleep(900); await idle(se.page);
    const s2 = await snap(se.page, `${label || 'reminder'}-after-${how === 'Cancel' ? 'cancel' : 'send'}`);
    return {before, body, notices: s2.notices, row: await rowText(se, name)};
}
async function setOneClick(app, mgr, j, on, label) {
    const R = new L.ReviewSettingsPage(mgr.page, j.J);
    await mgr.page.goto('about:blank'); await R.goto('Setup'); await idle(mgr.page);
    const box = R.setup.checkbox(SETTING); await box.waitFor({timeout: 30000}); const was = await box.isChecked();
    await loc(mgr.page, 'Settings › Workflow › Review › Setup: the one-click box', box);
    await box.setChecked(on); await R.setup.save(); if (label) await snap(mgr.page, label);
    await mgr.page.goto('about:blank'); await R.goto('Setup'); await idle(mgr.page); await box.waitFor({timeout: 30000});
    return {was, afterReload: await box.isChecked()};
}

forEachApp(async (app) => {
    const isOMP = app.name === 'omp';
    const parts = {};
    const ON = {review: {reviewerAccessKeysEnabled: true}};

    // ================================================================================== a request's link
    parts.life = async () => {
        const j = await context(app, 'l', {...STAFF, rd: ['Rosa', 'Reader', ['reader']], cop: ['Cora', 'Copy', ['copyeditor']], rv1: ['Rhea', 'Revone', [REV]], rv2: ['Robin', 'Revtwo', [REV]], rv3: ['Rudy', 'Revthree', [REV]]}, ON);
        const team = [{username: j.u.se, role: 'sectionEditor'}];
        const s1 = await seed(app, j, 's1', {participants: team}); const s2 = await seed(app, j, 's2', {participants: team});
        const se = await actor(app, j.u.se, j.J);
        const m1 = await ask(app, se, j, s1, 'rv1'); fact('request email', m1.facts); const L1 = m1.link;
        if (!L1) return;
        await sect('open', async () => {
            await open(app, j, 'link signed out', L1);
            await open(app, j, 'link a second time', L1);
            await open(app, j, 'link as the reviewer', L1, {as: j.u.rv1});
        });
        for (const [k, who] of [['au', j.u.au], ['se', j.u.se], ['ed', j.u.ed], ['mgr', j.u.mgr], ['admin', 'admin'], ['cop', j.u.cop], ['rd', j.u.rd], ['rv3', j.u.rv3]]) await sect(`as ${k}`, () => open(app, j, `link signed in as ${k}`, L1, {as: who}));
        await sect('full browser', async () => {
            // The headless shell draws nothing for an empty error answer; a full Chromium has a page of its own for it.
            const {chromium, firefox} = require('@playwright/test');
            for (const [name, type, opts] of [['chromium', chromium, {channel: 'chromium'}], ['firefox', firefox, {}]]) {
                await sect(`full ${name}`, async () => {
                    const b = await type.launch(opts); const p = await (await b.newContext()).newPage();
                    try {
                        await p.goto(app.url(`/index.php/${j.J}/login`)); await p.locator('input#username').fill(j.u.au);
                        const pw = p.locator('input#password'); await pw.evaluate((e) => e.removeAttribute('maxlength')); await pw.fill(j.u.au + j.u.au);
                        await p.locator('form#login button[type=submit]').first().click(); await p.waitForURL((u) => !/\/login/.test(u.pathname), {timeout: 30000}); await sleep(1500);
                        const r = await p.goto(L1, {waitUntil: 'commit', timeout: 20000}).catch((e) => ({error: flat(e.message.split('\n')[0].replace(/(key=)[^\s&]+/g, '$1…'), 200)})); await sleep(2500);
                        await p.screenshot({path: outFile(`life-full-${name}.png`)});
                        fact(`full ${name}`, {status: r && r.status ? r.status() : r, body: flat(await p.locator('body').innerText().catch((e) => `unreadable: ${e.message}`), 400), address: mask(p.url())});
                    } finally { await b.close(); }
                });
            }
        });
        await sect('as another, then signed out', async () => {
            const a = await open(app, j, 'link as the author again', L1, {as: j.u.au, keep: true});
            await a.page.goto(app.url(`/index.php/${j.J}/login/signOut`)); await idle(a.page).catch(() => {});
            await a.page.goto(L1); await idle(a.page); fact('same browser signed out', await look(a, 'same browser signed out')); await closeActor(a);
        });
        await sect('answer and submit through the link', async () => {
            const a = await open(app, j, 'link to answer', L1, {keep: true});
            await toStep3(a, s1.id); fact('accepted on', await tabsOf(a.page));
            await open(app, j, 'link after accepting', L1);
            await typeBox(a, 'both', 'Words written through the link.'); await pick(a, 'Accept Submission'); fact('saved', (await save(a, 'saved')).notices);
            await open(app, j, 'link after a save', L1);
            const r = await submit(a, 'submitted'); fact('submitted', {tabs: r.tabs, answers: r.answers});
            await a.page.goto(app.url(`/index.php/${j.J}/dashboard/reviewAssignments`)); await idle(a.page); fact('the session the link opened', await look(a, 'the session the link opened'));
            await closeActor(a);
            const x = await open(app, j, 'link after the submit', L1, {keep: true});
            for (const name of ['Login', 'Register']) await sect(`unavailable ${name}`, async () => {
                await x.page.goto(L1); await idle(x.page); const c = x.page.locator('main, .pkp_structure_main, .app__page, body').first().getByRole('link', {name, exact: true}).filter({visible: true}).last();
                await loc(x.page, `"Invitation Unavailable": "${name}"`, c); await c.click(); await x.page.waitForLoadState('load'); await idle(x.page); fact(`unavailable, ${name} pressed`, {address: mask(x.page.url()), h1: await x.page.locator('h1').allInnerTexts()});
            });
            await closeActor(x);
            await open(app, j, 'submitted link as the reviewer', L1, {as: j.u.rv1});
            await open(app, j, 'submitted link as the author', L1, {as: j.u.au});
        });
        await sect('decline', async () => {
            const m2 = await ask(app, se, j, s1, 'rv2');
            const a = await open(app, j, 'link to decline', m2.link, {keep: true});
            await a.W.decline(); await a.page.waitForLoadState('load'); await idle(a.page); fact('declined, landed', await look(a, 'declined, landed')); await closeActor(a);
            await open(app, j, 'link after the decline', m2.link);
            const since = new Date(Date.now() - 1500);
            await openRound(se, s1); fact('row after the decline', await rowText(se, 'Revtwo'));
            await P.clickRowAction(se.page, L.rowOf(se, 'Revtwo'), 'Resend Review Request');
            const w = P.legacyModal(se.page, 'resendRequestReviewerForm'); await w.locator('.tox-tinymce').first().waitFor({timeout: 30000}); await L.waitForLegacyFormSettled(se.page, w); await sleep(700);
            await snap(se.page, 'resend-window');
            fact('resend window text', flat(await w.frameLocator('iframe').first().locator('body').innerText().catch(() => null), 700));
            await w.locator('form#resendRequestReviewerForm').getByRole('button', {name: 'Resend Review Request', exact: true}).click();
            await w.locator('form#resendRequestReviewerForm').waitFor({state: 'hidden', timeout: 30000}); await idle(se.page);
            const m3 = await letter(app, `${j.u.rv2}@mail.test`, s1, since); fact('resend email', m3.facts || m3);
            await open(app, j, 'first link after the resend', m2.link);
            if (m3.link) await open(app, j, 'resend link signed out', m3.link);
        });
        await sect('the reminder after a resend', async () => {
            await overdue(se, s1, 'Revtwo'); const since = new Date(Date.now() - 1500); await openRound(se, s1); await snap(se.page, 'resent-overdue');
            fact('resent row, response overdue', {row: await rowText(se, 'Revtwo'), buttons: await L.rowOf(se, 'Revtwo').getByRole('button').allInnerTexts(), menu: await rowMenu(se, 'Revtwo')});
            if (!(await L.rowOf(se, 'Revtwo').getByRole('button', {name: 'Send Reminder', exact: true}).count())) { fact('no Send Reminder on a resent request', true); return; }
            await reminder(se, s1, 'Revtwo', 'Send'); const m = await letter(app, `${j.u.rv2}@mail.test`, s1, since, {subject: /remind/i}); fact('reminder after a resend', m.facts || m);
            if (m.link) await open(app, j, 'reminder link after a resend', m.link);
        });
        fact('s2 unused', s2.id);
    };

    // ================================================================================== A9: what ends a link
    parts.kill = async () => {
        const people = {...STAFF, rv3: ['Rudy', 'Revthree', [REV]], rv4: ['Ruth', 'Revfour', [REV]], rv5: ['Remy', 'Revfive', [REV]], rv6: ['Rita', 'Revsix', [REV]], rv7: ['Ross', 'Revseven', [REV]], ...(isOMP ? {irv: ['Ines', 'Internal', ['internalReviewer', REV]]} : {})};
        const j = await context(app, 'k', people, ON); const team = [{username: j.u.se, role: 'sectionEditor'}];
        const j2 = await context(app, 'm', STAFF, {...ON, users: [{username: j.u.rv3, roles: [REV]}]});
        j2.u.rv3 = j.u.rv3;
        const s1 = await seed(app, j, 's1', {participants: team}); const s2 = await seed(app, j, 's2', {participants: team});
        const o1 = await seed(app, j2, 'o1', {participants: [{username: j2.u.se, role: 'sectionEditor'}]});
        const se = await actor(app, j.u.se, j.J);
        await sect('another journal, then a second submission', async () => {
            const a = await ask(app, se, j, s1, 'rv3'); await open(app, j, 'rv3 first link', a.link);
            const se2 = await actor(app, j2.u.se, j2.J);
            const b = await ask(app, se2, j2, o1, 'rv3', 'Review Round 1', j.n.rv3); await closeActor(se2);
            fact('rv3 other context email', b.facts);
            await open(app, j, 'rv3 first link after a request in another context', a.link);
            const c = await ask(app, se, j, s2, 'rv3'); fact('rv3 second request email', c.facts);
            await open(app, j, 'rv3 first link after the second request', a.link);
            await open(app, j, 'rv3 first link after the second request, again', a.link);
            await open(app, j, 'rv3 first link after the second request, as the reviewer', a.link, {as: j.u.rv3});
            await open(app, j, 'rv3 first link after the second request, as the author', a.link, {as: j.u.au});
            await open(app, j, 'rv3 second link', c.link);
            await open(app, j2, 'rv3 other context link after all', b.link);
            await sect('the way round: signed in with a password', async () => {
                const r = await actor(app, j.u.rv3, j.J); await r.page.goto(app.url(`/index.php/${j.J}/dashboard/reviewAssignments`)); await idle(r.page);
                const row = r.page.locator('main table tbody tr').filter({hasText: s1.title}).first(); fact('rv3 list row', flat(await row.innerText(), 300));
                await snap(r.page, 'rv3-list'); await row.getByRole('button').last().click(); await r.page.waitForURL(/reviewer\/submission/, {timeout: 30000}); await idle(r.page); fact('rv3 from the list', await look(r, 'rv3 from the list')); await closeActor(r);
            });
        });
        await sect('Send Reminder, cancelled and sent', async () => {
            const a = await ask(app, se, j, s1, 'rv4'); const to = `${j.u.rv4}@mail.test`;
            await overdue(se, s1, 'Revfour'); await open(app, j, 'rv4 link after the Edit window', a.link);
            await openRound(se, s1); await rowMenu(se, 'Revfour').then((m) => fact('rv4 row menu', m)); await open(app, j, 'rv4 link before the reminder window', a.link);
            const since = new Date(Date.now() - 1000);
            fact('rv4 reminder cancelled', await reminder(se, s1, 'Revfour', 'Cancel', 'reminder-window'));
            await sleep(3000); fact('rv4 mails after the cancel', await count(app, to, s1, since));
            await open(app, j, 'rv4 link after the reminder was cancelled', a.link);
            const since2 = new Date(Date.now() - 1000); fact('rv4 reminder sent', await reminder(se, s1, 'Revfour', 'Send'));
            const m = await letter(app, to, s1, since2, {subject: /remind/i}); fact('rv4 reminder email', m.facts || m);
            await open(app, j, 'rv4 request link after the reminder', a.link);
            await open(app, j, 'rv4 reminder link', m.link); await open(app, j, 'rv4 reminder link again', m.link);
            await open(app, j, 'rv4 reminder link as the author', m.link, {as: j.u.au});
            const since3 = new Date(Date.now() - 1000); await reminder(se, s1, 'Revfour', 'Send'); const m2 = await letter(app, to, s1, since3, {subject: /remind/i});
            await open(app, j, 'rv4 first reminder link after a second reminder', m.link); await open(app, j, 'rv4 second reminder link', m2.link);
        });
        await sect('a reminder window on one submission, the link of another', async () => {
            await ask(app, se, j, s1, 'rv5'); await overdue(se, s1, 'Revfive'); const b = await ask(app, se, j, s2, 'rv5');
            await open(app, j, 'rv5 link of S2', b.link);
            await reminder(se, s1, 'Revfive', 'Cancel'); await open(app, j, 'rv5 link of S2 after the reminder window on S1 was cancelled', b.link);
        });
        await sect('Add Reviewer, cancelled', async () => {
            const a = await ask(app, se, j, s1, 'rv6');
            await openRound(se, s2); const win = await P.openAddReviewerModal(se.page); await P.selectReviewer(se.page, win, j.n.rv6); await L.waitForLegacyFormSettled(se.page, win); await sleep(800);
            await snap(se.page, 'add-reviewer-window'); await P.cancelAddReviewer(se.page, win); await idle(se.page);
            await open(app, j, 'rv6 link after Add Reviewer was cancelled', a.link);
        });
        await sect('a request for round 2', async () => {
            const s3 = await seed(app, j, 's3', {participants: team, rounds: [{reviewers: [{username: j.u.rv7, status: 'completed', comments: 'Round one words.'}]}, {reviewers: []}]});
            const m = await ask(app, se, j, s3, 'rv7', 'Review Round 2'); fact('round 2 email', m.facts || m);
            if (m.link) await open(app, j, 'round 2 link', m.link);
        });
        if (isOMP) await sect('Internal Review', async () => {
            const i1 = await seed(app, j, 'i1', {participants: team, internal: true}); const a = await ask(app, se, j, i1, 'irv'); fact('internal request email', a.facts || a);
            await open(app, j, 'internal link', a.link);
            await ask(app, se, j, s2, 'irv'); await open(app, j, 'internal link after a request on External Review', a.link);
        });
    };

    // ================================================================================== A9: which press ends the link
    parts.window = async () => {
        const j = await context(app, 'w', {...STAFF, rv1: ['Rhea', 'Revone', [REV]]}, ON); const s1 = await seed(app, j, 's1', {participants: [{username: j.u.se, role: 'sectionEditor'}]});
        const se = await actor(app, j.u.se, j.J); const a = await ask(app, se, j, s1, 'rv1'); await overdue(se, s1, 'Revone'); await openRound(se, s1);
        await open(app, j, 'link before the window', a.link);
        const win = await P.openSendReminder(se.page, L.rowOf(se, 'Revone')); await win.locator('.tox-tinymce').first().waitFor({timeout: 30000}); await idle(se.page); await snap(se.page, 'reminder-window-open');
        await open(app, j, 'link while the window stands open', a.link); fact('window still open', await win.locator('form#sendReminderForm').isVisible());
        const since = new Date(Date.now() - 1000); await P.submitSendReminder(se.page, win); const m = await letter(app, `${j.u.rv1}@mail.test`, s1, since, {subject: /remind/i}); fact('reminder email', m.facts || m);
        if (m.link) await open(app, j, 'reminder link', m.link);
    };

    // ================================================================================== the setting
    parts.off = async () => {
        const j = await context(app, 'o', {...STAFF, rv1: ['Rhea', 'Revone', [REV]], rv2: ['Robin', 'Revtwo', [REV]], rv3: ['Rudy', 'Revthree', [REV]]});
        const team = [{username: j.u.se, role: 'sectionEditor'}]; const s1 = await seed(app, j, 's1', {participants: team}); const s2 = await seed(app, j, 's2', {participants: team});
        const se = await actor(app, j.u.se, j.J); const mgr = await actor(app, j.u.mgr, j.J);
        await sect('off, the default', async () => {
            const a = await ask(app, se, j, s1, 'rv1'); fact('request email, off', a.facts);
            const b = await open(app, j, 'plain link signed out', a.link, {keep: true}); await logIn(b, j.u.rv1, 'plain link, signed in on the Login page'); await closeActor(b);
            await open(app, j, 'plain link as the reviewer', a.link, {as: j.u.rv1}); await open(app, j, 'plain link as the author', a.link, {as: j.u.au});
            await overdue(se, s1, 'Revone'); const since = new Date(Date.now() - 1000); await reminder(se, s1, 'Revone', 'Send'); const m = await letter(app, `${j.u.rv1}@mail.test`, s1, since, {subject: /remind/i}); fact('reminder email, off', m.facts || m);
        });
        await sect('on', async () => {
            fact('switched on', await setOneClick(app, mgr, j, true, 'setting-on'));
            const a = await ask(app, se, j, s1, 'rv2'); fact('request email, on', a.facts); await open(app, j, 'one-click link', a.link);
            const d = await ask(app, se, j, s1, 'rv3'); const x = await open(app, j, 'rv3 link', d.link, {keep: true}); await x.W.decline(); await x.page.waitForLoadState('load'); await closeActor(x);
            fact('switched off', await setOneClick(app, mgr, j, false, 'setting-off'));
            await open(app, j, 'one-click link with the setting off', a.link); await open(app, j, 'one-click link with the setting off, as the reviewer', a.link, {as: j.u.rv2});
            await open(app, j, 'declined link with the setting off', d.link);
            fact('switched on again', await setOneClick(app, mgr, j, true)); await open(app, j, 'one-click link with the setting on again', a.link);
            await setOneClick(app, mgr, j, false);
            const c = await ask(app, se, j, s2, 'rv2'); fact('second request email, off again', c.facts); await setOneClick(app, mgr, j, true);
            await open(app, j, 'one-click link after a request sent with the setting off', a.link);
        });
    };

    // ================================================================================== the neighbours
    parts.groups = async () => {
        const j = await context(app, 'g', {...STAFF, rv: ['Rhea', 'Only', [REV]], ra: ['Rae', 'Authortoo', [REV, 'author']], rs: ['Ren', 'Sectiontoo', [REV, 'sectionEditor']], rx: ['Rex', 'Allthree', [REV, 'sectionEditor', 'author']]});
        for (const k of ['rv', 'ra', 'rs', 'rx']) await sect(k, async () => {
            const a = await actor(app, j.u[k], j.J); const x = await look(a, `landing ${k}`);
            fact(`landing ${k}`, {address: x.address, h1: x.h1, groups: await a.page.evaluate(() => [...document.querySelectorAll('nav [role=treeitem], nav button, nav a')].filter((e) => e.getClientRects().length).map((e) => (e.innerText || '').trim().replace(/\s+/g, ' ')).filter(Boolean))});
            if (k === 'rs' || k === 'rv') await sect(`${k} notifications`, async () => {
                await a.page.goto(app.url(`/index.php/${j.J}/user/profile`)); await idle(a.page); await a.page.getByRole('tab', {name: 'Notifications', exact: true}).click(); await a.page.locator('form#notificationSettingsForm').waitFor({timeout: 30000}); await idle(a.page);
                await snap(a.page, `notifications-${k}`); fact(`notifications ${k}`, flat(await a.page.locator('form#notificationSettingsForm').innerText(), 3500));
            });
            await closeActor(a);
        });
    };

    // ================================================================================== the preprint server
    parts.ops = async () => {
        const people = {mgr: ['Mona', 'Manager', ['manager']], mod: ['Modi', 'Moderator', ['sectionEditor']], eb: ['Ebba', 'Board', ['editorialBoardMember']], au: ['Avery', 'Author', ['author']], rd: ['Rosa', 'Reader', ['reader']],
            cr: ['Cree', 'Refereeonly', ['crev']], ca: ['Cara', 'Refereeauthor', ['author', 'crev']], cm: ['Cody', 'Refereemod', ['sectionEditor', 'crev']]};
        const j = await context(app, 'p', people, {customRoles: [{key: 'crev', level: 'reviewer', name: 'K6 Referee', abbrev: 'K6R'}]});
        const sub = await app.api.createSubmission({tag: `${j.J}s1`, context: j.J, submitter: j.u.au, submitted: true, title: `Preprint ${j.J}`});
        const nav = (a) => a.page.evaluate(() => [...document.querySelectorAll('nav a, nav button')].filter((e) => e.getClientRects().length).map((e) => (e.innerText || '').trim().replace(/\s+/g, ' ')).filter(Boolean)).catch(() => []);
        const visit = async (a, address, label) => {
            const errors = []; const on = (m) => { if (m.type() === 'error') errors.push(flat(m.text(), 160)); }; const calls = []; const re = (r) => { if (/\/api\/v1\//.test(r.url()) && !/_i18n/.test(r.url())) calls.push(`${r.status()} ${mask(r.url())}`); };
            a.page.on('console', on); a.page.on('response', re);
            const r = await a.page.goto(app.url(address)); await idle(a.page).catch(() => {}); await sleep(700);
            const s = await snap(a.page, label.replace(/\W+/g, '-')); a.page.off('console', on); a.page.off('response', re);
            const o = {status: r.status(), address: mask(a.page.url()), title: s.title, h1: (await a.page.locator('h1').allInnerTexts()).map((x) => flat(x, 80)), text: flat(await a.page.locator('main, body').last().innerText().catch(() => ''), 260), window: flat(s.text.dialog, 160), headers: await a.page.locator('header, nav').count(), errors, calls};
            if (r.status() >= 400) o.bytes = (await r.body().catch(() => Buffer.from(''))).length;
            fact(label, o); return o;
        };
        const base = `/index.php/${j.J}`;
        for (const [k, who] of [['signed out', null], ['admin', 'admin'], ...['mgr', 'mod', 'eb', 'au', 'rd', 'cr', 'ca', 'cm'].map((x) => [x, j.u[x]])]) await sect(k, async () => {
            const a = await actor(app, who, j.J);
            if (who) { await sleep(700); const x = await look(a, `landing ${k}`); fact(`landing ${k}`, {address: x.address, title: x.title, h1: x.h1, window: flat((await a.page.getByRole('dialog').filter({visible: true}).allInnerTexts()).join(' / '), 200), nav: await nav(a)}); }
            await visit(a, `${base}/dashboard/reviewAssignments`, `list as ${k}`);
            await visit(a, `${base}/reviewer/submission/${sub.submissionId}`, `wizard as ${k}`); await visit(a, `${base}/reviewer/submission/${sub.submissionId}?step=1`, `wizard step 1 as ${k}`); await visit(a, `${base}/reviewer`, `reviewer page as ${k}`);
            await closeActor(a);
        });
        await sect('the seeded server', async () => {
            const a = await actor(app, 'manager.maya', app.contextPath);
            await a.page.goto(app.url(`/index.php/${app.contextPath}/management/settings/access`)); await idle(a.page); await a.page.getByRole('tab', {name: 'Roles', exact: true}).click(); await a.page.locator('#roleGridContainer tr.gridRow').first().waitFor({timeout: 30000}); await idle(a.page); await snap(a.page, 'seeded-roles');
            fact('seeded roles', await a.page.locator('#roleGridContainer').evaluate((g) => ({heads: [...g.querySelectorAll('thead th')].map((e) => e.innerText.trim()), rows: [...g.querySelectorAll('tr.gridRow')].map((r) => [...r.querySelectorAll('td')].map((d) => { const b = d.querySelector('input[type=checkbox]'); return b ? (b.checked ? '[x]' : '[ ]') : (d.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60); }))})));
            await closeActor(a);
            for (const who of ['manager.maya', 'sectioneditor.ana', 'assistant.rita', 'author.alex', 'reader.rosa']) await sect(who, async () => {
                const b = await actor(app, who, app.contextPath); fact(`landing ${who}`, {address: mask(b.page.url()), nav: await nav(b)}); await visit(b, `/index.php/${app.contextPath}/dashboard/reviewAssignments`, `list as ${who}`); await visit(b, `/index.php/${app.contextPath}/reviewer/submission/1`, `wizard as ${who}`); await closeActor(b);
            });
        });
        await sect('the role ended by a manager', async () => {
            const m = await actor(app, j.u.mgr, j.J); const id = (k) => (j.users.find((u) => u.username === j.u[k]) || {}).id || (j.users.find((u) => u.username === j.u[k]) || {}).userId;
            for (const k of ['ca', 'cr']) await sect(`end ${k}`, async () => {
                await m.page.goto(app.url(`${base}/management/settings/user/${id(k)}`)); await idle(m.page); await sleep(800);
                const row = m.page.getByRole('row').filter({hasText: 'K6 Referee'}).first(); const b = row.getByRole('button', {name: 'Remove Role', exact: true});
                await loc(m.page, 'Edit user: the role row\'s "Remove Role"', b); const o = {row: flat(await row.innerText(), 200), offered: await b.count(), enabled: (await b.count()) ? await b.isEnabled() : null};
                if (o.offered && o.enabled) { await b.click(); const d = m.page.getByRole('dialog').filter({visible: true}).last(); await d.waitFor({timeout: 15000}); await sleep(400); o.asked = flat(await d.innerText(), 300); await snap(m.page, `end-role-${k}`); const yes = d.getByRole('button', {name: 'Remove Role', exact: true}); o.refused = !(await yes.count()); await (o.refused ? d.getByRole('button').last() : yes).click(); await sleep(1500); await idle(m.page); await snap(m.page, `end-role-${k}-after`); o.after = flat(await m.page.locator('main').innerText(), 700); o.window = flat((await m.page.getByRole('dialog').filter({visible: true}).allInnerTexts()).join(' / '), 300); }
                fact(`end the role of ${k}`, o);
                const a = await actor(app, j.u[k], j.J); await sleep(700); const x = await look(a, `landing ${k} after`); fact(`landing ${k}, the role ended`, {address: x.address, h1: x.h1, window: flat((await a.page.getByRole('dialog').filter({visible: true}).allInnerTexts()).join(' / '), 200), nav: await nav(a)}); await closeActor(a);
            });
        });
    };

    const mine = app.name === 'ops' ? ['ops'] : ['life', 'kill', 'window', 'off', 'groups'];
    const want = process.env.PART && process.env.PART !== 'all' ? process.env.PART.split(',') : mine;
    for (const p of want.filter((x) => mine.includes(x))) await part(p, parts[p]);
    if (!process.env.PROBE_RUN || process.env.PROBE_RUN === 's1') note('K6: a one-click link is found in the request email by /invitation/accept in its href; each open needs a browser of its own (it signs in). Reminder: row "Send Reminder" after "Edit" sets "Response Due Date" in the past; the window is form#sendReminderForm, its "Cancel" a link at the foot.');
});
