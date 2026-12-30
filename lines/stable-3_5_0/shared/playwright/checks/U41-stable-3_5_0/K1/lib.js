// U41 on stable-3_5_0, claim check K1: the helpers of k1.js (never run on its own). The list, the form, the publishing window
// and the app's shared lock are the K4 chunk's (../K4/lib.js); here are K1's own seeds and reads.
const path = require('path');
const {sql, tag, idle} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');
const K4 = require('../K4/lib.js');

const {sleep, flat, rel, LINE, T} = K4;
const {ParticipantsPanel} = require(path.join(LINE, 'shared/playwright/pages/StageParticipantsPages.js'));

const PEOPLE = {
    m: [['manager'], 'Mona', 'Manager'], e: [['editor'], 'Edda', 'Editor'], p: [['productionEditor'], 'Pia', 'Production'], q: [['productionEditor'], 'Quin', 'Assigned'],
    s: [['sectionEditor'], 'Sid', 'Section'], n: [['sectionEditor'], 'Nil', 'Unboxed'], u: [['sectionEditor'], 'Una', 'Unassigned'], g: [['guestEditor'], 'Gil', 'Guest'],
    c: [['copyeditor'], 'Cora', 'Copy'], f: [['funding'], 'Finn', 'Funding'], a: [['author'], 'Quilla', 'Brandt'], x: [['author'], 'Xan', 'Other'], r: [['reader'], 'Rea', 'Reader'],
    ma: [['manager', 'author'], 'Max', 'Both'], mc: [['manager', 'copyeditor'], 'Mick', 'Copies'],
    rv: [['externalReviewer'], 'Rhea', 'Viewer'], rc: [['externalReviewer'], 'Rolf', 'Completed'], er: [['sectionEditor', 'externalReviewer'], 'Erin', 'Editreview'], mr: [['manager', 'externalReviewer'], 'Mara', 'Manreview'],
};

function make(app, part) {
    const K = K4.make(app, part), {isOJS, isOPS, url, snap} = K, state = {oneRole: false};
    /** `keys`: letters of PEOPLE; `more` users[] entries of the caller's own, `extra` the context's other keys. */
    async function context(k, keys, {context: cx = {}, more = [], issues, ...extra} = {}) {
        const t = tag(`u41k1${k}`);
        const {locales = ['en'], ...ctx} = cx;
        const users = [...keys.map((x) => ({username: `${t}${x}`, roles: PEOPLE[x][0], givenName: PEOPLE[x][1], familyName: PEOPLE[x][2], email: `${t}${x}@mail.test`})), ...more.map((u) => ({email: `${t}${u.username}@mail.test`, ...u, username: `${t}${u.username}`}))];
        const r = await app.api.createContext({
            tag: t, context: {name: `U41 K1 ${k}`, acronym: 'K1U', supportedLocales: locales, supportedFormLocales: locales, supportedSubmissionLocales: locales, ...ctx}, users,
            ...(isOJS ? {sections: [{abbrev: 'ART', title: 'Articles'}], issues: issues || [{volume: 1, number: 1, year: 2026, published: true}]} : {}),
            ...(isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}]} : {}), ...extra,
        });
        state.oneRole = isOPS && !extra.customRoles;
        return {t, id: r.contextId || r.id};
    }
    /** A preprint server with its one Author-level role has no "Contributor's role" in the form. */
    const add = (S, x) => K.add(S, state.oneRole ? {...x, role: undefined} : x);
    /** What the open window or page says about itself: heading, banner, publishing controls. */
    const words = (s) => { const d = (s.text && (s.text.dialog || s.text.main)) || ''; return {heading: flat((d.match(/^.*:\s*Contributors\s*$/m) || [])[0]), banner: flat((d.match(/^.*(has been published|has been posted|been scheduled).*$/m) || [])[0], 300)}; };
    /** A submission's "Contributors" by its address, as whoever is signed in: status, menu, heading, banner, list, "Preview". */
    async function view(S, c, sid, name, {door = 'editorial', preview = true, png = true} = {}) {
        const o = {status: await S.go(url(c.t, `/en/dashboard/${door}?workflowSubmissionId=${sid}&workflowMenuKey=publication_contributors`))};
        const list = K.list(S.page);
        await list.waitFor({timeout: 9_000}).catch(() => {}); await idle(S.page); await sleep(500);
        o.url = rel(S.page.url()).split('?')[0];
        o.dialog = await K.topDialog(S);
        const f = K.flow(S, c);
        o.menu = await f.menu().getByRole('link').allInnerTexts().then((x) => x.map((y) => flat(y, 60)).filter(Boolean)).catch((e) => flat(e.message, 120));
        if (!(await list.isVisible().catch(() => false)) && Array.isArray(o.menu) && o.menu.includes('Contributors')) { o.pressedEntry = true; await (await f.revealPublicationEntry('Contributors')).click(); await list.waitFor({timeout: 15_000}).catch(() => {}); await idle(S.page); await sleep(600); }
        const s = await snap(S.page, name, png); o.file = s.file; Object.assign(o, words(s)); o.notices = s.notices; o.top = flat((s.text && (s.text.dialog || s.text.main)) || '', 700);
        o.controls = await f.controlsRight().getByRole('button').allInnerTexts().then((x) => x.map((y) => flat(y, 60))).catch(() => null);
        o.headerLine = await f.header().innerText().then((x) => flat(x, 160)).catch(() => null);
        if (!(await list.isVisible().catch(() => false))) { o.list = null; o.text = flat((s.text && (s.text.dialog || s.text.main)) || '', 300); return o; }
        o.list = short(await K.readList(S.page));
        if (preview) o.preview = await K.preview(S).then((p) => p.rows.slice(1).map((r) => r.join(': '))).catch((e) => `FAILED ${flat(e.message, 200)}`);
        return o;
    }
    const short = (l) => ({header: l.header, rows: l.rows.map((r) => `${r.title} [${r.badges.join(', ')}] {${r.buttons.join(', ')}}`), ...(l.empty ? {empty: l.empty} : {})});
    /** Every control of the list used once, the list left as it was; each write's answer. */
    async function work(S, c, sid, {door = 'editorial', key = 'te'} = {}) {
        const o = {}; const st = (w) => w.map((x) => `${x.op} ${x.url.replace(/^.*\/publications\/\d+/, '')} ${x.status}${x.body ? ` ${x.body}` : ''}`);
        const tryIt = async (k, fn) => { try { o[k] = await fn(); } catch (e) { o[k] = `FAILED ${flat(e.message, 300)}`; } };
        await tryIt('add', async () => st((await add(S, {given: 'Temp', family: 'Orary', email: `${c.t}${key}@mail.test`, role: 'Author'})).writes));
        await tryIt('edit', async () => st((await K.edit(S, 'Temp', {family: 'Edited'})).writes));
        await tryIt('primary', async () => st(await K.setPrimary(S, 'Temp')));
        await tryIt('badges', async () => short(await K.readList(S.page)).rows);
        await tryIt('order', async () => { await K.press(S, 'Order'); await K.arrow(S, 'Temp Edited', 'Increase'); return st(await K.press(S, 'Save Order')); });
        await tryIt('back', async () => st(await K.setPrimary(S, 'Quilla')));
        await K.openList(S, c, sid, {view: door}); await tryIt('reload', async () => short(await K.readList(S.page)).rows);
        await tryIt('delete', async () => st((await K.remove(S, 'Temp')).writes));
        await K.openList(S, c, sid, {view: door}); await tryIt('end', async () => short(await K.readList(S.page)).rows);
        return o;
    }
    /** The "Permissions" box on somebody's assignment, on "Edit Assignment" of a stage; `to` ticks or unticks it. */
    async function box(S, c, sid, stage, name, to = null) {
        const P = new ParticipantsPanel(S.page, c.t, {labels: isOPS ? {publicationGroup: 'Preprint'} : {}});
        await S.go('about:blank'); await P.goto(sid, {menuKey: `workflow_${stage}`}); await sleep(500);
        const w = await P.openEdit(name); const b = w.metadataBox(); const o = {there: await b.count(), before: (await b.count()) ? await b.isChecked() : null};
        if (to === null || !o.there) { await w.cancel(); await sleep(500); return o; }
        await b.setChecked(to); o.file = (await snap(S.page, `box-${name.split(' ')[0]}-${to ? 'ticked' : 'unticked'}`)).file; const from = S.writes.length; await w.ok(); await sleep(900); o.writes = S.writes.slice(from).map((x) => `${x.op} ${x.url.replace(/.*call\$\$\$/, '')} ${x.status}`);
        await S.go('about:blank'); await P.goto(sid, {menuKey: `workflow_${stage}`}); await sleep(500); const w2 = await P.openEdit(name); o.after = await w2.metadataBox().isChecked(); await w2.cancel(); await sleep(400); return o;
    }

    // ---------------------------------------------------------------- the wizard
    const foot = (page) => page.locator('.submissionWizard__footer');
    /** "Make a Submission" › the start form filled and "Begin Submission" pressed; what the form offered. */
    async function start(S, c, name, {title, language = null, as = null}) {
        const p = S.page; const o = {status: await S.go(url(c.t, '/en/submission'))};
        await p.locator('#startSubmission-title-control_ifr').waitFor({timeout: T}); await waitForEditorReady(p, 'startSubmission-title-control');
        const body = p.frameLocator('#startSubmission-title-control_ifr').locator('body'); await body.click(); await body.fill(title);
        const groups = () => p.locator('form fieldset').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => ({legend: ((e.querySelector('legend') || {}).innerText || '').replace(/\s+/g, ' ').trim(), radios: [...e.querySelectorAll('input[type=radio]')].map((i) => ((i.closest('label') || {}).innerText || '').replace(/\s+/g, ' ').trim() + (i.checked ? ' *' : ''))})).filter((x) => x.radios.length));
        o.groups = await groups();
        o.offeredFile = (await snap(p, `${name}-form`)).file;
        for (const want of [language, as]) if (want) { const r = p.locator('form label').filter({hasText: new RegExp(`^\\s*${want}`)}).locator('input[type=radio]').first(); if (await r.count()) await r.check(); else (o.notOffered = o.notOffered || []).push(want); }
        for (const g of await p.locator('form fieldset').all()) { const r = g.locator('input[type=radio]'); if ((await r.count()) && !(await g.locator('input[type=radio]:checked').count())) await r.first().check(); }
        for (const b of await p.locator('form input[type=checkbox]:visible').all()) await b.check();
        o.chosen = (await groups()).map((x) => `${x.legend}: ${x.radios.filter((y) => / \*$/.test(y)).join()}`); o.file = (await snap(p, `${name}-start`)).file;
        const from = S.writes.length; await p.getByRole('button', {name: 'Begin Submission'}).click(); await p.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000}); o.writes = S.writes.slice(from).map((x) => `${x.op} ${x.url} ${x.status}`);
        o.id = Number(new URL(p.url()).searchParams.get('id')); await idle(p); return o;
    }
    async function toContributors(S, c, id, lang = 'en') {
        const p = S.page; const status = await S.go(url(c.t, `/${lang}/submission?id=${id}`)); await sleep(1500);
        for (let i = 0; i < 4 && !(await K.list(p).isVisible().catch(() => false)); i++) { if (!(await foot(p).count())) break; await foot(p).locator('button').last().click(); await idle(p); await sleep(1300); }
        await K.list(p).waitFor({timeout: 15_000}).catch(() => {}); await sleep(500); return status;
    }
    const on = async (S) => { await foot(S.page).getByRole('button', {name: 'Continue', exact: true}).click(); await idle(S.page); await sleep(1500); };
    /** An open contributor form: every text box in every language, the choices, the affiliations and their names, the ORCID field. */
    async function readEdit(S, d) {
        const o = await d.evaluate((m) => {
            const f = (x) => (x || '').replace(/\s+/g, ' ').trim(); const inputs = {};
            for (const i of m.querySelectorAll('input[name], select[name]')) if (!['hidden', 'checkbox', 'radio', 'submit'].includes(i.type) && i.value) inputs[i.name] = i.value;
            const bios = (window.tinymce ? window.tinymce.get() : []).filter((e) => m.contains(e.getElement())).map((e) => `${e.id}: ${e.getBody() ? e.getBody().innerText.trim() : ''}`);
            const orcid = [...m.querySelectorAll('.pkpFormField')].find((x) => /ORCID/.test(x.innerText));
            return {inputs, bios, role: [...m.querySelectorAll('input[type=radio]')].map((i) => f((i.closest('label') || {}).innerText) + (i.checked ? ' *' : '')), orcid: orcid ? {text: f(orcid.innerText), buttons: [...orcid.querySelectorAll('button')].map((b) => f(b.innerText))} : null};
        });
        o.affiliations = await K.affiliationRows(d);
        const rows = d.locator('.pkpFormField--affiliations tbody tr, #contributor-affiliations tbody tr');
        o.rorLinks = await rows.locator('a[href*="ror.org"]').count();
        const more = rows.first().getByRole('button', {name: 'Click to edit or delete'});
        if (await more.count()) { await more.click(); await sleep(400); const it = S.page.getByRole('menuitem', {name: 'Edit institution name'}); if (await it.count()) { await it.click(); await sleep(600); o.institutionNames = await d.locator('#contributor-affiliations, .pkpFormField--affiliations').first().locator('input[name="name"]:visible').evaluateAll((els) => els.map((e) => `${((e.labels && e.labels[0]) || {innerText: ''}).innerText.replace(/\s+/g, ' ').trim() || (e.closest('div') || {}).innerText}: ${e.value}`)); } else o.institutionNames = 'no "Edit institution name"'; }
        return o;
    }
    const closeForm = async (d) => { await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900); };
    /** What was stored for a draft's contributors: names and affiliation names by language. */
    const stored = (sid) => ({
        authors: sql(app, `select a.author_id, s.setting_name, s.locale, s.setting_value from authors a join publications p on p.publication_id=a.publication_id join author_settings s on s.author_id=a.author_id where p.submission_id=${Number(sid)} and s.setting_name in ('givenName','familyName','preferredPublicName','country','orcid','orcidIsVerified') order by 1,2,3`).split('\n').filter(Boolean),
        affiliations: sql(app, `select f.author_id, coalesce(f.ror,'-'), s.locale, s.setting_value from author_affiliations f join authors a on a.author_id=f.author_id join publications p on p.publication_id=a.publication_id left join author_affiliation_settings s on s.author_affiliation_id=f.author_affiliation_id where p.submission_id=${Number(sid)} order by 1,3`).split('\n').filter(Boolean),
        primary: sql(app, `select coalesce(primary_contact_id::text,'-') from publications where submission_id=${Number(sid)}`),
    });
    return {...K, context, add, view, short, work, box, foot, start, toContributors, on, readEdit, closeForm, stored};
}

module.exports = {...K4, make, PEOPLE, ParticipantsPanel};
