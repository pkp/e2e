// U07 on stable-3_5_0, claim check chunk K4: "Editorial Masthead", "Peer Reviewers in Previous Year", "Editorial History" and the
// settings behind them (spec lines/stable-3_5_0/docs/specs/U07-journal-identity-and-about-pages.md: Rules 14–16, Settings bullets 2–4;
// register A10, OPS4, retired A4, A5, A13; notes e, r, s, t, z, ad, td11–td14, v5, v6, v9, f-a10, f-ops4).
// It drives what `main`'s kept sweeps do not; run those too, with the same PROBE_FEATURE and PROBE_AGENT, for the role boxes, the lists,
// "Disable User", "Remove User", "Remove Role", "Merge user", the invitations, the order list and a context with no masthead rows:
//   PART=masthead … node bin/probe.js <app> shared/playwright/checks/U07/SW2/sw2.js   (its step `cancel` stops on 3.5's window: part `cancel` here)
//   PART=team     … node bin/probe.js <app> shared/playwright/checks/U07/SW3/sw3.js   (its step `s9` stops at the same window)
//
// Scratch contexts per app and run (tag u07k4<run>…): `s` main, `n` the manager role listed, `f` French primary, `c` made on "Create
// Journal". PART= one or more of (comma separated, default all, in this order; `seed` writes outFile('k4-seed.json'), which the others
// read; a part that changes the lists wants a new seed to run again, i.e. another PROBE_RUN):
//   seed      contexts, users, the reviews; two start dates written in the database (an earlier year, and none, as a journal upgraded
//             from 3.4 has them)
//   levels    s: both pages signed out and with one account per permission level: lists, "Edit" links
//   periods   s: the year of an earlier start, no start date, a role held again after it ended; the family name changed on the profile
//   ended     s: the masthead choice of an ended role, changed on the "Edit" page; the email
//   choice    s: "Cancel", then "Confirm", in the window that follows a changed choice; the email; and back
//   cancel    s, OJS and OMP: reviewers listed, then "Cancel Reviewer" on a submitted review of last year
//   offon     s: another role order and the reviewers box saved, the enrollment box unticked and saved: both pages per level, a member
//             invited meanwhile; the box ticked and saved again: the order, the reviewers box, the member's choice
//   nostart   n: "Consider role in masthead list" on the manager role; the administrator, whose role has no start date
//   create    c: a journal made on "Create Journal": its "Editorial Masthead" tab and both pages
//   french    f: French masthead, order list, users list, a role invitation's email (OPS4; OJS and OMP the control)
//
// Run (each app twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U07-stable-3_5_0 PROBE_AGENT=ccK4 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U07-stable-3_5_0/K4/k4.js
// Facts: k4-facts-<run>-<app>.json; each screen k4-<label>-<run>-<app>.json / .png; what died: k4-summary. No other file is read.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql: kitSql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'levels', 'periods', 'ended', 'choice', 'cancel', 'offon', 'nostart', 'create', 'french'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const LAST = new Date().getFullYear() - 1;
const TODAY = new Date().toISOString().slice(0, 10);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const ENROLL = /^Present a masthead based on user enrollments$/;
const LISTING = /^Enable listing of reviewers on the masthead$/;

/** The masthead or history page as data. */
const readList = (page) => page.evaluate(() => {
    const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const root = document.querySelector('.page_masthead') || document.body;
    const o = {url: location.pathname, h1: txt(root.querySelector('h1')), order: [...root.children].map((e) => `${e.tagName}: ${txt(e).slice(0, 160)}`), roles: {}};
    let head = null;
    for (const e of root.children) {
        if (e.tagName === 'H2') { head = txt(e); o.roles[head] = []; }
        if (e.tagName === 'UL' && head) for (const li of e.children) o.roles[head].push(`${txt(li)}${li.querySelector('.orcid a') ? ' [ORCID]' : ''}`);
    }
    o.edit = [...root.querySelectorAll('a.cmp_edit_link')].map((a) => `${txt(a)} -> ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`);
    return o;
});

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const SE = isOJS ? 'Section editor' : isOMP ? 'Series editor' : 'Moderator';
    const EB = 'Editorial Board Member';
    const MG = isOJS ? 'Journal manager' : isOMP ? 'Press manager' : 'Preprint Server manager';
    const seedFile = outFile('k4-seed.json');
    const sql = (q) => String(kitSql(app, q) || '').trim();
    const {page, close} = await launch(app);
    const asked = [];
    page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message()} @ ${rel(page.url())}`); await d.accept().catch(() => {}); });
    let S = PARTS.includes('seed') ? null : JSON.parse(fs.readFileSync(seedFile, 'utf8'));

    const snap = async (name, p = page) => { const s = await screen(p); record(`k4-${name}`, s); await shot(p, `k4-${name}`).catch(() => {}); return s; };
    const at = (c, path = '', lang = 'en') => app.url(`/index.php/${S.t}${c}/${lang}${path}`);
    const go = async (url) => { const r = await page.goto(url); await idle(page); return r ? r.status() : null; };
    const as = (c, u) => signIn(page, u === 'admin' ? 'admin' : `${S.t}${c}${u}`, {contextPath: `${S.t}${c}`});
    const mailOf = (c, u) => `${S.t}${c}${u}@mail.test`;
    const pub = async (c, which, name, lang) => {
        const status = await go(at(c, `/about/${which === 'h' ? 'editorialHistory' : 'editorialMasthead'}`, lang));
        if (name) await snap(name);
        return {status, ...(await readList(page))};
    };
    const both = async (c, name) => ({m: await pub(c, 'm', `${name}-masthead`), h: await pub(c, 'h', `${name}-history`)});
    const anon = async (c, name) => { await signOut(page).catch(() => {}); return both(c, name); };

    // Settings › Website › "Appearance" › "Editorial Masthead"
    const mastheadTab = async (c, lang = 'en') => {
        await page.goto('about:blank');
        await go(at(c, '/management/settings/website', lang));
        await page.locator('#appearance-button').click(); await idle(page);
        await page.locator('#appearance').getByRole('tab', {name: lang === 'en' ? 'Editorial Masthead' : 'Entête', exact: true}).click(); await idle(page); await sleep(500);
        const form = page.locator('#appearance [role="tabpanel"]:visible form').first();
        await form.waitFor({timeout: T});
        return form;
    };
    const readTab = async (form) => {
        const box = async (n) => { const b = form.getByRole('checkbox', {name: n}); return (await b.count()) ? b.isChecked() : 'absent'; };
        return {enroll: await box(ENROLL), listing: await box(LISTING), text: flat(await form.innerText(), 1600), roles: (await form.locator('button').allInnerTexts()).map((x) => flat(x)).filter((x) => /^(Increase|Avancer)/.test(x))};
    };
    const save = async (form) => {
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\//.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
        await form.getByRole('button', {name: 'Save', exact: true}).click();
        const status = (await w).status();
        const saved = await form.locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 8000}).then(() => true).catch(() => false);
        await idle(page);
        return {status, saved};
    };

    // Settings › Users & Roles
    const editPage = async (c, u) => {
        await go(at(c, `/management/settings/user/${S.ids[c][u]}`));
        await page.getByRole('button', {name: 'Save And Continue'}).waitFor({timeout: T}); await idle(page); await sleep(500);
    };
    const heldRow = (role) => page.getByRole('row').filter({hasText: role}).filter({hasNot: page.getByLabel(/^Select a new role/)}).first();
    const heldRows = async () => page.getByRole('row').evaluateAll((rs) => rs.map((r) => [...r.querySelectorAll('th,td')].map((x) => { const s = x.querySelector('select'); return s ? `[${s.options[s.selectedIndex] ? s.options[s.selectedIndex].text.trim() : ''}]` : x.innerText.replace(/\s+/g, ' ').trim(); }).join(' | ')));
    /** The choice of a held role changed; the window that follows answered with `answer`. */
    const change = async (c, u, role, label, answer, name) => {
        const o = {}; await editPage(c, u);
        const select = heldRow(role).getByRole('combobox');
        const since = new Date(Date.now() - 2000);
        await select.selectOption({label});
        const win = page.getByRole('dialog', {name: 'Confirm masthead visibility change'}); await win.waitFor({timeout: T});
        o.window = flat((await snap(`${name}-window`)).text.dialog);
        const w = answer === 'Confirm' ? page.waitForResponse((r) => /\/masthead\//.test(r.url()), {timeout: T}) : null;
        await win.getByRole('button', {name: answer, exact: true}).click();
        if (w) o.status = (await w).status();
        await win.waitFor({state: 'hidden', timeout: T}); await idle(page); await sleep(700);
        const after = await snap(`${name}-after`);
        o.windowAfter = flat(after.text.dialog); o.notices = after.notices; o.samePage = await heldRows();
        await page.reload(); await idle(page); await page.getByRole('button', {name: 'Save And Continue'}).waitFor({timeout: T}); await sleep(500);
        o.reloaded = await heldRows();
        if (w) {
            const m = await app.mail.find({to: mailOf(c, u), since}).catch(() => null); const full = m && (await app.mail.fullMessage(m.ID));
            o.email = full ? {subject: full.Subject, text: flat(full.Text, 900)} : null;
        } else { await sleep(3000); o.emails = await app.mail.count({to: mailOf(c, u), since}).catch((e) => String(e.message)); }
        return o;
    };
    /** "Invite to a role" for an account that exists, accepted from its email. */
    const invite = async (c, u, role, choice, name) => {
        const o = {}; const email = mailOf(c, u);
        await go(at(c, '/management/settings/access'));
        await page.getByRole('button', {name: 'Invite to a role'}).click();
        await page.getByLabel(/Search for a user by email address/).fill(email);
        await page.getByRole('button', {name: 'Search User', exact: true}).click();
        const row = page.getByRole('row').filter({has: page.getByLabel(/^Select a new role/)}).last();
        await row.waitFor({timeout: T}); await idle(page);
        o.roles = (await row.getByRole('combobox').first().locator('option').allInnerTexts()).map((x) => flat(x));
        o.role = o.roles.find((x) => (role instanceof RegExp ? role.test(x) : x === role));
        await row.getByRole('combobox').first().selectOption({label: o.role});
        await row.getByRole('textbox').first().fill(TODAY); await sleep(300);
        o.selects = await row.getByRole('combobox').count();
        if (choice) await row.getByRole('combobox').last().selectOption({label: choice});
        await snap(`${name}-details`);
        await page.getByRole('button', {name: 'Save And Continue'}).click();
        await page.locator('input[name="subject"]').waitFor({timeout: T}); await page.locator('.composer__loadingTemplateMask').waitFor({state: 'detached', timeout: T}).catch(() => {}); await idle(page); await sleep(800);
        await snap(`${name}-compose`);
        const since = new Date(Date.now() - 2000);
        await page.getByRole('button', {name: 'Invite user to the role'}).click();
        await page.getByRole('dialog').filter({hasText: 'Invitation Sent'}).waitFor({timeout: T});
        await snap(`${name}-sent`);
        const m = await app.mail.find({to: email, since}); const full = await app.mail.fullMessage(m.ID);
        o.subject = full.Subject; o.email = flat(full.Text, 2500); o.mastheadLines = (o.email.match(/[^.!]*(masthead|entête|Entête)[^.]*\./g) || []).map((x) => flat(x));
        const link = (full.HTML.match(/href=['"]([^'"]*\/invitation\/accept\?[^'"]+)['"]/i) || [])[1];
        if (link) {
            const other = await launch(app);
            try {
                await other.page.goto(link.replace(/&amp;/g, '&')); const b = other.page.getByRole('button', {name: /^(Accept And Continue to|Accepter)/}).first();
                await b.waitFor({timeout: T}).catch(() => {}); await idle(other.page);
                const s = await snap(`${name}-review`, other.page); o.review = flat(s.text.main, 1200);
                if (await b.count()) { await b.click(); await other.page.getByRole('dialog').first().waitFor({timeout: T}).catch(() => {}); o.accepted = flat((await snap(`${name}-accepted`, other.page)).text.dialog); }
            } finally { await other.close(); }
        }
        return o;
    };

    const part = {};
    part.seed = async (o) => {
        const t = tag(`u07k4${RUN}`); const sec = isOJS ? {sections: ['ART']} : isOPS ? {sections: ['PRE']} : {};
        const u = (c, name, givenName, familyName, roles, extra = {}) => ({username: `${t}${c}${name}`, givenName, familyName, roles, ...extra});
        const se = (c, name, g, f, extra = {}) => u(c, name, g, f, ['sectionEditor'], {...sec, ...extra});
        S = {t, ids: {}, cid: {}};
        const make = async (c, context, users) => {
            const r = await app.api.createContext({tag: `${t}${c}`, context: {acronym: 'K4', country: 'CA', name: {en: `K4 ${c} ${t}`, fr_CA: `K4 fr ${c} ${t}`}, ...context}, users});
            S.cid[c] = r.contextId; S.ids[c] = Object.fromEntries(r.users.map((x) => [x.username.slice(t.length + 1), x.id]));
        };
        await make('s', {supportedLocales: ['en', 'fr_CA']}, [
            u('s', 'mgr', 'Mona', 'Manager', ['manager']), se('s', 'al', 'Amy', 'Alpha'), se('s', 'be', 'Bo', 'Beta', {affiliation: 'Beta College'}),
            se('s', 'yr', 'Yan', 'Earlier'), se('s', 'nu', 'Nul', 'Nostart'), se('s', 'ag', 'Ada', 'Again', {pastRoles: [{role: 'sectionEditor', dateStart: '2018-02-01', dateEnd: '2020-03-01'}]}),
            u('s', 'eo', 'Eon', 'Ended', ['reader'], {pastRoles: [{role: 'sectionEditor', dateStart: '2019-01-01', dateEnd: '2022-01-01'}]}),
            u('s', 'en', 'Ena', 'Endnull', ['reader'], {pastRoles: [{role: 'sectionEditor', dateStart: '2019-01-01', dateEnd: '2023-01-01'}]}),
            u('s', 'eb', 'Ed', 'Board', ['editorialBoardMember']), u('s', 'au', 'Aya', 'Author', ['author']), u('s', 'rd', 'Rea', 'Reader', ['reader']), u('s', 'in', 'Ina', 'Invited', ['reader']),
            ...(isOPS ? [] : [u('s', 'ed', 'Eve', 'Editor', ['editor']), u('s', 'as', 'Asa', 'Assistant', ['copyeditor']), ...[['r1', 'Rex', 'Rho'], ['r2', 'Cal', 'Cancelled'], ['r3', 'Sue', 'Sigma']].map(([n, g, f]) => u('s', n, g, f, ['externalReviewer']))]),
        ]);
        if (!isOPS) for (const [k, list] of [['one', [['r1', `${LAST}-01-01`], ['r2', `${LAST}-06-15`]]], ['two', [['r1', `${LAST}-12-31`], ['r3', `${LAST - 1}-12-31`]]]]) {
            const r = await app.api.createSubmission({tag: `${t}s${k}`, context: `${t}s`, submitter: `${t}sau`, title: `K4 review ${k} ${t}`, decisions: ['sendExternalReview'], reviewRounds: [{reviewers: list.map(([n, d]) => ({username: `${t}s${n}`, status: 'completed', dateCompleted: d}))}]});
            S[k] = r.submissionId;
        }
        sql(`update user_user_groups set date_start = '2021-05-05' where user_id = ${S.ids.s.yr}`);
        sql(`update user_user_groups set date_start = null where user_id in (${S.ids.s.nu}, ${S.ids.s.en})`);
        await make('n', {}, [u('n', 'mgr', 'Mona', 'Manager', ['manager'])]);
        await make('f', {primaryLocale: 'fr_CA', supportedLocales: ['fr_CA', 'en'], supportedFormLocales: ['fr_CA', 'en']}, [u('f', 'mgr', 'Mona', 'Manager', ['manager']), se('f', 'se', 'Sal', 'Section'), u('f', 'eb', 'Ed', 'Board', ['editorialBoardMember']), u('f', 'in', 'Ina', 'Invited', ['reader'])]);
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 1)); Object.assign(o, S); note(`K4 [${app.name}] ${RUN}: scratch contexts ${t}{s,n,f,c}`);
    };
    const LEVELS = [['admin', 'admin'], ['manager', 'mgr'], ...(isOPS ? [] : [['editor', 'ed'], ['assistant', 'as'], ['reviewer', 'r1']]), ['section editor', 'al'], ['board member', 'eb'], ['author', 'au'], ['reader', 'rd']];
    const perLevel = async (name) => {
        const r = {}; const cut = (x) => ({status: x.status, url: x.url, h1: x.h1, edit: x.edit, order: x.order});
        const a = await anon('s', `${name}-anon`); r.anon = {m: cut(a.m), h: cut(a.h)};
        for (const [k, u] of LEVELS) {
            await as('s', u); const b = await both('s', `${name}-${u}`);
            const same = (x, y) => JSON.stringify(x.order.filter((l) => !/^A: /.test(l))) === JSON.stringify(y.order.filter((l) => !/^A: /.test(l)));
            r[k] = {m: {status: b.m.status, url: b.m.url, edit: b.m.edit, sameAsSignedOut: same(b.m, a.m)}, h: {status: b.h.status, url: b.h.url, edit: b.h.edit, sameAsSignedOut: same(b.h, a.h)}};
        }
        await signOut(page); return r;
    };
    part.levels = async (o) => { Object.assign(o, await perLevel('levels')); };
    part.periods = async (o) => {
        o.first = await anon('s', 'periods');
        o.dom = await page.goto(at('s', '/about/editorialMasthead')).then(() => page.locator('.page_masthead li').evaluateAll((l) => l.map((x) => x.innerHTML.replace(/\s+/g, ' ').trim().slice(0, 260))));
        await as('s', 'al'); await go(at('s', '/user/profile'));
        const form = page.locator('form#identityForm'); await form.waitFor({timeout: T});
        await form.locator('input[name="familyName[en]"]').fill('Zeta');
        const w = page.waitForResponse((r) => /save-identity/.test(r.url()), {timeout: T}).catch(() => null); await form.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; o.renameStatus = r && r.status(); await idle(page); await snap('periods-renamed-profile');
        o.renamed = await anon('s', 'periods-renamed');
        await sleep(2000); o.renamedAgain = (await pub('s', 'm')).roles;
    };
    part.ended = async (o) => {
        o.before = (await anon('s', 'ended-before')).h.roles;
        await as('s', 'mgr'); await editPage('s', 'eo'); await snap('ended-edit'); o.rows = await heldRows();
        o.hide = await change('s', 'eo', SE, 'Does not appear on the masthead', 'Confirm', 'ended-hide');
        o.hidden = (await anon('s', 'ended-hidden')).h.roles;
        await as('s', 'mgr'); o.show = await change('s', 'eo', SE, 'Appear on the masthead', 'Confirm', 'ended-show');
        o.shown = (await anon('s', 'ended-shown')).h.roles;
        // a role held again after it ended: which periods does each row's choice rule?
        await as('s', 'mgr'); await editPage('s', 'ag'); await snap('ended-again-edit'); o.againRows = await heldRows();
    };
    part.choice = async (o) => {
        await as('s', 'mgr'); o.cancelled = await change('s', 'be', SE, 'Does not appear on the masthead', 'Cancel', 'choice-cancel');
        o.afterCancel = (await anon('s', 'choice-cancelled')).m.roles;
        await as('s', 'mgr'); o.hide = await change('s', 'be', SE, 'Does not appear on the masthead', 'Confirm', 'choice-hide');
        o.afterHide = (await anon('s', 'choice-hidden')).m.roles;
        await as('s', 'mgr'); o.show = await change('s', 'be', SE, 'Appear on the masthead', 'Confirm', 'choice-show');
        o.afterShow = (await anon('s', 'choice-shown')).m.roles;
    };
    part.cancel = async (o) => {
        if (isOPS) return;
        await as('s', 'mgr'); const f = await mastheadTab('s'); o.tabBefore = await readTab(f);
        await f.getByRole('checkbox', {name: LISTING}).check(); o.save = await save(f); await snap('cancel-listing-on');
        const P = 'Peer Reviewers in Previous Year'; const a = await anon('s', 'cancel-before'); o.before = a.m.roles[P]; o.order = a.m.order;
        await as('s', 'mgr'); const open = async () => { await go(at('s', `/dashboard/editorial?workflowSubmissionId=${S.one}`)); await page.getByRole('table', {name: 'Reviewers', exact: true}).waitFor({timeout: T}); await idle(page); };
        await open(); const table = page.getByRole('table', {name: 'Reviewers', exact: true}); const rows = async () => (await table.getByRole('row').allInnerTexts()).map((x) => flat(x, 200));
        await snap('cancel-reviewers'); o.rows = await rows();
        await table.getByRole('row').filter({hasText: 'Cal Cancelled'}).getByRole('button', {name: 'More Actions'}).click();
        await page.getByRole('menuitem', {name: 'Cancel Reviewer', exact: true}).waitFor({timeout: T}); o.menu = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x));
        await page.getByRole('menuitem', {name: 'Cancel Reviewer', exact: true}).click();
        const form = page.locator('form#unassignReviewerForm, form#cancelReviewForm').last(); await form.waitFor({timeout: T}); await idle(page); await sleep(1500);
        o.formId = await form.getAttribute('id'); o.window = flat((await snap('cancel-window')).text.dialog, 900);
        const button = form.getByRole('button', {name: 'Cancel Reviewer', exact: true}); await loc(page, 'Workflow › Reviewers › "Cancel Reviewer" window: its button', button);
        const w = page.waitForResponse((r) => /reviewer-grid\/update-/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await button.click(); const r = await w; o.answer = {status: r.status(), url: rel(r.url()).replace(/\?.*/, ''), body: flat(await r.text().catch(() => ''), 160)};
        await form.waitFor({state: 'hidden', timeout: T}); await idle(page); await sleep(800); o.samePage = await rows(); await snap('cancel-after');
        await open(); o.reloaded = await rows(); await snap('cancel-reloaded');
        o.after = (await anon('s', 'cancel-masthead')).m.roles[P];
    };
    part.offon = async (o) => {
        await as('s', 'mgr'); let f = await mastheadTab('s'); if (!isOPS) await f.getByRole('checkbox', {name: LISTING}).check();
        for (let i = 0; i < 3 && !new RegExp(`of ${EB}$`).test((await readTab(f)).roles[0]); i++) { await f.locator('button').filter({hasText: `Increase position of ${EB}`}).first().click(); await sleep(300); }
        o.saveOrder = await save(f); o.tabOrdered = await readTab(await mastheadTab('s')); await snap('offon-ordered');
        const a = await anon('s', 'offon-ordered-pages'); o.ordered = {m: a.m.order, h: a.h.order};
        await as('s', 'mgr'); f = await mastheadTab('s'); await f.getByRole('checkbox', {name: ENROLL}).uncheck(); await sleep(300); o.tabUnticked = await readTab(f); await snap('offon-unticked-unsaved'); o.saveOff = await save(f); o.tabOff = await readTab(await mastheadTab('s'));
        o.off = await perLevel('offon-off');
        await as('s', 'mgr'); await editPage('s', 'be'); o.editOff = await heldRows(); await snap('offon-off-edit');
        o.invite = await invite('s', 'in', SE, null, 'offon-invite');
        await as('s', 'mgr'); f = await mastheadTab('s'); await f.getByRole('checkbox', {name: ENROLL}).check(); await sleep(300); o.tabTicked = await readTab(f); await snap('offon-ticked-unsaved'); o.saveOn = await save(f); o.tabOn = await readTab(await mastheadTab('s')); await snap('offon-on');
        const b = await anon('s', 'offon-on-pages'); o.on = {m: b.m.order, h: b.h.order}; o.sameAsBefore = {m: JSON.stringify(b.m.order) === JSON.stringify(a.m.order), h: JSON.stringify(b.h.order) === JSON.stringify(a.h.order)};
        await as('s', 'mgr'); await editPage('s', 'in'); o.invitedRows = await heldRows(); await snap('offon-invited-edit');
    };
    part.nostart = async (o) => {
        await as('n', 'mgr'); await go(at('n', '/management/settings/access')); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await idle(page); await sleep(500);
        const row = page.locator('tr.gridRow').filter({hasText: MG}).first(); await row.waitFor({timeout: T}); await row.locator('a.show_extras').click(); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
        const form = page.locator('#userGroupForm'); await form.waitFor({timeout: T}); await idle(page); const box = form.getByRole('checkbox', {name: 'Consider role in masthead list'});
        o.box = {count: await box.count(), checked: await box.isChecked(), enabled: await box.isEnabled()}; await box.check(); await snap('nostart-window');
        const w = page.waitForResponse((r) => r.url().includes('update-user-group'), {timeout: T}); await form.getByRole('button', {name: 'OK', exact: true}).click(); o.status = (await w).status(); await idle(page); await sleep(800); await snap('nostart-after');
        o.pages = await anon('n', 'nostart');
        o.rows = sql(`select u.username || ' start=' || coalesce(uug.date_start::text, 'none') from user_user_groups uug join users u using (user_id) join user_groups ug using (user_group_id) where ug.context_id = ${Number(S.cid.n)} order by 1`).split('\n');
    };
    part.create = async (o) => {
        const c = `${S.t}c`; await signIn(page, 'admin'); await go(app.url('/index.php/index/admin/contexts'));
        await page.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
        const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
        await f.locator('[id="context-name-control-en"], [id="context-name-control"]').first().fill(`K4 c ${S.t}`); await f.locator('[id="context-acronym-control-en"], [id="context-acronym-control"]').first().fill('KCC'); await f.locator('[id^="context-urlPath-control"]').fill(c);
        await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
        await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); await f.locator('input[name="enabled"]').check();
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.status = (await w).status(); await sleep(1500);
        o.tab = await readTab(await mastheadTab('c')); await snap('create-tab'); o.admin = await both('c', 'create-admin'); o.anon = await anon('c', 'create-anon');
    };
    part.french = async (o) => {
        await signOut(page).catch(() => {}); for (const l of ['fr_CA', 'en']) { const m = await pub('f', 'm', `french-masthead-${l}`, l); const h = await pub('f', 'h', `french-history-${l}`, l); o[l] = {h1: m.h1, roles: m.roles, order: m.order, history: h.order}; }
        await as('f', 'mgr'); for (const l of ['fr_CA', 'en']) { const f = await mastheadTab('f', l); o[`tab-${l}`] = await readTab(f); await snap(`french-tab-${l}`); await go(at('f', '/management/settings/access', l)); await sleep(500); o[`users-${l}`] = flat((await snap(`french-users-${l}`)).text.main, 1200); }
        o.invite = await invite('f', 'in', new RegExp(`^(${SE}|##default\\.groups\\.name\\.sectionEditor##)$`), 'Appear on the masthead', 'french-invite');
    };

    try {
        for (const name of ALL.filter((x) => PARTS.includes(x))) {
            const o = {}; const t0 = Date.now(); const n0 = asked.length; let sum;
            try { await part[name](o); sum = {ok: true}; } catch (e) { sum = {ok: false, error: flat(e.stack || e, 900), url: rel(page.url())}; await shot(page, `k4-err-${name}`).catch(() => {}); }
            sum.s = Math.round((Date.now() - t0) / 1000); o.asked = asked.slice(n0);
            console.log(`[k4 ${RUN}] ${app.name} ${name}`, JSON.stringify(sum)); record('k4-facts', {[name]: o}, {merge: true}); record('k4-summary', {[name]: sum}, {merge: true});
            if (name === 'seed' && !sum.ok) break;
        }
    } finally { await close(); }
});
