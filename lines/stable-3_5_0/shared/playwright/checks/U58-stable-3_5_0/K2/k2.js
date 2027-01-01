// U58 on stable-3_5_0, claim check, chunk K2: Settings › Workflow › "Submission" › "Metadata", and where its items take effect.
// Spec: lines/stable-3_5_0/docs/specs/U58-submission-intake-configuration.md, Fields "Metadata" tab, Rules 10 to 12a,
// Settings bullet 8; register OMP4, OMP5, OMP3's "Type" half; notes v2, v3, v7, v8, v9, td2, td3, td16, td17.
//
//   PKP_E2E_LINE=stable-3_5_0 PART=<part> PROBE_RUN=s1 PROBE_FEATURE=U58-stable-3_5_0 PROBE_AGENT=ccK2 \
//       node bin/probe.js <ojs|omp|ops> lines/stable-3_5_0/shared/playwright/checks/U58-stable-3_5_0/K2/k2.js
//   (then PROBE_RUN=s2). No `bin/app-lock.sh` in front: the script takes the app's shared lock itself and lets a waiting
//   fix trial in between screens. Each part seeds its own scratch context (prefix u58vk2), so parts run side by side.
// Reads the helpers ../../U40-stable-3_5_0/K3/lib.js and the version's page objects. The "Publisher ID" boxes' screens
// (galley, issue, issue galley, chapter, format, file) are driven by another kept script, run the same way:
//   PART=kinds … lines/stable-3_5_0/shared/playwright/checks/U44-stable-3_5_0/K1/k1.js
// Parts:
//   tab       the tab on a new context and on `publicknowledge` (read only): every item, its box and choices; each box ticked,
//             its last choice made, unticked, ticked again, and which other items come or go (Rules 10, 11; v2, v7)
//   made      the tab on a context made on "Create Journal" / "Create Press" / "Create Server"
//   save      "Save" on the untouched tab and on a mixed set: the same page, a second "Save", another side tab, a reload, the
//             stored rows; "Competing Interests", "Categories" and "Publisher ID" on and off (v3); a change left unsaved
//   levels    the tab per permission level; each manager-level role saves it
//   effect    every item at "Require", "Ask", "Do not request" and unticked: the author's wizard, its "Review", the publication
//             pages, and a submitted work's pages saved empty (Rule 12)
//   v9        keywords, subjects and the statement at "Require", coverage at "Do not request": the author's way through, the
//             editor emptying each
//   where     "Competing Interests" in the contributor window, "Categories" in the wizard with and without a category
//   thema     (OMP) the "Thema Subjects" item: choices, ticked again, hidden under "Subjects", saves and reloads (Rules 10a, 11a, OMP5)
//   themause  (OMP) Thema off, "Allow …", "Only allow …": Subjects in the wizard and on "Metadata", the ONIX file (Rule 12a)
// Facts, no assertions: facts-<part>-<run>-<app>.json; a step that failed leaves <step>.FAILED and the part goes on.
const fs = require('fs');
const path = require('path');
const L = require('../../U40-stable-3_5_0/K3/lib.js');
const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');
const {kit, T, sleep, flat, locked, book, as, go, openPage, readForm, inputOf, chips, type, clear, enter, pick, remove, save, stored, tab, openTab, readTab, boxNamed, choiceNamed, saveTab, THEMA} = L;
const {tag, idle, sql, launch, signIn, signOut} = kit;

const PARTS = process.env.PART ? process.env.PART.split(',') : ['tab', 'made', 'save', 'levels', 'effect', 'v9', 'where', 'thema', 'themause'];
const KEYS = ['keywords', 'subjects', 'disciplines', 'agencies', 'coverage', 'rights', 'source', 'type', 'citations', 'dataAvailability'];
const BOX = {keywords: 'Enable keyword metadata', subjects: 'Enable subject metadata', disciplines: 'Enable disciplines metadata', agencies: 'Enable supporting agencies metadata', coverage: 'Enable coverage metadata', rights: 'Enable rights metadata', source: 'Enable source metadata', type: 'Enable type metadata', citations: 'Enable references metadata', dataAvailability: 'Enable data availability statement metadata'};
const CI = 'Require submitting Authors to file a Competing Interest (CI) statement with their submission.';
const YES = 'Yes, add a categories field to the submission wizard.', NO = 'No, do not show authors this field.';
const all = (w) => Object.fromEntries(KEYS.map((k) => [k, w]));

const line = (g) => [`${g.heading}:`, ...g.boxes, ...g.choices].join(' ');
const lines = async (u) => (await readTab(u)).map(line);
const heads = async (u) => (await readTab(u)).map((g) => g.heading);
/** The short form of the tab: what is ticked, and the choice under it ("none chosen" when no choice is selected). */
const brief = async (u) => Object.fromEntries((await readTab(u)).map((g) => [g.heading, [g.boxes.filter((b) => b.startsWith('[x]')).map((b) => b.slice(4, 40)).join(' + ') || (g.boxes.length ? 'unticked' : ''), g.choices.length ? ((g.choices.find((c) => c.startsWith('(o)')) || '(o) NONE CHOSEN').slice(4, 60)) : ''].filter(Boolean).join(' → ')]));
const groupOf = (u, box) => tab(u).locator('.pkpFormField').filter({has: u.page.getByRole('checkbox', {name: box, exact: true})}).first();
const choicesOf = (u, box) => groupOf(u, box).locator('input[type=radio]').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => `(${e.checked ? 'o' : ' '}) ${e.closest('label').innerText.trim()}`));
const choose = async (u, box, n) => { const r = groupOf(u, box).locator('input[type=radio]'); await r.nth(n < 0 ? (await r.count()) + n : n).check({timeout: T}); await sleep(200); };
const tick = async (u, box, on) => { const b = boxNamed(u, box); if (on) await b.check({timeout: T}); else await b.uncheck({timeout: T}); await sleep(250); };
/** Set an item: 'off', or a choice by its place (0 "Do not request", 1 "Ask", 2 "Require"). */
const set = async (u, key, v) => { const b = BOX[key]; if (v === 'off') return tick(u, b, false); await tick(u, b, true); await choose(u, b, v); };
const rows = (app, ctx) => { const {table, id, settings} = app.contextTables; return Object.fromEntries(sql(app, `select s.setting_name, coalesce(s.setting_value,'<null>') from ${settings} s join ${table} c on c.${id}=s.${id} where c.path='${ctx}' and s.setting_name in (${[...KEYS, 'thema', 'requireAuthorCompetingInterests', 'submitWithCategories', 'enablePublisherId'].map((k) => `'${k}'`).join(',')}) order by 1`).split('\n').filter(Boolean).map((l) => { const i = l.indexOf('|'); return [l.slice(0, i), l.slice(i + 1)]; })); };

locked(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const EDITORS = isOPS ? 'For Readers' : 'For the Editors';
    const PUBID = isOJS ? ['Enable for Publications', 'Enable for Galleys', 'Enable for Issues', 'Enable for Issue Galleys'] : isOMP ? ['Enable for Monographs', 'Enable for Chapters', 'Enable for Publication Formats', 'Enable for Files'] : ['Enable for Preprints', 'Enable for Galleys'];
    const SIDE = ['disableSubmissions', 'instructions', 'metadata', 'components'];

    async function world(letter, people = {mgr: ['manager'], au: ['author']}, extra = {}) {
        const t = tag(`u58vk2${letter}`); const {users = [], ...rest} = extra; const cap = (k) => k[0].toUpperCase() + k.slice(1);
        await app.api.createContext({tag: t, users: [...Object.entries(people).map(([k, roles]) => ({username: `${t}${k}`, roles, givenName: cap(k), familyName: 'Ktwo'})), ...users],
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}), ...rest});
        const C = {t, u: (k) => `${t}${k}`};
        C.sub = async (key, spec = {}) => { const s = await app.api.createSubmission({tag: `${t}${key.toLowerCase()}`, context: t, submitter: C.u('au'), title: `K2 ${key} ${t}`, abstract: 'An abstract.', ...spec}); return {id: s.submissionId, pub: s.publicationId}; };
        C.draft = (key, spec = {}) => C.sub(key, {submitted: false, ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]}), ...spec});
        return C;
    }
    async function part(name, fn) {
        if (!PARTS.includes(name)) return;
        const b = book(app, name); const open = [];
        const k = {...b, as: async (ctx, who) => { const u = await as(app, ctx, who); open.push(u); return u; }};
        k.step = (u, label, f) => b.step(u ? u.page : open[0].page, label, f);
        try { await fn(k); } catch (e) { b.fact('part.FAILED', flat(e.stack || e, 900)); } finally { b.fact('endedAt', new Date().toISOString()); for (const u of open) await u.close().catch(() => {}); }
    }
    const fieldsNow = async (u, scope) => (await readForm(u.page, scope)).fields.map((f) => `${(f.label || '').replace(/ ?\* ?Required$/, '')}${f.required ? ' *' : ''}`);
    /** The author's way through a draft: the fields of "Details" and the editors' step, then "Review". */
    async function through(k, w, id, label) {
        const o = {}; await L.openWizard(w, id);
        for (const s of ['Details', EDITORS]) { await L.stepTo(w, s); await k.snap(w.page, `${label}-${s.replace(/\W+/g, '-')}`); o[s] = await fieldsNow(w, '.pkpStep:not([hidden])'); if (!o[s].length) o[`${s} text`] = flat(await w.page.locator('.pkpStep:visible').first().innerText().catch(() => null), 200); }
        o.at = await L.stepTo(w, 'Review'); const r = await L.reviewNow(w, /\S/); await k.snap(w.page, `${label}-Review`);
        o.review = {problems: r.problems, submit: r.submit, flagged: await w.page.locator('.submissionWizard__reviewPanel .pkpNotification--warning').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => `${((e.parentElement.querySelector('h4, .submissionWizard__reviewPanel__item__header') || {}).innerText || '').trim()}: ${e.innerText.replace(/\s+/g, ' ').trim()}`)).catch(() => []), headings: (await w.page.locator('.submissionWizard__reviewPanel__item__header').allInnerTexts()).map((x) => flat(x, 60))};
        return o;
    }
    const press = async (u, id) => { await u.page.locator(`[id="${id}-button"]`).first().click(); await idle(u.page); await sleep(700); };

    // =============================================================================================================== tab
    await part('tab', async (k) => {
        const C = await world('t'); const pk = await k.as(app.contextPath, 'manager.maya'); const u = await k.as(C.t, C.u('mgr'));
        await k.step(pk, 'the seeded context', async () => { await openTab(pk); await k.snap(pk.page, 'pk'); return lines(pk); });
        await k.step(u, 'a new context', async () => { await openTab(u); await k.snap(u.page, 'new'); return {groups: await readTab(u), rows: rows(app, C.t), buttons: (await tab(u).getByRole('button').allInnerTexts()).map((x) => flat(x))}; });
        await k.step(u, 'each box', async () => {
            const o = {}; const names = Object.values(BOX); if (isOMP) names.splice(2, 0, THEMA.box);
            for (const b of names) {
                await openTab(u); if (b === THEMA.box) await tick(u, BOX.subjects, true);
                const h0 = await heads(u); const was = await boxNamed(u, b).isChecked(); const e = {arrives: was ? await choicesOf(u, b) : 'unticked'};
                const diff = async () => { const h = await heads(u); return [...h.filter((x) => !h0.includes(x)).map((x) => `+${x}`), ...h0.filter((x) => !h.includes(x)).map((x) => `-${x}`)].join(', ') || 'same items'; };
                if (was) { await tick(u, b, false); e.unticked = [await choicesOf(u, b), await diff()]; }
                await tick(u, b, true); e.ticked = [await choicesOf(u, b), await diff()]; await k.snap(u.page, `box-${b.replace(/\W+/g, '-')}`);
                await choose(u, b, -1); e.last = (await choicesOf(u, b)).filter((c) => c.startsWith('(o)'));
                await tick(u, b, false); e.untickedAgain = [await choicesOf(u, b), await diff()];
                await tick(u, b, true); e.tickedAgain = (await choicesOf(u, b)).filter((c) => c.startsWith('(o)'));
                o[b] = e;
            }
            return o;
        });
        await k.step(u, 'the other groups', async () => { // the plain boxes and choices bring or hide nothing either
            await openTab(u); const h0 = (await heads(u)).join(); const o = {};
            for (const b of [CI, ...PUBID]) { await tick(u, b, true); o[b.slice(0, 40)] = (await heads(u)).join() === h0; } await choiceNamed(u, YES).check(); o.yes = (await heads(u)).join() === h0; await k.snap(u.page, 'others-ticked'); return o;
        });
        await k.step(u, 'the links in the help texts', async () => { await openTab(u); return tab(u).locator('a').evaluateAll((els) => els.map((a) => [a.innerText.trim(), a.href, a.target])); });
    });

    // =============================================================================================================== made
    await part('made', async (k) => {
        const u = await k.as(app.contextPath, 'admin'); const {page} = u; const t = tag('u58vk2n'); const create = isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server';
        await k.step(u, 'create', async () => {
            await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); const w = await new HostedJournalsPage(page, {hosted: '', table: '', create}).openCreate();
            await w.type(w.title(), `K2 made ${t}`); await w.type(w.initials(), 'KMS'); if (await w.abbreviation().count()) await w.type(w.abbreviation(), 'KMS'); await w.type(w.contactName, 'Cora Contact'); await w.type(w.contactEmail, `${t}@mail.test`);
            if (await w.country.count()) await w.country.selectOption('CA'); await w.type(w.path, t); await w.setBox(w.languageBox('en'), true); if (await w.primaryChoices.count()) await w.primaryChoice('en').check().catch(() => {}); await w.setBox(w.enableBox, true);
            const r = await w.pressSave(); await idle(page); await sleep(2500); return r.status();
        });
        u.ctx = t;
        await k.step(u, 'the tab', async () => { await openTab(u); await k.snap(page, 'tab'); return {lines: await lines(u), rows: rows(app, t)}; });
        await k.step(u, 'subjects ticked', async () => { await tick(u, BOX.subjects, true); const o = {subjects: await lines(u).then((x) => x.filter((y) => /Subjects/.test(y)))}; if (isOMP) { await tick(u, THEMA.box, true); o.thema = await choicesOf(u, THEMA.box); } await k.snap(page, 'subjects'); return o; });
        await k.step(u, 'the first save', async () => { await openTab(u); const o = {before: await brief(u), saved: await saveTab(u)}; await sleep(1500); o.same = await brief(u); await k.snap(page, 'first-save'); await openTab(u); o.reloaded = await brief(u); await k.snap(page, 'first-save-reloaded'); o.rows = rows(app, t); return o; });
    });

    // =============================================================================================================== save
    await part('save', async (k) => {
        const C = await world('s'); const u = await k.as(C.t, C.u('mgr')); const {page} = u; const same = (a, b) => Object.keys({...a, ...b}).filter((h) => a[h] !== b[h]).map((h) => `${h}: ${a[h]} ⇒ ${b[h]}`);
        const cycle = async (name) => { const o = {before: await brief(u), saved: await saveTab(u)}; await sleep(1500); const s = await brief(u); await k.snap(page, `${name}-same-page`); o.changedOnPage = same(o.before, s); await page.reload(); await idle(page); await sleep(1500); await k.snap(page, `${name}-reloaded`); const r = await brief(u); o.changedByReload = same(o.before, r); o.rows = rows(app, C.t); return o; };
        await k.step(u, 'untouched', async () => { await openTab(u); return cycle('untouched'); });
        await k.step(u, 'saved twice without a reload', async () => {
            await openTab(u); const o = {before: await brief(u)}; o.first = await saveTab(u); await sleep(1200); o.afterFirst = same(o.before, await brief(u)); await k.snap(page, 'twice-1');
            await press(u, 'instructions'); await press(u, 'metadata'); o.afterSideTab = same(o.before, await brief(u));
            o.second = await saveTab(u); await sleep(1200); o.afterSecond = same(o.before, await brief(u)); await k.snap(page, 'twice-2'); o.rows = rows(app, C.t); await openTab(u); o.reloaded = same(o.before, await brief(u)); return o;
        });
        await k.step(u, 'what the boxes do after a save', async () => { // untick and tick one item that the save may have changed on the page, then save
            await openTab(u); await saveTab(u); await sleep(1200); const o = {coverage: [await boxNamed(u, BOX.coverage).isChecked(), await choicesOf(u, BOX.coverage)]};
            await boxNamed(u, BOX.coverage).click(); await sleep(300); o.pressedOnce = [await boxNamed(u, BOX.coverage).isChecked(), await choicesOf(u, BOX.coverage)]; await k.snap(page, 'after-save-press'); o.saved = await saveTab(u); o.rows = rows(app, C.t).coverage; await openTab(u); o.reloaded = [await boxNamed(u, BOX.coverage).isChecked(), await choicesOf(u, BOX.coverage)];
            await tick(u, BOX.coverage, false); await saveTab(u); return o;
        });
        await k.step(u, 'after a save: subjects ticked, a choice made, saved', async () => { // does what the save changed on the page go or count
            await openTab(u); await saveTab(u); await sleep(1200); const o = {afterSave: await brief(u)}; await tick(u, BOX.subjects, true); o.subjectsTicked = await brief(u); await k.snap(page, 'after-save-subjects'); await tick(u, BOX.subjects, false); o.subjectsUnticked = await brief(u);
            if (!(await boxNamed(u, BOX.rights).isChecked())) await tick(u, BOX.rights, true); await choose(u, BOX.rights, 1); o.saved = await saveTab(u); o.rows = rows(app, C.t); await openTab(u); o.reloaded = await brief(u); await set(u, 'rights', 'off'); await saveTab(u); return o;
        });
        await k.step(u, 'subjects ticked, saved', async () => { await openTab(u); await set(u, 'subjects', 0); return cycle('subjects-on'); });
        await k.step(u, 'a mixed set', async () => {
            await openTab(u); await set(u, 'keywords', 'off'); await set(u, 'subjects', 2); if (isOMP) { await tick(u, THEMA.box, true); await choiceNamed(u, THEMA.only).check(); }
            await set(u, 'disciplines', 1); await set(u, 'coverage', 0); await set(u, 'rights', 2); await set(u, 'type', isOMP ? 'off' : 1); await set(u, 'citations', 'off'); await set(u, 'dataAvailability', 1); await tick(u, CI, true); await choiceNamed(u, YES).check(); for (const b of PUBID) await tick(u, b, true); return cycle('mixed');
        });
        await k.step(u, 'subjects unticked beside the mixed set', async () => { await openTab(u); await set(u, 'subjects', 'off'); return cycle('mixed-subjects-off'); });
        await k.step(u, 'the plain groups off again', async () => { await openTab(u); await tick(u, CI, false); await choiceNamed(u, NO).check(); for (const b of PUBID) await tick(u, b, false); await tick(u, BOX.keywords, true); const o = {keywordsTicked: (await choicesOf(u, BOX.keywords)).filter((c) => c.startsWith('(o)'))}; return {...o, ...(await cycle('plain-off'))}; });
        for (const b of [CI, ...PUBID]) await k.step(u, `alone: ${b.slice(0, 40)}`, async () => { await openTab(u); await tick(u, b, true); const o = {saved: await saveTab(u), same: await boxNamed(u, b).isChecked()}; await openTab(u); o.reloaded = await boxNamed(u, b).isChecked(); o.others = (await lines(u)).filter((x) => /^(Publisher ID|Competing)/.test(x)); await tick(u, b, false); o.off = await saveTab(u); await openTab(u); o.offReloaded = await boxNamed(u, b).isChecked(); return o; });
        await k.step(u, 'left unsaved', async () => {
            const o = {}; const n = u.dialogs.length; const read = async () => [await boxNamed(u, BOX.source).isChecked(), (await choicesOf(u, BOX.source)).filter((c) => c.startsWith('(o)')), await choiceNamed(u, YES).isChecked()]; const change = async () => { await set(u, 'source', 2); await choiceNamed(u, YES).check(); };
            await openTab(u); await change(); for (const s of SIDE.filter((x) => x !== 'metadata')) { await press(u, s); await press(u, 'metadata'); o[`after ${s}`] = await read(); }
            await press(u, isOPS ? 'library' : 'review'); await press(u, 'submission'); o.afterTopTab = await read(); await k.snap(page, 'unsaved-kept');
            await page.reload(); await idle(page); await sleep(1500); o.reloadOpens = (await page.locator('[role="tab"][aria-selected="true"]:visible').allInnerTexts()).map((x) => flat(x)); await press(u, 'metadata'); o.reload = await read(); await change(); await page.getByRole('navigation', {name: 'Site Navigation'}).getByText('Distribution', {exact: true}).first().click(); await page.waitForLoadState('load'); await idle(page); o.wentTo = page.url().replace(/^https?:\/\/[^/]+/, ''); await k.snap(page, 'unsaved-left'); await openTab(u); o.left = await read(); o.asked = u.dialogs.slice(n); return o;
        });
    });

    // =============================================================================================================== levels
    await part('levels', async (k) => {
        const people = {mgr: ['manager'], ...(isOPS ? {} : {ed: ['editor'], pe: ['productionEditor'], rv: ['externalReviewer']}), se: ['sectionEditor'], cp: ['copyeditor'], au: ['author'], re: ['reader']}; if (isOPS) delete people.cp;
        const C = await world('l', people);
        const managers = ['admin', 'mgr', ...(isOPS ? [] : ['ed', 'pe'])];
        for (const who of managers) { const u = await k.as(C.t, who === 'admin' ? 'admin' : C.u(who)); u.ctx = C.t; await k.step(u, `saves: ${who}`, async () => {
            await openTab(u); const o = {items: (await heads(u)).join(', ')}; await set(u, 'subjects', 1); await set(u, 'coverage', 0); if (isOMP) { await tick(u, THEMA.box, true); await choiceNamed(u, who === 'ed' ? THEMA.allow : THEMA.only).check(); }
            o.saved = await saveTab(u); await openTab(u); await k.snap(u.page, `${who}-saved`); const b = await brief(u); o.reloaded = [b.Subjects, b['Thema Subjects'], b.Coverage]; await set(u, 'subjects', 'off'); await set(u, 'coverage', 'off'); o.off = await saveTab(u); return o; }); }
        for (const who of Object.keys(people).filter((p) => !managers.includes(p))) { const u = await k.as(C.t, C.u(who)); await k.step(u, `refused: ${who}`, async () => {
            await go(u, 'user/profile'); const nav = u.page.getByRole('navigation', {name: 'Site Navigation'}); const o = {settingsInMenu: await nav.getByText('Settings', {exact: true}).count()}; await go(u, 'management/settings/workflow#metadata'); await k.snap(u.page, `${who}-typed`); o.url = u.page.url().replace(/^https?:\/\/[^/]+/, ''); o.text = flat(await u.page.locator('body').innerText(), 3000).match(/The current role does not have access to this operation\./) ? 'access denied' : 'NO REFUSAL'; o.tab = await tab(u).count(); return o; }); }
        const v = await k.as(C.t, C.u('re')); await k.step(v, 'signed out', async () => { await signOut(v.page); await go(v, 'management/settings/workflow#metadata'); await k.snap(v.page, 'out-typed'); return v.page.url().replace(/^https?:\/\/[^/]+/, ''); });
    });

    // =============================================================================================================== effect
    await part('effect', async (k) => {
        const C = await world('e', undefined, {metadata: all('enable')}); const S = {sub: await C.sub('S')}; for (const d of ['D1', 'D2', 'D3', 'D4']) S[d] = await C.draft(d);
        const u = await k.as(C.t, C.u('mgr')), w = await k.as(C.t, C.u('au')); k.fact('seed', {t: C.t, S});
        const setAll = async (v) => { await openTab(u); for (const x of KEYS) await set(u, x, v); const o = await saveTab(u); await openTab(u); return [o, await brief(u)]; };
        const pages = async (label) => { await openPage(u, S.sub.id, 'Metadata', {form: false}); await sleep(600); await k.snap(u.page, `${label}-page-metadata`); const o = {menu: await u.wf.publicationPages(), fields: await fieldsNow(u), text: flat(await u.wf.primaryColumn().innerText(), 120)}; if (o.menu.includes('References')) { await openPage(u, S.sub.id, 'References', {form: false}); await sleep(600); await k.snap(u.page, `${label}-page-references`); o.references = {fields: await fieldsNow(u), text: flat(await u.wf.primaryColumn().innerText(), 200)}; } return o; };
        await k.step(u, 'require: the tab', () => setAll(2));
        await k.step(w, 'require: the wizard', () => through(k, w, S.D1.id, 'require'));
        await k.step(w, 'require: after a reload of "Review"', async () => { await w.page.reload(); await idle(w.page); await sleep(1500); return {at: await L.stepNow(w)}; });
        await k.step(u, 'require: the pages', () => pages('require'));
        await k.step(u, 'require: "Metadata" saved with every field empty', async () => { await openPage(u, S.sub.id, 'Metadata'); const f = (await readForm(u.page)).fields; const o = {filled: f.filter((x) => x.value || x.chips.length).map((x) => x.label)}; o.save = await save(u); await k.snap(u.page, 'require-saved-empty'); return o; });
        await k.step(u, 'require: "References" saved empty', async () => { await openPage(u, S.sub.id, 'References', {form: false}); await sleep(600); const o = {fields: await fieldsNow(u)}; o.save = await u.wf.primaryColumn().getByRole('button', {name: 'Save', exact: true}).count() ? await save(u) : 'no "Save"'; await k.snap(u.page, 'require-references-saved-empty'); return o; });
        await k.step(u, 'ask: the tab', () => setAll(1));
        await k.step(w, 'ask: the wizard', async () => { const o = await through(k, w, S.D2.id, 'ask'); if (o.review.submit === 'enabled') o.submitted = await L.submitWizard(w); await k.snap(w.page, 'ask-submitted'); return o; });
        await k.step(u, 'ask: the pages', () => pages('ask'));
        await k.step(u, 'do not request: the tab', () => setAll(0));
        await k.step(w, 'do not request: the wizard', async () => { const o = await through(k, w, S.D3.id, 'none'); if (o.review.submit === 'enabled') o.submitted = await L.submitWizard(w); return o; });
        await k.step(u, 'do not request: the pages', () => pages('none'));
        await k.step(u, 'unticked: the tab', () => setAll('off'));
        await k.step(w, 'unticked: the wizard', () => through(k, w, S.D4.id, 'off'));
        await k.step(u, 'unticked: the pages', () => pages('off'));
    });

    // =============================================================================================================== v9
    await part('v9', async (k) => {
        const C = await world('n'); const D = await C.draft('V'); const u = await k.as(C.t, C.u('mgr')), w = await k.as(C.t, C.u('au')); const DA = (f) => `${f}-dataAvailability-control-en`;
        await k.step(u, 'the tab', async () => { await openTab(u); await set(u, 'keywords', 2); await set(u, 'subjects', 2); await set(u, 'dataAvailability', 2); await set(u, 'coverage', 0); const o = {saved: await saveTab(u)}; await openTab(u); await k.snap(u.page, 'tab'); return {...o, tab: await brief(u)}; });
        await k.step(w, 'empty', () => through(k, w, D.id, 'empty'));
        await k.step(w, 'filled and submitted', async () => {
            const o = {}; await L.stepTo(w, 'Details'); o.keyword = (await enter(w, inputOf(w, 'keywords'), 'K2 keyword')).chips; await L.stepTo(w, EDITORS); o.subject = (await enter(w, inputOf(w, 'subjects'), 'K2 subject')).chips; o.statement = await L.rich(w, DA('forTheEditors'), 'K2 statement.'); await sleep(800); await L.stepTo(w, 'Review'); const r = await L.reviewNow(w, /K2/); o.review = r; await k.snap(w.page, 'filled-review'); o.submitted = await L.submitWizard(w); await k.snap(w.page, 'submitted'); return o;
        });
        const readBack = async () => { await openPage(u, D.id, 'Metadata'); const f = (await readForm(u.page)).fields; return {fields: f.map((x) => `${x.label}${x.required ? ' *' : ''}`), keywords: await chips(inputOf(u, 'keywords')), subjects: await chips(inputOf(u, 'subjects')), statement: await L.richText(u.page, DA('metadata'))}; };
        await k.step(u, 'the page as submitted', async () => { const o = await readBack(); await k.snap(u.page, 'page'); return o; });
        await k.step(u, 'keywords emptied', async () => { await openPage(u, D.id, 'Metadata'); const o = {removed: await remove(u, inputOf(u, 'keywords'), 'K2 keyword')}; o.save = await save(u); await k.snap(u.page, 'keywords-emptied'); o.reloaded = await readBack(); return o; });
        await k.step(u, 'subjects emptied', async () => { await openPage(u, D.id, 'Metadata'); const o = {removed: await remove(u, inputOf(u, 'subjects'), 'K2 subject')}; o.save = await save(u); await k.snap(u.page, 'subjects-emptied'); o.reloaded = await readBack(); return o; });
        await k.step(u, 'the statement emptied', async () => { await openPage(u, D.id, 'Metadata'); const b = u.page.frameLocator(`[id="${DA('metadata')}_ifr"]`).locator('body'); await b.click(); await b.press('ControlOrMeta+A'); await b.press('Delete'); await sleep(400); const o = {save: await save(u)}; await k.snap(u.page, 'statement-emptied'); o.reloaded = await readBack(); return o; });
    });

    // =============================================================================================================== where
    await part('where', async (k) => {
        const C = await world('w'); const S = {sub: await C.sub('S'), D: await C.draft('D')}; const withCat = await world('c', undefined, {categories: [{path: 'k2cat', title: 'K2 Category'}]}); const E = await withCat.draft('E');
        const u = await k.as(C.t, C.u('mgr')), w = await k.as(C.t, C.u('au')), u2 = await k.as(withCat.t, withCat.u('mgr')), w2 = await k.as(withCat.t, withCat.u('au'));
        const contributor = async (x, label) => { // the contributor form of the page or step that is open
            const edit = x.page.getByRole('button', {name: 'Edit', exact: true}).filter({visible: true}).first(); await edit.click({timeout: T}); const f = x.page.locator('[id^="contributor-givenName"]').filter({visible: true}).first(); await f.waitFor({timeout: T}); await idle(x.page); await sleep(900); await k.snap(x.page, `${label}-contributor`);
            const o = await x.page.locator('form:has([id^="contributor-givenName"])').last().locator('.pkpFormField').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => { const l = e.querySelector('legend, .pkpFormFieldLabel'); return l ? l.textContent.replace(/\s+/g, ' ').trim() : null; })); return o;
        };
        const both = async (label) => { const o = {}; await L.openWizard(w, S.D.id); await L.stepTo(w, 'Contributors'); o.wizard = (await contributor(w, `${label}-wizard`)).filter((x) => /Competing|Given/.test(x)); await openPage(u, S.sub.id, 'Contributors', {form: false}); await sleep(900); o.workflow = (await contributor(u, `${label}-workflow`)).filter((x) => /Competing|Given/.test(x)); return o; };
        await k.step(u, 'competing interests: unticked', () => both('ci-off'));
        await k.step(u, 'competing interests: ticked', async () => { await openTab(u); await tick(u, CI, true); return {saved: await saveTab(u), ...(await both('ci-on'))}; });
        const cats = async (x, d, label) => { await L.openWizard(x, d); await L.stepTo(x, EDITORS); await k.snap(x.page, label); return fieldsNow(x, '.pkpStep:not([hidden])'); };
        await k.step(u, 'categories: no category in the context', async () => { const o = {no: await cats(w, S.D.id, 'cat-none-no')}; await openTab(u); await choiceNamed(u, YES).check(); o.saved = await saveTab(u); o.yes = await cats(w, S.D.id, 'cat-none-yes'); return o; });
        await k.step(u2, 'categories: one category', async () => { const o = {no: await cats(w2, E.id, 'cat-one-no')}; await openTab(u2); await choiceNamed(u2, YES).check(); o.saved = await saveTab(u2); o.yes = await cats(w2, E.id, 'cat-one-yes'); await openTab(u2); await choiceNamed(u2, NO).check(); await saveTab(u2); o.noAgain = await cats(w2, E.id, 'cat-one-no-again'); return o; });
        await k.step(u, 'publisher ID on "Metadata"', async () => { const f = async (l) => { await openPage(u, S.sub.id, 'Metadata'); await k.snap(u.page, l); return [await u.wf.publicationPages(), await fieldsNow(u)]; }; const o = {off: await f('pubid-off')}; await openTab(u); await tick(u, PUBID[0], true); o.saved = await saveTab(u); o.on = await f('pubid-on'); return o; });
    });

    if (!isOMP) return;
    // =============================================================================================================== thema
    await part('thema', async (k) => {
        const C = await world('h'); const u = await k.as(C.t, C.u('mgr')); const {page} = u; const S = BOX.subjects; const two = async () => (await lines(u)).filter((x) => /Subjects/.test(x)); const r = () => { const x = rows(app, C.t); return [x.subjects, x.thema]; };
        await k.step(u, 'a new press', async () => { await openTab(u); await k.snap(page, 'new'); const o = {before: await two(), rows: r()}; await tick(u, S, true); o.subjects = await two(); o.order = (await heads(u)).join(', '); await k.snap(page, 'subjects-ticked'); await tick(u, THEMA.box, true); o.thema = await two(); await k.snap(page, 'thema-ticked'); return o; });
        await k.step(u, 'the choice, unticked, ticked again', async () => { await choiceNamed(u, THEMA.only).check(); const o = {only: await choicesOf(u, THEMA.box)}; await tick(u, THEMA.box, false); o.unticked = await two(); await tick(u, THEMA.box, true); o.again = await choicesOf(u, THEMA.box); return o; });
        await k.step(u, 'hidden and shown, unsaved', async () => { await choiceNamed(u, THEMA.only).check(); await tick(u, S, false); const o = {hidden: await two()}; await k.snap(page, 'hidden'); await tick(u, S, true); o.back = await two(); return o; });
        for (const [n, c] of [['only', THEMA.only], ['allow', THEMA.allow], ['off', null], ['only again', THEMA.only]]) await k.step(u, `saved: ${n}`, async () => { await openTab(u); await tick(u, S, true); if (c) { await tick(u, THEMA.box, true); await choiceNamed(u, c).check(); } else await tick(u, THEMA.box, false); const o = {saved: await saveTab(u)}; await sleep(1200); o.same = await two(); await openTab(u); o.reloaded = await two(); o.rows = r(); return o; });
        const offOn = async (name) => { const o = {}; await openTab(u); o.start = await two(); await tick(u, S, false); o.unticked = await two(); o.saved = await saveTab(u); await sleep(1500); o.afterSave = await two(); o.wholeTab = await brief(u); await k.snap(page, `${name}-after-save`); await openTab(u); o.reloaded = await two(); await k.snap(page, `${name}-reloaded`); o.rows = r(); await tick(u, S, true); o.tickedAgain = await two(); return o; };
        await k.step(u, 'subjects unticked and saved with "Only allow …" saved', () => offOn('only'));
        await k.step(u, 'subjects ticked again, saved', async () => { const o = {saved: await saveTab(u)}; await openTab(u); o.reloaded = await two(); o.rows = r(); return o; });
        await k.step(u, 'the same with "Allow …"', async () => { await choiceNamed(u, THEMA.allow).check(); await saveTab(u); return offOn('allow'); });
        await k.step(u, 'the same with the Thema box unticked', async () => { await openTab(u); await tick(u, S, true); await tick(u, THEMA.box, false); await saveTab(u); return offOn('thema-off'); });
        await k.step(u, 'after that save, the Thema box pressed and saved', async () => { await openTab(u); await tick(u, S, false); await saveTab(u); await sleep(1200); const o = {shown: await two()}; if (await boxNamed(u, THEMA.box).count()) { await boxNamed(u, THEMA.box).click(); await sleep(300); o.pressed = await two(); if ((await choicesOf(u, THEMA.box)).length) await choiceNamed(u, THEMA.only).check(); o.saved = await saveTab(u); o.rows = r(); await openTab(u); o.reloaded = await two(); await tick(u, S, true); o.tickedAgain = await two(); } return o; });
    });

    // =============================================================================================================== themause
    await part('themause', async (k) => {
        const C = await world('o', undefined, {metadata: {subjects: 'request'}, publisher: 'K2 Press', location: 'Vancouver', codeType: 'Proprietary (01)', codeValue: 'K2P'}); const S = {};
        S.P = await C.sub('P', {decisions: ['skipExternalReview', 'sendToProduction'], published: true, subjects: {en: ['free words', {thema: 'FJH'}]}, publicationFormats: [{name: 'Paperback'}]}); S.W = await C.sub('W'); for (const d of ['Doff', 'Dallow', 'Donly']) S[d] = await C.draft(d);
        const u = await k.as(C.t, C.u('mgr')), w = await k.as(C.t, C.u('au')); k.fact('seed', {t: C.t, S}); const FJH = /Historical adventure fiction/; const scope = '.pkpStep:not([hidden])';
        const onix = async (label) => {
            await go(u, 'management/importexport/plugin/Onix30ExportPlugin'); const e = u.page.getByRole('tab', {name: /^Export/}); if (await e.count()) { await e.first().click(); await idle(u.page); await sleep(900); }
            await u.page.getByRole('checkbox', {name: new RegExp(`^K2 P ${C.t}`)}).check({timeout: 15000}); await k.snap(u.page, `${label}-onix`); await u.page.getByRole('button', {name: /^Export Submissions/}).first().click(); await idle(u.page); await sleep(1500); await k.snap(u.page, `${label}-onix-done`);
            const get = u.page.getByRole('button', {name: 'Download Exported File', exact: true}); if (!(await get.count())) return flat(await u.page.locator('main').innerText(), 500); const d = u.page.waitForEvent('download', {timeout: T}); await get.first().click(); const p = kit.outFile(`onix-${label}.xml`); await (await d).saveAs(p); return (fs.readFileSync(p, 'utf8').match(/<Subject>[\s\S]*?<\/Subject>/g) || ['no Subject']).map((y) => flat(y.replace(/<\/?Subject>/g, ''), 260));
        };
        const list = async (x, text, label) => { const b = inputOf(x, 'subjects'); const r = await type(x, b, text); await k.snap(x.page, `${label}-${text}`); const after = await clear(x, b); return {n: r.list.length, thema: r.list.filter((y) => /thema$/.test(y)).length, first: r.list.slice(0, 3), emptied: after}; };
        const field = async (x, sc) => { const f = (await readForm(x.page, sc)).fields; return {fields: f.map((y) => y.label), subjects: f.filter((y) => /^Subjects/.test(y.label)).map((y) => y.help || y.description)}; };
        for (const mode of ['off', 'allow', 'only']) {
            await k.step(u, `${mode}: the tab`, async () => (await L.setThema(u, mode)).reloaded);
            await k.step(u, `${mode}: the editor's "Metadata"`, async () => { await openPage(u, S.W.id); await k.snap(u.page, `${mode}-page`); const o = await field(u); o.history = await list(u, 'history', `${mode}-page`); o.code = await list(u, 'FJH', `${mode}-page`); o.free = await enter(u, inputOf(u, 'subjects'), `Free ${mode}`); o.category = await pick(u, inputOf(u, 'subjects'), 'FJH', FJH); await k.snap(u.page, `${mode}-page-chips`); o.save = await save(u); o.stored = stored(app, S.W.pub); await openPage(u, S.W.id); o.reloaded = await chips(inputOf(u, 'subjects')); for (const c of o.reloaded) await remove(u, inputOf(u, 'subjects'), c); o.cleared = (await save(u)).status; return o; });
            await k.step(w, `${mode}: the author's wizard`, async () => { const D = S[`D${mode}`]; await L.openWizard(w, D.id); await L.stepTo(w, EDITORS); await k.snap(w.page, `${mode}-wizard`); const o = await field(w, scope); o.history = await list(w, 'history', `${mode}-wizard`); o.free = await enter(w, inputOf(w, 'subjects'), `Wizard ${mode}`); o.category = await pick(w, inputOf(w, 'subjects'), 'FJH', FJH); await L.stepTo(w, 'Review'); o.review = await L.reviewNow(w); await k.snap(w.page, `${mode}-wizard-review`); o.stored = stored(app, D.pub); return o; });
            await k.step(u, `${mode}: the ONIX file`, () => onix(mode));
        }
        await k.step(w, 'only: a draft that holds free text', async () => { await L.openWizard(w, S.Dallow.id); await L.stepTo(w, 'Review'); const r = await L.reviewNow(w); await k.snap(w.page, 'only-old-draft-review'); return r; });
        await k.step(u, '"Only allow …" with "Do not request …" under Subjects', async () => { await openTab(u); await set(u, 'subjects', 0); const o = {saved: await saveTab(u)}; await L.openWizard(w, S.Doff.id); await L.stepTo(w, EDITORS); await k.snap(w.page, 'only-not-requested-wizard'); o.wizard = (await field(w, scope)).fields; await openPage(u, S.W.id); o.page = (await field(u)).fields; await k.snap(u.page, 'only-not-requested-page'); return o; });
    });
});
