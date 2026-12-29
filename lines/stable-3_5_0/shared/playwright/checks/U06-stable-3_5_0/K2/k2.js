// U06 on stable-3_5_0, claim check, chunk K2: existing members. Spec: Actors row "Propose roles for an existing
// member", Rules 13, 13a, 14, Side effects "On role removal or masthead change", Cross-feature "Masthead pages",
// register A9. Holds what main's kept scripts (SW22 row and disabled, Ks27's user-row wizard, I28's L68, I29's R26 of
// shared/playwright/checks/U06/), run on this version, leave open. Helpers of the wizard and the tables: ../K1/lib.js.
// Every part seeds its own scratch contexts (tag u06sk2…) and changes nothing site-wide.
//
// PART=… (default all, in this order):
//   levels    Site Administrator, manager, and on OJS and OMP Production editor and Editor: the row menu's "Edit" on a
//             member of their own, a masthead change and a removal there, the search path; every other level, a
//             manager whose role lost "Permit changes to Settings", and a signed-out visitor type the same address
//   member    a member's Edit page: both dialogs cancelled, two masthead changes, a removal, the removed row, one email
//             per act, the last role, "View more details", the About pages, what the member's own session opens
//   propose   a role proposed from the Edit page: the member's roles before and after the accept; "Cancel" and leaving
//   search    the search path to an enabled member: "Remove Role" and the last role there
//   disabled  the Edit page and the search path of a disabled member, both controls pressed on both; then enabled again
//   reviewer  (OJS, OMP) a member who is also a reviewer: the reviewer row's cells, its removal, its row afterwards
//   unlisted  a removed role that the masthead does not consider (Author) and one it does, on "Editorial History"
//   self      a manager on their own Edit page: the manager role removed with only Author left, and with a second
//             manager-level role left
//   stale     the same member open in two tabs, the role removed in one, then pressed in the other
//   regrant   a removed role proposed again and accepted; a member with no role left
//   lang      an English journal with a manager in French, a French journal with one in English: the two emails
//
// Run (per app; twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U06-stable-3_5_0 PROBE_AGENT=ccK2 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U06-stable-3_5_0/K2/k2.js
// Facts: k2-<part>-<run>-<app>.json; snapshots <part>-<label>-<run>-<app>.json. Records, asserts nothing.
const {forEachApp, launch, signIn, signOut, record, idle, tag} = require('../../../probe');
const L = require('../K1/lib.js');
const {T, flat, rel, sleep, today, invTable, usersTable, rowsOf, newRow, snap, access, wiz, dialogOf, open, press, search, fillRow, toCompose, invite, mailOf, rowMenu} = L;

const ROLE = {ojs: 'Copyeditor', omp: 'Copyeditor', ops: 'Moderator'};
const SE = {ojs: 'Section editor', omp: 'Series editor', ops: 'Moderator'}; // sectionEditor: listed on the masthead
const ACR = {ojs: 'OJS', omp: 'OMP', ops: 'OPS'};
const ON = 'Appear on the masthead', OFF = 'Does not appear on the masthead';
const M_SUBJECT = 'Your journal masthead visibility has been updated', R_SUBJECT = 'You have been removed from a role';
const person = (username, givenName, familyName, roles, extra = {}) => ({username, givenName, familyName, roles, ...extra});

// A held role's row (current or removed), by its first cell's exact text.
const held = (page, role, n = 0) => page.locator('main tbody tr').filter({hasNot: page.locator('select[name="userGroupId"]')}).filter({has: page.locator('td:first-child', {hasText: new RegExp(`^\\s*${role}\\s*$`)})}).nth(n);
const cells = async (page, role, n = 0) => {
    const r = held(page, role, n);
    if (!(await r.count())) return null;
    return r.evaluate((tr) => {
        const f = (s) => (s || '').replace(/\s+/g, ' ').trim(), s = tr.querySelector('select[name="masthead"]'), b = tr.querySelector('button');
        return {start: f(tr.cells[1]?.innerText), end: f(tr.cells[2]?.innerText), masthead: s ? f(s.options[s.selectedIndex]?.textContent) : `text: ${f(tr.cells[3]?.innerText)}`,
            selectActive: s ? !s.disabled : null, last: f(tr.cells[tr.cells.length - 1].innerText), button: b ? !b.disabled : null};
    });
};
const buttons = async (page) => {
    const o = {};
    for (const n of ['Add Another Role', 'Save And Continue', 'Cancel', 'Back']) {
        const b = page.locator('main').getByRole('button', {name: n, exact: true});
        o[n] = (await b.count()) ? await b.last().isEnabled() : 'absent';
    }
    return o;
};
const inbox = async (app, to) => ((await app.mail._search({to})).messages || []).map((m) => m.Subject).sort();
const bodyOf = async (app, to, subject) => {
    const s = await app.mail.find({to, subject, timeoutMs: T}).catch(() => null);
    if (!s) return null;
    const m = await app.mail.fullMessage(s.ID);
    return {from: m.From && m.From.Address, subject: m.Subject, text: flat(m.Text, 1500)};
};
const ready = async (page) => { await page.locator('main tbody tr').first().waitFor({timeout: T}); await idle(page); };
/** "Edit" on the member's row of the users list. */
async function edit(page, ctx, email) {
    await access(page, ctx);
    const items = await rowMenu(page, usersTable(page).locator('tbody tr').filter({hasText: email}).first(), /^Edit$/);
    await page.waitForURL(/management\/settings\/user\/\d+/, {timeout: T});
    await ready(page);
    return items;
}
/** Presses with the requests it sent counted. */
async function sent(page, fn) {
    const calls = [];
    const on = (r) => { if (/\/(endRole|masthead)\//.test(r.url())) calls.push(`${r.status()} ${rel(r.url()).replace(/^.*\/users\//, 'users/').replace(/\d+/g, 'N')}`); };
    page.on('response', on);
    try { await fn(); await sleep(500); await idle(page); } finally { page.off('response', on); }
    return calls;
}
/** The window left open after the answer (`main`'s "Error" on a press or preprint server), read, then closed. */
async function closeError(page) {
    const d = await dialogOf(page);
    if (d) { await page.getByRole('dialog').last().getByRole('button').last().click(); await sleep(600); }
    return d;
}
/** Choose the other value in a held row's select; answer the confirmation; read the row. */
async function flip(page, role, label, answer, name, n = 0) {
    const o = {before: await cells(page, role, n)};
    o.calls = await sent(page, async () => {
        await held(page, role, n).locator('select[name="masthead"]').selectOption({label});
        const d = page.getByRole('dialog', {name: 'Confirm masthead visibility change'});
        await d.waitFor({timeout: T});
        if (name) await snap(page, `${name}-dialog`);
        o.dialog = await dialogOf(page);
        await d.getByRole('button', {name: answer, exact: true}).click();
        await d.waitFor({state: 'hidden', timeout: T});
    });
    if (name) await snap(page, `${name}-after`);
    o.dialogAfter = await closeError(page);
    o.after = await cells(page, role, n);
    return o;
}
/** Press "Remove Role" on a held row; answer the dialog; read the row. */
async function remove(page, role, answer, name, n = 0) {
    const o = {before: await cells(page, role, n)};
    o.calls = await sent(page, async () => {
        await held(page, role, n).getByRole('button', {name: 'Remove Role', exact: true}).click();
        const d = page.getByRole('dialog', {name: 'Remove Role'});
        await d.waitFor({timeout: T});
        if (name) await snap(page, `${name}-dialog`);
        o.dialog = await dialogOf(page);
        await d.getByRole('button', {name: answer, exact: true}).click();
        await d.waitFor({state: 'hidden', timeout: T});
    });
    if (name) await snap(page, `${name}-after`);
    o.dialogAfter = await closeError(page);
    o.after = await cells(page, role, n);
    return o;
}
async function about(page, ctx, which, name) {
    await page.goto(`/index.php/${ctx}/about/${which}`);
    await idle(page);
    const s = await snap(page, name);
    return flat(s.text.main, 700);
}
/** Where a typed address lands. */
async function typed(page, url, name) {
    const r = await page.goto(url);
    await idle(page);
    const s = await snap(page, name);
    return {status: r && r.status(), url: rel(s.url), text: flat(s.text.main, 220)};
}
async function acceptAs(page, link, app, name) {
    await signOut(page).catch(() => {});
    await page.goto(link);
    const b = page.getByRole('button', {name: new RegExp(`^Accept And Continue to ${ACR[app.name]}`)});
    await b.waitFor({timeout: T});
    await idle(page);
    await b.click();
    await page.getByRole('dialog').last().waitFor({timeout: T});
    await snap(page, name);
    return flat(await page.getByRole('dialog').last().innerText(), 300);
}
const usersRow = async (page, ctx, email) => { await access(page, ctx); return (await usersTable(page).locator('tbody tr').filter({hasText: email}).allInnerTexts()).map((x) => flat(x, 260)); };

const PARTS = {
    async levels(app, F, S, t) {
        const levels = app.name === 'ops' ? [['mgr', 'manager']] : [['mgr', 'manager'], ['ped', 'productionEditor'], ['edi', 'editor']];
        const others = app.name === 'ops' ? [['sed', 'sectionEditor'], ['ebm', 'editorialBoardMember'], ['aut', 'author'], ['rea', 'reader']]
            : [['sed', 'sectionEditor'], ['cop', 'copyeditor'], ['fun', 'funding'], ['rev', 'externalReviewer'], ['aut', 'author'], ['rea', 'reader']];
        await app.api.createContext({tag: t, users: [...levels, ...others].map(([k, r]) => ({username: `${k}${t}`, roles: [r]}))
            .concat([['admin'], ...levels].map(([k], i) => person(`m${k}${t}`, `Mem${i}`, 'Leveled', ['author', 'reader'])))});
        const p = await S.page();
        for (const [k, user] of [['admin', 'admin'], ...levels.map(([x]) => [x, `${x}${t}`])]) {
            await S.step(k, async () => {
                const to = `m${k}${t}@mail.test`;
                await signIn(p, user);
                const o = F[k] = {menu: await edit(p, t, to)};
                await snap(p, `levels-${k}-edit`);
                o.address = rel(p.url());
                if (k === 'admin') F.address = o.address.replace(/#.*/, '');
                o.wizard = await wiz(p);
                o.masthead = await flip(p, 'Author', OFF, 'Confirm');
                o.remove = await remove(p, 'Reader', 'Remove Role');
                o.inbox = await inbox(app, to);
                await open(p, t);
                await search(p, to);
                await snap(p, `levels-${k}-search`);
                o.search = await wiz(p);
            });
        }
        for (const [k] of others) await S.step(k, async () => { await signIn(p, `${k}${t}`); F[k] = {edit: await typed(p, F.address, `levels-${k}-typed`)}; });
        await S.step('signedOut', async () => { await signOut(p); F.signedOut = await typed(p, F.address, 'levels-out-typed'); });
        if (app.name !== 'ops') await S.step('noSettings', async () => {
            const x = `${t}x`;
            const c = await app.api.createContext({tag: x, roles: {editor: {permitSettings: false}}, users: [{username: `edi${x}`, roles: ['editor']}, person(`mem${x}`, 'Nia', 'Nosettings', ['author'])]});
            const id = (c.users || []).find((u) => u.username === `mem${x}`)?.id;
            await signIn(p, `edi${x}`);
            F.noSettings = await typed(p, `/index.php/${x}/management/settings/user/${id}`, 'levels-nosettings-typed');
        });
    },

    async member(app, F, S, t) {
        const to = `mem${t}@mail.test`;
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, person(`mem${t}`, 'Mira', 'Member', ['sectionEditor', 'author', 'reader'])]});
        const p = await S.page(), v = await S.page('visitor'), m = await S.page('member');
        await signIn(m, `mem${t}`);
        await signIn(p, `mgr${t}`);
        await edit(p, t, to);
        F.steps = (await wiz(p)).step;
        F.start = {wizard: await wiz(p), buttons: await buttons(p)};
        await S.step('details', async () => {
            const b = p.locator('main').getByText('View more details', {exact: true});
            F.details = {count: await b.count(), tag: await b.first().evaluate((e) => (e.closest('button, a') || e).tagName)};
            await b.first().click();
            await sleep(500); await idle(p);
            await snap(p, 'member-more-details');
            F.details.after = {url: rel(p.url()), dialog: await dialogOf(p), readOnly: (await wiz(p)).readOnly, labels: (await p.locator('main').getByText(/^View (more|less) details$/).allInnerTexts())};
            if (await p.getByRole('dialog').count()) await p.getByRole('dialog').last().getByRole('button', {name: /Close/}).first().click();
            await ready(p);
        });
        await S.step('mastheadCancel', async () => { F.mastheadCancel = await flip(p, SE[app.name], OFF, 'Cancel', 'member-masthead-cancel'); });
        await S.step('removeCancel', async () => { F.removeCancel = await remove(p, SE[app.name], 'Cancel', 'member-remove-cancel'); F.inboxAfterCancels = await inbox(app, to); });
        await S.step('aboutBefore', async () => { F.aboutBefore = {masthead: await about(v, t, 'editorialMasthead', 'member-about-before'), session: await typed(m, `/index.php/${t}/dashboard/editorial`, 'member-session-before')}; });
        await S.step('mastheadOff', async () => {
            F.mastheadOff = await flip(p, SE[app.name], OFF, 'Confirm', 'member-masthead-off');
            F.buttonsAfterMasthead = await buttons(p);
            F.mail1 = await bodyOf(app, to, M_SUBJECT);
            F.inbox1 = await inbox(app, to);
            await p.reload(); await ready(p);
            F.mastheadOffReload = await cells(p, SE[app.name]);
            F.aboutOff = await about(v, t, 'editorialMasthead', 'member-about-off');
        });
        await S.step('mastheadOn', async () => {
            F.mastheadOn = await flip(p, SE[app.name], ON, 'Confirm');
            await sleep(1500);
            F.inbox2 = await inbox(app, to);
            F.aboutOn = await about(v, t, 'editorialMasthead', 'member-about-on');
        });
        await S.step('remove', async () => {
            F.remove = await remove(p, SE[app.name], 'Remove Role', 'member-remove');
            F.buttonsAfterRemove = await buttons(p);
            F.removeMail = await bodyOf(app, to, R_SUBJECT);
            F.sessionAfter = await typed(m, `/index.php/${t}/dashboard/editorial`, 'member-session-after');
            await p.reload(); await ready(p);
            F.removeReload = await cells(p, SE[app.name]);
            F.aboutRemoved = {masthead: await about(v, t, 'editorialMasthead', 'member-about-removed'), history: await about(v, t, 'editorialHistory', 'member-history-removed')};
            F.usersRow = await usersRow(p, t, to);
            await edit(p, t, to);
        });
        await S.step('removedRow', async () => {
            F.removedCancel = await flip(p, SE[app.name], OFF, 'Cancel');
            F.removedOff = await flip(p, SE[app.name], OFF, 'Confirm', 'member-removed-off');
            await sleep(1500);
            F.removedMail = await bodyOf(app, to, M_SUBJECT);
            F.inbox3 = await inbox(app, to);
            await p.reload(); await ready(p);
            F.removedReload = await cells(p, SE[app.name]);
            F.historyOff = await about(v, t, 'editorialHistory', 'member-history-off');
        });
        await S.step('last', async () => {
            F.removeReader = await remove(p, 'Reader', 'Remove Role');
            F.last = await remove(p, 'Author', 'Close', 'member-last');
            F.lastReload = (await p.reload(), await ready(p), await cells(p, 'Author'));
            F.inbox4 = await inbox(app, to);
        });
        await S.step('emptyRow', async () => {
            const o = F.emptyRow = {before: await buttons(p)};
            await press(p, 'Add Another Role');
            o.added = await buttons(p);
            o.rows = (await wiz(p)).rows;
            await press(p, 'Save And Continue');
            await sleep(800); await idle(p);
            await snap(p, 'member-empty-row');
            const w = await wiz(p);
            o.saved = {step: w.step, errors: w.errors, message: w.message};
            o.rowButton = await newRow(p).getByRole('button', {name: 'Remove Role'}).count();
            await press(p, 'Add Another Role');
            await newRow(p, 1).getByRole('button', {name: 'Remove Role'}).click();
            await sleep(300);
            o.twoThenOne = {rows: (await wiz(p)).rows.filter((x) => /^new/.test(x)).length, buttons: await buttons(p)};
        });
    },

    async propose(app, F, S, t) {
        const to = `mem${t}@mail.test`, role = ROLE[app.name];
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, person(`mem${t}`, 'Mira', 'Member', ['author'])]});
        const p = await S.page(), v = await S.page('visitor');
        await signIn(p, `mgr${t}`);
        const asked = [];
        let answer = false;
        p.on('dialog', (d) => { asked.push(`${d.type()}: ${d.message()}`); (d.type() === 'beforeunload' || answer ? d.accept() : d.dismiss()).catch(() => {}); });
        await S.step('cancel', async () => {
            const o = F.cancel = {};
            await edit(p, t, to);
            await press(p, 'Add Another Role');
            await fillRow(p, {role});
            await press(p, 'Cancel');
            o.asked = asked.splice(0);
            o.stayed = {url: rel(p.url()), rows: (await wiz(p)).rows};
            answer = true;
            await p.locator('main').getByRole('button', {name: 'Cancel', exact: true}).click();
            await p.waitForURL(/settings\/access/, {timeout: T});
            await idle(p);
            o.left = {asked: asked.splice(0), url: rel(p.url())};
        });
        await S.step('leave', async () => {
            await edit(p, t, to);
            await press(p, 'Add Another Role');
            await fillRow(p, {role});
            await access(p, t);
            F.leave = {asked: asked.splice(0), invitations: await rowsOf(invTable(p))};
            await edit(p, t, to);
            F.leave.rows = (await wiz(p)).rows;
        });
        await S.step('send', async () => {
            await press(p, 'Add Another Role');
            await fillRow(p, {role});
            await toCompose(p);
            await snap(p, 'propose-compose');
            F.compose = await wiz(p);
            F.sent = await invite(p, `Propose${t}`);
            await snap(p, 'propose-sent');
            F.beforeAccept = {row: await usersRow(p, t, to), invitations: await rowsOf(invTable(p))};
            await edit(p, t, to);
            F.beforeAccept.rows = (await wiz(p)).rows;
            const m = await mailOf(app, to, `Propose${t}`);
            F.mailRoles = m.roles;
            F.accepted = await acceptAs(v, m.accept, app, 'propose-accepted');
            F.afterAccept = {row: await usersRow(p, t, to), invitations: await rowsOf(invTable(p))};
            await edit(p, t, to);
            await snap(p, 'propose-after');
            F.afterAccept.rows = (await wiz(p)).rows;
        });
    },

    async search(app, F, S, t) {
        const to = `mem${t}@mail.test`;
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, person(`mem${t}`, 'Mira', 'Member', ['author', 'reader'])]});
        const p = await S.page();
        await signIn(p, `mgr${t}`);
        await open(p, t);
        await search(p, to);
        await snap(p, 'search-found');
        F.found = {wizard: await wiz(p), buttons: await buttons(p)};
        await S.step('cancelled', async () => { F.mastheadCancel = await flip(p, 'Author', OFF, 'Cancel'); F.removeCancel = await remove(p, 'Reader', 'Cancel'); F.inbox0 = await inbox(app, to); });
        await S.step('typedRow', async () => { await fillRow(p, {role: ROLE[app.name]}); });
        await S.step('confirmed', async () => {
            F.masthead = await flip(p, 'Author', OFF, 'Confirm', 'search-masthead');
            F.remove = await remove(p, 'Reader', 'Remove Role', 'search-remove');
            F.last = await remove(p, 'Author', 'Close', 'search-last');
            F.newRowKept = (await wiz(p)).rows;
            F.buttons = await buttons(p);
            await sleep(1500);
            F.inbox = await inbox(app, to);
        });
        await S.step('left', async () => {
            await access(p, t);
            F.invitations = await rowsOf(invTable(p));
            await edit(p, t, to);
            await snap(p, 'search-edit-after');
            F.editAfter = {author: await cells(p, 'Author'), reader: await cells(p, 'Reader')};
        });
    },

    async disabled(app, F, S, t) {
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']},
            person(`dea${t}`, 'Dora', 'Disabled', ['sectionEditor', 'author', 'reader']), person(`deb${t}`, 'Dirk', 'Disabled', ['sectionEditor', 'author', 'reader'])]});
        const p = await S.page(), v = await S.page('visitor');
        await signIn(p, `mgr${t}`);
        for (const [k, u] of [['edit', 'dea'], ['search', 'deb']]) {
            const to = `${u}${t}@mail.test`;
            await S.step(`${k}-disable`, async () => {
                await access(p, t);
                await rowMenu(p, usersTable(p).locator('tbody tr').filter({hasText: to}), 'Disable User');
                const d = p.getByRole('dialog').filter({has: p.locator('textarea[name="disableReason"]')});
                await d.waitFor({timeout: T});
                await idle(p);
                await d.getByRole('button', {name: 'OK', exact: true}).click();
                await d.waitFor({state: 'hidden', timeout: T});
                await idle(p);
                await access(p, t);
                F[`${k}Menu`] = await rowMenu(p, usersTable(p).locator('tbody tr').filter({hasText: to}));
                F[`${k}Mail0`] = await inbox(app, to);
            });
            await S.step(k, async () => {
                const o = F[k] = {};
                const go = async () => { if (k === 'edit') await edit(p, t, to); else { await open(p, t); await search(p, to); } };
                await go();
                await snap(p, `disabled-${k}`);
                const w = await wiz(p);
                o.wizard = w;
                o.heading = await p.getByRole('heading', {name: 'The user is currently disabled.'}).count();
                o.buttons = await buttons(p);
                o.rows = {se: await cells(p, SE[app.name]), author: await cells(p, 'Author'), reader: await cells(p, 'Reader')};
                o.mastheadCancel = await flip(p, 'Author', OFF, 'Cancel');
                o.masthead = await flip(p, SE[app.name], OFF, 'Confirm', `disabled-${k}-masthead`);
                o.remove = await remove(p, 'Reader', 'Remove Role', `disabled-${k}-remove`);
                o.buttonsAfter = await buttons(p);
                await sleep(1500);
                o.inbox = await inbox(app, to);
                o.mastheadMail = await bodyOf(app, to, M_SUBJECT);
                o.removeMail = await bodyOf(app, to, R_SUBJECT);
                await go();
                o.reopened = {heading: await p.getByRole('heading', {name: 'The user is currently disabled.'}).count(), se: await cells(p, SE[app.name]), reader: await cells(p, 'Reader'), buttons: await buttons(p)};
                o.removedRow = await flip(p, 'Reader', OFF, 'Confirm');
                o.removeSe = await remove(p, SE[app.name], 'Remove Role');
                o.last = await remove(p, 'Author', 'Close', `disabled-${k}-last`);
                o.inboxEnd = await inbox(app, to);
            });
        }
        await S.step('enabled', async () => {
            const to = `dea${t}@mail.test`;
            await access(p, t);
            await rowMenu(p, usersTable(p).locator('tbody tr').filter({hasText: to}), 'Enable User');
            const d = p.getByRole('dialog').last();
            await d.waitFor({timeout: T});
            await idle(p);
            await snap(p, 'disabled-enable-dialog');
            await d.getByRole('button', {name: 'OK', exact: true}).click();
            await d.waitFor({state: 'hidden', timeout: T}).catch(() => {});
            await edit(p, t, to);
            F.enabledEdit = {heading: await p.getByRole('heading', {name: 'The user is currently disabled.'}).count(), buttons: await buttons(p)};
            await open(p, t);
            await search(p, to);
            F.enabledSearch = {heading: await p.getByRole('heading', {name: 'The user is currently disabled.'}).count(), buttons: await buttons(p)};
        });
        await S.step('about', async () => { F.about = {masthead: await about(v, t, 'editorialMasthead', 'disabled-about'), history: await about(v, t, 'editorialHistory', 'disabled-history')}; });
    },

    async reviewer(app, F, S, t) {
        if (app.name === 'ops') { F.skipped = 'no reviewer role'; return; }
        const to = `mem${t}@mail.test`, role = {ojs: 'Reviewer', omp: 'External Reviewer'}[app.name];
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, person(`mem${t}`, 'Rhea', 'Reviewing', ['externalReviewer', 'author'])]});
        const p = await S.page(), v = await S.page('visitor');
        await signIn(p, `mgr${t}`);
        await edit(p, t, to);
        await snap(p, 'reviewer-edit');
        F.before = {row: await cells(p, role), author: await cells(p, 'Author')};
        await open(p, t); await search(p, to);
        F.search = {row: await cells(p, role)};
        await edit(p, t, to);
        await S.step('remove', async () => {
            F.remove = await remove(p, role, 'Remove Role', 'reviewer-remove');
            await p.reload(); await ready(p);
            F.reload = await cells(p, role);
            F.inbox = await inbox(app, to);
            F.history = await about(v, t, 'editorialHistory', 'reviewer-history');
        });
    },

    async unlisted(app, F, S, t) {
        const to = `mem${t}@mail.test`;
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, person(`mem${t}`, 'Una', 'Unlisted', ['sectionEditor', 'author', 'reader'])]});
        const p = await S.page(), v = await S.page('visitor');
        await signIn(p, `mgr${t}`);
        await edit(p, t, to);
        F.mastheadBefore = await about(v, t, 'editorialMasthead', 'unlisted-masthead');
        F.removeAuthor = await remove(p, 'Author', 'Remove Role');
        F.historyAuthor = await about(v, t, 'editorialHistory', 'unlisted-history-author');
        F.removeListed = await remove(p, SE[app.name], 'Remove Role');
        F.historyBoth = await about(v, t, 'editorialHistory', 'unlisted-history-both');
    },

    async self(app, F, S, t) {
        const to = `mgr${t}@mail.test`, own = {ojs: 'Journal manager', omp: 'Press manager', ops: 'Preprint Server manager'}[app.name];
        await app.api.createContext({tag: t, users: [person(`mgr${t}`, 'Mona', 'Manager', ['manager', 'author'])]});
        const p = await S.page();
        await signIn(p, `mgr${t}`);
        F.menu = await edit(p, t, to);
        F.before = await wiz(p);
        await S.step('masthead', async () => { F.masthead = await flip(p, own, OFF, 'Confirm'); });
        await S.step('remove', async () => {
            const o = F.remove = {before: await cells(p, own)};
            await held(p, own).getByRole('button', {name: 'Remove Role', exact: true}).click();
            const d = p.getByRole('dialog', {name: 'Remove Role'});
            await d.waitFor({timeout: T});
            o.calls = await sent(p, async () => { await d.getByRole('button', {name: 'Remove Role', exact: true}).click(); await sleep(3000); });
            await snap(p, 'self-after-remove');
            o.dialogAfter = await dialogOf(p);
            o.after = await cells(p, own);
            o.inbox = await inbox(app, to);
        });
        await S.step('reload', async () => { F.reload = await typed(p, rel(p.url()).replace(/#.*/, ''), 'self-reload'); F.dashboard = await typed(p, `/index.php/${t}/dashboard/editorial`, 'self-dashboard'); });
        // The other end: a second manager-level role is left after the removal.
        if (app.name !== 'ops') await S.step('stillManager', async () => {
            const x = `${t}z`, me = `mgr${x}@mail.test`;
            await app.api.createContext({tag: x, users: [person(`mgr${x}`, 'Mona', 'Twice', ['manager', 'productionEditor'])]});
            const q = await S.page('twice');
            await signIn(q, `mgr${x}`);
            await edit(q, x, me);
            const o = F.stillManager = {before: await cells(q, own)};
            await held(q, own).getByRole('button', {name: 'Remove Role', exact: true}).click();
            const d = q.getByRole('dialog', {name: 'Remove Role'});
            await d.waitFor({timeout: T});
            o.calls = await sent(q, async () => { await d.getByRole('button', {name: 'Remove Role', exact: true}).click(); await sleep(3000); });
            await snap(q, 'self-still-manager');
            o.dialogAfter = await dialogOf(q);
            o.after = await cells(q, own);
            o.reload = await typed(q, rel(q.url()).replace(/#.*/, ''), 'self-still-manager-reload');
        });
    },

    async stale(app, F, S, t) {
        const to = `mem${t}@mail.test`;
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, person(`mem${t}`, 'Stella', 'Stale', ['author', 'reader'])]});
        const p = await S.page(), q = await S.page('second');
        await signIn(p, `mgr${t}`);
        await signIn(q, 'admin');
        await edit(p, t, to);
        await q.goto(rel(p.url()).replace(/#.*/, '')); await ready(q);
        F.firstTab = await remove(p, 'Reader', 'Remove Role');
        await S.step('secondRemovesSame', async () => {
            const o = F.second = {before: await cells(q, 'Reader')};
            await held(q, 'Reader').getByRole('button', {name: 'Remove Role', exact: true}).click();
            const d = q.getByRole('dialog', {name: 'Remove Role'});
            await d.waitFor({timeout: T});
            o.calls = await sent(q, async () => { await d.getByRole('button', {name: 'Remove Role', exact: true}).click(); await sleep(3000); });
            const s = await snap(q, 'stale-second');
            o.dialog = await dialogOf(q); o.notices = s.notices; o.after = await cells(q, 'Reader');
            o.inbox = await inbox(app, to);
        });
        await S.step('secondRemovesLast', async () => {
            const x = `las${t}`;
            await app.api.createContext({tag: `${t}y`, users: [{username: `mgr${t}`, roles: ['manager']}, person(x, 'Lasse', 'Last', ['author', 'reader'])]});
            await edit(p, `${t}y`, `${x}@mail.test`);
            await q.goto(rel(p.url()).replace(/#.*/, '')); await ready(q);
            F.lastFirst = await remove(p, 'Reader', 'Remove Role');
            F.lastSecond = await remove(q, 'Author', 'Remove Role', 'stale-last');
            await p.reload(); await ready(p);
            F.lastRows = (await wiz(p)).rows;
            F.lastUsersRow = await usersRow(p, `${t}y`, `${x}@mail.test`);
        });
    },

    async regrant(app, F, S, t) {
        const to = `mem${t}@mail.test`, none = `non${t}@mail.test`;
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, person(`mem${t}`, 'Regina', 'Regranted', ['sectionEditor', 'author']),
            person(`non${t}`, 'Nora', 'Norole', [], {pastRoles: [{role: 'author'}, {role: 'reader'}]})]});
        const p = await S.page(), v = await S.page('visitor');
        await signIn(p, `mgr${t}`);
        await edit(p, t, to);
        await remove(p, SE[app.name], 'Remove Role');
        await press(p, 'Add Another Role');
        F.offered = (await newRow(p).locator('select[name="userGroupId"] option').allInnerTexts()).map((x) => flat(x));
        await S.step('again', async () => {
            await fillRow(p, {role: SE[app.name], masthead: ON});
            await toCompose(p);
            F.sent = await invite(p, `Again${t}`);
            const m = await mailOf(app, to, `Again${t}`);
            F.mailBody = m.body.replace(/^.*?Privacy Policy\./, '').slice(0, 700);
            F.accepted = await acceptAs(v, m.accept, app, 'regrant-accepted');
            await edit(p, t, to);
            await snap(p, 'regrant-edit');
            F.rows = (await wiz(p)).rows;
        });
        await S.step('pages', async () => { F.pages = {masthead: await about(v, t, 'editorialMasthead', 'regrant-masthead'), history: await about(v, t, 'editorialHistory', 'regrant-history')}; });
        await S.step('oldRow', async () => {
            const rows = p.locator('main tbody tr').filter({has: p.locator('td:first-child', {hasText: new RegExp(`^\\s*${SE[app.name]}\\s*$`)})});
            const i = (await rows.allInnerTexts()).findIndex((x) => /User Removed/.test(x));
            F.oldRow = await flip(p, SE[app.name], OFF, 'Confirm', 'regrant-old', i);
            await p.reload(); await ready(p);
            F.oldRowRows = (await wiz(p)).rows;
            F.oldRowPages = {masthead: await about(v, t, 'editorialMasthead', 'regrant-masthead-2'), history: await about(v, t, 'editorialHistory', 'regrant-history-2')};
        });
        await S.step('noRole', async () => {
            await edit(p, t, none);
            await snap(p, 'regrant-norole');
            F.noRole = {rows: (await wiz(p)).rows, buttons: await buttons(p)};
            F.noRole.masthead = await flip(p, 'Author', OFF, 'Confirm');
        });
    },

    async lang(app, F, S, t) {
        for (const [k, primaryLocale, ui] of [['enJournalFrUi', 'en', 'fr_CA'], ['frJournalEnUi', 'fr_CA', 'en'], ['frJournalFrUi', 'fr_CA', 'fr_CA']]) {
            await S.step(k, async () => {
                const x = `${t}${k.slice(0, 2)}${ui.slice(0, 2)}`.toLowerCase(), to = `mem${x}@mail.test`;
                const c = await app.api.createContext({tag: x, context: {primaryLocale, supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA'], name: {en: `Scratch ${x}`, fr_CA: `Essai ${x}`}}, users: [{username: `mgr${x}`, roles: ['manager']}, person(`mem${x}`, 'Lena', 'Langue', ['author', 'reader'])]});
                const id = (c.users || []).find((u) => u.username === `mem${x}`)?.id;
                const p = await S.page(k);
                await signIn(p, `mgr${x}`);
                await p.goto(`/index.php/${x}/${ui}/management/settings/user/${id}`);
                await ready(p);
                await snap(p, `lang-${k}`);
                const o = F[k] = {url: rel(p.url()), wizard: await wiz(p)};
                const rows = p.locator('main tbody tr');
                const answer = async (name, act) => {
                    const calls = await sent(p, async () => {
                        await act();
                        const d = p.getByRole('dialog').last();
                        await d.waitFor({timeout: T});
                        await snap(p, `lang-${k}-${name}`);
                        o[`${name}Dialog`] = await dialogOf(p);
                        await d.getByRole('button').filter({hasNotText: /^\s*(Close|Fermer)\s*$/}).first().click();
                        await sleep(1500);
                        o[`${name}After`] = await closeError(p);
                    });
                    o[`${name}Calls`] = calls;
                };
                await answer('masthead', () => rows.first().locator('select[name="masthead"]').selectOption({index: 1}));
                await answer('remove', () => rows.last().locator('button').last().click());
                await answer('removedRow', () => rows.last().locator('select[name="masthead"]').selectOption({index: 1}));
                o.rows = (await wiz(p)).rows;
                await sleep(1500);
                const found = (await app.mail._search({to})).messages || [];
                o.mails = [];
                for (const m of found) { const f = await app.mail.fullMessage(m.ID); o.mails.push({subject: f.Subject, text: flat(f.Text, 900)}); }
            });
        }
    },
};

forEachApp(async (app) => {
    const parts = process.env.PART ? process.env.PART.split(',') : Object.keys(PARTS);
    for (const part of parts) {
        const t = tag('u06sk2');
        const F = {app: app.name, run: process.env.PROBE_RUN || null, tag: t, errors: {}};
        const opened = {};
        const S = {
            async page(name = 'manager') { if (!opened[name]) opened[name] = await launch(app); return opened[name].page; },
            async step(name, fn) {
                try { await fn(); } catch (e) {
                    F.errors[name] = String(e.message || e).split('\n').slice(0, 3).join(' ').slice(0, 400);
                    console.log(`[${app.name}] ${part}/${name} FAILED: ${F.errors[name]}`);
                    if (opened.manager) await snap(opened.manager.page, `${part}-failed-${name}`).catch(() => {});
                }
                record(`k2-${part}`, F);
            },
        };
        try { await PARTS[part](app, F, S, t); } catch (e) { F.errors.top = String(e.stack || e).slice(0, 800); console.log(`[${app.name}] ${part} FAILED: ${e.message}`); }
        finally { record(`k2-${part}`, F); for (const b of Object.values(opened)) await b.close().catch(() => {}); }
        console.log(`[${app.name}] ${part} done, errors: ${Object.keys(F.errors).join(', ') || 'none'}`);
    }
});
