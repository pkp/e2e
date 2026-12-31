// U54 on stable-3_5_0, claim check K4: the parts written for this version (started through k4.js, whose header has the run lines).
const path = require('path');
const {forEachApp, signIn, idle, tag, sql, loc} = require('../../../probe');
const {make, locked, sleep, flat, rel, LINE, T} = require('../../U41-stable-3_5_0/K5/lib.js');
const inv = require('../../U06-stable-3_5_0/K1/lib.js');
const {RolesTab, SiteAccessTab} = require(path.join(LINE, 'shared/playwright/pages/RolesConfigurationPages.js'));
const {ParticipantsPanel} = require(path.join(LINE, 'shared/playwright/pages/StageParticipantsPages.js'));
const {waitForEditorReady} = require('../../../support/richtext.js');

const PART = process.env.PART;
const ONLY = process.env.STEPS ? process.env.STEPS.split(',') : null;
const BOX = {title: 'Show role title in contributor list', self: 'Allow user self-registration', rec: 'This role is only allowed to recommend a review decision and will require an authorised editor to record a final decision.',
    meta: 'Permit submission metadata edit.', masthead: 'Consider role in masthead list'};
const VOC = {
    ojs: {stages: ['Submission', 'Review', 'Copyediting', 'Production'], se: 'Section editor', key: 'workflow_4', stage: 'Copyediting', box: 'restrictArticleAccess', create: 'Create Journal', self: ['Author']},
    omp: {stages: ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'], se: 'Series editor', key: 'workflow_4', stage: 'Copyediting', box: 'restrictMonographAccess', create: 'Create Press', self: ['Author', 'Chapter Author']},
    ops: {stages: ['Production'], se: 'Moderator', key: 'workflow_5', stage: 'Production', box: 'restrictPreprintAccess', create: 'Create Server', self: ['Author']},
};
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

forEachApp((app) => locked(app, async () => {
    const K = make(app, PART), V = VOC[app.name], {isOJS, isOMP, isOPS, fact, snap, url} = K;
    const step = (k, fn) => (ONLY && k !== 'seed' && !ONLY.includes(k) ? null : K.step(k, fn));
    const u = (t, k, roles, g, f, more = {}) => ({...K.user(t, k, roles, g, f), ...more});
    const open = [];
    const session = async (who, c) => { const S = await K.session(who, c); open.push(S); S.who = who; return S; };
    const as = (c, k) => session(k === 'admin' ? 'admin' : k ? `${c.t}${k}` : null, k ? c : null);
    const errs = (S) => { const o = S.errors.splice(0).filter((e) => !/plugin-gallery-grid/.test(e.url || '')); const a = S.asked.splice(0); return {...(o.length ? {errors: o} : {}), ...(a.length ? {asked: a} : {})}; };
    const seed = async (k, users, more = {}) => {
        const t = tag(`u54vk4${k}`); const {context = {}, ...rest} = more;
        const r = await app.api.createContext({tag: t, context: {name: `U54 K4 ${t}`, acronym: 'KFOUR', contactName: 'K4 Contact', contactEmail: `${t}c@mail.test`, ...context}, users: users(t),
            ...(isOJS ? {sections: [{abbrev: 'ART', title: 'Articles'}], issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {}), ...(isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}]} : {}), ...rest});
        return {t, id: r.contextId || r.id, response: r};
    };

    // ---- the "Roles" tab
    const roles = async (S, c) => { await S.go('about:blank'); const R = new RolesTab(S.page, c.t, {stages: V.stages}); await S.go(url(c.t, '/en/management/settings/access')); await R.openTab(); await sleep(500); const line = (await S.page.locator('#roleGridContainer').innerText()).match(/(\d+) - (\d+) of (\d+) items/); if (line && +line[2] < +line[3]) await R.chooseItemsPerPage('50'); return R; };
    const ok = async (S, w, name) => { const n = S.writes.length; await w.pressOk(); await sleep(1400); await idle(S.page); const s = await snap(S.page, name, false); return {open: await w.form.isVisible().catch(() => false), notices: s.notices, sent: S.writes.slice(n).map((x) => `${x.op} ${x.url.replace(/.*call\$\$\$/, '')} ${x.status}`)}; };
    const stageOf = async (w, on) => { for (const s of V.stages) { const b = w.stageBox(s); if (await b.isEnabled()) await b.setChecked(on.includes(s)); } };
    const create = async (S, c, {level, name, abbrev, stages = [], on = [], off = []}) => {
        const R = await roles(S, c); const w = await R.openCreate(); await w.chooseLevel(level); await sleep(900); await w.nameBox().fill(name); await w.abbrevBox().fill(abbrev);
        if (stages.length) await stageOf(w, stages); for (const b of on) await w.optionBox(BOX[b]).check(); for (const b of off) await w.optionBox(BOX[b]).uncheck();
        await snap(S.page, `create-${name.replace(/\W/g, '')}`); const o = await ok(S, w, `created-${name.replace(/\W/g, '')}`); o.listed = await R.row(name).count(); return o;
    };
    const edit = async (S, c, name, {to, on = [], off = [], stages} = {}) => {
        const R = await roles(S, c); const w = await R.openEdit(name); await sleep(700); const o = {before: {}};
        for (const b of [...on, ...off]) o.before[b] = `${await w.optionBox(BOX[b]).isChecked() ? 'x' : '-'}${await w.optionBox(BOX[b]).isDisabled() ? 'd' : ''}`;
        if (to) await w.nameBox().fill(to); if (stages) await stageOf(w, stages); for (const b of on) await w.optionBox(BOX[b]).check(); for (const b of off) await w.optionBox(BOX[b]).uncheck();
        return {...o, ...await ok(S, w, `edited-${name.replace(/\W/g, '')}`)};
    };
    const remove = async (S, c, name) => { const R = await roles(S, c); const d = await R.openRemove(name); await d.ok(); await sleep(900); const s = await snap(S.page, `removed-${name.replace(/\W/g, '')}`); return {notices: s.notices, listed: await R.row(name).count()}; };
    const profileRoles = async (S, c, name) => { await S.go(url(c.t, '/en/user/profile')); await S.page.getByRole('tab', {name: 'Roles', exact: true}).first().click(); await idle(S.page); await sleep(900); await snap(S.page, name, false); return S.page.locator('form#rolesForm input[type=checkbox]:visible, form input[type=checkbox]:visible').evaluateAll((els) => els.filter((e) => /Group\[/.test(e.name || '')).slice(0, 14).map((i) => `${((i.closest('label') || {}).innerText || i.name).trim().replace(/\s+/g, ' ')}${i.checked ? ' *' : ''} (${i.name.replace(/\[.*/, '')})`)); };

    // ---- starting a submission: the drafts and roles a user has, and "Begin Submission"
    const starter = (c) => {
        const drafts = (k) => sql(app, `select s.submission_id, s.submission_progress, coalesce((select setting_value from publication_settings ps where ps.publication_id=s.current_publication_id and ps.setting_name='title' limit 1),'(no title)'), (select string_agg(coalesce(g.setting_value,'?'), ',') from stage_assignments a join users w on w.user_id=a.user_id left join user_group_settings g on g.user_group_id=a.user_group_id and g.setting_name='name' and g.locale='en' where a.submission_id=s.submission_id and w.username='${c.t}${k}') from submissions s where s.context_id=${c.id} order by 1`).split('\n').filter(Boolean);
        const held = (k) => sql(app, `select g.setting_value from user_user_groups x join users w on w.user_id=x.user_id join user_groups q on q.user_group_id=x.user_group_id join user_group_settings g on g.user_group_id=x.user_group_id and g.setting_name='name' and g.locale='en' where q.context_id=${c.id} and w.username='${c.t}${k}' order by 1`).split('\n');
        const begin = async (S, k, name, {title, want = null, press = true}) => {
            const p = S.page, o = {}; await S.go('about:blank'); o.status = await S.go(url(c.t, '/en/submission')); await sleep(900); const has = await p.locator('#startSubmission-title-control_ifr').count(); const s0 = await snap(p, `${name}-start`); o.url = rel(p.url());
            if (!has) { o.page = flat(s0.text.main, 400); o.held = held(k); return {...o, ...errs(S)}; }
            await waitForEditorReady(p, 'startSubmission-title-control'); const b = p.frameLocator('#startSubmission-title-control_ifr').locator('body'); await b.click(); await b.fill(title);
            const groups = () => p.locator('form fieldset').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => ({legend: ((e.querySelector('legend') || {}).innerText || '').replace(/\s+/g, ' ').trim(), radios: [...e.querySelectorAll('input[type=radio]')].map((i) => ((i.closest('label') || {}).innerText || '').replace(/\s+/g, ' ').trim() + (i.checked ? ' *' : ''))})).filter((x) => x.radios.length));
            o.submitAs = (await groups()).filter((g) => /submit as/i.test(g.legend)).map((g) => g.radios.join(', ')); if (!press) { o.held = held(k); return {...o, ...errs(S)}; }
            if (want) { const r = p.locator('form label').filter({hasText: new RegExp(`^\\s*${esc(want)}\\s*$`)}).locator('input[type=radio]').first(); if (await r.count()) await r.check(); else { o.notOffered = want; return {...o, ...errs(S)}; } }
            for (const g of await p.locator('form fieldset').all()) { const r = g.locator('input[type=radio]'); if ((await r.count()) && !(await g.locator('input[type=radio]:checked').count())) await r.first().check(); }
            for (const x of await p.locator('form input[type=checkbox]:visible').all()) await x.check();
            await snap(p, `${name}-filled`); const n = S.writes.length; await p.getByRole('button', {name: 'Begin Submission'}).click(); await p.waitForURL((x) => /[?&]id=\d+|authorizationDenied/.test(String(x)), {timeout: 25_000}).catch(() => {}); await idle(p); await sleep(1500);
            const s = await snap(p, `${name}-begun`); o.sent = S.writes.slice(n).map((x) => `${x.op} ${x.url} ${x.status} ${x.body || ''}`); o.landed = rel(p.url()); o.shows = flat(s.text.main, 260); o.dialog = flat(s.text.dialog, 200); o.drafts = drafts(k); o.held = held(k); return {...o, ...errs(S)};
        };
        return {drafts, held, begin};
    };

    const parts = {};

    // ==================================================================== author (td13; Rule 22, rows 2, 3, 9; Side effects)
    parts.author = async () => {
        const c = await seed('a', (t) => [u(t, 'm', ['manager'], 'Mona', 'Manager'), u(t, 'a', ['author'], 'Quilla', 'Brandt')]);
        const P = await K.submission(c, 'p', {title: 'Published item', published: true}), D = await K.submission(c, 'd', {title: 'Unpublished item'});
        fact('seed', {t: c.t, P: P.id, D: D.id});
        const M = await as(c, 'm'), R = await as(c, null);
        const offered = async (name) => { await K.openList(M, c, D.id); const d = await K.openForm(M); const f = await K.readForm(d); await snap(M.page, `${name}-form`); const r = f.find((x) => /role/i.test(x.label)); await M.go('about:blank'); return r || 'no "Contributor\'s role"'; };
        const look = async (name) => {
            const o = {}; const l = await K.landing(R, c, P.id, `${name}-landing`); o.landing = {text: l.textNoHeading, roles: (l.entries || []).map((e) => `${e.name}: ${e.role}`)};
            o.lists = Object.fromEntries(Object.entries(await K.listings(R, c, name, {only: ['current', 'catalog', 'archive', 'home']})).map(([k, v]) => [k, v.lines]));
            const w = R.page.waitForResponse((r) => /WebFeedGatewayPlugin\/rss2/.test(r.url()), {timeout: 15_000}).catch(() => null); const dl = R.page.waitForEvent('download', {timeout: 3000}).catch(() => null); await R.page.goto(url(c.t, '/gateway/plugin/WebFeedGatewayPlugin/rss2')).catch(() => {}); const r = await w; await dl; const x = r ? await r.text().catch(() => '') : ''; o.rss = {status: r && r.status(), creators: (x.match(/<dc:creator>[\s\S]*?<\/dc:creator>/g) || []).map((y) => flat(y))}; await R.go('about:blank');
            await K.openList(M, c, P.id); o.rows = await K.rows(M.page); await snap(M.page, `${name}-rows`, false);
            await M.go('about:blank'); await M.go(url(c.t, `/en/dashboard/editorial?workflowSubmissionId=${D.id}&workflowMenuKey=publication_license`)); await sleep(1500); const s = await snap(M.page, `${name}-copyright`); o.copyright = flat(((s.text.dialog || '').match(/^.*[Cc]opyright (will be|holder).*$/gm) || []).join(' | '), 500);
            Object.assign(o, errs(M), {reader: errs(R)}); return o;
        };
        await step('license', async () => { const p = M.page; await M.go(url(c.t, '/en/management/settings/distribution')); const b = p.locator('#license-button'); if (await b.count()) await b.click(); const f = p.locator('form').filter({has: p.locator('input[name="copyrightHolderType"]')}).first(); await f.locator('input[name="copyrightHolderType"][value="author"]').check(); const w = p.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); return (await w).status(); });
        await step('offeredBefore', () => offered('before'));
        await step('created', async () => ({role: await create(M, c, {level: 'Author', name: 'Fieldworker', abbrev: 'FW', stages: [V.stages[V.stages.length - 1]]}), offered: await offered('created')}));
        // the installed Author role's own title, for the other end
        await step('assistant', async () => ({role: await create(M, c, {level: 'Assistant', name: 'Helper', abbrev: 'HP', stages: [V.stages[V.stages.length - 1]], on: ['title']}), offered: await offered('assistant')}));
        await step('contributors', async () => { for (const X of [P, D]) { await K.openList(M, c, X.id); await K.add(M, {given: 'Fay', family: 'Finch', email: `${c.t}fay@mail.test`, role: 'Fieldworker'}); } return K.rows(M.page); });
        await step('unticked', () => look('unticked'));
        await step('ticked', async () => ({role: await edit(M, c, 'Fieldworker', {on: ['title']}), ...await look('ticked')}));
        await step('renamed', async () => ({role: await edit(M, c, 'Fieldworker', {to: 'Surveyor'}), offered: await offered('renamed'), ...await look('renamed')}));
        await step('installedUnticked', async () => ({role: await edit(M, c, 'Author', {off: ['title']}), ...await look('installed')}));
        await step('unheld', async () => ({role: await create(M, c, {level: 'Author', name: 'Spare author', abbrev: 'SA', stages: [V.stages[V.stages.length - 1]]}), offered: await offered('unheld'), removed: await remove(M, c, 'Spare author'), after: await offered('unheld-removed')}));
        await step('heldRemoved', async () => { const name = (await (async () => { const R1 = await roles(M, c); return R1.row('Surveyor').count(); })()) ? 'Surveyor' : 'Fieldworker'; return {name, removed: await remove(M, c, name), offered: await offered('held-removed'), ...await look('held-removed')}; });
        if (isOPS) await step('single', async () => { // the form with one Author-level role again
            const c1 = await seed('b', (t) => [u(t, 'm', ['manager'], 'Mona', 'Manager'), u(t, 'a', ['author'], 'Quilla', 'Brandt')]); const X = await K.submission(c1, 'd', {title: 'Lone item'}); const M1 = await as(c1, 'm'); await K.openList(M1, c1, X.id); const f = await K.readForm(await K.openForm(M1)); await snap(M1.page, 'single-form'); return f.map((x) => x.label);
        });
    };

    // ==================================================================== submitas (td14; Rule 22's last paragraph and rows 1, 4)
    parts.submitas = async () => {
        const c = await seed('s', (t) => [u(t, 'm', ['manager'], 'Mona', 'Manager'), u(t, 'au', ['author'], 'Aya', 'Author'), u(t, 'on', ['reader'], 'Olga', 'Only'), ...['r1', 'r2', 'r3'].map((k) => u(t, k, ['reader'], 'Rui', `Reader ${k}`)), u(t, 'se', ['sectionEditor'], 'Sela', 'Editor'), u(t, 'ma', ['manager', 'author'], 'Max', 'Both')]);
        fact('seed', {t: c.t}); const M = await as(c, 'm');
        const {drafts, held, begin} = starter(c);
        const mine = async (S, name) => { await S.go(url(c.t, '/en/dashboard/mySubmissions')); await sleep(900); const s = await snap(S.page, name); return flat(s.text.main, 700); };
        const nm = (n) => ({level: 'Author', name: n, abbrev: n.slice(0, 2).toUpperCase(), on: ['self']});
        const last = V.stages[V.stages.length - 1];
        await step('roles', async () => ({none: await create(M, c, nm('Nostage')), all: await create(M, c, {...nm('Staged'), stages: [...new Set([V.stages[0], last])]}), ...(isOPS ? {} : {late: await create(M, c, {...nm('Lateonly'), stages: [last]})})}));
        const take = async (k, names) => { const S = await as(c, k); await S.go(url(c.t, '/en/user/profile')); await S.page.getByRole('tab', {name: 'Roles', exact: true}).first().click(); await idle(S.page); await sleep(900); const f = S.page.locator('form').filter({has: S.page.locator('input[name^="authorGroup"]')}).first(); for (const n of names) await f.locator('label').filter({hasText: new RegExp(`^\\s*${n}\\s*$`)}).first().locator('input').check(); await snap(S.page, `${k}-profile`); await f.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1200); await idle(S.page); return {S, held: held(k)}; };
        const all = ['Nostage', 'Staged', ...(isOPS ? [] : ['Lateonly'])];
        await step('author', async () => { const {S, held: h} = await take('au', all); const o = {held: h}; o.nostage = await begin(S, 'au', 'au-nostage', {title: 'As Nostage', want: 'Nostage'}); o.list = await mine(S, 'au-list'); if (!isOPS) o.late = await begin(S, 'au', 'au-late', {title: 'As Lateonly', want: 'Lateonly'}); o.staged = await begin(S, 'au', 'au-staged', {title: 'As Staged', want: 'Staged'}); o.asAuthor = await begin(S, 'au', 'au-author', {title: 'As Author', want: 'Author'}); o.listEnd = await mine(S, 'au-list-end'); return o; });
        if (isOPS) await step('leftover', async () => { // the draft the refusal left: its row, and what opens from it
            const S = await as(c, 'au'); const o = {}; await S.go(url(c.t, '/en/dashboard/mySubmissions')); await sleep(900); const id = drafts('au')[0].split('|')[0]; const row = S.page.locator('main tbody tr').filter({has: S.page.getByRole('cell', {name: id, exact: true})}).first(); o.row = flat(await row.innerText({timeout: 5000}).catch(() => null)); const b = row.getByRole('button').or(row.getByRole('link')); o.buttons = await b.allInnerTexts().catch(() => []); if (await b.count()) { await b.last().click(); await sleep(2500); await idle(S.page); const s = await snap(S.page, 'leftover-opened'); o.opened = {url: rel(S.page.url()), main: flat(s.text.main, 250), dialog: flat(s.text.dialog, 250)}; }
            return o; });
        await step('onlyNostage', async () => { const {S, held: h} = await take('on', ['Nostage']); return {held: h, start: await begin(S, 'on', 'on', {title: 'Holder of Nostage alone', want: null}), list: await mine(S, 'on-list')}; });
        await step('managerAuthor', async () => begin(await as(c, 'ma'), 'ma', 'ma', {title: 'x', press: false}));
        await step('readerOpen', async () => ({before: held('r1'), start: await begin(await as(c, 'r1'), 'r1', 'r1', {title: 'A reader starts'})}));
        await step('closing', async () => { const o = {}; for (const r of [...V.self, ...all]) o[r] = await edit(M, c, r, {off: ['self']}); return o; });
        await step('readerClosed', async () => { const S = await as(c, 'r2'); return {before: held('r2'), first: await begin(S, 'r2', 'r2', {title: 'A reader starts, closed'}), second: await begin(S, 'r2', 'r2b', {title: 'A reader starts, closed, again', press: false})}; });
        await step('editorClosed', async () => { const S = await as(c, 'se'); return begin(S, 'se', 'se-closed', {title: 'x', press: false}); });
        await step('oneOpen', async () => ({role: await edit(M, c, 'Staged', {on: ['self']}), start: await begin(await as(c, 'r3'), 'r3', 'r3', {title: 'A reader starts, one role open'})}));
    };

    // ==================================================================== enrol (the role a user with none is given, once the Author role was saved again; Rule 22, last paragraph)
    parts.enrol = async () => {
        for (const n of ['1', '2', '3']) await step(`context${n}`, async () => {
            const c = await seed(`e${n}`, (t) => [u(t, 'm', ['manager'], 'Mona', 'Manager'), ...['r1', 'r2', 'r3'].map((k) => u(t, k, ['reader'], 'Rui', `Reader ${k}`))]); const {held, begin} = starter(c), M = await as(c, 'm');
            const brief = (o) => ({held: o.held, sent: (o.sent || []).map((x) => x.replace(/.*(api\/v1\/\S+ \d+).*/, '$1')), landed: o.landed, page: o.page && flat(o.page, 200)}); const o = {t: c.t};
            const start = async (k) => brief(await begin(await as(c, k), k, `e${n}-${k}`, {title: `Started by ${k}`}));
            o.created = (await create(M, c, {level: 'Author', name: 'Nostage', abbrev: 'NO', on: ['self']})).listed; o.beforeEdit = await start('r1');
            for (const [i, k] of [[1, 'r2'], [2, 'r3']]) { await edit(M, c, 'Author', {on: ['masthead']}); await edit(M, c, 'Author', {off: ['masthead']}); o[`afterEdit${i}`] = await start(k); }
            return o;
        });
    };

    // ==================================================================== register (td15; Rule 22, row 4)
    parts.register = async () => {
        const c = await seed('r', (t) => [u(t, 'm', ['manager'], 'Mona', 'Manager'), u(t, 'r', ['reader'], 'Rui', 'Reader')]); fact('seed', {t: c.t});
        const M = await as(c, 'm'), P = await as(c, 'r'), G = await as(c, null);
        const read = async (name) => { await G.go(url(c.t, '/en/user/register')); await sleep(500); const s = await snap(G.page, name); const o = await G.page.evaluate(() => { const f = (x) => (x || '').replace(/\s+/g, ' ').trim(); const q = document.querySelector('form#register'); return q ? {group: f((q.querySelector('#reviewerOptinGroup') || {}).innerText) || null, legend: f((q.querySelector('.reviewer_optin_legend, fieldset.reviewer legend') || {}).innerText) || null, boxes: [...q.querySelectorAll('input[type=checkbox]')].map((i) => `${f((i.closest('label') || {}).innerText)}${i.checked ? ' *' : ''}`)} : null; }); return {...o, named: ['Author', 'Reader', 'Fieldworker', 'Referee', 'Referee two', 'Examiner', 'Internal Reviewer', 'Reviewer', 'External Reviewer'].filter((x) => new RegExp(`request the ${x} role`).test(s.text.main || '')), profile: await profileRoles(P, c, `${name}-profile`), ...errs(G)}; };
        const first = isOJS ? 'Reviewer' : isOMP ? 'External Reviewer' : 'Referee', second = isOMP ? 'Internal Reviewer' : 'Referee two';
        await step('fresh', () => read('fresh'));
        await step('author', async () => ({role: await create(M, c, {level: 'Author', name: 'Fieldworker', abbrev: 'FW', on: ['self'], stages: [V.stages[0]]}), ...await read('author')}));
        if (isOPS) await step('one', async () => ({role: await create(M, c, {level: 'Reviewer', name: first, abbrev: 'RF', on: ['self']}), ...await read('one')}));
        await step('two', async () => ({role: isOMP ? await edit(M, c, second, {on: ['self']}) : await create(M, c, {level: 'Reviewer', name: second, abbrev: 'RT', on: ['self'], stages: isOJS ? ['Review'] : []}), ...await read('two')}));
        await step('renamed', async () => { const o = {role: await edit(M, c, second, {to: 'Examiner'}), ...await read('renamed')}; await G.go('/index.php/index/en/user/register'); const x = await snap(G.page, 'renamed-site', false); const i = (x.text.main || '').indexOf(c.t); o.site = flat((x.text.main || '').slice(i, i + 260)); o.back = await edit(M, c, 'Examiner', {to: second}); return o; });
        await step('other', async () => ({role: await edit(M, c, first, {off: ['self']}), ...await read('other')}));
        await step('none', async () => ({role: await edit(M, c, second, {off: ['self']}), ...await read('none')}));
        await step('readerOff', async () => ({roles: [await edit(M, c, 'Reader', {off: ['self']}), await edit(M, c, 'Author', {off: ['self']})], ...await read('readerOff')}));
    };

    // ==================================================================== rename (A14; Rule 22, rows 7, 9; Side effects)
    parts.rename = async () => {
        const c = await seed('n', (t) => [u(t, 'm', ['manager'], 'Mona', 'Manager'), u(t, 'eb', ['editorialBoardMember'], 'Quinn', 'Ashdown'), u(t, 'pa', ['reader'], 'Pat', 'Past', {pastRoles: [{role: 'editorialBoardMember'}]})]); fact('seed', {t: c.t});
        const M = await as(c, 'm'), G = await as(c, null), p = M.page; const OLD = 'Editorial Board Member', NEW = 'Advisory Board';
        const users = async () => ({users: (await inv.rowsOf(inv.usersTable(p))).filter((x) => /Quinn|Pat/.test(x)), invitations: await inv.rowsOf(inv.invTable(p))});
        const disable = async (name) => { const row = inv.usersTable(p).locator('tbody tr').filter({hasText: 'Quinn'}).first(); await row.getByRole('button').last().click(); await p.getByRole('menuitem', {name: 'Disable User', exact: true}).click(); await p.locator('#userDisableForm').waitFor({timeout: T}); await idle(p); await sleep(700); const s = await snap(p, name); await p.locator('#userDisableForm').getByRole('link', {name: 'Cancel', exact: true}).click(); await sleep(900); return flat(s.text.dialog, 300); };
        const about = async (name) => { const o = {}; for (const x of ['editorialMasthead', 'editorialHistory']) { await G.go(url(c.t, `/en/about/${x}`)); const s = await snap(G.page, `${name}-${x}`, false); o[x] = flat(((s.text.main || '').split(/View Editorial History/)[0].match(/(Editorial Board Member|Advisory Board|Quinn Ashdown|Pat Past)/g) || []).join(', ')); } return o; };
        await step('invited', async () => inv.send(p, c.t, {to: `${c.t}new@mail.test`, given: 'Ivy', family: 'Invited', role: OLD, marker: `K4 ${c.t}`}));
        await step('before', async () => { await inv.access(p, c.t, '/en'); await sleep(900); await snap(p, 'before-users'); return {...await users(), disable: await disable('before-disable'), about: await about('before')}; });
        await step('renamed', async () => {
            const o = {}; await inv.access(p, c.t, '/en'); await sleep(800); const R = new RolesTab(p, c.t, {stages: V.stages}); await R.openTab(); const line = (await p.locator('#roleGridContainer').innerText()).match(/(\d+) - (\d+) of (\d+) items/); if (line && +line[2] < +line[3]) await R.chooseItemsPerPage('50'); const w = await R.openEdit(OLD); await w.nameBox().fill(NEW); o.ok = await ok(M, w, 'renamed-roles'); o.rolesTab = {new: await R.row(NEW).count(), old: await R.row(OLD).count()};
            await p.getByRole('tab', {name: 'Users', exact: true}).click(); await sleep(500); o.at = {}; for (const t of [0, 10]) { if (t) await sleep(t * 1000); o.at[t] = await users(); } await snap(p, 'renamed-users-no-reload'); o.disable = await disable('renamed-disable-no-reload');
            const box = p.getByRole('searchbox').or(p.locator('main input[type="search"], main .pkpSearch__input')).first(); if (await box.count()) { await box.pressSequentially('Quinn', {delay: 40}); await sleep(1800); await idle(p); o.afterSearch = await users(); await snap(p, 'renamed-after-search'); }
            await p.reload(); await idle(p); await sleep(900); o.reloaded = await users(); await snap(p, 'renamed-reloaded'); o.disableReloaded = await disable('renamed-disable-reloaded'); return {...o, ...errs(M)};
        });
        await step('elsewhere', async () => { const o = {about: await about('renamed')}; await inv.open(p, c.t, '/en'); await inv.search(p, `${c.t}eb@mail.test`); const s = await snap(p, 'renamed-member-invite'); o.invite = {page: (String(s.text.main).match(/(Editorial Board Member|Advisory Board)/g) || []).join()}; const m = await app.mail.count({to: `${c.t}eb@mail.test`}); o.mail = {member: m, manager: await app.mail.count({to: `${c.t}m@mail.test`}), invited: await app.mail.count({to: `${c.t}new@mail.test`})}; return o; });
        await step('mastheadOff', async () => ({role: await edit(M, c, NEW, {off: ['masthead']}), about: await about('off')}));
        await step('mastheadOn', async () => ({role: await edit(M, c, NEW, {on: ['masthead']}), about: await about('on')}));
    };

    // ==================================================================== meta (Rule 19; Rule 22, rows 5, 6; Side effects)
    parts.meta = async () => {
        const c = await seed('m', (t) => [u(t, 'm', ['manager'], 'Mona', 'Manager'), u(t, 'se', ['sectionEditor'], 'Sela', 'Editor'), u(t, 'au', ['author'], 'Aya', 'Author'), u(t, 'a', ['author'], 'Quilla', 'Brandt'), u(t, 'ch', ['chief'], 'Chet', 'Chief'), ...(isOPS ? [] : [u(t, 'ce', ['copyeditor'], 'Cora', 'Copy')])], {customRoles: [{key: 'chief', level: 'manager', name: 'K4 Chief', abbrev: 'KFC'}]});
        const people = [{username: `${c.t}se`, role: 'sectionEditor'}, ...(isOPS ? [] : [{username: `${c.t}ce`, role: 'copyeditor'}])], at = isOPS ? {} : {decisions: ['skipExternalReview']};
        const A = await K.submission(c, 'a', {title: 'Plain item', participants: people, ...at}), B = await K.submission(c, 'b', {title: 'Item set by hand', participants: people, ...at}), P = await K.submission(c, 'p', {title: 'Published item', participants: people, published: true, ...at}), X = await K.submission(c, 'x', {title: 'Nobody assigned', ...at});
        const names = Object.fromEntries([[A.id, 'plain'], [B.id, 'by hand'], [P.id, 'published'], [X.id, 'empty']]); fact('seed', {t: c.t, names});
        const db = () => sql(app, `select a.submission_id, replace(w.username,'${c.t}',''), a.can_change_metadata, a.recommend_only from stage_assignments a join users w on w.user_id=a.user_id where a.submission_id in (${Object.keys(names).join()}) order by 1,2`).split('\n').map((x) => { const y = x.split('|'); return `${names[y[0]]} ${y[1]}=${y[2]}${y[3] === '1' || y[3] === 't' ? ' rec' : ''}`; });
        const M = await as(c, 'm'), panel = async (id) => { const Q = new ParticipantsPanel(M.page, c.t, {labels: isOPS ? {publicationGroup: 'Preprint'} : {}}); await M.go('about:blank'); await Q.goto(id, {menuKey: V.key}); await sleep(500); return Q; };
        const box = async (id, who, to = null) => { const w = await (await panel(id)).openEdit(who); const b = w.metadataBox(); const o = (await b.count()) ? await b.isChecked() : 'no box'; if (to !== null) { await b.setChecked(to); await w.ok(); } else await w.cancel(); await sleep(500); return o; };
        const boxes = async () => ({plain: await box(A.id, 'Sela Editor'), byHand: await box(B.id, 'Sela Editor'), published: await box(P.id, 'Sela Editor'), author: await box(A.id, 'Quilla Brandt'), ...(isOPS ? {} : {copyeditor: await box(A.id, 'Cora Copy')}), db: db()});
        const member = async (k, id, name, view) => { const S = await as(c, k); await S.go(url(c.t, `/en/dashboard/${view}?workflowSubmissionId=${id}&workflowMenuKey=publication_titleAbstract`)); await sleep(1800); const s = await snap(S.page, name); const b = S.page.locator('[data-cy="workflow-primary-items"] button').filter({hasText: /^\s*Save\s*$/}).last(); return {save: (await b.count()) ? (await b.isEnabled() ? 'live' : 'greyed') : 'none', heading: flat(((s.text.dialog || '').match(/^.*: Title & Abstract.*$/m) || [])[0]), ...errs(S)}; };
        const activity = async (id, name) => { await panel(id); const b = M.page.getByRole('button', {name: /Activity Log/}).first(); await b.click(); await sleep(1500); await idle(M.page); const s = await snap(M.page, name); const g = await M.page.locator('[id*="eventlog"] tbody tr, .pkp_controllers_grid tbody tr').allInnerTexts().catch(() => []); return {rows: g.map((x) => flat(x, 140)).filter(Boolean).slice(0, 14), text: g.length ? undefined : flat(s.text.dialog, 400)}; };
        const quiet = async () => ({mail: Object.fromEntries(await Promise.all(['m', 'se', 'a', ...(isOPS ? [] : ['ce'])].map(async (k) => [k, await app.mail.count({to: `${c.t}${k}@mail.test`})]))), notifications: sql(app, `select replace(w.username,'${c.t}',''), count(*) from notifications n join users w on w.user_id=n.user_id where w.username like '${c.t}%' group by 1 order by 1`).split('\n').join(' ')});
        await step('before', async () => ({...await boxes(), quiet: await quiet(), log: await activity(A.id, 'log-before')}));
        await step('byHand', async () => { await box(B.id, 'Sela Editor', false); return {db: db(), log: await activity(B.id, 'log-byhand-before'), quiet: await quiet()}; });
        await step('unchangedOk', async () => ({role: await edit(M, c, V.se, {}), db: db()}));
        await step('renameOnly', async () => ({role: await edit(M, c, V.se, {to: `${V.se} two`}), db: db()}));
        const SE = `${V.se} two`;
        await step('editorBefore', () => member('se', A.id, 'editor-before', 'editorial'));
        await step('unticked', async () => ({role: await edit(M, c, SE, {off: ['meta']}), ...await boxes(), editor: await member('se', A.id, 'editor-unticked', 'editorial')}));
        await step('ticked', async () => ({role: await edit(M, c, SE, {on: ['meta']}), ...await boxes(), editor: await member('se', B.id, 'editor-ticked', 'editorial')}));
        await step('authorBefore', async () => ({plain: await member('a', A.id, 'author-before', 'mySubmissions'), published: await member('a', P.id, 'author-published-before', 'mySubmissions')}));
        await step('authorOff', async () => ({role: await edit(M, c, 'Author', {off: ['meta']}), db: db(), plain: await member('a', A.id, 'author-off', 'mySubmissions'), published: await member('a', P.id, 'author-published-off', 'mySubmissions')}));
        await step('authorOn', async () => ({role: await edit(M, c, 'Author', {on: ['meta']}), db: db(), plain: await member('a', A.id, 'author-on', 'mySubmissions'), published: await member('a', P.id, 'author-published-on', 'mySubmissions')}));
        if (!isOPS) await step('copyeditorOn', async () => ({role: await edit(M, c, 'Copyeditor', {on: ['meta']}), box: await box(A.id, 'Cora Copy'), db: db()}));
        await step('quietAfter', async () => ({quiet: await quiet(), logPlain: await activity(A.id, 'log-after'), logByHand: await activity(B.id, 'log-byhand-after')}));
        const assign = async (role, person, name) => { const w = await (await panel(X.id)).openAssign(); await w.chooseRole(role); await w.search(); await w.choosePerson(person); await sleep(700); const st = async (b) => ((await b.count()) && (await b.isVisible()) ? await b.isChecked() : 'not shown'); const o = {recommend: await st(w.recommendOnlyBox()), metadata: await st(w.metadataBox())}; await snap(M.page, name); await w.cancel(); return o; };
        await step('assignManagerLevel', async () => ({before: await assign('K4 Chief', 'Chet Chief', 'assign-chief-before'), role: await edit(M, c, 'K4 Chief', {on: ['rec']}), after: await assign('K4 Chief', 'Chet Chief', 'assign-chief-after')}));
        await step('assignEditorBack', async () => ({ticked: await edit(M, c, SE, {on: ['rec']}), db: db()}));
    };

    // ==================================================================== doors (Rules 23, 24; Settings; Fields, "a new journal")
    parts.doors = async () => {
        const G = {galleys: [{label: 'PDF', file: isOPS ? 'preprint.pdf' : 'article.pdf'}, ...([{label: 'HTML', file: isOPS ? 'preprint.html' : 'article.html'}])]};
        const F = {publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: 'Book Manuscript'}, {name: 'HTML', file: 'article.html', genre: 'Book Manuscript'}, {name: 'PRICED', file: 'article.pdf', genre: 'Book Manuscript', price: 5}]};
        const c = await seed('d', (t) => [u(t, 'm', ['manager'], 'Mona', 'Manager'), u(t, 'a', ['author'], 'Quilla', 'Brandt'), u(t, 'r', ['reader'], 'Rui', 'Reader')], isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true, galleys: [{label: 'Whole issue', file: 'article.pdf'}]}]} : {});
        let X; try { X = await K.submission(c, 'p', {title: 'Open item', published: true, ...(isOMP ? F : G)}); } catch (e) { fact('seedNote', flat(e.message, 300)); if (isOMP) F.publicationFormats.pop(); X = await K.submission(c, 'q', {title: 'Open item', published: true, ...(isOMP ? F : G)}); }
        fact('seed', {t: c.t, X: X.id}); const M = await as(c, 'm'), V0 = await as(c, null), p = V0.page; const item = `/en/${K.LANDING}/${X.id}`;
        const saveTab = async (change, name) => { const S = new SiteAccessTab(M.page, c.t); await M.go('about:blank'); await S.goto(); await sleep(500); await change(M.page); const w = M.page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await M.page.locator('form').filter({has: M.page.locator('input[name="restrictSiteAccess"]')}).first().getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await sleep(900); const s = await snap(M.page, name); return {status: r && r.status(), saved: /Saved/.test(JSON.stringify(s.text) + JSON.stringify(s.notices))}; };
        const box = (n, v) => (q) => q.locator(`input[name="${n}"]`).setChecked(v);
        // a visitor presses each file link of the item's page (and the issue's), then the "Download" the viewer page offers
        const doors = async (name, dls = {}) => {
            const o = {}; await V0.go(url(c.t, item)); await snap(p, `${name}-item`); o.item = rel(p.url());
            const links = await p.locator('a.obj_galley_link, .entry_details .files a, .pub_format_single a, .publicationFormatLink, .cmp_download_link, .item.files a, .pub_formats a, .files a').evaluateAll((a) => [...new Set(a.map((x) => `${x.innerText.replace(/\s+/g, ' ').trim()}@@${x.href}`))]); o.links = links.map((x) => x.split('@@')[0]);
            if (isOJS) { await V0.go(url(c.t, '/en/issue/current')); links.push(...(await p.locator('.galleys a.obj_galley_link, .issue_galleys a, .obj_issue_toc > .galleys a').evaluateAll((a) => a.map((x) => `issue: ${x.innerText.replace(/\s+/g, ' ').trim()}@@${x.href}`)))); }
            for (const l of [...new Set(links)]) { const [t, h] = l.split('@@'); const dl = p.waitForEvent('download', {timeout: 4000}).catch(() => null); let st = null; try { const r = await p.goto(h); st = r && r.status(); } catch (e) { st = 'download'; } const d = await dl; await idle(p); const s = await snap(p, `${name}-link-${t.replace(/\W/g, '')}`); const inner = await p.locator('a.download, a[href*="/download/"]').first().getAttribute('href').catch(() => null); if (inner) dls[t] = inner; o[t] = {address: rel(h).replace(/^.*index\.php\/[^/]+/, ''), status: st, landed: rel(p.url()).replace(/^.*index\.php\/[^/]+/, '').slice(0, 90), h1: flat(await p.locator('h1').first().innerText({timeout: 1500}).catch(() => ''), 60), download: d ? d.suggestedFilename() : null, said: flat(s.text.main, 90)}; await p.goto('about:blank'); }
            for (const [t, h] of Object.entries(dls)) { const dl = p.waitForEvent('download', {timeout: 5000}).catch(() => null); let st; try { const r = await p.goto(h); st = r && r.status(); } catch (e) { st = 'download'; } const d = await dl; o[`viewer's own link, ${t}`] = {status: st, landed: rel(p.url()).replace(/^.*index\.php\/[^/]+/, '').slice(0, 90), download: d ? d.suggestedFilename() : null}; await p.goto('about:blank'); }
            return {...o, ...errs(V0)};
        };
        const dls = {};
        await step('open', () => doors('open', dls));
        await step('contentTicked', async () => ({save: await saveTab(box(V.box, true), 'content-ticked'), ...await doors('content', dls)}));
        await step('loginReturns', async () => { const o = {}; await V0.go(url(c.t, item)); const a = p.locator('a.obj_galley_link, .pub_format_single a, .cmp_download_link, .files a').first(); o.pressed = flat(await a.innerText().catch(() => null)); await a.click().catch(() => {}); await idle(p); await sleep(700); o.at = rel(p.url()).slice(0, 140); if (await p.locator('input#username').count()) { await p.locator('input#username').fill(`${c.t}r`); await p.locator('input#password').evaluate((e) => e.removeAttribute('maxlength')); await p.locator('input#password').fill(`${c.t}r${c.t}r`); await p.locator('form#login button[type=submit], form#login button').last().click(); await sleep(1500); await idle(p); o.after = rel(p.url()).slice(0, 140); await snap(p, 'login-returns'); } await V0.page.context().clearCookies(); return o; });
        await step('contentUnticked', async () => ({save: await saveTab(box(V.box, false), 'content-unticked'), ...await doors('reopened', dls)}));
        const places = {home: '', about: '/en/about', submissions: '/en/about/submissions', contact: '/en/about/contact', privacy: '/en/about/privacy', masthead: '/en/about/editorialMasthead', item, search: '/en/search', category: '/en/catalog', announcements: '/en/announcement', login: '/en/login', register: '/en/user/register', lostPassword: '/en/login/lostPassword'};
        const walk = async (name) => { const o = {}; for (const [k, a] of Object.entries(places)) { const st = await V0.go(url(c.t, a)); o[k] = `${st} ${rel(p.url()).replace(/^.*index\.php\/[^/]+/, '').split('?')[0]} | ${flat(await p.locator('h1').first().innerText({timeout: 1500}).catch(() => ''), 60)}`; if (['home', 'register', 'lostPassword'].includes(k)) await snap(p, `${name}-${k}`); } return {...o, ...errs(V0)}; };
        await step('siteTicked', async () => ({save: await saveTab(box('restrictSiteAccess', true), 'site-ticked'), ...await walk('site')}));
        await step('siteUnticked', async () => ({save: await saveTab(box('restrictSiteAccess', false), 'site-unticked'), ...await walk('site-open')}));
        await step('hosted', async () => { // "a new journal": one made on "Create Journal"
            const A = await as(c, 'admin'), q = A.page, n = tag('u54vk4h'); await A.go(app.url('/index.php/index/en/admin/contexts')); await q.getByRole('link', {name: V.create, exact: true}).click(); await q.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(q); await sleep(500); const f = q.locator('form').filter({has: q.locator('[id^="context-urlPath-control"]')}).first();
            await q.locator('[id^="context-name-control"]').first().fill(`K4 new ${n}`); await q.locator('[id^="context-acronym-control"]').first().fill('KNEW'); await f.locator('[id^="context-urlPath-control"]').fill(n); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${n}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); await f.locator('input[name="enabled"]').check();
            const w = q.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).last().click(); const o = {created: (await w).status(), path: n}; await sleep(1500); const S = new SiteAccessTab(q, n); await S.goto(); await sleep(600); await snap(q, 'hosted-tab'); o.tab = await q.locator('form').filter({has: q.locator('input[name="restrictSiteAccess"]')}).first().locator('input').evaluateAll((e) => e.filter((i) => ['checkbox', 'radio'].includes(i.type)).map((i) => `${i.name}[${i.value}]=${i.checked ? 'x' : '-'}`)); await V0.go(url(n, '')); o.visitor = rel(p.url()); o.register = await p.getByRole('link', {name: 'Register', exact: true}).count(); return o;
        });
        await step('unsaved', async () => { // the tab left with a change unsaved, by each way out
            const o = {}; const S = new SiteAccessTab(M.page, c.t), q = M.page; const state = () => q.locator('input[name="restrictSiteAccess"]').isChecked();
            for (const how of ['tab', 'menu', 'reload', 'address']) { await M.go('about:blank'); await S.goto(); await sleep(500); await q.locator('input[name="restrictSiteAccess"]').check(); M.asked.length = 0; if (how === 'tab') { await q.getByRole('tab', {name: 'Users', exact: true}).click(); await sleep(500); await q.getByRole('tab', {name: 'Site Access Options'}).click(); } else if (how === 'menu') { await q.getByRole('link', {name: /^Statistics|^Workflow$|^Website$/}).first().click({timeout: 5000}).catch(async () => { await M.go(url(c.t, '/en/management/settings/website')); }); } else if (how === 'reload') await q.reload(); else await M.go(url(c.t, '/en/dashboard/editorial')); await idle(q); await sleep(700); o[how] = {asked: M.asked.splice(0), url: rel(q.url()).replace(/^.*index\.php\/[^/]+/, '')}; if (how === 'tab') o[how].stillTicked = await state(); }
            await S.goto(); await sleep(500); o.stored = await state(); return o; });
    };

    // ==================================================================== files (Rule 22, row 1: files and library files)
    parts.files = async () => {
        const c = await seed('f', (t) => [u(t, 'm', ['manager'], 'Mona', 'Manager'), u(t, 'se', ['sectionEditor'], 'Sela', 'Editor'), u(t, 'a', ['author'], 'Quilla', 'Brandt'), ...(isOPS ? [] : [u(t, 'ce', ['copyeditor'], 'Cora', 'Copy')])]);
        const who = isOPS ? 'se' : 'ce', role = isOPS ? V.se : 'Copyeditor', first = V.stages[0];
        const X = await K.submission(c, 'x', {title: 'Item with files', ...(isOPS ? {} : {decisions: ['skipExternalReview'], files: [{file: 'article.pdf'}]}), participants: [{username: `${c.t}${who}`, role: isOPS ? 'sectionEditor' : 'copyeditor'}], libraryFiles: [{name: 'Shelf note', type: 'Other'}]}); fact('seed', {t: c.t, X: X.id});
        const M = await as(c, 'm');
        const look = async (name) => {
            const S = await as(c, who), p = S.page, o = {}; const st = await S.go(url(c.t, `/en/dashboard/editorial?workflowSubmissionId=${X.id}&workflowMenuKey=${isOPS ? 'workflow_5' : 'workflow_1'}`)); await sleep(1800); const s = await snap(p, `${name}-stage`); o.stage = {status: st, url: rel(p.url()).replace(/^.*index\.php\/[^/]+/, '').slice(0, 80), text: flat(s.text.dialog || s.text.main, 600), file: /article\.pdf/.test(s.text.dialog || '')};
            const b = p.getByRole('button', {name: 'Library', exact: true}).first(); if (await b.count()) { for (let i = 0; i < 3; i++) { const e = p.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}); if (await e.isVisible().catch(() => false)) { await e.click(); await sleep(600); } } await b.click().catch(() => {}); await sleep(1800); await idle(p); const l = await snap(p, `${name}-library`); o.library = flat(l.text.dialog, 400); const a = p.getByRole('link', {name: 'Shelf note', exact: true}).first(); if (await a.count()) { const dl = p.waitForEvent('download', {timeout: 5000}).catch(() => null), n = S.asked.length; await a.click().catch(() => {}); const d = await dl; await sleep(700); const e = await snap(p, `${name}-library-pressed`); o.pressed = {download: d ? d.suggestedFilename() : null, asked: S.asked.slice(n), url: rel(p.url()).replace(/^.*index\.php\/[^/]+/, '').slice(0, 90), says: flat(e.text.dialog || e.text.main, 160), notices: e.notices}; } else o.pressed = 'no file link'; } else o.library = 'no "Library" button';
            return {...o, ...errs(S)};
        };
        const press = async (to) => { const R = await roles(M, c); const b = R.stageBox(role, first); if ((await b.isChecked()) !== to) await R.pressStageBox(role, first); await sleep(900); await snap(M.page, `${role.replace(/\W/g, '')}-${to ? 'ticked' : 'unticked'}`, false); return Object.entries(await R.boxStates(role)).map(([k, v]) => `${k} ${v.checked ? 'x' : '-'}`).join(' '); };
        await step('installed', () => look('installed'));
        await step('flipped', async () => ({row: await press(!isOPS), ...await look('flipped')}));
        await step('back', async () => ({row: await press(isOPS), ...await look('back')}));
        // the stage a file sits on only: the other end is the role with no stage of the list at all, K2's part `member`
    };

    try { await parts[PART](); } catch (e) { fact('PART FAILED', flat(e.stack || e.message, 800)); await Promise.all(open.map((S) => snap(S.page, 'failed').catch(() => {}))); } finally { for (const S of open) await S.close().catch(() => {}); }
    void loc; void signIn;
}));
