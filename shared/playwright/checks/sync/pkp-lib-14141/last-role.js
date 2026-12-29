// PR review of pkp/pkp-lib#14141 + pkp/ui-library#1114 (main) and #14142 + #1115 (stable-3_5_0),
// issue pkp/pkp-lib#12934: "Remove Role" on a member's last role gives them the default Reader role.
//
// Walks (PART picks some, comma separated; each has members of its own, so parts can run in any order):
//   core     last role removed: the question, Cancel, confirm, both rows, the users list, the masthead
//            choice, the email; then "Remove Role" on that Reader role; two roles removed one by one
//   self     the manager's own only role, on the screen and through the API; then with a role that starts
//            later beside it (round 3)
//   pending  the issue's own story: an invitation to Reader is waiting, the last role is removed, then
//            the member accepts (and the same with an invitation to Reader and Author together)
//   newrow   a Reader row filled in but not sent when the last role is removed; then Save And Continue
//   dates    the other role starts later, then that later role is the only one left; the other role has an
//            end date still to come (dates set in the database; an accepted invitation makes the first two)
//   reader   "Remove Role" on Reader while the other role starts later, then while the other role has an end
//            date still to come; a last Reader role ended through the API (round 2)
//   second   two roles ended through the API within one clock second, tried on four members (round 3)
//   stale    a page opened before another manager removed the member's other role
//   disabled a disabled member's last role
//
// Run (`main`; PKP_E2E_LINE=stable-3_5_0 and PROBE_FEATURE=sync-3_5 for 3.5):
//   PART=core PROBE_RUN=core PROBE_FEATURE=sync PROBE_AGENT=pr14141 node bin/probe.js ojs \
//       shared/playwright/checks/sync/pkp-lib-14141/last-role.js
const {forEachApp, launch, signIn, record, shot, idle, tag, sql: query, apiAs} = require('../../../probe');

const parts = (process.env.PART || 'core,self,pending,newrow,dates,reader,second,stale,disabled').split(',');
const flat = (s, n = 1500) => (s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const today = () => new Date().toISOString().slice(0, 10);

forEachApp(async (app) => {
    const T = tag('lastrole');
    const facts = {app: app.name, line: app.line || 'main', parts: {}};
    const u = (n) => `${T}${n}`;
    const mail = (n) => `${u(n)}@mail.test`;
    const ctx = await app.api.createContext({
        tag: T,
        users: [
            {username: u('mgr'), roles: ['manager']},
            {username: u('mgr2'), roles: ['manager']},
            {username: u('mgr3'), roles: ['manager', 'author']},
            {username: u('one'), roles: ['sectionEditor']},
            {username: u('two'), roles: ['sectionEditor', 'author']},
            {username: u('pend'), roles: ['author']},
            {username: u('mix'), roles: ['sectionEditor']},
            {username: u('row'), roles: ['author']},
            {username: u('later'), roles: ['author', 'sectionEditor']},
            {username: u('ends'), roles: ['author', 'sectionEditor']},
            {username: u('rlater'), roles: ['reader', 'sectionEditor']},
            {username: u('rends'), roles: ['reader', 'sectionEditor']},
            {username: u('ronly'), roles: ['reader']},
            ...[1, 2, 3, 4].map((n) => ({username: u(`sec${n}`), roles: ['sectionEditor', 'author']})),
            {username: u('ended'), roles: ['reader', 'author']},
            {username: u('stale'), roles: ['author', 'reader']},
            {username: u('dis'), roles: ['author']},
        ],
    });
    const sql = (q) => query(app, q);
    const id = (n) => Number(sql(`select user_id from users where username='${u(n)}'`));
    const roles = (n) =>
        sql(
            `select ug.role_id||' start='||coalesce(uug.date_start::date::text,'-')||' end='||coalesce(uug.date_end::date::text,'-')||' masthead='||coalesce(uug.masthead::text,'-')
             from user_user_groups uug join user_groups ug on ug.user_group_id=uug.user_group_id
             where ug.context_id=${ctx.contextId} and uug.user_id=${id(n)} order by uug.user_user_group_id`
        ).split('\n').filter(Boolean);
    const group = (roleId, n) =>
        Number(
            sql(`select ug.user_group_id from user_user_groups uug join user_groups ug on ug.user_group_id=uug.user_group_id
                 where ug.context_id=${ctx.contextId} and uug.user_id=${id(n)} and ug.role_id=${roleId} limit 1`)
        );
    const {page, close} = await launch(app);
    page.setDefaultTimeout(15_000);
    const open = async (p, n) => {
        await p.goto(app.url(`/index.php/${ctx.path}/en/management/settings/user/${id(n)}`));
        await p.getByRole('heading', {name: /Enter details/}).waitFor();
        await p.getByRole('button', {name: 'Remove Role'}).first().waitFor();
        await idle(p);
    };
    const table = async (p) =>
        (await p.getByRole('row').evaluateAll((rows) =>
            rows.map((r) =>
                [...r.cells]
                    .map((c) => (c.querySelector('select') ? `[${c.querySelector('select').selectedOptions[0]?.text || ''}]` : c.innerText))
                    .join(' | ')
            )
        )).map((r) => flat(r, 200));
    // Press the nth active "Remove Role", read the window, answer it.
    const press = async (p, nth = 0, answer = 'Remove Role') => {
        await p.locator('table').getByRole('button', {name: 'Remove Role'}).nth(nth).click();
        const d = p.getByRole('dialog', {name: 'Remove Role'});
        await d.waitFor();
        const out = {text: flat(await d.innerText()), buttons: await d.getByRole('button').allInnerTexts()};
        const has = out.buttons.map((b) => b.trim()).includes(answer);
        const pressed = has ? answer : 'Close';
        const res = pressed === 'Remove Role' ? p.waitForResponse((r) => r.url().includes('/endRole/')) : null;
        await d.getByRole('button', {name: pressed, exact: true}).click();
        out.pressed = pressed;
        if (res) out.status = (await res).status();
        await idle(p);
        out.openAfter = (await p.getByRole('dialog').allInnerTexts()).map((t) => flat(t, 300));
        return out;
    };
    const invite = async (p, n, roleNames) => {
        await open(p, n);
        for (const [i, role] of roleNames.entries()) {
            // By the date box: from the second row on the role select has lost its label.
            const rows = p.locator('tr').filter({has: p.locator('input[type=date]')});
            if ((await rows.count()) < i + 1) await p.getByRole('button', {name: 'Add Another Role'}).click();
            const row = rows.nth(i);
            const sel = row.locator('select').first();
            const label = (await sel.locator('option').allInnerTexts()).find((o) => o.trim().toLowerCase() === role);
            await sel.selectOption({label});
            await row.locator('input[type=date]').fill(today());
            await row.locator('select').last().selectOption({index: 1}).catch(() => {});
        }
    };
    const send = async (p) => {
        await p.getByRole('button', {name: 'Save And Continue'}).click();
        await p.getByRole('button', {name: 'Invite user to the role'}).waitFor();
        await idle(p);
        await p.getByRole('button', {name: 'Invite user to the role'}).click();
        await p.getByRole('dialog').filter({hasText: 'Invitation Sent'}).waitFor();
    };
    const acceptAs = async (n, name) => {
        const m = await app.mail.find({to: mail(n), contains: 'invitation/accept'});
        const html = (await app.mail.fullMessage(m.ID)).HTML;
        const link = html.match(/href=['"]([^'"]*\/invitation\/accept\?[^'"]+)['"]/i)[1].replace(/&amp;/g, '&');
        const b = await launch(app);
        try {
            await b.page.goto(link);
            const btn = b.page.getByRole('button', {name: /^Accept And Continue/});
            await btn.waitFor();
            await idle(b.page);
            const res = b.page.waitForResponse((r) => /\/finalize/.test(r.url()));
            await btn.click();
            const r = await res;
            await idle(b.page);
            const out = {
                status: r.status(),
                body: r.status() === 200 ? 'ok' : flat(await r.text(), 600),
                dialogs: (await b.page.getByRole('dialog').allInnerTexts()).map((t) => flat(t, 400)),
                main: flat(await b.page.locator('main').innerText(), 900),
            };
            await shot(b.page, `accept-${name}`);
            return out;
        } finally {
            await b.close();
        }
    };

    const walks = {
        async core() {
            const f = {};
            await open(page, 'one');
            f.before = await table(page);
            f.cancel = await press(page, 0, 'Cancel');
            f.rolesAfterCancel = roles('one');
            f.remove = await press(page);
            f.after = await table(page);
            await shot(page, 'after-last-role');
            f.roles = roles('one');
            const m = await app.mail.find({to: mail('one'), subject: 'You have been removed from a role'});
            f.email = flat((await app.mail.fullMessage(m.ID)).Text);
            f.readerPress = await press(page);
            f.rolesEnd = roles('one');
            await open(page, 'two');
            f.twoFirst = await press(page);
            f.twoSecond = await press(page);
            f.twoTable = await table(page);
            f.twoRoles = roles('two');
            await page.goto(app.url(`/index.php/${ctx.path}/en/management/settings/access`));
            const row = page.getByRole('row').filter({hasText: mail('one')});
            await row.waitFor();
            f.listRow = flat(await row.innerText());
            return f;
        },
        async self() {
            const f = {};
            await open(page, 'mgr');
            f.screen = await press(page);
            const r = await apiAs(page, 'PUT', `users/${id('mgr')}/endRole/${group(16, 'mgr')}`);
            f.api = {status: r.status(), body: flat(await r.text(), 300)};
            f.roles = roles('mgr');
            sql(`update user_user_groups set date_start='2030-01-01' where user_id=${id('mgr3')} and user_group_id=${group(65536, 'mgr3')}`);
            const own = await launch(app);
            try {
                own.page.setDefaultTimeout(15_000);
                await signIn(own.page, u('mgr3'));
                await open(own.page, 'mgr3');
                f.besideLater = await press(own.page);
                f.besideLaterRoles = roles('mgr3');
            } finally {
                await own.close();
            }
            return f;
        },
        async pending() {
            const f = {};
            for (const [n, names] of [['pend', ['reader']], ['mix', ['reader', 'author']]]) {
                await invite(page, n, names);
                await send(page);
                await open(page, n);
                const x = {invited: names, remove: await press(page), rolesAfterRemove: roles(n)};
                x.accept = await acceptAs(n, n);
                x.rolesAfterAccept = roles(n);
                f[n] = x;
            }
            return f;
        },
        async newrow() {
            const f = {};
            await invite(page, 'row', ['reader']);
            f.before = await table(page);
            f.remove = await press(page);
            f.after = await table(page);
            await shot(page, 'newrow-after');
            await page.getByRole('button', {name: 'Save And Continue'}).click();
            await idle(page);
            f.afterSave = {
                table: await table(page),
                dialogs: (await page.getByRole('dialog').allInnerTexts()).map((t) => flat(t, 300)),
                main: flat(await page.locator('main').innerText(), 1200),
            };
            await shot(page, 'newrow-saved');
            return f;
        },
        async dates() {
            const f = {};
            const sub = group(17, 'later');
            sql(`update user_user_groups set date_start='2030-01-01' where user_id=${id('later')} and user_group_id=${sub}`);
            await open(page, 'later');
            f.laterBefore = await table(page);
            f.later = await press(page);
            f.laterRoles = roles('later');
            f.laterOnly = await press(page);
            f.laterOnlyRoles = roles('later');
            sql(`update user_user_groups set date_end='2030-01-01' where user_id=${id('ends')} and user_group_id=${group(17, 'ends')}`);
            await open(page, 'ends');
            f.ends = await press(page);
            f.endsRoles = roles('ends');
            return f;
        },
        async reader() {
            const f = {};
            const readerNth = async () => (await table(page)).findIndex((r) => /^Reader/.test(r)) - 1;
            sql(`update user_user_groups set date_start='2030-01-01' where user_id=${id('rlater')} and user_group_id=${group(17, 'rlater')}`);
            await open(page, 'rlater');
            f.laterTable = await table(page);
            f.later = await press(page, await readerNth());
            await shot(page, 'reader-later');
            f.laterRoles = roles('rlater');
            sql(`update user_user_groups set date_end='2030-01-01' where user_id=${id('rends')} and user_group_id=${group(17, 'rends')}`);
            await open(page, 'rends');
            f.endsTable = await table(page);
            f.ends = await press(page, await readerNth());
            f.endsRoles = roles('rends');
            const r = await apiAs(page, 'PUT', `users/${id('ronly')}/endRole/${group(1048576, 'ronly')}`);
            f.api = {status: r.status(), body: flat(await r.text(), 300)};
            f.onlyRoles = roles('ronly');
            // The other role has ended: Reader is the last one again.
            sql(`update user_user_groups set date_end='2026-01-01', date_start='2025-01-01' where user_id=${id('ended')} and user_group_id=${group(65536, 'ended')}`);
            const e = await apiAs(page, 'PUT', `users/${id('ended')}/endRole/${group(1048576, 'ended')}`);
            f.endedApi = {status: e.status(), body: flat(await e.text(), 300)};
            f.endedRoles = roles('ended');
            return f;
        },
        async second() {
            const f = {};
            await open(page, 'sec1');
            for (const n of ['sec1', 'sec2', 'sec3', 'sec4']) {
                const [a, b] = [group(17, n), group(65536, n)];
                // Start just after a second has turned, so both calls fit in it.
                await page.waitForTimeout(1000 - (Date.now() % 1000) + 20);
                const first = await apiAs(page, 'PUT', `users/${id(n)}/endRole/${a}`);
                const second = await apiAs(page, 'PUT', `users/${id(n)}/endRole/${b}`);
                const ends = sql(`select count(distinct date_end) from user_user_groups where user_id=${id(n)} and date_end is not null`);
                f[n] = {statuses: [first.status(), second.status()], sameSecond: Number(ends) === 1, roles: roles(n)};
            }
            return f;
        },
        async stale() {
            const f = {};
            await open(page, 'stale');
            f.table = await table(page);
            const readerNth = f.table.findIndex((r) => /^Reader/.test(r)) - 1;
            const second = await launch(app);
            try {
                await signIn(second.page, u('mgr2'));
                await open(second.page, 'stale');
                f.other = await press(second.page, readerNth === 0 ? 1 : 0);
            } finally {
                await second.close();
            }
            f.rolesBetween = roles('stale');
            f.onStalePage = await press(page, readerNth);
            f.roles = roles('stale');
            return f;
        },
        async disabled() {
            const f = {};
            sql(`update users set disabled=1 where user_id=${id('dis')}`);
            await open(page, 'dis');
            f.remove = await press(page);
            f.roles = roles('dis');
            return f;
        },
    };
    try {
        await signIn(page, u('mgr'));
        for (const p of parts) {
            try {
                facts.parts[p] = await walks[p]();
            } catch (e) {
                facts.parts[p] = {error: flat(String(e.stack || e), 700)};
                await shot(page, `error-${p}`).catch(() => {});
            }
        }
        record('last-role', facts);
        console.log(JSON.stringify(facts, null, 1));
    } finally {
        await close();
    }
});
